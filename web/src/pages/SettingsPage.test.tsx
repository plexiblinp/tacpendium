import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";

import "@/lib/i18n";
import SettingsPage from "./SettingsPage";

vi.mock("@/features/config/useConfig", () => ({
  useConfig: vi.fn(),
}));

// M24-08 第 2 部 B: データ管理の「キャッシュ再構築」がプリセット一覧を読むようになった。
// ★モックしないと isLoading のまま disabled になり、「実装したのに無効」を
//   本テストが見分けられなくなる(実際、着手直後は取り違えて緑のまま通っていた)。
vi.mock("@/features/preset/api", () => ({
  usePresets: () => ({ data: [{ id: 1, name: "公式技名(日本語)" }], isLoading: false }),
  useRebuildRecipeCache: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useInvalidateRecipeCacheConsumers: () => vi.fn(),
}));

// M42-03: データ管理の「手動バックアップ」「リストア」がバックアップの一覧を読むようになった。
vi.mock("@/features/backup/api", () => ({
  BackupApiError: class extends Error {},
  useBackups: () => ({ data: { backups: [], folder: "/data/snapshots", bootId: "b1" }, isLoading: false, isSuccess: true, isError: false }),
  useCreateBackup: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRequestRestore: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { useConfig } from "@/features/config/useConfig";
const mockedUseConfig = vi.mocked(useConfig);

const mockConfig = {
  server: { mode: "local" as const, port: 47318 },
  database: { path: "data/tacpendium.db" },
  logging: { level: "info" as const, file: "logs/tacpendium.log", maxSizeMb: 10, maxBackups: 5, maxAgeDays: 30 },
  security: { passwordEnabled: false },
  network: { primaryLanIp: "", lanUrl: "" },
  defaults: { characterId: 1, presetId: 1 },
  isInitialized: true,
  restartRequired: false,
};

const mockLanConfig = {
  ...mockConfig,
  server: { mode: "lan" as const, port: 47318 },
  network: { primaryLanIp: "192.168.1.100", lanUrl: "http://192.168.1.100:47318" },
};

function createWrapper(entry = "/settings") {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false} initialEntries={[entry]}>{children}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("SettingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ★M48-04(2026-09-27)で主張を反転させた(旧: renders all 6 sections when config is loaded)。
  // 「プリセット管理」の節は基本設定のデフォルトプリセットの隣へ移し、「詳細情報」の節は
  // 中身(バージョン・ログのパス・初回ガイド)を先頭の表示へ移すか消したため、節ごと消した(CHANGE-251)。
  it("★4 つの節を出し、「プリセット管理」「詳細情報」の節は無い(M48-04)", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(["基本設定", "ユーザー管理", "ネットワーク", "データ管理"]);
    expect(screen.queryByText("詳細情報")).toBeNull();
  });

  // ★M48-04: 設定画面の「初回ガイドを見る」は消した(ホームの初回の自動表示は OnboardingBanner のまま)。
  it("★「初回ガイドを見る」のボタンは無い(M48-04)", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    expect(screen.queryByText("初回ガイドを見る")).toBeNull();
    expect(screen.queryByRole("button", { name: /初回ガイド/ })).toBeNull();
  });

  // ★M48-04: バージョンとログのパスは節の前(画面の先頭)に出る。
  it("★バージョンとログのパスは先頭に出て、ログは解決した絶対パスである(M48-04)", () => {
    mockedUseConfig.mockReturnValue({
      data: { ...mockConfig, logging: { ...mockConfig.logging, resolvedFile: "/opt/tacpendium/logs/tacpendium.log" } },
      isLoading: false,
      error: null,
    } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    const info = screen.getByTestId("settings-info");
    const firstSection = screen.getByText("基本設定").closest("section")!;
    // info は最初の節より前にある
    expect(info.compareDocumentPosition(firstSection) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId("settings-info-log-file").textContent).toContain("/opt/tacpendium/logs/tacpendium.log");
    expect(screen.getByTestId("settings-info-version")).toBeTruthy();
  });

  it("shows QR button in LAN mode with lanUrl", () => {
    mockedUseConfig.mockReturnValue({ data: mockLanConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    expect(screen.getByText("QR コード表示")).toBeTruthy();
  });

  // ★★M34-02 段 3: 常駐アイコンの「設定画面をブラウザで開く」は /settings?qr=1 を開く。
  // ⇒ トレイ側で QR を描かずに済ませるための唯一の仕掛けである(Go の QR ライブラリと
  // Win32 の描画ウィンドウを増やさない = 指示書 §3-3)。
  it("★?qr=1 で開くと QR モーダルが最初から出る(トレイの導線)", () => {
    mockedUseConfig.mockReturnValue({ data: mockLanConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper("/settings?qr=1") });

    // モーダルは role="dialog" で出て、lanUrl をそのまま見せる(QRCodeModal の契約)。
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("http://192.168.1.100:47318");
  });

  it("★クエリが無ければ QR モーダルは出ない(従来どおり)", () => {
    mockedUseConfig.mockReturnValue({ data: mockLanConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    // ボタンは在るが、モーダルは閉じている。
    expect(screen.getByText("QR コード表示")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  // ★LAN 共有が OFF のときは ?qr=1 でも QR は出ない —— 「無効ではなく非描画」という
  // M22-06 の仕様どおりであり、出し分けは作らない(開発者判断・2026-09-09)。
  it("★local モードでは ?qr=1 でも QR は出ない(出し分けを作らない)", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper("/settings?qr=1") });

    expect(screen.queryByText("QR コード表示")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not show QR button in local mode", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    expect(screen.queryByText("QR コード表示")).toBeNull();
  });

  // ★M24-08 第 2 部 B(2026-08-30)で主張を一部反転させた
  // (旧: renders data section buttons as disabled)。
  // ★★M42-03(2026-09-26)で残りも反転させた(旧:「バックアップ / リストアは未実装のまま disabled である」)。
  //   手動バックアップとアプリ内リストアを実装したため(CHANGE-242)。
  //   ★ボタンの呼び名は「手動バックアップ」「リストア」(M42-03 完了報告。説明書は M42-05 が合わせる)。
  it("★手動バックアップ / リストアは押せる(M42-03 で実装した)", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    const backupBtn = screen.getByTestId("settings-backup");
    const restoreBtn = screen.getByTestId("settings-restore");

    expect(backupBtn.textContent).toBe("手動バックアップ");
    expect(restoreBtn.textContent).toBe("リストア");
    expect((backupBtn as HTMLButtonElement).disabled).toBe(false);
    expect((restoreBtn as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByText("今後実装予定")).toBeNull();
  });

  it("★キャッシュ再構築は押せる(M24-08 で実装した)", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    const cacheBtn = screen.getByTestId("settings-cache-rebuild");
    expect((cacheBtn as HTMLButtonElement).disabled).toBe(false);
  });

  // ★M22-02(2026-08-15)で主張を反転させた(旧: renders user section buttons as disabled)。
  // 「パスワード変更」は disabled のプレースホルダだったが、本サブで設定・変更を
  // 実装した(指示書 §4.4)。★「ユーザー追加」は段 2 で実装する。
  it("renders an enabled password action in the user section", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    const passwordBtn = screen.getByTestId("settings-user-password-action");
    expect((passwordBtn as HTMLButtonElement).disabled).toBe(false);
    // 未設定なので「決める」側の導線が出る(GET /api/auth/status を読めない環境では
    // passwordSet=false として扱う)。
    expect(passwordBtn.textContent).toBe("パスワードを決める");
  });

  // ★M20-04(2026-08-13)で主張を反転させた(旧: renders preset link button as disabled)。
  // ★M48-04(2026-09-27)で置き場をデフォルトプリセットの隣へ移し、同日の追補で消した
  //   (旧: renders preset link as an enabled link to /presets next to the default preset)。
  //   開発者の判断＝ヘッダのナビから行けるため設定画面には要らない。ヘッダ側は下のテストが見る。
  it("★設定画面の中にプリセット管理へのリンクは無い(M48-04 追補)", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    expect(screen.queryByTestId("settings-goto-presets")).toBeNull();
    expect(screen.queryByText(/プリセット管理へ/)).toBeNull();
  });

  it("shows 127.0.0.1:<port> in local mode network section", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    expect(screen.getByText("127.0.0.1:47318")).toBeTruthy();
  });

  it("shows LAN IP address in LAN mode network section", () => {
    mockedUseConfig.mockReturnValue({ data: mockLanConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    expect(screen.getByText("192.168.1.100")).toBeTruthy();
  });

  it("shows error message when LAN IP is empty in LAN mode", () => {
    const mockLanNoIp = {
      ...mockConfig,
      server: { mode: "lan" as const, port: 47318 },
      network: { primaryLanIp: "", lanUrl: "" },
    };
    mockedUseConfig.mockReturnValue({ data: mockLanNoIp, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    expect(screen.getByText("LAN IP を取得できませんでした")).toBeTruthy();
  });

  // ★M20-04(2026-08-13)で主張を反転させた
  // (旧: renders disabled preset navigation link in header)。
  it("renders enabled preset navigation link in header", () => {
    mockedUseConfig.mockReturnValue({ data: mockConfig, isLoading: false, error: null } as ReturnType<typeof useConfig>);
    render(<SettingsPage />, { wrapper: createWrapper() });

    // ★M48-04 で設定画面の「プリセット管理」の見出し(h2)は消えたが、
    // 念のため見出しを除いてヘッダのナビゲーション要素だけを取り出す。
    const navLinks = screen
      .getAllByText("プリセット管理")
      .filter((el) => el.tagName !== "H2");
    expect(navLinks.length).toBeGreaterThan(0);
    for (const el of navLinks) {
      expect(el.tagName).toBe("A");
      expect(el.getAttribute("href")).toBe("/presets");
      expect(el.className).not.toContain("cursor-not-allowed");
    }
  });
});
