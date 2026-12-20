#!/usr/bin/env bash
# check-code-doc-refs.sh — コード内の設計書の識別子の参照の検査(決定論・read-only)
#
# 何を見るか:
#   コードのコメント・文字列が引く設計書 ・CHANGE ・検証コード ・サブの識別子について、
#   **指す先が今の作業ツリーの `docs/` に在るか**を判定する(M52-01)。
#
# なぜ要るか:
#   コードは設計書の識別子を数千件引いている(M52-RESEARCH-01 §4.4)。
#   `scripts/check-doc-refs.sh` はルール面(AGENTS.md ・commands 等)のファイルパスしか見ないため、
#   **コメントが指す先が消えても ・番号が付け替わっても何も赤にならなかった**。
#   M52 の分割の波はコードを別ファイルへ移し、コメントの参照も一緒に運ぶ。
#   **運んだ参照が壊れていないか(打ち損じ ・指す先が無い識別子への取り違え)と、指す先の消失 ・番号の付け替えを、
#   分割の前に機械で拾える状態にする**(D-1104 の決定 5)。
#   ★**参照そのものを落としたこと(コメントごと運ばなかった)と、実在する別の識別子への取り違えは拾えない**
#   (どちらも「指す先が在る参照」が減る ・入れ替わるだけで、NG は増えない。下の「限界」)。
#
# 判定する種類(指す先の正は今の作業ツリーの docs/):
#   DOC     REQ-001 ・DES-001〜006 ・SUPP-001       → docs/design/ の対応するファイルが在る
#   SEC     <DOC> §X.Y[a](ID の直後の § だけ)      → その設計書に見出し `## X.Y` / `### §X.Y` 等が在る
#   CHANGE  CHANGE-NNN                              → docs/change-notes/**/ に CHANGE-NNN-* か change-report-NNN* が在る
#   VAL     VAL-<英字><数字>[a](番号付き)           → DES-006(06-validation.md)の本文に在る
#   SUB     M<数字>-<数字>[a]                       → docs/instructions/**/(phase*/ を含む。reviews/ ・templates/ は除く)に同じ ID で始まる指示書が在る(大小無視)
#   SUBDOC  M<数字>-(RESEARCH|DESIGN)-<数字>        → docs/instructions ・docs/progress ・docs/handover の配下に `<ID>-*.md` か `<ID>.md` が在る(大小無視)
#
# 数だけ数える種類(判定しない＝1 つの置き場に揃っていないため。指示書 §1.3):
#   D-NNN(ボードの裁定)・E-NNN(教訓)・SM-NNN(Memo_Someday)・番号の無い VAL(`VAL-ENUM` 等＝実行時のコード値)
#
# 走査範囲: internal/ ・cmd/ ・web/src/ ・web/e2e/ の *.go / *.ts / *.tsx(テストを含む。本番 ／ テストを分けて数える)
#
# 使い方:
#   bash scripts/check-code-doc-refs.sh              # 検査(種類ごとの件数 ・指す先が無い参照の全件)
#   bash scripts/check-code-doc-refs.sh --list       # 指す先が無い参照を TSV で全件(種類 ・ファイル:行 ・識別子)
#   bash scripts/check-code-doc-refs.sh --list-allow # ALLOW 表(意図して指す先が無い識別子)と理由
#   bash scripts/check-code-doc-refs.sh --dump       # 識別子ごとの件数を TSV で全件(種類 ・識別子 ・件数。並びは LC_ALL=C で固定)
#                                                    #   分割の前後で取って diff する(M52-03 段 0。ベースラインで赤にしない＝走れば exit 0)
#   bash scripts/check-code-doc-refs.sh --self-test  # 陽性対照 ・陰性対照でこのスクリプト自身を検査
#
# 終了コード: 0=どの種類もベースラインから増えていない / 1=増えた ・自己検査に不合格 / 2=実行できなかった
#
# ベースライン固定型(M52-01 の Plan で開発者が決定＝§9.4-2 (a)):
#   今ある「指す先が無い参照」は直さずに件数を種類ごとの定数に固定し、**超えたら赤**にする。
#   今ある分は分割の波でそのファイルを触るときに直す(§9.4-3 (a))。減ったら BASELINE を下げてよいが、
#   **下げるのは並走レーンが無い手番に限る**(下の減少時の出力・`D-388` ・`D-335`。改善レーン 束 11 で
#   出力の文言もこれに揃えた＝followup `baseline-lower-message-code-doc-refs`)。**増える方向の更新はしない。**
#
# 赤になったときの読み方(rules-machine-checks.md の注記と同じ):
#   `--list` で NG を出し、その識別子が (1) 移動元の diff で消えた行に在れば「運んだときの打ち損じ ・取り違え」、
#   (2) 指す先(指示書 ・見出し ・通知書)が消えた ・番号が替わったなら「指す先が消えた」(`git log -S` で確かめる)、
#   (3) 意図して指す先が無い(欠番の注記 ・テストの架空の値)なら ALLOW 表へ理由付きで足す(黙らせるために足さない)。
#
# 限界(重要・過信しないこと):
#   - **指す先の「実在」しか見ない。** 指す先の中身がその実装を述べているか、旧いサブ名への言及が
#     失効していないか(サブは実在するが記述が古い)は見ない。人が読む以外に見つける経路は無い。
#   - **SEC は ID の直後の `§` だけを判定する。** 範囲・列挙の 2 つ目以降(`§3.1〜§3.4` の後者、
#     `§5.6/§5.7` の後者)や、ID から離れた `§`(「DES-003 の §3.4」)は判定しない。
#   - **件数で比べる。** 同じ種類の中で 1 件直して 1 件増やすと相殺され、緑のままになる。
#   - **★参照を落としても赤にならない。** 分割で識別子を含むコメントを運ばなかった場合、「指す先あり」の件数が
#     減るだけである(M52-01 のレビュー H-1 で実測＝service.go から 149 行消しても緑)。**★実在する別の識別子へ
#     取り違えても赤にならない**(`DES-002 §5.3` を無関係なファイルへ足しても緑)。⇒ 移す前と後の参照の集合を
#     比べるのは別の仕組みが要る ⇒ **`--dump` の出力を移す前後で取り、`diff` で比べる**(M52-03 段 0)。
#     ★`--dump` は識別子ごとの件数であり、どのファイルに在るかは見ない(移すだけなら差 0 が正しい)。
#   - **ALLOW 表は識別子の単位で除く**(ファイル単位にすると、分割で移したときに誤って赤になるため)。
#     ⇒ ALLOW 表の識別子を別の場所で誤って引いても検出しない。
#   - D- ・E- ・SM- は判定しない(数だけ)。
#
# 依存: bash ・grep ・awk ・sed ・find のみ(新規依存なし)。
set -uo pipefail
export LC_ALL=C

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "ERROR: git リポジトリ内で実行してください" >&2
  exit 2
}
cd "$ROOT" || exit 2

