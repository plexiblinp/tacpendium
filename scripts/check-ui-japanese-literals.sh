#!/usr/bin/env bash
# check-ui-japanese-literals.sh — ロケールの外の「画面に出る日本語」の検査(決定論・read-only)
#
# 何を見るか:
#   `web/src` のテスト以外の `*.ts` / `*.tsx` で、**コメントの外に日本語の文字がある行**を数える
#   (文字列リテラル ・テンプレートの断片 ・JSX のテキスト ・属性の値)。
#   ★ロケール(`web/src/locales/*.json`)は `.json` なので対象に入らない。
#
# なぜ要るか(M51-01・`D-1208`):
#   既存のロケールの検査(`no-japanese-in-en` ・`composed-en` 等)は**ロケールの中だけ**を見る。
#   **ロケールの外に直書きした日本語は、英語を選んでも日本語のまま出るのに、どの検査も赤くならない**
#   (`M51-RESEARCH-01` §2.2＝974 ノード ・879 行。§4.4＝ハードコードの検査は 0 件)。
#   ⇒ 今の件数を床にし、**増えたら赤**にする。減らすのはハードコードを直すサブ(`M51-overview` §3)の手番である。
#
# 使い方:
#   bash scripts/check-ui-japanese-literals.sh              # 既定の対象範囲を検査
#   bash scripts/check-ui-japanese-literals.sh --list       # 該当する行を全件表示(ファイル:行)
#   bash scripts/check-ui-japanese-literals.sh --self-test  # 陽性対照・陰性対照でこのスクリプト自身を検査
#
# 終了コード: 0=ベースラインから増えていない / 1=増えた・自己検査に不合格 / 2=実行できなかった
#
# 対象範囲: `git ls-files` の `web/src/**/*.ts(x)`。次を除く(`M51-RESEARCH-01` §1.3 の分け方):
#   - テスト: パスに `.test.` / `.spec.` を含むもの
#   - 開発用: `export-test-helpers.ts` ・`*.fixture.ts` ・`*.fixture.tsx`(テストだけが import する足場。
#     .tsx は改善レーン 束 15・followup `ui-japanese-literals-fixture-tsx-not-excluded`)
#
# 行の印(除外):
#   行のコメントに `i18n-allow:<理由>` を書くと、その行は数えない(JSX の中は `{/* i18n-allow: … */}`)。
#   **印で除いた行の件数は毎回出力に出す**(印が黙って増えて床が骨抜きになるのを見えるようにする)。
#   ★印は「画面に出ない日本語」(開発用の `console.warn` ・Provider の外での `throw` ・入力の照合用の
#     正規表現)にだけ使う。**画面に出る文言を床から外すために使わない。**
#   ★★印の行の数にも床がある(ALLOW_BASELINE)。**印が増えたら赤**にする——印を足して床を骨抜きにする
#     経路を塞ぐため(M51-01 レビュー 中-1)。印を足すのが正しいときは、理由と一緒に床を上げる。
#
# 依存: python3 のみ(標準ライブラリ)。**未導入なら exit 2 で「未実行」を返す**(教訓 `E-84`)。
#   ★TypeScript の AST を使わないのは、設計卓のセッションに `web/` が無く(sparse-checkout)、
#     `web/node_modules/typescript` に頼る自己検査は `check-artifact-integrity.sh` を赤にするため
#     (M51-01 の Plan で開発者が選んだ＝§9.4-3)。
#
# ベースライン固定型:
#   件数そのものではなく「ベースラインから増えたか」を見る。
#   ★減ったときは「少ない」と知らせるだけにする。床を下げるのは、並走するレーンが無い手番で
#     作業ツリー全体を測ってからである(`D-388` ・`D-335`。`check-import-order.sh` と同じ向き)。
#
# 限界(重要・過信しないこと):
#   - **行単位で数える。** 既に数えている行へ日本語を足しても増えない。1 行に 2 つの断片があっても 1 件。
#   - **字句解析は近似である**(TypeScript の構文解析器ではない)。
#     - 正規表現リテラルは「直前の意味のある字が `( , = : [ ! & | ? { } ; + - * % ~ ^` か
#       行頭 ・`return` 等のとき」に正規表現として読む。それ以外の `/` は割り算として読む。
#     - JSX のテキストの中の `'` ・`"` ・`` ` `` は文字列の始まりとして読んでしまう
#       (例: `<p>Don't</p>`)。**この型の行が在ると、次の同じ引用符までの行が文字列として扱われる。**
#       ⇒ 日本語の有無の判定は変わらない(文字列の中もコメントの外である)が、
#         その区間にあるコメントの中の日本語を数えてしまうことがある。
#   - 文字の範囲は `M51-RESEARCH-01` §1.2 と同じ(ひらがな ・カタカナ ・CJK 統合漢字 ・々〆〤 ・全角英数記号 ・
#     和文の約物)＋ **ハングル**(音節 U+AC00–D7AF ・字母 U+1100–11FF ・互換字母 U+3130–318F ・字母拡張 A/B U+A960–A97F ・U+D7B0–D7FF ・
#     半角 U+FFA0–FFDC。2026-11-06 追加)。
#     **範囲の外の記号(○ ・× ・✓ ・※)だけの断片は数えない。**
#     ★中国語は漢字が CJK 統合漢字の範囲に入るので数える(簡体 ・繁体だけの字形の字も同じ範囲にある。
#       範囲の外＝CJK 拡張 A 〔U+3400–4DBF〕以降の字だけの断片は数えない)。検査の名前は「日本語」のまま
#       (参照が多いため変えない)。
#   - **`git ls-files` を基準にする。** まだ追跡していない新規ファイル(git add の前)は数えない。
#     ⇒ コミットの前に回せば足りる(CI ・設計卓は追跡済みのファイルしか持たない)。
#   - **行を数えるのは `.ts` / `.tsx` だけ。** `?raw` で読む `.txt` は字句解析をせず、**許可の表(TXT_ALLOW)に無い
#     `.txt` に日本語が 1 字でもあれば赤**にする(2026-11-10 改善レーン 束 7。M51-02b レビュー 中-3 の盲点を塞いだ)。
#     ★M51-02b で外部の AI へのプロンプト本文と「取り込める例」の見本を `web/src/features/intake/*.ja.txt` へ
#       移した(開発者の決定＝日本語のまま)。表に在るのはこの 3 本だけ。**画面の文言を `.txt` へ移して床をすり抜けさせないこと。**
#     ★`.txt` 以外の拡張子(`.md` ・`.html` 等)を `?raw` で読む形は見ない(今の `web/src` に無い)。
#   - **床であって証明ではない。** 数えないもの(サーバの `message` ・サーバが組むレシピの語 ・`ja.json` を直に引く箇所
#     〔M51-02c で `jaLabel` ＝lib/ja-label.ts は消えた。残りは外部の AI へのプロンプトのカテゴリ名 ・キーボードの旧い保存値の照合〕)
#     からも日本語は画面に出る(`M51-RESEARCH-01` §2.1 の注 ・§3.1)。
set -uo pipefail

