# 設計伝達レポート（例外レポート） — `M52-02`（分割の前の安全網）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-12。`/ipf M52-02` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-02-safety-net-tests.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/tender-ride-dzi97b`**（push 済み）。着手基点 `5bbf04b`。テストのコミット 4 本（`573567d` ・`8fa6ae7` ・`571d66e` ・`b7a93dc`）＋ docs |
| 関連 | 完了報告 `docs/progress/M52-02-completion-report.md` ／ レビュー `docs/progress/m52-02-review.md` |
| レビュー集計 | 高 3 / 中 1 / 低 4 ＝ 全 8 件（＋質問 1）。採用 7（低-1 は一部採用）/ 不採用 1（低-4）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 ／ マイグレ 0 本 ／ 新規依存 0 ／ **prod のコードの差分 0**（`_test.go` ・`testdata/` だけ）／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | 変わらない |
| Plan の承認 | 2026-10-12。§9.4 の 3 点はすべて (a)＝全分岐に処遇 ／ 書き出しのバイトの golden を足す ／ 怪しい振る舞いは固定して報告 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §4-1 ・§4-2（固定した怪しい振る舞い 2 件＝直すかは設計卓 ・開発者）と §1-3（「戻り」の確かめ方。レビュー 高-1 で初版が穴だった）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

★本サブはテストだけであり、DES へ反映する仕様は無い。以下は指示書 §7.4 が §1 に求める 3 点と、分割の波が前提にする事実である。

### §1-1 前後の関数のカバレッジ（`go test -count=1 -coverprofile` ＋ `go tool cover -func`）

| 関数 | 前（`5bbf04b`） | 後 |
|---|---|---|
| `combo.UpdateWithKeyChange` | 57.5% | **95.6%** |
| `csvcore.decodeRow` | 88.6% | **100.0%** |
| `comboio` の `ParsePreview` ／ `Commit` | 86.9 ／ 81.2 | 95.1 ／ 93.8 |
| `commitOneCombo` ・`commitOneSetup` ・`resolveSetupParent` ・`isOnlySetupDuplicateError` ・`okiOptionsFromFlatFlags` ・`toModelModifiers` ・`resolve` ・`rawToPtr` ・`validationText` | 70.0 ・74.1 ・80.0 ・71.4 ・94.1 ・66.7 ・86.4 ・50.0 ・0.0 | すべて 100.0 |
| `checkDuplicate` ／ `toCreateInput` | 85.7 ／ 81.8 | 92.9 ／ 90.9 |
| パッケージ `service/combo` ／ `service/comboio` ／ `csvcore` | 74.8 ／ 81.7 ／ 81.9 | 81.3 ／ 91.8 ／ 84.3 |

- 足したテスト 25 本（サブテスト込み 70）。段 (ii) の Go 全数は基準値 1884 → 1909（＋25）で一致。

### §1-2 「到達できない」「足すほどでない」とした分岐（10 ブロック）と理由

| 処遇 | 場所 | 理由（ソースで確かめた） |
|---|---|---|
| 不達 | `service.go:928-931`（`RowsAffected` の err） | modernc.org/sqlite v1.58.0 の `(*result).RowsAffected` は常に nil の err（`result.go:36-42`） |
| 不達 | `import.go:37-39` ・`143-145`（combo CSV の err が FileError 無しで返る） | `ParseAndValidate` が err を返す全経路で `FileError` を立てる（`csvimport.go:91-185` ・`228-232`） |
| 不達 | `import.go:96-98` ・`173-175`（setup CSV の同上） | `ParseSetupsCSV` も同じ（`validate.go:386-475`） |
| 不達 | `import.go:107-109`（setup 行の WARNING） | `decodeSetupRow` は WARNING を出さない（`validate.go:477-554`。出すのはすべて ERROR） |
| 不達 | `import.go:343-345` ・`370-372`（未知のキャラ） | 取込は Lookup を必ず注入し、未知のキャラは csvcore の VAL-I06 で ERROR 行（`Combo=nil`）になる |
| 不要 | `service.go:935-938`（`COUNT(*)` の Scan の失敗） | 必ず 1 行返る。同じ tx の中で DB 障害を起こすにはドライバの差し替えが要る |
| 不要 | `service.go:1092-1094`（`tx.Commit` の失敗） | I/O 障害の級。コミット前のすべての失敗で戻りを確かめている |

- ★分割の波は、これらの分岐を「テストで守られていない」と扱うこと。分割で到達可能になったら（例＝ヘルパへ切り出して別の呼び手から呼ぶ）、そのときテストを足す。

### §1-3 「トランザクションが戻った」の確かめ方（分割の波の前提）

- `UpdateWithKeyChange` の途中失敗 19 ケースは、**(1) コミット済みの状態が不変と (2) `db.Stats().InUse == 0`** の 2 段で確かめる（(1)＝旧行が生きたまま ・新行 0 ・紐付けが旧行のまま、(2)＝Rollback されて接続が返った）（`update_with_key_change_branches_test.go` の `assertRolledBack`）。
- **★(1) だけでは Rollback の消失を検出しない**（レビュー 高-1。テスト DB は WAL で接続数に上限が無く、確かめる読み取りは別の接続になる）。初版はこの穴を持っており、レビュアーが「defer の `tx.Rollback()` を消しても緑」を実測した。取り込み後は同じ破壊で 19 ケースすべてが赤（完了報告 §4.2 の D7）。
- ⇒ **分割の波で `err` を `:=` でシャドーして defer の Rollback が効かなくなる退行は、今は検出される。** 他の関数（`Materialize` ・`UpdateMetadata` 等）の安全網を作るときも同じ 2 段が要る。

