import { describe, expect, it } from "vitest";

import { jaLabel } from "@/test/ja-label";

import { SETUP_PARENT_OUTCOME_LABEL_KEYS, setupParentOutcome } from "./setup-parent-outcome";

// ★M48-03 #5: 本番(commit)の規則＝重複の親は skip なら配下ごと飛ばし、setups_only なら既存へ解決する。
//   在る条件と無い条件の両方を置く(重複する / しない、選ぶ / 選ばない、skip / setups_only)。
const combos = new Map([
  ["c1", { duplicate: false, isDraft: false }],
  ["c2", { duplicate: true, isDraft: false }],
  ["c3", { duplicate: false, isDraft: true }],
]);
const all = new Set(["c1", "c2", "c3"]);

describe("setupParentOutcome", () => {
  it("重複しない親を選んでいれば ○(今のまま)", () => {
    expect(setupParentOutcome({ parentComboLocalId: "c1" }, combos, all, "skip")).toBe("ok");
  });

  it("★重複の親は skip のとき「重複で飛ばす」(着手前は ○ だった)", () => {
    expect(setupParentOutcome({ parentComboLocalId: "c2" }, combos, all, "skip")).toBe(
      "dup_skip",
    );
  });

  it("重複の親でも setups_only なら ○(既存の重複相手へ解決される)", () => {
    expect(
      setupParentOutcome({ parentComboLocalId: "c2" }, combos, all, "setups_only"),
    ).toBe("ok");
  });

  it("仮登録の親は重複判定の対象外なので ○", () => {
    expect(setupParentOutcome({ parentComboLocalId: "c3" }, combos, all, "skip")).toBe("ok");
  });

  it("親を選んでいなければ ×(重複かどうかに関わらない)", () => {
    const none = new Set<string>();
    expect(setupParentOutcome({ parentComboLocalId: "c1" }, combos, none, "skip")).toBe(
      "missing",
    );
    expect(setupParentOutcome({ parentComboLocalId: "c2" }, combos, none, "skip")).toBe(
      "missing",
    );
  });

  it("同じ CSV に親行が無ければ ×", () => {
    expect(setupParentOutcome({ parentComboLocalId: "zz" }, combos, all, "skip")).toBe(
      "missing",
    );
  });

  it("数値の親は既存コンボ ID とみなして ○(本番の resolveSetupParent と同じ)", () => {
    expect(setupParentOutcome({ parentComboLocalId: "42" }, combos, all, "skip")).toBe("ok");
  });
});

describe("SETUP_PARENT_OUTCOME_LABEL_KEYS(M51-02b)", () => {
  it("ja の記号は移す前と同じ(○ ／ 重複で飛ばす ／ ×)", () => {
    expect(jaLabel(SETUP_PARENT_OUTCOME_LABEL_KEYS.ok)).toBe("○");
    expect(jaLabel(SETUP_PARENT_OUTCOME_LABEL_KEYS.dup_skip)).toBe("重複で飛ばす");
    expect(jaLabel(SETUP_PARENT_OUTCOME_LABEL_KEYS.missing)).toBe("×");
  });
});
