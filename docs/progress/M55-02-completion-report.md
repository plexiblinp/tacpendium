# M55-02 完了報告——技の特徴のデータの受け口（別の表 ・差分 CSV の合わせ込み ・強度への継承 ・各言語の訳）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M55-02-move-feature-data.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M55-02-review-checklist.md` v1.0.0 |
| ブランチ | `claude/kind-shannon-2w857w`（セッションの開始時から claude/ ブランチだったため、`git switch -c` は打っていない） |
| 着手基点 | `45f7d3d` |
| コミット | 表のマイグレ `0218597` ／ 26 列目 ・継承 ・訳 `946ec05` ／ 合わせ込み `12e9547` ／ 投入マイグレの生成 ・一覧 `a7d38d7` ／ CLI のモード `b5464f1` ／ 固定 `c61424d` ／ 取り込み ・報告類は §9 |
| 作成 | 製造担当（Claude Code・`/ipf`）/ 2026-11-12 |

---

## 1. 要約

- **新しい表 `move_features`**（技 ・言語 ・文）を足した。マイグレは `000016_create_move_features`（層 A ・DDL だけ）。`internal/migrationpin/applied.sha256` に固定した。
- **生成器が 26 列目 `feature_ja` を持つようになった**（`MoveRow.FeatureJA`。前後の空白を落とす）。既存の生成器は読まないので、**今の入力から作る既存の生成物の差は 0**。全 32 キャラ・4 生成器（moves ・derived-backfill ・move-commands ・game-version）で確かめた。
- **強度への継承**（`internal/seedgen/feature.go`）。§F の 2 つの表（まとまり 10 例 ・継承 8 場面 27 行）を `testdata/m55-02/` へ原文のまま写し、テストの入力 ・期待値にした。`source` と `from` も一致する。同じまとまりに同じ強度の行が 2 つあれば止まる。
- **訳のファイル** `character_data/features/<言語>/<キャラ>.csv`（列 `move_code,source_ja,feature`）。対象は `en` ・`zh-Hans` ・`zh-Hant` ・`ko`。古い訳は `source_ja` で見つける。フォルダは作っていない。
- **新しいモード 3 つ**（`cmd/seedgen`）。
  - `-mode feature-merge`：差分 CSV を `character_data/<キャラ>.csv` の 26 列目へ合わせ込む。**1〜25 列目は 1 バイトも変えない**。全 32 キャラの写しで確かめた。
  - `-mode features`：特徴の投入マイグレを書く。
  - `-mode feature-todo`：訳の要る行を CSV で出す。
- **`character_data/*.csv` ・適用済みのマイグレ ・`docs/design/` ・`docs/handover/`（設計伝達レポートを除く）・`web/` ・`internal/api` ・`internal/service` ・`go.mod` は変えていない**（§4 の diff）。特徴の投入マイグレの実物は作っていない（§1.3）。
- **【2026-11-12 追記】開発者に残っていたこと 2 つは、どちらも済んだ。**
  - (1) 手動確認：開発者がローカル側の担当に任せ、OK だった（§5.2）。
  - (2) 強度の語を持たない必殺技と、その OD 版：**継がない**（今のまま）と開発者が決めた（§9.3）。

## 1.1 Plan の承認（§9.4 の決めごと）

Plan（`ExitPlanMode`）を出し、開発者の承認を得てから実装に入った（2026-11-12）。§9.4 の 5 点と、Plan の段で見つかった 2 点（言語の数 ・CLI の golden）は、開発者が `AskUserQuestion` で次のとおり選んだ。

| # | 決めること | 開発者の選択（逐語の要旨） |
|---|---|---|
| §9.4-1 | 新しい表の形 | **推奨の形**＝`move_features(move_id, language, feature)`・PK `(move_id, language)`・`moves` への FK `ON DELETE CASCADE`・CHECK なし |
| §9.4-2 ＋ Q2 | 訳の置き場 ・言語 | `character_data/features/<言語>/<キャラ>.csv`。**訳の言語は `en` ・`zh-Hans` ・`zh-Hant` ・`ko` の 4 つ**（アプリの 5 言語に合わせる。指示書は 3 つと見込んでいた） |
| §9.4-3 | 古い訳の見つけ方 | 列 `source_ja`（設計卓の推しのとおり。Plan に書いて承認された） |
| §9.4-4 | 訳の要る行の出し方 | **別の書かないモード**（`-mode feature-todo`） |
| §9.4-5 | 投入マイグレの down | 既存のモード（game-version）と同じ形＝対象キャラの行を消すだけ。**up の前の行へは戻せない**（down のヘッダの注記と本報告 §3） |
| Q3 | CLI の golden | **usage と「不明な -mode」の誤りの文の両方を変え、変わった行と理由を報告する**。それ以外の差が出たら止める（§5.3） |

## 2. §3.3 着手前の確認の結果

