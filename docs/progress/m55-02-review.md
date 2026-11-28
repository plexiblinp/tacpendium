# M55-02 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M55-02-move-feature-data.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M55-02-review-checklist.md` v1.0.0 |
| 対象範囲 | 着手基点 `45f7d3d` から `89fbf42`（ブランチ `claude/kind-shannon-2w857w`） |
| レビュー担当 | 品質レビュー担当（Claude Code・fresh subagent）/ 2026-11-12 |
| 手法 | 読むだけ（コードは変えていない）。テストと検査は自分で回した。境界条件は、リポジトリの外（scratchpad）に置いた写しのパッケージで確かめた |

## 総評

最重要ゲートの 3 つは満たしています。(1) §F の 2 表は原文と 1 バイトも違わず、テストは value ・source ・from まで照らしています。(2) 合わせ込みは全 32 キャラ 2827 行で、1〜25 列目がバイト単位で変わりません。(3) `character_data/*.csv` ・適用済みのマイグレ ・今の入力の生成物の差は 0 です。表の形 ・継承 ・訳 ・投入マイグレの生成は、Plan で開発者が選んだ形のとおりです。破壊確認の 3 本も揃っています。

一方で、**撤回された「26 列目は読んで捨てる」の記述がコードの外に 1 か所残っています**（`.claude/commands/precheck_seed_data.md`）。ほかに、テストの godoc と検査スクリプトのヘッダにも、変更に追いついていない記述があります。合わせ込みには、ファイル末尾の空行を黙って落とす欠陥が 1 つあります（今の 32 本には該当しません）。開発者の手動確認（§7.1-5）は未記入です。

## 設計準拠性レビュー結果

### §1 表 ・継承

| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-1〜7 の結果が報告にあるか | ◎ | 完了報告 §2 に 7 項目 ＋ §9.3-2 がある。§3.3-5 で言語が 5 つ（`zh-Hant` を含む）であることを実査で見つけ、Plan の Q2 として開発者に回している。正しい判断である（`web/src/lib/language.ts:24` で確かめた） |
| 新しい表の形（§4.1 ・§9.4-1） | ◎ | `move_features(move_id, language, feature)`・PK `(move_id, language)`・`moves(id)` への FK `ON DELETE CASCADE`・CHECK なし。完了報告 §1.1 の開発者の選択と一致する。層 A（`_data_` なし・DDL だけ）。`TestM5502_MoveFeaturesSchema` が pragma で固定している。マイグレの接続が FK=OFF である旨の注記も実装と一致する（`internal/infra/db/db.go:122`）。固定（規約 (26)-4）も済んでいる |
| 継承 §4.2 の 1〜6 | ◎ | `FeatureGroupKey` ・`ResolveFeatures`（`internal/seedgen/feature.go:74-163`）。`-` は継承元にならない。自分の行は除く。前後の空白を落とす。同じ強度の 2 行で止まる。誤りの文に、キャラ ・キー ・強度 ・2 つの code の 4 つが出る（`TestResolveFeatures_StopsOnSameStrengthTwice` が 4 語の含有を確かめている）。全 32 キャラの実 CSV に当てても、止める判定は 0 件だった（レビューで確かめた） |
| §F の写しと一致するか | ◎ | 投入プロンプト §F.1 ・§F.2 のコードブロックを切り出し、`testdata/m55-02/{group-key,resolve}.csv` と `diff` で比べた。**差は 0**。テストはヘッダ ・行の数（10 ／ 27）・場面の数（8）も確かめている |

### §2 差分の合わせ込み ・訳 ・投入マイグレ

