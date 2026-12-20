import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NO_SPINNER } from "@/features/combo/numericInput";

import { SetplaySuggestionSection } from "./SetplaySuggestionSection";
import { TRUNCATED_REASON_SEARCH_LIMIT, type SetplaySuggestionsResponse } from "../types";

const mockUseSuggestions = vi.fn();
const mockCancel = vi.fn();
vi.mock("../hooks/useSetplaySuggestions", () => ({
  useSetplaySuggestions: (...args: unknown[]) => mockUseSuggestions(...args),
  cancelSetplaySuggestions: (...args: unknown[]) => mockCancel(...args),
}));

vi.mock("@/features/moves/api", () => ({
  useMovesByCharacter: () => ({
    data: [
      { id: 10, code: "standing_light_kick", category: "normal", nameJa: "立ち弱K" },
      // M54-02: 重ねたときの有利の材料(on_block −2 ・on_hit +1)。
      { id: 11, code: "collarbone_breaker", category: "unique", nameJa: "鎖骨割り", onBlock: -2, onHit: 1 },
      // M47-04: 安全飛びの採用で使う(前ジャンプ・ジャンプ攻撃・候補に入らない必殺技)。
      { id: 12, code: "jump_forward", category: "system", isAerial: false, nameJa: "前ジャンプ" },
      { id: 13, code: "jumping_heavy_kick", category: "normal", isAerial: true, nameJa: "J強K" },
      { id: 14, code: "hadoken", category: "special", isAerial: false, nameJa: "波動拳" },
    ],
  }),
}));

// M47-04: 安全飛びの値は characters.custom_states から読む。キャラ 7 は値あり、キャラ 8 は値なし。
vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacters: () => ({
    data: [
      {
        id: 7,
        gameId: 1,
        code: "ryu",
        nameJa: "リュウ",
        nameEn: "Ryu",
        customStates: JSON.stringify({ states: [], safe_jump: { true: 43, f5: 42, f6: 41 } }),
      },
      { id: 8, gameId: 1, code: "ken", nameJa: "ケン", nameEn: "Ken" },
      // M54-01: 一部の種類だけ値があるキャラ(真だけ)。
      {
        id: 9,
        gameId: 1,
        code: "luke",
        nameJa: "ルーク",
        nameEn: "Luke",
        customStates: JSON.stringify({ states: [], safe_jump: { true: 44 } }),
      },
    ],
  }),
}));

// M54-02: 技名は既定のプリセットの表記で解決する。既定は公式名(表記なし＝null)。
let mockAlias: ((moveId: number) => string | undefined) | null = null;
vi.mock("@/features/combo/hooks/useMoveAliasLookup", () => ({
  useMoveAliasLookup: () => mockAlias,
}));

const mockCreate = vi.fn();
vi.mock("@/features/setup/api/setupApi", () => ({
  setupApi: { create: (...a: unknown[]) => mockCreate(...a) },
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      if (opts && key === "setplay.hitOnActive") return `hit ${opts.n}`;
      if (opts && key === "setplay.gapBeforeWakeup") return `gap ${opts.g}`;
      if (opts && key === "setplay.adoptNameFormat") return `${opts.move} ${opts.n}`;
      if (opts && key === "setplay.countLabel") return `count ${opts.shown}/${opts.total}`;
      if (opts && key === "setplay.remainAfterFiller") return `remain ${opts.remain}`;
      if (opts && key === "setplay.safeJumpRowLabel") return `sj ${opts.kind} ${opts.remain}`;
      if (opts && key === "setplay.safeJumpButton") return `${opts.kind} +${opts.value}`;
      if (opts && key === "setplay.safeJumpSelectedValue") return `sjv ${opts.kind} ${opts.value}`;
      if (opts && key === "setplay.adoptNameFillerFormat") return `${opts.move} rem${opts.remain}`;
      if (opts && key === "setplay.adoptNameSafeJumpFormat") return `${opts.kind} ${opts.move}`;
      if (opts && key === "setplay.meatyAdvantage") return `G ${opts.block} / H ${opts.hit}`;
      if (opts && key === "setplay.meatyAdvantageBlock") return `G ${opts.block}`;
      if (opts && key === "setplay.meatyAdvantageHit") return `H ${opts.hit}`;
      return key;
    },
  }),
}));

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: qc }, children);
}

const oneItem: SetplaySuggestionsResponse = {
  items: [
    {
      steps: [
        { moveId: 10, code: "standing_light_kick", role: "filler", counted: true },
        { moveId: 11, code: "collarbone_breaker", role: "target", counted: true },
      ],
      s: 38,
      n: 4,
      landing: 41,
      targetActive: 4,
      alreadyAdopted: false,
      mode: "meaty",
      g: 0,
      remain: 0,
    },
  ],
  truncated: false,
  totalFound: 1,
};

// applied に渡された最後の値を取り出す(hook 第2引数)。
function lastApplied(): Record<string, unknown> | null {
  const calls = mockUseSuggestions.mock.calls;
  return (calls[calls.length - 1]?.[1] as Record<string, unknown>) ?? null;
}

function generate() {
  fireEvent.click(screen.getByTestId("setplay-generate"));
}

// M54-01: 安全飛びのモードを選び、種類を選んで「提案を出す」を押す(開発者の決定＝指示書 §9.4-2 (b))。
function runSafeJump(kind: "f5" | "f6" | "true") {
  fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
  fireEvent.click(screen.getByTestId(`setplay-safe-jump-${kind}`));
  generate();
}

afterEach(() => vi.clearAllMocks());

