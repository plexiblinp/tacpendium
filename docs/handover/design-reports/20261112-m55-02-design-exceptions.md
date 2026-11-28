# 設計伝達レポート（例外レポート） — `M55-02`（技の特徴のデータの受け口＝別の表 ・差分 CSV の合わせ込み ・強度への継承 ・各言語の訳）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-12。`/ipf M55-02` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M55-02-move-feature-data.md` v1.0.0 |
| 実装コミット | ブランチ `claude/kind-shannon-2w857w`。着手基点 `45f7d3d`。表 `0218597` → 26 列目 ・継承 ・訳 `946ec05` → 合わせ込み `12e9547` → 投入の生成 `a7d38d7` → CLI `b5464f1` → 固定 `c61424d` → 取り込み `9aa5e98` |
| 関連 | 完了報告 `docs/progress/M55-02-completion-report.md` ／ レビュー `docs/progress/m55-02-review.md` |
| レビュー集計 | 高 4 / 中 4 / 低 5 ＝ 全 13 件。採用 11 / 不採用 2（低-2 ・低-4）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。高-4（開発者の手動確認）と中-4（開発者への確認）は開発者の手番 |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ **マイグレ 1 本＝`000016_create_move_features`（層 A。着手時に `ls migrations/` を実査して払い出した。固定済み）** ／ 依存の追加 0 ／ `character_data/` ・`docs/design/` ・`docs/handover/`（本レポートを除く）・`web/` ・`internal/{api,service}/` ・`followup-backlog.md` の変更 0 |
| Plan の承認 | 2026-11-12。撤退条件（§9.3）には当たらなかった。§9.4 の 5 点と Q2（言語の数）・Q3（CLI の golden）は開発者が選んだ（§3-1） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-1（表の DDL）・§1-3（モード 3 つの使い方）・§1-4（訳のファイルの形）・§4-1（訳の段へ渡す一覧の形）。§6 の CHANGE の材料である。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 新しい表 `move_features`（`migrations/000016_create_move_features.up.sql`）

```sql
CREATE TABLE move_features (
    move_id  INTEGER NOT NULL REFERENCES moves(id) ON DELETE CASCADE,
    language TEXT    NOT NULL,
    feature  TEXT    NOT NULL,
    PRIMARY KEY (move_id, language)
);
```

- 1 行＝技 1 つ ・言語 1 つ ・文 1 つ。`feature` は**強度の継承を当てた後の値**。特徴の無い技（空 ・`-`）と訳の無い言語は行を持たない。
- `language` はアプリの言語コード（`ja` ・`en` ・`zh-Hans` ・`zh-Hant` ・`ko`＝`web/src/lib/language.ts` の `SUPPORTED_LANGUAGES`）。**CHECK なし**（言語は増える＝`DES-003` §3.4 の CHECK の例外の「値域が固定」に当たらない）。索引は足していない（PK が `move_id` 先頭）。
- down＝`DROP TABLE move_features;`。
- **★明示削除の責務**：マイグレの接続は FK=OFF のため、マイグレの中では `ON DELETE CASCADE` が発火しない。⇒ **今後 `moves` の行を消す ・id を振り直すマイグレは、`move_features` の行も明示して消すこと**（`move_derivations` の `DES-003` §3.20 と同じ）。アプリの接続（FK=ON）では CASCADE が効く（`TestM5502_CascadeOnAppConnection`）。
- `scripts/check-migration-license.sh` の `GAME_TABLES` に `move_features` を足した（＝`_data_` の無いマイグレが本表へ書くと赤）。
- ⇒ **`DES-003` に `move_features` の節（列 ・PK ・FK ・明示削除の責務）を足し、§5 の FK の一覧と §4 の索引の表へ載せてほしい。**

### §1-2 26 列目 ・継承（`internal/seedgen/feature.go`）

