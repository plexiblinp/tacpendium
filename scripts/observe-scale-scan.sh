#!/usr/bin/env bash
# 規模・健全性 定点観測の機械部を一括実行するスクリプト。
# docs/audits/scale-health-runbook.md §2(固定コマンド集)の機構化。/audit_scale_health コマンドから呼ばれる。
#
# ★runbook §2 の固定コマンドのうち、そのまま回すと系列値を再現しないもの(runbook §4-D の D-2〜D-7)は、
#   系列と連続する数え方で実装してある。runbook のコマンドの値も併記する(*_runbook キー)。
#
# アプリコード・設計書・docs は一切変更しない(read-only)。書き込み先は OUT ディレクトリ(既定は mktemp)と、
# go / pnpm / make が使うキャッシュ・ビルド成果物(tacpendium / dist/ / web/dist/。いずれも .gitignore 済み)のみ。
#
# 使い方: bash scripts/observe-scale-scan.sh [<前回基準 commit>]
#   環境変数:
#     OBSERVE_OUT=<dir>          生データ(scc.csv / cyclo-*.txt / gotest.txt / chk-*.txt 等)の保存先。既定は mktemp -d
#     OBSERVE_SKIP_GOTEST=1      go test(数分)を省略
#     OBSERVE_SKIP_RELEASE=1     make build / make release-archives(数分)と容量群を省略
#   終了コード: 常に 0(情報提供目的。判定はコマンド側が系列表と突合して行う)
#
# 出力の読み方:
#   各節に生データを出し、末尾の「== COUNTS ==」に系列表と突合するための値を key=value で出す。
#   ★COUNTS の -1 は「未実行/スキップ/実行失敗」(0 と必ず区別する＝runbook §2 冒頭 ／ 教訓 E-84)。
set -euo pipefail
# ★head は使わない(pipefail 下で上流が SIGPIPE になり set -e で落ちる)。先頭 N 行は sed -n '1,Np'(全入力を読む)で取る

if [ -z "${BASH_VERSINFO:-}" ] || [ "${BASH_VERSINFO[0]}" -lt 4 ]; then
  echo "ERROR: bash 4 以上が必要です" >&2
  exit 1
fi

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
GOPATH_DIR="$(go env GOPATH 2>/dev/null || echo "$HOME/go")"
export PATH="$PATH:$GOPATH_DIR/bin"

PREV="${1:-}"
OUT="${OBSERVE_OUT:-$(mktemp -d)}"
mkdir -p "$OUT"
declare -A C
ORDER=()

section() { printf '\n== %s ==\n' "$1"; }
# put <key> <value>: COUNTS へ記録(出現順を保つ)
put() { [ -z "${C[$1]+x}" ] && ORDER+=("$1"); C[$1]="$2"; }
# g: grep の薄い包み。0 件(exit 1)は正常、exit 2 以上だけを失敗として返す。
#   ★val の中で素の grep を使うと、0 件のとき pipefail で -1(未測定)に化ける(E-84 の型)。val の中では必ず g を使う
g() { local r=0; grep "$@" || r=$?; [ "$r" -le 1 ]; }
export -f g
# val <key> <パイプライン>: 数値 1 つを返すパイプラインを実行し、失敗なら -1
val() {
  local key="$1" cmd="$2" v rc=0
  v="$(bash -c "set -o pipefail; $cmd" 2>>"$OUT/stderr.txt")" || rc=$?
  if [ "$rc" -ne 0 ] || [ -z "$v" ]; then v="-1"; fi
  put "$key" "$v"
}
NC="grep -vhE '^[[:space:]]*\$|^[[:space:]]*//'"   # 空行と // 行を除く(runbook §2-1。第1回から固定)

