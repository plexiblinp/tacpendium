#!/usr/bin/env bash
# check-release-extraneous.sh — 配布アーカイブへの**誤混入**の検査(決定論・read-only)
#
# ★★★本検査が在る理由 —— **「それしか無いか」を見る機械が 1 本も存在しなかった。**
#
#   `check-release-archive.sh` は自身でこう明記している(同スクリプト :13 / :26-28):
#     「★★検査の方針: **あるべきものが在るか**で見る。**それしか無いか**では見ない(D-886)」
#     「限界: **中身の『在る / 無い』しか見ない。**」
#   ⇒ 余計なファイルを 1 つ足しても `make release-archives` は緑のまま通る。
#     `check-manual-images.sh` は図の参照先の実在、`check-dist-readme.sh` は README の
#     文面一致しか見ない。**⇒ 誤混入は、どの検査の射程にも入っていなかった。**
#
#   開発者の要求(2026-09-22)の逐語:
#     「今後は当然容量は増えていくはずなので、増えたら即アウトだと思っていません。
#       **警戒しているのは、余計なファイル等を誤ってリリースに含めたせいで、
#       急激に肥大化するようなことです。**」
#   ⇒ 総量では捕まらない。実測では体積の 99.7% が実行ファイルと manual/ であり、
#     数 MB の混入は「図が数枚増えた」と区別がつかない(docs/audits/scale-health-runbook.md §5-5)。
#     **⇒ 見るべきは総量ではなく「説明できないパスが在るか」である。**
#
# ★★★`D-886` の裁定を壊していない —— **枚数でも一覧でも固定していない。**
#
#   D-886 が禁じたのは「ファイル数やファイル名の一覧で固定すること」であり、理由は
#   「説明書は今後も章が増減する」であった(release-targets.sh の逐語)。
#   ⇒ 本検査は**導出可能性**で見る。`manual/**` は RELEASE_MANUAL_SRC 側に実体が在れば
#     緑になるため、**章が増えても図が増えても緑のままである。**
#   ★自己検査の陰性対照 C がこれを機械で示す(章を 1 本足しても緑)。
#
# 何を見るか:
#   アーカイブ内の各エントリが、構成の正本(scripts/release-targets.sh)の
#   次のどれかから**導出できるか**。どれからも導出できなければ誤混入である。
#     (1) RELEASE_TARGETS の 2 列目      … そのアーカイブの実行ファイル
#     (2) RELEASE_README                  … README.txt
#     (3) RELEASE_MANUAL_DEST/<rel>       … RELEASE_MANUAL_SRC/<rel> に実体が在ること
#                                           かつ RELEASE_MANUAL_EXCLUDE に無いこと
#     (4) RELEASE_EXTRA_FILES の全件      … パス保持
#
# 使い方:
#   bash scripts/check-release-extraneous.sh              # dist/release/ を検査
#   bash scripts/check-release-extraneous.sh --list       # 全エントリの分類を表示
#   bash scripts/check-release-extraneous.sh --self-test  # 陰性対照 3 ・陽性対照 5
#
# 終了コード: 0=誤混入なし / 1=誤混入あり / 2=実行エラー(dist/release/ が無い等)
#
# ★`make release-archives` の後に回す。★`check-release-archive.sh` とは射程が逆であり、
#   両方を回して初めて「在るべきものが在り、それ以外が無い」が言える。
#
# 限界(重要・過信しないこと):
#   - **ディレクトリエントリは見ない。** 中身の在るディレクトリは、その中身で判定される。
#     ⇒ **空ディレクトリだけが混ざった場合は検出しない**(実害が無いため意図的)。
#   - **中身は見ない。** パスが導出できれば緑である。⇒ 正規のパスに別物が入っていても
#     気づかない。サイズ・ハッシュは check-release-archive.sh の射程である。
#   - **RELEASE_MANUAL_SRC 側の実体を見るため、リポジトリの作業ツリーが要る。**
#     ⇒ 配布物だけを受け取った第三者は、この検査を回せない。
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

# shellcheck source=scripts/release-targets.sh
. scripts/release-targets.sh || { echo "ERROR: scripts/release-targets.sh を読めません" >&2; exit 2; }

