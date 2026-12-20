// M58-01: コンボ詳細の左の段(案 D-2)。
// ★★最重要ゲート(チェックリスト §0.2)＝(1) 基本情報の順が編集画面のタブ 1 と同じ(定数と突き合わせる)
//   ／ (3)「直す」がまとまりごとに正しいタブを開く。
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import { jaLabel } from "@/test/ja-label";
import type { ComboDetail } from "../types";
import {
  BASIC_INFO_DETAIL_LABEL_KEYS,
  COMBO_BASIC_INFO_FIELD_ORDER,
  DETAIL_BASIC_INFO_FIELDS,
  SUMMARY_BAND_FIELDS,
} from "../basicInfoFields";
import { parseComboEditorTab } from "../editorTabs";
import ComboDetailInfoColumn, {
  COMBO_DETAIL_GROUP_EDIT_TAB,
  COMBO_DETAIL_GROUP_ORDER,
} from "./ComboDetailInfoColumn";

vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacters: () => ({
    data: [
      {
        id: 1,
        gameId: 1,
        code: "ryu",
        nameJa: "リュウ",
        nameEn: "Ryu",
        customStates: JSON.stringify({
          states: [
            { code: "denjin_charge", name_ja: "電刃錬気", type: "flag", value_definition: { kind: "boolean" } },
          ],
        }),
      },
    ],
  }),
  useCharacterName: () => "リュウ",
}));

const makeCombo = (overrides: Partial<ComboDetail> = {}): ComboDetail => ({
  id: 7,
  characterId: 1,
  isDraft: false,
  affectedByGameUpdate: false,
  affectedMoves: [],
  starterMoveCode: "5LP",
  defaultRecipe: "5LP > 236P",
  stepCount: 2,
  version: 1,
  createdAt: "2026-11-15T15:05:22Z",
  updatedAt: "2026-11-15T15:05:22Z",
  tags: [],
  damage: 5120,
  knockdownAdvantage: 18,
  driveAvailableAtStart: 6,
  saAvailableAtStart: 3,
  position: "center",
  opponentStance: "standing",
  hitType: "punish_counter",
  opponentSize: "standard",
  driveDamage: -1,
  saGaugeConsumed: 3,
  driveGaugeConsumed: 3,
  ...overrides,
});

function renderColumn(combo: ComboDetail = makeCombo()) {
  return render(
    <MemoryRouter useTransitions={false}>
      <ComboDetailInfoColumn combo={combo} />
    </MemoryRouter>,
  );
}

describe("M58-01 左の段の「基本情報」の順", () => {
  it("★★基本情報の欄は、編集画面のタブ 1 の順の定数から帯の 4 欄を除いた順で並ぶ", () => {
    renderColumn();
    const rows = [
      ...screen.getByTestId("combo-detail-basic-info").querySelectorAll<HTMLElement>("[data-field]"),
    ];
    const expected = COMBO_BASIC_INFO_FIELD_ORDER.filter((f) => !SUMMARY_BAND_FIELDS.has(f));
    expect(rows.map((r) => r.dataset.field)).toEqual(expected);
    // ★ラベルの語も定数どおり(順だけ合っていて語がずれる形を拾う)。
    expect(rows.map((r) => r.querySelector("dt")?.textContent)).toEqual(
      expected.map((f) => jaLabel(BASIC_INFO_DETAIL_LABEL_KEYS[f])),
    );
  });

  it("★帯の 4 欄(ダメージ ・有利 ・開始の 2 ゲージ)は左には出ない(開発者の決定 2026-11-16)", () => {
    expect(DETAIL_BASIC_INFO_FIELDS).toHaveLength(9);
    renderColumn();
    const fields = [
      ...screen.getByTestId("combo-detail-basic-info").querySelectorAll<HTMLElement>("[data-field]"),
    ].map((r) => r.dataset.field);
    for (const f of SUMMARY_BAND_FIELDS) expect(fields).not.toContain(f);
  });

  it("値は今の整形のまま(マス ・符号と語 ・はい/いいえ)", () => {
    renderColumn(makeCombo({ startPositionMass: 80, carryDistanceMass: 60, starterMeaty: true }));
    expect(screen.getByTestId("combo-detail-start-position-mass").textContent).toContain("80");
    expect(screen.getByTestId("combo-detail-carry-distance-mass").textContent).toContain("60");
    expect(screen.getByTestId("combo-detail-starter-meaty").textContent).toBe(
      jaLabel("situation.starterMeaty.yes"),
    );
  });
});

describe("M58-01 まとまりの順", () => {
  it("★基本情報 → キャラ固有状態 → 起き攻め → タグ ・メモ → リンク ・メディア → 記録", () => {
    renderColumn(
      makeCombo({ situation: JSON.stringify({ custom_states: { denjin_charge: true } }), link: "https://x.test" }),
    );
    const groups = [
      ...screen.getByTestId("combo-detail-info-column").querySelectorAll<HTMLElement>("[data-testid^='combo-detail-group-']:not([data-testid*='toggle'])"),
    ].map((g) => g.dataset.testid?.replace("combo-detail-group-", ""));
    expect(groups).toEqual([...COMBO_DETAIL_GROUP_ORDER]);
  });

  it("キャラ固有状態 ・メディアは値が無ければまとまりごと出さない(今の規則)", () => {
    renderColumn();
    expect(screen.queryByTestId("combo-detail-group-customStates")).toBeNull();
    expect(screen.queryByTestId("combo-detail-group-links")).toBeNull();
    expect(screen.getByTestId("combo-detail-group-tagsMemo")).toBeTruthy();
  });
});

