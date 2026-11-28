#!/usr/bin/env bash
# check-actions-sha-pin.sh — GitHub Actions の外部の `uses:` が 40 桁の SHA ＋ 版のコメントで固定されているか(決定論・read-only)
#
# 何を見るか:
#   `.github/workflows/*.yml` / `*.yaml` の、コメントでない `uses:` の行。外部の参照は次の形でなければ赤:
#     uses: <owner>/<repo>[/<path>]@<40 桁の 16 進(小文字)> # v<版>
#   ★`./` で始まるローカルの参照(再利用ワークフロー等)は対象外。件数だけ出す。
#   ★`docker://` 等の上の形に当たらない参照は赤(固定の仕方を判断してから本検査を直す)。
#
# なぜ要るか(改善レーン 束 7・followup actions-sha-pin-check-script):
#   束 5 で外部の `uses:` をすべて SHA ＋ `# vX.Y.Z` へ固定した(タグは付け替えられるため)。
#   形の検査が使い捨てだったので、タグの参照(`@v4`)へ戻す変更を止める手段が無かった。
#
# 使い方:
#   bash scripts/check-actions-sha-pin.sh              # .github/workflows を検査
#   bash scripts/check-actions-sha-pin.sh --list       # 対象の行を全件表示
#   bash scripts/check-actions-sha-pin.sh --self-test  # 陽性対照・陰性対照でこのスクリプト自身を検査
#
# 終了コード: 0=違反なし / 1=違反あり・自己検査に不合格 / 2=実行できなかった
#
# 限界(過信しないこと):
#   - **形しか見ない。** SHA がその版のタグの指す commit か、そもそも実在するかは見ない(ネットワークを使わない)。
#   - 版のコメントは `# v` で始まることだけを見る(版の値の正しさは見ない)。
#   - 1 行に `uses:` を書く形だけを見る(YAML のフロー形式 `{ uses: … }` は見ない。今の本リポに無い)。
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

# 外部の参照の正しい形(行全体)。値は引用符で囲んでもよい。
GOOD_RE='^[[:space:]]*(-[[:space:]]+)?uses:[[:space:]]*["'"'"']?[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+(/[A-Za-z0-9_./-]+)?@[0-9a-f]{40}["'"'"']?[[:space:]]+#[[:space:]]*v[0-9][^[:space:]]*([[:space:]].*)?$'
USES_RE='^[[:space:]]*(-[[:space:]]+)?uses:'
LOCAL_RE='^[[:space:]]*(-[[:space:]]+)?uses:[[:space:]]*["'"'"']?\./'

# scan <ファイル…>: "BAD <file>:<line>: <行>" ／ "LOCAL …" ／ "GOOD …" を出す
scan() {
  local f n line
  for f in "$@"; do
    n=0
    while IFS= read -r line || [ -n "$line" ]; do
      n=$((n + 1))
      printf '%s' "$line" | grep -qE "$USES_RE" || continue
      if printf '%s' "$line" | grep -qE "$LOCAL_RE"; then
        printf 'LOCAL %s:%d: %s\n' "$f" "$n" "$line"
      elif printf '%s' "$line" | grep -qE "$GOOD_RE"; then
        printf 'GOOD %s:%d: %s\n' "$f" "$n" "$line"
      else
        printf 'BAD %s:%d: %s\n' "$f" "$n" "$line"
      fi
    done < "$f"
  done
}

