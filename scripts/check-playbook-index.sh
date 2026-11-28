#!/usr/bin/env bash
# check-playbook-index.sh — playbook の索引 ⇄ 本文の節の対応を見る(決定論・read-only)
#
# 背景(followup `playbook-index-body-sync-unchecked`・`M46-03` 設計伝達レポート §4-5):
#   `design-instruction-playbook.md` は 3.0.0(`M46-03`)から **索引**になり、本文は作業の種類ごとの
#   `playbook-*.md` へ分かれた。索引は元の節の見出しを元の番号のまま残し、各見出しの下に
#   「**本文** → `<ファイル>` §N」の 1 行だけを置く。
#   **本文だけに節を足して索引を忘れると、その節は「playbook §N」で引けないが、どの検査も赤にならない。**
#   (§18.7 の「本文と索引を同じ手番で直す」は人の規則であり、機械の担保が無かった)
#
# 既存の検査で足りない理由(2026-10-01 実測):
#   `grep -l 'playbook-common\|design-instruction-playbook' scripts/*.sh` は check-instruction-format.sh 等に当たるが、
#   いずれも禁則表現 ・版数の照合であり、索引の見出しと本文の見出しを突き合わせる処理は 1 つも無い。
#   check-doc-refs.sh はファイルの実在しか見ず、§番号の実在は見ない。
#
# 本スクリプトが検査すること(`M46-03` 完了報告 §6 の [2] ・[3] を、基点コミットに依らない常設の形へ移した):
#   [A] 本文 → 索引: playbook-*.md の `## N.` と `### 4.N` ・`### 4A` 等(索引が見出しとして持つ階層)の番号が、
#       すべて索引の見出しに在る(本文だけに足した節を捕まえる)
#   [B] 索引 → 本文: 索引の各見出しの下の「**本文** → `<ファイル>` §N」が指すファイルに、§N の見出しが在る
#
# 使い方:
#   bash scripts/check-playbook-index.sh
#   bash scripts/check-playbook-index.sh --self-test
#
# 終了コード: 0=違反なし / 1=違反あり ・自己検査に不合格 / 2=実行エラー
#
# 限界: 番号の対応しか見ない。見出しの文言 ・本文の中身が合っているかは見ない。
#   フェンス(``` / ~~~)の中の見出しは数えない(埋め込みテンプレートの `## 1.` 等を拾わないため)。
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

INDEX="docs/handover/design-instruction-playbook.md"
BODY_GLOB="docs/handover/playbook-*.md"

command -v python3 >/dev/null 2>&1 || { echo "ERROR: python3 が必要です" >&2; exit 2; }

PY_CHECK='
import re, sys, glob

index_path, body_glob = sys.argv[1], sys.argv[2]
SEC = re.compile(r"^([0-9]+[A-Z]|[0-9]+(?:\.[0-9]+)*)(?=[\s.)（(]|$)")
FENCE = re.compile(r"^\s*(```|~~~)")
POINTER = re.compile(r"`(docs/[^`]+\.md)` §([0-9]+[A-Z]?(?:\.[0-9]+)*)")

def headings(path, levels):
    out = []
    fence = False
    lines = open(path, encoding="utf-8").read().split("\n")
    for n, line in enumerate(lines):
        if FENCE.match(line):
            fence = not fence
            continue
        if fence:
            continue
        m = re.match(r"^(#{2,5}) (.*)$", line)
        if not m or len(m.group(1)) not in levels:
            continue
        s = SEC.match(m.group(2).strip())
        if s:
            out.append((s.group(1), n, len(m.group(1))))
    return out, lines

def indexed_level(sec, level):
    # 索引が見出しとして持つ階層 = `## N.` と、§4 の `### 4.N` ・`### 4A`
    return level == 2 or (level == 3 and (sec.startswith("4.") or re.fullmatch(r"4[A-Z]", sec)) and sec.count(".") <= 1)

idx_heads, idx_lines = headings(index_path, (2, 3, 4))
idx_ids = {sec for sec, _, _ in idx_heads}
bad = 0

body_files = sorted(glob.glob(body_glob))
missing = []
for f in body_files:
    heads, _ = headings(f, (2, 3))
    for sec, n, level in heads:
        if indexed_level(sec, level) and sec not in idx_ids:
            missing.append((f, n + 1, sec))
print(f"[A] 本文 {len(body_files)} ファイルの節のうち、索引の見出しに無い番号: {len(missing)}")
for f, ln, sec in missing:
    print(f"NG  {f}:{ln} §{sec} が索引({index_path})の見出しに無い")
bad += len(missing)

