import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import "@/lib/i18n";
import { Table, TableBody } from "@/components/ui/table";
import {
  DEFAULT_COLUMN_VISIBILITY,
  LIST_RECIPE_FULL_VIEW_DEFAULT,
} from "@/constants/combo-list";
import type { ComboDetail, ComboSummary } from "../types";
import { __resetRecipeFullViewForTest } from "./useRecipeFullView";

// ★★本テストは指示書 §5.1 の「全文表示モードのトグルが 5 面で同じ値を見ていること」を
//   固定する。チェックリスト 1-2 / 5-3 を守る唯一の機械的な網であり、
//   破壊確認 2(5 面が見る値を面ごとに分ける)が赤くなる経路そのものである。
//
// ★5 面を「本物のコンポーネントとして」同一ツリーへ並べる。部品を作り直して並べても
//   「実装が共有しているか」は分からないためである。
//
// ★★【M24-07 で是正】旧記述「4 面」は失効していた——マイコンボが漏れていた。
//   マイコンボは一覧と同じ表部品(ComboTableRow)を使うが、面としては自前のトグルを
//   置いている(MyComboPage)。⇒ 「同じ行部品を 2 回並べる」だけでは 5 面目の観測に
//   ならないため、surface-mycombo には自前のトグルを添えて「2 つ目のトグルから
//   押しても 5 面すべてへ伝わる」ことを主張させている。

vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacters: () => ({
    data: [{ id: 1, gameId: 1, code: "ryu", nameJa: "リュウ", nameEn: "Ryu" }],
  }),
  useCharacterName: () => "リュウ",
  DEFAULT_GAME_ID: 1,
}));

vi.mock("@/features/config/useConfig", () => ({
  useConfig: () => ({ data: { defaults: { characterId: 1 } } }),
}));

vi.mock("@/features/preset/api", () => ({
  usePresets: () => ({ data: [{ id: 1, code: "official_ja_move", name: "公式日本語" }] }),
}));

vi.mock("@/features/mycombo/components/CharacterSelector", () => ({
  default: () => <span data-testid="mock-character-selector">キャラ選択</span>,
}));

vi.mock("../api", () => ({
  useCombos: () => ({
    data: { items: [modalCombo], count: 1 },
    isLoading: false,
    isError: false,
  }),
  useComboRecipe: () => ({
    data: { text: RECIPE },
    isLoading: false,
    isError: false,
    error: null,
  }),
}));

const RECIPE = "ジャンプ強K > 立ち中P > 中昇龍拳";

const modalCombo = {
  id: 9,
  characterId: 1,
  isDraft: false,
  damage: 100,
  starterMoveCode: "5LP",
  defaultRecipe: RECIPE,
  stepCount: 3,
  version: 1,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  tags: [],
} as unknown as ComboSummary;

const listCombo = { ...modalCombo, id: 7 } as ComboSummary;
const compareCombo = {
  ...modalCombo,
  id: 8,
  position: "mid_screen",
  hitType: "normal",
  okiOptions: [],
  tags: [],
} as unknown as ComboDetail;

// import は vi.mock のあとに評価させる(モック対象を先に差し替える)。
import ComboTableRow from "../components/ComboTableRow";
import ComboDetailRecipe from "../components/ComboDetailRecipe";
import CompareTable from "../components/CompareTable";
import AddComboToCompareModal from "../components/AddComboToCompareModal";
import RecipeViewToggle from "../components/RecipeViewToggle";

/**
 * 5 面 + ページ側トグル 2 つ(一覧・マイコンボ)を同じツリーへ並べる。
 *
 * ★M44-02(CHANGE-239 c): 一覧・マイコンボの面の既定は縦表示(LIST_RECIPE_FULL_VIEW_DEFAULT)。
 *   ★実ページ(ComboListPage / MyComboPage)と同じく、トグルと行の両方へ同じ値を渡す。
 */
