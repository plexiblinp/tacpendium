import { describe, expect, it } from "vitest";

import { createTagFormSchema } from "./useTagFormDialog";

// ★★M53-08: zod 3 → 4 の上げで、タグのフォームの検証が変わらないことを固める表(指示書 §4.2)。
// ★期待は上げる前の zod 3.25.76 で回して観測した値(playbook §4.28 規約 6)。
// ★t は恒等関数を渡す(画面では i18next の t。文言の訳は locale が持ち、本表は「どの鍵が出るか」を見る)。
// ★zod の既定の英語の文言("Required" ほか)も逐語で入っている。
// 推測: 表の置き場・名前・体裁は製造の判断(指示書 §9.2)。

type Expected = "PASS" | Array<[path: string, message: string]>;
const PASS = "PASS" as const;

const TAG_CASES: Array<[name: string, input: unknown, expected: Expected]> = [
  ["正", { name: "a", category: "c", color: "#00AAff" }, PASS],
  ["name 前後の空白は落として通る", { name: " a ", color: "" }, PASS],
  ["name 空", { name: "", color: "" }, [["name", "tag.form.nameRequired"]]],
  ["name 空白だけ", { name: "   ", color: "" }, [["name", "tag.form.nameRequired"]]],
  ["name キー無し", { color: "" }, [["name", "Required"]]],
  ["color 空は通る", { name: "a", color: "" }, PASS],
  ["color 3 桁", { name: "a", color: "#abc" }, [["color", "tag.form.colorFormat"]]],
  ["color # 無し", { name: "a", color: "00aaff" }, [["color", "tag.form.colorFormat"]]],
  ["color キー無し", { name: "a" }, [["color", "Required"]]],
  ["category キー無し", { name: "a", color: "" }, PASS],
  ["category 数値", { name: "a", category: 1, color: "" }, [["category", "Expected string, received number"]]],
  ["name 空 + color 誤り", { name: "", color: "x" }, [["name", "tag.form.nameRequired"], ["color", "tag.form.colorFormat"]]],
];
const schema = createTagFormSchema((k) => k);

function observe(input: unknown): Expected {
  const r = schema.safeParse(input);
  if (r.success) return PASS;
  return r.error.issues.map((i) => [i.path.map(String).join("."), i.message] as [string, string]);
}

describe("M53-08 タグのフォームのスキーマの振る舞いの表(zod 3 で観測した値)", () => {
  it.each(TAG_CASES)("%s", (_name, input, expected) => {
    expect(observe(input)).toEqual(expected);
  });

  it("name の前後の空白は落とした値が結果に入る", () => {
    const r = schema.safeParse({ name: " a ", color: "" });
    expect(r.success && r.data.name).toBe("a");
  });
});
