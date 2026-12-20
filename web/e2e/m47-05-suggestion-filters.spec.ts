import { test, expect, type Page } from "@playwright/test";
import { ryuCharacterId } from "./support/character";
import { openSetplaySuggestion } from "./support/setplay-fold";
import { createCombo } from "./support/setplay-api";

// M47-05: セットプレイ自動提案の絞り込み(接近 ／ ガード時 0F 以上 ／ 連打キャンセル)の E2E。
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態を仮定しないこと。
// ★絞り込みはサーバが掛ける。⇒ 件数表示「全 {total} 件中 …」の total は、絞った後の totalFound と一致する。

type Step = { moveId: number; code: string; role: string };
type Item = { steps: Step[]; n: number };
type SuggestBody = { items: Item[]; totalFound: number };

async function suggest(page: Page, comboId: number, extra: string): Promise<SuggestBody> {
  const res = await page.request.get(
    `/api/combos/${comboId}/setplay-suggestions?limit=3000&target_types=normal,unique,special_projectile${extra}`,
  );
  expect(res.ok(), `提案の取得失敗: ${res.status()}`).toBeTruthy();
  return (await res.json()) as SuggestBody;
}

// 件数表示(ja「全{{total}}件中{{shown}}件を表示」)の total を読む。
async function shownTotal(page: Page): Promise<number> {
  const text = (await page.getByTestId("setplay-count").textContent()) ?? "";
  const m = text.match(/\d[\d,]*/);
  if (!m) throw new Error(`件数表示を読めない: ${text}`);
  return Number(m[0].replace(/,/g, ""));
}

// リュウの固有の接近技(internal/service/setplay/approach.go の辞書の "ryu" 行＝開発者の一覧「弱中強 竜巻旋風脚」)。
const RYU_APPROACH_MOVES = new Set([
  "tatsumaki_senpu_kyaku_light",
  "tatsumaki_senpu_kyaku_medium",
  "tatsumaki_senpu_kyaku_heavy",
]);

const isApproachStep = (s: Step) =>
  s.code === "dash_forward" ||
  s.code === "jump_forward" ||
  s.code.startsWith("rush_") ||
  RYU_APPROACH_MOVES.has(s.code);

