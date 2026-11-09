// 他から引っ越し(M17-04 §4.6)の ① アプリ外プロンプト本文と、クリップボードへ入れる文面の組み立て。
//
// 本文の「正」は実装後はこのコードと prompt-body.ja.txt(UI ラベルと同じ性格)。起源のひな形は
// docs/human-notes/combo-intake-normalize-prompt.md に残す(M17-04 §4.6)。
//
// 死守事項: AI に move_code を生成・確定させない / 分からないものは `?` / 対象キャラ 1 体 /
// トークン語彙は TOOL-002 §9.9 の 24 種 / 元の表記は verbatim。本体からは LLM を呼ばない
// (ユーザーが自分の使う AI に貼るだけ)。

import type { Move } from "@/features/moves/types";
import ja from "@/locales/ja.json";

import PROMPT_BODY_RAW from "./prompt-body.ja.txt?raw";

// PROMPT_BODY は AI へ渡す本文(§2)。{{...}} を組み立て時に差し替える。
// 出力形式は Markdown のパイプ表。AI チャットのコピーではタブが空白へ潰れやすく、
// フィールド内にも空白を含むため空白区切りは復元不能。区切りが曖昧にならないパイプ表を主形式とする。
// 取込側パーサ(internal/service/intake.ParseInput)は先頭が半角数字の行だけを拾う。
// ★M51-02b §9.4-1(開発者の決定): 外部の AI に貼るプロンプトは日本語のまま(1 文字も変えない)。
//   本文は複数行で行ごとに印を置けないため、prompt-body.ja.txt へ移して ?raw で読む。
//   ★ファイル末尾の改行は本文に含めない(移す前のテンプレートは改行で終わっていなかった)。
//   エディタが末尾に改行を足しても本文が変わらないよう、末尾の改行 1 つだけを落とす。
const PROMPT_BODY = PROMPT_BODY_RAW.replace(/\r?\n$/, "");

// COMBOS_PLACEHOLDER はユーザーが自分のメモを貼る場所の案内。
const COMBOS_PLACEHOLDER = "（ここに、あなたのコンボのメモをそのまま貼り付けてください）"; // i18n-allow: 外部AIへのプロンプト（M51-02b §9.4-1 (b)。日本語のまま）

// formatMovesList は技一覧を「技名（カテゴリ）」の行に整形する。
// move_code は含めない(AI に code を書かせないため渡す必要が無い。M17-04 §4.6)。
// 技名は nameJa(official_ja_move の別名)を優先し、未登録なら code をフォールバック表示する。
function formatMovesList(moves: Move[]): string {
  if (moves.length === 0) {
    return "（このキャラの技データはまだ登録されていません）"; // i18n-allow: 外部AIへのプロンプト（M51-02b §9.4-1 (b)。日本語のまま）
  }
  return moves
    .map((m) => {
      const name = m.nameJa && m.nameJa.trim() !== "" ? m.nameJa : m.code;
      // ★プロンプトは日本語のまま(M51-02b §9.4-1 (b))。⇒ カテゴリ名は画面の言語ではなく ja.json を直に引く
      //   (M51-02c で moves/types.ts の MOVE_CATEGORY_LABEL_JA ・lib/ja-label.ts を撤去した後の形)。
      const category = (ja.moveCategory as Record<string, string>)[m.category] ?? m.category;
      return `- ${name}（${category}）`; // i18n-allow: 外部AIへのプロンプト（M51-02b §9.4-1 (b)。日本語のまま）
    })
    .join("\n");
}

// USER_RULES_HEADER は (c) ユーザー独自ルールをプロンプトへ結合するときの節見出し(M17-05d)。
const USER_RULES_HEADER = "# あなた独自のルール（この書き方のクセ・別名も考慮してください）"; // i18n-allow: 外部AIへのプロンプト（M51-02b §9.4-1 (b)。日本語のまま）

// buildIntakePrompt はクリップボードへ入れる文面を組み立てる(M17-04 §4.6)。
//   1. プロンプト本文
//   2. 選択中キャラの moves 一覧(そのキャラの分だけ)
//   3. カスタムプリセットのエイリアス(あれば。将来 M20 で価値が増す。無ければ省略)
//   4. ユーザー独自ルール(あれば。他から引っ越し画面の自由入力欄 = M17-05d (c)。空なら結合しない)
//   5. コンボのメモ本文(あれば。他から引っ越し画面で入力 = M17-05d (d)。空なら貼付案内の
//      プレースホルダを残す = コピー後に AI 側で貼る旧動線も維持)
// キャラの取り違えが構造的に起きない(選択中キャラの分しか入らない = §4.5「1 キャラずつ」)。
// なお combos(コンボ本体)は永続化しない(CLAUDE.md §10.X)。呼び出し側で揮発 state として扱う。
export function buildIntakePrompt(
  characterLabel: string,
  moves: Move[],
  customAliases: string[] = [],
  userRules = "",
  combos = "",
): string {
  let movesSection = formatMovesList(moves);
  if (customAliases.length > 0) {
    // カスタムプリセット(ユーザー個人の表記辞書)を "別名" として同梱する(M20 が来たら自動で効く)。
    movesSection += `\n\n# あなたの別名辞書（この表記も上記の技として扱ってよい）\n${customAliases // i18n-allow: 外部AIへのプロンプト（M51-02b §9.4-1 (b)。日本語のまま）
      .map((a) => `- ${a}`)
      .join("\n")}`;
  }
  // (c) 自由ルールは末尾へ結合。空文字/空白のみなら節ごと省略する。
  const trimmedRules = userRules.trim();
  const userRulesSection =
    trimmedRules === "" ? "" : `\n\n${USER_RULES_HEADER}\n${trimmedRules}`;
  // (d) コンボメモ。入力があれば埋め込み、空/空白のみなら貼付案内プレースホルダを残す。
  const trimmedCombos = combos.trim();
  const combosSection = trimmedCombos === "" ? COMBOS_PLACEHOLDER : trimmedCombos;
  // 置換値は関数形式で渡す。文字列形式だと差し込む値(特にユーザー自由入力の userRules/combos)に
  // $&・$1・$' 等が含まれると特殊置換パターンとして解釈され化けるため(M17-05d レビュー指摘1)。
  return PROMPT_BODY.replace("{{CHARACTER}}", () => characterLabel)
    .replace("{{MOVES}}", () => movesSection)
    .replace("{{COMBOS}}", () => combosSection)
    .replace("{{USER_RULES}}", () => userRulesSection);
}
