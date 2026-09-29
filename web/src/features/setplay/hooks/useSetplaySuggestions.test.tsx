import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { GetSuggestionsParams } from "../api/setplayApi";
import { cancelSetplaySuggestions, isShowMoreOf, useSetplaySuggestions } from "./useSetplaySuggestions";

// M47-03(A2): 取得の signal を通信へ渡し、「中断」で取り消すと signal が abort される
// (通信が切れ、サーバは計算を途中で止める)。取り消さなければ abort されない。

const mockGetSuggestions = vi.fn();
vi.mock("../api/setplayApi", () => ({
  setplayApi: { getSuggestions: (...a: unknown[]) => mockGetSuggestions(...a) },
}));

const params: GetSuggestionsParams = {
  nMin: 1,
  nMax: 0,
  sort: "n",
  targetTypes: ["normal"],
  includeZeroDamage: false,
  targetMoveId: null,
  mode: "meaty",
  gMin: 1,
  gMax: 13,
  limit: 200,
};

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: qc }, children);
  return { qc, wrapper };
}

// 解決しない(計算中のまま)取得。受け取った signal を返す。
function pendingFetch(): Promise<AbortSignal> {
  return new Promise((resolve) => {
    mockGetSuggestions.mockImplementation(
      (_id: number, _p: GetSuggestionsParams, signal: AbortSignal) => {
        resolve(signal);
        return new Promise(() => {});
      },
    );
  });
}

afterEach(() => vi.clearAllMocks());

describe("useSetplaySuggestions の取り消し", () => {
  it("取得に signal を渡し、cancelSetplaySuggestions で abort される", async () => {
    const { qc, wrapper } = setup();
    const gotSignal = pendingFetch();
    const { result } = renderHook(() => useSetplaySuggestions(1, params), { wrapper });
    const signal = await gotSignal;
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal.aborted).toBe(false);
    expect(result.current.isLoading).toBe(true);

    await cancelSetplaySuggestions(qc, 1, params);
    expect(signal.aborted).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
  });

  it("取り消さない限り signal は abort されない", async () => {
    const { wrapper } = setup();
    const gotSignal = pendingFetch();
    renderHook(() => useSetplaySuggestions(1, params), { wrapper });
    const signal = await gotSignal;
    await new Promise((r) => setTimeout(r, 20));
    expect(signal.aborted).toBe(false);
  });

  it("別の条件のクエリは取り消さない", async () => {
    const { qc, wrapper } = setup();
    const gotSignal = pendingFetch();
    renderHook(() => useSetplaySuggestions(1, params), { wrapper });
    const signal = await gotSignal;
    await cancelSetplaySuggestions(qc, 1, { ...params, limit: 400 });
    expect(signal.aborted).toBe(false);
  });
});

// D-1052: 「さらに表示」(limit だけが増えた)の取得中は前の結果を残す。条件を変えた検索では残さない。
describe("さらに表示の取得中の結果", () => {
  it("isShowMoreOf は limit だけが増えたときだけ true", () => {
    expect(isShowMoreOf(params, { ...params, limit: 400 })).toBe(true);
    expect(isShowMoreOf(params, { ...params, limit: 200 })).toBe(false);
    expect(isShowMoreOf({ ...params, limit: 400 }, params)).toBe(false);
    expect(isShowMoreOf(params, { ...params, limit: 400, mode: "gap" })).toBe(false);
    expect(isShowMoreOf(params, { ...params, limit: 400, approachOnly: true })).toBe(false);
    expect(isShowMoreOf(null, params)).toBe(false);
  });

  it("limit だけ増やすと取得中も前の結果を出し(isPlaceholderData)、条件を変えると出さない", async () => {
    const { wrapper } = setup();
    mockGetSuggestions.mockResolvedValueOnce({ items: [{ id: "a" }], totalFound: 2 });
    const { result, rerender } = renderHook(({ p }) => useSetplaySuggestions(1, p), {
      wrapper,
      initialProps: { p: params },
    });
    await waitFor(() => expect(result.current.data?.items).toHaveLength(1));

    mockGetSuggestions.mockImplementation(() => new Promise(() => {})); // 取得中のまま
    rerender({ p: { ...params, limit: 400 } });
    await waitFor(() => expect(mockGetSuggestions).toHaveBeenCalledTimes(2));
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data?.items).toHaveLength(1);

    rerender({ p: { ...params, limit: 400, mode: "gap" } });
    await waitFor(() => expect(mockGetSuggestions).toHaveBeenCalledTimes(3));
    expect(result.current.isPlaceholderData).toBe(false);
    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });
});
