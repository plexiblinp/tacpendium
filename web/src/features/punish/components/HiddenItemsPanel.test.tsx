import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// M51-02b: 部品が locale を引くようになったため、実物の i18n(ja)を読む。
import i18n from "@/lib/i18n";

import { HiddenItemsPanel } from "./HiddenItemsPanel";
import type { PunishList as PunishListData } from "../types";

const removePruning = vi.fn();
const removeCuration = vi.fn();

vi.mock("../api", () => ({
  useRemovePruning: () => ({ mutate: removePruning }),
  useRemoveCuration: () => ({ mutate: removeCuration }),
}));

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("sonner", () => ({
  toast: { success: (...a: unknown[]) => toastSuccess(...a), error: (...a: unknown[]) => toastError(...a) },
}));

// ★M51-02b: 相手キャラ名は画面の言語で出す(英語は nameEn)。キャラ一覧だけを差し替える。
vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacters: () => ({ data: [{ id: 2, code: "ken", nameJa: "ケン", nameEn: "Ken" }] }),
}));

function renderPanel(list: PunishListData) {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <HiddenItemsPanel list={list} selfCharacterId={1} />
    </QueryClientProvider>,
  );
}

function listWith(over: Partial<PunishListData> = {}): PunishListData {
  return {
    selfCharacterId: 1,
    guardType: "just_parry",
    hitType: "just_parry_punish_counter",
    nodes: [],
    unclassifiedNodes: [],
    hiddenPrunings: [],
    hiddenCurations: [],
    ...over,
  };
}

beforeEach(() => {
  removePruning.mockReset();
  removeCuration.mockReset();
});

describe("HiddenItemsPanel", () => {
  it("pruning と curation を別セクションで出す", () => {
    renderPanel(
      listWith({
        hiddenPrunings: [
          {
            opponentMoveId: 20,
            code: "fireball",
            nameJa: "波動拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            note: "届かない",
          },
        ],
        hiddenCurations: [
          {
            comboId: 77,
            opponentMoveId: 21,
            code: "shoryuken",
            nameJa: "昇龍拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            starterMoveCode: "standing_light_punch",
            starterMoveNameJa: "立ち弱P",
            note: "難しい",
          },
        ],
      }),
    );

    // 見出しが 2 系統に分かれている。
    expect(screen.getByText("確定反撃のない技")).toBeTruthy();
    expect(screen.getByText("使わない反撃")).toBeTruthy();
    // 括弧書きの粒度説明は 2026-07-26 開発者フィードバック 5 で削除した。
    expect(screen.queryByText(/コンボによらない/)).toBeNull();
    expect(screen.queryByText(/このコンボだけ/)).toBeNull();
    expect(
      screen.getByText("この相手技には確定反撃がないとして、探す画面から隠したものです。"),
    ).toBeTruthy();
    expect(
      screen.getByText("この反撃は使わないとして、マイリストから隠したものです。"),
    ).toBeTruthy();

    expect(screen.getByText("波動拳")).toBeTruthy();
    expect(screen.getByText("理由: 届かない")).toBeTruthy();
    expect(screen.getByText("昇龍拳")).toBeTruthy();
    expect(screen.getByText("コンボ #77")).toBeTruthy();
    // ★M24-07(SM-133): 帰属ラベルを足したため「始動」→「自分の始動技」。
    //   ★主張は変えていない —— 始動技が**行の属性として**出ていること(階層を切らない)。
    //   ★★M24-07 レビュー(中-6): 自分側もバッジへ揃えたため 2 要素に分かれた。
    expect(screen.getByText("自分の始動技")).toBeTruthy();
    expect(screen.getByText("立ち弱P")).toBeTruthy();
  });

  it("pruning の解除が自キャラ × 相手技のキーで呼ばれる(BE は既存 endpoint)", () => {
    renderPanel(
      listWith({
        hiddenPrunings: [
          {
            opponentMoveId: 20,
            code: "fireball",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
          },
        ],
      }),
    );
    fireEvent.click(screen.getByText("解除して再表示"));
    expect(removePruning).toHaveBeenCalledTimes(1);
    expect(removePruning.mock.calls[0][0]).toEqual({
      selfCharacterId: 1,
      opponentMoveId: 20,
    });
    expect(removeCuration).not.toHaveBeenCalled();
  });

  it("curation の解除がコンボ × 相手技のキーで呼ばれる", () => {
    renderPanel(
      listWith({
        hiddenCurations: [
          {
            comboId: 77,
            opponentMoveId: 21,
            code: "shoryuken",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
          },
        ],
      }),
    );
    fireEvent.click(screen.getByText("解除して再表示"));
    expect(removeCuration).toHaveBeenCalledTimes(1);
    expect(removeCuration.mock.calls[0][0]).toEqual({
      comboId: 77,
      opponentMoveId: 21,
    });
    expect(removePruning).not.toHaveBeenCalled();
  });

  it("どちらも 0 件のとき空メッセージを出す(片道操作の説明が消えない)", () => {
    renderPanel(listWith());
    expect(screen.getByText("隠している相手技はありません。")).toBeTruthy();
    expect(screen.getByText("隠している反撃はありません。")).toBeTruthy();
  });
});

