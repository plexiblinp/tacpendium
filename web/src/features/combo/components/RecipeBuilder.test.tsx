import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render as rtlRender, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ★M30-02 レビュー 中-5: 新設文言を locale へ寄せたため、実 ja.json を引く
//   (VirtualController.test.tsx と同じ流儀)。
import i18n from "@/lib/i18n";
import type { Move } from "@/features/moves/types";
import { queryKeys } from "@/lib/query-keys";

import { jaLabel } from "@/test/ja-label";
import { RecipeBuilder } from "./RecipeBuilder";
import type { Step } from "../types";
import { RECIPE_EMPTY_LABEL_KEY } from "../recipeDisplay";

// M17-03: RecipeBuilder は VirtualController(useCommandIndex)を実体描画するため
// QueryClientProvider でラップする。解決表は空 entries を注入(段階1 のみ = 本ファイルの
// 関心事はプルダウン/notes/info-mark なので十分。実 fetch は staleTime 内で発火しない)。
function render(ui: ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
  });
  qc.setQueryData(["command-index", 1], { characterId: 1, entries: {} });
  return rtlRender(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

function makeMove(id: number, code: string, category: string, nameJa: string): Move {
  return { id, characterId: 1, code, category, isAerial: false, setupOnly: false, isDerived: false, nameJa };
}

// 全技プルダウンは既定折りたたみ(指摘16)のため、セレクタ/notes を触る前に展開する。
async function expandPulldown(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByTestId("recipe-pulldown-toggle"));
}

describe("RecipeBuilder draftNotes 警告", () => {
  function renderBuilder() {
    return render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={[]}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
  }

  it("notes 入力欄が存在する(プルダウン展開後)", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    expect(screen.getByPlaceholderText("ステップメモ(任意)")).toBeTruthy();
  });

  it("notes 50文字以下では警告クラスが付与されない", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    const input = screen.getByPlaceholderText("ステップメモ(任意)") as HTMLInputElement;
    await user.type(input, "あ".repeat(50));
    expect(input.className.split(" ")).not.toContain("border-destructive-border");
    expect(screen.queryByText(/50文字超です/)).toBeNull();
  });

  it("notes 51文字以上で警告色クラスが付与される", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    const input = screen.getByPlaceholderText("ステップメモ(任意)") as HTMLInputElement;
    await user.type(input, "あ".repeat(51));
    expect(input.className.split(" ")).toContain("border-destructive-border");
  });

  it("notes 51文字以上で文字数メッセージが表示される", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    const input = screen.getByPlaceholderText("ステップメモ(任意)") as HTMLInputElement;
    await user.type(input, "あ".repeat(51));
    expect(screen.getByText(/51 文字 — 50文字超です/)).toBeTruthy();
  });
});

describe("RecipeBuilder info-mark (⑤ 補足ボタンについて・追加ボタンの下/最初の補足ボタンの上。M43-11 で「編集ボタン」から改名)", () => {
  function renderBuilderWithStep() {
    return render(
      <RecipeBuilder
        characterId={1}
        steps={[{ stepOrder: 1, moveId: 1 }]}
        moves={[]}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
  }

  it("ステップが1件以上あるとき「補足ボタンについて」+ info-mark が描画される", () => {
    renderBuilderWithStep();
    expect(screen.getByText("補足ボタンについて")).toBeTruthy();
    expect(screen.getByTestId("info-mark-recipe-modifier")).toBeTruthy();
    // 未クリック時は説明 Popover が開いていない
    expect(screen.queryByTestId("info-mark-recipe-modifier-content")).toBeNull();
  });

  it("ステップが0件のときは「補足ボタンについて」+ info-mark を表示しない", () => {
    render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={[]}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    expect(screen.queryByText("補足ボタンについて")).toBeNull();
    expect(screen.queryByTestId("info-mark-recipe-modifier")).toBeNull();
  });

  it("info-mark クリックで説明が表示される", async () => {
    const user = userEvent.setup();
    renderBuilderWithStep();
    await user.click(screen.getByTestId("info-mark-recipe-modifier"));
    // ★M30-02 レビュー 中-5 で実 ja.json を読むようにしたため、キーではなく本文が出る。
    const content = screen.getByTestId("info-mark-recipe-modifier-content");
    expect(content.textContent).toContain("補足設定");
  });
});

describe("RecipeBuilder プルダウン残置＋区分絞り込み(FB④)", () => {
  const MOVES: Move[] = [
    makeMove(1, "standing_light_punch", "normal", "立ち弱P"),
    makeMove(2, "crouching_medium_kick", "normal", "しゃがみ中K"),
    makeMove(30, "hadoken_light", "special", "波動拳・弱"),
    // 別技(moves の別行)。プルダウンで網羅入力できることの確認用。
    makeMove(40, "shoryuken_hold", "special", "溜め昇龍"),
    makeMove(50, "collar_bone_breaker", "unique", "肘打ち"),
  ];

  function renderBuilder() {
    return render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={MOVES}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
  }

  function moveSelect(): HTMLSelectElement {
    return screen.getByTestId("recipe-move-select") as HTMLSelectElement;
  }
  function optgroupOptionCount(): number {
    return moveSelect().querySelectorAll("optgroup option").length;
  }

  it("全技プルダウンが展開でき、全カテゴリの技が出る(網羅フォールバック・別技も選べる)", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    const texts = Array.from(moveSelect().querySelectorAll("option")).map((o) => o.textContent);
    expect(texts).toContain("立ち弱P");
    expect(texts).toContain("波動拳・弱");
    expect(texts).toContain("肘打ち");
    expect(texts).toContain("溜め昇龍"); // 別技も取りこぼしなし
  });

  it("プルダウンは既定折りたたみで、展開ボタンの隣に説明が出る(指摘16)", () => {
    renderBuilder();
    // 未展開ではセレクタが存在しない
    expect(screen.queryByTestId("recipe-move-select")).toBeNull();
    expect(screen.getByTestId("recipe-pulldown-toggle")).toBeTruthy();
    expect(screen.getByText(/ボタンで入れられない細かい技名はこちら/)).toBeTruthy();
  });

  it("区分(カテゴリ)で絞り込むと表示技数が減る", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    // 実技 5 件 + 非技ステップ optgroup 2 件(parry/cancel。dash は M16-04 で撤去)= 7
    const allCount = optgroupOptionCount();
    expect(allCount).toBe(7);
    await user.selectOptions(screen.getByTestId("recipe-category-filter"), "special");
    const specialCount = optgroupOptionCount();
    expect(specialCount).toBeLessThan(allCount);
    expect(specialCount).toBe(2); // hadoken_light / shoryuken_hold のみ(非技ステップは非表示)
  });

  it("dash は「システム」optgroup(moveId)で載り、非技 optgroup には現れない(M16-04 一本化)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        // dash は system move(category=system の move)として渡す。
        moves={[...MOVES, makeMove(60, "dash_forward", "system", "前ダッシュ")]}
        movesLoading={false}
        onChange={onChange}
      />,
    );
    await expandPulldown(user);
    // 非技ステップ optgroup(modifiers.type)は parry/cancel の 2 件のみ。dash は撤去済み。
    await user.selectOptions(screen.getByTestId("recipe-category-filter"), "__nonmove__");
    expect(optgroupOptionCount()).toBe(2);
    const nonmoveValues = Array.from(moveSelect().querySelectorAll("option")).map(
      (o) => o.value,
    );
    expect(nonmoveValues).not.toContain("nonmove:dash_forward");
    // dash は「システム」optgroup の system move(moveId)として選ぶ。
    await user.selectOptions(screen.getByTestId("recipe-category-filter"), "all");
    await user.selectOptions(moveSelect(), "60");
    await user.click(screen.getByTestId("recipe-add-step"));
    // 通常の system move step と同一表現: moveId のみ(modifiers.type dash にならない)。
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ moveId: 60, modifiers: undefined }),
    ]);
  });

  it("dash_back も「システム」optgroup(moveId)で載る(対称・M16-04)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={[...MOVES, makeMove(61, "dash_back", "system", "後ろダッシュ")]}
        movesLoading={false}
        onChange={onChange}
      />,
    );
    await expandPulldown(user);
    await user.selectOptions(moveSelect(), "61");
    await user.click(screen.getByTestId("recipe-add-step"));
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ moveId: 61, modifiers: undefined }),
    ]);
  });

  it("区分=非技ステップ で parry_drive_rush を選ぶと従来どおり modifiers.type が載る(不変)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={MOVES}
        movesLoading={false}
        onChange={onChange}
      />,
    );
    await expandPulldown(user);
    await user.selectOptions(screen.getByTestId("recipe-category-filter"), "__nonmove__");
    await user.selectOptions(moveSelect(), "nonmove:parry_drive_rush");
    await user.click(screen.getByTestId("recipe-add-step"));
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ moveId: undefined, modifiers: { type: "parry_drive_rush" } }),
    ]);
  });
});

