// Command tacpendium は SF6 Combo Manager のサーバーバイナリのエントリポイント。
//
// 起動シーケンス:
//  1. config.toml 読込(無ければデフォルト値)
//  2. ロギング初期化(slog + lumberjack)
//  3. DB ファイルパス解決(M1-02)
//  4. マイグレーション実行(M1-02、未適用分のみ自動適用。M42-02 で直前にスナップショット)
//  5. DB 接続オープン(M1-02、WAL/foreign_keys/busy_timeout/synchronous の PRAGMA 適用)
//  6. bind addr 決定(local→127.0.0.1、lan→0.0.0.0)
//  7. CORS 許可 Origin 構築(SUPP-001 §2.6.1、起動時固定)
//  8. Echo 起動、/api/health のみ登録
package main

import (
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"net"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	tacpendium "github.com/plexiblinp/tacpendium"
	"github.com/plexiblinp/tacpendium/internal/config"
	"github.com/plexiblinp/tacpendium/internal/desktop"
	"github.com/plexiblinp/tacpendium/internal/infra/datadir"
	dbinfra "github.com/plexiblinp/tacpendium/internal/infra/db"
	"github.com/plexiblinp/tacpendium/internal/infra/migration"
	"github.com/plexiblinp/tacpendium/internal/infra/netutil"
	"github.com/plexiblinp/tacpendium/internal/model"
	presetrepo "github.com/plexiblinp/tacpendium/internal/repository/preset"
)

// defaultConfigPath はアプリ実行ディレクトリ直下の設定ファイル名(SUPP-001 §5.8)。
const defaultConfigPath = "config.toml"

// resolveConfigPath は読み込む設定ファイルのパスを決める。
//
// TACPENDIUM_CONFIG_PATH が設定されていればその値、未設定なら
// config.AppBaseDir() 直下の defaultConfigPath。
//
// ★★M34-02 段 1 で基準を一意にした ————————————————————————————————————————
// 以前は "config.toml" をそのまま返しており、プロセスのカレントディレクトリ基準で
// 解決されていた。⇒ 常駐化して起動経路が増えると(ダブルクリック / ショートカットの
// 「作業フォルダ」/ 将来のスタートアップ登録)設定ファイルが見つからなくなり、
// config.Load は不在をエラーにせず既定値で続行するため、利用者の設定(ポート /
// LAN 共有モード / パスワード)が黙って無視される。黒窓を消すと気づく手掛かりも無い。
// ★設計書は元から「アプリ実行ディレクトリ直下」と書いている(SUPP-001 §5.8 /
// DES-002 §7)。⇒ 本変更は実装を設計へ寄せたものであり、規定の変更ではない。
// ★開発時(go run / go test)は AppBaseDir() がカレントディレクトリを返すため、
// リポジトリ直下の config.toml を読む従来の挙動と一致する。
func resolveConfigPath() string {
	if v, ok := os.LookupEnv(config.EnvConfigPath); ok && strings.TrimSpace(v) != "" {
		return v
	}
	return config.ResolveAppPath(defaultConfigPath)
}

// configFileMissing は設定ファイルが読み込み前の時点で不在かを返す。
//
// ★★不在は「知らせるが止めない」(M34-02 段 1 / 指示書 §2.1.2-4) ————————————
// 初回起動では不在が正常であり、ウィザードの isInitialized も不在を前提にしている。
// ⇒ 従来どおり既定値で続行する(DES-002 の規定は変えない)。
// ★ただし黙らせない —— 解決後のパス付きで起動ログへ 1 行残す。段 1 でログの出先が
// 一意になったので、この 1 行は必ず同じ場所に出る。
func configFileMissing(path string) bool {
	_, err := os.Stat(path)
	return errors.Is(err, fs.ErrNotExist)
}

