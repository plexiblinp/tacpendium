import { test, expect, type APIRequestContext, type Browser, type Page } from "@playwright/test";

// M48-05(CHANGE-249): 選んだ利用者をサーバのセッション(Cookie tacpendium_user)に持つ。
//
// ★本 spec は応答を差し替えない。実サーバの本物のセッションを通す
// (m22-02 / m22-08 は利用者の一覧とセッションを page.route で再現している)。
//
// ★★users 表は spec の間で共有される資源である。本 spec は 2 人目・3 人目を実際に作り、
// afterAll で debug ビルドだけの DELETE /api/debug/users/:id で消す。
// ⇒ 消し忘れると、以降の spec が「2 人以上でセッションが無い」になり、利用者のスコープを
//   持つ API が 428 で落ちる。★workers: 1 なので、本 spec の最中に他の spec は走らない。
//
// ★同じブラウザの 2 つのタブ＝同じ browser context の 2 ページ(Cookie を共有する)。
//   別の端末＝別の browser context(Cookie を共有しない)。

const created: number[] = [];

async function createUser(request: APIRequestContext, name: string): Promise<number> {
  const res = await request.post("/api/users", { data: { name } });
  expect(res.status(), `利用者の作成に失敗: ${await res.text()}`).toBe(201);
  const id = ((await res.json()) as { id: number }).id;
  created.push(id);
  return id;
}

async function deleteUser(request: APIRequestContext, id: number): Promise<void> {
  const res = await request.delete(`/api/debug/users/${id}`);
  expect([204, 404], `利用者の削除に失敗: ${res.status()}`).toContain(res.status());
  const i = created.indexOf(id);
  if (i >= 0) created.splice(i, 1);
}

/** ページの中から、同じオリジンの fetch でタグを作る(Cookie はブラウザが送る)。 */
async function createTagFromPage(
  page: Page,
  name: string,
): Promise<{ status: number; userId?: number; id?: number }> {
  return page.evaluate(async (tagName) => {
    const res = await fetch("/api/tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: tagName }),
    });
    const body = res.ok ? ((await res.json()) as { id: number; userId: number }) : undefined;
    return { status: res.status, userId: body?.userId, id: body?.id };
  }, name);
}

async function deleteTagFromPage(page: Page, id: number): Promise<void> {
  await page.evaluate(async (tagId) => {
    await fetch(`/api/tags/${tagId}?force=true`, { method: "DELETE" });
  }, id);
}

async function openContext(browser: Browser, baseURL: string | undefined) {
  return browser.newContext({ baseURL });
}

