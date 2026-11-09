package punishfinder

import (
	"context"
	"encoding/json"
	"os"
	"testing"

	"github.com/plexiblinp/tacpendium/internal/model"
	"github.com/plexiblinp/tacpendium/internal/repository/punish"
)

// comboLaneCase は testdata/combo_lane_cases.json の 1 行(画面の lockedLead.lane-sync.test.ts と同じ表)。
type comboLaneCase struct {
	Name    string    `json:"name"`
	Steps   []*string `json:"steps"`
	Starter string    `json:"starter"`
	Lane    string    `json:"lane"`
}

func loadComboLaneCases(t *testing.T) []comboLaneCase {
	t.Helper()
	raw, err := os.ReadFile("testdata/combo_lane_cases.json")
	if err != nil {
		t.Fatalf("read cases: %v", err)
	}
	var doc struct {
		Cases []comboLaneCase `json:"cases"`
	}
	if err := json.Unmarshal(raw, &doc); err != nil {
		t.Fatalf("parse cases: %v", err)
	}
	if len(doc.Cases) == 0 {
		t.Fatal("cases が 0 件(表を読めていない)")
	}
	return doc.Cases
}

// TestComboLane_SharedCases は、レーンの判定が画面と同じ表で同じ答えを出すことを確かめる(M43-15 §4.1)。
func TestComboLane_SharedCases(t *testing.T) {
	for _, tc := range loadComboLaneCases(t) {
		t.Run(tc.Name, func(t *testing.T) {
			ids := map[string]int64{}
			idOf := func(code string) int64 {
				if id, ok := ids[code]; ok {
					return id
				}
				ids[code] = int64(len(ids) + 1)
				return ids[code]
			}
			steps := make([]model.ComboStep, len(tc.Steps))
			for i, code := range tc.Steps {
				steps[i].StepOrder = i + 1
				if code != nil {
					id := idOf(*code)
					steps[i].MoveID = &id
					steps[i].MoveCode = code
				}
			}
			if got := comboLane(steps, idOf(tc.Starter)); got != tc.Lane {
				t.Errorf("comboLane = %q, want %q", got, tc.Lane)
			}
		})
	}
}

func step(order int, id int64, code string) model.ComboStep {
	return model.ComboStep{StepOrder: order, MoveID: &id, MoveCode: &code}
}

// m4315Tree は、始動技ノードに付いたコンボ id をレーンで引ける形にする(相手技 ・始動技が 1 つずつの木で使う)。
func m4315Tree(tree *Tree) map[string][]int64 {
	out := map[string][]int64{}
	for _, om := range tree.Nodes {
		for _, st := range om.Starters {
			key := st.Lane
			for _, c := range st.Combos {
				out[key] = append(out[key], c.ComboID)
			}
			if _, ok := out[key]; !ok {
				out[key] = nil
			}
		}
	}
	return out
}

func containsID(ids []int64, id int64) bool {
	for _, x := range ids {
		if x == id {
			return true
		}
	}
	return false
}

