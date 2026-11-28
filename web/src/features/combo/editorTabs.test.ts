import { describe, it, expect } from "vitest";

import { jaLabel } from "@/test/ja-label";
import en from "@/locales/en.json";

import {
  adjacentTabs,
  COMBO_EDITOR_TABS,
  COMBO_EDITOR_TAB_LABEL_KEYS,
  comboEditTabHref,
  countErrorsByTab,
  parseComboEditorTab,
  tabOfIssueField,
} from "./editorTabs";
import type { ValidationIssue } from "./types";

function issue(over: Partial<ValidationIssue>): ValidationIssue {
  return {
    code: "X",
    severity: "error",
    message: "m",
    ...over,
  } as ValidationIssue;
}

const ZERO = { basic: 0, customStates: 0, recipe: 0, oki: 0, links: 0 };

// M44-03(CHANGE-240): 5 タブの並びと名前。
describe("COMBO_EDITOR_TABS", () => {
  it("基本情報 → キャラ固有状態 → レシピ → 起き攻め → リンク・メディア の順", () => {
    expect(COMBO_EDITOR_TABS.map((t) => jaLabel(COMBO_EDITOR_TAB_LABEL_KEYS[t]))).toEqual([
      "基本情報",
      "キャラ固有状態",
      "レシピ",
      "起き攻め",
      "リンク・メディア",
    ]);
  });

  // ★M51-02a: en は英語(タブの名前は locale の comboEditor.tab.*)。
  it("en: Basic info → Character states → Recipe → Okizeme → Links & media", () => {
    const tab = (en as { comboEditor: { tab: Record<string, string> } }).comboEditor.tab;
    expect(
      COMBO_EDITOR_TABS.map((t) => tab[COMBO_EDITOR_TAB_LABEL_KEYS[t].split(".")[2]]),
    ).toEqual(["Basic info", "Character states", "Recipe", "Okizeme", "Links & media"]);
  });
});

// M24-04(SM-148): エラーが「今見ていないタブ」に在ることが分かるための振り分け。
describe("tabOfIssueField", () => {
  it("レシピで直すものはレシピ側", () => {
    expect(tabOfIssueField("steps")).toBe("recipe");
  });

  it("★始動技はレシピ側である(基本情報では読み取り専用で、直すにはレシピを触る)", () => {
    expect(tabOfIssueField("starterMoveId")).toBe("recipe");
  });

  // ★M44-03: マイコンボ・タグ・メモは基本情報タブへ移した(旧「その他情報」)。
  it.each([
    "damage",
    "knockdownAdvantage",
    "driveAvailableAtStart",
    "saAvailableAtStart",
    "position",
    "startPositionMass",
    "opponentStance",
    "hitType",
    "starterMeaty",
    "opponentSize",
    "carryDistanceMass",
    "driveDamage",
    "saGaugeConsumed",
    "driveGaugeConsumed",
    "memo",
    "tagIds",
    "characterId",
  ])(
    "%s は基本情報側",
    (field) => {
      expect(tabOfIssueField(field)).toBe("basic");
    },
  );

  // ★★ステップ配下は添字付きで来る。完全一致だけで判定すると「基本情報」へ
  //   誤って計上され、利用者を直す欄の無いタブへ誘導する。
  it.each([
    // バックエンド(internal/service/validation/combo.go の VAL-C08 / VAL-C12)
    "steps[0].moveId",
    "steps[1].moveId",
    "steps[12].moveId",
    // フロント zod(i.path.map(String).join("."))
    "steps.0.moveId",
    "steps.0.modifiers.type",
  ])("添字付きのステップ配下(%s)もレシピ側である", (field) => {
    expect(tabOfIssueField(field)).toBe("recipe");
  });

  it("★steps で始まるだけの別フィールドは巻き込まない", () => {
    expect(tabOfIssueField("stepsCount")).toBe("basic");
  });

  // ★★M27-02a(editor-tab-badge-misroutes-setups-errors): 同梱セットプレイの
  //   エラーは「基本情報」タブのバッジに計上されていたが、直す欄は「レシピ」タブの
  //   セットプレイ登録の節に在る(D-593)。★開発者の実機確認で裏取り済み。
  it.each([
    // バックエンド(internal/service/combo/service.go が同梱 setups の issue を組み直す)
    "setups[0].steps",
    "setups[1].steps",
    "setups[12].name",
    // field が空の issue(VAL-S04 等)は添字だけが付く
    "setups[0]",
    // FE zod が将来 setups を検証したときの書式
    "setups.0.steps",
  ])("同梱セットプレイ(%s)はレシピ側である", (field) => {
    expect(tabOfIssueField(field)).toBe("recipe");
  });

  it("★setups で始まるだけの別フィールドは巻き込まない", () => {
    expect(tabOfIssueField("setupsCount")).toBe("basic");
  });

  // ★M44-03: 起き攻めタブ。BE は okiOptions(warning)、FE zod は添字付きと okiVerified。
  it.each([
    "okiOptions",
    "okiOptions.0.attackType",
    "okiOptions[1]",
    "okiVerified",
  ])("%s は起き攻め側", (field) => {
    expect(tabOfIssueField(field)).toBe("oki");
  });

  // ★M44-03: リンク・メディアタブ(FE zod の max(2000))。
  it.each(["link", "videoPath", "imagePath"])("%s はリンク・メディア側", (field) => {
    expect(tabOfIssueField(field)).toBe("links");
  });

  it.each(["customStates", "customStates.denjin_charge", "customStates[0]"])(
    "%s はキャラ固有状態側",
    (field) => {
      expect(tabOfIssueField(field)).toBe("customStates");
    },
  );

  it("★oki / link で始まるだけの別フィールドは巻き込まない", () => {
    expect(tabOfIssueField("okiOptionsCount")).toBe("basic");
    expect(tabOfIssueField("linkCount")).toBe("basic");
  });

  it.each([undefined, null, ""])(
    "field が無いもの(%s)はどのタブとも言えない",
    (field) => {
      expect(tabOfIssueField(field)).toBeNull();
    },
  );
});

