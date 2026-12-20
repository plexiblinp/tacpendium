import { useEffect } from "react";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { NavigationGuardProvider } from "@/features/navigation-guard/NavigationGuardProvider";
import { PhysicalInputProvider } from "@/features/physical-input/PhysicalInputProvider";
import { SIMULTANEOUS_PRESS_WINDOW_MS } from "@/features/gamepad/stepDetection";
import { KEYBOARD_BINDINGS_STORAGE_KEY } from "@/features/keyboard/keyboard-storage";
import { createEmptyBindings, withBinding, type KeyboardTarget } from "@/features/keyboard/types";
import i18n from "@/lib/i18n";

import { ComboEditor } from "./ComboEditor";
import type { ComboDetail } from "../types";

// 出力全体を凍結する golden(段 0)。シナリオ(操作の列)ごとに、各手番の後の
//   (a) 描画の結果(document.body の要素の木。タグ ・testid ・状態の属性 ・入力の値 ・disabled ・
//       focus ・自身の文言。className は持たない。ダイアログは Portal で body へ出る)
//   (b) 外へ出したもの(fetch ・トースト ・履歴の操作 ・遷移 ・読み込み直し ・スクロール ・
//       キャッシュの無効化 ・console.warn)を 1 本の列に呼ぶ順で
// を JSON の期待値と丸ごと比べる。
//
// ★差し替えるのは API の層(グローバルの fetch)と、外へ出したものを記録する口(sonner の toast ・
//   window.scrollTo ・window.location の reload)だけである。子の部品(基本情報の欄 ・レシピの入力 ・
//   セットプレイの登録 ・各ダイアログ)・フック ・i18n ・離脱ガードの provider ・物理入力の provider ・
//   router は本物を使う。
//
// 期待値の更新: cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/combo/components/ComboEditor.golden.test.tsx
//   (意図して振る舞いを変えたときだけ。差分を読み、変えたい所だけが変わったことを確かめる)
const GOLDEN_PATH = join(
  process.cwd(),
  "src/features/combo/components/testdata/combo-editor.golden.json",
);
const UPDATE = process.env.TACPENDIUM_UPDATE_GOLDEN === "1";

// ---- 外へ出したものの記録(呼ぶ順を 1 本の列で持つ) ----
type Effect = Record<string, unknown>;
let effects: Effect[] = [];

// キーの並びは外から観測できない(サーバは本文をフィールド名で読む)。⇒ キーを並べた形で記録する。
// 配列の並びはそのまま(レシピ ・タグ ・起き攻めの並びは保存される値の一部である)。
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

vi.mock("sonner", () => ({
  toast: {
    error: (...a: unknown[]) => effects.push({ ev: "toast.error", args: a }),
    success: (...a: unknown[]) => effects.push({ ev: "toast.success", args: a }),
    warning: (...a: unknown[]) => effects.push({ ev: "toast.warning", args: a }),
    info: (...a: unknown[]) => effects.push({ ev: "toast.info", args: a }),
  },
}));

// ---- API の層(fetch)----
type Reply =
  | { status: number; body?: unknown }
  | { reject: string }
  // 応答を返さずに待たせる(保存中の表示を見るため)。release() で返す。
  | { hold: true; then: { status: number; body?: unknown } };
type Route_ = Reply | ((body: unknown) => Reply);
let routes: Record<string, Route_> = {};
let held: Array<() => void> = [];

