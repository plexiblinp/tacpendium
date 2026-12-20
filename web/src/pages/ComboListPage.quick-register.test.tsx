import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ComboEditorExit } from "@/features/combo/comboEditorExit";
import type { QuickCreateCarry } from "@/features/combo/quickCreateCarry";
import type { ComboDetail, ComboSummary } from "@/features/combo/types";
import { NavigationGuardProvider } from "@/features/navigation-guard/NavigationGuardProvider";
import { useUnsavedChangesGuard } from "@/features/navigation-guard/useUnsavedChangesGuard";
import i18n from "@/lib/i18n";
import { queryKeys } from "@/lib/query-keys";

import ComboListPage from "./ComboListPage";

// M56-03: コンボ一覧からの簡易登録(表の先頭の登録の面)。
// ★フォームそのもの(最小の形 ・仮登録 ・送る値)は ComboEditor.inline.test.tsx が見る。
//   ここでは一覧の側＝入口 ・先頭に開く ・面は 1 つ ・確かめ ・保存の後を見るため、フォームを
//   「出口の callback を呼ぶだけの偽物」に差し替える(ComboListPage.inline-edit.test.tsx と同じ線)。
//   ★離脱ガード(provider ・番人の履歴)は本物を使う。

vi.mock("@/components/Header", () => ({ default: () => null }));
vi.mock("@/hooks/useIsMobile", () => ({ useIsMobile: vi.fn(() => false) }));
// ★束 12(followup `combolistpage-tests-timeout-under-load`): 行ごとのステータスの欄(Radix の Select)が、
//   50 行の表の描画の約 7 割を占めた(4 コアで単独に測った値＝描画 382 → 117ms ・ページ送り 529 → 163ms。
//   レシピの表示〔RecipeText〕は差が無かった)。本ファイルはステータスの欄を見ないので、軽い置き物にする。
//   ★ステータスの欄そのもの(開いている行で無効になる等)は ComboListPage.inline-edit.test.tsx が本物で見る。
vi.mock("@/features/mycombo/components/MyComboStatusSelect", () => ({
  default: () => <span data-testid="stub-mycombo-status-select" />,
}));
vi.mock("@/features/mycombo/components/CharacterSelector", () => ({
  default: ({ onChange }: { onChange: (id: number) => void }) => (
    <button type="button" onClick={() => onChange(2)}>
      fake-character-2
    </button>
  ),
}));

/** ★M59-01: 偽のフォームが［詳細登録］で渡す引き継ぎ(形は quickCreateCarry.ts)。 */
const FAKE_CARRY: QuickCreateCarry = {
  kind: "quickCreateCarry",
  characterId: 1,
  basic: {
    isDraft: true,
    damage: "1800",
    knockdownAdvantage: "",
    driveAvailableAtStart: "",
    saAvailableAtStart: "",
    position: "",
    startPositionMass: "",
    hitType: "normal",
    customStates: {},
    memo: "fake-memo",
  },
  steps: [{ stepOrder: 1, moveId: 10 }],
};

/** 偽のフォームの「保存」が呼び手へ渡す id。 */
let nextSavedId = 99;

function FakeEditor({
  mode,
  initial,
  initialCharacterId,
  exit,
}: {
  mode: "new" | "edit" | "copy";
  initial?: ComboDetail;
  initialCharacterId?: number;
  exit: ComboEditorExit;
}) {
  const [dirty, setDirty] = useState(false);
  const qc = useQueryClient();
  useUnsavedChangesGuard(dirty);
  const inline = exit.kind === "inline" ? exit : null;
  const onDirtyChange = inline?.onDirtyChange;
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [onDirtyChange, dirty]);
  if (!inline) return null;
  return (
    <div
      data-testid="fake-editor"
      data-mode={mode}
      data-id={initial?.id ?? ""}
      data-character={initialCharacterId ?? ""}
    >
      <button type="button" onClick={() => setDirty(true)}>
        fake-dirty
      </button>
      <button
        type="button"
        onClick={() => {
          void qc.invalidateQueries({ queryKey: queryKeys.combos.all() });
          setDirty(false);
          inline.onSaved({
            comboId: mode === "new" ? nextSavedId : initial!.id,
            combo: null,
            replacedFromId: null,
            via: "save",
          });
        }}
      >
        fake-save
      </button>
      <button type="button" onClick={inline.onCancel}>
        fake-cancel
      </button>
      {inline.onOpenFullEditor && (
        <button type="button" onClick={() => inline.onOpenFullEditor?.()}>
          fake-full
        </button>
      )}
      {/* ★M59-01: 本物のフォームは直しかけのとき面の値を渡す(ComboEditor.tsx)。その形を真似る。 */}
      {inline.onOpenFullEditor && (
        <button type="button" onClick={() => inline.onOpenFullEditor?.(FAKE_CARRY)}>
          fake-full-carry
        </button>
      )}
    </div>
  );
}

