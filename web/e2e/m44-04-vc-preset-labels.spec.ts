import { test, expect, type Page } from "@playwright/test";

import { characterIdOf } from "./support/character";
import { createSetupViaApi, gotoNewComboRecipeFor } from "./support/editor-input";

// M44-04(CHANGE-241): 仮想コントローラの技ボタン・ステップ一覧・上部のレシピ行に、
//   設定の既定のプリセットの表記を出す。
// ★★【追補・2026-09-23 開発者の実機確認】見せ方は次の 3 つである。
//   技ボタン＝技名(公式名)の下に小さく表記(案 A。縦幅は増えてよい)
//   ステップ一覧＝技名の横に小さく表記 ／ 上部のレシピ行＝表記だけ(無い技は技名)
//
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。DB は毎回作り直す seed 済みの使い捨て DB。
//
// ★本 spec は config の既定プリセットを書き換える。⇒ afterAll で元の値へ戻す
//   (`m20-05-recipe-cache-wiring.spec.ts` と同じ作法)。
// ★セットプレイ面のテスト 1 本だけが、仮登録のコンボとセットプレイを API で 1 件ずつ作る
//   (`m24-04` の `createSetupViaApi` と同じ作法。名前に spec 名を入れて他と混ざらないようにする)。
// ★カスタムプリセットを 1 件作るテストがある。⇒ afterEach で**組み込み以外のプリセットを
//   全件消す**(`m20-04` の `deleteCustomPresets` と同じ作法)。自分が作った 1 件だけを消す形に
//   しないのは、途中で落ちて id を取り損ねても残さないためである。★`m20-04` の「上限 8 件」
//   テストとプリセット総数を奪い合わないため(workers=1 のためファイル同士は同時に走らないが、
//   残すと後続の上限テストが 5 件目を作れずに落ちる)。
//
// ★技ボタンは testid で引く(アクセシブルネームは表記に応じて変わるため)。

interface PresetJSON {
  id: number;
  code: string;
  isBuiltin: boolean;
}

let originalPresetId: number;
let officialId: number;
let numericId: number;

async function setDefaultPreset(page: Page, presetId: number) {
  const res = await page.request.put("/api/config", {
    data: { defaults: { presetId } },
  });
  expect(res.ok(), `config 更新失敗: ${res.status()}`).toBeTruthy();
}

// 6 タブのうち、リュウで表記が在る技(numeric・srk の seed)と表記が無い技の代表。
// ★リュウの未分類タブは空である ⇒ 未分類はブランカで見る(下の別テスト)。
const RYU_NUMERIC: Array<{ tab: string; testId: string; alias: string; official: string }> = [
  { tab: "unique", testId: "recipe-direct-collarbone_breaker", alias: "6MP", official: "鎖骨割り" },
  { tab: "special", testId: "recipe-special-family-hadoken", alias: "236P", official: "波動拳" },
  { tab: "special", testId: "recipe-special-family-denjin_charge", alias: "22P", official: "電刃錬気" },
  { tab: "super-art", testId: "recipe-direct-sa1_shinku_hadoken", alias: "236236P (SA1)", official: "SA1 真空波動拳" },
  { tab: "character-state", testId: "recipe-character-state-denjin_charge", alias: "22P", official: "電刃錬気" },
];
// 表記が無い技(＝技名だけ。同じタブで混在する)。
// ★★【2026-09-27・M48-08 / CHANGE-256】派生技も表記の対象になり、被ったら優先の 1 つだけ残るようになった。
//   ⇒ 旧 3 件(上段二連撃 ／ SA2 真波掌撃(Lv1) ／ [電刃錬気]波動拳)は表記を持つようになった。
//   表記の無い技へ付け替えた(Lv2 は Lv1 に、[電刃錬気]OD波動拳 は OD 波動拳に被って負ける)。
//   ★リュウのターゲットコンボは 3 件とも表記を持つため、ターゲットコンボタブの「技名だけ」の例は無くなった。
const RYU_FALLBACK: Array<{ tab: string; testId: string; official: string }> = [
  { tab: "super-art", testId: "recipe-direct-sa2_shin_hashogeki_lv2", official: "SA2 真波掌撃(Lv2)" },
  { tab: "character-state", testId: "recipe-character-state-denjin_charge_od_hadoken", official: "[電刃錬気]OD波動拳" },
];

