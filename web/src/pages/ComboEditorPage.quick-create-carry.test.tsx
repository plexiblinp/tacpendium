import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { BrowserRouter, Link, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NavigationGuardProvider } from "@/features/navigation-guard/NavigationGuardProvider";
import { PhysicalInputProvider } from "@/features/physical-input/PhysicalInputProvider";
import {
  buildQuickCreateCarry,
  type QuickCreateCarry,
} from "@/features/combo/quickCreateCarry";
import { initialBasic } from "@/features/combo/comboEditorForm";
import i18n from "@/lib/i18n";

import { ComboEditorPage } from "./ComboEditorPage";

// ★★M59-01: 簡易登録の［詳細登録］から引き継いだ値(遷移の state)を、専用の新規登録画面が受け取る。
//   本物の ComboEditor ・離脱ガード(provider ・番人の履歴)・BrowserRouter(window.history)を使う。
//   見ること＝受け取り(§4.2)・1 回だけ(§4.3)・離脱ガード(§4.4)。

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

type Reply = { status: number; body?: unknown };
type Route_ = Reply | ((body: unknown) => Reply);
let routes: Record<string, Route_> = {};
const posted: Record<string, unknown>[] = [];

const DENJIN = {
  code: "denjin_charge",
  name_ja: "電刃錬気", // i18n-allow: データの名前(fixture)
  name_en: "Denjin Charge",
  type: "flag",
  value_definition: { kind: "boolean" },
};
/** id 1 ＝キャラ固有状態を持たない ／ id 2 ＝持つ。 */
const CHARS = [
  { id: 1, gameId: 1, code: "ryu", nameJa: "リュウ", nameEn: "Ryu" }, // i18n-allow: データの名前(fixture)
  {
    id: 2,
    gameId: 1,
    code: "ken",
    nameJa: "ケン", // i18n-allow: データの名前(fixture)
    nameEn: "Ken",
    customStates: JSON.stringify({ states: [DENJIN] }),
  },
];
const move = (id: number, characterId: number, code: string, category: string) => ({
  id,
  characterId,
  code,
  category,
  nameJa: code,
  nameEn: code,
  isAerial: false,
  setupOnly: false,
  isDerived: false,
});

function baseRoutes(): Record<string, Route_> {
  const r: Record<string, Route_> = {
    "GET /api/config": { status: 200, body: { defaults: { characterId: 1, presetId: 1 } } },
    "GET /api/games/1/characters": { status: 200, body: { items: CHARS } },
    "GET /api/presets": { status: 200, body: [] },
    "GET /api/tags": { status: 200, body: [] },
    "GET /api/tags?include_usage=true": { status: 200, body: [] },
    "GET /api/tags?category=mycombo_status": { status: 200, body: [] },
    "POST /api/combos/check-duplicate": {
      status: 200,
      body: { duplicates: [], deletedDuplicates: [] },
    },
    "POST /api/combos": (body) => {
      posted.push(body as Record<string, unknown>);
      return { status: 201, body: { id: 50, characterId: 1, version: 1, tags: [], steps: [] } };
    },
  };
  for (const c of [1, 2]) {
    r[`GET /api/moves?character_id=${c}`] = {
      status: 200,
      body: { items: [move(60 + c * 100, c, "standing_light_punch", "normal"), move(62 + c * 100, c, "hadoken", "special")] },
    };
    r[`GET /api/characters/${c}/command-index`] = { status: 200, body: { characterId: c, entries: {} } };
    r[`GET /api/characters/${c}/motion-commands`] = { status: 200, body: { characterId: c, commands: [] } };
    r[`GET /api/presets/1/aliases?character_id=${c}`] = { status: 200, body: [] };
    r[`GET /api/setups?characterId=${c}`] = { status: 200, body: { items: [] } };
  }
  return r;
}

async function fakeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === "string" ? input : input.toString();
  const method = (init?.method ?? "GET").toUpperCase();
  const body = init?.body == null ? undefined : JSON.parse(String(init.body));
  const route = routes[`${method} ${url}`];
  const reply: Reply =
    route === undefined
      ? { status: 404, body: { error: { code: "not_found", message: "not_found" } } }
      : typeof route === "function"
        ? route(body)
        : route;
  if (reply.status === 204) return new Response(null, { status: 204 });
  return new Response(reply.body === undefined ? "" : JSON.stringify(reply.body), {
    status: reply.status,
    headers: { "Content-Type": "application/json" },
  });
}

