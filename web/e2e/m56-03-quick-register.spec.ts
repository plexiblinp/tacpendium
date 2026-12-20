import { test, expect, type Page } from "@playwright/test";

import { ryuCharacterId } from "./support/character";
import { deleteCombos, pageOverflowsHorizontally } from "./support/recipe-view";
import { createCombo } from "./support/setup-link";

// @e2e-watch: combo-table-width
// ↑ 共有の表の部品(ComboTable 系)の幅を測る spec の目印。部品を触ると段 (i) で引かれる
//   (scripts/e2e-specs-for-files.sh ・検査は scripts/check-e2e-watch.sh。改善レーン 束 10)。

// M56-03: コンボ一覧からの簡易登録(その場の面。開発者の決定 §1.1 の 4 点 ・§9.4 の 4 点)。
//
// 見ること:
//   - 一覧の上の［＋ 簡易登録］で、表の先頭に登録の面が開く(その場の編集と同じ最小の形 ・キャラは一覧の対象キャラ)
//   - 技を足す盤はダイアログ ・仮登録が既定(トグルはオン)
//   - 保存すると面が閉じ、新しい行に札「保存しました」とフォーカス ・先頭に［続けて登録］
//   - ［続けて登録］で同じキャラの新しい面が開く
//   - 登録の面 ⇄ 編集の面: 直しかけなら「とどまる ／ 破棄して移る」を確かめる
//   - 幅 1280 ・390 の両方で通す
//
// ★サーバの共有状態を書き換えない。触るのは自分で作ったコンボだけである(作った id は後で消す)。
// ★撮影は明示したときだけ(`M5603_SHOTS=1 make e2e-only P=m56-03`。教訓 E-967)。

const SHOTS = process.env.M5603_SHOTS === "1" ? "../docs/progress/M56-03-shots" : null;
const STAMP = `m5603-${Date.now()}`;
const OPEN_NAME = "コンボを簡易登録";
const REGION_NAME = "コンボの簡易登録";

/** フォーカスしている行の口の id(保存の後に一覧が新しい行の口へフォーカスを置く)。 */
async function focusedRowId(page: Page): Promise<number> {
  const raw = await page.evaluate(() =>
    document.activeElement?.getAttribute("data-inline-edit-toggle"),
  );
  return Number(raw);
}

