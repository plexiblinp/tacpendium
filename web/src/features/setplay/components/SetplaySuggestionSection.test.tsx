import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NO_SPINNER } from "@/features/combo/numericInput";

import { SetplaySuggestionSection } from "./SetplaySuggestionSection";
import type { SetplaySuggestionsResponse } from "../types";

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
      { id: 11, code: "collarbone_breaker", category: "unique", nameJa: "鎖骨割り" },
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
    ],
  }),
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
      if (opts && key === "setplay.adoptNameFillerFormat") return `${opts.move} rem${opts.remain}`;
      if (opts && key === "setplay.adoptNameSafeJumpFormat") return `${opts.kind} ${opts.move}`;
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

  it("特定技を選ぶと種別欄が無効化、クリアボタンで再活性化(#3)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />,
      { wrapper: wrapper() },
    );
    // ピッカーを開いて技を選ぶ。
    fireEvent.click(screen.getByText("setplay.pickTargetToggle"));
    fireEvent.change(screen.getByTestId("setplay-picker-move"), { target: { value: "10" } });
    // 種別欄(fieldset)が無効化され、クリアボタンが出る。
    expect((screen.getByTestId("setplay-type-fieldset") as HTMLFieldSetElement).disabled).toBe(true);
    const clearBtn = screen.getByTestId("setplay-clear-move");
    // クリア → 再活性化・ボタン消滅。
    fireEvent.click(clearBtn);
    expect((screen.getByTestId("setplay-type-fieldset") as HTMLFieldSetElement).disabled).toBe(false);
    expect(screen.queryByTestId("setplay-clear-move")).toBeNull();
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
    expect(screen.getByTestId("setplay-n-range-help").textContent).toBe("setplay.nRangeHelp");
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

  it("M47-02: 弾の説明は「必殺技(弾)」が ON のときだけ出る(OFF で消え、ON に戻すと出る)", () => {
    renderPanel();
    // 既定で必殺技(弾)は ON。
    expect(screen.getByTestId("setplay-projectile-note").textContent).toBe("setplay.projectileNote");
    fireEvent.click(screen.getByTestId("setplay-type-special_projectile"));
    expect(screen.queryByTestId("setplay-projectile-note")).toBeNull();
    fireEvent.click(screen.getByTestId("setplay-type-special_projectile"));
    expect(screen.getByTestId("setplay-projectile-note")).toBeTruthy();
  });

  it("M47-02: 弾の説明は汚連携モードでは出ない(重ねるモードの欄の下の 1 行)", () => {
    renderPanel();
    fireEvent.click(screen.getByTestId("setplay-mode-gap"));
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

  it("安全飛び: 3 つのボタンが値つきで出て、押すとその値で繋ぎだけを計算する", () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    expect(screen.getByTestId("setplay-safe-jump-f5").textContent).toBe("setplay.safeJumpKind.f5 +42");
    expect(screen.getByTestId("setplay-safe-jump-f6").textContent).toBe("setplay.safeJumpKind.f6 +41");
    expect(screen.getByTestId("setplay-safe-jump-true").textContent).toBe("setplay.safeJumpKind.true +43");
    fireEvent.click(screen.getByTestId("setplay-safe-jump-f5"));
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 42 });
    expect((screen.getByTestId("setplay-filler-remain") as HTMLInputElement).value).toBe("42");
    expect(screen.getByText("sj setplay.safeJumpKind.f5 42")).toBeTruthy();
    fireEvent.click(screen.getByTestId("setplay-safe-jump-true"));
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 43 });
  });

  it("安全飛び: 値が無いキャラはボタンを押せず、理由を出す", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={8} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    for (const kind of ["f5", "f6", "true"]) {
      expect((screen.getByTestId(`setplay-safe-jump-${kind}`) as HTMLButtonElement).disabled).toBe(true);
    }
    expect(screen.getByTestId("setplay-safe-jump-unavailable")).toBeTruthy();
    fireEvent.click(screen.getByTestId("setplay-safe-jump-f5"));
    expect(lastApplied()).toBeNull();
  });

  it("安全飛びの採用: 技の候補は通常技のジャンプ攻撃と特殊技。「繋ぎ ＞ 前ジャンプ ＞ 技」で保存する", async () => {
    mockUseSuggestions.mockReturnValue({ data: fillerRes, isLoading: false, isError: false });
    mockCreate.mockResolvedValue({});
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.click(screen.getByTestId("setplay-safe-jump-f5"));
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
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.click(screen.getByTestId("setplay-safe-jump-f6"));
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
    fireEvent.click(screen.getByTestId("setplay-safe-jump-f5"));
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
  it("繋ぎだけで開いた採用パネルは、安全飛びのボタンを押すと引き継がれない", () => {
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
    fireEvent.click(screen.getByTestId("setplay-safe-jump-f5"));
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

  it("有利調整: 空欄でも安全飛びのボタンは押せ、欄にその値が入る", () => {
    mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(
      <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
      { wrapper: wrapper() },
    );
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    const input = screen.getByTestId("setplay-filler-remain") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.click(screen.getByTestId("setplay-safe-jump-true"));
    expect(input.value).toBe("43");
    expect(lastApplied()).toMatchObject({ mode: "filler", remain: 43 });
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

    it("安全飛びのボタンから始まった計算も中断でき、止めた後にもう一度押せる", () => {
      mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: true, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />,
        { wrapper: wrapper() },
      );
      fireEvent.click(screen.getByTestId("setplay-mode-filler"));
      fireEvent.click(screen.getByTestId("setplay-safe-jump-true"));
      expect(lastApplied()).toMatchObject({ mode: "filler", remain: 43 });
      fireEvent.click(screen.getByTestId("setplay-cancel"));
      expect(mockCancel).toHaveBeenCalledTimes(1);
      expect(lastApplied()).toBeNull();
      expect(screen.getByTestId("setplay-canceled")).toBeTruthy();
      fireEvent.click(screen.getByTestId("setplay-safe-jump-true"));
      expect(lastApplied()).toMatchObject({ mode: "filler", remain: 43 });
      expect(screen.queryByTestId("setplay-canceled")).toBeNull();
    });
  });

  // M47-03(A3 ・§9.4-2): 有利フレームが 80 以上なら、押す前に警告。押せなくはしない。3 モード共通。
  describe("押す前の警告(M47-03・A3)", () => {
    it("有利フレーム 79 では出さない", () => {
      mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={79} />,
        { wrapper: wrapper() },
      );
      expect(screen.queryByTestId("setplay-slow-warning")).toBeNull();
    });

    it("有利フレーム 80 では出し、押せる(3 モード共通)", () => {
      mockUseSuggestions.mockReturnValue({ data: undefined, isLoading: false, isError: false });
      render(
        <SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={80} />,
        { wrapper: wrapper() },
      );
      expect(screen.getByTestId("setplay-slow-warning").textContent).toBe("setplay.slowWarning");
      expect(screen.getByTestId("setplay-generate")).not.toHaveProperty("disabled", true);
      for (const m of ["gap", "filler"]) {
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

  it("ガード時 0F 以上は重ねるモードだけに出る(汚連携・有利調整では出さず、送らない)", () => {
    mockUseSuggestions.mockReturnValue({ data: oneItem, isLoading: false, isError: false });
    render(<SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={40} />, { wrapper: wrapper() });
    fireEvent.click(screen.getByTestId("setplay-filter-block-safe"));
    for (const mode of ["gap", "filler"] as const) {
      fireEvent.click(screen.getByTestId(`setplay-mode-${mode}`));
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

  it("安全飛びのボタンは接近の絞り込みを掛けない(✓ は残り、説明が出る)。連打キャンセルの絞り込みは載る", () => {
    mockUseSuggestions.mockReturnValue({ data: emptyRes, isLoading: false, isError: false });
    render(<SetplaySuggestionSection comboId={1} characterId={7} knockdownAdvantage={60} />, { wrapper: wrapper() });
    expect(screen.queryByTestId("setplay-safe-jump-approach-note")).toBeNull();
    fireEvent.click(screen.getByTestId("setplay-filter-approach"));
    fireEvent.click(screen.getByTestId("setplay-filter-chain-cancel"));
    fireEvent.click(screen.getByTestId("setplay-filter-block-safe"));
    fireEvent.click(screen.getByTestId("setplay-mode-filler"));
    fireEvent.click(screen.getByTestId("setplay-safe-jump-f5"));
    expect(lastApplied()?.mode).toBe("filler");
    expect(lastApplied()?.approachOnly).toBe(false);
    expect(lastApplied()?.chainCancelOnly).toBe(true);
    expect(lastApplied()?.blockSafeOnly).toBe(false);
    expect((screen.getByTestId("setplay-filter-approach") as HTMLInputElement).checked).toBe(true);
    expect(screen.getByTestId("setplay-safe-jump-approach-note").textContent).toBe("setplay.safeJumpApproachNote");
    // 「提案を出す」では従来どおり接近の絞り込みが効く。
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
