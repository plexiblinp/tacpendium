import { test, expect, type Page } from "@playwright/test";
import { seedLegacyPunish } from "./support/legacy-punish";

// M43-09: ジャストパリィのタブの変換を、ジャストパリィのパニッシュカウンターとして生成する。
//
// ★着手前は、区分を判定できない反撃(両タブに同じ内容で出る)の「パニッシュカウンター版を作る」を
//   ジャストパリィのタブで押しても、hit_type=punish_counter(ガード)で生成され、ガードのタブに出ていた
//   (開発者の手動確認 2026-10-13)。
// ★開発者の決定(D-1143 ・Plan の回答)＝ジャストパリィは just_parry_punish_counter で生成し、
//   ダメージは計算せず生成元の値を写す。ボタンの文言はジャストパリィだけ種別を付ける。
//
// 決定論性のため、マイリストの母集合 combo_punishes を API で直接用意する(m18-03b と同じ)。

type Char = { id: number; code: string };
type Move = { id: number; code: string; category: string };
type Req = import("@playwright/test").APIRequestContext;
type ListedCombo = {
  comboId: number;
  hitType?: string;
  materializedFromComboId?: number;
  hasMaterializedVersion?: boolean;
};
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

// 開いて新しい子が現れるツリーにも対応して、現在の expand を先頭から順に開く(m18-03c と同じ)。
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