// キャラ 1 はキャラ固有状態を持ち、キャラ 2 は持たない(タブの出し入れを見る)。
const CHARS = [
  {
    id: 1,
    gameId: 1,
    code: "ryu",
    nameJa: "リュウ", // i18n-allow: データの名前(fixture)
    nameEn: "Ryu",
    customStates: JSON.stringify({
      states: [
        {
          code: "denjin_charge",
          name_ja: "電刃錬気", // i18n-allow: データの名前(fixture)
          name_en: "Denjin Charge",
          type: "flag",
          value_definition: { kind: "boolean" },
        },
      ],
    }),
  },
  { id: 2, gameId: 1, code: "ken", nameJa: "ケン", nameEn: "Ken" }, // i18n-allow: データの名前(fixture)
];
const move = (id: number, characterId: number, code: string, category: string, nameJa: string) => ({
  id,
  characterId,
  code,
  category,
  nameJa,
  nameEn: code,
  isAerial: code.startsWith("jumping_"),
  setupOnly: false,
  isDerived: false,
});
const MOVES_1 = [
  move(60, 1, "standing_light_punch", "normal", "立ち弱P"), // i18n-allow: データの名前(fixture)
  move(61, 1, "standing_medium_punch", "normal", "立ち中P"), // i18n-allow: データの名前(fixture)
  move(62, 1, "hadoken", "special", "波動拳"), // i18n-allow: データの名前(fixture)
  move(63, 1, "drive_impact", "drive_impact", "ドライブインパクト"), // i18n-allow: データの名前(fixture)
  move(64, 1, "dash_forward", "movement", "前ステップ"), // i18n-allow: データの名前(fixture)
  move(65, 1, "jump_forward", "movement", "前ジャンプ"), // i18n-allow: データの名前(fixture)
];
const MOVES_2 = [
  move(70, 2, "standing_light_punch", "normal", "立ち弱P"), // i18n-allow: データの名前(fixture)
];
const TAGS = [
  { id: 101, userId: 1, name: "使用中", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
  { id: 102, userId: 1, name: "練習中", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
  { id: 103, userId: 1, name: "頻度低下", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
  { id: 1, userId: 1, name: "対空" }, // i18n-allow: 利用者のタグ名(fixture)
];
const SETUP_SUMMARY = {
  id: 30,
  characterId: 1,
  name: "投げ後の重ね", // i18n-allow: 利用者のデータ(fixture)
  stepCount: 1,
  defaultRecipe: "立ち弱P", // i18n-allow: データの名前(fixture)
};

// 編集 ・コピーで渡す既存のコンボ。
function existing(extra: Partial<ComboDetail> = {}): ComboDetail {
  return {
    id: 7,
    characterId: 1,
    isDraft: false,
    damage: 1200,
    starterMoveId: 60,
    position: "mid_screen",
    startPositionMass: 80,
    carryDistanceMass: 20,
    opponentStance: "standing",
    hitType: "normal",
    starterMeaty: false,
    driveAvailableAtStart: 3,
    saAvailableAtStart: 1,
    driveDamage: 2.5,
    saGaugeConsumed: 0,
    driveGaugeConsumed: 1,
    knockdownAdvantage: 30,
    memo: "既存のメモ", // i18n-allow: 利用者のデータ(fixture)
    situation: JSON.stringify({ custom_states: { denjin_charge: true } }),
    okiOptions: [],
    okiVerified: false,
    affectedByGameUpdate: false,
    affectedMoves: [],
    stepCount: 2,
    defaultRecipe: "立ち弱P > 波動拳", // i18n-allow: データの名前(fixture)
    starterMoveCode: "standing_light_punch",
    version: 4,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-02T00:00:00Z",
    tags: [{ id: 1, userId: 1, name: "対空" }], // i18n-allow: 利用者のタグ名(fixture)
    steps: [
      { id: 801, stepOrder: 1, moveId: 60, moveCode: "standing_light_punch" },
      { id: 802, stepOrder: 2, moveId: 62, moveCode: "hadoken" },
    ],
    setups: [],
    ...extra,
  } as ComboDetail;
}

// 保存の応答(保存した行)。
const saved = (id: number, extra: Record<string, unknown> = {}) => ({
  ...existing(),
  id,
  version: 1,
  ...extra,
});

function baseRoutes(): Record<string, Route_> {
  return {
    "GET /api/config": { status: 200, body: { defaults: { characterId: 1, presetId: 1 } } },
    "GET /api/games/1/characters": { status: 200, body: { items: CHARS } },
    "GET /api/moves?character_id=1": { status: 200, body: { items: MOVES_1 } },
    "GET /api/moves?character_id=2": { status: 200, body: { items: MOVES_2 } },
    "GET /api/characters/1/command-index": { status: 200, body: { characterId: 1, entries: {} } },
    "GET /api/characters/2/command-index": { status: 200, body: { characterId: 2, entries: {} } },
    "GET /api/characters/1/motion-commands": { status: 200, body: { characterId: 1, commands: [] } },
    "GET /api/characters/2/motion-commands": { status: 200, body: { characterId: 2, commands: [] } },
    "GET /api/presets": { status: 200, body: [] },
    "GET /api/presets/1/aliases?character_id=1": { status: 200, body: [] },
    "GET /api/presets/1/aliases?character_id=2": { status: 200, body: [] },
    "GET /api/tags": { status: 200, body: TAGS },
    "GET /api/tags?include_usage=true": { status: 200, body: TAGS },
    "GET /api/setups?characterId=1": { status: 200, body: { items: [SETUP_SUMMARY] } },
    "GET /api/tags?category=mycombo_status": { status: 200, body: TAGS.slice(0, 3) },
    "POST /api/combos/check-duplicate": { status: 200, body: { duplicates: [], deletedDuplicates: [] } },
    "POST /api/combos": { status: 201, body: saved(50) },
    "PATCH /api/combos/7": { status: 200, body: saved(7, { version: 5 }) },
    "PUT /api/combos/7": { status: 200, body: saved(51) },
    "POST /api/combo-punishes": { status: 204 },
    "GET /api/setups/candidates?characterId=1&knockdownAdvantage=20": { status: 200, body: { items: [SETUP_SUMMARY] } },
    "POST /api/combos/50/setup-links": { status: 204 },
  };
}

function toResponse(r: { status: number; body?: unknown }): Response {
  if (r.status === 204) return new Response(null, { status: 204 });
  return new Response(r.body === undefined ? "" : JSON.stringify(r.body), {
    status: r.status,
    headers: { "Content-Type": "application/json" },
  });
}

async function fakeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === "string" ? input : input.toString();
  const method = (init?.method ?? "GET").toUpperCase();
  const body = init?.body == null ? undefined : JSON.parse(String(init.body));
  effects.push(
    body === undefined
      ? { ev: "fetch", method, url }
      : { ev: "fetch", method, url, body: sortKeys(body) },
  );
  const route = routes[`${method} ${url}`];
  if (route === undefined) {
    return toResponse({ status: 404, body: { error: { code: "not_found", message: "unrouted" } } });
  }
  const reply = typeof route === "function" ? route(body) : route;
  if ("reject" in reply) throw new TypeError(reply.reject);
  if ("hold" in reply) {
    return new Promise((resolve) => held.push(() => resolve(toResponse(reply.then))));
  }
  return toResponse(reply);
}

// ---- DOM の書き出し(className は持たない)----
const ATTRS = [
  "data-testid",
  "id",
  "type",
  "role",
  "aria-label",
  "aria-selected",
  "aria-controls",
  "aria-describedby",
  "aria-labelledby",
  "aria-pressed",
  "aria-expanded",
  "aria-checked",
  "aria-modal",
  "aria-live",
  "data-state",
  "data-seq-section",
  "data-seq-stop",
  "tabindex",
  "placeholder",
  "href",
  "hidden",
  "for",
  "lang",
  "title",
  "data-locked",
];
// Radix が振る id は描画の回数で変わる。⇒ 値を伏せる(属性が在ることだけを持つ)。
const masked = (v: string) => (/radix-|:r[0-9a-z]+:/.test(v) ? "<auto>" : v);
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
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
    const tag = el.tagName.toLowerCase();
    const parts = [tag];
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v != null) parts.push(`${a}=${JSON.stringify(masked(v))}`);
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
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLFieldSetElement) &&
      el.disabled
    ) {
      parts.push("disabled");
    }
    if (el === document.activeElement) parts.push("focused");
    // ★CSS の hidden で隠した区画(タブのパネル ・空の理由の箱)は、隠れていることだけを持ち、
    //   中身は書き出さない(className は持たないが、見えるか否かは振る舞いである)。
    //   中身は、そのパネルを開いたシナリオの手番と、保存の本文(fetch の body)で見る。
    const hiddenByClass = el.classList.contains("hidden");
    if (hiddenByClass) parts.push("css-hidden");
    const text = ownText(el);
    out.push(`${"  ".repeat(depth)}<${parts.join(" ")}>${text ? " " + text : ""}`);
    if (hiddenByClass && el.querySelector("*:focus") == null) return;
    // svg の中身(アイコン)は持たない。
    if (tag === "svg") return;
    for (const c of Array.from(el.children)) walk(c, depth + 1);
  };
  walk(root, 0);
  return out;
}

