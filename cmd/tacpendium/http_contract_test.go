package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/plexiblinp/tacpendium/internal/api/auth"
	"github.com/plexiblinp/tacpendium/internal/config"
)

// M53-06 段 A: HTTP の土台(Echo)を差し替える前に、今の振る舞いを外から固めるテスト。
//
// ★★本ファイルは Echo を import しない —— 本番と同じ runOnce を使い捨ての設定 ・DB で起動し、
// 実際の待ち受けへ net/http で要求を送り、応答 ・アクセスログ ・http.Server だけを見る。
// ⇒ Echo v4 → v5 の移行でハンドラの単体テストは一緒に書き換わるが、本ファイルは書き換えずに緑であること
// (指示書 §2.3。書き換えが要ったら、その理由を完了報告へ 1 件ずつ書く)。
// ★止めない ・時間のかかる振る舞い(停止 ・シグナル ・標準出力 ・ヘッダの読み取りの上限)は
// 実バイナリを起動する http_binary_unix_test.go が見る(§9.4-1 の開発者決定)。

// contractApp はプロセス内で起動した runOnce の 1 周回。
type contractApp struct {
	port    int
	dir     string
	logPath string
	served  *http.Server
	rs      *restarter
}

// startContractApp は runOnce を使い捨ての場所で起動し、/api/health が応答するまで待つ。
// テストの終わりにトレイの「終了」と同じ quit で止め、runOnce が返るのを待つ。
func startContractApp(t *testing.T) *contractApp {
	t.Helper()
	dir := t.TempDir()
	// ★相対パスの基準(go test では AppBaseDir = カレントディレクトリ)を使い捨ての場所へ寄せる。
	t.Chdir(dir)

	port := contractFreePort(t)
	configPath := filepath.Join(dir, "config.toml")
	const dbFile = "contract-test.db"
	// ★[update_check] を切る(本物の GitHub へ通信しない)。★ログは JSON(info)で logs/ へ出す。
	body := fmt.Sprintf("[server]\nmode = \"local\"\nport = %d\n\n[database]\npath = %q\n\n[logging]\nlevel = \"info\"\n\n[update_check]\nenabled = false\n", port, dbFile)
	if err := os.WriteFile(configPath, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
	t.Setenv(config.EnvConfigPath, configPath)
	t.Setenv(config.EnvDBPath, "")
	t.Setenv(config.EnvPort, "")
	t.Setenv(config.EnvLogLevel, "")

	prevArgs := os.Args
	os.Args = []string{"tacpendium"}
	t.Cleanup(func() { os.Args = prevArgs })
	prevLogger := slog.Default()
	t.Cleanup(func() { slog.SetDefault(prevLogger) })

	app := &contractApp{port: port, dir: dir, logPath: filepath.Join(dir, "logs", "tacpendium.log")}
	var mu sync.Mutex
	prevHook := httpServeHook
	httpServeHook = func(s *http.Server) {
		mu.Lock()
		defer mu.Unlock()
		app.served = s
	}
	t.Cleanup(func() { httpServeHook = prevHook })

	rs := newRestarter()
	app.rs = rs
	result := make(chan error, 1)
	go func() { result <- runOnce(bootState{}, rs) }()

	contractWaitHealthy(t, port, result)
	t.Cleanup(func() {
		app.quit(t)
		select {
		case err := <-result:
			if err != nil {
				t.Errorf("runOnce returned %v", err)
			}
		case <-time.After(2*shutdownTimeout + 5*time.Second):
			t.Error("quit の後も runOnce が返らない")
		}
	})
	mu.Lock()
	defer mu.Unlock()
	if app.served == nil {
		t.Fatal("httpServeHook が呼ばれていない(待ち受けの直前に http.Server を渡していない)")
	}
	return app
}

// quit はトレイの「終了」と同じ quit(runResident が結んだもの)を呼ぶ。冪等である(sync.Once)。
func (a *contractApp) quit(t *testing.T) {
	t.Helper()
	a.rs.mu.Lock()
	quit := a.rs.quit
	a.rs.mu.Unlock()
	if quit == nil {
		t.Fatal("quit がまだ結ばれていない")
	}
	quit()
}

func (a *contractApp) url(path string) string {
	return fmt.Sprintf("http://127.0.0.1:%d%s", a.port, path)
}

// accessLogFor は path へのアクセスログ(http.request)を、出るまで少し待って返す。
func (a *contractApp) accessLogFor(t *testing.T, path string) map[string]any {
	t.Helper()
	deadline := time.Now().Add(5 * time.Second)
	for {
		data, _ := os.ReadFile(a.logPath)
		sc := bufio.NewScanner(bytes.NewReader(data))
		sc.Buffer(make([]byte, 0, 64*1024), 1<<20)
		for sc.Scan() {
			var rec map[string]any
			if json.Unmarshal(sc.Bytes(), &rec) != nil {
				continue
			}
			if rec["msg"] == "http.request" && rec["path"] == path {
				return rec
			}
		}
		if time.Now().After(deadline) {
			t.Fatalf("%s のアクセスログが %s に出ない。中身:\n%s", path, a.logPath, data)
		}
		time.Sleep(50 * time.Millisecond)
	}
}

// B-1(RealIP)・B-6(Response の Status ・Size): X-Forwarded-For ・X-Real-IP を付けても、アクセスログの
// remote_ip は接続の相手(127.0.0.1)である。status ・bytes は実際に返した値である。
// ★Echo v5 は RealIP の既定が変わり、c.Response() の型も変わる(M53-RESEARCH-01 §2.4 B-1 ・B-6)。
func TestHTTPContract_AccessLogRemoteIPStatusAndBytes(t *testing.T) {
	app := startContractApp(t)

	req, err := http.NewRequest(http.MethodGet, app.url("/api/health"), nil)
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("X-Forwarded-For", "203.0.113.9")
	req.Header.Set("X-Real-IP", "198.51.100.7")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	body, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("/api/health = %d", resp.StatusCode)
	}

	rec := app.accessLogFor(t, "/api/health")
	if rec["remote_ip"] != "127.0.0.1" {
		t.Errorf("remote_ip = %v, want 127.0.0.1(ヘッダの値を信じない)", rec["remote_ip"])
	}
	if rec["status"] != float64(http.StatusOK) {
		t.Errorf("status = %v, want 200", rec["status"])
	}
	if rec["bytes"] != float64(len(body)) {
		t.Errorf("bytes = %v, want %d(返した本文の長さ)", rec["bytes"], len(body))
	}
}

