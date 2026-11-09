import { describe, expect, it } from "vitest";

import { pickAppUpdateHighlight } from "./highlight";

// M49-03 指示書 §5「表示」: 言語の選び方(画面の言語 → もう一方 → 無し)。
describe("pickAppUpdateHighlight", () => {
  const both = {
    highlightJa: "日本語の一言",
    highlightEn: "English highlight",
  };

  it("画面の言語の一言を選ぶ", () => {
    expect(pickAppUpdateHighlight(both, "ja")).toBe("日本語の一言");
    expect(pickAppUpdateHighlight(both, "en")).toBe("English highlight");
    expect(pickAppUpdateHighlight(both, "en-US")).toBe("English highlight");
  });

  it("M51-03: 中国語 ・韓国語は英語の一言(サーバは日英の 2 つだけ＝§9.4-2 (a) と揃えた)", () => {
    expect(pickAppUpdateHighlight(both, "zh-Hans")).toBe("English highlight");
    expect(pickAppUpdateHighlight(both, "zh-Hant")).toBe("English highlight");
    expect(pickAppUpdateHighlight(both, "ko")).toBe("English highlight");
    expect(pickAppUpdateHighlight({ highlightJa: "日本語だけ" }, "ko")).toBe("日本語だけ");
  });

  it("画面の言語の一言が無ければもう一方", () => {
    expect(pickAppUpdateHighlight({ highlightEn: "English only" }, "ja")).toBe(
      "English only",
    );
    expect(pickAppUpdateHighlight({ highlightJa: "日本語だけ" }, "en")).toBe(
      "日本語だけ",
    );
  });

  it("どちらも無ければ undefined(空文字も無いものと同じ)", () => {
    expect(pickAppUpdateHighlight({}, "ja")).toBeUndefined();
    expect(
      pickAppUpdateHighlight({ highlightJa: "", highlightEn: "" }, "en"),
    ).toBeUndefined();
  });

  it("言語が不明なら日本語を先に見る", () => {
    expect(pickAppUpdateHighlight(both, undefined)).toBe("日本語の一言");
    expect(pickAppUpdateHighlight(both, "fr")).toBe("日本語の一言");
  });
});
