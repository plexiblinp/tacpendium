import type { FocusEvent } from "react";

import type { SafeJumpKind } from "./safeJump";
import type { SetplaySuggestion } from "./types";

// parseIntInRange は数値の欄の文字列を整数にする。[min, max] の整数だけを採り、
// 空欄・小数・負・数字以外・範囲外は null(M47-04 追補・追補②)。
export function parseIntInRange(text: string, min: number, max = Number.MAX_SAFE_INTEGER): number | null {
  const v = text.trim();
  if (!/^\d+$/.test(v)) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
}

// selectAllOnFocus は数値の欄をクリックしたときに中の数を全選択する。そのまま打てば
// 置き換わる(M47-04 追補・追補②)。
export function selectAllOnFocus(e: FocusEvent<HTMLInputElement>) {
  e.currentTarget.select();
}

// suggestionKey は不採用の識別・React key 用の安定キー(レシピの moveId 列 + N)。
// M47-04: 繋ぎだけの行は N が 0 で、同じ残り F の「繋ぎだけ」と「安全飛び」の検索が同じレシピを返す。
// 安全飛びの種類をキーに含め、行の state(採用パネル・既定名)が 2 つの検索の間で引き継がれないようにする。
export function suggestionKey(s: SetplaySuggestion, safeJumpKind: SafeJumpKind | null): string {
  return (
    (safeJumpKind ? `${safeJumpKind}:` : "") + s.steps.map((st) => st.moveId).join("-") + "#" + s.n
  );
}
