import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import { UI_LANGUAGE_STORAGE_KEY } from "@/lib/language";
import Step02Language from "./Step02Language";

// M51-01: 初回ウィザードで選んだ言語も保存される(設定画面と同じ selectLanguage を通る)。

afterEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage("ja");
});

describe("Step02Language", () => {
  it("English を選ぶと英語へ切り替わり、ui-language-v1 に保存される", async () => {
    render(<Step02Language onNext={vi.fn()} onPrev={vi.fn()} />);
    // 日本語のブラウザなので日本語が選択中
    expect(screen.getByTestId("wizard-language-ja").getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByTestId("wizard-language-en"));

    expect(JSON.parse(localStorage.getItem(UI_LANGUAGE_STORAGE_KEY) ?? "null")).toBe("en");
    expect(i18n.language).toBe("en");
    expect((await screen.findByTestId("wizard-language-en")).getAttribute("aria-pressed")).toBe("true");
  });

  it("日本語を選んでも保存される", () => {
    render(<Step02Language onNext={vi.fn()} onPrev={vi.fn()} />);
    fireEvent.click(screen.getByTestId("wizard-language-ja"));
    expect(JSON.parse(localStorage.getItem(UI_LANGUAGE_STORAGE_KEY) ?? "null")).toBe("ja");
  });

  // M51-03: 選択肢は言語の一覧から 5 つ(言語名は各言語の自称)。
  it("M51-03: 選択肢は 5 つで、言語名は自称", () => {
    render(<Step02Language onNext={vi.fn()} onPrev={vi.fn()} />);
    const labels = ["ja", "en", "zh-Hans", "zh-Hant", "ko"].map(
      (lang) => screen.getByTestId(`wizard-language-${lang}`).textContent,
    );
    expect(labels).toEqual(["日本語", "English", "简体中文", "繁體中文", "한국어"]);
  });

  it("M51-03: 简体中文 を選ぶと中国語(簡体)へ切り替わり、保存され <html lang> も zh-Hans", async () => {
    render(<Step02Language onNext={vi.fn()} onPrev={vi.fn()} />);
    fireEvent.click(screen.getByTestId("wizard-language-zh-Hans"));
    expect(JSON.parse(localStorage.getItem(UI_LANGUAGE_STORAGE_KEY) ?? "null")).toBe("zh-Hans");
    expect(i18n.language).toBe("zh-Hans");
    expect(document.documentElement.lang).toBe("zh-Hans");
    expect((await screen.findByTestId("wizard-language-zh-Hans")).getAttribute("aria-pressed")).toBe("true");
  });
});
