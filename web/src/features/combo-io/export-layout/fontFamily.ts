import { normalizeLanguage, type AppLanguage } from "@/lib/language";

// 書き出し(PNG ・PDF)のフォントの並び。ja ・en は M51-03 の前と同じ並び。
const FONT_FAMILY =
  '"Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", Meiryo, -apple-system, "Segoe UI", sans-serif';

/**
 * M51-03: 書き出しのフォントの並びを画面の言語で選ぶ(中国語 ・韓国語を日本語の字形で描かないため)。
 * ★ja ・en は今の並び(FONT_FAMILY)のまま。中国語 ・韓国語の並びは index.css の html:lang(...) と同じ(片方だけ直さない)。
 * ★フォントは埋め込まない(画像は html-to-image が端末のフォントで描く)。
 */
const EXPORT_FONT_FAMILY: Readonly<Record<AppLanguage, string>> = {
  ja: FONT_FAMILY,
  en: FONT_FAMILY,
  "zh-Hans": '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Noto Sans SC", sans-serif',
  "zh-Hant": '"Microsoft JhengHei", "PingFang TC", "Noto Sans CJK TC", "Noto Sans TC", sans-serif',
  ko: '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR", sans-serif',
};

/** exportFontFamily は画面の言語の書き出しのフォントの並び(言語が無い ・対応しない値は今の並び)。 */
export function exportFontFamily(language: string | undefined): string {
  const lang = normalizeLanguage(language);
  return lang ? EXPORT_FONT_FAMILY[lang] : FONT_FAMILY;
}
