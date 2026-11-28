import { test, expect, type Locator, type Page } from "@playwright/test";
import { gotoNewComboFor } from "./support/character";
import { addRecipeStep, openRecipeTab, switchEditorTab } from "./support/editor-input";
import { seedLegacyPunish } from "./support/legacy-punish";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// M43-12: ヒット種別「パニッシュカウンター(インパクト、ジャストパリィ反撃)」と、インパクト始動の確定反撃。
//   - 変換: 始動技がドライブインパクトなら、ジャストパリィのタブ → drive_impact_just_parry_punish_counter ／
//     ガードのタブ → drive_impact_punish_counter。ダメージは計算せず写す(drive_impact_manual)
//   - 既存の drive_impact_punish_counter の採用はガードのタブに出る(第 3 セクションから移る)
//   - エディタ: 新しい値は格子の 1 行を丸ごと使い、他の 8 個の大きさを変えない

type Char = { id: number; code: string };
type Move = { id: number; code: string; category: string };
type Req = import("@playwright/test").APIRequestContext;
type ListedCombo = { comboId: number; hitType?: string };
type PunishListResponse = {
  nodes: Array<{ moveId: number; combos: ListedCombo[] }>;
  unclassifiedNodes: Array<{ moveId: number; combos: ListedCombo[] }>;
};

async function chars(request: Req) {
  const res = await request.get("/api/games/1/characters");
  expect(res.ok()).toBeTruthy();
  return (await res.json()).items as Char[];
}

async function movesOf(request: Req, characterId: number) {
  const res = await request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok()).toBeTruthy();
  return (await res.json()).items as Move[];
}

function pickByCode(moves: Move[], code: string): Move {
  const m = moves.find((x) => x.code === code);
  expect(m, `move ${code} not seeded`).toBeTruthy();
  return m!;
}

async function fetchList(request: Req, self: number, guard: string): Promise<PunishListResponse> {
  const res = await request.get(`/api/punish-list?self=${self}&guard=${guard}`);
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()) as PunishListResponse;
}

const idsIn = (nodes: PunishListResponse["nodes"]) =>
  nodes.flatMap((n) => n.combos.map((c) => c.comboId));

async function expandAll(page: Page) {
  await expect(page.getByLabel("expand").first()).toBeVisible({ timeout: 15_000 });
  for (let i = 0; i < 200; i++) {
    const expanders = page.getByLabel("expand");
    if ((await expanders.count()) === 0) return;
    await expanders.first().click();
  }
  throw new Error("expand controls did not converge");
}

function rowForCombo(page: Page, comboId: number) {
  return page.locator("li").filter({ hasText: `コンボ #${comboId}` }).last();
}

type Fixture = { ryu: number; oppMoveId: number; driveImpactId: number };

const createdComboIds: number[] = [];

async function fixture(request: Req, oppCode: string): Promise<Fixture> {
  const cs = await chars(request);
  const ryu = cs.find((x) => x.code === "ryu")!.id;
  const ken = cs.find((x) => x.code === "ken")!.id;
  const opp = pickByCode(await movesOf(request, ken), oppCode);
  const di = pickByCode(await movesOf(request, ryu), "drive_impact");
  expect(di.category).toBe("drive_impact");
  return { ryu, oppMoveId: opp.id, driveImpactId: di.id };
}

async function createCombo(request: Req, f: Fixture, hitType: string, tag: string): Promise<number> {
  const created = await request.post("/api/combos", {
    data: {
      characterId: f.ryu,
      isDraft: true,
      hitType,
      position: "corner_self",
      opponentStance: "standing",
      opponentSize: "standard",
      damage: 1500,
      knockdownAdvantage: 30,
      memo: `e2e-m43-12-${tag}-${Date.now()}`,
      starterMoveId: f.driveImpactId,
      steps: [{ stepOrder: 1, moveId: f.driveImpactId }],
    },
  });
  expect(created.ok(), await created.text()).toBeTruthy();
  const id = (await created.json()).id as number;
  createdComboIds.push(id);
  return id;
}

async function buttonBoxes(group: Locator) {
  return group
    .locator(":scope > button")
    .evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.getAttribute("data-testid"), w: Math.round(r.width), h: Math.round(r.height) };
      }),
    );
}

