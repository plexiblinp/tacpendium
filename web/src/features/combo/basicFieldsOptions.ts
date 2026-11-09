import {
  STARTER_MEATY_LABEL_KEYS,
  STARTER_MEATY_VALUES,
} from "@/constants/combo-list";
import {
  MYCOMBO_STATUS_LABEL_KEYS,
  MYCOMBO_STATUS_REMOVE_LABEL_KEY,
  MYCOMBO_STATUS_VALUES,
} from "@/constants/mycombo";
import type { Translate } from "@/lib/translate";

import { UNSPECIFIED_LABEL_KEY, type LabelOption } from "./labels";

// 基本情報の入力面(ComboEditorBasicFields とその節の部品)が共有する選択肢の表 ・キー ・型。

/**
 * ★★M37-01(2026-09-13 開発者裁定): 始動位置・運び量の入力方式。
 *
 * ★着手当初は 3 方式を並べて連動させていたが、**「入力方式を選んだ後、1 項目だけ
 *   入力させる」**形へ変えた。⇒ `D-730`「3 つで連動する」／ 指示書 §2.2-1
 *   「どれを動かしても他の 2 つが追随する」からの設計変更であり、CHANGE 起票が要る。
 *
 * ★★保存される値は方式に依らず**マス数 1 本**である(`D-731`)。⇒ 方式を切り替えても
 *   値は保たれ、単位が変わって見えるだけである。
 *
 * ★★見た目は「ピル」である(2026-09-13 開発者選択・案 B)。値のボタン群(青・角丸長方形)と
 *   役割を見分けさせるため、一回り小さい丸ピル ＋ 選択色 `primary`(濃い灰)にしてある。
 *   ⇒ 左に「入力方式」と言葉でも書く。
 *
 * ★★並びは 通常入力 → パーセンテージ → マス目(2026-09-13 開発者指定)。
 *   ★数字キーのショートカットは並び順から導出される(shortcutKeyForIndex)。
 *     ⇒ ラベル文字列へ数字を焼き込まないこと —— 並びを変えたときに番号がずれる。
 *     ★画面に出る番号は OptionButtonGroup が並び順から描く。
 */
// ★M51-02a: 語は locale(comboEditor.inputMode.*)へ移した。表はキーを持ち、画面が t で引く。
export const POSITION_INPUT_MODE_OPTIONS = [
  { value: "band", labelKey: "comboEditor.inputMode.band" },
  { value: "percent", labelKey: "comboEditor.inputMode.percent" },
  { value: "mass", labelKey: "comboEditor.inputMode.mass" },
] as const;

/** 運び量は区分を持たないため 2 択である(`D-731` の不変条件 2)。 */
export const CARRY_INPUT_MODE_OPTIONS = POSITION_INPUT_MODE_OPTIONS.filter(
  (o) => o.value !== "band",
);

export type PositionInputMode = (typeof POSITION_INPUT_MODE_OPTIONS)[number]["value"];

/**
 * 運び量が採れる方式。★"band" を含まない。
 *
 * ★★これも不変条件 2 の歯止めである —— 運び量の state をこの型で持たせておくと、
 *   区分を足そうとした時点で型検査が赤くなる。
 */
export type MassInputMode = Exclude<PositionInputMode, "band">;

// ★★M24-12(§4.12.3): `type=flag` の 2 択。
//   ★値は「見た目」であって保存値ではない——保存は `true` か `undefined` である
//     (§4.12.2)。**ここに `false` を持ち込まないこと。**
// ★★M27-02b(`P4M-024`): 基本情報の節が「始動時の状態」を表すことの注記。
//
// ★語は画面の既存語に合わせて「コンボ開始時」とする(逐語の「始動時」ではない)。
//   ⇒ 理由は呼び出し側のコメントに書いた。マジックストリングにしない(CLAUDE.md §4)。
// ★★M27-02b: 「調べた」を外すときの確認の文面(CLAUDE.md §4 マジックストリング)。
// ★M51-02a: 文面は locale へ移した。ここはキーだけを持つ。
export const OKI_VERIFIED_UNSET_TITLE_KEY = "comboEditor.okiField.unsetTitle";
export const OKI_VERIFIED_UNSET_DESCRIPTION_KEY = "comboEditor.okiField.unsetDescription";

