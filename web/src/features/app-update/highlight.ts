import type { AppUpdateStatus } from "./types";

/**
 * 更新通知に添える「目玉の一言」を画面の言語で選ぶ(M49-03・指示書 §1.2-4)。
 *
 * - 画面の言語の一言があればそれ、無ければもう一方、どちらも無ければ undefined
 *   (undefined のときは今の表示のまま＝一言の要素も余白も出さない)。
 * - 言語の判定は `en` で始まるかどうか(それ以外は日本語。`toCustomStateLocale` と同じ)。
 *
 * ★一言はサーバがプレーンテキストに整えた文字列である。★画面は React のテキストとして
 *   描く(HTML ・Markdown として解釈しない。i18n の補間にも通さない)。
 */
export function pickAppUpdateHighlight(
  status: Pick<AppUpdateStatus, "highlightJa" | "highlightEn">,
  language: string | undefined,
): string | undefined {
  const english = (language ?? "").toLowerCase().startsWith("en");
  const [first, second] = english
    ? [status.highlightEn, status.highlightJa]
    : [status.highlightJa, status.highlightEn];
  return first || second || undefined;
}
