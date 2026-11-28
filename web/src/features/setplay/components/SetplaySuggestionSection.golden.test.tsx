import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/features/combo/api";
import type { AliasLookup } from "@/features/combo/moveLabel";
import type { Move } from "@/features/moves/types";
import i18n from "@/lib/i18n";

import { SetplaySuggestionSection } from "./SetplaySuggestionSection";
import type { GetSuggestionsParams } from "../api/setplayApi";
import type { SetplaySuggestion, SetplaySuggestionsResponse } from "../types";

// 出力全体を凍結する golden(段 0)。シナリオ(操作の列)ごとに、各手番の後の
//   (a) 描画の結果(要素の木。タグ ・testid ・状態の属性 ・自身の文言。className は持たない)
//   (b) 外へ出したもの(提案のフックへ渡した条件 ・中断 ・採用の API の引数 ・キャッシュの無効化 ・
//       採用の通知)を 1 本の列に呼ぶ順で
// を JSON の期待値と丸ごと比べる。言語は本物の i18n(ja を既定に、一部を en でも)。
//
// 期待値の更新: TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run <本ファイル>
//   (意図して振る舞いを変えたときだけ。差分を読み、変えたい所だけが変わったことを確かめる)
// vitest は web/ を root に走る(referenced-keys.test.ts と同じ解決)。
const GOLDEN_PATH = join(
  process.cwd(),
  "src/features/setplay/components/testdata/setplay-suggestion-section.golden.json",
);
const UPDATE = process.env.TACPENDIUM_UPDATE_GOLDEN === "1";

// ---- 外へ出したものの記録(呼ぶ順を 1 本の列で持つ) ----
type Effect = Record<string, unknown>;
let effects: Effect[] = [];
let lastAppliedJson: string | undefined;

type HookResult = {
  data: SetplaySuggestionsResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  isPlaceholderData: boolean;
};
let respond: (applied: GetSuggestionsParams | null) => HookResult = () => idle();

// キーの並びは外から観測できない(API は決まった順でクエリを組み、TanStack はキーを並べ替えて
// ハッシュする)。⇒ 「変わったか」はキーを並べた形で比べる(並びの違いで赤にしない)。
function canonical(v: unknown): string {
  return JSON.stringify(v, (_k, x: unknown) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1)))
      : x,
  );
}

vi.mock("../hooks/useSetplaySuggestions", () => ({
  useSetplaySuggestions: (comboId: number, applied: GetSuggestionsParams | null) => {
    const json = canonical(applied);
    if (json !== lastAppliedJson) {
      lastAppliedJson = json;
      effects.push({ ev: "useSetplaySuggestions", comboId, applied });
    }
    return respond(applied);
  },
  cancelSetplaySuggestions: (_qc: unknown, comboId: number, applied: unknown) => {
    effects.push({ ev: "cancelSetplaySuggestions", comboId, applied });
    return Promise.resolve();
  },
}));

const ALL_MOVES: Move[] = [
  { id: 10, code: "standing_light_kick", category: "normal", nameJa: "立ち弱K" },
  // M54-02: 重ねたときの有利の材料(on_block ・on_hit)。行に「ガード / ヒット」が出る。
  { id: 11, code: "collarbone_breaker", category: "unique", nameJa: "鎖骨割り", onBlock: -2, onHit: 1 },
  { id: 12, code: "jump_forward", category: "system", isAerial: false, nameJa: "前ジャンプ" },
  { id: 13, code: "jumping_heavy_kick", category: "normal", isAerial: true, nameJa: "J強K" },
  { id: 14, code: "hadoken", category: "special", isAerial: false, nameJa: "波動拳" },
  { id: 15, code: "jumping_medium_punch", category: "normal", isAerial: true },
] as Move[];

// M54-02: 技名は既定のプリセットの表記で解決する(useMoveAliasLookup)。既定は公式名＝null(表記なし)。
let aliasLookup: AliasLookup | null = null;
vi.mock("@/features/combo/hooks/useMoveAliasLookup", () => ({
  useMoveAliasLookup: () => aliasLookup,
}));
const MOVES_NO_JUMP_FORWARD = ALL_MOVES.filter((m) => m.id !== 12);
let movesData: Move[] | undefined = ALL_MOVES;

