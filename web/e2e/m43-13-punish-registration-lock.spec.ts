import { expect, test, type Page } from "@playwright/test";
import { addRecipeStep, openRecipeTab } from "./support/editor-input";

// M43-13: 確定反撃サーチの成立ツリーの「このコンボを新規登録する」は、選んだ始動技(と移動)を
//   レシピの先頭に固定する。ground＝[始動技] ／ dash＝[前ステップ, 始動技] ／ jump＝[ジャンプ, 始動技]。
// ★流れ＝ツリーから新規登録 → 先頭が固定(鍵の印 ・削除なし)→ 後ろへ足して保存
//   → ツリーの同じ始動技 ・同じレーンの下に登録済みとして出る(照合は starter_move_id)。
// ★候補は read-only の走査(ryu × ken ・ジャストパリィ)から選ぶ。moves への書込みはしない。

type Req = import("@playwright/test").APIRequestContext;
type Starter = {
  moveId: number;
  code: string;
  nameJa?: string;
  lane: string;
  combos: Array<{ comboId: number }>;
};
type ScanTree = {
  nodes: Array<{ moveId: number; code: string; nameJa?: string; starters: Starter[] }>;
};
type Move = { id: number; code: string };

// ★表示ラベルは web/src/locales/ja.json の punish.lane.*(キーの表は web/src/constants/punish.ts の
//   PUNISH_LANE_LABEL_KEYS。M51-02b で日本語の写しの表 PUNISH_LANE_LABELS をやめた)と同じ(e2e は src を import しない)。
const LANE_LABEL: Record<string, string> = {
  ground: "その場",
  dash: "前方ステップ",
  jump: "ジャンプ経由",
};
const LEAD_CODE: Record<string, string | null> = { ground: null, dash: "dash_forward" };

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

async function charId(request: Req, code: string): Promise<number> {
  const res = await request.get("/api/games/1/characters");
  expect(res.ok(), await res.text()).toBeTruthy();
  return ((await res.json()).items as Array<{ id: number; code: string }>).find(
    (c) => c.code === code,
  )!.id;
}

async function moves(request: Req, characterId: number): Promise<Move[]> {
  const res = await request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()).items as Move[];
}

async function scan(request: Req, self: number, opp: number): Promise<ScanTree> {
  const res = await request.get(
    `/api/punish-finder?self_character_id=${self}&opponent_character_id=${opp}&guard_type=just_parry`,
  );
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()) as ScanTree;
}

const label = (m: { code: string; nameJa?: string }) => m.nameJa || m.code;

/** 相手技の行を開き、始動技 ・レーンの行を開いて返す。 */
async function expandStarter(page: Page, opponentLabel: string, starterLabel: string, lane: string) {
  const topList = page
    .getByRole("heading", { name: "反撃候補" })
    .locator("xpath=following-sibling::ul[1]");
  const opponentRow = topList.locator(":scope > li").filter({ hasText: opponentLabel }).first();
  await expect(opponentRow).toBeVisible({ timeout: 15_000 });
  await opponentRow.getByLabel("expand").first().click();
  const starterRow = opponentRow
    .locator(":scope > ul > li")
    .filter({ hasText: starterLabel })
    .filter({ hasText: LANE_LABEL[lane] })
    .first();
  await expect(starterRow).toBeVisible();
  await starterRow.getByLabel("expand").click();
  return starterRow;
}

