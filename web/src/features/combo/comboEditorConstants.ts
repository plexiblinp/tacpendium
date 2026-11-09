// コンボの登録 ・編集の画面の定数(入口の ComboEditor.tsx が同じ名前で再 export する)。
/**
 * ★★M24-13(CHANGE-139): レシピのステップが 0 本のとき、保存できない理由として出す文面。
 *
 * ★仮登録でも本登録でも同じ文面である(トグルで分岐しない)。
 * ★「1 つ以上」であって「技を選べ」ではない——技が未指定のステップ 1 本でも保存できる
 *   (VAL-D02 の「うろ覚え」は変えていない)。文面がそれ以上を要求しないようにしている。
 */
// ★M51-02a: 文面は locale へ移した。ここはキーを持つ(画面が t で引く)。
export const SAVE_BLOCKED_EMPTY_RECIPE_KEY = "comboEditor.saveBlockedEmptyRecipe";

/** 保存ボタンの aria-describedby が指す、理由テキストの id。 */
export const SAVE_BLOCKED_REASON_ID = "combo-editor-save-blocked-reason";