vi.mock("@/features/moves/api", () => ({
  useMovesByCharacter: () => ({ data: movesData }),
}));

const CHARACTERS = [
  {
    id: 7,
    gameId: 1,
    code: "ryu",
    nameJa: "リュウ",
    nameEn: "Ryu",
    customStates: JSON.stringify({ states: [], safe_jump: { true: 43, f5: 42, f6: 41 } }),
  },
  { id: 8, gameId: 1, code: "ken", nameJa: "ケン", nameEn: "Ken" },
  {
    id: 9,
    gameId: 1,
    code: "luke",
    nameJa: "ルーク",
    nameEn: "Luke",
    customStates: JSON.stringify({ states: [], safe_jump: { true: 44 } }),
  },
];
vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacters: () => ({ data: CHARACTERS }),
}));

let createResult: () => Promise<unknown> = () => Promise.resolve({ id: 1 });
vi.mock("@/features/setup/api/setupApi", () => ({
  setupApi: {
    create: (comboId: number, input: unknown) => {
      effects.push({ ev: "setupApi.create", comboId, input });
      return createResult();
    },
  },
}));

// ---- 提案のフックの返り値 ----
function idle(): HookResult {
  return { data: undefined, isLoading: false, isError: false, isPlaceholderData: false };
}
function ok(resp: SetplaySuggestionsResponse) {
  return (applied: GetSuggestionsParams | null): HookResult =>
    applied == null ? idle() : { data: resp, isLoading: false, isError: false, isPlaceholderData: false };
}

const meatyA: SetplaySuggestion = {
  steps: [
    { moveId: 10, code: "standing_light_kick", role: "filler", counted: true },
    { moveId: 11, code: "collarbone_breaker", role: "target", counted: true },
  ],
  s: 38,
  n: 4,
  landing: 41,
  targetActive: 4,
  alreadyAdopted: false,
  mode: "meaty",
  g: 0,
  remain: 0,
};
const meatyAdopted: SetplaySuggestion = {
  ...meatyA,
  steps: [{ moveId: 11, code: "collarbone_breaker", role: "target", counted: true }],
  n: 2,
  alreadyAdopted: true,
};
const meatyNoName: SetplaySuggestion = {
  ...meatyA,
  steps: [
    { moveId: 15, code: "jumping_medium_punch", role: "filler", counted: true },
    { moveId: 99, code: "unknown_move", role: "target", counted: true },
  ],
  n: 3,
};
const gapItem: SetplaySuggestion = {
  ...meatyA,
  mode: "gap",
  n: 6,
  g: 3,
};
const fillerItem: SetplaySuggestion = {
  steps: [{ moveId: 10, code: "standing_light_kick", role: "filler", counted: true }],
  s: 0,
  n: 0,
  landing: 41,
  targetActive: 0,
  alreadyAdopted: false,
  mode: "filler",
  g: 0,
  remain: 4,
};
// 行のキー(レシピの moveId 列 + N)が fillerItem と重ならないよう、別のレシピにする。
const fillerAdopted: SetplaySuggestion = {
  ...fillerItem,
  steps: [{ moveId: 14, code: "hadoken", role: "filler", counted: true }],
  alreadyAdopted: true,
  remain: 43,
};

function resp(items: SetplaySuggestion[], extra: Partial<SetplaySuggestionsResponse> = {}): SetplaySuggestionsResponse {
  return { items, truncated: false, totalFound: items.length, ...extra };
}

// ---- 描画の結果の直列化 ----
const ATTRS = [
  "data-testid",
  "type",
  "role",
  "aria-label",
  "aria-pressed",
  "aria-expanded",
  "data-state",
  "placeholder",
  "min",
  "max",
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
        el instanceof HTMLSelectElement ||
        el instanceof HTMLFieldSetElement) &&
      el.disabled
    ) {
      parts.push("disabled");
    }
    if (el === document.activeElement) parts.push("focused");
    const text = ownText(el);
    out.push(`${"  ".repeat(depth)}<${parts.join(" ")}>${text ? " " + text : ""}`);
    for (const c of Array.from(el.children)) walk(c, depth + 1);
  };
  walk(root, 0);
  return out;
}