async function addOneMove(page: Page) {
  const region = page.getByRole("region", { name: REGION_NAME });
  await region.getByTestId("recipe-board-open").click();
  const dialog = page.getByTestId("recipe-board-dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "中パンチ" }).click();
  await expect(dialog).toBeHidden();
  await expect(region.getByTestId("step-list-row")).toHaveCount(1);
}

/**
 * 保存を押す。★1 回の走行の中で前の spec ・前の幅が消したコンボ(ゴミ箱)と同じ内容なら、
 *   保存の前の確かめ(ゴミ箱に同じものがあります)が出る ⇒ ［新しく作る］で進む(アプリの今の動き)。
 */
async function save(page: Page) {
  const region = page.getByRole("region", { name: REGION_NAME });
  await region.getByRole("button", { name: "保存", exact: true }).click();
  const createNew = page.getByRole("alertdialog").getByRole("button", { name: "新しく作る" });
  const trashed = await createNew
    .waitFor({ state: "visible", timeout: 3000 })
    .then(() => true)
    .catch(() => false);
  if (trashed) await createNew.click();
}

for (const width of [1280, 390]) {
  test.describe(`M56-03 簡易登録(幅 ${width})`, () => {
    let comboIds: number[] = [];

    test.afterEach(async ({ request }) => {
      await deleteCombos(request, comboIds);
      comboIds = [];
    });

    test("［＋ 簡易登録］→ 技を足す → 保存 → 札とフォーカス → ［続けて登録］で次の面", async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const characterId = await ryuCharacterId(page);
      // ★表に行が 1 本以上ある状態で「先頭(1 行目の上)」に開くことを見る(0 件の一覧は空の案内の上に開く)。
      comboIds.push(await createCombo(page, characterId, null, `${STAMP}-${width}-existing`));
      await page.goto(`/combos?character_id=${characterId}`);

      const open = page.getByRole("button", { name: OPEN_NAME });
      await expect(open).toHaveText("＋ 簡易登録");
      await open.click();
      const region = page.getByRole("region", { name: REGION_NAME });
      await expect(region.getByTestId("combo-editor-damage")).toBeVisible({ timeout: 20000 });
      // 表の先頭(1 行目の上)に開く。
      if (width >= 640) {
        const firstRow = page.locator("tbody tr").first();
        await expect(firstRow.getByTestId("combo-inline-create")).toHaveCount(1);
      } else {
        const firstItem = page.getByTestId("combo-card-list").locator("li").first();
        await expect(firstItem.getByTestId("combo-inline-create")).toHaveCount(1);
      }
      // キャラは一覧の対象キャラ(帯に名前を出すだけ ・選べない)。
      await expect(region.getByTestId("combo-inline-editor-heading")).toContainText("リュウ");
      await expect(region.locator('[data-testid^="combo-editor-character"]')).toHaveCount(0);
      // 仮登録が既定(トグルはオン)。タブ ・出さない欄は無い。
      await expect(region.getByTestId("combo-editor-draft-checkbox")).toBeChecked();
      await expect(region.locator('[data-testid^="combo-editor-tab-nav"]')).toHaveCount(0);
      await expect(region.locator('[data-testid^="combo-editor-opponent-stance"]')).toHaveCount(0);
      // ★幅の検査(E-957): PC は表が枠に収まる ・スマホは画面が横にはみ出さない。
      if (width >= 640) {
        const overflow = await page
          .locator("table")
          .first()
          .evaluate((t) => {
            const wrap = t.parentElement as HTMLElement;
            return wrap.scrollWidth - wrap.clientWidth;
          });
        expect(overflow, "簡易登録の面を開いた表").toBeLessThanOrEqual(0);
      } else {
        expect(await pageOverflowsHorizontally(page), "簡易登録の面を開いた画面").toBe(false);
      }
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/open-${width}.png` });

      await addOneMove(page);
      await region.getByTestId("combo-editor-memo").fill(`${STAMP}-${width}-1`);
      await save(page);

      await expect(page.getByTestId("combo-inline-create")).toHaveCount(0);
      await expect(page.getByTestId("combo-inline-saved")).toBeVisible({ timeout: 20000 });
      const newId = await focusedRowId(page);
      expect(newId).toBeGreaterThan(0);
      comboIds.push(newId);
      const saved = (await (await page.request.get(`/api/combos/${newId}`)).json()) as {
        characterId: number;
        isDraft: boolean;
        memo: string;
      };
      expect(saved).toMatchObject({ characterId, isDraft: true, memo: `${STAMP}-${width}-1` });
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/saved-${width}.png` });

      // ［続けて登録］で同じキャラの新しい面。
      await page.getByTestId("combo-quick-create-continue").click();
      await expect(region.getByTestId("combo-editor-damage")).toBeVisible({ timeout: 20000 });
      await expect(region.getByTestId("step-list-row")).toHaveCount(0);
      await expect(region.getByTestId("combo-inline-editor-heading")).toContainText("リュウ");
      // ダメージ ・有利を入れ、トグルを外して本登録で保存する。
      await addOneMove(page);
      await region.getByTestId("combo-editor-damage").fill("1800");
      await region.getByTestId("combo-editor-knockdown-advantage").fill("20");
      await region.getByTestId("combo-editor-memo").fill(`${STAMP}-${width}-2`);
      await region.getByTestId("combo-editor-draft-checkbox").click();
      await save(page);
      await expect(page.getByTestId("combo-inline-create")).toHaveCount(0);
      await expect(page.getByTestId("combo-inline-saved")).toBeVisible({ timeout: 20000 });
      const secondId = await focusedRowId(page);
      comboIds.push(secondId);
      expect(secondId).not.toBe(newId);
      const second = (await (await page.request.get(`/api/combos/${secondId}`)).json()) as {
        isDraft: boolean;
        damage: number;
      };
      expect(second).toMatchObject({ isDraft: false, damage: 1800 });
    });

    test("登録の面 ⇄ 編集の面: 直しかけなら確かめる", async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const characterId = await ryuCharacterId(page);
      const existing = await createCombo(page, characterId, null, `${STAMP}-${width}-existing`);
      comboIds.push(existing);
      await page.goto(`/combos?character_id=${characterId}`);

      await page.getByRole("button", { name: OPEN_NAME }).click();
      const region = page.getByRole("region", { name: REGION_NAME });
      await expect(region.getByTestId("combo-editor-memo")).toBeVisible({ timeout: 20000 });
      await region.getByTestId("combo-editor-memo").fill("直しかけ");

      // 登録の面が直しかけのまま、行の［直す］を押す ⇒ 確かめ。［とどまる］なら入力はそのまま。
      await page.getByRole("button", { name: `コンボ ${existing} をその場で直す` }).click();
      const dialog = page.getByTestId("inline-edit-discard-dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "とどまる" }).click();
      await expect(region.getByTestId("combo-editor-memo")).toHaveValue("直しかけ");

      // ［破棄して移る］なら登録の面が閉じ、編集の面が開く。
      await page.getByRole("button", { name: `コンボ ${existing} をその場で直す` }).click();
      await dialog.getByRole("button", { name: "破棄して移る" }).click();
      await expect(page.getByTestId("combo-inline-create")).toHaveCount(0);
      const editor = page.getByRole("region", { name: `コンボ ${existing} の編集` });
      await expect(editor.getByTestId("combo-editor-memo")).toBeVisible({ timeout: 20000 });

      // 編集の面が直しかけのまま［＋ 簡易登録］⇒ 確かめ。
      await editor.getByTestId("combo-editor-memo").fill(`${STAMP} 直しかけの編集`);
      await page.getByRole("button", { name: OPEN_NAME }).click();
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "破棄して移る" }).click();
      await expect(page.getByTestId("combo-inline-editor")).toHaveCount(0);
      await expect(region.getByTestId("combo-editor-memo")).toBeVisible({ timeout: 20000 });
    });
  });
}