# 実測のベースライン。**目標値ではなく既知の残存件数(行)。**
#   2026-10-24 実測(M51-01): **994 行**(web/src のテスト以外 398 本)。印で除いた行は **7 行**
#     (開発用の console.warn 3 ・Provider の外での throw 1 ・入力の照合用の正規表現の断片 3)。
#   ★M51-RESEARCH-01 §2.2 の 879 行(f9f3f6b)より多いのは、同報告が「開発用 ・照合用」を別に数え、
#     その後に M43-15 ・M53-03 等が直書きを足したためである。★TypeScript の AST(文字列 ・テンプレートの
#     断片 ・JSX のテキスト ・正規表現)で数えた行の集合と、本検査の行の集合が一致することを M51-01 で確かめた。
#   ★★この実測コメントと BASELINE は一緒に直すこと。**数字が 2 か所に在る。**
#   ★本定数は「作業ツリー全体の総数」である。**レーンごとに測って下げてはならない。**
#   2026-10-31 実測(M51-02a): **470 行**(エディタ系 ・プリセット ・技の編集 ・共通部品を訳のキーへ移した。
#     994 → 470 ＝ 524 行減)。残りは M51-02b(確定反撃 ・取込 ・書き出し)と M51-02c(一覧 ・詳細 ・比較 ・
#     ゴミ箱 ・ヘッダ ・zod の文言)の範囲だけである。印の行は **28 行**(下の ALLOW_BASELINE の注記)。
#   2026-11-02 実測(M51-02b): **27 行**(確定反撃 ・取込 ・他から引っ越し ・書き出しを訳のキーへ移した。
#     470 → 27 ＝ 443 行減)。残りはすべて M51-02c の範囲(Header 13 ・`features/combo/schema.ts` 6 ・
#     一覧 ・詳細 ・比較 ・ゴミ箱の部品 8)。印の行は **43 行**。
#     ★外部の AI へのプロンプト本文と「取り込める例」の見本は日本語のまま `features/intake/*.ja.txt` へ移した
#       (`.txt` は本検査の対象外。開発者の決定＝M51-02b §9.4-1 (b))。
#   2026-11-03 実測(M51-02c): **0 行**(共通ヘッダ ・zod の文言 ・一覧 ・詳細 ・比較 ・ゴミ箱の部品を訳のキーへ移した。
#     27 → 0)。★以後、印の無い日本語の行が 1 行でも増えたら赤(M51 の完了の観点 1)。印の行は **43 行**(不変)。
BASELINE=0  # 2026-11-03(M51-02c): 27 → 0
# 印 i18n-allow で除いた行の床。★増えたら赤(上の「行の印」の注記)。
#   2026-10-31(M51-02a): 7 → 28(＋21。すべて照合用)。修飾フラグのサーバの文面(`serverText`。Go の flagText と
#     照合する語)17 ・マイコンボの状態のタグ名(`MYCOMBO_STATUS_TAG_NAMES`。DB のタグ名と照合)3 ・
#     語の区切りの中黒(`text-filter.ts`)1。画面に出る語は別のキーへ分けてある。
#   2026-11-02(M51-02b): 28 → 43(＋15)。書き出しの開発用の throw 8(`capture.ts` 5 ・`pdf.ts` 1 ・`clipboard.ts` 2。
#     runExport が握って形式の名前だけをトーストし、message は画面に出ない)・外部の AI へのプロンプトの 1 行の
#     文 5(`intake/prompt.ts`。行き先はクリップボードだけ＝§9.4-1 (b))・「取り込める例」の見本の技名 2
#     (`intake/examples.ts`。データ。画面では data-i18n-data="intake-example" の要素に入る)。
ALLOW_BASELINE=43  # 2026-11-02(M51-02b): ＋開発用 8 ・プロンプト 5 ・見本の技名 2

