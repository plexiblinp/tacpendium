#!/usr/bin/env bash
# Stop(応答完了時): 差分ゲート付きテスト(非ブロック)。
# 作業ツリーに *.go / web の .ts(x) / migrations の .sql 変更があればその側のスイートを実行。
# migrations 変更で test-go を回すのは、dbtest.Setup が全マイグレを適用するため
# go テストがマイグレーションの実質的な回帰テストになっているから(M9-1/M12-02 教訓)。
# ★Go は make test-go 経由で -count=1 で回る(M45-02・§9.4-5 の開発者決定 (a)「正しく遅い」)。
#   キャッシュの緑で空振りさせないため。代償は Go の変更がある手番ごとの所要
#   (本環境の実測 2026-10-04: 約 35 秒)。★ここで go test を直に呼ばないこと
#   (-count=1 が Makefile の 1 か所から外れる。検査 scripts/check-go-test-count1.sh)。
# 失敗しても exit 0。失敗時は systemMessage で開発者に警告。
# 注: フックはパーミッション層をバイパスして実行される。本スクリプトは git の読み取り
#     (diff/ls-files)とテスト実行のみで構成し、ソース改変・git 書込・ネットワーク
#     アクセスを行わない(AGENTS.md §10 の趣旨に整合)。
# 自己検査: bash .claude/hooks/stop-test.sh --self-test(変更の一覧の判定だけを見る。テストは回さない)
set -uo pipefail

# 変更ファイルの一覧($1。改行区切り)から go_changed / web_changed を立てる。
# ★判定の grep -q はヒアストリング(<<<"$1")で読む。`printf '%s\n' "$changed" | grep -Eq …` にしない
#   (改善レーン 束 9・followup `stop-test-grep-q-sigpipe`。design-desk-guard.sh 〔束 8a〕と同じ型)。
#   pipefail の下では、grep -q が当たった時点で読むのを止め、書き手の printf が SIGPIPE(141)で
#   死ぬ。長い一覧(約 64KB 超)ではパイプライン全体が 141 になり、「変わった」が「変わっていない」に倒れて
#   テストが回らなくなる。shellcheck はこの型を拾わない ⇒ 下の --self-test の長い入力のケースが見る。
classify_changes() {
  go_changed=0; web_changed=0
  grep -Eq '\.go$' <<<"$1" && go_changed=1
  grep -Eq '^migrations/.*\.sql$' <<<"$1" && go_changed=1
  grep -Eq '^web/.*\.(ts|tsx)$' <<<"$1" && web_changed=1
  return 0
}

self_test() {
  local fail=0
  echo "# stop-test.sh 自己検査(変更の一覧の判定)"
  echo
  run_case() { # $1=期待の go_changed $2=期待の web_changed $3=名前 $4=変更の一覧
    classify_changes "$4"
    if [ "$go_changed" = "$1" ] && [ "$web_changed" = "$2" ]; then
      printf 'OK  go=%s web=%s  %s\n' "$1" "$2" "$3"
    else
      printf 'NG  期待 go=%s web=%s ／ 実際 go=%s web=%s  %s\n' "$1" "$2" "$go_changed" "$web_changed" "$3"; fail=1
    fi
  }
  local long
  long="$(head -c 300000 /dev/zero | tr '\0' x)"
  run_case 1 0 "Go のファイル"            'internal/service/combo/combo.go'
  run_case 1 0 "マイグレーションの .sql"   'migrations/000001_init.up.sql'
  run_case 0 1 "web の .tsx"              'web/src/pages/ComboListPage.tsx'
  run_case 0 0 "docs だけ"                'docs/progress/progress-log.md'
  run_case 0 0 "web の外の .ts は数えない" 'scripts/foo.ts'
  # 長い入力(1 行目が .go ＋ 約 300KB の行。旧実装は printf | grep -q の SIGPIPE で go=0 に倒れた)
  run_case 1 0 "長い入力(1 行目が .go ＋ 約 300KB)" "$(printf '%s\n%s' 'internal/a.go' "$long")"
  run_case 0 1 "長い入力(1 行目が web の .ts ＋ 約 300KB)" "$(printf '%s\n%s' 'web/src/a.ts' "$long")"
  echo
  if [ "$fail" -eq 0 ]; then echo "自己検査: 合格(7 件の判定が期待どおり)"; else echo "自己検査: **不合格**"; fi
  return "$fail"
}

if [ "${1:-}" = "--self-test" ]; then
  self_test
  exit $?
fi

ROOT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
input="$(cat)"
[ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0
cd "$ROOT" || exit 0

changed="$( { git diff --name-only HEAD; git ls-files --others --exclude-standard; } 2>/dev/null )"
[ -z "$changed" ] && exit 0

classify_changes "$changed"

summary=""
if [ "$go_changed" = 1 ]; then
  out="$(make test-go 2>&1)"; [ $? -ne 0 ] && summary+="go test 失敗:"$'\n'"$(printf '%s' "$out" | tail -n 30)"$'\n'
fi
if [ "$web_changed" = 1 ]; then
  out="$(make test-web 2>&1)"; [ $? -ne 0 ] && summary+="pnpm test 失敗:"$'\n'"$(printf '%s' "$out" | tail -n 30)"$'\n'
fi

if [ -n "$summary" ]; then
  printf '%s\n' "$summary" >&2
  jq -n --arg m "[品質フック] テスト失敗を検知(非ブロック)。詳細はトランスクリプト参照。" \
    '{systemMessage: $m}'
fi
exit 0
