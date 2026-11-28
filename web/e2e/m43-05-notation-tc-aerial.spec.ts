import { test, expect, type Page } from "@playwright/test";

import { gotoNewComboRecipeFor } from "./support/editor-input";

// M43-05(CHANGE-257): ターゲットコンボの表記(numeric `5HP~5HK(TC)` ／ srk `st.HP~st.HK (TC)`)と、
//   空中から出す技の `j.` が、仮想コントローラ ・ステップ一覧 ・上部のレシピ行 ・確定反撃の画面に出る。
//
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// ★本 spec は config の既定プリセット ・相手技の recovery を書き換える。⇒ afterAll で元へ戻す
//   (`m48-08-punish-preset-alias.spec.ts` と同じ作法)。
// ★★対照: 地上の技(波動拳)には `j.` が付かない ／ 既定が公式表記なら技名だけ。

interface PresetJSON {
  id: number;
  code: string;
}
type Char = { id: number; code: string };
type Move = { id: number; code: string };

let originalPresetId: number;
let officialId: number;
let numericId: number;
let srkId: number;

async function setDefaultPreset(page: Page, presetId: number) {
  const res = await page.request.put("/api/config", { data: { defaults: { presetId } } });
  expect(res.ok(), `config 更新失敗: ${res.status()}`).toBeTruthy();
}

// ボタンの 1 段目(技名)と 2 段目(表記)。
const mainOf = (page: Page, testId: string) => page.getByTestId(testId).locator("span").nth(0);
const subOf = (page: Page, testId: string) => page.getByTestId(testId).locator("span").nth(1);

/** ボタンの中身が横にはみ出していないか(長いターゲットコンボの表記)。 */
async function overflows(page: Page, testId: string): Promise<boolean> {
  return page.getByTestId(testId).evaluate((b) => b.scrollWidth > b.clientWidth + 1);
}

// 仮想コントローラの技ボタン(キャラ ・タブ ・testid ・技名 ・numeric ・srk)。
const BUTTONS: Array<{ char: string; tab: string; testId: string; official: string; numeric: string; srk: string }> = [
  // ターゲットコンボ(地上 ・3 段 ・空中)
  {
    char: "ryu",
    tab: "target-combo",
    testId: "recipe-target-combo-high_double_strike",
    official: "上段二連撃",
    numeric: "5HP~5HK(TC)",
    srk: "st.HP~st.HK (TC)",
  },
  {
    char: "ryu",
    tab: "target-combo",
    testId: "recipe-target-combo-fuwa_triple_strike",
    official: "不破三連撃",
    numeric: "5MP~5LK~5HK(TC)",
    srk: "st.MP~st.LK~st.HK (TC)",
  },
  // ★いちばん長い形(4 段)。はみ出さないことを見る。
  {
    char: "kimberly",
    tab: "target-combo",
    testId: "recipe-target-combo-bushin_hellchain",
    official: "武神獄鎖拳",
    numeric: "5LP~5MP~2HP~5HK(TC)",
    srk: "st.LP~st.MP~cr.HP~st.HK (TC)",
  },
  // ★名前に「ジャンプ」を含むが地上のターゲットコンボ(開発者決定・追補①)。`j.` は付かない。
  {
    char: "terry",
    tab: "target-combo",
    testId: "recipe-target-combo-jumping_knee",
    official: "ジャンプニーアタック",
    numeric: "5MP~5MK~5MK(TC)",
    srk: "st.MP~st.MK~st.MK (TC)",
  },
  // 空中の必殺技(★M48-08 までは被りに負けて技名だけだった系統)
  {
    char: "rashid",
    tab: "special",
    testId: "recipe-special-family-arabian_skyhigh",
    official: "アラビアン・スカイハイ",
    numeric: "j.214K",
    srk: "j.214K",
  },
  {
    char: "akuma",
    tab: "special",
    testId: "recipe-special-family-zanku_hadoken",
    official: "斬空波動拳",
    numeric: "j.236P",
    srk: "j.236P",
  },
  // 空中のターゲットコンボ(全段に `j.`)。
  {
    char: "chun_li",
    tab: "target-combo",
    testId: "recipe-target-combo-soaring_eagle_punches",
    official: "鷹嘴連拳",
    numeric: "j.HP~j.HP(TC)",
    srk: "j.HP~j.HP (TC)",
  },
  {
    char: "chun_li",
    tab: "special",
    testId: "recipe-special-family-aerial_hundred_lightning_kicks",
    official: "空中百裂脚",
    numeric: "j.236K",
    srk: "j.236K",
  },
  // ★対照: 地上の必殺技には `j.` が付かない。
  {
    char: "ryu",
    tab: "special",
    testId: "recipe-special-family-hadoken",
    official: "波動拳",
    numeric: "236P",
    srk: "236P",
  },
];

