// 状況コード値の選択肢(SUPP-001 §3.2)と、エディタの共通の語。
// CHANGE-003: opponent_stance に "any" を追加。
// CHANGE-006: counter_type → hit_type にリネーム。
//
// ★★★【M51-02a】エディタも i18n を通るようになった。⇒ 本ファイルは**語を持たない**。
//   持つのは「値 → i18n キー」の対応(選択肢の並び)だけであり、語の源泉は locale(ja.json /
//   en.json)である。画面は `t(labelKey)` で引くか、`translateOptions(options, t)` で
//   `{ value, label }` の形へ解く。
//   ★以下は失効した記述:「本ファイルは『エディタだけが読む』定義であり、同じ値の呼び名を
//     持つマップが 2 本ある(constants/combo-list.ts の LABELS 群と本ファイルの *_LABEL_JA)」。
//     ⇒ 状況 4 軸のエディタの語は constants/combo-list.ts の *_LABEL_KEYS を直接引く。
//       写しの表(POSITION_LABEL_JA / OPPONENT_STANCE_LABEL_JA / HIT_TYPE_LABEL_JA /
//       OPPONENT_SIZE_LABEL_JA)は消した。**2 本のマップの割れ**は構造から起きなくなった。
//   ★M24-08 / M24-12 で決着した語の寄せ(any＝「不問」・normal / counter＝「通常 /
//     カウンター」)は ja.json の situation.* がそのまま持つ。

import {
  HIT_TYPE_LABEL_KEYS,
  HIT_TYPE_VALUES,
  type HitType,
  OPPONENT_SIZE_LABEL_KEYS,
  OPPONENT_SIZE_VALUES,
  OPPONENT_STANCE_LABEL_KEYS,
  POSITION_LABEL_KEYS,
  POSITION_VALUES,
} from "@/constants/combo-list";
import type { LabelKeyMap, Translate } from "@/lib/translate";

/** 選択肢 1 つ(値と、その語の i18n キー)。 */
export interface LabelKeyOption {
  value: string;
  labelKey: string;
}

/** 語を解いた後の選択肢(OptionButtonGroup 等が受け取る形)。 */
export interface LabelOption {
  value: string;
  label: string;
}

/** キーの選択肢を、解決関数(画面では `useTranslation` の `t`)で語へ解く。 */
export function translateOptions(
  options: ReadonlyArray<LabelKeyOption>,
  t: Translate,
): LabelOption[] {
  return options.map((o) => ({ value: o.value, label: t(o.labelKey) }));
}

function optionsOf(
  values: readonly string[],
  keys: LabelKeyMap,
): ReadonlyArray<LabelKeyOption> {
  return values.map((value) => ({ value, labelKey: keys[value] }));
}

/**
 * 中立の選択肢の呼び名(i18n キー)。ja＝「不問」。
 * ★2026-08-28 開発者指示で「未指定」→「不問」。値は空文字(保存時 NULL)のまま。
 */
export const UNSPECIFIED_LABEL_KEY = "situation.unspecified";

/**
 * 旧データ(NULL)を読み込んだときだけ出す空選択肢の呼び名(i18n キー)。ja＝「(未指定)」。
 *
 * ★★★【M38-01】**使う欄が 2 つになった。**
 *   ★以下は失効した記述:「『相手の状態』の空選択肢の呼び名」——
 *     `hitTypeOptionsFor` も本定数を使う。
 *
 * ★★`UNSPECIFIED_LABEL_KEY`(「不問」)と別にしてある理由は**欄ごとに違う**。
 *   - **相手の状態**: 同じ欄に「不問」が 2 つ並ぶのを避けるため。この欄の中立は
 *     `"any"`(不問)であり、空文字は「M24-04 より前に保存された値」を表すだけの
 *     後方互換の選択肢である。
 *   - **ヒット種別**(M38-01): あちらに `"any"` は無い。⇒ 「2 つ並ぶ」問題は起きない。
 *     ★別にしている理由は**「不問」を選択肢から消したことを打ち消さないため**である。
 *     値域(`SUPP-001` §3.2)に「不問」は無く、消したはずの語が既存行の編集で
 *     だけ戻ると、消し残しに見える。
 *
 * ★どちらの欄でも意味は同じ ——「この値は選べる状態ではなく、読み込んだ値である」。
 */
export const LEGACY_UNSPECIFIED_LABEL_KEY = "situation.legacyUnspecified";

