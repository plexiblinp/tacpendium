import { usesEnglishDataNames } from "@/lib/language";
import type { AppUpdateStatus } from "./types";

/**
 * 更新通知に添える「目玉の一言」を画面の言語で選ぶ(M49-03・指示書 §1.2-4)。
 *
 * - 画面の言語の一言があればそれ、無ければもう一方、どちらも無ければ undefined
 *   (undefined のときは今の表示のまま＝一言の要素も余白も出さない)。
 * - 言語の判定は `usesEnglishDataNames`(英語 ・中国語 ・韓国語は英語の一言を先に。それ以外は日本語)。
 *   ★M51-03: サーバの一言は日本語と英語の 2 つだけ。中国語 ・韓国語には英語を出す(指示書 §9.4-2 (a) と揃えた)。
 *
 * ★一言はサーバがプレーンテキストに整えた文字列である。★画面は React のテキストとして
 *   描く(HTML ・Markdown として解釈しない。i18n の補間にも通さない)。
 */
export function pickAppUpdateHighlight(
  status: Pick<AppUpdateStatus, "highlightJa" | "highlightEn">,
  language: string | undefined,
): string | undefined {
  const english = usesEnglishDataNames(language);
  const [first, second] = english
    ? [status.highlightEn, status.highlightJa]
    : [status.highlightJa, status.highlightEn];
  return first || second || undefined;
}
