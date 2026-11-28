#!/usr/bin/env bash
# pre-push-guard.sh — PreToolUse(Bash) フック: git push の実行前ゲート(2026-07-20 追加)
#
# 目的: push を「git push origin claude/<branch>」の単一形のみに機械的に制限する。
#   settings.json の allow/deny はプレフィックス一致のため、refspec 形(HEAD:main)・フラグ並べ替え・
#   複合コマンドで漏れうる。また Claude Code on the web ではパーミッションの都度確認(ask)が
#   実質機能せず、プラットフォームのブランチ制限も「デフォルトブランチ保護」止まりで
#   任意ブランチ(testperm/* 等)への push が通ることを実測済み(2026-07-20 V-2)。
#   本フックはリポジトリからコミット配布されるため devContainer・クラウドの両方で発火する。
# 判定: コマンドが push の対象(下の in_scope)でなければ許可(exit 0)。対象の場合、
#   「git push origin claude/<branch>」(単一ブランチ名・refspec/フラグ/複合コマンドなし・1 行)に
#   完全一致するときのみ許可。それ以外は exit 2 でブロック。
#
# ★2026-11-10 改訂(改善レーン 束 7・followup pre-push-guard-no-self-test・開発者承認):
#   (1) 対象の取り方を git-switch-guard.sh と同じにした——引用符(" ')とバックスラッシュを剥がした後に、
#       語としての `git` と語としての `push` が**両方**あれば対象。⇒ 大域オプションが挟まる形
#       (`git -C <dir> push …` ・`git -c k=v push …` ・`git --no-pager push …`。remote-ops.md §6 の表の既知の穴)・
#       `"git" push` ・`\git push` ・`/usr/bin/git push` ・`bash -c "git push …"` ・`git -c alias.p=push p` も拾う。
#   (2) 複数行のコマンドは単一形ではない(旧実装は grep が行ごとに当たるため、1 行目が許可形なら 2 行目以降が素通りした)。
#   (3) **許す形は変えていない**(下の FORM_RE は旧実装の正規表現と同じ。名前の字の集合も同じ)。
#   (4) `--self-test` を足した(旧実装で通った形 ・止まった形をケースで並べる)。
#
# 既知の誤検出: 語としての `git` と `push` を同じコマンドに含むものは、push でなくても止める
#   (例: コミットメッセージ ・`git log --grep push`)。git-switch-guard.sh と同じ型。⇒ コミットは `git commit -F <ファイル>` で打つ。
# ★残る穴(既知): 字を組み立てる形(`a=pu; git ${a}sh`)・ファイルに書いたスクリプトの中身(`bash ./x.sh`)は見えない。⇒ その形で打たない。
# 正本: docs/process/remote-ops.md §6 / AGENTS.md §7・§10
#
# 自己検査: bash .claude/hooks/pre-push-guard.sh --self-test
set -euo pipefail

# 語の境界は英数字 ・`_` ・`-`(`pre-push-guard.sh` のようなファイル名を拾わないため)。git-switch-guard.sh と同じ。
GIT_WORD_RE='(^|[^A-Za-z0-9_.-])git($|[^A-Za-z0-9_-])'
PUSH_WORD_RE='(^|[^A-Za-z0-9_-])push($|[^A-Za-z0-9_-])'
# 許可される唯一の形(★旧実装と同じ正規表現。広げも狭めもしない)
FORM_RE='^[[:space:]]*git[[:space:]]+push[[:space:]]+origin[[:space:]]+claude/[A-Za-z0-9._-][A-Za-z0-9._/-]*[[:space:]]*$'

in_scope() { # $1=コマンド
  local norm
  norm="$(printf '%s' "$1" | tr -d "\"'\\\\")"
  grep -qE "$GIT_WORD_RE" <<<"$norm" && grep -qE "$PUSH_WORD_RE" <<<"$norm"
}

# 0=許可 / 1=ブロック
decide() {
  local cmd="$1"
  if ! in_scope "$cmd"; then
    return 0
  fi
  if [ "$(printf '%s\n' "$cmd" | wc -l)" -ne 1 ]; then
    return 1
  fi
  grep -qE "$FORM_RE" <<<"$cmd"
}

