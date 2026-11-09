import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  applyHtmlLang,
  DEFAULT_LANGUAGE,
  detectLanguage,
  LANGUAGE_META,
  loadStoredLanguage,
  normalizeLanguage,
  resolveInitialLanguage,
  selectLanguage,
  SUPPORTED_LANGUAGES,
  UI_LANGUAGE_STORAGE_KEY,
  usesEnglishDataNames,
} from "./language";

// M51-01: 言語の保存 ・推定 ・フォールバック ・<html lang>(DES-002 §5.4)。

function stubNavigatorLanguages(languages: string[], language = languages[0] ?? "") {
  vi.spyOn(window.navigator, "languages", "get").mockReturnValue(languages);
  vi.spyOn(window.navigator, "language", "get").mockReturnValue(language);
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("detectLanguage(ブラウザの言語からの推定)", () => {
  it.each([
    [["ja-JP"], "ja"],
    [["en-US"], "en"],
    [["zh-CN"], "zh-Hans"],
    [["fr-FR"], "en"],
    [[], "en"],
  ])("%j → %s", (languages, expected) => {
    expect(detectLanguage(languages)).toBe(expected);
  });

  it("先頭から見て、対応する言語の最初のものを採る", () => {
    expect(detectLanguage(["zh-CN", "ko-KR", "ja", "en"])).toBe("zh-Hans");
    expect(detectLanguage(["fr-FR", "ko-KR", "ja", "en"])).toBe("ko");
    expect(detectLanguage(["fr-FR", "en-GB", "ja-JP"])).toBe("en");
  });

  it("undefined(navigator が無い)も英語", () => {
    expect(detectLanguage(undefined)).toBe("en");
  });

  it("未対応の言語の行き先は英語(fallbackLng と同じ値)", () => {
    expect(DEFAULT_LANGUAGE).toBe("en");
  });
});

describe("normalizeLanguage", () => {
  it.each([
    ["ja", "ja"],
    ["ja-JP", "ja"],
    ["EN-us", "en"],
    ["en_GB", "en"],
    ["fr-FR", null],
    ["", null],
    [42, null],
    [null, null],
  ])("%j → %j", (value, expected) => {
    expect(normalizeLanguage(value)).toBe(expected);
  });
});

describe("保存(ui-language-v1)", () => {
  it("selectLanguage は切り替えと同時に保存する", () => {
    const changeLanguage = vi.fn();
    selectLanguage({ changeLanguage }, "en");
    expect(changeLanguage).toHaveBeenCalledWith("en");
    expect(JSON.parse(localStorage.getItem(UI_LANGUAGE_STORAGE_KEY) ?? "null")).toBe("en");
    expect(loadStoredLanguage()).toBe("en");
  });

  it("保存した言語はブラウザの言語より優先する", () => {
    stubNavigatorLanguages(["ja-JP"]);
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, JSON.stringify("en"));
    expect(resolveInitialLanguage()).toBe("en");
  });

  it("保存が無ければブラウザの言語から推定する", () => {
    stubNavigatorLanguages(["en-US", "en"]);
    expect(resolveInitialLanguage()).toBe("en");
    stubNavigatorLanguages(["ja-JP", "ja"]);
    expect(resolveInitialLanguage()).toBe("ja");
  });

  it("壊れた値(JSON でない)は保存が無いものとして扱う", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    stubNavigatorLanguages(["ja-JP"]);
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, "{not json");
    expect(loadStoredLanguage()).toBeNull();
    expect(resolveInitialLanguage()).toBe("ja");
  });

  it("対応しない値(fr 等)・文字列でない値も保存が無いものとして扱う", () => {
    stubNavigatorLanguages(["fr-FR"]);
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, JSON.stringify("fr"));
    expect(resolveInitialLanguage()).toBe("en");
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, JSON.stringify(1));
    expect(resolveInitialLanguage()).toBe("en");
  });

  it("navigator.languages が空なら navigator.language を見る", () => {
    stubNavigatorLanguages([], "ja-JP");
    expect(resolveInitialLanguage()).toBe("ja");
  });
});