// B-5(エラーの応答の形): 未登録の /api の経路は 404 で、Echo の既定の形 {"message":"Not Found"} を返す。
// 告知を読めないときの 500 は共通の形(DES-002 §4.3 ・§9.4-2 (b))で返す。
// ★アクセスログの status は、ハンドラがエラーを返した経路では既定の 200 のまま記録される(今の振る舞い)。
func TestHTTPContract_ErrorResponseShapes(t *testing.T) {
	app := startContractApp(t)

	resp, err := http.Get(app.url("/api/no-such-route"))
	if err != nil {
		t.Fatal(err)
	}
	body, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("未登録の経路 = %d, want 404", resp.StatusCode)
	}
	if got := strings.TrimSpace(string(body)); got != `{"message":"Not Found"}` {
		t.Errorf("未登録の経路の本文 = %s", got)
	}
	if rec := app.accessLogFor(t, "/api/no-such-route"); rec["status"] != float64(http.StatusOK) || rec["error"] == nil {
		t.Errorf("未登録の経路のアクセスログ = status %v error %v(want 200 と error あり)", rec["status"], rec["error"])
	}

	// 告知ファイルの場所をディレクトリで塞ぐ ⇒ 読み取りが「無い」以外の理由で失敗する。
	// ★起動の後に塞ぐ(起動時の告知の書き込みを壊さない)。
	if err := os.Mkdir(filepath.Join(app.dir, ".migration-notice.json"), 0o700); err != nil {
		t.Fatal(err)
	}
	resp, err = http.Get(app.url("/api/notices/data-migration"))
	if err != nil {
		t.Fatal(err)
	}
	body, _ = io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != http.StatusInternalServerError {
		t.Fatalf("告知を読めない = %d, want 500 (%s)", resp.StatusCode, body)
	}
	var envelope struct {
		Error struct {
			Code string `json:"code"`
		} `json:"error"`
	}
	if err := json.Unmarshal(body, &envelope); err != nil || envelope.Error.Code != "internal_error" {
		t.Errorf("告知を読めないときの本文 = %s(want error.code = internal_error)", body)
	}
}

