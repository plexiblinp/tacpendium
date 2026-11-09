import { expect, test, type Locator, type Page } from "@playwright/test";

import { characterIdOf, gotoComboListFor } from "./support/character";
import { minimalDraftSteps } from "./support/draft-combo";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M50-02: 暗い配色のコンボの画面(指示書 §5 の E2E)。
//   コンボ一覧 ・詳細 ・編集 ・マイコンボを colorScheme: "dark" で開き、主な領域(ページの地 ・カード ・
//   表の行 ・入力欄 ・ボタン)の背景が暗く、文字との比が AA(4.5:1)を満たすことを計算後の色で確かめる。
//   ★塗りのボタン(編集 ・保存)は暗い配色で 400 の明るい塗りに暗い文字を載せる形のため、地が白く光って
//   いないことと比だけを見る(expectFilledReadable)。
//
// ★見るのは本サブの群(features/combo ・features/mycombo とそのページ)が描く要素だけである。
//   ページの中の他の群の部品(セットプレイ ・タグ等)は、その群の spec(m50-03〜05)と全画面の見回り(m50-06)が見る(D-1263)。
// ★配色の切り替えのゲートは M50-06 で撤去した(E2E のビルドもリリースと同じ形。印 VITE_THEME_SWITCH は無い)。
// ★既存の spec は Playwright の既定(colorScheme: light)のまま＝明るい配色で走る。

/** 暗い地とみなす相対輝度の上限(slate-700 ＝ secondary の暗い値でおよそ 0.05。白は 1)。 */
const DARK_LUMINANCE_MAX = 0.1;
/**
 * 塗りのボタンの地が「白く光っていない」とみなす相対輝度の上限。
 * ★暗い配色の塗り(info ・destructive 等)は 400 の明るい塗りに暗い文字を載せる形である(M50-01 §2.5)。
 *   ⇒ 塗りのボタンは地を暗いとは限らない。白(1.0)・明るい配色の薄い地(50 段＝0.9 超)でないことと、比だけを見る。
 */
const FILLED_LUMINANCE_MAX = 0.6;
/** 本文の AA(DES-005 §8.1 ・D-1247 D)。 */
const AA_NORMAL_TEXT = 4.5;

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
 * 要素の実効の背景(透明 ・半透明なら祖先の地と重ねる)と文字色、両者の比を計算後の色で求める。
 * ★bg-muted/40 のような半透明の地があるため、祖先をたどって重ねる。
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

test.describe("M50-02 暗い配色のコンボの画面", () => {
  test.use({ colorScheme: "dark" });

  let comboId: number;

  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
    const characterId = await characterIdOf(page.request, "ryu");
    const created = await page.request.post("/api/combos", {
      data: { characterId, isDraft: true, memo: `e2e-m50-02-${Date.now()}`, steps: minimalDraftSteps() },
    });
    expect(created.ok(), `コンボ作成失敗: ${created.status()}`).toBeTruthy();
    ({ id: comboId } = (await created.json()) as { id: number });
  });

  test("コンボ一覧: ページの地 ・絞り込み ・入力欄 ・表の行 ・ボタン", async ({ page }) => {
    await gotoComboListFor(page, "ryu");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    const main = page.locator("main");
    await expectDarkReadable(main, "ページの地");
    await expectDarkReadable(page.getByTestId("combo-list-filter-heading"), "絞り込みの見出し");
    await expectDarkReadable(page.getByTestId("combo-list-filter-panel"), "絞り込みの欄");
    await expectDarkReadable(page.getByTestId("combo-list-filter-panel").locator("select").first(), "入力欄(select)");
    // ★メモ列は既定で出ていないため、表の最初の行そのものを見る(行の地は透明＝カードの地を重ねて見る)。
    await expectDarkReadable(main.locator("table tbody tr").first(), "表の行");
    await expectDarkReadable(page.getByRole("button", { name: "比較/書き出し対象選択" }), "ボタン");
  });

  test("コンボ詳細: ページの地 ・カード ・ボタン ・仮登録の印", async ({ page }) => {
    await page.goto(`/combos/${comboId}`);
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.locator("main"), "ページの地");
    // ★<main> の中には共通ヘッダ(<Header/> も header 要素)が先にある。⇒ 仮登録の印を持つ header(ComboDetailHeader)で絞る。
    const detailHeader = page.locator("main header").filter({ has: page.getByText("仮登録", { exact: true }) });
    await expectDarkReadable(detailHeader, "見出しのカード");
    await expectDarkReadable(page.getByTestId("combo-detail-baseline-version"), "メタ情報のカード");
    await expectFilledReadable(page.getByRole("link", { name: "編集" }), "編集ボタン(塗り)");
    await expectDarkReadable(page.getByRole("button", { name: "コンボを削除" }), "削除ボタン");
    await expectDarkReadable(detailHeader.getByText("仮登録", { exact: true }), "仮登録の印");
  });

  test("コンボ編集: 欄の地 ・入力欄 ・保存ボタン", async ({ page }) => {
    await page.goto(`/combos/${comboId}/edit`);
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.getByTestId("combo-editor-basic-section"), "基本情報の欄");
    await expectDarkReadable(page.getByTestId("combo-editor-memo"), "メモの入力欄");
    await expectDarkReadable(page.getByTestId("combo-editor-tab-nav-prev"), "群の移動ボタン");
    await expectFilledReadable(page.getByRole("button", { name: "保存" }), "保存ボタン(塗り)");
  });

  test("マイコンボ: ページの地 ・並びの欄 ・ステータスのタブ", async ({ page }) => {
    await page.goto("/mycombo");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.locator("main"), "ページの地");
    await expectDarkReadable(page.getByTestId("mycombo-sort-panel"), "並びの欄");
    await expectDarkReadable(page.getByRole("tab").first(), "ステータスのタブ");
  });
});
