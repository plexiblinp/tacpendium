#!/usr/bin/env bash
# check-go-test-count1.sh — Go のテストの呼び出しが -count=1 を持つかを見る(決定論・read-only)
#
# 背景(M45-02 §1.2-1・2 ／ followup `stop-test-hook-lacks-count-1`・`ci-count1-machine-check`):
#   -count=1 が無いと Go のテスト結果キャッシュが効き、「実行していないのに緑」になる。
#   終了コードは両方 0 であり、**テストも lint も型検査も区別できない**(DES-002 §11.3 の契約 1)。
#   実測(2026-10-04・4 CPU): go test -count=1 ./... = 35 秒 ／ go test ./... = 0.7 秒(全パッケージ cached)。
#   着手前は CI(pr-checks.yml)だけが -count=1 を持ち、Makefile の test-go / test-go-debug と、
#   それを呼ぶ Stop フックは持っていなかった。**戻っても気づく経路が無かった。**
#
# 本スクリプトが検査すること:
#   [M] Makefile のレシピ行(タブ始まり)の `go test` がすべて -count=1 を持つ。
#       test-go と test-go-debug の 2 ターゲットが在ること(空回りの検出)。
#   [W] .github/workflows/*.yml のコメントでない行の `go test` がすべて -count=1 を持つ。
#       少なくとも 1 行あること(空回りの検出)。
#   [H] .claude/hooks/stop-test.sh のコメントでない行が `make test-go` を呼び、
#       `go test` を直に呼ぶ行があればそれも -count=1 を持つ。
#   [D] 手順書(AGENTS.md・docs/process/rules-commands-and-env.md・製造 CLI 3 本＝
#       .claude/commands/implement_plan.md ・implement_plan_full.md ・incorporate_plan.md)の
#       コードフェンス内の `go test` がすべて -count=1 を持つ(後任がコピーする形を正しく保つ)。
#       ★意図して置いた悪い例は、行末に印 `# 悪い例` を付けると数えない(除いた行数は出力に出す)。
#       印は行末に限る(行の途中の `# 悪い例` は印として読まない)。
#
# 使い方:
#   bash scripts/check-go-test-count1.sh
#   bash scripts/check-go-test-count1.sh --self-test
#
# 終了コード: 0=違反なし / 1=違反あり ・自己検査に不合格 / 2=実行エラー
#
# 限界: 文字列の検査である。`go test` を変数経由で組み立てる形・別名のスクリプトは見ない。
#   `go test -run X ./pkg` のような絞り込みの例も -count=1 を求める(キャッシュの緑は絞っても起きる)。
#   [D] の対象は上の 5 本だけである。DEVELOPMENT.md ・その他の .claude/commands/ の例は見ない。
#   製造 CLI 3 本は束 3 で例を直し、束 4(2026-10-21・followup `count1-check-d-covers-cli-commands`)で
#   対象へ足した。★フェンスの外(本文のインラインコード)の悪い例は、もともと [D] の対象外である。
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

command -v python3 >/dev/null 2>&1 || { echo "ERROR: python3 が必要です" >&2; exit 2; }

PY_CHECK='
import re, sys, glob, os

root = sys.argv[1]
os.chdir(root)
# コマンドとしての呼び出しだけを拾う(直後に引数・フラグ・パスが続く)。
# ⇒ step 名 `name: go test`・見出し `echo "### go test"`・メッセージ `go test 失敗` は数えない。
GOTEST = re.compile(r"\bgo test\s+[-./$A-Za-z]")
# -count=1 そのものだけを認める(-count=10 等を通さない。レビュー低-2)。
COUNT1 = re.compile(r"-count=1(?![0-9])")
FENCE = re.compile(r"^\s*(```|~~~)")
# 意図して置いた悪い例の印(行末に限る)。
BAD_EXAMPLE = re.compile(r"#\s*悪い例\s*$")
DOCS = (
    "AGENTS.md",
    "docs/process/rules-commands-and-env.md",
    ".claude/commands/implement_plan.md",
    ".claude/commands/implement_plan_full.md",
    ".claude/commands/incorporate_plan.md",
)
bad = 0

def ng(msg):
    global bad
    bad += 1
    print("NG  " + msg)

def read(p):
    try:
        return open(p, encoding="utf-8").read().split("\n")
    except OSError:
        return None

