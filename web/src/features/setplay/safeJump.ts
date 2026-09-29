// M47-04(A5・C): 安全飛びの値の読み出しと、採用時のレシピの組み立て。
//
// ★値の置き場は characters.custom_states の `safe_jump` キーである(CHANGE-245 c・マイグレ 000010)。
//   形: {"true": 真安全飛び, "f5": 5F 安全飛び, "f6": 6F 安全飛び}(「繋ぎの後に残すフレーム」)。
//   ★`states` の外のキーであり、features/combo/customStates.ts の parseCustomStateDefs は
//   これを読まない(知らないキーは無視する)。⇒ 既存の `states` の読み方は変えていない。
// ★安全飛びの計算は「繋ぎだけ」(mode=filler)を remain＝この値で呼ぶだけである
//   (A4 と同じ計算＝指示書 §4.2)。別の計算は持たない。
// ★キャラ固有の特殊技等による安全飛び(強化ジャンプ・ハイジャンプ等)は扱わない
//   (開発者の決定＝指示書 §9.4-3)。
import { MOVE_CODE_JUMP_FORWARD } from "@/constants/move-code";
import type { Move } from "@/features/moves/types";

// custom_states の中のキー。
export const SAFE_JUMP_KEY = "safe_jump";

// 安全飛びの種類。値は custom_states の safe_jump のキーと同じ。
export type SafeJumpKind = "f5" | "f6" | "true";

// 画面に並べる順(5F → 6F → 真)。
export const SAFE_JUMP_KINDS: readonly SafeJumpKind[] = ["f5", "f6", "true"];

export type SafeJumpValues = Partial<Record<SafeJumpKind, number>>;

/**
 * raw な custom_states 文字列から安全飛びの値を読む。
 *
 * ★0 以上の整数だけを値として採る。欠けた種類はキーごと無い(その種類のボタンは押せない)。
 * ★1 つも無い・JSON でない・`safe_jump` が無いときは null(防御。throw しない)。
 */
export function parseSafeJump(raw: string | null | undefined): SafeJumpValues | null {
  if (!raw) return null;
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!obj || typeof obj !== "object") return null;
  const sj = (obj as Record<string, unknown>)[SAFE_JUMP_KEY];
  if (!sj || typeof sj !== "object") return null;
  const out: SafeJumpValues = {};
  for (const kind of SAFE_JUMP_KINDS) {
    const v = (sj as Record<string, unknown>)[kind];
    if (typeof v === "number" && Number.isInteger(v) && v >= 0) out[kind] = v;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/**
 * 安全飛びの採用時に「ジャンプから出す技」として選べる候補を返す。
 *
 * 開発者の決定(指示書 §9.4-4・2026-09-27):
 *   (i) 通常技はジャンプ攻撃(垂直ジャンプ版を含む)＝ category='normal' かつ isAerial
 *   (ii) 特殊技はジャンプから出すものかの判別が難しいため category='unique' を全部
 *   (iii) その他の区分(必殺技・SA・投げ・ラッシュ版 等)は除く
 * 並びは通常技 → 特殊技。各群の中は API の並び(moves の取得順)のまま。
 * 「技を出さない(ジャンプだけ)」は候補ではなく、選択の側で null として扱う。
 */
export function listJumpAttackCandidates(moves: readonly Move[]): Move[] {
  const normals = moves.filter((m) => m.category === "normal" && m.isAerial);
  const uniques = moves.filter((m) => m.category === "unique");
  return [...normals, ...uniques];
}

/** 前ジャンプの技 ID を返す(無ければ null)。 */
export function findJumpForwardMoveId(moves: readonly Move[]): number | null {
  return moves.find((m) => m.code === MOVE_CODE_JUMP_FORWARD)?.id ?? null;
}

/**
 * 安全飛びの採用で保存するステップ列を組み立てる。
 *
 * 開発者の決定(指示書 §9.4・2026-09-27): 「繋ぎ ＞ 前ジャンプ ＞ 選んだ技」。
 * 技を出さない(chosenMoveId が null)ときは「繋ぎ ＞ 前ジャンプ」。
 */
export function buildSafeJumpSteps(
  fillerMoveIds: readonly number[],
  jumpForwardMoveId: number,
  chosenMoveId: number | null,
): { moveId: number }[] {
  const ids = [...fillerMoveIds, jumpForwardMoveId];
  if (chosenMoveId != null) ids.push(chosenMoveId);
  return ids.map((moveId) => ({ moveId }));
}
