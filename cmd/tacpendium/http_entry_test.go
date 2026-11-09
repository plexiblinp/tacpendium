package main

import (
	"bufio"
	"context"
	"errors"
	"io"
	"net"
	"net/http"
	"os"
	"slices"
	"testing"
	"time"

	"github.com/labstack/echo/v5"
)

// ===========================================================================
// M53-02: 通信の入口(Host の許可リストの組み立て ・サーバのタイムアウト)
// ===========================================================================

func fakeLANIPs(ips ...string) func() ([]net.IP, error) {
	return func() ([]net.IP, error) {
		out := make([]net.IP, 0, len(ips))
		for _, s := range ips {
			out = append(out, net.ParseIP(s))
		}
		return out, nil
	}
}

func TestBuildAllowedHosts_LocalIsNarrow(t *testing.T) {
	// ★local では LAN の IP を引かない(呼ばれたら失敗させて検出する)。
	got, err := buildAllowedHosts("local", nil, "/cfg/config.toml", func() ([]net.IP, error) {
		t.Fatal("local mode must not look up LAN IPs")
		return nil, nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if want := []string{"localhost", "127.0.0.1", "::1"}; !slices.Equal(got.Exact, want) {
		t.Errorf("Exact = %v, want %v (D-1129: default must stay narrow)", got.Exact, want)
	}
	if len(got.Suffixes) != 0 {
		t.Errorf("Suffixes = %v, want none by default", got.Suffixes)
	}
	if got.ConfigPath != "/cfg/config.toml" {
		t.Errorf("ConfigPath = %q", got.ConfigPath)
	}
}

func TestBuildAllowedHosts_LANAddsEveryPrivateIP(t *testing.T) {
	got, err := buildAllowedHosts("lan", nil, "", fakeLANIPs("192.168.1.23", "10.0.0.5"))
	if err != nil {
		t.Fatal(err)
	}
	want := []string{"localhost", "127.0.0.1", "::1", "192.168.1.23", "10.0.0.5"}
	if !slices.Equal(got.Exact, want) {
		t.Errorf("Exact = %v, want %v", got.Exact, want)
	}
}

func TestBuildAllowedHosts_LANListError(t *testing.T) {
	_, err := buildAllowedHosts("lan", nil, "", func() ([]net.IP, error) { return nil, errors.New("boom") })
	if err == nil {
		t.Fatal("want error when LAN IPs cannot be listed")
	}
}

func TestBuildAllowedHosts_ConfiguredNamesAndWildcards(t *testing.T) {
	got, err := buildAllowedHosts("local", []string{"MyPC.local", "*.app.github.dev", "[::2]"}, "", fakeLANIPs())
	if err != nil {
		t.Fatal(err)
	}
	if want := []string{"localhost", "127.0.0.1", "::1", "mypc.local", "::2"}; !slices.Equal(got.Exact, want) {
		t.Errorf("Exact = %v, want %v", got.Exact, want)
	}
	if want := []string{"app.github.dev"}; !slices.Equal(got.Suffixes, want) {
		t.Errorf("Suffixes = %v, want %v", got.Suffixes, want)
	}
}

func TestBuildAllowedHosts_InvalidConfiguredName(t *testing.T) {
	if _, err := buildAllowedHosts("local", []string{"http://evil.example"}, "", fakeLANIPs()); err == nil {
		t.Fatal("want error for a scheme in allowed_hosts")
	}
}

func TestApplyServerTimeouts_SetsAllFour(t *testing.T) {
	s := &http.Server{}
	applyServerTimeouts(s, defaultServerTimeouts)
	if s.ReadHeaderTimeout != 5*time.Second {
		t.Errorf("ReadHeaderTimeout = %v, want 5s", s.ReadHeaderTimeout)
	}
	if s.ReadTimeout != serverReadTimeout || s.WriteTimeout != serverWriteTimeout || s.IdleTimeout != serverIdleTimeout {
		t.Errorf("timeouts = read %v write %v idle %v", s.ReadTimeout, s.WriteTimeout, s.IdleTimeout)
	}
	// ★0 は無制限。⇒ 4 つとも入っていること(入れ忘れが 0 のまま残るのを検出する)。
	for name, d := range map[string]time.Duration{
		"ReadHeaderTimeout": s.ReadHeaderTimeout, "ReadTimeout": s.ReadTimeout,
		"WriteTimeout": s.WriteTimeout, "IdleTimeout": s.IdleTimeout,
	} {
		if d <= 0 {
			t.Errorf("%s = %v, want > 0", name, d)
		}
	}
}

// TestReadHeaderTimeout_ClosesSlowRequest は、ヘッダを送り切らない接続(Slowloris)を
// ReadHeaderTimeout で切ることを、実際の待ち受けで確かめる。
// ★M53-06: Echo v5 の StartConfig が作る http.Server へ、BeforeServeFunc でタイムアウトが入ることも
// ここで同時に固定される(newEchoServer を通して待ち受ける)。
func TestReadHeaderTimeout_ClosesSlowRequest(t *testing.T) {
	const readHeader = 300 * time.Millisecond
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	e := echo.New()
	e.GET("/", func(c *echo.Context) error { return c.String(http.StatusOK, "ok") })
	srv := newEchoServer(e, ln, serverTimeouts{readHeader: readHeader, read: time.Minute, write: time.Minute, idle: time.Minute})
	go func() { _ = srv.Start("") }()
	t.Cleanup(func() {
		ctx, cancel := context.WithTimeout(context.Background(), shutdownTimeout)
		defer cancel()
		_ = srv.Shutdown(ctx)
	})

	conn, err := net.Dial("tcp", ln.Addr().String())
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close()
	// ヘッダの途中まで送り、終わりの空行を送らない。
	if _, err := conn.Write([]byte("GET / HTTP/1.1\r\nHost: localhost\r\n")); err != nil {
		t.Fatal(err)
	}
	start := time.Now()
	_ = conn.SetReadDeadline(time.Now().Add(5 * time.Second))
	_, rerr := bufio.NewReader(conn).ReadString('\n')
	elapsed := time.Since(start)

	var ne net.Error
	if errors.As(rerr, &ne) && ne.Timeout() {
		t.Fatalf("server kept the slow connection open for 5s (ReadHeaderTimeout not applied)")
	}
	if elapsed < readHeader/2 {
		t.Errorf("connection closed after %v, earlier than ReadHeaderTimeout %v", elapsed, readHeader)
	}
}

// startHeldEchoServer は本文を読むハンドラを持つ echoServer を起こし、本文を送りかけて止めた要求を 1 本握る
// (サーバから見て処理中の接続になる)。M53-06 レビュー 中-1 ・高-1。
func startHeldEchoServer(t *testing.T) (*echoServer, <-chan error) {
	t.Helper()
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	e := echo.New()
	e.POST("/", func(c *echo.Context) error {
		_, _ = io.ReadAll(c.Request().Body)
		return c.NoContent(http.StatusNoContent)
	})
	srv := newEchoServer(e, ln, defaultServerTimeouts)
	started := make(chan error, 1)
	go func() { started <- srv.Start("") }()

	conn, err := net.Dial("tcp", ln.Addr().String())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { conn.Close() })
	if _, err := conn.Write([]byte("POST / HTTP/1.1\r\nHost: localhost\r\nContent-Length: 100\r\n\r\n{")); err != nil {
		t.Fatal(err)
	}
	time.Sleep(300 * time.Millisecond)
	return srv, started
}

// M53-06 レビュー 高-1: 呼び出し側の ctx が長くても、処理中の要求を待つのは GracefulTimeout(＝shutdownTimeout
// の 5 秒)までである。★Echo v5 の既定は 10 秒。★段 A の quit のテストは呼び出し側の 5 秒の ctx が先に効くため、
// GracefulTimeout を外しても緑のままだった。⇒ 本テストがその値を固める。打ち切ったことはエラーで返る(OnShutdownError)。
func TestEchoServer_GracefulTimeoutBoundsShutdown(t *testing.T) {
	srv, started := startHeldEchoServer(t)

	// Start は止め始めた時点で http.ErrServerClosed を返す(v4 の Serve に倣う)。
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	begin := time.Now()
	err := srv.Shutdown(ctx)
	elapsed := time.Since(begin)
	if elapsed < 4*time.Second || elapsed > 8*time.Second {
		t.Errorf("Shutdown が返るまで %v。want 約 5 秒(GracefulTimeout ＝ shutdownTimeout)", elapsed)
	}
	if !errors.Is(err, context.DeadlineExceeded) {
		t.Errorf("Shutdown = %v, want 打ち切りのエラー(context.DeadlineExceeded)", err)
	}
	select {
	case serr := <-started:
		if !errors.Is(serr, http.ErrServerClosed) {
			t.Errorf("Start = %v, want http.ErrServerClosed", serr)
		}
	case <-time.After(time.Second):
		t.Error("Shutdown の後も Start が返らない")
	}
}

// M53-06 レビュー 中-1: 呼び出し側の ctx が先に切れたら、そのエラーで返る(トレイの「終了」の 5 秒)。
// ★Start は止め始めた時点で返っている(終了処理の完了を待たない)。
func TestEchoServer_ShutdownReturnsCallerCtxError(t *testing.T) {
	srv, started := startHeldEchoServer(t)

	ctx, cancel := context.WithTimeout(context.Background(), 300*time.Millisecond)
	defer cancel()
	begin := time.Now()
	err := srv.Shutdown(ctx)
	if !errors.Is(err, context.DeadlineExceeded) {
		t.Errorf("Shutdown = %v, want context.DeadlineExceeded", err)
	}
	if elapsed := time.Since(begin); elapsed > 2*time.Second {
		t.Errorf("Shutdown が返るまで %v。want 呼び出し側の ctx(300ms)で返る", elapsed)
	}
	select {
	case serr := <-started:
		if !errors.Is(serr, http.ErrServerClosed) {
			t.Errorf("Start = %v, want http.ErrServerClosed", serr)
		}
	case <-time.After(time.Second):
		t.Error("止め始めた後も Start が返らない")
	}
}

// M53-06 レビュー 中-1: Start の前に Shutdown が呼ばれたら、待ち受けを閉じて即座に nil を返す。
// その後の Start は http.ErrServerClosed を返す(待ち受けない)。
func TestEchoServer_ShutdownBeforeStart(t *testing.T) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	srv := newEchoServer(echo.New(), ln, defaultServerTimeouts)
	if err := srv.Shutdown(context.Background()); err != nil {
		t.Fatalf("Shutdown = %v, want nil", err)
	}
	if _, err := ln.Accept(); !errors.Is(err, net.ErrClosed) {
		t.Errorf("Accept = %v, want 待ち受けが閉じている(net.ErrClosed)", err)
	}
	if err := srv.Start(""); !errors.Is(err, http.ErrServerClosed) {
		t.Errorf("Start = %v, want http.ErrServerClosed", err)
	}
}

