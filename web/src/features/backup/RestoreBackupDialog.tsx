import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  API_ERROR_CODE_BACKUP_NOT_FOUND,
  API_ERROR_CODE_BACKUP_NOT_RESTORABLE,
  API_ERROR_CODE_BACKUP_UNREADABLE,
  API_ERROR_CODE_RESTORE_IN_PROGRESS,
} from "@/constants/api-error";

import { BackupApiError, useBackups, useRequestRestore } from "./api";
import { formatBackupTime } from "./format";
import { pollBackups, waitForRestart, type WaitDeps } from "./restart-wait";
import type { Backup } from "./types";

// 設定画面「リストア」のダイアログ(M42-03 §4.2)。
//
// ★★利用者にファイル操作をさせない(開発者の制約)。選べるのは snapshots/ の一覧だけである。
// ★確認の文面は 4 点を必ず出す(§4.2-2)：(a) 失われる範囲 (b) 今のデータは退避し、同じ一覧から選べる
//   (c) 再起動する (d) LAN 共有中は接続中の全員に効く。
// ★再起動の後は GET /api/backups の bootId が変わる(または 401)ことで済んだと判断し、ページを読み込み直す。

type Step = "select" | "confirm" | "restarting" | "timeout";

const defaultWaitDeps: WaitDeps = {
  poll: pollBackups,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
};

export interface RestoreBackupDialogProps {
  open: boolean;
  onClose: () => void;
  /** 再起動の待ち合わせの部品(テストで差し替える)。 */
  waitDeps?: WaitDeps;
  /** 再起動が済んだときに呼ぶ(既定はページの再読み込み)。 */
  onRestarted?: () => void;
}

function requestFailedKey(err: unknown): string {
  const code = err instanceof BackupApiError ? err.code : undefined;
  switch (code) {
    case API_ERROR_CODE_BACKUP_NOT_FOUND:
      return "settings.data.restoreDialog.requestFailed.notFound";
    case API_ERROR_CODE_BACKUP_NOT_RESTORABLE:
      return "settings.data.restoreDialog.requestFailed.notRestorable";
    case API_ERROR_CODE_BACKUP_UNREADABLE:
      return "settings.data.restoreDialog.requestFailed.unreadable";
    case API_ERROR_CODE_RESTORE_IN_PROGRESS:
      return "settings.data.restoreDialog.requestFailed.inProgress";
    default:
      return "settings.data.restoreDialog.requestFailed.other";
  }
}

