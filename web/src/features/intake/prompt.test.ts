import { describe, expect, it } from "vitest";

import { buildIntakePrompt } from "./prompt";
import type { Move } from "@/features/moves/types";

function move(partial: Partial<Move>): Move {
  return {
    id: 1,
    characterId: 1,
    code: "standing_light_punch",
    category: "normal",
    isAerial: false,
    setupOnly: false,
    isDerived: false,
    ...partial,
  };
}

describe("buildIntakePrompt", () => {
  const moves = [
    move({ code: "crouching_medium_punch", category: "normal", nameJa: "しゃがみ中P" }),
    move({ code: "hadoken_light", category: "special", nameJa: "波動拳(弱)" }),
  ];

  it("キャラ名と技一覧(技名・カテゴリ)を埋め込み、内部コードは技一覧に載せない", () => {
    const prompt = buildIntakePrompt("リュウ", moves);
    expect(prompt).toContain("リュウ");
    expect(prompt).toContain("しゃがみ中P（通常技）");
    expect(prompt).toContain("波動拳(弱)（必殺技）");
    // 技一覧は技名/カテゴリのみ。move_code(内部コード)を渡さない(M17-04 §4.6)。
    expect(prompt).not.toContain("crouching_medium_punch");
    expect(prompt).not.toContain("hadoken_light");
  });

  it("死守事項の文言(パイプ表出力・コードを書かない・? 許容・24 種語彙)を含む", () => {
    const prompt = buildIntakePrompt("リュウ", moves);
    expect(prompt).toContain("Markdown 表（パイプ | 区切り）");
    expect(prompt).toContain("技コード（move_code）を生成・確定してはいけません");
    expect(prompt).toMatch(/推測で埋めず/);
  });

  it("nameJa 未登録なら code をフォールバック表示する", () => {
    const prompt = buildIntakePrompt("リュウ", [move({ code: "some_move", nameJa: null })]);
    expect(prompt).toContain("some_move（通常技）");
  });

  it("カスタム別名があれば辞書として同梱する(無ければ省略)", () => {
    const withAlias = buildIntakePrompt("リュウ", moves, ["屈中P = しゃがみ中P"]);
    expect(withAlias).toContain("あなたの別名辞書");
    expect(withAlias).toContain("屈中P = しゃがみ中P");

    const without = buildIntakePrompt("リュウ", moves);
    expect(without).not.toContain("あなたの別名辞書");
  });

  it("技一覧が空なら未登録の旨を出す", () => {
    const prompt = buildIntakePrompt("キャミィ", []);
    expect(prompt).toContain("技データはまだ登録されていません");
  });

  it("(b) 入力整形のお願い 3 件(回数展開・切れ目・分岐の行単位化)を含む", () => {
    const prompt = buildIntakePrompt("リュウ", moves);
    expect(prompt).toContain("回数表記の展開");
    expect(prompt).toContain("コンボの切れ目を明示");
    expect(prompt).toContain("分岐記法の行単位化");
    // 分岐の具体例(before/after)を含む。行単位に戻した後は始動「中足ラッシュ」が各行頭に付く。
    expect(prompt).toContain("中足ラッシュ > 強P > 強波掌撃 > 中竜巻");
    expect(prompt).toContain("中足ラッシュ > 強P > 引き強P > 強K > 強P > 強昇竜 > SA3");
  });

  it("(c) ユーザー独自ルールがあれば末尾へ結合する(空/空白のみなら結合しない)", () => {
    const withRules = buildIntakePrompt("リュウ", moves, [], "屈中P = しゃがみ中P");
    expect(withRules).toContain("あなた独自のルール");
    expect(withRules).toContain("屈中P = しゃがみ中P");

    const noRules = buildIntakePrompt("リュウ", moves);
    expect(noRules).not.toContain("あなた独自のルール");

    const blankRules = buildIntakePrompt("リュウ", moves, [], "   \n  ");
    expect(blankRules).not.toContain("あなた独自のルール");
  });

  it("(c) 自由ルールに $ 特殊置換パターンを含んでも verbatim で結合する(化けない)", () => {
    const tricky = "屈中P$&は $1 として $' 扱う";
    const prompt = buildIntakePrompt("リュウ", moves, [], tricky);
    expect(prompt).toContain(tricky);
  });

  it("(d) コンボメモがあれば本文へ埋め込み、空なら貼付案内プレースホルダを残す", () => {
    const memo = "中足ラッシュ > 強P > 引き強P > 強昇竜";
    const withMemo = buildIntakePrompt("リュウ", moves, [], "", memo);
    expect(withMemo).toContain(memo);
    // メモを入れたら「ここに貼り付けてください」の案内は出さない。
    expect(withMemo).not.toContain("あなたのコンボのメモをそのまま貼り付けてください");

    const noMemo = buildIntakePrompt("リュウ", moves);
    expect(noMemo).toContain("あなたのコンボのメモをそのまま貼り付けてください");
  });
});

