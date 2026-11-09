package middleware_test

import (
	"bytes"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/model"
)

// ===========================================================================
// M53-02: Host の許可リスト(DNS リバインディング対策)
//
// ★通す側と拒む側の両方を固定する(playbook §4.75)。拒む側はハンドラが 1 度も呼ばれない
// (＝処理されない)ことを数える。
// ===========================================================================

// haConfig は本番の既定(localhost ・127.0.0.1 ・::1)＋ LAN の IP ＋設定の名前 ・ワイルドカードを模す。
var haConfig = mw.HostAllowlistConfig{
	Exact:      []string{"localhost", "127.0.0.1", "::1", "192.168.1.23", "mypc.local"},
	Suffixes:   []string{"app.github.dev"},
	ConfigPath: "/tmp/tacpendium/config.toml",
}

// haServer は SecurityHeaders → HostAllowlist の順で積み、ハンドラの呼ばれた回数を数える。
func haServer(t *testing.T) (*echo.Echo, *int) {
	t.Helper()
	calls := 0
	e := echo.New()
	e.Use(mw.SecurityHeaders())
	e.Use(mw.HostAllowlist(haConfig))
	h := func(c *echo.Context) error {
		calls++
		return c.String(http.StatusOK, "reached")
	}
	e.GET("/api/health", h)
	e.POST("/api/combos", h)
	e.OPTIONS("/api/combos", h)
	e.GET("/*", h)
	return e, &calls
}

func haDo(e *echo.Echo, method, path, host string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, nil)
	req.Host = host
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec
}

func TestHostAllowlist_Allowed(t *testing.T) {
	cases := []struct{ name, host string }{
		{"localhost", "localhost"},
		{"localhost with backend port", "localhost:47318"},
		{"localhost with Vite dev port", "localhost:5173"},
		{"localhost with E2E Vite port", "localhost:5273"},
		{"loopback v4", "127.0.0.1:47318"},
		{"loopback v6 with port", "[::1]:47318"},
		{"loopback v6 without port", "[::1]"},
		{"loopback v6 long form", "[0:0:0:0:0:0:0:1]:47318"},
		{"LAN IP", "192.168.1.23:47318"},
		{"configured name", "mypc.local:47318"},
		{"wildcard one label", "foo-47318.app.github.dev"},
		{"wildcard two labels", "a.b.app.github.dev"},
		{"upper case", "LOCALHOST:47318"},
		{"upper case wildcard", "FOO.APP.GITHUB.DEV"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			e, calls := haServer(t)
			rec := haDo(e, http.MethodGet, "/api/health", tc.host)
			if rec.Code != http.StatusOK || *calls != 1 {
				t.Fatalf("Host %q: status=%d calls=%d, want 200 and handler reached", tc.host, rec.Code, *calls)
			}
		})
	}
}

func TestHostAllowlist_Rejected(t *testing.T) {
	cases := []struct{ name, host string }{
		{"foreign name (DNS rebinding)", "evil.example:47318"},
		{"empty Host", ""},
		{"wildcard base itself", "app.github.dev"},
		{"wildcard look-alike suffix", "evilapp.github.dev.attacker.com"},
		{"wildcard look-alike prefix", "evilapp.github.dev"},
		{"localhost subdomain", "evil.localhost"},
		{"localhost prefix", "localhost.evil.example"},
		{"trailing dot", "localhost."},
		{"raw IPv6 without brackets", "::1"},
		{"bracketed v4", "[127.0.0.1]:47318"},
		{"non-numeric port", "localhost:abc"},
		{"empty port", "localhost:"},
		{"too long port", "localhost:123456"},
		{"other private IP not listed", "192.168.1.99:47318"},
		{"control char", "localhost\x00.evil"},
		{"underscore", "my_pc.local"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			e, calls := haServer(t)
			rec := haDo(e, http.MethodGet, "/api/health", tc.host)
			if rec.Code != http.StatusForbidden {
				t.Fatalf("Host %q: status=%d, want 403", tc.host, rec.Code)
			}
			if *calls != 0 {
				t.Fatalf("Host %q: handler reached %d times, want 0", tc.host, *calls)
			}
			var body model.APIErrorResponse
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
				t.Fatalf("decode: %v (%s)", err, rec.Body.String())
			}
			if body.Error.Code != model.ErrorCodeHostNotAllowed {
				t.Errorf("code = %q, want %q", body.Error.Code, model.ErrorCodeHostNotAllowed)
			}
			if !strings.Contains(body.Error.Message, "allowed_hosts") {
				t.Errorf("message %q should tell how to allow the name", body.Error.Message)
			}
		})
	}
}

// TestHostAllowlist_RejectsEveryRoute は、拒否が API に限らず静的ファイル ・SPA の戻し ・
// プリフライト ・書き込みの全経路に掛かることを固定する。
func TestHostAllowlist_RejectsEveryRoute(t *testing.T) {
	cases := []struct{ method, path string }{
		{http.MethodGet, "/api/health"},
		{http.MethodPost, "/api/combos"},
		{http.MethodOptions, "/api/combos"},
		{http.MethodGet, "/"},
		{http.MethodGet, "/assets/index.js"},
		{http.MethodGet, "/combos/1"},
	}
	for _, tc := range cases {
		e, calls := haServer(t)
		rec := haDo(e, tc.method, tc.path, "rebind.attacker.example:47318")
		if rec.Code != http.StatusForbidden || *calls != 0 {
			t.Errorf("%s %s: status=%d calls=%d, want 403 and 0", tc.method, tc.path, rec.Code, *calls)
		}
	}
}

// TestHostAllowlist_LogsQuotedHostAndHint は、拒否ログが Host を引用 ・切り詰めて載せ、
// 直し方(allowed_hosts)と設定ファイルの場所を 1 行で示すことを固定する。
func TestHostAllowlist_LogsQuotedHostAndHint(t *testing.T) {
	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&buf, nil)))
	t.Cleanup(func() { slog.SetDefault(prev) })

	e, _ := haServer(t)
	long := "evil\n" + strings.Repeat("a", 1000) + ".example"
	haDo(e, http.MethodGet, "/api/health", long)

	out := buf.String()
	if strings.Count(out, "\n") != 1 {
		t.Fatalf("want exactly 1 log line (newline in Host must not split the line), got:\n%s", out)
	}
	if !strings.Contains(out, "http.host_rejected") {
		t.Errorf("log should name the event: %s", out)
	}
	if !strings.Contains(out, `\\n`) {
		t.Errorf("newline in Host should be escaped: %s", out)
	}
	if strings.Contains(out, strings.Repeat("a", 300)) {
		t.Errorf("Host should be truncated in the log: %s", out)
	}
	if !strings.Contains(out, "truncated") {
		t.Errorf("truncation should be marked: %s", out)
	}
	if !strings.Contains(out, "request_id=") {
		t.Errorf("log should carry request_id to match the access log: %s", out)
	}
	if !strings.Contains(out, "allowed_hosts") || !strings.Contains(out, haConfig.ConfigPath) {
		t.Errorf("log should tell how and where to allow the name: %s", out)
	}
}