const TABS = ["unique", "target-combo", "special", "super-art", "unclassified", "character-state"];
const PREFIXES = [
  "recipe-direct-",
  "recipe-target-combo-",
  "recipe-unclassified-",
  "recipe-character-state-",
  "recipe-special-family-",
];

/** 6 タブの技ボタンの testid → { 高さ, 横にはみ出しているか }。★ラッシュ版は対象外。 */
async function buttonBoxes(page: Page): Promise<Record<string, { h: number; overflow: boolean }>> {
  const out: Record<string, { h: number; overflow: boolean }> = {};
  for (const tab of TABS) {
    await page.getByTestId(`recipe-tab-${tab}`).click();
    const rows = await page
      .getByTestId("recipe-controller-root")
      .locator("button[data-testid]")
      .evaluateAll(
        (els, prefixes) =>
          els
            .map((b) => ({
              id: (b as HTMLElement).dataset.testid!,
              h: b.getBoundingClientRect().height,
              overflow: b.scrollWidth > b.clientWidth + 1,
            }))
            .filter((x) => prefixes.some((p) => x.id.startsWith(p))),
        PREFIXES,
      );
    for (const r of rows) out[`${tab}/${r.id}`] = { h: r.h, overflow: r.overflow };
  }
  return out;
}

// ボタンの 1 段目(技名)と 2 段目(表記)。
const mainOf = (page: Page, testId: string) => page.getByTestId(testId).locator("span").nth(0);
const subOf = (page: Page, testId: string) => page.getByTestId(testId).locator("span").nth(1);

