export const TAG_CATEGORY_MYCOMBO_STATUS = "mycombo_status";

export const MYCOMBO_STATUS_VALUES = ["in_use", "practicing", "reduced"] as const;
export type MyComboStatus = (typeof MYCOMBO_STATUS_VALUES)[number];

export const MYCOMBO_STATUS_IN_USE = "in_use" satisfies MyComboStatus;
export const MYCOMBO_STATUS_PRACTICING = "practicing" satisfies MyComboStatus;
export const MYCOMBO_STATUS_REDUCED = "reduced" satisfies MyComboStatus;
export const DEFAULT_MYCOMBO_STATUS = MYCOMBO_STATUS_IN_USE;

/**
 * 状態の**表示語**の i18n キー(画面は t(MYCOMBO_STATUS_LABEL_KEYS[s]))。
 * ★M51-02a: 旧 MYCOMBO_STATUS_LABELS(日本語の直書き)を置き換えた。
 * ★★下の MYCOMBO_STATUS_TAG_NAMES(照合用)と**混ぜないこと**。ja の語は同じだが、
 *   こちらは言語に従って変わり、あちらは DB のタグ名と比べるため変わってはならない。
 */
export const MYCOMBO_STATUS_LABEL_KEYS: Record<MyComboStatus, string> = {
  in_use: "myCombo.status.in_use",
  practicing: "myCombo.status.practicing",
  reduced: "myCombo.status.reduced",
};

/**
 * 「マイコンボから外す」＝状態なしを選ぶときの呼び名。
 *
 * ★M24-12(レビュー 中-7): エディタのボタン群と `MyComboStatusSelect` の両方が使う。
 *   画面側へ生リテラルを書かないための正典である。
 * ★★「状態なし」を表す**値**は 2 つの流儀が並存している——`MyComboStatusSelect` は
 *   `"__remove__"`（Radix Select が空文字を値にできないため）、エディタのボタン群は
 *   `""`（そのまま状態なしを意味する）。**ラベルだけは共有し、値は各面の都合のまま
 *   にしてある。** 統一するなら Select 側の制約から設計し直す必要があり、本サブの
 *   射程を超えるため申し送りとした。
 */
export const MYCOMBO_STATUS_REMOVE_LABEL_KEY = "myCombo.statusRemove";

/**
 * 状態を表す**システムタグの名前**(DB の tags.name)。
 *
 * ★★★照合用である。表示には使わない(表示は MYCOMBO_STATUS_LABEL_KEYS)。
 *   ComboTableRow ・useMyComboStatusTags ・useMyComboStatusCounts ・MyComboPage が
 *   DB から来たタグの name と等値で比べる。⇒ 言語に依らず日本語のまま変えない
 *   (訳すと英語を選んだときに既存のタグと一致せず、状態が判定できなくなる。M51-02a §4.2)。
 */
export const MYCOMBO_STATUS_TAG_NAMES: Record<MyComboStatus, string> = {
  in_use: "使用中", // i18n-allow: 照合用(DB のタグ名)
  practicing: "練習中", // i18n-allow: 照合用(DB のタグ名)
  reduced: "頻度低下", // i18n-allow: 照合用(DB のタグ名)
};