# `web/src` の `.txt` で日本語を持ってよいもの(「パス :: 理由」)。★2026-11-10 改善レーン 束 7
#   (followup ui-japanese-literals-txt-blindspot)。`?raw` で読む `.txt` は字句解析の対象外なので、
#   **ここに無い `.txt` に日本語が 1 字でもあれば赤**にする(画面の文言を `.txt` へ移して床をすり抜ける経路を塞ぐ)。
#   ★足すのは「画面の文言ではない」と決めたものだけ(足すこと自体が判断＝開発者の決定を理由に書く)。
TXT_ALLOW=(
  "web/src/features/intake/prompt-body.ja.txt :: 外部の AI へ渡すプロンプトの本文(行き先はクリップボードだけ)。日本語のまま＝開発者の決定(M51-02b §9.4-1 (b))"
  "web/src/features/intake/example-combos.ja.txt :: 「取り込める例」の見本(データ)。日本語のまま＝同上"
  "web/src/features/intake/example-ai-output.ja.txt :: 外部の AI の出力の見本(データ)。日本語のまま＝同上"
)

# txt_judge <パス…>: 各 `.txt` を TXT_ALLOW と照らし、"TXT_NG <path>"(表に無いのに日本語)/
#   "TXT_ALLOWED <path>" / "TXT_OK <path>"(日本語なし)を出す。自己検査からも使う。
txt_judge() {
  [ "$#" -eq 0 ] && return 0
  local line kind path allowed e
  while IFS= read -r line; do
    kind="${line%% *}"; path="${line#* }"
    case "$kind" in
      ERR) printf '%s\n' "$line"; return 2 ;;
      TXT_NOJA) printf 'TXT_OK %s\n' "$path"; continue ;;
    esac
    allowed=0
    for e in "${TXT_ALLOW[@]}"; do [ "${e%% :: *}" = "$path" ] && allowed=1; done
    if [ "$allowed" -eq 1 ]; then printf 'TXT_ALLOWED %s\n' "$path"; else printf 'TXT_NG %s\n' "$path"; fi
  done < <(python3 -c "$PY_SCAN" --txt "$@")
}

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

