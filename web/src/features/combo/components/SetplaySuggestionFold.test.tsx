// M58-01 §4.3: 自動提案の開閉。★2026-11-17(開発者の要望): 初めから開いて始まる。開いた状態は覚えない。中身は変えない。
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import "@/lib/i18n";
import { jaLabel } from "@/test/ja-label";
import SetplaySuggestionFold from "./SetplaySuggestionFold";

const Body = () => <section data-testid="setplay-section">中身</section>;

describe("M58-01 SetplaySuggestionFold", () => {
  it("★★開いて始まる(2026-11-17・開発者の要望)", () => {
    render(<SetplaySuggestionFold><Body /></SetplaySuggestionFold>);
    const toggle = screen.getByTestId("setplay-section-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.textContent).toContain(jaLabel("comboDetail.suggestion.close"));
    expect(screen.getByTestId("setplay-section")).toBeTruthy();
  });

  it("押すと閉じて中身が外れ、もう一度押すと開く", () => {
    render(<SetplaySuggestionFold><Body /></SetplaySuggestionFold>);
    const toggle = screen.getByTestId("setplay-section-toggle");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("setplay-section")).toBeNull();
    expect(toggle.textContent).toContain(jaLabel("setplay.heading"));
    fireEvent.click(toggle);
    expect(screen.getByTestId("setplay-section")).toBeTruthy();
  });

  it("★開閉の状態は覚えない(閉じてからマウントし直すと開いている)", () => {
    const { unmount } = render(<SetplaySuggestionFold><Body /></SetplaySuggestionFold>);
    fireEvent.click(screen.getByTestId("setplay-section-toggle"));
    unmount();
    render(<SetplaySuggestionFold><Body /></SetplaySuggestionFold>);
    expect(screen.getByTestId("setplay-section")).toBeTruthy();
  });
});
