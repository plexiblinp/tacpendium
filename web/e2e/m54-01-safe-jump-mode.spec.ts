import { test, expect } from "@playwright/test";
import { ryuCharacterId } from "./support/character";
import { openSetplaySuggestion } from "./support/setplay-fold";
import { createCombo, moveIdByCode, savedStepMoveIds } from "./support/setplay-api";

// M54-01: セットプレイ自動提案の安全飛びを、有利調整から分けて 4 つ目のモードにした E2E。
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態を仮定しないこと。ryu の安全飛びの値はマイグレ 000010 が入れる(真 43 ／ 5F 42 ／ 6F 41)。KA 60 で行が出るのは 5F(残り 42F)で確かめてある(M47-04 の E2E)。

test.describe("M54-01 安全飛びのモード", () => {
  test.beforeEach(async ({ page }) => {
    const res = await page.request.put("/api/config", { data: {} });
    expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  });

  test("モードは 4 つで、有利調整の欄には安全飛びのボタンが無い", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 60, `e2e-m54-01-a-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)

    await expect(page.getByTestId("setplay-mode").getByRole("button")).toHaveText([
      "重ねる",
      "汚連携",
      "有利調整",
      "安全飛び",
    ]);
    await page.getByTestId("setplay-mode-filler").click();
    await expect(page.getByTestId("setplay-filler-remain")).toBeVisible();
    await expect(page.getByTestId("setplay-safe-jump")).toHaveCount(0);
    await expect(page.getByTestId("setplay-safe-jump-f5")).toHaveCount(0);
  });

  test("安全飛びのモードで5F を選んで提案を出し、採用すると「繋ぎ ＞ 前ジャンプ」で保存される", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 60, `e2e-m54-01-b-${Date.now()}`);
    const jumpForwardId = await moveIdByCode(page, characterId, "jump_forward");
    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)

    await page.getByTestId("setplay-mode-safe-jump").click();
    // 当てる技の条件と、調整後の有利の欄は出さない(値はキャラで決まる)。
    await expect(page.getByTestId("setplay-type-fieldset")).toHaveCount(0);
    await expect(page.getByTestId("setplay-filler-remain")).toHaveCount(0);
    // 既定は値のある最初の種類(5F)。いったん真を選んでから 5F へ戻す(選び直しが効くこと)。
    const f5 = page.getByTestId("setplay-safe-jump-f5");
    await expect(f5).toContainText("+42");
    await expect(f5).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("setplay-safe-jump-true").click();
    await expect(page.getByTestId("setplay-safe-jump-value")).toContainText("+43F");
    await f5.click();
    await expect(f5).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("setplay-safe-jump-value")).toContainText("+42F");
    // 種類を選んだだけでは提案を出さない(開発者の決定＝指示書 §9.4-2 (b))。
    await expect(page.getByTestId("setplay-row")).toHaveCount(0);

    // 計算への要求は今と同じ(mode=filler&remain=42 ・接近の絞り込みを送らない)。
    const reqPromise = page.waitForRequest((r) => r.url().includes("/setplay-suggestions?"));
    await page.getByTestId("setplay-generate").click();
    const url = new URL((await reqPromise).url());
    expect(url.searchParams.get("mode")).toBe("filler");
    expect(url.searchParams.get("remain")).toBe("42");
    expect(url.searchParams.get("approach_only")).toBeNull();

    await expect(page.getByTestId("setplay-row").first()).toBeVisible();
    await expect(page.getByTestId("setplay-frame-label").first()).toContainText("5F安全飛び");

    const sug = await page.request.get(`/api/combos/${comboId}/setplay-suggestions?mode=filler&remain=42`);
    const fillerIds = ((await sug.json()).items[0].steps as Array<{ moveId: number }>).map((s) => s.moveId);

    await page.getByTestId("setplay-adopt").first().click();
    await expect(page.getByTestId("setplay-safe-jump-attack")).toBeVisible();
    await expect(page.getByLabel("セットプレイ名")).toHaveValue(/^5F安全飛び /);
    await page.getByTestId("setplay-adopt-save").click();

    await expect(page.getByTestId("setplay-safe-jump-attack")).toHaveCount(0);
    expect(await savedStepMoveIds(page, comboId)).toEqual([...fillerIds, jumpForwardId]);
  });

  test("有利調整で安全飛びと同じ値(42)を入れても、行に安全飛びの印は付かない", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 60, `e2e-m54-01-c-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)

    await page.getByTestId("setplay-mode-filler").click();
    await page.getByTestId("setplay-filler-remain").fill("42");
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-row").first()).toBeVisible();
    await expect(page.getByTestId("setplay-frame-label").first()).toHaveText("残り42F");
    await page.getByTestId("setplay-adopt").first().click();
    await expect(page.getByTestId("setplay-safe-jump-attack")).toHaveCount(0);
  });
});
