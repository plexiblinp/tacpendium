#!/usr/bin/env bash
# check-followup-backlog.sh — followup 台帳の異形な表を、表ヘッダ基準で走査する(read-only)
#
# 使い方:
#   bash scripts/check-followup-backlog.sh
#   bash scripts/check-followup-backlog.sh --file /tmp/followup-backlog.md
#   bash scripts/check-followup-backlog.sh --self-test
#
# 終了コード: 0=走査完了（情報提供型） / 1=自己検査で対照不成立 / 2=実行エラー
# 未解決項目が存在すること自体は正常なので、件数では失敗させない。読めない行と判定不能行を
# 必ず表示し、人が安全側で確認できるようにする。
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

TARGET="docs/handover/followup-backlog.md"
SELF_TEST=0

while [ $# -gt 0 ]; do
  case "$1" in
    --file)
      [ $# -ge 2 ] && [ -n "${2:-}" ] || { echo "ERROR: --file に値がありません" >&2; exit 2; }
      TARGET="$2"
      shift 2
      ;;
    --self-test) SELF_TEST=1; shift ;;
    *) echo "ERROR: 不明な引数: $1" >&2; exit 2 ;;
  esac
done

command -v python3 >/dev/null 2>&1 || { echo "ERROR: python3 が必要です" >&2; exit 2; }

