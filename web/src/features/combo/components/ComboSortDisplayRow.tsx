import { useTranslation } from "react-i18next";

import {
  LIST_RECIPE_FULL_VIEW_DEFAULT,
  type ColumnVisibility,
  type SortField,
  type SortOrder,
} from "@/constants/combo-list";
import ColumnVisibilityMenu from "./ColumnVisibilityMenu";
import ComboSortControls from "./ComboSortControls";
import RecipeViewToggle from "./RecipeViewToggle";

interface ComboSortDisplayRowProps {
  sort: SortField;
  order: SortOrder;
  onSortChange: (next: SortField) => void;
  onOrderChange: (next: SortOrder) => void;
  visibility: ColumnVisibility;
  onVisibilityChange: (next: ColumnVisibility) => void;
  onVisibilityReset: () => void;
  /**
   * 「フィルタを解除」。★絞り込みを持つ面(一覧)だけが渡す。
   * ★渡さない面(マイコンボ)ではボタンそのものを描かない(押しても何も起きないボタンを残さない)。
   */
  clearFilters?: { onClear: () => void; hasActiveFilters: boolean };
}

/**
 * フィルタ欄の 2 段目＝並び替え・表示(M44-02・CHANGE-239 b・開発者選択 05 案A)。
 *
 * ★M44-02 追補②(開発者の依頼): 見出し「並び・表示」は外した。並び替えの項目名は
 *   「並び替え対象」(i18n `comboList.filter.sortBy`)。
 *
 * ★★一覧(ComboListFilters の 2 段目)とマイコンボ(並びのパネル)で共有する ——
 *   開発者の指定は「マイコンボもそろえる」である。片方だけに置くと並びがずれる。
 * ★並び(ソート・順序)を左、表示(フィルタを解除・要約表示・表示列)を右端へ置く。
 *   ★要約表示のトグルはヘッダ帯から本段へ移した(開発者回答・2026-09-23。指示書 §4.2 の文面どおり)。
 */
export default function ComboSortDisplayRow({
  sort,
  order,
  onSortChange,
  onOrderChange,
  visibility,
  onVisibilityChange,
  onVisibilityReset,
  clearFilters,
}: ComboSortDisplayRowProps) {
  const { t } = useTranslation();

  return (
    <div
      className="flex flex-wrap items-end gap-x-4 gap-y-3"
      data-testid="combo-sort-display-row"
    >
      <ComboSortControls
        sort={sort}
        order={order}
        onSortChange={onSortChange}
        onOrderChange={onOrderChange}
      />
      <div className="ml-auto self-end flex flex-wrap items-center gap-2">
        {clearFilters && (
          // C-05: フィルタリセットを一覧に常設。有効なフィルタがある時のみ活性。
          <button
            type="button"
            onClick={clearFilters.onClear}
            disabled={!clearFilters.hasActiveFilters}
            className="border border-slate-300 rounded px-2 py-1 text-sm bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t("comboList.clearFilters")}
          </button>
        )}
        <RecipeViewToggle surfaceDefault={LIST_RECIPE_FULL_VIEW_DEFAULT} />
        <ColumnVisibilityMenu
          visibility={visibility}
          onChange={onVisibilityChange}
          onReset={onVisibilityReset}
        />
      </div>
    </div>
  );
}
