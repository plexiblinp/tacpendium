package model

// ErrorCodeVersionConflict は楽観排他の版不一致を表す API エラーコード。
// combos / setups のどちらでも同じ値を返す(M22-03 で統一)。
//
// ★総称の "conflict" を使わない理由: 409 は一意制約違反でも返る
// (プリセットの表記衝突 alias_conflict 等)。総称では、どの衝突かを
// 呼び出し側が読み分けられない。
const ErrorCodeVersionConflict = "version_conflict"

// ErrorCodeSetupNotInTrash はゴミ箱に無いセットプレイへ完全削除が要求されたことを
// 表す API エラーコード(M23-02)。コンボ側の combo_not_in_trash と同型。
const ErrorCodeSetupNotInTrash = "setup_not_in_trash"

// ErrorCodeSetupInUse は、生きたコンボから参照されているセットプレイの完全削除を
// 拒否したことを表す API エラーコード(M23-02・D-484)。
//
// ★details.combos に参照元コンボ([]ComboRef)が入る。★画面はこれを列挙し、
// そこから紐付けを解除できる(M23-07 §4.3。TrashSetupListRow)。
// ⇒ D-485(M23-02＝列挙しない)は M23-07 が上書きした。理由——拒否されたあとに
// 紐付けを解除する導線が画面に無く、拒否された利用者が詰んでいたためである。
// ★画面はこの応答の値だけを使う。解除のために追加の取得を行わない。
const ErrorCodeSetupInUse = "setup_in_use"

// ErrorCodeDatabaseBusy は「今は書き込みが混んでいて処理できなかった」ことを表す
// API エラーコード(M24-11 / CHANGE-136)。HTTP は 503 を返す。
//
// ★★重複エラーとも版不一致とも別の、第 3 の区別である———————————————
//   - 400 validation_failed  入力が悪い(VAL-C02 の重複を含む。DES-006 §11.2 が
//     「重複は 409 ではない」と明記している)
//   - 409 version_conflict   他の人が先に更新した(手元の版が古い)
//   - 503 database_busy      入力も版も正しいが、今は書けなかった
//
// ★409 に寄せなかった理由: DES-006 §11.2 が「409 は 2 種類あり、見分けは
// エラーコードで行う」と定めている。そこへ 3 種目を積むと、ステータスで分岐している
// 読み手をさらに誤らせる。性質としても、これは衝突ではなく一時的な混雑である。
//
// ★利用者にできることは「少し待って再試行」だけであり、入力の修正ではない。
// ⇒ 画面は作り込まない(1 人利用では busy_timeout を使い切ることは実質起きない)。
const ErrorCodeDatabaseBusy = "database_busy"

// StatusClientClosedRequest は「利用者が要求を取り消した(接続を切った)」ことを表す
// HTTP ステータスである(M47-03・CHANGE-253 d)。値 499 は nginx の慣習に倣う(標準の番号は無い)。
//
// ★応答は利用者に届かない(もう接続が無い)。★目的は記録の区別だけである——
// 取り消しを 500(サーバの誤り)として記録しない。アクセスログは本ステータスを
// INFO の水準で出す(middleware.Logger)。本当のサーバの誤りは今のまま 500 ＋ ERROR である。
const StatusClientClosedRequest = 499

// ─── 手動バックアップとアプリ内リストア(M42-03 / CHANGE-242) ───────────────────
// ★フロントの web/src/constants/api-error.ts と同期する(CLAUDE.md §4 の列挙同期)。

// ErrorCodeBackupFailed は手動バックアップを取れなかったことを表す(HTTP 500)。
// ★details.cause に原因(disk_full ／ permission ／ in_use ／ other)が入り、画面は原因ごとに
// 利用者が自分でできる手順を出す(開発者の制約＝M42-overview §4.1)。
const ErrorCodeBackupFailed = "backup_failed"

// ErrorCodeBackupNotFound は指定のバックアップが snapshots/ の一覧に無いことを表す(HTTP 404)。
const ErrorCodeBackupNotFound = "backup_not_found"

// ErrorCodeBackupNotRestorable は選べないバックアップが指定されたことを表す(HTTP 422)。
// ★details.reason に理由(newerVersion＝VAL-B02 ／ noVersion＝版の記録が無い)が入る。
const ErrorCodeBackupNotRestorable = "backup_not_restorable"

// ErrorCodeBackupUnreadable は SQLite として開けない・整合性検査を通らないバックアップが
// 指定されたことを表す(HTTP 422。VAL-B01)。★このとき差し替えも再起動もしない。
const ErrorCodeBackupUnreadable = "backup_unreadable"

