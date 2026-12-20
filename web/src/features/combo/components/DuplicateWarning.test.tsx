import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import i18n from "@/lib/i18n";

import type { ValidationIssue } from "../types";
import { DuplicateWarning } from "./DuplicateWarning";

// M45-03 §4.4: 重複(VAL-C02)のダイアログから既存のコンボの詳細へ行けること
// (DES-006 §11.2「重複している既存コンボへのリンクを表示」)。
// ★文言は変えない。リンクは details.existingComboId があるときだけ出す。

function renderWarning(issue: ValidationIssue | null) {
  return render(
    <MemoryRouter useTransitions={false}>
      <DuplicateWarning open issue={issue} onOpenChange={() => {}} />
    </MemoryRouter>,
  );
}

const baseIssue: ValidationIssue = {
  code: "VAL-C02",
  severity: "error",
  message: "同一キャラ・同一レシピ・同一状況のコンボが既に存在します(id=42)",
};

describe("DuplicateWarning", () => {
  it("existingComboId があれば /combos/:id へのリンクを出す", () => {
    renderWarning({ ...baseIssue, details: { existingComboId: 42 } });
    const link = screen.getByTestId("duplicate-warning-existing-link");
    expect(link.getAttribute("href")).toBe("/combos/42");
    expect(link.textContent).toBe("既存コンボの詳細を見る");
  });

  it("existingComboId が無ければリンクを出さない", () => {
    renderWarning(baseIssue);
    expect(screen.queryByTestId("duplicate-warning-existing-link")).toBeNull();
  });

  it("従来の文言はそのまま出る", () => {
    renderWarning({ ...baseIssue, details: { existingComboId: 42 } });
    expect(screen.getByText("重複コンボの警告")).toBeTruthy();
    expect(screen.getByText("入力内容と同一のコンボが既に登録されています。重複は登録できません。")).toBeTruthy();
    expect(screen.getByText(/\[VAL-C02\]/)).toBeTruthy();
  });
});

// M51-02a: ja は移す前の文言のまま、en は英語。
describe("DuplicateWarning の言語(M51-02a)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja: 見出し・本文・閉じるが今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    renderWarning(baseIssue);
    expect(screen.getByText("重複コンボの警告")).toBeTruthy();
    expect(
      screen.getByText("入力内容と同一のコンボが既に登録されています。重複は登録できません。"),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "閉じる" })).toBeTruthy();
  });

  it("en: 見出し・本文・閉じるが英語で出る", async () => {
    await i18n.changeLanguage("en");
    renderWarning(null);
    expect(screen.getByText("Duplicate combo")).toBeTruthy();
    expect(
      screen.getByText(
        "A combo identical to this input is already registered. Duplicates cannot be saved.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
  });
});
