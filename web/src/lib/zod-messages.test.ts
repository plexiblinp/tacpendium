import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { zodV3DefaultMessage } from "./zod-messages";

// M53-08: zod 4 の既定の文言を zod 3 のものへ戻す関数(純粋関数の単体)と、入口で読み込まれていること。
// ★スキーマの振る舞いそのものは features/combo/schema.behavior.test.ts ・
//   features/tag/hooks/tagFormSchema.behavior.test.ts が表で固めている。

describe("zodV3DefaultMessage", () => {
  it.each([
    [{ code: "invalid_type", expected: "number", input: undefined }, "Required"],
    [{ code: "invalid_type", expected: "number", input: "1" }, "Expected number, received string"],
    [{ code: "invalid_type", expected: "number", input: NaN }, "Expected number, received nan"],
    [{ code: "invalid_type", expected: "object", input: null }, "Expected object, received null"],
    [{ code: "invalid_type", expected: "object", input: [] }, "Expected object, received array"],
    [{ code: "too_small", origin: "string", minimum: 1, inclusive: true, input: "" }, "String must contain at least 1 character(s)"],
    [{ code: "too_small", origin: "number", minimum: 0, inclusive: false, input: 0 }, "Number must be greater than 0"],
    [{ code: "too_small", origin: "number", minimum: 0, inclusive: true, input: -1 }, "Number must be greater than or equal to 0"],
    [{ code: "too_big", origin: "string", maximum: 2000, inclusive: true, input: "" }, "String must contain at most 2000 character(s)"],
    [{ code: "too_big", origin: "number", maximum: 5, inclusive: true, input: 6 }, "Number must be less than or equal to 5"],
    [{ code: "invalid_value", values: [false], input: true }, "Invalid literal value, expected false"],
  ])("%o → %s", (issue, expected) => {
    expect(zodV3DefaultMessage(issue as never)).toBe(expected);
  });

  it.each([
    ["+Infinity(zod 3 に前例が無い＝zod 4 の既定に任せる)", { code: "invalid_type", expected: "number", input: Infinity }],
    ["-Infinity(同上)", { code: "invalid_type", expected: "number", input: -Infinity }],
    ["写していない種類", { code: "invalid_format", format: "email", input: "x" }],
    ["配列の too_small(本アプリは文言を明示している)", { code: "too_small", origin: "array", minimum: 1, inclusive: true, input: [] }],
  ])("%s は undefined", (_name, issue) => {
    expect(zodV3DefaultMessage(issue as never)).toBeUndefined();
  });

  it("Vitest でも設定が効いている(setupFiles)", () => {
    const r = z.string().safeParse(1);
    expect(r.success || r.error.issues[0].message).toBe("Expected string, received number");
  });

  it("アプリの入口(main.tsx)が読み込んでいる", () => {
    const main = readFileSync(join(process.cwd(), "src", "main.tsx"), "utf-8");
    expect(main).toMatch(/^import "@\/lib\/zod-messages";$/m);
  });
});
