import { expect, test, type Page } from "@playwright/test";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// M55-04: 確定反撃サーチの相手の技の選び場を、種類で選べるようにし、確定反撃の無い技を出さない。
//   ・既定の選び方は「種類で選ぶ」。分類をチェックすると、その分類の技の候補が出る。URL は `moves=types:<分類>`
//   ・「技を指定」で選んだ技が、タブを替えて「候補なし」になると選択から外れ、知らせが出る
//   ・`moves=types:…` の URL を開くと同じ状態になる
// ★read-only(走査 ・技の一覧 ・隠した技の一覧を読むだけ)。サーバの状態は書き換えない。

type Req = import("@playwright/test").APIRequestContext;
type ScanTree = {
  nodes: Array<{ moveId: number; code: string; nameJa?: string }>;
  manualReviewNodes: Array<{ moveId: number; code: string; nameJa?: string }>;
};
type Move = { id: number; code: string; category: string; isAerial: boolean; nameJa?: string | null };

// ★値は web/src/features/moves/types.ts の MOVE_CATEGORY_ORDER と web/src/features/punish/moveFilter.ts の
//   PUNISH_MOVE_CATEGORY_OTHER(e2e は src を import しない)。
const MOVE_CATEGORY_ORDER = [
  "normal",
  "unique",
  "target_combo",
  "throw",
  "special",
  "super_art",
  "critical_art",
  "system",
  "drive_impact",
  "rush_variant",
];
const CATEGORY_OTHER = "other";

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

async function scan(request: Req, self: number, opp: number, guard: string): Promise<ScanTree> {
  const res = await request.get(
    `/api/punish-finder?self_character_id=${self}&opponent_character_id=${opp}&guard_type=${guard}`,
  );
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()) as ScanTree;
}

async function movesOf(request: Req, characterId: number): Promise<Move[]> {
  const res = await request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()).items as Move[];
}

async function prunedIds(request: Req, self: number, opp: number, guard: string): Promise<Set<number>> {
  const res = await request.get(`/api/punish-list?self=${self}&guard=${guard}&opp=${opp}`);
  expect(res.ok(), await res.text()).toBeTruthy();
  const body = (await res.json()) as {
    hiddenPrunings: Array<{ opponentMoveId: number; opponentCharacterId: number }>;
  };
  return new Set(body.hiddenPrunings.filter((p) => p.opponentCharacterId === opp).map((p) => p.opponentMoveId));
}

const label = (m: { code: string; nameJa?: string | null }) => m.nameJa || m.code;
const pickCategory = (c: string | undefined) =>
  c != null && MOVE_CATEGORY_ORDER.includes(c) ? c : CATEGORY_OTHER;

function topRows(page: Page) {
  return page
    .getByRole("heading", { name: "反撃候補" })
    .locator("xpath=following-sibling::ul[1]")
    .locator(":scope > li");
}