| 項目 | 評価 | 所見 |
|---|---|---|
| §4.3（上書き ・空で消す ・差分に無い行 ・25 → 26 列 ・止める 3 条件 ・止めたら書かない ・`-check`） | ○ | どれも実装とテストがある。全 32 キャラのバイト保存のテストもある（`TestMergeFeatureDiff_AllCharactersKeepColumnsByteForByte`）。CLI の golden で、止めたケースの出力ファイルの一覧に `ken.csv` が出ないことも確かめた。複数行にまたがる引用フィールドと CRLF でも、26 列目の位置の計算は正しかった（レビューの写しで確かめた）。**ただし、最後のレコードの後ろのバイト（末尾の空行）を黙って落とす**（中-1）。ヘッダコメントの「BOM の有無を保つ」も実態と違う（中-2） |
| 訳（§4.4 ・§9.4-2〜4） | ◎ | 置き場は `character_data/features/<言語>/<キャラ>.csv`、列は `move_code,source_ja,feature`。訳にも継承を当てる。古い訳 ・訳の無い行は投入せず、件数と一覧を出し、止めない（N-4）。訳の要る行は、書かない別のモード `feature-todo` で出す。どれも Plan の決定どおりである。フォルダを作っていないのは正しい（N-2） |
| 投入マイグレ（§4.5 ・§9.4-5） | ◎ | up は対象キャラの行を消してから言語ごとに INSERT する。down は消すだけで、戻せない旨をヘッダに書いている。`-out` に `_data_` が無いと止まる。固定済みの stem で止まる（`features-pinned-refused`）。golden は `testdata/m55-02/` にある。DB へ流すテストは `TestM5502_GeneratedFeaturesMigrationRuns` で、2 回流す ・前の残りが消える ・他のキャラの行が残る ・down で 0 ・FK の宙吊りなし、を確かめている。実物の投入マイグレは作っていない（N-1） |

### §3 破壊確認 ・手動確認

| 項目 | 評価 | 所見 |
|---|---|---|
| §4.6 の破壊確認 3 つと `git status --short` | ◎ | (1)(2)(3) の赤い出力がある。(3) は、自己検査が先に止める崩し方 (3a) と、テスト自身のバイト比較が赤くなる崩し方 (3b) の 2 段にしてある。戻した後の `git status --short` が空であることも貼ってある |
| 開発者の手動確認（§7.1-5 (a)(b)） | △ | 製造が同じ手順を 1 回流した結果はある。**開発者の記入欄は空のまま**（完了報告 §5.2 の 188 行目）。チェックリスト §6 の重大の判定に当たる（高-4）。製造の欠陥ではないが、完了承認の前提が満たされていない |

### §4 全数 ・ドキュメント ・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 段 (ii) の全数（`E-125`） | ○ | Go の debug 全数（EXIT=0 ・FAIL 0）・Vitest（EXIT=0 ・4585 passed）・E2E 全数（EXIT=0 ・602 passed ・✘ 0）・`go vet`（0）は、コマンド自身の出力が貼ってある。**常設の検査 20 本は「すべて EXIT=0」と名前を並べただけで、コマンドごとの出力が無い**（中-3。`rules-work-map.md` §2.4 では、確かめていないものとして扱う）。レビューで回し直した結果＝`check-artifact-integrity.sh` EXIT=0 ・`check-migration-license.sh` EXIT=0（`--self-test` も EXIT=0。陽性対照 `move_features(M55-02)` が赤）・`check-code-doc-refs.sh` EXIT=0 ・`go test -count=1 ./internal/seedgen/ ./cmd/seedgen/ ./internal/infra/migration/ ./internal/migrationpin/` EXIT=0 |
| `E-225`（新規のファイルに deletions が無いか） | ◎ | `git diff --numstat 45f7d3d` で確かめた。deletions のある 8 本は、どれも `M`（既存のファイル）だった。`A` の 25 本は、すべて deletions が 0 |
| 変えてはいけない面 | ◎ | `character_data/` ・`migrations/000001〜000015` ・`docs/design/` ・`followup-backlog.md` ・`web/` ・`internal/{api,service}/` ・`go.mod` の差は 0（`git diff --name-status 45f7d3d` で確かめた）。`testdata/m55-02/character_data/ryu.csv` は `character_data/ryu.csv` と `cmp` で一致した |
| 設計伝達レポート §1 ・§4 ・§6 | ○ | §1 に DDL ・継承の場所 ・3 モードの使い方 ・訳のファイルの形がある。§4-1 に訳の段へ渡す一覧の形、§6 に CHANGE の原稿（`DES-003` の 26 列目の注記の改訂を含む）がある。**`.claude/commands/precheck_seed_data.md` の追随が、§6 にも完了報告 §8 にも無い**（高-1） |
| Plan の承認の引用 ・progress-log | ○ | 完了報告 §1.1 に §9.4 の 5 点と Q2 ・Q3 が引用されている。progress-log の索引行は Phase D で足す予定（未追記なのは想定どおり。指摘しない） |
| 常設の golden（§2.3 ・N-5） | ◎ | `run_golden.json` の差は「不明な -mode」の誤りの文 2 行だけである。usage の外の差だが、Plan の Q3 で開発者が認めた範囲に収まっている。`main_exit_golden.json` の差は usage の 3 か所と誤りの文 1 ケースだけ。理由も完了報告 §5.3 に書かれている |