// B-6(本文の上限 ・413): 認証 API へ上限を超える本文を送ると 413 とプロジェクトの封筒を返す。
// 長さを申告する要求と、申告しない(chunked)要求の両方を見る。
func TestHTTPContract_BodyLimit413(t *testing.T) {
	app := startContractApp(t)
	big := `{"password":"` + strings.Repeat("x", int(auth.MaxBodyBytes)+1) + `"}`

	cases := map[string]io.Reader{
		"Content-Length あり": strings.NewReader(big),
		// ★io.MultiReader は長さが判らない ⇒ net/http は chunked で送る(MaxBytesReader の頭打ちの経路)。
		"chunked": io.MultiReader(strings.NewReader(big)),
	}
	for name, r := range cases {
		t.Run(name, func(t *testing.T) {
			resp, err := http.Post(app.url("/api/auth/login"), "application/json", r)
			if err != nil {
				t.Fatal(err)
			}
			body, _ := io.ReadAll(resp.Body)
			resp.Body.Close()
			if resp.StatusCode != http.StatusRequestEntityTooLarge {
				t.Fatalf("status = %d, want 413 (%s)", resp.StatusCode, body)
			}
			var envelope struct {
				Error struct {
					Code string `json:"code"`
				} `json:"error"`
			}
			if err := json.Unmarshal(body, &envelope); err != nil || envelope.Error.Code != auth.CodeBodyTooLarge {
				t.Errorf("本文 = %s(want error.code = %s)", body, auth.CodeBodyTooLarge)
			}
		})
	}
}

// B-2(サーバのタイムアウト): 実際に要求を受ける http.Server に、本番の 4 つの値が入っている
// (DES-002 §10.2)。★0 は無制限であり、Echo v5 が既定で作る http.Server は ReadTimeout 30 秒だけを持つ。
// ★実効(ヘッダを送り切らない接続が 5 秒で切られる)は http_binary_unix_test.go が見る。
func TestHTTPContract_ServedServerHasTimeouts(t *testing.T) {
	app := startContractApp(t)
	s := app.served
	if s.ReadHeaderTimeout != 5*time.Second {
		t.Errorf("ReadHeaderTimeout = %v, want 5s", s.ReadHeaderTimeout)
	}
	if s.ReadTimeout != 10*time.Minute {
		t.Errorf("ReadTimeout = %v, want 10m", s.ReadTimeout)
	}
	if s.WriteTimeout != 10*time.Minute {
		t.Errorf("WriteTimeout = %v, want 10m", s.WriteTimeout)
	}
	if s.IdleTimeout != 2*time.Minute {
		t.Errorf("IdleTimeout = %v, want 2m", s.IdleTimeout)
	}
}

// B-3(停止の待ち時間): 処理中の要求を握ったままトレイの「終了」(quit)を呼ぶと、停止の待ち時間
// (shutdownTimeout ＝5 秒)まで待って打ち切り、quit が返る。★トレイの在る Windows は quit をメッセージループの中で同期に呼ぶ。
// ★本テストが固めるのは呼び出し側(quit)の 5 秒である。Echo v5 の StartConfig.GracefulTimeout(既定 10 秒)は
// 呼び出し側の ctx が先に効くため、ここでは見えない(M53-06 レビュー 高-1)。⇒ その値は http_entry_test.go の
// TestEchoServer_GracefulTimeoutBoundsShutdown が固める。
func TestHTTPContract_QuitWaitsShutdownTimeoutForInFlightRequest(t *testing.T) {
	app := startContractApp(t)

	// 本文を送りかけて止めた要求を 1 本握る(サーバから見て処理中の接続)。
	// ★経路は認証 API の login(本文を読む ・副作用が無い)。推測: 本文を読むどの POST でもよい。
	conn, err := net.Dial("tcp", fmt.Sprintf("127.0.0.1:%d", app.port))
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close()
	req := fmt.Sprintf("POST /api/auth/login HTTP/1.1\r\nHost: 127.0.0.1:%d\r\nContent-Type: application/json\r\nContent-Length: 100\r\n\r\n{\"pass", app.port)
	if _, err := conn.Write([]byte(req)); err != nil {
		t.Fatal(err)
	}
	time.Sleep(300 * time.Millisecond)

	start := time.Now()
	app.quit(t)
	elapsed := time.Since(start)
	if elapsed < 4*time.Second || elapsed > 8*time.Second {
		t.Errorf("quit が返るまで %v。want 約 5 秒(処理中の要求を shutdownTimeout まで待って打ち切る)", elapsed)
	}
	// 止めた後は待ち受けが閉じている。
	if resp, err := http.Get(app.url("/api/health")); err == nil {
		resp.Body.Close()
		t.Error("止めた後も待ち受けが応答する")
	}
}

// contractFreePort は今空いているポートを 1 つ返す。
// ★signal_unix_test.go の freePort は !windows のファイルにあるため、別の名前で持つ。
func contractFreePort(t *testing.T) int {
	t.Helper()
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer l.Close()
	return l.Addr().(*net.TCPAddr).Port
}

// contractWaitHealthy は /api/health が応答するまで待つ。runOnce が先に返ったら、その理由で落とす。
func contractWaitHealthy(t *testing.T, port int, result <-chan error) {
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
