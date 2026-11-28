// コンボ詳細画面のレシピ表示。プリセット切替 UI とレシピ本体を含む。
// プリセット選択時は GET /api/combos/:id/recipe?preset_id=X を叩く。
// 取得できないプリセットは notation サービス側でフォールバック処理(SUPP-001 §3.4)。
//
// ★★M58-01: 全文表示のときは、ステップを「番号 ／ 技名 ／ 修飾の印 ／ 補足」の列で描く
//   (RecipeStepColumns)。列に分けられないとき(steps を渡さない ・手数が合わない)は今の RecipeText へ落とす。
// ★★M58-01: プリセットの選択は呼び手が持てる(presetId ・onPresetChange)。
//   ⇒ 見出しの帯の始動技を、レシピと同じプリセットの表記で出すため(指示書 §4.1)。
//   渡さないときは着手前と同じく本部品が持つ。

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useComboRecipe } from "../api";
import { usePresets } from "@/features/preset/api";
import { apiErrorReason } from "@/lib/api-error-message";
import { useRecipeFullView } from "../hooks/useRecipeFullView";
import { useDetailRecipePreset } from "../hooks/useDetailRecipePreset";
import { toDetailStepColumns } from "../detailRecipeSteps";
import type { ComboStep } from "../types";
import PresetSwitcher from "./PresetSwitcher";
import RecipeStepColumns from "./RecipeStepColumns";
import RecipeText, { MemoFirstLine } from "./RecipeText";
import RecipeViewToggle from "./RecipeViewToggle";

interface ComboDetailRecipeProps {
  comboId: number;
  // M24-03 §4.4(SM-089): メモの 1 行目をレシピの上に薄く出す。
  // ★本コンポーネントは comboId しか持たないため、呼び手(ComboDetailPage)が渡す。
  memo?: string;
  /** M58-01: 詳細の取得結果のステップ(補足を列へ分けるために使う)。 */
  steps?: ComboStep[];
  /** M58-01: 呼び手が持つプリセットの選択(省略時は本部品が持つ)。 */
  presetId?: number;
  onPresetChange?: (id: number) => void;
  /** M58-01: 見出しの右に添えるもの(「直す」)。 */
  headingExtra?: ReactNode;
}

export default function ComboDetailRecipe({
  comboId,
  memo,
  steps,
  presetId,
  onPresetChange,
  headingExtra,
}: ComboDetailRecipeProps) {
  const { t } = useTranslation();
  // M24-03 §4.1: ★詳細だけ「全文表示」を既定にする(SM-022 の要求は詳細で縦に読みたい)。
  // ★これは「面ごとの既定」であって 2 つ目のトグルではない——利用者が一度でも
  //   切り替えれば、その値が購読している面すべてを支配する(useRecipeFullView の注記)。
  const { fullView } = useRecipeFullView(true);
  const presetsQuery = usePresets();
  // 初期選択は useDetailRecipePreset(official_ja_move を優先・無ければ先頭)。
  // ★フックは条件付きで呼べない。⇒ 呼び手が選択を持つ(controlled)ときも呼ぶが、その値は使わない
  //   (初期選択の effect が 1 つ余分に走るだけで、取得は増えない＝presetId が要るのは useComboRecipe だけ)。
  const own = useDetailRecipePreset();
  const controlled = onPresetChange !== undefined;
  const selectedPresetId = controlled ? presetId : own.presetId;
  const setSelectedPresetId = controlled ? onPresetChange : own.setPresetId;

  const recipeQuery = useComboRecipe(comboId, selectedPresetId);
  const columns =
    fullView && recipeQuery.data ? toDetailStepColumns(recipeQuery.data.text, steps) : null;

  return (
    <section className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">
            {t("comboDetail.recipe.heading")}
          </h2>
          {headingExtra}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <RecipeViewToggle surfaceDefault={true} />
          {presetsQuery.data && (
            <PresetSwitcher
              presets={presetsQuery.data}
              selectedId={selectedPresetId}
              onChange={setSelectedPresetId}
            />
          )}
        </div>
      </div>

      {recipeQuery.isLoading && (
        <p className="text-muted-foreground text-sm">
          {t("comboDetail.recipe.loading")}
        </p>
      )}
      {recipeQuery.isError && (
        <p className="text-destructive text-sm">
          {t("common.error", {
            message: apiErrorReason(recipeQuery.error, t),
          })}
        </p>
      )}
      {recipeQuery.data && (
        <>
          <MemoFirstLine memo={memo} className="mb-2" />
          {columns ? (
            <RecipeStepColumns columns={columns} className="font-mono text-base" />
          ) : (
            <RecipeText
              recipe={recipeQuery.data.text}
              fullView={fullView}
              className="font-mono text-base"
              compactClassName="whitespace-pre-wrap break-words"
            />
          )}
        </>
      )}
      <p className="text-xs text-muted-foreground mt-2">
        {t("comboDetail.recipe.fallbackHint")}
      </p>
    </section>
  );
}
