package main

import (
	"bytes"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"

	"github.com/labstack/echo/v5"

	authhandler "github.com/plexiblinp/tacpendium/internal/api/auth"
	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	appconfig "github.com/plexiblinp/tacpendium/internal/config"
	authsvc "github.com/plexiblinp/tacpendium/internal/service/auth"
	"github.com/plexiblinp/tacpendium/internal/service/loginlimit"
)

// ===========================================================================
// M53-03: アクセス元の IP を接続の相手のアドレスだけから取る(applyClientIPExtractor)
// ===========================================================================

type clientIPStore struct{ sec appconfig.SecurityConfig }

func (s *clientIPStore) Security() appconfig.SecurityConfig { return s.sec }
func (s *clientIPStore) SetPasswordHash(hash string) error  { s.sec.PasswordHash = hash; return nil }

// newClientIPServer は本番と同じ IP の取り方 ・アクセスログ ・認証の経路を持つ echo を返す。
func newClientIPServer(t *testing.T) *echo.Echo {
	t.Helper()
	hash, err := authsvc.HashPassword("correct-horse")
	if err != nil {
		t.Fatal(err)
	}
	svc := authsvc.NewService(&clientIPStore{sec: appconfig.SecurityConfig{PasswordEnabled: true, PasswordHash: hash}})

	e := echo.New()
	applyClientIPExtractor(e)
	e.Use(mw.RequestID())
	e.Use(mw.Logger())
	e.Use(mw.Auth(svc))
	authhandler.RegisterRoutes(e.Group("/api"), authhandler.NewHandler(svc, loginlimit.New(loginlimit.Options{})))
	return e
}

// spoofedLogin は同じ接続の相手から、名乗る IP のヘッダだけを毎回変えてログインに失敗する。
func spoofedLogin(e *echo.Echo, i int) *httptest.ResponseRecorder {
	req := httptest.NewRequest(http.MethodPost, authhandler.PathLogin, strings.NewReader(`{"password":"wrong-password"}`))
	req.Header.Set("Content-Type", "application/json")
	req.RemoteAddr = "192.168.1.20:50000"
	fake := "203.0.113." + strconv.Itoa(i+1)
	req.Header.Set("X-Forwarded-For", fake)
	req.Header.Set("X-Real-IP", fake)
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec
}

// ★X-Forwarded-For ・X-Real-IP を変えても、数える単位(接続の相手)は変わらない。
func TestClientIP_SpoofedHeadersDoNotEvadeLoginLimit(t *testing.T) {
	e := newClientIPServer(t)
	for i := 0; i < loginlimit.Threshold; i++ {
		if rec := spoofedLogin(e, i); rec.Code != http.StatusUnauthorized {
			t.Fatalf("failure #%d: status = %d, want 401", i+1, rec.Code)
		}
	}
	if rec := spoofedLogin(e, loginlimit.Threshold); rec.Code != http.StatusTooManyRequests {
		t.Fatalf("status = %d, want 429 (headers must not change the counted IP)", rec.Code)
	}
}

// ★アクセスログの remote_ip も、ヘッダではなく接続の相手のアドレスになる。
func TestClientIP_AccessLogUsesPeerAddress(t *testing.T) {
	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&buf, nil)))
	t.Cleanup(func() { slog.SetDefault(prev) })

	e := newClientIPServer(t)
	spoofedLogin(e, 0)

	out := buf.String()
	if !strings.Contains(out, "remote_ip=192.168.1.20") {
		t.Fatalf("access log remote_ip is not the peer address:\n%s", out)
	}
	if strings.Contains(out, "203.0.113.") {
		t.Fatalf("access log trusted a spoofed header:\n%s", out)
	}
}
