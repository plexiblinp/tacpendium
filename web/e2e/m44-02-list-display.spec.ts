import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

import { characterIdOf } from "./support/character";
import {
  createComboWithSteps,
  deleteCombos,
  moveIdsOf,
  RECIPE_FULL_VIEW_KEY,
  setRecipeFullView,
} from "./support/recipe-view";

// @e2e-watch: combo-table-width
// ↑ 共有の表の部品(ComboTable 系)の幅を測る spec の目印。部品を触ると段 (i) で引かれる
//   (scripts/e2e-specs-for-files.sh ・検査は scripts/check-e2e-watch.sh。改善レーン 束 10)。

// M44-02(CHANGE-239): コンボ一覧・比較の表示。
//
// ★本 spec が固定するもの
//   (1) 見出しを語の途中で折らない —— 開発者の再現状態(「備(改行)考」)で見る
//   (2) 幅 639px 以下はカード、640px 以上は表
//   (3) フィルタ欄の 2 段(絞り込み ／ 並び替え・表示。★追補②: 2 段目に見出しは無い)。★追補: 1 段目は幅 1280・1920 で 1 行に収まる
//       (長い技名・タグの件数を選んだ状態でも)
//   (4) 比較の行見出しの列は狭い幅でだけ細くなり、折り返す
//   (5) ★追補: 備考列 ON・メモのある行(タグ付き)でも、既定(縦)なら表は枠に収まり、備考は 1 か所
// ★見た目の好み(色・余白)は見ない。構造と幅の実測だけを見る。

const COLUMNS_KEY = "combo-list-columns-v1";

const createdIDs: number[] = [];
let ingridId = 0;
let reproComboId = 0;
let secondComboId = 0;
let memoComboId = 0;
let tagId = 0;
let createdTag = false;

/**
 * 開発者が示した「備(改行)考」の再現状態(M44-01 問 4 の回答)を作る。
 * ★イングリッド・長いレシピ(立ち弱P > 立ち中P > 立ち強P ×2 > 弱サンフレア)・1300・通常・
 *   自分画面端・相手の状態は不問・タグ空・本登録・備考なし。
 */