export function RestoreBackupDialog({
  open,
  onClose,
  waitDeps = defaultWaitDeps,
  onRestarted = () => window.location.reload(),
}: RestoreBackupDialogProps) {
  const { t, i18n } = useTranslation();
  const list = useBackups(open);
  const requestRestore = useRequestRestore();
  const [step, setStep] = useState<Step>("select");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);

  // 開き直したら最初からやり直す(前回の選択や失敗の文を持ち越さない)。
  useEffect(() => {
    if (open) {
      setStep("select");
      setSelectedId(null);
      setFailedKey(null);
    }
  }, [open]);

  const backups = list.data?.backups ?? [];
  const selected: Backup | undefined = backups.find((b) => b.id === selectedId);
  const when = selected ? formatBackupTime(selected.takenAt, i18n.language) : "";
  const busy = step === "restarting" || requestRestore.isPending;

  const execute = async () => {
    if (!selected || !list.data) return;
    setFailedKey(null);
    const prevBootId = list.data.bootId;
    try {
      await requestRestore.mutateAsync(selected.id);
    } catch (err) {
      setFailedKey(requestFailedKey(err));
      return;
    }
    setStep("restarting");
    const result = await waitForRestart(prevBootId, waitDeps);
    if (result === "restarted") {
      onRestarted();
    } else {
      setStep("timeout");
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <AlertDialogContent
        data-testid="restore-backup-dialog"
        aria-describedby="restore-backup-body"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{t("settings.data.restoreDialog.title")}</AlertDialogTitle>
          <AlertDialogDescription id="restore-backup-body">
            {step === "select" && t("settings.data.restoreDialog.intro")}
            {step === "confirm" && t("settings.data.restoreDialog.confirmHeading", { when })}
            {step === "restarting" && t("settings.data.restoreDialog.restarting")}
            {step === "timeout" && t("settings.data.restoreDialog.restartTimeout")}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {step === "select" && (
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {list.isLoading && (
              <p className="text-sm text-muted-foreground">{t("settings.data.restoreDialog.loading")}</p>
            )}
            {list.isError && (
              <p className="text-sm text-destructive" data-testid="restore-backup-load-failed">
                {t("settings.data.restoreDialog.loadFailed")}
              </p>
            )}
            {list.isSuccess && !backups.some((b) => b.restorable) && (
              <p className="text-sm" data-testid="restore-backup-empty">
                {t("settings.data.restoreDialog.empty")}
              </p>
            )}
            {backups.length > 0 && (
              <RadioGroup
                value={selectedId ?? ""}
                onValueChange={(v) => setSelectedId(v)}
              >
                {backups.map((b) => (
                  <label
                    key={b.id}
                    className={`flex items-start gap-2 rounded border p-2 text-sm ${
                      b.restorable ? "" : "opacity-60"
                    }`}
                    data-testid={`restore-backup-row-${b.id}`}
                  >
                    <RadioGroupItem
                      value={b.id}
                      disabled={!b.restorable}
                      data-testid={`restore-backup-option-${b.id}`}
                      className="mt-0.5"
                    />
                    <span className="flex flex-col">
                      <span className="font-medium">
                        {formatBackupTime(b.takenAt, i18n.language)}
                        <span className="ml-2 font-normal text-muted-foreground">
                          {t(`settings.data.restoreDialog.kind.${b.kind}`)}
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t("settings.data.restoreDialog.version", { version: b.schemaVersion })}
                      </span>
                      {!b.restorable && b.notRestorableReason && (
                        <span className="text-xs text-muted-foreground">
                          {t(`settings.data.restoreDialog.notRestorable.${b.notRestorableReason}`)}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </RadioGroup>
            )}
          </div>
        )}

        {step === "confirm" && (
          <ul className="list-disc space-y-1 pl-5 text-sm" data-testid="restore-backup-confirm">
            <li className="font-medium text-warning-subtle-foreground">
              {t("settings.data.restoreDialog.confirmLost", { when })}
            </li>
            <li>{t("settings.data.restoreDialog.confirmKept")}</li>
            <li>{t("settings.data.restoreDialog.confirmRestart")}</li>
            <li>{t("settings.data.restoreDialog.confirmLan")}</li>
          </ul>
        )}

        {failedKey && (
          <p className="text-sm text-destructive" data-testid="restore-backup-request-failed">
            {t(failedKey)}
          </p>
        )}

        <AlertDialogFooter>
          {step === "select" && (
            <button
              type="button"
              disabled={!selected?.restorable}
              onClick={() => setStep("confirm")}
              data-testid="restore-backup-next"
              className="inline-flex items-center justify-center rounded bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("settings.data.restoreDialog.next")}
            </button>
          )}
          {step === "confirm" && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setFailedKey(null);
                  setStep("select");
                }}
                data-testid="restore-backup-back"
                className="inline-flex items-center justify-center rounded border border-input px-4 py-2 text-sm hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("settings.data.restoreDialog.back")}
              </button>
              {/* ★素の button にする。AlertDialogAction は押下で閉じてしまい、失敗の文を出せない。 */}
              <button
                type="button"
                disabled={busy}
                onClick={() => void execute()}
                data-testid="restore-backup-execute"
                className="inline-flex items-center justify-center rounded bg-destructive px-4 py-2 text-sm text-destructive-foreground hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("settings.data.restoreDialog.execute")}
              </button>
            </>
          )}
          {step === "timeout" && (
            <button
              type="button"
              onClick={onRestarted}
              data-testid="restore-backup-reload"
              className="inline-flex items-center justify-center rounded bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90"
            >
              {t("settings.data.restoreDialog.reload")}
            </button>
          )}
          {step !== "restarting" && step !== "timeout" && (
            <AlertDialogCancel disabled={busy} onClick={onClose} data-testid="restore-backup-cancel">
              {t("settings.data.restoreDialog.cancel")}
            </AlertDialogCancel>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