# ★説明書の出所。自己検査だけがここを差し替える(合成の出所木を使うため)。
#   ⇒ 通常実行では必ず正本 RELEASE_MANUAL_SRC を見る。
MANUAL_SRC_DIR="$RELEASE_MANUAL_SRC"

WORKDIR=""
cleanup() { [ -n "$WORKDIR" ] && [ -d "$WORKDIR" ] && rm -rf "$WORKDIR"; }
trap cleanup EXIT INT TERM

VIOLATIONS=0
LIST_MODE=0
fail() { printf 'NG  %s\n' "$*"; VIOLATIONS=$((VIOLATIONS + 1)); }
ok()   { printf 'OK  %s\n' "$*"; }
note() { printf '    %s\n' "$*"; }

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || { echo "ERROR: '$1' コマンドが見つかりません" >&2; exit 2; }
}

# ---------------------------------------------------------------------------
# エントリ一覧。先頭の "./" を落として正規化する
#   (check-release-archive.sh と同じ流儀。組み方を変えても意味を保つため)。
# ---------------------------------------------------------------------------
list_entries() {
  local archive="$1" kind="$2"
  case "$kind" in
    zip)   zipinfo -1 "$archive" 2>/dev/null ;;
    targz) tar -tzf "$archive" 2>/dev/null ;;
    *)     return 1 ;;
  esac | sed -e 's#^\./##' -e '/^$/d'
}

in_array() {
  local needle="$1"; shift
  local x
  for x in "$@"; do [ "$x" = "$needle" ] && return 0; done
  return 1
}

# ---------------------------------------------------------------------------
# エントリ 1 件を分類する。
#   stdout に分類名を出し、導出できないときだけ非 0 を返す。
# ---------------------------------------------------------------------------
classify_entry() {
  local path="$1" binary="$2" rel ex

  # (1) 実行ファイル
  if [ "$path" = "$binary" ]; then printf 'exe'; return 0; fi

  # (2) README.txt
  if [ "$path" = "$RELEASE_README" ]; then printf 'readme'; return 0; fi

  # (4) 追加同梱物(パス保持)
  if in_array "$path" ${RELEASE_EXTRA_FILES[@]+"${RELEASE_EXTRA_FILES[@]}"}; then
    printf 'extra'; return 0
  fi

  # (3) 説明書
  if [ "${path#"$RELEASE_MANUAL_DEST"/}" != "$path" ]; then
    rel="${path#"$RELEASE_MANUAL_DEST"/}"
    # ★除外指定が漏れて入っていないか。⇒ 在ったら誤混入である。
    for ex in ${RELEASE_MANUAL_EXCLUDE[@]+"${RELEASE_MANUAL_EXCLUDE[@]}"}; do
      if [ "$rel" = "$ex" ]; then printf 'manual-excluded'; return 1; fi
    done
    # ★出所に実体が在るか。⇒ 無ければ、説明書に由来しない何かである。
    if [ -f "$MANUAL_SRC_DIR/$rel" ]; then printf 'manual'; return 0; fi
    printf 'manual-orphan'; return 1
  fi

  printf 'unknown'; return 1
}

