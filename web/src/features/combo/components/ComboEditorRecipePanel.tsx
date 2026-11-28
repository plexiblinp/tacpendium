import { useTranslation } from "react-i18next";

import type { Move } from "@/features/moves/types";
import type { CreateSetupInput, SetupSummary } from "@/features/setup/types";
import { useScopedDomId } from "@/lib/dom-id-scope";
import { cn } from "@/lib/utils";

import type { BasicFieldsValue } from "../basicFieldsValue";
import { comboEditorPanelIdBase } from "../comboEditorConstants";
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
  /**
   * ★M56-05: コンボ一覧のその場の編集。タブが無いので tabpanel ではなく名前付きの group として描き、常に出す。
   */
  standalone?: boolean;
  /**
   * ★M56-06: コンボ一覧のその場の編集。技を足す盤をダイアログに出す(RecipeBuilder の boardPresentation="dialog")。
   * ★M56-03: 簡易登録(その場の新規)でも true。セットプレイの同時登録を出さない(起き攻めは出さない欄＝指示書 §4.4)。
   */
  compact?: boolean;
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
  standalone = false,
  compact = false,
}: Props) {
  const { t } = useTranslation();
  const panelId = useScopedDomId(comboEditorPanelIdBase("recipe"));
  return (
    <div
      role={standalone ? "group" : "tabpanel"}
      id={panelId}
      aria-label={t(COMBO_EDITOR_TAB_LABEL_KEYS.recipe)}
      data-testid="combo-editor-panel-recipe"
      className={cn("space-y-4", standalone || activeTab === "recipe" ? "" : "hidden")}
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
        boardPresentation={compact ? "dialog" : "panel"}
      />

      {/* ★M56-03: 簡易登録(compact の新規)ではセットプレイの登録を出さない(起き攻めは出さない欄＝指示書 §4.4)。 */}
      {(mode === "new" || mode === "copy") && !compact && (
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
