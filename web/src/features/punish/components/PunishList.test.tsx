import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import {
  MATERIALIZE_ATTENTION_TOAST_ID,
  MATERIALIZE_RESULT_TOAST_ID,
} from "@/constants/punish";
// M51-02b: 部品が locale を引くようになったため、実物の i18n(ja)を読む。
import i18n from "@/lib/i18n";
import { PunishList } from "./PunishList";
import type {
  PunishList as PunishListData,
  PunishListComboNode,
} from "../types";

const toastSuccess = vi.hoisted(() => vi.fn());
const toastInfo = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());

const removePunish = vi.fn();
const materialize = vi.fn();
const addCuration = vi.fn();

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccess,
    info: toastInfo,
    error: toastError,
  },
}));

// api モジュールをモックし、mutate 呼び出しだけを観測する(fetch を張らない)。
vi.mock("../api", () => ({
  useRemovePunish: () => ({ mutate: removePunish }),
  useMaterialize: () => ({ mutate: materialize, isPending: false }),
  useAddCuration: () => ({ mutate: addCuration, isPending: false }),
}));

// ★M51-02b: 相手キャラ名は画面の言語で出す(英語は nameEn)。キャラ一覧だけを差し替える。
vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacters: () => ({ data: [{ id: 2, code: "ken", nameJa: "ケン", nameEn: "Ken" }] }),
}));

