import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RECIPE_SPLIT_GRID_CLASS, RecipeSplitLayout } from "./RecipeSplitLayout";

// M58-02: レシピの入力面の 2 段の部品。
// ★幅(lg)で 2 段になることは jsdom では測れない ⇒ ここではクラスと、右の段を末尾へ送る規則だけを見る。
function setScroll(el: HTMLElement, scrollHeight: number, clientHeight: number) {
  Object.defineProperty(el, "scrollHeight", { configurable: true, value: scrollHeight });
  Object.defineProperty(el, "clientHeight", { configurable: true, value: clientHeight });
}

describe("RecipeSplitLayout(M58-02)", () => {
  it("左に盤 ・右に一覧を置き、lg で 3:2 の格子になる(1024 未満は縦＝space-y)", () => {
    render(<RecipeSplitLayout board={<p>盤</p>} steps={<p>一覧</p>} stepCount={0} />);
    const layout = screen.getByTestId("recipe-split-layout");
    expect(layout.className).toContain(RECIPE_SPLIT_GRID_CLASS);
    expect(RECIPE_SPLIT_GRID_CLASS).toBe("lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]");
    expect(layout.className).toContain("space-y-3");
    expect(layout.className).toContain("lg:space-y-0");
    expect(screen.getByTestId("recipe-split-board").textContent).toBe("盤");
    expect(screen.getByTestId("recipe-split-steps").textContent).toBe("一覧");
  });

  it("★手数が増えたら右の段を末尾へ送る ・減った ・同じでは送らない", () => {
    const { rerender } = render(<RecipeSplitLayout board={null} steps={null} stepCount={3} />);
    const right = screen.getByTestId("recipe-split-steps");
    setScroll(right, 900, 300);
    right.scrollTop = 0;

    rerender(<RecipeSplitLayout board={null} steps={null} stepCount={4} />);
    expect(right.scrollTop).toBe(900);

    right.scrollTop = 100;
    rerender(<RecipeSplitLayout board={null} steps={null} stepCount={3} />);
    expect(right.scrollTop).toBe(100);

    rerender(<RecipeSplitLayout board={null} steps={null} stepCount={3} />);
    expect(right.scrollTop).toBe(100);
  });

  it("最初の描画では送らない(開いたときは先頭から見せる)", () => {
    render(<RecipeSplitLayout board={null} steps={null} stepCount={20} />);
    expect(screen.getByTestId("recipe-split-steps").scrollTop).toBe(0);
  });

  it("★0 手で描いてから N 手を入れた(読み込み＝セットプレイの編集を開いた)ときは送らない(M58-02 レビュー 中-1)", () => {
    const { rerender } = render(<RecipeSplitLayout board={null} steps={null} stepCount={0} />);
    const right = screen.getByTestId("recipe-split-steps");
    setScroll(right, 900, 300);
    rerender(<RecipeSplitLayout board={null} steps={null} stepCount={20} />);
    expect(right.scrollTop).toBe(0);
    // その後に足したときは送る。
    rerender(<RecipeSplitLayout board={null} steps={null} stepCount={21} />);
    expect(right.scrollTop).toBe(900);
  });
});