scan() {
  python3 - "$1" <<'PYEOF'
import re
import sys
from collections import Counter

path = sys.argv[1]
try:
    lines = open(path, encoding="utf-8").read().splitlines()
except OSError as exc:
    print(f"ERROR: {path} を読めません: {exc}", file=sys.stderr)
    raise SystemExit(2)

# ★「閉じた」(2026-10-21・改善レーン 束 4・followup followup-check-close-word)。前任までの注記は
#   「【日付 閉じた＝…】」で閉じた行が多く、旧版はそれらを開いたまま(または判定不能)と数えていた。
DONE_WORDS = r'(?:解消済み|解決済み|完了済み|解消|解決|完了|対応不要|クローズ|閉じた|実施済み|実施済|着手不要)'
OPEN_WORDS = r'(?:未着手|着手中|未解消|部分解消|部分完了|半分解消|ほぼ解消|保留|暫定運用中|暫定|要確認|解消不能|継続)'
DATED_STATE = re.compile(
    rf'(?:【|\[)?\s*\d{{4}}-\d{{2}}-\d{{2}}[\s・／/★*]*(?P<state>{OPEN_WORDS}|{DONE_WORDS})'
)
LEADING_DONE = re.compile(rf'^{DONE_WORDS}(?:\b|[（(・＝=:：／/]|済|で)')
LEADING_OPEN = re.compile(rf'^{OPEN_WORDS}(?:\b|[（(・＝=:：／/]|$)')

def cells(line):
    body = line.strip()
    if body.startswith('|'):
        body = body[1:]
    if body.endswith('|'):
        body = body[:-1]
    return [cell.strip() for cell in re.split(r'(?<!\\)\|', body)]

def is_sep(line):
    return re.match(r'^\|[\s:|-]+\|\s*$', line.strip()) is not None

def plain(text):
    return re.sub(r'^[\s*`~★]+', '', text).strip()

def ident(text):
    return re.sub(r'[*`~\s]', '', text)[:52]

def classify(status, tail):
    combined = " | ".join([status, *tail])
    dated = list(DATED_STATE.finditer(combined))
    if dated:
        state = plain(dated[-1].group('state'))
        if re.match(OPEN_WORDS, state):
            return 'open', '日付付きの最終更新が未完了'
        return 'resolved', '日付付きの最終更新が完了'
    lead = plain(status)
    if LEADING_OPEN.match(lead):
        return 'open', '状態セル先頭が未完了'
    if LEADING_DONE.match(lead):
        return 'resolved', '状態セル先頭が完了'
    return 'uncertain', '確定印なし'

section = '(節見出しの前)'
active = None
tables = []
unreadable = []
uncertain = []
counts = Counter()
pipe_rows = 0
# ★表から切り離された `|` 行(2026-10-01・followup followup-backlog-detached-rows-invisible-to-checker)。
#   表の途中の空行 ・引用ブロック ・段落の直後に置かれた行は Markdown の表として描画されず、
#   母数にも入らない。旧版は黙って読み飛ばしていた(2026-09-23 の実査で 42 行)。
detached = []
in_fence = False

for index, line in enumerate(lines):
    line_no = index + 1
    next_line = lines[index + 1] if index + 1 < len(lines) else ''
    if re.match(r'^ {0,3}(`{3,}|~{3,})', line):
        in_fence = not in_fence
        active = None
        continue
    if in_fence:
        continue
    if line.startswith('## '):
        section = line[3:].strip()
        active = None
        continue
    if not line.startswith('|'):
        active = None
        continue
    pipe_rows += 1
    if is_sep(line):
        continue
    row = cells(line)
    if active is None and not is_sep(next_line):
        prev = lines[index - 1] if index > 0 else ''
        if not prev.strip():
            why = '直前が空行'
        elif prev.startswith('|'):
            why = '直前の行も切り離されている'
        elif prev.lstrip().startswith('>'):
            why = '直前が引用ブロック'
        else:
            why = '直前が段落'
        detached.append((section, line_no, ident(row[0]) if row else '(空)', why))
        continue
    if is_sep(next_line):
        state_positions = [i for i, cell in enumerate(row) if '状態' in cell]
        status_idx = max(state_positions) if state_positions else None
        active = {
            'section': section,
            'line': line_no,
            'columns': len(row),
            'status': status_idx + 1 if status_idx is not None else None,
            'rows': 0,
            'unreadable': 0,
        }
        tables.append(active)
        continue
    if active is None:
        continue
    if len(row) != active['columns']:
        active['unreadable'] += 1
        reason = '区切り過多（未エスケープ | の可能性）' if len(row) > active['columns'] else '区切り不足'
        unreadable.append((section, line_no, ident(row[0]) if row else '(空)', len(row), active['columns'], reason))
        continue
    active['rows'] += 1
    if active['status'] is None:
        continue
    status_idx = active['status'] - 1
    result, reason = classify(row[status_idx], row[status_idx + 1:])
    counts[result] += 1
    if result == 'uncertain':
        uncertain.append((section, line_no, ident(row[0]), plain(row[status_idx])[:100], reason))

population = sum(table['rows'] + table['unreadable'] for table in tables)
readable = sum(table['rows'] for table in tables)
state_tables = [table for table in tables if table['status'] is not None]
state_population = sum(table['rows'] + table['unreadable'] for table in state_tables)
state_readable = sum(table['rows'] for table in state_tables)

print('# followup-backlog 走査')
print()
print('## 母数（判定結果より先に表示）')
print()
print(f'- 物理行: **{len(lines)}**')
print(f'- Markdown の `|` 行: **{pipe_rows}**')
print(f'- Markdown 表: **{len(tables)}**')
print(f'- 全表のデータ行: **{population}**（構造を読めた {readable} / 読めなかった {len(unreadable)}）')
print(f'- 状態列を持つ表: **{len(state_tables)}**')
print(f'- 状態判定対象データ行: **{state_population}**（読めた {state_readable} / 読めなかった {sum(t["unreadable"] for t in state_tables)}）')
print(f'- 表から切り離された `|` 行（表として描画されず、上の母数にも入らない）: **{len(detached)}**')
print()
print('## 表の形（ヘッダ実測）')
print()
print('| 節 | ヘッダ行 | 列数 | 状態列（1始まり） | 読めた行 | 読めない行 |')
print('|---|---:|---:|---:|---:|---:|')
for table in tables:
    sec = table['section'].replace('|', r'\|')
    status = table['status'] if table['status'] is not None else '—'
    print(f"| {sec} | {table['line']} | {table['columns']} | {status} | {table['rows']} | {table['unreadable']} |")
print()
print('## 判定結果')
print()
print(f"- 開いている: **{counts['open']}**")
print(f"- 解決済み: **{counts['resolved']}**")
print(f"- 判定不能（安全側で開いているものとして扱う）: **{counts['uncertain']}**")
print()
print('## 読めなかった行')
print()
if unreadable:
    for sec, line_no, row_id, got, want, reason in unreadable:
        print(f'- L{line_no} `{row_id}` — {sec}: {reason}（{got} 列、ヘッダ {want} 列）')
else:
    print('- なし')
print()
print('## 表から切り離された行')
print()
if detached:
    for sec, line_no, row_id, why in detached:
        print(f'- L{line_no} `{row_id}` — {sec}: {why}（ヘッダ行と区切り行の下に続いていない）')
else:
    print('- なし')
print()
print('## 判定不能行')
print()
if uncertain:
    for sec, line_no, row_id, status, reason in uncertain:
        safe_status = status.replace('`', '\\`')
        print(f'- L{line_no} `{row_id}` — {sec}: {reason} / 状態「{safe_status}」')
else:
    print('- なし')
print()
print('情報提供型: 未解決件数や判定不能件数では失敗させません。')
PYEOF
}

