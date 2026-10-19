//go:build !windows

package main

import (
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"syscall"
	"testing"
	"time"

	"github.com/plexiblinp/tacpendium/internal/config"
)

// M45-01 §5「シグナル」(Linux で確かめる): 本番と同じ runOnce を使い捨ての設定 ・DB で起動し、
// 自分のプロセスへ SIGTERM を送ると、トレイの「終了」と同じ手順で止まり、DB が閉じる。
//
// ★★Windows はこのテストの対象外(syscall.Kill が無い)。Windows の挙動は開発者の手動確認
// (指示書 §3.3-5。設計伝達レポート §4)。
// ★捕捉が外れていると(signal.Notify の行を消すと)、SIGTERM がテストのプロセスそのものを
// 終わらせる。⇒ 破壊確認ではテストが落ちる形で赤になる(完了報告)。
func TestRunOnce_SIGTERMStopsLikeTrayQuitAndClosesDB(t *testing.T) {
	dir := t.TempDir()
	// ★相対パスの基準(go test では AppBaseDir = カレントディレクトリ)を使い捨ての場所へ寄せる。
	// ⇒ ログ ・DB ・告知のファイルが、リポジトリにも利用者のデータディレクトリにも書かれない。
	t.Chdir(dir)

	port := freePort(t)
	configPath := filepath.Join(dir, "config.toml")
	const dbFile = "signal-test.db"
	// ★[update_check] を切る —— 起動時の更新の確認(M49-02)で本物の GitHub へ通信しない。
	body := fmt.Sprintf("[server]\nmode = \"local\"\nport = %d\n\n[database]\npath = %q\n\n[update_check]\nenabled = false\n", port, dbFile)
	if err := os.WriteFile(configPath, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
	t.Setenv(config.EnvConfigPath, configPath)
	t.Setenv(config.EnvDBPath, "")
	t.Setenv(config.EnvPort, "")
	t.Setenv(config.EnvLogLevel, "")

	// runOnce は os.Args を検査する(引数を取らない)。go test のフラグを見せない。
	prevArgs := os.Args
	os.Args = []string{"tacpendium"}
	t.Cleanup(func() { os.Args = prevArgs })
	// applog.Init が既定のロガーを差し替える。後続のテストへ漏らさない。
	prevLogger := slog.Default()
	t.Cleanup(func() { slog.SetDefault(prevLogger) })

	rs := newRestarter()
	result := make(chan error, 1)
	go func() { result <- runOnce(bootState{}, rs) }()

	waitHealthy(t, port, result)

	// ★待ち受けが応答している ⇒ 捕捉は始まっている(runOnce は待ち受けの直前に捕捉を始める)。
	if err := syscall.Kill(os.Getpid(), syscall.SIGTERM); err != nil {
		t.Fatalf("kill: %v", err)
	}

	select {
	case err := <-result:
		if err != nil {
			t.Fatalf("runOnce returned %v, want nil(トレイの「終了」と同じく正常に抜けること)", err)
		}
	case <-time.After(2*shutdownTimeout + 5*time.Second):
		t.Fatal("SIGTERM を送っても runOnce が返らない")
	}

	// トレイの「終了」と同じ手順 = 再起動の要求を残さない(main は再起動せずに終わる)。
	if req := rs.pending(); req != nil {
		t.Errorf("再起動の要求が残っている: %+v", req)
	}
	// 待ち受けが閉じている。
	if _, err := http.Get(fmt.Sprintf("http://127.0.0.1:%d/api/health", port)); err == nil {
		t.Error("止めた後も待ち受けが応答する")
	}
	// DB が閉じている ⇒ 最後の接続が閉じると SQLite は WAL を書き戻して -wal を消す。
	dbPath := filepath.Join(dir, dbFile)
	if _, err := os.Stat(dbPath); err != nil {
		t.Fatalf("DB が作られていない: %v", err)
	}
	if _, err := os.Stat(dbPath + "-wal"); !errors.Is(err, fs.ErrNotExist) {
		t.Errorf("%s-wal が残っている(err=%v)。DB が閉じられていない", dbFile, err)
	}
}

// freePort は今空いているポートを 1 つ返す。
func freePort(t *testing.T) int {
	t.Helper()
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer l.Close()
	return l.Addr().(*net.TCPAddr).Port
}

// waitHealthy は /api/health が応答するまで待つ。runOnce が先に返ったら、その理由で落とす。
func waitHealthy(t *testing.T, port int, result <-chan error) {
	t.Helper()
	url := fmt.Sprintf("http://127.0.0.1:%d/api/health", port)
	client := &http.Client{Timeout: time.Second}
	deadline := time.Now().Add(60 * time.Second)
	for time.Now().Before(deadline) {
		select {
		case err := <-result:
			t.Fatalf("起動の途中で runOnce が返った: %v", err)
		default:
		}
		if resp, err := client.Get(url); err == nil {
			resp.Body.Close()
			if resp.StatusCode == http.StatusOK {
				return
			}
		}
		time.Sleep(100 * time.Millisecond)
	}
	t.Fatal("起動しない(/api/health が応答しない)")
}