| # | 結果 |
|---|---|
| 1 | M55-02a は `parseRow` で `rec[25]` を読んでいなかった（`internal/seedgen/csv.go`）。定数は `csvColumnFeatureJA`（`model.go`）。**`csv_feature_column_test.go` の 2 本が `MoveRow` の `DeepEqual` で「捨てる」を固定していた**ので、「持つ」に書き換えた（§3.1-4） |
| 2 | 鍵は `moves.id`（PK）と `UNIQUE (character_id, code)`。**利用者のラッシュ版の行を見分ける列は無い**（`category='rush_variant'`。seed のラッシュ版と同じ形）。⇒ 投入は (キャラ code, move_code) で `moves` を引く。CSV にある code の行だけに付くので、利用者の行には付かない |
| 3 | 最新は `000015`（全 30 ファイルが固定済み）。⇒ 表は **`000016_create_move_features`（層 A）**。投入は `NNNNNN_data_seed_move_features_*`（層 B）。**`scripts/check-migration-license.sh` の `GAME_TABLES` に新しい表が無かった**。そのままだと `_data_` の無い投入マイグレが通ってしまうので、表を足して陽性対照も 1 つ足した |
| 4 | アプリの接続は FK=ON（`internal/infra/db/db.go`）、マイグレの接続は FK=OFF（`migrate.go`）。**seed の技の行を消して作り直す up は無い**。up は INSERT ・UPDATE だけで、行を消すのは down だけ。down は番号の逆順に走るので、`move_features` が先に消える。**⇒ 撤退条件 1 には当たらない。** ただし、今後 `moves` を消す ・id を振り直すマイグレは `move_features` も明示して消すこと（`move_derivations` と同じ責務。000016 の up の注記 ・設計伝達レポート §1） |
| 5 | アプリの言語は **5 つ**＝`ja` ・`en` ・`zh-Hans` ・`zh-Hant` ・`ko`（`web/src/lib/language.ts:24` の `SUPPORTED_LANGUAGES`）。指示書の見込みは 4 つ（`zh-Hant` が無い）。⇒ Plan の Q2 として開発者に決めてもらった |
| 6 | `-mode` の値は 5 つ（moves ・derived-backfill ・move-commands ・aliases ・game-version）。ほかに `-chars`/`-out` の対 ・`-note` ・`-check` ・固定済み stem で止まる `refusePinned` がある。**モードの一覧を持つ設計書は無い**（`DES-003` は game-version だけ、`SUPP-001` にも一覧は無い）。実質の正本は `cmd/seedgen/main.go` 冒頭の godoc。⇒ 記述先は CHANGE の原稿で提案する（設計伝達レポート §6） |
| 7 | 基準値（着手基点 `45f7d3d`・実装の前）：`make test-go-debug` EXIT=0 ・FAIL 0 ／ `check-migration-license.sh` EXIT=0 |
| §9.3-2 | `character_data/*.csv` の 32 本は、どれも BOM なし ・LF ・末尾の改行あり ・25 列。引用は `marisa.csv:80` の 1 か所、末尾の空白は `kimberly.csv:27-28` の 2 か所。**⇒ `encoding/csv` で書き戻さず、元のバイトに 26 列目だけを継ぎ足すので、1〜25 列目を保てる。撤退条件 2 にも当たらない** |

## 3. 実装（as-built）

### 3.1 新しい表（`migrations/000016_create_move_features.up.sql`）

```sql
CREATE TABLE move_features (
    move_id  INTEGER NOT NULL REFERENCES moves(id) ON DELETE CASCADE,
    language TEXT    NOT NULL,
    feature  TEXT    NOT NULL,
    PRIMARY KEY (move_id, language)
);
```

down は `DROP TABLE move_features;`。形は `move_commands` と同じ（複合 PK ・CASCADE ・timestamps なし）。CHECK を付けなかったのは、言語が増えるため。`DES-003` の CHECK の例外の 3 条件のうち「値域が固定」に当たらない。

### 3.2 継承（`internal/seedgen/feature.go`）

- `FeatureGroupKey(moveCode, category) (key, strength)`。まとまりを作るのは `special` だけ。
  - 末尾の語が強度（light ・medium ・heavy ・od）なら、それを外した残りがキー。
  - 末尾に無ければ、2 番目以降で最初の強度の語を外す。
  - 先頭の語は強度と見なさない。
- `ResolveFeatures(charCode, rows) ([]ResolvedFeature, error)`。`ResolvedFeature{MoveCode, Value, Source, From}` で、`Source` は own ／ inherited ／ stopped ／ none。
  - 空の行は、弱 → 中 → 強 → OD の順で最初に値のある行を継ぐ。`-` の行は継承元にならない。
  - **同じまとまり ・同じ強度の行が 2 つ以上あれば止める。** 誤りの文には、キャラ ・キー ・強度 ・2 つの code が出る（例：`dupstr: 特徴のまとまり "x_y" に強度 light の行が 2 つある(x_light_y ・x_y_light)。…`）。
