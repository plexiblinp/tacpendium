package middleware_test

import (
	"bytes"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"

	"github.com/labstack/echo/v5"

	authapi "github.com/plexiblinp/tacpendium/internal/api/auth"
	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/model"
)

// ===========================================================================
// M42-06 / CHANGE-250: 他のサイトのページからの書き込み系の要求を /api の入口で拒む
//
// ★拒む側と通す側の両方を固定する(playbook §4.75)。
//   - 拒む側: 他のサイトから「単純な要求」として送れる本文の形(text/plain ・フォーム ・
//     multipart ・本文なし)ごとに代表を置き、ハンドラが 1 度も呼ばれないこと(＝データが
//     変わらないこと)を数える。
//   - 通す側: 同じアプリの画面(127.0.0.1 ／ localhost)・LAN の IP で開いた画面(別の Host)・
//     Origin を送らない curl 相当 ・Sec-Fetch-Site: same-origin ・安全なメソッド。
// ===========================================================================

const (
	coPort          = "47318"
	coAppHost       = "127.0.0.1:" + coPort
	coForeignOrigin = "https://evil.example"
)

// coServer は本番と同じ順序(CORS → CrossOrigin → Auth)で積み、ハンドラの呼ばれた回数を数える。
func coServer(t *testing.T, v *stubValidator) (*echo.Echo, *int) {
	t.Helper()
	calls := 0
	e := echo.New()
	e.Use(mw.CORS([]string{"http://localhost:" + coPort, "http://" + coAppHost, "http://192.168.1.23:" + coPort}))
	e.Use(mw.CrossOrigin())
	e.Use(mw.Auth(v))
	h := func(c *echo.Context) error {
		calls++
		return c.String(http.StatusOK, "reached")
	}
	for _, m := range []string{http.MethodGet, http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete} {
		e.Add(m, "/api/backups", h)
		e.Add(m, "/api/import/csv", h)
		e.Add(m, "/api/combos/1", h)
	}
	e.POST(authapi.PathLogin, h)
	return e, &calls
}

type coBody struct {
	name string
	body func(t *testing.T) (contentType string, body []byte)
}

// coSimpleBodies は、ブラウザが preflight なしで他のサイトから送れる本文の形(単純な要求)。
var coSimpleBodies = []coBody{
	{"text/plain", func(*testing.T) (string, []byte) {
		return "text/plain", []byte(`{"id":"manual-v1-20260926-000000.db"}`)
	}},
	{"form", func(*testing.T) (string, []byte) {
		return "application/x-www-form-urlencoded", []byte(url.Values{"id": {"x"}}.Encode())
	}},
	{"multipart", func(t *testing.T) (string, []byte) {
		var buf bytes.Buffer
		w := multipart.NewWriter(&buf)
		fw, err := w.CreateFormFile("combo_file", "combos.csv")
		if err != nil {
			t.Fatal(err)
		}
		_, _ = fw.Write([]byte("recipe\n5LP\n"))
		if err := w.Close(); err != nil {
			t.Fatal(err)
		}
		return w.FormDataContentType(), buf.Bytes()
	}},
	{"no body", func(*testing.T) (string, []byte) { return "", nil }},
}

func coDo(e *echo.Echo, method, path, host string, hdr map[string]string, contentType string, body []byte) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, bytes.NewReader(body))
	req.Host = host
	if contentType != "" {
		req.Header.Set(echo.HeaderContentType, contentType)
	}
	for k, v := range hdr {
		req.Header.Set(k, v)
	}
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec
}

