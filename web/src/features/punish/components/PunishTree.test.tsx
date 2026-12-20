import { afterEach, describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// M51-02b: 部品が locale を引くようになったため、実物の i18n(ja)を読む。
import i18n from "@/lib/i18n";

import { PunishTree } from "./PunishTree";
import type { PunishTree as PunishTreeData } from "../types";

function LocationProbe() {
  const loc = useLocation();
  const state = loc.state as {
    punishReturn?: string;
    punishSelfCharacterId?: number;
    opponentMoveId?: number;
    hitType?: string;
    punishGuardType?: string;
    punishLockedLead?: unknown;
  } | null;
  return (
    <div>
      <span data-testid="probe-path">{loc.pathname}</span>
      <span data-testid="probe-search">{loc.search}</span>
      <span data-testid="probe-return">{state?.punishReturn ?? "none"}</span>
      <span data-testid="probe-self-character">
        {state?.punishSelfCharacterId ?? "none"}
      </span>
      <span data-testid="probe-opponent-move">
        {state?.opponentMoveId ?? "none"}
      </span>
      <span data-testid="probe-hit-type">{state?.hitType ?? "none"}</span>
      <span data-testid="probe-guard-type">{state?.punishGuardType ?? "none"}</span>
      {/* ★M43-13: 成立ツリーの新規登録が渡す固定の手の指定。 */}
      <span data-testid="probe-locked-lead">
        {state?.punishLockedLead ? JSON.stringify(state.punishLockedLead) : "none"}
      </span>
    </div>
  );
}

function renderTree(tree: PunishTreeData, guardType = "just_parry") {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false} initialEntries={["/punish/search"]}>
        <Routes>
          <Route
            path="/punish/search"
            element={<PunishTree tree={tree} guardType={guardType} />}
          />
          <Route path="/combos/new" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const treeWithJumpStarterNoCombos: PunishTreeData = {
  selfCharacterId: 1,
  opponentCharacterId: 2,
  guardType: "just_parry",
  nodes: [
    {
      moveId: 10,
      code: "hp",
      nameJa: "強P",
      advantage: 40,
      starters: [
        {
          moveId: 100,
          code: "jumping_heavy_punch",
          nameJa: "ジャンプ強P",
          lane: "jump",
          startup: 9,
          combos: [], // 孫 0 件
        },
      ],
    },
  ],
  manualReviewNodes: [
    {
      moveId: 20,
      code: "fireball",
      nameJa: "波動拳",
      reasonCode: "distance_dependent",
      registeredCombos: [],
    },
  ],
};

const treeWithGrandchildCombos: PunishTreeData = {
  selfCharacterId: 1,
  opponentCharacterId: 2,
  guardType: "just_parry",
  nodes: [
    {
      moveId: 10,
      code: "hp",
      nameJa: "強P",
      advantage: 40,
      starters: [
        {
          moveId: 100,
          code: "cr_mp",
          nameJa: "しゃがみ中P",
          lane: "ground",
          startup: 6,
          combos: [
            { comboId: 201, damage: 2000, stepCount: 3, hitType: "normal", adopted: false, hasMaterializedVersion: false },
            {
              comboId: 202,
              damage: 3000,
              stepCount: 4,
              hitType: "punish_counter",
              adopted: false,
              hasMaterializedVersion: false,
            },
          ],
        },
      ],
    },
  ],
  manualReviewNodes: [],
};

// ★★M24-07(SM-133): 確定反撃サーチは相手の技(第 1 階層)と自分の始動技(第 2 階層)を
//   同じ形で並べており、太さの差(font-semibold / font-medium)しか手掛かりが無かった。
//   ⇒ 帰属ラベルを両方へ足した。片方だけだと読み分けの役に立たない。
//
// ★★M24-07 レビュー(中-6): 語(「自分の技」/「自分の始動技」)と形(バッジ/プレーン
//   テキスト)が 3 面で割れていた。⇒ constants/punish.ts と PunishAttributionBadge へ
//   1 本化した。本ファイルにその観測が無かったため下の it を足す。

describe("PunishTree", () => {
  it("孫コンボ行に変換ボタンを出す(punish_counter 系には出さない・§4.8)", () => {
    renderTree(treeWithGrandchildCombos);
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 相手技を展開
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 始動技を展開
    expect(screen.getByText("コンボ #201")).toBeTruthy();
    expect(screen.getByText("コンボ #202")).toBeTruthy();
    // normal の 201 にのみ出て、punish_counter の 202 には出ない → 合計 1 個。
    // ★M43-09: ジャストパリィのタブ(本 fixture)では文言に種別が付く。⇒ 前方一致で数える。
    expect(screen.getAllByText(/^パニッシュカウンター版を作る/).length).toBe(1);
  });

  it("★帰属ラベルは相手側・自分側とも同じ語と形で出る(M24-07 レビュー 中-6)", () => {
    renderTree(treeWithGrandchildCombos);
    // 第 1 階層(相手の技)は展開前から出ている。
    expect(screen.getAllByText("相手の技").length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 相手技を展開
    // 第 2 階層(自分の始動技)。★語は「自分の技」ではない —— 3 面で 1 本に揃えてある。
    expect(screen.getAllByText("自分の始動技").length).toBeGreaterThan(0);
    expect(screen.queryByText("自分の技")).toBeNull();
  });

  it("相手技→始動技→(孫 0 でも)新規登録リンクの 3 階層を描画し、レーンバッジを出す", () => {
    renderTree(treeWithJumpStarterNoCombos);

    // 親: 相手技 + 有利フレーム。
    expect(screen.getByText("強P")).toBeTruthy();
    expect(screen.getByText("有利 +40F")).toBeTruthy();

    // 親を展開 → 子(始動技)とレーンバッジ。
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    expect(screen.getByText("ジャンプ強P")).toBeTruthy();
    expect(screen.getByText("ジャンプ経由")).toBeTruthy();

    // 子を展開 → 孫 0 件でも「新規登録」リンクが出る。
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    expect(screen.getByText("このコンボを新規登録する")).toBeTruthy();
  });

  it("手動確認レーンに理由バッジ(距離依存)を出す", () => {
    renderTree(treeWithJumpStarterNoCombos);
    expect(screen.getByText("波動拳")).toBeTruthy();
    expect(screen.getByText("距離依存")).toBeTruthy();
  });

  it("成立ツリーの新規登録はキャラと hit_type を固定するが、自動採用用の相手技は渡さない", () => {
    renderTree(treeWithJumpStarterNoCombos);
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 親展開
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 子展開
    fireEvent.click(screen.getByText("このコンボを新規登録する"));

    expect(screen.getByTestId("probe-path").textContent).toBe("/combos/new");
    expect(screen.getByTestId("probe-search").textContent).toBe("?character=1");
    // ★M43-14: 戻り先は出発したノード(相手技 ・始動技 ・レーン)の目印を持つ。
    expect(screen.getByTestId("probe-return").textContent).toBe(
      "/punish/search?self=1&opp=2&guard=just_parry&focusOpp=10&focusStarter=100&focusLane=jump",
    );
    expect(screen.getByTestId("probe-self-character").textContent).toBe("1");
    expect(screen.getByTestId("probe-opponent-move").textContent).toBe("none");
    expect(screen.getByTestId("probe-hit-type").textContent).toBe(
      "just_parry_punish_counter",
    );
  });

  it("★M43-13: 成立ツリーの新規登録は始動技とレーンを渡す(エディタが先頭を固定する)", () => {
    renderTree(treeWithJumpStarterNoCombos);
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 親展開
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 子展開
    fireEvent.click(screen.getByText("このコンボを新規登録する"));
    expect(JSON.parse(screen.getByTestId("probe-locked-lead").textContent ?? "")).toEqual({
      lane: "jump",
      starterMoveId: 100,
      starterCode: "jumping_heavy_punch",
    });
  });

  it("★M43-13 対照: 手動確認レーンの「登録して採用」は固定の手を渡さない(今のまま)", () => {
    renderTree(treeWithJumpStarterNoCombos);
    fireEvent.click(screen.getByText("登録して採用"));
    expect(screen.getByTestId("probe-locked-lead").textContent).toBe("none");
  });

  it("ガードタブの手動登録へ自キャラ・opponentMoveId・punish_counter を渡す", () => {
    renderTree(treeWithJumpStarterNoCombos, "block");
    fireEvent.click(screen.getByText("登録して採用"));
    // ★M43-12(b): タブも渡す(エディタがレシピの始動技からヒット種別を決めるため)。
    expect(screen.getByTestId("probe-guard-type").textContent).toBe("block");
    expect(screen.getByTestId("probe-self-character").textContent).toBe("1");
    expect(screen.getByTestId("probe-opponent-move").textContent).toBe("20");
    expect(screen.getByTestId("probe-hit-type").textContent).toBe(
      "punish_counter",
    );
  });

  it("相手技行に『確定反撃のない技なので隠す』と隠す理由入力欄を出す", () => {
    renderTree(treeWithJumpStarterNoCombos);
    expect(screen.getByText("確定反撃のない技なので隠す")).toBeTruthy();
    expect(screen.getByLabelText("隠す理由(任意)")).toBeTruthy();
  });

  it("始動技行に『採用/不採用』トグルと不採用理由入力欄を出す", () => {
    renderTree(treeWithJumpStarterNoCombos);
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 親展開 → 始動技表示
    expect(screen.getByText("ジャンプ経由")).toBeTruthy();
    expect(screen.getByText("採用")).toBeTruthy();
    expect(screen.getByText("不採用として記録")).toBeTruthy();
    expect(screen.getByLabelText("不採用理由(任意)")).toBeTruthy();
    // ★M48-03(#20): 保存しない方は「今だけ隠す」。旧い語「一時非表示」「不採用」単独は残さない。
    expect(screen.getByText("今だけ隠す")).toBeTruthy();
    expect(screen.queryByText("一時非表示")).toBeNull();
    expect(screen.queryByText("不採用")).toBeNull();
  });

  it("採用済みの verdict はトグルボタンが押下状態(aria-pressed)になる", () => {
    const tree: PunishTreeData = {
      selfCharacterId: 1,
      opponentCharacterId: 2,
      guardType: "just_parry",
      nodes: [
        {
          moveId: 10,
          code: "hp",
          nameJa: "強P",
          advantage: 40,
          starters: [
            {
              moveId: 100,
              code: "slp",
              nameJa: "立ち弱P",
              lane: "ground",
              startup: 5,
              verdict: "adopted",
              combos: [],
            },
          ],
        },
      ],
      manualReviewNodes: [],
    };
    renderTree(tree);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    expect(screen.getByText("採用").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("不採用として記録").getAttribute("aria-pressed")).toBe("false");
  });

  it("始動技を一時的に隠すと消え、再表示で戻る", () => {
    renderTree(treeWithJumpStarterNoCombos);
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 親展開
    expect(screen.getByText("ジャンプ強P")).toBeTruthy();
    // 一時的に隠す。
    fireEvent.click(screen.getByLabelText("この始動技を今だけ隠す"));
    expect(screen.queryByText("ジャンプ強P")).toBeNull();
    // 再表示コントロールが出る。★M48-03(#20): 保存しない側の語は「今だけ隠す」にそろえる。
    expect(screen.getByText(/今だけ隠しているもの: 始動技 1 件/)).toBeTruthy();
    fireEvent.click(screen.getByText("すべて再表示"));
    expect(screen.getByText("ジャンプ強P")).toBeTruthy();
  });

  it("始動技にコンボが紐づく場合、行を増やさず件数バッジ(コンボ N件)を出す", () => {
    const tree: PunishTreeData = {
      selfCharacterId: 1,
      opponentCharacterId: 2,
      guardType: "just_parry",
      nodes: [
        {
          moveId: 10,
          code: "hp",
          nameJa: "強P",
          advantage: 40,
          starters: [
            {
              moveId: 100,
              code: "slp",
              nameJa: "立ち弱P",
              lane: "ground",
              startup: 5,
              combos: [
                { comboId: 1, adopted: false, stepCount: 3, hasMaterializedVersion: false },
                { comboId: 2, adopted: true, stepCount: 4, hasMaterializedVersion: false },
              ],
            },
          ],
        },
      ],
      manualReviewNodes: [],
    };
    renderTree(tree);
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 親展開 → 始動技表示
    // 展開前(始動技行ヘッダー内)に件数バッジが出る。
    expect(screen.getByText("コンボ 2件")).toBeTruthy();
  });

  // 2026-07-26 開発者フィードバック 7: 成立ツリーの孫コンボにレシピを出す。
  it("成立ツリーの孫コンボにレシピを出し、無ければ出さない", () => {
    const tree: PunishTreeData = {
      selfCharacterId: 1,
      opponentCharacterId: 2,
      guardType: "just_parry",
      nodes: [
        {
          moveId: 10,
          code: "hp",
          nameJa: "強P",
          advantage: 40,
          starters: [
            {
              moveId: 100,
              code: "slp",
              nameJa: "立ち弱P",
              lane: "ground",
              startup: 5,
              combos: [
                { comboId: 77, stepCount: 3, adopted: false, hasMaterializedVersion: false, recipe: "弱P > 中K > 波動拳" },
                { comboId: 78, stepCount: 2, adopted: false, hasMaterializedVersion: false },
              ],
            },
          ],
        },
      ],
      manualReviewNodes: [],
    };
    renderTree(tree);
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 相手技
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 始動技

    expect(screen.getByText("弱P > 中K > 波動拳")).toBeTruthy();
    // recipe 未設定の行はコンボ自体は出るがレシピ行は出さない。
    expect(screen.getByText("コンボ #78")).toBeTruthy();
  });

  // M18-03a §4.5: 自動判定できない相手技への既登録表示。
  it("自動判定できない相手技の配下に『登録済みの確定反撃』を出す", () => {
    const tree: PunishTreeData = {
      selfCharacterId: 1,
      opponentCharacterId: 2,
      guardType: "just_parry",
      nodes: [],
      manualReviewNodes: [
        {
          moveId: 20,
          code: "fireball",
          nameJa: "波動拳",
          reasonCode: "distance_dependent",
          registeredCombos: [
            {
              comboId: 77,
              damage: 2800,
              stepCount: 5,
              starterMoveCode: "standing_light_punch",
              starterMoveNameJa: "立ち弱P",
              recipe: "弱K > 強P",
            },
          ],
        },
      ],
    };
    renderTree(tree);
    // フレーム判定の結果ではないと分かる見出しを置き、成立ツリーの候補と混ぜない。
    expect(screen.getByText("登録済みの確定反撃")).toBeTruthy();
    expect(screen.getByText("コンボ #77")).toBeTruthy();
    expect(screen.getByText("始動 立ち弱P")).toBeTruthy();
    expect(screen.getByText("ダメージ 2800")).toBeTruthy();
    expect(screen.getByText("弱K > 強P")).toBeTruthy();
  });

  it("既登録が無い相手技には『登録済みの確定反撃』の見出しを出さない", () => {
    renderTree(treeWithJumpStarterNoCombos);
    expect(screen.queryByText("登録済みの確定反撃")).toBeNull();
    // 既存の理由バッジ・手動登録導線は不変。
    expect(screen.getByText("距離依存")).toBeTruthy();
    expect(screen.getByText("登録して採用")).toBeTruthy();
  });

  it("PC版作成済みの基底だけを末尾の『変換済み』へ畳み、展開時に理由バッジを出す", () => {
    const tree: PunishTreeData = {
      ...treeWithGrandchildCombos,
      nodes: [
        {
          ...treeWithGrandchildCombos.nodes[0],
          starters: [
            {
              ...treeWithGrandchildCombos.nodes[0].starters[0],
              combos: [
                {
                  comboId: 201,
                  stepCount: 3,
                  adopted: false,
                  hasMaterializedVersion: false,
                },
                {
                  comboId: 202,
                  stepCount: 4,
                  adopted: false,
                  hasMaterializedVersion: true,
                },
              ],
            },
          ],
        },
      ],
    };
    renderTree(tree);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);

    expect(screen.getByText("コンボ #201")).toBeTruthy();
    expect(screen.queryByText("コンボ #202")).toBeNull();
    fireEvent.click(screen.getByText("変換済み (1 件)"));
    expect(screen.getByText("コンボ #202")).toBeTruthy();
    expect(screen.getByText("PC 版を作成済み")).toBeTruthy();
  });

  it("変換済みが 0 件なら折りたたみを出さない", () => {
    renderTree(treeWithGrandchildCombos);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    expect(screen.queryByText(/変換済み/)).toBeNull();
  });

  it("レーン名が『その場/前方ステップ』で表示される", () => {
    const tree: PunishTreeData = {
      selfCharacterId: 1,
      opponentCharacterId: 2,
      guardType: "just_parry",
      nodes: [
        {
          moveId: 10,
          code: "hp",
          nameJa: "強P",
          advantage: 40,
          starters: [
            { moveId: 100, code: "slp", nameJa: "立ち弱P", lane: "ground", startup: 5, combos: [] },
            { moveId: 100, code: "slp", nameJa: "立ち弱P", lane: "dash", startup: 5, slack: 10, combos: [] },
          ],
        },
      ],
      manualReviewNodes: [],
    };
    renderTree(tree);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    expect(screen.getByText("その場")).toBeTruthy();
    expect(screen.getByText("前方ステップ")).toBeTruthy();
  });
});

// ===========================================================================
// M43-09: 探す画面の変換も、いま表示しているタブの種別で要求する
//
// ★本ファイルは API をモックしない(実フックを通す)。⇒ fetch を差し替えて、
//   実際に送られる body の guardType を確かめる。
// ===========================================================================
describe("PunishTree の変換はタブの種別で要求する(M43-09)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function spyMaterialize() {
    return vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ comboId: 300, alreadyExisted: false, adoptedExisting: false, damageAdded: false }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
  }

  async function sentBody(spy: ReturnType<typeof spyMaterialize>) {
    await waitFor(() =>
      expect(spy.mock.calls.some(([url]) => String(url).includes("/materialize"))).toBe(true),
    );
    const call = spy.mock.calls.find(([url]) => String(url).includes("/materialize"))!;
    return JSON.parse(String((call[1] as RequestInit).body));
  }

  it("ジャストパリィのタブ: 文言に種別が付き、guardType=just_parry を送る", async () => {
    const spy = spyMaterialize();
    renderTree(treeWithGrandchildCombos, "just_parry");
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);

    const button = screen.getByText("パニッシュカウンター版を作る（ジャストパリィ）");
    expect(button.getAttribute("title")).toContain("自動で計算せず");
    fireEvent.click(button);
    expect(await sentBody(spy)).toEqual({ opponentMoveId: 10, guardType: "just_parry" });
  });

  it("ガードのタブ: 文言は従来どおりで、guardType=block を送る", async () => {
    const spy = spyMaterialize();
    renderTree({ ...treeWithGrandchildCombos, guardType: "block" }, "block");
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);

    const button = screen.getByText("パニッシュカウンター版を作る");
    expect(button.getAttribute("title")).toBeNull();
    fireEvent.click(button);
    expect(await sentBody(spy)).toEqual({ opponentMoveId: 10, guardType: "block" });
  });
});

