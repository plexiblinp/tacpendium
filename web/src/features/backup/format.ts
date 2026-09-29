import { BACKUP_CAUSE_OTHER, BACKUP_CAUSES } from "@/constants/backup";

/** formatBackupTime は RFC 3339 の日時を利用者の時刻で「年月日 時:分」に表す。 */
export function formatBackupTime(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** causeKey は原因の i18n キーを返す(知らない値は「その他」)。 */
export function causeKey(cause: string | undefined): string {
  const c = BACKUP_CAUSES.find((x) => x === cause) ?? BACKUP_CAUSE_OTHER;
  return `settings.data.cause.${c}`;
}