// ---- シナリオ ----
type Ctx = {
  section: () => HTMLElement;
  user: ReturnType<typeof userEvent.setup>;
};
type Step = { label: string; run: (c: Ctx) => unknown };
type Scenario = {
  name: string;
  lang?: "ja" | "en";
  characterId?: number;
  knockdownAdvantage?: number | null;
  respond?: (applied: GetSuggestionsParams | null) => HookResult;
  // null = 技の一覧がまだ無い(読み込み中)。
  moves?: Move[] | null;
  create?: () => Promise<unknown>;
  // M54-02: 既定のプリセットの表記(moveId → 表記)。省略は公式名(表記なし)。
  alias?: Record<number, string>;
  steps: Step[];
};

const byTestId = (c: Ctx, id: string) => within(c.section()).getByTestId(id);
const allByTestId = (c: Ctx, id: string) => within(c.section()).getAllByTestId(id);
const click = (c: Ctx, id: string) => fireEvent.click(byTestId(c, id));
const change = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
const byLabel = (c: Ctx, label: string) => within(c.section()).getByLabelText(label);
const generate: Step = { label: "提案を出す", run: (c) => click(c, "setplay-generate") };
const rowButton = (c: Ctx, row: number, id: string) =>
  within(allByTestId(c, "setplay-row")[row]).getByTestId(id);
const adoptRow = (row: number): Step => ({
  label: `行 ${row} を採用`,
  run: (c) => fireEvent.click(rowButton(c, row, "setplay-adopt")),
});
const saveRow = (row: number): Step => ({
  label: `行 ${row} を保存`,
  run: (c) => fireEvent.click(rowButton(c, row, "setplay-adopt-save")),
});
const nameInput = (c: Ctx) =>
  within(c.section()).getByLabelText(i18n.t("setplay.adoptNameLabel"), { selector: "input" });