# ---------------------------------------------------------------------------
section "§1.2 基準 commit と環境"
# ---------------------------------------------------------------------------
git log -1 --format='HEAD %H %cd %s' --date=iso HEAD
put head "$(git rev-parse --short HEAD)"
put shallow "$(git rev-parse --is-shallow-repository)"
put branch "$(git rev-parse --abbrev-ref HEAD)"
if [ -n "$PREV" ]; then
  if git cat-file -t "$PREV" >/dev/null 2>&1; then put prev_exists 1; else put prev_exists 0; fi
  if git merge-base --is-ancestor "$PREV" HEAD 2>/dev/null; then put prev_ancestor 1; else put prev_ancestor 0; fi
  git log -1 --format='PREV %H %cd' --date=iso "$PREV" 2>/dev/null || echo "PREV $PREV (読めない)"
else
  put prev_exists -1; put prev_ancestor -1
fi
if [ "${C[shallow]}" = "true" ]; then
  echo "★shallow クローン(runbook D-1)。境界: $(git log --format='%h %cd' --date=iso | tail -n 1)"
  put shallow_boundary "$(git log --first-parent --format='%h' | tail -n 1)"
fi
put scc_version "$(scc --version 2>/dev/null | awk '{print $NF}' || echo -1)"
command -v gocyclo >/dev/null 2>&1 && put gocyclo_present 1 || put gocyclo_present 0
put go_version "$(go env GOVERSION 2>/dev/null || echo -1)"

# ---------------------------------------------------------------------------
section "§2-1 規模(prod / test 分離)"
# ---------------------------------------------------------------------------
val go_prod "find internal cmd -name '*.go' ! -name '*_test.go' -print0 | xargs -0 $NC | wc -l"
val go_test "find internal cmd -name '*_test.go' -print0 | xargs -0 $NC | wc -l"
val ts_prod "find web/src \( -name '*.ts' -o -name '*.tsx' \) ! -name '*.test.ts' ! -name '*.test.tsx' -print0 | xargs -0 $NC | wc -l"
val ts_test "find web/src \( -name '*.test.ts' -o -name '*.test.tsx' \) -print0 | xargs -0 $NC | wc -l"
val e2e "find web/e2e -type f \( -name '*.ts' -o -name '*.tsx' \) -print0 | xargs -0 $NC | wc -l"
if [ "${C[go_prod]}" -gt 0 ] && [ "${C[ts_prod]}" -gt 0 ]; then
  put ratio_all "$(awk -v a="${C[go_test]}" -v b="${C[ts_test]}" -v c="${C[e2e]}" -v d="${C[go_prod]}" -v e="${C[ts_prod]}" 'BEGIN{printf "%.2f",(a+b+c)/(d+e)}')"
  put ratio_go "$(awk -v a="${C[go_test]}" -v d="${C[go_prod]}" 'BEGIN{printf "%.2f",a/d}')"
  put ratio_ts "$(awk -v b="${C[ts_test]}" -v c="${C[e2e]}" -v e="${C[ts_prod]}" 'BEGIN{printf "%.2f",(b+c)/e}')"
fi

