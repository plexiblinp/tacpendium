import { describe, expect, it } from "vitest";

// ★M51-02c: スキーマの `{ error }` の文言は i18next の既定のインスタンスから引く(schema.ts の注記)。
import "@/lib/i18n";

import { parseComboForm } from "./schema";

// ★★M53-08: zod 3 → 4 の上げで、検証の振る舞いが変わらないことを固める表(指示書 §4.2)。
//
// ★期待は「あるべき姿」ではなく、**上げる前の zod 3.25.76 で回して観測した値**である
//   (playbook §4.28 規約 6)。⇒ 望ましくない振る舞い(例＝範囲の無い欄が 1e20 を通す)も、
//   そのまま固めてある。変えるかは別の手番で決める(指示書 §9.4-2・開発者の決定＝変えない)。
//   ★ただし下の 2 行(+Infinity)だけは zod 4 の値である(次の段落)。
// ★列は「通るか」「issue の path(ComboEditor と同じ `path.map(String).join(".")`)」
//   「message(画面に出る文言・逐語)」。issue の code は画面が読まないため見ない。
// ★入口は parseComboForm(ComboEditor.onSave が呼ぶもの)であり、スキーマを直接は叩かない。
// ★zod の既定の英語の文言も逐語で入っている。⇒ v4 で既定の文言が変わると、この表が赤になる。
//
// ★★例外は 2 行だけ(下の「★M53-08 で変わった」)＝+Infinity の 2 行。zod 4 の z.number() は有限でない値を
//   必ず落とすため、zod 3 の振る舞いへ戻すには z.number() を捨てて数値の判定を自前で書き直すことになる。
//   **開発者が zod 4 の振る舞いを受け入れた**(2026-10-31・指示書 §9.3-2 の撤退条件に当たって問うた)。
//   画面からは届かない入力である(ComboEditor の parseOptInt / parseOptFloat が有限でない値を null にする)。
//
// 推測: 表の置き場・名前・体裁は製造の判断(指示書 §9.2)。

type Expected = "PASS" | Array<[path: string, message: string]>;
const PASS = "PASS" as const;

