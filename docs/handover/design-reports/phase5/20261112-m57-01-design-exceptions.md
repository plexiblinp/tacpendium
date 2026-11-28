# 設計伝達レポート（例外レポート） — `M57-01`（書き込みの正しさの是正＝CSV の数値の `local_id` ・タグの持ち主 ・無い技 id ・改名 ・別タブの版）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-12。`/ipf M57-01` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M57-01-write-integrity-fixes.md` v1.0.0 |
| 実装コミット | ブランチ `claude/nice-ptolemy-fu3bng`（push 済み）。着手基点 `45f7d3d`。F-08 `ede3842` → F-03 `a74bc04` → F-05 ・仮説 9 `cdf89c7` → F-01 ・仮説 5 `6cc3779` → 別タブ ・F-03 の画面 `9611a19` → E2E `3c3f703` → 取り込み `aa66c4d` ほか |
| 関連 | 完了報告 `docs/progress/M57-01-completion-report.md` ／ レビュー `docs/progress/m57-01-review.md` |
| レビュー集計 | 高 3 / 中 4 / 低 5 ＝ 全 12 件。採用 10 / 不採用 2（低-1 ・低-5）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `migrations/` ・`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` の差分 0 |
| Plan の承認（§9.4） | 2026-11-12。§9.4-1＝**(a) skipped ＋ プレビューの警告**（取込は後勝ちのまま）／ §9.4-2＝**(a) フォームを作り直す**（dirty なら確かめる）／ §9.4-3＝**(a) 検証で ERROR** |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **§2 は 1 件**（§2-1＝確定反撃の 400 の形を、計画に書いた新しい API コードから既存の `validation_failed` へ変えた。計画の承認の後の変更）。**【2026-11-12 追記】開発者が今の形を受理した。**
- **最重要は §1-1（新しい検証コード 5 つと誤りの形）と §1-3（F-05 の全経路の表）**。どれも `DES-006` ・`DES-002` §4.2 への反映が要る（§6）。
- **新しいコードはすべて仮の名前**。番号の払い出しを請求する（§6-1）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 新しい検証コード（すべて ERROR ・すべて推測で付けた仮の名前）

| 仮のコード | 層 | 何を見るか | field | 文言（サーバ。ja はこれがそのまま出る） | 経路 |
|---|---|---|---|---|---|
| `VAL-C-MOVE-MISSING` | `internal/service/validation`（`CodeMoveMissing`） | レシピの `moveId` ・`starterMoveId` が `moves` に**存在しない**（キャラを問わない） | `steps[N].moveId`（N は `stepOrder`）／ `starterMoveId` ／ materialize は `opponentMoveId` | 「技 id=%d は存在しません」／「始動技 id=%d は存在しません」／「相手の技 id=%d は存在しません」 | `POST /api/combos` ・`PUT /api/combos/:id` ・昇格（PATCH の `isDraft=false`）・`POST /api/combos/:id/materialize` |
| `VAL-S-MOVE-MISSING` | `internal/service/setup`（`CodeSMoveMissing`） | セットプレイのレシピの `moveId` が存在しない | `steps[i].moveId`（i は 0 始まりの添字。同梱は `setups[k].steps[i].moveId`） | 「ステップ %d の技 ID(%d) は存在しません」 | `POST /api/combos/:id/setups` ・`PATCH /api/setups/:id`（steps）・`POST /api/combos` の `setups[]` ・CSV 取込（取込は親のキャラで技コードを解決するので、実際には起きない） |
| `VAL-S-PARENT-CHARACTER` | `internal/service/setup`（`CodeSParentCharacter`） | セットプレイのキャラ ≠ 親コンボのキャラ | `characterId` ／ `setups[k].characterId` ／ `setupId`（付け替え） | 「セットプレイのキャラクターが親コンボのキャラクターと違います」／ PUT は「紐付いたセットプレイがあるため、キャラクターを変えられません(セットプレイのキャラクターが親コンボと違ってしまいます)」 | `POST /api/combos/:id/setups` ・`POST /api/combos` の `setups[]` ・`POST /api/combos/:id/setup-links` ・**`PUT /api/combos/:id` でキャラを変え、生きたセットプレイを引き継ぐとき**（`unlink_all` ・`individual` で 0 件なら通す。レビュー 中-2 で足した） |
| `VAL-PUNISH-REF-MISSING` | `internal/service/validation`（`CodeReferenceMissing`。API の層が `punish.RefMissingError` から作る） | 確定反撃の操作が受けた id（キャラ ・技 ・コンボ）が存在しない | `selfCharacterId` ／ `opponentMoveId` ／ `starterMoveId` ／ `comboId` | 「指定された{キャラクター\|技\|コンボ}(id=%d)は存在しません」 | §1-3 |
| `VAL-LOCALID-DUP` | `internal/service/comboio`（`CodeDuplicateLocalID`。プレビューの前段＝記述的コード。**WARNING**） | 同じ `local_id` のコンボ行が CSV に 2 行以上 | `local_id` | 「[VAL-LOCALID-DUP] local_id: local_id "p1" が 2 行にあります(行 1, 2)。セットプレイの親は、取り込まれた行のうち最後の行のコンボになります」 | `POST /api/import/csv/preview`（取込は今のまま後勝ち） |

