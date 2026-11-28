// コンボ詳細の左の段「基本情報」と見出しの数値の帯の項目(M58-01・案 D-2)。
//
// ★★順の正本は本ファイルの COMBO_BASIC_INFO_FIELD_ORDER である。
//   **専用の編集画面のタブ 1(基本情報)の欄の順**を写している——開発者の決定(2026-11-16)
//   ＝「詳細の順とまとまりを編集画面のタブに揃える」。
//   ★編集画面の側は JSX の並び(BasicInfoSection.tsx)が実体であり、本定数を読んでいない。
//     ⇒ 2 方向をテストで固定してある:
//       (a) 詳細の左の段の DOM 順＝本定数(ComboDetailInfoColumn.test.tsx)
//       (b) 編集画面のタブ 1 のラベルの DOM 順＝本定数(basicInfoFields.editor-order.test.tsx)
//     ⇒ 編集画面の欄を並べ替えたら (b) が赤くなり、本定数と詳細を同時に直すことになる。

/** 編集画面のタブ 1 の「基本情報」節の欄(13)。 */
export type BasicInfoFieldId =
  | "damage"
  | "knockdownAdvantage"
  | "driveAvailableAtStart"
  | "saAvailableAtStart"
  | "position"
  | "opponentStance"
  | "hitType"
  | "starterMeaty"
  | "opponentSize"
  | "carryDistance"
  | "driveDamage"
  | "saGaugeConsumed"
  | "driveGaugeConsumed";

/** 編集画面のタブ 1 の欄の順(BasicInfoSection.tsx の描画順)。 */
export const COMBO_BASIC_INFO_FIELD_ORDER: readonly BasicInfoFieldId[] = [
  "damage",
  "knockdownAdvantage",
  "driveAvailableAtStart",
  "saAvailableAtStart",
  "position",
  "opponentStance",
  "hitType",
  "starterMeaty",
  "opponentSize",
  "carryDistance",
  "driveDamage",
  "saGaugeConsumed",
  "driveGaugeConsumed",
];

/**
 * 見出しの数値の帯に出す欄(M58-01 §4.1)。帯の並びも本定数の順に従う。
 *
 * ★★左の段の「基本情報」には出さない(開発者の決定 2026-11-16＝「モックどおり 4 項目を省く」)。
 */
export const SUMMARY_BAND_FIELDS: ReadonlySet<BasicInfoFieldId> = new Set([
  "damage",
  "knockdownAdvantage",
  "driveAvailableAtStart",
  "saAvailableAtStart",
]);

/** 左の段の「基本情報」に出す欄(定数の順から帯の欄を除いたもの)。 */
export const DETAIL_BASIC_INFO_FIELDS: readonly BasicInfoFieldId[] =
  COMBO_BASIC_INFO_FIELD_ORDER.filter((f) => !SUMMARY_BAND_FIELDS.has(f));

/**
 * 編集画面のタブ 1 での欄のラベル(i18n キー)。順の検査 (b) が使う。
 * ★ゲージ 4 欄は gaugeFieldLabel(labels.ts)が comboDetail.metadata.* を引く(編集画面と詳細で同じ語)。
 */
export const BASIC_INFO_EDITOR_LABEL_KEYS: Record<BasicInfoFieldId, string> = {
  damage: "comboEditor.field.damage",
  knockdownAdvantage: "comboEditor.field.knockdownAdvantage",
  driveAvailableAtStart: "comboDetail.metadata.driveGauge",
  saAvailableAtStart: "comboDetail.metadata.saGauge",
  position: "comboEditor.field.position",
  opponentStance: "comboEditor.field.opponentStance",
  hitType: "comboEditor.field.hitType",
  starterMeaty: "comboDetail.situation.starterMeaty",
  opponentSize: "comboEditor.field.opponentSize",
  carryDistance: "comboEditor.field.carryDistance",
  driveDamage: "comboEditor.field.driveDamage",
  saGaugeConsumed: "comboDetail.metadata.saGaugeConsumed",
  driveGaugeConsumed: "comboDetail.metadata.driveGaugeConsumed",
};

/** 詳細での欄のラベル(i18n キー)。★正典ラベル(CHANGE-066)のまま。帯の title にも使う。 */
export const BASIC_INFO_DETAIL_LABEL_KEYS: Record<BasicInfoFieldId, string> = {
  damage: "comboDetail.metadata.damage",
  knockdownAdvantage: "comboDetail.metadata.knockdownAdvantage",
  driveAvailableAtStart: "comboDetail.metadata.driveGauge",
  saAvailableAtStart: "comboDetail.metadata.saGauge",
  position: "comboDetail.situation.position",
  opponentStance: "comboDetail.situation.opponentStance",
  hitType: "comboDetail.situation.hitType",
  starterMeaty: "comboDetail.situation.starterMeaty",
  opponentSize: "comboDetail.situation.opponentSize",
  carryDistance: "comboDetail.metadata.carryDistanceMass",
  driveDamage: "comboDetail.metadata.driveDamage",
  saGaugeConsumed: "comboDetail.metadata.saGaugeConsumed",
  driveGaugeConsumed: "comboDetail.metadata.driveGaugeConsumed",
};

/**
 * 帯の中の短い語(i18n キー。M58-01 §9.4-2＝開発者の決定「短い語＋title」)。
 * ★正典ラベルは title に出す(BASIC_INFO_DETAIL_LABEL_KEYS)。短い語は設計卓が DES-005 に足す。
 */
export const SUMMARY_BAND_SHORT_LABEL_KEYS: Partial<Record<BasicInfoFieldId, string>> = {
  damage: "comboDetail.band.damage",
  knockdownAdvantage: "comboDetail.band.knockdownAdvantage",
  driveAvailableAtStart: "comboDetail.band.driveAtStart",
  saAvailableAtStart: "comboDetail.band.saAtStart",
};
