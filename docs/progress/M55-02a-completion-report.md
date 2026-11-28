# M55-02a 完了報告——seed の生成器が `character_data/*.csv` の 26 列目（`feature_ja`）を受け取れるようにする

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M55-02a-seedgen-accept-feature-column.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M55-02a-review-checklist.md` v1.0.0 |
| ブランチ | `claude/gracious-wright-c13oel`（セッションの開始時から claude/ ブランチだったため、`git switch -c` は打っていない） |
| 着手基点 | `2c82524` |
| コミット | 実装 ＋ テスト `bd4be47` ／ precheck の記述 `1507ae9` ／ コメントの参照の是正 `b1cbadd` ／ 取り込み・報告類は §10 |
| 作成 | 製造担当（Claude Code・`/ipf`）/ 2026-11-11 |

---

## 1. 要約

- **`internal/seedgen` の `Read` が、25 列の CSV と 26 列の CSV（末尾が `feature_ja`）の両方を読むようになった。** 26 列目の値は読んで捨てる。`MoveRow` に持たせず、生成物にも出さない。
- **26 列のときに 26 列目のヘッダ名が `feature_ja` でなければ止める。** 列の数が 25 でも 26 でもないヘッダも止める。そのときの誤りの文言は**従来と 1 バイトも変わらない**（cmd/seedgen の常設の golden が凍結している）。データの行は、ヘッダと同じ列の数であることを強制する。
- **生成物の差は 0。** リポジトリの全 32 キャラ（2827 行）で、26 列目を足した写しから作った生成物を 25 列の元から作ったものと比べた。`[]MoveRow` も up/down の SQL もバイト単位で一致した。`TestRunGolden` の全 61 ケースでも、run の外形（誤り ・標準出力 ・標準エラー ・書き出した SQL）が一致した。**常設の golden の期待は更新していない。**
- **`migrations/` ・`character_data/` ・`docs/design/` ・`web/` ・スキーマは変えていない**（§4 の diff）。

## 1.1 Plan の承認

Plan（`ExitPlanMode`）を提示し、開発者の承認を得てから実装に入った（2026-11-11）。Plan の中の「■ 未決事項」は「なし（推測で決めたもの 3 点）」とした。推測で決めた 3 点は §3.1 に書いた。

## 2. §3.3 着手前の確認の結果

### 2.1 列の数を決めていた場所（§3.3-1）

| 場所 | 着手時の形 | 直した後の形 |
|---|---|---|
| `internal/seedgen/csv.go` `Read` | `cr.FieldsPerRecord = len(csvColumns)`（=25）で、ヘッダを含む全レコードを 25 列に強制していた | ヘッダは 25 を既定として読み、`ErrFieldCount` であっても**列の数が 26 のときだけ受け入れる**。そのあと `cr.FieldsPerRecord = len(header)` として、データの行をヘッダと同じ列の数に強制する |
| `internal/seedgen/csv.go` `checkHeader` | `len(header) != 25` なら止め、25 列の名前を照合する | 25 列の名前の照合はそのまま。26 列のときは `header[25]`（`TrimSpace` の後）が `feature_ja` であることを確かめる |
| `internal/seedgen/model.go` `csvColumns` | 25 列 | **変えていない**（「必ず在る列」の表として残す）。任意の 26 列目は定数 `csvColumnFeatureJA` として別に持つ |
| `parseRow` | 位置で引く（`g(0)`〜`g(24)`） | 変えていない（26 列目は参照しない） |

**★文言を保つ形にした理由**: `FieldsPerRecord` を 0 や -1 にすれば実装は単純になる。しかし `TestRunGolden` のケース `broken-csv`（4 列のヘッダ）が凍結している文言 `character_data/broken.csv: read header: record on line 1: wrong number of fields` が `header has 4 columns…` へ変わり、常設の golden が赤になる。指示書 §2.3 は「差が出たら本サブの不具合として止める（期待を更新しない）」と定めているため、この案は採らなかった。

### 2.2 `character_data/*.csv` を読むものの全数（§3.3-2 ・§4.2）

走査に使ったコマンド: `grep -rln "character_data" --include=*.go --include=*.sh --include=*.py --include=*.ts --include=*.yml --include=*.yaml --include=Makefile --include=*.mk . .github .claude`（`node_modules` は除いた）。当たった 47 ファイルを 1 本ずつ見て、実際に CSV を読むものを分けた。コメントで触れるだけのものは表から外した。

| 読み手 | 列の数の扱い | 26 列で | 本サブでの対応 |
|---|---|---|---|
| `cmd/seedgen/main.go` `loadRows` → `seedgen.ReadFile` | seedgen と同じ | 読める（本サブで直した） | seedgen の側で直した |
| `internal/infra/migration/migrate_m4305_test.go` ・`migrate_m4808_test.go` → `seedgen.ReadFile` | 同上 | 読める | 変更なし |
| `internal/infra/migration/csv_db_sync_test.go`（2 本） | `csv.NewReader` の既定（ヘッダの列の数に合わせる）。添字 0〜24 を位置で引き、ヘッダの名前を確かめる | 読める | 変更なし |
| `internal/infra/migration/helpers_test.go` `csvMoveCodes` | `FieldsPerRecord = -1`。列 1 だけ読む | 読める | 変更なし |
| `web/src/features/combo/seedRoster.fixture.ts` | RFC4180 の parser。名前で列を引く | 読める | 変更なし |
| `web/src/features/moves/moveOrderDictionary.test.ts` | `split("\n")` と `split(",")`。名前で列を引く。使う列はどれも 26 列目より前にある | **`feature_ja` に改行が入らない限り読める**（カンマが入っても前の列の位置はずれない。引用された値に改行が入ると 1 レコードが 2 行に割れる＝レビュー 中-2 で訂正） | 変更なし（`web/` を触ると E2E 全数の段に入るため）。残課題として設計伝達レポート §4-1 に置いた |
| `.claude/commands/precheck_seed_data.md` | AI が読む説明文。**「23 列」と書いたまま失効していた**（着手時は 25 列） | 説明が 2 段古い | **直した**（`1507ae9` ・取り込み `eeb9a9e`）。列の数を写さず、正本（`csvColumns` ・`csvColumnFeatureJA`）を指すようにした。`feature_ja` は突合の対象にしないこと ・値に改行が入りうることも書いた。あわせて「新列 3 本」の定義を見出しへ戻し、`first_hit_startup` にも D-181 の警告が当たることを明記した（レビュー 高-1 ・中-1） |
| `scripts/check-migration-license.sh` ・`scripts/public-snapshot-manifest.txt` | パスを挙げるだけで、CSV は読まない | 影響なし | — |
| `.github/workflows/` | 当たりは 0 件 | — | — |

**⇒ §9.3 の撤退条件には当たらない。** 生成器の外（SQL の形 ・マイグレの生成 ・取り込みの API）で列の数を決め打ちしているものは無い。SQL は `MoveRow` から作られる。

**Codex の派生物**: `.agents/skills/tacpendium-manufacturing-workflow/SKILL.md` は `precheck_seed_data` を名前で挙げるだけで、本文は写していない。⇒ 同期は要らない（`grep -n "precheck\|23 列"` で確かめた）。

### 2.3 golden と入力の写し（§3.3-3）

- `cmd/seedgen/testdata/character_data/`（9 キャラ）＋ `run_golden.json` ・`main_exit_golden.json`（`TestRunGolden` ・`TestMainExitGolden`）
- `internal/seedgen/testdata/*.sql`（`TestGolden_*`）・`TestResolveCharacterGolden`
- SUPP-001 には §5.5.9 という番号の節が 2 つある。常設の golden の節は 1792 行目の方である。

### 2.4 基準値（§3.3-4。着手基点 `2c82524`・実装の前）

```
make test-go-debug  → EXIT=0 ／ "--- FAIL|^FAIL" 0 件 ／ ok 73 パッケージ
make test-web       → EXIT=0 ／ Test Files 311 passed (311) ／ Tests 4519 passed (4519)
```

## 3. 実装（as-built）

| ファイル | 内容 |
|---|---|
| `internal/seedgen/csv.go` | `Read` ・`checkHeader` を §2.1 の形に直した。`errors` を import した |
| `internal/seedgen/model.go` | 定数 `csvColumnFeatureJA = "feature_ja"` を足した。godoc には、任意であること ・読んで捨てること ・保存は後続のサブであること ・名前が違えば止める理由を書いた。`csvColumns` の見出しのコメントは「必須の 25 列 ＋ 任意の 26 列目」に直した |
| `internal/seedgen/csv_feature_column_test.go`（新規） | §5 の単体テスト 5 本 ＋ 実データでの等価 1 本 |
| `cmd/seedgen/run_feature_column_test.go`（新規） | `runCases()` の全ケースを 25 列 ／ 26 列の入力で回し、外形が同じことを確かめる |
| `.claude/commands/precheck_seed_data.md` | 列の節の失効を直した（§2.2） |

### 3.1 設計判断と推測

- **推測: 名前**＝定数 `csvColumnFeatureJA`、テストのファイル `csv_feature_column_test.go` ・`run_feature_column_test.go`、関数 `withFeatureColumn` ・`addFeatureColumn` ・`runOneCaseWith`（指示書 §9.2）。
- **26 列の写しはテストの中で作り、`testdata/` へファイルとして置かなかった。** 案は (a) 写しをファイルで置く ／ (b) テストの中で作る、の 2 つ。(b) を採った。理由＝実 CSV（32 キャラ）と同期し続け、キャラが増えても写しが古くならない。(a) だと 32 本の重複したファイルを持つうえ、元の CSV を直すたびに写しも直す手番が要る。指示書 §2.1 は「`testdata/` に写しを置く」を見込みとして書いており、§3.3 で確かめる扱いである。
- **26 列目へ入れる値の見本**: 空 ・日本語 ・カンマを含むもの ・引用符を含むもの ・前後の空白 ・改行を含むもの。`encoding/csv` の Writer で引用して書き直すため、引用の形は元のファイルと違いうる。比べているのは読んだ後の値と生成物なので、比べる対象は変わらない。
- **cmd 側の比較から入力の CSV を外した。** 外し方は、パスではなく拡張子（`.csv`）で決めた。パスで決めると 2 つのケースで誤る: `data-dir-explicit` は置き場を `in/` へ動かす。`generate-invalid-*` の `badCategoryCSV` は、写しの見出しから `badcat.csv` を作る。生成器が書き出すのは `.sql` と索引の `.md` だけであり、CSV は書かない。⇒ 比べる対象は取りこぼさない。初回の実装はパスで外していて、この 2 種のケースで赤になった。それを見て直した。
- **`checkHeader` の列の数の誤り（`header has %d columns, want 25 or 26`）は、`Read` からは実際には届かない**（列の数の誤りは、その前に `encoding/csv` が止める）。それでも `checkHeader` 単体の契約として残した。文言は 25/26 に直した。

## 4. 変更の統計（着手基点から）

`git diff --stat 2c82524`（取り込みの前の時点。取り込みの後の値は §10）:

```
 .claude/commands/precheck_seed_data.md      |   9 +-
 cmd/seedgen/run_feature_column_test.go      | 113 ++++++++++++++++
 internal/seedgen/csv.go                     |  26 +++-
 internal/seedgen/csv_feature_column_test.go | 202 ++++++++++++++++++++++++++++
 internal/seedgen/model.go                   |  20 ++-
 5 files changed, 361 insertions(+), 9 deletions(-)
```

- **新規の 2 ファイルは `+` だけ**（deletions 0）。作る前に `ls` で同名のファイルが無いことを確かめた（`No such file or directory` × 2）。
- `git diff --stat 2c82524 -- migrations/ character_data/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` → **空**。

## 5. テスト（§5）

| 対象 | テスト |
|---|---|
| 25 列を読む | `TestRead_AcceptsTwentyFiveColumns` |
| 26 列（`feature_ja`）を読み、行が 25 列のときと DeepEqual になる（値は空 ・日本語 ・引用したカンマ ・空白）／ 26 列目のヘッダの前後の空白は許す | `TestRead_AcceptsFeatureColumnAndDropsIt` |
| 26 列目のヘッダが違うと止める（`feature_en` ・`feature` ・空 ・`notes`） | `TestRead_RejectsWrongFeatureHeader` |
| 24 列 ・27 列 ・4 列のヘッダで止まり、文言が従来と同じ | `TestRead_RejectsOtherHeaderColumnCounts` |
| データの行の列の数がヘッダと違うと止まる（26 列のヘッダに 25 ・27 列の行 ／ 25 列のヘッダに 26 ・24 列の行） | `TestRead_RejectsDataRowColumnCountMismatch` |
| **全 32 キャラの実 CSV で、26 列の写しから作った `[]MoveRow` ・`Generate` の up/down ・`Stats` が 25 列の元と同じ** | `TestRead_FeatureColumnCopyYieldsSameOutput`（ログ: `32 キャラ ・2827 行 ・up 596242 bytes で 25 列と 26 列の生成物が一致`） |
| **run の全ケースで、外形が 25 列と 26 列で同じ** | `TestRunFeatureColumnSameAsTwentyFive`（ログ: `61 ケース ・SQL 40 本で 25 列と 26 列の外形が一致`） |
| 常設の golden | 期待は更新していない（`run_golden.json` ・`main_exit_golden.json` ・`testdata/*.sql` は diff に無い）。§7 の全数で緑 |

## 6. 破壊確認（§4.3）

### 6.1 (1) 26 列目のヘッダの照合を外す

`checkHeader` の条件を `false && strings.TrimSpace(header[i]) != csvColumnFeatureJA` に一時的に書き換えた:

```
$ go test -count=1 -run 'TestRead_' ./internal/seedgen/ ; echo "EXIT=$?"
EXIT=1
--- FAIL: TestRead_RejectsWrongFeatureHeader (0.00s)
    csv_feature_column_test.go:97: 26 列目のヘッダ "feature_en" を黙って読んだ
    csv_feature_column_test.go:97: 26 列目のヘッダ "feature" を黙って読んだ
    csv_feature_column_test.go:97: 26 列目のヘッダ "" を黙って読んだ
    csv_feature_column_test.go:97: 26 列目のヘッダ "notes" を黙って読んだ
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/seedgen	0.064s
```

逆向きの `sed` で戻した後の `git status --short` → **空**。

### 6.2 (2) 受け入れる列の数を 26 列だけにする

`checkHeader` の条件を `if len(header) != len(csvColumns)+1 {` に一時的に書き換えた:

```
$ go test -count=1 ./internal/seedgen/ ./cmd/seedgen/ ; echo "EXIT=$?"
EXIT=1
"^--- FAIL" 63 件。うち常設の golden:
--- FAIL: TestResolveCharacterGolden (0.00s)
--- FAIL: TestMainExitGolden (0.03s)
--- FAIL: TestRunFeatureColumnSameAsTwentyFive (0.63s)
--- FAIL: TestRunGolden (0.19s)
25 列のテスト: --- FAIL: TestRead_AcceptsTwentyFiveColumns (0.00s)
文言の例: classify_m2207_test.go:90: ReadFile guile: /home/user/combomgr/character_data/guile.csv: header has 25 columns, want 25 or 26
FAIL	github.com/plexiblinp/tacpendium/internal/seedgen	0.024s
FAIL	github.com/plexiblinp/tacpendium/cmd/seedgen	0.855s
```

逆向きの `sed` で戻した後の `git status --short` → **空**。

## 7. 段 (ii) の自己テスト（取り込みの前）

触った面＝**Go のその他**（`internal/seedgen` ・`cmd/seedgen`）＋ **`.claude/` の文書**。出力はファイルへ全量を落とし、パイプを通さずに判定した。

```
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"   → EXIT=0 ／ grep -cE "^--- FAIL|^FAIL" → 0 ／ ok 73
make test-web     > web.txt 2>&1; echo "EXIT=$?"   → EXIT=0 ／ Test Files 311 passed (311) ／ Tests 4519 passed (4519)
go vet ./...      > vet.txt 2>&1; echo "EXIT=$?"   → EXIT=0
```

**★E2E 全数は回していない。** 理由: 触れたのが `internal/seedgen` ・`cmd/seedgen` ・`.claude/` だけであり、段の定め（`rules-work-map` §2.2）では要らない。バイナリの起動 ・設定の読み込みも変えていない。

```
$ git diff --stat 2c82524 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/
（出力なし）
```

**常設の検査**（1 本目は `check-artifact-integrity.sh`。`rules-machine-checks.md` の表の全数から、リリース系の 5 本〔`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme` ・`check-release-version`〕を除いた 22 本）: 1 回目は `check-code-doc-refs.sh` が EXIT=1 になった。私のコメントがまだ起票されていないサブ ID（`internal/seedgen/model.go:59` の `M55-02`）を指していたためである。`b1cbadd` でコメントを `M55-overview` §5 へ向け直し、EXIT=0 になった。残る 21 本は EXIT=0 だった。**報告類を書いた後の再実行は §10 に書く。**

## 8. ■ 併せて更新が要るもの

- **CHANGE**: 要る（`DES-003` の `character_data/*.csv` の列契約を 25 → 26 列にする。末尾の `feature_ja` は任意）。**起票と同時の反映は設計卓が受理の手番で行う**（指示書の CHANGE の行）。製造は番号を消費していない。⇒ registry への登録はなし。原稿は設計伝達レポート §6 に置く。
- **マイグレの連番**: 消費なし。
- **版を上げた文書**: なし。
- **`docs-map.md`**: 再生成しない（`D-979`）。
- **Codex の派生物**: 同期は要らない（§2.2）。
- **実施の状態**（progress-log の索引行 ・設計伝達レポート）は §10 に書く。

## 9. レビューと取り込み

- **レビュー**: fresh の general-purpose subagent に任せた（fork は使っていない）。報告書は `docs/progress/m55-02a-review.md`。
- **集計**: 高 1 / 中 4 / 低 4 ＝ 全 9 件。**採用 9 / 不採用 0。「高」の不採用 0 件**（エスカレーションは無し）。再レビューの往復 0 回（上限 2）。
- 各指摘の採否と理由は、レビュー報告書の末尾「## 取り込み結果（自動トリアージ）」に書いた。取り込みのコミット＝`eeb9a9e`。

| # | 要旨 | 採否 | 対応 |
|---|---|---|---|
| 高-1 | precheck の「新列 3 本」の定義が外れた（失効した記述） | 採用 | 見出しを「新列 3 本(`startup_basis` / `chain_cancel_total` / `fastest_unreachable`…)の読み方」に戻した |
| 中-1 | D-181 の警告から `first_hit_startup` が外れた | 採用 | `first_hit_startup` の箇条と D-181 の段落の両方に「同じ扱いで載せる」と書いた |
| 中-2 | `moveOrderDictionary.test.ts` は改行で割れる | 採用（文書） | §2.2 を条件付きに訂正した。設計伝達レポート §4-1 に followup の候補を置いた。`web/` は直していない（E2E 全数の段に入るため。指摘自身も「直す必要は無い」としている） |
| 中-3 | 常設の検査の本ごとの EXIT が無い ・出力が要約 | 採用 | §10 に、本ごとの `EXIT=` と、出力の逐語の抜粋を貼った |
| 中-4 | Phase D の欄が未着地 | 採用 | §10（索引行 ・設計伝達レポート ・検査の再実行） |
| 低-1 | 後続サブの指し方がそろっていない ・§5 より §3 | 採用 | コードと precheck の両方を `M55-overview` §3 にそろえた |
| 低-2 | precheck が「件数を写さない」と書きながら件数を書いている | 採用 | 列の節から件数と位置（24 ・25 ・26 列目）を外し、列名で書いた |
| 低-3 | 「61 ケース」の主張が強い ・cmd の見本に改行が無い | 採用 | 見本へ改行入りの値を足した。ログを「61 ケースで外形が一致。うち SQL を書き出したケース 21 ・SQL 40 本」に変えた |
| 低-4 | `checkHeader` の列の数の分岐にテストが無い | 採用 | `TestCheckHeader_ColumnCount` を足した |

## 10. 取り込み後の記録

### 10.1 段 (ii)（取り込み `eeb9a9e` の後に回し直した）

```
$ make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL|^FAIL" go-debug.txt ; grep -c "^ok" go-debug.txt
0
73
（抜粋）
ok  	github.com/plexiblinp/tacpendium/cmd/seedgen	1.067s
ok  	github.com/plexiblinp/tacpendium/internal/infra/migration	26.836s
ok  	github.com/plexiblinp/tacpendium/internal/seedgen	0.812s

$ make test-go > go.txt 2>&1; echo "EXIT=$?"          # 非 debug のビルド(段 (i) の全数)
EXIT=0
$ grep -cE "^--- FAIL|^FAIL" go.txt ; grep -c "^ok" go.txt
0
72

$ make test-web > web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  311 passed (311)
      Tests  4519 passed (4519)

$ go vet ./... > vet.txt 2>&1; echo "EXIT=$?"
EXIT=0
```

関係するテストの名前の出力（`go test -count=1 -v -run 'TestRunFeatureColumn|TestCheckHeader|TestRead_' ./internal/seedgen/ ./cmd/seedgen/`）:

```
--- PASS: TestRead_AcceptsTwentyFiveColumns (0.00s)
--- PASS: TestRead_AcceptsFeatureColumnAndDropsIt (0.00s)
--- PASS: TestRead_RejectsWrongFeatureHeader (0.00s)
--- PASS: TestRead_RejectsOtherHeaderColumnCounts (0.00s)
--- PASS: TestRead_RejectsDataRowColumnCountMismatch (0.00s)
    csv_feature_column_test.go:201: 32 キャラ ・2827 行 ・up 596242 bytes で 25 列と 26 列の生成物が一致
--- PASS: TestRead_FeatureColumnCopyYieldsSameOutput (0.05s)
--- PASS: TestCheckHeader_ColumnCount (0.00s)
--- PASS: TestRead_InvalidGameVersionFails (0.00s)
ok  	github.com/plexiblinp/tacpendium/internal/seedgen	0.053s
    run_feature_column_test.go:120: 61 ケースで外形が一致。うち SQL を書き出した(＝26 列の入力を読んで生成まで進んだ)ケース 21 ・SQL 40 本
--- PASS: TestRunFeatureColumnSameAsTwentyFive (0.44s)
ok  	github.com/plexiblinp/tacpendium/cmd/seedgen	0.439s
```

E2E 全数は回していない（§7 の理由）。`git diff --stat 2c82524 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` は取り込みの後も**出力なし**。

### 10.2 常設の検査（報告類を書いた後に回した。1 本目は `check-artifact-integrity.sh`）

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0        （情報提供型。「型に無いファイルなし」）
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

除いたもの＝リリース系の 5 本（`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme` ・`check-release-version`）。

**新規に作った報告書の閉じない強調**（`check-md-emphasis.sh <ファイル>`）: `docs/progress/M55-02a-completion-report.md` ・`docs/progress/m55-02a-review.md` ・`docs/handover/design-reports/20261111-m55-02a-design-exceptions.md` はいずれも EXIT=0、検出 0 行。

**★本節を書いた後に、完了報告を入力に取る 3 本**（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）**と `check-md-emphasis.sh`（本報告）を回し直した。** 結果は §10.4。

### 10.3 Phase D

- `docs/progress/progress-log.md` の末尾へ索引行 `### M55-02a: …（2026-11-11）` を追記した（追記だけで、既存の節は編集していない）。
- 設計伝達レポートを作った: `docs/handover/design-reports/20261111-m55-02a-design-exceptions.md`。§1 に列の受け入れの形 ・読み手の一覧、§6 に CHANGE の原稿（`DES-003` の列契約 25 → 26 列）を置いた。
- `docs-map.md` は再生成していない（`D-979`）。`followup-backlog.md` は編集していない（`D-838`）。followup の候補 1 件は、レポート §4-1 に置いた。
- 停止規律: 再レビューの往復は 0 回。未解消のまま止めた項目は無い（§J 行の原稿なし）。

### 10.4 本節を書いた後の再実行

本節（§10.4 ・§10.5 を含む）を書き終えた後に回した:

```
check-progress-log-index.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-md-emphasis.sh docs/progress/M55-02a-completion-report.md EXIT=0（検出 0 行）
```

### 10.5 最終の変更の統計

`git diff --stat 2c82524`（報告類を含む。コミット `cd422fe` の時点＝§10.4 ・§10.5 を書き込む前。本報告の行数だけがこの後に増える）:

```
 .claude/commands/precheck_seed_data.md             |  10 +-
 cmd/seedgen/run_feature_column_test.go             | 122 +++++++++
 .../20261111-m55-02a-design-exceptions.md          | 103 +++++++
 docs/progress/M55-02a-completion-report.md         | 302 +++++++++++++++++++++
 docs/progress/m55-02a-review.md                    |  84 ++++++
 docs/progress/progress-log.md                      |   6 +
 internal/seedgen/csv.go                            |  26 +-
 internal/seedgen/csv_feature_column_test.go        | 230 ++++++++++++++++
 internal/seedgen/model.go                          |  20 +-
 9 files changed, 894 insertions(+), 9 deletions(-)
```

新規のファイル（テスト 2 本 ・報告 3 本）はどれも `+` だけである。deletions 9 の内訳は、既存の `csv.go` ・`model.go` ・`precheck_seed_data.md` を書き換えた分である。

## 11. 開発者の手動確認（2026-11-11）

作業はすべて `tmp/` と `/tmp` で行った。`character_data/` には入れていない（26 列への置き換えは本サブの範囲外＝指示書 §1.3）。

| # | 確認 | 結果 |
|---|---|---|
| 1 | ツールの実物の 26 列の CSV（`tmp/aki.csv`）と、今の 25 列の CSV（`character_data/aki.csv`）を、それぞれ A.K.I. 1 キャラとして生成器に通す | どちらも正常に終わった。up/down の SQL はバイト単位で一致した（**差 0**）。72 データ行で、先頭 25 列の値の差は 0。26 列目のヘッダは `feature_ja`。BOM は無い。26 列目の値は全行が空欄 |
| 2 | 特徴の欄にカンマ ・引用符が入ったもの（`tmp/akuma.csv`。豪鬼）で、1 と同じ手順 | どちらも正常に終わり、SQL の**差 0**。107 データ行の先頭 25 列にも差は無い。`無敵, 対空` ・`"突進" 系` は正しく引用されて読めた。`/tmp` に作った改行入りの検証用の写しも、正常に終わり差 0 |
| 3 | 改行入りの特徴をツールで保存する | **作れない。ツールは改行を扱わない**（開発者の確認）。⇒ ツールの出力に改行は入らない |

⇒ followup 候補 `move-order-dictionary-test-csv-newline-split`（§2.2 ・設計伝達レポート §4-1）は「急がない」へ下げた。起きうるのは、CSV を手で編集して改行を入れたときだけである。設計伝達レポート §4-1 ・§4-2 も同じ内容に書き直した。

