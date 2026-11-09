//go:build !windows

package main

import (
	"bufio"
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"syscall"
	"testing"
	"time"
)

// M53-06 段 A: 実バイナリを起動して、プロセスの外から HTTP の土台の振る舞いを固める
// (§9.4-1 の開発者決定＝停止 ・タイムアウトはプロセスの外から見ないと Echo の差が見えない)。
//
// ★★本ファイルは Echo を import しない。Echo v4 → v5 の移行で書き換えずに緑であること(指示書 §2.3)。
// ★Windows は対象外(syscall.Kill が無い)。Windows の停止はトレイの「終了」で、開発者の手動確認(§7.1-4)。
// ★-short では省く(バイナリをリンクし、1 本あたり数秒待つ)。

// contractBinary は 1 回だけリンクした本番相当のバイナリ(タグなし ・-ldflags なし)。
var contractBinary struct {
	once sync.Once
	path string
	err  error
}

func buildContractBinary(t *testing.T) string {
	t.Helper()
	if testing.Short() {
		t.Skip("-short: バイナリをリンクして起動するため省く")
	}
	contractBinary.once.Do(func() {
		dir, err := os.MkdirTemp("", "tacpendium-http-contract-")
		if err != nil {
			contractBinary.err = err
			return
		}
		bin := filepath.Join(dir, "tacpendium-http-contract")
		build := exec.Command("go", "build", "-o", bin, "./cmd/tacpendium")
		build.Dir = repoRootDir(t)
		if out, err := build.CombinedOutput(); err != nil {
			contractBinary.err = fmt.Errorf("go build: %w\n%s", err, out)
			return
		}
		contractBinary.path = bin
	})
	if contractBinary.err != nil {
		t.Fatal(contractBinary.err)
	}
	return contractBinary.path
}

// binaryApp は起動した 1 プロセス。
type binaryApp struct {
	cmd     *exec.Cmd
	port    int
	output  *syncBuffer
	exited  chan struct{}
	waitErr error
}

// syncBuffer は標準出力 ・標準エラーを受ける(プロセスの書き込みとテストの読み取りが並ぶ)。
type syncBuffer struct {
	mu sync.Mutex
	b  strings.Builder
}

func (s *syncBuffer) Write(p []byte) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.b.Write(p)
}

func (s *syncBuffer) String() string {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.b.String()
}

// startBinaryApp はバイナリを使い捨ての設定 ・DB ・空きポートで起動し、/api/health が応答するまで待つ。
func startBinaryApp(t *testing.T) *binaryApp {
	t.Helper()
	bin := buildContractBinary(t)
	dir := t.TempDir()
	port := freeTCPPort(t)

	// ★[update_check] を切る(DES-002 §10.1。本物の GitHub へ通信しない)。
	configPath := filepath.Join(dir, "config.toml")
	body := fmt.Sprintf("[server]\nmode = \"local\"\nport = %d\n\n[database]\npath = \"contract.db\"\n\n[logging]\nlevel = \"info\"\n\n[update_check]\nenabled = false\n", port)
	if err := os.WriteFile(configPath, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}

	app := &binaryApp{port: port, output: &syncBuffer{}, exited: make(chan struct{})}
	app.cmd = exec.Command(bin)
	app.cmd.Dir = dir
	app.cmd.Env = append(os.Environ(),
		"TACPENDIUM_CONFIG_PATH="+configPath,
		"TACPENDIUM_DB_PATH=",
		"TACPENDIUM_PORT=",
		"TACPENDIUM_LOG_LEVEL=",
	)
	app.cmd.Stdout = app.output
	app.cmd.Stderr = app.output
	if err := app.cmd.Start(); err != nil {
		t.Fatalf("起動できない: %v", err)
	}
	go func() {
		app.waitErr = app.cmd.Wait()
		close(app.exited)
	}()
	t.Cleanup(func() {
		select {
		case <-app.exited:
		default:
			_ = app.cmd.Process.Kill()
			<-app.exited
		}
	})

	url := fmt.Sprintf("http://127.0.0.1:%d/api/health", port)
	client := &http.Client{Timeout: time.Second}
	deadline := time.Now().Add(60 * time.Second)
	for time.Now().Before(deadline) {
		select {
		case <-app.exited:
			t.Fatalf("起動の途中で終わった: %v\n%s", app.waitErr, app.output.String())
		default:
		}
		if resp, err := client.Get(url); err == nil {
			resp.Body.Close()
			if resp.StatusCode == http.StatusOK {
				return app
			}
		}
		time.Sleep(100 * time.Millisecond)
	}
	t.Fatalf("/api/health が 60 秒以内に応答しない。出力:\n%s", app.output.String())
	return nil
}

