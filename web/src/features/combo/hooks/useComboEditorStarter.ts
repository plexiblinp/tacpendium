import { useEffect, useMemo, type Dispatch, type SetStateAction } from "react";

import { MOVE_CATEGORY_DRIVE_IMPACT, punishHitTypeForGuard } from "@/constants/punish";
import type { HitType } from "@/constants/combo-list";
import type { Move } from "@/features/moves/types";

import type { BasicFieldsValue } from "../basicFieldsValue";
import { anchoredStarterMoveId, isAnchoredRecipe, type LockedLead } from "../lockedLead";
import type { ComboDetail, Step } from "../types";
import { extractKeyFields, type ComboKeyFields } from "../utils";

interface Params {
  mode: "new" | "edit" | "copy";
  initial?: ComboDetail;
  steps: Step[];
  movesQ: { data?: Move[] };
  lockedLead: LockedLead | null;
  punishGuardType: string | null;
  punishHitType: HitType | undefined;
  setBasic: Dispatch<SetStateAction<BasicFieldsValue>>;
}

/**
 * 保存する始動技(レシピから決める)と、識別キーの初期値。確定反撃サーチのタブから来たときは、
 * ヒット種別を始動技から決め直して基本情報へ書く。
 */
export function useComboEditorStarter({
  mode,
  initial,
  steps,
  movesQ,
  lockedLead,
  punishGuardType,
  punishHitType,
  setBasic,
}: Params) {
  // ★M43-13: 初期値の始動技も現在値(autoStarterMoveId)と同じ規則で決める。
  //   ★extractKeyFields はレシピの最初の技を始動技にするため、[移動, 始動技, …] のコンボでは
  //     現在値とずれて、何も変えていないのに PUT(識別キーの変更)になる。
  const initialKey: ComboKeyFields | null = useMemo(() => {
    if (!initial || mode !== "edit") return null;
    const key = extractKeyFields(initial);
    return {
      ...key,
      starterMoveId: anchoredStarterMoveId(
        key.steps,
        movesQ.data,
        initial.starterMoveId ?? null,
      ),
    };
  }, [initial, mode, movesQ.data]);

  // ★M43-13: [移動, 始動技, …] の始動技(新規の固定＝固定の手の始動技 ／ 編集＝保存済みの始動技)。
  //   ★既存のコンボは始動技＝最初の技なので、編集でも結果は変わらない。
  const starterAnchorMoveId =
    lockedLead?.starterMoveId ?? (mode === "edit" ? initial?.starterMoveId ?? null : null);

  // C-12: 始動技はレシピから自動確定に一本化(手動プルダウン廃止)。手動 basic.starterMoveId は参照せず、
  //   常に autoStarterMoveId を送る。★規則の正本は lockedLead.ts の anchoredStarterMoveId である:
  //   既定はレシピの最初の技。★M43-13 からは、レシピが [移動(前ステップ ・前ジャンプ ・垂直ジャンプ),
  //   starterAnchorMoveId, …] の形なら 2 手目を送る(確定反撃サーチの dash ・jump レーンから登録したコンボ。
  //   ツリーは starter_move_id で照合するため、先頭の移動を始動技にするとツリーのどこにも出ない)。
  const autoStarterMoveId = useMemo(
    () => anchoredStarterMoveId(steps, movesQ.data, starterAnchorMoveId),
    [steps, movesQ.data, starterAnchorMoveId],
  );
  const effectiveStarterMoveId = autoStarterMoveId;
  // ★M43-13: この形では始動技と 1 手目がずれるのが正しい。⇒ 保存の結果から VAL-C03 を落とす。
  const startsWithAnchoredStarter = isAnchoredRecipe(
    steps,
    movesQ.data,
    starterAnchorMoveId,
  );

  // ★M43-12(開発者の選択 (b)): 確定反撃サーチからの新規登録では、ヒット種別をレシピの始動技
  //   (autoStarterMoveId＝保存される始動技。★M43-13 から dash ・jump では先頭の移動ではなく 2 手目)
  //   から決める——ドライブインパクトならタブのインパクトの値、それ以外はタブの通常の値。
  //   ⇒ 手動レーンの「登録して採用」(始動技が未定のまま移る)でも、インパクト始動のコンボは
  //   インパクトの値で保存 ・採用される(変換の規則と同じ。BE の materialize も始動技の category で決める)。
  //   ★レシピが空なら state の値へ戻す(ツリーのインパクトの始動技から来たときは、既にインパクトの値が
  //     入っている)。⇒ 足して消したときに、開いた直後と同じ値へ戻り、離脱の確認も誤って出ない。
  //   ★技の一覧がまだ無いあいだは何もしない(今の値のまま据え置く)。★欄はロックのまま(利用者は選ばない)。
  const punishDerivedHitType = useMemo(() => {
    if (punishGuardType == null) return null;
    if (autoStarterMoveId == null) return punishHitType ?? null;
    const starter = movesQ.data?.find((m) => m.id === autoStarterMoveId);
    if (starter == null) return null;
    return (
      punishHitTypeForGuard(
        punishGuardType,
        starter.category === MOVE_CATEGORY_DRIVE_IMPACT,
      ) ?? null
    );
  }, [punishGuardType, punishHitType, autoStarterMoveId, movesQ.data]);
  useEffect(() => {
    if (punishDerivedHitType == null) return;
    setBasic((prev) =>
      prev.hitType === punishDerivedHitType
        ? prev
        : { ...prev, hitType: punishDerivedHitType },
    );
  }, [punishDerivedHitType]);

  return { initialKey, effectiveStarterMoveId, startsWithAnchoredStarter };
}
