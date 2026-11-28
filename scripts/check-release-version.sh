#!/usr/bin/env bash
# check-release-version.sh — 配布物が名乗る版が、期待する版(タグから v を外したもの)と一致するか
#
# 背景(M49-01): アプリの版は以前 internal/api/health/handler.go の手書きの定数だけで、
#   タグとも配布物の名前とも結ばれていなかった。⇒ 0.2.0 として公開した配布物が、
#   設定画面・/health・起動ログで 0.1.0 と名乗っていた。
#   いまは版の正本はタグである —— release.yml がタグ vX.Y.Z から X.Y.Z を作り、
#   `make build-all APP_VERSION=X.Y.Z` で -X として埋め込む。本検査はその結果を**成果物の側から**
#   読み、食い違えばリリースを作る前に赤で止める。
#
# ★★読み方: linux のアーカイブを展開し、中の実行ファイルを一時の設定・DB・空きポートで
#   起動して GET /api/health の version を読む(開発者決定・M49-01 §3.3-4)。
#   ⇒ 版を出すだけの引数(--version)は足していない。利用者に見える振る舞いを増やさないため。
#   ★-X は対象の名前を打ち間違えてもリンカが何も言わない。⇒ 文字列の照合ではなく、
#     実際に起動して名乗らせる以外に確かめる経路が無い。
#
# ★windows / darwin の配布物は CI の ubuntu では起動できない。⇒ この 2 つが版を渡されていることは
#   cmd/tacpendium/version_ldflags_test.go(Makefile のレシピを読む門)が担う。
#   3 つのレシピは同じ $(VERSION_LDFLAGS) を通すので、linux が正しく名乗れば値の出所は正しい。
#
# 使い方:
#   bash scripts/check-release-version.sh <期待する版>             # dist/release/ の linux アーカイブ
#   bash scripts/check-release-version.sh <期待する版> <archive>   # 指定のアーカイブ(.tar.gz)
#   bash scripts/check-release-version.sh --self-test               # 陽性対照・陰性対照で自身を検査
#   例) bash scripts/check-release-version.sh 0.3.0
#
# 終了コード: 0=一致 / 1=不一致・起動しない・応答しない / 2=実行エラー
#
# 限界:
#   - linux のアーカイブ 1 本だけを起動する(上記)。
#   - 版の**形**(SemVer として正しいか)は見ない。比べ方は M49-02 の射程。
#   - ★★2026-10-01 時点の結線は release.yml の 1 か所だけ。make release-archives からは呼ばれない
#     (呼ぶには期待値が要るため)。手元で確かめるときは本スクリプトを直接叩く。
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

# shellcheck source=scripts/release-targets.sh
. scripts/release-targets.sh || { echo "ERROR: scripts/release-targets.sh を読めません" >&2; exit 2; }

# 起動を待つ上限(秒)。★DB の初期化(マイグレ・seed の投入)を含むため短くしない。
STARTUP_TIMEOUT_SEC=90

# ---------------------------------------------------------------------------
# 一時領域は最上位で 1 つ持ち、EXIT / INT / TERM で片づける(起動したプロセスも止める)。
# ---------------------------------------------------------------------------
WORKDIR=""
APP_PID=""
cleanup() {
  if [ -n "$APP_PID" ] && kill -0 "$APP_PID" 2>/dev/null; then
    kill "$APP_PID" 2>/dev/null
    wait "$APP_PID" 2>/dev/null
  fi
  [ -n "$WORKDIR" ] && [ -d "$WORKDIR" ] && rm -rf "$WORKDIR"
}
trap cleanup EXIT INT TERM

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || { echo "ERROR: '$1' コマンドが見つかりません" >&2; exit 2; }
}

# linux のアーカイブ名と中の実行ファイル名を正本(release-targets.sh)から引く。★ここへ写さない(E-76)。
linux_target_field() {  # <列番号: 1=アーカイブ名 2=中の実行ファイル名>
  local col="$1" entry
  for entry in "${RELEASE_TARGETS[@]}"; do
    case "$(printf '%s' "$entry" | awk -F' :: ' '{print $1}')" in
      *linux*) printf '%s' "$entry" | awk -F' :: ' -v c="$col" '{print $c}'; return 0 ;;
    esac
  done
  return 1
}

free_port() {
  python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1]); s.close()'
}

