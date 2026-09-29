// 手動バックアップとアプリ内リストアの API 型(M42-03 / internal/api/backup/dto.go と対)。

import type {
  BackupCause,
  BackupKind,
  NotRestorableReason,
  RestoreFailure,
} from "@/constants/backup";

export type { BackupCause, BackupKind, NotRestorableReason, RestoreFailure };

export interface Backup {
  /** ファイル名。リストアの要求ではこれを返す。 */
  id: string;
  kind: BackupKind;
  schemaVersion: number;
  /** RFC 3339(UTC)。 */
  takenAt: string;
  sizeBytes: number;
  restorable: boolean;
  notRestorableReason?: NotRestorableReason;
}

export interface LastRestore {
  succeeded: boolean;
  backup?: Backup;
  preRestoreId?: string;
  failure?: RestoreFailure;
  cause?: BackupCause;
}

export interface BackupListResponse {
  backups: Backup[];
  folder: string;
  bootId: string;
  lastRestore?: LastRestore;
}

export interface CreateBackupResponse {
  /** 新しく取ったもの。created が false のときは直前の手動バックアップ。 */
  backup: Backup;
  folder: string;
  /**
   * 新しく取ったか(M42-06 / CHANGE-250)。false＝前回の手動バックアップから変更が無いため
   * 取らなかった(HTTP 200。取ったときは 201)。
   */
  created: boolean;
}

export interface RestoreResponse {
  restarting: boolean;
  backup: Backup;
}

export interface BackupErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}
