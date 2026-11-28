// M58-01: 「基本情報」の順の定数(COMBO_BASIC_INFO_FIELD_ORDER)が、専用の編集画面のタブ 1 の
//   欄の DOM 順と一致することを見る(固定の 2 方向のうち (b)。(a) は ComboDetailInfoColumn.test.tsx)。
// ★★編集画面の側は JSX の並びが実体で、定数を読んでいない。⇒ 編集画面の欄を並べ替えたらここが赤になり、
//   定数(＝詳細の左の段の順)を同時に直すことになる。
// ★★M58-02(§4.4 ・followup combo-editor-basic-field-order-marker): 順はラベルの文字の位置ではなく、
//   欄の目印 `data-field` の並びで見る。⇒ あるラベルが別の欄の文字(ラベル ・選択肢 ・説明)の部分文字列のとき、
//   「最初に現れる位置」が別の欄を指して判定がずれる穴を塞いだ。ラベルが在ることは別に見る。
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import "@/lib/i18n";
import { HIT_TYPE_NORMAL } from "@/constants/combo-list";
import { jaLabel } from "@/test/ja-label";
import { BASIC_INFO_EDITOR_LABEL_KEYS, COMBO_BASIC_INFO_FIELD_ORDER } from "./basicInfoFields";
import { ComboEditorBasicFields, type BasicFieldsValue } from "./components/ComboEditorBasicFields";

function baseValue(): BasicFieldsValue {
  return {
    characterId: 1,
    isDraft: false,
    damage: "",
    position: "",
    startPositionMass: "",
    carryDistanceMass: "",
    starterMeaty: false,
    opponentStance: "",
    hitType: HIT_TYPE_NORMAL,
    opponentSize: "",
    driveAvailableAtStart: "",
    saAvailableAtStart: "",
    driveDamage: "",
    saGaugeConsumed: "",
    driveGaugeConsumed: "",
    knockdownAdvantage: "",
    memo: "",
    link: "",
    videoPath: "",
    imagePath: "",
    tagIds: [],
    customStates: {},
    okiOptions: [],
    okiVerified: false,
  };
}

describe("M58-01 基本情報の順の定数 ＝ 編集画面のタブ 1 の欄の順", () => {
  it("★★欄の目印(data-field)の並びが定数の順と一致し、各欄にそのラベルが出る", () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(
      <QueryClientProvider client={qc}>
        <ComboEditorBasicFields
          value={baseValue()}
          customStateDefs={[]}
          onChange={vi.fn()}
          sections={["basic"]}
        />
      </QueryClientProvider>,
    );
    const section = container.querySelector<HTMLElement>('[data-testid="combo-editor-basic-section"]');
    expect(section).not.toBeNull();
    // ★目印の並び(DOM 順)＝定数の順。目印は基本情報の欄だけが持つ(13 欄)。
    const marked = Array.from(section!.querySelectorAll<HTMLElement>("[data-field]")).map(
      (el) => el.dataset.field,
    );
    expect(marked, "編集画面のタブ 1 の欄の目印の並びが定数と違う").toEqual([
      ...COMBO_BASIC_INFO_FIELD_ORDER,
    ]);
    // ★目印を付けた欄に、その欄のラベルが出ている(目印の付け違いを見る)。
    for (const f of COMBO_BASIC_INFO_FIELD_ORDER) {
      const el = section!.querySelector<HTMLElement>(`[data-field="${f}"]`);
      const label = jaLabel(BASIC_INFO_EDITOR_LABEL_KEYS[f]);
      expect(el?.querySelector("label")?.textContent ?? "", `${f} の欄のラベル`).toContain(label);
    }
  });
});
