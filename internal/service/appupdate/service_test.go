package appupdate_test

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/plexiblinp/tacpendium/internal/infra/datadir"
	"github.com/plexiblinp/tacpendium/internal/service/appupdate"
)

// M49-02 指示書 §5「サーバの確認」「この版は知らせない」(2026-10-03 に「小さく表示する」へ改めた)
// 「切る」「送るもの」の表。
//
// ★★本物の GitHub へは通信しない —— すべて httptest の偽の GitHub に向ける。

// fakeGitHub は releases/latest の偽物。受けた要求を記録する。
type fakeGitHub struct {
	srv   *httptest.Server
	calls atomic.Int32

	mu       sync.Mutex
	status   int
	body     string
	delay    time.Duration
	lastReq  *http.Request
	lastBody []byte
}

func newFakeGitHub(t *testing.T) *fakeGitHub {
	t.Helper()
	f := &fakeGitHub{status: http.StatusOK}
	f.srv = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		f.calls.Add(1)
		body, _ := io.ReadAll(r.Body)
		f.mu.Lock()
		f.lastReq = r.Clone(context.Background())
		f.lastBody = body
		status, resp, delay := f.status, f.body, f.delay
		f.mu.Unlock()
		if delay > 0 {
			select {
			case <-time.After(delay):
			case <-r.Context().Done():
				return
			}
		}
		w.WriteHeader(status)
		_, _ = io.WriteString(w, resp)
	}))
	t.Cleanup(f.srv.Close)
	return f
}

func (f *fakeGitHub) respond(status int, body string) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.status, f.body = status, body
}

func (f *fakeGitHub) release(tag string) {
	f.respond(http.StatusOK,
		`{"tag_name":"`+tag+`","html_url":"https://github.com/plexiblinp/tacpendium/releases/tag/`+tag+`","draft":false,"prerelease":false}`)
}

// releaseWithBody は本文(body)つきの応答を返す(M49-03)。body は JSON の値をそのまま
// 渡す(文字列なら json.Marshal 済みのもの。null ・数値も渡せる)。
func (f *fakeGitHub) releaseWithBody(tag, bodyJSON string) {
	f.respond(http.StatusOK,
		`{"tag_name":"`+tag+`","html_url":"https://github.com/plexiblinp/tacpendium/releases/tag/`+tag+`","draft":false,"prerelease":false,"body":`+bodyJSON+`}`)
}

// jsonString は文字列を JSON の文字列にする。
func jsonString(t *testing.T, s string) string {
	t.Helper()
	b, err := json.Marshal(s)
	if err != nil {
		t.Fatalf("json.Marshal: %v", err)
	}
	return string(b)
}

type svcOpts struct {
	current string
	enabled bool
	dir     string
	timeout time.Duration
}

func newSvc(t *testing.T, f *fakeGitHub, o svcOpts) *appupdate.Service {
	t.Helper()
	client := appupdate.NewHTTPClient()
	if o.timeout > 0 {
		client.Timeout = o.timeout
	}
	if o.current == "" {
		o.current = "0.2.0"
	}
	return appupdate.New(appupdate.Options{
		Endpoint:       f.srv.URL + "/repos/plexiblinp/tacpendium/releases/latest",
		CurrentVersion: o.current,
		Enabled:        o.enabled,
		Dir:            o.dir,
		Client:         client,
		Now:            func() time.Time { return time.Date(2026, 10, 2, 12, 0, 0, 0, time.UTC) },
	})
}

// captureLog は slog の既定の出力を差し替える(起動時の失敗がログにだけ残ることを見る)。
func captureLog(t *testing.T) *bytes.Buffer {
	t.Helper()
	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&buf, nil)))
	t.Cleanup(func() { slog.SetDefault(prev) })
	return &buf
}

func TestCheckNow_NewerVersion(t *testing.T) {
	f := newFakeGitHub(t)
	f.release("v0.3.0")
	svc := newSvc(t, f, svcOpts{enabled: true, dir: t.TempDir()})

	st, err := svc.CheckNow(context.Background())
	if err != nil {
		t.Fatalf("CheckNow: %v", err)
	}
	if !st.UpdateAvailable || st.LatestVersion != "0.3.0" {
		t.Fatalf("status = %+v, want UpdateAvailable latest=0.3.0", st)
	}
	if st.ReleaseURL != "https://github.com/plexiblinp/tacpendium/releases/tag/v0.3.0" {
		t.Errorf("ReleaseURL = %q", st.ReleaseURL)
	}
	if st.CheckedAt.IsZero() || st.CurrentVersion != "0.2.0" || !st.Enabled {
		t.Errorf("status = %+v", st)
	}
}

