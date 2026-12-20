import { test, expect, type Page } from "@playwright/test";

import { createSetupViaApi, firstMoveIdOf } from "./support/editor-input";
import { initConfig } from "./support/setup-link";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// M66-01 §4.1(別タブ): 同じブラウザの 2 つのタブで同じセットプレイを編集し、片方で保存したあと
// もう片方の窓へ戻っても入力が残り、保存すると版の不一致のモーダルが出る。
// ★着手前は、窓へ戻ったときの取り直し(refetchOnWindowFocus)でフォームが入れ直され(入力が消え)、
//   送る版も最新へ進むため、409 を経ずに先のタブの保存を上書きできた(指示書 §1.1-1 は推測としていた。
//   本 spec の破壊確認＝送る版を live の版へ戻すと PATCH が 200 になって赤、で確かめた。M66-01 完了報告 §5.3)。
// ★サーバの共有状態を書き換えない。触るのは自分で作った親コンボ ・セットプレイだけである
//   (重複の判定は親コンボの中に閉じるため、他 spec と母集団を取り合わない＝E-1016)。

const CHARACTER_ID = 1;
const VIEWPORT = { width: 1280, height: 900 };

// 撮影(指示書 §7.1-4 の撮影の置き場)。`M66_01_SHOTS=1 make e2e-only P="m66-01-setup-editor-refetch.spec.ts"` のときだけ撮る。
async function shot(page: Page, name: string) {
  if (!process.env.M66_01_SHOTS) return;
  // ダイアログのフェードインが済んでから撮る(撮影のときだけ待つ。テストの判定には使わない)。
  await page.waitForTimeout(500);
  await page.screenshot({ path: `../docs/progress/M66-01-shots/${name}.png`, fullPage: false });
}

test.describe("M66-01 セットプレイの編集の別タブ", () => {
  test("窓へ戻っても入力が残り、保存すると版の不一致のモーダルが出て、先のタブの保存が生きている", async ({
    page,
    request,
  }) => {
    await initConfig(page);
    const stamp = `e2e-m66-01-${Date.now()}`;
    const moveId = await firstMoveIdOf(page, CHARACTER_ID);
    const { comboId, setupId } = await createSetupViaApi(page, CHARACTER_ID, moveId, stamp);

    const tabA = page;
    const tabB = await page.context().newPage();
    try {
      await tabA.setViewportSize(VIEWPORT);
      await tabB.setViewportSize(VIEWPORT);

      // ── 2 つのタブで同じセットプレイの編集画面を開く ──
      // ★タブ A は保存の後に 1 つ戻る(leaveBack)ため、戻り先として親コンボの詳細を先に積む。
      await tabA.goto(`/combos/${comboId}`);
      await tabA.goto(`/setups/${setupId}`);
      await tabB.goto(`/setups/${setupId}`);
      const nameA = tabA.getByPlaceholder("セットプレイ名");
      const nameB = tabB.getByPlaceholder("セットプレイ名");
      await expect(nameA).toHaveValue(stamp, { timeout: 20000 });
      await expect(nameB).toHaveValue(stamp, { timeout: 20000 });

      // ── タブ B は書きかけ(まだ保存しない) ──
      await tabB.bringToFront();
      const typed = `${stamp}-B が書きかけ`;
      await nameB.fill(typed);

      // ── タブ A が先に保存する ──
      await tabA.bringToFront();
      await nameA.fill(`${stamp}-A が先に保存`);
      await tabA.getByRole("button", { name: "保存", exact: true }).click();
      await expect
        .poll(async () => (await (await request.get(`/api/setups/${setupId}`)).json()).name, {
          timeout: 10000,
        })
        .toBe(`${stamp}-A が先に保存`);

      // ── タブ B の窓へ戻る(取り直しが走り、新しい版の内容が届く) ──
      await tabB.bringToFront();
      const refetched = tabB.waitForResponse(
        (res) => res.url().endsWith(`/api/setups/${setupId}`) && res.request().method() === "GET",
      );
      await tabB.evaluate(() => {
        window.dispatchEvent(new Event("visibilitychange"));
        window.dispatchEvent(new Event("focus"));
      });
      await refetched;

      // ★入力が残る(取り直しの内容で入れ直さない)。
      await expect(nameB).toHaveValue(typed);
      await shot(tabB, "a1-tab-b-input-kept-after-refetch-w1280");

      // ── タブ B が保存する ⇒ 開いたときの版を送るので 409 ⇒ 版の不一致のモーダル ──
      const [patch] = await Promise.all([
        tabB.waitForResponse(
          (res) => res.url().endsWith(`/api/setups/${setupId}`) && res.request().method() === "PATCH",
        ),
        tabB.getByRole("button", { name: "保存", exact: true }).click(),
      ]);
      expect(patch.status()).toBe(409);
      await expect(tabB.getByTestId("conflict-dialog")).toBeVisible({ timeout: 10000 });
      await expect(nameB).toHaveValue(typed);
      await shot(tabB, "a2-tab-b-version-conflict-dialog-w1280");

      // 先のタブの保存が生きている(上書きされていない)。
      const after = await request.get(`/api/setups/${setupId}`);
      expect((await after.json()).name).toBe(`${stamp}-A が先に保存`);
    } finally {
      await tabB.close();
      await request.delete(`/api/setups/${setupId}`).catch(() => undefined);
      await request.delete(`/api/setups/${setupId}/permanent`).catch(() => undefined);
      await request.delete(`/api/combos/${comboId}`).catch(() => undefined);
      await request.delete(`/api/combos/${comboId}/permanent`).catch(() => undefined);
    }
  });
});