function renderList(list: PunishListData) {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter useTransitions={false} initialEntries={["/punish/list"]}>
        <PunishList list={list} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// ★M43-09: ジャストパリィのタブでは変換ボタンの文言に種別が付く(ガードは従来どおり)。
//   ⇒ 両方の文言に当たる正規表現で引く。完全一致の文字列で引くと、ジャストパリィのタブ
//   (本ファイルの既定 fixture)では「出さない」の主張が文言の違いだけで空振りする。
const MATERIALIZE_BUTTON_RE = /^パニッシュカウンター版を作る/;
const REPLACE_BUTTON_RE = /^PC 版に置き換える/;

function combo(over: Partial<PunishListComboNode> = {}): PunishListComboNode {
  return {
    comboId: 77,
    damage: 2800,
    stepCount: 5,
    hitType: "just_parry_punish_counter",
    starterMoveId: 100,
    starterMoveCode: "standing_light_punch",
    starterMoveNameJa: "立ち弱P",
    ...over,
  };
}

function baseList(over: Partial<PunishListData> = {}): PunishListData {
  return {
    selfCharacterId: 1,
    guardType: "just_parry",
    hitType: "just_parry_punish_counter",
    nodes: [
      {
        moveId: 20,
        code: "fireball",
        nameJa: "波動拳",
        opponentCharacterId: 2,
        opponentCharacterNameJa: "ケン",
        combos: [combo()],
      },
    ],
    unclassifiedNodes: [],
    hiddenPrunings: [],
    hiddenCurations: [],
    ...over,
  };
}

beforeEach(() => {
  removePunish.mockReset();
  materialize.mockReset();
  addCuration.mockReset();
  toastSuccess.mockReset();
  toastInfo.mockReset();
  toastError.mockReset();
});

describe("PunishList", () => {
  it("相手技→コンボの 2 階層を描画し、始動技は行の属性として出す(階層を切らない)", () => {
    renderList(baseList());

    // 第1階層: 相手技 + 相手キャラ名 + 件数。
    expect(screen.getByText("波動拳")).toBeTruthy();
    expect(screen.getByText("ケン")).toBeTruthy();
    expect(screen.getByText("コンボ 1件")).toBeTruthy();
    // 展開前は第2階層が出ない。
    expect(screen.queryByText("コンボ #77")).toBeNull();

    fireEvent.click(screen.getAllByLabelText("expand")[0]);

    // 第2階層: コンボ行に始動技・ダメージ・手数・hit_type バッジが並ぶ。
    expect(screen.getByText("コンボ #77")).toBeTruthy();
    // ★M24-07(SM-133): 帰属ラベルを足したため「始動」→「自分の始動技」。
    //   ★主張は変えていない —— 始動技が**行の属性として**出ていること(階層を切らない)。
    //   ★★M24-07 レビュー(中-6): 自分側もバッジへ揃えたため、ラベルと技名は別要素に
    //     なった。⇒ 逐語の連結ではなく 2 つに分けて主張する(主張は同じ)。
    expect(screen.getByText("自分の始動技")).toBeTruthy();
    expect(screen.getByText("立ち弱P")).toBeTruthy();

    // ★★M24-07(SM-133): 相手の技と自分の始動技が同じ形で並び、太さの差しか手掛かりが
    //   無かった。⇒ 帰属ラベルが**両方に**出ていること。片方だけでは読み分けられない。
    expect(screen.getByText("相手の技")).toBeTruthy();
    expect(screen.getByText("ダメージ 2800")).toBeTruthy();
    expect(screen.getByText("5 ステップ")).toBeTruthy();
    expect(
      screen.getByText("パニッシュカウンター(ジャストパリィ反撃)"),
    ).toBeTruthy();
  });

  it("materializedFromComboId が非 NULL の行に生成元バッジを出す(NULL なら出さない)", () => {
    renderList(
      baseList({
        nodes: [
          {
            moveId: 20,
            code: "fireball",
            nameJa: "波動拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            combos: [
              combo({ comboId: 77, materializedFromComboId: 5 }),
              combo({ comboId: 78 }), // 出自なし
            ],
          },
        ],
      }),
    );
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    // 生成物 1 件だけにバッジが出る(タブ側でもバッジは出す。変換ボタンはタブ側には出さない)。
    expect(screen.getAllByText("PC版(生成)").length).toBe(1);
    expect(screen.queryByText(MATERIALIZE_BUTTON_RE)).toBeNull();
  });

  it("レシピがあればコンボ行に出し、無ければ出さない", () => {
    renderList(
      baseList({
        nodes: [
          {
            moveId: 20,
            code: "fireball",
            nameJa: "波動拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            combos: [
              combo({ comboId: 77, recipe: "弱P > 中K > 波動拳" }),
              combo({ comboId: 78, recipe: undefined }),
            ],
          },
        ],
      }),
    );
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    expect(screen.getByText("弱P > 中K > 波動拳")).toBeTruthy();
    // recipe 未設定の行はレシピ span を持たない(コンボ #78 は出るがレシピは出ない)。
    expect(screen.getByText("コンボ #78")).toBeTruthy();
  });

  it("空状態で確定反撃サーチへのリンクを出す", () => {
    renderList(baseList({ nodes: [] }));
    const link = screen.getByText("確定反撃サーチ").closest("a");
    expect(link).toBeTruthy();
    expect(link?.getAttribute("href")).toBe("/punish/search");
  });

  it("PC 系のマイリスト本体には curation 登録導線を出さない", () => {
    renderList(baseList());
    fireEvent.click(screen.getAllByLabelText("expand")[0]);

    expect(screen.queryByText("使わない")).toBeNull();
    expect(screen.queryByLabelText("隠す理由(任意)")).toBeNull();
  });

  it("「確定反撃の採用を解除」が既存の DELETE /api/combo-punishes を叩く", () => {
    renderList(baseList());
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getByText("確定反撃の採用を解除"));

    expect(removePunish).toHaveBeenCalledTimes(1);
    expect(removePunish.mock.calls[0][0]).toEqual({
      comboId: 77,
      opponentMoveId: 20,
    });
  });

  it("区分を判定できない反撃を件数付きで出し、展開すると中身と次のアクションが読める", () => {
    renderList(
      baseList({
        unclassifiedNodes: [
          {
            moveId: 21,
            code: "shoryuken",
            nameJa: "昇龍拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            combos: [
              combo({ comboId: 88, hitType: "normal" }),
              combo({ comboId: 89, hitType: undefined }),
            ],
          },
        ],
      }),
    );

    // 3 つ目のタブにはせず、両タブ共通のセクションとして件数を出す。
    expect(screen.getByText("区分を判定できない反撃(2 件)")).toBeTruthy();

    // 見出しをクリックすると中身が見える(件数だけで終わらせない)。
    fireEvent.click(screen.getByText("区分を判定できない反撃(2 件)"));
    expect(screen.getByText("昇龍拳")).toBeTruthy();
    // M18-03b で変換機能が実装され、告知文は変換導線の案内へ書き換わっている。
    expect(
      screen.getByText(/で変換すると、別コンボとして生成され、上の一覧に出ます/),
    ).toBeTruthy();
    // 相手技ノードを展開すると各コンボ行に変換ボタンが出る(区分不明＝normal/未設定は生成対象)。
    fireEvent.click(screen.getByText("昇龍拳"));
    expect(
      screen.getAllByText(MATERIALIZE_BUTTON_RE).length,
    ).toBe(2);
  });

  it("区分不明セクションの行の変換ボタンで materialize を呼ぶ", () => {
    materialize.mockClear();
    renderList(
      baseList({
        unclassifiedNodes: [
          {
            moveId: 21,
            code: "shoryuken",
            nameJa: "昇龍拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            combos: [combo({ comboId: 88, hitType: "normal" })],
          },
        ],
      }),
    );
    fireEvent.click(screen.getByText("区分を判定できない反撃(1 件)"));
    fireEvent.click(screen.getByText("昇龍拳"));
    fireEvent.click(screen.getByText(MATERIALIZE_BUTTON_RE));
    expect(materialize).toHaveBeenCalledWith(
      { baseComboId: 88, opponentMoveId: 21, guardType: "just_parry" },
      expect.anything(),
    );

    const [, options] = materialize.mock.calls[0];
    act(() =>
      options.onSuccess({
        comboId: 99,
        alreadyExisted: false,
        adoptedExisting: false,
        damageAdded: true,
      }),
    );
    expect(toastSuccess).toHaveBeenCalledWith(
      "パニッシュカウンター版を作成しました",
      expect.objectContaining({
        duration: Infinity,
        closeButton: true,
        id: MATERIALIZE_RESULT_TOAST_ID,
      }),
    );
  });

  it("加算スキップは要注意 ID で通知し、既存一致では永続通知を出さない", () => {
    renderList(
      baseList({
        unclassifiedNodes: [
          {
            moveId: 21,
            code: "shoryuken",
            nameJa: "昇龍拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            combos: [combo({ comboId: 88, hitType: "normal" })],
          },
        ],
      }),
    );
    fireEvent.click(screen.getByText("区分を判定できない反撃(1 件)"));
    fireEvent.click(screen.getByText("昇龍拳"));
    fireEvent.click(screen.getByText(MATERIALIZE_BUTTON_RE));

    const [, options] = materialize.mock.calls[0];
    act(() =>
      options.onSuccess({
        comboId: 99,
        alreadyExisted: false,
        adoptedExisting: false,
        damageAdded: false,
        damageSkipReason: "starter_move_not_pc_scaled",
      }),
    );
    expect(toastSuccess).toHaveBeenLastCalledWith(
      "パニッシュカウンター版を作成しました",
      expect.objectContaining({
        duration: Infinity,
        closeButton: true,
        id: MATERIALIZE_ATTENTION_TOAST_ID,
      }),
    );

    toastSuccess.mockClear();
    act(() =>
      options.onSuccess({
        comboId: 100,
        alreadyExisted: true,
        adoptedExisting: false,
        damageAdded: false,
      }),
    );
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastInfo).toHaveBeenCalledWith(
      "この確定反撃は既に登録されています",
      expect.objectContaining({
        // 既に採用済みだったとき(adoptedExisting=false)は今までの説明文のまま。
        description: "登録済みのパニッシュカウンター版を開けます",
        action: expect.objectContaining({ label: "開く" }),
      }),
    );
  });

  it("区分不明セクションの行からも採用解除できる(他に解除できる UI が無いため)", () => {
    renderList(
      baseList({
        nodes: [],
        unclassifiedNodes: [
          {
            moveId: 21,
            code: "shoryuken",
            nameJa: "昇龍拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            combos: [combo({ comboId: 88, hitType: "normal" })],
          },
        ],
      }),
    );
    fireEvent.click(screen.getByText("区分を判定できない反撃(1 件)"));
    fireEvent.click(screen.getAllByLabelText("expand")[0]);

    // curation は入力キューである区分不明セクションだけに出る。
    expect(screen.getByText("使わない")).toBeTruthy();
    // 「確定反撃の採用を解除」は出す。
    fireEvent.click(screen.getByText("確定反撃の採用を解除"));
    expect(removePunish).toHaveBeenCalledTimes(1);
    expect(removePunish.mock.calls[0][0]).toEqual({
      comboId: 88,
      opponentMoveId: 21,
    });
  });

  it("区分不明セクションだけで理由付き curation を登録できる", () => {
    renderList(
      baseList({
        nodes: [],
        unclassifiedNodes: [
          {
            moveId: 21,
            code: "shoryuken",
            nameJa: "昇龍拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            combos: [combo({ comboId: 88, hitType: "normal" })],
          },
        ],
      }),
    );
    fireEvent.click(screen.getByText("区分を判定できない反撃(1 件)"));
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.change(screen.getByLabelText("隠す理由(任意)"), {
      target: { value: "距離が合わない" },
    });
    fireEvent.click(screen.getByText("使わない"));

    expect(addCuration).toHaveBeenCalledWith(
      {
        comboId: 88,
        opponentMoveId: 21,
        note: "距離が合わない",
      },
      expect.anything(),
    );

    const [, options] = addCuration.mock.calls[0];
    act(() => options.onSuccess());
    expect(
      (screen.getByLabelText("隠す理由(任意)") as HTMLInputElement).value,
    ).toBe("");
  });

  it("タブ内 0 件でも区分不明があるときは「まだ登録されていません」を出さない", () => {
    renderList(
      baseList({
        nodes: [],
        unclassifiedNodes: [
          {
            moveId: 21,
            code: "shoryuken",
            nameJa: "昇龍拳",
            opponentCharacterId: 2,
            opponentCharacterNameJa: "ケン",
            combos: [combo({ comboId: 88, hitType: "normal" })],
          },
        ],
      }),
    );
    expect(screen.queryByText("まだ確定反撃が登録されていません。")).toBeNull();
    expect(
      screen.getByText("このタブに該当する確定反撃はありません。"),
    ).toBeTruthy();
  });

  it("同一 moveId が両セクションにあっても展開が連動しない", () => {
    const node = {
      moveId: 20,
      code: "fireball",
      nameJa: "波動拳",
      opponentCharacterId: 2,
      opponentCharacterNameJa: "ケン",
    };
    renderList(
      baseList({
        nodes: [{ ...node, combos: [combo({ comboId: 77 })] }],
        unclassifiedNodes: [
          { ...node, combos: [combo({ comboId: 88, hitType: "normal" })] },
        ],
      }),
    );
    fireEvent.click(screen.getByText("区分を判定できない反撃(1 件)"));

    // 通常セクション側だけを展開する。
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    expect(screen.getByText("コンボ #77")).toBeTruthy();
    // 区分不明セクション側は閉じたまま(キーがセクション別なので連動しない)。
    expect(screen.queryByText("コンボ #88")).toBeNull();
  });

  it("区分を判定できない反撃が 0 件ならセクションを出さない", () => {
    renderList(baseList());
    expect(screen.queryByText(/区分を判定できない反撃/)).toBeNull();
  });
});

