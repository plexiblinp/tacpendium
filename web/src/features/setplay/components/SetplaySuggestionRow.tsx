import { useTranslation } from "react-i18next";

import type { Move } from "@/features/moves/types";

import { formatAdvantage, type MeatyAdvantage } from "../advantage";
import { useSetplaySuggestionAdopt } from "../hooks/useSetplaySuggestionAdopt";
import type { SafeJumpKind } from "../safeJump";
import type { SetplaySuggestion } from "../types";
import { SetplayAdoptPanel } from "./SetplayAdoptPanel";

interface RowProps {
  suggestion: SetplaySuggestion;
  comboId: number;
  characterId: number;
  displayName: (moveId: number, code: string) => string;
  // M54-02: 採用で付ける既定の名前に使う公式名(表記の設定で保存される名前を変えない)。
  officialName: (moveId: number, code: string) => string;
  // M54-02: 重ねたときの有利(重ねるモードで投げ以外。出さない行は null)。
  advantage: MeatyAdvantage | null;
  // M47-04: 安全飛びで出した行なら、その種類。それ以外は null。
  // ★M54-01: 安全飛びのモードで出した検索のときだけ非 null(行の mode では決めない)。
  safeJumpKind: SafeJumpKind | null;
  // M47-04: ジャンプから出す技の候補と前ジャンプの ID を引くためのキャラの技一覧。
  moves: readonly Move[];
  onAdopted: () => void;
  onReject: () => void;
}

/** 重ねたときの有利の文言(値の無い側は出さない)。meatyAdvantage は両方 null の行を null で返す。 */
function advantageLabel(a: MeatyAdvantage, t: (key: string, opts?: Record<string, unknown>) => string): string {
  // M54-04: ジャンプ攻撃は数字でなく「有利（ジャンプ攻撃）」(値は空のまま)。
  if (a.jumpAttack) return t("setplay.meatyAdvantageJumpAttack");
  if (a.block != null && a.hit != null) {
    return t("setplay.meatyAdvantage", { block: formatAdvantage(a.block), hit: formatAdvantage(a.hit) });
  }
  if (a.block != null) return t("setplay.meatyAdvantageBlock", { block: formatAdvantage(a.block) });
  if (a.hit != null) return t("setplay.meatyAdvantageHit", { hit: formatAdvantage(a.hit) });
  return "";
}

/** 提案の 1 行(レシピ ・重なる位置の表示 ・採用 ／ 不採用)。 */
export function SetplaySuggestionRow({
  suggestion,
  comboId,
  characterId,
  displayName,
  officialName,
  advantage,
  safeJumpKind,
  moves,
  onAdopted,
  onReject,
}: RowProps) {
  const { t } = useTranslation();
  const adopt = useSetplaySuggestionAdopt({
    suggestion,
    comboId,
    characterId,
    displayName: officialName,
    safeJumpKind,
    moves,
    onAdopted,
  });
  const { editing, isSafeJump, alreadyAdopted, startAdopt } = adopt;

  const recipe = suggestion.steps
    .map((st) => displayName(st.moveId, st.code))
    .join(" > ");

  return (
    <li
      className="rounded border border-border px-3 py-2 text-sm"
      data-testid="setplay-row"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          {/* data-i18n-data: 技名はデータ(英語の画面の見張りで除く)。 */}
          <span className="font-mono" data-i18n-data="move-name">
            {recipe}
          </span>
          {/* meaty は N(持続番号)、gap は G(最終 active が起き上がりの G フレーム前)を表示。S は非表示のまま。
              M47-04: 繋ぎだけは残り F、安全飛びは種類と残り F を表示する。 */}
          <span className="ml-2 text-xs text-info" data-testid="setplay-frame-label">
            {suggestion.mode === "filler"
              ? isSafeJump
                ? t("setplay.safeJumpRowLabel", {
                    kind: t(`setplay.safeJumpKind.${safeJumpKind}`),
                    remain: suggestion.remain,
                  })
                : t("setplay.remainAfterFiller", { remain: suggestion.remain })
              : suggestion.mode === "gap"
                ? t("setplay.gapBeforeWakeup", { g: suggestion.g })
                : t("setplay.hitOnActive", { n: suggestion.n })}
          </span>
          {/* M54-02: 重ねたときの有利(on_block ／ on_hit ＋ N − 1)。値の無い側は出さない。 */}
          {advantage != null && (
            <span className="ml-2 text-xs text-muted-foreground" data-testid="setplay-meaty-advantage">
              {advantageLabel(advantage, t)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {alreadyAdopted ? (
            <span
              className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              data-testid="setplay-adopted"
            >
              {t("setplay.adopted")}
            </span>
          ) : (
            !editing && (
              <button
                type="button"
                onClick={startAdopt}
                data-testid="setplay-adopt"
                className="rounded bg-info px-2 py-1 text-xs text-info-foreground hover:bg-info/90"
              >
                {t("setplay.adopt")}
              </button>
            )
          )}
          {!editing && (
            <button
              type="button"
              onClick={onReject}
              data-testid="setplay-reject"
              className="rounded border border-input px-2 py-1 text-xs text-muted-foreground hover:bg-muted/40"
            >
              {t("setplay.reject")}
            </button>
          )}
        </div>
      </div>

      {editing && !alreadyAdopted && <SetplayAdoptPanel adopt={adopt} displayName={displayName} />}
    </li>
  );
}
