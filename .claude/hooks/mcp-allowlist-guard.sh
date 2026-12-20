#!/usr/bin/env bash
# mcp-allowlist-guard.sh — PreToolUse(mcp__*) フック: MCP の道具を「名指しで許したものだけ」通す
#
# 2026-11-18 改善レーン(followup `manufacturing-pr-watch-permission` ・D-1368)。
# 目的: 製造のセッションが自分の PR を見張れる(CI の赤 ・レビューのコメントを受け取る)ようにする。
#   2026-07-20〜2026-11-17 は .claude/settings.json の deny が `mcp__*` を一括で止めていた(GitHub MCP は
#   Bash と別の経路で main へ書けるため＝push_files ・create_or_update_file ・merge_pull_request 等)。
#   2026-11-18 から本フックが settings の PreToolUse(matcher `mcp__.*`)に登録済みである(`60d2947`＝開発者が当てた)。
#
# なぜ「止める道具を列挙」ではなく「許す道具を列挙」なのか(開発者の決定 2026-11-17):
#   GitHub MCP ・クラウドの仕組みの MCP は道具が増える。列挙で止める方式は、新しい書く道具が増えた日に
#   silent に素通しになる。**許可リスト方式なら集合が閉じる**(design-desk-guard.sh と同じ型)。
#   過剰に止めたときは見えるので直せる。
#   ★第 2 層として、main へ届く 7 つ(push_files ・create_or_update_file ・delete_file ・merge_pull_request ・
#   enable_pr_auto_merge ・update_pull_request_branch ・create_branch)は settings の deny にも名指しで残す
#   (本フックの登録が消えた ・無効にされたときの保険。開発者の決定 2026-11-18＝レビュー 中-2)。
#
# 判定:
#   (1) 道具の名前のどこにも mcp__ が無い(大文字小文字を問わない)⇒ 対象外(exit 0)
#   (2) 設計卓の武装中(tmp/.design-desk-armed が在る)⇒ 許可リストの道具も含めて全部止める
#   (3) 許可リストと**完全一致**するものだけ通す(前方一致 ・ワイルドカードを使わない)。ほかは止める
#   (4) 入力が読めない ・名前が取れない ・名前に英数字 ・_ ・- 以外(空白 ・改行 ・エスケープ等)が混じる
#       のに入力に mcp__ が見える ⇒ 止める(倒れるなら止める側へ)
#   止めるときは必ず exit 2(PreToolUse で道具を止めるのは exit 2 だけ。ほかの非 0 は道具が走る)。
#
# なぜ ask に頼らないのか: Claude Code on the web では ask が実質機能しない＝確認なしに素通りする
#   (2026-07-20 V-2 実測。docs/process/remote-ops.md §6)。⇒ **クラウドでは許可リストに無い MCP の道具を
#   止めるのは本フックだけ**である。permissions.allow に 6 つを名前で載せるのは、devContainer で毎回の
#   確認の問いを出さないため。settings では onFailure: block を付けて登録する(フックが落ちても止める)。
#
# 自己検査: bash .claude/hooks/mcp-allowlist-guard.sh --self-test
set -uo pipefail

ROOT="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
MARKER="$ROOT/tmp/.design-desk-armed"

# 許可リスト(完全一致)。★足すときは開発者の承認を得て、自己検査の表にも足す。
#   見張り = PR の活動の購読 ・解除(クラウドの仕組み側のサーバ。GitHub MCP ではない)
#   読む   = PR の中身 ・差分 ・CI ・レビュー ・コメント(pull_request_read の 9 メソッドはすべて読む)
#            ／ 失敗した check run の出力 ／ ジョブのログ ／ PR の一覧(自ブランチの PR 番号を引く)
ALLOWED_TOOLS=(
  "mcp__claude-code-remote__subscribe_pr_activity"
  "mcp__claude-code-remote__unsubscribe_pr_activity"
  "mcp__github__pull_request_read"
  "mcp__github__get_check_run"
  "mcp__github__get_job_logs"
  "mcp__github__list_pull_requests"
)

block() { # $1=理由 $2=道具の名前
  hook_fire_log mcp-allowlist-guard "$1" "${2:-}"
  echo "mcp-allowlist-guard: ブロックしました。" >&2
  echo "  理由: $1" >&2
  echo "  道具: ${2:-(名前が取れない)}" >&2
  echo "" >&2
  echo "  MCP の道具は、PR の見張りと読むだけの 6 つを名指しで許しています(.claude/hooks/mcp-allowlist-guard.sh)。" >&2
  echo "  PR へのコメント ・PR の作成 ・merge ・ファイルの書き込み ・push ・ブランチの作成は MCP では行いません" >&2
  echo "  (push は git push origin claude/<ブランチ> の単一形＝AGENTS.md §7)。許す道具を足すのは開発者の判断です。" >&2
  exit 2
}

