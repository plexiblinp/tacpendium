import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";

import "@/lib/i18n";

import PunishSearchPage from "./PunishSearchPage";
import type { PunishList, PunishTree as PunishTreeData } from "@/features/punish/types";
import type { Move } from "@/features/moves/types";

// ===========================================================================
// ★M55-01: 確定反撃サーチで、相手の技を絞るのを既定にする(指示書 §4.1〜§4.3)。
//   ・自キャラ ・相手キャラがそろい、URL に技の選択も「すべて」も無い ⇒ 選び場を出し、ツリーは出さない
//   ・技を選ぶ ⇒ その技だけを成立ツリー ・「自動判定できない相手技」に出す
//   ・「すべての技を出す」⇒ 全件 ／ 「技を絞る」⇒ 選び場へ戻る
//   ・選択は URL の query `moves`(壊れた値は捨てる)／ タブの切り替えで保つ ／ 相手キャラを替えたら捨てる
//   ・新規登録から戻ったら、戻り先の相手技を選択に足してから開く
// ★M55-04: 選び方の切り替え(種類で選ぶ＝既定 ／ 技を指定)・「候補なし」の技を出さない ・
//   タブを替えたら技を指定の選択から候補なしの技を外す ・`moves=types:…`。下の describe。
//   ★M55-01 の describe のうち、技を 1 つずつ選ぶ場面は「技を指定」へ切り替えてから操作する。
// ★取得のフックだけを差し替える(書き込みのフックと描画の部品は本物)。
// ===========================================================================

const tree: PunishTreeData = {
  selfCharacterId: 1,
  opponentCharacterId: 2,
  guardType: "just_parry",
  nodes: [
    {
      moveId: 10,
      code: "st_hp",
      nameJa: "立ち強P",
      advantage: 30,
      starters: [
        { moveId: 100, code: "cr_mp", nameJa: "しゃがみ中P", lane: "ground", startup: 6, combos: [] },
      ],
    },
    {
      moveId: 11,
      code: "st_hk",
      nameJa: "立ち強K",
      advantage: 25,
      starters: [
        { moveId: 101, code: "st_mk", nameJa: "立ち中K", lane: "ground", startup: 8, combos: [] },
      ],
    },
  ],
  manualReviewNodes: [
    { moveId: 20, code: "hadoken", nameJa: "波動拳", reasonCode: "distance_dependent", registeredCombos: [] },
    { moveId: 21, code: "tatsu", nameJa: "竜巻", reasonCode: "unknown_damage", registeredCombos: [] },
  ],
};

const mv = (id: number, code: string, nameJa: string, category: string, isAerial = false): Move => ({
  id,
  characterId: 2,
  code,
  category,
  isAerial,
  setupOnly: false,
  isDerived: false,
  nameJa,
});

const moves: Move[] = [
  mv(10, "st_hp", "立ち強P", "normal"),
  mv(11, "st_hk", "立ち強K", "normal"),
  mv(12, "st_lp", "立ち弱P", "normal"), // 結果に無い(候補なし)
  mv(13, "j_hp", "ジャンプ強P", "normal", true), // 空中＝並べない
  mv(14, "walk_forward", "前歩き", "system"), // system で結果に無い＝並べない
  mv(20, "hadoken", "波動拳", "special"),
  mv(21, "tatsu", "竜巻", "special"),
  mv(22, "shoryu", "昇龍拳", "special"), // 隠した技
];

const punishList: PunishList = {
  selfCharacterId: 1,
  opponentCharacterId: 2,
  guardType: "just_parry",
  hitType: "just_parry_punish_counter",
  nodes: [],
  unclassifiedNodes: [],
  hiddenPrunings: [
    { opponentMoveId: 22, code: "shoryu", nameJa: "昇龍拳", opponentCharacterId: 2, opponentCharacterNameJa: "リュウ" },
  ],
  hiddenCurations: [],
};