SCAN_DIRS=(internal cmd web/src web/e2e)
JUDGED_KINDS=(DOC SEC CHANGE VAL SUB SUBDOC)
COUNT_KINDS=(D E SM VALWORD)

# ---------------------------------------------------------------------------
# ベースライン(種類ごとの「指す先が無い参照」の件数。ALLOW 除外の後)
#   2026-10-12(M52-01・着手基点 5bbf04b)実測:
#     CHANGE=2 は CHANGE-008(欠番)を引く 2 件＝internal/api/combo/dto.go ・web/src/features/combo/types.ts
#   2026-11-16(改善レーン 束 8b・followup code-comments-cite-retired-change-008): 2 件のコメントを
#     実在する M1-03 へ直し、CHANGE=0 へ下げた(全種類 0)。
#   ★この実測コメントは BASELINE を下げるたびに一緒に直すこと(数字が 2 か所に在る)。
# ---------------------------------------------------------------------------
declare -A BASELINE=([DOC]=0 [SEC]=0 [CHANGE]=0 [VAL]=0 [SUB]=0 [SUBDOC]=0)

# ---------------------------------------------------------------------------
# ALLOW 表: 意図して指す先が無い識別子。「識別子 :: 理由」
#   ここへ足すときは、それが本当に意図したものであることを確認すること。
#   移し損ね ・消えた指す先を黙らせるために使わない。
# ---------------------------------------------------------------------------
ALLOW=(
  "M27-02 :: M27-overview §3 の項目名として引いている。サブは M27-02a / M27-02b に枝分かれしており、親 ID の指示書は無い"
  "M31-02b :: 「M31-02b というサブは存在しない」と明記した注記(web/e2e/m31-02-tag-field-drag.spec.ts)"
  "VAL-C06 :: CHANGE-019 で廃止 ・欠番(DES-006 から行ごと消えた)。廃止の経緯を書いた注記"
  "VAL-C07 :: 同上(VAL-C06 と対で廃止)"
  "VAL-R99 :: テストが「未知の検証コード」として使う架空の値"
  "VAL-X99 :: 同上(未知のコードの表示のテスト)"
  "VAL-C26 :: M65-01 で設計卓が予約した番号(PUT の setups を断る)。DES-006 へは設計卓が受理の手番で足す。足したらこの行を消す"
  "VAL-C27 :: M65-01 で設計卓が予約した番号(数値欄の読めない中身・フロントだけ)。同上"
)