async function createReproCombo(request: APIRequestContext): Promise<number> {
  const moves = (await (await request.get(`/api/moves?character_id=${ingridId}`)).json())
    .items as Array<{ id: number; code: string; nameJa: string }>;
  const byCode = (code: string) => {
    const m = moves.find((x) => x.code === code);
    if (!m) throw new Error(`seed にイングリッドの ${code} が無い(前提崩れ)`);
    return m.id;
  };
  const sunflare = moves.find((x) => x.nameJa === "弱サンフレア");
  if (!sunflare) throw new Error("seed にイングリッドの弱サンフレアが無い(前提崩れ)");
  const lp = byCode("standing_light_punch");
  const mp = byCode("standing_medium_punch");
  const hp = byCode("standing_heavy_punch");
  const steps = [lp, mp, hp, lp, mp, hp, sunflare.id];
  const res = await request.post("/api/combos", {
    data: {
      characterId: ingridId,
      starterMoveId: lp,
      isDraft: false,
      position: "corner_self",
      hitType: "normal",
      damage: 1300,
      knockdownAdvantage: 30,
      steps: steps.map((moveId, i) => ({ stepOrder: i + 1, moveId })),
    },
  });
  expect(res.ok(), `再現コンボの作成に失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()).id as number;
}

/** 見出しの各セルが何行で描かれているか(Range の矩形の top を数える)。 */
async function headerLineCounts(page: Page): Promise<Array<{ text: string; lines: number }>> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll("table thead th"))
      .map((th) => {
        const range = document.createRange();
        range.selectNodeContents(th);
        const tops = new Set(
          Array.from(range.getClientRects()).map((r) => Math.round(r.top)),
        );
        return { text: (th.textContent ?? "").trim(), lines: tops.size };
      })
      .filter((h) => h.text !== ""),
  );
}

test.beforeAll(async ({ request }) => {
  ingridId = await characterIdOf(request, "ingrid");
  reproComboId = await createReproCombo(request);
  const moveIds = await moveIdsOf(request, ingridId);
  secondComboId = (
    await createComboWithSteps(request, { characterId: ingridId, moveIds, stepCount: 3 })
  ).id;
  // ★M44-02 追補: メモのある行(備考列 ON のはみ出しを見る)。
  memoComboId = (
    await createComboWithSteps(request, {
      characterId: ingridId,
      moveIds,
      stepCount: 3,
      memo: "中P始動の基本。端に届かないときの締め。長めのメモを書いて備考列の幅を見る\n2 行目",
    })
  ).id;
  createdIDs.push(reproComboId, secondComboId, memoComboId);
  // ★タグのフィルタは、タグが 1 件以上あるときだけ出る(1 段目の最後の項目)。
  // ★名前は実運用に近い日本語「練習用」にする(既にあれば使い回し、作ったときだけ後で消す)。
  //   ★区切りの無い英数字(数字の連番を含む)の名前は、どの列でも表の最小幅を押し上げる。
  //     備考列 ON・縦の余裕は数 px しか無い(完了報告 §13)。
  const TAG_NAME = "練習用";
  const tags = (await (await request.get("/api/tags")).json()) as Array<{
    id: number;
    name: string;
    category?: string;
  }>;
  const existing = tags.find((t) => t.name === TAG_NAME && !t.category);
  if (existing) {
    tagId = existing.id;
  } else {
    const tagRes = await request.post("/api/tags", { data: { name: TAG_NAME, color: "#3B82F6" } });
    expect(tagRes.ok(), `タグ作成に失敗: ${tagRes.status()}`).toBeTruthy();
    tagId = (await tagRes.json()).id as number;
    createdTag = true;
  }
  // ★メモのある行にタグも付ける(タグのバッジは列の最小幅を押し上げる＝余裕を小さい側で測る。
  //   M44-02 再レビュー 中-2)。
  const cur = await request.get(`/api/combos/${memoComboId}`);
  const version = (await cur.json()).version as number;
  const patch = await request.patch(`/api/combos/${memoComboId}`, {
    data: { version, tagIds: [tagId] },
  });
  expect(patch.ok(), `タグの紐付けに失敗: ${patch.status()}`).toBeTruthy();
});

test.afterAll(async ({ request }) => {
  await deleteCombos(request, createdIDs);
  if (createdTag) await request.delete(`/api/tags/${tagId}`).catch(() => undefined);
});

test.beforeEach(async ({ page }) => {
  await page.goto("/combos");
  await page.evaluate(
    ([k1, k2]) => {
      window.localStorage.removeItem(k1);
      window.localStorage.removeItem(k2);
    },
    [RECIPE_FULL_VIEW_KEY, COLUMNS_KEY],
  );
});

test("(1) ★★開発者の再現状態(1920×1080・備考列あり)で、見出しが語の途中で折れない", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  // ★開発者の画面には「備考」の見出しが出ていた ⇒ 備考列を出した状態で見る。
  await page.evaluate(
    ([key]) => {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          recipe: true,
          damage: true,
          hitType: true,
          position: true,
          opponentStance: true,
          tags: true,
          draftStatus: true,
          memo: true,
          setupCount: false,
        }),
      );
    },
    [COLUMNS_KEY],
  );
  await page.goto(`/combos?character_id=${ingridId}`);
  await expect(page.locator(`a[href="/combos/${reproComboId}"]`).first()).toBeVisible();

  // ★既定(縦表示)と要約表示(着手前の既定＝再現した状態)の両方で見る。
  //   ★要約表示は着手前、7 見出し(備考を含む)が 2 行に折れていた(完了報告 §2 の実測)。
  for (const view of ["既定(縦表示)", "要約表示"] as const) {
    if (view === "要約表示") await setRecipeFullView(page, false);
    const heads = await headerLineCounts(page);
    expect(heads.map((h) => h.text), "備考列が出ていない(前提崩れ)").toContain("備考");
    const wrapped = heads.filter((h) => h.lines > 1);
    expect(wrapped, `${view}: 見出しが折れている`).toEqual([]);
  }
});

test("(2) ★★幅 639px 以下はカード、640px 以上は表(一覧)", async ({ page }) => {
  for (const [width, mode] of [
    [390, "card"],
    [639, "card"],
    [640, "table"],
    [1280, "table"],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/combos?character_id=${ingridId}`);
    if (mode === "card") {
      const card = page.getByTestId("combo-card").filter({
        has: page.locator(`a[href="/combos/${reproComboId}"]`),
      });
      await expect(card, `幅 ${width} でカードが出ていない`).toHaveCount(1);
      await expect(page.locator("table"), `幅 ${width} で表も出ている`).toHaveCount(0);
      // ★カードに操作とダメージが在る(モック mobile.html 一覧 案A)。
      await expect(card.getByRole("link", { name: "編集" })).toBeVisible();
      await expect(card).toContainText("1300");
    } else {
      await expect(
        page.locator("tr", { has: page.locator(`a[href="/combos/${reproComboId}"]`) }),
        `幅 ${width} で表の行が出ていない`,
      ).toHaveCount(1);
      await expect(page.getByTestId("combo-card"), `幅 ${width} でカードも出ている`).toHaveCount(0);
    }
  }
});

