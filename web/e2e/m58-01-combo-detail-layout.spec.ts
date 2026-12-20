import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

import { characterIdOf } from "./support/character";
import { deleteCombos, moveIdsOf } from "./support/recipe-view";
import { openSetplaySuggestion } from "./support/setplay-fold";

// M58-01(案 D-2): コンボ詳細を PC は 2 段 ・編集画面と同じ順とまとまりに組み替えた。
// ★見るもの＝幅 1280 で 2 段 ／ 390 で 1 列(基本情報だけ開く)／ 帯の数値 ／「直す」で編集画面のそのタブ
//   ／ 自動提案は開いて始まり(2026-11-17)、今の操作ができる。
// ★撮影＝環境変数 M58_SHOTS_DIR があればそこへも置く(完了報告の撮影＝docs/progress/M58-01-shots/)。

const createdIDs: number[] = [];
let comboId = 0;

test.beforeAll(async ({ request }) => {
  const res = await request.put("/api/config", { data: {} });
  expect(res.ok(), `config 初期化失敗: ${res.status()}`).toBeTruthy();
  const characterId = await characterIdOf(request, "ryu");
  const moveIds = await moveIdsOf(request, characterId);
  const created = await request.post("/api/combos", {
    data: {
      characterId,
      isDraft: true,
      position: "mid_screen",
      // ★始動技はサーバが決めない(画面が保存のときに送る)。⇒ 下ごしらえで渡す。
      // ★2 手目を渡す——M43-13 の `[移動, 始動技, …]` の形と同じく、1 手目ではない手を始動技として引けることを見る
      //   (M58-01 レビュー 低-4)。
      starterMoveId: moveIds[1],
      damage: 5120,
      knockdownAdvantage: 18,
      driveAvailableAtStart: 6,
      saAvailableAtStart: 3,
      driveDamage: -1,
      memo: "M58-01 詳細の 2 段\n2 行目",
      link: "https://example.com/m58-01",
      steps: [
        { stepOrder: 1, moveId: moveIds[0], modifiers: { notes: "深めに当てる" } },
        { stepOrder: 2, moveId: moveIds[1] },
        { stepOrder: 3, moveId: moveIds[2], modifiers: { flags: ["delay"], notes: "少し歩いてから" } },
        { stepOrder: 4, moveId: moveIds[3] },
      ],
    },
  });
  expect(created.ok(), `fixture 作成失敗: ${created.status()} ${await created.text()}`).toBeTruthy();
  comboId = (await created.json()).id as number;
  createdIDs.push(comboId);
});

test.afterAll(async ({ request }) => {
  await deleteCombos(request, createdIDs);
});

async function shoot(page: Page, name: string) {
  const dir = process.env.M58_SHOTS_DIR;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: true });
}

test("(1) 幅 1280: 帯の数値 ・左の段と右の段が横に並ぶ ・自動提案は開いている", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/combos/${comboId}`);

  const band = page.getByTestId("combo-detail-band");
  await expect(band.getByTestId("combo-detail-band-damage")).toContainText("5120");
  await expect(band.getByTestId("combo-detail-band-knockdownAdvantage")).toContainText("+18F");
  // ★始動技はレシピと同じ表記(始動技の手＝2 手目の技名の列と同じ語)。
  const starterMove = await page.getByTestId("recipe-text").locator("[data-col='move']").nth(1).textContent();
  expect(starterMove, "レシピの 2 手目が無い").toBeTruthy();
  await expect(band.getByTestId("combo-detail-starter")).toHaveText(new RegExp(`${(starterMove ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));

  const left = await page.getByTestId("combo-detail-left").boundingBox();
  const recipe = await page.getByTestId("combo-detail-recipe-area").boundingBox();
  const right = await page.getByTestId("combo-detail-right").boundingBox();
  expect(left && recipe && right, "段が描かれていない").toBeTruthy();
  // ★左の段は左、レシピと右の残りは右(同じ x)。
  expect(left!.x + left!.width).toBeLessThanOrEqual(recipe!.x + 1);
  expect(Math.abs(recipe!.x - right!.x)).toBeLessThan(2);
  // ★左は全体のおよそ 3/5(2026-11-17 の追補 3)。左の段の中は 2 列。
  const ratio = left!.width / (recipe!.x + recipe!.width - left!.x);
  expect(ratio).toBeGreaterThan(0.5);
  expect(ratio).toBeLessThan(0.65);
  const col1 = await page.getByTestId("combo-detail-info-column-1").boundingBox();
  const col2 = await page.getByTestId("combo-detail-info-column-2").boundingBox();
  expect(col1!.x + col1!.width).toBeLessThanOrEqual(col2!.x + 1);
  expect(Math.abs(col1!.y - col2!.y)).toBeLessThan(2);

  // ★PC はまとまりの中身が常に出ている(畳むのはスマホだけ)。
  await expect(page.getByTestId("combo-detail-group-oki").getByTestId("combo-detail-oki-verified")).toBeVisible();
  await expect(page.getByTestId("combo-detail-link")).toBeVisible();

  // ★レシピは列(補足は技名から分かれる)。
  const notes = page.getByTestId("recipe-text").locator("[data-col='note']");
  await expect(notes.nth(0)).toHaveText("深めに当てる");
  await expect(notes.nth(2)).toHaveText("少し歩いてから");

  // ★自動提案は開いて始まる(2026-11-17・開発者の要望)。
  await expect(page.getByTestId("setplay-section-toggle")).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("setplay-section")).toBeVisible();

  await shoot(page, "detail-1280");
});

