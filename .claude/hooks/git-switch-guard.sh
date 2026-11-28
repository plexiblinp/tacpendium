#!/usr/bin/env bash
# git-switch-guard.sh — PreToolUse(Bash) フック: `git switch` の実行前ゲート
#   (2026-11-06 追加・改善レーン 束 6・`D-1272` ・開発者承認。pre-push-guard.sh ・git-integrate-guard.sh と同じ「単一形だけ通す」型)
#
# 目的: クラウドのセッションが claude/ ブランチの無い `main` ／ detached HEAD で始まることが続いている
#   (原因はプラットフォームの側)。旧来の補い方(`git branch claude/<名前>` で名を付けるだけ)は HEAD が切り替わらず、
#     (a) `main` で始まるとローカルの `main` にコミットが積まれる
#     (b) push の前に毎回 `git branch -f claude/<名前> HEAD` が要る(打ち忘れると古いコミットが push される)
#     (c) HEAD が `main` ・detached の間は git-integrate-guard.sh が取り込み系を止めたまま
#   という危ない形を生んでいた。⇒ `.claude/settings.json` の deny から `Bash(git switch:*)` を外し、
#   本フックで **`git switch -c claude/<名前>` の単一形だけ**を通す。
#   `switch -c` は今の HEAD から新しい枝を作って移るだけで、履歴を書き換えず作業ツリーも捨てない。
#   ★`git checkout` は deny のまま(`checkout -- <path>` が作業を捨てる)。`git symbolic-ref` は採らない。
#
# 判定: コマンドに `git … switch` を含まなければ許可(exit 0)。
#   ★`git` と `switch` の間に大域オプション(`-C <dir>` ・`-c <k>=<v>` ・`--no-pager` 等)が挟まる形も
#     「含む」とみなし、単一形ではないので止める(pre-push-guard.sh の既知の穴＝remote-ops.md §6 を本フックでは塞ぐ)。
#   含む場合、次の単一形に完全一致するときのみ許可:
#     git switch -c claude/<名前>
#       <名前> ＝ 英小文字 ・数字で始まり、英小文字 ・数字 ・`-` ・`.` ・`/` だけ。
#              `..` ・`//` ・`/.` ・末尾の `/` ・`.` ・`.lock` は不可。
#       ほかのコマンドとつながない(`;` ・`&&` ・`|` ・`$(` ・バッククォート ・リダイレクトなし)。
#   さらに条件:
#     - 今が `main` ・`master` ・detached HEAD のどれか(claude/ ブランチ等の上からは作らない)
#     - 未解決のマージ(MERGE_HEAD)・rebase の途中が無い
#     - その名前のブランチがローカルにまだ無い
#   それ以外(-C ・--force ・--discard-changes ・--orphan ・--detach ・-m ・--create ・起点の指定 ・
#   claude/ 以外の名前 ・既存のブランチへの切り替え ・大域オプション ・複合コマンド)は exit 2 でブロック。
#
# 既知の誤検出: 語としての `git` と `switch` を同じコマンドに含むものは、切り替えでなくても止める
#   (例: コミットメッセージ ・`git log --grep switch`)。git-integrate-guard.sh より広い(pre-push-guard.sh は 2026-11-10 の束 7 から同じ取り方)
#   (対象の取り方は下の in_scope の注記)。⇒ コミットは `git commit -F <ファイル>` で打つ。
#
# ★設計卓の武装中(tmp/.design-desk-armed)は design-desk-guard.sh の許可リストに `switch` が無いため、
#   本フックの許可形でも通らない(変えていない)。
# ★フックは git に書き込まない。読むのは `rev-parse` ・`show-ref` だけ。
# 正本: docs/process/remote-ops.md §6.1.1 / AGENTS.md §7・§10
#
# 自己検査: bash .claude/hooks/git-switch-guard.sh --self-test
#   (環境変数 GSG_BRANCH / GSG_MERGE_HEAD / GSG_REBASE / GSG_EXISTS で状態を差し替えて判定だけを検査する)
set -euo pipefail

