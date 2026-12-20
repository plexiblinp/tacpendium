import type { Move, MoveCategory } from "@/features/moves/types";

import type { SetplaySuggestion } from "./types";

// M54-02: 重ねたときの有利(tacpendium-setplay の lib/advantage.ts を本体へ取り込んだもの)。
//
// 重ねるモードの行で、当てる技(role=target)が起き上がりに N フレーム目で重なったときの
// ガード ・ヒットの有利。技の on_block ／ on_hit は「持続の 1 フレーム目で当たったとき」の値であり、
// N フレーム目で当たると持続の残りの分だけ相手の硬直が後ろへずれる ⇒ 値 ＋ (N − 1)。
// ★計算 ・API ・データは変えない(画面が技の一覧の値から組む)。
// ★多段技 ・当てた持続で有利が変わらない技 ・弾の距離は見ない(SP と同じ目安)。

/** 投げは重ねても有利の値を持たない(ガードされない)ため出さない。 */
export const NO_ADVANTAGE_CATEGORY: MoveCategory = "throw";

/** 特殊技のうちジャンプ攻撃として扱う code の接頭辞(M54-04 §9.4-2＝C・ヴァイパーの high_jumping_*)。 */
export const JUMP_ATTACK_UNIQUE_PREFIX = "high_jumping_";

/**
 * ジャンプ攻撃か(M54-04)。通常技の空中の技(category=normal ・isAerial)と、特殊技の high_jumping_*。
 * ★BE の isJumpAttack(internal/service/setplay)と同じ規則。target_combo は含めない。
 */
export function isJumpAttackMove(move: Pick<Move, "category" | "isAerial" | "code">): boolean {
  if (move.category === "normal") return move.isAerial;
  if (move.category === "unique") return move.code.startsWith(JUMP_ATTACK_UNIQUE_PREFIX);
  return false;
}

/**
 * 重ねたときの有利。値の無い側は null。
 * jumpAttack が true の行は数字を出さず「有利（ジャンプ攻撃）」と出す(M54-04＝ジャンプ攻撃は有利を取れる前提。値は空)。
 */
export interface MeatyAdvantage {
  block: number | null;
  hit: number | null;
  jumpAttack?: boolean;
}

/**
 * 重ねるモードの行の、重ねたときの有利を返す。出さない行は null。
 *
 * null になるのは: 重ねるモードでない ／ 当てる技の step が無い ／ 技が一覧に無い ／
 * 当てる技が投げ ／ on_block と on_hit の両方が無い(ジャンプ攻撃を除く)。
 * 当てる技がジャンプ攻撃なら、値を見ずに { jumpAttack: true } を返す(M54-04)。
 */
export function meatyAdvantage(
  suggestion: SetplaySuggestion,
  moveById: (moveId: number) => Move | undefined,
): MeatyAdvantage | null {
  if (suggestion.mode !== "meaty") return null;
  const target = suggestion.steps.find((st) => st.role === "target");
  if (target == null) return null;
  const move = moveById(target.moveId);
  if (move == null || move.category === NO_ADVANTAGE_CATEGORY) return null;
  if (isJumpAttackMove(move)) return { block: null, hit: null, jumpAttack: true };
  const onBlock = move.onBlock ?? null;
  const onHit = move.onHit ?? null;
  if (onBlock == null && onHit == null) return null;
  const shift = suggestion.n - 1;
  return {
    block: onBlock != null ? onBlock + shift : null,
    hit: onHit != null ? onHit + shift : null,
  };
}

/** 有利の値の表記(0 は ±0、正は +v、負は v)。 */
export function formatAdvantage(v: number): string {
  if (v === 0) return "±0";
  return v > 0 ? `+${v}` : String(v);
}
