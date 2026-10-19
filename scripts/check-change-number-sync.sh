#!/usr/bin/env bash
# check-change-number-sync.sh — CHANGE の採番の写しが一致するかを見る(決定論・read-only)
#
# 背景(見直し 1 回目の完了報告 `docs/progress/20261012-process-review-1-completion-report.md` §2.2 の型 E):
#   「次に採番する CHANGE 番号」と「registry の版」は 1 つの事実を複数の文書へ写している。
#   写しの片方だけを直す誤りが規約(D-277 ・E-114)を足しても止まらなかった
#   (計測点 M-16, 17, 20, 24, 63, 95, 142, 181, 193, 211, 240 の 11 件。M-181 → M-193 → M-240 と再発)。
#   ⇒ 規約ではなく照合で止める。本検査は**写しどうしの一致**だけを見る(番号が正しいかは見ない)。
#
# 照合する写し(★各セルは「以下は前回…の記述」より前＝最新の値だけを読む。古い記述は積み重ねで残るため):
#   CHANGE 番号(次に採番する番号)
#     [R1]  docs/handover/change-number-registry.md §1   … §1 の中で最初の「次に採番するのは `N`」
#     [R4]  同 §4 更新履歴の先頭行                       … 「次は `N`」
#     [B0]  docs/process/parallel-board.md【採番の現在地】… 「次に採番する CHANGE ＝ `N`」
#     [B21] 同 §2.1 CHANGE 番号                           … 「次に採番するのは `N`」
#   registry の版
#     [R4v] registry §4 更新履歴の先頭行の版
#     [B0v] ボード【採番の現在地】の CHANGE 行の「registry X.Y.Z」
#     [B24] ボード §2.4 の `change-number-registry` 行の版
#
# 使い方:
#   bash scripts/check-change-number-sync.sh              # 実ファイルを照合
#   bash scripts/check-change-number-sync.sh --show       # 読み取った値だけを表示(照合はする)
#   bash scripts/check-change-number-sync.sh --self-test  # 陽性対照 ・陰性対照でこのスクリプト自身を検査
#   (環境変数 CNS_REGISTRY / CNS_BOARD で照合するファイルを差し替えられる＝自己検査用)
#
# 終了コード: 0=一致 / 1=不一致 ・読めない写しがある ・自己検査に不合格 / 2=実行エラー(ファイルが無い等)
#
# ★読めない写しは不一致として赤にする(空を「一致」と読まない＝DES-002 §11.3 契約 8 と同じ型)。
#
# 限界:
#   - 文の形に依存する(上の「…」の語)。書式を変えたら本検査も直すこと(読めなくなれば赤になるので気づける)。
#   - [R1] は §1 の「最初の」出現を読む。§1 の表は採番の行が新しい順に上へ積まれる前提である。
#   - マイグレ連番 ・裁定番号の写しは見ない(型 E の計測点は CHANGE 番号と registry の版に集中していた)。
#
# 置き場: docs/process/rules-machine-checks.md の検査表に 1 行(2026-10-16・改善レーン 見直し 1 回目の束 #11)。

set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
SELFTEST_MARKER='自己検査: 合格'

# ---------------------------------------------------------------------------
# 抽出。$1=ファイル。値を 1 行で出す(読めなければ空)。
#   ★「以下は前回」より前だけを見るため、行を最初の「以下は前回」で切ってから探す。
# ---------------------------------------------------------------------------
latest_part() { sed 's/以下は前回.*//'; }

# [R1] registry §1 の最初の「次に採番するのは `N`」
get_r1() {
  awk '/^## 1\./{f=1;next} /^## 2\./{f=0} f' "$1" | latest_part \
    | grep -oE '次に採番するのは `[0-9]+`' | head -n 1 | grep -oE '[0-9]+'
}

# registry §4 の更新履歴の先頭行(ヘッダ「| 版 |」と区切り行の次の行)
r4_row() {
  awk '/^## 4\./{f=1;next} f && /^\| 版 \|/{h=1;next} h && /^\|[-| ]+\|$/{next} h && /^\|/{print;exit}' "$1"
}
get_r4() { r4_row "$1" | latest_part | grep -oE '次は `[0-9]+`' | head -n 1 | grep -oE '[0-9]+'; }
get_r4v() { r4_row "$1" | grep -oE '^\| \*\*[0-9]+\.[0-9]+\.[0-9]+\*\*' | grep -oE '[0-9]+\.[0-9]+\.[0-9]+'; }