- `MoveRow.FeatureJA`＝26 列目の値（前後の空白を落とす。25 列なら空）。**既存の生成器は読まない**（`csv_feature_column_test.go` が全 32 キャラ ・4 生成器で生成物の差 0 を固定）。
- `FeatureGroupKey` ・`ResolveFeatures` が §C ・§D ・§E の規則の実装（正本）。§F の 2 表を `internal/seedgen/testdata/m55-02/{group-key,resolve}.csv` へ原文のまま写し、`TestFeatureGroupKey_SectionF1` ・`TestResolveFeatures_SectionF2` が value ・source ・from まで固定する。
- **同じまとまり ・同じ強度の行が 2 つ以上なら止める**（開発者の決定）。誤りの文＝`<キャラ>: 特徴のまとまり "<キー>" に強度 <強度> の行が 2 つある(<code1> ・<code2>)。…`。
- ⇒ **`DES-003` §3.3 の CSV の列契約の注記（`CHANGE-301`）の「26 列目の値は `M55-02` まで生成器が読んで捨てる」を、「値は `move_features` の元になる。継承の規則の正本は `internal/seedgen/feature.go`」へ改めてほしい。**

### §1-3 新しいモード 3 つ（`cmd/seedgen/feature_modes.go`）

| モード | 使い方 | 出力 | 止める条件 |
|---|---|---|---|
| `feature-merge` | `go run ./cmd/seedgen -mode feature-merge -chars <1 キャラ> -diff <キャラ>.feature.csv [-check]` | 変わる行（`line N <code>: "旧" → "新"`）。`-check` は書かない（`CHECK: … N 行が変わる(書かない)`）。書くときは同じフォルダの一時ファイル → rename。同じ差分の 2 回目は「変更なし」 | 差分のヘッダが `move_code,feature_ja` でない ／ 元の CSV に無い move_code ／ 差分に同じ move_code が 2 回 ／ 元の CSV ・差分が読めない。**止めたら元を書き換えない** |
| `features` | `go run ./cmd/seedgen -mode features -chars <キャラ,…> -out <連番>_data_seed_move_features_<…> -note "…" [-check]` | up ・down のマイグレ ＋ キャラ ・言語ごとの「行 ／ 訳が無い ／ 古い訳 ／ 使われない訳」の件数と code | `-out` に `_data_` が無い ／ 固定済みの stem ／ CSV の検証 ／ 同じ強度の 2 行 ／ 訳のファイルの誤り（ヘッダ ・同じ move_code 2 回 ・空の move_code） |
| `feature-todo` | `go run ./cmd/seedgen -mode feature-todo -chars <キャラ,…> -todo <出力>.csv` | 訳の要る行の CSV（§4-1）＋ 上と同じ件数 | `features` と同じ（マイグレの引数 ・`-check` は受けない） |

- `features` の up＝対象キャラの `move_features` を `DELETE` してから、言語ごとに 1 文の `INSERT … SELECT m.id, '<言語>', v.feature FROM moves m JOIN characters c … CROSS JOIN (SELECT '<code>' AS code, '<文>' AS feature UNION ALL …) v WHERE c.code = '<キャラ>' AND c.game_id IN (…sf6) AND m.code = v.code;`。down＝対象キャラの `DELETE` だけ（**up の前の行へは戻せない**。ヘッダに明記）。
- 合わせ込みは**元のバイト列へ 26 列目だけを継ぎ足す ・差し替える**（`encoding/csv` で書き戻さない）。1〜25 列目 ・行末 ・最後の改行の有無を保つ（`TestMergeFeatureDiff_AllCharactersKeepColumnsByteForByte`＝全 32 キャラ 2827 行）。
- ⇒ **記述先の提案**：モードの一覧を持つ設計書は今は無い（`DES-003` は game-version だけ、`SUPP-001` に一覧は無く、実質の正本は `cmd/seedgen/main.go` 冒頭の godoc）。**`DES-003` §3.3 の CSV 契約の近くに「技の特徴」の小節を作り、3 モードはそこから `cmd/seedgen/main.go` の godoc を正本として参照する**形を推す（§6）。

### §1-4 訳のファイルの形

- 置き場＝`character_data/features/<言語コード>/<キャラ>.csv`（言語＝`en` ・`zh-Hans` ・`zh-Hant` ・`ko`）。**フォルダは作っていない**（今の CSV に特徴が無い）。
- 列＝`move_code,source_ja,feature`（前後の空白を落とす）。1 行＝**自分の日本語を持つ行**（継承元）1 つ。`source_ja`＝訳したときの日本語。
- 訳にも日本語と同じ継承を当てる（日本語で継いだ行は、同じ継承元の訳を使う）。
- **古い訳**（`source_ja` ≠ 今の日本語）・**訳の無い行**（行が無い ・訳文が空）は投入しない。止めない。**使われない訳**（継承元でない ・CSV に無い move_code）も止めずに出す。ファイルが無い言語は訳 0 件。
- ⇒ **`DES-003`（または §1-3 の小節）に訳のファイルの契約として書いてほしい。**

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点（Plan の段・2026-11-12）

