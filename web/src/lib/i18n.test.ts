import { afterEach, describe, expect, it } from "vitest";

import i18n from "./i18n";

// M51-01: i18n の初期化(fallbackLng ・初期の言語 ・<html lang> の追随)。
// ★テストのブラウザは日本語に揃えてある(src/test/setup-language.ts)。

afterEach(async () => {
  await i18n.changeLanguage("ja");
});

describe("i18n の初期化", () => {
  it("訳の欠けは英語へ落ちる(fallbackLng = en)", () => {
    expect(i18n.options.fallbackLng).toEqual(["en"]);
  });

  it("保存が無く、ブラウザが日本語なら日本語で始まり、<html lang> も ja", () => {
    expect(i18n.language).toBe("ja");
    expect(document.documentElement.lang).toBe("ja");
  });

  it("言語を替えると <html lang> が追随する", async () => {
    await i18n.changeLanguage("en");
    expect(document.documentElement.lang).toBe("en");
    await i18n.changeLanguage("ja");
    expect(document.documentElement.lang).toBe("ja");
  });
});
