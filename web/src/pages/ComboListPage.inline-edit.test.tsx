import { useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ComboTable from "@/features/combo/components/ComboTable";
import { INLINE_EDIT_TOGGLE_ATTR } from "@/features/combo/components/ComboTableRow";
import type { ComboEditorExit } from "@/features/combo/comboEditorExit";
import type { ComboDetail, ComboSummary } from "@/features/combo/types";
import { NavigationGuardProvider } from "@/features/navigation-guard/NavigationGuardProvider";
import { useUnsavedChangesGuard } from "@/features/navigation-guard/useUnsavedChangesGuard";
import { DEFAULT_COLUMN_VISIBILITY } from "@/constants/combo-list";
import { useIsMobile } from "@/hooks/useIsMobile";
import i18n from "@/lib/i18n";
import { queryKeys } from "@/lib/query-keys";

import ComboListPage from "./ComboListPage";

// M56-02: コンボ一覧の行をその場で直す(決定 A〜D)。
// ★編集フォームそのもの(保存 ・警告 ・版)は ComboEditor.inline.test.tsx が見る。
//   ここでは一覧の側＝口 ・1 行だけ ・確かめ ・保存の後 ・ページ送りを見るため、フォームを
//   「出口の callback を呼ぶだけの偽物」に差し替える。★離脱ガード(provider ・番人の履歴)は本物を使う
//   ——「破棄して移る」が番人を取り残さないことを見るため。

vi.mock("@/components/Header", () => ({ default: () => null }));
vi.mock("@/hooks/useIsMobile", () => ({ useIsMobile: vi.fn(() => false) }));
// ★キャラの切り替えの口(検索つきのコンボボックス)は本テストの射程外。押すとキャラ 2 を選ぶボタンに差し替える。
vi.mock("@/features/mycombo/components/CharacterSelector", () => ({
  default: ({ onChange }: { onChange: (id: number) => void }) => (
    <button type="button" onClick={() => onChange(2)}>
      fake-character-2
    </button>
  ),
}));

/** 偽のフォームの「保存」が呼び手へ渡すもの(テストごとに差し替える)。 */
let nextSave: { comboId?: number; replacedFromId?: number | null; keepOpen?: boolean } = {};

function FakeEditor({ initial, exit }: { initial: ComboDetail; exit: ComboEditorExit }) {
  const [dirty, setDirty] = useState(false);
  const qc = useQueryClient();
  useUnsavedChangesGuard(dirty);
  const inline = exit.kind === "inline" ? exit : null;
  // ★本物のフォームは保存の flow を描画ごとに作り直す ⇒ 呼ぶのはいつも最新の onSaved である。偽物も同じにする。
  const latestExit = useRef(inline);
  latestExit.current = inline;
  const onDirtyChange = inline?.onDirtyChange;
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [onDirtyChange, dirty]);
  if (!inline) return null;
  return (
    <div data-testid="fake-editor" data-id={initial.id}>
      <button type="button" onClick={() => setDirty(true)}>
        fake-dirty
      </button>
      <button
        type="button"
        onClick={() => {
          // 本物の保存と同じく一覧を無効化し、dirty を落としてから呼び手へ伝える。
          void qc.invalidateQueries({ queryKey: queryKeys.combos.all() });
          setDirty(false);
          const comboId = nextSave.comboId ?? initial.id;
          inline.onSaved(
            {
              comboId,
              combo: null,
              replacedFromId: nextSave.replacedFromId ?? null,
              via: "save",
            },
            nextSave.keepOpen ? { keepOpen: true } : undefined,
          );
        }}
      >
        fake-save
      </button>
      <button
        type="button"
        onClick={async () => {
          // ★警告の確認を経た保存の形: 保存の無効化による一覧の取り直しが済んでから、呼び手へ伝える
          //   (利用者がダイアログを読んで押すまでの間に取り直しが終わる＝レビュー 高-2)。
          await qc.invalidateQueries({ queryKey: queryKeys.combos.all() });
          // 取り直しの結果で一覧が描き直されるまで待つ(利用者がダイアログを読んでいる間に相当)。
          await act(async () => {
            await new Promise((r) => setTimeout(r, 100));
          });
          setDirty(false);
          const comboId = nextSave.comboId ?? initial.id;
          latestExit.current!.onSaved(
            { comboId, combo: null, replacedFromId: nextSave.replacedFromId ?? null, via: "save" },
            nextSave.keepOpen ? { keepOpen: true } : undefined,
          );
        }}
      >
        fake-save-after-refetch
      </button>
      <button type="button" onClick={inline.onCancel}>
        fake-cancel
      </button>
      {inline.onOpenFullEditor && (
        <button type="button" onClick={() => inline.onOpenFullEditor?.()}>
          fake-full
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
    // ★id 1 だけセットプレイを 1 本持つ(ツリーの項目を押す操作を見るため)。
    setups:
      id === 1
        ? [{ id: 9001, characterId: 1, name: "setup-1", stepCount: 1, version: 1, defaultRecipe: "5LP", parentComboIds: [1] }]
        : [],
  };
}

/** 一覧の行(並びの順の id)。テストの途中で差し替えて「保存の後の取り直し」を作る。 */
let ids: number[] = [];
let comboRequests: URLSearchParams[] = [];
let deleted: number[] = [];
/** 真の間、一覧の取得を止める(前のページを出したまま取るかを見る)。 */
let holdList: Promise<void> | null = null;

function LocationProbe() {
  const loc = useLocation();
  return (
    <>
      <div data-testid="probe-search">{loc.search}</div>
      <div data-testid="probe-path">{loc.pathname}</div>
    </>
  );
}

function renderPage(initial = "/combos") {
  comboRequests = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : String(input);
    const method = (init?.method ?? "GET").toUpperCase();
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    if (method === "DELETE" && url.startsWith("/api/combos/")) {
      const id = Number(url.split("/").pop());
      deleted.push(id);
      ids = ids.filter((x) => x !== id);
      return new Response(null, { status: 204 });
    }
    if (url.startsWith("/api/combos")) {
      const q = new URLSearchParams(url.split("?")[1] ?? "");
      comboRequests.push(q);
      if (holdList) await holdList;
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
// ★束 12(followup `combolistpage-tests-timeout-under-load`): 画面全体に掛ける getByRole ・findByRole は、
//   50〜100 行の表の読み上げ名を毎回すべて計算する(1 回 約 170ms。findByRole は描き直しのたびに繰り返す)。
//   ⇒ 行の口(data 属性 ・確かめの窓)へ先に絞り、role と名前はその中で確かめる(引く要素は同じ)。
/** id の行の先頭の列(展開の口 ・直す口が並ぶ箱)。 */
const leadOf = (id: number): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`[${INLINE_EDIT_TOGGLE_ATTR}="${id}"]`);
  if (!el) throw new Error(`コンボ ${id} の直す口が無い`);
  return el.parentElement as HTMLElement;
};
const toggleOf = (id: number) =>
  within(leadOf(id)).getByRole("button", { name: t("comboList.inlineEdit.openAria", { id }) });
const closeToggleOf = (id: number) =>
  within(leadOf(id)).getByRole("button", { name: t("comboList.inlineEdit.closeAria", { id }) });
/** 一覧が描けるのを待ってから、id の行の直す口を返す(findByRole の代わり)。 */
const findToggleOf = async (id: number) => {
  await screen.findAllByTestId("combo-inline-edit-toggle");
  return toggleOf(id);
};
/** 見えている文言で探したボタン(getByText は読み上げ名を計算しない)。role と名前はそのボタンの上で確かめる。 */
const buttonByText = (label: string): HTMLElement => {
  const button = screen.getByText(label).closest("button");
  if (!button) throw new Error(`文言「${label}」のボタンが無い`);
  return within(button.parentElement!).getByRole("button", { name: label });
};
/** 確かめの窓の中のボタン。 */
const discardButton = (key: "discardStay" | "discardProceed") =>
  within(screen.getByTestId("inline-edit-discard-dialog")).getByRole("button", {
    name: t(`comboList.inlineEdit.${key}`),
  });
const editors = () => screen.queryAllByTestId("fake-editor");
const discardDialog = () => screen.queryByTestId("inline-edit-discard-dialog");
const isSentinelState = () => {
  const st = window.history.state as Record<string, unknown> | null;
  return !!st && "__tacpendiumNavigationGuardSentinel" in st;
};

async function openAndDirty(user: ReturnType<typeof userEvent.setup>, id: number) {
  await user.click(toggleOf(id));
  await user.click(within(screen.getByTestId("fake-editor")).getByText("fake-dirty"));
  // 離脱ガードが張られる(番人を積む)まで待つ。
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
  deleted = [];
  nextSave = {};
  holdList = null;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("共有の表の切り替え(決定 A)", () => {
  it("既定は切: inlineEdit を渡さない表(マイコンボ ・影響コンボ)には口もフォームも出ない", () => {
    render(
      <MemoryRouter useTransitions={false}>
        <ComboTable combos={[combo(1), combo(2)]} visibility={DEFAULT_COLUMN_VISIBILITY} />
      </MemoryRouter>,
    );
    expect(screen.queryAllByTestId("combo-inline-edit-toggle")).toHaveLength(0);
    expect(screen.queryAllByTestId("combo-inline-editor")).toHaveLength(0);
  });
});

describe("ComboListPage のその場の編集(M56-02)", () => {
  it("口を押すと、その行の下にフォームが出る(口は「閉じる」になる)", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await findToggleOf(2));
    const region = screen.getByTestId("combo-inline-editor");
    expect(region.getAttribute("data-combo-id")).toBe("2");
    expect(region.getAttribute("aria-label")).toBe(t("comboList.inlineEdit.regionLabel", { id: 2 }));
    expect(within(region).getByTestId("fake-editor").getAttribute("data-id")).toBe("2");
    expect(closeToggleOf(2).getAttribute("aria-expanded")).toBe("true");
    // フォームの行は、口を押した行のすぐ下にある。
    const row = closeToggleOf(2).closest("tr")!;
    expect(row.nextElementSibling?.contains(region)).toBe(true);
  });

  it("未編集なら、別の行を開くと確かめずに移る(開いているのは 1 行だけ)", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await findToggleOf(1));
    await user.click(toggleOf(3));
    expect(discardDialog()).toBeNull();
    expect(editors()).toHaveLength(1);
    expect(editors()[0].getAttribute("data-id")).toBe("3");
  });

  it("未編集なら、行を閉じる ・キャンセルは確かめずに閉じる", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await findToggleOf(1));
    await user.click(closeToggleOf(1));
    expect(editors()).toHaveLength(0);
    await user.click(toggleOf(1));
    await user.click(screen.getByText("fake-cancel"));
    expect(discardDialog()).toBeNull();
    expect(editors()).toHaveLength(0);
  });

  it("直しかけで別の行を開くと確かめる:［とどまる］なら入力はそのまま ／［破棄して移る］なら移る", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 1);
    await user.click(toggleOf(3));
    expect(discardDialog()).not.toBeNull();
    await user.click(discardButton("discardStay"));
    expect(discardDialog()).toBeNull();
    expect(editors().map((e) => e.getAttribute("data-id"))).toEqual(["1"]);

    await user.click(toggleOf(3));
    await user.click(discardButton("discardProceed"));
    await waitFor(() => expect(editors().map((e) => e.getAttribute("data-id"))).toEqual(["3"]));
  });

  it.each([
    ["行を閉じる(口)", async (user: ReturnType<typeof userEvent.setup>) => user.click(closeToggleOf(1))],
    ["フォームのキャンセル", async (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByText("fake-cancel"))],
  ])("直しかけで%sと確かめる(確認なしに入力が消えない)", async (_name, act_) => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 1);
    await act_(user);
    expect(discardDialog()).not.toBeNull();
    expect(editors()).toHaveLength(1);
    await user.click(discardButton("discardProceed"));
    await waitFor(() => expect(editors()).toHaveLength(0));
  });

  type Op = [string, string, (user: ReturnType<typeof userEvent.setup>) => Promise<void>, () => void];
  const ops: Op[] = [
    [
      "ページ(次へ)",
      "/combos?per_page=50",
      async (user) => user.click(screen.getByTestId("combo-list-page-next")),
      () => expect(search().get("page")).toBe("2"),
    ],
    [
      "1 ページの件数",
      "/combos?per_page=50",
      async (user) => user.selectOptions(screen.getByTestId("combo-list-page-size"), "200"),
      () => expect(search().get("per_page")).toBe("200"),
    ],
    [
      "並べ替え",
      "/combos?per_page=50",
      async (user) =>
        user.selectOptions(screen.getByDisplayValue(t("comboList.sort.updated_at")), "damage"),
      () => expect(search().get("sort")).toBe("damage"),
    ],
    [
      "絞り込み(持続当て)",
      "/combos?per_page=50",
      async (user) => user.selectOptions(screen.getByTestId("combo-list-filter-starter-meaty"), "yes"),
      () => expect(search().get("starter_meaty")).toBe("true"),
    ],
    [
      "キャラ",
      "/combos?per_page=50",
      async (user) => user.click(screen.getByText("fake-character-2")),
      () => expect(search().get("character_id")).toBe("2"),
    ],
    [
      "絞り込みのクリア",
      "/combos?starter_meaty=true&per_page=50",
      async (user) => user.click(buttonByText(t("comboList.clearFilters"))),
      () => expect(search().get("starter_meaty")).toBeNull(),
    ],
    [
      "比較(選択モードの［比較］)",
      "/combos?per_page=50",
      async (user) => {
        // 選択は確かめの対象ではない(一覧を変えない)。［比較］で画面を移る操作が対象。
        await user.click(buttonByText(t("selectMode.enter")));
        expect(discardDialog()).toBeNull();
        await user.click(within(leadOf(2).closest("tr")!).getByRole("checkbox", { name: t("comboList.selectComboAria", { id: 2 }) }));
        await user.click(within(leadOf(3).closest("tr")!).getByRole("checkbox", { name: t("comboList.selectComboAria", { id: 3 }) }));
        await user.click(buttonByText(t("selectMode.compare")));
      },
      () => expect(screen.getByTestId("probe-path").textContent).toBe("/compare"),
    ],
    [
      "セットプレイのツリーの項目",
      "/combos?per_page=50",
      async (user) => {
        await user.click(within(closeToggleOf(1).closest("tr")!).getByRole("button", { name: t("comboList.setupTree.toggleAria", { id: 1 }) }));
        expect(discardDialog()).toBeNull();
        await user.click(screen.getByText("setup-1"));
      },
      () => expect(screen.getByTestId("probe-path").textContent).toBe("/setups/9001"),
    ],
    [
      "削除",
      "/combos?per_page=50",
      async (user) => user.click(within(closeToggleOf(1).closest("tr")!).getByText(t("common.delete"))),
      () => expect(screen.getByText(t("comboList.deleteConfirm"))).toBeTruthy(),
    ],
  ];

  it.each(ops)("直しかけで%sを変えると確かめ、［破棄して移る］で移る(番人を取り残さない)", async (_n, url, op, after) => {
    ids = Array.from({ length: 120 }, (_, i) => i + 1);
    const user = userEvent.setup();
    renderPage(url);
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 1);
    expect(isSentinelState()).toBe(true);
    const before = screen.getByTestId("probe-search").textContent;
    await op(user);
    expect(discardDialog()).not.toBeNull();
    // まだ移っていない(確かめの間は一覧を変えない)。
    expect(screen.getByTestId("probe-search").textContent).toBe(before);
    await user.click(discardButton("discardProceed"));
    await waitFor(after);
    expect(editors()).toHaveLength(0);
    // ★フォームを閉じてガードが番人を下ろしてから移っている(番人が履歴に残らない)。
    expect(isSentinelState()).toBe(false);
    // ★120 行を描き、選択モードで 2 件を選ぶ等、1 本で操作が多い(［比較］は単体で約 4.8 秒)。
    //   全数の負荷で既定の 5 秒を超えて落ちたため延ばした。
  }, 15000);

  it("未編集なら、ページを変えても確かめずに移り、開いていたフォームは閉じる", async () => {
    ids = Array.from({ length: 120 }, (_, i) => i + 1);
    const user = userEvent.setup();
    renderPage("/combos?per_page=50");
    await user.click(await findToggleOf(1));
    await user.click(screen.getByTestId("combo-list-page-next"));
    expect(discardDialog()).toBeNull();
    await waitFor(() => expect(search().get("page")).toBe("2"));
    expect(editors()).toHaveLength(0);
  });

  it("セットプレイのツリーの展開は今のまま(フォームとは別の仕組み)", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await findToggleOf(1));
    // 開いている間も、他の行の口は出ている(行の展開の口は表のまま)。
    expect(screen.getAllByTestId("combo-inline-edit-toggle")).toHaveLength(5);
  });

  it("保存の後(決定 C): 行を閉じ、一覧を取り直し、保存した行へフォーカスと札「保存しました」", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 2);
    const before = comboRequests.length;
    await user.click(screen.getByText("fake-save"));
    await waitFor(() => expect(screen.getByTestId("combo-inline-saved")).toBeTruthy());
    expect(comboRequests.length).toBeGreaterThan(before);
    expect(editors()).toHaveLength(0);
    const row = toggleOf(2).closest("tr")!;
    expect(within(row).getByTestId("combo-inline-saved").textContent).toContain(
      t("comboList.inlineEdit.saved"),
    );
    expect(document.activeElement).toBe(toggleOf(2));
    // 札は × で消せる。
    await user.click(screen.getByRole("button", { name: t("comboList.inlineEdit.dismissSaved") }));
    expect(screen.queryByTestId("combo-inline-saved")).toBeNull();
  });

  it("警告の確認を経た保存(一覧の取り直しが済んでから届く)でも、行へフォーカスと札(レビュー 高-2)", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 2);
    await user.click(screen.getByText("fake-save-after-refetch"));
    await waitFor(() => expect(document.activeElement).toBe(toggleOf(2)));
    expect(within(toggleOf(2).closest("tr")!).getByTestId("combo-inline-saved")).toBeTruthy();
  });

  it("警告の確認を経た［留まる］で新しい id の行が今のページから外れたら、フォームを閉じて一覧の上に札", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 2);
    ids = [1, 3, 4, 5];
    nextSave = { comboId: 99, replacedFromId: 2, keepOpen: true };
    await user.click(screen.getByText("fake-save-after-refetch"));
    expect(await screen.findByTestId("combo-inline-saved-off-page")).toBeTruthy();
    expect(editors()).toHaveLength(0);
  });

  it("保存の後の取り直しが失敗したら、並びの札は出さない(レビュー 低-3)", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 2);
    const realFetch = globalThis.fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : String(input);
      if (url.startsWith("/api/combos?")) return new Response("{}", { status: 500 });
      return realFetch(input, init);
    });
    await user.click(screen.getByText("fake-save"));
    await waitFor(() => expect(editors()).toHaveLength(0));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(screen.queryByTestId("combo-inline-saved-off-page")).toBeNull();
  });

  it("識別キーを変えて id が変わった保存は、新しい行へフォーカスと札", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 2);
    ids = [1, 99, 3, 4, 5];
    nextSave = { comboId: 99, replacedFromId: 2 };
    await user.click(screen.getByText("fake-save"));
    await waitFor(() => expect(document.activeElement).toBe(toggleOf(99)));
    const row = toggleOf(99).closest("tr")!;
    expect(within(row).getByTestId("combo-inline-saved")).toBeTruthy();
  });

  it("保存した行が並びの変化で今のページから外れたら、ページは移らず一覧の上に札(§9.4-2)", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 2);
    ids = [1, 3, 4, 5];
    nextSave = { comboId: 2 };
    await user.click(screen.getByText("fake-save"));
    const banner = await screen.findByTestId("combo-inline-saved-off-page");
    expect(banner.textContent).toContain(t("comboList.inlineEdit.savedOffPage"));
    expect(screen.queryByTestId("combo-inline-saved")).toBeNull();
    expect(search().get("page")).toBeNull();
  });

  it("警告の確認の［留まる］(keepOpen): 行は開いたまま、新しい id の行でフォームを開き直す", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByTestId("combo-inline-edit-toggle");
    await openAndDirty(user, 2);
    ids = [1, 99, 3, 4, 5];
    nextSave = { comboId: 99, replacedFromId: 2, keepOpen: true };
    await user.click(screen.getByText("fake-save"));
    await waitFor(() => expect(editors().map((e) => e.getAttribute("data-id"))).toEqual(["99"]));
    expect(screen.queryByTestId("combo-inline-saved")).toBeNull();
    expect(screen.queryByTestId("combo-inline-saved-off-page")).toBeNull();
    // 開き直したフォームは未編集 ⇒ 別の行を開いても確かめない。
    await user.click(toggleOf(3));
    expect(discardDialog()).toBeNull();
  });

  it("最後のページの最後の 1 件を消すと、1 つ前のページへ移る(決定 D)", async () => {
    ids = Array.from({ length: 51 }, (_, i) => i + 1);
    const user = userEvent.setup();
    renderPage("/combos?page=2&per_page=50");
    await screen.findByText(t("comboList.pagination.summary", { total: 51, from: 51, to: 51 }));
    await user.click(screen.getByText(t("common.delete")));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: t("common.delete") }));
    await waitFor(() => expect(deleted).toEqual([51]));
    await waitFor(() => expect(search().get("page")).toBeNull());
    expect(search().get("per_page")).toBe("50");
    // 1 つ前のページ(＝1 ページ目)を出している(1 ページ目へ飛んだのではなく、前のページへ移った)。
    expect(
      await screen.findByText(t("comboList.pagination.summary", { total: 50, from: 1, to: 50 })),
    ).toBeTruthy();
  });

  it("最後のページの最後の 1 件(3 ページ目)を消すと 2 ページ目へ(1 ページ目へは飛ばない)", async () => {
    ids = Array.from({ length: 101 }, (_, i) => i + 1);
    const user = userEvent.setup();
    renderPage("/combos?page=3&per_page=50");
    await screen.findByText(t("comboList.pagination.summary", { total: 101, from: 101, to: 101 }));
    await user.click(screen.getByText(t("common.delete")));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: t("common.delete") }));
    await waitFor(() => expect(search().get("page")).toBe("2"));
    expect(
      await screen.findByText(t("comboList.pagination.summary", { total: 100, from: 51, to: 100 })),
    ).toBeTruthy();
  });

  it("ページを移る間は、前のページの表を出したまま取る(読み込み中へ置き換えない)", async () => {
    ids = Array.from({ length: 120 }, (_, i) => i + 1);
    const user = userEvent.setup();
    renderPage("/combos?per_page=50");
    await screen.findAllByTestId("combo-inline-edit-toggle");
    let release!: () => void;
    holdList = new Promise<void>((r) => {
      release = r;
    });
    await user.click(screen.getByTestId("combo-list-page-next"));
    await waitFor(() => expect(search().get("page")).toBe("2"));
    expect(screen.queryByText(t("common.loading"))).toBeNull();
    expect(screen.getAllByTestId("combo-inline-edit-toggle")).toHaveLength(50);
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    await act(async () => {
      release();
      holdList = null;
    });
    await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull());
    expect(toggleOf(51)).toBeTruthy();
  });
});