# ボード【採番の現在地】の CHANGE 行(引用ブロックの中の「次に採番する CHANGE ＝」の行)
b0_line() {
  awk '/【採番の現在地】/{f=1} f && !/^>/{exit} f && /次に採番する CHANGE ＝/{print;exit}' "$1" | latest_part
}
get_b0() { b0_line "$1" | grep -oE '次に採番する CHANGE ＝ `[0-9]+`' | head -n 1 | grep -oE '`[0-9]+`' | tr -d '`'; }
get_b0v() { b0_line "$1" | grep -oE 'registry [0-9]+\.[0-9]+\.[0-9]+' | head -n 1 | grep -oE '[0-9]+\.[0-9]+\.[0-9]+'; }

# ボード §2.1 の「次に採番するのは `N`」
get_b21() {
  awk '/^### 2\.1 /{f=1;next} /^### 2\.2 /{f=0} f' "$1" | latest_part \
    | grep -oE '次に採番するのは `[0-9]+`' | head -n 1 | grep -oE '[0-9]+'
}

# ボード §2.4 の change-number-registry 行の最新の版
get_b24() {
  awk '/^### 2\.4 /{f=1;next} /^### 2\.5 |^## 3\./{f=0} f && /^\| change-number-registry \|/{print;exit}' "$1" \
    | latest_part | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -n 1
}

# ---------------------------------------------------------------------------
# 照合。$1=registry $2=board。$3=quiet(1 で値の表示を省く)。0=一致 / 1=不一致
# ---------------------------------------------------------------------------
check_pair() {
  local reg="$1" board="$2" quiet="${3:-0}" rc=0
  local r1 r4 b0 b21 r4v b0v b24
  r1="$(get_r1 "$reg")"; r4="$(get_r4 "$reg")"; r4v="$(get_r4v "$reg")"
  b0="$(get_b0 "$board")"; b0v="$(get_b0v "$board")"; b21="$(get_b21 "$board")"; b24="$(get_b24 "$board")"

  if [ "$quiet" != 1 ]; then
    echo "| 写し | 値 |"
    echo "|---|---|"
    printf '| [R1] registry §1 次に採番 | %s |\n' "${r1:-（読めない）}"
    printf '| [R4] registry §4 先頭行 次は | %s |\n' "${r4:-（読めない）}"
    printf '| [B0] ボード【採番の現在地】 | %s |\n' "${b0:-（読めない）}"
    printf '| [B21] ボード §2.1 | %s |\n' "${b21:-（読めない）}"
    printf '| [R4v] registry §4 先頭行の版 | %s |\n' "${r4v:-（読めない）}"
    printf '| [B0v] ボード【採番の現在地】の registry | %s |\n' "${b0v:-（読めない）}"
    printf '| [B24] ボード §2.4 registry の版 | %s |\n' "${b24:-（読めない）}"
    echo
  fi

  local v
  for v in "$r1" "$r4" "$b0" "$b21" "$r4v" "$b0v" "$b24"; do
    [ -n "$v" ] || { [ "$quiet" = 1 ] || echo "NG  読めない写しがある(上の表の「（読めない）」)。書式が変わったなら本スクリプトの抽出を直すこと"; rc=1; break; }
  done
  if [ "$rc" = 0 ]; then
    if [ "$r1" = "$r4" ] && [ "$r1" = "$b0" ] && [ "$r1" = "$b21" ]; then
      [ "$quiet" = 1 ] || echo "OK  次に採番する CHANGE は 4 か所とも \`$r1\`"
    else
      [ "$quiet" = 1 ] || echo "NG  次に採番する CHANGE が食い違う: R1=$r1 R4=$r4 B0=$b0 B21=$b21"
      rc=1
    fi
    if [ "$r4v" = "$b0v" ] && [ "$r4v" = "$b24" ]; then
      [ "$quiet" = 1 ] || echo "OK  registry の版は 3 か所とも $r4v"
    else
      [ "$quiet" = 1 ] || echo "NG  registry の版が食い違う: R4v=$r4v B0v=$b0v B24=$b24"
      rc=1
    fi
  fi
  return "$rc"
}

