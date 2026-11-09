import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import PresetDeleteConfirmDialog from "./PresetDeleteConfirmDialog";
import type { Preset } from "../types";

// ★M51-02a: 削除の確認の文言は訳のキーから引く。ja は移す前の文言と 1 字も違わない ／ en は英語。
// ★プリセット名はデータであり訳さない(両言語で「」の中にそのまま出る)。

const PRESET: Preset = { id: 3, code: "c", name: "自作", isBuiltin: false };

const CASES = [
  {
    lang: "ja",
    title: "プリセットを削除",
    body: "プリセット 「自作」 を削除しますか?",
    note: "このプリセットのエイリアスもすべて削除されます。元に戻せません。",
    cancel: "キャンセル",
    del: "削除",
    deleting: "削除中...",
    defaultTitle: "既定のプリセットです",
    defaultBody:
      "「自作」 は既定のプリセットに設定されているため削除できません。 設定画面で別のプリセットを既定にしてから削除してください。",
  },
  {
    lang: "en",
    title: "Delete preset",
    body: "Delete the preset \"自作\"?",
    note: "All aliases of this preset will also be deleted. This cannot be undone.",
    cancel: "Cancel",
    del: "Delete",
    deleting: "Deleting...",
    defaultTitle: "This is the default preset",
    defaultBody:
      "\"自作\" cannot be deleted because it is set as the default preset. Set another preset as the default in Settings, then delete it.",
  },
] as const;

describe("PresetDeleteConfirmDialog の文言(M51-02a)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  for (const c of CASES) {
    it(`${c.lang}: 通常の削除の確認`, async () => {
      await i18n.changeLanguage(c.lang);
      const { rerender } = render(
        <PresetDeleteConfirmDialog
          open
          preset={PRESET}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
        />,
      );
      expect(screen.getByRole("heading", { name: c.title })).toBeTruthy();
      expect(screen.getByText((_, el) => el?.tagName === "P" && el.textContent === c.body)).toBeTruthy();
      expect(screen.getByText(c.note)).toBeTruthy();
      expect(screen.getByRole("button", { name: c.cancel })).toBeTruthy();
      expect(screen.getByTestId("preset-delete-confirm").textContent).toBe(c.del);

      rerender(
        <PresetDeleteConfirmDialog
          open
          preset={PRESET}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
          isDeleting
        />,
      );
      expect(screen.getByTestId("preset-delete-confirm").textContent).toBe(c.deleting);
    });

    it(`${c.lang}: 既定のプリセットは削除できない旨`, async () => {
      await i18n.changeLanguage(c.lang);
      render(
        <PresetDeleteConfirmDialog
          open
          preset={PRESET}
          isDefaultPreset
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
        />,
      );
      expect(screen.getByRole("heading", { name: c.defaultTitle })).toBeTruthy();
      expect(
        screen.getByText((_, el) => el?.tagName === "P" && el.textContent === c.defaultBody),
      ).toBeTruthy();
      expect(screen.queryByTestId("preset-delete-confirm")).toBeNull();
    });
  }
});

// ★レビュー 中-1: プリセット名(利用者の入力)にタグに見える文字が入っていても、文字のまま出す。
//   名前を Trans の values に入れると補間後に HTML として解析され、`<strong>X</strong>` が太字の X になった。
describe("プリセット名はマークアップとして解釈しない(M51-02a レビュー 中-1)", () => {
  it("タグを含む名前がそのままの文字で出る(削除の確認 ・既定の 2 つ)", () => {
    const tricky: Preset = { id: 9, code: "t", name: "<strong>X</strong>a</name>b", isBuiltin: false };
    const { rerender } = render(
      <PresetDeleteConfirmDialog open preset={tricky} onOpenChange={vi.fn()} onConfirm={vi.fn()} />,
    );
    expect(
      screen.getByText((_, el) => el?.tagName === "P" && el.textContent === `プリセット 「${tricky.name}」 を削除しますか?`),
    ).toBeTruthy();
    rerender(
      <PresetDeleteConfirmDialog open preset={tricky} isDefaultPreset onOpenChange={vi.fn()} onConfirm={vi.fn()} />,
    );
    expect(screen.getByText((_, el) => el?.tagName === "P" && (el.textContent ?? "").startsWith(`「${tricky.name}」 は`))).toBeTruthy();
  });
});
