import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import type { Move } from "@/features/moves/types";
import type { Preset, PresetAliasDetail } from "@/features/preset/types";
import { queryKeys } from "@/lib/query-keys";

import type { PunishList as PunishListData, PunishTree as PunishTreeData } from "../types";
import { PunishList } from "./PunishList";
import { PunishMovePresetAlias } from "./PunishMovePresetAlias";
import { PunishTree } from "./PunishTree";

// M48-08(CHANGE-256・DES-005 §6.9 と同じ解決の規則): 確定反撃の画面の特殊技・必殺技に、
// 既定のプリセットの表記を技名の横へ小さく添える(開発者決定 §9.4-4)。

const SELF = 1;
const OPP = 2;

function mv(id: number, characterId: number, code: string, category: string, nameJa: string): Move {
  return { id, characterId, code, category, isAerial: false, setupOnly: false, isDerived: false, nameJa };
}

const SELF_MOVES: Move[] = [
  mv(100, SELF, "shoryuken_heavy", "special", "強昇龍拳"),
  mv(101, SELF, "crouching_medium_kick", "normal", "しゃがみ中K"),
  mv(102, SELF, "collarbone_breaker", "unique", "鎖骨割り"),
  mv(103, SELF, "hadoken_light", "special", "弱波動拳"),
];
const OPP_MOVES: Move[] = [
  mv(200, OPP, "eagle_spike_light", "special", "弱イーグル・スパイク"),
  mv(201, OPP, "standing_heavy_punch", "normal", "立ち強P"),
];

const PRESETS: Preset[] = [
  { id: 1, code: "official_ja_move", name: "公式", isBuiltin: true },
  { id: 3, code: "numeric", name: "ナンバリング記法", isBuiltin: true },
];

function aliases(moves: Move[], texts: Record<number, string>): PresetAliasDetail[] {
  return Object.entries(texts).map(([id, aliasText]) => {
    const m = moves.find((x) => x.id === Number(id))!;
    return {
      moveId: m.id,
      moveCode: m.code,
      moveCategory: m.category,
      characterId: m.characterId,
      aliasText,
      officialAliasText: m.nameJa ?? undefined,
    };
  });
}

// ★弱波動拳(103)には行を置かない(表記が無い技は技名だけ)。しゃがみ中K(101)には置く
//   (通常技は対象外であることを主張するため)。
function seededClient(presetId: number): QueryClient {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 }, mutations: { retry: false } },
  });
  qc.setQueryData(queryKeys.config(), { defaults: { characterId: SELF, presetId } });
  qc.setQueryData(queryKeys.presets.all(), PRESETS);
  qc.setQueryData(queryKeys.moves.byCharacter(SELF), SELF_MOVES);
  qc.setQueryData(queryKeys.moves.byCharacter(OPP), OPP_MOVES);
  qc.setQueryData(
    queryKeys.presets.aliases(3, SELF, undefined),
    aliases(SELF_MOVES, { 100: "623HP", 101: "2MK", 102: "6MP" }),
  );
  qc.setQueryData(queryKeys.presets.aliases(3, OPP, undefined), aliases(OPP_MOVES, { 200: "214LK", 201: "5HP" }));
  return qc;
}