describe("countErrorsByTab", () => {
  it("タブごとに数える", () => {
    const counts = countErrorsByTab([
      issue({ field: "steps" }),
      issue({ field: "damage" }),
      issue({ field: "memo" }),
    ]);
    expect(counts).toEqual({ basic: 2, customStates: 0, recipe: 1, oki: 0, links: 0 });
  });

  it("★警告は数えない(保存を止めないため、原因の指し示しには混ぜない)", () => {
    const counts = countErrorsByTab([
      issue({ field: "steps", severity: "warning" }),
      issue({ field: "damage", severity: "info" }),
    ]);
    expect(counts).toEqual(ZERO);
  });

  it("どのタブとも言えないものは数に入らない(リスト本体には出る)", () => {
    expect(countErrorsByTab([issue({ field: undefined })])).toEqual(ZERO);
  });

  it("★添字付きの ERROR はレシピ側に数える(誤って基本情報へ載せない)", () => {
    const counts = countErrorsByTab([
      issue({ code: "VAL-C12", field: "steps[1].moveId" }),
      issue({ code: "CLIENT", field: "steps.0.moveId" }),
      issue({ field: "damage" }),
    ]);
    expect(counts).toEqual({ basic: 1, customStates: 0, recipe: 2, oki: 0, links: 0 });
  });

  it("★同梱セットプレイの ERROR はレシピ側に数える(直す欄が在るタブを指す)", () => {
    const counts = countErrorsByTab([
      issue({ code: "VAL-S02", field: "setups[0].steps" }),
      issue({ code: "VAL-S04", field: "setups[1]" }),
      issue({ field: "damage" }),
    ]);
    expect(counts).toEqual({ basic: 1, customStates: 0, recipe: 2, oki: 0, links: 0 });
  });

  // ★M44-03(§5): 各タブの項目にエラーを起こすと、そのタブの件数に数えられる。
  it("★5 タブそれぞれに数える", () => {
    const counts = countErrorsByTab([
      issue({ field: "damage" }),
      issue({ field: "memo" }),
      issue({ field: "customStates.denjin_charge" }),
      issue({ field: "steps.0.moveId" }),
      issue({ field: "okiOptions.0.attackType" }),
      issue({ field: "okiVerified" }),
      issue({ field: "videoPath" }),
    ]);
    expect(counts).toEqual({ basic: 2, customStates: 1, recipe: 1, oki: 2, links: 1 });
  });

  it("issues が無くても落ちない", () => {
    expect(countErrorsByTab(undefined)).toEqual(ZERO);
  });
});

// ★M48-02(CHANGE-247 g): 「1 前 ／ 2 次」の行き先。いま出ているタブの並びで決める。
describe("adjacentTabs", () => {
  it("5 タブの中ほどでは前後がある", () => {
    expect(adjacentTabs(COMBO_EDITOR_TABS, "recipe")).toEqual({
      prev: "customStates",
      next: "oki",
    });
  });
  it("端では片方が null", () => {
    expect(adjacentTabs(COMBO_EDITOR_TABS, "basic")).toEqual({ prev: null, next: "customStates" });
    expect(adjacentTabs(COMBO_EDITOR_TABS, "links")).toEqual({ prev: "oki", next: null });
  });
  it("出ていないタブ(キャラ固有状態)は飛ばす", () => {
    const four = COMBO_EDITOR_TABS.filter((t) => t !== "customStates");
    expect(adjacentTabs(four, "basic")).toEqual({ prev: null, next: "recipe" });
    expect(adjacentTabs(four, "recipe")).toEqual({ prev: "basic", next: "oki" });
  });
  it("並びに無いタブなら両方 null", () => {
    expect(adjacentTabs(["basic", "recipe"], "oki")).toEqual({ prev: null, next: null });
  });
});

// ★M58-01(§4.4): コンボ詳細の「直す」が使う口。
describe("parseComboEditorTab ・comboEditTabHref", () => {
  it("5 つのタブの値はそのまま読む", () => {
    for (const tab of COMBO_EDITOR_TABS) expect(parseComboEditorTab(tab)).toBe(tab);
  });
  it("知らない値 ・空 ・null は null(タブを指さずに開く＝今の振る舞い)", () => {
    expect(parseComboEditorTab("setups")).toBeNull();
    expect(parseComboEditorTab("")).toBeNull();
    expect(parseComboEditorTab(null)).toBeNull();
    expect(parseComboEditorTab(undefined)).toBeNull();
  });
  it("URL は /combos/:id/edit?tab=<タブ>", () => {
    expect(comboEditTabHref(7, "oki")).toBe("/combos/7/edit?tab=oki");
    expect(parseComboEditorTab(new URL(comboEditTabHref(7, "links"), "http://x").searchParams.get("tab"))).toBe("links");
  });
});
