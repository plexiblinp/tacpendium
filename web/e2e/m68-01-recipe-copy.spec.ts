import { test, expect, type Page } from "@playwright/test";

import { characterIdOf } from "./support/character";
import { deleteCombos } from "./support/recipe-view";
import { createSetup, initConfig } from "./support/setup-link";

// M68-01: レシピをクリップボードへ文字でコピーする(一覧 ・マイコンボ ・カード ・詳細 ・セットプレイ 2 面)。
//
// ★クリップボードは本物を読む——権限は本 spec の中だけで与える(playwright.config は変えない)。
// ★期待値は実データ(API の文字列)から採る。表記の変換は画面ではなくサーバが行うため、
//   コピーされる文字が「画面に出ているのと同じ文字列」であることを API の値と突き合わせて確かめる。
// ★幅は測らない(表の幅は m24-03 ・m44-02 ・m56-03 ・m56-05 が見る)。

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const createdIDs: number[] = [];
let ryuId = 0;
let comboId = 0;
let setupId = 0;
let memo = "";
let setupRecipe = "";
let listRecipe = "";

/** 開発者の手動確認(§7.1-4)の撮影。★M68_01_SHOTS=1 のときだけ撮る(既定の実行では撮らない)。 */
async function shot(page: Page, name: string): Promise<void> {
  if (!process.env.M68_01_SHOTS) return;
  await page.screenshot({ path: `../docs/progress/M68-01-shots/${name}.png`, fullPage: false });
}

async function readClipboard(page: Page): Promise<string> {
  return page.evaluate(() => navigator.clipboard.readText());
}

/** 押した後に、クリップボードが期待の文字になるまで待つ(書き込みは非同期)。 */
async function expectClipboard(page: Page, expected: string): Promise<void> {
  await expect.poll(() => readClipboard(page)).toBe(expected);
}

/** 先に別の文字を入れておく(前のテストの値が残っていて偶然一致する空振りを防ぐ)。 */
async function primeClipboard(page: Page): Promise<void> {
  await page.evaluate(() => navigator.clipboard.writeText("__primed__"));
}

test.beforeAll(async ({ request }) => {
  ryuId = await characterIdOf(request, "ryu");
  const moves = (await (await request.get(`/api/moves?character_id=${ryuId}`)).json()).items as Array<{
    id: number;
    code: string;
  }>;
  const byCode = (code: string) => {
    const m = moves.find((x) => x.code === code);
    if (!m) throw new Error(`seed にリュウの ${code} が無い(前提崩れ)`);
    return m.id;
  };
  memo = `e2e-m68-01 備考 ${Date.now()}`;
  // ★仮登録で作る(同じレシピ ・状況の本登録が他の spec に在っても VAL-C02 で弾かれない)。
  const res = await request.post("/api/combos", {
    data: {
      characterId: ryuId,
      isDraft: true,
      position: "mid_screen",
      opponentStance: "standing",
      hitType: "normal",
      damage: 2100,
      knockdownAdvantage: 32,
      memo,
      steps: [
        byCode("crouching_medium_punch"),
        byCode("standing_heavy_punch"),
        byCode("standing_medium_kick"),
      ].map((moveId, i) => ({ stepOrder: i + 1, moveId })),
    },
  });
  expect(res.ok(), `コンボの作成に失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  comboId = (await res.json()).id as number;
  createdIDs.push(comboId);
});

test.beforeEach(async ({ page }) => {
  await initConfig(page);
  if (setupId === 0) {
    setupId = await createSetup(page, comboId, ryuId, `e2e-m68-01-setup-${Date.now()}`);
  }
  const combo = await (await page.request.get(`/api/combos/${comboId}`)).json();
  listRecipe = combo.defaultRecipe as string;
  setupRecipe = (combo.setups as Array<{ id: number; defaultRecipe: string }>).find(
    (s) => s.id === setupId,
  )!.defaultRecipe;
  expect(listRecipe, "一覧のレシピが空(前提崩れ)").not.toBe("");
  expect(setupRecipe, "セットプレイのレシピが空(前提崩れ)").not.toBe("");
});

test.afterAll(async ({ request }) => {
  if (setupId) {
    await request.delete(`/api/setups/${setupId}`).catch(() => undefined);
    await request.delete(`/api/setups/${setupId}/permanent`).catch(() => undefined);
  }
  await deleteCombos(request, createdIDs);
});

const row = (page: Page) =>
  page.locator("tr", { has: page.locator(`a[href="/combos/${comboId}"]`) });

test("(1) 一覧の行(幅 1280): 文字の部分を押すと既定(レシピ 1 行)ですぐコピーし、URL は変わらない", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/combos?character_id=${ryuId}`);
  await expect(row(page)).toHaveCount(1);
  await primeClipboard(page);
  const url = page.url();

  await row(page).getByTestId("recipe-copy-button").click();
  await expectClipboard(page, listRecipe);
  expect(page.url()).toBe(url);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByText("レシピをコピーしました")).toBeVisible();
  await shot(page, "a-list-row-copied-w1280");
});

