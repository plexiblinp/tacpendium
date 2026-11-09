import type { TFunction } from "i18next";

import { translateApiErrorCode } from "@/lib/api-error-message";
import type { TagErrorResponse } from "@/types/tag";

// タグの API のエラーの文面(M51-02c ・指示書 §4.5)。
//
// ★コードに訳文が在れば訳文、無ければサーバの message(lib/api-error-message.ts の規則)。
//   ⇒ `ja` は今と同じくサーバの文面、`en` は訳文。本文が無いときは fallback(画面の汎用の文面)。
// ★なぜ別ファイルか——tagApi.ts(80 行)と useTagFormDialog.ts(57-58 行)は DES-006 ・
//   TagManagementPage の注記が**行番号で**引いている(E-846)。import を足すと行がずれる。
//   ⇒ 本関数は tagApi.ts の**末尾**で再 export し、useTagFormDialog.ts は既存の import 行を書き換えるだけにした。
export function tagApiErrorReason(
  err: { body: TagErrorResponse | null },
  fallback: string,
  t?: TFunction,
): string {
  const e = err.body?.error;
  if (!e?.message) return fallback;
  return translateApiErrorCode(e.code, e.message, t);
}
