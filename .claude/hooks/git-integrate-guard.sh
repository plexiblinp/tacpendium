#!/usr/bin/env bash
# git-integrate-guard.sh — PreToolUse(Bash) フック: git の「取り込み系」(fetch / pull / merge)の実行前ゲート
#   (2026-09-22 追加・開発者承認。followup `git-permission-review` が元々指定していた「単一形のみ通すフック」型の第 2 段)
#
# 目的: 2026-09-21 に `.claude/settings.json` で fetch / pull / merge を deny から allow へ移した(`D-929`)。
#   allow はプレフィックス一致なので、次がすべて通ってしまう:
#     - 他レーンの並列ブランチ・廃棄済みブランチの取り込み(`git merge origin/claude/other`)
#     - refspec 形でのローカル参照の書き換え(`git fetch origin +main:main`)
#     - devContainer で main をチェックアウトしたまま Claude を動かしたときの、ローカル main への merge
#   本フックは「取り込み元は origin/main と origin/<自ブランチ> の 2 つだけ」を機械で保証する。
#   pre-push-guard.sh(push を単一形に制限)と対を成す。コミット配布されるため devContainer・クラウドの両方で発火する。
#
# 判定: コマンドに git fetch / pull / merge を含まなければ許可(exit 0)。含む場合、次の単一形に完全一致するときのみ許可:
#     git fetch origin
#     git pull --ff-only origin <自ブランチ>
#     git merge --ff-only origin/<自ブランチ>
#     git merge [--no-edit] origin/main
#     git merge --abort
#   それ以外(refspec / 他ブランチ / フラグ並べ替え / 複合コマンド)は exit 2 でブロック。
#   さらに、現在のブランチが main のとき・detached HEAD のときは取り込み系をすべてブロックし、
#   未解決のマージ(.git/MERGE_HEAD)があるときは `git merge --abort` 以外をブロックする。
#
# ★設計卓の武装中(tmp/.design-desk-armed)は design-desk-guard.sh が先に止めるため、本フックの許可形でも通らない。
# 正本: docs/process/remote-ops.md §6.3 / AGENTS.md §7・§10
#
# 自己検査: bash .claude/hooks/git-integrate-guard.sh --self-test
#   (環境変数 GIG_BRANCH / GIG_MERGE_HEAD で現在ブランチとマージ状態を差し替えて判定だけを検査する)
set -euo pipefail

# --- 現在の状態(自己検査では環境変数で差し替える) --------------------------------------------
current_branch() {
  if [ -n "${GIG_BRANCH:-}" ]; then printf '%s' "$GIG_BRANCH"; return; fi
  git rev-parse --abbrev-ref HEAD 2>/dev/null || printf 'HEAD'
}
merge_in_progress() {
  if [ -n "${GIG_MERGE_HEAD:-}" ]; then [ "$GIG_MERGE_HEAD" = "1" ]; return; fi
  local d
  d="$(git rev-parse --git-dir 2>/dev/null || true)"
  [ -n "$d" ] && [ -f "$d/MERGE_HEAD" ]
}

# --- 判定。0=許可 / 1=ブロック(理由を stdout に出す) ----------------------------------------
decide() {
  local cmd="$1" br

  # 取り込み系を含まないコマンドは対象外
  if ! grep -qE '(^|[;&|[:space:]])git[[:space:]]+(fetch|pull|merge)([[:space:]]|$)' <<<"$cmd"; then
    return 0
  fi

  br="$(current_branch)"
  # 逃げ道: 進行中のマージの中止は常に許可(複合コマンドでない単一形のみ)
  if grep -qE '^[[:space:]]*git[[:space:]]+merge[[:space:]]+--abort[[:space:]]*$' <<<"$cmd"; then
    return 0
  fi
  if [ "$br" = "main" ] || [ "$br" = "master" ]; then
    echo "現在のブランチが $br です。main 上では取り込み系(fetch / pull / merge)を打てません。claude/ ブランチが無いなら先に単独で「git switch -c claude/<名前>」を打つ(remote-ops.md §6.1.1)。それ以外の作業ブランチへは開発者が切り替えてください。"
    return 1
  fi
  if [ "$br" = "HEAD" ]; then
    echo "detached HEAD(ブランチに居ない状態)です。取り込み系(fetch / pull / merge)は打てません。claude/ ブランチが無いなら先に単独で「git switch -c claude/<名前>」を打つ(remote-ops.md §6.1.1)。それ以外の作業ブランチへは開発者が切り替えてください。"
    return 1
  fi
  if merge_in_progress; then
    echo "未解決のマージ(MERGE_HEAD)があります。解決は行わず git merge --abort で戻し、コンフリクトの内容を報告してください。"
    return 1
  fi

  # 許可される単一形(前後空白のみ許容・複合コマンド不可)
  local esc
  esc="$(printf '%s' "$br" | sed -e 's/[.[\*^$/]/\\&/g')"
  if grep -qE '^[[:space:]]*git[[:space:]]+fetch[[:space:]]+origin[[:space:]]*$' <<<"$cmd"; then return 0; fi
  if grep -qE "^[[:space:]]*git[[:space:]]+pull[[:space:]]+--ff-only[[:space:]]+origin[[:space:]]+${esc}[[:space:]]*\$" <<<"$cmd"; then return 0; fi
  if grep -qE "^[[:space:]]*git[[:space:]]+merge[[:space:]]+--ff-only[[:space:]]+origin/${esc}[[:space:]]*\$" <<<"$cmd"; then return 0; fi
  if grep -qE '^[[:space:]]*git[[:space:]]+merge[[:space:]]+(--no-edit[[:space:]]+)?origin/main[[:space:]]*$' <<<"$cmd"; then return 0; fi

  echo "許可される取り込みは次の単一形のみです: 「git fetch origin」／「git pull --ff-only origin ${br}」／「git merge --ff-only origin/${br}」／「git merge origin/main」／「git merge --abort」。refspec 形・他ブランチ・フラグ・複合コマンドは不可。他レーンや廃棄済みブランチの取り込みは開発者が行います。"
  return 1
}