test.describe("M43-12 インパクト始動の確定反撃", () => {
  test.afterAll(async ({ request }) => {
    for (const id of createdComboIds.splice(0)) {
      await request.delete(`/api/combos/${id}`);
    }
  });

  test.beforeEach(async ({ page }) => {
    const req = page.request;
    const cfg = await (await req.get("/api/config")).json();
    if (!cfg.isInitialized) {
      await req.put("/api/config", {
        data: {
          server: { mode: cfg.server?.mode ?? "local" },
          defaults: {
            characterId: cfg.defaults?.characterId ?? 1,
            presetId: cfg.defaults?.presetId ?? 1,
          },
        },
      });
    }
  });

  test("ジャストパリィのタブで、インパクト始動のコンボを変換 → 新しい値の PC 版ができて採用される", async ({
    page,
  }) => {
    const request = page.request;
    const f = await fixture(request, "hadoken_light");
    const base = await createCombo(request, f, "normal", "jp");
    await seedLegacyPunish(request, { comboId: base, opponentMoveId: f.oppMoveId });

    await page.goto(`/punish/list?self=${f.ryu}&guard=just_parry`);
    await page.getByText(/区分を判定できない反撃/).click();
    await expandAll(page);
    const materializeResponse = page.waitForResponse(
      (res) => res.url().includes(`/api/combos/${base}/materialize`) && res.request().method() === "POST",
    );
    await rowForCombo(page, base)
      .getByRole("button", { name: "パニッシュカウンター版を作る（ジャストパリィ）" })
      .click();
    const response = await materializeResponse;
    expect(response.ok(), await response.text()).toBeTruthy();
    const mat = (await response.json()) as {
      comboId: number;
      alreadyExisted: boolean;
      damageAdded: boolean;
      damageSkipReason?: string;
    };
    expect(mat.alreadyExisted).toBe(false);
    createdComboIds.push(mat.comboId);
    expect(mat.damageAdded).toBe(false);
    expect(mat.damageSkipReason).toBe("drive_impact_manual");
    await expect(
      page.getByText("インパクトの確定反撃は、ダメージを自動で計算しません。"),
    ).toBeVisible();

    const genRes = await request.get(`/api/combos/${mat.comboId}`);
    expect(genRes.ok(), await genRes.text()).toBeTruthy();
    const gen = (await genRes.json()) as { hitType?: string; damage?: number };
    expect(gen.hitType).toBe("drive_impact_just_parry_punish_counter");
    expect(gen.damage).toBe(1500);

    const jp = await fetchList(request, f.ryu, "just_parry");
    const block = await fetchList(request, f.ryu, "block");
    expect(idsIn(jp.nodes), "生成物がジャストパリィのタブに出ない").toContain(mat.comboId);
    expect(idsIn(block.nodes)).not.toContain(mat.comboId);
    expect(idsIn(block.unclassifiedNodes)).not.toContain(mat.comboId);

    await page.goto(`/combos/${mat.comboId}`);
    await expect(
      page.getByText("パニッシュカウンター(インパクト、ジャストパリィ反撃)").first(),
    ).toBeVisible();
  });

  test("ガードのタブで同じ → drive_impact_punish_counter がガードのタブに出る", async ({ page }) => {
    const request = page.request;
    const f = await fixture(request, "hadoken_medium");
    const base = await createCombo(request, f, "normal", "block");
    await seedLegacyPunish(request, { comboId: base, opponentMoveId: f.oppMoveId });

    const res = await request.post(`/api/combos/${base}/materialize`, {
      data: { opponentMoveId: f.oppMoveId, guardType: "block" },
    });
    expect(res.ok(), await res.text()).toBeTruthy();
    const mat = (await res.json()) as { comboId: number; damageSkipReason?: string };
    createdComboIds.push(mat.comboId);
    expect(mat.damageSkipReason).toBe("drive_impact_manual");
    const gen = (await (await request.get(`/api/combos/${mat.comboId}`)).json()) as { hitType?: string };
    expect(gen.hitType).toBe("drive_impact_punish_counter");

    const block = await fetchList(request, f.ryu, "block");
    const jp = await fetchList(request, f.ryu, "just_parry");
    expect(idsIn(block.nodes), "生成物がガードのタブに出ない").toContain(mat.comboId);
    expect(idsIn(jp.nodes)).not.toContain(mat.comboId);
  });

  test("既存の drive_impact_punish_counter の採用はガードのタブに出て、第 3 セクションに出ない", async ({
    page,
  }) => {
    const request = page.request;
    const f = await fixture(request, "hadoken_heavy");
    const di = await createCombo(request, f, "drive_impact_punish_counter", "legacy");
    await seedLegacyPunish(request, { comboId: di, opponentMoveId: f.oppMoveId });

    const block = await fetchList(request, f.ryu, "block");
    const jp = await fetchList(request, f.ryu, "just_parry");
    expect(idsIn(block.nodes)).toContain(di);
    expect(idsIn(block.unclassifiedNodes)).not.toContain(di);
    expect(idsIn(jp.nodes)).not.toContain(di);
    expect(idsIn(jp.unclassifiedNodes)).not.toContain(di);

    const diJP = await createCombo(request, f, "drive_impact_just_parry_punish_counter", "adopt");
    const adopt = await request.post("/api/combo-punishes", {
      data: { comboId: diJP, opponentMoveId: f.oppMoveId },
    });
    expect(adopt.ok(), await adopt.text()).toBeTruthy();
    expect(idsIn((await fetchList(request, f.ryu, "just_parry")).nodes)).toContain(diJP);
  });
});

