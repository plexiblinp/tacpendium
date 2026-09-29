import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import "@/lib/i18n";

import SettingsSectionData from "./SettingsSectionData";
import type { ConfigResponse } from "./types";

vi.mock("@/features/preset/api", () => ({
  usePresets: () => ({ data: [{ id: 1, name: "p" }], isLoading: false }),
  useRebuildRecipeCache: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useInvalidateRecipeCacheConsumers: () => vi.fn(),
}));

const config = { database: { path: "" } } as unknown as ConfigResponse;

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

function mockFetch(opts: { list?: unknown; create?: { status: number; body: unknown } | "network" }) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    if (url === "/api/backups" && init?.method === "POST") {
      if (opts.create === "network") throw new TypeError("Failed to fetch");
      return new Response(JSON.stringify(opts.create?.body ?? {}), { status: opts.create?.status ?? 500 });
    }
    if (url === "/api/backups") {
      return new Response(JSON.stringify(opts.list ?? { backups: [], folder: "/data/snapshots", bootId: "b1" }), { status: 200 });
    }
    return new Response("{}", { status: 404 });
  });
}

afterEach(() => vi.restoreAllMocks());

describe("SettingsSectionData（手動バックアップ）", () => {
  it("押すと日時と保存先を出す", async () => {
    mockFetch({
      create: {
        status: 201,
        body: { backup: { id: "manual-v9-20261013-120000.db", kind: "manual", schemaVersion: 9, takenAt: "2026-10-13T12:00:00Z", sizeBytes: 1, restorable: true }, folder: "/data/snapshots", created: true },
      },
    });
    render(<SettingsSectionData config={config} />, { wrapper });
    fireEvent.click(screen.getByTestId("settings-backup"));
    const done = await screen.findByTestId("settings-backup-done");
    expect(done.textContent).toMatch(/バックアップを保存しました/);
    expect(done.textContent).toMatch(/保存先: \/data\/snapshots/);
  });

  // ─── M42-06 / CHANGE-250: 連打 ───────────────────────────────────────────

  it("★取れたら、開き直すまでボタンを押せない(開発者の決定)", async () => {
    mockFetch({
      create: {
        status: 201,
        body: { backup: { id: "manual-v9-20261013-120000.db", kind: "manual", schemaVersion: 9, takenAt: "2026-10-13T12:00:00Z", sizeBytes: 1, restorable: true }, folder: "/data/snapshots", created: true },
      },
    });
    const { unmount } = render(<SettingsSectionData config={config} />, { wrapper });
    const button = screen.getByTestId("settings-backup") as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    await screen.findByTestId("settings-backup-done");
    expect((screen.getByTestId("settings-backup") as HTMLButtonElement).disabled).toBe(true);
    // ★開き直す(作り直す)と押せる。
    unmount();
    render(<SettingsSectionData config={config} />, { wrapper });
    expect((screen.getByTestId("settings-backup") as HTMLButtonElement).disabled).toBe(false);
  });

  it("★変更が無く取らなかったら、その理由を出し、ボタンを押せない", async () => {
    mockFetch({
      create: {
        status: 200,
        body: { backup: { id: "manual-v9-20261013-120000.db", kind: "manual", schemaVersion: 9, takenAt: "2026-10-13T12:00:00Z", sizeBytes: 1, restorable: true }, folder: "/data/snapshots", created: false },
      },
    });
    render(<SettingsSectionData config={config} />, { wrapper });
    fireEvent.click(screen.getByTestId("settings-backup"));
    const unchanged = await screen.findByTestId("settings-backup-unchanged");
    expect(unchanged.textContent).toMatch(/前回のバックアップ（.+）から変更がないため、新しく取りませんでした/);
    expect(unchanged.textContent).toMatch(/保存先: \/data\/snapshots/);
    // ★問い合わせを促さない(M42 の開発者の条件)。
    expect(unchanged.textContent).not.toMatch(/問い合わせ|配布元/);
    expect(screen.queryByTestId("settings-backup-done")).toBeNull();
    expect((screen.getByTestId("settings-backup") as HTMLButtonElement).disabled).toBe(true);
  });

  it("★失敗したときはボタンを押せるまま(開発者の決定)", async () => {
    mockFetch({ create: { status: 500, body: { error: { code: "backup_failed", message: "x", details: { cause: "disk_full" } } } } });
    render(<SettingsSectionData config={config} />, { wrapper });
    fireEvent.click(screen.getByTestId("settings-backup"));
    await screen.findByTestId("settings-backup-failed");
    expect((screen.getByTestId("settings-backup") as HTMLButtonElement).disabled).toBe(false);
  });

  it.each([
    ["disk_full", /ディスクの空きが足りません/],
    ["permission", /セキュリティソフト/],
    ["in_use", /他のプログラムが使っています/],
    ["other", /原因を特定できませんでした/],
  ])("★失敗は原因ごとの手順を出す(%s)", async (cause, re) => {
    mockFetch({ create: { status: 500, body: { error: { code: "backup_failed", message: "x", details: { cause } } } } });
    render(<SettingsSectionData config={config} />, { wrapper });
    fireEvent.click(screen.getByTestId("settings-backup"));
    const failed = await screen.findByTestId("settings-backup-failed");
    expect(failed.textContent).toMatch(/バックアップを保存できませんでした/);
    expect(failed.textContent).toMatch(re);
    // ★問い合わせを促さない・ファイル操作を求めない(開発者の制約)。
    expect(failed.textContent).not.toMatch(/問い合わせ|配布元|コピー/);
  });

  it("つながらないときは原因を決めつけない", async () => {
    mockFetch({ create: "network" });
    render(<SettingsSectionData config={config} />, { wrapper });
    fireEvent.click(screen.getByTestId("settings-backup"));
    const failed = await screen.findByTestId("settings-backup-failed");
    expect(failed.textContent).toMatch(/接続できませんでした/);
  });
});

