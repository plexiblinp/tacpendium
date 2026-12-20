import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  COLUMN_DEFINITIONS,
  DEFAULT_COLUMN_VISIBILITY,
  HIT_TYPE_LABEL_KEYS,
} from "@/constants/combo-list";
import i18n from "@/lib/i18n";

import type { ComboSummary } from "../types";
import type { SetupSummary } from "@/features/setup/types";
import { useIsMobile } from "@/hooks/useIsMobile";
import ComboTable from "./ComboTable";
import { NARROW_CELL_PX } from "./ComboTableRow";

// ★M44-02: ComboTable は幅 639px 以下でカードへ切り替える(useIsMobile)。jsdom には
//   matchMedia が無いため、既定は表(false)に固定する(先例 = App.test.tsx)。
vi.mock("@/hooks/useIsMobile", () => ({
  useIsMobile: vi.fn(() => false),
}));

const baseProps = {
  combos: [],
  onDelete: vi.fn(),
  visibility: DEFAULT_COLUMN_VISIBILITY,
};

function renderComboTable(props: Partial<React.ComponentProps<typeof ComboTable>> = {}) {
  return render(
    <MemoryRouter useTransitions={false}>
      <ComboTable {...baseProps} {...props} />
    </MemoryRouter>,
  );
}

// M24-01 §4.5(SM-012): セットプレイ数の列。一覧応答の setups をそのまま数える。
function setupSummary(id: number): SetupSummary {
  return {
    id,
    characterId: 1,
    name: `setup-${id}`,
    stepCount: 1,
    version: 1,
    defaultRecipe: "5LP",
    parentComboIds: [],
  };
}

function combo(id: number, setups: SetupSummary[] | undefined): ComboSummary {
  return {
    id,
    characterId: 1,
    isDraft: false,
    affectedByGameUpdate: false,
    affectedMoves: [],
    stepCount: 1,
    defaultRecipe: "5LP",
    starterMoveCode: "5LP",
    version: 1,
    createdAt: "2026-08-25T00:00:00Z",
    updatedAt: "2026-08-25T00:00:00Z",
    tags: [],
    setups,
  };
}

