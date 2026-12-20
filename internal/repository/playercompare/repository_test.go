package playercompare_test

import (
	"context"
	"database/sql"
	"errors"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	pcrepo "github.com/plexiblinp/tacpendium/internal/repository/playercompare"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M67-01: 他プレイヤー比較のリポジトリ(一覧の並び ・total ・絞り込み ・子の読み書き ・丸ごと保存の置き換え ・
// 利用者スコープ ・利用者の削除の口)。

func ptr[T any](v T) *T { return &v }

func newRepo(t *testing.T) (*sql.DB, pcrepo.Repository, int64) {
	t.Helper()
	db := dbtest.Setup(t)
	userB := dbtest.Insert(t, db, "users", dbtest.Cols{"name": "M67-01 B"})
	return db, pcrepo.New(db), userB
}

func count(t *testing.T, db *sql.DB, q string, args ...any) int {
	t.Helper()
	var n int
	if err := db.QueryRow(q, args...).Scan(&n); err != nil {
		t.Fatalf("count %q: %v", q, err)
	}
	return n
}

func sampleInput() model.PlayerCompareSessionInput {
	return model.PlayerCompareSessionInput{
		Title:            ptr("2026-12-02 の比較"),
		SelfCharacterID:  ptr(int64(1)),
		OpponentCategory: ptr("胴着"),
		SelfState:        ptr("MR 1500"),
		Targets: []model.PlayerCompareTargetInput{
			// ★本文の順は Tier の並びと違う(応答では Tier の並び → 同じ Tier の中は本文の順)。
			{Tier: model.PlayerCompareTierBelow, Name: ptr("下の人"), Items: []model.PlayerCompareItemInput{
				{GroupKind: model.PlayerCompareGroupCannot, Text: "下 cannot 0"},
				{GroupKind: model.PlayerCompareGroupCan, Text: "下 can 0"},
				{GroupKind: model.PlayerCompareGroupCannot, Text: "下 cannot 1"},
			}},
			{Tier: model.PlayerCompareTierPro, Name: ptr("プロ"), ExternalID: ptr("123456789"), State: ptr("Legend")},
			{Tier: model.PlayerCompareTierBelow, Name: ptr("下の人 2")},
		},
		Axes: []model.PlayerCompareAxisInput{
			{Name: "対空", Values: []model.PlayerCompareAxisValueInput{
				{TargetIndex: ptr(1), Text: ptr("プロの対空")},
				{TargetIndex: ptr(0), Text: ptr("下の対空")},
			}},
			{Name: "空の軸"},
		},
	}
}

func TestCreateGet_RoundTripAndOrder(t *testing.T) {
	_, repo, userB := newRepo(t)
	ctx := context.Background()
	id, err := repo.Create(ctx, userB, sampleInput())
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	s, err := repo.Get(ctx, userB, id)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if *s.Title != "2026-12-02 の比較" || *s.SelfCharacterID != 1 || s.OpponentCharacterID != nil ||
		*s.OpponentCategory != "胴着" || *s.SelfState != "MR 1500" || s.CreatedAt.IsZero() || s.UpdatedAt.IsZero() {
		t.Errorf("主題部 = %+v", s)
	}
	// 相手は Tier の並び(pro → … → below)、同じ Tier の中は本文の順。
	var names []string
	for _, tg := range s.Targets {
		names = append(names, *tg.Name)
	}
	if want := []string{"プロ", "下の人", "下の人 2"}; len(names) != 3 || names[0] != want[0] || names[1] != want[1] || names[2] != want[2] {
		t.Fatalf("相手の並び = %v, want %v", names, want)
	}
	if s.Targets[1].Position != 0 || s.Targets[2].Position != 1 || s.Targets[0].Position != 0 {
		t.Errorf("同じ Tier の中の position = %d,%d (pro=%d)", s.Targets[1].Position, s.Targets[2].Position, s.Targets[0].Position)
	}
	if *s.Targets[0].ExternalID != "123456789" || *s.Targets[0].State != "Legend" {
		t.Errorf("保存は生(名前 ・ID を隠さない): %+v", s.Targets[0])
	}
	// 項目はグループの並び(can → cannot)→ 本文の順。
	var items []string
	for _, it := range s.Targets[1].Items {
		items = append(items, it.Text)
	}
	if want := []string{"下 can 0", "下 cannot 0", "下 cannot 1"}; len(items) != 3 || items[0] != want[0] || items[1] != want[1] || items[2] != want[2] {
		t.Errorf("項目の並び = %v, want %v", items, want)
	}
	if s.Targets[0].Items == nil || len(s.Targets[0].Items) != 0 {
		t.Errorf("項目の無い相手は空の配列(null にしない): %#v", s.Targets[0].Items)
	}
	// 軸と評価(評価の targetIndex は応答の並びでの添字)。
	if len(s.Axes) != 2 || s.Axes[0].Name != "対空" || s.Axes[1].Name != "空の軸" || s.Axes[1].Values == nil {
		t.Fatalf("軸 = %+v", s.Axes)
	}
	vals := s.Axes[0].Values
	if len(vals) != 2 || vals[0].TargetIndex != 0 || *vals[0].Text != "プロの対空" || vals[1].TargetIndex != 1 || *vals[1].Text != "下の対空" {
		t.Errorf("評価 = %+v", vals)
	}
	if vals[0].TargetID != s.Targets[0].ID {
		t.Errorf("評価の targetId = %d, want %d", vals[0].TargetID, s.Targets[0].ID)
	}
}

func TestReplace_ReplacesChildrenEntirely(t *testing.T) {
	db, repo, userB := newRepo(t)
	ctx := context.Background()
	id, err := repo.Create(ctx, userB, sampleInput())
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	other, err := repo.Create(ctx, userB, sampleInput())
	if err != nil {
		t.Fatalf("Create other: %v", err)
	}
	in := model.PlayerCompareSessionInput{
		Title: ptr("置き換えた"),
		Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierEqual, Items: []model.PlayerCompareItemInput{
			{GroupKind: model.PlayerCompareGroupCan, Text: "新しい項目"},
		}}},
	}
	if err := repo.Replace(ctx, userB, id, in); err != nil {
		t.Fatalf("Replace: %v", err)
	}
	s, err := repo.Get(ctx, userB, id)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if *s.Title != "置き換えた" || s.SelfCharacterID != nil || s.OpponentCategory != nil {
		t.Errorf("主題部が置き換わっていない: %+v", s)
	}
	if len(s.Targets) != 1 || len(s.Targets[0].Items) != 1 || s.Targets[0].Items[0].Text != "新しい項目" || len(s.Axes) != 0 {
		t.Errorf("子が置き換わっていない: %+v", s)
	}
	// 古い子が 1 行も残らない(記録 id 単位で数える)。もう 1 件の記録の子は変わらない。
	if got := count(t, db, `SELECT COUNT(*) FROM player_compare_targets WHERE session_id = ?`, id); got != 1 {
		t.Errorf("相手 = %d, want 1", got)
	}
	if got := count(t, db, `SELECT COUNT(*) FROM player_compare_axis_values v JOIN player_compare_axes a ON a.id = v.axis_id WHERE a.session_id = ?`, id); got != 0 {
		t.Errorf("評価が残っている = %d", got)
	}
	if got := count(t, db, `SELECT COUNT(*) FROM player_compare_items WHERE target_id NOT IN (SELECT id FROM player_compare_targets)`); got != 0 {
		t.Errorf("項目の孤児 = %d", got)
	}
	if got := count(t, db, `SELECT COUNT(*) FROM player_compare_targets WHERE session_id = ?`, other); got != 3 {
		t.Errorf("もう 1 件の記録の相手 = %d, want 3", got)
	}
}