test.describe("M44-04 技名 ＋ 既定のプリセットの表記", () => {
  test.beforeAll(async ({ request }) => {
    const cfg = await request.get("/api/config");
    expect(cfg.ok()).toBeTruthy();
    originalPresetId = (await cfg.json()).defaults.presetId as number;
    // ★id を直書きしない(1 / 3 / 5 と欠番がある。`m20-05` と同じ理由)。
    const presets = (await (await request.get("/api/presets")).json()) as PresetJSON[];
    officialId = presets.find((p) => p.code === "official_ja_move")!.id;
    numericId = presets.find((p) => p.code === "numeric")!.id;
  });

  test.afterAll(async ({ request }) => {
    await request.put("/api/config", { data: { defaults: { presetId: originalPresetId } } });
  });

  test.afterEach(async ({ page }) => {
    await setDefaultPreset(page, officialId);
    const presets = (await (await page.request.get("/api/presets")).json()) as PresetJSON[];
    for (const p of presets) {
      if (!p.isBuiltin) await page.request.delete(`/api/presets/${p.id}`);
    }
  });

  test("既定が公式表記なら、技ボタンはいまのまま(技名だけ)", async ({ page }) => {
    await setDefaultPreset(page, officialId);
    await gotoNewComboRecipeFor(page, "ryu");
    for (const r of RYU_NUMERIC) {
      await page.getByTestId(`recipe-tab-${r.tab}`).click();
      await expect(page.getByTestId(r.testId)).toHaveText(r.official);
      await expect(page.getByTestId(r.testId).locator("span")).toHaveCount(1);
    }
  });

  test("★既定を numeric にすると 6 タブの技名の下に表記が出て、表記の無い技は技名だけ", async ({ page }) => {
    await setDefaultPreset(page, numericId);
    await gotoNewComboRecipeFor(page, "ryu");
    for (const r of RYU_NUMERIC) {
      await page.getByTestId(`recipe-tab-${r.tab}`).click();
      await expect(mainOf(page, r.testId)).toHaveText(r.official);
      await expect(subOf(page, r.testId)).toHaveText(r.alias);
      // ★読み上げ名は見える順の「技名 表記」。
      await expect(page.getByTestId(r.testId)).toHaveAttribute("aria-label", `${r.official} ${r.alias}`);
    }
    for (const r of RYU_FALLBACK) {
      await page.getByTestId(`recipe-tab-${r.tab}`).click();
      await expect(page.getByTestId(r.testId)).toHaveText(r.official);
      await expect(page.getByTestId(r.testId).locator("span")).toHaveCount(1);
    }
    // ★対象外: 共通技タブは変わらない。
    await page.getByTestId("recipe-tab-common").click();
    await expect(page.getByTestId("recipe-common-throw_forward")).toHaveText("前投げ");
  });

  test("未分類タブ(ブランカ)にも表記が出る", async ({ page }) => {
    await setDefaultPreset(page, numericId);
    await gotoNewComboRecipeFor(page, "blanka");
    await page.getByTestId("recipe-tab-unclassified").click();
    const buttons = page.locator('[data-testid^="recipe-unclassified-"]');
    await expect(buttons.first()).toBeVisible();
    // ★どの技に表記が在るかは seed が決める。⇒ API の表記と突き合わせる(直書きしない)。
    const blankaId = await characterIdOf(page.request, "blanka");
    const aliases = (await (
      await page.request.get(`/api/presets/${numericId}/aliases?character_id=${blankaId}`)
    ).json()) as Array<{ moveCode: string; aliasText: string }>;
    const byCode = new Map(aliases.map((a) => [a.moveCode, a.aliasText]));
    let withAlias = 0;
    for (const id of await buttons.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid!))) {
      const alias = byCode.get(id.slice("recipe-unclassified-".length));
      if (alias != null) {
        await expect(subOf(page, id)).toHaveText(alias);
        withAlias++;
      }
    }
    expect(withAlias, "ブランカの未分類に表記を持つ技が 1 件も無い(seed の前提崩れ)").toBeGreaterThan(0);
  });

  test("★★押したときに入る技は変わらず、ステップ一覧は技名の横に表記・上部のレシピ行は表記だけ", async ({ page }) => {
    await setDefaultPreset(page, numericId);
    await gotoNewComboRecipeFor(page, "ryu");
    const steps = page.getByTestId("recipe-step-list").locator("li");
    await page.getByTestId("recipe-tab-unique").click();
    await page.getByTestId("recipe-direct-collarbone_breaker").click();
    await page.getByTestId("recipe-tab-special").click();
    await page.getByTestId("recipe-special-family-hadoken").click();
    await page.getByTestId("recipe-special-strength-heavy").click();
    await page.getByTestId("recipe-tab-super-art").click();
    await page.getByTestId("recipe-direct-sa1_shinku_hadoken").click();
    // ★M48-08: 表記の無い技の例を上段二連撃(表記を持つようになった)から SA2 真波掌撃(Lv2)へ付け替えた。
    await page.getByTestId("recipe-direct-sa2_shin_hashogeki_lv2").click();
    await expect(steps).toHaveCount(4);
    // ★入った技は技名で読める(＝押した技が変わっていない)。その横に表記が添えられる。
    const expected = [
      ["鎖骨割り", "6MP"],
      ["強波動拳", "236HP"],
      ["SA1 真空波動拳", "236236P (SA1)"],
      ["SA2 真波掌撃(Lv2)", null],
    ] as const;
    for (const [i, [official, alias]] of expected.entries()) {
      await expect(steps.nth(i)).toContainText(official);
      const aliasEl = steps.nth(i).getByTestId("recipe-step-preset-alias");
      if (alias == null) await expect(aliasEl).toHaveCount(0);
      else await expect(aliasEl).toHaveText(alias);
    }
    // ★上部のレシピ行は表記だけ(表記の無い技は技名)。
    await expect(page.getByTestId("combo-editor-recipe-summary")).toHaveText(
      "6MP > 236HP > 236236P (SA1) > SA2 真波掌撃(Lv2)",
    );
  });

  test("★セットプレイの編集でも、ステップ一覧の技名の横に表記が出る", async ({ page }) => {
    await setDefaultPreset(page, numericId);
    const ryuId = await characterIdOf(page.request, "ryu");
    const moves = (await (await page.request.get(`/api/moves?character_id=${ryuId}`)).json()).items as Array<{
      id: number;
      code: string;
    }>;
    const collar = moves.find((m) => m.code === "collarbone_breaker")!;
    const { setupId } = await createSetupViaApi(page, ryuId, collar.id, "M44-04 追補 セットプレイ面");
    await page.goto(`/setups/${setupId}`);
    const alias = page.getByTestId("recipe-step-preset-alias").first();
    await expect(alias).toHaveText("6MP");
    await expect(alias.locator("xpath=ancestor::li[1]")).toContainText("鎖骨割り");
  });

  test("カスタムプリセットを既定にすると、その表記が出る", async ({ page }) => {
    const created = await page.request.post("/api/presets", {
      data: { basePresetCode: "numeric", name: "M44-04 検証" },
    });
    expect(created.status()).toBe(201);
    const custom = (await created.json()) as PresetJSON;
    const ryuId = await characterIdOf(page.request, "ryu");
    const aliases = (await (
      await page.request.get(`/api/presets/${custom.id}/aliases?character_id=${ryuId}`)
    ).json()) as Array<{ moveId: number; moveCode: string }>;
    const collar = aliases.find((a) => a.moveCode === "collarbone_breaker")!;
    const put = await page.request.put(`/api/presets/${custom.id}`, {
      data: { aliases: [{ moveId: collar.moveId, aliasText: "前中P" }] },
    });
    expect(put.ok(), `カスタム表記の更新失敗: ${put.status()}`).toBeTruthy();

    await setDefaultPreset(page, custom.id);
    await gotoNewComboRecipeFor(page, "ryu");
    await page.getByTestId("recipe-tab-unique").click();
    await expect(subOf(page, "recipe-direct-collarbone_breaker")).toHaveText("前中P");
    // ★書き換えていない技は、コピー元(numeric)の表記のまま。
    await expect(subOf(page, "recipe-direct-solar_plexus_strike")).toHaveText("6HP");
  });

  for (const width of [1280, 390]) {
    // ★縦幅は増えてよい(開発者・追補)。⇒ 高さは記録だけ取り、主張するのは「横にはみ出さない」。
    test(`★表記を添えても横にはみ出さない(幅 ${width})・高さの記録`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const measured: Record<string, Record<string, { h: number; overflow: boolean }>> = {};
      for (const [key, id] of [["official", officialId], ["numeric", numericId]] as const) {
        await setDefaultPreset(page, id);
        await gotoNewComboRecipeFor(page, "ryu");
        measured[key] = await buttonBoxes(page);
      }
      const keys = Object.keys(measured.official);
      expect(Object.keys(measured.numeric).sort()).toEqual([...keys].sort());
      for (const k of keys) {
        expect(measured.numeric[k].overflow, `${k} が横にはみ出している`).toBe(false);
      }
      const sum = (m: Record<string, { h: number }>) => Object.values(m).reduce((a, b) => a + b.h, 0);
      console.log(`[M44-04 追補 高さ 幅${width}] 合計 official=${sum(measured.official)} numeric=${sum(measured.numeric)}`);
      for (const k of keys) {
        if (Math.abs(measured.numeric[k].h - measured.official[k].h) > 0.5) {
          console.log(`  ${k}: ${measured.official[k].h} → ${measured.numeric[k].h}`);
        }
      }
    });
  }
});
