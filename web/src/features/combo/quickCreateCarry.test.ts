import { describe, expect, it } from "vitest";

import type { BasicFieldsValue } from "./basicFieldsValue";
import { initialBasic } from "./comboEditorForm";
import {
  QUICK_CREATE_CARRIED_KEYS,
  QUICK_CREATE_CARRY_FIELDS,
  applyQuickCreateCarry,
  buildQuickCreateCarry,
  readQuickCreateCarry,
} from "./quickCreateCarry";
import type { Step } from "./types";

// M59-01: 簡易登録の［詳細登録］で渡す値(遷移の state)の作り ・読み ・初期値への当て方。

/** 簡易登録の面で全部の欄を触った値(出していない欄も既定から外して、漏れを見えるようにする)。 */
function touched(): BasicFieldsValue {
  return {
    ...initialBasic(undefined, 3),
    isDraft: false,
    damage: "2100",
    knockdownAdvantage: "25",
    driveAvailableAtStart: "4",
    saAvailableAtStart: "2",
    position: "corner_self",
    startPositionMass: "150",
    hitType: "counter",
    customStates: { denjin_charge: true },
    memo: "引き継ぐメモ", // i18n-allow: 利用者の入力(fixture)
    // ↓ 面に出していない欄(簡易登録では触れない。ここでは漏れの検出のためにわざと既定から外す)
    carryDistanceMass: "30",
    opponentStance: "crouching",
    opponentSize: "large",
    starterMeaty: true,
    driveDamage: "2.5",
    saGaugeConsumed: "1",
    driveGaugeConsumed: "2",
    link: "https://example.com/x",
    videoPath: "v.mp4",
    imagePath: "i.png",
    tagIds: [101],
    okiOptions: [{ attackType: "throw", techType: "none", usesDr: false }],
    okiVerified: true,
  };
}
const STEPS: Step[] = [
  { stepOrder: 1, moveId: 60, moveCode: "standing_light_punch" },
  { stepOrder: 2, moveId: 62, moveCode: "hadoken", modifiers: { flags: ["od"] } },
];

describe("QUICK_CREATE_CARRY_FIELDS(面の値の全数の表＝§3.3-1)", () => {
  it("引き継ぐ欄は、簡易登録の面に出している 10 欄である(キャラ ・レシピは別に持つ)", () => {
    expect([...QUICK_CREATE_CARRIED_KEYS].sort()).toEqual(
      [
        "customStates",
        "damage",
        "driveAvailableAtStart",
        "hitType",
        "isDraft",
        "knockdownAdvantage",
        "memo",
        "position",
        "saAvailableAtStart",
        "startPositionMass",
      ].sort(),
    );
  });

  it("BasicFieldsValue の全欄が表に載っている(欄が増えたら分類を求める)", () => {
    expect(Object.keys(QUICK_CREATE_CARRY_FIELDS).sort()).toEqual(
      Object.keys(initialBasic(undefined, 1)).sort(),
    );
  });
});

describe("build → read → apply の往復", () => {
  it("引き継ぐ 10 欄 ・レシピ ・キャラが、そのままフォームの初期値になる", () => {
    const carry = buildQuickCreateCarry(touched(), STEPS);
    // state は履歴を通る(構造化複製)。JSON で往復させて、関数等が混ざらないことも見る。
    const read = readQuickCreateCarry(JSON.parse(JSON.stringify(carry)), 3);
    expect(read).toBeDefined();
    const basic = applyQuickCreateCarry(read!);
    for (const key of QUICK_CREATE_CARRIED_KEYS) {
      expect(basic[key], key).toEqual(touched()[key]);
    }
    expect(basic.characterId).toBe(3);
    expect(read!.steps).toEqual(STEPS);
  });

  it("面に出していない欄は、state が無いときの新規と同じ既定値(§4.2 ・§9.1)", () => {
    const basic = applyQuickCreateCarry(buildQuickCreateCarry(touched(), STEPS));
    const plain = initialBasic(undefined, 3);
    const hidden = (Object.keys(QUICK_CREATE_CARRY_FIELDS) as (keyof BasicFieldsValue)[]).filter(
      (k) => QUICK_CREATE_CARRY_FIELDS[k] === "default",
    );
    expect(hidden).toHaveLength(13);
    for (const key of hidden) {
      expect(basic[key], key).toEqual(plain[key]);
    }
  });

  it("送る値に、出していない欄は入らない", () => {
    const carry = buildQuickCreateCarry(touched(), STEPS);
    expect(Object.keys(carry.basic).sort()).toEqual([...QUICK_CREATE_CARRIED_KEYS].sort());
  });

  it("キャラ固有状態を持たないキャラ(空のまま)も往復する", () => {
    const carry = buildQuickCreateCarry({ ...touched(), customStates: {} }, []);
    const read = readQuickCreateCarry(carry, 3);
    expect(applyQuickCreateCarry(read!).customStates).toEqual({});
    expect(read!.steps).toEqual([]);
  });
});

describe("readQuickCreateCarry(受け取らないとき)", () => {
  const ok = () => buildQuickCreateCarry(touched(), STEPS);

  it("キャラが ?character= と違えば捨てる ・?character= が無ければ捨てる", () => {
    expect(readQuickCreateCarry(ok(), 4)).toBeUndefined();
    expect(readQuickCreateCarry(ok(), undefined)).toBeUndefined();
  });

  it("state が無い ・別の画面の state(fromSave 等)・目印が違うなら捨てる", () => {
    expect(readQuickCreateCarry(null, 3)).toBeUndefined();
    expect(readQuickCreateCarry(undefined, 3)).toBeUndefined();
    expect(readQuickCreateCarry({ fromSave: true }, 3)).toBeUndefined();
    expect(readQuickCreateCarry({ ...ok(), kind: "other" }, 3)).toBeUndefined();
  });

  it("形が崩れていれば捨てる(欄の型 ・レシピ)", () => {
    expect(readQuickCreateCarry({ ...ok(), basic: { ...ok().basic, damage: 2100 } }, 3)).toBeUndefined();
    expect(readQuickCreateCarry({ ...ok(), basic: { ...ok().basic, isDraft: "no" } }, 3)).toBeUndefined();
    expect(readQuickCreateCarry({ ...ok(), basic: { ...ok().basic, customStates: [] } }, 3)).toBeUndefined();
    const { memo: _memo, ...noMemo } = ok().basic;
    expect(readQuickCreateCarry({ ...ok(), basic: noMemo }, 3)).toBeUndefined();
    expect(readQuickCreateCarry({ ...ok(), steps: [{ moveId: 1 }] }, 3)).toBeUndefined();
    expect(readQuickCreateCarry({ ...ok(), steps: "x" }, 3)).toBeUndefined();
  });
});