test.describe("M43-05 ターゲットコンボの ~/(TC) と空中の技の j.", () => {
  test.beforeAll(async ({ request }) => {
    const cfg = await request.get("/api/config");
    expect(cfg.ok()).toBeTruthy();
    originalPresetId = (await cfg.json()).defaults.presetId as number;
    // ★id を直書きしない(欠番がある)。
    const presets = (await (await request.get("/api/presets")).json()) as PresetJSON[];
    officialId = presets.find((p) => p.code === "official_ja_move")!.id;
    numericId = presets.find((p) => p.code === "numeric")!.id;
    srkId = presets.find((p) => p.code === "srk")!.id;
  });

  test.afterAll(async ({ request }) => {
    await request.put("/api/config", { data: { defaults: { presetId: originalPresetId } } });
  });

  for (const kind of ["numeric", "srk"] as const) {
    test(`★既定が ${kind} のとき、技ボタンの 2 段目に新しい表記が出て、はみ出さない`, async ({ page }, testInfo) => {
      await setDefaultPreset(page, kind === "numeric" ? numericId : srkId);
      let current = "";
      for (const b of BUTTONS) {
        if (b.char !== current) {
          await gotoNewComboRecipeFor(page, b.char);
          current = b.char;
        }
        await page.getByTestId(`recipe-tab-${b.tab}`).click();
        await expect(mainOf(page, b.testId)).toHaveText(b.official);
        await expect(subOf(page, b.testId)).toHaveText(b[kind]);
        expect(await overflows(page, b.testId), `${b.testId} がはみ出している`).toBe(false);
        if (b.tab === "target-combo") {
          await page.getByTestId("recipe-controller-root").screenshot({
            path: testInfo.outputPath(`${kind}-${b.char}-target-combo.png`),
          });
        }
      }
    });
  }

  test("★ステップ一覧と上部のレシピ行に、ターゲットコンボの表記がそのまま出る(連結子 ` > ` と混ざらない)", async ({
    page,
  }) => {
    await setDefaultPreset(page, numericId);
    await gotoNewComboRecipeFor(page, "ryu");
    await page.getByTestId("recipe-tab-target-combo").click();
    await page.getByTestId("recipe-target-combo-high_double_strike").click();
    await page.getByTestId("recipe-tab-special").click();
    await page.getByTestId("recipe-special-family-hadoken").click();
    await page.getByTestId("recipe-special-strength-light").click();
    const steps = page.getByTestId("recipe-step-list").locator("li");
    await expect(steps).toHaveCount(2);
    await expect(steps.nth(0).getByTestId("recipe-step-preset-alias")).toHaveText("5HP~5HK(TC)");
    await expect(steps.nth(1).getByTestId("recipe-step-preset-alias")).toHaveText("236LP");
    await expect(page.getByTestId("combo-editor-recipe-summary")).toHaveText("5HP~5HK(TC) > 236LP");
  });

  test("★対照: 既定が公式表記なら、ターゲットコンボ ・空中の技のボタンは技名だけ", async ({ page }) => {
    await setDefaultPreset(page, officialId);
    for (const b of BUTTONS.filter((x) => x.char === "ryu" || x.char === "rashid")) {
      await gotoNewComboRecipeFor(page, b.char);
      await page.getByTestId(`recipe-tab-${b.tab}`).click();
      await expect(page.getByTestId(b.testId)).toHaveText(b.official);
      await expect(page.getByTestId(b.testId).locator("span")).toHaveCount(1);
    }
  });

  test.describe("確定反撃の画面", () => {
    // 相手技＝cammy の強キャノンストライク(空中の必殺技 ・numeric `j.214HK`)。
    let ryu: number;
    let cammy: number;
    let oppMoveId: number;
    let originalRecovery: number | null;

    test.beforeAll(async ({ request }) => {
      const cs = (await (await request.get("/api/games/1/characters")).json()).items as Char[];
      ryu = cs.find((c) => c.code === "ryu")!.id;
      cammy = cs.find((c) => c.code === "cammy")!.id;
      const moves = (await (await request.get(`/api/moves?character_id=${cammy}`)).json()).items as Move[];
      oppMoveId = moves.find((m) => m.code === "cannon_strike_heavy")!.id;
      // ★相手技の recovery を 30 に(ジャストパリィ有利＝30 ⇒ サーチの行に出る)。M48-08 と同じ作法。
      const detail = await (await request.get(`/api/moves/${oppMoveId}`)).json();
      originalRecovery = (detail.recovery ?? null) as number | null;
      expect((await request.patch(`/api/moves/${oppMoveId}`, { data: { recovery: 30 } })).ok()).toBeTruthy();
    });

    test.afterAll(async ({ request }) => {
      await request.patch(`/api/moves/${oppMoveId}`, { data: { recovery: originalRecovery } });
    });

    test("サーチ: 相手の空中の必殺技の横に j. 付きの表記が出る", async ({ page }) => {
      await setDefaultPreset(page, numericId);
      await page.goto(`/punish/search?self=${ryu}&opp=${cammy}&guard=just_parry&moves=all`);
      const oppRow = page.getByRole("button").filter({ hasText: "強キャノンストライク" }).filter({ hasText: "有利 +30F" });
      await expect(oppRow).toHaveCount(1);
      await expect(oppRow.getByTestId("punish-move-preset-alias")).toHaveText("j.214HK");
    });
  });
});
