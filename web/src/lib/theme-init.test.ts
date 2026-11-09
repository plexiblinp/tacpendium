import fs from "node:fs";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stubMatchMedia } from "@/test/stub-match-media";

import { DARK_CLASS, DARK_MEDIA_QUERY, THEME_PREFERENCES, UI_THEME_STORAGE_KEY } from "./theme";

// M50-01: public/theme-init.js(描画の前に <html> の `dark` を決める classic script)。
//
// ★同ファイルは TypeScript から import できず、scripts/check-browser-storage-keys.sh の走査
//   (web/src の *.ts(x))の外にある。⇒ (1) 本文が theme.ts と同じキー ・値の集合 ・クラス名 ・
//   media query を持つこと、(2) 実際に走らせて <html> が決まること、をここで見る。

const SCRIPT_PATH = path.resolve(__dirname, "../../public/theme-init.js");
const source = fs.readFileSync(SCRIPT_PATH, "utf8");

function run(): void {
  // eslint 等の対象外の素の JS を、そのまま評価する(ブラウザが <head> で走らせるのと同じ)。
  new Function(source)();
}

const html = () => document.documentElement;
let mm: ReturnType<typeof stubMatchMedia> | null = null;

beforeEach(() => {
  localStorage.clear();
  html().classList.remove("dark");
  html().style.colorScheme = "";
});

afterEach(() => {
  mm?.restore();
  mm = null;
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("theme.ts との同期", () => {
  it("保存キー ・クラス名 ・media query が同じ", () => {
    expect(source).toContain(`"${UI_THEME_STORAGE_KEY}"`);
    expect(source).toContain(`"${DARK_CLASS}"`);
    expect(source).toContain(`"${DARK_MEDIA_QUERY}"`);
  });
  it("受け付ける値の集合が同じ", () => {
    const accepted = [...source.matchAll(/v === "([a-z]+)"/g)].map((m) => m[1]).sort();
    expect(accepted).toEqual([...THEME_PREFERENCES].sort());
  });
});

describe("実際に走らせる", () => {
  it("保存＝dark なら OS が明るくても暗い", () => {
    mm = stubMatchMedia(false);
    localStorage.setItem(UI_THEME_STORAGE_KEY, JSON.stringify("dark"));
    run();
    expect(html().classList.contains("dark")).toBe(true);
    expect(html().style.colorScheme).toBe("dark");
  });
  it("保存＝light なら OS が暗くても明るい", () => {
    mm = stubMatchMedia(true);
    localStorage.setItem(UI_THEME_STORAGE_KEY, JSON.stringify("light"));
    run();
    expect(html().classList.contains("dark")).toBe(false);
    expect(html().style.colorScheme).toBe("light");
  });
  it("保存が無ければ OS に従う(OS が暗い)", () => {
    mm = stubMatchMedia(true);
    run();
    expect(html().classList.contains("dark")).toBe(true);
  });
  it("壊れた値は OS に従う", () => {
    mm = stubMatchMedia(true);
    localStorage.setItem(UI_THEME_STORAGE_KEY, "{oops");
    run();
    expect(html().classList.contains("dark")).toBe(true);
  });
  it("読めない(getItem が throw)ときも落ちず、OS に従う", () => {
    mm = stubMatchMedia(true);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => run()).not.toThrow();
    expect(html().classList.contains("dark")).toBe(true);
  });
  it("matchMedia が無い環境では明るい", () => {
    run();
    expect(html().classList.contains("dark")).toBe(false);
  });
});