- 訳 ＝ `ReadFeatureTranslations` ・`LoadFeatureTranslations`（ファイルが無い言語は訳 0 件として扱い、止めない）・`BuildCharacterFeatures`。
  - 訳にも同じ継承を当てる。日本語で継いだ行は、訳でも同じ継承元の訳を使う。
  - **古い訳**（`source_ja` が今の日本語と違う）と**訳の無い行**（行が無い ・訳文が空）は投入しない。止めずに件数と code を出す。
  - 継承元でない ・CSV に無い move_code の訳の行は「使われない訳」として出す。
  - 訳のファイルが壊れているとき（ヘッダの誤り ・同じ move_code が 2 回 ・空の move_code）は止める。

### 3.3 新しいモード（`cmd/seedgen/feature_modes.go`）

| モード | 引数 | 出力 | 止める条件 |
|---|---|---|---|
| `feature-merge` | `-chars <1 キャラ> -diff <差分 CSV>` ［`-check`］ | 変わる行を 1 行ずつ出す（`line N code: "旧" → "新"`）。`-check` は書かずに件数だけ出す。書くときは同じフォルダの一時ファイルに書いてから rename する（`wrote … (N 行が変わった)`）。2 回目の実行は「変更なし」 | 差分のヘッダが `move_code,feature_ja` でない ／ 元の CSV に無い move_code ／ 差分に同じ move_code が 2 回 ／ 元の CSV ・差分が読めない。**止めたら元の CSV を書き換えない**（誤りの文の末尾に「元の CSV は書き換えていない」） |
| `features` | `-chars … -out NNNNNN_data_… -note …` ［`-check`］ | up ・down のマイグレ（既存の `writeOrCheck`）＋ キャラ ・言語ごとの「行 ／ 訳が無い ／ 古い訳 ／ 使われない訳」の件数と code | `-out` に `_data_` が無い ／ 固定済みの stem（`refusePinned`）／ CSV の検証（既存の `validate`）／ 同じ強度の 2 行 ／ 訳のファイルの誤り |
| `feature-todo` | `-chars … -todo <out.csv>` | 訳の要る行の CSV（`character_code,language,move_code,status,source_ja,old_source_ja,old_feature`。`status`＝`missing` ／ `stale`）＋ 上と同じ件数 | 上の `features` と同じ（CSV の検証 ・継承 ・訳のファイル）。マイグレの引数（`-out` ・`-note` ・`-index-report` ・`-migrations`）と `-check` は受けない |

- 投入の up は、まず対象キャラの `move_features` を消す。それから**言語ごとに 1 文**の `INSERT … SELECT m.id … CROSS JOIN (SELECT … UNION ALL …) v WHERE <キャラ> AND m.code = v.code` を書く。形は move_commands の生成と同じ。言語ごとに分けたのは、1 文の `UNION ALL` を技の数までに抑えるため（SQLite の複合 SELECT には上限がある）。
- down は対象キャラの `move_features` を消すだけ。**up の前の行へは戻せない**（前の値を記録していない。game-version の down と同じ扱い）。
- `-diff` ・`-todo` は、それぞれのモードの外では止まる。既存のモードの検査の順と文言は変えていない（新しいフラグを渡したときにだけ当たる）。

### 3.4 合わせ込み（`internal/seedgen/feature_merge.go`）

- 読むのは `encoding/csv`、書くのは**元のバイト列への継ぎ足しと差し替え**。各レコードの範囲は `csv.Reader.InputOffset` で、26 列目の始まりは `FieldPos` で取る。
  - 25 列の行には `,<値>` を足す。差分に無い行は `,` だけを足す。
  - 26 列の行で値が変わるものは、26 列目から後ろだけを差し替える。差分に無い行と、前後の空白を落とすと同じ値になる行は、バイトをそのまま残す。
  - 新しい値の引用は `encoding/csv` の規則に従う（要るときだけ）。行末（LF ／ CRLF）と、最後の行に改行が無いことも保つ。
- **書く前に読み直して自己検査する**（`verifyFeatureMerge`）。1〜25 列目の値が元と同じであること、26 列目が期待どおりであることを確かめる。外れたら書かない。

### 3.5 設計判断と推測（共通原則 3）

