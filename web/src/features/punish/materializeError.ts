import i18next, { type TFunction } from "i18next";

import type { ValidationResult } from "@/features/combo/types";
import { translateApiErrorCode, translateValidationIssue } from "@/lib/api-error-message";

// ★★M31-01 レビュー(高-1): materialize の失敗理由を画面へ届ける。
//
// 着手前、確定反撃の 2 画面は `onError: () => toast.error("...失敗しました")` と書いて
// おり、**理由を捨てていた**。同じファイルの他のミューテーション(採用解除 / 非表示)は
// `e.message` を出しており、materialize だけが非対称だった。
//
// ★★M31-01 で materialize が VAL-C15(本登録の必須 4 欄)を通るようになったため、
//   400 は稀な異常系ではなくなった —— followup `required-fields-migration-burden` の
//   実測では、既存の本登録 83 件のうち 68 件が必須 4 欄のいずれかを空にしている
//   (`D-724`)。⇒ 理由が出ないと、利用者は「なぜ作れないのか」を知る手段が無い。
//   ★★M38-01(射程 3 / 追補2): **この 68 件は当時の必須 4 欄に対する数である。**
//     ⇒ `VAL-C15` は damage / knockdownAdvantage の **2 欄**になり、サーバが咎める
//       のもその 2 列だけである。★母数は減る方向であり、現在の件数は測っていない。
//     ★挙動(理由を捨てない)は正しいままである。⇒ 直す対象は数の解釈だけである。
//
// ★本関数は VAL コードで分岐しない。**検証エラー一般**を扱う——コードを名指しすると、
//   新しい VAL が足されたときに黙って素通りする。

// fetchJSON は失敗時に `HTTP <status>: <body>` という形の Error を投げる
// (web/src/lib/api-client.ts)。⇒ 本文はその後ろに素の JSON で入っている。
const HTTP_ERROR_PREFIX = /^HTTP \d+: /;

interface ErrorBody {
  error?: { code?: string; message?: string; details?: { validations?: ValidationResult } };
}

/**
 * materializeErrorMessage は materialize の失敗を利用者向けの 1 行にする。
 *
 * 検証エラー(400 + details.validations)なら各 issue の文面を並べ、
 * それ以外は元の message を返す(情報を捨てない)。★文面はコードに訳文が在れば訳文(M51-01)。
 */
export function materializeErrorMessage(err: unknown, t?: TFunction): string {
  return punishMutationErrorMessage(
    err,
    {
      plain: "punish.materialize.failed",
      withReason: "punish.materialize.failedWithReason",
    },
    t,
  );
}

/**
 * adoptErrorMessage は確定反撃の採用(POST /api/combo-punishes)の失敗を 1 行にする(M43-10)。
 * ★VAL-C17(パニッシュカウンター版でないコンボの採用)の理由を捨てない。
 */
export function adoptErrorMessage(err: unknown, t?: TFunction): string {
  return punishMutationErrorMessage(
    err,
    {
      plain: "punish.materialize.adoptFailed",
      withReason: "punish.materialize.adoptFailedWithReason",
    },
    t,
  );
}

// ★M55-01(followup `punish-tree-silent-mutation-errors`): 確定反撃サーチのツリーの残りの 4 操作
//   (隠す ・採否の記録 ・採否の解除 ・採用の解除)も、採用 ・変換と同じ形(理由つきのトースト)で失敗を出す。
//   ★以前は onError が無く、失敗しても画面に何も出なかった。

/** pruning(「確定反撃のない技なので隠す」＝POST /api/combo-punish-prunings)の失敗を 1 行にする。 */
export function pruneErrorMessage(err: unknown, t?: TFunction): string {
  return punishMutationErrorMessage(
    err,
    { plain: "punish.toast.pruneFailed", withReason: "punish.toast.pruneFailedWithReason" },
    t,
  );
}

/** 始動技の採否の記録(POST /api/combo-punish-starters)の失敗を 1 行にする。 */
export function verdictErrorMessage(err: unknown, t?: TFunction): string {
  return punishMutationErrorMessage(
    err,
    { plain: "punish.toast.verdictFailed", withReason: "punish.toast.verdictFailedWithReason" },
    t,
  );
}

/** 始動技の採否の解除(DELETE /api/combo-punish-starters)の失敗を 1 行にする。 */
export function verdictClearErrorMessage(err: unknown, t?: TFunction): string {
  return punishMutationErrorMessage(
    err,
    {
      plain: "punish.toast.verdictClearFailed",
      withReason: "punish.toast.verdictClearFailedWithReason",
    },
    t,
  );
}

/** 確定反撃の採用の解除(DELETE /api/combo-punishes)の失敗を 1 行にする。 */
export function unadoptErrorMessage(err: unknown, t?: TFunction): string {
  return punishMutationErrorMessage(
    err,
    { plain: "punish.toast.unadoptFailed", withReason: "punish.toast.unadoptFailedWithReason" },
    t,
  );
}

// 前置きの文の i18n キー(M51-02b)。理由が在れば withReason(`{{reason}}` を差し込む)、無ければ plain。
interface PrefixKeys {
  plain: string;
  withReason: string;
}

// punishMutationErrorMessage は fetchJSON の失敗を「前置き: 理由」の 1 行にする(上の 2 つの本体)。
// ★t を省略したときはアプリの i18n の今の言語で引く(`lib/api-error-message.ts` の defaultT と同じ理由で、
//   `@/lib/i18n` ではなく i18next の既定のインスタンスを直に使う)。
function punishMutationErrorMessage(err: unknown, keys: PrefixKeys, t?: TFunction): string {
  const tt = t ?? (i18next.t.bind(i18next) as TFunction);
  const fallback = tt(keys.plain);
  const withReason = (reason: string) => tt(keys.withReason, { reason });
  if (!(err instanceof Error)) return fallback;

  const raw = err.message.replace(HTTP_ERROR_PREFIX, "");
  let body: ErrorBody | null = null;
  try {
    body = JSON.parse(raw) as ErrorBody;
  } catch {
    // JSON でない(通信エラー等)。★握り潰さず、元の message を出す。
    return withReason(err.message);
  }

  const issues = body?.error?.details?.validations?.issues ?? [];
  const messages = issues
    .filter((i) => i.severity === "error")
    // M51-01: コードに訳文が在れば訳文(無ければサーバの message)。
    .map((i) => translateValidationIssue(i, tt))
    .filter((m) => m.length > 0);
  if (messages.length > 0) return withReason(messages.join(" / "));

  // ★検証エラー以外の API エラー(例: hit_type_not_materializable)は、コードに訳文が在れば
  //   訳文、無ければサーバの message をそのまま出す(M51-01)。
  const apiMessage = body?.error?.message ?? "";
  if (apiMessage.length > 0) {
    return withReason(translateApiErrorCode(body?.error?.code, apiMessage, tt));
  }

  // ★★ここまで来たら、本文は解釈できたが出せる理由が無い。
  //   ⇒ 生の JSON を利用者へ投げない(warning しか無い応答の本文などが漏れる)。
  return fallback;
}
