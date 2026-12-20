// M56-01: 編集フォームを専用画面の外(ページの無い描画)で使う形(exit = inline)のテスト。
//
// ★見ること(指示書 §1.2-4 ・§5):
//   - 保存 ・警告の確認の［進む］・紐付けの一部失敗 ・本登録への昇格 ・ゴミ箱からの復元 ・キャンセル ・
//     競合の［一覧へ］の後に、差し替えた callback が呼ばれ、画面を移らない(履歴を積まない ・ルートが変わらない)
//   - 競合の［読み込み直す］は inline でも画面ごと読み込み直す(開発者の決定 2026-11-11)
//   - exit を省略すると今の動き(画面を移る)
//   - 同じ画面に 2 つ描いても id が重ならず、タブの移動のフォーカスが自分のフォームに入る
// ★子の部品 ・フック ・離脱ガードの provider ・物理入力の provider ・router は本物を使う
//   (差し替えるのは fetch と sonner のトーストと location.reload だけ＝golden と同じ線)。
import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { BrowserRouter, Route, Routes } from "react-router";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { PreSaveDuplicateDialog } from "@/components/PreSaveDuplicateDialog";
import { NavigationGuardProvider } from "@/features/navigation-guard/NavigationGuardProvider";
import { PhysicalInputProvider } from "@/features/physical-input/PhysicalInputProvider";
import { DomIdScopeProvider } from "@/lib/dom-id-scope";
import i18n from "@/lib/i18n";

import type { ComboDetail } from "../types";
import type { ComboEditorSavedOptions } from "../comboEditorExit";
import { ComboEditor, type ComboEditorExit, type ComboEditorSaved } from "./ComboEditor";
import { ModifiersEditor } from "./ModifiersEditor";
import { SaveWarningConfirmDialog } from "./SaveWarningConfirmDialog";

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
const warnValidations = {
  issues: [{ code: "VAL-X99", severity: "warning", field: "damage", message: "w" }],
};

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
async function waitDebounce() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 350));
  });
  await flush();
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

/**
 * 画面を移っていない(ルートが一覧のまま ・番人以外の履歴を積んでいない)。
 * ★`history.go(-1)` は、保存で dirty が落ちたとき離脱ガードが自分の番人のエントリを下ろすもの
 *   (同じ URL へ戻るだけ)。⇒ 積んだ番人の数を超えて戻っていないことだけを見る。
 */
function expectStayed() {
  expect(screen.queryByTestId("probe-elsewhere")).toBeNull();
  expect(screen.getByTestId("probe-list")).toBeTruthy();
  expect(window.location.pathname).toBe(LIST_PATH);
  const isGo = (c: string) => c.startsWith("go ");
  expect(historyCalls.filter((c) => !c.startsWith("sentinel") && !isGo(c))).toEqual([]);
  const sentinels = historyCalls.filter((c) => c.startsWith("sentinel push")).length;
  const backs = historyCalls.filter((c) => c === "go -1").length;
  expect(historyCalls.filter(isGo).every((c) => c === "go -1")).toBe(true);
  expect(backs).toBeLessThanOrEqual(sentinels);
}

const t = (k: string, o?: Record<string, unknown>) => i18n.t(k, o) as string;
const tid = (id: string) => screen.getByTestId(id);
const saveButton = () => screen.getByRole("button", { name: t("common.save") });

function inlineExit() {
  const onSaved = vi.fn<(s: ComboEditorSaved, o?: ComboEditorSavedOptions) => void>();
  const onCancel = vi.fn<() => void>();
  const exit: ComboEditorExit = { kind: "inline", onSaved, onCancel };
  return { exit, onSaved, onCancel };
}

async function fillBasicAndRecipe() {
  fireEvent.change(tid("combo-editor-damage"), { target: { value: "1000" } });
  fireEvent.change(tid("combo-editor-knockdown-advantage"), { target: { value: "20" } });
  for (const id of ["60", "62"]) {
    if (screen.queryByTestId("recipe-move-select") == null) {
      fireEvent.click(tid("recipe-pulldown-toggle"));
    }
    fireEvent.change(tid("recipe-move-select"), { target: { value: id } });
    fireEvent.click(tid("recipe-add-step"));
  }
  await waitDebounce();
}

async function clickAndFlush(el: HTMLElement) {
  fireEvent.click(el);
  await flush();
}