test.describe("M43-13 確定反撃サーチからの新規登録は先頭の手を固定する", () => {
  const created: number[] = [];

  test.beforeEach(async ({ page }) => {
    await initialize(page.request);
  });

  test.afterAll(async ({ request }) => {
    for (const id of created.splice(0)) {
      await request.delete(`/api/combos/${id}`);
    }
  });

  for (const lane of ["ground", "dash"] as const) {
    test(`${lane}: 先頭が固定 → 後ろへ足して保存 → ツリーの同じ始動技 ・同じレーンの下に出る`, async ({
      page,
    }) => {
      const request = page.request;
      const ryu = await charId(request, "ryu");
      const ken = await charId(request, "ken");
      const tree = await scan(request, ryu, ken);
      let opponent: ScanTree["nodes"][number] | undefined;
      let starter: Starter | undefined;
      for (const node of tree.nodes) {
        const st = node.starters.find((s) => s.lane === lane);
        if (st) {
          opponent = node;
          starter = st;
          break;
        }
      }
      expect(starter, `read-only 走査に ${lane} の始動技が無い`).toBeTruthy();
      const ryuMoves = await moves(request, ryu);
      const leadCode = LEAD_CODE[lane];
      const lead = leadCode ? ryuMoves.find((m) => m.code === leadCode) : undefined;
      const expectedLead = lead ? [lead.id, starter!.moveId] : [starter!.moveId];
      const follow = ryuMoves.find((m) => m.code === "standing_light_punch")!;

      await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=just_parry&moves=all`);
      const starterRow = await expandStarter(page, label(opponent!), label(starter!), lane);
      await starterRow.getByRole("button", { name: "このコンボを新規登録する" }).click();
      await expect(page).toHaveURL(/\/combos\/new\?character=\d+/);

      await page.getByTestId("combo-editor-draft-checkbox").click();
      await openRecipeTab(page);
      const rows = page.getByTestId("step-list-row");
      await expect(rows).toHaveCount(expectedLead.length);
      for (let i = 0; i < expectedLead.length; i++) {
        await expect(rows.nth(i)).toHaveAttribute("data-locked", "true");
        await expect(rows.nth(i).getByTestId("step-list-locked")).toBeVisible();
        await expect(rows.nth(i).getByRole("button", { name: "削除" })).toHaveCount(0);
        await expect(rows.nth(i).getByTestId("step-list-replace")).toHaveCount(0);
      }
      await expect(page.getByTestId("recipe-locked-lead-notice")).toBeVisible();

      await addRecipeStep(page, follow.id);
      await expect(rows).toHaveCount(expectedLead.length + 1);
      await expect(rows.last()).not.toHaveAttribute("data-locked", "true");

      const createResponse = page.waitForResponse(
        (res) => res.url().endsWith("/api/combos") && res.request().method() === "POST",
      );
      await page.getByRole("button", { name: "保存" }).click();
      const createdRes = await createResponse;
      expect(createdRes.ok(), await createdRes.text()).toBeTruthy();
      const comboId = ((await createdRes.json()) as { id: number }).id;
      created.push(comboId);
      // ★保存の後は確定反撃サーチへ戻る(dash では実サーバが VAL-C03 を付けるが、画面が落とすので
      //   警告つきの保存として編集画面に留まらない)。
      await expect(page).toHaveURL(/\/punish\/search\?/);

      // ★保存した始動技は固定の手の始動技(先頭の移動ではない)。
      const combo = (await (await request.get(`/api/combos/${comboId}`)).json()) as {
        starterMoveId?: number;
        steps?: Array<{ moveId?: number }>;
      };
      expect(combo.starterMoveId).toBe(starter!.moveId);
      expect(combo.steps?.map((s) => s.moveId)).toEqual([...expectedLead, follow.id]);

      // ★ツリー(API)の同じ始動技 ・同じレーンのノードに付く。
      const after = await scan(request, ryu, ken);
      const node = after.nodes
        .find((n) => n.moveId === opponent!.moveId)!
        .starters.find((s) => s.moveId === starter!.moveId && s.lane === lane)!;
      expect(node.combos.map((c) => c.comboId)).toContain(comboId);

      // ★画面のツリーでも同じ始動技 ・同じレーンの下に出る。
      await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=just_parry&moves=all`);
      const refreshed = await expandStarter(page, label(opponent!), label(starter!), lane);
      await expect(refreshed.getByText(`コンボ #${comboId}`)).toBeVisible();
    });
  }
});
