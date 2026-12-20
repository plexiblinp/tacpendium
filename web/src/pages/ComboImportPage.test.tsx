import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

import i18n from "@/lib/i18n";
import { toast } from "sonner";
import type {
  ComboImportPreviewResponse,
  ComboPreviewRow,
} from "@/features/combo-io/types";

// Header は認証・設定など画面外の依存を引くため、本テストの対象外として差し替える。
vi.mock("@/components/Header", () => ({ default: () => null }));

vi.mock("@/features/combo-io/usePreviewNames", () => ({
  usePreviewNames: () => ({
    resolveCharacter: (code: string) => code,
    resolveMove: (_c: string, code: string) => code,
    resolveParent: () => "",
  }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const previewMutate = vi.fn();
const commitMutate = vi.fn();
const previewState = {
  mutate: previewMutate,
  isPending: false,
  isError: false,
  isSuccess: false,
  data: undefined as ComboImportPreviewResponse | undefined,
  error: null as Error | null,
};

vi.mock("@/features/combo-io/api", () => ({
  useImportComboPreview: () => previewState,
  useImportComboCommit: () => ({
    mutate: commitMutate,
    isPending: false,
    isError: false,
  }),
}));

import ComboImportPage from "./ComboImportPage";

function makeRow(over: Partial<ComboPreviewRow> = {}): ComboPreviewRow {
  return {
    rowNumber: 1,
    localId: "r1",
    characterCode: "ryu",
    starterMoveCode: "mk",
    isDraft: false,
    stepCount: 1,
    duplicate: false,
    warnings: [],
    errors: [],
    importable: true,
    ...over,
  };
}

function makePreview(combos: ComboPreviewRow[]): ComboImportPreviewResponse {
  return {
    combos,
    setups: [],
    summary: {
      comboTotal: combos.length,
      comboOk: combos.length,
      comboWarning: 0,
      comboError: 0,
      setupTotal: 0,
    },
  };
}

function createWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false}>{children}</MemoryRouter>
    </QueryClientProvider>
  );
}

function renderPage() {
  return render(<ComboImportPage />, { wrapper: createWrapper() });
}

describe("ComboImportPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    previewState.isSuccess = false;
    previewState.data = undefined;
  });

  describe("プレビュー結果の反映(CO-023 / G-15 の StrictMode 対策の成立)", () => {
    // ★本ケースが固定しているもの: プレビュー結果は mutate の per-call onSuccess ではなく
    //   previewM.data の購読で反映される。dev の二重マウントで per-call コールバックが
    //   落ちても表示されることが、この経路の意味である(M17-04・followup G-15(a))。
    //   ★対策は着手時点で既に入っていた。実装せず、成立をここで固定する(指示書 §9.3)。
    it("mutate の onSuccess ではなく previewM.data を購読して表示する", () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([makeRow()]);

      renderPage();

      // per-call の onSuccess は一度も呼ばれていないが、表は出ている。
      expect(previewMutate).not.toHaveBeenCalled();
      expect(screen.getByText(/1 行中 1 行を取込対象に選択中/)).toBeTruthy();
    });
  });

  // ★M48-03 #5: 親解決の記号は本番(commit)の結果と一致させる。
  //   重複の親は skip なら「重複で飛ばす」、setups_only なら ○。重複しない親は今のまま ○。
  describe("セットプレイの親解決(M48-03 #5)", () => {
    function previewWithSetups(): ComboImportPreviewResponse {
      const p = makePreview([
        makeRow({ localId: "r1", duplicate: true, duplicateComboId: 9 }),
        makeRow({ rowNumber: 2, localId: "r2" }),
      ]);
      p.setups = [
        {
          rowNumber: 1,
          parentComboLocalId: "r1",
          name: "重複の親",
          stepCount: 1,
          parentResolvable: true,
          warnings: [],
          errors: [],
          importable: true,
        },
        {
          rowNumber: 2,
          parentComboLocalId: "r2",
          name: "重複しない親",
          stepCount: 1,
          parentResolvable: true,
          warnings: [],
          errors: [],
          importable: true,
        },
      ];
      p.summary.setupTotal = 2;
      return p;
    }
    const cellOf = (name: string) =>
      screen.getByText(name).closest("tr")!.querySelectorAll("td")[3]!.textContent;

    it("スキップ(既定)では重複の親の配下を「重複で飛ばす」にし、重複しない親は ○ のまま", () => {
      previewState.isSuccess = true;
      previewState.data = previewWithSetups();
      renderPage();

      expect(cellOf("重複の親")).toBe("重複で飛ばす");
      expect(cellOf("重複しない親")).toBe("○");
    });

    it("「セットプレイのみ取込」では重複の親の配下も ○(既存の重複相手へ解決される)", async () => {
      previewState.isSuccess = true;
      previewState.data = previewWithSetups();
      renderPage();

      await userEvent.setup().click(screen.getByLabelText("セットプレイのみ取込"));
      expect(cellOf("重複の親")).toBe("○");
      expect(cellOf("重複しない親")).toBe("○");
    });
  });

  describe("仮登録の除外(SM-071)", () => {
    it("仮登録の行を取込対象に数えない", () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([
        makeRow(),
        makeRow({ rowNumber: 2, localId: "r2", isDraft: true }),
      ]);

      renderPage();

      expect(screen.getByText(/2 行中 1 行を取込対象に選択中/)).toBeTruthy();
    });

    it("除外件数を出す(黙って減らさない)", () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([
        makeRow(),
        makeRow({ rowNumber: 2, localId: "r2", isDraft: true }),
        makeRow({ rowNumber: 3, localId: "r3", isDraft: true }),
      ]);

      renderPage();

      expect(
        screen.getByTestId("import-draft-excluded").textContent,
      ).toContain("仮登録の 2 行を取込対象から除外しました");
    });

    it("仮登録が無いときは除外件数を出さない", () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([makeRow()]);

      renderPage();

      expect(screen.queryByTestId("import-draft-excluded")).toBeNull();
    });

    it("仮登録の行はチェックできない(行自体は消さない)", () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([
        makeRow(),
        makeRow({ rowNumber: 2, localId: "r2", isDraft: true }),
      ]);

      renderPage();

      expect(
        screen.getByLabelText("1行目を取込対象にする").hasAttribute("disabled"),
      ).toBe(false);
      expect(
        screen.getByLabelText("2行目を取込対象にする").hasAttribute("disabled"),
      ).toBe(true);
    });
  });

  describe("0 件ファイル(SM-076)", () => {
    it("取り込める行が 0 件だと読める", () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([]);

      renderPage();

      expect(
        screen.getByTestId("import-empty-preview").textContent,
      ).toContain("取り込めるコンボ行がありません(0 件)");
    });

    it("ファイル自体を拒否したときは 0 件表示を出さない(理由が別だから)", () => {
      previewState.isSuccess = true;
      previewState.data = {
        ...makePreview([]),
        comboFileError: "[VAL-I04] CSV の列構成が不正です",
      };

      renderPage();

      expect(screen.queryByTestId("import-empty-preview")).toBeNull();
    });

    it("取り込める行があるときは 0 件表示を出さない", () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([makeRow()]);

      renderPage();

      expect(screen.queryByTestId("import-empty-preview")).toBeNull();
    });
  });

  describe("取込実行の確認ダイアログ(SM-121)", () => {
    it("押しただけでは取り込まず、確認を出す", async () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([makeRow()]);
      renderPage();

      await userEvent.click(screen.getByRole("button", { name: "取込実行" }));

      expect(commitMutate).not.toHaveBeenCalled();
      expect(screen.getByRole("alertdialog")).toBeTruthy();
    });

    it("確認の本文に取込件数と除外件数を出す", async () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([
        makeRow(),
        makeRow({ rowNumber: 2, localId: "r2", isDraft: true }),
      ]);
      renderPage();

      await userEvent.click(screen.getByRole("button", { name: "取込実行" }));

      const body = screen.getByRole("alertdialog").textContent ?? "";
      expect(body).toContain("1 件のコンボを取り込みます");
      expect(body).toContain("仮登録の 1 件は取り込みません");
    });

    it("キャンセルすると取り込まない", async () => {
      previewState.isSuccess = true;
      previewState.data = makePreview([makeRow()]);
      renderPage();

      await userEvent.click(screen.getByRole("button", { name: "取込実行" }));
      await userEvent.click(screen.getByRole("button", { name: "キャンセル" }));

      expect(commitMutate).not.toHaveBeenCalled();
    });
  });
});

