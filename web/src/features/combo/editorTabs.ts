import type { ValidationIssue } from "./types";

// M24-04(SM-148): コンボ登録/編集の入力面をタブに分ける。
// ★M44-03(CHANGE-240・2026-09-23 開発者選択): 2 タブ(基本情報 / レシピ)から 5 タブへ割った。
//   並び＝基本情報 → キャラ固有状態 → レシピ → 起き攻め → リンク・メディア。
//   マイコンボ関連・タグ・メモは基本情報タブへ置く(旧「その他情報」の節は解体した)。
//
// ★★落とせない条件——保存に失敗したとき、エラーが「今見ていないタブ」に在ることが
//   分かること(M24-04 指示書 §4.2.1)。分からないと利用者は何が悪いか分からない。
//   ⇒ タブの見出しにエラー件数を出す。ここはその振り分けの正典である。
//
// ★エラーのリスト本体(ValidationDisplay)はタブの外・保存ボタンの直上に据え置く。
//   位置は M12-02 の統一のままで、SM-067(自動スクロール方式)は採らない
//   (2026-08-27 開発者裁定＝変えない)。

export type ComboEditorTab =
  | "basic"
  | "customStates"
  | "recipe"
  | "oki"
  | "links";

export const COMBO_EDITOR_TABS: readonly ComboEditorTab[] = [
  "basic",
  "customStates",
  "recipe",
  "oki",
  "links",
];

// ★M51-02a: 表示名は i18n を通す(画面は t(COMBO_EDITOR_TAB_LABEL_KEYS[tab]))。
//   ★以下は失効した記述:「表示名は i18n を通さない——エディタの節の名前もハードコードであり、
//     タブだけ寄せると 1 画面の中で方式が割れる(M44-03)」。M51-02a でエディタ全体が i18n を通る。
export const COMBO_EDITOR_TAB_LABEL_KEYS: Record<ComboEditorTab, string> = {
  basic: "comboEditor.tab.basic",
  customStates: "comboEditor.tab.customStates",
  recipe: "comboEditor.tab.recipe",
  oki: "comboEditor.tab.oki",
  links: "comboEditor.tab.links",
};

/**
 * URL の `?tab=` の値をタブへ読む(M58-01 §4.4。コンボ詳細の「直す」が使う口)。
 * ★知らない値 ・空は null(＝タブを指さずに開く＝今の振る舞いのまま)。
 */
export function parseComboEditorTab(value: string | null | undefined): ComboEditorTab | null {
  if (!value) return null;
  return (COMBO_EDITOR_TABS as readonly string[]).includes(value) ? (value as ComboEditorTab) : null;
}

/**
 * 専用の編集画面を、指したタブで開く URL(M58-01 §4.4)。
 * ★タブを指さないとき(上の「編集」)は今の `/combos/:id/edit` のまま。
 */
export function comboEditTabHref(comboId: number, tab: ComboEditorTab): string {
  return `/combos/${comboId}/edit?tab=${tab}`;
}

// レシピ側で直すフィールド。
// ★starterMoveId はレシピ側である——始動技は入力欄ではなくレシピから自動で決まり
//   (既定は最初の技。★M43-13 から [移動, 始動技, …] の形なら 2 手目＝lockedLead.ts)、
//   直すにはレシピを触るしかない(基本情報では読み取り専用で表示しているだけ)。
// 値はバックエンドの Add(Error|Warning) の field と FE zod の path で共通(どちらも camelCase)。
const RECIPE_TAB_FIELDS: ReadonlySet<string> = new Set([
  "steps",
  "starterMoveId",
]);

// ★★ステップ配下は添字付きで来る。完全一致だけで判定すると取りこぼす。
//   - バックエンド: `steps[0].moveId`（`internal/service/validation/combo.go` の
//     VAL-C08 / VAL-C12 は `fmt.Sprintf("steps[%d].moveId", …)` で組む）
//   - フロント zod: `steps.0.moveId`（`i.path.map(String).join(".")`）
//   ★取りこぼすと「基本情報」タブへ誤って計上され、利用者を直す欄の無いタブへ誘導する。
//     これは指示書 §4.2.1 が落とせない条件とした「エラーがどのタブに在るか分かること」を
//     満たさないどころか、間違ったタブを指す。
//
// ★★M27-02a: 同梱セットプレイ(`setups[…]`)も同じ形で取りこぼしていた。
//   - バックエンド: `setups[1].steps` / `setups[1]`
//     (`internal/service/combo/service.go` が同梱 setups の issue を
//      `fmt.Sprintf("setups[%d].%s", …)`、field が空なら `setups[%d]` で組み直す)
//   ★直す欄は「レシピ」タブのセットプレイ登録の節に在る(D-593 の裁定どおり)。
//     取りこぼすと「基本情報」タブのバッジに計上され、直す欄の無いタブを指していた。
//   ★★「欄の無いタブを指す」形は起きない——同梱セットプレイの入力欄は
//     mode === "new" | "copy" でしか描かれず、編集モードでは `setupsToCreate` が
//     空のまま `buildCreatePayload`(comboEditorPayload.ts)が `setups: undefined` を送るため、
//     編集モードで `setups[*]` の ERROR が出る経路が無い(M27-02a の実測)。
//     ⇒ 前方一致を足すだけで足りる(指示書 §2.1.2-1 の分岐 1)。
//   ★FE zod は setups を検証しない。`setups.` を併記してあるのは steps と同じ理由で
//     あり、将来 zod 側が検証を持ったときに基点の書式差で再発させないためである。
const RECIPE_TAB_FIELD_PREFIXES = [
  "steps[",
  "steps.",
  "setups[",
  "setups.",
] as const;

