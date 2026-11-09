import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoComboListFor, gotoNewComboFor } from "./support/character";
import { buildComboCsv, previewComboCsv } from "./support/combo-io";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M50-05: 暗い配色の残りの群の画面と共通の部品(指示書 §5 の E2E)。
//   ユーザー選択 ・設定(各節のカード)・初回ウィザード ・他から引っ越し ・取込 ・コンボ一覧のキャラ選択の
//   プルダウン(選んだ値)・インフォメーションボタンのポップオーバーを colorScheme: "dark" で開き、
//   主な領域の背景が暗く、文字との比が AA(4.5:1)を満たすことを計算後の色で確かめる。
//   判定は m50-02-combo-dark.spec.ts を写した(地の相対輝度 < 0.1 ・比 ≥ 4.5 ・塗りのボタンは地 < 0.6)。
//
// ★見る要素は中身(testid ・見出しの完全一致の文字)で絞る。<main> の中には共通ヘッダも在るため、
//   見出しを持つ section ・div で絞る(m50-02 の前例)。
// ★既存の spec は Playwright の既定(colorScheme: light)のまま＝明るい配色で走る。

/** 暗い地とみなす相対輝度の上限(白は 1)。 */
const DARK_LUMINANCE_MAX = 0.1;
/** 塗りのボタンの地が「白く光っていない」とみなす相対輝度の上限(m50-02 と同じ)。 */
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

/**
 * 利用者が 2 人居るサーバを、このブラウザコンテキストにだけ再現する(m22-02 と同じ形)。
 * ★サーバの users 表は書き換えない——他 spec と共有する資源であるため。
 */
async function simulateTwoUsers(page: Page) {
  await page.route(/^https?:\/\/[^/]+\/api\/users$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        { id: 1, name: "default" },
        { id: 2, name: "ふたりめ" },
      ]),
    }),
  );
  await page.route(/^https?:\/\/[^/]+\/api\/session\/user$/, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ userId: null }) }),
  );
}

/** 見出しの完全一致の文字で、その見出しを持つ最も近い section を絞る。 */
function sectionWithHeading(page: Page, heading: string): Locator {
  return page.locator("main section").filter({ has: page.getByRole("heading", { name: heading, exact: true }) });
}

test.describe("M50-05 暗い配色の残りの群の画面と共通の部品", () => {
  test.use({ colorScheme: "dark" });

  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
  });

  test("ユーザー選択: 箱 ・見出し ・ユーザーのボタン", async ({ page }) => {
    await simulateTwoUsers(page);
    await page.goto("/combos");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    const title = page.getByTestId("user-select-title");
    await expectDarkReadable(title, "見出し");
    await expectDarkReadable(title.locator(".."), "箱");
    await expectDarkReadable(page.getByTestId("user-select-item-2"), "ユーザーのボタン");
  });

  test("設定: 各節のカード ・入力欄 ・塗りのボタン", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    for (const heading of ["基本設定", "データ管理", "ネットワーク", "ユーザー管理"]) {
      await expectDarkReadable(sectionWithHeading(page, heading), `「${heading}」のカード`);
    }
    await expectDarkReadable(page.getByTestId("settings-language-select"), "言語の入力欄");
    await expectFilledReadable(page.getByTestId("settings-backup"), "バックアップのボタン(塗り)");
  });

  test("初回ウィザード: 箱 ・説明 ・次へのボタン", async ({ page }) => {
    await page.goto("/wizard");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    const title = page.getByRole("heading", { name: "ようこそ", exact: true });
    await expectDarkReadable(title, "見出し");
    await expectDarkReadable(
      page.getByText("Tacpendium の初期設定を行います。いくつかの質問に答えて、アプリを使い始めましょう。", { exact: true }),
      "説明",
    );
    await expectFilledReadable(page.getByRole("button", { name: "次へ", exact: true }), "次へのボタン(塗り)");
  });

  test("他から引っ越し: ページの地 ・入力欄 ・折りたたみの欄", async ({ page }) => {
    await page.goto("/import/combo/helper");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.locator("main"), "ページの地");
    await expectDarkReadable(
      page.getByRole("heading", { name: "1. キャラとコンボを入力し、プロンプトをコピー", exact: true }),
      "手順 1 の見出し",
    );
    await expectDarkReadable(page.locator("main textarea").first(), "入力欄(textarea)");
    await expectDarkReadable(page.locator("main details").first(), "折りたたみの欄");
  });

  test("取込: ページの地 ・空のプレビューの欄", async ({ page }) => {
    await previewComboCsv(page, buildComboCsv([]), "e2e-m5005-empty.csv");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await expectDarkReadable(page.locator("main"), "ページの地");
    await expectDarkReadable(page.getByTestId("import-empty-preview"), "空のプレビューの欄");
    await expectDarkReadable(
      page.getByText("取り込めるコンボ行がありません(0 件)。", { exact: true }),
      "空のプレビューの文",
    );
  });

  test("コンボ一覧のキャラ選択のプルダウン: 選んだ値 ・候補の行 ・選ばれた行", async ({ page }) => {
    await gotoComboListFor(page, "ryu");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    const trigger = page.getByTestId("combo-list-character-scope");
    await expect(trigger).toContainText("リュウ");
    // ★選んだ値は trigger の中の span(文字色を trigger から継ぐ)。旧は白地に白(followup searchable-select-white-on-white-dark)。
    await expectDarkReadable(trigger.locator("span", { hasText: "リュウ" }).first(), "選んだ値");
    await trigger.click();
    const listbox = page.getByRole("listbox");
    await expect(listbox).toBeVisible();
    await expectDarkReadable(listbox.locator('[role="option"][aria-selected="true"]'), "選ばれた行");
    await expectDarkReadable(listbox.locator('[role="option"][aria-selected="false"]').first(), "候補の行");
  });

  test("インフォメーションボタンのポップオーバー: 文と地", async ({ page }) => {
    await gotoNewComboFor(page, "ryu");
    await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
    await page.getByTestId("info-mark-opponent-size").click();
    const content = page.getByTestId("info-mark-opponent-size-content");
    await expect(content).toHaveText("この区分で表現できない場合は、タグかメモを使ってください。");
    // ★旧は暗い地(popover)に生の暗い文字(followup info-mark-popover-dark-text)。
    await expectDarkReadable(content, "ポップオーバーの文");
  });
});
