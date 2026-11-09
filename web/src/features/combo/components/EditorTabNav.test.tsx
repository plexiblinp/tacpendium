import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// M51-02a: 部品が locale を引くようになったため、実物の i18n(ja)を読む。
import "@/lib/i18n";
import { COMBO_EDITOR_TABS, type ComboEditorTab } from "../editorTabs";
import { EditorTabNav } from "./EditorTabNav";

// ★★M48-02(CHANGE-247 g・#19 の残課題): タブの下の「1 前 ／ 2 次 ／ 3 レシピ」。
//   開発者の逐語＝「そこにフォーカスが当たっている時に数字入力で遷移」。

function Harness({
  initial = "basic",
  tabs = COMBO_EDITOR_TABS,
}: {
  initial?: ComboEditorTab;
  tabs?: readonly ComboEditorTab[];
}) {
  const [active, setActive] = useState<ComboEditorTab>(initial);
  return (
    <>
      <span data-testid="active">{active}</span>
      <input data-testid="outside-input" />
      <EditorTabNav visibleTabs={tabs} activeTab={active} onSelect={setActive} />
    </>
  );
}

const btn = (id: string) => screen.getByTestId(id) as HTMLButtonElement;
const active = () => screen.getByTestId("active").textContent;

describe("EditorTabNav(M48-02)", () => {
  it("番号は固定で 1＝前・2＝次・3＝レシピ。行き先のタブ名が出る", () => {
    render(<Harness initial="customStates" />);
    expect(btn("combo-editor-tab-nav-prev").textContent).toBe("1前: 基本情報");
    expect(btn("combo-editor-tab-nav-next").textContent).toBe("2次: レシピ");
    expect(btn("combo-editor-go-to-recipe").textContent).toBe("3レシピ");
  });

  it("先頭のタブでは「前」、レシピタブでは「レシピ」、末尾では「次」が押せない(番号はずれない)", () => {
    const { unmount } = render(<Harness initial="basic" />);
    expect(btn("combo-editor-tab-nav-prev").disabled).toBe(true);
    expect(btn("combo-editor-tab-nav-next").disabled).toBe(false);
    unmount();
    const r2 = render(<Harness initial="recipe" />);
    expect(btn("combo-editor-go-to-recipe").disabled).toBe(true);
    r2.unmount();
    render(<Harness initial="links" />);
    expect(btn("combo-editor-tab-nav-next").disabled).toBe(true);
    expect(btn("combo-editor-tab-nav-next").textContent).toBe("2次");
  });

  it("数字キーの存在は aria-keyshortcuts で伝える(手掛かりの数字は aria-hidden)", () => {
    render(<Harness initial="customStates" />);
    expect(btn("combo-editor-tab-nav-prev").getAttribute("aria-keyshortcuts")).toBe("1");
    expect(btn("combo-editor-tab-nav-next").getAttribute("aria-keyshortcuts")).toBe("2");
    expect(btn("combo-editor-go-to-recipe").getAttribute("aria-keyshortcuts")).toBe("3");
  });

  it("★追補: 群にフォーカスがあるときは他の欄と同じ青い帯(focus-within:bg-info-subtle)を出す", () => {
    render(<Harness initial="basic" />);
    expect(screen.getByTestId("combo-editor-tab-nav").className).toContain(
      "focus-within:bg-info-subtle",
    );
  });

  it("★追補②: 群で ↑ を押すと onBackToFields(最後の欄へ戻る)。渡されなければ何もしない", () => {
    const onBack = vi.fn();
    render(
      <EditorTabNav
        visibleTabs={COMBO_EDITOR_TABS}
        activeTab="links"
        onSelect={vi.fn()}
        onBackToFields={onBack}
      />,
    );
    fireEvent.keyDown(screen.getByTestId("combo-editor-tab-nav"), { key: "ArrowUp" });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("クリックで前・次・レシピへ移る", () => {
    render(<Harness initial="basic" />);
    fireEvent.click(btn("combo-editor-tab-nav-next"));
    expect(active()).toBe("customStates");
    fireEvent.click(btn("combo-editor-tab-nav-prev"));
    expect(active()).toBe("basic");
    fireEvent.click(btn("combo-editor-go-to-recipe"));
    expect(active()).toBe("recipe");
  });

  it("★★群にフォーカスがあるとき、数字キー 1/2/3 で移る", () => {
    render(<Harness initial="basic" />);
    const group = screen.getByTestId("combo-editor-tab-nav");
    btn("combo-editor-tab-nav-next").focus();
    fireEvent.keyDown(group, { key: "2" });
    expect(active()).toBe("customStates");
    fireEvent.keyDown(group, { key: "2" });
    expect(active()).toBe("recipe");
    fireEvent.keyDown(group, { key: "1" });
    expect(active()).toBe("customStates");
    fireEvent.keyDown(group, { key: "3" });
    expect(active()).toBe("recipe");
    // ★押せない行き先(レシピタブで 3)は何もしない。
    fireEvent.keyDown(group, { key: "3" });
    expect(active()).toBe("recipe");
    // ★4 以降は割り当てていない。
    fireEvent.keyDown(group, { key: "4" });
    expect(active()).toBe("recipe");
  });

  it("★修飾キー付き・他のハンドラが扱ったキーは奪わない", () => {
    render(<Harness initial="basic" />);
    const group = screen.getByTestId("combo-editor-tab-nav");
    fireEvent.keyDown(group, { key: "2", altKey: true });
    fireEvent.keyDown(group, { key: "2", ctrlKey: true });
    expect(active()).toBe("basic");
    const ev = new KeyboardEvent("keydown", { key: "2", bubbles: true, cancelable: true });
    ev.preventDefault();
    group.dispatchEvent(ev);
    expect(active()).toBe("basic");
  });

  it("★★群の外(入力欄)で数字を打ってもタブは変わらない(document 全体では奪わない)", () => {
    render(<Harness initial="basic" />);
    const input = screen.getByTestId("outside-input");
    input.focus();
    fireEvent.keyDown(input, { key: "2" });
    fireEvent.keyDown(document, { key: "2" });
    expect(active()).toBe("basic");
  });

  it("群は順送りの 1 停止(roving tabindex)。受け手は押せる「次」", () => {
    render(<Harness initial="basic" />);
    const tabbable = screen
      .getAllByRole("button")
      .filter((b) => b.getAttribute("tabindex") === "0");
    expect(tabbable.map((b) => b.dataset.testid)).toEqual(["combo-editor-tab-nav-next"]);
  });

  it("末尾のタブでは受け手が「レシピ」になる(次が押せないため)", () => {
    render(<Harness initial="links" />);
    const tabbable = screen
      .getAllByRole("button")
      .filter((b) => b.getAttribute("tabindex") === "0");
    expect(tabbable.map((b) => b.dataset.testid)).toEqual(["combo-editor-go-to-recipe"]);
  });

  it("キャラ固有状態タブが無いときは、そのタブを飛ばす", () => {
    const onSelect = vi.fn();
    render(
      <EditorTabNav
        visibleTabs={["basic", "recipe", "oki", "links"]}
        activeTab="basic"
        onSelect={onSelect}
      />,
    );
    expect(btn("combo-editor-tab-nav-next").textContent).toBe("2次: レシピ");
    fireEvent.click(btn("combo-editor-tab-nav-next"));
    expect(onSelect).toHaveBeenCalledWith("recipe");
  });
});
