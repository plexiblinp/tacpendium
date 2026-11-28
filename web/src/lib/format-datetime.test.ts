// M58-01 §4.5: 日時を画面の言語の形にする。
import { describe, expect, it } from "vitest";

import { formatDateTime } from "./format-datetime";

describe("formatDateTime", () => {
  const iso = "2026-11-15T03:05:22Z";
  it("ja は yyyy/MM/dd HH:mm", () => {
    expect(formatDateTime(iso, "ja")).toMatch(/^2026\/11\/1[45] \d{2}:05$/);
  });
  it("en は MM/dd/yyyy, hh:mm(AM/PM)", () => {
    expect(formatDateTime(iso, "en")).toMatch(/^11\/1[45]\/2026, \d{2}:05( [AP]M)?$/);
  });
  it("★言語で形が変わる", () => {
    expect(formatDateTime(iso, "ja")).not.toBe(formatDateTime(iso, "en"));
  });
  it("解釈できない値はそのまま ・空は空", () => {
    expect(formatDateTime("not-a-date", "ja")).toBe("not-a-date");
    expect(formatDateTime("", "ja")).toBe("");
    expect(formatDateTime(undefined, "ja")).toBe("");
  });
});
