package punishfinder

import "github.com/plexiblinp/tacpendium/internal/model"

// leadMovementLanes は、レシピの先頭に置かれて始動技をレーン付きにする移動 system 技と、そのレーン
// (CHANGE-274 a の表)。後ろステップ ・後ろジャンプは含めない(前へ詰める移動だけがレーンを作る)。
//
// ★M43-15: 画面の同じ規則は web/src/features/combo/lockedLead.ts の LEAD_MOVEMENT_CODES ・
// recipeLeadLane が持つ。同じ入力で同じ答えになることを testdata/combo_lane_cases.json を
// 両側のテストが読んで確かめる(片方だけ直すと赤になる)。
var leadMovementLanes = map[string]string{
	model.MoveCodeDashForward: model.PunishLaneDash,
	model.MoveCodeJumpForward: model.PunishLaneJump,
	model.MoveCodeJumpNeutral: model.PunishLaneJump,
}

// comboLane は、コンボのレシピが始動技 starterMoveID をどのレーンで出すかを返す(M43-15)。
// レシピが [移動, 始動技, …] の形なら移動のレーン(dash ／ jump)、それ以外は ground。
//
// ★どのノードの下に付けるかは laneMatches が決める(jump のノードは ground のレシピも受ける)。
// ★レシピに無い移動を推測で足さない。⇒ ダッシュが前提でもレシピが始動技から始まるコンボ
// (M43-13 より前に作られたもの等)は ground である。ステップが無いコンボも ground。
func comboLane(steps []model.ComboStep, starterMoveID int64) string {
	if len(steps) < 2 || steps[0].MoveCode == nil || steps[1].MoveID == nil || *steps[1].MoveID != starterMoveID {
		return model.PunishLaneGround
	}
	if lane, ok := leadMovementLanes[*steps[0].MoveCode]; ok {
		return lane
	}
	return model.PunishLaneGround
}

// laneMatches は、レシピのレーン comboLane のコンボを、レーン nodeLane の始動技ノードの下に付けるかを返す(M43-15)。
// 原則は一致だけ。★例外＝jump のノードは、移動を持たないレシピ(comboLane=ground)も受ける。
//
// ★jump のノードを持つ始動技は空中の強攻撃だけであり(buildStarters の jump の条件)、走査はこの技に
// ground ・dash のノードを作らない。空中技はジャンプしないと出せないため、[ジャンプ強K, …] の
// 飛び込みコンボの行き先は jump に 1 つで決まる(推測で移動を足すのではない)。受けないと、エディタで
// 普通に登録した飛び込みコンボがツリーのどこにも出なくなる(開発者の決定＝M43-15 レビュー 高-2)。
// ★comboLane(規則そのもの)は画面の recipeLeadLane と同じままであり、受け方だけをここで決める。
func laneMatches(comboLane, nodeLane string) bool {
	if comboLane == nodeLane {
		return true
	}
	return nodeLane == model.PunishLaneJump && comboLane == model.PunishLaneGround
}

// otherTabPunishHitTypes は、もう一方のタブの区分(PC 版の hit_type)の集合を返す(M43-15)。
// guardType は呼び出し元で許容値を確かめ済みであること。
func otherTabPunishHitTypes(guardType string) map[string]bool {
	out := make(map[string]bool)
	for _, ht := range model.AdoptablePunishHitTypes() {
		out[ht] = true
	}
	for _, ht := range model.PunishHitTypesForGuardType(guardType) {
		delete(out, ht)
	}
	return out
}