// holdActiveRequest は本文を送りかけて止めた要求を 1 本握る(サーバから見て処理中の接続になる)。
// ★経路は認証 API の login(本文を読む ・副作用が無い)。推測: 本文を読むどの POST でもよい。
func (a *binaryApp) holdActiveRequest(t *testing.T) net.Conn {
	t.Helper()
	conn, err := net.Dial("tcp", fmt.Sprintf("127.0.0.1:%d", a.port))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { conn.Close() })
	req := fmt.Sprintf("POST /api/auth/login HTTP/1.1\r\nHost: 127.0.0.1:%d\r\nContent-Type: application/json\r\nContent-Length: 100\r\n\r\n{\"pass", a.port)
	if _, err := conn.Write([]byte(req)); err != nil {
		t.Fatal(err)
	}
	// ★サーバが要求を読み始めるまで少し待つ(読む前に止め始めると、接続が「処理中」にならない)。
	time.Sleep(300 * time.Millisecond)
	return conn
}

func (a *binaryApp) waitExit(t *testing.T, within time.Duration) time.Duration {
	t.Helper()
	start := time.Now()
	select {
	case <-a.exited:
		return time.Since(start)
	case <-time.After(within):
		t.Fatalf("%v 待っても終わらない。出力:\n%s", within, a.output.String())
		return 0
	}
}

// B-3(シグナルと停止): 処理中の要求を握ったまま SIGTERM を送ると、本アプリの手順(signal.go → トレイの
// 「終了」と同じ quit)で止まり、正常に終わる(シグナルで殺されない)。
//
// ★★M52-10 §4.2 で期待を改めた —— トレイの無い OS でも、処理中の要求を最大 shutdownTimeout(5 秒)待って
// から終わる(トレイの在る Windows と揃えた)。本テストの要求は本文を送り切らないため、上限まで待って打ち切る。
// ★着手前の期待は「すぐ(2 秒以内)に終わる」だった(M53-06 の実測 2.46 ms。runResident が Shutdown の完了を
// 待たずに返っていた)。改めた前後は M52-10 完了報告の表。
// ★停止の待ち時間(5 秒)そのものは http_contract_test.go の quit のテストが固める。
func TestHTTPBinary_SIGTERMExitsNormally(t *testing.T) {
	app := startBinaryApp(t)
	app.holdActiveRequest(t)

	if err := app.cmd.Process.Signal(syscall.SIGTERM); err != nil {
		t.Fatal(err)
	}
	elapsed := app.waitExit(t, 20*time.Second)
	if elapsed < shutdownTimeout-time.Second {
		t.Errorf("SIGTERM から終了まで %v。want 処理中の要求を待って %v 前後(トレイの無い OS でも Shutdown を待つ)\n%s", elapsed, shutdownTimeout, app.output.String())
	}
	if app.waitErr != nil {
		t.Errorf("終了の状態 = %v, want 正常終了(本アプリがシグナルを受けて止める)\n%s", app.waitErr, app.output.String())
	}
}

