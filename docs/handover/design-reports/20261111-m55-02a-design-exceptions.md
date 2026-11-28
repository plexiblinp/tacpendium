# 設計伝達レポート（例外レポート） — `M55-02a`（seed の生成器が `character_data/*.csv` の 26 列目 `feature_ja` を受け取れるようにする）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-11。`/ipf M55-02a` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M55-02a-seedgen-accept-feature-column.md` v1.0.0 |
| 実装コミット | ブランチ `claude/gracious-wright-c13oel`（push 済み）。着手基点 `2c82524`。実装 `bd4be47` → precheck `1507ae9` → 参照の是正 `b1cbadd` → 取り込み `eeb9a9e` ほか |
| 関連 | 完了報告 `docs/progress/M55-02a-completion-report.md` ／ レビュー `docs/progress/m55-02a-review.md` |
| レビュー集計 | 高 1 / 中 4 / 低 4 ＝ 全 9 件。採用 9 / 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。中-4 は Phase D の欄（索引行 ・本レポート ・検査の再実行）で、Phase D で満たした |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0（標準ライブラリ `errors` の import だけ）／ `migrations/` ・`character_data/` ・`web/` ・`internal/{api,service,repository,model,infra}/` ・`docs/design/` ・`followup-backlog.md` ・`go.mod` の差分 0 |
| Plan の承認 | 2026-11-11。撤退条件（§9.3）には当たらなかった。未決事項は無く、推測で決めた 3 点を Plan に明示した |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-1（受け入れる列の形と、誤りの文言を保った理由）。§6 の CHANGE（`DES-003` の列契約）の材料である。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

API 経路の新設 ・変更は無い。

### §1-1 `character_data/*.csv` の列の受け入れ（`internal/seedgen/csv.go` `Read` ・`checkHeader`）

| 入力 | 結果 |
|---|---|
| ヘッダが 25 列（`csvColumns` と名前がすべて一致） | 読む（従来どおり） |
| ヘッダが 26 列で、1〜25 列目が `csvColumns`、26 列目が `feature_ja`（前後の空白は許す） | 読む。**26 列目の値は捨てる**（`MoveRow` に持たない ・生成物に出さない） |
| ヘッダが 26 列で、26 列目の名前が `feature_ja` でない | `header column 26 = "<名前>", want "feature_ja"` で止まる |
| ヘッダの列の数が 25 でも 26 でもない（24 ・27 ・4 列 等） | `read header: record on line 1: wrong number of fields` で止まる（**文言は従来と同じ**） |
| データの行の列の数がヘッダと違う（26 列のヘッダに 25 列の行、25 列のヘッダに 26 列の行 等） | `line N: record on line N: wrong number of fields` で止まる（従来と同じ型） |

- **列の数を決めていた場所は 1 か所だけだった**（`csv.go` の `cr.FieldsPerRecord = len(csvColumns)`。ヘッダもデータの行も 25 列に強制していた）。直した後は次の形になる: ヘッダは 25 を既定として読む。`ErrFieldCount` であっても列の数が 26 のときだけ受け入れる。そのあと `FieldsPerRecord = len(header)` とし、データの行をヘッダと同じ列の数に強制する。
- **★`FieldsPerRecord` を 0 や -1 にしなかった理由**: 常設の golden `TestRunGolden`（ケース `broken-csv`＝4 列のヘッダ）が、上の表の 4 行目の文言を凍結しているため（`cmd/seedgen/testdata/run_golden.json:1040`）。0 や -1 にすると文言が `header has 4 columns…` に変わり、golden が赤になる。
- 列名の定数は `internal/seedgen/model.go` の `csvColumnFeatureJA`。`csvColumns`（必ず在る 25 列の表）には入れていない。
- 根拠のテスト: `internal/seedgen/csv_feature_column_test.go`（`TestRead_*` 6 本 ・`TestCheckHeader_ColumnCount`）／ `cmd/seedgen/run_feature_column_test.go`（`TestRunFeatureColumnSameAsTwentyFive`）。
- **生成物の差 0 の実測**: 全 32 キャラ ・2827 行。26 列の写しと 25 列の元で、`[]MoveRow` ・`Generate` の up/down ・`Stats` が一致した（up 596242 bytes）。run の 61 ケースでは外形が一致した。そのうち SQL を書き出したケースは 21 で、SQL は 40 本である。