# ---------------------------------------------------------------------------
# アーカイブ 1 本を検査する。0=合格 / 1=不合格
# ---------------------------------------------------------------------------
check_archive() {
  local archive="$1"
  local base entry name binary kind entries path klass bad=0
  local n_exe=0 n_readme=0 n_extra=0 n_manual=0 n_dir=0 n_bad=0

  base="$(basename "$archive")"

  name=""; binary=""; kind=""
  for entry in "${RELEASE_TARGETS[@]}"; do
    name="$(printf '%s' "$entry" | awk -F' :: ' '{print $1}')"
    if [ "$name" = "$base" ]; then
      binary="$(printf '%s' "$entry" | awk -F' :: ' '{print $2}')"
      kind="$(printf '%s' "$entry"   | awk -F' :: ' '{print $3}')"
      break
    fi
    name=""
  done

  if [ -z "$name" ]; then
    fail "$base: 構成の正本(scripts/release-targets.sh)に定義が無いアーカイブです"
    return 1
  fi
  if [ ! -f "$archive" ]; then
    fail "$base: アーカイブが在りません: $archive"
    return 1
  fi

  entries="$(list_entries "$archive" "$kind")"
  if [ -z "$entries" ]; then
    fail "$base: エントリを 1 件も取り出せませんでした(壊れているか形式が違います)"
    return 1
  fi

  while IFS= read -r path; do
    [ -z "$path" ] && continue
    # ディレクトリエントリは見ない(限界に明記)。中身が在れば中身で判定される。
    case "$path" in */) n_dir=$((n_dir + 1)); continue ;; esac

    klass="$(classify_entry "$path" "$binary")"
    case "$klass" in
      exe)    n_exe=$((n_exe + 1)) ;;
      readme) n_readme=$((n_readme + 1)) ;;
      extra)  n_extra=$((n_extra + 1)) ;;
      manual) n_manual=$((n_manual + 1)) ;;
      manual-excluded)
        fail "$base: 除外指定のファイルが混入しています: $path (正本 RELEASE_MANUAL_EXCLUDE)"
        n_bad=$((n_bad + 1)); bad=1 ;;
      manual-orphan)
        fail "$base: 説明書の出所に実体がありません: $path (${MANUAL_SRC_DIR}/${path#"$RELEASE_MANUAL_DEST"/} が無い)"
        n_bad=$((n_bad + 1)); bad=1 ;;
      *)
        fail "$base: 正本から導出できないファイルです: $path"
        n_bad=$((n_bad + 1)); bad=1 ;;
    esac
    [ "$LIST_MODE" -eq 1 ] && printf '    %-16s %s\n' "$klass" "$path"
  done <<< "$entries"

  if [ "$bad" -eq 0 ]; then
    ok "$base: 正本から導出できないファイルは在りません"
  fi
  note "$base: exe $n_exe / README $n_readme / 追加同梱物 $n_extra / 説明書 $n_manual / ディレクトリ $n_dir / ★誤混入 $n_bad"

  return "$bad"
}