checked = 0
broken = []
cache = {}
for sec, n, _ in idx_heads:
    # 見出しの直後(空行を飛ばした最初の行)をポインタ行として読む
    k = n + 1
    while k < len(idx_lines) and not idx_lines[k].strip():
        k += 1
    line = idx_lines[k] if k < len(idx_lines) else ""
    if not line.startswith("**本文**"):
        continue
    for f, num in POINTER.findall(line):
        checked += 1
        if f not in cache:
            try:
                cache[f] = {s for s, _, _ in headings(f, (2, 3, 4, 5))[0]}
            except OSError:
                cache[f] = None
        if cache[f] is None:
            broken.append((sec, f"{f} が存在しない"))
        elif num not in cache[f]:
            broken.append((sec, f"{f} に §{num} の見出しが無い"))
print(f"[B] 索引のポインタ {checked} 件のうち、指す先に見出しが無いもの: {len(broken)}")
for sec, why in broken:
    print(f"NG  索引 §{sec} → {why}")
bad += len(broken)
if checked == 0:
    print("NG  索引のポインタが 1 件も読めない(書式が変わったか、検査が空回りしている)")
    bad += 1
print(f"__BAD__{bad}")
'

run_check() {  # 索引, 本文の glob
  python3 -c "$PY_CHECK" "$1" "$2"
}

self_test() {
  local tmp st_fail=0 out
  tmp="$(mktemp -d)" || { echo "ERROR: mktemp 失敗" >&2; exit 2; }
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" EXIT
  mkdir -p "$tmp/docs"
  printf '# idx\n\n## 1. 役割\n\n**本文** → `docs/pb-a.md` §1\n\n## 4. 原則\n\n**本文** → `docs/pb-a.md` §4\n\n### 4.1 一\n\n**本文** → `docs/pb-a.md` §4.1\n' > "$tmp/idx.md"
  printf '# a\n\n## 1. 役割\n\n### 1.1 小節(索引に載らない階層)\n\n## 4. 原則\n\n### 4.1 一\n\n```\n## 9. フェンス内(数えない)\n```\n' > "$tmp/docs/pb-a.md"

  echo "## 自己検査(陽性対照・陰性対照)"
  echo
  # ポインタは `docs/...` の相対パスなので、対照は tmp へ移って回す
  out=$(cd "$tmp" && python3 -c "$PY_CHECK" idx.md 'docs/pb-*.md')
  if printf '%s' "$out" | grep -q '^__BAD__0$'; then
    echo "OK  陰性対照(索引と本文が対応 ・小節とフェンス内は数えない) → 緑"
  else echo "NG  陰性対照が赤になった"; printf '%s\n' "$out"; st_fail=1; fi

  printf '\n## 5. 本文だけに足した節\n' >> "$tmp/docs/pb-a.md"
  out=$(cd "$tmp" && python3 -c "$PY_CHECK" idx.md 'docs/pb-*.md')
  if printf '%s' "$out" | grep -q 'pb-a.md:[0-9]* §5 が索引'; then
    echo "OK  陽性対照(本文だけに節を足した) → 赤"
  else echo "NG  本文だけに足した節を検出できなかった"; st_fail=1; fi

  sed -i 's/§4.1$/§4.9/' "$tmp/idx.md"
  out=$(cd "$tmp" && python3 -c "$PY_CHECK" idx.md 'docs/pb-*.md')
  if printf '%s' "$out" | grep -q '§4.9 の見出しが無い'; then
    echo "OK  陽性対照(索引のポインタが無い節を指す) → 赤"
  else echo "NG  指す先の無いポインタを検出できなかった"; st_fail=1; fi

  echo
  if [ "$st_fail" -eq 0 ]; then echo "自己検査: 合格(陽性は赤・陰性は緑)"; return 0; fi
  echo "自己検査: 不合格"; return 1
}

case "${1:-}" in
  --self-test) self_test; exit $? ;;
  "") ;;
  *) echo "ERROR: 不明な引数: $1" >&2; exit 2 ;;
esac

[ -f "$INDEX" ] || { echo "ERROR: $INDEX が無い" >&2; exit 2; }

echo "# playbook の索引 ⇄ 本文の検査"
echo
echo "対象 commit: \`$(git rev-parse --short HEAD 2>/dev/null || echo unknown)\` / 索引 \`$INDEX\` / 本文 \`$BODY_GLOB\`"
echo

OUT="$(run_check "$INDEX" "$BODY_GLOB")" || { echo "ERROR: 検査を実行できなかった(未実行)" >&2; exit 2; }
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
echo "直し方: 本文に節を足したら索引にも同じ番号の見出しと「**本文** → \`<ファイル>\` §N」の 1 行を足す(playbook §18.7)。"
exit 1
