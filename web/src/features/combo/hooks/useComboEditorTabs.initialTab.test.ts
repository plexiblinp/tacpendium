// ★M58-01(§4.4): 指したタブで開く口(`?tab=`)。
// ★★今の振る舞い(タブを指さないとき＝基本情報で始まる)を変えていないことも、ここで見る。
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { CustomStateDef } from "../customStates";
import type { ComboEditorTab } from "../editorTabs";
import { useComboEditorTabs } from "./useComboEditorTabs";

const FLAG: CustomStateDef = { code: "denjin", name_ja: "電刃", type: "flag" };
const rootRef = { current: null };

function setup(
  initialTab: ComboEditorTab | null,
  defs: CustomStateDef[] = [],
  ready = true,
) {
  return renderHook(
    ({ d, r }: { d: CustomStateDef[]; r: boolean }) =>
      useComboEditorTabs(d, rootRef, null, false, initialTab, r),
    { initialProps: { d: defs, r: ready } },
  );
}

describe("M58-01 useComboEditorTabs の initialTab", () => {
  it("★指さないときは今のまま基本情報で始まる", () => {
    const { result } = setup(null, [FLAG]);
    expect(result.current.activeTab).toBe("basic");
  });

  it("★引数を省いても基本情報で始まる(一覧の中のフォーム ・既存の呼び手)", () => {
    const { result } = renderHook(() => useComboEditorTabs([], rootRef, null, false));
    expect(result.current.activeTab).toBe("basic");
  });

  it.each<ComboEditorTab>(["basic", "recipe", "oki", "links"])("%s を指すとそのタブで始まる", (tab) => {
    const { result } = setup(tab);
    expect(result.current.activeTab).toBe(tab);
  });

  it("★キャラ固有状態は、キャラの定義が届いてからそのタブを開く", () => {
    const { result, rerender } = setup("customStates", [], false);
    expect(result.current.activeTab).toBe("basic");
    rerender({ d: [FLAG], r: true });
    expect(result.current.activeTab).toBe("customStates");
  });

  it("★状態を持たないキャラでは、キャラの定義が届いても基本情報のまま(今の補正)", () => {
    const { result, rerender } = setup("customStates", [], false);
    rerender({ d: [], r: true });
    expect(result.current.activeTab).toBe("basic");
    // ★待っていた指定は捨てる。⇒ 後から状態を持つキャラへ替えても飛ばない。
    rerender({ d: [FLAG], r: true });
    expect(result.current.activeTab).toBe("basic");
  });

  it("★届く前に利用者がタブを動かしたら、待っていた指定は捨てる", () => {
    const { result, rerender } = setup("customStates", [], false);
    act(() => result.current.setActiveTab("recipe"));
    rerender({ d: [FLAG], r: true });
    expect(result.current.activeTab).toBe("recipe");
  });
});