// M52-10 §4.2: 処理中の要求を握ったまま SIGTERM を送り、その後で要求を送り終えると、応答が返ってから終わる。
// ★着手前はプロセスが SIGTERM の直後(数 ms)に終わり、要求は途中で切れた(応答が読めない)。
func TestHTTPBinary_SIGTERMWaitsForInFlightRequest(t *testing.T) {
	app := startBinaryApp(t)
	conn := app.holdActiveRequest(t)

	if err := app.cmd.Process.Signal(syscall.SIGTERM); err != nil {
		t.Fatal(err)
	}
	// ★止め始めてから要求を送り終える(止め始めの後も処理中の要求は捨てられないこと)。
	time.Sleep(500 * time.Millisecond)
	// 本文の残り(Content-Length 100 のうち送った 6 バイトの残り)。JSON として壊れていてよい(応答が返ることだけを見る)。
	if _, err := conn.Write([]byte(strings.Repeat("x", 94))); err != nil {
		t.Fatalf("SIGTERM の後に要求を送り終えられない(接続が切られた): %v\n%s", err, app.output.String())
	}
	if err := conn.SetReadDeadline(time.Now().Add(10 * time.Second)); err != nil {
		t.Fatal(err)
	}
	line, err := bufio.NewReader(conn).ReadString('\n')
	if err != nil {
		t.Fatalf("SIGTERM の後に送り終えた要求へ応答が返らない(処理中の要求が途中で切れた): %v\n%s", err, app.output.String())
	}
	if !strings.HasPrefix(line, "HTTP/1.1 ") {
		t.Errorf("応答の 1 行目 = %q", line)
	}
	app.waitExit(t, 20*time.Second)
	if app.waitErr != nil {
		t.Errorf("終了の状態 = %v, want 正常終了\n%s", app.waitErr, app.output.String())
	}
}

// B-2(サーバのタイムアウトの実効): ヘッダを送り切らない接続(Slowloris)は ReadHeaderTimeout(5 秒)で切られる。
// ★Echo v5 が既定で作る http.Server は ReadHeaderTimeout を持たず、ReadTimeout 30 秒で切る。
func TestHTTPBinary_SlowHeaderIsCutAfterReadHeaderTimeout(t *testing.T) {
	app := startBinaryApp(t)

	conn, err := net.Dial("tcp", fmt.Sprintf("127.0.0.1:%d", app.port))
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close()
	if _, err := conn.Write([]byte("GET /api/health HTTP/1.1\r\nHost: 127.0.0.1\r\n")); err != nil {
		t.Fatal(err)
	}
	start := time.Now()
	_ = conn.SetReadDeadline(time.Now().Add(20 * time.Second))
	_, rerr := bufio.NewReader(conn).ReadString('\n')
	elapsed := time.Since(start)

	var ne net.Error
	if errors.As(rerr, &ne) && ne.Timeout() {
		t.Fatalf("20 秒待っても接続が切られない(ReadHeaderTimeout が効いていない)")
	}
	if elapsed < 4*time.Second || elapsed > 8*time.Second {
		t.Errorf("ヘッダの途中で止めた接続が %v で切られた。want 約 5 秒(ReadHeaderTimeout)", elapsed)
	}
}

// B-4(標準出力): 起動から停止まで、Echo のバナーと「待ち受けを始めた」の行を出さない
// (本アプリのログはファイルへ出す。v4 は HideBanner ・HidePort、v5 は StartConfig の同名の項目)。
func TestHTTPBinary_NoEchoBannerOnStdout(t *testing.T) {
	app := startBinaryApp(t)
	if err := app.cmd.Process.Signal(syscall.SIGTERM); err != nil {
		t.Fatal(err)
	}
	app.waitExit(t, 20*time.Second)

	out := app.output.String()
	for _, marker := range []string{"High performance", "minimalist Go web framework", "server started", "⇨"} {
		if strings.Contains(out, marker) {
			t.Errorf("標準出力 ・標準エラーに %q が出た:\n%s", marker, out)
		}
	}
}
