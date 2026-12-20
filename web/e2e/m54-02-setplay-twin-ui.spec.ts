import { test, expect, type Page } from "@playwright/test";
import { ryuCharacterId } from "./support/character";
import { openSetplaySuggestion } from "./support/setplay-fold";
import { createCombo } from "./support/setplay-api";

// M54-02: tacpendium-setplay の画面の改善(選び方の切り替え ・区画の並び ・誤りのまとめ ・押せない理由 ・
// 重ねたときの有利 ・条件のリセット)を本体のセットプレイ自動提案へ取り込んだ E2E。
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態を仮定しないこと。ryu の KA 40 で鎖骨割り(collarbone_breaker)を重ねる行が出ることは
//       M19-01 の E2E が確かめている。

interface MoveRow {
  id: number;
  code: string;
  onBlock?: number | null;
  onHit?: number | null;
}

async function moveByCode(page: Page, characterId: number, code: string): Promise<MoveRow> {
  const res = await page.request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok()).toBeTruthy();
  const moves = (await res.json()).items as MoveRow[];
  const m = moves.find((x) => x.code === code);
  if (!m) throw new Error(`seed に ${code} が見つからない`);
  return m;
}

function fmt(v: number): string {
  if (v === 0) return "±0";
  return v > 0 ? `+${v}` : String(v);
}

test.describe("M54-02 セットプレイ自動提案の条件パネル ・結果の行(SP の形の取り込み)", () => {
  test.beforeEach(async ({ page }) => {
    const res = await page.request.put("/api/config", { data: {} });
    expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  });

  test("重ねるモードで「1 つの技を指定」へ切り替えて技を選び、提案を出すと行に重ねたときの有利が出る", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const target = await moveByCode(page, characterId, "collarbone_breaker");
    // 有利の材料(on_block ・on_hit)が seed に在ること(無ければ本テストの前提が崩れている)。
    expect(target.onBlock ?? null, "鎖骨割りの on_block").not.toBeNull();
    expect(target.onHit ?? null, "鎖骨割りの on_hit").not.toBeNull();
    const comboId = await createCombo(page, characterId, 40, `e2e-m54-02-a-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)

    // 既定は「種類で選ぶ」。種別の欄が出て、ピッカーは出ない。
    await expect(page.getByTestId("setplay-target-mode-types")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("setplay-type-fieldset")).toBeVisible();
    await expect(page.getByTestId("setplay-picker-move")).toHaveCount(0);

    // 「1 つの技を指定」へ切り替えると種別の欄は消え、ピッカーだけが出る。技が未選択の間は押せず、理由が出る。
    await page.getByTestId("setplay-target-mode-move").click();
    await expect(page.getByTestId("setplay-type-fieldset")).toHaveCount(0);
    await expect(page.getByTestId("setplay-picker-move")).toBeVisible();
    await expect(page.getByTestId("setplay-generate")).toBeDisabled();
    await expect(page.getByTestId("setplay-blocked-reason-targetMoveRequired")).toBeVisible();

    await page.getByTestId("setplay-picker-move").selectOption(String(target.id));
    await expect(page.getByTestId("setplay-generate")).toBeEnabled();

    const reqPromise = page.waitForRequest((r) => r.url().includes("/setplay-suggestions?"));
    await page.getByTestId("setplay-generate").click();
    const url = new URL((await reqPromise).url());
    expect(url.searchParams.get("target_move_id")).toBe(String(target.id));
    expect(url.searchParams.get("mode")).toBe("meaty");

    const firstRow = page.getByTestId("setplay-row").first();
    await expect(firstRow).toBeVisible();

    // 期待値は API の行(N)と技の一覧(on_block ・on_hit)から組む＝on_block ／ on_hit ＋ N − 1。
    const sug = await page.request.get(
      `/api/combos/${comboId}/setplay-suggestions?${url.searchParams.toString()}`,
    );
    expect(sug.ok()).toBeTruthy();
    const first = (await sug.json()).items[0] as { n: number };
    const block = (target.onBlock as number) + first.n - 1;
    const hit = (target.onHit as number) + first.n - 1;
    await expect(firstRow.getByTestId("setplay-meaty-advantage")).toHaveText(
      `ガード ${fmt(block)} / ヒット ${fmt(hit)}`,
    );
  });

  test("条件をリセットすると、モードは保ったまま条件が既定へ戻り、結果は検索の前へ戻る", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 40, `e2e-m54-02-b-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)

    await page.getByTestId("setplay-mode-gap").click();
    await page.getByLabel("空振りの位置 最小").fill("3");
    await page.getByTestId("setplay-filter-chain-cancel").check();
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-count")).toBeVisible();

    await page.getByTestId("setplay-reset").click();
    await expect(page.getByTestId("setplay-mode-gap")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("空振りの位置 最小")).toHaveValue("1");
    await expect(page.getByTestId("setplay-filter-chain-cancel")).not.toBeChecked();
    await expect(page.getByTestId("setplay-row")).toHaveCount(0);
    await expect(page.getByTestId("setplay-count")).toHaveCount(0);
  });

  test("欄の誤りは「提案を出す」の上にまとめて出て、押すと欄へ移る(欄の直下の表示も残る)", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 40, `e2e-m54-02-c-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)

    await expect(page.getByTestId("setplay-form-errors")).toHaveCount(0);
    const nMin = page.getByLabel("重ねる持続の位置 最小");
    await nMin.fill("");
    await expect(page.getByTestId("setplay-n-min-invalid")).toBeVisible();
    await expect(page.getByTestId("setplay-generate")).toBeDisabled();
    await expect(page.getByTestId("setplay-blocked-reason-fieldErrors")).toBeVisible();
    await page.getByTestId("setplay-reset").focus();
    await page.getByTestId("setplay-form-error-nMinInvalid").click();
    await expect(nMin).toBeFocused();
  });
});