test("(3) フィルタ欄は 2 段 —— 1 段目＝絞り込み、2 段目＝並び替え・表示", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/combos?character_id=${ingridId}`);

  const filterRow = page.getByTestId("combo-list-filter-row");
  const sortRow = page.getByTestId("combo-sort-display-row");
  await expect(filterRow).toBeVisible();
  await expect(sortRow).toBeVisible();

  // 2 段目は 1 段目より下にある。
  const f = await filterRow.boundingBox();
  const s = await sortRow.boundingBox();
  expect(f && s && s.y >= f.y + f.height, "2 段目が 1 段目の下に無い").toBeTruthy();

  // 並び替え・表示の項目は 2 段目に在り、1 段目には無い。
  // ★M44-02 追補②(開発者の依頼): 「ソート」は「並び替え対象」へ改名し、見出し「並び・表示」は外した。
  await expect(sortRow.getByText("並び替え対象", { exact: true })).toBeVisible();
  await expect(filterRow.getByText("並び替え対象", { exact: true })).toHaveCount(0);
  await expect(page.getByText("並び・表示", { exact: true })).toHaveCount(0);
  await expect(sortRow.getByRole("button", { name: "フィルタを解除" })).toBeVisible();
  await expect(sortRow.getByTestId("recipe-view-toggle")).toHaveText("要約表示");
  await expect(sortRow.getByRole("button", { name: "表示列" })).toBeVisible();
  // ★トグルはヘッダ帯から移した(1 つだけ)。
  await expect(page.getByTestId("recipe-view-toggle")).toHaveCount(1);

  // ★★M44-02 追補(開発者の指摘「実質 3 段になっていた」): 1 段目の項目は 1 行に収まる。
  //   ★タグのフィルタ(最後の項目)と、長い値を選んだ状態(始動技・タグの件数)でも折れない。
  for (const width of [1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const moves = (await (await page.request.get(`/api/moves?character_id=${ingridId}`)).json())
      .items as Array<{ id: number; nameJa: string }>;
    const longest = [...moves].sort((a, b) => b.nameJa.length - a.nameJa.length)[0];
    for (const query of ["", `&starter_move_id=${longest.id}&tag_ids=${tagId}`]) {
      await page.goto(`/combos?character_id=${ingridId}${query}`);
      await expect(page.getByTestId("combo-list-tag-filter")).toBeVisible();
      const bottoms = await page
        .getByTestId("combo-list-filter-row")
        .evaluate((row) =>
          Array.from(row.children).map((e) => Math.round(e.getBoundingClientRect().bottom)),
        );
      expect(new Set(bottoms).size, `幅 ${width}${query ? "・長い値" : ""} で 1 段目が折れた`).toBe(1);
    }
  }
});

test("(4) ★★比較: 幅 390 で行見出しの列が細くなって折り返し、640 以上では 1 行のまま", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/compare?ids=${reproComboId},${secondComboId}`);
  const table = page.locator("table").first();
  await expect(table).toBeVisible();

  const narrow = await table.evaluate((t) => {
    const labels = Array.from(t.querySelectorAll("tbody .sticky"));
    const multi = labels.filter((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set(Array.from(range.getClientRects()).map((r) => Math.round(r.top))).size > 1;
    }).length;
    const labelWidth = Math.round(labels[0].getBoundingClientRect().width);
    const wrapWidth = (t.parentElement as HTMLElement).clientWidth;
    return { multi, labelWidth, forCombos: wrapWidth - labelWidth };
  });
  console.log(`[M44-02 実測] 幅 390 の比較: ${JSON.stringify(narrow)}`);
  expect(narrow.multi, "幅 390 で折り返す行見出しが 1 つも無い").toBeGreaterThan(0);
  expect(narrow.labelWidth, "幅 390 の行見出しの列が細くなっていない").toBeLessThanOrEqual(96);
  // ★着手前はコンボの列に使える幅が約 89px だった(M44-01 報告 §1.8)。
  expect(narrow.forCombos, "コンボの列に使える幅が広がっていない").toBeGreaterThan(200);

  await page.setViewportSize({ width: 1280, height: 900 });
  const wide = await table.evaluate((t) =>
    Array.from(t.querySelectorAll("tbody .sticky")).filter((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set(Array.from(range.getClientRects()).map((r) => Math.round(r.top))).size > 1;
    }).length,
  );
  expect(wide, "幅 1280 で行見出しが折れている(従来の 1 行を保てていない)").toBe(0);
});

test("(5) ★★M44-02 追補: 備考列 ON・メモのある行でも、既定(縦)なら表は枠に収まり、備考は 1 か所だけ", async ({
  page,
}) => {
  await page.evaluate(
    ([key]) => {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          recipe: true,
          damage: true,
          hitType: true,
          position: true,
          opponentStance: true,
          tags: true,
          draftStatus: true,
          memo: true,
          setupCount: false,
        }),
      );
    },
    [COLUMNS_KEY],
  );
  for (const width of [1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/combos?character_id=${ingridId}`);
    const row = page.locator("tr", { has: page.locator(`a[href="/combos/${memoComboId}"]`) });
    await expect(row).toHaveCount(1);
    // ★備考は備考列の 1 か所だけ(ルート列の上のメモの 1 行目は出さない)。
    await expect(row.getByTestId("memo-first-line")).toHaveCount(0);
    await expect(row.getByTestId("combo-memo-cell")).toContainText("中P始動の基本");
    const overflow = await page.locator("table").first().evaluate((t) => {
      const wrap = t.parentElement as HTMLElement;
      return wrap.scrollWidth - wrap.clientWidth;
    });
    expect(overflow, `幅 ${width}: 表が枠を ${overflow}px はみ出した`).toBeLessThanOrEqual(0);
  }
});
