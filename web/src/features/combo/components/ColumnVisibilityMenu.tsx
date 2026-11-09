import { useTranslation } from "react-i18next";
import { Settings } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  COLUMN_DEFINITIONS,
  type ColumnVisibility,
} from "@/constants/combo-list";

import { columnsChangedFromDefault } from "../hooks/useColumnVisibility";

interface ColumnVisibilityMenuProps {
  visibility: ColumnVisibility;
  onChange: (next: ColumnVisibility) => void;
  onReset: () => void;
}

export default function ColumnVisibilityMenu({
  visibility,
  onChange,
  onReset,
}: ColumnVisibilityMenuProps) {
  const { t } = useTranslation();

  // ★M48-02(CHANGE-247 a): 既定と違う列があるときだけ出す(同じなら出さない)。
  //   ★並びは columnsChangedFromDefault が COLUMN_DEFINITIONS の順で返す(ここで並べ直さない)。
  const labelKeyOf = new Map(COLUMN_DEFINITIONS.map((col) => [col.key, col.labelKey]));
  const changedLabels = columnsChangedFromDefault(visibility).map((key) =>
    t(labelKeyOf.get(key) ?? key),
  );

  const handleToggle = (key: keyof ColumnVisibility) => {
    onChange({ ...visibility, [key]: !visibility[key] });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-1 border border-input rounded px-2 py-1 text-sm bg-card hover:bg-muted/40"
          aria-label={t("comboList.filter.columnVisibility")}
        >
          <Settings size={14} />
          <span>{t("comboList.filter.columnVisibility")}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        {COLUMN_DEFINITIONS.map((col) => (
          <DropdownMenuCheckboxItem
            key={col.key}
            checked={visibility[col.key]}
            onCheckedChange={() => handleToggle(col.key)}
            // C-23: 列を1つ切り替えるたびにメニューが閉じないよう、選択時の既定の閉じ挙動を抑止して連続トグル可能にする。
            onSelect={(e) => e.preventDefault()}
          >
            {t(col.labelKey)}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        {changedLabels.length > 0 && (
          <p
            data-testid="column-visibility-changed"
            className="px-2 py-1 text-xs text-warning-subtle-foreground"
          >
            {t("comboList.filter.columnsChangedFromDefault", {
              columns: changedLabels.join(t("comboList.filter.columnsSeparator")),
            })}
          </p>
        )}
        {/* ★M48-02: 語を「リセット」→「既定に戻す」。★差分が無くても出したままにする
            ——見た目が既定と同じでも保存値を持つ人(一度触って戻した人)がおり、押すと
            保存値が消えて以後の既定の変更が届くようになる。 */}
        <button
          type="button"
          onClick={onReset}
          className="w-full px-2 py-1.5 text-left text-xs text-info hover:underline"
        >
          {t("comboList.filter.resetColumns")}
        </button>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
