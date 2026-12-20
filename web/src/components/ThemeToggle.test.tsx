import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import "@/lib/i18n";
import { UI_THEME_STORAGE_KEY, resetThemeStateForTest } from "@/lib/theme";
import { stubMatchMedia } from "@/test/stub-match-media";

import Header from "./Header";
import { ThemeToggle } from "./ThemeToggle";

// M50-01: 共通ヘッダの配色の反転(仮置き＝`D-1247` B ・形は §9.4-2 (a))。

let mm: ReturnType<typeof stubMatchMedia> | null = null;

beforeEach(() => {
  localStorage.clear();
  resetThemeStateForTest();
  document.documentElement.classList.remove("dark");
});

afterEach(() => {
  mm?.restore();
  mm = null;
  localStorage.clear();
  resetThemeStateForTest();
  document.documentElement.classList.remove("dark");
});

describe("ThemeToggle", () => {
  it("押すたびに明るい ⇄ 暗いへ反転し、明示の値を保存する", async () => {
    mm = stubMatchMedia(false);
    render(<ThemeToggle />);
    const button = screen.getByTestId("header-theme-toggle");
    expect(button.getAttribute("data-theme-resolved")).toBe("light");
    expect(button.getAttribute("aria-label")).toBe("暗い配色にする");

    await userEvent.click(button);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem(UI_THEME_STORAGE_KEY)).toBe(JSON.stringify("dark"));
    expect(button.getAttribute("aria-label")).toBe("明るい配色にする");

    await userEvent.click(button);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem(UI_THEME_STORAGE_KEY)).toBe(JSON.stringify("light"));
  });

  it("OS が暗い(system)ときは「明るくする」側から始まり、押すと light を保存する", async () => {
    mm = stubMatchMedia(true);
    render(<ThemeToggle />);
    const button = screen.getByTestId("header-theme-toggle");
    expect(button.getAttribute("data-theme-resolved")).toBe("dark");
    await userEvent.click(button);
    expect(localStorage.getItem(UI_THEME_STORAGE_KEY)).toBe(JSON.stringify("light"));
  });

  it("OS の設定が変わると表示が追随する(保存が無いとき)", () => {
    mm = stubMatchMedia(false);
    render(<ThemeToggle />);
    const button = screen.getByTestId("header-theme-toggle");
    act(() => mm!.set(true));
    expect(button.getAttribute("data-theme-resolved")).toBe("dark");
  });

  it("共通ヘッダに 1 か所だけ置かれている(言語メニューの隣)", () => {
    render(
      <MemoryRouter useTransitions={false} initialEntries={["/combos"]}>
        <Header />
      </MemoryRouter>,
    );
    const toggles = screen.getAllByTestId("header-theme-toggle");
    expect(toggles).toHaveLength(1);
    expect(toggles[0].nextElementSibling?.getAttribute("data-testid")).toBe("header-language");
  });
});
