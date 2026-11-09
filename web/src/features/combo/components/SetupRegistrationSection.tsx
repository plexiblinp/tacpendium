import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { Move } from "@/features/moves/types";
import type {
  CreateSetupInput,
  SetupSummary,
} from "@/features/setup/types";

import type { AliasLookup } from "../moveLabel";
import RecipeText from "./RecipeText";
import { CollapsibleFieldset } from "./CollapsibleFieldset";
import { SetupInputRow } from "./SetupInputRow";
import { SetupSelectorModal } from "./SetupSelectorModal";

interface Props {
  value: CreateSetupInput[];
  onChange: (setups: CreateSetupInput[]) => void;
  characterId: number;
  // C-08: 紐付け候補を knockdown_advantage 一致に絞るため現フォームの値を受け取る(null=未入力)。
  knockdownAdvantage: number | null;
  linkedSetups: SetupSummary[];
  onLinkedSetupsChange: (setups: SetupSummary[]) => void;
  // M15-05 追補: 各セットプレイ行の技名 1 行プレビュー用(steps→技名解決)。省略時は空。
  moves?: Move[];
  /** M44-04 追補: 各行のレシピ行を既定のプリセットの表記で出す。省略時は技名(従来どおり)。 */
  aliasLookup?: AliasLookup;
}

export function SetupRegistrationSection({
  value,
  onChange,
  characterId,
  knockdownAdvantage,
  linkedSetups,
  onLinkedSetupsChange,
  moves = [],
  aliasLookup,
}: Props) {
  const { t } = useTranslation();
  const [selectorOpen, setSelectorOpen] = useState(false);

  const handleAdd = () => {
    onChange([
      ...value,
      { characterId, name: null, description: null, steps: [] },
    ]);
  };

  const handleChange = (index: number, updated: CreateSetupInput) => {
    onChange(value.map((v, i) => (i === index ? updated : v)));
  };

  const handleRemove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const handleSelectExisting = (setup: SetupSummary) => {
    onLinkedSetupsChange([...linkedSetups, setup]);
    setSelectorOpen(false);
  };

  const handleUnlink = (setupId: number) => {
    onLinkedSetupsChange(linkedSetups.filter((s) => s.id !== setupId));
  };

  const excludeSetupIds = linkedSetups.map((s) => s.id);

  return (
    <CollapsibleFieldset
      legend={t("comboEditor.setupSection.legend")}
      contentClassName="space-y-3"
      data-testid="combo-editor-setup-section"
    >
      {value.map((setup, i) => (
        <SetupInputRow
          key={i}
          value={setup}
          onChange={(v) => handleChange(i, v)}
          onRemove={() => handleRemove(i)}
          characterId={characterId}
          index={i}
          moves={moves}
          aliasLookup={aliasLookup}
        />
      ))}

      {linkedSetups.length > 0 && (
        <div className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">
            {t("comboEditor.setupSection.pendingLinked")}
          </span>
          {linkedSetups.map((setup) => (
            <div
              key={setup.id}
              className="flex items-center justify-between rounded border border-info-border bg-info-subtle px-3 py-2 text-sm"
            >
              <div>
                <span className="font-medium">
                  {setup.name ?? t("setup.candidate.fallbackName", { id: setup.id })}
                </span>
                {/* ★M24-05 §4.2: RecipeText を通す。★本箇所は followup の
                    「5 か所」に入っていなかった(実査で見つけた 6 か所目)。 */}
                <RecipeText
                  recipe={setup.defaultRecipe}
                  fullView={false}
                  className="ml-2 inline-block max-w-[22rem] align-bottom font-mono text-xs text-muted-foreground"
                />
              </div>
              <button
                type="button"
                onClick={() => handleUnlink(setup.id)}
                className="rounded px-2 py-0.5 text-xs text-destructive hover:bg-destructive-subtle"
              >
                {t("comboEditor.setupSection.unlink")}
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleAdd}
          className="rounded border border-input bg-card px-3 py-1.5 text-sm text-foreground hover:bg-muted/40"
        >
          {t("comboEditor.setupSection.add")}
        </button>
        <button
          type="button"
          onClick={() => setSelectorOpen(true)}
          className="rounded border border-input bg-card px-3 py-1.5 text-sm text-foreground hover:bg-muted/40"
        >
          {t("comboEditor.setupSection.linkExisting")}
        </button>
      </div>

      <SetupSelectorModal
        open={selectorOpen}
        characterId={characterId}
        knockdownAdvantage={knockdownAdvantage}
        excludeSetupIds={excludeSetupIds}
        onSelect={handleSelectExisting}
        onOpenChange={(open) => { if (!open) setSelectorOpen(false); }}
      />
    </CollapsibleFieldset>
  );
}
