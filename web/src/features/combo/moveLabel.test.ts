import { describe, expect, it } from "vitest";

import type { Move } from "@/features/moves/types";
import i18n from "@/lib/i18n";

import { deriveSpecialFamilies } from "./inputResolution";
import type { AliasLookup } from "./moveLabel";
import {
  NO_ALIAS,
  collapseStrengthToken,
  labelAria,
  recipeWord,
  resolveFamilyLabel,
  resolveMoveLabel,
} from "./moveLabel";

function mv(id: number, code: string, category: string, nameJa?: string): Move {
  return {
    id,
    characterId: 1,
    code,
    category,
    isAerial: false,
    setupOnly: false,
    isDerived: false,
    nameJa: nameJa ?? null,
  };
}

function lookupOf(entries: Record<number, string>): AliasLookup {
  return (id) => entries[id];
}

function family(moves: Move[], code: string) {
  const f = deriveSpecialFamilies(moves).find((x) => x.family === code);
  if (!f) throw new Error(`family ${code} not found`);
  return f;
}

describe("resolveMoveLabel(M44-04)", () => {
  const m = mv(10, "collarbone_breaker", "unique", "鎖骨割り");

  it("表記が在れば alias に入り、公式名は official に残る", () => {
    expect(resolveMoveLabel(m, lookupOf({ 10: "6MP" }))).toEqual({ official: "鎖骨割り", alias: "6MP" });
  });

  it("表記が無い技は alias が null(公式名＝nameJa だけ)", () => {
    expect(resolveMoveLabel(m, NO_ALIAS)).toEqual({ official: "鎖骨割り", alias: null });
  });

  it("nameJa も無ければ code(DES-004 §5.3 の最終段)", () => {
    const bare = mv(11, "mystery_move", "unique");
    expect(resolveMoveLabel(bare, NO_ALIAS)).toEqual({ official: "mystery_move", alias: null });
  });

  it("表記が公式名と同じ・空文字なら添えない(alias null)", () => {
    expect(resolveMoveLabel(m, lookupOf({ 10: "鎖骨割り" })).alias).toBeNull();
    expect(resolveMoveLabel(m, lookupOf({ 10: "" })).alias).toBeNull();
  });
});

describe("collapseStrengthToken", () => {
  it.each([
    ["236LP", "236P"],
    ["623HP", "623P"],
    ["[2]8MK", "[2]8K"],
    ["214P+P", "214P+P"],
    ["22P", "22P"],
  ])("%s → %s", (input, want) => {
    expect(collapseStrengthToken(input)).toBe(want);
  });
});

describe("resolveFamilyLabel(2026-09-23 開発者の選択)", () => {
  const RYU = [
    mv(30, "hadoken_light", "special", "弱波動拳"),
    mv(31, "hadoken_medium", "special", "中波動拳"),
    mv(32, "hadoken_heavy", "special", "強波動拳"),
    mv(33, "hadoken_od", "special", "OD波動拳"),
  ];

  it("弱中強の表記が強度を畳んで 1 つに揃えば、それを系統の表記にする", () => {
    const got = resolveFamilyLabel(
      family(RYU, "hadoken"),
      lookupOf({ 30: "236LP", 31: "236MP", 32: "236HP", 33: "236P+P" }),
    );
    expect(got).toEqual({ official: "波動拳", alias: "236P" });
  });

  it("揃わなければ表記を添えない(系統の公式名だけ)", () => {
    const got = resolveFamilyLabel(
      family(RYU, "hadoken"),
      lookupOf({ 30: "弱い飛び道具", 31: "236MP", 32: "236HP" }),
    );
    expect(got).toEqual({ official: "波動拳", alias: null });
  });

  it("1 技でも表記が無ければ表記を添えない", () => {
    const got = resolveFamilyLabel(
      family(RYU, "hadoken"),
      lookupOf({ 30: "236LP", 31: "236MP" }),
    );
    expect(got.alias).toBeNull();
  });

  it("★強度を持たない 1 技の系統は、表記を畳まずにそのまま出す(terry のラウンドウェイブ)", () => {
    const TERRY = [
      mv(60, "power_wave_light", "special", "弱パワーウェイブ"),
      mv(61, "power_wave_medium", "special", "中パワーウェイブ"),
      mv(62, "round_wave", "special", "ラウンドウェイブ"),
    ];
    const got = resolveFamilyLabel(family(TERRY, "round_wave"), lookupOf({ 62: "236HP" }));
    expect(got).toEqual({ official: "ラウンドウェイブ", alias: "236HP" });
  });

  it("★強度が 1 つしか無い系統も畳まない(在る表記をそのまま)", () => {
    const ONE = [mv(70, "lone_heavy", "special", "強ローン")];
    const got = resolveFamilyLabel(family(ONE, "lone"), lookupOf({ 70: "236HP" }));
    expect(got.alias).toBe("236HP");
  });

  it("表記が無ければ(既定が公式表記)いまのラベルと同一", () => {
    expect(resolveFamilyLabel(family(RYU, "hadoken"), NO_ALIAS)).toEqual({ official: "波動拳", alias: null });
  });
});

