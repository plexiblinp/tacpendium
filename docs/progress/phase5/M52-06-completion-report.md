# M52-06 完了報告——Go の波 2：取込の `csvcore.decodeRow` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-06-split-csvcore-decoderow.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-06-review-checklist.md` v1.0.0 |
| ブランチ ・着手基点 | `claude/m52-06-split-csvcore-decoderow` ・`597f937` |
| 実施 | 2026-10-14 ・製造（`/ipf M52-06`＝`implement_plan_full`） |
| 触った面 | Go のサービス層（`internal/service/comboio/csvcore/` だけ。prod は `validate.go` 1 ファイル） |

---

## 1. 要約

- **`decodeRow` を範囲の外へ出した。** 複雑度 26 ／ 204 行 → **1 ／ 38 行**。切り出した 11 関数の最大は `decodeRecipe` の **10 ／ 37 行**（§3.4）。
- **置き場は同じ `validate.go`**（新しいファイルは作っていない。§9.2 の裁量・推測で選んだ。`validate.go` は 554 → 604 行（Phase C の godoc で 1 行増）で 800 行を超えないため）。
- **振る舞いは変えていない**: 段 0 の golden ・一時の全数キャプチャ（`ParseAndValidate` の 120 呼び出し）・`go doc -all` ・`--dump` は**いずれも前後で差 0**（§3）。
- **段 0 は §9.4-1 (a)＝常設の golden にした**（開発者の選択）。golden 単独で `decodeRow` と field ヘルパのカバレッジは 100%。
- **破壊確認で、既存のテストでは拾えない崩れを golden だけが拾った**。課題の積む順の入れ替えは、既存のテストがすべて緑のまま通り、golden だけが赤になった（§4）。

## 1.1 Plan の承認（§9.4 の 1 点・開発者の回答の引用）

2026-10-14、AskUserQuestion への開発者の回答（逐語）:

```
（開始確認）… claude/m52-06-split-csvcore-decoderow を作って進めてよいですか？ ="はい、その名前で作る (Recommended)"
§9.4-1: 段 0 の比較を常設のテストにしますか？ ="これはどういう目的のテストだったか教えて"（説明の後）
"aで進めてください。承認します。"
```

**ブランチについて**: セッションが detached HEAD で始まり、claude/ ブランチが無かった（改善レーン `20261013-improvement-lane-branch-guard` が扱う事象と同じ型）。開発者の許可を得て、`git branch claude/m52-06-split-csvcore-decoderow` で今の HEAD に名前を付けた（切り替えはしていない）。

## 2. 段 0——検証の結果の比較（§4.1）

### 2.1 常設の golden（§9.4-1 (a)・コミット `14002b5`＝prod より前）

| ファイル | 中身 |
|---|---|
| `csvcore/decode_row_golden_test.go` | `TestDecodeRowGolden`。入力 × 設定を `ParseAndValidate` に通し、`Result` 全体（行ごとの状態 ・課題〔列 ・コード ・重大度 ・文言を順どおり〕・復元したコンボ ・ファイル単位の結果）を JSON にして比べる |
| `csvcore/testdata/decode_row_golden_input.csv` | 32 行＋列の足りない行 2 行。各分岐を 1 行ずつ通す行と、課題が重なる行 4 行（積む順を見る。うち 2 行はレビュー中-1 で Phase C に足した） |
| `csvcore/testdata/decode_row_golden.json` | 期待値（Phase A で 5,808 行 → Phase C の後 6,006 行） |

