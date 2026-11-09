import fs from "node:fs";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stubMatchMedia } from "@/test/stub-match-media";

import {
  DARK_MEDIA_QUERY,
  UI_THEME_STORAGE_KEY,
  applyThemeClass,
  getThemeSnapshot,
  loadThemePreference,
  normalizeThemePreference,
  oppositeTheme,
  resetThemeStateForTest,
  resolveTheme,
  setThemePreference,
  subscribeTheme,
  systemPrefersDark,
} from "./theme";

// M50-01: 画面の配色の決まり方(保存 → OS → 既定)と保存の読み書き。

let mm: ReturnType<typeof stubMatchMedia> | null = null;

beforeEach(() => {
  localStorage.clear();
  resetThemeStateForTest();
  document.documentElement.classList.remove("dark");
  document.documentElement.style.colorScheme = "";
});

afterEach(() => {
  mm?.restore();
  mm = null;
  localStorage.clear();
  vi.restoreAllMocks();
});

// ★M50-06: ゲート(リリースのビルドでは切り替えを出さず theme-init.js も差し込まない判定)は撤去した。
//   判定が戻っていないこと(どのビルドでも同じ形になること)を、ビルドの設定を読んで確かめる。
const GATE_ENV = "VITE_THEME_SWITCH";

describe("ゲートの撤去(M50-06)", () => {
  const root = path.resolve(__dirname, "../..");

  it("vite.config.ts は theme-init.js をどのビルドでも <head> の先頭へ差し込む(apply ・印で絞らない)", () => {
    const viteConfig = fs.readFileSync(path.join(root, "vite.config.ts"), "utf8");
    const plugin = viteConfig.slice(viteConfig.indexOf("function themeInitScript"));
    const body = plugin.slice(0, plugin.indexOf("\n}\n"));
    expect(body).toContain('attrs: { src: "/theme-init.js" }');
    expect(body).toContain('injectTo: "head-prepend"');
    expect(body).not.toMatch(/\bapply\b/);
    expect(viteConfig).not.toContain(GATE_ENV);
  });

  it("Makefile のビルドの行(e2e-build ・リリースの各ターゲット)に印が無い", () => {
    const makefile = fs.readFileSync(path.join(root, "../Makefile"), "utf8");
    // ★注記(# の行)には撤去の経緯として印の名前が残る。見るのはレシピの行(タブで始まる行)だけ。
    const recipes = makefile.split("\n").filter((l) => l.startsWith("\t"));
    expect(recipes.filter((l) => l.includes(GATE_ENV))).toEqual([]);
    expect(makefile).toMatch(/e2e-build:[^\n]*\n\tcd web && pnpm build\n/);
  });
});

describe("normalizeThemePreference", () => {
  it("3 つの値はそのまま", () => {
    expect(normalizeThemePreference("light")).toBe("light");
    expect(normalizeThemePreference("dark")).toBe("dark");
    expect(normalizeThemePreference("system")).toBe("system");
  });
  it("それ以外は null(壊れた値)", () => {
    expect(normalizeThemePreference("Dark")).toBeNull();
    expect(normalizeThemePreference("")).toBeNull();
    expect(normalizeThemePreference(1)).toBeNull();
    expect(normalizeThemePreference(null)).toBeNull();
  });
});