1. **推測：モード名** `features` ・`feature-merge` ・`feature-todo`、**フラグ名** `-diff` ・`-todo`（§9.2）。
2. **推測：`testdata/m55-02/` の置き場と名前**。golden の stem は `000099_data_seed_move_features_m5502_fixture`（`migrations/` には置かない）。
3. **推測：合わせ込みで書く値は前後の空白を落とした値**。差分 CSV で落として出すのも構わないとしている（§E の 5）ので、それに合わせた。
4. **`csv_feature_column_test.go` の M55-02a のテスト 2 本を書き換えた**（`TestRead_AcceptsFeatureColumnAndDropsIt` → `…AndKeepsIt`、`TestRead_FeatureColumnCopyYieldsSameOutput`）。どちらも「捨てる」を `MoveRow` の `DeepEqual` で固定していた。今は `FeatureJA` を除いて比べ、`FeatureJA` の値は別に確かめる。**「生成物の差 0」の主張は残し、moves 以外の 3 生成器にも広げた。**
5. **特徴のモードの CLI の golden は別のファイル**（`cmd/seedgen/testdata/run_feature_modes_golden.json`・`TestRunFeatureModesGolden`）に置いた。理由は 2 つ。
   - `TestRunFeatureColumnSameAsTwentyFive` は `runCases()` の全ケースを 25 列 ／ 26 列で回し、「外形が同じ」を主張する。特徴のモードは 26 列目を読むのが仕事なので、その主張の外にある。
   - 既存の `run_golden.json` の差を、モードの一覧の文言だけに抑えられる（Q3）。
6. **`feature-merge` の `-chars` は 1 キャラだけ**にした（差分 CSV はキャラごとに 1 本＝依頼 B の 5）。
7. **訳の行が継承元でない場合**（例：継いだ行の訳だけがある）は止めず、「使われない訳」として出す。止めると、日本語の側で継承元を変えたときに訳のファイルが古くなり、生成全体が止まってしまう。
8. **`move_features` は `forward_compat_v010_test.go` の `userRowTables` に入れていない。** 利用者が行を作る経路が無く、行を入れるのは seed の投入マイグレだけなので。表の数の注記（21 → 22 ・除く表 4 → 5）だけを直した。

## 4. 変更の統計（着手基点 `45f7d3d` から ・取り込みの前）

```
 cmd/seedgen/feature_modes.go                       | 190 ++++++++
 cmd/seedgen/main.go                                |  42 +-
 cmd/seedgen/run_feature_modes_test.go              | 153 ++++++
 cmd/seedgen/testdata/main_exit_golden.json         |  10 +-
 cmd/seedgen/testdata/run_feature_modes_golden.json | 527 +++++++++++++++++++++
 cmd/seedgen/testdata/run_golden.json               |   4 +-
 .../infra/migration/forward_compat_v010_test.go    |   5 +-
 .../infra/migration/migrate_m5502_seed_test.go     |  84 ++++
 internal/infra/migration/migrate_m5502_test.go     | 140 ++++++
 internal/infra/migration/migrate_test.go           |   1 +
 internal/migrationpin/applied.sha256               |   2 +
 internal/seedgen/csv.go                            |  14 +-
 internal/seedgen/csv_feature_column_test.go        |  62 ++-
 internal/seedgen/feature.go                        | 345 ++++++++++++++
 internal/seedgen/feature_merge.go                  | 235 +++++++++
 internal/seedgen/feature_merge_test.go             | 243 ++++++++++
 internal/seedgen/feature_migration_test.go         | 173 +++++++
 internal/seedgen/feature_sql.go                    | 174 +++++++
 internal/seedgen/feature_test.go                   | 238 ++++++++++
 internal/seedgen/model.go                          |  12 +-
 ..._data_seed_move_features_m5502_fixture.down.sql |  13 +
 ...99_data_seed_move_features_m5502_fixture.up.sql |  63 +++
 .../m55-02/character_data/features/en/ryu.csv      |   7 +
 .../m55-02/character_data/features/ko/ryu.csv      |   2 +
 .../seedgen/testdata/m55-02/character_data/ryu.csv |  85 ++++
 internal/seedgen/testdata/m55-02/group-key.csv     |  11 +
 internal/seedgen/testdata/m55-02/resolve.csv       |  28 ++
 internal/seedgen/testdata/m55-02/ryu.feature.csv   |   8 +
 migrations/000016_create_move_features.down.sql    |   6 +
 migrations/000016_create_move_features.up.sql      |  21 +
 scripts/check-migration-license.sh                 |   6 +-
 31 files changed, 2878 insertions(+), 26 deletions(-)
```

- **新規のファイルは、どれも `+` だけ**（`E-225`）。deletions のあるファイル（`git diff --numstat 45f7d3d | awk '$2>0'`）は、既存の 8 本だけだった：`cmd/seedgen/main.go` ・2 つの golden ・`forward_compat_v010_test.go` ・`csv.go` ・`csv_feature_column_test.go` ・`model.go` ・`check-migration-license.sh`。
- `character_data/` ・`migrations/000001〜000015` ・`docs/design/` ・`docs/handover/` ・`web/` ・`internal/api/` ・`internal/service/` ・`go.mod` の差は 0。
- `testdata/m55-02/character_data/ryu.csv` は着手時点の `character_data/ryu.csv` の写し（25 列 ・バイト一致）。

## 5. テスト（§5）

