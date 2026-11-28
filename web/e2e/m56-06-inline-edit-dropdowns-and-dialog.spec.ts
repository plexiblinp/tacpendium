import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

import { switchEditorTab } from "./support/editor-input";
import { deleteCombos } from "./support/recipe-view";
import { ryuCharacterId } from "./support/setup-link";

// M56-06: コンボ一覧のその場の編集を縦に短くする(開発者の決定 A〜E ・D-1354)。
//
// 見ること:
//   - 区分(始動位置 ・ヒット種別)をプルダウンで直して保存できる(識別キー ⇒ PUT の確認を通る)
//   - ［＋ 技を足す］で盤のダイアログが出て、技を 1 つ選ぶと末尾へ足して閉じる
//   - ［技変更］で同じダイアログが置き換えの状態で出て、選ぶとその手を置き換えて閉じる
//   - PC(1280)ではダイアログを見出しでつかんで動かせ、画面の外へは出ない
//   - 幅 390 でステップの技名が縦に折れない(行の高さで見る。その場の編集と専用画面の両方)
//
// ★判定キーは本 spec 固有にする(教訓 E-232)。作ったコンボだけを触り、後で消す。

const STAMP = `m5606-${Date.now()}`;
// ★撮影は明示したときだけ(`M5606_SHOTS=1 make e2e-only P=…`)。ふだんの E2E で追跡中の画像
//   (`docs/progress/M56-06-shots/`)を書き換えない(レビュー 高-1)。
const SHOTS = process.env.M5606_SHOTS === "1" ? "../docs/progress/M56-06-shots" : null;
const openAria = (id: number) => `コンボ ${id} をその場で直す`;
const regionName = (id: number) => `コンボ ${id} の編集`;

interface MoveJson {
  id: number;
  code: string;
  nameJa?: string;
}

/** 技名が 4〜10 文字の技を n 個(折れの判定に、ふつうの長さの名前を使う)。 */
async function pickMoves(request: APIRequestContext, characterId: number, n: number): Promise<MoveJson[]> {
  const res = await request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok()).toBeTruthy();
  const items = (await res.json()).items as MoveJson[];
  const picks = items.filter((m) => {
    const len = (m.nameJa ?? "").length;
    return len >= 4 && len <= 10;
  });
  expect(picks.length).toBeGreaterThanOrEqual(n);
  return picks.slice(0, n);
}

