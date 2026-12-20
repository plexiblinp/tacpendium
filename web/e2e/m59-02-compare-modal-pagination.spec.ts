import { test, expect, type Locator } from "@playwright/test";

import { characterIdOf } from "./support/character";
import {
  createComboWithSteps,
  deleteCombos,
  moveIdsOf,
  pageOverflowsHorizontally,
} from "./support/recipe-view";

// M59-02 §1.2-1: 比較の「コンボを追加」モーダルのページ送り(followup compare-add-modal-100-limit-silent)。
//
// ★着手前はモーダルが limit を送らず、BE の既定 100 件で切れて 101 件目以降が候補に出なかった。
// ★キャラは他の spec が使っていない elena にする(教訓 E-232＝E2E は DB を 1 本共有する)。
//   ⇒ 全件数がちょうど作った件数になり、表示の文字列で判定できる。
//   推測: 他の spec が elena へコンボを足さないことを grep で確かめて選んだ(2026-11-18)。
// ★件数は既定の 1 ページ(100)より 1 件多い 101 件(指示書 §5＝100 件を超えるコンボを API で作る・E-972)。
// ★撮影は M59_02_SHOTS=1 のときだけ(E-967)。

const CHARACTER_CODE = "elena";
const COUNT = 101;
const PAGE_SIZE = 100;
const SHOTS_DIR = "../docs/progress/M59-02-shots";

const createdIds: number[] = [];

test.beforeAll(async ({ request }) => {
  test.setTimeout(120_000);
  const characterId = await characterIdOf(request, CHARACTER_CODE);
  const moveIds = await moveIdsOf(request, characterId);
  for (let i = 0; i < COUNT; i++) {
    const { id } = await createComboWithSteps(request, {
      characterId,
      moveIds,
      stepCount: 2,
      memo: `M59-02 ${i}`,
    });
    createdIds.push(id);
  }
});

test.afterAll(async ({ request }) => {
  await deleteCombos(request, createdIds);
});

async function candidateIds(dialog: Locator): Promise<number[]> {
  const raw = await dialog
    .getByTestId("compare-candidate")
    .evaluateAll((lis) => lis.map((li) => li.getAttribute("data-combo-id") ?? ""));
  return raw.map(Number);
}

for (const width of [1280, 390]) {
  test(`幅 ${width}: 101 件目が 2 ページ目に出て、比較へ追加できる`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    // ★比較の先頭を elena のコンボにする ⇒ モーダルの既定キャラが elena になる(DES-005 §5.8)。
    const anchor = createdIds[0];
    await page.goto(`/compare?ids=${anchor}`);
    await page.getByRole("button", { name: "コンボを追加" }).first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const summary = dialog.getByTestId("combo-list-pagination-summary");
    await expect(summary).toHaveText(`全 ${COUNT} 件中 1〜${PAGE_SIZE} 件を表示`);
    await expect(dialog.getByTestId("compare-candidate")).toHaveCount(PAGE_SIZE);
    const firstPage = await candidateIds(dialog);

    if (process.env.M59_02_SHOTS === "1") {
      await page.screenshot({ path: `${SHOTS_DIR}/a-modal-page1-${width}.png` });
    }

    await dialog.getByTestId("combo-list-page-next").click();
    await expect(summary).toHaveText(`全 ${COUNT} 件中 ${COUNT}〜${COUNT} 件を表示`);
    await expect(dialog.getByTestId("compare-candidate")).toHaveCount(1);
    const secondPage = await candidateIds(dialog);

    // ★ページの境で重ならず抜けない(2 ページを合わせると作った 101 件ちょうど)。
    expect(new Set([...firstPage, ...secondPage])).toEqual(new Set(createdIds));
    // ★390 幅でもモーダルのページ送りが画面を横へ溢れさせない(§3.3-1)。
    expect(await pageOverflowsHorizontally(page)).toBe(false);

    if (process.env.M59_02_SHOTS === "1") {
      await page.screenshot({ path: `${SHOTS_DIR}/a-modal-page2-${width}.png` });
    }

    // ★既定の並びは「始動技 → 位置 → … → id 昇順」(repository の resolveSortClause の default)。
    //   作った 101 件は始動技 ・位置などが同じなので id 昇順に並び、作った順の最後が 2 ページ目に来る。
    //   先頭(anchor)は 1 ページ目にあり選択済みである。
    const target = secondPage[0];
    expect(target).toBe(createdIds[COUNT - 1]);
    expect(target).not.toBe(anchor);
    await dialog.locator(`[data-combo-id="${target}"] button`).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(new RegExp(`ids=${anchor}(%2C|,)${target}`));
  });
}