// ★全文の固定(M51-02b §9.4-1)。外部の AI に貼るプロンプトは 1 文字も変えない。
//   本文を prompt.ts から prompt-body.ja.txt(?raw)へ移す前に、移す前の PROMPT_BODY を
//   ここへ機械的に写して緑を確かめた(移した後も同じ期待で緑であること＝本文不変の証拠)。
//   ★この写しは「移す前の正」であり、prompt-body.ja.txt を直すときもここは直さない(直すなら意図した変更)。
const PROMPT_BODY_BEFORE_M51_02B = `あなたは格闘ゲーム「ストリートファイター6」のコンボ表記を、機械処理可能なトークン列へ正規化する担当です。

# 最重要の制約（破ってはいけません）

1. あなたの仕事は「曖昧な自由表記」を「候補トークン列」に直すことだけです。
2. 技コード（move_code）を生成・確定してはいけません。 コードの確定はアプリが行います。
   あなたが出すのは「トークン列」と「技名の候補」までです。内部コードは書かないでください。
3. 分からないものは推測で埋めず、? （不明）として出してください。 不明は正常な結果です。
   後段の人間レビューで解決されます。間違った推測は、静かに誤ったデータを作るため有害です。
   「OD（オーバードライブ）」「DR（ドライブラッシュ）」のように下記トークン語彙で表せない概念は必ず ? にします。
4. 対象キャラは下記の 1 体のみです。他キャラの技を出してはいけません。
5. 下記「技一覧」に無い技は出さないでください。無ければ ? （不明）です。

# 対象キャラ

{{CHARACTER}}

# 技一覧（このキャラの技。ここに無い技は存在しません。列: 技名 / カテゴリ）

{{MOVES}}

# トークン語彙（この 24 種と付随ルールだけを使う。空白区切り）

方向（右向き基準）: u  d  l  r  ul  ur  dl  dr
ニュートラル: n
ため: charge_d  charge_l  charge_r
一回転: circle
同時押し連結: plus
別入力: or
連携（▶）: chain
パンチ（任意/弱/中/強）: p  p_l  p_m  p_h
キック（任意/弱/中/強）: k  k_l  k_m  k_h
直前ボタンの長押し: hold
別コマンド併記の区切り: alt_sep
オプション入力: opt_open  opt_close

付随ルール:
- ボタンの強度は語彙側で表す（p_l = 弱P）。「弱」「中」「強」というテキストを別トークンにしない。
- 波動拳のような入力は方向トークンの列として書く（例: 弱波動拳 = d dr r plus p_l）。
- 昇竜拳のような入力（623）も同様（例: 中昇竜拳 = r d dr plus p_m）。
- 立ち技はボタンのみ（例: 立ち中P = p_m）。
- しゃがみ技は方向 d を付ける（例: しゃがみ中P = d plus p_m）。
- ジャンプ攻撃は方向 u 系を付ける（例: ジャンプ強K = u plus k_h）。
- 前・後ろ + ボタンの特殊技は単一方向 + ボタン（例: 前中P = r plus p_m）。
- 語彙に無い記号・語は使わないでください。表現できないものは ? （不明）です。

# 出力形式（Markdown のパイプ表）

1 ステップにつき 1 行の Markdown 表（パイプ | 区切り）で出力してください。出力はこの表だけに
してください（前置き・後書き不要）。列は左から次の 7 列:

| # | ステップ | 元の表記 | トークン列 | 技名の候補 | 確信度 | 備考 |
|---|---------|---------|-----------|-----------|-------|------|

- #: 入力の何件目のコンボか（半角数字。1 から）。
- ステップ: そのコンボの何ステップ目か（半角数字。1 から）。1 コンボが複数ステップなら複数行に分ける。
- 元の表記: 入力の該当部分をそのまま（verbatim）。
- トークン列: 上記語彙のみ・トークン間は半角スペース区切り。表現できなければ ? 。
- 技名の候補: 「技一覧」にある技名をそのまま。一覧に無ければ ? 。内部コードは書かない。複数候補があれば
  最も可能性の高い 1 件だけを書き、残りは備考へ（この列に「A or B」と併記しない）。
- 確信度: 高 / 中 / 低 のいずれか。少しでも迷ったら 低。
- 備考: 迷った理由・複数候補・入力の解釈（あれば。無ければ空欄）。

セルの中にパイプ | を入れないでください（区切りが崩れます）。バッククォートで装飾しないでください。

# 入力の前処理（あなたへのお願い。取り込みやすさが上がります）

正規化の前に、入力メモを次のように整えてください（元の表記自体は「元の表記」列へ verbatim で残します）。

1. 回数表記の展開: 「2弱P×2〜3」のような回数つき表記は、「2弱P > 2弱P > 2弱P」のように
   繰り返し 1 回ずつに展開してください。
2. コンボの切れ目を明示: コンボの切れ目が分かるように、1 コンボ 1 行にする・行頭に番号を付ける
   などしてください。
3. 分岐記法の行単位化: 途中から分岐するコンボ（1 本の始動から複数の締めに枝分かれする書き方）は、
   分岐ごとに独立した行へ戻してください。例:

   【分岐している例（そのままだと取り込みにくい）】
   中足ラッシュ
   - 強P > 強波掌撃 > 中竜巻
   - 強P > 引き強P > 強昇竜
   - 強P > 引き強P > 強K > 強P > 強昇竜 > SA3
   - [端が近いと] 強P > 引き強P > 中昇竜 > SA3

   【行単位に戻した例（取り込みやすい）】
   - 中足ラッシュ > 強P > 強波掌撃 > 中竜巻
   - 中足ラッシュ > 強P > 引き強P > 強昇竜
   - 中足ラッシュ > 強P > 引き強P > 強K > 強P > 強昇竜 > SA3
   - [端が近いと] 中足ラッシュ > 強P > 引き強P > 中昇竜 > SA3

# 入力（あなたのコンボのメモ）

{{COMBOS}}{{USER_RULES}}`;

