// M43-13: 確定反撃サーチの成立ツリーから新規登録するときの「固定の手」(レシピの先頭に置いてロックする手)。
// ★ground＝[始動技] ／ dash＝[前ステップ, 始動技] ／ jump＝[ジャンプ, 始動技]。
// ★ジャンプは始動技が垂直ジャンプの攻撃(code が neutral_jumping_ で始まる)なら垂直ジャンプ、
//   それ以外は前ジャンプ(開発者の決定＝指示書 §9.4-2 (a))。
// ★ツリーは combos.starter_move_id で始動技を引き、M43-15 からレシピの先頭の形でレーンも照合する
//   (BE punishfinder の comboLane。規則は本ファイルの recipeLeadLane と同じ。★ただし BE の jump のノードは
//   移動を持たないレシピも受ける＝空中技の飛び込みコンボ。BE の laneMatches)。
//   ⇒ 保存する始動技は固定の手の始動技にする(先頭の移動を始動技にしない)。

import {
  MOVE_CODE_DASH_FORWARD,
  MOVE_CODE_JUMP_FORWARD,
  MOVE_CODE_JUMP_NEUTRAL,
} from "@/constants/move-code";
import {
  PUNISH_LANE_DASH,
  PUNISH_LANE_GROUND,
  PUNISH_LANE_JUMP,
  type PunishLane,
} from "@/constants/punish";
import type { Move } from "@/features/moves/types";

import type { Step } from "./types";

/** 垂直ジャンプの攻撃の code の接頭辞(seed の命名。例 `neutral_jumping_heavy_kick`)。 */
const NEUTRAL_JUMP_ATTACK_CODE_PREFIX = "neutral_jumping_";

/**
 * 始動技の前に置く移動の code と、そのレーン。★「保存済みの始動技を保つ」判定(`anchoredStarterMoveId`)も
 * この 3 つだけを移動として扱う(後ろステップ・後ろジャンプは確定反撃のレーンに無い)。
 * ★M43-15: BE の成立ツリーの照合(punishfinder の leadMovementLanes)が同じ対応を持つ。
 *   同じ入力で同じ答えになることを、両側のテストが同じ表(internal/service/punishfinder/testdata/
 *   combo_lane_cases.json)を読んで確かめる。
 */
const LEAD_MOVEMENT_LANES: ReadonlyMap<string, PunishLane> = new Map<string, PunishLane>([
  [MOVE_CODE_DASH_FORWARD, PUNISH_LANE_DASH],
  [MOVE_CODE_JUMP_FORWARD, PUNISH_LANE_JUMP],
  [MOVE_CODE_JUMP_NEUTRAL, PUNISH_LANE_JUMP],
]);

/** 遷移の state で渡す形(確定反撃サーチの結果ツリーの「このコンボを新規登録する」が作る＝`PunishStarterRow` が渡し `usePunishTreeActions` の `goNewCombo` が載せる)。 */
export interface PunishLockedLeadState {
  lane: string;
  starterMoveId: number;
  starterCode: string;
}

/** 解決済みの固定の手。`steps` の長さが固定する手の数。 */
export interface LockedLead {
  steps: Step[];
  starterMoveId: number;
}

