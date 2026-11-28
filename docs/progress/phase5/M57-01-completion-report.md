# M57-01 完了報告——書き込みの正しさの是正（CSV の数値の `local_id` ・タグの持ち主 ・無い技 id ・改名 ・別タブの版）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M57-01-write-integrity-fixes.md` v1.0.0 |
| ブランチ | `claude/nice-ptolemy-fu3bng`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `45f7d3d`（`Merge pull request #471`） |
| コミット | F-08 `ede3842` ／ F-03 `a74bc04` ／ F-05 ・仮説 9 `cdf89c7` ／ F-01 ・仮説 5 `6cc3779` ／ 別タブ ・F-03 の画面 `9611a19` ／ E2E `3c3f703` ／ ほかは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-12 |

---

## 1. 要約

- **F-01**: CSV 取込で、セットプレイの親の `parent_combo_local_id` が**同じ CSV のコンボ行の `local_id` に現れる**なら、その行で作られた（または `setups_only` で既存へ解決された）コンボにだけ付ける。作られていなければ**作らず `skipped`**（理由「親の行(local_id N)が取り込まれなかったためスキップ」）。同じ CSV に現れない数値は今までどおり既存コンボの id（`DES-006` §6）。プレビュー（`parentResolvable`）と画面（`setup-parent-outcome.ts`）も同じ規則にした。エラー行もプレビューで CSV の `local_id` を出すようにした（着手前は `row:N`）。
- **仮説 5**: 同じ `local_id` のコンボ行が 2 行以上あると、プレビューでそれらの行に `[VAL-LOCALID-DUP] local_id: …` の警告を出す。取込は今のまま後勝ち。画面の行の `key` を行番号へ変え、同じ `local_id` の行のチェックが後の行で外れないようにした。
- **仮説 9**: セットプレイの作成（`POST /api/combos/:id/setups`）・同梱（`POST /api/combos` の `setups[]`）・既存の付け替え（`POST /api/combos/:id/setup-links`）・**キャラを変える `PUT /api/combos/:id` が生きたセットプレイを引き継ぐとき**（レビュー 中-2 で足した）で、親コンボとキャラが違えば ERROR `VAL-S-PARENT-CHARACTER`（400 `validation_failed`）。取込は親のキャラを使うので構造上ずれない。
- **F-03**: コンボの保存（POST ・PATCH ・PUT）で、`tagIds` の重複を除いたうえで、すべてが操作する利用者のタグか確かめる。違えば 400 `invalid_tag_id`。画面は、別のタブで利用者が切り替わったら編集フォームを作り直す（dirty でなければ確かめずに、dirty なら確かめてから画面ごと読み込み直す）。
- **F-05**: 存在しない技 id を含む保存は検証の ERROR（400 `validation_failed`）。コンボ ・セットプレイは `VAL-C-MOVE-MISSING` ／ `VAL-S-MOVE-MISSING`、確定反撃の 4 経路は `VAL-PUNISH-REF-MISSING`、materialize の相手の技は `VAL-C-MOVE-MISSING`。「他キャラの技」の警告（VAL-C08 ・S03）の意味は変えていない。
- **F-08**: 改名で今と同じ名前は通す（重複の判定から自分の id を除く）。名前の制御文字（U+0000〜U+001F ・U+007F）は作成 ・改名とも 400 `user_name_invalid`。
- **別タブ**: 編集フォームは**最初に開いたときの `version` を送る**（PATCH ・PUT ・本登録への昇格）。取り直しで `initial` が変わっても送る版は変えない。保存が済んだら応答の版へ進める。⇒ 他のタブが先に保存していれば 409 になり、今の競合のダイアログ（入力を保ったまま）が出る。
- **スキーマ ・マイグレ ・既存のデータは変えていない。** `docs/design/` ・`followup-backlog.md` ・依存も変えていない。新しいコードの名前はすべて推測で付けた仮の名前（番号は設計卓が払い出す）。

## 1.1 Plan の承認（開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-12）:

- 指示書の解決＝「**はい**」（引数 `M57-01` → `M57-01-write-integrity-fixes.md`。`docs/progress/` に既存の成果物 0 件）
- §9.4-1 F-01 ・仮説 5 の知らせ方＝「**(a) skipped＋警告 (Recommended)**」
- §9.4-2 F-03 の画面の直し方＝「**(a) フォームを作り直す (Recommended)**」
- §9.4-3 F-05 の形＝「**(a) 検証で ERROR (Recommended)**」

その後、計画（ExitPlanMode）が承認された。計画の「未決事項」に書いた 2 点（新しいコードは仮の名前で入れる ／ 確定反撃の 400 の形）は推奨のまま進めた。**確定反撃の形は計画から 1 点変えた**——計画は新しい API コード `invalid_move_id` 等を書いたが、同じサービスの VAL-C17 が既に「400 `validation_failed` ＋ issue」の形で返しているため、それに揃えて `VAL-PUNISH-REF-MISSING` の issue にした（§9.4-3 (a) の「検証で ERROR」に近い形。新しい API コードは足していない）。**【2026-11-12 追記】開発者がこの形を受理した**（チャットでの回答＝「今のままでよいです」。設計伝達レポート §2-1）。