/** ★M56-06: その場の編集の区分はプルダウン(ネイティブの select)。 */
async function selectAndFlush(el: HTMLElement, value: string) {
  fireEvent.change(el, { target: { value } });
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

describe("ComboEditor inline(画面を移らない出口)", () => {
  it("編集の保存(PATCH): トーストの後に onSaved が呼ばれ、画面を移らない", async () => {
    const { exit, onSaved, onCancel } = inlineExit();
    // 呼ばれた時点で出ていたトーストの数を控える(トーストが先であることを見る)。
    let toastsAtSaved = -1;
    onSaved.mockImplementation(() => {
      toastsAtSaved = toasts.length;
    });
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "直したメモ" } }); // i18n-allow: 利用者の入力(fixture)
    await waitDebounce();
    await clickAndFlush(saveButton());

    expect(requests).toContain("PATCH /api/combos/7");
    expect(toasts).toEqual([{ ev: "success", msg: t("comboEditor.toast.saved") }]);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0][0]).toMatchObject({ comboId: 7, replacedFromId: null, via: "save" });
    expect(toastsAtSaved).toBe(1);
    expect(onCancel).not.toHaveBeenCalled();
    expectStayed();
  });

  it("識別キーを変えた保存(PUT): 新しい id と元の id を渡す", async () => {
    const { exit, onSaved } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    await selectAndFlush(tid("combo-editor-position-select"), "corner_self");
    await clickAndFlush(saveButton());
    await clickAndFlush(screen.getByRole("button", { name: t("comboEditor.putConfirm.confirm") }));

    expect(requests).toContain("PUT /api/combos/7");
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0][0]).toMatchObject({ comboId: 51, replacedFromId: 7, via: "save" });
    expectStayed();
  });

  it("警告つきの保存: 確認のダイアログは今のまま出て、［進む］の後に onSaved が呼ばれる", async () => {
    routes["PATCH /api/combos/7"] = {
      status: 200,
      body: saved(7, { version: 5, validations: warnValidations }),
    };
    const { exit, onSaved } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "x" } });
    await waitDebounce();
    await clickAndFlush(saveButton());

    expect(screen.getByText(t("comboEditor.warningDialog.title"))).toBeTruthy();
    // ★M56-02: inline の文言は「フォームを閉じる ／ フォームに留まる」(「…へ移動」と言わない)。
    expect(screen.getByText(t("comboEditor.warningDialog.inlineBody"))).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: t("comboEditor.warningDialog.proceed", {
          target: t("comboEditor.navigateTarget.detail"),
        }),
      }),
    ).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
    await clickAndFlush(
      screen.getByRole("button", { name: t("comboEditor.warningDialog.inlineProceed") }),
    );
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0][0]).toMatchObject({ comboId: 7, via: "save" });
    expect(onSaved.mock.calls[0][1]).toBeUndefined();
    expectStayed();
  });

  it("★M56-02 警告つきの保存の［留まる］: 保存が済んだことを keepOpen 付きで呼び手へ伝え、続けて保存しても応答の版を送る", async () => {
    const bodies: unknown[] = [];
    routes["PATCH /api/combos/7"] = (body) => {
      bodies.push(body);
      return { status: 200, body: saved(7, { version: 5 + bodies.length - 1, validations: warnValidations }) };
    };
    const { exit, onSaved } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "x" } });
    await waitDebounce();
    await clickAndFlush(saveButton());
    await clickAndFlush(
      screen.getByRole("button", { name: t("comboEditor.warningDialog.inlineStay") }),
    );
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0][0]).toMatchObject({ comboId: 7, replacedFromId: null, via: "save" });
    expect(onSaved.mock.calls[0][1]).toEqual({ keepOpen: true });
    // フォームは残っている ⇒ 続けて直して保存すると、送る版は応答の版(5)である(規則 10)。
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "y" } });
    await waitDebounce();
    await clickAndFlush(saveButton());
    expect(bodies).toHaveLength(2);
    expect((bodies[0] as { version: number }).version).toBe(4);
    expect((bodies[1] as { version: number }).version).toBe(5);
    expectStayed();
  });

  it("★M56-02 識別キーを変えた保存の［留まる］: 新しい id を keepOpen 付きで渡す(呼び手が新しい行で開き直す)", async () => {
    routes["PUT /api/combos/7"] = { status: 200, body: saved(51, { validations: warnValidations }) };
    const { exit, onSaved } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    await selectAndFlush(tid("combo-editor-position-select"), "corner_self");
    await clickAndFlush(saveButton());
    await clickAndFlush(screen.getByRole("button", { name: t("comboEditor.putConfirm.confirm") }));
    await clickAndFlush(
      screen.getByRole("button", { name: t("comboEditor.warningDialog.inlineStay") }),
    );
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0][0]).toMatchObject({ comboId: 51, replacedFromId: 7 });
    expect(onSaved.mock.calls[0][1]).toEqual({ keepOpen: true });
  });

  it("★M56-02 ［留まる］の後にもう一度保存しても 2 件目 ・409 にならない(呼び手が新しい id で開き直す形)", async () => {
    // ★一覧(ComboListPage)と同じ契約で描く: keepOpen を受けたら、保存の後の行(新しい id)で key を変えて開き直す。
    routes["PUT /api/combos/7"] = { status: 200, body: saved(51, { validations: warnValidations }) };
    routes["GET /api/combos/51"] = { status: 200, body: saved(51) };
    routes["PATCH /api/combos/51"] = { status: 200, body: saved(51, { version: 2 }) };
    const bodies: Record<string, unknown[]> = {};
    for (const k of ["PUT /api/combos/7", "PATCH /api/combos/7", "PATCH /api/combos/51"]) {
      const r = routes[k];
      bodies[k] = [];
      routes[k] = (body) => {
        bodies[k].push(body);
        return typeof r === "function" ? r(body) : (r ?? err(404, "not_found"));
      };
    }
    function Host() {
      const [current, setCurrent] = useState<ComboDetail>(existing());
      return (
        <ComboEditor
          key={current.id}
          mode="edit"
          initial={current}
          exit={{
            kind: "inline",
            onSaved: (s, o) => {
              if (o?.keepOpen) setCurrent(saved(s.comboId) as ComboDetail);
            },
            onCancel: () => {},
          }}
        />
      );
    }
    await renderAtList(<Host />);
    await selectAndFlush(tid("combo-editor-position-select"), "corner_self");
    await clickAndFlush(saveButton());
    await clickAndFlush(screen.getByRole("button", { name: t("comboEditor.putConfirm.confirm") }));
    await clickAndFlush(
      screen.getByRole("button", { name: t("comboEditor.warningDialog.inlineStay") }),
    );
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "続けて直した" } }); // i18n-allow: 利用者の入力(fixture)
    await waitDebounce();
    await clickAndFlush(saveButton());

    expect(bodies["PUT /api/combos/7"]).toHaveLength(1);
    expect(bodies["PATCH /api/combos/7"]).toHaveLength(0);
    expect(bodies["PATCH /api/combos/51"]).toHaveLength(1);
    expect((bodies["PATCH /api/combos/51"][0] as { version: number }).version).toBe(1);
    expect(screen.queryByTestId("conflict-dialog")).toBeNull();
  });

  it("★M56-02 onDirtyChange: 入力すると true、保存で false を呼び手へ伝える", async () => {
    const onDirtyChange = vi.fn<(d: boolean) => void>();
    const { exit } = inlineExit();
    await renderAtList(
      <ComboEditor mode="edit" initial={existing()} exit={{ ...exit, onDirtyChange } as ComboEditorExit} />,
    );
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "直したメモ" } }); // i18n-allow: 利用者の入力(fixture)
    await waitDebounce();
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    await clickAndFlush(saveButton());
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });

  it("★M56-05 本登録への昇格の口は、その場の編集には出さない(仮登録 ・昇格は専用画面で直す＝決定 A)", async () => {
    const { exit } = inlineExit();
    await renderAtList(
      <ComboEditor mode="edit" initial={existing({ isDraft: true })} exit={exit} />,
    );
    expect(screen.queryByRole("button", { name: t("comboEditor.promoteToFinal") })).toBeNull();
    expect(screen.queryByTestId("combo-editor-draft-checkbox")).toBeNull();
  });

  // ★M56-03: inline の新規は簡易登録の最小の形になり、セットプレイの登録を出さない。⇒ 全項目の形のまま残る inline のコピーで見る。
  it("保存は済んだが紐付けが落ちた: onSaved(via=partialFailure)が呼ばれ、画面を移らない", async () => {
    routes["POST /api/combos/50/setup-links"] = err(500, "internal_error");
    const { exit, onSaved } = inlineExit();
    await renderAtList(<ComboEditor mode="copy" initial={existing()} exit={exit} />);
    await fillBasicAndRecipe();
    await clickAndFlush(
      screen.getByRole("button", { name: t("comboEditor.setupSection.linkExisting") }),
    );
    await clickAndFlush(within(screen.getByRole("dialog")).getAllByRole("button")[0]);
    await clickAndFlush(saveButton());

    expect(toasts).toContainEqual({ ev: "error", msg: t("comboEditor.toast.setupLinkFailed") });
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0][0]).toMatchObject({ comboId: 50, via: "partialFailure" });
    expectStayed();
  });

  it("ゴミ箱の同じものを復元: onSaved(via=restore)が呼ばれ、画面を移らない", async () => {
    routes["POST /api/combos/check-duplicate"] = (body) => ({
      status: 200,
      body: {
        duplicates: [],
        deletedDuplicates: (body as { steps?: unknown[] }).steps?.length
          ? [{ id: 22, memo: "捨てた方" }, { id: 23, memo: "" }] // i18n-allow: 利用者のデータ(fixture)
          : [],
      },
    });
    routes["POST /api/combos/22/restore"] = { status: 200, body: { ...saved(22), warnings: [] } };
    const { exit, onSaved } = inlineExit();
    // ★M56-03: 全項目の形(タブ ・全技一覧)で入れる手順のため、inline のコピーで見る(新規は簡易登録の形)。
    await renderAtList(<ComboEditor mode="copy" initial={existing({ steps: [] })} exit={exit} />);
    await fillBasicAndRecipe();
    await clickAndFlush(saveButton());
    await clickAndFlush(tid("pre-save-duplicate-option-22"));
    await clickAndFlush(tid("pre-save-duplicate-restore"));

    expect(requests).toContain("POST /api/combos/22/restore");
    expect(toasts).toContainEqual({ ev: "success", msg: t("trash.warning.restored") });
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0][0]).toMatchObject({ comboId: 22, via: "restore" });
    expectStayed();
  });

  it("キャンセル: onCancel が呼ばれ、確認も遷移も無い(入力があっても)", async () => {
    const { exit, onSaved, onCancel } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    fireEvent.change(tid("combo-editor-damage"), { target: { value: "1300" } });
    await flush();
    await clickAndFlush(screen.getByRole("button", { name: t("common.cancel") }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByTestId("unsaved-changes-dialog")).toBeNull();
    expectStayed();
  });

  it("競合(404)の［一覧へ］: onCancel が呼ばれ、画面を移らない", async () => {
    routes["PATCH /api/combos/7"] = err(404, "not_found");
    const { exit, onCancel } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "x" } });
    await waitDebounce();
    await clickAndFlush(saveButton());
    await clickAndFlush(tid("conflict-dialog-go-to-list"));
    await clickAndFlush(
      within(tid("conflict-dialog-go-to-list-confirm")).getAllByRole("button").slice(-1)[0],
    );

    expect(onCancel).toHaveBeenCalledTimes(1);
    expectStayed();
  });

  it("競合(版の不一致)の［読み込み直す］: inline でも画面ごと読み込み直す(callback は呼ばない)", async () => {
    routes["PATCH /api/combos/7"] = err(409, "version_conflict");
    const { exit, onSaved, onCancel } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "x" } });
    await waitDebounce();
    await clickAndFlush(saveButton());
    await clickAndFlush(tid("conflict-dialog-reload"));
    await clickAndFlush(
      within(tid("conflict-dialog-reload-confirm")).getAllByRole("button").slice(-1)[0],
    );

    expect(reloads).toBe(1);
    expect(onSaved).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    expectStayed();
  });

  it("exit を省略すると今の動き(保存の後に詳細へ移る)", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing()} />);
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "x" } });
    await waitDebounce();
    await clickAndFlush(saveButton());

    expect(screen.getByTestId("probe-elsewhere")).toBeTruthy();
    expect(window.location.pathname).toBe("/combos/7");
  });

  it("inline では遷移の state(確定反撃サーチの文脈)を読まない", async () => {
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="new" exit={exit} />, {
      punishSelfCharacterId: 1,
      opponentMoveId: 900,
      hitType: "punish_counter",
      punishLockedLead: { lane: "ground", starterMoveId: 60, starterCode: "standing_light_punch" },
    });
    // 文脈を読むと、固定の手(始動技)がレシピに事前入力され、キャラの欄がロックされる。
    expect(screen.queryByText(t("comboEditor.punishSearchLockReason"))).toBeNull();
    expect(document.querySelector('[data-locked="true"]')).toBeNull();
  });
});