test.describe("M55-04 確定反撃サーチ: 種類で選ぶ ・候補なしを出さない", () => {
  test.beforeEach(async ({ page }) => {
    await initialize(page.request);
  });

  test("種類で選ぶ(既定)で分類をチェックすると、その分類の技の候補が出て、URL を別のタブで開いても同じ", async ({
    page,
    context,
  }) => {
    const request = page.request;
    const ryu = await character(request, "ryu");
    const ken = await character(request, "ken");
    const tree = await scan(request, ryu.id, ken.id, "just_parry");
    const kenMoves = await movesOf(request, ken.id);
    const categoryById = new Map(kenMoves.map((m) => [m.id, m.category]));
    expect(tree.nodes.length, "read-only 走査の候補が無い").toBeGreaterThan(0);
    const category = pickCategory(categoryById.get(tree.nodes[0].moveId));
    const expectedRows = tree.nodes.filter((n) => pickCategory(categoryById.get(n.moveId)) === category);

    // ----- 種類で選ぶ -----
    await page.goto(`/punish/search?self=${ryu.id}&opp=${ken.id}&guard=just_parry`);
    await expect(page.getByRole("heading", { name: "相手の技を選ぶ" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "種類で選ぶ" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-punish-move-option]")).toHaveCount(0);
    await page.locator(`[data-punish-move-type="${category}"] input[type=checkbox]`).check();
    await expect(topRows(page)).toHaveCount(expectedRows.length, { timeout: 15_000 });
    for (const n of expectedRows) {
      await expect(topRows(page).filter({ hasText: label(n) }).first()).toBeVisible();
    }
    expect(new URL(page.url()).searchParams.get("moves")).toBe(`types:${category}`);

    // ----- 同じ URL を別のタブで開く -----
    const other = await context.newPage();
    await other.goto(page.url());
    await expect(topRows(other)).toHaveCount(expectedRows.length, { timeout: 15_000 });
    await other.getByRole("button", { name: "選び直す" }).click();
    await expect(other.locator(`[data-punish-move-type="${category}"] input[type=checkbox]`)).toBeChecked();
    await other.close();
  });

  test("技を指定で選んだ技が、タブを替えて候補なしになると選択から外れ、知らせが出る(戻しても戻らない)", async ({
    page,
  }) => {
    const request = page.request;
    const ryu = await character(request, "ryu");
    const ken = await character(request, "ken");
    const jp = await scan(request, ryu.id, ken.id, "just_parry");
    const block = await scan(request, ryu.id, ken.id, "block");
    const hiddenOnBlock = await prunedIds(request, ryu.id, ken.id, "block");
    const inBlock = new Set([...block.nodes, ...block.manualReviewNodes].map((n) => n.moveId));
    // ジャストパリィでは候補があり、ガードでは候補が無い(隠した技でもない)技と、ガードでも候補のある技。
    const gone = jp.nodes.find((n) => !inBlock.has(n.moveId) && !hiddenOnBlock.has(n.moveId));
    const kept = jp.nodes.find((n) => block.nodes.some((b) => b.moveId === n.moveId));
    expect(gone, "ジャストパリィだけで確定反撃のある技が無い").toBeTruthy();
    expect(kept, "両方のタブで確定反撃のある技が無い").toBeTruthy();

    await page.goto(`/punish/search?self=${ryu.id}&opp=${ken.id}&guard=just_parry`);
    await expect(page.getByRole("heading", { name: "相手の技を選ぶ" })).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "技を指定" }).click();
    await page.locator(`[data-punish-move-option="${gone!.moveId}"] input[type=checkbox]`).check();
    await page.locator(`[data-punish-move-option="${kept!.moveId}"] input[type=checkbox]`).check();
    await expect(topRows(page)).toHaveCount(2, { timeout: 15_000 });

    // ----- タブを替える -----
    await page.getByRole("tab", { name: "ガード" }).click();
    const notice = page.locator("[data-punish-move-dropped]");
    await expect(notice).toBeVisible({ timeout: 15_000 });
    await expect(notice).toContainText("このタブで確定反撃の無い技を選択から外しました:");
    await expect(notice).toContainText(label(gone!));
    await expect.poll(() => new URL(page.url()).searchParams.get("moves")).toBe(String(kept!.moveId));
    await expect(topRows(page)).toHaveCount(1);

    // ----- 候補なしの技は選び場に出ない -----
    await page.getByRole("button", { name: "選び直す" }).click();
    await expect(page.locator(`[data-punish-move-option="${gone!.moveId}"]`)).toHaveCount(0);
    await expect(page.locator(`[data-punish-move-option="${kept!.moveId}"]`)).toHaveCount(1);

    // ----- タブを戻しても戻らない ・知らせは次の操作で消える -----
    await page.getByRole("tab", { name: "ジャストパリィ" }).click();
    await expect(topRows(page)).toHaveCount(1, { timeout: 15_000 });
    expect(new URL(page.url()).searchParams.get("moves")).toBe(String(kept!.moveId));
    await expect(notice).toHaveCount(0);
  });
});
