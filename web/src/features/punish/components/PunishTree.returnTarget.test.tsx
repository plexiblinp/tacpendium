import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { PunishTree } from "./PunishTree";
import type { PunishTree as PunishTreeData } from "../types";
import type { PunishReturnTarget } from "../returnTarget";

// ★M43-14: 成立ツリーから新規登録して戻ったとき、出発したノード(レーンまで一致)を開き、
//   保存した行へフォーカスと「今登録しました」の札を置く。キャンセルなら新規登録のボタンへフォーカス。

function ReturnProbe() {
  const state = useLocation().state as { punishReturn?: string } | null;
  return <span data-testid="probe-return">{state?.punishReturn ?? "none"}</span>;
}

function ui(tree: PunishTreeData, returnTarget: PunishReturnTarget | null, refreshing = false) {
  return (
    <PunishTree tree={tree} guardType="block" returnTarget={returnTarget} refreshing={refreshing} />
  );
}

function renderTree(tree: PunishTreeData, returnTarget: PunishReturnTarget | null, refreshing = false) {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  const wrap = (node: React.ReactNode) => (
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={["/punish/search"]}>
        <Routes>
          <Route path="/punish/search" element={node} />
          <Route path="/combos/new" element={<ReturnProbe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  const r = render(wrap(ui(tree, returnTarget, refreshing)));
  return {
    ...r,
    rerenderTree: (t: PunishTreeData, rf: boolean, rt: PunishReturnTarget | null = returnTarget) =>
      r.rerender(wrap(ui(t, rt, rf))),
  };
}

type Combo = PunishTreeData["nodes"][number]["starters"][number]["combos"][number];

const combo = (comboId: number, extra: Partial<Combo> = {}): Combo => ({
  comboId,
  damage: 2000,
  stepCount: 3,
  hitType: "punish_counter",
  adopted: false,
  hasMaterializedVersion: false,
  ...extra,
});

// 同じ始動技(100)が 2 つのレーンに出る。⇒ レーンまで一致したノードだけを開くことを見る。
function makeTree(dashCombos: Combo[]): PunishTreeData {
  return {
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
          { moveId: 100, code: "cr_mp", nameJa: "しゃがみ中P", lane: "ground", startup: 6, combos: [combo(301)] },
          { moveId: 100, code: "cr_mp", nameJa: "しゃがみ中P", lane: "dash", startup: 6, combos: dashCombos },
        ],
      },
      {
        moveId: 11,
        code: "hk",
        nameJa: "強K",
        advantage: 30,
        starters: [
          { moveId: 100, code: "cr_mp", nameJa: "しゃがみ中P", lane: "ground", startup: 6, combos: [combo(401)] },
        ],
      },
    ],
    manualReviewNodes: [
      { moveId: 20, code: "fireball", nameJa: "波動拳", reasonCode: "distance_dependent", registeredCombos: [] },
    ],
  };
}

const saved: PunishReturnTarget = {
  opponentMoveId: 10,
  starterMoveId: 100,
  lane: "dash",
  registeredComboId: 202,
};

describe("PunishTree の戻り先(M43-14)", () => {
  it("保存して戻ると、出発したノード(レーンまで一致)だけが開き、保存した行にフォーカスと札がある", async () => {
    renderTree(makeTree([combo(201), combo(202)]), saved);

    expect(screen.getByText("コンボ #201")).toBeTruthy();
    expect(screen.getByText("コンボ #202")).toBeTruthy();
    // 同じ始動技の別レーン(ground)と、別の相手技は開かない。
    expect(screen.queryByText("コンボ #301")).toBeNull();
    expect(screen.queryByText("コンボ #401")).toBeNull();

    await waitFor(() =>
      expect(document.activeElement?.getAttribute("data-punish-combo-id")).toBe("202"),
    );
    const badge = screen.getByText("今登録しました");
    expect(badge.closest("[data-punish-combo-id]")?.getAttribute("data-punish-combo-id")).toBe(
      "202",
    );
  });

  it("札は × で消せる", () => {
    renderTree(makeTree([combo(202)]), saved);
    fireEvent.click(screen.getByRole("button", { name: "今登録しましたの印を消す" }));
    expect(screen.queryByText("今登録しました")).toBeNull();
    // 行そのものは残る(比べられる)。
    expect(screen.getByText("コンボ #202")).toBeTruthy();
  });

  it("保存した行がまだ無い(取り直し中)なら待ち、取り直したツリーに現れたらフォーカスを置く", async () => {
    const { rerenderTree } = renderTree(makeTree([combo(201)]), saved, true);
    expect(screen.getByText("コンボ #201")).toBeTruthy();
    expect(document.activeElement?.getAttribute("data-punish-combo-id")).toBeNull();

    rerenderTree(makeTree([combo(201), combo(202)]), false);
    await waitFor(() =>
      expect(document.activeElement?.getAttribute("data-punish-combo-id")).toBe("202"),
    );
  });

  it("取り直しの前に目印が捨てられたら(タブ ・キャラの変更)、後から行が現れてもフォーカスを置かない", async () => {
    const { rerenderTree } = renderTree(makeTree([combo(201)]), saved, true);
    rerenderTree(makeTree([combo(201)]), true, null);
    rerenderTree(makeTree([combo(201), combo(202)]), false, null);
    await new Promise((r) => setTimeout(r, 50));
    expect(document.activeElement?.getAttribute("data-punish-combo-id")).toBeNull();
  });

  it("「変換済み」に畳まれた行なら、その畳みも開いてフォーカスを置く", async () => {
    renderTree(makeTree([combo(201), combo(202, { hitType: "normal", hasMaterializedVersion: true })]), saved);
    await waitFor(() =>
      expect(document.activeElement?.getAttribute("data-punish-combo-id")).toBe("202"),
    );
    expect(screen.getByRole("button", { name: /変換済み/ }).getAttribute("aria-expanded")).toBe(
      "true",
    );
  });

  it("キャンセルで戻ると、出発したノードを開き、新規登録のボタンにフォーカスを置く(札は無い)", async () => {
    renderTree(makeTree([combo(201)]), { ...saved, registeredComboId: null });
    await waitFor(() =>
      expect(document.activeElement?.getAttribute("data-punish-register-for")).toBe("10:100:dash"),
    );
    expect(screen.queryByText("今登録しました")).toBeNull();
  });

  it.each([
    ["相手技がツリーに無い", { ...saved, opponentMoveId: 999 }],
    ["レーンが違う", { ...saved, lane: "jump" }],
  ])("戻り先を探せないときは今までどおり(何も開かない ・札もフォーカスも無い): %s", (_n, target) => {
    renderTree(makeTree([combo(202)]), target);
    expect(screen.queryByText("コンボ #202")).toBeNull();
    expect(screen.queryByText("今登録しました")).toBeNull();
    expect(screen.queryByText("このコンボを新規登録する")).toBeNull();
  });

  it("目印が無ければ今までどおり(全部閉じている)", () => {
    renderTree(makeTree([combo(202)]), null);
    expect(screen.queryByText("コンボ #202")).toBeNull();
    expect(screen.queryByText("今登録しました")).toBeNull();
  });

  it("手動確認レーンの「登録して採用」の戻り先には目印を付けない(戻り方は今のまま)", () => {
    renderTree(makeTree([combo(202)]), null);
    fireEvent.click(screen.getByText("登録して採用"));
    expect(screen.getByTestId("probe-return").textContent).toBe(
      "/punish/search?self=1&opp=2&guard=block",
    );
  });
});