func TestOtherUsersSessionIsNotFound(t *testing.T) {
	db, repo, userB := newRepo(t)
	ctx := context.Background()
	id, err := repo.Create(ctx, userB, sampleInput())
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	const userA = 1
	if _, err := repo.Get(ctx, userA, id); !errors.Is(err, pcrepo.ErrNotFound) {
		t.Errorf("Get(他の利用者) err = %v, want ErrNotFound", err)
	}
	if err := repo.Replace(ctx, userA, id, model.PlayerCompareSessionInput{Title: ptr("乗っ取り")}); !errors.Is(err, pcrepo.ErrNotFound) {
		t.Errorf("Replace(他の利用者) err = %v, want ErrNotFound", err)
	}
	if err := repo.Delete(ctx, userA, id); !errors.Is(err, pcrepo.ErrNotFound) {
		t.Errorf("Delete(他の利用者) err = %v, want ErrNotFound", err)
	}
	items, err := repo.List(ctx, userA, pcrepo.ListFilter{})
	if err != nil || len(items) != 0 {
		t.Errorf("List(他の利用者) = %v,%v want 空", items, err)
	}
	// 何も変わっていない。
	s, err := repo.Get(ctx, userB, id)
	if err != nil || *s.Title != "2026-12-02 の比較" || len(s.Targets) != 3 {
		t.Errorf("持ち主の記録が変わった: %+v (%v)", s, err)
	}
	if err := repo.Delete(ctx, userB, id); err != nil {
		t.Fatalf("Delete(持ち主): %v", err)
	}
	for _, tb := range []string{"player_compare_sessions", "player_compare_targets", "player_compare_items", "player_compare_axes", "player_compare_axis_values"} {
		if got := count(t, db, `SELECT COUNT(*) FROM `+tb); got != 0 {
			t.Errorf("削除の後も %s に %d 行", tb, got)
		}
	}
	if err := repo.Delete(ctx, userB, id); !errors.Is(err, pcrepo.ErrNotFound) {
		t.Errorf("2 回目の Delete err = %v, want ErrNotFound", err)
	}
}