- **「他キャラの技」（VAL-C08 ・VAL-S03 の WARNING）の意味は変えていない。** 存在しない id は新しい ERROR が拾い、同じステップに WARNING を重ねない（`validateC08MoveExists` ・`validateS03MoveExists` の `skip`）。
- **復元の経路**（`ValidateMoveExistence` ・`ValidateSetupMoveExistence`）は変えていない（既存の行は FK により実在する id しか持てない）。
- ⇒ `DES-006` §2.1 ・§3 ・§6 に上の行を足してほしい（番号は §6-1）。

### §1-2 誤りの応答の形（実際の応答の逐語）

400 `validation_failed`（`POST /api/combo-punish-prunings` に存在しない `opponentMoveId` を送ったときの実際の応答。他の経路も `issues[]` の中身が違うだけ）:

```json
{"error":{"code":"validation_failed","message":"バリデーションエラーがあります","details":{"validations":{"issues":[{"code":"VAL-PUNISH-REF-MISSING","severity":"error","field":"opponentMoveId","message":"指定された技(id=987654321)は存在しません"}]}}}}
```

| 状況 | ステータス ・コード |
|---|---|
| 存在しない技 id（コンボ ・セットプレイ ・materialize ・確定反撃）| 400 `validation_failed`（§1-1 の issue） |
| キャラの違う親（作成 ・同梱 ・付け替え ・PUT の引き継ぎ） | 400 `validation_failed`（`VAL-S-PARENT-CHARACTER`） |
| 他の利用者のタグ ・存在しないタグ ・（重複は除く） | 400 `invalid_tag_id`（**文言を改めた**＝「tagIds に使えないタグ ID(存在しない ・ほかの利用者のタグ)が含まれています」。ロケール 5 言語も） |
| 利用者名の制御文字（U+0000〜U+001F ・U+007F） | 400 `user_name_invalid`（**新しい API コード・仮の名前**。「利用者名に使えない文字(制御文字)が含まれています」） |
| 今と同じ名前への改名 | 200（着手前は 409 `user_name_duplicate`） |
| `POST /api/combo-punishes` でコンボが無い | **404 のまま**（`not_found`。相手の技の検査はその手前） |
| materialize の基底が無い ・対象外 | **404 ・400 のまま**（相手の技の検査は tx を開いた直後で、基底の読み込み ・対象の判定の後） |

**持たせなかった分岐**: 同じ `tagIds` の重複は誤りにしない（黙って 1 つにする）。存在しない技 id を FK 違反から 400 へ写す形（タグの `isInvalidTagIDErr` の形）は採っていない（§9.4-3 (a)）。

