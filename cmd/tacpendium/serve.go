package main

import (
	"context"
	"fmt"
	"net"
	"os"
	"path/filepath"

	"github.com/labstack/echo/v5"

	tacpendium "github.com/plexiblinp/tacpendium"
	staticapi "github.com/plexiblinp/tacpendium/internal/api/static"
	"github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/desktop"
	"github.com/plexiblinp/tacpendium/internal/infra/netutil"
	appupdatesvc "github.com/plexiblinp/tacpendium/internal/service/appupdate"
)

// serveEmbeddedWeb は画面を同梱したビルドでだけ、画面の配信を登録し、利用者向けの起動案内を出して、
// (最初の起動なら)ブラウザを開く。同梱していないビルドでは何もしない。
func serveEmbeddedWeb(e *echo.Echo, cfg *config.Config, actualPort int, restarting bool) error {
	// M7-06: フロント embed 時のみ SPA 静的配信(未知パス→index.html フォールバック)を
	// 登録する。API ルート登録の後に登録し、catch-all より具体ルートを優先させる。
	// 配布(-tags=embed_web)ビルドでのみ WebEmbedded=true。dev は Vite + proxy で
	// フロントを配信するため登録しない(dev/embed の二系統両立)。
	if tacpendium.WebEmbedded {
		webFS, fsErr := tacpendium.WebFS()
		if fsErr != nil {
			return fmt.Errorf("web fs: %w", fsErr)
		}
		staticapi.Register(e, webFS)

		// A-1: 起動時のユーザー向け案内を stdout にも出す(ログ level 非依存)。
		// slog の file ログ(logLANAccessGuide / launchBrowser)は記録として維持しつつ、
		// 利用者が exe のコンソールだけでアクセス URL を把握できるようにする(NFR303/304)。
		var lanIPs []net.IP
		if cfg.Server.Mode == "lan" {
			lanIPs, _ = netutil.ListPrivateIPv4()
		}
		printStartupNotice(os.Stdout, cfg.Server.Mode, actualPort, lanIPs, trayResident())

		// ★M42-03: 再起動の周回ではブラウザを開かない(利用者の窓は既に開いている)。
		// ★M45-02: debug ビルドの E2E(embed 配信)も開かない。本番では常に開く
		//   (browserLaunchSuppressed は非 debug ビルドで常に false)。
		if !restarting && !browserLaunchSuppressed() {
			launchBrowser(actualPort)
		}
	}
	return nil
}

// roundServe は serveRound が待ち受けから停止までに使う値の組。
type roundServe struct {
	e            *echo.Echo
	listener     net.Listener
	bindAddr     string
	actualPort   int
	appUpdateSvc *appupdatesvc.Service
	rs           *restarter
	configPath   string
	logFile      string
	dbPath       string
}

// serveRound は待ち受けを始め、トレイの「終了」・シグナル ・アプリ内リストアの再起動のいずれかで
// 止まるまで返らない。返る前に、更新の確認とシグナルの捕捉をこの周回の分だけ止める。
func serveRound(ctx context.Context, in roundServe) error {
	rs := in.rs
	actualPort := in.actualPort
	dbPath := in.dbPath
	// L-04: 競合探索で確保済みのリスナを使う(StartConfig.Listener が非 nil なら Echo は新規に待ち受けない)。
	// M53-02: Slowloris 等で接続を握られないよう、サーバのタイムアウトを入れる(値と根拠は http_entry.go)。
	srv := newEchoServer(in.e, in.listener, defaultServerTimeouts)

	// M49-02: 起動時の更新の確認を 1 回、裏で回す(★起動を待たせない。失敗はログにだけ残る)。
	// ★周回の終わりで止める(アプリ内リストアの再起動の周回へ goroutine を漏らさない)。
	updateCheckCtx, stopUpdateCheck := context.WithCancel(ctx)
	defer stopUpdateCheck()
	go in.appUpdateSvc.CheckOnStartup(updateCheckCtx)

	// M34-02 段 3: 通知領域への常駐。★HTTP サーバを goroutine へ、トレイのメッセージ
	// ループを main の goroutine で回す(RunTray はブロックし、メインスレッドを握る
	// goroutine から呼ぶ契約である)。
	// ★トレイの無い OS(Linux/macOS)では RunTray が ErrUnsupported を返し、従来どおり
	// サーバの終了まで待つ形になる —— 致命エラーにしない(SUPP-001 §5.2 の注記)。
	// ★止め始めた後は、処理中の要求の終わり(最大 shutdownTimeout)を待ってから返る(M52-10。runResident)。
	appURL := localAppURL(actualPort)
	// ★「実際に読んでいる config.toml」の置き場を開く(2026-09-12 開発者要求)。
	// ⇒ TACPENDIUM_CONFIG_PATH で差し替えている場合はそちら側になる。
	// ★env が相対値のときも ResolveAppPath を通して絶対にする(ファイラは
	// カレントディレクトリを共有しないため、相対のまま渡すと別の場所が開く)。
	configDir := filepath.Dir(config.ResolveAppPath(in.configPath))
	logDir := filepath.Dir(config.ResolveAppPath(in.logFile))
	dbDir := filepath.Dir(dbPath)

	// ★★M45-01 §1.2-6: Ctrl-C ・SIGTERM を受けたら、トレイの「終了」と同じ手順で止める
	// (開発者決定 §9.4-2。signal.go)。⇒ runResident が返り、runOnce の defer が DB を閉じる。
	// ★捕捉はここ(待ち受けの直前)から始める。それより前の起動の途中では従来どおり既定の
	// 即時終了である。★周回の終わりで捕捉をやめ、監視の goroutine も止める(再起動の周回へ漏らさない)。
	sigs, stopSignals := notifyShutdownSignals()
	defer stopSignals()
	sigCtx, stopSignalWatch := context.WithCancel(ctx)
	defer stopSignalWatch()

	return runResident(srv, in.bindAddr, appURL, desktopTray{}, notifyProblem, func(quit func()) desktop.TrayMenu {
		// ★M42-03: アプリ内リストアの再起動は、トレイの「終了」と同じ quit で今の周回を抜ける。
		rs.bind(quit)
		// ★トレイの「終了」は再起動の要求を取り消してから抜ける(再起動せずに終わる)。
		// ★M45-01: シグナルも同じ関数で止める(手順を 2 つに割らない)。
		quitApp := func() {
			rs.cancel()
			quit()
		}
		go watchShutdownSignals(sigCtx, sigs, stopSignals, quitApp)
		return buildTrayMenu(trayDeps{
			AppURL:      appURL,
			SettingsURL: settingsQRURL(actualPort),
			ConfigDir:   configDir,
			LogDir:      logDir,
			DBDir:       dbDir,
			OpenURL:     desktopOpenURL,
			OpenFolder:  desktopOpenFolder,
			Confirm:     desktop.Confirm,
			Notify:      notifyProblem,
			Quit:        quitApp,
		})
	})
}
