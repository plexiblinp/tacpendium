# M46-02 完了報告：作業の種類ごとの「読むルール」と「回すテスト」の表（テストマップと段）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M46-02-work-map-and-test-stages.md` v1.0.0 |
| 実行 | `/ipf M46-02`（`implement_plan_full`）。Plan Mode で計画を承認後に実装 |
| 着手基点 | `67fcf0c`（ブランチ `claude/eloquent-feynman-7drcpq`） |
| 実施日 | 2026-09-23 |
| 段 | **段 (iii)**（ソースに触れない。`docs/`・`scripts/`・`.claude/`・`Makefile` のみ）。Makefile と `scripts/` に入口を足したため、その入口を実際に回した（§5） |

---

## 1. 要約

- **`docs/process/rules-work-map.md` を新設した。** 製造（触る面 9 行）・RESEARCH・レビュー・取り込み・リリース・改善レーン・Git の取り込み・資料の保守の各行に「読むルール」と「回すテスト」がある。設計卓の 4 行は「`M46-03` で足す」の空の行である。
- **テストの 3 段**（`D-966`）をコマンドの逐語で書いた。**段 (ii) の Go は `make test-go-debug` に置き換えた**。HEAD で両方を回し、`make test-go` の 60 パッケージに `internal/api/debug` を足した 61 パッケージであることを確かめた（§5-1）。
- **変更 → テストの引き方**として、次の 2 つを足した。
  - `make test-web-related F=…`（`vitest related` の入口）
  - `scripts/e2e-specs-for-route.sh`（ルートから spec を引き、`make e2e-only P="…"` の行を出す）
- **`AGENTS.md` への追加は §5 のポインタ 1 行**（空行込みで +2 行）。§8 の本数は書かない形へ変えた（行数の増減 0）。
- 製造 CLI 3 本と `review_plan` に `<!-- WORK-MAP -->` 節を足した。相乗りの是正 4 件もこの手番で行った（§3）。

## 2. DoD の充足（指示書 §7）

| # | 条件 | 状態 | 根拠 |
|---|---|---|---|
| 7.1-1 | work-map が在り、作業の種類ごとに読むルールと段 (i)/(ii) が引ける | 満たす | `docs/process/rules-work-map.md` §1.1・§1.2 |
| 7.1-2 | 3 段がコマンドの逐語と所要時間の目安で書かれている（出典・計測日つき） | 満たす | 同 §2.1〜§2.3・§2.5（出典は `M46-RESEARCH-01` §3.2・§4.0、計測日は 2026-09-23） |
| 7.1-3 | `related` と、画面 → spec の引き方が回せる形で書かれている | 満たす | 同 §3.2・§3.3。回した出力は §5 |
| 7.1-4 | `AGENTS.md` への追加が 5 行以内で、work-map を指している | 満たす | §6 の `git diff --stat AGENTS.md`（3 insertions / 1 deletion） |
| 7.1-5 | 製造 CLI 3 本と `review_plan`（`_wt` 版を含む）から表を引く手順がある | 満たす | 4 本に `<!-- WORK-MAP -->` がある。`_wt` 版 4 本は基底を Read するだけの委譲で、該当記述を持たない。**⇒ 基底を直せば効くため変更不要**（§4-5） |
| 7.1-6 | §4.5 の否定形確認 3 行が 0 件 | 満たす | §5-5 |
| 7.2 | 常設の検査の全数 | 満たす | §8（1 本目は `check-artifact-integrity.sh`） |
| 7.3 | `AGENTS.md` の増分 ／ 新規依存 0 | 満たす | §6。`go.mod`・`web/package.json` の差分は 0 |
| 7.4 | progress-log ／ md-emphasis ／ 併せて更新 ／ 設計伝達レポート | §8・§7 に記す | — |

## 3. 変更したファイル