## 設計準拠性以外の指摘事項

- **規約 §4（Go）**：公開の型 ・関数 ・定数には godoc が付いている。エラーは `%w` で包んでいる。`panic` は無い。CLI の `fmt.Printf` は既存の `cmd/seedgen` の流儀に沿っている（本番のサーバのコードではない）。
- **列挙の定数化**：`FeatureSource*` ・`FeatureTranslationMissing/Stale` ・`featureStopMark` が定数になっている。マジックストリングの散在は無い。
- **依存**：追加は 0。`go.mod` も不変。
- **セキュリティ**：SQL の文字列は既存の `sqlStr` で単一引用符を二重化している（golden の `'''引用符''と"二重引用符", カンマ'` で確かめた）。`-chars` のパスの検査は無いが、開発者が手で回す道具なので許容する。
- **原子的な書き込み**：`replaceFile` は、同じフォルダの一時ファイル → chmod → rename の順で書く。fsync はしていないが、seed CSV の運用では許容範囲である。
- **仕様の確認（質問）**：強度の語を持たない必殺技（例 `zangief: double_lariat`）と、その OD 版（`double_lariat_od`）は、規則どおり別のまとまりになる。⇒ 素の版に書いた特徴は OD 版へ継がれない。全 32 キャラの実データで 105 組あった（例＝marisa `scutum` ／ `scutum_od`、sagat `greedy_tiger` ／ `greedy_tiger_od`、ryu `denjin_charge_hadoken` ／ `denjin_charge_od_hadoken`）。§F の場面 6（`hadoken` はまとまりの外）と外部ツールの実装が同じ規則なので、**実装は仕様どおりであり、欠陥ではない**。ただし followup `move-feature-search` の開発者の補足（「弱を入れたら他の強度にも同じ説明が入ってほしい」）から見ると、利用者の期待とずれる可能性がある（中-4。ハード列＝開発者のドメイン知識）。

## 推奨修正（優先度別）

### 高（M55完了前に修正必須）

- **高-1** `.claude/commands/precheck_seed_data.md:50`（撤回された記述が残っている）
  - **問題**：「**★いまの生成器は読んで捨てる**(保存・前後の空白の除去・継承は後続のサブ＝`docs/instructions/M55-overview.md` §3 の特徴のデータの受け口)」のまま。本サブで、生成器は値を `MoveRow.FeatureJA` に持つようになった。保存（`-mode features`）・空白の除去（`featureJA()`）・継承（`ResolveFeatures`）も入った。M55-02a の記述が、製造の手順の文書に残っている。完了報告 §8（併せて更新が要るもの）にも、設計伝達レポート §6 にも挙がっていない。
  - **走査の結果**：Go ・SQL ・sh ・json ・csv ・`.claude` ・`.codex` を grep した。「読んで捨てる」の旧い主張が残るのは本件だけだった。ほかに当たったのは、変更を説明する注記（`model.go:57`「M55-02a の間は読んで捨てていた」・`csv_feature_column_test.go:4`）と、設計卓が直す設計書（`DES-003` の 8 行目 ・372 行目。設計伝達レポート §6 が原稿で拾っている）である。
  - **修正案**：「26 列目の値は `MoveRow.FeatureJA` に持ち、特徴の生成器（`-mode features` ・`feature-todo` ・`feature-merge`）だけが使う。本コマンドの突合の対象にしないことは変わらない」へ直す。`.claude/commands/` を変えるので、Codex の派生物（`docs/human-notes/codex/README.md` の一覧に `precheck_seed_data` がある）の同期が要るかどうかを完了報告に書く。

- **高-2** `internal/seedgen/csv_feature_column_test.go:155-156`（godoc が実装に追いついていない）
  - **問題**：`TestRead_FeatureColumnCopyYieldsSameOutput` の godoc が「26 列目を足した写しから**読んだ行**と生成物(up/down の SQL)が 25 列の元と **1 バイトも変わらない**ことを固定する」のまま。本サブで、読んだ行は `FeatureJA` の分だけ違うようになった。テストの本体も、`FeatureJA` を除いて比べ（`withoutFeature`）、値は別に確かめる形へ変わった。さらに本体は 4 生成器を見るが、godoc は moves の SQL だけを述べている。ファイル冒頭（3-5 行目）は直してあるが、関数の godoc が旧のまま残った。
  - **修正案**：「読んだ行は `FeatureJA` を除いて 25 列と同じで、`FeatureJA` は前後の空白を落とした値である。4 生成器（moves ・derived-backfill ・move-commands ・game-version）の up/down の SQL は 1 バイトも変わらない」へ直す。

