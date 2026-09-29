import { test, expect, type Page } from "@playwright/test";

import { gotoNewComboRecipeFor } from "./support/editor-input";

// M48-07(CHANGE-255): 画面の小さな直し。
//   (b) キャラの検索は語の先頭一致(「ry」で terry を出さない)
//   (c) スマホ(幅 sm 未満)では通常技タブの方向パッドを出さず、立ち/しゃがみ/ジャンプの 3 択にする
//   ★(a) 確定反撃の画面の幅は m44-05-layout-and-titles.spec.ts が数える(外枠の区分を数える spec に寄せた)。
//
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// ★本 spec はサーバ状態を 1 バイトも書き換えない(コンボは保存しない)。
// ★★抑止を見る spec には対照を添える(`/add_e2e_spec`)——(b) は「先頭が一致するキャラは出る」、
//   (c) は「PC では 3×3 が出る」「PC と同じ技が入る」を同じ画面で主張する。

const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 720 };

function listboxOptions(page: Page) {
  return page.getByRole("listbox").getByRole("option");
}

test.describe("M48-07 (b) キャラの検索は語の先頭一致", () => {
  test("「ry」でリュウだけが出てテリーは出ない ／ 先頭が一致すれば出る", async ({ page }) => {
    await page.goto("/combos");
    await page.getByTestId("combo-list-character-scope").click();
    const search = page.getByPlaceholder("キャラクターを検索");

    await search.fill("ry");
    await expect(listboxOptions(page)).toHaveCount(1);
    await expect(listboxOptions(page).first()).toContainText("リュウ");

    await search.fill("ter");
    await expect(listboxOptions(page)).toHaveCount(1);
    await expect(listboxOptions(page).first()).toContainText("テリー");

    await search.fill("viper");
    await expect(listboxOptions(page)).toHaveCount(1);
    await expect(listboxOptions(page).first()).toContainText("ヴァイパー");
  });
});

test.describe("M48-07 (c) スマホの通常技タブ", () => {
  test("スマホ: 方向パッドが出ず、3 択でしゃがみ・ジャンプの通常技を入れられる", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await gotoNewComboRecipeFor(page, "ryu");
    await page.getByTestId("recipe-tab-normal").click();

    await expect(page.getByTestId("recipe-stance-row")).toBeVisible();
    await expect(page.locator('[data-testid^="recipe-dir-"]')).toHaveCount(0);

    const steps = page.locator("ol > li");
    await page.getByTestId("recipe-stance-2").click();
    await page.getByRole("button", { name: "中パンチ" }).click();
    await expect(steps).toHaveCount(1);
    await expect(steps.nth(0)).toContainText("しゃがみ中P");

    await page.getByTestId("recipe-stance-8").click();
    await page.getByRole("button", { name: "強キック" }).click();
    await expect(steps).toHaveCount(2);
    await expect(steps.nth(1)).toContainText("ジャンプ強K");

    await page.getByTestId("recipe-stance-5").click();
    await page.getByRole("button", { name: "中パンチ" }).click();
    await expect(steps).toHaveCount(3);
    await expect(steps.nth(2)).toContainText("立ち中P");

    // 6HP(前＋強P＝鳩尾砕き)は特殊技タブから入れられる
    await page.getByTestId("recipe-tab-unique").click();
    await page.getByRole("button", { name: /鳩尾砕き/ }).first().click();
    await expect(steps).toHaveCount(4);
    await expect(steps.nth(3)).toContainText("鳩尾砕き");
  });

  test("PC: 3×3 の方向パッドが出て 3 択は出ない ／ 押したときに入る技はスマホと同じ", async ({ page }) => {
    const entered = async (viewport: typeof MOBILE, dirTestId: string) => {
      await page.setViewportSize(viewport);
      await gotoNewComboRecipeFor(page, "ryu");
      await page.getByTestId("recipe-tab-normal").click();
      await page.getByTestId(dirTestId).click();
      await page.getByRole("button", { name: "強キック" }).click();
      const step = page.locator("ol > li").first();
      await expect(step).toBeVisible();
      return (await step.textContent())?.trim();
    };

    await page.setViewportSize(DESKTOP);
    await gotoNewComboRecipeFor(page, "ryu");
    await page.getByTestId("recipe-tab-normal").click();
    await expect(page.locator('[data-testid^="recipe-dir-"]')).toHaveCount(9);
    await expect(page.getByTestId("recipe-stance-row")).toHaveCount(0);

    const pcJump = await entered(DESKTOP, "recipe-dir-8");
    const spJump = await entered(MOBILE, "recipe-stance-8");
    expect(pcJump).toBeTruthy();
    expect(spJump).toBe(pcJump);
  });
});