const SCENARIOS: Scenario[] = [
  { name: "ka-null", knockdownAdvantage: null, steps: [] },
  { name: "ka-null-en", lang: "en", knockdownAdvantage: null, steps: [] },
  {
    name: "initial-and-target-conditions",
    respond: ok(resp([meatyA])),
    steps: [
      { label: "種別 throw を ON", run: (c) => click(c, "setplay-type-throw") },
      { label: "種別 normal を OFF", run: (c) => click(c, "setplay-type-normal") },
      { label: "0 ダメージを含む", run: (c) => click(c, "setplay-include-zero-damage") },
      { label: "弾を OFF", run: (c) => click(c, "setplay-type-special_projectile") },
      generate,
      // M54-02: 「特定の技から探す」の開閉は「選び方」の切り替えへ置き換えた(選んだ側の欄だけを出す)。
      { label: "選び方を「1 つの技を指定」へ", run: (c) => click(c, "setplay-target-mode-move") },
      {
        label: "技を選ぶ",
        run: (c) => {
          const selects = within(c.section()).getAllByRole("combobox");
          const target = selects.find((s) =>
            Array.from((s as HTMLSelectElement).options).some((o) => o.value === "11"),
          )!;
          change(target, "11");
        },
      },
      generate,
      // M54-02: 「選択技をクリア」は撤去した。「種類で選ぶ」へ戻すと技が外れ、種類のチェックは保つ。
      { label: "選び方を「種類で選ぶ」へ戻す", run: (c) => click(c, "setplay-target-mode-types") },
      generate,
    ],
  },
  {
    // M54-02: 種類 0 個 ・技が未選択 ・欄の誤りのまとめ ・押せない理由 ・条件のリセット(モードは保つ)。
    name: "target-mode-errors-and-reset",
    respond: ok(resp([meatyA])),
    steps: [
      { label: "種別 normal を OFF", run: (c) => click(c, "setplay-type-normal") },
      { label: "種別 unique を OFF", run: (c) => click(c, "setplay-type-unique") },
      { label: "種別 弾 を OFF(種類 0 個)", run: (c) => click(c, "setplay-type-special_projectile") },
      { label: "最小を空(欄の誤り)", run: (c) => change(byLabel(c, i18n.t("setplay.nMinLabel")), "") },
      { label: "まとめの「最小」から欄へ移る", run: (c) => click(c, "setplay-form-error-nMinInvalid") },
      { label: "選び方を「1 つの技を指定」へ(技が未選択)", run: (c) => click(c, "setplay-target-mode-move") },
      { label: "汚連携へ", run: (c) => click(c, "setplay-mode-gap") },
      { label: "条件をリセット(モードは汚連携のまま)", run: (c) => click(c, "setplay-reset") },
      generate,
      { label: "条件をリセット(結果は検索の前へ)", run: (c) => click(c, "setplay-reset") },
    ],
  },
  {
    // M54-02: 計算中は「提案を出す」と「条件をリセット」を押せない(押せない理由に「計算中」)。
    name: "running-blocks-generate-and-reset",
    respond: (applied) =>
      applied == null ? idle() : { data: undefined, isLoading: true, isError: false, isPlaceholderData: false },
    steps: [generate],
  },
  {
    // M54-02: 既定のプリセットの表記で行 ・ピッカーの技名を出す(§9.4-1 (a))。
    // ★重ねるモードの採用のパネルは技名を描かない(採用のパネルの表記は部品テストが安全飛びで見る＝レビュー M-3)。
    name: "notation-preset-alias",
    respond: ok(resp([meatyA])),
    alias: { 10: "2LK", 11: "6MP" },
    steps: [
      generate,
      { label: "選び方を「1 つの技を指定」へ", run: (c) => click(c, "setplay-target-mode-move") },
      adoptRow(0),
    ],
  },
  { name: "slow-warning-ka80", knockdownAdvantage: 80, steps: [] },
  { name: "slow-warning-ka79", knockdownAdvantage: 79, steps: [] },
  {
    name: "meaty-fields",
    respond: ok(resp([meatyA])),
    steps: [
      { label: "最小を空", run: (c) => change(byLabel(c, i18n.t("setplay.nMinLabel")), "") },
      { label: "最小を 1.5", run: (c) => change(byLabel(c, i18n.t("setplay.nMinLabel")), "1.5") },
      { label: "最小を 0", run: (c) => change(byLabel(c, i18n.t("setplay.nMinLabel")), "0") },
      { label: "最小を 3", run: (c) => change(byLabel(c, i18n.t("setplay.nMinLabel")), "3") },
      { label: "最大を 2(最小未満)", run: (c) => change(byTestId(c, "setplay-n-max"), "2") },
      { label: "最大を -1", run: (c) => change(byTestId(c, "setplay-n-max"), "-1") },
      { label: "最大を 0", run: (c) => change(byTestId(c, "setplay-n-max"), "0") },
      generate,
      { label: "最大を 5", run: (c) => change(byTestId(c, "setplay-n-max"), "5") },
      {
        label: "並びを技順",
        run: (c) => fireEvent.click(within(c.section()).getByText(i18n.t("setplay.sortByTarget"))),
      },
      generate,
      {
        label: "並びを N 順",
        run: (c) => fireEvent.click(within(c.section()).getByText(i18n.t("setplay.sortByN"))),
      },
      generate,
    ],
  },
  {
    name: "gap-fields",
    respond: ok(resp([gapItem])),
    steps: [
      { label: "汚連携へ", run: (c) => click(c, "setplay-mode-gap") },
      { label: "G 最小を空", run: (c) => change(byLabel(c, i18n.t("setplay.gapMinLabel")), "") },
      { label: "G 最小を 0", run: (c) => change(byLabel(c, i18n.t("setplay.gapMinLabel")), "0") },
      { label: "G 最小を 5", run: (c) => change(byLabel(c, i18n.t("setplay.gapMinLabel")), "5") },
      { label: "G 最大を 3", run: (c) => change(byLabel(c, i18n.t("setplay.gapMaxLabel")), "3") },
      { label: "G 最大を 14", run: (c) => change(byLabel(c, i18n.t("setplay.gapMaxLabel")), "14") },
      { label: "G 最大を 13", run: (c) => change(byLabel(c, i18n.t("setplay.gapMaxLabel")), "13") },
      generate,
      { label: "最小を空にしてから重ねるへ戻す", run: (c) => change(byLabel(c, i18n.t("setplay.gapMinLabel")), "") },
      { label: "重ねるへ", run: (c) => click(c, "setplay-mode-meaty") },
      generate,
    ],
  },
  {
    name: "filler-fields-then-safe-jump-mode",
    respond: ok(resp([fillerItem])),
    steps: [
      { label: "有利調整へ", run: (c) => click(c, "setplay-mode-filler") },
      { label: "調整後を空", run: (c) => change(byTestId(c, "setplay-filler-remain"), "") },
      { label: "調整後を 40(KA と同じ)", run: (c) => change(byTestId(c, "setplay-filler-remain"), "40") },
      { label: "調整後を 41", run: (c) => change(byTestId(c, "setplay-filler-remain"), "41") },
      { label: "調整後を 0", run: (c) => change(byTestId(c, "setplay-filler-remain"), "0") },
      generate,
      { label: "接近を ON", run: (c) => click(c, "setplay-filter-approach") },
      generate,
      // M54-01: 安全飛びは有利調整の欄から外れ、4 つ目のモードになった。
      { label: "安全飛びへ", run: (c) => click(c, "setplay-mode-safe-jump") },
      { label: "安全飛び true", run: (c) => click(c, "setplay-safe-jump-true") },
      { label: "安全飛び f6", run: (c) => click(c, "setplay-safe-jump-f6") },
      generate,
    ],
  },
  {
    name: "filler-negative-ka-no-hint",
    knockdownAdvantage: -3,
    respond: ok(resp([], { reason: "knockdown_advantage_negative" })),
    steps: [
      { label: "有利調整へ", run: (c) => click(c, "setplay-mode-filler") },
      generate,
    ],
  },
  {
    name: "safe-jump-mode-no-values",
    characterId: 8,
    respond: ok(resp([fillerItem])),
    steps: [
      { label: "安全飛びへ", run: (c) => click(c, "setplay-mode-safe-jump") },
      { label: "押せないボタンを押す", run: (c) => click(c, "setplay-safe-jump-true") },
      { label: "押せない提案を出す", run: (c) => click(c, "setplay-generate") },
    ],
  },
  {
    name: "safe-jump-mode-partial-values",
    characterId: 9,
    respond: ok(resp([fillerItem])),
    steps: [{ label: "安全飛びへ", run: (c) => click(c, "setplay-mode-safe-jump") }, generate],
  },
  {
    name: "result-filters",
    respond: ok(resp([meatyA])),
    steps: [
      { label: "ガード時 0F 以上", run: (c) => click(c, "setplay-filter-block-safe") },
      { label: "連打キャンセル", run: (c) => click(c, "setplay-filter-chain-cancel") },
      { label: "接近", run: (c) => click(c, "setplay-filter-approach") },
      generate,
      { label: "汚連携へ", run: (c) => click(c, "setplay-mode-gap") },
      generate,
      { label: "有利調整へ", run: (c) => click(c, "setplay-mode-filler") },
      generate,
      { label: "安全飛びへ", run: (c) => click(c, "setplay-mode-safe-jump") },
      { label: "安全飛び true", run: (c) => click(c, "setplay-safe-jump-true") },
      generate,
    ],
  },
  {
    name: "loading-and-cancel",
    respond: (a) => (a == null ? idle() : { data: undefined, isLoading: true, isError: false, isPlaceholderData: false }),
    steps: [
      generate,
      { label: "中断", run: (c) => click(c, "setplay-cancel") },
      generate,
    ],
  },
  {
    name: "error",
    respond: (a) => (a == null ? idle() : { data: undefined, isLoading: false, isError: true, isPlaceholderData: false }),
    steps: [generate],
  },
  {
    name: "negative-knockdown",
    respond: ok(resp([], { reason: "knockdown_advantage_negative" })),
    steps: [generate],
  },
  {
    name: "empty-plain",
    respond: ok(resp([])),
    steps: [generate],
  },
  {
    name: "empty-filtered",
    respond: ok(resp([])),
    steps: [
      { label: "連打キャンセル", run: (c) => click(c, "setplay-filter-chain-cancel") },
      generate,
    ],
  },
  {
    name: "empty-remain-not-below",
    respond: ok(resp([], { reason: "remain_not_below_knockdown" })),
    steps: [
      { label: "有利調整へ", run: (c) => click(c, "setplay-mode-filler") },
      generate,
    ],
  },
  {
    name: "show-more-and-placeholder",
    respond: (a) => {
      if (a == null) return idle();
      if (a.limit === 200) return ok(resp([meatyA, meatyAdopted], { totalFound: 5 }))(a);
      if (a.limit === 400)
        return {
          data: resp([meatyA, meatyAdopted], { totalFound: 5 }),
          isLoading: false,
          isError: false,
          isPlaceholderData: true,
        };
      return ok(resp([meatyA, meatyAdopted, meatyNoName], { totalFound: 3 }))(a);
    },
    steps: [
      generate,
      { label: "さらに表示", run: (c) => click(c, "setplay-show-more") },
      { label: "取得中に中断", run: (c) => click(c, "setplay-cancel") },
      generate,
    ],
  },
  {
    name: "show-more-cap",
    respond: ok(resp([meatyA], { totalFound: 9999 })),
    steps: [
      generate,
      {
        label: "上限まで 14 回さらに表示",
        run: (c) => {
          for (let i = 0; i < 14; i++) click(c, "setplay-show-more");
        },
      },
    ],
  },
  {
    name: "truncated",
    respond: ok(resp([meatyA], { truncated: true, totalFound: 1 })),
    steps: [generate],
  },
  {
    name: "truncated-empty",
    respond: ok(resp([], { truncated: true })),
    steps: [generate],
  },
  {
    name: "reject-and-reset",
    respond: ok(resp([meatyA, gapItem, meatyAdopted])),
    steps: [
      generate,
      { label: "行 0 を不採用", run: (c) => fireEvent.click(rowButton(c, 0, "setplay-reject")) },
      { label: "行 0 を不採用(もう 1 つ)", run: (c) => fireEvent.click(rowButton(c, 0, "setplay-reject")) },
      { label: "行 0 を不採用(最後)", run: (c) => fireEvent.click(rowButton(c, 0, "setplay-reject")) },
      generate,
    ],
  },
  {
    name: "adopt-meaty-save",
    respond: ok(resp([meatyA, meatyAdopted])),
    steps: [
      generate,
      adoptRow(0),
      {
        label: "確認できた条件のセルを 2 つ",
        run: (c) => {
          const boxes = within(byTestId(c, "setplay-confirmed-conditions")).getAllByRole("checkbox");
          fireEvent.click(boxes[3]);
          fireEvent.click(boxes[0]);
        },
      },
      { label: "名前を書き換え", run: (c) => change(nameInput(c), "  自分の名前  ") },
      saveRow(0),
    ],
  },
  {
    name: "adopt-name-empty-and-cancel",
    respond: ok(resp([meatyA])),
    steps: [
      generate,
      adoptRow(0),
      { label: "名前を空白だけ", run: (c) => change(nameInput(c), "   ") },
      {
        label: "取消",
        run: (c) =>
          fireEvent.click(within(c.section()).getByText(i18n.t("setplay.adoptCancel"))),
      },
      adoptRow(0),
    ],
  },
  {
    name: "adopt-duplicate-409",
    respond: ok(resp([meatyA])),
    create: () => Promise.reject(new ApiError(409, null, "conflict")),
    steps: [
      generate,
      adoptRow(0),
      saveRow(0),
      {
        label: "取消",
        run: (c) =>
          fireEvent.click(within(c.section()).getByText(i18n.t("setplay.adoptCancel"))),
      },
      adoptRow(0),
    ],
  },
  {
    name: "adopt-error-500",
    respond: ok(resp([meatyA])),
    create: () => Promise.reject(new ApiError(500, null, "boom")),
    steps: [generate, adoptRow(0), saveRow(0)],
  },
  {
    name: "adopt-error-non-api",
    respond: ok(resp([meatyA])),
    create: () => Promise.reject(new Error("network")),
    steps: [generate, adoptRow(0), saveRow(0)],
  },
  {
    name: "adopt-pending",
    respond: ok(resp([meatyA])),
    create: () => new Promise(() => {}),
    steps: [generate, adoptRow(0), saveRow(0)],
  },
  {
    name: "adopt-gap-and-unknown-name",
    respond: ok(resp([gapItem, meatyNoName])),
    steps: [generate, adoptRow(0), adoptRow(1), saveRow(1)],
  },
  {
    name: "adopt-filler",
    respond: ok(resp([fillerItem, fillerAdopted])),
    steps: [
      { label: "有利調整へ", run: (c) => click(c, "setplay-mode-filler") },
      generate,
      adoptRow(0),
      saveRow(0),
    ],
  },
  {
    name: "adopt-safe-jump",
    respond: ok(resp([fillerItem, fillerAdopted])),
    steps: [
      { label: "安全飛びへ", run: (c) => click(c, "setplay-mode-safe-jump") },
      { label: "安全飛び f5", run: (c) => click(c, "setplay-safe-jump-f5") },
      generate,
      adoptRow(1),
      { label: "技を J強K", run: (c) => change(byTestId(c, "setplay-safe-jump-attack"), "13") },
      { label: "技を出さない", run: (c) => change(byTestId(c, "setplay-safe-jump-attack"), "") },
      { label: "技を J中P", run: (c) => change(byTestId(c, "setplay-safe-jump-attack"), "15") },
      { label: "名前を書き換え", run: (c) => change(nameInput(c), "SJ") },
      { label: "技を J強K(名前は変わらない)", run: (c) => change(byTestId(c, "setplay-safe-jump-attack"), "13") },
      saveRow(1),
      {
        label: "繋ぎだけの検索(同じレシピ)",
        run: (c) => {
          click(c, "setplay-mode-filler");
          change(byTestId(c, "setplay-filler-remain"), "42");
          click(c, "setplay-generate");
        },
      },
    ],
  },
  {
    name: "adopt-safe-jump-no-jump-forward",
    respond: ok(resp([fillerItem])),
    moves: MOVES_NO_JUMP_FORWARD,
    steps: [
      { label: "安全飛びへ", run: (c) => click(c, "setplay-mode-safe-jump") },
      { label: "安全飛び true", run: (c) => click(c, "setplay-safe-jump-true") },
      generate,
      adoptRow(0),
    ],
  },
  {
    name: "adopt-saves-twice-with-on-adopted",
    respond: ok(resp([meatyA, gapItem])),
    steps: [generate, adoptRow(0), saveRow(0), adoptRow(1), saveRow(1)],
  },
  {
    name: "other-mode-invalid-fields-defaulted",
    respond: ok(resp([meatyA])),
    steps: [
      { label: "最大を -1(重ねるでは押せない)", run: (c) => change(byTestId(c, "setplay-n-max"), "-1") },
      { label: "汚連携へ", run: (c) => click(c, "setplay-mode-gap") },
      generate,
      { label: "G 最大を空", run: (c) => change(byLabel(c, i18n.t("setplay.gapMaxLabel")), "") },
      {
        label: "最大を 5 に直して重ねるへ",
        run: (c) => {
          click(c, "setplay-mode-meaty");
          change(byTestId(c, "setplay-n-max"), "5");
        },
      },
      generate,
    ],
  },
  {
    name: "moves-loading",
    respond: ok(resp([meatyA])),
    moves: null,
    steps: [generate, adoptRow(0)],
  },
  // 英語(本物の i18n で changeLanguage)
  {
    name: "en-conditions-all-modes",
    lang: "en",
    knockdownAdvantage: 90,
    respond: ok(resp([meatyA])),
    steps: [
      { label: "最大を 0 未満", run: (c) => change(byTestId(c, "setplay-n-max"), "-1") },
      { label: "汚連携へ", run: (c) => click(c, "setplay-mode-gap") },
      { label: "G 最小を 9 ・最大を 2", run: (c) => {
        change(byLabel(c, i18n.t("setplay.gapMinLabel")), "9");
        change(byLabel(c, i18n.t("setplay.gapMaxLabel")), "2");
      } },
      { label: "有利調整へ", run: (c) => click(c, "setplay-mode-filler") },
      { label: "接近を ON", run: (c) => click(c, "setplay-filter-approach") },
      { label: "調整後を 95", run: (c) => change(byTestId(c, "setplay-filler-remain"), "95") },
      { label: "安全飛びへ", run: (c) => click(c, "setplay-mode-safe-jump") },
    ],
  },
  {
    name: "en-results-and-adopt",
    lang: "en",
    respond: ok(resp([meatyA, gapItem, meatyAdopted], { totalFound: 7, truncated: true })),
    create: () => Promise.reject(new ApiError(409, null, "conflict")),
    steps: [generate, adoptRow(0), saveRow(0)],
  },
  {
    name: "en-safe-jump-adopt",
    lang: "en",
    respond: ok(resp([fillerItem])),
    steps: [
      { label: "安全飛びへ", run: (c) => click(c, "setplay-mode-safe-jump") },
      { label: "安全飛び true", run: (c) => click(c, "setplay-safe-jump-true") },
      generate,
      adoptRow(0),
      { label: "技を J強K", run: (c) => change(byTestId(c, "setplay-safe-jump-attack"), "13") },
    ],
  },
  // キーボードの操作(本部品は独自のキー処理を持たない。ネイティブの操作で通す)
  {
    name: "keyboard",
    respond: ok(resp([meatyA])),
    steps: [
      {
        label: "最小の欄をクリックして 2 を打つ(全選択で置き換わる)",
        run: async (c) => {
          await c.user.click(byLabel(c, i18n.t("setplay.nMinLabel")));
          await c.user.keyboard("2");
        },
      },
      {
        label: "Tab で最大の欄へ移って 6 を打つ",
        run: async (c) => {
          await c.user.tab();
          await c.user.keyboard("6");
        },
      },
      {
        label: "提案を出すに focus して Enter",
        run: async (c) => {
          byTestId(c, "setplay-generate").focus();
          await c.user.keyboard("{Enter}");
        },
      },
      {
        label: "採用に focus して Space",
        run: async (c) => {
          rowButton(c, 0, "setplay-adopt").focus();
          await c.user.keyboard(" ");
        },
      },
      {
        label: "名前の欄に追記して、保存へ Tab 移動せずに focus して Enter",
        run: async (c) => {
          await c.user.click(nameInput(c));
          await c.user.keyboard("{End}!");
          rowButton(c, 0, "setplay-adopt-save").focus();
          await c.user.keyboard("{Enter}");
        },
      },
      {
        label: "不採用に focus して Enter",
        run: async (c) => {
          rowButton(c, 0, "setplay-reject").focus();
          await c.user.keyboard("{Enter}");
        },
      },
    ],
  },
];

