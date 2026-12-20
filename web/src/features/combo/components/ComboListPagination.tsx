import { useTranslation } from "react-i18next";

import {
  PAGE_SIZE_OPTIONS,
  pageItems,
  pageRange,
  totalPages,
} from "../pagination";

interface ComboListPaginationProps {
  /** 今のページ(1 始まり)。★範囲外は呼び出し側が 1 へ寄せてから渡す。 */
  page: number;
  pageSize: number;
  /** 絞り込みに一致する全件数(応答の `total`)。★`count` を渡さないこと。 */
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  /**
   * 「全 N 件中 a〜b 件を表示」を出すか。
   * ★マイコンボは出さない —— 同画面の合計の行は DES-005 §5.5 で削っており、
   *   件数はステータスのタブが持つ(推測: M56-04 の Plan で示した扱い)。
   */
  showSummary?: boolean;
  /** 選択モードで、今のページの外に選んでいる件数(§9.4-3 (a))。0 なら出さない。 */
  selectedOffPageCount?: number;
}

/**
 * ページ送りの部品(M56-04)。
 * ★使い手は 4 面＝コンボ一覧 ・マイコンボ(M56-04)・比較のコンボ追加モーダル(M59-02)・ゴミ箱のコンボ(M64-01)。
 * ★ページと件数の持ち場(URL か ・部品の外の状態か)は呼び出し側が決める。本部品は props だけで動き、
 *   URL ・ストレージに触れない——モーダルはページを URL に載せないため、ここへ URL の結び付けを足さないこと。
 *
 * ★0 件のときは何も描かない(空の表示は呼び出し側の表が持つ＝ComboTable ・ゴミ箱は TrashList。§4.1)。
 * ★1 ページに収まるときはページ送りだけを隠す(件数の表示とプルダウンは出す・§4.1)。
 */
export default function ComboListPagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  showSummary = true,
  selectedOffPageCount = 0,
}: ComboListPaginationProps) {
  const { t } = useTranslation();
  // ★total が来ない応答(古い stub 等)でも NaN の表示を出さない。
  if (!(total > 0)) return null;

  const pages = totalPages(total, pageSize);
  // ★範囲外のページは呼び出し側が応答の total を見て 1 ページ目へ寄せる。寄せる前の
  //   1 回の描画で「全 51 件中 101〜51 件」のような逆転した範囲を出さない(レビュー 低-1)。
  if (page > pages) return null;
  const { from, to } = pageRange(page, pageSize, total);
  const navButton =
    "text-sm px-2 py-1 border border-input rounded bg-card disabled:text-muted-foreground disabled:cursor-not-allowed";

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 mb-3"
      data-testid="combo-list-pagination"
    >
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {showSummary && (
          <span data-testid="combo-list-pagination-summary">
            {t("comboList.pagination.summary", { total, from, to })}
          </span>
        )}
        {selectedOffPageCount > 0 && (
          <span
            className="text-xs text-muted-foreground"
            data-testid="combo-list-pagination-selected-off-page"
          >
            {t("comboList.pagination.selectedOffPage", {
              count: selectedOffPageCount,
            })}
          </span>
        )}
        <label className="flex items-center gap-1 text-xs text-muted-foreground">
          {t("comboList.pagination.pageSizeLabel")}
          <select
            className="border border-input rounded px-2 py-1 text-sm bg-card text-foreground"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            data-testid="combo-list-page-size"
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {t("comboList.pagination.pageSizeOption", { count: n })}
              </option>
            ))}
          </select>
        </label>
      </div>

      {pages > 1 && (
        <nav
          aria-label={t("comboList.pagination.nav")}
          className="flex flex-wrap items-center gap-1"
        >
          <button
            type="button"
            className={navButton}
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            data-testid="combo-list-page-prev"
          >
            {t("comboList.pagination.prev")}
          </button>
          {pageItems(page, pages).map((item, i) =>
            item === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-muted-foreground">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                className={`${navButton} ${item === page ? "bg-info text-info-foreground border-info" : ""}`}
                aria-current={item === page ? "page" : undefined}
                aria-label={t("comboList.pagination.pageNumber", { page: item })}
                onClick={() => onPageChange(item)}
                data-testid={`combo-list-page-${item}`}
              >
                {item}
              </button>
            ),
          )}
          <button
            type="button"
            className={navButton}
            disabled={page >= pages}
            onClick={() => onPageChange(page + 1)}
            data-testid="combo-list-page-next"
          >
            {t("comboList.pagination.next")}
          </button>
        </nav>
      )}
    </div>
  );
}
