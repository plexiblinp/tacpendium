import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthApiError, authApi, parseRetryAfter } from "./authApi";

// M53-03: 429 の Retry-After を読む。

describe("parseRetryAfter", () => {
  it("秒の整数を読む", () => {
    expect(parseRetryAfter("30")).toBe(30);
    expect(parseRetryAfter(" 300 ")).toBe(300);
  });

  it("無い・日付の形・負の値・小数は null", () => {
    expect(parseRetryAfter(null)).toBeNull();
    expect(parseRetryAfter("")).toBeNull();
    expect(parseRetryAfter("Wed, 21 Oct 2026 07:28:00 GMT")).toBeNull();
    expect(parseRetryAfter("-1")).toBeNull();
    expect(parseRetryAfter("1.5")).toBeNull();
  });
});

describe("authApi の失敗", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubFetch(status: number, headers: Record<string, string>) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ error: { code: "x", message: "y" } }), {
          status,
          headers: { "Content-Type": "application/json", ...headers },
        }),
      ),
    );
  }

  it("429 なら Retry-After の秒を運ぶ", async () => {
    stubFetch(429, { "Retry-After": "30" });
    const err = await authApi.login({ password: "x" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AuthApiError);
    expect((err as AuthApiError).status).toBe(429);
    expect((err as AuthApiError).retryAfterSeconds).toBe(30);
  });

  it("429 以外では Retry-After を読まない", async () => {
    stubFetch(401, { "Retry-After": "30" });
    const err = await authApi.login({ password: "x" }).catch((e: unknown) => e);
    expect((err as AuthApiError).status).toBe(401);
    expect((err as AuthApiError).retryAfterSeconds).toBeNull();
  });
});