// TestCrossOrigin_RejectsSimpleCrossSitePOSTs は M42-03 レビュー 中-3 の攻撃の形そのもの
// (パスワード無効 ・他のサイトから単純な POST)が、本文の形を問わず 403 で止まり、
// ハンドラへ 1 度も入らないことを固定する。
//
// ★古いブラウザ(Sec-Fetch-Site なし・Origin のみ)と今のブラウザ(両方)の 2 通りで送る。
func TestCrossOrigin_RejectsSimpleCrossSitePOSTs(t *testing.T) {
	headerSets := map[string]map[string]string{
		"Origin only":           {echo.HeaderOrigin: coForeignOrigin},
		"Origin+Sec-Fetch-Site": {echo.HeaderOrigin: coForeignOrigin, "Sec-Fetch-Site": "cross-site"},
		"Sec-Fetch-Site only":   {"Sec-Fetch-Site": "cross-site"},
	}
	for _, path := range []string{"/api/backups", "/api/import/csv", "/api/combos/1"} {
		for hname, hdr := range headerSets {
			for _, b := range coSimpleBodies {
				e, calls := coServer(t, &stubValidator{enabled: false})
				ct, body := b.body(t)
				rec := coDo(e, http.MethodPost, path, coAppHost, hdr, ct, body)
				if rec.Code != http.StatusForbidden {
					t.Errorf("POST %s [%s / %s] = %d, want 403", path, hname, b.name, rec.Code)
				}
				if *calls != 0 {
					t.Errorf("POST %s [%s / %s]: handler called %d times, want 0 (書き込みに入った)", path, hname, b.name, *calls)
				}
				if !strings.Contains(rec.Body.String(), `"code":"`+model.ErrorCodeCrossOriginRejected+`"`) {
					t.Errorf("POST %s [%s / %s]: body = %q", path, hname, b.name, rec.Body.String())
				}
			}
		}
	}
}

// TestCrossOrigin_RejectsOtherWriteMethods は PUT ・PATCH ・DELETE も入口で止まることを固定する
// (ブラウザは preflight で止めるが、サーバ側もブラウザの CORS に依存しない)。
func TestCrossOrigin_RejectsOtherWriteMethods(t *testing.T) {
	for _, m := range []string{http.MethodPut, http.MethodPatch, http.MethodDelete} {
		e, calls := coServer(t, &stubValidator{enabled: false})
		rec := coDo(e, m, "/api/combos/1", coAppHost, map[string]string{echo.HeaderOrigin: coForeignOrigin}, echo.MIMEApplicationJSON, []byte(`{}`))
		if rec.Code != http.StatusForbidden || *calls != 0 {
			t.Errorf("%s from foreign origin = %d (calls %d), want 403 (calls 0)", m, rec.Code, *calls)
		}
	}
}

// TestCrossOrigin_RejectsSameSiteOtherPort は、同じホストの別ポート(same-site)のページからの
// 書き込みも止まることを固定する(同じ PC の別アプリ ・別サービスのページ)。
func TestCrossOrigin_RejectsSameSiteOtherPort(t *testing.T) {
	e, calls := coServer(t, &stubValidator{enabled: false})
	rec := coDo(e, http.MethodPost, "/api/backups", coAppHost,
		map[string]string{echo.HeaderOrigin: "http://127.0.0.1:8080"}, "", nil)
	if rec.Code != http.StatusForbidden || *calls != 0 {
		t.Errorf("POST from other port = %d (calls %d), want 403 (calls 0)", rec.Code, *calls)
	}
}

// TestCrossOrigin_RejectsEvenWhenPasswordEnabled は、パスワード有効時も入口で先に止まる
// (401 ではなく 403)ことを固定する。★簡易パスワードの挙動(未認証の同一オリジン要求は 401)は変えない。
func TestCrossOrigin_RejectsEvenWhenPasswordEnabled(t *testing.T) {
	e, calls := coServer(t, &stubValidator{enabled: true, valid: map[string]bool{}})
	rec := coDo(e, http.MethodPost, "/api/backups", coAppHost, map[string]string{echo.HeaderOrigin: coForeignOrigin}, "", nil)
	if rec.Code != http.StatusForbidden || *calls != 0 {
		t.Errorf("foreign POST with password = %d (calls %d), want 403 (calls 0)", rec.Code, *calls)
	}
	rec = coDo(e, http.MethodPost, "/api/backups", coAppHost, map[string]string{echo.HeaderOrigin: "http://" + coAppHost}, "", nil)
	if rec.Code != http.StatusUnauthorized {
		t.Errorf("same-origin POST without session = %d, want 401 (簡易パスワードの挙動が変わった)", rec.Code)
	}
}

