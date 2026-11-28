import { expect, test, type Page } from "@playwright/test";

// M55-01: 確定反撃サーチで、相手の技を絞るのを既定にする。
//   相手キャラを選んだ直後は全件のツリーを出さず、相手の技の選び場を出す。技を選ぶと、その技の候補だけが出る。
//   選択は URL の query `moves` に残る(再読込で同じ表示)。「すべての技を出す」で今の全件。
// ★候補は read-only の走査(ryu × ken ・ジャストパリィ)から選ぶ。書き込みはしない。

type Req = import("@playwright/test").APIRequestContext;
type Starter = { moveId: number; code: string; nameJa?: string; lane: string };
type ScanTree = {
  nodes: Array<{ moveId: number; code: string; nameJa?: string; starters: Starter[] }>;
  manualReviewNodes: Array<{ moveId: number; code: string; nameJa?: string }>;
};

async function initialize(request: Req) {
  const cfg = await (await request.get("/api/config")).json();
  if (!cfg.isInitialized) {
    await request.put("/api/config", {
      data: {
        server: { mode: cfg.server?.mode ?? "local" },
        defaults: {
          characterId: cfg.defaults?.characterId ?? 1,
          presetId: cfg.defaults?.presetId ?? 1,
        },
      },
    });
  }
}

async function character(request: Req, code: string): Promise<{ id: number; nameJa: string }> {
  const res = await request.get("/api/games/1/characters");
  expect(res.ok(), await res.text()).toBeTruthy();
  return ((await res.json()).items as Array<{ id: number; code: string; nameJa: string }>).find(
    (c) => c.code === code,
  )!;
}

async function scan(request: Req, self: number, opp: number): Promise<ScanTree> {
  const res = await request.get(
    `/api/punish-finder?self_character_id=${self}&opponent_character_id=${opp}&guard_type=just_parry`,
  );
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()) as ScanTree;
}

const label = (m: { code: string; nameJa?: string }) => m.nameJa || m.code;

// ★表示ラベルは web/src/locales/ja.json の punish.lane.*(e2e は src を import しない)。
const LANE_LABEL: Record<string, string> = { ground: "その場", dash: "前方ステップ", jump: "ジャンプ経由" };

function starterRow(page: Page, opponentLabel: string, st: Starter) {
  return topRows(page)
    .filter({ hasText: opponentLabel })
    .first()
    .locator(":scope > ul > li")
    .filter({ hasText: label(st) })
    .filter({ hasText: LANE_LABEL[st.lane] })
    .first();
}

function topRows(page: Page) {
  return page
    .getByRole("heading", { name: "反撃候補" })
    .locator("xpath=following-sibling::ul[1]")
    .locator(":scope > li");
}

