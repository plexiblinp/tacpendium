# M57-01 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M57-01-write-integrity-fixes.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M57-01-review-checklist.md` v1.0.0 |
| 着手基点 | `45f7d3d` |
| 対象 | `git log --oneline 45f7d3d..HEAD`＝`ede3842` ・`a74bc04` ・`cdf89c7` ・`6cc3779` ・`9611a19` ・`3c3f703` ・`168b9da`（57 files, +2527 / -90） |
| レビュー担当 | 品質レビュー担当（Claude Code・fresh subagent）/ 2026-11-12 |

---

## 総評

監査の 4 件（F-01 ・F-03 ・F-05 ・F-08）・仮説 5 ・9 ・別タブの穴は、いずれも Plan で開発者が選んだ形（§9.4-1 (a) ・-2 (a) ・-3 (a)）で直されており、再現のテストを先に書いて赤を確かめ、破壊確認 4 本も揃っている。重大（チェックリスト §6）に当たるものは見つからなかった。
ただし、失効した記述が 3 系統残っている（`import_branches_test.go` の旧行番号 14 行 ・`ParentResolvable` の godoc と TS の注記 ・`setup-parent-outcome.ts` の冒頭注記）。動作は正しく、テストでは見つからない型なので、優先度の較正に従い「高」に置いた。
ほかに、利用者の切り替えの作り直し（`useComboEditorUserSwitch`）に誤発火の経路が 1 本あり、仮説 9 には PUT（識別キーを変える編集）でキャラが違う親へ紐づけが移る経路が残っている。どちらも「中」。
完了報告 §7 の Vitest ・E2E ・常設の検査の全数、新しい spec の `pnpm typecheck:e2e`、§9 の手動確認は未記入（予定どおりのプレースホルダ）。受理までに埋まっていることを条件とする。

## 設計準拠性レビュー結果

### §1 CSV 取込（F-01 ・仮説 5 ・9）＝○

| 項目 | 判定 | 根拠 ・問題点 |
|---|---|---|
| §3.3-2〜4 の実査（今の HEAD での再現）が報告にあるか | OK | 完了報告 §2-2〜4。`TestF01_*` ・`TestH5_*` ・`TestCreateSetup_CharacterMismatchWithParent_IsValidationError` が直す前に赤だった出力が §6 にある |
| §4.1（同じ CSV に現れる値は作られたコンボにだけ付く ・作られていなければ作らず理由つき ・現れない数値は今のまま ・プレビューと画面が同じ規則） | OK | `resolveSetupParent` の 3 段（`import.go:359-371`）。`csvLocalIDs` はエラー行も含む（`RowResult.LocalID` を `decodeRow` で先に詰める）。プレビューは `isNumericID && !csvLocals`、画面は `NUMERIC_ID.test && !comboByLocalId.has`。`TestImportBranches_NumericParent_ResolvesExistingOrFails` は直さずに緑＝同じ CSV に無い数値は今のまま（N-2） |
| §9.4-1 の決定の形か | OK | 取り込まれなかった親の配下は `skipped`（理由「親の行(local_id N)が取り込まれなかったためスキップ」）、同じ `local_id` はプレビューの WARNING、取込は後勝ちのまま |
| 仮説 5 の警告の文言 | 軽微 | 「セットプレイの親は後の行で作られたコンボになります」は、後の行が重複でスキップ ・作成に失敗したときに外れる（実際は「成功した最後の行」＝完了報告 §2-3 自身がそう書いている）。中-3 |
| 親とキャラの違うセットプレイが ERROR か（API ・取込） | 軽微（穴 1 本） | 作成 ・同梱 ・`setup-links` は `VAL-S-PARENT-CHARACTER`。取込は親のキャラを使うので構造上ずれない（`commitOneSetup` が `parent.CharacterID` を使う）。**ただし `PUT /api/combos/:id` で `characterId` を変えると、紐付いたセットプレイが既定（`SetupCarryOptions` nil＝`UpdateSetupReferences`）で新しい行へ移り、キャラの違う親を持つ**。中-2 |

### §2 保存（F-03 ・F-05 ・F-08）＝○

