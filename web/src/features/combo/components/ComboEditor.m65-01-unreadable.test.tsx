// M65-01 §4.1(VAL-C27): 数値欄に「数として読めない中身」が残っているとき、保存の要求を送らない。
//
// ★jsdom の `validity.badInput` は常に偽である。⇒ 欄の `validity` を差し替えてから input イベントを起こし、
//   ブラウザが「-」だけの欄に対してすること(値は "" のまま ・badInput が真)を再現する。
//   ★値が "" のまま変わらないので React の onChange は発火しない——拾うのは onInput である(unreadableNumber.tsx)。
// ★子の部品 ・フック ・provider ・router は本物(ComboEditor.inline.test.tsx と同じ線＝差し替えるのは fetch とトースト)。
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { BrowserRouter, Route, Routes } from "react-router";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { VAL_C27_UNREADABLE_NUMBER } from "@/constants/api-error";
import { NavigationGuardProvider } from "@/features/navigation-guard/NavigationGuardProvider";
import { PhysicalInputProvider } from "@/features/physical-input/PhysicalInputProvider";
import i18n from "@/lib/i18n";

import { fieldLabel } from "../comboEditorFieldLabel";
import type { ComboDetail } from "../types";
import { ComboEditor, type ComboEditorExit } from "./ComboEditor";

const toasts: Array<{ ev: string; msg: unknown }> = [];
vi.mock("sonner", () => ({
  toast: {
    error: (m: unknown) => toasts.push({ ev: "error", msg: m }),
    success: (m: unknown) => toasts.push({ ev: "success", msg: m }),
    warning: (m: unknown) => toasts.push({ ev: "warning", msg: m }),
    info: (m: unknown) => toasts.push({ ev: "info", msg: m }),
  },
}));

// ---- API の層(fetch)----
type Reply = { status: number; body?: unknown };
type Route_ = Reply | ((body: unknown) => Reply);
let routes: Record<string, Route_> = {};
const requests: string[] = [];
const bodies: Array<{ key: string; body: unknown }> = [];
const lastBody = (key: string) => [...bodies].reverse().find((b) => b.key === key)?.body;

