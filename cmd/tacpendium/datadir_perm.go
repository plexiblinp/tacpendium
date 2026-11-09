package main

import (
	"context"
	"log/slog"
	"path/filepath"

	"github.com/plexiblinp/tacpendium/internal/infra/datadir"
	dbinfra "github.com/plexiblinp/tacpendium/internal/infra/db"
	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
)

// tightenExistingData は、既にあるデータの置き場を本人だけが読める権限へ寄せる(M53-04 §9.4-1 (b))。
// 起動のたびに 1 回、ロガーの初期化の後 ・DB を開く前に呼ぶ。
//
// ★寄せる先: 既定のデータディレクトリ(0700) ・告知(0600) ・snapshots/ とその中身(0700 ／ 0600) ・
// 移行前の既定データディレクトリとその退避先 <旧名>.migrated-*(ディレクトリだけ 0700)。
// DB ・-wal ・-shm は db.Open が、ログは applog.Init が寄せる。
// ★利用者が database.path で既定の外を指したときは、そのフォルダそのものは寄せない(書類のフォルダ等でありうる)。
// ★★寄せられなくても起動は止めない —— 1 件ごとに警告を 1 行出して続ける(M53-04 §4.3)。消さない ・移さない。
// ★停止時に元へ戻すことはしない(戻すと停止中ずっと読める状態に戻る。開発者の承認＝M53-04 の Plan)。
func tightenExistingData(ctx context.Context, dbPath string) {
	dir := filepath.Dir(dbPath)
	errs := datadir.TightenExisting(dir, isAppDefaultDataDir(dir))
	errs = append(errs, snapshot.TightenExisting(dbPath)...)
	// ★移行前の既定データディレクトリと、その退避先(<旧名>.migrated-*)も寄せる(レビュー 高-3)。
	if legacy, err := dbinfra.LegacyDataDir(); err == nil {
		errs = append(errs, datadir.TightenLegacy(legacy)...)
	}
	for _, err := range errs {
		slog.WarnContext(ctx, "could not restrict data file permissions; continuing", slog.String("err", err.Error()))
	}
}

// isAppDefaultDataDir は dir がアプリ既定のデータディレクトリ(今の名前か、移行前の旧名)かを返す。
func isAppDefaultDataDir(dir string) bool {
	if d, err := dbinfra.DataDir(); err == nil && datadir.SamePath(dir, d) {
		return true
	}
	if d, err := dbinfra.LegacyDataDir(); err == nil && datadir.SamePath(dir, d) {
		return true
	}
	return false
}
