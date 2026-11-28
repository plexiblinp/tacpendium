# 改善レーン 束 7 — 独立レビュー報告

| 項目 | 内容 |
|---|---|
| 文書種別 | レビュー報告 |
| 対象 | `94ad3ab..e4fe840`（6 commit・ブランチ `claude/loving-shannon-813itk`「改善レーン 束 7」）。仕様＝`docs/handover/session-prompts/20261110-improvement-lane-bundle-7.md` の `---- ここから ----`〜`---- ここまで ----` |
| 日付 | 2026-11-10 |
| レビュアー | 独立 subagent・コード不変更（書いたのは本ファイルだけ。破壊確認で一時的に変えたファイルはすべて戻し、`git status --short` が空であることを確かめた） |
| 範囲外 | HEAD はレビュー中に `b8c89c0`（完了報告の下書き 1 本だけ。`git diff --stat e4fe840 HEAD` で確認）へ進んでいた。コードの差は無い |

---

## 1. 指摘

| ID | 対象ファイル:行 | 内容 | 根拠／再現 | 推奨 |
|---|---|---|---|---|
| **中-1** | `.claude/hooks/pre-push-guard.sh:37-41`（`in_scope`）。同じ型が `git-switch-guard.sh` ・`git-integrate-guard.sh` にもある | **`set -o pipefail` の下の `printf … \| grep -q` が SIGPIPE で「対象外」に化け、フックが開いたままになる（fail-open）。** `grep -q` は最初の行で当たると入力を読み切らずに終わる。その後に 64KB を超える入力が残っていると `printf` が SIGPIPE（141）で死に、pipefail によって `in_scope` が偽になる。その結果 `decide` は 0（許可）を返す。**複数行を止める新しい判定（`wc -l`）は `in_scope` の後にあるので届かない。** ⇒ 「1 行目に push、2 行目に長いコメント」の形で、`git push origin main` も `git -C /tmp push origin main` も通る。**回帰ではない**（旧実装の `printf \| grep -qE` にも同じ穴があり、旧も通る）。ただし束 7 の「複数行は止める」という主張は、この入力では成り立たない | `review/t3.sh`（後述 §2-1）。`'git push origin main' + "\n#" + 'a'*N` を JSON にしてフックへ渡した結果: N=1000/60000/70000 では old=2 new=2（止まる）。**N=300000 では old=0 new=0（通る）**。同じ入力で `git -C /tmp push origin main` も new=0、`git switch main` も git-switch-guard が 0、`git merge origin/other` も git-integrate-guard が 0 | `in_scope` で pipe を使わない。たとえば `grep -qE "$RE" <<<"$norm"`、または `[[ $norm =~ $RE ]]`。あるいは grep の終了コードが 1 のときだけを「当たらない」とみなす（`g()` の型）。`--self-test` に「長い 2 行目」のケースを 1 件足す。3 本のフックで同じ直しをする（どれも同じ `in_scope` の写しである）。完了報告では「旧からの穴で、束 7 の回帰ではない」と書く |
| **低-1** | `scripts/check-ui-japanese-literals.sh:316-325`（`--txt` の分岐）と `txt_judge` | **UTF-8 でない `.txt` で偽の緑になる。** python 側は `OSError` しか捕まえないので、`UnicodeDecodeError` は traceback になって何も出力しない。`txt_judge` は `< <(python3 …)` で読むためプロセスの終了コードを見られず、0 件として緑になる | `review/t4.sh`。Shift_JIS で「ボタンの文言」と書いた `.txt` を `TXT_FILES` に差し替えたコピーで回した結果: `UnicodeDecodeError: 'utf-8' codec can't decode byte 0x83` → `.txt: 1 本(… 表に無いのに日本語 0 本)` → `結果: 違反なし` rc=0（同じ文言の UTF-8 版は rc=1）。実際に起きる可能性は低い（Vite の `?raw` は UTF-8 として読む） | `except (OSError, UnicodeDecodeError)` で `ERR` を出す。または `errors="replace"` で読み、置換文字が出たら赤にする |
| **低-2** | `.claude/hooks/git-switch-guard.sh:31`、`docs/process/remote-ops.md:213` | **記述が古くなった。**「（switch のゲートの誤検出は）`pre-push-guard.sh` ・`git-integrate-guard.sh` より広い」とあるが、束 7 で push のゲートは同じ取り方（語の `git` ＋ 語の `push`）になった。もう push 側より広くはない | `pre-push-guard.sh:23-24` に「git-switch-guard.sh と同じ型」とある。2 つの記述が食い違う | 「`git-integrate-guard.sh` より広い（`pre-push-guard.sh` とは同じ型）」へ直す |
| **低-3** | `scripts/observe-scale-scan.sh:273-274` | **tree の差を使うのが `pace_window=partial`（shallow）のときに限られる。** 仕様 #1-1 は「前回の基準が在るが HEAD の祖先ではないとき」と書いている。shallow でない履歴で前回基準が祖先でない場合（squash 等）は `pace_window=none` になり、差の群（`code_net` 等）が出ない | 読んで確認した（`if [ "${C[pace_window]}" = partial ] && [ "${C[prev_exists]}" = 1 ]`）。shallow の場合の動きは §2-4 で確かめ、正しかった | `prev_exists=1 ・prev_ancestor=0` なら shallow かどうかに依らず tree の差を出す。または「shallow のときだけ」とランブック F-1 の注記に書く |
| **低-4** | `scripts/observe-scale-scan.sh`（`code_net_nojson` の awk） | `git diff --numstat` のリネームの行（`dir/{a.json => b.json}`）は `$3` が `}` で終わるので JSON として除かれない。パスに空白があるときも `$3` が切れる | 読んで確認した。今の範囲（`ab891f2..HEAD`）にリネームの行は 0 件で、値への影響は無い | `--no-renames` を付ける（runbook の release 側の教訓と同じ）か、`-z` で読む |
| **低-5** | `docs/progress/progress-log.md`（範囲外＝`b8c89c0`） | HEAD で `check-progress-log-index.sh` が赤。完了報告（下書き）に対応する索引の行がまだ無い | `NG  作業 ID 20261110-improvement-lane-bundle-7 が docs/progress/progress-log.md(と移設先 phase1〜3)に現れない` | 仕様どおり索引の行を 1 行足す（完了の手番で） |

