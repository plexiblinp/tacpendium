# M52-02 完了報告：分割の前の安全網（`comboio` の取込 ・`UpdateWithKeyChange` ・`decodeRow` のテストを厚くする）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M52-02-safety-net-tests.md` v1.0.0 |
| 実行 | `/ipf M52-02`（`implement_plan_full`）。§3.3 の実査と §9.4 の 3 点を Plan Mode で示し、開発者の回答と承認を得てから実装した |
| 着手基点 | `5bbf04b`（ブランチ `claude/tender-ride-dzi97b`。作業ツリーはクリーン） |
| 実施日 | 2026-10-12 |
| 段 | 段 (ii)（`internal/service/` の `_test.go` ・`testdata/` に触れた） |
| prod のコード | **変更なし**（§6.2 に `git diff --stat` を貼る） |
| スキーマ ・マイグレ ・API ・画面 | 変更なし ・消費なし |
| 新規依存 | なし（テストの道具も既存のものだけ） |
| CHANGE | 不要（振る舞いを変えていない） |

---

## 1. 要約

- **§1.2 の 3 群の、通っていなかった分岐すべてに処遇を付けた**（§9.4-1 (a)）。足したテストは **25 本**（トップレベル。サブテスト込みで 70。うち 1 本はレビュー 中-1 の取り込みで足した）。到達できない ／ 足すほどでないとした分岐は **10 ブロック**で、どれも理由を書いた（§2）。
- 関数のカバレッジ（前 → 後。判定は §2 の表で行い、数は目標ではない）: `UpdateWithKeyChange` 57.5 → **95.6%** ・`decodeRow` 88.6 → **100%** ・`import.go` の 13 関数は 8 本が 100%、残る 5 本は到達できない分岐だけが残る（§3）。
- **書き出しのバイトを固定する golden を足した**（§9.4-2 (a)）。既存の往復テストは、書き出しの改行を CRLF に変えても**緑のまま**だった（§4.2 の D6 で実測）。
- **怪しい振る舞いを 2 件、今の振る舞いのまま固定した**（§9.4-3 (a)。§5）。どちらも prod は変えていない。
- 破壊確認は 9 本（書き込み経路 8 本 ＋ golden 1 本。D7〜D9 はレビューの取り込みで足した）。すべて「壊すと赤 ・戻すと緑」で、最後の `git status` は空。
- **レビューの 高-1 を取り込んだ**: 初版の「戻り」の確認は別の接続から読むだけで、**Rollback を消しても緑だった**。`db.Stats().InUse == 0`（接続がプールへ返った）の確認を足し、Rollback を消すと 19 ケースすべてが赤になることを D7 で示した（§4.2）。

## 1.1 Plan の承認（§9.4 の 3 点・開発者の回答の引用）

2026-10-12、AskUserQuestion への開発者の回答（逐語）:

```
§9.4-1：テストをどこまで足しますか？ … ="(a) 全分岐（推奨）"
§9.4-2：書き出した CSV のバイトそのものを固定するテストは、今ありません … 1 本足しますか？ ="(a) 足す（推奨）"
§9.4-3：テストで怪しい振る舞いが見つかったらどうしますか？ … ="(a) 固定して報告（推奨）"
```

その後 ExitPlanMode で計画が承認された（計画＝§3.3 の実査結果 ・処遇の案 ・作業手順）。

---

## 2. 分岐ごとの処遇の表（§1.2-4 ・§4.2）

処遇: **足** = テストを足した ／ **不達** = 到達できない ／ **不要** = 足すほどでない。行番号は着手基点 `5bbf04b`。

### 2.1 `UpdateWithKeyChange`（`internal/service/combo/service.go`）

テストのファイル＝`internal/service/combo/update_with_key_change_branches_test.go`。表駆動のサブテスト名は `TestUpdateWithKeyChange_MidTxFailure_RollsBack/<名前>`。**表駆動の全ケースで、エラーが返ることに加えて 2 つを確かめる。(1) コミットされた状態が変わっていない＝「旧行が生きたまま ・version 不変 ・後継 id が NULL ・表記キャッシュが在る ・コンボが 1 件のまま ・旧行の combo_setups 1 件 ・成立条件 2 件 ・ステップ 2 件」。(2) トランザクションが実際に Rollback された＝`db.Stats().InUse == 0`。**

★(2) はレビュー 高-1 の取り込みで足した。初版は (1) だけで「トランザクションが戻った」と書いていたが、テスト DB は WAL で接続数に上限が無く、(1) の読み取りは別の接続から行う。⇒ コミットされていない書き込みは Rollback の有無に関わらず見えず、**Rollback を消しても緑だった**（レビュアーが基点のツリーの複写で実測）。★コミット `571d66e` のメッセージ「トランザクションの戻りを固定する」は、この時点では (1) だけを指しており実際より強い主張である（履歴は書き換えない。`b7a93dc` で (2) を足した）。