// ★★M56-05: 口の置き場(§9.4-4 の決定＝案 b)・ステータスの欄(§9.4-3)・［全部の項目を編集］。
describe("ComboListPage のその場の編集(M56-05)", () => {
  it("口は先頭の列(セットプレイの展開の口の下)に文言つきで出て、［編集］の列には無い", async () => {
    renderPage();
    const toggle = await findToggleOf(1);
    expect(toggle.textContent).toBe(t("comboList.inlineEdit.openShort"));
    const row = toggle.closest("tr")!;
    const firstCell = row.querySelector("td")!;
    expect(firstCell.contains(toggle)).toBe(true);
    // 同じセルにセットプレイの展開の口(文言つき)があり、口はその下(DOM の後ろ)にある。
    const tree = within(firstCell).getByRole("button", { name: t("comboList.setupTree.toggleAria", { id: 1 }) });
    expect(tree.textContent).toBe(t("comboList.setupTree.toggle"));
    expect(tree.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // ［編集］(専用画面へ)のあるセルには口が無い。
    const editLink = within(row).getByRole("link", { name: t("common.edit") });
    expect(editLink.closest("td")!.contains(toggle)).toBe(false);
  });

  it("開くと口は「閉じる」の文言になり、キーボード(Enter)でも開け閉めできる", async () => {
    const user = userEvent.setup();
    renderPage();
    const toggle = await findToggleOf(2);
    toggle.focus();
    await user.keyboard("{Enter}");
    expect(editors()).toHaveLength(1);
    expect(closeToggleOf(2).textContent).toBe(t("comboList.inlineEdit.closeShort"));
    closeToggleOf(2).focus();
    await user.keyboard("{Enter}");
    expect(editors()).toHaveLength(0);
  });

  it("開いている行のステータスの欄は無効で、理由を title で出す(ほかの行 ・閉じた後は使える)", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await findToggleOf(2));
    const openRow = closeToggleOf(2).closest("tr")!;
    expect(within(openRow).getByRole("combobox")).toHaveProperty("disabled", true);
    expect(
      within(openRow).getByTestId("combo-status-locked-by-inline-edit").getAttribute("title"),
    ).toBe(t("comboList.inlineEdit.statusLocked"));
    const otherRow = toggleOf(3).closest("tr")!;
    expect(within(otherRow).getByRole("combobox")).toHaveProperty("disabled", false);
    expect(within(otherRow).queryByTestId("combo-status-locked-by-inline-edit")).toBeNull();

    await user.click(closeToggleOf(2));
    const row2 = toggleOf(2).closest("tr")!;
    expect(within(row2).getByRole("combobox")).toHaveProperty("disabled", false);
  });

  it("スマホ幅(カード)でも、開いているカードのステータスの欄は無効", async () => {
    vi.mocked(useIsMobile).mockReturnValue(true);
    try {
      const user = userEvent.setup();
      renderPage();
      await user.click(await findToggleOf(2));
      const card = closeToggleOf(2).closest("li")!;
      expect(within(card).getByRole("combobox")).toHaveProperty("disabled", true);
      expect(within(card).getByTestId("combo-status-locked-by-inline-edit").getAttribute("title")).toBe(
        t("comboList.inlineEdit.statusLocked"),
      );
      const other = toggleOf(3).closest("li")!;
      expect(within(other).getByRole("combobox")).toHaveProperty("disabled", false);
    } finally {
      vi.mocked(useIsMobile).mockReturnValue(false);
    }
  });

  it("［全部の項目を編集］: 未編集ならそのまま専用の編集画面へ移る", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await findToggleOf(2));
    await user.click(within(screen.getByTestId("fake-editor")).getByText("fake-full"));
    expect(discardDialog()).toBeNull();
    expect(screen.getByTestId("probe-path").textContent).toBe("/combos/2/edit");
  });

  it("［全部の項目を編集］: 直しかけなら確かめ、［破棄して移る］で専用の編集画面へ移る", async () => {
    const user = userEvent.setup();
    renderPage();
    await findToggleOf(2);
    await openAndDirty(user, 2);
    await user.click(within(screen.getByTestId("fake-editor")).getByText("fake-full"));
    expect(discardDialog()).not.toBeNull();
    expect(screen.getByTestId("probe-path").textContent).toBe("/combos");
    await user.click(discardButton("discardProceed"));
    await waitFor(() =>
      expect(screen.getByTestId("probe-path").textContent).toBe("/combos/2/edit"),
    );
    expect(isSentinelState()).toBe(false);
  });
});
