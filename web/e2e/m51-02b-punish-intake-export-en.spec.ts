import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { fetchCharacters } from "./support/characters";
import { buildComboCsv } from "./support/combo-io";
import { dataNames, enText, expectNoJapanese, initializeConfig } from "./support/no-japanese";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M51-02b §4.6: 英語を選んで開いた本サブの画面(確定反撃サーチ ・確定反撃マイリスト ・取込 ・他から引っ越し)に、
//   データの名前のほかに日本語が残らないことを見張る。拾い方 ・除き方は `support/no-japanese.ts`(02a と同じ)。
//   ★確定反撃サーチは候補が出た状態(成立ツリーを全部開く ・手動確認レーン)まで、取込はプレビューまで開く。
//   ★書き出し(PDF ・画像)の生成物は DOM を画像にして束ねるため文字を取れない。⇒ 部品テスト
//     (`ComboExportDocument.test.tsx` ・`export-model.test.ts` ・`clipboard.test.ts`)で en を見ている。
//   ★他から引っ越しの「取り込める例」(日本語のプロンプトの出力の見本＝§9.4-1 (b))は `[data-i18n-data]` で除く。
// ★ブラウザの言語を en-US にする(保存が無いので英語で開く＝M51-01)。

test.use({ locale: "en-US" });

type Req = APIRequestContext;
type Move = { id: number; code: string; category: string };
type MoveDetail = Move & { damage: number | null; startup: number | null; isAerial: boolean };

async function movesOf(request: Req, characterId: number): Promise<Move[]> {
  const res = await request.get(`/api/moves?character_id=${characterId}`);
  expect(res.ok()).toBeTruthy();
  return (await res.json()).items as Move[];
}

// m18-02 と同じ選び方(damage>0 ・地上 ・必要なら startup<=max の通常技)。
async function pickAttack(request: Req, moves: Move[], maxStartup?: number): Promise<MoveDetail | null> {
  for (const m of moves) {
    if (m.category !== "normal") continue;
    const res = await request.get(`/api/moves/${m.id}`);
    if (!res.ok()) continue;
    const d = (await res.json()) as MoveDetail;
    if ((d.damage ?? 0) <= 0 || d.isAerial) continue;
    if (maxStartup != null && (d.startup ?? 999) > maxStartup) continue;
    return d;
  }
  return null;
}

/** 成立ツリーの「expand」を開き切る(開くと下の段の expand が増える)。 */
async function expandAll(page: Page) {
  // ★開くと aria-label が collapse に変わり、下の段の expand が増える。全相手技 × 始動技で数百あるため、
  //   ページの中で押し切る(1 つずつ Playwright で押すと 30 秒を超える)。
  for (let round = 0; round < 10; round++) {
    const clicked = await page.evaluate(() => {
      const bs = [...document.querySelectorAll<HTMLElement>('[aria-label="expand"]')];
      for (const b of bs) b.click();
      return bs.length;
    });
    if (clicked === 0) return;
    await page.waitForTimeout(200);
  }
  throw new Error("expand が尽きない");
}

/** 画面の `<details>` を全部開く(折りたたみの中の文言も見るため)。 */
async function openAllDetails(page: Page) {
  await page.evaluate(() => {
    for (const d of document.querySelectorAll("details")) d.open = true;
  });
}

async function pickCharacterEn(page: Page, testId: string, code: string) {
  await page.getByTestId(testId).click();
  const search = page.getByPlaceholder(enText("common.characterSearchPlaceholder"));
  await search.fill(code);
  const options = page.getByRole("listbox").getByRole("option");
  await expect(options).toHaveCount(1);
  await options.first().click();
  await expect(search).toHaveCount(0);
}

