// 保存前のゴミ箱の重複の確認(保存を押したときに 1 回だけ叩く)と、ダイアログの 3 つの選択肢。
import { toast } from "sonner";

import { checkComboTrashDuplicates } from "@/features/trash/preSaveDuplicateCheck";
import { formatRestoreWarnings } from "@/features/trash/restoreWarnings";

import { toComboEditorSaved } from "./comboEditorExit";
import { buildCheckDuplicateInput } from "./comboEditorPayload";
import type { SaveFlow, SaveFlowContext } from "./comboEditorSaveFlow";

/** 確認してから作成へ進む手続きと、復元 ・新しく作る ・キャンセル。 */
export function createTrashCheckHandlers(c: SaveFlowContext, flow: SaveFlow) {
  const {
    mode,
    initial,
    basic,
    setTrashCandidates,
    setCheckingTrash,
    setRestoreFailed,
    restoreMut,
    navigate,
    exit,
    t,
  } = c;
  // ★★runCreateWithTrashCheck は「保存ボタンを押したとき」に 1 回だけチェックを叩き、
  //   ゴミ箱に一致があればダイアログを出す(§4.2-1＝入力中には出さない)。
  //
  // ★仮登録では走らせない。VAL-C14 / VAL-S07 は仮登録では判定されないため
  //   (DES-006 §2.3 / CHANGE-125)、走らせると「保存後には出ない警告が保存前だけ出る」
  //   非対称になる。既存のリアルタイム警告も enabled: !isDraft で同じ線を引いている。
  //   ★推測: 指示書は仮登録の扱いを明示していないため、VAL-C14 の先例へ揃えると仮定した。
  const runCreateWithTrashCheck = async () => {
    if (basic.isDraft) {
      flow.runCreate();
      return;
    }
    setCheckingTrash(true);
    const result = await checkComboTrashDuplicates(buildCheckDuplicateInput(c), t);
    setCheckingTrash(false);

    // ★チェックが失敗しても保存を止めない(§4.2-3)。ダイアログを出さなかったので
    //   保存後トーストは従来どおり出す(＝抑制しすぎない・§4.5-2)。
    if (!result.ok || result.deleted.length === 0) {
      flow.runCreate();
      return;
    }
    setRestoreFailed(false);
    setTrashCandidates(result.deleted);
  };

  // M23-09: ダイアログの 3 つの選択肢。
  const handleTrashRestore = (id: number) => {
    setRestoreFailed(false);
    restoreMut.mutate(id, {
      onSuccess: (restored) => {
        setTrashCandidates([]);
        // ★復元応答の警告を捨てない(VAL-R01 / VAL-R03 / VAL-C08 等)。既存の復元導線
        //   4 か所(TrashListRow / TrashSetupListRow / TrashComboDetailPage /
        //   TrashBulkActions)と同じ形へ揃える——警告があるときは 1 枚に畳み、
        //   完了と警告で 2 枚出さない(M23-06 §4.6-1)。
        // ★★このダイアログ経路では VAL-R03 が実際に起きうる。応答の duplicates
        //   (生きた側)が非空のまま復元すれば必ず発火する。握り潰すと、利用者は
        //   「重複が並んだこと」を知る手段を失う。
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
        // ★復元して詳細画面へ行く。編集画面へは行かない(§4.3-3)——復元したものと
        //   いま入力した内容は違いうるため、まず「戻したものを見る」機会を与える。
        //   ★M56-01: 一覧の中で使う形(inline)では画面を移らず、呼び手の onSaved を呼ぶ。
        const restoredId = restored.id ?? id;
        if (exit.kind === "inline") {
          exit.onSaved(
            toComboEditorSaved(initial, mode, restoredId, restored.id ? restored : null, "restore"),
          );
          return;
        }
        navigate(`/combos/${restoredId}`);
      },
      // ★★失敗してもダイアログを閉じない(§4.9)。閉じると「新しく作る」も
      //   「戻って編集を続ける」も消え、利用者の手元に導線が 1 つも残らない。
      onError: () => setRestoreFailed(true),
    });
  };

  const handleTrashCreateNew = () => {
    setTrashCandidates([]);
    // ★引数で渡す。state 経由にすると更新前の値を掴む(runCreate の godoc 参照)。
    flow.runCreate({ suppressSaveWarnings: true });
  };

  // ★閉じるだけ。フォームの state には触れない(§4.6-2＝キャンセルで入力が失われない)。
  const handleTrashCancel = () => {
    setTrashCandidates([]);
    setRestoreFailed(false);
  };

  return {
    runCreateWithTrashCheck,
    handleTrashRestore,
    handleTrashCreateNew,
    handleTrashCancel,
  };
}
