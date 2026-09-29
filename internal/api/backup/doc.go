// Package backup は手動バックアップとアプリ内リストアの HTTP ハンドラを提供する(M42-03 / CHANGE-242)。
//
//	GET  /api/backups          一覧(自動・手動・戻す前・脇へ移したもの)と「選べるか」
//	POST /api/backups          手動バックアップを取る
//	POST /api/backups/restore  選んだバックアップへ戻して再起動する(202 を返してから再起動)
//
// ★利用者が指せるのは一覧のファイル名だけで、パスは受けない(VAL-B01)。
package backup
