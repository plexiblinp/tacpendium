import { useQuery, type QueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";

import { setplayApi, type GetSuggestionsParams } from "../api/setplayApi";

// useSetplaySuggestions は「提案を出す」で確定した applied パラメータで取得する。
// applied が null の間(未検索)は fetch しない(#1: 条件指定→提案を出す)。
export function useSetplaySuggestions(
  comboId: number | null | undefined,
  applied: GetSuggestionsParams | null,
) {
  return useQuery({
    // applied は全条件(mode・limit・gMin/gMax 等を含む)なので、条件変更・「さらに表示」で
    // queryKey が変わり再取得される(§4.3.4)。react-query が構造ハッシュで比較する。
    queryKey: queryKeys.setplaySuggestions.list(comboId, applied),
    // M47-03(A2): signal を通信へ渡す。取り消すと通信が切れ、サーバは計算を途中で止める。
    // ★signal を使うことで、画面を離れたときも react-query が前の要求を自動で取り消す
    //   (計算が積み重ならない)。★M54-02 から計算中は「提案を出す」を押せない(押し直しの経路は無い)。
    queryFn: ({ signal }) =>
      setplayApi.getSuggestions(comboId as number, applied as GetSuggestionsParams, signal),
    enabled: applied != null && typeof comboId === "number" && comboId > 0,
    // D-1052(followup setplay-suggestion-show-more-scroll-reset): 「さらに表示」の取得中は、前の結果を出したままにする。
    // ★原因(E2E で実測): limit が変わると queryKey が変わり、取得中は data が無い(isLoading)。結果の一覧が
    //   外れてページの高さが縮み、ブラウザがスクロール位置を上へ押し戻していた(scrollY 11726 → 1302)。
    // ★前の結果を残すのは「同じコンボ・同じ条件で limit だけが増えた」ときだけ。条件を変えた検索では
    //   古い結果を見せない(従来どおり「読み込み中」)。
    placeholderData: (previousData, previousQuery) => {
      const prev = previousQuery?.queryKey[1] as
        | { comboId?: unknown; applied?: GetSuggestionsParams | null }
        | undefined;
      if (prev == null || prev.comboId !== comboId) return undefined;
      return isShowMoreOf(prev.applied ?? null, applied) ? previousData : undefined;
    },
  });
}

// isShowMoreOf は、next が prev の「さらに表示」か(limit だけが増え、他の条件がすべて同じ)を返す。
export function isShowMoreOf(prev: GetSuggestionsParams | null, next: GetSuggestionsParams | null): boolean {
  if (prev == null || next == null || next.limit <= prev.limit) return false;
  const withoutLimit = (p: GetSuggestionsParams) => {
    const { limit: _limit, ...rest } = p;
    return JSON.stringify(Object.keys(rest).sort().map((k) => [k, rest[k as keyof typeof rest]]));
  };
  return withoutLimit(prev) === withoutLimit(next);
}

// cancelSetplaySuggestions は計算中の提案の取得を取り消す(M47-03・A2 の「中断」)。
// 通信が切れ、サーバは計算を途中で止める。取り消したクエリはデータを持たないまま残るため、
// 同じ条件でもう一度取得すると最初から計算し直す。
export function cancelSetplaySuggestions(
  queryClient: QueryClient,
  comboId: number | null | undefined,
  applied: GetSuggestionsParams | null,
): Promise<void> {
  return queryClient.cancelQueries({
    queryKey: queryKeys.setplaySuggestions.list(comboId, applied),
  });
}
