import { createLocalStorageHelper } from "@/lib/browser-storage";

// 画面の配色(テーマ)の決め方(M50-01・`D-1247` A)。
//
// 状態は 3 つ: light(明るい) ／ dark(暗い) ／ system(OS に従う)。
//   1. 保存した選択(設定画面の 3 択 ・共通ヘッダの反転で選んだもの)
//   2. 保存が無い ・読めない ・壊れた値なら system
//   system のときは OS の設定(prefers-color-scheme)に従い、OS の設定が変わったら追随する。
//
// ★描画の前に <html> の `dark` を決めるのは public/theme-init.js(React より前に同期で走る)。
//   本ファイルと同じキー ・同じ値の集合を持つ。⇒ 揃っていることは theme-init.test.ts が見る。
//
// ★ゲート(M50-01 で置いた「リリースのビルドでは明るい色に固定し、切り替えを出さない」判定)は
//   M50-06 で撤去した(画面の生の色の置き換えが終わったため)。どのビルドでも切り替えが出て、
//   vite.config.ts の themeInitScript が theme-init.js のタグを差し込む。

export const THEME_PREFERENCES = ["light", "dark", "system"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

/** 解決後の配色(画面に実際に出る方)。 */
export type ResolvedTheme = "light" | "dark";

/** 保存が無いときの選択(`D-1247` A＝OS に従う)。 */
export const DEFAULT_THEME_PREFERENCE: ThemePreference = "system";

/** 選んだ配色の保存キー(web/CLAUDE.md §1 の台帳 #15)。★public/theme-init.js にも同じ文字列がある。 */
export const UI_THEME_STORAGE_KEY = "ui-theme-v1";

/** <html> に付けるクラス(tailwind.config.js の darkMode: ["class"])。 */
export const DARK_CLASS = "dark";

/** OS の設定を見る media query。 */
export const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

const themeStorage = createLocalStorageHelper<string>(UI_THEME_STORAGE_KEY);

/** normalizeThemePreference は保存値を 3 つのどれかへ寄せる。それ以外(壊れた値)は null。 */
export function normalizeThemePreference(value: unknown): ThemePreference | null {
  return typeof value === "string" && (THEME_PREFERENCES as readonly string[]).includes(value)
    ? (value as ThemePreference)
    : null;
}

/** loadThemePreference は保存した選択を返す。無い ・読めない ・壊れた値は system。 */
export function loadThemePreference(): ThemePreference {
  return normalizeThemePreference(themeStorage.load()) ?? DEFAULT_THEME_PREFERENCE;
}

/** saveThemePreference は選択を保存する(書けなくても画面は落とさない＝browser-storage の約束)。 */
export function saveThemePreference(pref: ThemePreference): void {
  themeStorage.save(pref);
}

/** resolveTheme は選択と OS の設定から、画面に出す配色を決める。 */
export function resolveTheme(pref: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (pref === "system") return systemDark ? "dark" : "light";
  return pref;
}

/** oppositeTheme は今の配色の反対(共通ヘッダの反転が保存する値)。 */
export function oppositeTheme(resolved: ResolvedTheme): ResolvedTheme {
  return resolved === "dark" ? "light" : "dark";
}

function hasMatchMedia(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function";
}

/** systemPrefersDark は OS が暗い設定か。matchMedia が無い環境(jsdom の既定)では false。 */
export function systemPrefersDark(): boolean {
  if (!hasMatchMedia()) return false;
  return window.matchMedia(DARK_MEDIA_QUERY).matches;
}

/**
 * applyThemeClass は <html> の `dark` と color-scheme(スクロールバー ・フォームの部品の既定色)を合わせる。
 */
export function applyThemeClass(resolved: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle(DARK_CLASS, resolved === "dark");
  root.style.colorScheme = resolved;
}

// ---- 購読(useSyncExternalStore 用) ----
//
// ★ヘッダの反転 ・設定画面の 3 択 ・Toaster が同時にマウントされる。⇒ 面ごとに useState を持たせると
//   片方で切り替えても他方は古い値を見る(web/CLAUDE.md §1 の #11 ・#12 と同じ理由)。

export interface ThemeSnapshot {
  preference: ThemePreference;
  resolved: ResolvedTheme;
}

const listeners = new Set<() => void>();
let cached: ThemeSnapshot | null = null;
// ★OS の設定と他のタブの保存は、購読者が何人いても 1 本だけ聞く(M50-01 レビュー 低-2＝購読者ごとに
//   聞くと、1 回の変更で refresh が N 回走り、通知が N² 回になる)。
let detachSources: (() => void) | null = null;

function computeSnapshot(): ThemeSnapshot {
  const preference = loadThemePreference();
  return { preference, resolved: resolveTheme(preference, systemPrefersDark()) };
}

function refresh(): void {
  const next = computeSnapshot();
  if (!cached || cached.preference !== next.preference || cached.resolved !== next.resolved) {
    cached = next;
  }
  applyThemeClass(cached.resolved);
  listeners.forEach((l) => l());
}

function attachSources(): () => void {
  const mql = hasMatchMedia() ? window.matchMedia(DARK_MEDIA_QUERY) : null;
  const onSystemChange = () => refresh();
  // 他のタブで選び直したら追随する(M50-01 レビュー 低-8)。
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === UI_THEME_STORAGE_KEY) refresh();
  };
  mql?.addEventListener("change", onSystemChange);
  window.addEventListener("storage", onStorage);
  return () => {
    mql?.removeEventListener("change", onSystemChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** getThemeSnapshot は今の選択と配色(同じ値なら同じ参照を返す＝useSyncExternalStore の約束)。 */
export function getThemeSnapshot(): ThemeSnapshot {
  if (!cached) cached = computeSnapshot();
  return cached;
}

/**
 * subscribeTheme は選択の変更と、OS の設定の変更(system のときだけ効く)・他のタブの保存を購読する。
 * ★最初の購読で <html> を 1 回合わせる(theme-init.js が読み込めなかったときの二重の守り＝M50-01 レビュー 低-6)。
 */
export function subscribeTheme(listener: () => void): () => void {
  if (listeners.size === 0) {
    detachSources = attachSources();
    applyThemeClass(getThemeSnapshot().resolved);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      detachSources?.();
      detachSources = null;
    }
  };
}

/**
 * setThemePreference は利用者が選んだ配色を保存し、<html> へ反映する。
 * ★配色を選ぶ箇所(設定画面 ・共通ヘッダ)はすべてここを通す。
 */
export function setThemePreference(pref: ThemePreference): void {
  saveThemePreference(pref);
  refresh();
}

/** テスト用: 購読の状態を捨てる(モジュールの cached を次の読み取りで取り直させる)。 */
export function resetThemeStateForTest(): void {
  cached = null;
  listeners.clear();
  detachSources?.();
  detachSources = null;
}
