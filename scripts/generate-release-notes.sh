#!/usr/bin/env bash
# generate-release-notes.sh — リリースページ本文を組む(M36-02・射程 6)
#
# 背景: followup `sha256-verify-steps-unreadable-at-verify-time` ——
#   SHA-256 の検証手順は README.txt に在るが、**その README.txt はアーカイブの*中*に
#   ある。** ⇒ ダウンロード直後に照合したい利用者は、まだ展開していない。
#   ⇒ 同じ手順が**リリースページ側にも**要る。
#
# ★★★正本を 1 つに保つ(E-76)。**手で 2 か所に書かない。**
#   - SHA-256 の手順 → **docs/usermanual/dist-readme.txt から*抽出*する。写さない。**
#   - アーカイブ名   → **scripts/release-targets.sh から引く。写さない。**
#   - attestation の手順 → **本スクリプトが唯一の源泉**(README.txt 側には無いため)。
#
# ★docs/usermanual/ は 1 バイトも編集しない(指示書 §3-8。M38-03 の成果である)。
#   ⇒ 読み取りのみ。
#
# ★★抽出が空振りしたら**黙って短い本文を出さず exit 2 で止まる。**
#   ⇒ 見出しが変わったとき、検証手順の無いリリースページが出るのが最悪である。
#
# ★★【M43-06・CHANGE-258】本文の先頭に「変更点」を置ける。
#   ⇒ 変更点の原稿は開発者が書き、`docs/release-notes/<タグ>.md` に置く(タグの前に)。
#   ⇒ **渡さなければ、本文は M43-06 以前と 1 バイトも違わない。**
#   ★古い原稿が次のリリースへ紛れ込まないのは、ファイル名がタグと一致するときだけ使うからである
#     (`v0.3.0` は `v0.2.0.md` を拾わない)。★プレリリース(`v0.3.0-rc.1`)は専用の原稿が
#     無ければ本番の `v0.3.0.md` を使う ⇒ rc の実走で本番の本文を確かめられる。
#   ★渡されたファイルが無い・読めない(exit 2)／空白だけ(exit 1)なら**止まる。黙って空の節を出さない。**
#
# 使い方:
#   bash scripts/generate-release-notes.sh <タグ>                      # 本文を標準出力へ
#   bash scripts/generate-release-notes.sh --changes <ファイル> <タグ>  # 変更点を先頭に置く
#   bash scripts/generate-release-notes.sh --resolve-changes <タグ> [<置き場>]
#                                    # そのタグの変更点のファイルを探し、在ればパスを 1 行出す
#                                    # (無ければ何も出さず 0。置き場の既定は docs/release-notes)
#   bash scripts/generate-release-notes.sh --self-test                 # 陽性対照・陰性対照
#
#   リポジトリ名は環境変数 GITHUB_REPOSITORY(CI が自動で入れる)を使う。
#   手元で試すときは origin の URL から引く。
#
# 終了コード: 0=成功 / 1=内容の不足 / 2=実行エラー・抽出失敗
#
# 限界:
#   - **手順が実際に通るかは見ない。** 文面を組むだけである。
#     ⇒ attestation の検証が通ったことは、実際に `gh attestation verify` を
#       走らせた出力でしか示せない(指示書 §4.1)。
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

# shellcheck source=scripts/release-targets.sh
. scripts/release-targets.sh || { echo "ERROR: scripts/release-targets.sh を読めません" >&2; exit 2; }

SRC="docs/usermanual/dist-readme.txt"

# ★抽出の起点となる見出し。**正本の見出しと 1 文字でも違えば exit 2 で落ちる。**
SHA_SECTION_HEAD='■ ダウンロードしたファイルの破損確認(SHA-256)'

# ★変更点の原稿の置き場(M43-06・開発者承認＝Plan の承認・AGENTS.md §10.Y)。
#   ★公開リポジトリでしか release.yml は走らないため、公開スナップショットに入る場所である
#     必要がある(scripts/public-snapshot-manifest.txt の `ALLOW docs/**`)。
CHANGES_DIR_DEFAULT="docs/release-notes"

