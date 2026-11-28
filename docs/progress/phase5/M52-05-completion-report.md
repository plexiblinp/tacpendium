# M52-05 完了報告：取込の確定で、setup CSV のファイル拒否をコンボの作成より先に判定する

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M52-05-import-commit-order.md` v1.0.0 |
| 実行 | `/ipf M52-05`（`implement_plan_full`）。§3.3 の実査と §9.4 を Plan Mode で示し、承認を得てから実装した |
| 着手基点 | `a2848c6`（**ローカル `main` 上**。ブランチの経緯は §8.1） |
| ブランチ | `claude/m52-05-import-commit-order`（`git branch` で作ったラベル。§8.1） |
| 実施日 | 2026-10-13 |
| 段 | 段 (ii)（`internal/service/comboio/` の prod ・テストに触れた） |
| 振る舞いの変更 | **setup CSV がファイルごと拒否されたときだけ**：エラーを返し、何も書かない（従来はコンボを書いた後にエラー） |
| スキーマ ・マイグレ ・API ・画面 | 変更なし ・消費なし |
| 新規依存 | なし |
| CHANGE | 不要（§3 の 3。設計書は確定の順 ・拒否のときの書き込みを書いていない） |

---

## 1. 要約

- `Commit`（`internal/service/comboio/import.go`）で、setup CSV の解析とファイル単位の判定（`FileError` → `import: setup csv rejected: …` ／ 解析エラー → `import: setup csv: …`）を、**コンボの作成ループの前**へ移した。エラーの文言は不変。
- setup の行の作成（親解決＝`createdByLocal`）は従来どおりコンボの作成の後。**解析の結果は使い回す**（2 回解析しない。推測で選んだ。§7）。
- 固定のテスト `TestImportBranches_SetupFileRejected` を反転し、`TestImportBranches_SetupFileRejected_CommitWritesNothing` へ改名した（エラー ＋ コンボ 0 件 ＋ setup 0 件）。
- `import_branches_test.go` の `import.go:NNN` 行参照の注記の行 **16 行**を、移動後の行へ追随した（内容の一致を 1 行ずつ機械照合。§4.3）。
- 破壊確認：直しを戻すと反転テストが赤（`combos = 1, want 0`）、戻すと緑。§4.

## 1.1 Plan の承認（§9.4）

- §3.3-2 の結果、**判定と解決は分けられた**（`csvcore.ParseSetupsCSV` は作成済みのコンボに依らない）。⇒ **§9.4 は該当なし**として Plan に書き、ExitPlanMode で承認された（2026-10-13）。
- 承認の際、開発者から「いまのブランチはどこか。`claude/` なら続けてよいが `main` なら新しいブランチを作って始めて」と指示があった（§8.1）。

---

## 2. 変えた後の順（`Commit`）

| 順 | 行（変更後の `import.go`） | 内容 |
|---|---|---|
| 1 | 131–135 | resolver ・tagResolver |
| 2 | 137–145 | combo CSV の解析 ・ファイル拒否の判定 |
| **3** | **147–160** | **setup CSV の解析 ・ファイル拒否 ／ 解析エラーの判定（新しい位置）** |
| 4 | 162–169 | 選択集合 ・`createdByLocal` |
| 5 | 171–180 | コンボを 1 行ずつ作成（DB 書込） |
| 6 | 182–190 | setup の行の作成（`commitOneSetup`。親解決はここ） |

変更前は 3 が 5 の後（旧 168–175）にあった。

## 3. §3.3 の確認結果

1. **今の順**：§2 の表の「変更前」。固定のテストは着手前に緑（`go test -count=1 ./internal/service/comboio/...` → EXIT=0）。
2. **依存**：`ParseSetupsCSV(setupCSV, csvcore.Options{})` は DB にも作成済みのコンボにも依らない（godoc「DB 書込なし。親コンボ紐付けは本体サービス層が行う」）。親の解決は `commitOneSetup` → `resolveSetupParent` だけが行う。⇒ **判定だけを先へ出し、行の解決は今の位置に残した。** 分けられない部分は無かった。
3. **設計書の記述**：

```bash
grep -nE "セットプレイ.*(先|後).*(インポート|取込|取り込)|(インポート|取込|取り込).*(ロールバック|トランザクション)|全体ロールバック" docs/design/02-architecture.md docs/design/05-screen-design.md docs/design/06-validation.md
# EXIT=0 / 7 行。本文の関係行は次の 1 行だけ（他 6 行は改訂履歴のステータス欄 ・エクスポートの選択項目 ・VAL-S04 の注記）
docs/design/02-architecture.md:1286:- 取込は行単位とし、全体ロールバックは行わない。失敗行はスルーして次行へ進み、…
grep -nE "コンボを先にインポート" docs/design/06-validation.md
476:- インポート時は両ファイルを同時にアップロードし、コンボを先にインポートして本IDを発行、その後セットプレイをインポートして紐付けを確…
```

   - `DES-002` 1286 は FR704（**技データ**の取込）の節であり、コンボ取込の記述ではない。
   - `DES-006` 476（§7.5）は**行の作成順**（コンボ → セットプレイ）の記述。本変更は行の作成順を変えていない（解析 ・判定だけを前へ出した）ため矛盾しない。
   - `DES-005` に確定の順 ・拒否のときの書き込みの記述は無い。
   - ⇒ **CHANGE の原稿は不要。**
4. **行ごとの失敗の今の扱い（報告のみ・変えていない）**：`commitOneCombo` は重複判定の失敗 ・入力変換（タグ解決）の失敗 ・`Create` のエラー ・検証エラーをすべて `failed` として行レポートに積み、**次の行へ続ける**。それまでに作成した行は**残る**（取込全体はトランザクションではない）。setup の行も同じ（親の取得失敗 ・`CreateSetup` のエラー ・検証エラーは `failed`、VAL-S04 だけなら `skipped`）。
5. **段 (ii) の基準値**（着手前・`a2848c6`）：

```
make test-go-debug > base-go.txt 2>&1; echo EXIT  → go EXIT=0 / "^--- FAIL" 0 件 / ok|FAIL 行 71
make test-web      > base-web.txt 2>&1          → web EXIT=0 / Test Files 255 passed (255) / Tests 3349 passed (3349)
make e2e           > base-e2e.txt 2>&1          → e2e EXIT=0 / 463 passed (9.6m)
```

## 4. 破壊確認（§4.2）と否定形確認（§4.3）

### 4.1 破壊確認（逐語。マイグレのログ行は省略）

```bash
cp import.go <scratch>/import.fixed.go; cp <着手基点の import.go> import.go
go test -count=1 -run 'TestImportBranches_SetupFileRejected' ./internal/service/comboio/
# destroy EXIT=1
--- FAIL: TestImportBranches_SetupFileRejected_CommitWritesNothing (0.28s)
    import_branches_test.go:352: combos = 1, want 0(setup CSV の拒否はコンボの作成より前に判定する)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/comboio	0.282s
