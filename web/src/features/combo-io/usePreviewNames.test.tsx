import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";

import type { ComboImportPreviewResponse } from "./types";

vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacters: () => ({
    data: [{ id: 1, code: "ryu", nameJa: "リュウ", nameEn: "Ryu", sortOrder: 1, gameId: 1 }],
  }),
}));

vi.mock("@/lib/api-client", () => ({
  fetchJSON: vi.fn(async () => ({
    items: [{ id: 1, characterId: 1, code: "mk", category: "normal", nameJa: "しゃがみ中K" }],
  })),
}));

import { usePreviewNames } from "./usePreviewNames";

const preview = {
  combos: [{ characterCode: "ryu", localId: "r1" }],
  setups: [],
} as unknown as ComboImportPreviewResponse;

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

// ★M51-02b: キャラ名は画面の言語(characterDisplayName)、技名(nameJa)はデータのまま。
describe("usePreviewNames", () => {
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage("ja");
    });
  });

  it("ja: キャラ名は nameJa ・技名は nameJa ・未知 code はそのまま", async () => {
    const { result } = renderHook(() => usePreviewNames(preview), { wrapper });
    expect(result.current.resolveCharacter("ryu")).toBe("リュウ");
    expect(result.current.resolveCharacter("unknown")).toBe("unknown");
    await waitFor(() => expect(result.current.resolveMove("ryu", "mk")).toBe("しゃがみ中K"));
  });

  it("en: キャラ名は nameEn、技名はデータのまま", async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    const { result } = renderHook(() => usePreviewNames(preview), { wrapper });
    expect(result.current.resolveCharacter("ryu")).toBe("Ryu");
    await waitFor(() => expect(result.current.resolveMove("ryu", "mk")).toBe("しゃがみ中K"));
  });
});
