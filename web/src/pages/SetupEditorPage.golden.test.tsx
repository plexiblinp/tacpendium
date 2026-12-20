import { useEffect } from "react";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { NavigationGuardProvider } from "@/features/navigation-guard/NavigationGuardProvider";
import i18n from "@/lib/i18n";

import { SetupEditorPage } from "./SetupEditorPage";

// 出力全体を凍結する golden(段 0)。シナリオ(操作の列)ごとに、各手番の後の
//   (a) 描画の結果(document.body の要素の木。タグ ・testid ・状態の属性 ・入力の値 ・disabled ・
//       focus ・自身の文言。className は持たない)
//   (b) 外へ出したもの(fetch ・トースト ・遷移 ・読み込み直し ・キャッシュの無効化 ・console.warn)を
//       1 本の列に呼ぶ順で
// を JSON の期待値と丸ごと比べる。
//
// ★差し替えるのは API の層(グローバルの fetch)だけである。子の部品(基本情報の欄 ・レシピの入力 ・
//   成立条件の欄 ・2 つのダイアログ)・フック ・i18n ・離脱ガードの provider ・router は本物を使う。
//
// 期待値の更新: cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/pages/SetupEditorPage.golden.test.tsx
//   (意図して振る舞いを変えたときだけ。差分を読み、変えたい所だけが変わったことを確かめる)
const GOLDEN_PATH = join(process.cwd(), "src/pages/testdata/setup-editor-page.golden.json");
const UPDATE = process.env.TACPENDIUM_UPDATE_GOLDEN === "1";

// ---- 外へ出したものの記録(呼ぶ順を 1 本の列で持つ) ----
type Effect = Record<string, unknown>;
let effects: Effect[] = [];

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

const CHAR = {
  id: 1,
  gameId: 1,
  code: "ryu",
  nameJa: "リュウ",
  nameEn: "Ryu",
};
const MOVES = [
  { id: 60, characterId: 1, code: "standing_light_punch", category: "normal", nameJa: "立ち弱P" },
  { id: 61, characterId: 1, code: "hadoken", category: "special", nameJa: "波動拳" },
];
const COMBO = { id: 5, characterId: 1, memo: "親コンボ" };
const setup = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  characterId: 1,
  name: `既存のセットプレイ ${id}`,
  description: "説明あり",
  stepCount: 1,
  version: 7,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-02T00:00:00Z",
  steps: [{ id: 900 + id, stepOrder: 1, moveId: 60, moveCode: "standing_light_punch", modifiers: null }],
  defaultRecipe: "立ち弱P",
  parentComboIds: [5, 6],
  ...extra,
});

