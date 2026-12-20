import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import "@/lib/i18n";
import { NavigationGuardProvider } from "@/features/navigation-guard/NavigationGuardProvider";

import type { SetupResponse } from "../types";
import { useSetupCreate } from "./useSetupCreate";
import { useSetupPreSaveTrash } from "./useSetupPreSaveTrash";
import { useSetupSave } from "./useSetupSave";

// 保存の入口の早期の return(画面からは保存ボタンの disabled が先に止めるため、画面の golden では
// 通らない腕)を、フックを直に呼んで確かめる。どの腕も「何も送らない」ことを fetch の呼び出しで見る。

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() } }));

let calls: string[] = [];
let bodies: unknown[] = [];
let holdCreate = false;
let releaseCreate: (() => void) | null = null;

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  calls = [];
  bodies = [];
  holdCreate = false;
  releaseCreate = null;
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    calls.push(`${(init?.method ?? "GET").toUpperCase()} ${url}`);
    if (typeof init?.body === "string") bodies.push(JSON.parse(init.body));
    if ((init?.method ?? "GET").toUpperCase() === "PATCH") {
      return json({ id: 30, version: 9, steps: [], parentComboIds: [5] });
    }
    if (url.endsWith("/check-duplicate")) return json({ duplicates: [], deletedDuplicates: [] });
    if (holdCreate) {
      return new Promise<Response>((resolve) => {
        releaseCreate = () => resolve(json({ id: 50, steps: [], parentComboIds: [5] }));
      });
    }
    return json({ id: 50, steps: [], parentComboIds: [5] });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false}>
        <NavigationGuardProvider>{children}</NavigationGuardProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

async function flush() {
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

const LOADED = { id: 30, version: 7, steps: [], parentComboIds: [5] } as unknown as SetupResponse;

function saveArgs(over: Partial<Parameters<typeof useSetupSave>[0]> = {}): Parameters<typeof useSetupSave>[0] {
  return {
    mode: "create",
    comboId: 5,
    setupId: null,
    characterId: 1,
    loaded: undefined,
    baseVersion: undefined,
    setBaseVersion: vi.fn(),
    name: "名前",
    description: null,
    steps: [{ moveId: 60 }],
    verifiedConditions: [],
    markSaved: vi.fn(),
    handleError: vi.fn(),
    clearRejection: vi.fn(),
    ...over,
  };
}

describe("useSetupSave の保存の入口", () => {
  it("登録の送信中にもう一度呼ぶと、拒否の表示も消さずに何もしない(再入ガード)", async () => {
    holdCreate = true;
    const args = saveArgs();
    const { result } = renderHook(() => useSetupSave(args), { wrapper });
    act(() => result.current.handleSave());
    await flush();
    expect(calls).toEqual(["POST /api/combos/5/setups/check-duplicate", "POST /api/combos/5/setups"]);
    expect(args.clearRejection).toHaveBeenCalledTimes(1);

    act(() => result.current.handleSave());
    await flush();
    expect(calls).toHaveLength(2);
    expect(args.clearRejection).toHaveBeenCalledTimes(1);

    await act(async () => releaseCreate?.());
    await flush();
  });

  it("登録でキャラが分からなければ、拒否の表示を消すだけで何も送らない", async () => {
    const args = saveArgs({ characterId: null });
    const { result } = renderHook(() => useSetupSave(args), { wrapper });
    act(() => result.current.handleSave());
    await flush();
    expect(calls).toEqual([]);
    expect(args.clearRejection).toHaveBeenCalledTimes(1);
  });

  it("編集で対象が読み込まれていなければ何も送らない", async () => {
    const args = saveArgs({ mode: "edit", comboId: null, setupId: 30, loaded: undefined });
    const { result } = renderHook(() => useSetupSave(args), { wrapper });
    act(() => result.current.handleSave());
    await flush();
    expect(calls).toEqual([]);
  });

  it("編集で対象が読み込まれていれば版を付けて送る(対照)", async () => {
    const args = saveArgs({ mode: "edit", comboId: null, setupId: 30, loaded: LOADED });
    const { result } = renderHook(() => useSetupSave(args), { wrapper });
    act(() => result.current.handleSave());
    await flush();
    expect(calls).toEqual(["PATCH /api/setups/30"]);
  });

  // ★M66-01 §4.1: 送る版は開いたときの版(baseVersion)。取り直しで進んだ loaded.version ではない。
  it("編集は開いたときの版を送り、取り直しで進んだ loaded の版を送らない", async () => {
    const args = saveArgs({
      mode: "edit",
      comboId: null,
      setupId: 30,
      loaded: { ...LOADED, version: 8 } as SetupResponse,
      baseVersion: 7,
    });
    const { result } = renderHook(() => useSetupSave(args), { wrapper });
    act(() => result.current.handleSave());
    await flush();
    expect(calls).toEqual(["PATCH /api/setups/30"]);
    expect(bodies).toEqual([expect.objectContaining({ version: 7 })]);
  });

  it("編集の保存が済んだら、応答の版へ進める", async () => {
    const args = saveArgs({ mode: "edit", comboId: null, setupId: 30, loaded: LOADED, baseVersion: 7 });
    const { result } = renderHook(() => useSetupSave(args), { wrapper });
    act(() => result.current.handleSave());
    await flush();
    expect(args.setBaseVersion).toHaveBeenCalledWith(9);
    expect(args.markSaved).toHaveBeenCalledTimes(1);
  });
});

describe("登録の送信 ・保存前の確認の早期の return", () => {
  it("useSetupCreate: 親コンボが無ければ送らない", async () => {
    const { result } = renderHook(
      () =>
        useSetupCreate({
          comboId: null,
          characterId: 1,
          name: "名前",
          description: null,
          steps: [],
          verifiedConditions: [],
          markSaved: vi.fn(),
          handleError: vi.fn(),
          leaveAfterSaveTo: vi.fn(),
        }),
      { wrapper },
    );
    act(() => result.current.runCreate());
    await flush();
    expect(calls).toEqual([]);
    expect(result.current.saveInFlightRef.current).toBe(false);
  });

  it("useSetupPreSaveTrash: キャラが無ければ確認も登録もしない", async () => {
    const runCreate = vi.fn();
    const { result } = renderHook(
      () => useSetupPreSaveTrash({ comboId: 5, characterId: null, steps: [], runCreate }),
      { wrapper },
    );
    await act(async () => {
      await result.current.runCreateWithTrashCheck();
    });
    expect(calls).toEqual([]);
    expect(runCreate).not.toHaveBeenCalled();
    expect(result.current.checkingTrash).toBe(false);
  });
});