test.describe("M43-09 ジャストパリィのタブの変換", () => {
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

  test("ジャストパリィのタブで変換 → ジャストパリィのタブに出て、ガードのタブに出ない(ダメージは写すだけ)", async ({
    page,
  }) => {
    const request = page.request;
    const cs = await chars(request);
    const ryu = cs.find((x) => x.code === "ryu")!.id;
    const ken = cs.find((x) => x.code === "ken")!.id;
    const opp = pickByCode(await movesOf(request, ken), "hadoken_light");
    const starter = pickByCode(await movesOf(request, ryu), "standing_light_punch");

    // normal の基底(仮登録＝seed ・他 spec とのキー衝突を避ける)を作って採用する。
    const created = await request.post("/api/combos", {
      data: {
        characterId: ryu,
        isDraft: true,
        hitType: "normal",
        position: "corner_self",
        opponentStance: "standing",
        opponentSize: "standard",
        damage: 1000,
        knockdownAdvantage: 30,
        memo: `e2e-m43-09-${Date.now()}`,
        starterMoveId: starter.id,
        steps: [{ stepOrder: 1, moveId: starter.id }],
      },
    });
    expect(created.ok(), await created.text()).toBeTruthy();
    const base = (await created.json()).id as number;
    // ★M43-10: 採用の API は PC 版しか受けない。⇒ 既存の(区分を判定できない)採用は debug の口で作る。
    await seedLegacyPunish(request, { comboId: base, opponentMoveId: opp.id });

    // 区分を判定できない反撃は両タブに出る(着手前と同じ。変えていない)。
    expect(idsIn((await fetchList(request, ryu, "just_parry")).unclassifiedNodes)).toContain(base);
    expect(idsIn((await fetchList(request, ryu, "block")).unclassifiedNodes)).toContain(base);

    // ジャストパリィのタブの UI から変換する。
    await page.goto(`/punish/list?self=${ryu}&guard=just_parry`);
    await page.getByText(/区分を判定できない反撃/).click();
    await expandAll(page);
    const materializeResponse = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/combos/${base}/materialize`) && res.request().method() === "POST",
    );
    await rowForCombo(page, base)
      .getByRole("button", { name: "パニッシュカウンター版を作る（ジャストパリィ）" })
      .click();
    const response = await materializeResponse;
    expect(response.ok(), await response.text()).toBeTruthy();
    expect(response.request().postDataJSON()).toMatchObject({
      opponentMoveId: opp.id,
      guardType: "just_parry",
    });
    const mat = (await response.json()) as {
      comboId: number;
      alreadyExisted: boolean;
      damageAdded: boolean;
      damageSkipReason?: string;
    };
    expect(mat.alreadyExisted).toBe(false);
    expect(mat.damageAdded, "ジャストパリィは計算しない").toBe(false);
    expect(mat.damageSkipReason).toBe("just_parry_manual");
    const gen = mat.comboId;

    // 計算しないことを説明文で伝える(印は付けない＝開発者の Plan の回答)。
    await expect(
      page.getByText("ジャストパリィの確定反撃は、ダメージを自動で計算しません。"),
    ).toBeVisible();

    // 生成物: hit_type はジャストパリィのパニッシュカウンター、ダメージは生成元のまま(1000)。
    const genRes = await request.get(`/api/combos/${gen}`);
    expect(genRes.ok(), await genRes.text()).toBeTruthy();
    const genCombo = (await genRes.json()) as { hitType?: string; damage?: number };
    expect(genCombo.hitType).toBe("just_parry_punish_counter");
    expect(genCombo.damage, "生成元のダメージを写すだけ(始動技の加算をしない)").toBe(1000);

    // ジャストパリィのタブに出て、ガードのタブには出ない。基底は両タブの第3セクションから消える。
    const jp = await fetchList(request, ryu, "just_parry");
    const block = await fetchList(request, ryu, "block");
    expect(idsIn(jp.nodes), "生成物がジャストパリィのタブに出ない").toContain(gen);
    expect(idsIn(block.nodes), "生成物がガードのタブに出ている").not.toContain(gen);
    expect(idsIn(block.unclassifiedNodes)).not.toContain(gen);
    expect(idsIn(jp.unclassifiedNodes), "基底が第3セクションに残っている").not.toContain(base);
    // ★基底の採用はタブに依らず外れる(combo_punishes にガードの列は無い＝着手前からの仕組み)。
    //   ⇒ ガードのタブの第3セクションからも消える(レビュー 中-1。これでよいかは開発者の確認待ち)。
    expect(idsIn(block.unclassifiedNodes), "基底がガードのタブの第3セクションに残っている").not.toContain(base);

    // UI: ジャストパリィのタブに出て、ガードのタブに出ない。
    await page.goto(`/punish/list?self=${ryu}&guard=just_parry`);
    await expandAll(page);
    await expect(page.getByText(`コンボ #${gen}`)).toBeVisible({ timeout: 15_000 });

    // ★ガードのタブはこの spec 単独で回すと空になりうる(expand が 1 つも無い)。
    //   ⇒ 一覧の応答を待ってから、在る expand だけを開く。
    const blockLoaded = page.waitForResponse(
      (res) => res.url().includes("/api/punish-list") && res.url().includes("guard=block"),
    );
    await page.goto(`/punish/list?self=${ryu}&guard=block`);
    expect((await blockLoaded).ok()).toBeTruthy();
    for (let i = 0; i < 200 && (await page.getByLabel("expand").count()) > 0; i++) {
      await page.getByLabel("expand").first().click();
    }
    await expect(page.getByText(`コンボ #${gen}`)).toHaveCount(0);
  });

  // ★レビュー 高-1: 「PC 版を作成済み」はタブの区分ごとに判定する。
  //   ⇒ ガード版しか無い基底は、ジャストパリィのタブでは ①(変換できる)に残り、ボタンが出る。
  test("ガード版しか無い基底は、ジャストパリィのタブでは作成済みにならず変換ボタンが出る", async ({ page }) => {
    const request = page.request;
    const cs = await chars(request);
    const ryu = cs.find((x) => x.code === "ryu")!.id;
    const ken = cs.find((x) => x.code === "ken")!.id;
    const kenMoves = await movesOf(request, ken);
    const oppA = pickByCode(kenMoves, "hadoken_light");
    const oppB = pickByCode(kenMoves, "hadoken_medium");
    const starter = pickByCode(await movesOf(request, ryu), "standing_light_punch");

    const created = await request.post("/api/combos", {
      data: {
        characterId: ryu,
        isDraft: true,
        hitType: "normal",
        position: "corner_self",
        opponentStance: "standing",
        opponentSize: "standard",
        damage: 1000,
        knockdownAdvantage: 30,
        memo: `e2e-m43-09-b-${Date.now()}`,
        starterMoveId: starter.id,
        steps: [{ stepOrder: 1, moveId: starter.id }],
      },
    });
    expect(created.ok(), await created.text()).toBeTruthy();
    const base = (await created.json()).id as number;
    // 2 つの相手技に採用し、片方(A)でガード版を作る。B の採用は残る(第3セクションに出続ける)。
    for (const opp of [oppA, oppB]) {
      await seedLegacyPunish(request, { comboId: base, opponentMoveId: opp.id });
    }
    const mat = await request.post(`/api/combos/${base}/materialize`, {
      data: { opponentMoveId: oppA.id, guardType: "block" },
    });
    expect(mat.ok(), await mat.text()).toBeTruthy();

    // ★hasMaterializedVersion は omitempty(false は応答に出ない)。⇒ 基底が在ることを先に確かめ、
    //   フラグは「無ければ false」として比べる。
    const flagIn = (r: PunishListResponse) => {
      const c = r.unclassifiedNodes.flatMap((n) => n.combos).find((x) => x.comboId === base);
      expect(c, "基底が第3セクションに無い(相手技 B の採用が残っているはず)").toBeTruthy();
      return c!.hasMaterializedVersion ?? false;
    };
    expect(flagIn(await fetchList(request, ryu, "block")), "ガードのタブでは作成済み").toBe(true);
    expect(flagIn(await fetchList(request, ryu, "just_parry")), "ジャストパリィのタブでは未作成").toBe(false);

    await page.goto(`/punish/list?self=${ryu}&guard=just_parry`);
    await page.getByText(/区分を判定できない反撃/).click();
    await expandAll(page);
    await expect(
      rowForCombo(page, base).getByRole("button", { name: "パニッシュカウンター版を作る（ジャストパリィ）" }),
    ).toBeVisible();
  });
});
