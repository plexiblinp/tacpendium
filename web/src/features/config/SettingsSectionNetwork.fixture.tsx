// テスト専用: 設定画面のネットワーク節(`SettingsSectionNetwork`)を描くテストの共通の足場。
//
// ★読み手は 2 本＝`SettingsSectionNetwork.test.tsx` ・`SettingsSectionNetwork.qr.test.tsx`
//   (改善レーン 束 14 ・followup `e2e-fixture-duplication-settings-network`。それまでは
//   設定の値の生成 ・描画 ・モックの戻り値の差し替えが 2 本に写しで在った)。
//   ⇒ 設定の応答の型(`ConfigResponse`)に必須の欄が増えたら、直すのは本ファイルの `makeConfig` 1 か所である。
// ★★`vi.mock(...)` は共有しない。モックの登録は各テストファイルの先頭へ巻き上がる必要があり、
//   かつ対象がファイルごとに違う(qr 側だけ `qrcode.react` も差し替える)。⇒ 各ファイルが
//   `./useUpdateConfig` ・`@/features/auth/useAuthStatus` をモックしたうえで、本ファイルの
//   `stubUpdateConfig` ・`stubAuthStatus` が戻り値だけを差し替える(本ファイルの import も
//   そのモックを受け取る)。
// ★置き場と名前は `features/combo/seedRoster.fixture.ts` に倣った。vitest の include は
//   `src/**/*.test.{ts,tsx}` であり、`.fixture.tsx` はテストとして走らない。実行時コードから import しないこと。
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactElement } from "react";

import { useAuthStatus } from "@/features/auth/useAuthStatus";

import type { ConfigResponse } from "./types";
import { useUpdateConfig } from "./useUpdateConfig";

/** LAN 共有モードのときにサーバが返す代表 LAN IP(テストの既定値)。 */
export const FIXTURE_LAN_IP = "192.168.1.50";
/** LAN 共有モードのときにサーバが返す接続 URL(テストの既定値)。 */
export const FIXTURE_LAN_URL = `http://${FIXTURE_LAN_IP}:47318`;

/**
 * 設定の応答を 1 つ作る。`network` を省くと mode から決める
 * (lan ＝既定の LAN IP ・URL ／ local ＝両方空)。
 */
export function makeConfig(
  mode: "lan" | "local",
  network?: { primaryLanIp: string; lanUrl: string },
): ConfigResponse {
  return {
    server: { mode, port: 47318 },
    database: { path: "" },
    logging: {
      level: "info",
      file: "logs/app.log",
      maxSizeMb: 10,
      maxBackups: 5,
      maxAgeDays: 30,
    },
    security: { passwordEnabled: false },
    network:
      network ??
      (mode === "lan"
        ? { primaryLanIp: FIXTURE_LAN_IP, lanUrl: FIXTURE_LAN_URL }
        : { primaryLanIp: "", lanUrl: "" }),
    defaults: { characterId: 1, presetId: 1 },
    isInitialized: true,
    restartRequired: false,
  };
}

/** 再試行しない QueryClient の下で描く。 */
export function renderWithClient(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

/** モック済みの `useUpdateConfig` が返す値を差し替える。渡した(または作った)`mutate` を返す。 */
export function stubUpdateConfig(mutate: ReturnType<typeof vi.fn> = vi.fn()) {
  vi.mocked(useUpdateConfig).mockReturnValue({
    mutate,
    isPending: false,
  } as unknown as ReturnType<typeof useUpdateConfig>);
  return mutate;
}

/** モック済みの `useAuthStatus` が返す値を、passwordSet だけ差し替えて固定する(他の欄は判定に使わない)。 */
export function stubAuthStatus(passwordSet: boolean) {
  vi.mocked(useAuthStatus).mockReturnValue({
    data: { passwordRequired: passwordSet, passwordSet, authenticated: true },
  } as unknown as ReturnType<typeof useAuthStatus>);
}
