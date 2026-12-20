import { test, expect, type Page } from "@playwright/test";

import { ryuCharacterId } from "./support/character";
import { deleteCombos } from "./support/recipe-view";
import { createCombo } from "./support/setup-link";

// M59-01: 簡易登録で入れた内容を、［詳細登録］で専用の新規登録画面へ引き継ぐ(開発者の決定 §1.1 の 2 点 ・§9.4 の 3 点)。
//
// 見ること:
//   - ［＋ 簡易登録］→ 技を足す ・ヒット種別のプルダウン ・メモ →［詳細登録］⇒ 確かめを出さずに新規登録画面へ移り、同じ値が入っている
//   - 何も触らずに離れようとすると確かめが出る(幅 390 ＝フッターのリンク ／ 幅 1280 ＝ブラウザの戻る)
//     ★新規登録画面には共通ヘッダが無く、フッターは幅 640 未満でだけ出る。⇒ 指示書 §5 の「ヘッダのリンク」は
//       幅 390 でフッターのリンク、幅 1280 で戻るに置き換えた(推測。どちらも §4.4 が挙げる経路)。
//   - ［このページに留まる］の後にそのまま保存できる ⇒ 一覧に新しい行
//   - 一覧へ戻ると簡易登録の面は閉じている(§9.4-1 の決定)
//   - 幅 1280 ・390 の両方で通す
//
// ★サーバの共有状態を書き換えない。触るのは自分で作ったコンボだけである(作った id は後で消す)。
// ★撮影は明示したときだけ(`M5901_SHOTS=1 make e2e-only P=m59-01`。教訓 E-967)。

const SHOTS = process.env.M5901_SHOTS === "1" ? "../docs/progress/M59-01-shots" : null;
const STAMP = `m5901-${Date.now()}`;
const OPEN_NAME = "コンボを簡易登録";
const REGION_NAME = "コンボの簡易登録";

/**
 * 専用の新規登録画面の［保存］を押す。★1 回の走行の中で前の幅が消したコンボ(ゴミ箱)と同じ内容なら、
 *   保存の前の確かめ(ゴミ箱に同じものがあります)が出る ⇒ ［新しく作る］で進む(アプリの今の動き)。
 */
async function saveFull(page: Page) {
  await page.getByRole("button", { name: "保存", exact: true }).click();
  const createNew = page.getByRole("alertdialog").getByRole("button", { name: "新しく作る" });
  const trashed = await createNew
    .waitFor({ state: "visible", timeout: 3000 })
    .then(() => true)
    .catch(() => false);
  if (trashed) await createNew.click();
}

