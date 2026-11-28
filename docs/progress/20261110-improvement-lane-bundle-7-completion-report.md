# 改善レーン 束 7 完了報告（`scripts/` ・runbook の小物＝観測 ・vuln の除外 ・ガード ・検査の穴 ・code-facts の生成器）

| 項目 | 内容 |
|------|------|
| 投入プロンプト | `docs/handover/session-prompts/20261110-improvement-lane-bundle-7.md` 1.0.0（`D-1312`） |
| 着手日 | 2026-11-10 |
| 起点 | `94ad3ab`（main。PR #460＝設計卓のブランチのマージを含む。`grep -n 'D-1312' docs/process/parallel-board.md` は 3 行＝届いていることを確かめた。着手時の `check-artifact-integrity.sh` は「違反なし」） |
| 作業ブランチ | `claude/loving-shannon-813itk`（★セッションの開始時から `claude/` ブランチの上にいた＝`git status -sb` の先頭が `## claude/loving-shannon-813itk`。投入プロンプトの「`main` ・detached なら `git switch -c claude/improvement-lane-bundle-7`」の条件に当たらないため、`switch` は打っていない。push 先もこのブランチ） |
| 実行環境 | クラウド（Claude Code on the web ・auto mode ・Go 1.26.10 ・pnpm 10.34.8 ・shallow クローン＝`.git/shallow` 23 本） |
| 追跡 | followup `observe-scale-scan-improvements` ・`vuln-exclusions-vfj7-withdrawn` ・`pre-push-guard-no-self-test` ・`git-integrate-guard-env-override-in-hook-path` ・`code-doc-refs-allow-stale-val-c17-c18-c19` ・`public-snapshot-comboauction-gitlink`（残り）・`actions-sha-pin-check-script` ・`ui-japanese-literals-txt-blindspot` ・`preset-surfaces-watch-variable-names` ・`code-facts-nav-labelkey-column-empty` ・`code-facts-route-count-denominator-and-static` |

> 武装していない。`docs/process/parallel-board.md` ・`docs/handover/followup-backlog.md` ・`docs/design/` ・`internal/` ・`cmd/` ・`migrations/` ・`web/src` の prod ・`go.mod` ・`web/package.json` は 0 行（§6）。`web/src` はテスト 1 本（#9）だけ。新しい道具 ・新しい依存は入れていない（#9 は既存の devDependency `typescript` 5.9.3 を使う）。番号は振っていない。

---

## 0. Plan の承認（引用）

Plan Mode で計画（`/root/.claude/plans/keen-toasting-frost.md`）を示し、ExitPlanMode で承認を求めた。計画の末尾の「承認で決めてほしいこと」を逐語で引く：

> 1. **#3**: 上の表のとおり（許す形は不変・大域オプション ・引用符 ・複数行を新たに止める・誤検出の増加を許容）でよいか。
> 2. **#4**: `unset` の 1 行でよいか。
> 3. **#7**: `pr-checks.yml` の go-vet-build の job に 1 step を足すか（推奨＝足す）／ 足さない（手元 ・観測のループだけ）。

**回答＝計画をそのまま承認（2026-11-10。「User has approved your plan」）。** 3 点に個別の回答は無かったため、**計画の推奨どおり**＝(1) 表のとおり (2) `unset` の 1 行 (3) **CI に 1 step 足す**、と読んで進めた（推測：計画の承認は推奨の採用を含むと仮定した。違えば #7 の step は 1 か所 5 行を外すだけで戻せる）。#3 の許す形 ・止める形の表は §3 に最終の形で載せる。

---

## 1. 一覧

| # | followup | 結果 |
|---|---|---|
| #1 | `observe-scale-scan-improvements` | 差の群を tree の差で取る（祖先でないとき）・`code_net_nojson` ・shallow root を分類から分ける ・`check-release-version.sh` は `--self-test` で呼ぶ ・ランブック 4 か所。**既存のキーは全一致**（§2） |
| #2 | `vuln-exclusions-vfj7-withdrawn` | 行を外した。検査の総合判定は外す前と同じ（CAUTION＝govulncheck のネットワーク不達。前から）・差は「一覧に在るが出ていない」の 1 行が消えただけ |
| #3 | `pre-push-guard-no-self-test` | 対象の取り方を `git-switch-guard.sh` と同じに ・複数行を止める ・`--self-test`（通す 12 ／ 塞ぐ 41 → レビュー 中-1 の後 43）。**許す形の正規表現は旧と同じ**。新旧比較で旧の通る 12 ・止まる 25 は不変、旧で通った穴 16 を新たに止める |
| #4 | `git-integrate-guard-env-override-in-hook-path` | 本体の経路で `unset GIG_BRANCH GIG_MERGE_HEAD`。自己検査 11 ／ 20 のまま |
| #5 | `public-snapshot-comboauction-gitlink`（残り） | DENY の行を消した。検査は緑（除外 17 件のまま）。`.gitignore` の行は残した |
| #6 | `code-doc-refs-allow-stale-val-c17-c18-c19` | `DES-006` に 3 行在ることを確かめて ALLOW から外した。`--dump` の前後の差 0 |
| #7 | `actions-sha-pin-check-script` | `scripts/check-actions-sha-pin.sh` を新設（固定済み 35 ／ 形の外 0 ／ ローカル 1）・`pr-checks.yml` に 1 step ・`rules-machine-checks.md` 1.9.0 |
| #8 | `ui-japanese-literals-txt-blindspot` | `web/src` の `.txt` を許可の表（intake の 3 本）と照らす。床 0 ／ 印 43 は不変 |
| #9 | `preset-surfaces-watch-variable-names` | 変数名の正規表現をやめ、TypeScript の型検査器で `interface Preset` の `name` を読む箇所を拾う（テスト 1 本だけ） |
| #10 | `code-facts-nav-labelkey-column-empty` | `labelKey` も拾う ・列名「label / labelKey」。再生成で Header の 11 行に値が入った |
| #11 | `code-facts-route-count-denominator-and-static` | 分母をファイルを決めずに数え、静的配信 `GET /*` を名指しで除く（93 対 93）・§4 に対象外の 1 行 |

