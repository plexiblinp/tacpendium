import { test, expect, type Page } from "@playwright/test";
import { minimalDraftSteps } from "./support/draft-combo";

// M47-04: セットプレイ自動提案の「繋ぎだけ」(A4)と安全飛び(A5)の E2E。
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態を仮定しないこと。ryu の安全飛びの値はマイグレ 000010 が入れる(43/42/41)。

async function ryuCharacterId(page: Page): Promise<number> {
  const res = await page.request.get("/api/games/1/characters");
  expect(res.ok()).toBeTruthy();
  const chars = (await res.json()).items as Array<{ id: number; code: string }>;
  const ryu = chars.find((c) => c.code === "ryu");
  if (!ryu) throw new Error("seed に ryu が見つからない(配布クリーン前提崩れ)");
  return ryu.id;
}

async function moveIdByCode(page: Page, characterId: number, code: string): Promise<number> {
  const res = await page.request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok()).toBeTruthy();
  const moves = (await res.json()).items as Array<{ id: number; code: string }>;
  const m = moves.find((x) => x.code === code);
  if (!m) throw new Error(`seed に ${code} が見つからない`);
  return m.id;
}

async function createCombo(page: Page, characterId: number, ka: number, memo: string): Promise<number> {
  const res = await page.request.post("/api/combos", {
    data: { characterId, isDraft: true, memo, steps: minimalDraftSteps(), knockdownAdvantage: ka },
  });
  expect(res.ok(), `combo 作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()).id as number;
}

async function savedStepMoveIds(page: Page, comboId: number): Promise<number[]> {
  const comboRes = await page.request.get(`/api/combos/${comboId}`);
  const setups = ((await comboRes.json()).setups ?? []) as Array<{ id: number }>;
  expect(setups.length).toBe(1);
  const setupRes = await page.request.get(`/api/setups/${setups[0].id}`);
  expect(setupRes.ok()).toBeTruthy();
  const steps = (await setupRes.json()).steps as Array<{ stepOrder: number; moveId: number }>;
  return [...steps].sort((a, b) => a.stepOrder - b.stepOrder).map((s) => s.moveId);
}

test.describe("M47-04 繋ぎだけ・安全飛び", () => {
  test.beforeEach(async ({ page }) => {
    const res = await page.request.put("/api/config", { data: {} });
    expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  });

  test("A4: 残す有利を指定して繋ぎだけの提案を出し、採用して保存できる", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 40, `e2e-m47-04-a-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);
    await expect(page.getByTestId("setplay-section")).toBeVisible();

    await page.getByTestId("setplay-mode-filler").click();
    await expect(page.getByTestId("setplay-type-fieldset")).toHaveCount(0);
    await page.getByTestId("setplay-filler-remain").fill("10");
    await page.getByTestId("setplay-generate").click();

    await expect(page.getByTestId("setplay-row").first()).toBeVisible();
    await expect(page.getByTestId("setplay-frame-label").first()).toHaveText("残り10F");

    const sug = await page.request.get(`/api/combos/${comboId}/setplay-suggestions?mode=filler&remain=10`);
    expect(sug.ok()).toBeTruthy();
    const body = await sug.json();
    expect(body.items.length).toBeGreaterThan(0);
    for (const it of body.items as Array<{ steps: Array<{ role: string }>; remain: number }>) {
      expect(it.remain).toBe(10);
      expect(it.steps.every((s) => s.role !== "target")).toBeTruthy();
    }

    await page.getByTestId("setplay-adopt").first().click();
    await expect(page.getByLabel("セットプレイ名")).toHaveValue(/残り10F$/);
    await page.getByTestId("setplay-adopt-save").click();
    await expect(page.getByTestId("setplay-adopted").first()).toBeVisible();

    const firstRowMoveIds = (body.items[0].steps as Array<{ moveId: number }>).map((s) => s.moveId);
    expect(await savedStepMoveIds(page, comboId)).toEqual(firstRowMoveIds);
  });

  test("A4: 残す有利が有利フレーム以上なら理由を出して 0 件", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 40, `e2e-m47-04-b-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);

    await page.getByTestId("setplay-mode-filler").click();
    await page.getByTestId("setplay-filler-remain").fill("40");
    await expect(page.getByTestId("setplay-filler-remain-hint")).toBeVisible();
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-empty")).toContainText("繋ぎを置けません");
    await expect(page.getByTestId("setplay-row")).toHaveCount(0);
  });

  test("追補: ボタン名は「有利調整」。欄をクリックしてそのまま打つと置き換わり、空欄では押せない", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    // KA 81 − 63 = 18＝リュウの立ち弱K の全体フレーム(提案が 1 件以上出る)。
    const comboId = await createCombo(page, characterId, 81, `e2e-m47-04-d-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);

    await expect(page.getByTestId("setplay-mode-filler")).toHaveText("有利調整");
    await page.getByTestId("setplay-mode-filler").click();
    const input = page.getByTestId("setplay-filler-remain");
    await expect(input).toHaveValue("4");
    await input.click();
    await page.keyboard.type("63");
    await expect(input).toHaveValue("63");

    await input.fill("");
    await expect(input).toHaveValue("");
    await expect(page.getByTestId("setplay-generate")).toBeDisabled();
    await expect(page.getByTestId("setplay-filler-remain-required")).toBeVisible();

    await input.click();
    await page.keyboard.type("63");
    await expect(page.getByTestId("setplay-generate")).toBeEnabled();
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-frame-label").first()).toHaveText("残り63F");
  });

  test("追補②③: 重ねる持続の位置・空振りの位置の欄もクリックしてそのまま打つと置き換わり、空欄では押せない。空振りの位置の 5〜1 は注記が出る", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 40, `e2e-m47-04-e-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);

    const nMin = page.getByLabel("重ねる持続の位置 最小");
    await expect(nMin).toHaveValue("1");
    await nMin.click();
    await page.keyboard.type("3");
    await expect(nMin).toHaveValue("3");
    await nMin.fill("");
    await expect(nMin).toHaveValue("");
    await expect(page.getByTestId("setplay-generate")).toBeDisabled();
    await expect(page.getByTestId("setplay-n-min-invalid")).toBeVisible();
    await nMin.click();
    await page.keyboard.type("1");
    await expect(page.getByTestId("setplay-generate")).toBeEnabled();

    await page.getByTestId("setplay-mode-gap").click();
    const gMax = page.getByLabel("空振りの位置 最大");
    await expect(gMax).toHaveValue("13");
    await gMax.click();
    await page.keyboard.type("9");
    await expect(gMax).toHaveValue("9");
    await gMax.fill("");
    await expect(page.getByTestId("setplay-generate")).toBeDisabled();
    await expect(page.getByTestId("setplay-gap-range-invalid")).toBeVisible();
    await gMax.click();
    await page.keyboard.type("1");
    const gMin = page.getByLabel("空振りの位置 最小");
    await gMin.click();
    await page.keyboard.type("5");
    await expect(page.getByTestId("setplay-gap-max-hint")).toBeVisible();
    await expect(page.getByTestId("setplay-generate")).toBeDisabled(); // 追補④: 最小 > 最大は押せない
    await gMin.fill("1"); // 既にフォーカスのある欄のクリックは全選択しない(フォーカスの移動で選ぶ)ため fill で直す
    await gMax.click();
    await page.keyboard.type("13");
    await expect(page.getByTestId("setplay-gap-max-hint")).toHaveCount(0);
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-row").first()).toBeVisible();
  });

  test("A5: 5F 安全飛びのボタンで提案を出し、ジャンプの技を選んで「繋ぎ ＞ 前ジャンプ ＞ 技」で保存する", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 60, `e2e-m47-04-c-${Date.now()}`);
    const jumpForwardId = await moveIdByCode(page, characterId, "jump_forward");
    const jumpHeavyKickId = await moveIdByCode(page, characterId, "jumping_heavy_kick");
    await page.goto(`/combos/${comboId}`);

    await page.getByTestId("setplay-mode-filler").click();
    const f5 = page.getByTestId("setplay-safe-jump-f5");
    await expect(f5).toContainText("+42");
    await expect(page.getByTestId("setplay-safe-jump-f6")).toContainText("+41");
    await expect(page.getByTestId("setplay-safe-jump-true")).toContainText("+43");
    await f5.click();

    await expect(page.getByTestId("setplay-filler-remain")).toHaveValue("42");
    await expect(page.getByTestId("setplay-row").first()).toBeVisible();
    await expect(page.getByTestId("setplay-frame-label").first()).toContainText("5F安全飛び");

    const sug = await page.request.get(`/api/combos/${comboId}/setplay-suggestions?mode=filler&remain=42`);
    const fillerIds = ((await sug.json()).items[0].steps as Array<{ moveId: number }>).map((s) => s.moveId);

    await page.getByTestId("setplay-adopt").first().click();
    const select = page.getByTestId("setplay-safe-jump-attack");
    await expect(select).toBeVisible();
    await select.selectOption(String(jumpHeavyKickId));
    await expect(page.getByLabel("セットプレイ名")).toHaveValue(/^5F安全飛び /);
    await page.getByTestId("setplay-adopt-save").click();

    await expect(select).toHaveCount(0);
    expect(await savedStepMoveIds(page, comboId)).toEqual([...fillerIds, jumpForwardId, jumpHeavyKickId]);
  });
});
