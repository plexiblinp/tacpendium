import { useId, useState } from "react";

import type { GetSuggestionsParams } from "../api/setplayApi";
import { SAFE_JUMP_KINDS, type SafeJumpKind, type SafeJumpValues } from "../safeJump";
import { parseIntInRange } from "../suggestionInput";
import {
  DEFAULT_TARGET_TYPES,
  FILLER_REMAIN_DEFAULT,
  FILLER_REMAIN_MIN,
  GAP_G_MAX,
  GAP_G_MIN,
  SETPLAY_DEFAULT_LIMIT,
  SETPLAY_UI_MODE_SAFE_JUMP,
  type SetplayMode,
  type SetplaySort,
  type SetplayTargetType,
  type SetplayUiMode,
} from "../types";

/** 当てる技の選び方(M54-02。SP の「種類で選ぶ ／ 1 つの技を指定」)。 */
export type SetplayTargetMode = "types" | "move";
export const TARGET_MODE_TYPES: SetplayTargetMode = "types";
export const TARGET_MODE_MOVE: SetplayTargetMode = "move";

/**
 * 条件の既定値(M54-02)。欄の初期値と「条件をリセット」が同じ値を使う(既定を 1 か所に持つ)。
 * ★モードは含めない＝リセットはモードを保つ(開発者の決定＝指示書 §9.4-2 (a))。
 */
export const SETPLAY_CONDITION_DEFAULTS = {
  nMinText: "1",
  nMaxText: "", // 空欄 = 上限なし(meaty のみ)。
  sort: "n" as SetplaySort,
  includeZeroDamage: false,
  targetMode: TARGET_MODE_TYPES,
  gMinText: String(GAP_G_MIN),
  gMaxText: String(GAP_G_MAX),
  remainText: String(FILLER_REMAIN_DEFAULT),
} as const;

/** 「提案を出す」の上にまとめて出す欄の誤り(M54-02)。`fieldId` はフォーカスで移る先。 */
export interface SetplayFormError {
  code: SetplayFormErrorCode;
  messageKey: string;
  fieldId: string;
}

export type SetplayFormErrorCode =
  | "nMinInvalid"
  | "nMaxInvalid"
  | "nMaxBelowMin"
  | "gapRangeInvalid"
  | "gapMaxBelowMin"
  | "fillerRemainRequired"
  | "targetTypesRequired";

/** 「提案を出す」を押せない理由(M54-02)。 */
export type SetplaySubmitBlockReason =
  | "running"
  | "targetMoveRequired"
  | "targetTypesRequired"
  | "fieldErrors"
  | "safeJumpUnavailable";

/**
 * セットプレイ自動提案の条件(まだ適用していない欄の値)を持つ。
 * 欄の文字列 ・解釈した数値 ・いまのモードで押せるか ・提案の API へ渡す条件の組み立てを返す。
 *
 * M54-01: 安全飛びの値(キャラの custom_states.safe_jump)を受け取り、安全飛びのモードで
 * 「提案を出す」を押したときの remain に使う。
 */
