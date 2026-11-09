import { z } from "zod";

// ★★M53-08: zod 4 の既定の文言を、zod 3 の既定の文言へ戻す。
//
// zod 4 は既定の英語の文言を変えた(例＝"Expected number, received string" →
// "Invalid input: expected number, received string")。本アプリでは、`{ error }` を
// 明示していない規則の文言が ValidationDisplay にそのまま出る(ComboEditor.onSave が
// issue の message を渡す)。⇒ 上げただけでは、画面の文言が黙って変わる。
//
// ★方針＝上げる前(zod 3.25.76)の振る舞いを保つ(指示書 §4.2)。表のテストが固めている:
//   features/combo/schema.behavior.test.ts ／ features/tag/hooks/tagFormSchema.behavior.test.ts
// ★本アプリの 2 つのスキーマが使う issue の種類だけを写す。写していない種類は
//   undefined を返し、zod 4 の既定の文言に任せる(使っていない書き方の文言を推測で作らない)。
// ★`{ error }` を明示した規則には効かない(zod 4 の優先順位＝スキーマの error ＞ 本関数)。
// ★文言を変える・訳す(locale へ出す)のは本サブの射程ではない(指示書 §1.3)。
//
// 推測: zod 3 の文言は zod 3.25.76 の v3 の en の error map(locales/en.js)から写した。
//   実際に出ていた値は表のテストが逐語で固めている。

type Issue = z.core.$ZodRawIssue;

/** zod 3 の `getParsedType` が返していた型の名前(本アプリで出うるものだけ)。 */
function v3ReceivedType(input: unknown): string {
  if (input === undefined) return "undefined";
  if (input === null) return "null";
  if (Array.isArray(input)) return "array";
  if (typeof input === "number" && Number.isNaN(input)) return "nan";
  return typeof input;
}

/**
 * zod 3 の既定の文言を返す。写していない issue の種類は undefined(zod 4 の既定に任せる)。
 * `z.config({ customError })` へ渡す。
 */
export function zodV3DefaultMessage(issue: Issue): string | undefined {
  switch (issue.code) {
    case "invalid_type": {
      // ★±Infinity は zod 3 では z.number() を通っていた(文言の前例が無い)。
      //   ⇒ zod 4 の既定("… received Infinity")に任せる(開発者の決定 2026-10-31・M53-08)。
      if (typeof issue.input === "number" && !Number.isFinite(issue.input) && !Number.isNaN(issue.input)) {
        return undefined;
      }
      const received = v3ReceivedType(issue.input);
      if (received === "undefined") return "Required";
      return `Expected ${issue.expected}, received ${received}`;
    }
    case "too_small": {
      if (issue.origin === "string") {
        return `String must contain ${issue.inclusive ? "at least" : "over"} ${issue.minimum} character(s)`;
      }
      if (issue.origin === "number") {
        return `Number must be ${issue.inclusive ? "greater than or equal to " : "greater than "}${issue.minimum}`;
      }
      return undefined;
    }
    case "too_big": {
      if (issue.origin === "string") {
        return `String must contain ${issue.inclusive ? "at most" : "under"} ${issue.maximum} character(s)`;
      }
      if (issue.origin === "number") {
        return `Number must be ${issue.inclusive ? "less than or equal to " : "less than "}${issue.maximum}`;
      }
      return undefined;
    }
    case "invalid_value": {
      if (issue.values.length === 1) {
        return `Invalid literal value, expected ${JSON.stringify(issue.values[0])}`;
      }
      return undefined;
    }
    default:
      return undefined;
  }
}

// ★読み込んだ時点で効かせる。⇒ 読み込むのは入口の 2 か所＝src/main.tsx(アプリ)と
//   src/test/setup-zod-messages.ts(Vitest の setupFiles)。
//   ★スキーマのファイル(features/combo/schema.ts ・features/tag/hooks/useTagFormDialog.ts)からは
//     読み込まない——useTagFormDialog.ts は行番号で引かれている(DES-006 ・TagManagementPage の
//     「useTagFormDialog.ts:57-58」)。import を足すと行がずれ、その記述が失効する。
//   何度呼んでも同じ設定になる(上書き)。
z.config({ customError: zodV3DefaultMessage });
