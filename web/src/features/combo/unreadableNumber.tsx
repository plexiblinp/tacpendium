// ★M65-01(VAL-C27): コンボの編集画面の数値欄に「数として読めない中身」が残っているかを覚える。
//
// ★なぜ要るか——`<input type="number">` に「-」「.」「1-」だけ等が残ると、ブラウザは
//   `value === ""` を渡し(`validity.badInput` が真)、`parseOptInt` ／ `parseOptFloat` は空(null)と
//   区別できない。⇒ 画面に「-」が見えたまま空で保存されていた(followup
//   `combo-editor-number-badinput-saved-as-empty`)。
// ★★拾う口は `onInput` である(`onChange` ではない)。React の onChange は値が変わらないと発火しない——
//   空の欄に「-」を打っても値は `""` のままなので、onChange では拾えない。onInput はネイティブの
//   input イベントごとに必ず呼ばれる。
// ★保存の流れ(comboEditorSaveFlow.ts の onSave)は、この集合が空でなければ要求を送らずに止める。
import { createContext, useContext, useEffect, useMemo, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { VAL_C27_UNREADABLE_NUMBER } from "@/constants/api-error";
import type { Translate } from "@/lib/translate";

import type { ValidationIssue } from "./types";

/**
 * 対象の数値欄＝`parseOptInt` ／ `parseOptFloat` を通る 9 欄(comboEditorPayload.ts)。
 * ★名前は保存の本文の欄名と同じ(誤りの一覧の欄名 ・タブの振り分けが同じ値を見る)。
 */
export const UNREADABLE_NUMBER_FIELDS = [
  "damage",
  "knockdownAdvantage",
  "driveAvailableAtStart",
  "saAvailableAtStart",
  "startPositionMass",
  "carryDistanceMass",
  "driveDamage",
  "saGaugeConsumed",
  "driveGaugeConsumed",
] as const;

export type NumericFieldKey = (typeof UNREADABLE_NUMBER_FIELDS)[number];

/** 誤りの文面のキー(5 言語)。 */
export const UNREADABLE_NUMBER_MESSAGE_KEY = `errors.val.${VAL_C27_UNREADABLE_NUMBER}`;

interface UnreadableNumberContextValue {
  unreadable: ReadonlySet<NumericFieldKey>;
  report: (key: NumericFieldKey, unreadable: boolean) => void;
}

const UnreadableNumberContext = createContext<UnreadableNumberContextValue | null>(null);

export function UnreadableNumberProvider({
  value,
  children,
}: {
  value: UnreadableNumberContextValue;
  children: ReactNode;
}) {
  return <UnreadableNumberContext.Provider value={value}>{children}</UnreadableNumberContext.Provider>;
}

/** 入力イベントの対象が数として読めない中身を持っているか。 */
export function isUnreadableNumberInput(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.validity.badInput;
}

/**
 * 1 つの数値欄の口。`onInput` を `<input>`(または input を 1 つだけ包む要素。input イベントは泡立つ)へ渡し、
 * `error` があれば欄の近くに出す。★包む形は MassPercentInput のため——同部品の props は破壊確認のテストが
 * 完全一致で固定しており(区分の口を足させない)、口を足さずに拾う。
 *
 * - 値(state)が空でなくなったら覚えを消す(区分のボタン ・離れたときの補完など、外から値が入った場合)。
 *   値が入っている欄は読めない中身を持てない。
 * - 欄が消えたら(その場の編集の切り替え等)覚えを消す。消えた欄の中身は残らないため。
 * - Provider の外(コンボの編集画面以外)・`key` が無いときは何もしない。
 * ★`report` は同一性が変わらない関数であること(変わると下の後始末が毎回走り、覚えが消える)。
 */
export function useUnreadableNumberField(key: NumericFieldKey | undefined, value: string) {
  const ctx = useContext(UnreadableNumberContext);
  const { t } = useTranslation();
  const report = key === undefined ? undefined : ctx?.report;
  const flagged = key !== undefined && (ctx?.unreadable.has(key) ?? false);
  useEffect(() => {
    if (key !== undefined && flagged && value !== "") report?.(key, false);
  }, [flagged, value, key, report]);
  useEffect(
    () => () => {
      if (key !== undefined) report?.(key, false);
    },
    [key, report],
  );
  return useMemo(
    () => ({
      onInput: (e: FormEvent<HTMLElement>) => {
        if (key !== undefined) report?.(key, isUnreadableNumberInput(e.target));
      },
      error: flagged ? t(UNREADABLE_NUMBER_MESSAGE_KEY) : undefined,
      invalid: flagged,
    }),
    [report, key, flagged, t],
  );
}

/**
 * 保存の前に止める誤り(VAL-C27)を、欄の並び(UNREADABLE_NUMBER_FIELDS)の順で 1 欄 1 件にする。
 * ★field は保存の本文の欄名のまま(誤りの一覧の欄名 ・タブの振り分けが同じ値を見る)。
 */
export function unreadableNumberIssues(
  unreadable: ReadonlySet<string>,
  t: Translate,
): ValidationIssue[] {
  return UNREADABLE_NUMBER_FIELDS.filter((f) => unreadable.has(f)).map((field) => ({
    code: VAL_C27_UNREADABLE_NUMBER,
    severity: "error" as const,
    field,
    message: t(UNREADABLE_NUMBER_MESSAGE_KEY),
  }));
}
