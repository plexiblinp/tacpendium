// Package appupdate は、アプリの新しい版が出たかをサーバが確かめる(M49-02・更新通知)。
//
// 位置づけ(M49-overview §3 の決定 11 件・CHANGE-261): **知らせるだけ**(構想 §12 の方式 B)。
// 自動でダウンロードしない・置き換えない。
//
//   - 問い合わせるのはサーバだけ(決定 #1)。画面(ブラウザ)は外へ出ない。
//   - 取得先は公開リポの GitHub REST `releases/latest`(決定 #2)。前リリース・下書きは
//     GitHub 側が除く。
//   - 起動時に 1 回 ＋ 設定画面の「今すぐ確かめる」(決定 #3)。定期の確認はしない。
//     結果はメモリに持つ(再起動で消えてよい)。
//   - 切る = config.toml の [update_check] enabled(決定 #5)。切ったら 1 回も問い合わせない。
//   - 畳む = 「小さく表示する」(決定 #5 を 2026-10-03 に開発者が改めた)。大きいバナーを
//     灰色の小さな 1 行へ畳むだけで、知らせそのもの(UpdateAvailable)は消さない。
//   - 失敗(決定 #9) = 起動時の自動の確認はログにだけ残し、画面向けの状態に載せない。
//     「今すぐ確かめる」は原因(FailureKind)を返す。
//
// ★★このパッケージはアプリが初めて外へ出る通信である。⇒ 送るのは版の問い合わせだけ
// (GET・本文なし・認証なし・Cookie なし)。User-Agent にアプリの版も載せない。
package appupdate

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"path"
	"strings"
	"sync"
	"time"

	"github.com/plexiblinp/tacpendium/internal/infra/datadir"
)

const (
	// DefaultEndpoint は版を問い合わせる先(公開リポ plexiblinp/tacpendium)。
	DefaultEndpoint = "https://api.github.com/repos/plexiblinp/tacpendium/releases/latest"
	// ReleasesPageURL は公式のリリースのページ(最新)。応答の html_url が使えないときの案内先。
	ReleasesPageURL = "https://github.com/plexiblinp/tacpendium/releases/latest"
	// releasePagePathPrefix は応答の html_url を案内先に使ってよいパスの範囲
	// (https://github.com の下に限る)。
	//
	// ★誘導先はアプリが固定で持つ(構想 §12)。⇒ 応答が別のホスト・別のリポを指していたら
	// 使わず、ReleasesPageURL へ差し替える。★パスは正規化してから比べる(../ で抜けさせない)。
	releasePagePathPrefix = "/plexiblinp/tacpendium/releases/"

	// DefaultTimeout は 1 回の問い合わせの上限(推測で決めた値。指示書 §9.2)。
	DefaultTimeout = 10 * time.Second

	// userAgent は GitHub が求める User-Agent(無いと拒否される)。★アプリの版は載せない。
	userAgent = "Tacpendium-update-check"
	// githubAPIVersion は GitHub REST の版の指定。
	githubAPIVersion = "2022-11-28"
	// maxResponseBytes は応答を読む上限。
	maxResponseBytes = 1 << 20
)

// FailureKind は「今すぐ確かめる」が失敗した原因(画面が文言を選ぶ)。
//
// ★値は web/src/constants/app-update.ts と同期する(AGENTS.md §4 の列挙同期)。
type FailureKind string

const (
	// FailureUnreachable はつながらない(DNS・接続・タイムアウト)。
	FailureUnreachable FailureKind = "unreachable"
	// FailureRateLimited は GitHub の上限(403 / 429)。認証なしは IP ごとに 1 時間 60 回。
	FailureRateLimited FailureKind = "rate_limited"
	// FailureBadResponse は応答がおかしい(それ以外の状態コード・壊れた JSON・読めない版)。
	FailureBadResponse FailureKind = "bad_response"
)

// CheckError は問い合わせの失敗(原因つき)。
type CheckError struct {
	Kind FailureKind
	Err  error
}

