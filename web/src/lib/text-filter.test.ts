import { describe, it, expect } from "vitest";

import {
  filterByText,
  filterByWordPrefix,
  matchesWordPrefix,
  normalizeForSearch,
} from "./text-filter";

interface Item {
  name: string;
}
const byName = (i: Item) => [i.name] as const;

const TAGS: Item[] = [
  { name: "起き攻め" },
  { name: "画面端" },
  { name: "SA3 締め" },
  { name: "ドライブラッシュ始動" },
  { name: "Corner Carry" },
];

describe("normalizeForSearch", () => {
  it("NFKC・trim・小文字化を掛ける", () => {
    expect(normalizeForSearch("  ＳＡ３  ")).toBe("sa3");
    expect(normalizeForSearch("ＡＢＣ")).toBe("abc");
    expect(normalizeForSearch("ｶﾀｶﾅ")).toBe("カタカナ");
  });
});

describe("filterByText", () => {
  it("検索語が空なら全件を返す", () => {
    expect(filterByText(TAGS, "", byName)).toHaveLength(TAGS.length);
  });

  it("★空白のみの検索語も「空」として全件を返す(TagSelector の trim 漏れの是正)", () => {
    expect(filterByText(TAGS, "   ", byName)).toHaveLength(TAGS.length);
  });

  it("前後に空白があっても一致する", () => {
    const got = filterByText(TAGS, "  画面端  ", byName);
    expect(got.map((t) => t.name)).toEqual(["画面端"]);
  });

  it("部分一致で引ける(前方一致ではない)", () => {
    const got = filterByText(TAGS, "攻め", byName);
    expect(got.map((t) => t.name)).toEqual(["起き攻め"]);
  });

  it("大文字小文字を区別しない", () => {
    expect(filterByText(TAGS, "corner", byName).map((t) => t.name)).toEqual([
      "Corner Carry",
    ]);
    expect(filterByText(TAGS, "CORNER", byName).map((t) => t.name)).toEqual([
      "Corner Carry",
    ]);
  });

  it("★全角で入力しても半角の値を引ける(NFKC)", () => {
    expect(filterByText(TAGS, "ＳＡ３", byName).map((t) => t.name)).toEqual([
      "SA3 締め",
    ]);
  });

  it("一致が無ければ 0 件を返す", () => {
    expect(filterByText(TAGS, "存在しないタグ", byName)).toHaveLength(0);
  });

  it("複数の検索対象のいずれかに一致すれば残る", () => {
    // ★汎用の性質の確認である。キャラ選択の本番経路は filterByWordPrefix(M48-07・下の describe)。
    const chars = [
      { nameJa: "リュウ", nameEn: "Ryu", code: "ryu" },
      { nameJa: "ケン", nameEn: "Ken", code: "ken" },
    ];
    const targets = (c: (typeof chars)[number]) =>
      [c.nameJa, c.nameEn, c.code] as const;

    expect(filterByText(chars, "リュ", targets).map((c) => c.code)).toEqual(["ryu"]);
    expect(filterByText(chars, "ryu", targets).map((c) => c.code)).toEqual(["ryu"]);
    expect(filterByText(chars, "Ryu", targets).map((c) => c.code)).toEqual(["ryu"]);
  });

  it("入力配列を破壊しない", () => {
    const before = [...TAGS];
    filterByText(TAGS, "端", byName);
    expect(TAGS).toEqual(before);
  });
});

