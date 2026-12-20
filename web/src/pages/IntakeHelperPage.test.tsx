import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/lib/i18n";
import type { Move } from "@/features/moves/types";
import type { IntakeResolveResponse } from "@/features/intake/types";

// 他から引っ越し(M51-02b)。★ja の文言は移す前と同じ(移す前の版で下の inline snapshot を取り、
// 緑を見てから i18n キーへ移した)。en は英語・照合へ送る本文は言語で変えない。

vi.mock("@/components/Header", () => ({ default: () => null }));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const characters = [
  { id: 1, code: "ryu", nameJa: "リュウ", nameEn: "Ryu", sortOrder: 1, gameId: 1 },
];
vi.mock("@/features/character/hooks/useCharacters", () => ({
  useCharacters: () => ({ data: characters }),
}));

// 共有部品(CharacterSelector)は本テストの対象外。code ⇄ id の境界だけを見る素の select にする。
vi.mock("@/features/mycombo/components/CharacterSelector", () => ({
  default: ({
    selectedCharacterId,
    onChange,
    placeholder,
    ariaLabel,
  }: {
    selectedCharacterId: number | null;
    onChange: (id: number) => void;
    placeholder?: string;
    ariaLabel?: string;
  }) => (
    <select
      data-testid="character-select"
      aria-label={ariaLabel}
      value={selectedCharacterId ?? ""}
      onChange={(e) => onChange(Number(e.target.value))}
    >
      <option value="">{placeholder}</option>
      <option value="1">ryu</option>
    </select>
  ),
}));

const moves: Move[] = [
  {
    id: 1,
    characterId: 1,
    code: "crouching_medium_kick",
    category: "normal",
    isAerial: false,
    setupOnly: false,
    isDerived: false,
    nameJa: "しゃがみ中K",
  },
  {
    id: 2,
    characterId: 1,
    code: "hashogeki_heavy",
    category: "special",
    isAerial: false,
    setupOnly: false,
    isDerived: false,
    nameJa: "強波掌撃",
  },
];
vi.mock("@/features/moves/api", () => ({
  useMovesByCharacter: (id: number | undefined) => ({ data: id ? moves : undefined }),
}));

const resolveResult: IntakeResolveResponse = {
  characterCode: "ryu",
  movesAvailable: true,
  summary: { totalSteps: 3, resolved: 1, unresolved: 2 },
  combos: [
    {
      comboIndex: 1,
      steps: [
        {
          stepOrder: 1,
          rawText: "中足ラッシュ",
          tokens: "?",
          nameCandidate: "しゃがみ中K(ラッシュ)",
          confidence: "低",
          note: "ラッシュ",
          moveCode: "",
          resolved: false,
          resolvedVia: "",
          candidates: ["crouching_medium_kick", "hashogeki_heavy"],
        },
        {
          stepOrder: 2,
          rawText: "強ハショー",
          tokens: "d dr r plus p_h",
          nameCandidate: "強波掌撃",
          confidence: "高",
          note: "",
          moveCode: "hashogeki_heavy",
          resolved: true,
          resolvedVia: "token",
          candidates: [],
        },
        {
          stepOrder: 3,
          rawText: "謎",
          tokens: "?",
          nameCandidate: "?",
          confidence: "低",
          note: "",
          moveCode: "",
          resolved: false,
          resolvedVia: "",
          candidates: [],
        },
      ],
    },
  ],
};

const resolveMutate = vi.fn(
  (_req: unknown, opts?: { onSuccess?: (d: IntakeResolveResponse) => void }) => {
    opts?.onSuccess?.(resolveResult);
  },
);
vi.mock("@/features/intake/api", () => ({
  useIntakeResolve: () => ({ mutate: resolveMutate, isPending: false, isError: false }),
  useIntakeBuildCsv: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
}));

const copyPlainText = vi.fn(async (_text: string) => {});
vi.mock("@/features/combo-io/clipboard", () => ({
  copyPlainText: (text: string) => copyPlainText(text),
}));