export const BASIC_SECTION_START_STATE_NOTE_KEY = "comboEditor.startStateNote";

export const FLAG_YES = "yes";
export const FLAG_NO = "no";
// ★M51-02a: 語は locale(common.yes / common.no)。画面が t で引く。
export const FLAG_STATE_OPTIONS = [
  { value: FLAG_YES, labelKey: "common.yes" },
  { value: FLAG_NO, labelKey: "common.no" },
] as const;

// ★M37-07: 始動技の持続当ての選択肢(はい / いいえ・開発者確定 2026-09-14)。
//
// ★FLAG_STATE_OPTIONS を流用しない —— 本欄の語は situation.starterMeaty.* を正典にしており
//   (label-keys.test.ts の網に入る)、キャラ固有状態の「はい / いいえ」(common.*)とは源泉が違う。
// ★「不問」を先頭に付けないこと(withUnspecifiedFirst を通さない)。列は 2 値である。
// ★M51-02a: 表はキーを持ち、画面が t で引く(translateOptions)。
export const STARTER_MEATY_OPTIONS = STARTER_MEATY_VALUES.map((v) => ({
  value: v,
  labelKey: STARTER_MEATY_LABEL_KEYS[v],
}));

// M24-12: マイコンボのボタン群の選択肢。
// ★ラベルは constants/mycombo.ts のキーを通す(画面側へ生リテラルを書かない)。
//   ★M51-02a: 語は locale から引く。照合用のタグ名(MYCOMBO_STATUS_TAG_NAMES)は使わない。
// ★「マイコンボから外す」は値が空文字である(タグを外す＝状態なし)。
export function mycomboStatusButtonOptions(t: Translate): ReadonlyArray<LabelOption> {
  return [
    ...MYCOMBO_STATUS_VALUES.map((s) => ({
      value: s as string,
      label: t(MYCOMBO_STATUS_LABEL_KEYS[s]),
    })),
    { value: "", label: t(MYCOMBO_STATUS_REMOVE_LABEL_KEY) },
  ];
}

/**
 * 中立の選択肢「不問」を先頭に足す(M24-12・2026-08-28 開発者指示)。
 *
 * ★値は空文字のまま。保存時に NULL へ落ちる従来の挙動を変えない
 *   ——変えるのは並び順とラベルだけである。
 *
 * ★★★【M38-01・射程 5】**通す欄は 2 つである。⇒ 状況 4 軸へ一律に配らないこと。**
 *
 *   | 欄 | 本関数 | なぜ |
 *   |---|---|---|
 *   | 始動位置 | **通す** | `CHANGE-200` / `M37-05` が `start_position_mass IS NULL ⇔ position = 不問` を確立している。⇒ NULL が「不問」を表すことが設計で決まっている |
 *   | 相手の大きさ | **通す** | 開発者裁定(2026-09-17)＝「不問でも成立する、むしろ不問がないと不便」 |
 *   | 相手の状態 | 通さない | 中立が `"any"` であり、空文字とは**別の保存値**になる(`DES-006` §2.4)。⇒ `stanceOptionsFor` |
 *   | **ヒット種別** | **通さない** | **`SUPP-001` §3.2 の値域に「不問」が無い。**⇒ `hitTypeOptionsFor`(`labels.ts`) |
 *
 * ★★★ヒット種別を外したのが `M38-01` である。**元に戻さないこと** ——
 *   M24-12 は 4 欄へ一律に足したが、ヒット種別だけは値域に無い選択肢を作っており、
 *   開発者が画面で「1 不問」を見て起票した(「1」は数字キーの表示)。
 *   ⇒ 次に欄を足すときは、**その欄の値域に「不問」が在るかを先に確かめる**こと。
 */
export function withUnspecifiedFirst(
  options: ReadonlyArray<LabelOption>,
  t: Translate,
): ReadonlyArray<LabelOption> {
  return [{ value: "", label: t(UNSPECIFIED_LABEL_KEY) }, ...options];
}
