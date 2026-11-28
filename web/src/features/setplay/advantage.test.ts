import { describe, expect, it } from "vitest";

import type { Move } from "@/features/moves/types";

import { formatAdvantage, meatyAdvantage } from "./advantage";
import type { SetplaySuggestion } from "./types";

const MOVES: Move[] = [
  { id: 1, code: "standing_light_kick", category: "normal", onBlock: -1, onHit: 2 },
  { id: 2, code: "collarbone_breaker", category: "unique", onBlock: -2, onHit: 1 },
  { id: 3, code: "throw_forward", category: "throw", onBlock: 5, onHit: 20 },
  { id: 4, code: "no_values", category: "normal" },
  { id: 5, code: "block_only", category: "special", onBlock: -6, onHit: null },
  { id: 6, code: "hit_only", category: "special", onHit: 3 },
] as Move[];
const byId = (id: number) => MOVES.find((m) => m.id === id);

function row(targetId: number | null, n: number, mode: SetplaySuggestion["mode"] = "meaty"): SetplaySuggestion {
  return {
    steps: [
      { moveId: 1, code: "standing_light_kick", role: "filler", counted: true },
      ...(targetId == null ? [] : [{ moveId: targetId, code: "t", role: "target" as const, counted: true }]),
    ],
    s: 30,
    n,
    landing: 41,
    targetActive: 4,
    alreadyAdopted: false,
    mode,
    g: 0,
    remain: 0,
  };
}

describe("meatyAdvantage(M54-02)", () => {
  it("当てる技の on_block ／ on_hit に N − 1 を足す", () => {
    expect(meatyAdvantage(row(2, 4), byId)).toEqual({ block: 1, hit: 4 });
  });

  it("N = 1(持続の出始め)なら技の値そのまま", () => {
    expect(meatyAdvantage(row(2, 1), byId)).toEqual({ block: -2, hit: 1 });
  });

  it("見るのは当てる技(role=target)であり、繋ぎの技ではない", () => {
    // 繋ぎ(id 1)の値 −1 ／ +2 ではなく、当てる技(id 2)の値で組む。
    expect(meatyAdvantage(row(2, 2), byId)).toEqual({ block: -1, hit: 2 });
  });

  it("投げは出さない", () => {
    expect(meatyAdvantage(row(3, 2), byId)).toBeNull();
  });

  it("重ねるモード以外(汚連携 ・有利調整)は出さない", () => {
    expect(meatyAdvantage(row(2, 4, "gap"), byId)).toBeNull();
    expect(meatyAdvantage(row(2, 4, "filler"), byId)).toBeNull();
  });

  it("当てる技の step が無い ・技が一覧に無いときは出さない", () => {
    expect(meatyAdvantage(row(null, 4), byId)).toBeNull();
    expect(meatyAdvantage(row(99, 4), byId)).toBeNull();
  });

  it("値が両方無ければ出さない。片方だけなら、無い側は null", () => {
    expect(meatyAdvantage(row(4, 3), byId)).toBeNull();
    expect(meatyAdvantage(row(5, 3), byId)).toEqual({ block: -4, hit: null });
    expect(meatyAdvantage(row(6, 3), byId)).toEqual({ block: null, hit: 5 });
  });
});

describe("formatAdvantage(M54-02)", () => {
  it("0 は ±0、正は +v、負は v", () => {
    expect(formatAdvantage(0)).toBe("±0");
    expect(formatAdvantage(3)).toBe("+3");
    expect(formatAdvantage(1)).toBe("+1");
    expect(formatAdvantage(-1)).toBe("-1");
    expect(formatAdvantage(-7)).toBe("-7");
  });
});