| # | 点 | 決定 |
|---|---|---|
| §9.4-1 | 表の形 | 推奨の形（§1-1） |
| §9.4-2 ＋ Q2 | 訳の置き場 ・言語 | `character_data/features/<言語>/<キャラ>.csv`。**言語は 4 つ（`zh-Hant` を含む）**——アプリが 5 言語であることを §3.3-5 の実査で見つけた（指示書は 3 つの見込み） |
| §9.4-3 | 古い訳 | `source_ja` 列 |
| §9.4-4 | 訳の要る行 | 別の書かないモード `feature-todo` |
| §9.4-5 | down | 対象キャラの行を消すだけ（前の行へは戻せない） |
| Q3 | CLI の golden | usage と「不明な -mode」の誤りの文の両方を変えて報告する（完了報告 §5.3） |

### 3-2 推測で進めた点（指示書 §9.2）

- モード名 ・フラグ名（`features` ・`feature-merge` ・`feature-todo` ・`-diff` ・`-todo`）。`testdata/m55-02/` の置き場と名前。
- 合わせ込みで書く値は前後の空白を落とした値（§E の 5 が許す形）。
- `feature-merge` の `-chars` は 1 キャラだけ。
- 継承元でない move_code の訳は「使われない訳」として出し、止めない。
- 特徴のモードの CLI の golden は別のファイル（`run_feature_modes_golden.json`）。`TestRunFeatureColumnSameAsTwentyFive`（全ケースを 25 ／ 26 列で回して外形が同じ）の主張の外にあるため。
- M55-02a のテスト 2 本（「捨てる」を固定）を「持つ」へ書き換えた（完了報告 §3.5-4）。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 訳を作る段（AI）へ渡す一覧の形（投入プロンプトの材料）

`-mode feature-todo -chars <キャラ,…> -todo <出力>.csv` の出力：

```csv
character_code,language,move_code,status,source_ja,old_source_ja,old_feature
ken,en,shoryuken_light,stale,無敵の対空技。,昔の文。,Old text.
ken,en,tatsumaki_senpu_kyaku_medium,missing,"回転, 前進",,
ken,zh-Hans,hadoken_light,missing,前方へ弾を撃つ。,,
```

- 単位は**継承元の行**（自分の日本語を持つ行）。継いだ行は訳さなくてよい（訳の側でも同じ継承が当たる）。
- `status`＝`missing`（訳が無い）／ `stale`（日本語が変わった）。`stale` のときは `old_source_ja` ・`old_feature`（前の訳）が入る。
- **AI の段が返すもの**＝言語ごとに `character_data/features/<language>/<character_code>.csv`、列 `move_code,source_ja,feature`。**`source_ja` は一覧の `source_ja` をそのまま写す**（次に古い訳を見つける鍵になる）。既存のファイルがあるなら、行を差し替えて足す（他の行は残す）。
- 並び＝キャラ → 言語（`en` ・`zh-Hans` ・`zh-Hant` ・`ko`）→ CSV の行の順。

### §4-2 その他

- **`docs/handover/code-facts.md` が本サブで陳腐化した疑い**（`check-derived-docs.sh`）。新しいファイル ・関数 ・定数が入った。再生成は設計卓の手番（`docs/handover/` は本サブの変更外）。
- **マイグレの次の番号は `000017`**（ボード §2.2 を直す）。
- **★開発者への確認（レビュー 中-4・ハード列）**：強度の語を持たない必殺技と、その `_od` 版（例 `double_lariat` ／ `double_lariat_od`）は別のまとまりになる。⇒ OD 版は継がない。実データで 105 組ある。§F の場面 6 ・§D の 3 のとおりの動きだが、開発者の期待と合うかは文書から判断できない。継がせるなら §C の改訂と外部ツールの変更が要る（完了報告 §9.3）。
  - **【2026-11-12 追記】開発者の決定＝今のまま（継がない）。** 規則の改訂は要らない。
  - 105 組の内訳：末尾が `_od` の 98 組 ＋ `od` が code の途中にある 7 組（例 `denjin_charge_od_hadoken`）。ローカル側の担当の 98 組は、末尾が `_od` に絞った数である。
