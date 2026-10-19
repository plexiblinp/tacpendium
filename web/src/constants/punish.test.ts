import { describe, expect, it } from "vitest";

import {
  HIT_TYPE_VALUES,
  type HitType,
} from "./combo-list";
import {
  isAdoptablePunishHitType,
  materializeButtonLabel,
  materializeButtonTitle,
  materializeDamageDescription,
  materializeExistingDescription,
  materializeReplaceButtonLabel,
  materializeResultToastBehavior,
  MATERIALIZE_ATTENTION_TOAST_ID,
  MATERIALIZE_DAMAGE_JUST_PARRY_MANUAL,
  MATERIALIZE_DAMAGE_SKIP_LABELS,
  MATERIALIZE_JUST_PARRY_NOTICE,
  MATERIALIZE_RESULT_TOAST_BEHAVIOR,
  MATERIALIZE_RESULT_TOAST_ID,
  MATERIALIZE_DAMAGE_DRIVE_IMPACT_MANUAL,
  MATERIALIZE_DRIVE_IMPACT_NOTICE,
  PUNISH_COUNTER_HIT_TYPES,
  PUNISH_HIT_TYPES_BY_GUARD,
  PUNISH_GUARD_TYPE_BLOCK,
  PUNISH_GUARD_TYPE_JUST_PARRY,
  punishAdoptButton,
  punishAdoptedOtherLabel,
  punishHitTypeForGuard,
  punishHitTypesForGuard,
} from "./punish";

// ★★M27-01: hit_type が 4 → 8 値になった(M43-12 で 9 値)。確定反撃側の 2 つの集合が
//   値の追加に釣られて動いていないことを固定する。
describe("M27-01 hit_type の追加が確定反撃の写像を動かしていない", () => {
  it("★PUNISH_HIT_TYPES_BY_GUARD は名前で引いている(位置インデックスではない)", () => {
    // 着手前は HIT_TYPE_VALUES[2] / [3] と添字で引いていた。
    // ⇒ 正典配列の途中へ値を挿入すると、型検査もテストも緑のまま別の値を指す。
    // ★M43-12: 1 タブ 2 値(通常始動 ／ インパクト始動)になった。
    expect(PUNISH_HIT_TYPES_BY_GUARD[PUNISH_GUARD_TYPE_BLOCK]).toEqual({
      normal: "punish_counter",
      driveImpact: "drive_impact_punish_counter",
    });
    expect(PUNISH_HIT_TYPES_BY_GUARD[PUNISH_GUARD_TYPE_JUST_PARRY]).toEqual({
      normal: "just_parry_punish_counter",
      driveImpact: "drive_impact_just_parry_punish_counter",
    });
  });

  it("★★drive_impact_punish_counter は PC 版生成の対象外である", () => {
    // ★★本集合は「対象外リスト」であり、ここに無い値は **既定で生成の対象になる**。
    //   ⇒ 新しい値を足しただけでは「安全側」にならない。逆である。
    //   名前上すでにパニッシュカウンターであるものに「パニッシュカウンター版を作る」
    //   ボタンが出て実際に作れてしまうため、M27-01 で対象外へ入れた
    //   (開発者確定 2026-09-02＝「生成の対象外にするだけ入れる」)。
    expect(PUNISH_COUNTER_HIT_TYPES.has("drive_impact_punish_counter")).toBe(
      true,
    );
    // 既存 2 値は入っていること(挙動不変の確認)。
    expect(PUNISH_COUNTER_HIT_TYPES.has("punish_counter")).toBe(true);
    expect(PUNISH_COUNTER_HIT_TYPES.has("just_parry_punish_counter")).toBe(true);
    // ★M43-12: インパクト始動のジャストパリィ反撃も PC 版であり対象外(4 値)。
    expect(
      PUNISH_COUNTER_HIT_TYPES.has("drive_impact_just_parry_punish_counter"),
    ).toBe(true);
    expect(PUNISH_COUNTER_HIT_TYPES.size).toBe(4);
  });

  it("★壁やられ 2 種と stun は対象外にしない(PC ではないので生成できてよい)", () => {
    for (const v of [
      "drive_impact_wall_splat_hit",
      "drive_impact_wall_splat_block",
      "stun",
    ]) {
      expect(PUNISH_COUNTER_HIT_TYPES.has(v)).toBe(false);
    }
  });

  it("正典配列は 9 値で、M27-01 の 4 値 ・M43-12 の 1 値は末尾に在る", () => {
    // ★末尾であることに意味がある —— 途中挿入は添字参照を静かに壊す形だった。
    expect(HIT_TYPE_VALUES.length).toBe(9);
    expect(HIT_TYPE_VALUES.slice(4)).toEqual([
      "drive_impact_wall_splat_hit",
      "drive_impact_wall_splat_block",
      "drive_impact_punish_counter",
      "stun",
      "drive_impact_just_parry_punish_counter",
    ] satisfies HitType[]);
  });
});

