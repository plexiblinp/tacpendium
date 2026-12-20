import { describe, expect, it } from "vitest";

import en from "@/locales/en.json";
import ja from "@/locales/ja.json";
import ko from "@/locales/ko.json";
import zhHans from "@/locales/zh-Hans.json";
import zhHant from "@/locales/zh-Hant.json";

// M69-02: 制約の告知(setplay.limitations.outOfScope)のジャンプ攻撃の扱いを 5 言語で固定する。
// ジャンプ攻撃は「重ねる」でだけ提案し(前ジャンプの着地の直前に当てる計算)、「汚連携」では技を指定しても出さない。
// ★モード名は画面のモードの文言(setplay.modeMeaty ・modeGap)をそのまま引く(言語ごとに名前が揃うこと)。
const LOCALES = { ja, en, ko, "zh-Hans": zhHans, "zh-Hant": zhHant } as const;

// M54-04 の旧い言い回し(「ジャンプ攻撃を除く」＝どのモードでも出す)。残っていたら失効した記述。
const RETIRED = ["ジャンプ攻撃を除く", "except jump attacks", "점프 공격 제외", "跳跃攻击除外", "跳躍攻擊除外"];

describe("setplay.limitations.outOfScope のジャンプ攻撃(M69-02)", () => {
  for (const [lang, dict] of Object.entries(LOCALES)) {
    it(`${lang}: 重ねる ・汚連携のモード名を含み、旧い言い回しを含まない`, () => {
      const text = dict.setplay.limitations.outOfScope;
      expect(text).toContain(dict.setplay.modeMeaty);
      expect(text).toContain(dict.setplay.modeGap);
      for (const w of RETIRED) expect(text).not.toContain(w);
    });
  }
});
