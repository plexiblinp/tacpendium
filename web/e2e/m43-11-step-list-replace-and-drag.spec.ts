import { test, expect, type Page } from "@playwright/test";

import {
  addRecipeStep,
  createSetupViaApi,
  gotoNewComboRecipeFor,
  selectableMoveIds,
} from "./support/editor-input";
import { completeNewComboSave } from "./support/new-combo";

// M43-11: 技の一覧(レシピのステップ)——技変更(技の訂正)・ドラッグでの並べ替え・補足のボタン。
//
// ★見ているもの(指示書 §5 の E2E 行):
//   (1) 行の「技変更」→ 次に入れた技でその行が置き換わり、位置が変わらない。補足は消える(§9.4-2)。
//       ★技を足す経路のうち、全技一覧・仮想コントローラ・キーボードの 3 つを面の上で通す
//         (物理コントローラ・コマンド技の入力はキーボードと同じ受け口＝onStepAdd を通る。
//          実機を要して E2E では模擬できない＝M21-05 spec の冒頭)。
//   (2) つまみのドラッグで入れ替え → 保存した順が変わる。
//   (3) セットプレイのレシピでも同じ操作ができる(§9.4-3 = (a))。
//
// ★「保存した順」は保存の要求そのもの(POST /api/combos ・PATCH /api/setups/:id の本文)で見る。
//   ★保存の形は変えていない —— 並びは steps の配列の順と stepOrder だけで表す。
//
// ★判定キーは本 spec 固有にする(教訓 E-232＝ファイル単位で並行に走り、DB を 1 本共有する)。
// ★作ったコンボ・セットプレイは spec 内で消す。

const STAMP = `m4311-${Date.now()}`;
const KEYBOARD_STORAGE_KEY = "keyboard-bindings-v1";
// ★M21-05 spec と同じ形(`web/CLAUDE.md` §1 の #9)。弱P だけ使う。
const KEYBOARD_BINDINGS = {
  version: 1,
  moves: {
    light_punch: { code: "KeyU", label: "U" },
    medium_punch: { code: "KeyI", label: "I" },
    heavy_punch: { code: "KeyO", label: "O" },
    light_kick: { code: "KeyJ", label: "J" },
    medium_kick: { code: "KeyK", label: "K" },
    heavy_kick: { code: "KeyL", label: "L" },
    up: { code: "KeyW", label: "W" },
    down: { code: "KeyS", label: "S" },
    left: { code: "KeyA", label: "A" },
    right: { code: "KeyD", label: "D" },
  },
  actions: {},
};
// ★判定窓(90ms)より確実に長く空ける(M21-05 spec と同じ値)。
const AFTER_WINDOW_MS = 250;

function stepItems(page: Page) {
  return page.getByTestId("recipe-step-list").locator("> li");
}

async function stepTexts(page: Page): Promise<string[]> {
  return (await stepItems(page).allInnerTexts()).map((t) => t.split("\n").join(" "));
}

/** つまみをマウスで掴み、`to` 行の中心まで少しずつ動かして離す。 */
async function dragRow(page: Page, rows: ReturnType<typeof stepItems>, from: number, to: number) {
  const handle = rows.nth(from).getByTestId("step-list-drag-handle");
  const target = rows.nth(to);
  const h = await handle.boundingBox();
  const t = await target.boundingBox();
  if (h === null || t === null) throw new Error("行の位置が取れない");
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  // ★起動の閾値(4px)を越えてから目標へ。一気に飛ばすと衝突判定の更新が追いつかない。
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2 + 8, { steps: 4 });
  await expect(page.getByTestId("step-list-drag-overlay")).toBeVisible();
  await page.mouse.move(h.x + h.width / 2, t.y + t.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(page.getByTestId("step-list-drag-overlay")).toHaveCount(0);
}

