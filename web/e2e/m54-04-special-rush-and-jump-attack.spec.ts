import { test, expect, type Page } from "@playwright/test";
import { openSetplaySuggestion } from "./support/setplay-fold";
import { ryuCharacterId } from "./support/character";
import { createCombo } from "./support/setplay-api";
import { gotoNewComboRecipeFor } from "./support/editor-input";

// M54-04: セットプレイ自動提案の当てる技に「必殺技のラッシュ版」(種別 special_rush)が入り、ジャンプ攻撃が
// 重ねる技の対象になる(有利の欄は「有利（ジャンプ攻撃）」)ことの E2E。
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態を仮定しないこと。ryu の必殺技のラッシュ版は 000017 が足す(rush_hadoken_light 等)。
// ★撮影は M5404_SHOTS=1 のときだけ(置き場 docs/progress/M54-04-shots/)。

const SHOTS = process.env.M5404_SHOTS === "1" ? "../docs/progress/M54-04-shots" : null;

const WIDTHS = [1280, 390] as const;

interface MoveRow {
  id: number;
  code: string;
  category: string;
  originalMoveId?: number | null;
  isAerial: boolean;
  startup?: number | null;
  total?: number | null;
  onBlock?: number | null;
  onHit?: number | null;
}

type Step = { moveId: number; code: string; role: string };
type Item = { steps: Step[]; n: number };

async function ryuMoves(page: Page, characterId: number): Promise<Map<number, MoveRow>> {
  const res = await page.request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok()).toBeTruthy();
  const moves = (await res.json()).items as MoveRow[];
  return new Map(moves.map((m) => [m.id, m]));
}

function targetOf(item: Item): Step {
  const t = item.steps.find((s) => s.role === "target");
  if (!t) throw new Error("当てる技の無い行");
  return t;
}

/** 種別のチェックを want の集合へ揃える(既定の 3 つを外し、want だけを入れる)。 */
async function selectTypes(page: Page, want: readonly string[]): Promise<void> {
  for (const type of ["normal", "unique", "special_projectile", "special", "throw", "normal_rush", "unique_rush", "special_rush"]) {
    const box = page.getByTestId(`setplay-type-${type}`);
    if (want.includes(type)) await box.check();
    else await box.uncheck();
  }
}