vi.mock("@/features/combo/components/ComboEditor", () => ({ ComboEditor: FakeEditor }));
vi.mock("@/features/combo/components/ComboEditorLoader", () => ({
  ComboEditorLoader: ({
    comboId,
    children,
  }: {
    comboId: number;
    children: (initial: ComboDetail) => React.ReactNode;
  }) => <>{children({ id: comboId, version: 1 } as ComboDetail)}</>,
}));

function combo(id: number): ComboSummary {
  return {
    id,
    characterId: 1,
    isDraft: false,
    affectedByGameUpdate: false,
    affectedMoves: [],
    stepCount: 1,
    defaultRecipe: "5LP",
    starterMoveCode: "5LP",
    version: 1,
    createdAt: "2026-08-25T00:00:00Z",
    updatedAt: "2026-08-25T00:00:00Z",
    tags: [],
    setups: [],
  };
}

let ids: number[] = [];
let comboRequests: URLSearchParams[] = [];

function LocationProbe() {
  const loc = useLocation();
  return (
    <>
      <div data-testid="probe-search">{loc.search}</div>
      <div data-testid="probe-path">{loc.pathname}</div>
      <div data-testid="probe-state">{JSON.stringify(loc.state ?? null)}</div>
    </>
  );
}

function renderPage(initial = "/combos") {
  comboRequests = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = typeof input === "string" ? input : String(input);
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    if (url.startsWith("/api/combos")) {
      const q = new URLSearchParams(url.split("?")[1] ?? "");
      comboRequests.push(q);
      const limit = Number(q.get("limit") ?? 100);
      const offset = Number(q.get("offset") ?? 0);
      const items = ids.slice(offset, offset + limit).map(combo);
      return json({ items, count: items.length, total: ids.length });
    }
    if (url.includes("/characters")) {
      return json({ items: [{ id: 1, nameJa: "リュウ", nameEn: "Ryu" }] }); // i18n-allow: データの名前(fixture)
    }
    if (url.startsWith("/api/tags")) return json([]);
    if (url.startsWith("/api/moves")) return json({ items: [] });
    return json({});
  });
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false} initialEntries={[initial]}>
        <NavigationGuardProvider>
          <ComboListPage />
          <LocationProbe />
        </NavigationGuardProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const t = (k: string, o?: Record<string, unknown>) => i18n.t(k, o) as string;
const search = () => new URLSearchParams(screen.getByTestId("probe-search").textContent ?? "");
const path = () => screen.getByTestId("probe-path").textContent;
const probeState = () => JSON.parse(screen.getByTestId("probe-state").textContent ?? "null") as unknown;
const openButton = () => screen.getByRole("button", { name: t("comboList.quickCreate.openAria") });
// ★印(testid)で引く: 確かめのダイアログが開いている間は、ダイアログの外が aria-hidden になり役割では引けない。
const createRegion = () => screen.queryByTestId("combo-inline-create");
const toggleOf = (id: number) =>
  screen.getByRole("button", { name: t("comboList.inlineEdit.openAria", { id }) });
const editors = () => screen.queryAllByTestId("fake-editor");
const discardDialog = () => screen.queryByTestId("inline-edit-discard-dialog");
const isSentinelState = () => {
  const st = window.history.state as Record<string, unknown> | null;
  return !!st && "__tacpendiumNavigationGuardSentinel" in st;
};

async function openCreateAndDirty(user: ReturnType<typeof userEvent.setup>) {
  await user.click(openButton());
  await user.click(within(createRegion()!).getByText("fake-dirty"));
  await screen.findByTestId("unsaved-changes-armed");
}

