import { test, expect, type Locator, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

import {
  addRecipeStep,
  createSetupViaApi,
  gotoNewComboRecipeFor,
  selectableMoveIds,
  switchEditorTab,
} from "./support/editor-input";
import { characterIdOf } from "./support/character";
import { deleteCombos, moveIdsOf } from "./support/recipe-view";

// M58-02: 登録 ・編集画面とセットプレイの編集画面で、ステップの一覧を仮想コントローラの右へ(幅 1024 以上で 2 段)。
// ★見るもの(指示書 §5 の E2E 行):
//   (1) コンボの新規 ・編集 ・セットプレイの編集が、幅 1280 ・1024 で 2 段(一覧が盤の右)・390 で縦(一覧が盤の下)
//   (2) 幅 1024 で技を足す ・↑ ・削除が 2 段でも通り、足した行は右の段に出て見える
//   (3) 幅 1024 で通常技タブの方向 ・攻撃ボタンが 44px 以上(Plan の決定 Q2＝通常技タブを測る)
//   (4) セットプレイの編集の幅 390 の行(技名 1 行 ・行の高さ < 80＝M56-06 と同じ物差し)
//   (5) 詳細の上の操作の行が幅 390 でボタンごとに 1 行(1 文字ずつ折れない)・幅 1280 で 1 行
// ★撮影＝環境変数 M58_02_SHOTS_DIR があればそこへ置く(E-967。完了報告の撮影＝docs/progress/M58-02-shots/)。
// ★作ったコンボ ・セットプレイは spec 内で消す(DB は 1 本を共有する)。

const createdComboIds: number[] = [];

test.afterAll(async ({ request }) => {
  await deleteCombos(request, createdComboIds);
});

async function shoot(page: Page, name: string) {
  const dir = process.env.M58_02_SHOTS_DIR;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: true });
}

async function box(l: Locator) {
  const b = await l.boundingBox();
  expect(b, "要素が描かれていない").toBeTruthy();
  return b!;
}

/** 2 段: 盤の段が左、一覧の段が右。上端がほぼ揃い、左はおよそ 3/5。 */
async function expectSplit(page: Page) {
  const board = await box(page.getByTestId("recipe-split-board"));
  const steps = await box(page.getByTestId("recipe-split-steps"));
  expect(board.x + board.width, "一覧の段が盤の段の右にない").toBeLessThanOrEqual(steps.x + 1);
  expect(Math.abs(board.y - steps.y), "2 つの段の上端が揃っていない").toBeLessThan(4);
  const ratio = board.width / (steps.x + steps.width - board.x);
  expect(ratio).toBeGreaterThan(0.55);
  expect(ratio).toBeLessThan(0.65);
  // 盤そのものも左の段の中に在る。
  const vc = await box(page.getByTestId("recipe-controller-root"));
  expect(vc.x + vc.width).toBeLessThanOrEqual(steps.x + 1);
}

/** 縦: 一覧の段が盤の段の下、同じ x。 */
async function expectStacked(page: Page) {
  const board = await box(page.getByTestId("recipe-split-board"));
  const steps = await box(page.getByTestId("recipe-split-steps"));
  expect(steps.y, "一覧の段が盤の段の下にない").toBeGreaterThanOrEqual(board.y + board.height - 1);
  expect(Math.abs(board.x - steps.x)).toBeLessThan(2);
}

const DIRS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const ATTACKS = ["light-punch", "medium-punch", "heavy-punch", "light-kick", "medium-kick", "heavy-kick"];

async function boardButtonSizes(page: Page) {
  await page.getByTestId("recipe-tab-normal").click();
  const out: { id: string; w: number; h: number }[] = [];
  for (const d of DIRS) {
    const b = await box(page.getByTestId(`recipe-dir-${d}`));
    out.push({ id: `dir-${d}`, w: b.width, h: b.height });
  }
  for (const a of ATTACKS) {
    const b = await box(page.getByTestId(`recipe-normal-${a}`));
    out.push({ id: a, w: b.width, h: b.height });
  }
  return out;
}

function stepRows(page: Page) {
  return page.getByTestId("recipe-split-steps").getByTestId("step-list-row");
}

/** 行の名前の列(番号の次の span)の文字。 */
async function rowNames(page: Page): Promise<string[]> {
  return stepRows(page).evaluateAll((lis) =>
    lis.map((li) => ((li.querySelectorAll(":scope > span")[1] as HTMLElement | undefined)?.innerText ?? "").trim()),
  );
}

