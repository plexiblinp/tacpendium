#!/usr/bin/env bash
# stop-checks.sh — Stop フック: 決まった検査を回し、結果を 1 つのファイルに書く(2026-11-16・改善レーン 束 8b・監査 T1)。
#
# 目的: 「緑」の自己申告をやめる。完了報告はこのフックが書いた結果ファイルを貼る
#   (コマンド ・終了コード ・件数 ・HEAD の SHA が機械で残る)。
# 結果ファイル: <リポジトリ>/tmp/stop-checks-result.md(追跡されない。停止のたびに追跡ファイルを動かさない)
# 状態:        <リポジトリ>/tmp/.stop-checks-state(「<HEAD の SHA> <green|red> <この停止の連鎖で差し戻した回数>」)
#
# 判定:
#   - 回さない: 設計卓の武装中(tmp/.design-desk-armed)／ 作業ツリーが clean で、HEAD が前回と同じで、前回が緑
#   - 回す検査: 常に＝下の ALWAYS。web/ が変わった＝＋WEB。migrations/ ・REUSE.toml が変わった＝＋MIG。
#     「変わった」は origin/main との merge-base からの差分 ＋ 作業ツリー ＋ 未追跡(merge-base が無ければ HEAD との差)
#   - 赤(どれかの EXIT が 0 ・2 ・124 でない)で、**このセッションの手元の仕事がある**(作業ツリーが dirty か、
#     まだ上流へ送っていないコミットがある)ときだけ exit 2 で停止を止めて Claude へ差し戻す。
#     手元の仕事が無い赤(読み取りだけのレビュー ・調査 ・設計卓が、既に赤の HEAD の上にいる)は差し戻さず、
#     systemMessage で知らせるだけにする(直せない者を閉じ込めない＝束 8b レビュー 中-5)。
#   - **打ち切り＝1 つの停止の連鎖の中で連続 MAX_BLOCKS 回**。数え上げるのは stop_hook_active=true の継続だけで、
#     新しいターンの停止(stop_hook_active=false)は 1 から数え直す(ターン ・セッションをまたいで足し上げない
#     ＝束 8b レビュー 高-1)。超えたら止めず、systemMessage で開発者へ知らせる(無限に回さない)
#   - EXIT=2(前提の不在＝markdown-it-py が無い等)と時間切れは**止めない**。表に「未実行」と書く
#   - 全体の予算 BUDGET 秒を超えたら、残りの検査は回さず「未実行(時間切れ)」と書く(settings の timeout より短く)
#   - 緑なら回数を 0 に戻す
#
# 有効にする: .claude/settings.json の Stop に本スクリプトを足す(開発者の手番。束 8b の完了報告に差分)。
# 自己検査:   bash .claude/hooks/stop-checks.sh --self-test
# 注: フックはパーミッション層を通らずに走る。本スクリプトは git の読み取りと scripts/check-*.sh の実行、
#     tmp/ への書き込みだけで構成する(ソース改変 ・git の書き込み ・ネットワークは行わない)。
set -uo pipefail

MAX_BLOCKS="${STOP_CHECKS_MAX_BLOCKS:-3}"
BUDGET="${STOP_CHECKS_BUDGET:-150}"
SCRIPTS_DIR="${STOP_CHECKS_SCRIPTS_DIR:-scripts}"
ALWAYS=(check-artifact-integrity check-md-emphasis check-progress-log-index check-doc-refs check-code-doc-refs
        check-stop-discipline check-completion-report-md-emphasis check-go-test-count1 check-public-snapshot)
# WEB の check-e2e-watch は束 10 追補 A で足した(部品 → 幅の検査の E2E の対応。spec ・部品の改名は web/ の変更になる)。
WEB=(check-import-order check-enum-sync check-browser-storage-keys check-ui-japanese-literals check-e2e-watch)
MIG=(check-migration-license check-third-party-attribution)

# 1 セルに収める(| を / に ・改行を空白に ・文字単位で切る＝UTF-8 を途中で切らない)
cell() { local LC_ALL=C.UTF-8 s="${1:-}"; s="${s//|//}"; s="${s//$'\n'/ }"; printf '%s' "${s:0:140}"; }

