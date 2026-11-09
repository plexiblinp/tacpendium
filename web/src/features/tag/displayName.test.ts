import { describe, expect, it } from "vitest";

import i18n from "@/lib/i18n";

import { tagDisplayName } from "./displayName";

// M51-02c: システムタグ(マイコンボの状態)だけ画面の言語で出す。利用者のタグはデータのまま。
describe("tagDisplayName", () => {
  const inUse = { name: "使用中", category: "mycombo_status" };

  it("ja: システムタグも DB の名前と同じ語", () => {
    expect(tagDisplayName(inUse, i18n.getFixedT("ja"))).toBe("使用中");
  });

  it("en: システムタグは状態の語", () => {
    expect(tagDisplayName(inUse, i18n.getFixedT("en"))).toBe(i18n.getFixedT("en")("myCombo.status.in_use"));
    expect(tagDisplayName(inUse, i18n.getFixedT("en"))).not.toBe("使用中");
  });

  it("利用者のタグ(category が違う ・名前が違う)は訳さない", () => {
    expect(tagDisplayName({ name: "使用中", category: undefined }, i18n.getFixedT("en"))).toBe("使用中");
    expect(tagDisplayName({ name: "起き攻め", category: "mycombo_status" }, i18n.getFixedT("en"))).toBe("起き攻め");
  });
});
