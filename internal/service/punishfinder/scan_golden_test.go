package punishfinder

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/repository/combo"
	"github.com/plexiblinp/tacpendium/internal/repository/punish"
)

// Scan の出力全体を凍結する golden である。
//
// 入力(1 つの fixture × ガード種別 × 移動の合計 × 既定プリセットの有無 × 始動技の有無、不正なガード、
// 相手技なし、誤りの差し込み＝計 21 通り)ごとに、
// 走査の結果の全体(成立レーンのノードと順 ・始動技とレーン ・猶予 ・検証結果 ・孫コンボの全フィールド ・
// 手動確認レーンの理由と登録済みの確定反撃)と、誤りの文言、読み取りを呼んだ順を JSON にして比べる。
// 狙った 1 点を見るテストでは、除外規則の判定の順や読み取りの順の入れ替えが素通りするため、出力全体で見る。
//
// ★期待値は、関数を分ける前の実装で作ったものである。分けた後に赤になったら、振る舞いが変わっている。
// 更新するときだけ TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/punishfinder/ -run TestScanGolden で書き直す
// (書き直したら差分を読み、意図した変更かを確かめること)。

const scanGoldenPath = "testdata/scan_golden.json"

const (
	goldenSelfID  int64 = 1
	goldenOppID   int64 = 2
	goldenPresetI int64 = 7
)

var errGoldenRead = errors.New("golden: injected read failure")

// goldenRepo は読み取りの順を記録し、errAt 回目の読み取りで誤りを返す punish.Repository である。
// 走査が呼ばない書き込み系は埋め込んだ nil の interface に落ちる(呼べば panic する＝呼ばないことの確認でもある)。
type goldenRepo struct {
	punish.Repository
	moves        map[int64][]punish.ScanMove
	totals       punish.MovementTotals
	pruned       map[int64]bool
	verdicts     []punish.StarterVerdict
	entries      []punish.PunishEntry
	adopted      []punish.ComboPunishKey
	materialized map[string]map[int64]bool // タブの区分の先頭の hit_type → 基底コンボ id
	calls        *[]string
	errAt        int // 1 始まり。この回の読み取り(repo と combos の通算)で誤りを返す(0 なら返さない)
}

func (g *goldenRepo) hit(name string) error {
	*g.calls = append(*g.calls, name)
	if g.errAt != 0 && len(*g.calls) == g.errAt {
		return errGoldenRead
	}
	return nil
}

func (g *goldenRepo) ListMovesForScan(_ context.Context, characterID int64) ([]punish.ScanMove, error) {
	if err := g.hit(fmt.Sprintf("ListMovesForScan(%d)", characterID)); err != nil {
		return nil, err
	}
	return g.moves[characterID], nil
}

func (g *goldenRepo) GetMovementTotals(_ context.Context, characterID int64) (punish.MovementTotals, error) {
	if err := g.hit(fmt.Sprintf("GetMovementTotals(%d)", characterID)); err != nil {
		return punish.MovementTotals{}, err
	}
	return g.totals, nil
}

func (g *goldenRepo) ListPrunedMoveIDs(_ context.Context, selfCharacterID int64) (map[int64]bool, error) {
	if err := g.hit(fmt.Sprintf("ListPrunedMoveIDs(%d)", selfCharacterID)); err != nil {
		return nil, err
	}
	return g.pruned, nil
}

func (g *goldenRepo) ListStarterVerdicts(_ context.Context, selfCharacterID int64) ([]punish.StarterVerdict, error) {
	if err := g.hit(fmt.Sprintf("ListStarterVerdicts(%d)", selfCharacterID)); err != nil {
		return nil, err
	}
	return g.verdicts, nil
}

func (g *goldenRepo) ListPunishEntries(_ context.Context, f punish.PunishEntryFilter) ([]punish.PunishEntry, error) {
	opp := "nil"
	if f.OpponentCharacterID != nil {
		opp = fmt.Sprint(*f.OpponentCharacterID)
	}
	if err := g.hit(fmt.Sprintf("ListPunishEntries(self=%d,opp=%s)", f.SelfCharacterID, opp)); err != nil {
		return nil, err
	}
	return g.entries, nil
}

func (g *goldenRepo) ListAdoptedComboPunishes(_ context.Context, selfCharacterID int64) ([]punish.ComboPunishKey, error) {
	if err := g.hit(fmt.Sprintf("ListAdoptedComboPunishes(%d)", selfCharacterID)); err != nil {
		return nil, err
	}
	return g.adopted, nil
}