// ★★M28-02a: 7 区分(D-733)。新値は mid_self / mid_opponent。
// ★★並び順は POSITION_VALUES(constants/combo-list.ts)から導出する。
//   ★★着手前は本配列が独立した写しであり、一覧フィルタと エディタ で
//     並び順が別々に定義されていた。⇒ 片方だけ直すと静かにずれる。
//   ★エディタのボタン並びと数字キー割当(1..9,0)は本配列の index で決まるため、
//     順序は表示順の正本(POSITION_VALUES)に従わせる。
export const POSITION_OPTIONS: ReadonlyArray<LabelKeyOption> = optionsOf(
  POSITION_VALUES,
  POSITION_LABEL_KEYS,
);

// ★★M24-12: 中立の選択肢(不問 = any)を一番左へ置く(2026-08-28 開発者指示)。
//   ★「相手の状態」だけ中立の値が 2 つある——空文字(保存時 NULL)と "any"。
//     既定は M24-04(SM-093)以来 "any" であり、本サブでも変えない
//     (DES-006 §2.4。空文字へ戻すと保存値が変わり、重複判定キーと一覧フィルタで
//      別の値になる)。⇒ 中立を兼ねるのは "any" の側であり、空文字の選択肢は
//     既定では出さない(旧データを読み込んだときだけ出す＝下記 stanceOptionsFor)。
// ★★M24-12: 「どちらでも可」はエディタだけの呼び名だった。⇒ 正典(situation.opponentStance.any
//   ＝「不問」)を引く。★本ファイルに語を書かないので、割れは構造から起きない。
export const OPPONENT_STANCE_OPTIONS: ReadonlyArray<LabelKeyOption> = optionsOf(
  ["any", "standing", "crouching", "airborne"],
  OPPONENT_STANCE_LABEL_KEYS,
);

/**
 * 「相手の状態」の選択肢(語を解いた形)。
 *
 * ★★現在値が空文字のときだけ「(未指定)」を足す。
 *   M24-04 より前に保存されたコンボは opponent_stance が NULL であり、読み込むと
 *   空文字になる。選択肢に無いと「何も選ばれていない」状態が画面から説明できない。
 *   ★読込値は書き換えない(CHANGE-137 §2「編集・コピーは読込値のまま」)。
 *   ⇒ 新規登録では出ない。既定は "不問"(any) のままである。
 */
export function stanceOptionsFor(
  currentValue: string,
  t: Translate,
): ReadonlyArray<LabelOption> {
  const options = translateOptions(OPPONENT_STANCE_OPTIONS, t);
  if (currentValue !== "") return options;
  return [...options, { value: "", label: t(LEGACY_UNSPECIFIED_LABEL_KEY) }];
}

// ★M27-01: 8 値(M43-12 で 9 値)。並びは constants/combo-list.ts の HIT_TYPE_VALUES から導出する
//   ——エディタの数字キーは配列の順に 1..9 が割り当たるため、他面と並びが違うと
//   「一覧では 5 番目なのにエディタでは 7 番目」が起きる。
//   ★M51-02a: 着手前は値と語を手で並べた写しだった。値域の正本から導出する形へ寄せた。
// ★M43-12 の drive_impact_just_parry_punish_counter はラベルが長いため、エディタでは
//   行の幅いっぱいに置く(HIT_TYPE_FULL_ROW_VALUES)。
export const HIT_TYPE_OPTIONS: ReadonlyArray<LabelKeyOption> = optionsOf(
  HIT_TYPE_VALUES,
  HIT_TYPE_LABEL_KEYS,
);

// エディタのヒット種別の格子で、1 行を丸ごと使わせる値(M43-12・開発者選択 §9.4-2 (a))。
// ★他のボタンの大きさを変えないため(OptionButtonGroup の fullRowValues)。
// ★HitType で型を付ける(綴りの誤りを型検査で拾う)。
export const HIT_TYPE_FULL_ROW_VALUES: readonly HitType[] = [
  "drive_impact_just_parry_punish_counter",
];