// ===========================================================================
// ★★M31-01(P4M-014): 「区分を判定できない反撃」の内側を ①② に割る
//
// 開発者の逐語(phase4-memo.txt:41-48)＝
//   「①反撃に転用可能なコンボの一覧（パニッシュカウンター、パニッシュカウンター
//     （ジャストパリィ）以外 / ②再利用可能なコンボの一覧（…だけ
//    ①はパニッシュカウンター版を作りつつ登録する。②はそのまま登録。
//    ①はすでにパニッシュカウンター版が作られているコンボはそのそも出さない。」
//
// ★★DES-005 §5.21 の骨格(両タブ共通・画面下部・折りたたみ・3 つ目のタブにしない)は
//   一つも壊していない。⇒ 割ったのは中身だけである。
// ===========================================================================

// ★タブ側(nodes)は空にする。両方に「expand」があると getByLabelText が曖昧になり、
//   本テストの主題(①② の割れ方)とは無関係な理由で落ちるため。
function unclassifiedList(combos: PunishListComboNode[]): PunishListData {
  return baseList({
    nodes: [],
    unclassifiedNodes: [
      {
        moveId: 30,
        code: "sweep",
        nameJa: "足払い",
        opponentCharacterId: 2,
        opponentCharacterNameJa: "ケン",
        combos,
      },
    ],
  });
}

