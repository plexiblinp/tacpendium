import { translateApiErrorCode } from "@/lib/api-error-message";

import { PresetApiError } from "./api";

/**
 * presetErrorMessage は API エラーを利用者向けの文へ写像する。
 *
 * ★エラーのコードに訳文が在れば訳文、無ければサーバーが返したメッセージを出す
 * (`translateApiErrorCode`・M51-02a。規則は M51-01 の 1 つのまま)。
 * 上限件数や衝突表記のような「サーバーしか知らない値」を本文に埋めるコード
 * (`alias_conflict` ・`preset_limit_exceeded`)は訳文を持たないため、サーバーの文面がそのまま出る。
 * ★`ja` は訳文がサーバーの文面と同じ(または空文字＝サーバーの文面)なので、日本語の見え方は変わらない。
 *
 * コード（`err.code`）や衝突表記（`err.conflictAliasText`）を個別に読む必要が
 * 出たときは PresetApiError から取れる。
 */
export function presetErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof PresetApiError) {
    const msg = err.serverMessage;
    if (msg && msg.trim() !== "") return translateApiErrorCode(err.code, msg);
  }
  return fallback;
}