# [M] Makefile
lines = read("Makefile")
if lines is None:
    ng("Makefile が無い")
else:
    n = 0
    for i, l in enumerate(lines, 1):
        if l.startswith("\t") and GOTEST.search(l):
            n += 1
            if not COUNT1.search(l):
                ng(f"Makefile:{i} の go test に -count=1 が無い: {l.strip()}")
    for t in ("test-go", "test-go-debug"):
        if not any(re.match(rf"^{re.escape(t)}\s*:", l) for l in lines):
            ng(f"Makefile にターゲット {t} が無い(検査が空回りしている)")
    print(f"[M] Makefile のレシピの go test: {n} 行")

# [W] workflows
n = 0
for p in sorted(glob.glob(".github/workflows/*.yml")):
    for i, l in enumerate(read(p) or [], 1):
        if l.lstrip().startswith("#"):
            continue
        # step ・job の名前はラベルであって呼び出しではない(例 `- name: go test -tags=debug`)。
        if re.match(r"^\s*(-\s+)?name:", l):
            continue
        if GOTEST.search(l):
            n += 1
            if not COUNT1.search(l):
                ng(f"{p}:{i} の go test に -count=1 が無い: {l.strip()}")
print(f"[W] workflows の go test: {n} 行")
if n == 0:
    ng("workflows に go test の行が 1 本も無い(検査が空回りしているか、CI から go test が消えた)")

# [H] Stop フック
hook = ".claude/hooks/stop-test.sh"
lines = read(hook)
if lines is None:
    ng(f"{hook} が無い")
else:
    code = [(i, l) for i, l in enumerate(lines, 1) if not l.lstrip().startswith("#")]
    if not any(re.search(r"\bmake test-go(?![-\w])", l) for _, l in code):
        ng(f"{hook} が make test-go を呼んでいない(-count=1 は Makefile の 1 か所で持つ)")
    for i, l in code:
        if GOTEST.search(l) and not COUNT1.search(l):
            ng(f"{hook}:{i} が go test を -count=1 無しで直に呼ぶ: {l.strip()}")
    print(f"[H] {hook}: make test-go 経由")

# [D] 手順書のコードフェンス
n = 0
skipped = 0
for p in DOCS:
    lines = read(p)
    if lines is None:
        ng(f"{p} が無い")
        continue
    fence = False
    for i, l in enumerate(lines, 1):
        if FENCE.match(l):
            fence = not fence
            continue
        if fence and GOTEST.search(l):
            if BAD_EXAMPLE.search(l):
                skipped += 1
                continue
            n += 1
            if not COUNT1.search(l):
                ng(f"{p}:{i} のコード例の go test に -count=1 が無い: {l.strip()}")
print(f"[D] 手順書のコード例の go test: {n} 行(行末の印 `# 悪い例` で除いた行: {skipped})")
print(f"__BAD__{bad}")
'

run_check() {  # ルート
  python3 -c "$PY_CHECK" "$1"
}