describe("PunishList 区分不明セクションの分割(P4M-014。旧 ② 再利用可能 は M43-15 で消した)", () => {
  it("★通常・カウンター始動は ①(反撃に転用可能)へ入る", () => {
    renderList(
      unclassifiedList([
        combo({ comboId: 101, hitType: "normal" }),
        combo({ comboId: 102, hitType: "counter" }),
      ]),
    );
    fireEvent.click(screen.getByLabelText("expand"));

    const section = screen.getByTestId("punish-unclassified-convertible");
    expect(section.textContent).toContain("① 反撃に転用可能なコンボ(2 件)");
    expect(screen.queryByTestId("punish-unclassified-reusable")).toBeNull();
  });

  // ★M48-03(#10): ① は 0 件でも見出しを残す(① が消えて段がずれる形をなくした)。
  it("★① は 0 件でも見出しと「該当するコンボはありません。」を出す", () => {
    renderList(
      unclassifiedList([combo({ comboId: 102, hitType: "normal", hasMaterializedVersion: true })]),
    );
    fireEvent.click(screen.getByLabelText("expand"));
    const conv = screen.getByTestId("punish-unclassified-convertible");
    expect(conv.textContent).toContain("① 反撃に転用可能なコンボ(0 件)");
    expect(conv.textContent).toContain("該当するコンボはありません。");
  });

  // ★M43-15(§2.3 で期待を直した): 旧 ② 再利用可能 の枠を消した(開発者の決定)。サーバは PC 系 4 値をすべて
  //   どちらかのタブへ入れる(M43-12)ため、第 3 セクションに PC 系は来ない。⇒ 仮に来ても再利用可能の枠は描かず、
  //   PC 系の行には変換の導線を出さない(変換ボタンの出し分けの述語は今のまま)。解除は押せる。
  it("★再利用可能の枠は描かない(PC 系の行が来ても ① に出て、変換の導線は出さず解除は押せる)", () => {
    renderList(
      unclassifiedList([combo({ comboId: 103, hitType: "drive_impact_punish_counter" })]),
    );
    fireEvent.click(screen.getByLabelText("expand"));

    expect(screen.queryByTestId("punish-unclassified-reusable")).toBeNull();
    expect(screen.queryByText(/再利用可能/)).toBeNull();
    const conv = screen.getByTestId("punish-unclassified-convertible");
    fireEvent.click(within(conv).getByLabelText("expand"));
    expect(screen.queryByText(MATERIALIZE_BUTTON_RE)).toBeNull();
    expect(within(conv).getByText("コンボ #103")).toBeTruthy();
    expect(within(conv).getByRole("button", { name: /確定反撃の採用を解除/ })).toBeTruthy();
  });

  it("★① には「パニッシュカウンター版を作る」を出す", () => {
    renderList(unclassifiedList([combo({ comboId: 101, hitType: "normal" })]));
    fireEvent.click(screen.getByLabelText("expand"));
    fireEvent.click(
      within(screen.getByTestId("punish-unclassified-convertible")).getByLabelText("expand"),
    );

    expect(screen.getByText(MATERIALIZE_BUTTON_RE)).toBeTruthy();
  });

  // ★★「そもそも出さない」——ただし黙って消さず、件数を述べる。
  it("★PC 版が既にあるコンボは ① から外し、件数を述べる", () => {
    renderList(
      unclassifiedList([
        combo({ comboId: 101, hitType: "normal" }),
        combo({ comboId: 102, hitType: "normal", hasMaterializedVersion: true }),
      ]),
    );
    fireEvent.click(screen.getByLabelText("expand"));

    expect(
      screen.getByTestId("punish-unclassified-convertible").textContent,
    ).toContain("① 反撃に転用可能なコンボ(1 件)");
    expect(
      screen.getByTestId("punish-unclassified-already-materialized").textContent,
    ).toContain("② パニッシュカウンター版を作成済みの元コンボ(1 件)");
  });

  // ★M48-03(#10・順＝①②③): 同じ段の見出しにそろえ、作成済みの元コンボを末尾に置く。
  // ★M43-15(§2.3 で期待を直した): 旧 ② 再利用可能 を消し、旧 ③ を ② に詰めた(開発者の決定＝レビュー 中)。
  //   ⇒ 見出しは ① ・② の 2 つで、旧 ② の「再利用可能」は無い。
  it("★① ・② は同じ段の見出しで、この順に並ぶ(再利用可能は無い)", () => {
    renderList(
      unclassifiedList([
        combo({ comboId: 101, hitType: "normal" }),
        combo({ comboId: 102, hitType: "normal", hasMaterializedVersion: true }),
        combo({ comboId: 103, hitType: "drive_impact_punish_counter" }),
      ]),
    );
    fireEvent.click(screen.getByLabelText("expand"));

    const headings = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent ?? "");
    expect(headings).toHaveLength(2);
    expect(headings[0]).toMatch(/^① /);
    expect(headings[1]).toMatch(/^② パニッシュカウンター版を作成済みの元コンボ/);
  });

  // ★★除外は「解除手段の剥奪」を意味してはならない（M31-01 レビュー 中）。
  //   本セクションは「そこにしか現れないコンボの解除手段を残す」ために在る。
  it("★① から外した行も、採用の解除はできる", () => {
    renderList(
      unclassifiedList([
        combo({ comboId: 102, hitType: "normal", hasMaterializedVersion: true }),
      ]),
    );
    fireEvent.click(screen.getByLabelText("expand"));
    const block = screen.getByTestId("punish-unclassified-already-materialized");
    fireEvent.click(within(block).getByLabelText("expand"));

    expect(within(block).getByText("確定反撃の採用を解除")).toBeTruthy();
    // ★新しく作る導線は出さない(既に PC 版が在る)。代わりに置き換えを出す(M48-03 案 1)。
    expect(within(block).queryByText(MATERIALIZE_BUTTON_RE)).toBeNull();
    expect(within(block).getByText(REPLACE_BUTTON_RE)).toBeTruthy();
  });

  // ★M48-03(#10 追加・開発者決定＝案 1): ②(旧 ③)の置き換えは同じ materialize を呼ぶ。
  //   FR301 の分岐(Q6)で既存の PC 版がこの相手技に採用され、元コンボの採用が外れる。
  it("★②(作成済みの元コンボ)の「PC 版に置き換える」は materialize を呼び、採用したことをトーストで伝える", () => {
    renderList(
      unclassifiedList([
        combo({ comboId: 102, hitType: "normal", hasMaterializedVersion: true }),
      ]),
    );
    fireEvent.click(screen.getByLabelText("expand"));
    const block = screen.getByTestId("punish-unclassified-already-materialized");
    fireEvent.click(within(block).getByLabelText("expand"));
    fireEvent.click(within(block).getByText(REPLACE_BUTTON_RE));

    expect(materialize).toHaveBeenCalledWith(
      { baseComboId: 102, opponentMoveId: 30, guardType: "just_parry" },
      expect.anything(),
    );
    const [, options] = materialize.mock.calls[0];
    act(() =>
      options.onSuccess({
        comboId: 300,
        alreadyExisted: true,
        adoptedExisting: true,
        damageAdded: false,
      }),
    );
    expect(toastInfo).toHaveBeenCalledWith(
      "この確定反撃は既に登録されています",
      expect.objectContaining({
        description: "登録済みのパニッシュカウンター版を、この相手技の確定反撃に採用しました",
      }),
    );
  });

  // ★②(作成済みの元コンボ)は 0 件なら出さない(ノイズにしない。① とは違い、作業の対象ではない)。
  it("★外したものが無ければ ②(作成済みの元コンボ)を出さない", () => {
    renderList(unclassifiedList([combo({ comboId: 101, hitType: "normal" })]));
    fireEvent.click(screen.getByLabelText("expand"));

    expect(screen.queryByTestId("punish-unclassified-already-materialized")).toBeNull();
  });

  // ★★見出しの総件数は着手前と同じ母集団を数える(外したぶんも含む)。
  //   ⇒ 「4 件」と言いながら中に 3 件しか無い状態を、件数の行が説明する。
  it("★節見出しの件数は unclassifiedNodes の全件である", () => {
    renderList(
      unclassifiedList([
        combo({ comboId: 101, hitType: "normal" }),
        combo({ comboId: 102, hitType: "normal", hasMaterializedVersion: true }),
        combo({ comboId: 103, hitType: "drive_impact_punish_counter" }),
      ]),
    );
    expect(screen.getByText("区分を判定できない反撃(3 件)")).toBeTruthy();
  });
});

