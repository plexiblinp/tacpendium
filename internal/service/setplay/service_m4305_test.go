package setplay

import (
	"context"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	setplayrepo "github.com/plexiblinp/tacpendium/internal/repository/setplay"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
	"github.com/plexiblinp/tacpendium/internal/testutil/dbtest"
)

// M43-05(Plan §0 §9.4-3 (b)): 親を後から move_derivations へ登録しても、登録より前に採用したセットプレイ
// (親行を持たない)が「採用済み」のままであることを固定する。
//
// 形はキンバリーの疾駆け派生(親＝疾駆け ・子＝急停止〔through〕)を写した合成の fixture。

func m4305Moves() ([]setplayrepo.MoveCandidate, []setplayrepo.MoveDerivation) {
	moves := []setplayrepo.MoveCandidate{
		{ID: 1, Code: "standing_light_punch", Category: model.MoveCategoryNormal, Startup: ptr(4), Active: ptr(3), Total: ptr(13), Damage: ptr(300), StartupBasis: model.MoveStartupBasisStandalone},
		{ID: 2, Code: "sprint", Category: model.MoveCategorySpecial, Startup: ptr(1), Active: ptr(55), Total: ptr(55), Damage: ptr(0), StartupBasis: model.MoveStartupBasisStandalone},
		{ID: 3, Code: "neck_hunter", Category: model.MoveCategorySpecial, Startup: ptr(27), Active: ptr(5), Total: ptr(50), Damage: ptr(900), IsDerived: true, StartupBasis: model.MoveStartupBasisThrough},
	}
	return moves, []setplayrepo.MoveDerivation{{ChildMoveID: 3, ParentMoveID: 2}}
}

func m4305Hash(ids ...int64) string {
	steps := make([]model.SetupStep, len(ids))
	for i := range ids {
		steps[i] = model.SetupStep{StepOrder: i + 1, MoveID: &ids[i]}
	}
	return setupsvc.CalcSetupRecipeHash(steps)
}

func m4305Suggest(t *testing.T, adopted ...string) *Proposal {
	t.Helper()
	const ka = 41 // 立弱P 13 ＋ 首狩り 27 ＝ 40 ⇒ S = 40 で起き上がり(KA+1＝42)に重なる
	moves, derivs := m4305Moves()
	dup := &fakeDup{adopted: map[string]bool{}}
	for _, h := range adopted {
		dup.adopted[h] = true
	}
	svc := newServiceWithDerivations(newCombo(ptr(ka)), moves, derivs, dup)
	res, err := svc.SuggestForCombo(context.Background(), 1, SuggestParams{NMin: 1, TargetTypes: allTypes()})
	if err != nil {
		t.Fatal(err)
	}
	p := findProposal(res, "standing_light_punch", "sprint", "neck_hunter")
	if p == nil {
		t.Fatalf("親行を前置した提案が無い: %+v", res.Proposals)
	}
	return p
}

// TestM4305_AlreadyAdoptedWithoutParentRow は、親の登録より前に採用した並び(親行なし)を「採用済み」と判定する。
func TestM4305_AlreadyAdoptedWithoutParentRow(t *testing.T) {
	if p := m4305Suggest(t, m4305Hash(1, 3)); !p.AlreadyAdopted {
		t.Errorf("親行を持たない採用済みの並び [立弱P, 首狩り] を採用済みと判定しない")
	}
	// 親行を含む並びで採用した場合も今までどおり採用済み。
	if p := m4305Suggest(t, m4305Hash(1, 2, 3)); !p.AlreadyAdopted {
		t.Errorf("親行を含む採用済みの並びを採用済みと判定しない")
	}
	// ★対照: 何も採用していなければ採用済みではない ／ 別の並びは当たらない。
	if p := m4305Suggest(t); p.AlreadyAdopted {
		t.Errorf("何も採用していないのに採用済みになった")
	}
	if p := m4305Suggest(t, m4305Hash(3)); p.AlreadyAdopted {
		t.Errorf("別の並び [首狩り] で採用済みになった")
	}
}

// TestM4305_RealData_KimberlySprintPrefix は実データ(HEAD のマイグレ)で、キンバリーの疾駆け派生を当てる提案の
// 直前に疾駆けが付くことを主張する(指示書 §5「提案で疾駆けが前に付く」)。
//
// ★無印の派生には sprint、OD の派生には sprint_od が付く(000014 の割り当て)。
// ★対照: 疾駆けの派生でない必殺技の直前には疾駆けが付かない。
func TestM4305_RealData_KimberlySprintPrefix(t *testing.T) {
	db := dbtest.Setup(t)
	var charID int64
	if err := db.QueryRow(`SELECT id FROM characters WHERE code = 'kimberly'`).Scan(&charID); err != nil {
		t.Fatal(err)
	}
	ka := 60
	combo := &model.Combo{ID: 1, CharacterID: charID, KnockdownAdvantage: &ka}
	svc := NewService(&fakeComboReader{combo: combo}, setplayrepo.New(db), &fakeDup{adopted: map[string]bool{}})
	res, err := svc.SuggestForCombo(context.Background(), 1, SuggestParams{NMin: 1, TargetTypes: []string{TargetTypeSpecial}, Limit: maxLimit})
	if err != nil {
		t.Fatal(err)
	}
	wantParent := map[string]string{
		"emergency_stop": "sprint", "emergency_stop_od": "sprint_od",
		"torso_cleaver": "sprint", "torso_cleaver_od": "sprint_od",
		"shadow_slide": "sprint", "shadow_slide_od": "sprint_od",
		"neck_hunter": "sprint", "neck_hunter_od": "sprint_od",
	}
	seen := map[string]bool{}
	for _, p := range res.Proposals {
		for i, st := range p.Steps {
			want, isChild := wantParent[st.Code]
			if !isChild {
				if (st.Code == "sprint" || st.Code == "sprint_od") && st.Role == RoleParent {
					// 親行の直後は必ず疾駆けの派生である(対照)。
					if i+1 >= len(p.Steps) || wantParent[p.Steps[i+1].Code] == "" {
						t.Errorf("疾駆けの派生でない技の前に疾駆けが付いた: %+v", p.Steps)
					}
				}
				continue
			}
			seen[st.Code] = true
			if i == 0 || p.Steps[i-1].Code != want || p.Steps[i-1].Role != RoleParent {
				t.Errorf("%s の直前が表記用親 %s でない: %+v", st.Code, want, p.Steps)
			}
		}
	}
	if len(seen) == 0 {
		t.Fatalf("疾駆けの派生を含む提案が 0 件(検査が対象を見ていない)。提案 %d 件", len(res.Proposals))
	}
	t.Logf("疾駆けの派生を含む提案で見た技: %d 技 / 提案 %d 件", len(seen), len(res.Proposals))
}