---

## 2. #1 観測のスクリプトとランブック

**`scripts/observe-scale-scan.sh`**

1. §2-10: `pace_window=partial`（前回基準が祖先ではなく shallow の境界へ落ちた）かつ `prev_exists=1` のとき、**差の群**（`code_net` ・`code_net_migrations` ・`docs_net` ・`completion_reports_new` ・`review_reports_new`）だけ `git diff --numstat <前回基準> HEAD`（tree の差）で取る。コミット数 ・著者 ・分類は部分窓のまま。どちらで取ったかを新しいキー `pace_net_window`（`full` ／ `tree` ／ `partial`）・`pace_net_from` で出す。★`git diff A..B` と `git diff A B` は同じなので、祖先のときの値は変わらない。
2. 新しいキー `code_net_nojson`（同じパス指定の numstat から `$3 ~ /\.json$/` を除く）。
3. shallow root（`git rev-parse --git-path shallow` の commit）は分類で「shallow-root(除外)」の別の行に出す ・`pace_shallow_roots_in_range` を出す。§2-7 は `check-release-version.sh` を `--self-test` で呼ぶ（引数なしの exit 2 を「赤」と数えない＝ランブック E-1）。
4. **既存のキーの名前は 1 つも変えていない**（足したのは 4 キー）。

**`docs/audits/scale-health-runbook.md`**＝冒頭の注記（`check-doc-inventory.sh` の `SCAN_DIRS` は今 `docs/audits` ・`docs/legal` ・`docs/release-notes` を含む＝`scripts/check-doc-inventory.sh:46` を実査）／ A-3 を参照する 4 か所に「`M-221` 以降は分類列が在る（F-3）」／ §2-5 の `for d in …` に `legal` ・`release-notes` ／ F 群の冒頭にスクリプトへ取り込んだことの注記 ／ 冒頭の表に「改訂」の行。

**確かめ**（直す前のスクリプト＝`git show HEAD:scripts/observe-scale-scan.sh` と直した後を、`OBSERVE_SKIP_GOTEST=1 OBSERVE_SKIP_RELEASE=1` で同じ基準に対して回し、COUNTS を `diff`）。祖先でない基準は `git commit-tree "HEAD~5^{tree}" -p HEAD~6` で作った参照なしのコミット `a8d17e6`（ref は作っていない）。

```
=== 基準 anc (46e5654)              ← HEAD~40。祖先
93c93
< checks_nonzero=3
---
> checks_nonzero=2
95a96,97
> pace_net_window=full
> pace_net_from=46e5654
98a101
> code_net_nojson=13483
102a106
> pace_shallow_roots_in_range=0
=== 基準 nonanc (a8d17e6dd0775242e81c244e6ad72a1603ad25ad)   ← 祖先ではない
93c93
< checks_nonzero=3
---
> checks_nonzero=2
95a96,97
> pace_net_window=tree
> pace_net_from=a8d17e6dd0775242e81c244e6ad72a1603ad25ad
98c100,101
< code_net=246370
---
> code_net=339
> code_net_nojson=339
100,102c103,106
< docs_net=34267
< completion_reports_new=27
< review_reports_new=26
---
> docs_net=4
> completion_reports_new=0
> review_reports_new=0
> pace_shallow_roots_in_range=10
```

- **祖先の基準では既存のキーが全一致**（差は新しいキー 4 つと `checks_nonzero` だけ）。`checks_nonzero` 3 → 2 は `check-release-version.sh` の引数なしの exit 2 が消えた分（残る 2 は `check-release-archive.sh` ・`check-release-extraneous.sh`＝`OBSERVE_SKIP_RELEASE=1` で `dist/release` が無いため。前から同じ）。**⇒ この 1 キーは値の意味が直った**（系列へ置くときは「直した回から」と注記が要る＝§9-2）。
- **祖先でない基準では差の群が tree の差に変わった。** `a8d17e6` の tree は `HEAD~5` の tree なので差は小さい（独立に `git diff --numstat HEAD~5 HEAD -- '*.md'` を数えると 4＝`docs_net=4` と一致）。旧の値（246,370 等）は shallow の境界 `ab891f2` からの部分窓だった。
- 分類の出力（祖先でない基準・部分窓 `ab891f2..HEAD`）：直す前「86 code / 187 docs / 71 merge / **31 other**」→ 後「86 code / 187 docs / 71 merge / **21 other** / **10 shallow-root(除外)**」。

