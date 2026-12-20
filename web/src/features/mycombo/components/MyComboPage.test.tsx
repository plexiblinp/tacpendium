import { render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import React from "react";

import { __resetRecipeFullViewForTest } from "@/features/combo/hooks/useRecipeFullView";
import MyComboPage from "./MyComboPage";

// ★M44-02: ComboTable は幅 639px 以下でカードへ切り替える(useIsMobile)。jsdom には
//   matchMedia が無いため、既定は表(false)に固定する(先例 = App.test.tsx)。
vi.mock("@/hooks/useIsMobile", () => ({
  useIsMobile: vi.fn(() => false),
}));

function createWrapper(initialEntries = ["/mycombo"]) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(
      QueryClientProvider,
      { client: qc },
      React.createElement(MemoryRouter, { initialEntries, useTransitions: false }, children),
    );
}

const TAGS_RESPONSE = [
  { id: 10, userId: 1, name: "使用中", category: "mycombo_status", usageCount: 2 },
  { id: 11, userId: 1, name: "練習中", category: "mycombo_status", usageCount: 1 },
  { id: 12, userId: 1, name: "頻度低下", category: "mycombo_status", usageCount: 0 },
];

const CHARACTERS_RESPONSE = {
  items: [
    { id: 1, gameId: 1, code: "ryu", nameJa: "リュウ", nameEn: "Ryu" },
    { id: 3, gameId: 1, code: "ken", nameJa: "ケン", nameEn: "Ken" },
    { id: 5, gameId: 1, code: "dhalsim", nameJa: "ダルシム", nameEn: "Dhalsim" },
  ],
};

// M24-01: 設定の既定キャラ(段 3b)。既定では未設定(= config を返さない)。
let configDefaultCharacterId: number | undefined;

const COMBOS_RESPONSE = {
  items: [],
  count: 0,
};