/**
 * 「ヒット種別」の選択肢(語を解いた形)。
 *
 * ★★★【M38-01・射程 5】着手前、本欄は `withUnspecifiedFirst()` を通しており
 *   **値域に無い「不問」が先頭かつ既定**で出ていた(M24-12・2026-08-28 開発者指示で
 *   4 欄へ一律に足したもの)。⇒ 開発者が画面で見た「1 不問」の正体はこれである
 *   (「1」はラベルではなく `shortcutKeyForIndex(0)` が描く数字キー)。
 *   ★`SUPP-001` §3.2 の値域は 8 値(M43-12 で 9 値)であり「不問」を含まない。⇒ 選択肢から外した。
 *   ★★外したのは**選択肢**からであって値域からではない。`HIT_TYPE_OPTIONS` も
 *     `HIT_TYPE_VALUES` も `model.HitType*` も 1 つも動かしていない。
 *
 * ★★形は `stanceOptionsFor` と同型である —— **現在値が空文字のときだけ**
 *   「(未指定)」を足す。理由も同じで、`hit_type` が NULL の既存行を読み込むと
 *   空文字になり、選択肢に無いと「何も選ばれていない」状態が画面から説明できない。
 *   ★読込値は書き換えない(`CHANGE-137` §2「編集・コピーは読込値のまま」)。
 *   ⇒ 新規登録では出ない。既定は "normal"(通常)である。
 *
 * ★★★既存の NULL 行を `normal` へ寄せるマイグレは作らない(2026-09-17 開発者裁定)。
 *   ⇒ `hit_type` は重複判定キーの 1 つであり(`SUPP-001` §2.2)、寄せると
 *     既存の `normal` 行と同じキーになりうる。★その衝突を数えるには実 DB が要る。
 *   ⇒ だから本ヘルパが要る。**寄せない代わりに、読み込んだ値を見せ続ける。**
 *
 * ★足すのは末尾である(先頭ではない)。⇒ 先頭へ足すと既存の値の数字キー割当が
 *   1 つずつずれ、「通常」が 1 でなくなる。
 */
export function hitTypeOptionsFor(
  currentValue: string,
  t: Translate,
): ReadonlyArray<LabelOption> {
  const options = translateOptions(HIT_TYPE_OPTIONS, t);
  if (currentValue !== "") return options;
  return [...options, { value: "", label: t(LEGACY_UNSPECIFIED_LABEL_KEY) }];
}

// ★M27-01: 3 値 → 4 値。medium → standard へ改名し、large を新設した。
// ★large1 / large2 のラベルに例示キャラを入れたのは開発者指示(2026-09-02)であり、
//   **全面で同じラベルを出す**——語は situation.opponentSize.* の 1 か所にしか無い。
export const OPPONENT_SIZE_OPTIONS: ReadonlyArray<LabelKeyOption> = optionsOf(
  OPPONENT_SIZE_VALUES,
  OPPONENT_SIZE_LABEL_KEYS,
);

// modifiers.flags の選択肢と表示語。
// ★M45-04 で定義を web/src/constants/modifier-flag.ts へ移した(AGENTS.md §4 の定数の置き場)。
//   既存の import 先(本ファイル)を壊さないため、ここでは再 export だけを持つ。
//   ★値・表示語を直すときは constants/modifier-flag.ts を直すこと。
export {
  MODIFIER_FLAGS,
  MODIFIER_FLAGS_COMMON,
  MODIFIER_FLAGS_RETIRED,
  MODIFIER_OD_VARIANT_FLAGS,
  type ModifierFlagOption,
} from "@/constants/modifier-flag";

// modifiers.type の選択肢(SUPP-001 §3.3.3、非技ステップ)
//
// dash(方向別)は M16-04(④'' dash 一本化)で撤去。移動は「1入力=1move」で
// system move dash(category=system の move)として扱うのが canonical(DES-004 §2.1)。
// 非技ステップ type は「技でも移動でもない、隣接ステップの出し方」に限る(生/キャンセルラッシュ)。
//
// ★★★M37-06(§2.6-3): parry_drive_rush の表記の割れを解消した。
//   着手前はサーバ(notation/resolver.go の nonMoveTypeText)が「生ラッシュ」、
//   UI が「パリィドライブラッシュ」であり、同じステップが画面によって別名で出ていた
//   (DES-004 §2.3 が実測として記録していた 1 件。followup
//    `modifier-display-differs-editor-and-viewer`)。
//   ⇒ **一般語である「生ラッシュ」へ寄せた**(指示書 §2.6-3 の指定)。サーバ側は変えていない。
//
// ★★cancel_drive_rush にも同型の割れが残っている(サーバ「キャンセルラッシュ」/
//   UI「キャンセルドライブラッシュ」)。**本サブでは触らない** —— 指示書が名指ししたのは
//   parry の 1 件だけであり、開発者が 2026-09-14 に「そのままでよい」と裁定した。
//   ⇒ 事実として残す。畳むなら別サブで両側をまとめて決めること。
//
// ★M51-02a: 語は locale の modifier.type.* に移した(画面は t(labelKey))。
export const MODIFIER_NON_MOVE_TYPES: ReadonlyArray<LabelKeyOption> = [
  { value: "parry_drive_rush", labelKey: "modifier.type.parry_drive_rush" },
  { value: "cancel_drive_rush", labelKey: "modifier.type.cancel_drive_rush" },
];