test.describe("M43-12 手動レーンの「登録して採用」はレシピの始動技でヒット種別を決める", () => {
  const created: number[] = [];

  test.afterAll(async ({ request }) => {
    for (const id of created.splice(0)) {
      await request.delete(`/api/combos/${id}`);
    }
  });

  test("ジャストパリィのタブ: レシピの 1 手目をドライブインパクトにすると新しい値になり、その値で採用される", async ({
    page,
  }) => {
    const request = page.request;
    const f = await fixture(request, "hadoken_light");
    const ken = (await chars(request)).find((c) => c.code === "ken")!.id;
    const scanRes = await request.get(
      `/api/punish-finder?self_character_id=${f.ryu}&opponent_character_id=${ken}&guard_type=just_parry`,
    );
    expect(scanRes.ok(), await scanRes.text()).toBeTruthy();
    const tree = (await scanRes.json()) as {
      manualReviewNodes: Array<{ moveId: number; code: string; nameJa?: string }>;
    };
    const manual = tree.manualReviewNodes.find((n) => n.moveId === f.oppMoveId);
    expect(manual, "hadoken_light が手動確認レーンに無い").toBeTruthy();
    const label = manual!.nameJa || manual!.code;

    await page.goto(`/punish/search?self=${f.ryu}&opp=${ken}&guard=just_parry&moves=all`);
    await page.locator("li").filter({ hasText: label }).last().getByRole("button", { name: "登録して採用" }).click();
    await expect(page).toHaveURL(/\/combos\/new\?character=\d+/);
    await expect(page.getByTestId("combo-editor-hit-type-just_parry_punish_counter")).toBeChecked();

    await page.getByTestId("combo-editor-draft-checkbox").click();
    await openRecipeTab(page);
    await addRecipeStep(page, f.driveImpactId);
    await switchEditorTab(page, "basic");
    const target = page.getByTestId("combo-editor-hit-type-drive_impact_just_parry_punish_counter");
    await expect(target).toBeChecked();
    await expect(target).toBeDisabled();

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

    const combo = (await (await request.get(`/api/combos/${comboId}`)).json()) as { hitType?: string };
    expect(combo.hitType).toBe("drive_impact_just_parry_punish_counter");
    expect(idsIn((await fetchList(request, f.ryu, "just_parry")).nodes)).toContain(comboId);
  });
});

test.describe("M43-12 エディタのヒット種別のボタン", () => {
  for (const vp of [
    { name: "PC", width: 1280, height: 900 },
    { name: "スマホ", width: 390, height: 844 },
  ]) {
    test(`新しい値は 1 行を丸ごと使い、他の 8 個の大きさを変えない(${vp.name} ${vp.width})`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await gotoNewComboFor(page, "ryu");
      const group = page.getByTestId("combo-editor-hit-type");
      const target = page.getByTestId("combo-editor-hit-type-drive_impact_just_parry_punish_counter");
      await expect(target).toContainText("パニッシュカウンター(インパクト、ジャストパリィ反撃)");
      await group.screenshot({ path: testInfo.outputPath(`hit-type-${vp.width}.png`) });

      const groupBox = (await group.boundingBox())!;
      const targetBox = (await target.boundingBox())!;
      expect(Math.abs(targetBox.x - groupBox.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(targetBox.width - groupBox.width)).toBeLessThanOrEqual(1);

      const withNew = (await buttonBoxes(group)).filter((b) => !b.id?.endsWith("drive_impact_just_parry_punish_counter"));
      expect(withNew).toHaveLength(8);
      await target.evaluate((el) => el.remove());
      const withoutNew = await buttonBoxes(group);
      expect(withNew).toEqual(withoutNew);
    });
  }
});
