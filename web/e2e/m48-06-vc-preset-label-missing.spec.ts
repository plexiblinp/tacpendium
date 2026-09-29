import { test, expect, type Page } from "@playwright/test";

import { characterIdOf } from "./support/character";
import { gotoNewComboRecipeFor, openRecipeTab } from "./support/editor-input";

// M48-06(CHANGE-252): 仮想コントローラの必殺技タブで、プリセットの表記が 2 段目に出ない系統の再現。
//
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// ★本 spec は config の既定プリセットを書き換え、カスタムプリセットを 1 件作る。
//   ⇒ afterEach で組み込み以外のプリセットを全件消し、afterAll で既定を元へ戻す
//   (`m44-04-vc-preset-labels.spec.ts` と同じ作法。workers=1 のためファイル同士は同時に走らない)。
//
// ★★本 spec は「出ないこと」を主張する。⇒ 同じ画面・同じキャラ・同じプリセットで
//   「表記が出る系統」を対照に置く(`/add_e2e_spec`＝抑止を見る spec には対照実験を添える)。
//
// ★★★【2026-09-27・M48-08 / CHANGE-256】生成の規則が変わった(被ったら全部落とす → 優先の 1 つだけ残す。
//   優先＝派生でない技 → 派生技 → moves.id の小さい順)。⇒ M48-06 が再現した 3 系統
//   (イーグル・スパイク ／ 豪波動拳 ／ 百裂脚)は、被りの相手より先に登録されているため表記が出るようになった。
//   ★表記が出ない側は、被りに負けた相手の系統(アラビアン・スカイハイ ／ 斬空波動拳 ／ 空中百裂脚)へ移った。
//   ⇒ target を負けた側へ、winner を旧 target(いまは表記が出る)へ付け替えた。主張の型(出ない ・対照は出る ・
//   公式なら取得しない ・押した技は変わらない)は変えていない。

interface PresetJSON {
  id: number;
  code: string;
  isBuiltin: boolean;
}

interface Case {
  character: string;
  // target＝被りに負けて表記が出ない系統 ／ winner＝被りに勝って表記が出る系統(旧 M48-06 の target)
  target: { family: string; official: string; variants: string[] };
  winner: { family: string; official: string; alias: string; variants: string[] };
  control: { family: string; official: string; alias: string };
}

const CASES: Case[] = [
  {
    character: "rashid",
    target: {
      family: "arabian_skyhigh",
      official: "アラビアン・スカイハイ",
      variants: ["arabian_skyhigh_light", "arabian_skyhigh_medium", "arabian_skyhigh_heavy", "arabian_skyhigh_od"],
    },
    winner: {
      family: "eagle_spike",
      official: "イーグル・スパイク",
      alias: "214K",
      variants: ["eagle_spike_light", "eagle_spike_medium", "eagle_spike_heavy", "eagle_spike_od"],
    },
    control: { family: "spinning_mixer", official: "スピニング・ミキサー", alias: "236P" },
  },
  {
    character: "akuma",
    target: {
      family: "zanku_hadoken",
      official: "斬空波動拳",
      variants: ["zanku_hadoken_light", "zanku_hadoken_medium", "zanku_hadoken_heavy", "zanku_hadoken_od"],
    },
    winner: {
      family: "gou_hadoken",
      official: "豪波動拳",
      alias: "236P",
      variants: ["gou_hadoken_light", "gou_hadoken_medium", "gou_hadoken_heavy", "gou_hadoken_od"],
    },
    control: { family: "gou_shoryuken", official: "豪昇竜拳", alias: "623P" },
  },
  {
    character: "chun_li",
    target: {
      family: "aerial_hundred_lightning_kicks",
      official: "空中百裂脚",
      variants: [
        "aerial_hundred_lightning_kicks_light",
        "aerial_hundred_lightning_kicks_medium",
        "aerial_hundred_lightning_kicks_heavy",
        "aerial_hundred_lightning_kicks_od",
      ],
    },
    winner: {
      family: "hundred_lightning_kicks",
      official: "百裂脚",
      alias: "236K",
      variants: [
        "hundred_lightning_kicks_light",
        "hundred_lightning_kicks_medium",
        "hundred_lightning_kicks_heavy",
        "hundred_lightning_kicks_od",
      ],
    },
    control: { family: "kikoken", official: "気功拳", alias: "[4]6P" },
  },
];

const RELOADS = 3;

let originalPresetId: number;
let officialId: number;
let numericId: number;
let srkId: number;

async function setDefaultPreset(page: Page, presetId: number) {
  const res = await page.request.put("/api/config", { data: { defaults: { presetId } } });
  expect(res.ok(), `config 更新失敗: ${res.status()}`).toBeTruthy();
}

async function createCustomFromNumeric(page: Page): Promise<number> {
  const created = await page.request.post("/api/presets", {
    data: { basePresetCode: "numeric", name: "M48-06 検証" },
  });
  expect(created.status()).toBe(201);
  return ((await created.json()) as PresetJSON).id;
}

const familyButton = (page: Page, family: string) =>
  page.getByTestId(`recipe-special-family-${family}`);

