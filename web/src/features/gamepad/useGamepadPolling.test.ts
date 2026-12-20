import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useGamepadPolling } from "./useGamepadPolling";

// ★M66-01 §4.4: 切断の通知(gamepaddisconnected)の後に、同じ機体が押下を変えずに選び直されたとき、
//   snapshot が空のまま(status だけ connected)にならないことを見る。
//   ★rAF と navigator.getGamepads を差し替え、フレームを手で 1 つずつ回す。

let pads: (Gamepad | null)[] = [];
let rafQueue = new Map<number, FrameRequestCallback>();
let rafSeq = 0;
let now = 1000;

function makePad(index: number, pressed: number[]): Gamepad {
  return {
    id: "pad",
    index,
    mapping: "standard",
    connected: true,
    timestamp: 0,
    axes: [0, 0],
    buttons: Array.from({ length: 4 }, (_, i) => ({
      pressed: pressed.includes(i),
      touched: pressed.includes(i),
      value: pressed.includes(i) ? 1 : 0,
    })),
    hapticActuators: [],
    vibrationActuator: null,
  } as unknown as Gamepad;
}

function frame() {
  now += 10;
  const queued = [...rafQueue.values()];
  rafQueue = new Map();
  act(() => {
    for (const cb of queued) cb(now);
  });
}

function disconnectEvent(index: number) {
  const event = new Event("gamepaddisconnected");
  Object.defineProperty(event, "gamepad", { value: { index } });
  act(() => {
    window.dispatchEvent(event);
  });
}

beforeEach(() => {
  pads = [];
  rafQueue = new Map();
  rafSeq = 0;
  now = 1000;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    rafSeq += 1;
    rafQueue.set(rafSeq, cb);
    return rafSeq;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    rafQueue.delete(id);
  });
  Object.defineProperty(navigator, "getGamepads", {
    configurable: true,
    value: () => pads,
  });
});

afterEach(() => {
  delete (navigator as unknown as { getGamepads?: unknown }).getGamepads;
  vi.unstubAllGlobals();
});

describe("useGamepadPolling の切断の通知(M66-01 §4.4)", () => {
  it("★切断の通知の後、同じ機体が押下を変えずに選び直されたら snapshot が入る", () => {
    const { result } = renderHook(() => useGamepadPolling(true));
    pads = [makePad(0, [0])];
    frame();
    expect(result.current.status).toBe("connected");
    expect(result.current.snapshot?.index).toBe(0);

    // まだ一覧に居る機体の切断の通知(押下は弱 P のまま)。
    disconnectEvent(0);
    expect(result.current.status).toBe("disconnected");
    expect(result.current.snapshot).toBeNull();
    expect(result.current.axesBaseline).toBeNull();

    frame();
    expect(result.current.status).toBe("connected");
    expect(result.current.snapshot).not.toBeNull();
    expect(result.current.snapshot?.index).toBe(0);
    expect(result.current.snapshot?.buttons[0].pressed).toBe(true);
    // 軸の静止値も選び直しで戻る。
    expect(result.current.axesBaseline).toEqual([0, 0]);
  });

  it("対照: 使っていない機体の切断の通知では何も変わらない", () => {
    const { result } = renderHook(() => useGamepadPolling(true));
    pads = [makePad(0, [0])];
    frame();
    const before = result.current.snapshot;
    disconnectEvent(3);
    expect(result.current.status).toBe("connected");
    expect(result.current.snapshot).toBe(before);
  });

  it("対照: 機体が 0 台になる経路でも、戻ったら snapshot が入る(今のまま)", () => {
    const { result } = renderHook(() => useGamepadPolling(true));
    pads = [makePad(0, [0])];
    frame();
    pads = [];
    frame();
    expect(result.current.status).toBe("disconnected");
    pads = [makePad(0, [0])];
    frame();
    expect(result.current.status).toBe("connected");
    expect(result.current.snapshot?.index).toBe(0);
  });
});
