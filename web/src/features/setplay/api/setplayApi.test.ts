import { afterEach, describe, expect, it, vi } from "vitest";

import { setplayApi, type GetSuggestionsParams } from "./setplayApi";

const mockFetchJSON = vi.fn();
vi.mock("@/lib/api-client", () => ({
  fetchJSON: (...a: unknown[]) => mockFetchJSON(...a),
}));

const base: GetSuggestionsParams = {
  nMin: 1,
  nMax: 0,
  sort: "n",
  targetTypes: ["normal", "unique", "special_projectile"],
  includeZeroDamage: false,
  targetMoveId: null,
  mode: "meaty",
  gMin: 1,
  gMax: 13,
  limit: 200,
};

function sentParams(): URLSearchParams {
  const url = mockFetchJSON.mock.calls[mockFetchJSON.mock.calls.length - 1]?.[0] as string;
  return new URLSearchParams(url.split("?")[1]);
}

afterEach(() => vi.clearAllMocks());

// M47-02 §3.3-4: 条件パネルの「最大」を空欄(= nMax 0)にしても、API へ送る値は変わらない。
describe("setplayApi.getSuggestions の n_max", () => {
  it("nMax 0(空欄＝上限なし)のときは n_max を送らない", () => {
    void setplayApi.getSuggestions(1, base);
    expect(sentParams().has("n_max")).toBe(false);
    expect(sentParams().get("n_min")).toBe("1");
  });

  it("nMax に数があれば meaty のとき n_max を送る", () => {
    void setplayApi.getSuggestions(1, { ...base, nMax: 5 });
    expect(sentParams().get("n_max")).toBe("5");
  });

  it("gap のときは nMax があっても n_max を送らず g_min / g_max を送る", () => {
    void setplayApi.getSuggestions(1, { ...base, nMax: 5, mode: "gap" });
    const p = sentParams();
    expect(p.has("n_max")).toBe(false);
    expect([p.get("g_min"), p.get("g_max")]).toEqual(["1", "13"]);
  });
});

// M47-04: 繋ぎだけ(filler)は remain を送り、n_max / g_* は送らない。他のモードは remain を送らない。
describe("setplayApi.getSuggestions の remain(M47-04)", () => {
  it("filler のときは mode=filler と remain を送り、n_max / g_min / g_max は送らない", () => {
    void setplayApi.getSuggestions(1, { ...base, nMax: 5, mode: "filler", remain: 42 });
    const p = sentParams();
    expect(p.get("mode")).toBe("filler");
    expect(p.get("remain")).toBe("42");
    expect(p.has("n_max")).toBe(false);
    expect(p.has("g_min")).toBe(false);
  });

  it("filler で remain 0 も送る(0 は正当値)", () => {
    void setplayApi.getSuggestions(1, { ...base, mode: "filler", remain: 0 });
    expect(sentParams().get("remain")).toBe("0");
  });

  it("meaty / gap では remain を送らない", () => {
    void setplayApi.getSuggestions(1, { ...base, remain: 4 });
    expect(sentParams().has("remain")).toBe(false);
    void setplayApi.getSuggestions(1, { ...base, mode: "gap", remain: 4 });
    expect(sentParams().has("remain")).toBe(false);
  });
});

// M47-03(A2): 取り消しの手段(signal)を通信へ渡す。渡さないときは今と同じ(signal なし)。
describe("setplayApi.getSuggestions の signal", () => {
  it("signal を渡すと fetchJSON の init に載る", () => {
    const controller = new AbortController();
    void setplayApi.getSuggestions(1, base, controller.signal);
    const init = mockFetchJSON.mock.calls[mockFetchJSON.mock.calls.length - 1]?.[1] as RequestInit;
    expect(init.signal).toBe(controller.signal);
  });

  it("signal を渡さないときは init.signal が無い", () => {
    void setplayApi.getSuggestions(1, base);
    const init = mockFetchJSON.mock.calls[mockFetchJSON.mock.calls.length - 1]?.[1] as RequestInit;
    expect(init.signal).toBeUndefined();
  });
});

// M47-05: 絞り込みは true のときだけ送る(OFF の要求は変わらない)。ガード時 0F 以上は meaty のときだけ送る。
describe("setplayApi.getSuggestions の絞り込み(M47-05)", () => {
  it("OFF(省略・false)のときは 3 つとも送らない", () => {
    void setplayApi.getSuggestions(1, base);
    let p = sentParams();
    expect([p.has("approach_only"), p.has("block_safe_only"), p.has("chain_cancel_only")]).toEqual([false, false, false]);
    void setplayApi.getSuggestions(1, { ...base, approachOnly: false, blockSafeOnly: false, chainCancelOnly: false });
    p = sentParams();
    expect([p.has("approach_only"), p.has("block_safe_only"), p.has("chain_cancel_only")]).toEqual([false, false, false]);
  });

  it("true のものを true で送る", () => {
    void setplayApi.getSuggestions(1, { ...base, approachOnly: true, blockSafeOnly: true, chainCancelOnly: true });
    const p = sentParams();
    expect([p.get("approach_only"), p.get("block_safe_only"), p.get("chain_cancel_only")]).toEqual(["true", "true", "true"]);
  });

  it("gap / filler のときは block_safe_only を送らない(接近・連打キャンセルは送る)", () => {
    for (const mode of ["gap", "filler"] as const) {
      void setplayApi.getSuggestions(1, { ...base, mode, remain: 4, approachOnly: true, blockSafeOnly: true, chainCancelOnly: true });
      const p = sentParams();
      expect(p.has("block_safe_only")).toBe(false);
      expect([p.get("approach_only"), p.get("chain_cancel_only")]).toEqual(["true", "true"]);
    }
  });
});
