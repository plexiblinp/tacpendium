import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import React from "react";

import { NavigationGuardProvider } from "@/features/navigation-guard/NavigationGuardProvider";
import ComboDetailPage from "./ComboDetailPage";

const mockComboData = {
  id: 1, characterId: 1, isDraft: false, stepCount: 2, version: 1,
  createdAt: "", updatedAt: "", tags: [], steps: [],
  setups: [],
};

const mockUseCombo = vi.fn();
const mockUseSetupCandidates = vi.fn();

vi.mock("@/features/combo/api", () => ({
  useCombo: (...args: unknown[]) => mockUseCombo(...args),
  useDeleteCombo: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  // ★M58-01: 帯の始動技のため、ページもレシピを取る(レシピの部品と同じ queryKey)。
  useComboRecipe: vi.fn(() => ({ data: undefined })),
}));
vi.mock("@/features/combo/hooks/useDetailRecipePreset", () => ({
  useDetailRecipePreset: () => ({ presetId: undefined, setPresetId: vi.fn() }),
}));

vi.mock("@/features/setup/hooks/useSetupCandidates", () => ({
  useSetupCandidates: (...args: unknown[]) => mockUseSetupCandidates(...args),
}));

// ★M58-01: 詳細は帯 ＋ 左の段になった(旧 Header ・Metadata はゴミ箱の詳細だけが呼ぶ)。
vi.mock("@/features/combo/components/ComboDetailSummaryBand", () => ({
  default: () => React.createElement("div", null, "Band"),
}));
vi.mock("@/features/combo/components/ComboDetailInfoColumn", () => ({
  default: () => React.createElement("div", null, "InfoColumn"),
}));
vi.mock("@/features/combo/components/ComboDetailRecipe", () => ({
  // ★M58-01: ページが渡す見出しの「直す」(headingExtra)は描く。
  default: ({ headingExtra }: { headingExtra?: React.ReactNode }) =>
    React.createElement("div", null, "Recipe", headingExtra),
}));
vi.mock("@/features/combo/components/PromoteToFinalButton", () => ({
  PromoteToFinalButton: () => null,
}));
vi.mock("@/features/setup/components/SetupAccordionItem", () => ({
  SetupAccordionItem: () => null,
}));
vi.mock("@/features/setup/components/SetupCandidateList", () => ({
  SetupCandidateList: ({ candidates }: { candidates: unknown[] }) =>
    React.createElement("div", { "data-testid": "candidate-list" }, `候補 ${candidates.length} 件`),
}));
// ★2026-11-17: 自動提案は開いて始まる。⇒ 本物の部品(取得を伴う)は描かず目印だけにする。
vi.mock("@/features/setplay/components/SetplaySuggestionSection", () => ({
  SetplaySuggestionSection: () =>
    React.createElement("section", { "data-testid": "setplay-section" }, "setplay-section-mock"),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

// ★★M27-03 レビュー(低-1): 「一覧へ飛ばない」だけでは、leaveBack を丸ごと消して
//   e.preventDefault() だけ残した実装でも緑になる(＝リンクが死ぬ形を検出しない)。
//   ⇒ 実際に leaveBack が呼ばれたことを主張する。
const mockLeaveBack = vi.fn();
vi.mock("@/features/navigation-guard/useUnsavedChangesGuard", async (orig) => {
  const actual = await orig<
    typeof import("@/features/navigation-guard/useUnsavedChangesGuard")
  >();
  return {
    ...actual,
    useLeaveWithoutConfirm: () => ({ leaveTo: vi.fn(), leaveBack: mockLeaveBack }),
  };
});

function EditStateProbe() {
  const location = useLocation();
  return React.createElement(
    "div",
    { "data-testid": "edit-route-state" },
    JSON.stringify(location.state ?? null),
  );
}

function renderPage(state?: Record<string, unknown>) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    React.createElement(
      QueryClientProvider, { client: qc },
      React.createElement(
        MemoryRouter,
        { initialEntries: [{ pathname: "/combos/1", state: state ?? null }], useTransitions: false },
        // ★M27-03: 「戻る」が useLeaveWithoutConfirm を通るため、Provider の内側で描く。
        React.createElement(NavigationGuardProvider, null,
          React.createElement(Routes, null,
            React.createElement(Route, {
              path: "/combos/:id",
              element: React.createElement(ComboDetailPage),
            }),
            // ★着地先の目印。ヘッダのナビにも「コンボ一覧」の文言が在るため、
            //   文言ではなく testid で見る(文言で見ると常に一致して空振りする)。
            React.createElement(Route, {
              path: "/combos",
              element: React.createElement("div", {
                "data-testid": "combo-list-route",
              }),
            }),
            // ★M48-03 #7: 編集へ渡った location.state を観測する目印。
            React.createElement(Route, {
              path: "/combos/:id/edit",
              element: React.createElement(EditStateProbe),
            }),
          ),
        ),
      ),
    ),
  );
}

afterEach(() => vi.clearAllMocks());

describe("ComboDetailPage — 削除のラベル(M48-02)", () => {
  // ★★CHANGE-247 d: 上部の削除は「コンボを削除」。★common.delete(一覧の行・確認ダイアログと
  //   共有)は使わない——値を変えると一覧の行と確認ダイアログまで変わる。
  it("操作バーの削除は comboDetail.deleteCombo を使う", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });
    renderPage();
    expect(screen.getByRole("button", { name: "comboDetail.deleteCombo" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "common.delete" })).toBeNull();
  });
});