self_test() {
  local tmp out rc=0
  tmp="$(mktemp -d)" || { echo "ERROR: mktemp 失敗" >&2; return 2; }
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" EXIT

  cat > "$tmp/backlog.md" <<'EOF'
# fixture

## A. 五列表

| ID | 内容 | 割付 | 状態 | 出所 |
|---|---|---|---|---|
| open | x | y | 未着手。本文は用意済み | z |
| partial | x | y | 部分完了 | z |
| suggestion | x | y | 未着手（再発しなければクローズしてよい） | z |
| later | x | y | 未着手 ★★【2026-09-06 解消＝D-751】 | z |
| closed | x | y | 未着手 【2026-10-20 閉じた＝D-1186】 | z |

| ID | 内容 | 状態 |
|---|---|---|
| odd | セル内 x | y | 未着手 |
EOF
  # 陽性対照: 表の途中へ空行を 1 つ挿し込むと、その下の行は表から切り離される
  awk '{ print } /^\| partial / { print "" }' "$tmp/backlog.md" > "$tmp/detached.md"

  out="$(scan "$tmp/backlog.md")" || return 2
  echo "## 自己検査(陽性対照・陰性対照)"
  echo
  if grep -q '状態判定対象データ行: \*\*6\*\*（読めた 5 / 読めなかった 1）' <<<"$out"; then
    echo 'OK  母数を判定結果より先に表示し、読めない行も母数へ含める'
  else
    echo 'NG  母数が 6（読めた 5 / 読めない 1）にならない'; rc=1
  fi
  if grep -q '状態列を持つ表: \*\*2\*\*' <<<"$out"; then
    echo 'OK  同じ節の列構成が違う 2 表を、それぞれのヘッダで読む'
  else
    echo 'NG  同じ節の 2 表を検出できない'; rc=1
  fi
  if grep -q '開いている: \*\*3\*\*' <<<"$out" && grep -q '解決済み: \*\*2\*\*' <<<"$out"; then
    echo 'OK  陽性対照: 説明中の「済み／完了／クローズ」は解決扱いせず、日付付き後段更新だけを優先する'
  else
    echo 'NG  完了判定の陽性対照（open=3 / resolved=2）が成立しない'; rc=1
  fi
  if grep -q 'L12 `closed`' <<<"$out"; then
    echo 'NG  陽性対照: 「【日付 閉じた＝…】」の行を判定不能として出した'; rc=1
  elif grep -q '解決済み: \*\*2\*\*' <<<"$out"; then
    echo 'OK  陽性対照: 「【日付 閉じた＝…】」を完了の語として読む（旧版は open=4 / resolved=1 になる）'
  else
    echo 'NG  「【日付 閉じた＝…】」を完了の語として読めない'; rc=1
  fi
  if grep -q '区切り過多（未エスケープ | の可能性）' <<<"$out"; then
    echo 'OK  陽性対照: 未エスケープ | による列崩れを読めない行として出す'
  else
    echo 'NG  未エスケープ | の列崩れを検出できない'; rc=1
  fi
  if grep -q '表から切り離された `|` 行（表として描画されず、上の母数にも入らない）: \*\*0\*\*' <<<"$out"; then
    echo 'OK  陰性対照: 空行の無い表では切り離された行が 0'
  else
    echo 'NG  空行の無い表で切り離された行を数えた'; rc=1
  fi
  local out2
  out2="$(scan "$tmp/detached.md")" || return 2
  if grep -q '表から切り離された `|` 行（表として描画されず、上の母数にも入らない）: \*\*3\*\*' <<<"$out2" \
     && grep -q 'L10 `suggestion` — A. 五列表: 直前が空行' <<<"$out2"; then
    echo 'OK  陽性対照: 表の途中へ空行を挿すと、下の 3 行を切り離された行として出す'
  else
    echo 'NG  空行で切り離された行を検出できない'; rc=1
  fi
  if [ "$rc" -eq 0 ]; then
    echo
    echo '自己検査: 合格(陽性は赤・陰性は緑)'
  else
    echo
    echo '自己検査: 不合格'
  fi
  return "$rc"
}

if [ "$SELF_TEST" -eq 1 ]; then
  self_test
  exit $?
fi

[ -f "$TARGET" ] || { echo "ERROR: $TARGET がありません" >&2; exit 2; }
scan "$TARGET"
