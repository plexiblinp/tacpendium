package backup

import (
	"path/filepath"
	"time"

	"github.com/plexiblinp/tacpendium/internal/infra/snapshot"
	backupsvc "github.com/plexiblinp/tacpendium/internal/service/backup"
)

// BackupDTO はバックアップ 1 件。
type BackupDTO struct {
	// ID はファイル名(snapshots/ の中)。リストアの要求ではこれを返す。
	ID            string `json:"id"`
	Kind          string `json:"kind"`
	SchemaVersion uint   `json:"schemaVersion"`
	// TakenAt は取った日時(RFC 3339・UTC)。
	TakenAt    string `json:"takenAt"`
	SizeBytes  int64  `json:"sizeBytes"`
	Restorable bool   `json:"restorable"`
	// NotRestorableReason は選べない理由(newerVersion ／ noVersion)。選べるときは省く。
	NotRestorableReason string `json:"notRestorableReason,omitempty"`
}

// LastRestoreDTO は今の周回の起動時に行ったリストアの結果。
type LastRestoreDTO struct {
	Succeeded bool       `json:"succeeded"`
	Backup    *BackupDTO `json:"backup,omitempty"`
	// PreRestoreID は戻す前の DB を退避した先のファイル名(成功時)。
	PreRestoreID string `json:"preRestoreId,omitempty"`
	// Failure は失敗の種類(notFound ／ notRestorable ／ unreadable ／ restore ／ rollbackFailed)。
	Failure string `json:"failure,omitempty"`
	// Cause は Failure=restore のときの原因(disk_full ／ permission ／ in_use ／ other)。
	Cause string `json:"cause,omitempty"`
}

// ListResponse は GET /api/backups の応答。
type ListResponse struct {
	Backups []BackupDTO `json:"backups"`
	// Folder はバックアップの置き場(snapshots/)の絶対パス。
	Folder      string          `json:"folder"`
	BootID      string          `json:"bootId"`
	LastRestore *LastRestoreDTO `json:"lastRestore,omitempty"`
}

// CreateResponse は POST /api/backups の応答(取ったら 201 ／ 変更が無く取らなかったら 200)。
type CreateResponse struct {
	// Backup は新しく取ったもの。Created=false のときは直前の手動バックアップ。
	Backup BackupDTO `json:"backup"`
	Folder string    `json:"folder"`
	// Created は新しく取ったか(M42-06)。false＝前回の手動バックアップから変更が無いため取らなかった。
	Created bool `json:"created"`
}

// RestoreRequest は POST /api/backups/restore の要求。
type RestoreRequest struct {
	ID string `json:"id"`
}

// RestoreResponse は POST /api/backups/restore の応答(202)。
type RestoreResponse struct {
	Restarting bool      `json:"restarting"`
	Backup     BackupDTO `json:"backup"`
}

func toDTO(info snapshot.Info, restorable bool, reason backupsvc.Reason) BackupDTO {
	return BackupDTO{
		ID:                  filepath.Base(info.Path),
		Kind:                info.Kind.String(),
		SchemaVersion:       info.SchemaVersion,
		TakenAt:             info.TakenAt.UTC().Format(time.RFC3339),
		SizeBytes:           info.Size,
		Restorable:          restorable,
		NotRestorableReason: string(reason),
	}
}

func toLastRestoreDTO(o *backupsvc.Outcome) *LastRestoreDTO {
	if o == nil {
		return nil
	}
	d := &LastRestoreDTO{Succeeded: o.Succeeded, PreRestoreID: o.PreRestoreName, Failure: string(o.Failure)}
	if o.Info.Path != "" {
		// ★戻せないもの(notRestorable)だったときは restorable=false にする(レビュー低-2)。
		restorable := o.Failure != backupsvc.FailureNotRestorable
		b := toDTO(o.Info, restorable, backupsvc.ReasonNone)
		d.Backup = &b
	}
	if o.Failure == backupsvc.FailureRestore || o.Failure == backupsvc.FailureRollbackFailed {
		d.Cause = o.Cause.String()
	}
	return d
}