// ★★M58-02(§4.5 ・§9.4-3＝推しどおり): 上の操作の行は、ボタンの文字を折り返さず(white-space は子へ継承)、
//   入りきらなければ行ごと次の行へ折る。幅 390 で「編集」「コピー」が 1 文字ずつ折れていた(followup
//   combo-detail-action-row-wraps-on-mobile)。★実際の折れ方は E2E(m58-02)が幅 390 ・1280 で測る。
describe("ComboDetailPage — 上の操作の行(M58-02)", () => {
  it("操作の群は flex-wrap ＋ whitespace-nowrap で、編集 ・コピー ・削除がその中に在る", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });
    renderPage();
    const group = screen.getByTestId("combo-detail-actions");
    expect(group.className).toContain("flex-wrap");
    expect(group.className).toContain("whitespace-nowrap");
    expect(group.textContent).toContain("common.edit");
    expect(group.textContent).toContain("common.copy");
    expect(group.contains(screen.getByRole("button", { name: "comboDetail.deleteCombo" }))).toBe(true);
  });
});

describe("ComboDetailPage — 候補セクション", () => {
  it("候補あり時にセクションが表示される", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({
      data: [
        { id: 10, characterId: 1, name: "候補1", stepCount: 2, version: 1, defaultRecipe: "", parentComboIds: [2] },
      ],
      isLoading: false,
    });

    renderPage();
    expect(screen.getByTestId("candidate-list")).toBeTruthy();
    expect(screen.getByText("候補 1 件")).toBeTruthy();
  });

  // ★★M24-05 §4.1: 挙動が反転した。旧テストは「0 件ならセクションを出さない」を
  //   固定していたが、「既存から紐付け」を撤去した以上、0 件で何も出さないと
  //   画面から紐付けの面が丸ごと消える。⇒ 0 件でも出すことを固定する。
  it("候補 0 件でもセクションを出す(D-588)", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });

    renderPage();
    expect(screen.getByTestId("candidate-list")).toBeTruthy();
    expect(screen.getByText("候補 0 件")).toBeTruthy();
  });

  // ★★撤去そのものを固定する(§4.1・CO-002)。これが無いと、あとから
  //   「入口が消えるから戻そう」でボタンが復活しても誰も気づけない。
  it("「既存から紐付け」ボタンが存在しない", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });

    renderPage();
    expect(screen.queryByText("既存から紐付け")).toBeNull();
  });

  it("候補 undefined 時(読込中)はセクションを出さない", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: undefined, isLoading: true });

    renderPage();
    expect(screen.queryByTestId("candidate-list")).toBeNull();
  });
});

// ★★M27-03(combo-detail-back-link-is-hardcoded): 「戻る」の行き先。
//
// 着手前は `<Link to="/combos">` のハードコードで、どこから来ても一覧へ着地していた
// (「比較 → 詳細 → 戻る → 一覧」で違和感が出る＝開発者の手動確認 2026-08-26)。
//
// ★判定材料は react-router(6 ・7 とも)が history.state に持つ `idx` である。
//   0 なら「このタブでの最初のエントリ」＝戻り先が無い。
describe("ComboDetailPage — 戻る の行き先(M27-03)", () => {
  function setHistoryIdx(idx: number | undefined) {
    window.history.replaceState(idx === undefined ? null : { idx }, "");
  }

  afterEach(() => {
    setHistoryIdx(undefined);
    mockLeaveBack.mockClear();
  });

  it("★履歴が無いとき(直接 URL で開いた)は一覧へ行く＝href がフォールバックになる", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });
    setHistoryIdx(0);

    renderPage();
    fireEvent.click(screen.getByTestId("combo-detail-back"));

    expect(screen.getByTestId("combo-list-route")).toBeTruthy();
    // ★履歴が無いときは leaveBack を呼ばない(href の遷移に任せる)。
    expect(mockLeaveBack).not.toHaveBeenCalled();
  });

  it("★履歴が在るときは一覧へ飛ばない(既定の遷移を止めて履歴を戻る)", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });
    setHistoryIdx(2);

    renderPage();
    fireEvent.click(screen.getByTestId("combo-detail-back"));

    // ★「一覧が出ていない」ことを見る。history.go(-1) の着地先は jsdom では
    //   観測できないが、**ハードコードの /combos へ行かなくなった**ことが本件の要である。
    expect(screen.queryByTestId("combo-list-route")).toBeNull();
    // ★★「一覧へ行かない」だけでは足りない。実際に履歴を戻る入口を通ったことを見る。
    expect(mockLeaveBack).toHaveBeenCalledTimes(1);
  });

  // ★★M27-03 追補: 保存直後に来たときは履歴を戻らない(保存済みのフォームへ
  //   再入場してしまうため)。目印は保存後の遷移が渡す location.state.fromSave。
  it("★保存直後に来たときは履歴を戻らず一覧へ行く", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });
    setHistoryIdx(3); // 履歴は在る。それでも戻らないことを見る。

    renderPage({ fromSave: true });
    fireEvent.click(screen.getByTestId("combo-detail-back"));

    expect(screen.getByTestId("combo-list-route")).toBeTruthy();
    expect(mockLeaveBack).not.toHaveBeenCalled();
  });

  it("★href は残す(中クリック・別タブで開くを壊さない)", () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });

    renderPage();
    expect(
      screen.getByTestId("combo-detail-back").getAttribute("href"),
    ).toBe("/combos");
  });
});