# ---------------------------------------------------------------------------
# extract_section <正本> <見出し> — 見出しの行から次の `■` の直前までを出す
#   ★見つからなければ**何も出さずに 1 を返す**(呼び出し側が exit 2 にする)。
#
#   ★★終端は `^■ `(空白つき)ではなく **`^■`** で見る(M36-02 レビュー 中-5)。
#     ⇒ 正本には **`■方法 A(推奨): …` / `■方法 B: …`**(★■ の直後に空白が無い)が
#       実在する(109 / 116 行)。空白を要求すると、そういう見出しで終端できず
#       **黙って文書末尾まで走る。** ★いまは当該見出しが SHA-256 の節より後ろに
#       在るため無害だが、節の順が変われば静かに壊れる。
# ---------------------------------------------------------------------------
extract_section() {
  local src="$1" head="$2" out
  [ -f "$src" ] || { echo "ERROR: 正本がありません: $src" >&2; return 2; }

  out="$(awk -v h="$head" '
    $0 == h { inside = 1 }
    inside && /^■/ && $0 != h { exit }
    inside { print }
  ' "$src")"

  [ -n "$out" ] || return 1
  printf '%s\n' "$out"
}

# ---------------------------------------------------------------------------
# repo_slug — owner/repo を返す
# ---------------------------------------------------------------------------
repo_slug() {
  if [ -n "${GITHUB_REPOSITORY:-}" ]; then
    printf '%s' "$GITHUB_REPOSITORY"
    return 0
  fi
  local url
  url="$(git config --get remote.origin.url 2>/dev/null)" || return 1
  [ -n "$url" ] || return 1
  printf '%s' "$url" | sed -e 's#^.*github\.com[:/]##' -e 's#\.git$##'
}

# ---------------------------------------------------------------------------
# generate <タグ> — リリース本文を標準出力へ
# ---------------------------------------------------------------------------
generate() {
  local tag="${1:-}" slug sha_section entry name rc

  slug="$(repo_slug)" || { echo "ERROR: リポジトリ名を特定できません(GITHUB_REPOSITORY も origin も無い)" >&2; return 2; }
  [ -n "$slug" ] || { echo "ERROR: リポジトリ名が空です" >&2; return 2; }

  sha_section="$(extract_section "$SRC" "$SHA_SECTION_HEAD")"
  rc=$?
  if [ "$rc" -ne 0 ]; then
    echo "ERROR: 正本から SHA-256 の節を抽出できませんでした: $SRC" >&2
    echo "       探した見出し: $SHA_SECTION_HEAD" >&2
    echo "       ★正本の見出しが変わったのなら、本スクリプトの SHA_SECTION_HEAD も直すこと。" >&2
    echo "       ★検証手順の無いリリースページを出さないため、ここで止めます。" >&2
    return 2
  fi

  # ★★抽出した節に**アーカイブ名が全数現れる**ことを確かめる。
  #   ⇒ 節は取れたが中身が別物、という状態を通さない。
  local missing=0
  for entry in "${RELEASE_TARGETS[@]}"; do
    name="$(printf '%s' "$entry" | awk -F' :: ' '{print $1}')"
    printf '%s\n' "$sha_section" | grep -qF -- "$name" || {
      echo "ERROR: 抽出した SHA-256 の節にアーカイブ名が現れません: $name" >&2
      missing=1
    }
  done
  [ "$missing" -eq 0 ] || {
    echo "       ★正本 $SRC の案内が構成の正本(scripts/release-targets.sh)と食い違っています。" >&2
    echo "       ⇒ bash scripts/check-dist-readme.sh で差分を確認してください。" >&2
    return 1
  }

  # -------------------------------------------------------------------------
  cat <<MD
## 配布物

| OS | アーカイブ | 位置づけ |
|---|---|---|
MD
  for entry in "${RELEASE_TARGETS[@]}"; do
    name="$(printf '%s' "$entry" | awk -F' :: ' '{print $1}')"
    case "$name" in
      *windows*) printf '| Windows | `%s` | 公式サポート |\n' "$name" ;;
      *darwin*)  printf '| macOS (Apple Silicon) | `%s` | 非公式・動作保証なし |\n' "$name" ;;
      *linux*)   printf '| Linux | `%s` | 非公式・動作保証なし |\n' "$name" ;;
      *)         printf '| — | `%s` | — |\n' "$name" ;;
    esac
  done

  cat <<MD

