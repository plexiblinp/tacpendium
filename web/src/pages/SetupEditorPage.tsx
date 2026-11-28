import { useTranslation } from "react-i18next";

import { useRequestLeave } from "@/features/navigation-guard/useUnsavedChangesGuard";
import { SetupEditorActions } from "@/features/setup/components/SetupEditorActions";
import { SetupEditorDialogs } from "@/features/setup/components/SetupEditorDialogs";
import { SetupEditorFields } from "@/features/setup/components/SetupEditorFields";
import { SetupEditorHeader } from "@/features/setup/components/SetupEditorHeader";
import { SetupSaveRejectionNotice } from "@/features/setup/components/SetupSaveRejectionNotice";
import { useSetupEditorForm } from "@/features/setup/hooks/useSetupEditorForm";
import { useSetupEditorTarget } from "@/features/setup/hooks/useSetupEditorTarget";
import { useSetupSave } from "@/features/setup/hooks/useSetupSave";
import { useSetupSaveRejection } from "@/features/setup/hooks/useSetupSaveRejection";

export function SetupEditorPage() {
  const { t } = useTranslation();

  const {
    comboId,
    setupId,
    mode,
    copyFromId,
    setupQ,
    copySourceQ,
    characterId,
    parentComboId,
    isLoading,
  } = useSetupEditorTarget();

  const rejection = useSetupSaveRejection(comboId, setupId);
  const form = useSetupEditorForm(setupQ.data, copySourceQ.data);

  // ★★M24-04(CO-003): キャンセルは画面に 2 つある(上部と保存ボタンの隣)。
  //   ハンドラを 1 つに寄せる——片方だけ直る事故を塞ぐため。
  // ★行き先の形で渡す。ガードが積んだ番人の履歴エントリぶんを補正できるのは
  //   「どこへ」か「戻る」かが分かっているときだけである。
  const handleCancel = () => {
    if (mode === "create") {
      leaveTo(`/combos/${comboId}`);
    } else {
      leaveBack();
    }
  };
  const { leaveTo, leaveBack } = useRequestLeave();

  const save = useSetupSave({
    mode,
    comboId,
    setupId,
    characterId,
    loaded: setupQ.data,
    name: form.name,
    description: form.description,
    steps: form.steps,
    verifiedConditions: form.verifiedConditions,
    markSaved: form.markSaved,
    handleError: rejection.handleError,
    clearRejection: rejection.clearRejection,
  });

  // 「読み込み直す」の実処理(§4.3-3)。★2 段目の確認を通ったときだけ呼ばれる。
  // ★ComboEditor と同じ理由で画面ごと読み込み直す——初期化が useEffect / useState に
  //   散っており、再初期化を別に書くと初期化経路が 2 本になってドリフトする(E-76)。
  const handleConflictReload = () => {
    rejection.setConflictKind(null);
    window.location.reload();
  };

  // ★保存できない条件の定義はここ 1 か所。画面の保存ボタンと、物理コントローラの
  //   ショートカット(M21-04)が同じ式を見る。2 か所へ書くと片方だけ直って食い違う。
  // ★M23-09 §4.6: 保存前チェックの待ちとダイアログ表示中も「保存できない」に含める。
  const saveDisabled =
    save.isSaving ||
    save.checkingTrash ||
    save.trashCandidates.length > 0 ||
    characterId == null ||
    !form.name ||
    form.name.trim() === "";

  if (isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-6">
        <p className="text-sm text-muted-foreground">{t("setup.editor.loading")}</p>
      </main>
    );
  }

  if (mode === "edit" && setupQ.isError) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-6">
        <p className="text-sm text-destructive">{t("setup.editor.loadError")}</p>
      </main>
    );
  }

  // ★コンボ側の「コンボ新規登録（コピー元: #N）」と同じ形にする。
  const title =
    mode === "edit"
      ? t("setup.editor.editTitle")
      : copyFromId != null
        ? t("setup.editor.createFromCopyTitle", { id: copyFromId })
        : t("setup.editor.createTitle");

  return (
    // ★M58-02(Plan の決定 Q1＝「1024 以上で広げる」): レシピの 2 段のため、幅 1024 以上だけ枠を
    //   コンボの登録 ・編集画面と同じ max-w-6xl(1152px)へ広げる。1024 未満は今の 768px のまま。
    <main className="mx-auto max-w-3xl px-4 py-6 space-y-4 lg:max-w-6xl" data-page-width="fixed">
      <SetupEditorHeader
        mode={mode}
        comboId={comboId}
        setupId={setupId}
        parentComboId={parentComboId}
        title={title}
        onCancel={handleCancel}
      />

      <SetupSaveRejectionNotice
        duplicateSetup={rejection.duplicateSetup}
        duplicateSetupId={rejection.duplicateSetupId}
        fatalError={rejection.fatalError}
      />

      <SetupEditorFields
        mode={mode}
        characterId={characterId}
        name={form.name}
        description={form.description}
        steps={form.steps}
        verifiedConditions={form.verifiedConditions}
        validationError={rejection.validationError}
        saveDisabled={saveDisabled}
        onFormChange={form.handleFormChange}
        onStepsChange={form.setSteps}
        onVerifiedConditionsChange={form.setVerifiedConditions}
        onSave={save.handleSave}
      />

      <SetupEditorActions
        isSaving={save.isSaving}
        saveDisabled={saveDisabled}
        onSave={save.handleSave}
        onCancel={handleCancel}
      />

      <SetupEditorDialogs
        trashCandidates={save.trashCandidates}
        trashDialogBusy={save.trashDialogBusy}
        restoreFailed={save.restoreFailed}
        onTrashRestore={save.handleTrashRestore}
        onTrashCreateNew={save.handleTrashCreateNew}
        onTrashCancel={save.handleTrashCancel}
        conflictKind={rejection.conflictKind}
        parentComboId={parentComboId}
        onConflictReload={handleConflictReload}
        onConflictClose={() => rejection.setConflictKind(null)}
      />
    </main>
  );
}
