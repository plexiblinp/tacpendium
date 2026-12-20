import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import PresetListTable from "./PresetListTable";
import { PRESET_TOTAL_LIMIT, type Preset } from "../types";

// ★§5.1-12: 別の利用者のプリセットを編集できない。かつ「編集できない」ことが
// 利用者に伝わる形になっている(CHANGE-113 §3.10)。
// ★押せるのに何も起きない形にしない。失敗だけが出る形にもしない。
//
// ★タグはこれと形が違う。そもそも見えないため、この文言は使わない(D-402 / §3.11)。

const OWN: Preset = { id: 10, code: "own", name: "自分のプリセット", isBuiltin: false, userId: 1 };
const OTHERS: Preset = {
  id: 11,
  code: "others",
  name: "他人のプリセット",
  isBuiltin: false,
  userId: 2,
};

function renderTable(currentUserId?: number) {
  return render(
    <MemoryRouter useTransitions={false}>
      <PresetListTable
        builtins={[]}
        customs={[OWN, OTHERS]}
        sampleCharacterId={undefined}
        currentPresetId={undefined}
        limitReached={false}
        onCopy={vi.fn()}
        onDelete={vi.fn()}
        onUse={vi.fn()}
        currentUserId={currentUserId}
        ownerName={(id) => (id === 2 ? "B" : "A")}
      />
    </MemoryRouter>,
  );
}

describe("PresetListTable の所有者表示", () => {
  it("他人のプリセットには編集・削除を出さない", () => {
    renderTable(1);

    // 自分のものには出る(対照)。
    expect(screen.getByTestId(`preset-edit-${OWN.id}`)).toBeTruthy();
    expect(screen.getByTestId(`preset-delete-${OWN.id}`)).toBeTruthy();

    // ★他人のものには出さない。押せるのに何も起きない形を作らない。
    expect(screen.queryByTestId(`preset-edit-${OTHERS.id}`)).toBeNull();
    expect(screen.queryByTestId(`preset-delete-${OTHERS.id}`)).toBeNull();
  });

  it("他人のものだと分かる印と理由を出す", () => {
    renderTable(1);

    expect(screen.getByTestId(`preset-other-owner-${OTHERS.id}`).textContent).toBe(
      "ほかの人が作ったプリセット",
    );
    const note = screen.getByTestId(`preset-other-owner-note-${OTHERS.id}`).textContent ?? "";
    expect(note).toContain("B");
    expect(note).toContain("見ることはできますが");
    // ★「自分で作れば変えられる」まで伝える(できないことだけを言わない)。
    expect(note).toContain("自分でプリセットを作ると");

    // 自分のものには印を出さない。
    expect(screen.queryByTestId(`preset-other-owner-${OWN.id}`)).toBeNull();
  });

  it("他人のプリセットでも「使用する」は選べる(参照はできる)", () => {
    renderTable(1);
    expect(screen.getByTestId(`preset-use-${OTHERS.id}`)).toBeTruthy();
  });

  // 利用者が未選択(1 人運用など)のときは、従来どおり全部編集できる。
  it("利用者が未選択なら従来どおり編集できる", () => {
    renderTable(undefined);

    expect(screen.getByTestId(`preset-edit-${OTHERS.id}`)).toBeTruthy();
    expect(screen.queryByTestId(`preset-other-owner-${OTHERS.id}`)).toBeNull();
  });
});