// prepareDataDir は M28-01(正式名リネーム)にともなう既定データディレクトリの移行を行い、
// 移行結果・(必要なら読み直した)設定・実際に開くべき DB パスを返す。
//
// ★★呼ぶ順序を main 側に置いてある ————————————————————————————————————
// 正しい順序は「複製と検証(datadir.Migrate)→ config.toml の書き換え → 旧の退避」であり、
// internal/infra/datadir の中で完結させると infra が config に依存してしまう。
// ⇒ 順序の責務だけを本関数が持つ。理由は datadir.RetireOld の注記を見よ。
func prepareDataDir(configPath string, cfg *config.Config) (datadir.Result, *config.Config, string, error) {
	params, err := datadir.DefaultParams(time.Now())
	if err != nil {
		// 既定パスを解決できない環境では移行そのものが成立しない。起動は続ける。
		resolved, resolveErr := dbinfra.ResolveDBPath(cfg.Database.Path)
		if resolveErr != nil {
			return datadir.Result{}, cfg, "", fmt.Errorf("resolve db path: %w", resolveErr)
		}
		return datadir.Result{Status: datadir.StatusSkipped}, cfg, resolved, nil
	}
	return prepareDataDirWith(configPath, cfg, params)
}

// prepareDataDirWith は prepareDataDir の本体。移行の入力(Params)を引数で受け取る。
//
// ★分けてあるのはテストのためである。prepareDataDir は OS 既定から Params を組み立てる
// ため、検証を落とす差し込み口(Params.CopyDB)を外から渡せない。本サブで最も順序が効く
// 「複製 → 検証 → config の書き換え → 旧の退避」を、実際に失敗させて確かめられるようにする。
// ★本番の挙動は prepareDataDir 経由と同一である。
func prepareDataDirWith(configPath string, cfg *config.Config, params datadir.Params) (datadir.Result, *config.Config, string, error) {
	legacyDBPath := filepath.Join(params.OldDir, params.OldDBName)
	newDBPath := filepath.Join(params.NewDir, params.NewDBName)

	resolved, err := dbinfra.ResolveDBPath(cfg.Database.Path)
	if err != nil {
		return datadir.Result{}, cfg, "", fmt.Errorf("resolve db path: %w", err)
	}

	// ★★判定を「database.path が空か」でやらない ————————————————————————
	// (1) リネーム前に書かれた config.toml は旧既定の絶対パスをそのまま持ちうる。
	// (2) ★README.txt は新既定のパスを OS 別に印字している。「保存場所を明示しておこう」と
	//     それを書き写す利用者がいる。**移行が要るのはまさにその人たちである。**
	//     明示されているだけで飛ばすと、移行もせず告知も出さないまま
	//     db.Open がそこへ空の DB を作り、旧のデータが黙って取り残される。
	// ⇒ 飛ばすのは「明示先が旧既定でも新既定でもない」ときだけにする。
	//   その場合は利用者が意図して別の場所を使っているので、黙って従う。
	if cfg.Database.Path != "" &&
		!datadir.SamePath(resolved, legacyDBPath) &&
		!datadir.SamePath(resolved, newDBPath) {
		return datadir.Result{Status: datadir.StatusSkipped, Reason: datadir.ReasonExplicitDBPath}, cfg, resolved, nil
	}

	res := datadir.Migrate(params)
	if res.Fatal() {
		// 別プロセスが移行中。ここだけは起動を止める。2 系統から旧を書くと片方の
		// 書き込みが利用者から見えなくなるため(datadir.Result.Fatal の注記)。
		fmt.Fprintln(os.Stderr, res.Message)
		return res, cfg, "", res.Err
	}

	if res.Migrated() {
		changed, rewriteErr := config.RewriteRelocatedPaths(configPath, res.Mapping, params.OldDir, params.NewDir)
		switch {
		case rewriteErr != nil:
			// ★退避しない。config が旧を指したまま旧が消えると、次の起動で
			// SQLite が空の DB を作り、利用者からはデータが消えたように見える。
			// 新旧を両方残しておけば、次の起動は「両方在る」経路で旧を使い続ける。
			res.RetireFailed = true
			res.Message += "(設定ファイルのパスを更新できなかったため、旧データはそのまま残しました: " + rewriteErr.Error() + ")"
		default:
			res.ConfigRewritten = changed
			if changed {
				reloaded, loadErr := config.Load(configPath)
				if loadErr != nil {
					return res, cfg, "", fmt.Errorf("reload config after data dir migration: %w", loadErr)
				}
				cfg = reloaded
			}
			// ★★退避の前に「これから開く DB が移行先に実在する」ことを確かめる。
			// 書き換えが 0 件で済むのが正しい場合(database.path が空)もあれば、
			// 綴りの食い違いで空振りした場合もあり、changed だけでは区別できない。
			// ⇒ 綴りを網羅しにいかず、開く先の実在で判定する(datadir.ReadyToRetire)。
			afterPath, resolveErr := dbinfra.ResolveDBPath(cfg.Database.Path)
			if resolveErr != nil {
				afterPath = ""
			}
			if ok, reason := datadir.ReadyToRetire(afterPath, params.OldDir); !ok {
				res.RetireFailed = true
				res.Message += "(" + reason + "ため、旧データはそのまま残しました)"
			} else if retireErr := datadir.RetireOld(&res, time.Now()); retireErr != nil {
				// 退避の失敗は致命ではない。移行先は検証済みで所定の場所に在る。
				res.Message += "(旧データディレクトリの退避に失敗しました: " + retireErr.Error() + ")"
			}
		}
	}

	dbPath := resolved
	switch {
	case res.Migrated():
		if p, resolveErr := dbinfra.ResolveDBPath(cfg.Database.Path); resolveErr == nil {
			dbPath = p
		}
	case res.Status == datadir.StatusFailed:
		// 検証に失敗した。旧は構成上 1 バイトも動いていないので、そちらで起動する。
		dbPath = legacyDBPath
	}

	// 告知は「実際に使っているデータディレクトリ」の直下へ置く。
	if n, ok := datadir.NoticeFor(res); ok {
		if writeErr := datadir.UpsertNotice(filepath.Dir(dbPath), n); writeErr != nil {
			fmt.Fprintf(os.Stderr, "warn: 移行の告知を保存できませんでした / could not save the migration notice: %v\n", writeErr)
		}
	}
	return res, cfg, dbPath, nil
}

