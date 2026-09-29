import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import "@/lib/i18n";

import { RestoreBackupDialog } from "./RestoreBackupDialog";
import type { BackupListResponse } from "./types";

const LIST: BackupListResponse = {
  folder: "/data/snapshots",
  bootId: "boot-1",
  backups: [
    { id: "manual-v9-20261013-120000.db", kind: "manual", schemaVersion: 9, takenAt: "2026-10-13T12:00:00Z", sizeBytes: 1, restorable: true },
    { id: "pre-restore-v9-20261012-120000.db", kind: "preRestore", schemaVersion: 9, takenAt: "2026-10-12T12:00:00Z", sizeBytes: 1, restorable: true },
    { id: "v10-20261011-120000.db", kind: "auto", schemaVersion: 10, takenAt: "2026-10-11T12:00:00Z", sizeBytes: 1, restorable: false, notRestorableReason: "newerVersion" },
    { id: "set-aside-v0-20261010-120000.db", kind: "setAside", schemaVersion: 0, takenAt: "2026-10-10T12:00:00Z", sizeBytes: 1, restorable: false, notRestorableReason: "noVersion" },
  ],
};

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

function mockFetch(restore: { status: number; body: unknown }) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    if (url === "/api/backups/restore" && init?.method === "POST") {
      return new Response(JSON.stringify(restore.body), { status: restore.status });
    }
    if (url === "/api/backups") {
      return new Response(JSON.stringify(LIST), { status: 200 });
    }
    return new Response("{}", { status: 404 });
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

async function openAndSelect(id: string) {
  await screen.findByTestId(`restore-backup-row-${id}`);
  fireEvent.click(screen.getByTestId(`restore-backup-option-${id}`));
}

describe("RestoreBackupDialog", () => {
  it("種類を出し、選べないものは理由付きで無効にする(VAL-B02 / 版 0)", async () => {
    mockFetch({ status: 202, body: {} });
    render(<RestoreBackupDialog open onClose={() => {}} />, { wrapper });
    await screen.findByTestId("restore-backup-row-manual-v9-20261013-120000.db");
    expect(screen.getByText("手動")).toBeTruthy();
    expect(screen.getByText("戻す前のデータ")).toBeTruthy();
    expect(screen.getByText("自動（更新前）")).toBeTruthy();
    expect(screen.getByText("起動時に脇へ移したデータ")).toBeTruthy();
    expect((screen.getByTestId("restore-backup-option-v10-20261011-120000.db") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId("restore-backup-option-set-aside-v0-20261010-120000.db") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/新しい版の Tacpendium のデータのため/)).toBeTruthy();
    expect(screen.getByText(/版の記録が無いデータのため/)).toBeTruthy();
    // 選ぶまで「次へ」は押せない。
    expect((screen.getByTestId("restore-backup-next") as HTMLButtonElement).disabled).toBe(true);
  });

  it("★確認に 4 点(失われる範囲・退避・再起動・LAN)を出し、実行すると再起動を待って読み込み直す", async () => {
    const fetchSpy = mockFetch({ status: 202, body: { restarting: true, backup: LIST.backups[0] } });
    const onRestarted = vi.fn();
    const poll = vi.fn()
      .mockResolvedValueOnce({ kind: "unreachable" })
      .mockResolvedValueOnce({ kind: "ok", bootId: "boot-2" });
    render(
      <RestoreBackupDialog
        open
        onClose={() => {}}
        onRestarted={onRestarted}
        waitDeps={{ poll, sleep: async () => {}, now: () => 0 }}
      />,
      { wrapper },
    );
    await openAndSelect("manual-v9-20261013-120000.db");
    fireEvent.click(screen.getByTestId("restore-backup-next"));
    const confirm = screen.getByTestId("restore-backup-confirm");
    expect(confirm.textContent).toMatch(/より後に追加・変更した内容は失われます/);
    expect(confirm.textContent).toMatch(/今のデータは消さずに退避します.*戻す前のデータ/);
    expect(confirm.textContent).toMatch(/再起動します/);
    expect(confirm.textContent).toMatch(/LAN で共有している場合は、接続中の全員のデータが戻ります/);

    fireEvent.click(screen.getByTestId("restore-backup-execute"));
    await waitFor(() => expect(onRestarted).toHaveBeenCalledTimes(1));
    const post = fetchSpy.mock.calls.find(([u, i]) => String(u) === "/api/backups/restore" && i?.method === "POST");
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ id: "manual-v9-20261013-120000.db" });
    expect(poll).toHaveBeenCalledTimes(2);
  });

  it("開けないバックアップ(VAL-B01)は理由を出し、再起動を待たない", async () => {
    mockFetch({ status: 422, body: { error: { code: "backup_unreadable", message: "x" } } });
    const poll = vi.fn();
    render(
      <RestoreBackupDialog open onClose={() => {}} onRestarted={() => {}} waitDeps={{ poll, sleep: async () => {}, now: () => 0 }} />,
      { wrapper },
    );
    await openAndSelect("manual-v9-20261013-120000.db");
    fireEvent.click(screen.getByTestId("restore-backup-next"));
    fireEvent.click(screen.getByTestId("restore-backup-execute"));
    const msg = await screen.findByTestId("restore-backup-request-failed");
    expect(msg.textContent).toMatch(/壊れているか読めないため、戻せません。データは変更していません/);
    expect(poll).not.toHaveBeenCalled();
  });

  it("再起動が上限までに済まなければ、再読み込みの導線を出す", async () => {
    mockFetch({ status: 202, body: { restarting: true, backup: LIST.backups[0] } });
    let t = 0;
    render(
      <RestoreBackupDialog
        open
        onClose={() => {}}
        onRestarted={() => {}}
        waitDeps={{ poll: async () => ({ kind: "unreachable" }), sleep: async (ms) => { t += ms; }, now: () => t }}
      />,
      { wrapper },
    );
    await openAndSelect("manual-v9-20261013-120000.db");
    fireEvent.click(screen.getByTestId("restore-backup-next"));
    fireEvent.click(screen.getByTestId("restore-backup-execute"));
    expect(await screen.findByTestId("restore-backup-reload")).toBeTruthy();
    expect(screen.getByText(/再起動に時間がかかっています/)).toBeTruthy();
  });
});
