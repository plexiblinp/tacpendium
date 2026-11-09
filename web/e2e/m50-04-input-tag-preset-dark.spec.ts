import { expect, test, type APIRequestContext, type Locator, type Page } from "@playwright/test";

import { characterIdOf, characterOf } from "./support/character";
import { minimalDraftSteps } from "./support/draft-combo";
import { gotoNewComboRecipeFor } from "./support/editor-input";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M50-04: 暗い配色の入力面(ゲームパッド ・キーボード)・タグ ・プリセットの画面(指示書 §5 の E2E)。
//   コンボ編集のコントローラの区画 ・タグの選択 ・タグ管理の一覧 ・プリセット管理を colorScheme: "dark" で開き、
//   主な領域の背景が暗く、文字との比が AA(4.5:1)を満たすことを計算後の色で確かめる。
//   判定(地の相対輝度 < 0.1 ・比 ≥ 4.5 ・塗りは < 0.6)は m50-02-combo-dark.spec.ts を写した。
//
// ★見るのは本サブの群(features/gamepad ・keyboard ・preset ・tag とプリセット管理のページ)が描く要素だけである。
//   ページの中の他の群の部品(キャラの選択欄＝components/SearchableSelect 等)は見ない(D-1263)。
// ★タグの色の見本は利用者が選んだ色のまま(DES-005 §8.1 の例外)。⇒ 地が API で作った色であることを見る。
// ★ゲームパッドの状態(recipe-gamepad-owner)は機体が接続されたときだけ描かれる。⇒ ここでは見ない
//   (読取表示 ・告知はキーボードの割当を仕込むと描かれるので、それで見る＝m21-06 と同じ経路)。
// ★既存の spec は Playwright の既定(colorScheme: light)のまま＝明るい配色で走る。

/** 暗い地とみなす相対輝度の上限(slate-700 ＝ secondary の暗い値でおよそ 0.05。白は 1)。 */
const DARK_LUMINANCE_MAX = 0.1;
/** 塗りのボタンの地が「白く光っていない」とみなす相対輝度の上限(m50-02 と同じ)。 */
const FILLED_LUMINANCE_MAX = 0.6;
/** 本文の AA(DES-005 §8.1 ・D-1247 D)。 */
const AA_NORMAL_TEXT = 4.5;

/** タグの色の見本に使う利用者の色(#3B82F6 ＝ rgb(59, 130, 246))。 */
const TAG_COLOR_HEX = "#3B82F6";
const TAG_COLOR_RGB = "rgb(59, 130, 246)";

/** キーボードの割当(m21-06 と同じ形)。仕込むと入力が有効になり、読取表示 ・告知が描かれる。 */
const KEYBOARD_STORAGE_KEY = "keyboard-bindings-v1";
const KEYBOARD_BINDINGS = {
  version: 1,
  moves: {
    light_punch: { code: "KeyU", label: "U" },
    medium_punch: { code: "KeyI", label: "I" },
    heavy_punch: { code: "KeyO", label: "O" },
    light_kick: { code: "KeyJ", label: "J" },
    medium_kick: { code: "KeyK", label: "K" },
    heavy_kick: { code: "KeyL", label: "L" },
    up: { code: "ArrowUp", label: "↑" },
    down: { code: "ArrowDown", label: "↓" },
    left: { code: "ArrowLeft", label: "←" },
    right: { code: "ArrowRight", label: "→" },
  },
  actions: {
    delete: { code: "Backspace", label: "Backspace" },
    save: { code: "KeyP", label: "P" },
    modifier: { code: "KeyM", label: "M" },
    command_mode: { code: "KeyC", label: "C" },
  },
};

interface Measured {
  bg: string;
  bgLuminance: number;
  color: string;
  contrast: number;
}

async function initializeConfig(page: Page) {
  // ★使い捨ての DB は未初期化のため /wizard へ遷移する。PUT /api/config で初期化する(m50-01 と同じ)。
  const res = await page.request.put("/api/config", { data: {} });
  expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
}

/**
 * 要素の実効の背景(透明 ・半透明なら祖先の地と重ねる)と文字色、両者の比を計算後の色で求める(m50-02 と同じ)。
 */
async function measure(locator: Locator): Promise<Measured> {
  return locator.evaluate((el) => {
    type Rgba = [number, number, number, number];
    const parse = (s: string): Rgba => {
      const m = s.match(/rgba?\(([^)]+)\)/);
      if (!m) return [0, 0, 0, 0];
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    };
    const over = (top: Rgba, under: Rgba): Rgba => {
      const a = top[3] + under[3] * (1 - top[3]);
      if (a === 0) return [0, 0, 0, 0];
      const ch = (i: number) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a;
      return [ch(0), ch(1), ch(2), a];
    };
    const layers: Rgba[] = [];
    for (let n: Element | null = el; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] >= 1) break;
    }
    let bg: Rgba = [255, 255, 255, 1]; // ★何も無ければブラウザの既定の白(暗い配色では赤になる＝見落とさない)
    for (const l of layers.reverse()) bg = over(l, bg);
    const fg = over(parse(getComputedStyle(el).color), bg);
    const lum = ([r, g, b]: Rgba) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const lb = lum(bg);
    const lf = lum(fg);
    const contrast = (Math.max(lb, lf) + 0.05) / (Math.min(lb, lf) + 0.05);
    const fmt = (c: Rgba) => `rgb(${c.slice(0, 3).map(Math.round).join(", ")})`;
    return { bg: fmt(bg), bgLuminance: lb, color: fmt(fg), contrast };
  });
}