if ! command -v python3 >/dev/null 2>&1; then
  echo "ERROR: python3 が見つかりません。本検査は未実行です(緑ではありません)。" >&2
  exit 2
fi

# 文字の範囲は M51-RESEARCH-01 §1.2(`no-japanese-in-en.test.ts` とほぼ同じ)。
# 入力: ファイルのパス(複数)。出力: 該当行は "HIT <path>:<line>"、印で除いた行は "ALLOW <path>:<line>"。
PY_SCAN='
import re, sys

# ★2026-11-06(改善レーン 束 6・followup ui-literal-check-hangul): ハングルを足した
#   (音節 U+AC00–D7AF ・字母 U+1100–11FF ・互換字母 U+3130–318F ・字母拡張 A U+A960–A97F ・
#   字母拡張 B U+D7B0–D7FF ・半角 U+FFA0–FFDC。後ろの 3 つは束 6 レビュー 低-5 で足した)。
JA = re.compile("[぀-ゟ゠-ヿ一-鿿々〆〤！-～　-〿・가-힯ᄀ-ᇿ㄰-㆏ꥠ-꥿ힰ-퟿ﾠ-ￜ]")
MARK = "i18n-allow:"
REGEX_PREV = set("(,=:[!&|?{};+-*%~^")
REGEX_KEYWORDS = {"return", "typeof", "case", "do", "else", "in", "of", "void", "yield", "await", "delete", "throw", "new"}

