// M58-01 §4.1: 見出しの数値の帯。
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import "@/lib/i18n";
import { jaLabel } from "@/test/ja-label";
import type { ComboDetail } from "../types";
import { BASIC_INFO_DETAIL_LABEL_KEYS, SUMMARY_BAND_SHORT_LABEL_KEYS } from "../basicInfoFields";
import ComboDetailSummaryBand from "./ComboDetailSummaryBand";

vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacterName: () => "リュウ",
}));

const makeCombo = (overrides: Partial<ComboDetail> = {}): ComboDetail => ({
  id: 1,
  characterId: 1,
  isDraft: false,
  affectedByGameUpdate: false,
  affectedMoves: [],
  starterMoveCode: "jump_hk",
  starterMoveNameJa: "ジャンプ強K",
  defaultRecipe: "",
  stepCount: 2,
  version: 1,
  createdAt: "",
  updatedAt: "",
  tags: [],
  ...overrides,
});

describe("M58-01 ComboDetailSummaryBand", () => {
  it("★名前 ・ID ・本登録の印 ・始動技 ・数値 4 つ(この順)", () => {
    render(
      <ComboDetailSummaryBand
        combo={makeCombo({ damage: 5120, knockdownAdvantage: 18, driveAvailableAtStart: 6, saAvailableAtStart: 3 })}
        starterLabel="J強K"
      />,
    );
    const band = screen.getByTestId("combo-detail-band");
    expect(band.tagName).toBe("HEADER");
    expect(band.textContent).toContain("リュウ");
    expect(band.textContent).toContain("#1");
    expect(band.textContent).toContain(jaLabel("comboList.officialBadge"));
    expect(screen.getByTestId("combo-detail-starter").textContent).toContain("J強K");
    // ★追補 5(2026-11-17): 始動技は「印」の後 ・「ダメージ」の前に並ぶ(同じ行)。
    const row = [...band.querySelectorAll<HTMLElement>("[data-testid^='combo-detail-']")].map(
      (e) => e.dataset.testid,
    );
    expect(row.indexOf("combo-detail-starter")).toBe(row.indexOf("combo-detail-band-damage") - 1);
    const badge = band.querySelector("span.rounded")!;
    expect(
      badge.compareDocumentPosition(screen.getByTestId("combo-detail-starter")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByTestId("combo-detail-starter").querySelector("dd")?.className).toContain("text-lg");
    const values = [...band.querySelectorAll<HTMLElement>("[data-testid^='combo-detail-band-']")];
    expect(values.map((v) => v.dataset.testid)).toEqual([
      "combo-detail-band-damage",
      "combo-detail-band-knockdownAdvantage",
      "combo-detail-band-driveAvailableAtStart",
      "combo-detail-band-saAvailableAtStart",
    ]);
    expect(values.map((v) => v.querySelector("dd")?.textContent)).toEqual(["5120", "+18F", "6", "3"]);
  });

  it("★短い語を出し、正典ラベルは title に出す(§9.4-2)", () => {
    render(<ComboDetailSummaryBand combo={makeCombo({ driveAvailableAtStart: 6 })} />);
    const d = screen.getByTestId("combo-detail-band-driveAvailableAtStart");
    expect(d.getAttribute("title")).toBe(jaLabel(BASIC_INFO_DETAIL_LABEL_KEYS.driveAvailableAtStart));
    expect(d.querySelector("dt")?.textContent).toBe(jaLabel(SUMMARY_BAND_SHORT_LABEL_KEYS.driveAvailableAtStart!));
  });

  it("★値の無いものは出さない", () => {
    render(<ComboDetailSummaryBand combo={makeCombo({ damage: 3000 })} />);
    expect(screen.getByTestId("combo-detail-band-damage")).toBeTruthy();
    expect(screen.queryByTestId("combo-detail-band-knockdownAdvantage")).toBeNull();
    expect(screen.queryByTestId("combo-detail-band-saAvailableAtStart")).toBeNull();
  });

  it("始動技はレシピから引けないとき(null)、詳細の名前へ落とす", () => {
    render(<ComboDetailSummaryBand combo={makeCombo()} starterLabel={null} />);
    expect(screen.getByTestId("combo-detail-starter").textContent).toContain("ジャンプ強K");
  });

  it("★レシピの取得前(undefined)は始動技をまだ出さない(英語の画面で日本語名を一瞬出さない)", () => {
    render(<ComboDetailSummaryBand combo={makeCombo()} />);
    expect(screen.queryByTestId("combo-detail-starter")).toBeNull();
  });
});
