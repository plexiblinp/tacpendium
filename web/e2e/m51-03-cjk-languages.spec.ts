import { expect, test, type Page } from "@playwright/test";

import { ryuCharacterId } from "./support/character";
import { createCombo } from "./support/setup-link";
import { apiData, dataNames, expectNoKana, initializeConfig, localeText } from "./support/no-japanese";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M51-03 §1.2-6: 中国語(簡体 ・繁体)・韓国語のブラウザで主な画面(一覧 ・エディタ ・設定 ・ウィザード)を開き、
//   <html lang> がその言語のコードになり、かな(日本語の写し忘れ)が残らないことを見る。
// ★かなを見る(中国語は漢字が日本語と重なるため漢字では見ない＝指示書 §4.4)。データの名前は除く(support/no-japanese.ts)。
// ★ブラウザの言語を各言語にする(保存が無いので推定でその言語で開く＝§3.3-3)。

const CASES = [
  { browser: "zh-CN", lang: "zh-Hans" },
  { browser: "zh-TW", lang: "zh-Hant" },
  { browser: "ko-KR", lang: "ko" },
] as const;

async function seed(page: Page, tag: string) {
  await initializeConfig(page);
  const characterId = await ryuCharacterId(page);
  const comboId = await createCombo(page, characterId, null, `e2e-m51-03-${tag}-${Date.now()}`);
  const data = [
    ...(await dataNames(page, [characterId])),
    // ★他の spec が作ったコンボのメモ ・レシピの文字列(全数の E2E では一覧に出る)。
    ...(await apiData(page, [`/api/combos?character_id=${characterId}`, `/api/combos/${comboId}`])),
  ].sort((a, b) => b.length - a.length);
  return { characterId, comboId, data };
}

for (const { browser, lang } of CASES) {
  test.describe(`M51-03 ${lang}(ブラウザ ${browser})の画面にかなが残らない`, () => {
    test.use({ locale: browser });

    test("一覧 ・エディタ(全タブ)・設定", async ({ page }) => {
      const { characterId, comboId, data } = await seed(page, lang);

      await page.goto(`/combos?character_id=${characterId}`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("link", { name: localeText(lang, "header.nav.combos") }).first()).toBeAttached();
      await page.waitForLoadState("networkidle");
      await expectNoKana(page, data, `${lang} /combos`);

      await page.goto(`/combos/${comboId}/edit`);
      await expect(page.getByRole("tablist").first()).toBeVisible();
      // キャラ名は英語名(指示書 §9.4-2 (a))
      await expect(page.getByText("Ryu").first()).toBeVisible();
      const tabs = page.getByRole("tab");
      const n = await tabs.count();
      expect(n).toBeGreaterThan(1);
      for (let i = 0; i < n; i++) {
        await tabs.nth(i).click();
        await expectNoKana(page, data, `${lang} /combos/${comboId}/edit タブ ${i + 1}`);
      }

      await page.goto("/settings");
      await expect(page.getByTestId("settings-language-select")).toHaveValue(lang);
      await page.waitForLoadState("networkidle");
      await expectNoKana(page, data, `${lang} /settings`);
    });

    // ★初回ウィザード。使い捨てスタックは他の spec が初期化済みにするため、GET /api/config の isInitialized だけを
    //   false に差し替えて /wizard を開く(M51-02c の spec と同じ形)。完了の PUT は送らない(Step 4 までで止める)。
    test("初回ウィザード(Step 1〜4。言語の選択はこの言語 ・Step 4 の初期選択は SRK)", async ({ page }) => {
      await initializeConfig(page);
      const characterId = await ryuCharacterId(page);
      const data = await dataNames(page, [characterId]);
      await page.route("**/api/config", async (route) => {
        const res = await route.fetch({ method: "GET" });
        await route.fulfill({ response: res, json: { ...(await res.json()), isInitialized: false } });
      });

      await page.goto("/");
      await expect(page).toHaveURL(/\/wizard$/);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      const next = () => page.getByRole("button", { name: localeText(lang, "wizard.next") });

      await expectNoKana(page, data, `${lang} wizard step 1`);
      await next().click();
      // Step 2: 推定した言語が選ばれており、選択肢は 5 つ
      await expect(page.getByTestId(`wizard-language-${lang}`)).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator('[data-testid^="wizard-language-"]')).toHaveCount(5);
      await expectNoKana(page, data, `${lang} wizard step 2`);
      await next().click();
      await page.waitForLoadState("networkidle");
      await expectNoKana(page, data, `${lang} wizard step 3`);
      await next().click();
      // Step 4: 初期選択は SRK(指示書 §9.4-3 (a))
      await expect(page.getByRole("combobox").first()).toContainText(localeText(lang, "preset.builtin.srk.name"));
      await expectNoKana(page, data, `${lang} wizard step 4`);
    });
  });
}

// ★言語の保存(§7.1-3 (a) の機械の側)。日本語で開き、設定画面で한국어 を選ぶと替わり、再読み込みしても保たれる。
test.describe("M51-03 設定画面で韓国語を選ぶと保たれる", () => {
  test.use({ locale: "ja-JP" });

  test("설정 → 한국어 → 再読み込みしても韓国語(<html lang=ko>)", async ({ page }) => {
    await initializeConfig(page);
    await page.goto("/settings");
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");

    await page.getByTestId("settings-language-select").selectOption("ko");
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await expect(page.getByRole("link", { name: localeText("ko", "header.nav.combos") }).first()).toBeAttached();

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await expect(page.getByTestId("settings-language-select")).toHaveValue("ko");
    await expect(page.getByRole("link", { name: localeText("ko", "header.nav.combos") }).first()).toBeAttached();

    // 後片付け: 日本語へ戻す(同じブラウザの文脈を使う後続のテストへ持ち越さない)
    await page.getByTestId("settings-language-select").selectOption("ja");
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  });
});
