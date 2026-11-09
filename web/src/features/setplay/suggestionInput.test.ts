import { describe, expect, it } from "vitest";

import { parseIntInRange, suggestionKey } from "./suggestionInput";
import type { SetplaySuggestion } from "./types";

describe("parseIntInRange", () => {
  it("範囲の両端の整数を採る", () => {
    expect(parseIntInRange("1", 1, 13)).toBe(1);
    expect(parseIntInRange("13", 1, 13)).toBe(13);
  });

  it("範囲の外は null", () => {
    expect(parseIntInRange("0", 1, 13)).toBeNull();
    expect(parseIntInRange("14", 1, 13)).toBeNull();
  });

  it("上限を省くと大きな数も採る", () => {
    expect(parseIntInRange("9999", 0)).toBe(9999);
  });

  it("前後の空白は無視する", () => {
    expect(parseIntInRange("  7 ", 0)).toBe(7);
  });

  it.each(["", " ", "1.5", "-1", "+3", "1e2", "abc", "３"])("整数の文字列でない %j は null", (text) => {
    expect(parseIntInRange(text, 0)).toBeNull();
  });
});

describe("suggestionKey", () => {
  const s = {
    steps: [
      { moveId: 10, code: "a", role: "filler", counted: true },
      { moveId: 11, code: "b", role: "target", counted: true },
    ],
    n: 4,
  } as SetplaySuggestion;

  it("レシピの技の ID の列と N から作る", () => {
    expect(suggestionKey(s, null)).toBe("10-11#4");
  });

  it("安全飛びの種類があれば前に付ける(同じレシピでも別のキー)", () => {
    expect(suggestionKey(s, "f5")).toBe("f5:10-11#4");
    expect(suggestionKey(s, "true")).not.toBe(suggestionKey(s, null));
  });
});