describe("RecipeBuilder draftNotes 50文字超 console.warn 警告", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  function renderBuilder() {
    return render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={[]}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
  }

  beforeEach(() => {
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it("50文字以下では console.warn が発火しない", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    const input = screen.getByPlaceholderText("ステップメモ(任意)");
    await user.type(input, "あ".repeat(50));
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("51文字以上で console.warn が1回発火し「50文字を超えています」を含む", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    const input = screen.getByPlaceholderText("ステップメモ(任意)");
    await user.type(input, "あ".repeat(51));
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("50 文字を超えています"));
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("51"));
  });

  it("50文字超→50文字以下に減らした際、追加発火がない", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    const input = screen.getByPlaceholderText("ステップメモ(任意)");
    await user.type(input, "あ".repeat(51));
    expect(warnSpy).toHaveBeenCalledTimes(1);
    await user.clear(input);
    await user.type(input, "あ".repeat(50));
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });
});

describe("RecipeBuilder レシピサマリ/折りたたみ(M15-05 追補・一目で分かる欄)", () => {
  const moves = [
    makeMove(10, "2MK", "normal", "中足"),
    makeMove(20, "236P", "special", "波動拳"),
  ];

  it("steps の技名を1行サマリで表示する", () => {
    render(
      <RecipeBuilder
        characterId={1}
        steps={[
          { stepOrder: 1, moveId: 10 },
          { stepOrder: 2, moveId: 20 },
        ]}
        moves={moves}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByTestId("combo-editor-recipe-summary").textContent).toBe(
      "中足 > 波動拳",
    );
  });

  it("steps 空ではプレースホルダを表示する", () => {
    render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={moves}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    expect(
      screen.getByTestId("combo-editor-recipe-summary").textContent,
    // ★M24-07: 空表示の文言を既存定数 RECIPE_EMPTY_LABEL へ寄せた(M51-02c で写しは撤去。今はキーから jaLabel で引く)
    //   (半角括弧の `(レシピ未入力)` は廃止)。★リテラルではなく定数を主張する
    //   ——正典が動いたときにテストが一緒に動く形にしておくため。
    ).toContain(jaLabel(RECIPE_EMPTY_LABEL_KEY));
  });

  it("見出しクリックでレシピ節を折りたためるが、サマリは常時残る", () => {
    render(
      <RecipeBuilder
        characterId={1}
        steps={[{ stepOrder: 1, moveId: 10 }]}
        moves={moves}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    const section = screen.getByTestId("combo-editor-recipe-section");
    const header = section.querySelector("button") as HTMLButtonElement;
    // 展開中は全技プルダウンのトグルが見える
    expect(screen.getByTestId("recipe-pulldown-toggle")).toBeTruthy();
    fireEvent.click(header);
    // 折りたたむと中身は消えるが、サマリは残る
    expect(screen.queryByTestId("recipe-pulldown-toggle")).toBeNull();
    expect(screen.getByTestId("combo-editor-recipe-summary")).toBeTruthy();
  });
});

describe("★全技一覧の「ボタンで入力できる技を省く」(M30-01 / SM-100)", () => {
  // ★区分の名指し: 「ファミリー UI に載らないため省かれてはならない」技を含める。
  //   ★★M30-02(P4M-016)で A1(`sonic_break`)が、M30-03 で A2
  //     (`lightning_beast_light_rolling_attack`)が**載るようになった**。
  //   ★★⇒ **省かれてはならない必殺技はもう存在しない。** 残るのは必殺技以外
  //     (ここでは区分 E の投げ `german_suplex`)だけである。
  const MOVES: Move[] = [
    makeMove(1, "standing_light_punch", "normal", "立ち弱P"),
    makeMove(2, "collar_bone_breaker", "unique", "肘打ち"),
    makeMove(3, "hadoken_light", "special", "弱波動拳"),
    makeMove(4, "sonic_break", "special", "ソニックブレイク"),
    makeMove(5, "sonic_break_od", "special", "ODソニックブレイク"),
    makeMove(6, "german_suplex", "throw", "ジャーマンスープレックス"),
    makeMove(
      7,
      "lightning_beast_light_rolling_attack",
      "special",
      "[エレキ]弱ローリングアタック",
    ),
  ];

  function renderBuilder() {
    return render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={MOVES}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
  }

  function optionLabels(): string[] {
    const select = screen.getByTestId("recipe-move-select") as HTMLSelectElement;
    return Array.from(select.options).map((o) => o.textContent ?? "");
  }

  it("★既定は OFF である(全件が並ぶ)", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    const toggle = screen.getByTestId(
      "recipe-omit-surfaced-toggle",
    ) as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    for (const name of MOVES.map((m) => m.nameJa as string)) {
      expect(optionLabels()).toContain(name);
    }
  });

  it("★★ON にするとボタンで押せる技だけが省かれ、押せない技は残る", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    await user.click(screen.getByTestId("recipe-omit-surfaced-toggle"));
    const labels = optionLabels();
    // 省かれる側(コントローラのいずれかの面から押せる)。
    expect(labels).not.toContain("立ち弱P"); // 通常技タブ(段階1)
    expect(labels).not.toContain("肘打ち"); // 特殊技タブ
    expect(labels).not.toContain("弱波動拳"); // 必殺技タブ
    expect(labels).not.toContain("ODソニックブレイク"); // 必殺技タブ(OD)
    // ★★M30-02(P4M-016): 素の版も「強度なし通常版」として押せるようになった。
    expect(labels).not.toContain("ソニックブレイク");
    // ★★M30-03: A2(強度語が code の途中に在る形)も必殺技タブから押せるようになった。
    expect(labels).not.toContain("[エレキ]弱ローリングアタック");
    // ★★残る側 = 未分類タブに並ぶ集合と一致する。⇒ 入力手段が消える技は 1 件も無い。
    expect(labels).toContain("ジャーマンスープレックス"); // 共通技行の 6 code 以外の投げ
  });

  it("OFF へ戻すと全件が戻る", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    const toggle = screen.getByTestId("recipe-omit-surfaced-toggle");
    await user.click(toggle);
    expect(optionLabels()).not.toContain("立ち弱P");
    await user.click(toggle);
    expect(optionLabels()).toContain("立ち弱P");
  });
});

