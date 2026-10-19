import { test, expect } from "@playwright/test";

// M53-02: 通信の入口の防御(Host の許可リスト ・基本のセキュリティヘッダ)を本物のバイナリで確かめる。
//
// ★embed のサーバ(E2E_EMBED_BASE_URL)へ直接つなぐ。baseURL(vite preview)を通すと、
//   許可外の Host は Vite 自身の allowedHosts が 403 で止めてしまい、Go の判定を証明できない。
//   ⇒ 拒否の応答は Go の error.code(host_not_allowed)で見分ける(状態の 403 だけでは足りない)。
//
// ★通す側(localhost ・127.0.0.1)と拒む側(DNS リバインディングの名前)の両方を固定する。
// ★破壊確認(M53-02 完了報告): HostAllowlist の判定を常に通すと、拒否の 2 本が赤になる。

const BASE = process.env.E2E_EMBED_BASE_URL;

// internal/model.ErrorCodeHostNotAllowed(web/src/constants/api-error.ts と同値。spec は m42-06 に倣い字句で持つ)。
const HOST_NOT_ALLOWED = "host_not_allowed";

test.describe("M53-02: Host の許可リストとセキュリティヘッダ", () => {
  test.beforeAll(() => {
    expect(BASE, "E2E_EMBED_BASE_URL が無い(playwright.config.ts の embed のサーバ)").toBeTruthy();
  });

  test("localhost ・127.0.0.1 は通り、全応答にセキュリティヘッダが付く", async ({ request }) => {
    const port = new URL(BASE!).port;
    for (const host of [`localhost:${port}`, `127.0.0.1:${port}`]) {
      for (const path of ["/", "/api/health"]) {
        const res = await request.get(`${BASE}${path}`, { headers: { Host: host } });
        expect(res.status(), `${host}${path}`).toBe(200);
        const h = res.headers();
        expect(h["x-content-type-options"]).toBe("nosniff");
        expect(h["x-frame-options"]).toBe("DENY");
        expect(h["content-security-policy"]).toBe("frame-ancestors 'none'");
        expect(h["content-security-policy-report-only"]).toContain("default-src 'self'");
      }
    }
  });

  test("許可外の名前(DNS リバインディング)は API も画面も 403 host_not_allowed", async ({
    request,
  }) => {
    for (const path of ["/", "/combos", "/api/health", "/api/games/1/characters"]) {
      const res = await request.get(`${BASE}${path}`, {
        headers: { Host: "rebind.attacker.example" },
      });
      expect(res.status(), path).toBe(403);
      expect((await res.json()).error.code, path).toBe(HOST_NOT_ALLOWED);
      // ★拒否の応答にもヘッダが付く(SecurityHeaders は先頭)。
      expect(res.headers()["x-frame-options"]).toBe("DENY");
    }
  });

  test("書き込みの要求も 403 host_not_allowed で拒む(ハンドラへ入らないことは Go のテストが数える)", async ({ request }) => {
    const res = await request.post(`${BASE}/api/tags`, {
      headers: { Host: "rebind.attacker.example" },
      data: { name: "m53-02-should-not-exist" },
    });
    expect(res.status()).toBe(403);
    expect((await res.json()).error.code).toBe(HOST_NOT_ALLOWED);
  });
});