| ファイル | 区分 | 内容 |
|---|---|---|
| `docs/process/rules-work-map.md` | 新規 | 本体。型は `rules-*.md`（`check-doc-inventory.sh` で「型に無いファイルなし」） |
| `scripts/e2e-specs-for-route.sh` | 新規 | ルート → spec を引く道具（**検査ではない**）。`playwright` は叩かない |
| `Makefile` | 修正 | `test-web-related` を追加し、`.PHONY` に足した。**既存ターゲットの差分は 0** |
| `AGENTS.md` | 修正 | §5 にポインタ 1 行を足した。§8 の「検査表（19 本）」から本数を外した |
| `docs/process/rules-machine-checks.md` | 修正 | `check-migration-license.sh`・`check-public-snapshot.sh` の行を足した。「18 行」を本数を書かない形へ変えた。版を 1.1.0 へ上げた |
| `docs/process/rules-commands-and-env.md` | 修正 | テストのコマンド一覧に 2 つの入口を足した。版を 1.1.0 へ上げた |
| `.claude/commands/implement_plan.md` ／ `implement_plan_full.md` | 修正 | 計画の必須項目に「作業の種類・触る面・回すテスト」を足した。`WORK-MAP` 節を足した。Git の記述を直した。`implement_plan_full` は、Phase B のレビュアー用プロンプトに段 (ii) の確認を足し、handover の規模の数値も外した |
| `.claude/commands/incorporate_plan.md` | 修正 | `WORK-MAP` 節（直した面の段 (i) → 取り込み後に段 (ii)）を足した。Git の記述を直した |
| `.claude/commands/review_plan.md` | 修正 | `WORK-MAP` 節（完了報告が段 (ii) を満たしているかを見る）を足した。handover の規模の数値を外した |
| `docs/handover/docs-map.md` | 再生成 | `bash scripts/generate-docs-map.sh`（EXIT=0）。`RULES-WORK-MAP` の行が増え、`RULES-MACHINE-CHECKS`・`RULES-COMMANDS-AND-ENV` は 1.1.0 になった。着手前から溜まっていた他の文書の差分（`M46-02` の指示書・チェックリスト、`M46-OVERVIEW` 1.4.0 など）も同時に入った |
| `.claude/commands/prompt-refine.md` | 修正 | 「コミット系だけ」と書いていた 2 か所を `AGENTS.md` §7・§10 を指す形へ直した（§4.5 の走査範囲に入っていたため） |

## 4. 設計判断とその理由

1. **E2E の引き方はスクリプトにし、表は貼らなかった**（指示書 §3.3-4 の推し）。81 行の表は spec が増えるたびに古くなるためである。
   - **`goto(` だけを見る案は採らなかった。** 着手前の実査で、81 本のうち 22 本を取りこぼした。代わりに、`/` で始まる文字列リテラルと遷移ヘルパ 6 つを拾う。
   - リテラルは**静的なセグメントが多いルートを優先して** 1 つのルートへ解決する。初版は `/combos/new` を `/combos/:id` にも数え、33 本を出した。解決方式に直して 28 本になった。
   - ヘルパの名前が `web/e2e/support/` から消えたら exit 2 で止まる。
2. **`M46-RESEARCH-01` D-3 の表との突き合わせ**（2026-09-23・HEAD）:
   - **件数が一致したルート（17）**: `/combos/new` 33、`/trash` 9、`/combos/:comboId/setups/new` 3、`/tags/manage` 2、`/mycombo` 3、`/compare` 4、`/wizard` 1、`/settings` 4、`/moves/edit` 4、`/import/combo` 2、`/import/combo/helper` 2、`/punish/search` 3、`/punish/list` 3、`/presets` 1、`/presets/:id/edit` 1、`/game-update/combos` 2、`/health` 0。
   - **多く出たルート（6）**: `/` 3（D-3 は 0）、`/combos` 21（同 20）、`/combos/:id/edit` 8（同 7）、`/combos/:id` 28（同 22）、`/setups/:setupId` 5（同 4）、`/trash/combos/:id` 9（同 0）。
   - **少なく出たルートは 0。** 多く出るのはリテラルを見るためである。`toHaveURL("/…")` の比較や、遷移しない URL の文字列も拾う。**取りこぼしより安全な向きなので許容した**。限界はスクリプトの冒頭と work-map §3.3 に書いた。
