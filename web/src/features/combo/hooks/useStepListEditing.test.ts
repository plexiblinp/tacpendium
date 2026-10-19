import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { registerModalOpen } from "@/lib/modal-presence";

import { useStepListEditing } from "./useStepListEditing";

interface Item {
  id: string;
  order?: number;
}

const reorder = (items: Item[]): Item[] => items.map((s, i) => ({ ...s, order: i + 1 }));

// ★親が onChange の値で steps を差し替える形(ComboEditor の setSteps と同じ)を再現する。
function setup(initial: Item[]) {
  let steps: Item[] = reorder(initial);
  const onChange = vi.fn((next: Item[]) => {
    steps = next;
  });
  const hook = renderHook(
    ({ s }) => useStepListEditing<Item>({ steps: s, onChange, reorder }),
    { initialProps: { s: steps } },
  );
  const sync = () => hook.rerender({ s: steps });
  return { hook, onChange, get steps() { return steps; }, sync };
}

const ids = (items: Item[]) => items.map((s) => s.id);

describe("useStepListEditing(M43-11)", () => {
  it("技変更中でなければ add は末尾へ足す", () => {
    const t = setup([{ id: "a" }, { id: "b" }]);
    act(() => t.hook.result.current.add({ id: "c" }));
    t.sync();
    expect(ids(t.steps)).toEqual(["a", "b", "c"]);
    expect(t.steps.map((s) => s.order)).toEqual([1, 2, 3]);
  });

  it("★★技変更中の add はその行を置き換え、位置を変えず、技変更中を抜ける", () => {
    const t = setup([{ id: "a" }, { id: "b" }, { id: "c" }]);
    act(() => t.hook.result.current.toggleReplace(1));
    t.sync();
    expect(t.hook.result.current.replacingIndex).toBe(1);
    act(() => t.hook.result.current.add({ id: "x" }));
    t.sync();
    expect(ids(t.steps)).toEqual(["a", "x", "c"]);
    expect(t.steps[1].order).toBe(2);
    expect(t.hook.result.current.replacingIndex).toBeNull();
  });

  it("★★1 回の効果で候補が続けて来ても、1 つ目で置き換え、残りは末尾へ積む(上書きしない)", () => {
    const t = setup([{ id: "a" }, { id: "b" }]);
    act(() => t.hook.result.current.toggleReplace(0));
    t.sync();
    // ★再描画を挟まずに続けて呼ぶ(PhysicalInputProvider の候補ループと同じ)。
    act(() => {
      t.hook.result.current.add({ id: "x" });
      t.hook.result.current.add({ id: "y" });
      t.hook.result.current.add({ id: "z" });
    });
    t.sync();
    expect(ids(t.steps)).toEqual(["x", "b", "y", "z"]);
  });

  it("同じ行をもう一度押すと取り消し、別の行を押すとそちらへ移る", () => {
    const t = setup([{ id: "a" }, { id: "b" }]);
    act(() => t.hook.result.current.toggleReplace(0));
    act(() => t.hook.result.current.toggleReplace(1));
    expect(t.hook.result.current.replacingIndex).toBe(1);
    act(() => t.hook.result.current.toggleReplace(1));
    expect(t.hook.result.current.replacingIndex).toBeNull();
  });

  it("Esc で取り消す。★ダイアログが開いている間は取り消さない", () => {
    const t = setup([{ id: "a" }]);
    act(() => t.hook.result.current.toggleReplace(0));
    const release = registerModalOpen();
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(t.hook.result.current.replacingIndex).toBe(0);
    release();
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(t.hook.result.current.replacingIndex).toBeNull();
  });

  it("並べ替え・削除・末尾の削除は、技変更中を取り消してから行う", () => {
    const t = setup([{ id: "a" }, { id: "b" }, { id: "c" }]);
    act(() => t.hook.result.current.toggleReplace(2));
    act(() => t.hook.result.current.move(0, 2));
    t.sync();
    expect(ids(t.steps)).toEqual(["b", "c", "a"]);
    expect(t.hook.result.current.replacingIndex).toBeNull();

    act(() => t.hook.result.current.toggleReplace(0));
    act(() => t.hook.result.current.remove(1));
    t.sync();
    expect(ids(t.steps)).toEqual(["b", "a"]);
    expect(t.hook.result.current.replacingIndex).toBeNull();

    act(() => t.hook.result.current.toggleReplace(0));
    act(() => t.hook.result.current.removeLast());
    t.sync();
    expect(ids(t.steps)).toEqual(["b"]);
    expect(t.hook.result.current.replacingIndex).toBeNull();
  });

  it("並びが外から縮んで対象の行が無くなったら、技変更中を抜ける", () => {
    const t = setup([{ id: "a" }, { id: "b" }]);
    act(() => t.hook.result.current.toggleReplace(1));
    t.hook.rerender({ s: reorder([{ id: "a" }]) });
    expect(t.hook.result.current.replacingIndex).toBeNull();
  });
});

