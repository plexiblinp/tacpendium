// M51-02a: セットプレイの基本情報の言語（ja は移す前の文言 ・en は英語）。

import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import { SetupBasicInfoForm } from "./SetupBasicInfoForm";

const mockName = vi.hoisted(() => ({ value: "" }));

vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacterName: () => mockName.value,
}));

function renderForm() {
  return render(
    <SetupBasicInfoForm characterId={1} name={null} description={null} onChange={() => {}} />,
  );
}

describe("M51-02a SetupBasicInfoForm の言語", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja: 見出し ・欄の名前 ・必須の案内 ・placeholder が今の文言で出る", async () => {
    await i18n.changeLanguage("ja");
    const { container } = renderForm();
    expect(container.querySelector("fieldset")?.textContent).toBe(
      "基本情報キャラクター未選択名前 必須セットプレイ名は必須です説明 (任意)",
    );
    expect(screen.getByPlaceholderText("セットプレイ名")).toBeTruthy();
    expect(screen.getByPlaceholderText("セットプレイの説明")).toBeTruthy();
  });

  it("en: 英語で出る", async () => {
    await i18n.changeLanguage("en");
    const { container } = renderForm();
    expect(container.querySelector("fieldset")?.textContent).toBe(
      "Basic infoCharacterNot selectedName RequiredSet play name is requiredDescription (optional)",
    );
    expect(screen.getByPlaceholderText("Set play name")).toBeTruthy();
    expect(screen.getByPlaceholderText("Set play description")).toBeTruthy();
  });
});