---

## 3. #3 `pre-push-guard.sh`（★フック ・開発者承認）

- 構成を `git-switch-guard.sh` に揃えた（`in_scope` ・`decide` ・`self_test` ・本体）。対象＝**引用符 ・バックスラッシュを剥がした後に、語の `git` と語の `push` の両方**（語の境界は英数字 ・`_` ・`-`。`pre-push-guard.sh` というファイル名は拾わない）。
- **許す形の正規表現 `FORM_RE` は旧実装の行と 1 字も変えていない**（`^[[:space:]]*git[[:space:]]+push[[:space:]]+origin[[:space:]]+claude/[A-Za-z0-9._-][A-Za-z0-9._/-]*[[:space:]]*$`）。加えて **1 行であること**。
- **実査で見つけた旧実装の穴**＝複数行のコマンドは、`grep` が行ごとに当たるため、1 行目が許可形なら 2 行目以降（`git push origin main` ・`rm -rf build`）が素通りした。

**新旧比較**（`--self-test` の全 53 ケースを、旧フック＝`git show 94ad3ab:.claude/hooks/pre-push-guard.sh` には JSON の入力で、新フックには `decide` で与えた）：

```
     16 CHANGED 旧=allow 新=block
     12 same 旧=allow 新=allow
     25 same 旧=block 新=block
```

| 区分 | ケース（`--self-test` の [A]〜[D]） | 旧 | 新 |
|---|---|---|---|
| [A] 許す形 | `git push origin claude/x` ・`claude/loving-shannon-813itk` ・前後の空白 ・`git  push  origin  claude/a.b/c-1` ・`claude/A_B` ・`claude/-x`（6） | 通る | **通る** |
| [B] 止める形（旧でも止まる） | `git push` ・`origin main` ・`master` ・`HEAD:main` ・`claude/x:main` ・`HEAD:claude/x` ・`-u` ・`--force`（前 ・後）・`-f` ・`+claude/x` ・宛先 2 つ ・`upstream` ・`feature/x` ・`claude/` ・`--all` ・`--tags` ・`--delete` ・`&&` ・`;` ・`\|` ・`2>&1` ・`$(whoami)` ・`cd … &&`（25） | 止まる | **止まる** |
| [C] 止める形（★旧では通った＝塞いだ穴） | `git -C /tmp push …`（2）・`git -c core.x=1 push …` ・`git --no-pager push …` ・`"git" push` ・`'git' push` ・`\git push` ・`/usr/bin/git push` ・`git "push"` ・`git p\ush` ・`bash -c "git push origin main"` ・`git -c alias.p=push p …` ・`echo push … \| xargs git` ・`echo $(git push origin main)` ・**複数行 2**（16） | 通る | **止まる** |
| [D] 対象外 | `git status` ・`git log --oneline -3` ・`bash .claude/hooks/pre-push-guard.sh --self-test` ・`git add .claude/hooks/pre-push-guard.sh` ・`grep -rn push docs/` ・`git commit -F /tmp/msg.txt`（6） | 通る | 通る |
| ★既知の誤検出（増えた） | 語の `git` と `push` を両方含むが push ではないもの（コミットメッセージ ・`git log --grep push` 等） | 通る | 止まる |

- **★本セッションで実際に誤検出を踏んだ**——新フックがコミットされる前から作業ツリーのファイルとして効き、確かめの Bash（コマンドの本文に `git` と `push` を含む）が止められた。⇒ 確かめはスクリプトファイルに書いて `bash <file>` で回した（`remote-ops.md` §6.1.1 の対処と同じ）。同じく `git-switch-guard.sh` も、`git` と `switch` の語を本文に含む Python の heredoc を 1 回止めた（既知の誤検出。ファイルに書いて回した）。
- 実フックの経路（JSON の入力）：`git push origin claude/loving-shannon-813itk` → rc=0 ／ `git -C . push origin main` → rc=2 ／ `git status` → rc=0。
- 付随：`scripts/check-artifact-integrity.sh` の自己検査の走査対象に `pre-push-guard.sh` と **`git-switch-guard.sh`（束 6 で `--self-test` を持ったが走査対象から漏れていた）** を足した（検査 30 → 33 件＝新検査 #7 を含む）。`docs/process/remote-ops.md` v1.8.1（§6 の表の「既知の穴」を「束 7 で塞いだ」へ ・§6.1.1 の「やってはいけない push の形」に 1 行 ・switch の行の参照の文言）。`git-switch-guard.sh` は注記の 1 行だけ（判定は不変・自己検査 12 ／ 65 のまま）。`.claude/settings.json` ・`.codex/hooks.json` は同じスクリプトを呼ぶだけなので変えていない。