run_hook() {
  local ROOT input active
  ROOT="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
  cd "$ROOT" || return 0
  input="$(cat)"
  active="false"
  if command -v jq >/dev/null 2>&1; then
    active="$(printf '%s' "$input" | jq -r 'if .stop_hook_active == true then "true" else "false" end' 2>/dev/null || echo false)"
  fi
  [ -f "$ROOT/tmp/.design-desk-armed" ] && return 0
  git rev-parse --git-dir >/dev/null 2>&1 || return 0

  . "$(dirname "${BASH_SOURCE[0]}")/fire-log.sh" 2>/dev/null || true
  declare -F hook_fire_log >/dev/null || hook_fire_log() { :; }

  mkdir -p "$ROOT/tmp" 2>/dev/null || return 0
  local result="$ROOT/tmp/stop-checks-result.md" state="$ROOT/tmp/.stop-checks-state"
  local head branch dirty prev_sha="" prev_status="" blocks=0
  head="$(git rev-parse HEAD 2>/dev/null || echo none)"
  branch="$(git branch --show-current 2>/dev/null)"; [ -z "$branch" ] && branch="(detached)"
  dirty="$(git status --porcelain 2>/dev/null | head -n 1)"
  if [ -f "$state" ]; then read -r prev_sha prev_status blocks < "$state" || true; fi
  [[ "$blocks" =~ ^[0-9]+$ ]] || blocks=0
  # ★新しいターンの停止は 1 から数える(高-1)
  [ "$active" = "true" ] || blocks=0

  if [ -z "$dirty" ] && [ "$head" = "$prev_sha" ] && [ "$prev_status" = "green" ]; then
    return 0
  fi

  # 手元の仕事(中-5): dirty ／ 上流より先のコミット(上流が無ければ origin/main より先。どちらも引けなければ在るとみなす)
  local own_work=0 ahead
  if [ -n "$dirty" ]; then own_work=1
  elif ahead="$(git rev-list --count '@{u}..HEAD' 2>/dev/null)"; then [ "$ahead" -gt 0 ] && own_work=1
  elif ahead="$(git rev-list --count origin/main..HEAD 2>/dev/null)"; then [ "$ahead" -gt 0 ] && own_work=1
  else own_work=1
  fi

  # 変わったファイル
  local base changed
  base="$(git merge-base HEAD origin/main 2>/dev/null || true)"
  changed="$( { if [ -n "$base" ]; then git diff --name-only "$base"; else git diff --name-only HEAD; fi
                git ls-files --others --exclude-standard; } 2>/dev/null | sort -u )"

  local list=()
  if [ -n "${STOP_CHECKS_OVERRIDE:-}" ]; then
    read -r -a list <<< "$STOP_CHECKS_OVERRIDE"
  else
    local c
    for c in "${ALWAYS[@]}"; do list+=("$SCRIPTS_DIR/$c.sh"); done
    if printf '%s\n' "$changed" | grep -q '^web/'; then for c in "${WEB[@]}"; do list+=("$SCRIPTS_DIR/$c.sh"); done; fi
    if printf '%s\n' "$changed" | grep -Eq '^(migrations/|REUSE\.toml$)'; then for c in "${MIG[@]}"; do list+=("$SCRIPTS_DIR/$c.sh"); done; fi
  fi

  # ★先に「実行中」を書く(途中で殺されたときに前回の結果が残って見えないように＝低-3)
  printf '# 停止時の検査の結果（.claude/hooks/stop-checks.sh）\n\n- **実行中または中断**（%s 開始 ・HEAD `%s`）。この行が残っていれば、結果は書かれていない\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$head" > "$result" 2>/dev/null

  local rows="" red_names="" skipped="" f out rc summary status="green" start=$SECONDS left
  for f in "${list[@]}"; do
    left=$((BUDGET - (SECONDS - start)))
    if [ "$left" -le 0 ]; then
      rows+="| \`bash $f\` | — | 未実行(時間切れ。全体の予算 ${BUDGET} 秒) |"$'\n'; skipped+=" $f"; continue
    fi
    [ -f "$f" ] || { rows+="| \`bash $f\` | — | 無い(スクリプトが見つからない) |"$'\n'; skipped+=" $f"; continue; }
    out="$(timeout "$left" bash "$f" 2>&1)"; rc=$?
    summary="$(printf '%s\n' "$out" | grep -E '^結果' | tail -n 1)"
    [ -z "$summary" ] && summary="$(printf '%s\n' "$out" | grep -v '^[[:space:]]*$' | tail -n 1)"
    summary="$(cell "$summary")"
    case "$rc" in
      0) ;;
      2) summary="未実行(前提の不在): $summary"; skipped+=" $f" ;;
      124) summary="未実行(時間切れ): $summary"; skipped+=" $f" ;;
      *) status="red"; red_names+=" $f" ;;
    esac
    rows+="| \`bash $f\` | $rc | $summary |"$'\n'
  done

  local fires=0
  [ -f "$ROOT/tmp/hook-fires.log" ] && fires="$(wc -l < "$ROOT/tmp/hook-fires.log" | tr -d ' ')"
  {
    echo "# 停止時の検査の結果（.claude/hooks/stop-checks.sh が書いた）"
    echo
    echo "- 時刻: $(date -u +%Y-%m-%dT%H:%M:%SZ)（所要 $((SECONDS - start)) 秒）"
    echo "- ブランチ: \`$branch\` ／ HEAD: \`$head\` ／ 作業ツリー: $([ -n "$dirty" ] && echo '未コミットの変更あり' || echo 'clean') ／ 手元の仕事: $([ "$own_work" = 1 ] && echo 'あり' || echo 'なし（赤でも差し戻さない）')"
    echo "- 結果: **$([ "$status" = green ] && echo '緑' || echo '赤')**（検査 ${#list[@]} 本。未実行:${skipped:- なし}）"
    echo "- フックの発火（tmp/hook-fires.log の行数）: $fires"
    echo
    echo "| コマンド | EXIT | 件数・結果の行 |"
    echo "|---|---|---|"
    printf '%s' "$rows"
  } > "$result" 2>/dev/null

  if [ "$status" = "green" ]; then
    printf '%s green 0\n' "$head" > "$state" 2>/dev/null
    return 0
  fi

  if [ "$own_work" = 0 ]; then
    printf '%s red 0\n' "$head" > "$state" 2>/dev/null
    jq -n --arg m "[stop-checks] 赤の検査があります:${red_names}。手元の仕事が無い(作業ツリーが clean ・上流より先のコミットなし)ため差し戻しません。tmp/stop-checks-result.md を見てください。" \
      '{systemMessage: $m}' 2>/dev/null
    return 0
  fi

  blocks=$((blocks + 1))
  printf '%s red %s\n' "$head" "$blocks" > "$state" 2>/dev/null
  if [ "$blocks" -le "$MAX_BLOCKS" ]; then
    hook_fire_log stop-checks "赤の検査:${red_names} (${blocks}/${MAX_BLOCKS})" ""
    echo "stop-checks: 赤の検査があります:${red_names}。結果は tmp/stop-checks-result.md。直してから止まってください(差し戻し ${blocks}/${MAX_BLOCKS} 回目。stop_hook_active=${active})。" >&2
    return 2
  fi
  jq -n --arg m "[stop-checks] 赤の検査が残ったまま ${MAX_BLOCKS} 回続けて差し戻したので打ち切りました:${red_names}。tmp/stop-checks-result.md を見てください。" \
    '{systemMessage: $m}' 2>/dev/null
  return 0
}