def scan(text):
    hits = set()
    allow = set()
    n = len(text)
    i = 0
    line = 1
    prev = ""        # 直前の意味のある字(正規表現かの判定)
    prev_word = ""   # 直前の識別子(return 等の判定)
    stack = []       # テンプレートの ${ } の入れ子(各要素は "{" の深さ)
    brace = 0
    def note(ch, ln):
        if JA.match(ch):
            hits.add(ln)
    while i < n:
        c = text[i]
        if c == "\n":
            line += 1
            i += 1
            continue
        # 行コメント
        if c == "/" and i + 1 < n and text[i + 1] == "/":
            j = text.find("\n", i)
            if j < 0:
                j = n
            if MARK in text[i:j]:
                allow.add(line)
            i = j
            continue
        # ブロックコメント
        if c == "/" and i + 1 < n and text[i + 1] == "*":
            j = text.find("*/", i + 2)
            if j < 0:
                j = n
            body = text[i:j]
            if MARK in body:
                allow.add(line)
            line += body.count("\n")
            i = j + 2
            continue
        # 正規表現リテラル
        if c == "/" and not (i + 1 < n and text[i + 1] == ">") and (prev == "" or prev in REGEX_PREV or prev_word in REGEX_KEYWORDS):
            j = i + 1
            in_class = False
            closed = False
            body_hits = False
            while j < n and text[j] != "\n":
                d = text[j]
                if d == "\\":
                    if j + 1 < n and JA.match(text[j + 1]):
                        body_hits = True
                    j += 2
                    continue
                if d == "[":
                    in_class = True
                elif d == "]":
                    in_class = False
                elif d == "/" and not in_class:
                    closed = True
                    break
                if JA.match(d):
                    body_hits = True
                j += 1
            if closed:
                # 行内で閉じた＝正規表現リテラル
                if body_hits:
                    hits.add(line)
                i = j + 1
                prev = "/"
                prev_word = ""
                continue
            # 行内で閉じない＝正規表現ではない(JSX のテキストの中の "/" 等)。1 字のコードとして読む
            prev = "/"
            prev_word = ""
            i += 1
            continue
        # 文字列
        if c in "\x27\"":
            q = c
            j = i + 1
            while j < n and text[j] != q:
                if text[j] == "\\":
                    j += 2
                    continue
                if text[j] == "\n":
                    line += 1
                else:
                    note(text[j], line)
                j += 1
            i = j + 1
            prev = q
            prev_word = ""
            continue
        # テンプレート(本体)。${ に入ったら stack へ積み、対応する } で戻る
        if c == "`":
            i += 1
            while i < n:
                d = text[i]
                if d == "\\":
                    i += 2
                    continue
                if d == "`":
                    i += 1
                    break
                if d == "$" and i + 1 < n and text[i + 1] == "{":
                    stack.append(brace)
                    brace += 1
                    i += 2
                    break
                if d == "\n":
                    line += 1
                else:
                    note(d, line)
                i += 1
            prev = "`"
            prev_word = ""
            continue
        if c == "{":
            brace += 1
        elif c == "}":
            brace -= 1
            if stack and brace == stack[-1]:
                stack.pop()
                # テンプレートの本体へ戻る
                i += 1
                while i < n:
                    d = text[i]
                    if d == "\\":
                        i += 2
                        continue
                    if d == "`":
                        i += 1
                        break
                    if d == "$" and i + 1 < n and text[i + 1] == "{":
                        stack.append(brace)
                        brace += 1
                        i += 2
                        break
                    if d == "\n":
                        line += 1
                    else:
                        note(d, line)
                    i += 1
                prev = "`"
                prev_word = ""
                continue
        # コード(JSX のテキストを含む)
        note(c, line)
        if c.isalnum() or c == "_" or c == "$":
            j = i
            while j < n and (text[j].isalnum() or text[j] in "_$"):
                j += 1
            prev_word = text[i:j]
            prev = "a"
            for ch in text[i:j]:
                note(ch, line)
            i = j
            continue
        if not c.isspace():
            prev = c
            prev_word = ""
        i += 1
    return hits, allow

# ★--txt: `.txt` は字句解析をせず、ファイルのどこかに日本語(同じ JA の範囲)があるかだけを見る(束 7)
if len(sys.argv) > 1 and sys.argv[1] == "--txt":
    for path in sys.argv[2:]:
        try:
            with open(path, encoding="utf-8") as f:
                text = f.read()
        except (OSError, UnicodeDecodeError) as e:  # UTF-8 でない .txt は「未実行」(緑にしない＝束 7 レビュー 低-1)
            print("ERR " + path + ": " + str(e))
            sys.exit(2)
        print(("TXT_JA " if JA.search(text) else "TXT_NOJA ") + path)
    sys.exit(0)

for path in sys.argv[1:]:
    try:
        with open(path, encoding="utf-8") as f:
            text = f.read()
    except OSError as e:
        print("ERR " + path + ": " + str(e))
        sys.exit(2)
    hits, allow = scan(text)
    for ln in sorted(hits):
        if ln in allow:
            print("ALLOW %s:%d" % (path, ln))
        else:
            print("HIT %s:%d" % (path, ln))
'

# 対象の選別(標準入力のパスを読み、対象だけを出す)。自己検査からも使う。
select_targets() {
  grep -E '\.(ts|tsx)$' \
    | grep -vE '\.(test|spec)\.' \
    | grep -vE '(^|/)export-test-helpers\.ts$' \
    | grep -vE '\.fixture\.tsx?$'
}

scan_files() {
  python3 -c "$PY_SCAN" "$@"
}