| 行 | 振る舞い | 処遇 | テスト ／ 理由 |
|---|---|---|---|
| 874-876 | `BeginTx` の失敗 → `begin tx: …`（何も書かない） | 足 | `TestUpdateWithKeyChange_BeginTxFails_ReturnsErrorWithoutWriting`（キャンセル済みの ctx） |
| 908-911 | KA を変えて引き継ぎ指定なし → 件数取得の失敗 | 足 | `…/CountComboSetups` |
| 923-926 | 旧行の論理削除（tx へ直接の UPDATE）の失敗 | 足 | `…/SoftDeleteOld`（テスト DB に `RAISE(ABORT)` のトリガ） |
| 928-931 | `RowsAffected` の失敗 | **不達** | modernc.org/sqlite v1.58.0 の `(*result).RowsAffected` は常に `nil` の err を返す（`result.go:36-42`）。`database/sql` はドライバの err をそのまま返すだけである |
| 935-938 | 旧行の生存数の `Scan` の失敗 | **不要** | `SELECT COUNT(*)` は必ず 1 行を返す。同じ tx の中で DB 障害を起こすには、ドライバの差し替えが要り、テストの費用が見合わない |
| 939-942 | 旧行が無い → `ErrNotFound` | 足 | `TestUpdateWithKeyChange_OldRowMissing_ReturnsNotFound` |
| 954-957 | 旧行の出所の読み取りの失敗 | 足 | `…/FindOldForCarry` |
| 965-968 | 新行の INSERT の失敗 | 足 | `…/InsertCombo` |
| 980-983 | 後継 id の UPDATE（tx へ直接）の失敗 | 足 | `…/MarkSuperseded`（トリガ） |
| 985-988 | ステップの INSERT の失敗 | 足 | `…/InsertSteps` |
| 994-997 | carry_all の付け替えの失敗 | 足 | `…/CarryAll_UpdateRefs` |
| 1000-1003 | unlink_all の解除の失敗 | 足 | `…/UnlinkAll_Delete` |
| 1009-1012 | unlink_all の後の付け替えの失敗 | 足 | `…/UnlinkAll_UpdateRefs` |
| 1014-1017 | individual の除外解除の失敗 | 足 | `…/Individual_DeleteExcluding` |
| 1018-1021 | individual の付け替えの失敗 | 足 | `…/Individual_UpdateRefs` |
| 1027-1030 | 引き継ぎ指定なしの付け替えの失敗 | 足 | `…/NoCarryOptions_UpdateRefs` |
| 1050-1053 | 成立条件の付け替えの失敗 | 足 | `…/MoveSetupResults` |
| 1060-1063 | 確定反撃の付け替えの失敗 | 足 | `…/MovePunishes` |
| 1065-1068 | 旧行の表記キャッシュ削除の失敗 | 足 | `…/DeleteOldCache` |
| 1069-1072 | 新行の表記キャッシュ再計算の失敗 | 足 | `…/RecomputeCache` |
| 1080-1081 | タグの付け替えが FK 以外の理由で失敗 → `replace tag associations: …` | 足 | `…/ReplaceTags`。★Plan では「無効なタグ ID → `ErrInvalidTagID`」と書いたが、実装で読み直すと、通っていなかったのは**その下の FK 以外のエラーの分岐**だった（FK の分岐は既存のテストが通している）。⇒ 故障注入で FK 以外のエラーを起こした |
| 1085-1086 | 起き攻めオプションを**新行へ**書く（成功） | 足 | `TestUpdateWithKeyChange_Success_WritesOkiOptionsToNewRow`（レビュー 中-1 で足した。新行 2 件 ・旧行 0 件 ・uses_dr まで） |
| 1086-1089 | 起き攻めオプションの置き換えの失敗 | 足 | `…/ReplaceOkiOptions` |
| 1092-1094 | `tx.Commit` の失敗 | **不要** | SQLite の commit の失敗は I/O 障害の級であり、起こすにはドライバの差し替えが要る。コミットの前のすべての失敗で戻りを確かめているため、費用が見合わない |
| 1097-1101 | コミット後の新行の読み直しの失敗 → **エラーにせず、入力から組んだ combo を返す** | 足 | `TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsInputBuiltCombo`（**§5-1 の怪しい振る舞い**） |

### 2.2 `comboio/import.go`

テストのファイル＝`internal/service/comboio/import_branches_test.go`（`package comboio_test`）／ `internal/service/comboio/import_internal_test.go`（`package comboio`）。

