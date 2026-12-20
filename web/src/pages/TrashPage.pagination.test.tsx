import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@/lib/i18n";

import { TrashPage } from "./TrashPage";

// ★★M64-01 §4.1: ゴミ箱のコンボのページ送り。
//
// 着手前は limit を送らず、BE の既定 100 件で 101 件目から黙って出なかった(件数の表示も無かった)。
// 本テストが守るのは TrashPage の持つ規則である——要求(limit ・offset)・URL(page ・per_page)・
// 1 ページ目に戻る場面(キャラ ・件数)・範囲の外への寄せ方(URL なら 1 ページ目 ／ 戻す ・完全削除の
// 後なら最後のページ)・ページを移ったら選択を捨てる(開発者の決定 §9.4-2)。
// ★取得 ・表の行 ・一括の操作の中身は別のテストが持つ。ここでは外側の口だけを見るため差し替える。

interface TrashState {
  items: Array<{ id: number }>;
  total: number;
  isLoading: boolean;
  isPlaceholderData: boolean;
  dataUpdatedAt: number;
  error: Error | null;
}

let trash: TrashState;
const trashCombosSpy = vi.fn();
const refetchSpy = vi.fn();

function makeItems(from: number, n: number) {
  return Array.from({ length: n }, (_, i) => ({ id: from + i }));
}

vi.mock("@/features/combo/hooks/useTrashCombos", () => ({
  useTrashCombos: (characterId: number, page: { limit: number; offset: number }) => {
    trashCombosSpy(characterId, page);
    return {
      data: trash.isLoading
        ? undefined
        : { items: trash.items, count: trash.items.length, total: trash.total },
      isLoading: trash.isLoading,
      isPlaceholderData: trash.isPlaceholderData,
      dataUpdatedAt: trash.dataUpdatedAt,
      error: trash.error,
      refetch: refetchSpy,
    };
  },
}));

vi.mock("@/features/setup/hooks/useTrashSetups", () => ({
  useTrashSetups: () => ({ data: [], isLoading: false, error: null, refetch: vi.fn() }),
}));

vi.mock("@/features/combo/hooks/useResolvedCharacterId", () => ({
  useResolvedCharacterId: () => 3,
}));

vi.mock("@/components/Header", () => ({ default: () => null }));

vi.mock("@/features/mycombo/components/CharacterSelector", () => ({
  default: ({ onChange }: { onChange: (id: number) => void }) => (
    <button type="button" onClick={() => onChange(9)}>
      キャラ 9 を選ぶ
    </button>
  ),
}));

// 表は「行の id を出す ・1 行目を選ぶ ・1 行目を戻した(onComboChanged)」だけにする。
vi.mock("@/features/combo/components/TrashList", () => ({
  TrashList: ({
    combos,
    selectedIds,
    onSelectionChange,
    onComboChanged,
  }: {
    combos: Array<{ id: number }>;
    selectedIds: number[];
    onSelectionChange: (ids: number[]) => void;
    onComboChanged: () => void;
  }) => (
    <div data-testid="trash-list">
      <span data-testid="trash-list-ids">{combos.map((c) => c.id).join(",")}</span>
      <button type="button" onClick={() => onSelectionChange([...selectedIds, combos[0].id])}>
        1 行目を選ぶ
      </button>
      <button type="button" onClick={onComboChanged}>
        1 行目を戻した
      </button>
    </div>
  ),
}));

// 一括の操作バーは「受け取った選択の件数 ・完了」だけにする。
vi.mock("@/features/combo/components/TrashBulkActions", () => ({
  TrashBulkActions: ({
    selectedCombos,
    onComplete,
  }: {
    selectedCombos: Array<{ id: number }>;
    onComplete: () => void;
  }) => (
    <div>
      <span data-testid="bulk-selected">{selectedCombos.length}</span>
      <button type="button" onClick={onComplete}>
        一括の操作を終えた
      </button>
    </div>
  ),
}));

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location-search">{location.search}</span>;
}

function renderPage(initialEntry = "/trash") {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tree = () => (
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false} initialEntries={[initialEntry]}>
        <TrashPage />
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const view = render(tree());
  return { ...view, rerenderPage: () => view.rerender(tree()) };
}

const search = () => screen.getByTestId("location-search").textContent;
const lastRequest = () => trashCombosSpy.mock.calls.at(-1);