// ★M48-06(CHANGE-252): 開発者が見つけた「表記が出ない系統」の型を、今の規則のまま固定する。
//   ★3 例(rashid イーグル・スパイク ／ akuma 豪波動拳 ／ chun_li 百裂脚)は型 B＝プリセットに
//     変種の行が 1 つも無い。⇒ 規則(1)〜(3)のどれを変えても出ない。開発者は規則を変えないと決めた。
//   ★型 A＝行はあるのに規則で抑止される系統(OD しか持たない系統 ／ 一部の強度だけ行が無い系統)。
//     これも「今のまま」である。(件数は時点の値＝2026-09-27 の seed ・既定 numeric で 2 系統。
//     完了報告 `docs/progress/phase5/M48-06-completion-report.md` §3-3)
describe("resolveFamilyLabel: 表記が出ない型(M48-06)", () => {
  const AKUMA = [
    mv(80, "gou_hadoken_light", "special", "弱豪波動拳"),
    mv(81, "gou_hadoken_medium", "special", "中豪波動拳"),
    mv(82, "gou_hadoken_heavy", "special", "強豪波動拳"),
    mv(83, "gou_hadoken_od", "special", "OD豪波動拳"),
    mv(84, "gou_shoryuken_light", "special", "弱豪昇竜拳"),
    mv(85, "gou_shoryuken_medium", "special", "中豪昇竜拳"),
    mv(86, "gou_shoryuken_heavy", "special", "強豪昇竜拳"),
  ];
  // numeric の seed と同じ形: 豪波動拳の 4 変種は行が無く、豪昇竜拳は在る。
  const NUMERIC = lookupOf({ 84: "623LP", 85: "623MP", 86: "623HP" });

  it("★型 B: 変種の行が 1 つも無い系統は表記を添えない(公式名はそのまま)", () => {
    expect(resolveFamilyLabel(family(AKUMA, "gou_hadoken"), NUMERIC)).toEqual({
      official: "豪波動拳",
      alias: null,
    });
  });

  it("★対照: 同じ lookup で行の在る系統は従来どおり畳んだ表記が出る", () => {
    expect(resolveFamilyLabel(family(AKUMA, "gou_shoryuken"), NUMERIC)).toEqual({
      official: "豪昇竜拳",
      alias: "623P",
    });
  });

  it("★型 A: OD の変種しか持たない系統は、OD に行があっても表記を添えない", () => {
    // ★lily の実データの形(OD の行の表記が日本語名)。記法の表記("236K+K" 等)でも結果は同じである。
    const ONLY_OD = [mv(90, "condor_dive_follow_up_od", "special", "ODコンドルダイブ(派生)")];
    const fam = family(ONLY_OD, "condor_dive_follow_up");
    expect(fam.byVariant.plain).toEqual({ od: 90 });
    expect(resolveFamilyLabel(fam, lookupOf({ 90: "ODコンドルダイブ(派生)" })).alias).toBeNull();
    expect(resolveFamilyLabel(fam, lookupOf({ 90: "236K+K" })).alias).toBeNull();
  });

  it("★型 A: 強だけ行が無い系統は、弱・中の表記が揃っていても添えない", () => {
    const ED = [
      mv(95, "psycho_shoot_light", "special", "弱サイコシュート"),
      mv(96, "psycho_shoot_medium", "special", "中サイコシュート"),
      mv(97, "psycho_shoot_heavy", "special", "強サイコシュート"),
    ];
    expect(
      resolveFamilyLabel(family(ED, "psycho_shoot"), lookupOf({ 95: "6LP", 96: "6MP" })).alias,
    ).toBeNull();
  });
});

describe("見せ方の補助(M44-04 追補)", () => {
  it("読み上げ名は見える順の「公式名 表記」。表記が無ければ公式名だけ", () => {
    expect(labelAria({ official: "鎖骨割り", alias: "6MP" }, i18n.t)).toBe("鎖骨割り 6MP");
    expect(labelAria({ official: "鎖骨割り", alias: null }, i18n.t)).toBe("鎖骨割り");
  });

  it("上部のレシピ行の 1 語は表記だけ。表記が無ければ公式名", () => {
    expect(recipeWord({ official: "鎖骨割り", alias: "6MP" })).toBe("6MP");
    expect(recipeWord({ official: "上段二連撃", alias: null })).toBe("上段二連撃");
  });
});
