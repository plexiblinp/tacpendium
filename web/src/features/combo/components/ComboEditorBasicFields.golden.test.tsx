import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import type { Tag } from "@/types/tag";

import {
  ComboEditorBasicFields,
  type BasicFieldsSection,
  type BasicFieldsValue,
} from "./ComboEditorBasicFields";
import type { CustomStateDef } from "../customStates";

// 出力全体を凍結する golden(段 0)。シナリオ(操作の列)ごとに、各手番の後の
//   (a) 描画の結果(document.body の要素の木。タグ ・testid ・状態の属性 ・入力の値 ・disabled ・
//       focus ・自身の文言。className は持たない。確認ダイアログとタグの候補は Portal で body へ出る)
//   (b) 外へ出したもの(onChange に渡した次の値 ・onSequenceEnd ・onCreateTag ・タグの API の引数 ・
//       キー入力の既定動作を止めたか)を 1 本の列に呼ぶ順で
// を JSON の期待値と丸ごと比べる。言語は本物の i18n(ja を既定に、一部を en でも)。
//
// 本部品は制御部品なので、包みが value を持ち、onChange を受けたら state へ反映する(親と同じ形)。
//
// 期待値の更新: TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run <本ファイル>
//   (意図して振る舞いを変えたときだけ。差分を読み、変えたい所だけが変わったことを確かめる)
// vitest は web/ を root に走る(referenced-keys.test.ts と同じ解決)。
const GOLDEN_PATH = join(
  process.cwd(),
  "src/features/combo/components/testdata/combo-editor-basic-fields.golden.json",
);
const UPDATE = process.env.TACPENDIUM_UPDATE_GOLDEN === "1";

// ---- 外へ出したものの記録(呼ぶ順を 1 本の列で持つ) ----
type Effect = Record<string, unknown>;
let effects: Effect[] = [];

// キーの並びは外から観測できない(親は値をフィールド名で読む)。⇒ キーを並べた形で記録する。
// 配列の並びはそのまま(起き攻め ・タグの並びは保存される値の一部である)。
function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, x]) => [k, sortKeys(x)]),
    );
  }
  return v;
}