### §1-3 F-05 の全経路（存在しない id を受ける書き込みの API の全数）

| 経路 | 受ける id | 着手前 | 今 |
|---|---|---|---|
| `POST /api/combos` | `steps[].moveId` ・`starterMoveId` | FK 違反の 500 | `VAL-C-MOVE-MISSING` |
| `POST /api/combos` の `setups[]` | `setups[k].steps[].moveId` | 500 | `VAL-S-MOVE-MISSING` |
| `PUT /api/combos/:id` | `steps[].moveId` ・`starterMoveId` | 500 | `VAL-C-MOVE-MISSING` |
| `POST /api/combos/:id/setups` | `steps[].moveId` | 500 | `VAL-S-MOVE-MISSING` |
| `PATCH /api/setups/:id` | `steps[].moveId` | 500 | `VAL-S-MOVE-MISSING` |
| `POST /api/combo-punishes` | `opponentMoveId` | 500 | `VAL-PUNISH-REF-MISSING` |
| `POST /api/combo-punish-starters` | `selfCharacterId` ・`opponentMoveId` ・`starterMoveId` | 500 | `VAL-PUNISH-REF-MISSING` |
| `POST /api/combo-punish-prunings` | `selfCharacterId` ・`opponentMoveId` | 500 | `VAL-PUNISH-REF-MISSING` |
| `POST /api/combo-punish-curations` | `comboId` ・`opponentMoveId` | 500 | `VAL-PUNISH-REF-MISSING`（`comboId` は論理削除済みも「在る」＝FK と同じ意味） |
| `POST /api/combos/:id/materialize` | `opponentMoveId` | 500 | `VAL-C-MOVE-MISSING` |
| 数えたが該当しない | `PATCH /api/combos/:id`（技 id を受けない）・`POST …/setup-links`（`setupId` ・コンボは 404）・`PUT …/setups/:id/results`（404）・`PUT /api/presets/:id` の `moveId`（UPDATE の 0 行）・`PATCH /api/moves/:id` ・`POST /api/moves/:id/rush-variant`（404）・`PUT /api/session/user`（404）・`/api/users` ・`/api/tags`（技 id を受けない）・`characterId`（VAL-C01 ・S01 で既に 400） | — | 変えていない |

⇒ `DES-002` §4.2 の各経路の誤りの行へ反映してほしい。

### §1-4 CSV 取込の親の解決（F-01）

`internal/service/comboio/import.go` の `resolveSetupParent`（関数名で参照）。順に:

1. 同一バッチで作られた（または `setups_only` で既存の重複相手へ解決された）`local_id` → そのコンボ
2. **同じ CSV のコンボ行に現れる `local_id`（エラー行 ・未選択行を含む）だが作られていない → 解決しない**。セットプレイは `skipped`、理由「親の行(local_id N)が取り込まれなかったためスキップ」
3. 同じ CSV に現れない数値 → 既存コンボの id（`DES-006` §6 の設計のまま）
4. それ以外 → `skipped`「親コンボ(%s)が取込対象外/未作成のためスキップ」（今のまま）

- プレビューの `parentResolvable` は「同じ CSV の取り込み可能な行」か「同じ CSV に現れない数値」。画面の `setupParentOutcome` は、同じ CSV に現れる値では数値のフォールバックを使わない（選ばなかった行 ＝ ×、重複で飛ばす行 ＝「重複で飛ばす」）。
- **プレビューのエラー行の `localId` は CSV の値を出すようになった**（着手前は `row:N`。空なら今までどおり `row:N`）。`internal/service/comboio/csvcore` の `RowResult` に `LocalID` を足した（常設の golden に 111 行の `"LocalID"` が増えた）。
- ⇒ `DES-006` §6（紐付け方式の段落）・`DES-005` §5.14（親解決の記号）に 2 ・3 の区別と、エラー行の `localId` を書いてほしい。

