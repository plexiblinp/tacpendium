import { describe, expect, it } from "vitest";

import type { Move } from "@/features/moves/types";

import {
  anchoredStarterMoveId,
  isAnchoredRecipe,
  leadMoveCodeForLane,
  parsePunishLockedLead,
  resolveLockedLead,
  respectsLockedLead,
} from "./lockedLead";
import type { Step } from "./types";

function move(id: number, code: string, category = "normal", isAerial = false): Move {
  return {
    id,
    characterId: 1,
    code,
    category,
    isAerial,
    setupOnly: false,
    isDerived: false,
  };
}

const MOVES: Move[] = [
  move(10, "dash_forward", "system"),
  move(11, "jump_forward", "system"),
  move(12, "jump_neutral", "system"),
  move(13, "dash_back", "system"),
  move(20, "crouching_medium_kick"),
  move(21, "jumping_heavy_kick", "normal", true),
  move(22, "neutral_jumping_heavy_kick", "normal", true),
  move(23, "jumping_heavy_punch_holding", "normal", true),
  move(30, "standing_light_punch"),
];

const step = (moveId: number | undefined, extra: Partial<Step> = {}): Step => ({
  stepOrder: 1,
  moveId,
  ...extra,
});

describe("parsePunishLockedLead(M43-13)", () => {
  it("正しい形だけを読む", () => {
    expect(parsePunishLockedLead({ lane: "dash", starterMoveId: 20, starterCode: "x" })).toEqual({
      lane: "dash",
      starterMoveId: 20,
      starterCode: "x",
    });
  });

  it.each([
    ["state に無い", undefined],
    ["null", null],
    ["未知のレーン", { lane: "air", starterMoveId: 20, starterCode: "x" }],
    ["id が 0", { lane: "ground", starterMoveId: 0, starterCode: "x" }],
    ["id が小数", { lane: "ground", starterMoveId: 1.5, starterCode: "x" }],
    ["id が文字列", { lane: "ground", starterMoveId: "20", starterCode: "x" }],
    ["code が空", { lane: "ground", starterMoveId: 20, starterCode: "" }],
  ])("%s なら null(固定しない)", (_label, value) => {
    expect(parsePunishLockedLead(value)).toBeNull();
  });
});

describe("leadMoveCodeForLane(M43-13 §4.1・§9.4-2 (a))", () => {
  it("ground は前に置かない", () => {
    expect(leadMoveCodeForLane("ground", "crouching_medium_kick")).toBeNull();
  });
  it("dash は前ステップ", () => {
    expect(leadMoveCodeForLane("dash", "crouching_medium_kick")).toBe("dash_forward");
  });
  it("jump は前ジャンプ(_holding も前ジャンプ)", () => {
    expect(leadMoveCodeForLane("jump", "jumping_heavy_kick")).toBe("jump_forward");
    expect(leadMoveCodeForLane("jump", "jumping_heavy_punch_holding")).toBe("jump_forward");
  });
  it("★垂直ジャンプの攻撃(neutral_jumping_*)は垂直ジャンプ", () => {
    expect(leadMoveCodeForLane("jump", "neutral_jumping_heavy_kick")).toBe("jump_neutral");
    expect(leadMoveCodeForLane("jump", "neutral_jumping_heavy_punch")).toBe("jump_neutral");
  });
});

