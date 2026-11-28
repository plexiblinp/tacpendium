import { useTranslation } from "react-i18next";

import { NO_SPINNER } from "@/features/combo/numericInput";

import type { SetplaySuggestionConditions } from "../hooks/useSetplaySuggestionConditions";
import { SAFE_JUMP_KINDS, type SafeJumpValues } from "../safeJump";
import { selectAllOnFocus } from "../suggestionInput";
import { FILLER_REMAIN_MIN, GAP_G_MAX, GAP_G_MIN } from "../types";

interface FillerFieldsProps {
  cond: SetplaySuggestionConditions;
  knockdownAdvantage: number;
}

/** 有利調整モードの入力(調整後の有利)。 */
export function SetplayFillerFields({ cond, knockdownAdvantage }: FillerFieldsProps) {
  const { t } = useTranslation();
  const { remainText, setRemainText, remain, fieldIds } = cond;
  return (
    // M47-04: 有利調整モード(画面の名前。計算は繋ぎだけ＝A4)の入力。
    // ★M54-01: 安全飛びのボタン群は外し、安全飛びのモード(SetplaySafeJumpFields)へ移した。
    <div className="flex flex-col gap-2" data-testid="setplay-filler-panel">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-muted-foreground">{t("setplay.fillerRemainLabel")}</span>
          <input
            type="number"
            id={fieldIds.remain}
            min={FILLER_REMAIN_MIN}
            value={remainText}
            onChange={(e) => setRemainText(e.target.value)}
            onFocus={selectAllOnFocus}
            className={`w-16 rounded border border-input px-2 py-1 ${NO_SPINNER}`}
            aria-label={t("setplay.fillerRemainAria")}
            data-testid="setplay-filler-remain"
          />
          <span className="text-muted-foreground">{t("setplay.fillerRemainUnit")}</span>
        </div>
        <p className="text-xs text-muted-foreground" data-testid="setplay-filler-help">
          {t("setplay.fillerRemainHelp")}
        </p>
        {/* 調整後の有利 ≥ KA は繋ぎを置けない。押す前に理由を明示する(BE も 0 件＋理由で返す)。
            負 KA は既存の専用の理由(押した後)に任せ、ここでは出さない(2 つの理由を並べない)。 */}
        {/* 空欄・整数でない間は「提案を出す」を押せない(M47-04 追補)。 */}
        {remain == null && (
          <p className="text-xs text-warning" data-testid="setplay-filler-remain-required">
            {t("setplay.fillerRemainRequired")}
          </p>
        )}
        {remain != null && knockdownAdvantage >= 0 && remain >= knockdownAdvantage && (
          <p className="text-xs text-warning" data-testid="setplay-filler-remain-hint">
            {t("setplay.fillerRemainNotBelowKnockdown")}
          </p>
        )}
      </div>
    </div>
  );
}

interface SafeJumpFieldsProps {
  cond: SetplaySuggestionConditions;
  safeJumpValues: SafeJumpValues | null;
}

/**
 * 安全飛びモードの入力(5F ／ 6F ／ 真の選択と、選んだ種類の値)。M54-01。
 *
 * 開発者の決定(指示書 §9.4-2 (b)): 種類を選んでから「提案を出す」を押す(他のモードと同じ)。
 * 値はキャラで決まるため、値の入力欄は出さない。値が無い種類は選べない。
 */