func TestCheckNow_SameVersionIsNotAnUpdate(t *testing.T) {
	f := newFakeGitHub(t)
	f.release("v0.2.0")
	svc := newSvc(t, f, svcOpts{enabled: true, dir: t.TempDir()})

	st, err := svc.CheckNow(context.Background())
	if err != nil {
		t.Fatalf("CheckNow: %v", err)
	}
	if st.UpdateAvailable || st.LatestVersion != "0.2.0" || st.CheckedAt.IsZero() {
		t.Fatalf("status = %+v, want 最新(UpdateAvailable=false)", st)
	}
}

func TestCheckNow_OlderVersionIsNotAnUpdate(t *testing.T) {
	f := newFakeGitHub(t)
	f.release("v0.1.0")
	svc := newSvc(t, f, svcOpts{enabled: true})
	if st, err := svc.CheckNow(context.Background()); err != nil || st.UpdateAvailable {
		t.Fatalf("status = %+v err=%v", st, err)
	}
}

// ★応答の html_url が公式のリリースのページでなければ使わない(誘導先は固定)。
func TestCheckNow_ForeignReleaseURLIsReplaced(t *testing.T) {
	for _, u := range []string{
		"https://evil.example/releases/v0.3.0",
		"https://github.com/plexiblinp/tacpendium/releases/../../other/repo",
		"https://github.com/plexiblinp/tacpendium/releases/tag/%2e%2e/x/../../../other",
		"http://github.com/plexiblinp/tacpendium/releases/tag/v0.3.0",
		"https://user@github.com/plexiblinp/tacpendium/releases/tag/v0.3.0",
		"https://github.com.evil.example/plexiblinp/tacpendium/releases/tag/v0.3.0",
		"javascript:alert(1)",
	} {
		t.Run(u, func(t *testing.T) {
			f := newFakeGitHub(t)
			f.respond(http.StatusOK, `{"tag_name":"v0.3.0","html_url":"`+u+`"}`)
			svc := newSvc(t, f, svcOpts{enabled: true})
			st, err := svc.CheckNow(context.Background())
			if err != nil {
				t.Fatal(err)
			}
			if st.ReleaseURL != appupdate.ReleasesPageURL {
				t.Fatalf("ReleaseURL = %q, want %q", st.ReleaseURL, appupdate.ReleasesPageURL)
			}
		})
	}
}

// 失敗の原因ごとの分類(手動の失敗は理由が出る)。
func TestCheckNow_FailureKinds(t *testing.T) {
	cases := []struct {
		name   string
		setup  func(f *fakeGitHub)
		closed bool
		want   appupdate.FailureKind
	}{
		{"404", func(f *fakeGitHub) { f.respond(http.StatusNotFound, `{"message":"Not Found"}`) }, false, appupdate.FailureBadResponse},
		{"403 上限", func(f *fakeGitHub) { f.respond(http.StatusForbidden, `{"message":"API rate limit exceeded"}`) }, false, appupdate.FailureRateLimited},
		{"429 上限", func(f *fakeGitHub) { f.respond(http.StatusTooManyRequests, ``) }, false, appupdate.FailureRateLimited},
		{"500", func(f *fakeGitHub) { f.respond(http.StatusInternalServerError, ``) }, false, appupdate.FailureBadResponse},
		{"壊れた JSON", func(f *fakeGitHub) { f.respond(http.StatusOK, `{"tag_name":`) }, false, appupdate.FailureBadResponse},
		{"tag_name が無い", func(f *fakeGitHub) { f.respond(http.StatusOK, `{}`) }, false, appupdate.FailureBadResponse},
		{"読めない版", func(f *fakeGitHub) { f.release("nightly") }, false, appupdate.FailureBadResponse},
		{"つながらない", func(f *fakeGitHub) {}, true, appupdate.FailureUnreachable},
		{"タイムアウト", func(f *fakeGitHub) {
			f.release("v0.3.0")
			f.mu.Lock()
			f.delay = 2 * time.Second
			f.mu.Unlock()
		}, false, appupdate.FailureUnreachable},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := newFakeGitHub(t)
			tc.setup(f)
			svc := newSvc(t, f, svcOpts{enabled: true, timeout: 200 * time.Millisecond})
			if tc.closed {
				f.srv.Close()
			}
			st, err := svc.CheckNow(context.Background())
			var ce *appupdate.CheckError
			if !errors.As(err, &ce) {
				t.Fatalf("err = %v, want *CheckError", err)
			}
			if ce.Kind != tc.want {
				t.Fatalf("kind = %q, want %q (err=%v)", ce.Kind, tc.want, err)
			}
			// ★失敗は「新しい版がある」にしない。
			if st.UpdateAvailable {
				t.Fatalf("失敗なのに UpdateAvailable: %+v", st)
			}
		})
	}
}