| 対象 | テスト |
|---|---|
| 継承 ・まとまり | `TestFeatureGroupKey_SectionF1`（§F.1 の 10 例）／ `TestResolveFeatures_SectionF2`（§F.2 の 8 場面 27 行。value ・source ・from）／ `TestResolveFeatures_StopsOnSameStrengthTwice` |
| 26 列目 | `TestRead_AcceptsFeatureColumnAndKeepsIt`（値を持つ ・前後の空白を落とす ・`-`）／ `TestRead_FeatureColumnCopyYieldsSameOutput`（全 32 キャラ ・4 生成器で生成物の差 0） |
| 合わせ込み | `TestMergeFeatureDiff_TwentyFiveToTwentySix` ／ `…_TwentySixOverwriteClearKeep`（上書き ・空で消す ・差分に無い行のバイト ・同じ値 ・改行を含む値 ・最後の行に改行が無い）／ `…_KeepsCRLF` ／ `…_Stops`（3 条件 ＋ 元の CSV の誤り。止めたら何も返さない）／ **`…_AllCharactersKeepColumnsByteForByte`**（全 32 キャラ 2827 行。1 回目＝全行に値を入れる、2 回目＝26 列の入力から全行を空にして「元の行 ＋ `,`」に戻る） |
| 訳 | `TestReadFeatureTranslations` ／ `TestBuildCharacterFeatures_Translations`（訳の継承 ・古い訳 ・訳文が空 ・使われない訳 ・ファイルの無い言語）／ `TestLoadFeatureTranslations_MissingFileIsEmpty` |
| 投入マイグレ | `TestM5502_FeaturesMigrationGolden`（golden）／ `TestM5502_FeaturesContent`（値 ・件数 ・引用の二重化 ・todo ・報告）／ **`TestM5502_GeneratedFeaturesMigrationRuns`**（実際の DB に流す。ja 13 ・en 11 ・ko 3 ・zh 0。2 回流しても同じ。前の残りは消え、他のキャラの行は残る。down で 0。FK の宙吊りなし）／ CLI：固定済みの stem で止まる（`features-pinned-refused`） |
| 新しい表のマイグレ | `TestM5502_MoveFeaturesSchema`（列 ・型 ・NOT NULL ・PK ・FK ON DELETE CASCADE ・down で表が消える）／ `TestM5502_CascadeOnAppConnection`（FK=ON で技を消すと特徴も消える ・PK の一意）／ 既存の `TestRun_HEAD_DownUpRoundTrip` ・`TestRun_HEAD_NoDanglingForeignKeys` ・`TestRun_AllTablesExist`（表を足した）・`TestAppliedMigrations_SHA256Pinned` |
| CLI | `TestRunFeatureModesGolden`（19 ケース。通し 2 ・止める 5 ・生成で止める 4 ・引数 8。レビュー 低-1 で数を直した）。止めたケースでは、入力の写し `ken.csv` が出力ファイルの一覧に現れない（＝書き換えていない） |
| 常設の golden | `TestRunGolden` ・`TestMainExitGolden` 以外は差 0。2 本の差は §5.3 |

### 5.1 §F の写しの値が §F と一致すること

`testdata/m55-02/group-key.csv` ・`resolve.csv` は、`awk` で投入プロンプト §F.1 ・§F.2 の csv のコードブロックをそのまま切り出した（手で写していない）。行の数は 10 ／ 27。テストはヘッダと行の数も確かめる。

### 5.2 開発者の手動確認の手順（§7.1-5。製造が同じ手順を一度流した結果つき）

写しの置き場は scratchpad（リポジトリの外）にした。`character_data/ryu.csv` と `testdata/m55-02/ryu.feature.csv` を写して使った。

```bash
go build -o /tmp/seedgen ./cmd/seedgen
mkdir -p W/character_data W/migrations && cp character_data/ryu.csv W/character_data/ && cp internal/seedgen/testdata/m55-02/ryu.feature.csv W/
cd W
/tmp/seedgen -mode feature-merge -chars ryu -diff ryu.feature.csv -check   # (a) 変わる行を見る
/tmp/seedgen -mode feature-merge -chars ryu -diff ryu.feature.csv          # (a) 書く
/tmp/seedgen -mode features -chars ryu -out 000017_data_seed_move_features_manual -note "M55-02 手動確認の写し"  # (b)
```

