#!/usr/bin/env bash
# =============================================================================
# アプリビルド前 サプライチェーン安全確認(ローカル・AI不要 ／ CI でも同じ判定を使う)
#
# アプリ(Go バックエンド + フロントエンド)をビルドする前に、同梱される依存
# パッケージの「整合性」と「既知の脆弱性(CVE)」をローカルで検査し、
# SAFE / CAUTION / WAIT の総合判定を返す。トークンは消費しない。
#
# 既存の scripts/devcontainer-supplychain-prompt.sh は「devContainer の開発
# ツールチェーン」を対象に AI(Perplexity)で *速報的* な侵害を調べるもの。
# 本スクリプトはそれと対をなし、「アプリ自身の依存(go.mod / pnpm-lock)」を
# 対象に *既知 CVE と改ざん* を *決定論的に* 検査する。両者は補完関係にある。
#   - 本スクリプトが見ない領域: 公開直後でまだ脆弱性 DB 未登録の悪性パッケージ
#     (= 速報的侵害)。そこまで確認したい場合は AI プロンプト版を併用すること。
#
# ★★除外の一覧(M53-01): scripts/vuln-exclusions.tsv が正本。
#   - 勧告は **ID だけで** 当てる(パッケージ名 ・重さでは除外しない)。
#   - 除外した ID は出力の「除外した」の節に必ず並ぶ(黙って消さない)。
#   - 一覧に在るのに出なくなった ID は「一覧に在るが出ていない」の節に並ぶ(赤にはしない)。
#   - ★期限(8 列目 expires。空＝期限なし。改善レーン 束 9・followup `vuln-exclusions-no-expiry-column`):
#     今日が期限を**過ぎた**行(今日 > 期限。当日はまだ有効)は除外として効かせず、「期限切れの除外」に並べて
#     判定を WAIT へ上げる＝期限つきで容認した行が、期限が来ても黙って緑のまま残らない。
#   ⇒ **SAFE の意味は「除外の一覧で容認した ID を除いて、既知の問題が無い」である。**
#
# 使い方:
#   bash scripts/app-build-supplychain-check.sh
#   bash scripts/app-build-supplychain-check.sh --self-test   # 合成の入力で判定の自己検査
#
# オプション(環境変数):
#   APP_CHECK_FAIL_LEVEL  npm の勧告を WAIT に落とす最低深刻度。high(既定)|critical|moderate
#   APP_CHECK_GO_VULN=1   govulncheck が未インストールでも Go の CVE 検査を実行する。
#                         そのときは `go run golang.org/x/vuln/cmd/govulncheck@<固定の版>` で取得実行する
#                         (版は下の GOVULNCHECK_VERSION が正本。@latest は使わない)。
#                         ※ govulncheck は vuln.go.dev へ接続するため、devContainer
#                           の init-firewall.sh の許可ドメインに "vuln.go.dev" の
#                           追加が必要(未追加だと SKIP 扱いになる)。
#   APP_CHECK_CI=1        CI のモード(推測の名前。.github/workflows/security-vuln.yml が立てる)。
#                         - govulncheck は手元のものを使わず、必ず固定の版を go run する
#                         - 検査を実行できなかった(ネットワーク ・道具の欠如)ときは
#                           CAUTION ではなく ERROR(exit 1)にする＝CI では SKIP を緑にしない
#   APP_CHECK_EXCLUSIONS  除外の一覧のパス(既定 scripts/vuln-exclusions.tsv。自己検査が差し替える)
#   APP_CHECK_TODAY       今日の日付(YYYY-MM-DD)。除外の期限(8 列目 expires)の判定に使う。既定は date +%F
#                         (自己検査が期限の前日 ・当日 ・翌日を作るために差し替える)
#
# 終了コード:
#   0 = SAFE または CAUTION(ビルド続行可。CAUTION は警告付き)
#   2 = WAIT(ビルド前に対応を推奨)
#   1 = 実行エラー(前提コマンド欠如・リポジトリ外 ・CI のモードで検査を実行できなかった 等)
# =============================================================================
set -uo pipefail

# ★govulncheck の版の正本(M53-01 §9.4-4 ＝公開から 2 週間以上たった最新の安定版。
#   v1.8.0 = 2026-09-08 公開 ／ 2026-10-12 時点の最新 v1.9.0 は 2026-10-11 公開のため見送った)。
#   上げるときはこの 1 行だけを直す(ワークフロー側に版を書かない)。
#   ★ただし手元で govulncheck が既にインストールされていれば、そちらを使う(既定の振る舞いを変えない＝§4.4)。
#     devContainer(.devcontainer/Dockerfile の ARG)とクラウドの SessionStart フック
#     (.claude/hooks/session-start.sh)が入れる版は別に固定されている(2026-10-12 時点 v1.1.4)。
#     ⇒ 本値が正本なのは「CI」と「未インストールの手元で go run するとき」である(M53-01 レビュー 中-2)。
GOVULNCHECK_VERSION="v1.8.0"

SCRIPT_PATH="${BASH_SOURCE[0]}"
ROOT="$(cd "$(dirname "${SCRIPT_PATH}")/.." && pwd)"
cd "${ROOT}" || exit 1

section() { printf '\n=== %s ===\n' "$1"; }
note()    { printf '  %s\n' "$1"; }