- 入力は `decode_row_golden_input.csv` ・`export_golden_combos.csv` の 2 本。設定は 3 通り（既定 ／ Lookup スタブ＋EnumStrict ／ セル上限 64 バイト）。
- 更新は既存と同じ `TACPENDIUM_UPDATE_GOLDEN=1`。
- **`.go` には識別子（検証コード等）を書かず、データファイルに置いた**。`--dump` が数えるのは `*.go/ts/tsx` だけなので、多重集合は変わらない（§3.1）。
- 出た課題（コードと重大度、件数）: C04 ・C05 ・C09 ・C10 ・C11 ・C13 ・C15 ・ENUM（WARNING ／ ERROR）・I01 ・I05（WARNING ／ ERROR）・I06 ・I07 ・RANGE ・T02。`decodeRow` が出すコードはすべて含まれる。
- golden 単独のカバレッジ（`go test -run '^TestDecodeRowGolden$' -coverprofile`）: `decodeRow` ・`validateC15RequiredForPublished` ・`finalize` ・`boolField` ・`boolPtrField` ・`intField` ・`floatField` ・`enumField` がすべて **100.0%**。
- 入力の CSV は scratchpad の Python スクリプトで 1 回だけ作り、出力をコミットした（スクリプトはコミットしていない）。

### 2.2 一時の全数キャプチャ（コミットしない）

既存のテストが `ParseAndValidate` に渡す入力はすべて拾う、という指示書 §1.2-1 の要求に合わせるため、golden とは別に作った。

- `ParseAndValidate` を一時的に「中身を `parseAndValidate0` へ移し、結果を記録してから返す」形に書き換えた。あわせて記録用のファイル `stage0_capture.go`（環境変数 `STAGE0_CAPTURE` があるときだけ、入力の sha256 ・Options の要約 ・`Result` 全体の JSON を 1 行書く）を置いた。
- `go test -count=1 ./...` の全数で記録した。`t.Parallel` があるので、行を `LC_ALL=C sort` で並べてから比べた。
- **毎回すぐに戻した**（元のファイルをコピーで戻し、記録用のファイルを消した）。戻した後の `git status --short` は毎回空（変更前）か、分割中の `validate.go` だけ（変更後）。

```
陰性対照（変更前に 2 回）           → CONTROL-SAME
変更前: EXIT=0 ・120 行（一意な入力 × 設定 85）・記録したプロセス 2（csvcore ・comboio）
変更後: EXIT=0 ・120 行
cmp cap-before.sorted cap-after.sorted && echo STAGE0-CAPTURE-SAME   → STAGE0-CAPTURE-SAME
```

## 3. §4.3 の前後の比較（完了条件 1〜9）

| # | 見るもの | 結果 |
|---|---|---|
| 1 | `go test -count=1` 全数 ・E2E 全数 ・凍結した golden ・書き出しの golden | すべて緑（§6）。書き出しの golden は `csvcore` のテストに含まれる |
| 2 | 公開の関数の名前と型 | `go doc -all ./internal/service/comboio/csvcore` の前後差 0（469 行）。§3.2 |
| 3 | 移したコードを指す注記 | 4 系統で走査した。直したのはテストのコメント 8 か所（§3.3） |
| 4 | 複雑度 ・行数 | §3.4 |
| 5 | トランザクション | 該当なし（`decodeRow` は DB に触らない） |
| 6 | `M52-02` で守られていないとした分岐 | 該当なし。`M52-02` 完了報告 §2.5 の 10 ブロックは `service.go` ・`import.go` にあり、`decodeRow` には無い（`decodeRow` は着手前から 100%） |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 **かつ** `--dump` の前後差 0（§3.1） |
| 8 | 足したコメントに識別子を書かない | 新しい godoc 11 本と `decodeRow` 内の注記 1 行に識別子は無い（`--dump` の差 0 が裏づけ） |
| 9 | 並列のサブの検査 | 並列可とされる `M43-09` ・`M49-03` は検査を足していない（基点の時点）。本サブの常設の検査の全数は §6.5 |
| 段 0 | 検証の結果 | golden ・全数キャプチャともに前後で差 0（§2） |

### 3.1 識別子の多重集合（`--dump`）

