import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import type { GetSuggestionsParams } from "../api/setplayApi";
import type { SafeJumpKind } from "../safeJump";
import { SETPLAY_LIMIT_INCREMENT, SETPLAY_MAX_LIMIT } from "../types";
import type { SetplaySuggestionConditions } from "./useSetplaySuggestionConditions";
import { cancelSetplaySuggestions } from "./useSetplaySuggestions";

interface Args {
  comboId: number;
  cond: Pick<SetplaySuggestionConditions, "buildParams" | "isSafeJump" | "safeJumpKind">;
}

/**
 * 適用中の検索(提案の API へ渡す条件)と、検索を始める ・広げる ・止める手順、不採用にした行を持つ。
 */
export function useSetplaySuggestionSearch({ comboId, cond }: Args) {
  const queryClient = useQueryClient();
  const { buildParams, isSafeJump, safeJumpKind } = cond;
  const [applied, setApplied] = useState<GetSuggestionsParams | null>(null);
  // M47-04: 安全飛びで出した検索なら、その種類(行の表示と採用の形を変える)。
  // ★M54-01: 「安全飛びかどうか」は画面のモードで決める(API の mode はどちらも filler)。
  //   安全飛びのモードで「提案を出す」を押したときだけ非 null。有利調整で同じ値を入れても null。
  const [appliedSafeJump, setAppliedSafeJump] = useState<SafeJumpKind | null>(null);
  // 不採用にした提案(結果から消す)。検索(提案を出す)ごとにリセットする。
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  // M47-03(A2): 計算を中断した直後か。「中断しました」を出す。次に計算を始めたら下ろす。
  const [canceled, setCanceled] = useState(false);

  const runSearch = () => {
    setCanceled(false);
    setDismissed(new Set()); // 新しい検索では不採用をリセット。
    // M54-01: 安全飛びのモードでは buildParams が mode=filler&remain=<その種類の値> へ写す
    // (接近の絞り込みは掛けない＝M47-05 追補②)。
    setAppliedSafeJump(isSafeJump ? safeJumpKind : null);
    setApplied(buildParams());
  };

  // 「さらに表示」: limit を増やして再取得(不採用状態は維持)。
  const showMore = () => {
    setCanceled(false);
    setApplied((prev) =>
      prev == null
        ? prev
        : { ...prev, limit: Math.min(prev.limit + SETPLAY_LIMIT_INCREMENT, SETPLAY_MAX_LIMIT) },
    );
  };

  // M47-03(A2 ・§9.4-1 で開発者が選んだ形): 計算中の表示の横の「中断」。
  // 要求を取り消し(通信が切れ、サーバの計算も止まる)、結果欄を空にして「中断しました」を出す。
  // 2 つの入口(提案を出す〔4 つのモード〕・さらに表示)のどれから始まった計算もこれで止まる。
  const cancelSearch = () => {
    void cancelSetplaySuggestions(queryClient, comboId, applied);
    setApplied(null);
    setAppliedSafeJump(null);
    setCanceled(true);
  };

  // M54-02: 「条件をリセット」で結果の欄を検索の前へ戻す(SP の形＝結果を消す)。
  // ★計算中はリセットを押せないため、ここで要求を取り消す手順は要らない。
  const clearResults = () => {
    setApplied(null);
    setAppliedSafeJump(null);
    setDismissed(new Set());
    setCanceled(false);
  };

  const dismiss = (key: string) =>
    setDismissed((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });

  return {
    applied,
    appliedSafeJump,
    dismissed,
    canceled,
    runSearch,
    showMore,
    cancelSearch,
    clearResults,
    dismiss,
  };
}