beforeEach(async () => {
  await i18n.changeLanguage("ja");
  try {
    window.sessionStorage.clear();
    window.localStorage.clear();
  } catch {
    // 読めない環境では何もしない
  }
  window.history.replaceState(null, "");
  ids = Array.from({ length: 5 }, (_, i) => i + 1);
  nextSavedId = 99;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ComboListPage の簡易登録(M56-03)", () => {
  it("入口: 操作の並びに［＋ 簡易登録］(ボタン)。読み上げ名は見えている語を含む。選択モードの間は出さない", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    const open = openButton();
    expect(open.tagName).toBe("BUTTON");
    expect(open.textContent).toBe(t("comboList.quickCreate.open"));
    // ［新規登録］(専用画面へのリンク)は隣に残る。
    expect(screen.getByRole("link", { name: t("common.new") })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: t("selectMode.enter") }));
    expect(screen.queryByRole("button", { name: t("comboList.quickCreate.openAria") })).toBeNull();
  });

  it("押すと表の先頭(1 行目の上)に登録の面が開く。中身は新規 ・一覧の対象キャラ", async () => {
    const user = userEvent.setup();
    renderPage("/combos?character_id=1");
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await user.click(openButton());
    const region = createRegion()!;
    expect(screen.getByRole("region", { name: t("comboList.quickCreate.regionLabel") })).toBe(region);
    const firstRow = document.querySelector("tbody tr")!;
    expect(firstRow.contains(region)).toBe(true);
    const editor = within(region).getByTestId("fake-editor");
    expect(editor.getAttribute("data-mode")).toBe("new");
    expect(editor.getAttribute("data-character")).toBe("1");
    // 行の編集の面(combo-inline-editor)とは別の印。
    expect(screen.queryAllByTestId("combo-inline-editor")).toHaveLength(0);
  });

  it("2 ページ目で押しても先頭に開く(ページは移らない)", async () => {
    ids = Array.from({ length: 120 }, (_, i) => i + 1);
    const user = userEvent.setup();
    renderPage("/combos?page=2&per_page=50");
    await screen.findByText(t("comboList.pagination.summary", { total: 120, from: 51, to: 100 }));
    await user.click(openButton());
    expect(document.querySelector("tbody tr")!.contains(createRegion())).toBe(true);
    expect(search().get("page")).toBe("2");
  });

  it("一覧が 0 件でも開く(空の案内の上)", async () => {
    ids = [];
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(t("comboList.empty"));
    await user.click(openButton());
    expect(createRegion()).not.toBeNull();
    expect(screen.getByText(t("comboList.empty"))).toBeTruthy();
  });

  it("面は 1 つ: 未編集なら、登録の面 ⇄ 行の編集の面を確かめずに切り替える", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: t("comboList.inlineEdit.openAria", { id: 2 }) }));
    await user.click(openButton());
    expect(discardDialog()).toBeNull();
    expect(editors()).toHaveLength(1);
    expect(editors()[0].getAttribute("data-mode")).toBe("new");
    await user.click(toggleOf(3));
    expect(discardDialog()).toBeNull();
    expect(editors()).toHaveLength(1);
    expect(editors()[0].getAttribute("data-id")).toBe("3");
    expect(createRegion()).toBeNull();
  });

  it("直しかけの行の編集の面から［＋ 簡易登録］を押すと確かめる", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: t("comboList.inlineEdit.openAria", { id: 2 }) }));
    await user.click(screen.getByText("fake-dirty"));
    await screen.findByTestId("unsaved-changes-armed");
    await user.click(openButton());
    expect(discardDialog()).not.toBeNull();
    await user.click(screen.getByRole("button", { name: t("comboList.inlineEdit.discardStay") }));
    expect(createRegion()).toBeNull();
    expect(editors()[0].getAttribute("data-id")).toBe("2");
    await user.click(openButton());
    await user.click(screen.getByRole("button", { name: t("comboList.inlineEdit.discardProceed") }));
    await waitFor(() => expect(createRegion()).not.toBeNull());
    expect(editors()).toHaveLength(1);
  });

  type Op = [string, string, (user: ReturnType<typeof userEvent.setup>) => Promise<void>, () => void];
  const ops: Op[] = [
    [
      "別の行の［直す］",
      "/combos",
      async (user) => user.click(toggleOf(3)),
      () => expect(editors()[0]?.getAttribute("data-id")).toBe("3"),
    ],
    [
      "フォームのキャンセル",
      "/combos",
      async (user) => user.click(screen.getByText("fake-cancel")),
      () => expect(createRegion()).toBeNull(),
    ],
    [
      "ページ(次へ)",
      "/combos?per_page=50",
      async (user) => user.click(screen.getByTestId("combo-list-page-next")),
      () => expect(search().get("page")).toBe("2"),
    ],
    [
      "並べ替え",
      "/combos",
      async (user) =>
        user.selectOptions(screen.getByDisplayValue(t("comboList.sort.updated_at")), "damage"),
      () => expect(search().get("sort")).toBe("damage"),
    ],
    [
      "絞り込み(持続当て)",
      "/combos",
      async (user) => user.selectOptions(screen.getByTestId("combo-list-filter-starter-meaty"), "yes"),
      () => expect(search().get("starter_meaty")).toBe("true"),
    ],
    [
      "対象キャラ",
      "/combos",
      async (user) => user.click(screen.getByText("fake-character-2")),
      () => expect(search().get("character_id")).toBe("2"),
    ],
    // ★M59-01: ［詳細登録］は本表から外した——直しかけなら確かめずに入力を引き継いで移る(下の describe)。
  ];

  it.each(ops)(
    "直しかけの登録の面で%sを押すと確かめ、［破棄して移る］で移る(番人を取り残さない)",
    async (_n, url, op, after) => {
      ids = Array.from({ length: 120 }, (_, i) => i + 1);
      const user = userEvent.setup();
      renderPage(url);
      await screen.findAllByTestId("combo-inline-edit-toggle");
      await openCreateAndDirty(user);
      expect(isSentinelState()).toBe(true);
      const before = screen.getByTestId("probe-search").textContent;
      await op(user);
      expect(discardDialog()).not.toBeNull();
      expect(screen.getByTestId("probe-search").textContent).toBe(before);
      expect(createRegion()).not.toBeNull();
      await user.click(screen.getByRole("button", { name: t("comboList.inlineEdit.discardProceed") }));
      await waitFor(after);
      expect(createRegion()).toBeNull();
      expect(isSentinelState()).toBe(false);
    },
    15000,
  );

  it("直しかけの登録の面で画面の外へのリンク(［新規登録］)を押すと、離脱ガードが確かめる", async () => {
    const user = userEvent.setup();
    renderPage("/combos?character_id=1");
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openCreateAndDirty(user);
    await user.click(screen.getByRole("link", { name: t("common.new") }));
    expect(await screen.findByTestId("unsaved-changes-dialog")).toBeTruthy();
    expect(path()).toBe("/combos");
    expect(createRegion()).not.toBeNull();
  });

  it("未編集なら、ページを変えても確かめずに移り、登録の面は閉じる", async () => {
    ids = Array.from({ length: 120 }, (_, i) => i + 1);
    const user = userEvent.setup();
    renderPage("/combos?per_page=50");
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await user.click(openButton());
    await user.click(screen.getByTestId("combo-list-page-next"));
    expect(discardDialog()).toBeNull();
    await waitFor(() => expect(search().get("page")).toBe("2"));
    expect(createRegion()).toBeNull();
  });

  it("保存の後: 面を閉じ、一覧を取り直し、新しい行に札 ・フォーカス ・一時的な強調、先頭に［続けて登録］", async () => {
    const user = userEvent.setup();
    renderPage("/combos?character_id=1");
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openCreateAndDirty(user);
    ids = [99, 1, 2, 3, 4, 5];
    const before = comboRequests.length;
    await user.click(screen.getByText("fake-save"));
    await waitFor(() => expect(document.activeElement).toBe(toggleOf(99)));
    expect(comboRequests.length).toBeGreaterThan(before);
    expect(createRegion()).toBeNull();
    const row = toggleOf(99).closest("tr")!;
    expect(within(row).getByTestId("combo-inline-saved").textContent).toContain(
      t("comboList.inlineEdit.saved"),
    );
    expect(row.getAttribute("data-inline-highlight")).toBe("true");
    // ［続けて登録］は表の先頭(面のあった場所)。
    const cont = screen.getByRole("button", { name: t("comboList.quickCreate.continue") });
    expect(document.querySelector("tbody tr")!.contains(cont)).toBe(true);
    // 押すと同じキャラで新しい面(未編集)。
    await user.click(cont);
    const editor = within(createRegion()!).getByTestId("fake-editor");
    expect(editor.getAttribute("data-character")).toBe("1");
    expect(screen.queryByRole("button", { name: t("comboList.quickCreate.continue") })).toBeNull();
    await user.click(toggleOf(3));
    expect(discardDialog()).toBeNull();
  });

  it("強調は数秒で消える(札とフォーカスは残る)", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await user.click(openButton());
    ids = [99, 1, 2, 3, 4, 5];
    await user.click(screen.getByText("fake-save"));
    await waitFor(() => expect(document.activeElement).toBe(toggleOf(99)));
    const row = () => toggleOf(99).closest("tr")!;
    expect(row().getAttribute("data-inline-highlight")).toBe("true");
    await waitFor(() => expect(row().getAttribute("data-inline-highlight")).toBeNull(), {
      timeout: 5000,
    });
    expect(within(row()).getByTestId("combo-inline-saved")).toBeTruthy();
  }, 10000);

  it("札の × を数秒より前に押すと、強調も消える(レビュー 中-1)", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await user.click(openButton());
    ids = [99, 1, 2, 3, 4, 5];
    await user.click(screen.getByText("fake-save"));
    await waitFor(() => expect(document.activeElement).toBe(toggleOf(99)));
    const row = () => toggleOf(99).closest("tr")!;
    expect(row().getAttribute("data-inline-highlight")).toBe("true");
    await user.click(screen.getByRole("button", { name: t("comboList.inlineEdit.dismissSaved") }));
    expect(within(row()).queryByTestId("combo-inline-saved")).toBeNull();
    // 時計(約 3 秒)を待たずに消えている。
    expect(row().getAttribute("data-inline-highlight")).toBeNull();
  });

  it("新しい行がいまのページの外なら、ページは移らず番号つきの札(§9.4-4 の決定)", async () => {
    ids = Array.from({ length: 120 }, (_, i) => i + 1);
    const user = userEvent.setup();
    renderPage("/combos?page=2&per_page=50");
    await screen.findByText(t("comboList.pagination.summary", { total: 120, from: 51, to: 100 }));
    await user.click(openButton());
    // 新しい行(#500)は既定の並び(更新日の新しい順)で 1 ページ目の先頭に並ぶ。
    nextSavedId = 500;
    ids = [500, ...ids];
    await user.click(screen.getByText("fake-save"));
    const banner = await screen.findByTestId("combo-inline-saved-off-page");
    expect(banner.textContent).toContain(t("comboList.quickCreate.savedOffPage", { id: 500 }));
    expect(search().get("page")).toBe("2");
    expect(screen.getByRole("button", { name: t("comboList.quickCreate.continue") })).toBeTruthy();
  });
});

