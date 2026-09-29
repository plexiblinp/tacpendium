import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import type {
  BackupErrorResponse,
  BackupListResponse,
  CreateBackupResponse,
  RestoreResponse,
} from "./types";

/**
 * BackupApiError は API のエラー本体を保持する例外(M42-03)。
 *
 * ★lib/api-client.ts の fetchJSON はエラー本文を文字列へ畳むため、details.cause(原因ごとの手順)
 * を取り出せない。features/preset/api.ts の PresetApiError と同じ形で専用の request を通す。
 */
export class BackupApiError extends Error {
  status: number;
  body: BackupErrorResponse | null;

  constructor(status: number, body: BackupErrorResponse | null, message: string) {
    super(message);
    this.name = "BackupApiError";
    this.status = status;
    this.body = body;
  }

  get code(): string | undefined {
    return this.body?.error.code;
  }

  /** details.cause(backup_failed のとき)。 */
  get cause(): string | undefined {
    const v = this.body?.error.details?.cause;
    return typeof v === "string" ? v : undefined;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let body: BackupErrorResponse | null = null;
    try {
      body = (await res.json()) as BackupErrorResponse;
    } catch {
      // JSON でない応答は body=null のまま
    }
    throw new BackupApiError(res.status, body, `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export const backupApi = {
  list(): Promise<BackupListResponse> {
    return request<BackupListResponse>("/api/backups");
  },
  create(): Promise<CreateBackupResponse> {
    return request<CreateBackupResponse>("/api/backups", { method: "POST" });
  },
  restore(id: string): Promise<RestoreResponse> {
    return request<RestoreResponse>("/api/backups/restore", {
      method: "POST",
      body: JSON.stringify({ id }),
    });
  },
};

/** useBackups はバックアップの一覧(と今の周回の bootId・起動時のリストアの結果)を取る。 */
export function useBackups(enabled = true) {
  return useQuery({
    queryKey: queryKeys.backups(),
    queryFn: () => backupApi.list(),
    enabled,
    // ★再起動の最中は失敗しうるが、画面側で待ち合わせるため自動の再試行はしない。
    retry: false,
  });
}

/** useCreateBackup は手動バックアップを取る。成功したら一覧を取り直す。 */
export function useCreateBackup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => backupApi.create(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.backups() });
    },
  });
}

/** useRequestRestore は選んだバックアップへ戻して再起動する要求を出す(202)。 */
export function useRequestRestore() {
  return useMutation({
    mutationFn: (id: string) => backupApi.restore(id),
  });
}