### §1-4 書き出しのバイトの golden

- `internal/service/comboio/csvcore/testdata/export_golden_combos.csv` ・`export_golden_setups.csv`（`TestExportGolden_*`）。入力は既存の `goldenCombos()` と、`TestSetupRoundTrip` と同じ 2 行。
- **既存の往復テストは、書き出しを CRLF に変えても緑のままだった**（完了報告 §4.2 の D6 の末尾）。⇒ `M52-overview` §4-1 の「出力のバイトが同じ」は、今はこの golden で判定できる。
- 更新は `TACPENDIUM_UPDATE_GOLDEN=1`（`internal/seedgen` と同じ名前。§4-3）。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| §9.4-1 どこまで足すか | (a) 通っていない分岐すべてに処遇 |
| §9.4-2 書き出しのバイトの固定 | (a) `testdata/` の golden を足す |
| §9.4-3 怪しい振る舞い | (a) 今の振る舞いのまま固定して報告（§4-1 ・§4-2） |

### 3-2 推測で進めた点（指示書 §9.2）

- tx へ直接書く 2 つの UPDATE（旧行の論理削除 ・後継 id）の失敗は、**テスト DB に `RAISE(ABORT)` のトリガを置いて起こした**（リポジトリを経ないため故障注入の包みが効かない）。
- `commitOneCombo` の検証エラー（`import.go:238-241`）は stub で起こした（csvcore を通りサービスの検証だけで ERROR になる実データを作れなかった）。
- テストの名前 ・ファイルの分け方（既存ファイルへは追記せず新規 5 ファイル）・golden の環境変数の名前。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 （新規の候補）`uwk-reload-failure-returns-input-built-combo`

- **何が起きるか**: `UpdateWithKeyChange` はコミットの後に新行を `FindByID` で読み直す。**失敗すると警告ログだけを出し、入力から組んだ combo を nil エラーで返す**（`internal/service/combo/service.go:1096-1101`）。PUT の応答は成功だが、返る combo は DB の行と違う（`recipe_cache` が空 ・タグを持たない）。データ自体は正しくコミット済み。
- **根拠**: `TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsInputBuiltCombo`（今の振る舞いを固定）。
- **割付の候補**: `M52` の Go の波で `service/combo` を分けるときに「直すか ・このまま仕様とするか」を決める（分割で振る舞いを動かさないため、決めるのは分割の前か後の別手番）。
- **新規登録**。

### §4-2 （新規の候補）`import-commit-writes-combos-before-setup-csv-check`

- **何が起きるか**: 取込の確定（`Commit`）はコンボを 1 行ずつ作成してから setup CSV を検証する。**setup CSV がファイルごと拒否されると `Commit` はエラー（`import: setup csv rejected: …`）を返すが、選んだコンボは既に作成されている**（`internal/service/comboio/import.go:156-175`。取込は 1 つのトランザクションではない）。プレビューは同じ拒否を `SetupFileError` で返すため、画面の流れでは通常プレビューで気づける。
- **根拠**: `TestImportBranches_SetupFileRejected`（エラーの後にコンボが 1 件あることを固定）。
- **割付の候補**: 取込の改修のとき（例＝確定の前に両 CSV を検証する順へ変える）。API の応答（エラーなのに書かれている）に関わるため、直すなら利用者に見える変化として開発者の判断が要る。
- **新規登録**。

### §4-3 （新規の候補）`golden-update-env-always-on-risk`（レビュー 低-4 の繰越・不採用の理由）

- **何が起きるか**: `TACPENDIUM_UPDATE_GOLDEN` が CI 等で常に立っていると、golden のテストは比べずに書き直して緑になる。本サブの `csvcore` の golden と既存の `internal/seedgen` の凍結 golden の両方が同じ型。
- **不採用の理由**: CI ・検査の追加は本サブ（テストを足すだけ・指示書 §2.2）の範囲外。両方に効く検査として 1 か所で足すのがよい。
- **割付の候補**: 改善レーン（`.github/workflows/` の env に当該名が無いことを見る検査、等）。
- **新規登録**。

### §4-4 停止時記録の原稿

なし（往復 1 回で未解消の指摘なし）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 5bbf04b -- . ':!docs'` は新規 7 ファイル（`_test.go` 5 ・`testdata/*.csv` 2）の追加だけで deletions 0。prod の差分 0。
- 破壊確認 9 本の後の `git status --short` は空（完了報告 §4.2）。
- 段 (ii): Go `make test-go-debug` EXIT=0（ok 71）・Vitest 3349 passed ・E2E 463 passed（完了報告 §6）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

なし（振る舞いを変えていない）。

## §7 教訓（retrospective 行き）

※ 親は本節を読まなくてよい（設計担当が `retrospective-log` へバッチ反映する）。

- **「失敗したらトランザクションが戻る」を、別の接続からの読み取りだけで確かめると、Rollback の消失を検出しない。** WAL では他の接続にコミットされていない書き込みが見えないため、Rollback が無くても状態は「戻った」ように見える。⇒ **「接続がプールへ返った（`db.Stats().InUse == 0`）」か「同じ行へ直後に書ける」も合わせて確かめ、Rollback を消す破壊確認を 1 本置く。** 製造は破壊確認を 6 本置いていたが、壊したのはすべて「失敗の分岐の中身」であり、**確認の土台（Rollback）そのものは壊していなかった。** 破壊確認を選ぶときは「テストが何を根拠に緑と言っているか」の土台を 1 本は壊すこと（レビュー 高-1）。
- 往復テスト（書き出し → 取込 → 同値）は、書き出しのバイトの変化（改行 ・引用）を検出しない。分割の「出力が同じ」はバイトの golden で判定すること。
