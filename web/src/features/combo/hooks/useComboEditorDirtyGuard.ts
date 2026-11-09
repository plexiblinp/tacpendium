import { useEffect, useMemo, useRef, useState } from "react";

import {
  useLeaveWithoutConfirm,
  useRequestLeave,
  useUnsavedChangesGuard,
} from "@/features/navigation-guard/useUnsavedChangesGuard";
import type { CreateSetupInput, SetupSummary } from "@/features/setup/types";

import type { BasicFieldsValue } from "../basicFieldsValue";
import { formDirtyKey } from "../comboEditorForm";
import type { LockedLead } from "../lockedLead";
import type { Step } from "../types";

interface Params {
  basic: BasicFieldsValue;
  steps: Step[];
  setStepsState: (steps: Step[]) => void;
  setupsToCreate: CreateSetupInput[];
  linkedSetups: SetupSummary[];
  lockedLead: LockedLead | null;
  returnTo: string | null;
}

/**
 * 離脱ガード(保存していない変更があるか ・保存の後の遷移 ・キャンセル)。
 * 基準値は初回描画の値で、保存が済んだら呼び手が setDirtyBaseline で今の値へ合わせる。
 */
export function useComboEditorDirtyGuard({
  basic,
  steps,
  setStepsState,
  setupsToCreate,
  linkedSetups,
  lockedLead,
  returnTo,
}: Params) {
  // ★★M24-04(CO-003): 離脱ガードの基準値。初回描画時の値がそのまま初期値になる
  //   ——フォームの state(useComboEditorFormState)の 4 つの useState はいずれも遅延初期化子で initial から組んでおり、
  //   ここで initialBasic(...) を書き直すと second source of truth になる。
  // ★characterId は比較に入れない。既定キャラは characters の取得完了後に採り直される
  //   ことがあり(useComboEditorFormState の useEffect)、それは利用者の入力ではないため dirty にしてはならない。
  //   ★キャラ変更そのものは CHANGE-036 の確認ダイアログが受け持ち、確定するとフォームは
  //     初期状態へリセットされる。編集モードではそもそも変更できない。⇒ 落としても失うものは無い。
  const [dirtyBaseline, setDirtyBaseline] = useState<string>(() =>
    formDirtyKey(basic, steps, setupsToCreate, linkedSetups),
  );
  const currentDirtyKey = useMemo(
    () => formDirtyKey(basic, steps, setupsToCreate, linkedSetups),
    [basic, steps, setupsToCreate, linkedSetups],
  );
  // ★M43-13: 固定の手を 1 回だけ事前入力する(技の一覧が届いた時点で、レシピが空なら)。
  //   ★離脱ガードの基準値も事前入力の後へ合わせる——事前入力は利用者の入力ではない。
  //     合わせないと、開いて何も触らずにキャンセルしただけで「保存していない変更があります」が出る。
  const lockedLeadPrefilledRef = useRef(false);
  useEffect(() => {
    if (lockedLead == null || lockedLeadPrefilledRef.current) return;
    lockedLeadPrefilledRef.current = true;
    if (steps.length !== 0) return;
    setStepsState(lockedLead.steps);
    setDirtyBaseline(formDirtyKey(basic, lockedLead.steps, setupsToCreate, linkedSetups));
    // ★一度だけ走らせる(技の一覧が届いた時点)。steps 等の変化では走らせない。
  }, [lockedLead]);
  const isUnsaved = currentDirtyKey !== dirtyBaseline;
  useUnsavedChangesGuard(isUnsaved);
  const { leaveTo, leaveBack } = useRequestLeave();
  // ★保存が済んだあとの遷移はこちらを通す（確認は出さないが番人の補正はする）。
  const { leaveTo: leaveAfterSaveTo } = useLeaveWithoutConfirm();

  // キャンセル: 確定反撃サーチからの遷移なら同じ戻り先へ、無ければ従来どおり履歴を戻る。
  // ★M24-04(CO-003): リンクではなくボタンなので click キャプチャには掛からない。
  //   離脱ガードを通して確認を挟む(未保存の変更が無ければそのまま遷移する)。
  // ★★行き先の形で渡す——ガードが積んだ番人の履歴エントリぶんを補正できるのは
  //   「どこへ」か「戻る」かが分かっているときだけである(任意の関数は預けられない)。
  const handleCancel = () => {
    if (returnTo) {
      leaveTo(returnTo);
    } else {
      leaveBack();
    }
  };

  return { setDirtyBaseline, leaveAfterSaveTo, handleCancel };
}