/** 遷移の state を検査して読む。形が違えば null(＝固定しない。今までどおり)。 */
export function parsePunishLockedLead(value: unknown): PunishLockedLeadState | null {
  if (value == null || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const lane = v.lane;
  const starterMoveId = v.starterMoveId;
  const starterCode = v.starterCode;
  if (
    lane !== PUNISH_LANE_GROUND &&
    lane !== PUNISH_LANE_DASH &&
    lane !== PUNISH_LANE_JUMP
  ) {
    return null;
  }
  if (typeof starterMoveId !== "number" || !Number.isInteger(starterMoveId) || starterMoveId <= 0) {
    return null;
  }
  if (typeof starterCode !== "string" || starterCode === "") return null;
  return { lane, starterMoveId, starterCode };
}

/** レーンに応じて始動技の前へ置く移動の code。ground は null(前に置かない)。 */
export function leadMoveCodeForLane(lane: string, starterCode: string): string | null {
  if (lane === PUNISH_LANE_DASH) return MOVE_CODE_DASH_FORWARD;
  if (lane === PUNISH_LANE_JUMP) {
    return starterCode.startsWith(NEUTRAL_JUMP_ATTACK_CODE_PREFIX)
      ? MOVE_CODE_JUMP_NEUTRAL
      : MOVE_CODE_JUMP_FORWARD;
  }
  return null;
}

/**
 * キャラの技の一覧から固定の手を組み立てる。
 * ★始動技・移動の行が一覧に無ければ null(＝固定しない)。全 32 キャラに行が在ることは
 *   M43-13 の着手前に実査した(移動の行は migrations/000004・000015)。
 */
export function resolveLockedLead(
  lead: PunishLockedLeadState,
  moves: readonly Move[],
): LockedLead | null {
  const starter = moves.find((m) => m.id === lead.starterMoveId);
  if (starter == null) return null;
  const leadCode = leadMoveCodeForLane(lead.lane, lead.starterCode);
  const ids: { id: number; code: string }[] = [];
  if (leadCode != null) {
    const movement = moves.find((m) => m.code === leadCode);
    if (movement == null) return null;
    ids.push({ id: movement.id, code: movement.code });
  }
  ids.push({ id: starter.id, code: starter.code });
  return {
    steps: ids.map((m, i) => ({ stepOrder: i + 1, moveId: m.id, moveCode: m.code })),
    starterMoveId: starter.id,
  };
}

/**
 * 並びが固定の手を守っているか(先頭の N 手の技が固定の手と同じか)。
 * ★修飾(modifiers)は見ない＝付け外しできる(開発者の決定＝指示書 §9.4-1 (a))。
 */
export function respectsLockedLead(steps: readonly Step[], lead: LockedLead): boolean {
  if (steps.length < lead.steps.length) return false;
  return lead.steps.every((s, i) => steps[i].moveId === s.moveId);
}

/**
 * 保存する始動技。既定はレシピの最初の技(今までどおり)。
 * ★1 手目が移動(前ステップ ・前ジャンプ ・垂直ジャンプ)で 2 手目が `anchorMoveId` なら、
 *   `anchorMoveId` を始動技にする。新規の固定では固定の手の始動技、編集では保存済みの始動技を渡す
 *   (開発者の決定＝後で編集しても、確定反撃サーチから登録した始動技を保つ)。
 * ★既存のコンボは始動技＝最初の技なので、この分岐に入っても結果は変わらない。
 */
export function anchoredStarterMoveId(
  steps: readonly Step[],
  moves: readonly Move[] | undefined,
  anchorMoveId: number | null | undefined,
): number | null {
  const first = steps.find((s) => s.moveId != null)?.moveId ?? null;
  if (isAnchoredRecipe(steps, moves, anchorMoveId)) return anchorMoveId ?? null;
  return first;
}

/**
 * 並びが [移動, `anchorMoveId`, …] の形か。★保存後の VAL-C03(始動技 ≠ 1 手目)の警告を
 * 表示から落とす判定にも使う(この形では始動技と 1 手目がずれるのが正しい)。
 */
export function isAnchoredRecipe(
  steps: readonly Step[],
  moves: readonly Move[] | undefined,
  anchorMoveId: number | null | undefined,
): boolean {
  return recipeLeadLane(steps, moves, anchorMoveId) !== PUNISH_LANE_GROUND;
}

/**
 * レシピが始動技 `anchorMoveId` をどのレーンで出すか(M43-15。CHANGE-274 a の表)。
 * [前ステップ, 始動技, …] なら dash ／ [前ジャンプ ・垂直ジャンプ, 始動技, …] なら jump ／ それ以外は ground。
 * ★レシピに無い移動を推測で足さない(始動技から始まるレシピは ground)。
 */
export function recipeLeadLane(
  steps: readonly Step[],
  moves: readonly Move[] | undefined,
  anchorMoveId: number | null | undefined,
): PunishLane {
  if (anchorMoveId == null || moves == null || steps.length < 2) return PUNISH_LANE_GROUND;
  const [first, second] = steps;
  if (first.moveId == null || second.moveId !== anchorMoveId) return PUNISH_LANE_GROUND;
  const movement = moves.find((m) => m.id === first.moveId);
  return (movement && LEAD_MOVEMENT_LANES.get(movement.code)) ?? PUNISH_LANE_GROUND;
}
