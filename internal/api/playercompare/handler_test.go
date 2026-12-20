package playercompare_test

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	pchandler "github.com/plexiblinp/tacpendium/internal/api/playercompare"
	"github.com/plexiblinp/tacpendium/internal/model"
	pcrepo "github.com/plexiblinp/tacpendium/internal/repository/playercompare"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	pcsvc "github.com/plexiblinp/tacpendium/internal/service/playercompare"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
	"github.com/plexiblinp/tacpendium/internal/testutil/usertest"
)

// M67-01 §4.2 ・§5: 他プレイヤー比較の API(実 DB と実サービスを通す)。
//
// ★正常系 ・428(利用者が決まらない)・他の利用者の記録は 404(一覧にも出ない)・400 ・削除の 204。
// ★「他の利用者は 404」を外す破壊確認(§4.5-1)で赤くなるのはここである。

// newRouter は利用者が決まらない(Default 0＝本番で 2 人以上 ・セッション無し)ルータを返す。
// ⇒ Cookie を付けない要求は 428 になる。
func newRouter(t *testing.T) (*sql.DB, *echo.Echo, string) {
	t.Helper()
	db := dbtest.Setup(t)
	userB := dbtest.Insert(t, db, "users", dbtest.Cols{"name": "M67-01 B"})
	e := echo.New()
	e.Use(mw.UserContext(usertest.Resolver{Default: 0}))
	h := pchandler.NewHandler(pcsvc.New(pcrepo.New(db), &combosvc.CharacterAdapter{DB: db}))
	pchandler.RegisterRoutes(e.Group("/api"), h)
	return db, e, strconv.FormatInt(userB, 10)
}

func request(e *echo.Echo, method, path, body, userID string) *httptest.ResponseRecorder {
	var req *http.Request
	if body == "" {
		req = httptest.NewRequest(method, path, nil)
	} else {
		req = httptest.NewRequest(method, path, strings.NewReader(body))
		req.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
	}
	if userID != "" {
		req.AddCookie(usertest.Cookie(userID))
	}
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec
}

func decode[T any](t *testing.T, rec *httptest.ResponseRecorder) T {
	t.Helper()
	var v T
	if err := json.Unmarshal(rec.Body.Bytes(), &v); err != nil {
		t.Fatalf("decode: %v (body=%s)", err, rec.Body.String())
	}
	return v
}

const sampleBody = `{
  "title": "比較 1",
  "selfCharacterId": 1,
  "opponentCategory": "胴着",
  "targets": [
    {"tier": "below", "name": "下の人", "items": [{"groupKind": "can", "text": "対空"}]},
    {"tier": "pro", "name": "プロ", "externalId": "123456789"}
  ],
  "axes": [{"name": "投げ", "values": [{"targetIndex": 1, "text": "抜ける"}]}]
}`

func TestCRUD_HappyPath(t *testing.T) {
	_, e, userB := newRouter(t)

	rec := request(e, http.MethodPost, "/api/player-compare/sessions", sampleBody, userB)
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST status = %d (body=%s)", rec.Code, rec.Body.String())
	}
	created := decode[map[string]any](t, rec)
	// JSON は camelCase。相手は Tier の並び(pro が先)。評価の targetIndex はその並びでの添字。
	for _, k := range []string{"id", "title", "selfCharacterId", "opponentCharacterId", "opponentCategory", "selfState", "createdAt", "updatedAt", "targets", "axes"} {
		if _, ok := created[k]; !ok {
			t.Errorf("応答にキー %q が無い: %v", k, created)
		}
	}
	targets := created["targets"].([]any)
	first := targets[0].(map[string]any)
	if first["tier"] != "pro" || first["externalId"] != "123456789" {
		t.Errorf("targets[0] = %v", first)
	}
	if _, ok := first["items"].([]any); !ok {
		t.Errorf("項目の無い相手の items は [](null にしない): %v", first["items"])
	}
	val := created["axes"].([]any)[0].(map[string]any)["values"].([]any)[0].(map[string]any)
	if val["targetIndex"] != 0.0 {
		t.Errorf("評価の targetIndex = %v, want 0(応答の並び)", val["targetIndex"])
	}
	id := strconv.FormatInt(int64(created["id"].(float64)), 10)

	rec = request(e, http.MethodGet, "/api/player-compare/sessions/"+id, "", userB)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET status = %d", rec.Code)
	}

	rec = request(e, http.MethodGet, "/api/player-compare/sessions?limit=10&offset=0", "", userB)
	if rec.Code != http.StatusOK {
		t.Fatalf("list status = %d", rec.Code)
	}
	list := decode[model.PlayerCompareSessionList](t, rec)
	if list.Total != 1 || list.Count != 1 || list.Items[0].TargetCount != 2 || *list.Items[0].Title != "比較 1" {
		t.Errorf("list = %+v", list)
	}
	if rec := request(e, http.MethodGet, "/api/player-compare/sessions?selfCharacterId=999999", "", userB); decode[model.PlayerCompareSessionList](t, rec).Total != 0 {
		t.Errorf("自キャラの絞り込みが効いていない")
	}

	rec = request(e, http.MethodPut, "/api/player-compare/sessions/"+id, `{"title":"置き換えた","targets":[],"axes":[]}`, userB)
	if rec.Code != http.StatusOK {
		t.Fatalf("PUT status = %d (body=%s)", rec.Code, rec.Body.String())
	}
	replaced := decode[model.PlayerCompareSession](t, rec)
	if *replaced.Title != "置き換えた" || len(replaced.Targets) != 0 || replaced.SelfCharacterID != nil {
		t.Errorf("PUT = %+v", replaced)
	}

	rec = request(e, http.MethodDelete, "/api/player-compare/sessions/"+id, "", userB)
	if rec.Code != http.StatusNoContent || rec.Body.Len() != 0 {
		t.Fatalf("DELETE status = %d body=%q", rec.Code, rec.Body.String())
	}
	if rec := request(e, http.MethodGet, "/api/player-compare/sessions/"+id, "", userB); rec.Code != http.StatusNotFound {
		t.Errorf("削除後の GET status = %d, want 404", rec.Code)
	}
}

