import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

import { ryuCharacterId } from "./support/character";
import { minimalDraftSteps } from "./support/draft-combo";
import { deleteCombos } from "./support/recipe-view";
import { createSetup } from "./support/setup-link";

// @e2e-watch: combo-table-width
// ↑ 共有の表の部品(ComboTable 系)の幅を測る spec の目印。部品を触ると段 (i) で引かれる
//   (scripts/e2e-specs-for-files.sh ・検査は scripts/check-e2e-watch.sh。改善レーン 束 10)。

// M56-05: コンボ一覧のその場の編集を、最小の項目の形に見直した(開発者の決定 A〜D ・D-1348)。
//
// 見ること:
//   - 口(先頭の列の「直す」)をキーボードで開け閉めできる
//   - その場の編集に出るのは 9 項目だけ(出さない欄 ・タブ ・キャラの帯が無い)
//   - 9 項目のうち数値 4 欄とメモを直して保存すると、出さない欄(タグ ・リンク ・ゲージ消費の NULL ・
//     運び量 ・起き攻めを調べたか ・仮登録)は開いたときの値のまま(決定 A)
//   - 開いている行のステータスの欄は無効(§9.4-3 の決定)
//
// ★判定キーは本 spec 固有にする(教訓 E-232)。本 spec 専用のタグを作り、作ったコンボに付け、一覧をそのタグで絞って見る。
// ★サーバの共有状態を書き換えない。触るのは自分で作ったコンボとタグだけである。

const STAMP = `m5605-${Date.now()}`;
const COLUMNS_KEY = "combo-list-columns-v1";

const openAria = (id: number) => `コンボ ${id} をその場で直す`;
const closeAria = (id: number) => `コンボ ${id} の編集を閉じる`;

interface ComboJson {
  id: number;
  isDraft: boolean;
  damage: number | null;
  knockdownAdvantage: number | null;
  driveAvailableAtStart: number | null;
  saAvailableAtStart: number | null;
  memo: string | null;
  link: string | null;
  driveDamage: number | null;
  saGaugeConsumed: number | null;
  driveGaugeConsumed: number | null;
  carryDistanceMass: number | null;
  okiVerified: boolean;
  tags: Array<{ id: number }>;
}

