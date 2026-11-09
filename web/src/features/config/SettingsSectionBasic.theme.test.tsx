import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import "@/lib/i18n";
import { UI_THEME_STORAGE_KEY, resetThemeStateForTest } from "@/lib/theme";
import { stubMatchMedia } from "@/test/stub-match-media";

import SettingsSectionBasic from "./SettingsSectionBasic";
import type { ConfigResponse } from "./types";

// M50-01: 設定画面の配色の 3 択(明るい ／ 暗い ／ OS に従う)。

vi.mock("@/features/preset/api", () => ({
  usePresets: () => ({ data: [], isLoading: false }),
}));
vi.mock("@/features/mycombo/components/CharacterSelector", () => ({ default: () => null }));
vi.mock("@/features/combo/components/PresetSwitcher", () => ({ default: () => null }));

const config = { defaults: { characterId: null, presetId: null } } as unknown as ConfigResponse;

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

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

describe("SettingsSectionBasic の配色", () => {
  it("保存が無ければ「OS の設定に従う」を選んでおり、3 つの選択肢を出す", () => {
    render(<SettingsSectionBasic config={config} />, { wrapper });
    const select = screen.getByTestId("settings-theme-select") as HTMLSelectElement;
    expect(select.value).toBe("system");
    expect([...select.options].map((o) => [o.value, o.text])).toEqual([
      ["light", "明るい"],
      ["dark", "暗い"],
      ["system", "OS の設定に従う"],
    ]);
    expect(screen.getByLabelText("配色")).toBe(select);
  });

  it("選んだ時点で反映し保存する(保存ボタンを経由しない)", () => {
    mm = stubMatchMedia(false);
    render(<SettingsSectionBasic config={config} />, { wrapper });
    const select = screen.getByTestId("settings-theme-select") as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "dark" } });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem(UI_THEME_STORAGE_KEY)).toBe(JSON.stringify("dark"));
    expect(select.value).toBe("dark");

    fireEvent.change(select, { target: { value: "system" } });
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem(UI_THEME_STORAGE_KEY)).toBe(JSON.stringify("system"));
  });
});