- **開発者の手動確認**（指示書 §7.1-5）は、2026-11-12 に (a) ・(b) とも OK の結果が届いた（完了報告 §5.2。キャミィの CSV で確認。CSV はコミットしない）。
- **レビュー 低-2 の繰越（followup の候補）**：`scripts/check-migration-license.sh` の規則 (5) は、`internal/seedgen/testdata/` の直下の `.sql` しか見ない。⇒ 本サブの `testdata/m55-02/*.sql` は走査の外にある。今は `REUSE.toml` の `**` が層 B へ解決するので、実害は無い。§J 行の原稿は次のとおり。
  - ID：`migration-license-golden-subdir-not-scanned`
  - 発生元：M55-02（`docs/progress/m55-02-review.md` 低-2）
  - 未解消の理由：常設の検査の射程の変更であり、本サブの範囲外
  - 再開に必要な条件：検査の改善レーンで、規則 (5) をサブフォルダまで走査するかを決める
  - 記録日・状態：2026-11-12 ・未着手
- **レビュー 低-4（不採用）**：`FeatureTranslationLanguages` は公開のスライスのまま。`csvColumns` 等と同じ流儀であり、並びはテストが固定している。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 45f7d3d -- character_data/ docs/design/ web/ internal/api/ internal/service/ go.mod` が空。
- `migrations/000001〜000015` と `internal/migrationpin/applied.sha256` の既存 30 行は不変（`TestAppliedMigrations_SHA256Pinned`）。
- 既存の生成物の差 0：`TestRead_FeatureColumnCopyYieldsSameOutput`（4 生成器）・`TestRunFeatureColumnSameAsTwentyFive` ・`TestGolden_*`。
- `TestRunGolden` の差は誤りの文 2 行だけ ・`TestMainExitGolden` の差は usage 4 ケースと誤りの文 1 ケースだけ（完了報告 §5.3）。

## §6 CHANGE 起票のたたき台

番号は起票時に registry で採番する。

- **`DES-003`**
  - `move_features` の節（§1-1 の DDL ・1 行の意味 ・言語コード ・CHECK なしの理由 ・明示削除の責務）。§4 の索引の表 ・§5 の FK の一覧にも載せる。
  - §3.3 の CSV の列契約の注記（`CHANGE-301`）＝26 列目は「読んで捨てる」から「`move_features` の元（継承の後の値）」へ。継承の規則の正本＝`internal/seedgen/feature.go`。検証用の表＝`internal/seedgen/testdata/m55-02/`。
  - 訳のファイルの契約（§1-4）と差分 CSV の契約（ヘッダ `move_code,feature_ja` ・空＝消す ・差分に無い行は元のまま）。
  - 生成器のモード 3 つの記述先（§1-3 の提案。`cmd/seedgen/main.go` の godoc を正本として参照）。
- **マイグレ**：`000016_create_move_features`（層 A）を消費した。着手時に `ls migrations/` を実査して払い出した（予約帯は作っていない）。
- **`SUPP-001`**：常設の golden の節（§5.5.9）に `TestRunFeatureModesGolden`（`cmd/seedgen`・M55-02）を載せるかを判断してほしい。

## §7 教訓（retrospective 行き）

- **「書いたコマンドの説明」も失効記述の母集団である。** M55-02a の挙動（26 列目を捨てる）は、コード ・テスト ・`model.go` の注記のほかに `.claude/commands/precheck_seed_data.md` にも写っていた。製造の `grep` は Go のファイルで止めていた。レビューの全数走査（`--include` を絞らない）が拾った（高-1）。⇒ 挙動を変えたら、走査の範囲を `.claude/` まで広げること（`M37-07` の「`--include` を絞るなら理由を書く」と同じ型）。
- **バイトを保つ処理では「最後のレコードの後ろ」も入力の一部である。** `encoding/csv` はファイル末尾の空行をレコードとして返さない。⇒ `InputOffset` で切るだけでは、そこが落ちる。読み直しの自己検査は値しか見ないので、気づけない（中-1）。