func TestList_OrderTotalAndFilter(t *testing.T) {
	db, repo, userB := newRepo(t)
	ctx := context.Background()
	var otherChar int64
	if err := db.QueryRow(`SELECT id FROM characters WHERE id <> 1 ORDER BY id LIMIT 1`).Scan(&otherChar); err != nil {
		t.Fatalf("other character: %v", err)
	}
	var ids []int64
	for i := 0; i < 3; i++ {
		in := model.PlayerCompareSessionInput{Targets: []model.PlayerCompareTargetInput{{Tier: model.PlayerCompareTierEqual}}}
		if i == 1 {
			in.SelfCharacterID = ptr(otherChar)
		}
		id, err := repo.Create(ctx, userB, in)
		if err != nil {
			t.Fatalf("Create: %v", err)
		}
		ids = append(ids, id)
	}
	// ★1 件だけ古い時刻へずらす(created_at が同じ秒の行は id の降順)。
	if _, err := db.Exec(`UPDATE player_compare_sessions SET created_at = datetime('now', '-1 day') WHERE id = ?`, ids[2]); err != nil {
		t.Fatalf("age: %v", err)
	}
	if _, err := repo.Create(ctx, 1, model.PlayerCompareSessionInput{}); err != nil {
		t.Fatalf("Create(A): %v", err)
	}

	items, err := repo.List(ctx, userB, pcrepo.ListFilter{})
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if len(items) != 3 || items[0].ID != ids[1] || items[1].ID != ids[0] || items[2].ID != ids[2] {
		t.Errorf("並び = %+v, want ids %d,%d,%d", items, ids[1], ids[0], ids[2])
	}
	if items[0].TargetCount != 1 {
		t.Errorf("相手の数 = %d, want 1", items[0].TargetCount)
	}
	page, err := repo.List(ctx, userB, pcrepo.ListFilter{Limit: 1, Offset: 1})
	if err != nil || len(page) != 1 || page[0].ID != ids[0] {
		t.Errorf("limit/offset = %+v (%v)", page, err)
	}
	if n, err := repo.Count(ctx, userB, pcrepo.ListFilter{Limit: 1}); err != nil || n != 3 {
		t.Errorf("Count = %d (%v), want 3(ページ送りを見ない)", n, err)
	}
	f := pcrepo.ListFilter{SelfCharacterID: ptr(otherChar)}
	if items, err := repo.List(ctx, userB, f); err != nil || len(items) != 1 || items[0].ID != ids[1] {
		t.Errorf("自キャラの絞り込み = %+v (%v)", items, err)
	}
	if n, _ := repo.Count(ctx, userB, f); n != 1 {
		t.Errorf("絞り込みの Count = %d, want 1", n)
	}
	if empty, err := repo.List(ctx, 999, pcrepo.ListFilter{}); err != nil || empty == nil || len(empty) != 0 {
		t.Errorf("記録の無い利用者は空の配列: %#v (%v)", empty, err)
	}
}

func TestCountAndDeleteByUser(t *testing.T) {
	db, repo, userB := newRepo(t)
	ctx := context.Background()
	for i := 0; i < 2; i++ {
		if _, err := repo.Create(ctx, userB, sampleInput()); err != nil {
			t.Fatalf("Create B: %v", err)
		}
	}
	keep, err := repo.Create(ctx, 1, sampleInput())
	if err != nil {
		t.Fatalf("Create A: %v", err)
	}
	if n, err := repo.CountByUser(ctx, nil, userB); err != nil || n != 2 {
		t.Errorf("CountByUser(B) = %d (%v), want 2", n, err)
	}
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		t.Fatalf("begin: %v", err)
	}
	n, err := repo.DeleteByUserTx(ctx, tx, userB)
	if err != nil || n != 2 {
		t.Fatalf("DeleteByUserTx = %d (%v), want 2", n, err)
	}
	if c, err := repo.CountByUser(ctx, tx, userB); err != nil || c != 0 {
		t.Errorf("tx の中の CountByUser(B) = %d (%v), want 0", c, err)
	}
	if err := tx.Commit(); err != nil {
		t.Fatalf("commit: %v", err)
	}
	if got := count(t, db, `SELECT COUNT(*) FROM player_compare_targets WHERE session_id <> ?`, keep); got != 0 {
		t.Errorf("B の相手が %d 行残っている", got)
	}
	if got := count(t, db, `SELECT COUNT(*) FROM player_compare_items`); got != 3 {
		t.Errorf("A の項目 = %d, want 3", got)
	}
	if got := count(t, db, `SELECT COUNT(*) FROM player_compare_axis_values`); got != 2 {
		t.Errorf("A の評価 = %d, want 2", got)
	}
}