// logDataDirMigration は移行の結果を起動ログへ 1 度だけ出す(M28-01 指示書 §2.3-5)。
// ★移行が起きていないときは何も出さない。毎回出すのは過剰である。
func logDataDirMigration(ctx context.Context, res datadir.Result) {
	switch res.Status {
	case datadir.StatusMigrated:
		slog.InfoContext(ctx, "data directory migrated",
			slog.String("from", res.OldDir),
			slog.String("to", res.NewDir),
			slog.String("retired_to", res.RetiredDir),
			slog.Int("copied_files", res.CopiedFiles),
			slog.Bool("config_rewritten", res.ConfigRewritten),
			slog.Bool("retire_failed", res.RetireFailed))
	case datadir.StatusFailed:
		slog.ErrorContext(ctx, "data directory migration aborted; nothing was moved",
			slog.String("from", res.OldDir),
			slog.String("reason", string(res.Reason)),
			slog.String("err", errText(res.Err)))
	case datadir.StatusSkipped:
		if res.Reason == datadir.ReasonNewDBExists {
			slog.WarnContext(ctx, "legacy data directory still present",
				slog.String("legacy", res.OldDir),
				slog.String("current", res.NewDir))
		}
	}
}

func errText(err error) string {
	if err == nil {
		return ""
	}
	return err.Error()
}

func main() {
	// ★M42-03: アプリ内リストアは「同じプロセスの中で起動し直す」形で再起動する(restart.go)。
	// run() が再起動の要求を返したら、トレイを付け直せる状態へ戻してもう一度回す。
	boot := bootState{}
	for {
		next, err := run(boot)
		if err != nil {
			// ★M34-02 段 4: 致命エラーは必ず利用者へ見せる。-H=windowsgui では
			// 標準エラーの接続先が無いため、stderr だけでは「何も起きない」になる。
			reportFatal(err)
			os.Exit(1)
		}
		if next == nil {
			return
		}
		slog.Info("restarting in the same process", slog.String("restore", next.restoreName))
		desktop.ResetTray()
		boot = bootState{restart: next}
	}
}

// run はアプリを 1 周分動かす。再起動が要求されて抜けたときは、その要求を返す(M42-03)。
func run(boot bootState) (*restartRequest, error) {
	rs := newRestarter()
	if err := runOnce(boot, rs); err != nil {
		return nil, err
	}
	return rs.pending(), nil
}