## 2. §3.3 着手前の確認の結果

1. **`M56-01` はマージ済み**——`ComboEditorLoader.tsx` が在り、`ComboEditorPage` から使われている。
2. **F-01 は今の HEAD でも再現した**——`resolveSetupParent` は「`createdByLocal` に無い数値なら既存の id」だった。テスト `TestF01_*` 3 本（選ばなかった行 ＋ 重複でスキップ ／ 作成に失敗 ／ エラー行）を先に書き、**直す前に赤**を確かめた（§6 の赤の出力）。
3. **仮説 5 も再現した**——一意性を見る箇所は無く（`csvcore/validate.go` の「local_id: 検証なし」）、`createdByLocal` へ 2 か所（`skip` 以外の重複の解決 ・作成）で書き、成功した最後の行が勝つ。警告は出ない。
4. **仮説 9 も再現した**——`ValidateSetupCreate` は親を読まない。API で別キャラのセットプレイを作れた（`TestCreateSetup_CharacterMismatchWithParent_IsValidationError` が直す前に赤）。取込は親のキャラを使うので構造上ずれない。
5. **F-05 の全経路**（存在しない id を受ける書き込みの API）:

| 経路 | 受ける id | 着手前 | 今 |
|---|---|---|---|
| `POST /api/combos` | `steps[].moveId` ・`starterMoveId` | WARNING → FK 違反で 500 | 400 `VAL-C-MOVE-MISSING`（field `steps[N].moveId` ／ `starterMoveId`） |
| `POST /api/combos` の `setups[]` | `setups[i].steps[].moveId` | 500 | 400 `VAL-S-MOVE-MISSING`（field `setups[i].steps[j].moveId`） |
| `PUT /api/combos/:id` | 同上 | 500 | 400 `VAL-C-MOVE-MISSING` |
| `PATCH /api/combos/:id` | （技 id を受けない。昇格は今の行の steps を検証） | — | 変えていない |
| `POST /api/combos/:id/setups` | `steps[].moveId` | 500 | 400 `VAL-S-MOVE-MISSING` |
| `PATCH /api/setups/:id` | `steps[].moveId` | 500 | 400 `VAL-S-MOVE-MISSING` |
| `POST /api/combo-punishes` | `opponentMoveId` | 500 | 400 `VAL-PUNISH-REF-MISSING`（コンボが無いときは今までどおり 404） |
| `POST /api/combo-punish-starters` | `selfCharacterId` ・`opponentMoveId` ・`starterMoveId` | 500 | 400 `VAL-PUNISH-REF-MISSING` |
| `POST /api/combo-punish-prunings` | `selfCharacterId` ・`opponentMoveId` | 500 | 400 `VAL-PUNISH-REF-MISSING` |
| `POST /api/combo-punish-curations` | `comboId` ・`opponentMoveId` | 500 | 400 `VAL-PUNISH-REF-MISSING` |
| `POST /api/combos/:id/materialize` | `opponentMoveId` | 500（監査はコード読み） | 400 `VAL-C-MOVE-MISSING`（field `opponentMoveId`。基底の 404 ・対象外の 400 が先） |
| キャラ ・コンボ ・セットプレイの id（パス ・VAL-C01 ・S01） | — | 既に 400 ／ 404 | 変えていない |
| 数えたが該当しない（レビュー 低-4 で足した行） | `PATCH /api/combos/:id`（技 id を受けない）・`POST …/setup-links`（`setupId` ・コンボは存在の検査で 404）・`PUT …/setups/:id/results`（404）・`PUT /api/presets/:id` の `moveId`（UPDATE の 0 行）・`PATCH /api/moves/:id` ・`POST /api/moves/:id/rush-variant` ・`PUT /api/session/user`（404）・`/api/users` ・`/api/tags`（技 id を受けない） | 既に 404 ／ 400 | 変えていない |

   FK 違反を 400 へ写す既存の形は `service/combo/service.go` の `isInvalidTagIDErr`。**500 を前提に動く画面は無かった**（`web/src` に `internal_error` で分岐する箇所は 0 件）⇒ 撤退条件 3 に当たらない。
