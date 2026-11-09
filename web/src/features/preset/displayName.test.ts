import { describe, expect, it } from "vitest";

import i18n from "@/lib/i18n";
import ja from "@/locales/ja.json";
import en from "@/locales/en.json";

import { PRESET_NAME_KEYS, presetDisplayName } from "./displayName";
import { BUILTIN_PRESET_CODES } from "./types";

const SRK = { code: "srk", name: "SRK 記法", isBuiltin: true };
const OWN = { code: "own_1", name: "自分のプリセット", isBuiltin: false };

function lookup(obj: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);
}

describe("presetDisplayName(M51-02c)", () => {
  it("英語では組み込みは英語名、利用者のプリセットは DB の名前のまま", () => {
    const t = i18n.getFixedT("en");
    expect(presetDisplayName(SRK, t)).toBe("SRK Notation");
    expect(presetDisplayName({ ...SRK, code: "numeric" }, t)).toBe("Numpad Notation");
    expect(presetDisplayName({ ...SRK, code: "official_ja_move" }, t)).toBe("Official (Japanese move names)");
    expect(presetDisplayName(OWN, t)).toBe("自分のプリセット");
  });

  it("日本語では組み込みも DB の名前(今の日本語名)のまま", () => {
    const t = i18n.getFixedT("ja");
    expect(presetDisplayName(SRK, t)).toBe("SRK 記法");
    expect(presetDisplayName(OWN, t)).toBe("自分のプリセット");
  });

  it("is_builtin でないものは code が組み込みと同じでも訳さない", () => {
    expect(presetDisplayName({ ...SRK, isBuiltin: false }, i18n.getFixedT("en"))).toBe("SRK 記法");
  });

  it("キーを返す t(未初期化 ・モック)では DB の名前へ落ちる", () => {
    expect(presetDisplayName(SRK, (k) => k)).toBe("SRK 記法");
  });

  it("組み込みの code の全数に en の名前があり、ja は空(＝DB の名前)", () => {
    expect(PRESET_NAME_KEYS).toHaveLength(Object.keys(BUILTIN_PRESET_CODES).length);
    for (const key of PRESET_NAME_KEYS) {
      expect(lookup(ja, key), key).toBe("");
      expect(typeof lookup(en, key) === "string" && lookup(en, key) !== "", key).toBe(true);
    }
  });
});
