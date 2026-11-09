import { expect, test } from "@playwright/test";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M50-06 §4.4: リリースのビルドで配色の切り替えが出ること(ゲートの撤去の確かめ)。
//   本 spec は本番と同じ Go の embed 配信(web/playwright.config.ts の E2E_EMBED_PORT)へ直接つなぐ(m45-02 と同じ形)。
//   埋め込まれたフロントは `make e2e-build` の `cd web && pnpm build`＝リリースの各ターゲット(build ・build-*)と
//   同じコマンドで組んだもの(印は付けない。web/src/lib/theme.test.ts が Makefile を読んで確かめる)。
//   (1) index.html の <head> の先頭に theme-init.js のタグが在り、ファイルが配られる
//   (2) OS が暗い設定で開くと暗い配色で始まり、設定画面の 3 択と共通ヘッダの反転が出る
//   (3) 選んだ配色が保存され、再読み込みで保たれる
//
// ★破壊確認(M50-06 完了報告 §4.5-1): vite.config.ts の themeInitScript に「開発サーバだけ」の apply を戻すと
//   (1) が赤になる。

const BASE = process.env.E2E_EMBED_BASE_URL;
const DARK = /(^|\s)dark(\s|$)/;

test.describe("M50-06 リリースのビルドの配色の切り替え(embed 配信)", () => {
  test.use({ colorScheme: "dark" });

  test.beforeAll(() => {
    // ★未設定のまま baseURL(vite preview)へ落ちると、本 spec は検査したいものを検査しない。
    expect(BASE, "E2E_EMBED_BASE_URL が無い(playwright.config.ts の embed のサーバ)").toBeTruthy();
  });

  test("(1) index.html の <head> の先頭に theme-init.js が在り、配られる", async ({ request }) => {
    const html = await (await request.get(`${BASE}/`)).text();
    expect(html).not.toContain("/@vite/client"); // ビルド済みの dist である
    const head = html.slice(html.indexOf("<head>") + "<head>".length);
    expect(head.trimStart().startsWith('<script src="/theme-init.js"></script>'), head.slice(0, 200)).toBe(true);
    const js = await request.get(`${BASE}/theme-init.js`);
    expect(js.status()).toBe(200);
    expect(await js.text()).toContain("ui-theme-v1");
  });

  test("(2)(3) 暗い配色で始まり、3 択 ・反転が出て、選んだ値が再読み込みで保たれる", async ({ page }) => {
    const init = await page.request.put(`${BASE}/api/config`, { data: {} });
    expect(init.ok(), `config 初期化失敗: ${init.status()}`).toBeTruthy();

    await page.goto(`${BASE}/settings`);
    await expect(page.locator("html")).toHaveClass(DARK);
    const select = page.getByTestId("settings-theme-select");
    await expect(select).toHaveValue("system");
    const toggle = page.getByTestId("header-theme-toggle");
    await expect(toggle).toHaveAttribute("data-theme-resolved", "dark");

    await select.selectOption("light");
    await expect(page.locator("html")).not.toHaveClass(DARK);
    await page.reload();
    await expect(page.getByTestId("settings-theme-select")).toHaveValue("light");
    await expect(page.locator("html")).not.toHaveClass(DARK);

    // 共通ヘッダの反転(明るい → 暗い)も保存される。
    await page.getByTestId("header-theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(DARK);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(DARK);
    await expect(page.getByTestId("settings-theme-select")).toHaveValue("dark");
  });
});
