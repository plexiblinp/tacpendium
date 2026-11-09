import { expect, test, type Page } from "@playwright/test";
import { minimalDraftSteps } from "./support/draft-combo";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M51-01: 言語の仕組み(DES-002 §5.4)。
//   (1) 選んだ言語は保存され、再読み込みの後もその言語で開く。<html lang> も合う。
//   (2) 保存が無いときは、ブラウザの言語から推定する(英語のブラウザ → 英語)。
//   (3) 検証のエラーは、コードに訳文が在れば選んだ言語の訳文で出る。
// ★playwright.config.ts はブラウザの言語を ja-JP に揃えてある(既存の spec は日本語の文言で見る)。
//   ⇒ (2) だけ test.use で en-US に替える。

async function initializeConfig(page: Page) {
  // ★使い捨ての DB は未初期化のため /wizard へ遷移する。PUT /api/config で初期化する(m19-01 と同じ)。
  const res = await page.request.put("/api/config", { data: {} });
  expect(res.ok(), `config 初期化失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
}

test.describe("M51-01 言語の保存 ・推定", () => {
  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
  });

  test("(1) 設定で English を選ぶ → 再読み込み → 英語のまま ・<html lang=\"en\">", async ({ page }) => {
    await page.goto("/settings");
    // 日本語のブラウザなので日本語で始まる
    await expect(page.getByRole("heading", { level: 2, name: "基本設定" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");

    await page.getByTestId("settings-language-select").selectOption("en");
    await expect(page.getByRole("heading", { level: 2, name: "Basic Settings" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "Basic Settings" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("settings-language-select")).toHaveValue("en");

    // 日本語へ戻しても保存される(後始末を兼ねる)
    await page.getByTestId("settings-language-select").selectOption("ja");
    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "基本設定" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  });
});

test.describe("M51-01 ブラウザが英語のとき", () => {
  test.use({ locale: "en-US" });

  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
  });

  test("(2) 保存が無ければ初回から英語 ・<html lang=\"en\">", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("heading", { level: 2, name: "Basic Settings" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("settings-language-select")).toHaveValue("en");
  });
});

test.describe("M51-01 エラーのコードから訳文", () => {
  test.beforeEach(async ({ page }) => {
    await initializeConfig(page);
  });

  test("(3) 検証のエラー(VAL-C09)は英語を選ぶと英語の訳文で出る", async ({ page }) => {
    const chars = (await (await page.request.get("/api/games/1/characters")).json()).items as Array<{
      id: number;
      code: string;
    }>;
    const ryu = chars.find((c) => c.code === "ryu");
    if (!ryu) throw new Error("seed に ryu が見つからない");
    const created = await page.request.post("/api/combos", {
      data: { characterId: ryu.id, isDraft: true, memo: `e2e-m51-01-${Date.now()}`, steps: minimalDraftSteps() },
    });
    expect(created.ok(), `combo 作成失敗: ${created.status()} ${await created.text()}`).toBeTruthy();
    const id = (await created.json()).id as number;

    // ★昇格(PATCH)の応答を、サーバが VAL-C09 を返した形に差し替える。
    //   サーバの実物の昇格で出る検証は VAL-C15(必須欄。値を文面に埋め込むため訳文を持たない＝
    //   指示書 §4.5)であり、訳文の在るコードを画面の経路で出すには応答を固定するのが確実である。
    //   ★文面(message)はサーバの実際の文面と同じにしてある(internal/service/validation/combo.go)。
    await page.route(`**/api/combos/${id}`, async (route) => {
      if (route.request().method() !== "PATCH") return route.fallback();
      await route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            code: "validation_failed",
            message: "バリデーションエラーがあります",
            details: {
              validations: {
                issues: [
                  { code: "VAL-C09", severity: "error", field: "steps", message: "レシピが空です。少なくとも 1 ステップ必要です" },
                ],
              },
            },
          },
        }),
      });
    });

    await page.goto("/settings");
    await page.getByTestId("settings-language-select").selectOption("en");
    await page.goto(`/combos/${id}`);
    await page.getByRole("button", { name: "Promote to final" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "OK" }).click();

    await expect(page.getByText("The recipe is empty. At least 1 step is required")).toBeVisible();
    await expect(page.getByText("レシピが空です。少なくとも 1 ステップ必要です")).toHaveCount(0);

    // 後始末
    await page.unroute(`**/api/combos/${id}`);
    await page.request.delete(`/api/combos/${id}`);
  });
});
