package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/labstack/echo/v5"

	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/config"
)

// HTTP サーバのタイムアウト(M53-02 §4.3 / followup security-http-server-timeouts)。
// ★値と根拠は docs/progress/phase5/M53-02-completion-report.md の「タイムアウト」の節(実測)。
const (
	// serverReadHeaderTimeout は要求ヘッダを読み切るまでの上限。Slowloris(ヘッダを少しずつ送って
	// 接続を握り続ける)を切る。ブラウザ ・curl のヘッダは 1 往復で届くため短くてよい。
	serverReadHeaderTimeout = 5 * time.Second
	// serverReadTimeout は要求全体(本文を含む)を読み切るまでの上限。
	// ★取込は 1 ファイル 10 MiB ×複数を受ける。スマホから遅い回線で上げても切らない値にする。
	serverReadTimeout = 10 * time.Minute
	// serverWriteTimeout はヘッダを読み終えてから応答を書き切るまでの上限(ハンドラの処理時間を含む)。
	// ★CSV の書き出し(zip をメモリで組む)・手動バックアップ(VACUUM INTO ＋整合性検査)を切らない値にする。
	serverWriteTimeout = 10 * time.Minute
	// serverIdleTimeout は keep-alive の接続を次の要求まで待つ上限。
	serverIdleTimeout = 2 * time.Minute
)

// serverTimeouts は applyServerTimeouts が http.Server へ入れる値の組(テストで短い値を注入するため)。
type serverTimeouts struct {
	readHeader time.Duration
	read       time.Duration
	write      time.Duration
	idle       time.Duration
}

// defaultServerTimeouts は本番の値。
var defaultServerTimeouts = serverTimeouts{
	readHeader: serverReadHeaderTimeout,
	read:       serverReadTimeout,
	write:      serverWriteTimeout,
	idle:       serverIdleTimeout,
}

// applyServerTimeouts は http.Server へタイムアウトを入れる(M53-02)。
// ★Echo v5 の StartConfig は http.Server を起動のたびにその場で作り、ReadTimeout 30 秒だけを入れる。
// ⇒ 本関数は StartConfig.BeforeServeFunc(作った直後 ・Serve の直前)から呼ぶ(newEchoServer。M53-06)。
func applyServerTimeouts(s *http.Server, t serverTimeouts) {
	s.ReadHeaderTimeout = t.readHeader
	s.ReadTimeout = t.read
	s.WriteTimeout = t.write
	s.IdleTimeout = t.idle
}

// httpServeHook は「実際に要求を受ける *http.Server」を、待ち受けを始める直前に受け取る(M53-06 段 A)。
// ★テストだけが差し替える(本番は nil)。⇒ Echo の型に触れずに、適用されたタイムアウトを外から確かめるための口である。
var httpServeHook func(*http.Server)

// notifyHTTPServe は httpServeHook があれば s を渡す。
func notifyHTTPServe(s *http.Server) {
	if httpServeHook != nil {
		httpServeHook(s)
	}
}