// ★★M56-05: その場の編集(exit=inline ・mode=edit)を、コンボを構成する最小の内容だけにした(決定 A ・B)。
describe("★M56-05 その場の編集＝最小の項目の形", () => {
  /** data-testid が prefix で始まる要素が在るか(OptionButtonGroup は `${prefix}-${値}` で付く)。 */
  const hasPrefix = (prefix: string) =>
    document.querySelector(`[data-testid^="${prefix}"]`) != null;

  /** 保存の本文を控える。 */
  function captureBodies() {
    const bodies: Record<string, unknown>[] = [];
    routes["PATCH /api/combos/7"] = (body) => {
      bodies.push(body as Record<string, unknown>);
      return { status: 200, body: saved(7, { version: 5 }) };
    };
    routes["PUT /api/combos/7"] = (body) => {
      bodies.push(body as Record<string, unknown>);
      return { status: 200, body: saved(51) };
    };
    return bodies;
  }

  /** 出さない欄に、既定の読み込みと違う値(NULL の消費ゲージ ・タグ ・起き攻め ・リンク ・仮登録)を持つ行。 */
  const richExisting = () =>
    existing({
      isDraft: true,
      opponentStance: "crouching",
      opponentSize: "large",
      starterMeaty: true,
      carryDistanceMass: 33,
      driveDamage: 1.5,
      saGaugeConsumed: undefined,
      driveGaugeConsumed: undefined,
      link: "https://example.com/v",
      videoPath: "clips/a.mp4",
      imagePath: "img/a.png",
      okiOptions: [{ attackType: "throw", techType: "quick_rise", usesDr: false }],
      okiVerified: true,
      tags: [
        { id: 102, userId: 1, name: "練習中", category: "mycombo_status" }, // i18n-allow: DB のタグ名(照合用)
        { id: 900, userId: 1, name: "tag-x", category: "general" },
      ] as never,
    });

  /** 出さない欄の、開いたときの値(保存の本文の形)。 */
  const expectedHidden = {
    isDraft: true,
    driveDamage: 1.5,
    saGaugeConsumed: null,
    driveGaugeConsumed: null,
    carryDistanceMass: 33,
    link: "https://example.com/v",
    videoPath: "clips/a.mp4",
    imagePath: "img/a.png",
    okiVerified: true,
    tagIds: [102, 900],
  };

  it("出すのは 9 項目だけ。キャラの帯 ・タブ ・出さない欄は描かない", async () => {
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    // 出す欄(キャラ固有状態はキャラが持つときだけ＝下のテスト)
    for (const id of [
      "combo-editor-damage",
      "combo-editor-knockdown-advantage",
      "combo-editor-drive-available",
      "combo-editor-sa-available",
      "combo-editor-memo",
      "combo-editor-panel-recipe",
    ]) {
      expect(screen.queryByTestId(id), id).not.toBeNull();
    }
    // ★M56-06: 区分の 2 つはプルダウン。入力方式の切り替え(position-mode)は出さない。
    expect(screen.queryByTestId("combo-editor-position-select")).not.toBeNull();
    expect(screen.queryByTestId("combo-editor-hit-type-select")).not.toBeNull();
    expect(hasPrefix("combo-editor-position-mode")).toBe(false);
    // 出さない欄
    for (const prefix of [
      "combo-editor-opponent-stance",
      "combo-editor-starter-meaty",
      "combo-editor-opponent-size",
      "combo-editor-carry-mode",
      "combo-editor-carry-distance-mass",
      "combo-editor-drive-damage",
      "combo-editor-sa-consumed",
      "combo-editor-drive-consumed",
      "combo-editor-mycombo-status",
      "combo-editor-oki-section",
      "combo-editor-link",
      "combo-editor-video-path",
      "combo-editor-image-path",
      "combo-editor-draft-checkbox",
      "combo-editor-tab-nav",
      "combo-editor-panel-basic",
      "combo-editor-panel-oki",
      "combo-editor-panel-links",
    ]) {
      expect(hasPrefix(prefix), prefix).toBe(false);
    }
    // キャラの帯(決定 B)
    expect(document.body.textContent).not.toContain(t("comboEditor.characterFieldEditFixed"));
    expect(screen.getByTestId("combo-inline-editor-scope-note")).toBeTruthy();
  });

  it("キャラ固有状態は、キャラが持つときだけ出す", async () => {
    routes["GET /api/games/1/characters"] = {
      status: 200,
      body: {
        items: [
          {
            ...CHARS[0],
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
        ],
      },
    };
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    expect(screen.getByTestId("combo-editor-custom-states-section")).toBeTruthy();
  });

  it("出さない欄の値は、PATCH で開いたときの値のまま送る(NULL の消費ゲージを 0 にしない)", async () => {
    const bodies = captureBodies();
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={richExisting()} exit={exit} />);
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "直したメモ" } }); // i18n-allow: 利用者の入力(fixture)
    await clickAndFlush(saveButton());
    expect(requests).toContain("PATCH /api/combos/7");
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({ ...expectedHidden, memo: "直したメモ", version: 4 }); // i18n-allow: 利用者の入力(fixture)
    expect(bodies[0].okiOptions).toEqual(richExisting().okiOptions);
  });

  it("出さない欄の値は、識別キーを変える PUT でも開いたときの値のまま送る", async () => {
    const bodies = captureBodies();
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={richExisting()} exit={exit} />);
    await selectAndFlush(tid("combo-editor-position-select"), "corner_self");
    await clickAndFlush(saveButton());
    await clickAndFlush(screen.getByRole("button", { name: t("comboEditor.putConfirm.confirm") }));
    expect(requests).toContain("PUT /api/combos/7");
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({
      ...expectedHidden,
      opponentStance: "crouching",
      opponentSize: "large",
      starterMeaty: true,
      position: "corner_self",
    });
  });

  it("裏の取り直しで initial が新しくなっても、出さない欄は開いたときの値で送る(開いたときの行で固定)", async () => {
    const bodies = captureBodies();
    const { exit } = inlineExit();
    // 取り直しの結果(別の書き手がタグ ・リンクを変えた行)で initial が差し替わる形を作る。
    const changed = { ...richExisting(), link: "https://example.com/other", tags: [] } as ComboDetail;
    let setInitial: (d: ComboDetail) => void = () => {};
    function Holder() {
      const [initial, set] = useState<ComboDetail>(richExisting());
      setInitial = set;
      return <ComboEditor mode="edit" initial={initial} exit={exit} />;
    }
    await renderAtList(<Holder />);
    act(() => setInitial(changed));
    await flush();
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "x" } });
    await clickAndFlush(saveButton());
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({ link: "https://example.com/v", tagIds: [102, 900] });
  });

  it("［全部の項目を編集］は呼び手の onOpenFullEditor を呼ぶ(渡さなければ出さない)", async () => {
    const onOpenFullEditor = vi.fn();
    const { exit } = inlineExit();
    await renderAtList(
      <ComboEditor
        mode="edit"
        initial={existing()}
        exit={{ ...(exit as Extract<ComboEditorExit, { kind: "inline" }>), onOpenFullEditor }}
      />,
    );
    await clickAndFlush(tid("combo-inline-open-full-editor"));
    expect(onOpenFullEditor).toHaveBeenCalledTimes(1);
    unmountCurrent?.();
    unmountCurrent = null;
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    expect(screen.queryByTestId("combo-inline-open-full-editor")).toBeNull();
  });

  it("出さない欄の誤り: 誤りに「ここでは直せません」を添え、［全部の項目を編集］へ誘う", async () => {
    routes["PATCH /api/combos/7"] = {
      status: 400,
      body: {
        error: {
          code: "validation_failed",
          message: "v",
          details: {
            validations: {
              issues: [
                { code: "VAL-X99", severity: "error", field: "driveDamage", message: "bad" },
                { code: "VAL-X99", severity: "error", field: "damage", message: "bad" },
              ],
            },
          },
        },
      },
    };
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "x" } });
    await clickAndFlush(saveButton());
    const notes = screen.getAllByTestId("validation-issue-note");
    expect(notes).toHaveLength(1); // damage は直せるので添えない
    expect(notes[0].textContent).toBe(t("comboEditor.inline.notEditableHere"));
    expect(screen.getByTestId("combo-inline-hidden-field-error").textContent).toBe(
      t("comboEditor.inline.hiddenFieldErrorNote"),
    );
  });

  it("専用画面(exit 省略)は全項目のまま(タブ ・キャラの帯 ・仮登録のトグルがある)", async () => {
    await renderAtList(<ComboEditor mode="edit" initial={existing()} />);
    expect(screen.getByTestId("combo-editor-tab-nav")).toBeTruthy();
    expect(screen.getByTestId("combo-editor-draft-checkbox")).toBeTruthy();
    expect(hasPrefix("combo-editor-opponent-stance")).toBe(true);
    expect(document.body.textContent).toContain(t("comboEditor.characterFieldEditFixed"));
    expect(screen.queryByTestId("combo-inline-editor-scope-note")).toBeNull();
  });
});