// ★失敗しても、最後に成功した結果は消さない。
func TestCheckNow_FailureKeepsLastResult(t *testing.T) {
	f := newFakeGitHub(t)
	f.release("v0.3.0")
	svc := newSvc(t, f, svcOpts{enabled: true})
	if _, err := svc.CheckNow(context.Background()); err != nil {
		t.Fatal(err)
	}
	f.respond(http.StatusTooManyRequests, ``)
	st, err := svc.CheckNow(context.Background())
	if err == nil {
		t.Fatal("2 回目は失敗するはず")
	}
	if !st.UpdateAvailable || st.LatestVersion != "0.3.0" {
		t.Fatalf("status = %+v, want 前の結果を保つ", st)
	}
}

// ★★起動時の自動の確認の失敗は、画面向けの状態に出ずログにだけ残る(決定 #9)。
func TestCheckOnStartup_FailureGoesOnlyToLog(t *testing.T) {
	logs := captureLog(t)
	f := newFakeGitHub(t)
	f.respond(http.StatusForbidden, `{"message":"API rate limit exceeded"}`)
	svc := newSvc(t, f, svcOpts{enabled: true})

	svc.CheckOnStartup(context.Background())

	st, err := svc.Status()
	if err != nil {
		t.Fatal(err)
	}
	if st.UpdateAvailable || st.LatestVersion != "" || !st.CheckedAt.IsZero() {
		t.Fatalf("起動時の失敗が状態に出ている: %+v", st)
	}
	if !strings.Contains(logs.String(), "update check at startup failed") ||
		!strings.Contains(logs.String(), "rate_limited") {
		t.Fatalf("ログに残っていない: %s", logs.String())
	}
	if f.calls.Load() != 1 {
		t.Fatalf("calls = %d, want 1", f.calls.Load())
	}
}

func TestCheckOnStartup_Success(t *testing.T) {
	f := newFakeGitHub(t)
	f.release("v0.3.0")
	svc := newSvc(t, f, svcOpts{enabled: true})
	svc.CheckOnStartup(context.Background())
	if st, _ := svc.Status(); !st.UpdateAvailable || st.LatestVersion != "0.3.0" {
		t.Fatalf("status = %+v", st)
	}
}

// ★★切ったら問い合わせが 0 回(偽の GitHub が呼ばれない)。
func TestDisabled_NoRequests(t *testing.T) {
	f := newFakeGitHub(t)
	f.release("v0.3.0")
	svc := newSvc(t, f, svcOpts{enabled: false, dir: t.TempDir()})

	svc.CheckOnStartup(context.Background())
	if _, err := svc.CheckNow(context.Background()); !errors.Is(err, appupdate.ErrDisabled) {
		t.Fatalf("CheckNow err = %v, want ErrDisabled", err)
	}
	st, err := svc.Status()
	if err != nil {
		t.Fatal(err)
	}
	if st.Enabled || st.UpdateAvailable {
		t.Fatalf("status = %+v", st)
	}
	if err := svc.Collapse(); !errors.Is(err, appupdate.ErrNothingToCollapse) {
		t.Fatalf("Collapse err = %v", err)
	}
	if n := f.calls.Load(); n != 0 {
		t.Fatalf("切っているのに %d 回問い合わせた", n)
	}
}

