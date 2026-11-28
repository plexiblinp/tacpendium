import type { PointerEvent } from "react";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useDraggableDialogOffset } from "./useDraggableDialogOffset";

// ★M56-06(決定 C): 盤のダイアログを見出しでつかんで動かす。画面の外へは出さない ・閉じたら中央へ戻す。

/** 窓 1000×800 の中央に、幅 600 ・高さ 400 のダイアログ(left 200 ・top 200)がある形。 */
function setup(enabled = true) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1000 });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
  const el = document.createElement("div");
  let rect = { left: 200, top: 200, right: 800, bottom: 600 };
  el.getBoundingClientRect = () => ({ ...rect, width: 600, height: 400, x: rect.left, y: rect.top, toJSON: () => ({}) });
  const hook = renderHook(
    ({ open }) => useDraggableDialogOffset({ open, enabled }),
    { initialProps: { open: true } },
  );
  hook.result.current.contentRef.current = el;
  const handle = document.createElement("div");
  handle.setPointerCapture = vi.fn();
  handle.hasPointerCapture = vi.fn(() => true);
  handle.releasePointerCapture = vi.fn();
  const ev = (clientX: number, clientY: number, target: Element = handle) =>
    ({
      button: 0,
      pointerId: 1,
      clientX,
      clientY,
      target,
      currentTarget: handle,
      preventDefault: () => {},
    }) as unknown as PointerEvent<HTMLElement>;
  const props = () =>
    hook.result.current.handleProps as Required<typeof hook.result.current.handleProps>;
  /** 動かした分だけ矩形も動かす(実物のダイアログと同じ)。 */
  const syncRect = () => {
    const { x, y } = hook.result.current.offset;
    rect = { left: 200 + x, top: 200 + y, right: 800 + x, bottom: 600 + y };
  };
  const drag = (from: [number, number], to: [number, number], target?: Element) => {
    act(() => props().onPointerDown(ev(from[0], from[1], target)));
    act(() => props().onPointerMove(ev(to[0], to[1], target)));
    act(() => props().onPointerUp(ev(to[0], to[1], target)));
    syncRect();
  };
  return { hook, drag, handle };
}

describe("useDraggableDialogOffset", () => {
  it("見出しをつかんで動かすと、中央からのずれを left ・top で返す", () => {
    const { hook, drag } = setup();
    expect(hook.result.current.style).toBeUndefined();
    drag([300, 210], [350, 180]);
    expect(hook.result.current.offset).toEqual({ x: 50, y: -30 });
    expect(hook.result.current.style).toEqual({
      left: "calc(50% + 50px)",
      top: "calc(50% + -30px)",
      transition: "none",
    });
  });

  it("画面の外へは出さない(左右上下とも窓の内側で止まる)", () => {
    const { hook, drag } = setup();
    drag([300, 300], [2000, 2000]);
    // 右へは 1000-800=200、下へは 800-600=200 まで。
    expect(hook.result.current.offset).toEqual({ x: 200, y: 200 });
    drag([300, 300], [-5000, -5000]);
    // 今の位置(left 400 ・top 400)から左へ 400 ・上へ 400 まで ⇒ 中央から -200。
    expect(hook.result.current.offset).toEqual({ x: -200, y: -200 });
  });

  it("ボタンの上で押しても動かさない(閉じる等の操作を奪わない)", () => {
    const { hook, drag } = setup();
    const button = document.createElement("button");
    drag([300, 300], [400, 400], button);
    expect(hook.result.current.offset).toEqual({ x: 0, y: 0 });
  });

  it("閉じたら中央へ戻す(位置は覚えない)", () => {
    const { hook, drag } = setup();
    drag([300, 300], [340, 320]);
    expect(hook.result.current.offset).toEqual({ x: 40, y: 20 });
    hook.rerender({ open: false });
    hook.rerender({ open: true });
    expect(hook.result.current.offset).toEqual({ x: 0, y: 0 });
    expect(hook.result.current.style).toBeUndefined();
  });

  it("窓の大きさが変わったら中央へ戻す(動かした後に窓を縮めて外に残らないように)", () => {
    const { hook, drag } = setup();
    drag([300, 300], [340, 320]);
    expect(hook.result.current.offset).toEqual({ x: 40, y: 20 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(hook.result.current.offset).toEqual({ x: 0, y: 0 });
  });

  it("スマホ幅(enabled=false)では動かさず、つかむ口も渡さない", () => {
    const { hook } = setup(false);
    expect(hook.result.current.handleProps).toEqual({});
    expect(hook.result.current.style).toBeUndefined();
  });
});
