package middleware_test

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/model"
)

// M48-05: 利用者のセッション(Cookie tacpendium_user)の解決。★これは認証ではない
// (DES-002 §8)——入場の可否は簡易パスワードが決め、本 Cookie は「誰として操作するか」の札である。

// recordingResolver は渡されたセッション ID を記録し、固定の結果を返す。
type recordingResolver struct {
	gotSessionID *string
	id           int64
	ok           bool
	err          error
}

func (r recordingResolver) Resolve(_ context.Context, sessionID string) (int64, bool, error) {
	if r.gotSessionID != nil {
		*r.gotSessionID = sessionID
	}
	return r.id, r.ok, r.err
}

// serve は UserContext の後ろで RequireUserID を呼ぶハンドラへ要求を通す。
func serve(t *testing.T, resolver mw.CurrentUserResolver, req *http.Request) *httptest.ResponseRecorder {
	t.Helper()
	e := echo.New()
	e.Use(mw.UserContext(resolver))
	e.GET("/api/tags", func(c *echo.Context) error {
		id, err := mw.RequireUserID(c)
		if err != nil {
			return mw.RespondUserError(c, err)
		}
		return c.JSON(http.StatusOK, map[string]int64{"userId": id})
	})
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec
}

func TestUserContext_PassesSessionCookieToResolver(t *testing.T) {
	var got string
	req := httptest.NewRequest(http.MethodGet, "/api/tags", nil)
	req.AddCookie(&http.Cookie{Name: mw.UserSessionCookieName, Value: "sid-1"})
	rec := serve(t, recordingResolver{gotSessionID: &got, id: 7, ok: true}, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200 (body=%s)", rec.Code, rec.Body.String())
	}
	if got != "sid-1" {
		t.Errorf("resolver に渡ったセッション ID = %q, want sid-1", got)
	}
	var body map[string]int64
	if err := json.NewDecoder(rec.Body).Decode(&body); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if body["userId"] != 7 {
		t.Errorf("userId = %d, want 7", body["userId"])
	}
}

// ★X-User-Id は読まない(M48-05 §9.4-3＝一度に移す)。古いタブが古い id をヘッダで
// 送っても、その利用者として操作できてはならない。
func TestUserContext_IgnoresLegacyUserIDHeader(t *testing.T) {
	var got string
	req := httptest.NewRequest(http.MethodGet, "/api/tags", nil)
	req.Header.Set("X-User-Id", "2")
	rec := serve(t, recordingResolver{gotSessionID: &got, ok: false}, req)

	if rec.Code != http.StatusPreconditionRequired {
		t.Fatalf("status = %d, want 428(ヘッダで利用者が決まってはならない)", rec.Code)
	}
	if got != "" {
		t.Errorf("resolver に渡ったセッション ID = %q, want 空", got)
	}
}

// ★決まらないときは 428 current_user_required。既定の利用者へ倒さない(M48-05 §4.2)。
func TestRequireUserID_Returns428WhenUndetermined(t *testing.T) {
	rec := serve(t, recordingResolver{ok: false}, httptest.NewRequest(http.MethodGet, "/api/tags", nil))
	if rec.Code != http.StatusPreconditionRequired {
		t.Fatalf("status = %d, want 428", rec.Code)
	}
	var body struct {
		Error struct {
			Code string `json:"code"`
		} `json:"error"`
	}
	if err := json.NewDecoder(rec.Body).Decode(&body); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if body.Error.Code != model.ErrorCodeCurrentUserRequired {
		t.Errorf("code = %q, want %q", body.Error.Code, model.ErrorCodeCurrentUserRequired)
	}
}

func TestRequireUserID_Returns500WhenResolverErrors(t *testing.T) {
	rec := serve(t, recordingResolver{err: errors.New("boom")}, httptest.NewRequest(http.MethodGet, "/api/tags", nil))
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
}

// ★UserContext は要求を止めない。利用者を使わない API は選択の有無と無関係に動く。
func TestUserContext_DoesNotBlockRoutesThatDoNotNeedUser(t *testing.T) {
	e := echo.New()
	e.Use(mw.UserContext(recordingResolver{ok: false}))
	e.GET("/api/moves", func(c *echo.Context) error { return c.NoContent(http.StatusNoContent) })
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/moves", nil))
	if rec.Code != http.StatusNoContent {
		t.Errorf("status = %d, want 204", rec.Code)
	}
}

// ミドルウェアを通していない文脈では利用者を偽装しない(エラーを返す)。
func TestRequireUserID_ErrorsWithoutMiddleware(t *testing.T) {
	e := echo.New()
	c := e.NewContext(httptest.NewRequest(http.MethodGet, "/api/tags", nil), httptest.NewRecorder())
	id, err := mw.RequireUserID(c)
	if err == nil || id != 0 {
		t.Errorf("RequireUserID = (%d, %v), want (0, error)", id, err)
	}
	if errors.Is(err, mw.ErrCurrentUserRequired) {
		t.Errorf("ミドルウェア未設置は 428 ではなく 500 側に倒すこと: %v", err)
	}
}
