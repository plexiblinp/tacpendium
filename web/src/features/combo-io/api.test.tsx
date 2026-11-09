// M51-02b(§4.3 ・§9.4-2): CSV は BE 生成であり、機械が読む値は言語で変えない。
// ⇒ 画面の言語を en にしても、CSV の書き出しの要求(URL ・送る値)は ja のときと同じであること。
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import { useExportCombo, type ExportCsvVariables } from "./api";

function createWrapper() {
  const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
}

const VARIABLES: ExportCsvVariables = {
  params: {
    range: "filter",
    characterId: 7,
    tagIds: [1, 2],
    position: "corner_self",
    hitType: "punish_counter",
    opponentStance: "crouching",
    isDraft: false,
  },
  baseName: "combos_filtered_3_20261102-000000",
};

describe("useExportCombo(CSV)は言語で要求を変えない", () => {
  const fetchMock = vi.fn(
    async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(new Blob(["zip"]), { status: 200 }),
  );

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    // jsdom はダウンロードの遷移を実装していないため、a.click() を止める。
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockClear();
    await i18n.changeLanguage("ja");
  });

  async function runOnce(lang: "ja" | "en") {
    await i18n.changeLanguage(lang);
    const { result } = renderHook(() => useExportCombo(), {
      wrapper: createWrapper(),
    });
    await act(async () => {
      await result.current.mutateAsync(VARIABLES);
    });
    const [input, init] = fetchMock.mock.calls.at(-1)!;
    return { url: String(input), init };
  }

  it("ja と en で URL ・メソッド ・送る値が同じ(言語を送らない)", async () => {
    const ja = await runOnce("ja");
    const en = await runOnce("en");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(en.url).toBe(ja.url);
    expect(en.init).toEqual(ja.init);
    expect(ja.url.startsWith("/api/export/csv?")).toBe(true);
    // 言語らしき値が URL に乗っていない
    expect(en.url).not.toMatch(/lang|locale|=en\b/i);
  });
});
