import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import type { ComboSummary } from "@/features/combo/types";

import ComboListPage from "./ComboListPage";

// M56-04: コンボ一覧のページ送り。
// ★要求の limit / offset と、URL の page / per_page を、fetch の記録と画面の URL で確かめる。

vi.mock("@/components/Header", () => ({ default: () => null }));
vi.mock("@/hooks/useIsMobile", () => ({ useIsMobile: vi.fn(() => false) }));
// ★束 12(followup `combolistpage-tests-timeout-under-load`): 行ごとのステータスの欄(Radix の Select)が、
//   50 行の表の描画の約 7 割を占めた(4 コアで単独に測った値＝描画 382 → 117ms ・ページ送り 529 → 163ms。
//   レシピの表示〔RecipeText〕は差が無かった)。本ファイルはステータスの欄を見ないので、軽い置き物にする。
//   ★ステータスの欄そのもの(開いている行で無効になる等)は ComboListPage.inline-edit.test.tsx が本物で見る。
vi.mock("@/features/mycombo/components/MyComboStatusSelect", () => ({
  default: () => <span data-testid="stub-mycombo-status-select" />,
}));

const TOTAL = 120;

function combo(id: number): ComboSummary {
  return {
    id,
    characterId: 1,
    isDraft: false,
    affectedByGameUpdate: false,
    affectedMoves: [],
    stepCount: 1,
    defaultRecipe: "5LP",
    starterMoveCode: "5LP",
    version: 1,
    createdAt: "2026-08-25T00:00:00Z",
    updatedAt: "2026-08-25T00:00:00Z",
    tags: [],
    // ★展開(セットプレイのツリー)を確かめるため、各行にセットプレイを 1 本持たせる(中-4)。
    setups: [
      {
        id: 1000 + id,
        characterId: 1,
        name: `setup-${id}`,
        stepCount: 1,
        version: 1,
        defaultRecipe: "5LP",
        parentComboIds: [id],
      },
    ],
  };
}

let comboRequests: URLSearchParams[] = [];

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="probe-search">{loc.search}</div>;
}

function renderPage(initial = "/combos") {
  comboRequests = [];
  vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
    const url = typeof input === "string" ? input : String(input);
    const json = (body: unknown) =>
      Promise.resolve(
        new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    if (url.startsWith("/api/combos")) {
      const q = new URLSearchParams(url.split("?")[1] ?? "");
      comboRequests.push(q);
      const limit = Number(q.get("limit") ?? 100);
      const offset = Number(q.get("offset") ?? 0);
      const items: ComboSummary[] = [];
      for (let i = offset; i < Math.min(TOTAL, offset + limit); i++) items.push(combo(i + 1));
      return json({ items, count: items.length, total: TOTAL });
    }
    if (url.includes("/characters")) {
      return json({ items: [{ id: 1, nameJa: "リュウ", nameEn: "Ryu" }] });
    }
    if (url.startsWith("/api/tags")) return json([]);
    if (url.startsWith("/api/moves")) return json({ items: [] });
    return json({});
  });
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false} initialEntries={[initial]}>
        <ComboListPage />
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// ★束 12(followup `combolistpage-tests-timeout-under-load`): 画面全体に掛ける getByRole は、50 行の表の
//   読み上げ名を毎回すべて計算するため 1 回 約 170ms かかった(4 コアで単独に測った値。描画 約 650ms ・ページ送り
//   約 600ms と並ぶ重さ)。⇒ 要素は見えている文言 ・行で先に絞り、role と名前はその中で確かめる(引く要素は同じ)。
/** 見えている文言で探したボタン(getByText は読み上げ名を計算しない)。role と名前はそのボタンの上で確かめる。 */
function buttonByText(label: string): HTMLElement {
  const button = screen.getByText(label).closest("button");
  expect(button).not.toBeNull();
  return within(button!.parentElement!).getByRole("button", { name: label });
}

/** id の行(展開の口の aria-label で行を引く)。 */
function rowOf(id: number): HTMLElement {
  const toggle = screen
    .getAllByTestId("combo-setup-tree-toggle")
    .find((b) => b.getAttribute("aria-label") === i18n.t("comboList.setupTree.toggleAria", { id }));
  expect(toggle).toBeDefined();
  return toggle!.closest("tr") as HTMLElement;
}

function lastListRequest(): URLSearchParams {
  const list = comboRequests.filter((q) => q.get("limit") !== "1000");
  return list[list.length - 1];
}

