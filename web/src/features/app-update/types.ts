import type { AppUpdateCheckError } from "@/constants/app-update";

/**
 * 更新通知の状態(GET /api/notices/app-update。M49-02 / CHANGE-261)。
 * ★internal/api/notice.AppUpdateResponse と同じ形(camelCase)。
 */
export interface AppUpdateStatus {
  /** アプリが名乗る版(/api/health の version と同じ)。 */
  currentVersion: string;
  /** config.toml の [update_check] enabled。false なら画面は「オフ」と出す。 */
  enabled: boolean;
  /** 最後に成功した問い合わせで知った最新の版。未確認なら無い。 */
  latestVersion?: string;
  /** 公式のリリースのページ。latestVersion と同時にだけ在る。 */
  releaseUrl?: string;
  /** 最新の版が今より新しい。★畳んでも true のまま(知らせは消さない)。 */
  updateAvailable: boolean;
  /**
   * 最新の版の知らせを畳んでいる(小さく表示する)ときだけ在る。
   * ★画面は updateAvailable と本項目で「大きいバナー / 小さな 1 行」を出し分ける。
   */
  collapsedVersion?: string;
  /** 最後に成功した問い合わせの時刻(RFC 3339)。 */
  checkedAt?: string;
  /**
   * 最新の版の目玉の一言(M49-03)。リリースの本文の印の行からサーバが取り出した
   * プレーンテキスト(60 文字まで)。★updateAvailable のときだけ、書かれた言語だけ在る。
   * ★HTML ・Markdown として描かない(React のテキストのまま)。選び方は highlight.ts。
   */
  highlightJa?: string;
  highlightEn?: string;
}

/** POST /api/notices/app-update/check の応答。失敗したときだけ checkError が在る。 */
export interface AppUpdateCheckResult extends AppUpdateStatus {
  checkError?: AppUpdateCheckError | string;
}