// ---- タグの API(マイコンボの状態タグ ・タグ選択の候補の源) ----
const STATUS_TAGS: Tag[] = [
  { id: 101, userId: 1, name: "使用中", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
  { id: 102, userId: 1, name: "練習中", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
  { id: 103, userId: 1, name: "頻度低下", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
];
const PLAIN_TAGS: Tag[] = [
  { id: 1, userId: 1, name: "対空", color: "#ff0000" }, // i18n-allow: 利用者のタグ名(fixture)
  { id: 2, userId: 1, name: "画面端" }, // i18n-allow: 利用者のタグ名(fixture)
];
let tagsPending = false;
// マイコンボの状態タグの一部が DB に無い場合を作る(その状態を選んでもタグを付けられない)。
let statusTags: Tag[] = STATUS_TAGS;

vi.mock("@/features/tag/api/tagApi", () => ({
  tagApi: {
    list: (params?: unknown) => {
      effects.push({ ev: "tagApi.list", params: sortKeys(params ?? null) });
      if (tagsPending) return new Promise<Tag[]>(() => {});
      const p = (params ?? {}) as { category?: string };
      if (p.category === "mycombo_status") return Promise.resolve(statusTags);
      return Promise.resolve([...statusTags, ...PLAIN_TAGS]);
    },
  },
}));

// ---- キャラ固有状態の定義(fixture。code が重ならないこと) ----
const flagDef: CustomStateDef = {
  code: "denjin_charge",
  name_ja: "電刃錬気", // i18n-allow: データの名前(fixture)
  name_en: "Denjin Charge",
  type: "flag",
  value_definition: { kind: "boolean" },
};
const pairDef: CustomStateDef = {
  code: "sun_crest",
  name_ja: "サンシンボル", // i18n-allow: データの名前(fixture)
  name_en: "Sun Crest",
  type: "level",
  value_definition: { kind: "integer", min: 0, max: 4 },
  show_delta: true,
};
const pairMin1Def: CustomStateDef = {
  code: "stock_min1",
  name_ja: "ストック", // i18n-allow: データの名前(fixture)
  type: "stock",
  value_definition: { kind: "integer", min: 1, max: 3 },
};
const pairOptionsDef: CustomStateDef = {
  code: "trap_variant",
  name_ja: "設置", // i18n-allow: データの名前(fixture)
  name_en: "Trap",
  type: "level",
  value_definition: {
    kind: "integer",
    min: 0,
    max: 2,
    options: [
      { value: 0, label_ja: "なし", label_en: "None" }, // i18n-allow: データのラベル(fixture)
      { value: 1, label_ja: "弱", label_en: "Light" }, // i18n-allow: データのラベル(fixture)
      { value: 2, label_ja: "強", label_en: "Heavy" }, // i18n-allow: データのラベル(fixture)
    ],
  },
};
const singleNumericDef: CustomStateDef = {
  code: "single_level",
  name_ja: "レベル", // i18n-allow: データの名前(fixture)
  type: "level",
  value_definition: { kind: "integer", min: 0, max: 3, single_value: true },
};
const singleOptionsDef: CustomStateDef = {
  code: "single_trap",
  name_ja: "設置2", // i18n-allow: データの名前(fixture)
  name_en: "Trap 2",
  type: "level",
  value_definition: {
    kind: "integer",
    min: 0,
    max: 1,
    single_value: true,
    options: [
      { value: 0, label_ja: "なし", label_en: "None" }, // i18n-allow: データのラベル(fixture)
      { value: 1, label_ja: "あり", label_en: "On" }, // i18n-allow: データのラベル(fixture)
    ],
  },
};
const compositeDef: CustomStateDef = {
  code: "drunk_level",
  name_ja: "酔いレベル", // i18n-allow: データの名前(fixture)
  type: "composite",
  value_definition: { kind: "object" },
};
// min を持たない int(既定の 0 で扱う)と、ラベルを持たない選択肢(値の数字を出す)。
const pairNoMinDef: CustomStateDef = {
  code: "no_min_pair",
  name_ja: "最小なし", // i18n-allow: データの名前(fixture)
  type: "stock",
  value_definition: { kind: "integer", max: 5 },
};
const singleNoMinDef: CustomStateDef = {
  code: "no_min_single",
  name_ja: "最小なし単", // i18n-allow: データの名前(fixture)
  type: "level",
  value_definition: { kind: "integer", max: 2, single_value: true },
};
const unlabeledOptionsDef: CustomStateDef = {
  code: "unlabeled_opts",
  name_ja: "無名の選択肢", // i18n-allow: データの名前(fixture)
  type: "level",
  value_definition: {
    kind: "integer",
    min: 0,
    max: 2,
    options: [
      { value: 0, label_ja: "なし" }, // i18n-allow: データのラベル(fixture)
      { value: 1 },
      { value: 2 },
    ],
  },
};
// min > max の定義(データとしては誤り)。クランプの順(min を先に当て、max を後に当てる)を
// 観測できる入力は、この形しか無い(min ≤ max なら順を入れ替えても結果が同じ)。
const invertedRangeDef: CustomStateDef = {
  code: "inverted_range",
  name_ja: "逆転", // i18n-allow: データの名前(fixture)
  type: "stock",
  value_definition: { kind: "integer", min: 3, max: 1 },
};
const invertedRangeSingleDef: CustomStateDef = {
  code: "inverted_single",
  name_ja: "逆転単", // i18n-allow: データの名前(fixture)
  type: "level",
  value_definition: { kind: "integer", min: 3, max: 1, single_value: true },
};
const ALL_DEFS: CustomStateDef[] = [
  flagDef,
  pairDef,
  pairMin1Def,
  pairOptionsDef,
  singleNumericDef,
  singleOptionsDef,
  compositeDef,
];

function baseValue(): BasicFieldsValue {
  return {
    characterId: 1,
    isDraft: false,
    damage: "",
    position: "",
    startPositionMass: "",
    carryDistanceMass: "",
    starterMeaty: false,
    opponentStance: "any",
    hitType: "normal",
    opponentSize: "",
    driveAvailableAtStart: "",
    saAvailableAtStart: "",
    driveDamage: "",
    saGaugeConsumed: "",
    driveGaugeConsumed: "",
    knockdownAdvantage: "",
    memo: "",
    link: "",
    videoPath: "",
    imagePath: "",
    tagIds: [],
    customStates: {},
    okiOptions: [],
    okiVerified: false,
  };
}

// ---- 描画の結果の直列化 ----
const ATTRS = [
  "data-testid",
  "type",
  "role",
  "aria-label",
  "aria-checked",
  "aria-pressed",
  "aria-expanded",
  "aria-selected",
  "aria-multiselectable",
  "data-state",
  "data-seq-section",
  "data-seq-stop",
  "data-seq-open-on-arrival",
  "data-option-index",
  "tabindex",
  "title",
  "placeholder",
  "min",
  "max",
  "step",
  "maxlength",
  "rows",
  "for",
  "lang",
];
function ownText(el: Element): string {
  let s = "";
  for (const n of Array.from(el.childNodes)) {
    if (n.nodeType === Node.TEXT_NODE) s += n.textContent ?? "";
  }
  return s.replace(/\s+/g, " ").trim();
}
// Radix が振る id(aria-controls 等)は描画の回数で変わるため持たない(上の ATTRS に入れていない)。
function serialize(root: Element): string[] {
  const out: string[] = [];
  const walk = (el: Element, depth: number) => {
    const parts = [el.tagName.toLowerCase()];
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v != null) parts.push(`${a}=${JSON.stringify(v)}`);
    }
    if (el instanceof HTMLInputElement) {
      if (el.type === "checkbox" || el.type === "radio") parts.push(`checked=${el.checked}`);
      else parts.push(`value=${JSON.stringify(el.value)}`);
    }
    if (el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
      parts.push(`value=${JSON.stringify(el.value)}`);
    }
    if (el instanceof HTMLOptionElement) parts.push(`selected=${el.selected}`);
    if (
      (el instanceof HTMLButtonElement ||
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement ||
        el instanceof HTMLFieldSetElement) &&
      el.disabled
    ) {
      parts.push("disabled");
    }
    if (el === document.activeElement) parts.push("focused");
    const text = ownText(el);
    out.push(`${"  ".repeat(depth)}<${parts.join(" ")}>${text ? " " + text : ""}`);
    if (el.tagName === "svg") return; // アイコンの中身(path)は持たない
    for (const c of Array.from(el.children)) walk(c, depth + 1);
  };
  walk(root, 0);
  return out;
}

// ---- シナリオ ----
type Ctx = { user: ReturnType<typeof userEvent.setup> };
type Step = { label: string; run: (c: Ctx) => unknown };
type Scenario = {
  name: string;
  lang?: "ja" | "en";
  value?: Partial<BasicFieldsValue>;
  defs?: CustomStateDef[];
  sections?: readonly BasicFieldsSection[];
  showDraftToggle?: boolean;
  hitTypeLockedReason?: string;
  // タグの API を返さないままにする(読み込み中)
  tagsPending?: boolean;
  // マイコンボの状態タグ(既定は 3 つとも在る)
  statusTags?: Tag[];
  // onCreateTag を渡さない
  noCreateTag?: boolean;
  steps: Step[];
};

const byTestId = (id: string) => screen.getByTestId(id);
const click = (id: string): Step => ({ label: `${id} を押す`, run: () => fireEvent.click(byTestId(id)) });
const type = (id: string, value: string): Step => ({
  label: `${id} に ${JSON.stringify(value)}`,
  run: () => fireEvent.change(byTestId(id), { target: { value } }),
});
const keyOn = (id: string, key: string): Step => ({
  label: `${id} で ${key} を押す`,
  run: () => {
    const notPrevented = fireEvent.keyDown(byTestId(id), { key });
    effects.push({ ev: "keyDown", id, key, prevented: !notPrevented });
  },
});
const focusOn = (id: string): Step => ({
  label: `${id} へフォーカス`,
  run: () => byTestId(id).focus(),
});
const blurOn = (id: string): Step => ({ label: `${id} から離れる`, run: () => fireEvent.blur(byTestId(id)) });
const keyActive = (key: string): Step => ({
  label: `フォーカスの所で ${key}`,
  run: () => {
    const el = (document.activeElement ?? document.body) as HTMLElement;
    const notPrevented = fireEvent.keyDown(el, { key });
    effects.push({ ev: "keyDown", on: el.getAttribute("data-testid"), key, prevented: !notPrevented });
  },
});
// 群の中の roving tabindex の受け手(順送りがフォーカスを載せる先)。
const focusGroup = (testIdPrefix: string): Step => ({
  label: `${testIdPrefix} の群へフォーカス`,
  run: () => byTestId(testIdPrefix).querySelector<HTMLElement>('[tabindex="0"]')!.focus(),
});
// 節の開閉のボタン(CollapsibleFieldset の見出しの aria-expanded を持つボタン)。
const toggleSection = (sectionTestId: string): Step => ({
  label: `節 ${sectionTestId} の開閉を押す`,
  run: () => fireEvent.click(byTestId(sectionTestId).querySelector("button[aria-expanded]")!),
});
const tagTrigger = () => screen.getByRole("button", { name: new RegExp(i18n.t("tag.selector.placeholder")) });

const SCENARIOS: Scenario[] = [
  // ---- 節の絞り込み ----
  { name: "all-sections-no-defs", steps: [] },
  { name: "all-sections-with-defs", defs: ALL_DEFS, steps: [] },
  { name: "sections-basic-memo", sections: ["basic", "memo"], steps: [] },
  { name: "sections-custom-states", sections: ["customStates"], defs: ALL_DEFS, steps: [] },
  { name: "sections-custom-states-no-defs", sections: ["customStates"], defs: [compositeDef], steps: [] },
  { name: "sections-oki", sections: ["oki"], steps: [] },
  { name: "sections-links", sections: ["links"], steps: [] },
  { name: "sections-empty", sections: [], steps: [] },
  {
    name: "draft-and-toggle",
    sections: ["basic"],
    showDraftToggle: true,
    value: { isDraft: true },
    steps: [
      { label: "仮登録トグルを押す", run: () => fireEvent.click(screen.getByRole("switch")) },
    ],
  },
  {
    name: "collapse-sections",
    defs: [flagDef],
    steps: [
      toggleSection("combo-editor-basic-section"),
      toggleSection("combo-editor-custom-states-section"),
      toggleSection("combo-editor-oki-section"),
      toggleSection("combo-editor-memo-section"),
      toggleSection("combo-editor-links-section"),
      toggleSection("combo-editor-basic-section"),
    ],
  },
  // ---- 入力の検証とクランプ(数値の欄) ----
  {
    name: "numeric-fields",
    sections: ["basic"],
    steps: [
      type("combo-editor-damage", "2500"),
      type("combo-editor-knockdown-advantage", "-3"),
      type("combo-editor-drive-available", "7"),
      type("combo-editor-drive-available", "1.3"),
      type("combo-editor-drive-available", "-1"),
      type("combo-editor-drive-available", ""),
      type("combo-editor-sa-available", "4"),
      type("combo-editor-sa-available", "2"),
      type("combo-editor-drive-damage", "-1.5"),
      type("combo-editor-sa-consumed", "7"),
      type("combo-editor-sa-consumed", "3"),
      type("combo-editor-drive-consumed", "25"),
      type("combo-editor-drive-consumed", "2.5"),
      type("combo-editor-damage", ""),
    ],
  },
  {
    name: "numeric-key-blocking",
    sections: ["basic"],
    steps: [
      keyOn("combo-editor-damage", "e"),
      keyOn("combo-editor-damage", "-"),
      keyOn("combo-editor-damage", "."),
      keyOn("combo-editor-damage", "5"),
      keyOn("combo-editor-knockdown-advantage", "-"),
      keyOn("combo-editor-knockdown-advantage", "."),
      keyOn("combo-editor-knockdown-advantage", "+"),
      keyOn("combo-editor-drive-available", "."),
      keyOn("combo-editor-drive-available", "-"),
      keyOn("combo-editor-sa-available", "."),
      keyOn("combo-editor-drive-damage", "-"),
      keyOn("combo-editor-drive-damage", "."),
      keyOn("combo-editor-drive-damage", "E"),
      keyOn("combo-editor-drive-consumed", "."),
      keyOn("combo-editor-sa-consumed", "."),
    ],
  },
  {
    name: "requirement-badges-with-values",
    sections: ["basic"],
    value: {
      damage: "1200",
      knockdownAdvantage: "30",
      driveAvailableAtStart: "6",
      saAvailableAtStart: "3",
      driveDamage: "2",
      saGaugeConsumed: "1",
      driveGaugeConsumed: "3",
    },
    steps: [],
  },
  // ---- 始動位置 ・運び量 ----
  {
    name: "position-band",
    sections: ["basic"],
    steps: [
      click("combo-editor-position-mid_screen"),
      click("combo-editor-position-corner_opponent"),
      click("combo-editor-position-unspecified"),
      click("combo-editor-position-corner_self"),
    ],
  },
  {
    name: "position-band-keeps-mass",
    sections: ["basic"],
    value: { position: "mid_screen", startPositionMass: "85" },
    steps: [
      click("combo-editor-position-mid_screen"),
      click("combo-editor-position-mid_opponent"),
      click("combo-editor-position-mid_opponent"),
    ],
  },
  {
    name: "position-mass-mode",
    sections: ["basic"],
    steps: [
      click("combo-editor-position-mode-mass"),
      type("combo-editor-start-position-mass", "40"),
      type("combo-editor-start-position-mass", "140"),
      type("combo-editor-start-position-mass", "999"),
      type("combo-editor-start-position-mass", ""),
      blurOn("combo-editor-start-position-mass"),
      click("combo-editor-position-mode-band"),
      click("combo-editor-position-unspecified"),
      click("combo-editor-position-mode-mass"),
      blurOn("combo-editor-start-position-mass"),
      type("combo-editor-start-position-mass", "100"),
      blurOn("combo-editor-start-position-mass"),
    ],
  },
  {
    name: "position-percent-mode",
    sections: ["basic"],
    value: { position: "mid_self", startPositionMass: "60" },
    steps: [
      click("combo-editor-position-mode-percent"),
      type("combo-editor-start-position-mass-percent", "50"),
      type("combo-editor-start-position-mass-percent", "120"),
      type("combo-editor-start-position-mass-percent", ""),
      blurOn("combo-editor-start-position-mass-percent"),
      click("combo-editor-position-mode-band"),
    ],
  },
  {
    name: "position-legacy-mismatch",
    sections: ["basic"],
    value: { position: "corner_self", startPositionMass: "150" },
    steps: [click("combo-editor-position-mode-mass")],
  },
  {
    name: "carry-distance",
    sections: ["basic"],
    steps: [
      type("combo-editor-carry-distance-mass", "30"),
      blurOn("combo-editor-carry-distance-mass"),
      click("combo-editor-carry-mode-percent"),
      type("combo-editor-carry-distance-mass-percent", "25"),
      type("combo-editor-carry-distance-mass-percent", ""),
      blurOn("combo-editor-carry-distance-mass-percent"),
      click("combo-editor-carry-mode-mass"),
    ],
  },
  // ---- 状況 ----
  {
    name: "situation-fields",
    sections: ["basic"],
    steps: [
      click("combo-editor-opponent-stance-crouching"),
      click("combo-editor-opponent-stance-any"),
      click("combo-editor-hit-type-punish_counter"),
      click("combo-editor-hit-type-drive_impact_just_parry_punish_counter"),
      click("combo-editor-starter-meaty-yes"),
      click("combo-editor-starter-meaty-no"),
      click("combo-editor-opponent-size-large1"),
      click("combo-editor-opponent-size-unspecified"),
    ],
  },
  {
    name: "situation-legacy-empty",
    sections: ["basic"],
    value: { opponentStance: "", hitType: "", starterMeaty: true },
    steps: [
      click("combo-editor-hit-type-counter"),
      click("combo-editor-opponent-stance-standing"),
    ],
  },
  {
    name: "hit-type-locked",
    sections: ["basic"],
    hitTypeLockedReason: "LOCK-REASON",
    value: { hitType: "punish_counter" },
    steps: [click("combo-editor-hit-type-normal")],
  },
  // ---- キャラ固有状態 ----
  {
    name: "custom-flag",
    sections: ["customStates"],
    defs: [flagDef],
    steps: [
      click("combo-editor-custom-state-denjin_charge-yes"),
      click("combo-editor-custom-state-denjin_charge-yes"),
      click("combo-editor-custom-state-denjin_charge-no"),
    ],
  },
  {
    name: "custom-int-pair",
    sections: ["customStates"],
    defs: [pairDef],
    steps: [
      type("combo-editor-custom-state-sun_crest-start", "2"),
      type("combo-editor-custom-state-sun_crest-end", "9"),
      type("combo-editor-custom-state-sun_crest-end", "1"),
      type("combo-editor-custom-state-sun_crest-start", "-3"),
      type("combo-editor-custom-state-sun_crest-start", "2.7"),
      type("combo-editor-custom-state-sun_crest-start", ""),
      type("combo-editor-custom-state-sun_crest-end", "0"),
      type("combo-editor-custom-state-sun_crest-end", "3"),
      type("combo-editor-custom-state-sun_crest-end", ""),
    ],
  },
  {
    name: "custom-int-pair-min1-and-legacy",
    sections: ["customStates"],
    defs: [pairMin1Def, pairDef],
    value: { customStates: { stock_min1: 2, sun_crest: { start_min: 1 } } },
    steps: [
      type("combo-editor-custom-state-stock_min1-start", "3"),
      type("combo-editor-custom-state-stock_min1-end", "0"),
      type("combo-editor-custom-state-stock_min1-start", ""),
      type("combo-editor-custom-state-stock_min1-end", "1"),
      type("combo-editor-custom-state-sun_crest-end", "4"),
    ],
  },
  {
    name: "custom-int-pair-options",
    sections: ["customStates"],
    defs: [pairOptionsDef],
    steps: [
      click("combo-editor-custom-state-trap_variant-start-1"),
      click("combo-editor-custom-state-trap_variant-end-2"),
      click("combo-editor-custom-state-trap_variant-start-0"),
      click("combo-editor-custom-state-trap_variant-end-0"),
    ],
  },
  {
    name: "custom-single",
    sections: ["customStates"],
    defs: [singleNumericDef, singleOptionsDef],
    steps: [
      type("combo-editor-custom-state-single_level-value", "2"),
      type("combo-editor-custom-state-single_level-value", "9"),
      type("combo-editor-custom-state-single_level-value", "-1"),
      type("combo-editor-custom-state-single_level-value", "1"),
      type("combo-editor-custom-state-single_level-value", ""),
      click("combo-editor-custom-state-single_trap-value-1"),
      click("combo-editor-custom-state-single_trap-value-0"),
    ],
  },
  {
    name: "custom-no-min-and-unlabeled-options",
    sections: ["customStates"],
    defs: [pairNoMinDef, singleNoMinDef, unlabeledOptionsDef],
    steps: [
      type("combo-editor-custom-state-no_min_pair-start", "-2"),
      type("combo-editor-custom-state-no_min_pair-end", "9"),
      type("combo-editor-custom-state-no_min_pair-start", "0"),
      type("combo-editor-custom-state-no_min_pair-end", "0"),
      type("combo-editor-custom-state-no_min_single-value", "5"),
      type("combo-editor-custom-state-no_min_single-value", "0"),
      click("combo-editor-custom-state-unlabeled_opts-start-2"),
      click("combo-editor-custom-state-unlabeled_opts-end-1"),
    ],
  },
  {
    name: "custom-inverted-range",
    sections: ["customStates"],
    defs: [invertedRangeDef, invertedRangeSingleDef],
    steps: [
      type("combo-editor-custom-state-inverted_range-start", "2"),
      type("combo-editor-custom-state-inverted_range-end", "0"),
      type("combo-editor-custom-state-inverted_single-value", "2"),
    ],
  },
  {
    name: "custom-keys-blocking",
    sections: ["customStates"],
    defs: [pairDef, singleNumericDef],
    steps: [
      keyOn("combo-editor-custom-state-sun_crest-start", "."),
      keyOn("combo-editor-custom-state-sun_crest-end", "-"),
      keyOn("combo-editor-custom-state-single_level-value", "e"),
    ],
  },
  // ---- 起き攻め ----
  {
    name: "oki-toggles",
    sections: ["oki"],
    steps: [
      click("combo-editor-oki-throw_meaty-neutral_tech-nogauge"),
      click("combo-editor-oki-throw_meaty-neutral_tech-nogauge"),
      click("combo-editor-oki-throw_meaty-neutral_tech-dr"),
      click("combo-editor-oki-shimmy-back_tech-dr"),
      click("combo-editor-oki-shimmy-back_tech-nogauge"),
      click("combo-editor-oki-strike_meaty-back_tech-nogauge"),
      click("combo-editor-oki-strike_meaty-back_tech-dr"),
    ],
  },
  {
    name: "oki-verified-confirm",
    sections: ["oki"],
    steps: [
      click("combo-editor-oki-verified"),
      click("combo-editor-oki-verified"),
      click("combo-editor-oki-strike_meaty-neutral_tech-dr"),
      click("combo-editor-oki-verified"),
      { label: "確認を取り消す", run: () => fireEvent.click(screen.getByText(i18n.t("common.cancel"))) },
      click("combo-editor-oki-verified"),
      click("combo-editor-oki-verified-confirm-ok"),
    ],
  },
  {
    name: "oki-existing-values",
    sections: ["oki"],
    value: {
      okiVerified: true,
      okiOptions: [
        { attackType: "shimmy", techType: "neutral_tech", usesDr: true },
        { attackType: "throw_meaty", techType: "back_tech", usesDr: false },
      ],
    },
    steps: [
      click("combo-editor-oki-throw_meaty-back_tech-nogauge"),
      click("combo-editor-oki-shimmy-neutral_tech-nogauge"),
    ],
  },
  // ---- メモ ・マイコンボ ・タグ ・リンク ----
  {
    name: "memo-mycombo-and-text",
    sections: ["memo"],
    value: { tagIds: [1, 103] },
    steps: [
      click("combo-editor-mycombo-status-in_use"),
      click("combo-editor-mycombo-status-practicing"),
      click("combo-editor-mycombo-status-unspecified"),
      type("combo-editor-memo", "メモの本文"), // i18n-allow: 入力の値(fixture)
    ],
  },
  {
    name: "memo-status-tag-missing",
    sections: ["memo"],
    statusTags: STATUS_TAGS.filter((t) => t.id !== 102),
    value: { tagIds: [2, 101] },
    steps: [click("combo-editor-mycombo-status-practicing"), click("combo-editor-mycombo-status-reduced")],
  },
  { name: "memo-tags-loading", sections: ["memo"], tagsPending: true, steps: [] },
  {
    name: "memo-tag-selector",
    sections: ["memo"],
    steps: [
      { label: "タグの候補を開く", run: () => fireEvent.click(tagTrigger()) },
      { label: "候補「対空」を選ぶ", run: () => fireEvent.click(screen.getByRole("option", { name: /対空/ })) },
      {
        label: "検索に新しい名前",
        run: () =>
          fireEvent.change(screen.getByPlaceholderText(i18n.t("tag.selector.searchPlaceholder")), {
            target: { value: "新タグ" }, // i18n-allow: 入力の値(fixture)
          }),
      },
      {
        label: "新規登録を押す",
        run: () => fireEvent.click(screen.getByRole("option", { name: /新タグ/ })),
      },
    ],
  },
  {
    name: "memo-tag-selector-no-create",
    sections: ["memo"],
    noCreateTag: true,
    steps: [
      { label: "タグの候補を開く", run: () => fireEvent.click(tagTrigger()) },
      {
        label: "検索に無い名前",
        run: () =>
          fireEvent.change(screen.getByPlaceholderText(i18n.t("tag.selector.searchPlaceholder")), {
            target: { value: "zzz" },
          }),
      },
    ],
  },
  {
    name: "links-fields",
    sections: ["links"],
    steps: [
      type("combo-editor-link", "https://example.com/v"),
      type("combo-editor-video-path", "C:\\videos\\a.mp4"),
      type("combo-editor-image-path", "img/a.png"),
      type("combo-editor-link", ""),
    ],
  },
  // ---- キーボード(順送り) ----
  {
    name: "keyboard-basic-sequence",
    sections: ["basic", "memo"],
    steps: [
      focusOn("combo-editor-damage"),
      keyActive("Enter"),
      keyActive("ArrowDown"),
      keyActive("ArrowDown"),
      keyActive("ArrowDown"),
      keyActive("3"),
      keyActive("Enter"),
      keyActive("4"),
      keyActive("ArrowDown"),
      keyActive("ArrowDown"),
      keyActive("2"),
      keyActive("ArrowUp"),
      keyActive("ArrowUp"),
      keyActive("ArrowUp"),
      keyActive("2"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("ArrowDown"),
    ],
  },
  {
    name: "keyboard-collapsed-section-opens",
    sections: ["basic", "memo"],
    steps: [
      toggleSection("combo-editor-memo-section"),
      focusOn("combo-editor-drive-consumed"),
      keyActive("Enter"),
      keyActive("ArrowUp"),
      keyActive("ArrowDown"),
    ],
  },
  {
    name: "keyboard-custom-states-end",
    sections: ["customStates"],
    defs: [flagDef, pairDef, singleOptionsDef],
    steps: [
      focusGroup("combo-editor-custom-state-denjin_charge"),
      keyActive("1"),
      keyActive("Enter"),
      keyActive("ArrowDown"),
      keyActive("ArrowDown"),
      keyActive("2"),
      keyActive("ArrowDown"),
      keyActive("ArrowUp"),
    ],
  },
  {
    name: "keyboard-oki-end",
    sections: ["oki"],
    steps: [
      { label: "最初の群へフォーカス", run: () => (screen.getAllByRole("checkbox", { name: /./ })[1] as HTMLElement).focus() },
      keyActive("1"),
      keyActive("2"),
      keyActive("Enter"),
      keyActive("4"),
      keyActive("ArrowDown"),
      keyActive("ArrowDown"),
      keyActive("Enter"),
    ],
  },
  {
    name: "keyboard-links-end",
    sections: ["links"],
    steps: [
      focusOn("combo-editor-link"),
      keyActive("ArrowDown"),
      keyActive("Enter"),
      keyActive("Enter"),
      keyActive("ArrowUp"),
      keyActive("ArrowUp"),
      keyActive("ArrowUp"),
    ],
  },
  {
    name: "keyboard-modifiers-ignored",
    sections: ["links"],
    steps: [
      focusOn("combo-editor-link"),
      {
        label: "Ctrl+Enter",
        run: () => {
          const notPrevented = fireEvent.keyDown(document.activeElement!, { key: "Enter", ctrlKey: true });
          effects.push({ ev: "keyDown", key: "Ctrl+Enter", prevented: !notPrevented });
        },
      },
      {
        label: "Alt+ArrowDown",
        run: () => {
          const notPrevented = fireEvent.keyDown(document.activeElement!, { key: "ArrowDown", altKey: true });
          effects.push({ ev: "keyDown", key: "Alt+ArrowDown", prevented: !notPrevented });
        },
      },
      keyActive("Tab"),
    ],
  },
  {
    name: "keyboard-memo-not-claimed-and-tag-opens",
    sections: ["memo"],
    steps: [
      focusOn("combo-editor-memo"),
      keyActive("Enter"),
      keyActive("ArrowDown"),
      keyActive("ArrowUp"),
      focusGroup("combo-editor-mycombo-status"),
      keyActive("2"),
      keyActive("ArrowDown"),
    ],
  },
  {
    name: "keyboard-native-user-event",
    sections: ["basic"],
    steps: [
      { label: "ダメージをクリック", run: (c) => c.user.click(byTestId("combo-editor-damage")) },
      { label: "1500 を打つ", run: (c) => c.user.keyboard("1500") },
      { label: "e を打つ(止まる)", run: (c) => c.user.keyboard("e") },
      { label: "Tab", run: (c) => c.user.tab() },
      { label: "-12 を打つ", run: (c) => c.user.keyboard("-12") },
      { label: "Tab ×3", run: async (c) => { await c.user.tab(); await c.user.tab(); await c.user.tab(); } },
      { label: "3 を打つ(方式の群)", run: (c) => c.user.keyboard("3") },
      { label: "Enter", run: (c) => c.user.keyboard("{Enter}") },
      { label: "77 を打つ", run: (c) => c.user.keyboard("77") },
      { label: "Shift+Tab", run: (c) => c.user.tab({ shift: true }) },
      { label: "Tab(値の欄へ戻る)", run: (c) => c.user.tab() },
      { label: "全部消す", run: (c) => c.user.clear(byTestId("combo-editor-start-position-mass")) },
      { label: "Tab(離れると代表値)", run: (c) => c.user.tab() },
    ],
  },
  // ---- 言語(en) ----
  { name: "en-all-sections", lang: "en", defs: ALL_DEFS, value: { isDraft: false }, steps: [] },
  {
    name: "en-custom-states",
    lang: "en",
    sections: ["customStates"],
    defs: [flagDef, pairDef, pairOptionsDef, singleOptionsDef],
    steps: [
      click("combo-editor-custom-state-denjin_charge-yes"),
      type("combo-editor-custom-state-sun_crest-end", "3"),
      click("combo-editor-custom-state-trap_variant-end-1"),
    ],
  },
  {
    name: "en-oki-confirm",
    lang: "en",
    sections: ["oki"],
    steps: [
      click("combo-editor-oki-shimmy-neutral_tech-nogauge"),
      click("combo-editor-oki-verified"),
      click("combo-editor-oki-verified-confirm-ok"),
    ],
  },
  {
    name: "en-basic-and-memo",
    lang: "en",
    sections: ["basic", "memo"],
    value: { hitType: "", opponentStance: "" },
    steps: [
      click("combo-editor-position-mode-percent"),
      click("combo-editor-carry-mode-percent"),
      click("combo-editor-mycombo-status-reduced"),
    ],
  },
];

async function flush() {
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
  // 順送りでタグ欄へ着くと、候補を開いた後の次のフレーム(requestAnimationFrame)で
  // フォーカスを開くボタンへ戻す(useFieldSequence)。jsdom のフレームは約 16ms の
  // タイマーであり、setTimeout 0 の 5 回では届かないことがある(実測で 3 回に 1 回)。
  // ⇒ 1 フレーム待ち、その後にもう一度 5 回落ち着かせる。
  await act(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
  });
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

type Frame = { step: string; dom: string[]; effects: Effect[] };

function Harness({
  initial,
  defs,
  sections,
  showDraftToggle,
  hitTypeLockedReason,
  noCreateTag,
}: {
  initial: BasicFieldsValue;
  defs: CustomStateDef[];
  sections?: readonly BasicFieldsSection[];
  showDraftToggle?: boolean;
  hitTypeLockedReason?: string;
  noCreateTag?: boolean;
}) {
  const [value, setValue] = useState(initial);
  return (
    <ComboEditorBasicFields
      value={value}
      customStateDefs={defs}
      onChange={(next) => {
        effects.push({ ev: "onChange", next: sortKeys(next) });
        setValue(next);
      }}
      onCreateTag={
        noCreateTag
          ? undefined
          : (name) => {
              effects.push({ ev: "onCreateTag", name });
              return Promise.resolve(77);
            }
      }
      hitTypeLockedReason={hitTypeLockedReason}
      showDraftToggle={showDraftToggle}
      sections={sections}
      onSequenceEnd={() => effects.push({ ev: "onSequenceEnd" })}
    />
  );
}

async function runScenario(s: Scenario): Promise<Frame[]> {
  effects = [];
  tagsPending = s.tagsPending ?? false;
  statusTags = s.statusTags ?? STATUS_TAGS;
  await i18n.changeLanguage(s.lang ?? "ja");

  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const user = userEvent.setup();
  const { unmount } = render(
    <QueryClientProvider client={qc}>
      <Harness
        initial={{ ...baseValue(), ...s.value }}
        defs={s.defs ?? []}
        sections={s.sections}
        showDraftToggle={s.showDraftToggle}
        hitTypeLockedReason={s.hitTypeLockedReason}
        noCreateTag={s.noCreateTag}
      />
    </QueryClientProvider>,
  );
  const ctx: Ctx = { user };
  const frames: Frame[] = [];
  const capture = (step: string) => {
    frames.push({ step, dom: serialize(document.body), effects });
    effects = [];
  };
  await flush();
  capture("初期表示");
  for (const st of s.steps) {
    await st.run(ctx);
    await flush();
    capture(st.label);
  }
  unmount();
  qc.clear();
  return frames;
}

const actual: Record<string, Frame[]> = {};
const expected: Record<string, Frame[]> | null = UPDATE
  ? null
  : (JSON.parse(readFileSync(GOLDEN_PATH, "utf8")) as Record<string, Frame[]>);

beforeEach(() => {
  try {
    window.localStorage.clear();
  } catch {
    // 読めない環境では何もしない
  }
});

afterAll(async () => {
  await i18n.changeLanguage("ja");
  if (UPDATE) {
    mkdirSync(dirname(GOLDEN_PATH), { recursive: true });
    writeFileSync(GOLDEN_PATH, JSON.stringify(actual, null, 1) + "\n");
  }
});

describe("ComboEditorBasicFields golden(描画と外へ出したものの全体)", () => {
  it("期待値のシナリオの集合が同じ", () => {
    if (UPDATE) return;
    expect(Object.keys(expected!).sort()).toEqual(SCENARIOS.map((s) => s.name).sort());
  });

  for (const s of SCENARIOS) {
    it(s.name, async () => {
      const frames = await runScenario(s);
      actual[s.name] = frames;
      if (!UPDATE) expect(frames).toEqual(expected![s.name]);
    });
  }
});

