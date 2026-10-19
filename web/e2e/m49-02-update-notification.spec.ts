import { test, expect } from "@playwright/test";

import {
  checkAppUpdateNow,
  clearAppUpdateCollapse,
  fakeGitHubCalls,
  setFakeLatestRelease,
} from "./support/app-update";

// M49-02: 更新通知(CHANGE-261)。
//
//   test 1: 新しい版 → 設定画面の版の横 ・コンボ一覧(PC)・ホーム(スマホ)のバナー →
//           「小さく表示する」で灰色の小さな 1 行に畳まれる(再読み込みしても。知らせは消えない)
//           → もっと新しい版で大きいバナーに戻る
//   test 2: 「今すぐ確かめる」の失敗は理由が出て、バナーは出ない
//   test 3: 送るのは版の問い合わせだけ(偽の GitHub が受けたヘッダ)
//
// ★★本物の GitHub へは通信しない —— E2E のバックエンド(debug ビルド)は
//   TACPENDIUM_UPDATE_CHECK_URL で偽の GitHub(support/fake-github.mjs)へ向いている。
// ★E2E のバックエンドは版を埋め込まない go run なので、名乗る版は 0.0.0-dev である。
// ★★更新通知の状態はサーバ 1 本で共有される(E2E は DB ・サーバを共有)。⇒ 前後で
//   「偽を今の版と同じにして確かめ直す ＋ 畳んだ記録を消す」で元へ戻す。
//   戻さないと、他の spec の画面にバナーが出る。

const CURRENT = "v0.0.0-dev";

test.describe("M49-02 更新通知", () => {
  test.describe.configure({ mode: "serial" });

  const reset = async ({ request }: { request: import("@playwright/test").APIRequestContext }) => {
    await setFakeLatestRelease(request, { status: 200, tag: CURRENT });
    const res = await checkAppUpdateNow(request);
    expect(res.updateAvailable).toBe(false);
    await clearAppUpdateCollapse(request);
  };

  test.beforeEach(reset);
  test.afterAll(async ({ request }) => {
    await reset({ request });
    // ★既定(404 = 静かな失敗)へ戻す。
    await setFakeLatestRelease(request, { status: 404 });
  });

  test("新しい版が出ると設定画面とバナーに出て、「小さく表示する」で小さな 1 行に畳まれ、もっと新しい版で大きく戻る", async ({
    page,
    request,
  }) => {
    await setFakeLatestRelease(request, { status: 200, tag: "v9.9.9" });

    // ── 設定画面の「今すぐ確かめる」 ──
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/settings");
    await expect(page.getByTestId("app-update-available")).toHaveCount(0);
    await page.getByTestId("app-update-check-now").click();
    const note = page.getByTestId("app-update-available");
    await expect(note).toContainText("新しい版 9.9.9 があります");
    // 公式のリリースのページへ別のタブで行ける。
    const open = page.getByTestId("app-update-settings-open");
    await expect(open).toHaveAttribute(
      "href",
      "https://github.com/plexiblinp/tacpendium/releases/tag/v9.9.9",
    );
    await expect(open).toHaveAttribute("target", "_blank");
    // ★版の行の横に出る(版の行の中)。
    await expect(page.getByTestId("settings-info-version").getByTestId("app-update-available")).toBeVisible();

    // ── コンボ一覧(PC の入口)のバナー ──
    await page.goto("/combos");
    const banner = page.getByTestId("app-update-banner");
    await expect(banner).toContainText("新しい版 9.9.9 が出ています");

    // ── ホーム(スマホ)のバナー ──
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByTestId("app-update-banner")).toBeVisible();

    // ── 「小さく表示する」 ── ★知らせは消えず、灰色の小さな 1 行に畳まれる
    await page.getByTestId("app-update-banner-collapse").click();
    await expect(page.getByTestId("app-update-banner")).toHaveCount(0);
    await expect(page.getByTestId("app-update-compact")).toContainText("新しい版 9.9.9 があります");
    await page.reload();
    await expect(page.getByTestId("app-update-banner")).toHaveCount(0);
    await expect(page.getByTestId("app-update-compact")).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/combos");
    await expect(page.getByTestId("app-update-banner")).toHaveCount(0);
    await expect(page.getByTestId("app-update-compact")).toBeVisible();
    await expect(page.getByTestId("app-update-compact-open")).toHaveAttribute(
      "href",
      "https://github.com/plexiblinp/tacpendium/releases/tag/v9.9.9",
    );
    // 設定画面の版の横は灰色で残る。「小さく表示する」のボタンは出ない。
    await page.goto("/settings");
    await expect(page.getByTestId("app-update-available")).toHaveAttribute("data-collapsed", "true");
    await expect(page.getByTestId("app-update-settings-collapse")).toHaveCount(0);
    // 確かめ直しても同じ版なら畳んだまま。★応答を待ってから見る(再レビュー 再中-1)。
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().endsWith("/api/notices/app-update/check") && r.request().method() === "POST",
      ),
      page.getByTestId("app-update-check-now").click(),
    ]);
    await expect(page.getByTestId("app-update-check-now")).toBeEnabled();
    await expect(page.getByTestId("app-update-available")).toHaveAttribute("data-collapsed", "true");
    await expect(page.getByTestId("app-update-result")).toHaveCount(0);

    // ── もっと新しい版が出たら、大きいバナーに戻る ──
    await setFakeLatestRelease(request, { status: 200, tag: "v9.9.10" });
    await page.getByTestId("app-update-check-now").click();
    await expect(page.getByTestId("app-update-available")).toContainText("新しい版 9.9.10 があります");
    await expect(page.getByTestId("app-update-available")).toHaveAttribute("data-collapsed", "false");
    await page.goto("/combos");
    await expect(page.getByTestId("app-update-banner")).toContainText("新しい版 9.9.10 が出ています");
    await expect(page.getByTestId("app-update-compact")).toHaveCount(0);
  });

  test("「今すぐ確かめる」の失敗は理由が出て、バナーは出ない", async ({ page, request }) => {
    await setFakeLatestRelease(request, { status: 429 });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/settings");
    await page.getByTestId("app-update-check-now").click();
    await expect(page.getByTestId("app-update-check-error")).toContainText("1 時間ほど待って");

    await setFakeLatestRelease(request, { status: 500 });
    await page.getByTestId("app-update-check-now").click();
    await expect(page.getByTestId("app-update-check-error")).toContainText(
      "公式のダウンロードページでも確かめられます",
    );

    await page.goto("/combos");
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("app-update-banner")).toHaveCount(0);
    await expect(page.getByTestId("app-update-compact")).toHaveCount(0);
  });

  test("★送るのは版の問い合わせだけ(認証 ・Cookie が無く、User-Agent が在る)", async ({ request }) => {
    const before = (await fakeGitHubCalls(request)).calls;
    await setFakeLatestRelease(request, { status: 200, tag: CURRENT });
    await checkAppUpdateNow(request);
    const after = await fakeGitHubCalls(request);
    expect(after.calls).toBe(before + 1);
    const h = after.lastHeaders;
    expect(h["user-agent"]).toBeTruthy();
    expect(h["user-agent"]).not.toContain("0.0.0");
    expect(h.authorization).toBeUndefined();
    expect(h.cookie).toBeUndefined();
  });
});