func runOnce(boot bootState, rs *restarter) error {
	restarting := boot.restart != nil
	configPath, configMissing, cfg, err := loadStartupConfig()
	if err != nil {
		return err
	}

	// ★★M34-02 段 6: 二重起動の判別(M34-overview §4.4)。
	// データディレクトリの移行やロガーの初期化より前に置く ⇒ 後から起動した
	// プロセスは何にも触らずに退く。
	// ★★着手前は L-04 のポート探索が働いて 2 つ目が別ポートで上がり、同じ DB を
	// 2 プロセスで開いていた。黒窓が無いと「もう起動している」ことに気づけないため、
	// 常駐化でこの経路を踏む頻度が上がる。
	// ★M42-03: 再起動の周回では判別しない(自分が今閉じたポートである)。
	if !restarting {
		if running, existing := detectRunningInstance(cfg.Server.Port); running {
			slog.Info("another instance is already running; opening its window instead",
				slog.String("url", existing))
			openExistingInstance(existing)
			return nil
		}
	}

	ctx := context.Background()
	cfg, dbPath, err := initDataAndLogging(ctx, configPath, cfg, configMissing)
	if err != nil {
		return err
	}
	lastRestore, err := prepareDatabase(ctx, boot, dbPath)
	if err != nil {
		return err
	}

	sqlDB, err := dbinfra.Open(dbPath)
	if err != nil {
		return fmt.Errorf("open db: %w", err)
	}
	defer func() {
		if closeErr := sqlDB.Close(); closeErr != nil {
			slog.WarnContext(ctx, "db close", slog.String("err", closeErr.Error()))
		}
	}()
	// M45-01: DI 配線は wireServices(wiring.go)へ切り出した。本番の配線を起動の
	// スモークテスト(wiring_test.go)から通すためである。中身は移設であり振る舞いは不変。
	// M61-01: 手動バックアップのサービスを wireServices より前に作る(利用者の削除が消す直前の
	// スナップショットに使う)。変更の印の接続(openChangeWatcher)もそのため前へ動かした。
	changeToken, closeChangeWatcher := openChangeWatcher(ctx, sqlDB)
	// ★sqlDB の defer より後に登録する(先に閉じる)。借りた接続を返さないと sqlDB.Close がそれを閉じられない。
	// ★この順を入れ替えても、どちらも周回の終わりまでに走るため今のテストは赤にならない。⇒ 動かさないこと。
	defer closeChangeWatcher()
	backupService := newBackupService(dbPath, rs, lastRestore, changeToken)
	svcs, err := wireServices(ctx, sqlDB, cfg, configPath, backupService)
	if err != nil {
		return err
	}

	listener, actualPort, err := listenForRound(boot, cfg, configPath, rs)
	if err != nil {
		return err
	}
	bindAddr := determineBindAddr(cfg.Server.Mode, cfg.Server.Port)
	boundary, err := prepareHTTPBoundary(cfg, configPath, actualPort, bindAddr, svcs)
	if err != nil {
		return err
	}

	e := newHTTPEntry(boundary, svcs.userSessionService)
	apiGroup, appUpdateSvc := registerAPIRoutes(e, svcs, boundary.authService, sqlDB, cfg, dbPath)
	registerBackupAndDebugRoutes(apiGroup, sqlDB, dbPath, svcs.backupService)
	if err := serveEmbeddedWeb(e, cfg, actualPort, restarting); err != nil {
		return err
	}

	return serveRound(ctx, roundServe{
		e:            e,
		listener:     listener,
		bindAddr:     bindAddr,
		actualPort:   actualPort,
		appUpdateSvc: appUpdateSvc,
		rs:           rs,
		configPath:   configPath,
		logFile:      cfg.Logging.File,
		dbPath:       dbPath,
	})
}

// localAppHost はこの PC からアプリを開くときのホスト名。
//
// ★★★localhost のままにしてある(レビュー指摘 高-2。開発者判断待ち) ——————————
// localStorage / sessionStorage は **origin 単位**であり、http://localhost:<port> と
// http://127.0.0.1:<port> は別 origin である。着手前の launchBrowser と
// printStartupNotice はどちらも localhost を案内していたので、127.0.0.1 へ変えると
// web/CLAUDE.md §1 台帳の実装済み 9 キーが既存利用者から見えなくなる。
// ★とくに keyboard-bindings-v1(17 件)は**既定を持たず全件を利用者が登録する**(D-370)。
// ⇒ キーボード入力が丸ごと未割当へ戻る。
//
// ★判断 2(D-790)の文面は「ブラウザで開く URL だけを 127.0.0.1 にする」であり、
// そちらへ揃えることも選べる。★どちらへ揃えるかは開発者の判断であり、
// docs/handover/followup-backlog.md §J の `tray-browser-url-origin-choice` に記録した。
// ⇒ 本サブは「着手前と同じ origin」= 失うものが無い側を暫定で採っている。
//
// ★★判断 2 の実体(待ち受けを 127.0.0.1 へ固定しない)は守っている ——
// determineBindHost / determineBindAddr は無改変である。
// ★CORS 許可 Origin には localhost / 127.0.0.1 の両方が入っている
// (buildAllowedOrigins)。⇒ どちらへ揃えても CORS は通る。
const localAppHost = "localhost"

