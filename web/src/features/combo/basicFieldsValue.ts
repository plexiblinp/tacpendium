import type { CustomStatesValues } from "./customStates";
import type { OkiOption } from "./types";

export interface BasicFieldsValue {
  // 起き攻めオプション(M16-03 正規化)。sparse: 含まれる＝そのオプションが成立する。
  okiOptions: OkiOption[];
  // ★M27-02b(P4M-011): 起き攻めを一度でも調べたか(コンボ単位)。
  //   ★チェックが 1 つも無い状態の意味を決めるのはこの 1 個である。
  okiVerified: boolean;
  characterId: number;
  isDraft: boolean;
  damage: string;
  // C-12: 始動技は ComboEditor 側でレシピから自動確定するため(既定は最初の技。M43-13 から
  //   [移動, 始動技, …] の形なら 2 手目＝lockedLead.ts)、編集 state には持たない。
  position: string;
  // ★★M37-01: 始動位置のマス数と運び量(0〜160・文字列。"" = 未入力)。
  //   ★保存の正本はマス数 1 本である(D-731)。パーセントは表示・入力の変換であり
  //     state に持たない —— 持つと同じ情報が 2 か所に在ることになる(E-76)。
  //   ★★運び量は始動位置とは別の値であり、区分を持たない(D-731 不変条件 1 / 2)。
  startPositionMass: string;
  carryDistanceMass: string;
  opponentStance: string;
  hitType: string;
  opponentSize: string;
  // ★★M37-07: 始動技を持続当てしたか(重複判定キーの 8 つ目・D-874)。
  //   ★他の状況欄と違い string ではなく boolean である —— DB 列が
  //     NOT NULL DEFAULT 0 であり「不問(未指定)」という状態を持たないため。
  //   ★★3 値にしないこと(指示書 §0.5)。重複判定キーに入るため、「不問」を許すと
  //     SQL の `NULL != NULL` で意味の無い分岐が生まれる。
  starterMeaty: boolean;
  // ★★★M38-01 追補2(2026-09-18): 開始残量 2 欄は**任意**であり、
  //   **空文字＝ NULL ＝「不問」**である(状態は 2 つしか無い)。
  //
  // ★★着手前は `driveAvailableAtStartAny` / `saAvailableAtStartAny` という
  //   UI 専用の boolean を隣に持ち、「不問」を空欄と別の状態として扱っていた。
  //   ⇒ UI が 3 状態(数値 / 不問 / 空のまま)、DB が 2 状態(値 / NULL)で数が合わず、
  //     開発者が実機で「空欄と NULL の状態がわかりにくい」と判断した。
  //   ★★**区別を諦めて UI を DB へ揃えた**。⇒ flag も門(requiredPublished.ts)も
  //     Space のトグルも消えた。空欄の意味は placeholder の「不問」で常に画面に出る。
  //   ★先例 = CHANGE-200 / M37-05 の `start_position_mass IS NULL ⇔ position = 不問`。
  driveAvailableAtStart: string;
  saAvailableAtStart: string;
  driveDamage: string;
  saGaugeConsumed: string; // 消費 SA(0〜6・M16-02)
  driveGaugeConsumed: string; // 消費 drive(0〜20・0.5 刻み・M16-02)
  knockdownAdvantage: string;
  memo: string;
  // メディア 3 フィールド(M17-01)。任意の文字列参照(形式強制なし)。空="" は保存時 null(クリア)。
  link: string;
  videoPath: string;
  imagePath: string;
  tagIds: number[];
  // キャラ固有状態(custom_states)の付与値。code をキーに flag=boolean、
  // int=構造化 { start_min?, end? }(M16-07・旧スカラ number も後方互換で保持)。
  customStates: CustomStatesValues;
}

/**
 * ★M44-03(CHANGE-240): 入力面の節。ComboEditor はタブごとに描く節を絞って渡す。
 *   基本情報タブ＝basic ＋ memo(マイコンボ・タグ・メモ) ／ キャラ固有状態タブ＝customStates
 *   ／ 起き攻めタブ＝oki ／ リンク・メディアタブ＝links。
 * ★並びは DOM の順であり、キーボードの順送り(useFieldSequence)の順でもある。
 */
export type BasicFieldsSection =
  | "basic"
  | "customStates"
  | "oki"
  | "memo"
  | "links";

export const ALL_BASIC_FIELDS_SECTIONS: readonly BasicFieldsSection[] = [
  "basic",
  "customStates",
  "oki",
  "memo",
  "links",
];

/**
 * ★M56-05(決定 A): コンボ一覧のその場の編集で描く節。基本情報(結果と開始残量 ・始動位置 ・ヒット種別だけ)・
 *   キャラ固有状態 ・メモ(メモだけ)。中身の絞り込みは ComboEditorBasicFields の `variant="inline"`。
 */
export const INLINE_BASIC_FIELDS_SECTIONS: readonly BasicFieldsSection[] = [
  "basic",
  "customStates",
  "memo",
];

/** 1 つの欄の値を差し替えた次の値を、親へ渡す関数の型。 */
export type SetBasicField = <K extends keyof BasicFieldsValue>(
  key: K,
  v: BasicFieldsValue[K],
) => void;
