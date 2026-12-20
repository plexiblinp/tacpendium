import { test, expect, type Page } from "@playwright/test";

import { characterIdOf } from "./support/character";
import { postCombo } from "./support/combo-api";
import { minimalDraftSteps } from "./support/draft-combo";

// M65-01 §4.1(VAL-C27): コンボの編集画面の数値欄に「-」だけを残すと、保存の要求を送らずに止まる。
//
// ★jsdom の Vitest(ComboEditor.m65-01-unreadable.test.tsx)は validity.badInput を差し替えて再現している。
//   本 spec は実物の Chromium で「-」を打ち、ブラウザ自身が value="" ・badInput を作ることを確かめる
//   (指示書 §7.1-4 の (a)〜(d) を E2E でも押さえる。撮影は環境変数で明示したときだけ＝E-967)。
// ★自分で作った仮登録コンボ 1 本だけを開いて直す(ほかの spec の行に触れない)。後片付けで完全削除する。
// ★★(c) で本登録へ上げるため、同じキャラ ・レシピ ・状況の本登録が既に在ると重複(VAL-C02)で止まる。
//   ⇒ ほかの spec が本登録を作らないキャラ(dee_jay＝m64-01 がゴミ箱の仮登録だけに使う)を使い、
//   幅ごとに始動位置を変えて 2 本が互いに重ならないようにする。
const CHARACTER_CODE = "dee_jay";
const POSITION_BY_WIDTH: Record<number, string> = { 1280: "mid_screen", 390: "corner_self" };

const STAMP = `m6501-${Date.now()}`;
const created: number[] = [];

async function shot(page: Page, name: string) {
  if (!process.env.M65_01_SHOTS) return;
  await page.screenshot({ path: `../docs/progress/M65-01-shots/${name}.png`, fullPage: false });
}

test.afterAll(async ({ request }) => {
  for (const id of created) {
    await request.delete(`/api/combos/${id}`);
    await request.delete(`/api/combos/${id}/permanent`);
  }
});

for (const width of [1280, 390]) {
  test(`幅 ${width}: 「-」だけの欄は仮登録 ・本登録とも止まり、消すと保存できる`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const characterId = await characterIdOf(page.request, CHARACTER_CODE);
    const id = await postCombo(page.request, {
      characterId,
      isDraft: true,
      position: POSITION_BY_WIDTH[width],
      damage: 1000,
      knockdownAdvantage: 20,
      driveDamage: 1,
      memo: `${STAMP}-w${width}`,
      steps: minimalDraftSteps(),
    });
    created.push(id);

    // 保存の要求(PATCH ・PUT)を数える。
    const writes: string[] = [];
    page.on("request", (req) => {
      if (req.url().endsWith(`/api/combos/${id}`) && ["PATCH", "PUT"].includes(req.method())) {
        writes.push(req.method());
      }
    });

    await page.goto(`/combos/${id}/edit`);
    await expect(page).toHaveURL(/\/combos\/\d+\/edit$/);
    const save = page.getByRole("button", { name: "保存" });
    const kd = page.getByTestId("combo-editor-knockdown-advantage");
    const dd = page.getByTestId("combo-editor-drive-damage");

    // (a) 仮登録: ダウン時の有利に「-」だけ → 欄に理由 → 保存しても要求が飛ばない。
    await kd.fill("");
    await kd.pressSequentially("-");
    expect(await kd.evaluate((el) => (el as HTMLInputElement).validity.badInput)).toBe(true);
    const kdError = page.getByTestId("combo-editor-field-error-knockdownAdvantage");
    await expect(kdError).toHaveText("数値ではありません");
    await expect(kd).toHaveAttribute("aria-invalid", "true");
    await save.click();
    await expect(page.getByText("VAL-C27")).toBeVisible();
    await expect(page).toHaveURL(/\/combos\/\d+\/edit$/);
    await kd.scrollIntoViewIfNeeded();
    await shot(page, `a-draft-knockdown-blocked-w${width}`);
    expect(writes).toEqual([]);

    // (b) 本登録: ダウン時の有利を数へ戻し、ドライブダメージに「-」だけ → 止まる。
    await kd.fill("20");
    await expect(kdError).toHaveCount(0);
    await page.getByTestId("combo-editor-draft-checkbox").click();
    await dd.fill("");
    await dd.pressSequentially("-");
    const ddError = page.getByTestId("combo-editor-field-error-driveDamage");
    await expect(ddError).toHaveText("数値ではありません");
    await save.click();
    await expect(page.getByText("VAL-C27")).toBeVisible();
    await expect(page).toHaveURL(/\/combos\/\d+\/edit$/);
    await dd.scrollIntoViewIfNeeded();
    await shot(page, `b-published-drive-damage-blocked-w${width}`);
    expect(writes).toEqual([]);

    // (c) 「-」を消して空にすると、今のとおり(空＝null で)保存できる。
    await dd.press("Backspace");
    await expect(ddError).toHaveCount(0);
    await save.click();
    await expect(page).toHaveURL(/\/combos\/\d+$/);
    expect(writes.length).toBeGreaterThan(0);
    // ★保存で行が替わることがある(識別キーの変更＝PUT)。最新の id は詳細画面の URL から取る。
    const latestId = Number(new URL(page.url()).pathname.split("/").pop());
    if (latestId !== id) created.push(latestId);
    const latest = await (await page.request.get(`/api/combos/${latestId}`)).json();
    expect(latest.driveDamage).toBeUndefined();
    expect(latest.knockdownAdvantage).toBe(20);
    expect(latest.isDraft).toBe(false);
  });
}