- **高-3** `scripts/check-migration-license.sh:33-34`（数え上げの注記が実装に追いついていない）
  - **問題**：ヘッダの規則 (4)(b) が、ゲームデータ表を「characters / moves / move_commands / move_derivations / preset_aliases / custom_states」の 6 つと列挙している。本サブで `GAME_TABLES`（149-153 行目）に `move_features` を足したので、7 つになった。検査は正しく動く（`--self-test` で陽性対照が赤）が、注記は「書いてはいけない表」を 1 つ欠いたまま残る。`retrospective-digest-verify-and-report.md` の「数 ・順で書いた注記は、隣に 1 つ足すと失効する」と同じ型である。
  - **修正案**：列挙に `move_features` を足す。または「ゲームデータ表（`GAME_TABLES` の定義を正本とする）」と書き、正本を指す形にする。

- **高-4** `docs/progress/M55-02-completion-report.md:188`（DoD の未充足）
  - **問題**：指示書 §7.1-5 の開発者の手動確認 (a)(b) の記入欄が空（`＿＿＿`）。チェックリスト §6 は「開発者の手動確認が無い」を重大としている。製造が同じ手順を流した結果（§5.2）はあるが、それは開発者の確認ではない。
  - **修正案**：開発者が §5.2 の手順で (a)(b) を流し、結果を記入する。外部ツールの実物の差分 CSV で試したかどうかも書く。**製造の欠陥ではなく、完了承認の前に満たす条件**として扱う。

### 中（M56着手と並行可）

- **中-1** `internal/seedgen/feature_merge.go:130-186`（`spliceFeatureColumn`）
  - **問題**：ループは、最後のレコードの `InputOffset` までしか `out` へ書かない。⇒ **最後のレコードの後ろにあるバイト（ファイル末尾の空行など）を黙って落とす**。`verifyFeatureMerge` は読み直した値しか比べず、`encoding/csv` は空行を読み飛ばすので、この欠落を捕まえない。
  - **再現**：レビューの写しで、`ryu.csv` の末尾に `\n` を 1 つ足した入力を合わせ込んだ。結果、行の数が 87 → 86 になった（`\n\n` を足すと 88 → 86）。エラーは出なかった。今の 32 本はどれも「末尾の改行 1 つ」なので該当しない。しかし手で編集した CSV ・外部ツールが保存し直した CSV では起こりうる。ヘッダコメント（13 行目）の「行末の形は元のまま残る」・完了報告 §3.4 の主張とも食い違う。
  - **修正案**：ループの後ろで `out.Write(src[prev:])` を足し、最後のレコードの後ろの残りを写す。末尾に空行がある入力のテストを `TestMergeFeatureDiff_TwentySixOverwriteClearKeep` の並びに足す。

- **中-2** `internal/seedgen/feature_merge.go:13`（コメントが実態と違う）
  - **問題**：「引用 ・改行 ・**BOM の有無** ・行末の形は元のまま残る」とある。しかし、BOM 付きの CSV は `Read` が `header column 1 = "﻿character_code"` で止めるので、そもそも合わせ込めない（レビューの写しで確かめた）。大きな声で止まるので危険はない。ただ、後任がこの文を根拠に「BOM 付きも扱える」と書き写すおそれがある。テストでは見つからない種類の記述である。
  - **修正案**：「BOM 付きの CSV は `Read` が止める（今の 32 本は BOM なし）」へ直す。

- **中-3** `docs/progress/M55-02-completion-report.md:293-299`（§7.2 常設の検査）
  - **問題**：20 本を「すべて EXIT=0」と並べただけで、コマンドごとの `EXIT=` と結果の行が無い。`rules-work-map.md` §2.4 の「『緑』とだけ書いて出力が無いものは、確かめていないものとして扱う」に当たる。`check-migration-license.sh --self-test` の陽性対照が赤になったことも、出力ではなく文で書かれている。
  - **レビューで確かめた分**：`check-artifact-integrity.sh` ・`check-migration-license.sh`（`--self-test` を含む）・`check-code-doc-refs.sh` は EXIT=0。**残り 17 本は確かめていない。**
  - **修正案**：§2 の形（出力をファイルに落とし、`EXIT=` と結果の行をコードブロックで貼る）で 20 本の結果を貼る。報告を入力に取る 3 本は、§9 を書いた後に回した結果に差し替える。