- **(a)** `-check` は 7 行を出し（`line 24 collarbone_breaker: "" → "前進する二段技。"` ほか）、`CHECK: … 7 行が変わる(書かない)`、EXIT=0。書く実行は `wrote character_data/ryu.csv(26 列目で 7 行が変わった)`。元の 86 行のどれについても「写しの行 ＝ 元の行 ＋ `,` ＋ 26 列目」だった。不一致に見えたのは、最後の改行の後の空文字列 1 件だけ。
- **(b)** `特徴の行 合計 = 13`（ja 13 ・訳 0）。dev とは別の DB（scratchpad の `manual.db`。`migrations/*.up.sql` を順に流したもの）に生成した up を流したところ、`ryu の move_features: [('ja', 13)]` になった。`shoryuken_od`＝「無敵の対空技。」（強の `-` を越えて弱から継ぐ）。down を流すと 0 行に戻った。
- **開発者の記入欄（2026-11-12・開発者がローカル側の担当に任せた結果）**
  - 使った CSV：キャミィ（`cammy`）の 26 列の CSV。開発者の指示で**コミットしない**。本物の `character_data/` と dev の DB には触れず、作業用の写しと別の DB を使った。
  - **(a) OK**
    - 値を指定した 11 行だけで、26 列目が変わった。
    - 1〜25 列目はバイト単位で同一だった。適用後の写しは、対象の CSV と完全に一致した。
    - 再実行は「変更なし」になった。
  - **(b) OK**
    - 生成時の「特徴の行 合計」14 と同じ 14 行が DB に入った。
    - `cannon_spike` の中 ・強 ・OD と、`spiral_arrow_od` への継承を確認した。
    - `-` を指定した `quick_spin_knuckle_heavy` は入らなかった。
    - down の後は 0 行になった。
    - 訳のファイルは置いていないので「訳が無い」と出た。生成は正常に終わった。

### 5.3 常設の golden の差（§2.3 ・Q3）

`TACPENDIUM_UPDATE_GOLDEN=1 go test ./cmd/seedgen/ -run 'TestRunGolden|TestMainExitGolden'` を流した後の差の全部。

- `run_golden.json`：2 行。`bad-mode` ・`bad-mode-and-preset` の誤りの文。
  - 旧：`不明な -mode "bogus"(moves / derived-backfill / move-commands / aliases / game-version のいずれか)`
  - 新：`…/ game-version / features / feature-merge / feature-todo のいずれか)`
- `main_exit_golden.json`：5 行。usage の 4 ケース（unknown-flag ・flag-value-missing ・bad-bool-value ・help）で、変わったのは次の 3 か所だけ（行の単位で突き合わせた）。
  - `+  -diff string` と説明
  - `-mode` の説明（モードの一覧に 3 つを足し、出典に `M55-02` を足した）
  - `+  -todo string` と説明
  - run-error の 1 ケースは、上と同じ「不明な -mode」の文が変わった。
- **理由**＝モードとフラグを足したから。`TestRunGolden` の他の 59 ケースと `TestRunFeatureColumnSameAsTwentyFive` には差が無い。

## 6. 破壊確認（§4.6）

壊す前のファイルを scratchpad に写し、壊してテストを回し、写しから戻した（`git checkout` は deny）。

### 6.1 (1) `-` を継承元にしない判定を外す（`feature.go` の `src != featureStopMark` を外した）

```
EXIT=1
--- FAIL: TestResolveFeatures_SectionF2 (0.00s)
    feature_test.go:84: 場面 5 弱がハイフン 行 y_od: got {MoveCode:y_od Value:- Source:inherited From:y_light}, want {MoveCode:y_od Value:中の文 Source:inherited From:y_medium}
FAIL
```

### 6.2 (2) 同じ強度の 2 行で止める判定を外す（`if j, dup := g[strength]; dup && false`）

```
EXIT=1
--- FAIL: TestResolveFeatures_StopsOnSameStrengthTwice (0.00s)
    feature_test.go:104: 同じ強度の 2 行で止まらなかった
FAIL
```

### 6.3 (3) 1〜25 列目を保つ処理を崩す（25 列の行を元のバイトではなく読んだ値から書き戻す）

(3a) 引用なしの `strings.Join(rec, ",")` で書き戻す。

```
EXIT=1
--- FAIL: TestMergeFeatureDiff_AllCharactersKeepColumnsByteForByte (0.05s)
    feature_merge_test.go:170: marisa.csv: 合わせ込んだ結果を読み直せない(書かない): line 80: record on line 93: wrong number of fields
FAIL
```

この崩し方は、合わせ込みの中の自己検査（`verifyFeatureMerge`）が先に止めた。**テスト自身のバイトの比較**が効くことも確かめるため、(3b) を足した。(3b) は読み直しが通る崩し方で、`encoding/csv` で書き戻すが値の前後の空白を落とす。

```
EXIT=1
--- FAIL: TestMergeFeatureDiff_AllCharactersKeepColumnsByteForByte (0.07s)
    feature_merge_test.go:182: kimberly.csv 行 27: 1〜25 列目が元と違う
         got  "kimberly,step_up_backward,unique,矢来越え(後方),30,…"
         want "kimberly,step_up_backward,unique,矢来越え(後方) ,30,…"…
    feature_merge_test.go:182: kimberly.csv 行 28: 1〜25 列目が元と違う
    feature_merge_test.go:209: kimberly.csv: 全行を空にした結果が「元の行 ＋ ,」にならない(1〜25 列目が変わった)
FAIL
```

