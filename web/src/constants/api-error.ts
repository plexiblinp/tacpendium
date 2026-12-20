// API エラーコードの定数(M22-04)。
//
// バックエンド internal/model/api_error.go の ErrorCodeVersionConflict と同期する
// (CLAUDE.md §4 の列挙同期)。not_found / duplicate_setup はハンドラ側で生リテラル
// のままだが、画面が判定に使う以上フロント側は定数化する(散在させない)。
//
// ★409 は 2 種類ある。ステータスで分岐してはならない(DES-006 §11.2 / CHANGE-115 §2-c)。
//   - 版不一致           = version_conflict     … ほかの人が変更した(M22-04 の対象)
//   - 一意制約違反       = alias_conflict / preset_name_duplicate / tag_name_duplicate /
//                          user_name_duplicate / duplicate_setup … 別物
//   ⇒ ステータスだけで判定すると、プリセット別名の重複が
//     「ほかの人が変更しました」と表示される。

/** 楽観排他の版不一致(HTTP 409)。internal/model.ErrorCodeVersionConflict と同値。 */
export const API_ERROR_CODE_VERSION_CONFLICT = "version_conflict";

/** 対象の行が無い(HTTP 404)。★キー変更編集(PUT)に負けた側もこれを受け取る。 */
export const API_ERROR_CODE_NOT_FOUND = "not_found";

/** 同一レシピのセットプレイが既に紐付いている(HTTP 409)。★版不一致とは別物。 */
export const API_ERROR_CODE_DUPLICATE_SETUP = "duplicate_setup";

/**
 * ゴミ箱に無いセットプレイへ完全削除を要求した(HTTP 409)。
 * internal/model.ErrorCodeSetupNotInTrash と同値(M23-02)。
 */
export const API_ERROR_CODE_SETUP_NOT_IN_TRASH = "setup_not_in_trash";

/**
 * 生きたコンボから参照されているセットプレイの完全削除を拒否した(HTTP 409)。
 * internal/model.ErrorCodeSetupInUse と同値(M23-02・D-484)。
 *
 * ★版不一致とは別物である。ステータスで分岐しないこと。
 *
 * ★★応答の details.combos({id, memo})を画面が列挙する(M23-07 §4.3-1)。
 *   D-485(M23-02)は「拒否されたことが伝われば足りる」として列挙しない形を採ったが、
 *   M23-07 がその判断を上書きした——★拒否されたあとに紐付けを解除する導線が
 *   画面に無く、拒否された利用者が詰むためである。
 *   ⇒ どのコンボが参照しているかを見せ、そこから紐付けを解除できるようにする。
 *   ★新しくデータを取りに行かない。材料は拒否応答の details.combos に既に在る。
 */
export const API_ERROR_CODE_SETUP_IN_USE = "setup_in_use";

/**
 * 書き込みが混み合っていて処理できなかった(HTTP 503)。
 * internal/model.ErrorCodeDatabaseBusy と同値(M24-11 / CHANGE-136)。
 *
 * ★★重複エラー(400 validation_failed)とも版不一致(409)とも別の、第 3 の区別である。
 *   - 400 validation_failed  入力が悪い(VAL-C02 の重複を含む)
 *   - 409 version_conflict   ほかの人が先に更新した
 *   - 503 database_busy      入力も版も正しいが、今は書けなかった
 *
 * ★利用者にできるのは「少し待って再試行」だけで、入力の修正ではない。
 *   ⇒ 専用の画面は作らない。汎用のエラー表示に載るところまでである
 *   (1 人利用では busy_timeout(5 秒)を使い切ることは実質起きない)。
 */
export const API_ERROR_CODE_DATABASE_BUSY = "database_busy";

// ─── 手動バックアップとアプリ内リストア(M42-03 / CHANGE-242) ───────────────────

/**
 * 手動バックアップを取れなかった(HTTP 500)。internal/model.ErrorCodeBackupFailed と同値。
 * ★details.cause(disk_full / permission / in_use / other)で原因ごとの手順を出す。
 */
export const API_ERROR_CODE_BACKUP_FAILED = "backup_failed";

/** 指定のバックアップが一覧に無い(HTTP 404)。internal/model.ErrorCodeBackupNotFound と同値。 */
export const API_ERROR_CODE_BACKUP_NOT_FOUND = "backup_not_found";

/**
 * 選べないバックアップが指定された(HTTP 422)。internal/model.ErrorCodeBackupNotRestorable と同値。
 * ★details.reason = newerVersion(VAL-B02)/ noVersion(版の記録が無い)。
 */
export const API_ERROR_CODE_BACKUP_NOT_RESTORABLE = "backup_not_restorable";

/** SQLite として開けないバックアップ(HTTP 422。VAL-B01)。internal/model.ErrorCodeBackupUnreadable と同値。 */
export const API_ERROR_CODE_BACKUP_UNREADABLE = "backup_unreadable";

/** リストア(再起動)が既に要求されている(HTTP 409)。internal/model.ErrorCodeRestoreInProgress と同値。 */
export const API_ERROR_CODE_RESTORE_IN_PROGRESS = "restore_in_progress";

// ─── 他のサイトからの書き込みの拒否(M42-06 / CHANGE-250) ────────────────────────

/**
 * 他のサイトのページから送られた書き込み系の要求を入口のミドルウェア(全経路)で拒んだ(HTTP 403)。
 * internal/model.ErrorCodeCrossOriginRejected と同値。
 * ★同じアプリの画面(LAN の IP で開いた画面を含む)からの操作では返らない。
 */