function expectedPrompt(character: string, moves: string, combos: string, userRules: string): string {
  return PROMPT_BODY_BEFORE_M51_02B.replace("{{CHARACTER}}", () => character)
    .replace("{{MOVES}}", () => moves)
    .replace("{{COMBOS}}", () => combos)
    .replace("{{USER_RULES}}", () => userRules);
}

describe("buildIntakePrompt の全文(移す前と 1 文字も変わらない)", () => {
  const moves = [
    move({ code: "crouching_medium_punch", category: "normal", nameJa: "しゃがみ中P" }),
    move({ code: "hadoken_light", category: "special", nameJa: "波動拳(弱)" }),
    move({ code: "no_name", category: "super_art", nameJa: null }),
  ];

  it("既定(別名・ルール・メモ無し): 貼付案内のプレースホルダが残る", () => {
    expect(buildIntakePrompt("リュウ", moves)).toBe(
      expectedPrompt(
        "リュウ",
        "- しゃがみ中P（通常技）\n- 波動拳(弱)（必殺技）\n- no_name（SA）",
        "（ここに、あなたのコンボのメモをそのまま貼り付けてください）",
        "",
      ),
    );
  });

  it("別名・独自ルール・メモの全部入り", () => {
    expect(
      buildIntakePrompt("ケン", moves, ["屈中P = しゃがみ中P", "弱波 = 波動拳(弱)"], "  屈 = しゃがみ\n", "\n中足ラッシュ > 強P\n"),
    ).toBe(
      expectedPrompt(
        "ケン",
        "- しゃがみ中P（通常技）\n- 波動拳(弱)（必殺技）\n- no_name（SA）" +
          "\n\n# あなたの別名辞書（この表記も上記の技として扱ってよい）\n- 屈中P = しゃがみ中P\n- 弱波 = 波動拳(弱)",
        "中足ラッシュ > 強P",
        "\n\n# あなた独自のルール（この書き方のクセ・別名も考慮してください）\n屈 = しゃがみ",
      ),
    );
  });

  it("技データ無し", () => {
    expect(buildIntakePrompt("キャミィ", [], [], "", "1. 2LP > 2LP")).toBe(
      expectedPrompt("キャミィ", "（このキャラの技データはまだ登録されていません）", "1. 2LP > 2LP", ""),
    );
  });
});