```
bash scripts/check-code-doc-refs.sh --dump > dump-before.tsv     → EXIT=0 lines=767（基点 597f937）
bash scripts/check-code-doc-refs.sh --dump | diff dump-before.tsv - && echo DUMP-SAME
  → DUMP-SAME（分割のコミット 5fbad97 の後、注記を直した後の 2 回）
bash scripts/check-code-doc-refs.sh   → EXIT=0
```

### 3.2 公開の API

```
go doc -all ./internal/service/comboio/csvcore > doc-after.txt   （変更後）
（validate.go を変更前のものに一時的に差し替えて）go doc -all … > doc-before.txt
diff doc-before.txt doc-after.txt && echo GODOC-SAME   → GODOC-SAME
```

### 3.3 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 件数 | 処置 |
|---|---|---|---|
| (1) 旧位置 | `grep -rnE "validate\.go:[0-9]+" --include=*.go --include=*.ts --include=*.tsx .` | 7（すべて `decode_row_branches_test.go`） | 新しい行と関数名へ直した（例 `validate.go:24-27` → `validate.go:59-62(checkCellSizes)`） |
| (2) 前提の語 | `grep -rn "recipeParsed\|decodeRow" …`（同じ include） | 20 | 消えた変数 `recipeParsed` を指すテストのコメント 1 か所を直した。残る `recipeParsed` は `decodeSetupRow` の別の変数であり対象外 |
| (3) 素のファイル名 | `grep -rn "validate\.go" …` から行番号付きを除く | 3 | 直さない（`auth/validate.go` は別物 ／ `requiredPublishedCSVFields` と csvcore の文字列は今も `validate.go` に在る） |
| (4) `docs/design/` | `grep -rnoE "csvcore/validate\.go[^ ]{0,20}\|csvcore\.?[(a-z]*decodeRow" docs/design` | **0** | 設計書に直す行は無い |

直した注記は範囲の内（`csvcore` のテスト）であり、§2.3 の例外条項は使っていない。

### 3.4 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

`gocyclo` v0.6.0（scratchpad の `GOBIN`。リポジトリの依存には足していない）。行数は `M52-RESEARCH-01` §1.2 と同じ「開始行から次の `^}` までの差」。カバレッジは `go test -count=1 -coverprofile` ＋ `go tool cover -func`（`csvcore` のテストだけ）。

| 関数 | 複雑度 | 行数 | カバレッジ |
|---|---|---|---|
| `decodeRow`（前） | 26 | 204 | 100.0% |
| `decodeRow`（後） | **1** | **38** | 100.0% |
| `checkCellSizes` | 3 | 8 | 100.0% |
| `decodeCharacter` | 4 | 12 | 100.0% |
| `decodeOkiFlags` | 1 | 18 | 100.0% |
| `decodePositionAndStarter` | 1 | 13 | 100.0% |
| `checkOkiDRConsistency` | 4 | 19 | 100.0% |
| `decodeNumericFields` | 2 | 23 | 100.0% |
| `decodeEnumFields` | 1 | 6 | 100.0% |
| `decodeFreeTextFields` | 1 | 9 | 100.0% |
| `decodeSituation` | 3 | 9 | 100.0% |
| `decodeTags` | 5 | 27 | 100.0% |
| `decodeRecipe` | 10 | 37 | 100.0% |

- field ヘルパ（`boolField` 等）は変えていないが、golden によってカバレッジは 60〜80% から 100% に上がった。
- `validate.go` の中で範囲（30 超 または 150 行超）に入る関数は無い。最大は `ParseSetupsCSV` の 17 ／ 89 行（触っていない）。

### 3.5 積む順の確かめ方（読んで確かめたこと）