async function createCombo(
  page: Page,
  request: APIRequestContext,
  stepCount: number,
): Promise<{ characterId: number; id: number; moves: MoveJson[] }> {
  const characterId = await ryuCharacterId(page);
  const moves = await pickMoves(request, characterId, stepCount);
  const res = await request.post("/api/combos", {
    data: {
      characterId,
      isDraft: true,
      memo: STAMP,
      steps: moves.map((m, i) => ({ stepOrder: i + 1, moveId: m.id })),
    },
  });
  expect(res.ok(), `combo 作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  return { characterId, id: ((await res.json()) as { id: number }).id, moves };
}

async function openInline(page: Page, characterId: number, id: number) {
  await page.goto(`/combos?character_id=${characterId}`);
  await page.getByRole("button", { name: openAria(id) }).click();
  const region = page.getByRole("region", { name: regionName(id) });
  await expect(region.getByTestId("combo-editor-damage")).toBeVisible({ timeout: 20000 });
  return region;
}

test.describe("M56-06 その場の編集＝区分のプルダウン ・技を足す盤のダイアログ", () => {
  let comboIds: number[] = [];

  test.afterEach(async ({ request }) => {
    await deleteCombos(request, comboIds);
    comboIds = [];
  });

  test("区分をプルダウンで直して保存する", async ({ page, request }) => {
    const c = await createCombo(page, request, 2);
    comboIds = [c.id];
    const region = await openInline(page, c.characterId, c.id);
    await expect(region.getByTestId("combo-inline-editor-heading")).toHaveText(
      `コンボ #${c.id} を編集中`,
    );
    // ★入力方式の切り替えは出さない。
    await expect(region.locator('[data-testid^="combo-editor-position-mode"]')).toHaveCount(0);
    await region.getByTestId("combo-editor-position-select").selectOption("corner_opponent");
    await region.getByTestId("combo-editor-hit-type-select").selectOption("counter");
    await region.getByRole("button", { name: "保存" }).click();
    // ★識別キーを変える保存(PUT)は新しい id になる。応答から新しい id を引く。
    const putRes = page.waitForResponse(
      (r) => r.request().method() === "PUT" && r.url().endsWith(`/api/combos/${c.id}`),
    );
    await page.getByRole("button", { name: "再登録する" }).click();
    const put = await putRes;
    expect(put.ok(), await put.text()).toBeTruthy();
    const newId = ((await put.json()) as { id: number }).id;
    comboIds = [...new Set([c.id, newId])];
    const after = (await (await request.get(`/api/combos/${newId}`)).json()) as {
      position?: string;
      hitType?: string;
      startPositionMass?: number;
    };
    expect(after.position).toBe("corner_opponent");
    expect(after.hitType).toBe("counter");
    expect(after.startPositionMass).toBe(148);
  });

  test("［＋ 技を足す］で 1 つ足して閉じ、［技変更］で 1 手置き換えて閉じる", async ({ page, request }) => {
    const c = await createCombo(page, request, 2);
    comboIds = [c.id];
    const region = await openInline(page, c.characterId, c.id);
    const rows = region.getByTestId("step-list-row");
    await expect(rows).toHaveCount(2);
    // 普段は盤を出さない。
    await expect(region.getByTestId("recipe-controller-root")).toHaveCount(0);

    await region.getByTestId("recipe-board-open").click();
    const dialog = page.getByTestId("recipe-board-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "技を足す" })).toBeVisible();
    // ★物理入力の説明の行は出さない(決定 E)。
    await expect(dialog.getByTestId("recipe-keyboard-status")).toHaveCount(0);
    await dialog.getByRole("button", { name: "中パンチ" }).click();
    await expect(dialog).toBeHidden();
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(2)).toContainText("立ち中P");

    await rows.nth(0).getByTestId("step-list-replace").click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "1 手目を置き換え中" })).toBeVisible();
    await expect(dialog.getByTestId("recipe-board-dialog-replacing-step")).toHaveText(
      c.moves[0].nameJa ?? "",
    );
    await dialog.getByRole("button", { name: "中パンチ" }).click();
    await expect(dialog).toBeHidden();
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText("立ち中P");
    await expect(region.locator('[data-replacing="true"]')).toHaveCount(0);
  });

  test("PC ではダイアログを見出しでつかんで動かせ、画面の外へは出ない", async ({ page, request }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const c = await createCombo(page, request, 2);
    comboIds = [c.id];
    const region = await openInline(page, c.characterId, c.id);
    await region.getByTestId("recipe-board-open").click();
    const dialog = page.getByTestId("recipe-board-dialog");
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(300); // 開くときの動き(zoom)が終わるのを待つ
    const before = (await dialog.boundingBox())!;
    const handle = (await page.getByTestId("recipe-board-dialog-handle").boundingBox())!;
    const sx = handle.x + 40;
    const sy = handle.y + handle.height / 2;
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(sx - 120, sy + 40, { steps: 5 });
    await page.mouse.up();
    const moved = (await dialog.boundingBox())!;
    expect(Math.round(moved.x - before.x)).toBe(-120);
    expect(Math.round(moved.y - before.y)).toBe(40);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/after-dialog-moved-1280.png` });

    // 遠くまで引いても窓の内側で止まる。
    const h2 = (await page.getByTestId("recipe-board-dialog-handle").boundingBox())!;
    await page.mouse.move(h2.x + 40, h2.y + h2.height / 2);
    await page.mouse.down();
    await page.mouse.move(h2.x - 3000, h2.y - 3000, { steps: 5 });
    await page.mouse.up();
    const clamped = (await dialog.boundingBox())!;
    expect(clamped.x).toBeGreaterThanOrEqual(-0.5);
    expect(clamped.y).toBeGreaterThanOrEqual(-0.5);

    // 閉じて開き直すと中央へ戻る(位置は覚えない)。
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await region.getByTestId("recipe-board-open").click();
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(300);
    const reopened = (await dialog.boundingBox())!;
    expect(Math.abs(reopened.x - before.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(reopened.y - before.y)).toBeLessThanOrEqual(1);
  });

  test("幅 390 でステップの技名が縦に折れない(その場の編集 ・専用画面)", async ({ page, request }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const c = await createCombo(page, request, 4);
    comboIds = [c.id];
    // ★技名の要素(行の 2 つ目の span＝番号の次)が 1 行(text-sm＝20px)に収まること。
    //   ＋ 行の高さ(技名 1 行 ＋ 操作 1 行 ＋ 余白)が 80px 未満。折れていた旧形は 1 手 98〜278px(調査 §1.2)。
    const ROW_MAX = 80;
    const NAME_MAX = 24;
    const nameHeight = async (row: ReturnType<Page["getByTestId"]>) =>
      row.evaluate((li) => (li.querySelectorAll(":scope > span")[1] as HTMLElement).getBoundingClientRect().height);
    const region = await openInline(page, c.characterId, c.id);
    const rows = region.getByTestId("step-list-row");
    await expect(rows).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const h = (await rows.nth(i).boundingBox())!.height;
      expect(h, `その場の編集 ${i + 1} 手目の高さ`).toBeLessThan(ROW_MAX);
      expect(await nameHeight(rows.nth(i)), `その場の編集 ${i + 1} 手目の技名の高さ`).toBeLessThanOrEqual(NAME_MAX);
    }
    await region.getByTestId("recipe-board-open").click();
    await expect(page.getByTestId("recipe-board-dialog")).toBeVisible();
    await page.waitForTimeout(300); // 開くときの動き(fade ・zoom)が終わるのを待つ
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/after-dialog-390.png` });
    await page.keyboard.press("Escape");

    await page.goto(`/combos/${c.id}/edit`);
    await switchEditorTab(page, "recipe");
    const pageRows = page.getByTestId("step-list-row");
    await expect(pageRows).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const h = (await pageRows.nth(i).boundingBox())!.height;
      expect(h, `専用画面 ${i + 1} 手目の高さ`).toBeLessThan(ROW_MAX);
      expect(await nameHeight(pageRows.nth(i)), `専用画面 ${i + 1} 手目の技名の高さ`).toBeLessThanOrEqual(NAME_MAX);
    }
  });
});