const treeCalls: { opp: number | null; guard: string }[] = [];
// ★M55-04: ガードのタブでは立ち強P(10)に確定反撃が無い(タブを替えたときの外し方を見る)。
//   blockTreeEmpty＝ガードのタブでは何にも確定反撃が無い(種類で選んで 0 件の案内を見る)。
let blockTreeEmpty = false;
// ★M55-04: 隠した技の一覧がまだ届いていない状態を作る(null＝取得中)。
let punishListData: PunishList | undefined = undefined;
// ★M55-04(レビュー 中-1): 技の一覧がまだ届いていない状態を作る。
let movesLoaded = true;
// ★M55-04(レビュー 低-1): このタブの走査を取得中にする(選び場が作り直される場面)。
let loadingGuard: string | null = null;
const treeFor = (opp: number, guard: string): PunishTreeData => {
  if (guard !== "block") return { ...tree, opponentCharacterId: opp, guardType: guard };
  if (blockTreeEmpty) return { ...tree, opponentCharacterId: opp, guardType: guard, nodes: [], manualReviewNodes: [] };
  return {
    ...tree,
    opponentCharacterId: opp,
    guardType: guard,
    nodes: tree.nodes.filter((n) => n.moveId !== 10),
  };
};

vi.mock("@/features/punish/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/features/punish/api")>();
  return {
    ...orig,
    usePunishTree: (_self: number | null, opp: number | null, guard: string) => {
      treeCalls.push({ opp, guard });
      if (opp != null && guard === loadingGuard) {
        return { isLoading: true, isError: false, isFetching: true, data: undefined };
      }
      return opp == null
        ? { isLoading: false, isError: false, isFetching: false, data: undefined }
        : { isLoading: false, isError: false, isFetching: false, data: treeFor(opp, guard) };
    },
    usePunishList: () => ({ isLoading: false, isError: false, data: punishListData }),
  };
});
vi.mock("@/features/moves/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/features/moves/api")>();
  return {
    ...orig,
    useMovesByCharacter: (id: number | null | undefined) => ({
      isLoading: !movesLoaded,
      data: !movesLoaded ? undefined : id === 2 ? moves : id === 3 ? [mv(30, "x", "別キャラの技", "normal")] : undefined,
    }),
  };
});
vi.mock("@/features/config/useConfig", () => ({
  useConfig: () => ({ data: { defaults: { characterId: 1, presetId: 1 } } }),
}));
vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacters: () => ({
    data: [
      { id: 1, code: "ken", nameJa: "ケン", nameEn: "Ken" },
      { id: 2, code: "ryu", nameJa: "リュウ", nameEn: "Ryu" },
      { id: 3, code: "jp", nameJa: "JP", nameEn: "JP" },
    ],
  }),
}));

let currentSearch = "";
let lastState: { punishReturn?: string } | null = null;
function Probe() {
  const loc = useLocation();
  currentSearch = loc.search;
  lastState = loc.state as { punishReturn?: string } | null;
  return null;
}

function renderPage(path: string) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false} initialEntries={[path]}>
        <Probe />
        <Routes>
          <Route path="/punish/search" element={<PunishSearchPage />} />
          <Route path="/combos/new" element={null} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const params = () => new URLSearchParams(currentSearch);
// 成立ツリー(反撃候補)に出ている相手技の名前。
const candidateNames = () => {
  const heading = screen.queryByRole("heading", { name: "反撃候補" });
  if (!heading) return null;
  const section = heading.closest("section")!;
  // 第 1 階層(相手技)の行だけ(開いた始動技の行は入れない)。
  return [...section.querySelectorAll(":scope > ul > li")].map((li) => li.textContent ?? "");
};
const manualSection = () => screen.queryByRole("heading", { name: "自動判定できない相手技" });
const checkbox = (name: string) => screen.getByRole("checkbox", { name: new RegExp(name) });
// ★M55-04: 選び方の切り替え。
const toMoveMode = () => fireEvent.click(screen.getByRole("button", { name: "技を指定" }));
const toTypesMode = () => fireEvent.click(screen.getByRole("button", { name: "種類で選ぶ" }));
const optionIds = () =>
  [...document.querySelectorAll("[data-punish-move-option]")].map((el) =>
    Number(el.getAttribute("data-punish-move-option")),
  );
const typeValues = () =>
  [...document.querySelectorAll("[data-punish-move-type]")].map((el) => el.getAttribute("data-punish-move-type"));
const clickTab = (name: string) => {
  fireEvent.mouseDown(screen.getByRole("tab", { name }));
  fireEvent.click(screen.getByRole("tab", { name }));
};
const dropped = () => document.querySelector("[data-punish-move-dropped]");

beforeEach(() => {
  treeCalls.length = 0;
  blockTreeEmpty = false;
  punishListData = punishList;
  movesLoaded = true;
  loadingGuard = null;
  currentSearch = "";
  lastState = null;
});