// ErrorCodeRestoreInProgress はリストア(再起動)が既に要求されていることを表す(HTTP 409)。
const ErrorCodeRestoreInProgress = "restore_in_progress"

// ─── 他のサイトからの書き込みの拒否(M42-06 / CHANGE-250) ────────────────────────
// ★フロントの web/src/constants/api-error.ts と同期する(CLAUDE.md §4 の列挙同期)。

// ErrorCodeCrossOriginRejected は、他のサイトのページから送られた書き込み系の要求
// (GET ・HEAD ・OPTIONS 以外)を入口のミドルウェア(e.Use で全経路)で拒んだことを表す(HTTP 403)。
// ★判定は net/http.CrossOriginProtection(Sec-Fetch-Site、無ければ Origin と Host の照合)。
// 同じアプリの画面 ・LAN の IP で開いた画面 ・Origin を送らない curl 相当は当たらない。
const ErrorCodeCrossOriginRejected = "cross_origin_rejected"

// ─── 許可外の名前(Host)で開かれた要求の拒否(M53-02) ─────────────────────────
// ★フロントの web/src/constants/api-error.ts と同期する(CLAUDE.md §4 の列挙同期)。

// ErrorCodeHostNotAllowed は、要求の Host(ポートを除いた名前)が許可の一覧に無いため
// 入口のミドルウェア(e.Use で全経路)で拒んだことを表す(HTTP 403)。DNS リバインディング対策。
// ★既定の許可は localhost ・127.0.0.1 ・::1 ・lan のときの LAN の IP。それ以外の名前で開くには
// config.toml の [server] allowed_hosts に書く。
const ErrorCodeHostNotAllowed = "host_not_allowed"

// ─── パスワードの照合の一時拒否(M53-03) ─────────────────────────────────────────
// ★フロントの web/src/constants/api-error.ts と同期する(CLAUDE.md §4 の列挙同期)。

// ErrorCodeTooManyAttempts は、同じアクセス元からパスワードの照合に続けて失敗したため、
// 待ちが明けるまで照合を受け付けないことを表す(HTTP 429。待ち時間の秒は Retry-After)。
// POST /api/auth/login と POST /api/auth/password(変更時の現在のパスワード)で返る。
// ★受け付けない間は正しいパスワードでも照合しない。★429 以外の失敗は理由を区別しない
// invalid_password のままである(DES-002 §8.1)。
const ErrorCodeTooManyAttempts = "too_many_attempts"

// ─── 誰として操作するかが決まらない(M48-05 / CHANGE-249) ───────────────────────
// ★フロントの web/src/constants/api-error.ts と同期する(CLAUDE.md §4 の列挙同期)。

// ErrorCodeCurrentUserRequired は、利用者のスコープを持つ API で「誰として操作するか」が
// 決まらないことを表す(HTTP 428)。利用者が 2 人以上いて、利用者のセッション
// (Cookie tacpendium_user)が無い・指す利用者が居ない(再起動・リストアの後)ときに返る。
// ★既定の利用者へ倒して書き込まないための拒否である。画面は選択の画面へ戻る。
const ErrorCodeCurrentUserRequired = "current_user_required"

// ─── 利用者の削除を拒む(M61-01) ─────────────────────────────────────────────────

// ErrorCodeUserDeleteSelf は今選んでいる利用者を消そうとしたことを表す(HTTP 409。M61-01)。
const ErrorCodeUserDeleteSelf = "user_delete_self"

// ErrorCodeUserDeleteLastUser は最後の 1 人の利用者を消そうとしたことを表す(HTTP 409。M61-01)。
const ErrorCodeUserDeleteLastUser = "user_delete_last_user"

// ErrorCodeUserDeleteDefaultPreset は既定のプリセットがその人のカスタムプリセットを指すため
// 消せないことを表す(HTTP 409。M61-01。D-313 と同じ守り)。
const ErrorCodeUserDeleteDefaultPreset = "user_delete_default_preset"

// ─── 更新通知(M49-02 / CHANGE-261) ─────────────────────────────────────────────
// ★フロントの web/src/constants/api-error.ts と同期する(CLAUDE.md §4 の列挙同期)。

// ErrorCodeUpdateCheckDisabled は、config.toml の [update_check] enabled = false のときに
// 「今すぐ確かめる」が要求されたことを表す(HTTP 409)。★問い合わせはしない。
const ErrorCodeUpdateCheckDisabled = "update_check_disabled"