## 4. #4 `git-integrate-guard.sh`

本体の経路（`--self-test` の分岐の後・判定の前）に `unset GIG_BRANCH GIG_MERGE_HEAD`（`git-switch-guard.sh` と同じ位置 ・形）。判定は変えていない。

```
自己検査: 合格(通すべき 11 件・塞ぐべき 20 件の判定が期待どおり)
GIG_BRANCH='' rc=0          ← 新・本体（実ブランチ claude/… で判定）
GIG_BRANCH='main' rc=0      ← 新・本体（環境変数は効かない）
git-integrate-guard: ブロックしました。現在のブランチが main です。…
before GIG_BRANCH=main rc=2 ← 旧・本体（環境変数が効いていた）
```

## 5. #2 ・#5 ・#6 ・#7 ・#8 ・#9 ・#10 ・#11

### #2 `GHSA-vfj7-8cjw-p6xm`

`vuln-exclusions.tsv` を読むのは `scripts/app-build-supplychain-check.sh` だけ（`grep -ln 'vuln-exclusions.tsv' scripts/* .github/workflows/* Makefile` の実査。`check-doc-refs.sh` はコメントで名を挙げるだけ）。外す前と後の出力の差（逐語）：

```
3c3
<   除外の一覧: scripts/vuln-exclusions.tsv (4 件)
---
>   除外の一覧: scripts/vuln-exclusions.tsv (3 件)
23d22
<   一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
```

- 総合判定は前後とも **CAUTION**（exit 0）。理由は govulncheck が `vuln.go.dev` に届かない（`Forbidden`＝このクラウドの網の方針。前から）。`pnpm audit` の節は前後とも「除外の一覧に無いもの: critical=0 high=0 moderate=0 low=0」。`--self-test` は `10 passed / 0 failed`。
- `cd web && pnpm audit` 単体は **3 moderate（`GHSA-337j` ・`GHSA-rj75` ・`GHSA-wrjc`＝すべて除外の一覧で容認済み）で exit 1**。`pnpm audit` は除外の一覧を読まないので、行を外す前から同じ（vfj7 は出ていない）。⇒ 「赤になったら止める」には当たらないと判断した。
- `SECURITY.md` §3 の表の vfj7 の行は触っていない（公開文書。`public-release-runbook.md` の手順ではリリースのサブの判断）＝§9-1。

### #5 manifest の DENY の行

`git ls-files | grep -c comboauction` = 0。行を消した後：`母数 4547 件 / 公開 4530 件 / 除外 17 件` → `結果: 違反なし`（除外の数は前と同じ＝その行は 0 件に当たっていた）。自己検査「合格(陽性は赤・陰性は緑)」。`.gitignore` の行は残した（`:10` と `:124` に同じ行が 2 つ在る＝§9-3）。

### #6 ALLOW の 3 行

```
54:| **VAL-C17** | **【2026-10-17・`CHANGE-270`・`M43-10` as-built】** …
55:| **VAL-C18** | **【2026-10-17・`CHANGE-270`・`M43-10` as-built】** …
56:| **VAL-C19** | **【2026-11-02・`CHANGE-287`・`M43-16` as-built】** …
```

外した後：`| VAL | 1511 (697 / 814) | 1489 | 22 | 0 | 0 |`（前と同じ行）・`ALLOW 表 9 件` → `6 件` ・`--dump` の前後の `diff` は差 0（`DUMP-SAME`）。

### #7 `scripts/check-actions-sha-pin.sh`（新設）

- 形＝`uses: <owner>/<repo>[/<path>]@<40 桁の小文字の 16 進>[引用符] # v<版>`。`./` は対象外として数える。コメントの行 ・`run:` の中の文字列は見ない。`docker://` ・タグ ・ブランチ ・短い SHA ・コメントなし ・版でないコメント ・大文字の SHA は赤。
- 実物：`対象範囲: .github/workflows の 5 本` ／ `外部の参照: 固定済み 35 行 / 形の外 0 行 ／ ローカルの参照(対象外) 1 行`（`grep -c 'uses:'` の 36 行と一致）。
- **CI**＝`pr-checks.yml` の go vet + go build の job の `check-go-test-count1.sh` の次に 1 step（docs だけの PR でも回る。grep だけ）。YAML として読めることを `python3 -c "import yaml…"` で確かめた。
- `docs/process/rules-machine-checks.md` 1.9.0 に行を足した。`check-artifact-integrity.sh` は新検査の自己検査を拾った（「OK  check-actions-sha-pin.sh の自己検査が通る」）。

### #8 `.txt`

`TXT_ALLOW`（3 本・理由つき）を足し、`git ls-files 'web/src/**/*.txt' 'web/src/*.txt'` の各ファイルを同じ `JA` の範囲で見る。表に無い `.txt` に日本語があれば赤 ・表に在るのにファイルが無ければ注（赤にしない）。前後の出力：