# check_version <期待する版> <archive> <中の実行ファイル名>
#   0=一致 / 1=不一致・起動しない・応答しない / 2=実行エラー
check_version() {
  local want="$1" archive="$2" binary="$3"
  local dir port url body got i

  [ -f "$archive" ] || { echo "ERROR: アーカイブがありません: $archive" >&2; return 2; }
  dir="$(mktemp -d "$WORKDIR/run.XXXXXX")" || return 2
  mkdir -p "$dir/app" "$dir/nobrowser"
  tar -xzf "$archive" -C "$dir/app" || { echo "ERROR: 展開できません: $archive" >&2; return 2; }
  [ -x "$dir/app/$binary" ] || { echo "NG  アーカイブに実行ファイルがありません: $binary"; return 1; }

  # ★配布ビルドは起動時にブラウザを開く(launchBrowser)。手元のデスクトップで叩いたときに
  #   ブラウザが開かないよう、pkg/browser が探す 3 つを何もしない版で先に置く。
  for b in xdg-open x-www-browser www-browser; do
    printf '#!/bin/sh\nexit 0\n' > "$dir/nobrowser/$b"
    chmod +x "$dir/nobrowser/$b"
  done

  port="$(free_port)" || { echo "ERROR: 空きポートを取れません" >&2; return 2; }
  url="http://127.0.0.1:$port/api/health"
  echo "起動: $binary (port=$port)"
  # ★設定ファイルは [update_check] だけを書く(他は既定値)。起動時の更新の確認(M49-02)を切り、
  #   本物の GitHub へ通信しない(本番ビルドには問い合わせ先を差し替える口が無い)。
  #   DB も一時の場所へ向け、利用者のデータに触れない。
  printf '[update_check]\nenabled = false\n' > "$dir/app/config.toml"
  # ★★DB は展開したフォルダ(＝アプリ本体の在るフォルダ)の中に置く。database.path の絶対パスは
  #   「データディレクトリ・本体の在るフォルダ・カレントディレクトリの配下」しか受け付けない
  #   (config の検証。それ以外だと起動時に fatal で終わる＝実測)。
  ( cd "$dir/app" && \
    PATH="$dir/nobrowser:$PATH" \
    TACPENDIUM_CONFIG_PATH="$dir/app/config.toml" \
    TACPENDIUM_DB_PATH="$dir/app/probe.db" \
    TACPENDIUM_PORT="$port" \
    exec "./$binary" ) > "$dir/app.log" 2>&1 &
  APP_PID=$!

  body=""
  for ((i = 0; i < STARTUP_TIMEOUT_SEC * 5; i++)); do
    if ! kill -0 "$APP_PID" 2>/dev/null; then
      echo "NG  実行ファイルが応答の前に終了しました。出力:"
      sed 's/^/    /' "$dir/app.log"
      APP_PID=""
      return 1
    fi
    body="$(curl -fsS --max-time 2 "$url" 2>/dev/null)" && break
    body=""
    sleep 0.2
  done

  kill "$APP_PID" 2>/dev/null
  wait "$APP_PID" 2>/dev/null
  APP_PID=""

  if [ -z "$body" ]; then
    echo "NG  $url が ${STARTUP_TIMEOUT_SEC} 秒以内に応答しませんでした。出力:"
    sed 's/^/    /' "$dir/app.log"
    return 1
  fi
  got="$(printf '%s' "$body" | jq -r '.version // empty' 2>/dev/null)"
  echo "応答: $body"
  if [ "$got" = "$want" ]; then
    echo "OK  配布物が名乗る版 = $got(期待 $want)"
    return 0
  fi
  echo "NG  配布物が名乗る版 = '${got}'(期待 '$want')"
  echo "    ⇒ タグと配布物の版が食い違っています。make build-all に APP_VERSION が渡っているかを確かめてください。"
  return 1
}