# ---------------------------------------------------------------------------
section "§2-2 scc"
# ---------------------------------------------------------------------------
if command -v scc >/dev/null 2>&1; then
  scc --no-cocomo . | tee "$OUT/scc.txt"
  scc --by-file -f csv . > "$OUT/scc.csv"
  # CSV: $1=Lang $2=Path $4=Lines $5=Code $6=Comment $8=Complexity(runbook B-1 ／ D-8。3.7.0 はヘッダ名が Provider だが中身は同じ)
  for lang in Go:go TypeScript:ts Markdown:md SQL:sql Shell:sh HTML:html CSV:csv; do
    l="${lang%%:*}"; k="${lang##*:}"
    put "scc_$k" "$(awk -F, -v L="$l" '$1==L||(L=="TypeScript"&&$1=="TSX"){s+=$5} END{print s+0}' "$OUT/scc.csv")"
    put "scc_${k}_files" "$(awk -F, -v L="$l" '$1==L||(L=="TypeScript"&&$1=="TSX"){n++} END{print n+0}' "$OUT/scc.csv")"
  done
  put scc_total_files "$(awk -F, 'NR>1{n++} END{print n+0}' "$OUT/scc.csv")"
  put scc_total_code "$(awk -F, 'NR>1{s+=$5} END{print s+0}' "$OUT/scc.csv")"
  put comment_density_go "$(awk -F, '$1=="Go"{c+=$6;k+=$5} END{printf "%.1f",100*c/(c+k)}' "$OUT/scc.csv")"
  put comment_density_ts "$(awk -F, '$1=="TypeScript"||$1=="TSX"{c+=$6;k+=$5} END{printf "%.1f",100*c/(c+k)}' "$OUT/scc.csv")"
  echo; echo "-- TS 複雑度 上位 18(Complexity / Lines / Code / Path)。★行数は Lines と Code を併記(runbook D-6)"
  awk -F, '($1=="TypeScript"||$1=="TSX") && $2!~/\.test\.|\/e2e\//{print $8"\t"$4"\t"$5"\t"$2}' "$OUT/scc.csv" | sort -rn | sed -n '1,18p'
  put ts_files_over_500_lines_prod "$(awk -F, '($1=="TypeScript"||$1=="TSX") && $4>500 && $2!~/\.test\.|\/e2e\//' "$OUT/scc.csv" | wc -l)"
  put ts_files_over_500_code_prod "$(awk -F, '($1=="TypeScript"||$1=="TSX") && $5>500 && $2!~/\.test\.|\/e2e\//' "$OUT/scc.csv" | wc -l)"
  echo; echo "-- 言語検出(★Snakemake / Python は本体コードではない＝runbook B-10)"
  awk -F, '$1=="Snakemake"||$1=="Python"||$1=="Powershell"{print $1"\t"$2}' "$OUT/scc.csv"
else
  echo "SKIP: scc が無い(go install github.com/boyter/scc/v3@latest)。scc 系は -1"
  for k in scc_go scc_ts scc_md scc_sql scc_sh scc_html scc_csv scc_total_files scc_total_code comment_density_go comment_density_ts ts_files_over_500_lines_prod; do put "$k" -1; done
fi

# ---------------------------------------------------------------------------
section "§2-3 Go 複雑度(gocyclo)"
# ---------------------------------------------------------------------------
if [ "${C[gocyclo_present]}" = 1 ]; then
  mapfile -d '' GOP < <(find internal cmd -name '*.go' ! -name '*_test.go' -print0)
  mapfile -d '' GOT < <(find internal cmd -name '*_test.go' -print0)
  gocyclo "${GOP[@]}" > "$OUT/cyclo-prod.txt"
  gocyclo "${GOT[@]}" > "$OUT/cyclo-test.txt"
  for k in prod test; do
    f="$OUT/cyclo-$k.txt"
    put "cyclo_${k}_n" "$(wc -l < "$f")"
    put "cyclo_${k}_avg" "$(awk '{s+=$1} END{printf "%.2f", s/NR}' "$f")"
    put "cyclo_${k}_gt15" "$(awk '$1>15' "$f" | wc -l)"
    put "cyclo_${k}_max" "$(sort -rn "$f" | sed -n '1,1p' | awk '{print $1}')"
  done
  echo "-- prod 上位 14(複雑度 / 行数 / 関数)。行数＝開始行から次の ^} までの差(runbook §2-3 の awk と同じ数え方)"
  sort -rn "$OUT/cyclo-prod.txt" | sed -n '1,14p' | while read -r cx pkg fn loc; do
    f="${loc%%:*}"; r="${loc#*:}"; l="${r%%:*}"
    n="$(awk -v s="$l" 'NR>s && /^}/{print NR-s; exit}' "$f")"
    printf '%s / %s\t%s %s\t%s\n' "$cx" "$n" "$pkg" "$fn" "$f"
  done
  echo "-- test 最大"; sort -rn "$OUT/cyclo-test.txt" | sed -n '1,1p'
  put func_avg_lines_prod "$(awk '{split($4,a,":"); print a[1], a[2]}' "$OUT/cyclo-prod.txt" | while read -r f l; do awk -v s="$l" 'NR>s && /^}/{print NR-s; exit}' "$f"; done | awk '{s+=$1} END{printf "%.1f", s/NR}')"