async function flush() {
  for (let i = 0; i < 8; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

const H = window.history;
const origHistory = { pushState: H.pushState, replaceState: H.replaceState, go: H.go };
let historyCalls: string[] = [];
const SENTINEL_KEY = "__tacpendiumNavigationGuardSentinel";
const isSentinel = (st: unknown) => st != null && typeof st === "object" && SENTINEL_KEY in st;

let unmountCurrent: (() => void) | null = null;

/** 新規登録画面を、指定の遷移の state で開く(一覧から navigate で来たときと同じ history.state の形)。 */
async function openNew(path: string, usr: unknown) {
  origHistory.replaceState.call(H, { usr, key: "carry", idx: 1 }, "", path);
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
              <Route path="/combos/new" element={<ComboEditorPage />} />
              <Route path="*" element={<p data-testid="probe-elsewhere">elsewhere</p>} />
            </Routes>
            {/* フッターのナビ(画面内のリンク)の代わり。 */}
            <Link to="/combos">footer-link</Link>
          </NavigationGuardProvider>
        </BrowserRouter>
      </PhysicalInputProvider>
    </QueryClientProvider>,
  );
  unmountCurrent = r.unmount;
  await flush();
  return r;
}

const tid = (id: string) => screen.getByTestId(id);
const armed = () => screen.queryByTestId("unsaved-changes-armed");
const guardDialog = () => screen.queryByTestId("unsaved-changes-dialog");
/** 仮登録のトグル(Switch＝role="switch" ・aria-checked)が入っているか。 */
const draftOn = () => tid("combo-editor-draft-checkbox").getAttribute("aria-checked") === "true";

function carryFor(characterId: number, extra: Partial<QuickCreateCarry["basic"]> = {}): QuickCreateCarry {
  const basic = {
    ...initialBasic(undefined, characterId),
    isDraft: true,
    damage: "2100",
    knockdownAdvantage: "",
    driveAvailableAtStart: "4",
    saAvailableAtStart: "2",
    position: "corner_self",
    startPositionMass: "150",
    hitType: "counter",
    memo: "引き継ぐメモ", // i18n-allow: 利用者の入力(fixture)
    ...extra,
  };
  return buildQuickCreateCarry(basic, [
    { stepOrder: 1, moveId: 60 + characterId * 100, moveCode: "standing_light_punch" },
    { stepOrder: 2, moveId: 62 + characterId * 100, moveCode: "hadoken" },
  ]);
}

beforeEach(async () => {
  await i18n.changeLanguage("ja");
  try {
    window.localStorage.clear();
    window.sessionStorage.clear();
  } catch {
    // 読めない環境では何もしない
  }
  routes = baseRoutes();
  posted.length = 0;
  vi.stubGlobal("fetch", fakeFetch);
  H.pushState = function (st: unknown, unused: string, url?: string | URL | null) {
    historyCalls.push(`${isSentinel(st) ? "sentinel " : ""}push ${String(url ?? "")}`);
    return origHistory.pushState.call(H, st, unused, url);
  };
  H.replaceState = function (st: unknown, unused: string, url?: string | URL | null) {
    historyCalls.push(`${isSentinel(st) ? "sentinel " : ""}replace ${String(url ?? "")}`);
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

describe("ComboEditorPage: 簡易登録からの引き継ぎ(M59-01)", () => {
  describe.each([
    ["キャラ固有状態を持たないキャラ", 1, {}],
    ["キャラ固有状態を持つキャラ", 2, { denjin_charge: true }],
  ] as const)("%s", (_name, characterId, customStates) => {
    it("受け取った値を初期値として描き、保存すると全項目が送られる(出していない欄は新規の既定値)", async () => {
      await openNew(`/combos/new?character=${characterId}`, carryFor(characterId, { customStates }));
      expect((tid("combo-editor-memo") as HTMLTextAreaElement).value).toBe("引き継ぐメモ"); // i18n-allow: 利用者の入力(fixture)
      expect((tid("combo-editor-damage") as HTMLInputElement).value).toBe("2100");
      expect((tid("combo-editor-drive-available") as HTMLInputElement).value).toBe("4");
      expect((tid("combo-editor-sa-available") as HTMLInputElement).value).toBe("2");
      expect(draftOn()).toBe(true);
      fireEvent.click(screen.getByRole("button", { name: i18n.t("common.save") }));
      await flush();
      expect(posted).toHaveLength(1);
      const body = posted[0];
      expect(body).toMatchObject({
        characterId,
        isDraft: true,
        damage: 2100,
        driveAvailableAtStart: 4,
        saAvailableAtStart: 2,
        position: "corner_self",
        startPositionMass: 150,
        hitType: "counter",
        memo: "引き継ぐメモ", // i18n-allow: 利用者の入力(fixture)
        // 出していない欄＝state が無いときの新規と同じ既定値。
        opponentStance: "any",
        saGaugeConsumed: 0,
        driveGaugeConsumed: 0,
        starterMeaty: false,
        okiVerified: false,
      });
      expect((body.steps as { moveId: number }[]).map((s) => s.moveId)).toEqual([
        60 + characterId * 100,
        62 + characterId * 100,
      ]);
      if (characterId === 2) {
        expect(JSON.stringify(body.situation)).toContain("denjin_charge");
      } else {
        expect(body.situation ?? null).toBeNull();
      }
    });
  });

  it("仮登録のトグルは受け取った値で始まる(外して［詳細登録］したら本登録)", async () => {
    await openNew("/combos/new?character=1", carryFor(1, { isDraft: false }));
    expect(draftOn()).toBe(false);
  });

  it("キャラが ?character= と違えば捨て、今の新規として開く(未保存にもならない)", async () => {
    await openNew("/combos/new?character=2", carryFor(1));
    expect((tid("combo-editor-memo") as HTMLTextAreaElement).value).toBe("");
    expect(draftOn()).toBe(false);
    expect(armed()).toBeNull();
  });

  it("受け取りは 1 回だけ: 同じ URL のまま state を消し(replace)、その後で番人を積む(目印を潰さない)", async () => {
    await openNew("/combos/new?character=1", carryFor(1));
    // ★順序: state を消す replace → 番人の push。逆だと replace が番人の目印を消す。
    const relevant = historyCalls.filter((c) => !c.startsWith("go "));
    expect(relevant[0]).toBe("replace /combos/new?character=1");
    expect(relevant[1]).toBe("sentinel push ");
    expect(isSentinel(window.history.state)).toBe(true);
    // 番人の下(画面自身のエントリ)の state も、番人の複製も、引き継ぎを持たない。
    expect((window.history.state as { usr?: unknown }).usr ?? null).toBeNull();
    expect((window.history.state as { idx?: unknown }).idx).toBe(1);
  });

  it("再読込 ・保存の後の「戻る」で同じエントリへ戻っても、引き継いだ値では開かない", async () => {
    await openNew("/combos/new?character=1", carryFor(1));
    // 同じエントリの今の state(消した後)のまま、画面を作り直す(再読込 ・戻るの再訪と同じ入力)。
    const after = window.history.state as { usr?: unknown };
    unmountCurrent?.();
    unmountCurrent = null;
    await flush();
    await openNew("/combos/new?character=1", after.usr ?? null);
    expect((tid("combo-editor-memo") as HTMLTextAreaElement).value).toBe("");
    expect(armed()).toBeNull();
  });

  it("離脱ガード: 受け取ったときは、何も触らずに画面内のリンクで離れようとすると確かめが出る", async () => {
    await openNew("/combos/new?character=1", carryFor(1));
    expect(armed()).not.toBeNull();
    fireEvent.click(screen.getByText("footer-link"));
    await flush();
    expect(guardDialog()).not.toBeNull();
    expect(screen.queryByTestId("probe-elsewhere")).toBeNull();
  });

  it("離脱ガード: 受け取らなかったとき(state なし)は今のまま＝何も触らなければ確かめずに離れる", async () => {
    await openNew("/combos/new?character=1", null);
    expect(armed()).toBeNull();
    fireEvent.click(screen.getByText("footer-link"));
    await flush();
    expect(guardDialog()).toBeNull();
    expect(screen.getByTestId("probe-elsewhere")).toBeTruthy();
  });

  it("離脱ガード: 保存した後は確かめない(保存の後の遷移で止まらない)", async () => {
    await openNew("/combos/new?character=1", carryFor(1));
    fireEvent.click(screen.getByRole("button", { name: i18n.t("common.save") }));
    await flush();
    expect(posted).toHaveLength(1);
    expect(guardDialog()).toBeNull();
    expect(armed()).toBeNull();
    expect(screen.getByTestId("probe-elsewhere")).toBeTruthy();
  });
});
