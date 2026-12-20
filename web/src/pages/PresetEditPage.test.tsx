import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import PresetEditPage, { collectDirtyAliases } from "./PresetEditPage";

// ★M51-02a の文言のテスト用。データ取得 ・Header ・キャラ選択は本テストの関心ではないので差し替える。
// ★返す値は毎回同じ参照にする(画面の useEffect が data の参照で回るため、新しい配列を返すと描画が止まらない)。
const mocked = vi.hoisted(() => ({
  presets: { data: [{ id: 7, code: "numpad", name: "ナンバリング記法", isBuiltin: true }], isLoading: false },
  aliases: { data: [], isLoading: false, isError: false },
  mutation: { mutate: () => {}, isPending: false },
  config: { data: { defaults: { characterId: 1 } } },
  invalidate: () => {},
}));
vi.mock("@/features/preset/api", () => ({
  PresetApiError: class PresetApiError extends Error {},
  usePresets: () => mocked.presets,
  usePresetAliases: () => mocked.aliases,
  useUpdatePreset: () => mocked.mutation,
  useRebuildRecipeCache: () => mocked.mutation,
  useInvalidateRecipeCacheConsumers: () => mocked.invalidate,
}));
vi.mock("@/features/config/useConfig", () => ({
  useConfig: () => mocked.config,
}));
vi.mock("@/components/Header", () => ({ default: () => null }));
vi.mock("@/features/mycombo/components/CharacterSelector", () => ({
  default: ({ ariaLabel }: { ariaLabel?: string }) => <select aria-label={ariaLabel} />,
}));

describe("collectDirtyAliases", () => {
  it("値が変わった行だけを返す", () => {
    const original = new Map([
      [1, "5LP"],
      [2, "5MP"],
    ]);
    const got = collectDirtyAliases({ 1: "強P", 2: "5MP" }, original);
    expect(got).toEqual([{ moveId: 1, aliasText: "強P" }]);
  });

  it("★前後の空白だけの違いは変更と数えない(API 側でも trim されるため)", () => {
    const original = new Map([[1, "5LP"]]);
    expect(collectDirtyAliases({ 1: "  5LP  " }, original)).toEqual([]);
  });

  it("元の値を持たない move は送らない(技の追加はしない)", () => {
    const original = new Map([[1, "5LP"]]);
    expect(collectDirtyAliases({ 999: "未知" }, original)).toEqual([]);
  });

  it("空文字への変更は差分として送る(拒否の判断はサーバー側 VAL-P02)", () => {
    const original = new Map([[1, "5LP"]]);
    expect(collectDirtyAliases({ 1: "" }, original)).toEqual([
      { moveId: 1, aliasText: "" },
    ]);
  });

  it("編集が無ければ空を返す", () => {
    expect(collectDirtyAliases({}, new Map([[1, "5LP"]]))).toEqual([]);
  });
});

// ★M51-02a: 画面の文言は訳のキーから引く。ja は移す前の文言と 1 字も違わない ／ en は英語。
describe("PresetEditPage の文言(M51-02a)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  function renderAt(id: number) {
    return render(
      <MemoryRouter useTransitions={false} initialEntries={[`/presets/${id}/edit`]}>
        <Routes>
          <Route path="/presets/:id/edit" element={<PresetEditPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  const CASES = [
    {
      lang: "ja",
      title: "プリセット編集",
      back: "一覧へ戻る",
      readOnly:
        "組み込みプリセットは編集できません。変更したい場合は一覧から 「コピー」でカスタムプリセットを作ってください。",
      rebuild: "レシピキャッシュを再構築",
      nameLabel: "プリセット名",
      characterAria: "編集するキャラクター",
      save: "保存",
      empty: "このキャラクターのエイリアスはありません。",
      notFound: "プリセットが見つかりません。",
      backToList: "プリセット一覧へ戻る",
    },
    {
      lang: "en",
      title: "Edit preset",
      back: "Back to list",
      readOnly:
        "Built-in presets cannot be edited. To change one, create a custom preset with \"Copy\" on the list.",
      rebuild: "Rebuild recipe cache",
      nameLabel: "Preset name",
      characterAria: "Character to edit",
      save: "Save",
      empty: "This character has no aliases.",
      notFound: "Preset not found.",
      backToList: "Back to preset list",
    },
  ] as const;

  for (const c of CASES) {
    it(`${c.lang}: 見出し ・案内 ・欄 ・ボタン`, async () => {
      await i18n.changeLanguage(c.lang);
      renderAt(7);
      expect(screen.getByText(c.title)).toBeTruthy();
      expect(screen.getByRole("link", { name: c.back })).toBeTruthy();
      expect(screen.getByTestId("preset-readonly-notice").textContent).toBe(c.readOnly);
      expect(screen.getByTestId("preset-cache-rebuild").textContent).toBe(c.rebuild);
      expect(screen.getByLabelText(c.nameLabel)).toBeTruthy();
      expect(screen.getByLabelText(c.characterAria)).toBeTruthy();
      expect(screen.getByTestId("preset-save").textContent).toBe(c.save);
      expect(screen.getByTestId("alias-editor-empty").textContent).toBe(c.empty);
    });

    it(`${c.lang}: プリセットが見つからないとき`, async () => {
      await i18n.changeLanguage(c.lang);
      renderAt(999);
      expect(screen.getByText(c.notFound)).toBeTruthy();
      expect(screen.getByRole("link", { name: c.backToList })).toBeTruthy();
    });
  }
});

// ★M51-02c: 組み込みの名前は画面の言語(presetDisplayName)。利用者のプリセットの名前の欄は DB の名前で持ち、
//   言語を切り替えても編集中の名前を書き戻さない(レビュー 中-3)。
describe("PresetEditPage のプリセット名(M51-02c)", () => {
  const original = mocked.presets.data;
  afterEach(async () => {
    mocked.presets.data = original;
    await i18n.changeLanguage("ja");
  });

  function renderAt(id: number) {
    return render(
      <MemoryRouter useTransitions={false} initialEntries={[`/presets/${id}/edit`]}>
        <Routes>
          <Route path="/presets/:id/edit" element={<PresetEditPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("en: 組み込みは英語名を出す", async () => {
    mocked.presets.data = [{ id: 5, code: "srk", name: "SRK 記法", isBuiltin: true }];
    await i18n.changeLanguage("en");
    renderAt(5);
    expect((screen.getByTestId("preset-name-input") as HTMLInputElement).value).toBe("SRK Notation");
  });

  it("利用者のプリセット: 編集中に言語を切り替えても、入力中の名前は残る", async () => {
    mocked.presets.data = [{ id: 20, code: "c", name: "自作", isBuiltin: false }];
    const user = userEvent.setup();
    renderAt(20);
    const input = screen.getByTestId("preset-name-input") as HTMLInputElement;
    expect(input.value).toBe("自作");
    await user.clear(input);
    await user.type(input, "自作2");
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    expect((screen.getByTestId("preset-name-input") as HTMLInputElement).value).toBe("自作2");
  });
});
