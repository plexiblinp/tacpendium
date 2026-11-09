import { describe, expect, it } from "vitest";

import ko from "./ko.json";
import zhHans from "./zh-Hans.json";
import zhHant from "./zh-Hant.json";

// M51-03(指示書 §4.4 (b)): 中国語(簡体 ・繁体)・韓国語のロケールに、かな(ひらがな ・カタカナ)が混ざらない。
//
// ★日本語の写し忘れの見張りである。中国語は漢字が日本語と重なるため漢字では見ない(no-japanese-in-en とは違う)。
//   かな(U+3040–30FF。長音符「ー」・中黒「・」を含む。ほかにカタカナの拡張 ・半角カタカナ)を見る。
// ★例外が要る値は下の表で持つ(理由必須)。言語名「日本語」は漢字だけなので例外は要らない。

type Tree = { [key: string]: string | Tree };

// ★M51-03 レビュー 低-1: カタカナの拡張(U+31F0–31FF)と半角カタカナ(U+FF66–FF9F)も拾う。
const KANA = /[぀-ヿㇰ-ㇿｦ-ﾟ]/;

/** 意図してかなを持つ値(キー → 理由)。★足すときは理由を必ず添えること。 */
const ALLOWED: ReadonlyArray<{ key: string; reason: string }> = [];

const ALLOWED_KEYS = new Set(ALLOWED.map((a) => a.key));

function flatten(obj: Tree, prefix = ""): [string, string][] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === "object" && value !== null
      ? flatten(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, value] as [string, string]],
  );
}

const TARGETS: ReadonlyArray<[string, Tree]> = [
  ["zh-Hans", zhHans],
  ["zh-Hant", zhHant],
  ["ko", ko],
];

describe("中国語 ・韓国語のロケールにかなが出ない(M51-03)", () => {
  it("陽性対照: かなの判定は日本語の語に当たり、中国語 ・韓国語の語には当たらない", () => {
    expect(KANA.test("コンボ")).toBe(true);
    expect(KANA.test("ひらがな")).toBe(true);
    expect(KANA.test("A・B")).toBe(true);
    expect(KANA.test("ｺﾝﾎﾞ")).toBe(true);
    expect(KANA.test("ㇰ")).toBe(true);
    expect(KANA.test("连招列表")).toBe(false);
    expect(KANA.test("連段列表")).toBe(false);
    expect(KANA.test("콤보 목록")).toBe(false);
    expect(KANA.test("日本語")).toBe(false);
  });

  it.each(TARGETS)("%s: 1,900 件を超える値を読めている", (_lang, tree) => {
    expect(flatten(tree).length).toBeGreaterThan(1900);
  });

  it.each(TARGETS)("%s: 例外の表の外にかなを含む値が無い", (_lang, tree) => {
    const hits = flatten(tree)
      .filter(([k, v]) => KANA.test(v) && !ALLOWED_KEYS.has(k))
      .map(([k, v]) => `${k} = ${JSON.stringify(v)}`);
    expect(hits).toEqual([]);
  });

  it("例外の表のキーには理由がある", () => {
    for (const a of ALLOWED) expect(a.reason.length).toBeGreaterThan(0);
  });
});
