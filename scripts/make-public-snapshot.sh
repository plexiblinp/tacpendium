#!/usr/bin/env bash
# make-public-snapshot.sh — 公開スナップショットをローカルへ生成する(決定論)
#
# 背景:
#   ボード D-637(2026-09-02・開発者判断)。公開の形は一方向生成である——
#     公開リポ = f(開発リポの tag, 許可リスト)
#   タグを打つ → 展開 → 許可リスト適用 → 検査 → 公開リポへ 1 コミット。
#   ★公開リポは状態を持たないのでドリフトしない。⇒ 二重リポジトリ特有の同期問題が構造的に消える。
#
# ★★本スクリプトがやるのは「展開 → 許可リスト適用 → 検査」までである。
#   **公開リポジトリへ落とすことはしない。** リモートに触れる git 操作を一切行わない
#   (push / remote / fetch / clone のいずれも使わない)。実施はフェーズ5 冒頭
#   (M26-02 指示書 §0.1 / §4-1)。
#
# 使い方:
#   bash scripts/make-public-snapshot.sh [--ref <ref>] [--out <dir>] [--force] [--zip <path>]
#     --ref    既定 HEAD。リリース時は打ったタグを渡す
#     --out    既定 tmp/public-snapshot(.gitignore 済み)
#     --force  出力先(および --zip の出力)が既に在るときに作り直す
#     --zip    ★検査が緑だったときだけ、生成物を ZIP にして <path> と <path>.sha256 を書く
#
# 終了コード: 0=生成して検査も通った / 1=検査が赤 / 2=実行エラー
#
# ★--zip は何のために在るか(2026-09-21・改善レーン 束 E):
#   公開側への同期は開発者の Windows ホストで行う(`scripts/sync-public-snapshot.ps1`)。
#   その受け渡しは「ZIP と、その SHA-256」の 2 つだけである。⇒ 定型なので bash 側へ寄せた。
#   ★SHA-256 を生成側で確定して出力に載せるので、開発者が手で運ぶ値が 1 つに減る。
#
# 選別の向き(★重要):
#   選別は**許可リスト**で行う——`scripts/public-snapshot-manifest.txt` の ALLOW に当たり、
#   かつ DENY に当たらないものだけを残す。判定器は `check-public-snapshot.sh` の 1 本だけで
#   あり、本スクリプトはそれを呼ぶ(同じ規則が生成と検査の両方で使われる)。
#   生成後に `--verify-output` を回し、**生成物の側から**「許可されたものだけが在ること」と
#   「DENY に当たるものが 1 件も無いこと」を確かめる。
#   ★これが無いと、除外規則が 1 件も当たっていなくても検査は緑を返す(E-84)。

set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

REF="HEAD"
OUT="tmp/public-snapshot"
FORCE=0
ZIP=""

while [ $# -gt 0 ]; do
  case "$1" in
    --ref)   REF="${2:-}"; shift 2 || exit 2 ;;
    --out)   OUT="${2:-}"; shift 2 || exit 2 ;;
    --zip)   ZIP="${2:-}"; shift 2 || exit 2 ;;
    --force) FORCE=1; shift ;;
    *) echo "ERROR: 不明な引数: $1" >&2; exit 2 ;;
  esac
done

[ -n "$REF" ] && [ -n "$OUT" ] || { echo "ERROR: --ref / --out が空" >&2; exit 2; }
git rev-parse --verify --quiet "$REF^{commit}" >/dev/null || {
  echo "ERROR: 解決できない ref: $REF" >&2; exit 2; }
[ -f scripts/public-snapshot-manifest.txt ] || {
  echo "ERROR: scripts/public-snapshot-manifest.txt が無い" >&2; exit 2; }

# ★出力先の安全確認。作業ツリーそのものや追跡下のディレクトリを潰さない。
case "$OUT" in
  /|.|..|"$ROOT") echo "ERROR: 出力先が危険: $OUT" >&2; exit 2 ;;