FAIL
cp <scratch>/import.fixed.go import.go; git status --short
 M internal/service/comboio/import.go
 M internal/service/comboio/import_branches_test.go
# （上の 2 行は戻した後の「本サブの変更そのもの」＝コミット前。戻し忘れではない）
go test -count=1 -run 'TestImportBranches_SetupFileRejected' ./internal/service/comboio/
# restore EXIT=0
ok  	github.com/plexiblinp/tacpendium/internal/service/comboio	0.260s
```

### 4.2 反転テストを `-count=1` で 3 回

```
go test -count=1 -run 'TestImportBranches' ./internal/service/comboio/  （×3）
run1 EXIT=0
run2 EXIT=0
run3 EXIT=0
ok  	github.com/plexiblinp/tacpendium/internal/service/comboio	0.435s
```

`M52-02` の既存のテスト（setup CSV が無い ／ 正常 ／ 行ごとの ERROR＝`TestImportBranches_SetupErrorRow_PreviewListsCommitSkipsSilently` 等）は**期待値を 1 文字も変えていない**（差分は §6 の注記の行番号と、反転したテスト 1 本だけ）。

### 4.3 否定形確認と注記の追随

- 撤回する前提「プレビューで拒否を見せるので、確定の順は問題にならない」を `internal/service/comboio/`（csvcore を除く）で走査した：

```bash
grep -rnE "//.*(SetupFileError|setup csv|セットプレイ CSV|setup CSV|ファイル拒否|拒否)" internal/service/comboio/ --include=*.go | grep -v csvcore/
```

  この前提で書かれていたのは**反転したテストの旧コメント 1 箇所だけ**（「★今の振る舞い…本テストはその状態を固定する」）であり、新しい振る舞いへ書き換えた。prod 側に該当は無かった。
- **行参照の注記の追随**：`import_branches_test.go` の `import.go:NNN` 参照を持つ 19 行のうち、移動でずれた先を指す **16 行**を直した（sed で 15 行 ＋ 反転したテストのコメント 1 行。旧 146 行より前だけを指す 3 行＝テストファイルの 171 ・323 ・361 行〔Phase C 後のテストファイルの行番号〕は不変）。各対応は「旧ファイルの行 == 新ファイルの行」を 38 行ぶん機械照合し、全件 OK。コメントの旧 `import.go:170-172`（確定の拒否）は新 `154-156` を指す。
- 完了済みの文書（`docs/handover/design-reports/` 等）にある `import.go:NNN` は歴史記録なので直していない。

## 5. テスト（段 (ii)）

### 5.1 Go 全数（debug タグ）

```
make test-go-debug > ii-go.txt 2>&1; echo "go-debug EXIT=$?"
go-debug EXIT=0
grep -cE "^--- FAIL" ii-go.txt   → 0
grep -cE "^(ok|FAIL)\s" ii-go.txt → 71（基準値 71 と一致）
```

### 5.2 Vitest 全数

```
make test-web > ii-web.txt 2>&1; echo "web EXIT=$?"
web EXIT=0
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
（基準値と一致）
```

### 5.3 E2E 全数

```
make e2e > ii-e2e.txt 2>&1; echo "e2e EXIT=$?"
e2e EXIT=0
  463 passed (9.4m)