// localAppURL はこの PC からアプリを開く URL を返す。
//
// ★★起動時の自動起動・トレイの「ブラウザで開く」・起動案内の 3 つが同じ origin を
// 指すこと。⇒ 割れると、どの導線から入ったかで UI 状態が変わる
// (TestAppURLsShareOneOrigin が固定する)。
func localAppURL(port int) string {
	return fmt.Sprintf("http://%s:%d/", localAppHost, port)
}

// settingsQRURL は設定画面のネットワーク節を開き、既存の QR モーダルを出す URL を返す。
//
// ★★トレイ側で QR を描かない(指示書 §3-3) —— Go の QR ライブラリが 1 本増え、
// Win32 で画像を描くウィンドウが要るため、新規依存 0 件の前提が崩れる。
// ⇒ 既に在る web/src/features/config/QRCodeModal.tsx を開くだけにする。
// ★LAN 共有が OFF のとき QR ボタンは「非描画」である(M22-06 が固定)。トレイから
// 開いても QR は出ない。これは仕様どおりであり、出し分けは作らない。
func settingsQRURL(port int) string {
	return fmt.Sprintf("http://%s:%d/settings?qr=1", localAppHost, port)
}

// ensureDefaultPresetExists は config の [defaults] preset_id が実在するプリセットを
// 指していることを保証する(M20-05 §4.3-2/-3・D-358)。
//
// 実在しない場合は起動を止めず、組み込みの既定(official_ja_move)へ倒してログへ残す。
// ★倒すのはメモリ上の値だけで、config.toml へは書き戻さない。
//
// ★入口は 2 つある(followup `preset-config-preset-id-existence`)——(1) config.toml の
// 手編集 (2) 本経路を通らずに消えたプリセット。PUT /api/config 側の実在検査
// (configsvc の presetExists)と対で、実在しない値が入ったまま起動できない状態にする。
//
// ★倒し先を固定値 1 にしない。presets.id は 1 / 3 / 5 と欠番があり(migrations/000007)、
// 番号を直書きすると本サブが撤去した「既定 = ID 1」の暗黙前提が別の形で復活する。
func ensureDefaultPresetExists(ctx context.Context, repo presetrepo.Repository, cfg *config.Config) error {
	_, err := repo.FindPresetByID(ctx, cfg.Defaults.PresetID)
	if err == nil {
		return nil
	}
	if !errors.Is(err, presetrepo.ErrNotFound) {
		return fmt.Errorf("find preset %d: %w", cfg.Defaults.PresetID, err)
	}

	fallback, err := repo.FindPresetByCode(ctx, model.PresetCodeOfficialJaMove)
	if err != nil {
		return fmt.Errorf("find builtin default preset %q: %w", model.PresetCodeOfficialJaMove, err)
	}

	slog.WarnContext(ctx, "config defaults.preset_id points to a preset that does not exist; falling back to the builtin default",
		slog.Int64("configured_preset_id", cfg.Defaults.PresetID),
		slog.Int64("fallback_preset_id", fallback.ID),
		slog.String("fallback_preset_code", fallback.Code),
	)
	cfg.Defaults.PresetID = fallback.ID
	return nil
}