run_self_test() {
  local tmp st_fail=0 out
  tmp="$(mktemp -d)" || return 1
  trap 'rm -rf "$tmp"' RETURN
  ok() { printf 'ok  %s\n' "$1"; }
  ng() { printf 'NG  %s\n' "$1"; st_fail=1; }
  hits_of() { scan_files "$1" | grep -c '^HIT ' ; }
  allows_of() { scan_files "$1" | grep -c '^ALLOW ' ; }

  echo "## 自己検査(陽性対照・陰性対照)"

  # 陽性: JSX のテキスト
  printf 'export const A = () => <p>保存しました</p>;\n' > "$tmp/jsx.tsx"
  [ "$(hits_of "$tmp/jsx.tsx")" = "1" ] && ok "陽性対照(JSX のテキスト) → 数える" || ng "陽性対照(JSX のテキスト)が数えられない"

  # 陽性: 属性
  printf 'export const B = () => <button aria-label="閉じる" />;\n' > "$tmp/attr.tsx"
  [ "$(hits_of "$tmp/attr.tsx")" = "1" ] && ok "陽性対照(属性の値) → 数える" || ng "陽性対照(属性の値)が数えられない"

  # 陽性: テンプレートの断片(${ } の後ろ)
  printf 'const n = 1;\nexport const s = `${n} 件`;\n' > "$tmp/tpl.ts"
  [ "$(hits_of "$tmp/tpl.ts")" = "1" ] && ok "陽性対照(テンプレートの \${} の後ろ) → 数える" || ng "陽性対照(テンプレートの断片)が数えられない"

  # 陽性: 単一引用符の文字列
  printf "export const t = 'エラー';\n" > "$tmp/sq.ts"
  [ "$(hits_of "$tmp/sq.ts")" = "1" ] && ok "陽性対照(単一引用符の文字列) → 数える" || ng "陽性対照(単一引用符の文字列)が数えられない"

  # 陽性: ハングルの直書き(2026-11-06・followup ui-literal-check-hangul)
  printf 'export const K = () => <p>저장했습니다</p>;\n' > "$tmp/hangul.tsx"
  [ "$(hits_of "$tmp/hangul.tsx")" = "1" ] && ok "陽性対照(ハングルの直書き) → 数える" || ng "陽性対照(ハングルの直書き)が数えられない"

  # 陽性: ハングルの互換字母だけ(ㅋ)
  printf "export const j = 'ㅋㅋ';\n" > "$tmp/jamo.ts"
  [ "$(hits_of "$tmp/jamo.ts")" = "1" ] && ok "陽性対照(ハングルの互換字母) → 数える" || ng "陽性対照(ハングルの互換字母)が数えられない"

  # 陽性: 半角のハングル(ﾡ U+FFA1)
  printf "export const h = 'ﾡ';\n" > "$tmp/hw.ts"
  [ "$(hits_of "$tmp/hw.ts")" = "1" ] && ok "陽性対照(半角のハングル) → 数える" || ng "陽性対照(半角のハングル)が数えられない"

  # 陰性: 行コメント ・ブロックコメント ・JSX のコメント
  cat > "$tmp/comment.tsx" <<'EOF'
// 日本語の行コメント
/* 日本語の
   ブロックコメント */
export const C = () => <p>{/* JSX の中のコメント */}ok</p>;
EOF
  [ "$(hits_of "$tmp/comment.tsx")" = "0" ] && ok "陰性対照(コメントの中) → 数えない" || ng "陰性対照(コメントの中)を数えた"

  # 陰性: 英語だけ ・範囲の外の記号
  printf 'export const D = () => <p>Saved ✓ ×</p>;\n' > "$tmp/en.tsx"
  [ "$(hits_of "$tmp/en.tsx")" = "0" ] && ok "陰性対照(英語 ・範囲の外の記号) → 数えない" || ng "陰性対照(英語)を数えた"

  # 陰性: コメントの中の引用符で状態が崩れない
  cat > "$tmp/quote-in-comment.ts" <<'EOF'
// it's a comment with a quote
export const e = "ok";
// 日本語のコメント
EOF
  [ "$(hits_of "$tmp/quote-in-comment.ts")" = "0" ] && ok "陰性対照(コメントの中の引用符) → 状態が崩れない" || ng "陰性対照(コメントの中の引用符)で状態が崩れた"

  # 陰性: 割り算の後ろのコメント(正規表現と取り違えない)
  printf 'export const f = (a: number) => a / 2; // 半分にする\n' > "$tmp/div.ts"
  [ "$(hits_of "$tmp/div.ts")" = "0" ] && ok "陰性対照(割り算の後ろのコメント) → 数えない" || ng "陰性対照(割り算)を正規表現と読んだ"

  # 印: 印のある行は除き、ALLOW として出す
  printf 'console.warn("開発用の警告"); // i18n-allow: 開発用\nexport const g = "表示";\n' > "$tmp/allow.ts"
  [ "$(hits_of "$tmp/allow.ts")" = "1" ] && [ "$(allows_of "$tmp/allow.ts")" = "1" ] \
    && ok "印のある行 → 除き、件数を ALLOW に出す" || ng "印のある行の扱いが違う"

  # 対象の選別: テスト ・開発用を除く
  out="$(printf '%s\n' a.tsx a.test.tsx b.spec.ts lib/export-test-helpers.ts x.fixture.ts c.ts d.json | select_targets | tr '\n' ' ')"
  [ "$out" = "a.tsx c.ts " ] && ok "対象の選別(テスト ・開発用 ・.json を除く)" || ng "対象の選別が違う: '$out'"

  # 対象の選別: .fixture.tsx(束 15)。陽性＝足場の .tsx は除く ／ 陰性＝名前が .fixture.tsx で終わらないものは除かない
  out="$(printf '%s\n' y.fixture.tsx | select_targets | tr '\n' ' ')"
  [ "$out" = "" ] && ok "陽性対照(.fixture.tsx の足場) → 除く" || ng ".fixture.tsx が除かれない: '$out'"
  out="$(printf '%s\n' z.fixtures.tsx | select_targets | tr '\n' ' ')"
  [ "$out" = "z.fixtures.tsx " ] && ok "陰性対照(.fixtures.tsx ・.fixture.tsx で終わらない) → 除かない" || ng ".fixture.tsx で終わらないものを除いた: '$out'"

  # .txt(束 7): 表に無い .txt の日本語は赤 ・表に在れば許す ・日本語が無ければ問わない
  printf 'ボタンの文言を移した\n' > "$tmp/moved.txt"
  printf 'prompt body のつもり\n' > "$tmp/allowed.txt"
  printf 'English only ✓\n' > "$tmp/en.txt"
  local saved=("${TXT_ALLOW[@]}")
  TXT_ALLOW=("$tmp/allowed.txt :: 自己検査")
  out="$(txt_judge "$tmp/moved.txt" "$tmp/allowed.txt" "$tmp/en.txt" | sed "s#$tmp/##" | tr '\n' ' ')"
  TXT_ALLOW=("${saved[@]}")
  [ "$out" = "TXT_NG moved.txt TXT_ALLOWED allowed.txt TXT_OK en.txt " ] \
    && ok "陽性対照(表に無い .txt の日本語) → 赤 ／ 陰性対照(表に在る ・日本語なし) → 問わない" \
    || ng ".txt の判定が違う: '$out'"
  # UTF-8 でない .txt(Shift_JIS 等)は読めない ⇒ 実行エラー(2)。緑にしない(束 7 レビュー 低-1)
  printf '\x83\x7b\x83\x5e\x83\x93\n' > "$tmp/sjis.txt"
  local rc=0
  txt_judge "$tmp/sjis.txt" >/dev/null || rc=$?
  [ "$rc" = 2 ] && ok "陽性対照(UTF-8 でない .txt) → 実行エラー(緑にしない)" || ng "UTF-8 でない .txt の扱いが違う(rc=$rc)"

  if [ "$st_fail" -eq 0 ]; then
    echo "自己検査: 合格(陽性は数え・陰性は数えない)"
    return 0
  fi
  echo "自己検査: 不合格"
  return 1
}