**高 0 件。**

---

## 2. 確かめたこと（コマンドと出力の要点の逐語）

> このセッションの PreToolUse フックの制約があるため、`git` と `push` ／ `switch` を両方含む試験は、`/tmp/claude-0/-home-user-combomgr/b109ee35-4bfc-5b53-9631-9e2196ca5149/scratchpad/review/` に置いたスクリプト（`t1.sh`〜`t8.sh`）から回した。実際の push はしていない。フックには JSON を標準入力で渡しただけである。

### 2-1. #3 `pre-push-guard.sh`（許す形の同一性 ・対象の取り方 ・複数行）

- **FORM_RE** は旧実装 37 行目の正規表現と 1 字も違わない（`git show 94ad3ab:.claude/hooks/pre-push-guard.sh` と並べて目で確かめた）。
- **対象の取り方は旧の上位集合である。** 旧の対象 `(^|[;&|[:space:]])git[[:space:]]+push([[:space:]]|$)` に当たる部分の文字列には引用符もバックスラッシュも含まれない。また、その前後の 1 字は新しい境界の文字クラスに入る。⇒ 旧で対象だったものは新でも必ず対象になる。旧で拾い、新で落とす形は無い。
- 自己検査（4 本とも）:
  ```
  pre-push-guard rc=0
  自己検査: 合格(通すべき 12 件・塞ぐべき 41 件の判定が期待どおり)
  git-integrate-guard rc=0
  自己検査: 合格(通すべき 11 件・塞ぐべき 20 件の判定が期待どおり)
  git-switch-guard rc=0
  自己検査: 合格(通すべき 12 件・塞ぐべき 65 件の判定が期待どおり)
  design-desk-guard rc=0
  自己検査: 合格(通すべき 12 件・塞ぐべき 17 件の判定が期待どおり)
  ```
- **旧と新の差分試験**（`t1.sh`。rc 0＝許可 ／ 2＝ブロック）。許す側で新旧が食い違うものは無い:
  ```
  old=0 new=0  git\ push\ origin\ claude/x
  old=0 new=0  $'git push origin claude/x\n'
  old=0 new=0  $'git push origin claude/x\r'
  old=0 new=0  $'\tgit push origin claude/x'
  old=0 new=0  $'git\tpush\torigin\tclaude/x'
  old=2 new=2  git\ push\ origin\ main
  old=0 new=2  git\ -C\ /tmp\ push\ origin\ main
  old=2 new=2  env\ git\ push\ origin\ main
  old=2 new=2  x=1\ git\ push\ origin\ claude/x
  old=0 new=2  $'git push origin claude/x\ngit push origin main'
  old=0 new=2  git\ pu\"\"sh\ origin\ main
  old=0 new=2  g\"\"it\ push\ origin\ main
  old=0 new=2  git\ pu\\sh\ origin\ main
  ```
  （参考: `claude/..` ・`claude/x/../../main` は新旧とも許可される。名前の字の集合は旧と同じで、git 自体が不正な ref 名として拒む。回帰ではない）
