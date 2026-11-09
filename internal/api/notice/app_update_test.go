package notice_test

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"

	"github.com/labstack/echo/v5"

	noticeapi "github.com/plexiblinp/tacpendium/internal/api/notice"
	"github.com/plexiblinp/tacpendium/internal/service/appupdate"
)

// M49-02: 更新通知の経路 3 本(CHANGE-261)。
//
// ★★本物の GitHub へは通信しない —— 本物のサービスを httptest の偽の GitHub に向ける。

type fakeRelease struct {
	mu     sync.Mutex
	status int
	body   string
	calls  int
}

func (f *fakeRelease) set(status int, body string) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.status, f.body = status, body
}

func newAppUpdateServer(t *testing.T, enabled bool, dir string) (*echo.Echo, *fakeRelease) {
	t.Helper()
	f := &fakeRelease{status: http.StatusNotFound}
	gh := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		f.mu.Lock()
		f.calls++
		status, body := f.status, f.body
		f.mu.Unlock()
		w.WriteHeader(status)
		_, _ = io.WriteString(w, body)
	}))
	t.Cleanup(gh.Close)

	svc := appupdate.New(appupdate.Options{
		Endpoint:       gh.URL,
		CurrentVersion: "0.2.0",
		Enabled:        enabled,
		Dir:            dir,
	})
	e := echo.New()
	noticeapi.RegisterAppUpdateRoutes(e.Group("/api"), noticeapi.NewAppUpdateHandler(svc))
	return e, f
}

func doAppUpdate(t *testing.T, e *echo.Echo, method, path string) (*httptest.ResponseRecorder, map[string]any) {
	t.Helper()
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, httptest.NewRequest(method, path, nil))
	var body map[string]any
	if rec.Body.Len() > 0 {
		if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
			t.Fatalf("decode %s %s: %v (%s)", method, path, err, rec.Body.String())
		}
	}
	return rec, body
}

func TestAppUpdate_FlowNewerCollapseNewer(t *testing.T) {
	e, f := newAppUpdateServer(t, true, t.TempDir())

	// 未確認: 200、updateAvailable=false、latestVersion は出ない。
	rec, body := doAppUpdate(t, e, http.MethodGet, "/api/notices/app-update")
	if rec.Code != http.StatusOK || body["updateAvailable"] != false || body["enabled"] != true ||
		body["currentVersion"] != "0.2.0" {
		t.Fatalf("初期 = %d %v", rec.Code, body)
	}
	if _, ok := body["latestVersion"]; ok {
		t.Fatalf("未確認なのに latestVersion がある: %v", body)
	}

	f.set(http.StatusOK, `{"tag_name":"v0.3.0","html_url":"https://github.com/plexiblinp/tacpendium/releases/tag/v0.3.0"}`)
	rec, body = doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/check")
	if rec.Code != http.StatusOK || body["updateAvailable"] != true || body["latestVersion"] != "0.3.0" ||
		body["releaseUrl"] != "https://github.com/plexiblinp/tacpendium/releases/tag/v0.3.0" {
		t.Fatalf("check = %d %v", rec.Code, body)
	}
	if _, ok := body["checkError"]; ok {
		t.Fatalf("成功なのに checkError: %v", body)
	}
	if _, ok := body["checkedAt"]; !ok {
		t.Fatalf("checkedAt が無い: %v", body)
	}

	rec, _ = doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/collapse")
	if rec.Code != http.StatusNoContent {
		t.Fatalf("collapse = %d", rec.Code)
	}
	// ★畳んでも知らせは消えない(updateAvailable は true のまま、collapsedVersion が載る)。
	_, body = doAppUpdate(t, e, http.MethodGet, "/api/notices/app-update")
	if body["updateAvailable"] != true || body["collapsedVersion"] != "0.3.0" || body["latestVersion"] != "0.3.0" {
		t.Fatalf("畳んだ後 = %v", body)
	}
	// ★旧名の経路は無い。
	if rec, _ := doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/dismiss"); rec.Code != http.StatusNotFound &&
		rec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("旧名の /dismiss が残っている: %d", rec.Code)
	}

	f.set(http.StatusOK, `{"tag_name":"v0.4.0","html_url":"https://github.com/plexiblinp/tacpendium/releases/tag/v0.4.0"}`)
	_, body = doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/check")
	if body["updateAvailable"] != true || body["latestVersion"] != "0.4.0" {
		t.Fatalf("新しい版 = %v", body)
	}
	if _, ok := body["collapsedVersion"]; ok {
		t.Fatalf("新しい版なのに collapsedVersion: %v", body)
	}
}

// ★手動の失敗は 200 で原因が出る(決定 #9)。
func TestAppUpdate_CheckFailureReturnsReason(t *testing.T) {
	cases := map[int]string{
		http.StatusForbidden:       "rate_limited",
		http.StatusTooManyRequests: "rate_limited",
		http.StatusNotFound:        "bad_response",
	}
	for status, want := range cases {
		e, f := newAppUpdateServer(t, true, t.TempDir())
		f.set(status, `{}`)
		rec, body := doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/check")
		if rec.Code != http.StatusOK || body["checkError"] != want || body["updateAvailable"] != false {
			t.Fatalf("status %d: %d %v, want checkError=%s", status, rec.Code, body, want)
		}
		// ★GET には失敗が出ない(手動の結果は POST の応答にだけ載る)。
		_, got := doAppUpdate(t, e, http.MethodGet, "/api/notices/app-update")
		if _, ok := got["checkError"]; ok {
			t.Fatalf("GET に checkError が出ている: %v", got)
		}
	}
}

