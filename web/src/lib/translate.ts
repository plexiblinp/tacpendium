// 文言の解決関数の型(M51-02c で lib/ja-label.ts から移した)。
//
// ★値(日本語固定の jaLabel)は持たない。画面 ・書き出しはその時の言語の `t` を渡す。
//   ★旧 lib/ja-label.ts は「i18n を通らない画面へ日本語を固定で配る」ためにあったが、
//     M51-02a〜02c で全画面が i18n を通るようになり、本番の読み手が 0 になったため消した。
//   ★テストで ja.json を固定で引くときは src/test/ja-label.ts の jaLabel を使う。

/** 補間変数。i18next の `t` の第 2 引数と同じ形。 */
export type LabelVars = Record<string, string | number>;

/** 文言の解決関数。i18next の `t` と同じ形(呼び手を差し替えられるようにするため)。 */
export type Translate = (key: string, vars?: LabelVars) => string;

// ★★M24-07 レビュー(高-2)で足した型。i18n キーは必ずドットを含む
//   (`situation.position.mid_screen` 等)のに対し、ラベルそのものはドットを持たない。
//   ⇒ テンプレートリテラル型で分けておくと、「キー表を渡すべき所へラベル表を渡した」
//   誤りがコンパイルで止まる。
export type LabelKeyMap = Readonly<Record<string, `${string}.${string}`>>;
