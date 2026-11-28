import { useTranslation } from "react-i18next";

import type { Move } from "@/features/moves/types";

import { meatyAdvantage } from "../advantage";
import type { SafeJumpKind } from "../safeJump";
import { suggestionKey } from "../suggestionInput";
import { TRUNCATED_REASON_SEARCH_LIMIT, type SetplaySuggestion } from "../types";
import { SetplaySuggestionRow } from "./SetplaySuggestionRow";

interface Props {
  hasApplied: boolean;
  canceled: boolean;
  isLoading: boolean;
  isError: boolean;
  isPlaceholderData: boolean;
  isNegativeKnockdown: boolean;
  isRemainNotBelowKnockdown: boolean;
  appliedFiltered: boolean;
  truncated: boolean | undefined;
  truncatedReason: string | undefined;
  totalFound: number;
  canShowMore: boolean;
  visibleItems: SetplaySuggestion[];
  appliedSafeJump: SafeJumpKind | null;
  comboId: number;
  characterId: number;
  displayName: (moveId: number, code: string) => string;
  officialName: (moveId: number, code: string) => string;
  moveById: (moveId: number) => Move | undefined;
  moves: readonly Move[];
  onAdopted: () => void;
  onReject: (key: string) => void;
  onCancel: () => void;
  onShowMore: () => void;
}

/** 提案の結果の欄(検索の状態の表示 ・件数 ・行の列 ・さらに表示 ・打ち切りの注記)。 */
export function SetplaySuggestionResults(props: Props) {
  const { t } = useTranslation();
  const { hasApplied, visibleItems, truncated, truncatedReason } = props;
  return (
    <>
      <SetplaySuggestionStatus {...props} />

      {hasApplied && visibleItems.length > 0 && <SetplaySuggestionList {...props} />}

      {/* 安全上限到達(数え切れていない)ときのみ。limit で切っただけの状態とは区別する。
          上限はエンジンの件数・繋ぎの単位の個数と長さ(M47-03)・探索の節の数(M54-03)。
          探索の節の数の上限に当たったときだけ、その理由の文言を出す(M54-03)。 */}
      {hasApplied && truncated && (
        <p className="mt-2 text-xs text-warning" data-testid="setplay-truncated">
          {truncatedReason === TRUNCATED_REASON_SEARCH_LIMIT
            ? t("setplay.truncatedSearchLimit")
            : t("setplay.truncated")}
        </p>
      )}
    </>
  );
}

/** 検索の前 ・中断の後 ・計算中 ・誤り ・負の有利 ・0 件の表示。 */
function SetplaySuggestionStatus({
  hasApplied,
  canceled,
  isLoading,
  isError,
  isNegativeKnockdown,
  isRemainNotBelowKnockdown,
  appliedFiltered,
  visibleItems,
  onCancel,
}: Props) {
  const { t } = useTranslation();
  return (
    <>
      {!hasApplied && !canceled && (
        <p className="text-sm text-muted-foreground">{t("setplay.notSearched")}</p>
      )}
      {!hasApplied && canceled && (
        <p className="text-sm text-muted-foreground" data-testid="setplay-canceled">
          {t("setplay.canceled")}
        </p>
      )}

      {hasApplied && isLoading && (
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground" data-testid="setplay-loading">
            {t("setplay.loading")}
          </p>
          <button
            type="button"
            onClick={onCancel}
            data-testid="setplay-cancel"
            className="rounded border border-input px-3 py-1 text-xs text-foreground hover:bg-muted"
          >
            {t("setplay.cancel")}
          </button>
        </div>
      )}
      {hasApplied && isError && (
        <p className="text-sm text-destructive">{t("setplay.error")}</p>
      )}
      {/* 負 KA(有利フレームがマイナス)は専用文言(KA NULL の noKnockdown とは区別)。 */}
      {hasApplied && !isLoading && !isError && isNegativeKnockdown && (
        <p className="text-sm text-muted-foreground" data-testid="setplay-negative-knockdown">
          {t("setplay.negativeKnockdown")}
        </p>
      )}
      {hasApplied &&
        !isLoading &&
        !isError &&
        !isNegativeKnockdown &&
        visibleItems.length === 0 && (
          <p className="text-sm text-muted-foreground" data-testid="setplay-empty">
            {isRemainNotBelowKnockdown
              ? t("setplay.fillerRemainNotBelowKnockdown")
              : appliedFiltered
                ? t("setplay.filteredEmpty")
                : t("setplay.empty")}
          </p>
        )}
    </>
  );
}

/** 件数 ・行の列 ・さらに表示(取得中は読み込み中と中断)。 */
function SetplaySuggestionList({
  totalFound,
  visibleItems,
  appliedSafeJump,
  comboId,
  characterId,
  displayName,
  officialName,
  moveById,
  moves,
  onAdopted,
  onReject,
  isPlaceholderData,
  canShowMore,
  onCancel,
  onShowMore,
}: Props) {
  const { t } = useTranslation();
  return (
    <>
      {/* 件数表示(§4.3.4)。totalFound = ランキング対象の総解数。 */}
      <p className="mb-2 text-xs text-muted-foreground" data-testid="setplay-count">
        {t("setplay.countLabel", { total: totalFound, shown: visibleItems.length })}
      </p>
      <ul className="space-y-2">
        {visibleItems.map((s) => {
          // M54-01: 安全飛びかどうかは適用中の検索のモード(appliedSafeJump)で決める。行の mode は見ない。
          const key = suggestionKey(s, appliedSafeJump);
          return (
            <SetplaySuggestionRow
              key={key}
              suggestion={s}
              comboId={comboId}
              characterId={characterId}
              displayName={displayName}
              officialName={officialName}
              advantage={meatyAdvantage(s, moveById)}
              safeJumpKind={appliedSafeJump}
              moves={moves}
              onAdopted={onAdopted}
              onReject={() => onReject(key)}
            />
          );
        })}
      </ul>
      {/* D-1052: 「さらに表示」の取得中は、表示済みの行を残したまま(スクロールを動かさない)、
          ボタンの位置に「読み込み中」と「中断」を出す。中断の働きは他の入口と同じ(M47-03)。 */}
      {isPlaceholderData && (
        <div className="mt-2 flex items-center gap-3">
          <p className="text-sm text-muted-foreground" data-testid="setplay-loading-more">
            {t("setplay.loading")}
          </p>
          <button
            type="button"
            onClick={onCancel}
            data-testid="setplay-cancel"
            className="rounded border border-input px-3 py-1 text-xs text-foreground hover:bg-muted"
          >
            {t("setplay.cancel")}
          </button>
        </div>
      )}
      {/* さらに表示(全件表示済み・上限到達時は出さない)。 */}
      {canShowMore && !isPlaceholderData && (
        <button
          type="button"
          onClick={onShowMore}
          data-testid="setplay-show-more"
          className="mt-2 rounded border border-input px-3 py-1 text-xs text-foreground hover:bg-muted/40"
        >
          {t("setplay.showMore")}
        </button>
      )}
    </>
  );
}
