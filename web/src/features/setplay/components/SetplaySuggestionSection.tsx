import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";

import { useCharacters } from "@/features/character/hooks/useCharacters";
import { useMoveAliasLookup } from "@/features/combo/hooks/useMoveAliasLookup";
import { NO_ALIAS, recipeWord, resolveMoveLabel } from "@/features/combo/moveLabel";
import { useMovesByCharacter } from "@/features/moves/api";
import type { Move } from "@/features/moves/types";
import { queryKeys } from "@/lib/query-keys";

import { useSetplaySuggestionConditions } from "../hooks/useSetplaySuggestionConditions";
import { useSetplaySuggestionSearch } from "../hooks/useSetplaySuggestionSearch";
import { useSetplaySuggestions } from "../hooks/useSetplaySuggestions";
import { parseSafeJump } from "../safeJump";
import { suggestionKey } from "../suggestionInput";
import {
  REASON_KNOCKDOWN_NEGATIVE,
  REASON_REMAIN_NOT_BELOW_KNOCKDOWN,
  SETPLAY_MAX_LIMIT,
  SETPLAY_SLOW_KA_THRESHOLD,
} from "../types";
import { SetplayConditionPanel } from "./SetplayConditionPanel";
import { SetplayLimitationNotice } from "./SetplayLimitationNotice";
import { SetplaySuggestionResults } from "./SetplaySuggestionResults";

interface Props {
  comboId: number;
  characterId: number;
  // KA(未入力=null)。null のときは提案セクションを出さず理由のみ表示する(§4.6.1)。
  knockdownAdvantage: number | null;
  onAdopted?: () => void;
}