test.describe("M48-05 利用者のセッション(2 つのタブ)", () => {
  let secondId: number;
  let secondName: string;

  test.beforeAll(async ({ request }) => {
    secondName = `M48-05 ふたりめ ${Date.now()}`;
    secondId = await createUser(request, secondName);
  });

  test.afterAll(async ({ request }) => {
    for (const id of [...created]) {
      await deleteUser(request, id);
    }
    // ★後始末の確かめ: 既定の 1 人だけに戻っていること(以降の spec の前提)。
    const users = (await (await request.get("/api/users")).json()) as unknown[];
    expect(users.length, "利用者が 1 人へ戻っていない(以降の spec が 428 で落ちる)").toBe(1);
  });

  // §5「選ぶ・読む」
  test("選ぶと、同じブラウザの 2 つめのタブ・再読み込みで選択の画面が出ない", async ({
    browser,
    baseURL,
  }) => {
    const context = await openContext(browser, baseURL);
    const tab1 = await context.newPage();
    await tab1.goto("/combos");
    await expect(tab1.getByTestId("user-select-title")).toBeVisible();
    await tab1.getByTestId(`user-select-item-${secondId}`).click();
    await expect(tab1.getByTestId("header-current-user")).toContainText(secondName);

    // ★Cookie の属性(HttpOnly ・SameSite=Strict ・Path=/)。値は画面から読めない。
    const cookie = (await context.cookies()).find((c) => c.name === "tacpendium_user");
    expect(cookie, "tacpendium_user が付いていない").toBeTruthy();
    expect(cookie!.httpOnly).toBe(true);
    expect(cookie!.sameSite).toBe("Strict");
    expect(cookie!.path).toBe("/");
    expect(await tab1.evaluate(() => document.cookie)).not.toContain("tacpendium_user");

    const tab2 = await context.newPage();
    await tab2.goto("/combos");
    await expect(tab2.getByTestId("header-current-user")).toContainText(secondName);
    await expect(tab2.getByTestId("user-select-title")).toHaveCount(0);

    await tab1.reload();
    await expect(tab1.getByTestId("header-current-user")).toContainText(secondName);
    await expect(tab1.getByTestId("user-select-title")).toHaveCount(0);

    await context.close();
  });

  // §5「切り替える」
  test("1 つめのタブで選び直すと、2 つめのタブの次の操作がその利用者になる", async ({
    browser,
    baseURL,
  }) => {
    const context = await openContext(browser, baseURL);
    const tab1 = await context.newPage();
    await tab1.goto("/combos");
    await tab1.getByTestId(`user-select-item-${secondId}`).click();
    await expect(tab1.getByTestId("header-current-user")).toContainText(secondName);

    const tab2 = await context.newPage();
    await tab2.goto("/combos");
    await expect(tab2.getByTestId("header-current-user")).toContainText(secondName);

    // タブ 1 で既定の利用者(id=1)へ選び直す。
    await tab1.getByTestId("header-current-user").click();
    await expect(tab1.getByTestId("user-select-title")).toBeVisible();
    await tab1.getByTestId("user-select-item-1").click();
    await expect(tab1.getByTestId("user-select-title")).toHaveCount(0);

    // ★タブ 2 は再読み込みしていない。その次の書き込みが選び直した利用者として行われる。
    const tag = await createTagFromPage(tab2, `M48-05 切り替え ${Date.now()}`);
    expect(tag.status).toBe(201);
    expect(tag.userId, "タブ 2 の書き込みが古い利用者のまま").toBe(1);
    await deleteTagFromPage(tab2, tag.id!);

    // 再読み込みすれば、表示も選び直した利用者になる。
    await tab2.reload();
    await expect(tab2.getByTestId("header-current-user")).not.toContainText(secondName);

    await context.close();
  });

  // §5「別の端末」
  test("別の browser context(別の端末)では選択の画面が出る", async ({ browser, baseURL }) => {
    const deviceA = await openContext(browser, baseURL);
    const pageA = await deviceA.newPage();
    await pageA.goto("/combos");
    await pageA.getByTestId(`user-select-item-${secondId}`).click();
    await expect(pageA.getByTestId("header-current-user")).toContainText(secondName);

    const deviceB = await openContext(browser, baseURL);
    const pageB = await deviceB.newPage();
    await pageB.goto("/combos");
    await expect(pageB.getByTestId("user-select-title")).toBeVisible();

    await deviceA.close();
    await deviceB.close();
  });

  // §5「無効」: ★選んでいた利用者が DB から消えた(リストアで戻した DB に居ない)とき、
  // 選択の画面へ戻り、書き込みは拒まれる(別の利用者として保存しない)。
  test("選んでいた利用者が消えたら、書き込みを拒み、選択の画面へ戻る", async ({
    browser,
    baseURL,
    request,
  }) => {
    const thirdName = `M48-05 さんにんめ ${Date.now()}`;
    const thirdId = await createUser(request, thirdName);

    const context = await openContext(browser, baseURL);
    const page = await context.newPage();
    await page.goto("/combos");
    await page.getByTestId(`user-select-item-${thirdId}`).click();
    await expect(page.getByTestId("header-current-user")).toContainText(thirdName);

    await deleteUser(request, thirdId);

    // ★書き込みは 428。既定の利用者として保存されていないこと。
    const tagName = `M48-05 消えた人 ${Date.now()}`;
    const tag = await createTagFromPage(page, tagName);
    expect(tag.status, "消えた利用者のセッションでの書き込みが通った").toBe(428);
    // ★残っている利用者(既定 ・2 人目)のどちらのタグにもなっていないこと。
    const probe = await openContext(browser, baseURL);
    for (const userId of [1, secondId]) {
      const put = await probe.request.put("/api/session/user", { data: { userId } });
      expect(put.status()).toBe(200);
      const tags = (await (await probe.request.get("/api/tags")).json()) as Array<{ name: string }>;
      expect(
        tags.some((t) => t.name === tagName),
        `拒んだはずのタグが利用者 ${userId} のものとして残った`,
      ).toBe(false);
    }
    await probe.close();

    // 428 を受けた画面は選択の画面へ戻る(再読み込みしなくても)。
    await expect(page.getByTestId("user-select-title")).toBeVisible();
    await expect(page.getByTestId(`user-select-item-${thirdId}`)).toHaveCount(0);

    await context.close();
  });
});