3. **`AGENTS.md` のポインタは §5 に置いた**（§9 ではない）。「いつ・何を回すか」はテスト規約の節の延長にあたるためである。**節は足していない。**
4. **`<!-- WORK-MAP -->` マーカーは足したが、これを見る検査は足していない**（計画の未決事項 3）。検査を足すなら、実際の事故で赤くなることの実証が要り、スコープが広がる。**⇒ 候補として §7 に挙げた。**
5. **`_wt` 版は変更不要。** 4 本とも「基底の `.md` を Read して従う」委譲だけで、Git の記述も handover の規模も持たない（`grep` で確かめた）。
6. **推測で置いたもの**:
   - work-map §1.1「マイグレ・seed」の行の「画面に出るデータを変えたなら E2E 全数を回す」は**推奨**であり、段の定め（`D-966`）の外である。
   - 同表「Go のリポジトリ・モデル・infra」の行は、当初 `D-966` の文言（`web/` か `internal/api/`・`internal/service/`）どおり E2E 全数を不要とした。**⇒ 2026-09-23 の開発者決定で「回す」に変えた**（§11）。

## 5. 自己テスト（入口の実行・逐語）

### 5-1. `make test-go` と `make test-go-debug`（段 (ii) の Go の置き換えの根拠）

```
$ make test-go > go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ make test-go-debug > godebug.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL|^FAIL" go.txt godebug.txt
go.txt:0
godebug.txt:0
$ grep -c "^ok" go.txt godebug.txt
go.txt:60
godebug.txt:61
$ comm -3 <(ok/FAIL 行のパッケージ go.txt) <(同 godebug.txt)
	github.com/plexiblinp/tacpendium/internal/api/debug
$ grep "internal/api/debug" godebug.txt
ok  	github.com/plexiblinp/tacpendium/internal/api/debug	0.168s
```

⇒ `make test-go` のパッケージはすべて `make test-go-debug` にも含まれ、差は `internal/api/debug` の 1 つだけである。どちらも失敗は 0。

### 5-2. `make test-web-related`

```
$ make test-web-related; echo EXIT=$?
usage: make test-web-related F="<web/ からの相対パス>..."
  例: make test-web-related F=src/lib/browser-storage.ts
make: *** [Makefile:151: test-web-related] Error 1
EXIT=2

$ time make test-web-related F=src/lib/browser-storage.ts   # EXIT=0・FAIL 0 件
 Test Files  54 passed (54)
      Tests  775 passed (775)
   Duration  36.40s (transform 3.37s, setup 0ms, collect 23.73s, tests 36.20s, environment 22.08s, prepare 4.08s)
real	0m38.862s
```

⇒ `M46-RESEARCH-01` §4.0 と同じく 54 ファイル・775 テストだった（同報告は 33.7 秒）。

**Phase C の取り込み後**（レビュー 中-1＝`--passWithNoTests=false` と先頭の `web/` を外す処理を足した後。上の usage の行番号 151 は取り込み前の値で、取り込み後は 157）:

```
$ make test-web-related F=web/src/lib/browser-storage.ts > rel2.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  54 passed (54)
      Tests  775 passed (775)
$ make test-web-related F=src/lib/does-not-exist.ts > rel3.txt 2>&1; echo "EXIT=$?"
EXIT=2
```

⇒ 取り込み前は、どちらの形でも 1 件も当たらず EXIT=0 の偽の緑だった（レビューが実測）。取り込み後は、1 件も当たらなければ赤で終わる。

### 5-3. `scripts/e2e-specs-for-route.sh`