function summaryText(from: number, to: number) {
  return i18n.t("comboList.pagination.summary", { total: TOTAL, from, to });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ComboListPage のページ送り(M56-04)", () => {
  it("既定は 1 ページ 100 件 ・先頭から取り、全件数(total)を出す", async () => {
    renderPage();
    expect((await screen.findByTestId("combo-list-pagination-summary")).textContent).toContain(
      summaryText(1, 100),
    );
    const q = lastListRequest();
    expect(q.get("limit")).toBe("100");
    expect(q.get("offset")).toBe("0");
  });

  it("URL の page / per_page を要求の offset / limit へ写す(リロード ・共有で同じ表示)", async () => {
    renderPage("/combos?page=2&per_page=50");
    expect((await screen.findByTestId("combo-list-pagination-summary")).textContent).toContain(
      summaryText(51, 100),
    );
    const q = lastListRequest();
    expect(q.get("limit")).toBe("50");
    expect(q.get("offset")).toBe("50");
  });

  it("次へで 2 ページ目の行を取り、URL に page が載る", async () => {
    const user = userEvent.setup();
    renderPage("/combos?per_page=50");
    await screen.findByTestId("combo-list-pagination-summary");
    await user.click(screen.getByTestId("combo-list-page-next"));
    await waitFor(() =>
      expect(screen.getByTestId("combo-list-pagination-summary").textContent).toContain(
        summaryText(51, 100),
      ),
    );
    expect(lastListRequest().get("offset")).toBe("50");
    expect(
      new URLSearchParams(screen.getByTestId("probe-search").textContent ?? "").get("page"),
    ).toBe("2");
  });

  it("範囲外のページ(全ページ数より大きい)は 1 ページ目として扱う", async () => {
    renderPage("/combos?page=9&per_page=50");
    await waitFor(() => expect(lastListRequest().get("offset")).toBe("0"));
    expect((await screen.findByTestId("combo-list-pagination-summary")).textContent).toContain(
      summaryText(1, 50),
    );
    expect(
      new URLSearchParams(screen.getByTestId("probe-search").textContent ?? "").get("page"),
    ).toBeNull();
  });

  it("数でないページは 1 ページ目として扱う", async () => {
    // ★件数は主張に関わらないので 50 件の 1 ページで描く(既定の 100 件は 1 本目が見る。束 12)。
    renderPage("/combos?page=abc&per_page=50");
    await screen.findByTestId("combo-list-pagination-summary");
    expect(lastListRequest().get("offset")).toBe("0");
  });

  it("件数を変えると 1 ページ目へ戻り、件数は URL に残る", async () => {
    const user = userEvent.setup();
    renderPage("/combos?page=2&per_page=50");
    await screen.findByTestId("combo-list-pagination-summary");
    await user.selectOptions(screen.getByTestId("combo-list-page-size"), "200");
    await waitFor(() => expect(lastListRequest().get("limit")).toBe("200"));
    expect(lastListRequest().get("offset")).toBe("0");
    const search = new URLSearchParams(screen.getByTestId("probe-search").textContent ?? "");
    expect(search.get("per_page")).toBe("200");
    expect(search.get("page")).toBeNull();
  });

  it("並べ替えを変えると 1 ページ目へ戻り、件数は保つ", async () => {
    const user = userEvent.setup();
    renderPage("/combos?page=2&per_page=50");
    await screen.findByTestId("combo-list-pagination-summary");
    const sortSelect = screen.getByDisplayValue(i18n.t("comboList.sort.updated_at"));
    await user.selectOptions(sortSelect, "damage");
    await waitFor(() => expect(lastListRequest().get("sort")).toBe("damage"));
    expect(lastListRequest().get("offset")).toBe("0");
    expect(lastListRequest().get("limit")).toBe("50");
  });

  it("選択はページを移っても外れず、いまのページに無い件数を出す", async () => {
    const user = userEvent.setup();
    renderPage("/combos?per_page=50");
    await screen.findByTestId("combo-list-pagination-summary");
    await user.click(buttonByText(i18n.t("selectMode.enter")));
    await user.click(
      within(rowOf(1)).getByRole("checkbox", { name: i18n.t("comboList.selectComboAria", { id: 1 }) }),
    );
    await user.click(screen.getByTestId("combo-list-page-next"));
    expect(
      (await screen.findByTestId("combo-list-pagination-selected-off-page")).textContent,
    ).toContain(i18n.t("comboList.pagination.selectedOffPage", { count: 1 }));
    expect(screen.getByText(i18n.t("selectMode.countPlain", { current: 1 }))).toBeTruthy();
  });

  it("選択ゼロの書き出しは今のページではなく絞り込み全体を取る", async () => {
    const user = userEvent.setup();
    renderPage("/combos?per_page=50");
    await screen.findByTestId("combo-list-pagination-summary");
    expect(comboRequests.some((q) => q.get("limit") === "1000")).toBe(false);
    await user.click(screen.getByTestId("export-open-button"));
    await waitFor(() =>
      expect(
        comboRequests.some((q) => q.get("limit") === "1000" && q.get("offset") === "0"),
      ).toBe(true),
    );
  });

  /** 開いているセットプレイの展開の口(M56-05 で文言つきになり、開閉は aria-expanded で表す)。 */
  const expandedTreeToggles = () =>
    screen
      .queryAllByTestId("combo-setup-tree-toggle")
      .filter((b) => b.getAttribute("aria-expanded") === "true");

  it("展開は id で持ち、ページを移って戻っても開いたまま(§1.2-5)", async () => {
    const user = userEvent.setup();
    renderPage("/combos?per_page=50");
    await screen.findByTestId("combo-list-pagination-summary");
    const expandButtons = screen.getAllByTestId("combo-setup-tree-toggle");
    await user.click(expandButtons[0]); // 1 行目(id=1)を開く
    expect(screen.getByText("setup-1")).toBeTruthy();
    await user.click(screen.getByTestId("combo-list-page-next"));
    await waitFor(() => expect(lastListRequest().get("offset")).toBe("50"));
    // 2 ページ目の行は開いていない(id=1 の展開が別の行へ移らない)
    await waitFor(() => expect(screen.queryByText("setup-51")).toBeNull());
    expect(expandedTreeToggles()).toHaveLength(0);
    await user.click(screen.getByTestId("combo-list-page-prev"));
    expect(await screen.findByText("setup-1")).toBeTruthy();
    expect(expandedTreeToggles()).toHaveLength(1);
  });
});