describe("applyHtmlLang", () => {
  it("<html lang> を言語に合わせる(地域つきの値は寄せる・未対応は英語)", () => {
    applyHtmlLang("en");
    expect(document.documentElement.lang).toBe("en");
    applyHtmlLang("ja-JP");
    expect(document.documentElement.lang).toBe("ja");
    applyHtmlLang("fr-FR");
    expect(document.documentElement.lang).toBe("en");
  });

  it("M51-03: 中国語は簡体 ・繁体を分けたコード、韓国語は ko(<html lang> がそのまま字形の手がかりになる)", () => {
    applyHtmlLang("zh-CN");
    expect(document.documentElement.lang).toBe("zh-Hans");
    applyHtmlLang("zh-TW");
    expect(document.documentElement.lang).toBe("zh-Hant");
    applyHtmlLang("ko-KR");
    expect(document.documentElement.lang).toBe("ko");
  });
});

// M51-03: 中国語(簡体 ・繁体)・韓国語の推定(指示書 §3.3-3 の対応表)。
describe("M51-03 中国語 ・韓国語の推定(normalizeLanguage)", () => {
  it.each([
    ["zh-CN", "zh-Hans"],
    ["zh-SG", "zh-Hans"],
    ["zh-MY", "zh-Hans"],
    ["zh-Hans", "zh-Hans"],
    ["zh-hans-cn", "zh-Hans"],
    ["zh_CN", "zh-Hans"],
    ["zh", "zh-Hans"],
    ["zh-TW", "zh-Hant"],
    ["zh-HK", "zh-Hant"],
    ["zh-MO", "zh-Hant"],
    ["zh-Hant", "zh-Hant"],
    ["ZH-HANT-TW", "zh-Hant"],
    ["zh-Hant-HK", "zh-Hant"],
    ["zh-Hans-HK", "zh-Hans"],
    ["ko", "ko"],
    ["ko-KR", "ko"],
    ["KO-kr", "ko"],
    ["kok", null],
    ["zhx", null],
  ])("%j → %j", (value, expected) => {
    expect(normalizeLanguage(value)).toBe(expected);
  });

  it("対応する言語はすべて自分自身へ寄る(保存値の往復で変わらない)", () => {
    for (const lang of SUPPORTED_LANGUAGES) expect(normalizeLanguage(lang)).toBe(lang);
  });
});

describe("M51-03 保存の読み取り(5 言語)", () => {
  it.each(["ja", "en", "zh-Hans", "zh-Hant", "ko"])("保存した %s はブラウザの言語より優先する", (lang) => {
    stubNavigatorLanguages(["fr-FR"]);
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, JSON.stringify(lang));
    expect(loadStoredLanguage()).toBe(lang);
    expect(resolveInitialLanguage()).toBe(lang);
  });

  it("selectLanguage は正規の綴りで保存する", () => {
    const changeLanguage = vi.fn();
    selectLanguage({ changeLanguage }, "zh-Hant");
    expect(changeLanguage).toHaveBeenCalledWith("zh-Hant");
    expect(JSON.parse(localStorage.getItem(UI_LANGUAGE_STORAGE_KEY) ?? "null")).toBe("zh-Hant");
  });
});

describe("M51-03 LANGUAGE_META ・usesEnglishDataNames", () => {
  it("一覧の全言語に表の行がある(選択肢 ・バッジ ・名前のキー)", () => {
    expect(Object.keys(LANGUAGE_META).sort()).toEqual([...SUPPORTED_LANGUAGES].sort());
  });

  it.each([
    ["ja", false],
    ["ja-JP", false],
    ["en", true],
    ["zh-Hans", true],
    ["zh-TW", true],
    ["ko-KR", true],
    [undefined, false],
    ["fr", false],
  ])("%j → %j(中国語 ・韓国語は英語の名前＝§9.4-2 (a)。言語が無い ・未対応は従来どおり日本語)", (lang, expected) => {
    expect(usesEnglishDataNames(lang)).toBe(expected);
  });
});
