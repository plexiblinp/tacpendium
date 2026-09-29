import { useMemo, useState, type FocusEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useCharacters } from "@/features/character/hooks/useCharacters";
import { ApiError } from "@/features/combo/api";
import { NO_SPINNER } from "@/features/combo/numericInput";
import { useMovesByCharacter } from "@/features/moves/api";
import type { Move } from "@/features/moves/types";
import { setupApi } from "@/features/setup/api/setupApi";
import type { CreateSetupInput, SetupResultCondition } from "@/features/setup/types";
// M19-03 §4.5: 採用時の「確認できた条件」。M19-07 追補で、項目10 と同じ 2×2 グリッドを
// 描く共有コンポーネントへ寄せた(語彙・セルの組・i18n キーはそちらが正典を参照する)。
import { VerifiedConditionsField } from "@/features/setup/components/VerifiedConditionsField";
import { queryKeys } from "@/lib/query-keys";

import {
  buildAdoptedSetupName,
  buildFillerAdoptedSetupName,
  buildSafeJumpAdoptedSetupName,
} from "../adoptName";

import type { GetSuggestionsParams } from "../api/setplayApi";
import { cancelSetplaySuggestions, useSetplaySuggestions } from "../hooks/useSetplaySuggestions";
import {
  buildSafeJumpSteps,
  findJumpForwardMoveId,
  listJumpAttackCandidates,
  parseSafeJump,
  SAFE_JUMP_KINDS,
  type SafeJumpKind,
} from "../safeJump";
import {
  DEFAULT_TARGET_TYPES,
  FILLER_REMAIN_DEFAULT,
  FILLER_REMAIN_MIN,
  GAP_G_MAX,
  GAP_G_MIN,
  REASON_KNOCKDOWN_NEGATIVE,
  REASON_REMAIN_NOT_BELOW_KNOCKDOWN,
  SETPLAY_DEFAULT_LIMIT,
  SETPLAY_LIMIT_INCREMENT,
  SETPLAY_MAX_LIMIT,
  SETPLAY_SLOW_KA_THRESHOLD,
  TARGET_TYPE_ORDER,
  TARGET_TYPE_SPECIAL_PROJECTILE,
  type SetplayMode,
  type SetplaySort,
  type SetplaySuggestion,
  type SetplayTargetType,
} from "../types";
import { SetplayLimitationNotice } from "./SetplayLimitationNotice";
import { SetplayTargetPicker } from "./SetplayTargetPicker";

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

  // 条件(未適用)。適用は「提案を出す」で applied へ確定する(#1)。
  // ★M47-04 追補②(開発者の手動確認): 数値の欄は文字列のまま持つ。数値で持つと空にした瞬間に
  //   最小値へ戻り、別の数を打つのに手間がかかった(調整後の有利の欄と同じ直し方)。
  //   欄が正しい値でない間は、そのモードの「提案を出す」を押せない。
  const [nMinText, setNMinText] = useState("1");
  const [nMaxText, setNMaxText] = useState(""); // 空欄 = 上限なし(meaty のみ)。
  const nMin = parseIntInRange(nMinText, 1);
  // 空欄は 0(= 上限なし。API へ n_max を送らない値)。数字以外・小数は null(押せない)。
  const nMax = nMaxText.trim() === "" ? 0 : parseIntInRange(nMaxText, 0);
  const [sort, setSort] = useState<SetplaySort>("n");
  const [selectedTypes, setSelectedTypes] = useState<Set<SetplayTargetType>>(
    () => new Set(DEFAULT_TARGET_TYPES),
  );
  const [includeZeroDamage, setIncludeZeroDamage] = useState(false);
  const [targetMoveId, setTargetMoveId] = useState<number | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  // モード(重ねる/あえて重ねない)と gap の G 範囲(§4.4)。
  const [mode, setMode] = useState<SetplayMode>("meaty");
  const [gMinText, setGMinText] = useState(String(GAP_G_MIN));
  const [gMaxText, setGMaxText] = useState(String(GAP_G_MAX));
  const gMin = parseIntInRange(gMinText, GAP_G_MIN, GAP_G_MAX);
  const gMax = parseIntInRange(gMaxText, GAP_G_MIN, GAP_G_MAX);
  // M47-04: 有利調整(filler)の「調整後の有利」X。欄の文字列のまま持つ。
  // ★M47-04 追補(開発者の手動確認): 数値で持つと空にした瞬間に 0 へ戻り、「63」を打つのに
  //   0 を避けて打つ手間がかかった。⇒ 空欄を許し、0 以上の整数のときだけ数値として採る。
  const [remainText, setRemainText] = useState(String(FILLER_REMAIN_DEFAULT));
  const remain = parseIntInRange(remainText, FILLER_REMAIN_MIN);
  // M47-05: 結果の行の絞り込み(既定 OFF)。サーバが絞り、件数(totalFound)も絞った後の数になる。
  const [approachOnly, setApproachOnly] = useState(false);
  const [blockSafeOnly, setBlockSafeOnly] = useState(false);
  const [chainCancelOnly, setChainCancelOnly] = useState(false);
  const [applied, setApplied] = useState<GetSuggestionsParams | null>(null);
  // M47-04: 安全飛びのボタンで出した検索なら、その種類(行の表示と採用の形を変える)。
  // 「提案を出す」で出した検索では null。
  const [appliedSafeJump, setAppliedSafeJump] = useState<SafeJumpKind | null>(null);
  // 不採用にした提案(結果から消す)。検索(提案を出す)ごとにリセットする。
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  // M47-03(A2): 計算を中断した直後か。「中断しました」を出す。次に計算を始めたら下ろす。
  const [canceled, setCanceled] = useState(false);

  const hasKnockdown = knockdownAdvantage != null;
  const suggestionsQ = useSetplaySuggestions(comboId, hasKnockdown ? applied : null);
  const movesQ = useMovesByCharacter(characterId);
  const charactersQ = useCharacters();
  // M47-04(C): 安全飛びの値は characters.custom_states の safe_jump キー。
  const safeJumpValues = useMemo(
    () => parseSafeJump(charactersQ.data?.find((c) => c.id === characterId)?.customStates),
    [charactersQ.data, characterId],
  );

  const nameByMoveId = useMemo(() => {
    const map = new Map<number, string>();
    for (const m of movesQ.data ?? []) {
      map.set(m.id, m.nameJa ?? m.code);
    }
    return map;
  }, [movesQ.data]);

  const displayName = (moveId: number, code: string) =>
    nameByMoveId.get(moveId) ?? code;

  if (!hasKnockdown) {
    return (
      <section
        className="rounded-lg border border-slate-200 bg-white p-4"
        data-testid="setplay-section"
      >
        <h2 className="mb-2 text-lg font-semibold">{t("setplay.heading")}</h2>
        <p className="text-sm text-slate-500" data-testid="setplay-no-knockdown">
          {t("setplay.noKnockdown")}
        </p>
      </section>
    );
  }

  const toggleType = (type: SetplayTargetType) => {
    setSelectedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const buildParams = (overrides: Partial<GetSuggestionsParams> = {}): GetSuggestionsParams => ({
    // 使っていないモードの欄が正しくなくても送る値は要るため、既定値で埋める
    // (そのモードでは API が読まない＝n_min・n_max は meaty、g_* は gap だけが使う)。
    nMin: nMin ?? 1,
    nMax: nMax ?? 0,
    sort,
    targetTypes: Array.from(selectedTypes),
    includeZeroDamage,
    targetMoveId,
    mode,
    gMin: gMin ?? GAP_G_MIN,
    gMax: gMax ?? GAP_G_MAX,
    limit: SETPLAY_DEFAULT_LIMIT,
    ...(mode === "filler" && remain != null ? { remain } : {}),
    // M47-05: 絞り込み。ガード時 0F 以上は重ねるモードだけ(他のモードでは欄を出さず、送らない)。
    approachOnly,
    blockSafeOnly: blockSafeOnly && (overrides.mode ?? mode) === "meaty",
    chainCancelOnly,
    ...overrides,
  });

  const runSearch = () => {
    setCanceled(false);
    setDismissed(new Set()); // 新しい検索では不採用をリセット。
    setAppliedSafeJump(null);
    setApplied(buildParams());
  };

  // M47-04(A5): 安全飛びのボタン。そのキャラの値 V で「繋ぎだけ」の計算を行う(A4 と同じ計算)。
  const runSafeJump = (kind: SafeJumpKind) => {
    const v = safeJumpValues?.[kind];
    if (v == null) return;
    setCanceled(false);
    setRemainText(String(v));
    setDismissed(new Set());
    setAppliedSafeJump(kind);
    // M47-05 追補②(開発者の要望): 安全飛びは採用すると前ジャンプが入る＝それ自体が接近である。
    // ⇒ 安全飛びの計算には「接近を含む提案だけ」を掛けない(✓ の状態は変えない。「提案を出す」では効く)。
    setApplied(buildParams({ mode: "filler", remain: v, approachOnly: false }));
  };

  // 「さらに表示」: limit を増やして再取得(不採用状態は維持)。
  const showMore = () => {
    setCanceled(false);
    setApplied((prev) =>
      prev == null
        ? prev
        : { ...prev, limit: Math.min(prev.limit + SETPLAY_LIMIT_INCREMENT, SETPLAY_MAX_LIMIT) },
    );
  };

  // M47-03(A2 ・§9.4-1 で開発者が選んだ形): 計算中の表示の横の「中断」。
  // 要求を取り消し(通信が切れ、サーバの計算も止まる)、結果欄を空にして「中断しました」を出す。
  // 3 つの入口(提案を出す・安全飛び・さらに表示)のどれから始まった計算もこれで止まる。
  const cancelSearch = () => {
    void cancelSetplaySuggestions(queryClient, comboId, applied);
    setApplied(null);
    setAppliedSafeJump(null);
    setCanceled(true);
  };

  // M47-03(A3 ・§9.4-2 で開発者が選んだ形): 有利フレームが大きいと計算に時間がかかる。押す前に伝える。
  const showSlowWarning = knockdownAdvantage != null && knockdownAdvantage >= SETPLAY_SLOW_KA_THRESHOLD;

  const data = suggestionsQ.data;
  const items = data?.items ?? [];
  const visibleItems = items.filter(
    (s) => !dismissed.has(suggestionKey(s, s.mode === "filler" ? appliedSafeJump : null)),
  );
  const usingSpecificMove = targetMoveId != null;
  const isGap = mode === "gap";
  const isFiller = mode === "filler";
  // 最小 > 最大(重ねる＝最大が 0〔上限なし〕以外で最大 < 最小 ／ 汚連携＝最大 < 最小)。
  // 受理帯が空になり結果は必ず 0 件のため、押せなくする(M47-04 追補④・開発者の依頼)。
  const nMaxBelowMin = nMin != null && nMax != null && nMax > 0 && nMax < nMin;
  const gMaxBelowMin = gMin != null && gMax != null && gMax < gMin;
  // いまのモードが使う数値の欄がすべて正しいときだけ「提案を出す」を押せる(M47-04 追補・追補②・追補④)。
  const currentModeFieldsValid = isFiller
    ? remain != null
    : isGap
      ? gMin != null && gMax != null && !gMaxBelowMin
      : nMin != null && nMax != null && !nMaxBelowMin;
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

  return (
    <section
      className="rounded-lg border border-slate-200 bg-white p-4"
      data-testid="setplay-section"
    >
      <h2 className="mb-2 text-lg font-semibold">{t("setplay.heading")}</h2>
      <p className="mb-2 text-xs text-slate-500">{t("setplay.description")}</p>

      <SetplayLimitationNotice />

      {/* 条件パネル(#1: 提案を出すまで検索しない) */}
      <div className="mb-3 space-y-3 rounded border border-slate-100 bg-slate-50 p-3 text-sm">
        {/* 種別チェック(#2)。特定の技を選択中は無効化(明示指定が優先)。
            M47-04: 繋ぎだけは当てる技を持たないため、当てる技の条件(種別・特定の技)を出さない。 */}
        {!isFiller && (
        <fieldset
          disabled={usingSpecificMove}
          data-testid="setplay-type-fieldset"
          className={usingSpecificMove ? "opacity-50" : ""}
        >
          <legend className="mb-1 text-xs font-medium text-slate-600">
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
        )}

        {/* 特定の技から探す(#4) */}
        {!isFiller && (
        <div>
          <button
            type="button"
            className="text-xs text-blue-700 hover:underline"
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
        )}

        {/* モード切替(重ねる/あえて重ねない)。既定は重ねる(既存挙動)。 */}
        <div className="flex items-center gap-1" data-testid="setplay-mode">
          <span className="text-slate-600">{t("setplay.modeLabel")}</span>
          <button
            type="button"
            onClick={() => setMode("meaty")}
            aria-pressed={mode === "meaty"}
            data-testid="setplay-mode-meaty"
            className={`rounded px-2 py-1 ${mode === "meaty" ? "bg-blue-600 text-white" : "border border-slate-300 text-slate-700"}`}
          >
            {t("setplay.modeMeaty")}
          </button>
          <button
            type="button"
            onClick={() => setMode("gap")}
            aria-pressed={mode === "gap"}
            data-testid="setplay-mode-gap"
            className={`rounded px-2 py-1 ${mode === "gap" ? "bg-blue-600 text-white" : "border border-slate-300 text-slate-700"}`}
          >
            {t("setplay.modeGap")}
          </button>
          <button
            type="button"
            onClick={() => setMode("filler")}
            aria-pressed={mode === "filler"}
            data-testid="setplay-mode-filler"
            className={`rounded px-2 py-1 ${mode === "filler" ? "bg-blue-600 text-white" : "border border-slate-300 text-slate-700"}`}
          >
            {t("setplay.modeFiller")}
          </button>
        </div>

        {isFiller ? (
          // M47-04: 有利調整モード(画面の名前。計算は繋ぎだけ＝A4)の入力と、安全飛び(A5)の 3 つのボタン。
          <div className="flex flex-col gap-2" data-testid="setplay-filler-panel">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-slate-600">{t("setplay.fillerRemainLabel")}</span>
                <input
                  type="number"
                  min={FILLER_REMAIN_MIN}
                  value={remainText}
                  onChange={(e) => setRemainText(e.target.value)}
                  onFocus={selectAllOnFocus}
                  className={`w-16 rounded border border-slate-300 px-2 py-1 ${NO_SPINNER}`}
                  aria-label={t("setplay.fillerRemainAria")}
                  data-testid="setplay-filler-remain"
                />
                <span className="text-slate-600">{t("setplay.fillerRemainUnit")}</span>
              </div>
              <p className="text-xs text-slate-500" data-testid="setplay-filler-help">
                {t("setplay.fillerRemainHelp")}
              </p>
              {/* 調整後の有利 ≥ KA は繋ぎを置けない。押す前に理由を明示する(BE も 0 件＋理由で返す)。
                  負 KA は既存の専用の理由(押した後)に任せ、ここでは出さない(2 つの理由を並べない)。 */}
              {/* 空欄・整数でない間は「提案を出す」を押せない(M47-04 追補)。 */}
              {remain == null && (
                <p className="text-xs text-amber-600" data-testid="setplay-filler-remain-required">
                  {t("setplay.fillerRemainRequired")}
                </p>
              )}
              {remain != null && knockdownAdvantage >= 0 && remain >= knockdownAdvantage && (
                <p className="text-xs text-amber-600" data-testid="setplay-filler-remain-hint">
                  {t("setplay.fillerRemainNotBelowKnockdown")}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1" data-testid="setplay-safe-jump">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-slate-600">{t("setplay.safeJumpLegend")}</span>
                {SAFE_JUMP_KINDS.map((kind) => {
                  const v = safeJumpValues?.[kind];
                  const label = t(`setplay.safeJumpKind.${kind}`);
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => runSafeJump(kind)}
                      disabled={v == null}
                      data-testid={`setplay-safe-jump-${kind}`}
                      className="rounded border border-blue-600 px-2 py-1 text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
                    >
                      {v == null ? label : t("setplay.safeJumpButton", { kind: label, value: v })}
                    </button>
                  );
                })}
              </div>
              {safeJumpValues == null && (
                <p className="text-xs text-slate-500" data-testid="setplay-safe-jump-unavailable">
                  {t("setplay.safeJumpUnavailable")}
                </p>
              )}
              {approachOnly && (
                <p className="text-xs text-slate-500" data-testid="setplay-safe-jump-approach-note">
                  {t("setplay.safeJumpApproachNote")}
                </p>
              )}
            </div>
          </div>
        ) : (
        // 重ねる持続の位置(meaty)/ 空振りの位置(gap)/ ソート(M47-02: 案 A の範囲表記)
        <div className="flex flex-wrap items-start gap-4">
          {isGap ? (
            <div className="flex flex-col gap-1" data-testid="setplay-gap-range">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-slate-600">{t("setplay.gapRangeLabel")}</span>
                <span className="text-slate-600">{t("setplay.gapRangePrefix")}</span>
                <input
                  type="number"
                  min={GAP_G_MIN}
                  max={GAP_G_MAX}
                  value={gMinText}
                  onChange={(e) => setGMinText(e.target.value)}
                  onFocus={selectAllOnFocus}
                  className={`w-16 rounded border border-slate-300 px-2 py-1 ${NO_SPINNER}`}
                  aria-label={t("setplay.gapMinLabel")}
                />
                <span className="text-slate-400">{t("setplay.rangeSeparator")}</span>
                <input
                  type="number"
                  min={GAP_G_MIN}
                  max={GAP_G_MAX}
                  value={gMaxText}
                  onChange={(e) => setGMaxText(e.target.value)}
                  onFocus={selectAllOnFocus}
                  className={`w-16 rounded border border-slate-300 px-2 py-1 ${NO_SPINNER}`}
                  aria-label={t("setplay.gapMaxLabel")}
                />
                <span className="text-slate-600">{t("setplay.gapRangeUnit")}</span>
              </div>
              <p className="text-xs text-slate-500" data-testid="setplay-gap-range-help">
                {t("setplay.gapRangeHelp")}
              </p>
              {(gMin == null || gMax == null) && (
                <p className="text-xs text-amber-600" data-testid="setplay-gap-range-invalid">
                  {t("setplay.gapRangeInvalid")}
                </p>
              )}
              {/* G の最小 > 最大は受理帯が空になり結果 0 件(BE の gapBand)。重ねるモードの
                  n_max<n_min と同じく、理由を出して押せなくする(M47-04 追補③・追補④)。 */}
              {gMaxBelowMin && (
                <p className="text-xs text-amber-600" data-testid="setplay-gap-max-hint">
                  {t("setplay.gapMaxBelowMinHint")}
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-1" data-testid="setplay-n-range">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-slate-600">{t("setplay.nRangeLabel")}</span>
                <input
                  type="number"
                  min={1}
                  value={nMinText}
                  onChange={(e) => setNMinText(e.target.value)}
                  onFocus={selectAllOnFocus}
                  className={`w-16 rounded border border-slate-300 px-2 py-1 ${NO_SPINNER}`}
                  aria-label={t("setplay.nMinLabel")}
                />
                <span className="text-slate-400">{t("setplay.rangeSeparator")}</span>
                {/* 最大は既定で空欄(= 0 = 上限なし)。欄の文字列が空なら 0 として扱い、
                    API へ送る値(0 のとき n_max を送らない)は変えない。 */}
                <input
                  type="number"
                  min={0}
                  value={nMaxText}
                  onChange={(e) => setNMaxText(e.target.value)}
                  onFocus={selectAllOnFocus}
                  className={`w-24 rounded border border-slate-300 px-2 py-1 ${NO_SPINNER}`}
                  aria-label={t("setplay.nMaxLabel")}
                  data-testid="setplay-n-max"
                  placeholder={t("setplay.nMaxPlaceholder")}
                />
                <span className="text-slate-600">{t("setplay.nRangeUnit")}</span>
              </div>
              <p className="text-xs text-slate-500" data-testid="setplay-n-range-help">
                {t("setplay.nRangeHelp")}
              </p>
              {/* 弾は持続が長く、後ろの方は起き上がり時には通り過ぎていることがある(M47-overview §5-4)。
                  「必殺技(弾)」の種別が ON のときだけ出す(P3)。 */}
              {selectedTypes.has(TARGET_TYPE_SPECIAL_PROJECTILE) && (
                <p className="text-xs text-slate-500" data-testid="setplay-projectile-note">
                  {t("setplay.projectileNote")}
                </p>
              )}
              {nMin == null && (
                <p className="text-xs text-amber-600" data-testid="setplay-n-min-invalid">
                  {t("setplay.nMinInvalid")}
                </p>
              )}
              {nMax == null && (
                <p className="text-xs text-amber-600" data-testid="setplay-n-max-invalid">
                  {t("setplay.nMaxInvalid")}
                </p>
              )}
              {/* n_max<n_min は受理帯が空になり結果 0 件。理由を出して押せなくする(M47-04 追補④)。 */}
              {nMaxBelowMin && (
                <p className="text-xs text-amber-600" data-testid="setplay-n-max-hint">
                  {t("setplay.nMaxBelowMinHint")}
                </p>
              )}
            </div>
          )}
          <div className="flex items-center gap-1">
            <span className="text-slate-600">{t("setplay.sortLabel")}</span>
            <button
              type="button"
              onClick={() => setSort("n")}
              aria-pressed={sort === "n"}
              className={`rounded px-2 py-1 ${sort === "n" ? "bg-blue-600 text-white" : "border border-slate-300 text-slate-700"}`}
            >
              {t("setplay.sortByN")}
            </button>
            <button
              type="button"
              onClick={() => setSort("target")}
              aria-pressed={sort === "target"}
              className={`rounded px-2 py-1 ${sort === "target" ? "bg-blue-600 text-white" : "border border-slate-300 text-slate-700"}`}
            >
              {t("setplay.sortByTarget")}
            </button>
          </div>
        </div>
        )}

        {/* M47-05: 結果の行の絞り込み(3 つとも既定 OFF・AND)。接近 ・連打キャンセルは全モードで効く。
            ガード時 0F 以上は当てる技を重ねるモードでだけ効くため、そのときだけ出す(開発者の回答＝出さない)。 */}
        <fieldset data-testid="setplay-filter-fieldset">
          <legend className="mb-1 text-xs font-medium text-slate-600">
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

        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={runSearch}
            disabled={!currentModeFieldsValid}
            data-testid="setplay-generate"
            className="rounded bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("setplay.generate")}
          </button>
          {/* 特定技選択中のみ表示。押すと種別欄が再活性化する(#3)。 */}
          {usingSpecificMove && (
            <button
              type="button"
              onClick={() => setTargetMoveId(null)}
              data-testid="setplay-clear-move"
              className="rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
            >
              {t("setplay.clearSelectedMove")}
            </button>
          )}
        </div>
        {/* 押せなくはしない(警告だけ)。3 モード共通。 */}
        {showSlowWarning && (
          <p className="text-xs text-amber-600" data-testid="setplay-slow-warning">
            {t("setplay.slowWarning")}
          </p>
        )}
      </div>

      {applied == null && !canceled && (
        <p className="text-sm text-slate-500">{t("setplay.notSearched")}</p>
      )}
      {applied == null && canceled && (
        <p className="text-sm text-slate-500" data-testid="setplay-canceled">
          {t("setplay.canceled")}
        </p>
      )}

      {applied != null && suggestionsQ.isLoading && (
        <div className="flex items-center gap-3">
          <p className="text-sm text-slate-500" data-testid="setplay-loading">
            {t("setplay.loading")}
          </p>
          <button
            type="button"
            onClick={cancelSearch}
            data-testid="setplay-cancel"
            className="rounded border border-slate-300 px-3 py-1 text-xs text-slate-700 hover:bg-slate-100"
          >
            {t("setplay.cancel")}
          </button>
        </div>
      )}
      {applied != null && suggestionsQ.isError && (
        <p className="text-sm text-red-600">{t("setplay.error")}</p>
      )}
      {/* 負 KA(有利フレームがマイナス)は専用文言(KA NULL の noKnockdown とは区別)。 */}
      {applied != null && !suggestionsQ.isLoading && !suggestionsQ.isError && isNegativeKnockdown && (
        <p className="text-sm text-slate-500" data-testid="setplay-negative-knockdown">
          {t("setplay.negativeKnockdown")}
        </p>
      )}
      {applied != null &&
        !suggestionsQ.isLoading &&
        !suggestionsQ.isError &&
        !isNegativeKnockdown &&
        visibleItems.length === 0 && (
          <p className="text-sm text-slate-500" data-testid="setplay-empty">
            {isRemainNotBelowKnockdown
              ? t("setplay.fillerRemainNotBelowKnockdown")
              : appliedFiltered
                ? t("setplay.filteredEmpty")
                : t("setplay.empty")}
          </p>
        )}

      {applied != null && visibleItems.length > 0 && (
        <>
          {/* 件数表示(§4.3.4)。totalFound = ランキング対象の総解数。 */}
          <p className="mb-2 text-xs text-slate-500" data-testid="setplay-count">
            {t("setplay.countLabel", { total: totalFound, shown: visibleItems.length })}
          </p>
          <ul className="space-y-2">
            {visibleItems.map((s) => {
              const key = suggestionKey(s, s.mode === "filler" ? appliedSafeJump : null);
              return (
                <SuggestionRow
                  key={key}
                  suggestion={s}
                  comboId={comboId}
                  characterId={characterId}
                  displayName={displayName}
                  safeJumpKind={s.mode === "filler" ? appliedSafeJump : null}
                  moves={movesQ.data ?? []}
                  onAdopted={() => {
                    void queryClient.invalidateQueries({
                      queryKey: queryKeys.setplaySuggestions.all(),
                    });
                    onAdopted?.();
                  }}
                  onReject={() =>
                    setDismissed((prev) => {
                      const next = new Set(prev);
                      next.add(key);
                      return next;
                    })
                  }
                />
              );
            })}
          </ul>
          {/* D-1052: 「さらに表示」の取得中は、表示済みの行を残したまま(スクロールを動かさない)、
              ボタンの位置に「読み込み中」と「中断」を出す。中断の働きは他の入口と同じ(M47-03)。 */}
          {suggestionsQ.isPlaceholderData && (
            <div className="mt-2 flex items-center gap-3">
              <p className="text-sm text-slate-500" data-testid="setplay-loading-more">
                {t("setplay.loading")}
              </p>
              <button
                type="button"
                onClick={cancelSearch}
                data-testid="setplay-cancel"
                className="rounded border border-slate-300 px-3 py-1 text-xs text-slate-700 hover:bg-slate-100"
              >
                {t("setplay.cancel")}
              </button>
            </div>
          )}
          {/* さらに表示(全件表示済み・上限到達時は出さない)。 */}
          {canShowMore && !suggestionsQ.isPlaceholderData && (
            <button
              type="button"
              onClick={showMore}
              data-testid="setplay-show-more"
              className="mt-2 rounded border border-slate-300 px-3 py-1 text-xs text-slate-700 hover:bg-slate-50"
            >
              {t("setplay.showMore")}
            </button>
          )}
        </>
      )}

      {/* 安全上限到達(数え切れていない)ときのみ。limit で切っただけの状態とは区別する。
          上限はエンジンの件数・繋ぎの単位の個数と長さ(後 2 つは M47-03 で足した)。 */}
      {applied != null && data?.truncated && (
        <p className="mt-2 text-xs text-amber-600" data-testid="setplay-truncated">
          {t("setplay.truncated")}
        </p>
      )}
    </section>
  );
}

// parseIntInRange は数値の欄の文字列を整数にする。[min, max] の整数だけを採り、
// 空欄・小数・負・数字以外・範囲外は null(M47-04 追補・追補②)。
function parseIntInRange(text: string, min: number, max = Number.MAX_SAFE_INTEGER): number | null {
  const v = text.trim();
  if (!/^\d+$/.test(v)) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
}

// selectAllOnFocus は数値の欄をクリックしたときに中の数を全選択する。そのまま打てば
// 置き換わる(M47-04 追補・追補②)。
function selectAllOnFocus(e: FocusEvent<HTMLInputElement>) {
  e.currentTarget.select();
}

// suggestionKey は不採用の識別・React key 用の安定キー(レシピの moveId 列 + N)。
// M47-04: 繋ぎだけの行は N が 0 で、同じ残り F の「繋ぎだけ」と「安全飛び」の検索が同じレシピを返す。
// 安全飛びの種類をキーに含め、行の state(採用パネル・既定名)が 2 つの検索の間で引き継がれないようにする。
function suggestionKey(s: SetplaySuggestion, safeJumpKind: SafeJumpKind | null): string {
  return (
    (safeJumpKind ? `${safeJumpKind}:` : "") + s.steps.map((st) => st.moveId).join("-") + "#" + s.n
  );
}

interface RowProps {
  suggestion: SetplaySuggestion;
  comboId: number;
  characterId: number;
  displayName: (moveId: number, code: string) => string;
  // M47-04: 安全飛びのボタンで出した行なら、その種類。それ以外は null。
  safeJumpKind: SafeJumpKind | null;
  // M47-04: ジャンプから出す技の候補と前ジャンプの ID を引くためのキャラの技一覧。
  moves: readonly Move[];
  onAdopted: () => void;
  onReject: () => void;
}

function SuggestionRow({
  suggestion,
  comboId,
  characterId,
  displayName,
  safeJumpKind,
  moves,
  onAdopted,
  onReject,
}: RowProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  // M47-04: 安全飛びの採用で選ぶ「ジャンプから出す技」(null＝技を出さない)と、
  // 利用者が名前を書き換えたか(書き換えた後は技を選び直しても名前を上書きしない)。
  const [jumpAttackId, setJumpAttackId] = useState<number | null>(null);
  const [nameEdited, setNameEdited] = useState(false);
  const isSafeJump = safeJumpKind != null;
  const jumpAttackCandidates = useMemo(
    () => (isSafeJump ? listJumpAttackCandidates(moves) : []),
    [isSafeJump, moves],
  );
  const jumpForwardId = useMemo(() => findJumpForwardMoveId(moves), [moves]);
  const [duplicate, setDuplicate] = useState(false);
  // M19-03 §4.5: 「確認できた条件」。既定は全て未チェックで、チェックせずに採用できる。
  // 記録するのは成立(ok)のみ ——「使えたから登録する」動作であり、不成立の記録と note は
  // 後から項目10 側で行う。
  const [confirmed, setConfirmed] = useState<SetupResultCondition[]>([]);

  const recipe = suggestion.steps
    .map((st) => displayName(st.moveId, st.code))
    .join(" > ");

  // ★★M24-05(SM-088): 規則そのものは変えていない。adoptName.ts へ切り出しただけである
  //   ——指示書 §5.1 が純粋関数テストを、§5.3 の破壊確認 3 が「止めると赤くなる」ことを
  //   求めており、インラインのままではどちらも書けなかった(＝成立が固定されない)。
  const safeJumpNameFor = (attackId: number | null) => {
    const attack = attackId == null ? undefined : moves.find((m) => m.id === attackId);
    return buildSafeJumpAdoptedSetupName(
      t(`setplay.safeJumpKind.${safeJumpKind}`),
      attack ? displayName(attack.id, attack.code) : null,
      t("setplay.safeJumpJumpOnly"),
      (vars) => t("setplay.adoptNameSafeJumpFormat", vars),
    );
  };
  // M47-04: 繋ぎだけ・安全飛びは別の書式(推測。adoptName.ts 参照)。重ね・汚連携は従来どおり。
  const generatedName = isSafeJump
    ? safeJumpNameFor(jumpAttackId)
    : suggestion.mode === "filler"
      ? buildFillerAdoptedSetupName(suggestion, displayName, (vars) =>
          t("setplay.adoptNameFillerFormat", vars),
        )
      : buildAdoptedSetupName(suggestion, displayName, (vars) =>
          t("setplay.adoptNameFormat", vars),
        );
  // 安全飛びの行は、保存するレシピ(繋ぎ ＞ 前ジャンプ ＞ 技)がサーバの採用済み判定
  // (繋ぎだけのレシピで数える)と一致しないため、採用済みの印を出さない(製造判断)。
  // 重複の保存は保存時の 409(VAL-S04)で守られる。
  const alreadyAdopted = isSafeJump ? false : suggestion.alreadyAdopted;
  const cannotSaveSafeJump = isSafeJump && jumpForwardId == null;

  const createMutation = useMutation({
    mutationFn: (input: CreateSetupInput) => setupApi.create(comboId, input),
    onSuccess: () => {
      setEditing(false);
      setDuplicate(false);
      onAdopted();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        setDuplicate(true);
      }
    },
  });

  const startAdopt = () => {
    setJumpAttackId(null);
    setNameEdited(false);
    setName(isSafeJump ? safeJumpNameFor(null) : generatedName);
    setDuplicate(false);
    setConfirmed([]); // 既定は全て未チェック
    setEditing(true);
  };

  const confirmAdopt = () => {
    createMutation.mutate({
      characterId,
      name: name.trim(),
      description: null,
      // M47-04: 安全飛びは「繋ぎ ＞ 前ジャンプ ＞ 選んだ技(無ければ前ジャンプまで)」で保存する
      // (開発者の決定＝指示書 §9.4)。それ以外は提案のステップをそのまま保存する。
      steps:
        isSafeJump && jumpForwardId != null
          ? buildSafeJumpSteps(
              suggestion.steps.map((st) => st.moveId),
              jumpForwardId,
              jumpAttackId,
            )
          : suggestion.steps.map((st) => ({ moveId: st.moveId })),
      // チェックされたセルのみを成立(ok)として同送する。空配列でも採用できる。
      // 保存はセットプレイ作成(setups + setup_steps + combo_setups)と同一トランザクション
      // で行われる ——紐付けが作られる前に結果行は書かれない(§4.5)。
      // VerifiedConditionsField が SETUP_RESULT_CELLS 順で組むため並びは従来と同一。
      verifiedConditions: confirmed,
    });
  };

  return (
    <li
      className="rounded border border-slate-200 px-3 py-2 text-sm"
      data-testid="setplay-row"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="font-mono">{recipe}</span>
          {/* meaty は N(持続番号)、gap は G(最終 active が起き上がりの G フレーム前)を表示。S は非表示のまま。
              M47-04: 繋ぎだけは残り F、安全飛びは種類と残り F を表示する。 */}
          <span className="ml-2 text-xs text-blue-700" data-testid="setplay-frame-label">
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
        </div>
        <div className="flex items-center gap-2">
          {alreadyAdopted ? (
            <span
              className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-500"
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
                className="rounded bg-blue-600 px-2 py-1 text-xs text-white hover:bg-blue-700"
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
              className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              {t("setplay.reject")}
            </button>
          )}
        </div>
      </div>

      {editing && !alreadyAdopted && (
        <div className="mt-2 space-y-1">
          <label className="block text-xs text-slate-600">
            {t("setplay.adoptNameLabel")}
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameEdited(true);
              }}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm"
              aria-label={t("setplay.adoptNameLabel")}
            />
          </label>
          {/* M47-04(A5): 安全飛びの採用ではジャンプから出す技を選ぶ(「技を出さない」も可)。 */}
          {isSafeJump && (
            <label className="block text-xs text-slate-600">
              {t("setplay.safeJumpAttackLabel")}
              <select
                value={jumpAttackId ?? ""}
                onChange={(e) => {
                  const id = e.target.value === "" ? null : Number(e.target.value);
                  setJumpAttackId(id);
                  if (!nameEdited) setName(safeJumpNameFor(id));
                }}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm"
                aria-label={t("setplay.safeJumpAttackLabel")}
                data-testid="setplay-safe-jump-attack"
              >
                <option value="">{t("setplay.safeJumpJumpOnly")}</option>
                {jumpAttackCandidates.map((m) => (
                  <option key={m.id} value={m.id}>
                    {displayName(m.id, m.code)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {cannotSaveSafeJump && (
            <p className="text-xs text-red-600" data-testid="setplay-safe-jump-no-jump-forward">
              {t("setplay.safeJumpNoJumpForward")}
            </p>
          )}
          {/* M19-03 §4.5: 「確認できた条件」。既定は全て未チェックで、チェックせずに
              採用できる。成立(ok)のみを記録し、不成立と note はここでは扱わない。
              M19-07 追補: 項目10(コンボ詳細の「成立条件を編集」)と同じ 2×2 グリッドへ
              統一した。fieldset の testid は既存契約のため据え置く。 */}
          <VerifiedConditionsField
            value={confirmed}
            onChange={setConfirmed}
            testIdPrefix="setplay-confirmed"
            fieldsetTestId="setplay-confirmed-conditions"
          />
          {duplicate && (
            <p className="text-xs text-red-600">{t("setplay.adoptDuplicate")}</p>
          )}
          {createMutation.isError && !duplicate && (
            <p className="text-xs text-red-600">{t("setplay.adoptError")}</p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={confirmAdopt}
              disabled={createMutation.isPending || name.trim() === "" || cannotSaveSafeJump}
              data-testid="setplay-adopt-save"
              className="rounded bg-blue-600 px-2 py-1 text-xs text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {t("setplay.adoptSave")}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-700"
            >
              {t("setplay.adoptCancel")}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