| 項目 | 判定 | 根拠 ・問題点 |
|---|---|---|
| F-03＝3 経路で持ち主を確かめ 400 ・重複を除く ・PATCH の再送が 500 にならない | OK | `ReplaceTagAssociations`（`repository/combo/repository.go:2205-2208`）に `dedupeInt64` と `ensureTagsOwnedBy` を置き、POST ・PATCH ・PUT が必ず通る 1 か所にした。`isInvalidTagIDErr` が `ErrTagNotOwned` を拾う。`TestUpdateMetadata_RejectsOtherUsersTag_AndResendIsNot500` ・`TestSave_DuplicateTagIDsAreDeduplicated` |
| 画面の直し方が §9.4-2 (a) か | OK（振る舞いに穴 1 本） | 画面ごとの再読込で作り直す（DES-005 §5.7 規則 8 と同じ形）。dirty なら確かめる。**［このまま続ける］の後に dirty が落ちると、確かめずに読み込み直す**。中-1 |
| materialize を誤って変えていないか | OK | タグの経路は変えていない（相手の技の存在の検査だけを足した＝F-05） |
| F-05＝全経路の表があり、すべて 400 か | OK（表の注記は軽微） | 書き込み API を自分で数え直した（`grep '\.\(POST\|PUT\|PATCH\)(' internal/api` の 45 行と、`migrations/000001` の `REFERENCES moves / characters / combos` を突き合わせた）。FK で 500 に落ちうる経路は表の 11 行で尽きている。表に出ていない経路（`setup-links` の `setupId` ・`PUT …/results` ・`PUT /api/presets/:id` の `moveId` ・`PATCH /api/moves/:id` ・`/api/users`）は、どれも存在の検査か UPDATE の 0 行で 404 ・400 を既に返す。ただし表にそのことが書かれていない。低-4 |
| §9.4-3 の決定の形か | OK | コンボ ・セットプレイ ・materialize は検証の ERROR。確定反撃は `RefMissingError` → API で `VAL-PUNISH-REF-MISSING` の issue（400 `validation_failed`）。計画からの変更（新しい API コードを足さず、同じサービスの VAL-C17 の形へ揃えた）は妥当と判断する——検証の ERROR として画面が既存の `errors.val.*` の経路で訳文を引けるため、(a) の趣旨により近い |
| 他キャラの技の警告は今のままか | OK | 存在しない id だけを `skip` に入れて VAL-C08 ・S03 から除く。既定のスタブは「どの id も在る」。`TestCreateSetup_OtherCharactersMove_StaysWarning`。復元の経路（`ValidateMoveExistence` ・`ValidateSetupMoveExistence`）は `nil` を渡して従来どおり |
| F-08＝同じ名前の改名が通り、制御文字が ERROR か（作成 ・改名） | OK | `ExistsByNameExcludingID(name, selfID)`。`hasControlChar` は U+0000〜U+001F ・U+007F。400 `user_name_invalid`。既存の名前の読み出しは変えていない |

### §3 別タブ（版の固定）＝◎

| 項目 | 判定 | 根拠 ・問題点 |
|---|---|---|
| §3.3-7 の再現がテストで固定されているか | OK | Vitest 3 本（rerender で版を上げる）と E2E（同じ context の 2 ページ）が、直す前に赤（完了報告 §6 の (3)） |
| §4.6（最初の版を送る ・取り直しで変えない ・保存の後は応答の版へ進む ・他のタブが先なら 409） | OK | `useComboEditorSaveState` の `baseVersion`（初回の `initial.version`）。送る 3 か所（PATCH ・PUT ・昇格）がそれを読む。`handleSaveSuccess` ・`leaveAfterPartialFailure` で応答の版へ進める。版を増やすのは `UpdateMetadata` だけ（`repository/combo/repository.go:1381`）で、同じフォームの中で別の書き込みが版を進める経路は無い＝続けての保存が 409 にならない |
| `M56-01` の inline の出口と矛盾しないか | OK | inline ではフォームが残るため、応答の版へ進めることが要る（実装済み）。［読み込み直す］は `window.location.reload()` で `baseVersion` も初期化される |

### §4 テスト ・破壊確認 ・手動確認＝○

| 項目 | 判定 | 根拠 ・問題点 |
|---|---|---|
| §5 の表のテスト（E2E＝2 つのタブ ・数値の `local_id` の取込） | OK | `web/e2e/m57-01-same-browser-tab-conflict.spec.ts` ・`web/e2e/m57-01-csv-numeric-local-id.spec.ts` |
| §4.7 の破壊確認 4 つと `git status --short` | OK | 完了報告 §6 の (1)〜(4) と戻した後の `git status --short` |
| 開発者の手動確認（§7.1-4） | 質問 | 完了報告 §9 は手順だけで「未実施」。開発者の手番である。受理までに結果が書かれる前提で、本レビューでは重大に置かない |