func (e *CheckError) Error() string { return fmt.Sprintf("appupdate: %s: %v", e.Kind, e.Err) }
func (e *CheckError) Unwrap() error { return e.Err }

var (
	// ErrDisabled は確認が切られている(config.toml の [update_check] enabled = false)。
	ErrDisabled = errors.New("appupdate: update check is disabled")
	// ErrNothingToCollapse は知らせる新しい版が無いのに「小さく表示する」が要求された。
	ErrNothingToCollapse = errors.New("appupdate: no update to collapse")
	// ErrNoDataDir はデータディレクトリが未設定で「小さく表示する」を保存できない。
	ErrNoDataDir = errors.New("appupdate: data dir is not configured")
)

// Options は Service の生成の引数。
type Options struct {
	// Endpoint は問い合わせる先。空なら DefaultEndpoint。
	// ★本番のバイナリでは常に DefaultEndpoint である(差し替えの口は debug ビルドだけ =
	// cmd/tacpendium/updatecheck_endpoint_*.go)。テストは偽の GitHub を指す。
	Endpoint string
	// CurrentVersion はアプリが名乗る版(health.Version)。
	CurrentVersion string
	// Enabled は config.toml の [update_check] enabled。
	Enabled bool
	// Dir はデータディレクトリ(= filepath.Dir(dbPath))。「小さく表示する」の保存先。
	Dir string
	// Client は問い合わせに使う HTTP クライアント。nil なら NewHTTPClient()。
	Client *http.Client
	// Now は時刻の口(テスト用)。nil なら time.Now。
	Now func() time.Time
}

// NewHTTPClient は問い合わせ用のクライアントを返す。
//
// ★Transport は http.DefaultTransport の複製 —— 環境変数のプロキシ(HTTPS_PROXY 等)に従う。
// ★Jar を持たない —— Cookie を保存も送信もしない。
func NewHTTPClient() *http.Client {
	return &http.Client{
		Timeout:   DefaultTimeout,
		Transport: http.DefaultTransport.(*http.Transport).Clone(),
	}
}

// Status は画面向けの状態。
type Status struct {
	CurrentVersion string
	Enabled        bool
	// LatestVersion は最後に成功した問い合わせで知った最新の版(v を外した形)。未確認なら空。
	LatestVersion string
	// ReleaseURL は案内先(公式のリリースのページ)。LatestVersion が空なら空。
	ReleaseURL string
	// UpdateAvailable は「最新の版が今より新しい」。★畳んでも true のまま(知らせは消さない)。
	UpdateAvailable bool
	// CollapsedVersion は LatestVersion の知らせを畳んでいる(小さく表示する)ときだけ入る。
	// ⇒ 画面は UpdateAvailable と本項目で「大きいバナー / 小さな 1 行」を出し分ける。
	CollapsedVersion string
	// CheckedAt は最後に成功した問い合わせの時刻。未確認ならゼロ値。
	CheckedAt time.Time
	// Highlights は最新の版の目玉の一言(M49-03)。★UpdateAvailable のときだけ入る
	// (新しい版の知らせと同じ単位。版が変われば入れ替わる)。無ければ空文字。
	Highlights Highlights
}

// result は最後に成功した問い合わせの結果。
type result struct {
	latest     string
	releaseURL string
	newer      bool
	checkedAt  time.Time
	// highlights は同じ応答の本文から取り出した一言(M49-03)。結果ごと差し替わる。
	highlights Highlights
}

// Service は版の確認と、その結果(メモリ)を持つ。並行に呼んでよい。
type Service struct {
	endpoint string
	current  string
	enabled  bool
	dir      string
	client   *http.Client
	now      func() time.Time

	mu   sync.Mutex
	last *result
}