describe("ComboListPage の［詳細登録］の引き継ぎ(M59-01)", () => {
  it("直しかけ: 確かめを出さずに面を閉じ、番人を残さず、面の値を state に入れて /combos/new?character= へ移る", async () => {
    const user = userEvent.setup();
    renderPage("/combos?character_id=1");
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openCreateAndDirty(user);
    expect(isSentinelState()).toBe(true);
    await user.click(within(createRegion()!).getByText("fake-full-carry"));
    expect(discardDialog()).toBeNull();
    await waitFor(() => expect(path()).toBe("/combos/new"));
    expect(search().get("character")).toBe("1");
    expect(probeState()).toEqual(FAKE_CARRY);
    // §9.4-1 の決定: 面は閉じたまま。
    expect(createRegion()).toBeNull();
    expect(isSentinelState()).toBe(false);
    expect(screen.queryByTestId("unsaved-changes-dialog")).toBeNull();
  });

  it("未編集: 今と同じ(確かめずに移り、state を渡さない＝キャラだけ)", async () => {
    const user = userEvent.setup();
    renderPage("/combos?character_id=1");
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await user.click(openButton());
    await user.click(within(createRegion()!).getByText("fake-full"));
    expect(discardDialog()).toBeNull();
    await waitFor(() => expect(path()).toBe("/combos/new"));
    expect(search().get("character")).toBe("1");
    expect(probeState()).toBeNull();
  });
});