MODE="check"
case "${1:-}" in
  --self-test) MODE="self-test" ;;
  --list) MODE="list" ;;
  "") ;;
  *) echo "ERROR: 不明な引数: $1" >&2; exit 2 ;;
esac

if [ "$MODE" = "self-test" ]; then
  run_self_test
  exit $?
fi

mapfile -t FILES < <(git ls-files -- 'web/src/**/*.ts' 'web/src/**/*.tsx' 'web/src/*.ts' 'web/src/*.tsx' | select_targets)
if [ "${#FILES[@]}" -eq 0 ]; then
  echo "ERROR: 対象ファイルが 0 本です(web/src が無い?)。本検査は未実行です(緑ではありません)。" >&2
  exit 2
fi

RESULT="$(scan_files "${FILES[@]}")" || {
  echo "ERROR: 走査に失敗しました。本検査は未実行です(緑ではありません)。" >&2
  echo "$RESULT" >&2
  exit 2
}
TOTAL="$(printf '%s\n' "$RESULT" | grep -c '^HIT ')"
ALLOWED="$(printf '%s\n' "$RESULT" | grep -c '^ALLOW ')"

echo "# ロケールの外の日本語(画面に出うる行)の検査"
echo "対象 commit: $(git rev-parse --short HEAD 2>/dev/null || echo '?')"
echo "対象範囲: web/src のテスト以外の *.ts / *.tsx ${#FILES[@]} 本"
echo "現在 $TOTAL 行 / ベースライン $BASELINE 行(印 i18n-allow で除いた行: $ALLOWED)"