// ★M51-02b: 画面の文言は locale から引く。英語を選ぶと日本語が残らない(技名 ・理由のメモ＝データは除く)。
describe("HiddenItemsPanel の英語表示(M51-02b)", () => {
  const JA_CHARS = /[\u3040-\u30ff\u3400-\u9fff]/;
  const DATA = ["波動拳", "昇龍拳", "立ち弱P", "届かない", "難しい"];
  const full = () =>
    listWith({
      hiddenPrunings: [
        {
          opponentMoveId: 20,
          code: "fireball",
          nameJa: "波動拳",
          opponentCharacterId: 2,
          opponentCharacterNameJa: "ケン",
          note: "届かない",
        },
      ],
      hiddenCurations: [
        {
          comboId: 77,
          opponentMoveId: 21,
          code: "shoryuken",
          nameJa: "昇龍拳",
          opponentCharacterId: 2,
          opponentCharacterNameJa: "ケン",
          starterMoveCode: "standing_light_punch",
          starterMoveNameJa: "立ち弱P",
          note: "難しい",
        },
      ],
    });

  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja: 失敗のトーストは「解除に失敗しました: 」＋サーバの文面(生の JSON を出さない)", () => {
    renderPanel(full());
    fireEvent.click(screen.getAllByText("解除して再表示")[0]);
    const [, options] = removePruning.mock.calls[0];
    options.onError(new Error('HTTP 404: {"error":{"code":"not_found","message":"見つかりません"}}'));
    expect(toastError).toHaveBeenCalledWith("解除に失敗しました: 見つかりません");
    options.onSuccess();
    expect(toastSuccess).toHaveBeenCalledWith("再表示しました");
  });

  it("en: 英語で出て、データのほかに日本語が残らない ・キャラ名は nameEn", async () => {
    await i18n.changeLanguage("en");
    const { container } = renderPanel(full());
    let rest = container.textContent ?? "";
    for (const d of DATA) rest = rest.split(d).join("");
    expect(rest).not.toMatch(JA_CHARS);
    expect(screen.getByText("Moves with no punish")).toBeTruthy();
    expect(screen.getByText("Reason: 届かない")).toBeTruthy();
    expect(screen.getByText("Combo #77")).toBeTruthy();
    expect(screen.getAllByText("Ken").length).toBe(2);
    fireEvent.click(screen.getAllByText("Unhide")[1]);
    const [, options] = removeCuration.mock.calls[0];
    // ★実際の fetch の失敗は TypeError で、apiErrorReason が「届かない」の訳文にする(M59-02 追補 A・レビュー 低-2)。
    options.onError(new TypeError("Failed to fetch"));
    expect(toastError).toHaveBeenCalledWith(
      "Failed to remove: Cannot connect to the server. The app may have stopped.",
    );
  });

  it("en: 空のときの文も英語", async () => {
    await i18n.changeLanguage("en");
    const { container } = renderPanel(listWith());
    expect(container.textContent).not.toMatch(JA_CHARS);
    expect(screen.getByText("No opponent moves are hidden.")).toBeTruthy();
  });
});
