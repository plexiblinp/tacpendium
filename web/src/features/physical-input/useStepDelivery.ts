// 判定層が確定したステップ候補を、受け手の 1 面へ配送する。

import { useEffect } from "react";
import type { MutableRefObject } from "react";

import type { StepCandidate } from "@/features/gamepad/stepDetection";

import type { StepCandidateHandler } from "./physicalInputTypes";

interface UseStepDeliveryParams {
  // ★ref は呼び手が `useRef` で作った同じ物を渡し続けること。本フックの `useCallback` ・効果は
  //   ref を依存配列に入れていない（ref の中身だけを読む）。描画ごとに別の物を渡すと古い方を掴む。
  ownerId: string | null;
  ownerIdRef: MutableRefObject<string | null>;
  steps: StepCandidate[];
  lastDeliveredRef: MutableRefObject<StepCandidate | null>;
  handlersRef: MutableRefObject<Map<string, StepCandidateHandler>>;
}

/** 受け手の id を ref へ写し、新着のステップ候補を古い順に受け手へ渡す（★2 つの効果の順を変えない）。 */
export function useStepDelivery({
  ownerId,
  ownerIdRef,
  steps,
  lastDeliveredRef,
  handlersRef,
}: UseStepDeliveryParams): void {
  useEffect(() => {
    ownerIdRef.current = ownerId;
  }, [ownerId]);

  // ★確定したステップ候補を受け手の 1 面へ配送する。
  //   steps は新しいものが先頭・最大 5 件で、前回配送したものより手前が新着である。
  useEffect(() => {
    if (steps.length === 0) {
      lastDeliveredRef.current = null;
      return;
    }
    const previous = lastDeliveredRef.current;
    const seenIndex =
      previous === null ? -1 : steps.findIndex((s) => s === previous);
    const fresh = seenIndex === -1 ? steps : steps.slice(0, seenIndex);
    lastDeliveredRef.current = steps[0];
    if (fresh.length === 0) return;

    const handler =
      ownerIdRef.current === null
        ? undefined
        : handlersRef.current.get(ownerIdRef.current);
    if (handler === undefined) return;
    // 古い順に渡す（入力順どおりにレシピへ入る＝§5 (c)）。
    for (let i = fresh.length - 1; i >= 0; i -= 1) handler(fresh[i]);
  }, [steps]);
}
