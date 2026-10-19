package combo_test

import (
	"context"
	"database/sql"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	punishrepo "github.com/plexiblinp/tacpendium/internal/repository/punish"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	"github.com/plexiblinp/tacpendium/internal/service/punishlist"
)

// ===========================================================================
// M43-12: インパクト始動の materialize
//
// ★基底の始動技(starter_move_id)の moves.category が drive_impact なら、タブごとのインパクトの値
//   (ガード → drive_impact_punish_counter ／ ジャストパリィ → drive_impact_just_parry_punish_counter)
//   を生成し、ダメージは計算せず生成元の値を写す(理由コード drive_impact_manual。Plan §9.4-3 (a))。
// ===========================================================================

// driveImpactBaseInput は始動技(と 1 手目)を Ryu のドライブインパクトにした基底コンボ入力を作る。
func driveImpactBaseInput(t *testing.T, db *sql.DB) combosvc.CreateInput {
	t.Helper()
	in := baseComboInput(t, db)
	di := lookupMoveID(t, db, 1, "drive_impact")
	in.StarterMoveID = &di
	in.Steps[0].MoveID = &di
	return in
}

// タブ × インパクト始動か の 4 通り(生成元はノーマルヒット)。
// インパクト始動でない 2 通りは M43-09 の規則のまま(対照)。
func TestM4312_Materialize_TabTimesDriveImpactMatrix(t *testing.T) {
	cases := []struct {
		name       string
		guardType  string
		di         bool
		wantHit    string
		wantDamage int
		wantAdded  bool
		wantReason string
		wantTab    string
	}{
		{"block/drive_impact", model.PunishGuardTypeBlock, true,
			model.HitTypeDriveImpactPunishCounter, 1000, false, combosvc.MaterializeDamageDriveImpactManual, model.PunishGuardTypeBlock},
		{"just_parry/drive_impact", model.PunishGuardTypeJustParry, true,
			model.HitTypeDriveImpactJustParryPunishCounter, 1000, false, combosvc.MaterializeDamageDriveImpactManual, model.PunishGuardTypeJustParry},
		{"block/other", model.PunishGuardTypeBlock, false,
			model.HitTypePunishCounter, 1060, true, "", model.PunishGuardTypeBlock},
		{"just_parry/other", model.PunishGuardTypeJustParry, false,
			model.HitTypeJustParryPunishCounter, 1000, false, combosvc.MaterializeDamageJustParryManual, model.PunishGuardTypeJustParry},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			db, svc := newSvc(t)
			in := baseComboInput(t, db)
			if tc.di {
				in = driveImpactBaseInput(t, db)
			}
			base := createBase(t, db, svc, in)

			res, vres, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
				UserID: 1, BaseComboID: base.ID, OpponentMoveID: oppMoveID(t, db), GuardType: tc.guardType,
			})
			if err != nil {
				t.Fatalf("materialize: %v", err)
			}
			if vres.HasError() {
				t.Fatalf("materialize validation: %+v", vres.Issues)
			}
			if res.AlreadyExisted {
				t.Fatal("expected new generation, got AlreadyExisted")
			}
			if res.DamageAdded != tc.wantAdded || res.DamageSkipReason != tc.wantReason {
				t.Fatalf("damageAdded=%v reason=%q, want %v %q", res.DamageAdded, res.DamageSkipReason, tc.wantAdded, tc.wantReason)
			}
			gen := getCombo(t, svc, res.ComboID)
			if gen.HitType == nil || *gen.HitType != tc.wantHit {
				t.Fatalf("hit_type=%v, want %s", gen.HitType, tc.wantHit)
			}
			if gen.Damage == nil || *gen.Damage != tc.wantDamage {
				t.Fatalf("damage=%v, want %d", gen.Damage, tc.wantDamage)
			}

			// 生成物は押したタブにだけ出る(採用され、そのタブの区分に入る)。
			pl := punishlist.New(punishrepo.New(db), func() int64 { return 1 })
			inBlock := listTabComboIDs(t, pl, model.PunishGuardTypeBlock)[gen.ID]
			inJP := listTabComboIDs(t, pl, model.PunishGuardTypeJustParry)[gen.ID]
			wantJP := tc.wantTab == model.PunishGuardTypeJustParry
			if inJP != wantJP || inBlock == wantJP {
				t.Fatalf("tab placement: block=%v just_parry=%v, want %s", inBlock, inJP, tc.wantTab)
			}
		})
	}
}