func TestOtherUsersSessionIs404(t *testing.T) {
	db, e, userB := newRouter(t)
	rec := request(e, http.MethodPost, "/api/player-compare/sessions", sampleBody, userB)
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST status = %d", rec.Code)
	}
	id := strconv.FormatInt(decode[model.PlayerCompareSession](t, rec).ID, 10)
	const userA = "1"

	for _, tc := range []struct{ method, body string }{
		{http.MethodGet, ""},
		{http.MethodPut, `{"title":"乗っ取り","targets":[],"axes":[]}`},
		{http.MethodDelete, ""},
	} {
		rec := request(e, tc.method, "/api/player-compare/sessions/"+id, tc.body, userA)
		if rec.Code != http.StatusNotFound {
			t.Errorf("%s(他の利用者) status = %d, want 404 (body=%s)", tc.method, rec.Code, rec.Body.String())
			continue
		}
		// ★存在しない記録と同じ応答(存在を漏らさない)。
		missing := request(e, tc.method, "/api/player-compare/sessions/999999", tc.body, userA)
		if missing.Code != rec.Code || missing.Body.String() != rec.Body.String() {
			t.Errorf("%s: 他の利用者の記録と存在しない記録の応答が違う: %q vs %q", tc.method, rec.Body.String(), missing.Body.String())
		}
	}
	list := decode[model.PlayerCompareSessionList](t, request(e, http.MethodGet, "/api/player-compare/sessions", "", userA))
	if list.Total != 0 || len(list.Items) != 0 || list.Items == nil {
		t.Errorf("他の利用者の一覧に出た / null: %+v", list)
	}
	// 持ち主の記録は変わっていない。
	var title string
	if err := db.QueryRow(`SELECT title FROM player_compare_sessions WHERE id = ?`, id).Scan(&title); err != nil || title != "比較 1" {
		t.Errorf("持ち主の記録が変わった: %q (%v)", title, err)
	}
}

func TestNoUserIs428(t *testing.T) {
	_, e, _ := newRouter(t)
	for _, tc := range []struct{ method, path, body string }{
		{http.MethodGet, "/api/player-compare/sessions", ""},
		{http.MethodPost, "/api/player-compare/sessions", sampleBody},
		{http.MethodGet, "/api/player-compare/sessions/1", ""},
		{http.MethodPut, "/api/player-compare/sessions/1", sampleBody},
		{http.MethodDelete, "/api/player-compare/sessions/1", ""},
	} {
		rec := request(e, tc.method, tc.path, tc.body, "")
		if rec.Code != http.StatusPreconditionRequired || !strings.Contains(rec.Body.String(), model.ErrorCodeCurrentUserRequired) {
			t.Errorf("%s %s status = %d body=%s, want 428 current_user_required", tc.method, tc.path, rec.Code, rec.Body.String())
		}
	}
}

func TestBadRequests(t *testing.T) {
	_, e, userB := newRouter(t)
	for _, tc := range []struct {
		name, method, path, body, code string
	}{
		{"id が数でない", http.MethodGet, "/api/player-compare/sessions/abc", "", "invalid_id"},
		{"id が 0", http.MethodDelete, "/api/player-compare/sessions/0", "", "invalid_id"},
		{"本文が JSON でない", http.MethodPost, "/api/player-compare/sessions", `{`, "invalid_request"},
		{"検査で落ちる", http.MethodPost, "/api/player-compare/sessions", `{"targets":[{"tier":"great"}]}`, model.ErrorCodeValidationFailed},
	} {
		t.Run(tc.name, func(t *testing.T) {
			rec := request(e, tc.method, tc.path, tc.body, userB)
			if rec.Code != http.StatusBadRequest || !strings.Contains(rec.Body.String(), `"code":"`+tc.code+`"`) {
				t.Errorf("status = %d body=%s, want 400 %s", rec.Code, rec.Body.String(), tc.code)
			}
		})
	}
	// validation_failed は issues[] に検証コードと本文の位置を載せる。
	rec := request(e, http.MethodPost, "/api/player-compare/sessions", `{"targets":[{"tier":"great"}]}`, userB)
	body := rec.Body.String()
	if !strings.Contains(body, pcsvc.CodePC01Enum) || !strings.Contains(body, `"field":"targets[0].tier"`) {
		t.Errorf("issues に VAL-PC01 ・targets[0].tier が無い: %s", body)
	}
}