// ★★送るのは版の問い合わせだけ —— 認証・Cookie・本文が無く、User-Agent が在る。
// User-Agent にアプリの版も載せない。
func TestRequest_SendsOnlyTheVersionQuery(t *testing.T) {
	f := newFakeGitHub(t)
	f.release("v0.3.0")
	svc := newSvc(t, f, svcOpts{enabled: true, current: "0.2.0"})
	if _, err := svc.CheckNow(context.Background()); err != nil {
		t.Fatal(err)
	}
	f.mu.Lock()
	r, body := f.lastReq, f.lastBody
	f.mu.Unlock()

	if r.Method != http.MethodGet {
		t.Errorf("method = %s, want GET", r.Method)
	}
	if r.URL.Path != "/repos/plexiblinp/tacpendium/releases/latest" || r.URL.RawQuery != "" {
		t.Errorf("path = %s?%s", r.URL.Path, r.URL.RawQuery)
	}
	if len(body) != 0 {
		t.Errorf("本文を送っている: %q", body)
	}
	ua := r.Header.Get("User-Agent")
	if ua == "" {
		t.Error("User-Agent が無い(GitHub に拒否される)")
	}
	if strings.Contains(ua, "0.2.0") {
		t.Errorf("User-Agent にアプリの版が載っている: %q", ua)
	}
	for _, h := range []string{"Authorization", "Cookie", "X-Requested-With"} {
		if v := r.Header.Get(h); v != "" {
			t.Errorf("%s を送っている: %q", h, v)
		}
	}
	// ★送るヘッダはこの 4 つだけ(Go が足す Accept-Encoding を含む)。
	allowed := map[string]bool{"User-Agent": true, "Accept": true, "X-Github-Api-Version": true, "Accept-Encoding": true}
	for k := range r.Header {
		if !allowed[k] {
			t.Errorf("想定外のヘッダ %s: %q", k, r.Header.Get(k))
		}
	}
}

// ★★「小さく表示する」(畳む)—— 畳んでも知らせ(UpdateAvailable)は消えず、畳んだ版の
// あいだは CollapsedVersion が入り、もっと新しい版が出たら外れる
// (在る条件と無い条件の両方＝playbook §4.75。2026-10-03 開発者決定で「この版は知らせない」から改めた)。
func TestCollapse_KeepsNoticeWhileSameVersion_ExpandsOnNewer(t *testing.T) {
	dir := t.TempDir()
	f := newFakeGitHub(t)
	f.release("v0.3.0")
	svc := newSvc(t, f, svcOpts{enabled: true, dir: dir})

	st, err := svc.CheckNow(context.Background())
	if err != nil || !st.UpdateAvailable || st.CollapsedVersion != "" {
		t.Fatalf("前提: status=%+v err=%v", st, err)
	}
	if err := svc.Collapse(); err != nil {
		t.Fatalf("Collapse: %v", err)
	}
	// ★畳んでも知らせは消えない。畳んだことだけが載る。
	st, _ = svc.Status()
	if !st.UpdateAvailable || st.CollapsedVersion != "0.3.0" || st.LatestVersion != "0.3.0" {
		t.Fatalf("畳んだ後 = %+v", st)
	}
	// 確かめ直しても同じ版なら畳んだまま。
	st, _ = svc.CheckNow(context.Background())
	if !st.UpdateAvailable || st.CollapsedVersion != "0.3.0" {
		t.Fatalf("同じ版で確かめ直した後 = %+v", st)
	}
	// もっと新しい版が出たら畳みが外れる(大きいバナーへ戻る)。
	f.release("v0.4.0")
	st, _ = svc.CheckNow(context.Background())
	if !st.UpdateAvailable || st.LatestVersion != "0.4.0" || st.CollapsedVersion != "" {
		t.Fatalf("新しい版で畳みが外れない: %+v", st)
	}
	// ★記録はファイルに在る(再起動しても効く)。
	n, ok, err := datadir.ReadAppUpdateNotice(dir)
	if err != nil || !ok || n.CollapsedVersion != "0.3.0" {
		t.Fatalf("file = %+v ok=%v err=%v", n, ok, err)
	}
	// ★別のサービス(再起動の後)でも、同じ版なら畳んだまま。
	f.release("v0.3.0")
	svc2 := newSvc(t, f, svcOpts{enabled: true, dir: dir})
	if st, _ := svc2.CheckNow(context.Background()); !st.UpdateAvailable || st.CollapsedVersion != "0.3.0" {
		t.Fatalf("再起動の後 = %+v", st)
	}
}

