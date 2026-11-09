import { describe, expect, it } from "vitest";

import { exportFontFamily } from "./fontFamily";

// M51-03: 書き出しのフォントの並び(中国語 ・韓国語を日本語の字形で描かない ・ja ・en は M51-03 の前のまま)。
describe("exportFontFamily", () => {
  const BEFORE =
    '"Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", Meiryo, -apple-system, "Segoe UI", sans-serif';

  it("ja ・en ・言語が無い ・未対応は M51-03 の前と同じ並び", () => {
    expect(exportFontFamily("ja")).toBe(BEFORE);
    expect(exportFontFamily("en-US")).toBe(BEFORE);
    expect(exportFontFamily(undefined)).toBe(BEFORE);
    expect(exportFontFamily("fr")).toBe(BEFORE);
  });

  it.each([
    ["zh-Hans", "Microsoft YaHei"],
    ["zh-CN", "Microsoft YaHei"],
    ["zh-Hant", "Microsoft JhengHei"],
    ["ko", "Malgun Gothic"],
  ])("%s は言語の OS のフォントを先に並べ、日本語のフォントを含まない", (lang, first) => {
    const family = exportFontFamily(lang);
    expect(family.startsWith(`"${first}"`)).toBe(true);
    expect(family).not.toMatch(/Hiragino|Noto Sans JP|Yu Gothic|Meiryo/);
  });
});