⇒ **`DES-003` の `character_data/*.csv` の列契約の注記（365 行付近の「24 → 25 列」の段落）に、次を明文化してほしい**: 「必須の 25 列 ＋ 末尾に任意の `feature_ja`（26 列）。26 列目の名前が違えば止める ・列の数が 25 でも 26 でもなければ止める ・データの行はヘッダと同じ列の数。26 列目は `M55-02` まで生成器が読んで捨てる」。

### §1-2 `character_data/*.csv` を読むものの一覧（指示書 §4.2）

| 読み手 | 26 列で | 対応 |
|---|---|---|
| `cmd/seedgen`（`loadRows` → `seedgen.ReadFile`） | 読める | 本サブで直した（seedgen の側で） |
| `internal/infra/migration/migrate_m4305_test.go` ・`migrate_m4808_test.go`（`seedgen.ReadFile`） | 読める | 変更なし |
| `internal/infra/migration/csv_db_sync_test.go`（2 本。`csv.NewReader` の既定・位置で引く 0〜24 ・ヘッダの名前を確かめる） | 読める | 変更なし |
| `internal/infra/migration/helpers_test.go` `csvMoveCodes`（`FieldsPerRecord=-1`・列 1） | 読める | 変更なし |
| `web/src/features/combo/seedRoster.fixture.ts`（RFC4180 の parser・名前で引く） | 読める | 変更なし |
| `web/src/features/moves/moveOrderDictionary.test.ts`（`split("\n")` と `split(",")`・名前で引く） | **`feature_ja` に改行が入らない限り読める**（カンマが入っても前の列の位置はずれない。改行が入ると 1 レコードが 2 行に割れる。**外部ツールは改行を出さない**＝開発者の確認） | 変更なし（`web/` を触ると E2E 全数の段に入るため）。**§4-1 に残課題として置いた** |
| `.claude/commands/precheck_seed_data.md`（AI が読む説明文） | 説明が「23 列」のまま 2 段失効していた | **直した**。列の数を写さず、正本（`csvColumns` ・`csvColumnFeatureJA`）を指すようにした。`feature_ja` は突合の対象外であること、値に改行が入りうることも書いた。あわせて `first_hit_startup` にも D-181 の警告が当たることを明記した（レビュー 高-1 ・中-1） |
| `scripts/` ・`.github/workflows/` | CSV を読まない | — |

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

なし（Plan は未決事項なしで承認された）。

### 3-2 推測で進めた点（指示書 §9.2）

| 点 | 判断 |
|---|---|
| 名前 | 定数 `csvColumnFeatureJA`、テストのファイル `csv_feature_column_test.go` ・`run_feature_column_test.go` |
| 26 列の写しの置き場 | `testdata/` へファイルとして置かず、テストの中で実 CSV（32 キャラ）から作った。写しが古くならないため |
| precheck の失効の是正 | 本サブに含めた（指示書 §4.2「決め打ちしているものは直す」に当たるため） |
| コードのコメントで後続のサブを指す名前 | `M55-overview` §3（サブ構成）と書いた。`M55-02` と書くと、指示書がまだ無いため `check-code-doc-refs.sh` が「指す先が無い SUB」として赤にする |

## §4 設計担当が未把握の残課題・申し送り