test.describe("M54-04 必殺技のラッシュ版 ・ジャンプ攻撃を当てる技にする", () => {
  test.beforeEach(async ({ page }) => {
    const res = await page.request.put("/api/config", { data: {} });
    expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  });

  for (const width of WIDTHS) {
    test(`幅 ${width}: 種別に「必殺技(ラッシュ)」を選ぶと、必殺技のラッシュ版が当てる技に出る(元技 +11F)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const characterId = await ryuCharacterId(page);
      const moves = await ryuMoves(page, characterId);
      const comboId = await createCombo(page, characterId, 60, `e2e-m54-04-rush-${width}-${Date.now()}`);
      await page.goto(`/combos/${comboId}`);
      await openSetplaySuggestion(page);

      // 既定では選ばれていない(開発者の Plan の回答 §9.4-3)。
      await expect(page.getByTestId("setplay-type-special_rush")).not.toBeChecked();
      await selectTypes(page, ["special_rush"]);

      const resPromise = page.waitForResponse((r) => r.url().includes("/setplay-suggestions?"));
      await page.getByTestId("setplay-generate").click();
      const res = await resPromise;
      expect(new URL(res.url()).searchParams.get("target_types")).toBe("special_rush");
      const body = (await res.json()) as { items: Item[] };
      expect(body.items.length, "必殺技のラッシュ版を当てる行が出る").toBeGreaterThan(0);

      // 当てる技はすべて「元技が必殺技のラッシュ版」で、値は元技の発生 ・全体 +11F。
      for (const item of body.items) {
        const t = moves.get(targetOf(item).moveId);
        expect(t?.category, targetOf(item).code).toBe("rush_variant");
        const orig = t?.originalMoveId != null ? moves.get(t.originalMoveId) : undefined;
        expect(orig?.category, `${t?.code} の元技`).toBe("special");
        expect(t?.startup).toBe((orig?.startup as number) + 11);
        expect(t?.total).toBe((orig?.total as number) + 11);
      }
      await expect(page.getByTestId("setplay-row").first()).toBeVisible();
      await expect(page.getByTestId("setplay-row")).toHaveCount(Math.min(body.items.length, 200));
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/special-rush-${width}.png`, fullPage: false });
    });

    test(`幅 ${width}: ジャンプ攻撃が当てる技に出て、「ガード時 0F 以上だけ」でも残り、有利の欄は「有利（ジャンプ攻撃）」`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const characterId = await ryuCharacterId(page);
      const moves = await ryuMoves(page, characterId);
      const comboId = await createCombo(page, characterId, 60, `e2e-m54-04-jump-${width}-${Date.now()}`);
      const isJump = (item: Item) => {
        const t = moves.get(targetOf(item).moveId);
        return t?.category === "normal" && t.isAerial;
      };

      // (1) 自動列挙: 種別「通常技」＋「ガード時 0F 以上だけ」でジャンプ攻撃を当てる行が出る(画面と同じ問い合わせ)。
      await page.goto(`/combos/${comboId}`);
      await openSetplaySuggestion(page);
      await selectTypes(page, ["normal"]);
      await page.getByTestId("setplay-filter-block-safe").check();
      const autoPromise = page.waitForResponse((r) => r.url().includes("/setplay-suggestions?"));
      await page.getByTestId("setplay-generate").click();
      const autoRes = await autoPromise;
      expect(new URL(autoRes.url()).searchParams.get("block_safe_only")).toBe("true");
      const all = await page.request.get(
        `/api/combos/${comboId}/setplay-suggestions?${new URL(autoRes.url()).searchParams.toString().replace(/limit=\d+/, "limit=3000")}`,
      );
      const autoBody = (await all.json()) as { items: Item[] };
      const jumpItems = autoBody.items.filter(isJump);
      expect(jumpItems.length, "自動列挙 ・ガード時 0F 以上だけでジャンプ攻撃を当てる行が出る").toBeGreaterThan(0);
      const jumpTarget = moves.get(targetOf(jumpItems[0]).moveId) as MoveRow;
      // データの値は空のまま(ジャンプ攻撃の値を書き換えない)。
      expect(jumpTarget.onBlock ?? null).toBeNull();
      expect(jumpTarget.onHit ?? null).toBeNull();

      // (2) 行の有利の欄: その技を「1 つの技を指定」で選ぶと、行に「有利（ジャンプ攻撃）」が出る。
      await page.getByTestId("setplay-target-mode-move").click();
      await page.getByTestId("setplay-picker-move").selectOption(String(jumpTarget.id));
      const resPromise = page.waitForResponse((r) => r.url().includes("/setplay-suggestions?"));
      await page.getByTestId("setplay-generate").click();
      const body = (await (await resPromise).json()) as { items: Item[] };
      expect(body.items.length).toBeGreaterThan(0);
      const row = page.getByTestId("setplay-row").first();
      await expect(row.getByTestId("setplay-meaty-advantage")).toHaveText("有利（ジャンプ攻撃）");
      if (SHOTS) {
        await row.screenshot({ path: `${SHOTS}/jump-attack-row-${width}.png` });
      }
    });
  }
});

test.describe("M54-04 コンボ入力: 必殺技タブのラッシュ版トグル", () => {
  for (const width of WIDTHS) {
    test(`幅 ${width}: トグルを ON にして弱波動拳を押すと、レシピに弱波動拳(ラッシュ)が入る`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await gotoNewComboRecipeFor(page, "ryu");
      const steps = page.locator("ol > li");

      await page.getByTestId("recipe-tab-special").click();
      const toggle = page.getByTestId("recipe-special-rush-toggle");
      await expect(toggle).toBeVisible();
      await page.getByTestId("recipe-special-family-hadoken").click();

      // OFF: 元の技。
      await page.getByTestId("recipe-special-strength-light").click();
      await expect(steps).toHaveCount(1);
      await expect(steps.nth(0)).not.toContainText("ラッシュ");

      // ON: ラッシュ版。
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-checked", "true");
      await page.getByTestId("recipe-special-strength-light").click();
      await expect(steps).toHaveCount(2);
      await expect(steps.nth(1)).toContainText("弱波動拳(ラッシュ)");
      if (SHOTS) await page.getByTestId("recipe-special-panel").screenshot({ path: `${SHOTS}/special-rush-toggle-${width}.png` });
    });
  }
});