describe("★消えた選択を残さない(M30-01 レビュー 高-4)", () => {
  const MOVES: Move[] = [
    makeMove(1, "standing_light_punch", "normal", "立ち弱P"),
    // ★★【2026-09-10 更新・M30-03】省かれない側の代表を差し替えた。
    //   M30-02 は A1 → A2 へ替えたが、その A2 も本サブで押せるようになった。
    //   ⇒ **必殺技はもう「省かれない側」の代表になれない。** 区分 E の投げを採る。
    makeMove(4, "german_suplex", "throw", "ジャーマンスープレックス"),
  ];

  it("★★ボタンで押せる技を選んだ後にトグルを ON にすると、［追加］が積めなくなる", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={MOVES}
        movesLoading={false}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByTestId("recipe-pulldown-toggle"));

    const select = screen.getByTestId("recipe-move-select") as HTMLSelectElement;
    await user.selectOptions(select, "1");
    const add = screen.getByRole("button", { name: "追加" });
    expect(add.hasAttribute("disabled")).toBe(false);

    await user.click(screen.getByTestId("recipe-omit-surfaced-toggle"));

    expect(select.value).toBe("");
    expect(add.hasAttribute("disabled")).toBe(true);
    await user.click(add);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("★省かれない技を選んでいるときは選択が残る", async () => {
    const user = userEvent.setup();
    render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={MOVES}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    await user.click(screen.getByTestId("recipe-pulldown-toggle"));
    const select = screen.getByTestId("recipe-move-select") as HTMLSelectElement;
    await user.selectOptions(select, "4");
    await user.click(screen.getByTestId("recipe-omit-surfaced-toggle"));
    expect(select.value).toBe("4");
  });
});

