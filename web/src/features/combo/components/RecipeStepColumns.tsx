// コンボ詳細のレシピの全文表示を「番号 ／ 技名 ／ 修飾の印 ／ 補足」の列で描く(M58-01 §4.5)。
//
// ★★列の順は編集画面のステップの行(StepRow)と同じ＝技名 → 印 → 補足。
//   ★RecipeText(10 面が共有)は技名の「前」へ印を出す(M37-06)。⇒ 本部品は詳細だけの描画であり、
//     RecipeText は変えていない(一覧 ・比較 ・セットプレイの面は着手前のまま)。
// ★★外側の testid ・data-recipe-view ・1 手 1 子の構造は RecipeText の全文表示と同じ
//   (m24-03 の E2E が childElementCount で手数を数える)。
// ★列は幅で揃える(sm 以上＝4 列の固定幅。スマホ＝番号の右に技名 ・その下に印と補足)。

import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";
import { flagLabelKey } from "../recipeDisplay";
import type { DetailStepColumns } from "../detailRecipeSteps";

interface RecipeStepColumnsProps {
  columns: DetailStepColumns[];
  className?: string;
}

const ROW_CLASS =
  "grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 leading-relaxed sm:grid-cols-[2rem_minmax(0,12rem)_minmax(0,6rem)_minmax(0,1fr)]"; // 2026-11-17(追補 3): 右の段が 2/5 になったので 18rem ・9rem → 12rem ・6rem

export default function RecipeStepColumns({ columns, className }: RecipeStepColumnsProps) {
  const { t } = useTranslation();
  const badgeText = (label: string) => {
    const key = flagLabelKey(label);
    return key ? t(key) : label;
  };
  return (
    <span
      className={cn("block space-y-0.5", className)}
      data-testid="recipe-text"
      data-recipe-view="full"
      data-recipe-layout="columns"
    >
      {columns.map((c, i) => (
        // レシピは同じ技が複数回出るため index をキーに含める(順序が意味を持つ列)。
        <span key={`${i}-${c.move}`} className={ROW_CLASS} data-testid="recipe-step-row">
          <span className="tabular-nums text-muted-foreground">{i + 1}.</span>
          <span className="min-w-0 break-words" data-i18n-data="recipe" data-col="move">
            {c.move}
          </span>
          <span className="col-start-2 flex flex-wrap gap-1 sm:col-start-auto" data-col="flags">
            {c.flags.map((label, j) => (
              <span
                key={`${j}-${label}`}
                data-testid="recipe-modifier-badge"
                // ★配色は RecipeText ・ModifiersSummary と同じ(M37-06＝編集時の見た目と一致させる)。
                className="rounded bg-info-subtle px-1.5 py-0.5 text-xs text-info"
              >
                {badgeText(label)}
              </span>
            ))}
          </span>
          <span
            className="col-start-2 min-w-0 break-words text-sm text-muted-foreground sm:col-start-auto"
            data-i18n-data="recipe"
            data-col="note"
          >
            {c.note ?? ""}
          </span>
        </span>
      ))}
    </span>
  );
}