// ---- 実行 ----
async function flush() {
  // TanStack の通知は setTimeout(0) で配られる。数回回して落ち着かせる。
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

type Frame = { step: string; dom: string[]; effects: Effect[] };

async function runScenario(s: Scenario): Promise<Frame[]> {
  effects = [];
  lastAppliedJson = undefined;
  respond = s.respond ?? (() => idle());
  movesData = s.moves === null ? undefined : (s.moves ?? ALL_MOVES);
  const alias = s.alias;
  aliasLookup = alias == null ? null : (moveId: number) => alias[moveId];
  createResult = s.create ?? (() => Promise.resolve({ id: 1 }));
  await i18n.changeLanguage(s.lang ?? "ja");

  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const origInvalidate = qc.invalidateQueries.bind(qc);
  qc.invalidateQueries = ((filters?: { queryKey?: unknown }) => {
    effects.push({ ev: "invalidateQueries", queryKey: filters?.queryKey });
    return origInvalidate(filters as never);
  }) as typeof qc.invalidateQueries;
  const onAdopted = () => effects.push({ ev: "onAdopted" });

  const user = userEvent.setup();
  const { container, unmount } = render(
    <QueryClientProvider client={qc}>
      <SetplaySuggestionSection
        comboId={42}
        characterId={s.characterId ?? 7}
        knockdownAdvantage={s.knockdownAdvantage === undefined ? 40 : s.knockdownAdvantage}
        onAdopted={onAdopted}
      />
    </QueryClientProvider>,
  );
  const section = () => container.querySelector('[data-testid="setplay-section"]') as HTMLElement;
  const ctx: Ctx = { section, user };
  const frames: Frame[] = [];
  const capture = (step: string) => {
    frames.push({ step, dom: serialize(section()), effects });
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

describe("SetplaySuggestionSection golden(描画と外へ出したものの全体)", () => {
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
