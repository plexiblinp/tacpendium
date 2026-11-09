import { describe, expect, it } from "vitest";

import { SUPPORTED_LANGUAGES } from "@/lib/language";

import en from "./en.json";
import ja from "./ja.json";
import ko from "./ko.json";
import zhHans from "./zh-Hans.json";
import zhHant from "./zh-Hant.json";

// ロケールのキー集合が一致することを検証する(改善レーン F2。M51-03 で 5 言語へ)。
// fallbackLng="en"(M51-01 で "ja" から変えた)のため、ある言語に無いキーはその言語の設定でも英語が混在表示される。
// en に無いキーは、訳文の代わりにキーそのものが出る。
// 逆方向(ja に無いキー)はデッドキーとして蓄積するため、両方向を機械的に禁止する。基準は ja。
// キー追加時は必ず全ロケールへ同時に追加すること(中国語 ・韓国語は scripts/locale-merge.mjs を通す＝E-850)。

type Tree = { [key: string]: string | Tree };

const LOCALES: Readonly<Record<(typeof SUPPORTED_LANGUAGES)[number], Tree>> = {
  ja,
  en,
  "zh-Hans": zhHans,
  "zh-Hant": zhHant,
  ko,
};

/** M51-03 で足した 3 言語(全キーに訳文を持つ＝ja の空文字「サーバの文面を出す」を写さない)。 */
const ADDED: ReadonlyArray<keyof typeof LOCALES> = ["zh-Hans", "zh-Hant", "ko"];

function flatten(obj: Tree, prefix = ""): [string, string][] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === "object" && value !== null
      ? flatten(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, value] as [string, string]],
  );
}

const flat = Object.fromEntries(
  Object.entries(LOCALES).map(([lang, tree]) => [lang, new Map(flatten(tree))]),
) as Record<keyof typeof LOCALES, Map<string, string>>;

const jaKeys = [...flat.ja.keys()];

// 差し込みの名前({{x}})と Trans の部品(<x> ・</x> ・<x/>)の集合。
function names(value: string, re: RegExp): string {
  return [...new Set([...value.matchAll(re)].map((m) => m[1]))].sort().join(",");
}
const PLACEHOLDER = /\{\{\s*([\w.]+)\s*\}\}/g;
const TAG = /<\/?([A-Za-z][\w-]*)\s*\/?>/g;

/** 差し込みの基準の値(en。en が空なら ja＝controller.attack.*.subLabel 等)。 */
function referenceValue(key: string): string {
  const e = flat.en.get(key) ?? "";
  return e !== "" ? e : (flat.ja.get(key) ?? "");
}

describe("locales key parity", () => {
  it("ロケールの一覧は言語の一覧(lib/language の SUPPORTED_LANGUAGES)と同じ", () => {
    expect(Object.keys(LOCALES).sort()).toEqual([...SUPPORTED_LANGUAGES].sort());
  });

  it("基準(ja)の葉は 1,900 件を超える(陽性対照: 読めていない ・平らにできていないと 0 になる)", () => {
    expect(jaKeys.length).toBeGreaterThan(1900);
  });

  it.each(SUPPORTED_LANGUAGES.filter((l) => l !== "ja"))(
    "ja のキーはすべて %s に存在する(その言語の設定での英語 ・キー名の混在防止)",
    (lang) => {
      const missing = jaKeys.filter((k) => !flat[lang].has(k));
      expect(missing).toEqual([]);
    },
  );

  it.each(SUPPORTED_LANGUAGES.filter((l) => l !== "ja"))(
    "%s のキーはすべて ja に存在する(デッドキー蓄積防止)",
    (lang) => {
      const extra = [...flat[lang].keys()].filter((k) => !flat.ja.has(k));
      expect(extra).toEqual([]);
    },
  );
});

describe("M51-03 中国語 ・韓国語の訳文の形", () => {
  it.each(ADDED)("%s に空文字の値が無い(全キーに訳文)", (lang) => {
    const empty = [...flat[lang].entries()].filter(([, v]) => v === "").map(([k]) => k);
    expect(empty).toEqual([]);
  });

  it.each(ADDED)("%s の差し込みの名前({{x}})が基準と同じ", (lang) => {
    const diff = [...flat[lang].entries()]
      .filter(([k, v]) => names(v, PLACEHOLDER) !== names(referenceValue(k), PLACEHOLDER))
      .map(([k, v]) => `${k}: 基準 [${names(referenceValue(k), PLACEHOLDER)}] ／ ${lang} [${names(v, PLACEHOLDER)}]`);
    expect(diff).toEqual([]);
  });

  it.each(ADDED)("%s の Trans の部品(<x/> 等)が基準と同じ", (lang) => {
    const diff = [...flat[lang].entries()]
      .filter(([k, v]) => names(v, TAG) !== names(referenceValue(k), TAG))
      .map(([k, v]) => `${k}: 基準 [${names(referenceValue(k), TAG)}] ／ ${lang} [${names(v, TAG)}]`);
    expect(diff).toEqual([]);
  });

  it("陽性対照: 差し込み ・部品を持つ値が基準に在る(拾い方が壊れると 0 になる)", () => {
    const withPlaceholder = jaKeys.filter((k) => names(referenceValue(k), PLACEHOLDER) !== "");
    const withTag = jaKeys.filter((k) => names(referenceValue(k), TAG) !== "");
    expect(withPlaceholder.length).toBeGreaterThan(200);
    expect(withTag.length).toBeGreaterThan(5);
  });

  it("ja ・en の差し込みの名前も一致する(ja が空のキーを除く)", () => {
    const diff = jaKeys
      .filter((k) => (flat.ja.get(k) ?? "") !== "" && (flat.en.get(k) ?? "") !== "")
      .filter((k) => names(flat.ja.get(k) ?? "", PLACEHOLDER) !== names(flat.en.get(k) ?? "", PLACEHOLDER));
    expect(diff).toEqual([]);
  });

  it("言語名(settings.basic.language*)は全ロケールで各言語の自称", () => {
    const expected = {
      languageJa: "日本語",
      languageEn: "English",
      languageZhHans: "简体中文",
      languageZhHant: "繁體中文",
      languageKo: "한국어",
    };
    for (const lang of SUPPORTED_LANGUAGES) {
      for (const [key, name] of Object.entries(expected)) {
        expect(flat[lang].get(`settings.basic.${key}`), `${lang} の ${key}`).toBe(name);
      }
    }
  });

  it("複数形キー(_one ・_other 等)を使っていない(E-830)", () => {
    expect(jaKeys.filter((k) => /_(zero|one|two|few|many|other)$/.test(k))).toEqual([]);
  });
});
