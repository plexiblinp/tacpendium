import { ValidationDisplay } from "@/features/combo/components/ValidationDisplay";
import type { ValidationResult } from "@/features/combo/types";

import type { SetupResultCondition, SetupStepInput } from "../types";
import { SetupBasicInfoForm } from "./SetupBasicInfoForm";
import { SetupRecipeEditor } from "./SetupRecipeEditor";
import { VerifiedConditionsField } from "./VerifiedConditionsField";

interface Props {
  mode: "create" | "edit";
  characterId: number | null;
  name: string | null;
  description: string | null;
  steps: SetupStepInput[];
  verifiedConditions: SetupResultCondition[];
  validationError: ValidationResult | null;
  saveDisabled: boolean;
  onFormChange: (changes: Partial<{ name: string | null; description: string | null }>) => void;
  onStepsChange: (steps: SetupStepInput[]) => void;
  onVerifiedConditionsChange: (value: SetupResultCondition[]) => void;
  onSave: () => void;
}

/**
 * セットプレイの登録 ・編集画面の入力欄の並び(基本情報 ・レシピ ・確認できた条件)と、
 * 保存ボタンの直上に出す入力の誤り。キャラが決まるまで基本情報とレシピは出さない。
 */
export function SetupEditorFields({
  mode,
  characterId,
  name,
  description,
  steps,
  verifiedConditions,
  validationError,
  saveDisabled,
  onFormChange,
  onStepsChange,
  onVerifiedConditionsChange,
  onSave,
}: Props) {
  return (
    <>
      {characterId != null && (
        <SetupBasicInfoForm
          characterId={characterId}
          name={name}
          description={description}
          onChange={onFormChange}
        />
      )}

      {characterId != null && (
        <SetupRecipeEditor
          characterId={characterId}
          steps={steps}
          onChange={onStepsChange}
          // 物理コントローラのショートカットから保存する入口(M21-04 §4.2 の 3)。
          // ★画面の保存ボタンと同じ関数・同じ活性条件を渡す。
          onSave={onSave}
          canSave={!saveDisabled}
          // ★M58-02: 幅 1024 以上で 左＝盤 ／ 右＝ステップの一覧 の 2 段(コンボの登録 ・編集と同じ部品)。
          layout="split"
        />
      )}

      {/* M19-07 追補: 新規登録時のみ「確認できた条件」を入力できる。
          この面は URL に comboId があり親コンボが確定しているため、v3 原則
          (DES-005 §5.6)を満たす。★編集モード(/setups/:id)には出さない ——
          親が複数あり得るため「実装しない」= 開発者判断 2026-07-28。 */}
      {mode === "create" && (
        <VerifiedConditionsField
          value={verifiedConditions}
          onChange={onVerifiedConditionsChange}
          testIdPrefix="setup-editor-confirmed"
          variant="section"
        />
      )}

      {/* C-04: バリデーション警告は保存ボタンの直上に表示し、スクロールして保存
          しようとした位置でエラーを確認できるようにする(コンボ編集と統一)。 */}
      <ValidationDisplay result={validationError} />
    </>
  );
}