describe("resolveTheme", () => {
  it("system は OS に従う", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
  it("明示の選択は OS に依らない", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
  it("oppositeTheme は反対を返す", () => {
    expect(oppositeTheme("dark")).toBe("light");
    expect(oppositeTheme("light")).toBe("dark");
  });
});

describe("保存の読み書き", () => {
  it("保存が無ければ system", () => {
    expect(loadThemePreference()).toBe("system");
  });
  it("保存した値を読む(ヘルパの JSON の形)", () => {
    localStorage.setItem(UI_THEME_STORAGE_KEY, JSON.stringify("dark"));
    expect(loadThemePreference()).toBe("dark");
  });
  it("壊れた値(JSON でない ・対応しない値)は system", () => {
    localStorage.setItem(UI_THEME_STORAGE_KEY, "{oops");
    expect(loadThemePreference()).toBe("system");
    localStorage.setItem(UI_THEME_STORAGE_KEY, JSON.stringify("purple"));
    expect(loadThemePreference()).toBe("system");
  });
  it("読めない(getItem が throw)ときも system で、落ちない", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(loadThemePreference()).toBe("system");
  });
  it("setThemePreference は保存し、<html> へ反映する", () => {
    mm = stubMatchMedia(false);
    setThemePreference("dark");
    expect(localStorage.getItem(UI_THEME_STORAGE_KEY)).toBe(JSON.stringify("dark"));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    setThemePreference("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});

describe("OS の設定", () => {
  it("matchMedia を持たない環境では明るい", () => {
    expect(systemPrefersDark()).toBe(false);
  });
  it("prefers-color-scheme: dark を見る", () => {
    mm = stubMatchMedia(true);
    expect(systemPrefersDark()).toBe(true);
    expect(mm.queries).toContain(DARK_MEDIA_QUERY);
  });
  it("system のときは OS の変更に追随する", () => {
    mm = stubMatchMedia(false);
    const listener = vi.fn();
    const unsubscribe = subscribeTheme(listener);
    expect(getThemeSnapshot().resolved).toBe("light");
    mm.set(true);
    expect(getThemeSnapshot()).toEqual({ preference: "system", resolved: "dark" });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(listener).toHaveBeenCalled();
    unsubscribe();
    expect(mm.listenerCount()).toBe(0);
  });
  it("明示の選択のときは OS が変わっても替わらない", () => {
    mm = stubMatchMedia(false);
    setThemePreference("light");
    const unsubscribe = subscribeTheme(() => {});
    mm.set(true);
    expect(getThemeSnapshot().resolved).toBe("light");
    unsubscribe();
  });
  it("購読者が何人いても OS の設定は 1 本だけ聞き、1 回の変更で各購読者へ 1 回ずつ通知する", () => {
    mm = stubMatchMedia(false);
    const a = vi.fn();
    const b = vi.fn();
    const c = vi.fn();
    const offs = [subscribeTheme(a), subscribeTheme(b), subscribeTheme(c)];
    expect(mm.listenerCount()).toBe(1);
    mm.set(true);
    expect([a.mock.calls.length, b.mock.calls.length, c.mock.calls.length]).toEqual([1, 1, 1]);
    offs.forEach((off) => off());
    expect(mm.listenerCount()).toBe(0);
  });
  it("最初の購読で <html> を合わせる(theme-init.js が読み込めなかったときの守り)", () => {
    mm = stubMatchMedia(false);
    localStorage.setItem(UI_THEME_STORAGE_KEY, JSON.stringify("dark"));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    const off = subscribeTheme(() => {});
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    off();
  });
  it("他のタブで選び直したら(storage イベント)追随する", () => {
    mm = stubMatchMedia(false);
    const listener = vi.fn();
    const off = subscribeTheme(listener);
    expect(getThemeSnapshot().resolved).toBe("light");
    localStorage.setItem(UI_THEME_STORAGE_KEY, JSON.stringify("dark"));
    window.dispatchEvent(new StorageEvent("storage", { key: UI_THEME_STORAGE_KEY }));
    expect(getThemeSnapshot()).toEqual({ preference: "dark", resolved: "dark" });
    expect(listener).toHaveBeenCalledTimes(1);
    off();
  });
  it("同じ値なら同じ参照を返す(useSyncExternalStore の約束)", () => {
    const a = getThemeSnapshot();
    const b = getThemeSnapshot();
    expect(a).toBe(b);
  });
});

describe("applyThemeClass", () => {
  it("dark のときだけ class を付ける", () => {
    applyThemeClass("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    applyThemeClass("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });
});
