import { describe, expect, it } from "vitest";

import { VAL_C02_DUPLICATE_COMBO } from "./api-error";

// M45-04: 生の文字列 "VAL-C02" を定数へ寄せた。置き換えの前後で値が変わっていないことを固定する
// (Go 側 internal/service/validation.CodeC02Duplicate との突き合わせは
//  internal/service/validation/val_code_sync_test.go が行う)。
describe("VAL_C02_DUPLICATE_COMBO", () => {
  it("重複コンボの issue コードは VAL-C02 のまま", () => {
    expect(VAL_C02_DUPLICATE_COMBO).toBe("VAL-C02");
  });
});