test.describe("M58-02 コンボの登録 ・編集", () => {
  for (const width of [1280, 1024]) {
    test(`(1) 新規: 幅 ${width} で 2 段(一覧が盤の右)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await gotoNewComboRecipeFor(page, "ryu");
      const ids = await selectableMoveIds(page);
      await addRecipeStep(page, ids[0]);
      await addRecipeStep(page, ids[1]);
      await expectSplit(page);
      await expect(stepRows(page)).toHaveCount(2);
      // ★レシピの流れの 1 行は 2 段の上に全幅(今のまま)。
      const summary = await box(page.getByTestId("combo-editor-recipe-summary"));
      const board = await box(page.getByTestId("recipe-split-board"));
      expect(summary.y + summary.height).toBeLessThanOrEqual(board.y + 1);
      await shoot(page, `new-${width}`);
    });
  }

  test("(1) 新規: 幅 390 では今の縦(一覧が盤の下)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoNewComboRecipeFor(page, "ryu");
    const ids = await selectableMoveIds(page);
    await addRecipeStep(page, ids[0]);
    await expectStacked(page);
    await shoot(page, "new-390");
  });

  test("(2) 幅 1024: 足す ・↑ ・削除が 2 段で通り、足した行は右の段に見える", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await gotoNewComboRecipeFor(page, "ryu");
    const ids = await selectableMoveIds(page);
    await addRecipeStep(page, ids[0]);
    await addRecipeStep(page, ids[1]);
    await addRecipeStep(page, ids[2]);
    await expect(stepRows(page)).toHaveCount(3);
    const before = await rowNames(page);

    // ↑(2 行目を 1 行目へ)。
    await stepRows(page).nth(1).getByRole("button", { name: "上へ", exact: true }).click();
    expect(await rowNames(page)).toEqual([before[1], before[0], before[2]]);

    // 削除(3 行目)。
    await stepRows(page).nth(2).getByRole("button", { name: "削除", exact: true }).click();
    await expect(stepRows(page)).toHaveCount(2);

    // 盤から足す(通常技タブ ・中立 ・弱P)→ 右の段の末尾に増え、その行が段の中で見える。
    await page.getByTestId("recipe-tab-normal").click();
    await page.getByTestId("recipe-dir-5").click();
    await page.getByTestId("recipe-normal-light-punch").click();
    await expect(stepRows(page)).toHaveCount(3);
    const col = await box(page.getByTestId("recipe-split-steps"));
    const last = await box(stepRows(page).last());
    expect(last.x).toBeGreaterThanOrEqual(col.x - 1);
    expect(last.y + last.height).toBeLessThanOrEqual(col.y + col.height + 1);
    await expectSplit(page);
  });

  test("(2) 編集: 手数が多いと右の段の中でスクロールし、足したら最後の行が見える位置へ送る", async ({ page, request }) => {
    const characterId = await characterIdOf(request, "ryu");
    const moveIds = await moveIdsOf(request, characterId);
    const res = await request.post("/api/combos", {
      data: {
        characterId,
        isDraft: true,
        position: "mid_screen",
        steps: Array.from({ length: 24 }, (_, i) => ({ stepOrder: i + 1, moveId: moveIds[i % 4] })),
      },
    });
    expect(res.ok(), `fixture 作成失敗: ${res.status()}`).toBeTruthy();
    const comboId = (await res.json()).id as number;
    createdComboIds.push(comboId);

    await page.setViewportSize({ width: 1024, height: 720 });
    await page.goto(`/combos/${comboId}/edit`);
    await switchEditorTab(page, "recipe");
    await expect(stepRows(page)).toHaveCount(24);
    await expectSplit(page);
    const col = page.getByTestId("recipe-split-steps");
    const scrolls = await col.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
    expect(scrolls, "24 手で右の段が段の中でスクロールしない").toBe(true);
    // ★段は画面の高さを超えない(sticky ＋ 上限)。
    const cb = await box(col);
    expect(cb.height).toBeLessThanOrEqual(720);

    await page.getByTestId("recipe-tab-normal").click();
    await page.getByTestId("recipe-dir-5").click();
    await page.getByTestId("recipe-normal-light-punch").click();
    await expect(stepRows(page)).toHaveCount(25);
    // 末尾へ送ったこと＝最後の行が段の見えている範囲に在る。
    await expect
      .poll(async () => {
        const c = (await col.boundingBox())!;
        const l = (await stepRows(page).last().boundingBox())!;
        return l.y >= c.y - 1 && l.y + l.height <= c.y + c.height + 1;
      })
      .toBe(true);
    await shoot(page, "edit-1024-long");
  });

  test("(3) 幅 1024: 通常技タブの方向 ・攻撃ボタンが 44px 以上(1280 との比較を残す)", async ({ page }) => {
    const sizes: Record<number, { id: string; w: number; h: number }[]> = {};
    for (const width of [1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoNewComboRecipeFor(page, "ryu");
      sizes[width] = await boardButtonSizes(page);
    }
    // ★実測を残す(完了報告へ写す)。
    console.log(`M58-02 board sizes ${JSON.stringify(sizes)}`);
    for (const s of sizes[1024]) {
      expect(s.w, `${s.id} の幅`).toBeGreaterThanOrEqual(44);
      expect(s.h, `${s.id} の高さ`).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("M58-02 セットプレイの編集", () => {
  let setupId = 0;
  let setupComboId = 0;

  async function openSetup(page: Page, width: number, height = 900) {
    await page.setViewportSize({ width, height });
    if (setupId === 0) {
      const characterId = await gotoNewComboRecipeFor(page, "ryu");
      const ids = await selectableMoveIds(page);
      const r = await createSetupViaApi(page, characterId, ids[0], `m5802-${Date.now()}`);
      setupId = r.setupId;
      setupComboId = r.comboId;
      createdComboIds.push(setupComboId);
    }
    await page.goto(`/setups/${setupId}`);
    await expect(page.getByTestId("step-list-row")).toHaveCount(1);
  }

  for (const width of [1280, 1024]) {
    test(`(1) 幅 ${width} で 2 段 ・技を足すと右に増える`, async ({ page }) => {
      await openSetup(page, width);
      await expectSplit(page);
      const ids = await selectableMoveIds(page);
      await addRecipeStep(page, ids[1]);
      await expect(stepRows(page)).toHaveCount(2);
      await shoot(page, `setup-${width}`);
    });
  }

  test("(1)(4) 幅 390 では縦 ・行は技名 1 行で高さ 80 未満", async ({ page }) => {
    await openSetup(page, 390, 844);
    const ids = await selectableMoveIds(page);
    await addRecipeStep(page, ids[1]);
    await addRecipeStep(page, ids[2]);
    await expectStacked(page);
    const rows = stepRows(page);
    await expect(rows).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const h = (await rows.nth(i).boundingBox())!.height;
      expect(h, `${i + 1} 手目の高さ`).toBeLessThan(80);
      const nameH = await rows
        .nth(i)
        .evaluate((li) => (li.querySelectorAll(":scope > span")[1] as HTMLElement).getBoundingClientRect().height);
      expect(nameH, `${i + 1} 手目の技名の高さ`).toBeLessThanOrEqual(24);
    }
    await shoot(page, "setup-390");
  });
});

test.describe("M58-02 詳細の上の操作の行", () => {
  let comboId = 0;
  test.beforeAll(async ({ request }) => {
    const characterId = await characterIdOf(request, "ryu");
    const moveIds = await moveIdsOf(request, characterId);
    const res = await request.post("/api/combos", {
      data: { characterId, isDraft: true, position: "mid_screen", steps: [{ stepOrder: 1, moveId: moveIds[0] }] },
    });
    expect(res.ok()).toBeTruthy();
    comboId = (await res.json()).id as number;
    createdComboIds.push(comboId);
  });

  for (const width of [390, 1280]) {
    test(`(5) 幅 ${width}: 文字でコピー ・編集 ・コピー ・本登録に昇格 ・コンボを削除がボタンごとに 1 行`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/combos/${comboId}`);
      const row = page.getByTestId("combo-detail-actions");
      const buttons = row.locator("a, button");
      // ★M68-01: 先頭に「文字でコピー」の口(★M69-01 からアイコンだけ ＋ ▾ の 2 つのボタン)が入った。「コピー」は M68-01 で「複製」になり、M69-01 で戻した。
      // 文字でコピー ・▾ ・編集 ・コピー ・本登録に昇格(仮登録なので出る)・コンボを削除。
      await expect(buttons, "操作のボタンが 6 つない").toHaveCount(6);
      const n = 6;
      const boxes = [];
      for (let i = 0; i < n; i++) boxes.push(await box(buttons.nth(i)));
      for (const b of boxes) {
        // text-sm(20px)1 行 ＋ 上下の余白で 1 行は 34〜38px。2 行に折れると 44px 以上になる
        //   (着手前の形の実測＝52px。完了報告の破壊確認 (5))。
        expect(b.height, "ボタンの文字が折れている").toBeLessThan(44);
      }
      if (width === 1280) {
        // ★幅 1024 以上の見た目は今のまま＝1 行。
        for (const b of boxes) expect(Math.abs(b.y + b.height / 2 - (boxes[0].y + boxes[0].height / 2))).toBeLessThan(3);
      }
      await shoot(page, `detail-actions-${width}`);
    });
  }
});