# 設計書の文書 ID → docs/design/ のファイル名
declare -A DOC_FILE=(
  [REQ-001]=requirements.md
  [DES-001]=01-tech-stack.md
  [DES-002]=02-architecture.md
  [DES-003]=03-data-model.md
  [DES-004]=04-notation-spec.md
  [DES-005]=05-screen-design.md
  [DES-006]=06-validation.md
  [SUPP-001]=supp-001-detailed-design.md
)

# 種類 → 正規表現(ERE。LC_ALL=C で bytes として照合する)
declare -A KIND_RE=(
  [SEC]='(REQ-001|DES-[0-9]+|SUPP-001) ?§[0-9]+(\.[0-9]+)*[a-z]?'
  [DOC]='\b(REQ|DES|SUPP)-[0-9]+\b'
  [CHANGE]='\bCHANGE-[0-9]+\b'
  [VAL]='\bVAL-[A-Z]+[0-9]+[a-z]?\b'
  [SUB]='\bM[0-9]+-[0-9]+[a-z]?\b'
  [SUBDOC]='\bM[0-9]+-(RESEARCH|DESIGN)-[0-9]+\b'
  [D]='\bD-[0-9]+\b'
  [E]='\bE-[0-9]+\b'
  [SM]='\bSM-[0-9]+\b'
  [VALWORD]='\bVAL-[A-Z]+\b'
)

# ---------------------------------------------------------------------------
# 参照を集める。"種類<TAB>ファイル:行<TAB>識別子" を出力する。
# ---------------------------------------------------------------------------
collect_refs() {
  local base="$1" kind d
  local -a dirs=()
  for d in "${SCAN_DIRS[@]}"; do [ -d "$base/$d" ] && dirs+=("$d"); done
  [ "${#dirs[@]}" -gt 0 ] || return 0
  for kind in "${JUDGED_KINDS[@]}" "${COUNT_KINDS[@]}"; do
    # grep の終了コード 2(読めない等)は握りつぶさない。0 件(1)は正常。
    { (cd "$base" && grep -rnoE --include='*.go' --include='*.ts' --include='*.tsx' -- "${KIND_RE[$kind]}" "${dirs[@]}"); \
      [ $? -le 1 ] || echo "GREP_ERROR" >&2; } |
      awk -v k="$kind" '{
        i = index($0, ":"); f = substr($0, 1, i - 1); r = substr($0, i + 1)
        j = index(r, ":"); l = substr(r, 1, j - 1); m = substr(r, j + 1)
        printf "%s\t%s:%s\t%s\n", k, f, l, m
      }'
  done | sed -E 's/\t([A-Z]+-[0-9]+) ?§/\t\1 §/'
}