describe("materializeExistingDescription", () => {
  it("既存の PC 版を新しく採用したときは、採用したことを伝える(M48-03 Q6)", () => {
    expect(materializeExistingDescription(true)).toContain("確定反撃に採用しました");
  });

  it("既に採用済みだったときは、今までどおり開けることだけを伝える", () => {
    const got = materializeExistingDescription(false);
    expect(got).toBe("登録済みのパニッシュカウンター版を開けます");
    expect(got).not.toContain("採用しました");
  });
});

describe("materializeDamageDescription", () => {
  it("始動技ダメージの20%を加えた前提と実測調整を説明する", () => {
    const got = materializeDamageDescription(true);
    expect(got).toContain("通常版の合計ダメージ");
    expect(got).toContain("始動技ダメージの20%");
    expect(got).toContain("生成後に実測値へ調整してください");
  });

  it("既知のスキップ理由と元の値を登録したことを説明する", () => {
    const got = materializeDamageDescription(
      false,
      "starter_move_not_pc_scaled",
    );
    expect(got).toContain("Super Arts／Critical Arts は補正対象外");
    expect(got).toContain("元の値で登録しました");
    expect(got).toContain("生成後に実測値へ調整してください");
  });

  it("counter 版からの変換は元の値を使うと説明する", () => {
    const got = materializeDamageDescription(false);
    expect(got).toContain("カウンター版からの変換");
    expect(got).toContain("元の値で登録しました");
  });

  it("未知のスキップ理由を silent にせず内部コードを表示する", () => {
    const got = materializeDamageDescription(false, "future_reason");
    expect(got).toContain("未対応の理由コード: future_reason");
    expect(got).toContain("元の値で登録しました");
  });

  it("長文の生成結果は自動で消さず、閉じるボタンを出す", () => {
    expect(MATERIALIZE_RESULT_TOAST_BEHAVIOR).toEqual({
      duration: Infinity,
      closeButton: true,
      className: "materialize-result-toast",
    });
  });

  it("通常加算と counter 変換は通常 ID、加算スキップは要注意 ID へ分ける", () => {
    expect(materializeResultToastBehavior()).toEqual({
      ...MATERIALIZE_RESULT_TOAST_BEHAVIOR,
      id: MATERIALIZE_RESULT_TOAST_ID,
    });
    expect(
      materializeResultToastBehavior("starter_move_not_pc_scaled"),
    ).toEqual({
      ...MATERIALIZE_RESULT_TOAST_BEHAVIOR,
      id: MATERIALIZE_ATTENTION_TOAST_ID,
    });
    expect(materializeResultToastBehavior("future_reason")).toEqual({
      ...MATERIALIZE_RESULT_TOAST_BEHAVIOR,
      id: MATERIALIZE_ATTENTION_TOAST_ID,
    });
  });
});

