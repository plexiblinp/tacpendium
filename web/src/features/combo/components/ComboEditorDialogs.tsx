import { ConflictDialog, type ConflictKind } from "@/components/ConflictDialog";
import { PreSaveDuplicateDialog } from "@/components/PreSaveDuplicateDialog";
import type { DuplicateCandidate } from "@/features/trash/preSaveDuplicateCheck";

import type { ComboDetail, SetupCarryOptionsInput, ValidationIssue } from "../types";
import { CharacterChangeConfirmDialog } from "./CharacterChangeConfirmDialog";
import { DuplicateWarning } from "./DuplicateWarning";
import { KnockdownAdvantageChangeModal } from "./KnockdownAdvantageChangeModal";
import { PutConfirmDialog } from "./PutConfirmDialog";

interface Props {
  initial?: ComboDetail;
  showKnockdownModal: boolean;
  setShowKnockdownModal: (open: boolean) => void;
  handleKnockdownConfirm: (options: SetupCarryOptionsInput) => void;
  showPutConfirm: boolean;
  setShowPutConfirm: (open: boolean) => void;
  runPut: () => void;
  trashCandidates: DuplicateCandidate[];
  createMut: { isPending: boolean };
  restoreMut: { isPending: boolean };
  restoreFailed: boolean;
  handleTrashRestore: (id: number) => void;
  handleTrashCreateNew: () => void;
  handleTrashCancel: () => void;
  conflictKind: ConflictKind | null;
  setConflictKind: (kind: ConflictKind | null) => void;
  handleConflictReload: () => void;
  handleConflictSaveAsNew: () => void;
  handleConflictGoToList: () => void;
  pendingCharacterId: number | null;
  confirmCharacterChange: () => void;
  cancelCharacterChange: () => void;
  duplicateIssue: ValidationIssue | null;
  setDuplicateIssue: (issue: ValidationIssue | null) => void;
}

/** 保存の流れの確認 ・競合 ・重複のダイアログ群と、キャラ変更の確認。 */
export function ComboEditorDialogs({
  initial,
  showKnockdownModal,
  setShowKnockdownModal,
  handleKnockdownConfirm,
  showPutConfirm,
  setShowPutConfirm,
  runPut,
  trashCandidates,
  createMut,
  restoreMut,
  restoreFailed,
  handleTrashRestore,
  handleTrashCreateNew,
  handleTrashCancel,
  conflictKind,
  setConflictKind,
  handleConflictReload,
  handleConflictSaveAsNew,
  handleConflictGoToList,
  pendingCharacterId,
  confirmCharacterChange,
  cancelCharacterChange,
  duplicateIssue,
  setDuplicateIssue,
}: Props) {
  return (
    <>
      <KnockdownAdvantageChangeModal
        open={showKnockdownModal}
        linkedSetups={initial?.setups ?? []}
        onConfirm={handleKnockdownConfirm}
        onOpenChange={(open) => { if (!open) setShowKnockdownModal(false); }}
      />

      <PutConfirmDialog
        open={showPutConfirm}
        onOpenChange={(open) => { if (!open) setShowPutConfirm(false); }}
        onConfirm={runPut}
      />

      {/* 保存前の重複ダイアログ(M23-09)。★候補が 0 件では開かない。
          ★ここに置くのは、下の ConflictDialog のコメント(M22-04)から離すためでもある——
            間に挟むと、あのコメントが本部品の説明として読める位置に来る。 */}
      <PreSaveDuplicateDialog
        candidates={trashCandidates}
        kind="combo"
        busy={createMut.isPending || restoreMut.isPending}
        restoreFailed={restoreFailed}
        onRestore={handleTrashRestore}
        onCreateNew={handleTrashCreateNew}
        onCancel={handleTrashCancel}
      />

      {/* 競合で保存が止まったときの導線(M22-04 §4.3)。
          ★「ほかの人の内容を見る」は既存のコンボ詳細画面を別枠で開いて代替する
            (差分の自動提示は作らない = D-415)。
          ★404 のときは旧行がもう無いため、見る先も読み込み直す先も無い。
          ★★その代わりに「この内容で新しく登録する」と「コンボ一覧へ」を出す(§4.7.2)。
            初版はここを「閉じる」だけにしており、利用者が入力を抱えたまま保存する道を
            失っていた。⇒ 選択肢が 0 になる形を作らないこと。 */}
      <ConflictDialog
        open={conflictKind !== null}
        kind={conflictKind ?? "versionConflict"}
        resource="combo"
        viewTheirsHref={
          conflictKind === "versionConflict" && initial ? `/combos/${initial.id}` : null
        }
        onReload={
          // ★`initial` の有無を viewTheirsHref と揃える。読み込み直す先が無い状態で
          //   導線だけ出すと、押した瞬間に入力が全部消えて何も戻らない。
          conflictKind === "versionConflict" && initial ? handleConflictReload : null
        }
        onSaveAsNew={
          // ★404 のときだけ出す。版不一致では旧行が生きており、「読み込み直す」と
          //   「ほかの人の内容を見る」の 2 本が既に進む道として在るため、
          //   ここで別の行を新しく作らせる必要が無い(選択肢を増やすだけになる)。
          //   ★「必ず重複になるから」ではない——キー項目を変えていれば重複しない。
          conflictKind === "notFound" ? handleConflictSaveAsNew : null
        }
        onGoToList={conflictKind === "notFound" ? handleConflictGoToList : null}
        onClose={() => setConflictKind(null)}
      />

      <CharacterChangeConfirmDialog
        open={pendingCharacterId !== null}
        onOpenChange={(open) => { if (!open) cancelCharacterChange(); }}
        onConfirm={confirmCharacterChange}
        onCancel={cancelCharacterChange}
      />

      <DuplicateWarning
        open={duplicateIssue !== null}
        issue={duplicateIssue}
        onOpenChange={(open) => { if (!open) setDuplicateIssue(null); }}
      />
    </>
  );
}
