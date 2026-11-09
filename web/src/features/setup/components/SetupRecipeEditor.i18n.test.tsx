// M51-02a: セットプレイのレシピ編集の言語（ja は移す前の文言 ・en は英語）。

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useMovesByCharacter } from "@/features/moves/api";
import i18n from "@/lib/i18n";

import type { SetupStepInput } from "../types";
import { SetupRecipeEditor } from "./SetupRecipeEditor";

vi.mock("@/features/moves/api", () => ({
  useMovesByCharacter: vi.fn(),
  useCommandIndex: () => ({ data: undefined }),
}));

vi.mock("@/features/combo/components/VirtualController/VirtualController", () => ({
  VirtualController: () => null,
}));

vi.mock("@/features/combo/components/ModifiersEditor", () => ({
  ModifiersEditor: () => null,
}));

const mockUseMoves = vi.mocked(useMovesByCharacter);

function renderEditor(steps: SetupStepInput[]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    React.createElement(
      QueryClientProvider,
      { client: qc },
      <SetupRecipeEditor characterId={1} steps={steps} onChange={() => {}} />,
    ),
  );
}

describe("M51-02a SetupRecipeEditor の言語", () => {
  beforeEach(() => {
    mockUseMoves.mockReturnValue({ data: [], isLoading: true } as never);
  });
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja: 見出し ・全技一覧 ・絞り込み ・追加 ・件数 ・技が無いときの表記が今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    renderEditor([{ moveId: 42 }]);
    expect(screen.getByText("レシピ")).toBeTruthy();
    expect(screen.getByTestId("recipe-pulldown-toggle").textContent).toBe("▶ 全技一覧から選ぶ");
    expect(screen.getByText("ボタンで入れられない細かい技名はこちら")).toBeTruthy();
    expect(screen.getByText("技 #42")).toBeTruthy();
    expect(screen.getByText("1 ステップ")).toBeTruthy();

    fireEvent.click(screen.getByTestId("recipe-pulldown-toggle"));
    expect(screen.getByTestId("recipe-pulldown-toggle").textContent).toBe("▼ 全技一覧を閉じる");
    expect(screen.getByText("区分で絞り込み:")).toBeTruthy();
    expect(screen.getByRole("option", { name: "すべて" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "技を読み込み中..." })).toBeTruthy();
    expect(screen.getByTestId("recipe-add-step").textContent).toBe("ステップ追加");
  });

  it("ja: ステップが空のときの表示", async () => {
    await i18n.changeLanguage("ja");
    renderEditor([]);
    expect(screen.getByTestId("setup-recipe-steps-empty").textContent).toBe(
      "まだステップがありません。技を選んで追加してください。",
    );
  });

  it("en: 英語で出る(技の表記はデータのまま)", async () => {
    await i18n.changeLanguage("en");
    const { unmount } = renderEditor([{ moveId: 42 }]);
    expect(screen.getByText("Recipe")).toBeTruthy();
    expect(screen.getByTestId("recipe-pulldown-toggle").textContent).toBe("▶ Choose from all moves");
    expect(screen.getByText("Move #42")).toBeTruthy();
    expect(screen.getByText("1 steps")).toBeTruthy();
    fireEvent.click(screen.getByTestId("recipe-pulldown-toggle"));
    expect(screen.getByText("Filter by category:")).toBeTruthy();
    expect(screen.getByRole("option", { name: "All" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Loading moves..." })).toBeTruthy();
    expect(screen.getByTestId("recipe-add-step").textContent).toBe("Add step");
    unmount();
    renderEditor([]);
    expect(screen.getByTestId("setup-recipe-steps-empty").textContent).not.toMatch(/[ぁ-んァ-ン一-龥]/);
  });
});
