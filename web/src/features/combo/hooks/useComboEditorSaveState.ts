import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { ConflictKind } from "@/components/ConflictDialog";
import { useAddPunish, useInvalidatePunish } from "@/features/punish/api";
import { useCreateSetupLink } from "@/features/setup/hooks/useSetupLinks";
import { useTagSelectorForm } from "@/features/tag/hooks/useTagSelectorForm";
import type { DuplicateCandidate } from "@/features/trash/preSaveDuplicateCheck";

import {
  useCreateCombo,
  useUpdateComboMetadata,
  useUpdateComboWithKeyChange,
} from "../api";
import { SAVE_BLOCKED_EMPTY_RECIPE_KEY } from "../comboEditorConstants";
import type {
  Combo,
  ComboDetail,
  SetupCarryOptionsInput,
  Step,
  ValidationIssue,
  ValidationResult,
} from "../types";
import { useRestoreCombo } from "./useRestoreCombo";

interface Params {
  initial?: ComboDetail;
  steps: Step[];
}

/**
 * 保存の流れが持つ state(確認のダイアログ ・検証の結果 ・競合 ・保存前の重複)と、保存の要求、
 * 押せる条件 ・保存中の表示。
 */
export function useComboEditorSaveState({ initial, steps }: Params) {
  const [showPutConfirm, setShowPutConfirm] = useState(false);
  const [validationResult, setValidationResult] =
    useState<ValidationResult | null>(null);
  const [duplicateIssue, setDuplicateIssue] = useState<ValidationIssue | null>(
    null,
  );
  const [pendingNavigateTo, setPendingNavigateTo] = useState<string | null>(
    null,
  );
  const [showKnockdownModal, setShowKnockdownModal] = useState(false);
  // 競合で保存が止まったときのモーダル(M22-04)。null = 出ていない。
  // ★入力を保持したまま表示する。ここが立っても basic / steps には触らない。
  const [conflictKind, setConflictKind] = useState<ConflictKind | null>(null);
  const [pendingCarryOptions, setPendingCarryOptions] = useState<SetupCarryOptionsInput | undefined>();
  // M23-09: 保存前の重複ダイアログ。★候補が空＝閉じている。
  const [trashCandidates, setTrashCandidates] = useState<DuplicateCandidate[]>(
    [],
  );
  const [checkingTrash, setCheckingTrash] = useState(false);
  const [restoreFailed, setRestoreFailed] = useState(false);
  // ★★再入ガード。ダイアログを挟むと押下から送信までの間が長くなり、その間は
  //   createMut.isPending が false のままなので disabled だけでは窓が閉じない(§4.6-3)。
  //   ★state ではなく ref である——同じイベントハンドラ内で読むため、state だと
  //     更新前の値を掴む。
  const saveInFlightRef = useRef(false);
  // ★M56-01: 警告つきで保存できたときの応答(確認の［進む］で inline の onSaved へ渡す)。
  //   ★描画に使わないため ref である(pendingNavigateTo の表示は今のまま state が持つ)。
  const pendingSavedRef = useRef<Combo | null>(null);
  // ★★M57-01(別タブ): フォームが元にした版。**最初に開いたときの initial.version に固定する。**
  //   ★live の initial から読まないこと——同じブラウザの別タブで先に保存されると、タブへ戻ったときの
  //     取り直し(refetchOnWindowFocus)で initial の版だけが新しくなり、入力は最初に開いたときの
  //     値のまま 409 を経ずに上書きできた(M56-01 の手動確認で見つかった穴)。
  //   ⇒ 版を固定すれば、他のタブが先に保存していたときは 409 になり、DES-005 §5.7 の競合の規則
  //     (入力を保ったまま競合のダイアログ)にそのまま乗る。
  //   ★保存が済んだら応答の版へ進める(comboEditorSaveCompletion)。同じフォームで続けて保存しても
  //     409 にしない(inline の出口ではフォームが残る＝M56-01)。
  //   ★［読み込み直す］は画面ごとの再読込(location.reload)なので、ここも最初から作り直される。
  const [baseVersion, setBaseVersion] = useState<number | undefined>(initial?.version);

  const { t } = useTranslation();
  const createMut = useCreateCombo();
  const createSetupLinkMut = useCreateSetupLink();
  const addPunishMut = useAddPunish();
  const invalidatePunish = useInvalidatePunish();
  const patchMut = useUpdateComboMetadata(initial?.id ?? 0);
  const putMut = useUpdateComboWithKeyChange(initial?.id ?? 0);
  // M23-09: 保存前ダイアログの「ゴミ箱から復元する」。★復元 API は変えていない。
  const restoreMut = useRestoreCombo();
  const { handleCreateTag, creating: tagCreating } = useTagSelectorForm();

  // ★★「押せない条件」と「保存中の表示」は別物である。分けること。
  //   ダイアログが開いて利用者の選択を待っている間、保存は押せないが**何も保存していない**。
  //   同じ式をラベルにも使うと、保存ボタンが「保存中...」と嘘をつく。
  //   ⇒ 本サブは「文面が実装のしないことを言っていないか」を主題に置いたサブであり、
  //     この 1 語もその規律にそのまま当たる(SetupEditorPage.tsx と同じ作法へ揃える)。

  // isSavingNow は「実際に送信中」だけ。保存ボタンのラベルはこちらを見る。
  const isSavingNow =
    createMut.isPending ||
    patchMut.isPending ||
    putMut.isPending ||
    createSetupLinkMut.isPending ||
    addPunishMut.isPending;

  // ★M23-09 §4.6: 保存前チェックの待ちとダイアログ表示中も「保存できない」に含める。
  //   定義はここ 1 か所であり、画面の保存ボタンと物理コントローラの canSave が同じ式を見る。
  const isMutating = checkingTrash || trashCandidates.length > 0 || isSavingNow;

  // ★★M24-13(CHANGE-139): レシピのステップが 0 本なら保存できない。
  //   BE も VAL-C09 を仮登録へ適用したため、押せてもサーバが 400 を返す。
  //   ★数えるのはステップの本数だけである。move_id の中身は見ない
  //     ——技が未指定のステップも非技ステップも 1 本として数える(VAL-D02 は不変)。
  //   ★★タブ依存にしない。どのタブに居てもレシピ未入力は同じ事実であり、
  //     タブ条件を足すと「レシピタブへ行けば保存できる」＝M24-12 §4.5 が禁じた形になる。
  //   ★★仮登録トグルでも分岐しない。本登録でも仮登録でも 0 本は保存できない。
  const saveBlockedReason =
    steps.length === 0 ? t(SAVE_BLOCKED_EMPTY_RECIPE_KEY) : null;
  // ★押せる条件もここ 1 か所である(上記 isMutating と同じ規律)。
  const canSaveNow = !isMutating && saveBlockedReason === null;

  return {
    showPutConfirm,
    setShowPutConfirm,
    validationResult,
    setValidationResult,
    duplicateIssue,
    setDuplicateIssue,
    pendingNavigateTo,
    setPendingNavigateTo,
    showKnockdownModal,
    setShowKnockdownModal,
    conflictKind,
    setConflictKind,
    pendingCarryOptions,
    setPendingCarryOptions,
    trashCandidates,
    setTrashCandidates,
    checkingTrash,
    setCheckingTrash,
    restoreFailed,
    setRestoreFailed,
    saveInFlightRef,
    pendingSavedRef,
    baseVersion,
    setBaseVersion,
    createMut,
    createSetupLinkMut,
    addPunishMut,
    invalidatePunish,
    patchMut,
    putMut,
    restoreMut,
    handleCreateTag,
    tagCreating,
    isSavingNow,
    isMutating,
    saveBlockedReason,
    canSaveNow,
  };
}