const CHARS = [{ id: 1, gameId: 1, code: "ryu", nameJa: "リュウ", nameEn: "Ryu" }]; // i18n-allow: データの名前(fixture)
const move = (id: number, code: string, category: string, nameJa: string) => ({
  id,
  characterId: 1,
  code,
  category,
  nameJa,
  nameEn: code,
  isAerial: false,
  setupOnly: false,
  isDerived: false,
});
const MOVES = [
  move(60, "standing_light_punch", "normal", "立ち弱P"), // i18n-allow: データの名前(fixture)
  move(61, "standing_medium_punch", "normal", "立ち中P"), // i18n-allow: データの名前(fixture)
  move(62, "hadoken", "special", "波動拳"), // i18n-allow: データの名前(fixture)
];
const TAGS = [
  { id: 101, userId: 1, name: "使用中", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
  { id: 102, userId: 1, name: "練習中", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
  { id: 103, userId: 1, name: "頻度低下", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
];
const SETUP_SUMMARY = {
  id: 30,
  characterId: 1,
  name: "投げ後の重ね", // i18n-allow: 利用者のデータ(fixture)
  stepCount: 1,
  defaultRecipe: "立ち弱P", // i18n-allow: データの名前(fixture)
};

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
    tags: [],
    steps: [
      { id: 801, stepOrder: 1, moveId: 60, moveCode: "standing_light_punch" },
      { id: 802, stepOrder: 2, moveId: 62, moveCode: "hadoken" },
    ],
    setups: [],
    ...extra,
  } as ComboDetail;
}
const saved = (id: number, extra: Record<string, unknown> = {}) => ({
  ...existing(),
  id,
  version: 1,
  ...extra,
});
const err = (status: number, code: string): Reply => ({
  status,
  body: { error: { code, message: code } },
});

function baseRoutes(): Record<string, Route_> {
  return {
    "GET /api/config": { status: 200, body: { defaults: { characterId: 1, presetId: 1 } } },
    "GET /api/games/1/characters": { status: 200, body: { items: CHARS } },
    "GET /api/moves?character_id=1": { status: 200, body: { items: MOVES } },
    "GET /api/characters/1/command-index": { status: 200, body: { characterId: 1, entries: {} } },
    "GET /api/characters/1/motion-commands": { status: 200, body: { characterId: 1, commands: [] } },
    "GET /api/presets": { status: 200, body: [] },
    "GET /api/presets/1/aliases?character_id=1": { status: 200, body: [] },
    "GET /api/tags": { status: 200, body: TAGS },
    "GET /api/tags?include_usage=true": { status: 200, body: TAGS },
    "GET /api/tags?category=mycombo_status": { status: 200, body: TAGS },
    "GET /api/setups?characterId=1": { status: 200, body: { items: [SETUP_SUMMARY] } },
    "GET /api/setups/candidates?characterId=1&knockdownAdvantage=20": {
      status: 200,
      body: { items: [SETUP_SUMMARY] },
    },
    "POST /api/combos/check-duplicate": {
      status: 200,
      body: { duplicates: [], deletedDuplicates: [] },
    },
    "POST /api/combos": { status: 201, body: saved(50) },
    "PATCH /api/combos/7": { status: 200, body: saved(7, { version: 5 }) },
    "PUT /api/combos/7": { status: 200, body: saved(51) },
    "POST /api/combos/50/setup-links": { status: 204 },
  };
}

function toResponse(r: Reply): Response {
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
  requests.push(`${method} ${url}`);
  bodies.push({ key: `${method} ${url}`, body });
  const route = routes[`${method} ${url}`];
  if (route === undefined) return toResponse(err(404, "not_found"));
  return toResponse(typeof route === "function" ? route(body) : route);
}

// ---- 描画と、画面を移ったかの観測 ----
const LIST_PATH = "/combos";
let historyCalls: string[] = [];
let reloads = 0;
const realLocation = window.location;
const H = window.history;
const origHistory = { pushState: H.pushState, replaceState: H.replaceState, go: H.go };

async function flush() {
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
  await act(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

let unmountCurrent: (() => void) | null = null;
async function renderAtList(children: ReactNode, state: unknown = null) {
  window.history.replaceState({ usr: state, key: "inline", idx: 0 }, "", LIST_PATH);
  historyCalls = [];
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const r = render(
    <QueryClientProvider client={qc}>
      <PhysicalInputProvider>
        <BrowserRouter useTransitions={false}>
          <NavigationGuardProvider>
            <Routes>
              <Route path={LIST_PATH} element={<div data-testid="probe-list">{children}</div>} />
              <Route path="*" element={<p data-testid="probe-elsewhere">elsewhere</p>} />
            </Routes>
          </NavigationGuardProvider>
        </BrowserRouter>
      </PhysicalInputProvider>
    </QueryClientProvider>,
  );
  unmountCurrent = r.unmount;
  await flush();
  return r;
}


const t = (k: string, o?: Record<string, unknown>) => i18n.t(k, o) as string;
const tid = (id: string) => screen.getByTestId(id);
const saveButton = () => screen.getByRole("button", { name: t("common.save") });



async function clickAndFlush(el: HTMLElement) {
  fireEvent.click(el);
  await flush();
}


beforeAll(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: new Proxy(
      {},
      {
        get(_t, p) {
          if (p === "reload") return () => { reloads++; };
          const v = Reflect.get(realLocation, p) as unknown;
          return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(realLocation) : v;
        },
      },
    ),
  });
});