// ★M51-02a: 表の文言は訳のキーから引く。ja は移す前の文言と 1 字も違わない ／ en は英語。
// ★サンプル表記の取得は本テストの関心ではない(sampleCharacterId=undefined で描かない)。
describe("PresetListTable の文言(M51-02a)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  const BUILTIN: Preset = { id: 1, code: "numpad", name: "ナンバリング記法", isBuiltin: true };
  const USED: Preset = { id: 2, code: "srk", name: "SRK 記法", isBuiltin: true };
  const CUSTOM: Preset = {
    id: 20,
    code: "c",
    name: "自作",
    isBuiltin: false,
    basePresetCode: "numpad",
    userId: 1,
  };

  const CASES = [
    {
      lang: "ja",
      builtinHeading: "組み込みプリセット（2）",
      builtinNote:
        "組み込みプリセットは編集・削除できません。変更したい場合はコピーしてカスタムプリセットを作成してください。",
      customHeading: "カスタムプリセット（1）",
      customEmptyHeading: "カスタムプリセット（0）",
      customEmpty: "カスタムプリセットはまだありません。組み込みプリセットの「コピー」から作れます。",
      inUse: "使用中",
      use: "使用する",
      copy: "コピー",
      limitHint: `プリセットは全体で ${PRESET_TOTAL_LIMIT} 件までです。不要なカスタムプリセットを削除してください`,
      base: "ベース: numpad",
      edit: "編集",
      del: "削除",
    },
    {
      lang: "en",
      builtinHeading: "Built-in presets (2)",
      builtinNote:
        "Built-in presets cannot be edited or deleted. To change one, copy it to create a custom preset.",
      customHeading: "Custom presets (1)",
      customEmptyHeading: "Custom presets (0)",
      customEmpty: "No custom presets yet. You can create one with \"Copy\" on a built-in preset.",
      inUse: "In use",
      use: "Use",
      copy: "Copy",
      limitHint: `You can have up to ${PRESET_TOTAL_LIMIT} presets in total. Delete a custom preset you no longer need`,
      base: "Base: numpad",
      edit: "Edit",
      del: "Delete",
    },
  ] as const;

  function renderWith(customs: Preset[], limitReached: boolean) {
    return render(
      <MemoryRouter useTransitions={false}>
        <PresetListTable
          builtins={[BUILTIN, USED]}
          customs={customs}
          sampleCharacterId={undefined}
          currentPresetId={USED.id}
          limitReached={limitReached}
          onCopy={vi.fn()}
          onDelete={vi.fn()}
          onUse={vi.fn()}
          currentUserId={1}
        />
      </MemoryRouter>,
    );
  }

  for (const c of CASES) {
    it(`${c.lang}: 見出し ・注記 ・ボタン ・上限の title`, async () => {
      await i18n.changeLanguage(c.lang);
      renderWith([CUSTOM], true);
      expect(screen.getByText(c.builtinHeading)).toBeTruthy();
      expect(screen.getByText(c.builtinNote)).toBeTruthy();
      expect(screen.getByText(c.customHeading)).toBeTruthy();
      expect(screen.getByText(c.inUse)).toBeTruthy();
      expect(screen.getByTestId(`preset-use-${BUILTIN.id}`).textContent).toBe(c.use);
      const copy = screen.getByTestId(`preset-copy-${BUILTIN.id}`);
      expect(copy.textContent).toBe(c.copy);
      expect(copy.getAttribute("title")).toBe(c.limitHint);
      expect(screen.getByText(c.base)).toBeTruthy();
      expect(screen.getByTestId(`preset-edit-${CUSTOM.id}`).textContent).toBe(c.edit);
      expect(screen.getByTestId(`preset-delete-${CUSTOM.id}`).textContent).toBe(c.del);
    });

    it(`${c.lang}: カスタムが 0 件のときの文言`, async () => {
      await i18n.changeLanguage(c.lang);
      renderWith([], false);
      expect(screen.getByText(c.customEmptyHeading)).toBeTruthy();
      expect(screen.getByTestId("preset-custom-empty").textContent).toBe(c.customEmpty);
      expect(screen.getByTestId(`preset-copy-${BUILTIN.id}`).getAttribute("title")).toBeNull();
    });
  }
});

// ★M51-02c(D-1240): 組み込みの名前は言語で切り替わる。利用者のプリセットの名前はそのまま。
describe("PresetListTable の組み込みの名前(M51-02c)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  const SRK: Preset = { id: 5, code: "srk", name: "SRK 記法", isBuiltin: true };
  const MINE: Preset = { id: 20, code: "c", name: "自作", isBuiltin: false, basePresetCode: "srk", userId: 1 };

  function renderNames() {
    return render(
      <MemoryRouter useTransitions={false}>
        <PresetListTable
          builtins={[SRK]}
          customs={[MINE]}
          sampleCharacterId={undefined}
          currentPresetId={undefined}
          limitReached={false}
          onCopy={vi.fn()}
          onDelete={vi.fn()}
          onUse={vi.fn()}
          currentUserId={1}
          ownerName={() => "A"}
        />
      </MemoryRouter>,
    );
  }

  it.each([
    ["ja", "SRK 記法"],
    ["en", "SRK Notation"],
  ])("%s: 組み込みは %s ・利用者のプリセットは DB の名前", async (lang, builtinName) => {
    await i18n.changeLanguage(lang);
    renderNames();
    expect(screen.getByTestId("preset-row-5").textContent).toContain(builtinName);
    expect(screen.getByTestId("preset-row-20").textContent).toContain("自作");
  });
});