describe("確定反撃サーチ: 相手の技を絞る(M55-01)", () => {
  it("相手キャラがそろい、選択が無い ⇒ 選び場を出し、ツリーは出さない", () => {
    renderPage("/punish/search?self=1&opp=2");
    expect(screen.getByRole("heading", { name: "相手の技を選ぶ" })).toBeTruthy();
    expect(screen.getByText("相手の技を選ぶと、確定反撃の候補が出ます。")).toBeTruthy();
    expect(candidateNames()).toBeNull();
    expect(manualSection()).toBeNull();
  });

  it("選び場の行(技を指定): 分類ごと ・空中技と結果に無い system の技は並べない ・隠した技の印(M55-04: 候補なしは並べない)", () => {
    renderPage("/punish/search?self=1&opp=2");
    toMoveMode();
    expect(optionIds()).toEqual([10, 11, 20, 21, 22]);
    const statusOf = (id: number) =>
      document
        .querySelector(`[data-punish-move-option="${id}"] [data-punish-move-status]`)
        ?.getAttribute("data-punish-move-status") ?? null;
    expect(statusOf(10)).toBeNull(); // 候補あり＝印なし
    expect(statusOf(20)).toBe("manual");
    expect(statusOf(22)).toBe("pruned");
    expect(screen.queryByText("候補なし")).toBeNull();
    expect(within(document.querySelector('[data-punish-move-option="22"]') as HTMLElement).getByText("隠した技")).toBeTruthy();
    // 分類の見出し(通常技 → 必殺技の順)。
    const cats = [...document.querySelectorAll("[data-punish-move-category]")].map((el) =>
      el.getAttribute("data-punish-move-category"),
    );
    expect(cats).toEqual(["normal", "special"]);
  });

  it("技を 2 つ選ぶ ⇒ その 2 つだけがツリー ・手動確認のセクションに出て、URL に残る", () => {
    renderPage("/punish/search?self=1&opp=2");
    toMoveMode();
    fireEvent.click(checkbox("立ち強P"));
    fireEvent.click(checkbox("波動拳"));
    expect(params().get("moves")).toBe("10,20");
    const names = candidateNames()!;
    expect(names).toHaveLength(1);
    expect(names[0]).toContain("立ち強P");
    expect(manualSection()).toBeTruthy();
    const manual = manualSection()!.closest("section")!;
    expect(within(manual).getByText("波動拳")).toBeTruthy();
    expect(within(manual).queryByText("竜巻")).toBeNull();
    // 既存の query を壊さない。
    expect(params().get("self")).toBe("1");
    expect(params().get("opp")).toBe("2");
  });

  // ★M55-04: M55-01 の「選んだ技が結果に無いとき『候補なし』の印で残す」は、決定 A ・C で置き換わった。
  //   開いた最初のタブで「候補なし」の技の id は、選び場に並ばない id と同じく表示の上で捨てる(URL は書き直さない)。
  it("開いた URL の技が今のタブで候補なし ⇒ 表示の上で捨てる(URL は書き直さない)", () => {
    renderPage("/punish/search?self=1&opp=2&moves=12,10");
    const selected = document.querySelector("[data-punish-move-filter-selected]") as HTMLElement;
    expect(selected.textContent).toContain("立ち強P");
    expect(selected.textContent).not.toContain("立ち弱P");
    expect(candidateNames()).toHaveLength(1);
    expect(params().get("moves")).toBe("12,10");
  });

  it("すべての技を出す ⇒ 全件 ／ 技を絞る ⇒ 選び場へ戻る", () => {
    renderPage("/punish/search?self=1&opp=2");
    fireEvent.click(screen.getByRole("button", { name: "すべての技を出す" }));
    expect(params().get("moves")).toBe("all");
    expect(candidateNames()).toHaveLength(2);
    expect(manualSection()).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "技を絞る" }));
    expect(params().get("moves")).toBeNull();
    expect(candidateNames()).toBeNull();
    expect(screen.getByRole("heading", { name: "相手の技を選ぶ" })).toBeTruthy();
  });

  it("URL の選択から開く(再読込 ・共有)／ 壊れた値は捨てる", () => {
    renderPage("/punish/search?self=1&opp=2&moves=11,abc,-3,999");
    const names = candidateNames()!;
    expect(names).toHaveLength(1);
    expect(names[0]).toContain("立ち強K");
  });

  it("選び場に並ばない技(空中技 ・結果に無い system の技)の id は捨てる", () => {
    renderPage("/punish/search?self=1&opp=2&moves=13,14,10");
    const selected = document.querySelector("[data-punish-move-filter-selected]") as HTMLElement;
    expect(selected.textContent).toContain("立ち強P");
    expect(selected.textContent).not.toContain("#13");
    expect(selected.textContent).not.toContain("#14");
    expect(candidateNames()).toHaveLength(1);
  });

  it("全部が壊れた値 ⇒ 選び場を出す状態へ戻す", () => {
    renderPage("/punish/search?self=1&opp=2&moves=abc,999");
    expect(candidateNames()).toBeNull();
    expect(screen.getByText("相手の技を選ぶと、確定反撃の候補が出ます。")).toBeTruthy();
  });

  it("ガード種別のタブを切り替えても選択を保つ(そのタブでも確定反撃のある技)", () => {
    renderPage("/punish/search?self=1&opp=2&moves=11");
    clickTab("ガード");
    expect(treeCalls.at(-1)?.guard).toBe("block");
    expect(params().get("moves")).toBe("11");
    expect(candidateNames()).toHaveLength(1);
  });

  it("相手キャラを替えたら選択を捨てる(「すべて」も捨てる)", () => {
    renderPage("/punish/search?self=1&opp=2&moves=all");
    // 相手キャラの選択欄を操作する(setParam を通る)。
    const oppSelector = screen.getByRole("combobox", { name: "相手キャラ" });
    fireEvent.click(oppSelector);
    fireEvent.click(screen.getByRole("option", { name: /JP/ }));
    expect(params().get("opp")).toBe("3");
    expect(params().get("moves")).toBeNull();
    expect(screen.getByRole("heading", { name: "相手の技を選ぶ" })).toBeTruthy();
  });

  it("新規登録から戻る: 戻り先の相手技が選択に無ければ足して開き、URL にも残す(目印は消す)", () => {
    renderPage(
      "/punish/search?self=1&opp=2&guard=just_parry&moves=10&focusOpp=11&focusStarter=101&focusLane=ground",
    );
    expect(params().get("moves")).toBe("10,11");
    expect(params().get("focusOpp")).toBeNull();
    const names = candidateNames()!;
    expect(names).toHaveLength(2);
    // 戻り先のノード(相手技 11 ・始動技 101)が開いている＝既存の振る舞い。
    expect(screen.getByText("立ち中K")).toBeTruthy();
  });

  it("新規登録から戻る: 「すべて」のときは選択を変えない", () => {
    renderPage(
      "/punish/search?self=1&opp=2&guard=just_parry&moves=all&focusOpp=20&focusLane=manual",
    );
    expect(params().get("moves")).toBe("all");
    expect(params().get("focusOpp")).toBeNull();
  });

  it("新規登録から戻る: 選択が無い URL(旧い戻り先)でも戻り先の相手技を選んで開く", () => {
    renderPage("/punish/search?self=1&opp=2&guard=just_parry&focusOpp=20&focusLane=manual");
    expect(params().get("moves")).toBe("20");
    expect(manualSection()).toBeTruthy();
  });

  it("新規登録へ移るとき、戻り先 URL に今の選択を載せる", () => {
    renderPage("/punish/search?self=1&opp=2&moves=10");
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 相手技
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 始動技
    fireEvent.click(screen.getByRole("button", { name: "このコンボを新規登録する" }));
    const ret = new URL(String(lastState?.punishReturn), "http://x");
    expect(ret.pathname).toBe("/punish/search");
    expect(ret.searchParams.get("moves")).toBe("10");
    expect(ret.searchParams.get("focusOpp")).toBe("10");
  });
});