test.describe("M47-05 提案の絞り込み", () => {
  test.beforeEach(async ({ page }) => {
    const res = await page.request.put("/api/config", { data: {} });
    expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  });

  test("B: 接近を含む提案だけ——件数が絞った後の総数になり、どの行も接近の手を含む", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 40, `e2e-m47-05-b-${Date.now()}`);

    const off = await suggest(page, comboId, "");
    const on = await suggest(page, comboId, "&approach_only=true");
    expect(on.totalFound).toBeGreaterThan(0);
    expect(on.totalFound).toBeLessThan(off.totalFound);
    for (const it of on.items) {
      expect(it.steps.some(isApproachStep), JSON.stringify(it.steps.map((s) => s.code))).toBeTruthy();
    }

    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)
    await expect(page.getByTestId("setplay-section")).toBeVisible();
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-row").first()).toBeVisible();
    expect(await shownTotal(page)).toBe(off.totalFound);

    await page.getByTestId("setplay-filter-approach").check();
    await page.getByTestId("setplay-generate").click();
    await expect.poll(() => shownTotal(page)).toBe(on.totalFound);
  });

  test("J: ガード時 0F 以上だけ——どの行も on_block + N − 1 ≥ 0 で、重ねるモードにだけ出る", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 40, `e2e-m47-05-j-${Date.now()}`);

    const movesRes = await page.request.get(`/api/moves?character_id=${characterId}`);
    expect(movesRes.ok()).toBeTruthy();
    const onBlock = new Map<number, number | undefined>();
    // M54-04: ジャンプ攻撃(通常技の空中の技 ・特殊技の high_jumping_*)は on_block が NULL でも通す(有利を取れる前提)。
    const jumpAttack = new Set<number>();
    for (const m of (await movesRes.json()).items as Array<{ id: number; code: string; category: string; isAerial: boolean; onBlock?: number }>) {
      onBlock.set(m.id, m.onBlock);
      if ((m.category === "normal" && m.isAerial) || (m.category === "unique" && m.code.startsWith("high_jumping_"))) {
        jumpAttack.add(m.id);
      }
    }

    const off = await suggest(page, comboId, "");
    const on = await suggest(page, comboId, "&block_safe_only=true");
    expect(on.totalFound).toBeGreaterThan(0);
    expect(on.totalFound).toBeLessThan(off.totalFound);
    let nonJumpChecked = 0;
    for (const it of on.items) {
      const target = it.steps.find((s) => s.role === "target");
      if (target && jumpAttack.has(target.moveId)) continue;
      nonJumpChecked++;
      const ob = target ? onBlock.get(target.moveId) : undefined;
      expect(ob, `on_block が NULL の技が出ている: ${target?.code}`).not.toBeUndefined();
      expect((ob as number) + it.n - 1).toBeGreaterThanOrEqual(0);
    }
    // ★ジャンプ攻撃を飛ばしても検査が空振りしないこと(ジャンプ攻撃でない行を 1 行以上見た)。
    expect(nonJumpChecked, "ジャンプ攻撃でない行を見ている").toBeGreaterThan(0);

    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)
    await page.getByTestId("setplay-filter-block-safe").check();
    await page.getByTestId("setplay-generate").click();
    await expect.poll(() => shownTotal(page)).toBe(on.totalFound);

    // 汚連携・有利調整では出さない(開発者の回答＝出さない)。
    await page.getByTestId("setplay-mode-gap").click();
    await expect(page.getByTestId("setplay-filter-block-safe")).toHaveCount(0);
    await page.getByTestId("setplay-mode-filler").click();
    await expect(page.getByTestId("setplay-filter-block-safe")).toHaveCount(0);
    await expect(page.getByTestId("setplay-filter-approach")).toBeVisible();
    await expect(page.getByTestId("setplay-filter-chain-cancel")).toBeVisible();
  });

  test("G: 連打キャンセルを含む提案だけ——件数が絞った後の総数になる", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 40, `e2e-m47-05-g-${Date.now()}`);

    const off = await suggest(page, comboId, "");
    const on = await suggest(page, comboId, "&chain_cancel_only=true");
    expect(on.totalFound).toBeGreaterThan(0);
    expect(on.totalFound).toBeLessThan(off.totalFound);
    // 連打キャンセルの単位はリュウのチェーン員(弱攻撃)が 2 つ以上並ぶ。
    const chain = new Set(["standing_light_punch", "crouching_light_punch", "crouching_light_kick"]);
    for (const it of on.items) {
      const codes = it.steps.map((s) => s.code);
      const adjacent = codes.some((c, i) => i > 0 && chain.has(c) && chain.has(codes[i - 1]));
      expect(adjacent, JSON.stringify(codes)).toBeTruthy();
    }

    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)
    await page.getByTestId("setplay-filter-chain-cancel").check();
    await page.getByTestId("setplay-generate").click();
    await expect.poll(() => shownTotal(page)).toBe(on.totalFound);
  });

  test("安全飛び: ✓ が付いていても接近の絞り込みは掛けない(前ジャンプ自体が接近のため)", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 60, `e2e-m47-05-sj-${Date.now()}`);
    // 5F 安全飛び(KA 60 のリュウ)は繋ぎの残りが 42F。
    const off = await suggest(page, comboId, "&mode=filler&remain=42");
    const on = await suggest(page, comboId, "&mode=filler&remain=42&approach_only=true");
    expect(on.totalFound).toBeLessThan(off.totalFound);

    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)
    // M54-01: 安全飛びは 4 つ目のモードになった。手順を「安全飛びのモード → 5F → 提案を出す」へ直した。
    await page.getByTestId("setplay-mode-safe-jump").click();
    await page.getByTestId("setplay-filter-approach").check();
    await expect(page.getByTestId("setplay-safe-jump-approach-note")).toBeVisible();
    await page.getByTestId("setplay-safe-jump-f5").click();
    await page.getByTestId("setplay-generate").click();
    await expect.poll(() => shownTotal(page)).toBe(off.totalFound);
    await expect(page.getByTestId("setplay-filter-approach")).toBeChecked();
  });

  // D-1052(followup setplay-suggestion-show-more-scroll-reset): 「さらに表示」を押しても、押した位置のまま
  // 下に続きが足される(先頭へ戻らない)。★取得を遅らせ、取得中の状態でも結果が残ることを見る。
  test("さらに表示: 押した位置のまま続きが足され、先頭へ戻らない", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 60, `e2e-m47-05-more-${Date.now()}`);
    expect((await suggest(page, comboId, "")).totalFound).toBeGreaterThan(400);

    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-row")).toHaveCount(200);

    // 2 回目以降の取得(さらに表示)を 800ms 遅らせる。
    let delayed = 0;
    await page.route("**/setplay-suggestions?*", async (route) => {
      if (route.request().url().includes("limit=400")) {
        delayed++;
        await new Promise((r) => setTimeout(r, 800));
      }
      await route.continue();
    });

    const more = page.getByTestId("setplay-show-more");
    await more.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(1000); // 前提: 結果の下の方まで下りている
    const req = page.waitForRequest((r) => r.url().includes("setplay-suggestions") && r.url().includes("limit=400"));
    await more.click();
    await req;
    await page.waitForTimeout(200); // 取得中(遅延の途中)の画面を見る

    // 取得中も、表示済みの行は残る(消えると高さが縮み、スクロールが上へ押し戻される)。
    const midRows = await page.getByTestId("setplay-row").count();
    const midScroll = await page.evaluate(() => window.scrollY);
    expect({ midRows, midScroll: midScroll >= before - 5 }, `取得中 rows=${midRows} scrollY=${midScroll} (押す前 ${before})`).toEqual({
      midRows: 200,
      midScroll: true,
    });

    await expect(page.getByTestId("setplay-row")).toHaveCount(400);
    expect(delayed).toBe(1);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(before - 5);
  });

  // D-1052: 「さらに表示」の取得中も「中断」が出て、押すと従来どおり中断できる(M47-03 の 3 つの入口)。
  test("さらに表示: 取得中は行を残したまま「読み込み中」と「中断」を出し、中断できる", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    const comboId = await createCombo(page, characterId, 60, `e2e-m47-05-more-cancel-${Date.now()}`);
    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-row")).toHaveCount(200);

    await page.route("**/setplay-suggestions?*", async (route) => {
      if (route.request().url().includes("limit=400")) {
        await new Promise((r) => setTimeout(r, 3000));
      }
      await route.continue().catch(() => {}); // 中断で通信が切れた後は続けない
    });
    await page.getByTestId("setplay-show-more").click();
    await expect(page.getByTestId("setplay-loading-more")).toBeVisible();
    await expect(page.getByTestId("setplay-show-more")).toHaveCount(0);
    expect(await page.getByTestId("setplay-row").count()).toBe(200);
    await page.getByTestId("setplay-cancel").click();
    await expect(page.getByTestId("setplay-canceled")).toBeVisible();
    await expect(page.getByTestId("setplay-row")).toHaveCount(0);
  });

  test("0 件: 絞り込みで 0 件になると「絞り込みを外すと…」を出し、外すと戻る", async ({ page }) => {
    const characterId = await ryuCharacterId(page);
    // KA 3: 繋ぎを 1 つも置けない(全体フレームが最小でも 13)ため、接近を含む提案は 0 件になる。
    const comboId = await createCombo(page, characterId, 3, `e2e-m47-05-e-${Date.now()}`);
    expect((await suggest(page, comboId, "")).totalFound).toBeGreaterThan(0);
    expect((await suggest(page, comboId, "&approach_only=true")).totalFound).toBe(0);

    await page.goto(`/combos/${comboId}`);
    await openSetplaySuggestion(page); // M58-01: 自動提案の開閉(閉じていれば開く)
    await page.getByTestId("setplay-filter-approach").check();
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-empty")).toContainText("絞り込みを外す");

    await page.getByTestId("setplay-filter-approach").uncheck();
    await page.getByTestId("setplay-generate").click();
    await expect(page.getByTestId("setplay-row").first()).toBeVisible();
  });
});