// ---------------------------------------------------------------------------
// M48-07(CHANGE-255): キャラ選択の「語の先頭一致」
// ---------------------------------------------------------------------------
// ★seed(migrations/000003)の実在キャラから、先頭一致で結果が変わる組を選んだ。
const CHARS = [
  { nameJa: "リュウ", nameEn: "Ryu", code: "ryu" },
  { nameJa: "テリー", nameEn: "Terry", code: "terry" },
  { nameJa: "リリー", nameEn: "Lily", code: "lily" },
  { nameJa: "ジュリ", nameEn: "Juri", code: "juri" },
  { nameJa: "ルーク", nameEn: "Luke", code: "luke" },
  { nameJa: "ケン", nameEn: "Ken", code: "ken" },
  { nameJa: "C.ヴァイパー", nameEn: "C.Viper", code: "c_viper" },
  { nameJa: "ベガ", nameEn: "M. Bison", code: "m_bison" },
  { nameJa: "E.本田", nameEn: "E.Honda", code: "e_honda" },
  { nameJa: "ディージェイ", nameEn: "Dee Jay", code: "dee_jay" },
  { nameJa: "春麗", nameEn: "Chun-Li", code: "chun_li" },
];
const charTexts = (c: (typeof CHARS)[number]) =>
  [c.nameJa, c.nameEn, c.code] as const;
const codesFor = (q: string) =>
  filterByWordPrefix(CHARS, q, charTexts).map((c) => c.code);

describe("matchesWordPrefix", () => {
  it("先頭が一致すれば真・途中の一致は偽", () => {
    expect(matchesWordPrefix("ryu", "ry")).toBe(true);
    expect(matchesWordPrefix("terry", "ry")).toBe(false);
    expect(matchesWordPrefix("テリー", "リ")).toBe(false);
  });

  it("区切り(空白 . _ - ・)の後の語の先頭も一致とみなす", () => {
    expect(matchesWordPrefix("c_viper", "vip")).toBe(true);
    expect(matchesWordPrefix("C.ヴァイパー", "ヴァイ")).toBe(true);
    expect(matchesWordPrefix("M. Bison", "bis")).toBe(true);
    expect(matchesWordPrefix("Chun-Li", "li")).toBe(true);
    expect(matchesWordPrefix("ジャン・ポール", "ポー")).toBe(true);
  });

  it("空の検索語は常に真", () => {
    expect(matchesWordPrefix("ryu", "  ")).toBe(true);
  });
});

describe("filterByWordPrefix", () => {
  it("★「ry」で ryu が出て terry が出ない(D-1031 の報告そのもの)", () => {
    expect(codesFor("ry")).toEqual(["ryu"]);
  });

  it("★先頭が一致するキャラは今までどおり出る", () => {
    expect(codesFor("ryu")).toEqual(["ryu"]);
    expect(codesFor("ken")).toEqual(["ken"]);
    expect(codesFor("リュウ")).toEqual(["ryu"]);
    expect(codesFor("ter")).toEqual(["terry"]);
  });

  it("★日本語名も語の先頭一致(「リ」→ リュウ・リリーのみ。テリー・ジュリは出ない)", () => {
    expect(codesFor("リ")).toEqual(["ryu", "lily"]);
    expect(codesFor("ク")).toEqual([]);
  });

  it("★2 語目の先頭でも引ける(viper / ヴァイパー / bison / 本田 / jay / li)", () => {
    expect(codesFor("viper")).toEqual(["c_viper"]);
    expect(codesFor("ヴァイパー")).toEqual(["c_viper"]);
    expect(codesFor("bison")).toEqual(["m_bison"]);
    expect(codesFor("本田")).toEqual(["e_honda"]);
    expect(codesFor("jay")).toEqual(["dee_jay"]);
    expect(codesFor("li")).toEqual(["lily", "chun_li"]);
  });

  it("大文字小文字・全角を区別しない", () => {
    expect(codesFor("RY")).toEqual(["ryu"]);
    expect(codesFor("Ｒｙ")).toEqual(["ryu"]);
  });

  it("検索語が空(空白のみ)なら全件を元の順で返す", () => {
    expect(codesFor("  ")).toEqual(CHARS.map((c) => c.code));
  });

  it("★並び順は入力のまま(並べ替えない)", () => {
    expect(codesFor("l")).toEqual(["lily", "luke", "chun_li"]);
  });
});