self_test() {
  local tmp fail=0 rc top bin n R
  top="$(mktemp -d)" || return 2
  # shellcheck disable=SC2064
  trap "rm -rf '$top'" RETURN
  tmp="$top/repo"; bin="$top/bin"; mkdir -p "$tmp" "$bin" "$top/fakescripts"   # 偽の検査はリポジトリの外に置く(未追跡で dirty にしない)
  ( cd "$tmp" && git init -q . && printf '/tmp/\n' > .gitignore && git add .gitignore \
      && git -c user.email=t@t -c user.name=t commit -q -m init && git update-ref refs/remotes/origin/main HEAD ) \
    || { echo "NG  一時のリポジトリを作れない"; return 1; }
  printf '#!/usr/bin/env bash\necho "結果: 違反なし"\nexit 0\n' > "$bin/ok.sh"
  printf '#!/usr/bin/env bash\necho "結果: 違反 3 件 | 内訳 a"\nexit 1\n' > "$bin/red.sh"
  printf '#!/usr/bin/env bash\necho "ERROR: 前提が無い"\nexit 2\n' > "$bin/env.sh"
  for n in "${ALWAYS[@]}" "${WEB[@]}" "${MIG[@]}"; do cp "$bin/ok.sh" "$top/fakescripts/$n.sh"; done
  run() { # $1=検査の一覧(空なら既定の選び方) $2=stop_hook_active → 終了コード。標準出力は $top/out
    printf '{"stop_hook_active": %s}' "$2" | CLAUDE_PROJECT_DIR="$tmp" STOP_CHECKS_OVERRIDE="$1" \
      STOP_CHECKS_SCRIPTS_DIR="$top/fakescripts" HOOK_FIRE_LOG_DISABLE=1 bash "${BASH_SOURCE[0]}" >"$top/out" 2>/dev/null
  }
  check() { # $1=期待 $2=実際 $3=説明
    if [ "$1" = "$2" ]; then echo "OK  $3 (exit=$2)"; else echo "NG  $3 期待=$1 実際=$2"; fail=1; fi
  }
  R="$tmp/tmp/stop-checks-result.md"
  echo "# stop-checks.sh 自己検査"
  echo
  touch "$tmp/dirty.txt"   # 未コミットの変更あり(手元の仕事あり)
  run "$bin/ok.sh" false; rc=$?; check 0 "$rc" "陰性対照: 緑 → 止めない"
  if grep -q '| `bash '"$bin"'/ok.sh` | 0 | 結果: 違反なし |' "$R" && grep -q "HEAD: \`$(git -C "$tmp" rev-parse HEAD)\`" "$R"; then
    echo "OK  結果ファイルにコマンド ・EXIT ・件数 ・HEAD の SHA が書かれる"
  else echo "NG  結果ファイルの中身が足りない"; fail=1; fi
  run "$bin/ok.sh $bin/env.sh" false; rc=$?; check 0 "$rc" "陰性対照: EXIT=2(前提の不在)は止めない"
  grep -q '未実行(前提の不在)' "$R" && echo "OK  EXIT=2 は「未実行」と書く" || { echo "NG  EXIT=2 を未実行と書かない"; fail=1; }
  run "$bin/ok.sh $bin/red.sh" false; rc=$?; check 2 "$rc" "陽性対照: 赤 → 差し戻す(1 回目)"
  grep -q '結果: 違反 3 件 / 内訳 a |$' "$R" && echo "OK  結果の行の | をセルの外へ漏らさない" || { echo "NG  | がエスケープされていない"; fail=1; }
  run "$bin/red.sh" true; rc=$?; check 2 "$rc" "陽性対照: 赤 → 差し戻す(2 回目・継続中)"
  run "$bin/red.sh" true; rc=$?; check 2 "$rc" "陽性対照: 赤 → 差し戻す(3 回目・継続中)"
  run "$bin/red.sh" true; rc=$?; check 0 "$rc" "打ち切り: 連鎖の 4 回目は止めない"
  grep -q '"systemMessage"' "$top/out" && echo "OK  打ち切りは systemMessage の JSON で知らせる" || { echo "NG  打ち切りの JSON が無い"; fail=1; }
  # ★高-1 の対照: 新しいターン(false)の赤が続いても、毎回 1 から数えて差し戻す
  for n in 1 2 3 4; do
    run "$bin/red.sh" false; rc=$?; check 2 "$rc" "陽性対照(高-1): 新しいターンの赤は数え直して差し戻す($n 回目)"
  done
  run "$bin/ok.sh" false; rc=$?; check 0 "$rc" "緑に戻る"
  grep -q ' green 0$' "$tmp/tmp/.stop-checks-state" && echo "OK  緑で差し戻しの回数を 0 に戻す" || { echo "NG  回数を戻さない"; fail=1; }
  # 既定の選び方(WEB ・MIG)
  mkdir -p "$tmp/web" "$tmp/migrations"; touch "$tmp/web/x.ts"
  run "" false
  if grep -q 'check-import-order.sh' "$R" && grep -q 'check-e2e-watch.sh' "$R" && ! grep -q 'check-migration-license.sh' "$R"; then echo "OK  web/ が変わったら WEB の検査(check-e2e-watch を含む)を足す(MIG は足さない)"
  else echo "NG  web/ の変更で選び方が違う"; fail=1; fi
  rm -f "$tmp/web/x.ts"; touch "$tmp/migrations/0001.sql"
  run "" false
  if grep -q 'check-migration-license.sh' "$R" && ! grep -q 'check-import-order.sh' "$R" && ! grep -q 'check-e2e-watch.sh' "$R"; then echo "OK  migrations/ が変わったら MIG の検査を足す(WEB は足さない)"
  else echo "NG  migrations/ の変更で選び方が違う"; fail=1; fi
  rm -rf "$tmp/migrations" "$tmp/web" "$tmp/dirty.txt"
  run "$bin/red.sh" false; rc=$?; check 0 "$rc" "陰性対照: clean ・HEAD 同じ ・前回緑 → 回さない(赤の検査があっても)"
  # ★中-5 の対照: clean で上流より先のコミットが無い赤は差し戻さない(読み取りだけのセッション)
  ( cd "$tmp" && printf 'x\n' > a.txt && git add a.txt && git -c user.email=t@t -c user.name=t commit -q -m c2 && git update-ref refs/remotes/origin/main HEAD )
  run "$bin/red.sh" false; rc=$?; check 0 "$rc" "陰性対照(中-5): 手元の仕事が無い赤 → 差し戻さない"
  grep -q '"systemMessage"' "$top/out" && echo "OK  手元の仕事が無い赤は systemMessage で知らせる" || { echo "NG  知らせない"; fail=1; }
  ( cd "$tmp" && printf 'y\n' > b.txt && git add b.txt && git -c user.email=t@t -c user.name=t commit -q -m c3 )
  run "$bin/red.sh" false; rc=$?; check 2 "$rc" "陽性対照(中-5): 上流より先のコミットがある赤 → 差し戻す"
  # 全体の予算
  printf '#!/usr/bin/env bash\nsleep 3\necho "結果: 違反なし"\n' > "$bin/slow.sh"
  touch "$tmp/dirty.txt"
  printf '{"stop_hook_active": false}' | CLAUDE_PROJECT_DIR="$tmp" STOP_CHECKS_OVERRIDE="$bin/slow.sh $bin/red.sh" STOP_CHECKS_BUDGET=1 \
    HOOK_FIRE_LOG_DISABLE=1 bash "${BASH_SOURCE[0]}" >/dev/null 2>&1; rc=$?
  if [ "$rc" = "0" ] && grep -q '未実行(時間切れ' "$R"; then echo "OK  全体の予算を超えたら残りは未実行(時間切れ)にして止めない (exit=0)"
  else echo "NG  予算の扱いが違う (exit=$rc)"; fail=1; fi
  mkdir -p "$tmp/tmp"; touch "$tmp/tmp/.design-desk-armed"
  run "$bin/red.sh" false; rc=$?; check 0 "$rc" "陰性対照: 設計卓の武装中 → 回さない"
  echo
  if [ "$fail" -eq 0 ]; then echo "自己検査: 合格(差し戻し ・打ち切り ・数え直し ・手元の仕事 ・選び方 ・予算 ・結果ファイルの判定が期待どおり)"; else echo "自己検査: **不合格**"; fi
  return "$fail"
}

if [ "${1:-}" = "--self-test" ]; then
  self_test
  exit $?
fi

run_hook
exit $?