// ---- 落ち着かせ方(§5.2-5 ＋ 1 フレーム ＋ 重複検知のデバウンス)----
async function flushOnce() {
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}
async function flush() {
  await flushOnce();
  await act(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
  await flushOnce();
}
// ---- 重複検知のデバウンスの時計(揺れの直し・改善レーン 束 8b)----
// リアルタイムの重複検知は入力が落ち着いて 300ms 後に問い合わせる(useComboEditorRealtimeDuplicate の debounceMs)。
// ★本物の時計のままだと、場面の間の時間で結果が変わる——速い機械では「保存を押す」まで 300ms が経たず
//   問い合わせが出ない(golden はこの形で取ってある)が、負荷の下では途中の場面に 1 件まぎれる
//   (punish-dash-lead-drive-impact が 6 サブで赤＝followup combo-editor-golden-realtime-duplicate-flake ほか 2 行)。
// ⇒ 遅延が 300ms の timer だけを預かり、「重複検知のデバウンスを待つ」の場面(waitDebounce)でだけ走らせる。
//   golden の問い合わせはすべてその場面(と保存の側の問い合わせ)に在ることを確かめてある＝期待値は変えない。
//   ほかの遅延の timer は本物へ渡す。clearTimeout は預かった timer を列から外す(入力が変わったときの取り消し)。
// ★遅延がちょうど 300ms の timer はすべて預かる。ComboEditor の中に 300ms の timer(ライブラリを含む)を足すと、
//   その timer は「待つ」の場面まで走らなくなり golden が変わる。⇒ 300ms の timer を足すときはここを見ること(束 8b レビュー 低-6)。
const REALTIME_DEBOUNCE_MS = 300;
const heldDebounce = new Map<object, () => void>();
function holdDebounceTimers() {
  heldDebounce.clear();
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  vi.stubGlobal("setTimeout", ((fn: unknown, ms?: number, ...args: unknown[]) => {
    if (ms === REALTIME_DEBOUNCE_MS && typeof fn === "function") {
      const id = {};
      heldDebounce.set(id, () => (fn as (...a: unknown[]) => void)(...args));
      return id;
    }
    return (realSetTimeout as (...a: unknown[]) => unknown)(fn, ms, ...args);
  }) as typeof setTimeout);
  vi.stubGlobal("clearTimeout", ((id?: unknown) => {
    if (id != null && typeof id === "object" && heldDebounce.delete(id)) return;
    (realClearTimeout as (i?: unknown) => void)(id);
  }) as typeof clearTimeout);
}
// リアルタイムの重複検知(300ms のデバウンス)を走らせ切る＝預かった timer を走らせる。
async function waitDebounce() {
  await act(async () => {
    const due = [...heldDebounce.values()];
    heldDebounce.clear();
    for (const run of due) run();
  });
  await flush();
}

// 遷移を外へ出したものとして記録する(初回の表示も 1 件積む)。
function LocationProbe() {
  const loc = useLocation();
  useEffect(() => {
    effects.push({
      ev: "location",
      path: loc.pathname + loc.search,
      state: loc.state == null ? null : sortKeys(loc.state),
    });
  }, [loc.key, loc.pathname, loc.search, loc.state]);
  return null;
}

// ---- 物理入力(キーボード)の割当 ----
const KEY = {
  up: "KeyW",
  down: "KeyS",
  left: "KeyA",
  right: "KeyD",
  light_punch: "KeyU",
  medium_punch: "KeyI",
  heavy_punch: "KeyO",
  light_kick: "KeyJ",
  medium_kick: "KeyK",
  heavy_kick: "KeyL",
  delete: "Backspace",
  save: "KeyP",
  modifier: "KeyM",
} as const;
function seedKeyboardBindings() {
  let b = createEmptyBindings();
  for (const [target, code] of Object.entries(KEY)) {
    b = withBinding(b, target as KeyboardTarget, { code, label: code });
  }
  window.localStorage.setItem(KEYBOARD_BINDINGS_STORAGE_KEY, JSON.stringify(b));
}
// 押して、同時押しの窓が閉じるまで待ってから離す(本物の時計で)。
async function pressKey(code: string) {
  act(() => {
    fireEvent.keyDown(window, { code, key: code });
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, SIMULTANEOUS_PRESS_WINDOW_MS + 40));
  });
  act(() => {
    fireEvent.keyUp(window, { code, key: code });
  });
}

// ---- シナリオ ----
type Ctx = { user: ReturnType<typeof userEvent.setup> };
type Step = { label: string; run: (c: Ctx) => unknown };
type Scenario = {
  name: string;
  lang?: "ja" | "en";
  mode: "new" | "edit" | "copy";
  initial?: ComboDetail;
  initialCharacterId?: number;
  // 確定反撃サーチ等から渡る location.state。
  state?: Record<string, unknown>;
  routes?: Record<string, Route_>;
  keyboard?: boolean;
  steps: Step[];
};

const tid = (id: string) => screen.getByTestId(id);
const click = (id: string) => fireEvent.click(tid(id));
const t = (k: string, o?: Record<string, unknown>) => i18n.t(k, o) as string;
const byText = (k: string, o?: Record<string, unknown>) => screen.getByText(t(k, o));
const saveButton = () =>
  screen.getByRole("button", {
    name: new RegExp(`^(${t("common.save")}|${t("comboEditor.saving")})$`),
  });
const cancelButton = () => screen.getByRole("button", { name: t("common.cancel") });

const tab = (name: string): Step => ({
  label: `タブ ${name} を押す`,
  run: () => click(`combo-editor-tab-${name}`),
});
const addStep = (moveId: string): Step => ({
  label: `レシピに技 ${moveId} を足す`,
  run: () => {
    if (screen.queryByTestId("recipe-move-select") == null) fireEvent.click(tid("recipe-pulldown-toggle"));
    fireEvent.change(tid("recipe-move-select"), { target: { value: moveId } });
    fireEvent.click(tid("recipe-add-step"));
  },
});
const setField = (testid: string, v: string): Step => ({
  label: `${testid} を「${v}」に`,
  run: () => fireEvent.change(tid(testid), { target: { value: v } }),
});
const save: Step = { label: "保存を押す", run: () => fireEvent.click(saveButton()) };
const cancel: Step = { label: "キャンセルを押す", run: () => fireEvent.click(cancelButton()) };
const release: Step = {
  label: "待たせた応答を返す",
  run: () => {
    const h = held;
    held = [];
    for (const f of h) f();
  },
};
const debounce: Step = { label: "重複検知のデバウンスを待つ", run: () => waitDebounce() };
const guardStay: Step = {
  label: "離脱の確認で留まる",
  run: () => fireEvent.click(within(tid("unsaved-changes-dialog")).getByText(t("navigationGuard.stay"))),
};
const guardLeave: Step = {
  label: "離脱の確認で離れる",
  run: () => fireEvent.click(within(tid("unsaved-changes-dialog")).getByText(t("navigationGuard.leave"))),
};
const clickText = (k: string, o?: Record<string, unknown>): Step => ({
  label: `「${k}」を押す`,
  run: () => fireEvent.click(byText(k, o)),
});
const clickRole = (name: () => string, label: string): Step => ({
  label,
  run: () => fireEvent.click(screen.getByRole("button", { name: name() })),
});