test.describe("M55-01 確定反撃サーチ: 相手の技を絞るのが既定", () => {
  test.beforeEach(async ({ page }) => {
    await initialize(page.request);
  });

  test("相手キャラを選んだ直後は全件が出ず、技を 2 つ選ぶとその 2 つの候補だけが出る", async ({
    page,
  }) => {
    const request = page.request;
    const ryu = await character(request, "ryu");
    const ken = await character(request, "ken");
    const tree = await scan(request, ryu.id, ken.id);
    expect(tree.nodes.length, "read-only 走査の候補が 3 件未満").toBeGreaterThanOrEqual(3);
    const [a, b] = tree.nodes;

    // 相手キャラは画面で選ぶ(選んだ直後の表示を見る)。
    await page.goto(`/punish/search?self=${ryu.id}&guard=just_parry`);
    await page.getByRole("combobox", { name: "相手キャラ" }).click();
    await page.getByRole("option", { name: ken.nameJa }).click();
    await expect(page).toHaveURL(new RegExp(`[?&]opp=${ken.id}(&|$)`));

    // 選び場が出て、ツリー(反撃候補 ・自動判定できない相手技)は出ない。
    await expect(page.getByRole("heading", { name: "相手の技を選ぶ" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("相手の技を選ぶと、確定反撃の候補が出ます。")).toBeVisible();
    await expect(page.getByRole("heading", { name: "反撃候補" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "自動判定できない相手技" })).toHaveCount(0);

    // 技を 2 つ選ぶ(★M55-04: 既定の選び方は「種類で選ぶ」になった。⇒ 「技を指定」へ切り替えてから選ぶ)。
    await page.getByRole("button", { name: "技を指定" }).click();
    await page.locator(`[data-punish-move-option="${a.moveId}"] input[type=checkbox]`).check();
    await page.locator(`[data-punish-move-option="${b.moveId}"] input[type=checkbox]`).check();
    await expect(topRows(page)).toHaveCount(2, { timeout: 15_000 });
    await expect(topRows(page).filter({ hasText: label(a) })).toHaveCount(1);
    await expect(topRows(page).filter({ hasText: label(b) })).toHaveCount(1);
    // 手動確認のセクションも同じ選択で絞る(選んだ 2 つは成立ツリーの技のため、出ない)。
    await expect(page.getByRole("heading", { name: "自動判定できない相手技" })).toHaveCount(0);

    // 選択は URL に残り、再読込で同じ表示。
    const ids = [a.moveId, b.moveId].sort((x, y) => x - y).join(",");
    expect(new URL(page.url()).searchParams.get("moves")).toBe(ids);
    await page.reload();
    await expect(topRows(page)).toHaveCount(2, { timeout: 15_000 });

    // すべての技を出す ⇒ 今の全件。
    await page.getByRole("button", { name: "すべての技を出す" }).click();
    await expect(topRows(page)).toHaveCount(tree.nodes.length);
    if (tree.manualReviewNodes.length > 0) {
      await expect(page.getByRole("heading", { name: "自動判定できない相手技" })).toBeVisible();
    }
    expect(new URL(page.url()).searchParams.get("moves")).toBe("all");

    // 技を絞る ⇒ 選び場へ戻る。
    await page.getByRole("button", { name: "技を絞る" }).click();
    await expect(page.getByRole("heading", { name: "反撃候補" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "相手の技を選ぶ" })).toBeVisible();
  });

  // ★レビュー 中-2: 戻り先の技が今の選択に無いとき、選択に足してから開く(指示書 §4.3)。
  //   ★画面から出発するときは出発の技が選択に入っているため、この経路は「選択の外の目印を持つ URL」でしか起きない
  //   (旧い戻り先 URL ・共有した URL)。⇒ 目印を載せた URL を直に開く。キャンセルで戻った形(registered なし)。
  test("戻り先: 選択に無い相手技の目印で戻ると、選択に足して開き、新規登録のボタンにフォーカスがある", async ({
    page,
  }) => {
    const request = page.request;
    const ryu = await character(request, "ryu");
    const ken = await character(request, "ken");
    const tree = await scan(request, ryu.id, ken.id);
    const [a, b] = tree.nodes;
    const st = b.starters[0];

    await page.goto(
      `/punish/search?self=${ryu.id}&opp=${ken.id}&guard=just_parry&moves=${a.moveId}` +
        `&focusOpp=${b.moveId}&focusStarter=${st.moveId}&focusLane=${st.lane}`,
    );
    const button = starterRow(page, label(b), st).getByRole("button", {
      name: "このコンボを新規登録する",
    });
    await expect(button).toBeVisible({ timeout: 15_000 });
    await expect(button).toBeFocused();
    await expect(topRows(page)).toHaveCount(2);
    const url = new URL(page.url());
    expect(url.searchParams.get("moves")).toBe([a.moveId, b.moveId].sort((x, y) => x - y).join(","));
    expect(url.searchParams.get("focusOpp")).toBeNull();
  });

  test("新規登録 → キャンセルで戻ると、選択(選んだ技だけの表示)を保つ", async ({ page }) => {
    const request = page.request;
    const ryu = await character(request, "ryu");
    const ken = await character(request, "ken");
    const tree = await scan(request, ryu.id, ken.id);
    const b = tree.nodes[1];
    const st = b.starters[0];

    await page.goto(`/punish/search?self=${ryu.id}&opp=${ken.id}&guard=just_parry&moves=${b.moveId}`);
    await expect(topRows(page)).toHaveCount(1, { timeout: 15_000 });
    await topRows(page).first().getByLabel("expand").first().click();
    const row = starterRow(page, label(b), st);
    await row.getByLabel("expand").click();
    await row.getByRole("button", { name: "このコンボを新規登録する" }).click();
    await expect(page).toHaveURL(/\/combos\/new\?character=\d+/);
    await page.getByRole("button", { name: "キャンセル" }).click();

    await expect(page).toHaveURL(
      new RegExp(`/punish/search\\?self=${ryu.id}&opp=${ken.id}&guard=just_parry&moves=${b.moveId}$`),
    );
    await expect(topRows(page)).toHaveCount(1, { timeout: 15_000 });
    await expect(
      starterRow(page, label(b), st).getByRole("button", { name: "このコンボを新規登録する" }),
    ).toBeFocused();
  });
});