// ===========================================================================
// ★M43-10: 採用できるのはタブと一致するパニッシュカウンター版だけ(指示書 §4.1)。
//   ガードのタブで、§4.1 の表の行 ＋ もう一方のタブの PC 版を 1 本ずつ並べる。
// ===========================================================================
describe("PunishTree の採用のボタン(M43-10)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const combo = (
    comboId: number,
    hitType: string,
    adopted: boolean,
    hasMaterializedVersion = false,
  ) => ({ comboId, damage: 1000, stepCount: 2, hitType, adopted, hasMaterializedVersion });

  const treeForAdopt: PunishTreeData = {
    selfCharacterId: 1,
    opponentCharacterId: 2,
    guardType: "block",
    nodes: [
      {
        moveId: 10,
        code: "hp",
        nameJa: "強P",
        advantage: 40,
        starters: [
          {
            moveId: 100,
            code: "cr_mp",
            nameJa: "しゃがみ中P",
            lane: "ground",
            startup: 6,
            combos: [
              combo(301, "punish_counter", false), // タブの PC 版・未採用
              combo(302, "punish_counter", true), // タブの PC 版・採用済み
              combo(303, "normal", false), // 通常版・PC 版はまだ無い
              combo(304, "normal", true), // 通常版のまま採用済み(既存の行)
              combo(305, "just_parry_punish_counter", false), // もう一方のタブの PC 版
              combo(306, "normal", false, true), // 通常版・タブの PC 版を作成済み(基底)
            ],
          },
        ],
      },
    ],
    manualReviewNodes: [],
  };

  function rowOf(comboId: number): HTMLElement {
    return screen.getByText(`コンボ #${comboId}`).closest("li")!;
  }

  function openAll() {
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getByText(/変換済み/));
  }

  it("§4.1 の表どおりにボタンを出し分ける(ガードのタブ)", () => {
    renderTree(treeForAdopt, "block");
    openAll();

    const r301 = within(rowOf(301));
    expect(r301.getByRole("button", { name: "確定反撃に採用" }).getAttribute("aria-pressed")).toBe("false");
    expect(r301.queryByText(/^パニッシュカウンター版を作る/)).toBeNull();

    const r302 = within(rowOf(302));
    expect(r302.getByRole("button", { name: "確定反撃に採用済み" }).getAttribute("aria-pressed")).toBe("true");

    // 通常版・未採用 → 採用のボタンは無く、PC 版を作るだけ。
    const r303 = within(rowOf(303));
    expect(r303.queryByText(/確定反撃に採用/)).toBeNull();
    expect(r303.getByText("パニッシュカウンター版を作る")).toBeTruthy();

    // 通常版のまま採用済み(既存の行)→「採用済み(通常版)」で外せる ＋ PC 版を作る。
    const r304 = within(rowOf(304));
    expect(r304.getByRole("button", { name: "確定反撃に採用済み（通常版）" }).getAttribute("aria-pressed")).toBe("true");
    expect(r304.getByText("パニッシュカウンター版を作る")).toBeTruthy();

    // もう一方のタブの PC 版 → 採用も変換も出さない。
    const r305 = within(rowOf(305));
    expect(r305.queryByText(/確定反撃に採用/)).toBeNull();
    expect(r305.queryByText(/^パニッシュカウンター版を作る/)).toBeNull();

    // PC 版を作成済みの基底 → 採用のボタンは無い(PC 版は自分の行で採用する＝開発者の回答)。
    const r306 = within(rowOf(306));
    expect(r306.getByText("PC 版を作成済み")).toBeTruthy();
    expect(r306.queryByText(/確定反撃に採用/)).toBeNull();
  });

  it("タブの PC 版の行の採用は、その PC 版の comboId で要求する", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 204 }));
    renderTree(treeForAdopt, "block");
    openAll();

    fireEvent.click(within(rowOf(301)).getByRole("button", { name: "確定反撃に採用" }));
    await waitFor(() =>
      expect(spy.mock.calls.some(([url]) => String(url).includes("/api/combo-punishes"))).toBe(true),
    );
    const call = spy.mock.calls.find(([url]) => String(url).includes("/api/combo-punishes"))!;
    expect((call[1] as RequestInit).method).toBe("POST");
    expect(JSON.parse(String((call[1] as RequestInit).body))).toEqual({ comboId: 301, opponentMoveId: 10 });
  });

  it("既存の通常版の採用は「外す」(DELETE)で外せる", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 204 }));
    renderTree(treeForAdopt, "block");
    openAll();

    fireEvent.click(within(rowOf(304)).getByRole("button", { name: "確定反撃に採用済み（通常版）" }));
    await waitFor(() =>
      expect(spy.mock.calls.some(([url]) => String(url).includes("/api/combo-punishes"))).toBe(true),
    );
    const call = spy.mock.calls.find(([url]) => String(url).includes("/api/combo-punishes"))!;
    expect((call[1] as RequestInit).method).toBe("DELETE");
    expect(JSON.parse(String((call[1] as RequestInit).body))).toEqual({ comboId: 304, opponentMoveId: 10 });
  });

  it("ジャストパリィのタブでは、ガードの PC 版に採用のボタンを出さない", () => {
    renderTree({ ...treeForAdopt, guardType: "just_parry" }, "just_parry");
    openAll();
    expect(within(rowOf(301)).queryByText(/確定反撃に採用/)).toBeNull();
    expect(within(rowOf(305)).getByRole("button", { name: "確定反撃に採用" })).toBeTruthy();
    // 採用済みのガードの PC 版は、このタブではタブ名を添えて外せる。
    expect(within(rowOf(302)).getByRole("button", { name: "確定反撃に採用済み（ガード）" })).toBeTruthy();
  });
});