# ---------------------------------------------------------------------------
# 指す先の集合を作る。"種類<TAB>キー" を出力する。
# ---------------------------------------------------------------------------
build_targets() {
  local base="$1" id f
  for id in "${!DOC_FILE[@]}"; do
    f="$base/docs/design/${DOC_FILE[$id]}"
    [ -f "$f" ] || continue
    printf 'DOC\t%s\n' "$id"
    # 見出しの先頭の番号(`## 3.` ・`### 5.13a` ・`#### §5.0.1`)。末尾の `.` は外す。
    sed -nE 's/^#{1,6} +(§ ?)?([0-9]+(\.[0-9]+)*[a-z]?)\.?([^0-9a-z.].*)?$/\2/p' "$f" |
      sort -u | sed "s/^/SEC\t$id §/"
  done
  if [ -f "$base/docs/design/${DOC_FILE[DES-006]}" ]; then
    grep -oE "${KIND_RE[VAL]}" "$base/docs/design/${DOC_FILE[DES-006]}" | sort -u | sed 's/^/VAL\t/'
  fi
  if [ -d "$base/docs/change-notes" ]; then
    find "$base/docs/change-notes" -type f -name '*.md' | sed 's|.*/||' |
      sed -nE 's/^(CHANGE|change-report)-0*([0-9]+).*/CHANGE\t\2/p' | sort -u
  fi
  if [ -d "$base/docs/instructions" ]; then
    find "$base/docs/instructions" -type f -name '*.md' -not -path '*/reviews/*' -not -path '*/templates/*' | sed 's|.*/||' |
      grep -oiE '^M[0-9]+-[0-9]+[a-z]?' | tr 'A-Z' 'a-z' | sort -u | sed 's/^/SUB\t/'
  fi
  local dd
  for dd in instructions progress handover; do
    [ -d "$base/docs/$dd" ] || continue
    find "$base/docs/$dd" -type f -name '*.md' | sed 's|.*/||'
  done | grep -oiE '^M[0-9]+-(RESEARCH|DESIGN)-[0-9]+(-|\.md$)' | sed -E 's/(-|\.md)$//' |
    tr 'A-Z' 'a-z' | sort -u | sed 's/^/SUBDOC\t/'
}

allow_ids() {
  local e
  for e in "${ALLOW[@]}"; do printf '%s\n' "${e%% :: *}"; done
}

