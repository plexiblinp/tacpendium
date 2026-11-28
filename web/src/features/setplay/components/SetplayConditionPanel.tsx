import { useTranslation } from "react-i18next";

import { ChoiceModeButtons, type ChoiceModeOption } from "@/components/ChoiceModeButtons";
import type { Move } from "@/features/moves/types";

import {
  TARGET_MODE_MOVE,
  TARGET_MODE_TYPES,
  type SetplaySubmitBlockReason,
  type SetplaySuggestionConditions,
  type SetplayTargetMode,
} from "../hooks/useSetplaySuggestionConditions";
import type { SafeJumpValues } from "../safeJump";
import { SETPLAY_UI_MODE_SAFE_JUMP, TARGET_TYPE_ORDER, type SetplayUiMode } from "../types";
import {
  SetplayFillerFields,
  SetplayGapRangeFields,
  SetplayNRangeFields,
  SetplaySafeJumpFields,
  SetplaySortSwitch,
} from "./SetplayRangeFields";
import { SetplayTargetPicker } from "./SetplayTargetPicker";

interface Props {
  cond: SetplaySuggestionConditions;
  characterId: number;
  knockdownAdvantage: number;
  safeJumpValues: SafeJumpValues | null;
  showSlowWarning: boolean;
  // M54-02: 計算中(「提案を出す」「条件をリセット」を押せない＝SP の形)。
  running: boolean;
  // M54-02: ピッカーの技名(行 ・採用のパネルと同じ表記の解決＝既定のプリセット)。
  moveName: (move: Move) => string;
  onSearch: () => void;
  onReset: () => void;
}

// M54-02: 押せない理由の文言。欄ごとの誤りの中身は誤りのまとめに出す。
const BLOCK_REASON_KEYS: Record<SetplaySubmitBlockReason, string> = {
  running: "setplay.blocked.running",
  targetMoveRequired: "setplay.targetMoveRequired",
  targetTypesRequired: "setplay.targetTypesRequired",
  fieldErrors: "setplay.blocked.fieldErrors",
  safeJumpUnavailable: "setplay.safeJumpUnavailable",
};

/**
 * セットプレイ自動提案の条件パネル。押すまで検索しない。
 *
 * M54-02: 区画の並びを tacpendium-setplay の形にした ＝ モード → 重ねる技(選び方 → 種類か技)→
 * 範囲 ＋ 並び順 → 絞り込み → 誤りのまとめ → ［提案を出す］［条件をリセット］＋押せない理由 → 時間の警告。
 */
