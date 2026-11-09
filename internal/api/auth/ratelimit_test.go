package auth_test

// M53-03: パスワードの照合の試行回数の制限(ハンドラの層)。
// ★数え方そのもの(倍々 ・上限 ・捨て方)は internal/service/loginlimit のテストが固定する。
// ここでは「照合の経路のすべてで数える」「待ちの間は照合しない」「429 以外の応答は変えない」を固定する。

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/labstack/echo/v5"

	authapi "github.com/plexiblinp/tacpendium/internal/api/auth"
	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	appconfig "github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/model"
	authsvc "github.com/plexiblinp/tacpendium/internal/service/auth"
	"github.com/plexiblinp/tacpendium/internal/service/loginlimit"
)

const (
	rlPassword = "correct-horse"
	rlWrong    = `{"password":"wrong-password"}`
	rlRight    = `{"password":"correct-horse"}`
	// rlRemote は httptest.NewRequest の既定の RemoteAddr(192.0.2.1)と別の LAN の相手。
	rlRemote = "192.168.1.20:50000"
)

// countingStore は照合のたびに読まれる Security() の回数を数える(待ちの間に照合していないことを示す)。
type countingStore struct {
	memStore
	reads atomic.Int64
}

func (s *countingStore) Security() appconfig.SecurityConfig {
	s.reads.Add(1)
	return s.memStore.Security()
}

type rlClock struct{ t time.Time }

func (c *rlClock) now() time.Time { return c.t }

func newRateLimitedServer(t *testing.T) (*echo.Echo, *countingStore, *rlClock) {
	t.Helper()
	hash, err := authsvc.HashPassword(rlPassword)
	if err != nil {
		t.Fatalf("HashPassword: %v", err)
	}
	store := &countingStore{}
	store.sec = appconfig.SecurityConfig{PasswordEnabled: true, PasswordHash: hash}
	clk := &rlClock{t: time.Date(2026, 10, 21, 12, 0, 0, 0, time.UTC)}

	svc := authsvc.NewService(store)
	e := echo.New()
	e.Use(mw.Auth(svc))
	api := e.Group("/api")
	authapi.RegisterRoutes(api, authapi.NewHandler(svc, loginlimit.New(loginlimit.Options{Now: clk.now})))
	return e, store, clk
}

func postFrom(e *echo.Echo, remote, path, body string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(http.MethodPost, path, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.RemoteAddr = remote
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec
}

func failLogins(t *testing.T, e *echo.Echo, remote string, n int) {
	t.Helper()
	for i := 0; i < n; i++ {
		rec := postFrom(e, remote, authapi.PathLogin, rlWrong)
		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("failure #%d: status = %d, want 401", i+1, rec.Code)
		}
	}
}

func assertTooMany(t *testing.T, rec *httptest.ResponseRecorder, wantRetryAfter string) {
	t.Helper()
	if rec.Code != http.StatusTooManyRequests {
		t.Fatalf("status = %d, want 429 (body=%s)", rec.Code, rec.Body.String())
	}
	if got := rec.Header().Get("Retry-After"); got != wantRetryAfter {
		t.Fatalf("Retry-After = %q, want %q", got, wantRetryAfter)
	}
	if got := errorCodeOf(t, rec); got != model.ErrorCodeTooManyAttempts {
		t.Fatalf("code = %q, want %q", got, model.ErrorCodeTooManyAttempts)
	}
	for _, c := range rec.Result().Cookies() {
		if c.Name == authapi.SessionCookieName && c.Value != "" {
			t.Fatalf("429 must not issue a session cookie: %+v", c)
		}
	}
}

func TestLogin_RateLimit_BlocksAfterThreshold(t *testing.T) {
	e, _, _ := newRateLimitedServer(t)
	failLogins(t, e, rlRemote, loginlimit.Threshold)

	assertTooMany(t, postFrom(e, rlRemote, authapi.PathLogin, rlWrong), "30")
}

// ★待ちの間は正しいパスワードでも照合しない(照合すると応答の違いで正解が分かる)。
func TestLogin_RateLimit_DoesNotVerifyWhileBlocked(t *testing.T) {
	e, store, _ := newRateLimitedServer(t)
	failLogins(t, e, rlRemote, loginlimit.Threshold)

	before := store.reads.Load()
	assertTooMany(t, postFrom(e, rlRemote, authapi.PathLogin, rlRight), "30")
	if after := store.reads.Load(); after != before {
		t.Fatalf("password was verified while blocked (Security() read %d times)", after-before)
	}
}

func TestLogin_RateLimit_UnlocksAfterWait(t *testing.T) {
	e, _, clk := newRateLimitedServer(t)
	failLogins(t, e, rlRemote, loginlimit.Threshold)

	clk.t = clk.t.Add(10 * time.Second)
	assertTooMany(t, postFrom(e, rlRemote, authapi.PathLogin, rlRight), "20")

	clk.t = clk.t.Add(20 * time.Second)
	if rec := postFrom(e, rlRemote, authapi.PathLogin, rlRight); rec.Code != http.StatusNoContent {
		t.Fatalf("after wait: status = %d, want 204", rec.Code)
	}
}

func TestLogin_RateLimit_SuccessResetsCount(t *testing.T) {
	e, _, _ := newRateLimitedServer(t)
	failLogins(t, e, rlRemote, loginlimit.Threshold-1)
	if rec := postFrom(e, rlRemote, authapi.PathLogin, rlRight); rec.Code != http.StatusNoContent {
		t.Fatalf("status = %d, want 204", rec.Code)
	}
	failLogins(t, e, rlRemote, loginlimit.Threshold-1)
	if rec := postFrom(e, rlRemote, authapi.PathLogin, rlRight); rec.Code != http.StatusNoContent {
		t.Fatalf("count was not reset by success: status = %d, want 204", rec.Code)
	}
}

