import { expect, test, type Page } from "@playwright/test";

import { ryuCharacterId } from "./support/character";
import { createCombo, createSetup } from "./support/setup-link";
import { apiData, dataNames, enText, expectNoJapanese, initializeConfig } from "./support/no-japanese";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M51-02c §4.7: 英語を選んで開いた本サブの画面(一覧 ・マイコンボ ・詳細 ・比較 ・ゴミ箱 ・タグ ・設定 ・
//   プリセット ・既存のセットプレイの編集 /setups/:id)・共通ヘッダ ・初回ウィザード(Step 1〜8)に、
//   データの名前のほかに日本語が残らないことを見張る。
// ★拾い方は support/no-japanese.ts(共通ヘッダも見る。RecipeText の技の表記 ・title は data-i18n-data の印で除く)。
// ★ブラウザの言語を en-US にする(保存が無いので英語で開く＝M51-01)。

test.use({ locale: "en-US" });

async function seed(page: Page, tag: string) {
  await initializeConfig(page);
  const characterId = await ryuCharacterId(page);
  const comboId = await createCombo(page, characterId, null, `e2e-m51-02c-${tag}-${Date.now()}`);
  const setupId = await createSetup(page, comboId, characterId, `e2e-m51-02c-${tag}-setup-${Date.now()}`);
  const trashedId = await createCombo(page, characterId, null, `e2e-m51-02c-${tag}-trash-${Date.now()}`);
  const del = await page.request.delete(`/api/combos/${trashedId}`);
  expect(del.ok(), await del.text()).toBeTruthy();
  const data = [
    ...(await dataNames(page, [characterId])),
    // ★他の spec が作ったコンボのメモ ・セットプレイの名前 ・レシピの文字列(全数の E2E では一覧に出る)。
    ...(await apiData(page, [
      `/api/combos?character_id=${characterId}`,
      `/api/combos?character_id=${characterId}&only_deleted=true`,
      `/api/setups?characterId=${characterId}`,
      `/api/setups?characterId=${characterId}&onlyDeleted=true`,
      `/api/combos/${comboId}`,
    ])),
  ].sort((a, b) => b.length - a.length);
  return { characterId, comboId, setupId, trashedId, data };
}

test.describe("M51-02c 英語の画面に日本語が残らない(残りの画面 ・共通ヘッダ)", () => {
  test("一覧 ・マイコンボ ・詳細 ・セットプレイ(/setups/:id)", async ({ page }) => {
    const { characterId, comboId, setupId, data } = await seed(page, "pages");

    await page.goto(`/combos?character_id=${characterId}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("link", { name: enText("header.nav.combos") }).first()).toBeAttached();
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/combos");

    await page.goto(`/mycombo?character_id=${characterId}`);
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/mycombo");

    await page.goto(`/combos/${comboId}`);
    await expect(page.locator(`a[href="/combos/${comboId}/setups/new"]`)).toBeVisible();
    await page.waitForLoadState("networkidle");
    // ★見張りを先に回す(本サブで移した文言が日本語へ戻ったとき、汎用の見張りで赤になることを示すため)。
    await expectNoJapanese(page, data, `/combos/${comboId}`);
    await expect(page.getByText(enText("comboDetail.setups.add"))).toBeVisible();

    // ★既存のセットプレイの編集(followup `e2e-setup-edit-en`)
    await page.goto(`/setups/${setupId}`);
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Ryu").first()).toBeVisible();
    await expectNoJapanese(page, data, `/setups/${setupId}`);
  });

  test("比較 ・比較の追加 ・ゴミ箱 ・ゴミ箱の詳細", async ({ page }) => {
    const { comboId, trashedId, data } = await seed(page, "compare");

    await page.goto(`/compare?ids=${comboId}`);
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/compare");
    await page.getByRole("button", { name: enText("compare.addCombo") }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/compare 追加のダイアログ");
    await page.keyboard.press("Escape");

    await page.goto("/trash");
    // ★捨てたコンボの行が出ていることを確かめてから見る(空の画面を見て緑にしない)。
    await expect(page.locator(`a[href="/trash/combos/${trashedId}"]`)).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/trash");

    await page.goto(`/trash/combos/${trashedId}`);
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, `/trash/combos/${trashedId}`);
  });

  test("タグ ・設定 ・プリセット(組み込みの英語名)", async ({ page }) => {
    const { data } = await seed(page, "settings");

    await page.goto("/tags/manage");
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/tags/manage");

    await page.goto("/settings");
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/settings");

    // ★組み込みプリセットの名前は英語名(D-1240)。DB の日本語名は除く対象に入れていない。
    await page.goto("/presets");
    await expect(page.getByText(enText("preset.builtin.srk.name")).first()).toBeVisible();
    await expect(page.getByText(enText("preset.builtin.numeric.name")).first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/presets");
  });
});

// ★共通ヘッダの言語の切り替え(§4.7 の 2 本目)。日本語で開き、ヘッダで English へ替える。
test.describe("M51-02c 共通ヘッダの言語の切り替え", () => {
  test.use({ locale: "ja-JP" });

  test("ヘッダで English を選ぶと替わり、再読み込みしても英語のまま(<html lang=en>)", async ({ page }) => {
    await initializeConfig(page);
    await page.goto("/combos");
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    await expect(page.getByRole("link", { name: "コンボ一覧" }).first()).toBeAttached();

    await page.getByTestId("header-language").click();
    await page.getByTestId("header-language-en").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("link", { name: enText("header.nav.combos") }).first()).toBeAttached();

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("link", { name: enText("header.nav.combos") }).first()).toBeAttached();

    // 後片付け: 日本語へ戻す(同じブラウザの文脈を使う後続のテストへ持ち越さない)
    await page.getByTestId("header-language").click();
    await page.getByTestId("header-language-ja").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  });
});

// ★初回ウィザード(§4.4 ・§4.7)。使い捨てスタックは他の spec が初期化済みにするため、
//   GET /api/config の isInitialized だけを false に差し替えて /wizard を開く。
//   ★完了の PUT は横取りして中身(presetId)を記録するだけで、実物の設定は書き換えない。
test.describe("M51-02c 初回ウィザードを英語で通す", () => {
  test("Step 1〜8(LAN を有効にして全段)に日本語が残らず、Step 4 の初期選択は SRK", async ({ page }) => {
    await initializeConfig(page);
    const characterId = await ryuCharacterId(page);
    const data = await dataNames(page, [characterId]);
    const presets = (await (await page.request.get("/api/presets")).json()) as Array<{
      id: number;
      code: string;
      isBuiltin: boolean;
    }>;
    const srk = presets.find((p) => p.isBuiltin && p.code === "srk");
    expect(srk, "組み込みの SRK が無い").toBeTruthy();

    let putBody: { defaults?: { presetId?: number } } | null = null;
    await page.route("**/api/config", async (route) => {
      const req = route.request();
      const res = await route.fetch({ method: "GET" });
      const json = await res.json();
      if (req.method() === "PUT") putBody = req.postDataJSON();
      await route.fulfill({ response: res, json: { ...json, isInitialized: false } });
    });

    await page.goto("/");
    await expect(page).toHaveURL(/\/wizard$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const next = () => page.getByRole("button", { name: enText("wizard.next") });

    // Step 1 ようこそ
    await expectNoJapanese(page, data, "wizard step 1");
    await next().click();
    // Step 2 言語(English を選ぶ)
    await page.getByTestId("wizard-language-en").click();
    await expectNoJapanese(page, data, "wizard step 2");
    await next().click();
    // Step 3 キャラ(キャラ名は英語)
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "wizard step 3");
    await next().click();
    // Step 4 プリセット(初期選択は SRK ＝英語名)
    await expect(page.getByRole("combobox").first()).toContainText(enText("preset.builtin.srk.name"));
    await expectNoJapanese(page, data, "wizard step 4");
    await page.getByRole("combobox").first().click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expectNoJapanese(page, data, "wizard step 4 の選択肢");
    await page.keyboard.press("Escape");
    await next().click();
    // Step 5 ネットワーク(LAN を有効に ＝ Step 6 ・7 を出す)
    await page.getByRole("button", { name: enText("wizard.step5.lanEnable") }).click();
    await expect(page.getByTestId("wizard-lan-warning")).toBeVisible();
    await expectNoJapanese(page, data, "wizard step 5");
    await next().click();
    // Step 6 LAN の情報
    await expectNoJapanese(page, data, "wizard step 6");
    await next().click();
    // Step 7 パスワード(設定しない ⇒ 同意へ)
    await expect(page.getByTestId("auth-set-password")).toBeVisible();
    await expectNoJapanese(page, data, "wizard step 7");
    await page.getByTestId("auth-set-password-skip").click();
    await expectNoJapanese(page, data, "wizard step 7 の同意");
    await page.getByTestId("wizard-lan-consent-check").click();
    await page.getByTestId("wizard-lan-consent-next").click();
    // Step 8 完了
    await expectNoJapanese(page, data, "wizard step 8");
    await page.getByRole("button", { name: enText("wizard.step7.finish") }).click();

    await expect.poll(() => putBody?.defaults?.presetId).toBe(srk!.id);
  });
});
