import { describe, expect, it } from "vitest";
import {
  DEFAULT_PAGE_SIZE,
  clampPage,
  countOffPage,
  pageItems,
  pageOffset,
  pageRange,
  parsePage,
  parsePageSize,
  totalPages,
} from "./pagination";

describe("parsePageSize", () => {
  it("選択肢の値はそのまま", () => {
    expect(parsePageSize("50")).toBe(50);
    expect(parsePageSize("500")).toBe(500);
  });
  it("未指定 ・選択肢の外 ・数でないは既定", () => {
    expect(parsePageSize(null)).toBe(DEFAULT_PAGE_SIZE);
    expect(parsePageSize("30")).toBe(DEFAULT_PAGE_SIZE);
    expect(parsePageSize("1000")).toBe(DEFAULT_PAGE_SIZE);
    expect(parsePageSize("abc")).toBe(DEFAULT_PAGE_SIZE);
  });
});

describe("parsePage", () => {
  it("正の整数はそのまま", () => {
    expect(parsePage("3")).toBe(3);
  });
  it("0 以下 ・数でない ・小数 ・未指定は 1", () => {
    for (const raw of [null, "0", "-2", "abc", "1.5", ""]) {
      expect(parsePage(raw)).toBe(1);
    }
  });
});

describe("totalPages / clampPage / pageOffset", () => {
  it("全ページ数は切り上げ。0 件でも 1", () => {
    expect(totalPages(0, 50)).toBe(1);
    expect(totalPages(50, 50)).toBe(1);
    expect(totalPages(51, 50)).toBe(2);
  });
  it("全ページ数を超えたら 1 ページ目", () => {
    expect(clampPage(2, 51, 50)).toBe(2);
    expect(clampPage(3, 51, 50)).toBe(1);
  });
  it("offset は (page-1)*size", () => {
    expect(pageOffset(1, 100)).toBe(0);
    expect(pageOffset(3, 50)).toBe(100);
  });
});

describe("pageRange", () => {
  it("a〜b を返す。最後のページは total で止まる", () => {
    expect(pageRange(1, 50, 51)).toEqual({ from: 1, to: 50 });
    expect(pageRange(2, 50, 51)).toEqual({ from: 51, to: 51 });
  });
  it("0 件は 0〜0", () => {
    expect(pageRange(1, 50, 0)).toEqual({ from: 0, to: 0 });
  });
});

describe("pageItems", () => {
  it("少ないときは全部", () => {
    expect(pageItems(1, 3)).toEqual([1, 2, 3]);
  });
  it("間を省略記号で詰める", () => {
    expect(pageItems(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
  });
  it("1 つだけ空くときは番号で埋める", () => {
    expect(pageItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("countOffPage", () => {
  it("今のページに無い選択だけを数える", () => {
    expect(countOffPage([1, 2, 3], [2, 4])).toBe(2);
    expect(countOffPage([], [1])).toBe(0);
  });
});
