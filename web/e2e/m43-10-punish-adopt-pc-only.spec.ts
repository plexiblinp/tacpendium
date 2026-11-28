import { expect, test, type Page } from "@playwright/test";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// M43-10: 確定反撃の採用は、タブと一致するパニッシュカウンター版だけに限る。
// ガードのタブで、通常版には採用のボタンが無く PC 版を作ると採用される／
// PC 版がすでにあるとき PC 版の行の採用のボタンでその PC 版が採用される／
// 採用の API に通常版を渡すと 400(VAL-C17)。

type Req = import("@playwright/test").APIRequestContext;
type Char = { id: number; code: string };
type ScanTree = {
  nodes: Array<{
    moveId: number;
    code: string;
    nameJa?: string;
    starters: Array<{
      moveId: number;
      code: string;
      nameJa?: string;
      combos: Array<{ comboId: number; hitType?: string; adopted: boolean; hasMaterializedVersion: boolean }>;
    }>;
  }>;
};
type PunishListResponse = {
  nodes: Array<{ moveId: number; combos: Array<{ comboId: number }> }>;
  unclassifiedNodes: Array<{ moveId: number; combos: Array<{ comboId: number }> }>;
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

async function characters(request: Req): Promise<Char[]> {
  const res = await request.get("/api/games/1/characters");
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()).items as Char[];
}

async function scan(request: Req, self: number, opponent: number): Promise<ScanTree> {
  const res = await request.get(
    `/api/punish-finder?self_character_id=${self}&opponent_character_id=${opponent}&guard_type=block`,
  );
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()) as ScanTree;
}

async function list(request: Req, self: number, guard: "block" | "just_parry"): Promise<PunishListResponse> {
  const res = await request.get(`/api/punish-list?self=${self}&guard=${guard}`);
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()) as PunishListResponse;
}

function comboIDs(nodes: PunishListResponse["nodes"]) {
  return nodes.flatMap((node) => node.combos.map((combo) => combo.comboId));
}

function moveLabel(move: { code: string; nameJa?: string }) {
  return move.nameJa || move.code;
}

async function createNormalCombo(request: Req, characterId: number, starterMoveId: number): Promise<number> {
  const res = await request.post("/api/combos", {
    data: {
      characterId,
      isDraft: true,
      hitType: "normal",
      damage: 1000,
      memo: `e2e-m43-10-${Date.now()}`,
      starterMoveId,
      steps: [{ stepOrder: 1, moveId: starterMoveId }],
    },
  });
  expect(res.ok(), await res.text()).toBeTruthy();
  return (await res.json()).id as number;
}

async function openSearchStarter(page: Page, opponentLabel: string, starterLabel: string) {
  const topList = page.getByRole("heading", { name: "反撃候補" }).locator("xpath=following-sibling::ul[1]");
  const opponentRow = topList.locator(":scope > li").filter({ hasText: opponentLabel }).first();
  await expect(opponentRow).toBeVisible({ timeout: 15_000 });
  await opponentRow.getByLabel("expand").first().click();
  const starterRow = opponentRow.locator(":scope > ul > li").filter({ hasText: starterLabel }).first();
  await expect(starterRow).toBeVisible();
  await starterRow.getByLabel("expand").click();
  return starterRow;
}

function comboRow(scope: ReturnType<Page["locator"]>, comboId: number) {
  return scope
    .locator("li")
    .filter({ hasText: new RegExp(`コンボ #${comboId}(?!\\d)`) })
    .last();
}

