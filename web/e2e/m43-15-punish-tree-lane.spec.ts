import { expect, test, type Page } from "@playwright/test";
import { addMinimalRecipeStep } from "./support/editor-input";

// M43-15: 確定反撃サーチの改善の束。
// A: 成立ツリーの照合がレーンを区別する＝同じ始動技の「その場」と「前方ステップ」のノードに、
//    同じコンボが出ない([始動技] は その場 だけ ／ [前ステップ, 始動技] は 前方ステップ だけ)。
//    あわせて、もう一方のタブの未採用の PC 版は載らない(API で主張する)。
// B: 手動確認レーンの「登録して採用」から保存して戻ると、その相手技の「登録済みの確定反撃」の
//    保存した行にフォーカスと「今登録しました」の札がある(成立ツリーと同じ戻り方)。
// ★候補は read-only の走査(ryu × ken)から選ぶ。moves への書込みはしない。

type Req = import("@playwright/test").APIRequestContext;
type ComboNode = { comboId: number };
type Starter = { moveId: number; code: string; nameJa?: string; lane: string; combos?: ComboNode[] };
type ScanTree = {
  nodes: Array<{ moveId: number; code: string; nameJa?: string; starters: Starter[] }>;
  manualReviewNodes: Array<{ moveId: number; code: string; nameJa?: string }>;
};
type Move = { id: number; code: string };

// ★表示ラベルは web/src/locales/ja.json の punish.lane.*(キーの表は web/src/constants/punish.ts の
//   PUNISH_LANE_LABEL_KEYS。M51-02b で日本語の写しの表 PUNISH_LANE_LABELS をやめた)と同じ(e2e は src を import しない)。
const LANE_LABEL: Record<string, string> = {
  ground: "その場",
  dash: "前方ステップ",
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

async function scan(request: Req, self: number, opp: number, guard: string): Promise<ScanTree> {
  const res = await request.get(
    `/api/punish-finder?self_character_id=${self}&opponent_character_id=${opp}&guard_type=${guard}`,
  );
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()) as ScanTree;
}

const label = (m: { code: string; nameJa?: string }) => m.nameJa || m.code;

/** 同じ始動技が ground と dash の両方に出る相手技を選ぶ。 */
function pickGroundAndDash(tree: ScanTree): { opponent: ScanTree["nodes"][number]; starter: Starter } {
  for (const node of tree.nodes) {
    for (const st of node.starters.filter((s) => s.lane === "dash")) {
      if (node.starters.some((s) => s.moveId === st.moveId && s.lane === "ground")) {
        return { opponent: node, starter: st };
      }
    }
  }
  throw new Error("read-only 走査に、ground と dash の両方に出る始動技が無い");
}

/** 走査の結果で、相手技 ・始動技 ・レーンのノードに付いたコンボ id。 */
function combosAt(tree: ScanTree, oppMoveId: number, starterMoveId: number, lane: string): number[] {
  const st = tree.nodes
    .find((n) => n.moveId === oppMoveId)
    ?.starters.find((s) => s.moveId === starterMoveId && s.lane === lane);
  expect(st, `ノード ${oppMoveId}:${starterMoveId}:${lane} が無い`).toBeTruthy();
  return (st!.combos ?? []).map((c) => c.comboId);
}

function topList(page: Page) {
  return page.getByRole("heading", { name: "反撃候補" }).locator("xpath=following-sibling::ul[1]");
}

function opponentRow(page: Page, opponentLabel: string) {
  return topList(page).locator(":scope > li").filter({ hasText: opponentLabel }).first();
}

function starterRow(page: Page, opponentLabel: string, starterLabel: string, lane: string) {
  return opponentRow(page, opponentLabel)
    .locator(":scope > ul > li")
    .filter({ hasText: starterLabel })
    .filter({ hasText: LANE_LABEL[lane] })
    .first();
}