- **中-4** 仕様の確認（ハード列＝開発者のドメイン知識。コードは直さない）
  - **問題**：強度の語を持たない必殺技とその `_od` 版は別のまとまりになる。⇒ 素の版の特徴は OD 版へ継がれない。実データで 105 組ある（`zangief: double_lariat` ／ `double_lariat_od` ほか。上の「設計準拠性以外」の節）。§F の場面 6 と外部ツールの実装に合っているので、実装は正しい。ただ、「弱 ・中 ・強の無い技」の OD に特徴が付かないことを開発者が想定しているかは、文書から判断できない。
  - **修正案**：設計伝達レポート §4 に、件数と例を添えて「開発者への確認事項」として載せる。規則を変えるなら外部ツールとの取り決め（§C ・§E）も変わるので、設計卓の手番である。

### 低（将来対応）

- **低-1** `docs/progress/M55-02-completion-report.md:166`：「`TestRunFeatureModesGolden`（20 ケース。通し ・止める 5 ・生成で止める 4 ・引数 8）」とあるが、実際は 19 ケースである（`run_feature_modes_golden.json` の要素が 19。内訳＝通し 2 ・止める 5 ・生成で止める 4 ・引数 8）。数を直す。
- **低-2** `scripts/check-migration-license.sh:320-323`：規則 (5) は `os.listdir(GOLDEN_DIR)` の直下の `.sql` だけを見る。⇒ 新しい golden `internal/seedgen/testdata/m55-02/*.sql` は規則 (5) の走査に入らない。`REUSE.toml` の `internal/seedgen/testdata/**` が層 B へ解決するので、今は実害が無い。ただ、M33-03 が塞いだ「置き場を動かすと黙って外れる」と同じ形をしている。サブフォルダまで走査するか、本サブの完了報告にこの射程を書き残す。
- **低-3** `internal/seedgen/feature_sql.go:60-81`：26 列目の無い（特徴が 1 つも無い）キャラを `-mode features` に渡しても止まらない。生成される up は、そのキャラの `move_features` を全部消して何も入れない。報告に「行 0」と出るだけである。「入れ直す」の定義どおりだが、差分の合わせ込みを忘れたまま生成すると特徴が消える。ja の行が 0 のキャラに警告を出すとよい（止める必要は無い）。
- **低-4** `internal/seedgen/feature.go:50`：`FeatureTranslationLanguages` は書き換えのできる公開のスライスで、並びが golden に出る。パッケージの外から書き換えられないよう、非公開にするか、写しを返す関数（`FeatureLanguages()` と同じ形）にする。
- **低-5** `internal/seedgen/feature_merge.go:42-51` ・`feature.go:177-186`：差分 CSV ・訳のファイルに BOM が付いていると、ヘッダの誤り（`"﻿move_code"`）として止まる。外部ツールや AI の段が BOM 付きで出す可能性に備えるなら、先頭の BOM を落とすか、「BOM が付いている」と分かる誤りの文にする。

## 良かった点