// ErrorCodeNoUpdateToCollapse は、知らせる新しい版が無いのに「小さく表示する」が
// 要求されたことを表す(HTTP 409)。
const ErrorCodeNoUpdateToCollapse = "no_update_to_collapse"

// ErrorCodeValidationFailed は入力検証で ERROR が出たことを表す API エラーコード。
// 主たる形は 400 である(DES-006 §11.2。★重複 VAL-C02 も 409 ではなく本コードである)。
//
// ★★本コードを返す形は 3 系統ある。「400 ＋ details.validations」だけだと思わないこと。
//
//	(1) 400 ＋ details.validations  … NewValidationFailedError(下記)。combo / setup の 6 経路
//	                                   ★★M31-01 で 5 → 6 になった(materialize が VAL-C15 を
//	                                     通るようになったため。internal/api/combo/materialize_handler.go)。
//	                                     実測は `grep -rn NewValidationFailedError internal/api/`。
//	(2) 422 ＋ 英語文言             … PUT /api/config(internal/api/config/handler.go)
//	                                   issues[] は []map[string]string の手組みで、
//	                                   code / severity を持たない
//	(3) 400 ＋ details.field        … PATCH /api/moves/:id(internal/api/move/handler.go)
//	                                   message は ve.Message で個別に決まる
//
// ★(2)(3) は「統一漏れ」ではなく別系統である。⇒ 揃えに行かないこと。
//
// ★兄弟の ErrorCode* が定数化されているのに本コードだけが 7 か所へリテラル直書き
// されていた(M27-02a の全数調査)。⇒ 定数へ揃えた(値は 1 バイトも変えていない)。
const ErrorCodeValidationFailed = "validation_failed"

// MessageValidationFailed は (1) の形の validation_failed 応答の既定文言。
//
// ★呼び出し側で個別に書かないこと(CLAUDE.md §4 マジックストリングの定数化)。
// ★(2)(3) は本定数を使わない(上記のとおり別系統である)。
const MessageValidationFailed = "バリデーションエラーがあります"

// NewValidationFailedError は検証エラー応答(400 validation_failed)を構築する。
//
// ★★本関数が「400 ＋ details.validations」形の message の唯一の組み立て先である
// (M27-02a §2.1.3-2)。★上記 (2)(3) の 2 系統は本関数を通らない。
// 各ハンドラが model.APIError{...} を直書きしていたため、Message: の行を
// 書き忘れた 2 か所(PUT / PATCH /api/combos/:id)だけが空文字を返していた。
// ★APIError.Message に omitempty は無い。⇒ 書き忘れはキーの消失ではなく
// "message":"" として応答に出る。⇒ 書き忘れようの無い形へ寄せた。
//
// ★validations を any で受けるのは import 循環を避けるためである——
// 実際に渡るのは *validation.ValidationResult だが、internal/service/validation は
// internal/model を import しているため、こちらから型で受けると循環する。
func NewValidationFailedError(validations any) APIErrorResponse {
	return NewAPIErrorWithDetails(
		ErrorCodeValidationFailed,
		MessageValidationFailed,
		map[string]any{"validations": validations},
	)
}

// APIError は API エラーレスポンスのエラー詳細部分の共通型。
// DES-002 §4.3 の JSON フォーマット例の "error" フィールドに対応する。
type APIError struct {
	Code    string         `json:"code"`
	Message string         `json:"message"`
	Details map[string]any `json:"details,omitempty"`
}

// APIErrorResponse は APIError をラップした共通レスポンス型。
// DES-002 §4.3 の JSON フォーマット例のトップレベルに対応する。
type APIErrorResponse struct {
	Error APIError `json:"error"`
}

// NewAPIError は code / message から APIErrorResponse を構築する共通コンストラクタ。
// 各ハンドラパッケージが個別に定義していたエラーヘルパ(comboErrResp / charErrResp /
// errResp 等)の不統一(持ち越し課題 L-03)を解消するため、唯一の正準ビルダとして集約する。
func NewAPIError(code, message string) APIErrorResponse {
	return APIErrorResponse{Error: APIError{Code: code, Message: message}}
}

// NewAPIErrorWithDetails は details(任意の付加情報)付きの APIErrorResponse を構築する。
func NewAPIErrorWithDetails(code, message string, details map[string]any) APIErrorResponse {
	return APIErrorResponse{Error: APIError{Code: code, Message: message, Details: details}}
}
