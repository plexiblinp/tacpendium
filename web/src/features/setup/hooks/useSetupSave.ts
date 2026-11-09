import { useLeaveWithoutConfirm } from "@/features/navigation-guard/useUnsavedChangesGuard";

import type { SetupResponse, SetupResultCondition, SetupStepInput } from "../types";
import { useSetupCreate } from "./useSetupCreate";
import { useSetupPreSaveTrash } from "./useSetupPreSaveTrash";
import { useUpdateSetup } from "./useUpdateSetup";

interface UseSetupSaveArgs {
  mode: "create" | "edit";
  comboId: number | null;
  setupId: number | null;
  characterId: number | null;
  loaded: SetupResponse | undefined;
  name: string | null;
  description: string | null;
  steps: SetupStepInput[];
  verifiedConditions: SetupResultCondition[];
  markSaved: () => void;
  handleError: (err: unknown) => void;
  clearRejection: () => void;
}

/**
 * セットプレイの登録 ・編集画面の保存の入口。
 *
 * 登録は保存前のゴミ箱の確認を挟んでから送り、編集はそのまま送る。成功したら離脱ガードの
 * 確認を出さずに離れる(登録＝親コンボの詳細画面へ ／ 編集＝1 つ戻る)。
 * 画面の保存ボタンと物理コントローラのショートカットは、どちらも `handleSave` を呼ぶ。
 */
export function useSetupSave({
  mode,
  comboId,
  setupId,
  characterId,
  loaded,
  name,
  description,
  steps,
  verifiedConditions,
  markSaved,
  handleError,
  clearRejection,
}: UseSetupSaveArgs) {
  // ★保存が済んだあとの遷移はこちらを通す（確認は出さないが番人の補正はする）。
  const { leaveTo: leaveAfterSaveTo, leaveBack: leaveAfterSaveBack } =
    useLeaveWithoutConfirm();

  const { createMutation, saveInFlightRef, runCreate } = useSetupCreate({
    comboId,
    characterId,
    name,
    description,
    steps,
    verifiedConditions,
    markSaved,
    handleError,
    leaveAfterSaveTo,
  });
  const updateMutation = useUpdateSetup();
  const trash = useSetupPreSaveTrash({ comboId, characterId, steps, runCreate });
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleSave = () => {
    // ★★再入ガード(§4.6-3)。画面の保存ボタンと物理コントローラのショートカットは
    //   同じ関数を呼ぶため、ここで止めれば両方に効く。
    if (saveInFlightRef.current) return;

    clearRejection();
    if (mode === "create") {
      if (!comboId || !characterId) return;
      void trash.runCreateWithTrashCheck();
      return;
    }
    if (!setupId || !loaded) return;
    updateMutation.mutate(
      {
        id: setupId,
        input: { name, description, steps, version: loaded.version },
      },
      {
        onSuccess: () => {
          markSaved();
          // ★★素の navigate(-1) では、ガードが積んだ番人のエントリぶんしか戻らず
          //   編集画面自身へ着地する。markSaved() の state 更新は非同期であり、
          //   この時点ではガードもまだ張られているため確認ダイアログまで出る。
          leaveAfterSaveBack();
        },
        onError: handleError,
      },
    );
  };

  return {
    isSaving,
    // 保存前の重複ダイアログが「処理中」とみなす状態(登録の送信中 ・復元の送信中)。
    trashDialogBusy: createMutation.isPending || trash.restoreMutation.isPending,
    trashCandidates: trash.trashCandidates,
    checkingTrash: trash.checkingTrash,
    restoreFailed: trash.restoreFailed,
    handleSave,
    handleTrashRestore: trash.handleTrashRestore,
    handleTrashCreateNew: trash.handleTrashCreateNew,
    handleTrashCancel: trash.handleTrashCancel,
  };
}
