import type { Move } from "@/features/moves/types";

import type { AliasLookup } from "../moveLabel";
import { resolveMoveLabel } from "../moveLabel";

/**
 * ステップ一覧で技名の横に添える既定のプリセットの表記(M44-04 追補)。
 * 技でないステップ・表記の無い技では何も出さない。
 * ★コンボ側(`StepRow`)とセットプレイ側(`SetupRecipeEditor`)の 2 つの一覧が使う。
 */
export function StepPresetAlias({
  moveId,
  movesById,
  aliasLookup,
}: {
  moveId: number | null | undefined;
  movesById: ReadonlyMap<number, Move>;
  aliasLookup: AliasLookup;
}) {
  const m = moveId != null ? movesById.get(moveId) : undefined;
  if (!m) return null;
  const { alias } = resolveMoveLabel(m, aliasLookup);
  if (alias == null) return null;
  return (
    <span className="ml-2 text-xs text-muted-foreground" data-testid="recipe-step-preset-alias">
      {alias}
    </span>
  );
}