| 行 | 関数 | 振る舞い | 処遇 | テスト ／ 理由 |
|---|---|---|---|---|
| 23-25 | `ParsePreview` | キャラ表が読めない → 全体エラー | 足 | `TestImportBranches_ResolverLoadError_PreviewAndCommitFail` |
| 37-39 | `ParsePreview` | combo CSV の err が `FileError` 無しで返る | **不達** | `csvcore.ParseAndValidate` が非 nil の err を返すのは `fileReject` と `buildHeaderIndex` の 2 経路だけで、どちらも必ず `res.FileError` を立てる（`csvimport.go:91-185` ・`228-232`）。⇒ `if FileError != nil` が先に当たる |
| 69-71 | `ParsePreview` | 重複判定の失敗 → 全体エラー | 足 | `TestImportBranches_CheckDuplicateError_PreviewFailsWhole` |
| 93-96 | `ParsePreview` | setup CSV のファイル拒否 → `[CODE] …` の文字列 | 足 | `TestImportBranches_SetupFileRejected` |
| 96-98 | `ParsePreview` | setup CSV の err が `FileError` 無しで返る | **不達** | `ParseSetupsCSV` も非 nil の err を返す 5 経路すべてで `FileError` を立てる（`validate.go:386-475`） |
| 104-107 | `ParsePreview` | setup 行の ERROR を Errors へ | 足 | `TestImportBranches_SetupErrorRow_PreviewListsCommitSkipsSilently` |
| 107-109 | `ParsePreview` | setup 行の WARNING を Warnings へ | **不達** | `decodeSetupRow` は WARNING を 1 つも出さない（出すのは VAL-I01 ・I05 ・S06 ・S02 で、すべて ERROR。`validate.go:477-554`） |
| 132-134 | `Commit` | キャラ表が読めない → 全体エラー | 足 | `TestImportBranches_ResolverLoadError_PreviewAndCommitFail` |
| 143-145 | `Commit` | combo CSV の err が `FileError` 無しで返る | **不達** | 37-39 と同じ理由 |
| 161-162 | `Commit` | 選ばれていない行を読み飛ばす（レポートにも出さない） | 足 | `TestImportBranches_UnselectedRowNotImportedNorReported` |
| 170-172 | `Commit` | setup CSV のファイル拒否 → 全体エラー | 足 | `TestImportBranches_SetupFileRejected`（**§5-2 の怪しい振る舞い**） |
| 173-175 | `Commit` | setup CSV の err が `FileError` 無しで返る | **不達** | 96-98 と同じ理由 |
| 177-178 | `Commit` | ERROR の setup 行を黙って読み飛ばす | 足 | `TestImportBranches_SetupErrorRow_PreviewListsCommitSkipsSilently` |
| 201-202 | `commitOneCombo` | report の failed の計上 | 足 | 下の失敗系すべて（Summary.Failed を確かめる） |
| 213-216 | `commitOneCombo` | 重複判定の失敗 → 行が failed | 足 | `TestImportBranches_CheckDuplicateError_CommitRowFailed` |
| 229-232 | `commitOneCombo` | タグの解決の失敗 → 行が failed | 足 | `TestImportBranches_TagResolveError_RowFailed`（ListTags ／ CreateTag） |
| 234-237 | `commitOneCombo` | Create のエラー → 行が failed | 足 | `TestImportBranches_CreateErrorAndValidationError_RowFailed/CreateError` |
| 238-241 | `commitOneCombo` | Create の検証エラー → 行が failed（`validationText`） | 足 | 同 `/ValidationError`。★推測で stub にした——csvcore を通り、サービスの検証だけで ERROR になる実データを短時間で作れなかったため（Plan の §2.2 の注記どおり） |
| 260-261 | `commitOneSetup` | report の failed の計上 | 足 | 下の setup の失敗系 |
| 272-275 | `commitOneSetup` | 親の取得の失敗 → 行が failed | 足 | `TestImportBranches_NumericParent_ResolvesExistingOrFails/存在しない_ID` |
| 284-287 | `commitOneSetup` | CreateSetup のエラー → 行が failed | 足 | `TestImportBranches_CreateSetupErrorAndValidationError_RowFailed/CreateError` |
| 300-301 | `commitOneSetup` | S04 以外を含む検証エラー → 行が failed | 足 | 同 `/ValidationErrorWithS04`（S04 との併発でも failed） |
| 312-314 | `resolveSetupParent` | 数値の親 → 既存コンボ ID として解決 | 足 | `TestResolveSetupParent` ・`TestImportBranches_NumericParent_…/既存の_ID` |
| 324-326 | `isOnlySetupDuplicateError` | ERROR 0 件 → false | 足（単体） | `TestIsOnlySetupDuplicateError`。★呼び手（`commitOneSetup`）は `vr.HasError()` の後でしか呼ばないため、取込の入口からは到達しない |
| 328-330 | `isOnlySetupDuplicateError` | S04 と他の ERROR の併発 → false | 足 | 同上 ＋ `…/ValidationErrorWithS04` |
| 343-345 | `checkDuplicate` | 未知のキャラ → nil | **不達** | 取込は Lookup を必ず注入する（`importOptions`）。未知のキャラは csvcore の VAL-I06 で ERROR 行（`Combo=nil`）になり、`checkDuplicate` は呼ばれない。Lookup と `characterID` は同じキャラ表（`codeResolver`）を引く |
| 357-359 | `checkDuplicate` | CheckDuplicate のエラーを包む | 足 | 69-71 ・213-216 のテスト（`check duplicate: …` の文言まで確かめる） |
| 370-372 | `toCreateInput` | 未知のキャラ → エラー | **不達** | 343-345 と同じ理由 |
| 380-382 | `toCreateInput` | タグの解決の失敗を包む | 足 | `TestImportBranches_TagResolveError_RowFailed` |
| 428-430 | `okiOptionsFromFlatFlags` | true の組だけ行を作る | 足 | `TestImportBranches_CommitWritesOkiModifiersSituationAndSkipsEmptyTag`（`combo_oki_options` の行まで） |
| 481 | `toModelModifiers` | modifiers を持つステップ → 非 nil | 足 | `TestToModelModifiers` ＋ 上の書き込みテスト（`combo_steps.modifiers` まで） |
| 508-510 | `resolve` | ListTags の失敗 | 足 | `TestImportBranches_TagResolveError_RowFailed/ListTags` |
| 518-519 | `resolve` | 名前が空のタグは紐付けない（行は取り込む） | 足 | 上の書き込みテスト（`combo_tags` 1 件 ・空の名前の `tags` 0 件） |
| 530-532 | `resolve` | CreateTag の失敗 | 足 | `TestImportBranches_TagResolveError_RowFailed/CreateTag` |
| 564-565 | `rawToPtr` | 非空 → 文字列 | 足 | `TestRawToPtr` ＋ 上の書き込みテスト（`combos.situation` まで） |
| 575-587 | `validationText` | 0 件 ／ 複数件の連結 | 足 | `TestValidationText_EmptyAndJoined` ＋ 238-241 ・300-301 のテスト |