import IntakeHelperPage from "./IntakeHelperPage";

const PASTED = "| 1 | 1 | 中足ラッシュ | ? | しゃがみ中K(ラッシュ) | 低 | ラッシュ |";

function renderPage() {
  return render(
    <MemoryRouter useTransitions={false}>
      <IntakeHelperPage />
    </MemoryRouter>,
  );
}

// 属性に載る文言(placeholder ・aria-label ・title ・optgroup の label)も固定する。
function attrTexts(root: HTMLElement): string[] {
  const out: string[] = [];
  root.querySelectorAll("[placeholder],[aria-label],[title],optgroup[label]").forEach((el) => {
    for (const a of ["placeholder", "aria-label", "title", "label"]) {
      const v = el.getAttribute(a);
      if (v) out.push(`${a}=${v}`);
    }
  });
  return out;
}

function selectAndResolve() {
  fireEvent.change(screen.getByTestId("character-select"), { target: { value: "1" } });
  fireEvent.change(screen.getByPlaceholderText(/Markdown/), { target: { value: PASTED } });
  fireEvent.click(screen.getByTestId("intake-resolve"));
}

describe("IntakeHelperPage の文言(M51-02b)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    try {
      window.localStorage.clear();
    } catch {
      // 使えない環境では何もしない。
    }
  });
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage("ja");
    });
  });

  it("ja: 移す前と同じ文言(本文と属性)", () => {
    const { container } = renderPage();
    selectAndResolve();
    expect(container.textContent).toMatchInlineSnapshot(`
      "他から引っ越し(他のアプリ・メモ・表計算から)自分の形式で記録したコンボを取り込むための補助画面です。 ① キャラとコンボのメモを入力して「プロンプトをコピー」で得たプロンプトをお使いの AI に貼り、メモを正規化してもらいます(メモは AI 側で貼り付けても構いません)。 ② その出力(表)をここに貼って「照合」すると、技コードへの厳密照合を行います。 引けなかった行は下の一覧で技を指定するか、取り込まない行は「除外」してから、既存の取込動線へ進みます。1. キャラとコンボを入力し、プロンプトをコピーキャラクター選択してくださいryuあなたのコンボのメモここに入力するとコピーするプロンプトへ一緒に入ります(この欄は保存されません)。 空のままコピーして、あとで AI 側に貼り付けても構いません。あなた独自のルール(任意)あなたの別名・書き方のクセを書くと、コピーするプロンプトへ一緒に渡します(この端末に保存されます)。 コピーしたプロンプトはそのまま使わなくても構いません。一部を整えたり、ここにルールを足したりして使ってください。うまく取り込めないとき: メモの書き方のコツ(3 つ)回数表記を展開する: 「2弱P×2〜3」のような回数つき表記は、 「2弱P > 2弱P > 2弱P」のように 1 回ずつに展開してください。コンボの切れ目を明示する: 1 コンボ 1 行にする・行頭に番号を付けるなどして、 切れ目が分かるようにしてください。分岐を行単位に戻す: 1 本の始動から複数の締めに枝分かれする書き方は、 分岐ごとに独立した行へ戻してください。【分岐している例（そのままだと取り込みにくい）】
      中足ラッシュ
      - 強P > 強波掌撃 > 中竜巻
      - 強P > 引き強P > 強昇竜
      - 強P > 引き強P > 強K > 強P > 強昇竜 > SA3
      - [端が近いと] 強P > 引き強P > 中昇竜 > SA3

      【行単位に戻した例（取り込みやすい）】
      - 中足ラッシュ > 強P > 強波掌撃 > 中竜巻
      - 中足ラッシュ > 強P > 引き強P > 強昇竜
      - 中足ラッシュ > 強P > 引き強P > 強K > 強P > 強昇竜 > SA3
      - [端が近いと] 中足ラッシュ > 強P > 引き強P > 中昇竜 > SA3プロンプトをコピー1 つの AI サービスで上手くいかない場合は、別の AI サービスでも試してください。 出力の安定度は AI やコンボの書き方によって変わります(特定のサービスに限りません)。2. AI の出力(表)を貼り付けて照合| 1 | 1 | 中足ラッシュ | ? | しゃがみ中K(ラッシュ) | 低 | ラッシュ |貼り付けがうまくいかないとき: 取り込める形式の例各行が「1 行 = 1 ステップ」で、行の先頭がコンボ番号(半角数字)、列は パイプ | 区切り(タブ区切りでも取り込めます)の形なら取り込めます。各行が改行で分かれていることが重要です。一部の AI は、画面では表に見えてもコピーすると 1 行に潰れて改行が消えることがあります。 その状態では取り込めません。もう一度コピーし直す・「プレーンなパイプ表で出して」と AI に頼む・ 貼り付け後に各行が改行されているか確認する、のいずれかを試してください。取り込める例(この形):| # | ステップ | 元の表記 | トークン列 | 技名の候補 | 確信度 | 備考 |
      |---|---|---|---|---|---|---|
      | 1 | 1 | 中足ラッシュ | ? | しゃがみ中K(ラッシュ) | 低 | ラッシュは語彙で表現できないため ? |
      | 1 | 2 | 強P | p_h | 立ち強P | 高 |  |
      | 1 | 3 | 強ハショー | d dr r plus p_h | 強波掌撃 | 高 | ハショー＝波掌撃 |
      | 1 | 4 | 中タツ | d dl l plus k_m | 中竜巻旋風脚 | 高 | タツ＝竜巻旋風脚 |
      | 2 | 1 | 中足ラッシュ | ? | しゃがみ中K(ラッシュ) | 低 | ラッシュは語彙で表現できないため ? |
      | 2 | 2 | 強P | p_h | 立ち強P | 高 |  |
      | 2 | 3 | 引き強P | l plus p_h | 立ち強P | 低 | 後ろ入力として解釈 |
      | 2 | 4 | 強波動K | d dr r plus k_h | 強上段足刀蹴り | 中 | 波動K＝足刀の別名ルール |この例から入るコンボ(2 本):コンボ #1: 中足ラッシュ → 立ち強P → 強波掌撃 → 中竜巻旋風脚コンボ #2: 中足ラッシュ → 立ち強P → 引き強P(立ち強P) → 強上段足刀蹴り※「中足ラッシュ」の行はトークンが ?(ラッシュは語彙で表せない)のため、 照合後は「未解決」で表示されます。下の一覧の「技(move_code)」で しゃがみ中K を選ぶと解決します (使わない場合は「除外」でも構いません)。それ以外の行は自動で解決します。照合3. 照合結果を確認・解決全 3 ステップ / 解決  1 / 未解決 2コンボ #1#元の表記トークン列技名候補確信度状態技(move_code)除外1中足ラッシュ?しゃがみ中K(ラッシュ)低 *未解決(候補 2 件)(未解決)しゃがみ中K（通常技） — crouching_medium_kick強波掌撃（必殺技） — hashogeki_heavyしゃがみ中K（通常技） — crouching_medium_kick強波掌撃（必殺技） — hashogeki_heavy2強ハショーd dr r plus p_h強波掌撃高トークンで解決(未解決)しゃがみ中K（通常技） — crouching_medium_kick強波掌撃（必殺技） — hashogeki_heavy3謎??低未解決(候補なし)(未解決)しゃがみ中K（通常技） — crouching_medium_kick強波掌撃（必殺技） — hashogeki_heavy取込プレビューへ進む未解決の 2 行を「技の指定」で解決するか「除外」にすると、取込プレビューへ進めます。"
    `);
    expect(attrTexts(container)).toMatchInlineSnapshot(`
      [
        "aria-label=キャラクター",
        "placeholder=自分の書き方のままで構いません。1 コンボ 1 行がおすすめです。
      例: 中足ラッシュ > 強P > 引き強P > 強昇竜",
        "placeholder=例: 「屈中P」は「しゃがみ中P」のこと / 「弱昇竜」は「昇竜拳(弱)」のこと",
        "placeholder=AI が出力した表(Markdown のパイプ表)をそのまま貼り付けてください",
        "aria-label=照合結果",
        "title=ラッシュ",
        "title=候補が 2 件あり、1 件に絞れませんでした。下の「候補」から選んでください。",
        "aria-label=ステップ 1 の技を指定",
        "label=候補(2 件)",
        "label=すべての技",
        "aria-label=ステップ 1 を取込から除外",
        "aria-label=ステップ 2 の技を指定",
        "label=すべての技",
        "aria-label=ステップ 2 を取込から除外",
        "title=一致する技が見つかりませんでした。技名を確かめて「すべての技」から選んでください。",
        "aria-label=ステップ 3 の技を指定",
        "label=すべての技",
        "aria-label=ステップ 3 を取込から除外",
      ]
    `);
  });

  it("en: 画面の文言は英語。見本(取り込める例)だけが日本語のまま data-i18n-data に入る", async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    const { container } = renderPage();
    selectAndResolve();
    const text = container.textContent ?? "";
    expect(text).toContain("Move in from elsewhere (other apps, notes, spreadsheets)");
    expect(text).toContain("3 steps / resolved 1 / unresolved 2");
    expect(text).toContain("Unresolved (2 candidates)");
    expect(text).toContain("Resolved by tokens");
    expect(text).toContain("Combo #1: ");
    // 技の選択肢: カテゴリは英語、技名はデータ(nameJa)のまま。
    expect(text).toContain("しゃがみ中K (Normal) — crouching_medium_kick");
    expect(screen.getByLabelText("Choose the move for step 1")).toBeTruthy();
    expect(
      container.querySelector('[title^="There are 2 candidates"]'),
    ).toBeTruthy();

    // 見本は日本語のまま(プロンプトの出力形式の見本)。
    const examples = [...container.querySelectorAll('[data-i18n-data="intake-example"]')].map(
      (el) => el.textContent ?? "",
    );
    expect(examples[0]).toContain("| # | ステップ | 元の表記 | トークン列 | 技名の候補 | 確信度 | 備考 |");
    expect(examples).toContain("中足ラッシュ → 立ち強P → 強波掌撃 → 中竜巻旋風脚");
    expect(examples).toContain("中足ラッシュ");
    expect(examples).toContain("しゃがみ中K");

    // 見本 ・データ(貼付欄 ・照合結果の表の中身 ・技名)を除いた面に日本語が残らない。
    const clone = container.cloneNode(true) as HTMLElement;
    clone
      .querySelectorAll('[data-i18n-data], textarea, tbody, select, [data-testid="character-select"]')
      .forEach((el) => el.remove());
    expect(clone.textContent).not.toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);
  });

  it("en でも照合へ送る貼付テキストは日本語のまま(言語で変えない)", async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    renderPage();
    selectAndResolve();
    expect(resolveMutate).toHaveBeenCalledTimes(1);
    expect(resolveMutate.mock.calls[0]?.[0]).toEqual({ characterCode: "ryu", text: PASTED });
  });

  it("en でもコピーするプロンプトは日本語のまま(キャラ名も nameJa)", async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    renderPage();
    fireEvent.change(screen.getByTestId("character-select"), { target: { value: "1" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy prompt" }));
    });
    const prompt = copyPlainText.mock.calls[0]?.[0] ?? "";
    expect(prompt.startsWith("あなたは格闘ゲーム「ストリートファイター6」")).toBe(true);
    expect(prompt).toContain("\n\nリュウ\n\n");
    expect(prompt).toContain("- しゃがみ中K（通常技）");
  });
});