/** 背景が暗く、文字との比が AA を満たすこと。 */
async function expectDarkReadable(locator: Locator, label: string) {
  await expect(locator, `${label} が見えている`).toBeVisible();
  const m = await measure(locator);
  expect(m.bgLuminance, `${label} の地が暗い(${m.bg})`).toBeLessThan(DARK_LUMINANCE_MAX);
  expect(m.contrast, `${label} の文字 ${m.color} ／ 地 ${m.bg}`).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
}

/** 塗りのボタン: 地が白く光っておらず、文字との比が AA を満たすこと。 */
async function expectFilledReadable(locator: Locator, label: string) {
  await expect(locator, `${label} が見えている`).toBeVisible();
  const m = await measure(locator);
  expect(m.bgLuminance, `${label} の地が白く光っていない(${m.bg})`).toBeLessThan(FILLED_LUMINANCE_MAX);
  expect(m.contrast, `${label} の文字 ${m.color} ／ 地 ${m.bg}`).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
}

/** 要素そのものの地の色(計算後。重ねない)。タグの色の見本が利用者の色のままかを見る。 */
async function ownBackground(locator: Locator): Promise<string> {
  return locator.evaluate((el) => getComputedStyle(el).backgroundColor);
}

async function createTag(request: APIRequestContext, name: string, category?: string): Promise<number> {
  const res = await request.post("/api/tags", { data: { name, color: TAG_COLOR_HEX, ...(category ? { category } : {}) } });
  expect(res.ok(), `タグ作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  return ((await res.json()) as { id: number }).id;
}

test.describe("M50-04 暗い配色の入力面 ・タグ ・プリセット", () => {
  test.use({ colorScheme: "dark" });

  const STAMP = `e2e-m50-04-${Date.now()}`;
  const tagIds: number[] = [];
  const comboIds: number[] = [];
  const presetIds: number[] = [];

  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
  });

  test.afterAll(async ({ request }) => {
    // ★使い捨て DB は spec をまたいで共有される。⇒ 作ったものを消す。
    for (const id of comboIds) await request.delete(`/api/combos/${id}?permanent=true`).catch(() => undefined);
    for (const id of tagIds) await request.delete(`/api/tags/${id}?force=true`).catch(() => undefined);
    for (const id of presetIds) await request.delete(`/api/presets/${id}`).catch(() => undefined);
  });

  test("コンボ編集のコントローラの区画(割当あり): キーボードの状態 ・告知 ・読取表示", async ({ page }) => {
    await page.addInitScript(
      ([key, value]) => {
        window.localStorage.setItem(key as string, value as string);
      },
      [KEYBOARD_STORAGE_KEY, JSON.stringify(KEYBOARD_BINDINGS)] as const,
    );
    await gotoNewComboRecipeFor(page, "ryu");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.getByTestId("recipe-keyboard-status").first(), "キーボードの状態");
    await expectDarkReadable(page.getByTestId("recipe-keyboard-configure").first(), "キーボードの登録ボタン");
    await expectDarkReadable(page.getByTestId("recipe-gamepad-notice").first(), "物理入力の告知");
    const readout = page.getByTestId("recipe-gamepad-readout").first();
    await expectDarkReadable(readout, "読取表示の区画");
    await expectDarkReadable(readout.getByText("押している入力", { exact: true }).first(), "読取表示の見出し");
  });

  test("キーボードの登録ダイアログ(未登録): 進捗 ・保存 ・中止 ・全消去", async ({ page }) => {
    await gotoNewComboRecipeFor(page, "ryu");
    await page.getByTestId("recipe-keyboard-configure").first().click();
    const dialog = page.getByRole("dialog");
    await expectDarkReadable(dialog, "登録ダイアログ");
    await expectDarkReadable(dialog.getByTestId("recipe-keyboard-progress"), "進捗");
    await expectFilledReadable(dialog.getByTestId("recipe-keyboard-save"), "保存ボタン(塗り)");
    await expectDarkReadable(dialog.getByTestId("recipe-keyboard-abort"), "中止ボタン");
    await expectDarkReadable(dialog.getByTestId("recipe-keyboard-reset"), "全消去ボタン");
  });

  test("タグの選択(コンボ編集): 欄 ・選んだタグの見本(利用者の色)・外すボタン ・候補の一覧", async ({ page }) => {
    const name = `${STAMP}-選択`;
    const tagId = await createTag(page.request, name);
    tagIds.push(tagId);
    const characterId = await characterIdOf(page.request, "ryu");
    const res = await page.request.post("/api/combos", {
      data: { characterId, isDraft: true, steps: minimalDraftSteps(), memo: `${STAMP}-fixture`, tagIds: [tagId] },
    });
    expect(res.ok(), `コンボ作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
    const comboId = ((await res.json()) as { id: number }).id;
    comboIds.push(comboId);

    await page.goto(`/combos/${comboId}/edit`);
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    // ★名前を持つボタンは 2 つ＝欄(トリガ。中に見本)と、その下の「外す」ボタン。DOM の順で欄が先。
    const withName = page.getByRole("button").filter({ has: page.getByText(name, { exact: true }) });
    await expect(withName).toHaveCount(2);
    const trigger = withName.nth(0);
    await expectDarkReadable(trigger, "タグの欄");
    const swatch = trigger.getByText(name, { exact: true });
    expect(await ownBackground(swatch), "選んだタグの見本の地は利用者の色のまま").toBe(TAG_COLOR_RGB);
    await expectDarkReadable(withName.nth(1), "タグを外すボタン");

    await trigger.click();
    const listbox = page.getByRole("listbox");
    await expectDarkReadable(listbox, "候補の一覧");
    await expectDarkReadable(listbox.getByRole("option").filter({ hasText: name }), "候補の行(選択中)");
  });

  test("タグ管理の一覧: 名前 ・カテゴリ ・カラーコード ・使用数 ・見本(利用者の色)", async ({ page }) => {
    const name = `${STAMP}-一覧`;
    const category = `${STAMP}-cat`;
    tagIds.push(await createTag(page.request, name, category));

    await page.goto("/tags/manage");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.locator("main"), "ページの地");
    const row = page.getByRole("row").filter({ hasText: name });
    const cells = row.getByRole("cell");
    await expectDarkReadable(cells.nth(0), "名前");
    await expectDarkReadable(cells.nth(1), "カテゴリ");
    await expectDarkReadable(row.getByText(TAG_COLOR_HEX, { exact: true }), "カラーコード");
    await expectDarkReadable(cells.nth(3), "使用数");
    const swatch = row.locator("span.rounded-full").first();
    expect(await ownBackground(swatch), "一覧の見本の地は利用者の色のまま").toBe(TAG_COLOR_RGB);
    await expectFilledReadable(page.getByRole("button", { name: "+ 新規作成" }), "新規作成ボタン(塗り)");
  });

  test("プリセット管理: 一覧の行 ・複製(塗り)・編集 ・削除 ・編集画面の入力欄", async ({ page }) => {
    const created = await page.request.post("/api/presets", { data: { basePresetCode: "srk", name: `${STAMP}-p` } });
    expect(created.status(), `プリセット作成失敗: ${await created.text()}`).toBe(201);
    const presetId = ((await created.json()) as { id: number }).id;
    presetIds.push(presetId);
    const list = (await (await page.request.get("/api/presets")).json()) as Array<{ id: number; code: string }>;
    const srk = list.find((p) => p.code === "srk");
    expect(srk, "組み込みの srk が在る").toBeTruthy();

    await page.goto("/presets");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.locator("main"), "ページの地");
    await expectDarkReadable(page.getByTestId(`preset-row-${srk!.id}`), "組み込みの行");
    await expectFilledReadable(page.getByTestId(`preset-copy-${srk!.id}`), "複製ボタン(塗り)");
    await expectDarkReadable(page.getByTestId(`preset-row-${presetId}`), "カスタムの行");
    await expectDarkReadable(page.getByTestId(`preset-edit-${presetId}`), "編集ボタン");
    await expectDarkReadable(page.getByTestId(`preset-delete-${presetId}`), "削除ボタン");

    await page.goto(`/presets/${presetId}/edit`);
    const ryu = await characterOf(page.request, "ryu");
    await page.getByLabel("編集するキャラクター").click();
    await page.getByRole("option", { name: ryu.nameJa, exact: true }).click();
    await expectDarkReadable(page.locator("main"), "編集画面の地");
    await expectDarkReadable(page.getByTestId("preset-name-input"), "名前の入力欄");
    await expectDarkReadable(page.getByTestId("preset-base-code"), "元のプリセット");
    const alias = page.locator('[data-testid^="alias-input-"]').first();
    await expectDarkReadable(alias, "呼び名の入力欄");
    // 変更中の地(bg-info-subtle)。保存はしない(作ったプリセットは afterAll で消す)。
    await alias.fill(`${STAMP}-alias`);
    await expect(page.getByTestId("preset-dirty-count")).toBeVisible();
    await expectDarkReadable(alias, "呼び名の入力欄(変更中)");
  });

  test("組み込みプリセットの編集画面: 読み取り専用の告知", async ({ page }) => {
    const list = (await (await page.request.get("/api/presets")).json()) as Array<{ id: number; code: string }>;
    const official = list.find((p) => p.code === "official_ja_move");
    expect(official, "組み込みの official_ja_move が在る").toBeTruthy();
    await page.goto(`/presets/${official!.id}/edit`);
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.getByTestId("preset-readonly-notice"), "読み取り専用の告知");
  });
});