test.describe("M43-10 確定反撃の採用はタブの PC 版だけ", () => {
  test.beforeEach(async ({ page }) => {
    await initialize(page.request);
  });

  test("ガードのタブ: 通常版は採用できず PC 版を作ると採用される／PC 版の行の採用でその PC 版を採用する", async ({
    page,
  }) => {
    const request = page.request;
    const cs = await characters(request);
    const ryu = cs.find((c) => c.code === "ryu")!.id;
    const ken = cs.find((c) => c.code === "ken")!.id;
    const tree = await scan(request, ryu, ken);
    const candidate = tree.nodes.find((node) => node.starters.length > 0);
    expect(candidate, "ガードのタブの走査に始動技候補が無い").toBeTruthy();
    const starter = candidate!.starters[0];
    const opponentMoveId = candidate!.moveId;
    const base = await createNormalCombo(request, ryu, starter.moveId);

    // ── 採用の API: 通常版は 400(VAL-C17)で、何も書かない ──────────────
    const rejected = await request.post("/api/combo-punishes", {
      data: { comboId: base, opponentMoveId },
    });
    expect(rejected.status()).toBe(400);
    const body = (await rejected.json()) as {
      error: { code: string; details: { validations: { issues: Array<{ code: string; field: string }> } } };
    };
    expect(body.error.code).toBe("validation_failed");
    expect(body.error.details.validations.issues.map((i) => i.code)).toEqual(["VAL-C17"]);
    for (const guard of ["block", "just_parry"] as const) {
      const current = await list(request, ryu, guard);
      expect(comboIDs(current.nodes)).not.toContain(base);
      expect(comboIDs(current.unclassifiedNodes)).not.toContain(base);
    }

    // ── 探す画面: 通常版の行には採用のボタンが無く、PC 版を作るだけ ─────────
    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=block&moves=all`);
    let starterRow = await openSearchStarter(page, moveLabel(candidate!), moveLabel(starter));
    const baseRow = comboRow(starterRow, base);
    await expect(baseRow).toBeVisible();
    await expect(baseRow.getByRole("button", { name: /確定反撃に採用/ })).toHaveCount(0);
    const materialized = page.waitForResponse(
      (res) => res.url().includes(`/api/combos/${base}/materialize`) && res.request().method() === "POST",
    );
    await baseRow.getByRole("button", { name: "パニッシュカウンター版を作る" }).click();
    const matRes = await materialized;
    expect(matRes.ok(), await matRes.text()).toBeTruthy();
    const generated = ((await matRes.json()) as { comboId: number }).comboId;

    // 作った PC 版が採用され、ガードのタブにだけ出る。
    expect(comboIDs((await list(request, ryu, "block")).nodes)).toContain(generated);
    expect(comboIDs((await list(request, ryu, "just_parry")).nodes)).not.toContain(generated);

    // ── PC 版がすでにあるとき: PC 版の行の採用のボタンで、その PC 版を採用する ──
    const removed = await request.delete("/api/combo-punishes", {
      data: { comboId: generated, opponentMoveId },
    });
    expect(removed.status()).toBe(204);
    await page.reload();
    starterRow = await openSearchStarter(page, moveLabel(candidate!), moveLabel(starter));
    const pcRow = comboRow(starterRow, generated);
    await expect(pcRow).toBeVisible();
    const adoptRequest = page.waitForRequest(
      (req) => req.url().endsWith("/api/combo-punishes") && req.method() === "POST",
    );
    await pcRow.getByRole("button", { name: "確定反撃に採用", exact: true }).click();
    expect((await adoptRequest).postDataJSON()).toEqual({ comboId: generated, opponentMoveId });
    await expect(pcRow.getByRole("button", { name: "確定反撃に採用済み", exact: true })).toBeVisible();

    // 基底(変換済みに畳まれた通常版)には、開いても採用のボタンが無い。
    await starterRow.getByText(/変換済み/).click();
    const foldedBase = comboRow(starterRow, base);
    await expect(foldedBase.getByText("PC 版を作成済み")).toBeVisible();
    await expect(foldedBase.getByRole("button", { name: /確定反撃に採用/ })).toHaveCount(0);

    const after = await list(request, ryu, "block");
    expect(comboIDs(after.nodes)).toContain(generated);
    expect(comboIDs(after.nodes)).not.toContain(base);
    expect(comboIDs(after.unclassifiedNodes)).not.toContain(base);
  });
});