// ★M43-12: 始動技がドライブインパクト(category = drive_impact)なら、その始動技の下の
//   「このコンボを新規登録する」はタブのインパクトの値を事前入力し、変換ボタンの title もインパクトの文言にする。
const treeWithDriveImpactStarter: PunishTreeData = {
  selfCharacterId: 1,
  opponentCharacterId: 2,
  guardType: "just_parry",
  nodes: [
    {
      moveId: 10,
      code: "hp",
      nameJa: "強P",
      advantage: 40,
      starters: [
        {
          moveId: 101,
          code: "drive_impact",
          nameJa: "ドライブインパクト",
          lane: "ground",
          category: "drive_impact",
          startup: 26,
          combos: [
            { comboId: 700, stepCount: 3, hitType: "normal", adopted: false, hasMaterializedVersion: false },
          ],
        },
      ],
    },
  ],
  manualReviewNodes: [],
};

describe("M43-12 インパクト始動の始動技", () => {
  it.each([
    ["just_parry", "drive_impact_just_parry_punish_counter"],
    ["block", "drive_impact_punish_counter"],
  ])("%s のタブ: 新規登録の事前入力は %s", (guard, want) => {
    renderTree({ ...treeWithDriveImpactStarter, guardType: guard }, guard);
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 親展開
    fireEvent.click(screen.getAllByLabelText("expand")[0]); // 子展開
    fireEvent.click(screen.getByText("このコンボを新規登録する"));
    expect(screen.getByTestId("probe-hit-type").textContent).toBe(want);
    expect(screen.getByTestId("probe-guard-type").textContent).toBe(guard);
  });

  it("変換ボタンの title はインパクトとして作り、計算しないことを述べる", () => {
    renderTree(treeWithDriveImpactStarter, "block");
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    const button = screen.getByRole("button", { name: "パニッシュカウンター版を作る" });
    expect(button.getAttribute("title")).toContain("インパクトのパニッシュカウンターとして作ります");
  });
});