describe("★★M30-02(SD-020): 全技一覧の補足欄の OD 強度組合せ", () => {
  // ★★本 describe は「もう片面」である —— ダイアログ側は
  //   ModifiersEditor.test.tsx が見ている。片面だけのテストだと、
  //   もう片面の退行が緑のまま通る(followup `sd-020-od-variants-two-surfaces`)。
  const MOVES = [
    makeMove(1, "crouching_light_punch", "normal", "しゃがみ弱P"),
    makeMove(2, "hadoken_od", "special", "OD波動拳"),
  ];

  function renderBuilder(onChange = vi.fn()) {
    render(
      <RecipeBuilder
        characterId={1}
        steps={[]}
        moves={MOVES}
        movesLoading={false}
        onChange={onChange}
      />,
    );
    return onChange;
  }

  /** 技を選んでから OD 節を開く。★節は技を選ぶまで存在しない。 */
  async function selectAndOpen(
    user: ReturnType<typeof userEvent.setup>,
    value: string,
  ) {
    await expandPulldown(user);
    await user.selectOptions(screen.getByTestId("recipe-move-select"), value);
    await user.click(screen.getByRole("button", { name: /OD 強度組合せ/ }));
  }

  const odLm = () =>
    screen.getByText("OD(弱中)").closest("label")?.querySelector("input");

  it("★★技を選んでいないときは節ごと出ない(2026-09-09 開発者判断)", async () => {
    // ★着手時点は「常に節を出して中身を disabled」だった。⇒ 出さない形へ変えた。
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    expect(screen.queryByTestId("recipe-od-variant-section-inline")).toBeNull();
  });

  it("★★しゃがみ弱P でも節ごと出ない(着手時点はここで OD 組を付けられた)", async () => {
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    await user.selectOptions(screen.getByTestId("recipe-move-select"), "1");
    expect(screen.queryByTestId("recipe-od-variant-section-inline")).toBeNull();
  });

  it("★対照: OD 技を選ぶと節が現れる。★ただし既定は畳まれている", async () => {
    // ★★この対照が無いと「常に出さない」でも上 2 件は緑になる。
    const user = userEvent.setup();
    renderBuilder();
    await expandPulldown(user);
    await user.selectOptions(screen.getByTestId("recipe-move-select"), "2");
    expect(screen.getByTestId("recipe-od-variant-section-inline")).toBeTruthy();
    expect(screen.queryByText("OD(弱中)")).toBeNull();
  });

  it("★OD波動拳では選べて、追加したステップの flags に載る", async () => {
    const user = userEvent.setup();
    const onChange = renderBuilder();
    await selectAndOpen(user, "2");
    const cb = odLm();
    expect(cb).toHaveProperty("disabled", false);
    await user.click(cb as HTMLInputElement);
    await user.click(screen.getByTestId("recipe-add-step"));
    const [steps] = onChange.mock.calls.at(-1) as [
      Array<{ moveId?: number; modifiers?: { flags?: string[] } }>,
    ];
    expect(steps[0].moveId).toBe(2);
    expect(steps[0].modifiers?.flags).toEqual(["od_lm"]);
  });

  it("★★OD 技で選んでから通常技へ変えて追加しても、OD 組は載らない(レビュー 高-3)", async () => {
    // ★値が入っている間は節が残る(外せるようにするため)。⇒ 抑止は追加時に効く。
    const user = userEvent.setup();
    const onChange = renderBuilder();
    await selectAndOpen(user, "2");
    await user.click(odLm() as HTMLInputElement);
    await user.selectOptions(screen.getByTestId("recipe-move-select"), "1");
    // ★★非適用へ変えても、値が入っているので節は残っている(消えて外せなくなる状態を作らない)。
    expect(screen.getByTestId("recipe-od-variant-section-inline")).toBeTruthy();
    await user.click(screen.getByTestId("recipe-add-step"));
    const [steps] = onChange.mock.calls.at(-1) as [
      Array<{ moveId?: number; modifiers?: { flags?: string[] } }>,
    ];
    expect(steps[0].moveId).toBe(1);
    expect(steps[0].modifiers?.flags).toBeUndefined();
  });

  it("★対照: 常時出す群の flag は通常技でもそのまま載る(全部を濾していない)", async () => {
    const user = userEvent.setup();
    const onChange = renderBuilder();
    await expandPulldown(user);
    await user.selectOptions(screen.getByTestId("recipe-move-select"), "1");
    await user.click(
      screen.getByText("目押し").closest("label")?.querySelector("input") as HTMLInputElement,
    );
    await user.click(screen.getByTestId("recipe-add-step"));
    const [steps] = onChange.mock.calls.at(-1) as [
      Array<{ modifiers?: { flags?: string[] } }>,
    ];
    expect(steps[0].modifiers?.flags).toEqual(["link"]);
  });
});

