import { useTranslation } from "react-i18next";

import type { SetplaySuggestionConditions } from "../hooks/useSetplaySuggestionConditions";
import type { SafeJumpKind, SafeJumpValues } from "../safeJump";
import { TARGET_TYPE_ORDER } from "../types";
import {
  SetplayFillerFields,
  SetplayGapRangeFields,
  SetplayNRangeFields,
  SetplaySortSwitch,
} from "./SetplayRangeFields";
import { SetplayTargetPicker } from "./SetplayTargetPicker";

interface Props {
  cond: SetplaySuggestionConditions;
  characterId: number;
  knockdownAdvantage: number;
  safeJumpValues: SafeJumpValues | null;
  showSlowWarning: boolean;
  onSearch: () => void;
  onSafeJump: (kind: SafeJumpKind) => void;
}

/** セットプレイ自動提案の条件パネル。押すまで検索しない。 */
export function SetplayConditionPanel({
  cond,
  characterId,
  knockdownAdvantage,
  safeJumpValues,
  showSlowWarning,
  onSearch,
  onSafeJump,
}: Props) {
  const { t } = useTranslation();
  const { isFiller, isGap, usingSpecificMove, setTargetMoveId, currentModeFieldsValid } = cond;
  return (
    // 条件パネル(#1: 提案を出すまで検索しない)
    <div className="mb-3 space-y-3 rounded border border-border bg-muted/40 p-3 text-sm">
      {/* 種別チェック(#2)。特定の技を選択中は無効化(明示指定が優先)。
          M47-04: 繋ぎだけは当てる技を持たないため、当てる技の条件(種別・特定の技)を出さない。 */}
      {!isFiller && <SetplayTargetTypeFields cond={cond} />}

      {/* 特定の技から探す(#4) */}
      {!isFiller && <SetplayTargetMoveToggle cond={cond} characterId={characterId} />}

      {/* モード切替(重ねる/あえて重ねない)。既定は重ねる(既存挙動)。 */}
      <SetplayModeSwitch cond={cond} />

      {isFiller ? (
        <SetplayFillerFields
          cond={cond}
          knockdownAdvantage={knockdownAdvantage}
          safeJumpValues={safeJumpValues}
          onSafeJump={onSafeJump}
        />
      ) : (
        // 重ねる持続の位置(meaty)/ 空振りの位置(gap)/ ソート(M47-02: 案 A の範囲表記)
        <div className="flex flex-wrap items-start gap-4">
          {isGap ? <SetplayGapRangeFields cond={cond} /> : <SetplayNRangeFields cond={cond} />}
          <SetplaySortSwitch cond={cond} />
        </div>
      )}

      {/* M47-05: 結果の行の絞り込み(3 つとも既定 OFF・AND)。接近 ・連打キャンセルは全モードで効く。
          ガード時 0F 以上は当てる技を重ねるモードでだけ効くため、そのときだけ出す(開発者の回答＝出さない)。 */}
      <SetplayResultFilters cond={cond} />

      <div className="flex items-center gap-6">
        <button
          type="button"
          onClick={onSearch}
          disabled={!currentModeFieldsValid}
          data-testid="setplay-generate"
          className="rounded bg-info px-4 py-1.5 text-sm font-medium text-info-foreground hover:bg-info/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t("setplay.generate")}
        </button>
        {/* 特定技選択中のみ表示。押すと種別欄が再活性化する(#3)。 */}
        {usingSpecificMove && (
          <button
            type="button"
            onClick={() => setTargetMoveId(null)}
            data-testid="setplay-clear-move"
            className="rounded border border-input px-3 py-1.5 text-sm text-foreground hover:bg-muted"
          >
            {t("setplay.clearSelectedMove")}
          </button>
        )}
      </div>
      {/* 押せなくはしない(警告だけ)。3 モード共通。 */}
      {showSlowWarning && (
        <p className="text-xs text-warning" data-testid="setplay-slow-warning">
          {t("setplay.slowWarning")}
        </p>
      )}
    </div>
  );
}