const fillBasic: Step = {
  label: "基本の欄を埋める(ダメージ ・有利 ・始動位置 ・相手の状態 ・相手の大きさ ・メモ)",
  run: () => {
    fireEvent.change(tid("combo-editor-damage"), { target: { value: "1000" } });
    fireEvent.change(tid("combo-editor-knockdown-advantage"), { target: { value: "20" } });
    fireEvent.click(tid("combo-editor-position-mid_screen"));
    fireEvent.click(tid("combo-editor-opponent-stance-standing"));
    fireEvent.click(tid("combo-editor-opponent-size-standard"));
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "通しのメモ" } }); // i18n-allow: 利用者の入力(fixture)
  },
};
const fillAndRecipe: Step[] = [fillBasic, addStep("60"), addStep("62"), debounce];
const pickCharacter = (name: string): Step => ({
  label: `キャラを ${name} に選ぶ`,
  run: () => {
    const field = tid("combo-editor-mode").closest("div")!.parentElement!;
    fireEvent.click(within(field).getByRole("combobox"));
    fireEvent.click(screen.getByRole("option", { name }));
  },
});
const draftToggle: Step = { label: "仮登録のトグルを押す", run: () => click("combo-editor-draft-checkbox") };
const navNext: Step = {
  label: "下の群の「次」を押す",
  run: () => fireEvent.click(within(tid("combo-editor-tab-nav")).getAllByRole("button")[1]),
};
const navFirst: Step = {
  label: "下の群の先頭のボタンを押す",
  run: () => fireEvent.click(within(tid("combo-editor-tab-nav")).getAllByRole("button")[0]),
};
const navLast: Step = {
  label: "下の群の最後のボタンを押す",
  run: () => {
    const bs = within(tid("combo-editor-tab-nav")).getAllByRole("button");
    fireEvent.click(bs[bs.length - 1]);
  },
};
const navUp: Step = {
  label: "下の群で ↑ を押す",
  run: () => {
    const b = tid("combo-editor-tab-nav").querySelector<HTMLElement>('[tabindex="0"]')!;
    b.focus();
    fireEvent.keyDown(b, { key: "ArrowUp" });
  },
};

const err = (status: number, code: string, message: string, details?: unknown) => ({
  status,
  body: { error: details === undefined ? { code, message } : { code, message, details } },
});
const versionConflict = err(409, "version_conflict", "コンボが他で更新されています"); // i18n-allow: サーバの文言(fixture)
const notFound = err(404, "not_found", "コンボが見つかりません"); // i18n-allow: サーバの文言(fixture)
const dup400 = err(400, "validation_failed", "入力エラー", { // i18n-allow: サーバの文言(fixture)
  validations: {
    issues: [
      { code: "VAL-C02", severity: "error", field: "steps", message: "同じコンボが既にあります", details: { existingComboId: 9 } }, // i18n-allow: サーバの文言(fixture)
      { code: "VAL-C03", severity: "warning", field: "starterMoveId", message: "始動技と 1 手目が違います" }, // i18n-allow: サーバの文言(fixture)
    ],
  },
});
const warnValidations = {
  issues: [
    { code: "VAL-C03", severity: "warning", field: "starterMoveId", message: "始動技と 1 手目が違います" }, // i18n-allow: サーバの文言(fixture)
    { code: "VAL-X99", severity: "warning", field: "damage", message: "ダメージが大きすぎます" }, // i18n-allow: サーバの文言(fixture)
  ],
};
const saveWarnings = [
  { code: "VAL-C14", severity: "warning", message: "ゴミ箱に同じコンボ", details: { combos: [{ id: 22, memo: "捨てた方" }], totalCount: 1 } }, // i18n-allow: サーバの文言(fixture)
  { code: "VAL-X99", severity: "warning", message: "未知の警告" }, // i18n-allow: サーバの文言(fixture)
];
const trashHit = (body: unknown): Reply =>
  // 保存前のチェック(excludeComboId を持たない ・状況が空でも来る)だけでなくリアルタイムの検知も同じ URL を叩く。
  ({
    status: 200,
    body: {
      duplicates: [],
      deletedDuplicates: (body as { steps?: unknown[] }).steps?.length ? [{ id: 22, memo: "捨てた方" }, { id: 23, memo: "" }] : [], // i18n-allow: 利用者のデータ(fixture)
    },
  });
const realtimeHit: Reply = {
  status: 200,
  body: {
    duplicates: [
      {
        id: 9,
        characterId: 1,
        starterMoveId: 60,
        position: "mid_screen",
        opponentStance: "standing",
        hitType: "normal",
        opponentSize: null,
        starterMeaty: false,
        stepCount: 2,
        memo: "既に在る方", // i18n-allow: 利用者のデータ(fixture)
        damage: 900,
        tagIds: [],
      },
    ],
    deletedDuplicates: [],
  },
};

const PUNISH_STATE = {
  punishReturn: "/punish/search?character_id=1&focusOpp=900&focusStarter=60&focusLane=ground",
  punishContext: { opponentLabel: "相手の技", starterLabel: "立ち弱P" }, // i18n-allow: 画面が渡す文脈(fixture)
  punishSelfCharacterId: 1,
  opponentMoveId: 900,
  hitType: "punish_counter",
  punishGuardType: "block",
  punishLockedLead: { lane: "ground", starterMoveId: 60, starterCode: "standing_light_punch" },
};
const KA_SETUPS = [SETUP_SUMMARY, { ...SETUP_SUMMARY, id: 31, name: "" }];