（(3b) の出力の最後に「32 キャラ … 変わらない」の要約が出ていた。緑のときだけ出すように直した＝`c61424d`。）

### 6.4 戻した後

```
$ git status --short
（空）
$ go test -count=1 -run 'TestResolveFeatures_|TestMergeFeatureDiff_' ./internal/seedgen/
ok  	github.com/plexiblinp/tacpendium/internal/seedgen	0.061s
```

## 7. 段 (ii) の自己テスト（取り込みの前 ・`c61424d`）

触った面は「Go のその他（`cmd/` ・`internal/seedgen`）」「マイグレ」「`internal/infra/migration` のテスト」「scripts」。E2E 全数は回す（`internal/infra/` に触れており、アプリの DB に表が増えるため）。

```
$ make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" go-debug.txt
0
（ok 73 パッケージ）
$ make test-web > web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  316 passed (316)
      Tests  4585 passed (4585)
$ make e2e > e2e.txt 2>&1; echo "EXIT=$?"
（§7.1 に貼る）
$ go vet ./...; echo VET=$?
VET=0
```

### 7.1 E2E 全数

```
$ make e2e > e2e.txt 2>&1; echo "E2E EXIT=$?" >> e2e.txt
$ tail -4 e2e.txt
  602 passed (12.7m)
E2E ports: free (47390 5273 48390 49390)
E2E EXIT=0
$ grep -c '✘' e2e.txt
0
```

### 7.2 常設の検査（1 本目は `check-artifact-integrity.sh`）

すべて EXIT=0：`check-artifact-integrity` ・`check-migration-license` ・`check-code-doc-refs` ・`check-doc-refs` ・`check-enum-sync` ・`check-import-order` ・`check-ui-japanese-literals` ・`check-browser-storage-keys` ・`check-third-party-attribution` ・`check-go-test-count1` ・`check-instruction-format` ・`check-playbook-index` ・`check-derived-docs` ・`check-stop-discipline` ・`check-doc-inventory` ・`check-change-number-sync` ・`check-actions-sha-pin` ・`check-followup-backlog` ・`check-md-emphasis` ・`check-public-snapshot`。リリース系の 5 本（`check-release-archive` ・`check-release-extraneous` ・`check-release-version` ・`check-manual-images` ・`check-dist-readme`）は回していない（`rules-machine-checks.md` の定め）。

- `check-migration-license.sh --self-test` も EXIT=0。足した陽性対照 `move_features(M55-02)` が赤になる。
- `check-derived-docs.sh` は `docs/handover/code-facts.md` を「陳腐化の疑い」と出した（源泉の最終コミットが本サブ）。**`docs/handover/` は本サブの変更外**（指示書 §2.2）なので、再生成は設計卓に回す（§8）。docs-map と digest の疑いは着手前からあった。
- 報告を入力に取る検査（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory`）は、報告類を書いた後にもう一度回す（§9）。

## 8. ■ 併せて更新が要るもの

**何を**更新するか（*した*かは §9 に書く）。

- **マイグレの連番**：`000016` を消費した。次に払い出す番号は `000017`。ボード §2.2 の「次に払い出す番号」は設計卓が直す。
- **固定**：`internal/migrationpin/applied.sha256` に 000016 の 2 行（済み＝`c61424d`）。
- **CHANGE**：番号は採っていない（製造は自分で採番しない）。原稿は設計伝達レポート §6。
- **`docs/handover/code-facts.md`**：本サブで陳腐化した疑いがある（新しいファイル ・関数 ・定数）。再生成は設計卓が行う（`docs/handover/` は変更外）。
- **`docs-map.md`**：再生成しない（`D-979`・指示書 §7.4）。
- **版を上げた文書**：なし。
- **`progress-log.md`**：索引行（Phase D）。

## 9. レビューと取り込み

- レビュー報告書：`docs/progress/m55-02-review.md`（fresh subagent。fork は使っていない）。
- **指摘は高 4 ・中 4 ・低 5＝全 13 件。採用 11、不採用 2（低-2 ・低-4）。「高」の不採用は 0 件。** 再レビューの往復は 0 回（上限 2）。採否と理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。
- 取り込みのコミットは `9aa5e98`。
  - 高-1：`.claude/commands/precheck_seed_data.md` に「読んで捨てる」が残っていた。Codex 側には同じ記述が無かった。
  - 高-2：godoc を直した。
  - 高-3：ライセンス検査のヘッダの表の列挙を直した。
  - 中-1：合わせ込みで、最後のレコードの後ろのバイトを落としていた。今の 32 本は該当しない。テストを足した。
  - 中-2：コメントを直した。
  - 低-3：特徴が 0 行のキャラに警告を出すようにした。
  - 低-5：BOM を分かる誤りの文で止めるようにした。
- **高-4（手動確認）は開発者の手番**だった。2026-11-12 に OK の結果が届き、§5.2 に書いた。

### 9.1 取り込み後の段 (ii)（`9aa5e98`）

```
$ make test-go-debug > go-debug2.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE "^--- FAIL" go-debug2.txt
0
（ok 73 パッケージ）
$ make test-web > web2.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  316 passed (316)
      Tests  4585 passed (4585)