beforeEach(async () => {
  await i18n.changeLanguage("ja");
  try {
    window.localStorage.clear();
    window.sessionStorage.clear();
  } catch {
    // 読めない環境では何もしない
  }
  routes = baseRoutes();
  requests.length = 0;
  bodies.length = 0;
  toasts.length = 0;
  reloads = 0;
  vi.stubGlobal("fetch", fakeFetch);
  const isSentinel = (st: unknown) =>
    st != null && typeof st === "object" && "__tacpendiumNavigationGuardSentinel" in st;
  H.pushState = function (st: unknown, unused: string, url?: string | URL | null) {
    historyCalls.push(`${isSentinel(st) ? "sentinel " : ""}push ${String(url)}`);
    return origHistory.pushState.call(H, st, unused, url);
  };
  H.replaceState = function (st: unknown, unused: string, url?: string | URL | null) {
    historyCalls.push(`${isSentinel(st) ? "sentinel " : ""}replace ${String(url)}`);
    return origHistory.replaceState.call(H, st, unused, url);
  };
  H.go = function (delta?: number) {
    historyCalls.push(`go ${delta}`);
    return origHistory.go.call(H, delta);
  };
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(async () => {
  unmountCurrent?.();
  unmountCurrent = null;
  await flush();
  H.pushState = origHistory.pushState;
  H.replaceState = origHistory.replaceState;
  H.go = origHistory.go;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(() => {
  Object.defineProperty(window, "location", { configurable: true, value: realLocation });
});


/** ブラウザが読めない中身(「-」だけ等)を持った欄を再現する。値は "" のまま。 */
function makeUnreadable(el: HTMLElement) {
  Object.defineProperty(el, "validity", {
    configurable: true,
    get: () => ({ badInput: true, valid: false }),
  });
  fireEvent.input(el, { target: { value: "" } });
}
/** 読めない中身を消した(空に戻した)欄。 */
function makeReadableEmpty(el: HTMLElement) {
  Object.defineProperty(el, "validity", {
    configurable: true,
    get: () => ({ badInput: false, valid: true }),
  });
  fireEvent.input(el, { target: { value: "" } });
}

const writeRequests = () => requests.filter((r) => !r.startsWith("GET ") && !r.includes("check-duplicate"));
const message = () => t("errors.val.VAL-C27");
const fieldLabelOf = (field: string) => fieldLabel(field, t);

function expectBlocked(fieldKey: string, field: string) {
  // 要求は 1 本も飛ばない(POST ・PATCH ・PUT)。
  expect(writeRequests()).toEqual([]);
  // 欄の近くに理由。
  expect(tid(`combo-editor-field-error-${fieldKey}`).textContent).toBe(message());
  // 保存の近くの誤りの一覧にも(コード ・欄名つき)。
  const badge = screen.getAllByText(VAL_C27_UNREADABLE_NUMBER);
  expect(badge.length).toBe(1);
  const item = badge[0].closest("li") as HTMLElement;
  expect(item.textContent).toContain(`${fieldLabelOf(field)}: `);
  expect(item.textContent).toContain(message());
  expect(toasts).toContainEqual({ ev: "error", msg: t("comboEditor.toast.invalidInput") });
}

describe("M65-01 数値欄の読めない中身で保存を止める(VAL-C27)", () => {
  it("仮登録(PATCH): ダウン時の有利に「-」だけ → 止まり、欄に理由が出る", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing({ isDraft: true })} />);
    const kd = tid("combo-editor-knockdown-advantage");
    makeUnreadable(kd);
    await flush();
    expect(kd.getAttribute("aria-invalid")).toBe("true");
    await clickAndFlush(saveButton());
    expectBlocked("knockdownAdvantage", "knockdownAdvantage");
  });

  it("本登録(PATCH): ドライブダメージに「-」だけ → 止まる", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing()} />);
    makeUnreadable(tid("combo-editor-drive-damage"));
    await flush();
    await clickAndFlush(saveButton());
    expectBlocked("driveDamage", "driveDamage");
  });

  it("新規(POST)の本登録: ダウン時の有利の読めない中身は「必須」ではなく VAL-C27 として 1 件だけ出る", async () => {
    await renderAtList(<ComboEditor mode="copy" initial={existing()} />);
    makeUnreadable(tid("combo-editor-knockdown-advantage"));
    await flush();
    await clickAndFlush(saveButton());
    expectBlocked("knockdownAdvantage", "knockdownAdvantage");
    // ★同じ欄の zod の誤り(本登録の必須)は重ねない。
    const errorsForKd = screen
      .getAllByRole("listitem")
      .filter((li) => li.textContent?.includes(fieldLabelOf("knockdownAdvantage")));
    expect(errorsForKd.length).toBe(1);
  });

  it("運び量(マス数の欄＝MassPercentInput)の読めない中身も拾う", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing({ isDraft: true })} />);
    makeUnreadable(tid("combo-editor-carry-distance-mass"));
    await flush();
    await clickAndFlush(saveButton());
    expectBlocked("carryDistance", "carryDistanceMass");
  });

  it("運び量をパーセントで入れる欄(「.」だけ)も拾う", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing({ isDraft: true })} />);
    await clickAndFlush(tid("combo-editor-carry-mode-percent"));
    makeUnreadable(tid("combo-editor-carry-distance-mass-percent"));
    await flush();
    await clickAndFlush(saveButton());
    expectBlocked("carryDistance", "carryDistanceMass");
  });

  it("★数が入っている運び量をパーセント表示で「.」だけにしても拾う(値が空へ変わる経路。レビューの不明)", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing({ isDraft: true })} />);
    await clickAndFlush(tid("combo-editor-carry-mode-percent"));
    const pct = tid("combo-editor-carry-distance-mass-percent") as HTMLInputElement;
    expect(pct.value).not.toBe("");
    // ★値が "12.5" → "" へ変わるので onChange も走る(マス数を空にする)。そのあとも印が残ること。
    makeUnreadable(pct);
    await flush();
    expect(tid("combo-editor-field-error-carryDistance").textContent).toBe(message());
    await clickAndFlush(saveButton());
    expectBlocked("carryDistance", "carryDistanceMass");
  });

  it("直す(空にする)と印が消え、今のとおり空で保存できる", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing({ isDraft: true })} />);
    const kd = tid("combo-editor-knockdown-advantage");
    fireEvent.change(kd, { target: { value: "" } });
    makeUnreadable(kd);
    await flush();
    expect(screen.queryByTestId("combo-editor-field-error-knockdownAdvantage")).not.toBeNull();
    makeReadableEmpty(kd);
    await flush();
    expect(screen.queryByTestId("combo-editor-field-error-knockdownAdvantage")).toBeNull();
    expect(kd.getAttribute("aria-invalid")).toBeNull();
    await clickAndFlush(saveButton());
    expect(writeRequests()).toEqual(["PATCH /api/combos/7"]);
    expect(lastBody("PATCH /api/combos/7")).toMatchObject({ knockdownAdvantage: null });
  });

  it("数を入れ直すと印が消え、その数で保存できる", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing({ isDraft: true })} />);
    const dd = tid("combo-editor-drive-damage");
    makeUnreadable(dd);
    await flush();
    makeReadableEmpty(dd);
    fireEvent.change(dd, { target: { value: "-1.5" } });
    await flush();
    expect(screen.queryByTestId("combo-editor-field-error-driveDamage")).toBeNull();
    await clickAndFlush(saveButton());
    expect(writeRequests()).toEqual(["PATCH /api/combos/7"]);
    expect(lastBody("PATCH /api/combos/7")).toMatchObject({ driveDamage: -1.5 });
  });

  it("今のまま: 空の欄 ・数の欄だけなら仮登録は保存される(誤りの印は出ない)", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing({ isDraft: true })} />);
    fireEvent.change(tid("combo-editor-drive-damage"), { target: { value: "" } });
    fireEvent.change(tid("combo-editor-damage"), { target: { value: "1500" } });
    await flush();
    expect(screen.queryAllByText(VAL_C27_UNREADABLE_NUMBER)).toEqual([]);
    await clickAndFlush(saveButton());
    expect(writeRequests()).toEqual(["PATCH /api/combos/7"]);
    expect(lastBody("PATCH /api/combos/7")).toMatchObject({ driveDamage: null, damage: 1500 });
  });
});

