import { test, expect, type Page } from "@playwright/test";

import { characterIdOf } from "./support/character";
import {
  addRecipeStep,
  createSetupViaApi,
  fillRequiredComboFields,
  firstMoveIdOf,
  gotoNewComboRecipeFor,
  openRecipeTab,
  unsavedDialog,
} from "./support/editor-input";
import { initConfig } from "./support/setup-link";

// M45-03 §4.4: 重複で保存が止まったとき、既存のものへ行けること
// (DES-006 §11.2「重複している既存コンボへのリンクを表示」)。
//
// ★コンボ(VAL-C02・400)は e_honda を使う——どの既存 spec も触っていないキャラであり、
//   playwright はファイル単位で並行に走って DB を 1 本共有するため、他 spec と判定キーを
//   取り合わない。
// ★セットプレイ(VAL-S04・409)の判定は同一親コンボ配下に閉じるため、テストごとに
//   親コンボを作れば他 spec と衝突しない。
//
// ★入力中の画面から離れるため、離脱ガード(保存していない変更があります)が必ず挟まる。
//   ⇒ リンクは入力を黙って捨てない。「保存せずに離れる」を選んで初めて移動する。
//
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。

const CHARACTER_CODE = "e_honda";

const createdComboIDs: number[] = [];
const createdSetupIDs: number[] = [];

async function buildCombo(page: Page, moveId: number) {
  await gotoNewComboRecipeFor(page, CHARACTER_CODE);
  await addRecipeStep(page, moveId);
  await expect(page.locator("ol > li")).toHaveCount(1);
  await fillRequiredComboFields(page);
  await openRecipeTab(page);
}

async function saveCombo(page: Page) {
  const [res] = await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/combos",
    ),
    page.getByRole("button", { name: "保存", exact: true }).click(),
  ]);
  return res;
}

test.beforeEach(async ({ page }) => {
  await initConfig(page);
});

test.afterEach(async ({ request }) => {
  for (const id of [...createdSetupIDs].reverse()) {
    await request.delete(`/api/setups/${id}`).catch(() => undefined);
    await request.delete(`/api/setups/${id}/permanent`).catch(() => undefined);
  }
  createdSetupIDs.length = 0;
  for (const id of [...createdComboIDs].reverse()) {
    await request.delete(`/api/combos/${id}`).catch(() => undefined);
  }
  for (const id of createdComboIDs) {
    await request.delete(`/api/combos/${id}/permanent`).catch(() => undefined);
  }
  createdComboIDs.length = 0;
});

test.describe("M45-03 重複から既存のものへ行ける", () => {
  test("コンボ: 重複の警告のリンクから既存のコンボの詳細へ行ける", async ({ page }) => {
    const characterId = await characterIdOf(page.request, CHARACTER_CODE);
    const moveId = await firstMoveIdOf(page, characterId);

    await buildCombo(page, moveId);
    const first = await saveCombo(page);
    expect(first.status(), `1 本目の登録に失敗: ${await first.text()}`).toBe(201);
    const existingId = (await first.json()).id as number;
    createdComboIDs.push(existingId);

    await buildCombo(page, moveId);
    const second = await saveCombo(page);
    expect(second.status()).toBe(400);
    const body = await second.json();
    const issue = body.error.details.validations.issues.find(
      (i: { code: string }) => i.code === "VAL-C02",
    );
    expect(issue?.details?.existingComboId).toBe(existingId);

    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByText("重複コンボの警告")).toBeVisible();
    const link = page.getByTestId("duplicate-warning-existing-link");
    await expect(link).toHaveAttribute("href", `/combos/${existingId}`);

    await link.click();
    await expect(unsavedDialog(page)).toBeVisible();
    await unsavedDialog(page).getByRole("button", { name: "保存せずに離れる" }).click();
    await expect(page).toHaveURL(new RegExp(`/combos/${existingId}$`));
  });

  test("セットプレイ: 同一レシピ重複のリンクから既存のセットプレイへ行ける", async ({ page }) => {
    const characterId = await characterIdOf(page.request, CHARACTER_CODE);
    const moveId = await firstMoveIdOf(page, characterId);
    const name = `e2e-m45-03-${Date.now()}`;
    const { comboId, setupId } = await createSetupViaApi(page, characterId, moveId, name);
    createdComboIDs.push(comboId);
    createdSetupIDs.push(setupId);

    await page.goto(`/setups/${setupId}`);
    await page.getByTestId("setup-editor-copy").click();
    await page.getByPlaceholder("セットプレイ名").fill(`${name}-dup`);
    await page.getByRole("button", { name: "保存", exact: true }).click();

    await expect(page.getByTestId("setup-editor-duplicate-setup")).toBeVisible();
    const link = page.getByTestId("setup-editor-duplicate-setup-link");
    await expect(link).toHaveAttribute("href", `/setups/${setupId}`);

    await link.click();
    await expect(unsavedDialog(page)).toBeVisible();
    await unsavedDialog(page).getByRole("button", { name: "保存せずに離れる" }).click();
    await expect(page).toHaveURL(new RegExp(`/setups/${setupId}$`));
    await expect(page.getByPlaceholder("セットプレイ名")).toHaveValue(name);
    // ★同じ画面のまま移るため、拒否の表示が残らないこと(レビュー 高-4)。
    await expect(page.getByTestId("setup-editor-duplicate-setup")).toHaveCount(0);
  });
});