- `decodeRow` の呼ぶ順は、元の本文に出てくる段の順と同じ。セル上限 → キャラ → is_draft → 起き攻め 13 → マス 2 ＋ starter → DR の整合 → 数値 → enum → 自由文 ・メディア → situation → tags → recipe → 必須欄 → finalize。
- 課題の積み方は、既存の 2 つの形をそのまま使った。field ヘルパ経由のものは `rr *RowResult`、直接積むものは `add` クロージャ（既存の `validateC15RequiredForPublished` と同じ形）。どちらも同じ `rr.Issues` に追記する。
- 変えた制御の形は 2 つ。どちらも同値である。
  - `checkOkiDRConsistency`: `if !c.IsDraft { … }` を `if c.IsDraft { return }` にした
  - `decodeRecipe` ・`decodeTags`: JSON エラーのときのフラグ `recipeParsed` ／ `else` を早期の `return` にした
- 文言 ・コード ・重大度の文字列リテラルは、移しただけで 1 つも書き換えていない。

## 4. 破壊確認（§4.4）

切り出した関数を一時的に壊し、`go test -count=1 ./internal/service/comboio/csvcore/` を回した。

```
== 破壊 1: decodeSituation と decodeTags の呼ぶ順を入れ替える
 internal/service/comboio/csvcore/validate.go | 2 +-
EXIT=1
--- FAIL: TestDecodeRowGolden (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/service/comboio/csvcore	0.011s
== 破壊 2: decodeRecipe の JSON エラー後の return を消す
 internal/service/comboio/csvcore/validate.go | 1 -
EXIT=1
--- FAIL: TestDecodeRow_UncoveredBranches (0.00s)
--- FAIL: TestDecodeRowGolden (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/service/comboio/csvcore	0.015s
== 戻した後
(git status --short ここまで)        ← 空
```

**破壊 1（積む順）を拾ったのは golden だけである。** 既存のテストは狙った 1 点を見るため、すべて緑のまま通った。

## 5. 変更の統計（`git diff --stat 597f937`。新規のファイルが `+` だけかを読んだ）

Phase C の取り込みの後（`888b733`）の値（レビュー 低-2 で、完了報告のコミット前の値から差し替えた）:

```
 docs/progress/M52-06-completion-report.md          |  253 +
 docs/progress/m52-06-review.md                     |   89 +
 .../comboio/csvcore/decode_row_branches_test.go    |   16 +-
 .../comboio/csvcore/decode_row_golden_test.go      |   97 +
 .../csvcore/testdata/decode_row_golden.json        | 6006 ++++++++++++++++++++
 .../csvcore/testdata/decode_row_golden_input.csv   |   35 +
 internal/service/comboio/csvcore/validate.go       |  264 +-
 7 files changed, 6645 insertions(+), 115 deletions(-)
```

（Phase D で `progress-log.md` に追記し、設計伝達レポートを足すので、最終の統計はこの 2 ファイル分だけ増える。）

- 新規の 3 ファイルは `+` だけ。作る前に同名が無いことを `ls` で確かめた。
- deletions があるのは既存の 2 ファイル（分割 ／ 注記）だけ。
- `csvcore` の外の prod は変えていない。

## 6. テスト（段 (ii)）

出力はすべてファイルへ全量落とし、`EXIT=` と件数を数えた。基準値は着手基点 `597f937` で同じコマンドを回した値。

### 6.1 段 (ii) の全数（Phase A の後・`704de97`）

```
make test-go-debug > after-go.txt 2>&1; echo "GO EXIT=$?"          → GO EXIT=0
  ok=71 ・FAIL 行（^--- FAIL|^FAIL）=0 ・no test files=8           （基準値 ok=71 ・FAIL=0 ・no test files=8）
make test-web > after-web.txt 2>&1; echo "WEB EXIT=$?"            → WEB EXIT=0
  Test Files  255 passed (255) ／ Tests  3349 passed (3349)        （基準値 同じ）
make e2e > after-e2e.txt 2>&1; echo "E2E EXIT=$?"                 → E2E EXIT=0
  463 passed (9.2m) ・✘ 0 件                                       （基準値 463 passed (10.0m)）
make test-go > after-go-nodebug.txt 2>&1; echo "GO-NODEBUG EXIT=$?" → GO-NODEBUG EXIT=0
  ok=70 ・FAIL=0 ・no test files=9
go vet ./... > after-vet.txt 2>&1; echo "VET EXIT=$?"             → VET EXIT=0（出力なし）
```