```
（前）対象範囲: web/src のテスト以外の *.ts / *.tsx 494 本
      現在 0 行 / ベースライン 0 行(印 i18n-allow で除いた行: 43)
      結果: 違反なし
（後）対象範囲: web/src のテスト以外の *.ts / *.tsx 494 本
      現在 0 行 / ベースライン 0 行(印 i18n-allow で除いた行: 43)
      .txt: 3 本(表で許した日本語 3 本 / 表に無いのに日本語 0 本)
      結果: 違反なし
```

**床は不変**（`BASELINE=0` ・`ALLOW_BASELINE=43`）。自己検査に陽性 ・陰性を 1 件足した。`rules-machine-checks.md` の行に `.txt` の扱いを 1 文。

### #9 `displayName.surfaces.test.ts`（テスト 1 本だけ）

- `web/tsconfig.json` から `ts.createProgram` を作り、`web/src` のテスト以外の全ファイルで、`x.name` ・`x?.name` ・`x["name"]` ・分割代入 `{ name }` のうち **プロパティの記号の宣言が `features/preset/types.ts` の `interface Preset` の `name`** であるものを拾う（`Pick<Preset, "name">` も同じ宣言に辿れる）。除外＝`presetDisplayName(` の引数 ・`displayName.ts` ・`preset-name-raw:` の印の行。旧の拾い方の 2 テスト（面の全数 ・理由の表）は残した。
- 陽性対照を 2 つ持つ：(a) 合成の 1 ファイル（`item.name` ・`picked.name`〔`Pick`〕・`item?.["name"]` ・`{ name } = item`）で 4 件拾う ／ (b) 印を無視すれば実物の `PresetEditPage.tsx` の 2 行を拾う。
- 実測：`Tests  20 passed (20)` ・`Duration  4.12s`。`pnpm exec tsc --noEmit -p tsconfig.json` は exit 0。import 順の床は `現在 97 ファイル / ベースライン 98` のまま。
- ★`// @vitest-environment node` は使えなかった（`setupFiles` の `src/test/setup-language.ts` が `window` を要る＝`ReferenceError: window is not defined`）。jsdom のまま回る。

### #10 ・#11 code-facts

- `emit_nav` の awk が `labelKey:[[:space:]]*"[^"]+"` を先に拾い、無ければ `label:`。列名「label / labelKey」。
- `need_count` の §4 の分母＝`find cmd/tacpendium internal/api -name '*.go' ! -name '*_test.go'` から `^[[:space:]]*[a-z]+\.(GET|POST|PUT|PATCH|DELETE)\(` を数え、`internal/api/static/handler.go` の `e.GET("/*",` を名指しで除く（94 → **93**＝抽出 93 と一致）。★`[a-z]+\.` は計画の `e.` ・`g.` を含む上位集合で、今は `[eg]\.` と同じ 94（旧い分母と同じ書き方を残した）。§4 の見出しの下に「静的配信 `GET /*`（`internal/api/static/handler.go`。SPA とアセットの配信）は対象外（API のルートではない）。」の 1 行を出す。
- 再生成（`bash scripts/generate-code-facts.sh` → `✅ 生成しました`）の差は **ナビの列名 1 行 ・Header の 11 行（`labelKey: "header.nav.combos"` 等）・§4 の注記 1 行 ・生成の日付の行**だけ（`15 insertions(+), 13 deletions(-)`）。`check-derived-docs.sh` は `0 / 1486 件 ✅ 最新`。

---

## 6. `git diff --stat`（起点 `94ad3ab` から ・レビューの取り込みの後 ・本報告 ・レビュー報告 ・progress-log を除く）

```
 .claude/hooks/git-integrate-guard.sh               |  24 ++--
 .claude/hooks/git-switch-guard.sh                  |  14 +-
 .claude/hooks/pre-push-guard.sh                    | 151 +++++++++++++++++++--
 .github/workflows/pr-checks.yml                    |   5 +
 docs/audits/scale-health-runbook.md                |  15 +-
 docs/handover/code-facts.md                        |  28 ++--
 docs/process/remote-ops.md                         |  13 +-
 docs/process/rules-machine-checks.md               |   5 +-
 scripts/check-actions-sha-pin.sh                   | 143 +++++++++++++++++++
 scripts/check-artifact-integrity.sh                |   4 +
 scripts/check-code-doc-refs.sh                     |   3 -
 scripts/check-ui-japanese-literals.sh              |  84 +++++++++++-
 scripts/generate-code-facts.sh                     |  17 ++-
 scripts/observe-scale-scan.sh                      |  42 +++++-
 scripts/public-snapshot-manifest.txt               |   1 -
 scripts/vuln-exclusions.tsv                        |   1 -
 .../features/preset/displayName.surfaces.test.ts   | 129 ++++++++++++++++--
 17 files changed, 601 insertions(+), 78 deletions(-)
```

0 行であるべきもの（`git diff --numstat 94ad3ab..HEAD -- <path> | wc -l`）：`docs/process/parallel-board.md` 0 ・`docs/handover/followup-backlog.md` 0 ・`docs/design` 0 ・`internal` 0 ・`cmd` 0 ・`migrations` 0 ・`go.mod` 0 ・`web/package.json` 0。`web/src` は `displayName.surfaces.test.ts` の 1 本だけ（121 / 8）。`.claude/settings.json` ・`.codex/` も 0 行。