// TestScan_CombosMatchStarterLane は、同じ始動技が ground と dash の両方のノードを持つとき、
// コンボがレシピの先頭の形と同じレーンの下にだけ付くことを確かめる(M43-15 §4.1)。
func TestScan_CombosMatchStarterLane(t *testing.T) {
	const starter, dashFwd, dashBack, otherMove = 100, 900, 901, 902
	combos := fakeCombos{byStarter: map[int64][]*model.Combo{
		starter: {
			{ID: 600, StarterMoveID: ip64(starter), Steps: []model.ComboStep{step(1, starter, "slp"), step(2, otherMove, "hadoken")}},
			{ID: 601, StarterMoveID: ip64(starter), Steps: []model.ComboStep{step(1, dashFwd, model.MoveCodeDashForward), step(2, starter, "slp")}},
			{ID: 602, StarterMoveID: ip64(starter)}, // ステップが無い＝ground
			{ID: 603, StarterMoveID: ip64(starter), Steps: []model.ComboStep{step(1, dashBack, "dash_back"), step(2, starter, "slp")}},
		},
	}}
	// adv=14、dash_forward.total=10 → slack=4。startup=4 で ground ・dash の両方が成立する。
	repo := &fakeRepo{
		moves: map[int64][]punish.ScanMove{
			self: {{ID: starter, Code: "slp", Category: "normal", Startup: ip(4), Damage: ip(30)}},
			oppC: {{ID: 40, Code: "hp", Category: "normal", Damage: ip(60), OnBlock: ip(-14)}},
		},
		totals: map[int64]punish.MovementTotals{self: {DashForward: ip(10)}},
		pruned: map[int64]map[int64]bool{}, verdicts: map[int64][]punish.StarterVerdict{}, adopted: map[int64][]punish.ComboPunishKey{},
	}
	tree, err := New(repo, combos, func() int64 { return 1 }).Scan(context.Background(), ScanParams{self, oppC, model.PunishGuardTypeBlock})
	if err != nil {
		t.Fatal(err)
	}
	if laneCount(tree, starter, model.PunishLaneGround) != 1 || laneCount(tree, starter, model.PunishLaneDash) != 1 {
		t.Fatalf("前提: 始動技が ground と dash の両方に出ていない: %+v", tree.Nodes)
	}
	byLane := m4315Tree(tree)
	for _, id := range []int64{600, 602, 603} {
		if !containsID(byLane[model.PunishLaneGround], id) {
			t.Errorf("combo %d が ground の下に無い: %v", id, byLane)
		}
		if containsID(byLane[model.PunishLaneDash], id) {
			t.Errorf("combo %d が dash の下にも出ている: %v", id, byLane)
		}
	}
	if !containsID(byLane[model.PunishLaneDash], 601) {
		t.Errorf("[dash_forward, 始動技] が dash の下に無い: %v", byLane)
	}
	if containsID(byLane[model.PunishLaneGround], 601) {
		t.Errorf("[dash_forward, 始動技] が ground の下にも出ている: %v", byLane)
	}
}

// TestScan_CombosMatchJumpLane は、jump のノードの下に [前ジャンプ ／ 垂直ジャンプ, 始動技] が付くことを確かめる
// (M43-15 §4.1)。★移動を持たず始動技から始まるレシピ(空中技の飛び込みコンボ)も jump に付く
// (開発者の決定＝レビュー 高-2・laneMatches)。[前ステップ, 始動技] は付かない。
func TestScan_CombosMatchJumpLane(t *testing.T) {
	const starter, jumpFwd, jumpNeutral = 203, 910, 911
	combos := fakeCombos{byStarter: map[int64][]*model.Combo{
		starter: {
			{ID: 610, StarterMoveID: ip64(starter), Steps: []model.ComboStep{step(1, jumpNeutral, model.MoveCodeJumpNeutral), step(2, starter, "neutral_jumping_heavy_kick")}},
			{ID: 611, StarterMoveID: ip64(starter), Steps: []model.ComboStep{step(1, jumpFwd, model.MoveCodeJumpForward), step(2, starter, "neutral_jumping_heavy_kick")}},
			{ID: 612, StarterMoveID: ip64(starter), Steps: []model.ComboStep{step(1, starter, "neutral_jumping_heavy_kick")}},
			{ID: 613, StarterMoveID: ip64(starter), Steps: []model.ComboStep{step(1, 912, model.MoveCodeDashForward), step(2, starter, "neutral_jumping_heavy_kick")}},
		},
	}}
	repo := &fakeRepo{
		moves: map[int64][]punish.ScanMove{
			self: {{ID: starter, Code: "neutral_jumping_heavy_kick", Category: "normal", Startup: ip(10), Damage: ip(80), IsAerial: true}},
			oppC: {{ID: 50, Code: "hp", Category: "normal", Damage: ip(60), Recovery: ip(39)}},
		},
		totals: map[int64]punish.MovementTotals{self: {JumpForward: ip(43)}},
		pruned: map[int64]map[int64]bool{}, verdicts: map[int64][]punish.StarterVerdict{}, adopted: map[int64][]punish.ComboPunishKey{},
	}
	tree, err := New(repo, combos, func() int64 { return 1 }).Scan(context.Background(), ScanParams{self, oppC, model.PunishGuardTypeJustParry})
	if err != nil {
		t.Fatal(err)
	}
	byLane := m4315Tree(tree)
	if _, ok := byLane[model.PunishLaneJump]; !ok {
		t.Fatalf("前提: jump のノードが無い: %+v", tree.Nodes)
	}
	for _, id := range []int64{610, 611, 612} {
		if !containsID(byLane[model.PunishLaneJump], id) {
			t.Errorf("combo %d が jump の下に無い: %v", id, byLane)
		}
	}
	if containsID(byLane[model.PunishLaneJump], 613) {
		t.Errorf("[前ステップ, 始動技] が jump の下に出ている: %v", byLane)
	}
}