// printStartupNotice は起動時のユーザー向け案内を w に出力する(A-1)。
//
// これは「運用ログでも debug 出力でもない CLI の UX 出力」であり、ログ level に
// 依存せず常に表示する(slog の file ログとは別カテゴリ。利用者は exe のコンソール
// だけでアクセス URL を把握できる必要があるため。NFR303/304・DES-002 §3.4)。
// port は L-04 で確定した実ポート、lanIPs は lan モード時に検出したプライベート IP。
// trayResident は通知領域アイコンが在る OS かどうかで、終了の案内を出し分けるための
// 入力である(M34-02 段 6。呼び出し側は同名の関数で決める)。
//
// ★★本 godoc は着手前 ensureDefaultPresetExists に貼られていた(説明が途中から
// 別の関数の話に切り替わり、本関数には godoc が無い状態だった)。⇒ 第 5 引数を足した
// 手番で貼り直した(レビュー指摘 低-1)。
//
// ★★-H=windowsgui の配布ビルドでは標準出力の接続先が無く、本案内は誰にも見えない。
// ⇒ それでも出し続けるのは、コンソールの在るビルド(開発 / Linux・macOS 配布)では
// 従来どおり唯一の案内であるためである。
//
// ★日英併記(M51-01)。各行の日本語の後に英語の行を続ける(起動時はフロントの言語を読めない)。
func printStartupNotice(w io.Writer, mode string, port int, lanIPs []net.IP, trayResident bool) {
	fmt.Fprintln(w, "============================================================")
	fmt.Fprintln(w, " Tacpendium が起動しました")
	fmt.Fprintln(w, " Tacpendium has started")
	fmt.Fprintf(w, "  この PC からアクセス / Open on this PC: http://localhost:%d/\n", port)
	if mode == "lan" {
		if len(lanIPs) > 0 {
			fmt.Fprintln(w, "  スマホ等(同じ Wi-Fi の端末)からアクセス:")
			fmt.Fprintln(w, "  Open from a phone or other device on the same Wi-Fi:")
			for _, ip := range lanIPs {
				fmt.Fprintf(w, "    http://%s:%d/\n", ip.String(), port)
			}
		} else {
			fmt.Fprintln(w, "  ※LAN モードですが、この PC のネットワーク IP を検出できませんでした。")
			fmt.Fprintln(w, "    ネットワーク接続を確認してください。")
			fmt.Fprintln(w, "  * LAN mode is on, but no network IP address was found for this PC.")
			fmt.Fprintln(w, "    Check the network connection.")
		}
		fmt.Fprintln(w, "  ※スマホから接続できない場合は、Windows ファイアウォール(プライベート)で")
		fmt.Fprintln(w, "    このアプリの着信を許可してください。サードパーティ製のウイルス対策/")
		fmt.Fprintln(w, "    セキュリティソフト(例: Norton)を使用している場合は、そちら側での許可が")
		fmt.Fprintln(w, "    必要なことがあります。詳細は README.txt を参照してください。")
		fmt.Fprintln(w, "  * If a phone cannot connect, allow incoming connections for this app in")
		fmt.Fprintln(w, "    Windows Firewall (Private). If you use third-party antivirus or security")
		fmt.Fprintln(w, "    software (e.g. Norton), you may need to allow it there as well.")
		fmt.Fprintln(w, "    See README.txt for details.")
	}
	// ★★常駐化で文面が失効した(M34-02 段 6 / followup `startup-notice-text-stale-on-tray`)。
	// 通知領域アイコンが在る OS では、閉じる窓はもう無い(-H=windowsgui では窓自体が
	// 出ない)。⇒ 終了の導線はアイコンの右クリックメニューである。
	// ★トレイの無い OS(Linux / macOS 配布)では従来どおりの案内が正しい。
	if trayResident {
		fmt.Fprintln(w, " 終了するには通知領域のアイコンを右クリックし、「終了」を選んでください。")
		fmt.Fprintln(w, " To quit, right-click the notification-area icon and choose \"Quit\".")
	} else {
		fmt.Fprintln(w, " 終了するにはこのウィンドウを閉じてください。")
		fmt.Fprintln(w, " To quit, close this window.")
	}
	fmt.Fprintln(w, "============================================================")
}

// trayResident は通知領域アイコンが在る OS かを返す。
//
// ★★判定を runtime.GOOS で持つ理由 —— 権威ある信号は RunTray が返す
// desktop.ErrUnsupported だが、同関数はメッセージループへ入ってブロックするため、
// 起動案内を出す時点ではまだ受け取れない。⇒ internal/desktop の OS 分離
// (desktop_windows.go / desktop_other.go)と同じ境界をここに写す。
// ★境界がずれると文面がずれる。⇒ TestTrayResidentMatchesDesktopContract が
// 非 Windows 側でそれを機械で突き合わせる。
func trayResident() bool { return runtime.GOOS == "windows" }