6. **F-03**——`ReplaceTagAssociations` は持ち主を見ずに挿入し、同じ id の 2 回は主キー違反（FK 違反ではないため 500）。呼び手は POST ・PATCH ・PUT ・materialize（materialize は利用者のタグへ絞ってから呼ぶので該当しない）。検査はリポジトリの `ReplaceTagAssociations` の中に置いた（3 経路が同じ 1 か所を通る）。画面は `useComboEditorFormState` の lazy な初期化のため、別タブで利用者を切り替えても前の利用者の `tagIds` を持ち続けていた。
7. **別タブ**——原因はコードで確定した。フォームは初回の値で lazy に初期化されるのに、送る版は live の `initial` から読んでいた（PATCH ＝`buildPatchPayload` の `target.version` ／ PUT ＝`initial.version` ／ 昇格 ＝`PromoteToFinalButton` の `combo.version`）。Vitest（rerender で版を上げる）と E2E（同じ context の 2 ページ）で**直す前に赤**を確かめた（§6 の (3)）。［読み込み直す］は画面ごとの再読込なので、版の固定と矛盾しない ⇒ 撤退条件 2 に当たらない。
8. **影響を受けた既存のテスト ・golden**——§4.1。
9. **段 (ii) の基準値**（編集の前に前景で回し終えた）: Go `make test-go-debug` EXIT=0 ・`ok` 73 ・FAIL 0 ／ Vitest `make test-web` EXIT=0 ・`316 passed (316)` ／ `4585 passed (4585)` ／ E2E `make e2e` EXIT=0 ・`602 passed (11.9m)`。

**撤退条件**: 1〜3 のどれにも当たらなかった（どの F も今の HEAD で再現した）。

## 3. 実装（as-built）

| F | 置き場 | 形 |
|---|---|---|
| F-01 | `internal/service/comboio/import.go`（`resolveSetupParent` ・`csvLocalIDs` ・プレビュー）・`csvcore/csvimport.go` ・`validate.go`（`RowResult.LocalID`）・`web/src/features/combo-io/setup-parent-outcome.ts` | 解決は 3 段＝(1) 作られた ／ (2) 同じ CSV に現れるが作られていない → `parentNotImported`（skipped）／ (3) 同じ CSV に現れない数値 → 既存の id。エラー行も `local_id` を数えるため `RowResult` に `LocalID` を足した（Combo が nil でも読める） |
| 仮説 5 | `import.go`（`duplicateLocalIDRows`）・`ComboImportPage.tsx` ・ロケール 5 言語 `comboImport.val.VAL-LOCALID-DUP` ・`comboImport.col.local_id` | プレビューの WARNING。取込は後勝ちのまま |
| 仮説 9 | `internal/service/setup/service.go`（`parentCharacterMismatch`）・`internal/service/combo/service.go`（同梱）・`internal/service/combo/update_with_key_change.go`（`checkKeyChangeCharacterCarry`＝PUT）・`internal/api/setup/handler.go`（`ValidationFailedError` → 400） | `VAL-S-PARENT-CHARACTER`。field は `characterId` ／ `setups[i].characterId` ／ `setupId`。PUT は `unlink_all` ・`individual` で 0 件なら通す |
| F-03 | `internal/repository/combo/repository.go`（`ensureTagsOwnedBy` ・`dedupeInt64` ・`ErrTagNotOwned`）・`service/combo/service.go`（`isInvalidTagIDErr` が `ErrTagNotOwned` も拾う）・`api/combo/handler.go`（文言） | 400 `invalid_tag_id` の文言を「使えないタグ ID（存在しない ・ほかの利用者のタグ）」へ改めた（サーバ ・ロケール 5 言語） |
| F-03 の画面 | `web/src/features/combo/hooks/useComboEditorUserSwitch.ts` ・`components/UserSwitchedDialog.tsx` ・`ComboEditor.tsx` ・`useComboEditorDirtyGuard.ts`（`isUnsaved` を返す）・ロケール `comboEditor.userSwitched.*` | §3.1-2 |
| F-05 | `internal/service/validation/combo.go`（`validateMoveIDsExist` ・`CodeMoveMissing`）・`setup/validate.go`（`validateSMoveIDsExist` ・`CodeSMoveMissing`）・`service/combo/deps_adapter.go`（`MoveExists`）・`repository/punish/refs.go`（`FirstMissingRef` ・`CheckRefs` ・`RefMissingError`）・`punishfinder` ・`punishlist` ・`api/punish/handler.go` ・`validation/reference.go`（`CodeReferenceMissing`）・`service/combo/materialize.go` ・ロケール `errors.val.*` | 存在しない id は ERROR、同じ id に VAL-C08 ／ S03 の WARNING を重ねない。復元の経路（`ValidateMoveExistence` ・`ValidateSetupMoveExistence`）は変えていない |
| F-08 | `internal/service/user/service.go` ・`repository/user/repository.go`（`ExistsByNameExcludingID`）・`api/user/handler.go` ・ロケール `errors.api.user_name_invalid` | 制御文字は `ErrNameInvalidChar` → 400 `user_name_invalid` |
| 別タブ | `web/src/features/combo/hooks/useComboEditorSaveState.ts`（`baseVersion`）・`comboEditorSaveFlow.ts` ・`comboEditorPayload.ts`（`buildPatchPayload` が版を引数で受ける）・`comboEditorSaveCompletion.ts`（保存の後に進める）・`ComboEditorSaveRow.tsx` ・`PromoteToFinalButton.tsx`（`version` の省略可の prop） | §3.1-1 |