/** 非技ステップの type が分からないときの呼び名(i18n キー)。ja＝「(不明なステップ)」。 */
export const UNKNOWN_STEP_LABEL_KEY = "modifier.unknownStep";

// M24-04(SM-112): 非技ステップの optgroup / 区分フィルタの呼び名。
//
// ★旧称は「共通システム（移動・その他）」だった。開発者の指摘＝「システムと、共通システム
//   （移動・その他）が意味が被りすぎててわかりにくい」。被りに加えて、旧称は事実としても
//   誤っていた——M16-04 で dash は category=system の move へ一本化されたため、
//   category=system の optgroup(「システム」)が移動(ダッシュ・ジャンプ・微歩き)と
//   ドライブパリィを持ち、この非技グループは移動を 1 つも含んでいない。
//   中身は MODIFIER_NON_MOVE_TYPES の 2 件、すなわちドライブラッシュ 2 種だけである。
//
// ⇒ 「システム」の語を落とし、中身をそのまま名乗る形にした。
//   これで 2 つの区分は「技か、技以外か」で読み分けられる。
// ★★振り分けの原則(どの技がどちらへ入るか)は M16-04 のまま。変えていない。
// ★★この 2 つは RecipeBuilder と SetupRecipeEditor の 2 か所に出る。定数を 1 本にして
//   片側だけ直る事故を塞ぐ(旧称は 4 箇所へリテラルで複製されていた)。
// ★M51-02a: 語は locale へ移した。定数はキーを持つ(画面は t(KEY))。
export const NON_MOVE_GROUP_LABEL_KEY = "modifier.nonMoveGroup";
export const MOVE_SELECT_PLACEHOLDER_KEY = "modifier.moveSelectPlaceholder";

/** プルダウンの区分フィルタで「非技ステップ」のみ表示する擬似区分値。 */
export const NON_MOVE_FILTER = "__nonmove__";

// 起き攻めのラベルは M16-03 正規化で web/src/constants/oki.ts へ集約済み
// (OKI_ATTACK_TYPE_LABELS / OKI_TECH_TYPE_LABELS / okiOptionLabel)。従来の OKI_FIELDS(6 bool 用)は撤去。

// M16-06(A-3/FB⑨⑪⑬): 始動ゲージ残量ラベルの正典。
// 従来「始動残量」(比較)/「開始残量」(詳細・エクスポート)の 2 表記が並立していたのを
// 「コンボ開始時の◯◯ゲージ残量」へ統一(開発者確定 2026-07-07)。誤解を防ぐための長ラベル。
// ★★M51-02a: 語の源泉は locale(comboDetail.metadata.*)の 1 つである。本ファイルはキーを持つ。
//   ★*_LABEL_JA は ja.json から導出した日本語の写しである。★M51-02b で書き出し(export-items /
//     export-model)も *_LABEL_KEYS を t で引くようになり、**本番の読み手は 0**(テストだけ。撤去の候補＝
//     後続のサブ＝M51-overview §3 への申し送り)。画面(エディタのエラーの欄名 `fieldLabel` を含む)は *_LABEL_KEYS を t で引く。
// ★2026-08-28(M24-04)で撤回した——消費側も GAUGE_CONSUMED_* として定数化した。
//   旧記述「消費側は既に一貫のため定数化不要」はもう当たらない。
export const GAUGE_AT_START_LABEL_KEYS = {
  drive: "comboDetail.metadata.driveGauge",
  sa: "comboDetail.metadata.saGauge",
} as const;