### 2.3 `csvcore.decodeRow`（`internal/service/comboio/csvcore/validate.go`）

テストのファイル＝`internal/service/comboio/csvcore/decode_row_branches_test.go`（入口 `ParseAndValidate` 経由）。

| 行 | 振る舞い | 処遇 | テスト |
|---|---|---|---|
| 24-27 | セルがバイト上限を超える → VAL-I01 の ERROR（行レベル） | 足 | `TestDecodeRow_UncoveredBranches/VAL-I01_CellOverMaxCellBytes_RowError` |
| 37-39 | character_code が空 → VAL-I05 の ERROR | 足 | `…/VAL-I05_EmptyCharacterCode_RowError` |
| 82-85 | 本登録で DR 版だけ true → VAL-C11 の WARNING | 足 | `…/VAL-C11_DRWithoutBase_PublishedWarning` ＋ 対照 `TestDecodeRow_C11_NotAppliedToDraft` |
| 135-137 | situation が不正な JSON → VAL-I05 の ERROR | 足 | `…/VAL-I05_InvalidSituationJSON_RowError` |
| 144-147 | tags が不正な JSON → VAL-I05 の ERROR | 足 | `…/VAL-I05_InvalidTagsJSON_RowError` |
| 170-174 | recipe が不正な JSON → VAL-I05 の ERROR（VAL-C09 は重ねない） | 足 | `…/VAL-I05_InvalidRecipeJSON_RowErrorWithoutC09` |
| 195-198 | move_code も modifiers.type も空のステップ → VAL-I05 の WARNING | 足 | `…/VAL-I05_StepWithoutMoveCodeOrType_Warning` |

### 2.4 書き出しのバイト（§9.4-2 (a)）

`internal/service/comboio/csvcore/export_golden_test.go`（`TestExportGolden_CombosCSVBytes` ・`TestExportGolden_SetupsCSVBytes`）。固定の入力＝既存の `goldenCombos()` と、`TestSetupRoundTrip` と同じ 2 行の `goldenSetups()`。比べる先＝`csvcore/testdata/export_golden_combos.csv` ・`export_golden_setups.csv`。更新は `TACPENDIUM_UPDATE_GOLDEN=1`（`internal/seedgen` の凍結 golden と同じ名前の環境変数。推測で揃えた）。

### 2.5 数（不達 ・不要）

- **不達 8 ブロック**: service.go 928-931 ／ import.go 37-39 ・96-98 ・107-109 ・143-145 ・173-175 ・343-345 ・370-372。
- **不要 2 ブロック**: service.go 935-938 ・1092-1094。
- 付けた処遇の理由のうち、ソースを読んで確かめたもの: RowsAffected（ドライバの `result.go`）／ `ParseAndValidate` ・`ParseSetupsCSV` の return 全経路 ／ `decodeSetupRow` の出す severity。