// ★★★M31-06: 隠す先を**表示面へ広げていない**ことの陽性対照。
//
//   ★★★開発者の逐語(2026-09-10)＝「なお `setup_only` の技が始動技になることはあるので、
//     一覧や詳細では出すことは記録をお願いします」。
//   ⇒ 入力面から外した技が既存レシピの表示からも消えると、**その技を使ったコンボが
//     一覧で読めなくなる。** 保存済みのコンボが壊れて見える形の事故である(指示書 §0.2)。
//
//   ★★一覧・詳細・比較は `moves` を 1 度も引かない —— RecipeText がサーバ組み立て済みの
//     `recipe_cache` 由来文字列を割るだけである(recipeDisplay.ts の逐語注記)。
//     ⇒ 入力面の母集団を絞っても**届く経路が構造上存在しない**。
//   ★★★したがってコードで測れるのは**エディタ側の既存ステップ**である ——
//     こちらは movesById / formatRecipeLine で `moves` を引くため、
//     もし母集団を上流で絞ってしまえば技名が `#<id>` へ退行する。
describe("★★RecipeBuilder — setup_only の既存ステップは表示・再編集できる(M31-06)", () => {
  const SETUP_ONLY_MOVE: Move = {
    ...makeMove(777, "su_trap_light", "special", "弱トラップ"),
    setupOnly: true,
  };

  it("★既存ステップの技名が表示される(#id へ退行しない)", () => {
    render(
      <RecipeBuilder
        characterId={1}
        steps={[{ stepOrder: 1, moveId: 777 }]}
        moves={[SETUP_ONLY_MOVE]}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    const list = screen.getByTestId("recipe-step-list");
    expect(list.textContent).toContain("弱トラップ");
    expect(list.textContent).not.toContain("#777");
  });

  it("★1 行プレビュー(formatRecipeLine)にも技名で出る", () => {
    render(
      <RecipeBuilder
        characterId={1}
        steps={[{ stepOrder: 1, moveId: 777 }]}
        moves={[SETUP_ONLY_MOVE]}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    expect(
      screen.getByTestId("combo-editor-recipe-summary").textContent,
    ).toContain("弱トラップ");
  });

  it("★★対照: 同じ技は入力面(全技プルダウン)からは外れている", () => {
    // ★★これが無いと、上の 2 本は「そもそも除外が効いていない」でも緑になる。
    //   ⇒ 表示に出ることと入力面から外れることを、同じ技で対にして測る。
    render(
      <RecipeBuilder
        characterId={1}
        steps={[{ stepOrder: 1, moveId: 777 }]}
        moves={[SETUP_ONLY_MOVE]}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId("recipe-pulldown-toggle"));
    const select = screen.getByTestId("recipe-move-select") as HTMLSelectElement;
    const optionTexts = Array.from(select.options).map((o) => o.textContent);
    expect(optionTexts.join("|")).not.toContain("弱トラップ");
  });
});


// ============================================================================
// M37-02 / B12: レシピのサマリ行（2026-09-13 開発者選択＝トグルで展開 ＋ sticky）。
//
// ★★この行は `B09`「レシピが見えたまま入力できる」の担保でもある。
//   `CollapsibleFieldset` が summary を開閉に関わらず常時描くため、仮想コントローラの
//   真上に必ず在り、`sticky` で操作中も視界に残る。
// ============================================================================
describe("M37-02 B12: レシピサマリの全文表示", () => {
  const MOVES = [
    makeMove(1, "crouching_medium_kick", "normal", "中足"),
    makeMove(2, "hadoken_medium", "special", "波動拳"),
  ];

  function renderSummary(steps: Array<{ stepOrder: number; moveId: number }>) {
    return render(
      <RecipeBuilder
        characterId={1}
        steps={steps}
        moves={MOVES}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
  }

  const TWO_STEPS = [
    { stepOrder: 1, moveId: 1 },
    { stepOrder: 2, moveId: 2 },
  ];

  it("★既定は 1 行（truncate）である", () => {
    renderSummary(TWO_STEPS);
    const summary = screen.getByTestId("combo-editor-recipe-summary");
    expect(summary.className).toContain("truncate");
  });

  it("★★明示操作で縦へ展開する（`...` で要約されない）", async () => {
    const user = userEvent.setup();
    renderSummary(TWO_STEPS);

    await user.click(screen.getByTestId("combo-editor-recipe-summary-toggle"));

    const summary = screen.getByTestId("combo-editor-recipe-summary");
    expect(summary.className).not.toContain("truncate");
    expect(summary.className).toContain("whitespace-pre-wrap");
  });

  it("★展開しても上限を持つ（sticky バーが縦を食い返さない）", async () => {
    const user = userEvent.setup();
    renderSummary(TWO_STEPS);

    await user.click(screen.getByTestId("combo-editor-recipe-summary-toggle"));

    const summary = screen.getByTestId("combo-editor-recipe-summary");
    expect(summary.className).toContain("max-h-[4.5rem]");
    expect(summary.className).toContain("overflow-y-auto");
  });

  it("★★textContent は変えていない（既存の床を書き換えていないことの対照）", () => {
    renderSummary(TWO_STEPS);
    expect(
      screen.getByTestId("combo-editor-recipe-summary").textContent,
    ).toBe("中足 > 波動拳");
  });

  it("★レシピが空ならトグルを出さない", () => {
    renderSummary([]);
    expect(screen.getByTestId("combo-editor-recipe-summary")).toBeTruthy();
    expect(
      screen.queryByTestId("combo-editor-recipe-summary-toggle"),
    ).toBeNull();
  });
});

// ★M44-04 追補(2026-09-23 開発者の実機確認): ステップ一覧は技名の横に既定のプリセットの表記を添え、
//   上部のレシピ行は表記だけで出す。★既定が公式表記なら従来どおり(表記を取得しない)。
describe("M44-04 追補: ステップ一覧と上部のレシピ行のプリセット表記", () => {
  const MOVES_A: Move[] = [
    makeMove(30, "hadoken_heavy", "special", "強波動拳"),
    makeMove(160, "high_double_strike", "target_combo", "上段二連撃"),
  ];
  const STEPS = [
    { stepOrder: 1, moveId: 30 },
    { stepOrder: 2, moveId: 160 },
  ];

  function renderWithPreset(presetId: number) {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
    });
    qc.setQueryData(["command-index", 1], { characterId: 1, entries: {} });
    qc.setQueryData(queryKeys.config(), { defaults: { characterId: 1, presetId } });
    qc.setQueryData(queryKeys.presets.all(), [
      { id: 1, code: "official_ja_move", name: "公式", isBuiltin: true },
      { id: 3, code: "numeric", name: "ナンバリング記法", isBuiltin: true },
    ]);
    // ★上段二連撃(160)には表記を置かない(実データでも TC は表記が無い技が多い)。
    qc.setQueryData(queryKeys.presets.aliases(3, 1, undefined), [
      { moveId: 30, moveCode: "hadoken_heavy", moveCategory: "special", characterId: 1, aliasText: "236HP" },
    ]);
    return rtlRender(
      <QueryClientProvider client={qc}>
        <RecipeBuilder
          characterId={1}
          steps={STEPS}
          moves={MOVES_A}
          movesLoading={false}
          onChange={vi.fn()}
        />
      </QueryClientProvider>,
    );
  }

  it("既定が numeric なら、ステップ一覧は技名の横に表記を添え、表記の無い技は技名だけ", () => {
    renderWithPreset(3);
    const rows = screen.getByTestId("recipe-step-list").querySelectorAll("li");
    expect(rows[0].textContent).toContain("強波動拳");
    expect(rows[0].querySelector('[data-testid="recipe-step-preset-alias"]')?.textContent).toBe("236HP");
    expect(rows[1].textContent).toContain("上段二連撃");
    expect(rows[1].querySelector('[data-testid="recipe-step-preset-alias"]')).toBeNull();
  });

  it("既定が numeric なら、上部のレシピ行は表記だけ(無い技は技名)", () => {
    renderWithPreset(3);
    expect(screen.getByTestId("combo-editor-recipe-summary").textContent).toBe("236HP > 上段二連撃");
  });

  it("既定が公式表記なら、ステップ一覧・上部のレシピ行とも従来どおり", () => {
    renderWithPreset(1);
    expect(screen.queryAllByTestId("recipe-step-preset-alias")).toHaveLength(0);
    expect(screen.getByTestId("combo-editor-recipe-summary").textContent).toBe("強波動拳 > 上段二連撃");
  });
});

// ★★M43-11: 技の一覧の技変更(技の訂正)・補足のボタン。
describe("RecipeBuilder — 技変更・補足のボタン(M43-11)", () => {
  const MOVES: Move[] = [
    makeMove(1, "standing_light_punch", "normal", "立ち弱P"),
    makeMove(2, "crouching_medium_kick", "normal", "しゃがみ中K"),
    makeMove(3, "standing_heavy_punch", "normal", "立ち強P"),
  ];

  // ★親が onChange の値で steps を差し替える形(ComboEditor の setSteps と同じ)。
  function Harness({ initial, spy }: { initial: Step[]; spy: (next: Step[]) => void }) {
    const [steps, setSteps] = useState(initial);
    return (
      <RecipeBuilder
        characterId={1}
        steps={steps}
        moves={MOVES}
        movesLoading={false}
        onChange={(next) => {
          spy(next);
          setSteps(next);
        }}
      />
    );
  }

  const rowTexts = () =>
    screen.getAllByTestId("step-list-row").map((li) => li.textContent ?? "");

  it("★★技変更中に全技一覧から追加すると、選んだ行が置き換わり位置は変わらない(補足は消える)", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(
      <Harness
        initial={[
          { stepOrder: 1, moveId: 1 },
          { stepOrder: 2, moveId: 2, modifiers: { flags: ["just"], notes: "メモ" } },
        ]}
        spy={spy}
      />,
    );
    await user.click(screen.getAllByTestId("step-list-replace")[1]);
    expect(screen.getAllByTestId("step-list-row")[1].getAttribute("data-replacing")).toBe("true");
    expect(screen.getByTestId("step-list-replace-banner").textContent).toContain("2 番目");

    await expandPulldown(user);
    await user.selectOptions(screen.getByTestId("recipe-move-select"), "3");
    await user.click(screen.getByTestId("recipe-add-step"));

    expect(spy).toHaveBeenLastCalledWith([
      { stepOrder: 1, moveId: 1 },
      { stepOrder: 2, moveId: 3, modifiers: undefined },
    ]);
    expect(rowTexts()[1]).toContain("立ち強P");
    expect(screen.queryByTestId("step-list-replace-banner")).toBeNull();
  });

  it("取り消しは 3 つ(やめる ・同じ行をもう一度 ・Esc)", async () => {
    const user = userEvent.setup();
    render(<Harness initial={[{ stepOrder: 1, moveId: 1 }]} spy={vi.fn()} />);
    const replace = () => screen.getByTestId("step-list-replace");

    await user.click(replace());
    await user.click(screen.getByTestId("step-list-replace-cancel"));
    expect(screen.queryByTestId("step-list-replace-banner")).toBeNull();

    await user.click(replace());
    expect(replace().getAttribute("aria-pressed")).toBe("true");
    await user.click(replace());
    expect(screen.queryByTestId("step-list-replace-banner")).toBeNull();

    await user.click(replace());
    await user.keyboard("{Escape}");
    expect(screen.queryByTestId("step-list-replace-banner")).toBeNull();
  });

  it("↑↓ は moveItem を通り、端では押せない", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(
      <Harness
        initial={[
          { stepOrder: 1, moveId: 1 },
          { stepOrder: 2, moveId: 2 },
          { stepOrder: 3, moveId: 3 },
        ]}
        spy={spy}
      />,
    );
    const ups = screen.getAllByRole("button", { name: "上へ" });
    const downs = screen.getAllByRole("button", { name: "下へ" });
    expect((ups[0] as HTMLButtonElement).disabled).toBe(true);
    expect((downs[2] as HTMLButtonElement).disabled).toBe(true);
    await user.click(downs[0]);
    expect(spy).toHaveBeenLastCalledWith([
      { stepOrder: 1, moveId: 2 },
      { stepOrder: 2, moveId: 1 },
      { stepOrder: 3, moveId: 3 },
    ]);
  });

  it("補足のボタンは「補足」と読め(技の訂正に見せない)、押すと補足のダイアログが開く", async () => {
    const user = userEvent.setup();
    render(<Harness initial={[{ stepOrder: 1, moveId: 1 }]} spy={vi.fn()} />);
    const button = screen.getByTestId("step-list-modifiers");
    expect(button.textContent).toBe("補足");
    expect(button.getAttribute("aria-label")).toBe("補足を編集");
    expect(screen.queryByRole("button", { name: "編集" })).toBeNull();
    await user.click(button);
    expect(screen.getByTestId("modifier-flags-dialog")).toBeTruthy();
  });

  it("技変更のボタンは「技変更」と読める(2026-10-18 に「入れ替え」から改名)", () => {
    render(
      <Harness
        initial={[
          { stepOrder: 1, moveId: 1 },
          { stepOrder: 2, moveId: 2 },
        ]}
        spy={vi.fn()}
      />,
    );
    const buttons = screen.getAllByTestId("step-list-replace");
    expect(buttons[1].textContent).toBe("技変更");
    expect(buttons[1].getAttribute("aria-label")).toBe("2 番目の技を変更");
    fireEvent.click(buttons[1]);
    expect(screen.getByTestId("step-list-replace-banner").textContent).toContain(
      "2 番目の技を変更中",
    );
  });

  it("各行の左端に並べ替えのつまみがある", () => {
    render(
      <Harness
        initial={[
          { stepOrder: 1, moveId: 1 },
          { stepOrder: 2, moveId: 2 },
        ]}
        spy={vi.fn()}
      />,
    );
    const handles = screen.getAllByTestId("step-list-drag-handle");
    expect(handles).toHaveLength(2);
    expect(handles[1].getAttribute("aria-label")).toBe("2 番目をドラッグで並べ替え");
  });
});