describe("SetplaySuggestionSection", () => {
  it("KA null のとき提案リストを出さず理由を表示する", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={null} />,
      { wrapper: wrapper() },
    );
    expect(screen.getByTestId("setplay-no-knockdown")).toBeTruthy();
    expect(screen.queryByTestId("setplay-generate")).toBeNull();
  });

  it("提案を出す前は notSearched・行なし、押すと行が出る(#1)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    expect(screen.getByText("setplay.notSearched")).toBeTruthy();
    expect(screen.queryByTestId("setplay-row")).toBeNull();
    generate();
    expect(screen.getByTestId("setplay-row")).toBeTruthy();
    expect(screen.getByText("hit 4")).toBeTruthy();
    expect(screen.getByText("立ち弱K > 鎖骨割り")).toBeTruthy();
  });

  it("発生(S)は表示しない(#5)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    // S(38)や「発生」表記が出ないこと。
    expect(screen.queryByText(/発生/)).toBeNull();
    expect(screen.queryByText(/\b38\b/)).toBeNull();
  });

  it("種別チェックの既定は normal/unique/special_projectile、生成時に applied へ反映(#2)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    expect((screen.getByTestId("setplay-type-normal") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByTestId("setplay-type-unique") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByTestId("setplay-type-special_projectile") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByTestId("setplay-type-special") as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId("setplay-type-throw") as HTMLInputElement).checked).toBe(false);
    // throw を追加して生成 → applied.targetTypes に throw が入る。
    fireEvent.click(screen.getByTestId("setplay-type-throw"));
    generate();
    expect(lastApplied()?.targetTypes).toContain("throw");
  });

  it("ラッシュ版種別が選択肢にあり既定 OFF・生成で applied へ反映(#1)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    expect((screen.getByTestId("setplay-type-normal_rush") as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId("setplay-type-unique_rush") as HTMLInputElement).checked).toBe(false);
    fireEvent.click(screen.getByTestId("setplay-type-normal_rush"));
    generate();
    expect(lastApplied()?.targetTypes).toContain("normal_rush");
  });

  it("必殺技(ラッシュ)の種別が選択肢にあり既定 OFF・選ぶと applied へ反映(M54-04)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    const box = screen.getByTestId("setplay-type-special_rush") as HTMLInputElement;
    expect(box.checked).toBe(false);
    expect(box.closest("label")?.textContent).toContain("setplay.targetType.special_rush");
    generate();
    expect(lastApplied()?.targetTypes).not.toContain("special_rush");
    fireEvent.click(box);
    generate();
    expect(lastApplied()?.targetTypes).toContain("special_rush");
  });

  it("N_min とソートが生成時に applied へ反映", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.change(screen.getByLabelText("setplay.nMinLabel"), { target: { value: "3" } });
    fireEvent.click(screen.getByText("setplay.sortByTarget"));
    generate();
    expect(lastApplied()?.nMin).toBe(3);
    expect(lastApplied()?.sort).toBe("target");
  });

  it("ダメージ0トグルが applied.includeZeroDamage へ反映(#3)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-include-zero-damage"));
    generate();
    expect(lastApplied()?.includeZeroDamage).toBe(true);
  });

  // M54-02: 「特定の技から探す」＋「選択技をクリア」は「選び方」の切り替えへ置き換えた(SP の形)。
  it("M54-02: 選び方は既定で「種類で選ぶ」。切り替えると選んだ側の欄だけを出す", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    expect(screen.getByTestId("setplay-target-mode-types").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("setplay-type-fieldset")).toBeTruthy();
    expect(screen.queryByTestId("setplay-picker-move")).toBeNull();
    fireEvent.click(screen.getByTestId("setplay-target-mode-move"));
    expect(screen.getByTestId("setplay-target-mode-move").getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByTestId("setplay-type-fieldset")).toBeNull();
    expect(screen.queryByTestId("setplay-include-zero-damage")).toBeNull();
    expect(screen.getByTestId("setplay-picker-move")).toBeTruthy();
    // 撤去したもの(開閉のボタン ・選択技をクリア)は出ない。
    expect(screen.queryByText("setplay.pickTargetToggle")).toBeNull();
    expect(screen.queryByTestId("setplay-clear-move")).toBeNull();
  });

  it("M54-02: 技を選んで提案を出すと targetMoveId が載り、「種類で選ぶ」へ戻すと技は外れ、種類のチェックは保つ", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-type-throw"));
    fireEvent.click(screen.getByTestId("setplay-target-mode-move"));
    fireEvent.change(screen.getByTestId("setplay-picker-move"), { target: { value: "10" } });
    generate();
    expect(lastApplied()?.targetMoveId).toBe(10);
    fireEvent.click(screen.getByTestId("setplay-target-mode-types"));
    expect((screen.getByTestId("setplay-type-throw") as HTMLInputElement).checked).toBe(true);
    generate();
    expect(lastApplied()?.targetMoveId).toBeNull();
    // もう一度「1 つの技を指定」へ移っても、前の技は残らない(未選択)。
    fireEvent.click(screen.getByTestId("setplay-target-mode-move"));
    expect((screen.getByTestId("setplay-picker-move") as HTMLSelectElement).value).toBe("");
  });

  it("alreadyAdopted 行は採択済み表示で採択ボタンを出さない", () => {
    const adopted: SetplaySuggestionsResponse = {
      items: [{ ...oneItem.items[0], alreadyAdopted: true }],
      truncated: false,
      totalFound: 1,
    };
    mockUseSuggestions.mockReturnValue({ data: adopted, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    expect(screen.getByTestId("setplay-adopted")).toBeTruthy();
    expect(screen.queryByTestId("setplay-adopt")).toBeNull();
  });

  it("不採用ボタンで行が結果から消える", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    expect(screen.getByTestId("setplay-row")).toBeTruthy();
    fireEvent.click(screen.getByTestId("setplay-reject"));
    expect(screen.queryByTestId("setplay-row")).toBeNull();
    // 空表示になる。
    expect(screen.getByText("setplay.empty")).toBeTruthy();
  });

  it("採用で create が steps 付きで呼ばれる", async () => {
    mockCreate.mockResolvedValue({ id: 99 });
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={5} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    const nameInput = screen.getByLabelText("setplay.adoptNameLabel") as HTMLInputElement;
    expect(nameInput.value).toBe("鎖骨割り 4");
    fireEvent.click(screen.getByTestId("setplay-adopt-save"));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    const [comboId, input] = mockCreate.mock.calls[0];
    expect(comboId).toBe(5);
    expect(input.steps).toEqual([{ moveId: 10 }, { moveId: 11 }]);
    expect(input.characterId).toBe(7);
  });

  // ★★M24-05(SM-088) / レビュー 中-4: 自動生成が利用者の入力を上書きしないこと。
  //   チェックリスト §8 が最大の危険 2 件のうち 1 件として挙げた性質であり、
  //   指示書 v1.1.0 が破壊確認 5 を落とした結果、どの層にも観測が無くなっていた。
  //   ★実装上の根拠は「setName を呼ぶのは startAdopt の 1 か所だけ」であり、
  //     以後は利用者の onChange しか値を変えない。
  it("★入力済みのセットプレイ名を自動生成で上書きしない(SM-088)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={5} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    const nameInput = screen.getByLabelText("setplay.adoptNameLabel") as HTMLInputElement;
    // 自動で入っている(空欄を埋める形)。
    expect(nameInput.value).toBe("鎖骨割り 4");

    // 利用者が書き換える。
    fireEvent.change(nameInput, { target: { value: "自分で付けた名前" } });
    expect(nameInput.value).toBe("自分で付けた名前");

    // ★再描画が走っても書き戻されない(条件を変えて再生成しても同じ)。
    generate();
    expect(
      (screen.getByLabelText("setplay.adoptNameLabel") as HTMLInputElement).value,
    ).toBe("自分で付けた名前");
  });

  // --- M19-02(§5.4) ---

  it("負 KA は専用文言を表示し、KA NULL の文言とは区別する(§4.2)", () => {
    const negRes: SetplaySuggestionsResponse = {
      items: [],
      truncated: false,
      totalFound: 0,
      reason: "knockdown_advantage_negative",
    };
    mockUseSuggestions.mockReturnValue({ data: negRes, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={-5} />,
      { wrapper: wrapper() },
    );
    generate();
    expect(screen.getByTestId("setplay-negative-knockdown")).toBeTruthy();
    // KA NULL 用の noKnockdown 文言・汎用 empty 文言は出さない。
    expect(screen.queryByTestId("setplay-no-knockdown")).toBeNull();
    expect(screen.queryByText("setplay.empty")).toBeNull();
  });

  it("件数表示が出て、全件表示済みなら「さらに表示」が出ない(§4.3.4)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    expect(screen.getByText("count 1/1")).toBeTruthy();
    expect(screen.queryByTestId("setplay-show-more")).toBeNull();
  });

  it("totalFound>返却数なら「さらに表示」が出て、押すと limit が増える(§4.3.4)", () => {
    const partial: SetplaySuggestionsResponse = { ...oneItem, totalFound: 50 };
    mockUseSuggestions.mockReturnValue({ data: partial, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    const initialLimit = lastApplied()?.limit as number;
    expect(initialLimit).toBe(200);
    const more = screen.getByTestId("setplay-show-more");
    fireEvent.click(more);
    expect((lastApplied()?.limit as number)).toBe(initialLimit + 200);
  });

  it("安全上限到達(truncated)のときだけ「条件を絞ってください」が出る(§4.3.4)", () => {
    // limit で切っただけ(truncated=false・totalFound>返却)では truncated 文言は出ない。
    const cutOnly: SetplaySuggestionsResponse = { ...oneItem, totalFound: 50, truncated: false };
    mockUseSuggestions.mockReturnValue({ data: cutOnly, isLoading: false, isError: false });
    const { unmount } = render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    expect(screen.queryByTestId("setplay-truncated")).toBeNull();
    unmount();
    // 安全上限到達(truncated=true)では出る。
    const capped: SetplaySuggestionsResponse = { ...oneItem, truncated: true };
    mockUseSuggestions.mockReturnValue({ data: capped, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    expect(screen.getByTestId("setplay-truncated")).toBeTruthy();
  });

  it("探索の節の数の上限(truncatedReason=search_limit)のときだけ、その理由の文言を出す(M54-03)", () => {
    // 理由なしの打ち切り(他の上限)は既存の文言のまま。
    const capped: SetplaySuggestionsResponse = { ...oneItem, truncated: true };
    mockUseSuggestions.mockReturnValue({ data: capped, isLoading: false, isError: false });
    const { unmount } = render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    expect(screen.getByTestId("setplay-truncated").textContent).toBe("setplay.truncated");
    unmount();
    // 節の数の上限に当たったときは理由の文言。
    const searchLimit: SetplaySuggestionsResponse = {
      ...oneItem,
      truncated: true,
      truncatedReason: TRUNCATED_REASON_SEARCH_LIMIT,
    };
    mockUseSuggestions.mockReturnValue({ data: searchLimit, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    expect(screen.getByTestId("setplay-truncated").textContent).toBe("setplay.truncatedSearchLimit");
  });

  it("モード切替で applied.mode=gap になり、gap では G 表示・N 非表示、n_min が消え G 範囲が出る(§4.4)", () => {
    const gapRes: SetplaySuggestionsResponse = {
      items: [
        {
          steps: [
            { moveId: 10, code: "standing_light_kick", role: "filler", counted: true },
            { moveId: 11, code: "collarbone_breaker", role: "target", counted: true },
          ],
          s: 34,
          n: 7,
          landing: 41,
          targetActive: 4,
          alreadyAdopted: false,
          mode: "gap",
          g: 3, // = n − active（7−4。最終 active が起き上がりの 3F 前＝完全空振り）
          remain: 0,
        },
      ],
      truncated: false,
      totalFound: 1,
    };
    mockUseSuggestions.mockReturnValue({ data: gapRes, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    // 既定は meaty: n_min 表示・G 範囲なし。
    expect(screen.getByLabelText("setplay.nMinLabel")).toBeTruthy();
    expect(screen.queryByTestId("setplay-gap-range")).toBeNull();
    // gap へ切替。
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    expect(screen.getByTestId("setplay-gap-range")).toBeTruthy();
    expect(screen.queryByLabelText("setplay.nMinLabel")).toBeNull();
    generate();
    expect(lastApplied()?.mode).toBe("gap");
    // gap 行は G(=起き上がりのGF前に空振り)を表示し N は表示しない。
    expect(screen.getByText("gap 3")).toBeTruthy();
    expect(screen.queryByText("hit 7")).toBeNull();
  });

  it("meaty は最大(n_max)入力があり applied.nMax に反映、gap では出ない", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    // meaty(既定): n_max 入力が出る。
    fireEvent.change(screen.getByTestId("setplay-n-max"), { target: { value: "3" } });
    generate();
    expect(lastApplied()?.nMax).toBe(3);
    // gap へ切替 → n_max 入力は消える(n_min もろとも隠れ、G 範囲に置き換わる)。
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    expect(screen.queryByTestId("setplay-n-max")).toBeNull();
  });

  it("n_max<n_min のとき注記が出る(押す前に 0 件になる理由を明示)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    // 既定 (n_min=1, n_max=0) では注記なし。
    expect(screen.queryByTestId("setplay-n-max-hint")).toBeNull();
    // n_min=5, n_max=2 → 注記が出る。
    fireEvent.change(screen.getByLabelText("setplay.nMinLabel"), { target: { value: "5" } });
    fireEvent.change(screen.getByTestId("setplay-n-max"), { target: { value: "2" } });
    expect(screen.getByTestId("setplay-n-max-hint")).toBeTruthy();
    // n_max=6 (>=n_min) に直すと消える。
    fireEvent.change(screen.getByTestId("setplay-n-max"), { target: { value: "6" } });
    expect(screen.queryByTestId("setplay-n-max-hint")).toBeNull();
  });

  // ===== M47-02: 条件パネルの分かりやすさ(案 A の範囲表記・P3・上下ボタン) =====
  function renderPanel() {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
  }

  it("M47-02: 重ねるモードは項目名・範囲表記・説明の 1 行を出し、最大は既定で空欄(上限なし)", () => {
    renderPanel();
    const range = screen.getByTestId("setplay-n-range");
    expect(range.textContent).toContain("setplay.nRangeLabel");
    expect(range.textContent).toContain("setplay.rangeSeparator");
    expect(range.textContent).toContain("setplay.nRangeUnit");
    // M54-02: 欄の説明(nRangeHelp)は撤去した(SP の S6 と同じ。開発者が §3.3-2 で選んだ)。
    expect(screen.queryByTestId("setplay-n-range-help")).toBeNull();
    const nMax = screen.getByTestId("setplay-n-max") as HTMLInputElement;
    expect(nMax.value).toBe("");
    expect(nMax.placeholder).toBe("setplay.nMaxPlaceholder");
    expect((screen.getByLabelText("setplay.nMinLabel") as HTMLInputElement).value).toBe("1");
  });

  it("M47-02: 最大が空欄のとき applied.nMax は 0(API へ n_max を送らない値)、数を消すと 0 に戻る", () => {
    renderPanel();
    generate();
    expect(lastApplied()?.nMax).toBe(0);
    const nMax = screen.getByTestId("setplay-n-max") as HTMLInputElement;
    fireEvent.change(nMax, { target: { value: "5" } });
    expect(nMax.value).toBe("5");
    fireEvent.change(nMax, { target: { value: "" } });
    expect(nMax.value).toBe("");
    generate();
    expect(lastApplied()?.nMax).toBe(0);
  });

  it("M47-02: 汚連携モードは範囲表記(起き上がりの [1] 〜 [13] フレーム前)と説明を出し、範囲と既定値は今のまま", () => {
    renderPanel();
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    const range = screen.getByTestId("setplay-gap-range");
    expect(range.textContent).toContain("setplay.gapRangeLabel");
    expect(range.textContent).toContain("setplay.gapRangePrefix");
    expect(range.textContent).toContain("setplay.gapRangeUnit");
    expect(screen.getByTestId("setplay-gap-range-help").textContent).toBe("setplay.gapRangeHelp");
    const gMin = screen.getByLabelText("setplay.gapMinLabel") as HTMLInputElement;
    const gMax = screen.getByLabelText("setplay.gapMaxLabel") as HTMLInputElement;
    expect([gMin.value, gMin.min, gMin.max]).toEqual(["1", "1", "13"]);
    expect([gMax.value, gMax.min, gMax.max]).toEqual(["13", "1", "13"]);
    generate();
    expect([lastApplied()?.gMin, lastApplied()?.gMax]).toEqual([1, 13]);
  });

  // M54-02: 弾の注記(projectileNote)は撤去した(SP の S6 と同じ。開発者が §3.3-2 で選んだ)。
  it("M54-02: 弾の注記は「必殺技(弾)」が ON でも出ない", () => {
    renderPanel();
    expect((screen.getByTestId("setplay-type-special_projectile") as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByTestId("setplay-projectile-note")).toBeNull();
  });

  it("M47-02: 並び順の名前は両モードで同じ(setplay.sortByN)", () => {
    renderPanel();
    expect(screen.getByText("setplay.sortByN")).toBeTruthy();
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    expect(screen.getByText("setplay.sortByN")).toBeTruthy();
  });

  it("M47-02: 数値の 4 欄に上下ボタンを消すクラス(NO_SPINNER)が付く", () => {
    renderPanel();
    const hasNoSpinner = (el: HTMLElement) =>
      NO_SPINNER.split(" ").every((c) => el.classList.contains(c));
    expect(hasNoSpinner(screen.getByLabelText("setplay.nMinLabel"))).toBe(true);
    expect(hasNoSpinner(screen.getByTestId("setplay-n-max"))).toBe(true);
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    expect(hasNoSpinner(screen.getByLabelText("setplay.gapMinLabel"))).toBe(true);
    expect(hasNoSpinner(screen.getByLabelText("setplay.gapMaxLabel"))).toBe(true);
  });

  it("applied は mode/limit を含み条件変更で異なる(queryKey に条件が入る)(§4.3.4)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    const applied = lastApplied();
    expect(applied?.mode).toBe("meaty");
    expect(applied?.limit).toBe(200);
  });
});

// ===========================================================================
// M19-03 §5.3: 採用ダイアログの「確認できた条件」2×2 チェック(項目12)
// ===========================================================================

describe("採用時の「確認できた条件」(M19-03)", () => {
  function openAdopt() {
    mockCreate.mockResolvedValue({ id: 99 });
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={5} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    generate();
    fireEvent.click(screen.getByTestId("setplay-adopt"));
  }

  it("2×2(受け身 2 × 端 2 = 4)のチェックが出る", () => {
    openAdopt();
    expect(screen.getByTestId("setplay-confirmed-conditions")).toBeTruthy();
    for (const key of [
      "neutral_tech:false",
      "neutral_tech:true",
      "back_tech:false",
      "back_tech:true",
    ]) {
      expect(screen.getByTestId(`setplay-confirmed-${key}`)).toBeTruthy();
    }
  });

  it("既定は全て未チェック", () => {
    openAdopt();
    for (const key of [
      "neutral_tech:false",
      "neutral_tech:true",
      "back_tech:false",
      "back_tech:true",
    ]) {
      const box = screen.getByTestId(`setplay-confirmed-${key}`) as HTMLInputElement;
      expect(box.checked).toBe(false);
    }
  });

  it("★チェックせずに採用できる(verifiedConditions は空配列)", async () => {
    openAdopt();
    fireEvent.click(screen.getByTestId("setplay-adopt-save"));

    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    const [, input] = mockCreate.mock.calls[0];
    expect(input.verifiedConditions).toEqual([]);
    // 名前の自動生成・steps など M19-02 の契約は不変。
    expect(input.steps).toEqual([{ moveId: 10 }, { moveId: 11 }]);
  });

  it("チェックしたセルだけが verifiedConditions に載る", async () => {
    openAdopt();
    fireEvent.click(screen.getByTestId("setplay-confirmed-neutral_tech:false"));
    fireEvent.click(screen.getByTestId("setplay-confirmed-back_tech:true"));
    fireEvent.click(screen.getByTestId("setplay-adopt-save"));

    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    const [, input] = mockCreate.mock.calls[0];
    expect(input.verifiedConditions).toEqual([
      { techType: "neutral_tech", inCorner: false },
      { techType: "back_tech", inCorner: true },
    ]);
  });

  it("チェックを外すと verifiedConditions から消える", async () => {
    openAdopt();
    const box = screen.getByTestId("setplay-confirmed-neutral_tech:true");
    fireEvent.click(box);
    fireEvent.click(box);
    fireEvent.click(screen.getByTestId("setplay-adopt-save"));

    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(mockCreate.mock.calls[0][1].verifiedConditions).toEqual([]);
  });

  it("★不成立は選べない(成立のみを記録する)", () => {
    openAdopt();
    // チェックは「確認できた=成立」の 1 軸のみで、ng を選ぶ UI も note 入力も無い。
    const fieldset = screen.getByTestId("setplay-confirmed-conditions");
    expect(fieldset.querySelectorAll("input[type=checkbox]").length).toBe(4);
    expect(fieldset.querySelectorAll("input[type=text]").length).toBe(0);
    expect(fieldset.querySelectorAll("select").length).toBe(0);
    expect(fieldset.textContent).not.toContain("setupResult.state.ng");
    expect(screen.queryByTestId("setup-result-note-input")).toBeNull();
  });

  it("採用をやり直すとチェックは初期化される", async () => {
    openAdopt();
    fireEvent.click(screen.getByTestId("setplay-confirmed-neutral_tech:false"));
    fireEvent.click(screen.getByText("setplay.adoptCancel"));

    fireEvent.click(screen.getByTestId("setplay-adopt"));
    const box = screen.getByTestId("setplay-confirmed-neutral_tech:false") as HTMLInputElement;
    expect(box.checked).toBe(false);
  });

  // ─── M47-04: 繋ぎだけ(A4)と安全飛び(A5) ───────────────────────────────

  const fillerRes: SetplaySuggestionsResponse = {
    items: [
      {
        steps: [
          { moveId: 10, code: "standing_light_kick", role: "filler", counted: true },
          { moveId: 11, code: "collarbone_breaker", role: "filler", counted: true },
        ],
        s: 0,
        n: 0,
        landing: 61,
        targetActive: 0,
        alreadyAdopted: false,
        mode: "filler",
        g: 0,
        remain: 42,
      },
    ],
    truncated: false,
    totalFound: 1,
  };

  it("繋ぎだけ: 当てる技の条件を隠し、残す有利を applied.remain へ送る。行は残り F を出す", () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    expect(screen.queryByTestId("setplay-type-fieldset")).toBeNull();
    expect(screen.queryByTestId("setplay-n-range")).toBeNull();
    expect(screen.queryByText("setplay.sortByN")).toBeNull();
    const input = screen.getByTestId("setplay-filler-remain") as HTMLInputElement;
    expect(input.value).toBe("4"); // 既定 4(推測)
    fireEvent.change(input, { target: { value: "10" } });
    generate();
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 10 });
    expect(screen.getByText("remain 42")).toBeTruthy();
    expect(screen.getByText("立ち弱K > 鎖骨割り")).toBeTruthy();
  });

  it("繋ぎだけ: 残す有利が KA 以上なら押す前に理由を出す", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    expect(screen.queryByTestId("setplay-filler-remain-hint")).toBeNull();
    fireEvent.change(screen.getByTestId("setplay-filler-remain"), { target: { value: "40" } });
    expect(screen.getByTestId("setplay-filler-remain-hint")).toBeTruthy();
  });

  it("繋ぎだけ: サーバの理由 remain_not_below_knockdown は専用の文言で出す", () => {
    mockUseSuggestions.mockReturnValue({
      data: { items: [], truncated: false, totalFound: 0, reason: "remain_not_below_knockdown" },
      isLoading: false,
      isError: false,
    });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    generate();
    expect(screen.getByTestId("setplay-empty").textContent).toBe("setplay.fillerRemainNotBelowKnockdown");
  });

  it("繋ぎだけの採用: 繋ぎだけを保存し、既定名は「最後の繋ぎ 残り F」", async () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    mockCreate.mockResolvedValue({});
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    generate();
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    expect((screen.getByLabelText("setplay.adoptNameLabel") as HTMLInputElement).value).toBe("鎖骨割り rem42");
    expect(screen.queryByTestId("setplay-safe-jump-attack")).toBeNull();
    fireEvent.click(screen.getByTestId("setplay-adopt-save"));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect((mockCreate.mock.calls[0][1] as { steps: unknown }).steps).toEqual([{ moveId: 10 }, { moveId: 11 }]);
  });

  // ─── M54-01: 安全飛びを 4 つ目のモードにした ─────────────

  it("M54-01: モードは 4 つで、並びは 重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び(§9.4-1 (a))", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    const buttons = Array.from(screen.getByTestId("setplay-mode").querySelectorAll("button"));
    expect(buttons.map((b) => b.getAttribute("data-testid"))).toEqual([
      "setplay-mode-meaty",
      "setplay-mode-gap",
      "setplay-mode-filler",
      "setplay-mode-safe-jump",
    ]);
    expect(buttons.map((b) => b.textContent)).toEqual([
      "setplay.modeMeaty",
      "setplay.modeGap",
      "setplay.modeFiller",
      "setplay.modeSafeJump",
    ]);
    fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
    expect(screen.getByTestId("setplay-mode-safe-jump").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("setplay-mode-filler").getAttribute("aria-pressed")).toBe("false");
  });

  it("M54-01: 有利調整の欄には安全飛びのボタンが無い(調整後の有利の欄だけ)", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    expect(screen.getByTestId("setplay-filler-remain")).toBeTruthy();
    expect(screen.queryByTestId("setplay-safe-jump")).toBeNull();
    for (const kind of ["f5", "f6", "true"]) {
      expect(screen.queryByTestId(`setplay-safe-jump-${kind}`)).toBeNull();
    }
  });

  it("M54-01: 安全飛びのモードは当てる技の条件 ・並び順 ・調整後の有利の欄を出さない", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
    expect(screen.queryByTestId("setplay-type-fieldset")).toBeNull();
    expect(screen.queryByTestId("setplay-target-fieldset")).toBeNull();
    expect(screen.queryByTestId("setplay-n-range")).toBeNull();
    expect(screen.queryByText("setplay.sortByN")).toBeNull();
    expect(screen.queryByTestId("setplay-filler-remain")).toBeNull();
    expect(screen.getByTestId("setplay-safe-jump-help").textContent).toBe("setplay.safeJumpHelp");
  });

  it("安全飛び: 3 つの種類が値つきで出て、選んで「提案を出す」を押すとその値で繋ぎだけを計算する", () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
    expect(screen.getByTestId("setplay-safe-jump-f5").textContent).toBe("setplay.safeJumpKind.f5 +42");
    expect(screen.getByTestId("setplay-safe-jump-f6").textContent).toBe("setplay.safeJumpKind.f6 +41");
    expect(screen.getByTestId("setplay-safe-jump-true").textContent).toBe("setplay.safeJumpKind.true +43");
    // 既定は値のある最初の種類(5F)が選ばれている(推測)。押すまでは計算しない(§9.4-2 (b))。
    expect(screen.getByTestId("setplay-safe-jump-f5").getAttribute("aria-pressed")).toBe("true");
    expect(lastApplied()).toBeNull();
    generate();
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 42 });
    expect(screen.getByText("sj setplay.safeJumpKind.f5 42")).toBeTruthy();
    // 種類を選んだだけでは計算しない。「提案を出す」で出す。
    fireEvent.click(screen.getByTestId("setplay-safe-jump-true"));
    expect(screen.getByTestId("setplay-safe-jump-true").getAttribute("aria-pressed")).toBe("true");
    expect(lastApplied()).toMatchObject({ remain: 42 });
    generate();
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 43 });
    fireEvent.click(screen.getByTestId("setplay-safe-jump-f6"));
    generate();
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 41 });
  });

  it("M54-01: 安全飛びのモードでは選んだ種類の値を出す", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
    // 既定は 5F(+42)。真を選ぶと +43 になる(レビュー L-1: 値そのものを確かめる)。
    expect(screen.getByTestId("setplay-safe-jump-value").textContent).toBe("sjv setplay.safeJumpKind.f5 42");
    fireEvent.click(screen.getByTestId("setplay-safe-jump-true"));
    expect(screen.getByTestId("setplay-safe-jump-value").textContent).toBe("sjv setplay.safeJumpKind.true 43");
    // 値の入力欄は出さない(値はキャラで決まる)。
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });

  it("M54-01: 有利調整で安全飛びと同じ値(42)を入れても、行に安全飛びの印は付かない", () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.change(screen.getByTestId("setplay-filler-remain"), { target: { value: "42" } });
    generate();
    // 要求は安全飛び(5F)と同じ形だが、行の印は「残り F」のまま。
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 42 });
    expect(screen.getByText("remain 42")).toBeTruthy();
    expect(screen.queryByText("sj setplay.safeJumpKind.f5 42")).toBeNull();
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    expect(screen.queryByTestId("setplay-safe-jump-attack")).toBeNull();
  });

  it("M54-01: 安全飛びのモードへ移っても、出ている有利調整の結果に安全飛びの印は付かない(押すまで)", () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.change(screen.getByTestId("setplay-filler-remain"), { target: { value: "42" } });
    generate();
    fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
    expect(screen.getByText("remain 42")).toBeTruthy();
    generate();
    expect(screen.getByText("sj setplay.safeJumpKind.f5 42")).toBeTruthy();
  });

  it("M54-01: 一部の種類だけ値があるキャラは、値の無い種類を選べず、値のある種類が既定になる", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={9} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
    expect((screen.getByTestId("setplay-safe-jump-f5") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId("setplay-safe-jump-f6") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("setplay-safe-jump-true").getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByTestId("setplay-safe-jump-unavailable")).toBeNull();
    fireEvent.click(screen.getByTestId("setplay-safe-jump-f5")); // 押せない
    generate();
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 44, approachOnly: false });
  });

  it("安全飛び: 値が無いキャラは種類を選べず「提案を出す」も押せず、理由を出す", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={8} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
    for (const kind of ["f5", "f6", "true"]) {
      const b = screen.getByTestId(`setplay-safe-jump-${kind}`) as HTMLButtonElement;
      expect(b.disabled).toBe(true);
      expect(b.getAttribute("aria-pressed")).toBe("false");
    }
    expect(screen.getByTestId("setplay-safe-jump-unavailable")).toBeTruthy();
    expect(screen.queryByTestId("setplay-safe-jump-value")).toBeNull();
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(true);
    generate();
    expect(lastApplied()).toBeNull();
    // 他のモードへ戻れば押せる。
    fireEvent.click(screen.getByTestId("setplay-mode-meaty"));
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(false);
  });

  it("安全飛びの採用: 技の候補は通常技のジャンプ攻撃と特殊技。「繋ぎ ＞ 前ジャンプ ＞ 技」で保存する", async () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    mockCreate.mockResolvedValue({});
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    runSafeJump("f5");
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    const select = screen.getByTestId("setplay-safe-jump-attack") as HTMLSelectElement;
    const options = Array.from(select.options).map((o) => o.textContent);
    // 「技を出さない」＋ J強K(通常技・空中)＋ 鎖骨割り(特殊技)。地上の通常技・必殺技・system は出ない。
    expect(options).toEqual(["setplay.safeJumpJumpOnly", "J強K", "鎖骨割り"]);
    const nameInput = screen.getByLabelText("setplay.adoptNameLabel") as HTMLInputElement;
    expect(nameInput.value).toBe("setplay.safeJumpKind.f5 setplay.safeJumpJumpOnly");
    fireEvent.change(select, { target: { value: "13" } });
    expect(nameInput.value).toBe("setplay.safeJumpKind.f5 J強K");
    fireEvent.click(screen.getByTestId("setplay-adopt-save"));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect((mockCreate.mock.calls[0][1] as { steps: unknown }).steps).toEqual([
      { moveId: 10 },
      { moveId: 11 },
      { moveId: 12 },
      { moveId: 13 },
    ]);
  });

  it("安全飛びの採用: 技を出さないときは「繋ぎ ＞ 前ジャンプ」で保存する", async () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    mockCreate.mockResolvedValue({});
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    runSafeJump("f6");
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    fireEvent.click(screen.getByTestId("setplay-adopt-save"));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect((mockCreate.mock.calls[0][1] as { steps: unknown }).steps).toEqual([
      { moveId: 10 },
      { moveId: 11 },
      { moveId: 12 },
    ]);
  });

  it("安全飛びの行は採用済みの印を出さない(保存するレシピが違うため)", () => {
    const adopted: SetplaySuggestionsResponse = {
      ...fillerRes,
      items: [{ ...fillerRes.items[0], alreadyAdopted: true }],
    };
    mockUseSuggestions.mockReturnValue({ data: adopted, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    // 繋ぎだけ(提案を出す)では採用済みの印が出る。
    generate();
    expect(screen.getByTestId("setplay-adopted")).toBeTruthy();
    // 安全飛びでは出ない(採用ボタンが出る)。
    runSafeJump("f5");
    expect(screen.queryByTestId("setplay-adopted")).toBeNull();
    expect(screen.getByTestId("setplay-adopt")).toBeTruthy();
  });

  // レビュー 低-2: 負 KA では押す前の「残す有利 ≥ KA」を出さない(押した後の負 KA の理由と並べない)。
  it("繋ぎだけ: 負 KA では残す有利の理由を出さない", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={-5} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    expect(screen.queryByTestId("setplay-filler-remain-hint")).toBeNull();
  });

  // レビュー 低-3: 同じ残り F の「繋ぎだけ」と「安全飛び」は同じレシピを返すが、行の state を引き継がない。
  it("繋ぎだけで開いた採用パネルは、安全飛びで出し直すと引き継がれない", () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.change(screen.getByTestId("setplay-filler-remain"), { target: { value: "42" } });
    generate();
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    expect((screen.getByLabelText("setplay.adoptNameLabel") as HTMLInputElement).value).toBe("鎖骨割り rem42");
    runSafeJump("f5");
    expect(screen.queryByLabelText("setplay.adoptNameLabel")).toBeNull();
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    expect((screen.getByLabelText("setplay.adoptNameLabel") as HTMLInputElement).value).toBe(
      "setplay.safeJumpKind.f5 setplay.safeJumpJumpOnly",
    );
    expect(screen.getByTestId("setplay-safe-jump-attack")).toBeTruthy();
  });

  // ─── M47-04 追補(開発者の手動確認): 調整後の有利の欄を空にできる ─────────────

  it("有利調整: 欄を空にでき、空の間は「提案を出す」を押せず一言出す。63 を入れると送る", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={80} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    const input = screen.getByTestId("setplay-filler-remain") as HTMLInputElement;
    const button = screen.getByTestId("setplay-generate") as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(screen.queryByTestId("setplay-filler-remain-required")).toBeNull();

    fireEvent.change(input, { target: { value: "" } });
    expect(input.value).toBe(""); // 0 へ戻さない
    expect(button.disabled).toBe(true);
    expect(screen.getByTestId("setplay-filler-remain-required")).toBeTruthy();
    expect(screen.queryByTestId("setplay-filler-remain-hint")).toBeNull();
    fireEvent.click(button);
    expect(lastApplied()).toBeNull();

    fireEvent.change(input, { target: { value: "63" } });
    expect(button.disabled).toBe(false);
    expect(screen.queryByTestId("setplay-filler-remain-required")).toBeNull();
    generate();
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 63 });
  });

  it("有利調整: 小数は整数でないため押せない(レビュー 低-1 の解消)", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.change(screen.getByTestId("setplay-filler-remain"), { target: { value: "4.5" } });
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("setplay-filler-remain-required")).toBeTruthy();
  });

  it("有利調整: 欄をクリックすると中の数を全選択する", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    const input = screen.getByTestId("setplay-filler-remain") as HTMLInputElement;
    const select = vi.spyOn(input, "select");
    fireEvent.focus(input);
    expect(select).toHaveBeenCalled();
  });

  it("重ねる・汚連携では調整後の有利の欄の空欄が「提案を出す」を止めない", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.change(screen.getByTestId("setplay-filler-remain"), { target: { value: "" } });
    fireEvent.click(screen.getByTestId("setplay-mode-meaty"));
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(false);
    generate();
    expect(lastApplied()).toMatchObject({ mode: "meaty" });
    expect(lastApplied()?.remain).toBeUndefined();
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(false);
  });

  // M54-01: 旧「空欄でも安全飛びのボタンは押せ、欄にその値が入る」を置き換えた
  // (安全飛びは別のモードになり、有利調整の欄へ値を書き込まない)。
  it("M54-01: 有利調整の欄が空でも安全飛びのモードは押せ、有利調整の欄は書き換えない", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.change(screen.getByTestId("setplay-filler-remain"), { target: { value: "" } });
    runSafeJump("true");
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 43 });
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    expect((screen.getByTestId("setplay-filler-remain") as HTMLInputElement).value).toBe("");
  });

  // ─── M47-04 追補②: 重ねる持続の位置・空振りの位置の欄も空にできる ─────────────

  it("重ねる: 最小を空にでき、空の間は押せず一言出す。数を入れると送る", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    const nMin = screen.getByLabelText("setplay.nMinLabel") as HTMLInputElement;
    const button = screen.getByTestId("setplay-generate") as HTMLButtonElement;
    fireEvent.change(nMin, { target: { value: "" } });
    expect(nMin.value).toBe(""); // 1 へ戻さない
    expect(button.disabled).toBe(true);
    expect(screen.getByTestId("setplay-n-min-invalid")).toBeTruthy();
    fireEvent.change(nMin, { target: { value: "0" } });
    expect(button.disabled).toBe(true); // 1 以上
    fireEvent.change(nMin, { target: { value: "12" } });
    expect(button.disabled).toBe(false);
    expect(screen.queryByTestId("setplay-n-min-invalid")).toBeNull();
    generate();
    expect(lastApplied()?.nMin).toBe(12);
  });

  it("重ねる: 最大は空欄のまま押せ(上限なし)、小数は押せない", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    const nMax = screen.getByTestId("setplay-n-max") as HTMLInputElement;
    const button = screen.getByTestId("setplay-generate") as HTMLButtonElement;
    fireEvent.change(nMax, { target: { value: "4.5" } });
    expect(button.disabled).toBe(true);
    expect(screen.getByTestId("setplay-n-max-invalid")).toBeTruthy();
    fireEvent.change(nMax, { target: { value: "" } });
    expect(button.disabled).toBe(false);
    expect(screen.queryByTestId("setplay-n-max-invalid")).toBeNull();
    generate();
    expect(lastApplied()?.nMax).toBe(0);
  });

  it("汚連携: 欄を空にでき、空・範囲外(1〜13 の外)の間は押せず一言出す", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    const gMin = screen.getByLabelText("setplay.gapMinLabel") as HTMLInputElement;
    const gMax = screen.getByLabelText("setplay.gapMaxLabel") as HTMLInputElement;
    const button = screen.getByTestId("setplay-generate") as HTMLButtonElement;
    fireEvent.change(gMin, { target: { value: "" } });
    expect(gMin.value).toBe("");
    expect(button.disabled).toBe(true);
    expect(screen.getByTestId("setplay-gap-range-invalid")).toBeTruthy();
    fireEvent.change(gMin, { target: { value: "2" } });
    fireEvent.change(gMax, { target: { value: "20" } });
    expect(gMax.value).toBe("20"); // 13 へ丸めない(押せない状態で知らせる)
    expect(button.disabled).toBe(true);
    fireEvent.change(gMax, { target: { value: "9" } });
    expect(button.disabled).toBe(false);
    expect(screen.queryByTestId("setplay-gap-range-invalid")).toBeNull();
    generate();
    expect([lastApplied()?.gMin, lastApplied()?.gMax]).toEqual([2, 9]);
  });

  it("使っていないモードの欄が正しくなくても、いまのモードの「提案を出す」は止めない", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.change(screen.getByLabelText("setplay.nMinLabel"), { target: { value: "" } });
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(false);
    generate();
    expect(lastApplied()).toMatchObject({ mode: "gap", nMin: 1 });
    fireEvent.change(screen.getByLabelText("setplay.gapMinLabel"), { target: { value: "" } });
    fireEvent.click(screen.getByTestId("setplay-mode-meaty"));
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(true); // 最小が空のまま
    fireEvent.change(screen.getByLabelText("setplay.nMinLabel"), { target: { value: "1" } });
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(false);
  });

  it("4 つの欄はクリックで中の数を全選択する", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    for (const el of [screen.getByLabelText("setplay.nMinLabel"), screen.getByTestId("setplay-n-max")]) {
      const spy = vi.spyOn(el as HTMLInputElement, "select");
      fireEvent.focus(el);
      expect(spy).toHaveBeenCalled();
    }
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    for (const label of ["setplay.gapMinLabel", "setplay.gapMaxLabel"]) {
      const el = screen.getByLabelText(label) as HTMLInputElement;
      const spy = vi.spyOn(el, "select");
      fireEvent.focus(el);
      expect(spy).toHaveBeenCalled();
    }
  });

  // M47-04 追補③(開発者の指摘): 汚連携の最小 > 最大も、重ねるモードと同じく押す前に理由を出す。
  it("汚連携: 最小が最大より大きいとき(5〜1)注記が出て、直すと消える", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    expect(screen.queryByTestId("setplay-gap-max-hint")).toBeNull(); // 既定 1〜13
    fireEvent.change(screen.getByLabelText("setplay.gapMinLabel"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("setplay.gapMaxLabel"), { target: { value: "1" } });
    expect(screen.getByTestId("setplay-gap-max-hint").textContent).toBe("setplay.gapMaxBelowMinHint");
    fireEvent.change(screen.getByLabelText("setplay.gapMaxLabel"), { target: { value: "5" } });
    expect(screen.queryByTestId("setplay-gap-max-hint")).toBeNull(); // 等しいのは可
    // 欄が空のときは空欄の注意だけを出す(大小の注記は出さない)。
    fireEvent.change(screen.getByLabelText("setplay.gapMaxLabel"), { target: { value: "" } });
    expect(screen.queryByTestId("setplay-gap-max-hint")).toBeNull();
    expect(screen.getByTestId("setplay-gap-range-invalid")).toBeTruthy();
  });

  // M47-04 追補④(開発者の依頼): 最小 > 最大のときは両モードとも「提案を出す」を押せない。
  it("重ねる: 最大 < 最小の間は押せず、直すと押せる(最大が空欄＝上限なしは可)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    const button = screen.getByTestId("setplay-generate") as HTMLButtonElement;
    fireEvent.change(screen.getByLabelText("setplay.nMinLabel"), { target: { value: "5" } });
    fireEvent.change(screen.getByTestId("setplay-n-max"), { target: { value: "2" } });
    expect(screen.getByTestId("setplay-n-max-hint")).toBeTruthy();
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(lastApplied()).toBeNull();
    fireEvent.change(screen.getByTestId("setplay-n-max"), { target: { value: "5" } });
    expect(button.disabled).toBe(false);
    fireEvent.change(screen.getByTestId("setplay-n-max"), { target: { value: "" } });
    expect(button.disabled).toBe(false);
  });

  it("汚連携: 最小 > 最大の間は押せず、直すと押せる", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    const button = screen.getByTestId("setplay-generate") as HTMLButtonElement;
    fireEvent.change(screen.getByLabelText("setplay.gapMinLabel"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("setplay.gapMaxLabel"), { target: { value: "1" } });
    expect(button.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("setplay.gapMaxLabel"), { target: { value: "5" } });
    expect(button.disabled).toBe(false);
    generate();
    expect([lastApplied()?.gMin, lastApplied()?.gMax]).toEqual([5, 5]);
  });
});

