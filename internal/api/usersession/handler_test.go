package usersession_test

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync"
	"testing"

	"github.com/labstack/echo/v5"

	authapi "github.com/plexiblinp/tacpendium/internal/api/auth"
	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	taghandler "github.com/plexiblinp/tacpendium/internal/api/tag"
	usersessionapi "github.com/plexiblinp/tacpendium/internal/api/usersession"
	appconfig "github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/model"
	tagrepo "github.com/plexiblinp/tacpendium/internal/repository/tag"
	userrepo "github.com/plexiblinp/tacpendium/internal/repository/user"
	authsvc "github.com/plexiblinp/tacpendium/internal/service/auth"
	"github.com/plexiblinp/tacpendium/internal/service/loginlimit"
	tagsvc "github.com/plexiblinp/tacpendium/internal/service/tag"
	usersessionsvc "github.com/plexiblinp/tacpendium/internal/service/usersession"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M48-05: 選んだ利用者をサーバのセッションに持つ。本ファイルは実 DB ・実サービス ・
// 本番と同じミドルウェアの順(Auth → UserContext)で通す。
// ★破壊確認(「決まらないときに既定の利用者へ倒す」)で赤くなるのはここである。

type memStore struct {
	mu  sync.Mutex
	sec appconfig.SecurityConfig
}

func (m *memStore) Security() appconfig.SecurityConfig {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.sec
}

func (m *memStore) SetPasswordHash(hash string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.sec.PasswordHash = hash
	return nil
}

type server struct {
	db *sql.DB
	e  *echo.Echo
}

// newServer は password が空ならパスワード無効、空でなければ有効で組む。
func newServer(t *testing.T, password string) server {
	t.Helper()
	db := dbtest.Setup(t)

	store := &memStore{}
	if password != "" {
		hash, err := authsvc.HashPassword(password)
		if err != nil {
			t.Fatalf("hash: %v", err)
		}
		store.sec = appconfig.SecurityConfig{PasswordEnabled: true, PasswordHash: hash}
	}
	auth := authsvc.NewService(store)
	sessions := usersessionsvc.New(userrepo.New(db))

	e := echo.New()
	e.Use(mw.Auth(auth))
	e.Use(mw.UserContext(sessions))
	api := e.Group("/api")
	authapi.RegisterRoutes(api, authapi.NewHandler(auth, loginlimit.New(loginlimit.Options{})))
	usersessionapi.RegisterRoutes(api, usersessionapi.NewHandler(sessions))
	taghandler.RegisterRoutes(api, taghandler.NewHandler(tagsvc.New(tagrepo.New(db))))
	return server{db: db, e: e}
}

func (s server) do(t *testing.T, method, path, body string, cookies ...*http.Cookie) *httptest.ResponseRecorder {
	t.Helper()
	var req *http.Request
	if body == "" {
		req = httptest.NewRequest(method, path, nil)
	} else {
		req = httptest.NewRequest(method, path, strings.NewReader(body))
		req.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
	}
	for _, c := range cookies {
		if c != nil {
			req.AddCookie(c)
		}
	}
	rec := httptest.NewRecorder()
	s.e.ServeHTTP(rec, req)
	return rec
}

func (s server) addUser(t *testing.T, name string) int64 {
	t.Helper()
	res, err := s.db.Exec(`INSERT INTO users (name) VALUES (?)`, name)
	if err != nil {
		t.Fatalf("insert user: %v", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		t.Fatalf("last insert id: %v", err)
	}
	return id
}

func cookieNamed(rec *httptest.ResponseRecorder, name string) *http.Cookie {
	for _, c := range rec.Result().Cookies() {
		if c.Name == name {
			return c
		}
	}
	return nil
}

func sessionUserID(t *testing.T, rec *httptest.ResponseRecorder) *int64 {
	t.Helper()
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200 (body=%s)", rec.Code, rec.Body.String())
	}
	var body usersessionapi.SessionUserResponse
	if err := json.NewDecoder(rec.Body).Decode(&body); err != nil {
		t.Fatalf("decode: %v", err)
	}
	return body.UserID
}

func (s server) selectUser(t *testing.T, userID int64, cookies ...*http.Cookie) *http.Cookie {
	t.Helper()
	rec := s.do(t, http.MethodPut, "/api/session/user", `{"userId":`+strconv.FormatInt(userID, 10)+`}`, cookies...)
	if rec.Code != http.StatusOK {
		t.Fatalf("select: status = %d (body=%s)", rec.Code, rec.Body.String())
	}
	if c := cookieNamed(rec, mw.UserSessionCookieName); c != nil {
		return c
	}
	// 既存のセッションを置き換えたときも Cookie は付け直す。
	t.Fatalf("select: %s が付かなかった", mw.UserSessionCookieName)
	return nil
}

