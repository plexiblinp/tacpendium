import { expect, type APIRequestContext } from "@playwright/test";

// M49-02: 更新通知の状態を E2E から作るためのヘルパ。
//
// ★★E2E は本物の GitHub へ通信しない。バックエンド(debug ビルド)の問い合わせ先は
//   偽の GitHub(support/fake-github.mjs)であり、ここからその応答を切り替える。
// ★本ファイルは spec ではない。

function controlURL(): string {
  const url = process.env.E2E_FAKE_GITHUB_CONTROL_URL;
  if (!url) {
    throw new Error("E2E_FAKE_GITHUB_CONTROL_URL が無い(playwright.config.ts が置く)");
  }
  return url;
}

/**
 * 偽の GitHub が返す最新のリリースを切り替える。status が 200 以外なら失敗を返す。
 * body はリリースの本文(M49-03 目玉の一言の印の行を含められる)。無ければ body を返さない。
 */
export async function setFakeLatestRelease(
  request: APIRequestContext,
  next: { status: number; tag?: string; body?: string },
): Promise<void> {
  const res = await request.post(controlURL(), { data: next });
  expect(res.ok(), `偽の GitHub の切り替えに失敗: ${res.status()}`).toBeTruthy();
}

/** 偽の GitHub が受けた releases/latest の回数と最後の要求ヘッダ。 */
export async function fakeGitHubCalls(
  request: APIRequestContext,
): Promise<{ calls: number; lastHeaders: Record<string, string> }> {
  const res = await request.get(controlURL());
  expect(res.ok()).toBeTruthy();
  return (await res.json()) as { calls: number; lastHeaders: Record<string, string> };
}

/** 「小さく表示する」(畳んだ)記録を消す(debug ビルドだけの経路)。 */
export async function clearAppUpdateCollapse(request: APIRequestContext): Promise<void> {
  const res = await request.delete("/api/debug/notices/app-update");
  expect(
    res.ok(),
    `記録の削除に失敗: ${res.status()}(★E2E バックエンドが -tags=debug で起動しているか)`,
  ).toBeTruthy();
}

/**
 * サーバに確かめ直させ、結果を返す(画面の「今すぐ確かめる」と同じ経路)。
 * ★後片付けでも使う —— 偽を今の版と同じにして確かめ直せば、メモリの結果が「最新」に戻る。
 */
export async function checkAppUpdateNow(request: APIRequestContext): Promise<Record<string, unknown>> {
  const res = await request.post("/api/notices/app-update/check");
  expect(res.ok(), `check に失敗: ${res.status()}`).toBeTruthy();
  return (await res.json()) as Record<string, unknown>;
}