$ go vet ./...; echo VET=$?
VET=0
$ git diff --stat c61424d -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/
（空）
```

- E2E 全数は §7.1 の結果（`c61424d` で 602 passed ・EXIT=0）をそのまま使う。取り込みで E2E の面（上の 6 つ）には触れていない（上の diff が空）。
- 取り込みで CLI の golden が変わったのは `run_feature_modes_golden.json` の `features-without-feature-column` の stdout だけ（低-3 の警告の 1 行）。

### 9.2 常設の検査（報告類を書いた後に回した。1 本目は `check-artifact-integrity.sh`）

progress-log の索引行を足した後に回した。各本の `EXIT=` と、出力の最後の行を貼る。

```
check-artifact-integrity EXIT=0 | 結果: 違反なし
check-migration-license EXIT=0 | 結果: 違反なし
check-migration-license --self-test EXIT=0 | 自己検査: 合格(陽性は赤・陰性は緑)
check-code-doc-refs EXIT=0 | 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧)
check-doc-refs EXIT=0 | 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
check-enum-sync EXIT=0 | 結果: ベースラインどおり(増加なし)
check-import-order EXIT=0 | 結果: 違反なし
check-ui-japanese-literals EXIT=0 | 結果: 違反なし
check-browser-storage-keys EXIT=0 | 結果: 違反なし
check-third-party-attribution EXIT=0 | 結果: 違反なし
check-go-test-count1 EXIT=0 | 結果: 違反なし
check-instruction-format EXIT=0 | 結果: 違反なし
check-playbook-index EXIT=0 | 結果: 違反なし
check-derived-docs EXIT=0 | （情報提供型。code-facts ほかの陳腐化の疑い＝§7.2）
check-stop-discipline EXIT=0 | 結果: 違反なし
check-doc-inventory EXIT=0 | 結果: 型に無いファイルなし
check-change-number-sync EXIT=0 | 結果: 一致
check-actions-sha-pin EXIT=0 | 結果: 違反なし
check-followup-backlog EXIT=0 | 情報提供型
check-md-emphasis EXIT=0 | 結果: 違反なし
check-public-snapshot EXIT=0 | 結果: 違反なし
check-progress-log-index EXIT=0 | 結果: 違反なし
check-completion-report-md-emphasis EXIT=0 | 結果: 違反なし
check-md-emphasis docs/progress/M55-02-completion-report.md docs/progress/m55-02-review.md EXIT=0 | 検出: 0 行
```

- `check-md-emphasis.sh` は、1 回目に EXIT=1 を返した（ベースラインから 1 行増えた）。増えた 1 行は設計伝達レポート 63 行目の自分の行で、閉じ `**` の直前に約物があった。直してから回し直し、EXIT=0 になった（上の行）。

### 9.3 開発者への確認事項（レビュー 中-4）

- **強度の語を持たない必殺技と、その `_od` 版**（例 `double_lariat` ／ `double_lariat_od`）は、別のまとまりになる。素の版の `FeatureGroupKey` は `(double_lariat, "")` で、まとまりの外になる。⇒ OD 版は素の版の特徴を継がない。
- レビューの集計では、実データにこの組が 105 組ある。
- これは §F の場面 6（`hadoken` はまとまりの外）と §D の 3 のとおりの動きであり、外部ツールの継承の見え方とも一致する。**ただ、開発者がこの組でも OD 版に継いでほしいと思っているかは、文書から判断できない。**
- 継がせたい場合は、規則の変更（§C の改訂）と外部ツールの側の変更が要る。設計卓の手番。
- 今のままなら、OD 版には差分 CSV で別に書けばよい。
- **【2026-11-12 追記】開発者の決定＝今のまま（継がない）。** コードは変えない。OD 版に特徴が要るときは、差分 CSV で OD 版の行に別に書く。
- **【同日追記】件数の内訳**：ローカル側の担当は 98 組と数えた。両方とも `character_data/*.csv` の 32 本を読んで数え直したところ、数え方の違いであり、矛盾は無かった。

| 数え方 | 件数 |
|---|---|
| 必殺技の code `X` と、末尾に `_od` を足した `X_od` が両方ある | 98 |
| OD 版のまとまりのキー（強度の語を外した残り）が、強度の語の無い素の必殺技の code と同じ。`od` が code の途中にあるものを含む | **105** |

- 差の 7 組は、`od` が code の途中にある型である（例 `denjin_charge_hadoken` ／ `denjin_charge_od_hadoken`）。
- **継承が起きない組の数として正しいのは 105。** キャミィでは `razors_edge_slicer` ／ `razors_edge_slicer_od` がこの型に当たる。