export const API_ERROR_CODE_CROSS_ORIGIN_REJECTED = "cross_origin_rejected";

/**
 * 許可外の名前(Host)で開かれた要求を入口のミドルウェア(全経路)で拒んだ(HTTP 403。M53-02)。
 * internal/model.ErrorCodeHostNotAllowed と同値。DNS リバインディング対策。
 * ★画面がこれを受け取ることは実質無い(許可外の名前ではページ自体が開かない)。列挙同期のための定数。
 */
export const API_ERROR_CODE_HOST_NOT_ALLOWED = "host_not_allowed";

// ─── パスワードの照合の一時拒否(M53-03) ─────────────────────────────────────────

/**
 * 同じアクセス元からパスワードの照合に続けて失敗したため、待ちが明けるまで照合を受け付けない(HTTP 429)。
 * internal/model.ErrorCodeTooManyAttempts と同値。待ち時間の秒は Retry-After ヘッダにある。
 * ★429 以外の失敗は理由を区別しない invalid_password のままである。
 */
export const API_ERROR_CODE_TOO_MANY_ATTEMPTS = "too_many_attempts";

// ─── 誰として操作するかが決まらない(M48-05 / CHANGE-249) ───────────────────────

/**
 * 利用者のスコープを持つ API で「誰として操作するか」が決まらない(HTTP 428)。
 * internal/model.ErrorCodeCurrentUserRequired と同値。
 * ★利用者が 2 人以上いて、選んだ利用者のセッションが無い・無効(再起動・リストアの後)のとき。
 * 画面は status 428 で判別し、選択の画面へ戻る(lib/http-interceptor.ts)。
 */
export const API_ERROR_CODE_CURRENT_USER_REQUIRED = "current_user_required";

// ─── 利用者の削除を拒む(M61-01) ───────────────────────────────────────────────

/** 今選んでいる利用者は削除できない(HTTP 409)。internal/model.ErrorCodeUserDeleteSelf と同値。 */
export const API_ERROR_CODE_USER_DELETE_SELF = "user_delete_self";
/** 最後の 1 人の利用者は削除できない(HTTP 409)。internal/model.ErrorCodeUserDeleteLastUser と同値。 */
export const API_ERROR_CODE_USER_DELETE_LAST_USER = "user_delete_last_user";
/**
 * 既定のプリセットがその人のカスタムプリセットを指すため削除できない(HTTP 409)。
 * internal/model.ErrorCodeUserDeleteDefaultPreset と同値。
 */
export const API_ERROR_CODE_USER_DELETE_DEFAULT_PRESET = "user_delete_default_preset";

/**
 * 更新の確認が切られている(HTTP 409。M49-02)。internal/model.ErrorCodeUpdateCheckDisabled と同値。
 * ★config.toml の [update_check] enabled = false。enabled は起動時にだけ読まれ、切られて
 * いるとき画面は「今すぐ確かめる」を出さない。⇒ 本コードを受け取るのは、切って起動し直した
 * 後に、古い状態のままの画面から押したとき(または API を直接呼んだとき)だけである。
 */
export const API_ERROR_CODE_UPDATE_CHECK_DISABLED = "update_check_disabled";

/**
 * 知らせる新しい版が無いのに「小さく表示する」が要求された(HTTP 409。M49-02)。
 * internal/model.ErrorCodeNoUpdateToCollapse と同値。
 */
export const API_ERROR_CODE_NO_UPDATE_TO_COLLAPSE = "no_update_to_collapse";

// ─── バリデーションの issue コード(400 validation_failed の issues[].code) ─────────

/**
 * 重複コンボ(VAL-C02)。internal/service/validation.CodeC02Duplicate と同値。
 *
 * ★上の API_ERROR_CODE_* は HTTP の error.code であり、本定数は 400 の本文に並ぶ
 *   issue のコードである(層が違う)。重複は専用のダイアログ(DuplicateWarning)と
 *   取込プレビューの専用バッジで扱うため、画面側がコードで拾い分ける。
 * ★M45-04 まで生の文字列が画面の 5 か所(errors.ts ・ComboEditor.tsx ・ComboImportPage.tsx)に
 *   散っていた。⇒ 拾い分けは必ず本定数を参照すること。
 */
export const VAL_C02_DUPLICATE_COMBO = "VAL-C02";

/**
 * 始動技がレシピの 1 手目と一致しない(BE internal/service/validation の CodeC03StarterMatchesStep1。WARNING)。
 *
 * ★M43-13: 確定反撃サーチの dash ・jump レーンから登録したコンボは [移動, 始動技, …] の形で、
 *   始動技を 2 手目に置く(ツリーが starter_move_id で照合するため)。⇒ この形のときだけ、
 *   保存の結果から本警告を落とす(開発者の決定＝フロントで扱い、BE の検証は変えない)。
 */
export const VAL_C03_STARTER_MATCHES_STEP1 = "VAL-C03";

/**
 * ★M65-01: 数値欄に数として読めない中身が残っている(VAL-C27・フロントだけの検査。ERROR)。
 *
 * ★サーバには無い番号である——サーバは数か null しか受け取らない。ブラウザは `type="number"` の欄に
 *   「-」「.」だけ等の読めない中身が残ると `value === ""`(`validity.badInput`)を渡すため、
 *   そのまま送ると黙って空で保存される。⇒ 画面が保存の前に止める(番号は設計卓が予約した)。
 * ★文面は `errors.val.VAL-C27`(5 言語。`ja` も空にしない＝サーバの文が無いため)。
 */
export const VAL_C27_UNREADABLE_NUMBER = "VAL-C27";