// ★★切ったら 409 で、問い合わせは 0 回。
func TestAppUpdate_Disabled(t *testing.T) {
	e, f := newAppUpdateServer(t, false, t.TempDir())
	f.set(http.StatusOK, `{"tag_name":"v0.3.0"}`)

	rec, body := doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/check")
	if rec.Code != http.StatusConflict {
		t.Fatalf("check = %d %v, want 409", rec.Code, body)
	}
	if code := body["error"].(map[string]any)["code"]; code != "update_check_disabled" {
		t.Fatalf("code = %v", code)
	}
	_, body = doAppUpdate(t, e, http.MethodGet, "/api/notices/app-update")
	if body["enabled"] != false || body["updateAvailable"] != false {
		t.Fatalf("GET = %v", body)
	}
	// ★切っているときの「小さく表示する」も 409(知らせる版が無い。再レビュー 再低-3)。
	rec, body = doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/collapse")
	if rec.Code != http.StatusConflict || body["error"].(map[string]any)["code"] != "no_update_to_collapse" {
		t.Fatalf("collapse = %d %v", rec.Code, body)
	}
	if f.calls != 0 {
		t.Fatalf("切っているのに %d 回問い合わせた", f.calls)
	}
}

func TestAppUpdate_CollapseErrors(t *testing.T) {
	// 知らせる版が無い → 409。
	e, _ := newAppUpdateServer(t, true, t.TempDir())
	rec, body := doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/collapse")
	if rec.Code != http.StatusConflict || body["error"].(map[string]any)["code"] != "no_update_to_collapse" {
		t.Fatalf("collapse = %d %v", rec.Code, body)
	}

	// ★データディレクトリが未設定 → 500(保存できないのに成功を返さない)。
	e, f := newAppUpdateServer(t, true, "")
	f.set(http.StatusOK, `{"tag_name":"v0.3.0"}`)
	doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/check")
	rec, _ = doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/collapse")
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("dir なし = %d, want 500", rec.Code)
	}
}

// errService は Status の IO 失敗(畳んだ記録を読めない)を起こす。
type errService struct{ err error }

func (s errService) Status() (appupdate.Status, error) { return appupdate.Status{}, s.err }
func (s errService) CheckNow(context.Context) (appupdate.Status, error) {
	return appupdate.Status{}, s.err
}
func (s errService) Collapse() error { return s.err }

func TestAppUpdate_GetInternalError(t *testing.T) {
	e := echo.New()
	noticeapi.RegisterAppUpdateRoutes(e.Group("/api"), noticeapi.NewAppUpdateHandler(errService{errors.New("io")}))
	rec, body := doAppUpdate(t, e, http.MethodGet, "/api/notices/app-update")
	if rec.Code != http.StatusInternalServerError || body["error"].(map[string]any)["code"] != "internal_error" {
		t.Fatalf("GET = %d %v", rec.Code, body)
	}
	// ★CheckError でも ErrDisabled でもない失敗は 500(原因を偽らない)。
	rec, _ = doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/check")
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("check = %d, want 500", rec.Code)
	}
}

// M49-03: 応答に目玉の一言(highlightJa / highlightEn)が出る。印が無ければキーごと出ない。
// ★HTML のタグは文字のまま返す(エスケープも描画もしない。画面がテキストとして描く)。
func TestAppUpdate_Highlights(t *testing.T) {
	e, f := newAppUpdateServer(t, true, t.TempDir())
	body := "<!-- highlight-ja: <b>新キャラ</b> に対応 -->\n<!-- highlight-en: Adds Arjun -->\n"
	raw, err := json.Marshal(map[string]string{
		"tag_name": "v0.3.0",
		"html_url": "https://github.com/plexiblinp/tacpendium/releases/tag/v0.3.0",
		"body":     body,
	})
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	f.set(http.StatusOK, string(raw))

	rec, got := doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/check")
	if rec.Code != http.StatusOK || got["highlightJa"] != "<b>新キャラ</b> に対応" || got["highlightEn"] != "Adds Arjun" {
		t.Fatalf("check = %d %v", rec.Code, got)
	}
	_, got = doAppUpdate(t, e, http.MethodGet, "/api/notices/app-update")
	if got["highlightJa"] != "<b>新キャラ</b> に対応" || got["highlightEn"] != "Adds Arjun" {
		t.Fatalf("get = %v", got)
	}

	// 印の無い新しい版: 一言のキーは出ず、通知は今のまま。
	f.set(http.StatusOK, `{"tag_name":"v0.4.0","html_url":"https://github.com/plexiblinp/tacpendium/releases/tag/v0.4.0","body":"- 修正"}`)
	_, got = doAppUpdate(t, e, http.MethodPost, "/api/notices/app-update/check")
	if got["updateAvailable"] != true || got["latestVersion"] != "0.4.0" {
		t.Fatalf("印なし = %v", got)
	}
	for _, k := range []string{"highlightJa", "highlightEn"} {
		if _, ok := got[k]; ok {
			t.Fatalf("印が無いのに %s が出た: %v", k, got)
		}
	}
}