# ---------------------------------------------------------------------------
# 判定する。"状態<TAB>種類<TAB>ファイル:行<TAB>識別子<TAB>本番|テスト" を出力する。
#   状態 = OK / NG / ALLOW / COUNT
# ---------------------------------------------------------------------------
judge() {
  local base="$1" tmp
  tmp="$(mktemp -d)" || return 2
  build_targets "$base" > "$tmp/targets"
  allow_ids > "$tmp/allow"
  collect_refs "$base" > "$tmp/refs" 2> "$tmp/err"
  if grep -q GREP_ERROR "$tmp/err"; then
    echo "ERROR: 参照の収集で grep が失敗した" >&2; rm -rf "$tmp"; return 2
  fi
  local rc=0
  awk -F'\t' -v OFS='\t' '
    FILENAME == ARGV[1] { ok[$1 SUBSEP $2] = 1; next }
    FILENAME == ARGV[2] { al[$1] = 1; next }
    {
      kind = $1; loc = $2; id = $3
      file = loc; sub(/:[0-9]+$/, "", file)
      side = (file ~ /_test\.go$/ || file ~ /\.test\.tsx?$/ || file ~ /^web\/e2e\//) ? "test" : "prod"
      if (kind == "D" || kind == "E" || kind == "SM" || kind == "VALWORD") { print "COUNT", kind, loc, id, side; next }
      key = id
      if (kind == "CHANGE") { n = id; sub(/^CHANGE-0*/, "", n); key = n }
      else if (kind == "SUB" || kind == "SUBDOC") { key = tolower(id) }
      if ((kind SUBSEP key) in ok) st = "OK"
      else if (id in al) st = "ALLOW"
      else st = "NG"
      print st, kind, loc, id, side
    }' "$tmp/targets" "$tmp/allow" "$tmp/refs" || rc=2
  rm -rf "$tmp"
  return "$rc"
}

# ---------------------------------------------------------------------------
# 自己検査(陽性対照 ・陰性対照)
# ---------------------------------------------------------------------------
self_test() {
  local tmp st_fail=0
  tmp="$(mktemp -d)" || { echo "ERROR: mktemp 失敗" >&2; exit 2; }
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" EXIT

  mkdir -p "$tmp/docs/design" "$tmp/docs/change-notes/phase3" "$tmp/docs/instructions/phase3" \
           "$tmp/docs/instructions/phase1" "$tmp/internal/x" "$tmp/web/src" "$tmp/web/e2e"
  printf '# アーキ\n## 5. 方針\n### 5.3 スタイリング\n#### §5.3.1 細目\n' > "$tmp/docs/design/02-architecture.md"
  printf '# 画面\n### 5.13a 書き出し\n' > "$tmp/docs/design/05-screen-design.md"
  printf '# 検証\n| VAL-C02 | 必須 |\n' > "$tmp/docs/design/06-validation.md"
  printf '# 補足\n### 5.5 テスト\n' > "$tmp/docs/design/supp-001-detailed-design.md"
  : > "$tmp/docs/change-notes/phase3/CHANGE-090-notification.md"
  : > "$tmp/docs/change-notes/phase3/change-report-006-counter.md"
  : > "$tmp/docs/instructions/phase3/M14-03a-something.md"
  : > "$tmp/docs/instructions/phase1/m7-02-e2e.md"
  mkdir -p "$tmp/docs/instructions/reviews" "$tmp/docs/handover/phase3" "$tmp/docs/progress"
  : > "$tmp/docs/instructions/reviews/M88-01-review-checklist.md"
  : > "$tmp/docs/handover/phase3/M19-DESIGN-07-frame.md"
  : > "$tmp/docs/progress/M47-RESEARCH-01-report.md"

  # 陰性対照(指す先が在る ・ALLOW ・判定しない書き方)
  printf '// DES-002 §5.3 / DES-002 §5.3.1 / DES-005 §5.13a / SUPP-001 §5.5 / DES-002 §5\n' > "$tmp/internal/x/neg_doc.go"
  printf '// CHANGE-090 と CHANGE-006(change-report だけ在る)\n' > "$tmp/internal/x/neg_change.go"
  printf '// VAL-C02 と VAL-ENUM(番号の無い実行時のコード)\n' > "$tmp/internal/x/neg_val.go"
  printf '// M14-03a と M7-02(小文字のファイル名)\n' > "$tmp/internal/x/neg_sub.go"
  printf '// DES-002 §5.3〜§9.9 / §8.8(範囲の 2 つ目 ・ID から離れた §)\n' > "$tmp/internal/x/neg_range.go"
  printf '// D-9999 E-9999 SM-999(数だけ)\n' > "$tmp/internal/x/neg_count.go"
  printf 'const code = "VAL-R99";\n' > "$tmp/web/src/neg_allow.test.ts"
  # 陽性対照(指す先が無い)
  printf '// DES-009\n' > "$tmp/internal/x/pos_doc.go"
  printf '// DES-002 §7.7\n' > "$tmp/internal/x/pos_sec.go"
  printf '// DES-005 §5.13b(見出しを変えた想定)\n' > "$tmp/web/src/pos_sec_heading.tsx"
  printf '// CHANGE-999\n' > "$tmp/internal/x/pos_change.go"
  printf '// VAL-C98\n' > "$tmp/web/e2e/pos_val.spec.ts"
  printf '// M99-01\n' > "$tmp/web/src/pos_sub.ts"
  printf '// M88-01(チェックリストだけが在る＝指示書は無い)\n' > "$tmp/web/src/pos_sub_review_only.ts"
  printf '// M19-DESIGN-99\n' > "$tmp/internal/x/pos_subdoc.go"
  printf '// M19-DESIGN-07 と M47-RESEARCH-01\n' > "$tmp/internal/x/neg_subdoc.go"

  local out
  out="$(judge "$tmp")"

  echo "## 自己検査(陽性対照 ・陰性対照)"
  echo

  local f n
  for f in neg_doc.go neg_change.go neg_val.go neg_sub.go neg_subdoc.go neg_range.go neg_count.go neg_allow.test.ts; do
    n=$(printf '%s\n' "$out" | awk -F'\t' -v f="$f" '$1 == "NG" && index($3, f) { c++ } END { print c + 0 }')
    if [ "$n" -eq 0 ]; then echo "OK  陰性対照($f) → 緑"
    else echo "NG  陰性対照($f)を指す先が無いと誤検出した($n 件)"; st_fail=1; fi
  done

  local spec kind
  for spec in "pos_doc.go:DOC" "pos_sec.go:SEC" "pos_sec_heading.tsx:SEC" "pos_change.go:CHANGE" "pos_val.spec.ts:VAL" "pos_sub.ts:SUB" "pos_sub_review_only.ts:SUB" "pos_subdoc.go:SUBDOC"; do
    f="${spec%%:*}"; kind="${spec#*:}"
    n=$(printf '%s\n' "$out" | awk -F'\t' -v f="$f" -v k="$kind" '$1 == "NG" && $2 == k && index($3, f) { c++ } END { print c + 0 }')
    if [ "$n" -eq 1 ]; then echo "OK  陽性対照($f・$kind) → 赤"
    else echo "NG  陽性対照($f・$kind)を検出できなかった($n 件)"; st_fail=1; fi
  done

  n=$(printf '%s\n' "$out" | awk -F'\t' '$1 == "ALLOW" && $4 == "VAL-R99" && $5 == "test" { c++ } END { print c + 0 }')
  if [ "$n" -eq 1 ]; then echo "OK  ALLOW 表の識別子を除外し、除外として数える(テスト側)"
  else echo "NG  ALLOW 表の識別子を除外として数えられなかった"; st_fail=1; fi

  n=$(printf '%s\n' "$out" | awk -F'\t' '$1 == "COUNT" { c++ } END { print c + 0 }')
  if [ "$n" -eq 4 ]; then echo "OK  数だけの種類(D- ・E- ・SM- ・番号の無い VAL)を判定せずに数える"
  else echo "NG  数だけの種類の件数が違う($n 件・期待 4)"; st_fail=1; fi

  n=$(printf '%s\n' "$out" | awk -F'\t' '$1 == "NG" && $2 == "VAL" && $5 == "test" { c++ } END { print c + 0 }')
  if [ "$n" -eq 1 ]; then echo "OK  web/e2e/ をテスト側に数える"
  else echo "NG  web/e2e/ をテスト側に数えられなかった"; st_fail=1; fi

  # 0 件の番兵(判定した参照が無ければ緑にしない)
  if judged_nonzero "$(printf 'COUNT\tD\tx:1\tD-1\tprod\n')"; then echo "NG  判定 0 件を 0 件と見なせなかった"; st_fail=1
  else echo "OK  陽性対照(判定した参照が 0 件) → 未実行(exit 2 の扱い)"; fi
  if judged_nonzero "$out"; then echo "OK  陰性対照(判定した参照が在る) → 番兵は発動しない"
  else echo "NG  判定した参照が在るのに 0 件と見なした"; st_fail=1; fi

  # ベースラインの比較(超えたら赤 ・同じなら緑)
  if over_baseline "CHANGE" 3; then echo "OK  ベースライン超過 → 赤"
  else echo "NG  ベースライン超過を赤にできなかった"; st_fail=1; fi
  if over_baseline "CHANGE" "${BASELINE[CHANGE]}"; then echo "NG  ベースラインと同数を赤にした"; st_fail=1
  else echo "OK  ベースラインと同数 → 緑"; fi

  # --dump(識別子ごとの件数)。陰性対照＝同じツリーを 2 度数えると差 0 ／ 陽性対照＝識別子を含む行を 1 行消すと差が出る。
  local dump_before dump_again dump_after
  dump_before="$(dump_counts "$out")"
  dump_again="$(dump_counts "$(judge "$tmp")")"
  if [ "$dump_before" = "$dump_again" ]; then echo "OK  陰性対照(--dump を 2 度) → 差 0"
  else echo "NG  --dump が同じツリーで揺れた"; st_fail=1; fi
  : > "$tmp/internal/x/neg_change.go"
  dump_after="$(dump_counts "$(judge "$tmp")")"
  n=$(diff <(printf '%s\n' "$dump_before") <(printf '%s\n' "$dump_after") | grep -c '^[<>]')
  if [ "$n" -gt 0 ] && printf '%s\n' "$dump_before" | grep -q "^CHANGE	CHANGE-090	" \
     && ! printf '%s\n' "$dump_after" | grep -q "^CHANGE	CHANGE-090	"; then
    echo "OK  陽性対照(識別子を含む行を 1 行消す) → --dump に差が出る($n 行)"
  else echo "NG  識別子を含む行を消しても --dump に差が出なかった"; st_fail=1; fi

  echo
  if [ "$st_fail" -eq 0 ]; then echo "自己検査: 合格(陽性は赤・陰性は緑)"; return 0; fi
  echo "自己検査: 不合格"; return 1
}

over_baseline() { [ "$2" -gt "${BASELINE[$1]}" ]; }

# 識別子ごとの件数(判定の結果を集計するだけ。判定は変えない)。"種類<TAB>識別子<TAB>件数" を固定の並びで出す。
#   本番 ・テスト ・判定の状態(OK / NG / ALLOW / COUNT)を区別せずに数える＝ツリー全体の多重集合。
dump_counts() {
  printf '%s\n' "$1" | awk -F'\t' -v OFS='\t' 'NF >= 4 { c[$2 OFS $4]++ } END { for (k in c) print k, c[k] }' | sort
}

# 判定した参照(OK ・NG ・ALLOW)が 1 件以上在るか
judged_nonzero() { printf '%s\n' "$1" | awk -F'\t' '$1 == "OK" || $1 == "NG" || $1 == "ALLOW" { f = 1 } END { exit !f }'; }

# ---------------------------------------------------------------------------
# main
# ---------------------------------------------------------------------------
case "${1:-}" in
  --self-test)
    self_test
    exit $?
    ;;
  --list-allow)
    echo "# 意図して指す先が無い識別子(ALLOW 表)"
    echo
    printf '%s\n' "${ALLOW[@]}"
    exit 0
    ;;
  --list|--dump|"")
    ;;
  *)
    echo "ERROR: 不明な引数: $1" >&2
    exit 2
    ;;