// ★M48-03 #7: 影響コンボの専用画面 →［詳細］→ 編集 で保存したときも専用画面へ戻す。
//   ⇒ 詳細画面は受け取った戻り先を編集のリンクへ引き継ぐ。専用画面を経由しないときは今のまま。
describe("ComboDetailPage — 編集への戻り先の引き継ぎ(M48-03 #7)", () => {
  const openEdit = () => {
    mockUseCombo.mockReturnValue({ data: mockComboData, isLoading: false, isError: false });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });
  };

  it("専用画面から来たときは、編集へ returnTo を渡す", () => {
    openEdit();
    renderPage({ returnTo: "/game-update/combos" });
    fireEvent.click(screen.getByText("common.edit"));
    expect(screen.getByTestId("edit-route-state").textContent).toBe(
      JSON.stringify({ returnTo: "/game-update/combos" }),
    );
  });

  it("専用画面を経由しないときは、編集へ state を渡さない(保存後はコンボ詳細＝今のまま)", () => {
    openEdit();
    renderPage();
    fireEvent.click(screen.getByText("common.edit"));
    expect(screen.getByTestId("edit-route-state").textContent).toBe("null");
  });

  it("保存直後の目印(fromSave)や別のパスは引き継がない", () => {
    openEdit();
    renderPage({ fromSave: true, returnTo: "/combos" });
    fireEvent.click(screen.getByText("common.edit"));
    expect(screen.getByTestId("edit-route-state").textContent).toBe("null");
  });
});

// ★★M58-01(案 D-2): 2 段の組と右の段の順。自動提案は畳まれて始まる。
describe("ComboDetailPage — M58-01 の組", () => {
  function setup() {
    mockUseCombo.mockReturnValue({
      data: { ...mockComboData, setups: [{ id: 3, characterId: 1, stepCount: 1, version: 1, defaultRecipe: "" }] },
      isLoading: false,
      isError: false,
    });
    mockUseSetupCandidates.mockReturnValue({ data: [], isLoading: false });
    renderPage();
  }

  it("★DOM の順は 帯 → レシピ → 左の段 → 右の残り(スマホの 1 列の順)", () => {
    setup();
    const layout = screen.getByTestId("combo-detail-layout");
    expect([...layout.children].map((c) => (c as HTMLElement).dataset.testid)).toEqual([
      "combo-detail-recipe-area",
      "combo-detail-left",
      "combo-detail-right",
    ]);
    // ★PC(lg 以上)は 5 列＝左 3/5 ・右 2/5(§9.4-3＝lg。2026-11-17 の追補 3 で 1/3 ・2/3 から変えた)。
    expect(layout.className).toContain("lg:grid-cols-5");
    expect(screen.getByTestId("combo-detail-left").className).toContain("lg:sticky");
  });

  it("★右の段＝紐づくセットプレイ → 転用の候補 → 自動提案(開いて始まる)", () => {
    setup();
    const right = screen.getByTestId("combo-detail-right");
    const text = right.textContent ?? "";
    const iSetups = text.indexOf("comboDetail.setups.heading");
    const iCandidates = text.indexOf("候補 0 件");
    const iSuggestion = text.indexOf("setplay-section-mock");
    expect(iSetups).toBeGreaterThanOrEqual(0);
    expect(iCandidates).toBeGreaterThan(iSetups);
    expect(iSuggestion).toBeGreaterThan(iCandidates);
    // ★2026-11-17(開発者の要望): 自動提案は開いて始まる(閉じることはできる)。
    expect(screen.getByTestId("setplay-section-toggle").getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByTestId("setplay-section")).toBeTruthy();
  });

  it("★レシピの「直す」はレシピのタブ", () => {
    setup();
    expect(screen.getByTestId("combo-detail-edit-recipe").getAttribute("href")).toBe(
      "/combos/1/edit?tab=recipe",
    );
  });
});