# --- 自己検査 ---------------------------------------------------------------------------------
self_test() {
  local fail=0 n_allow=0 n_block=0
  echo "# pre-push-guard.sh 自己検査"
  echo
  run_case() { # $1=期待(allow|block) $2=コマンド
    local want="$1" cmd="$2" got
    if decide "$cmd"; then got=allow; else got=block; fi
    if [ "$want" = allow ]; then n_allow=$((n_allow + 1)); else n_block=$((n_block + 1)); fi
    if [ "$got" = "$want" ]; then
      printf 'OK  %-6s %s\n' "$want" "$(printf '%s' "${cmd:0:120}" | tr '\n' '⏎')"
    else
      printf 'NG  期待=%-6s 実際=%-6s %s\n' "$want" "$got" "$(printf '%s' "${cmd:0:120}" | tr '\n' '⏎')"; fail=1
    fi
  }

  # [A] 許す形(旧実装でも通った。★広げも狭めもしない)
  run_case allow 'git push origin claude/x'
  run_case allow 'git push origin claude/loving-shannon-813itk'
  run_case allow '  git push origin claude/x  '
  run_case allow 'git  push  origin  claude/a.b/c-1'
  run_case allow 'git push origin claude/A_B'
  run_case allow 'git push origin claude/-x'

  # [B] 止める形(旧実装でも止まった)
  run_case block 'git push'
  run_case block 'git push origin'
  run_case block 'git push origin main'
  run_case block 'git push origin master'
  run_case block 'git push origin HEAD:main'
  run_case block 'git push origin claude/x:main'
  run_case block 'git push origin HEAD:claude/x'
  run_case block 'git push -u origin claude/x'
  run_case block 'git push --force origin claude/x'
  run_case block 'git push origin claude/x --force'
  run_case block 'git push -f origin claude/x'
  run_case block 'git push origin +claude/x'
  run_case block 'git push origin claude/x main'
  run_case block 'git push upstream claude/x'
  run_case block 'git push origin feature/x'
  run_case block 'git push origin claude/'
  run_case block 'git push --all origin'
  run_case block 'git push --tags origin'
  run_case block 'git push origin --delete claude/x'
  run_case block 'git push origin claude/x && git status'
  run_case block 'git status; git push origin main'
  run_case block 'git push origin claude/x | cat'
  run_case block 'git push origin claude/x 2>&1'
  run_case block 'git push origin claude/$(whoami)'
  run_case block 'cd /tmp && git push origin claude/x'

  # [C] 止める形(★旧実装では通った＝束 7 で塞いだ穴)
  # 大域オプション(remote-ops.md §6 の表の既知の穴)
  run_case block 'git -C /tmp push origin main'
  run_case block 'git -C /tmp push origin claude/x'
  run_case block 'git -c core.x=1 push origin main'
  run_case block 'git --no-pager push origin main'
  # 引用 ・バックスラッシュ ・パス ・間接
  run_case block '"git" push origin main'
  run_case block "'git' push origin main"
  run_case block '\git push origin main'
  run_case block '/usr/bin/git push origin main'
  run_case block 'git "push" origin main'
  run_case block 'git p\ush origin main'
  run_case block 'bash -c "git push origin main"'
  run_case block 'git -c alias.p=push p origin main'
  run_case block 'echo push origin main | xargs git'
  run_case block 'echo $(git push origin main)'
  # 複数行(旧実装は 1 行目の許可形で全体を通した)
  run_case block "$(printf 'git push origin claude/x\ngit push origin main')"
  run_case block "$(printf 'git push origin claude/x\nrm -rf build')"
  # 長い入力(1 行目が危ない形 ＋ 約 300KB の行。2026-11-10 束 7 レビュー 中-1＝旧実装は grep -q の SIGPIPE で「対象外」と読み通した)
  run_case block "$(printf '%s\n# %s' "git push origin main" "$(head -c 300000 /dev/zero | tr '\0' x)")"
  run_case block "$(printf '%s\n# %s' "git -C /tmp push origin main" "$(head -c 300000 /dev/zero | tr '\0' x)")"

  # [D] 対象外(誤検出しない)
  run_case allow 'git status'
  run_case allow 'git log --oneline -3'
  run_case allow 'bash .claude/hooks/pre-push-guard.sh --self-test'
  run_case allow 'git add .claude/hooks/pre-push-guard.sh'
  run_case allow 'grep -rn push docs/'
  run_case allow 'git commit -F /tmp/msg.txt'

  echo
  if [ "$fail" -eq 0 ]; then
    echo "自己検査: 合格(通すべき ${n_allow} 件・塞ぐべき ${n_block} 件の判定が期待どおり)"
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

if decide "$cmd"; then
  exit 0
fi

hook_fire_log pre-push-guard "許可形でない push" "$cmd"
echo "pre-push-guard: ブロックしました。許可される push は「git push origin claude/<ブランチ名>」の単一形のみです(refspec 形〔HEAD:xxx〕・フラグ・大域オプション〔git -C 等〕・複合コマンド・複数行・claude/ 以外の宛先は不可)。それ以外のリモート反映は開発者が行います(AGENTS.md §7/§10、docs/process/remote-ops.md §6)。★push でないのに止まったときは、コマンドが語の git と push を両方含んでいないかを見る(コミットは git commit -F <ファイル>)。" >&2
exit 2