---

## 7. テスト

### 7.1 常設の検査（`check-artifact-integrity.sh` を最初に ・全数）

直す前（`94ad3ab`）と後で、`scripts/check-*.sh` を全数回した。exit が 0 でないのは前後とも同じ 3 本＝`check-release-archive.sh` ・`check-release-extraneous.sh`（`ERROR: dist/release が在りません`）・`check-release-version.sh`（引数なしでは使い方を出す）。**どれも本束の前から同じで、配布物を作っていない環境のため。**

床 ・ベースラインの前後（行の比較。差が出たのはこの 3 か所だけ）：

| 検査 | 前 | 後 | 理由 |
|---|---|---|---|
| `check-artifact-integrity.sh` | 検査 30 件 | 検査 33 件 | 新検査 #7 ・`pre-push-guard.sh` ・`git-switch-guard.sh` |
| `check-code-doc-refs.sh` | ALLOW 表 9 件 | 6 件 | #6。種類ごとの件数 ・ベースラインは不変 |
| `check-public-snapshot.sh` | 母数 4547 / 公開 4530 / 除外 17 | 4548 / 4531 / 17 | 新しい `scripts/check-actions-sha-pin.sh` |

変わらなかった床：`check-import-order.sh` 97 / 98 ・`check-md-emphasis.sh` 48 / 49 ・`check-enum-sync.sh` 23 / 23 ・`check-ui-japanese-literals.sh` 0 / 0（印 43）・`check-instruction-format.sh` 0 / 0。新しい `check-actions-sha-pin.sh` は exit 0。

フックの自己検査：

```
（レビューの取り込みの前）
pre-push-guard         自己検査: 合格(通すべき 12 件・塞ぐべき 41 件の判定が期待どおり)
git-integrate-guard    自己検査: 合格(通すべき 11 件・塞ぐべき 20 件の判定が期待どおり)
git-switch-guard       自己検査: 合格(通すべき 12 件・塞ぐべき 65 件の判定が期待どおり)
design-desk-guard      自己検査: 合格(通すべき 12 件・塞ぐべき 17 件の判定が期待どおり)
（レビューの取り込みの後＝§8。長い入力のケースを足した）
pre-push-guard         自己検査: 合格(通すべき 12 件・塞ぐべき 43 件の判定が期待どおり)
git-integrate-guard    自己検査: 合格(通すべき 11 件・塞ぐべき 21 件の判定が期待どおり)
git-switch-guard       自己検査: 合格(通すべき 12 件・塞ぐべき 66 件の判定が期待どおり)
design-desk-guard      自己検査: 合格(通すべき 12 件・塞ぐべき 17 件の判定が期待どおり)
```

### 7.2 段 (ii)

前処理：`cd web && pnpm install --frozen-lockfile` → `Already up to date` ・`Done in 1.1s using pnpm v10.34.8`。

- `go test -count=1 ./...` → `go test rc=0`（`ok` 72 行 ・`FAIL` 0）
- `go test -count=1 -tags=debug ./...` → `go test debug rc=0`（`ok` 73 行 ・`FAIL` 0）
- `cd web && pnpm test --run` → `pnpm test rc=0` ・`Test Files  308 passed (308)` ・`Tests  4488 passed (4488)`（1 回目はセッションの作業プロセスの再起動で exit 137 となり途中で落ちた。再起動の後に回し直した 2 回目の結果）

E2E は回していない（本束は画面 ・prod のコードに触らない。`web/src` の変更はテスト 1 本だけで、E2E の spec ・画面の振る舞いに関わらない）。

### 7.3 破壊確認（判定を 1 か所緩める ／ 陽性対照）

使い捨てのスクリプト（scratchpad）で回した。逐語の要点：