func TestCollapse_Errors(t *testing.T) {
	f := newFakeGitHub(t)
	f.release("v0.2.0")
	svc := newSvc(t, f, svcOpts{enabled: true, dir: t.TempDir()})
	// 未確認・最新のときは知らせる版が無い。
	if err := svc.Collapse(); !errors.Is(err, appupdate.ErrNothingToCollapse) {
		t.Fatalf("未確認: %v", err)
	}
	_, _ = svc.CheckNow(context.Background())
	if err := svc.Collapse(); !errors.Is(err, appupdate.ErrNothingToCollapse) {
		t.Fatalf("最新: %v", err)
	}
	// データディレクトリが無いと保存できない(成功を返さない)。
	f.release("v0.3.0")
	noDir := newSvc(t, f, svcOpts{enabled: true})
	_, _ = noDir.CheckNow(context.Background())
	if err := noDir.Collapse(); !errors.Is(err, appupdate.ErrNoDataDir) {
		t.Fatalf("dir なし: %v", err)
	}
}

// 開発中のビルド(0.0.0-dev)でも比べる(M49-01 の DefaultVersion。どのリリースより古い)。
func TestCheckNow_DevBuildCompares(t *testing.T) {
	f := newFakeGitHub(t)
	f.release("v0.2.0")
	svc := newSvc(t, f, svcOpts{enabled: true, current: "0.0.0-dev"})
	if st, err := svc.CheckNow(context.Background()); err != nil || !st.UpdateAvailable {
		t.Fatalf("status = %+v err=%v", st, err)
	}
}

// ---------------------------------------------------------------------------
// M49-03 目玉の一言(指示書 §5「取り出し」「告知ファイル」)
// ---------------------------------------------------------------------------

const highlightBody = "## 変更点\n\n<!-- highlight-ja: 新キャラ アルジュンに対応 -->\n" +
	"<!-- highlight-en: Adds support for Arjun -->\n\n- 細かな修正\n"

// 同じ 1 回の応答の本文から一言が取り出され、状態に載る。★問い合わせは 1 回のまま。
func TestCheckNow_HighlightsFromSameResponse(t *testing.T) {
	f := newFakeGitHub(t)
	f.releaseWithBody("v0.3.0", jsonString(t, highlightBody))
	svc := newSvc(t, f, svcOpts{enabled: true})

	st, err := svc.CheckNow(context.Background())
	if err != nil {
		t.Fatalf("CheckNow: %v", err)
	}
	want := appupdate.Highlights{Ja: "新キャラ アルジュンに対応", En: "Adds support for Arjun"}
	if !st.UpdateAvailable || st.Highlights != want {
		t.Fatalf("status = %+v, want highlights %+v", st, want)
	}
	if n := f.calls.Load(); n != 1 {
		t.Fatalf("問い合わせ = %d 回, want 1(★一言のために通信を足さない)", n)
	}
	// GET(状態の読み出し)も同じ一言を返し、外へは出ない。
	st2, err := svc.Status()
	if err != nil || st2.Highlights != want {
		t.Fatalf("Status = %+v err=%v", st2, err)
	}
	if n := f.calls.Load(); n != 1 {
		t.Fatalf("Status で問い合わせた: %d 回", n)
	}
}

// 一言が無い ・空 ・読めない本文でも通知は今のまま出る(エラーにしない)。
func TestCheckNow_HighlightMissingOrUnreadableKeepsNotice(t *testing.T) {
	cases := []struct {
		name     string
		bodyJSON string // "" は body のキー自体が無い
	}{
		{"body のキーが無い", ""},
		{"body が null", "null"},
		{"body が数値", "42"},
		{"body が空文字", `""`},
		{"印の行が無い", `"## 変更点\n- 修正\n"`},
		{"印の行の一言が空", `"<!-- highlight-ja: -->"`},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := newFakeGitHub(t)
			if tc.bodyJSON == "" {
				f.release("v0.3.0")
			} else {
				f.releaseWithBody("v0.3.0", tc.bodyJSON)
			}
			svc := newSvc(t, f, svcOpts{enabled: true})
			st, err := svc.CheckNow(context.Background())
			if err != nil {
				t.Fatalf("一言が読めないだけでエラーになった: %v", err)
			}
			if !st.UpdateAvailable || st.LatestVersion != "0.3.0" || st.Highlights != (appupdate.Highlights{}) {
				t.Fatalf("status = %+v", st)
			}
		})
	}
}