// TestCrossOrigin_AllowsLegitimateWrites は正規の操作が通ることを固定する。
func TestCrossOrigin_AllowsLegitimateWrites(t *testing.T) {
	cases := []struct {
		name string
		host string
		hdr  map[string]string
	}{
		{"same app via 127.0.0.1", coAppHost, map[string]string{echo.HeaderOrigin: "http://" + coAppHost}},
		{"same app via localhost", "localhost:" + coPort, map[string]string{echo.HeaderOrigin: "http://localhost:" + coPort}},
		{"LAN IP (primary)", "192.168.1.23:" + coPort, map[string]string{echo.HeaderOrigin: "http://192.168.1.23:" + coPort}},
		// ★許可 Origin の一覧(CORS)に無い副 NIC の IP でも、その画面から見れば同一オリジンなので通る。
		{"LAN IP (secondary NIC)", "10.0.0.5:" + coPort, map[string]string{echo.HeaderOrigin: "http://10.0.0.5:" + coPort}},
		// ★Vite dev ／ preview の proxy(changeOrigin:false)は Host と Origin が揃ったまま届く。
		{"Vite preview proxy", "localhost:5273", map[string]string{echo.HeaderOrigin: "http://localhost:5273"}},
		{"Sec-Fetch-Site same-origin", coAppHost, map[string]string{echo.HeaderOrigin: "http://" + coAppHost, "Sec-Fetch-Site": "same-origin"}},
		{"Sec-Fetch-Site none (user typed)", coAppHost, map[string]string{"Sec-Fetch-Site": "none"}},
		// ★curl 相当 ・Playwright の request は Origin を送らない(DES-002 §8.2 歯止め b)。
		{"no Origin (curl)", coAppHost, nil},
	}
	for _, c := range cases {
		for _, b := range coSimpleBodies {
			e, calls := coServer(t, &stubValidator{enabled: false})
			ct, body := b.body(t)
			rec := coDo(e, http.MethodPost, "/api/backups", c.host, c.hdr, ct, body)
			if rec.Code != http.StatusOK || *calls != 1 {
				t.Errorf("%s [%s] = %d (calls %d), want 200 (calls 1)", c.name, b.name, rec.Code, *calls)
			}
		}
		e, calls := coServer(t, &stubValidator{enabled: false})
		rec := coDo(e, http.MethodPost, "/api/combos/1", c.host, c.hdr, echo.MIMEApplicationJSON, []byte(`{}`))
		if rec.Code != http.StatusOK || *calls != 1 {
			t.Errorf("%s [json] = %d (calls %d), want 200", c.name, rec.Code, *calls)
		}
	}
}

// TestCrossOrigin_SafeMethodsAreNotChecked は GET ・HEAD ・OPTIONS が対象外であることを固定する。
func TestCrossOrigin_SafeMethodsAreNotChecked(t *testing.T) {
	e, calls := coServer(t, &stubValidator{enabled: false})
	rec := coDo(e, http.MethodGet, "/api/backups", coAppHost, map[string]string{echo.HeaderOrigin: coForeignOrigin, "Sec-Fetch-Site": "cross-site"}, "", nil)
	if rec.Code != http.StatusOK || *calls != 1 {
		t.Errorf("GET from foreign = %d (calls %d), want 200", rec.Code, *calls)
	}
	// ★プリフライトは CORS が 204 で先に返す(パスワード有効でも 401 ・403 にならない)。
	e2, _ := coServer(t, &stubValidator{enabled: true, valid: map[string]bool{}})
	rec = coDo(e2, http.MethodOptions, "/api/backups", coAppHost, map[string]string{
		echo.HeaderOrigin: "http://192.168.1.23:" + coPort, echo.HeaderAccessControlRequestMethod: http.MethodPost,
	}, "", nil)
	if rec.Code != http.StatusNoContent {
		t.Errorf("preflight = %d, want 204", rec.Code)
	}
}