esac
if git -c core.quotePath=false ls-files --error-unmatch "$OUT" >/dev/null 2>&1 \
   || [ -n "$(git -c core.quotePath=false ls-files -- "$OUT" 2>/dev/null)" ]; then
  echo "ERROR: 出力先が追跡下にある: $OUT (.gitignore 済みの場所を使ってください)" >&2
  exit 2
fi
# ★--zip の検証は生成を始める前に済ませる(20 分かけてから「zip が無い」と言わない)。
ZIP_ABS=""
if [ -n "$ZIP" ]; then
  command -v zip >/dev/null 2>&1 || {
    echo "ERROR: zip コマンドが無いため ZIP を作れませんでした(未実行。緑ではありません)" >&2
    exit 2
  }
  case "$ZIP" in
    /*) ZIP_ABS="$ZIP" ;;
    *)  ZIP_ABS="$ROOT/$ZIP" ;;
  esac
  case "$ZIP_ABS" in
    */) echo "ERROR: --zip はファイルパスで渡してください: $ZIP" >&2; exit 2 ;;
  esac
  if git -c core.quotePath=false ls-files --error-unmatch "$ZIP" >/dev/null 2>&1; then
    echo "ERROR: --zip の出力先が追跡下にある: $ZIP (.gitignore 済みの場所を使ってください)" >&2
    exit 2
  fi
  # ★「まだ追跡されていない」は「置いてよい」ではない。⇒ リポジトリ内なら ignore 済みを要求する
  #   (追跡下チェックだけでは、新規パスが素通りして作業ツリーを汚す)。
  case "$ZIP_ABS" in
    "$ROOT"/*)
      if ! git check-ignore -q -- "${ZIP_ABS#"$ROOT"/}" 2>/dev/null; then
        echo "ERROR: --zip の出力先が .gitignore されていない: $ZIP" >&2
        echo "       (リポジトリ内へ出すなら tmp/ 等の ignore 済みの場所を使ってください)" >&2
        exit 2
      fi
      ;;
  esac
  # ★出力先が生成ディレクトリの中だと、自分自身を巻き込んで固める。
  #   --out は絶対パスでも渡せるので、比較の前に絶対化する。
  case "$OUT" in
    /*) OUT_ABS="$OUT" ;;
    *)  OUT_ABS="$ROOT/$OUT" ;;
  esac
  case "$ZIP_ABS" in
    "$OUT_ABS"|"$OUT_ABS"/*) echo "ERROR: --zip の出力先が --out の中にある: $ZIP" >&2; exit 2 ;;
  esac
  if [ -e "$ZIP_ABS" ] && [ "$FORCE" -ne 1 ]; then
    echo "ERROR: --zip の出力先が既に在る: $ZIP (--force で作り直せます)" >&2
    exit 2
  fi
  mkdir -p "$(dirname "$ZIP_ABS")" || exit 2
fi

if [ -d "$OUT" ] && [ -n "$(ls -A "$OUT" 2>/dev/null)" ]; then
  if [ "$FORCE" -ne 1 ]; then
    echo "ERROR: 出力先が空ではない: $OUT (--force で作り直せます)" >&2; exit 2
  fi
  rm -rf -- "${OUT:?}"/* "${OUT:?}"/.[!.]* 2>/dev/null
fi
mkdir -p "$OUT" || exit 2

echo "# 公開スナップショットの生成"
echo
echo "ref:  $REF ($(git rev-parse --short "$REF"))"
echo "out:  $OUT"
echo

# --- 1. tag の内容を展開する(★追跡ファイルだけが入る。未追跡・ignore 済みは入らない) ---
git archive --format=tar "$REF" | tar -x -C "$OUT" || {
  echo "ERROR: git archive の展開に失敗" >&2; exit 2; }
extracted="$(find "$OUT" \( -type f -o -type l \) | wc -l)"
echo "1. 展開: ${extracted} 件"

# --- 2. 許可リストを適用する(★ALLOW に当たり DENY に当たらないものだけを残す) ---
KEEP="$(mktemp)" || exit 2
HAVE="$(mktemp)" || exit 2
trap 'rm -f "$KEEP" "$HAVE"' EXIT

bash scripts/check-public-snapshot.sh --list "$OUT" | LC_ALL=C sort > "$KEEP" || {
  echo "ERROR: 公開集合の算出に失敗" >&2; exit 2; }
# ★シンボリックリンクも母数に入れる(レビュー 低-2)。検査側の dir_list と揃える。
( cd "$OUT" && find . \( -type f -o -type l \) -printf '%P\n' ) | LC_ALL=C sort > "$HAVE"

removed=0
while IFS= read -r rel; do
  [ -n "$rel" ] || continue
  rm -f -- "$OUT/$rel"
  removed=$((removed + 1))
done < <(LC_ALL=C comm -23 "$HAVE" "$KEEP")

find "$OUT" -mindepth 1 -type d -empty -delete
kept="$(find "$OUT" \( -type f -o -type l \) | wc -l)"
echo "2. 許可リスト適用: 残 ${kept} 件 / 落とした ${removed} 件"

# --- 3. ★生成物の側から検査する(除外規則が実際に効いたことを確かめる唯一の経路) ---
echo
bash scripts/check-public-snapshot.sh --verify-output "$OUT"
rc=$?
echo
if [ "$rc" -ne 0 ]; then
  echo "結果: ★生成物の検査が通らなかった。公開しないこと。"
  exit "$rc"
fi

echo "結果: 生成と検査を通過した。"
echo

# --- 4. ★ZIP 化(--zip のときだけ。検査が緑だったここまで来て初めて作る) ---
if [ -n "$ZIP_ABS" ]; then
  # ★シンボリックリンクは Windows への往復で意味が変わる(展開側で通常ファイルになる)。
  #   現在の追跡シンボリックリンクは 0 件(実測)であり、将来 1 本入ったときに黙って壊れないよう止める。
  links="$(find "$OUT" -type l -printf '%P\n' 2>/dev/null)"
  if [ -n "$links" ]; then
    echo "ERROR: 生成物にシンボリックリンクが在るため ZIP を作りませんでした:" >&2
    printf '%s\n' "$links" | sed 's/^/  /' >&2
    echo "       ★Windows への往復で通常ファイルになります。扱いを決めてから ZIP 化してください。" >&2
    exit 2
  fi

  rm -f -- "$ZIP_ABS" "$ZIP_ABS.sha256"
  ( cd "$OUT" && zip -r -q -X "$ZIP_ABS" . ) || {
    echo "ERROR: ZIP の作成に失敗" >&2; exit 2; }
  ( cd "$(dirname "$ZIP_ABS")" && sha256sum "$(basename "$ZIP_ABS")" > "$(basename "$ZIP_ABS").sha256" ) || {
    echo "ERROR: SHA-256 の記録に失敗" >&2; exit 2; }

  zip_sha="$(cut -d' ' -f1 < "$ZIP_ABS.sha256")"
  echo "4. ZIP: $ZIP (${kept} 件)"
  echo "   SHA-256: $zip_sha"
  echo "   記録:    $ZIP.sha256  (sha256sum -c で照合できます)"
  echo
  echo "★開発者が Windows ホストで最初に打つコマンド(dry-run。1 バイトも書きません):"
  echo
  echo "  pwsh -File .\\scripts\\sync-public-snapshot.ps1 -ZipPath .\\$(basename "$ZIP_ABS") -ExpectedSha256 $zip_sha -PublicRepo <公開側クローン> -ExpectedFileCount ${kept}"
  echo
fi

echo "次にやること(★本スクリプトはここから先をやらない):"
echo "  - 生成物を目視で確かめる:  bash scripts/check-public-snapshot.sh --list-excluded"
echo "  - 秘匿情報の走査を回す(gitleaks 等。checklist A9 / M26-04)"
echo "  - 公開リポジトリへの反映は開発者の手番(CLAUDE.md §7。push は Claude Code が行わない)"
echo "  - 公開側のコミットメッセージの雛形: \"Release <public-version>\""
echo "    (非公開 combomgr の commit SHA は公開側の履歴へ書かず、対応関係は非公開側で保持する)"
exit 0
