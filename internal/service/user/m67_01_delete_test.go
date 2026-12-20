package user_test

import (
	"context"
	"database/sql"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	pcrepo "github.com/plexiblinp/tacpendium/internal/repository/playercompare"
	presetrepo "github.com/plexiblinp/tacpendium/internal/repository/preset"
	setuprepo "github.com/plexiblinp/tacpendium/internal/repository/setup"
	tagrepo "github.com/plexiblinp/tacpendium/internal/repository/tag"
	userrepo "github.com/plexiblinp/tacpendium/internal/repository/user"
	"github.com/plexiblinp/tacpendium/internal/service/notation"
	usersvc "github.com/plexiblinp/tacpendium/internal/service/user"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M67-01 §4.4: 利用者の削除への他プレイヤー比較の組み込み。
//
// ★fixture(m61_01_delete_test.go の newDeleteFixture)は B と A に記録を 1 件ずつ仕込む。
// ほかの利用者の記録が残ることは snapshotOthers(5 表を含む)が既存の全テストで見る。

// playerCompareRowsPerSeed は seedPlayerCompare が 1 記録に作る行の数
// (記録 1 ・相手 2 ・項目 3 ・軸 1 ・評価 2)。
const playerCompareRowsPerSeed = 9

// seedPlayerCompare は利用者 userID の記録を 1 件、子つきで作る(本物のリポジトリを通す)。
func seedPlayerCompare(t *testing.T, db *sql.DB, userID int64, title string) int64 {
	t.Helper()
	zero, one := 0, 1
	v1, v2 := "多い", "少ない"
	id, err := pcrepo.New(db).Create(context.Background(), userID, model.PlayerCompareSessionInput{
		Title: &title,
		Targets: []model.PlayerCompareTargetInput{
			{Tier: model.PlayerCompareTierAbove, Items: []model.PlayerCompareItemInput{
				{GroupKind: model.PlayerCompareGroupCan, Text: "対空"},
				{GroupKind: model.PlayerCompareGroupCannot, Text: "起き攻め"},
			}},
			{Tier: model.PlayerCompareTierBelow, Items: []model.PlayerCompareItemInput{
				{GroupKind: model.PlayerCompareGroupCan, Text: "差し返し"},
			}},
		},
		Axes: []model.PlayerCompareAxisInput{
			{Name: "投げ抜け", Values: []model.PlayerCompareAxisValueInput{
				{TargetIndex: &zero, Text: &v1}, {TargetIndex: &one, Text: &v2},
			}},
		},
	})
	if err != nil {
		t.Fatalf("seed player compare (user %d): %v", userID, err)
	}
	return id
}

// countPlayerCompareRows は記録 sessionID とその子の行の合計を数える。
func countPlayerCompareRows(t *testing.T, db *sql.DB, sessionID int64) int {
	t.Helper()
	return countRows(t, db, `SELECT
		(SELECT COUNT(*) FROM player_compare_sessions WHERE id = ?1) +
		(SELECT COUNT(*) FROM player_compare_targets WHERE session_id = ?1) +
		(SELECT COUNT(*) FROM player_compare_items WHERE target_id IN (SELECT id FROM player_compare_targets WHERE session_id = ?1)) +
		(SELECT COUNT(*) FROM player_compare_axes WHERE session_id = ?1) +
		(SELECT COUNT(*) FROM player_compare_axis_values WHERE axis_id IN (SELECT id FROM player_compare_axes WHERE session_id = ?1))`,
		sessionID)
}

// §4.4: B を消すと B の記録と子がすべて消え、A の記録は 1 行も変わらない。孤児も残らない。
func TestDelete_RemovesTheUsersPlayerCompareSessions(t *testing.T) {
	f := newDeleteFixture(t)
	if got := countPlayerCompareRows(t, f.db, f.compareB); got != playerCompareRowsPerSeed {
		t.Fatalf("前提: B の行 = %d, want %d", got, playerCompareRowsPerSeed)
	}
	before := f.snapshotOthers(t)

	if err := f.svc.Delete(context.Background(), f.userA, f.userB); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	if got := countPlayerCompareRows(t, f.db, f.compareB); got != 0 {
		t.Errorf("B の他プレイヤー比較の行が %d 行残っている", got)
	}
	if got := countRows(t, f.db, `SELECT COUNT(*) FROM player_compare_sessions WHERE user_id = ?`, f.userB); got != 0 {
		t.Errorf("B の記録が %d 件残っている", got)
	}
	if got := countPlayerCompareRows(t, f.db, f.compareA); got != playerCompareRowsPerSeed {
		t.Errorf("A の他プレイヤー比較の行 = %d, want %d", got, playerCompareRowsPerSeed)
	}
	for q, want := range map[string]int{
		`SELECT COUNT(*) FROM player_compare_targets WHERE session_id NOT IN (SELECT id FROM player_compare_sessions)`: 0,
		`SELECT COUNT(*) FROM player_compare_axes WHERE session_id NOT IN (SELECT id FROM player_compare_sessions)`:    0,
		`SELECT COUNT(*) FROM player_compare_items WHERE target_id NOT IN (SELECT id FROM player_compare_targets)`:     0,
		`SELECT COUNT(*) FROM player_compare_axis_values WHERE axis_id NOT IN (SELECT id FROM player_compare_axes)
			OR target_id NOT IN (SELECT id FROM player_compare_targets)`: 0,
	} {
		if got := countRows(t, f.db, q); got != want {
			t.Errorf("孤児: %s = %d, want %d", q, got, want)
		}
	}
	f.assertOthersUnchanged(t, before)
}

// §4.4: 件数の口は記録の件数を数える(0 件の利用者は 0)。
func TestDeletionPreview_CountsPlayerCompareSessions(t *testing.T) {
	f := newDeleteFixture(t)
	seedPlayerCompare(t, f.db, f.userB, "B の 2 件目")
	p, err := f.svc.DeletionPreview(context.Background(), f.userA, f.userB)
	if err != nil {
		t.Fatalf("preview: %v", err)
	}
	if p.PlayerCompareSessions != 2 {
		t.Errorf("B の playerCompareSessions = %d, want 2", p.PlayerCompareSessions)
	}
	if _, err := f.db.Exec(`DELETE FROM player_compare_axis_values; DELETE FROM player_compare_items;
		DELETE FROM player_compare_targets; DELETE FROM player_compare_axes;
		DELETE FROM player_compare_sessions WHERE user_id = ?`, f.userA); err != nil {
		t.Fatalf("clear A: %v", err)
	}
	pa, err := f.svc.DeletionPreview(context.Background(), f.userB, f.userA)
	if err != nil {
		t.Fatalf("preview A: %v", err)
	}
	if pa.PlayerCompareSessions != 0 {
		t.Errorf("A の playerCompareSessions = %d, want 0", pa.PlayerCompareSessions)
	}
}

// §4.4: 記録の口が配線されていなければ、件数の口も削除も誤りにする(数えずに返さない ・
// 記録を残したまま利用者の行だけを消さない)。何も消えない。
func TestDelete_FailsClosedWithoutPlayerCompareRepo(t *testing.T) {
	db := dbtest.Setup(t)
	presetRepo := presetrepo.New(db)
	setupSvc := usersvc.New(usersvc.Deps{DB: db, Repo: userrepo.New(db), TagRepo: tagrepo.New(db)})
	b, err := setupSvc.Create(context.Background(), "M67-01 消す人")
	if err != nil {
		t.Fatalf("create user B: %v", err)
	}
	seedPlayerCompare(t, db, b.ID, "B の比較")
	snapshots := 0
	svc := usersvc.New(usersvc.Deps{
		DB: db, Repo: userrepo.New(db), TagRepo: tagrepo.New(db), PresetRepo: presetRepo,
		Notation:        notation.New(db, presetRepo, comborepo.New(db), setuprepo.New(db)),
		DefaultPresetID: func() int64 { return 0 },
		Snapshot:        func(context.Context) error { snapshots++; return nil },
		// PlayerCompareRepo を渡さない。
	})
	if _, err := svc.DeletionPreview(context.Background(), 1, b.ID); err == nil {
		t.Errorf("記録の口が無いのに件数の口が成功した")
	}
	if err := svc.Delete(context.Background(), 1, b.ID); err == nil {
		t.Errorf("記録の口が無いのに削除が成功した")
	}
	// ★配線の誤りはスナップショットを取る前に止める(レビュー 低-1)。
	if snapshots != 0 {
		t.Errorf("配線の誤りなのにスナップショットを %d 回取った, want 0", snapshots)
	}
	if got := countRows(t, db, `SELECT COUNT(*) FROM users WHERE id = ?`, b.ID); got != 1 {
		t.Errorf("利用者 B が消えた")
	}
	if got := countRows(t, db, `SELECT COUNT(*) FROM player_compare_sessions WHERE user_id = ?`, b.ID); got != 1 {
		t.Errorf("B の記録 = %d, want 1", got)
	}
}