self_test() {
  local tmp st_fail=0 out
  tmp="$(mktemp -d)" || { echo "ERROR: mktemp 失敗" >&2; exit 2; }
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" EXIT
  mkdir -p "$tmp/.github/workflows" "$tmp/.claude/hooks" "$tmp/.claude/commands" "$tmp/docs/process"
  printf 'test-go:\n\tgo test -count=1 ./...\n\ntest-go-debug:\n\tgo test -count=1 -tags=debug ./...\n' > "$tmp/Makefile"
  printf 'jobs:\n  t:\n    name: go test\n    steps:\n      - name: go test -tags=debug\n      # go test ./... はコメント(数えない)\n      - run: go test -count=1 ./...\n      - run: echo "### go test"\n' > "$tmp/.github/workflows/pr.yml"
  printf '#!/usr/bin/env bash\n# go test ./... はコメント\nout="$(make test-go 2>&1)"; summary+="go test 失敗:"\n' > "$tmp/.claude/hooks/stop-test.sh"
  printf '# a\n\ngo test ./... は本文(フェンス外は数えない)\n\n```bash\ngo test -count=1 ./...\n```\n' > "$tmp/AGENTS.md"
  cp "$tmp/AGENTS.md" "$tmp/docs/process/rules-commands-and-env.md"
  cp "$tmp/AGENTS.md" "$tmp/.claude/commands/implement_plan_full.md"
  cp "$tmp/AGENTS.md" "$tmp/.claude/commands/incorporate_plan.md"
  # 製造 CLI の 1 本には、行末に印を付けた悪い例を置く(陰性対照＝印のある行は除く)
  printf '# a\n\n```bash\ngo test -count=1 ./...\ngo test ./... 2>&1 | grep -v ok  # 悪い例\n```\n' > "$tmp/.claude/commands/implement_plan.md"

  echo "## 自己検査(陽性対照・陰性対照)"
  echo
  out=$(run_check "$tmp")
  if printf '%s' "$out" | grep -q '^__BAD__0$'; then
    echo "OK  陰性対照(4 面すべて -count=1。コメント・フェンス外・step 名・メッセージ・行末に印 # 悪い例 のある行は数えない) → 緑"
  else echo "NG  陰性対照が赤になった"; printf '%s\n' "$out"; st_fail=1; fi

  local -a cases=(
    "Makefile|s/go test -count=1 -tags=debug/go test -tags=debug/|Makefile:5 の go test に -count=1 が無い|Makefile の test-go-debug から外した"
    ".github/workflows/pr.yml|s/run: go test -count=1/run: go test/|pr.yml:7 の go test に -count=1 が無い|workflow から外した"
    ".claude/hooks/stop-test.sh|s/make test-go/go test .\\/.../|make test-go を呼んでいない|フックが go test を直に呼ぶ"
    "docs/process/rules-commands-and-env.md|s/^go test -count=1/go test/|rules-commands-and-env.md:6 のコード例|手順書のコード例から外した"
    "Makefile|s/^test-go-debug:/test-go-dbg:/|ターゲット test-go-debug が無い|ターゲットが消えた(空回り)"
    "Makefile|s/-count=1 -tags=debug/-count=10 -tags=debug/|Makefile:5 の go test に -count=1 が無い|-count=10 に化けた"
    ".claude/hooks/stop-test.sh|s/make test-go 2/make test-go-debug 2/|make test-go を呼んでいない|フックが test-go-debug だけを呼ぶ"
    ".claude/commands/implement_plan.md|s/  # 悪い例\$//|implement_plan.md:5 のコード例|製造 CLI の悪い例から印を外した"
    ".claude/commands/incorporate_plan.md|s/^go test -count=1/go test/|incorporate_plan.md:6 のコード例|製造 CLI のコード例から外した"
  )
  local c file expr want label
  for c in "${cases[@]}"; do
    IFS='|' read -r file expr want label <<<"$c"
    cp "$tmp/$file" "$tmp/$file.orig"
    sed -i "$expr" "$tmp/$file"
    out=$(run_check "$tmp")
    if printf '%s' "$out" | grep -qF "$want" && ! printf '%s' "$out" | grep -q '^__BAD__0$'; then
      echo "OK  陽性対照($label) → 赤"
    else echo "NG  陽性対照($label)を検出できなかった"; printf '%s\n' "$out"; st_fail=1; fi
    mv "$tmp/$file.orig" "$tmp/$file"
  done

  echo
  if [ "$st_fail" -eq 0 ]; then echo "自己検査: 合格(陽性は赤・陰性は緑)"; return 0; fi
  echo "自己検査: 不合格"; return 1
}

case "${1:-}" in
  --self-test) self_test; exit $? ;;
  "") ;;
  *) echo "ERROR: 不明な引数: $1" >&2; exit 2 ;;
esac

echo "# Go のテストの -count=1 の検査"
echo
echo "対象 commit: \`$(git rev-parse --short HEAD 2>/dev/null || echo unknown)\`"
echo

OUT="$(run_check "$ROOT")" || { echo "ERROR: 検査を実行できなかった(未実行)" >&2; exit 2; }
printf '%s\n' "$OUT" | grep -v '^__BAD__'
BAD="$(printf '%s' "$OUT" | sed -n 's/^__BAD__//p')"
[ -n "$BAD" ] || { echo "ERROR: 件数行が得られなかった(未実行)" >&2; exit 2; }
echo
if [ "$BAD" -eq 0 ]; then
  echo "結果: 違反なし"
  exit 0
fi
echo "結果: 違反 $BAD 件"
echo
echo "直し方: go test に -count=1 を付ける。フックは go test を直に呼ばず make test-go を呼ぶ(DES-002 §11.3 の契約 1)。"
exit 1