各アーカイブの隣に \`.sha256\` を置いています。展開すると \`README.txt\` と操作説明書 (\`manual/\`) が入っています。

---

## 1. 壊れていないことの確認 (SHA-256)

> 同じ手順はアーカイブ内の \`README.txt\` にも入っています。**ただし展開前に照合したい場合はこちらを使ってください。**

\`\`\`text
$sha_section
\`\`\`

---

## 2. 出どころの確認 (ビルド来歴 / artifact attestation)

SHA-256 が示すのは「**ファイルが壊れていないこと**」だけで、「**そのファイルが正しい出どころから来たこと**」は示しません。
こちらは配布物が **このリポジトリのこのコミット から GitHub Actions 上で作られたこと** を確認します。

[GitHub CLI](https://cli.github.com/) が要ります。

\`\`\`bash
gh attestation verify <ダウンロードしたアーカイブ> --repo $slug
\`\`\`

例:

\`\`\`bash
MD
  for entry in "${RELEASE_TARGETS[@]}"; do
    name="$(printf '%s' "$entry" | awk -F' :: ' '{print $1}')"
    printf 'gh attestation verify %s --repo %s\n' "$name" "$slug"
  done

  cat <<MD
\`\`\`

このリリースに添付した **SBOM**(\`.spdx.json\`)にも同じ来歴の署名が付いています。中身の部品表を確認したい場合に使ってください。

---

## このリリースが証明すること・しないこと

| | |
|---|---|
| ✅ ファイルが壊れていない | SHA-256 |
| ✅ このリポジトリのこのコミット から CI で作られた | attestation |
| ✅ 何が入っているか | SBOM |
| ❌ **コード署名 (Authenticode) は付いていません** | Windows で SmartScreen の警告が出ます。上の 2 つで出どころを確認してください |
MD

  if [ -n "$tag" ]; then
    printf '\n---\n\nタグ: `%s`\n' "$tag"
  fi
  return 0
}

# ---------------------------------------------------------------------------
# check_changes <ファイル> — 変更点のファイルが使えるかを見る
#   0=使える / 1=空白しか無い / 2=無い・通常ファイルでない・読めない
#   ★黙って空の節を出さないため、呼び出し側は非 0 で止まる。
# ---------------------------------------------------------------------------
check_changes() {
  local f="$1"
  [ -e "$f" ] || { echo "ERROR: 変更点のファイルがありません: $f" >&2; return 2; }
  [ -f "$f" ] || { echo "ERROR: 変更点のファイルが通常のファイルではありません: $f" >&2; return 2; }
  [ -r "$f" ] || { echo "ERROR: 変更点のファイルを読めません: $f" >&2; return 2; }
  grep -q '[^[:space:]]' "$f" || {
    echo "ERROR: 変更点のファイルが空です(空白しかありません): $f" >&2
    echo "       ★空の節を出さないため止めます。変更点が無いなら --changes を渡さないこと。" >&2
    return 1
  }
  return 0
}

# ---------------------------------------------------------------------------
# generate_with_changes <ファイル> <タグ> — 変更点 ＋ 区切り ＋ 従来の本文
#   ★従来の本文は generate() をそのまま使う(1 バイトも変えない)。
#   ★本文の生成が失敗したら、変更点だけの半端な本文を出さない
#     ⇒ いったん一時ファイルへ出してから、成功したときだけまとめて出す。
# ---------------------------------------------------------------------------
generate_with_changes() {
  local f="$1" tag="$2" tmp rc
  check_changes "$f" || return $?
  tmp="$(mktemp)" || { echo "ERROR: mktemp に失敗しました" >&2; return 2; }
  generate "$tag" > "$tmp"
  rc=$?
  if [ "$rc" -ne 0 ]; then rm -f "$tmp"; return "$rc"; fi
  cat -- "$f"
  # ★原稿の末尾に改行が無くても区切りが本文に貼り付かないようにする
  [ -z "$(tail -c 1 -- "$f")" ] || printf '\n'
  printf '\n---\n\n'
  cat -- "$tmp"
  rm -f "$tmp"
  return 0
}

# ---------------------------------------------------------------------------
# resolve_changes <タグ> [<置き場>] — そのタグの変更点のファイルを探す
#   在ればパスを 1 行出して 0 ／ 無ければ何も出さずに 0 ／ タグが空なら 2。
#   規則: (1) <置き場>/<タグ>.md
#         (2) タグがプレリリース(vX.Y.Z-…)で (1) が無ければ <置き場>/vX.Y.Z.md
#   ★ファイル名がタグと一致しないものは拾わない ⇒ 前回の原稿は紛れ込まない。
# ---------------------------------------------------------------------------
resolve_changes() {
  local tag="${1:-}" dir="${2:-$CHANGES_DIR_DEFAULT}" base
  [ -n "$tag" ] || { echo "ERROR: --resolve-changes にはタグが要ります" >&2; return 2; }
  # ★パスとして使えない名前(`/`・`..`・先頭 `.`)は**何も拾わずに 0** を返す(M43-06 レビュー 中-1)。
  #   ⇒ 置き場の外のファイルは決して拾わない。一方、`claude/foo` のような `/` 入りのブランチから
  #     workflow_dispatch の dry-run を走らせても、段 6 を赤にしない(従来どおりの本文になる)。
  case "$tag" in
    */*|*..*|.*) echo "注: パスとして使えない名前のため変更点の原稿は探しません: $tag" >&2; return 0 ;;
  esac
  if [ -f "$dir/$tag.md" ]; then
    printf '%s\n' "$dir/$tag.md"
    return 0
  fi
  if [[ "$tag" =~ ^(v[0-9]+\.[0-9]+\.[0-9]+)-.+$ ]]; then
    base="${BASH_REMATCH[1]}"
    if [ -f "$dir/$base.md" ]; then
      printf '%s\n' "$dir/$base.md"
      return 0
    fi
  fi
  return 0
}

# ---------------------------------------------------------------------------
self_test() {
  local failures=0 wd rc out
  wd="$(mktemp -d)" || { echo "ERROR: mktemp -d に失敗しました" >&2; return 2; }
  # shellcheck disable=SC2064
  trap "rm -rf '$wd'" RETURN

  # --- 陰性対照 A: 実際の正本から節が取れること ------------------------------
  out="$(extract_section "$SRC" "$SHA_SECTION_HEAD")"
  rc=$?
  if [ "$rc" -eq 0 ] && [ -n "$out" ]; then
    printf 'OK  self-test: 陰性対照 A = 正本から SHA-256 の節を抽出できた (%s 行)\n' "$(printf '%s\n' "$out" | wc -l)"
  else
    printf 'NG  self-test: 陰性対照 A = 節を抽出できなかった (rc=%s)\n' "$rc"
    failures=$((failures + 1))
  fi

  # --- 陰性対照 B: 抽出した節が次の節を巻き込んでいないこと -------------------
  if printf '%s\n' "$out" | grep -qF '■ 常駐と終了'; then
    printf 'NG  self-test: 陰性対照 B = 次の節まで巻き込んでいる\n'
    failures=$((failures + 1))
  else
    printf 'OK  self-test: 陰性対照 B = 次の節を巻き込んでいない\n'
  fi

  # --- 陰性対照 C: 抽出した節にアーカイブ名が全数在ること ---------------------
  local entry name c_missing=0
  for entry in "${RELEASE_TARGETS[@]}"; do
    name="$(printf '%s' "$entry" | awk -F' :: ' '{print $1}')"
    printf '%s\n' "$out" | grep -qF -- "$name" || c_missing=$((c_missing + 1))
  done
  if [ "$c_missing" -eq 0 ]; then
    printf 'OK  self-test: 陰性対照 C = 抽出した節にアーカイブ名が全数在る\n'
  else
    printf 'NG  self-test: 陰性対照 C = アーカイブ名が %s 件欠けている\n' "$c_missing"
    failures=$((failures + 1))
  fi

  # --- 陽性対照 1: 見出しが変わったら**黙って空を返さず**失敗すること ---------
  #   ★ここが本スクリプトで最も壊れやすい箇所である。
  cp "$SRC" "$wd/src.txt" || return 2
  awk -v h="$SHA_SECTION_HEAD" '{ if ($0 == h) print "■ 見出しを変えた(SELFTEST)"; else print }' \
    "$wd/src.txt" > "$wd/src.broken" && mv "$wd/src.broken" "$wd/src.txt"
  extract_section "$wd/src.txt" "$SHA_SECTION_HEAD" >/dev/null 2>&1
  rc=$?
  if [ "$rc" -eq 1 ]; then
    printf 'OK  self-test: 陽性対照 = 見出しを変えたら抽出失敗として返した (rc=1)\n'
  else
    printf 'NG  self-test: 陽性対照 = 見出しを変えたのに rc=%s で返した(黙って通る恐れ)\n' "$rc"
    failures=$((failures + 1))
  fi

  # --- 陽性対照 2: 正本が無ければ実行エラー(2)で返すこと ---------------------
  extract_section "$wd/does-not-exist.txt" "$SHA_SECTION_HEAD" >/dev/null 2>&1
  rc=$?
  if [ "$rc" -eq 2 ]; then
    printf 'OK  self-test: 陽性対照 = 正本が無ければ実行エラー(rc=2)\n'
  else
    printf 'NG  self-test: 陽性対照 = 正本が無いのに rc=%s\n' "$rc"
    failures=$((failures + 1))
  fi

  # --- 陰性対照 D: 本文の生成が通ること --------------------------------------
  if generate "v0.0.0-selftest" >/dev/null 2>&1; then
    printf 'OK  self-test: 陰性対照 D = 本文の生成が通った\n'
  else
    printf 'NG  self-test: 陰性対照 D = 本文の生成が失敗した\n'
    failures=$((failures + 1))
  fi

  # ===== 以下 M43-06(変更点の入口) =========================================
  # --- 陰性対照 E: 変更点付きの本文 ＝ 変更点 ＋ 区切り ＋ 変更点なしの本文(byte 一致)
  #   ★「変更点なしの本文は従来と同じ」「変更点は先頭に在る」「後ろは 1 バイトも変わらない」
  #     を 1 本の cmp で見る。
  printf '## 変更点(SELFTEST)\n\n- 一行目\n' > "$wd/changes.md"
  generate "v0.0.0-selftest" > "$wd/plain.md" 2>/dev/null
  { cat "$wd/changes.md"; printf '\n---\n\n'; cat "$wd/plain.md"; } > "$wd/expect.md"
  generate_with_changes "$wd/changes.md" "v0.0.0-selftest" > "$wd/actual.md" 2>/dev/null
  rc=$?
  if [ "$rc" -eq 0 ] && cmp -s "$wd/expect.md" "$wd/actual.md"; then
    printf 'OK  self-test: 陰性対照 E = 変更点が先頭に置かれ、後ろは変更点なしの本文と byte 一致\n'
  else
    printf 'NG  self-test: 陰性対照 E = 変更点付きの本文が期待と違う (rc=%s)\n' "$rc"
    failures=$((failures + 1))
  fi

  # --- 陰性対照 F: 末尾に改行の無い原稿でも区切りが本文に貼り付かないこと -----
  printf '## 変更点(SELFTEST)' > "$wd/nonl.md"
  { printf '## 変更点(SELFTEST)\n\n---\n\n'; cat "$wd/plain.md"; } > "$wd/expect-nonl.md"
  generate_with_changes "$wd/nonl.md" "v0.0.0-selftest" > "$wd/actual-nonl.md" 2>/dev/null
  if cmp -s "$wd/expect-nonl.md" "$wd/actual-nonl.md"; then
    printf 'OK  self-test: 陰性対照 F = 末尾に改行の無い原稿でも区切りが独立した行になる\n'
  else
    printf 'NG  self-test: 陰性対照 F = 末尾に改行の無い原稿で区切りが崩れた\n'
    failures=$((failures + 1))
  fi

  # --- 陽性対照 3〜5: 渡されたファイルが使えなければ止まる(黙って空の節を出さない)
  local out3
  out3="$(generate_with_changes "$wd/no-such-changes.md" "v0.0.0-selftest" 2>/dev/null)"
  rc=$?
  if [ "$rc" -eq 2 ] && [ -z "$out3" ]; then
    printf 'OK  self-test: 陽性対照 = 変更点のファイルが無ければ止まり、何も出さない (rc=2)\n'
  else
    printf 'NG  self-test: 陽性対照 = 変更点のファイルが無いのに rc=%s / 出力 %s バイト\n' "$rc" "${#out3}"
    failures=$((failures + 1))
  fi
  printf ' \n\t\n\n' > "$wd/blank.md"
  out3="$(generate_with_changes "$wd/blank.md" "v0.0.0-selftest" 2>/dev/null)"
  rc=$?
  if [ "$rc" -eq 1 ] && [ -z "$out3" ]; then
    printf 'OK  self-test: 陽性対照 = 空白だけの変更点なら止まり、何も出さない (rc=1)\n'
  else
    printf 'NG  self-test: 陽性対照 = 空白だけの変更点なのに rc=%s / 出力 %s バイト\n' "$rc" "${#out3}"
    failures=$((failures + 1))
  fi
  mkdir -p "$wd/adir"
  out3="$(generate_with_changes "$wd/adir" "v0.0.0-selftest" 2>/dev/null)"
  rc=$?
  if [ "$rc" -eq 2 ] && [ -z "$out3" ]; then
    printf 'OK  self-test: 陽性対照 = ディレクトリを渡されたら止まる (rc=2)\n'
  else
    printf 'NG  self-test: 陽性対照 = ディレクトリを渡されたのに rc=%s\n' "$rc"
    failures=$((failures + 1))
  fi

  # --- 置き場の探索(resolve_changes)-----------------------------------------
  local rn="$wd/release-notes" got
  mkdir -p "$rn"
  printf 'x\n' > "$rn/v0.2.0.md"
  printf 'x\n' > "$rn/v0.3.0.md"
  printf 'x\n' > "$rn/v0.4.0-rc.2.md"
  printf 'x\n' > "$rn/v0.4.0.md"
  # 陰性対照 G: 完全一致を拾う
  got="$(resolve_changes "v0.3.0" "$rn")"
  if [ "$got" = "$rn/v0.3.0.md" ]; then
    printf 'OK  self-test: 陰性対照 G = タグと同名の原稿を拾った\n'
  else
    printf 'NG  self-test: 陰性対照 G = 同名の原稿を拾わなかった (%s)\n' "$got"; failures=$((failures + 1))
  fi
  # 陰性対照 H: rc は専用が無ければ本番の原稿を使う
  got="$(resolve_changes "v0.3.0-rc.1" "$rn")"
  if [ "$got" = "$rn/v0.3.0.md" ]; then
    printf 'OK  self-test: 陰性対照 H = rc は本番の原稿を使った\n'
  else
    printf 'NG  self-test: 陰性対照 H = rc で本番の原稿を拾わなかった (%s)\n' "$got"; failures=$((failures + 1))
  fi
  # 陰性対照 I: rc 専用の原稿が在ればそちらが勝つ
  got="$(resolve_changes "v0.4.0-rc.2" "$rn")"
  if [ "$got" = "$rn/v0.4.0-rc.2.md" ]; then
    printf 'OK  self-test: 陰性対照 I = rc 専用の原稿が本番の原稿より優先された\n'
  else
    printf 'NG  self-test: 陰性対照 I = rc 専用の原稿を優先しなかった (%s)\n' "$got"; failures=$((failures + 1))
  fi
  # ★陽性対照 6: 古い原稿しか無ければ何も拾わない(本サブの最重要ゲート)
  got="$(resolve_changes "v0.5.0" "$rn")"
  rc=$?
  if [ "$rc" -eq 0 ] && [ -z "$got" ]; then
    printf 'OK  self-test: 陽性対照 = 古い原稿(v0.2.0〜v0.4.0)しか無いとき v0.5.0 は何も拾わない\n'
  else
    printf 'NG  self-test: 陽性対照 = v0.5.0 が別の版の原稿を拾った (%s)\n' "$got"; failures=$((failures + 1))
  fi
  # 陽性対照 7: パスを含む名前は置き場の外を拾わない(★拾われうるファイルを実際に置いて確かめる)
  #   ★かつ rc=0(`/` 入りのブランチの dry-run を赤にしない＝M43-06 レビュー 中-1)
  printf 'x\n' > "$wd/v0.3.0.md"
  mkdir -p "$wd/claude"; printf 'x\n' > "$wd/claude/foo.md"
  local got2
  got="$(resolve_changes "../v0.3.0" "$rn" 2>/dev/null)"; rc=$?
  got2="$(resolve_changes "claude/foo" "$wd" 2>/dev/null)"
  if [ "$rc" -eq 0 ] && [ -z "$got" ] && [ -z "$got2" ]; then
    printf 'OK  self-test: 陽性対照 = パスを含む名前は置き場の外を拾わず、rc=0 で何も出さない\n'
  else
    printf 'NG  self-test: 陽性対照 = パスを含む名前で rc=%s / 拾った「%s」「%s」\n' "$rc" "$got" "$got2"; failures=$((failures + 1))
  fi

  # --- 低-2: main() の引数解釈を子プロセスで通す(CLI と CI の契約) -----------
  #   陰性対照 J: `--changes <ファイル> <タグ>` の出力が関数の出力と byte 一致
  bash "$ROOT/scripts/generate-release-notes.sh" --changes "$wd/changes.md" "v0.0.0-selftest" > "$wd/cli.md" 2>/dev/null
  rc=$?
  if [ "$rc" -eq 0 ] && cmp -s "$wd/expect.md" "$wd/cli.md"; then
    printf 'OK  self-test: 陰性対照 J = CLI の --changes が関数と同じ本文を出した\n'
  else
    printf 'NG  self-test: 陰性対照 J = CLI の --changes の本文が違う (rc=%s)\n' "$rc"; failures=$((failures + 1))
  fi
  #   陰性対照 K: `--resolve-changes <タグ> <置き場>` の振り分けとパスの 1 行
  got="$(bash "$ROOT/scripts/generate-release-notes.sh" --resolve-changes "v0.3.0-rc.1" "$rn" 2>/dev/null)"
  rc=$?
  if [ "$rc" -eq 0 ] && [ "$got" = "$rn/v0.3.0.md" ]; then
    printf 'OK  self-test: 陰性対照 K = CLI の --resolve-changes がパスを 1 行出した\n'
  else
    printf 'NG  self-test: 陰性対照 K = CLI の --resolve-changes が期待と違う (rc=%s / %s)\n' "$rc" "$got"; failures=$((failures + 1))
  fi
  #   陽性対照 8: `--changes` の引数不足は exit 2
  bash "$ROOT/scripts/generate-release-notes.sh" --changes >/dev/null 2>&1
  rc=$?
  if [ "$rc" -eq 2 ]; then
    printf 'OK  self-test: 陽性対照 = CLI の --changes に引数が無ければ exit 2\n'
  else
    printf 'NG  self-test: 陽性対照 = CLI の --changes の引数不足で rc=%s\n' "$rc"; failures=$((failures + 1))
  fi

  if [ "$failures" -eq 0 ]; then
    # ★文言 "自己検査: 合格" は check-artifact-integrity.sh が拾うマーカーである。変えないこと。
    echo "自己検査: 合格(陽性は赤・陰性は緑。陰性 11 / 陽性 8)"
    return 0
  fi
  echo "自己検査: 不合格 — $failures 件の対照が期待と違いました"
  return 1
}

# ---------------------------------------------------------------------------
main() {
  case "${1:-}" in
    --self-test) self_test; exit $? ;;
    --resolve-changes) shift; resolve_changes "$@"; exit $? ;;
    --changes)
      [ "$#" -ge 2 ] || { echo "ERROR: --changes にはファイルが要ります" >&2; exit 2; }
      generate_with_changes "$2" "${3:-}"
      exit $? ;;
    -h|--help)   sed -n '1,44p' "$0"; exit 0 ;;
  esac
  generate "${1:-}"
  exit $?
}

main "$@"
