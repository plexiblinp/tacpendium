import { test, expect } from "@playwright/test";

// M45-02 §1.2-3: 本番と同じ Go の embed 配信(-tags=debug,embed_web)を通る E2E。
//
// ★★他の spec はすべて vite preview(:E2E_VITE_PORT)が画面を配り、/api だけを Go へ proxy する。
//   ⇒ 本番の配信(internal/api/static の SPA フォールバック ・/assets の配信 ・Cache-Control)は
//     E2E で一度も通っていなかった(followup `e2e-does-not-exercise-production-static-serving`)。
//   ⇒ 本 spec だけは embed のサーバ(web/playwright.config.ts の E2E_EMBED_PORT)へ直接つなぐ。
//   §9.4-1 (b) の開発者決定 = 全数は切り替えず、本番の配信を通る spec を 1 本足す。
//
// ★「Vite を通っていない」ことの確かめ方 ——
//   (1) 画面のオリジンが embed のサーバである(baseURL の :E2E_VITE_PORT ではない)
//   (2) 画面が出す要求がすべて同じオリジンへ行く(proxy を介さず Go が /api に応える)
//   (3) index と /assets の Cache-Control が Go の handler の値である(vite preview は付けない)
//
// ★破壊確認(M45-02 完了報告): cmd/tacpendium/serve.go の staticapi.Register を外すと本 spec は赤になる。

const BASE = process.env.E2E_EMBED_BASE_URL;

test.describe("M45-02: 本番と同じ embed 配信", () => {
  test.beforeAll(() => {
    // ★未設定のまま baseURL(vite preview)へ落ちると、本 spec は検査したいものを検査しない。
    expect(BASE, "E2E_EMBED_BASE_URL が無い(playwright.config.ts の embed のサーバ)").toBeTruthy();
  });

  test("index ・/assets ・SPA フォールバック ・/api を Go が同じオリジンで配る", async ({
    request,
  }) => {
    const index = await request.get(`${BASE}/`);
    expect(index.status()).toBe(200);
    expect(index.headers()["cache-control"]).toBe("no-cache");
    const html = await index.text();
    expect(html).toContain('<div id="root">');
    // ★開発サーバの印が無いこと(ビルド済みの dist が埋め込まれている)。
    expect(html).not.toContain("/@vite/client");
    const asset = html.match(/\/assets\/[^"']+\.js/)?.[0];
    expect(asset, "index.html から /assets の script が見つからない").toBeTruthy();

    const js = await request.get(`${BASE}${asset}`);
    expect(js.status()).toBe(200);
    expect(js.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");

    // SPA のルートは index へフォールバックする。
    const deep = await request.get(`${BASE}/combos/new`);
    expect(deep.status()).toBe(200);
    expect(deep.headers()["cache-control"]).toBe("no-cache");
    expect(await deep.text()).toContain('<div id="root">');

    // /assets の欠けは index へ落とさず 404。
    const missing = await request.get(`${BASE}/assets/m45-02-missing.js`);
    expect(missing.status()).toBe(404);
    // ★M53-06 段 A: 本文は Echo の既定の形のまま(v5 の NewHTTPError はメッセージが必須になる。
    //   渡す文言を変えると、ここが赤になる)。
    expect(await missing.json()).toEqual({ message: "Not Found" });

    // ★M53-06 段 A: 未登録の /api は SPA に飲ませず 404(static の handler が返す)。本文も同じ形。
    const unknownAPI = await request.get(`${BASE}/api/m53-06-no-such-route`);
    expect(unknownAPI.status()).toBe(404);
    expect(await unknownAPI.json()).toEqual({ message: "Not Found" });

    // /api は同じオリジンで応える(proxy を介さない)。
    const chars = await request.get(`${BASE}/api/games/1/characters`);
    expect(chars.status()).toBe(200);
    expect(((await chars.json()).items as unknown[]).length).toBeGreaterThan(0);
  });

  test("画面が embed のサーバから配られ、要求がすべて同じオリジンへ行く", async ({ page }) => {
    const origins = new Set<string>();
    page.on("request", (req) => origins.add(new URL(req.url()).origin));

    await page.goto(`${BASE}/combos`);
    await expect(page.getByRole("link", { name: "新規登録" })).toBeVisible();

    // 深いリンクの直接読込(SPA フォールバック)でも画面が出る。
    await page.goto(`${BASE}/combos/new`);
    await expect(page.getByRole("button", { name: /タグを選択、または、新規登録/ })).toBeVisible();

    const embedOrigin = new URL(BASE!).origin;
    expect(new URL(page.url()).origin).toBe(embedOrigin);
    expect([...origins]).toEqual([embedOrigin]);
  });
});