// launchBrowser は NFR303/304(exe 起動だけで使える)のため、実ポートで
// ブラウザを自動起動する。リスナは既に bind 済みのため接続は成立する。
// 起動失敗時もアプリは継続し、利用者がアクセスできるよう URL をログ案内する
// (利用者は L-04 で変わった実ポートを知らないため案内が必須)。
//
// ★★ブラウザを開く経路は desktop.OpenURL ただ 1 本である(M34-02 段 6 / followup
// `browser-launch-duplication`)。⇒ 以前はここが github.com/pkg/browser を直接呼び、
// トレイ側は desktop.OpenURL(自前の rundll32)を呼ぶ 2 本立てだった。
// ★desktop.OpenURL は ValidateURL を通したうえで pkg/browser へ委譲する。
// ⇒ 依存は増えていない(pkg/browser は元から direct 依存)。
func launchBrowser(port int) {
	accessURL := localAppURL(port)
	slog.Info("open this URL in your browser if it does not open automatically",
		slog.String("url", accessURL))
	go func() {
		if err := desktopOpenURL(accessURL); err != nil {
			slog.Warn("failed to auto-launch browser; open the URL manually",
				slog.String("url", accessURL),
				slog.String("err", err.Error()),
			)
		}
	}()
}

// logLANAccessGuide は lan モード起動時に、LAN 端末(スマホ等)からのアクセス手順を
// 起動ログに出力する。検出した全プライベート IP を列挙し(有線/無線が複数ある環境で
// 利用者が正しい IP を選べるように)、接続できない場合の最有力原因である
// ファイアウォール/ウイルス対策ソフトの inbound 許可を案内する(M7-06 E2E 知見)。
func logLANAccessGuide(port int) {
	ips, err := netutil.ListPrivateIPv4()
	if err != nil || len(ips) == 0 {
		slog.Warn("LAN access: could not detect a private IP address; "+
			"check that this PC is connected to the network",
			slog.Any("err", err))
		return
	}

	urls := make([]string, 0, len(ips))
	for _, ip := range ips {
		urls = append(urls, fmt.Sprintf("http://%s:%d/", ip.String(), port))
	}
	slog.Info("LAN access: open one of these URLs from your phone (same Wi-Fi as this PC)",
		slog.Any("urls", urls))
	slog.Info("LAN access: if a phone cannot connect, allow this app's inbound " +
		"connections in Windows Defender Firewall (Private). If a third-party " +
		"antivirus/security suite (e.g. Norton) manages the firewall, allow it there too")
}

// determineBindHost は mode に応じた bind ホストを返す。
//   - local: 127.0.0.1
//   - lan:   0.0.0.0
func determineBindHost(mode string) string {
	if mode == "lan" {
		return "0.0.0.0"
	}
	return "127.0.0.1"
}

// determineBindAddr は mode に応じた bind アドレスを返す。
//   - local: 127.0.0.1:<port>
//   - lan:   0.0.0.0:<port>
func determineBindAddr(mode string, port int) string {
	return fmt.Sprintf("%s:%d", determineBindHost(mode), port)
}

// buildAllowedOrigins は SUPP-001 §2.6.1 に従い、許可 Origin の固定リストを構築する。
//   - 共通: http://localhost:<port>、http://127.0.0.1:<port>
//   - lan: 上記に加えて SelectPrimaryLANIP() で得た代表 IP の http://<ip>:<port>
//
// lan モードで LAN IP が見つからない場合は fatal(エラー)で起動を中止する。
// (config.toml の mode を local に戻すか、ネットワーク接続を確認するよう促す)
func buildAllowedOrigins(mode string, port int) ([]string, error) {
	origins := []string{
		fmt.Sprintf("http://localhost:%d", port),
		fmt.Sprintf("http://127.0.0.1:%d", port),
	}
	if mode != "lan" {
		return origins, nil
	}
	ip, err := netutil.SelectPrimaryLANIP()
	if err != nil {
		// ★日英併記(M51-01)。起動時の MessageBox に出る(asConfigProblem)。
		return nil, fmt.Errorf(
			"LAN モードで起動できる IP が見つかりません。"+
				"config.toml の [server].mode を \"local\" に変更するか、"+
				"ネットワーク接続を確認してください。"+
				" / No IP address is available to start in LAN mode. "+
				"Change [server].mode in config.toml to \"local\", or check the network connection: %w", err)
	}
	origins = append(origins, fmt.Sprintf("http://%s:%d", ip.String(), port))
	return origins, nil
}

// inspectSchema は実行ファイルに同梱したマイグレで DB の版を判定する(SELECT だけ＝M42-02)。
func inspectSchema(ctx context.Context, dbPath string) (migration.State, error) {
	return migration.Inspect(ctx, dbPath, tacpendium.MigrationsFS)
}