esac

if [ -f tmp/.design-desk-armed ]; then
  echo "未実行: 設計卓の武装中は実装ソースが作業ツリーに無く判定できない。武装していないセッションで回すこと。" >&2
  exit 2
fi
for d in "${SCAN_DIRS[@]}" docs/design docs/change-notes docs/instructions; do
  if [ ! -d "$d" ]; then
    echo "未実行: $d が作業ツリーに無い(判定できない)。" >&2
    exit 2
  fi
done

RESULT="$(judge .)" || { echo "ERROR: 判定に失敗しました" >&2; exit 2; }
# 0 件の番兵: 判定した参照が 0 件なら、読み方が壊れている。緑にしない(E-84)。
if ! judged_nonzero "$RESULT"; then
  echo "未実行: 判定した参照が 0 件だった(正規表現 ・走査範囲が壊れている疑い)。緑にしない。" >&2
  exit 2
fi

if [ "${1:-}" = "--dump" ]; then
  dump_counts "$RESULT"
  exit 0
fi

if [ "${1:-}" = "--list" ]; then
  printf '%s\n' "$RESULT" | awk -F'\t' -v OFS='\t' '$1 == "NG" { print $2, $3, $4 }'
  exit 0
fi

echo "# コード内の設計書の識別子の参照の検査"
echo
echo "対象 commit: \`$(git rev-parse --short HEAD 2>/dev/null || echo unknown)\`"
echo "走査範囲: ${SCAN_DIRS[*]} の *.go / *.ts / *.tsx(テストを含む)"
echo
echo "| 種類 | 参照(本番 / テスト) | 指す先あり | ALLOW 除外 | 指す先が無い | ベースライン |"
echo "|---|---:|---:|---:|---:|---:|"