if [ "$MODE" = "list" ]; then
  printf '%s\n' "$RESULT" | sed -n 's/^HIT /  /p'
  echo "--- 印で除いた行 ---"
  printf '%s\n' "$RESULT" | sed -n 's/^ALLOW /  /p'
fi

# .txt(束 7): 字句解析はしない。表(TXT_ALLOW)に無い .txt に日本語があれば赤
mapfile -t TXT_FILES < <(git ls-files -- 'web/src/**/*.txt' 'web/src/*.txt')
TXT_RESULT="$(txt_judge "${TXT_FILES[@]}")" || {
  echo "ERROR: .txt の走査に失敗しました。本検査は未実行です(緑ではありません)。" >&2
  echo "$TXT_RESULT" >&2
  exit 2
}
TXT_NG="$(printf '%s\n' "$TXT_RESULT" | grep -c '^TXT_NG ')"
TXT_ALLOWED="$(printf '%s\n' "$TXT_RESULT" | grep -c '^TXT_ALLOWED ')"
echo ".txt: ${#TXT_FILES[@]} 本(表で許した日本語 $TXT_ALLOWED 本 / 表に無いのに日本語 $TXT_NG 本)"
for e in "${TXT_ALLOW[@]}"; do
  p="${e%% :: *}"
  [ -e "$p" ] || echo "  注: 表(TXT_ALLOW)に在るがファイルが無い: $p(表の行を見直す。赤にはしない)"
done
if [ "$TXT_NG" -gt 0 ]; then
  printf '%s\n' "$TXT_RESULT" | sed -n 's/^TXT_NG /NG  表に無い .txt に日本語: /p'
  echo "結果: 違反あり"
  echo "    → 画面に出る文言はロケール(web/src/locales/*.json)へ置き、t() で引く。画面の文言ではないと決めた"
  echo "      .txt だけ、理由を添えて本スクリプトの TXT_ALLOW に足す。"
  exit 1
fi

if [ "$ALLOWED" -gt "$ALLOW_BASELINE" ]; then
  echo "NG  印 i18n-allow の行がベースライン $ALLOW_BASELINE から $((ALLOWED - ALLOW_BASELINE)) 行増えた"
  echo "結果: 違反あり"
  echo "    → 印は画面に出ない日本語(開発用 ・照合用)にだけ付ける。正しいなら理由を添えて ALLOW_BASELINE を上げる。"
  exit 1
fi
if [ "$TOTAL" -gt "$BASELINE" ]; then
  echo "NG  ベースラインから $((TOTAL - BASELINE)) 行増えた"
  echo "結果: 違反あり"
  echo "    → 画面に出る文言は ロケール(web/src/locales/*.json)へ置き、t() で引くこと(DES-002 §5.4)。"
  echo "      増えた行は --list で確かめる。画面に出ない日本語(開発用 ・照合用)だけは行に"
  echo "      'i18n-allow:<理由>' の印を付けてよい。"
  exit 1
fi
if [ "$TOTAL" -lt "$BASELINE" ]; then
  echo "OK  ベースラインより $((BASELINE - TOTAL)) 行少ない"
fi
echo "結果: 違反なし"
exit 0