### §5 全数 ・ドキュメント ・進捗ログ＝△

| 項目 | 判定 | 根拠 ・問題点 |
|---|---|---|
| 段 (ii) の全数がコマンドの出力で貼られ、基準値を編集の前に取っているか | 軽微（未記入） | 基準値は §2-9（編集の前）。§7 は Go（EXIT=0 ・ok 73 ・FAIL 0）と vet だけで、Vitest ・E2E ・常設の検査 22 本の各 `EXIT=` が無い（予定どおりのプレースホルダ）。新しい spec 2 本に要る `cd web && pnpm typecheck:e2e`（`rules-work-map` §1.1 の E2E spec の行）の出力も無い。中-4 |
| `migrations/` ・`docs/design/` ・`followup-backlog.md` を変えていないか | OK | `git diff --stat 45f7d3d` に該当なし |
| 設計伝達レポート §6 の CHANGE の原稿 ・§4 のリリースノートの原稿 | 質問 | まだ作られていない（Phase D の後）。受理の前に確かめること |
| 完了報告に Plan の承認が引用されているか ・progress-log の索引行 | OK ／ 質問 | §1.1 に引用あり。`progress-log.md` の追記は Phase D の後（未） |

## 設計準拠性以外の指摘事項

- **新規ファイルの deletions**: `git diff --numstat 45f7d3d` で新規追加の 14 本（完了報告を含む）は、すべて deletions 0 であった（E-225）。`decode_row_golden.json` の差は 111 行の追加だけで、すべて `"LocalID": …` の行。
- **コーディング規約**: エラーは `%w` で包まれている。公開 API には godoc がある（`RefMissingError.Error` ・`ValidationFailedError.Error` のメソッドは自明として可）。`console.log` ・`fmt.Println` ・ブラウザストレージの新しいキーは無い。新しいコード名は「推測」と明示されている（N-5）。
- **SQL**: `FirstMissingRef` の表名は許可リストの定数だけから組んでおり、外からの文字列は入らない（注入の余地なし）。
- **トランザクション**: `parentCharacterMismatch` は、書き込みの tx を開いたまま tx の外の `comboReader` で親を読む。同じ関数の既存の `ComboExists` も同じ形であり、WAL では読み取りは止まらないので実害は無いが、D-360（渡した tx を読みにも使う）とは揃っていない。低-5。
- **自分で回した結果**（コードは変えていない）:

```
$ go test -count=1 ./... > go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE "^--- FAIL|^FAIL" go.txt
0
$ grep -c "^ok" go.txt
72
$ go vet ./... > vet.txt 2>&1; echo "VET EXIT=$?"
VET EXIT=0
$ make test-web-related F="src/features/combo/hooks/useComboEditorUserSwitch.test.ts src/features/combo-io/setup-parent-outcome.test.ts src/features/combo/components/ComboEditor.test.tsx" > web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  3 passed (3)
      Tests  128 passed (128)
```

（`ok` 72 は debug タグ無し。製造の 73 は `make test-go-debug`＝`internal/api/debug` を含む上位集合なので食い違いではない。）

## 推奨修正（優先度別）