```
$ bash scripts/e2e-specs-for-route.sh /trash
# 対象ルート: /trash
# 走査: web/e2e/*.spec.ts 81 本 → 該当 9 本
m23-01-trash-superseded.spec.ts	/trash ← リテラル
m23-02-setup-restore.spec.ts	/trash ← リテラル
m23-03-reference-exclusion.spec.ts	/trash ← リテラル
m23-04-restore-validation.spec.ts	/trash ← リテラル
m23-05-duplicate-collision.spec.ts	/trash ← リテラル
m23-06-trash-columns.spec.ts	/trash ← リテラル
m23-07-trash-missing-paths.spec.ts	/trash ← リテラル
m23-09-pre-save-duplicate-dialog.spec.ts	/trash ← リテラル
m37-03-list-and-trash.spec.ts	/trash ← リテラル
make e2e-only P="m23-01-trash-superseded.spec.ts m23-02-setup-restore.spec.ts m23-03-reference-exclusion.spec.ts m23-04-restore-validation.spec.ts m23-05-duplicate-collision.spec.ts m23-06-trash-columns.spec.ts m23-07-trash-missing-paths.spec.ts m23-09-pre-save-duplicate-dialog.spec.ts m37-03-list-and-trash.spec.ts"

$ bash scripts/e2e-specs-for-route.sh /nope; echo EXIT=$?
e2e-specs-for-route: 未定義のルート: /nope(--list-routes で一覧を出せる。パラメータは :id 等のまま渡す)
EXIT=2

$ bash scripts/e2e-specs-for-route.sh; echo EXIT=$?
usage: bash scripts/e2e-specs-for-route.sh <ルート>... | --list-routes
EXIT=2

$ bash scripts/e2e-specs-for-route.sh --list-routes | wc -l
23

# Phase C の取り込み後（レビュー 低-3）
$ bash scripts/e2e-specs-for-route.sh --list-routes /trash; echo EXIT=$?
e2e-specs-for-route: --list-routes は単独で使う(ルートと組み合わせない)
EXIT=2
```

### 5-4. 引いた spec を `make e2e-only` で 1 本

```
$ time make e2e-only P="m23-06-trash-columns.spec.ts"; echo EXIT=$?
Running 3 tests using 1 worker
  ✓  1 [chromium] › e2e/m23-06-trash-columns.spec.ts:156:3 › M23-06 ゴミ箱の列と見せ方 › 削除済みセットプレイの応答にレシピ文字列が載る(識別手段の供給元) (709ms)
  ✓  2 [chromium] › e2e/m23-06-trash-columns.spec.ts:186:3 › M23-06 ゴミ箱の列と見せ方 › コンボとセットプレイを混ぜて一括選択すると、それぞれ正しく復元される (881ms)
  ✓  3 [chromium] › e2e/m23-06-trash-columns.spec.ts:230:3 › M23-06 ゴミ箱の列と見せ方 › ルート列が無く、タグ列が実際にタグを描画する (534ms)
  3 passed (28.5s)
real	0m30.266s
EXIT=0
```

### 5-5. §4.5 否定形確認（歴史記録 `docs/progress/` を除く）

```
$ grep -rn "コミット系のみ" .claude/commands --include=*.md | grep -v "/old/" | wc -l
0
$ grep -rnE "87 ファイル|3\.0MB|554KB" .claude/commands | grep -v "/old/" | wc -l
0
$ grep -nE "19 本|18 行" AGENTS.md docs/process/rules-machine-checks.md | wc -l
0
```

### 5-6. Go の逆引き（work-map §3.1 に書いたコマンド）

`internal/model` で 44 件を返した。`M46-RESEARCH-01` 結論サマリ D の「`internal/model` 44」と一致する。

## 6. 変更統計と `git status --short`

Phase C の取り込み後、Phase D の索引行を足した時点の値（完了報告自身の最終行はこの後に書いたため、この報告の行数は最終値ではない）:

```
$ git diff --stat 67fcf0c
 .claude/commands/implement_plan.md        |  19 ++-
 .claude/commands/implement_plan_full.md   |  29 +++-
 .claude/commands/incorporate_plan.md      |  15 +-
 .claude/commands/prompt-refine.md         |   4 +-
 .claude/commands/review_plan.md           |  17 ++-
 AGENTS.md                                 |   4 +-
 Makefile                                  |  29 +++-
 docs/handover/docs-map.md                 |  33 +++--
 docs/process/rules-commands-and-env.md    |   8 +-
 docs/process/rules-machine-checks.md      |   8 +-
 docs/process/rules-work-map.md            | 146 ++++++++++++++++++++
 docs/progress/M46-02-completion-report.md | 221 ++++++++++++++++++++++++++++++
 docs/progress/m46-02-review.md            | 158 +++++++++++++++++++++
 docs/progress/progress-log.md             |  15 ++
 scripts/e2e-specs-for-route.sh            | 176 ++++++++++++++++++++++++
 15 files changed, 853 insertions(+), 29 deletions(-)
$ git diff --stat 67fcf0c -- AGENTS.md
 AGENTS.md | 4 +++-
 1 file changed, 3 insertions(+), 1 deletion(-)
$ git diff --stat 67fcf0c -- internal cmd web migrations character_data docs/design .github go.mod docs/handover/design-instruction-playbook.md docs/handover/followup-backlog.md | wc -l
0
```