describe("範囲の中のダイアログの id(2 つの範囲で同時に開く)", () => {
  // ★フォームの中のダイアログ(修飾の編集 ・警告の確認 ・ゴミ箱の重複の確認)は、操作しないと開かない。
  //   ⇒ 部品を 2 つの範囲の中で開いた状態で描き、id が重ならず参照先が揃うことを直接見る(中-1)。
  it("modifiers-notes ・warning-confirm-title ・pre-save-duplicate-* が重ならない", async () => {
    const step = { stepOrder: 1, moveId: 60, moveCode: "standing_light_punch" } as never;
    const movesById = new Map(MOVES.map((m) => [m.id, m as never]));
    const dialogs = (
      <>
        <ModifiersEditor
          open
          step={step}
          stepIndex={0}
          movesById={movesById}
          onSave={() => {}}
          onOpenChange={() => {}}
        />
        <SaveWarningConfirmDialog
          pendingNavigateTo="/combos/7"
          setPendingNavigateTo={() => {}}
          validationResult={null}
          onProceed={() => {}}
        />
        <PreSaveDuplicateDialog
          candidates={[{ id: 22, label: "a" }, { id: 23, label: "b" }]}
          kind="combo"
          busy={false}
          onRestore={() => {}}
          onCreateNew={() => {}}
          onCancel={() => {}}
        />
      </>
    );
    render(
      <PhysicalInputProvider>
        <DomIdScopeProvider prefix="a">{dialogs}</DomIdScopeProvider>
        <DomIdScopeProvider prefix="b">{dialogs}</DomIdScopeProvider>
      </PhysicalInputProvider>,
    );
    await flush();
    const ids = Array.from(document.querySelectorAll("[id]")).map((e) => e.id);
    for (const base of [
      "modifiers-notes",
      "warning-confirm-title",
      "pre-save-duplicate-body",
      "pre-save-duplicate-caution",
    ]) {
      expect(ids).toContain(`a-${base}`);
      expect(ids).toContain(`b-${base}`);
      expect(ids).not.toContain(base);
    }
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    // 参照(for ・aria-labelledby ・aria-describedby)の指す先がどれも在る。
    for (const el of Array.from(document.querySelectorAll("[for],[aria-labelledby],[aria-describedby]"))) {
      for (const attr of ["for", "aria-labelledby", "aria-describedby"]) {
        const v = el.getAttribute(attr);
        if (v == null) continue;
        for (const ref of v.split(/\s+/)) expect(document.getElementById(ref)).not.toBeNull();
      }
    }
  });
});