- 高（M57完了前に修正必須）:
  - **高-1** `internal/service/comboio/import_branches_test.go:171,189,200,221,268,269,305,323,324,361,362,409,410,447,448,489-492`
    - 根拠: `import.go` を書き換えて行が最大で約 40 行ずれたため、`// import.go:NNN-MMM …` の形の参照 14 行以上が別の行を指している。基点との突き合わせ: 旧 `280-283`（親の取得の失敗）は今 `report` の閉じを指す ／ 旧 `320-322`（数値の親を既存 ID とみなす）は今 `VAL-S04` の分岐を指す ／ 旧 `176-177` ・`221-224` ・`242-249` ・`292-295` も同様にずれている。さらに 409 行の「数値の親 local_id は既存コンボ ID として解決し」は、「同じ CSV に現れない数値」の条件が抜けた失効記述でもある。
    - 直し方の案: 行番号を関数名 ・分岐の目印（例＝`resolveSetupParent の (3)` ・`commitOneSetup の「親コンボ取得に失敗」`）に置き換え、ずれに強い形にする。409 行には「同じ CSV のコンボ行に現れない数値のとき」を足す。
  - **高-2** `internal/service/comboio/types.go:124` ・`web/src/features/combo-io/types.ts:29-30`
    - 根拠: `ParentResolvable` ／ `parentResolvable` の注記が「親が同一バッチ local_id か既存コンボ ID として解決可能か」「親が同じ CSV の local_id か数値 ID か」のまま。M57-01 で「同じ CSV のコンボ行に現れる数値は、取り込み可能な行でなければ false」に変わった（`import.go:131-132`）。DTO の値域の注記であり、後任が API の意味として複製する。
    - 直し方の案: 「親が同じ CSV の取り込み可能なコンボ行の local_id か、同じ CSV のコンボ行に現れない数値（既存コンボ ID とみなす）か」へ直し、`M57-01 F-01` を添える。
  - **高-3** `web/src/features/combo-io/setup-parent-outcome.ts:4-7`
    - 根拠: 冒頭の注記が「それ以外は『親コンボが取込対象外/未作成のためスキップ』になる」のまま。いまの本番には、もう 1 つの理由「親の行(local_id N)が取り込まれなかったためスキップ」（`parentNotImported`）があり、同じ CSV に現れる親ではこちらが主の経路である。13-15 行は更新されたが、冒頭の規則の説明は旧のままで、ファイルの中で食い違っている。
    - 直し方の案: 「それ以外は skipped（同じ CSV に親の行があれば『親の行が取り込まれなかった』、無ければ『取込対象外/未作成』）」と 2 つの理由を並べる。

- 中（M58着手と並行可）:
  - **中-1** `web/src/features/combo/hooks/useComboEditorUserSwitch.ts:33-35`
    - 根拠: 読み込み直しの effect は `switched && !isUnsaved` だけを見ており、`keptFor` を見ない。⇒ 利用者が切り替わり、［このまま続ける］を選んだ後で dirty が落ちると、確かめずに `window.location.reload()` が走る。dirty が落ちる経路は 2 つある: (i) 保存の成功（`setDirtyBaseline`）——タグを付けていない入力なら保存は通るので、inline の出口（M56-01。保存の後もフォームが残る）では、保存した直後に一覧の画面ごと読み込み直される。page の出口でも `leaveAfterSaveTo` の遷移と reload が競う。(ii) 利用者が入力を元へ戻したとき。どちらも入力は失われないが、利用者が明示的に選んだ［このまま続ける］を黙って覆す。この経路のテストは無い（5 本はどれも dirty を固定している）。
    - 直し方の案: effect の条件に `keptFor !== currentId` を足す（「続ける」を選んだ利用者については、もう自動でも読み込み直さない）。テストに「keep → dirty が false になる → reload されない」を足す。
  - **中-2** `internal/service/combo/update_with_key_change.go:19-90`（`carrySetupLinksTx` の既定の分岐）
    - 根拠: 仮説 9（指示書 §4.2「作成 ・親の付け替え ・取込で」）の穴。画面は編集でキャラを固定する（`ComboEditorCharacterField` の `isFixed`）が、API の直叩きで `PUT /api/combos/:id` に別の `characterId` を送ると、`ValidateComboForCreate` は旧行のキャラと比べず、紐付いたセットプレイが `UpdateSetupReferences` で新しい行へ移る＝キャラの違う親を持つセットプレイができる。監査の仮説 9 は「API の直叩き」を明示しており、完了報告 §3 の仮説 9 の行にも PUT は出てこない。
    - 直し方の案: 次のどちらかを開発者に問う。(a) PUT で旧行と `characterId` が違えば ERROR（`VAL-S-PARENT-CHARACTER` か、キャラ変更そのものを止める新しい VAL）／ (b) 本サブの外として、設計伝達レポート §4 に followup の原稿を書く。
  - **中-3** `internal/service/comboio/import.go:94-96` ・ロケール 5 言語 `comboImport.val.VAL-LOCALID-DUP`
    - 根拠: 警告の文言「セットプレイの親は、後の行で作られたコンボになります」は、後の行が重複でスキップ ・作成に失敗 ・未選択（エラー行）のときは外れる——そのときは前の行で作られたコンボが親になる（`createdByLocal` は成功した最後の行が勝つ。完了報告 §2-3 もそう書いている）。利用者は文言を見て「後の行を直せばよい」と判断しうる。
    - 直し方の案: 「セットプレイの親は、これらの行のうち最後に取り込まれたコンボになります」へ改める（サーバの文と 5 言語）。
  - **中-4** `docs/progress/M57-01-completion-report.md` §7 ・§7.1 ・§9 ・§10 ・§11
    - 根拠: `rules-work-map` §2.4。§7 は Go ・vet だけで、Vitest（`make test-web`）・E2E（`make e2e`）・常設の検査 22 本の各 `EXIT=` と失敗件数が無い。新しい spec 2 本に要る `cd web && pnpm typecheck:e2e` の出力も無い。§9 の手動確認、`progress-log.md` の索引行、設計伝達レポート（§1 の as-built ・§4 のリリースノート ・§6 の CHANGE の原稿）も未。予定どおりの未記入だが、受理の条件である。
    - 直し方の案: Phase C の後の値（呼び手が示した `Test Files 317 passed (317)` ・`Tests 4597 passed (4597)` ・`604 passed (12.1m)` ・22 本すべて EXIT=0）を、コマンドごとの出力で逐語に貼る。`pnpm typecheck:e2e` を回して貼る。