// ★M43-09: ジャストパリィの生成は計算しない(D-1143)。文言はジャストパリィだけ種別を付ける。
describe("M43-09 ジャストパリィの変換の文言", () => {
  it("ボタンの文言: ガードは従来どおり、ジャストパリィだけ種別が付く", () => {
    expect(materializeButtonLabel(PUNISH_GUARD_TYPE_BLOCK)).toBe("パニッシュカウンター版を作る");
    expect(materializeButtonLabel(PUNISH_GUARD_TYPE_JUST_PARRY)).toBe(
      "パニッシュカウンター版を作る（ジャストパリィ）",
    );
    expect(materializeReplaceButtonLabel(PUNISH_GUARD_TYPE_BLOCK)).toBe("PC 版に置き換える");
    expect(materializeReplaceButtonLabel(PUNISH_GUARD_TYPE_JUST_PARRY)).toBe(
      "PC 版に置き換える（ジャストパリィ）",
    );
  });

  it("title はジャストパリィだけに付く", () => {
    expect(materializeButtonTitle(PUNISH_GUARD_TYPE_BLOCK)).toBeUndefined();
    expect(materializeButtonTitle(PUNISH_GUARD_TYPE_JUST_PARRY)).toContain("自動で計算せず");
  });

  it("★M43-12: 始動技がインパクトなら、タブによらずインパクトの PC 版として作り計算しないことを添える", () => {
    for (const guard of [PUNISH_GUARD_TYPE_BLOCK, PUNISH_GUARD_TYPE_JUST_PARRY]) {
      const title = materializeButtonTitle(guard, true);
      expect(title).toContain("インパクト");
      expect(title).toContain("自動で計算せず");
    }
  });

  it("理由コードは BE の combosvc.MaterializeDamageJustParryManual と同じ値で、ラベルを持つ", () => {
    expect(MATERIALIZE_DAMAGE_JUST_PARRY_MANUAL).toBe("just_parry_manual");
    expect(MATERIALIZE_DAMAGE_SKIP_LABELS[MATERIALIZE_DAMAGE_JUST_PARRY_MANUAL]).toBeTruthy();
  });

  it("説明文は計算しないことを述べ、計算した値の注記(多段の概算・20%)を付けない", () => {
    const d = materializeDamageDescription(false, MATERIALIZE_DAMAGE_JUST_PARRY_MANUAL);
    expect(d).toBe(MATERIALIZE_JUST_PARRY_NOTICE);
    expect(d).not.toContain("20%");
    expect(d).not.toContain("多段");
  });

  it("★M43-12: インパクト始動の理由コードは BE と同じ値で、説明文は計算しないことを述べる", () => {
    expect(MATERIALIZE_DAMAGE_DRIVE_IMPACT_MANUAL).toBe("drive_impact_manual");
    expect(MATERIALIZE_DAMAGE_SKIP_LABELS[MATERIALIZE_DAMAGE_DRIVE_IMPACT_MANUAL]).toBeTruthy();
    const d = materializeDamageDescription(false, MATERIALIZE_DAMAGE_DRIVE_IMPACT_MANUAL);
    expect(d).toBe(MATERIALIZE_DRIVE_IMPACT_NOTICE);
    expect(d).not.toContain("20%");
    expect(d).not.toContain("多段");
  });
});

// ★M43-12: タブ × インパクト始動か の 4 通りと、タブの区分(2 値ずつ)。BE の model.punishTabs と同じ対応。
describe("M43-12 タブ ⇄ hit_type の対応", () => {
  it.each([
    [PUNISH_GUARD_TYPE_BLOCK, false, "punish_counter"],
    [PUNISH_GUARD_TYPE_BLOCK, true, "drive_impact_punish_counter"],
    [PUNISH_GUARD_TYPE_JUST_PARRY, false, "just_parry_punish_counter"],
    [PUNISH_GUARD_TYPE_JUST_PARRY, true, "drive_impact_just_parry_punish_counter"],
  ] as const)("%s / drive_impact=%s → %s", (guard, di, want) => {
    expect(punishHitTypeForGuard(guard, di)).toBe(want);
  });

  it("未知のタブは undefined ・空", () => {
    expect(punishHitTypeForGuard("unknown")).toBeUndefined();
    expect(punishHitTypesForGuard("unknown")).toEqual([]);
  });

  it("タブの区分は 2 値ずつ", () => {
    expect(punishHitTypesForGuard(PUNISH_GUARD_TYPE_BLOCK)).toEqual([
      "punish_counter",
      "drive_impact_punish_counter",
    ]);
    expect(punishHitTypesForGuard(PUNISH_GUARD_TYPE_JUST_PARRY)).toEqual([
      "just_parry_punish_counter",
      "drive_impact_just_parry_punish_counter",
    ]);
  });
});