### §1-5 編集フォームの版（別タブ）と利用者の切り替え（F-03 の画面）

- **送る版**（`web/src/features/combo/hooks/useComboEditorSaveState.ts` の `baseVersion`）＝フォームを最初に開いたときの `initial.version`。PATCH ・PUT ・本登録への昇格（`PromoteToFinalButton` の `version`）はこれを送る。取り直しで `initial` が変わっても変えない。保存（昇格 ・紐付けの一部失敗を含む）が済んだら応答の版へ進める。［読み込み直す］は画面ごとの再読込なので、そこで作り直される。
- **利用者の切り替え**（`useComboEditorUserSwitch.ts` ・`UserSwitchedDialog.tsx`）: 別のタブで利用者を選び直し、このタブへ戻ったとき（セッションの取り直しで「いまの利用者」が変わったとき）。気づいた時点で dirty でなければ確かめずに画面ごと読み込み直す。dirty なら確認（［読み込み直す］／［このまま続ける］。文言 `comboEditor.userSwitched.*`）。［このまま続ける］の後は、その利用者についてはもう聞かず、黙って読み込み直さない（保存すればサーバが前の利用者のタグを 400 で弾く）。このタブの［選び直す］は選択の画面へ替わり、フォームごと外れる（今のまま）。
- ⇒ `DES-005` §5.7 の競合の節に「送る版は最初に開いたときの版（保存の後は応答の版）」と、利用者の切り替えの確認を書いてほしい。

## §2 契約・設計に反する独自判断

### §2-1 確定反撃の 400 の形を、承認された計画から変えた

- **何に反したか**: 承認された計画（`ExitPlanMode`）の「未決事項」に「確定反撃 ・materialize の 400 は `invalid_*_id`（`invalid_tag_id` と同じ形）にする。異論があれば指摘を」と書いた。開発者からの指摘は無かったが、実装では変えた。
- **なぜ**: 同じ `punishfinder` サービスの VAL-C17（`AdoptRejectedError`）が既に「400 `validation_failed` ＋ issue」で返しており、画面のトーストもその形を `errors.val.<code>` で訳す。新しい API コードを 3 つ足すより、既存の形に揃える方が §9.4-3 (a)（検証で ERROR）に近い。新しい API コードは足していない。
- **実装**: `internal/repository/punish/refs.go`（`FirstMissingRef` ・`CheckRefs` ・`RefMissingError`）・`internal/api/punish/handler.go`（`refMissingResponse`）。
- 完了報告 §1.1 に書いた。
- **【2026-11-12 追記】開発者の決定＝「今のままでよい」**（`validation_failed` ＋ `VAL-PUNISH-REF-MISSING` の形を受理。`invalid_*_id` へは戻さない）。⇒ 設計卓は `DES-002` §4.2 へこの形を書けばよい（§6-4）。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 | (a) 親の行が取り込まれなかったセットプレイは `skipped`（理由つき）・同じ `local_id` の 2 行はプレビューで警告（取込は後勝ち） |
| §9.4-2 | (a) 利用者が切り替わったら編集フォームを作り直す（dirty なら確かめる） |
| §9.4-3 | (a) 検証で ERROR |

### 3-2 推測で進めた点（指示書 §9.2）

- 新しいコードの名前（§1-1 の 5 つ ・`user_name_invalid`）・定数 ・関数の名前。ロケールの訳文（ko ・zh は「セットプレイ」を既存の訳に揃えて `setplay` のままにした）。
- 作り直しの形を「画面ごとの再読込」にした（`DES-005` §5.7 規則 8 と同じ。部品だけを `key` で作り直す案は、切り替わった直後の `initial` がまだ前の利用者の取得結果であるため採らなかった）。
- 中-2（PUT でキャラを変える経路）を指示書 §4.2「親の付け替え」に含めた（レビューは判断を開発者へ回したが、引き継ぎは親の付け替えそのものと読んだ）。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 リリースノートの原稿（利用者に効くもの）

