import {
  test,
  expect,
  request as playwrightRequest,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

import { ryuCharacterId } from "./support/character";
import { createMidScreenDraftCombo } from "./support/combo-api";

// M61-01: 設定の画面から利用者を完全に削除する(指示書 §5 の E2E の行)。
//
// ★実サーバを通す(応答を差し替えない)。users 表は spec の間で共有される資源である。
//   作った利用者は afterEach で debug ビルドだけの DELETE /api/debug/users/:id で消し、
//   afterAll で「既定の 1 人だけ」に戻ったことを確かめる(m48-05 と同じ型。消し忘れると
//   以降の spec が「2 人以上でセッションが無い」になり 428 で落ちる)。
// ★「自分自身」はサーバのセッションの利用者で決まる。画面のブラウザは既定の利用者(id 1)を選ぶ。
//   消す人のタグ ・コンボへの登録は、別の API の文脈(Cookie を共有しない)でその人を選んで作る。
// ★作った id は保存の応答から取る(E-991)。撮影は M61_01_SHOTS=1 のときだけ(E-967)。

const DEFAULT_USER_ID = 1;
const SHOTS_DIR = "../docs/progress/M61-01-shots";
const shoot = process.env.M61_01_SHOTS === "1";

const createdUsers: number[] = [];
const createdCombos: number[] = [];

async function createUser(request: APIRequestContext, name: string): Promise<number> {
  const res = await request.post("/api/users", { data: { name } });
  expect(res.status(), `利用者の作成に失敗: ${await res.text()}`).toBe(201);
  const id = ((await res.json()) as { id: number }).id;
  createdUsers.push(id);
  return id;
}

/** その利用者を選んだ API の文脈を作る(Cookie は画面のブラウザと共有しない)。 */
async function actAs(baseURL: string | undefined, userId: number): Promise<APIRequestContext> {
  const ctx = await playwrightRequest.newContext({ baseURL });
  const res = await ctx.put("/api/session/user", { data: { userId } });
  expect(res.status(), `利用者の選択に失敗: ${await res.text()}`).toBe(200);
  return ctx;
}

/** 画面のブラウザで既定の利用者を選ぶ(2 人以上のとき選ぶ画面を出さないため)。 */
async function selectDefaultUser(page: Page): Promise<void> {
  const res = await page.request.put("/api/session/user", { data: { userId: DEFAULT_USER_ID } });
  expect(res.status()).toBe(200);
}

async function previewOf(page: Page, id: number) {
  const res = await page.request.get(`/api/users/${id}/deletion-preview`);
  expect(res.status(), await res.text()).toBe(200);
  return (await res.json()) as { tags: number; myCombos: number; presets: number; deletable: boolean };
}

test.afterEach(async ({ request }) => {
  for (const id of [...createdUsers]) {
    const res = await request.delete(`/api/debug/users/${id}`);
    expect([204, 404]).toContain(res.status());
  }
  createdUsers.length = 0;
  for (const id of [...createdCombos]) {
    await request.delete(`/api/combos/${id}`).catch(() => undefined);
  }
  createdCombos.length = 0;
});

test.afterAll(async ({ request }) => {
  const users = (await (await request.get("/api/users")).json()) as unknown[];
  expect(users.length, "利用者が 1 人へ戻っていない(以降の spec が 428 で落ちる)").toBe(1);
});

for (const width of [1280, 390]) {
  test(`幅 ${width}: 2 人のうち片方を設定から消すと、確認に件数が出て、登録は消え、コンボは残る`, async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const name = `M61-01 消す人 ${width} ${Date.now()}`;
    const targetId = await createUser(page.request, name);

    // 消す人として、タグを 1 つ作り、コンボへ貼る(マイコンボの登録)。
    const asTarget = await actAs(baseURL, targetId);
    const tagRes = await asTarget.post("/api/tags", { data: { name: `M61-01 タグ ${width}` } });
    expect(tagRes.status(), await tagRes.text()).toBe(201);
    const tagId = ((await tagRes.json()) as { id: number }).id;
    // M67-01 §4.4: 消す人として、他プレイヤー比較の記録を 1 件作る(確認に件数の 1 行が出る)。
    const compareRes = await asTarget.post("/api/player-compare/sessions", {
      data: { title: `M67-01 比較 ${width}`, targets: [{ tier: "above", items: [{ groupKind: "can", text: "対空" }] }], axes: [] },
    });
    expect(compareRes.status(), await compareRes.text()).toBe(201);
    // ★2 人以上ではコンボの作成も利用者のスコープを要する(428)。画面のブラウザは既定の利用者を選ぶ。
    await selectDefaultUser(page);
    const characterId = await ryuCharacterId(page);
    const comboId = await createMidScreenDraftCombo(page, characterId, `M61-01 残るコンボ ${width}`, createdCombos);
    const version = ((await (await asTarget.get(`/api/combos/${comboId}`)).json()) as { version: number }).version;
    const patch = await asTarget.patch(`/api/combos/${comboId}`, { data: { version, tagIds: [tagId] } });
    expect(patch.ok(), await patch.text()).toBeTruthy();
    await asTarget.dispose();

    await page.goto("/settings");

    // 自分自身(画面のブラウザが選んでいる既定の利用者)は押せず、理由が出る。
    await expect(page.getByTestId(`settings-user-delete-reason-${DEFAULT_USER_ID}`)).toHaveText(
      "現在のユーザーは削除できません。",
    );
    await expect(page.getByTestId(`settings-user-delete-${DEFAULT_USER_ID}`)).toBeDisabled();
    // 選んでいる人の行にだけ「現在のユーザー」の印が付く。
    await expect(page.getByTestId(`settings-user-current-badge-${DEFAULT_USER_ID}`)).toHaveText("現在のユーザー");
    await expect(page.getByTestId(`settings-user-current-badge-${targetId}`)).toHaveCount(0);

    const button = page.getByTestId(`settings-user-delete-${targetId}`);
    await expect(button).toBeEnabled();
    if (shoot) {
      await page.getByTestId("settings-user-list").scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${SHOTS_DIR}/00-list-${width}.png` });
    }
    await button.click();
    // タグ＝既定のステータス 3 件 ＋ 作った 1 件。登録＝1 件。プリセット＝0 件。
    await expect(page.getByTestId("settings-user-delete-counts")).toHaveText(
      "タグ 4 件 ・マイコンボの登録 1 件 ・カスタムプリセット 0 件も消えます。コンボとセットプレイは残ります。",
    );
    // M67-01 §4.4: 他プレイヤー比較の記録の件数は別の 1 行。
    await expect(page.getByTestId("settings-user-delete-player-compare")).toHaveText(
      "プレイヤー比較の記録 1 件も消えます。",
    );
    if (shoot) {
      await page.waitForTimeout(500); // ★撮影のときだけ。開く動きが終わるのを待つ
      await page.screenshot({ path: `${SHOTS_DIR}/01-confirm-${width}.png` });
    }

    await page.getByTestId("settings-user-delete-confirm").click();
    await expect(page.getByTestId(`settings-user-row-${targetId}`)).toHaveCount(0);
    // 2 人 → 1 人。残った人は「最後の 1 人」で押せない。
    await expect(page.getByTestId(`settings-user-delete-reason-${DEFAULT_USER_ID}`)).toHaveText(
      "最後の 1 人は削除できません。",
    );
    await expect(page.getByTestId(`settings-user-delete-${DEFAULT_USER_ID}`)).toBeDisabled();
    if (shoot) {
      await page.waitForTimeout(500); // ★撮影のときだけ。閉じる動きが終わるのを待つ
      await page.screenshot({ path: `${SHOTS_DIR}/02-after-delete-${width}.png` });
    }

    // 利用者 ・タグ ・登録は消え、コンボ本体は残る(論理削除もされていない)。
    const users = (await (await page.request.get("/api/users")).json()) as Array<{ id: number }>;
    expect(users.map((u) => u.id)).not.toContain(targetId);
    const combo = await page.request.get(`/api/combos/${comboId}`);
    expect(combo.status()).toBe(200);
    const body = (await combo.json()) as { deletedAt?: string | null; tags?: Array<{ id: number }> };
    expect(body.deletedAt ?? null).toBeNull();
    expect((body.tags ?? []).map((t) => t.id)).not.toContain(tagId);
    const list = await page.request.get(`/api/combos?character_id=${characterId}&include_drafts=true`);
    expect(list.ok()).toBeTruthy();
    expect(JSON.stringify(await list.json())).toContain(`M61-01 残るコンボ ${width}`);
    createdUsers.splice(createdUsers.indexOf(targetId), 1);
  });
}

test("既定のプリセットがその人のカスタムなら押せない", async ({ page, baseURL }) => {
  const cfg = (await (await page.request.get("/api/config")).json()) as { defaults: { presetId: number } };
  const originalPresetId = cfg.defaults.presetId;
  const targetId = await createUser(page.request, `M61-01 既定のプリセット ${Date.now()}`);

  const asTarget = await actAs(baseURL, targetId);
  const created = await asTarget.post("/api/presets", {
    data: { basePresetCode: "numeric", name: `M61-01 記法 ${Date.now()}` },
  });
  expect(created.status(), await created.text()).toBe(201);
  const presetId = ((await created.json()) as { id: number }).id;
  await asTarget.dispose();

  const put = await page.request.put("/api/config", { data: { defaults: { presetId } } });
  expect(put.ok(), await put.text()).toBeTruthy();
  try {
    await selectDefaultUser(page);
    await page.goto("/settings");
    await expect(page.getByTestId(`settings-user-delete-reason-${targetId}`)).toHaveText(
      "この人のプリセットが既定のプリセットになっています。設定で既定のプリセットを変えてから削除してください。",
    );
    await expect(page.getByTestId(`settings-user-delete-${targetId}`)).toBeDisabled();
    // ★サーバも拒む(画面を通らない要求でも消えない)。
    const del = await page.request.delete(`/api/users/${targetId}`);
    expect(del.status()).toBe(409);
    expect((await previewOf(page, targetId)).presets).toBe(1);
  } finally {
    await page.request.put("/api/config", { data: { defaults: { presetId: originalPresetId } } });
  }
});

test("最後の 1 人は押せない(サーバも拒む)", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByTestId(`settings-user-delete-reason-${DEFAULT_USER_ID}`)).toHaveText(
    "最後の 1 人は削除できません。",
  );
  await expect(page.getByTestId(`settings-user-delete-${DEFAULT_USER_ID}`)).toBeDisabled();
  const del = await page.request.delete(`/api/users/${DEFAULT_USER_ID}`);
  expect(del.status()).toBe(409);
  // ★1 人のときは自分自身でもある。理由は「最後の 1 人」が先に立つ(選び直す相手が居ない)。
  expect(((await del.json()) as { error: { code: string } }).error.code).toBe("user_delete_last_user");
});
