// ★★M59-01: コンボ一覧の簡易登録(表の先頭の登録の面)で入れた値を、［詳細登録］で
//   専用の新規登録画面(`/combos/new?character=<対象キャラ>`)へ引き継ぐ。
//
// ★渡し方は遷移の state(`location.state`)である(開発者の決定 2026-11-18 の 1)。
//   ブラウザストレージは使わない(台帳に足さない＝AGENTS.md §10.X)。⇒ 再読込をまたいでは引き継がない。
// ★受け取った新規登録画面は、開いた直後から未保存の変更として扱う(同 2)。基準値の作りは
//   useComboEditorDirtyGuard の `startUnsaved`。
// ★送る側(簡易登録の面＝ComboEditor の inline の新規)と受ける側(ComboEditorPage)は同じ型
//   (`BasicFieldsValue` ・`Step`)を使う。⇒ 写し替えは要らない。
// 推測: 型 ・関数 ・ファイルの名前は指示書 §9.2 の「推測で進めてよい事項」で置いた。

import type { BasicFieldsValue } from "./basicFieldsValue";
import { initialBasic } from "./comboEditorForm";
import type { Step } from "./types";

/** state の目印。ほかの画面の state と取り違えないため。 */
export const QUICK_CREATE_CARRY_KIND = "quickCreateCarry";

/**
 * `BasicFieldsValue` の全欄の扱い(E-954＝面の状態の型にある値は表にすべて載せる)。
 * - `carry`   ＝簡易登録の面に出している欄。値を引き継ぐ
 * - `default` ＝面に出していない欄。state が無いときの新規と同じ既定値(指示書 §4.2 ・§9.1)
 * - `context` ＝キャラ。`?character=` と同じときだけ受け取る(§4.2)
 * ★`satisfies` により、型に欄が増えたら分類しない限り型検査が赤になる。
 */
export const QUICK_CREATE_CARRY_FIELDS = {
  characterId: "context",
  isDraft: "carry",
  damage: "carry",
  knockdownAdvantage: "carry",
  driveAvailableAtStart: "carry",
  saAvailableAtStart: "carry",
  position: "carry",
  startPositionMass: "carry",
  hitType: "carry",
  customStates: "carry",
  memo: "carry",
  carryDistanceMass: "default",
  opponentStance: "default",
  opponentSize: "default",
  starterMeaty: "default",
  driveDamage: "default",
  saGaugeConsumed: "default",
  driveGaugeConsumed: "default",
  link: "default",
  videoPath: "default",
  imagePath: "default",
  tagIds: "default",
  okiOptions: "default",
  okiVerified: "default",
} as const satisfies Record<keyof BasicFieldsValue, "carry" | "default" | "context">;

type CarriedKey = {
  [K in keyof typeof QUICK_CREATE_CARRY_FIELDS]: (typeof QUICK_CREATE_CARRY_FIELDS)[K] extends "carry"
    ? K
    : never;
}[keyof typeof QUICK_CREATE_CARRY_FIELDS];

/** 引き継ぐ欄の名前(表の `carry` の行)。 */
export const QUICK_CREATE_CARRIED_KEYS = (
  Object.keys(QUICK_CREATE_CARRY_FIELDS) as (keyof BasicFieldsValue)[]
).filter((k) => QUICK_CREATE_CARRY_FIELDS[k] === "carry") as CarriedKey[];

/** 遷移の state に入れる値。送る側と受ける側で同じ型を使う。 */
export interface QuickCreateCarry {
  kind: typeof QUICK_CREATE_CARRY_KIND;
  characterId: number;
  basic: Pick<BasicFieldsValue, CarriedKey>;
  steps: Step[];
}

/** 簡易登録の面の値から、遷移の state に入れる値を作る。 */
export function buildQuickCreateCarry(basic: BasicFieldsValue, steps: Step[]): QuickCreateCarry {
  const carried = {} as Record<CarriedKey, unknown>;
  for (const key of QUICK_CREATE_CARRIED_KEYS) carried[key] = basic[key];
  return {
    kind: QUICK_CREATE_CARRY_KIND,
    characterId: basic.characterId,
    basic: carried as QuickCreateCarry["basic"],
    steps,
  };
}

/** 欄ごとの形の検査(state は履歴に残る外の値なので、形が崩れていれば受け取らない)。 */
const isString = (v: unknown): v is string => typeof v === "string";
const CARRIED_FIELD_CHECK: Record<CarriedKey, (v: unknown) => boolean> = {
  isDraft: (v) => typeof v === "boolean",
  damage: isString,
  knockdownAdvantage: isString,
  driveAvailableAtStart: isString,
  saAvailableAtStart: isString,
  position: isString,
  startPositionMass: isString,
  hitType: isString,
  customStates: (v) => typeof v === "object" && v !== null && !Array.isArray(v),
  memo: isString,
};

const isStep = (v: unknown): v is Step =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as { stepOrder?: unknown }).stepOrder === "number";

/**
 * 遷移の state から引き継ぎを読む。★キャラが `?character=` と違う ・目印が違う ・形が崩れているときは
 *   `undefined`(捨てて、今の新規として開く。推測で混ぜない＝指示書 §4.2)。
 */
export function readQuickCreateCarry(
  state: unknown,
  characterId: number | undefined,
): QuickCreateCarry | undefined {
  if (characterId == null) return undefined;
  if (typeof state !== "object" || state === null) return undefined;
  const s = state as Partial<QuickCreateCarry>;
  if (s.kind !== QUICK_CREATE_CARRY_KIND) return undefined;
  if (s.characterId !== characterId) return undefined;
  if (typeof s.basic !== "object" || s.basic === null) return undefined;
  if (!Array.isArray(s.steps) || !s.steps.every(isStep)) return undefined;
  const basic = s.basic as Record<string, unknown>;
  for (const key of QUICK_CREATE_CARRIED_KEYS) {
    if (!CARRIED_FIELD_CHECK[key](basic[key])) return undefined;
  }
  return s as QuickCreateCarry;
}

/**
 * 受け取った値からフォームの初期値を作る。★出していない欄は state が無いときの新規と同じ既定値
 *   (`initialBasic(undefined, …)`)。引き継ぐのは表の `carry` の欄だけである。
 */
export function applyQuickCreateCarry(carry: QuickCreateCarry): BasicFieldsValue {
  const base = initialBasic(undefined, carry.characterId);
  const next: BasicFieldsValue = { ...base };
  for (const key of QUICK_CREATE_CARRIED_KEYS) {
    (next as unknown as Record<string, unknown>)[key] = carry.basic[key];
  }
  return next;
}