# --- 自己検査 ---------------------------------------------------------------------------------
self_test() {
  local fail=0
  echo "# git-integrate-guard.sh 自己検査"
  echo

  run_case() { # $1=期待(allow|block) $2=GIG_BRANCH $3=GIG_MERGE_HEAD $4=コマンド
    local want="$1" cmd="$4" got
    if ( GIG_BRANCH="$2" GIG_MERGE_HEAD="$3" decide "$cmd" ) >/dev/null 2>&1; then got=allow; else got=block; fi
    if [ "$got" = "$want" ]; then
      printf 'OK  %-6s [%s%s] %s\n' "$want" "$2" "$([ "$3" = 1 ] && printf ' MERGE_HEAD')" "${cmd:0:120}"
    else
      printf 'NG  期待=%-6s 実際=%-6s [%s] %s\n' "$want" "$got" "$2" "${cmd:0:120}"; fail=1
    fi
  }

  local B='claude/some-branch-x1y2z3'

  # 通すべきもの(陰性対照)
  run_case allow "$B" 0 'git status'
  run_case allow "$B" 0 'git fetch origin'
  run_case allow "$B" 0 "git pull --ff-only origin $B"
  run_case allow "$B" 0 "git merge --ff-only origin/$B"
  run_case allow "$B" 0 'git merge origin/main'
  run_case allow "$B" 0 'git merge --no-edit origin/main'
  run_case allow "$B" 0 'git merge --abort'
  run_case allow "$B" 1 'git merge --abort'
  run_case allow 'chore/some-work' 0 'git merge origin/main'
  run_case allow "$B" 0 'git log --merges -3'

  # 塞ぐべきもの(陽性対照)
  run_case block "$B" 0 'git fetch origin +main:main'
  run_case block "$B" 0 'git fetch origin main:main'
  run_case block "$B" 0 'git fetch --all'
  run_case block "$B" 0 'git merge origin/claude/other-lane'
  run_case block "$B" 0 'git merge some-local-branch'
  run_case block "$B" 0 'git merge main'
  run_case block "$B" 0 'git merge --no-ff origin/main'
  run_case block "$B" 0 'git merge -s ours origin/main'
  run_case block "$B" 0 'git pull origin main'
  run_case block "$B" 0 "git pull origin $B"
  run_case block "$B" 0 'git pull --ff-only origin claude/other-lane'
  run_case block "$B" 0 'git fetch origin && git merge origin/main'
  run_case block "$B" 0 'git status; git merge origin/main'
  # 長い入力(1 行目が危ない形 ＋ 約 300KB の行。2026-11-10 束 7 レビュー 中-1＝旧実装は grep -q の SIGPIPE で「対象外」と読み通した)
  run_case block "$B" 0 "$(printf '%s\n# %s' "git merge origin/claude/other-lane" "$(head -c 300000 /dev/zero | tr '\0' x)")"
  run_case block 'main' 0 'git merge origin/main'
  run_case block 'main' 0 'git fetch origin'
  run_case block 'main' 0 "git pull --ff-only origin main"
  run_case block "$B" 1 'git merge origin/main'
  run_case block "$B" 1 'git fetch origin'
  run_case block 'HEAD' 0 'git merge origin/main'
  run_case block 'HEAD' 0 'git fetch origin'
  run_case allow 'HEAD' 1 'git merge --abort'

  echo
  if [ "$fail" -eq 0 ]; then
    echo "自己検査: 合格(通すべき 11 件・塞ぐべき 21 件の判定が期待どおり)"
  else
    echo "自己検査: **不合格**"
  fi
  return "$fail"
}

# フックの発火の記録(改善レーン 束 8b・T3)。判定には関わらない。無ければ何もしない
. "$(dirname "${BASH_SOURCE[0]}")/fire-log.sh" 2>/dev/null || true   # 失敗しても判定へ響かせない(束 8b レビュー 中-2)
declare -F hook_fire_log >/dev/null || hook_fire_log() { :; }
if [ "${1:-}" = "--self-test" ]; then
  self_test
  exit $?
fi

# --- フック本体 -------------------------------------------------------------------------------
input="$(cat)"
cmd=""
if command -v jq >/dev/null 2>&1; then
  cmd="$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null || true)"
fi
if [ -z "$cmd" ] && command -v python3 >/dev/null 2>&1; then
  cmd="$(printf '%s' "$input" | python3 -c 'import json,sys
try:
    print(json.load(sys.stdin).get("tool_input",{}).get("command",""))
except Exception:
    pass' 2>/dev/null || true)"
fi
# 解析不能時は安全側: 生入力全体を判定対象にする
if [ -z "$cmd" ]; then cmd="$input"; fi

# ★状態の差し替えは自己検査だけのもの。本体では効かせない(2026-11-10 改善レーン 束 7・
#   followup git-integrate-guard-env-override-in-hook-path。git-switch-guard.sh と同じ形)
unset GIG_BRANCH GIG_MERGE_HEAD

if reason="$(decide "$cmd")"; then
  exit 0
fi
hook_fire_log git-integrate-guard "$reason" "$cmd"
echo "git-integrate-guard: ブロックしました。${reason} (AGENTS.md §7/§10、docs/process/remote-ops.md §6.3)" >&2
exit 2