func (g *goldenRepo) ListMaterializedBaseComboIDs(_ context.Context, selfCharacterID int64, hitTypes []string) (map[int64]bool, error) {
	if err := g.hit(fmt.Sprintf("ListMaterializedBaseComboIDs(%d,%v)", selfCharacterID, hitTypes)); err != nil {
		return nil, err
	}
	if len(hitTypes) == 0 || g.materialized[hitTypes[0]] == nil {
		return map[int64]bool{}, nil
	}
	return g.materialized[hitTypes[0]], nil
}

// goldenCombos は ComboLister のフェイク。読み取りの順と誤りの差し込みは goldenRepo と共有する。
type goldenCombos struct {
	repo      *goldenRepo
	byStarter map[int64][]*model.Combo
}

func (g goldenCombos) List(_ context.Context, f combo.ListFilter) ([]*model.Combo, error) {
	char := "nil"
	if f.CharacterID != nil {
		char = fmt.Sprint(*f.CharacterID)
	}
	if err := g.repo.hit(fmt.Sprintf("combos.List(char=%s,starters=%v)", char, f.StarterMoveIDs)); err != nil {
		return nil, err
	}
	out := make([]*model.Combo, 0)
	for _, id := range f.StarterMoveIDs {
		out = append(out, g.byStarter[id]...)
	}
	return out, nil
}

func (g goldenCombos) FindStepsForCombos(_ context.Context, ids []int64) (map[int64][]model.ComboStep, error) {
	if err := g.repo.hit(fmt.Sprintf("combos.FindStepsForCombos(%v)", ids)); err != nil {
		return nil, err
	}
	want := make(map[int64]bool, len(ids))
	for _, id := range ids {
		want[id] = true
	}
	out := make(map[int64][]model.ComboStep)
	for _, cs := range g.byStarter {
		for _, c := range cs {
			if want[c.ID] && len(c.Steps) > 0 {
				out[c.ID] = c.Steps
			}
		}
	}
	return out, nil
}

func gp64(n int64) *int64 { return &n }

func gRecipe(s string) *string {
	b, _ := json.Marshal(map[string]string{fmt.Sprint(goldenPresetI): s})
	str := string(b)
	return &str
}

func gSteps(lead string, starter int64) []model.ComboStep {
	return []model.ComboStep{
		{StepOrder: 1, MoveID: gp64(900), MoveCode: sptr(lead)},
		{StepOrder: 2, MoveID: gp64(starter), MoveCode: sptr("starter")},
	}
}

