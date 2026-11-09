// 他から引っ越しの「取り込める例」(画面の折りたたみ内)の見本データ(M51-02b §9.4-1)。
//
// ★見本は ① プロンプトの出力形式(日本語の列見出し ・日本語の技名)の見本であり、日本語のまま出す
//   (英語を選んでいても変えない＝外部の AI に貼るプロンプトが日本語のままだから)。
//   画面はこれらを data-i18n-data="intake-example" の要素へ入れる(英語の画面の見張り E2E が名指しで除く)。
// ★複数行のため ?raw の txt に置く。末尾の改行は落とす(エディタが足しても見本が変わらないように)。

import EXAMPLE_AI_OUTPUT_RAW from "./example-ai-output.ja.txt?raw";
import EXAMPLE_COMBOS_RAW from "./example-combos.ja.txt?raw";

/** AI の出力の見本(Markdown のパイプ表)。 */
export const INTAKE_EXAMPLE_AI_OUTPUT = EXAMPLE_AI_OUTPUT_RAW.replace(/\r?\n$/, "");

/** 見本から入るコンボ(1 要素 = 1 本。技名の並び)。 */
export const INTAKE_EXAMPLE_COMBOS: readonly string[] = EXAMPLE_COMBOS_RAW.replace(/\r?\n$/, "")
  .split(/\r?\n/);

/** 見本の注記が引く技名(未解決になる行の元の表記 ・それを解決する技)。 */
export const INTAKE_EXAMPLE_UNRESOLVED_RAW = "中足ラッシュ"; // i18n-allow: 取り込める例の技名(データ。日本語のまま＝M51-02b §9.4-1)
export const INTAKE_EXAMPLE_RESOLVING_MOVE = "しゃがみ中K"; // i18n-allow: 取り込める例の技名(データ。日本語のまま＝M51-02b §9.4-1)
