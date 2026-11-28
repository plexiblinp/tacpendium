import { test, expect, type Page } from "@playwright/test";

// M48-08(CHANGE-256・DES-005 §6.9 と同じ解決の規則): 確定反撃の画面(サーチ・マイリスト)の
// 必殺技・特殊技の技名の横に、既定のプリセットの表記を小さく添える(開発者決定 §9.4-4＝横に小さく)。
//
// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// ★本 spec は config の既定プリセット・相手技の recovery を書き換える。⇒ afterAll で元へ戻す。
// ★★「添えない」も主張する(既定が公式表記なら別名を取得しない＝対照実験)。

type Char = { id: number; code: string };
type Move = { id: number; code: string; category: string; recovery?: number | null };
type PresetJSON = { id: number; code: string };

// 相手技＝ken の弱昇龍拳(special・numeric `623LP`) ／ 始動技＝ryu の弱昇龍拳(special・numeric `623LP`)。
// ★「通常技には添えない」は部品テスト(PunishMovePresetAlias.test.tsx)が持つ。本 spec の対照は「既定が公式表記」。
const OPP_SPECIAL = "shoryuken_light";
const STARTER = "shoryuken_light";

let ryu: number;
let ken: number;
let oppMoveId: number;
let starterId: number;
let originalRecovery: number | null;
let comboId: number;
let originalPresetId: number;
let officialId: number;
let numericId: number;

async function setDefaultPreset(page: Page, presetId: number) {
  const res = await page.request.put("/api/config", { data: { defaults: { presetId } } });
  expect(res.ok(), `config 更新失敗: ${res.status()}`).toBeTruthy();
}

const aliasOf = (row: import("@playwright/test").Locator) => row.getByTestId("punish-move-preset-alias");

test.describe("M48-08 確定反撃の画面に既定のプリセットの表記を添える", () => {
  test.beforeAll(async ({ request }) => {
    const cfg = await (await request.get("/api/config")).json();
    originalPresetId = cfg.defaults.presetId as number;
    const presets = (await (await request.get("/api/presets")).json()) as PresetJSON[];
    officialId = presets.find((p) => p.code === "official_ja_move")!.id;
    numericId = presets.find((p) => p.code === "numeric")!.id;

    const cs = (await (await request.get("/api/games/1/characters")).json()).items as Char[];
    ryu = cs.find((c) => c.code === "ryu")!.id;
    ken = cs.find((c) => c.code === "ken")!.id;
    const kenMoves = (await (await request.get(`/api/moves?character_id=${ken}`)).json()).items as Move[];
    const ryuMoves = (await (await request.get(`/api/moves?character_id=${ryu}`)).json()).items as Move[];
    oppMoveId = kenMoves.find((m) => m.code === OPP_SPECIAL)!.id;
    starterId = ryuMoves.find((m) => m.code === STARTER)!.id;

    // 相手技の recovery を 30 に(ジャストパリィ有利＝30 ⇒ 発生 5F の昇龍拳が始動技に出る)。
    const detail = await (await request.get(`/api/moves/${oppMoveId}`)).json();
    originalRecovery = (detail.recovery ?? null) as number | null;
    expect((await request.patch(`/api/moves/${oppMoveId}`, { data: { recovery: 30 } })).ok()).toBeTruthy();

    // マイリスト用: 始動技＝昇龍拳のコンボを作り、相手技に採用する。
    const created = await request.post("/api/combos", {
      data: {
        characterId: ryu,
        isDraft: true,
        hitType: "just_parry_punish_counter",
        memo: `e2e-m48-08-${Date.now()}`,
        starterMoveId: starterId,
        steps: [{ stepOrder: 1, moveId: starterId }],
      },
    });
    expect(created.ok(), await created.text()).toBeTruthy();
    comboId = (await created.json()).id as number;
    expect(
      (await request.post("/api/combo-punishes", { data: { comboId, opponentMoveId: oppMoveId } })).status(),
    ).toBe(204);
  });

  test.afterAll(async ({ request }) => {
    await request.put("/api/config", { data: { defaults: { presetId: originalPresetId } } });
    await request.patch(`/api/moves/${oppMoveId}`, { data: { recovery: originalRecovery } });
    // ★後続の spec が ryu × ken のマイリストの件数を仮定しても干渉しないよう、採用とコンボを消す。
    await request.delete("/api/combo-punishes", { data: { comboId, opponentMoveId: oppMoveId } });
    await request.delete(`/api/combos/${comboId}`);
  });

  test("サーチ: 相手の必殺技と自分の始動技(必殺技)の横に numeric の表記が出る", async ({ page }, testInfo) => {
    await setDefaultPreset(page, numericId);
    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=just_parry&moves=all`);
    const oppRow = page.getByRole("button").filter({ hasText: "弱昇龍拳" }).filter({ hasText: "有利 +30F" });
    await expect(oppRow).toHaveCount(1);
    await expect(aliasOf(oppRow)).toHaveText("623LP");
    // ★技名は置き換えない(公式の技名 ＋ 横に小さく表記)。
    await expect(oppRow).toContainText("弱昇龍拳623LP");
    await oppRow.click();
    const starterRow = page.getByRole("button").filter({ hasText: "弱昇龍拳" }).filter({ hasText: "発生 5F" }).first();
    await expect(aliasOf(starterRow)).toHaveText("623LP");
    // ★置き方の記録(開発者決定 §9.4-4＝横に小さく)。完了報告が参照する。
    await page.screenshot({ path: testInfo.outputPath("punish-search-numeric.png") });
  });

  test("マイリスト: 相手の必殺技と、採用コンボの始動技の横に表記が出る", async ({ page }, testInfo) => {
    await setDefaultPreset(page, numericId);
    await page.goto(`/punish/list?self=${ryu}&opp=${ken}&guard=just_parry`);
    const oppRow = page.getByRole("button").filter({ hasText: "弱昇龍拳" }).first();
    await expect(aliasOf(oppRow)).toHaveText("623LP");
    await oppRow.click();
    await expect(page.getByTestId("punish-move-preset-alias").nth(1)).toHaveText("623LP");
    await page.screenshot({ path: testInfo.outputPath("punish-list-numeric.png") });
  });

  test("★対照: 既定が公式表記なら表記を添えず、別名を取得しない", async ({ page }, testInfo) => {
    await setDefaultPreset(page, officialId);
    const aliasRequests: string[] = [];
    page.on("request", (r) => {
      if (/\/api\/presets\/\d+\/aliases/.test(r.url())) aliasRequests.push(r.url());
    });
    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=just_parry&moves=all`);
    const oppRow = page.getByRole("button").filter({ hasText: "弱昇龍拳" }).filter({ hasText: "有利 +30F" });
    await expect(oppRow).toHaveCount(1);
    await expect(aliasOf(oppRow)).toHaveCount(0);
    // ★今の画面(M48-08 以前と同じ見た目)の記録。
    await page.screenshot({ path: testInfo.outputPath("punish-search-official.png") });
    await page.goto(`/punish/list?self=${ryu}&opp=${ken}&guard=just_parry`);
    await expect(page.getByRole("button").filter({ hasText: "弱昇龍拳" }).first()).toBeVisible();
    await expect(page.getByTestId("punish-move-preset-alias")).toHaveCount(0);
    expect(aliasRequests).toEqual([]);
  });
});
