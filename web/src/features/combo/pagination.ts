/**
 * ページ送り(M56-04)の純粋関数と定数。
 * ★使い手は 4 面＝コンボ一覧 ・マイコンボ(M56-04)・比較のコンボ追加モーダル(M59-02)・ゴミ箱のコンボ(M64-01)。
 *
 * ★ページと件数の持ち場は面ごとに違う。本ファイルの関数はどちらにも依らない。
 *   - 一覧 ・マイコンボ＝URL の query だけに持つ(M56-04 の開発者決定・§9.4-1 (a))。
 *     下の PAGE_QUERY_KEY ・PAGE_SIZE_QUERY_KEY ・parsePage ・parsePageSize はこの 2 面と、ゴミ箱のためにある。
 *   - ゴミ箱のコンボ＝URL の query(`page` ・`per_page`)に持つ(M64-01 の開発者決定・§9.4-1)。キャラは URL に
 *     載せない(画面の中の状態のまま)。ブラウザストレージへは写さない(ゴミ箱は sessionStorage を持たない)。
 *   - 比較のコンボ追加モーダル＝モーダルの中の状態(useState)に持つ。URL ・ブラウザストレージには
 *     書かない(M59-02 §4.1)。使うのは pageOffset ・clampPage ・DEFAULT_PAGE_SIZE ・PAGE_SIZE_OPTIONS だけ。
 *   ブラウザストレージの新しいキーは作らない。一覧の query は既存の
 *   sessionStorage `combo-list-filters-v1`(台帳 #6)がそのまま写すため、
 *   同じタブの中では詳細から戻っても同じページへ戻る(ゴミ箱は URL の履歴だけで戻る)。
 * ★取得は BE の limit / offset で行う。BE は並びに id を第 2 キーとして持つため
 *   (internal/repository/combo の resolveSortClause。ゴミ箱の既定の削除日時の降順も id 降順を第 2 キーに持つ)、
 *   ページの境で行が重ならず抜けない。
 */

/** ページ番号の query 名(1 始まり)。推測: 名前は指示書 §9.2 の裁量で決めた。 */
export const PAGE_QUERY_KEY = "page";
/** 1 ページの件数の query 名。 */
export const PAGE_SIZE_QUERY_KEY = "per_page";

/** 1 ページの件数の選択肢(§9.4-1 (a))。★500 は BE の上限 1000 の内側にある。 */
export const PAGE_SIZE_OPTIONS = [50, 100, 200, 500] as const;
/** 既定の件数。★ページ送り前の見え方(BE の既定 100 件)と同じにしてある。 */
export const DEFAULT_PAGE_SIZE = 100;

/** query の件数を読む。選択肢の外(数でない ・任意の数)は既定に落とす。 */
export function parsePageSize(raw: string | null): number {
  if (raw === null) return DEFAULT_PAGE_SIZE;
  const n = Number(raw);
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(n)
    ? n
    : DEFAULT_PAGE_SIZE;
}

/** query のページを読む。数でない ・整数でない ・0 以下は 1 ページ目として扱う(§4.2)。 */
export function parsePage(raw: string | null): number {
  if (raw === null || !/^\d+$/.test(raw)) return 1;
  const n = Number(raw);
  return n >= 1 ? n : 1;
}

/** 全ページ数。0 件でも 1 を返す(1 ページ目は常に在る)。 */
export function totalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** 全ページ数より大きいページは 1 ページ目として扱う(§4.2)。 */
export function clampPage(page: number, total: number, pageSize: number): number {
  return page > totalPages(total, pageSize) ? 1 : page;
}

/** BE へ渡す offset。 */
export function pageOffset(page: number, pageSize: number): number {
  return (page - 1) * pageSize;
}

/** 「全 N 件中 a〜b 件」の a と b(1 始まり)。0 件のときは a=b=0。 */
export function pageRange(
  page: number,
  pageSize: number,
  total: number,
): { from: number; to: number } {
  if (total <= 0) return { from: 0, to: 0 };
  const from = pageOffset(page, pageSize) + 1;
  return { from, to: Math.min(total, from + pageSize - 1) };
}

/** ページの番号の列の要素。"gap" は省略記号。 */
export type PageItem = number | "gap";

/**
 * ページの番号の列。先頭 ・末尾 ・今のページの前後 1 つを出し、間を省略記号で詰める。
 * 例: 今 5 / 全 10 → [1, gap, 4, 5, 6, gap, 10]
 */
export function pageItems(page: number, pages: number): PageItem[] {
  const shown = new Set<number>([1, pages, page - 1, page, page + 1]);
  const nums = [...shown].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const items: PageItem[] = [];
  let prev = 0;
  for (const n of nums) {
    if (n - prev === 2) items.push(prev + 1);
    else if (n - prev > 2) items.push("gap");
    items.push(n);
    prev = n;
  }
  return items;
}

/**
 * 選んでいる id のうち、今のページに載っていない件数(§9.4-3 (a))。
 * ★ページを移っても選択は保つ。⇒ 見えない選択があることを件数で示す(黙って書き出さない)。
 * ★ほかのページの行だけでなく、絞り込みを変えて一覧の外へ出た選択も数える
 *   (一覧は絞り込みの変更で選択を外さない)。⇒ 文面は「いまのページに無い」であり
 *   「ほかのページの」ではない(レビュー 中-2)。
 */
export function countOffPage(selectedIds: number[], pageIds: number[]): number {
  const onPage = new Set(pageIds);
  return selectedIds.filter((id) => !onPage.has(id)).length;
}