describe("ComboEditor inline を同じ画面に 2 つ描く", () => {
  // ★M56-03: タブの組を 2 つ並べて見るため、全項目の形のまま残る inline のコピー(レシピ 0 本)で描く
  //   (inline の新規は簡易登録の最小の形になり、タブを持たない)。
  async function renderTwo() {
    const a = inlineExit();
    const b = inlineExit();
    const empty = () => existing({ steps: [], stepCount: 0 });
    await renderAtList(
      <>
        <section data-testid="form-a">
          <ComboEditor mode="copy" initial={empty()} exit={a.exit} />
        </section>
        <section data-testid="form-b">
          <ComboEditor mode="copy" initial={empty()} exit={b.exit} />
        </section>
      </>,
    );
  }

  it("DOM の id が重ならず、aria の参照先が自分のフォームの中にある", async () => {
    await renderTwo();
    // ★両方ともレシピ 0 本で描く ⇒ どちらのフォームにも「保存できない理由」の段落が出て、
    //   保存ボタンの aria-describedby がそれを指す(id が 2 つ同時に DOM に在る状態で重なりを見る)。
    expect(screen.getAllByTestId("combo-editor-save-blocked-reason")).toHaveLength(2);
    const ids = Array.from(document.querySelectorAll("[id]")).map((e) => e.id);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dup).toEqual([]);
    // タブ ・パネルが 2 組ある(id で数えて 2 倍)。
    expect(document.querySelectorAll('[role="tabpanel"]').length).toBeGreaterThanOrEqual(8);
    for (const form of [tid("form-a"), tid("form-b")]) {
      for (const tabEl of within(form).getAllByRole("tab")) {
        const target = document.getElementById(tabEl.getAttribute("aria-controls")!);
        expect(target).not.toBeNull();
        expect(form.contains(target)).toBe(true);
      }
      const save = within(form).getByRole("button", { name: t("common.save") });
      const describedBy = save.getAttribute("aria-describedby");
      expect(describedBy).not.toBeNull();
      expect(form.contains(document.getElementById(describedBy!))).toBe(true);
    }
  });

  it("タブの移動の群で ↑ ／ 次を押すと、フォーカスは自分のフォームのパネルに入る", async () => {
    await renderTwo();
    const formB = tid("form-b");
    const navB = within(formB).getByTestId("combo-editor-tab-nav");
    const b0 = navB.querySelector<HTMLElement>('[tabindex="0"]')!;
    act(() => b0.focus());
    fireEvent.keyDown(b0, { key: "ArrowUp" });
    await flush();
    expect(formB.contains(document.activeElement)).toBe(true);
    expect(
      within(formB).getByTestId("combo-editor-panel-basic").contains(document.activeElement),
    ).toBe(true);

    const buttons = within(navB).getAllByRole("button");
    fireEvent.click(buttons[buttons.length > 1 ? 1 : 0]);
    await flush();
    expect(formB.contains(document.activeElement)).toBe(true);
    expect(tid("form-a").contains(document.activeElement)).toBe(false);
  });

  it("★M56-02 タブの移動の群で移ると、画面の先頭へは飛ばず、フォームの先頭へ寄せる", async () => {
    const scrollIntoView = vi.fn();
    const orig = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      await renderTwo();
      const navB = within(tid("form-b")).getByTestId("combo-editor-tab-nav");
      const buttons = within(navB).getAllByRole("button");
      fireEvent.click(buttons[buttons.length > 1 ? 1 : 0]);
      await flush();
      expect(window.scrollTo).not.toHaveBeenCalled();
      expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
      // 寄せた先は form-b のフォームの root(自分のフォーム)。
      const target = scrollIntoView.mock.contexts[0] as Element;
      expect(tid("form-b").contains(target)).toBe(true);
    } finally {
      Element.prototype.scrollIntoView = orig;
    }
  });
});

