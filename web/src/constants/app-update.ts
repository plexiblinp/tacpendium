// 更新通知(M49-02)の列挙値。
//
// ★バックエンドの internal/service/appupdate(FailureKind)の値と同期する
//   (CLAUDE.md §4 の列挙同期)。internal/model ではなく service に居るため
//   check-enum-sync.sh の対象外だが、画面側へリテラルを散らさないためにここへ集める
//   (先例 = constants/backup.ts)。

/** 「今すぐ確かめる」が失敗した原因: つながらない(DNS・接続・タイムアウト)。 */
export const APP_UPDATE_CHECK_ERROR_UNREACHABLE = "unreachable";
/** 同: GitHub の回数の上限(403 / 429)。 */
export const APP_UPDATE_CHECK_ERROR_RATE_LIMITED = "rate_limited";
/** 同: 応答がおかしい(それ以外の状態コード・壊れた応答・読めない版)。★知らない値もこれとして扱う。 */
export const APP_UPDATE_CHECK_ERROR_BAD_RESPONSE = "bad_response";

export const APP_UPDATE_CHECK_ERRORS = [
  APP_UPDATE_CHECK_ERROR_UNREACHABLE,
  APP_UPDATE_CHECK_ERROR_RATE_LIMITED,
  APP_UPDATE_CHECK_ERROR_BAD_RESPONSE,
] as const;
export type AppUpdateCheckError = (typeof APP_UPDATE_CHECK_ERRORS)[number];

/**
 * 公式のリリースのページ(最新)。★サーバの appupdate.ReleasesPageURL と同値。
 * 応答に案内先が無いとき(未確認で失敗したとき)の「開く」の行き先。
 */
export const APP_RELEASES_PAGE_URL = "https://github.com/plexiblinp/tacpendium/releases/latest";
