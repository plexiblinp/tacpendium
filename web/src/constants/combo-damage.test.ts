import { describe, expect, it } from "vitest";

// ★M51-02c: スキーマの `{ error }` の文言は i18next の既定のインスタンスから引く(schema.ts の注記)。
import "@/lib/i18n";

import { parseComboForm } from "@/features/combo/schema";

import { MAX_COMBO_DAMAGE, MIN_COMBO_DAMAGE } from "./combo-damage";

// M43-16: 画面の zod の damage の範囲が、本ファイルの定数(＝サーバ VAL-C19 ・CSV の取り込みと同じ値)に
// 結び付いていることを固める。
// ★定数とサーバの値の一致は Go 側の internal/model/combo_damage_sync_test.go が見る。
// ★振る舞いの表(schema.behavior.test.ts の damage の行＝M53-08)は変えていない。本テストは
//   「schema.ts が定数を参照している」ことを見る(定数をずらすと、表と本テストのどちらかが赤になる)。

const BASE = {
  characterId: 1,
  isDraft: false,
  knockdownAdvantage: 30,
  steps: [{ stepOrder: 1, moveId: null }],
};
const DRAFT = { characterId: 1, isDraft: true, steps: [{ stepOrder: 1, moveId: null }] };

const damageIssues = (input: unknown) => {
  const r = parseComboForm(input);
  return r.success ? [] : r.error.issues.filter((i) => i.path.join(".") === "damage").map((i) => i.message);
};

describe("コンボのダメージの値域(M43-16・VAL-C19 と同じ定数)", () => {
  it("値は 0〜99999", () => {
    expect(MIN_COMBO_DAMAGE).toBe(0);
    expect(MAX_COMBO_DAMAGE).toBe(99999);
  });

  for (const [name, base] of [
    ["本登録", BASE],
    ["仮登録", DRAFT],
  ] as const) {
    it(`${name}: 定数の両端は通り、1 つ外は落ちる`, () => {
      expect(damageIssues({ ...base, damage: MIN_COMBO_DAMAGE })).toEqual([]);
      expect(damageIssues({ ...base, damage: MAX_COMBO_DAMAGE })).toEqual([]);
      expect(damageIssues({ ...base, damage: MIN_COMBO_DAMAGE - 1 })).toEqual([`${MIN_COMBO_DAMAGE}以上の値を入力してください`]);
      expect(damageIssues({ ...base, damage: MAX_COMBO_DAMAGE + 1 })).toEqual([`${MAX_COMBO_DAMAGE}以下の値を入力してください`]);
    });
  }
});