// echoServer は Echo v5 を runResident の httpServer へ結ぶ(M53-06)。
//
// ★★v4 の e.Start ／ e.Shutdown と同じ手順で止まるように組む ————————————————————
//   - Start は、待ち受けが落ちたらそのエラーを、止め始めたら(Shutdown が呼ばれたら)すぐに
//     http.ErrServerClosed を返す(v4 の http.Server.Serve に倣う)。
//   - Shutdown は、処理中の要求が終わるか、呼び出し側の ctx(トレイの「終了」の shutdownTimeout)が
//     切れるまで待つ(v4 の http.Server.Shutdown に倣う)。
//
// ★v4 との差は 2 つある(どちらも害の無い向き。M53-06 レビュー 中-3)——
//   - Start は止め始めの合図(ctx)を見た時点で返る。⇒ 待ち受けが閉じる前に返りうる(v4 の Serve は
//     待ち受けを閉じてから返った)。再起動の周回は listenForRestart が同じポートを待って取り直すため実害は無い。
//     ★処理中の要求を切らないのは、runResident が <-done の後に quit() を呼び直して Shutdown の完了を待つため
//     である(M52-10。tray.go)。⇒ その呼び直しを「冗長」として消すと、トレイの無い OS で処理中の要求が切れる。
//   - Start の前に Shutdown が呼ばれたら、渡された待ち受けを閉じる(v4 の Server.Shutdown は
//     e.Listener を閉じなかった)。⇒ 待ち受けを開いたまま残さない。
//
// ★★e.Start(v5)は使わない —— 中で SIGINT ・SIGTERM を自分で捕まえて止め始める(「examples/demos 用」)。
// 本アプリは signal.go が捕まえて、トレイの「終了」と同じ quit で止める。⇒ 両方が捕まえると二重に止まり、
// 1 度目の後に捕捉をやめる(2 度目の Ctrl-C で即座に終わる)逃げ道も効かなくなる。
// ★StartConfig.Start は ctx が終わると GracefulTimeout(0 なら既定の 10 秒)で止める。⇒ shutdownTimeout を渡す。
type echoServer struct {
	e        *echo.Echo
	listener net.Listener
	timeouts serverTimeouts

	// ctx は StartConfig.Start に渡す。cancel が止め始めの合図である(本アプリだけが持つ)。
	ctx    context.Context
	cancel context.CancelFunc
	// served は StartConfig.Start が返った(終了処理を終えた)ら閉じる。
	served chan struct{}

	mu          sync.Mutex
	started     bool
	stopped     bool
	shutdownErr error
}

// newEchoServer は確保済みの listener(L-04 のポート探索 ・再起動の周回の取り直し)で e を配る echoServer を作る。
func newEchoServer(e *echo.Echo, listener net.Listener, t serverTimeouts) *echoServer {
	ctx, cancel := context.WithCancel(context.Background())
	return &echoServer{e: e, listener: listener, timeouts: t, ctx: ctx, cancel: cancel, served: make(chan struct{})}
}

// serverErrorLogPrefix は http.Server.ErrorLog の行の接頭辞。v4 の e.StdLogger と同じ(Logger の接頭辞 "echo" ＋ ": ")。
const serverErrorLogPrefix = "echo: "

// startConfig は v4 で Echo の構造体に持たせていた設定(HideBanner ・HidePort ・Listener ・e.Server の
// タイムアウト)を、v5 の起動の設定へ写したものである。
func (s *echoServer) startConfig() echo.StartConfig {
	return echo.StartConfig{
		Listener:   s.listener,
		HideBanner: true,
		HidePort:   true,
		// ★停止の待ち時間を、トレイの「終了」の待ち時間(tray.go)に揃える(v5 の既定は 10 秒)。
		GracefulTimeout: shutdownTimeout,
		OnShutdownError: func(err error) {
			s.mu.Lock()
			defer s.mu.Unlock()
			s.shutdownErr = err
		},
		BeforeServeFunc: func(hs *http.Server) error {
			applyServerTimeouts(hs, s.timeouts)
			// ★net/http の内部のエラー(TLS のハンドシェイクの失敗等)の行を v4 と同じ行き先 ・書式にする
			// (v4 ＝ e.StdLogger ＝標準出力 ・"echo: " の接頭辞のテキスト。v5 の既定は e.Logger の JSON)。
			hs.ErrorLog = log.New(os.Stdout, serverErrorLogPrefix, 0)
			notifyHTTPServe(hs)
			return nil
		},
	}
}

// Start は待ち受けを始める。address は使わない(待ち受けは newEchoServer に渡した listener である)。
func (s *echoServer) Start(_ string) error {
	s.mu.Lock()
	if s.stopped {
		s.mu.Unlock()
		return http.ErrServerClosed
	}
	s.started = true
	s.mu.Unlock()

	errCh := make(chan error, 1)
	go func() {
		defer close(s.served)
		errCh <- s.startConfig().Start(s.ctx, s.e)
	}()
	select {
	case err := <-errCh:
		if err == nil {
			return http.ErrServerClosed
		}
		return err
	case <-s.ctx.Done():
		return http.ErrServerClosed
	}
}