// goldenOppMoves は相手技。除外規則(a〜h)と手動確認の理由が同じ行に重なるように組んである。
//   - 移動 system 技 ・空中攻撃かつ damage 0(完全除外が手動確認の規則より前にあることを見る。完全除外どうし
//     〔移動 ・空中 ・a ・g〕の入れ替えは、どれも出さないだけなので、どの入力でも観測できない)
//   - pruning 済みかつ damage NULL(g と b の順)／ 飛び道具かつ on_block NULL(c と d の順)
//   - 飛び道具かつ recovery 0(c と f の順)／ ジャストパリィで外すコードかつ damage NULL ・recovery NULL
//   - 飛び道具かつ damage NULL(b と c の順)／ 空中攻撃 ・移動 system 技かつ damage NULL(完全除外と b の順)
//   - on_block 正(h)・有利はあるが始動技が無い ・ダッシュ ・ジャンプが成立する大きな有利
func goldenOppMoves() []punish.ScanMove {
	return []punish.ScanMove{
		{ID: 101, Code: "forward", Category: model.MoveCategorySystem, Damage: ip(0)},
		{ID: 102, Code: "jumping_heavy_punch", Category: model.MoveCategoryNormal, IsAerial: true, Damage: ip(0), OnBlock: ip(-10), Recovery: ip(10)},
		{ID: 103, Code: "zero_damage_normal", Category: model.MoveCategoryNormal, Damage: ip(0), OnBlock: ip(-10), Recovery: ip(10)},
		{ID: 104, Code: "pruned_null_damage", Category: model.MoveCategoryNormal, OnBlock: ip(-10), Recovery: ip(10)},
		{ID: 105, Code: "null_damage", Category: model.MoveCategoryNormal, OnBlock: ip(-8), Recovery: ip(8)},
		{ID: 106, Code: "fireball_null_block", Category: model.MoveCategorySpecial, IsProjectile: true, Damage: ip(600)},
		{ID: 107, Code: "fireball_zero_recovery", Category: model.MoveCategorySpecial, IsProjectile: true, Damage: ip(600), OnBlock: ip(-4), Recovery: ip(0)},
		{ID: 108, Code: "null_on_block", Category: model.MoveCategoryNormal, Damage: ip(500), Recovery: ip(20)},
		{ID: 109, Code: "null_recovery", Category: model.MoveCategoryNormal, Damage: ip(500), OnBlock: ip(-5)},
		{ID: 110, Code: "zero_recovery", Category: model.MoveCategoryNormal, Damage: ip(500), OnBlock: ip(-12), Recovery: ip(0)},
		{ID: 111, Code: model.MoveCodeDriveReversal, Category: model.MoveCategorySystem},
		{ID: 112, Code: model.MoveCodeDriveReversal, Category: model.MoveCategorySystem, Damage: ip(500), OnBlock: ip(-6), Recovery: ip(27)},
		{ID: 113, Code: model.MoveCodeDriveReversal, Category: model.MoveCategorySystem, Damage: ip(500)},
		{ID: 114, Code: "plus_on_block", Category: model.MoveCategoryNormal, Damage: ip(500), OnBlock: ip(2), Recovery: ip(-1)},
		{ID: 115, Code: "tiny_advantage", Category: model.MoveCategoryNormal, Damage: ip(500), OnBlock: ip(-1), Recovery: ip(1)},
		{ID: 116, Code: "huge_whiff", Category: model.MoveCategorySpecial, Damage: ip(1200), OnBlock: ip(-36), Recovery: ip(36)},
		{ID: 117, Code: "pruned_normal", Category: model.MoveCategoryNormal, Damage: ip(500), OnBlock: ip(-10), Recovery: ip(10)},
		{ID: 118, Code: "dash_edge", Category: model.MoveCategoryNormal, Damage: ip(500), OnBlock: ip(-23), Recovery: ip(23)},
		{ID: 119, Code: "fireball_pruned_null", Category: model.MoveCategorySpecial, IsProjectile: true},
		{ID: 120, Code: "fireball_null_damage", Category: model.MoveCategorySpecial, IsProjectile: true, OnBlock: ip(-4), Recovery: ip(10)},
		{ID: 121, Code: "jumping_null_damage", Category: model.MoveCategoryNormal, IsAerial: true, OnBlock: ip(-10), Recovery: ip(10)},
		{ID: 122, Code: "jump_forward", Category: model.MoveCategorySystem, OnBlock: ip(-10), Recovery: ip(10)},
	}
}

// goldenSelfMoves は自キャラの技。地上 ・ダッシュ ・ジャンプの 3 レーンに同じ始動技が載る入力と、
// 判定に使う発生が startup と違う行(target_combo の派生)を含む。
func goldenSelfMoves() []punish.ScanMove {
	return []punish.ScanMove{
		{ID: 1, Code: "standing_light_punch", Category: model.MoveCategoryNormal, Startup: ip(4), Damage: ip(300), NameJa: sptr("立ち弱P"), StartupBasis: model.MoveStartupBasisStandalone},
		{ID: 2, Code: "null_damage_self", Category: model.MoveCategoryNormal, Startup: ip(3)},
		{ID: 3, Code: "zero_damage_self", Category: model.MoveCategoryNormal, Startup: ip(3), Damage: ip(0)},
		{ID: 4, Code: "standing_heavy_punch", Category: model.MoveCategoryNormal, Startup: ip(10), Damage: ip(800), StartupBasis: model.MoveStartupBasisStandalone},
		{ID: 5, Code: "tc_no_first_hit", Category: model.MoveCategoryTargetCombo, IsDerived: true, StartupBasis: model.MoveStartupBasisStandalone, Startup: ip(5), Damage: ip(700)},
		{ID: 6, Code: "tc_with_first_hit", Category: model.MoveCategoryTargetCombo, IsDerived: true, StartupBasis: model.MoveStartupBasisStandalone, Startup: ip(5), FirstHitStartup: ip(8), Damage: ip(700)},
		{ID: 7, Code: "jumping_heavy_kick", Category: model.MoveCategoryNormal, IsAerial: true, Startup: ip(9), Damage: ip(900)},
		{ID: 8, Code: "neutral_jumping_heavy_unique", Category: model.MoveCategoryUnique, IsAerial: true, Startup: ip(9), Damage: ip(900)},
		{ID: 9, Code: "jumping_light_kick", Category: model.MoveCategoryNormal, IsAerial: true, Startup: ip(5), Damage: ip(300)},
		{ID: 10, Code: "no_startup", Category: model.MoveCategoryDriveImpact, Damage: ip(800)},
	}
}