// インパクト始動はダメージが空でも写す(空のまま)。仮登録の基底なら VAL-C15 は掛からない。
func TestM4312_Materialize_DriveImpact_CopiesNullDamageOnDraft(t *testing.T) {
	db, svc := newSvc(t)
	in := driveImpactBaseInput(t, db)
	in.IsDraft = true
	in.Damage = nil
	base := createBase(t, db, svc, in)

	res, vres, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID: 1, BaseComboID: base.ID, OpponentMoveID: oppMoveID(t, db), GuardType: model.PunishGuardTypeBlock,
	})
	if err != nil || vres.HasError() {
		t.Fatalf("materialize: err=%v vres=%+v", err, vres.Issues)
	}
	if res.DamageSkipReason != combosvc.MaterializeDamageDriveImpactManual {
		t.Fatalf("reason=%q, want drive_impact_manual", res.DamageSkipReason)
	}
	if gen := getCombo(t, svc, res.ComboID); gen.Damage != nil {
		t.Fatalf("damage=%v, want nil(生成元のまま)", *gen.Damage)
	}
}

// FR301: インパクトの PC 版は、生成する値(インパクトの値)で探す。⇒ 同じタブの 2 回目は既存を返し、
// 同じ基底のもう一方のタブのインパクトの PC 版(ジャストパリィ ⇄ ガード)とは衝突しない。
func TestM4312_Materialize_DriveImpact_FR301(t *testing.T) {
	db, svc := newSvc(t)
	base := createBase(t, db, svc, driveImpactBaseInput(t, db))
	opp := oppMoveID(t, db)
	in := combosvc.MaterializeInput{UserID: 1, BaseComboID: base.ID, OpponentMoveID: opp,
		GuardType: model.PunishGuardTypeJustParry}

	first, _, err := svc.Materialize(context.Background(), in)
	if err != nil {
		t.Fatalf("materialize 1: %v", err)
	}
	second, _, err := svc.Materialize(context.Background(), in)
	if err != nil {
		t.Fatalf("materialize 2: %v", err)
	}
	if !second.AlreadyExisted || second.ComboID != first.ComboID {
		t.Fatalf("expected AlreadyExisted with id %d, got %+v", first.ComboID, second)
	}
	block, _, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID: 1, BaseComboID: base.ID, OpponentMoveID: opp, GuardType: model.PunishGuardTypeBlock})
	if err != nil {
		t.Fatalf("materialize block: %v", err)
	}
	if block.AlreadyExisted || block.ComboID == first.ComboID {
		t.Fatalf("block(DI) must not match the just_parry(DI) version: jp=%+v block=%+v", first, block)
	}
}

// 始動技が未設定なら、インパクト始動でない扱い(M43-09 の規則のまま)。
func TestM4312_Materialize_NoStarter_NotDriveImpact(t *testing.T) {
	db, svc := newSvc(t)
	in := baseComboInput(t, db)
	in.IsDraft = true
	in.StarterMoveID = nil
	base := createBase(t, db, svc, in)

	res, _, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID: 1, BaseComboID: base.ID, OpponentMoveID: oppMoveID(t, db), GuardType: model.PunishGuardTypeJustParry,
	})
	if err != nil {
		t.Fatalf("materialize: %v", err)
	}
	if gen := getCombo(t, svc, res.ComboID); gen.HitType == nil || *gen.HitType != model.HitTypeJustParryPunishCounter {
		t.Fatalf("hit_type=%v, want just_parry_punish_counter", gen.HitType)
	}
}
