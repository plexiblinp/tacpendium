package setplay

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	comborepo "github.com/plexiblinp/tacpendium/internal/repository/combo"
	setplayrepo "github.com/plexiblinp/tacpendium/internal/repository/setplay"
	setupsvc "github.com/plexiblinp/tacpendium/internal/service/setup"
)

// SuggestForCombo の出力全体を凍結する golden である。
//
// 入力(1 つの fixture × 設定の組)ごとに、結果の全体(提案の行 ・順 ・印 ・件数 ・打ち切り ・理由)と
// 誤りの文言、重複判定(採用済みの印)を呼んだ順を JSON にして比べる。
// 狙った 1 点を見るテストでは、手順の呼ぶ順の入れ替え(絞り込みと並べ替え、切ると採用済みの判定 等)が
// 素通りするため、出力全体で見る。
//
// ★期待値は、関数を分ける前の実装で作ったものである。分けた後に赤になったら、振る舞いが変わっている。
// 更新するときだけ TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/setplay/ -run TestSuggestForComboGolden で書き直す
// (書き直したら差分を読み、意図した変更かを確かめること)。

const suggestGoldenPath = "testdata/suggest_for_combo_golden.json"

// goldenMoveReader は読み取りの誤りを差し込める MoveCandidateReader である。
type goldenMoveReader struct {
	moves       []setplayrepo.MoveCandidate
	derivations []setplayrepo.MoveDerivation
	charCode    string
	candsErr    error
	derivErr    error
	codeErr     error
	calls       []string
}

func (f *goldenMoveReader) ListCharacterMoveCandidates(ctx context.Context, characterID int64) ([]setplayrepo.MoveCandidate, error) {
	f.calls = append(f.calls, "candidates")
	if f.candsErr != nil {
		return nil, f.candsErr
	}
	return f.moves, nil
}

func (f *goldenMoveReader) ListCharacterMoveDerivations(ctx context.Context, characterID int64) ([]setplayrepo.MoveDerivation, error) {
	f.calls = append(f.calls, "derivations")
	if f.derivErr != nil {
		return nil, f.derivErr
	}
	return f.derivations, nil
}

func (f *goldenMoveReader) CharacterCode(ctx context.Context, characterID int64) (string, error) {
	f.calls = append(f.calls, "characterCode")
	if f.codeErr != nil {
		return "", f.codeErr
	}
	return f.charCode, nil
}

// goldenDup は重複判定を呼んだ順(ハッシュ)を記録し、adopted に在るハッシュを採用済みとして返す。
type goldenDup struct {
	adopted map[string]bool
	err     error
	errAt   int // 1 始まり。この回の呼び出しで err を返す(0 なら返さない)
	calls   []string
}

func (f *goldenDup) FindDuplicateInCombo(ctx context.Context, comboID, characterID int64, recipeHash string, excludeSetupID *int64) (*int64, error) {
	f.calls = append(f.calls, recipeHash)
	if f.err != nil && len(f.calls) == f.errAt {
		return nil, f.err
	}
	if f.adopted[recipeHash] {
		id := int64(500)
		return &id, nil
	}
	return nil, nil
}

