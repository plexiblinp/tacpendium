import { expect, test, type Locator, type Page } from "@playwright/test";

import { characterIdOf } from "./support/character";
import { moveIdsOf } from "./support/recipe-view";

// M44-05(CHANGE-244): 外枠の幅と画面名。
//
// ★本 spec が固定するもの
//   (a) 表のページだけがデスクトップの幅で画面いっぱい。今の幅のページ(フォーム・詳細・カード)は変えない
//       ★M48-07(CHANGE-255 a): 確定反撃の 2 画面は広めの区分(wide＝max-w-7xl)へ移した
//   (b) 画面名の見出しは sm 以上で見た目から外す(h1 は読み上げ用に残す)。ナビの現在地は下位ルートでも光る
//       ★ナビのどのリンクにも当たらない 2 画面は見出しを見せたまま
//   (c) 共通ヘッダの無い登録・編集は、縦を増やさない場所で現在の画面を示す
//   (d) マイコンボのヘッダ 3 行が無く、ステータスのタブと件数は残る
// ★見た目の好み(色・余白)は見ない。構造と幅の実測だけを見る。
// ★本 spec は共有 DB にコンボを 2 件作る(下位ルートの材料。1 件はゴミ箱へ移す)。件数に依存せず、
//   作ったものは afterAll で完全削除する(ゴミ箱にも残さない)。

const STAMP = `m4405-${Date.now()}`;

/** 表のページ(外枠 data-page-width="table")。 */
const TABLE_PAGES = [
  "/combos",
  "/mycombo",
  "/compare",
  "/trash",
  "/tags/manage",
  "/game-update/combos",
  "/moves/edit",
];

/** 今の幅のまま残すページと、その最大幅(px。M44-01 報告 §1.4 の実測と同じ値)。 */
const FIXED_PAGES: Array<[string, number]> = [
  ["/settings", 768], // max-w-3xl
  ["/combos/new", 1152], // max-w-6xl
  ["/presets", 1024], // max-w-5xl
  ["/import/combo", 1280], // max-w-7xl
];

/**
 * ★M48-07(CHANGE-255 a): 広めのページ(外枠 data-page-width="wide")と、その最大幅(px)。
 *   確定反撃の 2 画面を旧 max-w-4xl(896)から広げた。表のページ(画面いっぱい)ではない。
 */
const WIDE_PAGES: Array<[string, number]> = [
  ["/punish/search", 1280], // max-w-7xl
  ["/punish/list", 1280], // max-w-7xl
];

let comboId = 0;
let trashedId = 0;
let builtinPresetId = 0;