（基準値 463 と一致。取込の経路の spec＝combo-csv-io.spec.ts 2 本 ・m24-06-import-export-ux.spec.ts 4 本はいずれも ✓）
```

### 5.4 `go vet` ・常設の検査（1 本目 `check-artifact-integrity.sh`。リリース系 5 本は除く）

```
# bash scripts/<name>.sh > <scratch>/f-<name>.txt 2>&1; echo "<name> EXIT=$?"（1 本目 check-artifact-integrity。§10 まで書き終えてコミットした後＝3 本目のコミットの直後に回した）
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
go vet ./... EXIT=0
check-md-emphasis.sh <新規 3 ファイル> EXIT=0
```

## 6. 変更の統計

```
git diff --stat a2848c6   （3 本目のコミットの直後。本節 ・§5.4 の記入はこの後の 4 本目のコミット）
 .../20261013-m52-05-design-exceptions.md           | 125 ++++++++++++
 docs/progress/M52-05-completion-report.md          | 219 +++++++++++++++++++++
 docs/progress/m52-05-review.md                     |  95 +++++++++
 docs/progress/progress-log.md                      |   5 +
 internal/service/comboio/import.go                 |  26 ++-
 internal/service/comboio/import_branches_test.go   |  50 ++---
 6 files changed, 489 insertions(+), 31 deletions(-)
