import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";

import "@/lib/i18n";

import { PunishTree } from "./PunishTree";
import type { PunishTree as PunishTreeData } from "../types";

// ★M55-01(followup `punish-tree-silent-mutation-errors`): ツリーの 4 つの操作
//   (隠す ・採否の記録 ・採否の解除 ・採用の解除)の失敗を、採用 ・変換と同じ形(理由つきのトースト)で出す。
//   ★楽観的な更新はしていない ⇒ 失敗のとき画面は押す前のまま(採否 ・採用のボタンの押下状態が変わらない)。

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const tree: PunishTreeData = {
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
          verdict: "adopted",
          combos: [
            {
              comboId: 301,
              damage: 2000,
              stepCount: 3,
              hitType: "punish_counter",
              adopted: true,
              hasMaterializedVersion: false,
            },
          ],
        },
        {
          moveId: 101,
          code: "st_mk",
          nameJa: "立ち中K",
          lane: "ground",
          startup: 8,
          combos: [],
        },
      ],
    },
  ],
  manualReviewNodes: [],
};

function renderTree() {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false} initialEntries={["/punish/search"]}>
        <PunishTree tree={tree} guardType="block" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function openAll() {
  fireEvent.click(screen.getAllByLabelText("expand")[0]); // 相手技
  for (const el of screen.getAllByLabelText("expand")) fireEvent.click(el); // 始動技
}

// サーバの拒否(理由つき)。fetchJSON は `HTTP <status>: <body>` の Error を投げる。
// ★Response は 1 回しか読めないため、呼ぶたびに作る(表記の添え書きの取得も同じ fetch を通る)。
function failWith(message: string) {
  return failWithBody({ error: { code: "INTERNAL", message } });
}
function failWithBody(body: unknown) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(() =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }),
    ),
  );
}

const toastError = vi.mocked(toast.error);

beforeEach(() => {
  toastError.mockClear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("ツリーの操作の失敗をトーストで出す(M55-01)", () => {
  it("pruning(隠す)の失敗: 理由つきのトースト ・成功のトーストは出さない", async () => {
    failWith("boom-prune");
    renderTree();
    fireEvent.click(screen.getByRole("button", { name: "確定反撃のない技なので隠す" }));
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("隠せませんでした: boom-prune"),
    );
    expect(vi.mocked(toast.success)).not.toHaveBeenCalled();
    // 画面は押す前のまま(相手技の行は残る)。
    expect(screen.getByText("強P")).toBeTruthy();
  });

  it("採否の記録の失敗: 理由つきのトースト ・押下状態は変わらない", async () => {
    failWith("boom-verdict");
    renderTree();
    openAll();
    const rejectButtons = screen.getAllByRole("button", { name: "不採用として記録" });
    // 2 つ目の始動技(未検証)を不採用として記録する。
    fireEvent.click(rejectButtons[1]);
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("採否を記録できませんでした: boom-verdict"),
    );
    expect(rejectButtons[1].getAttribute("aria-pressed")).toBe("false");
  });

  it("採否の解除の失敗: 理由つきのトースト ・押下状態は変わらない", async () => {
    failWith("boom-clear");
    renderTree();
    openAll();
    const adoptVerdict = screen.getAllByRole("button", { name: "採用" })[0];
    expect(adoptVerdict.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(adoptVerdict); // 押下中の採否を再クリック＝解除
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "採否の記録を解除できませんでした: boom-clear",
      ),
    );
    expect(adoptVerdict.getAttribute("aria-pressed")).toBe("true");
  });

  it("採用の解除の失敗: 理由つきのトースト ・採用済みのまま", async () => {
    failWith("boom-unadopt");
    renderTree();
    openAll();
    const adopted = screen.getByRole("button", { name: "確定反撃に採用済み" });
    fireEvent.click(adopted);
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "確定反撃の採用を解除できませんでした: boom-unadopt",
      ),
    );
    expect(adopted.getAttribute("aria-pressed")).toBe("true");
  });

  it("理由の無い失敗(本文が解釈できるが理由が無い): 前置きだけのトースト", async () => {
    failWithBody({});
    renderTree();
    fireEvent.click(screen.getByRole("button", { name: "確定反撃のない技なので隠す" }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("隠せませんでした"));
  });
});