```
===== #3 pre-push-guard: 複数行の判定を外したコピーで --self-test
NG  期待=block  実際=allow  git push origin claude/x⏎git push origin main
NG  期待=block  実際=allow  git push origin claude/x⏎rm -rf build
自己検査: **不合格**
rc=1
-- 語の判定を旧の形(git の直後に push)へ戻したコピー
NG  期待=block  実際=allow  git -C /tmp push origin main
…（[C] の 14 件が NG）
自己検査: **不合格**
rc=1
===== #7 actions-sha-pin: 実物の pr-checks.yml の 1 行をタグの参照へ
外部の参照: 固定済み 34 行 / 形の外 1 行 ／ ローカルの参照(対象外) 1 行
NG  .github/workflows/pr-checks.yml:147:       - uses: actions/checkout@v7.0.1
結果: 違反あり
rc=1
結果: 違反なし                         ← 戻した後
-- 判定を緩めたコピー(40 桁 → 7〜40 桁)で --self-test
NG  陽性対照(短い SHA)が赤にならない
自己検査: 不合格
rc=1
===== #8 ui-japanese-literals: 許可の表から 1 本外したコピーで実物を検査
.txt: 3 本(表で許した日本語 2 本 / 表に無いのに日本語 1 本)
NG  表に無い .txt に日本語: web/src/features/intake/prompt-body.ja.txt
結果: 違反あり
rc=1
-- .txt の判定を外したコピー(TXT_NG を数えない)で --self-test
NG  .txt の判定が違う: 'TXT_OK moved.txt TXT_ALLOWED allowed.txt TXT_OK en.txt '
自己検査: 不合格
rc=1
===== #9 displayName.surfaces: PresetSwitcher を別名で直描き
43:              {((item) => item.name)(p)}{presetDisplayName(p, t)}
     × web/src のどこでもプリセットの name を直に読まない(presetDisplayName を通す) 160ms
AssertionError: expected [ Array(1) ] to deeply equal []
+   "features/combo/components/PresetSwitcher.tsx:43 item.name",
      Tests  1 failed | 19 passed (20)
      Tests  20 passed (20)          ← 戻した後
===== #11 code-facts §4: 抽出が読まないファイルへ登録を 1 本置く
-- 旧い分母
✅ 生成しました: …/break/cf-old.md (2026-11-10, commit e4fe840)
rc=0
-- 新しい分母
❌ 部分的な取りこぼしの疑い: §4 Go ルート↔ハンドラ の抽出 93 件 < 源泉の独立計数 94 件(手編集で取り繕わず原因を調査してください)
rc=1
-- 消した後の新しい分母
✅ 生成しました: …/break/cf-new.md (2026-11-10, commit e4fe840)
rc=0
===== 後片付けの確認
（git status --short の出力は空）
```

- 赤はどれも判定の結果（`NG` ・`AssertionError` ・`❌ 部分的な取りこぼし`）であり、構文の誤り ・`build failed` ではない（#3 のコピーは `bash -n` で syntax-ok を確かめた）。
- **#11 は「今回の型の取りこぼし」が見えるようになった証拠**——抽出が読まないファイル（`internal/api/zz_tmp_route.go`）に登録を 1 本置くと、**旧い分母は緑のまま**（抽出と一緒に数えないため）、**新しい分母は赤**。生成器のコピーは出力先を scratchpad へ替えたもので、`docs/handover/code-facts.md` は書き換えていない。
- 実物を一時に変えたもの（`pr-checks.yml` ・`PresetSwitcher.tsx` ・`internal/api/zz_tmp_route.go`）は退避から戻し ／ 消し、最後の `git status --short` は空。

---

## 8. レビューと最終の状態

独立したレビュー（fresh の subagent ・コードを変えない ・対象 `94ad3ab..e4fe840`）を 1 回通した＝`docs/progress/20261110-improvement-lane-bundle-7-review.md`。**判定＝合格（高 0 ・中 1 ・低 5）。11 件とも仕様を満たす。** #3 の許す形の正規表現が旧と 1 字も違わないこと ・新旧 26 入力の比較で「旧で通り新で止まる」のは塞いだ穴だけであること ・`check-artifact-integrity.sh` がフックの自己検査を本当に回すこと（壊すと赤）は、レビュアーが独立に確かめた。

| ID | 内容 | 取り込み |
|---|---|---|
| 中-1 | **push ・switch ・取り込みのフックの対象の判定が `printf … \| grep -q`（`pipefail` の下）。** 1 行目が危ない形で、その後に約 64KB を超える行が続くと、`grep -q` が早く終わって書き手が SIGPIPE で落ち、「対象外」と読んで通す。複数行を止める判定も素通りする。**旧実装からの穴**（退行ではない） | **採用。** 3 本のフックの `printf '%s' "$x" \| grep -q…` をすべて `grep -q… <<<"$x"` へ機械的に置き換えた（push 3 か所 ・switch 3 か所 ・取り込み 6 か所。行ごとの一致は同じ）。自己検査に長い入力のケースを足した（push 2 ・switch 1 ・取り込み 1）。旧（HEAD）と新を JSON の入力で比べた逐語：<br>`pre-push-guard  git push origin main  旧 rc=0 新 rc=2` ／ `pre-push-guard  git -C /tmp push origin main  旧 rc=0 新 rc=2` ／ `git-switch-guard  git switch main  旧 rc=0 新 rc=2` ／ `git-integrate-guard  git merge origin/claude/other-lane  旧 rc=0 新 rc=2`。破壊確認＝push の判定をパイプの形へ戻したコピーで、長い入力の 2 ケースが `NG  期待=block  実際=allow` ・`自己検査: **不合格**` ・rc=1。**★`design-desk-guard.sh` にも同じ形が在る**（本束の対象外のフック＝§9-5） |
| 低-1 | `check-ui-japanese-literals.sh` の `.txt` で、UTF-8 でないファイル（Shift_JIS）が `OSError` で捕まらず緑になる | **採用。** `UnicodeDecodeError` も「読めない」＝実行エラー（exit 2）に。自己検査に対照（`陽性対照(UTF-8 でない .txt) → 実行エラー(緑にしない)`） |
| 低-2 | `git-switch-guard.sh:31` ・`remote-ops.md:213` が「`pre-push-guard.sh` より広い」のまま | **採用。** 「`git-integrate-guard.sh` より広い（`pre-push-guard.sh` は束 7 から同じ取り方）」へ |
| 低-3 | `observe-scale-scan.sh` の tree の差は、shallow のときだけ効く。shallow でない履歴で前回基準が祖先でないと `pace_window=none` で差の群も出ない | **採用。** 差の群を関数にまとめ、`prev_exists=1` かつ祖先でないなら shallow かどうかに依らず tree の差で出す（コミットの群は部分窓が無ければ出さない）。★このクローンは shallow なので「shallow でない ・祖先でない」の組は実測できていない（`git clone` は deny）。出力の順と既存のキーは前回の比較と同じ形（下） |
| 低-4 | `code_net_nojson` が rename の行（`{a.json => b.json}`）・空白を含むパスを JSON と見ない | **採用。** `awk -F'\t'`（numstat はタブ区切り）＋ `\.json\}?$` |
| 低-5 | 索引の行が無く `check-progress-log-index.sh` が赤（下書きの時点） | **採用。** `progress-log.md` に索引の行を足した |

