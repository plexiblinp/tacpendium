import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { MODIFIER_FLAGS } from "@/constants/modifier-flag";
import { PRESET_NAME_KEYS } from "@/features/preset/displayName";
import { VAL_DETAIL_KEYS } from "@/lib/api-error-message";
import type { AppLanguage } from "@/lib/language";

import en from "./en.json";
import ja from "./ja.json";
import ko from "./ko.json";
import zhHans from "./zh-Hans.json";
import zhHant from "./zh-Hant.json";

// M51-02a(followup `i18n-missing-key-not-detected`・指示書 §9.4-2 で開発者が「足す」を選んだ):
// コードが参照している訳のキーが ja.json ・en.json の両方に在ることを見る(M51-03 で 5 言語のロケールすべてへ)。
//
// ★なぜ要るか——キーが無いと、i18next は例外を出さずに**キーの文字列そのもの**を画面へ出す
//   (`fallbackLng` = en なので ja に無いキーは英語、en に無いキーはキー名)。
//   型検査もロケールのキー一致の検査(locales.test.ts。M51-03 で 5 言語)も、コードの側の参照は見ない。
//
// 拾い方: web/src のテスト以外の *.ts / *.tsx の**文字列リテラル**のうち、
//   「ロケールの最上位の名前空間 + . + 続き」の形のもの(例 "comboEditor.saveButton")。
//   ⇒ `t("…")` の引数だけでなく、キーの表(`*_LABEL_KEYS` 等)に書いたキーも拾う。
// ★拾えないもの(動的なキー): テンプレートリテラルで組み立てるキー(`errors.api.${code}` 等)・
//   変数を連結するキー。件数は下の「動的なキーの件数」で出力する(見えるようにするだけで、赤にはしない)。
// ★キーそのものではなくキーの「前置き」を書く箇所(例 "errors.val" を連結の頭に使う)は、
//   値がオブジェクトのキーとして在れば通す(葉でなくてよい)。

type Tree = { [key: string]: string | Tree };

// M51-03: 見るロケール(lib/language の SUPPORTED_LANGUAGES と同じ並び。一致は locales.test.ts が見る)。
// ★Record<AppLanguage, …> にして、言語を足したときにここを足し忘れると型検査で赤にする(レビュー 低-2)。
const LOCALES: Readonly<Record<AppLanguage, Tree>> = {
  ja: ja as Tree,
  en: en as Tree,
  "zh-Hans": zhHans as Tree,
  "zh-Hant": zhHant as Tree,
  ko: ko as Tree,
};

// ★vitest の cwd は web/ である(retired-words.test.ts と同じ前提)。
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.(test|spec)\./.test(e.name)) out.push(p);
  }
  return out;
}

const sources: Record<string, string> = Object.fromEntries(
  walk("src").map((p) => [p, readFileSync(p, "utf-8")]),
);

const NAMESPACES = Object.keys(ja);
const KEY_LITERAL = new RegExp(
  String.raw`["'](` + `(?:${NAMESPACES.join("|")})` + String.raw`(?:\.[A-Za-z0-9_-]+)+)["']`,
  "g",
);
const DYNAMIC_KEY = new RegExp(String.raw`\bt\(\s*` + "`" + `(?:${NAMESPACES.join("|")})\\.[^` + "`" + String.raw`]*\$\{`, "g");

function has(tree: Tree, key: string): boolean {
  let cur: string | Tree | undefined = tree;
  for (const part of key.split(".")) {
    if (typeof cur !== "object" || cur === null) return false;
    cur = cur[part];
  }
  return cur !== undefined;
}

function collect(): { refs: Map<string, string[]>; dynamic: number } {
  const refs = new Map<string, string[]>();
  let dynamic = 0;
  for (const [path, text] of Object.entries(sources)) {
    for (const m of text.matchAll(KEY_LITERAL)) {
      const list = refs.get(m[1]) ?? [];
      list.push(path);
      refs.set(m[1], list);
    }
    dynamic += [...text.matchAll(DYNAMIC_KEY)].length;
  }
  return { refs, dynamic };
}

describe("参照しているキーがロケールに在る(M51-02a)", () => {
  const { refs, dynamic } = collect();

  it("走査が空振りしていない(陽性対照: 既知のキーを拾っている)", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(300);
    expect(refs.has("common.cancel")).toBe(true);
    expect(refs.size).toBeGreaterThan(500);
  });

  // ★M51-03: 5 言語のロケールすべてを見る(旧＝ja ・en を名指しの 2 本)。
  it.each(Object.keys(LOCALES) as AppLanguage[])("%s に無いキーを参照していない", (lang) => {
    const missing = [...refs.entries()]
      .filter(([k]) => !has(LOCALES[lang], k))
      .map(([k, files]) => `${k}  <- ${[...new Set(files)].join(", ")}`);
    expect(missing).toEqual([]);
  });

  it("動的なキーの件数(情報。拾えない参照の数を見えるようにする)", () => {
    console.info(`[referenced-keys] 静的なキー ${refs.size} 種 ・動的なキー(t(\`…\${…}\`)) ${dynamic} 箇所`);
    expect(dynamic).toBeGreaterThanOrEqual(0);
  });
});

/** どれか 1 つのロケールに無いキーか(M51-03 で 5 言語へ)。 */
function inSomeLocaleMissing(key: string): boolean {
  return Object.values(LOCALES).some((tree) => !has(tree, key));
}

// レビュー 低-3: 文字列リテラルでは拾えない(組み立てる)キーのうち、表として持つものは全数を見る。
describe("組み立てるキーもロケールに在る(M51-02a)", () => {
  it("修飾フラグ(modifier.flag.<value>)", () => {
    const missing = MODIFIER_FLAGS.map((f) => f.labelKey).filter(inSomeLocaleMissing);
    expect(MODIFIER_FLAGS.length).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });

  it("組み込みプリセットの名前(preset.builtin.<code>.name・M51-02c)", () => {
    const missing = PRESET_NAME_KEYS.filter(inSomeLocaleMissing);
    expect(PRESET_NAME_KEYS.length).toBe(3);
    expect(missing).toEqual([]);
  });

  it("値を差し込む VAL-* の訳文(errors.valDetail.<code>.<variant>)", () => {
    const missing = VAL_DETAIL_KEYS.filter(inSomeLocaleMissing);
    expect(VAL_DETAIL_KEYS.length).toBeGreaterThan(10);
    expect(missing).toEqual([]);
  });
});

