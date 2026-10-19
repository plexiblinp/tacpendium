package combo_test

import (
	"context"
	"errors"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	punishrepo "github.com/plexiblinp/tacpendium/internal/repository/punish"
	combosvc "github.com/plexiblinp/tacpendium/internal/service/combo"
	"github.com/plexiblinp/tacpendium/internal/service/punishlist"
)

// ===========================================================================
// M43-09: ガード種別つきの materialize(ジャストパリィのタブの変換)
//
// ★着手前は、どちらのタブで押しても punish_counter(ガード)で生成し、ダメージも
//   ガードの規則で加算していた(materialize.go の `pc := model.HitTypePunishCounter` 固定)。
// ★開発者の決定(D-1143 ・Plan の回答 2026-10-14)＝ジャストパリィは
//   just_parry_punish_counter で生成し、ダメージは計算せず生成元の値を写す。
// ===========================================================================

// listTabComboIDs は確定反撃マイリストの、そのタブ(nodes)に出るコンボ id の集合を返す。
// ★タブは combos.hit_type だけで決まる(combo_punishes にガードの列は無い)。⇒ 本物の
//
//	punishlist サービスを通して「どちらのタブに出るか」を確かめる。
func listTabComboIDs(t *testing.T, svc punishlist.Service, guardType string) map[int64]bool {
	t.Helper()
	out, err := svc.List(context.Background(), punishlist.ListParams{
		SelfCharacterID: 1, GuardType: guardType,
	})
	if err != nil {
		t.Fatalf("punish list (%s): %v", guardType, err)
	}
	got := map[int64]bool{}
	for _, n := range out.Nodes {
		for _, c := range n.Combos {
			got[c.ComboID] = true
		}
	}
	return got
}

// 3 通り(ジャストパリィ ・ガード ・種別なし)× 生成元(ノーマルヒット ・カウンターヒット)。
// ガード ・種別なしは M43-09 より前の規則(normal は始動技 300 の 1/5 を加算、counter は不変)。
func TestM4309_Materialize_GuardTypeMatrix(t *testing.T) {
	cases := []struct {
		name       string
		guardType  string
		baseHit    string
		wantHit    string
		wantDamage int
		wantAdded  bool
		wantReason string
	}{
		{"just_parry/normal", model.PunishGuardTypeJustParry, model.HitTypeNormal,
			model.HitTypeJustParryPunishCounter, 1000, false, combosvc.MaterializeDamageJustParryManual},
		{"just_parry/counter", model.PunishGuardTypeJustParry, model.HitTypeCounter,
			model.HitTypeJustParryPunishCounter, 1000, false, combosvc.MaterializeDamageJustParryManual},
		{"block/normal", model.PunishGuardTypeBlock, model.HitTypeNormal,
			model.HitTypePunishCounter, 1060, true, ""},
		{"block/counter", model.PunishGuardTypeBlock, model.HitTypeCounter,
			model.HitTypePunishCounter, 1000, false, ""},
		{"none/normal", "", model.HitTypeNormal,
			model.HitTypePunishCounter, 1060, true, ""},
		{"none/counter", "", model.HitTypeCounter,
			model.HitTypePunishCounter, 1000, false, ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			db, svc := newSvc(t)
			in := baseComboInput(t, db)
			in.HitType = ptr(tc.baseHit)
			base := createBase(t, db, svc, in)

			res, vres, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
				UserID: 1, BaseComboID: base.ID, OpponentMoveID: oppMoveID(t, db),
				GuardType: tc.guardType,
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
				t.Fatalf("damageAdded=%v reason=%q, want %v %q",
					res.DamageAdded, res.DamageSkipReason, tc.wantAdded, tc.wantReason)
			}
			gen := getCombo(t, svc, res.ComboID)
			if gen.HitType == nil || *gen.HitType != tc.wantHit {
				t.Fatalf("hit_type=%v, want %s", gen.HitType, tc.wantHit)
			}
			if gen.Damage == nil || *gen.Damage != tc.wantDamage {
				t.Fatalf("damage=%v, want %d", gen.Damage, tc.wantDamage)
			}
			if gen.MaterializedFromComboID == nil || *gen.MaterializedFromComboID != base.ID {
				t.Fatalf("materialized_from=%v, want %d", gen.MaterializedFromComboID, base.ID)
			}
			if gen.IsDraft != base.IsDraft {
				t.Fatalf("is_draft=%v, want base's %v(生成元を引き継ぐ)", gen.IsDraft, base.IsDraft)
			}

			// 採用されたタブ。ジャストパリィはジャストパリィのタブにだけ、ガード ・種別なしはガードのタブにだけ出る。
			pl := punishlist.New(punishrepo.New(db), func() int64 { return 1 })
			inBlock := listTabComboIDs(t, pl, model.PunishGuardTypeBlock)[gen.ID]
			inJP := listTabComboIDs(t, pl, model.PunishGuardTypeJustParry)[gen.ID]
			wantJP := tc.guardType == model.PunishGuardTypeJustParry
			if inJP != wantJP || inBlock == wantJP {
				t.Fatalf("tab placement: block=%v just_parry=%v, want just_parry=%v", inBlock, inJP, wantJP)
			}
		})
	}
}

