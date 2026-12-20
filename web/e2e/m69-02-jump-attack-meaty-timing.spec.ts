import { test, expect, type Page } from "@playwright/test";
import { openSetplaySuggestion } from "./support/setplay-fold";
import { ryuCharacterId } from "./support/character";
import { createCombo } from "./support/setplay-api";

// M69-02: ジャンプ攻撃を重ねる技にするときは、前ジャンプの全体から当たる瞬間を数え(前ジャンプの最後のフレームで当てる)、
// 行には前ジャンプを表記用親として出す。汚連携では、自動列挙でも名指しでも当てる技にしない。
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される(seed 済みの使い捨て DB。dev には影響しない)。
//       リュウの前ジャンプの全体は 43(seed)。KA 60 ⇒ 繋ぎの合計は 60 + 1 − 43 = 18。

interface MoveRow {
  id: number;
  code: string;
  category: string;
  isAerial: boolean;
}

type Step = { moveId: number; code: string; role: string; counted: boolean };
type Item = { steps: Step[]; n: number; s: number; landing: number };

async function ryuMoves(page: Page, characterId: number): Promise<Map<string, MoveRow>> {
  const res = await page.request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok()).toBeTruthy();
  const moves = (await res.json()).items as MoveRow[];
  return new Map(moves.map((m) => [m.code, m]));
}

function targetOf(item: Item): Step {
  const t = item.steps.find((s) => s.role === "target");
  if (!t) throw new Error("当てる技の無い行");
  return t;
}

test.describe("M69-02 ジャンプ攻撃を着地の直前で当てる", () => {
  test.beforeEach(async ({ page }) => {
    const res = await page.request.put("/api/config", { data: {} });
    expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  });

  test("重ねる: ジャンプ弱P を指定すると、どの行も「… ＞ 前ジャンプ ＞ ジャンプ弱P」で起き上がりに持続 1F 目で当たる", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const moves = await ryuMoves(page, characterId);
    const jlp = moves.get("jumping_light_punch") as MoveRow;
    const comboId = await createCombo(page, characterId, 60, `e2e-m69-02-meaty-${Date.now()}`);

    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page);
    await page.getByTestId("setplay-target-mode-move").click();
    await page.getByTestId("setplay-picker-move").selectOption(String(jlp.id));
    const resPromise = page.waitForResponse((r) => r.url().includes("/setplay-suggestions?"));
    await page.getByTestId("setplay-generate").click();
    const body = (await (await resPromise).json()) as { items: Item[] };
    expect(body.items.length, "ジャンプ弱P を当てる行が出る").toBeGreaterThan(0);

    for (const item of body.items) {
      const n = item.steps.length;
      expect(item.steps[n - 1].code).toBe("jumping_light_punch");
      // 前ジャンプは当てる技の直前に表記用親(計上ゼロ)として出る。
      expect(item.steps[n - 2]).toMatchObject({ code: "jump_forward", role: "parent", counted: false });
      // 起き上がり(KA + 1 = 61)に持続 1F 目で当たる。
      expect(item.n).toBe(1);
      expect(item.s).toBe(61);
      expect(item.landing).toBe(61);
    }
    const row = page.getByTestId("setplay-row").first();
    await expect(row).toContainText("前ジャンプ");
    await expect(row.getByTestId("setplay-frame-label")).toHaveText("持続1F目ヒット");
  });

  test("汚連携: 自動列挙にも名指しにもジャンプ攻撃は出ない(地上の技は出る)", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const moves = await ryuMoves(page, characterId);
    const comboId = await createCombo(page, characterId, 60, `e2e-m69-02-gap-${Date.now()}`);
    const isJump = (item: Item) => {
      const t = [...moves.values()].find((m) => m.id === targetOf(item).moveId);
      return t?.category === "normal" && t.isAerial;
    };

    // 自動列挙(画面と同じ問い合わせ。全行を取って確かめる)。
    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page);
    await page.getByTestId("setplay-mode-gap").click();
    const autoPromise = page.waitForResponse((r) => r.url().includes("/setplay-suggestions?"));
    await page.getByTestId("setplay-generate").click();
    const autoRes = await autoPromise;
    expect(new URL(autoRes.url()).searchParams.get("mode")).toBe("gap");
    const all = await page.request.get(
      `/api/combos/${comboId}/setplay-suggestions?${new URL(autoRes.url()).searchParams.toString().replace(/limit=\d+/, "limit=3000")}`,
    );
    const autoBody = (await all.json()) as { items: Item[] };
    expect(autoBody.items.length, "汚連携でも地上の技の行は出る").toBeGreaterThan(0);
    expect(autoBody.items.filter(isJump)).toHaveLength(0);

    // 名指し: ジャンプ弱P を指定しても 0 件。
    const jlp = moves.get("jumping_light_punch") as MoveRow;
    const named = await page.request.get(`/api/combos/${comboId}/setplay-suggestions?mode=gap&target_move_id=${jlp.id}`);
    expect(named.ok()).toBeTruthy();
    expect(((await named.json()) as { items: Item[] }).items).toHaveLength(0);
  });
});
