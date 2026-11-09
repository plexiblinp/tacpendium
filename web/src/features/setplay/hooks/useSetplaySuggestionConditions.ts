import { useState } from "react";

import type { GetSuggestionsParams } from "../api/setplayApi";
import { parseIntInRange } from "../suggestionInput";
import {
  DEFAULT_TARGET_TYPES,
  FILLER_REMAIN_DEFAULT,
  FILLER_REMAIN_MIN,
  GAP_G_MAX,
  GAP_G_MIN,
  SETPLAY_DEFAULT_LIMIT,
  type SetplayMode,
  type SetplaySort,
  type SetplayTargetType,
} from "../types";

/**
 * セットプレイ自動提案の条件(まだ適用していない欄の値)を持つ。
 * 欄の文字列 ・解釈した数値 ・いまのモードで押せるか ・提案の API へ渡す条件の組み立てを返す。
 */
export function useSetplaySuggestionConditions() {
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

  return {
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
    showPicker,
    setShowPicker,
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
    approachOnly,
    setApproachOnly,
    blockSafeOnly,
    setBlockSafeOnly,
    chainCancelOnly,
    setChainCancelOnly,
    buildParams,
    usingSpecificMove,
    isGap,
    isFiller,
    nMaxBelowMin,
    gMaxBelowMin,
    currentModeFieldsValid,
  };
}

/** 条件のフックが返すもの(条件パネルの部品へそのまま渡す)。 */
export type SetplaySuggestionConditions = ReturnType<typeof useSetplaySuggestionConditions>;