describe("SettingsSectionData（起動時のリストアの結果）", () => {
  it("戻したら、戻す前のデータが一覧から選べることを出す", async () => {
    mockFetch({
      list: {
        backups: [], folder: "/data/snapshots", bootId: "b2",
        lastRestore: { succeeded: true, preRestoreId: "pre-restore-v9-20261013-130000.db", backup: { id: "manual-v9-20261013-120000.db", kind: "manual", schemaVersion: 9, takenAt: "2026-10-13T12:00:00Z", sizeBytes: 1, restorable: true } },
      },
    });
    render(<SettingsSectionData config={config} />, { wrapper });
    const n = await screen.findByTestId("settings-last-restore");
    expect(n.textContent).toMatch(/のバックアップに戻しました/);
    expect(n.textContent).toMatch(/戻す前のデータ/);
  });

  it("戻せなかったら、データは元のままと原因ごとの手順を出す", async () => {
    mockFetch({
      list: { backups: [], folder: "/data/snapshots", bootId: "b2", lastRestore: { succeeded: false, failure: "restore", cause: "in_use" } },
    });
    render(<SettingsSectionData config={config} />, { wrapper });
    const n = await screen.findByTestId("settings-last-restore");
    expect(n.textContent).toMatch(/データは戻す前の状態のままです/);
    expect(n.textContent).toMatch(/他のプログラムが使っています/);
  });

  it("★元へ戻すことにも失敗したときは「元のまま」と言わない(レビュー高-2)", async () => {
    mockFetch({
      list: { backups: [], folder: "/data/snapshots", bootId: "b2", lastRestore: { succeeded: false, failure: "rollbackFailed", cause: "other" } },
    });
    render(<SettingsSectionData config={config} />, { wrapper });
    const n = await screen.findByTestId("settings-last-restore");
    expect(n.textContent).toMatch(/データは消えていません/);
    expect(n.textContent).not.toMatch(/元のまま|戻す前の状態のまま/);
  });
});