describe("★M56-06 その場の編集＝区分のプルダウン ・技を足す盤のダイアログ", () => {
  function captureBodies() {
    const bodies: Record<string, unknown>[] = [];
    routes["PATCH /api/combos/7"] = (body) => {
      bodies.push(body as Record<string, unknown>);
      return { status: 200, body: saved(7, { version: 5 }) };
    };
    routes["PUT /api/combos/7"] = (body) => {
      bodies.push(body as Record<string, unknown>);
      return { status: 200, body: saved(51) };
    };
    return bodies;
  }
  const renderCompact = async (extra: Partial<ComboDetail> = {}) => {
    const { exit } = inlineExit();
    return renderAtList(<ComboEditor mode="edit" initial={existing(extra)} exit={exit} />);
  };
  const dialog = () => screen.queryByTestId("recipe-board-dialog");
  const stepRows = () => screen.getAllByTestId("step-list-row");
  const openBoard = async () => {
    await clickAndFlush(tid("recipe-board-open"));
    expect(dialog()).not.toBeNull();
  };
  /** 盤の「中パンチ」(方向はニュートラル)＝立ち中P(id 61)。 */
  const pressMediumPunch = async () => {
    await clickAndFlush(
      within(dialog()!).getByRole("button", { name: t("controller.attack.mp.aria") }),
    );
  };

  it("頭の 1 行に「コンボ #N を編集中」・範囲の注記 ・［全部の項目を編集］を置く", async () => {
    const onOpenFullEditor = vi.fn();
    const { exit } = inlineExit();
    await renderAtList(
      <ComboEditor mode="edit" initial={existing()} exit={{ ...exit, onOpenFullEditor }} />,
    );
    const header = tid("combo-inline-editor-header");
    expect(within(header).getByTestId("combo-inline-editor-heading").textContent).toBe(
      t("comboEditor.inline.editingHeading", { id: 7 }),
    );
    expect(within(header).getByTestId("combo-inline-editor-scope-note")).toBeTruthy();
    // ★［全部の項目を編集］は頭の行にあり、保存の行には無い。
    expect(within(header).getByTestId("combo-inline-open-full-editor")).toBeTruthy();
    expect(within(tid("combo-editor-save-row")).queryByTestId("combo-inline-open-full-editor")).toBeNull();
    await clickAndFlush(tid("combo-inline-open-full-editor"));
    expect(onOpenFullEditor).toHaveBeenCalledTimes(1);
  });

  it("区分はプルダウン 2 つ。ヒット種別を選び直して PATCH で送る", async () => {
    const bodies = captureBodies();
    await renderCompact();
    const hit = tid("combo-editor-hit-type-select") as HTMLSelectElement;
    // 9 択(既存の値が入っているので「(未指定)」は無い)。
    expect(hit.options).toHaveLength(9);
    expect((tid("combo-editor-position-select") as HTMLSelectElement).options).toHaveLength(8);
    await selectAndFlush(hit, "counter");
    // ★ヒット種別は識別キー ⇒ PUT の確認を通る。
    await clickAndFlush(saveButton());
    await clickAndFlush(screen.getByRole("button", { name: t("comboEditor.putConfirm.confirm") }));
    expect(requests).toContain("PUT /api/combos/7");
    expect(bodies[0]).toMatchObject({ hitType: "counter" });
  });

  it("マス ・％で入れた値(代表値と違う 85 マス)は横に読むだけで出し、ほかの欄を直して保存しても保つ", async () => {
    const bodies = captureBodies();
    await renderCompact({ startPositionMass: 85 });
    expect((tid("combo-editor-position-select") as HTMLSelectElement).value).toBe("mid_screen");
    expect(tid("combo-editor-position-mass-readout").textContent).toBe("85 マス (53.1%)"); // i18n-allow: 画面の文言の照合
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "直したメモ" } }); // i18n-allow: 利用者の入力(fixture)
    await clickAndFlush(saveButton());
    expect(requests).toContain("PATCH /api/combos/7");
    expect(bodies[0]).toMatchObject({ startPositionMass: 85 });
  });

  it("代表値どおり ・不問のときは、マス ・％を出さない", async () => {
    await renderCompact(); // mid_screen ・80(代表値)
    expect(screen.queryByTestId("combo-editor-position-mass-readout")).toBeNull();
    await selectAndFlush(tid("combo-editor-position-select"), "");
    expect(screen.queryByTestId("combo-editor-position-mass-readout")).toBeNull();
  });

  it("選び直しは専用画面と同じ規則: 同じ区分ならマス数を保ち、別の区分なら代表値、不問なら空", async () => {
    const bodies = captureBodies();
    await renderCompact({ startPositionMass: 85 });
    const sel = tid("combo-editor-position-select");
    // 同じ区分を選び直す(select の change は同じ値でも呼べる＝ハンドラの規則を見る)。
    await selectAndFlush(sel, "mid_screen");
    expect(tid("combo-editor-position-mass-readout").textContent).toBe("85 マス (53.1%)"); // i18n-allow: 画面の文言の照合
    await selectAndFlush(sel, "corner_self");
    expect(screen.queryByTestId("combo-editor-position-mass-readout")).toBeNull(); // 代表値 12
    await clickAndFlush(saveButton());
    await clickAndFlush(screen.getByRole("button", { name: t("comboEditor.putConfirm.confirm") }));
    expect(bodies[0]).toMatchObject({ position: "corner_self", startPositionMass: 12 });
  });

  it("盤は普段は出さない。［＋ 技を足す］でダイアログに出し、物理入力の説明の行は出さない", async () => {
    await renderCompact();
    expect(screen.queryByTestId("recipe-controller-root")).toBeNull();
    expect(dialog()).toBeNull();
    await openBoard();
    const d = dialog()!;
    expect(within(d).getByTestId("recipe-controller-root")).toBeTruthy();
    expect(within(d).getByRole("heading", { name: t("comboEditor.boardDialog.addTitle") })).toBeTruthy();
    expect(within(d).getByTestId("recipe-board-dialog-append-here")).toBeTruthy();
    for (const id of [
      "recipe-gamepad-status",
      "recipe-gamepad-calibrate",
      "recipe-keyboard-status",
      "recipe-keyboard-configure",
      "recipe-gamepad-notice",
      "recipe-gamepad-readout",
    ]) {
      expect(within(d).queryByTestId(id), id).toBeNull();
    }
  });

  it("★M58-02: その場の編集はレシピの 2 段の口を通らない(ダイアログでも一覧の側でも)。行は lg で折り返さない", async () => {
    await renderCompact();
    expect(screen.queryByTestId("recipe-split-layout")).toBeNull();
    for (const row of screen.queryAllByTestId("step-list-row")) {
      expect(row.className).not.toContain("lg:flex-wrap");
    }
    await openBoard();
    expect(within(dialog()!).queryByTestId("recipe-split-layout")).toBeNull();
    expect(screen.queryByTestId("recipe-split-layout")).toBeNull();
  });

  it("盤のボタンで技を 1 つ選ぶと、末尾へ足してダイアログを閉じる", async () => {
    const bodies = captureBodies();
    await renderCompact();
    await openBoard();
    await pressMediumPunch();
    expect(dialog()).toBeNull();
    expect(stepRows()).toHaveLength(3);
    // ★レシピは識別キー ⇒ PUT の確認を通る。
    await clickAndFlush(saveButton());
    await clickAndFlush(screen.getByRole("button", { name: t("comboEditor.putConfirm.confirm") }));
    const steps = bodies[0]?.steps as Array<{ moveId?: number }> | undefined;
    expect(steps?.map((s) => s.moveId)).toEqual([60, 62, 61]);
  });

  it("全技一覧から足しても閉じる", async () => {
    await renderCompact();
    await openBoard();
    fireEvent.click(tid("recipe-pulldown-toggle"));
    fireEvent.change(tid("recipe-move-select"), { target: { value: "61" } });
    await clickAndFlush(tid("recipe-add-step"));
    expect(dialog()).toBeNull();
    expect(stepRows()).toHaveLength(3);
  });

  it("［技変更］は同じダイアログを置き換えの状態で開き、選ぶとその手を置き換えて閉じる", async () => {
    await renderCompact();
    await clickAndFlush(within(stepRows()[1]).getByTestId("step-list-replace"));
    const d = dialog()!;
    expect(d).not.toBeNull();
    expect(d.getAttribute("data-replacing")).toBe("true");
    expect(
      within(d).getByRole("heading", { name: t("comboEditor.boardDialog.replaceTitle", { n: 2 }) }),
    ).toBeTruthy();
    expect(within(d).getByTestId("recipe-board-dialog-replacing-step").textContent).toBe("波動拳"); // i18n-allow: データの名前(fixture)
    expect(within(d).queryByTestId("recipe-board-dialog-append-here")).toBeNull();
    await pressMediumPunch();
    expect(dialog()).toBeNull();
    const rows = stepRows();
    expect(rows).toHaveLength(2);
    expect(rows[1].textContent).toContain("立ち中P"); // i18n-allow: データの名前(fixture)
    expect(document.querySelector('[data-replacing="true"]')).toBeNull();
  });

  it("Esc ・［閉じる］で閉じると技変更を取り消し、それまでの入力は残る", async () => {
    await renderCompact();
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "途中のメモ" } }); // i18n-allow: 利用者の入力(fixture)
    await clickAndFlush(within(stepRows()[0]).getByTestId("step-list-replace"));
    expect(dialog()).not.toBeNull();
    fireEvent.keyDown(dialog()!, { key: "Escape" });
    await flush();
    expect(dialog()).toBeNull();
    expect(document.querySelector('[data-replacing="true"]')).toBeNull();
    expect((tid("combo-editor-memo") as HTMLTextAreaElement).value).toBe("途中のメモ"); // i18n-allow: 利用者の入力(fixture)
    await openBoard();
    await clickAndFlush(tid("recipe-board-dialog-close"));
    expect(dialog()).toBeNull();
    expect(stepRows()).toHaveLength(2);
  });

  it("キャラ固有状態は枠なしの 1 行(見出し ・隠すを出さない)", async () => {
    routes["GET /api/games/1/characters"] = {
      status: 200,
      body: {
        items: [
          {
            ...CHARS[0],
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
        ],
      },
    };
    await renderCompact();
    const section = tid("combo-editor-custom-states-section");
    expect(section.tagName).toBe("DIV");
    expect(within(section).queryByRole("button", { name: new RegExp(t("common.hide")) })).toBeNull();
    expect(section.textContent).toContain("電刃錬気"); // i18n-allow: データの名前(fixture)
  });

  it("専用画面(exit=page)は今のまま: 盤 ・入力方式 ・区分のボタン ・物理入力の説明の行を出し、［＋ 技を足す］は無い", async () => {
    window.history.replaceState(null, "", "/combos/7/edit");
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const r = render(
      <QueryClientProvider client={qc}>
        <PhysicalInputProvider>
          <BrowserRouter useTransitions={false}>
            <NavigationGuardProvider>
              <ComboEditor mode="edit" initial={existing()} />
            </NavigationGuardProvider>
          </BrowserRouter>
        </PhysicalInputProvider>
      </QueryClientProvider>,
    );
    unmountCurrent = r.unmount;
    await flush();
    expect(screen.queryByTestId("recipe-controller-root")).not.toBeNull();
    expect(screen.queryByTestId("recipe-keyboard-status")).not.toBeNull();
    expect(screen.queryByTestId("recipe-board-open")).toBeNull();
    // ★M58-02: 専用画面は 2 段の口を通り、盤が左の段に入る。
    expect(
      within(screen.getByTestId("recipe-split-board")).queryByTestId("recipe-controller-root"),
    ).not.toBeNull();
    expect(screen.queryByTestId("combo-editor-position-select")).toBeNull();
    expect(document.querySelector('[data-testid^="combo-editor-position-mode"]')).not.toBeNull();
    expect(screen.queryByTestId("combo-editor-position-corner_self")).not.toBeNull();
  });
});