function AllSurfaces() {
  return (
    <div>
      <RecipeViewToggle surfaceDefault={LIST_RECIPE_FULL_VIEW_DEFAULT} />

      <div data-testid="surface-list">
        <Table>
          <TableBody>
            <ComboTableRow
              combo={listCombo}
              expanded={false}
              canExpand={false}
              onToggleExpand={vi.fn()}
              onDelete={vi.fn()}
              visibility={DEFAULT_COLUMN_VISIBILITY}
              recipeSurfaceDefault={LIST_RECIPE_FULL_VIEW_DEFAULT}
            />
          </TableBody>
        </Table>
      </div>

      {/* ★マイコンボは一覧と同じ ComboTableRow を使うが、トグルは自前で置く。 */}
      <div data-testid="surface-mycombo">
        <RecipeViewToggle surfaceDefault={LIST_RECIPE_FULL_VIEW_DEFAULT} />
        <Table>
          <TableBody>
            <ComboTableRow
              combo={listCombo}
              expanded={false}
              canExpand={false}
              onToggleExpand={vi.fn()}
              onDelete={vi.fn()}
              visibility={DEFAULT_COLUMN_VISIBILITY}
              recipeSurfaceDefault={LIST_RECIPE_FULL_VIEW_DEFAULT}
            />
          </TableBody>
        </Table>
      </div>

      <div data-testid="surface-detail">
        <ComboDetailRecipe comboId={8} />
      </div>

      <div data-testid="surface-compare">
        <CompareTable
          combos={[compareCombo]}
          errors={[null]}
          loadings={[false]}
          ids={[8]}
          onRemove={vi.fn()}
        />
      </div>

      <div data-testid="surface-modal">
        <AddComboToCompareModal
          open={true}
          currentIds={[]}
          onAdd={vi.fn()}
          onOpenChange={vi.fn()}
        />
      </div>
    </div>
  );
}

function renderAll() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false}>
        <AllSurfaces />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// モーダルは Radix の portal で body 直下へ出るため、面ごとの取り出しは testid ではなく
// role="dialog" 側から引く。
function recipeViewOf(
  surface: "list" | "mycombo" | "detail" | "compare" | "modal",
): string[] {
  if (surface === "modal") {
    const dialog = screen.getByRole("dialog");
    return within(dialog)
      .getAllByTestId("recipe-text")
      .map((e) => e.getAttribute("data-recipe-view") ?? "");
  }
  const root = screen.getByTestId(`surface-${surface}`);
  return within(root)
    .getAllByTestId("recipe-text")
    .map((e) => e.getAttribute("data-recipe-view") ?? "");
}

const SURFACES = ["list", "mycombo", "detail", "compare", "modal"] as const;

// ★クリックは fireEvent で行う。userEvent は pointer-events を検査するが、Radix Dialog は
//   開いているあいだ body へ pointer-events:none を置くため、ダイアログ外のトグルを
//   押せなくなる(実ブラウザではダイアログが前面にあるだけで、本質ではない)。
function clickToggle(el: HTMLElement) {
  fireEvent.click(el);
}

/** ダイアログの外(ページ側)に置かれたトグル。一覧の面のもの。 */
function pageToggle(): HTMLElement {
  return within(screen.getByTestId("surface-list").parentElement as HTMLElement)
    .getAllByTestId("recipe-view-toggle")[0];
}

/** マイコンボの面が自前で置いているトグル。 */
function myComboToggle(): HTMLElement {
  return within(screen.getByTestId("surface-mycombo")).getByTestId(
    "recipe-view-toggle",
  );
}

/** ダイアログの中に置かれたトグル。 */
function modalToggle(): HTMLElement {
  return within(screen.getByRole("dialog")).getByTestId("recipe-view-toggle");
}