run_self_test() {
  local tmp st_fail=0
  tmp="$(mktemp -d)" || return 1
  trap 'rm -rf "$tmp"' RETURN
  ok() { printf 'ok  %s\n' "$1"; }
  ng() { printf 'NG  %s\n' "$1"; st_fail=1; }
  bad_of() { scan "$1" | grep -c '^BAD '; }
  local_of() { scan "$1" | grep -c '^LOCAL '; }
  local sha=3d3c42e5aac5ba805825da76410c181273ba90b1
  echo "## 自己検査(陽性対照・陰性対照)"

  # 陽性: タグの参照 ・ブランチ ・短い SHA ・コメントなし ・大文字の SHA ・版でないコメント ・docker://
  printf '      - uses: actions/checkout@v4\n' > "$tmp/tag.yml"
  [ "$(bad_of "$tmp/tag.yml")" = 1 ] && ok "陽性対照(タグの参照 @v4) → 赤" || ng "陽性対照(タグの参照)が赤にならない"
  printf '      - uses: actions/checkout@main # v4\n' > "$tmp/branch.yml"
  [ "$(bad_of "$tmp/branch.yml")" = 1 ] && ok "陽性対照(ブランチの参照 @main) → 赤" || ng "陽性対照(ブランチの参照)が赤にならない"
  printf '      - uses: actions/checkout@3d3c42e # v7.0.1\n' > "$tmp/short.yml"
  [ "$(bad_of "$tmp/short.yml")" = 1 ] && ok "陽性対照(短い SHA) → 赤" || ng "陽性対照(短い SHA)が赤にならない"
  printf '      - uses: actions/checkout@%s\n' "$sha" > "$tmp/nocomment.yml"
  [ "$(bad_of "$tmp/nocomment.yml")" = 1 ] && ok "陽性対照(版のコメントなし) → 赤" || ng "陽性対照(版のコメントなし)が赤にならない"
  printf '      - uses: actions/checkout@%s # pinned\n' "$sha" > "$tmp/notver.yml"
  [ "$(bad_of "$tmp/notver.yml")" = 1 ] && ok "陽性対照(版でないコメント) → 赤" || ng "陽性対照(版でないコメント)が赤にならない"
  printf '      - uses: actions/checkout@%s # v7.0.1\n' "$(printf '%s' "$sha" | tr 'a-f' 'A-F')" > "$tmp/upper.yml"
  [ "$(bad_of "$tmp/upper.yml")" = 1 ] && ok "陽性対照(大文字の SHA) → 赤" || ng "陽性対照(大文字の SHA)が赤にならない"
  printf '      - uses: docker://alpine:3.20\n' > "$tmp/docker.yml"
  [ "$(bad_of "$tmp/docker.yml")" = 1 ] && ok "陽性対照(docker://) → 赤" || ng "陽性対照(docker://)が赤にならない"
  printf '    uses: actions/checkout@v4\n' > "$tmp/job.yml"
  [ "$(bad_of "$tmp/job.yml")" = 1 ] && ok "陽性対照(ダッシュの無い uses:) → 赤" || ng "陽性対照(ダッシュの無い uses:)が赤にならない"

  # 陰性: 正しい形(step ・ダッシュなし ・サブパス ・引用符)・ローカル参照 ・コメントの中の uses:
  cat > "$tmp/good.yml" <<EOF
      - uses: actions/checkout@$sha # v7.0.1
        uses: actions/cache/restore@$sha # v6.1.0
      - uses: "actions/setup-go@$sha" # v7.0.0 (go 1.26)
      # uses: actions/checkout@v4 ← コメントの中は見ない
        run: echo "uses: not-a-step@v1"
EOF
  [ "$(bad_of "$tmp/good.yml")" = 0 ] && ok "陰性対照(正しい形 ・コメント ・run の中) → 緑" || ng "陰性対照(正しい形)を赤にした: $(scan "$tmp/good.yml" | grep '^BAD ')"
  printf '    uses: ./.github/workflows/security-vuln.yml\n' > "$tmp/local.yml"
  [ "$(bad_of "$tmp/local.yml")" = 0 ] && [ "$(local_of "$tmp/local.yml")" = 1 ] \
    && ok "陰性対照(ローカルの参照 ./) → 対象外として数える" || ng "陰性対照(ローカルの参照)の扱いが違う"

  if [ "$st_fail" -eq 0 ]; then
    echo "自己検査: 合格(陽性は赤・陰性は緑)"
    return 0
  fi
  echo "自己検査: 不合格"
  return 1
}

MODE=check
case "${1:-}" in
  --self-test) run_self_test; exit $? ;;
  --list) MODE=list ;;
  "") ;;
  *) echo "ERROR: 不明な引数: $1" >&2; exit 2 ;;
esac

mapfile -t FILES < <(git ls-files -- '.github/workflows/*.yml' '.github/workflows/*.yaml')
if [ "${#FILES[@]}" -eq 0 ]; then
  echo "ERROR: .github/workflows に追跡中のワークフローが 0 本です。本検査は未実行です(緑ではありません)。" >&2
  exit 2
fi
RESULT="$(scan "${FILES[@]}")"
N_GOOD="$(printf '%s\n' "$RESULT" | grep -c '^GOOD ')"
N_LOCAL="$(printf '%s\n' "$RESULT" | grep -c '^LOCAL ')"
N_BAD="$(printf '%s\n' "$RESULT" | grep -c '^BAD ')"

echo "# GitHub Actions の SHA 固定の形の検査"
echo "対象 commit: $(git rev-parse --short HEAD 2>/dev/null || echo '?')"
echo "対象範囲: .github/workflows の ${#FILES[@]} 本"
echo "外部の参照: 固定済み $N_GOOD 行 / 形の外 $N_BAD 行 ／ ローカルの参照(対象外) $N_LOCAL 行"
if [ "$MODE" = list ]; then
  printf '%s\n' "$RESULT" | sed 's/^/  /'
fi
if [ "$((N_GOOD + N_BAD))" -eq 0 ]; then
  echo "ERROR: 外部の uses: が 0 行です(拾い方が壊れた可能性)。本検査は未実行です(緑ではありません)。" >&2
  exit 2
fi
if [ "$N_BAD" -gt 0 ]; then
  printf '%s\n' "$RESULT" | sed -n 's/^BAD /NG  /p'
  echo "結果: 違反あり"
  echo "    → 外部の uses: は「<owner>/<repo>@<40 桁の SHA> # v<版>」で固定する(タグ ・ブランチは付け替えられる)。"
  exit 1
fi
echo "結果: 違反なし"
exit 0