// ★★M56-03: コンボ一覧の簡易登録＝その場の「新規」(exit=inline ・mode=new)。
//   ★新規は最小の形(§1.1 の決定 3)・コピーは今の全項目のまま ⇒ 2 つを別々のテストで見る(E-950)。
describe("★M56-03 簡易登録(その場の新規)", () => {
  const hasPrefix = (prefix: string) =>
    document.querySelector(`[data-testid^="${prefix}"]`) != null;
  const dialog = () => screen.queryByTestId("recipe-board-dialog");

  /** 保存の本文(POST /api/combos)を控える。 */
  function capturePost() {
    const bodies: Record<string, unknown>[] = [];
    routes["POST /api/combos"] = (body) => {
      bodies.push(body as Record<string, unknown>);
      return { status: 201, body: saved(50) };
    };
    return bodies;
  }

  /** 簡易登録の面で、盤のダイアログから「中パンチ」(立ち中P＝id 61)を 1 手足す。 */
  async function addMediumPunchCompact() {
    await clickAndFlush(tid("recipe-board-open"));
    expect(dialog()).not.toBeNull();
    await clickAndFlush(
      within(dialog()!).getByRole("button", { name: t("controller.attack.mp.aria") }),
    );
    expect(dialog()).toBeNull();
  }

  it("新規は最小の形: 2 段組 ・タブなし ・頭の行にキャラ名 ・仮登録のトグル(既定オン)。キャラの欄 ・出さない欄 ・セットプレイの登録は無い", async () => {
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="new" initialCharacterId={1} exit={exit} />);
    expect(tid("combo-editor-inline-layout")).toBeTruthy();
    expect(screen.queryByTestId("combo-editor-tab-nav")).toBeNull();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(tid("combo-inline-editor-heading").textContent).toBe(
      t("comboEditor.inline.creatingHeading", { name: "リュウ" }), // i18n-allow: データの名前(fixture)
    );
    expect(tid("combo-inline-editor-scope-note").textContent).toBe(
      t("comboEditor.inline.createScopeNote"),
    );
    // キャラは一覧の対象キャラに固定(§9.4-1 の決定): 「このコンボのキャラ」の欄(選ぶ口)は出さない。
    expect(document.body.textContent).not.toContain(t("comboEditor.characterField"));
    // 仮登録のトグルは出し、既定はオン(§9.4-2 の決定)。昇格の口は無い。
    expect(tid("combo-editor-draft-checkbox").getAttribute("aria-checked")).toBe("true");
    expect(screen.queryByTestId("promote-to-final-button")).toBeNull();
    for (const prefix of [
      "combo-editor-opponent-stance",
      "combo-editor-opponent-size",
      "combo-editor-starter-meaty",
      "combo-editor-carry-mode",
      "combo-editor-drive-damage",
      "combo-editor-sa-consumed",
      "combo-editor-mycombo-status",
      "combo-editor-link",
    ]) {
      expect(hasPrefix(prefix), prefix).toBe(false);
    }
    expect(screen.queryByRole("button", { name: t("comboEditor.setupSection.linkExisting") })).toBeNull();
    // 盤は普段は出さず、［＋ 技を足す］でダイアログ。
    expect(screen.queryByTestId("recipe-controller-root")).toBeNull();
    expect(tid("recipe-board-open")).toBeTruthy();
  });

  it("コピーは全項目のまま: タブ ・キャラの欄 ・セットプレイの登録 ・出さない欄がある(2 段組 ・頭の行は無い)", async () => {
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="copy" initial={existing()} exit={exit} />);
    expect(screen.queryByTestId("combo-editor-inline-layout")).toBeNull();
    expect(screen.queryByTestId("combo-inline-editor-heading")).toBeNull();
    expect(tid("combo-editor-tab-nav")).toBeTruthy();
    expect(screen.getAllByRole("tab").length).toBeGreaterThan(1);
    expect(document.body.textContent).toContain(t("comboEditor.characterField"));
    expect(hasPrefix("combo-editor-opponent-stance")).toBe(true);
    expect(
      screen.getByRole("button", { name: t("comboEditor.setupSection.linkExisting") }),
    ).toBeTruthy();
    // コピーの仮登録は今の既定(元の行の値)のまま。
    expect(tid("combo-editor-draft-checkbox").getAttribute("aria-checked")).toBe("false");
  });

  it("編集は今の最小の形のまま(仮登録のトグルを出さない)", async () => {
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="edit" initial={existing()} exit={exit} />);
    expect(tid("combo-editor-inline-layout")).toBeTruthy();
    expect(screen.queryByTestId("combo-editor-draft-checkbox")).toBeNull();
    expect(tid("combo-inline-editor-heading").textContent).toBe(
      t("comboEditor.inline.editingHeading", { id: 7 }),
    );
  });

  it("開いただけでは保存していない変更にならない(仮登録の既定オンは利用者の入力ではない)", async () => {
    const onDirtyChange = vi.fn();
    const { exit } = inlineExit();
    await renderAtList(
      <ComboEditor
        mode="new"
        initialCharacterId={1}
        exit={{ ...(exit as Extract<ComboEditorExit, { kind: "inline" }>), onDirtyChange }}
      />,
    );
    expect(onDirtyChange).toHaveBeenCalled();
    expect(onDirtyChange.mock.calls.every(([d]) => d === false)).toBe(true);
    await addMediumPunchCompact();
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
  });

  it("既定のまま保存すると仮登録で作る(POST ・isDraft=true)。onSaved に新しい id を渡し、画面を移らない", async () => {
    const bodies = capturePost();
    const { exit, onSaved } = inlineExit();
    await renderAtList(<ComboEditor mode="new" initialCharacterId={1} exit={exit} />);
    await addMediumPunchCompact();
    await waitDebounce();
    await clickAndFlush(saveButton());
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({ characterId: 1, isDraft: true });
    expect((bodies[0].steps as Array<{ moveId?: number }>).map((s) => s.moveId)).toEqual([61]);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0][0]).toMatchObject({ comboId: 50, replacedFromId: null, via: "save" });
    expectStayed();
  });

  it("トグルを外して保存すると本登録(isDraft=false)。必須(ダメージ ・有利フレーム)が欠けていれば今の検証のまま止まり、誤りを出す", async () => {
    const bodies = capturePost();
    const { exit, onSaved } = inlineExit();
    await renderAtList(<ComboEditor mode="new" initialCharacterId={1} exit={exit} />);
    await addMediumPunchCompact();
    await clickAndFlush(tid("combo-editor-draft-checkbox"));
    expect(tid("combo-editor-draft-checkbox").getAttribute("aria-checked")).toBe("false");
    await waitDebounce();
    await clickAndFlush(saveButton());
    // 本登録の必須の検査(VAL-C15 と対のフロントの検査)が止める。検証の規則は変えていない。
    expect(bodies).toHaveLength(0);
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getAllByText(t("comboEditor.formError.requiredPublished"), { exact: false }).length).toBeGreaterThan(0);
    // ダメージ ・有利フレームを入れれば本登録で作る。
    fireEvent.change(tid("combo-editor-damage"), { target: { value: "1800" } });
    fireEvent.change(tid("combo-editor-knockdown-advantage"), { target: { value: "20" } });
    await waitDebounce();
    await clickAndFlush(saveButton());
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({ isDraft: false, damage: 1800, knockdownAdvantage: 20 });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it("出さない欄は、専用画面の新規で何も触らずに保存したときと同じ値で送る", async () => {
    // (1) 専用画面(exit 省略)の新規: 仮登録のトグルを入れ(本登録はダメージ ・有利が要るため)、
    //     全技一覧から立ち中P を 1 手足して保存。ほかの欄には触らない。
    const pageBodies = capturePost();
    await renderAtList(<ComboEditor mode="new" initialCharacterId={1} />);
    await clickAndFlush(tid("combo-editor-draft-checkbox"));
    fireEvent.click(tid("recipe-pulldown-toggle"));
    fireEvent.change(tid("recipe-move-select"), { target: { value: "61" } });
    await clickAndFlush(tid("recipe-add-step"));
    await waitDebounce();
    await clickAndFlush(saveButton());
    expect(pageBodies).toHaveLength(1);
    unmountCurrent?.();
    unmountCurrent = null;
    await flush();

    // (2) 簡易登録: 盤のダイアログから同じ技を 1 手足して保存。
    const inlineBodies = capturePost();
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="new" initialCharacterId={1} exit={exit} />);
    await addMediumPunchCompact();
    await waitDebounce();
    await clickAndFlush(saveButton());
    expect(inlineBodies).toHaveLength(1);

    // ★本文がまるごと同じ(仮登録はどちらも true。簡易登録は既定、専用画面はトグルを入れた)。
    expect(inlineBodies[0]).toEqual(pageBodies[0]);
    expect(inlineBodies[0].isDraft).toBe(true);
    // 指示書 §4.4 の表の値(出さない欄)。
    expect(inlineBodies[0]).toMatchObject({
      opponentStance: "any",
      opponentSize: null,
      starterMeaty: false,
      carryDistanceMass: null,
      driveDamage: null,
      saGaugeConsumed: 0,
      driveGaugeConsumed: 0,
      link: null,
      videoPath: null,
      imagePath: null,
      okiOptions: [],
      okiVerified: false,
      tagIds: [],
    });
  });

  it("ゴミ箱の同じものを復元(レビュー 中-2): 簡易登録の形でも onSaved(via=restore)が呼ばれ、画面を移らない", async () => {
    routes["POST /api/combos/check-duplicate"] = (body) => ({
      status: 200,
      body: {
        duplicates: [],
        deletedDuplicates: (body as { steps?: unknown[] }).steps?.length
          ? [{ id: 22, memo: "捨てた方" }, { id: 23, memo: "" }] // i18n-allow: 利用者のデータ(fixture)
          : [],
      },
    });
    routes["POST /api/combos/22/restore"] = { status: 200, body: { ...saved(22), warnings: [] } };
    const bodies = capturePost();
    const { exit, onSaved } = inlineExit();
    await renderAtList(<ComboEditor mode="new" initialCharacterId={1} exit={exit} />);
    expect(tid("combo-editor-inline-layout")).toBeTruthy();
    // ★ゴミ箱の確かめは本登録だけに掛かる(comboEditorTrashCheck.ts＝仮登録は見ない)。⇒ トグルを外し、必須の 2 欄を入れる。
    await addMediumPunchCompact();
    await clickAndFlush(tid("combo-editor-draft-checkbox"));
    fireEvent.change(tid("combo-editor-damage"), { target: { value: "1000" } });
    fireEvent.change(tid("combo-editor-knockdown-advantage"), { target: { value: "20" } });
    await waitDebounce();
    await clickAndFlush(saveButton());
    await clickAndFlush(tid("pre-save-duplicate-option-22"));
    await clickAndFlush(tid("pre-save-duplicate-restore"));

    expect(requests).toContain("POST /api/combos/22/restore");
    expect(bodies).toHaveLength(0);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0][0]).toMatchObject({ comboId: 22, via: "restore" });
    expectStayed();
  });

  it("キャラ一覧の取得中: 頭の行は名前なしで出し、届いたらキャラ名を出す(E-953)", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => {
      release = r;
    });
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/games/1/characters") await gate;
      return fakeFetch(input, init);
    });
    const { exit } = inlineExit();
    await renderAtList(<ComboEditor mode="new" initialCharacterId={1} exit={exit} />);
    expect(tid("combo-inline-editor-heading").textContent).toBe(
      t("comboEditor.inline.creatingHeadingPlain"),
    );
    expect(tid("combo-editor-inline-layout")).toBeTruthy();
    await act(async () => {
      release();
    });
    await flush();
    expect(tid("combo-inline-editor-heading").textContent).toBe(
      t("comboEditor.inline.creatingHeading", { name: "リュウ" }), // i18n-allow: データの名前(fixture)
    );
  });

  // ★★M59-01(§4.1): ［詳細登録］は、直しかけなら面の値を呼び手へ渡す(呼び手が遷移の state に入れる)。
  it("［詳細登録］: 直しかけなら面の値(引き継ぐ欄 ・レシピ ・キャラ)を渡し、未編集なら何も渡さない", async () => {
    const onOpenFullEditor = vi.fn();
    const { exit } = inlineExit();
    await renderAtList(
      <ComboEditor
        mode="new"
        initialCharacterId={1}
        exit={{ ...(exit as Extract<ComboEditorExit, { kind: "inline" }>), onOpenFullEditor }}
      />,
    );
    // 未編集＝今と同じ(キャラだけ)。
    await clickAndFlush(tid("combo-inline-open-full-editor"));
    expect(onOpenFullEditor).toHaveBeenLastCalledWith(undefined);
    // 直しかけ。
    fireEvent.change(tid("combo-editor-damage"), { target: { value: "1500" } });
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "引き継ぐ" } }); // i18n-allow: 利用者の入力(fixture)
    await selectAndFlush(tid("combo-editor-hit-type-select"), "counter");
    await addMediumPunchCompact();
    await clickAndFlush(tid("combo-inline-open-full-editor"));
    const carry = onOpenFullEditor.mock.calls.at(-1)?.[0];
    expect(carry).toMatchObject({
      kind: "quickCreateCarry",
      characterId: 1,
      basic: { isDraft: true, damage: "1500", hitType: "counter", memo: "引き継ぐ" }, // i18n-allow: 利用者の入力(fixture)
    });
    expect(carry.steps.map((st: { moveId?: number }) => st.moveId)).toEqual([61]);
    // 出していない欄は送らない(受け取る側が新規の既定値を使う)。
    expect(carry.basic).not.toHaveProperty("tagIds");
    expect(carry.basic).not.toHaveProperty("opponentStance");
  });

  it("その場の編集の［全部の項目を編集］は、直しかけでも何も渡さない(今のまま)", async () => {
    const onOpenFullEditor = vi.fn();
    const { exit } = inlineExit();
    await renderAtList(
      <ComboEditor
        mode="edit"
        initial={existing()}
        exit={{ ...(exit as Extract<ComboEditorExit, { kind: "inline" }>), onOpenFullEditor }}
      />,
    );
    fireEvent.change(tid("combo-editor-memo"), { target: { value: "直しかけ" } }); // i18n-allow: 利用者の入力(fixture)
    await flush();
    await clickAndFlush(tid("combo-inline-open-full-editor"));
    expect(onOpenFullEditor).toHaveBeenLastCalledWith(undefined);
  });
});