async function setup(
  page: Page,
  request: APIRequestContext,
): Promise<{ characterId: number; tagId: number; id: number }> {
  const characterId = await ryuCharacterId(page);
  // ★タグの名前は短くする(幅の検査で、実際より長い名前のタグが列を広げないため)。
  const tagRes = await request.post("/api/tags", {
    data: { name: `m5605-${Math.random().toString(36).slice(2, 8)}` },
  });
  expect(tagRes.ok(), `タグ作成失敗: ${tagRes.status()} ${await tagRes.text()}`).toBeTruthy();
  const tagId = ((await tagRes.json()) as { id: number }).id;
  const res = await request.post("/api/combos", {
    data: {
      characterId,
      isDraft: true,
      memo: `${STAMP}-0`,
      steps: minimalDraftSteps(),
      tagIds: [tagId],
      // ★出さない欄に値を入れておく(保存の後に変わっていないことを見る)。消費ゲージ 2 欄は NULL のまま。
      link: "https://example.com/m5605",
      driveDamage: 1.5,
      carryDistanceMass: 40,
      okiVerified: true,
    },
  });
  expect(res.ok(), `combo 作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
  return { characterId, tagId, id: ((await res.json()) as { id: number }).id };
}

test.describe("M56-05 その場の編集＝最小の項目の形", () => {
  let tagId: number | null = null;
  let comboIds: number[] = [];

  test.afterEach(async ({ request }) => {
    await deleteCombos(request, comboIds);
    comboIds = [];
    if (tagId !== null) {
      await request.delete(`/api/tags/${tagId}`).catch(() => undefined);
      tagId = null;
    }
  });

  test("キーボードで開いて 9 項目だけを直し、保存しても出さない欄は変わらない", async ({ page, request }) => {
    const s = await setup(page, request);
    tagId = s.tagId;
    comboIds = [s.id];
    const before = (await (await request.get(`/api/combos/${s.id}`)).json()) as ComboJson;
    expect(before.saGaugeConsumed ?? null).toBeNull(); // ★NULL は応答から省かれる(omitempty)
    await page.goto(`/combos?character_id=${s.characterId}&tag_ids=${s.tagId}`);

    // ── 口は先頭の列に文言「直す」で出る。キーボード(Enter)で開く ──
    const toggle = page.getByRole("button", { name: openAria(s.id) });
    await expect(toggle).toHaveText("直す");
    await toggle.focus();
    await page.keyboard.press("Enter");
    const region = page.getByRole("region", { name: `コンボ ${s.id} の編集` });
    await expect(region.getByTestId("combo-editor-damage")).toBeVisible({ timeout: 20000 });

    // ── 開いている行のステータスの欄は無効 ──
    const row = page.locator("tr", { has: page.getByRole("button", { name: closeAria(s.id) }) });
    await expect(row.getByRole("combobox")).toBeDisabled();

    // ── 出す欄 ・出さない欄 ──
    for (const id of [
      "combo-editor-knockdown-advantage",
      "combo-editor-drive-available",
      "combo-editor-sa-available",
      "combo-editor-memo",
      "combo-editor-panel-recipe",
    ]) {
      await expect(region.getByTestId(id)).toBeVisible();
    }
    await expect(region.locator('[data-testid^="combo-editor-hit-type"]').first()).toBeVisible();
    // ★M56-06: 始動位置はプルダウン(入力方式の切り替えは出さない)。
    await expect(region.getByTestId("combo-editor-position-select")).toBeVisible();
    await expect(region.locator('[data-testid^="combo-editor-position-mode"]')).toHaveCount(0);
    for (const prefix of [
      "combo-editor-opponent-stance",
      "combo-editor-opponent-size",
      "combo-editor-starter-meaty",
      "combo-editor-carry-mode",
      "combo-editor-drive-damage",
      "combo-editor-sa-consumed",
      "combo-editor-mycombo-status",
      "combo-editor-link",
      "combo-editor-tab-nav",
      "combo-editor-draft-checkbox",
    ]) {
      await expect(region.locator(`[data-testid^="${prefix}"]`), prefix).toHaveCount(0);
    }
    await expect(region.getByText("編集モードでは変更不可")).toHaveCount(0);

    // ── 9 項目のうち数値 4 欄とメモを直して保存する(識別キーは変えない＝PATCH) ──
    await region.getByTestId("combo-editor-damage").fill("2500");
    await region.getByTestId("combo-editor-knockdown-advantage").fill("25");
    await region.getByTestId("combo-editor-drive-available").fill("4");
    await region.getByTestId("combo-editor-sa-available").fill("2");
    const typed = `${STAMP} 一覧の中で直した`;
    await region.getByTestId("combo-editor-memo").fill(typed);
    await region.getByRole("button", { name: "保存", exact: true }).click();
    await expect(page.getByTestId("combo-inline-editor")).toHaveCount(0);
    await expect(page.getByRole("button", { name: openAria(s.id) })).toBeFocused();

    const after = (await (await request.get(`/api/combos/${s.id}`)).json()) as ComboJson;
    expect(after).toMatchObject({
      damage: 2500,
      knockdownAdvantage: 25,
      driveAvailableAtStart: 4,
      saAvailableAtStart: 2,
      memo: typed,
    });
    // ★出さない欄は開いたときの値のまま(消費ゲージの NULL を 0 にしない)。
    expect({
      isDraft: after.isDraft,
      link: after.link,
      driveDamage: after.driveDamage,
      saGaugeConsumed: after.saGaugeConsumed ?? null,
      driveGaugeConsumed: after.driveGaugeConsumed ?? null,
      carryDistanceMass: after.carryDistanceMass,
      okiVerified: after.okiVerified,
      tagIds: after.tags.map((t) => t.id).sort(),
    }).toEqual({
      isDraft: before.isDraft,
      link: before.link,
      driveDamage: before.driveDamage,
      saGaugeConsumed: before.saGaugeConsumed ?? null,
      driveGaugeConsumed: before.driveGaugeConsumed ?? null,
      carryDistanceMass: before.carryDistanceMass,
      okiVerified: before.okiVerified,
      tagIds: before.tags.map((t) => t.id).sort(),
    });
  });

  test("口はキーボードで閉じられ、閉じるとステータスの欄が使える", async ({ page, request }) => {
    const s = await setup(page, request);
    tagId = s.tagId;
    comboIds = [s.id];
    await page.goto(`/combos?character_id=${s.characterId}&tag_ids=${s.tagId}`);

    await page.getByRole("button", { name: openAria(s.id) }).click();
    await expect(page.getByTestId("combo-inline-editor")).toHaveCount(1);
    const close = page.getByRole("button", { name: closeAria(s.id) });
    await expect(close).toHaveText("閉じる");
    await close.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("combo-inline-editor")).toHaveCount(0);
    const row = page.locator("tr", { has: page.getByRole("button", { name: openAria(s.id) }) });
    await expect(row.getByRole("combobox")).toBeEnabled();
  });

  // ★レビュー 中-1: 先頭の列に「セットプレイ」と「直す」が縦に並ぶ行(最も広い形)で、幅 1280 の表が枠に収まる。
  //   m44-02 (5) と同じ列の設定(備考列 ON)・長い備考 ・タグ。一覧(閉じた ・開いた)とマイコンボ(展開の口だけが文言つき)。
  test("幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる", async ({ page, request }) => {
    const s = await setup(page, request);
    tagId = s.tagId;
    comboIds = [s.id];
    await createSetup(page, s.id, s.characterId, `${STAMP}-setplay`);
    // マイコンボへ出すため「使用中」のタグも付ける(無ければ作り、作ったときだけ消す)。
    const tags = (await (await request.get("/api/tags?category=mycombo_status")).json()) as Array<{
      id: number;
      name: string;
    }>;
    let statusTagId = tags.find((t) => t.name === "使用中")?.id;
    let createdStatusTag = false;
    if (statusTagId === undefined) {
      const created = await request.post("/api/tags", {
        data: { name: "使用中", category: "mycombo_status", color: "#10B981" },
      });
      expect(created.ok(), await created.text()).toBeTruthy();
      statusTagId = ((await created.json()) as { id: number }).id;
      createdStatusTag = true;
    }
    try {
      const current = (await (await request.get(`/api/combos/${s.id}`)).json()) as { version: number };
      const patched = await request.patch(`/api/combos/${s.id}`, {
        data: {
          version: current.version,
          tagIds: [s.tagId, statusTagId],
          memo: `${STAMP} 中P始動の基本`,
        },
      });
      expect(patched.ok(), await patched.text()).toBeTruthy();

      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/combos?character_id=${s.characterId}&tag_ids=${s.tagId}`);
      await page.evaluate(
        ([key]) => {
          window.localStorage.setItem(
            key,
            JSON.stringify({
              recipe: true,
              damage: true,
              hitType: true,
              position: true,
              opponentStance: true,
              tags: true,
              draftStatus: true,
              memo: true,
              setupCount: false,
            }),
          );
        },
        [COLUMNS_KEY],
      );
      const overflowOf = () =>
        page
          .locator("table")
          .first()
          .evaluate((t) => {
            const wrap = t.parentElement as HTMLElement;
            return wrap.scrollWidth - wrap.clientWidth;
          });

      await page.goto(`/combos?character_id=${s.characterId}&tag_ids=${s.tagId}`);
      const row = page.locator("tr", { has: page.getByRole("button", { name: openAria(s.id) }) });
      await expect(row.getByTestId("combo-setup-tree-toggle")).toHaveText("セットプレイ");
      expect(await overflowOf(), "一覧(閉じた)").toBeLessThanOrEqual(0);
      await page.getByRole("button", { name: openAria(s.id) }).click();
      await expect(page.getByTestId("combo-editor-damage")).toBeVisible({ timeout: 20000 });
      expect(await overflowOf(), "一覧(開いた)").toBeLessThanOrEqual(0);

      await page.goto(`/mycombo?character_id=${s.characterId}`);
      const myRow = page.locator("tr", { hasText: `${STAMP} 中P始動の基本` });
      await expect(myRow).toHaveCount(1);
      await expect(myRow.getByTestId("combo-setup-tree-toggle")).toHaveText("セットプレイ");
      await expect(myRow.getByTestId("combo-inline-edit-toggle")).toHaveCount(0);
      expect(await overflowOf(), "マイコンボ").toBeLessThanOrEqual(0);
    } finally {
      if (createdStatusTag) await request.delete(`/api/tags/${statusTagId}`).catch(() => undefined);
    }
  });
});
