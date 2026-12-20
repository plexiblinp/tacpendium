import { useCallback } from "react";
import { useSearchParams } from "react-router";

import {
  DEFAULT_PAGE_SIZE,
  PAGE_QUERY_KEY,
  PAGE_SIZE_QUERY_KEY,
  parsePage,
  parsePageSize,
} from "../pagination";

/**
 * ゴミ箱のコンボのページと件数(M64-01)。★持ち場は URL の query(`page` ・`per_page`)。
 *
 * ★開発者の決定(M64-01 §9.4-1＝URL)。一覧 ・マイコンボ(M56-04)と同じ名前 ・同じ読み方であり、
 *   再読込 ・詳細から戻るでページと件数が残る。
 * ★キャラは URL に載せない(着手前のまま＝画面の中の状態)。⇒ 別のキャラを選んで詳細から戻ると、
 *   キャラは解決値へ戻り、ページだけが残る。範囲の外なら TrashPage が 1 ページ目へ寄せる。
 * ★ブラウザストレージには書かない(新しいキーを作らない＝AGENTS.md §10.X)。
 * ★1 ページ目 ・既定の件数は query に書かない(既定の URL を汚さない。一覧と同じ)。
 */
export function useTrashComboPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get(PAGE_QUERY_KEY));
  const pageSize = parsePageSize(searchParams.get(PAGE_SIZE_QUERY_KEY));

  const setPage = useCallback(
    (next: number, options?: { replace?: boolean }) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next <= 1) params.delete(PAGE_QUERY_KEY);
          else params.set(PAGE_QUERY_KEY, String(next));
          return params;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  /** 件数を変える。★変えたら 1 ページ目へ戻す(一覧と同じ規則)。 */
  const setPageSize = useCallback(
    (next: number) => {
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        params.delete(PAGE_QUERY_KEY);
        if (next === DEFAULT_PAGE_SIZE) params.delete(PAGE_SIZE_QUERY_KEY);
        else params.set(PAGE_SIZE_QUERY_KEY, String(next));
        return params;
      });
    },
    [setSearchParams],
  );

  return { page, pageSize, setPage, setPageSize };
}
