import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { RESTORE_FAILURE_RESTORE, RESTORE_FAILURE_ROLLBACK_FAILED } from "@/constants/backup";
import { BackupApiError, useBackups, useCreateBackup } from "@/features/backup/api";
import { causeKey, formatBackupTime } from "@/features/backup/format";
import { RestoreBackupDialog } from "@/features/backup/RestoreBackupDialog";
import type { LastRestore } from "@/features/backup/types";
import { presetDisplayName } from "@/features/preset/displayName";
import {
  useInvalidateRecipeCacheConsumers,
  usePresets,
  useRebuildRecipeCache,
} from "@/features/preset/api";

import type { ConfigResponse } from "./types";

interface Props {
  config: ConfigResponse;
}

/**
 * 手動バックアップの結果(画面に残す 1 行)。
 * ★created が false は「前回の手動バックアップから変更が無いため取らなかった」(M42-06)。
 */
type BackupResult =
  | { ok: true; created: boolean; when: string; folder: string }
  | { ok: false; causeKey: string; folder: string };

export default function SettingsSectionData({ config }: Props) {
  const { t, i18n } = useTranslation();

  // ★★M42-03: 手動バックアップとアプリ内リストア(CHANGE-242)。
  // 着手前は 2 ボタンとも disabled(「今後実装予定」)だった。
  // ★利用者にファイル操作をさせない。失敗は原因ごとに利用者が自分でできる手順を出す
  //   (開発者の制約＝M42-overview §4.1)。問い合わせを促す文言は置かない。
  // ★一覧は起動時のリストアの結果(lastRestore)と置き場(folder)の出どころでもある。
  const backups = useBackups();
  const createBackup = useCreateBackup();
  const [backupResult, setBackupResult] = useState<BackupResult | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  // ★M42-06(開発者の決定): 取れた ・変更が無く取らなかった、のどちらかになったら、
  // 設定画面を開き直す(＝本コンポーネントを作り直す)までボタンを押せなくする。
  // ★失敗したときは押せるまま(原因を直してすぐ押し直せるように)。
  // ★同じ内容の複製で世代が押し出されないことの本体はサーバ側(変更が無ければ取らない)。
  //   ボタンを止めるのは、押した結果を見る前に重ねて押させないための補助である。
  const backupLocked = backupResult?.ok === true;

  const handleBackup = async () => {
    setBackupResult(null);
    try {
      const res = await createBackup.mutateAsync();
      setBackupResult({
        ok: true,
        created: res.created,
        when: formatBackupTime(res.backup.takenAt, i18n.language),
        folder: res.folder,
      });
    } catch (err) {
      const folder = backups.data?.folder ?? "";
      // ★応答が無い(つながらない)ときは原因を決めつけない。
      const key =
        err instanceof BackupApiError
          ? causeKey(err.cause)
          : "settings.data.cause.network";
      setBackupResult({ ok: false, causeKey: key, folder });
    }
  };

  // ★★M24-08 第 2 部 B: 「キャッシュ再構築」を実装した(開発者裁定 2026-08-30)。
  //
  // 着手前は disabled の未実装ボタンであり、対応する API も無かった。
  // recipe_cache は {presetId: 表示文字列} の JSON であり、preset_aliases を
  // 直しても追随しない。起動時の自動再構築も無いため、作り直す手段が実質
  // 存在しなかった(組み込みプリセットは PUT が 403 でエイリアス更新経由にも乗らない)。
  //
  // ★射程は「全プリセット」である(開発者裁定)。ラベル「キャッシュ再構築」が
  //   広い期待を与えるため、既定プリセットだけを直すと「押したのに直らない」が起きうる。
  //   プリセットは上限 8 枚であり、全枚回しても現実的なコストに収まる。
  // ★1 枚だけ直したいときはプリセット編集画面のボタンを使う。
  const presetsQuery = usePresets();
  const rebuild = useRebuildRecipeCache();
  const invalidateConsumers = useInvalidateRecipeCacheConsumers();
  const [rebuilding, setRebuilding] = useState(false);

  const handleRebuild = async () => {
    const presets = presetsQuery.data ?? [];
    if (presets.length === 0) {
      // ★「押したのに何も起きない」を作らない(E-84＝「起きなかった」と「失敗した」を
      //   同じ顔で出さない)。プリセットは最低 3 枚あるため通常は到達しないが、
      //   読み込み失敗時にここへ来る。
      toast.error(t("settings.data.cacheRebuildNoPresets"));
      return;
    }
    setRebuilding(true);
    // ★直列で回す。並列にすると notation 側が 1 プリセットにつき 1 トランザクションを
    //   開くため、SQLite の書き込みが競合しうる(DES-002 §6.4 の BEGIN IMMEDIATE)。
    // ★★部分失敗を握り潰さない(レビュー 中-4)。1 枚落ちても残りは試し、
    //   「何枚成功して、どこで落ちたか」を出す——途中で投げると、
    //   利用者は「何も直っていない」のか「途中まで直った」のかを区別できない。
    let done = 0;
    let failedAt: string | null = null;
    for (const p of presets) {
      try {
        await rebuild.mutateAsync(p.id);
        done += 1;
      } catch {
        if (failedAt === null) failedAt = presetDisplayName(p, t);
      }
    }
    setRebuilding(false);
    // ★枚数ぶんではなく 1 度だけ落とす(低-2)。1 枚でも成功していれば表示は変わりうる。
    if (done > 0) invalidateConsumers();

    if (failedAt === null) {
      toast.success(
        t("settings.data.cacheRebuildDone", { presetCount: presets.length }),
      );
    } else {
      toast.error(
        t("settings.data.cacheRebuildPartial", {
          presetCount: done,
          total: presets.length,
          name: failedAt,
        }),
      );
    }
  };

  return (
    <section className="bg-card text-card-foreground rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">{t("settings.data.heading")}</h2>

      <div className="space-y-3">
        <div>
          <span className="text-sm text-muted-foreground">{t("settings.data.dbPath")}:</span>
          <span className="ml-2 text-sm font-mono">{config.database.path || "(default)"}</span>
        </div>

        {backups.data?.lastRestore && (
          <LastRestoreNotice lastRestore={backups.data.lastRestore} folder={backups.data.folder} />
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleBackup()}
            disabled={createBackup.isPending || backupLocked}
            title={t("settings.data.backupHint")}
            data-testid="settings-backup"
            className="px-4 py-2 bg-info text-info-foreground rounded text-sm hover:bg-info/90 disabled:opacity-50"
          >
            {createBackup.isPending ? t("settings.data.backupSaving") : t("settings.data.backup")}
          </button>
          <button
            type="button"
            onClick={() => setRestoreOpen(true)}
            title={t("settings.data.restoreHint")}
            data-testid="settings-restore"
            className="px-4 py-2 bg-info text-info-foreground rounded text-sm hover:bg-info/90 disabled:opacity-50"
          >
            {t("settings.data.restore")}
          </button>
          <button
            type="button"
            onClick={() => void handleRebuild()}
            disabled={rebuilding || presetsQuery.isLoading}
            title={t("settings.data.cacheRebuildHint")}
            data-testid="settings-cache-rebuild"
            className="px-4 py-2 bg-info text-info-foreground rounded text-sm hover:bg-info/90 disabled:opacity-50"
          >
            {rebuilding
              ? t("settings.data.cacheRebuilding")
              : t("settings.data.cacheRebuild")}
          </button>
        </div>
        {backupResult?.ok === true && backupResult.created && (
          <p className="text-sm text-success" role="status" data-testid="settings-backup-done">
            {t("settings.data.backupDone", { when: backupResult.when, folder: backupResult.folder })}
          </p>
        )}
        {backupResult?.ok === true && !backupResult.created && (
          <p className="text-sm text-foreground" role="status" data-testid="settings-backup-unchanged">
            {t("settings.data.backupUnchanged", { when: backupResult.when, folder: backupResult.folder })}
          </p>
        )}
        {backupResult?.ok === false && (
          <div className="text-sm text-destructive" role="alert" data-testid="settings-backup-failed">
            <p>{t("settings.data.backupFailed")}</p>
            <p>{t(backupResult.causeKey, { folder: backupResult.folder })}</p>
          </div>
        )}
        <p className="text-xs text-muted-foreground">{t("settings.data.backupHint")}</p>
        <p className="text-xs text-muted-foreground">{t("settings.data.restoreHint")}</p>
        <p className="text-xs text-muted-foreground">{t("settings.data.cacheRebuildHint")}</p>
      </div>

      <RestoreBackupDialog open={restoreOpen} onClose={() => setRestoreOpen(false)} />
    </section>
  );
}

/** LastRestoreNotice は、今の起動時に行ったリストアの結果を出す(再起動の後に読み込み直した画面)。 */
function LastRestoreNotice({ lastRestore, folder }: { lastRestore: LastRestore; folder: string }) {
  const { t, i18n } = useTranslation();
  if (lastRestore.succeeded) {
    const when = lastRestore.backup ? formatBackupTime(lastRestore.backup.takenAt, i18n.language) : "";
    return (
      <p className="rounded bg-success-subtle p-3 text-sm text-success-subtle-foreground" role="status" data-testid="settings-last-restore">
        {t("settings.data.lastRestore.succeeded", { when })}
      </p>
    );
  }
  // ★元へ戻すことにも失敗したときは「データは元のまま」と言わない(M42-02 の契約・レビュー高-2)。
  if (lastRestore.failure === RESTORE_FAILURE_ROLLBACK_FAILED) {
    return (
      <p className="rounded bg-destructive-subtle p-3 text-sm text-destructive-subtle-foreground" role="alert" data-testid="settings-last-restore">
        {t("settings.data.lastRestore.rollbackFailed", { folder })}
      </p>
    );
  }
  const detail =
    lastRestore.failure === RESTORE_FAILURE_RESTORE || lastRestore.failure === undefined
      ? t(causeKey(lastRestore.cause), { folder })
      : t(`settings.data.lastRestore.failed.${lastRestore.failure}`);
  return (
    <div className="rounded bg-destructive-subtle p-3 text-sm text-destructive-subtle-foreground" role="alert" data-testid="settings-last-restore">
      <p>{t("settings.data.lastRestore.failedHead")}</p>
      <p>{detail}</p>
    </div>
  );
}