for (const width of [1280, 390]) {
  test.describe(`M59-01 簡易登録 →［詳細登録］の引き継ぎ(幅 ${width})`, () => {
    let comboIds: number[] = [];

    test.afterEach(async ({ request }) => {
      await deleteCombos(request, comboIds);
      comboIds = [];
    });

    test("入れた値が新規登録画面に入り、何も触らずに離れると確かめ、そのまま保存できる", async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const characterId = await ryuCharacterId(page);
      comboIds.push(await createCombo(page, characterId, null, `${STAMP}-${width}-existing`));
      await page.goto(`/combos?character_id=${characterId}`);

      await page.getByRole("button", { name: OPEN_NAME }).click();
      const region = page.getByRole("region", { name: REGION_NAME });
      await expect(region.getByTestId("combo-editor-damage")).toBeVisible({ timeout: 20000 });

      // 値を入れる: 技を足す(盤のダイアログ)・区分のプルダウン ・メモ ・ダメージ。
      await region.getByTestId("recipe-board-open").click();
      const board = page.getByTestId("recipe-board-dialog");
      await expect(board).toBeVisible();
      await board.getByRole("button", { name: "中パンチ" }).click();
      await expect(board).toBeHidden();
      await expect(region.getByTestId("step-list-row")).toHaveCount(1);
      await region.getByTestId("combo-editor-hit-type-select").selectOption("counter");
      const memo = `${STAMP}-${width}-carried`;
      await region.getByTestId("combo-editor-memo").fill(memo);
      await region.getByTestId("combo-editor-damage").fill("1234");
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/quick-${width}.png` });

      // ［詳細登録］⇒ 確かめを出さずに新規登録画面へ。
      await region.getByTestId("combo-inline-open-full-editor").click();
      await expect(page).toHaveURL(new RegExp(`/combos/new\\?character=${characterId}$`));
      await expect(page.getByTestId("inline-edit-discard-dialog")).toHaveCount(0);

      // 同じ値が入っている(引き継いだ欄)。仮登録のトグルは簡易登録の既定(オン)のまま。
      await expect(page.getByTestId("combo-editor-memo")).toHaveValue(memo, { timeout: 20000 });
      await expect(page.getByTestId("combo-editor-damage")).toHaveValue("1234");
      await expect(page.getByTestId("combo-editor-draft-checkbox")).toBeChecked();
      // 開いた直後から未保存の変更(何も触っていない)。
      await expect(page.getByTestId("unsaved-changes-armed")).toHaveCount(1);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/full-${width}.png` });

      // 何も触らずに離れようとすると確かめが出る。
      if (width < 640) {
        await page.getByRole("navigation", { name: "ナビゲーション" }).getByRole("link", { name: "コンボ", exact: true }).click();
      } else {
        await page.goBack();
      }
      const guard = page.getByTestId("unsaved-changes-dialog");
      await expect(guard).toBeVisible();
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/guard-${width}.png` });
      await guard.getByRole("button", { name: "このページに留まる" }).click();
      await expect(guard).toBeHidden();
      await expect(page).toHaveURL(/\/combos\/new\?/);
      await expect(page.getByTestId("combo-editor-memo")).toHaveValue(memo);

      // そのまま保存できる(新規の保存の後は今のとおり一覧へ戻る)。
      // ★作った id は保存の応答から取る(一覧はページ送りで、ほかの spec の行が多いと探せない)。
      const created = page.waitForResponse(
        (r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/combos",
      );
      await saveFull(page);
      const newId = ((await (await created).json()) as { id: number }).id;
      expect(newId).toBeGreaterThan(0);
      comboIds.push(newId);
      await expect(page).toHaveURL(new RegExp(`/combos\\?character_id=${characterId}$`), {
        timeout: 20000,
      });
      const saved = (await (await page.request.get(`/api/combos/${newId}`)).json()) as {
        characterId: number;
        isDraft: boolean;
        memo: string;
        damage: number;
        hitType: string;
        steps: unknown[];
        opponentStance: string;
      };
      expect(saved).toMatchObject({
        characterId,
        isDraft: true,
        memo,
        damage: 1234,
        hitType: "counter",
        // 出していない欄＝state が無いときの新規と同じ既定値。
        opponentStance: "any",
      });
      expect(saved.steps).toHaveLength(1);

      // 一覧に新しい行。簡易登録の面は閉じている(§9.4-1 の決定)。
      // ★1 ページ目に出ることは、一覧の既定の並び(更新日の新しい順)に依っている(レビュー 低-2)。
      //   既定の並びを変えたら、ここは絞り込み等で確実に見える形へ直すこと。
      await expect(page.locator(`[data-inline-edit-toggle="${newId}"]`)).toHaveCount(1, {
        timeout: 20000,
      });
      await expect(page.getByTestId("combo-inline-create")).toHaveCount(0);
    });

    test("未編集で［詳細登録］を押すと今のとおり(何も入っていない ・未保存にならない)", async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const characterId = await ryuCharacterId(page);
      await page.goto(`/combos?character_id=${characterId}`);
      await page.getByRole("button", { name: OPEN_NAME }).click();
      const region = page.getByRole("region", { name: REGION_NAME });
      await expect(region.getByTestId("combo-editor-damage")).toBeVisible({ timeout: 20000 });
      await region.getByTestId("combo-inline-open-full-editor").click();
      await expect(page).toHaveURL(new RegExp(`/combos/new\\?character=${characterId}$`));
      await expect(page.getByTestId("combo-editor-memo")).toHaveValue("", { timeout: 20000 });
      await expect(page.getByTestId("combo-editor-damage")).toHaveValue("");
      await expect(page.getByTestId("unsaved-changes-armed")).toHaveCount(0);
    });
  });
}