// New は Service を生成する。
func New(opts Options) *Service {
	s := &Service{
		endpoint: opts.Endpoint,
		current:  opts.CurrentVersion,
		enabled:  opts.Enabled,
		dir:      opts.Dir,
		client:   opts.Client,
		now:      opts.Now,
	}
	if s.endpoint == "" {
		s.endpoint = DefaultEndpoint
	}
	if s.client == nil {
		s.client = NewHTTPClient()
	}
	if s.now == nil {
		s.now = time.Now
	}
	return s
}

// CheckOnStartup は起動時の 1 回の確認である。呼び手は goroutine で呼ぶ(起動を待たせない)。
//
// ★★失敗はログにだけ残す(決定 #9)。画面向けの状態には何も載らない。
// ★切られていたら何もしない(問い合わせ 0 回)。
func (s *Service) CheckOnStartup(ctx context.Context) {
	if !s.enabled {
		slog.InfoContext(ctx, "update check is disabled by config; skipped")
		return
	}
	if err := s.check(ctx); err != nil {
		if ctx.Err() != nil {
			return // 終了の途中。失敗として残さない。
		}
		kind := FailureBadResponse
		var ce *CheckError
		if errors.As(err, &ce) {
			kind = ce.Kind
		}
		slog.WarnContext(ctx, "update check at startup failed",
			slog.String("kind", string(kind)), slog.String("err", err.Error()))
	}
}

// CheckNow は「今すぐ確かめる」である。確かめ直したうえで状態を返す。
//
// 失敗したときは *CheckError を返す(原因つき)。★そのときも状態は返す
// (最後に成功した結果を保つ。失敗で「新しい版がある」を消さない)。
// 切られていたら ErrDisabled を返し、問い合わせない。
func (s *Service) CheckNow(ctx context.Context) (Status, error) {
	if !s.enabled {
		return Status{CurrentVersion: s.current}, ErrDisabled
	}
	checkErr := s.check(ctx)
	if checkErr != nil {
		slog.WarnContext(ctx, "update check (manual) failed", slog.String("err", checkErr.Error()))
	}
	st, err := s.Status()
	if err != nil {
		return st, err
	}
	return st, checkErr
}

// Status は画面向けの状態を返す。★起動時の失敗は載せない(決定 #9)。
func (s *Service) Status() (Status, error) {
	st := Status{CurrentVersion: s.current, Enabled: s.enabled}
	s.mu.Lock()
	last := s.last
	s.mu.Unlock()
	if last == nil {
		return st, nil
	}
	st.LatestVersion = last.latest
	st.ReleaseURL = last.releaseURL
	st.CheckedAt = last.checkedAt
	if !last.newer {
		return st, nil
	}
	st.UpdateAvailable = true
	st.Highlights = last.highlights
	if s.dir != "" {
		n, ok, err := datadir.ReadAppUpdateNotice(s.dir)
		if err != nil {
			return st, err
		}
		// ★畳んだ版と最新の版が一致する間だけ畳む。もっと新しい版が出たら大きいバナーへ戻る。
		if ok && n.CollapsedVersion == last.latest {
			st.CollapsedVersion = n.CollapsedVersion
		}
	}
	return st, nil
}

// Collapse は「小さく表示する」(この版の知らせを畳む)である。
//
// ★版はクライアントから受けない。サーバが最後の問い合わせで知った最新の版を書く
// (ゲーム更新の postpone と同型)。⇒ 任意の版を畳んだことにできない。
func (s *Service) Collapse() error {
	if s.dir == "" {
		return ErrNoDataDir
	}
	s.mu.Lock()
	last := s.last
	s.mu.Unlock()
	if last == nil || !last.newer {
		return ErrNothingToCollapse
	}
	return datadir.CollapseAppUpdate(s.dir, last.latest, s.now())
}

// release は releases/latest の応答のうち使う項目。
//
// ★Body(リリースの本文)は目玉の一言を取り出すためだけに読む(M49-03)。版を確かめる
// のと同じ 1 回の応答の中にある(新しい通信は足さない)。本文そのものは持たない。
// ★生の JSON で受ける —— 本文が文字列でない(null ・数値等)ときに応答全体の解釈を
// 失敗させない(一言が読めなくても通知は今のまま出す＝指示書 §9.1)。
type release struct {
	TagName string          `json:"tag_name"`
	HTMLURL string          `json:"html_url"`
	Body    json.RawMessage `json:"body"`
}

