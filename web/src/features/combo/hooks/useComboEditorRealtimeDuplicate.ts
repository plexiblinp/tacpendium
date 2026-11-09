import { useMemo } from "react";

import { buildRealtimeCheckInput, type ComboEditorPayloadSource } from "../comboEditorPayload";
import type { CheckDuplicateInput } from "./useCheckDuplicate";
import { useCheckDuplicate } from "./useCheckDuplicate";

/** 入力のたびに叩く重複検知(仮登録では叩かない)。一致した既存のコンボを返す。 */
export function useComboEditorRealtimeDuplicate(src: ComboEditorPayloadSource) {
  const { basic, effectiveStarterMoveId, steps, mode, initial } = src;
  // リアルタイム重複検知（M2-02 §4.2）
  const checkInput: CheckDuplicateInput | null = useMemo(
    () => buildRealtimeCheckInput(src),
    // 依存は buildRealtimeCheckInput が読む値。src は依存と同じ描画の値である(依存が変わった描画の src で組み直す)。
    [basic, effectiveStarterMoveId, steps, mode, initial?.id],
  );

  const { duplicates } = useCheckDuplicate(checkInput, {
    debounceMs: 300,
    enabled: !basic.isDraft,
  });

  return duplicates;
}
