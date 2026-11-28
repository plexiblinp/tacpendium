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

/** 重ねたときの有利。値の無い側は null。 */
export interface MeatyAdvantage {
  block: number | null;
  hit: number | null;
}

/**
 * 重ねるモードの行の、重ねたときの有利を返す。出さない行は null。
 *
 * null になるのは: 重ねるモードでない ／ 当てる技の step が無い ／ 技が一覧に無い ／
 * 当てる技が投げ ／ on_block と on_hit の両方が無い。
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