### 3.1 設計判断（複数案と選定理由）

1. **版の固定の置き場**——(i) `baseVersion` を state で持ち、送る 3 か所（PATCH ・PUT ・昇格）がそれを読む（採用）／ (ii) `initial` の全体を最初の値で固定する ／ (iii) 取り直しを止める。(ii) は `initialKey`（PUT の判定）・紐付いたセットプレイの表示まで固定されて影響が広い。(iii) は指示書 §1.3 がスコープ外とした。**送る版だけを固定すれば、他のタブが先に保存していたときは必ず 409 になる**ので、それで足りる。保存の後は `handleSaveSuccess` ・`leaveAfterPartialFailure`（昇格を含む）で応答の版へ進める（inline の出口ではフォームが残るため）。
2. **利用者の切り替えでの作り直し（§9.4-2 (a)）**——(i) 画面ごとの再読込（採用）／ (ii) `ComboEditorLoader` の `key` を進めて部品だけ作り直す。(ii) は、利用者が変わった直後の `initial` がまだ前の利用者の取得結果（前の利用者のタグ）であり、取り直しが終わるのを待つ仕組みが要る（同じ値なら TanStack は同じ参照を返すので「変わったら」でも待てない）。**DES-005 §5.7 規則 8**（［読み込み直す］は画面ごとの再読込。部分的な作り直しにしない＝初期化の経路を 2 本にしない）にも揃う。dirty でなければ確かめずに、dirty なら共有の `AlertDialog` で確かめる。［このまま続ける］を選んだら、その利用者についてはもう聞かない（保存すればサーバが前の利用者のタグを 400 で弾く＝最後の防壁）。このタブの［選び直す］は選択の画面へ替わってフォームごと外れるので、この経路は通らない。
3. **F-03 の検査の置き場**——(i) リポジトリの `ReplaceTagAssociations` の中（採用）／ (ii) サービスの 3 経路それぞれ。(i) は 3 経路（＋ materialize）が必ず通る 1 か所であり、書き漏れが起きない。サービスにタグのリポジトリは注入されていなかった。
4. **F-05 の確定反撃の形**——§1.1 のとおり。リポジトリは `validation` を import しないため、`RefMissingError` を API の層で issue へ写す。
5. **F-01 のプレビューの `parentResolvable`**——プレビューは選択を知らないので、同じ CSV の取り込み可能な行が親なら今までどおり `true`。選択 ・重複の扱いは画面の `setupParentOutcome` が見る（M48-03 の分担のまま）。同じ CSV に現れる数値の値で「数値＝既存」の `true` を出さないようにだけ変えた。
6. **仮説 5 の警告を付ける行**——同じ `local_id` を持つ全部の行（どれが後勝ちかは選択と取込の結果で変わるため、片方だけに付けると読み違える）。

推測で決めたもの（**推測**と明示）: 新しいコードの名前 8 つ（`VAL-C-MOVE-MISSING` ・`VAL-S-MOVE-MISSING` ・`VAL-S-PARENT-CHARACTER` ・`VAL-PUNISH-REF-MISSING` ・`VAL-LOCALID-DUP` ・API の `user_name_invalid` ・定数名 ・関数名）。ロケールの訳文。

## 4. テスト

| 対象 | テスト |
|---|---|
| F-01 ・仮説 5 | `internal/service/comboio/m57_01_local_id_test.go`（`TestF01_*` 4 本 ・`TestH5_*` 2 本）・`import_internal_test.go` の `TestResolveSetupParent`（期待を直した）・`web/src/features/combo-io/setup-parent-outcome.test.ts`（4 本足した） |
| 仮説 9 ・F-05（セットプレイ） | `internal/service/setup/m57_01_refs_test.go`（5 本） |
| F-05 ・仮説 9（コンボ） | `internal/service/combo/m57_01_missing_refs_test.go`（8 本。materialize ・PUT のキャラ変更〔レビュー 中-2〕を含む） |
| F-05（確定反撃） | `internal/api/punish/m57_01_missing_refs_test.go`（実 DB ・実サービス。7 経路 ＋ 対照） |
| F-03 | `internal/service/combo/m57_01_tag_owner_test.go`（4 本） |
| F-08 | `internal/service/user/m57_01_rename_test.go`（3 本） |
| 別タブ | `web/src/features/combo/components/ComboEditor.test.tsx` の「★M57-01 別タブ: 送る版の固定」（3 本） |
| F-03 の画面 | `web/src/features/combo/hooks/useComboEditorUserSwitch.test.ts`（6 本。［このまま続ける］の後に黙って読み込み直さない〔レビュー 中-1〕を含む） |
| E2E | `web/e2e/m57-01-same-browser-tab-conflict.spec.ts`（同じ context の 2 ページ ・後のタブに競合のダイアログ ・入力が残る ・先のタブの保存が生きている）／ `web/e2e/m57-01-csv-numeric-local-id.spec.ts`（選ばなかった数値の `local_id` の行のセットプレイ ＝プレビュー × ・既存のコンボに付かない） |