const SCENARIOS: Scenario[] = [
  // ---- 新規: 初期表示 ・本物の子との結線(基本情報 ・レシピ → 保存の本文 ・遷移 ・トースト)----
  { name: "new-initial", mode: "new", steps: [] },
  { name: "new-initial-en", lang: "en", mode: "new", steps: [] },
  { name: "new-initial-character-from-url", mode: "new", initialCharacterId: 2, steps: [] },
  { name: "new-wiring-save", mode: "new", steps: [...fillAndRecipe, tab("recipe"), save] },
  { name: "new-wiring-save-en", lang: "en", mode: "new", steps: [...fillAndRecipe, save] },
  { name: "new-empty-recipe-blocked", mode: "new", steps: [fillBasic, save] },
  { name: "new-client-invalid", mode: "new", steps: [addStep("60"), save, tab("recipe")] },
  { name: "new-draft-save", mode: "new", steps: [draftToggle, addStep("60"), save] },
  {
    name: "new-saving-and-reentry",
    mode: "new",
    routes: { "POST /api/combos": { hold: true, then: { status: 201, body: saved(50) } } },
    steps: [...fillAndRecipe, save, save, release],
  },
  {
    name: "new-save-warning-stay",
    mode: "new",
    routes: { "POST /api/combos": { status: 201, body: saved(50, { validations: warnValidations }) } },
    steps: [...fillAndRecipe, save, clickText("comboEditor.warningDialog.stay")],
  },
  {
    name: "new-save-warning-proceed",
    mode: "new",
    routes: { "POST /api/combos": { status: 201, body: saved(50, { validations: warnValidations }) } },
    steps: [
      ...fillAndRecipe,
      save,
      clickRole(() => t("comboEditor.warningDialog.proceed", { target: t("comboEditor.navigateTarget.list") }), "警告ダイアログで進む"),
    ],
  },
  {
    name: "new-save-warning-en",
    lang: "en",
    mode: "new",
    routes: { "POST /api/combos": { status: 201, body: saved(50, { validations: warnValidations }) } },
    steps: [...fillAndRecipe, save],
  },
  {
    name: "new-save-warnings-toast",
    mode: "new",
    routes: { "POST /api/combos": { status: 201, body: saved(50, { warnings: saveWarnings }) } },
    steps: [...fillAndRecipe, save],
  },
  {
    name: "new-save-no-id",
    mode: "new",
    routes: { "POST /api/combos": { status: 201, body: { ...saved(50), id: 0 } } },
    steps: [...fillAndRecipe, save],
  },
  // ---- 拒否の見せ方 ----
  {
    name: "new-validation-400-duplicate",
    mode: "new",
    routes: { "POST /api/combos": dup400 },
    steps: [...fillAndRecipe, save, clickRole(() => t("common.close"), "重複のダイアログを閉じる")],
  },
  {
    name: "new-validation-400-fields",
    mode: "new",
    routes: {
      "POST /api/combos": err(400, "validation_failed", "入力エラー", { // i18n-allow: サーバの文言(fixture)
        validations: {
          issues: [
            { code: "VAL-D01", severity: "error", field: "steps[1].moveId", message: "技がありません" }, // i18n-allow: サーバの文言(fixture)
            { code: "VAL-S02", severity: "error", field: "setups[0].steps", message: "レシピが空です" }, // i18n-allow: サーバの文言(fixture)
            { code: "VAL-X99", severity: "error", field: "unknownField", message: "知らない欄" }, // i18n-allow: サーバの文言(fixture)
          ],
        },
      }),
    },
    steps: [...fillAndRecipe, save, tab("recipe")],
  },
  {
    name: "new-save-response-without-character",
    mode: "new",
    routes: { "POST /api/combos": { status: 201, body: { ...saved(50), characterId: undefined } } },
    steps: [...fillAndRecipe, save],
  },
  {
    name: "new-network-error",
    mode: "new",
    routes: { "POST /api/combos": { reject: "Failed to fetch" } },
    steps: [...fillAndRecipe, save],
  },
  {
    name: "new-server-error",
    mode: "new",
    routes: { "POST /api/combos": err(500, "internal_error", "サーバの誤り") }, // i18n-allow: サーバの文言(fixture)
    steps: [...fillAndRecipe, save],
  },
  // ---- セットプレイ(同時登録 ・既存の紐付け)----
  {
    name: "new-link-existing-setup",
    mode: "new",
    steps: [
      ...fillAndRecipe,
      tab("recipe"),
      clickRole(() => t("comboEditor.setupSection.linkExisting"), "既存のセットプレイを紐付けるを押す"),
      { label: "候補の 1 件目を選ぶ", run: () => fireEvent.click(within(screen.getByRole("dialog")).getAllByRole("button")[0]) },
      save,
    ],
  },
  {
    name: "new-link-existing-setup-fails",
    mode: "new",
    routes: { "POST /api/combos/50/setup-links": err(500, "internal_error", "x") },
    steps: [
      ...fillAndRecipe,
      clickRole(() => t("comboEditor.setupSection.linkExisting"), "既存のセットプレイを紐付けるを押す"),
      { label: "候補の 1 件目を選ぶ", run: () => fireEvent.click(within(screen.getByRole("dialog")).getAllByRole("button")[0]) },
      clickRole(() => t("comboEditor.setupSection.unlink"), "紐付けを外す"),
      clickRole(() => t("comboEditor.setupSection.linkExisting"), "もう一度紐付けるを押す"),
      { label: "候補の 1 件目を選ぶ", run: () => fireEvent.click(within(screen.getByRole("dialog")).getAllByRole("button")[0]) },
      save,
    ],
  },
  {
    name: "new-add-setup-and-cancel",
    mode: "new",
    steps: [addStep("60"), tab("recipe"), clickRole(() => t("comboEditor.setupSection.add"), "セットプレイを追加を押す"), cancel, guardLeave],
  },
  {
    name: "new-add-setup-save",
    mode: "new",
    steps: [...fillAndRecipe, clickRole(() => t("comboEditor.setupSection.add"), "セットプレイを追加を押す"), save],
  },
  // ---- 保存前の重複(ゴミ箱)----
  {
    name: "new-trash-restore",
    mode: "new",
    routes: {
      "POST /api/combos/check-duplicate": trashHit,
      "POST /api/combos/22/restore": { status: 200, body: { ...saved(22), warnings: [] } },
    },
    steps: [...fillAndRecipe, save, { label: "1 件目を選ぶ", run: () => click("pre-save-duplicate-option-22") }, { label: "復元を押す", run: () => click("pre-save-duplicate-restore") }],
  },
  {
    name: "new-trash-restore-warnings",
    mode: "new",
    routes: {
      "POST /api/combos/check-duplicate": trashHit,
      "POST /api/combos/23/restore": {
        status: 200,
        // 応答に id が無いときは選んだ候補の id で詳細へ行く。
        body: { ...saved(23), id: undefined, warnings: [{ code: "VAL-R03", severity: "warning", message: "生きた側と並びます", details: { combos: [{ id: 9, memo: "" }] } }] }, // i18n-allow: サーバの文言(fixture)
      },
    },
    steps: [...fillAndRecipe, save, { label: "2 件目を選ぶ", run: () => click("pre-save-duplicate-option-23") }, { label: "復元を押す", run: () => click("pre-save-duplicate-restore") }],
  },
  {
    name: "new-trash-restore-failed-then-cancel",
    mode: "new",
    routes: {
      "POST /api/combos/check-duplicate": trashHit,
      "POST /api/combos/22/restore": err(500, "internal_error", "x"),
    },
    steps: [
      ...fillAndRecipe,
      save,
      { label: "1 件目を選ぶ", run: () => click("pre-save-duplicate-option-22") },
      { label: "復元を押す", run: () => click("pre-save-duplicate-restore") },
      { label: "キャンセルを押す", run: () => click("pre-save-duplicate-cancel") },
    ],
  },
  {
    name: "new-trash-create-new",
    mode: "new",
    routes: {
      "POST /api/combos/check-duplicate": trashHit,
      "POST /api/combos": { status: 201, body: saved(50, { warnings: saveWarnings }) },
    },
    steps: [...fillAndRecipe, save, { label: "新しく作るを押す", run: () => click("pre-save-duplicate-create-new") }],
  },
  {
    name: "new-trash-create-new-no-warnings",
    mode: "new",
    routes: { "POST /api/combos/check-duplicate": trashHit },
    steps: [...fillAndRecipe, save, { label: "新しく作るを押す", run: () => click("pre-save-duplicate-create-new") }],
  },
  {
    name: "new-trash-check-fails",
    mode: "new",
    routes: { "POST /api/combos/check-duplicate": err(500, "internal_error", "x") },
    steps: [...fillAndRecipe, save],
  },
  { name: "new-realtime-duplicate", mode: "new", routes: { "POST /api/combos/check-duplicate": realtimeHit }, steps: [...fillAndRecipe] },
  // ---- キャラの切替 ・タブ ----
  { name: "new-character-change-clean", mode: "new", steps: [pickCharacter("リュウ"), pickCharacter("ケン"), pickCharacter("リュウ")] }, // i18n-allow: データの名前(fixture)
  {
    name: "new-character-change-dirty-confirm",
    mode: "new",
    steps: [addStep("60"), fillBasic, pickCharacter("ケン"), clickRole(() => t("comboEditor.characterChange.confirm"), "キャラ変更を確定する")], // i18n-allow: データの名前(fixture)
  },
  {
    name: "new-character-change-dirty-cancel",
    mode: "new",
    steps: [addStep("60"), pickCharacter("ケン"), clickRole(() => t("common.cancel"), "キャラ変更を取り消す")], // i18n-allow: データの名前(fixture)
  },
  {
    name: "tabs-and-nav",
    mode: "new",
    steps: [
      tab("customStates"),
      tab("oki"),
      tab("links"),
      {
        label: "リンクの最後の欄で Enter(順送りの終わり → 下の群へ)",
        run: () => {
          const el = tid("combo-editor-image-path");
          el.focus();
          fireEvent.keyDown(el, { key: "Enter" });
        },
      },
      tab("basic"),
      navUp,
      navNext,
      navNext,
      navUp,
      navFirst,
      navLast,
    ],
  },
  // ---- 離脱ガード ----
  { name: "guard-new-clean-cancel", mode: "new", steps: [cancel] },
  { name: "guard-new-dirty-cancel", mode: "new", steps: [fillBasic, cancel, guardStay, cancel, guardLeave] },
  { name: "guard-new-after-save", mode: "new", steps: [...fillAndRecipe, save] },
  // ---- 確定反撃サーチからの登録(location.state)----
  { name: "punish-initial-ground-lead", mode: "new", state: PUNISH_STATE, steps: [cancel] },
  { name: "punish-adopt-success", mode: "new", state: PUNISH_STATE, steps: [fillBasic, addStep("62"), debounce, save] },
  { name: "punish-adopt-success-en", lang: "en", mode: "new", state: PUNISH_STATE, steps: [fillBasic, save] },
  {
    name: "punish-dash-lead-drive-impact",
    mode: "new",
    state: {
      ...PUNISH_STATE,
      punishContext: { opponentLabel: "相手の技" }, // i18n-allow: 画面が渡す文脈(fixture)
      punishLockedLead: { lane: "dash", starterMoveId: 63, starterCode: "drive_impact" },
    },
    routes: { "POST /api/combos": { status: 201, body: saved(50, { validations: warnValidations }) } },
    steps: [fillBasic, tab("recipe"), { label: "ステップ削除のボタンで固定の手を削る(拒まれる)", run: () => click("recipe-system-delete") }, save],
  },
  {
    name: "punish-character-mismatch",
    mode: "new",
    state: PUNISH_STATE,
    routes: { "POST /api/combos": { status: 201, body: saved(50, { characterId: 2 }) } },
    steps: [fillBasic, save],
  },
  {
    name: "punish-adopt-fails",
    mode: "new",
    state: PUNISH_STATE,
    routes: { "POST /api/combo-punishes": err(400, "validation_failed", "x") },
    steps: [fillBasic, save],
  },
  {
    name: "punish-not-pc-hit-type",
    mode: "new",
    state: { ...PUNISH_STATE, hitType: "normal" },
    steps: [fillBasic, addStep("60"), save],
  },
  {
    // 保存前の 2 つの門(入力の検証 ・PC 版の区分)の両方に当たる入力(門の順が出る)。
    name: "punish-not-pc-hit-type-and-invalid",
    mode: "new",
    state: { ...PUNISH_STATE, hitType: "normal" },
    steps: [addStep("60"), save],
  },
  {
    // 保存の後の 3 段(保存後の警告 ・既存のセットプレイの紐付け ・確定反撃の採用)がすべて走る入力(段の順が出る)。
    name: "punish-adopt-with-linked-setup-and-warnings",
    mode: "new",
    state: PUNISH_STATE,
    routes: { "POST /api/combos": { status: 201, body: saved(50, { warnings: saveWarnings }) } },
    steps: [
      fillBasic,
      clickRole(() => t("comboEditor.setupSection.linkExisting"), "既存のセットプレイを紐付けるを押す"),
      { label: "候補の 1 件目を選ぶ", run: () => fireEvent.click(within(screen.getByRole("dialog")).getAllByRole("button")[0]) },
      save,
    ],
  },
  {
    name: "punish-just-parry-tab-unknown-lead",
    mode: "new",
    state: { ...PUNISH_STATE, hitType: "just_parry_punish_counter", punishGuardType: "just_parry", punishLockedLead: { lane: "air" } },
    steps: [fillBasic, addStep("63"), save],
  },
  {
    name: "punish-context-without-adopt",
    mode: "new",
    state: { punishReturn: "/punish/search?x=1", punishContext: { opponentLabel: "相手の技" } }, // i18n-allow: 画面が渡す文脈(fixture)
    steps: [...fillAndRecipe, save],
  },
  {
    name: "return-to-origin",
    mode: "new",
    state: { returnTo: "/game-updates/3/affected" },
    steps: [...fillAndRecipe, save],
  },
  { name: "return-to-origin-cancel", mode: "new", state: { returnTo: "/game-updates/3/affected" }, steps: [cancel] },
  // ---- 編集 ----
  { name: "edit-initial", mode: "edit", initial: existing(), steps: [] },
  { name: "edit-initial-en", lang: "en", mode: "edit", initial: existing(), steps: [tab("customStates")] },
  {
    name: "edit-patch",
    mode: "edit",
    initial: existing(),
    steps: [setField("combo-editor-memo", "直したメモ"), debounce, save], // i18n-allow: 利用者の入力(fixture)
  },
  {
    name: "edit-put-confirm",
    mode: "edit",
    initial: existing(),
    steps: [{ label: "始動位置を変える", run: () => click("combo-editor-position-corner_self") }, save, clickRole(() => t("comboEditor.putConfirm.confirm"), "PUT の確認で進む")],
  },
  {
    name: "edit-put-cancel",
    mode: "edit",
    initial: existing(),
    steps: [addStep("61"), save, clickRole(() => t("common.cancel"), "PUT の確認を取り消す")],
  },
  {
    name: "edit-knockdown-carry",
    mode: "edit",
    initial: existing({ setups: KA_SETUPS as never }),
    steps: [setField("combo-editor-knockdown-advantage", "25"), save, clickRole(() => t("comboEditor.knockdownCarry.confirm"), "引き継ぎの確認で進む")],
  },
  {
    name: "edit-knockdown-carry-then-put",
    mode: "edit",
    initial: existing({ setups: KA_SETUPS as never }),
    steps: [
      setField("combo-editor-knockdown-advantage", "25"),
      { label: "始動位置を変える", run: () => click("combo-editor-position-corner_self") },
      save,
      clickRole(() => t("comboEditor.knockdownCarry.confirm"), "引き継ぎの確認で進む"),
      clickRole(() => t("comboEditor.putConfirm.confirm"), "PUT の確認で進む"),
    ],
  },
  {
    name: "edit-implicit-carry",
    mode: "edit",
    initial: existing({ setups: KA_SETUPS as never }),
    steps: [{ label: "始動位置を変える", run: () => click("combo-editor-position-corner_self") }, save, clickRole(() => t("comboEditor.putConfirm.confirm"), "PUT の確認で進む")],
  },
  {
    name: "edit-conflict-version-reload",
    mode: "edit",
    initial: existing(),
    routes: { "PATCH /api/combos/7": versionConflict },
    steps: [
      setField("combo-editor-memo", "書きかけ"), // i18n-allow: 利用者の入力(fixture)
      save,
      { label: "読み込み直すを押す", run: () => click("conflict-dialog-reload") },
      { label: "2 段目で読み込み直す", run: () => fireEvent.click(within(tid("conflict-dialog-reload-confirm")).getAllByRole("button").slice(-1)[0]) },
    ],
  },
  {
    name: "edit-conflict-version-close",
    mode: "edit",
    initial: existing(),
    routes: { "PATCH /api/combos/7": versionConflict },
    steps: [setField("combo-editor-memo", "書きかけ"), save, { label: "閉じる", run: () => click("conflict-dialog-close") }], // i18n-allow: 利用者の入力(fixture)
  },
  {
    name: "edit-conflict-version-en",
    lang: "en",
    mode: "edit",
    initial: existing(),
    routes: { "PATCH /api/combos/7": versionConflict },
    steps: [setField("combo-editor-memo", "x"), save],
  },
  {
    name: "edit-conflict-notfound-save-as-new",
    mode: "edit",
    initial: existing(),
    routes: { "PUT /api/combos/7": notFound },
    steps: [
      addStep("61"),
      save,
      clickRole(() => t("comboEditor.putConfirm.confirm"), "PUT の確認で進む"),
      { label: "新しく登録するを押す", run: () => click("conflict-dialog-save-as-new") },
      { label: "2 段目で新しく登録する", run: () => fireEvent.click(within(tid("conflict-dialog-save-as-new-confirm")).getAllByRole("button").slice(-1)[0]) },
    ],
  },
  {
    name: "edit-conflict-notfound-go-to-list",
    mode: "edit",
    initial: existing(),
    routes: { "PATCH /api/combos/7": notFound },
    steps: [
      setField("combo-editor-memo", "x"),
      save,
      { label: "一覧へを押す", run: () => click("conflict-dialog-go-to-list") },
      { label: "2 段目で一覧へ", run: () => fireEvent.click(within(tid("conflict-dialog-go-to-list-confirm")).getAllByRole("button").slice(-1)[0]) },
    ],
  },
  {
    name: "edit-draft-promote",
    mode: "edit",
    initial: existing({ isDraft: true }),
    steps: [clickRole(() => t("comboEditor.promoteToFinal"), "本登録にするを押す"), clickRole(() => t("common.confirm"), "確認で進む")],
  },
  {
    name: "edit-save-warning",
    mode: "edit",
    initial: existing(),
    routes: { "PATCH /api/combos/7": { status: 200, body: saved(7, { version: 5, validations: warnValidations }) } },
    steps: [
      setField("combo-editor-memo", "x"),
      save,
      clickRole(() => t("comboEditor.warningDialog.proceed", { target: t("comboEditor.navigateTarget.detail") }), "警告ダイアログで進む"),
    ],
  },
  {
    name: "edit-realtime-duplicate",
    mode: "edit",
    initial: existing({ opponentSize: "standard" }),
    routes: { "POST /api/combos/check-duplicate": realtimeHit },
    steps: [debounce],
  },
  {
    name: "edit-put-no-setups-key",
    mode: "edit",
    initial: existing({ setups: undefined }),
    steps: [addStep("61"), save, clickRole(() => t("comboEditor.putConfirm.confirm"), "PUT の確認で進む")],
  },
  {
    name: "edit-knockdown-cancel",
    mode: "edit",
    initial: existing({ setups: KA_SETUPS as never }),
    steps: [
      setField("combo-editor-knockdown-advantage", "25"),
      save,
      { label: "引き継ぎの確認を取り消す", run: () => fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: t("common.cancel") })) },
    ],
  },
  { name: "guard-edit-dirty-cancel", mode: "edit", initial: existing(), steps: [setField("combo-editor-damage", "1300"), cancel, guardLeave] },
  // ---- コピー ----
  { name: "copy-save", mode: "copy", initial: existing(), steps: [debounce, save] },
  {
    name: "copy-character-change-confirm",
    mode: "copy",
    initial: existing(),
    steps: [pickCharacter("ケン"), clickRole(() => t("comboEditor.characterChange.confirm"), "キャラ変更を確定する")], // i18n-allow: データの名前(fixture)
  },
  {
    name: "copy-step-without-move",
    mode: "copy",
    initial: existing({
      opponentSize: "standard",
      steps: [
        { id: 801, stepOrder: 1, moveId: 60, moveCode: "standing_light_punch" },
        { id: 803, stepOrder: 2, modifiers: { notes: "溜め" } }, // i18n-allow: 利用者のデータ(fixture)
      ] as never,
    }),
    steps: [debounce, save],
  },
  // ---- 物理入力(キーボード)→ レシピ → 保存の通し ----
  {
    name: "physical-keyboard-recipe-and-save",
    mode: "new",
    keyboard: true,
    steps: [
      fillBasic,
      tab("recipe"),
      { label: "キーボードで弱 P", run: () => pressKey(KEY.light_punch) },
      { label: "キーボードで中 P", run: () => pressKey(KEY.medium_punch) },
      debounce,
      { label: "キーボードの保存のキー", run: () => pressKey(KEY.save) },
    ],
  },
  {
    name: "physical-keyboard-save-blocked",
    mode: "new",
    keyboard: true,
    steps: [tab("recipe"), { label: "キーボードの保存のキー(レシピ 0 本)", run: () => pressKey(KEY.save) }],
  },
  // ---- ネイティブのキーボード操作(本部品は独自のキー処理を持たない。群の ↑ は EditorTabNav の処理)----
  {
    name: "keyboard-native-user-event",
    mode: "new",
    steps: [
      {
        label: "ダメージの欄をクリックして打つ",
        run: async (c) => {
          await c.user.click(tid("combo-editor-damage"));
          await c.user.keyboard("1500");
        },
      },
      { label: "Tab で次の欄へ", run: (c) => c.user.tab() },
      { label: "打つ", run: (c) => c.user.keyboard("10") },
    ],
  },
];