test.beforeAll(async ({ request }) => {
  const ryu = await characterIdOf(request, "ryu");
  const moves = await moveIdsOf(request, ryu);
  const create = async (memo: string, position: string) => {
    const res = await request.post("/api/combos", {
      data: {
        characterId: ryu,
        isDraft: true,
        position,
        memo,
        steps: [{ stepOrder: 1, moveId: moves[0] }],
      },
    });
    expect(res.ok(), `fixture 作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
    return (await res.json()).id as number;
  };
  comboId = await create(`${STAMP}-live`, "mid_screen");
  trashedId = await create(`${STAMP}-trash`, "corner_self");
  const del = await request.delete(`/api/combos/${trashedId}`);
  expect(del.ok(), `ゴミ箱への移動に失敗: ${del.status()}`).toBeTruthy();

  const presets = (await (await request.get("/api/presets")).json()) as Array<{
    id: number;
    isBuiltin: boolean;
  }>;
  const builtin = presets.find((p) => p.isBuiltin);
  if (!builtin) throw new Error("組み込みプリセットが無い(配布クリーン状態の前提崩れ)");
  builtinPresetId = builtin.id;
});

test.afterAll(async ({ request }) => {
  // ★論理削除(ゴミ箱へ移す)のあとに完全削除する(m23-01 と同じ形)。
  for (const id of [comboId, trashedId]) {
    if (!id) continue;
    await request.delete(`/api/combos/${id}`).catch(() => undefined);
    await request.delete(`/api/combos/${id}/permanent`).catch(() => undefined);
  }
});

async function widthOf(locator: Locator): Promise<number> {
  return locator.evaluate((el) => Math.round(el.getBoundingClientRect().width));
}

async function gotoAt(page: Page, path: string, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 1080 });
  await page.goto(path);
}

/**
 * ★`/settings` でナビが横にはみ出す幅を、その場で測って返す(改善レーン 束 3)。
 *   旧 spec は「幅 800 ならはみ出す」と決め打ちしていたが、はみ出すかどうかは字形の幅で決まり、
 *   日本語のフォントが無い環境(開発者の devContainer)では 800 で収まって前提が偽になった
 *   (followup `m44-05-nav-overflow-depends-on-environment`)。⇒ フォントに依らないよう、
 *   幅を縮めながら最初にはみ出した幅を使う。
 *   下限は 640＝639 以下はナビがメニューに畳まれる(sm 未満)。見つからなければ赤にする(前提が崩れた)。
 */
const NAV_OVERFLOW_SEARCH_MAX = 1200;
const NAV_OVERFLOW_SEARCH_MIN = 640;
const NAV_OVERFLOW_SEARCH_STEP = 20;

async function navOverflowWidth(page: Page): Promise<number> {
  await gotoAt(page, "/settings", NAV_OVERFLOW_SEARCH_MAX);
  const nav = page.locator("header nav");
  await expect(nav.locator("a[aria-current]")).toBeVisible();
  for (
    let width = NAV_OVERFLOW_SEARCH_MAX;
    width >= NAV_OVERFLOW_SEARCH_MIN;
    width -= NAV_OVERFLOW_SEARCH_STEP
  ) {
    await page.setViewportSize({ width, height: 1080 });
    if (await nav.evaluate((el) => el.scrollWidth > el.clientWidth)) return width;
  }
  throw new Error(
    `前提が崩れた: 幅 ${NAV_OVERFLOW_SEARCH_MAX}〜${NAV_OVERFLOW_SEARCH_MIN} のどこでもナビがはみ出さない`,
  );
}

/** h1 が sr-only(1px 四方)で見た目から外れているか。 */
async function isVisuallyHidden(h1: Locator): Promise<boolean> {
  return h1.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.width <= 1 && r.height <= 1;
  });
}

test.describe("(a) 外枠の幅", () => {
  for (const width of [1920, 1280, 390]) {
    test(`幅 ${width}: 表のページは画面いっぱい(左右 px-4 を除く全幅)`, async ({ page }) => {
      for (const path of TABLE_PAGES) {
        await gotoAt(page, path, width);
        const outer = page.locator('[data-page-width="table"]');
        await expect(outer, `${path} に表のページの外枠が無い`).toHaveCount(1);
        expect(await widthOf(outer), `${path} の外枠の幅`).toBe(width);
        // ★M48-07: 表のページの値は変えていない(広めの区分が混ざっていない)
        await expect(page.locator('[data-page-width="wide"]')).toHaveCount(0);
      }
    });

    test(`幅 ${width}: 今の幅のページは変わらない`, async ({ page }) => {
      for (const [path, max] of FIXED_PAGES) {
        await gotoAt(page, path, width);
        const outer = page.locator('[data-page-width="fixed"]');
        await expect(outer, `${path} に外枠が無い`).toHaveCount(1);
        expect(await widthOf(outer), `${path} の外枠の幅`).toBe(Math.min(width, max));
        // ★M48-07: 今の幅のページに広めの区分が混ざっていない(無い条件)
        await expect(page.locator('[data-page-width="wide"]')).toHaveCount(0);
      }
    });

    test(`幅 ${width}: 確定反撃の 2 画面は広めの区分(M48-07)`, async ({ page }) => {
      for (const [path, max] of WIDE_PAGES) {
        await gotoAt(page, path, width);
        const outer = page.locator('[data-page-width="wide"]');
        await expect(outer, `${path} に広めの外枠が無い`).toHaveCount(1);
        expect(await widthOf(outer), `${path} の外枠の幅`).toBe(Math.min(width, max));
        // ★表のページ・今の幅の区分ではない(在る条件と無い条件の両側)
        await expect(page.locator('[data-page-width="table"]')).toHaveCount(0);
        await expect(page.locator('[data-page-width="fixed"]')).toHaveCount(0);
      }
    });
  }

  test("ヘッダの帯は全ページで画面いっぱい(ロゴの位置が画面ごとに動かない)", async ({ page }) => {
    const lefts: number[] = [];
    for (const path of ["/combos", "/settings", "/presets"]) {
      await gotoAt(page, path, 1920);
      const logo = page.locator("header").getByRole("link", { name: "Tacpendium" });
      lefts.push(await logo.evaluate((el) => Math.round(el.getBoundingClientRect().left)));
    }
    expect(new Set(lefts).size, `ロゴの左端が画面ごとに違う: ${lefts.join(",")}`).toBe(1);
    expect(lefts[0]).toBe(16); // px-4
  });
});

test.describe("(b) 画面名とナビの現在地", () => {
  test("見出しを外したページ: 幅 1280 では見えず、役割で引ける。幅 390 では見える", async ({
    page,
  }) => {
    for (const [path, name] of [
      ["/trash", "ゴミ箱"],
      ["/compare", "コンボ比較"],
      ["/tags/manage", "タグ管理"],
      ["/presets", "プリセット管理"],
      ["/punish/list", "確定反撃マイリスト"],
      ["/punish/search", "確定反撃サーチ"],
      ["/import/combo", "取込(CSV)"],
      ["/import/combo/helper", "他から引っ越し(他のアプリ・メモ・表計算から)"],
    ] as const) {
      await gotoAt(page, path, 1280);
      const h1 = page.getByRole("heading", { level: 1, name });
      await expect(h1, `${path} の見出しが役割で引けない`).toHaveCount(1);
      expect(await isVisuallyHidden(h1), `${path} の見出しが幅 1280 で見えている`).toBe(true);

      // ★幅 639 以下はナビがメニューに隠れるため、見出しが唯一の手がかりになる。
      await gotoAt(page, path, 390);
      expect(await isVisuallyHidden(h1), `${path} の見出しが幅 390 で隠れている`).toBe(false);
    }
  });

  // ★開発者の手動確認(2026-09-26): 見出しを隠した後、キャラ選択を右寄せにすると、画面いっぱいの
  //   外枠の右端まで離れて「左端から右端へ移動した」ように見えた。⇒ PC 幅では左端に置く。
  test("ゴミ箱のキャラ選択は PC 幅で左端にある", async ({ page }) => {
    for (const width of [1920, 1280]) {
      await gotoAt(page, "/trash", width);
      const selector = page.getByTestId("trash-character-selector");
      await expect(selector).toBeVisible();
      const left = await selector.evaluate((el) => Math.round(el.getBoundingClientRect().left));
      // 外枠の px-4(16px)＋ラベル「キャラクター」の幅の範囲に収まる(右寄せなら 1000px 超)。
      expect(left, `幅 ${width} のキャラ選択の左端`).toBeLessThan(200);
    }
  });

  test("プリセット編集(下位ルート)も見出しを外す", async ({ page }) => {
    await gotoAt(page, `/presets/${builtinPresetId}/edit`, 1280);
    const h1 = page.getByRole("heading", { level: 1, name: "プリセット編集" });
    await expect(h1).toHaveCount(1);
    expect(await isVisuallyHidden(h1)).toBe(true);
  });

  test("ナビに当たらない 2 画面は見出しを見せたまま", async ({ page }) => {
    for (const path of ["/moves/edit", "/game-update/combos"]) {
      await gotoAt(page, path, 1280);
      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toHaveCount(1);
      expect(await isVisuallyHidden(h1), `${path} の見出しが隠れている`).toBe(false);
      await expect(page.locator('header nav a[aria-current]')).toHaveCount(0);
    }
  });

  test("下位ルートでは親のリンクが光り、押せば親へ戻れる", async ({ page }) => {
    const cases: Array<[string, string]> = [
      [`/combos/${comboId}`, "コンボ一覧"],
      [`/trash/combos/${trashedId}`, "ゴミ箱"],
      [`/presets/${builtinPresetId}/edit`, "プリセット管理"],
    ];
    for (const [path, label] of cases) {
      await gotoAt(page, path, 1280);
      const nav = page.locator("header nav");
      await expect(nav.locator("a[aria-current]"), `${path} で光るリンクの数`).toHaveCount(1);
      await expect(nav.getByRole("link", { name: label, exact: true })).toHaveAttribute(
        "aria-current",
        "true",
      );
    }
    // ★押せること(pointer-events-none にしていない)。
    await gotoAt(page, `/combos/${comboId}`, 1280);
    await page.locator("header nav").getByRole("link", { name: "コンボ一覧", exact: true }).click();
    await expect(page).toHaveURL(/\/combos(\?|$)/);
  });

  test("/import/combo/helper では「他から引っ越し」だけが光る", async ({ page }) => {
    await gotoAt(page, "/import/combo/helper", 1280);
    const nav = page.locator("header nav");
    await expect(nav.locator("a[aria-current]")).toHaveCount(1);
    await expect(nav.getByRole("link", { name: "他から引っ越し" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("ナビが横にはみ出す幅(その場で測る)でも現在地のリンクがナビの見える範囲にある", async ({
    page,
  }) => {
    const overflowWidth = await navOverflowWidth(page);
    await gotoAt(page, "/settings", overflowWidth);
    const nav = page.locator("header nav");
    const current = nav.locator("a[aria-current]");
    await expect(current).toHaveCount(1);
    const [n, c] = await Promise.all([
      nav.evaluate((el) => el.getBoundingClientRect().toJSON()),
      current.evaluate((el) => el.getBoundingClientRect().toJSON()),
    ]);
    // ★前提: この幅ではナビが実際にはみ出している(はみ出していなければ本 test は無意味)。
    expect(await nav.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(c.left).toBeGreaterThanOrEqual(n.left - 1);
    expect(c.right).toBeLessThanOrEqual(n.right + 1);
  });

  test("幅 1280 で開いてからナビがはみ出す幅へ縮めても、現在地のリンクがナビの見える範囲にある", async ({
    page,
  }) => {
    const overflowWidth = await navOverflowWidth(page);
    await gotoAt(page, "/settings", 1280);
    const nav = page.locator("header nav");
    const current = nav.locator("a[aria-current]");
    // ★1280 で描き終わってから縮める(描き終わる前に縮めると、初回の送りだけで通ってしまい
    //   「縮めたときの送り直し」を見ていないことになる＝破壊確認で実際に踏んだ)。
    await expect(current).toBeVisible();
    expect(await nav.evaluate((el) => el.scrollWidth > el.clientWidth), "前提: 1280 ではみ出していない").toBe(false);
    await page.setViewportSize({ width: overflowWidth, height: 1080 });
    expect(await nav.evaluate((el) => el.scrollWidth > el.clientWidth), "前提: 縮めた幅ではみ出している").toBe(true);
    await expect
      .poll(async () => {
        const [n, c] = await Promise.all([
          nav.evaluate((el) => el.getBoundingClientRect().toJSON()),
          current.evaluate((el) => el.getBoundingClientRect().toJSON()),
        ]);
        return c.right <= n.right + 1 && c.left >= n.left - 1;
      })
      .toBe(true);
  });
});

test.describe("(c) 共通ヘッダの無い登録・編集", () => {
  test("コンボ登録・編集は「このコンボのキャラ」欄にモードが出て、見出しの行は無い", async ({
    page,
  }) => {
    for (const [path, label] of [
      ["/combos/new", "コンボ新規登録"],
      [`/combos/${comboId}/edit`, "コンボ編集"],
      [`/combos/new?copyFrom=${comboId}`, `コンボ新規登録（コピー元: #${comboId}）`],
    ] as const) {
      await gotoAt(page, path, 1280);
      await expect(page.getByTestId("combo-editor-mode")).toHaveText(label);
      const h1 = page.getByRole("heading", { level: 1, name: label });
      await expect(h1).toHaveCount(1);
      expect(await isVisuallyHidden(h1), `${path} の見出しが見えている`).toBe(true);
    }
  });

  test("セットプレイ登録は戻る導線と同じ行に画面名が出る", async ({ page }) => {
    await gotoAt(page, `/combos/${comboId}/setups/new`, 1280);
    const title = page.getByTestId("setup-editor-title");
    await expect(title).toHaveText("セットプレイ登録");
    const back = page.getByRole("link", { name: "← キャンセル" });
    const [t, b] = await Promise.all([
      title.evaluate((el) => el.getBoundingClientRect().toJSON()),
      back.evaluate((el) => el.getBoundingClientRect().toJSON()),
    ]);
    // 同じ行＝縦の範囲が重なる。
    expect(t.top).toBeLessThan(b.bottom);
    expect(b.top).toBeLessThan(t.bottom);
  });
});

test.describe("(d) マイコンボ", () => {
  test("ヘッダ 3 行が無く、ステータスのタブと件数が在る", async ({ page }) => {
    await gotoAt(page, "/mycombo", 1280);
    const tabs = page.getByRole("tab");
    await expect(tabs).toHaveCount(3);
    for (const text of await tabs.allTextContents()) {
      expect(text, "タブの横に件数が無い").toMatch(/\(\d+\)/);
    }
    await expect(page.getByText(/— マイコンボ/)).toHaveCount(0);
    await expect(page.getByText("タグで管理する自分のコンボセット")).toHaveCount(0);
    await expect(page.getByText(/登録コンボ: \d+件/)).toHaveCount(0);
    await expect(page.getByText("マイコンボに登録されたコンボがまだありません")).toHaveCount(0);
  });
});