- **§F の写しを手で写さず、`awk` でコードブロックから切り出していた。** レビューで同じ切り出しをして `diff` を取ると差は 0 だった。テストもヘッダ ・行の数 ・場面の数を確かめており、「表を書き換えて緑にする」経路を塞いでいる。
- **撤退条件 2 を実査で外した。** 32 本の CSV の書き方（BOM なし ・LF ・引用 1 か所 ・末尾の空白 2 か所）を数えた上で、`encoding/csv` で書き戻さずにバイト列へ継ぎ足す設計を選んだ。複数行の引用と CRLF でも位置の計算が正しいことを、レビューの写しで確かめた。書く前の自己検査（`verifyFeatureMerge`）と、テスト自身のバイト比較の両方が効くことを、破壊確認 (3a)(3b) で分けて示している。
- **Plan の段で、指示書の見込みのずれを 2 つ拾って開発者に回した。** 言語が 5 つであること（`zh-Hant`）と、`check-migration-license.sh` の `GAME_TABLES` に新しい表が無ければ `_data_` の無い投入が素通りすること。後者は陽性対照まで足している。
- **CLI の golden を別ファイルに分けた。** 既存の `TestRunFeatureColumnSameAsTwentyFive` の主張（26 列でも外形が同じ）を壊さずに済み、既存の golden の差を誤りの文だけに抑えた。
- **DB へ流すテストが「入れ直し」の性質を正しく突いている。** 2 回流す ・前の残りが消える ・他のキャラの行が残る ・down で 0 ・FK の宙吊りなし、を見ている。
- **`E-225` の確かめを完了報告に書いていた**（新規のファイルは `+` だけ ・deletions のある 8 本の名前）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 段 (ii) の全数（Go の debug ・Vitest ・E2E）は回し直していない。完了報告に貼られた出力を根拠にした。回し直したのは、関係するパッケージの Go テスト（`./internal/seedgen/` ・`./cmd/seedgen/` ・`./internal/infra/migration/` ・`./internal/migrationpin/` が EXIT=0）・`go vet`（同じパッケージで 0）・常設の検査 3 本（上記）だけである。
- 中-1 ・中-2 ・低-5 の再現と、実データの集計（止める判定 0 件 ・中-4 の 105 組）には、リポジトリの外（scratchpad）に写したパッケージへ足した一時テストを使った。リポジトリのファイルは変えていない（`git status --short` が空であることを確かめた）。
- 完了報告 §9 ・設計伝達レポートのレビュー集計と §7 ・progress-log の索引行は、Phase C ・D の後に書く欄なので、対象にしていない。
- 不明：中-4 の 105 組で、OD 版へ継がないのが開発者の意図どおりかは、文書から判断できない（§F の場面 6 は `hadoken` 単独の例だけで、`_od` 版を持つ素の技の例は無い）。

## 取り込み結果（自動トリアージ）

製造担当（`/ipf` の Phase C）が 2026-11-12 に判断した。取り込みのコミットは `9aa5e98`。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | 採用 | `.claude/commands/precheck_seed_data.md` の 26 列目の記述を as-built（`MoveRow.FeatureJA` ・継承 ・`move_features` ・`-mode features` ／ `feature-merge`）へ直した。Codex 側（`.codex/` ・`.agents/`）に同じ記述は無かった（`grep -rn '読んで捨て' .codex .agents` が 0 件）。⇒ 派生物の同期は要らない |
| 高-2 | 採用 | godoc を「FeatureJA の外で同じ ・既存 4 生成器の生成物が 1 バイトも変わらない」へ直した |
| 高-3 | 採用 | ヘッダの列挙に `move_features` を足し、「列挙の正本は `GAME_TABLES`」と書き添えた |
| 高-4 | 採用（開発者の手番） | 手動確認は開発者が行う（指示書 §7.1-5）。製造は同じ手順を流した結果を完了報告 §5.2 に書いた。開発者の記入欄は残してある。**製造では閉じられないので、完了報告の冒頭と progress-log の横断課題にも書いた** |
| 中-1 | 採用 | `spliceFeatureColumn` の後ろに `out.Write(src[prev:])` を足した。`TestMergeFeatureDiff_KeepsTrailingBytes` も足した |
| 中-2 | 採用 | コメントを「BOM 付きの CSV は扱わない（`Read` が先に止める）」へ直した |
| 中-3 | 採用 | 常設の検査を報告類を書いた後に回し直し、各本の EXIT= と結果の行を完了報告 §9.2 に貼った |
| 中-4 | 採用（開発者への確認事項） | 製造の欠陥ではない。§F の場面 6 と §D の 3 のとおりに動いている。開発者のドメイン知識の範囲（ハード列）なので、完了報告 §9.3 と設計伝達レポート §4 に質問として書いた。コードは変えていない |
| 低-1 | 採用 | 完了報告の数を 19 ケースへ直した |
| 低-2 | 不採用 | 今は `REUSE.toml` の `**` が層 B へ解決するので実害が無い。規則 (5) の射程を広げるのは常設の検査の変更であり、本サブの範囲外。設計伝達レポート §4 に followup の候補として残した |
| 低-3 | 採用 | `-mode features` で特徴が 0 行のキャラに警告を出す（止めない）。CLI の golden では `features-without-feature-column` の stdout だけが変わった |
| 低-4 | 不採用 | パッケージの公開の表（`csvColumns` 等）と同じ流儀であり、書き換える呼び出し元も無い。golden の並びは `TestBuildCharacterFeatures_Translations` の言語の並びの検査が固定している |
| 低-5 | 採用 | BOM を落とさず、「BOM が付いている」と分かる誤りの文で止める。元の CSV（`Read`）も BOM で止まるので、それに揃えた。テストを 2 つ足した |

- 「高」の不採用は 0 件。再レビューの往復は 0 回（上限 2）。