// ===========================================================================
// M43-09: 変換はいま表示しているタブの種別で要求する
//
// ★着手前は要求にガード種別が無く、ジャストパリィのタブで押してもガードの PC 版が
//   作られていた。⇒ 押したタブ(list.guardType)をそのまま送ることを固定する。
// ★文言はジャストパリィだけ種別を付ける(開発者の Plan の回答)。ガードは従来どおり。
// ===========================================================================
describe("PunishList の変換はタブの種別で要求する(M43-09)", () => {
  function listOn(guardType: string, hitType: string, comboOver = {}) {
    return baseList({
      guardType,
      hitType,
      nodes: [],
      unclassifiedNodes: [
        {
          moveId: 30,
          code: "sweep",
          nameJa: "足払い",
          opponentCharacterId: 2,
          opponentCharacterNameJa: "ケン",
          combos: [combo({ comboId: 101, hitType: "normal", ...comboOver })],
        },
      ],
    });
  }

  it("ジャストパリィのタブ: 文言に種別が付き、just_parry で要求する", () => {
    renderList(listOn("just_parry", "just_parry_punish_counter"));
    fireEvent.click(screen.getByLabelText("expand"));
    fireEvent.click(
      within(screen.getByTestId("punish-unclassified-convertible")).getByLabelText("expand"),
    );

    const button = screen.getByText("パニッシュカウンター版を作る（ジャストパリィ）");
    expect(button.getAttribute("title")).toContain("自動で計算せず");
    fireEvent.click(button);
    expect(materialize).toHaveBeenCalledWith(
      { baseComboId: 101, opponentMoveId: 30, guardType: "just_parry" },
      expect.anything(),
    );
  });

  it("ガードのタブ: 文言は従来どおりで、block で要求する", () => {
    renderList(listOn("block", "punish_counter"));
    fireEvent.click(screen.getByLabelText("expand"));
    fireEvent.click(
      within(screen.getByTestId("punish-unclassified-convertible")).getByLabelText("expand"),
    );

    const button = screen.getByText("パニッシュカウンター版を作る");
    expect(button.getAttribute("title")).toBeNull();
    fireEvent.click(button);
    expect(materialize).toHaveBeenCalledWith(
      { baseComboId: 101, opponentMoveId: 30, guardType: "block" },
      expect.anything(),
    );
  });

  it("②(作成済みの元コンボ)の置き換えもタブの種別で要求し、ジャストパリィだけ文言に種別が付く", () => {
    renderList(listOn("just_parry", "just_parry_punish_counter", { hasMaterializedVersion: true }));
    fireEvent.click(screen.getByLabelText("expand"));
    const block = screen.getByTestId("punish-unclassified-already-materialized");
    fireEvent.click(within(block).getByLabelText("expand"));
    fireEvent.click(within(block).getByText("PC 版に置き換える（ジャストパリィ）"));
    expect(materialize).toHaveBeenCalledWith(
      { baseComboId: 101, opponentMoveId: 30, guardType: "just_parry" },
      expect.anything(),
    );
  });

  it("ジャストパリィの生成は、計算しないことをトーストの説明文で伝える", () => {
    renderList(listOn("just_parry", "just_parry_punish_counter"));
    fireEvent.click(screen.getByLabelText("expand"));
    fireEvent.click(
      within(screen.getByTestId("punish-unclassified-convertible")).getByLabelText("expand"),
    );
    fireEvent.click(screen.getByText("パニッシュカウンター版を作る（ジャストパリィ）"));

    const [, options] = materialize.mock.calls[0];
    act(() =>
      options.onSuccess({
        comboId: 300,
        alreadyExisted: false,
        adoptedExisting: false,
        damageAdded: false,
        damageSkipReason: "just_parry_manual",
      }),
    );
    expect(toastSuccess).toHaveBeenCalledWith(
      "パニッシュカウンター版を作成しました",
      expect.objectContaining({
        description:
          "ジャストパリィの確定反撃は、ダメージを自動で計算しません。生成元のダメージをそのまま写しています。実際のダメージを確かめて直してください。",
      }),
    );
  });
});

