import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

import { minimalDraftSteps } from "./support/draft-combo";
import { deleteCombos } from "./support/recipe-view";
import { ryuCharacterId } from "./support/setup-link";

// M56-02: コンボ一覧の行を開いて、その場で直す(開発者の決定 A〜D ・D-1318)。
//
// ★判定キーは本 spec 固有にする(教訓 E-232)。本 spec 専用のタグを作り、作ったコンボに付け、
//   一覧をそのタグで絞って見る(他の spec が同じキャラへ足す ・消しても揺れない)。
// ★サーバの共有状態を書き換えない。触るのは自分で作ったコンボとタグだけである。

const STAMP = `m5602-${Date.now()}`;

const openAria = (id: number) => `コンボ ${id} をその場で直す`;
const closeAria = (id: number) => `コンボ ${id} の編集を閉じる`;

async function setup(
  page: Page,
  request: APIRequestContext,
  count: number,
): Promise<{ characterId: number; tagId: number; ids: number[] }> {
  const characterId = await ryuCharacterId(page);
  const tagRes = await request.post("/api/tags", { data: { name: `${STAMP}-${Math.random()}` } });
  expect(tagRes.ok(), `タグ作成失敗: ${tagRes.status()} ${await tagRes.text()}`).toBeTruthy();
  const tagId = ((await tagRes.json()) as { id: number }).id;
  const ids: number[] = [];
  for (let i = 0; i < count; i++) {
    const res = await request.post("/api/combos", {
      data: {
        characterId,
        isDraft: true,
        memo: `${STAMP}-${i}`,
        steps: minimalDraftSteps(),
        tagIds: [tagId],
      },
    });
    expect(res.ok(), `combo 作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
    ids.push(((await res.json()) as { id: number }).id);
  }
  return { characterId, tagId, ids };
}

test.describe("M56-02 コンボ一覧のその場の編集", () => {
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

  test("一覧で行を開いて直して保存すると、行が閉じ、その行に札「保存しました」とフォーカス", async ({
    page,
    request,
  }) => {
    const s = await setup(page, request, 2);
    tagId = s.tagId;
    comboIds = s.ids;
    const [a] = s.ids;
    await page.goto(`/combos?character_id=${s.characterId}&tag_ids=${s.tagId}`);

    await page.getByRole("button", { name: openAria(a) }).click();
    const region = page.getByRole("region", { name: `コンボ ${a} の編集` });
    const memo = region.getByTestId("combo-editor-memo");
    await expect(memo).toBeVisible({ timeout: 20000 });
    // ★一覧の画面のまま(専用の編集画面へ移っていない)。
    await expect(page).toHaveURL(/\/combos\?/);

    const typed = `${STAMP} 一覧の中で直した`;
    await memo.fill(typed);
    await region.getByRole("button", { name: "保存", exact: true }).click();

    await expect(page.getByTestId("combo-inline-editor")).toHaveCount(0);
    const toggle = page.getByRole("button", { name: openAria(a) });
    await expect(toggle).toBeFocused();
    const row = page.locator("tr", { has: toggle });
    await expect(row.getByTestId("combo-inline-saved")).toHaveText(/保存しました/);
    await expect(page).toHaveURL(/\/combos\?/);

    const after = await request.get(`/api/combos/${a}`);
    expect((await after.json()).memo).toBe(typed);
  });

  test("直しかけで別の行 ・1 ページの件数を変えると確かめる。破棄して移ると、戻る 1 回で前の一覧へ戻る", async ({
    page,
    request,
  }) => {
    const s = await setup(page, request, 2);
    tagId = s.tagId;
    comboIds = s.ids;
    const [a, b] = s.ids;
    const listUrl = `/combos?character_id=${s.characterId}&tag_ids=${s.tagId}`;
    await page.goto(listUrl);
    const historyBefore = await page.evaluate(() => window.history.length);

    await page.getByRole("button", { name: openAria(a) }).click();
    const memo = page.getByTestId("combo-inline-editor").getByTestId("combo-editor-memo");
    await expect(memo).toBeVisible({ timeout: 20000 });
    const typed = `${STAMP} 直しかけ`;
    await memo.fill(typed);
    // 離脱ガードが張られる(番人を積む)まで待つ。
    await expect(page.getByTestId("unsaved-changes-armed")).toHaveCount(1);

    // ── 別の行を開く ⇒ 確かめ。［とどまる］なら入力はそのまま ──
    await page.getByRole("button", { name: openAria(b) }).click();
    const dialog = page.getByTestId("inline-edit-discard-dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "とどまる" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(memo).toHaveValue(typed);
    await expect(page.getByRole("button", { name: closeAria(a) })).toBeVisible();

    // ── 1 ページの件数を変える ⇒ 確かめ。［破棄して移る］で移る ──
    await page.getByTestId("combo-list-page-size").selectOption("50");
    await expect(dialog).toBeVisible();
    await expect(page).not.toHaveURL(/per_page=/);
    await dialog.getByRole("button", { name: "破棄して移る" }).click();
    await expect(page).toHaveURL(/[?&]per_page=50(&|$)/);
    await expect(page.getByTestId("combo-inline-editor")).toHaveCount(0);

    // ★番人が履歴に取り残されていない ⇒ 履歴は「件数を変えた 1 枚」だけ増え、戻る 1 回で前の一覧へ戻る。
    //   (フォームを閉じてガードが番人を下ろし終えてから移る。待たずに移ると番人が途中に残り 2 枚増える)
    await expect.poll(() => page.evaluate(() => window.history.length)).toBe(historyBefore + 1);
    await page.goBack();
    await expect(page).not.toHaveURL(/per_page=/);
    await expect(page.getByTestId("unsaved-changes-dialog")).toHaveCount(0);

    // 入力は保存されていない。
    const after = await request.get(`/api/combos/${a}`);
    expect((await after.json()).memo).toBe(`${STAMP}-0`);
  });

  test("別のタブで保存された後に一覧の中で保存すると、競合のダイアログが出て入力が残る(規則 10 が inline でも効く)", async ({
    page,
    request,
  }) => {
    const s = await setup(page, request, 1);
    tagId = s.tagId;
    comboIds = s.ids;
    const [a] = s.ids;
    await page.goto(`/combos?character_id=${s.characterId}&tag_ids=${s.tagId}`);

    await page.getByRole("button", { name: openAria(a) }).click();
    const region = page.getByTestId("combo-inline-editor");
    const memo = region.getByTestId("combo-editor-memo");
    await expect(memo).toBeVisible({ timeout: 20000 });

    // ── 別のタブ(ここでは API)が先に保存する ──
    const current = (await (await request.get(`/api/combos/${a}`)).json()) as { version: number };
    const other = await request.patch(`/api/combos/${a}`, {
      data: { version: current.version, memo: `${STAMP} 別のタブが先に保存した` },
    });
    expect(other.ok(), `先の保存が通らない: ${other.status()} ${await other.text()}`).toBeTruthy();

    // ── 一覧のタブへ戻る(取り直しが走り、取得の結果の版だけが新しくなる) ──
    const refetched = page.waitForResponse(
      (res) => res.url().endsWith(`/api/combos/${a}`) && res.request().method() === "GET",
    );
    await page.evaluate(() => {
      window.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });
    await refetched;

    // ── 一覧の中で後から保存する ⇒ 送る版は最初に開いたときの版(規則 10)⇒ 409 ──
    const typed = `${STAMP} 一覧の中で後から書いた`;
    await memo.fill(typed);
    await region.getByRole("button", { name: "保存", exact: true }).click();
    await expect(page.getByTestId("conflict-dialog")).toBeVisible({ timeout: 10000 });
    await expect(memo).toHaveValue(typed);

    const after = await request.get(`/api/combos/${a}`);
    expect((await after.json()).memo).toBe(`${STAMP} 別のタブが先に保存した`);
  });
});
