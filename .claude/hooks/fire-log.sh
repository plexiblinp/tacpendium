#!/usr/bin/env bash
# fire-log.sh — フックの発火の記録(2026-11-16・改善レーン 束 8b・監査 T3)。他のフックから source して使う。
#
# 止めたフックが、止める直前に 1 行を追記する:
#   <ISO 時刻>\t<フック>\t<止めた理由(先頭 160 文字)>\t<コマンドの先頭 120 文字>
#   (改行は ⏎、タブ ・CR は空白へ。**文字単位**で切る＝UTF-8 を途中で切らない。束 8b レビュー 中-1)
# 置き場: <リポジトリ>/tmp/hook-fires.log(追跡されない。.gitignore の /tmp/)。
# 目的: 「このフックは事故を止めているか」を次のプロセスの見直しで数えられるようにする
#   (docs/process/20261004-process-review-cadence.md §2.1。監査は発火の記録が無く、文書の言及からしか判断できなかった)。
#
# ★判定には一切関わらない。書けなくても黙って続ける(フックの許す形 ・止める形を変えない)。
#   source する側は `. fire-log.sh 2>/dev/null || true` の形で読み、失敗しても判定の経路へ響かせない(レビュー 中-2)。
# ★自己検査の中では書かない——呼び手が HOOK_FIRE_LOG_DISABLE=1 を立てる(各フックの --self-test の分岐)。
# ★クラウドのコンテナでは tmp/ はセッションと一緒に消える。件数は stop-checks.sh の結果ファイルに載り、
#   完了報告に貼られて残る。
#
# 自己検査: bash .claude/hooks/fire-log.sh --self-test

# 1 行に収める ・文字単位で切る。$1=文字列 $2=最大の文字数
hook_fire_log_clip() {
  local LC_ALL=C.UTF-8 s="${1:-}"
  s="${s//$'\n'/⏎}"; s="${s//$'\t'/ }"; s="${s//$'\r'/ }"
  printf '%s' "${s:0:${2:-120}}"
}

hook_fire_log() { # $1=フック名 $2=理由 $3=コマンド
  [ "${HOOK_FIRE_LOG_DISABLE:-0}" = "1" ] && return 0
  local root dir
  root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
  dir="${HOOK_FIRE_LOG_DIR:-$root/tmp}"
  {
    mkdir -p "$dir" || return 0
    printf '%s\t%s\t%s\t%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${1:-?}" \
      "$(hook_fire_log_clip "${2:-}" 160)" "$(hook_fire_log_clip "${3:-}" 120)" >> "$dir/hook-fires.log"
  } 2>/dev/null || true
  return 0
}

if [ "${BASH_SOURCE[0]}" = "$0" ] && [ "${1:-}" = "--self-test" ]; then
  fail=0; t="$(mktemp -d)" || exit 2
  long="$(printf 'あ%.0s' $(seq 1 200))"
  HOOK_FIRE_LOG_DIR="$t" hook_fire_log test-hook "理由の$long" "$(printf 'git push origin main\n# 二行目\t%s' "$long")"
  if iconv -f UTF-8 -t UTF-8 "$t/hook-fires.log" >/dev/null 2>&1; then echo "OK  改行 ・タブ ・日本語 200 字を渡しても UTF-8 として正しい"
  else echo "NG  記録が UTF-8 として壊れている"; fail=1; fi
  if [ "$(wc -l < "$t/hook-fires.log")" = "1" ]; then echo "OK  1 回の発火は 1 行"; else echo "NG  1 行に収まっていない"; fail=1; fi
  cmdcol="$(cut -f4 "$t/hook-fires.log")"
  if [ "$(LC_ALL=C.UTF-8 bash -c 's="$1"; echo ${#s}' _ "$cmdcol")" = "120" ] && printf '%s' "$cmdcol" | grep -q '⏎'; then
    echo "OK  コマンドの欄は文字単位で 120 字 ・改行は ⏎"
  else echo "NG  コマンドの欄の切り方が違う: ${cmdcol:0:40}"; fail=1; fi
  HOOK_FIRE_LOG_DISABLE=1 HOOK_FIRE_LOG_DIR="$t" hook_fire_log test-hook x y
  if [ "$(wc -l < "$t/hook-fires.log")" = "1" ]; then echo "OK  HOOK_FIRE_LOG_DISABLE=1 では書かない"; else echo "NG  無効のときに書いた"; fail=1; fi
  # source の失敗が判定の経路へ響かないこと(各ガードの読み方を set -euo pipefail の下で再現)
  printf 'f() {\n' > "$t/broken.sh"
  if bash -c 'set -euo pipefail; . "$1" 2>/dev/null || true; declare -F hook_fire_log >/dev/null || hook_fire_log() { :; }; hook_fire_log a b c; exit 0' _ "$t/broken.sh"; then
    echo "OK  fire-log.sh が壊れていても、ガードの読み方は exit 0 で続く"
  else echo "NG  壊れた fire-log.sh でガードが落ちる"; fail=1; fi
  rm -rf "$t"
  echo
  if [ "$fail" -eq 0 ]; then echo "自己検査: 合格(UTF-8 ・1 行 ・文字単位 ・無効化 ・壊れた source の 5 件)"; else echo "自己検査: **不合格**"; fi
  exit "$fail"
fi