# =============================================================================
# 自己検査(--self-test): 合成の govulncheck / pnpm audit の JSON で判定を確かめる
# =============================================================================
# 内部用の差し替え口(自己検査だけが使う):
#   APP_CHECK_FIXTURE_GOVULN / APP_CHECK_FIXTURE_PNPM = 道具を回さずに読む JSON のパス
#   (どちらかが立っていると go mod verify も飛ばす＝合成の入力だけで判定する)
self_test() {
    local tmp pass=0 fail=0 out rc
    tmp="$(mktemp -d)"
    # shellcheck disable=SC2064
    trap "rm -rf '${tmp}'" RETURN

    # 除外の一覧: GO-2099-0001 と GHSA-aaaa-aaaa-aaaa を容認。GHSA-zzzz-zzzz-zzzz は出てこない行。
    printf '# self-test\nid\tecosystem\tdependency\tseverity\treason\trevisit\tchecked\texpires\n' > "${tmp}/excl.tsv"
    printf 'GO-2099-0001\tgo\tx\tunknown\tr\tv\t2099-01-01\n'                          >> "${tmp}/excl.tsv"
    printf 'GHSA-aaaa-aaaa-aaaa\tnpm\tx\thigh\tr\tv\t2099-01-01\n'                    >> "${tmp}/excl.tsv"
    printf 'GHSA-zzzz-zzzz-zzzz\tnpm\tx\tmoderate\tr\tv\t2099-01-01\n'                >> "${tmp}/excl.tsv"

    # govulncheck -format json を模した入力(JSON の値の連なり)。
    gv_called() { # $1: ID ・呼ばれている(trace[0].function あり)
        printf '{"config":{"scanner_name":"govulncheck"}}\n'
        printf '{"osv":{"id":"%s","aliases":["CVE-2099-0001"],"summary":"synthetic"}}\n' "$1"
        printf '{"finding":{"osv":"%s","trace":[{"module":"example.com/m"}]}}\n' "$1"
        printf '{"finding":{"osv":"%s","trace":[{"module":"example.com/m","package":"example.com/m/p","function":"F"}]}}\n' "$1"
    }
    gv_called GO-2099-0001                          > "${tmp}/gv_excluded.json"
    gv_called GO-2099-0002                          > "${tmp}/gv_new.json"
    printf 'not json\n'                             > "${tmp}/gv_broken.json"

    # pnpm audit --json を模した入力。
    pn() { # 引数: "ID:severity" の並び
        local first=1 a
        printf '{"actions":[],"advisories":{'
        for a in "$@"; do
            (( first )) || printf ','
            first=0
            printf '"%s":{"github_advisory_id":"%s","severity":"%s","module_name":"pkg-%s"}' \
                "${a%%:*}" "${a%%:*}" "${a##*:}" "${a%%:*}"
        done
        printf '},"muted":[],"metadata":{}}\n'
    }
    pn "GHSA-aaaa-aaaa-aaaa:high"                         > "${tmp}/pn_excluded.json"
    pn "GHSA-aaaa-aaaa-aaaa:high" "GHSA-bbbb-bbbb-bbbb:high" > "${tmp}/pn_new_high.json"

    # $1 名前 $2 期待 exit $3 govuln $4 pnpm $5 出力に含むべき固定文字列(| 区切り) $6 CI か
    # $7 今日の日付 $8 出力に含んではいけない固定文字列(| 区切り) $9 PATH の前へ置くディレクトリ
    # ★$3 を空にすると govulncheck の合成 JSON を使わず、実物の経路(run_govuln)を通る。
    #   そのときは $9 に偽の govulncheck ／ go を置く(束 14＝失敗の文の書き分け)。
    run_case() {
        local name="$1" want_rc="$2" gv="$3" pnf="$4" musts="$5" ci="${6:-0}" today="${7:-}"
        local nots="${8:-}" pathpre="${9:-}" m ok=1
        out="$(PATH="${pathpre:+${pathpre}:}${PATH}" \
               APP_CHECK_EXCLUSIONS="${tmp}/excl.tsv" \
               APP_CHECK_FIXTURE_GOVULN="${gv}" APP_CHECK_FIXTURE_PNPM="${pnf}" \
               APP_CHECK_TODAY="${today}" \
               APP_CHECK_CI="${ci}" bash "${SCRIPT_PATH}" 2>&1)"; rc=$?
        if [[ "${rc}" != "${want_rc}" ]]; then
            ok=0; printf '  [FAIL] %s: exit=%s(期待 %s)\n' "${name}" "${rc}" "${want_rc}"
        fi
        IFS='|' read -r -a ms <<<"${musts}"
        for m in "${ms[@]}"; do
            if ! grep -qF -- "${m}" <<<"${out}"; then
                ok=0; printf '  [FAIL] %s: 出力に「%s」が無い\n' "${name}" "${m}"
            fi
        done
        if [[ -n "${nots}" ]]; then
            IFS='|' read -r -a ms <<<"${nots}"
            for m in "${ms[@]}"; do
                if grep -qF -- "${m}" <<<"${out}"; then
                    ok=0; printf '  [FAIL] %s: 出力に「%s」が在る(出てはいけない)\n' "${name}" "${m}"
                fi
            done
        fi
        if (( ok )); then pass=$((pass + 1)); printf '  [PASS] %s (exit=%s)\n' "${name}" "${rc}"
        else fail=$((fail + 1)); printf '%s\n' "${out}" | sed 's/^/      | /'; fi
    }

    printf 'self-test: app-build-supplychain-check.sh\n'
    # (1) 除外に在る ID だけ → SAFE。除外した ID が出力に残る。
    run_case "1 除外に在る ID だけ → SAFE" 0 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "SAFE|除外した: GO-2099-0001|除外した: GHSA-aaaa-aaaa-aaaa"
    # (2) 除外に無い high の ID → WAIT(exit 2)。その ID が出力に出る。
    #     ★「WAIT」の文字列は見出し(WAIT 閾値)にも在るため、判定は exit で見る。
    run_case "2 除外に無い high の npm ID → WAIT" 2 "${tmp}/gv_excluded.json" "${tmp}/pn_new_high.json" \
        "- GHSA-bbbb-bbbb-bbbb [high]|除外の一覧に無いもの: critical=0 high=1"
    # (3) 一覧に在るが出ていない ID → 出力に並ぶ(赤にはしない)。
    run_case "3 一覧に在るが出ていない ID → 並ぶ ・SAFE のまま" 0 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "一覧に在るが出ていない: GHSA-zzzz-zzzz-zzzz|SAFE"
    # (4) 除外に無い「呼ばれている」Go の ID → WAIT。
    run_case "4 除外に無い呼ばれている Go ID → WAIT" 2 "${tmp}/gv_new.json" "${tmp}/pn_excluded.json" \
        "- GO-2099-0002 [called]|コードから呼ばれている勧告: 1 件"
    # (5) CI のモードで govulncheck の出力が読めない → ERROR(exit 1)。手元なら CAUTION(exit 0)。
    run_case "5a CI: 読めない出力 → ERROR" 1 "${tmp}/gv_broken.json" "${tmp}/pn_excluded.json" "ERROR" 1
    run_case "5b 手元: 読めない出力 → CAUTION" 0 "${tmp}/gv_broken.json" "${tmp}/pn_excluded.json" "CAUTION" 0

    # (6) 形の違う JSON(M53-01 レビュー 高-2)。CI で黙って SAFE にならず ERROR になる。
    printf '{"advisories":null}\n'                                               > "${tmp}/pn_null.json"
    printf '{"config":{}}\n{"finding":{"trace":[{"module":"m","function":"F"}]}}\n' > "${tmp}/gv_noid.json"
    run_case "6a CI: advisories が null → ERROR" 1 "${tmp}/gv_excluded.json" "${tmp}/pn_null.json" "ERROR" 1
    run_case "6b CI: finding に osv の ID が無い → ERROR" 1 "${tmp}/gv_noid.json" "${tmp}/pn_excluded.json" "ERROR" 1
    # (6c) pnpm audit の出力が空(何も書かずに落ちた)。jq -e は入力が空だと exit 0 を返すため、
    #      形の確かめを素通りして SAFE になっていた(M53-01 追補 ・完了報告 §11.2)。
    : > "${tmp}/pn_empty.json"
    run_case "6c CI: pnpm audit の出力が空 → ERROR" 1 "${tmp}/gv_excluded.json" "${tmp}/pn_empty.json" \
        "pnpm audit の出力を JSON として読めません|ERROR" 1
    # (7) 除外の一覧の書式の誤り(生態系が go ／ npm でない)→ 並ぶ ・CI では ERROR。
    cp "${tmp}/excl.tsv" "${tmp}/excl_ok.tsv"
    printf 'GHSA-cccc-cccc-cccc\tpypi\tx\tlow\tr\tv\t2099-01-01\n' >> "${tmp}/excl.tsv"
    run_case "7 CI: 一覧の書式の誤り → ERROR" 1 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "一覧の書式の誤り: GHSA-cccc-cccc-cccc|ERROR" 1
    cp "${tmp}/excl_ok.tsv" "${tmp}/excl.tsv"

    # (8) 期限(8 列目 expires。改善レーン 束 9)。GHSA-aaaa-aaaa-aaaa(high ・出ている)に期限 2099-06-15 を付ける。
    #     前日 ・当日 → 除外が効いて SAFE ／ 翌日 → 期限切れ ⇒ 除外が外れて WAIT。
    sed 's/^\(GHSA-aaaa-aaaa-aaaa\t.*\)$/\1\t2099-06-15/' "${tmp}/excl_ok.tsv" > "${tmp}/excl.tsv"
    run_case "8a 期限の前日 → 除外が効く ・SAFE" 0 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "SAFE|除外した: GHSA-aaaa-aaaa-aaaa" 0 2099-06-14
    run_case "8b 期限の当日 → まだ有効 ・SAFE" 0 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "SAFE|除外した: GHSA-aaaa-aaaa-aaaa" 0 2099-06-15
    run_case "8c 期限の翌日 → 期限切れ ・WAIT" 2 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "期限切れの除外: GHSA-aaaa-aaaa-aaaa(期限 2099-06-15)|- GHSA-aaaa-aaaa-aaaa [high]" 0 2099-06-16
    # (8d) 期限が出ていない ID(GHSA-zzzz)でも、過ぎたら WAIT(一覧の行を見直す合図を黙らせない)
    sed 's/^\(GHSA-zzzz-zzzz-zzzz\t.*\)$/\1\t2099-06-15/' "${tmp}/excl_ok.tsv" > "${tmp}/excl.tsv"
    run_case "8d 出ていない ID の期限切れ → WAIT" 2 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "期限切れの除外: GHSA-zzzz-zzzz-zzzz(期限 2099-06-15)" 0 2099-06-16
    # (8f) 7 列目(checked)が空で期限が過去 → 期限が 7 列目へずれずに読まれ WAIT(束 9 レビュー 中-1)
    printf 'GHSA-aaaa-aaaa-aaaa\tnpm\tx\thigh\tr\tv\t\t2099-06-15\n' > "${tmp}/excl.tsv"
    run_case "8f 空の列を挟んだ期限切れ → WAIT" 2 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "期限切れの除外: GHSA-aaaa-aaaa-aaaa(期限 2099-06-15)" 0 2099-06-16
    # (8g) 理由(5 列目)が空 → 列が詰まらずに書式の誤りとして出る(以前は 1 列ずつずれてすり抜けていた)
    printf 'GHSA-aaaa-aaaa-aaaa\tnpm\tx\thigh\t\tv\t2099-01-01\n' > "${tmp}/excl.tsv"
    run_case "8g CI: 理由が空 → 書式の誤り ・ERROR" 1 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "一覧の書式の誤り: GHSA-aaaa-aaaa-aaaa|ERROR" 1
    # (8e) 期限の形の誤り → 書式の誤り ・CI では ERROR
    sed 's/^\(GHSA-zzzz-zzzz-zzzz\t.*\)$/\1\t2099\/06\/15/' "${tmp}/excl_ok.tsv" > "${tmp}/excl.tsv"
    run_case "8e CI: 期限の形の誤り → ERROR" 1 "${tmp}/gv_excluded.json" "${tmp}/pn_excluded.json" \
        "一覧の書式の誤り: GHSA-zzzz-zzzz-zzzz|ERROR" 1
    cp "${tmp}/excl_ok.tsv" "${tmp}/excl.tsv"

    # (9) govulncheck の失敗の文の書き分け(改善レーン 束 14)。合成 JSON を使わず run_govuln を通す。
    #     偽の道具は PATH の前に置く。★判定(手元 CAUTION=exit 0 ／ CI ERROR=exit 1)は書き分けの前後で同じ。
    #     版ずれの文は 2026-11-29 の実測(go1.25 でビルドした govulncheck v1.1.4 ・exit 1)の形を写した。
    local fake
    mk_fake() { # $1 ディレクトリ名 $2 道具の名前 $3 stderr の中身のファイル $4 exit $5 stdout の中身のファイル(任意)
        fake="${tmp}/$1"; mkdir -p "${fake}"
        printf '#!/usr/bin/env bash\n[[ -n "%s" ]] && cat "%s"\ncat "%s" >&2\nexit %s\n' \
            "${5:-}" "${5:-}" "$3" "$4" > "${fake}/$2"
        chmod +x "${fake}/$2"
    }
    {
        printf 'govulncheck: loading packages: \nThere are errors with the provided package patterns:\n\n'
        printf '%s/internal/model/combo.go:1:1: package requires newer Go version go1.26 (application built with go1.25)\n' "${ROOT}"
        printf '%s/cmd/tacpendium/args.go:1:1: package requires newer Go version go1.26 (application built with go1.25)\n' "${ROOT}"
        printf '\nFor details on package patterns, see https://pkg.go.dev/cmd/go#hdr-Package_lists_and_patterns.\n\n'
    } > "${tmp}/err_mismatch.txt"
    printf 'govulncheck: fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": dial tcp: lookup vuln.go.dev: no such host\n' \
        > "${tmp}/err_unreachable.txt"
    : > "${tmp}/err_none.txt"

    mk_fake gv_mismatch govulncheck "${tmp}/err_mismatch.txt" 1
    run_case "9a 手元: 版ずれ → 版ずれの文 ・CAUTION" 0 "" "${tmp}/pn_excluded.json" \
        "Go の版ずれ|requires newer Go version go1.26|入れ直す(docs/process/remote-ops.md §5.2.1)|CAUTION" 0 "" \
        "ネットワーク/FW|setup-go" "${fake}"
    mk_fake gv_unreachable govulncheck "${tmp}/err_unreachable.txt" 1
    run_case "9b 手元: 届かない → ネットワークの文 ・CAUTION" 0 "" "${tmp}/pn_excluded.json" \
        "ネットワーク/FW で vuln.go.dev に到達できない可能性|no such host|CAUTION" 0 "" \
        "Go の版ずれ" "${fake}"
    mk_fake gv_ok govulncheck "${tmp}/err_none.txt" 0 "${tmp}/gv_excluded.json"
    run_case "9c 手元: 成功 → SAFE" 0 "" "${tmp}/pn_excluded.json" \
        "除外した: GO-2099-0001|SAFE" 0 "" "実行エラー" "${fake}"
    mk_fake go_mismatch go "${tmp}/err_mismatch.txt" 1   # CI は `go run …@固定の版` を通る
    run_case "9d CI: 版ずれ → 版ずれの文(setup-go)・ERROR" 1 "" "${tmp}/pn_excluded.json" \
        "Go の版ずれ|setup-go|ERROR" 1 "" "ネットワーク/FW|入れ直す" "${fake}"
    # (9e) go コマンド自身が拒む形(束 14 レビュー 低-1)。2026-11-29 に go1.25.0 ・GOTOOLCHAIN=local で実測した文。
    printf 'go: go.mod requires go >= 1.26.4 (running go 1.25.0; GOTOOLCHAIN=local)\n' > "${tmp}/err_gomod.txt"
    mk_fake gv_gomod govulncheck "${tmp}/err_gomod.txt" 1
    run_case "9e 手元: go.mod requires の形 → 版ずれの文 ・CAUTION" 0 "" "${tmp}/pn_excluded.json" \
        "Go の版ずれ|go.mod requires go >= 1.26.4|CAUTION" 0 "" "ネットワーク/FW" "${fake}"
    # (9f) 版ずれ以外の読み込みの失敗(2026-11-30 開発者機で実際に出た形＝go.mod の無い入れ子のリポジトリの
    #      import が解決できない)。「ネットワーク/FW」とも「版ずれ」とも出ないこと。
    {
        printf 'govulncheck: loading packages: \nThere are errors with the provided package patterns:\n\n'
        printf 'nested/main.go:3:8: no required module provides package example.com/missing/engine; to add it:\n'
        printf '\tgo get example.com/missing/engine\n'
        printf '%s/nested/main.go:3:10: could not import example.com/missing/engine (invalid package name: "")\n' "${ROOT}"
        printf '\nFor details on package patterns, see https://pkg.go.dev/cmd/go#hdr-Package_lists_and_patterns.\n\n'
    } > "${tmp}/err_load.txt"
    mk_fake gv_load govulncheck "${tmp}/err_load.txt" 1
    run_case "9f 手元: 読み込みの失敗(解決できない import)→ 読み込みの文 ・CAUTION" 0 "" "${tmp}/pn_excluded.json" \
        "読み込みの失敗|invalid package name|go.mod の無い入れ子|CAUTION" 0 "" \
        "ネットワーク/FW|Go の版ずれ|For details on package patterns" "${fake}"

    printf 'self-test: %d passed / %d failed\n' "${pass}" "${fail}"
    (( fail == 0 ))
}

