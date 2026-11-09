import { afterEach, describe, expect, it } from "vitest";

import i18n from "@/lib/i18n";
import en from "@/locales/en.json";

import { tagApiErrorReason } from "./tagApi";

// M51-02c: タグの保存の失敗の文面。ja はサーバの文面 ・en は訳文 ・本文が無ければ画面の汎用の文面。
describe("tagApiErrorReason", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  // ★本文はサーバの実際の文面。ja の訳文はサーバと同じ文字列である(lib/api-error-message.ts の注記)。
  const inUse = { body: { error: { code: "tag_in_use", message: "このタグは使用中です。確認の上削除してください" } } };
  // ★ja の値が空(＝サーバの文面を出す)コード。
  const internal = { body: { error: { code: "internal_error", message: "サーバーエラーが発生しました" } } };

  it("ja: サーバの文面", () => {
    expect(tagApiErrorReason(inUse, "汎用", i18n.t)).toBe("このタグは使用中です。確認の上削除してください");
    expect(tagApiErrorReason(internal, "汎用", i18n.t)).toBe("サーバーエラーが発生しました");
  });

  it("en: コードの訳文", async () => {
    await i18n.changeLanguage("en");
    expect(tagApiErrorReason(inUse, "generic", i18n.t)).toBe(en.errors.api.tag_in_use);
    expect(tagApiErrorReason(internal, "generic", i18n.t)).toBe(en.errors.api.internal_error);
  });

  it("本文が無ければ fallback", () => {
    expect(tagApiErrorReason({ body: null }, "汎用", i18n.t)).toBe("汎用");
  });
});