// ★M44-03: 起き攻めタブで直すフィールド。
//   - バックエンド: `okiOptions`(VAL-C11。★warning のみで件数には数えられない)
//   - フロント zod: `okiOptions.0.attackType` のような添字付き ／ `okiVerified`
const OKI_TAB_FIELDS: ReadonlySet<string> = new Set([
  "okiOptions",
  "okiVerified",
]);
const OKI_TAB_FIELD_PREFIXES = ["okiOptions[", "okiOptions."] as const;

// ★M44-03: リンク・メディアタブで直すフィールド(FE zod の max(2000))。
const LINKS_TAB_FIELDS: ReadonlySet<string> = new Set([
  "link",
  "videoPath",
  "imagePath",
]);

// ★M44-03: キャラ固有状態タブで直すフィールド。
//   ★2026-09-23 時点で FE にも BE にもこの field の issue を出す検査は無い。
//   将来足されたときに「基本情報」へ誤計上しないよう、形だけ先に置く。
const CUSTOM_STATES_TAB_FIELDS: ReadonlySet<string> = new Set([
  "customStates",
]);
const CUSTOM_STATES_TAB_FIELD_PREFIXES = [
  "customStates[",
  "customStates.",
] as const;

function matches(
  field: string,
  exact: ReadonlySet<string>,
  prefixes: readonly string[] = [],
): boolean {
  return exact.has(field) || prefixes.some((p) => field.startsWith(p));
}

/**
 * issue の field がどのタブで直せるかを返す。
 * ★どれとも言えないもの(field 無し＝コンボ全体の重複など)は null。
 *   その場合でもリスト本体には出るため、利用者から隠れることはない。
 * ★どれにも当たらない field は「基本情報」へ振る(characterId はタブの外の欄だが、
 *   M24-04 以来 basic に数えている。M44-03 でも変えない)。
 */
export function tabOfIssueField(
  field: string | null | undefined,
): ComboEditorTab | null {
  if (!field) return null;
  if (matches(field, RECIPE_TAB_FIELDS, RECIPE_TAB_FIELD_PREFIXES)) {
    return "recipe";
  }
  if (matches(field, OKI_TAB_FIELDS, OKI_TAB_FIELD_PREFIXES)) return "oki";
  if (matches(field, LINKS_TAB_FIELDS)) return "links";
  if (
    matches(field, CUSTOM_STATES_TAB_FIELDS, CUSTOM_STATES_TAB_FIELD_PREFIXES)
  ) {
    return "customStates";
  }
  return "basic";
}

/**
 * タブごとのエラー件数。
 * ★数えるのは severity=error だけである——警告は保存を止めないため、
 *   「保存できなかった原因がどこにあるか」を指す用途には混ぜない。
 */
export function countErrorsByTab(
  issues: readonly ValidationIssue[] | undefined,
): Record<ComboEditorTab, number> {
  const counts: Record<ComboEditorTab, number> = {
    basic: 0,
    customStates: 0,
    recipe: 0,
    oki: 0,
    links: 0,
  };
  for (const issue of issues ?? []) {
    if (issue.severity !== "error") continue;
    const tab = tabOfIssueField(issue.field);
    if (tab) counts[tab] += 1;
  }
  return counts;
}

/**
 * 表示中のタブの並び(visibleTabs)で、active の前後のタブを返す。端なら null。
 *
 * ★★M48-02(CHANGE-247 g・#19 の残課題): タブの下の「1 前 ／ 2 次 ／ 3 レシピ」の行き先。
 *   ★キャラ固有状態タブは状態を持つキャラにしか出ない。⇒ 固定の並び(COMBO_EDITOR_TABS)
 *     ではなく、**いま出ているタブの並び**で前後を決める(出ていないタブへは飛ばない)。
 */
export function adjacentTabs(
  visibleTabs: readonly ComboEditorTab[],
  active: ComboEditorTab,
): { prev: ComboEditorTab | null; next: ComboEditorTab | null } {
  const i = visibleTabs.indexOf(active);
  if (i < 0) return { prev: null, next: null };
  return {
    prev: i > 0 ? visibleTabs[i - 1] : null,
    next: i < visibleTabs.length - 1 ? visibleTabs[i + 1] : null,
  };
}