describe("SetplaySuggestionSection の中断と警告(M47-03)", () => {
  // M47-03(A2 ・§9.4-1): 計算中の表示の横に「中断」。押すと取り消し、結果欄を空にして「中断しました」。
  describe("中断(M47-03・A2)", () => {
    it("計算中は計算中の表示の横に中断のボタンが出る。計算中でなければ出ない", () => {
      mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: true, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
        { wrapper: wrapper() },
      );
      // 押す前(applied が null)は計算中の表示も中断も出ない。
      expect(screen.queryByTestId("setplay-cancel")).toBeNull();
      generate();
      expect(screen.getByTestId("setplay-loading")).toBeTruthy();
      expect(screen.getByTestId("setplay-cancel")).toBeTruthy();
    });

    it("結果が出ている(計算中でない)ときは中断のボタンを出さない", () => {
      mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
        { wrapper: wrapper() },
      );
      generate();
      expect(screen.getByTestId("setplay-row")).toBeTruthy();
      expect(screen.queryByTestId("setplay-cancel")).toBeNull();
    });

    it("押すと要求を取り消し、結果欄を空にして「中断しました」を出す", () => {
      mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: true, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
        { wrapper: wrapper() },
      );
      generate();
      const appliedWhenRunning = lastApplied();
      expect(appliedWhenRunning).not.toBeNull();
      fireEvent.click(screen.getByTestId("setplay-cancel"));

      // 取り消したのは計算中だった条件のクエリ。
      expect(mockCancel).toHaveBeenCalledTimes(1);
      expect(mockCancel.mock.calls[0][1]).toBe(1);
      expect(mockCancel.mock.calls[0][2]).toEqual(appliedWhenRunning);
      // 取得を止め(applied=null)、結果欄を空にして「中断しました」。未検索の文言・計算中の表示は出さない。
      expect(lastApplied()).toBeNull();
      expect(screen.getByTestId("setplay-canceled")).toBeTruthy();
      expect(screen.queryByText("setplay.notSearched")).toBeNull();
      expect(screen.queryByTestId("setplay-loading")).toBeNull();
      expect(screen.queryByTestId("setplay-row")).toBeNull();
    });

    it("止めても同じ条件でもう一度押せる(「中断しました」は消える)", () => {
      mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: true, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
        { wrapper: wrapper() },
      );
      generate();
      const first = lastApplied();
      fireEvent.click(screen.getByTestId("setplay-cancel"));
      expect(screen.getByTestId("setplay-generate")).not.toHaveProperty("disabled", true);

      mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
      generate();
      expect(lastApplied()).toEqual(first);
      expect(screen.queryByTestId("setplay-canceled")).toBeNull();
      expect(screen.getByTestId("setplay-row")).toBeTruthy();
    });

    it("安全飛びのモードから始まった計算も中断でき、止めた後にもう一度押せる", () => {
      mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: true, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
        { wrapper: wrapper() },
      );
      runSafeJump("true");
      expect(lastApplied()).toMatchObject({ mode: "filler", remain: 43 });
      fireEvent.click(screen.getByTestId("setplay-cancel"));
      expect(mockCancel).toHaveBeenCalledTimes(1);
      expect(lastApplied()).toBeNull();
      expect(screen.getByTestId("setplay-canceled")).toBeTruthy();
      generate();
      expect(lastApplied()).toMatchObject({ mode: "filler", remain: 43 });
      expect(screen.queryByTestId("setplay-canceled")).toBeNull();
    });
  });

  // M47-03(A3 ・§9.4-2): 有利フレームが 80 以上なら、押す前に警告。押せなくはしない。4 モード共通(M54-01)。
  describe("押す前の警告(M47-03・A3)", () => {
    it("有利フレーム 79 では出さない", () => {
      mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={79} />,
        { wrapper: wrapper() },
      );
      expect(screen.queryByTestId("setplay-slow-warning")).toBeNull();
    });

    it("有利フレーム 80 では出し、押せる(4 モード共通)", () => {
      mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={80} />,
        { wrapper: wrapper() },
      );
      expect(screen.getByTestId("setplay-slow-warning").textContent).toBe("setplay.slowWarning");
      expect(screen.getByTestId("setplay-generate")).not.toHaveProperty("disabled", true);
      for (const m of ["gap", "filler", "safe-jump"]) {
        fireEvent.click(screen.getByTestId(`setplay-mode-${m}`));
        expect(screen.getByTestId("setplay-slow-warning")).toBeTruthy();
      }
      generate();
      expect(lastApplied()).not.toBeNull();
    });
  });
});