else
  echo "SKIP: gocyclo が無い(go install github.com/fzipp/gocyclo/cmd/gocyclo@v0.6.0)。cyclo 系は -1"
  for k in cyclo_prod_n cyclo_prod_avg cyclo_prod_gt15 cyclo_test_n cyclo_test_avg cyclo_test_gt15 func_avg_lines_prod; do put "$k" -1; done
fi
echo "-- 100 行超の Go 関数(prod)。★1 行で閉じる func の後は数えない(runbook D-7 の誤検出を除外)"
find internal cmd -name '*.go' ! -name '*_test.go' -print0 | xargs -0 awk '
  FNR==1{name=""}
  /^func /{ if ($0 ~ /\{.*\}[[:space:]]*$/) {name=""; next} name=$0; start=FNR; fn=FILENAME }
  /^}/{ if(name!=""){ if(FNR-start>100) print FNR-start"\t"fn"\t"substr(name,1,80); name="" } }' \
  | sort -rn | tee "$OUT/long-funcs.txt"
put go_funcs_over_100 "$(grep -c . "$OUT/long-funcs.txt" || true)"
echo "-- 巨大 Go ファイル(prod 上位 8)"
find internal cmd -name '*.go' ! -name '*_test.go' -exec wc -l {} + | sort -rn | sed -n '2,9p'

# ---------------------------------------------------------------------------
section "§2-4 構造カウント"
# ---------------------------------------------------------------------------
# ★endpoints / components_tsx は系列と連続する数え方(テスト除外＝runbook D-3 / D-4)。runbook のコマンドの値も併記する
val endpoints "g -rhoE '\.(GET|POST|PUT|PATCH|DELETE)\(' --include='*.go' --exclude='*_test.go' internal/api | wc -l"
val endpoints_runbook "g -rhoE '\.(GET|POST|PUT|PATCH|DELETE)\(' internal/api | wc -l"
val tables "g -c 'CREATE TABLE' migrations/*.up.sql | awk -F: '{s+=\$2} END{print s}'"
put tables_drop_files "$(grep -l 'DROP TABLE' migrations/*.up.sql 2>/dev/null | wc -l)"
val migrations_up "ls migrations/*.up.sql | wc -l"
val components_tsx "find web/src -name '*.tsx' ! -name '*.test.tsx' | wc -l"
val components_tsx_runbook "find web/src -name '*.tsx' | wc -l"
val go_packages "go list ./... | wc -l"
val go_test_funcs "g -rhoE '^func Test[A-Za-z0-9_]*' --include='*_test.go' internal cmd | wc -l"
val vitest_cases "g -rhoE '^\s*(it|test)\(' web/src --include='*.test.ts' --include='*.test.tsx' | wc -l"
val e2e_specs "ls web/e2e/*.spec.ts | wc -l"
val e2e_cases "g -rhoE '^\s*test\(' web/e2e | wc -l"

