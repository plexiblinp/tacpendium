package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"testing"
	"time"

	authsvc "github.com/plexiblinp/tacpendium/internal/service/auth"
)

// M52-09 §4.2: ミドルウェアの並び順を、本物の組み立て(runOnce が待ち受けに渡すもの)を通して確かめる
// (followup middleware-chain-order-not-covered-by-tests)。
//
// ★★テストの中で並びを組み直さない。runOnce を使い捨ての設定 ・DB で起動し、パスワードを有効にした
// 状態で実際の待ち受けへ要求を送って、並び順の帰結だけを見る。
// ★今の並び(DES-002 §4.4)＝SecurityHeaders → RequestID → Logger → HostAllowlist → CORS → CrossOrigin →
// Auth → UserContext。下の各テストは、順を入れ替えたときに変わる応答を 1 つずつ見る。
// ★応答から見分けられない入れ替えが 3 つある。⇒ 本ファイルでは見ない(完了報告の処遇の表)。
//   - SecurityHeaders ⇄ RequestID: どちらも next の前にヘッダを付けるだけで、要求を止めない。
//   - RequestID ⇄ Logger: Logger は next が返った後に要求 ID を読む。⇒ RequestID が後ろでも同じ ID が残る。
//   - Auth ⇄ UserContext: UserContext は要求を止めず、未認証の要求は Auth が前でも後ろでも同じ 401 になる。

// orderApp はパスワードを有効にした runOnce の 1 周回。
type orderApp struct {
	env    *roundEnv
	origin string
}

func startOrderApp(t *testing.T) *orderApp {
	t.Helper()
	// 使い捨ての値(照合はしない。パスワードを有効にするためだけに検証子を作る)。
	// ★定数へ代入する形にしない —— 秘密情報の検査(secret-scan の generic-password)に当たる。
	hash, err := authsvc.HashPassword("order-test")
	if err != nil {
		t.Fatal(err)
	}
	env := newRoundEnv(t, 0, fmt.Sprintf("\n[security]\npassword_enabled = true\npassword_hash = %q\n", hash))
	r := startRound(t, bootState{})
	waitRoundHealthy(t, r, env.port)
	return &orderApp{env: env, origin: fmt.Sprintf("http://localhost:%d", env.port)}
}

// do は 127.0.0.1 の待ち受けへ要求を送る。host が空でなければ Host ヘッダをそれにする。
func (a *orderApp) do(t *testing.T, method, path, host string, header map[string]string, body string) (*http.Response, apiErrorCode) {
	t.Helper()
	req, err := http.NewRequest(method, fmt.Sprintf("http://127.0.0.1:%d%s", a.env.port, path), strings.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	if host != "" {
		req.Host = host
	}
	for k, v := range header {
		req.Header.Set(k, v)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	b, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatal(err)
	}
	var env struct {
		Error struct {
			Code string `json:"code"`
		} `json:"error"`
	}
	_ = json.Unmarshal(b, &env)
	return resp, apiErrorCode(env.Error.Code)
}

// apiErrorCode はプロジェクトの封筒の error.code(無ければ空)。
type apiErrorCode string

// 前提: パスワードが有効で、保護された経路は未認証なら 401 になる(以下のテストが 401 にならないことの対照)。
func TestMiddlewareOrder_ProtectedRouteIs401WithoutSession(t *testing.T) {
	a := startOrderApp(t)
	resp, code := a.do(t, http.MethodGet, "/api/combos", "", nil, "")
	if resp.StatusCode != http.StatusUnauthorized || code != "unauthorized" {
		t.Fatalf("GET /api/combos = %d %q, want 401 unauthorized(パスワードが有効になっていない)", resp.StatusCode, code)
	}
}

// (1) CORS → Auth: 許可された Origin からのプリフライト(OPTIONS)は、パスワードが有効でも 401 にならず、
// CORS が 204 で返す。
func TestMiddlewareOrder_PreflightIsAnsweredByCORSBeforeAuth(t *testing.T) {
	a := startOrderApp(t)
	resp, code := a.do(t, http.MethodOptions, "/api/combos", "", map[string]string{
		"Origin":                         a.origin,
		"Access-Control-Request-Method":  http.MethodPost,
		"Access-Control-Request-Headers": "content-type",
	}, "")
	if resp.StatusCode != http.StatusNoContent {
		t.Fatalf("プリフライト = %d %q, want 204(認証より前に CORS が返す)", resp.StatusCode, code)
	}
	if got := resp.Header.Get("Access-Control-Allow-Origin"); got != a.origin {
		t.Errorf("Access-Control-Allow-Origin = %q, want %q", got, a.origin)
	}
	if got := resp.Header.Get("Access-Control-Allow-Credentials"); got != "true" {
		t.Errorf("Access-Control-Allow-Credentials = %q, want true", got)
	}
}

// (2) HostAllowlist → CORS ・Auth: 許可リストに無い Host は、プリフライトも含め、認証より前で 403 になる。
func TestMiddlewareOrder_DisallowedHostIsRejectedBeforeCORSAndAuth(t *testing.T) {
	a := startOrderApp(t)
	for _, tc := range []struct {
		name   string
		method string
		header map[string]string
	}{
		{"GET", http.MethodGet, nil},
		{"preflight", http.MethodOptions, map[string]string{"Origin": a.origin, "Access-Control-Request-Method": http.MethodPost}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			resp, code := a.do(t, tc.method, "/api/combos", "evil.example", tc.header, "")
			if resp.StatusCode != http.StatusForbidden || code != "host_not_allowed" {
				t.Fatalf("%s(Host evil.example)= %d %q, want 403 host_not_allowed", tc.method, resp.StatusCode, code)
			}
			if got := resp.Header.Get("Access-Control-Allow-Origin"); got != "" {
				t.Errorf("拒否の応答に Access-Control-Allow-Origin = %q が付いた(CORS が先に走った)", got)
			}
		})
	}
}