### 6.2 段 (ii)（Phase C の取り込みの後・`ee52a30`＝**本サブの段 (ii) の記録はこれ**）

```
make test-go-debug > c-go.txt 2>&1; echo "GO EXIT=$?"              → GO EXIT=0
  ok=71 ・FAIL 行=0 ・no test files=8                                （基準値と一致）
make test-web > c-web.txt 2>&1; echo "WEB EXIT=$?"                → WEB EXIT=0
  Test Files  255 passed (255) ／ Tests  3349 passed (3349)        （基準値と一致）
make e2e > c-e2e.txt 2>&1; echo "E2E EXIT=$?"                     → E2E EXIT=0
  463 passed (9.3m) ・✘ 0 件                                       （基準値と一致）
make test-go > c-go-nodebug.txt 2>&1; echo "GO-NODEBUG EXIT=$?"   → GO-NODEBUG EXIT=0
  ok=70 ・FAIL=0 ・no test files=9
go vet ./... > c-vet.txt 2>&1; echo "VET EXIT=$?"                 → VET EXIT=0（出力 0 バイト）
```

- 取り込みの後の `--dump` の差も 0（`DUMP-SAME`）。中-1 で足した golden の期待値は**分割前の実装で生成し**、分割後の実装で緑（§10.2）。

### 6.3 常設の検査（リリース系の 5 本を除く 19 本・Phase A の後）

```
check-artifact-integrity EXIT=0（1 本目）
check-browser-storage-keys EXIT=0 ／ check-code-doc-refs EXIT=0 ／ check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0 ／ check-doc-inventory EXIT=0 ／ check-doc-refs EXIT=0 ／ check-enum-sync EXIT=0
check-followup-backlog EXIT=0 ／ check-go-test-count1 EXIT=0 ／ check-import-order EXIT=0
check-instruction-format EXIT=0 ／ check-md-emphasis EXIT=0 ／ check-migration-license EXIT=0
check-playbook-index EXIT=0 ／ check-progress-log-index EXIT=0 ／ check-public-snapshot EXIT=0
check-stop-discipline EXIT=0 ／ check-third-party-attribution EXIT=0
```

この表は完了報告を書く前に回した値である。完了報告を入力に取る検査を書いた後に回し直した値は §10.3 に書く。

## 7. 判断したこと ・推測で進めた点

- 推測で選んだもの（§9.2）:
  - 切り出した関数の名前
  - 置き場（同じ `validate.go`）
  - golden の入力の行と、3 通りの設定
  - golden の出力の形（JSON）
  - 一時の全数キャプチャのやり方
- **課題を積む先の渡し方**: 複数案を比べた。
  - (a) `rr` と `add` を関数の性質で使い分ける ← **採用**
  - (b) すべて `rr` に揃え、`RowResult` に非公開のメソッドを足す
  - (c) 課題のスライスを返して呼び手で連結する
  - (a) は既存の 2 つの形（field ヘルパ ／ `validateC15RequiredForPublished`）をそのまま使えて、新しい形を持ち込まない。(c) は積む順の責任が呼び手へ移り、崩れやすい。
- **golden の期待値の比べ方**: 書き出しの golden の `assertExportGolden` は失敗の文言が「書き出しの出力が変わった」なので、使い回さずに同じ形で書いた。環境変数は同じものを使う。
- **一時の全数キャプチャのために、prod を一時的に書き換えた**（コミットしていない。§2.2 の手順で毎回戻し、`git status` で確かめた）。

## 8. 設計伝達レポートへ渡すもの（§7.4）

