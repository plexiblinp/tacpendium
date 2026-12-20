import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import "@/lib/i18n";
import i18n from "@/lib/i18n";
import ja from "@/locales/ja.json";
import { useConfig } from "@/features/config/useConfig";
import type { ConfigResponse } from "@/features/config/types";
import { configApi } from "@/lib/configApi";
import { reloadPage } from "@/lib/page-reload";
import { queryKeys } from "@/lib/query-keys";
import App from "./App";

// M60-01: 入口の設定の取得が失敗したときの表示(繰り返さない ・［再読み込み］)。
//
// ★App.test.tsx と違い useConfig をモックしない。実物の QueryClient で、中の部品が useConfig() を
//   マウントしたときに失敗した query が取り直される(retryOnMount)ことまで含めて見る——繰り返しの元はそこにある。

vi.mock("@/lib/configApi", () => ({
  configApi: { get: vi.fn(), update: vi.fn() },
}));

// ★中の部品の代わり。実物の画面と同じく useConfig() を読む(これがマウントされると取り直しが走る)。
vi.mock("@/router", () => ({
  default: function InnerScreen() {
    const { data } = useConfig();
    return <div data-testid="app-router">{data ? "ready" : "no-data"}</div>;
  },
}));

vi.mock("@/hooks/useIsMobile", () => ({ useIsMobile: vi.fn(() => false) }));
vi.mock("@/components/Footer", () => ({ default: () => null }));
vi.mock("@/components/ui/sonner", () => ({ Toaster: () => null }));
vi.mock("@/features/physical-input/PhysicalInputProvider", () => ({
  PhysicalInputProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/features/navigation-guard/NavigationGuardProvider", () => ({
  NavigationGuardProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@/lib/page-reload", () => ({ reloadPage: vi.fn() }));

// ★vi.mock は巻き上げられるため、上の import は差し替えた実装を受け取る。
const mockedReload = vi.mocked(reloadPage);
const mockedGet = vi.mocked(configApi.get);

const UNREACHABLE = ja.errors.unreachable;

const config = {
  server: { mode: "local", port: 47318 },
  database: { path: "" },
  logging: { level: "info", file: "", maxSizeMb: 10, maxBackups: 5, maxAgeDays: 30 },
  security: { passwordEnabled: false },
  network: { primaryLanIp: "", lanUrl: "" },
  defaults: { characterId: 1, presetId: 1 },
  isInitialized: true,
  restartRequired: false,
} as unknown as ConfigResponse;

function renderApp() {
  // ★再試行は外す(既定の 3 回・約 7 秒を待たない＝E-996)。入口の分岐は再試行の回数に依らない。
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false} initialEntries={["/combos"]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { qc, view };
}

describe("App の入口(M60-01)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("ja");
  });
  afterEach(() => {
    mockedGet.mockReset();
    focusManager.setFocused(undefined);
  });

  it("取得中は「読み込み中」を出し、中の部品をマウントしない", () => {
    mockedGet.mockReturnValue(new Promise<ConfigResponse>(() => {}));
    renderApp();
    expect(screen.getByText(ja.common.loading)).toBeTruthy();
    expect(screen.queryByTestId("app-router")).toBeNull();
    expect(screen.queryByTestId("config-unreachable-message")).toBeNull();
  });

  it("失敗(fetch の失敗)したら文と［再読み込み］を出し、中の部品をマウントしない", async () => {
    mockedGet.mockRejectedValue(new TypeError("Failed to fetch"));
    renderApp();
    expect(await screen.findByTestId("config-unreachable-message")).toHaveProperty("textContent", UNREACHABLE);
    expect(screen.getByRole("button", { name: ja.app.entry.reload })).toBeTruthy();
    expect(screen.queryByTestId("app-router")).toBeNull();
    expect(screen.queryByText(ja.common.loading)).toBeNull();
  });

  it("本文の無い 500 は同じ文の末尾に（HTTP 500）", async () => {
    mockedGet.mockRejectedValue(new Error("HTTP 500: "));
    renderApp();
    expect(await screen.findByTestId("config-unreachable-message")).toHaveProperty(
      "textContent",
      `${UNREACHABLE}（HTTP 500）`,
    );
  });

  it("★繰り返さない: 失敗の表示の後、設定の要求の回数が増えない(窓に戻っても取り直さない)", async () => {
    mockedGet.mockRejectedValue(new TypeError("Failed to fetch"));
    renderApp();
    await waitFor(() => expect(mockedGet).toHaveBeenCalled());
    // 着手前は、ここで中の部品がマウントされて取り直し → 読み込み中 → 失敗 → … を繰り返した
    // (再試行を外したこのテストでは、待つ間に要求が何回も飛ぶ)。⇒ 表示を探す前に回数を見る。
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    const calls = mockedGet.mock.calls.length;
    expect(calls).toBe(1);
    expect(screen.getByTestId("config-unreachable-message")).toBeTruthy();

    // ★窓に戻ったときの取り直しも起きない(§4.1)。
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 200));
    });
    expect(mockedGet.mock.calls.length).toBe(calls);
    expect(screen.getByTestId("config-unreachable-message")).toBeTruthy();
  });

  it("［再読み込み］を押すとページの再読込を呼び、押した後は押せない", async () => {
    mockedGet.mockRejectedValue(new TypeError("Failed to fetch"));
    renderApp();
    const button = await screen.findByRole("button", { name: ja.app.entry.reload });
    fireEvent.click(button);
    expect(mockedReload).toHaveBeenCalledTimes(1);
    expect((button as HTMLButtonElement).disabled).toBe(true);
    // ★自動の取り直しはしない(再読込は reloadPage に任せる)。
    expect(mockedGet).toHaveBeenCalledTimes(1);
  });

  it("取れたら中へ入る", async () => {
    mockedGet.mockResolvedValue(config);
    renderApp();
    expect(await screen.findByTestId("app-router")).toHaveProperty("textContent", "ready");
  });

  it("一度取れた後の取り直しの失敗(data がある)では、今までどおり中を描く", async () => {
    mockedGet.mockResolvedValueOnce(config);
    const { qc } = renderApp();
    await screen.findByTestId("app-router");
    mockedGet.mockRejectedValue(new TypeError("Failed to fetch"));
    await act(async () => {
      await qc.refetchQueries();
    });
    await waitFor(() => expect(qc.getQueryState(queryKeys.config())?.status).toBe("error"));
    expect(screen.getByTestId("app-router")).toBeTruthy();
    expect(screen.queryByTestId("config-unreachable-message")).toBeNull();
  });
});
