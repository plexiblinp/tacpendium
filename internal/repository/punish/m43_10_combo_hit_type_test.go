package punish_test

import (
	"context"
	"errors"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/repository/punish"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M43-10: 採用の判定が引く hit_type。値 ・NULL ・不在 ・論理削除済みの 4 通り。
func TestM4310_GetLiveComboHitType(t *testing.T) {
	db := dbtest.Setup(t)
	db.SetMaxOpenConns(1)
	repo := punish.New(db)
	ctx := context.Background()

	_, _, pc := setupPunishFixture(t, db, strPtr(model.HitTypePunishCounter))
	got, err := repo.GetLiveComboHitType(ctx, pc)
	if err != nil || got == nil || *got != model.HitTypePunishCounter {
		t.Fatalf("PC 版: got=%v err=%v", got, err)
	}

	_, _, nullCombo := setupPunishFixture(t, db, nil)
	got, err = repo.GetLiveComboHitType(ctx, nullCombo)
	if err != nil || got != nil {
		t.Fatalf("NULL: got=%v err=%v, want (nil, nil)", got, err)
	}

	if _, err := repo.GetLiveComboHitType(ctx, 999999); !errors.Is(err, punish.ErrComboNotFound) {
		t.Fatalf("不在: err=%v, want ErrComboNotFound", err)
	}

	if _, err := db.Exec(`UPDATE combos SET deleted_at = datetime('now') WHERE id = ?`, pc); err != nil {
		t.Fatalf("soft delete: %v", err)
	}
	if _, err := repo.GetLiveComboHitType(ctx, pc); !errors.Is(err, punish.ErrComboNotFound) {
		t.Fatalf("論理削除済み: err=%v, want ErrComboNotFound", err)
	}
}

// M43-10 レビュー中-1: 判定と書き込みが 1 文であること。PC 版だけ書き、それ以外 ・論理削除済みは 0 行。
// 既存の採用への再採用は note を更新する(addPunishSQL と同じ upsert)。
func TestM4310_AddPunishIfHitTypeIn(t *testing.T) {
	db := dbtest.Setup(t)
	db.SetMaxOpenConns(1)
	repo := punish.New(db)
	ctx := context.Background()
	allowed := model.AdoptablePunishHitTypes()

	_, opp, pc := setupPunishFixture(t, db, strPtr(model.HitTypeJustParryPunishCounter))
	written, err := repo.AddPunishIfHitTypeIn(ctx, pc, opp, strPtr("一回目"), allowed)
	if err != nil || !written {
		t.Fatalf("PC 版: written=%v err=%v", written, err)
	}
	written, err = repo.AddPunishIfHitTypeIn(ctx, pc, opp, strPtr("二回目"), allowed)
	if err != nil || !written {
		t.Fatalf("PC 版の再採用: written=%v err=%v", written, err)
	}
	var note string
	if err := db.QueryRow(`SELECT note FROM combo_punishes WHERE combo_id = ? AND opponent_move_id = ?`, pc, opp).Scan(&note); err != nil || note != "二回目" {
		t.Fatalf("再採用で note が更新されない: note=%q err=%v", note, err)
	}

	// ★M43-12: 許す値は 4 値(インパクト始動の 2 値を含む)。IN のプレースホルダを値の数だけ組むこと
	// (旧実装は 2 個に固定していた)を、2 値目以降の PC 版が書けることで固定する。
	for _, ht := range []string{model.HitTypeDriveImpactPunishCounter, model.HitTypeDriveImpactJustParryPunishCounter} {
		_, _, c := setupPunishFixture(t, db, strPtr(ht))
		written, err := repo.AddPunishIfHitTypeIn(ctx, c, opp, nil, allowed)
		if err != nil || !written {
			t.Fatalf("hit_type=%s: written=%v err=%v, want 書く", ht, written, err)
		}
	}

	for _, ht := range []*string{strPtr(model.HitTypeNormal), strPtr(model.HitTypeDriveImpactWallSplatHit), nil} {
		_, _, c := setupPunishFixture(t, db, ht)
		written, err := repo.AddPunishIfHitTypeIn(ctx, c, opp, nil, allowed)
		if err != nil || written {
			t.Fatalf("hit_type=%v: written=%v err=%v, want 書かない", ht, written, err)
		}
		if n := scanInt64(t, db, `SELECT COUNT(*) FROM combo_punishes WHERE combo_id = ?`, c); n != 0 {
			t.Fatalf("hit_type=%v: 行が入った(%d)", ht, n)
		}
	}

	_, _, gone := setupPunishFixture(t, db, strPtr(model.HitTypePunishCounter))
	if _, err := db.Exec(`UPDATE combos SET deleted_at = datetime('now') WHERE id = ?`, gone); err != nil {
		t.Fatalf("soft delete: %v", err)
	}
	if written, err := repo.AddPunishIfHitTypeIn(ctx, gone, opp, nil, allowed); err != nil || written {
		t.Fatalf("論理削除済み: written=%v err=%v, want 書かない", written, err)
	}
}
