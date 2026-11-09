import { expect, test, type Page } from "@playwright/test";

import { characterIdOf, gotoComboListFor } from "./support/character";
import { minimalDraftSteps } from "./support/draft-combo";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M50-01: 画面の配色(テーマ)の仕組み(指示書 §5 の E2E)。
//   (1) OS が暗い設定で開くと <html> に dark ・背景が暗い(描画の前に決まる＝theme-init.js)
//   (2) 設定で「明るい」を選び、再読み込みしても明るい
//   (3) 「OS に従う」へ戻すと OS に従う(暗い)
//   (4) 暗い配色で書き出しても、書き出しの文書は明るい色(`D-1247` E)
//   (5) 共通ヘッダの反転(仮置き)は保存され、再読み込みしても保たれる
//
// ★配色の切り替えのゲートは M50-06 で撤去した(E2E のビルドもリリースと同じ形。印 VITE_THEME_SWITCH は無い)。
// ★既存の spec は Playwright の既定(colorScheme: light)のまま＝明るい配色で走る。
// ★localStorage はテストごとに新しい文脈(context)なので、保存の後始末は要らない。

// index.css の --background(明るい＝0 0% 100% ／ 暗い＝222.2 84% 4.9%)の計算後の値。
const LIGHT_BG = "rgb(255, 255, 255)";
const DARK_BG = "rgb(2, 8, 23)";

async function initializeConfig(page: Page) {
  // ★使い捨ての DB は未初期化のため /wizard へ遷移する。PUT /api/config で初期化する(m51-01 と同じ)。
  const res = await page.request.put("/api/config", { data: {} });
  expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
}