FAIL=0
LOWER=()
for k in "${JUDGED_KINDS[@]}"; do
  read -r prod test ok al ng < <(printf '%s\n' "$RESULT" | awk -F'\t' -v k="$k" '
    $2 == k { if ($5 == "prod") p++; else t++
              if ($1 == "OK") o++; else if ($1 == "ALLOW") a++; else if ($1 == "NG") n++ }
    END { print p + 0, t + 0, o + 0, a + 0, n + 0 }')
  printf '| %s | %d (%d / %d) | %d | %d | %d | %d |\n' "$k" $((prod + test)) "$prod" "$test" "$ok" "$al" "$ng" "${BASELINE[$k]}"
  if over_baseline "$k" "$ng"; then FAIL=1; fi
  if [ "$ng" -lt "${BASELINE[$k]}" ]; then LOWER+=("$k: $ng"); fi
done
echo
echo "数だけ数える種類(判定しない):"
printf '%s\n' "$RESULT" | awk -F'\t' '$1 == "COUNT" { if ($5 == "prod") p[$2]++; else t[$2]++; s[$2]++ }
  END { split("D E SM VALWORD", ks, " ")
        for (i = 1; i <= 4; i++) { k = ks[i]; printf "  %-8s %5d (本番 %d / テスト %d)\n", (k == "VALWORD" ? "VAL(番号無し)" : k "-"), s[k] + 0, p[k] + 0, t[k] + 0 } }'
echo

NGLIST="$(printf '%s\n' "$RESULT" | awk -F'\t' '$1 == "NG" { printf "NG  %-6s %s  %s\n", $2, $3, $4 }')"
if [ -n "$NGLIST" ]; then
  echo "指す先が無い参照(全件):"
  printf '%s\n' "$NGLIST"
  echo
fi

if [ "$FAIL" -eq 1 ]; then
  echo "結果: NG  ベースラインから増えた種類がある"
  echo
  echo "対処: 移し損ね ・取り違えなら参照を直す。指す先が消えた ・番号が替わったなら参照を新しい指す先へ直す。"
  echo "      意図して指す先が無い識別子なら、本スクリプトの ALLOW 表へ理由付きで足す(--list-allow)。"
  exit 1
fi
if [ "${#LOWER[@]}" -gt 0 ]; then
  # ★「…BASELINE を下げること」と書かない(並走中に下げると黙って緩む＝D-335。束 4 ・束 9 ・束 10 追補 A と
  #   同じ 4 行。改善レーン 束 11・followup `baseline-lower-message-code-doc-refs`)。
  echo "結果: OK  ベースラインより少ない種類がある(${LOWER[*]})"
  echo "    → ★レーン(worktree / ブランチ)の作業中は BASELINE を下げないこと。"
  echo "      並走レーンが足したぶんが見えず、マージした瞬間にずれる(D-388 ・D-335)。"
  echo "      下げるのは並走レーンが無い手番で、作業ツリー全体を ${LOWER[*]} と測ったときだけ。"
  exit 0
fi
echo "結果: OK  どの種類もベースラインから増えていない(ALLOW 表 ${#ALLOW[@]} 件。--list-allow で一覧)"
exit 0