### 4.1 期待を直した既存のテスト（指示書 §2.3）

| テスト | どの F | 理由 |
|---|---|---|
| `internal/service/comboio/import_internal_test.go` `TestResolveSetupParent` | F-01 | 関数の形が変わった（同じ CSV の `local_id` の集合を受け、3 種の結果を返す）。旧の「数値は既存コンボ ID とみなす」は「同じ CSV に現れない数値」の行として残し、「現れて作られていない数値 ・非数値は解決しない」を足した |
| `internal/service/combo/materialize_test.go` `TestMaterialize_Atomic_RollbackOnPunishFailure` | F-05 | 存在しない相手の技で「最後の INSERT の FK 違反（err）」を起こしてロールバックを見ていた。いまは tx の冒頭の検証で ERROR として止まる。⇒「err ではなく検証の ERROR で返る ・combos が増えない」を見る形へ直した |
| `internal/service/validation/combo_test.go` ・`internal/service/setup/validate_test.go` の move のスタブ | F-05 | `MoveReader` に `MoveExists` を足した。スタブの既定は「どの id も存在する」（⇒ 既存の VAL-C08 ・S03 のテストの意味は変わらない） |
| `internal/service/punishfinder/service_test.go` ・`internal/service/punishlist/service_test.go` の fake | F-05 | リポジトリに `FirstMissingRef` を足した。fake は常に「全部在る」 |

- `DES-006` §6 の「数値を既存 ID とみなす」（同じ CSV に無い値）は保った（`import_branches_test.go` の `TestImportBranches_NumericParent_ResolvesExistingOrFails` は直さずに緑）。

## 5. 常設の golden の差（`SUPP-001` §5.5.9）

- `internal/service/comboio/csvcore/testdata/decode_row_golden.json`: **111 行の追加だけ。全部が `"LocalID": …` の行**（F-01＝`RowResult` に `LocalID` を足した）。追加 ・削除のどちらにも、それ以外の差は無い（`git diff -- …/testdata/ | grep '^[-+]' | grep -v '"LocalID": '` が 0 行）。
- `ComboEditor.golden.test.tsx` ・`ComboEditorBasicFields.golden.test.tsx`: **差 0**（期待値は 1 行も更新していない）。

## 6. 破壊確認（§4.7）

各 F の直しを外し（ファイルを scratchpad へ控えてから書き換え）、型検査 ・ビルドを通したうえで赤を数え、控えから戻した。

**(1) F-01**——`resolveSetupParent` から「同じ CSV に現れる値は解決しない」の 3 行を外す:

```
$ go test -count=1 ./internal/service/comboio/ -run 'TestF01|TestResolveSetupParent' > b1.txt 2>&1; echo "EXIT=$?"
EXIT=1
$ grep -cE "^\s*--- FAIL" b1.txt
6
--- FAIL: TestResolveSetupParent (0.00s)
    --- FAIL: TestResolveSetupParent/同じ_CSV_に現れて作られていない数値は解決しない (0.00s)
    --- FAIL: TestResolveSetupParent/同じ_CSV_に現れて作られていない非数値も同じ (0.00s)
--- FAIL: TestF01_NumericLocalID_UnselectedAndDupSkipped_DoNotAttachToExisting (0.22s)
--- FAIL: TestF01_NumericLocalID_FailedRow_DoesNotAttachToExisting (0.01s)
--- FAIL: TestF01_NumericLocalID_ErrorRow_DoesNotAttachToExisting (0.02s)
```

**(2) F-03**——`ReplaceTagAssociations` から重複の除去と持ち主の検査を外す:

```
$ go test -count=1 ./internal/service/combo/ -run 'OtherUsersTag|DuplicateTagIDs' > b2.txt 2>&1; echo "EXIT=$?"
EXIT=1
$ grep -cE "^--- FAIL" b2.txt
4
--- FAIL: TestCreate_RejectsOtherUsersTag (0.21s)
--- FAIL: TestUpdateMetadata_RejectsOtherUsersTag_AndResendIsNot500 (0.01s)
--- FAIL: TestUpdateWithKeyChange_RejectsOtherUsersTag (0.01s)
--- FAIL: TestSave_DuplicateTagIDsAreDeduplicated (0.01s)
```

**(3) 別タブ**——`runPatch` ・`runPut` を live の版（`target.version` ・`initial.version`）へ戻す（型検査 EXIT=0 の後）:

```
$ make test-web-related F="src/features/combo/components/ComboEditor.test.tsx" > b3-web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=2
     × PATCH: 取り直しで initial の版が上がっても、最初に開いたときの版を送る 37ms
     × PATCH: 保存が済んだら応答の版へ進める(同じフォームで続けて保存しても 409 にならない) 29ms
     × PUT: 取り直しで initial の版が上がっても、最初に開いたときの版を送る 33ms
      Tests  3 failed | 108 passed (111)
$ make e2e-only P="m57-01-same-browser-tab-conflict" > b3-e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=2
  ✘  1 [chromium] › e2e/m57-01-same-browser-tab-conflict.spec.ts:32:3 › M57-01 同じブラウザの別タブの競合 › 後に保存したタブに競合のダイアログが出て、入力が残り、先のタブの保存が生きている (11.2s)
  ✘  2 [chromium] › … (retry #1) (11.8s)
    Error: expect(locator).toBeVisible() failed
  1 failed
```

