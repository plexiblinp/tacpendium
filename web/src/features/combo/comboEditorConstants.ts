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

// ★★M56-01: タブとパネルの id の元(範囲の接頭辞を付ける前の形)。
//   ★書き出す id は `useScopedDomId`(`@/lib/dom-id-scope`)を通す——専用画面では範囲が無く、
//     この形がそのまま出る(今の id のまま＝指示書 §9.4-1 (a))。
/** タブのパネルの id の元。 */
export const comboEditorPanelIdBase = (tab: string) => `combo-editor-panel-${tab}`;
/** タブの見出しの id の元。 */
export const comboEditorTabIdBase = (tab: string) => `combo-editor-tab-${tab}`;