// bodyText は本文を文字列として読む。文字列でなければ空(一言なし)。
func (r release) bodyText() string {
	var s string
	if err := json.Unmarshal(r.Body, &s); err != nil {
		return ""
	}
	return s
}

// check は問い合わせ、成功したら結果をメモリに持つ。
func (s *Service) check(ctx context.Context) error {
	rel, err := s.fetch(ctx)
	if err != nil {
		return err
	}
	if _, err := parseVersion(s.current); err != nil {
		// ★原因は手元(アプリが名乗る版)にある。ログで外の事情と区別できるようにする。
		return &CheckError{Kind: FailureBadResponse, Err: fmt.Errorf("current app version is unreadable: %w", err)}
	}
	newer, err := IsNewer(rel.TagName, s.current)
	if err != nil {
		// ★読めない版は知らせない(「新しい版は無い」と同じ向き＝指示書 §4.1)。
		// ★今回の結果は採らない —— 前に成功した結果があれば、それを保つ。
		return &CheckError{Kind: FailureBadResponse, Err: fmt.Errorf("latest release tag is unreadable: %w", err)}
	}
	r := &result{
		latest:     NormalizeVersion(rel.TagName),
		releaseURL: releasePage(rel.HTMLURL),
		newer:      newer,
		checkedAt:  s.now(),
		highlights: ParseHighlights(rel.bodyText()),
	}
	s.mu.Lock()
	s.last = r
	s.mu.Unlock()
	return nil
}

// fetch は GET を 1 回送る。★送るのは版の問い合わせだけ(本文なし・認証なし)。
func (s *Service) fetch(ctx context.Context) (release, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, s.endpoint, nil)
	if err != nil {
		return release{}, &CheckError{Kind: FailureBadResponse, Err: fmt.Errorf("build request: %w", err)}
	}
	req.Header.Set("User-Agent", userAgent)
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("X-GitHub-Api-Version", githubAPIVersion)

	resp, err := s.client.Do(req)
	if err != nil {
		return release{}, &CheckError{Kind: FailureUnreachable, Err: err}
	}
	defer resp.Body.Close()

	switch {
	case resp.StatusCode == http.StatusForbidden || resp.StatusCode == http.StatusTooManyRequests:
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, maxResponseBytes))
		return release{}, &CheckError{Kind: FailureRateLimited, Err: fmt.Errorf("status %d", resp.StatusCode)}
	case resp.StatusCode != http.StatusOK:
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, maxResponseBytes))
		return release{}, &CheckError{Kind: FailureBadResponse, Err: fmt.Errorf("status %d", resp.StatusCode)}
	}

	var rel release
	if err := json.NewDecoder(io.LimitReader(resp.Body, maxResponseBytes)).Decode(&rel); err != nil {
		return release{}, &CheckError{Kind: FailureBadResponse, Err: fmt.Errorf("decode: %w", err)}
	}
	if rel.TagName == "" {
		return release{}, &CheckError{Kind: FailureBadResponse, Err: errors.New("tag_name is empty")}
	}
	return rel, nil
}

// releasePage は案内先を決める。応答の html_url が公式のリリースのページなら使い、
// そうでなければ固定の ReleasesPageURL にする。
func releasePage(htmlURL string) string {
	u, err := url.Parse(htmlURL)
	if err != nil || u.Scheme != "https" || u.Host != "github.com" || u.User != nil ||
		u.RawQuery != "" || u.Fragment != "" {
		return ReleasesPageURL
	}
	if u.Path != path.Clean(u.Path) || !strings.HasPrefix(u.Path, releasePagePathPrefix) ||
		strings.ContainsAny(htmlURL, " \t\r\n\"'<>\\") {
		return ReleasesPageURL
	}
	return htmlURL
}
