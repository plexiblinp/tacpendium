import { test, expect, type Page } from "@playwright/test";

import { ryuCharacterId } from "./support/character";
import { minimalDraftSteps } from "./support/draft-combo";
import { deleteCombos } from "./support/recipe-view";
import { createSetup } from "./support/setup-link";

// @e2e-watch: combo-table-width
// ↑ 共有の表の部品(ComboTable 系)の幅を測る spec の目印(scripts/e2e-specs-for-files.sh ・scripts/check-e2e-watch.sh)。

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273)。dev DB・dev サーバには影響しない。
//
// M69-01 §4.3: 画面の言語が en で、一覧の表に備考列を出すと、幅 1280 で表が枠を横にはみ出していた
//   (followup `combo-list-en-overflow-1280-memo-column`。着手時の実測＝1280 で 122px ・1440 で 34px)。
//   広げていたのは見出しの「STARTING POSITION」「OPPONENT STANCE」(大文字 ・折り返さない)であり、
//   en の見出しを「Position」「Stance」へ短くした(§9.4-2 の決定。表の部品の余白 ・列は変えていない)。
//   ★幅の E2E は ja しか見ていなかった(m56-05 ・m44-02)。本 spec は同じ形(セットプレイを持つ行 ・
//   備考列 ON ・長い備考 ・タグ)を en で見る。
//
// ★英語はブラウザの言語(en-US)で選ぶ(保存が無いので英語で開く＝M51-01)。
// ★判定キーは本 spec 固有にする(教訓 E-232)。本 spec 専用のタグを作り、作ったコンボに付け、一覧をそのタグで絞る。
// ★サーバの共有状態を書き換えない。触るのは自分で作ったコンボとタグだけである
//   (マイコンボのステータスのタグは、無いときだけ作り、作ったときだけ消す)。

test.use({ locale: "en-US" });

const STAMP = `m6901-${Date.now()}`;
const COLUMNS_KEY = "combo-list-columns-v1";
const openAria = (id: number) => `Edit here (combo ${id})`;

async function overflowOf(page: Page): Promise<number> {
  return page
    .locator("table")
    .first()
    .evaluate((t) => {
      const wrap = t.parentElement as HTMLElement;
      return wrap.scrollWidth - wrap.clientWidth;
    });
}

test.describe("M69-01 en の一覧の幅", () => {
  let comboIds: number[] = [];
  let tagId: number | null = null;

  test.afterEach(async ({ request }) => {
    await deleteCombos(request, comboIds).catch(() => undefined);
    if (tagId != null) await request.delete(`/api/tags/${tagId}`).catch(() => undefined);
    comboIds = [];
    tagId = null;
  });

  for (const width of [1280, 1440]) {
    test(`幅 ${width}: en ・備考列 ON ・セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる`, async ({
      page,
      request,
    }) => {
      const characterId = await ryuCharacterId(page);
      // ★タグの名前は短くする(実際より長い名前のタグが列を広げないため)。
      const tagRes = await request.post("/api/tags", {
        data: { name: `m6901-${Math.random().toString(36).slice(2, 8)}` },
      });
      expect(tagRes.ok(), `タグ作成失敗: ${tagRes.status()} ${await tagRes.text()}`).toBeTruthy();
      tagId = ((await tagRes.json()) as { id: number }).id;

      const statusTags = (await (await request.get("/api/tags?category=mycombo_status")).json()) as Array<{
        id: number;
        name: string;
      }>;
      let statusTagId = statusTags.find((t) => t.name === "使用中")?.id;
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
        const res = await request.post("/api/combos", {
          data: {
            characterId,
            isDraft: true,
            memo: `${STAMP}-0`,
            steps: minimalDraftSteps(),
            tagIds: [tagId],
          },
        });
        expect(res.ok(), `コンボ作成失敗: ${res.status()} ${await res.text()}`).toBeTruthy();
        const id = ((await res.json()) as { id: number }).id;
        comboIds = [id];
        await createSetup(page, id, characterId, `${STAMP}-setplay`);
        // マイコンボへ出すため「使用中」のタグを付け、長い備考にする(m56-05 と同じ手順＝PATCH で付ける)。
        const current = (await (await request.get(`/api/combos/${id}`)).json()) as { version: number };
        const patched = await request.patch(`/api/combos/${id}`, {
          data: {
            version: current.version,
            tagIds: [tagId, statusTagId],
            memo: `${STAMP} long memo for the starter`,
          },
        });
        expect(patched.ok(), await patched.text()).toBeTruthy();

        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/combos?character_id=${characterId}&tag_ids=${tagId}`);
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

        await page.goto(`/combos?character_id=${characterId}&tag_ids=${tagId}`);
        await expect(page.locator("html")).toHaveAttribute("lang", "en");
        const row = page.locator("tr", { has: page.getByRole("button", { name: openAria(id) }) });
        await expect(row.getByTestId("combo-setup-tree-toggle")).toBeVisible();
        // 見出しは短い訳(§9.4-2)。★備考列が出ていること(はみ出しの条件)も見る。
        const head = page.locator("table").first().locator("thead");
        await expect(head.getByText("Position", { exact: true })).toBeVisible();
        await expect(head.getByText("Stance", { exact: true })).toBeVisible();
        await expect(head.getByText("Memo", { exact: true })).toBeVisible();
        expect(await overflowOf(page), `一覧(閉じた) ・幅 ${width}`).toBeLessThanOrEqual(0);

        await page.getByRole("button", { name: openAria(id) }).click();
        await expect(page.getByTestId("combo-editor-damage")).toBeVisible({ timeout: 20000 });
        expect(await overflowOf(page), `一覧(開いた) ・幅 ${width}`).toBeLessThanOrEqual(0);

        await page.goto(`/mycombo?character_id=${characterId}`);
        // ★備考は列の幅で「…」へ切られる(en は語が長い)。⇒ 先頭の固有の印(STAMP)で行を引く。
        const myRow = page.locator("tr", { hasText: STAMP });
        await expect(myRow).toHaveCount(1);
        await expect(myRow.getByTestId("combo-setup-tree-toggle")).toBeVisible();
        expect(await overflowOf(page), `マイコンボ ・幅 ${width}`).toBeLessThanOrEqual(0);
      } finally {
        // ★レビュー 低-3: タグを消す前にコンボを消す(コンボに付いたままのタグを消しに行かない)。
        //   afterEach は消し済みの id に対して空振りするだけである。
        await deleteCombos(request, comboIds).catch(() => undefined);
        if (createdStatusTag) await request.delete(`/api/tags/${statusTagId}`).catch(() => undefined);
      }
    });
  }
});