const BASE = {
  characterId: 1,
  isDraft: false,
  damage: 1000,
  knockdownAdvantage: 30,
  steps: [{ stepOrder: 1, moveId: null }],
};
const DRAFT = { characterId: 1, isDraft: true, steps: [{ stepOrder: 1, moveId: null }] };
const omit = (o: Record<string, unknown>, k: string) => {
  const c = { ...o };
  delete c[k];
  return c;
};
const s = (n: number) => "a".repeat(n);
const COMBO_CASES: Array<[name: string, input: unknown, expected: Expected]> = [
  ["本登録の最小", BASE, PASS],
  ["仮登録の最小(damage 無し)", DRAFT, PASS],
  ["仮登録 damage null", { ...DRAFT, damage: null }, PASS],
  ["本登録 damage null", { ...BASE, damage: null }, [["damage", "本登録では入力が必要です"]]],
  ["本登録 damage undefined", { ...BASE, damage: undefined }, [["damage", "本登録では入力が必要です"]]],
  ["本登録 damage キー無し", omit(BASE, "damage"), [["damage", "本登録では入力が必要です"]]],
  ["本登録 knockdownAdvantage null", { ...BASE, knockdownAdvantage: null }, [["knockdownAdvantage", "本登録では入力が必要です"]]],
  ["本登録 knockdownAdvantage キー無し", omit(BASE, "knockdownAdvantage"), [["knockdownAdvantage", "本登録では入力が必要です"]]],
  ["本登録 必須 2 欄とも null", { ...BASE, damage: null, knockdownAdvantage: null }, [["damage", "本登録では入力が必要です"], ["knockdownAdvantage", "本登録では入力が必要です"]]],
  ["damage 0(下限)", { ...BASE, damage: 0 }, PASS],
  ["damage -1", { ...BASE, damage: -1 }, [["damage", "0以上の値を入力してください"]]],
  ["damage 99999(上限)", { ...BASE, damage: 99999 }, PASS],
  ["damage 100000", { ...BASE, damage: 100000 }, [["damage", "99999以下の値を入力してください"]]],
  ["damage 1.5", { ...BASE, damage: 1.5 }, [["damage", "Expected integer, received float"]]],
  ["damage 1e20", { ...BASE, damage: 1e20 }, [["damage", "99999以下の値を入力してください"]]],
  // ★M53-08 で変わった(開発者の決定)。zod 3＝[int の文言, "99999以下の値を入力してください"] の 2 件。
  ["damage Infinity", { ...BASE, damage: Infinity }, [["damage", "Invalid input: expected number, received Infinity"]]],
  ["damage NaN", { ...BASE, damage: NaN }, [["damage", "Expected number, received nan"]]],
  ["damage 文字列", { ...BASE, damage: "100" }, [["damage", "Expected number, received string"]]],
  ["仮登録 damage -1", { ...DRAFT, damage: -1 }, [["damage", "0以上の値を入力してください"]]],
  ["knockdownAdvantage -601", { ...BASE, knockdownAdvantage: -601 }, [["knockdownAdvantage", "-600以上の値を入力してください"]]],
  ["knockdownAdvantage 601", { ...BASE, knockdownAdvantage: 601 }, [["knockdownAdvantage", "600以下の値を入力してください"]]],
  ["knockdownAdvantage -600(下限)", { ...BASE, knockdownAdvantage: -600 }, PASS],
  ["startPositionMass 160(上限)", { ...BASE, startPositionMass: 160 }, PASS],
  ["startPositionMass 161", { ...BASE, startPositionMass: 161 }, [["startPositionMass", "160以下の値を入力してください"]]],
  ["startPositionMass -1", { ...BASE, startPositionMass: -1 }, [["startPositionMass", "0以上の値を入力してください"]]],
  ["carryDistanceMass 161", { ...BASE, carryDistanceMass: 161 }, [["carryDistanceMass", "160以下の値を入力してください"]]],
  ["driveAvailableAtStart 2.5", { ...BASE, driveAvailableAtStart: 2.5 }, PASS],
  ["driveAvailableAtStart 6.5", { ...BASE, driveAvailableAtStart: 6.5 }, [["driveAvailableAtStart", "6以下の値を入力してください"]]],
  ["driveAvailableAtStart -0.5", { ...BASE, driveAvailableAtStart: -0.5 }, [["driveAvailableAtStart", "0以上の値を入力してください"]]],
  ["driveAvailableAtStart null", { ...BASE, driveAvailableAtStart: null }, PASS],
  ["saAvailableAtStart 3(上限)", { ...BASE, saAvailableAtStart: 3 }, PASS],
  ["saAvailableAtStart 4", { ...BASE, saAvailableAtStart: 4 }, [["saAvailableAtStart", "3以下の値を入力してください"]]],
  ["saAvailableAtStart 1.5", { ...BASE, saAvailableAtStart: 1.5 }, [["saAvailableAtStart", "Expected integer, received float"]]],
  ["driveDamage -6(下限)", { ...BASE, driveDamage: -6 }, PASS],
  ["driveDamage -6.5", { ...BASE, driveDamage: -6.5 }, [["driveDamage", "-6以上の値を入力してください"]]],
  ["driveDamage 6.5", { ...BASE, driveDamage: 6.5 }, [["driveDamage", "6以下の値を入力してください"]]],
  ["saGaugeConsumed 99(範囲なし)", { ...BASE, saGaugeConsumed: 99 }, PASS],
  ["saGaugeConsumed 1.5", { ...BASE, saGaugeConsumed: 1.5 }, [["saGaugeConsumed", "Expected integer, received float"]]],
  ["saGaugeConsumed 1e20", { ...BASE, saGaugeConsumed: 1e20 }, PASS],
  ["driveGaugeConsumed 99.5(範囲なし)", { ...BASE, driveGaugeConsumed: 99.5 }, PASS],
  // ★M53-08 で変わった(開発者の決定)。zod 3＝通っていた(範囲なしの欄)。
  ["driveGaugeConsumed Infinity", { ...BASE, driveGaugeConsumed: Infinity }, [["driveGaugeConsumed", "Invalid input: expected number, received Infinity"]]],
  ["position 空文字", { ...BASE, position: "" }, [["position", "String must contain at least 1 character(s)"]]],
  ["position null", { ...BASE, position: null }, PASS],
  ["position 値あり", { ...BASE, position: "corner" }, PASS],
  ["opponentStance 空文字", { ...BASE, opponentStance: "" }, [["opponentStance", "String must contain at least 1 character(s)"]]],
  ["hitType 空文字", { ...BASE, hitType: "" }, [["hitType", "String must contain at least 1 character(s)"]]],
  ["opponentSize 空文字", { ...BASE, opponentSize: "" }, [["opponentSize", "String must contain at least 1 character(s)"]]],
  ["memo 2000 字(上限)", { ...BASE, memo: s(2000) }, PASS],
  ["memo 2001 字", { ...BASE, memo: s(2001) }, [["memo", "String must contain at most 2000 character(s)"]]],
  ["link 2001 字", { ...BASE, link: s(2001) }, [["link", "String must contain at most 2000 character(s)"]]],
  ["videoPath 2001 字", { ...BASE, videoPath: s(2001) }, [["videoPath", "String must contain at most 2000 character(s)"]]],
  ["imagePath 2001 字", { ...BASE, imagePath: s(2001) }, [["imagePath", "String must contain at most 2000 character(s)"]]],
  ["memo 数値", { ...BASE, memo: 1 }, [["memo", "Expected string, received number"]]],
  ["steps 空", { ...BASE, steps: [] }, [["steps", "レシピを 1 ステップ以上入力してください"]]],
  ["仮登録 steps 空", { ...DRAFT, steps: [] }, [["steps", "レシピを 1 ステップ以上入力してください"]]],
  ["steps キー無し", omit(BASE, "steps"), [["steps", "Required"]]],
  ["steps moveId 0", { ...BASE, steps: [{ stepOrder: 1, moveId: 0 }] }, [["steps.0.moveId", "Number must be greater than 0"]]],
  ["steps moveId 5", { ...BASE, steps: [{ stepOrder: 1, moveId: 5 }] }, PASS],
  ["steps stepOrder -1", { ...BASE, steps: [{ stepOrder: -1, moveId: null }] }, [["steps.0.stepOrder", "Number must be greater than or equal to 0"]]],
  ["steps stepOrder 1.5", { ...BASE, steps: [{ stepOrder: 1.5, moveId: null }] }, [["steps.0.stepOrder", "Expected integer, received float"]]],
  ["steps 2 本目の moveId -1", { ...BASE, steps: [{ stepOrder: 1, moveId: null }, { stepOrder: 2, moveId: -1 }] }, [["steps.1.moveId", "Number must be greater than 0"]]],
  ["modifiers.notes 200 字(上限)", { ...BASE, steps: [{ stepOrder: 1, moveId: null, modifiers: { notes: s(200) } }] }, PASS],
  ["modifiers.notes 201 字", { ...BASE, steps: [{ stepOrder: 1, moveId: null, modifiers: { notes: s(201) } }] }, [["steps.0.modifiers.notes", "String must contain at most 200 character(s)"]]],
  ["modifiers.flags 配列でない", { ...BASE, steps: [{ stepOrder: 1, moveId: null, modifiers: { flags: "x" } }] }, [["steps.0.modifiers.flags", "Expected array, received string"]]],
  ["modifiers.flags 文字列の配列", { ...BASE, steps: [{ stepOrder: 1, moveId: null, modifiers: { flags: ["drc"] } }] }, PASS],
  ["characterId 0", { ...BASE, characterId: 0 }, [["characterId", "Number must be greater than 0"]]],
  ["characterId キー無し", omit(BASE, "characterId"), [["characterId", "Required"]]],
  ["starterMoveId 0", { ...BASE, starterMoveId: 0 }, [["starterMoveId", "Number must be greater than 0"]]],
  ["starterMoveId null", { ...BASE, starterMoveId: null }, PASS],
  ["isDraft キー無し(本登録へ)", omit(BASE, "isDraft"), [["isDraft", "Invalid literal value, expected false"]]],
  ["isDraft 文字列", { ...BASE, isDraft: "x" }, [["isDraft", "Invalid literal value, expected false"]]],
  ["starterMeaty 文字列", { ...BASE, starterMeaty: "yes" }, [["starterMeaty", "Expected boolean, received string"]]],
  ["okiVerified 文字列", { ...BASE, okiVerified: "x" }, [["okiVerified", "Expected boolean, received string"]]],
  ["okiOptions 正", { ...BASE, okiOptions: [{ attackType: "a", techType: "b", usesDr: false }] }, PASS],
  ["okiOptions 要素の型違い", { ...BASE, okiOptions: [{ attackType: 1, techType: "b", usesDr: false }] }, [["okiOptions.0.attackType", "Expected string, received number"]]],
  ["未知のキー(situation・tagIds・setups)", { ...BASE, situation: null, tagIds: [1], setups: [{}] }, PASS],
  ["入力が null", null, [["", "Expected object, received null"]]],
  ["入力が配列", [], [["", "Expected object, received array"]]],
  ["複数の誤り(必須 + memo + steps)", { ...BASE, damage: null, memo: s(2001), steps: [] }, [["damage", "本登録では入力が必要です"], ["memo", "String must contain at most 2000 character(s)"], ["steps", "レシピを 1 ステップ以上入力してください"]]],
];
function observe(input: unknown): Expected {
  const r = parseComboForm(input);
  if (r.success) return PASS;
  return r.error.issues.map((i) => [i.path.map(String).join("."), i.message] as [string, string]);
}

describe("M53-08 コンボのスキーマの振る舞いの表(zod 3 で観測した値。+Infinity の 2 行だけ zod 4 の値)", () => {
  it.each(COMBO_CASES)("%s", (_name, input, expected) => {
    expect(observe(input)).toEqual(expected);
  });

  it("未知のキー(situation・tagIds・setups)は落とさずに通し、結果からは取り除く", () => {
    const r = parseComboForm({ ...BASE, situation: null, tagIds: [1], setups: [{}] });
    expect(r.success).toBe(true);
    expect(r.data).not.toHaveProperty("tagIds");
    expect(r.data).not.toHaveProperty("setups");
    expect(r.data).not.toHaveProperty("situation");
  });
});
