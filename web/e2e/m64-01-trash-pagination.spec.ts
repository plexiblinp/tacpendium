import { test, expect, type APIRequestContext } from "@playwright/test";

import { characterIdOf } from "./support/character";
import { pickCharacterByCode } from "./support/characters";
import { postCombo } from "./support/combo-api";
import { minimalDraftSteps } from "./support/draft-combo";

// M64-01 §4.1: ゴミ箱のコンボのページ送り。
//
// ★着手前は GET /api/combos?only_deleted=true を limit なしで送り、BE の既定 100 件で切れていた
//   (101 件目から黙って出ず、件数の表示も無かった)。⇒ 101 件を超えるゴミ箱で 2 ページ目へ送り、
//   そこに出た自分の行を 1 件戻し、もう 1 件を完全削除できることを見る(§7.1-4 (b) を E2E でも押さえる。
//   レビュー 高-1)。
//
// ★E2E は DB を 1 本共有し、ファイル単位で並行に走る(教訓 E-232)。⇒ ゴミ箱の行数 ・並びの位置では
//   判定しない。自分が作った 102 件の id の集合と、画面の行のリンク(/trash/combos/:id)を突き合わせる。
//   ★自分の 102 件は連続して(ほかの spec の削除が割り込んでも順序を保って)並ぶため、少なくとも
//   2 件は 101 番目以降＝2 ページ目以降にある。⇒ 2 ページ目に出た自分の行のうち、先頭と 2 番目を使う
//   (レビュー 低-3)。
// ★作った id は保存の応答から取る(E-991)。後片付けで完全削除する。
// ★★キャラは ryu にしない(dee_jay を画面のキャラ選択で選ぶ)。ゴミ箱を見るほかの spec は ryu を使い、
//   自分の行がゴミ箱の上の方に在ることを前提にしている。ここで ryu のゴミ箱へ 200 件を積むと、
//   並行に走るそれらの行を 2 ページ目へ押し出してしまう。dee_jay は他の spec が使っていない(grep で確認)。
const CHARACTER_CODE = "dee_jay";

const STAMP = `m6401-${Date.now()}`;
const OVER_ONE_PAGE = 101;
// ★2 ページ目で 1 件戻し、もう 1 件を完全削除するため、1 ページ(100 件)より 2 件多く作る。
//   (dee_jay のゴミ箱には自分の行しか無いので、101 件では 2 ページ目が 1 行になる)
const SEED_COUNT = 102;

const created: number[] = [];

async function seedTrash(request: APIRequestContext, characterId: number, tag: string) {
  const ids: number[] = [];
  for (let i = 0; i < SEED_COUNT; i++) {
    const id = await postCombo(request, {
      characterId,
      isDraft: true,
      position: "mid_screen",
      memo: `${STAMP}-${tag}-${i}`,
      steps: minimalDraftSteps(),
    });
    created.push(id);
    ids.push(id);
  }
  for (const id of ids) {
    const res = await request.delete(`/api/combos/${id}`);
    expect(res.ok(), `論理削除に失敗: ${id} ${res.status()}`).toBeTruthy();
  }
  return ids;
}

/** 撮影は環境変数で明示したときだけ(E-967)。置き場は指示書 §7.1-4 の docs/progress/M64-01-shots/。 */
async function shot(page: import("@playwright/test").Page, name: string) {
  if (!process.env.M64_01_SHOTS) return;
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `../docs/progress/M64-01-shots/${name}.png`, fullPage: false });
}

test.afterAll(async ({ request }) => {
  for (const id of created) {
    // 戻した行は先に論理削除してから完全削除する(完全削除はゴミ箱の行だけが対象)。
    await request.delete(`/api/combos/${id}`);
    await request.delete(`/api/combos/${id}/permanent`);
  }
});

for (const width of [1280, 390]) {
  test(`幅 ${width}: ゴミ箱のコンボを 2 ページ目へ送り、1 件戻し、1 件完全削除する`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const characterId = await characterIdOf(page.request, CHARACTER_CODE);
    const ids = await seedTrash(page.request, characterId, `w${width}`);
    const mine = new Set(ids);

    await page.goto("/trash");
    await pickCharacterByCode(page.getByTestId("trash-character-selector"), CHARACTER_CODE);

    // 全件数が出る(101 件を超える)。
    const summary = page.getByTestId("combo-list-pagination-summary");
    await expect(summary).toContainText("1〜100 件");
    const totalText = (await summary.textContent()) ?? "";
    const total = Number(/全 (\d+) 件/.exec(totalText)?.[1]);
    expect(total, `全件数が 101 以上: ${totalText}`).toBeGreaterThanOrEqual(OVER_ONE_PAGE);

    // 1 ページ目は 100 行。
    await expect(page.locator('a[href^="/trash/combos/"]')).toHaveCount(100);

    await page.getByTestId("combo-list-page-2").click();
    await expect(page).toHaveURL(/[?&]page=2(&|$)/);
    await expect(summary).toContainText("101〜");
    await shot(page, `trash-page2-before-${width}`);

    // 2 ページ目に出た自分の行のうち、先頭を戻し、2 番目を完全削除する。
    const hrefs = await page
      .locator('a[href^="/trash/combos/"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
    const onPage2 = hrefs
      .map((h) => Number(h.replace("/trash/combos/", "")))
      .filter((id) => mine.has(id));
    expect(onPage2.length, "2 ページ目に自分の行が 2 件以上在る").toBeGreaterThanOrEqual(2);
    const [target, purgeTarget] = onPage2;

    const row = page.locator("tr", { has: page.locator(`a[href="/trash/combos/${target}"]`) });
    await row.getByRole("button", { name: "復元" }).click();
    await expect(page.locator(`a[href="/trash/combos/${target}"]`)).toHaveCount(0);

    // サーバー側でも戻っている(通常の詳細が引ける)。
    const res = await page.request.get(`/api/combos/${target}`);
    expect(res.ok(), `戻したコンボが通常の詳細で引ける: ${res.status()}`).toBeTruthy();

    // 完全削除(確認のダイアログを通す)。★戻した後も 2 ページ目に留まっている(範囲の内)。
    await expect(page).toHaveURL(/[?&]page=2(&|$)/);
    const purgeRow = page.locator("tr", {
      has: page.locator(`a[href="/trash/combos/${purgeTarget}"]`),
    });
    await purgeRow.getByRole("button", { name: "完全削除" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "完全削除" }).click();
    await expect(page.locator(`a[href="/trash/combos/${purgeTarget}"]`)).toHaveCount(0);
    const gone = await page.request.get(`/api/combos/${purgeTarget}/deleted`);
    expect(gone.status(), "完全削除したコンボはゴミ箱の詳細でも引けない").toBe(404);

    // ★戻す ・完全削除の後。件数によっては 2 ページ目が範囲の外になり、残った最後のページへ寄る。
    await shot(page, `trash-after-restore-and-purge-${width}`);
  });
}