describe("ゴミ箱のコンボのページ送り(M64-01 §4.1)", () => {
  beforeEach(() => {
    trashCombosSpy.mockClear();
    refetchSpy.mockClear();
    trash = {
      items: makeItems(1, 100),
      total: 150,
      isLoading: false,
      isPlaceholderData: false,
      dataUpdatedAt: 1,
      error: null,
    };
  });

  it("既定は 1 ページ目 ・100 件で要求し、全件数を出す", () => {
    renderPage();
    expect(lastRequest()).toEqual([3, { limit: 100, offset: 0 }]);
    expect(screen.getByTestId("combo-list-pagination-summary").textContent).toBe(
      "全 150 件中 1〜100 件を表示",
    );
    expect(search()).toBe("");
  });

  it("★100 件を超えると 2 ページ目へ送れ、101 件目からを要求する(URL に page=2)", async () => {
    renderPage();
    fireEvent.click(screen.getByTestId("combo-list-page-2"));
    await waitFor(() => expect(lastRequest()).toEqual([3, { limit: 100, offset: 100 }]));
    expect(search()).toBe("?page=2");
  });

  it("URL の page ・per_page を読む(再読込 ・戻るで保つ)", () => {
    renderPage("/trash?page=2&per_page=50");
    expect(lastRequest()).toEqual([3, { limit: 50, offset: 50 }]);
  });

  it("件数を変えると 1 ページ目へ戻る", async () => {
    renderPage("/trash?page=2");
    fireEvent.change(screen.getByTestId("combo-list-page-size"), { target: { value: "50" } });
    await waitFor(() => expect(lastRequest()).toEqual([3, { limit: 50, offset: 0 }]));
    expect(search()).toBe("?per_page=50");
  });

  it("キャラを変えると 1 ページ目へ戻る(件数は保つ)", async () => {
    renderPage("/trash?page=2&per_page=50");
    fireEvent.click(screen.getByText("キャラ 9 を選ぶ"));
    await waitFor(() => expect(lastRequest()).toEqual([9, { limit: 50, offset: 0 }]));
    expect(search()).toBe("?per_page=50");
  });

  it("URL で範囲の外のページを開いたら 1 ページ目へ寄せる", async () => {
    renderPage("/trash?page=9");
    await waitFor(() => expect(search()).toBe(""));
    expect(lastRequest()).toEqual([3, { limit: 100, offset: 0 }]);
  });

  it("★行を戻して今のページが範囲の外になったら、1 つ前(最後)のページへ", async () => {
    trash = { ...trash, items: makeItems(101, 1), total: 101 };
    const { rerenderPage } = renderPage("/trash?page=2");
    fireEvent.click(screen.getByText("1 行目を戻した"));
    expect(refetchSpy).toHaveBeenCalled();
    // 取り直した応答: 1 件減って 100 件 ⇒ 2 ページ目は範囲の外。
    trash = { ...trash, items: [], total: 100, dataUpdatedAt: 2 };
    act(() => rerenderPage());
    await waitFor(() => expect(search()).toBe(""));
  });

  it("★一括の操作で何ページ分も減ったら、残った最後のページへ(1 ページ目へ飛ばない)", async () => {
    trash = { ...trash, items: makeItems(201, 50), total: 250 };
    const { rerenderPage } = renderPage("/trash?page=3");
    fireEvent.click(screen.getByText("一括の操作を終えた"));
    trash = { ...trash, items: [], total: 120, dataUpdatedAt: 2 };
    act(() => rerenderPage());
    await waitFor(() => expect(search()).toBe("?page=2"));
  });

  it("操作の後の取り直しが失敗したら印を捨て、後で手で開いた範囲の外は 1 ページ目へ(レビュー 低-2)", async () => {
    trash = { ...trash, items: makeItems(201, 50), total: 250 };
    const { rerenderPage } = renderPage("/trash?page=3");
    fireEvent.click(screen.getByText("1 行目を戻した"));
    // 取り直しが失敗した(前の応答が残る)。
    trash = { ...trash, error: new Error("HTTP 500") };
    act(() => rerenderPage());
    // 後で、別のタブで消されたなどで件数が減った応答が来た(操作の後ではない)。
    trash = { ...trash, error: null, items: [], total: 120, dataUpdatedAt: 2 };
    act(() => rerenderPage());
    await waitFor(() => expect(search()).toBe(""));
  });

  it("戻す ・完全削除の後でも、範囲の内なら今のページに留まる", async () => {
    const { rerenderPage } = renderPage("/trash?page=2");
    fireEvent.click(screen.getByText("1 行目を戻した"));
    trash = { ...trash, total: 149, dataUpdatedAt: 2 };
    act(() => rerenderPage());
    expect(search()).toBe("?page=2");
  });

  it("★ページを移ったら選択を捨てる(開発者の決定 §9.4-2)", async () => {
    renderPage();
    fireEvent.click(screen.getByText("1 行目を選ぶ"));
    expect(screen.getByTestId("bulk-selected").textContent).toBe("1");
    fireEvent.click(screen.getByTestId("combo-list-page-2"));
    await waitFor(() => expect(search()).toBe("?page=2"));
    expect(screen.getByTestId("bulk-selected").textContent).toBe("0");
  });

  it("件数を変えても選択を捨てる", async () => {
    renderPage();
    fireEvent.click(screen.getByText("1 行目を選ぶ"));
    fireEvent.change(screen.getByTestId("combo-list-page-size"), { target: { value: "50" } });
    await waitFor(() => expect(search()).toBe("?per_page=50"));
    expect(screen.getByTestId("bulk-selected").textContent).toBe("0");
  });

  it("取得中はページ送りを出さない", () => {
    trash = { ...trash, isLoading: true };
    renderPage();
    expect(screen.queryByTestId("combo-list-pagination")).toBeNull();
    expect(screen.queryByTestId("trash-list")).toBeNull();
  });

  it("ページを移る間(前のページを出したまま取っている)は表を出したままにし、範囲の判定もしない", () => {
    trash = { ...trash, total: 50, isPlaceholderData: true };
    renderPage("/trash?page=2");
    // 前の要求の件数(50)では 2 ページ目は範囲の外だが、placeholder の間は寄せない。
    expect(search()).toBe("?page=2");
    expect(screen.getByTestId("trash-list")).not.toBeNull();
  });

  it("100 件以下なら番号のボタンは出さない(件数の表示とプルダウンは出す)", () => {
    trash = { ...trash, items: makeItems(1, 30), total: 30 };
    renderPage();
    expect(screen.getByTestId("combo-list-pagination-summary").textContent).toBe(
      "全 30 件中 1〜30 件を表示",
    );
    expect(screen.queryByTestId("combo-list-page-next")).toBeNull();
  });
});