test.describe("M43-11 コンボのレシピ", () => {
  test("★★技変更: 全技一覧・仮想コントローラ・キーボードのどれで入れても、選んだ行が置き換わり位置は変わらない", async ({
    page,
  }) => {
    await page.addInitScript(
      ([key, value]) => window.localStorage.setItem(key as string, value as string),
      [KEYBOARD_STORAGE_KEY, JSON.stringify(KEYBOARD_BINDINGS)] as const,
    );
    await gotoNewComboRecipeFor(page, "jamie");
    const ids = await selectableMoveIds(page);
    expect(ids.length).toBeGreaterThan(4);

    // 3 行を組む。2 行目には補足(フラグ)を付けておく。
    await addRecipeStep(page, ids[0]);
    await page
      .getByTestId("modifier-flags-inline")
      .locator("label")
      .first()
      .locator("input")
      .check();
    await addRecipeStep(page, ids[1]);
    await addRecipeStep(page, ids[2]);
    const rows = stepItems(page);
    await expect(rows).toHaveCount(3);
    const before = await stepTexts(page);

    // ── 全技一覧の経路 ──────────────────────────────────────────────
    await rows.nth(1).getByTestId("step-list-replace").click();
    await expect(rows.nth(1)).toHaveAttribute("data-replacing", "true");
    await expect(page.getByTestId("step-list-replace-banner")).toContainText("2 番目");
    await addRecipeStep(page, ids[3]);
    await expect(rows, "★末尾に足されてはいけない").toHaveCount(3);
    await expect(page.getByTestId("step-list-replace-banner")).toHaveCount(0);
    const afterPulldown = await stepTexts(page);
    expect(afterPulldown[0]).toBe(before[0]);
    expect(afterPulldown[2]).toBe(before[2]);
    expect(afterPulldown[1]).not.toBe(before[1]);

    // ── 仮想コントローラの経路 ──────────────────────────────────────
    await rows.nth(0).getByTestId("step-list-replace").click();
    await page.getByTestId("recipe-tab-common").click();
    await page.getByTestId("recipe-common-micro_forward").click();
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText("微歩き");
    expect((await stepTexts(page))[1]).toBe(afterPulldown[1]);

    // ── キーボードの経路(弱P＝立ち弱P) ──────────────────────────────
    await rows.nth(2).getByTestId("step-list-replace").click();
    await page.keyboard.press("u");
    await page.waitForTimeout(AFTER_WINDOW_MS);
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(2)).toContainText("弱P");
    await expect(rows.nth(0)).toContainText("微歩き");

    // ── 取り消しの 3 つ(やめる ・同じ行をもう一度 ・Esc) ────────────────
    await rows.nth(0).getByTestId("step-list-replace").click();
    await page.getByTestId("step-list-replace-cancel").click();
    await expect(page.getByTestId("step-list-replace-banner")).toHaveCount(0);
    await rows.nth(0).getByTestId("step-list-replace").click();
    await rows.nth(0).getByTestId("step-list-replace").click();
    await expect(page.getByTestId("step-list-replace-banner")).toHaveCount(0);
    await rows.nth(0).getByTestId("step-list-replace").click();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("step-list-replace-banner")).toHaveCount(0);
    // 取り消した後の入力は末尾へ足される。
    await page.getByTestId("recipe-common-micro_forward").click();
    await expect(rows).toHaveCount(4);
  });

  test("★★入力面が 2 つある画面(登録画面のセットプレイ行)でも、技変更を押した面へキーボードの入力が届く", async ({
    page,
  }) => {
    // ★レビュー 高-1。物理入力(キーボード ・パッド ・コマンド技)は「最後に触った面」へ届く。
    //   行の「技変更」は仮想コントローラの外に在るため、押しただけでは受け手が移らなかった。
    await page.addInitScript(
      ([key, value]) => window.localStorage.setItem(key as string, value as string),
      [KEYBOARD_STORAGE_KEY, JSON.stringify(KEYBOARD_BINDINGS)] as const,
    );
    await gotoNewComboRecipeFor(page, "jamie");
    const ids = await selectableMoveIds(page);
    // ★セットプレイ行を足す前に組む(行を足すと全技一覧が 2 つになり addRecipeStep が曖昧になる)。
    await addRecipeStep(page, ids[0]);
    await addRecipeStep(page, ids[1]);
    const comboRows = stepItems(page);
    await expect(comboRows).toHaveCount(2);

    const section = page.getByTestId("combo-editor-setup-section");
    await section.getByRole("button", { name: "+ セットプレイを追加" }).click();
    const setupRows = section.getByTestId("step-list-row");
    // セットプレイ行の仮想コントローラを触る ⇒ 物理入力の受け手がセットプレイ行へ移る。
    await section.getByTestId("recipe-tab-common").click();
    await section.getByTestId("recipe-common-micro_forward").click();
    await expect(setupRows).toHaveCount(1);
    // ★対照: この時点のキーボードはセットプレイ行へ足す。
    await page.keyboard.press("u");
    await page.waitForTimeout(AFTER_WINDOW_MS);
    await expect(setupRows).toHaveCount(2);

    // コンボの 1 行目を技変更 → キーボード。
    await comboRows.nth(0).getByTestId("step-list-replace").click();
    await page.keyboard.press("u");
    await page.waitForTimeout(AFTER_WINDOW_MS);
    await expect(comboRows, "★コンボの末尾に足されてはいけない").toHaveCount(2);
    await expect(comboRows.nth(0)).toContainText("弱P");
    await expect(setupRows, "★セットプレイ行へ足されてはいけない").toHaveCount(2);
  });

  test("★★技変更した行の補足は消える(§9.4-2 = (b))、保存した要求も同じ形", async ({ page }) => {
    await gotoNewComboRecipeFor(page, "jamie");
    const ids = await selectableMoveIds(page);
    await page
      .getByTestId("modifier-flags-inline")
      .locator("label")
      .first()
      .locator("input")
      .check();
    await addRecipeStep(page, ids[0]);
    const rows = stepItems(page);
    await expect(rows).toHaveCount(1);
    await rows.nth(0).getByTestId("step-list-replace").click();
    // ★全技一覧の補足欄は［追加］で空に戻っている。⇒ 技変更した行は補足なしになる。
    await addRecipeStep(page, ids[1]);

    await page.getByTestId("combo-editor-draft-checkbox").click();
    let body: { steps: { stepOrder: number; moveId: number | null; modifiers?: unknown }[] } | null =
      null;
    page.on("request", (r) => {
      if (r.method() === "POST" && new URL(r.url()).pathname === "/api/combos") {
        body = r.postDataJSON();
      }
    });
    const id = await completeNewComboSave(page, () =>
      page.getByRole("button", { name: "保存", exact: true }).click(),
    );
    expect(body).not.toBeNull();
    expect(body!.steps).toEqual([{ stepOrder: 1, moveId: ids[1] }]);
    await page.request.delete(`/api/combos/${id}`);
  });

  test("★★ドラッグ: つまみで掴んで入れ替えると、↑↓ と同じ並びになり、保存した順が変わる", async ({
    page,
  }) => {
    await gotoNewComboRecipeFor(page, "jamie");
    const ids = await selectableMoveIds(page);
    for (const id of ids.slice(0, 3)) await addRecipeStep(page, id);
    const rows = stepItems(page);
    await expect(rows).toHaveCount(3);
    const [a, b, c] = await stepTexts(page);

    // ★技変更中にドラッグを始めると、技変更中は取り消される(レビュー 低-2)。
    await rows.nth(1).getByTestId("step-list-replace").click();
    await expect(page.getByTestId("step-list-replace-banner")).toBeVisible();

    // 1 行目を 3 行目の位置へ。
    await dragRow(page, rows, 0, 2);
    await expect(page.getByTestId("step-list-replace-banner")).toHaveCount(0);
    expect(await stepTexts(page)).toEqual([b, c, a].map((s, i) => s.replace(/^\d+\./, `${i + 1}.`)));

    // ↑ で 1 つ戻すと、ドラッグと同じ処理(moveItem)で b, a, c になる。
    await rows.nth(2).getByRole("button", { name: "上へ" }).click();
    const expected = [ids[1], ids[0], ids[2]];

    await page.getByTestId("combo-editor-draft-checkbox").click();
    let body: { steps: { stepOrder: number; moveId: number | null }[] } | null = null;
    page.on("request", (r) => {
      if (r.method() === "POST" && new URL(r.url()).pathname === "/api/combos") {
        body = r.postDataJSON();
      }
    });
    const id = await completeNewComboSave(page, () =>
      page.getByRole("button", { name: "保存", exact: true }).click(),
    );
    expect(body).not.toBeNull();
    expect(body!.steps.map((s) => s.moveId)).toEqual(expected);
    expect(body!.steps.map((s) => s.stepOrder)).toEqual([1, 2, 3]);
    await page.request.delete(`/api/combos/${id}`);
  });

  test("補足のボタンは「補足」と読め、押すと補足のダイアログが開く(振る舞いは不変)", async ({
    page,
  }) => {
    await gotoNewComboRecipeFor(page, "jamie");
    const ids = await selectableMoveIds(page);
    await addRecipeStep(page, ids[0]);
    const button = stepItems(page).first().getByTestId("step-list-modifiers");
    await expect(button).toHaveText("補足");
    await expect(button).toHaveAccessibleName("補足を編集");
    await button.click();
    await expect(page.getByTestId("modifier-flags-dialog")).toBeVisible();
  });
});