// ★M43-13: 先頭の固定の手(確定反撃サーチから新規登録したとき)。
function setupLocked(initial: Item[], lockedCount: number) {
  let steps: Item[] = reorder(initial);
  const onChange = vi.fn((next: Item[]) => {
    steps = next;
  });
  const hook = renderHook(
    ({ s }) => useStepListEditing<Item>({ steps: s, onChange, reorder, lockedCount }),
    { initialProps: { s: steps } },
  );
  const sync = () => hook.rerender({ s: steps });
  return { hook, onChange, get steps() { return steps; }, sync };
}

describe("useStepListEditing の固定の手(M43-13)", () => {
  const base = [{ id: "dash" }, { id: "starter" }, { id: "a" }, { id: "b" }];

  it("固定の行は消せない(後ろの行は消せる)", () => {
    const t = setupLocked(base, 2);
    act(() => t.hook.result.current.remove(0));
    act(() => t.hook.result.current.remove(1));
    expect(t.onChange).not.toHaveBeenCalled();
    act(() => t.hook.result.current.remove(2));
    t.sync();
    expect(ids(t.steps)).toEqual(["dash", "starter", "b"]);
  });

  it("末尾の削除は固定の手まで来たら止まる", () => {
    const t = setupLocked(base, 2);
    act(() => t.hook.result.current.removeLast());
    t.sync();
    act(() => t.hook.result.current.removeLast());
    t.sync();
    expect(ids(t.steps)).toEqual(["dash", "starter"]);
    act(() => t.hook.result.current.removeLast());
    t.sync();
    expect(ids(t.steps)).toEqual(["dash", "starter"]);
    expect(t.onChange).toHaveBeenCalledTimes(2);
  });

  it("固定の行を動かせない ・固定の行の位置へ動かせない(後ろの行どうしは動かせる)", () => {
    const t = setupLocked(base, 2);
    act(() => t.hook.result.current.move(0, 3));
    act(() => t.hook.result.current.move(1, 2));
    act(() => t.hook.result.current.move(2, 0));
    act(() => t.hook.result.current.move(3, 1));
    expect(t.onChange).not.toHaveBeenCalled();
    act(() => t.hook.result.current.move(3, 2));
    t.sync();
    expect(ids(t.steps)).toEqual(["dash", "starter", "b", "a"]);
  });

  it("固定の行は技変更できない(足す手は末尾へ入る)", () => {
    const t = setupLocked(base, 2);
    act(() => t.hook.result.current.toggleReplace(1));
    t.sync();
    expect(t.hook.result.current.replacingIndex).toBeNull();
    act(() => t.hook.result.current.add({ id: "x" }));
    t.sync();
    expect(ids(t.steps)).toEqual(["dash", "starter", "a", "b", "x"]);
  });

  it("後ろの行は技変更できる", () => {
    const t = setupLocked(base, 2);
    act(() => t.hook.result.current.toggleReplace(2));
    t.sync();
    act(() => t.hook.result.current.add({ id: "x" }));
    t.sync();
    expect(ids(t.steps)).toEqual(["dash", "starter", "x", "b"]);
  });

  it("lockedCount を渡さなければ今までどおり(先頭も消せる)", () => {
    const t = setup(base);
    act(() => t.hook.result.current.remove(0));
    t.sync();
    expect(ids(t.steps)).toEqual(["starter", "a", "b"]);
  });
});
