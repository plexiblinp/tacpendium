package main

import (
	"context"
	"database/sql"
	"log/slog"
	"path/filepath"

	"github.com/labstack/echo/v5"

	authhandler "github.com/plexiblinp/tacpendium/internal/api/auth"
	backuphandler "github.com/plexiblinp/tacpendium/internal/api/backup"
	charhandler "github.com/plexiblinp/tacpendium/internal/api/character"
	combohandler "github.com/plexiblinp/tacpendium/internal/api/combo"
	comboiohandler "github.com/plexiblinp/tacpendium/internal/api/comboio"
	confighandler "github.com/plexiblinp/tacpendium/internal/api/config"
	debughandler "github.com/plexiblinp/tacpendium/internal/api/debug"
	healthapi "github.com/plexiblinp/tacpendium/internal/api/health"
	inputresolvehandler "github.com/plexiblinp/tacpendium/internal/api/inputresolve"
	intakehandler "github.com/plexiblinp/tacpendium/internal/api/intake"
	movehandler "github.com/plexiblinp/tacpendium/internal/api/move"
	noticehandler "github.com/plexiblinp/tacpendium/internal/api/notice"
	playercomparehandler "github.com/plexiblinp/tacpendium/internal/api/playercompare"
	presethandler "github.com/plexiblinp/tacpendium/internal/api/preset"
	punishhandler "github.com/plexiblinp/tacpendium/internal/api/punish"
	setplayhandler "github.com/plexiblinp/tacpendium/internal/api/setplay"
	setuphandler "github.com/plexiblinp/tacpendium/internal/api/setup"
	taghandler "github.com/plexiblinp/tacpendium/internal/api/tag"
	userhandler "github.com/plexiblinp/tacpendium/internal/api/user"
	usersessionhandler "github.com/plexiblinp/tacpendium/internal/api/usersession"
	"github.com/plexiblinp/tacpendium/internal/config"
	dbinfra "github.com/plexiblinp/tacpendium/internal/infra/db"
	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	gamerepo "github.com/plexiblinp/tacpendium/internal/repository/game"
	appupdatesvc "github.com/plexiblinp/tacpendium/internal/service/appupdate"
	authsvc "github.com/plexiblinp/tacpendium/internal/service/auth"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
	"github.com/plexiblinp/tacpendium/internal/service/loginlimit"
)