- **長い入力の試験**（`t2.sh` ・`t3.sh`。中-1 の根拠）:
  ```
  push pad=70000 old=2 new=2
  push -C pad=70000 new=2
  switch pad=70000 rc=2
  integrate pad=70000 rc=2
  push pad=300000 old=0 new=0
  push -C pad=300000 new=0
  switch pad=300000 rc=0
  integrate pad=300000 rc=0
  ```
  （1 行だけで長い入力〔N=1,000,000 まで〕は止まる＝`grep` は行を読み切るまで終わらないため。穴は「当たる行の後ろに 64KB を超える続きがある」ときだけ開く）
- **`check-artifact-integrity.sh` が実際に見ていることの破壊確認**（`t8.sh`）。自己検査の 1 ケースの期待を一時的に反転した:
  ```
  integrity rc=1
  NG  pre-push-guard.sh の --self-test が「自己検査: 合格」を出力しない
  結果: 違反 1 件
  --- after restore:
  (end status)
  ```
  （戻した後の `git status --short` は空）

### 2-2. #4 `git-integrate-guard.sh` の `unset`

`t7.sh`。`GIG_BRANCH=claude/main-x` を環境に置き、`git merge --ff-only origin/claude/main-x` を渡した:
```
old own-branch via env: 0
new own-branch via env: 2
```
旧は環境変数を本体で信じて通した。新は `unset` によって実際のブランチで判定して止める。`unset` は `decide` の前にあり、`--self-test` の分岐（サブシェルで変数を与える）には影響しない。

### 2-3. #7 `check-actions-sha-pin.sh`

```
外部の参照: 固定済み 35 行 / 形の外 0 行 ／ ローカルの参照(対象外) 1 行
結果: 違反なし
rc=0
自己検査: 合格(陽性は赤・陰性は緑)   ← 陽性 8 件(@v4 ・@main ・短い SHA ・コメントなし ・版でないコメント ・大文字 ・docker:// ・ダッシュなし)／ 陰性 2 件
```
`grep -n 'uses:' .github/workflows/*.yml` は 37 行で、内訳はコメント 1・ローカル 1・外部 35。件数が合う。`.github/actions/` は存在しない（composite action は無い）。CI への結線は `pr-checks.yml` の go vet + go build の job にあり、`if:` で飛ばされない job であることを確かめた。

### 2-4. #1 `observe-scale-scan.sh`（§1.2 ＋ §2-10 ＋ COUNTS を抜き出して回した＝`t6.sh`・PREV=`2974124`）

- **祖先のとき**（old-full / new-full）、既存のキーは一致した: `commits=44 merges=8 code_net=358 code_net_migrations=0 docs_net=4776 completion_reports_new=2 review_reports_new=0`。新しいキーとして `pace_net_window=full pace_net_from=2974124 code_net_nojson=358 pace_shallow_roots_in_range=0` が出た。
- **祖先でないことを強制したとき**（`C[prev_ancestor]=0` を差し込み、shallow の部分窓へ落とした）:
  ```
  old-forced: pace_window=partial  code_net=246389  docs_net=34616  completion_reports_new=28  review_reports_new=26
              分類: 86 code / 188 docs / 71 merge / 32 other
  new-forced: pace_window=partial  pace_net_window=tree  pace_net_from=2974124
              code_net=358  docs_net=4776  completion_reports_new=2  review_reports_new=0
              pace_shallow_roots_in_range=10
              分類: 86 code / 188 docs / 71 merge / 22 other / 10 shallow-root(除外)
  ```
  tree の差の値は、祖先のときの全窓の値と一致した。shallow root の 10 件は「other」から抜けて別の行に出た。`commits` ・著者 ・分類は部分窓のまま（仕様どおり）。
- `code_net_nojson` の除き方を手で検算した（`ab891f2..HEAD`）: JSON を除いた値 21,941 ／ JSON だけの値 224,448（足すと code_net 246,389 になり合う）。
- `check-release-version.sh --self-test` rc=0 ／ 引数なしでは rc=2（§2-7 で引数なしで呼ばなくなったことの意味を確かめた）。

### 2-5. #8 `check-ui-japanese-literals.sh`

```
現在 0 行 / ベースライン 0 行(印 i18n-allow で除いた行: 43)
.txt: 3 本(表で許した日本語 3 本 / 表に無いのに日本語 0 本)
結果: 違反なし   rc=0
ok  陽性対照(表に無い .txt の日本語) → 赤 ／ 陰性対照(表に在る ・日本語なし) → 問わない
自己検査: 合格
```
床（0）・ALLOW_BASELINE（43）は変わっていない。`web/src` の `.txt` は `features/intake/*.ja.txt` の 3 本だけで、表と一致する。UTF-8 でない場合は低-1。

### 2-6. #9 `displayName.surfaces.test.ts`

