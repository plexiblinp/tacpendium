import { useTranslation } from "react-i18next";

interface Props {
  isSaving: boolean;
  saveDisabled: boolean;
  onSave: () => void;
  onCancel: () => void;
}

/** セットプレイの登録 ・編集画面の下の、保存とキャンセルのボタン。 */
export function SetupEditorActions({ isSaving, saveDisabled, onSave, onCancel }: Props) {
  const { t } = useTranslation();

  return (
    <div className="flex gap-2">
      <button
        type="button"
        className="rounded bg-info px-4 py-2 text-sm font-medium text-info-foreground hover:bg-info/90 disabled:opacity-40"
        onClick={onSave}
        disabled={saveDisabled}
      >
        {isSaving ? t("setup.editor.saving") : t("setup.editor.save")}
      </button>
      <button
        type="button"
        className="rounded border border-input px-4 py-2 text-sm text-foreground hover:bg-muted/40"
        /* ★★M24-04(CO-003): ここも離脱ガードを通す。
           この画面で最も押される離脱導線であり、上部だけ直すと穴が残る。 */
        onClick={onCancel}
      >
        {t("setup.editor.cancel")}
      </button>
    </div>
  );
}
