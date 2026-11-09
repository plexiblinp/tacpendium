import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import {
  checkSetupTrashDuplicates,
  type DuplicateCandidate,
} from "@/features/trash/preSaveDuplicateCheck";
import { formatRestoreWarnings } from "@/features/trash/restoreWarnings";

import type { SetupStepInput } from "../types";
import { useRestoreSetup } from "./useRestoreSetup";

interface UseSetupPreSaveTrashArgs {
  comboId: number | null;
  characterId: number | null;
  steps: SetupStepInput[];
  runCreate: (opts?: { suppressSaveWarnings?: boolean }) => void;
}

/**
 * 新規登録の前に、同じ親コンボのゴミ箱に同じレシピが無いかを 1 回だけ確かめ、
 * 在れば保存前のダイアログ(復元する ／ 新しく作る ／ 取り消す)を出す。
 *
 * 確かめる間とダイアログを出している間は、保存できない状態に数える(`checkingTrash` ・候補の件数)。
 */
export function useSetupPreSaveTrash({
  comboId,
  characterId,
  steps,
  runCreate,
}: UseSetupPreSaveTrashArgs) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  // M23-09: 保存前ダイアログの「ゴミ箱から復元する」。★復元 API は変えていない。
  const restoreMutation = useRestoreSetup();

  // M23-09: 保存前の重複ダイアログ。★候補が空＝閉じている。
  const [trashCandidates, setTrashCandidates] = useState<DuplicateCandidate[]>(
    [],
  );
  const [checkingTrash, setCheckingTrash] = useState(false);
  const [restoreFailed, setRestoreFailed] = useState(false);

  // ★★保存ボタンを押したときに 1 回だけチェックを叩く(§4.2-1＝入力中には出さない)。
  //
  // ★セットプレイに仮登録の概念は無いため、コンボ側のような isDraft の分岐は要らない。
  const runCreateWithTrashCheck = async () => {
    if (!comboId || !characterId) return;
    setCheckingTrash(true);
    const result = await checkSetupTrashDuplicates(
      comboId,
      {
        characterId,
        steps: steps.map((s) => ({
          moveId: s.moveId ?? null,
          modifiers: s.modifiers,
        })),
      },
      t,
    );
    setCheckingTrash(false);

    // ★チェックが失敗しても保存を止めない(§4.2-3)。ダイアログを出さなかったので
    //   保存後トーストは従来どおり出す(＝抑制しすぎない・§4.5-2)。
    if (!result.ok || result.deleted.length === 0) {
      runCreate();
      return;
    }
    setRestoreFailed(false);
    setTrashCandidates(result.deleted);
  };

  // M23-09: ダイアログの 3 つの選択肢。
  const handleTrashRestore = (id: number) => {
    setRestoreFailed(false);
    restoreMutation.mutate(id, {
      onSuccess: (restored) => {
        setTrashCandidates([]);
        // ★復元応答の警告を捨てない(VAL-R02 / VAL-R04 / VAL-S03 等)。既存の復元導線
        //   4 か所と同じ形へ揃える——警告があるときは 1 枚に畳み、完了と警告で
        //   2 枚出さない(M23-06 §4.6-1)。
        // ★★このダイアログ経路では VAL-R04 が実際に起きうる。応答の duplicates
        //   (生きた側)が非空のまま復元すれば必ず発火する。
        const restoreWarnings = restored.warnings ?? [];
        if (restoreWarnings.length > 0) {
          toast.warning(
            t("trash.warning.restoredWithWarnings", {
              warnings: formatRestoreWarnings(restoreWarnings, t),
            }),
          );
        } else {
          toast.success(t("trash.warning.restored"));
        }
        // ★復元して詳細画面へ行く。編集画面へは行かない(§4.3-3)。
        //   ★セットプレイの「詳細」は親コンボの詳細画面である——/setups/:id は編集画面で
        //     あり §1.4-8 が禁じている。登録成功時と同じ遷移先で、新しい規則を作らない。
        navigate(`/combos/${comboId}`);
      },
      // ★★失敗してもダイアログを閉じない(§4.9)。閉じると導線が 1 つも残らない。
      onError: () => setRestoreFailed(true),
    });
  };

  const handleTrashCreateNew = () => {
    setTrashCandidates([]);
    runCreate({ suppressSaveWarnings: true });
  };

  // ★閉じるだけ。フォームの state には触れない(§4.6-2)。
  const handleTrashCancel = () => {
    setTrashCandidates([]);
    setRestoreFailed(false);
  };

  return {
    restoreMutation,
    trashCandidates,
    checkingTrash,
    restoreFailed,
    runCreateWithTrashCheck,
    handleTrashRestore,
    handleTrashCreateNew,
    handleTrashCancel,
  };
}
