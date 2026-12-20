/**
 * 入力の上限(M57-02・VAL-C22〜C25 ・VAL-S10 ・VAL-S11 ／ M67-01・VAL-PC02 ・VAL-PC05)。
 *
 * ★★バックエンド側の正本は internal/model/input_limits.go である。本ファイルはその写しであり、
 * 両者の一致は internal/model/input_limits_sync_test.go が本ファイルを読んで突き合わせる
 * (片側だけ値を変えると Go のテストが赤になる)。
 * ★字数はコードポイント数(zod 4 の string().max() と Go の utf8.RuneCountInString が同じ単位)。
 */

/** コンボのメモの字数の上限(VAL-C22)。 */
export const MAX_COMBO_MEMO_LENGTH = 2000;

/** コンボのレシピのステップ数の上限(VAL-C23)。 */
export const MAX_COMBO_STEP_COUNT = 200;

/** メディア 3 列(リンク ・動画 ・画像)それぞれの字数の上限(VAL-C24)。 */
export const MAX_COMBO_MEDIA_LENGTH = 2000;

/** ステップの修飾の自由文(modifiers.notes)の、サーバ側の字数の上限(VAL-C25 ・VAL-S11)。 */
export const MAX_STEP_NOTES_LENGTH = 2000;

/** セットプレイのレシピのステップ数の上限(VAL-S10)。 */
export const MAX_SETUP_STEP_COUNT = 200;

/** セットプレイの名前 ・説明の字数の上限(VAL-S11)。 */
export const MAX_SETUP_TEXT_LENGTH = 2000;

/** 他プレイヤー比較の自由入力の欄それぞれの字数の上限(VAL-PC02)。 */
export const MAX_PLAYER_COMPARE_TEXT_LENGTH = 2000;

/** 他プレイヤー比較の 1 つの記録に置ける相手(列)の数の上限(VAL-PC05)。 */
export const MAX_PLAYER_COMPARE_TARGETS = 20;

/** 他プレイヤー比較の相手 1 人の 1 グループに置ける項目の数の上限(VAL-PC05)。 */
export const MAX_PLAYER_COMPARE_ITEMS_PER_GROUP = 50;

/** 他プレイヤー比較の 1 つの記録に置けるカスタム軸の数の上限(VAL-PC05)。 */
export const MAX_PLAYER_COMPARE_AXES = 20;