async function expectTargetAndControl(page: Page, c: Case) {
  const target = familyButton(page, c.target.family);
  const control = familyButton(page, c.control.family);
  await expect(control.locator("span").nth(0)).toHaveText(c.control.official);
  await expect(control.locator("span").nth(1)).toHaveText(c.control.alias);
  await expect(target).toHaveText(c.target.official);
  await expect(target.locator("span")).toHaveCount(1);
  await expect(target).toHaveAttribute("aria-label", c.target.official);
  // ★M48-08: 被りに勝った系統は表記が出る(旧 M48-06 ではここも出なかった)。
  const winner = familyButton(page, c.winner.family);
  await expect(winner.locator("span").nth(0)).toHaveText(c.winner.official);
  await expect(winner.locator("span").nth(1)).toHaveText(c.winner.alias);
}

test.describe("M48-06 必殺技タブで表記が出ない系統(型 B＝プリセットに行が無い)", () => {
  test.beforeAll(async ({ request }) => {
    const cfg = await request.get("/api/config");
    expect(cfg.ok()).toBeTruthy();
    originalPresetId = (await cfg.json()).defaults.presetId as number;
    const presets = (await (await request.get("/api/presets")).json()) as PresetJSON[];
    officialId = presets.find((p) => p.code === "official_ja_move")!.id;
    numericId = presets.find((p) => p.code === "numeric")!.id;
    srkId = presets.find((p) => p.code === "srk")!.id;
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

  for (const presetKind of ["numeric", "srk", "custom"] as const) {
    test(`★既定が ${presetKind} のとき、被りに負けた 3 系統は再読み込みを挟んでも常に技名だけ(勝った側・対照は表記が出る)`, async ({
      page,
    }, testInfo) => {
      const presetId =
        presetKind === "numeric" ? numericId : presetKind === "srk" ? srkId : await createCustomFromNumeric(page);
      await setDefaultPreset(page, presetId);
      for (const c of CASES) {
        await gotoNewComboRecipeFor(page, c.character);
        for (let i = 0; i < RELOADS; i++) {
          if (i > 0) {
            await page.reload();
            await openRecipeTab(page);
          }
          await page.getByTestId("recipe-tab-special").click();
          await expectTargetAndControl(page, c);
        }
        await page.getByTestId("recipe-special-panel").screenshot({
          path: testInfo.outputPath(`${presetKind}-${c.character}.png`),
        });
      }
    });
  }

  test("★既定が公式表記なら、対照も含めて技名だけで、別名を取得しない", async ({ page }) => {
    await setDefaultPreset(page, officialId);
    const aliasRequests: string[] = [];
    page.on("request", (r) => {
      if (/\/api\/presets\/\d+\/aliases/.test(r.url())) aliasRequests.push(r.url());
    });
    for (const c of CASES) {
      await gotoNewComboRecipeFor(page, c.character);
      await page.getByTestId("recipe-tab-special").click();
      for (const [family, official] of [
        [c.target.family, c.target.official],
        [c.winner.family, c.winner.official],
        [c.control.family, c.control.official],
      ]) {
        await expect(familyButton(page, family)).toHaveText(official);
        await expect(familyButton(page, family).locator("span")).toHaveCount(1);
      }
    }
    expect(aliasRequests).toEqual([]);
  });

  test("★★原因の裏づけ: numeric・srk・その複製は、負けた 3 系統の変種の行を持たず、勝った側の行を持つ", async ({
    page,
  }) => {
    const customId = await createCustomFromNumeric(page);
    for (const presetId of [numericId, srkId, customId]) {
      for (const c of CASES) {
        const charId = await characterIdOf(page.request, c.character);
        const res = await page.request.get(`/api/presets/${presetId}/aliases?character_id=${charId}`);
        expect(res.ok()).toBeTruthy();
        const codes = new Set(((await res.json()) as Array<{ moveCode: string }>).map((a) => a.moveCode));
        expect(codes.size, `${c.character} の表記が 1 件も無い(前提崩れ)`).toBeGreaterThan(0);
        expect(codes.has(`${c.control.family}_light`), `${c.character} 対照の行が無い`).toBe(true);
        for (const code of c.target.variants) {
          expect(codes.has(code), `preset ${presetId} に ${code} の行がある`).toBe(false);
        }
        for (const code of c.winner.variants) {
          expect(codes.has(code), `preset ${presetId} に ${code} の行が無い`).toBe(true);
        }
      }
    }
  });

  test("★押したときに入る技は変わらず、ステップ一覧は技名だけ(表記を添えない)", async ({ page }) => {
    await setDefaultPreset(page, numericId);
    await gotoNewComboRecipeFor(page, "rashid");
    await page.getByTestId("recipe-tab-special").click();
    await familyButton(page, "arabian_skyhigh").click();
    await page.getByTestId("recipe-special-strength-heavy").click();
    await familyButton(page, "spinning_mixer").click();
    await page.getByTestId("recipe-special-strength-light").click();
    const steps = page.getByTestId("recipe-step-list").locator("li");
    await expect(steps).toHaveCount(2);
    await expect(steps.nth(0)).toContainText("強アラビアン・スカイハイ");
    await expect(steps.nth(0).getByTestId("recipe-step-preset-alias")).toHaveCount(0);
    await expect(steps.nth(1)).toContainText("弱スピニング・ミキサー");
    await expect(steps.nth(1).getByTestId("recipe-step-preset-alias")).toHaveText("236LP");
    await expect(page.getByTestId("combo-editor-recipe-summary")).toHaveText("強アラビアン・スカイハイ > 236LP");
  });
});