// ★M43-10: 新しい採用はタブと一致するパニッシュカウンター版だけ(指示書 §4.1)。
describe("M43-10 採用のボタンの種類", () => {
  // ★M43-12 で 2 → 4 値(インパクト始動の 2 値を含む)。
  it("採用できる区分は両タブの PC 4 値だけ(通常版 ・壁やられ ・スタン ・未設定は不可)", () => {
    const adoptable = HIT_TYPE_VALUES.filter((h) => isAdoptablePunishHitType(h));
    expect([...adoptable].sort()).toEqual(
      [
        "just_parry_punish_counter",
        "punish_counter",
        "drive_impact_punish_counter",
        "drive_impact_just_parry_punish_counter",
      ].sort(),
    );
    expect(isAdoptablePunishHitType(null)).toBe(false);
    expect(isAdoptablePunishHitType(undefined)).toBe(false);
  });

  it.each([
    // [hitType, guard, adopted, want]
    ["punish_counter", PUNISH_GUARD_TYPE_BLOCK, false, "adopt"],
    ["punish_counter", PUNISH_GUARD_TYPE_BLOCK, true, "adopted"],
    ["just_parry_punish_counter", PUNISH_GUARD_TYPE_JUST_PARRY, false, "adopt"],
    ["just_parry_punish_counter", PUNISH_GUARD_TYPE_JUST_PARRY, true, "adopted"],
    // もう一方のタブの PC 版は、このタブでは採用させない(§4.1 の注)。
    ["just_parry_punish_counter", PUNISH_GUARD_TYPE_BLOCK, false, "none"],
    ["punish_counter", PUNISH_GUARD_TYPE_JUST_PARRY, false, "none"],
    ["normal", PUNISH_GUARD_TYPE_BLOCK, false, "none"],
    // ★M43-12: インパクト始動の値はそれぞれのタブで採用できる(もう一方のタブでは出さない)。
    ["drive_impact_punish_counter", PUNISH_GUARD_TYPE_BLOCK, false, "adopt"],
    ["drive_impact_punish_counter", PUNISH_GUARD_TYPE_JUST_PARRY, false, "none"],
    ["drive_impact_just_parry_punish_counter", PUNISH_GUARD_TYPE_JUST_PARRY, false, "adopt"],
    ["drive_impact_just_parry_punish_counter", PUNISH_GUARD_TYPE_JUST_PARRY, true, "adopted"],
    ["drive_impact_just_parry_punish_counter", PUNISH_GUARD_TYPE_BLOCK, false, "none"],
    [undefined, PUNISH_GUARD_TYPE_BLOCK, false, "none"],
    // 既存の採用(M43-10 より前の行)は外せるように残す。
    ["normal", PUNISH_GUARD_TYPE_BLOCK, true, "adopted_other"],
    ["just_parry_punish_counter", PUNISH_GUARD_TYPE_BLOCK, true, "adopted_other"],
  ] as const)("%s / %s / adopted=%s → %s", (hitType, guard, adopted, want) => {
    expect(punishAdoptButton(hitType, guard, adopted)).toBe(want);
  });

  it("既存の採用の文言: もう一方のタブの PC 版はタブ名、それ以外は通常版", () => {
    expect(punishAdoptedOtherLabel("normal")).toBe("確定反撃に採用済み（通常版）");
    expect(punishAdoptedOtherLabel(undefined)).toBe("確定反撃に採用済み（通常版）");
    expect(punishAdoptedOtherLabel("just_parry_punish_counter")).toBe(
      "確定反撃に採用済み（ジャストパリィ）",
    );
    expect(punishAdoptedOtherLabel("punish_counter")).toBe(
      "確定反撃に採用済み（ガード）",
    );
    // ★M43-12: インパクト始動の値も属するタブの名前を出す。
    expect(punishAdoptedOtherLabel("drive_impact_just_parry_punish_counter")).toBe(
      "確定反撃に採用済み（ジャストパリィ）",
    );
    expect(punishAdoptedOtherLabel("drive_impact_punish_counter")).toBe(
      "確定反撃に採用済み（ガード）",
    );
  });
});