describe("ComboTable", () => {
  it("空のコンボ一覧でデフォルトの空状態メッセージを表示する", () => {
    renderComboTable();
    expect(
      screen.getByText(
        "コンボが登録されていません。「新規登録」から追加してください。",
      ),
    ).toBeTruthy();
  });

  it("newComboHref が無い場合、CTA リンクは表示しない", () => {
    renderComboTable();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("newComboHref がある場合、CTA リンクを正しい href で表示する", () => {
    renderComboTable({ newComboHref: "/combos/new?character=ryu" });
    const cta = screen.getByRole("link", { name: "コンボを登録する" });
    expect(cta).toBeTruthy();
    expect(cta.getAttribute("href")).toBe("/combos/new?character=ryu");
  });

  it("hasActiveFilters が true のとき、フィルタ空状態メッセージとフィルタ解除ボタンを表示する(CTAは表示しない)", () => {
    renderComboTable({
      hasActiveFilters: true,
      onClearFilters: vi.fn(),
      newComboHref: "/combos/new?character=ryu",
    });
    expect(
      screen.getByText("フィルタ条件にマッチするコンボがありません"),
    ).toBeTruthy();
    expect(screen.getByText("フィルタを解除")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("フィルタ解除ボタンをクリックすると onClearFilters が呼ばれる", async () => {
    const user = userEvent.setup();
    const onClearFilters = vi.fn();
    renderComboTable({
      hasActiveFilters: true,
      onClearFilters,
    });
    await user.click(screen.getByText("フィルタを解除"));
    expect(onClearFilters).toHaveBeenCalledOnce();
  });

  describe("セットプレイ数の列(M24-01 §4.5 / SM-012)", () => {
    // ★★M24-03 の手動確認(開発者判断 2026-08-26)で本列は「既定 OFF」になった。
    //   列そのものは残っており、表示列カスタマイズで戻せる。
    //   ⇒ 本 describe の命題は「列が機能するか」であって「既定で出るか」ではないため、
    //     明示的に ON にしてから確かめる。母集合(0 件・1 件・複数件)は変えていない。
    const shown = { ...DEFAULT_COLUMN_VISIBILITY, setupCount: true };

    it("0 件・1 件・複数件をそのまま出す(0 件も空欄にしない)", () => {
      renderComboTable({
        visibility: shown,
        combos: [
          combo(1, []),
          combo(2, [setupSummary(11)]),
          combo(3, [setupSummary(12), setupSummary(13), setupSummary(14)]),
        ],
      });
      // ★件数を数える前に、対象の列が実際に描画されたことを確かめる(M23-07 の型)。
      expect(screen.getByRole("columnheader", { name: "セットプレイ数" })).toBeTruthy();
      const cells = screen.getAllByTestId("combo-setup-count");
      expect(cells.map((c) => c.textContent)).toEqual(["0", "1", "3"]);
    });

    it("setups キー自体が無くても 0 と出す", () => {
      renderComboTable({ visibility: shown, combos: [combo(1, undefined)] });
      expect(screen.getByTestId("combo-setup-count").textContent).toBe("0");
    });

    // ★M24-03: 既定 OFF になったこと自体を固定する(戻したら赤になる網)。
    it("★既定では出ない(M24-03 の開発者判断)", () => {
      renderComboTable({ combos: [combo(1, [setupSummary(11)])] });
      expect(
        screen.queryByRole("columnheader", { name: "セットプレイ数" }),
      ).toBeNull();
      expect(screen.queryByTestId("combo-setup-count")).toBeNull();
    });

    it("表示列カスタマイズで非表示にできる", () => {
      renderComboTable({
        combos: [combo(1, [setupSummary(11)])],
        visibility: { ...DEFAULT_COLUMN_VISIBILITY, setupCount: false },
      });
      expect(
        screen.queryByRole("columnheader", { name: "セットプレイ数" }),
      ).toBeNull();
      expect(screen.queryByTestId("combo-setup-count")).toBeNull();
    });

    it("非表示にすると展開行の colSpan が 1 減る(E-192)", async () => {
      // ★展開行の colSpan は「失敗時にしか描画されない行」と同じく通常の描画では
      //   目に触れない。列を 1 本足したときに最も落ちやすい箇所である。
      const colSpanOf = async (setupCount: boolean) => {
        // 展開状態は sessionStorage(combo-list-expanded-ids-v1)に残るため毎回消す。
        sessionStorage.clear();
        const user = userEvent.setup();
        const view = renderComboTable({
          combos: [combo(1, [setupSummary(11)])],
          visibility: { ...DEFAULT_COLUMN_VISIBILITY, setupCount },
        });
        await user.click(screen.getByTestId("combo-setup-tree-toggle"));
        const cell = view.container.querySelector("td[colspan]");
        expect(cell, "展開行が描画されていない").toBeTruthy();
        const n = Number(cell!.getAttribute("colspan"));
        view.unmount();
        return n;
      };

      const shown = await colSpanOf(true);
      const hidden = await colSpanOf(false);
      expect(shown).toBeGreaterThan(0);
      expect(hidden).toBe(shown - 1);
    });
  });

  // ★★M31-03: 列の並びの正本は **3 か所に分かれている** ——
  //   (1) constants の COLUMN_DEFINITIONS(表示列メニューの並びと colSpan の計数)
  //   (2) ComboTable の見出し JSX
  //   (3) ComboTableRow のセル JSX
  //   ⇒ 1 つだけ直すと見出しとセルがずれるが、**tsc もテストも検出しない**。
  //     実際、M31-03 の段 1 実査までこの分岐は誰にも見えていなかった。
  //   ★本 describe はその 3 つが一致することだけを見る。並びの良し悪しは見ない。
  describe("列の並び(3 か所が一致すること)", () => {
    // 各列を一意に見分けられる値を持つコンボ。
    // ★備考はレシピ列の上にも 1 行目が出る(MemoFirstLine)。⇒ 「含む」で見る。
    const orderProbe: ComboSummary = {
      ...combo(1, []),
      defaultRecipe: "PROBE_RECIPE",
      damage: 3210,
      hitType: "punish_counter",
      position: "corner_opponent",
      opponentStance: "standing",
      isDraft: true,
      memo: "PROBE_MEMO",
      // ★件数は他列の値と重ならない数にする(低-1)。damage "3210" は "2" を含む。
      setups: [setupSummary(1), setupSummary(2), setupSummary(3), setupSummary(4)],
      tags: [
        { id: 9, userId: 1, name: "PROBE_TAG", category: "free", color: "#1D4ED8" },
      ],
    };

    // COLUMN_DEFINITIONS の key → その列にだけ出る文字列。
    //
    // ★★値は互いに部分文字列にならないものを使うこと(低-1)。
    //   ⇒ 部分文字列だと、その 2 列が入れ替わっても toContain が通ってしまい、
    //     検出力が静かに落ちる。★列を足すときもこの規則を守ること。
    const PROBE: Record<string, string> = {
      recipe: "PROBE_RECIPE",
      damage: "3210",
      hitType: "パニッシュカウンター",
      position: "相手画面端",
      opponentStance: "立ち",
      tags: "PROBE_TAG",
      draftStatus: "仮登録",
      memo: "PROBE_MEMO",
      setupCount: "4",
    };

    // 既定で OFF の 2 列も出して、全列を並びの検査に載せる。
    const allVisible = { ...DEFAULT_COLUMN_VISIBILITY, memo: true, setupCount: true };

    it("検査の母集団が全列であること(列を足したら、ここが先に落ちる)", () => {
      // ★列を足したのに allVisible へ足し忘れると、その列は並びの検査から漏れる。
      //   ⇒ 漏れを黙って許さないための番人である(M-145 の一般形 = 母集団を疑う)。
      const missing = COLUMN_DEFINITIONS.filter((c) => !allVisible[c.key]);
      expect(missing.map((c) => c.key)).toEqual([]);
    });

    it("見出しの並びが COLUMN_DEFINITIONS の並びと一致する", () => {
      renderComboTable({ combos: [orderProbe], visibility: allVisible });

      const headers = Array.from(
        document.querySelectorAll("thead th"),
      ).map((th) => th.textContent?.trim() ?? "");

      // 先頭の展開アイコン列(空)と末尾の操作列を落とす。
      const columnHeaders = headers.slice(1, 1 + COLUMN_DEFINITIONS.length);
      const expected = COLUMN_DEFINITIONS.map((c) => i18n.t(c.labelKey));

      expect(columnHeaders).toEqual(expected);
    });

    it("セルの並びが COLUMN_DEFINITIONS の並びと一致する", () => {
      renderComboTable({ combos: [orderProbe], visibility: allVisible });

      const row = screen.getAllByRole("row")[1];
      const cells = Array.from(row.querySelectorAll("td"));
      // 先頭の展開アイコン列と末尾の操作列を落とす。
      const columnCells = cells.slice(1, 1 + COLUMN_DEFINITIONS.length);

      expect(columnCells).toHaveLength(COLUMN_DEFINITIONS.length);
      COLUMN_DEFINITIONS.forEach((col, i) => {
        expect(
          columnCells[i].textContent,
          `${i} 番目のセルは ${col.key} のはずである`,
        ).toContain(PROBE[col.key]);
      });
    });

    it("案C の並びそのものを固定する(変えるなら DES-005 §5.4 の CHANGE が要る)", () => {
      expect(COLUMN_DEFINITIONS.map((c) => c.key)).toEqual([
        "recipe",
        "damage",
        "hitType",
        "position",
        "opponentStance",
        "tags",
        "draftStatus",
        "memo",
        "setupCount",
      ]);
    });
  });

  // ─────────────────────────────────────────────────────────────
  // M44-02(CHANGE-239 a): 見出しを語の途中で折らない
  // ─────────────────────────────────────────────────────────────
  describe("見出しの折り返し(M44-02・CHANGE-239 a)", () => {
    it("★★見出しのセルはすべて whitespace-nowrap を持つ(全列・専用列・ステータス列を含む)", () => {
      renderComboTable({
        combos: [combo(1, [])],
        visibility: { ...DEFAULT_COLUMN_VISIBILITY, memo: true, setupCount: true },
        onStatusChange: vi.fn(),
        isSelectMode: true,
        showGameUpdateColumns: true,
      });
      const heads = Array.from(document.querySelectorAll("thead th"));
      // 選択 + 展開 + 9 列 + 専用 3 列 + ステータス + 操作
      expect(heads).toHaveLength(2 + COLUMN_DEFINITIONS.length + 3 + 1 + 1);
      for (const th of heads) {
        expect(
          th.classList.contains("whitespace-nowrap"),
          `見出し「${th.textContent}」が nowrap でない`,
        ).toBe(true);
      }
    });
  });

  // ─────────────────────────────────────────────────────────────
  // M44-02(CHANGE-239 d): 幅 639px 以下はカード
  // ─────────────────────────────────────────────────────────────
  describe("幅 639px 以下のカード(M44-02・CHANGE-239 d)", () => {
    const mobile = vi.mocked(useIsMobile);
    afterEach(() => {
      mobile.mockReturnValue(false);
    });

    it("★幅 640px 以上(useIsMobile=false)は表を出し、カードを出さない", () => {
      renderComboTable({ combos: [combo(1, []), combo(2, [])] });
      expect(document.querySelectorAll("table tbody tr")).toHaveLength(2);
      expect(screen.queryAllByTestId("combo-card")).toHaveLength(0);
    });

    it("★★幅 639px 以下(useIsMobile=true)はカードを出し、表を出さない(二重に描かない)", () => {
      mobile.mockReturnValue(true);
      renderComboTable({ combos: [combo(1, []), combo(2, [])] });
      expect(screen.getAllByTestId("combo-card")).toHaveLength(2);
      expect(document.querySelector("table")).toBeNull();
    });

    it("★カードのレシピは詳細へのリンクであり、操作(詳細・編集・複製・削除)を持つ", () => {
      mobile.mockReturnValue(true);
      renderComboTable({ combos: [combo(1, [])] });
      const card = screen.getByTestId("combo-card");
      const recipe = within(card).getByTestId("combo-recipe");
      expect(within(recipe).getByRole("link").getAttribute("href")).toBe("/combos/1");
      for (const name of ["詳細", "編集", "コピー", "削除"]) {
        expect(within(card).getByText(name), `操作「${name}」が無い`).toBeTruthy();
      }
    });

    it("★★カードは表示列の設定に従う(隠した列はカードでも出さない)", () => {
      mobile.mockReturnValue(true);
      const withHit = { ...combo(1, []), hitType: "counter", position: "mid_screen" };
      const { unmount } = renderComboTable({
        combos: [withHit as ComboSummary],
        visibility: DEFAULT_COLUMN_VISIBILITY,
      });
      expect(screen.getByTestId("combo-hit-type").textContent).toBe(
        i18n.t(HIT_TYPE_LABEL_KEYS.counter),
      );
      expect(screen.getByTestId("combo-position")).toBeTruthy();
      unmount();

      renderComboTable({
        combos: [withHit as ComboSummary],
        visibility: { ...DEFAULT_COLUMN_VISIBILITY, hitType: false, recipe: false },
      });
      expect(screen.queryByTestId("combo-hit-type")).toBeNull();
      expect(screen.queryByTestId("combo-recipe")).toBeNull();
      expect(screen.getByTestId("combo-position")).toBeTruthy();
    });

    it("★影響コンボの専用画面の項目(変わった技・前提バージョン・問題なし)もカードに出る", () => {
      mobile.mockReturnValue(true);
      const onAcknowledge = vi.fn();
      renderComboTable({
        combos: [
          {
            ...combo(3, []),
            affectedMoves: [{ id: 9, code: "x", nameJa: "弱サンフレア" }],
            baselineVersion: null,
          } as unknown as ComboSummary,
        ],
        showGameUpdateColumns: true,
        showCopy: false,
        onAcknowledge,
      });
      expect(screen.getByTestId("combo-affected-moves").textContent).toBe("弱サンフレア");
      expect(screen.getByTestId("combo-baseline-version").textContent).toBe(
        i18n.t("gameUpdate.baselineUnknown"),
      );
      expect(screen.getByTestId("combo-acknowledge")).toBeTruthy();
      expect(screen.queryByText("コピー")).toBeNull();
    });

    // ★M48-03 #7(レビュー 低-4): カードのレシピからの詳細も、専用画面では戻り先を渡す。
    it("★専用画面のカードのレシピリンクは returnTo を渡し、それ以外では渡さない", async () => {
      mobile.mockReturnValue(true);
      function Probe() {
        const location = useLocation();
        return <div data-testid="route-state">{JSON.stringify(location.state ?? null)}</div>;
      }
      const renderAt = (showGameUpdateColumns: boolean) =>
        render(
          <MemoryRouter useTransitions={false} initialEntries={["/list"]}>
            <Routes>
              <Route
                path="/list"
                element={
                  <ComboTable
                    {...baseProps}
                    combos={[combo(3, [])]}
                    showGameUpdateColumns={showGameUpdateColumns}
                    showCopy={false}
                  />
                }
              />
              <Route path="/combos/:id" element={<Probe />} />
            </Routes>
          </MemoryRouter>,
        );
      const clickRecipe = async () =>
        userEvent.click(
          within(screen.getByTestId("combo-recipe")).getByRole("link"),
        );

      const first = renderAt(true);
      await clickRecipe();
      expect(screen.getByTestId("route-state").textContent).toBe(
        JSON.stringify({ returnTo: "/game-update/combos" }),
      );
      first.unmount();

      renderAt(false);
      await clickRecipe();
      expect(screen.getByTestId("route-state").textContent).toBe("null");
    });
  });

  // ─────────────────────────────────────────────────────────────
  // M44-02 追補(開発者フィードバック 2026-09-23): 備考は 1 か所 ／ カードの項目名
  // ─────────────────────────────────────────────────────────────
  describe("備考の一か所化とカードの項目名(M44-02 追補)", () => {
    const mobile = vi.mocked(useIsMobile);
    afterEach(() => {
      mobile.mockReturnValue(false);
    });
    const MEMO = "端で使う\n2 行目";
    const withMemo = { ...combo(1, []), memo: MEMO } as ComboSummary;

    for (const [name, isMobile] of [
      ["表", false],
      ["カード", true],
    ] as const) {
      it(`★★${name}: 備考列 OFF ならメモの 1 行目だけ、ON なら備考の欄だけに出る(2 か所に出さない)`, () => {
        mobile.mockReturnValue(isMobile);
        const { unmount } = renderComboTable({
          combos: [withMemo],
          visibility: DEFAULT_COLUMN_VISIBILITY,
        });
        expect(screen.queryAllByTestId("memo-first-line")).toHaveLength(1);
        expect(
          screen.queryByTestId(isMobile ? "combo-card-memo" : "combo-memo-cell"),
        ).toBeNull();
        unmount();

        renderComboTable({
          combos: [withMemo],
          visibility: { ...DEFAULT_COLUMN_VISIBILITY, memo: true },
        });
        expect(screen.queryAllByTestId("memo-first-line")).toHaveLength(0);
        const memo = screen.getByTestId(isMobile ? "combo-card-memo" : "combo-memo-cell");
        expect(memo.textContent).toContain("端で使う");
        // 最大 2 行で折り返す(超えた分は「…」)。
        expect(memo.classList.contains("line-clamp-2")).toBe(true);
      });
    }

    it("★★カード: チップに項目名が付き、ダメージにも項目名が添えられる(ツールチップに頼らない)", () => {
      mobile.mockReturnValue(true);
      renderComboTable({
        combos: [{ ...combo(1, []), damage: 1300, hitType: "normal" } as ComboSummary],
      });
      const labels = screen
        .getAllByTestId("combo-card-chip-label")
        .map((e) => e.textContent);
      expect(labels).toEqual([
        i18n.t("comboList.column.hitType"),
        i18n.t("comboList.column.position"),
        i18n.t("comboList.column.opponentStance"),
      ]);
      const damage = screen.getByTestId("combo-card-damage");
      expect(damage.textContent).toContain(i18n.t("comboList.column.damage"));
      expect(damage.textContent).toContain("1300");
    });
  });
});

// ★M63-01(開発者の決定 2026-11-29＝案 D): 幅 1400px 未満では、既定の余白(px-4)の列だけ横の余白を詰める。
//   先頭の列 ・ステータスの列(px-2)は詰めない(詰めると M56-05 で決めた幅が変わる)。
//   ★1400px 以上は今のまま——そこは E2E(m56-05 ほか幅の spec)と前後の撮影が見る。ここではクラスの配り方だけを見る。
describe("ComboTable 幅 1400 未満の横の余白(M63-01)", () => {
  it("ルート〜操作の見出しとセルは詰めるクラスを持ち、先頭 ・ステータスの列は持たない", () => {
    const allVisible = { ...DEFAULT_COLUMN_VISIBILITY, memo: true, setupCount: true };
    const { container } = renderComboTable({
      combos: [{ ...combo(1, [setupSummary(9)]), memo: "備考" }],
      visibility: allVisible,
      onStatusChange: vi.fn(),
    });
    const heads = Array.from(container.querySelectorAll("thead th"));
    const cells = Array.from(container.querySelectorAll("tbody tr")[0].querySelectorAll("td"));
    expect(heads).toHaveLength(cells.length);
    const statusIndex = heads.findIndex((h) => h.textContent === i18n.t("myCombo.statusColumn"));
    expect(statusIndex).toBeGreaterThan(0);
    heads.forEach((head, i) => {
      const cell = cells[i];
      const narrowed = i !== 0 && i !== statusIndex;
      expect(head.className.includes(NARROW_CELL_PX), `見出し ${i}「${head.textContent}」`).toBe(narrowed);
      expect(cell.className.includes(NARROW_CELL_PX), `セル ${i}`).toBe(narrowed);
    });
  });

  it("影響コンボの専用画面の 3 列も詰め、選択の列は詰めない", () => {
    const { container } = renderComboTable({
      combos: [combo(1, undefined)],
      showGameUpdateColumns: true,
      isSelectMode: true,
      selectedIds: [],
      onToggleSelect: vi.fn(),
    });
    const heads = Array.from(container.querySelectorAll("thead th"));
    const cells = Array.from(container.querySelectorAll("tbody tr")[0].querySelectorAll("td"));
    expect(heads).toHaveLength(cells.length);
    const gameUpdateHeads = [
      i18n.t("gameUpdate.columnAffectedMoves"),
      i18n.t("gameUpdate.columnBaselineVersion"),
      i18n.t("gameUpdate.columnAcknowledge"),
    ].map((label) => heads.findIndex((h) => h.textContent === label));
    gameUpdateHeads.forEach((i) => {
      expect(i).toBeGreaterThan(1);
      expect(heads[i].className).toContain(NARROW_CELL_PX);
      expect(cells[i].className).toContain(NARROW_CELL_PX);
    });
    // 選択の列(先頭)と、展開の口の列(2 番目)は詰めない。
    [0, 1].forEach((i) => {
      expect(heads[i].className).not.toContain(NARROW_CELL_PX);
      expect(cells[i].className).not.toContain(NARROW_CELL_PX);
    });
  });
});
