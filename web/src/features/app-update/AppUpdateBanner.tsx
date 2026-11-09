import { Info } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useAppUpdateStatus, useCollapseAppUpdate } from "./api";
import { pickAppUpdateHighlight } from "./highlight";
import ReleasePageLink from "./ReleasePageLink";

/**
 * アプリの新しい版が出たことを知らせるバナー(M49-02・決定 #4)。
 *
 * ★★マウント先は HomePage ＋ ComboListPage の 2 か所である(開発者の決定 §9.4-1)——
 *   App.tsx のデスクトップ・リダイレクトにより 640px 以上では HomePage が描画されない。
 *   ⇒ ゲーム更新のバナーと同じ置き方。★並びは 移行告知 → ゲーム更新 → 本バナー
 *   (最も急がないものを下に)。
 *
 * ★★「小さく表示する」で畳んでも知らせは消さない —— 大きい青いバナーの代わりに、
 *   同じ場所へ灰色の小さな 1 行(新しい版があること ＋ ページへのリンク)を残す
 *   (2026-10-03 開発者決定。当初の「この版は知らせない」＝その版のあいだ何も出さない、
 *   は厳しすぎるとして改めた)。もっと新しい版が出たら大きいバナーへ戻る(サーバが判定する)。
 *
 * ★★取得に失敗しても何も出さない —— 起動時の自動の確認の失敗を画面に出さない(決定 #9)
 *   のと同じ扱いである。失敗の理由は設定画面の「今すぐ確かめる」が出す。
 *   (ゲーム更新のバナーは失敗を出すが、あちらは利用者のデータの件数であり、ここは外の
 *   事情の知らせである。)
 *
 * ★畳んだ印はサーバの告知ファイルに残る(ブラウザストレージを使わない)。
 *   ★LAN では全員に効く(決定 #5)。
 *
 * ★★目玉の一言(M49-03)はバナーの見出しの下と、畳んだ 1 行の版の文の後ろに出す。
 *   外から取った文字列なので React のテキストとして描く(HTML ・Markdown として解釈しない。
 *   i18n の補間にも通さない)。一言が無ければ要素も余白も出さない。
 */
export default function AppUpdateBanner() {
  const { t, i18n } = useTranslation();
  const status = useAppUpdateStatus();
  const collapse = useCollapseAppUpdate();

  const data = status.data;
  if (!data || !data.updateAvailable || !data.latestVersion) {
    return null;
  }
  const highlight = pickAppUpdateHighlight(data, i18n.language);

  if (data.collapsedVersion) {
    return (
      <p
        className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"
        role="status"
        data-testid="app-update-compact"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t("appUpdate.compact", { version: data.latestVersion })}</span>
        {highlight && (
          <span data-testid="app-update-compact-highlight">{highlight}</span>
        )}
        <ReleasePageLink
          href={data.releaseUrl}
          label={t("appUpdate.compactOpen")}
          testId="app-update-compact-open"
        />
      </p>
    );
  }

  return (
    <div
      className="rounded-lg border border-info-border bg-info-subtle px-4 py-4"
      role="status"
      data-testid="app-update-banner"
    >
      <h2 className="text-sm font-bold text-info-subtle-foreground">
        {t("appUpdate.bannerTitle", { version: data.latestVersion })}
      </h2>
      {highlight && (
        <p
          className="mt-1 text-sm text-info-subtle-foreground"
          data-testid="app-update-banner-highlight"
        >
          <span className="font-medium">{t("appUpdate.highlightLabel")}</span>{" "}
          <span>{highlight}</span>
        </p>
      )}
      <p className="mt-1 text-sm text-foreground">{t("appUpdate.bannerBody")}</p>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <ReleasePageLink
          href={data.releaseUrl}
          label={t("appUpdate.openReleasePage")}
          testId="app-update-banner-open"
        />
        <button
          type="button"
          onClick={() => collapse.mutate()}
          disabled={collapse.isPending}
          className="text-muted-foreground hover:underline disabled:text-muted-foreground/50"
          data-testid="app-update-banner-collapse"
        >
          {t("appUpdate.collapse")}
        </button>
      </div>
      {collapse.isError && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {t("appUpdate.actionError")}
        </p>
      )}
    </div>
  );
}