# ---------------------------------------------------------------------------
section "§2-5 ドキュメント"
# ---------------------------------------------------------------------------
# ★legal を足した(runbook D-10)。バケットは docs/ 直下のディレクトリを全走査して、既知以外も出す
for d in docs/*/; do
  b="$(basename "$d")"
  n="$(find "$d" -name '*.md' | wc -l)"
  l="$(find "$d" -name '*.md' -print0 | xargs -0 cat 2>/dev/null | wc -l)"
  printf '%-14s %8s 行 / %4s md\n' "$b" "$l" "$n"
  put "docs_${b//-/_}_lines" "$l"; put "docs_${b//-/_}_md" "$n"
done
val docs_total_md "find docs -name '*.md' | wc -l"
val docs_total_lines "find docs -name '*.md' -print0 | xargs -0 cat | wc -l"
val usermanual_bytes "du -sb docs/usermanual | cut -f1"
val usermanual_files "find docs/usermanual -type f | wc -l"
val usermanual_readme_html "stat -c '%s' docs/usermanual/tacpendium-readme.html"

# ---------------------------------------------------------------------------
section "§2-6 健全性スポット"
# ---------------------------------------------------------------------------
val go_vet "go vet ./... 2>&1 | tee '$OUT/vet.txt' | wc -l"
val todo "g -rn 'TODO(' --include='*.go' --include='*.ts' --include='*.tsx' internal cmd web/src | wc -l"
val eslint_disable "g -rn 'eslint-disable' web/src | wc -l"
val nolint "g -rn 'nolint' --include='*.go' internal cmd | wc -l"
val any "g -rnE ':\s*any\b|<any>|as any' web/src --include='*.ts' --include='*.tsx' | g -vE '\.test\.tsx?:' | wc -l"
echo "-- console.log(★1 件ずつ目視。既知の誤検出＝preSaveDuplicateCheck.ts の注記＝runbook B-5)"
grep -rn 'console\.log' web/src | grep -vE '\.test\.tsx?:' || echo "(該当なし)"
echo "-- 層違反(api → repository の import。本番のみ)"
grep -rlE '"github.com/[^"]+/internal/repository' internal/api --include='*.go' | grep -v '_test.go' | tee "$OUT/layer.txt" || true
put layer_violation_files "$(grep -c . "$OUT/layer.txt" || true)"

# ---------------------------------------------------------------------------
section "§2-8 go test(★数分。OBSERVE_SKIP_GOTEST=1 で省略)"
# ---------------------------------------------------------------------------
if [ "${OBSERVE_SKIP_GOTEST:-0}" = 1 ]; then
  echo "SKIP"; for k in go_test_ok go_test_fail go_test_total_s; do put "$k" -1; done
else
  # ★-count=1 でテストキャッシュを無効にする。キャッシュが効くと "(cached)" 行になり実行時間が測れない(2 回目以降の実行で合計が 13 秒などに化ける)
  go test -count=1 ./... > "$OUT/gotest.txt" 2>&1 || true
  put go_test_ok "$(grep -c '^ok' "$OUT/gotest.txt" || true)"
  put go_test_fail "$(grep -c '^FAIL' "$OUT/gotest.txt" || true)"
  put go_test_total_s "$(awk '/^ok/ && $3 ~ /s$/{gsub(/s$/,"",$3); s+=$3} END{printf "%.1f", s}' "$OUT/gotest.txt")"
  put go_test_cached "$(grep -c '(cached)' "$OUT/gotest.txt" || true)"
  awk '/^ok/{printf "%s\t%s\n", $3, $2}' "$OUT/gotest.txt" | sort -rn | sed -n '1,12p'
fi

# ---------------------------------------------------------------------------
section "§2-9 容量(★数分。OBSERVE_SKIP_RELEASE=1 で省略)"
# ---------------------------------------------------------------------------
if [ "${OBSERVE_SKIP_RELEASE:-0}" = 1 ]; then
  echo "SKIP"; for k in unpacked_windows_bytes unpacked_windows_files release_extraneous_exit; do put "$k" -1; done
else
  make build > "$OUT/make-build.txt" 2>&1 && make release-archives > "$OUT/make-release.txt" 2>&1 || echo "ERROR: make が失敗(出力は $OUT/make-*.txt)"
  ls -l dist/ dist/release/ 2>/dev/null || true
  grep -E 'index-.*\.(js|css)' "$OUT/make-release.txt" | tail -n 2 || true
  val web_dist_bytes "du -sb web/dist | cut -f1"
  rm -rf "$OUT/unpack"; mkdir -p "$OUT/unpack"
  if (cd "$OUT/unpack" && unzip -q "$ROOT/dist/release/tacpendium-windows-amd64.zip"); then
    put unpacked_windows_bytes "$(du -sb "$OUT/unpack" | cut -f1)"
    put unpacked_windows_files "$(find "$OUT/unpack" -type f | wc -l)"
    echo "-- 内訳(runbook §5-5 のベースラインと突合)"; du -sb "$OUT/unpack"/* | sed "s|$OUT/unpack/||"
  else
    put unpacked_windows_bytes -1; put unpacked_windows_files -1
  fi
  rc=0; bash scripts/check-release-extraneous.sh > "$OUT/release-extraneous.txt" 2>&1 || rc=$?
  put release_extraneous_exit "$rc"; tail -n 3 "$OUT/release-extraneous.txt"
  val go_direct_deps "awk '/^require \(/{f++} f==1&&/^\t/{n++} /^\)/{if(f==1)f=2} END{print n}' go.mod"
  val fe_direct_deps "node -e \"const p=require('./web/package.json');console.log(Object.keys(p.dependencies||{}).length+Object.keys(p.devDependencies||{}).length)\""
fi

# ---------------------------------------------------------------------------
section "§2-7 常設検査(★§2-9 の後に回す＝release 系が dist を要るため・runbook D-9)"
# ---------------------------------------------------------------------------
n=0; ng=0
for s in scripts/check-*.sh; do
  # ★check-release-version.sh は期待する版を引数に取り、引数なしでは使い方を出して exit 2 を返す(runbook E-1)。
  #   ⇒ 引数なしで呼ばず、自己検査で回す(2026-11-10 改善レーン 束 7・第9回 §9 推奨 4 ／ 第10回 推奨 3)
  args=(); [ "$(basename "$s")" = check-release-version.sh ] && args=(--self-test)
  rc=0; bash "$s" "${args[@]}" > "$OUT/chk-$(basename "$s").txt" 2>&1 || rc=$?
  printf '%-52s exit=%d\n' "$s" "$rc"; n=$((n+1)); [ "$rc" -ne 0 ] && ng=$((ng+1))
done
put checks_total "$n"; put checks_nonzero "$ng"
echo "-- 情報提供型(★exit ではなく本文を読む＝runbook B-4)"
grep -E '^\| docs/' "$OUT/chk-check-derived-docs.sh.txt" || true
grep -E '^\?|^結果' "$OUT/chk-check-doc-inventory.sh.txt" || true
echo "-- ベースライン固定型(★数は系列にしない＝C-9)"
for k in import-order md-emphasis enum-sync instruction-format; do printf '%s: ' "$k"; grep -E '^結果' "$OUT/chk-check-$k.sh.txt" || echo '?'; done

# ---------------------------------------------------------------------------
section "§2-10 ペース(★前回基準が祖先のときだけ窓値。shallow なら境界からの部分窓＝runbook D-1)"
# ---------------------------------------------------------------------------
FROM=""
if [ "${C[prev_ancestor]}" = 1 ]; then FROM="$PREV"; put pace_window full
elif [ -n "${C[shallow_boundary]:-}" ]; then FROM="${C[shallow_boundary]}"; put pace_window partial
else put pace_window none; fi
# ★差の群(code_net ・docs_net ・完了報告 ・レビュー報告)の起点(2026-11-10 改善レーン 束 7・第10回 §9 推奨 1)。
#   前回基準が「在るが祖先ではない」ときも、2 つの tree の差は取れる(git diff は祖先関係に依らない)。
#   ⇒ そのときは差の群を前回基準からの tree の差で取る(pace_net_window=tree)。コミット数 ・著者 ・分類は部分窓のまま
#     (shallow でなく部分窓も無いとき＝pace_window=none は、コミットの群を出さず差の群だけを出す＝束 7 レビュー 低-3)。
#   ★系列のキーは変えない(値の窓が変わるだけ。どの窓かは pace_net_window で読む)。
NETFROM="$FROM"; NETWIN="${C[pace_window]}"
if [ "${C[prev_exists]}" = 1 ] && [ "${C[prev_ancestor]}" = 0 ]; then NETFROM="$PREV"; NETWIN=tree; fi
net_group() { # 差の群(★出す順は旧と同じ＝code_net の前に commits ・merges が来る位置は呼び手が決める)
  val code_net "git diff --numstat $NETFROM HEAD -- '*.go' 'web/src' 'web/e2e' 'migrations' 'scripts' | awk '{a+=\$1; d+=\$2} END {print a-d}'"
  # ★JSON(golden ・ロケール)を除いた値(第10回 §9 推奨 2。code_net の 88% が JSON だった)。新しいキーで足すだけ。
  #   numstat はタブ区切り(パスの空白を保つ)。rename の行 `dir/{a.json => b.json}` も JSON として除く(束 7 レビュー 低-4)
  val code_net_nojson "git diff --numstat $NETFROM HEAD -- '*.go' 'web/src' 'web/e2e' 'migrations' 'scripts' | awk -F'\t' '\$3 !~ /\\.json\\}?\$/ {a+=\$1; d+=\$2} END {print a-d}'"
  val code_net_migrations "git diff --numstat $NETFROM HEAD -- 'migrations' | awk '{a+=\$1; d+=\$2} END {print a-d}'"
  val docs_net "git diff --numstat $NETFROM HEAD -- '*.md' | awk '{a+=\$1; d+=\$2} END {print a-d}'"
  val completion_reports_new "git diff --name-only --diff-filter=A $NETFROM HEAD -- docs/progress | g -c 'completion-report'"
  val review_reports_new "git diff --name-only --diff-filter=A $NETFROM HEAD -- docs/progress | g -ciE 'review'"
}
if [ -n "$FROM" ]; then
  put pace_from "$FROM"
  put pace_net_window "$NETWIN"; put pace_net_from "$NETFROM"
  val commits "git log --oneline $FROM..HEAD | wc -l"
  val merges "git log --merges --oneline $FROM..HEAD | wc -l"
  echo "-- authors"; git log --format='%an' "$FROM"..HEAD | sort | uniq -c | sort -rn
  net_group
  # ★shallow root(.git/shallow の commit)は git diff-tree が空を返し「その他」へ落ちる(runbook E-2)。⇒ 別の行に出し、分類から除く
  SHALLOW_FILE="$(git rev-parse --git-path shallow)"
  declare -A SHROOT=()
  if [ -f "$SHALLOW_FILE" ]; then while read -r s; do [ -n "$s" ] && SHROOT[$s]=1; done < "$SHALLOW_FILE"; fi
  nsr=0; for h in $(git rev-list "$FROM"..HEAD); do [ -n "${SHROOT[$h]+x}" ] && nsr=$((nsr + 1)); done
  put pace_shallow_roots_in_range "$nsr"
  echo "-- コミット分類(docs-only / code / merge / other。shallow root は「shallow-root(除外)」に別に出す)"
  git log --format='%H %P' "$FROM"..HEAD | while read -r h _ p2; do
    if [ -n "${SHROOT[$h]+x}" ]; then echo 'shallow-root(除外)'; continue; fi
    if [ -n "${p2:-}" ]; then echo merge; continue; fi
    fs="$(git diff-tree --no-commit-id --name-only -r "$h")"
    if [ -z "$fs" ]; then echo other
    elif ! grep -qvE '\.md$' <<<"$fs"; then echo docs
    elif grep -qE '\.go$|^web/src/|^web/e2e/|^migrations/' <<<"$fs"; then echo code
    else echo other; fi
  done | sort | uniq -c
elif [ "$NETWIN" = tree ]; then
  echo "-- 部分窓が無い(shallow でない)。差の群だけを前回基準からの tree の差で出す"
  put pace_net_window "$NETWIN"; put pace_net_from "$NETFROM"
  net_group
fi

# ---------------------------------------------------------------------------
section "§2-11 プロセス"
# ---------------------------------------------------------------------------
B=docs/process/parallel-board.md
# ★太字の行(| **M-137** |)も拾う(runbook D-2)。runbook のコマンドの値も併記する
val board_max_m "g -oE '^\| *\**M-[0-9]+' $B | g -oE '[0-9]+' | sort -n | tail -n 1"
val board_rows "g -cE '^\| *\**M-[0-9]+' $B"
val board_max_m_runbook "g -oE '^\| *M-[0-9]+' $B | g -oE '[0-9]+' | sort -n | tail -n 1"
echo "-- board §6 の最終記録日(★記録停止と誤りゼロを区別する＝runbook D-11)"
grep -E '^\| *\**M-[0-9]+' "$B" | awk -F'|' '$3 ~ /20[0-9][0-9]-[0-9][0-9]-[0-9][0-9]/{gsub(/ /,"",$3); print $3}' | sort | tail -n 1 | tee "$OUT/board-last.txt"
put board_last_date "$(cat "$OUT/board-last.txt")"
val followup_j_rows "awk '/^## J\./{f=1;next} /^## /{f=0} f' docs/handover/followup-backlog.md | g -cE '^\|'"
val change_files "find docs/change-notes -name 'CHANGE-*' | wc -l"
val design_reports "find docs/handover/design-reports -name '*.md' | wc -l"

# ---------------------------------------------------------------------------
section "§2-12 作業残置(docs/progress/ のディレクトリ)"
# ---------------------------------------------------------------------------
find docs/progress -mindepth 1 -maxdepth 1 -type d -exec du -sb {} + | sort -rn
val progress_dirs_nonphase_bytes "find docs/progress -mindepth 1 -maxdepth 1 -type d ! -name 'phase*' -exec du -sb {} + | awk '{s+=\$1} END{print s+0}'"

# ---------------------------------------------------------------------------
section "§2-13 コメント・トレーサビリティ"
# ---------------------------------------------------------------------------
val step_markers "g -rhoE '^\s*// [0-9]+\. ' --include='*.go' internal cmd | wc -l"
val banners "g -rhoE '^\s*// -{5,}' --include='*.go' internal cmd | wc -l"
# ★M24-08 形の M 番号も拾う(runbook D-5)。runbook のコマンドの値も併記する
val design_id_refs "g -rhoE '(REQ|DES|SUPP|VAL|SM|CHANGE|M)[0-9]*-[0-9]+' --include='*.go' --include='*.ts' --include='*.tsx' internal cmd web/src | wc -l"
val design_id_refs_runbook "g -rhoE '(REQ|DES|SUPP|VAL|SM|CHANGE|M)-[0-9]+' --include='*.go' --include='*.ts' --include='*.tsx' internal cmd web/src | wc -l"