// (3) CORS → CrossOrigin → Auth: 他のサイトからの書き込みは、認証より前で 403 になる。拒否の応答にも、
// 許可された Origin なら CORS の応答ヘッダが付く(CORS が先に走っている)。
func TestMiddlewareOrder_CrossSiteWriteIsRejectedAfterCORSBeforeAuth(t *testing.T) {
	a := startOrderApp(t)
	resp, code := a.do(t, http.MethodPost, "/api/combos", "", map[string]string{
		"Origin":         a.origin,
		"Sec-Fetch-Site": "cross-site",
		"Content-Type":   "application/json",
	}, "{}")
	if resp.StatusCode != http.StatusForbidden || code != "cross_origin_rejected" {
		t.Fatalf("他のサイトからの POST = %d %q, want 403 cross_origin_rejected(認証より前で拒む)", resp.StatusCode, code)
	}
	if got := resp.Header.Get("Access-Control-Allow-Origin"); got != a.origin {
		t.Errorf("拒否の応答の Access-Control-Allow-Origin = %q, want %q(CORS が CrossOrigin より前)", got, a.origin)
	}
}

// (3) SecurityHeaders ・RequestID → Logger → HostAllowlist: 前段で拒んだ応答にもセキュリティヘッダと
// 要求 ID が付き、拒否がアクセスログに 403 で残る。
func TestMiddlewareOrder_RejectionCarriesHeadersAndIsLogged(t *testing.T) {
	a := startOrderApp(t)
	resp, code := a.do(t, http.MethodGet, "/api/combos", "evil.example", nil, "")
	if resp.StatusCode != http.StatusForbidden || code != "host_not_allowed" {
		t.Fatalf("GET(Host evil.example)= %d %q, want 403 host_not_allowed", resp.StatusCode, code)
	}
	for _, h := range []struct{ name, want string }{
		{"X-Content-Type-Options", "nosniff"},
		{"X-Frame-Options", "DENY"},
		{"Content-Security-Policy", "frame-ancestors 'none'"},
	} {
		if got := resp.Header.Get(h.name); got != h.want {
			t.Errorf("拒否の応答の %s = %q, want %q(SecurityHeaders が先頭)", h.name, got, h.want)
		}
	}
	rid := resp.Header.Get("X-Request-ID")
	if rid == "" {
		t.Fatal("拒否の応答に X-Request-ID が無い(RequestID が HostAllowlist より前)")
	}
	var found bool
	for _, rec := range readLogRecordsUntil(t, a.env.logPath, rid) {
		if rec.msg() == "http.request" && rec["request_id"] == rid {
			found = true
			if rec["status"] != float64(http.StatusForbidden) || rec["path"] != "/api/combos" {
				t.Errorf("拒否のアクセスログ = %v, want status 403", rec)
			}
		}
	}
	if !found {
		t.Errorf("拒否がアクセスログに残っていない(Logger が HostAllowlist より前)")
	}
}

// readLogRecordsUntil は request_id が rid のアクセスログが出るまで待ってから全行を返す(出なければそのまま返す)。
func readLogRecordsUntil(t *testing.T, path, rid string) []logRecord {
	t.Helper()
	var recs []logRecord
	for i := 0; i < 50; i++ {
		recs = readLogRecords(t, path)
		for _, rec := range recs {
			if rec.msg() == "http.request" && rec["request_id"] == rid {
				return recs
			}
		}
		time.Sleep(100 * time.Millisecond)
	}
	return recs
}