describe("M58-01 「直す」の行き先", () => {
  it("★★まとまりごとに、専用の編集画面のそのタブを指す", () => {
    renderColumn(
      makeCombo({ situation: JSON.stringify({ custom_states: { denjin_charge: true } }), link: "https://x.test" }),
    );
    const expected = {
      basic: "basic",
      customStates: "customStates",
      oki: "oki",
      tagsMemo: "basic",
      links: "links",
    } as const;
    for (const [group, tab] of Object.entries(expected)) {
      const a = screen.getByTestId(`combo-detail-edit-${group}`);
      const url = new URL(a.getAttribute("href") ?? "", "http://x");
      expect(url.pathname).toBe("/combos/7/edit");
      expect(parseComboEditorTab(url.searchParams.get("tab"))).toBe(tab);
      expect(COMBO_DETAIL_GROUP_EDIT_TAB[group as keyof typeof expected]).toBe(tab);
    }
  });

  it("記録には「直す」を置かない", () => {
    renderColumn();
    expect(screen.queryByTestId("combo-detail-edit-record")).toBeNull();
  });
});

describe("M58-01 スマホの畳み(§9.4-1＝基本情報だけ開く)", () => {
  it("★初めに開いているのは基本情報だけ(lg 未満で効く。lg 以上は CSS で常に開く)", () => {
    renderColumn();
    const open = [...document.querySelectorAll<HTMLElement>("section[data-open]")]
      .filter((g) => g.dataset.open === "true")
      .map((g) => g.dataset.testid);
    expect(open).toEqual(["combo-detail-group-basic"]);
    // ★中身は lg:block で PC では常に出る(畳むのはスマホだけ)。
    const oki = screen.getByTestId("combo-detail-group-oki");
    const body = oki.querySelector<HTMLElement>("[id]")!;
    expect(body.className).toContain("hidden");
    expect(body.className).toContain("lg:block");
  });

  it("見出しのボタンで開閉できる(状態は保存しない)", () => {
    renderColumn();
    const toggle = screen.getByTestId("combo-detail-group-toggle-oki");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByTestId("combo-detail-group-oki").dataset.open).toBe("true");
  });
});

describe("M58-01 記録", () => {
  it("★日時は画面の言語の形(生の ISO を出さない)", () => {
    renderColumn();
    const created = screen.getByTestId("combo-detail-created-at").textContent ?? "";
    expect(created).not.toContain("T15:05");
    expect(created).toMatch(/^2026\/11\/1[56] \d{2}:\d{2}$/);
  });

  it("前提バージョンの行は今のまま(印 ・「問題なし」は ComboDetailParts と共有)", () => {
    renderColumn();
    expect(screen.getByTestId("combo-detail-baseline-version").textContent).toBe(
      jaLabel("gameUpdate.baselineUnknown"),
    );
  });

  it("en では en の形", async () => {
    await i18n.changeLanguage("en");
    try {
      renderColumn();
      const created = within(screen.getByTestId("combo-detail-group-record")).getByTestId(
        "combo-detail-created-at",
      ).textContent;
      expect(created).toMatch(/^11\/1[56]\/2026, \d{2}:\d{2}( [AP]M)?$/);
    } finally {
      await i18n.changeLanguage("ja");
    }
  });
});

// ★M58-01 レビュー 中-4: 左の段の値の整形(BasicInfoValue)は新しく書いた。⇒ ゴミ箱の側(ComboDetailMetadata)の
//   既存のテストとは別に、こちらでも見る。★M27-03(SD-009): 負＝削り ・正＝回復 ・0 と未入力は語を付けない。
describe("M58-01 ドライブダメージの符号と語(左の段)", () => {
  const driveDamageCell = () =>
    screen
      .getByTestId("combo-detail-basic-info")
      .querySelector<HTMLElement>('[data-field="driveDamage"] dd')!;

  it.each([
    [-1, "-1", jaLabel("comboDetail.driveDamageDirection.cut")],
    [2.5, "+2.5", jaLabel("comboDetail.driveDamageDirection.recover")],
  ])("%s → %s ＋ 語", (value, text, word) => {
    renderColumn(makeCombo({ driveDamage: value }));
    expect(driveDamageCell().textContent).toBe(`${text}${word}`);
  });

  it("0 と未入力には語を付けない(未入力は「-」)", () => {
    const { unmount } = renderColumn(makeCombo({ driveDamage: 0 }));
    expect(driveDamageCell().textContent).toBe("0");
    unmount();
    renderColumn(makeCombo({ driveDamage: undefined }));
    expect(driveDamageCell().textContent).toBe("-");
  });

  it("消費ゲージの未入力は「-」", () => {
    renderColumn(makeCombo({ saGaugeConsumed: undefined, driveGaugeConsumed: undefined }));
    const cell = (f: string) =>
      screen.getByTestId("combo-detail-basic-info").querySelector(`[data-field="${f}"] dd`)?.textContent;
    expect(cell("saGaugeConsumed")).toBe("-");
    expect(cell("driveGaugeConsumed")).toBe("-");
  });
});
