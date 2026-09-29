import { describe, expect, it } from "vitest";

import type { Move } from "@/features/moves/types";

import {
  buildSafeJumpSteps,
  findJumpForwardMoveId,
  listJumpAttackCandidates,
  parseSafeJump,
  SAFE_JUMP_KINDS,
} from "./safeJump";

// M47-04(A5・C): 安全飛びの値の読み出しと、採用時のレシピの組み立て。

const move = (id: number, code: string, category: string, isAerial = false): Move => ({
  id,
  characterId: 1,
  code,
  category,
  isAerial,
  setupOnly: false,
  isDerived: false,
});

describe("parseSafeJump", () => {
  it("safe_jump の 3 種を読む(states と並んでいても)", () => {
    const raw = JSON.stringify({ states: [{ code: "x" }], safe_jump: { true: 43, f5: 42, f6: 41 } });
    expect(parseSafeJump(raw)).toEqual({ true: 43, f5: 42, f6: 41 });
  });

  it("safe_jump だけを持つ(元が NULL のキャラ)", () => {
    expect(parseSafeJump(JSON.stringify({ safe_jump: { true: 73, f5: 72, f6: 71 } }))).toEqual({
      true: 73,
      f5: 72,
      f6: 71,
    });
  });

  it("NULL・空・不正 JSON・safe_jump なし・states だけのときは null(ボタンを押せない)", () => {
    expect(parseSafeJump(null)).toBeNull();
    expect(parseSafeJump(undefined)).toBeNull();
    expect(parseSafeJump("")).toBeNull();
    expect(parseSafeJump("{")).toBeNull();
    expect(parseSafeJump("{}")).toBeNull();
    expect(parseSafeJump(JSON.stringify({ states: [] }))).toBeNull();
    expect(parseSafeJump(JSON.stringify({ safe_jump: {} }))).toBeNull();
  });

  it("0 以上の整数でない値は採らない(その種類だけ欠ける)", () => {
    const raw = JSON.stringify({ safe_jump: { true: 43, f5: "42", f6: -1 } });
    expect(parseSafeJump(raw)).toEqual({ true: 43 });
    expect(parseSafeJump(JSON.stringify({ safe_jump: { f5: 4.5 } }))).toBeNull();
  });

  it("並びは 5F → 6F → 真", () => {
    expect(SAFE_JUMP_KINDS).toEqual(["f5", "f6", "true"]);
  });
});

describe("listJumpAttackCandidates", () => {
  const moves: Move[] = [
    move(1, "standing_light_punch", "normal"),
    move(2, "jumping_heavy_kick", "normal", true),
    move(3, "neutral_jumping_heavy_kick", "normal", true),
    move(4, "collarbone_breaker", "unique"),
    move(5, "flying_body_press", "unique", true),
    move(6, "aerial_tatsumaki_senpu_kyaku", "special"),
    move(7, "jump_forward", "system"),
    move(8, "rush_jumping_heavy_kick", "rush_variant", true),
    move(9, "sa1", "super_art"),
    move(10, "air_throw", "throw", true),
  ];

  it("通常技はジャンプ攻撃(垂直版を含む)、特殊技は全部、その他の区分は除く", () => {
    expect(listJumpAttackCandidates(moves).map((m) => m.id)).toEqual([2, 3, 4, 5]);
  });

  it("地上の通常技は入らない・特殊技は空中でなくても入る", () => {
    const ids = listJumpAttackCandidates(moves).map((m) => m.id);
    expect(ids).not.toContain(1);
    expect(ids).toContain(4);
  });

  it("前ジャンプの ID を引く", () => {
    expect(findJumpForwardMoveId(moves)).toBe(7);
    expect(findJumpForwardMoveId(moves.filter((m) => m.code !== "jump_forward"))).toBeNull();
  });
});

describe("buildSafeJumpSteps", () => {
  it("繋ぎ ＞ 前ジャンプ ＞ 選んだ技", () => {
    expect(buildSafeJumpSteps([10, 11], 7, 2)).toEqual([
      { moveId: 10 },
      { moveId: 11 },
      { moveId: 7 },
      { moveId: 2 },
    ]);
  });

  it("技を出さない(null)ときは 繋ぎ ＞ 前ジャンプ", () => {
    expect(buildSafeJumpSteps([10], 7, null)).toEqual([{ moveId: 10 }, { moveId: 7 }]);
  });
});
