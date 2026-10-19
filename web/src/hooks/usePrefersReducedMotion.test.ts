import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

// M43-11(レビュー 中-3): ドラッグの動きを止める判定の入口。useIsMobile.test.ts と同じ形。
function stubMatchMedia(initial: boolean) {
  let matches = initial;
  let listener: ((e: MediaQueryListEvent) => void) | null = null;
  const queries: string[] = [];
  window.matchMedia = vi.fn((query: string) => {
    queries.push(query);
    return {
      get matches() {
        return matches;
      },
      media: query,
      addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        listener = cb;
      },
      removeEventListener: () => {
        listener = null;
      },
    } as unknown as MediaQueryList;
  });
  const set = (value: boolean) => {
    matches = value;
    listener?.({ matches: value } as MediaQueryListEvent);
  };
  return { queries, set };
}

describe("usePrefersReducedMotion", () => {
  const original = window.matchMedia;
  afterEach(() => {
    window.matchMedia = original;
  });

  it("OS の「視差効果を減らす」を見る(問い合わせは prefers-reduced-motion: reduce)", () => {
    const { queries } = stubMatchMedia(true);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(true);
    expect(queries).toContain("(prefers-reduced-motion: reduce)");
  });

  it("設定が変わると追随する", () => {
    const { set } = stubMatchMedia(false);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
    act(() => set(true));
    expect(result.current).toBe(true);
  });

  it("matchMedia を持たない環境では「減らさない」", () => {
    // @ts-expect-error jsdom の既定(matchMedia が無い)を再現する
    window.matchMedia = undefined;
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
  });
});