// TestScan_OtherTabPunishCounterHiddenUnlessAdopted は、もう一方のタブの PC 版の行が、
// この相手技に未採用なら出ず、採用済みなら出ることを両タブで確かめる(M43-15 §4.3)。
func TestScan_OtherTabPunishCounterHiddenUnlessAdopted(t *testing.T) {
	const starter, oppMove, otherOppMove = 100, 40, 41
	hit := func(s string) *string { return &s }
	mk := func(guardType string, onBlock, recovery *int) map[string][]int64 {
		combos := fakeCombos{byStarter: map[int64][]*model.Combo{
			starter: {
				{ID: 620, StarterMoveID: ip64(starter), HitType: hit(model.HitTypeJustParryPunishCounter)},
				{ID: 621, StarterMoveID: ip64(starter), HitType: hit(model.HitTypeDriveImpactJustParryPunishCounter)},
				{ID: 622, StarterMoveID: ip64(starter), HitType: hit(model.HitTypePunishCounter)},
				{ID: 623, StarterMoveID: ip64(starter), HitType: hit(model.HitTypeDriveImpactPunishCounter)},
				{ID: 624, StarterMoveID: ip64(starter), HitType: hit(model.HitTypeNormal)},
				{ID: 625, StarterMoveID: ip64(starter)}, // hit_type 未設定
				{ID: 626, StarterMoveID: ip64(starter), HitType: hit(model.HitTypeJustParryPunishCounter)},
				{ID: 627, StarterMoveID: ip64(starter), HitType: hit(model.HitTypePunishCounter)},
			},
		}}
		repo := &fakeRepo{
			moves: map[int64][]punish.ScanMove{
				self: {{ID: starter, Code: "slp", Category: "normal", Startup: ip(4), Damage: ip(30)}},
				oppC: {{ID: oppMove, Code: "hp", Category: "normal", Damage: ip(60), OnBlock: onBlock, Recovery: recovery}},
			},
			totals: map[int64]punish.MovementTotals{self: {}},
			pruned: map[int64]map[int64]bool{}, verdicts: map[int64][]punish.StarterVerdict{},
			// 621 ・623 はこの相手技に採用済み ／ 626 ・627 は別の相手技にだけ採用済み。
			adopted: map[int64][]punish.ComboPunishKey{self: {
				{ComboID: 621, OpponentMoveID: oppMove},
				{ComboID: 623, OpponentMoveID: oppMove},
				{ComboID: 626, OpponentMoveID: otherOppMove},
				{ComboID: 627, OpponentMoveID: otherOppMove},
			}},
		}
		tree, err := New(repo, combos, func() int64 { return 1 }).Scan(context.Background(), ScanParams{self, oppC, guardType})
		if err != nil {
			t.Fatal(err)
		}
		return m4315Tree(tree)
	}

	block := mk(model.PunishGuardTypeBlock, ip(-10), nil)[model.PunishLaneGround]
	for _, id := range []int64{621, 622, 623, 624, 625, 627} {
		if !containsID(block, id) {
			t.Errorf("ガードのタブ: combo %d が出ていない: %v", id, block)
		}
	}
	for _, id := range []int64{620, 626} {
		if containsID(block, id) {
			t.Errorf("ガードのタブ: 未採用のジャストパリィの PC 版 %d が出ている: %v", id, block)
		}
	}

	jp := mk(model.PunishGuardTypeJustParry, nil, ip(10))[model.PunishLaneGround]
	for _, id := range []int64{620, 621, 623, 624, 625, 626} {
		if !containsID(jp, id) {
			t.Errorf("ジャストパリィのタブ: combo %d が出ていない: %v", id, jp)
		}
	}
	for _, id := range []int64{622, 627} {
		if containsID(jp, id) {
			t.Errorf("ジャストパリィのタブ: 未採用のガードの PC 版 %d が出ている: %v", id, jp)
		}
	}
}
