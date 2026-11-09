import { vi } from "vitest";

/**
 * stubMatchMedia は window.matchMedia を、値を後から変えられる偽物へ差し替える(M50-01)。
 * jsdom は matchMedia を持たない。⇒ 呼んだ側が afterEach で元へ戻すこと(restore を返す)。
 * set(true) で matches を変え、登録された change の購読者を呼ぶ。
 */
export function stubMatchMedia(initial: boolean) {
  const original = window.matchMedia;
  let matches = initial;
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const queries: string[] = [];
  window.matchMedia = vi.fn((query: string) => {
    queries.push(query);
    return {
      get matches() {
        return matches;
      },
      media: query,
      addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        listeners.add(cb);
      },
      removeEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        listeners.delete(cb);
      },
    } as unknown as MediaQueryList;
  });
  const set = (value: boolean) => {
    matches = value;
    listeners.forEach((cb) => cb({ matches: value } as MediaQueryListEvent));
  };
  const restore = () => {
    window.matchMedia = original;
  };
  return { queries, set, restore, listenerCount: () => listeners.size };
}