/** 当てる技の種別のチェックと、ダメージ 0 の技を含めるか。 */
function SetplayTargetTypeFields({ cond }: { cond: SetplaySuggestionConditions }) {
  const { t } = useTranslation();
  const { usingSpecificMove, selectedTypes, toggleType, includeZeroDamage, setIncludeZeroDamage } = cond;
  return (
    <fieldset
      disabled={usingSpecificMove}
      data-testid="setplay-type-fieldset"
      className={usingSpecificMove ? "opacity-50" : ""}
    >
      <legend className="mb-1 text-xs font-medium text-muted-foreground">
        {t("setplay.targetTypeLegend")}
      </legend>
      <div className="flex flex-wrap gap-3">
        {TARGET_TYPE_ORDER.map((type) => (
          <label key={type} className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={selectedTypes.has(type)}
              onChange={() => toggleType(type)}
              data-testid={`setplay-type-${type}`}
            />
            {t(`setplay.targetType.${type}`)}
          </label>
        ))}
      </div>
      <label className="mt-2 flex items-center gap-1">
        <input
          type="checkbox"
          checked={includeZeroDamage}
          onChange={(e) => setIncludeZeroDamage(e.target.checked)}
          data-testid="setplay-include-zero-damage"
        />
        {t("setplay.includeZeroDamage")}
      </label>
    </fieldset>
  );
}

/** 特定の技から探すための開閉と技の選択。 */
function SetplayTargetMoveToggle({
  cond,
  characterId,
}: {
  cond: SetplaySuggestionConditions;
  characterId: number;
}) {
  const { t } = useTranslation();
  const { showPicker, setShowPicker, targetMoveId, setTargetMoveId } = cond;
  return (
    <div>
      <button
        type="button"
        className="text-xs text-info hover:underline"
        onClick={() => setShowPicker((v) => !v)}
      >
        {t("setplay.pickTargetToggle")}
      </button>
      {showPicker && (
        <div className="mt-1">
          <SetplayTargetPicker
            characterId={characterId}
            value={targetMoveId}
            onChange={setTargetMoveId}
          />
        </div>
      )}
    </div>
  );
}

/** 3 つのモード(重ねる ／ 汚連携 ／ 有利調整)の切り替え。 */
function SetplayModeSwitch({ cond }: { cond: SetplaySuggestionConditions }) {
  const { t } = useTranslation();
  const { mode, setMode } = cond;
  return (
    <div className="flex items-center gap-1" data-testid="setplay-mode">
      <span className="text-muted-foreground">{t("setplay.modeLabel")}</span>
      <button
        type="button"
        onClick={() => setMode("meaty")}
        aria-pressed={mode === "meaty"}
        data-testid="setplay-mode-meaty"
        className={`rounded px-2 py-1 ${mode === "meaty" ? "bg-info text-info-foreground" : "border border-input text-foreground"}`}
      >
        {t("setplay.modeMeaty")}
      </button>
      <button
        type="button"
        onClick={() => setMode("gap")}
        aria-pressed={mode === "gap"}
        data-testid="setplay-mode-gap"
        className={`rounded px-2 py-1 ${mode === "gap" ? "bg-info text-info-foreground" : "border border-input text-foreground"}`}
      >
        {t("setplay.modeGap")}
      </button>
      <button
        type="button"
        onClick={() => setMode("filler")}
        aria-pressed={mode === "filler"}
        data-testid="setplay-mode-filler"
        className={`rounded px-2 py-1 ${mode === "filler" ? "bg-info text-info-foreground" : "border border-input text-foreground"}`}
      >
        {t("setplay.modeFiller")}
      </button>
    </div>
  );
}

/** 結果の行の絞り込み(接近 ・ガード時 0F 以上 ・連打キャンセル)。 */
function SetplayResultFilters({ cond }: { cond: SetplaySuggestionConditions }) {
  const { t } = useTranslation();
  const {
    mode,
    approachOnly,
    setApproachOnly,
    blockSafeOnly,
    setBlockSafeOnly,
    chainCancelOnly,
    setChainCancelOnly,
  } = cond;
  return (
    <fieldset data-testid="setplay-filter-fieldset">
      <legend className="mb-1 text-xs font-medium text-muted-foreground">
        {t("setplay.filterLegend")}
      </legend>
      <div className="flex flex-wrap gap-3">
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={approachOnly}
            onChange={(e) => setApproachOnly(e.target.checked)}
            data-testid="setplay-filter-approach"
          />
          {t("setplay.filterApproach")}
        </label>
        {mode === "meaty" && (
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={blockSafeOnly}
              onChange={(e) => setBlockSafeOnly(e.target.checked)}
              data-testid="setplay-filter-block-safe"
            />
            {t("setplay.filterBlockSafe")}
          </label>
        )}
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={chainCancelOnly}
            onChange={(e) => setChainCancelOnly(e.target.checked)}
            data-testid="setplay-filter-chain-cancel"
          />
          {t("setplay.filterChainCancel")}
        </label>
      </div>
    </fieldset>
  );
}