# ---------------------------------------------------------------------------
section "§2-14 service 別 test:prod(★-maxdepth 1 を外さない＝A-6 / C-14。比を防御の厚さと読まない＝A-5)"
# ---------------------------------------------------------------------------
for d in internal/service/*/; do
  p="$(find "$d" -maxdepth 1 -name '*.go' ! -name '*_test.go' -print0 | xargs -0 -r grep -vhE '^[[:space:]]*$|^[[:space:]]*//' | wc -l)"
  t="$(find "$d" -maxdepth 1 -name '*_test.go' -print0 | xargs -0 -r grep -vhE '^[[:space:]]*$|^[[:space:]]*//' | wc -l)"
  [ "$p" -gt 0 ] && awk -v n="$(basename "$d")" -v p="$p" -v t="$t" 'BEGIN{printf "%-16s %6d %6d %6.2f\n", n, p, t, t/p}'
done | sort -k4 -n
echo "-- comboio 全ツリー(★1 行だけ併記＝A-6)"
p="$(find internal/service/comboio -name '*.go' ! -name '*_test.go' -print0 | xargs -0 grep -vhE '^[[:space:]]*$|^[[:space:]]*//' | wc -l)"
t="$(find internal/service/comboio -name '*_test.go' -print0 | xargs -0 grep -vhE '^[[:space:]]*$|^[[:space:]]*//' | wc -l)"
awk -v p="$p" -v t="$t" 'BEGIN{printf "comboio(tree) %d %d %.2f\n", p, t, t/p}'

# ---------------------------------------------------------------------------
section "COUNTS"
# ---------------------------------------------------------------------------
echo "# 生データ: $OUT"
for k in "${ORDER[@]}"; do printf '%s=%s\n' "$k" "${C[$k]}"; done
exit 0
