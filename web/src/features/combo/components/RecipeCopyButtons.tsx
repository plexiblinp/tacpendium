import { useTranslation } from "react-i18next";

import { useCharacterName } from "@/features/character/hooks/useCharacters";
import type { SetupSummary } from "@/features/setup/types";

import {
  buildComboCopyText,
  buildSetupCopyText,
  type RecipeCopyCombo,
} from "../recipeCopyText";
import type { ComboSummary } from "../types";
import RecipeCopyMenu, { type RecipeCopyVariant } from "./RecipeCopyMenu";

/**
 * コンボのレシピのコピーの口(M68-01)。
 * ★文字は画面に出ているのと同じ表記を渡す(一覧＝defaultRecipe ／ 詳細＝選んでいるプリセットの text)。
 */
export function ComboRecipeCopy({
  combo,
  recipe,
  variant,
}: {
  combo: Pick<ComboSummary, "id" | "characterId"> & RecipeCopyCombo;
  recipe: string | null | undefined;
  variant: RecipeCopyVariant;
}) {
  const { t } = useTranslation();
  const characterName = useCharacterName(combo.characterId);
  return (
    <RecipeCopyMenu
      variant={variant}
      target={t("recipeCopy.comboAria", { id: combo.id })}
      getText={(options) => buildComboCopyText({ combo, recipe, characterName, options, t })}
    />
  );
}

/**
 * セットプレイのレシピのコピーの口(M68-01 §9.4-4＝親のコンボから引く)。
 * ★表記は画面と同じ defaultRecipe(詳細でプリセットを切り替えても、セットプレイの欄は既定のプリセットのまま)。
 */
export function SetupRecipeCopy({
  setup,
  displayName,
  parentCombo,
  variant,
}: {
  setup: Pick<SetupSummary, "description" | "defaultRecipe">;
  /** 面に見えているセットプレイの名前(読み上げ名に入れる。名前の代わりの文字は面ごとに違うため呼び手が渡す)。 */
  displayName: string;
  parentCombo: (Pick<ComboSummary, "characterId"> & RecipeCopyCombo) | null | undefined;
  variant: RecipeCopyVariant;
}) {
  const { t } = useTranslation();
  const characterName = useCharacterName(parentCombo?.characterId);
  return (
    <RecipeCopyMenu
      variant={variant}
      testId="setup-recipe-copy"
      target={t("recipeCopy.setupAria", { name: displayName })}
      getText={(options) =>
        buildSetupCopyText({ setup, parentCombo, characterName, options, t })
      }
    />
  );
}
