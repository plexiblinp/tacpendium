import { expect, test } from "@playwright/test";

// 前提: `make e2e` / `make e2e-only` が起動する使い捨てスタックで実行される
//       (既定はバックエンド :47390 / Vite :5273。worktree ごとに決定的にオフセットされる)。
//       DB は毎回作り直す seed 済みの使い捨て DB であり、dev DB・dev サーバには影響しない。
//       ⇒ dev 側の状態(既存データ件数・開発者が最後に選んだ既定キャラ等)を仮定しないこと。
//
// M42-03(CHANGE-242): 設定画面の手動バックアップ → データを変える → リストア → 再起動 → 戻っている。
//
// ★再起動はバックエンドの同じプロセスの中で起き(同じポート)、E2E の中でそのまま扱える。
// ★戻すのは本 spec の中で取ったバックアップであり、戻る範囲は本 spec が足したタグだけである
//   (他の spec のデータには触れない)。

const STAMP = `m4203-${Date.now()}`;

interface BackupRow {
  id: string;
  kind: string;
  restorable: boolean;
}

test("設定画面の手動バックアップ → リストアでデータが戻り、戻す前のデータが一覧に残る", async ({ page, request }) => {
  test.setTimeout(90_000);

  // --- 手動バックアップ ---
  await page.goto("/settings");
  const backupBtn = page.getByTestId("settings-backup");
  await expect(backupBtn).toHaveText("手動バックアップ");
  await backupBtn.click();
  await expect(page.getByTestId("settings-backup-done")).toContainText("バックアップを保存しました");

  const before = await request.get("/api/backups");
  expect(before.ok()).toBeTruthy();
  const beforeBody = (await before.json()) as { backups: BackupRow[]; bootId: string };
  const manual = beforeBody.backups.find((b) => b.kind === "manual" && b.restorable);
  expect(manual, "手動バックアップが一覧に無い").toBeTruthy();

  // --- データを変える(バックアップの後にタグを足す) ---
  const created = await request.post("/api/tags", { data: { name: STAMP } });
  expect(created.ok(), `タグ作成失敗: ${created.status()}`).toBeTruthy();
  const tagsAfterCreate = (await (await request.get("/api/tags")).json()) as Array<{ name: string }>;
  expect(tagsAfterCreate.some((t) => t.name === STAMP)).toBeTruthy();

  // --- リストア ---
  await page.getByTestId("settings-restore").click();
  const dialog = page.getByTestId("restore-backup-dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByTestId(`restore-backup-option-${manual!.id}`).click();
  await dialog.getByTestId("restore-backup-next").click();
  const confirm = dialog.getByTestId("restore-backup-confirm");
  await expect(confirm).toContainText("より後に追加・変更した内容は失われます");
  await expect(confirm).toContainText("今のデータは消さずに退避します");
  await expect(confirm).toContainText("再起動します");
  await expect(confirm).toContainText("LAN で共有している場合は、接続中の全員のデータが戻ります");
  await dialog.getByTestId("restore-backup-execute").click();

  // --- 再起動の後、ページが読み込み直され、結果が出る ---
  await expect(page.getByTestId("settings-last-restore")).toContainText("のバックアップに戻しました", {
    timeout: 60_000,
  });

  const after = (await (await request.get("/api/backups")).json()) as {
    backups: BackupRow[];
    bootId: string;
    lastRestore?: { succeeded: boolean; preRestoreId?: string };
  };
  expect(after.bootId).not.toBe(beforeBody.bootId);
  expect(after.lastRestore?.succeeded).toBe(true);
  const pre = after.backups.find((b) => b.id === after.lastRestore?.preRestoreId);
  expect(pre?.kind).toBe("preRestore");
  expect(pre?.restorable).toBe(true);

  const tagsAfterRestore = (await (await request.get("/api/tags")).json()) as Array<{ name: string }>;
  expect(tagsAfterRestore.some((t) => t.name === STAMP)).toBeFalsy();

  // --- 戻す前のデータがリストアの一覧から選べる ---
  await page.getByTestId("settings-restore").click();
  const row = page.getByTestId(`restore-backup-row-${pre!.id}`);
  await expect(row).toContainText("戻す前のデータ");
  await expect(page.getByTestId(`restore-backup-option-${pre!.id}`)).toBeEnabled();
  await page.getByTestId("restore-backup-cancel").click();
});

// M42-06(CHANGE-250): 手動バックアップを続けて押しても、手動の世代が同じ内容の複製で押し出されない。
// ★取れた後はボタンを押せない(設定画面を開き直すまで)。開き直して押しても、変更が無ければ取らず理由を出す。
// ★データを変えた後は今までどおり取れる。
// ★タグを足すのは「直前に取れる」状態を作るため(他の spec の書き込みに依存しない)。足したタグは最後に消す。
test("M42-06: 変更が無ければ取らず理由を出し、手動の世代が増えない", async ({ page, request }) => {
  const stamp = `m4206-${Date.now()}`;
  const manualIds = async () => {
    const body = (await (await request.get("/api/backups")).json()) as { backups: BackupRow[] };
    return body.backups.filter((b) => b.kind === "manual").map((b) => b.id);
  };

  const tag = await request.post("/api/tags", { data: { name: stamp } });
  expect(tag.ok(), `タグ作成失敗: ${tag.status()}`).toBeTruthy();
  const tagId = ((await tag.json()) as { id: number }).id;

  // --- 1 回目: 取れる。取れた後は押せない ---
  await page.goto("/settings");
  const backupBtn = page.getByTestId("settings-backup");
  await backupBtn.click();
  await expect(page.getByTestId("settings-backup-done")).toContainText("バックアップを保存しました");
  await expect(backupBtn).toBeDisabled();
  const afterFirst = await manualIds();

  // --- 開き直して 2 回目: 変更が無いので取らず、理由を出す ---
  await page.reload();
  await expect(backupBtn).toBeEnabled();
  await backupBtn.click();
  await expect(page.getByTestId("settings-backup-unchanged")).toContainText(
    "前回のバックアップ",
  );
  await expect(page.getByTestId("settings-backup-unchanged")).toContainText(
    "から変更がないため、新しく取りませんでした",
  );
  await expect(backupBtn).toBeDisabled();
  expect(await manualIds()).toEqual(afterFirst);

  // --- データを変えた後は取れる ---
  const del = await request.delete(`/api/tags/${tagId}?force=true`);
  expect(del.ok(), `タグ削除失敗: ${del.status()}`).toBeTruthy();
  await page.reload();
  await backupBtn.click();
  await expect(page.getByTestId("settings-backup-done")).toContainText("バックアップを保存しました");
  const afterThird = await manualIds();
  expect(afterThird[0]).not.toBe(afterFirst[0]);
});
