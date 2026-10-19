// M43-11: 技の一覧(レシピのステップ)の並べ替え・技変更(行の置き換え)の純粋関数。
// ★コンボ(RecipeBuilder)とセットプレイ(SetupRecipeEditor)の両方が通す。
//   ↑↓ のボタンとドラッグは同じ moveItem を通る(結果が食い違わないため)。
// ★stepOrder / _order の振り直しは呼び出し側の reorder が行う(型が両者で違うため)。

/**
 * `from` の要素を取り出して `to` の位置へ入れる(間の要素は 1 つずつずれる)。
 * ↑ は `moveItem(items, i, i - 1)`、↓ は `moveItem(items, i, i + 1)` と同じになる。
 * 範囲外・同じ位置なら元と同じ並びの複製を返す。
 */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length
  ) {
    return next;
  }
  const [picked] = next.splice(from, 1);
  next.splice(to, 0, picked);
  return next;
}

/**
 * `index` の要素を `item` で置き換える。位置は変えない。範囲外なら元と同じ並びの複製を返す。
 * ★置き換える側は「新しく足した技」と同じ形で渡すこと。元の行の補足は持ち越さない
 *   (M43-11 §9.4-2 の開発者決定＝(b) 消す。補足は技に付くもので、別の技へ持ち越すと誤る)。
 */
export function replaceItemAt<T>(items: readonly T[], index: number, item: T): T[] {
  const next = [...items];
  if (index < 0 || index >= items.length) return next;
  next[index] = item;
  return next;
}