func (s server) tagNames(t *testing.T, cookies ...*http.Cookie) []string {
	t.Helper()
	rec := s.do(t, http.MethodGet, "/api/tags", "", cookies...)
	if rec.Code != http.StatusOK {
		t.Fatalf("list tags: status = %d (body=%s)", rec.Code, rec.Body.String())
	}
	var tags []model.Tag
	if err := json.NewDecoder(rec.Body).Decode(&tags); err != nil {
		t.Fatalf("decode: %v", err)
	}
	names := make([]string, 0, len(tags))
	for _, tg := range tags {
		names = append(names, tg.Name)
	}
	return names
}

func contains(names []string, want string) bool {
	for _, n := range names {
		if n == want {
			return true
		}
	}
	return false
}

// §5「利用者 1 人」: セッションが無くてもその 1 人。Cookie は付かない(今までどおり)。
func TestSoleUser_WorksWithoutSessionAndIssuesNoCookie(t *testing.T) {
	s := newServer(t, "")
	if id := sessionUserID(t, s.do(t, http.MethodGet, "/api/session/user", "")); id == nil || *id != 1 {
		t.Fatalf("GET /api/session/user = %v, want 1", id)
	}
	rec := s.do(t, http.MethodPost, "/api/tags", `{"name":"ひとりのタグ"}`)
	if rec.Code != http.StatusCreated {
		t.Fatalf("create tag: status = %d, want 201 (body=%s)", rec.Code, rec.Body.String())
	}
	if len(rec.Result().Cookies()) != 0 {
		t.Errorf("1 人で使う間に Cookie が付いた: %v", rec.Result().Cookies())
	}
}

// §5「選ぶ・読む」: 選ぶと Cookie が付き、その Cookie で同じ利用者に解決される
// (同じブラウザの別のタブは同じ Cookie を送る)。
func TestSelect_IssuesCookieAndResolvesSelectedUser(t *testing.T) {
	s := newServer(t, "")
	second := s.addUser(t, "ふたりめ")

	if id := sessionUserID(t, s.do(t, http.MethodGet, "/api/session/user", "")); id != nil {
		t.Fatalf("選ぶ前 = %d, want null", *id)
	}
	cookie := s.selectUser(t, second)

	// Cookie の属性(完了報告に書く)。
	if !cookie.HttpOnly || cookie.SameSite != http.SameSiteStrictMode || cookie.Path != "/" || cookie.Secure {
		t.Errorf("Cookie の属性 = HttpOnly:%v SameSite:%v Path:%q Secure:%v, want true/Strict/\"/\"/false",
			cookie.HttpOnly, cookie.SameSite, cookie.Path, cookie.Secure)
	}
	if id := sessionUserID(t, s.do(t, http.MethodGet, "/api/session/user", "", cookie)); id == nil || *id != second {
		t.Fatalf("選んだ後 = %v, want %d", id, second)
	}
	rec := s.do(t, http.MethodPost, "/api/tags", `{"name":"ふたりめのタグ"}`, cookie)
	if rec.Code != http.StatusCreated {
		t.Fatalf("create tag: status = %d (body=%s)", rec.Code, rec.Body.String())
	}
	if !contains(s.tagNames(t, cookie), "ふたりめのタグ") {
		t.Error("選んだ利用者のタグ一覧に、作ったタグが無い")
	}
}

// §5「切り替える」: 同じ Cookie で選び直すと、次の操作から新しい利用者になる。
func TestReselect_SwitchesNextOperationForSameCookie(t *testing.T) {
	s := newServer(t, "")
	second := s.addUser(t, "ふたりめ")
	cookie := s.selectUser(t, second)
	s.selectUser(t, 1, cookie)

	rec := s.do(t, http.MethodPost, "/api/tags", `{"name":"切り替えた後のタグ"}`, cookie)
	if rec.Code != http.StatusCreated {
		t.Fatalf("create tag: status = %d (body=%s)", rec.Code, rec.Body.String())
	}
	var created model.Tag
	if err := json.NewDecoder(rec.Body).Decode(&created); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if created.UserID != 1 {
		t.Errorf("切り替えた後のタグの持ち主 = %d, want 1", created.UserID)
	}
}