# ---------------------------------------------------------------------------
# --self-test: 陽性対照・陰性対照
#
# ★本物のバイナリは使わない(ビルドに数分かかる)。代わりに「GET /api/health に決まった JSON を
#   返すだけの」実行ファイルを入れた tar.gz を組み、展開 → 起動 → 応答を読む → 比べる の
#   全経路を通す。⇒ 比べる所だけでなく、起動・待機・片づけの経路も対照に入る。
# ---------------------------------------------------------------------------
self_test() {
  need_cmd tar; need_cmd jq; need_cmd curl; need_cmd python3
  WORKDIR="$(mktemp -d)" || { echo "ERROR: mktemp -d に失敗しました" >&2; exit 2; }
  local failures=0 binary
  binary="$(linux_target_field 2)" || { echo "ERROR: linux の定義が正本に無い" >&2; return 2; }

  # _make_archive <名前> <応答の JSON。空なら起動直後に終了する実行ファイル>
  _make_archive() {
    local name="$1" json="$2" stage="$WORKDIR/stage-$1"
    mkdir -p "$stage/www/api"
    if [ -n "$json" ]; then
      printf '%s' "$json" > "$stage/www/api/health"
      cat > "$stage/$binary" <<'STUB'
#!/bin/sh
cd "$(dirname "$0")/www" && exec python3 -m http.server "$TACPENDIUM_PORT" --bind 127.0.0.1
STUB
    else
      printf '#!/bin/sh\necho "起動に失敗する対照"\nexit 3\n' > "$stage/$binary"
    fi
    chmod +x "$stage/$binary"
    tar -C "$stage" -czf "$WORKDIR/$name.tar.gz" .
  }

  _expect() {  # <ラベル> <期待する終了コード> <期待する版> <archive>
    local label="$1" want="$2" ver="$3" archive="$4" got
    check_version "$ver" "$archive" "$binary" >/dev/null 2>&1
    got=$?
    if [ "$got" -eq "$want" ]; then
      printf 'OK  self-test: %s (期待 %s / 実際 %s)\n' "$label" "$want" "$got"
    else
      printf 'NG  self-test: %s (期待 %s / 実際 %s)\n' "$label" "$want" "$got"
      failures=$((failures + 1))
    fi
  }

  _make_archive match '{"status":"ok","version":"0.3.0"}'
  _make_archive rc    '{"status":"ok","version":"0.3.0-rc.1"}'
  _make_archive empty '{"status":"ok","version":""}'
  _make_archive dies  ''

  # 陰性対照(緑であるべき)
  _expect "陰性対照 A = 名乗る版が期待と一致(0.3.0)" 0 "0.3.0" "$WORKDIR/match.tar.gz"
  _expect "陰性対照 B = rc のタグでも一致(0.3.0-rc.1)" 0 "0.3.0-rc.1" "$WORKDIR/rc.tar.gz"
  # 陽性対照(赤であるべき)
  _expect "陽性対照 C = 版が食い違う(期待 0.3.1)" 1 "0.3.1" "$WORKDIR/match.tar.gz"
  _expect "陽性対照 D = 先頭の v を外し忘れた期待値(v0.3.0)" 1 "v0.3.0" "$WORKDIR/match.tar.gz"
  _expect "陽性対照 E = 名乗る版が空" 1 "0.3.0" "$WORKDIR/empty.tar.gz"
  _expect "陽性対照 F = 実行ファイルが応答の前に終了する" 1 "0.3.0" "$WORKDIR/dies.tar.gz"

  # 陽性対照 G: 本番の入口を通す。期待値の先頭に v が残っていたら、比べる前に exit 2 で止まる。
  #   ★対照 D は check_version を直接呼ぶため、この入口の門を通らない(レビュー 低-2)。
  local got_entry
  bash "$0" "v0.3.0" "$WORKDIR/match.tar.gz" >/dev/null 2>&1
  got_entry=$?
  if [ "$got_entry" -eq 2 ]; then
    printf 'OK  self-test: %s (期待 %s / 実際 %s)\n' "陽性対照 G = 入口で v 付きの期待値を止める" 2 "$got_entry"
  else
    printf 'NG  self-test: %s (期待 %s / 実際 %s)\n' "陽性対照 G = 入口で v 付きの期待値を止める" 2 "$got_entry"
    failures=$((failures + 1))
  fi

  if [ "$failures" -eq 0 ]; then
    echo "自己検査: 合格"
    return 0
  fi
  echo "自己検査: 不合格($failures 件)"
  return 1
}

usage() {
  cat <<'USAGE'
使い方:
  bash scripts/check-release-version.sh <期待する版>             # dist/release/ の linux アーカイブ
  bash scripts/check-release-version.sh <期待する版> <archive>   # 指定のアーカイブ(.tar.gz)
  bash scripts/check-release-version.sh --self-test               # 陽性対照・陰性対照で自身を検査
  例) bash scripts/check-release-version.sh 0.3.0
終了コード: 0=一致 / 1=不一致・起動しない・応答しない / 2=実行エラー
USAGE
}

case "${1:-}" in
  --self-test) self_test; exit $? ;;
  -h|--help) usage; exit 0 ;;
  "") usage >&2; exit 2 ;;
esac

need_cmd tar; need_cmd jq; need_cmd curl; need_cmd python3
WANT="$1"
case "$WANT" in
  v*) echo "ERROR: 期待する版の先頭に v があります('$WANT')。タグから v を外した値を渡してください" >&2; exit 2 ;;
esac
ARCHIVE="${2:-}"
if [ -z "$ARCHIVE" ]; then
  name="$(linux_target_field 1)" || { echo "ERROR: linux の定義が正本に無い" >&2; exit 2; }
  ARCHIVE="$RELEASE_OUT_DIR/$name"
fi
BINARY="$(linux_target_field 2)" || { echo "ERROR: linux の定義が正本に無い" >&2; exit 2; }

WORKDIR="$(mktemp -d)" || { echo "ERROR: mktemp -d に失敗しました" >&2; exit 2; }
echo "検査するアーカイブ: $ARCHIVE"
check_version "$WANT" "$ARCHIVE" "$BINARY"
exit $?
