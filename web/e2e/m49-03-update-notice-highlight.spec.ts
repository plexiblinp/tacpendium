import { test, expect } from "@playwright/test";

import { checkAppUpdateNow, clearAppUpdateCollapse, setFakeLatestRelease } from "./support/app-update";

// M49-03: 更新通知に「目玉の一言」を出す。
//
//   test 1: 偽の取得先が一言を含む本文を返す → コンボ一覧のバナー ・畳んだ 1 行 ・設定画面の
//           版の横に一言が出る。★HTML のタグは文字のまま(要素にならない)。画面の言語を
//           英語にすると英語の一言に替わる
//   test 2: 印の行が無い本文 → 通知は今のまま出て、一言の要素は無い
//
// ★★本物の GitHub へは通信しない —— 偽の GitHub(support/fake-github.mjs)が body を返す。
// ★★更新通知の状態はサーバ 1 本で共有される。⇒ M49-02 の spec と同じく、前後で
//   「偽を今の版と同じにして確かめ直す ＋ 畳んだ記録を消す」で元へ戻す。

const CURRENT = "v0.0.0-dev";
const HIGHLIGHT_JA = "<b>新キャラ</b> アルジュンに対応";
const HIGHLIGHT_EN = "Adds support for Arjun";
const BODY = [
  `<!-- highlight-ja: ${HIGHLIGHT_JA} -->`,
  `<!-- highlight-en: ${HIGHLIGHT_EN} -->`,
  "",
  "## 変更点",
  "- 細かな修正",
  "",
].join("\n");

test.describe("M49-03 更新通知の目玉の一言", () => {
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

  test("一言を含む本文 → バナー ・畳んだ 1 行 ・設定画面に文字のまま出て、英語の画面では英語の一言", async ({
    page,
    request,
  }) => {
    await setFakeLatestRelease(request, { status: 200, tag: "v9.9.9", body: BODY });
    const res = await checkAppUpdateNow(request);
    expect(res.highlightJa).toBe(HIGHLIGHT_JA);
    expect(res.highlightEn).toBe(HIGHLIGHT_EN);

    // ── コンボ一覧(PC の入口)のバナー ──
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/combos");
    const banner = page.getByTestId("app-update-banner");
    await expect(banner).toContainText("新しい版 9.9.9 が出ています");
    const highlight = page.getByTestId("app-update-banner-highlight");
    await expect(highlight).toHaveText(`主な変更: ${HIGHLIGHT_JA}`);
    // ★HTML として解釈されない(<b> 要素が作られず、タグが文字として見える)。
    await expect(banner.locator("b")).toHaveCount(0);

    // ── 「小さく表示する」 → 畳んだ 1 行にも一言 ──
    await page.getByTestId("app-update-banner-collapse").click();
    await expect(page.getByTestId("app-update-compact")).toBeVisible();
    await expect(page.getByTestId("app-update-compact-highlight")).toHaveText(HIGHLIGHT_JA);

    // ── 設定画面の版の横 → 画面の言語を英語にすると英語の一言 ──
    await page.goto("/settings");
    await expect(page.getByTestId("app-update-settings-highlight")).toHaveText(HIGHLIGHT_JA);
    await page.locator("select").filter({ has: page.locator('option[value="en"]') }).first().selectOption("en");
    await expect(page.getByTestId("app-update-settings-highlight")).toHaveText(HIGHLIGHT_EN);
  });

  test("印の行が無い本文では通知は今のまま出て、一言の要素は無い", async ({ page, request }) => {
    await setFakeLatestRelease(request, { status: 200, tag: "v9.9.9", body: "## 変更点\n- 修正\n" });
    await checkAppUpdateNow(request);

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/combos");
    await expect(page.getByTestId("app-update-banner")).toContainText("新しい版 9.9.9 が出ています");
    await expect(page.getByTestId("app-update-banner-highlight")).toHaveCount(0);
    await page.goto("/settings");
    await expect(page.getByTestId("app-update-available")).toContainText("新しい版 9.9.9 があります");
    await expect(page.getByTestId("app-update-settings-highlight")).toHaveCount(0);
  });
});
