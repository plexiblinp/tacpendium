import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MAX_COMBO_STEP_COUNT } from "@/constants/input-limits";
import { formatIssue } from "@/features/combo-io/formatIssue";
import { translateValidationIssue } from "@/lib/api-error-message";
import i18n from "@/lib/i18n";

import { useStepListEditing } from "./hooks/useStepListEditing";
import { parseComboForm } from "./schema";

// M57-02: 入力の上限(画面の側)と、仮の検証コード 5 つの番号への差し替え(訳文のキー)。

afterEach(async () => {
  await i18n.changeLanguage("ja");
});

const steps = (n: number) => Array.from({ length: n }, (_, i) => ({ stepOrder: i + 1, moveId: null }));
const BASE = { characterId: 1, isDraft: false, damage: 1000, knockdownAdvantage: 30 };

describe("コンボのスキーマ: ステップ数の上限(VAL-C23 の保存の前の防御)", () => {
  it("上限ちょうどは通る", () => {
    expect(parseComboForm({ ...BASE, steps: steps(MAX_COMBO_STEP_COUNT) }).success).toBe(true);
  });

  it("1 超えると steps に誤りが出る(本登録 ・仮登録とも)", () => {
    for (const isDraft of [false, true]) {
      const r = parseComboForm({ ...BASE, isDraft, steps: steps(MAX_COMBO_STEP_COUNT + 1) });
      expect(r.success).toBe(false);
      const issues = r.success ? [] : r.error.issues.map((i) => [i.path.join("."), i.message]);
      expect(issues).toEqual([["steps", `レシピは ${MAX_COMBO_STEP_COUNT} ステップ以下にしてください`]]);
    }
  });
});

describe("useStepListEditing の maxCount(201 手目の追加を無効にする＝M57-02 §9.4-3)", () => {
  interface Item {
    id: string;
  }
  const reorder = (items: Item[]) => items;
  function setup(n: number, maxCount: number) {
    let current: Item[] = Array.from({ length: n }, (_, i) => ({ id: `s${i}` }));
    const onChange = vi.fn((next: Item[]) => {
      current = next;
    });
    const hook = renderHook(({ s }) => useStepListEditing<Item>({ steps: s, onChange, reorder, maxCount }), {
      initialProps: { s: current },
    });
    return { hook, onChange, sync: () => hook.rerender({ s: current }), get steps() { return current; } };
  }

  it("上限の 1 つ手前までは足せ、上限に達したら足せない(atLimit が立つ)", () => {
    const t = setup(2, 3);
    expect(t.hook.result.current.atLimit).toBe(false);
    act(() => t.hook.result.current.add({ id: "x" }));
    t.sync();
    expect(t.steps).toHaveLength(3);
    expect(t.hook.result.current.atLimit).toBe(true);
    act(() => t.hook.result.current.add({ id: "y" }));
    t.sync();
    expect(t.steps).toHaveLength(3);
    expect(t.onChange).toHaveBeenCalledTimes(1);
  });

  it("★同じ効果の中で続けて来ても上限を超えない(物理入力の候補ループ)", () => {
    const t = setup(1, 2);
    act(() => {
      t.hook.result.current.add({ id: "a" });
      t.hook.result.current.add({ id: "b" });
      t.hook.result.current.add({ id: "c" });
    });
    t.sync();
    expect(t.steps.map((s) => s.id)).toEqual(["s0", "a"]);
  });

  it("★上限に達していても技変更(置き換え)はできる(手数が増えないため)", () => {
    const t = setup(3, 3);
    act(() => t.hook.result.current.toggleReplace(1));
    t.sync();
    act(() => t.hook.result.current.add({ id: "x" }));
    t.sync();
    expect(t.steps.map((s) => s.id)).toEqual(["s0", "x", "s2"]);
  });

  it("maxCount を渡さなければ上限なし(atLimit は常に false)", () => {
    let current: Item[] = [{ id: "a" }];
    const hook = renderHook(() =>
      useStepListEditing<Item>({ steps: current, onChange: (n) => (current = n), reorder }),
    );
    expect(hook.result.current.atLimit).toBe(false);
  });
});

describe("差し替えた検証コードと新しいコードの訳文(5 言語のキーは locales.test.ts が揃える)", () => {
  it.each([
    ["VAL-C20", "A move in the recipe or the starter does not exist"],
    ["VAL-C21", "The specified character, move, or combo does not exist"],
    ["VAL-S08", "A move in the setplay recipe does not exist"],
    ["VAL-S09", "The setplay's character is different from the parent combo's character"],
    ["VAL-C22", "The memo exceeds the maximum length"],
    ["VAL-C23", "The recipe has too many steps"],
    ["VAL-C24", "A link or file path exceeds the maximum length"],
    ["VAL-C25", "A step note exceeds the maximum length"],
    ["VAL-S10", "The setplay recipe has too many steps"],
  ])("%s は en で訳文、ja でサーバの文面", async (code, en) => {
    const issue = { code, message: "サーバの文面" };
    expect(translateValidationIssue(issue)).toBe("サーバの文面");
    await i18n.changeLanguage("en");
    expect(translateValidationIssue(issue)).toBe(en);
  });

  it("取込のプレビュー: VAL-I11(同じ local_id)と上限のコードが訳文になる", () => {
    const t = i18n.t.bind(i18n);
    expect(formatIssue("[VAL-I11] local_id: duplicate", 3, t)).toBe(
      "同じ local_id の行がほかにもあります(3行目)。セットプレイの親は、取り込まれた行のうち最後の行のコンボになります",
    );
    expect(formatIssue("[VAL-C22] memo: exceeds 2000 characters (current: 2001)", 4, t)).toBe(
      "メモが長すぎます(4行目)",
    );
    expect(formatIssue("[VAL-C24] video_path: exceeds 2000 characters (current: 2001)", 5, t)).toBe(
      "動画のパスが長すぎます(5行目)",
    );
    expect(formatIssue("[VAL-S11] description: exceeds 2000 characters (current: 2001)", 6, t)).toBe(
      "説明の文字数が上限を超えています(名前 ・説明 ・ステップの補足のいずれか。6行目)",
    );
  });
});
