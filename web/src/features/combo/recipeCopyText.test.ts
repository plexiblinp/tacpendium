import { describe, expect, it } from "vitest";

import en from "@/locales/en.json";
import type { Translate } from "@/lib/translate";
import { jaLabel } from "@/test/ja-label";

import {
  RECIPE_COPY_DEFAULT_OPTIONS,
  buildComboCopyText,
  buildSetupCopyText,
  type RecipeCopyCombo,
  type RecipeCopyOptions,
} from "./recipeCopyText";

/** en.json を引く(jaLabel と同じ形)。 */
const enLabel: Translate = (key) => {
  let cur: unknown = en;
  for (const part of key.split(".")) {
    if (typeof cur !== "object" || cur === null) return key;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === "string" ? cur : key;
};

const RECIPE = "2MP > 2MP {目押し} > 236HP > 236236P (SA1)";

const FULL: RecipeCopyCombo = {
  position: "mid_screen",
  opponentStance: "standing",
  hitType: "normal",
  damage: 2100,
  driveDamage: -1.5,
  saGaugeConsumed: 1,
  driveGaugeConsumed: 2,
  knockdownAdvantage: 32,
  memo: "端なら SA3 に変える",
};

const ALL: RecipeCopyOptions = { situation: true, numbers: true, memo: true };

function combo(options: RecipeCopyOptions, c: RecipeCopyCombo = FULL, t: Translate = jaLabel) {
  return buildComboCopyText({ combo: c, recipe: RECIPE, characterName: "リュウ", options, t });
}

describe("buildComboCopyText", () => {
  it("既定はレシピ 1 行だけ(生の文字列のまま・波括弧を残す)", () => {
    expect(combo(RECIPE_COPY_DEFAULT_OPTIONS)).toBe(RECIPE);
  });

  it("全部チェック＝キャラ ・状況 → レシピ → 数値 → 備考の順", () => {
    expect(combo(ALL)).toBe(
      [
        "リュウ ／ 画面中央 ／ 立ち ／ 通常",
        RECIPE,
        "ダメージ 2100 ／ ドライブダメージ -1.5 削り ／ SAゲージ消費 1 ／ ドライブゲージ消費 2 ／ 有利フレーム +32F",
        "端なら SA3 に変える",
      ].join("\n"),
    );
  });

  it("3 つのチェックの 8 通りで、チェックした行だけが出る", () => {
    for (const situation of [false, true]) {
      for (const numbers of [false, true]) {
        for (const memo of [false, true]) {
          const lines = combo({ situation, numbers, memo })!.split("\n");
          expect(lines.length).toBe(1 + Number(situation) + Number(numbers) + Number(memo));
          expect(lines[Number(situation)]).toBe(RECIPE);
          expect(lines.some((l) => l.startsWith("リュウ"))).toBe(situation);
          expect(lines.some((l) => l.startsWith("ダメージ"))).toBe(numbers);
          expect(lines.includes("端なら SA3 に変える")).toBe(memo);
        }
      }
    }
  });

  it("値が空の項目は出さない(不問 ・未入力 ・ゲージ消費 0)。全部空なら行ごと出さない", () => {
    const sparse: RecipeCopyCombo = {
      position: undefined,
      opponentStance: "any",
      hitType: "punish_counter",
      damage: 1450,
      driveDamage: undefined,
      saGaugeConsumed: 0,
      driveGaugeConsumed: 0,
      knockdownAdvantage: 18,
      memo: "   ",
    };
    expect(combo(ALL, sparse)).toBe(
      ["リュウ ／ パニッシュカウンター", RECIPE, "ダメージ 1450 ／ 有利フレーム +18F"].join("\n"),
    );
    const empty: RecipeCopyCombo = {};
    expect(
      buildComboCopyText({ combo: empty, recipe: RECIPE, characterName: "", options: ALL, t: jaLabel }),
    ).toBe(RECIPE);
  });

  it("備考がちょうど「-」1 文字でも写す(「-」で落とすのは整形関数の戻り値だけ)", () => {
    expect(combo({ situation: false, numbers: false, memo: true }, { memo: "-" })).toBe(`${RECIPE}\n-`);
  });

  it("ダメージ ・有利フレームは 0 でも出す", () => {
    const zero: RecipeCopyCombo = { damage: 0, knockdownAdvantage: 0 };
    expect(combo({ situation: false, numbers: true, memo: false }, zero)).toBe(
      `${RECIPE}\nダメージ 0 ／ 有利フレーム +0F`,
    );
  });

  it("表記は渡された文字列のまま(プリセットごとに違う文字列がそのまま入る)", () => {
    const srk = "cr.MP > cr.MP {目押し} > HP Hadoken";
    expect(
      buildComboCopyText({
        combo: FULL,
        recipe: srk,
        characterName: "リュウ",
        options: RECIPE_COPY_DEFAULT_OPTIONS,
        t: jaLabel,
      }),
    ).toBe(srk);
  });

  it("英語の画面ではラベル ・区切りが英語になる", () => {
    expect(combo(ALL, FULL, enLabel)).toBe(
      [
        "リュウ / Mid-screen / Standing / Normal",
        RECIPE,
        "Damage 2100 / Drive damage -1.5 drained / SA gauge consumed 1 / Drive gauge consumed 2 / Knockdown advantage +32F",
        "端なら SA3 に変える",
      ].join("\n"),
    );
  });

  it("レシピが空なら null(口を押せなくする)", () => {
    for (const recipe of ["", "  ", null, undefined]) {
      expect(
        buildComboCopyText({ combo: FULL, recipe, characterName: "リュウ", options: ALL, t: jaLabel }),
      ).toBeNull();
    }
  });
});

describe("buildSetupCopyText", () => {
  const setup = { defaultRecipe: "5MP > 前ステップ > 2MP", description: "起き上がりに 2MP の持続 3F 目が重なる" };

  it("既定はレシピだけ", () => {
    expect(
      buildSetupCopyText({
        setup,
        parentCombo: FULL,
        characterName: "リュウ",
        options: RECIPE_COPY_DEFAULT_OPTIONS,
        t: jaLabel,
      }),
    ).toBe(setup.defaultRecipe);
  });

  it("全部チェック＝親のコンボの状況 ・有利フレームだけ ・セットプレイの説明", () => {
    expect(
      buildSetupCopyText({ setup, parentCombo: FULL, characterName: "リュウ", options: ALL, t: jaLabel }),
    ).toBe(
      [
        "リュウ ／ 画面中央 ／ 立ち ／ 通常",
        setup.defaultRecipe,
        "有利フレーム +32F",
        setup.description,
      ].join("\n"),
    );
  });

  it("親が無い ・説明が無いときはその行を出さない。レシピが空なら null", () => {
    expect(
      buildSetupCopyText({
        setup: { defaultRecipe: setup.defaultRecipe, description: null },
        parentCombo: null,
        characterName: "リュウ",
        options: ALL,
        t: jaLabel,
      }),
    ).toBe(setup.defaultRecipe);
    expect(
      buildSetupCopyText({
        setup: { defaultRecipe: "", description: "x" },
        parentCombo: FULL,
        characterName: "リュウ",
        options: ALL,
        t: jaLabel,
      }),
    ).toBeNull();
  });
});
