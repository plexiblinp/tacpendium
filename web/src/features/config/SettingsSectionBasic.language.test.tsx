import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import { UI_LANGUAGE_STORAGE_KEY } from "@/lib/language";

import SettingsSectionBasic from "./SettingsSectionBasic";
import type { ConfigResponse } from "./types";

// M51-03: 設定画面の言語の選択肢は言語の一覧から 5 つ(言語名は各言語の自称)。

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

beforeEach(() => {
  localStorage.clear();
});

afterEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage("ja");
});

describe("SettingsSectionBasic の言語(M51-03)", () => {
  it("選択肢は 5 つで、言語名は自称 ・lang 付き", () => {
    render(<SettingsSectionBasic config={config} />, { wrapper });
    const select = screen.getByTestId("settings-language-select") as HTMLSelectElement;
    expect([...select.options].map((o) => [o.value, o.text, o.lang])).toEqual([
      ["ja", "日本語", "ja"],
      ["en", "English", "en"],
      ["zh-Hans", "简体中文", "zh-Hans"],
      ["zh-Hant", "繁體中文", "zh-Hant"],
      ["ko", "한국어", "ko"],
    ]);
    expect(select.value).toBe("ja");
  });

  it("繁體中文 を選ぶと切り替わり保存される(<html lang> は zh-Hant)", async () => {
    render(<SettingsSectionBasic config={config} />, { wrapper });
    fireEvent.change(screen.getByTestId("settings-language-select"), { target: { value: "zh-Hant" } });
    expect(JSON.parse(localStorage.getItem(UI_LANGUAGE_STORAGE_KEY) ?? "null")).toBe("zh-Hant");
    expect(i18n.language).toBe("zh-Hant");
    expect(document.documentElement.lang).toBe("zh-Hant");
    expect(((await screen.findByTestId("settings-language-select")) as HTMLSelectElement).value).toBe("zh-Hant");
  });
});