export function SetplaySuggestionSection({
  comboId,
  characterId,
  knockdownAdvantage,
  onAdopted,
}: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const charactersQ = useCharacters();
  // M47-04(C): 安全飛びの値は characters.custom_states の safe_jump キー。
  const safeJumpValues = useMemo(
    () => parseSafeJump(charactersQ.data?.find((c) => c.id === characterId)?.customStates),
    [charactersQ.data, characterId],
  );
  const cond = useSetplaySuggestionConditions(safeJumpValues);
  const search = useSetplaySuggestionSearch({ comboId, cond });
  const { applied, appliedSafeJump, dismissed, canceled } = search;

  const hasKnockdown = knockdownAdvantage != null;
  const suggestionsQ = useSetplaySuggestions(comboId, hasKnockdown ? applied : null);
  const movesQ = useMovesByCharacter(characterId);
  // M54-02: 技名は既定のプリセットの表記で出す(開発者の決定＝指示書 §9.4-1 (a)。確定反撃サーチ ・
  // レシピエディタと同じ解決＝DES-004 §5.3)。既定が公式名(official_ja_move)なら今までどおり nameJa ?? code。
  // ★行 ・ピッカー ・採用のパネルは同じ関数で解決する(表記を食い違わせない)。
  const aliasLookup = useMoveAliasLookup(characterId) ?? NO_ALIAS;

  const moveById = useMemo(() => {
    const map = new Map<number, Move>();
    for (const m of movesQ.data ?? []) map.set(m.id, m);
    return map;
  }, [movesQ.data]);

  const moveName = (m: Move) => recipeWord(resolveMoveLabel(m, aliasLookup));
  const displayName = (moveId: number, code: string) => {
    const m = moveById.get(moveId);
    return m ? moveName(m) : code;
  };
  // M54-02: 採用で付ける既定のセットプレイ名は公式名のまま(保存される名前を表記の設定で変えない)。
  // 推測: 名前は保存されるデータであり、表記は見せ方の設定であるため分けた。
  const officialName = (moveId: number, code: string) => {
    const m = moveById.get(moveId);
    return m ? (m.nameJa ?? m.code) : code;
  };

  if (!hasKnockdown) {
    return (
      <section
        className="rounded-lg border border-border bg-card p-4"
        data-testid="setplay-section"
      >
        <h2 className="mb-2 text-lg font-semibold">{t("setplay.heading")}</h2>
        <p className="text-sm text-muted-foreground" data-testid="setplay-no-knockdown">
          {t("setplay.noKnockdown")}
        </p>
      </section>
    );
  }

  // 採用できたら提案を引き直し(採用済みの印)、呼び手へ知らせる。
  const handleAdopted = () => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.setplaySuggestions.all(),
    });
    onAdopted?.();
  };

  // M47-03(A3 ・§9.4-2 で開発者が選んだ形): 有利フレームが大きいと計算に時間がかかる。押す前に伝える。
  const showSlowWarning = knockdownAdvantage != null && knockdownAdvantage >= SETPLAY_SLOW_KA_THRESHOLD;

  const data = suggestionsQ.data;
  const items = data?.items ?? [];
  // M54-01: 安全飛びかどうかは適用中の検索のモード(appliedSafeJump)で決める。行の mode は見ない。
  const visibleItems = items.filter((s) => !dismissed.has(suggestionKey(s, appliedSafeJump)));
  // M47-05: 適用中の検索で絞り込みのどれかが ON か(0 件のとき「絞り込みを外すと…」を出す)。
  const appliedFiltered =
    applied != null &&
    (applied.approachOnly === true || applied.blockSafeOnly === true || applied.chainCancelOnly === true);
  const isNegativeKnockdown = data?.reason === REASON_KNOCKDOWN_NEGATIVE;
  const isRemainNotBelowKnockdown = data?.reason === REASON_REMAIN_NOT_BELOW_KNOCKDOWN;
  const totalFound = data?.totalFound ?? 0;
  // 全件表示済みでなく、上限にも達していないときだけ「さらに表示」を出す。
  const canShowMore =
    applied != null && items.length < totalFound && applied.limit < SETPLAY_MAX_LIMIT;
  // M54-02: 計算中(「提案を出す」・「さらに表示」の取得中)。この間は「提案を出す」と「条件をリセット」を押せない。
  const running =
    applied != null && (suggestionsQ.isLoading === true || suggestionsQ.isPlaceholderData === true);
  // M54-02: 条件をリセット(モードは保つ＝§9.4-2 (a))。結果の欄は検索の前へ戻す(SP の形)。
  const handleReset = () => {
    cond.reset();
    search.clearResults();
  };

  return (
    <section
      className="rounded-lg border border-border bg-card p-4"
      data-testid="setplay-section"
    >
      <h2 className="mb-2 text-lg font-semibold">{t("setplay.heading")}</h2>
      <p className="mb-2 text-xs text-muted-foreground">{t("setplay.description")}</p>

      <SetplayLimitationNotice />

      <SetplayConditionPanel
        cond={cond}
        characterId={characterId}
        knockdownAdvantage={knockdownAdvantage}
        safeJumpValues={safeJumpValues}
        showSlowWarning={showSlowWarning}
        running={running}
        moveName={moveName}
        onSearch={search.runSearch}
        onReset={handleReset}
      />

      <SetplaySuggestionResults
        hasApplied={applied != null}
        canceled={canceled}
        isLoading={suggestionsQ.isLoading}
        isError={suggestionsQ.isError}
        isPlaceholderData={suggestionsQ.isPlaceholderData}
        isNegativeKnockdown={isNegativeKnockdown}
        isRemainNotBelowKnockdown={isRemainNotBelowKnockdown}
        appliedFiltered={appliedFiltered}
        truncated={data?.truncated}
        truncatedReason={data?.truncatedReason}
        totalFound={totalFound}
        canShowMore={canShowMore}
        visibleItems={visibleItems}
        appliedSafeJump={appliedSafeJump}
        comboId={comboId}
        characterId={characterId}
        displayName={displayName}
        officialName={officialName}
        moveById={(id) => moveById.get(id)}
        moves={movesQ.data ?? []}
        onAdopted={handleAdopted}
        onReject={search.dismiss}
        onCancel={search.cancelSearch}
        onShowMore={search.showMore}
      />
    </section>
  );
}
