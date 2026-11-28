import { test, expect } from "@playwright/test";

import { buildComboCsv, commitImport, deleteCombosByMemoPrefix } from "./support/combo-io";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// M57-01 F-01: コンボの local_id が数値の CSV で、選ばなかった行を親に持つセットプレイが、
// 同じ番号の無関係な既存コンボへ付かない(プレビューも ×)。
// ★着手前は数値の local_id を既存コンボの id とみなし、既存コンボへ付けて「created」と報告していた。
// ★サーバの共有状態を書き換えない。触るのは自分で作ったコンボだけである。

const MEMO_PREFIX = "e2e-m57-01-";

test.describe("M57-01 CSV の数値の local_id", () => {
  test("選ばなかった行のセットプレイは、同じ番号の既存コンボへ付かない", async ({ page, request }) => {
    await deleteCombosByMemoPrefix(request, MEMO_PREFIX);
    const ts = Date.now();

    const movesRes = await request.get("/api/moves?character_id=1");
    expect(movesRes.ok()).toBeTruthy();
    const moves = (await movesRes.json()).items as Array<{ id: number; code: string }>;
    expect(moves.length).toBeGreaterThan(4);

    // ── 既存のコンボ(この id と同じ番号の local_id を CSV に書く) ──
    const existingRes = await request.post("/api/combos", {
      data: { characterId: 1, isDraft: true, memo: `${MEMO_PREFIX}existing-${ts}`, steps: [{ stepOrder: 1, moveId: moves[0].id }] },
    });
    expect(existingRes.ok()).toBeTruthy();
    const existing = (await existingRes.json()) as { id: number };
    const numericLocal = String(existing.id);

    try {
      const recipe = (codes: string[]) =>
        JSON.stringify(codes.map((c) => ({ move_code: c, modifiers: {} })));
      const comboCsv = buildComboCsv([
        {
          local_id: numericLocal,
          character_code: "ryu",
          is_draft: "false",
          damage: "1234",
          knockdown_advantage: "30",
          memo: `${MEMO_PREFIX}unselected-${ts}`,
          recipe: recipe([moves[1].code, moves[2].code]),
        },
        {
          local_id: `other-${ts}`,
          character_code: "ryu",
          is_draft: "false",
          damage: "1234",
          knockdown_advantage: "31",
          memo: `${MEMO_PREFIX}selected-${ts}`,
          recipe: recipe([moves[3].code, moves[4].code]),
        },
      ]);
      const setupName = `m57-01-setup-${ts}`;
      const setupCsv = [
        "parent_combo_local_id,name,description,recipe",
        `${numericLocal},${setupName},,"${recipe([moves[0].code]).replace(/"/g, '""')}"`,
      ].join("\n");

      // ── プレビュー ──
      await page.goto("/import/combo");
      await page.getByLabel("コンボ CSV / zip(必須)").setInputFiles({
        name: "m57-01-combos.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(comboCsv, "utf-8"),
      });
      await page.getByLabel(/セットプレイ CSV/).setInputFiles({
        name: "m57-01-setups.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(setupCsv, "utf-8"),
      });
      await page.getByRole("button", { name: "プレビュー" }).click();

      // 数値の local_id の行(1 行目)を選ばない。
      const firstRow = page.getByLabel("1行目を取込対象にする");
      await expect(firstRow).toBeChecked({ timeout: 20000 });
      await firstRow.click();
      await expect(firstRow).not.toBeChecked();

      // ★プレビューも ×(着手前は「数値＝既存コンボ」とみなして ○ だった)。
      const setupRow = page.getByRole("row").filter({ hasText: setupName });
      await expect(setupRow).toContainText("×");

      // ── 取込 ──
      await commitImport(page);
      await expect(page.getByLabel("取込結果")).toBeVisible({ timeout: 20000 });

      // ★既存のコンボにセットプレイが付いていない。
      const detail = await request.get(`/api/combos/${existing.id}`);
      expect(detail.ok()).toBeTruthy();
      const body = (await detail.json()) as { setups?: unknown[] };
      expect(body.setups ?? []).toHaveLength(0);
    } finally {
      await request.delete(`/api/combos/${existing.id}`);
      await request.delete(`/api/combos/${existing.id}/permanent`);
      await deleteCombosByMemoPrefix(request, MEMO_PREFIX);
    }
  });
});
