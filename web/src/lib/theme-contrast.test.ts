import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  AA_NORMAL_TEXT,
  CONTRAST_PAIRS,
  contrastRatio,
  parseHslTriple,
  parseThemeBlocks,
} from "./theme-contrast";

// M50-01 §4.7: 意味の色の組み合わせ(文字 ／ 地)が、明るい ・暗いの両方で AA(4.5:1)を満たす。
// ★組み合わせを足すときは theme-contrast.ts の CONTRAST_PAIRS へ 1 行足す(本テストはそのまま効く)。

// ★`?raw` で import すると Vitest は .css を空文字にする(css の処理が無効のため)。⇒ ファイルを直に読む。
const css = fs.readFileSync(path.resolve(__dirname, "../index.css"), "utf8");
const { light, dark } = parseThemeBlocks(css);

describe("計算の土台", () => {
  it("白と黒は 21:1、同じ色は 1:1", () => {
    expect(contrastRatio([0, 0, 100], [0, 0, 0])).toBeCloseTo(21, 5);
    expect(contrastRatio([210, 40, 50], [210, 40, 50])).toBeCloseTo(1, 5);
  });
  it("既知の値(Tailwind の slate-500 #64748b と白は 4.76)", () => {
    expect(contrastRatio([215.4, 16.3, 46.9], [0, 0, 100])).toBeCloseTo(4.76, 1);
  });
  it("HSL の 3 つ組を読む", () => {
    expect(parseHslTriple("222.2 84% 4.9%")).toEqual([222.2, 84, 4.9]);
    expect(parseHslTriple("0.5rem")).toBeNull();
  });
  it("index.css から両方の配色の変数を読めている(読めなければ以下の検査が空振りする)", () => {
    expect(Object.keys(light).length).toBeGreaterThan(50);
    expect(dark.background).not.toEqual(light.background);
  });
});

describe.each([
  ["明るい", light],
  ["暗い", dark],
] as const)("%s配色", (_name, vars) => {
  it.each(CONTRAST_PAIRS.map((p) => [p.fg, p.bg] as const))(
    "%s ／ %s が AA を満たす",
    (fg, bg) => {
      expect(vars[fg], `--${fg} が無い`).toBeDefined();
      expect(vars[bg], `--${bg} が無い`).toBeDefined();
      const ratio = contrastRatio(vars[fg], vars[bg]);
      expect(ratio, `${fg} / ${bg} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
    },
  );
});