- 低（将来対応）:
  - **低-1** `internal/service/comboio/csvcore/csvimport.go:157-167`
    - 根拠: `r.Read()` が誤りを返した行（壊れた行）は `LocalID` を持たないため、`csvLocals` に入らない。その行の `local_id` が数値なら、配下のセットプレイは今も同じ番号の既存コンボへ付く（F-01 の残り。`ErrFieldCount` のときは `encoding/csv` が record も返すので、列は読める場合がある）。godoc は「列を読めないときは空」と書いており、知ったうえでの残りである。
    - 直し方の案: `ErrFieldCount` のときは record から `local_id` 列だけでも拾う。もしくは followup の原稿にする。
  - **低-2** `web/src/features/combo-io/setup-parent-outcome.ts:49` ・`web/src/pages/ComboImportPage.tsx:139-141`
    - 根拠: 同じ `local_id` の行が 2 行あると、`comboByLocalId` は後の行だけを持つ。前の行が作られ、後の行が重複（skip）のとき、画面は「重複で飛ばす」、本番は前の行へ付けて「created」となり食い違う。仮説 5 の警告が出る状況に限られる。
    - 直し方の案: 同じ `localId` の行のうち 1 行でも「作られる」なら `ok` とする（Map の値を行の配列にする）。
  - **低-3** `web/src/pages/ComboImportPage.tsx:188-200`（`parentLabel`）
    - 根拠: エラー行も CSV の `localId` を持つようになったため、親がエラー行のときは `comboByLocal` に当たり、`characterCode` が空の行から表示名を組む（着手前は `row:N` で当たらず、生の親参照を出していた）。
    - 直し方の案: エラー行（`!importable`）は従来どおり生の参照を出す。
  - **低-4** 完了報告 §2-5 の F-05 の表
    - 根拠: 表は 500 に落ちていた 11 経路を挙げるが、数え直して「該当しない」とした書き込み API（`setup-links` ・`PUT …/results` ・`PUT /api/presets/:id` ・`PATCH /api/moves/:id` ・`/api/users` ・`/api/tags`）が載っていない。全数を数えたことが表から読めない。
    - 直し方の案: 「数えたが既に 404 ／ 400」の行を 1 行足す。
  - **低-5** `internal/service/setup/service.go:272-282` ・`434-452`
    - 根拠: `parentCharacterMismatch` は書き込みの tx の中で、tx の外の `comboReader` で読む（D-360 と揃っていない）。既存の `ComboExists` も同じ形であり、今の構成で実害は無い。
    - 直し方の案: 揃えるなら tx を受け取る読み取りを足す（本サブで直す必要は無い）。

## 良かった点