export function SetplayConditionPanel({
  cond,
  characterId,
  knockdownAdvantage,
  safeJumpValues,
  showSlowWarning,
  running,
  moveName,
  onSearch,
  onReset,
}: Props) {
  const { t } = useTranslation();
  const { isFiller, isSafeJump, isGap, hasTarget, formErrors, submitBlockReasons } = cond;
  const blockReasons = submitBlockReasons(running);
  return (
    // 条件パネル(#1: 提案を出すまで検索しない)
    <div className="mb-3 space-y-3 rounded border border-border bg-muted/40 p-3 text-sm">
      {/* モード切替(重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び)。既定は重ねる(既存挙動)。
          M54-02: パネルの先頭へ(SP の並び。キャラ ・KA の欄は本体には無い)。 */}
      <SetplayModeSwitch cond={cond} />

      {/* 重ねる技(選び方 → 種類か技)。M47-04 ・M54-01: 有利調整と安全飛びは当てる技を持たない。 */}
      {hasTarget && <SetplayTargetFields cond={cond} characterId={characterId} moveName={moveName} />}

      {isSafeJump ? (
        <SetplaySafeJumpFields cond={cond} safeJumpValues={safeJumpValues} />
      ) : isFiller ? (
        <SetplayFillerFields cond={cond} knockdownAdvantage={knockdownAdvantage} />
      ) : (
        // 重ねる持続の位置(meaty)/ 空振りの位置(gap)/ ソート(M47-02: 案 A の範囲表記)
        <div className="flex flex-wrap items-start gap-4">
          {isGap ? <SetplayGapRangeFields cond={cond} /> : <SetplayNRangeFields cond={cond} />}
          <SetplaySortSwitch cond={cond} />
        </div>
      )}

      {/* M47-05: 結果の行の絞り込み(3 つとも既定 OFF・AND)。接近 ・連打キャンセルの欄は全モードで出す。
          ★M54-01: 安全飛びのモードでは接近の絞り込みを送らない(前ジャンプ自体が接近＝M47-05 追補②。
          ✓ は残し、安全飛びの欄に説明を出す)。連打キャンセルは全モードで効く。
          ガード時 0F 以上は当てる技を重ねるモードでだけ効くため、そのときだけ出す(開発者の回答＝出さない)。 */}
      <SetplayResultFilters cond={cond} />

      {/* M54-02: 誤りのまとめ(欄の直下の表示も残す＝開発者の決定 §9.4-3 (b))。各行から欄へ移れる。 */}
      {formErrors.length > 0 && (
        <div data-testid="setplay-form-errors">
          <p className="text-xs font-medium text-warning">{t("setplay.formErrorsLabel")}</p>
          <ul className="list-disc pl-5 text-xs text-warning">
            {formErrors.map((e) => (
              <li key={e.code}>
                <button
                  type="button"
                  onClick={() => document.getElementById(e.fieldId)?.focus()}
                  data-testid={`setplay-form-error-${e.code}`}
                  className="text-left underline hover:no-underline"
                >
                  {t(e.messageKey)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onSearch}
          disabled={blockReasons.length > 0}
          data-testid="setplay-generate"
          className="rounded bg-info px-4 py-1.5 text-sm font-medium text-info-foreground hover:bg-info/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t("setplay.generate")}
        </button>
        {/* M54-02: 条件のリセット。モードは保つ(§9.4-2 (a))。計算中は押せない。 */}
        <button
          type="button"
          onClick={onReset}
          disabled={running}
          data-testid="setplay-reset"
          className="rounded border border-input px-3 py-1.5 text-sm text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t("setplay.reset")}
        </button>
      </div>
      {/* M54-02: 押せない理由(計算中 ／ 技が未選択 ／ 種類 0 個 ／ 欄の誤り ／ 安全飛びの値が無い)。 */}
      {blockReasons.length > 0 && (
        <ul className="text-xs text-muted-foreground" data-testid="setplay-blocked-reasons">
          {blockReasons.map((r) => (
            <li key={r} data-testid={`setplay-blocked-reason-${r}`}>
              {t(BLOCK_REASON_KEYS[r])}
            </li>
          ))}
        </ul>
      )}
      {/* 押せなくはしない(警告だけ)。4 モード共通。 */}
      {showSlowWarning && (
        <p className="text-xs text-warning" data-testid="setplay-slow-warning">
          {t("setplay.slowWarning")}
        </p>
      )}
    </div>
  );
}

// M54-02: 選び方の 2 つ(SP の「種類で選ぶ ／ 1 つの技を指定」)。
// ★M55-04: ボタン列は共有の部品 ChoiceModeButtons へ出した(確定反撃サーチの選び場と同じ見た目)。
const TARGET_MODE_BUTTONS: readonly ChoiceModeOption<SetplayTargetMode>[] = [
  { mode: TARGET_MODE_TYPES, labelKey: "setplay.targetModeTypes", testId: "setplay-target-mode-types" },
  { mode: TARGET_MODE_MOVE, labelKey: "setplay.targetModeMove", testId: "setplay-target-mode-move" },
];

/**
 * 重ねる技の区画(M54-02)。先頭に選び方の切り替えを置き、選んだ側の欄だけを出す。
 * 種類 ＝ 種別のチェックとダメージ 0 を含める ／ 1 つの技 ＝ ピッカー。
 */
function SetplayTargetFields({
  cond,
  characterId,
  moveName,
}: {
  cond: SetplaySuggestionConditions;
  characterId: number;
  moveName: (move: Move) => string;
}) {
  const { t } = useTranslation();
  const { targetMode, setTargetMode, targetMoveId, setTargetMoveId } = cond;
  return (
    <fieldset data-testid="setplay-target-fieldset">
      <legend className="mb-1 text-xs font-medium text-muted-foreground">
        {t("setplay.targetTypeLegend")}
      </legend>
      <ChoiceModeButtons
        labelKey="setplay.targetModeLabel"
        options={TARGET_MODE_BUTTONS}
        value={targetMode}
        onChange={setTargetMode}
        testId="setplay-target-mode"
      />
      {targetMode === TARGET_MODE_MOVE ? (
        <div>
          <SetplayTargetPicker
            characterId={characterId}
            value={targetMoveId}
            onChange={setTargetMoveId}
            moveName={moveName}
          />
          {targetMoveId == null && (
            <p className="mt-1 text-xs text-warning" data-testid="setplay-target-move-required">
              {t("setplay.targetMoveRequired")}
            </p>
          )}
        </div>
      ) : (
        <SetplayTargetTypeFields cond={cond} />
      )}
    </fieldset>
  );
}

/** 当てる技の種別のチェックと、ダメージ 0 の技を含めるか(「種類で選ぶ」のとき)。 */
function SetplayTargetTypeFields({ cond }: { cond: SetplaySuggestionConditions }) {
  const { t } = useTranslation();
  const { selectedTypes, toggleType, includeZeroDamage, setIncludeZeroDamage, targetTypesRequired, fieldIds } =
    cond;
  return (
    <div data-testid="setplay-type-fieldset">
      <div className="flex flex-wrap gap-3">
        {TARGET_TYPE_ORDER.map((type, i) => (
          <label key={type} className="flex items-center gap-1">
            <input
              type="checkbox"
              id={i === 0 ? fieldIds.targetTypes : undefined}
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
      {targetTypesRequired && (
        <p className="mt-1 text-xs text-warning" data-testid="setplay-target-types-required">
          {t("setplay.targetTypesRequired")}
        </p>
      )}
    </div>
  );
}

// M54-01: 4 つのモードの並び(開発者の決定＝指示書 §9.4-1 (a)。今の並びの末尾に安全飛びを足す)。
// testId の接尾辞は今のもの(meaty ・gap ・filler)を保ち、安全飛びは safe-jump。
const MODE_BUTTONS: readonly { mode: SetplayUiMode; labelKey: string; testId: string }[] = [
  { mode: "meaty", labelKey: "setplay.modeMeaty", testId: "setplay-mode-meaty" },
  { mode: "gap", labelKey: "setplay.modeGap", testId: "setplay-mode-gap" },
  { mode: "filler", labelKey: "setplay.modeFiller", testId: "setplay-mode-filler" },
  { mode: SETPLAY_UI_MODE_SAFE_JUMP, labelKey: "setplay.modeSafeJump", testId: "setplay-mode-safe-jump" },
];

/** 4 つのモード(重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び)の切り替え。 */
function SetplayModeSwitch({ cond }: { cond: SetplaySuggestionConditions }) {
  const { t } = useTranslation();
  const { mode, setMode } = cond;
  return (
    <div className="flex items-center gap-1" data-testid="setplay-mode">
      <span className="text-muted-foreground">{t("setplay.modeLabel")}</span>
      {MODE_BUTTONS.map((b) => (
        <button
          key={b.mode}
          type="button"
          onClick={() => setMode(b.mode)}
          aria-pressed={mode === b.mode}
          data-testid={b.testId}
          className={`rounded px-2 py-1 ${mode === b.mode ? "bg-info text-info-foreground" : "border border-input text-foreground"}`}
        >
          {t(b.labelKey)}
        </button>
      ))}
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