test.describe("M51-02b 英語の画面に日本語が残らない(確定反撃 ・取込 ・他から引っ越し)", () => {
  let ryu = 0;
  let ken = 0;

  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
    const cs = await fetchCharacters(page.request);
    ryu = cs.find((c) => c.code === "ryu")!.id;
    ken = cs.find((c) => c.code === "ken")!.id;
  });

  /** 採用前の PC 版のコンボと、成立ツリーに出る相手技を用意する(m18-02 と同じ決定論のセットアップ)。 */
  async function seedPunish(request: Req) {
    const oppMove = await pickAttack(request, await movesOf(request, ken));
    expect(oppMove, "ken の通常攻撃技が見つからない").toBeTruthy();
    // ★m18-02 と同じ技へ同じ値を書く(並列でも結果は同じ)。
    const patch = await request.patch(`/api/moves/${oppMove!.id}`, { data: { recovery: 30 } });
    expect(patch.ok()).toBeTruthy();
    const starter = await pickAttack(request, await movesOf(request, ryu), 30);
    expect(starter, "ryu の速い通常攻撃技が見つからない").toBeTruthy();
    const created = await request.post("/api/combos", {
      data: {
        characterId: ryu,
        isDraft: true,
        hitType: "just_parry_punish_counter",
        memo: `e2e-m51-02b-${Date.now()}`,
        starterMoveId: starter!.id,
        steps: [{ stepOrder: 1, moveId: starter!.id }],
      },
    });
    expect(created.ok(), await created.text()).toBeTruthy();
    return { comboId: (await created.json()).id as number, oppMoveId: oppMove!.id, starterId: starter!.id };
  }

  test("確定反撃サーチ(候補が出た状態 ・成立ツリーを全部開く)", async ({ page }) => {
    const { comboId } = await seedPunish(page.request);
    const data = await dataNames(page, [ryu, ken]);
    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=just_parry&moves=all`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: enText("punish.search.title") })).toBeVisible();
    await expect(page.getByRole("button", { name: "expand", exact: true }).first()).toBeVisible();
    await expandAll(page);
    // 作ったコンボ(孫)まで開いた(候補が出た状態)・手動確認レーンも出ている。
    await expect(page.getByText(`#${comboId}`).first()).toBeVisible();
    await expect(page.getByText(enText("punish.tree.candidates"), { exact: true })).toBeVisible();
    await expect(page.getByText(enText("punish.tree.manualHeading"), { exact: true })).toBeVisible();
    await openAllDetails(page);
    // ★E-852(レビュー 中-1): 除く集合には技名「前方ステップ」「後方ステップ」が在り、レーンの語と重なる。
    //   ⇒ レーンのバッジが英語で出ていて、日本語のレーンの語だけのテキストが無いことを直接見る。
    await expect(page.getByText(enText("punish.lane.ground"), { exact: true }).first()).toBeVisible();
    for (const jaLane of ["その場", "前方ステップ", "ジャンプ経由"]) {
      await expect(page.getByText(jaLane, { exact: true })).toHaveCount(0);
    }
    await expectNoJapanese(page, data, "/punish/search(just_parry)");

    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=block&moves=all`);
    await expect(page.getByRole("heading", { name: enText("punish.search.title") })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expandAll(page);
    await openAllDetails(page);
    await expectNoJapanese(page, data, "/punish/search(block)");

    // ★M55-01(レビュー 低-5): 相手の技の選び場を開いた状態(分類の見出し ・案内 ・印)も英語で出る。
    //   技名は data-i18n-data="move" の印で除く(文字列で除かない)。
    await page.goto(`/punish/search?self=${ryu}&opp=${ken}&guard=just_parry`);
    await expect(page.getByRole("heading", { name: enText("punish.filter.heading") })).toBeVisible();
    await expect(page.getByText(enText("punish.filter.hint"), { exact: true })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/punish/search(move filter)");
  });

  test("確定反撃マイリスト(採用した反撃 ・隠したもの管理)", async ({ page }) => {
    const { comboId, oppMoveId, starterId } = await seedPunish(page.request);
    const st = await page.request.post("/api/combo-punish-starters", {
      data: { selfCharacterId: ryu, opponentMoveId: oppMoveId, starterMoveId: starterId, verdict: "adopted" },
    });
    expect(st.status()).toBe(204);
    const adopt = await page.request.post("/api/combo-punishes", { data: { comboId, opponentMoveId: oppMoveId } });
    expect(adopt.status()).toBe(204);
    const data = await dataNames(page, [ryu, ken]);

    await page.goto(`/punish/list?self=${ryu}&guard=just_parry`);
    await expect(page.getByRole("heading", { name: enText("punish.listPage.title") })).toBeVisible();
    await expect(page.getByRole("button", { name: "expand", exact: true }).first()).toBeVisible();
    await expandAll(page);
    await expect(page.getByText(`#${comboId}`).first()).toBeVisible();
    await openAllDetails(page);
    await expectNoJapanese(page, data, "/punish/list");

    await page.getByRole("tab", { name: enText("punish.listPage.tabHidden") }).click();
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/punish/list 隠したもの管理");
  });

  test("取込(CSV)のプレビュー", async ({ page }) => {
    const memo = `e2e-m51-02b-import-${Date.now()}`;
    const recipe = `[{"move_code":"crouching_medium_punch","modifiers":{}}]`;
    // ★仮登録 1 行 ・本登録 1 行 ・レシピ空(エラー)1 行＝バッジ ・エラーの表示まで英語で出ることを見る。
    const csv = buildComboCsv([
      { local_id: "1", character_code: "ryu", is_draft: "true", memo, recipe },
      { local_id: "2", character_code: "ryu", is_draft: "false", damage: "1000", knockdown_advantage: "10", memo, recipe },
      { local_id: "3", character_code: "ryu", is_draft: "false", damage: "1000", knockdown_advantage: "10", memo, recipe: "" },
    ]);
    const data = await dataNames(page, [ryu]);
    await page.goto("/import/combo");
    await expect(page.getByRole("heading", { name: enText("importCsv.title") })).toBeVisible();
    await expectNoJapanese(page, data, "/import/combo(選ぶ前)");
    await page.locator("#comboFile").setInputFiles({
      name: "e2e-m51-02b.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csv, "utf-8"),
    });
    await page.getByRole("button", { name: enText("importCsv.preview"), exact: true }).click();
    await expect(page.getByRole("columnheader", { name: enText("importCsv.colCharacter") })).toBeVisible();
    // キャラ名は英語(D-1208 #8)。
    await expect(page.getByRole("cell").filter({ hasText: /^Ryu$/ }).first()).toBeVisible();
    await openAllDetails(page);
    await expectNoJapanese(page, data, "/import/combo プレビュー");
  });

  test("他から引っ越し(照合結果 → 取込プレビュー)", async ({ page }) => {
    const row = (...cols: string[]) => `| ${cols.join(" | ")} |`;
    const cells = [
      ["1", "1", "屈中P", "d plus p_m", "しゃがみ中P", "高", ""],
      ["1", "2", "謎技", "?", "?", "低", "語彙で表現できない"],
    ];
    // ★貼り付けた入力(AI の出力)は利用者のデータであり、照合結果の表に素通しで出る。⇒ 除く集合へ足す。
    const data = await dataNames(page, [ryu], cells.flat());
    await page.goto("/import/combo/helper");
    await expect(page.getByRole("heading", { name: enText("intake.title") })).toBeVisible();
    await pickCharacterEn(page, "intake-helper-character", "ryu");
    await openAllDetails(page);
    // ★「取り込める例」(日本語の見本)は [data-i18n-data] として在る(除いたものが実在することを直接見る)。
    const examples = page.locator("[data-i18n-data='intake-example']");
    expect(await examples.count()).toBeGreaterThan(0);
    await expect(examples.first()).toContainText("|");
    await expectNoJapanese(page, data, "/import/combo/helper(入力)");

    await page.getByPlaceholder(enText("intake.pastePlaceholder")).fill(cells.map((c) => row(...c)).join("\n"));
    await page.getByTestId("intake-resolve").click();
    await expect(page.getByRole("heading", { name: enText("intake.step3Heading") })).toBeVisible();
    await expect(page.getByText(enText("intake.viaToken")).first()).toBeVisible();
    // ★E-852(レビュー 中-1): 技名「ドライブインパクト」は除く集合に在り、カテゴリの語と重なる。
    //   ⇒ 技の選択肢のカテゴリが英語で出ていることを直接見る(「(Normal)」「(Drive Impact)」)。
    const options = page.locator("option");
    await expect(options.filter({ hasText: `(${enText("moveCategory.normal")})` }).first()).toBeAttached();
    await expect(options.filter({ hasText: `(${enText("moveCategory.drive_impact")})` }).first()).toBeAttached();
    await expect(options.filter({ hasText: "（通常技）" })).toHaveCount(0);
    await expectNoJapanese(page, data, "/import/combo/helper 照合結果");

    await page.getByLabel(enText("intake.excludeAria").replace("{{n}}", "2")).check();
    await page.getByRole("button", { name: enText("intake.proceed") }).click();
    await expect(page).toHaveURL(/\/import\/combo$/);
    await expect(page.getByRole("columnheader", { name: enText("importCsv.colCharacter") })).toBeVisible();
    await openAllDetails(page);
    await expectNoJapanese(page, data, "/import/combo(他から引っ越しから)");
  });
});