describe("確定反撃サーチ: 種類で選ぶ ・候補なしを出さない(M55-04)", () => {
  it("既定は「種類で選ぶ」: 分類のチェックだけを出し、技の一覧は出さない", () => {
    renderPage("/punish/search?self=1&opp=2");
    expect(screen.getByRole("button", { name: "種類で選ぶ" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "技を指定" }).getAttribute("aria-pressed")).toBe("false");
    expect(typeValues()).toEqual(["normal", "special"]);
    expect(optionIds()).toEqual([]);
    expect(screen.queryByRole("searchbox")).toBeNull();
    // 分類に添える数＝選び場に並ぶ技の数(候補なしの立ち弱P は数えない)。
    expect(document.querySelector('[data-punish-move-type="normal"]')?.textContent).toContain("(2)");
    expect(document.querySelector('[data-punish-move-type="special"]')?.textContent).toContain("(3)");
  });

  it("種類で選ぶ ⇒ その分類の技すべての候補が出て、URL は分類のまま持つ", () => {
    renderPage("/punish/search?self=1&opp=2");
    fireEvent.click(checkbox("通常技"));
    expect(params().get("moves")).toBe("types:normal");
    expect(candidateNames()).toHaveLength(2);
    expect(manualSection()).toBeNull();
    fireEvent.click(checkbox("必殺技"));
    expect(params().get("moves")).toBe("types:normal,special");
    expect(manualSection()).toBeTruthy();
    const selected = document.querySelector("[data-punish-move-filter-selected]") as HTMLElement;
    expect(selected.textContent).toContain("選んだ種類:");
    expect(selected.textContent).toContain("通常技, 必殺技");
  });

  it("技を指定へ移ると空から始まり、種類で選ぶへ戻すと指定した技を外して分類のチェックを戻す", () => {
    renderPage("/punish/search?self=1&opp=2");
    fireEvent.click(checkbox("必殺技"));
    toMoveMode();
    expect(params().get("moves")).toBeNull();
    expect(candidateNames()).toBeNull();
    expect(typeValues()).toEqual([]);
    expect(optionIds()).toEqual([10, 11, 20, 21, 22]);
    fireEvent.click(checkbox("立ち強P"));
    expect(params().get("moves")).toBe("10");
    toTypesMode();
    expect(params().get("moves")).toBe("types:special");
    expect(optionIds()).toEqual([]);
    expect((checkbox("必殺技") as HTMLInputElement).checked).toBe(true);
  });

  it("隠した技の一覧が届く前は、候補の有無が言えないので外さない", () => {
    punishListData = undefined;
    renderPage("/punish/search?self=1&opp=2");
    toMoveMode();
    expect(optionIds()).toEqual([10, 11, 12, 20, 21, 22]);
    expect(
      document.querySelector('[data-punish-move-option="12"] [data-punish-move-status]'),
    ).toBeNull();
  });

  it("URL の `moves=types:…` から開く(順 ・重複は表示の上で正す)", () => {
    renderPage("/punish/search?self=1&opp=2&moves=types:special,normal,special");
    expect(candidateNames()).toHaveLength(2);
    expect(manualSection()).toBeTruthy();
    expect(screen.getByRole("button", { name: "選び直す" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "選び直す" }));
    expect((checkbox("通常技") as HTMLInputElement).checked).toBe(true);
    expect((checkbox("必殺技") as HTMLInputElement).checked).toBe(true);
    expect(params().get("moves")).toBe("types:special,normal,special");
  });

  it("壊れた `types:`(知らない分類 ・空)は捨てる ・全部捨てたら選び場を出す状態", () => {
    renderPage("/punish/search?self=1&opp=2&moves=types:foo,normal");
    expect(candidateNames()).toHaveLength(2);
  });

  it.each(["types:", "types:foo,bar"])("全部が壊れた `%s` ⇒ 選び場を出す状態", (v) => {
    renderPage(`/punish/search?self=1&opp=2&moves=${v}`);
    expect(candidateNames()).toBeNull();
    expect(screen.getByText("相手の技を選ぶと、確定反撃の候補が出ます。")).toBeTruthy();
  });

  it("技を指定でタブを替える ⇒ 新しいタブで候補なしの技を選択から外し、知らせる。タブを戻しても戻らない", () => {
    renderPage("/punish/search?self=1&opp=2&moves=10,11");
    expect(candidateNames()).toHaveLength(2);
    clickTab("ガード");
    expect(params().get("moves")).toBe("11");
    expect(dropped()?.textContent).toContain("このタブで確定反撃の無い技を選択から外しました:");
    expect(dropped()?.textContent).toContain("立ち強P");
    expect(candidateNames()).toHaveLength(1);
    clickTab("ジャストパリィ");
    expect(params().get("moves")).toBe("11");
    // 次の操作(タブ)で知らせは消える。
    expect(dropped()).toBeNull();
  });

  it("タブで外した知らせは、次の選択の操作で消える", () => {
    renderPage("/punish/search?self=1&opp=2&moves=10,11");
    clickTab("ガード");
    expect(dropped()).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "選び直す" }));
    fireEvent.click(checkbox("立ち強K"));
    expect(dropped()).toBeNull();
  });

  it("選んだ技がすべて外れたら、選び場を出す状態へ戻る", () => {
    renderPage("/punish/search?self=1&opp=2&moves=10");
    clickTab("ガード");
    expect(params().get("moves")).toBeNull();
    expect(dropped()?.textContent).toContain("立ち強P");
    expect(candidateNames()).toBeNull();
  });

  it("種類で選ぶのときはタブを替えても分類を保ち、今のタブの結果から技を求め直す", () => {
    renderPage("/punish/search?self=1&opp=2&moves=types:normal");
    expect(candidateNames()).toHaveLength(2);
    clickTab("ガード");
    expect(params().get("moves")).toBe("types:normal");
    expect(dropped()).toBeNull();
    const names = candidateNames()!;
    expect(names).toHaveLength(1);
    expect(names[0]).toContain("立ち強K");
  });

  it("種類で選んだ分類に、今のタブで確定反撃のある技が無い ⇒ 案内を出す", () => {
    blockTreeEmpty = true;
    renderPage("/punish/search?self=1&opp=2&guard=block&moves=types:normal");
    expect(screen.getByText("選んだ種類に、このタブで確定反撃のある技はありません。")).toBeTruthy();
    expect(candidateNames()).toBeNull();
  });

  it("種類で選んだ状態の戻り先 URL は `types:…` のまま運ぶ", () => {
    renderPage("/punish/search?self=1&opp=2&moves=types:normal");
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 相手技
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 始動技
    fireEvent.click(screen.getByRole("button", { name: "このコンボを新規登録する" }));
    const ret = new URL(String(lastState?.punishReturn), "http://x");
    expect(ret.searchParams.get("moves")).toBe("types:normal");
  });

  it("種類で選んだ状態で戻る ⇒ 選択は分類のまま(技の id を足さない)", () => {
    renderPage(
      "/punish/search?self=1&opp=2&guard=just_parry&moves=types:normal&focusOpp=11&focusStarter=101&focusLane=ground",
    );
    expect(params().get("moves")).toBe("types:normal");
    expect(params().get("focusOpp")).toBeNull();
    expect(screen.getByText("立ち中K")).toBeTruthy();
  });

  // ★レビュー 中-1: 技の一覧が届く前は、応答の技の分類が分からない(全部「その他」に入る)ので、種類を技へ解かない。
  it.each(["types:special", "types:other"])("技の一覧が届く前の `%s` ⇒ 解かずに読み込み中を出す", (v) => {
    movesLoaded = false;
    renderPage(`/punish/search?self=1&opp=2&moves=${v}`);
    expect(document.querySelector("[data-punish-move-types-pending]")).toBeTruthy();
    expect(screen.queryByText("選んだ種類に、このタブで確定反撃のある技はありません。")).toBeNull();
    expect(candidateNames()).toBeNull();
    expect(params().get("moves")).toBe(v);
  });

  // ★レビュー 低-1: キャッシュの無いタブへ替えると、走査の取得中に選び場が作り直される。選び方は画面が持つので残る。
  it("走査の取得中を挟んで選び場が作り直されても、選び方(技を指定)を保つ", () => {
    loadingGuard = "block";
    renderPage("/punish/search?self=1&opp=2");
    toMoveMode();
    expect(screen.getByRole("button", { name: "技を指定" }).getAttribute("aria-pressed")).toBe("true");
    clickTab("ガード");
    expect(screen.queryByRole("heading", { name: "相手の技を選ぶ" })).toBeNull(); // 走査中＝選び場は描かない
    clickTab("ジャストパリィ");
    expect(screen.getByRole("button", { name: "技を指定" }).getAttribute("aria-pressed")).toBe("true");
    expect(optionIds()).toEqual([10, 11, 20, 21, 22]);
  });

  it("走査の取得中を挟んでも、種類へ戻したときに戻す直前の分類のチェックを保つ", () => {
    loadingGuard = "block";
    renderPage("/punish/search?self=1&opp=2");
    fireEvent.click(checkbox("必殺技"));
    toMoveMode();
    clickTab("ガード");
    clickTab("ジャストパリィ");
    toTypesMode();
    expect(params().get("moves")).toBe("types:special");
  });

  // ★レビュー 低-2: タブで 0 件になった分類も、選んでいるなら数 0 で出し、チェックを外せる。
  it("選んでいる分類が今のタブで 0 件でも、その分類のチェックを出して外せる", () => {
    blockTreeEmpty = true;
    renderPage("/punish/search?self=1&opp=2&guard=block&moves=types:normal,special");
    fireEvent.click(screen.getByRole("button", { name: "選び直す" }));
    const normal = document.querySelector('[data-punish-move-type="normal"]') as HTMLElement;
    expect(normal.textContent).toContain("(0)");
    fireEvent.click(within(normal).getByRole("checkbox"));
    expect(params().get("moves")).toBe("types:special");
  });
});