- **同じブラウザの別のタブで同じコンボを編集していたとき、後から保存したタブの変更で先のタブの変更が上書きされることがありました。** いまは後から保存したタブに「ほかの人がこのコンボを変更しました」が出て、入力は残ります。
- **CSV の取込で、コンボの `local_id` を数字（1 ・2 ・3 …）にしていると、取り込まなかった行（選ばなかった ・重複で飛ばした ・失敗した）のセットプレイが、同じ番号の別のコンボへ付くことがありました。** いまはそのセットプレイを取り込まず、理由を結果に出します。プレビューの「親」も × になります。同じ `local_id` の行が複数あるときは、プレビューに警告を出します。
- 別のタブで利用者を切り替えたとき、開いている編集画面が前の利用者のタグを持ったまま保存できることがありました。いまは切り替わったことを知らせ、読み込み直します。
- 利用者の名前を変えずにそのまま保存すると「同じ名前の利用者が既にいます」になる問題を直しました。

### §4-2 既存のデータの確かめの要否（原稿）

指示書 §1.3 のとおり、過去に F-01 ・F-03 の経路で付いた紐づけは掃除していない ・在るかも確かめていない。確かめるなら次の 2 つの照会で数えられる（**製造は回していない**）。

- F-03（他の利用者のタグの紐づけ）: **`combo_tags` には利用者の列が無く、誤って付いた行と正しく付いた行を区別できない**（タグは付けた利用者のものなので、他の利用者が付けたかは記録に残っていない）。⇒ 確かめられない。リリースノートで知らせるのが現実的。
- F-01 / 仮説 9（親と違うキャラのセットプレイ）: `SELECT s.id, s.character_id, c.id, c.character_id FROM combo_setups cs JOIN setups s ON s.id = cs.setup_id JOIN combos c ON c.id = cs.combo_id WHERE s.character_id <> c.character_id` で数えられる（F-01 は取込が親のキャラでセットプレイを作るため、キャラは揃っていて検出できない）。

割付の候補: followup の新規 1 行（`audit-f01-f03-existing-data-check`。スラッグは推測）。開発者の判断（ハード列＝データ）。

### §4-3 followup の候補

| スラッグ（推測） | 何が起きるか | 根拠 | 割付の候補 | 新規か更新か |
|---|---|---|---|---|
| `setup-editor-refetch-on-focus-bypasses-version-conflict` | **セットプレイの編集画面にも同じ別タブの穴がある見込み**（コードを読んだ範囲。実測していない）。`useSetupSave.ts` が `version: loaded.version` を live の取得結果（`SetupEditorPage.tsx` の `setupQ.data`）から送る | `web/src/features/setup/hooks/useSetupSave.ts:78` | 本サブのコンボの形（最初に開いたときの版を送る）を写す。`M56-02` の後でよい | 新規 |
| `csv-malformed-row-local-id-unreadable` | 引用符の崩れ等で CSV の行として読めない行は `local_id` を拾えないため、F-01 の「同じ CSV に現れる値」に入らない（その行の配下は数値なら今も既存コンボへ付きうる） | `internal/service/comboio/csvcore/csvimport.go` の読み取りの誤りの分岐（レビュー 低-1・不採用） | 低。壊れた行はプレビューでエラーとして出る | 新規 |
| `setup-parent-character-read-outside-tx` | `parentCharacterMismatch` が書き込みの tx を開いたまま tx の外で親を読む（既存の `ComboExists` も同じ形。WAL のため実害なし）。D-360 と揃えるなら tx を受け取る読み取りを足す | `internal/service/setup/service.go` の `CreateSetup` ・`CreateSetupLink`（レビュー 低-5・不採用） | 低 | 新規 |
| 閉じるもの | `audit-f01-csv-numeric-local-id-attaches-unrelated` ・`audit-f03-tag-owner-not-checked-on-save` ・`audit-f05-missing-move-id-500` ・`audit-f08-rename-same-name-409` ・`combo-editor-refetch-on-focus-bypasses-version-conflict` ・`audit-hypotheses-to-confirm` の (5) ・(9) | 本サブ | — | 既存行の更新（解決済み） |

