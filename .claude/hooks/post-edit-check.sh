#!/usr/bin/env bash
# PostToolUse(Write|Edit|MultiEdit): 変更ファイルへの高速チェック(非ブロック)。
# .go → gofmt -l(非書き換え)+ go vet。 .ts/.tsx → tsc --noEmit(全体型チェック)。
# docs/progress/*.md → check-md-emphasis.sh のファイル引数モード(書いた本人が自分の報告を見る＝D-775)。
#   さらに完了報告(*completion-report*.md)なら check-progress-log-index.sh(索引行の追記漏れ)。
#   (2026-10-01・followup discipline-to-hook-promotion。お願いベースだった規律を書いた瞬間に知らせる)
# 指摘があれば additionalContext で Claude に通知。常に exit 0。
# 注: フックはパーミッション層をバイパスして実行される。本スクリプトは読み取り系の
#     検査のみで構成し、ソース改変・git 書込・ネットワークアクセスを行わない
#     (AGENTS.md §10 の趣旨に整合)。
set -uo pipefail
ROOT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
input="$(cat)"
file="$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty')"
[ -z "$file" ] && exit 0
[ ! -f "$file" ] && exit 0

rel="${file#"$ROOT"/}"
findings=""

case "$file" in
  *.go)
    fmt_out="$(gofmt -l "$file" 2>&1)"
    [ -n "$fmt_out" ] && findings+="gofmt: 未フォーマット ($rel)。\`gofmt -w\` 相当の整形が必要。"$'\n'
    pkg="$(dirname "$rel")"
    vet_out="$(cd "$ROOT" && go vet "./$pkg" 2>&1)"
    [ $? -ne 0 ] && findings+="go vet (./$pkg):"$'\n'"$vet_out"$'\n'
    ;;
  */docs/progress/*.md)
    emph_out="$(cd "$ROOT" && bash scripts/check-md-emphasis.sh "$rel" 2>&1)"
    case $? in
      0) ;;
      1) findings+="check-md-emphasis(閉じない強調):"$'\n'"$(printf '%s\n' "$emph_out" | grep -E '^(docs/|検出:)')"$'\n'"直しかた: 閉じ \`**\` の直前の約物を強調の外へ出す。逐語引用が理由で直せない行は完了報告へ 1 行残す。"$'\n' ;;
      *) findings+="check-md-emphasis: 未実行(markdown-it-py が無い等)。手で回すこと: bash scripts/check-md-emphasis.sh $rel"$'\n' ;;
    esac
    case "$rel" in
      *completion-report*.md)
        idx_out="$(cd "$ROOT" && bash scripts/check-progress-log-index.sh 2>&1)"
        [ $? -ne 0 ] && findings+="check-progress-log-index(索引行):"$'\n'"$(printf '%s\n' "$idx_out" | grep '^NG')"$'\n'"完了報告を書いたら docs/progress/progress-log.md に索引行を 1 行足す(書き終えた後にもう一度回すこと)。"$'\n'
        ;;
    esac
    ;;
  */web/*.ts|*/web/*.tsx)
    tsc_out="$(cd "$ROOT/web" && pnpm -s exec tsc --noEmit 2>&1)"
    [ $? -ne 0 ] && findings+="tsc --noEmit(型エラー):"$'\n'"$tsc_out"$'\n'
    ;;
  *)
    exit 0
    ;;
esac

if [ -n "$findings" ]; then
  jq -n --arg ctx "[品質フック] $rel の編集後チェックで指摘:"$'\n'"$findings" \
    '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $ctx}}'
fi
exit 0