func TestLogin_RateLimit_CountsPerIP(t *testing.T) {
	e, _, _ := newRateLimitedServer(t)
	failLogins(t, e, rlRemote, loginlimit.Threshold)

	if rec := postFrom(e, "192.168.1.21:50000", authapi.PathLogin, rlRight); rec.Code != http.StatusNoContent {
		t.Fatalf("other IP: status = %d, want 204", rec.Code)
	}
}

// §9.4-2 の決定 (a): PC の上(ループバック)からの失敗は数えない。
func TestLogin_RateLimit_LoopbackIsNotLimited(t *testing.T) {
	for _, remote := range []string{"127.0.0.1:50000", "[::1]:50000"} {
		t.Run(remote, func(t *testing.T) {
			e, _, _ := newRateLimitedServer(t)
			failLogins(t, e, remote, loginlimit.Threshold*2)
			if rec := postFrom(e, remote, authapi.PathLogin, rlRight); rec.Code != http.StatusNoContent {
				t.Fatalf("status = %d, want 204", rec.Code)
			}
		})
	}
}

// ★ゲートが無効でも失敗として数える(理由を区別しない契約を保つ)。429 以外は invalid_password のまま。
func TestLogin_RateLimit_RejectionBelowThresholdIsUnchanged(t *testing.T) {
	e, store, _ := newRateLimitedServer(t)
	store.sec.PasswordEnabled = false
	for i := 0; i < loginlimit.Threshold; i++ {
		rec := postFrom(e, rlRemote, authapi.PathLogin, rlRight)
		if rec.Code != http.StatusUnauthorized || errorCodeOf(t, rec) != "invalid_password" {
			t.Fatalf("#%d: status = %d code = %q, want 401 invalid_password", i+1, rec.Code, errorCodeOf(t, rec))
		}
	}
	assertTooMany(t, postFrom(e, rlRemote, authapi.PathLogin, rlRight), "30")
}

// パスワードの変更の経路(現在のパスワードの照合)も数え、待ちの間は照合しない。
func TestSetPassword_RateLimit_CountsWrongCurrent(t *testing.T) {
	e, store, _ := newRateLimitedServer(t)
	wrongChange := `{"currentPassword":"wrong-password","newPassword":"next-password"}`
	for i := 0; i < loginlimit.Threshold; i++ {
		if rec := postFrom(e, rlRemote, authapi.PathPassword, wrongChange); rec.Code != http.StatusUnauthorized {
			t.Fatalf("#%d: status = %d, want 401", i+1, rec.Code)
		}
	}

	hashBefore := store.memStore.Security().PasswordHash
	before := store.reads.Load()
	rightChange := `{"currentPassword":"correct-horse","newPassword":"next-password"}`
	assertTooMany(t, postFrom(e, rlRemote, authapi.PathPassword, rightChange), "30")
	if after := store.reads.Load(); after != before {
		t.Fatalf("current password was verified while blocked")
	}
	if store.memStore.Security().PasswordHash != hashBefore {
		t.Fatalf("password was changed while blocked")
	}
}

// ログインと変更は同じ数を共有する(経路を替えても逃れられない)。
func TestRateLimit_SharedAcrossLoginAndSetPassword(t *testing.T) {
	e, _, _ := newRateLimitedServer(t)
	failLogins(t, e, rlRemote, loginlimit.Threshold)

	rightChange := `{"currentPassword":"correct-horse","newPassword":"next-password"}`
	assertTooMany(t, postFrom(e, rlRemote, authapi.PathPassword, rightChange), "30")
}

// 新しい値の規則違反(400)は照合の前に返るため数えない。
func TestSetPassword_RateLimit_RuleViolationIsNotCounted(t *testing.T) {
	e, _, _ := newRateLimitedServer(t)
	tooShort := `{"currentPassword":"wrong-password","newPassword":"ab"}`
	for i := 0; i < loginlimit.Threshold*2; i++ {
		if rec := postFrom(e, rlRemote, authapi.PathPassword, tooShort); rec.Code != http.StatusBadRequest {
			t.Fatalf("#%d: status = %d, want 400", i+1, rec.Code)
		}
	}
	if rec := postFrom(e, rlRemote, authapi.PathLogin, rlRight); rec.Code != http.StatusNoContent {
		t.Fatalf("status = %d, want 204", rec.Code)
	}
}

// ★同時に送った要求でも、照合に入れるのは閾値までである(M53-03 レビュー 高-1)。
// 照合(PBKDF2)は Begin と Finish の間で走る。Begin が走っている照合の数も数えるため、
// 閾値を越えた分は照合せずに 429 になる。
func TestLogin_RateLimit_ConcurrentRequestsCannotExceedThreshold(t *testing.T) {
	e, _, _ := newRateLimitedServer(t)

	const n = 20
	codes := make(chan int, n)
	start := make(chan struct{})
	var wg sync.WaitGroup
	for i := 0; i < n; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			<-start
			codes <- postFrom(e, rlRemote, authapi.PathLogin, rlWrong).Code
		}()
	}
	close(start)
	wg.Wait()
	close(codes)

	verified, refused := 0, 0
	for code := range codes {
		switch code {
		case http.StatusUnauthorized:
			verified++
		case http.StatusTooManyRequests:
			refused++
		default:
			t.Fatalf("unexpected status %d", code)
		}
	}
	if verified > loginlimit.Threshold {
		t.Fatalf("%d requests were verified concurrently, want <= %d", verified, loginlimit.Threshold)
	}
	if verified+refused != n {
		t.Fatalf("verified %d + refused %d != %d", verified, refused, n)
	}
}