// ★M44-02 レビュー 中-3: 行を描いて「面の既定」を実ページで確かめるため、応答を差し替えられるようにした。
function mockFetchResponses(combosResponse: unknown = COMBOS_RESPONSE) {
  const requested: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
    const url = typeof input === "string" ? input : (input as Request).url;
    requested.push(url);
    if (url.includes("/api/config")) {
      if (configDefaultCharacterId === undefined) {
        return Promise.resolve(new Response("Not found", { status: 404 }));
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({ defaults: { characterId: configDefaultCharacterId, presetId: 1 } }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    }
    if (url.includes("/api/games/") && url.includes("/characters")) {
      return Promise.resolve(
        new Response(JSON.stringify(CHARACTERS_RESPONSE), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    }
    if (url.includes("/api/tags")) {
      return Promise.resolve(
        new Response(JSON.stringify(TAGS_RESPONSE), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    }
    if (url.includes("/api/combos")) {
      return Promise.resolve(
        new Response(JSON.stringify(combosResponse), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    }
    return Promise.resolve(new Response("Not found", { status: 404 }));
  });
  return {
    comboListUrls: () => requested.filter((u) => u.startsWith("/api/combos")),
  };
}

beforeEach(() => {
  sessionStorage.clear();
  configDefaultCharacterId = undefined;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MyComboPage", () => {
  it("renders header with navigation links", () => {
    mockFetchResponses();
    render(<MyComboPage />, { wrapper: createWrapper() });
    expect(screen.getByText("Tacpendium")).toBeDefined();
    // ★M51-02c: ナビは訳のキーで引く。本ファイルは i18n を読まない(t がキーを返す)ため、キーで見る。
    expect(screen.getByText("header.nav.combos")).toBeDefined();
    expect(screen.getByText("header.nav.settings")).toBeDefined();
  });

  it("shows loading state initially", () => {
    mockFetchResponses();
    render(<MyComboPage />, { wrapper: createWrapper() });
    expect(screen.getByText("common.loading")).toBeDefined();
  });

  it("renders status tabs after loading", async () => {
    mockFetchResponses();
    render(<MyComboPage />, { wrapper: createWrapper() });
    await waitFor(() => {
      expect(screen.getByText("(2)")).toBeDefined();
    });
    expect(screen.getByText("(1)")).toBeDefined();
    expect(screen.getByText("(0)")).toBeDefined();
  });

  it("renders sort controls after loading", async () => {
    mockFetchResponses();
    render(<MyComboPage />, { wrapper: createWrapper() });
    await waitFor(() => {
      expect(screen.getByText("comboList.filter.sortBy")).toBeDefined();
    });
  });

  it("★★M44-02 レビュー 中-3: 保存値が無いとき、実ページの行は縦表示で描かれ、トグルは押されていない", async () => {
    // ★ページが面の既定(LIST_RECIPE_FULL_VIEW_DEFAULT)を ComboTable へ渡していることを固定する。
    //   渡し忘れると、トグルは縦(押されていない)を示すのに行は要約で描かれる。
    localStorage.removeItem("recipe-full-view-v1");
    __resetRecipeFullViewForTest();
    mockFetchResponses({
      items: [
        {
          id: 1,
          characterId: 1,
          isDraft: false,
          affectedByGameUpdate: false,
          affectedMoves: [],
          stepCount: 2,
          defaultRecipe: "立ち弱P > 立ち中P",
          starterMoveCode: "standing_light_punch",
          version: 1,
          createdAt: "2026-09-23T00:00:00Z",
          updatedAt: "2026-09-23T00:00:00Z",
          tags: [],
        },
      ],
      count: 1,
    });
    render(<MyComboPage />, { wrapper: createWrapper() });
    const recipe = await screen.findByTestId("recipe-text");
    expect(recipe.getAttribute("data-recipe-view")).toBe("full");
    expect(screen.getByTestId("recipe-view-toggle").getAttribute("aria-pressed")).toBe("false");
    __resetRecipeFullViewForTest();
  });

  it("★★M44-02: 並びのパネルは一覧の 2 段目(並び替え・表示)と同じ部品であり、要約表示のトグルもそこに在る", async () => {
    // ★開発者「マイコンボもそろえる」(CHANGE-239 b)。★本画面には絞り込みの項目が無いため 1 段目は無い。
    mockFetchResponses();
    render(<MyComboPage />, { wrapper: createWrapper() });
    const panel = await screen.findByTestId("mycombo-sort-panel");
    const row = within(panel).getByTestId("combo-sort-display-row");
    // ★M44-02 追補②: 2 段目の見出し「並び・表示」は外した(開発者の依頼)。
    expect(within(row).queryByText("comboList.filter.rowSortDisplay")).toBeNull();
    expect(within(row).getByText("comboList.filter.sortBy")).toBeDefined();
    const buttons = within(row)
      .getAllByRole("button")
      .map((b) => b.textContent?.trim());
    // ★「フィルタを解除」は出さない(絞り込みが無い面に押しても何も起きないボタンを置かない)。
    expect(buttons).toEqual([
      "comboCommon.recipeView.label",
      "comboList.filter.columnVisibility",
    ]);
    // ★トグルは 1 つだけ(ヘッダ帯から移した)。
    expect(screen.getAllByTestId("recipe-view-toggle")).toHaveLength(1);
    expect(screen.queryByTestId("combo-list-filter-row")).toBeNull();
  });

  // ── M24-01 §4.1-7(SM-058 / D-545) ──────────────────────────────────────
  describe("SM-058: コンボ一覧での選択キャラを引き継ぐ(★キャラだけ)", () => {
    it("セッションに残ったキャラ(段 2)で一覧を引く", async () => {
      sessionStorage.setItem(
        "combo-list-filters-v1",
        JSON.stringify("character_id=3&tag_ids=1,2&is_draft=true&sort=damage&order=asc"),
      );
      const { comboListUrls } = mockFetchResponses();
      render(<MyComboPage />, { wrapper: createWrapper() });
      await waitFor(() => {
        expect(
          comboListUrls().some((u) => u.includes("character_id=3")),
          "セッションのキャラで一覧を引いていない",
        ).toBe(true);
      });
    });

    it("★一覧のキーからはキャラ以外を持ち込まない(2 画面の絞り込み・並びが混ざらない)", async () => {
      // 同じセッション値にはタグ・仮登録トグル・ソートも入っているが、
      // マイコンボが読むのはキャラだけである(指示書 §4.1-7)。
      sessionStorage.setItem(
        "combo-list-filters-v1",
        JSON.stringify("character_id=3&tag_ids=1,2&is_draft=true&sort=damage&order=asc"),
      );
      const { comboListUrls } = mockFetchResponses();
      render(<MyComboPage />, { wrapper: createWrapper() });
      // 先に「対象が実際に描画された」ことを確かめてから否定形を主張する(M23-07 の型)。
      await waitFor(() => expect(screen.getByText("(2)")).toBeDefined());
      const urls = comboListUrls();
      expect(urls.length).toBeGreaterThan(0);
      for (const u of urls) {
        const q = new URLSearchParams(u.split("?")[1] ?? "");
        // ★部分文字列で判定しない。マイコンボ自身は自分のステータスタグ(id=10 等)を
        //   正当に送るため、"tag_ids=1" は "tag_ids=10" にも当たってしまう。
        const tagIds = (q.get("tag_ids") ?? "").split(",").filter(Boolean);
        expect(tagIds, `一覧のタグを持ち込んでいる: ${u}`).not.toContain("1");
        expect(tagIds, `一覧のタグを持ち込んでいる: ${u}`).not.toContain("2");
        expect(q.get("is_draft"), `仮登録トグルを持ち込んでいる: ${u}`).toBeNull();
        expect(q.get("sort"), `一覧のソートを持ち込んでいる: ${u}`).not.toBe("damage");
        expect(q.get("order"), `一覧の昇降を持ち込んでいる: ${u}`).not.toBe("asc");
      }
    });

    it("セッションが無ければ設定の既定キャラ(段 3b)で引く", async () => {
      configDefaultCharacterId = 5;
      const { comboListUrls } = mockFetchResponses();
      render(<MyComboPage />, { wrapper: createWrapper() });
      await waitFor(() => {
        expect(comboListUrls().some((u) => u.includes("character_id=5"))).toBe(true);
      });
    });

    it("どちらも無ければフォールバック定数(段 4 = 1)で引く", async () => {
      const { comboListUrls } = mockFetchResponses();
      render(<MyComboPage />, { wrapper: createWrapper() });
      await waitFor(() => {
        expect(comboListUrls().some((u) => u.includes("character_id=1"))).toBe(true);
      });
    });
  });
});

// ── M48-02(CHANGE-247 b・開発者の選択「揃える＋新キー」) ─────────────────
//   寄り道して戻ったときの並び・ステータスの保持を一覧とそろえる。キーは専用
//   (`mycombo-filters-v1`)であり、一覧のキーとは混ざらない。
describe("M48-02: マイコンボの並び・ステータスの保持", () => {
  const MY_KEY = "mycombo-filters-v1";
  const LIST_KEY = "combo-list-filters-v1";

  const lastComboQuery = (urls: string[]) =>
    new URLSearchParams(urls[urls.length - 1].split("?")[1] ?? "");

  it("URL が空なら、専用キーの保存値から並びを復元する", async () => {
    sessionStorage.setItem(MY_KEY, JSON.stringify("status=practicing&sort=damage&order=asc"));
    const { comboListUrls } = mockFetchResponses();
    render(<MyComboPage />, { wrapper: createWrapper() });
    await waitFor(() => {
      const q = lastComboQuery(comboListUrls());
      expect(q.get("sort")).toBe("damage");
      expect(q.get("order")).toBe("asc");
      // 練習中のタグ(id=11)で引いている = ステータスも戻った
      expect(q.get("tag_ids")).toBe("11");
    });
  });

  it("URL にパラメータがあれば、保存値で上書きしない(一覧と同じ)", async () => {
    sessionStorage.setItem(MY_KEY, JSON.stringify("sort=damage&order=asc"));
    const { comboListUrls } = mockFetchResponses();
    render(<MyComboPage />, { wrapper: createWrapper(["/mycombo?status=reduced"]) });
    await waitFor(() => expect(lastComboQuery(comboListUrls()).get("tag_ids")).toBe("12"));
    for (const u of comboListUrls()) {
      const q = new URLSearchParams(u.split("?")[1] ?? "");
      expect(q.get("sort"), u).not.toBe("damage");
    }
  });

  it("★保存値の character_id からは復元しない(キャラは一覧のキーの段 2 に従う)", async () => {
    sessionStorage.setItem(MY_KEY, JSON.stringify("character_id=5&sort=damage"));
    sessionStorage.setItem(LIST_KEY, JSON.stringify("character_id=3"));
    const { comboListUrls } = mockFetchResponses();
    render(<MyComboPage />, { wrapper: createWrapper() });
    await waitFor(() => {
      const q = lastComboQuery(comboListUrls());
      expect(q.get("sort")).toBe("damage");
      expect(q.get("character_id")).toBe("3");
    });
    expect(comboListUrls().some((u) => u.includes("character_id=5"))).toBe(false);
  });

  it("URL の character_id(画面内の手動選択)は解決順より優先される", async () => {
    sessionStorage.setItem(LIST_KEY, JSON.stringify("character_id=3"));
    const { comboListUrls } = mockFetchResponses();
    render(<MyComboPage />, { wrapper: createWrapper(["/mycombo?character_id=5"]) });
    await waitFor(() =>
      expect(lastComboQuery(comboListUrls()).get("character_id")).toBe("5"),
    );
  });

  it("★★専用キーへは status/sort/order だけを保存し、一覧のキーには書かない(2 画面が混ざらない)", async () => {
    const { comboListUrls } = mockFetchResponses();
    render(<MyComboPage />, {
      wrapper: createWrapper(["/mycombo?status=practicing&sort=damage&order=asc&character_id=5"]),
    });
    await waitFor(() => expect(comboListUrls().length).toBeGreaterThan(0));
    const saved = new URLSearchParams(JSON.parse(sessionStorage.getItem(MY_KEY) ?? '""'));
    expect(saved.get("status")).toBe("practicing");
    expect(saved.get("sort")).toBe("damage");
    expect(saved.get("order")).toBe("asc");
    expect(saved.get("character_id")).toBeNull();
    expect(sessionStorage.getItem(LIST_KEY)).toBeNull();
  });
});

describe("M56-04: マイコンボのページ送り", () => {
  const lastComboQuery = (urls: string[]) =>
    new URLSearchParams(urls[urls.length - 1].split("?")[1] ?? "");
  const PAGED = { items: [], count: 0, total: 120 };

  it("URL の page / per_page を要求の offset / limit へ写す。全件数の表示は出さない", async () => {
    const { comboListUrls } = mockFetchResponses(PAGED);
    render(<MyComboPage />, { wrapper: createWrapper(["/mycombo?page=2&per_page=50"]) });
    await waitFor(() => {
      const q = lastComboQuery(comboListUrls());
      expect(q.get("tag_ids")).toBe("10");
      expect(q.get("limit")).toBe("50");
      expect(q.get("offset")).toBe("50");
    });
    expect(await screen.findByTestId("combo-list-pagination")).toBeDefined();
    // ★合計の行は M44-05 で削った(DES-005 §5.5)。⇒ ページ送りも全件数を出さない。
    expect(screen.queryByTestId("combo-list-pagination-summary")).toBeNull();
  });

  it("ステータスを変えると 1 ページ目へ戻る(件数は保つ)", async () => {
    const { comboListUrls } = mockFetchResponses(PAGED);
    render(<MyComboPage />, { wrapper: createWrapper(["/mycombo?page=2&per_page=50"]) });
    await screen.findByTestId("combo-list-pagination");
    const tabs = screen.getAllByRole("tab");
    tabs[1].focus();
    tabs[1].dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    await waitFor(() => {
      const q = lastComboQuery(comboListUrls());
      expect(q.get("tag_ids")).toBe("11");
      expect(q.get("offset")).toBe("0");
      expect(q.get("limit")).toBe("50");
    });
  });

  it("並べ替えを変えると 1 ページ目へ戻る", async () => {
    const { comboListUrls } = mockFetchResponses(PAGED);
    render(<MyComboPage />, { wrapper: createWrapper(["/mycombo?page=2&per_page=50"]) });
    await screen.findByTestId("combo-list-pagination");
    const sortSelect = screen.getByDisplayValue("comboList.sort.updated_at") as HTMLSelectElement;
    sortSelect.value = "damage";
    sortSelect.dispatchEvent(new Event("change", { bubbles: true }));
    await waitFor(() => {
      const q = lastComboQuery(comboListUrls());
      expect(q.get("sort")).toBe("damage");
      expect(q.get("offset")).toBe("0");
      expect(q.get("limit")).toBe("50");
    });
  });
});