# --- 現在の状態(自己検査では環境変数で差し替える) --------------------------------------------
current_branch() {
  if [ -n "${GSG_BRANCH:-}" ]; then printf '%s' "$GSG_BRANCH"; return; fi
  git rev-parse --abbrev-ref HEAD 2>/dev/null || printf 'HEAD'
}
git_dir() { git rev-parse --git-dir 2>/dev/null || true; }
merge_in_progress() {
  if [ -n "${GSG_MERGE_HEAD:-}" ]; then [ "$GSG_MERGE_HEAD" = "1" ]; return; fi
  local d; d="$(git_dir)"
  [ -n "$d" ] && [ -f "$d/MERGE_HEAD" ]
}
rebase_in_progress() {
  if [ -n "${GSG_REBASE:-}" ]; then [ "$GSG_REBASE" = "1" ]; return; fi
  local d; d="$(git_dir)"
  [ -n "$d" ] && { [ -d "$d/rebase-merge" ] || [ -d "$d/rebase-apply" ]; }
}
branch_exists() { # $1=ブランチ名
  if [ -n "${GSG_EXISTS:-}" ]; then [ "$GSG_EXISTS" = "1" ]; return; fi
  git show-ref --verify --quiet "refs/heads/$1"
}

# --- 判定。0=許可 / 1=ブロック(理由を stdout に出す) ----------------------------------------
# 対象かどうか(★広く取る＝2026-11-06 レビュー 高-1 ・中-1 の是正):
#   引用符(" ')とバックスラッシュを剥がした後に、語としての `git` と語としての `switch` が**両方**あれば対象とみなす。
#   ⇒ `"git" switch` ・`\git switch` ・`/usr/bin/git switch` ・`git "switch"` ・`git s\witch` ・`git -C "a b" switch` ・
#     `bash -c "git switch …"` ・`eval` ・`x=switch; git $x` ・`git -c alias.sw=switch sw` ・`echo switch … | xargs git` も拾う。
#   語の境界は英数字 ・`_` ・`-`(`git-switch-guard.sh` のようなファイル名を拾わないため)。
#   ★残る穴(既知): 字を組み立てる形(`a=sw; git ${a}itch` ・`git ${x:-switch}`)・ファイルに書いたスクリプトの中身
#     (`bash ./x.sh`)は見えない。⇒ その形で打たない(pre-push-guard.sh の「残る穴」と同じ扱い。push 側の大域オプションの穴は 2026-11-10 束 7 で塞いだ)。
GIT_WORD_RE='(^|[^A-Za-z0-9_.-])git($|[^A-Za-z0-9_-])'
SWITCH_WORD_RE='(^|[^A-Za-z0-9_-])switch($|[^A-Za-z0-9_-])'
FORM_RE='^[[:space:]]*git[[:space:]]+switch[[:space:]]+-c[[:space:]]+(claude/[a-z0-9][a-z0-9./-]*)[[:space:]]*$'

in_scope() { # $1=コマンド
  local norm
  norm="$(printf '%s' "$1" | tr -d "\"'\\\\")"
  grep -qE "$GIT_WORD_RE" <<<"$norm" && grep -qE "$SWITCH_WORD_RE" <<<"$norm"
}

decide() {
  local cmd="$1" br name

  # `git` と `switch` を語として両方含まないコマンドは対象外
  if ! in_scope "$cmd"; then
    return 0
  fi

  # 単一形か(複数行のコマンドは単一形ではない)
  if [ "$(printf '%s\n' "$cmd" | wc -l)" -ne 1 ] || ! grep -qE "$FORM_RE" <<<"$cmd"; then
    echo "許可される switch は「git switch -c claude/<名前>」の単一形のみです(<名前>は英小文字 ・数字 ・- ・. ・/)。-C ・--force ・--discard-changes ・--orphan ・--detach ・-m ・--create ・起点の指定 ・claude/ 以外の名前 ・既存のブランチへの切り替え ・大域オプション(git -C 等)・複合コマンド ・リダイレクトは不可。"
    return 1
  fi
  name="$(printf '%s' "$cmd" | sed -E "s#${FORM_RE}#\\1#")"
  case "$name" in
    *..*|*//*|*/.*|*/|*.|*.lock|*.lock/*)
      echo "ブランチ名「$name」は使えません(.. ・// ・/. ・末尾の / ・. ・.lock は不可)。"
      return 1 ;;
  esac

  br="$(current_branch)"
  case "$br" in
    main|master|HEAD) ;;
    *)
      echo "現在のブランチが $br です。git switch -c で新しい claude/ ブランチを作れるのは main ・master ・detached HEAD のときだけです(既にブランチの上にいるなら作らずに進める)。"
      return 1 ;;
  esac
  if merge_in_progress; then
    echo "未解決のマージ(MERGE_HEAD)があります。ブランチは作らず、git merge --abort で戻して報告してください。"
    return 1
  fi
  if rebase_in_progress; then
    echo "rebase の途中です。ブランチは作らず、開発者へ報告してください。"
    return 1
  fi
  if branch_exists "$name"; then
    echo "ブランチ $name は既にあります。既存のブランチへの切り替えは開発者が行います(別の名前にするか、開発者へ聞く)。"
    return 1
  fi
  return 0
}

