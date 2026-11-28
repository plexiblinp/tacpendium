// 日時を画面の言語の形にする(M58-01 §4.5。コンボ詳細 ・ゴミ箱のコンボ詳細の「作成日時」「更新日時」)。
//
// ★着手前は API の文字列(`2026-11-15T15:05:22Z`)をそのまま出していた。
// ★形は Intl.DateTimeFormat に任せる(ja＝`2026/11/15 15:05`、en＝`11/15/2026, 03:05 PM` 等)。
//   ★時刻は閲覧している環境のタイムゾーンで出す(Intl の既定)。
// ★解釈できない値は入力をそのまま返す(壊れた値を「Invalid Date」に化けさせない。
//   features/backup/format.ts の formatBackupTime と同じ流儀)。

const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
};

export function formatDateTime(iso: string | null | undefined, locale: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(locale, DATE_TIME_OPTIONS).format(d);
  } catch {
    // ★ロケールの文字列が不正なとき(RangeError)は既定のロケールで出す。
    return new Intl.DateTimeFormat(undefined, DATE_TIME_OPTIONS).format(d);
  }
}