// §5「無効」: ★2 人以上でセッションが無い(再起動の後)・セッションの利用者が消えた
// (リストアの後)とき、書き込みを 428 で拒む。既定の利用者として保存しない。
func TestWrite_IsRejectedWhenCurrentUserIsUndetermined(t *testing.T) {
	s := newServer(t, "")
	s.addUser(t, "ふたりめ")
	third := s.addUser(t, "さんにんめ")

	// (a) セッション無し
	rec := s.do(t, http.MethodPost, "/api/tags", `{"name":"だれのでもないタグ"}`)
	if rec.Code != http.StatusPreconditionRequired {
		t.Fatalf("セッション無しの書き込み: status = %d, want 428 (body=%s)", rec.Code, rec.Body.String())
	}

	// (b) 選んだ利用者が消えた
	cookie := s.selectUser(t, third)
	if _, err := s.db.Exec(`DELETE FROM users WHERE id = ?`, third); err != nil {
		t.Fatalf("delete user: %v", err)
	}
	rec = s.do(t, http.MethodPost, "/api/tags", `{"name":"消えた人のタグ"}`, cookie)
	if rec.Code != http.StatusPreconditionRequired {
		t.Fatalf("消えた利用者での書き込み: status = %d, want 428 (body=%s)", rec.Code, rec.Body.String())
	}
	if id := sessionUserID(t, s.do(t, http.MethodGet, "/api/session/user", "", cookie)); id != nil {
		t.Errorf("消えた利用者のセッションが %d に解決された, want null", *id)
	}

	// ★どちらの書き込みも、誰のタグとしても残っていないこと。
	var n int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM tags WHERE name IN ('だれのでもないタグ', '消えた人のタグ')`).Scan(&n); err != nil {
		t.Fatalf("count: %v", err)
	}
	if n != 0 {
		t.Errorf("拒んだはずの書き込みが %d 件残った", n)
	}
}

// §5「別の端末」: 別の Cookie は別のセッション。Cookie を持たない端末は選択が要る。
func TestOtherBrowser_DoesNotShareSession(t *testing.T) {
	s := newServer(t, "")
	second := s.addUser(t, "ふたりめ")
	s.selectUser(t, second)

	if id := sessionUserID(t, s.do(t, http.MethodGet, "/api/session/user", "")); id != nil {
		t.Errorf("Cookie を持たない端末が %d に解決された, want null", *id)
	}
	other := s.selectUser(t, 1)
	if id := sessionUserID(t, s.do(t, http.MethodGet, "/api/session/user", "", other)); id == nil || *id != 1 {
		t.Errorf("別の端末 = %v, want 1", id)
	}
}

// ★X-User-Id は読まない(一度に移す)。ヘッダで別の利用者として書き込めない。
func TestLegacyHeader_CannotChooseUser(t *testing.T) {
	s := newServer(t, "")
	second := s.addUser(t, "ふたりめ")
	req := httptest.NewRequest(http.MethodPost, "/api/tags", strings.NewReader(`{"name":"ヘッダのタグ"}`))
	req.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
	req.Header.Set("X-User-Id", strconv.FormatInt(second, 10))
	rec := httptest.NewRecorder()
	s.e.ServeHTTP(rec, req)
	if rec.Code != http.StatusPreconditionRequired {
		t.Errorf("status = %d, want 428", rec.Code)
	}
}

func TestSelect_UnknownUserIs404(t *testing.T) {
	s := newServer(t, "")
	rec := s.do(t, http.MethodPut, "/api/session/user", `{"userId":999}`)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", rec.Code)
	}
	if cookieNamed(rec, mw.UserSessionCookieName) != nil {
		t.Error("居ない利用者を選んだのに Cookie が付いた")
	}
}

func TestSelect_InvalidBodyIs400(t *testing.T) {
	s := newServer(t, "")
	for _, body := range []string{`{"userId":0}`, `{"userId":-1}`, `not-json`} {
		if rec := s.do(t, http.MethodPut, "/api/session/user", body); rec.Code != http.StatusBadRequest {
			t.Errorf("body=%s: status = %d, want 400", body, rec.Code)
		}
	}
}

// §5「簡易パスワード」: パスワードありでも ログイン → 利用者の選択 → 保持 が成り立つ。
// ★未ログインでは選べない(保護の内側)。★利用者の Cookie は入場の代わりにならない。
func TestPasswordEnabled_LoginThenSelectThenKeep(t *testing.T) {
	s := newServer(t, "secret-pass")
	second := s.addUser(t, "ふたりめ")

	if rec := s.do(t, http.MethodPut, "/api/session/user", `{"userId":1}`); rec.Code != http.StatusUnauthorized {
		t.Fatalf("未ログインの選択: status = %d, want 401", rec.Code)
	}

	login := s.do(t, http.MethodPost, "/api/auth/login", `{"password":"secret-pass"}`)
	if login.Code != http.StatusNoContent {
		t.Fatalf("login: status = %d (body=%s)", login.Code, login.Body.String())
	}
	authCookie := cookieNamed(login, authapi.SessionCookieName)
	if authCookie == nil {
		t.Fatal("ログインでセッション Cookie が付かなかった")
	}

	userCookie := s.selectUser(t, second, authCookie)
	if id := sessionUserID(t, s.do(t, http.MethodGet, "/api/session/user", "", authCookie, userCookie)); id == nil || *id != second {
		t.Fatalf("選んだ後 = %v, want %d", id, second)
	}
	// 利用者の Cookie だけでは入場できない(パスワードの挙動は変わらない)。
	if rec := s.do(t, http.MethodGet, "/api/tags", "", userCookie); rec.Code != http.StatusUnauthorized {
		t.Errorf("利用者の Cookie だけの要求: status = %d, want 401", rec.Code)
	}
}
