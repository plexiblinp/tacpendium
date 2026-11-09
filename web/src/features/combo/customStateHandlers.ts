import type { BasicFieldsValue, SetBasicField } from "./basicFieldsValue";
import {
  isDefaultIntValue,
  isIntStateValue,
  normalizeIntValue,
  type CustomStateDef,
  type CustomStateValue,
  type IntStateValue,
} from "./customStates";

/**
 * キャラ固有状態の付与値を更新する手続きを組む(state を持たない。描画のたびに組み直す)。
 */
export function createCustomStateHandlers(value: BasicFieldsValue, set: SetBasicField) {
  // 付与値の 1 件更新。undefined を渡すとそのキーを削除する(= 既定値扱い)。
  const setCustomState = (code: string, v: CustomStateValue | undefined) => {
    const next = { ...value.customStates };
    if (v === undefined) {
      delete next[code];
    } else {
      next[code] = v;
    }
    set("customStates", next);
  };

  // M16-07: int state の現在値を編集用ペア { start_min?, end? } へ読み出す。
  //   構造化 = そのまま / 旧スカラ(number)= ②(end) へ写像 / 未付与 = 空。
  //   欠損フィールドは空欄として表示する(既存の「空欄 = 既定」UX を踏襲)。
  const readIntPair = (raw: CustomStateValue | undefined): IntStateValue => {
    if (isIntStateValue(raw)) {
      return {
        ...(raw.start_min != null ? { start_min: raw.start_min } : {}),
        ...(raw.end != null ? { end: raw.end } : {}),
      };
    }
    if (typeof raw === "number") return { end: raw };
    return {};
  };

  // M16-07: int state の ①start_min / ②end の片側を更新する。
  //   空文字は当該フィールド削除。整数化 + min/max クランプ。
  //   ★M31-05: 正規化後が既定(両者 min)なら state ごと削除する(旧: 両フィールドが空のときだけ削除)。
  const setIntField = (def: CustomStateDef, which: keyof IntStateValue, rawStr: string) => {
    const min = def.value_definition?.min ?? 0;
    const max = def.value_definition?.max;
    const nextPair: IntStateValue = readIntPair(value.customStates[def.code]);
    if (rawStr === "") {
      delete nextPair[which];
    } else {
      let n = Math.trunc(Number(rawStr));
      if (!Number.isFinite(n)) return;
      if (n < min) n = min;
      if (max != null && n > max) n = max;
      nextPair[which] = n;
    }
    // ★★M31-05(レビュー 中-3): 両フィールドが既定(min)なら、キーごと消す。
    //   ⇒ 保存内容は元から同じ(buildSituation が isDefaultIntValue を落とす)が、
    //     離脱ガード(formDirtyKey)は基本情報の生の値を見るため、既定値を書くと dirty になる。
    //   ★options 付き state は既定(「なし」)を選択済みとして見せるため、利用者が確認のつもりで
    //     「なし」を押しただけで確認ダイアログが出ていた。
    if (isDefaultIntValue(normalizeIntValue(nextPair, def), def)) {
      setCustomState(def.code, undefined);
    } else {
      setCustomState(def.code, nextPair);
    }
  };

  // ★★M31-05 追補: single_value の int state を 1 つの値として更新する。
  //   ⇒ 格納形は `{start_min, end}` のままで、両方へ同じ値を書く(形を分岐させない)。
  //   ★空文字・既定値のときはキーごと消す(setIntField と同じ流儀)。
  const setSingleIntField = (def: CustomStateDef, rawStr: string) => {
    const min = def.value_definition?.min ?? 0;
    const max = def.value_definition?.max;
    if (rawStr === "") {
      setCustomState(def.code, undefined);
      return;
    }
    let n = Math.trunc(Number(rawStr));
    if (!Number.isFinite(n)) return;
    if (n < min) n = min;
    if (max != null && n > max) n = max;
    if (n === min) {
      setCustomState(def.code, undefined);
      return;
    }
    setCustomState(def.code, { start_min: n, end: n });
  };

  return { setCustomState, readIntPair, setIntField, setSingleIntField };
}

/** `createCustomStateHandlers` が返すもの。 */
export type CustomStateHandlers = ReturnType<typeof createCustomStateHandlers>;