export function useSetplaySuggestionConditions(safeJumpValues: SafeJumpValues | null) {
  // M54-02: 誤りのまとめから欄へフォーカスで移るための id(同じ画面に 2 つ描いても重ならない)。
  const idBase = useId();
  const fieldIds = {
    nMin: `${idBase}-n-min`,
    nMax: `${idBase}-n-max`,
    gMin: `${idBase}-g-min`,
    gMax: `${idBase}-g-max`,
    remain: `${idBase}-remain`,
    targetTypes: `${idBase}-target-types`,
  };
  // 条件(未適用)。適用は「提案を出す」で applied へ確定する(#1)。
  // ★M47-04 追補②(開発者の手動確認): 数値の欄は文字列のまま持つ。数値で持つと空にした瞬間に
  //   最小値へ戻り、別の数を打つのに手間がかかった(調整後の有利の欄と同じ直し方)。
  //   欄が正しい値でない間は、そのモードの「提案を出す」を押せない。
  const [nMinText, setNMinText] = useState<string>(SETPLAY_CONDITION_DEFAULTS.nMinText);
  const [nMaxText, setNMaxText] = useState<string>(SETPLAY_CONDITION_DEFAULTS.nMaxText);
  const nMin = parseIntInRange(nMinText, 1);
  // 空欄は 0(= 上限なし。API へ n_max を送らない値)。数字以外・小数は null(押せない)。
  const nMax = nMaxText.trim() === "" ? 0 : parseIntInRange(nMaxText, 0);
  const [sort, setSort] = useState<SetplaySort>(SETPLAY_CONDITION_DEFAULTS.sort);
  const [selectedTypes, setSelectedTypes] = useState<Set<SetplayTargetType>>(
    () => new Set(DEFAULT_TARGET_TYPES),
  );
  const [includeZeroDamage, setIncludeZeroDamage] = useState<boolean>(
    SETPLAY_CONDITION_DEFAULTS.includeZeroDamage,
  );
  const [targetMoveId, setTargetMoveId] = useState<number | null>(null);
  // M54-02: 当てる技の選び方。選んだ側の欄だけを出す。
  // 「種類で選ぶ」へ戻すと選んだ技は外す(SP と同じ。種類のチェックは保つ)。
  const [targetMode, setTargetModeState] = useState<SetplayTargetMode>(
    SETPLAY_CONDITION_DEFAULTS.targetMode,
  );
  const setTargetMode = (next: SetplayTargetMode) => {
    setTargetModeState(next);
    if (next === TARGET_MODE_TYPES) setTargetMoveId(null);
  };
  // モード(重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び)と gap の G 範囲(§4.4)。
  // ★M54-01: 画面のモードであり、安全飛び("safe_jump")は API の mode ではない。
  //   API へ渡すときだけ buildParams が filler へ写す。
  const [mode, setMode] = useState<SetplayUiMode>("meaty");
  const [gMinText, setGMinText] = useState<string>(SETPLAY_CONDITION_DEFAULTS.gMinText);
  const [gMaxText, setGMaxText] = useState<string>(SETPLAY_CONDITION_DEFAULTS.gMaxText);
  const gMin = parseIntInRange(gMinText, GAP_G_MIN, GAP_G_MAX);
  const gMax = parseIntInRange(gMaxText, GAP_G_MIN, GAP_G_MAX);
  // M47-04: 有利調整(filler)の「調整後の有利」X。欄の文字列のまま持つ。
  // ★M47-04 追補(開発者の手動確認): 数値で持つと空にした瞬間に 0 へ戻り、「63」を打つのに
  //   0 を避けて打つ手間がかかった。⇒ 空欄を許し、0 以上の整数のときだけ数値として採る。
  const [remainText, setRemainText] = useState<string>(SETPLAY_CONDITION_DEFAULTS.remainText);
  const remain = parseIntInRange(remainText, FILLER_REMAIN_MIN);
  // M54-01: 安全飛びのモードで選んだ種類。選んでいない ・選んだ種類に値が無いときは、
  // 値のある最初の種類(5F → 6F → 真の順)を使う(推測: 既定は値のある最初の種類)。
  const [safeJumpPick, setSafeJumpPick] = useState<SafeJumpKind | null>(null);
  const safeJumpKind: SafeJumpKind | null =
    safeJumpPick != null && safeJumpValues?.[safeJumpPick] != null
      ? safeJumpPick
      : (SAFE_JUMP_KINDS.find((k) => safeJumpValues?.[k] != null) ?? null);
  const safeJumpValue = safeJumpKind != null ? (safeJumpValues?.[safeJumpKind] ?? null) : null;
  // M47-05: 結果の行の絞り込み(既定 OFF)。サーバが絞り、件数(totalFound)も絞った後の数になる。
  const [approachOnly, setApproachOnly] = useState(false);
  const [blockSafeOnly, setBlockSafeOnly] = useState(false);
  const [chainCancelOnly, setChainCancelOnly] = useState(false);

  const toggleType = (type: SetplayTargetType) => {
    setSelectedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const isSafeJump = mode === SETPLAY_UI_MODE_SAFE_JUMP;
  const apiMode: SetplayMode = mode === SETPLAY_UI_MODE_SAFE_JUMP ? "filler" : mode;

  const buildParams = (overrides: Partial<GetSuggestionsParams> = {}): GetSuggestionsParams => ({
    // 使っていないモードの欄が正しくなくても送る値は要るため、既定値で埋める
    // (そのモードでは API が読まない＝n_min・n_max は meaty、g_* は gap だけが使う)。
    nMin: nMin ?? 1,
    nMax: nMax ?? 0,
    sort,
    targetTypes: Array.from(selectedTypes),
    includeZeroDamage,
    targetMoveId,
    // M54-01: 安全飛びのモードは計算へ渡すときだけ有利調整(filler)へ写す(安全飛びの計算は
    // 「繋ぎだけ」を remain＝その種類の値で呼ぶだけ＝M47-04)。
    mode: apiMode,
    gMin: gMin ?? GAP_G_MIN,
    gMax: gMax ?? GAP_G_MAX,
    limit: SETPLAY_DEFAULT_LIMIT,
    ...(mode === "filler" && remain != null ? { remain } : {}),
    ...(isSafeJump && safeJumpValue != null ? { remain: safeJumpValue } : {}),
    // M47-05: 絞り込み。ガード時 0F 以上は重ねるモードだけ(他のモードでは欄を出さず、送らない)。
    // M47-05 追補②: 安全飛びは採用すると前ジャンプが入る＝それ自体が接近である。
    // ⇒ 安全飛びの計算には「接近を含む提案だけ」を掛けない(✓ の状態は変えない)。
    approachOnly: isSafeJump ? false : approachOnly,
    blockSafeOnly: blockSafeOnly && (overrides.mode ?? mode) === "meaty",
    chainCancelOnly,
    ...overrides,
  });

  const isGap = mode === "gap";
  const isFiller = mode === "filler";
  // M47-04 ・M54-01: 有利調整と安全飛びは当てる技を持たない(繋ぎだけの計算)。
  const hasTarget = !isFiller && !isSafeJump;
  // M54-02: 「1 つの技を指定」で技が未選択なら押せない(隠れた種類で計算しない＝SP の S7 レビュー 中-1)。
  const targetMoveRequired = hasTarget && targetMode === TARGET_MODE_MOVE && targetMoveId == null;
  // M54-02: 「種類で選ぶ」で種類が 0 個なら押せない(空の種類はサーバが既定の種別へ戻すため、
  // 押した条件と違う結果になる＝SP の S5)。
  const targetTypesRequired =
    hasTarget && targetMode === TARGET_MODE_TYPES && selectedTypes.size === 0;
  // 最小 > 最大(重ねる＝最大が 0〔上限なし〕以外で最大 < 最小 ／ 汚連携＝最大 < 最小)。
  // 受理帯が空になり結果は必ず 0 件のため、押せなくする(M47-04 追補④・開発者の依頼)。
  const nMaxBelowMin = nMin != null && nMax != null && nMax > 0 && nMax < nMin;
  const gMaxBelowMin = gMin != null && gMax != null && gMax < gMin;
  // ★M54-02: 「提案を出す」を押せるかは submitBlockReasons(下)の 1 本で決める
  //   (旧の currentModeFieldsValid と、特定の技を選んでいるかの usingSpecificMove は撤去した。
  //   いまのモードの数値の欄の誤りは formErrors、安全飛びの値の有無は safeJumpUnavailable が持つ)。

  // M54-02: いまのモードの欄の誤り(誤りのまとめに出す。欄の直下の表示も残す＝§9.4-3 (b))。
  const formErrors: SetplayFormError[] = [];
  if (hasTarget && targetTypesRequired) {
    formErrors.push({
      code: "targetTypesRequired",
      messageKey: "setplay.targetTypesRequired",
      fieldId: fieldIds.targetTypes,
    });
  }
  if (isFiller && remain == null) {
    formErrors.push({
      code: "fillerRemainRequired",
      messageKey: "setplay.fillerRemainRequired",
      fieldId: fieldIds.remain,
    });
  }
  if (isGap) {
    if (gMin == null || gMax == null) {
      formErrors.push({
        code: "gapRangeInvalid",
        messageKey: "setplay.gapRangeInvalid",
        fieldId: gMin == null ? fieldIds.gMin : fieldIds.gMax,
      });
    }
    if (gMaxBelowMin) {
      formErrors.push({
        code: "gapMaxBelowMin",
        messageKey: "setplay.gapMaxBelowMinHint",
        fieldId: fieldIds.gMax,
      });
    }
  }
  if (mode === "meaty") {
    if (nMin == null) {
      formErrors.push({ code: "nMinInvalid", messageKey: "setplay.nMinInvalid", fieldId: fieldIds.nMin });
    }
    if (nMax == null) {
      formErrors.push({ code: "nMaxInvalid", messageKey: "setplay.nMaxInvalid", fieldId: fieldIds.nMax });
    }
    if (nMaxBelowMin) {
      formErrors.push({
        code: "nMaxBelowMin",
        messageKey: "setplay.nMaxBelowMinHint",
        fieldId: fieldIds.nMax,
      });
    }
  }

  /**
   * 「提案を出す」を押せない理由(M54-02)。空なら押せる。
   * @param running 計算中か(計算中は押せない＝SP の形。開発者が §3.3-2 で選んだ)
   */
  const submitBlockReasons = (running: boolean): SetplaySubmitBlockReason[] => {
    const reasons: SetplaySubmitBlockReason[] = [];
    if (running) reasons.push("running");
    if (targetMoveRequired) reasons.push("targetMoveRequired");
    if (targetTypesRequired) reasons.push("targetTypesRequired");
    if (formErrors.some((e) => e.code !== "targetTypesRequired")) reasons.push("fieldErrors");
    if (isSafeJump && safeJumpValue == null) reasons.push("safeJumpUnavailable");
    return reasons;
  };

  /**
   * 条件を既定へ戻す(M54-02)。★モードは保つ(開発者の決定＝§9.4-2 (a))。
   * 選び方は「種類で選ぶ」へ、安全飛びの種類は既定(値のある最初の種類)へ戻す。
   */
  const reset = () => {
    setNMinText(SETPLAY_CONDITION_DEFAULTS.nMinText);
    setNMaxText(SETPLAY_CONDITION_DEFAULTS.nMaxText);
    setSort(SETPLAY_CONDITION_DEFAULTS.sort);
    setSelectedTypes(new Set(DEFAULT_TARGET_TYPES));
    setIncludeZeroDamage(SETPLAY_CONDITION_DEFAULTS.includeZeroDamage);
    setTargetMoveId(null);
    setTargetModeState(SETPLAY_CONDITION_DEFAULTS.targetMode);
    setGMinText(SETPLAY_CONDITION_DEFAULTS.gMinText);
    setGMaxText(SETPLAY_CONDITION_DEFAULTS.gMaxText);
    setRemainText(SETPLAY_CONDITION_DEFAULTS.remainText);
    setSafeJumpPick(null);
    setApproachOnly(false);
    setBlockSafeOnly(false);
    setChainCancelOnly(false);
  };

  return {
    fieldIds,
    targetMode,
    setTargetMode,
    hasTarget,
    targetMoveRequired,
    targetTypesRequired,
    formErrors,
    submitBlockReasons,
    reset,
    nMinText,
    setNMinText,
    nMaxText,
    setNMaxText,
    nMin,
    nMax,
    sort,
    setSort,
    selectedTypes,
    toggleType,
    includeZeroDamage,
    setIncludeZeroDamage,
    targetMoveId,
    setTargetMoveId,
    mode,
    setMode,
    gMinText,
    setGMinText,
    gMaxText,
    setGMaxText,
    gMin,
    gMax,
    remainText,
    setRemainText,
    remain,
    safeJumpKind,
    safeJumpValue,
    setSafeJumpPick,
    approachOnly,
    setApproachOnly,
    blockSafeOnly,
    setBlockSafeOnly,
    chainCancelOnly,
    setChainCancelOnly,
    buildParams,
    isGap,
    isFiller,
    isSafeJump,
    nMaxBelowMin,
    gMaxBelowMin,
  };
}

/** 条件のフックが返すもの(条件パネルの部品へそのまま渡す)。 */
export type SetplaySuggestionConditions = ReturnType<typeof useSetplaySuggestionConditions>;