// goldenComboList は孫コンボ。レーンの照合と、もう一方のタブの PC 版の扱いが同じコンボに重なる入力を含む。
func goldenComboList() map[int64][]*model.Combo {
	pc := model.HitTypePunishCounter
	jppc := model.HitTypeJustParryPunishCounter
	dipc := model.HitTypeDriveImpactPunishCounter
	normal := model.HitTypeNormal
	return map[int64][]*model.Combo{
		1: {
			{ID: 201, StarterMoveID: gp64(1), Damage: ip(1000), StepCount: 3, HitType: &normal, RecipeCache: gRecipe("5LP > 2MP")},
			{ID: 202, StarterMoveID: gp64(1), Damage: ip(1100), StepCount: 4, Steps: gSteps(model.MoveCodeDashForward, 1), RecipeCache: gRecipe("66 > 5LP")},
			{ID: 203, StarterMoveID: gp64(1), StepCount: 4, Steps: gSteps(model.MoveCodeJumpForward, 1)},
			{ID: 206, StarterMoveID: gp64(1), Damage: ip(1300), StepCount: 3, HitType: &pc, RecipeCache: gRecipe("PC 5LP")},
			{ID: 207, StarterMoveID: gp64(1), Damage: ip(1400), StepCount: 3, HitType: &jppc},
			{ID: 208, StarterMoveID: gp64(1), Damage: ip(1500), StepCount: 4, HitType: &jppc, Steps: gSteps(model.MoveCodeDashForward, 1)},
			{ID: 211, StepCount: 2},
		},
		4: {
			{ID: 209, StarterMoveID: gp64(4), Damage: ip(2000), StepCount: 5, HitType: &dipc},
		},
		6: {
			{ID: 212, StarterMoveID: gp64(6), Damage: ip(1700), StepCount: 2},
		},
		7: {
			{ID: 204, StarterMoveID: gp64(7), Damage: ip(1800), StepCount: 3},
			{ID: 205, StarterMoveID: gp64(7), Damage: ip(1900), StepCount: 4, Steps: gSteps(model.MoveCodeJumpForward, 7)},
			{ID: 210, StarterMoveID: gp64(7), Damage: ip(1950), StepCount: 4, Steps: gSteps(model.MoveCodeDashForward, 7)},
		},
	}
}

type scanGoldenCase struct {
	name       string
	guard      string
	noTotals   bool
	noPreset   bool
	noOpp      bool
	noStarters bool
	errAt      int
}

func scanGoldenCases() []scanGoldenCase {
	cases := []scanGoldenCase{}
	for _, guard := range []string{model.PunishGuardTypeBlock, model.PunishGuardTypeJustParry} {
		cases = append(cases,
			scanGoldenCase{name: guard + "/full", guard: guard},
			scanGoldenCase{name: guard + "/no-totals", guard: guard, noTotals: true},
			scanGoldenCase{name: guard + "/no-preset", guard: guard, noPreset: true},
			scanGoldenCase{name: guard + "/no-starters", guard: guard, noStarters: true},
		)
	}
	cases = append(cases,
		scanGoldenCase{name: "invalid-guard", guard: "air"},
		scanGoldenCase{name: "empty-guard", guard: ""},
		scanGoldenCase{name: "block/no-opponent-moves", guard: model.PunishGuardTypeBlock, noOpp: true},
	)
	// 読み取りの 10 回(repo 6 回 → combos 2 回 → repo 2 回)それぞれで誤りを返す。
	for n := 1; n <= 10; n++ {
		cases = append(cases, scanGoldenCase{name: fmt.Sprintf("block/err-at-%02d", n), guard: model.PunishGuardTypeBlock, errAt: n})
	}
	return cases
}

type scanGoldenResult struct {
	Name  string          `json:"name"`
	Calls []string        `json:"calls"`
	Err   string          `json:"err,omitempty"`
	Tree  json.RawMessage `json:"tree"`
}

