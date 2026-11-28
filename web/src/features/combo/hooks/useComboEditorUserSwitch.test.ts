import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useComboEditorUserSwitch } from "./useComboEditorUserSwitch";

// ★M57-01(F-03 の画面・§9.4-2 (a)): 編集中に別のタブで利用者が切り替わったら作り直す。
//   dirty でなければ確かめずに読み込み直す ／ dirty なら確かめる。

let mockCurrent: { id: number; name: string } | null = { id: 1, name: "A" };
vi.mock("@/features/user/CurrentUserProvider", () => ({
  useCurrentUser: () => ({ current: mockCurrent, multiUser: true, reselect: () => {} }),
}));

const reload = vi.fn();
const originalLocation = window.location;

beforeEach(() => {
  mockCurrent = { id: 1, name: "A" };
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...originalLocation, reload },
  });
});

afterEach(() => {
  Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
});

describe("useComboEditorUserSwitch", () => {
  it("利用者が変わらなければ何もしない", () => {
    const { result, rerender } = renderHook(({ dirty }) => useComboEditorUserSwitch(dirty), {
      initialProps: { dirty: true },
    });
    rerender({ dirty: true });
    expect(result.current.userSwitchConfirmOpen).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("dirty でなければ、切り替わった時点で確かめずに読み込み直す", () => {
    const { result, rerender } = renderHook(({ dirty }) => useComboEditorUserSwitch(dirty), {
      initialProps: { dirty: false },
    });
    mockCurrent = { id: 2, name: "B" };
    rerender({ dirty: false });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(result.current.userSwitchConfirmOpen).toBe(false);
  });

  it("dirty なら確かめる(読み込み直さない)。［読み込み直す］で読み込み直す", () => {
    const { result, rerender } = renderHook(({ dirty }) => useComboEditorUserSwitch(dirty), {
      initialProps: { dirty: true },
    });
    mockCurrent = { id: 2, name: "B" };
    rerender({ dirty: true });
    expect(reload).not.toHaveBeenCalled();
    expect(result.current.userSwitchConfirmOpen).toBe(true);
    expect(result.current.switchedUserName).toBe("B");
    act(() => result.current.reloadForUserSwitch());
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("［このまま続ける］を選んだら、その利用者についてはもう聞かない", () => {
    const { result, rerender } = renderHook(({ dirty }) => useComboEditorUserSwitch(dirty), {
      initialProps: { dirty: true },
    });
    mockCurrent = { id: 2, name: "B" };
    rerender({ dirty: true });
    act(() => result.current.keepAfterUserSwitch());
    rerender({ dirty: true });
    expect(result.current.userSwitchConfirmOpen).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    // さらに別の利用者へ切り替わったら、また聞く。
    mockCurrent = { id: 3, name: "C" };
    rerender({ dirty: true });
    expect(result.current.userSwitchConfirmOpen).toBe(true);
  });

  it("★［このまま続ける］の後で dirty でなくなっても(保存 ・取り消し)、黙って読み込み直さない(レビュー 中-1)", () => {
    const { result, rerender } = renderHook(({ dirty }) => useComboEditorUserSwitch(dirty), {
      initialProps: { dirty: true },
    });
    mockCurrent = { id: 2, name: "B" };
    rerender({ dirty: true });
    act(() => result.current.keepAfterUserSwitch());
    rerender({ dirty: false });
    rerender({ dirty: false });
    expect(reload).not.toHaveBeenCalled();
    expect(result.current.userSwitchConfirmOpen).toBe(false);
  });

  it("開いたときに利用者が未定なら、最初に決まった利用者を基準にする(作り直さない)", () => {
    mockCurrent = null;
    const { result, rerender } = renderHook(({ dirty }) => useComboEditorUserSwitch(dirty), {
      initialProps: { dirty: false },
    });
    mockCurrent = { id: 5, name: "E" };
    rerender({ dirty: false });
    rerender({ dirty: false });
    expect(reload).not.toHaveBeenCalled();
    expect(result.current.userSwitchConfirmOpen).toBe(false);
  });
});
