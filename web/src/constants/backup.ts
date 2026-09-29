// 手動バックアップとアプリ内リストアの列挙値(M42-03)。
//
// ★バックエンドの internal/infra/snapshot(Kind / Cause の String())と
//   internal/service/backup(Reason / FailureKind)の値と同期する(CLAUDE.md §4 の列挙同期)。
//   いずれも internal/model ではなく infra / service に居るため check-enum-sync.sh の対象外だが、
//   画面側へリテラルを散らさないためにここへ集める。

/** バックアップの種類。snapshot.Kind の String() と同値。 */
export const BACKUP_KINDS = ["auto", "manual", "preRestore", "setAside"] as const;
export type BackupKind = (typeof BACKUP_KINDS)[number];

/** 選べない理由。service/backup.Reason と同値。 */
export const NOT_RESTORABLE_REASONS = ["newerVersion", "noVersion"] as const;
export type NotRestorableReason = (typeof NOT_RESTORABLE_REASONS)[number];

/** 失敗の原因。snapshot.Cause の String() と同値。★知らない値は「その他」として扱う。 */
export const BACKUP_CAUSE_OTHER = "other";
export const BACKUP_CAUSES = ["disk_full", "permission", "in_use", BACKUP_CAUSE_OTHER] as const;
export type BackupCause = (typeof BACKUP_CAUSES)[number];

/** 起動時のリストアの失敗の種類。service/backup.FailureKind と同値。 */
export const RESTORE_FAILURE_RESTORE = "restore";
/** 差し替えに失敗し、元へ戻すことにも失敗した。★「データは元のまま」と言わない(M42-02 の契約)。 */
export const RESTORE_FAILURE_ROLLBACK_FAILED = "rollbackFailed";
export const RESTORE_FAILURES = [
  "notFound",
  "notRestorable",
  "unreadable",
  RESTORE_FAILURE_RESTORE,
  RESTORE_FAILURE_ROLLBACK_FAILED,
] as const;
export type RestoreFailure = (typeof RESTORE_FAILURES)[number];