func runScanGoldenCase(t *testing.T, c scanGoldenCase) scanGoldenResult {
	t.Helper()
	calls := []string{}
	repo := &goldenRepo{
		moves: map[int64][]punish.ScanMove{
			goldenSelfID: goldenSelfMoves(),
			goldenOppID:  goldenOppMoves(),
		},
		totals: punish.MovementTotals{DashForward: ip(19), JumpForward: ip(38)},
		pruned: map[int64]bool{104: true, 117: true, 119: true},
		verdicts: []punish.StarterVerdict{
			{OpponentMoveID: 116, StarterMoveID: 1, Verdict: model.PunishVerdictAdopted, Note: sptr("確認済み")},
			{OpponentMoveID: 116, StarterMoveID: 4, Verdict: model.PunishVerdictUnreachable},
			{OpponentMoveID: 109, StarterMoveID: 1, Verdict: model.PunishVerdictAdopted},
			{OpponentMoveID: 105, StarterMoveID: 1, Verdict: model.PunishVerdictUnreachable},
		},
		entries: []punish.PunishEntry{
			{ComboID: 301, OpponentMoveID: 105, Damage: ip(900), StepCount: 3, HitType: sptr(model.HitTypePunishCounter), StarterMoveCode: sptr("standing_light_punch"), StarterMoveNameJa: sptr("立ち弱P"), Note: sptr("手で登録"), RecipeCache: gRecipe("5LP > 236P")},
			{ComboID: 302, OpponentMoveID: 106, StepCount: 2},
			{ComboID: 303, OpponentMoveID: 106, StepCount: 4, Damage: ip(1500)},
			{ComboID: 304, OpponentMoveID: 104, StepCount: 2},
			{ComboID: 305, OpponentMoveID: 116, StepCount: 2},
			{ComboID: 306, OpponentMoveID: 111, StepCount: 2},
		},
		adopted: []punish.ComboPunishKey{
			{ComboID: 201, OpponentMoveID: 116},
			{ComboID: 207, OpponentMoveID: 116},
			{ComboID: 208, OpponentMoveID: 118},
			{ComboID: 201, OpponentMoveID: 109},
			{ComboID: 999, OpponentMoveID: 116},
		},
		materialized: map[string]map[int64]bool{
			model.HitTypePunishCounter:          {201: true},
			model.HitTypeJustParryPunishCounter: {202: true, 204: true},
		},
		calls: &calls,
		errAt: c.errAt,
	}
	if c.noTotals {
		repo.totals = punish.MovementTotals{}
	}
	if c.noOpp {
		delete(repo.moves, goldenOppID)
	}
	if c.noStarters {
		repo.moves[goldenSelfID] = []punish.ScanMove{goldenSelfMoves()[1], goldenSelfMoves()[2]}
	}
	var preset func() int64
	if !c.noPreset {
		preset = func() int64 { return goldenPresetI }
	}
	svc := New(repo, goldenCombos{repo: repo, byStarter: goldenComboList()}, preset)

	tree, err := svc.Scan(context.Background(), ScanParams{SelfCharacterID: goldenSelfID, OpponentCharacterID: goldenOppID, GuardType: c.guard})
	res := scanGoldenResult{Name: c.name, Calls: calls}
	if err != nil {
		res.Err = err.Error()
	}
	b, mErr := json.Marshal(tree)
	if mErr != nil {
		t.Fatalf("%s: marshal: %v", c.name, mErr)
	}
	res.Tree = b
	return res
}

func TestScanGolden(t *testing.T) {
	results := make([]scanGoldenResult, 0)
	for _, c := range scanGoldenCases() {
		results = append(results, runScanGoldenCase(t, c))
	}
	got, err := json.MarshalIndent(results, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	got = append(got, '\n')

	path := filepath.FromSlash(scanGoldenPath)
	if os.Getenv("TACPENDIUM_UPDATE_GOLDEN") == "1" {
		if err := os.WriteFile(path, got, 0o644); err != nil {
			t.Fatal(err)
		}
		return
	}
	want, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("golden を読めない(作り直しは TACPENDIUM_UPDATE_GOLDEN=1): %v", err)
	}
	if !bytes.Equal(got, want) {
		var gotList, wantList []scanGoldenResult
		_ = json.Unmarshal(got, &gotList)
		_ = json.Unmarshal(want, &wantList)
		for i := range gotList {
			if i >= len(wantList) {
				t.Errorf("余分な場合: %s", gotList[i].Name)
				continue
			}
			g, _ := json.Marshal(gotList[i])
			w, _ := json.Marshal(wantList[i])
			if !bytes.Equal(g, w) {
				t.Errorf("%s が golden と違う:\n got: %s\nwant: %s", gotList[i].Name, g, w)
			}
		}
		if len(wantList) > len(gotList) {
			t.Errorf("場合が足りない: got %d / want %d", len(gotList), len(wantList))
		}
		t.Fatalf("Scan の出力が golden と違う(意図した変更なら TACPENDIUM_UPDATE_GOLDEN=1 で書き直す)")
	}
}
