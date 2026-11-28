/**
 * ★★M56-05(決定 A): コンボ一覧のその場の編集で直せる欄。
 *
 * 出す 9 項目＝ダメージ ・有利フレーム ・コンボ開始時のドライブ残量 ・コンボ開始時の SA 残量 ・始動位置 ・
 * ヒット種別 ・メモ ・キャラ固有状態 ・レシピ。ほかの欄は専用画面(［全部の項目を編集］)で直す。
 *
 * 誤り(ValidationIssue)の `field` がここで直せる欄かを見るために使う(直せない欄の誤りには
 * 「ここでは直せません」を添える＝§9.4-2 の決定)。★保存の本文で出さない欄を保つ表は
 * comboEditorPayload.ts の `INLINE_HIDDEN_PAYLOAD_KEYS`。
 */
const INLINE_EDITABLE_FIELDS: ReadonlySet<string> = new Set([
  "damage",
  "knockdownAdvantage",
  "driveAvailableAtStart",
  "saAvailableAtStart",
  "position",
  "startPositionMass",
  "hitType",
  "memo",
  "situation",
  "customStates",
  "steps",
  "starterMoveId",
]);

const INLINE_EDITABLE_FIELD_PREFIXES = [
  "steps[",
  "steps.",
  "customStates[",
  "customStates.",
  "situation.",
] as const;

/**
 * 誤りの欄が、その場の編集で直せるか。★欄の無い誤り(コンボ全体の重複など)は直せるものとして扱う
 * (どの欄にも結び付かず、専用画面へ行っても同じだから)。
 */
export function isInlineEditableIssueField(field: string | null | undefined): boolean {
  if (!field) return true;
  return (
    INLINE_EDITABLE_FIELDS.has(field) ||
    INLINE_EDITABLE_FIELD_PREFIXES.some((p) => field.startsWith(p))
  );
}
