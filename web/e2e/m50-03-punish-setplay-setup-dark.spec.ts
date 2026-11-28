import { expect, test, type Locator, type Page } from "@playwright/test";

import { characterIdOf } from "./support/character";
import { minimalDraftSteps } from "./support/draft-combo";
import { openSetplaySuggestion } from "./support/setplay-fold";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M50-03: 暗い配色の確定反撃 ・セットプレイ ・起き攻めの画面(指示書 §5 の E2E)。
//   確定反撃サーチ(ラベル ・ボタン ・パニッシュカウンター版を作るボタン)・コンボ詳細の「セットプレイ自動提案」・
//   セットプレイの編集を colorScheme: "dark" で開き、主な領域の背景が暗く、文字との比が AA(4.5:1)を
//   満たすことを計算後の色で確かめる。判定は m50-02-combo-dark.spec.ts を写した。
//   あわせて明るい配色で、入力方式のピルの選択中の地が slate-700 相当(新しい色 surface-strong)であることを 1 本。
//
// ★見るのは本サブの群(features/punish ・setplay ・setup とそのページ)が描く要素だけである。
//   相手キャラの選択欄(components/SearchableSelect)は群の外のため見ない。
// ★配色の切り替えのゲートは M50-06 で撤去した(E2E のビルドもリリースと同じ形。印 VITE_THEME_SWITCH は無い)。

/** 暗い地とみなす相対輝度の上限(m50-02 と同じ)。 */
const DARK_LUMINANCE_MAX = 0.1;
/** 塗りのボタンの地が「白く光っていない」とみなす相対輝度の上限(m50-02 と同じ)。 */
const FILLED_LUMINANCE_MAX = 0.6;
/** 本文の AA(DES-005 §8.1 ・D-1247 D)。 */
const AA_NORMAL_TEXT = 4.5;
/** 明るい配色の surface-strong ＝ slate-700(#334155)。 */
const SLATE_700: [number, number, number] = [51, 65, 85];

interface Measured {
  bg: string;
  bgRgb: [number, number, number];
  bgLuminance: number;
  color: string;
  contrast: number;
}

type Req = import("@playwright/test").APIRequestContext;

async function initializeConfig(page: Page) {
  // ★使い捨ての DB は未初期化のため /wizard へ遷移する。PUT /api/config で初期化する(m50-01 と同じ)。
  const res = await page.request.put("/api/config", { data: {} });
  expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
}

/** 要素の実効の背景(半透明なら祖先の地と重ねる)と文字色、両者の比を計算後の色で求める(m50-02 と同じ)。 */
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
    const rgb = bg.slice(0, 3).map(Math.round) as [number, number, number];
    return { bg: fmt(bg), bgRgb: rgb, bgLuminance: lb, color: fmt(fg), contrast };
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