function wrap(qc: QueryClient, node: React.ReactNode) {
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false}>{node}</MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("PunishMovePresetAlias", () => {
  it("必殺技・特殊技には既定のプリセットの表記を添える", async () => {
    const qc = seededClient(3);
    wrap(
      qc,
      <>
        <PunishMovePresetAlias characterId={SELF} code="shoryuken_heavy" />
        <PunishMovePresetAlias characterId={SELF} code="collarbone_breaker" />
      </>,
    );
    await waitFor(() => expect(screen.getAllByTestId("punish-move-preset-alias")).toHaveLength(2));
    expect(screen.getAllByTestId("punish-move-preset-alias").map((e) => e.textContent)).toEqual(["623HP", "6MP"]);
  });

  it("通常技・表記の無い技・技の一覧に無い code には添えない", async () => {
    const qc = seededClient(3);
    wrap(
      qc,
      <>
        <PunishMovePresetAlias characterId={SELF} code="crouching_medium_kick" />
        <PunishMovePresetAlias characterId={SELF} code="hadoken_light" />
        <PunishMovePresetAlias characterId={SELF} code="no_such_move" />
        <PunishMovePresetAlias characterId={SELF} code={null} />
        <span data-testid="sentinel">x</span>
      </>,
    );
    await screen.findByTestId("sentinel");
    expect(screen.queryByTestId("punish-move-preset-alias")).toBeNull();
  });

  it("既定が公式表記なら添えず、別名も技の一覧も取得しない", async () => {
    const qc = seededClient(1);
    // ★取得しないことを見るため、別名と技の一覧のキャッシュを消してから描く
    //   (取りに行けば、fetch の無いテスト環境では失敗の状態が残る＝data が undefined のまま fetchStatus が動く)。
    qc.removeQueries({ queryKey: queryKeys.moves.byCharacter(SELF) });
    qc.removeQueries({ queryKey: queryKeys.presets.aliases(3, SELF, undefined) });
    wrap(qc, <PunishMovePresetAlias characterId={SELF} code="shoryuken_heavy" />);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByTestId("punish-move-preset-alias")).toBeNull();
    for (const key of [queryKeys.moves.byCharacter(SELF), queryKeys.presets.aliases(3, SELF, undefined)]) {
      const q = qc.getQueryCache().find({ queryKey: key, exact: true });
      expect(q?.state.fetchStatus ?? "idle", JSON.stringify(key)).toBe("idle");
      expect(q?.state.status === "error", JSON.stringify(key)).toBe(false);
      expect(qc.getQueryData(key)).toBeUndefined();
    }
  });
});

describe("確定反撃の画面に表記が出る(M48-08)", () => {
  it("サーチ: 相手の技(相手キャラの表記)と自分の始動技(自キャラの表記)", async () => {
    const tree: PunishTreeData = {
      selfCharacterId: SELF,
      opponentCharacterId: OPP,
      guardType: "guard",
      nodes: [
        {
          moveId: 200,
          code: "eagle_spike_light",
          nameJa: "弱イーグル・スパイク",
          advantage: 10,
          starters: [
            { moveId: 100, code: "shoryuken_heavy", nameJa: "強昇龍拳", lane: "reversal", startup: 5, combos: [] },
            { moveId: 101, code: "crouching_medium_kick", nameJa: "しゃがみ中K", lane: "normal", startup: 8, combos: [] },
          ],
        },
      ],
      manualReviewNodes: [],
    } as unknown as PunishTreeData;
    const qc = seededClient(3);
    wrap(qc, <PunishTree tree={tree} guardType="guard" />);
    await waitFor(() =>
      expect(screen.getAllByTestId("punish-move-preset-alias").map((e) => e.textContent)).toContain("214LK"),
    );
    // ★技名はそのまま出る(表記で置き換えない)。表記は技名の横に添えるだけ。
    expect(document.body.textContent).toContain("弱イーグル・スパイク214LK");
    // 自分の始動技(強昇龍拳)は自キャラの表記。しゃがみ中K(通常技)には添えない。★始動技は展開して出る。
    fireEvent.click(screen.getByText("弱イーグル・スパイク").closest('[role="button"]')!);
    await waitFor(() => expect(document.body.textContent).toContain("強昇龍拳"));
    const texts = screen.getAllByTestId("punish-move-preset-alias").map((e) => e.textContent);
    expect(texts).toContain("623HP");
    expect(texts).not.toContain("2MK");
  });

  it("マイリスト: 相手の技と、採用コンボの始動技", async () => {
    const list: PunishListData = {
      selfCharacterId: SELF,
      guardType: "guard",
      nodes: [
        {
          moveId: 200,
          code: "eagle_spike_light",
          nameJa: "弱イーグル・スパイク",
          opponentCharacterId: OPP,
          opponentCharacterNameJa: "ラシード",
          combos: [
            {
              comboId: 7,
              starterMoveId: 102,
              starterMoveCode: "collarbone_breaker",
              starterMoveNameJa: "鎖骨割り",
              stepCount: 3,
            },
          ],
        },
      ],
      unclassifiedNodes: [],
      hiddenPrunings: [],
      hiddenCurations: [],
    } as unknown as PunishListData;
    const qc = seededClient(3);
    wrap(qc, <PunishList list={list} />);
    await waitFor(() =>
      expect(screen.getAllByTestId("punish-move-preset-alias").map((e) => e.textContent)).toContain("214LK"),
    );
  });
});