describe("全文表示モードは 5 面で 1 つの値を共有する(M24-03 §4.1・E-76)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetRecipeFullViewForTest();
  });
  afterEach(() => {
    window.localStorage.clear();
    __resetRecipeFullViewForTest();
  });

  it("★5 面すべてにレシピが描かれている(前提の確認)", () => {
    renderAll();
    for (const s of SURFACES) {
      expect(recipeViewOf(s).length, `${s} にレシピが無い`).toBeGreaterThan(0);
    }
  });

  it("★★一覧のトグル(要約表示)を 1 回押すと 5 面すべてが要約表示になる", () => {
    // ★M44-02: 一覧の面の既定が縦表示になったため、一覧のトグルを押すと「要約表示」側へ倒れる。
    renderAll();
    expect(pageToggle().getAttribute("aria-pressed")).toBe("false");

    clickToggle(pageToggle());

    expect(pageToggle().getAttribute("aria-pressed")).toBe("true");
    for (const s of SURFACES) {
      expect(
        recipeViewOf(s).every((v) => v === "compact"),
        `${s} が要約表示になっていない(5 面で値を共有していない)`,
      ).toBe(true);
    }
  });

  it("★★もう一度押すと 5 面すべてが縦表示へ戻る", () => {
    renderAll();

    clickToggle(pageToggle());
    clickToggle(pageToggle());

    expect(pageToggle().getAttribute("aria-pressed")).toBe("false");
    for (const s of SURFACES) {
      expect(
        recipeViewOf(s).every((v) => v === "full"),
        `${s} が縦表示へ戻っていない`,
      ).toBe(true);
    }
  });

  it("★★面ごとの既定: 未操作のときだけ効く(一覧・マイコンボ・詳細は縦／比較・追加ダイアログは要約)", () => {
    // ★M44-02(CHANGE-239 c): 面の既定を変えたのは一覧とマイコンボだけである。
    //   詳細(縦)・比較・比較の追加ダイアログ(要約)は従来のまま(指示書 §4.3)。
    renderAll();
    for (const s of ["list", "mycombo", "detail"] as const) {
      expect(recipeViewOf(s).every((v) => v === "full"), `${s} の既定が縦でない`).toBe(true);
    }
    for (const s of ["compare", "modal"] as const) {
      expect(recipeViewOf(s).every((v) => v === "compact"), `${s} の既定が要約でない`).toBe(
        true,
      );
    }
    // ★トグルの押下状態は「要約表示か」を表す(面ごとに向きが揃っている)。
    expect(pageToggle().getAttribute("aria-pressed")).toBe("false");
    expect(modalToggle().getAttribute("aria-pressed")).toBe("true");
  });

  it("★一度切り替えたら、面ごとの既定より共有された値が優先する(トグルは 1 つ)", () => {
    renderAll();
    // 詳細は既定 true。一覧のトグルで要約表示(false)へ倒すと、詳細も要約表示へ落ちる。
    clickToggle(pageToggle());
    expect(recipeViewOf("detail").every((v) => v === "compact")).toBe(true);
  });

  it("★★マイコンボが自前で置いたトグルからでも、5 面すべてへ同時に伝わる", () => {
    // ★★M24-07 で「4 面」が失効記述だと分かった際に足した観測。マイコンボは一覧と
    //   同じ行部品を使うが、トグルは自前で置いている。⇒ 「行部品を共有しているから
    //   自動的に及ぶ」だけでは 5 面目の主張にならないため、2 つ目のトグルから押して
    //   全面へ伝わることを直接固定する。
    renderAll();

    clickToggle(myComboToggle());

    // ★M44-02: マイコンボの面の既定は縦 ⇒ 押すと要約表示へ倒れる。
    for (const s of SURFACES) {
      expect(
        recipeViewOf(s).every((v) => v === "compact"),
        `${s} へ伝わっていない(5 面で値を共有していない)`,
      ).toBe(true);
    }
  });

  it("★★比較の追加ダイアログの中で切り替えても、他の 4 面へ同時に伝わる", () => {
    // ★これが useState ではなく購読機構にした理由そのものである——/compare では
    //   比較表と追加ダイアログが同時にマウントされる。面ごとに state を持つと
    //   ダイアログ側の操作が比較表へ伝わらない(再マウントまで古い値を見る)。
    renderAll();

    clickToggle(modalToggle());

    for (const s of SURFACES) {
      expect(
        recipeViewOf(s).every((v) => v === "full"),
        `${s} へ伝わっていない(5 面で値を共有していない)`,
      ).toBe(true);
    }
  });

  it("★値は localStorage の公認キーへ保存される(台帳 #11)", () => {
    renderAll();
    clickToggle(pageToggle());
    // ★M44-02: 保存値の意味(true ＝ 縦)は変えていない(キーを版上げしない)。
    //   一覧のトグルを押すと要約表示 ⇒ 保存値は false。
    expect(window.localStorage.getItem("recipe-full-view-v1")).toBe("false");
  });

  it("★保存済みの値は次回の描画で 5 面すべてに効く(面ごとの既定を上書きする)", () => {
    window.localStorage.setItem("recipe-full-view-v1", "true");
    __resetRecipeFullViewForTest();
    renderAll();
    for (const s of SURFACES) {
      expect(recipeViewOf(s).every((v) => v === "full"), `${s} が復元されていない`).toBe(
        true,
      );
    }
  });

  it("★★保存値 false(以前に要約へ切り替えた利用者)は一覧・マイコンボでもそのまま効く(版上げしない)", () => {
    // ★M44-02: 開発者の決定＝保存キーは版上げしない。⇒ 既定の変更は未操作の利用者にだけ効く。
    window.localStorage.setItem("recipe-full-view-v1", "false");
    __resetRecipeFullViewForTest();
    renderAll();
    for (const s of SURFACES) {
      expect(recipeViewOf(s).every((v) => v === "compact"), `${s} が保存値に従っていない`).toBe(
        true,
      );
    }
  });
});