// M47-05: 結果の行の絞り込み(接近 ／ ガード時 0F 以上 ／ 連打キャンセル)。
describe("SetplaySuggestionSection の絞り込み(M47-05)", () => {
  const emptyRes: SetplaySuggestionsResponse = { items: [], truncated: false, totalFound: 0 };

  it("既定は 3 つとも OFF で、applied には false が載る", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(<SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />, { wrapper: wrapper() });
    for (const id of ["setplay-filter-approach", "setplay-filter-block-safe", "setplay-filter-chain-cancel"]) {
      expect((screen.getByTestId(id) as HTMLInputElement).checked).toBe(false);
    }
    generate();
    expect([lastApplied()?.approachOnly, lastApplied()?.blockSafeOnly, lastApplied()?.chainCancelOnly]).toEqual([false, false, false]);
  });

  it("チェックしたものが applied に載る(重ねるモード)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(<SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />, { wrapper: wrapper() });
    fireEvent.click(screen.getByTestId("setplay-filter-approach"));
    fireEvent.click(screen.getByTestId("setplay-filter-block-safe"));
    fireEvent.click(screen.getByTestId("setplay-filter-chain-cancel"));
    generate();
    expect([lastApplied()?.approachOnly, lastApplied()?.blockSafeOnly, lastApplied()?.chainCancelOnly]).toEqual([true, true, true]);
  });

  it("ガード時 0F 以上は重ねるモードだけに出る(汚連携・有利調整・安全飛びでは出さず、送らない)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(<SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />, { wrapper: wrapper() });
    fireEvent.click(screen.getByTestId("setplay-filter-block-safe"));
    for (const [testId, mode] of [
      ["gap", "gap"],
      ["filler", "filler"],
      ["safe-jump", "filler"], // M54-01: 安全飛びは計算へ渡すときだけ filler へ写す。
    ] as const) {
      fireEvent.click(screen.getByTestId(`setplay-mode-${testId}`));
      expect(screen.queryByTestId("setplay-filter-block-safe")).toBeNull();
      // 接近・連打キャンセルは全モードで出る。
      expect(screen.getByTestId("setplay-filter-approach")).toBeTruthy();
      expect(screen.getByTestId("setplay-filter-chain-cancel")).toBeTruthy();
      generate();
      expect(lastApplied()?.mode).toBe(mode);
      expect(lastApplied()?.blockSafeOnly).toBe(false);
    }
    // 重ねるへ戻すと、チェックしたままの状態で出る。
    fireEvent.click(screen.getByTestId("setplay-mode-meaty"));
    expect((screen.getByTestId("setplay-filter-block-safe") as HTMLInputElement).checked).toBe(true);
  });

  it("安全飛びのモードは接近の絞り込みを掛けない(✓ は残り、説明が出る)。連打キャンセルの絞り込みは載る", () => {
    mockUseSuggestions.mockReturnValue({ data: emptyRes, isLoading: false, isError: false });
    render(<SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />, { wrapper: wrapper() });
    expect(screen.queryByTestId("setplay-safe-jump-approach-note")).toBeNull();
    fireEvent.click(screen.getByTestId("setplay-filter-approach"));
    fireEvent.click(screen.getByTestId("setplay-filter-chain-cancel"));
    fireEvent.click(screen.getByTestId("setplay-filter-block-safe"));
    runSafeJump("f5");
    expect(lastApplied()?.mode).toBe("filler");
    expect(lastApplied()?.approachOnly).toBe(false);
    expect(lastApplied()?.chainCancelOnly).toBe(true);
    expect(lastApplied()?.blockSafeOnly).toBe(false);
    expect((screen.getByTestId("setplay-filter-approach") as HTMLInputElement).checked).toBe(true);
    expect(screen.getByTestId("setplay-safe-jump-approach-note").textContent).toBe("setplay.safeJumpApproachNote");
    // 他のモード(有利調整)の「提案を出す」では従来どおり接近の絞り込みが効く。
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    generate();
    expect(lastApplied()?.approachOnly).toBe(true);
  });

  it("絞り込みが ON で 0 件なら「絞り込みを外すと…」、OFF で 0 件なら従来の文を出す", () => {
    mockUseSuggestions.mockReturnValue({ data: emptyRes, isLoading: false, isError: false });
    const { unmount } = render(<SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />, { wrapper: wrapper() });
    generate();
    expect(screen.getByTestId("setplay-empty").textContent).toBe("setplay.empty");
    unmount();
    render(<SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />, { wrapper: wrapper() });
    fireEvent.click(screen.getByTestId("setplay-filter-chain-cancel"));
    generate();
    expect(screen.getByTestId("setplay-empty").textContent).toBe("setplay.filteredEmpty");
  });
});