---

## 3. 前後のカバレッジ（§3.3-1。`go test -count=1 -coverprofile` ＋ `go tool cover -func`）

| 関数 | 前（基点 `5bbf04b`） | 後 |
|---|---|---|
| `UpdateWithKeyChange` | 57.5% | **95.6%** |
| `decodeRow` | 88.6% | **100.0%** |
| `ParsePreview` | 86.9% | 95.1% |
| `Commit` | 81.2% | 93.8% |
| `commitOneCombo` | 70.0% | 100.0% |
| `commitOneSetup` | 74.1% | 100.0% |
| `resolveSetupParent` | 80.0% | 100.0% |
| `isOnlySetupDuplicateError` | 71.4% | 100.0% |
| `checkDuplicate` | 85.7% | 92.9% |
| `toCreateInput` | 81.8% | 90.9% |
| `okiOptionsFromFlatFlags` | 94.1% | 100.0% |
| `toModelModifiers` | 66.7% | 100.0% |
| `resolve`（tagResolver） | 86.4% | 100.0% |
| `rawToPtr` | 50.0% | 100.0% |
| `validationText` | 0.0% | 100.0% |
| パッケージ `service/combo` | 74.8% | 81.3% |
| パッケージ `service/comboio` | 81.7% | 91.8% |
| パッケージ `comboio/csvcore` | 81.9% | 84.3% |

後の時点で 100% 未満の関数に残る未通過ブロックは、§2.5 の不達 ・不要の 10 ブロックと一致する（`go tool cover` の count=0 の行を列挙して突き合わせた）。

---

## 4. 破壊確認（§4.3）と否定形確認（§4.4）

### 4.1 手順

prod のファイルを scratchpad へ複写 → `sed` で 1 か所を壊す → 対象のテストを回す → 複写を書き戻す → 同じテストを回す。（`git checkout` ・`restore` は `deny` のため、書き戻しは複写から行った。）

### 4.2 出力（逐語）

```
=== D1 UWK InsertCombo 失敗分岐: mutated (s/^\tif insertErr != nil {$/\tif insertErr != nil \&\& false {/)
 internal/service/combo/service.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
EXIT(broken)=1
--- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack (0.43s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/InsertCombo (0.02s)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/combo	0.437s
FAIL
EXIT(restored)=0

=== D2 okiOptionsFromFlatFlags の 1 フラグ: mutated (/addIf(dto.OkiStrikeMeatyBackTech, /d)
 internal/service/comboio/import.go | 1 -
 1 file changed, 1 deletion(-)
EXIT(broken)=1
--- FAIL: TestImportBranches_CommitWritesOkiModifiersSituationAndSkipsEmptyTag (0.24s)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/comboio	0.241s
FAIL
EXIT(restored)=0

=== D3 resolveSetupParent の数値分岐: mutated (s/if id, err := strconv.ParseInt(parentLocal, 10, 64); err == nil {/if id, err := strconv.ParseInt(parentLocal, 10, 64); err == nil \&\& false {/)
 internal/service/comboio/import.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
EXIT(broken)=1
--- FAIL: TestResolveSetupParent (0.00s)
    --- FAIL: TestResolveSetupParent/数値は既存コンボ_ID_とみなす (0.00s)
--- FAIL: TestImportBranches_NumericParent_ResolvesExistingOrFails (0.21s)
    --- FAIL: TestImportBranches_NumericParent_ResolvesExistingOrFails/既存の_ID (0.00s)
    --- FAIL: TestImportBranches_NumericParent_ResolvesExistingOrFails/存在しない_ID (0.00s)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/comboio	0.213s
FAIL
EXIT(restored)=0

=== D4 commitOneCombo の検証エラー分岐: mutated (s/^\tif vr.HasError() {$/\tif false \&\& vr.HasError() {/)
 internal/service/comboio/import.go | 4 ++--
 1 file changed, 2 insertions(+), 2 deletions(-)
EXIT(broken)=1
--- FAIL: TestImportBranches_CreateErrorAndValidationError_RowFailed (0.23s)
    --- FAIL: TestImportBranches_CreateErrorAndValidationError_RowFailed/ValidationError (0.01s)
panic: runtime error: invalid memory address or nil pointer dereference [recovered, repanicked]
FAIL	github.com/plexiblinp/tacpendium/internal/service/comboio	0.239s
FAIL
EXIT(restored)=0

=== D5 commitOneSetup の親取得失敗の計上: mutated (s/^\t\treport("failed", "親コンボ取得に失敗: "+err.Error())$/\t\treport("skipped", "親コンボ取得に失敗: "+err.Error())/)
 internal/service/comboio/import.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
EXIT(broken)=1
--- FAIL: TestImportBranches_NumericParent_ResolvesExistingOrFails (0.24s)
    --- FAIL: TestImportBranches_NumericParent_ResolvesExistingOrFails/存在しない_ID (0.00s)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/comboio	0.247s
FAIL
EXIT(restored)=0

=== D6 書き出しの改行(golden): mutated (0,/w.Comma = CSVComma/s//w.Comma = CSVComma; w.UseCRLF = true/)
 internal/service/comboio/csvcore/csvexport.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
EXIT(broken)=1
--- FAIL: TestExportGolden_CombosCSVBytes (0.00s)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/comboio/csvcore	0.003s
FAIL
EXIT(restored)=0
EXIT(RoundTrip, CRLF 化)=0
ok  	github.com/plexiblinp/tacpendium/internal/service/comboio	0.297s
ok  	github.com/plexiblinp/tacpendium/internal/service/comboio/csvcore	0.003s
```