export function SetplaySafeJumpFields({ cond, safeJumpValues }: SafeJumpFieldsProps) {
  const { t } = useTranslation();
  const { safeJumpKind, safeJumpValue, setSafeJumpPick, approachOnly } = cond;
  return (
    <div className="flex flex-col gap-1" data-testid="setplay-safe-jump">
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-muted-foreground">{t("setplay.safeJumpLegend")}</span>
        {SAFE_JUMP_KINDS.map((kind) => {
          const v = safeJumpValues?.[kind];
          const label = t(`setplay.safeJumpKind.${kind}`);
          const selected = kind === safeJumpKind;
          return (
            <button
              key={kind}
              type="button"
              onClick={() => setSafeJumpPick(kind)}
              disabled={v == null}
              aria-pressed={selected}
              data-testid={`setplay-safe-jump-${kind}`}
              className={`rounded px-2 py-1 disabled:cursor-not-allowed disabled:border-input disabled:text-muted-foreground ${selected ? "bg-info text-info-foreground" : "border border-input text-foreground"}`}
            >
              {v == null ? label : t("setplay.safeJumpButton", { kind: label, value: v })}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground" data-testid="setplay-safe-jump-help">
        {t("setplay.safeJumpHelp")}
      </p>
      {safeJumpKind != null && safeJumpValue != null && (
        <p className="text-xs text-muted-foreground" data-testid="setplay-safe-jump-value">
          {t("setplay.safeJumpSelectedValue", {
            kind: t(`setplay.safeJumpKind.${safeJumpKind}`),
            value: safeJumpValue,
          })}
        </p>
      )}
      {safeJumpValues == null && (
        <p className="text-xs text-muted-foreground" data-testid="setplay-safe-jump-unavailable">
          {t("setplay.safeJumpUnavailable")}
        </p>
      )}
      {approachOnly && (
        <p className="text-xs text-muted-foreground" data-testid="setplay-safe-jump-approach-note">
          {t("setplay.safeJumpApproachNote")}
        </p>
      )}
    </div>
  );
}

/** 汚連携モードの空振りの位置(G の最小 ・最大)。 */
export function SetplayGapRangeFields({ cond }: { cond: SetplaySuggestionConditions }) {
  const { t } = useTranslation();
  const { gMinText, setGMinText, gMaxText, setGMaxText, gMin, gMax, gMaxBelowMin, fieldIds } = cond;
  return (
    <div className="flex flex-col gap-1" data-testid="setplay-gap-range">
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-muted-foreground">{t("setplay.gapRangeLabel")}</span>
        <span className="text-muted-foreground">{t("setplay.gapRangePrefix")}</span>
        <input
          type="number"
          id={fieldIds.gMin}
          min={GAP_G_MIN}
          max={GAP_G_MAX}
          value={gMinText}
          onChange={(e) => setGMinText(e.target.value)}
          onFocus={selectAllOnFocus}
          className={`w-16 rounded border border-input px-2 py-1 ${NO_SPINNER}`}
          aria-label={t("setplay.gapMinLabel")}
        />
        <span className="text-muted-foreground">{t("setplay.rangeSeparator")}</span>
        <input
          type="number"
          id={fieldIds.gMax}
          min={GAP_G_MIN}
          max={GAP_G_MAX}
          value={gMaxText}
          onChange={(e) => setGMaxText(e.target.value)}
          onFocus={selectAllOnFocus}
          className={`w-16 rounded border border-input px-2 py-1 ${NO_SPINNER}`}
          aria-label={t("setplay.gapMaxLabel")}
        />
        <span className="text-muted-foreground">{t("setplay.gapRangeUnit")}</span>
      </div>
      <p className="text-xs text-muted-foreground" data-testid="setplay-gap-range-help">
        {t("setplay.gapRangeHelp")}
      </p>
      {(gMin == null || gMax == null) && (
        <p className="text-xs text-warning" data-testid="setplay-gap-range-invalid">
          {t("setplay.gapRangeInvalid")}
        </p>
      )}
      {/* G の最小 > 最大は受理帯が空になり結果 0 件(BE の gapBand)。重ねるモードの
          n_max<n_min と同じく、理由を出して押せなくする(M47-04 追補③・追補④)。 */}
      {gMaxBelowMin && (
        <p className="text-xs text-warning" data-testid="setplay-gap-max-hint">
          {t("setplay.gapMaxBelowMinHint")}
        </p>
      )}
    </div>
  );
}

/** 重ねるモードの持続の位置(N の最小 ・最大)。 */
export function SetplayNRangeFields({ cond }: { cond: SetplaySuggestionConditions }) {
  const { t } = useTranslation();
  const { nMinText, setNMinText, nMaxText, setNMaxText, nMin, nMax, nMaxBelowMin, fieldIds } = cond;
  return (
    <div className="flex flex-col gap-1" data-testid="setplay-n-range">
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-muted-foreground">{t("setplay.nRangeLabel")}</span>
        <input
          type="number"
          id={fieldIds.nMin}
          min={1}
          value={nMinText}
          onChange={(e) => setNMinText(e.target.value)}
          onFocus={selectAllOnFocus}
          className={`w-16 rounded border border-input px-2 py-1 ${NO_SPINNER}`}
          aria-label={t("setplay.nMinLabel")}
        />
        <span className="text-muted-foreground">{t("setplay.rangeSeparator")}</span>
        {/* 最大は既定で空欄(= 0 = 上限なし)。欄の文字列が空なら 0 として扱い、
            API へ送る値(0 のとき n_max を送らない)は変えない。 */}
        <input
          type="number"
          id={fieldIds.nMax}
          min={0}
          value={nMaxText}
          onChange={(e) => setNMaxText(e.target.value)}
          onFocus={selectAllOnFocus}
          className={`w-24 rounded border border-input px-2 py-1 ${NO_SPINNER}`}
          aria-label={t("setplay.nMaxLabel")}
          data-testid="setplay-n-max"
          placeholder={t("setplay.nMaxPlaceholder")}
        />
        <span className="text-muted-foreground">{t("setplay.nRangeUnit")}</span>
      </div>
      {/* ★M54-02: 欄の説明(nRangeHelp)と弾の注記(projectileNote)は撤去した(SP の S6 と同じ。
          開発者が §3.3-2 で取り込みを選んだ)。 */}
      {nMin == null && (
        <p className="text-xs text-warning" data-testid="setplay-n-min-invalid">
          {t("setplay.nMinInvalid")}
        </p>
      )}
      {nMax == null && (
        <p className="text-xs text-warning" data-testid="setplay-n-max-invalid">
          {t("setplay.nMaxInvalid")}
        </p>
      )}
      {/* n_max<n_min は受理帯が空になり結果 0 件。理由を出して押せなくする(M47-04 追補④)。 */}
      {nMaxBelowMin && (
        <p className="text-xs text-warning" data-testid="setplay-n-max-hint">
          {t("setplay.nMaxBelowMinHint")}
        </p>
      )}
    </div>
  );
}

/** 結果の並び(持続の位置順 ／ 当てる技順)。 */
export function SetplaySortSwitch({ cond }: { cond: SetplaySuggestionConditions }) {
  const { t } = useTranslation();
  const { sort, setSort } = cond;
  return (
    <div className="flex items-center gap-1">
      <span className="text-muted-foreground">{t("setplay.sortLabel")}</span>
      <button
        type="button"
        onClick={() => setSort("n")}
        aria-pressed={sort === "n"}
        className={`rounded px-2 py-1 ${sort === "n" ? "bg-info text-info-foreground" : "border border-input text-foreground"}`}
      >
        {t("setplay.sortByN")}
      </button>
      <button
        type="button"
        onClick={() => setSort("target")}
        aria-pressed={sort === "target"}
        className={`rounded px-2 py-1 ${sort === "target" ? "bg-info text-info-foreground" : "border border-input text-foreground"}`}
      >
        {t("setplay.sortByTarget")}
      </button>
    </div>
  );
}