- **新規ファイル 5 本**（`rules-work-map.md`・`e2e-specs-for-route.sh`・完了報告・レビュー報告・設計伝達レポート）**はどれも `+` だけ**である（`E-225` の観点）。
- 削除 29 行は、既存ファイルの書き換えと `docs-map.md` の再生成（11 行）による。
- `git status --short` は、各コミットの後で空だった。

## 7. ■ 併せて更新が要るもの

- **Codex の派生物（未実施。`/sync_codex_config` は別の手番＝指示書 §1.3）**。同期が要る箇所:
  - `.agents/skills/tacpendium-manufacturing-workflow/SKILL.md`。製造 CLI 4 本に足した `<!-- WORK-MAP -->` 節（計画前に work-map を読む ／ 完了報告に段 (ii) の記録 ／ レビューで段 (ii) を確かめる）を反映する。Git の記述の是正（`AGENTS.md` §7・§10 を指す形）も同じ。
  - `docs/human-notes/codex/README.md`。`AGENTS.md` §5 の新しいポインタを同期ルールの対象にするか。
  - `.codex/rules/default.rules`。`make test-web-related` と `bash scripts/e2e-specs-for-route.sh` の許可が要るか（Codex のサンドボックスから叩く場合）。
- **`docs/handover/docs-map.md`**: **再生成した**（コミット `032814d`。§3）。
- **版を上げた文書**: `rules-machine-checks.md` と `rules-commands-and-env.md` を 1.1.0 にした。版を写していたのは `docs-map.md` の 2 行だけで（`docs/progress/` を除いた `grep -rn` の結果）、**再生成で直した。**
- **CHANGE 番号・マイグレ連番の消費**: なし。
- **playbook §4.62.3 の「6 本」**: `M46-03` で直す（本サブでは触らない＝指示書 §2.1）。
- **`progress-log.md` の索引行**: **追記した**（§8 の検査で確かめた）。
- **設計伝達レポート**: **作った**（§8）。

## 8. Phase D の記録と検査の結果

**完了報告・索引行・設計伝達レポートを書き終えた後に回した**（`D-890`）。各コマンドの出力はファイルへ全量を落とし、`EXIT=` だけを読んだ。

1 本目は `check-artifact-integrity.sh`。`git add -A` の後、コミットの前に回した（`check-public-snapshot.sh` は追跡ファイルが母数のため）。

| 検査 | 結果 |
|---|---|
| `scripts/check-artifact-integrity.sh` | EXIT=0 |
| `scripts/check-stop-discipline.sh` | EXIT=0 |
| `scripts/check-progress-log-index.sh` | EXIT=0 |
| `scripts/check-completion-report-md-emphasis.sh` | EXIT=0 |
| `scripts/check-instruction-format.sh` | EXIT=0 |
| `scripts/check-doc-refs.sh` | EXIT=0 |
| `scripts/check-browser-storage-keys.sh` | EXIT=0 |
| `scripts/check-third-party-attribution.sh` | EXIT=0 |
| `scripts/check-enum-sync.sh` | EXIT=0 |
| `scripts/check-import-order.sh` | EXIT=0 |
| `scripts/check-md-emphasis.sh` | EXIT=0 |
| `scripts/check-derived-docs.sh` | EXIT=0 |
| `scripts/check-doc-inventory.sh` | EXIT=0 |
| `scripts/check-followup-backlog.sh` | EXIT=0 |
| `scripts/check-migration-license.sh` | EXIT=0 |
| `scripts/check-public-snapshot.sh` | EXIT=0 |

- `check-md-emphasis.sh` のファイル引数モード（この手番で `docs/progress/` に作った 2 本）: レビュー報告は EXIT=0。**完了報告は、§5-2 のフェンス内の逐語引用 `make: *** [Makefile:151: test-web-related] Error 1` の 1 行で当たる。** フェンス内のコードの引用は構造上かならず偽陽性で当たる（followup `md-emphasis-check-fenced-block-false-positive`）。逐語引用なので直していない。
- リリース系の 4 本（`check-release-archive`・`check-release-extraneous`・`check-manual-images`・`check-dist-readme`）は、work-map §2.2 の定めどおり回していない。