// goldenMoves は出力の段が同じ行に重なるように組んだ fixture である。
//   - チェーン員 3 つ(合成単位 ・隣り合いの並べ替えと落とし ・同じレシピの重複のまとめが出る)
//   - through の派生とその親(表記用親の前置 ・親を除いたハッシュ)。親はキャラ固有の接近技
//   - ラッシュ版(接近の手 ・normal_rush)と元技
//   - 投げ ・弾 ・ダメージ 0 ・単独で出せない派生 ・最速で当てられない技 ・全体フレームの無い技 ・移動 system 技
//   - on_block の正 ・0 ・負 ・NULL(ガード時 0F 以上の絞り込み)
func goldenMoves() ([]setplayrepo.MoveCandidate, []setplayrepo.MoveDerivation) {
	moves := []setplayrepo.MoveCandidate{
		{ID: 1, Code: "standing_light_punch", Category: model.MoveCategoryNormal, Startup: ptr(4), Active: ptr(3), Total: ptr(13), Damage: ptr(300), StartupBasis: model.MoveStartupBasisStandalone, ChainCancelTotal: ptr(9), OnBlock: ptr(-1)},
		{ID: 2, Code: "crouching_light_punch", Category: model.MoveCategoryNormal, Startup: ptr(4), Active: ptr(2), Total: ptr(14), Damage: ptr(300), StartupBasis: model.MoveStartupBasisStandalone, ChainCancelTotal: ptr(10), OnBlock: ptr(0)},
		{ID: 3, Code: "crouching_light_kick", Category: model.MoveCategoryNormal, Startup: ptr(5), Active: ptr(2), Total: ptr(16), Damage: ptr(300), StartupBasis: model.MoveStartupBasisStandalone, ChainCancelTotal: ptr(12), OnBlock: ptr(-3)},
		{ID: 4, Code: model.MoveCodeDashForward, Category: model.MoveCategorySystem, Total: ptr(19), StartupBasis: model.MoveStartupBasisStandalone},
		{ID: 5, Code: "quick_dash", Category: model.MoveCategoryUnique, Startup: ptr(1), Active: ptr(20), Total: ptr(24), Damage: ptr(0), StartupBasis: model.MoveStartupBasisStandalone},
		{ID: 6, Code: "thunder_kick", Category: model.MoveCategoryUnique, Startup: ptr(18), Active: ptr(3), Total: ptr(40), Damage: ptr(1000), IsDerived: true, StartupBasis: model.MoveStartupBasisThrough, OnBlock: ptr(-6)},
		{ID: 7, Code: "collarbone_breaker", Category: model.MoveCategoryUnique, Startup: ptr(20), Active: ptr(4), Total: ptr(42), Damage: ptr(600), StartupBasis: model.MoveStartupBasisStandalone, OnBlock: ptr(-1)},
		{ID: 8, Code: "hadoken_light", Category: model.MoveCategorySpecial, Startup: ptr(12), Active: ptr(6), Total: ptr(40), Damage: ptr(600), IsProjectile: true, StartupBasis: model.MoveStartupBasisStandalone, OnBlock: ptr(-4)},
		{ID: 9, Code: "throw_forward", Category: model.MoveCategoryThrow, Startup: ptr(5), Active: ptr(3), Total: ptr(30), Damage: ptr(1200), StartupBasis: model.MoveStartupBasisStandalone},
		{ID: 11, Code: "standing_medium_punch", Category: model.MoveCategoryNormal, Startup: ptr(6), Active: ptr(4), Total: ptr(21), Damage: ptr(600), StartupBasis: model.MoveStartupBasisStandalone, OnBlock: ptr(1)},
		{ID: 12, Code: "drive_rush_standing_medium_punch", Category: model.MoveCategoryRushVariant, OriginalMoveID: ptr64(11), Startup: ptr(14), Active: ptr(4), Total: ptr(29), Damage: ptr(600), IsDerived: true, StartupBasis: model.MoveStartupBasisStandalone, OnBlock: ptr(4)},
		{ID: 13, Code: "standing_heavy_kick", Category: model.MoveCategoryNormal, Startup: ptr(12), Active: ptr(4), Total: ptr(35), Damage: ptr(900), StartupBasis: model.MoveStartupBasisStandalone, FastestUnreachable: true},
		{ID: 14, Code: "collarbone_follow_up", Category: model.MoveCategoryUnique, Startup: ptr(8), Active: ptr(2), Total: ptr(20), Damage: ptr(400), IsDerived: true, StartupBasis: model.MoveStartupBasisStandalone},
		{ID: 15, Code: "drive_parry", Category: model.MoveCategoryNormal, Startup: ptr(1), Active: ptr(12), Total: ptr(33), StartupBasis: model.MoveStartupBasisStandalone},
		{ID: 16, Code: "no_total_move", Category: model.MoveCategoryNormal, Startup: ptr(7), Active: ptr(2), Damage: ptr(500), StartupBasis: model.MoveStartupBasisStandalone},
	}
	derivations := []setplayrepo.MoveDerivation{
		{ChildMoveID: 6, ParentMoveID: 5},
		{ChildMoveID: 14, ParentMoveID: 7},
	}
	return moves, derivations
}

// recipeHashOf は move ID の並びのレシピハッシュ(採用済みの印の材料)を返す。
func recipeHashOf(ids ...int64) string {
	steps := make([]model.SetupStep, len(ids))
	for i := range ids {
		id := ids[i]
		steps[i] = model.SetupStep{StepOrder: i + 1, MoveID: &id}
	}
	return setupsvc.CalcSetupRecipeHash(steps)
}