// M53-06 レビュー 高-2: net/http の内部のエラーの行(http.Server.ErrorLog)は、v4 と同じく標準出力へ
// "echo: " の接頭辞のテキストで出る(v5 の既定は e.Logger の JSON)。
func TestEchoServer_ErrorLogKeepsV4Format(t *testing.T) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer ln.Close()
	sc := newEchoServer(echo.New(), ln, defaultServerTimeouts).startConfig()
	hs := &http.Server{}
	if err := sc.BeforeServeFunc(hs); err != nil {
		t.Fatal(err)
	}
	if hs.ErrorLog == nil {
		t.Fatal("ErrorLog が入っていない")
	}
	if got := hs.ErrorLog.Prefix(); got != "echo: " {
		t.Errorf("ErrorLog の接頭辞 = %q, want %q", got, "echo: ")
	}
	if hs.ErrorLog.Writer() != os.Stdout {
		t.Errorf("ErrorLog の行き先 = %T, want os.Stdout", hs.ErrorLog.Writer())
	}
	if hs.ErrorLog.Flags() != 0 {
		t.Errorf("ErrorLog の flags = %d, want 0(v4 と同じく日時を付けない)", hs.ErrorLog.Flags())
	}
	// GracefulTimeout は停止の待ち時間(トレイの「終了」)と同じである。
	if sc.GracefulTimeout != shutdownTimeout {
		t.Errorf("GracefulTimeout = %v, want %v", sc.GracefulTimeout, shutdownTimeout)
	}
}