## 9. レビュー結果

- レビュー報告: [m46-02-review.md](m46-02-review.md)。fresh subagent（fork ではない）が作った。
- 指摘は 11 件（高 1 ／ 中 4 ／ 低 5 ／ 質問 1）と不明 1 件。**採用 8 件**（高-1・中-1〜4・低-1〜3）、**不採用 2 件**（低-4＝`settings.json` の allow ／ 低-5＝スコープ外）、**設計卓へ回す 1 件**（質問-1）。
- **「高」の不採用: 0 件。**
- 各指摘の採否と理由は、レビュー報告末尾の「取り込み結果（自動トリアージ）」にある。取り込みのコミットは `a3f1b53`。
- 再レビューの往復: 0 回（初回のみ）。
- **レビュー担当が HEAD で回した結果**（最重要ゲート）: 表のコマンドはすべて記載どおりに回った。`related` は 54/775、`e2e-only` は 3 passed、スクリプトの全 23 ルートの件数は §4-2 と一致、`go list` は 44。

## 10. 報告のみ（スコープ外・本サブでは変えない）

- **pnpm の版の食い違い**: 実体は 10.33.0、`packageManager` と `rules-commands-and-env.md` の記述は 9.13。`pnpm exec` は影響を受けないため、入口の動作は妨げない。
- **CI は `-tags=debug` を回していない**（`M46-RESEARCH-01` §6-15）。PR のワークフローは変えていない（指示書 §1.3）。**⇒ `pr-checks.yml` の Go のジョブに `-tags=debug` の実行を足せば、テストの集合は段 (ii) と同じになる。** ただし `!debug` のファイルの確認のため、既存の `go test ./...` は残す必要がある（work-map §2.2・レビュー 中-4）。
- **`WORK-MAP` マーカーの存在検査**: 同型の既存検査（`check-completion-report-md-emphasis.sh` など）に対象マーカーを 1 つ足す案がある。
- **`.claude/settings.json` の allow**（レビュー 低-4）: **訂正**——`Bash(make:*)` は既に allow にあり、`make test-web-related` はプロンプトなしで通る。allow に無いのは `bash scripts/e2e-specs-for-route.sh` だけで、既存の `bash scripts/check-*.sh` と同じ扱いである。足すなら `"Bash(bash scripts/e2e-specs-for-route.sh:*)"` の 1 行（任意・開発者の判断）。
- **`memo_someday_cleanup.md` L206 の Git の記述**（レビュー 低-5）: **決着**——開発者回答（2026-09-23）により意図的な制限であり、直さない（§11）。
- **「Go のその他」の E2E 全数の要否**: 推測の推奨（起動・設定の読み込みを変えたら回す）のまま据え置いた。「Go のリポジトリ・モデル・infra」は §11 で決定済み。

## 11. 完了後の開発者の回答（2026-09-23）

- **E2E 全数の条件（レビュー 質問-1）**: 開発者が「リポジトリ・モデル（・infra）を触ったときも回す」と決めた。work-map §1.1 の該当行を「回す」へ、§1 冒頭・§2.2 の条件へ `internal/repository/`・`internal/model/`・`internal/infra/` を加えた。E2E を回さない根拠の `git diff --stat` のパス列も同じ集合へ広げた（work-map 2 か所・製造 CLI 4 本の 5 か所）。
- **devContainer（pnpm 9.13 の環境）での動作確認**: 開発者が `make test-web-related F=src/lib/browser-storage.ts` と `bash scripts/e2e-specs-for-route.sh /trash` を回し、**どちらも正常終了**した。**⇒ クラウド（pnpm 10.33.0）と devContainer の両面で入口が動くことを確かめた。**
- **設計伝達レポート §2 の 2 件**: 同レポートを設計卓へ渡すことで裁定を受ける（追加作業なし）。
- **`memo_someday_cleanup.md` L206 の Git の記述（レビュー 低-5）**: **意図的な制限である**。Memo_Someday は開発者の持ち物であり、許可なしに AI に触らせないため、commit / merge なども開発者側に置いている。**⇒ 直さない。** `AGENTS.md` §7 の一般の許可範囲より、コマンド固有の制限が優先する。