**レビューの取り込みで足した 3 本（D7〜D9。`b7a93dc` の後・逐語）**:

```
=== D7 UWK の defer Rollback を消す: mutated (879s/^\t\t\t_ = tx.Rollback()$/\t\t\t_ = 0 \/\/ m52 destroy/)
 internal/service/combo/service.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
EXIT(broken)=1
--- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack (0.39s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/CountComboSetups (0.20s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/SoftDeleteOld (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/FindOldForCarry (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/InsertCombo (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/MarkSuperseded (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/InsertSteps (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/CarryAll_UpdateRefs (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/UnlinkAll_Delete (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/UnlinkAll_UpdateRefs (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/Individual_DeleteExcluding (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/Individual_UpdateRefs (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/NoCarryOptions_UpdateRefs (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/MoveSetupResults (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/MovePunishes (0.02s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/DeleteOldCache (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/RecomputeCache (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/ReplaceTags (0.01s)
    --- FAIL: TestUpdateWithKeyChange_MidTxFailure_RollsBack/ReplaceOkiOptions (0.01s)
--- FAIL: TestUpdateWithKeyChange_OldRowMissing_ReturnsNotFound (0.01s)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/combo	0.446s
FAIL
EXIT(restored)=0

=== D8 commitOneSetup の検証エラーの計上だけを壊す: mutated (300s/report("failed", /report("skipped", /)
 internal/service/comboio/import.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
EXIT(broken)=1
--- FAIL: TestImportBranches_CreateSetupErrorAndValidationError_RowFailed (0.23s)
    --- FAIL: TestImportBranches_CreateSetupErrorAndValidationError_RowFailed/ValidationErrorWithS04 (0.02s)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/comboio	0.234s
FAIL
EXIT(restored)=0

=== D9 UWK の起き攻めの書き先を旧行へ: mutated (1086s/ReplaceOkiOptions(ctx, tx, newID,/ReplaceOkiOptions(ctx, tx, oldID,/)
 internal/service/combo/service.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
EXIT(broken)=1
--- FAIL: TestUpdateWithKeyChange_Success_WritesOkiOptionsToNewRow (0.22s)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/combo	0.231s
FAIL
EXIT(restored)=0
```

- D7＝レビュー 高-1 の再現（defer の `tx.Rollback()` を消す）。初版のテストはこれで緑だった。取り込みの後は 19 ケースすべてと `OldRowMissing` が赤になる。D8＝レビュー 低-2（`commitOneSetup` の検証エラーの計上だけを壊す。D4 は panic で止まり setup 側を示せていなかった）。D9＝レビュー 中-1（成功時の起き攻めの書き先を旧行へ取り違える）。
- 書き込み経路は D1〜D5 ・D7〜D9 の 8 本（指示書の要求は 3 本以上）。D4 の `sed` は `commitOneCombo` と `commitOneSetup` の `if vr.HasError() {` の 2 か所に当たった（同じ字面のため）。赤になったのは `commitOneCombo` 側のテストである。
- **D6 の最後の 3 行**: 同じ破壊（CRLF 化）のまま、名前に `RoundTrip` を含む既存のテストを回すと **EXIT=0（緑）**。⇒ バイトの golden が無ければ、この変更は検出されなかった。
- 破壊確認の後の作業ツリー:

```
$ git status --short
（出力なし）
```

### 4.3 否定形確認（§4.4）

撤回する前提＝「入口（`ParseAndValidate` ・API）経由のテストが多ければ、中の関数も守られている」。§1.2 の関数のテストファイル（`internal/service/combo/*_test.go` ・`internal/service/comboio/*_test.go` ・`internal/service/comboio/csvcore/*_test.go`）を走査した。

```
grep -rnE "経由で(網羅|カバー|十分|担保|守)|十分に(テスト|網羅)|網羅済|カバー済|入口.{0,10}(経由|で).{0,10}(網羅|守られ|十分)|covered by|via ParseAndValidate" <上の 3 つの glob>
EXIT=1 hits=0
```