async function bodyBackground(page: Page): Promise<string> {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

test.describe("M50-01 OS が暗い設定のとき", () => {
  test.use({ colorScheme: "dark" });

  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
  });

  test("(1) 開くと暗い配色で始まる(<html class=dark> ・背景が暗い)", async ({ page }) => {
    // ★描画の前に決まっていること＝<head> の先頭に同期の classic script(theme-init.js)があり、
    //   DOMContentLoaded の時点で dark が付いている(M50-01 レビュー 低-4＝toHaveClass は再試行するので、
    //   その時点の値は同期の 1 回の読み取りで見る)。
    await page.goto("/settings", { waitUntil: "domcontentloaded" });
    const head = await page.evaluate(() => {
      const first = document.head.firstElementChild as HTMLScriptElement | null;
      return {
        tag: first?.tagName ?? "",
        src: first?.getAttribute("src") ?? "",
        type: first?.getAttribute("type"),
        async: first?.async ?? null,
        defer: first?.defer ?? null,
        darkNow: document.documentElement.classList.contains("dark"),
      };
    });
    expect(head).toEqual({ tag: "SCRIPT", src: "/theme-init.js", type: null, async: false, defer: false, darkNow: true });
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expect(page.getByRole("heading", { level: 2, name: "基本設定" })).toBeVisible();
    expect(await bodyBackground(page)).toBe(DARK_BG);
    await expect(page.getByTestId("settings-theme-select")).toHaveValue("system");
  });

  test("(2)(3) 設定で「明るい」→ 再読み込みでも明るい → 「OS に従う」で暗いへ戻る", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);

    await page.getByTestId("settings-theme-select").selectOption("light");
    await expect(page.locator("html")).not.toHaveClass(/(^|\s)dark(\s|$)/);
    expect(await bodyBackground(page)).toBe(LIGHT_BG);

    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "基本設定" })).toBeVisible();
    await expect(page.locator("html")).not.toHaveClass(/(^|\s)dark(\s|$)/);
    await expect(page.getByTestId("settings-theme-select")).toHaveValue("light");
    expect(await bodyBackground(page)).toBe(LIGHT_BG);

    await page.getByTestId("settings-theme-select").selectOption("system");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    expect(await bodyBackground(page)).toBe(DARK_BG);
  });

  test("(4) 暗い配色で書き出しても、書き出しの文書は明るい色", async ({ page }) => {
    const characterId = await characterIdOf(page.request, "ryu");
    const created = await page.request.post("/api/combos", {
      data: { characterId, isDraft: true, memo: `e2e-m50-01-${Date.now()}`, steps: minimalDraftSteps() },
    });
    expect(created.ok()).toBeTruthy();
    const { id } = (await created.json()) as { id: number };

    await gotoComboListFor(page, "ryu");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);

    // 書き出しのホスト(画面外に描く div。render-and-capture.tsx の renderHidden)が足された時点の
    // 計算後の色を記録する。★ホストは <body> の子なので、画面の `.dark` は CSS 変数として届きうる。
    // ⇒ 届いても文書が色を自前で持っていること(背景 ・文字が明るい配色の値)を見る。
    await page.evaluate(() => {
      const w = window as unknown as { __exportColors: Array<Record<string, string>> };
      w.__exportColors = [];
      new MutationObserver((records) => {
        for (const r of records) {
          for (const n of r.addedNodes) {
            if (!(n instanceof HTMLElement) || n.style.left !== "-100000px") continue;
            const doc = n.firstElementChild as HTMLElement | null;
            w.__exportColors.push({
              htmlDark: String(document.documentElement.classList.contains("dark")),
              hostBg: getComputedStyle(n).backgroundColor,
              docBg: doc ? getComputedStyle(doc).backgroundColor : "",
              docColor: doc ? getComputedStyle(doc).color : "",
            });
          }
        }
      }).observe(document.body, { childList: true });
    });

    await page.getByRole("button", { name: "比較/書き出し対象選択" }).click();
    await page.getByRole("checkbox", { name: `コンボ #${id} を選択` }).click();
    await page.getByTestId("export-open-button").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByTestId("export-format-pdf").click();
    const downloads: string[] = [];
    page.on("download", (d) => downloads.push(d.suggestedFilename()));
    await dialog.getByRole("button", { name: "書き出しを実行" }).click();
    await expect.poll(() => downloads.some((f) => f.endsWith(".pdf")), { timeout: 15_000 }).toBe(true);

    const colors = await page.evaluate(
      () => (window as unknown as { __exportColors: Array<Record<string, string>> }).__exportColors,
    );
    expect(colors.length, "書き出しのホストが 1 つ以上描かれた").toBeGreaterThan(0);
    for (const c of colors) {
      expect(c.htmlDark).toBe("true");
      expect(c.hostBg).toBe(LIGHT_BG);
      expect(c.docBg).toBe(LIGHT_BG);
      // ComboExportDocument の ROOT_STYLE の color(#1b1f24)。暗い配色の --foreground(明るい文字)ではない。
      expect(c.docColor).toBe("rgb(27, 31, 36)");
    }

    const del = await page.request.delete(`/api/combos/${id}`);
    expect(del.ok()).toBeTruthy();
  });
});

test.describe("M50-01 共通ヘッダの反転(仮置き)", () => {
  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
  });

  test("(5) 押すと暗い ⇄ 明るいが替わり、再読み込みしても保たれる", async ({ page }) => {
    await page.goto("/combos");
    const toggle = page.getByTestId("header-theme-toggle");
    await expect(toggle).toHaveAttribute("data-theme-resolved", "light");
    expect(await bodyBackground(page)).toBe(LIGHT_BG);

    await toggle.click();
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    expect(await bodyBackground(page)).toBe(DARK_BG);

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expect(page.getByTestId("header-theme-toggle")).toHaveAttribute("data-theme-resolved", "dark");

    await page.getByTestId("header-theme-toggle").click();
    await expect(page.locator("html")).not.toHaveClass(/(^|\s)dark(\s|$)/);
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/(^|\s)dark(\s|$)/);
  });
});