test.describe("M43-11 セットプレイのレシピ(§9.4-3 = (a))", () => {
  test("★★セットプレイの編集でも、技変更・ドラッグが効き、保存した順に出る", async ({ page }) => {
    const characterId = await gotoNewComboRecipeFor(page, "jamie");
    const ids = await selectableMoveIds(page);
    const { comboId, setupId } = await createSetupViaApi(
      page,
      characterId,
      ids[0],
      `${STAMP}-setup`,
    );

    await page.goto(`/setups/${setupId}`);
    // セットプレイの編集画面は 1 面だけ(ul)。
    const rows = page.getByTestId("step-list-row");
    await expect(rows).toHaveCount(1);
    await addRecipeStep(page, ids[1]);
    await addRecipeStep(page, ids[2]);
    await expect(rows).toHaveCount(3);

    // 技変更(2 行目 → ids[3])。
    await rows.nth(1).getByTestId("step-list-replace").click();
    await expect(page.getByTestId("step-list-replace-banner")).toBeVisible();
    await addRecipeStep(page, ids[3]);
    await expect(rows).toHaveCount(3);

    // ドラッグ(3 行目 → 1 行目)。
    await dragRow(page, rows, 2, 0);

    let body: { steps: { moveId: number | null }[] } | null = null;
    page.on("request", (r) => {
      if (r.method() === "PATCH" && new URL(r.url()).pathname === `/api/setups/${setupId}`) {
        body = r.postDataJSON();
      }
    });
    await page.getByRole("button", { name: "保存", exact: true }).click();
    await expect(page).not.toHaveURL(new RegExp(`/setups/${setupId}$`));
    expect(body).not.toBeNull();
    expect(body!.steps.map((s) => s.moveId)).toEqual([ids[2], ids[0], ids[3]]);

    await page.request.delete(`/api/setups/${setupId}`);
    await page.request.delete(`/api/combos/${comboId}`);
  });
});