```
cd web && pnpm exec vitest run src/features/preset/displayName.surfaces.test.ts
 Test Files  1 passed (1)
      Tests  20 passed (20)
   Duration  4.81s
```
`typescript` は `web/package.json` に既にある（`"typescript": "^5.9.3"`）＝新しい依存ではない。
**破壊確認**（prod の `PresetSwitcher.tsx` を一時的に `presets.map((item) => …{item.name}…)` へ変え、検査の後に戻した）:
```
× web/src のどこでもプリセットの name を直に読まない(presetDisplayName を通す)
+   "features/combo/components/PresetSwitcher.tsx:43 item.name",
Tests  2 failed | 18 passed (20)
```
戻した後の `git status --short` は空。旧の正規表現（`p|preset|base|created|deleting`）では拾えない変数名 `item` を、型の情報から拾えた。
（限界として、構造的な型〔`{ name: string }` を取る汎用の関数〕へ渡した先で読む形と、`{...preset}` のスプレッドで渡す形は追わない。テストの冒頭の「限界」の注記の範囲内であり、指摘にはしない）

### 2-7. #10 ・#11 `generate-code-facts.sh`

- 生成器を出力先だけ差し替えて回した（`t5.sh`）: `fresh rc=0` ／ `code-facts: committed == fresh (except header)`＝コミット済みの `code-facts.md` は最新である。ナビの 11 行すべてに `labelKey: "header.nav.*"` が入っている。
- 分母の内訳: `find cmd/tacpendium internal/api … | grep` で 20 ファイル、計 94 行。そこから `internal/api/static/handler.go:41 e.GET("/*", h.serve)` を名指しで除いて 93。§4 の表の行数は 93 で一致する。
- **破壊確認**（抽出から `cmd/tacpendium/routes.go` を外したコピー）:
  ```
  broken rc=1
  ❌ 部分的な取りこぼしの疑い: §4 Go ルート↔ハンドラ の抽出 92 件 < 源泉の独立計数 93 件
  old-style denominator (routes.go files only): 92
  ```
  旧い分母（`routes.go` 群だけ）は 92 になって抽出と一緒に減るので、この取りこぼしは見えなかった。新しい分母では赤になる。

### 2-8. #2 ・#5 ・#6

```
scripts/check-code-doc-refs.sh rc=0   結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。…)
scripts/check-public-snapshot.sh rc=0 結果: 違反なし
scripts/check-doc-refs.sh rc=0
scripts/app-build-supplychain-check.sh --self-test rc=0   self-test: 10 passed / 0 failed
```
- #6: `docs/design/06-validation.md:54-56` に `VAL-C17` ・`VAL-C18` ・`VAL-C19` の行がある。
- #5: `git ls-files | grep -c comboauction` は 0。`.gitignore` の行は残っている（10 行目 ・124 行目）。
- #2: `vuln-exclusions.tsv` を読むのは `app-build-supplychain-check.sh` と `check-doc-refs.sh` の 2 本で、どちらも緑。`pnpm audit` はこのレビューでは回していない（ネットワークが要る。完了報告の出力に頼る）。`rules-dependency-policy.md:89` に残る vfj7 の記述は「初期の 5 行（2026-10-12）」という歴史の記述なので、失効ではない。

### 2-9. `check-*.sh` の全数（HEAD＝`b8c89c0`）

`check-release-version.sh` だけは `--self-test` で回した。0 以外で終わったのは次の 3 本:
```
NONZERO scripts/check-progress-log-index.sh rc=1   ← 低-5(範囲外の完了報告の下書きに索引の行が無い)
NONZERO scripts/check-release-archive.sh rc=2      ← ERROR: dist/release が在りません(環境。束 7 と無関係)
NONZERO scripts/check-release-extraneous.sh rc=2   ← 同上
```
`check-artifact-integrity.sh` は rc=0 で、`OK  git-switch-guard.sh の自己検査が通る` ・`OK  pre-push-guard.sh の自己検査が通る` ・`OK  check-actions-sha-pin.sh の自己検査が通る` を含む。

### 2-10. 作業木

レビューの最後に `git status --short` を打ち、出力が空であることを確かめた。

---

## 3. 総合判定

**合格（高 0 ・中 1 ・低 5）。** 11 件はいずれも仕様を満たす。とくに #3 について:
- 許す形（FORM_RE）は 1 字も変わっていない。
- 新しい対象の取り方は旧の上位集合であり、旧で拾った形を落とすことは無い。
- 大域オプション ・引用 ・複数行の穴が塞がったことを、差分試験で確かめた。

**中-1** は旧実装から引き継いだ fail-open の穴で、束 7 の回帰ではない。ただし 3 本のゲートに共通し、束 7 の「複数行は止める」を長い入力で無効にする。直しは小さい（here-string か `[[ =~ ]]`）。本束で直すか、followup の原稿にするかは取り込みの手番で判断してほしい。低-1〜低-5 は記述 ・端のケース ・手番の残りである。