describe("resolveLockedLead(M43-13)", () => {
  it("ground は [始動技]", () => {
    const lead = resolveLockedLead(
      { lane: "ground", starterMoveId: 20, starterCode: "crouching_medium_kick" },
      MOVES,
    );
    expect(lead?.steps.map((s) => s.moveId)).toEqual([20]);
    expect(lead?.starterMoveId).toBe(20);
  });

  it("dash は [前ステップ, 始動技]", () => {
    const lead = resolveLockedLead(
      { lane: "dash", starterMoveId: 20, starterCode: "crouching_medium_kick" },
      MOVES,
    );
    expect(lead?.steps.map((s) => s.moveId)).toEqual([10, 20]);
    expect(lead?.steps.map((s) => s.stepOrder)).toEqual([1, 2]);
    expect(lead?.starterMoveId).toBe(20);
  });

  it("jump は [前ジャンプ, 始動技] ／ 垂直ジャンプの攻撃は [垂直ジャンプ, 始動技]", () => {
    expect(
      resolveLockedLead(
        { lane: "jump", starterMoveId: 21, starterCode: "jumping_heavy_kick" },
        MOVES,
      )?.steps.map((s) => s.moveId),
    ).toEqual([11, 21]);
    expect(
      resolveLockedLead(
        { lane: "jump", starterMoveId: 22, starterCode: "neutral_jumping_heavy_kick" },
        MOVES,
      )?.steps.map((s) => s.moveId),
    ).toEqual([12, 22]);
  });

  it("始動技 ・移動の行が一覧に無ければ null(固定しない)", () => {
    expect(
      resolveLockedLead({ lane: "ground", starterMoveId: 999, starterCode: "x" }, MOVES),
    ).toBeNull();
    expect(
      resolveLockedLead(
        { lane: "dash", starterMoveId: 20, starterCode: "crouching_medium_kick" },
        MOVES.filter((m) => m.code !== "dash_forward"),
      ),
    ).toBeNull();
  });
});

describe("respectsLockedLead(M43-13)", () => {
  const lead = resolveLockedLead(
    { lane: "dash", starterMoveId: 20, starterCode: "crouching_medium_kick" },
    MOVES,
  )!;

  it("先頭が固定の手なら真(後ろは自由)", () => {
    expect(respectsLockedLead([step(10), step(20)], lead)).toBe(true);
    expect(respectsLockedLead([step(10), step(20), step(30), step(undefined)], lead)).toBe(true);
  });

  it("★修飾は見ない(付け外しできる＝§9.4-1 (a))", () => {
    expect(
      respectsLockedLead([step(10, { modifiers: { notes: "ディレイ" } }), step(20)], lead),
    ).toBe(true);
  });

  it("消す ・入れ替える ・前へ足すと偽", () => {
    expect(respectsLockedLead([step(10)], lead)).toBe(false);
    expect(respectsLockedLead([], lead)).toBe(false);
    expect(respectsLockedLead([step(20), step(10)], lead)).toBe(false);
    expect(respectsLockedLead([step(30), step(10), step(20)], lead)).toBe(false);
    expect(respectsLockedLead([step(10), step(30)], lead)).toBe(false);
  });
});

describe("anchoredStarterMoveId ・isAnchoredRecipe(M43-13)", () => {
  it("[移動, anchor, …] なら anchor", () => {
    expect(anchoredStarterMoveId([step(10), step(20), step(30)], MOVES, 20)).toBe(20);
    expect(anchoredStarterMoveId([step(11), step(21)], MOVES, 21)).toBe(21);
    expect(anchoredStarterMoveId([step(12), step(22)], MOVES, 22)).toBe(22);
    expect(isAnchoredRecipe([step(10), step(20)], MOVES, 20)).toBe(true);
  });

  it("それ以外は今までどおりレシピの最初の技", () => {
    // anchor なし
    expect(anchoredStarterMoveId([step(10), step(20)], MOVES, null)).toBe(10);
    // 2 手目が anchor でない
    expect(anchoredStarterMoveId([step(10), step(30)], MOVES, 20)).toBe(10);
    // 1 手目が移動でない(後ろステップはレーンの移動に数えない)
    expect(anchoredStarterMoveId([step(13), step(20)], MOVES, 20)).toBe(13);
    expect(anchoredStarterMoveId([step(30), step(20)], MOVES, 20)).toBe(30);
    // 非技のステップは飛ばす(今までどおり)
    expect(anchoredStarterMoveId([step(undefined), step(30)], MOVES, 20)).toBe(30);
    // 空
    expect(anchoredStarterMoveId([], MOVES, 20)).toBeNull();
    // 技の一覧がまだ無い
    expect(anchoredStarterMoveId([step(10), step(20)], undefined, 20)).toBe(10);
    expect(isAnchoredRecipe([step(10), step(20)], undefined, 20)).toBe(false);
  });

  it("ground の [始動技] は anchor でも始動技＝最初の技(分岐に入らない)", () => {
    expect(anchoredStarterMoveId([step(20), step(30)], MOVES, 20)).toBe(20);
    expect(isAnchoredRecipe([step(20), step(30)], MOVES, 20)).toBe(false);
  });
});
