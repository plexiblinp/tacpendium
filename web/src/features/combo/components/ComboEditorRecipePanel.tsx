import { useTranslation } from "react-i18next";

import type { Move } from "@/features/moves/types";
import type { CreateSetupInput, SetupSummary } from "@/features/setup/types";
import { cn } from "@/lib/utils";

import type { BasicFieldsValue } from "../basicFieldsValue";
import { parseOptInt } from "../comboEditorForm";
import { COMBO_EDITOR_TAB_LABEL_KEYS, type ComboEditorTab } from "../editorTabs";
import type { LockedLead } from "../lockedLead";
import type { Step } from "../types";
import { RecipeBuilder } from "./RecipeBuilder";
import { SetupRegistrationSection } from "./SetupRegistrationSection";

interface Props {
  activeTab: ComboEditorTab;
  mode: "new" | "edit" | "copy";
  basic: BasicFieldsValue;
  steps: Step[];
  lockedLead: LockedLead | null;
  orderedMoves: Move[] | undefined;
  movesQ: { isLoading: boolean };
  setSteps: (next: Step[]) => void;
  onSave: () => void;
  canSaveNow: boolean;
  setupsToCreate: CreateSetupInput[];
  setSetupsToCreate: (value: CreateSetupInput[]) => void;
  linkedSetups: SetupSummary[];
  setLinkedSetups: (value: SetupSummary[]) => void;
  aliasLookup: Parameters<typeof SetupRegistrationSection>[0]["aliasLookup"];
}

/** レシピのタブのパネル(レシピの入力と、新規 ・コピーでのセットプレイの登録)。 */
export function ComboEditorRecipePanel({
  activeTab,
  mode,
  basic,
  steps,
  lockedLead,
  orderedMoves,
  movesQ,
  setSteps,
  onSave,
  canSaveNow,
  setupsToCreate,
  setSetupsToCreate,
  linkedSetups,
  setLinkedSetups,
  aliasLookup,
}: Props) {
  const { t } = useTranslation();
  return (
    <div
      role="tabpanel"
      id="combo-editor-panel-recipe"
      aria-label={t(COMBO_EDITOR_TAB_LABEL_KEYS.recipe)}
      data-testid="combo-editor-panel-recipe"
      className={cn("space-y-4", activeTab === "recipe" ? "" : "hidden")}
    >
      <RecipeBuilder
        characterId={basic.characterId}
        steps={steps}
        lockedCount={lockedLead?.steps.length ?? 0}
        moves={orderedMoves ?? []}
        movesLoading={movesQ.isLoading}
        onChange={setSteps}
        // 物理コントローラのショートカットから保存する入口(M21-04 §4.2 の 3)。
        // ★画面の保存ボタンと同じ関数・同じ活性条件を渡す。検証もエラー表示も遷移も
        //   onSave の内側が持っており、物理側では作り直さない。
        onSave={onSave}
        canSave={canSaveNow}
      />

      {(mode === "new" || mode === "copy") && (
        <SetupRegistrationSection
          value={setupsToCreate}
          onChange={setSetupsToCreate}
          characterId={basic.characterId}
          knockdownAdvantage={parseOptInt(basic.knockdownAdvantage)}
          linkedSetups={linkedSetups}
          onLinkedSetupsChange={setLinkedSetups}
          moves={orderedMoves ?? []}
          aliasLookup={aliasLookup}
        />
      )}
    </div>
  );
}
