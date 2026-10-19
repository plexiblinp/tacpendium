package main

import (
	"bufio"
	"errors"
	"net"
	"net/http"
	"slices"
	"testing"
	"time"

	"github.com/labstack/echo/v4"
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
	e := echo.New()
	applyServerTimeouts(e.Server, defaultServerTimeouts)
	s := e.Server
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
// ★Echo の Start が e.Server のタイムアウトを上書きしないことも、ここで同時に固定される。
func TestReadHeaderTimeout_ClosesSlowRequest(t *testing.T) {
	const readHeader = 300 * time.Millisecond
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	e := echo.New()
	e.HideBanner = true
	e.HidePort = true
	e.GET("/", func(c echo.Context) error { return c.String(http.StatusOK, "ok") })
	e.Listener = ln
	applyServerTimeouts(e.Server, serverTimeouts{readHeader: readHeader, read: time.Minute, write: time.Minute, idle: time.Minute})
	go func() { _ = e.Start("") }()
	t.Cleanup(func() { _ = e.Close() })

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
