import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

import {
  installHttpInterceptor,
  isCurrentUserRequiredError,
  isUnauthorizedError,
  onCurrentUserRequired,
  onUnauthorized,
} from "./http-interceptor";

// ★本モジュールは「401 を捕まえる場所は 1 か所」(指示書 §4.3-2・§5.1-5)と
// 「428(誰として操作するかが決まらない＝M48-05)を捕まえる場所は 1 か所」の実体である。
// 画面ごとに 401 を書かないことの網はここに置く(E-76)。

let uninstall: (() => void) | null = null;
let originalFetch: typeof window.fetch;

function stubFetch(status: number, body = "{}") {
  const impl = vi.fn(
    async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(body, { status, headers: { "Content-Type": "application/json" } }),
  );
  window.fetch = impl as unknown as typeof window.fetch;
  return impl;
}

beforeEach(() => {
  originalFetch = window.fetch;
});

afterEach(() => {
  uninstall?.();
  uninstall = null;
  window.fetch = originalFetch;
});

describe("http-interceptor: 401 の検知", () => {
  it("保護対象の 401 を通知する", async () => {
    stubFetch(401);
    uninstall = installHttpInterceptor();
    const seen = vi.fn();
    onUnauthorized(seen);

    await window.fetch("/api/combos");

    expect(seen).toHaveBeenCalledTimes(1);
  });

  // ★§4.3-4: ログイン経路自身の 401 を巻き込まない。
  // 巻き込むと、パスワードを間違えたときに入力欄が消えて理由も分からなくなる。
  it("ログイン経路の 401 は通知しない", async () => {
    stubFetch(401);
    uninstall = installHttpInterceptor();
    const seen = vi.fn();
    onUnauthorized(seen);

    await window.fetch("/api/auth/login", { method: "POST" });
    await window.fetch("/api/auth/status");

    expect(seen).not.toHaveBeenCalled();
  });

  it("成功時は通知しない(対照)", async () => {
    stubFetch(200);
    uninstall = installHttpInterceptor();
    const seen = vi.fn();
    onUnauthorized(seen);

    await window.fetch("/api/combos");

    expect(seen).not.toHaveBeenCalled();
  });

  it("/api/ 以外は素通しする", async () => {
    stubFetch(401);
    uninstall = installHttpInterceptor();
    const seen = vi.fn();
    onUnauthorized(seen);

    await window.fetch("/src/features/tag/api/tagApi.ts");

    expect(seen).not.toHaveBeenCalled();
  });

  // ★応答を改変しない。副作用は通知だけである。
  it("応答の status と本文を変えない", async () => {
    stubFetch(401, JSON.stringify({ error: { code: "unauthorized" } }));
    uninstall = installHttpInterceptor();

    const res = await window.fetch("/api/combos");

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: { code: "unauthorized" } });
  });

  it("多重設置しない", async () => {
    stubFetch(401);
    uninstall = installHttpInterceptor();
    installHttpInterceptor();
    const seen = vi.fn();
    onUnauthorized(seen);

    await window.fetch("/api/combos");

    // 2 回包んでいたら 2 回通知される。
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it("購読を解除できる", async () => {
    stubFetch(401);
    uninstall = installHttpInterceptor();
    const seen = vi.fn();
    const off = onUnauthorized(seen);
    off();

    await window.fetch("/api/combos");

    expect(seen).not.toHaveBeenCalled();
  });
});

describe("http-interceptor: 利用者(M48-05)", () => {
  // ★選んだ利用者はサーバのセッション(Cookie)が決める。X-User-Id は送らない(§9.4-3)。
  it("X-User-Id を付けない", async () => {
    const impl = stubFetch(200);
    uninstall = installHttpInterceptor();

    await window.fetch("/api/tags");

    const init = impl.mock.calls[0][1] as RequestInit | undefined;
    expect(new Headers(init?.headers).has("X-User-Id")).toBe(false);
  });

  it("428 を通知する(選択の画面へ戻す合図)", async () => {
    stubFetch(428, '{"error":{"code":"current_user_required"}}');
    uninstall = installHttpInterceptor();
    const seen = vi.fn();
    const off = onCurrentUserRequired(seen);

    const res = await window.fetch("/api/tags", { method: "POST" });

    expect(seen).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(428);
    off();
  });

  it("428 以外では通知しない", async () => {
    stubFetch(409);
    uninstall = installHttpInterceptor();
    const seen = vi.fn();
    const off = onCurrentUserRequired(seen);

    await window.fetch("/api/tags", { method: "POST" });

    expect(seen).not.toHaveBeenCalled();
    off();
  });
});

describe("isUnauthorizedError", () => {
  it("status を持つエラーを判定できる", () => {
    expect(isUnauthorizedError({ status: 401 })).toBe(true);
    expect(isUnauthorizedError({ status: 500 })).toBe(false);
  });

  // ★fetchJSON は status を message へ埋める(lib/api-client.ts)。
  it("fetchJSON が投げる形の Error を判定できる", () => {
    expect(isUnauthorizedError(new Error('HTTP 401: {"error":{}}'))).toBe(true);
    expect(isUnauthorizedError(new Error("HTTP 500: boom"))).toBe(false);
  });

  it("それ以外は偽", () => {
    expect(isUnauthorizedError(null)).toBe(false);
    expect(isUnauthorizedError("HTTP 401")).toBe(false);
  });
});

describe("isCurrentUserRequiredError(M48-05)", () => {
  // ★クエリの既定の再試行から 428 を外すために使う(main.tsx)。
  it("status 428 と fetchJSON の形を判定し、それ以外は偽", () => {
    expect(isCurrentUserRequiredError({ status: 428 })).toBe(true);
    expect(isCurrentUserRequiredError(new Error('HTTP 428: {"error":{}}'))).toBe(true);
    expect(isCurrentUserRequiredError({ status: 401 })).toBe(false);
    expect(isCurrentUserRequiredError(new Error("HTTP 409: dup"))).toBe(false);
    expect(isCurrentUserRequiredError(null)).toBe(false);
  });
});
