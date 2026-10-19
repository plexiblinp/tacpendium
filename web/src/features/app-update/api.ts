import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchJSON } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";

import type { AppUpdateCheckResult, AppUpdateStatus } from "./types";

const APP_UPDATE_PATH = "/api/notices/app-update";

/**
 * 更新通知の状態を取る(M49-02)。
 *
 * ★★外へ問い合わせるのはサーバだけである(決定 #1)。画面は自分のサーバに尋ねるだけで、
 *   GitHub へは出ない。★この GET はサーバのメモリの結果を返すだけで、サーバも外へ出ない。
 * ★retry: false —— 告知は再試行で粘るものではない(ゲーム更新の告知と同じ)。
 */
export function useAppUpdateStatus() {
  return useQuery({
    queryKey: queryKeys.notices.appUpdate(),
    queryFn: () => fetchJSON<AppUpdateStatus>(APP_UPDATE_PATH),
    retry: false,
  });
}

/**
 * 「今すぐ確かめる」。サーバが確かめ直し、結果(失敗なら原因)を返す。
 *
 * ★成功・失敗どちらでも、返った状態で一覧のキャッシュを上書きする(バナーも追随する)。
 *   ★checkError はキャッシュに載せない(失敗は押した人の画面にだけ出す)。
 */
export function useCheckAppUpdateNow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      fetchJSON<AppUpdateCheckResult>(`${APP_UPDATE_PATH}/check`, { method: "POST" }),
    onSuccess: (res) => {
      const { checkError: _checkError, ...status } = res;
      qc.setQueryData<AppUpdateStatus>(queryKeys.notices.appUpdate(), status);
    },
  });
}

/**
 * 「小さく表示する」(この版の知らせを畳む)。
 *
 * ★★知らせは消さない。大きいバナーを灰色の小さな 1 行へ畳むだけである
 *   (2026-10-03 開発者決定。当初の「この版は知らせない」から改めた)。
 * ★★要求本文を取らない。版はサーバが最後の問い合わせで知った最新の版を書く
 *   (ゲーム更新の延期と同型)。★LAN では全員に効く(決定 #5)。
 */
export function useCollapseAppUpdate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => fetchJSON<void>(`${APP_UPDATE_PATH}/collapse`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notices.appUpdate() });
    },
  });
}