describe("★M43-13: 先頭の固定の手(確定反撃サーチから新規登録したとき)", () => {
  const moves = [
    makeMove(10, "dash_forward", "system", "前ステップ"),
    makeMove(20, "crouching_medium_kick", "normal", "しゃがみ中K"),
    makeMove(30, "standing_light_punch", "normal", "立ち弱P"),
  ];
  const initialSteps: Step[] = [
    { stepOrder: 1, moveId: 10 },
    { stepOrder: 2, moveId: 20 },
    { stepOrder: 3, moveId: 30 },
  ];

  function Harness({ lockedCount }: { lockedCount?: number }) {
    const [steps, setSteps] = useState<Step[]>(initialSteps);
    return (
      <>
        <RecipeBuilder
          characterId={1}
          steps={steps}
          moves={moves}
          movesLoading={false}
          onChange={setSteps}
          lockedCount={lockedCount}
        />
        <output data-testid="ids">{steps.map((s) => s.moveId).join(",")}</output>
      </>
    );
  }

  const rows = () => screen.getAllByTestId("step-list-row");

  it("★固定の行は鍵の印を出し、つまみ ・技変更 ・削除を出さず、↑↓ を押せない(補足は押せる)", () => {
    render(<Harness lockedCount={2} />);
    const [r0, r1, r2] = rows();
    for (const r of [r0, r1]) {
      expect(r.getAttribute("data-locked")).toBe("true");
      expect(r.querySelector('[data-testid="step-list-locked"]')).not.toBeNull();
      expect(r.querySelector('[data-testid="step-list-drag-handle"]')).toBeNull();
      expect(r.querySelector('[data-testid="step-list-replace"]')).toBeNull();
      expect(r.querySelector('button[aria-label="削除"]')).toBeNull();
      expect(r.querySelector('[data-testid="step-list-modifiers"]')).not.toBeNull();
      expect((r.querySelector('button[aria-label="上へ"]') as HTMLButtonElement | null)?.disabled ?? true).toBe(true);
    }
    // ★固定の手の直後の行は ↑ を押せない(固定の手の前へ入れない)。削除 ・技変更はできる。
    expect(r2.getAttribute("data-locked")).toBeNull();
    expect((r2.querySelector('button[aria-label="上へ"]') as HTMLButtonElement).disabled).toBe(true);
    expect(r2.querySelector('[data-testid="step-list-drag-handle"]')).not.toBeNull();
    expect(r2.querySelector('[data-testid="step-list-replace"]')).not.toBeNull();
    expect(screen.getByTestId("recipe-locked-lead-notice")).toBeTruthy();
  });

  it("固定の手の後ろの行は消せる", () => {
    render(<Harness lockedCount={2} />);
    const del = rows()[2].querySelector('button[aria-label="削除"]') as HTMLButtonElement;
    fireEvent.click(del);
    expect(screen.getByTestId("ids").textContent).toBe("10,20");
  });

  it("lockedCount を渡さなければ今までどおり(先頭も消せる ・鍵の印も説明も出ない)", () => {
    render(<Harness />);
    expect(screen.queryByTestId("step-list-locked")).toBeNull();
    expect(screen.queryByTestId("recipe-locked-lead-notice")).toBeNull();
    const del = rows()[0].querySelector('button[aria-label="削除"]') as HTMLButtonElement;
    fireEvent.click(del);
    expect(screen.getByTestId("ids").textContent).toBe("20,30");
  });
});