// 一言は版に紐づく: 版が変われば入れ替わり、新しい版の本文に印が無ければ消える。
// ★新しくない版(最新である)では載らない。
func TestCheckNow_HighlightFollowsVersion(t *testing.T) {
	f := newFakeGitHub(t)
	svc := newSvc(t, f, svcOpts{enabled: true})

	f.releaseWithBody("v0.3.0", jsonString(t, "<!-- highlight-ja: 0.3.0 の目玉 -->"))
	st, _ := svc.CheckNow(context.Background())
	if st.Highlights.Ja != "0.3.0 の目玉" {
		t.Fatalf("0.3.0: %+v", st)
	}
	f.releaseWithBody("v0.4.0", jsonString(t, "<!-- highlight-ja: 0.4.0 の目玉 -->"))
	st, _ = svc.CheckNow(context.Background())
	if st.LatestVersion != "0.4.0" || st.Highlights.Ja != "0.4.0 の目玉" {
		t.Fatalf("0.4.0 へ入れ替わらない: %+v", st)
	}
	f.releaseWithBody("v0.5.0", jsonString(t, "印なし"))
	st, _ = svc.CheckNow(context.Background())
	if st.LatestVersion != "0.5.0" || st.Highlights != (appupdate.Highlights{}) {
		t.Fatalf("印の無い新しい版で前の一言が残った: %+v", st)
	}

	// 今の版と同じ(最新である)なら、本文に一言があっても載らない。
	f2 := newFakeGitHub(t)
	f2.releaseWithBody("v0.2.0", jsonString(t, highlightBody))
	st, _ = newSvc(t, f2, svcOpts{enabled: true}).CheckNow(context.Background())
	if st.UpdateAvailable || st.Highlights != (appupdate.Highlights{}) {
		t.Fatalf("最新なのに一言が載った: %+v", st)
	}
}

// 失敗した確かめ直しは、前に成功した結果(一言を含む)を消さない。
func TestCheckNow_FailureKeepsLastHighlight(t *testing.T) {
	f := newFakeGitHub(t)
	f.releaseWithBody("v0.3.0", jsonString(t, highlightBody))
	svc := newSvc(t, f, svcOpts{enabled: true})
	if _, err := svc.CheckNow(context.Background()); err != nil {
		t.Fatalf("前提: %v", err)
	}
	f.respond(http.StatusInternalServerError, "")
	st, err := svc.CheckNow(context.Background())
	if err == nil || st.Highlights.Ja != "新キャラ アルジュンに対応" {
		t.Fatalf("失敗で一言が消えた: %+v err=%v", st, err)
	}
}

// ★旧い告知ファイル(M49-02 の形＝一言を持たない)を読める。告知ファイルの形は変えて
// いない(一言はメモリの結果に持つ)ので、旧い形のまま畳みが効き、一言も載る。
func TestStatus_LegacyNoticeFileStillWorks(t *testing.T) {
	dir := t.TempDir()
	legacy := `{"collapsedVersion": "0.3.0", "at": "2026-10-04T09:00:00Z"}`
	if err := os.WriteFile(filepath.Join(dir, ".app-update-notice.json"), []byte(legacy), 0o600); err != nil {
		t.Fatalf("write legacy: %v", err)
	}
	f := newFakeGitHub(t)
	f.releaseWithBody("v0.3.0", jsonString(t, highlightBody))
	svc := newSvc(t, f, svcOpts{enabled: true, dir: dir})

	st, err := svc.CheckNow(context.Background())
	if err != nil {
		t.Fatalf("CheckNow: %v", err)
	}
	if !st.UpdateAvailable || st.CollapsedVersion != "0.3.0" || st.Highlights.Ja != "新キャラ アルジュンに対応" {
		t.Fatalf("旧い告知ファイルで = %+v", st)
	}
	// 畳み直しても告知ファイルに一言は書かれない(形は M49-02 のまま)。
	if err := svc.Collapse(); err != nil {
		t.Fatalf("Collapse: %v", err)
	}
	raw, err := os.ReadFile(filepath.Join(dir, ".app-update-notice.json"))
	if err != nil {
		t.Fatalf("read: %v", err)
	}
	if strings.Contains(string(raw), "highlight") || strings.Contains(string(raw), "アルジュン") {
		t.Fatalf("告知ファイルに一言が書かれた: %s", raw)
	}
}