is_mcp_name() { # 大文字小文字を問わず、名前のどこかに mcp__ を含むか(matcher mcp__.* は位置を問わない)
  local lower
  lower="$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]')"
  [ "${lower#*mcp__}" != "$lower" ]
}

is_plain_name() { # 英数字 ・_ ・- だけか(実在する MCP の道具の名前の字)
  [[ "$1" =~ ^[A-Za-z0-9_-]+$ ]]
}

# 道具の名前を判定する。通してよければ return 0、駄目なら block する。
decide() { # $1=道具の名前 $2=武装中か(1/0)
  local name="$1" armed="$2" a
  is_mcp_name "$name" || return 0
  [ "$armed" = "1" ] && block "設計卓の武装中は MCP の道具をすべて止めます" "$name"
  for a in "${ALLOWED_TOOLS[@]}"; do
    [ "$name" = "$a" ] && return 0
  done
  block "許可リスト(6 つ・完全一致)に無い MCP の道具です" "$name"
}

# stdin の JSON から tool_name を取る(jq → python3)。取れなければ空。
#   ★コマンド置換は末尾の改行を落とす ⇒ 改行なしで出し、番兵の . を付けてから外す(レビュー 低-2)。
extract_name() { # $1=入力
  local name=""
  if command -v jq >/dev/null 2>&1; then
    name="$( { jq -j '.tool_name | strings' 2>/dev/null <<<"$1" || true; printf '.'; } )"
    name="${name%.}"
  fi
  if [ -z "$name" ] && command -v python3 >/dev/null 2>&1; then
    name="$( { python3 -c 'import json,sys
try:
    v=json.load(sys.stdin).get("tool_name","")
    sys.stdout.write(v if isinstance(v,str) else "")
except Exception:
    pass' 2>/dev/null <<<"$1" || true; printf '.'; } )"
    name="${name%.}"
  fi
  printf '%s' "$name"
}

main() {
  local input name armed=0
  input="$(cat)"
  name="$(extract_name "$input"; printf .)"; name="${name%.}"   # 番兵＝末尾の改行を落とさない
  [ -f "$MARKER" ] && armed=1
  if [ -z "$name" ] || ! is_plain_name "$name"; then
    # 名前が取れない ・字が普通でない。入力に mcp__ が見えれば止める(倒れるなら止める側)。見えなければ対象外。
    # ★grep -q はヒアストリングで読む(printf … | grep -q は長い入力で SIGPIPE に倒れる＝束 7 ・8a)
    if grep -qi 'mcp__' <<<"$input"; then
      block "入力から道具の名前を読めません(MCP の道具らしいので止めます)" ""
    fi
    exit 0
  fi
  decide "$name" "$armed"
  exit 0
}

