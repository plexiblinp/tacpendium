// M58-01 §4.5: レシピを「番号 ／ 技名 ／ 修飾の印 ／ 補足」の列に分ける。
import { describe, expect, it } from "vitest";

import type { ComboStep } from "./types";
import { starterMoveLabel, toDetailStepColumns } from "./detailRecipeSteps";

const step = (stepOrder: number, moveId: number, notes?: string, flags?: string[]): ComboStep => ({
  id: stepOrder,
  stepOrder,
  moveId,
  modifiers: notes || flags ? { notes, flags } : undefined,
});

describe("toDetailStepColumns", () => {
  it("修飾は印へ、補足は列へ分ける(サーバの形＝`技 {修飾} (補足)`)", () => {
    const cols = toDetailStepColumns(
      "ジャンプ強K (深めに当てる) > 立ち強P {ディレイ} (少し歩いてから) > 波動拳(強)",
      [step(1, 10, "深めに当てる"), step(2, 11, "少し歩いてから", ["delay"]), step(3, 12)],
    );
    expect(cols).toEqual([
      { flags: [], move: "ジャンプ強K", note: "深めに当てる" },
      { flags: ["ディレイ"], move: "立ち強P", note: "少し歩いてから" },
      // ★技名の括弧は補足ではない(steps に補足が無ければ外さない)。
      { flags: [], move: "波動拳(強)", note: null },
    ]);
  });

  it("★stepOrder の順で突き合わせる(配列の並びに依らない)", () => {
    const cols = toDetailStepColumns("A (x) > B", [step(2, 2), step(1, 1, "x")]);
    expect(cols?.[0]).toEqual({ flags: [], move: "A", note: "x" });
  });

  it("★補足の空白は畳んでから比べる(splitStepParts が畳むため)", () => {
    const cols = toDetailStepColumns("A (a  b)", [step(1, 1, "a  b")]);
    expect(cols?.[0]).toEqual({ flags: [], move: "A", note: "a b" });
  });

  it("★手数が合わない ・steps が無いときは null(呼び手は今の表示へ落とす)", () => {
    expect(toDetailStepColumns("A > B", [step(1, 1)])).toBeNull();
    expect(toDetailStepColumns("A > B", undefined)).toBeNull();
    expect(toDetailStepColumns("", [])).toBeNull();
  });
});

describe("starterMoveLabel", () => {
  it("★始動技の moveId を持つ手の技名(1 手目とは限らない＝[移動, 始動技, …])", () => {
    const steps = [step(1, 99), step(2, 10, "x")];
    const cols = toDetailStepColumns("前歩き > 立ち中K (x)", steps);
    expect(starterMoveLabel(cols, steps, 10)).toBe("立ち中K");
  });
  it("取れないときは null", () => {
    expect(starterMoveLabel(null, [], 1)).toBeNull();
    const steps = [step(1, 1)];
    expect(starterMoveLabel(toDetailStepColumns("A", steps), steps, 2)).toBeNull();
    expect(starterMoveLabel(toDetailStepColumns("A", steps), steps, undefined)).toBeNull();
  });
});