// ★ジャストパリィは始動技を読まない ——「計算しない」ことの対照。
// 始動技が SA でも、生成元のダメージが空でも、理由コードは just_parry_manual 1 つであり、
// 値は生成元のまま(空なら空)である。仮登録の基底なら VAL-C15 は掛からない。
func TestM4309_Materialize_JustParry_CopiesNullDamageOnDraft(t *testing.T) {
	db, svc := newSvc(t)
	in := baseComboInput(t, db)
	in.Damage = nil
	in.IsDraft = true
	base := createBase(t, db, svc, in)

	res, vres, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID: 1, BaseComboID: base.ID, OpponentMoveID: oppMoveID(t, db),
		GuardType: model.PunishGuardTypeJustParry,
	})
	if err != nil {
		t.Fatalf("materialize: %v", err)
	}
	if vres.HasError() {
		t.Fatalf("draft base must skip VAL-C15: %+v", vres.Issues)
	}
	if res.DamageSkipReason != combosvc.MaterializeDamageJustParryManual {
		t.Fatalf("reason=%q, want just_parry_manual(base_damage_null ではない)", res.DamageSkipReason)
	}
	gen := getCombo(t, svc, res.ComboID)
	if gen.Damage != nil {
		t.Fatalf("damage=%v, want nil(生成元のまま)", *gen.Damage)
	}
	if !gen.IsDraft {
		t.Fatal("expected draft (inherited from base)")
	}
}

// FR301: 同じキー ・レシピの本登録のジャストパリィ版が在れば、生成せずそれを返す。
func TestM4309_Materialize_JustParry_FR301_ReturnsExisting(t *testing.T) {
	db, svc := newSvc(t)
	base := createBase(t, db, svc, baseComboInput(t, db))
	opp := oppMoveID(t, db)
	in := combosvc.MaterializeInput{UserID: 1, BaseComboID: base.ID, OpponentMoveID: opp,
		GuardType: model.PunishGuardTypeJustParry}

	first, _, err := svc.Materialize(context.Background(), in)
	if err != nil {
		t.Fatalf("materialize 1: %v", err)
	}
	countAfterFirst := countCombos(t, db)

	second, _, err := svc.Materialize(context.Background(), in)
	if err != nil {
		t.Fatalf("materialize 2: %v", err)
	}
	if !second.AlreadyExisted || second.ComboID != first.ComboID {
		t.Fatalf("expected AlreadyExisted with id %d, got %+v", first.ComboID, second)
	}
	if after := countCombos(t, db); after != countAfterFirst {
		t.Fatalf("no new combo should be generated: %d -> %d", countAfterFirst, after)
	}
}

// FR301: ガード版とジャストパリィ版は別の確定反撃である(hit_type がキーに入る＝CHANGE-082)。
// ⇒ ガード版が在っても、ジャストパリィ版は既存一致にならず別に生成される(逆も同じ)。
func TestM4309_Materialize_FR301_BlockAndJustParryDoNotCollide(t *testing.T) {
	db, svc := newSvc(t)
	base := createBase(t, db, svc, baseComboInput(t, db))
	opp := oppMoveID(t, db)

	block, _, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID: 1, BaseComboID: base.ID, OpponentMoveID: opp, GuardType: model.PunishGuardTypeBlock})
	if err != nil {
		t.Fatalf("materialize block: %v", err)
	}
	jp, _, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID: 1, BaseComboID: base.ID, OpponentMoveID: opp, GuardType: model.PunishGuardTypeJustParry})
	if err != nil {
		t.Fatalf("materialize just_parry: %v", err)
	}
	if jp.AlreadyExisted || jp.ComboID == block.ComboID {
		t.Fatalf("just_parry must not match the block version: block=%+v jp=%+v", block, jp)
	}
	if got := getCombo(t, svc, jp.ComboID); got.HitType == nil || *got.HitType != model.HitTypeJustParryPunishCounter {
		t.Fatalf("hit_type=%v, want just_parry_punish_counter", got.HitType)
	}
}

// 不正なガード種別は、何も書かずに ErrMaterializeInvalidGuardType を返す。
func TestM4309_Materialize_InvalidGuardType_Rejected(t *testing.T) {
	db, svc := newSvc(t)
	base := createBase(t, db, svc, baseComboInput(t, db))
	before := countCombos(t, db)

	_, _, err := svc.Materialize(context.Background(), combosvc.MaterializeInput{
		UserID: 1, BaseComboID: base.ID, OpponentMoveID: oppMoveID(t, db), GuardType: "parry"})
	if !errors.Is(err, combosvc.ErrMaterializeInvalidGuardType) {
		t.Fatalf("err=%v, want ErrMaterializeInvalidGuardType", err)
	}
	if after := countCombos(t, db); after != before {
		t.Fatalf("nothing should be written: %d -> %d", before, after)
	}
}
