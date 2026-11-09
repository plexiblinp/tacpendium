// レシピの全文表示モードのトグル(M24-03 §4.1・CHANGE-134)。
//
// ★★トグルは 1 つしか作らない。トグルを置く面(一覧・マイコンボ・詳細・比較・
//   比較の追加モーダル)は すべて本部品を置き、useRecipeFullView の同じ値を切り替える
//   (指示書 §4.1・E-76)。★【M24-07 で是正】旧記述「4 面」はマイコンボが漏れていた。
//   ★面の数を書かず列挙で持つ——数だけを書くと、面が増えたときに同じ失効が起きる。
//   「面ごとの既定」はトグルとは別の仕組み(useRecipeFullView の surfaceDefault)である。
//
// ★★M44-02(CHANGE-239 c・開発者選択 07 案B): トグルの名前は「要約表示」である。
//   **押された状態(aria-pressed=true)＝要約表示＝横 1 行の省略表示**。
//   ★保存値 `recipe-full-view-v1` の意味(true ＝ 縦)は変えていない(版上げしない＝開発者の決定)。
//     ⇒ aria-pressed は保存値の否定になる。旧名「レシピを縦に表示」の時代とは向きが逆である。

import { useTranslation } from "react-i18next";
import { List, TextQuote } from "lucide-react";

import { cn } from "@/lib/utils";
import { useRecipeFullView } from "../hooks/useRecipeFullView";

interface RecipeViewToggleProps {
  /** この面での既定(利用者が一度も切り替えていないときに効く)。 */
  surfaceDefault: boolean;
  className?: string;
}

export default function RecipeViewToggle({
  surfaceDefault,
  className,
}: RecipeViewToggleProps) {
  const { t } = useTranslation();
  const { fullView, toggle } = useRecipeFullView(surfaceDefault);
  const summary = !fullView;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={summary}
      data-testid="recipe-view-toggle"
      title={t("comboCommon.recipeView.hint")}
      className={cn(
        "inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs transition-colors",
        summary
          ? "border-info-border bg-info-subtle font-semibold text-info"
          : "border-input bg-card text-muted-foreground hover:bg-muted/40",
        className,
      )}
    >
      {summary ? <TextQuote size={14} /> : <List size={14} />}
      {t("comboCommon.recipeView.label")}
    </button>
  );
}