function baseRoutes(): Record<string, Route_> {
  return {
    "GET /api/combos/5": { status: 200, body: COMBO },
    "GET /api/setups/30": { status: 200, body: setup(30) },
    "GET /api/setups/31": { status: 200, body: setup(31, { parentComboIds: [] }) },
    "GET /api/setups/40": {
      status: 200,
      body: setup(40, { name: "コピー元", description: null, steps: [
        { id: 1, stepOrder: 1, moveId: 61, moveCode: "hadoken", modifiers: null },
        { id: 2, stepOrder: 2, moveId: 60, moveCode: "standing_light_punch", modifiers: { notes: "遅らせ" } },
      ] }),
    },
    // 名前 ・説明 ・技の無い行(読み込みの ?? の右の腕)。
    "GET /api/setups/33": {
      status: 200,
      body: setup(33, { name: null, description: null, steps: [{ id: 3, stepOrder: 1, moveId: null, moveCode: null }] }),
    },
    "GET /api/setups/32": { status: 500, body: { error: { code: "internal_error", message: "x" } } },
    "GET /api/games/1/characters": { status: 200, body: { items: [CHAR] } },
    "GET /api/moves?character_id=1": { status: 200, body: { items: MOVES } },
    "GET /api/characters/1/command-index": { status: 200, body: { characterId: 1, entries: {} } },
    "GET /api/characters/1/motion-commands": { status: 200, body: { characterId: 1, commands: [] } },
    "GET /api/presets": { status: 200, body: [] },
    "GET /api/config": { status: 200, body: { defaults: { characterId: 1, presetId: 1 } } },
    "GET /api/presets/1/aliases?character_id=1": { status: 200, body: [] },
    "POST /api/combos/5/setups/check-duplicate": {
      status: 200,
      body: { duplicates: [], deletedDuplicates: [] },
    },
    "POST /api/combos/5/setups": { status: 200, body: setup(50) },
    "PATCH /api/setups/30": { status: 200, body: setup(30, { version: 8 }) },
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
  effects.push(body === undefined ? { ev: "fetch", method, url } : { ev: "fetch", method, url, body });
  const route = routes[`${method} ${url}`];
  if (route === undefined) return toResponse({ status: 404, body: { error: { code: "not_found", message: "unrouted" } } });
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
  "type",
  "role",
  "aria-label",
  "aria-pressed",
  "aria-expanded",
  "aria-checked",
  "data-state",
  "placeholder",
  "href",
  "hidden",
  "for",
  "lang",
  "data-page-width",
  "data-locked",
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
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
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
        el instanceof HTMLTextAreaElement ||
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

// ---- 落ち着かせ方(§5.2-5)----
async function flush() {
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

// 遷移を外へ出したものとして記録する(初回の表示も 1 件積む)。
function LocationProbe() {
  const loc = useLocation();
  useEffect(() => {
    effects.push({ ev: "location", path: loc.pathname + loc.search });
  }, [loc.key, loc.pathname, loc.search]);
  return null;
}

// ---- シナリオ ----
type Ctx = { user: ReturnType<typeof userEvent.setup> };
type Step = { label: string; run: (c: Ctx) => unknown };
type Scenario = {
  name: string;
  lang?: "ja" | "en";
  // 履歴(window.history へ積む)。最後の 1 件から始める。
  entries: string[];
  routes?: Record<string, Route_>;
  steps: Step[];
};

const tid = (id: string) => screen.getByTestId(id);
const click = (id: string) => fireEvent.click(tid(id));
const t = (k: string, o?: Record<string, unknown>) => i18n.t(k, o) as string;
const nameInput = () => screen.getByPlaceholderText(t("setup.basicInfo.namePlaceholder"));
const descInput = () => screen.getByPlaceholderText(t("setup.basicInfo.descriptionPlaceholder"));
const saveButton = () =>
  screen.getByRole("button", { name: new RegExp(`^(${t("setup.editor.save")}|${t("setup.editor.saving")})$`) });
const cancelButtons = () => [
  screen.getByText(t("setup.editor.backCancel")),
  screen.getByRole("button", { name: t("setup.editor.cancel") }),
];

const typeName = (v: string): Step => ({
  label: `名前を「${v}」に`,
  run: () => fireEvent.change(nameInput(), { target: { value: v } }),
});
const typeDesc = (v: string): Step => ({
  label: `説明を「${v}」に`,
  run: () => fireEvent.change(descInput(), { target: { value: v } }),
});
const addStep = (moveId: string): Step => ({
  label: `レシピに技 ${moveId} を足す`,
  run: () => {
    if (screen.queryByTestId("recipe-move-select") == null) fireEvent.click(tid("recipe-pulldown-toggle"));
    fireEvent.change(tid("recipe-move-select"), { target: { value: moveId } });
    fireEvent.click(tid("recipe-add-step"));
  },
});
const save: Step = { label: "保存を押す", run: () => fireEvent.click(saveButton()) };
const checkFirstCondition: Step = {
  label: "成立条件の先頭のセルを入れる",
  run: () => {
    const field = tid("setup-editor-confirmed");
    const box = field.querySelector('input[type="checkbox"], button[role="checkbox"]') as HTMLElement;
    fireEvent.click(box);
  },
};
const release: Step = {
  label: "待たせた応答を返す",
  run: () => {
    const h = held;
    held = [];
    for (const f of h) f();
  },
};
const cancelTop: Step = { label: "上のキャンセルを押す", run: () => fireEvent.click(cancelButtons()[0]) };
const cancelBottom: Step = { label: "下のキャンセルを押す", run: () => fireEvent.click(cancelButtons()[1]) };
const guardStay: Step = {
  label: "確認で留まる",
  run: () => fireEvent.click(within(tid("unsaved-changes-dialog")).getByText(t("navigationGuard.stay"))),
};
const guardLeave: Step = {
  label: "確認で離れる",
  run: () => fireEvent.click(within(tid("unsaved-changes-dialog")).getByText(t("navigationGuard.leave"))),
};

const NEW = ["/combos/5", "/combos/5/setups/new"];
const EDIT = ["/combos/5", "/setups/30"];
const err = (status: number, code: string, message: string, details?: unknown) => ({
  status,
  body: { error: details === undefined ? { code, message } : { code, message, details } },
});
const versionConflict = err(409, "version_conflict", "セットプレイが他で更新されています");
const dupSetup = (id?: number) =>
  err(409, "duplicate_setup", "同一レシピのセットプレイが既にこのコンボに紐付いています", id === undefined ? undefined : { existingSetupId: id });
const validation400 = err(400, "validation_failed", "入力エラー", {
  validations: {
    issues: [{ code: "VAL-S02", severity: "error", field: "steps", message: "レシピが空です" }],
  },
});
const ONE_DELETED = { duplicates: [], deletedDuplicates: [{ id: 22, name: "投げ後の重ね" }] };
const TWO_DELETED = {
  duplicates: [{ id: 23, name: "生きている側" }],
  deletedDuplicates: [
    { id: 22, name: "投げ後の重ね" },
    { id: 24, name: "" },
  ],
};
const saveWarnings = [
  {
    code: "VAL-S07",
    severity: "warning",
    message: "ゴミ箱に同じレシピ",
    details: { setups: [{ id: 22, name: "投げ後の重ね" }], totalCount: 1 },
  },
  { code: "VAL-X99", severity: "warning", message: "未知の警告" },
];
const fillNew = [typeName("投げ後の重ね"), addStep("60")];

const SCENARIOS: Scenario[] = [
  // ---- 読み込み ----
  { name: "create-initial", entries: NEW, steps: [] },
  { name: "create-initial-en", lang: "en", entries: NEW, steps: [] },
  { name: "edit-initial", entries: EDIT, steps: [] },
  { name: "edit-initial-en", lang: "en", entries: EDIT, steps: [] },
  { name: "edit-no-parent", entries: ["/setups/31"], steps: [] },
  { name: "edit-load-error", entries: ["/setups/32"], steps: [] },
  {
    name: "create-loading",
    entries: NEW,
    routes: { "GET /api/combos/5": { hold: true, then: { status: 200, body: COMBO } } },
    steps: [release],
  },
  {
    name: "create-combo-load-error",
    entries: NEW,
    routes: { "GET /api/combos/5": { status: 500, body: { error: { code: "internal_error", message: "x" } } } },
    steps: [save],
  },
  // ---- 本物の子との結線(基本情報 ・レシピ ・成立条件 → 作成 API の body)----
  {
    name: "create-wiring-success",
    entries: NEW,
    steps: [
      typeName("  "),
      typeName("投げ後の重ね"),
      typeDesc("端で"),
      addStep("60"),
      addStep("61"),
      checkFirstCondition,
      save,
    ],
  },
  {
    name: "create-wiring-success-en",
    lang: "en",
    entries: NEW,
    steps: [typeName("meaty"), addStep("61"), save],
  },
  {
    name: "create-saving-and-reentry",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": { hold: true, then: { status: 200, body: setup(50) } } },
    steps: [...fillNew, save, save, release],
  },
  {
    name: "create-save-warnings",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": { status: 200, body: { ...setup(50), warnings: saveWarnings } } },
    steps: [...fillNew, save],
  },
  {
    name: "create-save-warnings-en",
    lang: "en",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": { status: 200, body: { ...setup(50), warnings: saveWarnings } } },
    steps: [...fillNew, save],
  },
  // ---- 拒否の見せ方 ----
  {
    name: "create-validation-400",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": validation400 },
    steps: [...fillNew, save, typeName("直した名前"), save],
  },
  {
    name: "create-duplicate-with-link",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": dupSetup(30) },
    steps: [
      ...fillNew,
      save,
      { label: "既存へのリンクを押す", run: () => click("setup-editor-duplicate-setup-link") },
      guardLeave,
    ],
  },
  {
    name: "create-duplicate-no-id",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": dupSetup() },
    steps: [...fillNew, save],
  },
  {
    name: "create-not-found",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": err(404, "not_found", "コンボが見つかりません") },
    steps: [...fillNew, save],
  },
  {
    name: "create-server-500",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": err(500, "internal_error", "サーバーエラー") },
    steps: [...fillNew, save],
  },
  {
    name: "create-network-reject",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": { reject: "Failed to fetch" } },
    steps: [...fillNew, save],
  },
  {
    name: "create-network-reject-en",
    lang: "en",
    entries: NEW,
    routes: { "POST /api/combos/5/setups": { reject: "Failed to fetch" } },
    steps: [...fillNew, save],
  },
  {
    name: "create-error-then-success-clears",
    entries: NEW,
    routes: {
      "POST /api/combos/5/setups": (() => {
        let n = 0;
        return () => (n++ === 0 ? dupSetup(30) : { status: 200, body: setup(50) });
      })(),
    },
    steps: [...fillNew, save, save],
  },
  // ---- 保存前のゴミ箱の確認 ----
  {
    name: "trash-restore-success",
    entries: NEW,
    routes: {
      "POST /api/combos/5/setups/check-duplicate": { status: 200, body: ONE_DELETED },
      "POST /api/setups/22/restore": { status: 200, body: setup(22) },
    },
    steps: [...fillNew, save, { label: "復元する", run: () => click("pre-save-duplicate-restore") }],
  },
  {
    name: "trash-restore-warnings-en",
    lang: "en",
    entries: NEW,
    routes: {
      "POST /api/combos/5/setups/check-duplicate": { status: 200, body: ONE_DELETED },
      "POST /api/setups/22/restore": {
        status: 200,
        body: {
          ...setup(22),
          warnings: [
            {
              code: "VAL-R04",
              severity: "warning",
              message: "重複",
              details: { setups: [{ id: 23, name: "生きている側" }, { id: 25 }], totalCount: 2 },
            },
          ],
        },
      },
    },
    steps: [...fillNew, save, { label: "復元する", run: () => click("pre-save-duplicate-restore") }],
  },
  {
    name: "trash-restore-warnings",
    entries: NEW,
    routes: {
      "POST /api/combos/5/setups/check-duplicate": { status: 200, body: ONE_DELETED },
      "POST /api/setups/22/restore": {
        status: 200,
        body: {
          ...setup(22),
          warnings: [
            {
              code: "VAL-R04",
              severity: "warning",
              message: "重複",
              details: { setups: [{ id: 23, name: "生きている側" }, { id: 25 }], totalCount: 2 },
            },
          ],
        },
      },
    },
    steps: [...fillNew, save, { label: "復元する", run: () => click("pre-save-duplicate-restore") }],
  },
  {
    name: "trash-restore-failure-then-cancel",
    entries: NEW,
    routes: {
      "POST /api/combos/5/setups/check-duplicate": { status: 200, body: ONE_DELETED },
      "POST /api/setups/22/restore": err(500, "internal_error", "x"),
    },
    steps: [
      ...fillNew,
      save,
      { label: "復元する", run: () => click("pre-save-duplicate-restore") },
      { label: "取り消す", run: () => click("pre-save-duplicate-cancel") },
      save,
    ],
  },
  {
    name: "trash-two-candidates-select",
    entries: NEW,
    routes: {
      "POST /api/combos/5/setups/check-duplicate": { status: 200, body: TWO_DELETED },
      "POST /api/setups/24/restore": { status: 200, body: setup(24) },
    },
    steps: [
      ...fillNew,
      save,
      { label: "2 件目を選ぶ", run: () => click("pre-save-duplicate-option-24") },
      { label: "復元する", run: () => click("pre-save-duplicate-restore") },
    ],
  },
  {
    name: "trash-create-new-suppresses",
    entries: NEW,
    routes: {
      "POST /api/combos/5/setups/check-duplicate": { status: 200, body: ONE_DELETED },
      "POST /api/combos/5/setups": { status: 200, body: { ...setup(50), warnings: saveWarnings } },
    },
    steps: [...fillNew, save, { label: "新しく作る", run: () => click("pre-save-duplicate-create-new") }],
  },
  {
    name: "trash-create-new-no-warnings",
    entries: NEW,
    routes: { "POST /api/combos/5/setups/check-duplicate": { status: 200, body: ONE_DELETED } },
    steps: [...fillNew, save, { label: "新しく作る", run: () => click("pre-save-duplicate-create-new") }],
  },
  {
    name: "trash-check-fails-then-create",
    entries: NEW,
    routes: {
      "POST /api/combos/5/setups/check-duplicate": err(500, "internal_error", "x"),
      "POST /api/combos/5/setups": { status: 200, body: { ...setup(50), warnings: saveWarnings } },
    },
    steps: [...fillNew, save],
  },
  {
    name: "trash-check-pending",
    entries: NEW,
    routes: {
      "POST /api/combos/5/setups/check-duplicate": {
        hold: true,
        then: { status: 200, body: { duplicates: [], deletedDuplicates: [] } },
      },
    },
    steps: [...fillNew, save, save, release],
  },
  // ---- 編集 ----
  {
    name: "edit-save-success",
    entries: EDIT,
    steps: [typeName("直した名前"), typeDesc(""), addStep("61"), save],
  },
  {
    name: "edit-version-conflict-reload",
    entries: EDIT,
    routes: { "PATCH /api/setups/30": versionConflict },
    steps: [
      typeName("直した名前"),
      save,
      { label: "読み込み直すを押す", run: () => click("conflict-dialog-reload") },
      { label: "確認で実行する", run: () => click("conflict-dialog-reload-execute") },
    ],
  },
  {
    name: "edit-version-conflict-close-en",
    lang: "en",
    entries: EDIT,
    routes: { "PATCH /api/setups/30": versionConflict },
    steps: [typeName("edited"), save, { label: "閉じる", run: () => click("conflict-dialog-close") }],
  },
  {
    name: "edit-version-conflict-no-parent",
    entries: ["/setups/31"],
    routes: { "PATCH /api/setups/31": versionConflict },
    steps: [typeName("直した名前"), save],
  },
  {
    name: "edit-duplicate-and-not-found",
    entries: EDIT,
    routes: {
      "PATCH /api/setups/30": (() => {
        let n = 0;
        return () => (n++ === 0 ? dupSetup(31) : err(404, "not_found", "セットプレイが見つかりません"));
      })(),
    },
    steps: [typeName("直した名前"), save, save],
  },
  {
    name: "edit-empty-name-disabled",
    entries: EDIT,
    steps: [typeName(""), save, typeName("  "), save],
  },
  {
    name: "edit-null-fields",
    entries: ["/combos/5", "/setups/33"],
    routes: { "PATCH /api/setups/33": { status: 200, body: setup(33) } },
    steps: [typeName("名前を付けた"), save],
  },
  // ---- コピー ----
  {
    name: "copy-null-fields",
    entries: ["/combos/5/setups/new?copyFrom=33"],
    steps: [save, typeName("名前を付けた"), save],
  },
  {
    name: "copy-hydrate",
    entries: ["/setups/40", "/combos/5/setups/new?copyFrom=40"],
    steps: [addStep("61"), cancelTop, guardStay, save],
  },
  {
    name: "copy-hydrate-en",
    lang: "en",
    entries: ["/combos/5/setups/new?copyFrom=40"],
    steps: [],
  },
  {
    name: "copy-invalid-param",
    entries: ["/combos/5/setups/new?copyFrom=0"],
    steps: [],
  },
  {
    name: "copy-link-from-edit",
    entries: EDIT,
    steps: [{ label: "コピーを押す", run: () => click("setup-editor-copy") }],
  },
  // ---- 離脱ガード ----
  {
    name: "guard-create-clean-cancel",
    entries: NEW,
    steps: [cancelBottom],
  },
  {
    name: "guard-create-dirty-top-link",
    entries: NEW,
    steps: [typeDesc("書きかけ"), cancelTop, guardStay, cancelBottom, guardLeave],
  },
  {
    name: "guard-create-condition-only",
    entries: NEW,
    steps: [checkFirstCondition, cancelBottom, guardLeave],
  },
  {
    name: "guard-edit-clean-back",
    entries: EDIT,
    steps: [cancelTop],
  },
  {
    name: "guard-edit-dirty-back",
    entries: EDIT,
    steps: [typeName("書きかけ"), cancelTop, guardLeave],
  },
  {
    name: "guard-edit-revert-is-clean",
    entries: EDIT,
    steps: [typeName("書きかけ"), typeName("既存のセットプレイ 30"), cancelBottom],
  },
  // ---- キーボード(本画面は独自のキー処理を持たない。ネイティブ操作で)----
  {
    name: "keyboard",
    entries: NEW,
    steps: [
      {
        label: "名前の欄をクリックして打つ",
        run: async (c) => {
          await c.user.click(nameInput());
          await c.user.keyboard("キーボード");
        },
      },
      { label: "Tab で説明へ", run: (c) => c.user.tab() },
      { label: "説明を打つ", run: (c) => c.user.keyboard("説明") },
      addStep("60"),
      {
        label: "保存へ focus して Enter",
        run: async (c) => {
          saveButton().focus();
          await c.user.keyboard("{Enter}");
        },
      },
    ],
  },
];

type Frame = { step: string; dom: string[]; effects: Effect[] };

let consoleErrors: string[] = [];
const realLocation = window.location;

async function runScenario(s: Scenario): Promise<Frame[]> {
  effects = [];
  held = [];
  routes = { ...baseRoutes(), ...(s.routes ?? {}) };
  await i18n.changeLanguage(s.lang ?? "ja");
  // ★本番と同じ BrowserRouter で描く(離脱ガードは window.history に番人を積み、history.go で戻る)。
  //   ⇒ 履歴はシナリオの先頭で積み直す(前のシナリオの先の履歴は push で捨てられる)。
  window.history.replaceState(null, "", s.entries[0]);
  for (const e of s.entries.slice(1)) window.history.pushState(null, "", e);

  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const origInvalidate = qc.invalidateQueries.bind(qc);
  qc.invalidateQueries = ((filters?: { queryKey?: unknown }, ...rest: unknown[]) => {
    effects.push({ ev: "invalidateQueries", queryKey: filters?.queryKey });
    return (origInvalidate as (...a: unknown[]) => Promise<void>)(filters, ...rest);
  }) as typeof qc.invalidateQueries;

  // ★遷移は history の呼び出しとして同期で記録する(location の記録は描画の後の effect で積まれるため、
  //   トーストとの前後を見られない)。state は react-router の乱数のキーを持つので、離脱ガードの
  //   番人かどうかだけを記録する。
  const H = window.history;
  const orig = { pushState: H.pushState, replaceState: H.replaceState, go: H.go };
  const isSentinel = (st: unknown) =>
    st != null && typeof st === "object" && "__tacpendiumNavigationGuardSentinel" in st;
  H.pushState = function (st: unknown, unused: string, url?: string | URL | null) {
    effects.push({ ev: "history.pushState", url: url == null ? null : String(url), sentinel: isSentinel(st) });
    return orig.pushState.call(H, st, unused, url);
  };
  H.replaceState = function (st: unknown, unused: string, url?: string | URL | null) {
    effects.push({ ev: "history.replaceState", url: url == null ? null : String(url), sentinel: isSentinel(st) });
    return orig.replaceState.call(H, st, unused, url);
  };
  H.go = function (delta?: number) {
    effects.push({ ev: "history.go", delta });
    return orig.go.call(H, delta);
  };

  const user = userEvent.setup();
  const { unmount } = render(
    <QueryClientProvider client={qc}>
      <BrowserRouter useTransitions={false}>
        <NavigationGuardProvider>
          <LocationProbe />
          <Routes>
            <Route path="/combos/:comboId/setups/new" element={<SetupEditorPage />} />
            <Route path="/setups/:setupId" element={<SetupEditorPage />} />
            <Route path="/combos/:comboId" element={<p data-testid="probe-combo-detail">combo detail</p>} />
          </Routes>
        </NavigationGuardProvider>
      </BrowserRouter>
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
  } catch {
    // 読めない環境では何もしない
  }
  vi.stubGlobal("fetch", fakeFetch);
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

describe("SetupEditorPage golden(描画と外へ出したものの全体)", () => {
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
