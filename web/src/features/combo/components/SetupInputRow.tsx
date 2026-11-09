import { useTranslation } from "react-i18next";

import type { Move } from "@/features/moves/types";
import type {
  CreateSetupInput,
  SetupResultCondition,
  SetupStepInput,
} from "@/features/setup/types";
import { SetupRecipeEditor } from "@/features/setup/components/SetupRecipeEditor";
import { VerifiedConditionsField } from "@/features/setup/components/VerifiedConditionsField";

import type { AliasLookup } from "../moveLabel";
import { formatRecipeLine } from "../utils";
import { RECIPE_EMPTY_LABEL_KEY } from "../recipeDisplay";

interface Props {
  value: CreateSetupInput;
  onChange: (value: CreateSetupInput) => void;
  onRemove: () => void;
  characterId: number;
  index: number;
  // M15-05 追補: 技名 1 行プレビュー用(省略時は空)。
  moves?: Move[];
  /**
   * M44-04 追補: レシピ行を既定のプリセットの表記で出すための lookup(親の ComboEditor が引く)。
   * ★本行の中で引かない —— 本行の床(`SetupInputRow.test.tsx`)が fetch を全面監視し(保存経路を
   *   叩かない＝fetch 0 回)、しかも QueryClientProvider を持たないためである。
   */
  aliasLookup?: AliasLookup;
}

export function SetupInputRow({
  value,
  onChange,
  onRemove,
  characterId,
  index,
  moves = [],
  aliasLookup,
}: Props) {
  const { t } = useTranslation();
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    onChange({ ...value, name: v.length === 0 ? null : v });
  };

  const handleDescriptionChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    const v = e.target.value;
    onChange({ ...value, description: v.length === 0 ? null : v });
  };

  const handleStepsChange = (newSteps: SetupStepInput[]) => {
    onChange({ ...value, steps: newSteps });
  };

  // M19-07: 成立条件はステージングするだけで、ここでは保存しない。
  // コンボ作成 API の setups[].verifiedConditions に載り、コンボと同一 Tx で書かれる。
  const handleVerifiedConditionsChange = (next: SetupResultCondition[]) => {
    onChange({ ...value, verifiedConditions: next });
  };

  // M15-05 追補: セットプレイのレシピを技名 1 行で常時プレビュー(一目で分かる欄)。
  // ★M44-04 追補: レシピ行は既定のプリセットの表記だけで出す(コンボ側の上部レシピ行と同じ)。
  const recipeLine = formatRecipeLine(value.steps, moves, aliasLookup, t);

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">
          {t("comboEditor.setupRow.title", { n: index + 1 })}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="rounded px-2 py-1 text-xs text-destructive hover:bg-destructive-subtle"
        >
          {t("common.delete")}
        </button>
      </div>

      <p
        data-testid={`setup-input-recipe-summary-${index}`}
        className="truncate font-mono text-xs text-muted-foreground"
        title={recipeLine || undefined}
      >
        {recipeLine || (
          <span className="text-muted-foreground">{t(RECIPE_EMPTY_LABEL_KEY)}</span>
        )}
      </p>

      <div className="space-y-2">
        <label className="block">
          {/* C-03: セットプレイ名を必須化(VAL-S06)。SetupBasicInfoForm と表記を揃える。 */}
          <span className="text-xs text-muted-foreground">
            {t("comboEditor.setupRow.name")}{" "}
            <span className="font-normal text-destructive">{t("fieldRequirement.required")}</span>
          </span>
          <input
            type="text"
            value={value.name ?? ""}
            onChange={handleNameChange}
            placeholder={t("comboEditor.setupRow.namePlaceholder")}
            required
            aria-required="true"
            className="mt-0.5 w-full rounded border border-input px-3 py-1.5 text-sm"
          />
          {(value.name == null || value.name.trim() === "") && (
            <span className="mt-0.5 block text-xs text-destructive">
              {t("comboEditor.setupRow.nameRequired")}
            </span>
          )}
        </label>

        <label className="block">
          <span className="text-xs text-muted-foreground">{t("comboEditor.setupRow.description")}</span>
          <textarea
            value={value.description ?? ""}
            onChange={handleDescriptionChange}
            placeholder={t("comboEditor.setupRow.descriptionPlaceholder")}
            rows={2}
            className="mt-0.5 w-full rounded border border-input px-3 py-1.5 text-sm"
          />
        </label>
      </div>

      {/*
        ★onSave / canSave は意図的に渡していない(M21-04)。コンボへ同梱されるセットプレイ行に
        保存導線は存在せず、親コンボの保存に含まれるためである。⇒ 物理コントローラからの
        保存操作はこの面では「行えません」と読取表示に出る(指示書 §4.5-3)。
        ★ここへ親コンボの保存を繋がないこと。利用者はセットプレイ行を編集しているつもりで
        コンボ全体を保存してしまう。
      */}
      <SetupRecipeEditor
        characterId={characterId}
        steps={value.steps}
        onChange={handleStepsChange}
      />

      <VerifiedConditionsField
        value={value.verifiedConditions}
        onChange={handleVerifiedConditionsChange}
        testIdPrefix={`setup-input-confirmed-${index}`}
      />
    </div>
  );
}
