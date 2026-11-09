package middleware_test

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	staticapi "github.com/plexiblinp/tacpendium/internal/api/static"
)

// ===========================================================================
// M53-02: 基本のセキュリティヘッダ(開発者決定 §9.4-2 (a) ・§9.4-3 (c))
//
// ★API の応答 ・静的ファイル ・拒否の応答のすべてに付くことを固定する。
// ===========================================================================

// shServer は本番と同じ先頭 2 段(SecurityHeaders → HostAllowlist)に API と静的配信を載せる。
func shServer(t *testing.T) *echo.Echo {
	t.Helper()
	e := echo.New()
	e.Use(mw.SecurityHeaders())
	e.Use(mw.HostAllowlist(mw.HostAllowlistConfig{Exact: []string{"localhost"}}))
	e.GET("/api/health", func(c *echo.Context) error {
		return c.JSON(http.StatusOK, map[string]string{"status": "ok"})
	})
	staticapi.Register(e, fstest.MapFS{
		"index.html":      {Data: []byte("<!doctype html><title>t</title>")},
		"assets/index.js": {Data: []byte("console.info(1)")},
	})
	return e
}

func assertSecurityHeaders(t *testing.T, label string, h http.Header) {
	t.Helper()
	want := map[string]string{
		"X-Content-Type-Options":  "nosniff",
		"X-Frame-Options":         "DENY",
		"Content-Security-Policy": "frame-ancestors 'none'",
	}
	for k, v := range want {
		if got := h.Get(k); got != v {
			t.Errorf("%s: %s = %q, want %q", label, k, got, v)
		}
	}
	ro := h.Get("Content-Security-Policy-Report-Only")
	for _, d := range []string{"default-src 'self'", "script-src 'self'", "object-src 'none'", "base-uri 'self'"} {
		if !strings.Contains(ro, d) {
			t.Errorf("%s: CSP Report-Only %q lacks %q", label, ro, d)
		}
	}
	// ★script-src に 'unsafe-inline' ・'unsafe-eval' を入れない(入れると CSP の意味が無くなる)。
	if strings.Contains(ro, "'unsafe-eval'") || strings.Contains(ro, "script-src 'self' 'unsafe-inline'") {
		t.Errorf("%s: CSP Report-Only must not relax script-src: %q", label, ro)
	}
}

func TestSecurityHeaders_OnEveryResponse(t *testing.T) {
	cases := []struct {
		label, path, host string
		status            int
	}{
		{"API", "/api/health", "localhost:47318", http.StatusOK},
		{"static index (SPA root)", "/", "localhost:47318", http.StatusOK},
		{"SPA fallback", "/combos/1", "localhost:47318", http.StatusOK},
		{"static asset", "/assets/index.js", "localhost:47318", http.StatusOK},
		{"unknown API (404)", "/api/nope", "localhost:47318", http.StatusNotFound},
		{"rejected Host (403)", "/", "evil.example", http.StatusForbidden},
	}
	for _, tc := range cases {
		t.Run(tc.label, func(t *testing.T) {
			e := shServer(t)
			req := httptest.NewRequest(http.MethodGet, tc.path, nil)
			req.Host = tc.host
			rec := httptest.NewRecorder()
			e.ServeHTTP(rec, req)
			if rec.Code != tc.status {
				t.Fatalf("status = %d, want %d", rec.Code, tc.status)
			}
			assertSecurityHeaders(t, tc.label, rec.Header())
		})
	}
}