// ============================================================================
// M51-02a(B): レシピ入力の文言は言語に従う。★ja の期待は移す前の文言そのまま。
// ★仮想コントローラ(別の担当)の中身は見ない。本部品が自分で描く語だけを見る。
// ============================================================================
describe("RecipeBuilder の言語(M51-02a)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  const JAPANESE = /[ぁ-んァ-ヶ一-龠]/;
  const steps: Step[] = [{ stepOrder: 1, moveId: 1 } as Step];
  const moves = [makeMove(1, "5lp", "normal", "立ち弱P")];

  async function renderOpen(withSteps: boolean) {
    const user = userEvent.setup();
    render(
      <RecipeBuilder
        characterId={1}
        steps={withSteps ? steps : []}
        moves={withSteps ? moves : []}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    return user;
  }

  /** 本部品が自分で描く語(仮想コントローラ・技名を除く)。 */
  function ownTexts(): string[] {
    const toggle = screen.getByTestId("recipe-pulldown-toggle");
    const filter = screen.getByTestId("recipe-category-filter");
    const select = screen.getByTestId("recipe-move-select");
    return [
      toggle.textContent ?? "",
      toggle.nextElementSibling?.textContent ?? "",
      filter.parentElement?.firstChild?.textContent ?? "",
      filter.querySelector('option[value="all"]')?.textContent ?? "",
      select.querySelector('option[value=""]')?.textContent ?? "",
      screen.getByTestId("modifier-flags-inline").firstElementChild?.textContent ?? "",
      screen.getByTestId("recipe-add-step").textContent ?? "",
      (document.querySelector("input[maxlength='200']") as HTMLInputElement).placeholder,
    ];
  }

  it("ja: 移す前の文言", async () => {
    await i18n.changeLanguage("ja");
    const user = await renderOpen(false);
    expect(screen.getByTestId("combo-editor-recipe-summary").textContent).toBe("（レシピなし）");
    expect(screen.getByTestId("combo-recipe-steps-empty").textContent).toBe(
      "まだステップがありません。技を選んで追加してください。",
    );
    expect(screen.getByTestId("recipe-pulldown-toggle").textContent).toBe("▶ 全技一覧から選ぶ");
    await expandPulldown(user);
    expect(screen.getAllByText("レシピ").length).toBeGreaterThan(0);
    expect(ownTexts()).toEqual([
      "▼ 全技一覧を閉じる",
      "ボタンで入れられない細かい技名はこちら",
      "区分で絞り込み:",
      "すべて",
      "技・ドライブラッシュを選択",
      "補足:",
      "追加",
      "ステップメモ(任意)",
    ]);
    const input = screen.getByPlaceholderText("ステップメモ(任意)");
    fireEvent.change(input, { target: { value: "a".repeat(51) } });
    expect(screen.getByText("51 文字 — 50文字超です")).toBeTruthy();
  });

  it("ja: 要約の開閉ボタンは移す前の文言", async () => {
    await i18n.changeLanguage("ja");
    const user = await renderOpen(true);
    const toggle = screen.getByTestId("combo-editor-recipe-summary-toggle");
    expect(toggle.textContent).toBe("全文");
    await user.click(toggle);
    expect(toggle.textContent).toBe("1 行");
  });

  it("en: 英語になる", async () => {
    await i18n.changeLanguage("en");
    const user = await renderOpen(false);
    expect(screen.getByTestId("combo-editor-recipe-summary").textContent).not.toMatch(JAPANESE);
    expect(screen.getByTestId("combo-recipe-steps-empty").textContent).not.toMatch(JAPANESE);
    expect(screen.queryByText("レシピ")).toBeNull();
    expect(screen.getAllByText("Recipe").length).toBeGreaterThan(0);
    await expandPulldown(user);
    for (const text of ownTexts()) expect(text, text).not.toMatch(JAPANESE);
    const input = document.querySelector("input[maxlength='200']") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "a".repeat(51) } });
    expect(input.nextElementSibling?.textContent).not.toMatch(JAPANESE);
    expect(input.nextElementSibling?.textContent).toContain("51");
  });

  it("en: 要約の開閉ボタンが英語になる", async () => {
    await i18n.changeLanguage("en");
    const user = await renderOpen(true);
    const toggle = screen.getByTestId("combo-editor-recipe-summary-toggle");
    expect(toggle.textContent).not.toMatch(JAPANESE);
    await user.click(toggle);
    expect(toggle.textContent).not.toMatch(JAPANESE);
  });
});