type Frame = { step: string; dom: string[]; effects: Effect[] };

let consoleErrors: string[] = [];
const realLocation = window.location;

function Editor({ s }: { s: Scenario }) {
  return (
    <ComboEditor
      mode={s.mode}
      initial={s.initial}
      initialCharacterId={s.initialCharacterId}
      modeLabel="MODE"
    />
  );
}

async function runScenario(s: Scenario): Promise<Frame[]> {
  effects = [];
  held = [];
  routes = { ...baseRoutes(), ...(s.routes ?? {}) };
  await i18n.changeLanguage(s.lang ?? "ja");
  if (s.keyboard) seedKeyboardBindings();
  // ★本番と同じ BrowserRouter で描く(離脱ガードは window.history に番人を積み、history.go で戻る)。
  //   ⇒ 履歴はシナリオの先頭で積み直す。state は react-router の形(usr)で載せる。
  const editorPath = s.mode === "edit" ? "/combos/7/edit" : "/combos/new";
  window.history.replaceState(null, "", "/origin");
  window.history.pushState(
    { usr: s.state ?? null, key: "golden", idx: 1 },
    "",
    editorPath,
  );

  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const origInvalidate = qc.invalidateQueries.bind(qc);
  qc.invalidateQueries = ((filters?: { queryKey?: unknown }, ...rest: unknown[]) => {
    effects.push({ ev: "invalidateQueries", queryKey: filters?.queryKey });
    return (origInvalidate as (...a: unknown[]) => Promise<void>)(filters, ...rest);
  }) as typeof qc.invalidateQueries;

  // ★遷移は history の呼び出しとして同期で記録する(location の記録は描画の後の effect で積まれるため、
  //   トーストとの前後を見られない)。state は react-router の乱数のキーを持つので、離脱ガードの
  //   番人かどうかと、渡した state(usr)だけを記録する。
  const H = window.history;
  const orig = { pushState: H.pushState, replaceState: H.replaceState, go: H.go, back: H.back };
  const isSentinel = (st: unknown) =>
    st != null && typeof st === "object" && "__tacpendiumNavigationGuardSentinel" in st;
  const usrOf = (st: unknown) =>
    st != null && typeof st === "object" && "usr" in st ? sortKeys((st as { usr: unknown }).usr) : null;
  H.pushState = function (st: unknown, unused: string, url?: string | URL | null) {
    effects.push({ ev: "history.pushState", url: url == null ? null : String(url), sentinel: isSentinel(st), usr: usrOf(st) });
    return orig.pushState.call(H, st, unused, url);
  };
  H.replaceState = function (st: unknown, unused: string, url?: string | URL | null) {
    effects.push({ ev: "history.replaceState", url: url == null ? null : String(url), sentinel: isSentinel(st), usr: usrOf(st) });
    return orig.replaceState.call(H, st, unused, url);
  };
  H.go = function (delta?: number) {
    effects.push({ ev: "history.go", delta });
    return orig.go.call(H, delta);
  };

  const user = userEvent.setup();
  const { unmount } = render(
    <QueryClientProvider client={qc}>
      <PhysicalInputProvider>
        <BrowserRouter useTransitions={false}>
          <NavigationGuardProvider>
            <LocationProbe />
            <Routes>
              <Route path={editorPath} element={<Editor s={s} />} />
              <Route path="*" element={<p data-testid="probe-elsewhere">elsewhere</p>} />
            </Routes>
          </NavigationGuardProvider>
        </BrowserRouter>
      </PhysicalInputProvider>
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
  // ★離脱ガードは外れるときに番人を history.go で下ろす。popstate は非同期に来るため、
  //   次のシナリオへ持ち越さないよう、ここで落ち着かせてから history を戻す。
  await flush();
  H.pushState = orig.pushState;
  H.replaceState = orig.replaceState;
  H.go = orig.go;
  qc.clear();
  return frames;
}

const actual: Record<string, Frame[]> = {};
const expected: Record<string, Frame[]> | null = UPDATE
  ? null
  : (JSON.parse(readFileSync(GOLDEN_PATH, "utf8")) as Record<string, Frame[]>);

beforeAll(() => {
  // 「読み込み直す」の実処理を外へ出したものとして記録する(jsdom は再読み込みを実装していない)。
  Object.defineProperty(window, "location", {
    configurable: true,
    value: new Proxy(
      {},
      {
        get(_t, p) {
          if (p === "reload") return () => effects.push({ ev: "location.reload" });
          const v = Reflect.get(realLocation, p) as unknown;
          return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(realLocation) : v;
        },
      },
    ),
  });
});

beforeEach(() => {
  try {
    window.localStorage.clear();
    window.sessionStorage.clear();
  } catch {
    // 読めない環境では何もしない
  }
  vi.stubGlobal("fetch", fakeFetch);
  holdDebounceTimers();
  vi.spyOn(window, "scrollTo").mockImplementation(((...a: unknown[]) => {
    effects.push({ ev: "window.scrollTo", args: a });
  }) as typeof window.scrollTo);
  consoleErrors = [];
  vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => {
    consoleErrors.push(a.map(String).join(" "));
  });
  vi.spyOn(console, "warn").mockImplementation((...a: unknown[]) => {
    const message = String(a[0]);
    // ★M70-01: react-router 6 の「Future Flag Warning」(プロセスで 1 回だけ出る開発時の告知)の読み飛ばしは外した。
    //   7 系はこの告知を出さない。⇒ console.warn は 1 つも読み飛ばさずに積む。
    effects.push({ ev: "console.warn", message });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(async () => {
  Object.defineProperty(window, "location", { configurable: true, value: realLocation });
  await i18n.changeLanguage("ja");
  if (UPDATE) {
    mkdirSync(dirname(GOLDEN_PATH), { recursive: true });
    writeFileSync(GOLDEN_PATH, JSON.stringify(actual, null, 1) + "\n");
  }
});

describe("ComboEditor golden(描画と外へ出したものの全体)", () => {
  it("期待値のシナリオの集合が同じ", () => {
    if (UPDATE) return;
    expect(Object.keys(expected!).sort()).toEqual(SCENARIOS.map((s) => s.name).sort());
  });

  for (const s of SCENARIOS) {
    it(s.name, async () => {
      const frames = await runScenario(s);
      actual[s.name] = frames;
      // React の警告(act の外の更新 ・key の重なり等)を出さないこと。
      expect(consoleErrors).toEqual([]);
      if (!UPDATE) expect(frames).toEqual(expected![s.name]);
    });
  }
});
