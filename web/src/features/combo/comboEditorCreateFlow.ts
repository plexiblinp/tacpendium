// 新規の作成(POST)の要求と、作成の後の段(保存後の警告 ・既存のセットプレイの紐付け ・確定反撃の採用)。
import { toast } from "sonner";

import {
  dropAcknowledgedTrashDuplicates,
  formatSaveWarnings,
} from "@/features/trash/saveWarnings";

import { buildCreatePayload } from "./comboEditorPayload";
import type { SaveFlow, SaveFlowContext } from "./comboEditorSaveFlow";

/** 作成の要求(成功の後の段は、紐付け → 採用の順に別の要求で呼ぶ)。 */
export function createRunCreate(c: SaveFlowContext, flow: SaveFlow) {
  const {
    basic,
    linkedSetups,
    adoptsAfterCreate,
    punishOpponentMoveId,
    punishSelfCharacterId,
    saveInFlightRef,
    createMut,
    createSetupLinkMut,
    addPunishMut,
    t,
  } = c;
  // ★★suppressSaveWarnings は引数で渡す。state で持ってはならない——
  //   「新しく作る」は setState と runCreate を同じイベントハンドラで行うため、
  //   state だと runCreate が捉えるのは更新前の値になり抑制が効かない。
  const runCreate = (opts?: { suppressSaveWarnings?: boolean }) => {
    const suppressSaveWarnings = opts?.suppressSaveWarnings ?? false;
    saveInFlightRef.current = true;
    createMut.mutate(buildCreatePayload(c), {
      onSuccess: async (data) => {
        // M23-05 §4.6: ゴミ箱に同じものがある(VAL-C14)。★登録は成功しているので、
        // 遷移や完了トーストを止めずに併せて出す。★モーダルにしない(DES-006 §11.2 は
        // ERROR の見せ方であり、本警告は ERROR ではない)。
        // ★0 件のときはキー自体が無い。空配列で来ることはない(M23-04 §4.3-2)。
        // ★M23-09 §4.5: ダイアログで既に告げた重複は、保存後にもう一度告げない。
        //   ★落とすのは VAL-C14 / VAL-S07 だけである。warnings を丸ごと捨てないこと——
        //     未知のコードが足されたときに画面が何も出さなくなる。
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
        if (data.id && linkedSetups.length > 0) {
          try {
            for (const setup of linkedSetups) {
              await createSetupLinkMut.mutateAsync({
                setupId: setup.id,
                comboId: data.id,
              });
            }
          } catch {
            toast.error(t("comboEditor.toast.setupLinkFailed"));
            flow.leaveAfterPartialFailure(`/combos/${data.id}`, data);
            return;
          }
        }
        if (
          data.id &&
          adoptsAfterCreate &&
          punishOpponentMoveId != null &&
          punishSelfCharacterId != null
        ) {
          if (
            basic.characterId !== punishSelfCharacterId ||
            data.characterId !== punishSelfCharacterId
          ) {
            toast.warning(t("comboEditor.toast.punishCharacterMismatch"));
            flow.leaveAfterPartialFailure(`/combos/${data.id}`, data);
            return;
          }
          try {
            await addPunishMut.mutateAsync({
              comboId: data.id,
              opponentMoveId: punishOpponentMoveId,
            });
          } catch {
            toast.error(t("comboEditor.toast.punishLinkFailed"));
            flow.leaveAfterPartialFailure(`/combos/${data.id}`, data);
            return;
          }
        }
        flow.handleSaveSuccess(data);
      },
      onError: (err) => flow.handleError(err),
      onSettled: () => {
        saveInFlightRef.current = false;
      },
    });
  };

  return { runCreate };
}