# --- 自己検査 ---------------------------------------------------------------------------------
self_test() {
  local fail=0 n_allow=0 n_block=0
  echo "# git-switch-guard.sh 自己検査"
  echo

  run_case() { # $1=期待(allow|block) $2=GSG_BRANCH $3=状態(none|merge|rebase|exists) $4=コマンド
    local want="$1" st="$3" cmd="$4" got m=0 r=0 e=0
    case "$st" in merge) m=1 ;; rebase) r=1 ;; exists) e=1 ;; esac
    if ( GSG_BRANCH="$2" GSG_MERGE_HEAD="$m" GSG_REBASE="$r" GSG_EXISTS="$e" decide "$cmd" ) >/dev/null 2>&1; then got=allow; else got=block; fi
    if [ "$want" = allow ]; then n_allow=$((n_allow + 1)); else n_block=$((n_block + 1)); fi
    if [ "$got" = "$want" ]; then
      printf 'OK  %-6s [%s%s] %s\n' "$want" "$2" "$([ "$st" = none ] || printf ' %s' "$st")" "${cmd:0:120}"
    else
      printf 'NG  期待=%-6s 実際=%-6s [%s %s] %s\n' "$want" "$got" "$2" "$st" "${cmd:0:120}"; fail=1
    fi
  }

  # 通すべきもの(陰性対照)
  run_case allow 'claude/x' none 'git status'
  run_case allow 'HEAD' none 'git branch --show-current'
  run_case allow 'HEAD' none 'git log --oneline -3'
  run_case allow 'HEAD' none 'grep -rn switch docs/'
  run_case allow 'HEAD' none 'git switch -c claude/m50-03'
  run_case allow 'main' none 'git switch -c claude/improvement-lane-bundle-6'
  run_case allow 'master' none 'git switch -c claude/a.b/c-1'
  run_case allow 'HEAD' none '  git switch -c claude/m50-03  '
  run_case allow 'HEAD' none 'git  switch  -c  claude/x1'

  # 塞ぐべきもの(陽性対照)
  # 状態
  run_case block 'claude/x' none 'git switch -c claude/y'
  run_case block 'wt/foo' none 'git switch -c claude/y'
  run_case block 'HEAD' merge 'git switch -c claude/y'
  run_case block 'HEAD' rebase 'git switch -c claude/y'
  run_case block 'HEAD' exists 'git switch -c claude/y'
  # フラグ
  run_case block 'HEAD' none 'git switch -C claude/y'
  run_case block 'HEAD' none 'git switch --force -c claude/y'
  run_case block 'HEAD' none 'git switch -f -c claude/y'
  run_case block 'HEAD' none 'git switch -c claude/y --discard-changes'
  run_case block 'HEAD' none 'git switch --orphan claude/y'
  run_case block 'HEAD' none 'git switch --detach'
  run_case block 'HEAD' none 'git switch --detach origin/main'
  run_case block 'HEAD' none 'git switch -m claude/y'
  run_case block 'HEAD' none 'git switch --create claude/y'
  run_case block 'HEAD' none 'git switch -c claude/y --track origin/main'
  # 起点の指定
  run_case block 'HEAD' none 'git switch -c claude/y origin/main'
  run_case block 'HEAD' none 'git switch -c claude/y HEAD~1'
  # 名前
  run_case block 'HEAD' none 'git switch -c feature/y'
  run_case block 'HEAD' none 'git switch -c main'
  run_case block 'HEAD' none 'git switch -c Claude/y'
  run_case block 'HEAD' none 'git switch -c claude/Y'
  run_case block 'HEAD' none 'git switch -c claude/'
  run_case block 'HEAD' none 'git switch -c claude/-x'
  run_case block 'HEAD' none 'git switch -c claude/a..b'
  run_case block 'HEAD' none 'git switch -c claude/a//b'
  run_case block 'HEAD' none 'git switch -c claude/a/.b'
  run_case block 'HEAD' none 'git switch -c claude/a/'
  run_case block 'HEAD' none 'git switch -c claude/a.'
  run_case block 'HEAD' none 'git switch -c claude/x.lock'
  run_case block 'HEAD' none 'git switch -c claude/a_b'
  # 既存への切り替え
  run_case block 'HEAD' none 'git switch claude/x'
  run_case block 'HEAD' none 'git switch main'
  run_case block 'HEAD' none 'git switch -'
  run_case block 'HEAD' none 'git switch'
  # 大域オプション
  run_case block 'HEAD' none 'git -C /tmp switch -c claude/y'
  run_case block 'HEAD' none 'git -c core.x=1 switch -c claude/y'
  run_case block 'HEAD' none 'git --no-pager switch -c claude/y'
  run_case block 'HEAD' none 'git -C /tmp --no-pager switch main'
  # 複合コマンド ・リダイレクト ・置換
  run_case block 'HEAD' none 'git switch -c claude/y && git status'
  run_case block 'HEAD' none 'git status; git switch -c claude/y'
  run_case block 'HEAD' none 'git status && git switch main'
  run_case block 'HEAD' none 'git switch -c claude/y | cat'
  run_case block 'HEAD' none 'git switch -c claude/y > /dev/null'
  run_case block 'HEAD' none 'git switch -c claude/y 2>&1'
  run_case block 'HEAD' none 'git switch -c claude/$(whoami)'
  run_case block 'HEAD' none 'git switch -c claude/`whoami`'
  run_case block 'HEAD' none 'cd /tmp && git switch -c claude/y'
  run_case block 'HEAD' none "$(printf 'git switch -c claude/y\ngit switch main')"
  run_case block 'HEAD' none 'echo $(git switch main)'
  # 長い入力(1 行目が危ない形 ＋ 約 300KB の行。2026-11-10 束 7 レビュー 中-1＝旧実装は grep -q の SIGPIPE で「対象外」と読み通した)
  run_case block 'HEAD' none "$(printf '%s\n# %s' "git switch main" "$(head -c 300000 /dev/zero | tr '\0' x)")"
  # 引用 ・バックスラッシュ ・パス ・間接(2026-11-06 レビュー 高-1 ・中-1)
  run_case block 'HEAD' none '"git" switch main'
  run_case block 'HEAD' none "'git' switch main"
  run_case block 'HEAD' none '\git switch main'
  run_case block 'HEAD' none '/usr/bin/git switch main'
  run_case block 'HEAD' none 'git "switch" main'
  run_case block 'HEAD' none 'git s\witch main'
  run_case block 'HEAD' none 'git -C "a b" switch main'
  run_case block 'HEAD' none 'FOO=1 git switch main'
  run_case block 'HEAD' none 'command git switch main'
  run_case block 'HEAD' none 'bash -c "git switch main"'
  run_case block 'HEAD' none "sh -c 'git switch main'"
  run_case block 'HEAD' none 'eval "git switch main"'
  run_case block 'HEAD' none 'git -c alias.sw=switch sw main'
  run_case block 'HEAD' none 'x=switch; git $x main'
  run_case block 'HEAD' none 'echo switch main | xargs git'
  run_case block 'HEAD' none '"git" switch -c claude/y'
  # 対象外(誤検出しない)
  run_case allow 'HEAD' none 'bash .claude/hooks/git-switch-guard.sh --self-test'
  run_case allow 'HEAD' none 'git add .claude/hooks/git-switch-guard.sh'
  run_case allow 'HEAD' none 'grep -n switch .git/HEAD'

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

# ★状態の差し替えは自己検査だけのもの。本体では効かせない(2026-11-06 レビュー 低-3)
unset GSG_BRANCH GSG_MERGE_HEAD GSG_REBASE GSG_EXISTS
# ★入力の cwd(コマンドが走る場所)で git の状態を見る(2026-11-06 レビュー 低-4)。取れなければ今の場所
hook_cwd=""
if command -v jq >/dev/null 2>&1; then
  hook_cwd="$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null || true)"
fi
if [ -n "$hook_cwd" ] && [ -d "$hook_cwd" ]; then cd "$hook_cwd" || true; fi

if reason="$(decide "$cmd")"; then
  exit 0
fi
hook_fire_log git-switch-guard "$reason" "$cmd"
echo "git-switch-guard: ブロックしました。${reason} (AGENTS.md §7/§10、docs/process/remote-ops.md §6.1.1)" >&2
exit 2
