import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import type { Move } from "@/features/moves/types";

import { recipeLeadLane } from "./lockedLead";
import type { Step } from "./types";

// ============================================================================
// M43-15: レシピの先頭の形 → レーンの判定が、**画面と BE で同じ答え**であることの検査。
//
// ★BE の成立ツリーの照合(internal/service/punishfinder の comboLane)と、本ファイルの
//   recipeLeadLane は同じ規則(CHANGE-274 a の表)を別の言語で持つ。⇒ 両側のテストが同じ表
//   (internal/service/punishfinder/testdata/combo_lane_cases.json)を読み、同じ答えを確かめる。
//   片方だけ直すと、もう片方のテストが赤になる。
// ============================================================================

/** `go.mod` を目印にリポジトリルートを辿る(modifier-flag-labels.sync.test.ts と同じ形)。 */
function repoRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 10; i += 1) {
    if (existsSync(resolve(dir, "go.mod"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`リポジトリルート(go.mod)が見つからない: cwd=${process.cwd()}`);
}

interface LaneCase {
  name: string;
  steps: (string | null)[];
  starter: string;
  lane: string;
}

const CASES_PATH = resolve(
  repoRoot(),
  "internal/service/punishfinder/testdata/combo_lane_cases.json",
);

function loadCases(): LaneCase[] {
  const doc = JSON.parse(readFileSync(CASES_PATH, "utf8")) as { cases?: LaneCase[] };
  return doc.cases ?? [];
}

describe("recipeLeadLane は BE の comboLane と同じ表で同じ答えを出す(M43-15)", () => {
  const cases = loadCases();

  it("表を読めている(0 件で素通りしない)", () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  it.each(cases.map((c) => [c.name, c] as const))("%s", (_name, c) => {
    const ids = new Map<string, number>();
    const idOf = (code: string): number => {
      const known = ids.get(code);
      if (known != null) return known;
      const id = ids.size + 1;
      ids.set(code, id);
      return id;
    };
    const steps: Step[] = c.steps.map((code, i) => ({
      stepOrder: i + 1,
      moveId: code == null ? undefined : idOf(code),
    }));
    const starterId = idOf(c.starter);
    const moves: Move[] = [...ids].map(([code, id]) => ({
      id,
      characterId: 1,
      code,
      category: "normal",
      isAerial: false,
      setupOnly: false,
      isDerived: false,
    }));
    expect(recipeLeadLane(steps, moves, starterId)).toBe(c.lane);
  });
});
