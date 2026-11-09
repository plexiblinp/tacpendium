import { test, expect, type Page } from "@playwright/test";

// M53-03: ログインの試行回数の制限(画面側)。
//
// ★★本 spec は応答をブラウザコンテキスト単位で差し替える(m22-02 と同じ形)★★
// 実バックエンドでは制限に当たらない——E2E の設定は password_enabled = false であり、
// しかも Vite の proxy を通る要求は全部ループバック(127.0.0.1)から届くため数えない(§9.4-2 の決定 (a))。
// ⇒ サーバ側の数え方(5 回 ・429 ・Retry-After ・照合しない ・X-Forwarded-For で逃れられない)は
//   Go のテストが固める(internal/api/auth/ratelimit_test.go ・cmd/tacpendium/client_ip_test.go)。
// ★制限を外す口をビルドに置かない(指示書 §2.3 ・§9.1)ため、足場はこの差し替えだけで足りる。
//
// ★照合パターンは「オリジン直下の /api/」に限る(m22-02 の注記と同じ理由)。
const API_ORIGIN_RE = /^https?:\/\/[^/]+\/api\//;

const CORRECT = "correct-horse";
const THRESHOLD = 5;
const RETRY_AFTER_SECONDS = 3;

/**
 * 入場ゲートが有効で、続けて THRESHOLD 回失敗したら RETRY_AFTER_SECONDS 秒 429 を返すサーバを再現する。
 * ★本物と同じく、待ちの間は正しいパスワードでも 429 を返す。
 */
async function simulateRateLimitedServer(page: Page): Promise<{ loginCalls: () => number }> {
  let authenticated = false;
  let failures = 0;
  let lockedUntil = 0;
  let calls = 0;

  await page.route(API_ORIGIN_RE, async (route) => {
    const path = new URL(route.request().url()).pathname;

    if (path === "/api/auth/status") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ passwordRequired: true, passwordSet: true, authenticated }),
      });
      return;
    }

    if (path === "/api/auth/login") {
      calls++;
      const now = Date.now();
      if (now < lockedUntil) {
        await route.fulfill({
          status: 429,
          contentType: "application/json",
          headers: { "Retry-After": String(Math.ceil((lockedUntil - now) / 1000)) },
          body: JSON.stringify({
            error: { code: "too_many_attempts", message: "too many failed attempts; retry later" },
          }),
        });
        return;
      }
      const payload = route.request().postDataJSON() as { password?: string } | null;
      if (payload?.password === CORRECT) {
        failures = 0;
        authenticated = true;
        await route.fulfill({ status: 204, body: "" });
        return;
      }
      failures++;
      if (failures >= THRESHOLD) lockedUntil = now + RETRY_AFTER_SECONDS * 1000;
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "invalid_password", message: "incorrect password" } }),
      });
      return;
    }

    if (path === "/api/health" || path.startsWith("/api/auth/")) {
      await route.continue();
      return;
    }

    if (!authenticated) {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "unauthorized", message: "authentication required" } }),
      });
      return;
    }
    await route.continue();
  });

  return { loginCalls: () => calls };
}

async function submitAndWait(page: Page, password: string): Promise<number> {
  await page.getByTestId("auth-login-password-input").fill(password);
  const [res] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname === "/api/auth/login"),
    page.getByTestId("auth-login-submit").click(),
  ]);
  return res.status();
}

test.describe("M53-03 ログインの試行回数の制限", () => {
  test("失敗を続けると待ちの表示が出て押せなくなり、待てば入れる", async ({ page }) => {
    const server = await simulateRateLimitedServer(page);
    await page.goto("/combos");
    await expect(page.getByTestId("auth-login-title")).toBeVisible();

    // N 回までは今までどおり「パスワードが違います。」(理由を区別しない)。
    for (let i = 0; i < THRESHOLD; i++) {
      expect(await submitAndWait(page, "wrong-password")).toBe(401);
      await expect(page.getByTestId("auth-login-error")).toHaveText("パスワードが違います。");
    }

    // 待ちの間は正しいパスワードでも 429。待ちの秒が出て、ボタンを押せない。
    expect(await submitAndWait(page, CORRECT)).toBe(429);
    await expect(page.getByTestId("auth-login-error")).toHaveText(
      /試行が続いたため、しばらく待ってからやり直してください（あと \d 秒）。/,
    );
    await expect(page.getByTestId("auth-login-submit")).toBeDisabled();
    const callsWhileWaiting = server.loginCalls();

    // 待てば押せるようになり、正しいパスワードで入れる。
    await expect(page.getByTestId("auth-login-submit")).toBeEnabled({
      timeout: (RETRY_AFTER_SECONDS + 2) * 1000,
    });
    // ★待ちの間に要求が飛んでいない(押せないので送られない)。
    expect(server.loginCalls()).toBe(callsWhileWaiting);

    expect(await submitAndWait(page, CORRECT)).toBe(204);
    await expect(page.getByTestId("auth-login-title")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "コンボ一覧" }).first()).toBeVisible();
  });
});