// ★M51-02b: 画面の文言は locale から引く。英語を選ぶと日本語が残らない(技名＝データは除く)。
describe("PunishTree の英語表示(M51-02b)", () => {
  const JA_CHARS = /[぀-ヿ㐀-鿿]/;
  const DATA_NAMES = ["強P", "しゃがみ中P", "波動拳", "立ち弱P"];
  const enTree: PunishTreeData = {
    selfCharacterId: 1,
    opponentCharacterId: 2,
    guardType: "just_parry",
    nodes: [
      {
        moveId: 10,
        code: "hp",
        nameJa: "強P",
        advantage: 40,
        starters: [
          {
            moveId: 100,
            code: "cr_mp",
            nameJa: "しゃがみ中P",
            lane: "dash",
            startup: 6,
            slack: 2,
            combos: [
              { comboId: 201, damage: 2000, stepCount: 3, hitType: "normal", adopted: true, hasMaterializedVersion: false },
              { comboId: 202, damage: 3000, stepCount: 4, hitType: "just_parry_punish_counter", adopted: false, hasMaterializedVersion: false },
              { comboId: 203, damage: 2500, stepCount: 4, hitType: "normal", adopted: false, hasMaterializedVersion: true },
            ],
          },
        ],
      },
    ],
    manualReviewNodes: [
      {
        moveId: 20,
        code: "fireball",
        nameJa: "波動拳",
        reasonCode: "distance_dependent",
        registeredCombos: [
          { comboId: 301, damage: 1800, stepCount: 2, starterMoveCode: "lp", starterMoveNameJa: "立ち弱P" },
        ],
      },
    ],
  };

  function visibleTexts(root: HTMLElement): string[] {
    const attrs = [...root.querySelectorAll("[title],[placeholder],[aria-label]")].flatMap((el) =>
      ["title", "placeholder", "aria-label"].map((a) => el.getAttribute(a) ?? ""),
    );
    return [root.textContent ?? "", ...attrs];
  }

  function expandAll() {
    // 相手技 → 始動技 → 変換済み の順に開く。
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getByRole("button", { name: /Converted|変換済み/ }));
  }

  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja: 移す前と同じ文言で出る", () => {
    renderTree(enTree);
    expandAll();
    for (const s of [
      "反撃候補",
      "有利 +40F",
      "発生 6F",
      "残り猶予 2F",
      "コンボ 3件",
      "前方ステップ",
      "確定反撃に採用済み（通常版）",
      "変換済み (1 件)",
      "PC 版を作成済み",
      "このコンボを新規登録する",
      "自動判定できない相手技",
      "距離依存",
      "登録済みの確定反撃",
      "コンボ #301",
      "ダメージ 1800",
      "2 ステップ",
    ]) {
      expect(screen.getAllByText(s).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByText("相手の技").length).toBeGreaterThan(0);
    expect(screen.getAllByPlaceholderText("不採用理由(任意)").length).toBe(1);
  });

  it("en: 英語で出て、技名(データ)のほかに日本語が残らない", async () => {
    await i18n.changeLanguage("en");
    const { container } = renderTree(enTree);
    expandAll();
    for (const s of visibleTexts(container)) {
      let rest = s;
      for (const name of DATA_NAMES) rest = rest.split(name).join("");
      expect(rest).not.toMatch(JA_CHARS);
    }
    expect(screen.getByText("Punish candidates")).toBeTruthy();
    expect(screen.getByText("Forward dash")).toBeTruthy();
    expect(screen.getByText("Adopted as punish (normal version)")).toBeTruthy();
    expect(screen.getByText("Distance-dependent")).toBeTruthy();
    expect(screen.getByText("Startup 6F")).toBeTruthy();
    expect(screen.getAllByText("Opponent's move").length).toBeGreaterThan(0);
    // 技名はデータとしてそのまま出る。
    expect(screen.getAllByText("強P").length).toBeGreaterThan(0);
  });
});
