import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import i18n from "@/lib/i18n";
import type { SetupSummary } from "@/features/setup/types";

import { CharacterChangeConfirmDialog } from "./CharacterChangeConfirmDialog";
import { ComboDraftToggleField } from "./ComboDraftToggleField";
import { KnockdownAdvantageChangeModal } from "./KnockdownAdvantageChangeModal";
import { MassPercentInput } from "./MassPercentInput";
import { PutConfirmDialog } from "./PutConfirmDialog";
import { SetupRegistrationSection } from "./SetupRegistrationSection";
import { SetupSelectorModal } from "./SetupSelectorModal";

// M51-02a: エディタの部品の文言は言語に従う。
// ★ja の期待は移す前の文言(直書きだった文字列)そのままである。1 字でも変わったら赤になる。
// ★en は英語であること(日本語の文字が 1 つも混ざらないこと)だけを見る箇所と、代表の語を見る箇所がある。

vi.mock("@/features/setup/components/SetupRecipeEditor", () => ({
  SetupRecipeEditor: () => <div data-testid="setup-recipe-editor" />,
}));

vi.mock("@/features/setup/hooks/useSetupCandidatesByKnockdown", () => ({
  useSetupCandidatesByKnockdown: () => ({ data: [], isLoading: false }),
}));

const JAPANESE = /[ぁ-んァ-ヶ一-龠]/;

const makeSetup = (id: number, name: string | null = `既存セットプレイ${id}`): SetupSummary => ({
  id,
  characterId: 1,
  name,
  description: null,
  stepCount: 2,
  version: 1,
  defaultRecipe: "",
  parentComboIds: [1],
});

afterEach(async () => {
  await i18n.changeLanguage("ja");
});

describe("PutConfirmDialog の言語(M51-02a)", () => {
  it("ja: 移す前の文言", async () => {
    await i18n.changeLanguage("ja");
    render(<PutConfirmDialog open onOpenChange={vi.fn()} onConfirm={vi.fn()} />);
    const dialog = screen.getByRole("alertdialog");
    expect(screen.getByText("確認: コンボの再登録になります")).toBeTruthy();
    expect(
      screen.getByText(
        "この編集はコンボの再登録となります（古いコンボはゴミ箱へ移動）。続行しますか?",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "キャンセル" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "再登録する" })).toBeTruthy();
    expect(dialog.textContent).toMatch(JAPANESE);
  });

  it("en: 英語になる", async () => {
    await i18n.changeLanguage("en");
    render(<PutConfirmDialog open onOpenChange={vi.fn()} onConfirm={vi.fn()} />);
    const dialog = screen.getByRole("alertdialog");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Re-register" })).toBeTruthy();
    expect(dialog.textContent).not.toMatch(JAPANESE);
  });
});

describe("CharacterChangeConfirmDialog の言語(M51-02a)", () => {
  const renderIt = () =>
    render(
      <CharacterChangeConfirmDialog
        open
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

  it("ja: 移す前の文言(JSX の改行は空白 1 つに畳まれていた)", async () => {
    await i18n.changeLanguage("ja");
    renderIt();
    expect(
      screen.getByText("確認: キャラクターを変更すると入力内容が破棄されます"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "レシピ・始動技・束ねたセットプレイは選択キャラクターの技で構成されるため、 キャラクターを変更すると現在の入力内容は引き継げません。変更しますか?",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "キャンセル" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "変更して入力を破棄" })).toBeTruthy();
  });

  it("en: 英語になる", async () => {
    await i18n.changeLanguage("en");
    renderIt();
    expect(screen.getByRole("button", { name: "Change and discard input" })).toBeTruthy();
    expect(screen.getByRole("alertdialog").textContent).not.toMatch(JAPANESE);
  });
});

