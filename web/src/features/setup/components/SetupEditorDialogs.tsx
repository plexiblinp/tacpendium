import { ConflictDialog, type ConflictKind } from "@/components/ConflictDialog";
import { PreSaveDuplicateDialog } from "@/components/PreSaveDuplicateDialog";
import type { DuplicateCandidate } from "@/features/trash/preSaveDuplicateCheck";

interface Props {
  trashCandidates: DuplicateCandidate[];
  trashDialogBusy: boolean;
  restoreFailed: boolean;
  onTrashRestore: (id: number) => void;
  onTrashCreateNew: () => void;
  onTrashCancel: () => void;
  conflictKind: ConflictKind | null;
  parentComboId: number | null;
  onConflictReload: () => void;
  onConflictClose: () => void;
}

/**
 * セットプレイの登録 ・編集画面の 2 つのダイアログ。保存前のゴミ箱の重複(候補が在るときだけ開く)と、
 * 保存が競合で止まったとき(版不一致)の導線。
 */
export function SetupEditorDialogs({
  trashCandidates,
  trashDialogBusy,
  restoreFailed,
  onTrashRestore,
  onTrashCreateNew,
  onTrashCancel,
  conflictKind,
  parentComboId,
  onConflictReload,
  onConflictClose,
}: Props) {
  return (
    <>
      {/* 保存前の重複ダイアログ(M23-09)。★候補が 0 件では開かない。
          ★ここに置くのは、下の ConflictDialog のコメント(M22-04)から離すためでもある——
            間に挟むと、あのコメントが本部品の説明として読める位置に来る。 */}
      <PreSaveDuplicateDialog
        candidates={trashCandidates}
        kind="setup"
        busy={trashDialogBusy}
        restoreFailed={restoreFailed}
        onRestore={onTrashRestore}
        onCreateNew={onTrashCreateNew}
        onCancel={onTrashCancel}
      />

      {/* 競合で保存が止まったときの導線(M22-04 §4.3)。
          ★「ほかの人の内容を見る」は親コンボの詳細画面を別枠で開く——
            /setups/:id は編集画面であり、読み取り専用の詳細画面が無いため。
          ★404 のときは行がもう無いため、見る先も読み込み直す先も無い。 */}
      <ConflictDialog
        open={conflictKind !== null}
        kind={conflictKind ?? "versionConflict"}
        resource="setup"
        viewTheirsHref={
          conflictKind === "versionConflict" && parentComboId != null
            ? `/combos/${parentComboId}`
            : null
        }
        onReload={conflictKind === "versionConflict" ? onConflictReload : null}
        onSaveAsNew={
          // ★セットプレイ編集ではどちらも出さない。§4.7 の行き止まりはコンボ編集の
          //   キー変更編集(PUT)に負けた側で起きるものであり、setups には PUT が無い
          //   (§4.7.4-3)。⇒ null を明示的に渡す(省略できる形にしない = D-417 の再発防止)。
          null
        }
        onGoToList={null}
        onClose={onConflictClose}
      />
    </>
  );
}