type suggestGoldenCase struct {
	name     string
	ka       *int
	params   SuggestParams
	charCode string
	adopted  []string // 採用済みとするレシピハッシュ
	// 誤りの差し込み
	comboErr error
	candsErr error
	derivErr error
	codeErr  error
	dupErr   error
	dupErrAt int
	// 安全上限の差し替え(0 なら既定のまま)。打ち切り(truncated)の経路を通す。
	chainUnitCap int
	engineCap    int
}

type suggestGoldenStep struct {
	MoveID  int64  `json:"moveId"`
	Code    string `json:"code"`
	Role    string `json:"role"`
	Counted bool   `json:"counted"`
}

type suggestGoldenProposal struct {
	Steps              []suggestGoldenStep `json:"steps"`
	S                  int                 `json:"s"`
	N                  int                 `json:"n"`
	Landing            int                 `json:"landing"`
	TargetActive       int                 `json:"targetActive"`
	AlreadyAdopted     bool                `json:"alreadyAdopted"`
	Mode               string              `json:"mode"`
	G                  int                 `json:"g"`
	Remain             int                 `json:"remain"`
	SortName           string              `json:"sortName"`
	RecipeHash         string              `json:"recipeHash"`
	WithoutParentsHash string              `json:"withoutParentsHash"`
}

type suggestGoldenOutput struct {
	Name        string                  `json:"name"`
	Err         string                  `json:"err,omitempty"`
	ResultNil   bool                    `json:"resultNil"`
	Proposals   []suggestGoldenProposal `json:"proposals"`
	Truncated   bool                    `json:"truncated"`
	TotalFound  int                     `json:"totalFound"`
	Reason      string                  `json:"reason"`
	ReaderCalls []string                `json:"readerCalls"`
	DupCalls    []string                `json:"dupCalls"`
}