// M24-04(SM-007 / SM-101): ゲージ欄のラベルは 4 通り(始動側・消費側 × ドライブ・SA)ある。
// 従来は始動側だけが上の定数を持ち、消費側と括弧の注記は入力欄への直書きだった。
// ⇒ 4 通りを 1 か所で組み立てる形へ寄せた(第 2 の語彙を作らない。CHANGE-137 §3-3)。
export const GAUGE_CONSUMED_LABEL_KEYS = {
  drive: "comboDetail.metadata.driveGaugeConsumed",
  sa: "comboDetail.metadata.saGaugeConsumed",
} as const;

export type GaugeKind = keyof typeof GAUGE_AT_START_LABEL_KEYS;
export type GaugeSide = "start" | "consumed";

// ★M51-02c: 日本語の写し(GAUGE_AT_START_LABEL_JA ・GAUGE_CONSUMED_LABEL_JA)を撤去した(本番の読み手が 0 ＝M51-02b)。

const GAUGE_STEM_KEYS: Record<GaugeSide, Record<GaugeKind, string>> = {
  start: GAUGE_AT_START_LABEL_KEYS,
  consumed: GAUGE_CONSUMED_LABEL_KEYS,
};

// 括弧の中の注記(i18n キー。null は注記なし)。
// ★★上限をラベルに書くのは、その上限に根拠が説明できるときだけにする(CHANGE-137 判断10・
//   2026-08-27 開発者裁定)。ドライブ始動の 6 は実機のゲージ本数、SA の 3 は SA の本数で
//   根拠が説明できる。ドライブ消費の 20 は根拠が薄いため「書かない」——実際の上限 20 は
//   変えていない(UI クランプ側に残る。DES-006 §2.5 のとおり VAL は非連動)。
// ★★M24-12(D-582・2026-08-29): スピナーを撤廃したため「0.5刻み」は事実でなくなった。
//   ★★不変条件そのものが消えている——`step=0.5` だけが 0.5 刻みを担保しており、
//     BE は範囲しか検証していない(DES-003 / DES-006 VAL-C04)。⇒ `1.3` が保存される。
//     **開発者はこれを承知のうえで許容すると裁定した**(指示書 §4.9.1)。
//   ★ドライブ始動は `0〜6.0本` の `.0` で「小数が入る」を伝える
//     (先例＝`ドライブダメージ(-6.0〜6.0)`。DES-005 §5.7)。
//   ★★ドライブ消費は注記が空になる——上限 20 に根拠が薄く書けず(上記)、
//     小数を伝える器も無いためである。**これは許容する**(指示書 §4.9.2)。
//
// ★★M29-01(開発者裁定 3-A・2026-09-06): SA 始動へも「本」を付けた。
//   ★着手前は同じ SA ゲージが始動側「(0〜3)」・消費側「(0〜6本)」で割れていた。
//   ⇒ 「本」を付ける側(＝SM-007 が選んだ側)へ揃えた。sa_available_at_start は
//     INTEGER(0〜3)であり、本数表記が意味的にも正しい。
//   ★ドライブ消費の注記が空のままなのは D-582 の裁定どおりである。⇒ 「揃っていない」と読んで足さないこと。
const GAUGE_NOTE_KEYS: Record<GaugeSide, Record<GaugeKind, string | null>> = {
  start: {
    drive: "comboEditor.gaugeField.note.startDrive",
    sa: "comboEditor.gaugeField.note.startSa",
  },
  consumed: { drive: null, sa: "comboEditor.gaugeField.note.consumedSa" },
};

/**
 * ゲージ入力欄のラベルを組み立てる(4 通りの正典)。
 *
 * ★M51-02a: 旧名 gaugeFieldLabelJa。語を解決関数(画面では t)から引く形にした。
 *   語幹と注記の並べ方(括弧・空白)は言語ごとに comboEditor.gaugeField.withNote が決める。
 * ★★注記が無いときは括弧ごと出さない。`ドライブゲージ消費()` になるのを防ぐ
 *   (M24-12・D-582 でドライブ消費の注記が空になった)。
 */
export function gaugeFieldLabel(
  side: GaugeSide,
  kind: GaugeKind,
  t: Translate,
): string {
  const stem = t(GAUGE_STEM_KEYS[side][kind]);
  const noteKey = GAUGE_NOTE_KEYS[side][kind];
  if (noteKey === null) return stem;
  return t("comboEditor.gaugeField.withNote", { label: stem, note: t(noteKey) });
}