レビューの取り込みの後に #1 の比較を回し直した（基準の祖先側は HEAD が進んだため `HEAD~40`＝`05e365c`）。形は §2 と同じ＝祖先の基準では既存のキーが全一致で新しいキー 4 つだけ増え、祖先でない基準では差の群が tree の差へ。`checks_nonzero` は前後とも 1 増えていた（4 → 3）＝その時点で下書きの完了報告に索引の行が無く `check-progress-log-index.sh` が赤だったため（新旧で同じ）。

取り込みの後の検査は §7.1 の後段のとおり（フックの自己検査 4 本とも合格 ・`check-artifact-integrity.sh` 「違反なし」）。`go test` ・Vitest は、取り込みで変えたのがフック ・`scripts/` だけ（Go ・`web/src` は不変）のため回し直していない。

---

## 9. 申し送り（followup の原稿。設計卓が畳む）

1. `security-md-vfj7-row`（新規候補）— 発生元＝束 7 #2。`SECURITY.md` §3「意図的に開いたままにしている警告」の表に `GHSA-vfj7-8cjw-p6xm` の行が残る（見直す条件＝「警告が閉じたとき」に当たっている）。本束は `vuln-exclusions.tsv` だけを直す約束で、`SECURITY.md` は公開文書（`public-release-runbook.md` §… の手順 2＝リリースのサブの判断）のため触っていない。再開の条件＝次のリリースのサブで表から外す。記録日 2026-11-10 ・未着手。
2. `scale-series-checks-nonzero-semantics`（新規候補）— 発生元＝束 7 #1。`checks_nonzero` の値の意味が直った（`check-release-version.sh` の引数なしの exit 2 を数えなくなった＝同じ環境で 1 小さくなる）。系列表（`docs/audits/scale-health-baseline.md`）へ置くとき、第11回以降は「束 7 の後」と注記するか、第9 ・10 回の値から 1 を引いて読むかを決める。あわせて `pace_net_window=tree` の回は差の群が全窓であることを系列表の注に書く。再開の条件＝次の定点観測（第11回）。記録日 2026-11-10 ・未着手。
3. `gitignore-comboauction-duplicate-and-stale-comment`（新規候補・低）— 発生元＝束 7 #5。`.gitignore` に `/tacpendium-comboauction/` が 2 行（`:10` ・`:124`）在り、`:7-9` のコメントは「外すのは開発者の手番」のまま（開発者は 2026-11-08 に外した）。投入プロンプトの指示で行は残した。再開の条件＝`.gitignore` に触る束で、行を 1 つにしてコメントを「外した（2026-11-08）・再発の防止に残す」へ。記録日 2026-11-10 ・未着手。
4. `pre-push-guard-false-positive-commit-messages`（新規候補・低）— 発生元＝束 7 #3。push のフックも、語の `git` と `push` を含むコマンド（コミットメッセージ ・`git log --grep push` ・heredoc の本文）を止めるようになった（開発者が Plan で許容）。本セッションでも確かめの Bash が 1 回止まった。製造 CLI の手順書のうちコミットを `-m` で打つ例が残っていないかの棚卸しは本束ではしていない。再開の条件＝製造 CLI に触る束で `git commit -m` の例を `-F` へ寄せるかを見る。記録日 2026-11-10 ・未着手。
5. `design-desk-guard-grep-q-sigpipe`（新規候補）— 発生元＝束 7 レビュー 中-1 の同型。`.claude/hooks/design-desk-guard.sh` も `printf '%s' "$cmd" | grep -q…` を `pipefail` の下で使う（`:51` ・`:56` ・`:62` ・`:77` ・`:84-85`）。長い入力で `grep -q` が早く終わると判定が逆に倒れうる（どの行が「通す」側に倒れるかは未調査）。本束は同フックを変えない約束のため触っていない（武装中にしか発火しない）。再開の条件＝設計卓の隔離に触る束で、同じ置き換え（ヒアストリング）と長い入力の自己検査を足す。記録日 2026-11-10 ・未着手。