describe("KnockdownAdvantageChangeModal の言語(M51-02a)", () => {
  const renderIt = (setups: SetupSummary[]) =>
    render(
      <KnockdownAdvantageChangeModal
        open
        linkedSetups={setups}
        onConfirm={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );

  it("ja: 移す前の文言(件数を埋めた文・選択肢・ボタン・名前の無い行)", async () => {
    await i18n.changeLanguage("ja");
    const user = userEvent.setup();
    renderIt([makeSetup(1), makeSetup(2, null)]);
    expect(screen.getByText("セットプレイの引き継ぎ確認")).toBeTruthy();
    expect(
      screen.getByText(
        "knockdown_advantage が変わるため、紐づくセットプレイ 2 件が成立しなくなる可能性があります。 引き継ぎますか？",
      ),
    ).toBeTruthy();
    expect(screen.getByText("すべて引き継ぐ")).toBeTruthy();
    expect(screen.getByText("紐付けをすべて外す")).toBeTruthy();
    expect(screen.getByText("キャンセル")).toBeTruthy();
    expect(screen.getByText("保存続行")).toBeTruthy();
    await user.click(screen.getByText("個別に選択"));
    expect(screen.getByText("既存セットプレイ1")).toBeTruthy();
    expect(screen.getByText("セットプレイ #2")).toBeTruthy();
    expect(screen.getAllByText("2 ステップ")).toHaveLength(2);
  });

  it("en: 英語になる(セットプレイの名前はデータなので訳さない)", async () => {
    await i18n.changeLanguage("en");
    const user = userEvent.setup();
    renderIt([makeSetup(2, null)]);
    await user.click(screen.getByText("Choose individually"));
    expect(screen.getByText("Continue saving")).toBeTruthy();
    expect(screen.getByRole("dialog").textContent).not.toMatch(JAPANESE);
  });
});

describe("ComboDraftToggleField の言語(M51-02a)", () => {
  it("ja: 移す前の文言(inline と非 inline)", async () => {
    await i18n.changeLanguage("ja");
    const { container, unmount } = render(
      <ComboDraftToggleField checked={false} onChange={vi.fn()} />,
    );
    expect(screen.getByText("仮登録モード")).toBeTruthy();
    expect(
      screen.getByRole("switch", { name: "仮登録として保存(重複コンボの登録等を許容)" }),
    ).toBeTruthy();
    expect(container.querySelector("label")!.textContent).toBe(
      "仮登録として保存(重複コンボの登録等を許容)",
    );
    unmount();
    const inline = render(<ComboDraftToggleField inline checked={false} onChange={vi.fn()} />);
    expect(inline.container.querySelector("label")!.textContent).toBe(
      "仮登録として保存(重複コンボの登録等を許容)",
    );
  });

  it("en: 英語になる", async () => {
    await i18n.changeLanguage("en");
    const { container } = render(<ComboDraftToggleField checked={false} onChange={vi.fn()} />);
    expect(container.textContent).not.toMatch(JAPANESE);
    expect(
      screen.getByRole("switch").getAttribute("aria-label"),
    ).not.toMatch(JAPANESE);
  });
});

describe("MassPercentInput の言語(M51-02a)", () => {
  const renderIt = () =>
    render(
      <MassPercentInput
        mode="mass"
        testIdPrefix="m"
        value=""
        onChange={vi.fn()}
        ariaLabel="x"
      />,
    );

  it("ja: 上限の単位は移す前の文言", async () => {
    await i18n.changeLanguage("ja");
    renderIt();
    expect(screen.getByText("/ 160 マス")).toBeTruthy();
  });

  it("en: 英語になる", async () => {
    await i18n.changeLanguage("en");
    const { container } = renderIt();
    expect(container.textContent).toContain("160");
    expect(container.textContent).not.toMatch(JAPANESE);
  });
});

describe("SetupRegistrationSection / SetupInputRow / SetupSelectorModal の言語(M51-02a)", () => {
  const renderIt = () =>
    render(
      <SetupRegistrationSection
        value={[{ characterId: 1, name: null, description: null, steps: [] }]}
        onChange={vi.fn()}
        characterId={1}
        knockdownAdvantage={null}
        linkedSetups={[makeSetup(5, null)]}
        onLinkedSetupsChange={vi.fn()}
      />,
    );

  it("ja: 移す前の文言", async () => {
    await i18n.changeLanguage("ja");
    renderIt();
    const section = screen.getByTestId("combo-editor-setup-section");
    expect(section.textContent).toContain("このコンボに紐づくセットプレイ");
    expect(screen.getByText("紐付け予定の既存セットプレイ")).toBeTruthy();
    expect(screen.getByText("セットプレイ #5")).toBeTruthy();
    expect(screen.getByText("取消")).toBeTruthy();
    expect(screen.getByText("+ セットプレイを追加")).toBeTruthy();
    // SetupInputRow
    expect(screen.getByText("セットプレイ 1")).toBeTruthy();
    expect(screen.getByText("削除")).toBeTruthy();
    expect(screen.getByPlaceholderText("セットプレイ名")).toBeTruthy();
    expect(screen.getByText("セットプレイ名は必須です")).toBeTruthy();
    expect(screen.getByPlaceholderText("説明（省略可）")).toBeTruthy();
    expect(screen.getByText("説明")).toBeTruthy();
    expect(screen.getByText("必須").parentElement!.textContent).toBe("名前 必須");
    expect(screen.getByTestId("setup-input-recipe-summary-0").textContent).toBe("（レシピなし）");
    // SetupSelectorModal
    await userEvent.setup().click(screen.getByText("既存のセットプレイを紐付け"));
    expect(screen.getByText("既存セットプレイから紐付け")).toBeTruthy();
    expect(screen.getByText("既存のセットプレイを選択して紐付けます")).toBeTruthy();
    expect(screen.getByText("同一有利フレームの紐付け候補がありません")).toBeTruthy();
  });

  it("en: 英語になる", async () => {
    await i18n.changeLanguage("en");
    renderIt();
    const section = screen.getByTestId("combo-editor-setup-section");
    expect(section.textContent).not.toMatch(JAPANESE);
    await userEvent.setup().click(screen.getByRole("button", { name: "Link an existing setplay" }));
    expect(screen.getByRole("dialog").textContent).not.toMatch(JAPANESE);
  });
});

describe("SetupSelectorModal の読み込み中(M51-02a)", () => {
  it("ja / en", async () => {
    const mod = await import("@/features/setup/hooks/useSetupCandidatesByKnockdown");
    const spy = vi
      .spyOn(mod, "useSetupCandidatesByKnockdown")
      .mockReturnValue({ data: undefined, isLoading: true } as unknown as ReturnType<
        typeof mod.useSetupCandidatesByKnockdown
      >);
    await i18n.changeLanguage("ja");
    const props = {
      open: true,
      characterId: 1,
      knockdownAdvantage: 3,
      excludeSetupIds: [],
      onSelect: vi.fn(),
      onOpenChange: vi.fn(),
    };
    const { unmount } = render(<SetupSelectorModal {...props} />);
    expect(screen.getByText("読み込み中...")).toBeTruthy();
    unmount();
    await i18n.changeLanguage("en");
    render(<SetupSelectorModal {...props} />);
    expect(screen.getByRole("dialog").textContent).not.toMatch(JAPANESE);
    spy.mockRestore();
  });
});
