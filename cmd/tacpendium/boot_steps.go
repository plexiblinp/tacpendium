package main

import (
	"context"
	"fmt"
	"log/slog"
	"os"

	"github.com/plexiblinp/tacpendium/internal/config"
	applog "github.com/plexiblinp/tacpendium/internal/infra/log"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
)

// loadStartupConfig は起動の最初の段＝引数の検査と設定ファイルの読み込みを行い、
// 読んだ設定ファイルのパス ・読み込みの前にそれが不在だったか ・設定を返す。
func loadStartupConfig() (string, bool, *config.Config, error) {
	// ★引数の検査を最初に置く(M34-02 段 2)。設定の読込より前で落とす。
	if err := parseArgs(os.Args[1:]); err != nil {
		return "", false, nil, err
	}

	configPath := resolveConfigPath()
	// ★致命エラーの本文へ載せるために控える(reportFatal が読む)。
	configPathForReport = configPath
	// ★Load より前に測る。Load は不在を飲み込んで既定値を返すため、後からは判らない。
	configMissing := configFileMissing(configPath)
	cfg, err := config.Load(configPath)
	if err != nil {
		// ★設定ファイルを直せば直る失敗である。⇒ 目印を付けて reportFatal へ渡す。
		return "", false, nil, asConfigProblem(fmt.Errorf("load config: %w", err))
	}
	return configPath, configMissing, cfg, nil
}

// initDataAndLogging はデータの置き場の移行 ・ロガーの初期化 ・起動ログの最初の行を行い、
// (移行で読み直したかもしれない)設定と、開くべき DB のパスを返す。
func initDataAndLogging(ctx context.Context, configPath string, cfg *config.Config, configMissing bool) (*config.Config, string, error) {
	// M28-01: 正式名リネームにともなう既定データディレクトリの移行。
	// ★applog.Init より前に置く。ログ出力先が旧データディレクトリ配下の絶対パスで
	// ありうるため、ロガーが旧を掴む前に済ませる必要がある。
	// ⇒ この段ではログを出せないので、結果を受け取ってロガー初期化後に出す。
	dataMigration, cfg, dbPath, err := prepareDataDir(configPath, cfg)
	if err != nil {
		return nil, "", err
	}

	if err := applog.Init(&cfg.Logging); err != nil {
		// ★level のタイポ・logging.file が空・出先を作れない、のいずれも
		// [logging] を直せば起動できる。
		return nil, "", asConfigProblem(fmt.Errorf("init log: %w", err))
	}
	// ★M42-02: 案内付きの致命エラーの本文へ載せるため、ログの置き場を控える
	// (applog.Init と同じ解決をする＝トレイの「ログフォルダを開く」ともずれない)。
	logPathForReport = config.ResolveAppPath(cfg.Logging.File)

	logDataDirMigration(ctx, dataMigration)
	// ★M53-04: 既にあるデータの置き場を本人だけが読める権限へ寄せる(失敗しても止めない)。
	tightenExistingData(ctx, dbPath)

	if configMissing {
		slog.WarnContext(ctx, "config file not found; started with built-in defaults",
			slog.String("path", configPath))
	}

	slog.InfoContext(ctx, "db path resolved", slog.String("path", dbPath))
	return cfg, dbPath, nil
}

// prepareDatabase は DB を開く前の段＝再起動の周回でのバックアップへの戻しと、スキーマの判定 ・
// マイグレを行う。戻しを行ったときはその結果を返す(行わなければ nil)。
func prepareDatabase(ctx context.Context, boot bootState, dbPath string) (*backupsvc.Outcome, error) {
	restarting := boot.restart != nil
	// ★★M42-03: アプリ内リストアの再起動の周回なら、DB を開く前に選ばれたバックアップへ戻す
	// (前の周回の defer で DB のプールは閉じている)。戻す前の DB は snapshots/pre-restore-* へ
	// 退避される(VAL-B03)。★失敗しても DB は元のまま起動を続け、結果を画面に出す。
	var lastRestore *backupsvc.Outcome
	if restarting && boot.restart.restoreName != "" {
		out := backupsvc.ApplyRestore(ctx, dbPath, boot.restart.restoreName, backupsvc.DefaultApplyDeps(inspectSchema))
		lastRestore = &out
	}

	// ★M42-02: マイグレを当てる前にスキーマ版を判定し、未適用があるときだけ
	// スナップショットを取ってから当てる。DB が新しい / dirty のときは当てずに案内する
	// (startup_schema.go の prepareSchema)。
	if err := prepareSchema(ctx, dbPath, defaultSchemaDeps()); err != nil {
		// ロガーは初期化済みなのでログファイルにも記録する(レビュー指摘: 失敗時の
		// 痕跡が標準エラー出力にしか残らない問題への対処)。
		slog.ErrorContext(ctx, "migration failed", slog.String("err", err.Error()))
		return nil, fmt.Errorf("migration: %w", err)
	}
	return lastRestore, nil
}
