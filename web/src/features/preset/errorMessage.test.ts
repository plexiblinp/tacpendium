import { afterEach, describe, expect, it } from "vitest";

import i18n from "@/lib/i18n";

import { PresetApiError } from "./api";
import { presetErrorMessage } from "./errorMessage";

function apiError(code: string, message: string, details?: Record<string, unknown>) {
  return new PresetApiError(409, { error: { code, message, details } }, "HTTP 409");
}

describe("presetErrorMessage", () => {
  it("サーバーが返したメッセージを優先する", () => {
    const err = apiError("preset_limit_exceeded", "プリセットは全体で 8 件までです");
    expect(presetErrorMessage(err, "失敗しました")).toBe(
      "プリセットは全体で 8 件までです",
    );
  });

  it("API エラーでなければフォールバックを返す", () => {
    expect(presetErrorMessage(new Error("boom"), "失敗しました")).toBe("失敗しました");
  });

  it("メッセージが空ならフォールバックを返す", () => {
    expect(presetErrorMessage(apiError("x", "  "), "失敗しました")).toBe("失敗しました");
  });
});

// M51-02a: コードから訳文(ja はサーバの文面のまま)。
describe("presetErrorMessage の訳文", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja はサーバの文面 ・en はコードの訳文(訳文の無いコードはサーバの文面)", async () => {
    const dup = apiError("preset_name_duplicate", "同名のプリセットが既に存在します");
    const internal = apiError("internal_error", "プリセットの保存に失敗しました");
    expect(presetErrorMessage(dup, "f")).toBe("同名のプリセットが既に存在します");
    expect(presetErrorMessage(internal, "f")).toBe("プリセットの保存に失敗しました");
    await i18n.changeLanguage("en");
    expect(presetErrorMessage(dup, "f")).not.toMatch(/[ぁ-んァ-ン一-龥]/);
    expect(presetErrorMessage(internal, "f")).toBe("A server error occurred");
    expect(presetErrorMessage(apiError("preset_limit_exceeded", "上限 8 件"), "f")).toBe("上限 8 件");
  });
});

describe("PresetApiError", () => {
  it("★衝突した表記を details から取り出せる(fetchJSON では取れない情報)", () => {
    const err = apiError("alias_conflict", "「5LP」が重複しています", {
      aliasText: "5LP",
    });
    expect(err.code).toBe("alias_conflict");
    expect(err.conflictAliasText).toBe("5LP");
  });

  it("本体が読めなかった場合は undefined を返す", () => {
    const err = new PresetApiError(500, null, "HTTP 500");
    expect(err.code).toBeUndefined();
    expect(err.conflictAliasText).toBeUndefined();
    expect(err.serverMessage).toBeUndefined();
  });
});