self_test() {
  local fail=0 t n_allow=0 n_block=0
  t="$(mktemp -d)" || return 2
  mkdir -p "$t/unarmed/tmp" "$t/armed/tmp"
  touch "$t/armed/tmp/.design-desk-armed"
  echo "# mcp-allowlist-guard.sh 自己検査(すべて stdin に JSON を渡す本番の経路で判定する)"
  echo

  run_case() { # $1=期待(allow|block) $2=武装(unarmed|armed) $3=見出し $4=stdin
    local want="$1" root="$t/$2" label="$3" got
    local rc
    printf '%s' "$4" | CLAUDE_PROJECT_DIR="$root" bash "$SELF" >/dev/null 2>&1; rc=${PIPESTATUS[1]}
    # ★止めるのは exit 2 だけ(ほかの非 0 は PreToolUse では道具が走る＝レビュー 中-1)
    case "$rc" in 0) got=allow ;; 2) got=block ;; *) got="rc=$rc" ;; esac
    if [ "$got" = "$want" ]; then
      printf 'OK  %-5s %-7s %s\n' "$want" "$2" "$label"
      if [ "$want" = allow ]; then n_allow=$((n_allow+1)); else n_block=$((n_block+1)); fi
    else
      printf 'NG  期待=%-5s 実際=%-5s %-7s %s\n' "$want" "$got" "$2" "$label"; fail=1
    fi
  }
  j() { printf '{"tool_name":"%s","tool_input":{}}' "$1"; }

  echo "## (a) 許す 6 つ(全数)が通る"
  local a
  for a in "${ALLOWED_TOOLS[@]}"; do run_case allow unarmed "$a" "$(j "$a")"; done

  echo "## (b) 書く道具の代表が止まる"
  for a in create_or_update_file push_files delete_file create_branch merge_pull_request \
           enable_pr_auto_merge update_pull_request_branch create_pull_request update_pull_request \
           add_issue_comment add_reply_to_pull_request_comment pull_request_review_write \
           issue_write actions_run_trigger create_repository; do
    run_case block unarmed "mcp__github__$a" "$(j "mcp__github__$a")"
  done

  echo "## (c) 読むだけでも許可リストに無い GitHub の道具は止まる"
  for a in get_file_contents list_commits issue_read actions_get; do
    run_case block unarmed "mcp__github__$a" "$(j "mcp__github__$a")"
  done

  echo "## (d) 許可リストに無い架空の名前が止まる(前方一致 ・大文字小文字の揺れを含む)"
  run_case block unarmed "mcp__github__future_write_tool" "$(j mcp__github__future_write_tool)"
  run_case block unarmed "mcp__github__pull_request_read_write(許す名前の延長)" "$(j mcp__github__pull_request_read_write)"
  run_case block unarmed "mcp__claude-code-remote__subscribe_pr_activity_and_merge" "$(j mcp__claude-code-remote__subscribe_pr_activity_and_merge)"
  # 大文字の 2 行は matcher(大小を区別)ではフックまで届かない。フック単体の防御として持つ
  run_case block unarmed "MCP__github__push_files(大文字・フック単体の防御)" "$(j MCP__github__push_files)"
  run_case block unarmed "Mcp__github__pull_request_read(許す名前の大文字違い・同上)" "$(j Mcp__github__pull_request_read)"
  run_case block unarmed "x_mcp__github__push_files(途中に mcp__)" "$(j x_mcp__github__push_files)"
  run_case block unarmed "' mcp__github__push_files'(先頭に空白)" "$(j ' mcp__github__push_files')"
  run_case block unarmed "許す名前 + 末尾の改行(JSON の \n)" '{"tool_name":"mcp__github__pull_request_read\n","tool_input":{}}'
  run_case block unarmed "許す名前 + 末尾のタブ(JSON の \t)" '{"tool_name":"mcp__github__pull_request_read\t","tool_input":{}}'

  echo "## (e) GitHub 以外のサーバの道具が止まる"
  for a in mcp__claude-code-remote__create_session mcp__claude-code-remote__update_environment \
           mcp__claude-code-remote__request_credential mcp__claude-code-remote__create_trigger \
           mcp__claude-code-remote__send_message mcp__Claude_Docs__batch mcp__other__anything; do
    run_case block unarmed "$a" "$(j "$a")"
  done

  echo "## (f) 武装中は許す 6 つも止まる"
  for a in "${ALLOWED_TOOLS[@]}"; do run_case block armed "$a" "$(j "$a")"; done

  echo "## (g) MCP でない道具は対象外(武装中も本フックは触らない)"
  run_case allow unarmed "Bash" '{"tool_name":"Bash","tool_input":{"command":"git status"}}'
  run_case allow armed   "Read" '{"tool_name":"Read","tool_input":{"file_path":"docs/x.md"}}'

  echo "## (h) 入力が読めない ・名前が取れない"
  run_case block unarmed "壊れた JSON に mcp__ が見える" '{"tool_name":"mcp__github__push_files",'
  run_case block unarmed "tool_name が文字列でない ・入力に mcp__ が見える" '{"tool_name":["mcp__github__push_files"]}'
  run_case allow unarmed "空の入力(MCP の気配なし)" ''

  echo "## (i) 長い入力(tool_input に約 300KB)でも判定が倒れない"
  local big
  big="$(head -c 300000 /dev/zero | tr '\0' x)"
  run_case allow unarmed "pull_request_read + 300KB" "$(printf '{"tool_name":"mcp__github__pull_request_read","tool_input":{"x":"%s"}}' "$big")"
  run_case block unarmed "push_files + 300KB" "$(printf '{"tool_name":"mcp__github__push_files","tool_input":{"x":"%s"}}' "$big")"
  run_case block unarmed "壊れた JSON + 300KB の後ろに mcp__" "$(printf '{"tool_input":{"x":"%s mcp__github__push_files' "$big")"

  rm -rf "$t"
  echo
  if [ "$fail" -eq 0 ]; then
    echo "自己検査: 合格(通すべき ${n_allow} 件・止めるべき ${n_block} 件の判定が期待どおり)"
  else
    echo "自己検査: **不合格**"
  fi
  return "$fail"
}

# フックの発火の記録(改善レーン 束 8b・T3)。判定には関わらない。無ければ何もしない
. "$(dirname "${BASH_SOURCE[0]}")/fire-log.sh" 2>/dev/null || true   # 失敗しても判定へ響かせない(束 8b レビュー 中-2)
declare -F hook_fire_log >/dev/null || hook_fire_log() { :; }

SELF="${BASH_SOURCE[0]}"
if [ "${1:-}" = "--self-test" ]; then
  export HOOK_FIRE_LOG_DISABLE=1
  self_test
  exit $?
fi

main