func suggestGoldenCases() []suggestGoldenCase {
	defaultTypes := []string{TargetTypeNormal, TargetTypeUnique, TargetTypeSpecial, TargetTypeSpecialProjectile, TargetTypeNormalRush, TargetTypeUniqueRush}
	everyType := append(append([]string{}, defaultTypes...), TargetTypeThrow)
	errRead := errors.New("golden: read failed")
	errDup := errors.New("golden: dup failed")
	// 採用済みの印は、切る前後 ・絞り込みの前後 ・親を除いた並びのそれぞれに当たる行へ置く。
	adoptedSet := []string{
		recipeHashOf(2, 2, 8),     // 重ねるの既定で上位(Limit 5 の内側)
		recipeHashOf(1, 4, 11),    // 重ねるの既定で 9 番目(Limit 5 の外側。切った後は判定を呼ばない)
		recipeHashOf(5, 12),       // 接近 ・ガード時 0F 以上の両方に残る行
		recipeHashOf(11, 6),       // 親を除いた並び(親の登録より前に採用した行を模す)
		recipeHashOf(1, 1, 5, 6),  // 親を前置した行そのもの
		recipeHashOf(3, 5),        // 繋ぎだけの行
		recipeHashOf(1, 1, 1, 12), // 3 つの絞り込みと Limit 3 が重なる行
	}
	return []suggestGoldenCase{
		{name: "meaty_default_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes}},
		{name: "meaty_every_type_zero_damage_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: everyType, IncludeZeroDamage: true}},
		{name: "meaty_nmin2_nmax3_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes, NMin: 2, NMax: 3}},
		{name: "meaty_nmax_below_nmin_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes, NMin: 3, NMax: 2}},
		{name: "meaty_sort_target_limit7_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes, Sort: SortByTarget, Limit: 7}, adopted: adoptedSet},
		{name: "meaty_limit5_adopted_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes, Limit: 5}, adopted: adoptedSet},
		{name: "meaty_limit_over_max_ka28", ka: ptr(28), params: SuggestParams{TargetTypes: everyType, Limit: maxLimit + 1}},
		{name: "meaty_adopted_ka28", ka: ptr(28), params: SuggestParams{TargetTypes: everyType}, adopted: adoptedSet},
		{name: "meaty_ka0", ka: ptr(0), params: SuggestParams{TargetTypes: everyType}},
		{name: "meaty_no_types_ka40", ka: ptr(40), params: SuggestParams{}},
		// 仕上げ(隣り合いの並べ替え ・重複のまとめ)が並べ替えの結果を動かす大きさの KA。
		// 仕上げと並べ替えの呼ぶ順を入れ替えると、ここだけが赤になる(KA 40 以下では行の順が変わらない)。
		{name: "meaty_refine_before_rank_ka50", ka: ptr(50), params: SuggestParams{TargetTypes: defaultTypes}, adopted: adoptedSet},
		{name: "gap_refine_before_rank_ka50", ka: ptr(50), params: SuggestParams{Mode: ModeGap, TargetTypes: defaultTypes}},
		{name: "gap_default_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeGap, TargetTypes: defaultTypes}, adopted: adoptedSet},
		{name: "gap_g2_g5_limit9_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeGap, TargetTypes: everyType, GMin: 2, GMax: 5, Limit: 9, NMin: 4}},
		{name: "gap_gmin_above_gmax_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeGap, TargetTypes: defaultTypes, GMin: 6, GMax: 3}},
		{name: "gap_sort_target_block_safe_ignored_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeGap, TargetTypes: defaultTypes, Sort: SortByTarget, BlockSafeOnly: true, Limit: 12}},
		{name: "filler_remain0_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeFiller}, adopted: adoptedSet},
		{name: "filler_remain7_limit4_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeFiller, Remain: 7, Limit: 4}},
		{name: "filler_chain_only_block_safe_ignored_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeFiller, Remain: 3, ChainCancelOnly: true, BlockSafeOnly: true}, charCode: "ken", adopted: adoptedSet},
		{name: "filler_approach_only_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeFiller, ApproachOnly: true}, charCode: "ken", adopted: adoptedSet},
		{name: "meaty_chain_unit_cap_truncated_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes, Limit: 6}, chainUnitCap: 2},
		{name: "meaty_engine_cap_truncated_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes, Limit: 6}, engineCap: 3},
		{name: "gap_engine_cap_truncated_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeGap, TargetTypes: defaultTypes, Limit: 6}, engineCap: 5},
		{name: "filler_engine_cap_truncated_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeFiller, Limit: 6}, engineCap: 2},
		{name: "approach_only_ken_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes, ApproachOnly: true}, charCode: "ken", adopted: adoptedSet},
		{name: "block_safe_only_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: everyType, BlockSafeOnly: true}, adopted: adoptedSet},
		{name: "chain_cancel_only_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes, ChainCancelOnly: true, Limit: 10}},
		{name: "all_three_filters_ken_limit3_ka45", ka: ptr(45), params: SuggestParams{TargetTypes: everyType, ApproachOnly: true, BlockSafeOnly: true, ChainCancelOnly: true, Limit: 3}, charCode: "ken", adopted: adoptedSet},
		{name: "target_move_id_through_ka40", ka: ptr(40), params: SuggestParams{TargetMoveID: ptr64(6)}, charCode: "ken", adopted: adoptedSet},
		{name: "target_move_id_system_ka40", ka: ptr(40), params: SuggestParams{TargetMoveID: ptr64(4)}},
		{name: "target_move_id_unreachable_and_zero_damage_ka40", ka: ptr(40), params: SuggestParams{TargetMoveID: ptr64(15), Mode: ModeGap}},
		{name: "ka_null", ka: nil, params: SuggestParams{TargetTypes: defaultTypes}},
		{name: "ka_negative", ka: ptr(-3), params: SuggestParams{Mode: ModeFiller, Remain: -1}},
		{name: "filler_remain_negative_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeFiller, Remain: -1}},
		{name: "filler_remain_equals_ka", ka: ptr(20), params: SuggestParams{Mode: ModeFiller, Remain: 20}},
		{name: "filler_remain_above_ka", ka: ptr(20), params: SuggestParams{Mode: ModeFiller, Remain: 21}},
		{name: "remain_ignored_outside_filler_ka20", ka: ptr(20), params: SuggestParams{TargetTypes: defaultTypes, Remain: 50, Limit: 6}},
		{name: "combo_not_found", ka: ptr(40), comboErr: comborepo.ErrNotFound},
		{name: "combo_read_error", ka: ptr(40), comboErr: errRead},
		{name: "candidates_error", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes}, candsErr: errRead},
		{name: "derivations_error", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes}, derivErr: errRead},
		{name: "character_code_error", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes}, codeErr: errRead},
		{name: "dup_error_first_ka40", ka: ptr(40), params: SuggestParams{TargetTypes: defaultTypes, Limit: 4}, dupErr: errDup, dupErrAt: 1},
		{name: "dup_error_without_parents_ka40", ka: ptr(40), params: SuggestParams{TargetMoveID: ptr64(6), Limit: 4}, dupErr: errDup, dupErrAt: 2},
		{name: "filler_dup_error_ka40", ka: ptr(40), params: SuggestParams{Mode: ModeFiller, Remain: 7, Limit: 4}, dupErr: errDup, dupErrAt: 3},
	}
}

func runSuggestGoldenCase(t *testing.T, gc suggestGoldenCase) suggestGoldenOutput {
	t.Helper()
	if gc.chainUnitCap > 0 {
		orig := maxChainUnits
		maxChainUnits = gc.chainUnitCap
		defer func() { maxChainUnits = orig }()
	}
	if gc.engineCap > 0 {
		orig := engineSafetyCap
		engineSafetyCap = gc.engineCap
		defer func() { engineSafetyCap = orig }()
	}
	moves, derivations := goldenMoves()
	reader := &goldenMoveReader{moves: moves, derivations: derivations, charCode: gc.charCode,
		candsErr: gc.candsErr, derivErr: gc.derivErr, codeErr: gc.codeErr}
	if reader.charCode == "" {
		reader.charCode = "test_char"
	}
	dup := &goldenDup{adopted: map[string]bool{}, err: gc.dupErr, errAt: gc.dupErrAt}
	for _, h := range gc.adopted {
		dup.adopted[h] = true
	}
	svc := NewService(&fakeComboReader{combo: newCombo(gc.ka), err: gc.comboErr}, reader, dup)

	res, err := svc.SuggestForCombo(context.Background(), 1, gc.params)

	out := suggestGoldenOutput{Name: gc.name, ResultNil: res == nil, Proposals: []suggestGoldenProposal{},
		ReaderCalls: append([]string{}, reader.calls...), DupCalls: append([]string{}, dup.calls...)}
	if err != nil {
		out.Err = err.Error()
	}
	if res != nil {
		out.Truncated = res.Truncated
		out.TotalFound = res.TotalFound
		out.Reason = res.Reason
		for _, p := range res.Proposals {
			gp := suggestGoldenProposal{
				Steps: []suggestGoldenStep{}, S: p.S, N: p.N, Landing: p.Landing, TargetActive: p.TargetActive,
				AlreadyAdopted: p.AlreadyAdopted, Mode: p.Mode, G: p.G, Remain: p.Remain,
				SortName: p.sortName, RecipeHash: p.recipeHash, WithoutParentsHash: p.withoutParentsHash,
			}
			for _, st := range p.Steps {
				gp.Steps = append(gp.Steps, suggestGoldenStep{MoveID: st.MoveID, Code: st.Code, Role: st.Role, Counted: st.Counted})
			}
			out.Proposals = append(out.Proposals, gp)
		}
	}
	return out
}

func TestSuggestForComboGolden(t *testing.T) {
	cases := suggestGoldenCases()
	outs := make([]suggestGoldenOutput, 0, len(cases))
	for _, gc := range cases {
		outs = append(outs, runSuggestGoldenCase(t, gc))
	}
	got, err := json.MarshalIndent(outs, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	got = append(got, '\n')

	if os.Getenv("TACPENDIUM_UPDATE_GOLDEN") == "1" {
		if err := os.MkdirAll(filepath.Dir(suggestGoldenPath), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(suggestGoldenPath, got, 0o644); err != nil {
			t.Fatal(err)
		}
		t.Logf("golden を書き直した: %s", suggestGoldenPath)
		return
	}

	want, err := os.ReadFile(suggestGoldenPath)
	if err != nil {
		t.Fatalf("golden を読めない(TACPENDIUM_UPDATE_GOLDEN=1 で作る): %v", err)
	}
	if bytes.Equal(got, want) {
		return
	}
	var wantOuts []suggestGoldenOutput
	if err := json.Unmarshal(want, &wantOuts); err != nil {
		t.Fatalf("golden を解釈できない: %v", err)
	}
	if len(wantOuts) != len(outs) {
		t.Fatalf("ケースの数が変わった: got %d, want %d", len(outs), len(wantOuts))
	}
	for i := range outs {
		g, _ := json.Marshal(outs[i])
		w, _ := json.Marshal(wantOuts[i])
		if !bytes.Equal(g, w) {
			t.Errorf("%s: 出力が golden と違う(提案 %d 件 ／ golden %d 件、totalFound %d ／ %d、err %q ／ %q)",
				outs[i].Name, len(outs[i].Proposals), len(wantOuts[i].Proposals),
				outs[i].TotalFound, wantOuts[i].TotalFound, outs[i].Err, wantOuts[i].Err)
		}
	}
	t.Fatal("SuggestForCombo の出力が golden と違う(振る舞いが変わった)")
}