if [[ "${1:-}" == "--self-test" ]]; then
    self_test
    exit $?
fi

# shellcheck disable=SC2043  # 前提コマンドの一覧。今は 1 つだが、足せる形に残す
for cmd in jq; do
    if ! command -v "${cmd}" >/dev/null 2>&1; then
        printf '前提コマンドがありません: %s\n' "${cmd}" >&2
        exit 1
    fi
done

FAIL_LEVEL="${APP_CHECK_FAIL_LEVEL:-high}"
CI_MODE="${APP_CHECK_CI:-0}"
EXCLUSIONS_FILE="${APP_CHECK_EXCLUSIONS:-${ROOT}/scripts/vuln-exclusions.tsv}"
TODAY="${APP_CHECK_TODAY:-$(date +%F)}"
FIXTURE_GOVULN="${APP_CHECK_FIXTURE_GOVULN:-}"
FIXTURE_PNPM="${APP_CHECK_FIXTURE_PNPM:-}"

# --- 判定レベル管理(最も重い結果を保持) --------------------------------------
# 0=SAFE 1=CAUTION 2=WAIT ／ ERRORED=1 なら CI のモードで ERROR(exit 1)
WORST=0
ERRORED=0
escalate() { # $1: 目標レベル
    (( $1 > WORST )) && WORST=$1
    return 0
}
# 検査を実行できなかった: 手元では CAUTION、CI では ERROR。
cannot_run() {
    escalate 1
    [[ "${CI_MODE}" == "1" ]] && ERRORED=1
    return 0
}