（E2E でも「2 つ目の保存が通ってしまい、競合のダイアログが出ない」ことで赤になる＝`D-375`。）

**(4) F-05**——`MoveAdapter.MoveExists` を常に「在る」、`punish.CheckRefs` を常に「欠け無し」にする:

```
$ go test -count=1 ./internal/service/combo/ ./internal/service/setup/ ./internal/api/punish/ -run 'Missing|M5701' > b4.txt 2>&1; echo "EXIT=$?"
EXIT=1
$ grep -cE "^\s*--- FAIL" b4.txt
15
--- FAIL: TestCreate_MissingStepMoveID_IsValidationError (0.26s)
    m57_01_missing_refs_test.go:34: Create: err = insert steps: insert step 3: constraint failed: FOREIGN KEY constraint failed (787), want a validation result (not an internal error)
--- FAIL: TestCreate_MissingStarterMoveID_IsValidationError (0.01s)
--- FAIL: TestUpdateWithKeyChange_MissingMoveID_IsValidationError (0.01s)
--- FAIL: TestCreate_BundledSetupMissingMoveID_IsValidationError (0.01s)
--- FAIL: TestMaterialize_MissingOpponentMove_IsValidationError (0.01s)
--- FAIL: TestCreateSetup_MissingMoveID_IsValidationError (0.26s)
--- FAIL: TestUpdateSetup_MissingMoveID_IsValidationError (0.01s)
ERROR create starter err="upsert starter: constraint failed: FOREIGN KEY constraint failed (787)"
ERROR create pruning err="add pruning: constraint failed: FOREIGN KEY constraint failed (787)"
ERROR create curation err="add curation: constraint failed: FOREIGN KEY constraint failed (787)"
```

（15 件＝上の 7 本 ＋ 確定反撃の 7 経路のサブテスト ＋ 親の `TestM5701_PunishWrites_MissingRefs_Are400`。500 に戻ることがサーバのログの FK 違反で見える。）

**戻した後**（4 つとも、戻すたびに `go build ./...` を通した）:

```
$ git status --short
?? web/e2e/m57-01-csv-numeric-local-id.spec.ts
?? web/e2e/m57-01-same-browser-tab-conflict.spec.ts
```

（この 2 本は当時まだコミットしていなかった新しい spec。ソースの差は 0。その後 `3c3f703` でコミットした。）

**直す前の赤**（再現のテストを先に書いて回した出力。F-01 ・F-03 ・仮説 9 ・F-05（セットプレイ）・別タブ）:

```
$ go test -count=1 ./internal/service/comboio/ -run 'TestF01|TestH5'  → EXIT=1
--- FAIL: TestF01_NumericLocalID_UnselectedAndDupSkipped_DoNotAttachToExisting
    setup row {Kind:setup RowNumber:1 LocalID:2 Status:created …}, want skipped(親の行が取り込まれなかった)
    summary = {Success:2 Skipped:1 Failed:0}, want success 0
--- FAIL: TestF01_NumericLocalID_FailedRow_DoesNotAttachToExisting
--- FAIL: TestF01_NumericLocalID_ErrorRow_DoesNotAttachToExisting
--- FAIL: TestH5_DuplicateLocalID_PreviewWarns_CommitLastWins
$ go test -count=1 ./internal/service/combo/ -run 'OtherUsersTag|DuplicateTagIDs'  → EXIT=1（4 本赤。他の利用者のタグで err = <nil>）
$ go test -count=1 ./internal/service/setup/ -run '…'  → EXIT=1
--- FAIL: TestCreateSetup_MissingMoveID_IsValidationError   （FOREIGN KEY constraint failed）
--- FAIL: TestUpdateSetup_MissingMoveID_IsValidationError
--- FAIL: TestCreateSetup_CharacterMismatchWithParent_IsValidationError
--- FAIL: TestCreateSetupLink_CharacterMismatch_IsRejected
$ make test-web-related F="src/features/combo-io/setup-parent-outcome.test.ts"  → EXIT=2（3 本赤）
$ make test-web-related F="src/features/combo/components/ComboEditor.test.tsx"  → EXIT=2
AssertionError: expected 8 to be 7   （取り直しの後の版を送っていた）
```

（**F-08 は直す前の赤を採っていない**——再現のテストが新しい番兵 `ErrNameInvalidChar` を参照しており、直す前はビルドが通らなかった。§4.7 の破壊確認の対象にも入っていない。同じ名前の改名 ・制御文字は `m57_01_rename_test.go` の 3 本が直した後の緑で見ている。）