test("(2) 幅 390: 1 列(帯 → レシピ → 基本情報)。基本情報だけ開き、ほかは見出しで畳まれる", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/combos/${comboId}`);

  const band = await page.getByTestId("combo-detail-band").boundingBox();
  const recipe = await page.getByTestId("combo-detail-recipe-area").boundingBox();
  const left = await page.getByTestId("combo-detail-left").boundingBox();
  const right = await page.getByTestId("combo-detail-right").boundingBox();
  expect(band!.y).toBeLessThan(recipe!.y);
  expect(recipe!.y).toBeLessThan(left!.y);
  expect(left!.y).toBeLessThan(right!.y);
  expect(Math.abs(recipe!.x - left!.x)).toBeLessThan(2);

  await expect(page.getByTestId("combo-detail-basic-info")).toBeVisible();
  await expect(page.getByTestId("combo-detail-oki-verified")).toBeVisible(); // 見出しの隣の印は畳んでも見える
  await expect(page.getByTestId("combo-detail-link")).toBeHidden();
  await page.getByTestId("combo-detail-group-toggle-links").click();
  await expect(page.getByTestId("combo-detail-link")).toBeVisible();

  // ★横にはみ出さない。
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow, "幅 390 で横にはみ出している").toBe(false);

  await page.getByTestId("combo-detail-group-toggle-links").click();
  await shoot(page, "detail-390");
});

test("(3)「直す」で専用の編集画面のそのタブが開く", async ({ page }) => {
  const cases: Array<[string, string]> = [
    ["combo-detail-edit-basic", "basic"],
    ["combo-detail-edit-oki", "oki"],
    ["combo-detail-edit-tagsMemo", "basic"],
    ["combo-detail-edit-links", "links"],
    ["combo-detail-edit-recipe", "recipe"],
  ];
  for (const [testid, tab] of cases) {
    await page.goto(`/combos/${comboId}`);
    await page.getByTestId(testid).click();
    await expect(page).toHaveURL(new RegExp(`/combos/${comboId}/edit\\?tab=${tab}$`));
    await expect(page.getByTestId(`combo-editor-tab-${tab}`)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(`[id="combo-editor-panel-${tab}"]`)).toBeVisible();
  }
});

test("(4) タブを指さずに開いた編集画面は今のまま基本情報", async ({ page }) => {
  await page.goto(`/combos/${comboId}/edit`);
  await expect(page.getByTestId("combo-editor-tab-basic")).toHaveAttribute("aria-selected", "true");
});

test("(5) 自動提案で今の操作ができる(提案を出す → 行が出る)", async ({ page }) => {
  await page.goto(`/combos/${comboId}`);
  await openSetplaySuggestion(page);
  await page.getByTestId("setplay-generate").click();
  await expect(page.getByTestId("setplay-row").first()).toBeVisible({ timeout: 30_000 });
  // ★閉じた状態は覚えない(再読み込みで開いて始まる)。
  await page.getByTestId("setplay-section-toggle").click();
  await expect(page.getByTestId("setplay-section")).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("setplay-section-toggle")).toHaveAttribute("aria-expanded", "true");
});