# fail_level を数値化(critical=2 相当 / high=2 / moderate=1)。WAIT 閾値の判定に使う。
case "${FAIL_LEVEL}" in
    critical) FAIL_HIGH=0; FAIL_CRIT=1; FAIL_MOD=0 ;;  # critical のみ WAIT
    moderate) FAIL_HIGH=1; FAIL_CRIT=1; FAIL_MOD=1 ;;  # moderate 以上 WAIT
    high|*)   FAIL_HIGH=1; FAIL_CRIT=1; FAIL_MOD=0 ;;  # high 以上 WAIT(既定)
esac

# --- 除外の一覧 ---------------------------------------------------------------
declare -A EXCLUDED=()      # ID → ecosystem
declare -A SEEN_EXCLUDED=() # 実際に出て、除外した ID
declare -A SCANNED_ECO=()   # 実際に走査できた生態系(go / npm)
EXCL_FORMAT_ERRORS=()       # 除外の一覧の書式の誤り
EXPIRED_EXCL=()             # 期限を過ぎた除外(「ID(期限 YYYY-MM-DD)」)。除外として効かせない
if [[ -f "${EXCLUSIONS_FILE}" ]]; then
    while IFS= read -r ex_line; do
        # ★タブを空白でない区切り(\x1f)へ置き換えてから読む(束 9 レビュー 中-1)。IFS のタブは空白の扱いで、
        #   連続するタブ(＝空の列)が 1 つに詰まる ⇒ 7 列目が空だと 8 列目の期限が 7 列目へずれて黙って消えていた。
        IFS=$'\x1f' read -r ex_id ex_eco _dep _sev ex_reason ex_revisit _checked ex_expires _extra \
            <<<"${ex_line//$'\t'/$'\x1f'}"
        [[ -z "${ex_id}" || "${ex_id}" == \#* || "${ex_id}" == "id" ]] && continue
        # ★書式の誤りは黙って通さない(M53-01 レビュー 中-1)。生態系は「出ていない ／ 未走査」の振り分けに使う。
        if [[ "${ex_eco}" != "go" && "${ex_eco}" != "npm" ]] || [[ -z "${ex_reason:-}" || -z "${ex_revisit:-}" ]]; then
            EXCL_FORMAT_ERRORS+=("${ex_id}(生態系が go ／ npm でない、または理由 ・見直す契機が空)")
        fi
        # ★期限(8 列目。空＝期限なし。改善レーン 束 9)。YYYY-MM-DD は文字列の大小で日付の前後になる。
        if [[ -n "${ex_expires:-}" ]]; then
            if [[ ! "${ex_expires}" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then
                EXCL_FORMAT_ERRORS+=("${ex_id}(期限 expires が YYYY-MM-DD でない: ${ex_expires})")
            elif [[ "${TODAY}" > "${ex_expires}" ]]; then
                EXPIRED_EXCL+=("${ex_id}(期限 ${ex_expires})")
                continue   # 除外として効かせない ⇒ その ID は「除外の一覧に無い」として判定される
            fi
        fi
        EXCLUDED["${ex_id}"]="${ex_eco:-?}"
    done < "${EXCLUSIONS_FILE}"
fi

printf 'アプリビルド前 サプライチェーン安全確認  (%s)\n' "$(date +%Y-%m-%d\ %H:%M)"
note "WAIT 閾値(npm): ${FAIL_LEVEL} 以上 ／ Go: コードから呼ばれている勧告"
note "除外の一覧: ${EXCLUSIONS_FILE#"${ROOT}"/} (有効 ${#EXCLUDED[@]} 件 ・期限切れ ${#EXPIRED_EXCL[@]} 件 ・今日 ${TODAY})"
[[ "${CI_MODE}" == "1" ]] && note "CI のモード: 検査を実行できなければ ERROR(exit 1)"

# =============================================================================
# 1. Go 依存の整合性(オフライン・改ざん検知)
# =============================================================================
section "1. Go 依存の整合性 (go mod verify)"
if [[ -n "${FIXTURE_GOVULN}${FIXTURE_PNPM}" ]]; then
    note "SKIP: 自己検査の入力で実行中"
elif [[ ! -f go.mod ]]; then
    note "go.mod が見つかりません。リポジトリルートで実行してください。" >&2
    exit 1
elif verify_out="$(go mod verify 2>&1)"; then
    note "OK: ${verify_out}"
else
    note "失敗: モジュールキャッシュが go.sum と一致しません(改ざん/破損の疑い)"
    printf '%s\n' "${verify_out}" | sed 's/^/    /'
    escalate 2
fi

# =============================================================================
# 2. Go 既知脆弱性(govulncheck)
# =============================================================================
section "2. Go 既知脆弱性 (govulncheck)"

# govulncheck -format json の出力を評価する。$1: JSON ファイル
# ★ID は機械の出力(finding.osv)から取る。テキストを tail で切らない(旧 82 行目の穴)。
# ★「呼ばれている」= trace[0].function がある finding。無いもの(import だけ ・require だけ)は
#   govulncheck のテキスト出力でも exit 3 にならない情報扱いであり、ここでも CAUTION に留める。
eval_govuln() {
    local json="$1" id level mod aliases summary n_called=0 n_other=0
    if ! jq -e -s 'map(select(type == "object" and has("config"))) | length > 0' "${json}" >/dev/null 2>&1; then
        note "実行エラー: govulncheck の出力を JSON として読めません → 検査できず"
        head -5 "${json}" 2>/dev/null | sed 's/^/    | /'
        cannot_run
        return
    fi
    local findings
    # ★jq の抽出の失敗(形の違う JSON 等)を黙って「0 件」にしない(M53-01 レビュー 高-2)。
    if ! findings="$(jq -r -s '
        (map(select(.osv) | .osv | {key: .id, value: {aliases: ((.aliases // []) | join(",")), summary: (.summary // "")}}) | from_entries) as $osv
        | map(select(.finding) | .finding)
        | group_by(.osv)[]
        | {id: .[0].osv,
           level: (if any(.[]; (.trace[0].function // "") != "") then "called"
                   elif any(.[]; (.trace[0].package // "") != "") then "imported"
                   else "required" end),
           module: (.[0].trace[0].module // "")}
        | if (.id | type) != "string" or .id == "" then error("finding に osv の ID が無い") else . end
        | [.id, .level, .module, ($osv[.id].aliases // ""), ($osv[.id].summary // "")] | @tsv' "${json}" 2>&1)"; then
        note "実行エラー: govulncheck の出力から ID を取り出せません → 検査できず"
        printf '%s\n' "${findings}" | head -3 | sed 's/^/    | /'
        cannot_run
        return
    fi
    SCANNED_ECO[go]=1
    if [[ -z "${findings}" ]]; then
        note "OK: 既知脆弱性なし(finding 0 件)"
        return
    fi
    note "検出した ID(level: called=コードから呼ばれている / imported=import だけ / required=依存にあるだけ):"
    while IFS=$'\t' read -r id level mod aliases summary; do
        [[ -z "${id}" ]] && continue
        if [[ -n "${EXCLUDED[${id}]+x}" ]]; then
            SEEN_EXCLUDED["${id}"]=1
            note "  - ${id} [${level}] ${mod} ${aliases:+(${aliases})} → 除外の一覧で容認"
            continue
        fi
        note "  - ${id} [${level}] ${mod} ${aliases:+(${aliases})} ${summary}"
        if [[ "${level}" == "called" ]]; then
            n_called=$((n_called + 1))
        else
            n_other=$((n_other + 1))
        fi
    done <<<"${findings}"
    if (( n_called > 0 )); then
        note "除外の一覧に無い、コードから呼ばれている勧告: ${n_called} 件 → WAIT"
        escalate 2
    elif (( n_other > 0 )); then
        note "除外の一覧に無い、呼ばれていない勧告: ${n_other} 件 → CAUTION(確認して一覧へ足すか依存を上げる)"
        escalate 1
    else
        note "OK: 除外の一覧で容認した ID を除いて既知脆弱性なし"
    fi
}

# govulncheck が「Go の版ずれ」で落ちたときの印(どれも 2026-11-29 に実際の文から取った)。
#   ・読み込みの失敗(古い Go でビルドした govulncheck):
#     `package requires newer Go version go1.26 (application built with go1.25)`
#   ・go コマンド自身の拒否(古い go で GOTOOLCHAIN=local 等):
#     `go: go.mod requires go >= 1.26.4 (running go 1.25.0; GOTOOLCHAIN=local)`(束 14 レビュー 低-1)
GOVULN_TOOLCHAIN_MISMATCH_RE='requires newer Go version|application built with go|go\.mod requires go >='
# govulncheck が「検査するパッケージの読み込み」で落ちたときの見出し(版ずれ以外の読み込みの失敗)。
#   2026-11-30 開発者機で実際に出た＝作業ツリーに置いた go.mod の無い入れ子のリポジトリが ./... に入り、
#   その import が解決できなかった(`could not import … (invalid package name: "")`)。手元でも同じ形を再現した。
#   ★本当に届かないときは、読み込みの後の取得の段(`govulncheck: fetching vulnerabilities: …`)で落ちる。
GOVULN_LOAD_FAILURE_RE='^govulncheck: loading packages:'

run_govuln() { # 引数: govulncheck を起動するコマンド
    local out err rc
    out="$(mktemp)"; err="$(mktemp)"
    "$@" -format json ./... >"${out}" 2>"${err}"; rc=$?
    # -format json では findings の有無で exit は変わらない(0)。3 は text の慣習なので許す。
    if (( rc != 0 && rc != 3 )); then
        # ★原因を書き分けるのは文だけである(改善レーン 束 14 ・followup
        #   `app-build-check-conflates-load-failure-with-network`)。判定はどちらも cannot_run。
        # ★版ずれ＝govulncheck をビルドした Go が本体コードより古い。実際の文(2026-11-29 実測・
        #   go1.25 でビルドした v1.1.4 を当てた)は各パッケージ 1 行ずつの
        #   `package requires newer Go version go1.26 (application built with go1.25)` で、
        #   最後の行は `For details on package patterns…` ⇒ tail では原因の行が見えないことがある。
        if grep -qE "${GOVULN_TOOLCHAIN_MISMATCH_RE}" "${err}"; then
            note "実行エラー(exit ${rc}。Go の版ずれ: 使っている Go が本体コードの要求より古く、読み込みで落ちた。ネットワークの問題ではない):"
            grep -m3 -E "${GOVULN_TOOLCHAIN_MISMATCH_RE}" "${err}" | sed 's/^/    | /'
            # ★対処は経路で違う(束 14 レビュー 低-2)。CI は固定の版をその場で go run する
            #   ⇒ 入れ直す物が無い。runner の Go の版が go.mod に届いていない。
            if [[ "${CI_MODE}" == "1" ]]; then
                note "対処: runner の Go の版(setup-go)を go.mod の go ／ toolchain 行に合わせる"
            else
                note "対処: GOTOOLCHAIN=\"\$(go env GOVERSION)\" を付けて govulncheck を入れ直す(docs/process/remote-ops.md §5.2.1)"
            fi
        elif grep -qE "${GOVULN_LOAD_FAILURE_RE}" "${err}"; then
            # ★版ずれ以外の読み込みの失敗(束 14 の後の開発者の確認で見つかった)。見出しと
            #   `For details…` の行は飛ばし、原因の行だけを出す。
            note "実行エラー(exit ${rc}。読み込みの失敗: 検査するパッケージを解決できなかった。ネットワークの問題ではない):"
            grep -vE '^govulncheck: loading packages:|^There are errors with the provided package patterns:|^For details on package patterns|^[[:space:]]*$' "${err}" \
                | head -3 | sed 's/^/    | /'
            note "対処: ./... に入っているパッケージを確かめる(go.mod の無い入れ子のディレクトリ ・リポジトリは本体の一部として読まれる)"
        else
            note "実行エラー(exit ${rc}。ネットワーク/FW で vuln.go.dev に到達できない可能性):"
            tail -5 "${err}" | sed 's/^/    | /'
        fi
        cannot_run
    else
        eval_govuln "${out}"
    fi
    rm -f "${out}" "${err}"
}

GOVULN_PINNED=(go run "golang.org/x/vuln/cmd/govulncheck@${GOVULNCHECK_VERSION}")
if [[ -n "${FIXTURE_GOVULN}" ]]; then
    eval_govuln "${FIXTURE_GOVULN}"
elif [[ "${CI_MODE}" == "1" ]]; then
    note "CI のモード: 固定の版を go run します(govulncheck@${GOVULNCHECK_VERSION})"
    run_govuln "${GOVULN_PINNED[@]}"
elif command -v govulncheck >/dev/null 2>&1; then
    run_govuln govulncheck
elif [[ "${APP_CHECK_GO_VULN:-0}" == "1" ]]; then
    note "govulncheck 未インストール → 固定の版を go run で取得実行します(govulncheck@${GOVULNCHECK_VERSION}。時間がかかります)"
    run_govuln "${GOVULN_PINNED[@]}"
else
    note "SKIP: govulncheck 未インストール。Go の CVE 検査は実行していません。"
    note "有効化するには: APP_CHECK_GO_VULN=1 を付けて再実行(要 vuln.go.dev の FW 許可)。"
    note "  例) APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh"
    escalate 1
fi

# =============================================================================
# 3. フロント依存 既知脆弱性(pnpm audit)
# =============================================================================
section "3. フロント依存 既知脆弱性 (pnpm audit)"

# pnpm audit --json の出力を評価する。$1: JSON ファイル
eval_pnpm() {
    local json="$1" id sev mod title crit=0 high=0 mod_n=0 low=0
    # ★-s で読み、値がちょうど 1 つあることまで見る。jq -e は入力が空だと exit 0 を返すため、
    #   -s なしでは「何も書かずに落ちた pnpm」が素通りして SAFE になる(M53-01 追補。govulncheck 側と同じ形)。
    if ! jq -e -s 'length == 1 and (.[0] | type == "object" and (.advisories | type) == "object")' "${json}" >/dev/null 2>&1; then
        note "実行エラー: pnpm audit の出力を JSON として読めません(レジストリに届かない可能性) → 検査できず"
        head -5 "${json}" 2>/dev/null | sed 's/^/    | /'
        cannot_run
        return
    fi
    local advisories
    # ★jq の抽出の失敗を黙って「0 件」にしない(M53-01 レビュー 高-2。pipefail で sort の手前の失敗も拾う)。
    if ! advisories="$(jq -r '.advisories[] | [(.github_advisory_id // ("npm-" + (.id|tostring))), (.severity // "unknown"), (.module_name // ""), (.title // "")] | @tsv' "${json}" 2>&1 | sort -u)"; then
        note "実行エラー: pnpm audit の出力から ID を取り出せません → 検査できず"
        printf '%s\n' "${advisories}" | head -3 | sed 's/^/    | /'
        cannot_run
        return
    fi
    SCANNED_ECO[npm]=1
    if [[ -z "${advisories}" ]]; then
        note "OK: 既知脆弱性なし"
        return
    fi
    note "検出した ID:"
    while IFS=$'\t' read -r id sev mod title; do
        [[ -z "${id}" ]] && continue
        if [[ -n "${EXCLUDED[${id}]+x}" ]]; then
            SEEN_EXCLUDED["${id}"]=1
            note "  - ${id} [${sev}] ${mod} → 除外の一覧で容認"
            continue
        fi
        note "  - ${id} [${sev}] ${mod} ${title}"
        case "${sev}" in
            critical) crit=$((crit + 1)) ;;
            high)     high=$((high + 1)) ;;
            moderate) mod_n=$((mod_n + 1)) ;;
            *)        low=$((low + 1)) ;;
        esac
    done <<<"${advisories}"
    note "除外の一覧に無いもの: critical=${crit} high=${high} moderate=${mod_n} low=${low}"
    note "詳細は: (cd web && pnpm audit) / 個別調査は pnpm why <pkg>"
    if (( crit > 0 )) && (( FAIL_CRIT == 1 )); then escalate 2
    elif (( high > 0 )) && (( FAIL_HIGH == 1 )); then escalate 2
    elif (( mod_n > 0 )) && (( FAIL_MOD == 1 )); then escalate 2
    elif (( crit > 0 || high > 0 || mod_n > 0 || low > 0 )); then escalate 1
    fi
}

if [[ -n "${FIXTURE_PNPM}" ]]; then
    eval_pnpm "${FIXTURE_PNPM}"
elif [[ ! -f web/package.json ]]; then
    note "SKIP: web/package.json が見つかりません。"
    cannot_run
elif ! command -v pnpm >/dev/null 2>&1; then
    note "SKIP: pnpm が見つかりません。"
    cannot_run
else
    audit_json="$(mktemp)"
    # pnpm audit は勧告があると exit 1 になる ⇒ 終了コードでは失敗を区別できない。出力の形で判定する。
    (cd web && pnpm audit --json) >"${audit_json}" 2>/dev/null
    eval_pnpm "${audit_json}"
    rm -f "${audit_json}"
fi

# =============================================================================
# 4. 除外の一覧(黙って消さない)
# =============================================================================
section "4. 除外の一覧 (${EXCLUSIONS_FILE#"${ROOT}"/})"
for fe in "${EXCL_FORMAT_ERRORS[@]+"${EXCL_FORMAT_ERRORS[@]}"}"; do
    note "一覧の書式の誤り: ${fe} → 直すこと"
    escalate 1
    [[ "${CI_MODE}" == "1" ]] && ERRORED=1
done
for ee in "${EXPIRED_EXCL[@]+"${EXPIRED_EXCL[@]}"}"; do
    note "期限切れの除外: ${ee} → 除外を外して判定した。直すか、容認を延ばすなら期限と理由を書き直す → WAIT"
    escalate 2
done
if (( ${#EXCLUDED[@]} == 0 && ${#EXPIRED_EXCL[@]} == 0 )); then
    note "一覧が空か、ファイルがありません。"
elif (( ${#EXCLUDED[@]} == 0 )); then
    note "有効な除外はありません(在る行はすべて期限切れ。上の「期限切れの除外」)。"
else
    for ex_id in $(printf '%s\n' "${!EXCLUDED[@]}" | sort); do
        eco="${EXCLUDED[${ex_id}]}"
        if [[ -n "${SEEN_EXCLUDED[${ex_id}]+x}" ]]; then
            note "除外した: ${ex_id} (${eco})"
        elif [[ -n "${SCANNED_ECO[${eco}]+x}" ]]; then
            note "一覧に在るが出ていない: ${ex_id} (${eco}) → 直った ・依存が外れた可能性。一覧の行を見直す"
        else
            note "未走査のため判定せず: ${ex_id} (${eco})"
        fi
    done
fi

# =============================================================================
# 総合判定
# =============================================================================
section "総合判定"
if (( ERRORED == 1 )); then
    printf 'ERROR\n'
    note "CI のモードで、検査の一部を実行できませんでした(上の「実行エラー」/「SKIP」)。"
    note "CI では未実行を緑にしません。ネットワーク ・道具の取得を確かめて再実行してください。"
    exit 1
fi
case "${WORST}" in
    0) verdict="SAFE";    msg="除外の一覧で容認した ID を除いて、既知の問題は検出されませんでした。ビルドを続けてよい状態です。" ;;
    1) verdict="CAUTION"; msg="軽微な指摘またはスキップした検査があります。内容を確認の上で判断してください。" ;;
    2) verdict="WAIT";    msg="除外の一覧に無い、閾値以上の脆弱性または整合性の問題があります。ビルド前の対応を推奨します。" ;;
esac
printf '%s\n' "${verdict}"
note "${msg}"
# CI では CAUTION は緑で通る ⇒ 注釈を出して見落としにくくする(M53-01 レビュー 低-1)。
if [[ "${CI_MODE}" == "1" && "${WORST}" == "1" ]]; then
    printf '::warning::依存の脆弱性の検査は CAUTION(除外の一覧に無い、閾値未満または呼ばれていない勧告)。ログを確認してください\n'
fi
note "※ 本チェックは「既知 CVE + 整合性」の確認です。公開直後の速報的な侵害までは"
note "  カバーしません。必要なら AI プロンプト版の併用を検討してください。"

case "${WORST}" in
    2) exit 2 ;;
    *) exit 0 ;;
esac