- 0 件。範囲を広げて「経由」だけで引いた 13 行（本サブの新規ファイルを除く）も読んだが、いずれも経路の説明（例＝「サービス経由ではもう作れないため直接書く」）であり、網羅を主張するものは無かった。⇒ 直したコメントは無い。
- ★ただし前提そのものは**事実と違った**: `decodeRow` は入口経由のテスト 31 本で 88.6% だったが、7 分岐（JSON の不正 3 種 ・VAL-C11 ・セルの上限など）は 1 度も通っていなかった。`import.go` の `validationText` は 0.0% だった。

---

## 5. 今の振る舞いのまま固定した「怪しい振る舞い」（§9.4-3 (a)。prod は変えていない）

1. **`UpdateWithKeyChange` のコミット後の読み直しの失敗**（service.go:1097-1101）——警告ログを出すだけで、**入力から組んだ combo を nil エラーで返す**。呼び手（PUT の handler）は成功として応答するが、返る combo は DB の行と違う（`recipe_cache` が空 ・タグを持たない）。データ自体は正しくコミット済み。固定したテスト＝`TestUpdateWithKeyChange_ReloadAfterCommitFails_ReturnsInputBuiltCombo`。
2. **取込の確定（`Commit`）は、コンボを書き込んでから setup CSV を検証する**（import.go:156-175）——setup CSV がファイルごと拒否されると `Commit` はエラーを返すが、**選んだコンボは既に作成されている**（取込は 1 つのトランザクションではない）。プレビューは同じ拒否を文字列で返すため、通常はプレビューで気づける。固定したテスト＝`TestImportBranches_SetupFileRejected`（エラーの後にコンボが 1 件あることを主張する）。

★どちらも直すかは設計卓 ・開発者が決める（指示書 §10）。

---

## 6. テスト（段 (ii)）

### 6.1 足したテストを `-count=1` で 3 回（逐語）

```
run1 EXIT=0 FAIL=0 PASS(top)=25 PASS(all)=70
run2 EXIT=0 FAIL=0 PASS(top)=25 PASS(all)=70
run3 EXIT=0 FAIL=0 PASS(top)=25 PASS(all)=70
```

（レビューの取り込みの後。`go test -count=1 -run '<足した 25 本の名前>' -v ./internal/service/combo/ ./internal/service/comboio/...` の出力をファイルへ全量落とし、`--- FAIL` ・`--- PASS` を `grep -c` で数えた。）

### 6.2 prod の差分が 0 であること ・変更の統計

```
$ git diff --stat 5bbf04b
 .../combo/update_with_key_change_branches_test.go  | 461 +++++++++++++++++
 .../comboio/csvcore/decode_row_branches_test.go    | 230 +++++++++
 .../service/comboio/csvcore/export_golden_test.go  |  67 +++
 .../csvcore/testdata/export_golden_combos.csv      |   5 +
 .../csvcore/testdata/export_golden_setups.csv      |   3 +
 internal/service/comboio/import_branches_test.go   | 568 +++++++++++++++++++++
 internal/service/comboio/import_internal_test.go   | 133 +++++
 7 files changed, 1467 insertions(+)
```

- 7 ファイルすべてが新規で、**deletions は 0**（`E-225` の観点で読んだ）。`_test.go` と `testdata/` 以外の差分は無い。
- （レビューの取り込みの後。`git diff --stat 5bbf04b -- . ':!docs'` で docs を除いて取った。）

### 6.3 Go 全数（`make test-go-debug` ＋ 件数の突き合わせ）

```
make test-go-debug > go-debug.txt 2>&1; echo EXIT=$?   → make test-go-debug EXIT=0
grep -cE "^--- FAIL|^FAIL" go-debug.txt                 → 0
grep -cE "^ok " go-debug.txt                            → 71

go test -count=1 -tags=debug -v ./... > after-go.txt 2>&1 → go test -v EXIT=0
FAIL=0 PASS(top)=1909 PASS(all)=2432 SKIP=8 ok=71
```

基準値（§3.3-5・着手前に前景で回した）＝ PASS(top) 1884 ／ PASS(all) 2362 ／ SKIP 8 ／ ok 71。**1884 ＋ 25 ＝ 1909、2362 ＋ 70 ＝ 2432 で一致する。**（レビューの取り込みの後に回し直した値。取り込み前は 1908 ／ 2431 で、同じく一致していた。）

### 6.4 Vitest 全数

```
make test-web > web.txt 2>&1; echo EXIT=$?   → EXIT=0
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
```

（取り込みの前と後の 2 回とも同じ値。上は取り込みの後〔`b7a93dc`〕に回し直したもの。）

### 6.5 E2E 全数

```
make e2e > e2e.txt 2>&1; echo "EXIT=$?"   → EXIT=0
grep -cE "^\s+✘" e2e.txt                  → 0
  463 passed (9.1m)
E2E ports: free (47390 5273 48390 49390)
```