test.describe("M43-15 確定反撃サーチの改善の束", () => {
  const created: number[] = [];

  test.beforeEach(async ({ page }) => {
    await initialize(page.request);
  });

  test.afterAll(async ({ request }) => {
    for (const id of created.splice(0)) {
      await request.delete(`/api/combos/${id}`);
    }
  });

  test("A: 同じ始動技の「その場」と「前方ステップ」のノードに同じコンボが出ない", async ({ page }) => {
    const request = page.request;
    const ryu = await charId(request, "ryu");
    const ken = await charId(request, "ken");
    const { opponent, starter } = pickGroundAndDash(await scan(request, ryu, ken, "just_parry"));
    const dashForward = (await moves(request, ryu)).find((m) => m.code === "dash_forward")!;
    expect(dashForward, "ryu.dash_forward が未 seed").toBeTruthy();

    // 仮登録で作る(seed ・他 spec との重複キーの衝突を避ける)。
    const create = async (
      memo: string,
      hitType: string,
      steps: Array<{ stepOrder: number; moveId: number }>,
    ): Promise<number> => {
      const res = await request.post("/api/combos", {
        data: {
          characterId: ryu,
          isDraft: true,
          hitType,
          memo: `e2e-m43-15-${memo}-${Date.now()}`,
          starterMoveId: starter.moveId,
          steps,
        },
      });
      expect(res.ok(), await res.text()).toBeTruthy();
      const id = ((await res.json()) as { id: number }).id;
      created.push(id);
      return id;
    };
    const groundCombo = await create("ground", "just_parry_punish_counter", [
      { stepOrder: 1, moveId: starter.moveId },
    ]);
    const dashCombo = await create("dash", "just_parry_punish_counter", [
      { stepOrder: 1, moveId: dashForward.id },
      { stepOrder: 2, moveId: starter.moveId },
    ]);
    // もう一方のタブ(ガード)の PC 版。未採用なので、ジャストパリィのタブには載らない。
    const otherTabCombo = await create("other-tab", "punish_counter", [
      { stepOrder: 1, moveId: starter.moveId },
    ]);

    // API: レーンごとに、レシピの先頭の形が一致するコンボだけが付く。
    const tree = await scan(request, ryu, ken, "just_parry");
    const ground = combosAt(tree, opponent.moveId, starter.moveId, "ground");
    const dash = combosAt(tree, opponent.moveId, starter.moveId, "dash");
    expect(ground).toContain(groundCombo);
    expect(ground).not.toContain(dashCombo);
    expect(dash).toContain(dashCombo);
    expect(dash).not.toContain(groundCombo);
    expect(ground).not.toContain(otherTabCombo);
    // ★ガードのタブの側(自分のタブの PC 版として出る)は E2E では主張しない——ガードの有利で同じ始動技の
    //   ground のノードが立つ相手技が read-only の走査に在るとは限らず、条件つきの主張は 0 回で黙って通る
    //   (M43-15 レビュー 低-2)。両タブの対称は Go の TestScan_OtherTabPunishCounterHiddenUnlessAdopted が持つ。

    // 画面: 2 つのノードを開き、それぞれの下に自分のレーンのコンボだけがある。
    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=just_parry&moves=all`);
    const opp = opponentRow(page, label(opponent));
    await expect(opp).toBeVisible({ timeout: 15_000 });
    await opp.getByLabel("expand").first().click();
    const groundRow = starterRow(page, label(opponent), label(starter), "ground");
    const dashRow = starterRow(page, label(opponent), label(starter), "dash");
    await groundRow.getByLabel("expand").click();
    await dashRow.getByLabel("expand").click();
    await expect(groundRow.locator(`[data-punish-combo-id="${groundCombo}"]`)).toHaveCount(1);
    await expect(groundRow.locator(`[data-punish-combo-id="${dashCombo}"]`)).toHaveCount(0);
    await expect(dashRow.locator(`[data-punish-combo-id="${dashCombo}"]`)).toHaveCount(1);
    await expect(dashRow.locator(`[data-punish-combo-id="${groundCombo}"]`)).toHaveCount(0);
    await expect(page.locator(`[data-punish-combo-id="${otherTabCombo}"]`)).toHaveCount(0);
  });

  // ★M43-15 レビュー 高-2(開発者の決定＝「ジャンプ経由に出す」): 空中の始動技は jump のノードしか持たない。
  //   ⇒ 前ジャンプを持たずに始動技から始まるレシピ(普段の飛び込みコンボ)も jump の下に出る。
  test("C: 飛び込みコンボ [ジャンプ強K, …] はジャンプ経由のノードに出る", async ({ page }) => {
    const request = page.request;
    const ryu = await charId(request, "ryu");
    const ken = await charId(request, "ken");
    const tree = await scan(request, ryu, ken, "just_parry");
    let found: { oppMoveId: number; starter: Starter } | undefined;
    for (const node of tree.nodes) {
      const st = node.starters.find((s) => s.lane === "jump");
      if (st) {
        found = { oppMoveId: node.moveId, starter: st };
        break;
      }
    }
    expect(found, "read-only 走査に jump の始動技が無い").toBeTruthy();
    const { oppMoveId, starter } = found!;
    const follow = (await moves(request, ryu)).find((m) => m.code === "standing_heavy_punch")!;
    expect(follow, "ryu.standing_heavy_punch が未 seed").toBeTruthy();

    const res = await request.post("/api/combos", {
      data: {
        characterId: ryu,
        isDraft: true,
        hitType: "just_parry_punish_counter",
        memo: `e2e-m43-15-jump-in-${Date.now()}`,
        starterMoveId: starter.moveId,
        steps: [
          { stepOrder: 1, moveId: starter.moveId },
          { stepOrder: 2, moveId: follow.id },
        ],
      },
    });
    expect(res.ok(), await res.text()).toBeTruthy();
    const jumpIn = ((await res.json()) as { id: number }).id;
    created.push(jumpIn);

    const after = await scan(request, ryu, ken, "just_parry");
    expect(combosAt(after, oppMoveId, starter.moveId, "jump")).toContain(jumpIn);
  });

  test("B: 手動確認レーンの「登録して採用」→ 保存で、登録した行にフォーカスと札がある", async ({
    page,
  }) => {
    const request = page.request;
    const ryu = await charId(request, "ryu");
    const ken = await charId(request, "ken");
    const hadoken = (await moves(request, ken)).find((m) => m.code === "hadoken_light");
    expect(hadoken, "ken.hadoken_light が未 seed").toBeTruthy();
    const tree = await scan(request, ryu, ken, "block");
    expect(
      tree.manualReviewNodes.some((n) => n.moveId === hadoken!.id),
      "hadoken_light が手動確認レーンに無い",
    ).toBeTruthy();

    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=block&moves=all`);
    const manualNode = page.locator(`[data-punish-manual-for="${hadoken!.id}"]`);
    await expect(manualNode).toBeVisible({ timeout: 15_000 });
    await manualNode.getByRole("button", { name: "登録して採用" }).click();
    await expect(page).toHaveURL(/\/combos\/new\?character=\d+/);

    await page.getByTestId("combo-editor-draft-checkbox").click();
    await addMinimalRecipeStep(page);
    const createResponse = page.waitForResponse(
      (res) => res.url().endsWith("/api/combos") && res.request().method() === "POST",
    );
    const linkResponse = page.waitForResponse(
      (res) => res.url().endsWith("/api/combo-punishes") && res.request().method() === "POST",
    );
    await page.getByRole("button", { name: "保存" }).click();
    const createdRes = await createResponse;
    expect(createdRes.ok(), await createdRes.text()).toBeTruthy();
    const comboId = ((await createdRes.json()) as { id: number }).id;
    created.push(comboId);
    expect((await linkResponse).status()).toBe(204);

    // ★戻った URL は検索の条件だけ(目印は読んだ後に消える)。
    await expect(page).toHaveURL(
      new RegExp(`/punish/search\\?self=${ryu}&opp=${ken}&guard=block&moves=all$`),
    );
    const row = page
      .locator(`[data-punish-manual-for="${hadoken!.id}"]`)
      .locator(`[data-punish-registered-combo-id="${comboId}"]`);
    await expect(row).toBeVisible({ timeout: 15_000 });
    await expect(row).toBeFocused();
    await expect(row).toBeInViewport();
    await expect(row.getByText("今登録しました")).toBeVisible();

    // ★札は × で消せる。行は残る。
    await row.getByRole("button", { name: "今登録しましたの印を消す" }).click();
    await expect(row.getByText("今登録しました")).toHaveCount(0);
    await expect(row).toBeVisible();
  });

  test("B': 手動確認レーンの「登録して採用」→ キャンセルで、そのボタンにフォーカスがある", async ({
    page,
  }) => {
    const request = page.request;
    const ryu = await charId(request, "ryu");
    const ken = await charId(request, "ken");
    const hadoken = (await moves(request, ken)).find((m) => m.code === "hadoken_light")!;

    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=block&moves=all`);
    const manualNode = page.locator(`[data-punish-manual-for="${hadoken.id}"]`);
    await expect(manualNode).toBeVisible({ timeout: 15_000 });
    await manualNode.getByRole("button", { name: "登録して採用" }).click();
    await expect(page).toHaveURL(/\/combos\/new\?character=\d+/);
    await page.getByRole("button", { name: "キャンセル" }).click();

    await expect(page).toHaveURL(
      new RegExp(`/punish/search\\?self=${ryu}&opp=${ken}&guard=block&moves=all$`),
    );
    const button = page
      .locator(`[data-punish-manual-for="${hadoken.id}"]`)
      .getByRole("button", { name: "登録して採用" });
    await expect(button).toBeFocused({ timeout: 15_000 });
    await expect(page.getByText("今登録しました")).toHaveCount(0);
  });
});