// ★M51-02b: 画面の文言は locale から引く。英語を選ぶと日本語が残らない(技名＝データは除く)。
describe("PunishList の英語表示(M51-02b)", () => {
  const JA_CHARS = /[\u3040-\u30ff\u3400-\u9fff]/;
  const DATA_NAMES = ["波動拳", "立ち弱P"];
  const enList = () =>
    baseList({
      nodes: [
        {
          moveId: 20,
          code: "fireball",
          nameJa: "波動拳",
          opponentCharacterId: 2,
          opponentCharacterNameJa: "ケン",
          combos: [combo({ materializedFromComboId: 5, note: "memo-x" })],
        },
      ],
      unclassifiedNodes: [
        {
          moveId: 30,
          code: "fireball",
          nameJa: "波動拳",
          opponentCharacterId: 2,
          opponentCharacterNameJa: "ケン",
          combos: [
            combo({ comboId: 101, hitType: "normal" }),
            combo({ comboId: 102, hitType: "normal", hasMaterializedVersion: true }),
          ],
        },
      ],
    });

  function expandAll() {
    // 本体の相手技 → 区分不明の節 → ① ・② の相手技。
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    fireEvent.click(screen.getAllByLabelText("expand")[0]);
    for (const el of screen.queryAllByLabelText("expand")) fireEvent.click(el);
  }

  function visibleTexts(root: HTMLElement): string[] {
    const attrs = [...root.querySelectorAll("[title],[placeholder],[aria-label]")].flatMap((el) =>
      ["title", "placeholder", "aria-label"].map((a) => el.getAttribute(a) ?? ""),
    );
    return [root.textContent ?? "", ...attrs];
  }

  afterEach(async () => {
    await i18n.changeLanguage("ja");
  });

  it("ja: 移す前と同じ文言で出る(改行を挟んだ文は空白 1 つに詰まる)", () => {
    const { container } = renderList(enList());
    expandAll();
    const text = container.textContent ?? "";
    for (const s of [
      "コンボ 1件",
      "コンボ #77",
      "ダメージ 2800",
      "5 ステップ",
      "PC版(生成)",
      "メモ: memo-x",
      "区分を判定できない反撃(2 件)",
      "これらのコンボはガード始動／ジャストパリィ始動のどちらか判定できない記録です。 扱いが分かれるため、下の ①・② に分けています。",
      "① 反撃に転用可能なコンボ(1 件)",
      "「パニッシュカウンター版を作る」で変換すると、別コンボとして生成され、上の一覧に出ます (生成後は元コンボと独立し、基底の変更には追従しません)。",
      "② パニッシュカウンター版を作成済みの元コンボ(1 件)",
      "PC 版への置き換えか、採用の解除ができます。「PC 版に置き換える」で、この相手技の確定反撃をパニッシュカウンター版へ置き換え、元コンボの採用を外します (登録済みの PC 版と同じ内容ならそれを採用し、同じでなければ新しく作ります。元コンボ自体は残ります)。",
      "確定反撃の採用を解除",
      "使わない",
      "ケン",
    ]) {
      expect(text).toContain(s);
    }
  });

  it("ja: 空状態の文はリンクを含めて移す前と同じ", () => {
    const { container } = renderList(baseList({ nodes: [] }));
    expect(container.textContent).toBe(
      "まだ確定反撃が登録されていません。確定反撃サーチで採用するとここに出ます。",
    );
  });

  it("en: 英語で出て、技名(データ)のほかに日本語が残らない ・キャラ名は nameEn", async () => {
    await i18n.changeLanguage("en");
    const { container } = renderList(enList());
    expandAll();
    for (const s of visibleTexts(container)) {
      let rest = s;
      for (const name of DATA_NAMES) rest = rest.split(name).join("");
      expect(rest).not.toMatch(JA_CHARS);
    }
    const text = container.textContent ?? "";
    expect(text).toContain("Ken");
    expect(text).toContain("Combo #77");
    expect(text).toContain("PC version (generated)");
    expect(text).toContain("Remove from punishes");
    expect(screen.getAllByText("Your starter").length).toBeGreaterThan(0);
  });

  it("en: 空状態のリンクも英語の文の中に入る", async () => {
    await i18n.changeLanguage("en");
    renderList(baseList({ nodes: [] }));
    const link = screen.getByText("punish search").closest("a");
    expect(link?.getAttribute("href")).toBe("/punish/search");
  });

  it("en: 失敗のトーストは前置きが英語で、理由は API のコードから引く", async () => {
    await i18n.changeLanguage("en");
    renderList(enList());
    expandAll();
    fireEvent.click(screen.getAllByText("Remove from punishes")[0]);
    const [, options] = removePunish.mock.calls[0];
    act(() =>
      options.onError(
        new Error('HTTP 500: {"error":{"code":"internal_error","message":"内部エラー"}}'),
      ),
    );
    const msg = toastError.mock.calls[0][0] as string;
    expect(msg.startsWith("Failed to remove: ")).toBe(true);
    expect(msg).not.toMatch(JA_CHARS);
  });
});