async function createCombo(request: Req, data: Record<string, unknown>): Promise<number> {
  const res = await request.post("/api/combos", { data: { isDraft: true, ...data } });
  expect(res.ok(), `コンボ作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  return ((await res.json()) as { id: number }).id;
}

test.describe("M50-03 暗い配色の確定反撃 ・セットプレイ ・起き攻めの画面", () => {
  test.use({ colorScheme: "dark" });

  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
  });

  test("確定反撃サーチ: ページの地 ・ラベル ・見出し ・候補の行 ・採否のボタン ・パニッシュカウンター版を作るボタン", async ({
    page,
  }) => {
    const ryu = await characterIdOf(page.request, "ryu");
    const ken = await characterIdOf(page.request, "ken");
    const scanRes = await page.request.get(
      `/api/punish-finder?self_character_id=${ryu}&opponent_character_id=${ken}&guard_type=block`,
    );
    expect(scanRes.ok(), await scanRes.text()).toBeTruthy();
    const tree = (await scanRes.json()) as {
      nodes: Array<{ code: string; nameJa?: string; starters: Array<{ moveId: number; code: string; nameJa?: string }> }>;
    };
    const candidate = tree.nodes.find((n) => n.starters.length > 0);
    expect(candidate, "ガードのタブの走査に始動技候補が無い").toBeTruthy();
    const starter = candidate!.starters[0];
    // ★始動技の下に通常版のコンボを 1 本置く(パニッシュカウンター版を作るボタンを出すため。m43-10 と同じ形)。
    //   ★採用 ・不採用は押さない(使い捨て DB は spec をまたいで共有される)。
    const comboId = await createCombo(page.request, {
      characterId: ryu,
      hitType: "normal",
      damage: 1000,
      memo: `e2e-m50-03-${Date.now()}`,
      starterMoveId: starter.moveId,
      steps: [{ stepOrder: 1, moveId: starter.moveId }],
    });

    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=block&moves=all`);
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    const main = page.locator("main");
    await expectDarkReadable(main, "ページの地");
    // ★ラベル(読みにくいとの報告があった所＝M50-overview §5.5-5)。選択欄そのもの(SearchableSelect)は群の外。
    await expectDarkReadable(main.getByText("自キャラ", { exact: true }), "自キャラのラベル");
    await expectDarkReadable(main.getByText("相手キャラ", { exact: true }), "相手キャラのラベル");
    await expectDarkReadable(main.getByRole("heading", { name: "反撃候補" }), "反撃候補の見出し");

    const topList = main.getByRole("heading", { name: "反撃候補" }).locator("xpath=following-sibling::ul[1]");
    const opponentRow = topList
      .locator(":scope > li")
      .filter({ hasText: candidate!.nameJa || candidate!.code })
      .first();
    await expect(opponentRow).toBeVisible({ timeout: 15_000 });
    await opponentRow.getByLabel("expand").first().click();
    const starterRow = opponentRow
      .locator(":scope > ul > li")
      .filter({ hasText: starter.nameJa || starter.code })
      .first();
    await expectDarkReadable(starterRow, "始動技の行");
    await expectDarkReadable(starterRow.getByRole("button", { name: "採用", exact: true }), "採用のボタン(押していない)");
    await expectDarkReadable(
      starterRow.getByRole("button", { name: "不採用として記録", exact: true }),
      "不採用のボタン(押していない)",
    );
    await starterRow.getByLabel("expand").click();
    const comboRow = starterRow
      .locator("li")
      .filter({ hasText: new RegExp(`コンボ #${comboId}(?!\\d)`) })
      .last();
    await expectDarkReadable(
      comboRow.getByRole("button", { name: "パニッシュカウンター版を作る" }),
      "パニッシュカウンター版を作るボタン",
    );
  });

  test("コンボ詳細のセットプレイ自動提案: 区画 ・方式の選択 ・提案を出すボタン ・候補の行 ・採択のボタン", async ({
    page,
  }) => {
    const ryu = await characterIdOf(page.request, "ryu");
    // ★KA を持つコンボ(m19-01 と同じ。ryu の seed で提案が 1 件以上出る)。
    const comboId = await createCombo(page.request, {
      characterId: ryu,
      knockdownAdvantage: 40,
      memo: `e2e-m50-03-setplay-${Date.now()}`,
      steps: minimalDraftSteps(),
    });
    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    const section = page.getByTestId("setplay-section");
    await expectDarkReadable(section, "セットプレイ自動提案の区画");
    await expectFilledReadable(page.getByTestId("setplay-mode-meaty"), "方式(選ばれた＝塗り)");
    await expectDarkReadable(page.getByTestId("setplay-mode-gap"), "方式(選ばれていない)");
    await expectFilledReadable(page.getByTestId("setplay-generate"), "提案を出すボタン(塗り)");
    await page.getByTestId("setplay-generate").click();
    await expectDarkReadable(page.getByTestId("setplay-row").first(), "候補の行");
    await expectFilledReadable(page.getByTestId("setplay-adopt").first(), "採択のボタン(塗り)");
  });

  test("セットプレイの編集(新規): 見出し ・名前の入力欄 ・確認できた条件 ・保存ボタン", async ({ page }) => {
    const ryu = await characterIdOf(page.request, "ryu");
    const comboId = await createCombo(page.request, {
      characterId: ryu,
      memo: `e2e-m50-03-setup-${Date.now()}`,
      steps: minimalDraftSteps(),
    });
    await page.goto(`/combos/${comboId}/setups/new`);
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.locator("main"), "ページの地");
    await expectDarkReadable(page.getByTestId("setup-editor-title"), "見出し");
    await expectDarkReadable(page.getByPlaceholder("セットプレイ名"), "名前の入力欄");
    await expectDarkReadable(page.getByTestId("setup-editor-confirmed"), "確認できた条件の欄");
    await expectFilledReadable(page.getByRole("button", { name: "保存" }), "保存ボタン(塗り)");
  });
});

test.describe("M50-03 明るい配色の入力方式のピル", () => {
  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
  });

  test("選択中のピルの地は slate-700 相当(surface-strong。旧 bg-slate-700 の見え方)", async ({ page }) => {
    const ryu = await characterIdOf(page.request, "ryu");
    const comboId = await createCombo(page.request, {
      characterId: ryu,
      memo: `e2e-m50-03-pill-${Date.now()}`,
      steps: minimalDraftSteps(),
    });
    await page.goto(`/combos/${comboId}/edit`);
    await expect(page.locator("html")).not.toHaveClass(/(^|\s)dark(\s|$)/);
    // ★入力方式のピル＝丸ピル(rounded-full)の選択中(aria-checked=true)。値のボタン(角丸長方形)は info の青。
    const pill = page.getByTestId("combo-editor-basic-section").locator('button.rounded-full[aria-checked="true"]').first();
    await expect(pill).toBeVisible();
    const m = await measure(pill);
    for (const [i, v] of SLATE_700.entries()) {
      expect(Math.abs(m.bgRgb[i] - v), `ピルの地 ${m.bg} が slate-700 相当`).toBeLessThanOrEqual(2);
    }
    expect(m.contrast, `ピルの文字 ${m.color} ／ 地 ${m.bg}`).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });
});