// ★M57-02(VAL-C23): 200 手に達したら 201 手目は足せず、上限に達したことを短く出す(§9.4-3)。
describe("RecipeBuilder のステップ数の上限(M57-02)", () => {
  const filled = (n: number): Step[] =>
    Array.from({ length: n }, (_, i) => ({ stepOrder: i + 1, moveId: 1 }));

  it("200 手では上限の表示が出て、全技一覧の［追加］を押せない", async () => {
    const user = userEvent.setup();
    render(
      <RecipeBuilder
        characterId={1}
        steps={filled(200)}
        moves={[makeMove(1, "5lp", "normal", "立ち弱P")]}
        movesLoading={false}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByTestId("recipe-step-limit").textContent).toBe(
      "ステップは 200 手までです。これ以上は足せません",
    );
    await expandPulldown(user);
    expect((screen.getByTestId("recipe-add-step") as HTMLButtonElement).disabled).toBe(true);
  });

  it("199 手では上限の表示が無い", () => {
    render(
      <RecipeBuilder characterId={1} steps={filled(199)} moves={[]} movesLoading={false} onChange={vi.fn()} />,
    );
    expect(screen.queryByTestId("recipe-step-limit")).toBeNull();
  });
});

// ★★M58-02(§4.1 ・§4.3): `"panel"`(専用画面)は 2 段の口を通り、左＝盤 ／ 右＝ステップの一覧。
//   `"dialog"`(一覧のその場の編集＝M56-06)は 2 段の口を通らない(今の形のまま)。
//   ★幅で 2 段になるか縦のままかは CSS(`lg:`)の役目であり jsdom では測れない ⇒ E2E(m58-02)が見る。
describe("RecipeBuilder の 2 段(M58-02)", () => {
  const twoSteps: Step[] = [
    { stepOrder: 1, moveId: 1 },
    { stepOrder: 2, moveId: 2 },
  ];
  const moves = [makeMove(1, "5lp", "normal", "立ち弱P"), makeMove(2, "5mp", "normal", "立ち中P")];

  it("panel: 盤(仮想コントローラ ・全技一覧 ・置き換えの帯)が左、補足の説明と一覧が右の段に入る", () => {
    render(
      <RecipeBuilder characterId={1} steps={twoSteps} moves={moves} movesLoading={false} onChange={vi.fn()} />,
    );
    const layout = screen.getByTestId("recipe-split-layout");
    expect(layout.className).toContain("lg:grid");
    expect(layout.className).toContain("lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]");
    const board = screen.getByTestId("recipe-split-board");
    const right = screen.getByTestId("recipe-split-steps");
    expect(board.contains(screen.getByTestId("recipe-controller-root"))).toBe(true);
    expect(board.contains(screen.getByTestId("recipe-pulldown-toggle"))).toBe(true);
    expect(right.contains(screen.getByTestId("recipe-step-list"))).toBe(true);
    expect(right.textContent).toContain(jaLabel("comboEditor.stepList.modifiersHelpHeading"));
    // ★DOM の順は「盤 → 一覧」のまま(1024 未満は今の縦と同じ順)。
    expect(board.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // ★右の段は sticky ＋ 段の中でスクロール(§9.4-2)。
    expect(right.className).toContain("lg:sticky");
    expect(right.className).toContain("lg:overflow-y-auto");
  });

  it("panel: 空のときの文も右の段に出る", () => {
    render(<RecipeBuilder characterId={1} steps={[]} moves={moves} movesLoading={false} onChange={vi.fn()} />);
    expect(
      screen.getByTestId("recipe-split-steps").contains(screen.getByTestId("combo-recipe-steps-empty")),
    ).toBe(true);
  });

  it("panel: ステップの行は lg でも折り返す(技名 1 行目 ・操作 2 行目＝幅 390 と同じ規則)", () => {
    render(
      <RecipeBuilder characterId={1} steps={twoSteps} moves={moves} movesLoading={false} onChange={vi.fn()} />,
    );
    for (const row of screen.getAllByTestId("step-list-row")) {
      expect(row.className).toContain("lg:flex-wrap");
    }
  });

  it("★dialog(その場の編集): 2 段の口を通らず、盤は出さず、行も lg で折り返さない(M56-06 の形のまま)", () => {
    render(
      <RecipeBuilder
        characterId={1}
        steps={twoSteps}
        moves={moves}
        movesLoading={false}
        onChange={vi.fn()}
        boardPresentation="dialog"
      />,
    );
    expect(screen.queryByTestId("recipe-split-layout")).toBeNull();
    expect(screen.queryByTestId("recipe-controller-root")).toBeNull();
    expect(screen.getByTestId("recipe-board-open")).toBeTruthy();
    for (const row of screen.getAllByTestId("step-list-row")) {
      expect(row.className).not.toContain("lg:flex-wrap");
    }
  });
});