- 再現のテストを先に書いて直す前の赤を確かめ、破壊確認 4 本で「直しを外すと赤」を出力つきで示した。§4.7 の 4 本すべてで、型検査 ・ビルドを通してから赤を数えている。
- F-03 の検査を、3 経路が必ず通るリポジトリの 1 か所へ置いた判断（書き漏れが構造上起きない）と、その理由が完了報告 §3.1-3 に書かれている。
- F-05 で「存在しない id」と「他キャラの技」を分け、同じステップに WARNING を重ねない ・復元の経路は変えない、という線引きがコードの注記とテスト（`…OtherCharactersMove_StaysWarning`）で固定されている。
- 別タブの直しで、版だけを固定する案を、`initial` 全体の固定 ・取り直しの停止と比べて選び、保存の後に応答の版へ進めて inline の出口と両立させた。
- golden の差を「`LocalID` の行の追加だけ」と grep で示し、理由の外の差が 0 であることを確かめている。
- 計画からの変更点（確定反撃の 400 の形）を隠さず §1.1 に書き、理由（既存の VAL-C17 の形に揃える）を添えている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- Vitest の全数 ・E2E の全数 ・常設の検査は回していない（Go の全数 ・vet ・関係する Vitest 3 ファイルだけを回した）。
- 不明: 中-2 の PUT でキャラを変える経路を、指示書 §4.2 の「親の付け替え」に含めるかは判断できない（開発者の判断に回す）。

## 取り込み結果（自動トリアージ）

製造担当（Claude Code）が `implement_plan_full` Phase C で判定した。**高 3 / 中 4 / 低 5 ＝ 全 12 件。採用 10 / 不採用 2（低-1 ・低-5）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。**

| ID | 採否 | 理由 ・したこと |
|---|---|---|
| 高-1 | 採用 | `import_branches_test.go` の `// import.go:NNN` の 19 か所を関数名（`ParsePreview` ・`Commit` ・`commitOneCombo` ・`commitOneSetup` ・`resolveSetupParent` ・`toCreateInput` ほか）へ替えた（行番号は書き換えのたびに失効するため）。旧 409 行の「数値は既存コンボ ID」に「同じ CSV のコンボ行に現れない」の条件を書いた |
| 高-2 | 採用 | `internal/service/comboio/types.go` と `web/src/features/combo-io/types.ts` の `ParentResolvable` の注記に F-01 の条件を書いた |
| 高-3 | 採用 | `setup-parent-outcome.ts` の冒頭に、新しいスキップの理由（親の行が取り込まれなかった）を書いた |
| 中-1 | 採用 | `useComboEditorUserSwitch.ts`: 一度確かめた利用者については、後で dirty でなくなっても黙って読み込み直さない（`askedFor`）。テストを 1 本足した |
| 中-2 | 採用 | 指示書 §4.2「親の付け替え」に当たると判断した（新行への引き継ぎは親の付け替えそのもの）。`UpdateWithKeyChange` に `checkKeyChangeCharacterCarry` を足し、キャラを変える PUT が生きたセットプレイを引き継ぐなら `VAL-S-PARENT-CHARACTER`（field `characterId`）。`unlink_all` ・`individual` で 0 件なら通す。テストを 1 本足し、検査を外すと赤になることを確かめた。画面の編集はキャラを固定しているため API の直叩きだけの経路 |
| 中-3 | 採用 | 警告の文言を「取り込まれた行のうち最後の行のコンボ」へ改めた（サーバ ・ロケール 5 言語） |
| 中-4 | 採用 | 完了報告の §7 ・§9〜§11 を取り込みの後の値で埋める（Phase D） |
| 低-1 | 不採用 | CSV の読み取りは `FieldsPerRecord = -1` であり、`ErrFieldCount` は起きない。誤りを返す行は引用符の崩れ等で列を読めないため、`local_id` を拾えない。設計伝達レポート §4 に followup の原稿として残す |
| 低-2 | 採用 | `ComboImportPage.tsx` の `comboByLocalId`: 同じ `localId` の行は、作られうる行（取り込み可能 ・重複でない ・仮登録）を作られない行より優先して持つ |
| 低-3 | 採用 | `parentLabel`: エラー行は今までどおり生の親参照を出す |
| 低-4 | 採用 | 完了報告 §2-5 の表に「数えたが該当しない書き込み API」の行を足す |
| 低-5 | 不採用 | 同じ関数の既存の `ComboExists` と同じ形であり、読む親コンボはこの tx が書かない行で、WAL では読み取りが止まらない（実害なし）。揃えるなら tx を受け取る読み取りを足す別の手番（設計伝達レポート §4 に記録） |