// ===== M54-02: tacpendium-setplay の画面の改善の取り込み =====
describe("SetplaySuggestionSection の M54-02(区画の並び ・誤りのまとめ ・押せない理由 ・リセット ・有利 ・表記)", () => {
  afterEach(() => {
    mockAlias = null;
  });
  function renderSection(resp: unknown = oneItem, extra: Record<string, unknown> = {}) {
    mockUseSuggestions.mockReturnValue({ data: resp, isLoading: false, isError: false, ...extra });
    return render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
  }

  it("区画の並びは モード → 重ねる技 → 範囲 → 絞り込み → [提案を出す][条件をリセット]", () => {
    renderSection();
    const order = [
      "setplay-mode",
      "setplay-target-fieldset",
      "setplay-n-range",
      "setplay-filter-fieldset",
      "setplay-generate",
      "setplay-reset",
    ].map((id) => screen.getByTestId(id));
    for (let i = 1; i < order.length; i++) {
      // 前の要素が後の要素より文書の前にある。
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("誤りのまとめ: 欄の誤りを「提案を出す」の上に一覧で出し、欄の直下の表示も残す。押すと欄へ移る", () => {
    renderSection();
    expect(screen.queryByTestId("setplay-form-errors")).toBeNull();
    const nMin = screen.getByLabelText("setplay.nMinLabel");
    fireEvent.change(nMin, { target: { value: "" } });
    expect(screen.getByTestId("setplay-n-min-invalid")).toBeTruthy();
    const item = screen.getByTestId("setplay-form-error-nMinInvalid");
    expect(item.textContent).toBe("setplay.nMinInvalid");
    expect(
      screen.getByTestId("setplay-form-errors").compareDocumentPosition(screen.getByTestId("setplay-generate")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(item);
    expect(document.activeElement).toBe(nMin);
    // 最大 < 最小も載る。直すと一覧ごと消える。
    fireEvent.change(nMin, { target: { value: "5" } });
    fireEvent.change(screen.getByTestId("setplay-n-max"), { target: { value: "2" } });
    expect(screen.getByTestId("setplay-form-error-nMaxBelowMin")).toBeTruthy();
    fireEvent.change(screen.getByTestId("setplay-n-max"), { target: { value: "" } });
    expect(screen.queryByTestId("setplay-form-errors")).toBeNull();
  });

  it("誤りのまとめは、いまのモードの欄だけを見る(汚連携の欄の誤りは重ねるモードでは出ない)", () => {
    renderSection();
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    fireEvent.change(screen.getByLabelText("setplay.gapMinLabel"), { target: { value: "" } });
    expect(screen.getByTestId("setplay-form-error-gapRangeInvalid")).toBeTruthy();
    fireEvent.click(screen.getByTestId("setplay-form-error-gapRangeInvalid"));
    expect(document.activeElement).toBe(screen.getByLabelText("setplay.gapMinLabel"));
    fireEvent.click(screen.getByTestId("setplay-mode-meaty"));
    expect(screen.queryByTestId("setplay-form-errors")).toBeNull();
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.change(screen.getByTestId("setplay-filler-remain"), { target: { value: "" } });
    expect(screen.getByTestId("setplay-form-error-fillerRemainRequired")).toBeTruthy();
  });

  it("押せない理由: 種類 0 個(まとめにも出す)", () => {
    renderSection();
    for (const type of ["normal", "unique", "special_projectile"]) {
      fireEvent.click(screen.getByTestId(`setplay-type-${type}`));
    }
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("setplay-blocked-reason-targetTypesRequired")).toBeTruthy();
    expect(screen.getByTestId("setplay-form-error-targetTypesRequired")).toBeTruthy();
    expect(screen.getByTestId("setplay-target-types-required")).toBeTruthy();
    fireEvent.click(screen.getByTestId("setplay-form-error-targetTypesRequired"));
    expect(document.activeElement).toBe(screen.getByTestId("setplay-type-normal"));
    // 1 つの技を指定へ移ると種類の誤りは消え、代わりに技が未選択。
    fireEvent.click(screen.getByTestId("setplay-target-mode-move"));
    expect(screen.queryByTestId("setplay-blocked-reason-targetTypesRequired")).toBeNull();
    expect(screen.getByTestId("setplay-blocked-reason-targetMoveRequired")).toBeTruthy();
  });

  it("押せない理由: 技が未選択。選ぶと押せる", () => {
    renderSection();
    fireEvent.click(screen.getByTestId("setplay-target-mode-move"));
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("setplay-blocked-reason-targetMoveRequired").textContent).toBe(
      "setplay.targetMoveRequired",
    );
    fireEvent.change(screen.getByTestId("setplay-picker-move"), { target: { value: "11" } });
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByTestId("setplay-blocked-reasons")).toBeNull();
  });

  it("押せない理由: 欄の誤り ／ 安全飛びの値が無い", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={8} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    fireEvent.change(screen.getByLabelText("setplay.nMinLabel"), { target: { value: "" } });
    expect(screen.getByTestId("setplay-blocked-reason-fieldErrors")).toBeTruthy();
    fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
    expect(screen.queryByTestId("setplay-blocked-reason-fieldErrors")).toBeNull();
    expect(screen.getByTestId("setplay-blocked-reason-safeJumpUnavailable")).toBeTruthy();
  });

  it("計算中は「提案を出す」と「条件をリセット」を押せず、理由に「計算中」を出す", () => {
    renderSection(undefined, { isLoading: true });
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(false);
    generate();
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId("setplay-reset") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("setplay-blocked-reason-running").textContent).toBe("setplay.blocked.running");
    // 中断すると押せる。
    fireEvent.click(screen.getByTestId("setplay-cancel"));
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(false);
  });

  it("「さらに表示」の取得中(placeholder)も計算中として押せない", () => {
    renderSection(oneItem, { isPlaceholderData: true });
    generate();
    expect((screen.getByTestId("setplay-generate") as HTMLButtonElement).disabled).toBe(true);
  });

  it("条件をリセット: モードは保ち、今のモードの欄 ・並び順 ・種類 ・絞り込み ・選び方を既定へ戻し、結果を消す", () => {
    renderSection();
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
    fireEvent.change(screen.getByLabelText("setplay.gapMinLabel"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("setplay.gapMaxLabel"), { target: { value: "9" } });
    fireEvent.click(screen.getByText("setplay.sortByTarget"));
    fireEvent.click(screen.getByTestId("setplay-type-throw"));
    fireEvent.click(screen.getByTestId("setplay-type-normal"));
    fireEvent.click(screen.getByTestId("setplay-include-zero-damage"));
    fireEvent.click(screen.getByTestId("setplay-filter-approach"));
    fireEvent.click(screen.getByTestId("setplay-filter-chain-cancel"));
    fireEvent.click(screen.getByTestId("setplay-target-mode-move"));
    fireEvent.change(screen.getByTestId("setplay-picker-move"), { target: { value: "11" } });
    generate();
    expect(screen.getByTestId("setplay-row")).toBeTruthy();

    fireEvent.click(screen.getByTestId("setplay-reset"));
    expect(screen.getByTestId("setplay-mode-gap").getAttribute("aria-pressed")).toBe("true");
    expect((screen.getByLabelText("setplay.gapMinLabel") as HTMLInputElement).value).toBe("1");
    expect((screen.getByLabelText("setplay.gapMaxLabel") as HTMLInputElement).value).toBe("13");
    expect(screen.getByText("setplay.sortByN").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("setplay-target-mode-types").getAttribute("aria-pressed")).toBe("true");
    expect((screen.getByTestId("setplay-type-throw") as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId("setplay-type-normal") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByTestId("setplay-include-zero-damage") as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId("setplay-filter-approach") as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId("setplay-filter-chain-cancel") as HTMLInputElement).checked).toBe(false);
    // 結果は検索の前へ(行が消え、未検索の文言)。
    expect(screen.queryByTestId("setplay-row")).toBeNull();
    expect(lastApplied()).toBeNull();
    expect(screen.getByText("setplay.notSearched")).toBeTruthy();
    // リセット後に押すと既定の条件で計算する(モードは汚連携のまま)。
    generate();
    expect(lastApplied()).toMatchObject({
      mode: "gap",
      gMin: 1,
      gMax: 13,
      sort: "n",
      targetMoveId: null,
      includeZeroDamage: false,
      approachOnly: false,
      chainCancelOnly: false,
    });
  });

  it("条件をリセット: 重ねるモードの欄 ・有利調整の欄 ・安全飛びの種類も既定へ戻す", () => {
    renderSection();
    fireEvent.change(screen.getByLabelText("setplay.nMinLabel"), { target: { value: "4" } });
    fireEvent.change(screen.getByTestId("setplay-n-max"), { target: { value: "7" } });
    fireEvent.click(screen.getByTestId("setplay-reset"));
    expect((screen.getByLabelText("setplay.nMinLabel") as HTMLInputElement).value).toBe("1");
    expect((screen.getByTestId("setplay-n-max") as HTMLInputElement).value).toBe("");
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.change(screen.getByTestId("setplay-filler-remain"), { target: { value: "30" } });
    fireEvent.click(screen.getByTestId("setplay-reset"));
    expect((screen.getByTestId("setplay-filler-remain") as HTMLInputElement).value).toBe("4");
    fireEvent.click(screen.getByTestId("setplay-mode-safe-jump"));
    fireEvent.click(screen.getByTestId("setplay-safe-jump-true"));
    fireEvent.click(screen.getByTestId("setplay-reset"));
    expect(screen.getByTestId("setplay-safe-jump-f5").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("setplay-mode-safe-jump").getAttribute("aria-pressed")).toBe("true");
  });

  it("重ねたときの有利: 重ねるモードの行に on_block ／ on_hit ＋ N − 1 を出す", () => {
    renderSection();
    generate();
    // 鎖骨割り on_block −2 ・on_hit +1、N=4 ⇒ ガード +1 ／ ヒット +4。
    expect(screen.getByTestId("setplay-meaty-advantage").textContent).toBe("G +1 / H +4");
  });

  it("重ねたときの有利: 当てる技がジャンプ攻撃なら数字でなく「有利（ジャンプ攻撃）」の文言を出す(M54-04)", () => {
    const jumpTarget = {
      ...oneItem.items[0],
      steps: [
        oneItem.items[0].steps[0],
        { moveId: 13, code: "jumping_heavy_kick", role: "target" as const, counted: true },
      ],
    };
    renderSection({ ...oneItem, items: [jumpTarget] });
    generate();
    expect(screen.getByTestId("setplay-meaty-advantage").textContent).toBe("setplay.meatyAdvantageJumpAttack");
  });

  it("重ねたときの有利: 汚連携 ・有利調整の行には出さない", () => {
    renderSection({ ...oneItem, items: [{ ...oneItem.items[0], mode: "gap", g: 2 }] });
    generate();
    expect(screen.queryByTestId("setplay-meaty-advantage")).toBeNull();
  });

  it("技の表記: 既定のプリセットの表記で行 ・ピッカーの技名を出す(同じ解決)", () => {
    mockAlias = (id) => ({ 10: "2LK", 14: "236P" })[id];
    renderSection();
    generate();
    expect(screen.getByTestId("setplay-row").textContent).toContain("2LK > 鎖骨割り");
    fireEvent.click(screen.getByTestId("setplay-target-mode-move"));
    const options = Array.from((screen.getByTestId("setplay-picker-move") as HTMLSelectElement).options).map(
      (o) => o.textContent,
    );
    expect(options).toContain("2LK");
    expect(options).toContain("鎖骨割り");
    expect(options).not.toContain("立ち弱K");
  });

  // M54-02 レビュー M-3: 採用のパネルが技名を出すのは安全飛びのジャンプ攻撃の選択肢だけである。
  it("技の表記: 採用のパネル(安全飛びのジャンプ攻撃の選択肢)も表記で出す", () => {
    mockAlias = (id) => ({ 13: "j.HK" })[id];
    mockUseSuggestions.mockReturnValue({
      data: {
        items: [
          {
            steps: [{ moveId: 10, code: "standing_light_kick", role: "filler", counted: true }],
            s: 0,
            n: 0,
            landing: 61,
            targetActive: 0,
            alreadyAdopted: false,
            mode: "filler",
            g: 0,
            remain: 42,
          },
        ],
        truncated: false,
        totalFound: 1,
      },
      isLoading: false,
      isError: false,
    });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    runSafeJump("f5");
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    const options = Array.from(
      (screen.getByTestId("setplay-safe-jump-attack") as HTMLSelectElement).options,
    ).map((o) => o.textContent);
    expect(options).toContain("j.HK");
    expect(options).not.toContain("J強K");
  });

  // M54-02 レビュー L-5: 並びの後半(誤りのまとめ → ボタン → 押せない理由 → 時間の警告)。
  it("区画の並びの後半は 誤りのまとめ → [提案を出す][条件をリセット] → 押せない理由 → 時間の警告", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={80} />,
      { wrapper: wrapper() },
    );
    fireEvent.change(screen.getByLabelText("setplay.nMinLabel"), { target: { value: "" } });
    const order = [
      "setplay-filter-fieldset",
      "setplay-form-errors",
      "setplay-generate",
      "setplay-reset",
      "setplay-blocked-reasons",
      "setplay-slow-warning",
    ].map((id) => screen.getByTestId(id));
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("技の表記: 既定が公式名(表記なし)なら今までどおり nameJa", () => {
    renderSection();
    generate();
    expect(screen.getByTestId("setplay-row").textContent).toContain("立ち弱K > 鎖骨割り");
  });

  it("技の表記: 採用で付ける既定の名前は公式名のまま(保存される名前を表記の設定で変えない)", () => {
    mockAlias = (id) => ({ 11: "6MP" })[id];
    renderSection();
    generate();
    expect(screen.getByTestId("setplay-row").textContent).toContain("立ち弱K > 6MP");
    fireEvent.click(screen.getByTestId("setplay-adopt"));
    expect((screen.getByLabelText("setplay.adoptNameLabel") as HTMLInputElement).value).toBe("鎖骨割り 4");
  });
});