（取り込みの後〔`b7a93dc`〕に回し直したもの。取り込みの前は 463 passed（10.1m）・EXIT=0。出力はファイルへ全量を落とした。件数は直近の `M45-05` 完了報告の 463 passed と同じ。）

### 6.6 常設の検査（1 本目 `check-artifact-integrity.sh`。リリース系 5 本は除く）

（完了報告 ・レビュー報告 ・progress-log ・設計伝達レポートを書き終えた後に回した。下の出力を貼った後にもう一度回して同じ結果であることを確かめた＝§9.3。）

```
# bash scripts/<name>.sh > <scratch>/chk-<name>.txt 2>&1; echo "<name> EXIT=$?"（1 本目 check-artifact-integrity）
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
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
```

---

## 7. ■ 併せて更新が要るもの

- CHANGE 番号の消費: なし。
- マイグレ連番の消費: なし。
- 版を上げた文書: なし。
- `docs-map.md` ・`code-facts.md`: 再生成しない（`D-979`。設計卓が行う）。
- `progress-log.md` への索引行: Phase D で追記する（実施の状態は §9 に書く）。

## 8. 判断したこと ・推測で進めた点

- **故障注入の形**: リポジトリ ・表記サービスはインタフェースを埋め込んだ包みで失敗させた（既存の `precheckSpyRepo` と同じ形）。tx へ直接書く 2 つの UPDATE（論理削除 ・後継 id）はリポジトリを経ないため、**テスト DB に `RAISE(ABORT)` のトリガを置いた**（推測で選んだ手段。他の案＝ドライバの差し替え〔費用が大きい〕／ 処遇を「不要」にする〔書き込み経路の戻りを確かめないことになる〕）。
- **comboio の失敗系は stub で起こした**: `comboio` は依存をすべてインタフェースで受けるため（`ComboService` 等）、本物を埋め込んで 1 メソッドだけ失敗させた。検証エラー（238-241）は csvcore を通ってサービスの検証だけで落ちる実データを見つけられず、stub で検証結果を返した（推測）。
- **テストの名前 ・ファイルの分け方**: 推測（指示書 §9.2）。既存のファイルへは追記せず、本サブの新規ファイルにまとめた（分割の波で「どれが安全網か」を引けるようにするため）。
- **golden の更新の環境変数の名前**: `internal/seedgen` と同じ `TACPENDIUM_UPDATE_GOLDEN` に揃えた（推測）。
- **Plan からの差分 1 件**: service.go 1080-1081 を「無効なタグ ID」ではなく「FK 以外のエラー」で通した（§2.1 の当該行）。

## 9. Phase B〜D（レビュー ・取り込み ・記録）

### 9.1 Phase B（レビュー）

fresh subagent（fork ではない `general-purpose`）でレビューした。報告＝`docs/progress/m52-02-review.md`。**高 3 ・中 1 ・低 4 ・質問 1。** レビュアーは基点のツリーを scratch へ展開し、そこで prod を壊して確かめた（リポジトリの prod には触れていない）。

### 9.2 Phase C（取り込み・自動トリアージ）

| ID | 採否 | 要旨 |
|---|---|---|
| 高-1 | 採用 | 「戻り」の確認が Rollback の消失を検出しなかった → `db.Stats().InUse == 0` を足し、D7 で赤を示した |
| 高-2 | 採用 | 「トリガ・故障注入を外してから」のコメントの誤り → 直した |
| 高-3 | 採用 | 完了報告 §2.2 の行の範囲の誤り 2 か所 → 直した |
| 中-1 | 採用 | 成功時の起き攻めの書き先のテストが無かった → 足した（D9） |
| 低-1 | 一部採用 | 旧行の `recipe_cache` を確認に足した。fixture が持たない列は足していない |
| 低-2 | 採用 | setup 側だけを壊す破壊確認 D8 を足した |
| 低-3 | 採用 | `publishedMinimal` のコメントを直した |
| 低-4 | 不採用 | CI の環境変数の監視は本サブの範囲外（指示書 §2.2）。設計伝達レポート §4 に候補として書く |

- **「高」の不採用は 0 件。** 採否の理由の全文はレビュー報告の末尾「取り込み結果（自動トリアージ）」に書いた。
- 再レビューは行っていない（往復 1 回＝上限 2 回の内）。

### 9.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾へ索引行を追記した（`### M52-02: …（2026-10-12）`。横断課題 3 件）。追記の直後に `check-progress-log-index.sh` が EXIT=0。
- 設計伝達レポート `docs/handover/design-reports/20261012-m52-02-design-exceptions.md` を作成した（§2 は 0 件。§4 に followup の新規候補 3 件）。
- 完了報告を書き終えた後に、常設の検査を回し直した（§6.6）。
