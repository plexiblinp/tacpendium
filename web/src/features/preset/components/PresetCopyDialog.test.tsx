import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import PresetCopyDialog, { defaultCopyName } from "./PresetCopyDialog";
import type { Preset } from "../types";

const BASE: Preset = {
  id: 5,
  code: "srk",
  name: "SRK 記法",
  isBuiltin: true,
};

describe("defaultCopyName", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("「<ベース名> のコピー」を既定にする(★M69-01 で一度「の複製」へ改め、開発者の決定で戻した)", () => {
    expect(defaultCopyName(BASE, i18n.t)).toBe("SRK 記法 のコピー");
  });

  it("en では英語の既定名(★M51-02c: 組み込みのベース名は英語名＝D-1240。利用者のプリセットの名前は訳さない)", async () => {
    await i18n.changeLanguage("en");
    expect(defaultCopyName(BASE, i18n.t)).toBe("Copy of SRK Notation");
    expect(defaultCopyName({ ...BASE, isBuiltin: false, code: "own" }, i18n.t)).toBe("Copy of SRK 記法");
  });

  it("ベースが無ければ空文字", () => {
    expect(defaultCopyName(null, i18n.t)).toBe("");
  });
});

// ★M51-02a: ダイアログの文言は訳のキーから引く。ja は移す前の文言と 1 字も違わない ／ en は英語。
const CASES = [
  {
    lang: "ja",
    title: "カスタムプリセットを作成",
    body: "SRK 記法 をコピーして、自分用のプリセットを作ります。 エイリアスはすべてコピーされ、作成後に自由に編集できます。",
    nameLabel: "プリセット名",
    defaultName: "SRK 記法 のコピー",
    cancel: "キャンセル",
    create: "作成",
  },
  {
    lang: "en",
    title: "Create custom preset",
    body: "Copy SRK Notation to create your own preset. All aliases are copied and can be edited freely afterwards.",
    nameLabel: "Preset name",
    defaultName: "Copy of SRK Notation", // ★M51-02c: 組み込みの名前は英語名
    cancel: "Cancel",
    create: "Create",
  },
] as const;

describe("PresetCopyDialog の文言(M51-02a)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  for (const c of CASES) {
    it(`${c.lang}: 見出し ・本文 ・欄 ・ボタン`, async () => {
      await i18n.changeLanguage(c.lang);
      render(
        <PresetCopyDialog open base={BASE} onOpenChange={vi.fn()} onSubmit={vi.fn()} />,
      );
      expect(screen.getByRole("heading", { name: c.title })).toBeTruthy();
      expect(
        screen.getByText((_, el) => el?.tagName === "P" && el.textContent === c.body),
      ).toBeTruthy();
      expect((screen.getByLabelText(c.nameLabel) as HTMLInputElement).value).toBe(c.defaultName);
      expect(screen.getByRole("button", { name: c.cancel })).toBeTruthy();
      expect(screen.getByTestId("preset-copy-submit").textContent).toBe(c.create);
    });
  }
});

// ★レビュー 中-1: コピー元の名前もマークアップとして解釈しない。
describe("コピー元の名前はマークアップとして解釈しない(M51-02a レビュー 中-1)", () => {
  it("タグを含む名前がそのままの文字で出る", () => {
    const tricky = { ...BASE, name: "<strong>X</strong>" };
    render(<PresetCopyDialog open base={tricky} onOpenChange={vi.fn()} onSubmit={vi.fn()} />);
    expect(
      screen.getByText((_, el) => el?.tagName === "P" && (el.textContent ?? "").startsWith("<strong>X</strong> をコピーして")),
    ).toBeTruthy();
  });
});