- **§4-1 新規登録の候補（急がない）**: スラッグ `move-order-dictionary-test-csv-newline-split`
  - 何が起きるか: `web/src/features/moves/moveOrderDictionary.test.ts:66-72` の `loadCsvMoves` は、seed の CSV を `split("\n")` ・`split(",")` で読んでいる。`feature_ja` に改行（引用された 1 フィールド）が入ると、1 レコードが 2 行に割れ、偽の技の行ができる（赤になるか、誤った緑になる）。
  - **起きる経路はほぼ無い**（2026-11-11 開発者の確認）: **外部ツールは改行を扱わない**。改行入りの特徴を保存する手段が無く、ツールの出力には改行が入らない。⇒ 起きうるのは、CSV を手で開いて特徴に改行を書き込んだときだけである。⇒ 26 列の CSV へ置き換える前に、このテストを直す必要は無い。
  - 再現条件: 同テストが読む `jamie.csv` ・`ryu.csv` のいずれかの行で、`feature_ja` が改行を含む（手で編集した場合）。
  - 割付の候補: 急がない（ついでがあれば）。直すなら、同じフォルダの `seedRoster.fixture.ts` の `parseCsv`（RFC4180）へ寄せる。登録しない判断もありうる。
- **§4-2 外部ツールの実物の確認（済）**（2026-11-11 開発者の手動確認）: ツールが出した 26 列の CSV で、生成器の出力が今の 25 列の CSV と一致した。
  - A.K.I.: 72 行。26 列目は全行が空欄
  - 豪鬼: 107 行。特徴に `無敵, 対空` ・`"突進" 系` を含み、どちらも正しく引用されていた
  - どちらも up/down の SQL がバイト単位で一致した（差 0）。先頭 25 列の値の差は 0、26 列目のヘッダは `feature_ja`、BOM は無い
  - 開発者が `/tmp` で作った改行入りの検証用の写しも、生成器は正常に終わり、差は 0 だった
- **§4-3 外部ツール担当への連絡**: 「本体の生成器は 26 列（末尾 `feature_ja`）を読めるようになった」（指示書 §10。開発者経由）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 2c82524 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` は空
- `git diff --stat 2c82524 -- migrations/ character_data/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` は空
- 常設の golden（`run_golden.json` ・`main_exit_golden.json` ・`internal/seedgen/testdata/*.sql`）は diff に無い。`TestRunGolden` ・`TestMainExitGolden` ・`TestResolveCharacterGolden` ・`TestGolden_*` は緑
- `parseRow`（`internal/seedgen/csv.go`）と `MoveRow`（`model.go`）は不変

## §6 CHANGE 起票のたたき台

- [ ] `DES-003`: `character_data/*.csv` の列契約を **25 → 26 列**（必須 25 ＋ 末尾に任意の `feature_ja`）にする。§1-1 の表の 5 行（受け入れ ・止める条件と文言）と「26 列目は読んで捨てる（`M55-02` まで）」を反映する。365 行付近の「★『次に列が増えたとき』の反映先が機構化されていない」の注記に、今回の写し先を足す。写し先は `precheck_seed_data.md` の列の節で、件数を写さず正本を指す形にした。
- [ ] （任意）`SUPP-001` §5.5.9 の常設の golden の節。`TestRunGolden` が誤りの文言を凍結しているため、入力の契約を広げるサブは文言を保つ形を選ぶ必要がある（§7-1）。
- 番号は起票時に registry で採番。マイグレは新規作成していない。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は設計担当による `retrospective-log` へのバッチ反映）。

- **§7-1 入力の受け入れを広げる変更では、golden が凍結した「止まるときの文言」を先に読む。** 受け入れる形を広げるとき、一番単純な実装（例＝`FieldsPerRecord = -1`）は**拒否の経路の文言**を変えやすい。拒否の経路は受け入れの経路の外にあるので、「受け入れが増えただけ」と思っていると見落とす。golden を持つ CLI では、誤りの文言の凍結を `grep '"err"'` で先に確かめる。
- **§7-2 テストの比較から入力を外すときは、パスではなく「生成器が書かない種類」（拡張子）で決める。** テストのケースは入力の置き場を動かしたり、入力から派生のファイルを作ったりする。初回の実装はパスで外していて、2 種のケースで赤になった。
- **§7-3 呼び名の見出しを書き換えるときは、同じファイルの中のその呼び名を `grep` で全数拾う**（レビュー 高-1。`E-118` と同型）。本サブは見出し「末尾 3 列(新列)」を書き換えたとき、本文に残る「新列 3 本」3 か所の定義を外した。
