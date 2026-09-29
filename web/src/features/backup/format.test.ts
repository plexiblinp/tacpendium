import { describe, expect, it } from "vitest";

import { causeKey, formatBackupTime } from "./format";

describe("formatBackupTime", () => {
  it("年月日と時分を出す", () => {
    const s = formatBackupTime("2026-10-13T03:30:00Z", "ja");
    expect(s).toMatch(/2026/);
    expect(s).toMatch(/10/);
    expect(s).toMatch(/13|14/); // 時差で日付が変わりうる
  });
  it("読めない値はそのまま返す", () => {
    expect(formatBackupTime("not a date", "ja")).toBe("not a date");
  });
});

describe("causeKey", () => {
  it("4 つの原因はそれぞれのキー、知らない値は「その他」", () => {
    expect(causeKey("disk_full")).toBe("settings.data.cause.disk_full");
    expect(causeKey("permission")).toBe("settings.data.cause.permission");
    expect(causeKey("in_use")).toBe("settings.data.cause.in_use");
    expect(causeKey("other")).toBe("settings.data.cause.other");
    expect(causeKey("weird")).toBe("settings.data.cause.other");
    expect(causeKey(undefined)).toBe("settings.data.cause.other");
  });
});