### §4-4 レビュー低指摘の繰越

- 低-1（不採用）・低-5（不採用）は §4-3 の 2 行。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 45f7d3d -- migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` は空。
- 常設の golden: `ComboEditor.golden.test.tsx` ・`ComboEditorBasicFields.golden.test.tsx` は差 0。`decode_row_golden.json` は `"LocalID"` の 111 行の追加だけ。
- 「同じ CSV に無い数値は既存コンボ」: `TestImportBranches_NumericParent_ResolvesExistingOrFails` は直さずに緑。
- 「他キャラの技は WARNING」: `TestCreate_OtherCharactersMove_StaysWarning` ・`TestCreateSetup_OtherCharactersMove_StaysWarning` ・`TestC08_MoveNotFound`（直さずに緑）。
- 新規ファイル 13 本に deletions は無い（`git diff --numstat --diff-filter=A 45f7d3d`）。

## §6 CHANGE 起票のたたき台

番号は起票時に registry で採番する。

1. **`DES-006`**: §2.1 に `VAL-C-MOVE-MISSING`（仮）・§3 に `VAL-S-MOVE-MISSING`（仮）・`VAL-S-PARENT-CHARACTER`（仮）・確定反撃の `VAL-PUNISH-REF-MISSING`（仮）・§6 に `VAL-LOCALID-DUP`（仮。前段の記述的コードとして残すか番号を振るか）。§6 の紐付け方式に §1-4 の 2 ・3 の区別。**番号の払い出し**（コード ・ロケールのキー `errors.val.*` ・`comboImport.val.*` を差し替える手番が要る）。
2. **`DES-002` §4.2**: §1-2 の誤りの行（`invalid_tag_id` の意味の拡大 ・`user_name_invalid` の新設 ・同じ名前の改名が 200）と §1-3 の各経路。
3. **`DES-005` §5.7**: 送る版の規則 ・利用者の切り替えの確認（§1-5）。**§5.14**: 親解決の記号 ・エラー行の `localId` ・同じ `local_id` の警告。
4. §2-1 は開発者が受理した（2026-11-12）。⇒ `DES-002` に `VAL-PUNISH-REF-MISSING` の形（400 `validation_failed`）を書く。

マイグレは作っていない。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **テストのコメントに実装の行番号を書くと、実装を書き換えた手番で一斉に失効する。** 本サブで `import.go` を書き換えたとき、`import_branches_test.go` の `// import.go:NNN` が 19 か所ずれた（レビュー 高-1）。テストも lint も緑のままで、人が読む以外に見つからない。⇒ 参照は関数名で書く（関数名は改名すればコンパイルが知らせる）。
- **「送る値」と「表示する値」の出どころが違う画面は、取り直しで静かに食い違う。** フォームは初回の値で lazy に初期化し、送る版だけを live の取得結果から読んでいたため、取り直しで版だけが進み、楽観排他が黙って外れた。テストは「送る版 ＝ initial.version」を固定しており、それ自体が穴を固定していた。⇒ 楽観排他の版は「フォームが元にした版」として、フォームの状態と同じ時点で固定する。確かめるテストは rerender で `initial` を差し替えて回す。
- **「確かめてから作り直す」の確認には、確かめた後の状態を持たせる。** 最初の版は「dirty でなくなったら黙って読み込み直す」だけを書き、［このまま続ける］の後に保存すると画面が消えた（レビュー 中-1）。⇒ 一度聞いたら、その事象については聞いたことを覚える。
