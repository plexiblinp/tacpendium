import { useQuery, type Query } from "@tanstack/react-query";
import { configApi } from "@/lib/configApi";
import { queryKeys } from "@/lib/query-keys";
import type { ConfigResponse } from "./types";

const CONFIG_STALE_TIME_MS = 60 * 1000;

export function useConfig() {
  return useQuery({
    queryKey: queryKeys.config(),
    queryFn: configApi.get,
    staleTime: CONFIG_STALE_TIME_MS,
  });
}

// 一度も取れていない(data が無い)間は、自動の取り直しをしない。
function hasData(query: Query<ConfigResponse, Error>): boolean {
  return query.state.data !== undefined;
}

/**
 * useEntryConfig はアプリの入口(App)が読む設定の取得である(M60-01)。
 *
 * `useConfig` と同じ query(key ・取得 ・staleTime)を読み、**一度も取れていない間は、窓に戻ったとき ・
 * 接続が戻ったときの自動の取り直しをしない**。入口が失敗の表示を出している間に勝手に取り直すと、
 * 「読み込み中」に戻って同じ失敗を繰り返すだけになるため(指示書 §4.1。取り直しは［再読み込み］＝
 * ページの再読込だけ)。一度取れた後は既定のまま(data がある取り直しの失敗は中を描き続ける)。
 * ★ほかの画面が読む `useConfig()` は変えない(この設定は App の観測者だけに効く)。
 */
export function useEntryConfig() {
  return useQuery({
    queryKey: queryKeys.config(),
    queryFn: configApi.get,
    staleTime: CONFIG_STALE_TIME_MS,
    refetchOnWindowFocus: hasData,
    refetchOnReconnect: hasData,
  });
}