**(5) 取り込みで足した PUT のキャラ変更（レビュー 中-2）**——`checkKeyChangeCharacterCarry` の `count > 0` を `count > 0 && false` にする:

```
$ go test -count=1 ./internal/service/combo/ -run CharacterChangeCarrying > b5.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestUpdateWithKeyChange_CharacterChangeCarryingSetups_IsValidationError (0.23s)
```

（控えから戻し、`go build ./...` を通した。）

## 7. 段 (ii) の結果（`rules-work-map` §1.1＝Go のサービス層 ・API ・リポジトリ ・画面 ・E2E spec）

**★取り込み（`aa66c4d`）の後に回し直した値**（`rules-work-map` §1.2 の取り込みの行）。出力はファイルへ全量を落とし、パイプを挟まずに判定した。

```
$ cd web && pnpm install --frozen-lockfile; echo "PNPM EXIT=$?"     （着手時に 1 回）
PNPM EXIT=0

$ make test-go-debug > go-ii2.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE "^--- FAIL|^FAIL" go-ii2.txt
0
$ grep -c "^ok" go-ii2.txt
73

$ go vet ./... > vet2.txt 2>&1; echo "VET EXIT=$?"
VET EXIT=0

$ (cd web && pnpm typecheck:e2e > tce2e.txt 2>&1; echo "TYPECHECK_E2E EXIT=$?")
TYPECHECK_E2E EXIT=0

$ make e2e > e2e-ii2.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
$ grep -E "passed|failed|flaky" e2e-ii2.txt | tail -3
  604 passed (12.3m)
$ grep -c "✘" e2e-ii2.txt
0

$ make test-web > web-ii2.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=2
 Test Files  1 failed | 316 passed (317)
      Tests  1 failed | 4597 passed (4598)
 FAIL  src/features/combo/components/ComboEditor.golden.test.tsx > … > punish-dash-lead-drive-impact
$ (cd web && pnpm exec vitest run src/features/combo/components/ComboEditor.golden.test.tsx)   ×3
RUN1 EXIT=0  Tests  76 passed (76)
RUN2 EXIT=0  Tests  76 passed (76)
RUN3 EXIT=0  Tests  76 passed (76)
$ make test-web > web-ii3.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  317 passed (317)
      Tests  4598 passed (4598)
```

- **Vitest の 1 回目の赤について**: `ComboEditor.golden` の `punish-dash-lead-drive-impact`（確定反撃サーチから来た**新規登録**の場面。本サブは新規登録の送る内容を変えていない）で、記録した外向きの要求が 1 件多かった（重複の事前確認の要求とみられる。E2E と並べずに回した全数の中で起きた）。単独 3 回 ・全数の再実行は緑で、期待値は 1 行も更新していない。⇒ 負荷のもとでの時間の揺れと見ている（推測）。設計伝達レポート §4 には書いていない（本サブの差分に由来する根拠が無いため）。直すなら別の手番。
- 件数の説明: Go は基準値と同じ 73 パッケージ。Vitest は基準値（316 ／ 4585）＋ 1 ファイル（`useComboEditorUserSwitch.test.ts` 6 本）＋ 既存ファイルへ足した 7 本（`setup-parent-outcome.test.ts` 4 ・`ComboEditor.test.tsx` 3）＝ 317 ／ 4598。E2E は基準値 602 ＋ 2 本。
- 取り込みの前（`3c3f703` の時点）: Go EXIT=0 ・ok 73 ／ Vitest `317 passed (317)` ・`4597 passed (4597)` ／ E2E `604 passed (12.1m)`、どれも EXIT=0。

### 7.1 常設の検査（コマンドごと）

`docs/process/rules-machine-checks.md` に名のある `scripts/check-*.sh` 27 本からリリース系 5 本を除いた 22 本（1 本目に `check-artifact-integrity.sh`）。§7.3 の 5 本（`check-import-order` ・`check-browser-storage-keys` ・`check-code-doc-refs` ・`check-ui-japanese-literals` ・`check-enum-sync`）はこの中に入っている。**下は本報告 ・索引行 ・設計伝達レポートを書いた後に回し直した値**（完了報告を入力に取る 3 本を含む）。

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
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

## 8. 変更統計

`git diff --stat 45f7d3d`（`3c3f703` の時点）: 56 files changed, 2245 insertions(+), 90 deletions(-)。取り込み ・報告書の後（本報告の確定の直前・`progress-log.md` の追記を含む）: 64 files changed, 3036 insertions(+), 118 deletions(-)。

