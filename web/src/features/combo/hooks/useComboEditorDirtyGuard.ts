import { useEffect, useMemo, useRef, useState } from "react";

import {
  useLeaveWithoutConfirm,
  useRequestLeave,
  useUnsavedChangesGuard,
} from "@/features/navigation-guard/useUnsavedChangesGuard";
import type { CreateSetupInput, SetupSummary } from "@/features/setup/types";

import type { BasicFieldsValue } from "../basicFieldsValue";
import type { ComboEditorExit } from "../comboEditorExit";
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
  /** ★M56-01: フォームの出口。inline ならキャンセルは呼び手の onCancel(画面を移らない)。 */
  exit: ComboEditorExit;
  /**
   * ★M59-01(開発者の決定 2026-11-18 の 2): 簡易登録から引き継いだ値で開いたとき真。
   *   開いた直後から未保存の変更として扱う(引き継いだ入力は保存されていない)。
   */
  startUnsaved?: boolean;
}

/**
 * ★M59-01: 引き継いだときの基準値。`formDirtyKey` は JSON の文字列を返すため、この値とは決して等しくならない
 *   ⇒ 開いた直後から `isUnsaved`。保存が済めば呼び手の setDirtyBaseline で今の値へ合わせられ、解ける。
 */
export const QUICK_CREATE_CARRIED_BASELINE = "\u0000quick-create-carried";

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
  exit,
  startUnsaved = false,
}: Params) {
  // ★★M24-04(CO-003): 離脱ガードの基準値。初回描画時の値がそのまま初期値になる
  //   ——フォームの state(useComboEditorFormState)の 4 つの useState はいずれも遅延初期化子で initial から組んでおり、
  //   ここで initialBasic(...) を書き直すと second source of truth になる。
  // ★characterId は比較に入れない。既定キャラは characters の取得完了後に採り直される
  //   ことがあり(useComboEditorFormState の useEffect)、それは利用者の入力ではないため dirty にしてはならない。
  //   ★キャラ変更そのものは CHANGE-036 の確認ダイアログが受け持ち、確定するとフォームは
  //     初期状態へリセットされる。編集モードではそもそも変更できない。⇒ 落としても失うものは無い。
  const [dirtyBaseline, setDirtyBaseline] = useState<string>(() =>
    startUnsaved
      ? QUICK_CREATE_CARRIED_BASELINE
      : formDirtyKey(basic, steps, setupsToCreate, linkedSetups),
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
  // ★★M56-01: 一覧の中で使う形(inline)では画面を移らず、呼び手の onCancel を呼ぶ。
  //   ★確認(破棄してよいか)を挟むかどうかは呼び手が決める。★★M56-02: コンボ一覧では `useInlineComboEdit` が
  //     確かめる(フォームは exit.onDirtyChange で dirty を知らせるだけ。行を閉じる ・別の行 ・絞り込み ・ページ等の前に
  //     「とどまる ／ 破棄して移る」)。
  const handleCancel = () => {
    if (exit.kind === "inline") {
      exit.onCancel();
      return;
    }
    if (returnTo) {
      leaveTo(returnTo);
    } else {
      leaveBack();
    }
  };

  // ★M57-01(F-03 の画面): 利用者が切り替わったときに「作り直す前に確かめるか」を決めるため返す。
  return { setDirtyBaseline, leaveAfterSaveTo, handleCancel, isUnsaved };
}
