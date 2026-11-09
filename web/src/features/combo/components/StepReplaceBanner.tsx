import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  /** 技変更中の行(0 始まり)。null なら何も描かない。 */
  index: number | null;
  onCancel: () => void;
}

// M43-11: 「N 番目の技を変更中」の目印。入力欄(仮想コントローラ)の真上に置く。
// ★取り消しは 3 つ＝この［やめる］／ 同じ行の「技変更」をもう一度 ／ Esc。
export function StepReplaceBanner({ index, onCancel }: Props) {
  const { t } = useTranslation();
  if (index === null) return null;
  return (
    <div
      role="status"
      data-testid="step-list-replace-banner"
      className="flex items-center gap-2 rounded border border-warning-border bg-warning-subtle px-3 py-2 text-sm text-warning-subtle-foreground"
    >
      <Pencil aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span className="flex-1">
        {t("comboEditor.stepList.replacingBanner", { n: index + 1 })}
      </span>
      <button
        type="button"
        onClick={onCancel}
        data-testid="step-list-replace-cancel"
        className="shrink-0 rounded border border-warning-border bg-card px-2 py-0.5 text-xs hover:bg-warning-subtle"
      >
        {t("comboEditor.stepList.replacingCancel")}
      </button>
    </div>
  );
}
