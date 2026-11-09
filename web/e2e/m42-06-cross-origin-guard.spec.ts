import { expect, test } from "@playwright/test";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。DB は毎回作り直す seed 済みの使い捨て DB。
//
// M42-06(CHANGE-250): 他のサイトのページからの書き込み系の要求は、入口(cmd/tacpendium/http_chain.go の
// e.Use(mw.CrossOrigin()))で 403 cross_origin_rejected になり、書き込みは起きない。
// ★本物のバイナリの配線を見張るための spec である(ミドルウェア単体のテストは、http_chain.go から
//   この 1 行が消えても緑のまま＝レビュー 中-1)。
// ★Playwright の request は Origin を送らない。ここでは他のサイトのページが送る形を明示的に付ける。
//   要求は Vite preview の proxy(changeOrigin:false)を通り、Host は画面を開いた host:port のまま届く。

test("M42-06: 他のサイトの Origin からの POST は 403 で、データが変わらない ／ 同じ画面の Origin は通る", async ({
  request,
  baseURL,
}) => {
  const stamp = `m4206-xo-${Date.now()}`;
  const tagNames = async () =>
    ((await (await request.get("/api/tags")).json()) as Array<{ name: string }>).map((t) => t.name);

  // --- 他のサイトから(フォームの単純な POST と同じ形) ---
  const foreign = await request.post("/api/tags", {
    headers: { Origin: "https://evil.example", "Content-Type": "text/plain" },
    data: JSON.stringify({ name: stamp }),
  });
  expect(foreign.status()).toBe(403);
  const body = (await foreign.json()) as { error: { code: string } };
  expect(body.error.code).toBe("cross_origin_rejected");
  expect(await tagNames()).not.toContain(stamp);

  // --- 本文なしの POST(手動バックアップ)も止まる ---
  const before = ((await (await request.get("/api/backups")).json()) as { backups: unknown[] }).backups.length;
  const foreignBackup = await request.post("/api/backups", {
    headers: { Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" },
  });
  expect(foreignBackup.status()).toBe(403);
  const after = ((await (await request.get("/api/backups")).json()) as { backups: unknown[] }).backups.length;
  expect(after).toBe(before);

  // --- 同じ画面(Origin が画面の host:port と同じ)からは通る ---
  const origin = new URL(baseURL!).origin;
  const same = await request.post("/api/tags", { headers: { Origin: origin }, data: { name: stamp } });
  expect(same.ok(), `同じ画面の Origin が拒まれた: ${same.status()}`).toBeTruthy();
  const created = (await same.json()) as { id: number };
  expect(await tagNames()).toContain(stamp);
  const del = await request.delete(`/api/tags/${created.id}?force=true`, { headers: { Origin: origin } });
  expect(del.ok()).toBeTruthy();
});