// ★M51-02b: 画面の文言を i18n キーへ移した。ja は移す前と同じ(移す前の版で下の inline snapshot を
//   取り、緑を見てから移した)。en は英語。
describe("ComboImportPage の文言(M51-02b)", () => {
  function richPreview(): ComboImportPreviewResponse {
    const p = makePreview([
      makeRow({ localId: "r1", duplicate: true, duplicateComboId: 9 }),
      makeRow({ rowNumber: 2, localId: "r2", isDraft: true }),
      makeRow({ rowNumber: 3, localId: "r3", starterMoveCode: "", errors: ["[VAL-I04] 不正"] }),
    ]);
    p.summary = { ...p.summary, comboOk: 1, comboWarning: 1, comboError: 1, setupTotal: 2 };
    p.setups = [
      {
        rowNumber: 1,
        parentComboLocalId: "r1",
        name: "起き攻め",
        stepCount: 2,
        parentResolvable: true,
        warnings: [],
        errors: [],
        importable: true,
      },
      {
        rowNumber: 2,
        parentComboLocalId: "zz",
        name: "",
        stepCount: 1,
        parentResolvable: false,
        warnings: [],
        errors: [],
        importable: true,
      },
    ];
    return p;
  }
  const report = {
    summary: { success: 1, skipped: 1, failed: 1 },
    results: [
      { kind: "combo", rowNumber: 1, status: "created", reason: "" },
      { kind: "setup", rowNumber: 2, status: "skipped", reason: "親コンボが取込対象外" },
      { kind: "combo", rowNumber: 3, status: "failed", reason: "" },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    previewState.isSuccess = true;
    previewState.data = richPreview();
    // jsdom は scrollIntoView を持たない(取込結果へのスクロール)。
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage("ja");
    });
  });

  async function renderAll() {
    commitMutate.mockImplementationOnce(
      (_v: unknown, opts?: { onSuccess?: (d: unknown) => void }) => opts?.onSuccess?.(report),
    );
    // 取込の実行にはコンボ CSV が要る。他から引っ越しの連携口(location.state)で渡す。
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(
      <QueryClientProvider client={qc}>
        <MemoryRouter useTransitions={false} initialEntries={[{ pathname: "/import/combo", state: { intakeCsvText: "x" } }]}>
          <ComboImportPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /取込実行|Import/ }));
    const dialog = screen.getByRole("alertdialog").textContent;
    await user.click(screen.getByRole("button", { name: /^(取り込む|Import combos)$/ }));
    const attrs: string[] = [];
    container.querySelectorAll("[aria-label]").forEach((el) => {
      attrs.push(el.getAttribute("aria-label") ?? "");
    });
    return { text: container.textContent, dialog, attrs };
  }

  it("ja: 移す前と同じ文言", async () => {
    const { text, dialog, attrs } = await renderAll();
    expect(text).toMatchInlineSnapshot(`"取込(CSV)コンボ CSV(または zip)を読み込み、プレビューで確認してから取り込みます。 書き出した zip をそのままコンボ CSV 欄に指定すると自動展開します。 セットプレイ CSV はコンボ CSV に添付して同時に取り込めます。コンボ CSV / zip(必須)セットプレイ CSV(コンボ CSV に添付・任意)プレビュー3 行中 2 行を取込対象に選択中 (OK 1 / 警告 1 / エラー 1)全選択全解除取込実行仮登録の 1 行を取込対象から除外しました(仮登録は取り込みません)。重複時の動作重複時:スキップ(既定)セットプレイのみ取込キャラ始動技ステップ仮登録要確認 / エラーryumk1—既存コンボ(ID 9)と重複既存コンボ(ID 9)と重複(VAL-C02)ryumk1○仮登録のため取込対象外ryu—1—CSV の列構成が不正です[VAL-I04] 不正セットプレイ(2 件・選択コンボに紐づいて取込)親コンボ名称ステップ親解決要確認 / エラーryu / mk起き攻め2重複で飛ばすzz—1×取込結果成功 1 / スキップ 1 / 失敗 1種別行結果理由コンボ1取込—セットプレイ2スキップ親コンボが取込対象外コンボ3失敗—"`);
    expect(dialog).toMatchInlineSnapshot(`"コンボを取り込みます2 件のコンボを取り込みます。仮登録の 1 件は取り込みません。この操作は取り消せません。キャンセル取り込む"`);
    expect(attrs).toMatchInlineSnapshot(`
      [
        "選択",
        "1行目を取込対象にする",
        "2行目を取込対象にする",
        "3行目を取込対象にする",
        "取込結果",
      ]
    `);
    expect(vi.mocked(toast.success).mock.calls[0]?.[0]).toMatchInlineSnapshot(`"取込完了: 成功 1 件 / スキップ 1 件 / エラー 1 件"`);
  });

  it("ja: ファイル未選択の案内(移す前と同じ文言)", () => {
    previewState.isSuccess = false;
    previewState.data = undefined;
    renderPage();
    expect(screen.getByText("コンボ CSV を選ぶと添付できます(セットプレイのみの取込はできません)。")).toBeTruthy();
    expect(screen.getByText("コンボ CSV(または zip)を選択するとプレビューできます。")).toBeTruthy();
  });

  it("プレビューの失敗は生の HTTP 本文ではなく理由を出す(ja はサーバの文面 ・en は訳文)", async () => {
    previewState.isSuccess = false;
    previewState.data = undefined;
    previewState.isError = true;
    previewState.error = new Error(
      'HTTP 400: {"error":{"code":"no_such_code_m51","message":"CSV が読めません"}}',
    );
    try {
      renderPage();
      expect(screen.getByRole("alert").textContent).toBe("プレビューに失敗しました: CSV が読めません");
      await act(async () => {
        await i18n.changeLanguage("en");
      });
      expect(screen.getByRole("alert").textContent).toMatch(/^Preview failed: /);
    } finally {
      previewState.isError = false;
      previewState.error = null;
    }
  });

  it("en: 画面の文言は英語(データの名前はそのまま)", async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    const { text, dialog, attrs } = await renderAll();
    expect(text).toContain("Import (CSV)");
    expect(text).toContain("2 of 3 rows selected for import (OK 1 / warnings 1 / errors 1)");
    expect(text).toContain("Duplicate of existing combo (ID 9)");
    expect(text).toContain("Skipped (duplicate)");
    expect(text).toContain("Set plays (2, imported with the selected combos)");
    expect(text).toContain("Succeeded 1 / skipped 1 / failed 1");
    expect(text).toContain("起き攻め"); // セットプレイ名はデータ(訳さない)
    expect(dialog).toBe(
      "Import combos2 combos will be imported. 1 drafts will not be imported. This cannot be undone.CancelImport combos",
    );
    expect(attrs).toContain("Import row 1");
    expect(vi.mocked(toast.success).mock.calls[0]?.[0]).toBe(
      "Import finished: 1 succeeded / 1 skipped / 1 errors",
    );
  });
});
