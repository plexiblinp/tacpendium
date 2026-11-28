import { test, expect, type Page } from "@playwright/test";

import { minimalDraftSteps } from "./support/draft-combo";
import { deleteCombos } from "./support/recipe-view";
import { ryuCharacterId } from "./support/setup-link";

// M56-04: コンボ一覧のページ送り(1 ページの件数 ・全件数の表示)。
//
// ★判定キーは本 spec 固有にする(教訓 E-232)。E2E は DB を 1 本共有し、ファイル単位で並行に走る。
//   ⇒ 本 spec 専用のタグを 1 つ作り、作ったコンボすべてに付け、一覧をそのタグで絞って見る。
//   ★キャラの全件数で判定しない(他の spec が同じキャラへ足す ・消すため、件数が揺れる)。
// ★件数は 1 ページ(per_page=50)より 1 件多い 51 件にする。⇒ 2 ページ目にちょうど 1 行が出る。

const STAMP = `m5604-${Date.now()}`;
const COUNT = 51;
const PER_PAGE = 50;

/** 表の各行の「詳細」リンクからコンボの id を拾う(行の順のまま)。 */
async function rowComboIds(page: Page): Promise<number[]> {
  const hrefs = await page
    .locator("tbody tr")
    .evaluateAll((trs) =>
      trs.map((tr) => {
        const a = [...tr.querySelectorAll("a[href]")]
          .map((el) => el.getAttribute("href") ?? "")
          .find((h) => /^\/combos\/\d+$/.test(h));
        return a ?? "";
      }),
    );
  return hrefs.map((h) => Number(h.split("/").pop()));
}

test.describe("M56-04 コンボ一覧のページ送り", () => {
  let tagId: number | null = null;
  let comboIds: number[] = [];

  test.afterEach(async ({ request }) => {
    await deleteCombos(request, comboIds);
    comboIds = [];
    if (tagId !== null) {
      await request.delete(`/api/tags/${tagId}`).catch(() => undefined);
      tagId = null;
    }
  });

  test("1 ページより多い件数で 2 ページ目へ移ると、次の行が出て全件数の表示が正しい", async ({
    page,
    request,
  }) => {
    const characterId = await ryuCharacterId(page);
    const tagRes = await request.post("/api/tags", { data: { name: STAMP } });
    expect(tagRes.ok(), `タグ作成失敗: ${tagRes.status()} ${await tagRes.text()}`).toBeTruthy();
    tagId = ((await tagRes.json()) as { id: number }).id;

    for (let i = 0; i < COUNT; i++) {
      const res = await request.post("/api/combos", {
        data: {
          characterId,
          isDraft: true,
          memo: `${STAMP}-${String(i).padStart(2, "0")}`,
          steps: minimalDraftSteps(),
          tagIds: [tagId],
        },
      });
      expect(res.ok(), `combo 作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
      comboIds.push(((await res.json()) as { id: number }).id);
    }

    await page.goto(
      `/combos?character_id=${characterId}&tag_ids=${tagId}&per_page=${PER_PAGE}`,
    );

    const summary = page.getByTestId("combo-list-pagination-summary");
    // ★全件数は応答の total(51)である。旧の表示は count(載った件数＝50)だった。
    await expect(summary).toHaveText(`全 ${COUNT} 件中 1〜${PER_PAGE} 件を表示`);
    // ★行は「詳細」のリンク(/combos/:id)で数える(備考の列は既定で隠れている)。
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(PER_PAGE);
    const firstPageIds = await rowComboIds(page);

    await page.getByTestId("combo-list-page-next").click();
    await expect(page).toHaveURL(/[?&]page=2(&|$)/);
    await expect(summary).toHaveText(`全 ${COUNT} 件中 ${COUNT}〜${COUNT} 件を表示`);
    await expect(rows).toHaveCount(1);
    const secondPageIds = await rowComboIds(page);

    // ★ページの境で行が重ならず抜けない(2 ページを合わせると作った 51 件ちょうど)。
    expect(firstPageIds).toHaveLength(PER_PAGE);
    expect(secondPageIds).toHaveLength(1);
    const all = new Set([...firstPageIds, ...secondPageIds]);
    expect(all.size).toBe(COUNT);
    expect([...all].sort((a, b) => a - b)).toEqual([...comboIds].sort((a, b) => a - b));

    // ★リロードしても同じページ(URL に保持)。
    await page.reload();
    await expect(summary).toHaveText(`全 ${COUNT} 件中 ${COUNT}〜${COUNT} 件を表示`);

    // ★件数を変えたら 1 ページ目へ戻る(100 件なら 1 ページに収まり、ページ送りは隠れる)。
    await page.getByTestId("combo-list-page-size").selectOption("100");
    await expect(summary).toHaveText(`全 ${COUNT} 件中 1〜${COUNT} 件を表示`);
    await expect(page).not.toHaveURL(/[?&]page=/);
    await expect(page.getByTestId("combo-list-page-next")).toHaveCount(0);
  });
});
