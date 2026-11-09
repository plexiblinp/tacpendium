import { expect, test } from "@playwright/test";

import { characterOf } from "./support/character";
import { minimalDraftSteps } from "./support/draft-combo";
import { openRecipeTab } from "./support/editor-input";
import { dataNames, expectNoJapanese, initializeConfig } from "./support/no-japanese";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M51-02a §4.6: 英語を選んで開いた本サブの画面(コンボの新規 ・編集 ・セットプレイの編集 ・
//   プリセットの一覧 ・編集 ・技の編集)に、データの名前のほかに日本語が残らないことを見張る。
//
// 拾い方(M51-RESEARCH-01 §2.7 と同じ): テキストノード ・aria-label ・placeholder ・title。
//   ★★M51-02c: 拾い方は `support/no-japanese.ts` 1 本へ寄せた(本 spec の中に在った写しを消した)。
//     共通ヘッダの除外も外した(ヘッダは M51-02c で訳のキーへ移した)。
// データの名前の除き方: 画面に目印を足さず、**API からデータの名前を集め、テキストから取り除いてから**
//   日本語の有無を見る(技の表記＝全プリセットのエイリアス ・技の nameJa ・プリセット名 ・タグ名)。
//   ⇒ 除く範囲は「データとして DB に在る文字列そのもの」に限られる(要素の種類で丸ごと外さない)。
//   ★キャラ名は除かない(en では英語の名前が出るべきもの＝D-1208 #8)。
// ★ブラウザの言語を en-US にする(保存が無いので英語で開く＝M51-01)。

test.use({ locale: "en-US" });

test.describe("M51-02a 英語の画面に日本語が残らない(エディタ系 ・プリセット ・技の編集)", () => {
  let data: string[] = [];
  let characterId = 0;

  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
    const ryu = await characterOf(page.request, "ryu");
    characterId = ryu.id;
    data = await dataNames(page, [characterId]);
  });

  test("コンボの新規(全タブ ・キーボードの設定 ・コントローラの較正)", async ({ page }) => {
    await page.goto(`/combos/new?character=${characterId}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    // ★キャラ固有状態の名前は英語(name_en)で出る(開発者の確認で判明した漏れ)。
    //   ★下の「日本語が残らない」では見えない——リュウの状態名「電刃錬気」は同名の技が在り、
    //     データの名前として除かれてしまう。⇒ 英語の名前が出ることを直接見る。
    const chars = (await (await page.request.get("/api/games/1/characters")).json()).items as Array<{
      id: number;
      customStates?: string;
    }>;
    // customStates は `{"states":[…]}` の JSON 文字列(customStates.ts の parseCustomStateDefs と同じ形)。
    const defs = (JSON.parse(chars.find((c) => c.id === characterId)?.customStates ?? "{}") as {
      states?: Array<{ name_en?: string }>;
    }).states ?? [];
    const namesEn = defs.map((d) => d.name_en).filter((x): x is string => !!x);
    expect(namesEn.length, "リュウのキャラ固有状態に name_en が無い").toBeGreaterThan(0);
    // ★欄は閉じているタブ(hidden)に在ることがある。⇒ 見えるかではなく、DOM に英語の名前が在るかを見る。
    for (const name of namesEn) await expect(page.getByText(name, { exact: false }).first()).toBeAttached();
    await expect(page.getByRole("tablist").first()).toBeVisible();
    const tabs = page.getByRole("tab");
    const n = await tabs.count();
    expect(n).toBeGreaterThan(1);
    for (let i = 0; i < n; i++) {
      await tabs.nth(i).click();
      await expectNoJapanese(page, data, `/combos/new タブ ${i + 1}`);
    }
    // ダイアログ(§4.6「展開 ・ダイアログ ・タブで出る要素」): レシピタブの物理入力の 2 つ。
    await openRecipeTab(page);
    await page.getByTestId("recipe-keyboard-configure").first().click();
    await expect(page.getByTestId("recipe-keyboard-dialog")).toBeVisible();
    await expectNoJapanese(page, data, "/combos/new キーボードの設定");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("recipe-keyboard-dialog")).toBeHidden();
    await page.getByTestId("recipe-gamepad-calibrate").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoJapanese(page, data, "/combos/new コントローラ設定(較正)");
  });

  test("コンボの編集(全タブ)", async ({ page }) => {
    const created = await page.request.post("/api/combos", {
      data: { characterId, isDraft: true, memo: `e2e-m51-02a-${Date.now()}`, steps: minimalDraftSteps() },
    });
    expect(created.ok(), await created.text()).toBeTruthy();
    const id = (await created.json()).id as number;
    await page.goto(`/combos/${id}/edit`);
    await expect(page.getByRole("tablist").first()).toBeVisible();
    // キャラ名は英語(D-1208 #8)
    await expect(page.getByText("Ryu").first()).toBeVisible();
    const tabs = page.getByRole("tab");
    const n = await tabs.count();
    for (let i = 0; i < n; i++) {
      await tabs.nth(i).click();
      await expectNoJapanese(page, data, `/combos/${id}/edit タブ ${i + 1}`);
    }
  });

  test("セットプレイの新規", async ({ page }) => {
    const created = await page.request.post("/api/combos", {
      data: { characterId, isDraft: true, memo: `e2e-m51-02a-setup-${Date.now()}`, steps: minimalDraftSteps() },
    });
    expect(created.ok(), await created.text()).toBeTruthy();
    const id = (await created.json()).id as number;
    await page.goto(`/combos/${id}/setups/new`);
    await expect(page.getByText("Ryu").first()).toBeVisible();
    await expectNoJapanese(page, data, `/combos/${id}/setups/new`);
  });

  test("プリセットの一覧と編集", async ({ page }) => {
    await page.goto("/presets");
    await expect(page.getByTestId("preset-count")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/presets");

    const presets = (await (await page.request.get("/api/presets")).json()) as
      | Array<{ id: number; isBuiltin: boolean }>
      | { items: Array<{ id: number; isBuiltin: boolean }> };
    const list = Array.isArray(presets) ? presets : presets.items;
    const builtin = list.find((p) => p.isBuiltin);
    expect(builtin).toBeTruthy();
    await page.goto(`/presets/${builtin!.id}/edit?character=${characterId}`);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, `/presets/${builtin!.id}/edit`);
  });

  test("技の編集", async ({ page }) => {
    // ★?character= は code を取る(MovesEditGridPage)。
    await page.goto("/moves/edit?character=ryu");
    await expect(page.getByRole("table").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoJapanese(page, data, "/moves/edit");
  });
});
