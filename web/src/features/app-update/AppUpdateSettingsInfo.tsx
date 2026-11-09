import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import {
  APP_UPDATE_CHECK_ERROR_RATE_LIMITED,
  APP_UPDATE_CHECK_ERROR_UNREACHABLE,
} from "@/constants/app-update";

import { useAppUpdateStatus, useCheckAppUpdateNow, useCollapseAppUpdate } from "./api";
import { pickAppUpdateHighlight } from "./highlight";
import ReleasePageLink from "./ReleasePageLink";
import type { AppUpdateCheckResult } from "./types";

/**
 * 設定画面の版の表示の横に出す更新通知(M49-02・決定 #4)。
 *
 * - 新しい版があれば「新しい版 x.y.z があります」とページへのリンク(版の行の右)。
 *   ★畳んでいる(小さく表示する)ときも出す。灰色で控えめにする(知らせは消さない)。
 * - 「今すぐ確かめる」「小さく表示する」のボタン(次の行。後者は畳んでいないときだけ)。
 * - 「今すぐ確かめる」の結果(最新である / 失敗の原因ごとの手順)。
 * - 切られているときは「オフ」とだけ出し、ボタンを出さない(問い合わせない)。
 * - 目玉の一言(M49-03)は版の横の知らせの後ろに出す(React のテキストのまま。無ければ出さない)。
 *
 * ★★失敗の文言は M42 の条件に従う —— 原因ごとに自分でできる手順を出し、ファイル操作を
 *   させず、問い合わせを促さない。★起動時の自動の確認の失敗は出さない(決定 #9。
 *   サーバは失敗を状態に載せない)。
 */
export function AppUpdateVersionNote() {
  const { t, i18n } = useTranslation();
  const status = useAppUpdateStatus();
  const data = status.data;
  if (!data || !data.updateAvailable || !data.latestVersion) {
    return null;
  }
  const highlight = pickAppUpdateHighlight(data, i18n.language);
  return (
    <span
      className="ml-2 inline-flex flex-wrap items-center gap-x-2"
      data-testid="app-update-available"
      data-collapsed={data.collapsedVersion ? "true" : "false"}
    >
      <span className={data.collapsedVersion ? "text-muted-foreground" : "font-medium text-info"}>
        {t("appUpdate.available", { version: data.latestVersion })}
      </span>
      {highlight && (
        <span
          className={data.collapsedVersion ? "text-muted-foreground" : "text-info-subtle-foreground"}
          data-testid="app-update-settings-highlight"
        >
          {highlight}
        </span>
      )}
      <ReleasePageLink
        href={data.releaseUrl}
        label={t("appUpdate.openReleasePage")}
        testId="app-update-settings-open"
      />
    </span>
  );
}

export default function AppUpdateSettingsInfo() {
  const { t, i18n } = useTranslation();
  const status = useAppUpdateStatus();
  const check = useCheckAppUpdateNow();
  const collapse = useCollapseAppUpdate();

  const data = status.data;
  if (!data) {
    return null;
  }
  if (!data.enabled) {
    return <p data-testid="app-update-disabled">{t("appUpdate.disabled")}</p>;
  }

  const formatTime = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ""
      : d.toLocaleString(i18n.language, {
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        });
  };

  return (
    <div className="space-y-1" data-testid="app-update-settings">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => check.mutate()}
          disabled={check.isPending}
          className="rounded border border-input bg-card px-2 py-0.5 text-foreground hover:bg-muted/40 disabled:text-muted-foreground"
          data-testid="app-update-check-now"
        >
          {check.isPending ? t("appUpdate.checking") : t("appUpdate.checkNow")}
        </button>
        {data.updateAvailable && !data.collapsedVersion && (
          <button
            type="button"
            onClick={() => collapse.mutate()}
            disabled={collapse.isPending}
            className="text-muted-foreground hover:underline disabled:text-muted-foreground/50"
            data-testid="app-update-settings-collapse"
          >
            {t("appUpdate.collapse")}
          </button>
        )}
      </div>
      {check.isSuccess && !check.isPending && (
        <CheckResultMessage result={check.data} formatTime={formatTime} />
      )}
      {(check.isError || collapse.isError) && (
        <p className="text-destructive" role="alert" data-testid="app-update-action-error">
          {t("appUpdate.actionError")}
        </p>
      )}
    </div>
  );
}

function CheckResultMessage({
  result,
  formatTime,
}: {
  result: AppUpdateCheckResult;
  formatTime: (iso?: string) => string;
}) {
  const { t } = useTranslation();

  if (result.checkError) {
    if (result.checkError === APP_UPDATE_CHECK_ERROR_UNREACHABLE) {
      return <ErrorLine text={t("appUpdate.errorUnreachable")} />;
    }
    if (result.checkError === APP_UPDATE_CHECK_ERROR_RATE_LIMITED) {
      return <ErrorLine text={t("appUpdate.errorRateLimited")} />;
    }
    // ★知らない原因も「応答がおかしい」として扱う(公式のページへの導線を添える)。
    return (
      <ErrorLine text={t("appUpdate.errorBadResponse")}>
        <ReleasePageLink
          href={result.releaseUrl}
          label={t("appUpdate.open")}
          testId="app-update-error-open"
        />
      </ErrorLine>
    );
  }
  // 新しい版があるときは(畳んでいても)版の横に出ている。ここでは重ねて出さない。
  if (result.updateAvailable) {
    return null;
  }
  return (
    <p data-testid="app-update-result">
      {t("appUpdate.upToDate", { time: formatTime(result.checkedAt) })}
    </p>
  );
}

function ErrorLine({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <p className="text-destructive" role="alert" data-testid="app-update-check-error">
      {text} {children}
    </p>
  );
}