- 前後の複雑度 ・行数 ・カバレッジ: §3.4。段 0 の比較の差: 0（§2）。識別子の多重集合の差: 0（§3.1）。
- 設計書の `<pkg>/<file>.go` の行: `docs/design/` に `csvcore/validate.go` を指す行は無い（§3.3 (4)）。設計卓が直すものは無い。

## 9. ■ 併せて更新が要るもの

- 消費した番号（CHANGE ・マイグレ）: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md` ・`code-facts.md`: 再生成しない（§7.4・`D-979`）。`code-facts` に `decodeRow` の所在の行があれば、設計卓の再生成で `validate.go` の新しい関数が載る。
- 記録の状態: `progress-log` の索引行を追記した ／ 設計伝達レポートを作った（§10.3）。

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

fresh subagent（fork ではない）がレビューし、`docs/progress/m52-06-review.md` を作った。**高 0 ／ 中 1 ／ 低 3 ＝ 全 4 件。** レビュアーは次のことを独立に確かめた。

- 元の `decodeRow` と 1 行ずつ突き合わせた（積む順 ・文言 ・コード ・重大度 ・早期 return の同値）。
- scratch に写したツリーで、旧実装に golden を当てた（緑）。
- 呼ぶ順の入れ替えを 11 通り試した（9 通り赤 ・1 通りビルド不可 ・**1 通り緑＝中-1**）。

再レビューはしていない（往復 1 回。上限 2 回の内）。

### 10.2 Phase C（取り込み・自動トリアージ）

**全 4 件を採用した。不採用は 0 件。「高」の不採用も 0 件。** 採否と理由はレビュー報告書の末尾「取り込み結果（自動トリアージ）」に置いた。

| 指摘 | 処置 |
|---|---|
| 中-1 golden が is_draft と前後の段の積む順を固定しきれていない | 入力を 2 行足した（`order_draft_flag` ・`order_draft_flag_lookup`）。期待値は分割前の `validate.go`（`597f937`）に一時的に差し替えて生成し、戻した後に分割後の実装で緑を確かめた。指摘の 2 通りの入れ替えは、どちらも `TestDecodeRowGolden` が赤（`--- FAIL`）。戻した後の `git status --short` は golden の 2 ファイルだけ（`ee52a30`） |
| 低-1 §2.1 の行数 | §2.1 を直した |
| 低-2 §5 の統計の時点 | §5 を取り込みの後の値に差し替えた |
| 低-3 `decodeNumericFields` の godoc | 対象の列と、値域を見る ／ 見ない列を正しく書いた（`ee52a30`） |

停止の記録（§J 行の原稿）は**なし**（未解消の指摘が無い）。

### 10.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾に索引行（`### M52-06: …（2026-10-14）`）を追記した。
- 設計伝達レポート `docs/handover/design-reports/20261014-m52-06-design-exceptions.md` を作った（§2 は 0 件）。
- 完了報告を書き終えた後に回し直した検査は、このコミットの直前の値として下に貼る。

```
（完了報告 ・progress-log ・設計伝達レポートを書き終えた後に回し直した値。リリース系の 5 本を除く 19 本）
check-artifact-integrity EXIT=0（1 本目）
check-browser-storage-keys EXIT=0 ／ check-code-doc-refs EXIT=0 ／ check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0 ／ check-doc-inventory EXIT=0 ／ check-doc-refs EXIT=0 ／ check-enum-sync EXIT=0
check-followup-backlog EXIT=0 ／ check-go-test-count1 EXIT=0 ／ check-import-order EXIT=0
check-instruction-format EXIT=0 ／ check-md-emphasis EXIT=0 ／ check-migration-license EXIT=0
check-playbook-index EXIT=0 ／ check-progress-log-index EXIT=0 ／ check-public-snapshot EXIT=0
check-stop-discipline EXIT=0 ／ check-third-party-attribution EXIT=0
bash scripts/check-md-emphasis.sh docs/progress/M52-06-completion-report.md docs/progress/m52-06-review.md
  → EXIT=0 ・検出 0 行
```
