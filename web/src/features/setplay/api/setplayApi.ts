import { fetchJSON } from "@/lib/api-client";

import type {
  SetplayMode,
  SetplaySort,
  SetplaySuggestionsResponse,
  SetplayTargetType,
} from "../types";

export interface GetSuggestionsParams {
  nMin: number;
  nMax: number; // N の上限(meaty のみ。0=上限なし。持続の長い技で深い N を除外)
  sort: SetplaySort;
  targetTypes: SetplayTargetType[];
  includeZeroDamage: boolean;
  targetMoveId?: number | null;
  mode: SetplayMode; // "meaty" | "gap"(M19-02) | "filler"(M47-04)
  gMin: number; // gap の G 下限(mode=gap のときのみ意味を持つ)
  gMax: number; // gap の G 上限
  limit: number; // 返却件数上限(「さらに表示」で増やす)
  remain?: number; // filler のとき必須。繋ぎの後に残るフレーム(M47-04)
  // M47-05: 結果の行の絞り込み(省略・false は絞らない)。true のものを AND でサーバが掛ける。
  approachOnly?: boolean; // 接近の手を含む提案だけ
  blockSafeOnly?: boolean; // ガード時 0F 以上(on_block + N − 1 ≥ 0)だけ。meaty のときだけ送る。当てる技がジャンプ攻撃の行は通す(M54-04)
  chainCancelOnly?: boolean; // 連打キャンセルを含む提案だけ
}

export const setplayApi = {
  // GET /api/combos/:comboId/setplay-suggestions(副作用なし)。
  // signal を渡すと、取り消したときに通信を切る。サーバは計算を途中で止める(M47-03・A2)。
  getSuggestions: (
    comboId: number,
    {
      nMin,
      nMax,
      sort,
      targetTypes,
      includeZeroDamage,
      targetMoveId,
      mode,
      gMin,
      gMax,
      limit,
      remain,
      approachOnly,
      blockSafeOnly,
      chainCancelOnly,
    }: GetSuggestionsParams,
    signal?: AbortSignal,
  ): Promise<SetplaySuggestionsResponse> => {
    const params = new URLSearchParams();
    params.set("n_min", String(nMin));
    // n_max は meaty のときだけ送る（gap / filler では無視されるため）。0/未指定は上限なし。
    if (mode === "meaty" && nMax > 0) {
      params.set("n_max", String(nMax));
    }
    params.set("sort", sort);
    // 明示 target 指定時は種別/damage は無視されるが、無指定時のため常に送る。
    params.set("target_types", targetTypes.join(","));
    params.set("include_zero_damage", String(includeZeroDamage));
    if (targetMoveId != null) {
      params.set("target_move_id", String(targetMoveId));
    }
    params.set("mode", mode);
    if (mode === "gap") {
      params.set("g_min", String(gMin));
      params.set("g_max", String(gMax));
    }
    if (mode === "filler") {
      params.set("remain", String(remain ?? 0));
    }
    params.set("limit", String(limit));
    // M47-05: 絞り込みは true のときだけ送る(OFF のときの要求は M47-04 までと 1 字も変わらない)。
    if (approachOnly) {
      params.set("approach_only", "true");
    }
    // ガード時 0F 以上は重ねる(meaty)だけで効く(汚連携・有利調整ではサーバが無視する)。送るのも meaty のときだけ。
    if (blockSafeOnly && mode === "meaty") {
      params.set("block_safe_only", "true");
    }
    if (chainCancelOnly) {
      params.set("chain_cancel_only", "true");
    }
    return fetchJSON<SetplaySuggestionsResponse>(
      `/api/combos/${comboId}/setplay-suggestions?${params.toString()}`,
      { signal },
    );
  },
};
