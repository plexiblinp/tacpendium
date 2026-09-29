import { useSyncExternalStore } from "react";

const MOBILE_QUERY = "(max-width: 639px)";

// ★M48-07: matchMedia を持たない環境(jsdom の既定)では「スマホではない」として扱う。
//   仮想コントローラの通常技タブが本フックを使うようになり、matchMedia を
//   スタブしていない既存の部品テストからも呼ばれるため。⇒ 実ブラウザでの判定は変わらない。
function hasMatchMedia(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function";
}

function subscribe(callback: () => void): () => void {
  if (!hasMatchMedia()) return () => {};
  const mql = window.matchMedia(MOBILE_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSnapshot(): boolean {
  if (!hasMatchMedia()) return false;
  return window.matchMedia(MOBILE_QUERY).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
