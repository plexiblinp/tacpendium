import { test, expect, type Page } from "@playwright/test";

// M60-01: サーバーに届かないときの入口の表示(followup app-config-gate-loading-loop-when-server-down)。
//
// ★着手前は、入口の設定の取得(GET /api/config)が失敗すると中の部品がマウントされ、その部品の
//   useConfig() の取り直しで「読み込み中」へ戻る、を約 7 秒ごとに無限に繰り返した(M60-01 §3.3-1 の実査)。
// ★サーバーを止める代わりに、設定の要求だけを route で失敗させる(E2E のスタックは他の spec と共有のため＝E-995)。
//   本文の無い 500＝開発用の Vite の proxy が上流に繋がらないときに返す形(M59-02 追補 A で実物を確かめた)。
// ★失敗の表示はアプリの既定の再試行(3 回・約 7 秒)の後に出るため、待ちを長めにとる。
// ★撮影は明示したときだけ(`M6001_SHOTS=1 make e2e-only P=m60-01`。教訓 E-967)。

const UNREACHABLE = "サーバーに接続できません。アプリが停止している可能性があります。";
const WAIT = { timeout: 20_000 };
// 失敗の表示が出た後、設定の要求が増えないことを見る時間。着手前の繰り返しの周期(約 7 秒)より長くとる。
const QUIET_MS = 10_000;
const CONFIG_URL = /\/api\/config$/;
const SHOTS = process.env.M6001_SHOTS === "1" ? "../docs/progress/M60-01-shots" : null;

async function failConfig(page: Page, counter: { n: number }) {
  await page.route(CONFIG_URL, (route) => {
    counter.n += 1;
    return route.fulfill({ status: 500, body: "" });
  });
}

for (const width of [1280, 390]) {
  test(`幅 ${width}: 設定が取れないと入口に文と［再読み込み］が出て繰り返さず、［再読み込み］で中へ入れる`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 844 });
    const counter = { n: 0 };
    await failConfig(page, counter);
    await page.goto("/combos");

    const message = page.getByTestId("config-unreachable-message");
    await expect(message).toHaveText(`${UNREACHABLE}（HTTP 500）`, WAIT);
    const reload = page.getByRole("button", { name: "再読み込み" });
    await expect(reload).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/entry-${width}.png` });

    // ★繰り返さない: 表示が出た後、設定の要求は増えず、表示も残ったまま。
    const afterShown = counter.n;
    await page.waitForTimeout(QUIET_MS);
    expect(counter.n).toBe(afterShown);
    await expect(message).toBeVisible();
    await expect(page.getByText("読み込み中...")).toHaveCount(0);

    // 失敗を解いて［再読み込み］→ 一覧が出る。
    await page.unroute(CONFIG_URL);
    await reload.click();
    await expect(page.getByTestId("combo-list-character-scope")).toBeVisible(WAIT);
    await expect(message).toHaveCount(0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/after-reload-${width}.png` });
  });
}

test("fetch の失敗(配布物でサーバーが落ちているときの形)は状態の数を付けない", async ({ page }) => {
  test.setTimeout(60_000);
  await page.route(CONFIG_URL, (route) => route.abort("failed"));
  await page.goto("/combos");
  await expect(page.getByTestId("config-unreachable-message")).toHaveText(UNREACHABLE, WAIT);
});
