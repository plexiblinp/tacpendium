import { describe, expect, it } from "vitest";

import { moveItem, replaceItemAt } from "./stepListOps";

describe("moveItem(M43-11)", () => {
  const items = ["a", "b", "c", "d"];

  it("先頭を末尾へ動かすと、間の要素が 1 つずつ前へずれる", () => {
    expect(moveItem(items, 0, 3)).toEqual(["b", "c", "d", "a"]);
  });

  it("末尾を先頭へ動かすと、間の要素が 1 つずつ後ろへずれる", () => {
    expect(moveItem(items, 3, 0)).toEqual(["d", "a", "b", "c"]);
  });

  it("隣へ動かすと ↑↓ の入れ替えと同じになる", () => {
    expect(moveItem(items, 2, 1)).toEqual(["a", "c", "b", "d"]);
    expect(moveItem(items, 1, 2)).toEqual(["a", "c", "b", "d"]);
  });

  it("同じ位置・範囲外なら並びを変えない(元の配列も壊さない)", () => {
    expect(moveItem(items, 1, 1)).toEqual(items);
    expect(moveItem(items, -1, 2)).toEqual(items);
    expect(moveItem(items, 0, 4)).toEqual(items);
    expect(items).toEqual(["a", "b", "c", "d"]);
  });
});

describe("replaceItemAt(M43-11)", () => {
  it("指定の位置だけを置き換え、位置と他の要素は変えない", () => {
    const steps = [
      { moveId: 1, modifiers: { flags: ["just"] } },
      { moveId: 2, modifiers: { notes: "メモ" } },
      { moveId: 3 },
    ];
    const next = replaceItemAt(steps, 1, { moveId: 9 });
    expect(next).toEqual([
      { moveId: 1, modifiers: { flags: ["just"] } },
      { moveId: 9 },
      { moveId: 3 },
    ]);
    // ★元の行の補足は持ち越さない(§9.4-2 = (b) 消す)。
    expect(next[1]).not.toHaveProperty("modifiers");
    expect(steps[1]).toEqual({ moveId: 2, modifiers: { notes: "メモ" } });
  });

  it("範囲外なら並びを変えない", () => {
    expect(replaceItemAt([1, 2], 2, 9)).toEqual([1, 2]);
    expect(replaceItemAt([1, 2], -1, 9)).toEqual([1, 2]);
  });
});