# ---------------------------------------------------------------------------
# 自己検査: 合成の registry ・ボードで陰性対照(一致)と陽性対照(各写しを 1 つずつずらす)を回す
# ---------------------------------------------------------------------------
self_test() {
  local tmp st=0
  tmp="$(mktemp -d)" || exit 2
  trap 'rm -rf "$tmp"' RETURN

  make_registry() { # $1=出力 $2=§1 の番号 $3=§4 の次は $4=§4 の版
    cat > "$1" <<EOF
# 合成 registry

## 1. 番号運用の最新状態

| 番号 | 状態 | 内容 |
|------|------|------|
| **236 以降** | **★更新。⇒ 次に採番するのは \`$2\`。** 以下は前回更新時の記述： **次に採番するのは \`1\`** | — |
| **212 以降** | **次に採番するのは \`2\`** | — |

## 2. 補足

## 4. 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|---------|
| **$4** | **2026-10-15** | **採番した。次は \`$3\`。** |
| **1.0.0** | **2026-10-01** | **次は \`3\`。** |
EOF
  }
  make_board() { # $1=出力 $2=【現在地】の番号 $3=【現在地】の版 $4=§2.1 の番号 $5=§2.4 の版
    cat > "$1" <<EOF
# 合成ボード

> **【採番の現在地】**（写し先は 4 か所）
>
> - **★★次に採番する CHANGE ＝ \`$2\`**（更新。registry $3）。 以下は前回更新時の記述： **次に採番する CHANGE ＝ \`1\`**（registry 0.9.0）
> - **次の裁定番号 ＝ \`D-1\`**

## 2. 予約レンジの消費

### 2.1 CHANGE 番号

| 状態 | 値 |
|---|---|
| **次に採番する番号** | **次に採番するのは \`$4\` である**。 以下は前回の記述： **次に採番するのは \`1\` である** |

### 2.2 マイグレ連番

### 2.4 恒久資料・運用資料の版

| 資料 | 版 | 備考 |
|---|---|---|
| change-number-registry | **$5**（更新）。 以下は前回の記述： **0.9.0** | — |

## 3. 裁定ログ
EOF
  }

  echo "# check-change-number-sync.sh 自己検査"
  echo
  make_registry "$tmp/reg-ok.md" 269 269 1.343.0
  make_board "$tmp/board-ok.md" 269 1.343.0 269 1.343.0
  if check_pair "$tmp/reg-ok.md" "$tmp/board-ok.md" 1; then
    echo "OK  陰性対照(7 か所すべて一致。古い記述の値は読まない) → 緑"
  else
    echo "NG  陰性対照(一致)が赤になった(誤検出)"; check_pair "$tmp/reg-ok.md" "$tmp/board-ok.md"; st=1
  fi

  # 陽性対照: 1 か所ずつずらす
  local label
  run_pos() { # $1=ラベル $2=registry $3=board
    if check_pair "$2" "$3" 1; then
      echo "NG  陽性対照($1)が緑になった(検出漏れ)"; st=1
    else
      echo "OK  陽性対照($1) → 赤"
    fi
  }
  make_registry "$tmp/r.md" 268 269 1.343.0; run_pos "R1 だけ古い" "$tmp/r.md" "$tmp/board-ok.md"
  make_registry "$tmp/r.md" 269 268 1.343.0; run_pos "R4 だけ古い" "$tmp/r.md" "$tmp/board-ok.md"
  make_board "$tmp/b.md" 268 1.343.0 269 1.343.0; run_pos "B0 だけ古い" "$tmp/reg-ok.md" "$tmp/b.md"
  make_board "$tmp/b.md" 269 1.343.0 268 1.343.0; run_pos "B21 だけ古い" "$tmp/reg-ok.md" "$tmp/b.md"
  make_registry "$tmp/r.md" 269 269 1.344.0; run_pos "registry の版だけ進んだ" "$tmp/r.md" "$tmp/board-ok.md"
  make_board "$tmp/b.md" 269 1.342.0 269 1.343.0; run_pos "B0v だけ古い" "$tmp/reg-ok.md" "$tmp/b.md"
  make_board "$tmp/b.md" 269 1.343.0 269 1.342.0; run_pos "B24 だけ古い" "$tmp/reg-ok.md" "$tmp/b.md"
  # 読めない写し(書式が変わった)も赤
  sed 's/次に採番する CHANGE ＝/次の CHANGE ＝/' "$tmp/board-ok.md" > "$tmp/b.md"; run_pos "B0 が読めない" "$tmp/reg-ok.md" "$tmp/b.md"

  echo
  if [ "$st" = 0 ]; then echo "$SELFTEST_MARKER(陽性は赤・陰性は緑。陰性 1 / 陽性 8)"; return 0; fi
  echo "自己検査: 不合格"; return 1
}

case "${1:-}" in
  --self-test) self_test; exit $? ;;
  ""|--show) ;;
  *) echo "使い方: bash scripts/check-change-number-sync.sh [--show | --self-test]" >&2; exit 2 ;;
esac

REG="${CNS_REGISTRY:-$ROOT/docs/handover/change-number-registry.md}"
BOARD="${CNS_BOARD:-$ROOT/docs/process/parallel-board.md}"
for f in "$REG" "$BOARD"; do
  [ -f "$f" ] || { echo "ERROR: $f が在りません" >&2; exit 2; }
done

echo "# CHANGE の採番の写しの照合"
echo
if check_pair "$REG" "$BOARD"; then
  echo
  echo "結果: 一致"
  exit 0
fi
echo
echo "結果: 不一致(写しの片方だけを直していないか＝D-277。直すのは設計卓)"
exit 1