# ---------------------------------------------------------------------------
# --self-test: 陰性対照 3 ・陽性対照 5
#
# ★★★陰性対照 C が本検査の存在意義の証明である —— **説明書に章を 1 本足しても緑**。
#   ⇒ `D-886`(枚数・一覧で固定しない)を壊していないことを機械で示す。
#
# ★出所は合成の木を使う(MANUAL_SRC_DIR を差し替える)。リポジトリの
#   docs/usermanual/ を触らずに、章の増減を対照として作れるようにするため。
# ---------------------------------------------------------------------------
self_test() {
  need_cmd zip; need_cmd unzip; need_cmd zipinfo; need_cmd tar

  WORKDIR="$(mktemp -d)" || { echo "ERROR: mktemp -d に失敗しました" >&2; exit 2; }
  local failures=0
  local src="$WORKDIR/src"

  # 合成の説明書の出所。★正本 RELEASE_MANUAL_SRC の代わりにこれを見せる。
  mkdir -p "$src/images"
  printf '<html>readme</html>\n' > "$src/tacpendium-readme.html"
  printf 'png\n'                 > "$src/images/ch01.png"
  # 除外指定のものも「出所には在る」状態にする。⇒ 除外が効いているかを見るため。
  local ex
  for ex in ${RELEASE_MANUAL_EXCLUDE[@]+"${RELEASE_MANUAL_EXCLUDE[@]}"}; do
    mkdir -p "$src/$(dirname "$ex")"; printf 'excluded\n' > "$src/$ex"
  done
  MANUAL_SRC_DIR="$src"

  _stage() {
    local dir="$1" binary="$2" extra
    mkdir -p "$dir/$RELEASE_MANUAL_DEST/images"
    printf 'dummy binary\n' > "$dir/$binary"
    printf 'dummy readme\n' > "$dir/$RELEASE_README"
    cp "$src/tacpendium-readme.html" "$dir/$RELEASE_MANUAL_DEST/tacpendium-readme.html"
    cp "$src/images/ch01.png"        "$dir/$RELEASE_MANUAL_DEST/images/ch01.png"
    for extra in ${RELEASE_EXTRA_FILES[@]+"${RELEASE_EXTRA_FILES[@]}"}; do
      mkdir -p "$dir/$(dirname "$extra")"; printf 'dummy license\n' > "$dir/$extra"
    done
  }
  _pack_zip()   { ( cd "$1" && zip -X -q -r "$2" . ); }
  _pack_targz() { tar --sort=name --owner=0 --group=0 --numeric-owner --mtime="@0" \
                      -C "$1" -cf - . | gzip -n -9 > "$2"; }

  _expect() {
    local label="$1" want="$2" archive="$3" got saved="$VIOLATIONS"
    VIOLATIONS=0
    check_archive "$archive" >/dev/null 2>&1
    got=$?
    VIOLATIONS="$saved"
    if [ "$got" -eq "$want" ]; then
      printf 'OK  self-test: %s (期待 %s / 実際 %s)\n' "$label" "$want" "$got"
    else
      printf 'NG  self-test: %s (期待 %s / 実際 %s)\n' "$label" "$want" "$got"
      failures=$((failures + 1))
    fi
  }

  # 名前は正本から引く(ここへ写すと改名のたびにずれる＝E-76)。
  _first_target_field() {
    local kind="$1" col="$2" entry
    for entry in "${RELEASE_TARGETS[@]}"; do
      if [ "$(printf '%s' "$entry" | awk -F' :: ' '{print $3}')" = "$kind" ]; then
        printf '%s' "$entry" | awk -F' :: ' -v c="$col" '{print $c}'; return 0
      fi
    done
    return 1
  }
  local wz wb mt mb
  wz="$(_first_target_field zip 1)"   && wb="$(_first_target_field zip 2)"   || { echo "ERROR: zip の定義が正本に無い" >&2; return 2; }
  mt="$(_first_target_field targz 1)" && mb="$(_first_target_field targz 2)" || { echo "ERROR: targz の定義が正本に無い" >&2; return 2; }

  # --- 陰性対照 A: 正規の zip は緑 -------------------------------------------
  _stage "$WORKDIR/a" "$wb"; _pack_zip "$WORKDIR/a" "$WORKDIR/$wz"
  _expect "陰性対照 A = 正規の zip($wz)" 0 "$WORKDIR/$wz"

  # --- 陰性対照 B: 正規の tar.gz は緑 ----------------------------------------
  _stage "$WORKDIR/b" "$mb"; _pack_targz "$WORKDIR/b" "$WORKDIR/$mt"
  _expect "陰性対照 B = 正規の tar.gz($mt)" 0 "$WORKDIR/$mt"

  # --- ★★★陰性対照 C: 説明書に章を 1 本足しても緑(D-886 を壊していない証明) ---
  _stage "$WORKDIR/c" "$wb"
  printf '<html>new chapter</html>\n' > "$src/tacpendium-quickstart.html"
  printf 'png\n'                      > "$src/images/ch99.png"
  cp "$src/tacpendium-quickstart.html" "$WORKDIR/c/$RELEASE_MANUAL_DEST/"
  cp "$src/images/ch99.png"            "$WORKDIR/c/$RELEASE_MANUAL_DEST/images/"
  _pack_zip "$WORKDIR/c" "$WORKDIR/c-$wz"
  cp "$WORKDIR/c-$wz" "$WORKDIR/$wz"
  _expect "陰性対照 C = 説明書に章 1 本 ＋ 図 1 枚を足しても緑(D-886)" 0 "$WORKDIR/$wz"

  # --- 陽性対照 D: ルート直下に余計なファイル --------------------------------
  _stage "$WORKDIR/d" "$wb"; printf 'oops\n' > "$WORKDIR/d/EXTRA.txt"
  _pack_zip "$WORKDIR/d" "$WORKDIR/d-$wz"; cp "$WORKDIR/d-$wz" "$WORKDIR/$wz"
  _expect "陽性対照 D = ルート直下の余計なファイル(EXTRA.txt)で赤" 1 "$WORKDIR/$wz"

  # --- 陽性対照 E: 説明書に出所の無いファイル --------------------------------
  _stage "$WORKDIR/e" "$wb"; printf 'stale\n' > "$WORKDIR/e/$RELEASE_MANUAL_DEST/images/ghost.png"
  _pack_zip "$WORKDIR/e" "$WORKDIR/e-$wz"; cp "$WORKDIR/e-$wz" "$WORKDIR/$wz"
  _expect "陽性対照 E = 説明書に出所の無いファイル(ghost.png)で赤" 1 "$WORKDIR/$wz"

  # --- 陽性対照 F: 除外指定が漏れて混入 --------------------------------------
  local first_ex="${RELEASE_MANUAL_EXCLUDE[0]:-}"
  if [ -n "$first_ex" ]; then
    _stage "$WORKDIR/f" "$wb"
    mkdir -p "$WORKDIR/f/$RELEASE_MANUAL_DEST/$(dirname "$first_ex")"
    printf 'leaked\n' > "$WORKDIR/f/$RELEASE_MANUAL_DEST/$first_ex"
    _pack_zip "$WORKDIR/f" "$WORKDIR/f-$wz"; cp "$WORKDIR/f-$wz" "$WORKDIR/$wz"
    _expect "陽性対照 F = 除外指定($first_ex)の混入で赤" 1 "$WORKDIR/$wz"
  else
    printf 'NG  self-test: 陽性対照 F を作れません(RELEASE_MANUAL_EXCLUDE が空)\n'
    failures=$((failures + 1))
  fi

  # --- 陽性対照 G: 別ディレクトリの残置 --------------------------------------
  _stage "$WORKDIR/g" "$wb"; mkdir -p "$WORKDIR/g/tmp"; printf 'scratch\n' > "$WORKDIR/g/tmp/scratch.bin"
  _pack_zip "$WORKDIR/g" "$WORKDIR/g-$wz"; cp "$WORKDIR/g-$wz" "$WORKDIR/$wz"
  _expect "陽性対照 G = 別ディレクトリの残置(tmp/scratch.bin)で赤" 1 "$WORKDIR/$wz"

  # --- 陽性対照 H: tar.gz 側でも同じく赤(形式依存でないことの確認) -----------
  _stage "$WORKDIR/h" "$mb"; printf 'oops\n' > "$WORKDIR/h/EXTRA.txt"
  _pack_targz "$WORKDIR/h" "$WORKDIR/h-$mt"; cp "$WORKDIR/h-$mt" "$WORKDIR/$mt"
  _expect "陽性対照 H = tar.gz でも余計なファイルで赤" 1 "$WORKDIR/$mt"

  echo
  # ★合格マーカーの逐語は check-artifact-integrity.sh の SELFTEST_MARKER と一致させること。
  #   ⇒ 同検査は「対照が実際に走った証拠」としてこの文字列を見る。文言を変えると赤になる。
  if [ "$failures" -eq 0 ]; then
    echo "自己検査: 合格(陽性は赤・陰性は緑。陰性 3 / 陽性 5)"
    return 0
  fi
  echo "自己検査: 不合格($failures 件)"
  return 1
}

