// コンボ詳細のレシピを「番号 ／ 技名 ／ 修飾の印 ／ 補足」の列に分ける(M58-01 §4.5)。
//
// ★★サーバのレシピ文字列(recipe_cache 由来・プリセットの表記)は、1 手を
//   `技 {修飾}… (補足)` の形で組む(internal/service/notation/resolver.go の applyFlags)。
//   ⇒ 修飾は splitStepParts(recipeDisplay.ts)が抜く。**補足は文字列だけでは技名の括弧と
//     区別できない**(技名に括弧を含むものがある)ため、詳細の取得結果の steps[i].modifiers.notes を
//     突き合わせて、**末尾が ` (補足)` と一致したときだけ**技名から外す。
// ★★API は変えていない(指示書 §1.3)。⇒ 揃わないとき(手数が合わない等)は null を返し、
//   呼び手は今の RecipeText の表示へ落とす。
// ★RecipeText(10 面が共有)は変えない。本関数を使うのは詳細だけである。

import type { ComboStep } from "./types";
import { splitRecipeSteps, splitStepParts } from "./recipeDisplay";

export interface DetailStepColumns {
  /** 修飾のサーバの語(`目押し` 等。波括弧なし)。表示は flagLabelKey で引く。 */
  flags: string[];
  /** 技名(プリセットの表記)。非技ステップはその語。 */
  move: string;
  /** 補足。無ければ null。 */
  note: string | null;
}

const collapse = (s: string) => s.replace(/\s+/g, " ").trim();

function orderedSteps(steps: readonly ComboStep[]): ComboStep[] {
  return [...steps].sort((a, b) => a.stepOrder - b.stepOrder);
}

/**
 * レシピ文字列を列に分ける。★手数が steps と合わないとき・steps が無いときは null。
 */
export function toDetailStepColumns(
  recipe: string | null | undefined,
  steps: readonly ComboStep[] | undefined,
): DetailStepColumns[] | null {
  const parts = splitRecipeSteps(recipe);
  if (!steps || parts.length === 0 || parts.length !== steps.length) return null;
  const sorted = orderedSteps(steps);
  return parts.map((part, i) => {
    const { flags, rest } = splitStepParts(part);
    const rawNote = sorted[i].modifiers?.notes;
    const note = rawNote ? collapse(rawNote) : "";
    // ★splitStepParts は空白を 1 つに畳んでいる。⇒ 補足も同じく畳んでから比べる。
    const suffix = ` (${note})`;
    if (note !== "" && rest.endsWith(suffix)) {
      return { flags, move: rest.slice(0, -suffix.length).trim(), note };
    }
    return { flags, move: rest, note: null };
  });
}

/**
 * 帯に出す始動技の名前(M58-01 §4.1＝表記はレシピと同じ規則)。
 *
 * ★★始動技はレシピの 1 手目とは限らない——M43-13 から `[移動, 始動技, …]` の形なら 2 手目である
 *   (lockedLead.ts)。⇒ starterMoveId と同じ moveId を持つ手を探し、その手の技名を返す。
 * ★取れないとき(レシピの取得前・手数の不一致)は null。呼び手は starterMoveNameJa ?? starterMoveCode へ落とす。
 */
export function starterMoveLabel(
  columns: DetailStepColumns[] | null,
  steps: readonly ComboStep[] | undefined,
  starterMoveId: number | undefined,
): string | null {
  if (!columns || !steps || starterMoveId == null) return null;
  const index = orderedSteps(steps).findIndex((s) => s.moveId === starterMoveId);
  if (index < 0) return null;
  const move = columns[index]?.move;
  return move ? move : null;
}