// ★レビュー 低-4: 一覧のその場の編集 ・簡易登録(同じ ComboEditor の inline の出口)でも止まる。
describe("M65-01 その場の編集 ・簡易登録でも止まる(VAL-C27)", () => {
  const inlineExit = (): ComboEditorExit => ({ kind: "inline", onSaved: vi.fn(), onCancel: vi.fn() });

  it("その場の編集(PATCH): ダウン時の有利に「-」だけ → 止まる", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing({ isDraft: true })} exit={inlineExit()} />);
    makeUnreadable(tid("combo-editor-knockdown-advantage"));
    await flush();
    await clickAndFlush(saveButton());
    expectBlocked("knockdownAdvantage", "knockdownAdvantage");
  });

  it("簡易登録(POST ・仮登録で始まる): ダメージに読めない中身 → 止まる", async () => {
    await renderAtList(<ComboEditor mode="new" initialCharacterId={1} exit={inlineExit()} />);
    // ★レシピが空だと保存のボタンが押せない(既存の規則)。⇒ 盤のダイアログから技を 1 つ足してから試す
    //   (ComboEditor.inline.test.tsx の addMediumPunchCompact と同じ操作)。
    await clickAndFlush(tid("recipe-board-open"));
    const dialog = screen.getByRole("dialog");
    await clickAndFlush(within(dialog).getByRole("button", { name: t("controller.attack.mp.aria") }));
    makeUnreadable(tid("combo-editor-damage"));
    await flush();
    await clickAndFlush(saveButton());
    expect(writeRequests()).toEqual([]);
    expect(tid("combo-editor-field-error-damage").textContent).toBe(message());
    expect(screen.getAllByText(VAL_C27_UNREADABLE_NUMBER).length).toBe(1);
  });
});