// Shutdown は止め始め、処理中の要求が終わるか ctx が切れるまで待つ。
func (s *echoServer) Shutdown(ctx context.Context) error {
	s.mu.Lock()
	started := s.started
	s.stopped = true
	s.mu.Unlock()
	s.cancel()
	if !started {
		// ★Start の前に止められた。待ち受けを閉じるだけでよい(v4 の Shutdown も未起動なら即座に返る)。
		if err := s.listener.Close(); err != nil && !errors.Is(err, net.ErrClosed) {
			return fmt.Errorf("close listener: %w", err)
		}
		return nil
	}
	select {
	case <-s.served:
		s.mu.Lock()
		defer s.mu.Unlock()
		return s.shutdownErr
	case <-ctx.Done():
		return ctx.Err()
	}
}

// applyClientIPExtractor はアクセス元の IP を接続の相手のアドレス(RemoteAddr)だけから取るようにする(M53-03)。
//
// ★Echo v4 の既定の RealIP() は X-Forwarded-For ・X-Real-IP を信じた(v5 の既定は接続の相手だが、既定に
// 頼らず明示する＝版で既定が変わっても振る舞いが変わらない。M53-06)。本アプリはリバースプロキシを
// 置かない(docs/process/20261007-security-hardening-proposal.md §4)ため、これらのヘッダは誰でも付けられる。
// ⇒ 信じると、ログインの試行回数の制限(internal/service/loginlimit)をヘッダを変えるだけで逃れられ、
// アクセスログの remote_ip も詐称できる。c.RealIP() の使い手はこの 2 つ(アクセスログ ・認証のハンドラ)。
func applyClientIPExtractor(e *echo.Echo) {
	e.IPExtractor = echo.ExtractIPDirect()
}

// defaultAllowedHosts は Host の許可リストの既定(M53-02 §4.1 ・D-1129)。
// ★狭く保つ。足したい名前は config.toml の [server] allowed_hosts で足す(既定へ足さない)。
var defaultAllowedHosts = []string{"localhost", "127.0.0.1", "::1"}

// buildAllowedHosts は Host の許可リストを起動時に組む(M53-02)。
//   - 既定: localhost ・127.0.0.1 ・::1
//   - lan: 上記に加えて、起動時に見つけた私設 IPv4 の全部(0.0.0.0 で待つので副 NIC の IP でも届く。
//     開発者決定＝ListPrivateIPv4 の全部)。★起動後に IP が変わったら再起動が要る(CORS と同じ起動時確定)。
//   - 設定: [server] allowed_hosts(完全一致 ・先頭のワイルドカード)
//
// listIPs は netutil.ListPrivateIPv4 を差し替えるための引数(テスト用)。
// ★lan で IP が 1 つも無い場合は buildAllowedOrigins が先に起動を止める(本関数は空のまま進む)。
func buildAllowedHosts(mode string, cfgHosts []string, configPath string, listIPs func() ([]net.IP, error)) (mw.HostAllowlistConfig, error) {
	out := mw.HostAllowlistConfig{ConfigPath: configPath}
	out.Exact = append(out.Exact, defaultAllowedHosts...)
	if mode == "lan" {
		ips, err := listIPs()
		if err != nil {
			return mw.HostAllowlistConfig{}, fmt.Errorf("list LAN IPs: %w", err)
		}
		for _, ip := range ips {
			out.Exact = append(out.Exact, ip.String())
		}
	}
	for _, raw := range cfgHosts {
		name, wildcard, err := config.ParseAllowedHost(raw)
		if err != nil {
			// ★config.Load の validate が先に止めるため、ここへは来ない(念のため)。
			return mw.HostAllowlistConfig{}, fmt.Errorf("server.allowed_hosts %q: %w", raw, err)
		}
		if wildcard {
			out.Suffixes = append(out.Suffixes, name)
		} else {
			out.Exact = append(out.Exact, name)
		}
	}
	return out, nil
}
