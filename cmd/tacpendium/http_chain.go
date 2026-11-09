package main

import (
	"fmt"
	"log/slog"

	"github.com/labstack/echo/v5"

	healthapi "github.com/plexiblinp/tacpendium/internal/api/health"
	mw "github.com/plexiblinp/tacpendium/internal/api/middleware"
	"github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/infra/netutil"
	authsvc "github.com/plexiblinp/tacpendium/internal/service/auth"
	usersessionsvc "github.com/plexiblinp/tacpendium/internal/service/usersession"
)

// httpBoundary は HTTP の入口の境界として起動時に一度だけ確定させる値の組。
type httpBoundary struct {
	allowedOrigins []string
	allowedHosts   mw.HostAllowlistConfig
	authService    *authsvc.Service
}

// prepareHTTPBoundary は実ポートが決まった後に、許可する Origin ・認証 ・許可する Host を組み、
// 起動ログへ出す。
func prepareHTTPBoundary(cfg *config.Config, configPath string, actualPort int, bindAddr string, svcs *appServices) (httpBoundary, error) {
	allowedOrigins, err := buildAllowedOrigins(cfg.Server.Mode, cfg.Server.Port)
	if err != nil {
		// ★lan モードで LAN IP が見つからない場合。⇒ mode を local へ戻せば起動できる
		// (メッセージ自身が既にそう案内している)。
		return httpBoundary{}, asConfigProblem(fmt.Errorf("build allowed origins: %w", err))
	}

	slog.Info("server starting",
		slog.String("version", healthapi.Version),
		slog.String("mode", cfg.Server.Mode),
		slog.String("addr", bindAddr),
		slog.Int("port", actualPort),
		slog.Any("allowed_origins", allowedOrigins),
	)

	// M7-06: lan モードではスマホ等 LAN 端末からのアクセス手順を起動時に案内する。
	if cfg.Server.Mode == "lan" {
		logLANAccessGuide(actualPort)
	}

	// ★M45-01: config サービスは wireServices の中で生成する(既定プリセット ID の読み口を各サービスへ
	// 渡すため、各サービスより前に作る必要がある)。
	configService := svcs.configService

	// M22-01: 簡易パスワードの照合とセッション管理。[security] は config サービス経由で
	// 読む(直接 cfg を読むと PUT /api/config の書き込みと競合する)。
	authService := authsvc.NewService(configService)
	// ★不整合な [security](password_enabled = true かつパスワード未設定)は
	// 起動時に 1 度だけ警告する。設定はここでしか読まないため、これで検出しきる。
	authService.WarnIfMisconfigured()

	// M53-02: Host の許可リスト(DNS リバインディング対策)。CORS の許可 Origin と同じく起動時に確定する。
	allowedHosts, err := buildAllowedHosts(cfg.Server.Mode, cfg.Server.AllowedHosts, configPath, netutil.ListPrivateIPv4)
	if err != nil {
		return httpBoundary{}, asConfigProblem(fmt.Errorf("build allowed hosts: %w", err))
	}
	slog.Info("host allowlist",
		slog.Any("exact", allowedHosts.Exact),
		slog.Any("wildcard_suffixes", allowedHosts.Suffixes),
	)
	return httpBoundary{allowedOrigins: allowedOrigins, allowedHosts: allowedHosts, authService: authService}, nil
}

// newHTTPEntry は Echo を作り、アクセス元の IP の取り方とミドルウェアを本番の順で登録して返す。
//
// ★並びの順は middleware_order_test.go が、本関数を通した起動(runOnce)に要求を送って固めている。
func newHTTPEntry(b httpBoundary, userSessionService *usersessionsvc.Service) *echo.Echo {
	e := echo.New()
	// ★M53-06: バナー ・待ち受けの行を出さない設定と、サーバのタイムアウト(M53-02)は、Echo v5 では
	// 起動の設定(echo.StartConfig)の側にある。⇒ serve.go の serveRound が呼ぶ newEchoServer(定義は http_entry.go)で渡す。
	// M53-03: アクセス元の IP を接続の相手のアドレスだけから取る(X-Forwarded-For を信じない)。
	applyClientIPExtractor(e)

	// M53-02: 基本のセキュリティヘッダ。★先頭に置く(拒否 ・エラーの応答にも付ける)。
	e.Use(mw.SecurityHeaders())
	e.Use(mw.RequestID())
	e.Use(mw.Logger())
	// M53-02: 許可外の Host の要求を 403 で拒む。★Logger の後ろ(拒否がアクセスログに残る)・
	// CORS の前(OPTIONS のプリフライトも拒む)。API ・静的ファイル ・SPA の戻し ・health の全経路に掛かる。
	e.Use(mw.HostAllowlist(b.allowedHosts))
	e.Use(mw.CORS(b.allowedOrigins))
	// M42-06 / CHANGE-250: 他のサイトのページからの書き込み系の要求を 403 で拒む。
	// ★CORS の後ろ(OPTIONS は CORS が 204 で先に返す)・認証の前(拒む要求を認証 ・ハンドラへ入れない)。
	// ★password_enabled に関係なく掛ける。local ／ lan で構成を変えない(DES-002 §4.4)。
	e.Use(mw.CrossOrigin())
	// M22-01 §4.5-3: 認証は CORS の後ろに置く。CORS は OPTIONS を 204 で早期に返して
	// next を呼ばないため、後ろなら プリフライトが 401 にならない。
	// ★password_enabled = false のときは素通しであり、前段(SecurityHeaders → RequestID → Logger →
	// HostAllowlist → CORS → CrossOrigin)の構成・順序は変わらない。
	e.Use(mw.Auth(b.authService))
	// M22-02 → M48-05: 選択中の利用者のセッション(Cookie tacpendium_user)を文脈へ載せる。
	// ★認証の後ろに置く。未認証の要求はここまで来ない。
	// ★ここでは止めない。利用者のスコープを持つハンドラだけが mw.RequireUserID で決め、
	//   2 人以上でセッションが無い・無効なら 428 で拒む(1 人ならその 1 人＝今までどおり)。
	e.Use(mw.UserContext(userSessionService))
	return e
}