- **新規ファイル 13 本はすべて `+` だけ**（`git diff --numstat --diff-filter=A 45f7d3d` で deletions 0）: テスト 8 本（Go 6 ・Vitest 1 ・E2E 2 の内訳は §4）・`repository/punish/refs.go` ・`validation/reference.go` ・`useComboEditorUserSwitch.ts` ・`UserSwitchedDialog.tsx` ・`useComboEditorUserSwitch.test.ts`。
- deletions のあるファイルは既存のファイルの書き換えだけ（いちばん大きいのは `import.go` 94 / 12＝`resolveSetupParent` の差し替え）。ロケール 5 本の 4 行の削除は、`invalid_tag_id` の文言の差し替えと、末尾へ足すための `,` の付け直し。
- `migrations/` ・`docs/design/` ・`docs/handover/followup-backlog.md` ・`go.mod` ・`web/package.json` は変えていない。

## 9. 開発者の手動確認（§7.1-4）

**開発者の手番**（本報告の時点では未実施）。手順:

1. **別タブ**: 同じブラウザで同じコンボの編集画面を 2 つのタブで開く → タブ A でメモを「A」にして保存 → タブ B へ戻ってダメージだけ変えて保存 → **競合のダイアログが出て、タブ B の入力が残っている**。詳細を開くとメモは「A」のまま。
2. **CSV の数値の `local_id`**: 既存のコンボの id と同じ数（例＝`/combos/12` なら `12`）を `local_id` にした行を持つコンボ CSV と、その数を `parent_combo_local_id` にしたセットプレイ CSV を取込画面へ入れる → その行のチェックを外す → **セットプレイの行の「親」が ×** → 取り込む → **既存のコンボ（id 12）にセットプレイが増えていない**。
3. **他の利用者のタグ**: 利用者を 2 人にする → タブ 1 で利用者 A としてコンボの編集画面を開き、A のタグを付ける（保存はしない）→ タブ 2 で利用者 B に選び直す → タブ 1 へ戻る → **「利用者が切り替わりました」の確認が出る**（入力が無ければ、確かめずに読み込み直される）。［このまま続ける］で保存すると「使えないタグが含まれています」になり、B のコンボに A のタグは付かない。
4. **改名**: 設定の利用者の管理で、今と同じ名前のまま保存 → **エラーにならない**。

**2026-11-12 開発者の報告**（チャットで受けた内容の要約）。**4 項目とも想定どおり**:

| # | 結果 |
|---|---|
| 1 | 問題なし |
| 2 | 問題なし |
| 3 | 1 回目は手順の読み違い（タブ 1 で付けたタグを保存してから切り替えたため、確認が出ず、タブ 1 も利用者 B になって A のタグが見えなくなった＝dirty でないときの仕様どおり）。**正しい手順（保存しない）では想定どおり**と開発者が確かめた |
| 4 | 問題なし |

## 10. レビュー ・取り込み

- レビュー報告 `docs/progress/m57-01-review.md`（fresh subagent。fork ではない）。**高 3 / 中 4 / 低 5 ＝ 全 12 件。採用 10 / 不採用 2（低-1 ・低-5）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`aa66c4d`）: 高-1 テストのコメントの `import.go` の行番号 19 か所を関数名へ ／ 高-2 `ParentResolvable` の注記（Go ・TS）／ 高-3 `setup-parent-outcome.ts` の冒頭 ／ 中-1 ［このまま続ける］の後に黙って読み込み直さない（テスト 1 本）／ 中-2 キャラを変える PUT の引き継ぎを `VAL-S-PARENT-CHARACTER`（テスト 1 本 ・破壊確認 (5)）／ 中-3 同じ `local_id` の警告の文言 ／ 中-4 本報告の §7 ・§10 ・§11 ／ 低-2 取込画面の同じ `localId` の行の扱い ／ 低-3 エラー行の親の表示 ／ 低-4 §2-5 の表。
- 不採用の低-1（壊れた CSV の行の `local_id` は読めない）・低-5（親の読み取りが tx の外）は、設計伝達レポート §4-3 に followup の原稿として残した。
- 設計伝達レポート: `docs/handover/design-reports/20261112-m57-01-design-exceptions.md`（§2 は 1 件＝確定反撃の 400 の形 ・§6 に CHANGE の原稿）。

## 11. 記録

- `docs/progress/progress-log.md` の末尾へ索引行を足した（本報告の確定と同じコミット）。
- コミット: F-08 `ede3842` ／ F-03 `a74bc04` ／ F-05 ・仮説 9 `cdf89c7` ／ F-01 ・仮説 5 `6cc3779` ／ 別タブ ・F-03 の画面 `9611a19` ／ E2E `3c3f703` ／ 草稿 `168b9da` ／ 取り込み `aa66c4d` ／ 設計伝達レポート `be136d9` ／ 本報告の確定と索引行（その次のコミット）。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（製造は起票しない。`DES-006` ・`DES-005` §5.7 ・取込の画面 ・`DES-002` の誤りの形の原稿は設計伝達レポート §6 に書く）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告の確定と同じコミット）。設計伝達レポートは**作成済み**（`be136d9`）。完了報告を入力に取る 3 本は、本報告と索引行を書いた後に回し直した（§7.1 の値）。開発者の手動確認（§9）は**実施済み**（2026-11-12・4 項目とも想定どおり）。
