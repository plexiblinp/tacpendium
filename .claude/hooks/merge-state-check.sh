#!/usr/bin/env bash
# merge-state-check.sh — Stop フック: 未解決のマージ状態(.git/MERGE_HEAD)のまま手番を終えようとしていないか
#   (2026-09-22 追加・開発者承認。git-integrate-guard.sh の 3 層目＝「コンフリクトは解決せず abort して報告する」規則の検出器)
#
# 判定: MERGE_HEAD が無ければ何もしない(exit 0)。
#   在れば 1 回だけ停止を止めて(exit 2)Claude に「git merge --abort で戻して報告せよ」と伝える。
#   既に Stop フック起因で継続中(stop_hook_active=true)のときは無限ループを避けるため警告だけ出して exit 0。
# 正本: docs/process/remote-ops.md §6.3 / AGENTS.md §7・§10
#
# 自己検査: bash .claude/hooks/merge-state-check.sh --self-test
set -euo pipefail

# --- 判定。$1=MERGE_HEAD の有無(0/1) $2=stop_hook_active(true/false)。0=そのまま止まってよい / 2=止めない --------
decide() {
  local merging="$1" active="$2"
  [ "$merging" = "1" ] || return 0
  if [ "$active" = "true" ]; then
    echo "merge-state-check: 未解決のマージ(MERGE_HEAD)が残ったままです(Stop フック起因の継続中のため停止は止めません)。開発者へ報告してください。" >&2
    return 0
  fi
  echo "merge-state-check: 未解決のマージ(MERGE_HEAD)が残っています。コンフリクトは解決せず、git merge --abort で作業ツリーを戻してから、衝突したファイルと相手ブランチを報告して止まってください(AGENTS.md §7/§10、docs/process/remote-ops.md §6.3)。" >&2
  return 2
}

self_test() {
  local fail=0
  echo "# merge-state-check.sh 自己検査"
  echo
  run_case() { # $1=期待 exit $2=merging $3=active
    local want="$1" got
    ( decide "$2" "$3" ) 2>/dev/null && got=0 || got=$?
    if [ "$got" = "$want" ]; then printf 'OK  exit=%s (MERGE_HEAD=%s, stop_hook_active=%s)\n' "$want" "$2" "$3"
    else printf 'NG  期待=%s 実際=%s (MERGE_HEAD=%s, stop_hook_active=%s)\n' "$want" "$got" "$2" "$3"; fail=1; fi
  }
  run_case 0 0 false   # マージ無し → 止まってよい
  run_case 0 0 true
  run_case 2 1 false   # 未解決マージ → 1 回止めない
  run_case 0 1 true    # 継続中 → 警告のみ(無限ループ防止)
  echo
  if [ "$fail" -eq 0 ]; then echo "自己検査: 合格(陰性 3 件・陽性 1 件の判定が期待どおり)"; else echo "自己検査: **不合格**"; fi
  return "$fail"
}

# フックの発火の記録(改善レーン 束 8b・T3)。判定には関わらない。無ければ何もしない
. "$(dirname "${BASH_SOURCE[0]}")/fire-log.sh" 2>/dev/null || true   # 失敗しても判定へ響かせない(束 8b レビュー 中-2)
declare -F hook_fire_log >/dev/null || hook_fire_log() { :; }
if [ "${1:-}" = "--self-test" ]; then
  self_test
  exit $?
fi

input="$(cat)"
active="false"
if command -v jq >/dev/null 2>&1; then
  active="$(printf '%s' "$input" | jq -r 'if .stop_hook_active == true then "true" else "false" end' 2>/dev/null || echo false)"
fi
gitdir="$(git rev-parse --git-dir 2>/dev/null || true)"
merging=0
[ -n "$gitdir" ] && [ -f "$gitdir/MERGE_HEAD" ] && merging=1
rc=0; decide "$merging" "$active" || rc=$?
[ "$rc" = "2" ] && hook_fire_log merge-state-check "未解決のマージ(MERGE_HEAD)のまま停止" ""
exit "$rc"
