import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import {
  dropAcknowledgedTrashDuplicates,
  formatSaveWarnings,
} from "@/features/trash/saveWarnings";

import type { SetupResultCondition, SetupStepInput } from "../types";
import { useCreateSetup } from "./useCreateSetup";

interface UseSetupCreateArgs {
  comboId: number | null;
  characterId: number | null;
  name: string | null;
  description: string | null;
  steps: SetupStepInput[];
  verifiedConditions: SetupResultCondition[];
  markSaved: () => void;
  handleError: (err: unknown) => void;
  leaveAfterSaveTo: (to: string) => void;
}

/**
 * セットプレイの新規登録の送信を持つ。成功したら保存の警告を告げ、親コンボの詳細画面へ移る。
 *
 * 送信中は `saveInFlightRef` を立てる(保存の入口の再入ガードが読む)。
 */
export function useSetupCreate({
  comboId,
  characterId,
  name,
  description,
  steps,
  verifiedConditions,
  markSaved,
  handleError,
  leaveAfterSaveTo,
}: UseSetupCreateArgs) {
  const { t } = useTranslation();
  const createMutation = useCreateSetup();

  // ★★再入ガード。ダイアログを挟むと押下から送信までの間が長くなり、その間は
  //   isSaving が false のままなので disabled だけでは窓が閉じない(§4.6-3)。
  //   ★state ではなく ref である——同じイベントハンドラ内で読むため。
  const saveInFlightRef = useRef(false);

  // ★★suppressSaveWarnings は引数で渡す。state で持ってはならない——
  //   「新しく作る」は setState と runCreate を同じイベントハンドラで行うため、
  //   state だと runCreate が捉えるのは更新前の値になり抑制が効かない。
  const runCreate = (opts?: { suppressSaveWarnings?: boolean }) => {
    if (!comboId || !characterId) return;
    const suppressSaveWarnings = opts?.suppressSaveWarnings ?? false;
    saveInFlightRef.current = true;
    createMutation.mutate(
      {
        comboId,
        input: { characterId, name, description, steps, verifiedConditions },
      },
      {
        onSuccess: (data) => {
          markSaved();
          // M23-05 §4.6: 同じ親コンボのゴミ箱に同じレシピがある(VAL-S07)。
          // ★登録は成功しているので遷移を止めない。★モーダルにしない。
          // ★0 件のときはキー自体が無い(M23-04 §4.3-2)。
          // ★M23-09 §4.5: ダイアログで既に告げた重複は、保存後にもう一度告げない。
          //   ★落とすのは VAL-C14 / VAL-S07 だけである(未知コードは出し続ける)。
          const saveWarnings = suppressSaveWarnings
            ? dropAcknowledgedTrashDuplicates(data.warnings ?? [])
            : (data.warnings ?? []);
          if (saveWarnings.length > 0) {
            toast.warning(
              t("trash.warning.savedWithWarnings", {
                warnings: formatSaveWarnings(saveWarnings, t),
              }),
            );
          }
          leaveAfterSaveTo(`/combos/${comboId}`);
        },
        onError: handleError,
        onSettled: () => {
          saveInFlightRef.current = false;
        },
      },
    );
  };

  return { createMutation, saveInFlightRef, runCreate };
}