```

新規ファイルは本報告 ・レビュー報告 ・設計伝達レポートだけ（いずれも `+` のみ）。

## 7. 判断したこと ・推測で進めた点

- **解析の結果を使い回す**（推測。指示書 §9.2）。`ParseSetupsCSV` は純関数のため 2 回解析しても結果は同じであり、使い回しても振る舞いは変わらない。2 回解析する案（N-2）は「行の解決が作成済みのコンボに依る場合」の逃げ道であり、今回は依らなかった。
- **解析エラー（`FileError` を伴わない `setupErr`）も一緒に前へ出した**（推測）。同じブロックであり、これも「ファイル単位で取込不可」の扱い。現行の `ParseSetupsCSV` は `setupErr` を返すとき必ず `FileError` も立てる（`errFromIssue`）ため、実際には到達しない分岐である。
- **テストの名前** `TestImportBranches_SetupFileRejected_CommitWritesNothing`（推測。指示書 §9.2）。setup 0 件の確認は同ファイルの既存ヘルパ `countRows(…, "SELECT COUNT(*) FROM setups")` を使った。

## 8. 進め方の記録

### 8.1 セッションが `main` のまま始まった件

- `git reflog`：`HEAD@{2026-10-13 01:12:39}`（クローン直後・detached）→ `01:12:40 checkout: moving from a2848c6… to main`。`claude/` ブランチを作った記録は無い。`git branch -a` は `main` ・`origin/main` だけ（浅いクローン）。
- セッション起動時の指示に作業ブランチ名の指定が無く、`.claude/hooks/session-start.sh` もブランチを作らない。`/ipf` の手順にもブランチの確認は無く、**気づいたのは開発者の問い**だった。
- `git switch -c claude/m52-05-import-commit-order` は settings の deny（`Bash(git switch:*)`）で拒否された。
- **開発者の指示で次の形を取った**：ローカル `main` にコミット → `git branch claude/m52-05-import-commit-order` でラベル → `git push origin claude/m52-05-import-commit-order`（`pre-push-guard.sh` が通す単一形）。追加のコミットは `git branch -f` で進めて再 push。副作用＝**ローカル `main` が `origin/main` より進む**（リモートの `main` には届かない）。
- `M52-04` の別セッションと同型（クローン直後に `main` ・`claude/` 未作成 ／ checkout ・switch の deny ／ `pre-push-guard` の refspec 制限）。設計伝達レポート §3 ・§4 に載せる。

## 9. ■ 併せて更新が要るもの

- CHANGE 番号の消費：なし。
- マイグレ連番の消費：なし。
- 版を上げた文書：なし。
- `docs-map.md` ・`code-facts.md`：再生成しない（`D-979`）。
- `progress-log.md` への索引行：追記した（§10.3）。

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

fresh subagent（fork ではない `general-purpose`）でレビューした。報告＝`docs/progress/m52-05-review.md`。**高 0 ・中 0 ・低 3。** レビュアーは `import.go:NNN` の注記 19 行を新しい `import.go` と全件照合し（全件正）、`go test -overlay` で着手基点の `import.go` を差し込んで破壊確認を追試した（作業ツリーには触れていない）。

### 10.2 Phase C（取り込み・自動トリアージ）

| ID | 採否 | 要旨 |
|---|---|---|
| 低-1 | 採用 | §4.3 の「不変の 3 行」の行番号に新旧が混在 → テストファイルの Phase C 後の行番号（171 ・323 ・361）へ直した |
| 低-2 | 採用 | `setups == 0` の確認は旧の順でも成り立ち回帰を守らない → その旨の 2 行コメントを足した |
| 低-3 | 採用（申し送り） | `followup-backlog.md` の根拠欄が旧の行 ・旧テスト名 → 製造は編集しない（`D-838`）。設計伝達レポート §4-2 に書いた |

- **「高」の不採用は 0 件。** 採否の理由の全文はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み後に `make test-go-debug` を回し直した：

```
make test-go-debug > c-go.txt 2>&1; echo "go-debug EXIT=$?"
go-debug EXIT=0
grep -cE "^--- FAIL" c-go.txt   → 0
grep -cE "^(ok|FAIL)\s" c-go.txt → 71
```

  Phase C の変更は `_test.go` のコメントと文書だけであり、Vitest（`web/`）・E2E（バイナリ）の対象に入らないため、両者は §5.2 ・§5.3 を正とする。
- 再レビューは行っていない（往復 1 回＝上限 2 回の内）。

### 10.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾へ索引行を追記した（`### M52-05: …（2026-10-13）`。横断課題 3 件）。追記の直後に `check-progress-log-index.sh` が EXIT=0（「違反なし」）。
- 設計伝達レポート `docs/handover/design-reports/20261013-m52-05-design-exceptions.md` を作成した（§2 は 0 件。§4-1 にブランチの件＝`M52-04` と同型）。
- 完了報告を書き終えた後に、常設の検査を回し直した（§5.4）。
