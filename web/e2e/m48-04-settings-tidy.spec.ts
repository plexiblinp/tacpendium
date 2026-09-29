import { existsSync, statSync } from "node:fs";
import { isAbsolute } from "node:path";
import { expect, test } from "@playwright/test";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M48-04(CHANGE-251): 設定画面の整理。
//   - 先頭にバージョンとログファイルのパスを小さく 2 行で出す。ログは実際の書き込み先の絶対パス。
//   - プリセット管理への導線は、基本設定のデフォルトプリセットの隣へ移した後、追補で消した(ヘッダから行く)。
//   - 「初回ガイドを見る」と「詳細情報」の節は消した。
//
// ★E2E のバックエンドは `go run` でリポジトリのルートから起動する(playwright.config.ts)。
//   ⇒ config.toml.example の `file = "logs/tacpendium.log"`(相対)は、書き込み側
//   (internal/infra/log)と同じ ResolveAppPath で作業ディレクトリ基準の絶対パスへ解決される。
//   本 spec は、画面に出た絶対パスのファイルが実在し、API を叩くと実際に書き足されることで
//   「画面のパス = 実際の書き込み先」を確かめる(指示書 §7.1-2)。

interface ConfigBody {
  logging: { file: string; resolvedFile?: string };
}

test("設定画面の先頭に、実際に書き込んでいるログファイルの絶対パスとバージョンが出る", async ({ page, request }) => {
  const res = await request.get("/api/config");
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as ConfigBody;
  // 今の欄(設定の値)は相対のまま変わらない
  expect(body.logging.file).toBe("logs/tacpendium.log");
  const resolved = body.logging.resolvedFile ?? "";
  expect(isAbsolute(resolved), `resolvedFile が絶対パスでない: ${resolved}`).toBe(true);
  expect(resolved.replace(/\\/g, "/").endsWith("/logs/tacpendium.log")).toBe(true);

  // 画面は解決した絶対パスを出す
  await page.goto("/settings");
  const info = page.getByTestId("settings-info");
  await expect(info).toBeVisible();
  await expect(page.getByTestId("settings-info-log-file")).toHaveText(`ログファイル: ${resolved}`);
  await expect(page.getByTestId("settings-info-version")).toHaveText(/^バージョン: \d+\.\d+\.\d+/);

  // 先頭の表示は最初の節(基本設定)より上にある
  const infoBox = await info.boundingBox();
  const basicBox = await page.getByRole("heading", { level: 2, name: "基本設定" }).boundingBox();
  expect(infoBox && basicBox && infoBox.y < basicBox.y).toBeTruthy();

  // ★画面のパスが実際の書き込み先であること: ファイルが在り、リクエストで書き足される
  expect(existsSync(resolved), `画面に出たログファイルが無い: ${resolved}`).toBe(true);
  const before = statSync(resolved).size;
  await expect
    .poll(
      async () => {
        await request.get("/api/config");
        return statSync(resolved).size;
      },
      { message: "画面に出たログファイルへ書き込みが増えない" },
    )
    .toBeGreaterThan(before);
});

// ★M48-04 追補(2026-09-27): 設定画面のプリセット管理へのリンクは消した(開発者の判断)。
//   プリセット管理へはヘッダのナビから行く。
test("設定画面にプリセット管理へのリンク・「詳細情報」「初回ガイドを見る」は無く、ヘッダから /presets へ行ける", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByTestId("settings-info")).toBeVisible();

  await expect(page.getByRole("heading", { level: 2, name: "詳細情報" })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: "プリセット管理" })).toHaveCount(0);
  await expect(page.getByText("初回ガイドを見る")).toHaveCount(0);
  await expect(page.getByTestId("settings-goto-presets")).toHaveCount(0);
  await expect(page.getByText("プリセット管理へ")).toHaveCount(0);

  const navLink = page.locator("header").getByRole("link", { name: "プリセット管理", exact: true });
  await expect(navLink).toBeVisible();
  await navLink.click();
  await expect(page).toHaveURL(/\/presets$/);
});

test("スマホ幅でも長いログのパスが横にはみ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/settings");
  await expect(page.getByTestId("settings-info-log-file")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