test("(2) ▾ でチェックを足すと、キャラ ・状況 → レシピ → 数値 → 備考の行が付く(続けて文字の部分を押しても同じ中身)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/combos?character_id=${ryuId}`);
  await expect(row(page)).toHaveCount(1);
  await primeClipboard(page);

  await row(page).getByTestId("recipe-copy-menu").click();
  for (const name of ["キャラ・状況", "数値(ダメージ・ゲージ等)", "備考"]) {
    await page.getByRole("menuitemcheckbox", { name }).click();
  }
  await shot(page, "b-list-menu-checked-w1280");
  await page.getByRole("menuitem", { name: "この中身でコピー" }).click();
  const expected = [
    "リュウ ／ 画面中央 ／ 立ち ／ 通常",
    listRecipe,
    "ダメージ 2100 ／ 有利フレーム +32F",
    memo,
  ].join("\n");
  await expectClipboard(page, expected);

  // ★選択はアプリを開いている間は残る ⇒ 文字の部分の 1 回の操作でも同じ中身。
  await primeClipboard(page);
  await row(page).getByTestId("recipe-copy-button").click();
  await expectClipboard(page, expected);
});

test("(3) カード(幅 390)にも口があり、レシピをコピーできる", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/combos?character_id=${ryuId}`);
  const card = page.getByTestId("combo-card").filter({
    has: page.locator(`a[href="/combos/${comboId}"]`),
  });
  await expect(card).toHaveCount(1);
  await primeClipboard(page);
  const url = page.url();
  await card.getByTestId("recipe-copy-button").click();
  await expectClipboard(page, listRecipe);
  expect(page.url()).toBe(url);
  await shot(page, "e-card-copied-w390");
});

test("(4) 一覧のセットプレイのツリー: 項目の横の口でコピーでき、項目の遷移は起きない", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/combos?character_id=${ryuId}`);
  await row(page).getByTestId("combo-setup-tree-toggle").click();
  const copy = page.getByTestId("setup-recipe-copy-button");
  await expect(copy).toHaveCount(1);
  await primeClipboard(page);
  const url = page.url();
  await copy.click();
  await expectClipboard(page, setupRecipe);
  expect(page.url(), "コピーの口を押してセットプレイへ移った").toBe(url);
  await shot(page, "c-list-setplay-tree-w1280");
});

test("(5) コンボ詳細: 選んでいるプリセットの表記でコピーし、プリセットを替えるとコピーも替わる", async ({
  page,
}) => {
  const presets = (await (await page.request.get("/api/presets")).json()) as Array<{
    id: number;
    code: string;
  }>;
  const textOf = async (presetId: number) =>
    (
      (await (
        await page.request.get(`/api/combos/${comboId}/recipe?preset_id=${presetId}`)
      ).json()) as { text: string }
    ).text;
  const texts = await Promise.all(presets.map((p) => textOf(p.id)));
  // 初期選択は official_ja_move(無ければ先頭)＝useDetailRecipePreset。
  const initialIdx = Math.max(
    0,
    presets.findIndex((p) => p.code === "official_ja_move"),
  );
  const otherIdx = texts.findIndex((t) => t !== texts[initialIdx]);
  expect(otherIdx, "表記の違うプリセットが無い(前提崩れ)").toBeGreaterThanOrEqual(0);

  await page.goto(`/combos/${comboId}`);
  const actions = page.getByTestId("combo-detail-actions");
  await expect(actions.getByTestId("recipe-copy-button")).toBeEnabled();
  await primeClipboard(page);
  await actions.getByTestId("recipe-copy-button").click();
  await expectClipboard(page, texts[initialIdx]);

  await page.locator("label", { hasText: "プリセット" }).getByRole("combobox").click();
  await page.getByRole("option").nth(otherIdx).click();
  // ★新しいプリセットの文字列の取得を待つため、押して読むを繰り返す(取得中は口が押せず、取得後の押下は
  //   新しい文字列を書く)。★固定の待ちは置かない——書き込みが読みに遅れても、次の周で読める。
  await primeClipboard(page);
  await expect
    .poll(async () => {
      await actions.getByTestId("recipe-copy-button").click();
      return readClipboard(page);
    })
    .toBe(texts[otherIdx]);
  await shot(page, "d-detail-preset-switched");
});

test("(6) コンボ詳細のセットプレイ: カードの口でコピーでき、編集へ移らない", async ({ page }) => {
  await page.goto(`/combos/${comboId}`);
  const copy = page.getByTestId("setup-recipe-copy-button");
  await expect(copy).toHaveCount(1);
  await primeClipboard(page);
  const url = page.url();
  await copy.click();
  await expectClipboard(page, setupRecipe);
  expect(page.url()).toBe(url);
  await copy.scrollIntoViewIfNeeded();
  await shot(page, "c-detail-setplay-card");
});

// ★安全でない文脈(LAN の http://)を真似る: writeText を失敗させ、execCommand('copy') へ落とす(copyPlainText)。
//   ★▾ のメニューの項目から押す経路も見る(メニューはフォーカスを閉じ込めるため、選択が奪われる恐れがある＝レビュー 中-2)。
test("(7) writeText が使えない文脈でも、文字の部分 ・メニューの項目のどちらからでもコピーできる", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true,
      value: () => Promise.reject(new Error("insecure context (simulated)")),
    });
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/combos?character_id=${ryuId}`);
  await expect(row(page)).toHaveCount(1);

  await row(page).getByTestId("recipe-copy-button").click();
  await expectClipboard(page, listRecipe);

  await row(page).getByTestId("recipe-copy-menu").click();
  await page.getByRole("menuitemcheckbox", { name: "備考" }).click();
  await page.getByRole("menuitem", { name: "この中身でコピー" }).click();
  await expectClipboard(page, `${listRecipe}\n${memo}`);
  await expect(page.getByText("クリップボードへ書き込めませんでした", { exact: false })).toHaveCount(0);
});