// registerAPIRoutes は health と /api のルート(バックアップ ・デバッグを除く)を登録し、/api のグループと、
// 起動時に裏で更新を確認させるサービスを返す。
func registerAPIRoutes(e *echo.Echo, svcs *appServices, authService *authsvc.Service, sqlDB *sql.DB, cfg *config.Config, dbPath string) (*echo.Group, *appupdatesvc.Service) {
	e.GET("/api/health", healthapi.Handler)

	// M1-03: コンボ CRUD ルート登録
	apiGroup := e.Group("/api")
	combohandler.RegisterRoutes(apiGroup, svcs.comboHandler)
	// M1-04: プリセット読み取りルート登録
	presethandler.RegisterRoutes(apiGroup, svcs.presetHandler)
	// M1-06: 技マスタ読み取りルート登録
	movehandler.RegisterRoutes(apiGroup, svcs.moveHandler)
	// M3-01: タグ CRUD ルート登録
	taghandler.RegisterRoutes(apiGroup, svcs.tagHandler)
	// M67-01: 他プレイヤー比較の記録(利用者スコープ ・/api/player-compare/sessions)
	playercomparehandler.RegisterRoutes(apiGroup, svcs.playerCompareHandler)
	// M22-02: 利用者の一覧・作成・改名。M61-01: 削除と、消える件数の口
	userhandler.RegisterRoutes(apiGroup, svcs.userHandler)
	// M48-05: 誰として操作するかを選ぶ・読む(GET/PUT /api/session/user)
	usersessionhandler.RegisterRoutes(apiGroup, usersessionhandler.NewHandler(svcs.userSessionService))
	// M3-04: キャラクターマスタ読み取りルート登録
	charhandler.RegisterRoutes(apiGroup, svcs.charHandler)
	// M17-02: 段階2 解決表配信ルート登録(GET /api/characters/:characterId/command-index)
	inputresolvehandler.RegisterRoutes(apiGroup, svcs.inputResolveHandler)
	// M17-04: 「他から引っ越し」のルート登録(POST /api/intake/resolve, POST /api/intake/csv)
	intakehandler.RegisterRoutes(apiGroup, svcs.intakeHandler)
	// M18-02: 確定反撃サーチルート登録(GET /api/punish-finder, POST/DELETE /api/combo-punish-*)
	punishhandler.RegisterRoutes(apiGroup, svcs.punishHandler)
	// M13-01: コンボ CSV export/import ルート登録(GET /api/export/csv, POST /api/import/csv[/preview])
	comboiohandler.RegisterRoutes(apiGroup, svcs.comboIOHandler)
	// M4-01: セットプレイ CRUD ルート登録
	setuphandler.RegisterRoutes(apiGroup, svcs.setupHandler)
	setplayhandler.RegisterRoutes(apiGroup, svcs.setplayHandler)
	// M6-01: 設定 API ルート登録(サービスの生成は echo 生成より前へ移した)
	configHandler := confighandler.NewHandler(svcs.configService)
	confighandler.RegisterRoutes(apiGroup, configHandler)
	// M22-01: 認証 API ルート登録(ログイン・ログアウト・状態・パスワード設定)。
	// ★4 本とも認証ミドルウェアの保護対象から外れている(internal/api/auth/routes.go)。
	// M53-03: パスワードの照合の失敗をアクセス元の IP ごとに数える(メモリだけ。再起動で消える)。
	authhandler.RegisterRoutes(apiGroup, authhandler.NewHandler(authService, loginlimit.New(loginlimit.Options{})))

	// M28-01: データディレクトリ移行の告知(GET/POST /api/notices/data-migration[/ack])。
	// ★/api グループ配下＝認証の保護対象。素通しの /api/health には載せない
	// (lan モードで未認証の相手へ絶対パスを渡さないため)。
	noticehandler.RegisterRoutes(apiGroup, noticehandler.NewHandler(filepath.Dir(dbPath)))

	// M28-02c: ゲーム更新の告知(GET /api/notices/game-update, POST .../postpone)。
	// ★件数は comborepo.Count を通す —— List と同じ WHERE 組み立てを共有するため、
	//   「件数」と「専用画面に出る行」が別々の述語で決まる状態を作れない。
	// ★延期の保存先は移行告知と同じ filepath.Dir(dbPath) 直下のファイルである
	//   (マイグレもブラウザストレージ台帳も消費しない = CHANGE-162 §2.3)。
	gameRepo := gamerepo.New(sqlDB)
	noticehandler.RegisterGameUpdateRoutes(apiGroup, noticehandler.NewGameUpdateHandler(
		filepath.Dir(dbPath),
		func(c *echo.Context) (int, error) {
			affected := true
			return svcs.comboRepo.Count(c.Request().Context(), comborepo.ListFilter{
				AffectedByGameUpdate: &affected,
			})
		},
		func(c *echo.Context) (string, error) {
			return gameRepo.CurrentDataVersion(c.Request().Context(), gamerepo.CodeSF6)
		},
	))

	// M49-02 / CHANGE-261: 更新通知(GET /api/notices/app-update, POST .../check, .../collapse)。
	// ★★アプリが初めて外へ出る通信である。問い合わせるのはサーバだけで、送るのは版の
	//   問い合わせだけ(internal/service/appupdate)。起動時の 1 回は待ち受けの直前に裏で回す。
	// ★「小さく表示する」(畳む)の保存先はゲーム更新の告知と同じ filepath.Dir(dbPath) 直下である。
	appUpdateSvc := appupdatesvc.New(appupdatesvc.Options{
		Endpoint:       updateCheckEndpoint(),
		CurrentVersion: healthapi.Version,
		Enabled:        cfg.UpdateCheck.Enabled,
		Dir:            filepath.Dir(dbPath),
	})
	noticehandler.RegisterAppUpdateRoutes(apiGroup, noticehandler.NewAppUpdateHandler(appUpdateSvc))
	return apiGroup, appUpdateSvc
}

