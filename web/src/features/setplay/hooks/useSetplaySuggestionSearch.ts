import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import type { GetSuggestionsParams } from "../api/setplayApi";
import type { SafeJumpKind, SafeJumpValues } from "../safeJump";
import { SETPLAY_LIMIT_INCREMENT, SETPLAY_MAX_LIMIT } from "../types";
import type { SetplaySuggestionConditions } from "./useSetplaySuggestionConditions";
import { cancelSetplaySuggestions } from "./useSetplaySuggestions";

interface Args {
  comboId: number;
  cond: Pick<SetplaySuggestionConditions, "setRemainText" | "buildParams">;
  safeJumpValues: SafeJumpValues | null;
}

/**
 * 適用中の検索(提案の API へ渡す条件)と、検索を始める ・広げる ・止める手順、不採用にした行を持つ。
 */
export function useSetplaySuggestionSearch({ comboId, cond, safeJumpValues }: Args) {
  const queryClient = useQueryClient();
  const { setRemainText, buildParams } = cond;
  const [applied, setApplied] = useState<GetSuggestionsParams | null>(null);
  // M47-04: 安全飛びのボタンで出した検索なら、その種類(行の表示と採用の形を変える)。
  // 「提案を出す」で出した検索では null。
  const [appliedSafeJump, setAppliedSafeJump] = useState<SafeJumpKind | null>(null);
  // 不採用にした提案(結果から消す)。検索(提案を出す)ごとにリセットする。
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  // M47-03(A2): 計算を中断した直後か。「中断しました」を出す。次に計算を始めたら下ろす。
  const [canceled, setCanceled] = useState(false);

  const runSearch = () => {
    setCanceled(false);
    setDismissed(new Set()); // 新しい検索では不採用をリセット。
    setAppliedSafeJump(null);
    setApplied(buildParams());
  };

  // M47-04(A5): 安全飛びのボタン。そのキャラの値 V で「繋ぎだけ」の計算を行う(A4 と同じ計算)。
  const runSafeJump = (kind: SafeJumpKind) => {
    const v = safeJumpValues?.[kind];
    if (v == null) return;
    setCanceled(false);
    setRemainText(String(v));
    setDismissed(new Set());
    setAppliedSafeJump(kind);
    // M47-05 追補②(開発者の要望): 安全飛びは採用すると前ジャンプが入る＝それ自体が接近である。
    // ⇒ 安全飛びの計算には「接近を含む提案だけ」を掛けない(✓ の状態は変えない。「提案を出す」では効く)。
    setApplied(buildParams({ mode: "filler", remain: v, approachOnly: false }));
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
  // 3 つの入口(提案を出す・安全飛び・さらに表示)のどれから始まった計算もこれで止まる。
  const cancelSearch = () => {
    void cancelSetplaySuggestions(queryClient, comboId, applied);
    setApplied(null);
    setAppliedSafeJump(null);
    setCanceled(true);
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
    runSafeJump,
    showMore,
    cancelSearch,
    dismiss,
  };
}
