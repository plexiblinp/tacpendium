import { test, expect } from "@playwright/test";

import { ryuCharacterId } from "./support/character";
import { createCombo } from "./support/setup-link";

// M59-02 追補 A(D-1386): サーバに届かない失敗の文面(followup combo-list-fetch-error-empty-message)。
//
// ★着手前は一覧の取り直しが本文の無い 500 で失敗すると「エラーが発生しました: HTTP 500:」(`:` の後ろが空)、
//   fetch そのものが失敗すると「エラーが発生しました: Failed to fetch」(英語)と出た。
// ★サーバを止める代わりに、その画面の取得だけを route で失敗させる(E2E のスタックは他の spec と共有のため)。
//   - 本文の無い 500＝開発用の Vite の proxy が上流に繋がらないときに返す形(追補 A で実物を確かめた)
//   - abort＝fetch が TypeError を投げる(配布物でサーバが落ちているときの形)
// ★失敗が出るまでアプリの既定の再試行(3 回・約 7 秒)を待つため、待ちを長めにとる。

// ★M60-01: 入口の文と同じ文へ揃えた(開発者の決定 1 ・2)。
const UNREACHABLE = "サーバーに接続できません。アプリが停止している可能性があります。";
const WAIT = { timeout: 20_000 };

test.describe("M59-02 追補 A サーバに届かないときの文面", () => {
  let comboId: number | null = null;

  test.afterEach(async ({ request }) => {
    if (comboId !== null) await request.delete(`/api/combos/${comboId}`).catch(() => undefined);
    comboId = null;
  });

  test("一覧: 本文の無い 500 は届かない旨と（HTTP 500）。空の「:」で終わらない", async ({ page }) => {
    test.setTimeout(60_000);
    await page.route(/\/api\/combos\?/, (route) => route.fulfill({ status: 500, body: "" }));
    await page.goto("/combos");
    const alert = page.getByText(`エラーが発生しました: ${UNREACHABLE}（HTTP 500）`);
    await expect(alert).toBeVisible(WAIT);
    await expect(page.getByText(/エラーが発生しました: HTTP 500:\s*$/)).toHaveCount(0);
  });

  test("一覧: fetch の失敗は届かない旨(状態の数は付けない)", async ({ page }) => {
    test.setTimeout(60_000);
    await page.route(/\/api\/combos\?/, (route) => route.abort("failed"));
    await page.goto("/combos");
    await expect(page.getByText(`エラーが発生しました: ${UNREACHABLE}`, { exact: true })).toBeVisible(WAIT);
    await expect(page.getByText(/Failed to fetch/)).toHaveCount(0);
  });

  test("詳細(一覧のほかの 1 画面): 本文の無い 500 で同じ文面", async ({ page }) => {
    test.setTimeout(60_000);
    const characterId = await ryuCharacterId(page);
    comboId = await createCombo(page, characterId, null, "M59-02 追補 A");
    await page.route(new RegExp(`/api/combos/${comboId}$`), (route) =>
      route.fulfill({ status: 500, body: "" }),
    );
    await page.goto(`/combos/${comboId}`);
    await expect(page.getByText(`エラーが発生しました: ${UNREACHABLE}（HTTP 500）`)).toBeVisible(WAIT);
  });

  test("本文のある誤りは今のまま(サーバの文面)", async ({ page }) => {
    test.setTimeout(60_000);
    const body = JSON.stringify({ error: { code: "internal_error", message: "M59-02 の確かめの文面" } });
    await page.route(/\/api\/combos\?/, (route) =>
      route.fulfill({ status: 500, contentType: "application/json", body }),
    );
    await page.goto("/combos");
    await expect(page.getByText("エラーが発生しました: M59-02 の確かめの文面")).toBeVisible(WAIT);
    await expect(page.getByText(UNREACHABLE)).toHaveCount(0);
  });
});
