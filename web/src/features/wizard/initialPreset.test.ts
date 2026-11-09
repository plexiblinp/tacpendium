import { describe, expect, it } from "vitest";

import { initialWizardPresetId } from "./initialPreset";

const PRESETS = [
  { id: 1, code: "official_ja_move", isBuiltin: true },
  { id: 3, code: "numeric", isBuiltin: true },
  { id: 5, code: "srk", isBuiltin: true },
  // 利用者が作ったプリセットに code "srk" が付いていても組み込みとは見なさない
  { id: 9, code: "srk", isBuiltin: false },
];

describe("initialWizardPresetId(M51-02c)", () => {
  it("未初期化 ・英語なら組み込みの SRK", () => {
    expect(initialWizardPresetId({ language: "en", isInitialized: false, configPresetId: 1, presets: PRESETS })).toBe(5);
  });

  it.each(["zh-Hans", "zh-Hant", "ko"] as const)("M51-03: 未初期化 ・%s も組み込みの SRK(§9.4-3 (a))", (language) => {
    expect(initialWizardPresetId({ language, isInitialized: false, configPresetId: 1, presets: PRESETS })).toBe(5);
  });

  it("未初期化 ・日本語なら config の既定のまま", () => {
    expect(initialWizardPresetId({ language: "ja", isInitialized: false, configPresetId: 1, presets: PRESETS })).toBe(1);
  });

  it("初期化済みなら言語に依らず config の既定(選んである既定を書き換えない)", () => {
    expect(initialWizardPresetId({ language: "en", isInitialized: true, configPresetId: 3, presets: PRESETS })).toBe(3);
  });

  it("プリセットがまだ読めていない ・SRK が無いときは config の既定", () => {
    expect(initialWizardPresetId({ language: "en", isInitialized: false, configPresetId: 1, presets: undefined })).toBe(1);
    expect(initialWizardPresetId({ language: "en", isInitialized: false, configPresetId: 1, presets: PRESETS.slice(0, 2) })).toBe(1);
  });
});