// openChangeWatcher は前回の手動バックアップから DB が変わったかを知る口を作り、その口と、
// 後で閉じる関数を返す。作れなかったときは口を nil、閉じる関数を何もしないものにする。
func openChangeWatcher(ctx context.Context, sqlDB *sql.DB) (func(context.Context) (int64, error), func()) {
	// M42-06 / CHANGE-250: 前回の手動バックアップから DB が変わったかを知るための専用の接続。
	// ★借りた接続を返さないと sqlDB.Close がそれを閉じられない(再起動の周回で DB ファイルを
	// 差し替える前に閉じる必要がある)。⇒ 閉じる関数は呼び手(runOnce)が sqlDB の defer より後に登録し、先に閉じる。
	// ★作れなくても起動は止めない(比べずに毎回取る＝M42-03 までの挙動へ倒す。レビュー 低-2)。
	var changeToken func(context.Context) (int64, error)
	closeWatcher := func() {}
	if changeWatcher, cwErr := dbinfra.NewChangeWatcher(ctx, sqlDB); cwErr != nil {
		slog.WarnContext(ctx, "change watcher unavailable; manual backups will always be taken",
			slog.String("err", cwErr.Error()))
	} else {
		changeToken = changeWatcher.Token
		closeWatcher = func() {
			if closeErr := changeWatcher.Close(); closeErr != nil {
				slog.WarnContext(ctx, "change watcher close", slog.String("err", closeErr.Error()))
			}
		}
	}
	return changeToken, closeWatcher
}

// newBackupService は手動バックアップ ・アプリ内リストアのサービスを作る(M42-03)。
//
// ★M61-01 で registerBackupAndDebugRoutes の中から切り出した。利用者の削除が消す直前に同じ
// サービスでスナップショットを取るため、wireServices より前に 1 つだけ作る
// (同時に 2 つ取らない ・取っている間に再起動しない、の mutex を共有する)。中身は移設であり振る舞いは不変。
func newBackupService(dbPath string, rs *restarter, lastRestore *backupsvc.Outcome,
	changeToken func(context.Context) (int64, error)) backupsvc.Service {
	return backupsvc.NewService(backupsvc.Deps{
		DBPath:         dbPath,
		Inspect:        inspectSchema,
		TakeManual:     snapshot.TakeManual,
		ListAll:        snapshot.ListAll,
		Find:           snapshot.Find,
		Verify:         snapshot.Verify,
		RequestRestart: rs.RequestRestore,
		BootID:         newBootID(),
		LastRestore:    lastRestore,
		ChangeToken:    changeToken,
	})
}

// registerBackupAndDebugRoutes は手動バックアップ ・アプリ内リストアと、デバッグのルートを登録する。
func registerBackupAndDebugRoutes(apiGroup *echo.Group, sqlDB *sql.DB, dbPath string, backupService backupsvc.Service) {
	// M42-03: 手動バックアップとアプリ内リストア(GET/POST /api/backups, POST /api/backups/restore)。
	// ★/api グループ配下＝認証の保護対象(置き場の絶対パスを返すため)。
	backuphandler.RegisterRoutes(apiGroup, backuphandler.NewHandler(backupService))

	// M1-07: デバッグ API ルート登録(ビルドタグ debug 時のみ有効、本番は no-op)
	debugHandler := debughandler.NewHandler(sqlDB, filepath.Dir(dbPath))
	debughandler.RegisterRoutes(apiGroup, debugHandler)
}