# ---------------------------------------------------------------------------
main() {
  need_cmd zipinfo; need_cmd tar

  echo "# 配布アーカイブの誤混入の検査"
  echo
  echo "対象 commit: \`$(git rev-parse --short HEAD)\`"
  echo "正本: scripts/release-targets.sh / 説明書の出所: $MANUAL_SRC_DIR"
  echo
  echo "> **判定**: アーカイブ内の各ファイルが RELEASE_TARGETS / RELEASE_README /"
  echo "> RELEASE_MANUAL_SRC / RELEASE_EXTRA_FILES から**導出できるか**。"
  echo "> **★枚数でも一覧でも固定していない**(説明書の章が増えても緑＝\`D-886\`)。"
  echo

  if [ ! -d "$RELEASE_OUT_DIR" ]; then
    echo "ERROR: $RELEASE_OUT_DIR が在りません。先に 'make release-archives' を回してください" >&2
    exit 2
  fi

  local entry name checked=0
  for entry in "${RELEASE_TARGETS[@]}"; do
    name="$(printf '%s' "$entry" | awk -F' :: ' '{print $1}')"
    if [ -f "$RELEASE_OUT_DIR/$name" ]; then
      check_archive "$RELEASE_OUT_DIR/$name"
      checked=$((checked + 1))
    else
      fail "$name: $RELEASE_OUT_DIR に在りません('make release-archives' は成功しましたか)"
    fi
  done

  echo
  if [ "$VIOLATIONS" -eq 0 ]; then
    echo "結果: 誤混入なし(検査したアーカイブ: $checked 本)"
    exit 0
  fi
  echo "結果: 誤混入 $VIOLATIONS 件"
  exit 1
}

case "${1:-}" in
  --self-test) self_test; exit $? ;;
  --list)      LIST_MODE=1; main ;;
  "")          main ;;
  *)           echo "ERROR: 不明な引数: $1 (--self-test / --list のみ)" >&2; exit 2 ;;
esac
