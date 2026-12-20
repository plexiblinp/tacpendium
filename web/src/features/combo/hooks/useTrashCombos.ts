import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchJSON } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";

import type { ComboListResponse } from "../types";

/** ゴミ箱のコンボの 1 ページ(M64-01)。BE の limit / offset へそのまま渡す。 */
export interface TrashComboPage {
  limit: number;
  offset: number;
}

/**
 * ゴミ箱のコンボを 1 ページぶん取る。
 *
 * ★M64-01: 着手前は limit を送らず、BE の既定 100 件で黙って切れていた(101 件目から出ず、件数も無かった)。
 *   ⇒ 一覧(M56-04)と同じく limit ・offset で 1 ページずつ取り、応答の total で全件数を出す。
 * ★ページを移る間は前のページを出したまま取る(一覧の M56-02 と同じ。ちらつき ・スクロールの跳びを防ぐ)。
 *   **ただし同じキャラのときだけ**——キャラを変えた直後に前のキャラの行を出すと、別キャラの行を
 *   選んで戻す ・完全削除できる 1 拍が生まれる(比較のモーダルが keepPreviousPage を使わない理由と同じ)。
 */
export function useTrashCombos(characterId: number, page: TrashComboPage) {
  return useQuery({
    queryKey: queryKeys.combos.trashPage(characterId, page.limit, page.offset),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === characterId ? keepPreviousData(previous) : undefined,
    queryFn: () =>
      fetchJSON<ComboListResponse>(
        `/api/combos?character_id=${characterId}&only_deleted=true&limit=${page.limit}&offset=${page.offset}`,
      ),
  });
}
