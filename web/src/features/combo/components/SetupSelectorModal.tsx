import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSetupCandidatesByKnockdown } from "@/features/setup/hooks/useSetupCandidatesByKnockdown";
import type { SetupSummary } from "@/features/setup/types";

import RecipeText from "./RecipeText";

interface Props {
  open: boolean;
  characterId: number;
  // C-08: 紐付け候補は knockdown_advantage 一致のものに限定する。null(未入力)時は候補なし。
  knockdownAdvantage: number | null;
  excludeSetupIds: number[];
  onSelect: (setup: SetupSummary) => void;
  onOpenChange: (open: boolean) => void;
}

export function SetupSelectorModal({
  open,
  characterId,
  knockdownAdvantage,
  excludeSetupIds,
  onSelect,
  onOpenChange,
}: Props) {
  const { t } = useTranslation();
  const setupsQ = useSetupCandidatesByKnockdown(
    open ? characterId : null,
    open ? knockdownAdvantage : null,
  );

  const candidates = (setupsQ.data ?? []).filter(
    (s) => !excludeSetupIds.includes(s.id),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("comboEditor.setupSelector.title")}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("comboEditor.setupSelector.description")}
          </DialogDescription>
        </DialogHeader>

        {setupsQ.isLoading && (
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        )}

        {!setupsQ.isLoading && candidates.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {/* C-08: 候補は同一キャラ + 同一有利フレームで絞り込む。有利フレーム未入力時も 0 件になる。 */}
            {t("comboEditor.setupSelector.empty")}
          </p>
        )}

        {candidates.length > 0 && (
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
            {candidates.map((setup) => (
              <li key={setup.id}>
                <button
                  type="button"
                  className="w-full rounded border border-border px-4 py-2.5 text-left text-sm hover:border-info-border hover:bg-info-subtle"
                  onClick={() => onSelect(setup)}
                >
                  <span className="font-medium">
                    {setup.name ?? t("setup.candidate.fallbackName", { id: setup.id })}
                  </span>
                  {setup.description && (
                    <span className="block text-xs text-muted-foreground">
                      {setup.description}
                    </span>
                  )}
                  {/* ★M24-05 §4.2: RecipeText を通す。★本面は候補カード全体が
                      <button> であり、RecipeText は span で組まれているため
                      入れ子として不正にならない(RecipeText の設計理由そのもの)。 */}
                  <RecipeText
                    recipe={setup.defaultRecipe}
                    fullView={false}
                    className="font-mono text-xs text-muted-foreground"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
