import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";

import { ApiError } from "../api";
import type { ComboErrorResponse } from "../types";

export function usePermanentDelete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/combos/${id}/permanent`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as ComboErrorResponse;
        // ★M51-02c: コードを捨てない(ApiError に本文ごと持たせる)。message は従来どおり。
        //   ⇒ 表示する側は apiErrorReason で引く(ja はサーバの文面 ・en は訳文)。
        throw new ApiError(res.status, body, body.error?.message ?? body.error?.code ?? `HTTP ${res.status}`);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.combos.all() });
    },
  });
}
