import { test, expect, type Page } from "@playwright/test";

import { createSetupViaApi, firstMoveIdOf } from "./support/editor-input";
import { initConfig } from "./support/setup-link";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M69-01 §4.2: セットプレイの編集で、窓へ戻ったときの取り直しが失敗しても、前のデータでフォームを描き続け、
//   上に知らせを出す(コンボの編集＝CHANGE-309 ・M56-05 と同じ形)。
//   ★着手前は `setupQ.isError` だけを見ていたため、画面全体が「読み込みエラー」に替わり、入力中のフォームが消えた。
//   ★取り直しの成功の側(入力が残る ・送る版は開いたときの版)は m66-01 が見る。本 spec は失敗の側だけを見る。
// ★失敗は page.route で GET /api/setups/:id を 500 にして作る(サーバの状態は変えない)。再試行が
//   既定で 3 回あるため(main.tsx)、知らせが出るまで数秒かかる。
// ★サーバの共有状態を書き換えない。触るのは自分で作った親コンボ ・セットプレイだけである。

const CHARACTER_ID = 1;

// 撮影(指示書 §7.1-4 の撮影の置き場)。`M69_01_SHOTS=1 make e2e-only P="m69-01-setup-editor-refetch-error"` のときだけ撮る。
async function shot(page: Page, name: string) {
  if (!process.env.M69_01_SHOTS) return;
  await page.screenshot({ path: `../docs/progress/M69-01-shots/${name}.png`, fullPage: false });
}

test("取り直しが失敗しても入力中のフォームが残り、上に知らせが出る。次の取り直しが成功したら知らせは消える", async ({
  page,
  request,
}) => {
  await initConfig(page);
  const stamp = `e2e-m69-01-${Date.now()}`;
  const moveId = await firstMoveIdOf(page, CHARACTER_ID);
  const { comboId, setupId } = await createSetupViaApi(page, CHARACTER_ID, moveId, stamp);
  try {

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/setups/${setupId}`);
    const name = page.getByPlaceholder("セットプレイ名");
    await expect(name).toHaveValue(stamp, { timeout: 20000 });
    const typed = `${stamp}-書きかけ`;
    await name.fill(typed);

    // ── 取り直しを失敗させる(GET だけ。保存の PATCH は触らない) ──
    const setupUrl = new RegExp(`/api/setups/${setupId}$`);
    await page.route(setupUrl, (route) =>
      route.request().method() === "GET"
        ? route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({ error: { code: "internal", message: "m69-01" } }),
          })
        : route.fallback(),
    );
    await page.evaluate(() => {
      window.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });

    const notice = page.getByTestId("setup-editor-refetch-error");
    await expect(notice).toBeVisible({ timeout: 30000 });
    await expect(notice).toHaveText(
      "最新の状態を取れませんでした。入力はそのまま残しています。保存のときに、ほかで変わっていないかを確かめます。",
    );
    // 入力が残る ・画面全体が「読み込みエラー」に替わらない ・題名も残る。
    await expect(name).toHaveValue(typed);
    await expect(page.getByText("セットプレイの読み込みに失敗しました。")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await shot(page, "b1-setup-editor-refetch-error-w1280");

    // ── 次の取り直しが成功したら、知らせは消え、入力は残る ──
    await page.unroute(setupUrl);
    const refetched = page.waitForResponse(
      (res) => setupUrl.test(res.url()) && res.request().method() === "GET" && res.ok(),
    );
    await page.evaluate(() => {
      window.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });
    await refetched;
    await expect(notice).toHaveCount(0);
    await expect(name).toHaveValue(typed);
  } finally {
    await request.delete(`/api/setups/${setupId}`).catch(() => undefined);
    await request.delete(`/api/setups/${setupId}/permanent`).catch(() => undefined);
    await request.delete(`/api/combos/${comboId}`).catch(() => undefined);
    await request.delete(`/api/combos/${comboId}/permanent`).catch(() => undefined);
  }
});
