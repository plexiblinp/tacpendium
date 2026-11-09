import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

// ★M43-14: 新しく登録した行の札。比べている間も残し、× で消せる(開発者の選択)。
//   ★M43-15: 手動確認レーンの「登録済みの確定反撃」の行にも同じ札を出す。
export function JustRegisteredBadge({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-1 rounded border border-warning-border bg-warning-subtle px-1.5 py-0.5 text-xs font-medium text-warning-subtle-foreground">
      {t("punish.tree.justRegistered")}
      <button
        type="button"
        aria-label={t("punish.tree.dismissJustRegistered")}
        onClick={onDismiss}
        className="rounded text-warning hover:bg-warning/15"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
