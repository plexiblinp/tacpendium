import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render as rtlRender, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import "@/lib/i18n";
import SettingsHeaderInfo from "./SettingsHeaderInfo";
import type { ConfigResponse } from "./types";

vi.mock("@/lib/api-client", () => ({
  fetchJSON: vi.fn(),
}));

import { fetchJSON } from "@/lib/api-client";
const mockedFetchJSON = vi.mocked(fetchJSON);

// ★M49-02: 版の行の横に更新通知(TanStack Query)が載ったため、QueryClient の下で描く。
function render(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return rtlRender(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

function makeConfig(logging: Partial<ConfigResponse["logging"]>): ConfigResponse {
  return {
    server: { mode: "local", port: 47318 },
    database: { path: "" },
    logging: { level: "info", file: "logs/tacpendium.log", maxSizeMb: 10, maxBackups: 5, maxAgeDays: 30, ...logging },
    security: { passwordEnabled: false },
    network: { primaryLanIp: "", lanUrl: "" },
    defaults: { characterId: 1, presetId: 1 },
    isInitialized: true,
    restartRequired: false,
  };
}

// M48-04・CHANGE-251: 設定画面の先頭の小さい表示(バージョン ／ ログファイル の 2 行)。
describe("SettingsHeaderInfo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedFetchJSON.mockImplementation(async (path: string) => {
      if (path === "/api/notices/app-update") {
        return { currentVersion: "9.8.7", enabled: true, updateAvailable: false };
      }
      return { status: "ok", version: "9.8.7" };
    });
  });

  it("★ログは設定の値ではなく、サーバが解決した絶対パス(resolvedFile)を出す", () => {
    render(<SettingsHeaderInfo config={makeConfig({ resolvedFile: "C:\\Tacpendium\\logs\\tacpendium.log" })} />);

    const log = screen.getByTestId("settings-info-log-file");
    expect(log.textContent).toBe("ログファイル: C:\\Tacpendium\\logs\\tacpendium.log");
    expect(log.textContent).not.toContain(": logs/tacpendium.log");
  });

  it("★resolvedFile が空(解決できなかった)ときは設定の値へ戻す", () => {
    render(<SettingsHeaderInfo config={makeConfig({ resolvedFile: "" })} />);

    expect(screen.getByTestId("settings-info-log-file").textContent).toBe("ログファイル: logs/tacpendium.log");
  });

  it("★resolvedFile が無い(古いサーバ)ときも設定の値へ戻し、画面は壊れない", () => {
    render(<SettingsHeaderInfo config={makeConfig({})} />);

    expect(screen.getByTestId("settings-info-log-file").textContent).toBe("ログファイル: logs/tacpendium.log");
  });

  it("バージョンを /api/health から取って出す(最後の行がログ)", async () => {
    render(<SettingsHeaderInfo config={makeConfig({ resolvedFile: "/a/b.log" })} />);

    await waitFor(() => {
      expect(screen.getByTestId("settings-info-version").textContent).toBe("バージョン: 9.8.7");
    });
    expect(mockedFetchJSON).toHaveBeenCalledWith("/api/health");
    // ★M49-02: 版の行の次に更新通知の操作(今すぐ確かめる)の行が入る。先頭は版・最後はログのまま。
    await screen.findByTestId("app-update-settings");
    const lines = screen.getByTestId("settings-info").children;
    expect(lines).toHaveLength(3);
    expect(lines[0].getAttribute("data-testid")).toBe("settings-info-version");
    expect(lines[1].getAttribute("data-testid")).toBe("app-update-settings");
    expect(lines[2].getAttribute("data-testid")).toBe("settings-info-log-file");
  });

  it("長いパスは折り返す(break-all)", () => {
    render(<SettingsHeaderInfo config={makeConfig({ resolvedFile: "/very/long/path".repeat(20) })} />);

    const span = screen.getByTestId("settings-info-log-file").querySelector("span")!;
    expect(span.className).toContain("break-all");
  });
});
