import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import ComboListPagination from "./ComboListPagination";

function renderPagination(
  props: Partial<React.ComponentProps<typeof ComboListPagination>> = {},
) {
  const onPageChange = vi.fn();
  const onPageSizeChange = vi.fn();
  render(
    <ComboListPagination
      page={1}
      pageSize={50}
      total={120}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      {...props}
    />,
  );
  return { onPageChange, onPageSizeChange };
}

describe("ComboListPagination(M56-04)", () => {
  it("全件数(total)と今のページの範囲を出す", () => {
    renderPagination({ page: 3 });
    expect(screen.getByTestId("combo-list-pagination-summary").textContent).toContain(
      i18n.t("comboList.pagination.summary", { total: 120, from: 101, to: 120 }),
    );
  });

  it("次へ ・前へ ・ページの番号で onPageChange を呼ぶ", async () => {
    const user = userEvent.setup();
    const { onPageChange } = renderPagination({ page: 2 });
    await user.click(screen.getByTestId("combo-list-page-next"));
    await user.click(screen.getByTestId("combo-list-page-prev"));
    await user.click(screen.getByTestId("combo-list-page-3"));
    expect(onPageChange.mock.calls).toEqual([[3], [1], [3]]);
    expect(screen.getByTestId("combo-list-page-2").getAttribute("aria-current")).toBe("page");
  });

  it("先頭で前へ ・末尾で次へは押せない", () => {
    renderPagination({ page: 1 });
    expect((screen.getByTestId("combo-list-page-prev") as HTMLButtonElement).disabled).toBe(true);
    renderPagination({ page: 3 });
    expect((screen.getAllByTestId("combo-list-page-next")[1] as HTMLButtonElement).disabled).toBe(true);
  });

  it("プルダウンで件数を変えると onPageSizeChange を呼ぶ", async () => {
    const user = userEvent.setup();
    const { onPageSizeChange } = renderPagination();
    await user.selectOptions(screen.getByTestId("combo-list-page-size"), "200");
    expect(onPageSizeChange).toHaveBeenCalledWith(200);
  });

  it("1 ページに収まるときはページ送りを隠し、件数の表示とプルダウンは出す", () => {
    renderPagination({ total: 30 });
    expect(screen.queryByTestId("combo-list-page-next")).toBeNull();
    expect(screen.queryByTestId("combo-list-pagination-summary")).not.toBeNull();
    expect(screen.queryByTestId("combo-list-page-size")).not.toBeNull();
  });

  it("0 件のときは何も出さない", () => {
    renderPagination({ total: 0 });
    expect(screen.queryByTestId("combo-list-pagination")).toBeNull();
  });

  it("showSummary=false では全件数を出さない(マイコンボ)", () => {
    renderPagination({ showSummary: false });
    expect(screen.queryByTestId("combo-list-pagination-summary")).toBeNull();
  });

  it("ほかのページの選択があれば件数を出す", () => {
    renderPagination({ selectedOffPageCount: 2 });
    expect(
      screen.getByTestId("combo-list-pagination-selected-off-page").textContent,
    ).toContain(i18n.t("comboList.pagination.selectedOffPage", { count: 2 }));
  });

  it("範囲外のページ(寄せる前の 1 回の描画)では何も出さない", () => {
    renderPagination({ page: 9, total: 120 });
    expect(screen.queryByTestId("combo-list-pagination")).toBeNull();
  });
});
