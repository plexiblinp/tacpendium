import { test, expect, type APIRequestContext } from "@playwright/test";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// M57-01(別タブ): 同じブラウザの 2 つのタブで同じコンボを編集し、後に保存した側に競合のダイアログが出る。
// ★着手前は、タブへ戻ったときの取り直し(refetchOnWindowFocus)で送る版だけが新しくなり、
//   後のタブの保存が 409 を経ずに先のタブの変更を上書きしていた(M56-01 の手動確認)。
// ★サーバの共有状態を書き換えない。触るのは自分で作ったコンボだけである。

const CHARACTER_ID = 1;

async function createCombo(request: APIRequestContext, memo: string): Promise<{ id: number }> {
  const movesRes = await request.get(`/api/moves?character_id=${CHARACTER_ID}`);
  expect(movesRes.ok()).toBeTruthy();
  const moves = (await movesRes.json()).items as Array<{ id: number }>;
  const res = await request.post("/api/combos", {
    data: { characterId: CHARACTER_ID, isDraft: true, memo, steps: [{ stepOrder: 1, moveId: moves[0].id }] },
  });
  expect(res.ok(), `combo 作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()) as { id: number };
}

async function destroyCombo(request: APIRequestContext, id: number): Promise<void> {
  await request.delete(`/api/combos/${id}`);
  await request.delete(`/api/combos/${id}/permanent`);
}

test.describe("M57-01 同じブラウザの別タブの競合", () => {
  test("後に保存したタブに競合のダイアログが出て、入力が残り、先のタブの保存が生きている", async ({
    page,
    request,
  }) => {
    const combo = await createCombo(request, `m57-01 別タブ ${Date.now()}`);
    const tabA = page;
    const tabB = await page.context().newPage();
    try {
      // ── 2 つのタブで同じコンボの編集画面を開く ──
      await tabA.goto(`/combos/${combo.id}/edit`);
      await tabB.goto(`/combos/${combo.id}/edit`);
      const memoA = tabA.getByTestId("combo-editor-memo");
      const memoB = tabB.getByTestId("combo-editor-memo");
      await expect(memoA).toBeVisible({ timeout: 20000 });
      await expect(memoB).toBeVisible({ timeout: 20000 });

      // ── タブ A が先に保存する ──
      await tabA.bringToFront();
      await memoA.fill("タブ A が先に保存した");
      await tabA.getByRole("button", { name: "保存", exact: true }).click();
      await expect
        .poll(async () => (await (await request.get(`/api/combos/${combo.id}`)).json()).memo, {
          timeout: 10000,
        })
        .toBe("タブ A が先に保存した");

      // ── タブ B へ戻る(取り直しが走り、取得の結果の版だけが新しくなる) ──
      await tabB.bringToFront();
      const refetched = tabB.waitForResponse(
        (res) => res.url().endsWith(`/api/combos/${combo.id}`) && res.request().method() === "GET",
      );
      await tabB.evaluate(() => {
        window.dispatchEvent(new Event("visibilitychange"));
        window.dispatchEvent(new Event("focus"));
      });
      await refetched;

      // ── タブ B が後から保存する ──
      const typed = "タブ B が後から書いた内容";
      await memoB.fill(typed);
      await tabB.getByRole("button", { name: "保存", exact: true }).click();

      const dialog = tabB.getByTestId("conflict-dialog");
      await expect(dialog).toBeVisible({ timeout: 10000 });
      await expect(memoB).toHaveValue(typed);

      const after = await request.get(`/api/combos/${combo.id}`);
      expect((await after.json()).memo).toBe("タブ A が先に保存した");
    } finally {
      await tabB.close();
      await destroyCombo(request, combo.id);
    }
  });
});
