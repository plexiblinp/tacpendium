# M65-01 完了報告: 小さな直し 2（数値欄の読めない中身 ・セットプレイの名前 ・コンボの上書きの setups ・訳の抜け）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M65-01-small-fixes-input-and-api-gaps.md` v1.0.0 |
| ブランチ | `claude/confident-volta-jci8rp`（セッション開始時から claude/ ブランチ。switch はしていない） |
| 着手基点 | `2cd1a80` |
| 製造 CLI | `/ipf M65-01`（`implement_plan_full`） |
| 作成日 | 2026-11-29 |

---

## 1. Plan の承認（§9.4）の引用

Plan は 2026-11-29 に開発者が承認した（ExitPlanMode の承認）。§9.4 の 3 点と、実査で見つけた食い違い 1 点を、選択式の問いで聞いた。開発者の回答（逐語）:

| # | 問い | 開発者の回答 | 設計卓の推し |
|---|---|---|---|
| §9.4-1 | VAL-C27 の文面 | 「**数値ではありません**」（選択肢に無い文を開発者が自分で書いた） | 「数として読めません。数を入れるか、空にしてください。」（**違う**） |
| §9.4-2 | 読めない中身を拾う場所 | 「**onInput ＋ 状態（推奨）**」 | 欄の `onChange` で `validity.badInput`（同じ考え。口は `onInput`＝下の §2-1） |
| §9.4-3 | VAL-C26 の文に訳を足すか | 「**足さない（推奨）**」 | 足さない（同じ） |
| 追加 | VAL-C26 のサーバーの文の言語 | 「**日本語（推奨）**」 | （指示書 §4.3 は「英語の短い文（ほかの validation_failed の文と同じ書き方）」） |

- 追加の問いは、指示書 §4.3 の 2 つの記述が食い違っていたため聞いた。実査では、ほかの `validation_failed` の文はすべて日本語である（例 `セットプレイ名は必須です` ・`character_id=%d のキャラクターが存在しません`）。「英語」を採ると「同じ書き方」に反する。開発者は日本語を選んだ。設計伝達レポート §2 に、指示書の記述から外れたこととして書いた。
- 最初の問いは英語で出してしまい、開発者から「日本語で教えて」と返された。日本語で出し直した 2 回目の回答が上の表である。
- 撤退条件（§9.3）は 3 つとも当たらなかった（§2-1 ・§2-3 ・§2-5）。

---

## 2. §3.3 着手前の確認（結果）

1. **数値欄の全数＝9 欄。** `parseOptInt` ／ `parseOptFloat` を通る欄を `comboEditorPayload.ts`（作成の本文 ・PATCH の本文）から数えた。
   - 対象＝ダメージ ・ダウン時の有利（有利フレーム）・開始時のドライブ ・開始時の SA ・始動位置のマス数 ・運び量のマス数 ・ドライブダメージ ・SA の消費 ・ドライブの消費。
   - キーで読めない中身を作れる欄：
     - ダウン時の有利＝`-`（`blockNonNumericKeys(true)`）
     - ドライブダメージ＝`-` ・`.` ・`-.` ・`1-`（`(true, true)`）
     - 開始時のドライブ ・ドライブの消費 ・始動位置 ／ 運び量のパーセント表示＝`.`（`(false, true)`）
   - 残る欄（ダメージ ・開始時の SA ・SA の消費 ・マス数表示）は、キーでは作れないが貼り付けで作れる。⇒ **9 欄すべてを対象にした**（指示書 §4.1「『-』を打てる 2 欄に限らない」）。
   - キャラ固有状態の整数欄（`CustomStatesSection`）は `parseOptInt` を通らないので対象外。
   - 着手前、`web/src` で `validity.badInput` を読む所は 0 だった（`grep -rn "badInput" web/src` の結果＝0 行）。
   - **★拾う口は `onInput` にした。** React の `onChange` は値が変わらないと発火しない。空の欄に「-」を打っても値は `""` のままなので、`onChange` では拾えない。ネイティブの input イベントは毎回発火し、React の `onInput` はそれをそのまま渡す。
   - **撤退条件 1 には当たらない。** 一覧のインライン編集と簡易登録は、同じ `ComboEditor`（`ComboListPage.tsx:554` ・`:591`）を使う。数値欄の部品は作り直していない。`MassPercentInput` の props も変えていない（§3.4）。インライン編集 ・簡易登録で変わるのは、「読めない中身が残っていると止まる」ことだけである。
2. **保存の流れ。** 仮登録 ・本登録 ・`PATCH` ・`PUT` は、すべて `comboEditorSaveFlow.ts` の `onSave` を通る（`buildCreatePayload` → `parseComboForm` → 新規 ／ コピーは作成、編集は `hasKeyChanges` で PUT か PATCH）。物理コントローラのショートカットも同じ関数を呼ぶ。
   - **止める場所＝`parseComboForm` の直後**（要求を組む前）。
   - 本登録への昇格のボタン（`PromoteToFinalButton`）は `{version, isDraft:false}` だけを送り、フォームの値を運ばない。⇒ 対象外とした。読めない中身があっても、送るのは保存済みの値である。
3. **`PUT` の `setups`。** `PutRequest` は `CreateRequest` を埋め込み、`toServiceCreateInput` が `Setups` をサービスへ渡す。`UpdateWithKeyChange` はそれを読まない（着手前）。
   - **空でない `setups` を付けて `PUT /api/combos/:id` を送る所は 0。**
     - 画面＝唯一の呼び手は `comboEditorSaveFlow.ts` の `runPut`。本文は `{...buildCreatePayload(c), version, setupCarryOptions}`。`setupsToCreate` は編集のモードでは常に空で、`undefined` になる（入力の節は `mode === "new" || "copy"` のときだけ描かれる。`ComboEditorRecipePanel.tsx:89-93`）。
     - E2E＝PUT を送る 5 本（`m18-03b` ・`m19-03` ・`m22-03` ・`m22-04` ・`m23-01`）とも `setups` を付けない。
     - Go のテスト＝PUT を送る所（`handler_test.go` ・`database_busy_handler_test.go` ・`m23_05_trash_duplicate_handler_test.go` ・`middleware/boundary_test.go`）とも付けない。
     - CSV ・`scripts/`＝`UpdateWithKeyChange` を呼ぶのはハンドラだけ。
   - ⇒ 撤退条件 2 には当たらない。
   - **断る場所＝サービス**（推測で決めた。§3.4）。
4. **名前だけの `PATCH`。** `setup/service.go` の `UpdateSetup` は、`input.Steps == nil` の枝で `ValidateSetupLengths`（VAL-S11）だけを呼んでいた。`ValidateSetupUpdate` は `input.Name != nil && TrimSpace == ""` の VAL-S06 を持つが、レシピを送る枝でしか呼ばれていなかった。
5. **`ja` の空の行の約束事。** 空の値は「訳文が無い」と読まれ、サーバーの文をそのまま出す（`api-error-message.ts:10-19` ・`:58-67`。`i18n.ts` は `returnEmptyString: true`。D-1231 ・`DES-006` §11.3）。
   - 空を**要求する**テストは `api-error-message.test.tsx:132-142` の 12 コードだけで、`combo_not_in_trash` は入っていない。`locales.test.ts` が空を禁じるのは `zh-Hans` ・`zh-Hant` ・`ko` だけで、`ja` は空でも訳文でもよい。⇒ 撤退条件 3 には当たらない。
   - ただし `api-error-message.test.tsx:303-306` は「`ja` では英語のサーバーの文が出る」を固定していた。⇒ 新しい訳文へ直した（§5.2）。
   - `scripts/locale-merge.mjs` は `ja` ・`en` を受け付けない。⇒ `ja.json` ・`en.json` は直接直し、`zh-Hans` ・`zh-Hant` ・`ko` は同スクリプトで足した。
6. **既存のテストの前提**（`E-931` ・`E-933`）:
   - Vitest:
     - `schema.test.ts:190` ・`schema.behavior.test.ts:45-46`（空の仮登録は通る＝今のまま。変えていない）
     - `ComboEditorBasicFields.test.tsx`（`blockNonNumericKeys`。キーの制限は変えていない）
     - `ComboEditor.test.tsx:774` ・`:808`（仮登録の PATCH）
     - `api-error-message.test.tsx`
   - 常設の golden（`SUPP-001` §5.5.10）:
     - `ComboEditor.golden.test.tsx` ・`ComboEditorBasicFields.golden.test.tsx` を名指しした。
     - 誤りが無いときの DOM を変えない作りにしたので、差は 0 だった（§5.2）。
   - Go:
     - `setup/service_test.go` の `TestService_UpdateSetup_MetadataOnly` ・`m57_02_input_limits_test.go` の `TestM5702_UpdateSetup_Limits`
     - `combo/service_test.go` の `UpdateWithKeyChange` 系 ・`m57_02_input_limits_test.go` の `TestM5702_UpdateWithKeyChange_Limits`
   - E2E（段 (i)）:
     - `e2e-specs-for-files.sh` は `ComboEditor` ・ロケールを拾わない（同スクリプトの冒頭 31-39 行＝表の部品の群だけ）。⇒ spec は手で名指しした。
     - 名指しした spec＝`m12-03-oki-starter-validation` ・`m12-06-presence-detection` ・`m38-01-required-and-unspecified` ・`m56-03-quick-register` ・`m56-05-inline-edit-compact` ・`m24-13-draft-requires-recipe` ・`m22-03-optimistic-locking`（名前のある `PATCH /api/setups/:id`）・`m23-01-trash-superseded`（PUT）。
7. **段 (ii) の基準値**は、編集を始める前に取り終えた（§7.1）。

---

## 3. 作ったもの（as-built）

### 3.1 数値欄の読めない中身で保存を止める（§4.1 ・`VAL-C27`）

- **覚える場所**:
  - `useComboEditorFormState` に `unreadableNumbers`（`ReadonlySet<NumericFieldKey>`）と `reportUnreadableNumber(key, bad)` を足した。報告の関数は `useCallback` で同一性を保つ。
  - 値（`basic`）には持たせなかった。読めない中身は値ではないので、離脱ガードの比較にも本文の組み立てにも混ぜない。
  - ブラウザストレージは使っていない。
- **拾う**（`web/src/features/combo/unreadableNumber.tsx`。新規）:
  - `useUnreadableNumberField(key, value)` が、`onInput`（`e.target.validity.badInput` を報告する）・`error`（文）・`invalid` を返す。
  - 次のときは覚えを消す:
    - 値（state）が空でなくなったとき。区分のボタンや、離れたときの補完など、外から値が入った場合である。
    - 欄が消えたとき。
  - 欄と保存の流れは `UnreadableNumberProvider`（`ComboEditor` が包む）でつなぐ。Provider の外では何もしない。
  - `BasicInfoSection.tsx` の 7 欄は `<Input>` に `onInput` を渡す。
  - 始動位置 ・運び量のマス数の 2 欄は、`MassPercentInput` を包む `<div data-seq-stop>` に `onInput` を置いた。input イベントは泡立つので、そこで拾える。
- **出す**:
  - `Field`（`BasicFieldsField.tsx`）に任意の `error` を足した。在るときだけ、入力の下に赤い 1 行を出す（`role="alert"`、`data-testid="combo-editor-field-error-<fieldKey>"`）。
  - 入力は `aria-invalid="true"` と `border-destructive` を持つ。
  - `MassPercentInput` の欄は、包む `div` に赤い枠（`ring-2 ring-destructive`）を付ける。
  - 印は入力した時点で出る（`DES-006` §10 の即時フィードバック）。
- **止める**（`comboEditorSaveFlow.ts` の `onSave`）:
  - `unreadableNumbers` が空でなければ、欄ごとに 1 件の `{code: "VAL-C27", severity: "error", field: <本文の欄名>}` を作る。
  - それを zod の誤りと合わせて誤りの一覧（`ValidationDisplay`。保存の行の上）に出し、トースト「入力内容に誤りがあります。」を出して返す。**要求は送らない。**
  - zod の誤りのうち、同じ欄の誤り（本登録の必須 ・範囲）は落とした。欄は空に見えるだけで、利用者が直すべきは読めない中身の方だからである。
  - タブの見出しの件数（`countErrorsByTab`）にも 1 件として出る。
- **定数**: `web/src/constants/api-error.ts` の `VAL_C27_UNREADABLE_NUMBER = "VAL-C27"`。
- **文面**:
  - `errors.val.VAL-C27` を 5 言語に足した。
  - `ja`＝「数値ではありません」（開発者の決定）、`en`＝「Not a number」、`ko`＝「숫자가 아닙니다」、`zh-Hans`＝「不是数字」、`zh-Hant`＝「不是數字」。
  - `ja` も空にしない。サーバーの文が無いためで、`errors.unreachable` と同じ例外である。

### 3.2 名前だけの更新でも `VAL-S06`（§4.2）

- `validate.go` に `ValidateSetupUpdateName(result, name)` を切り出した。中身は今までの VAL-S06 の判定と同じである。
- `ValidateSetupUpdate`（レシピを送る更新）と、`UpdateSetup` の `Steps == nil` の枝の両方から呼ぶ。条件を写した 2 本目は書いていない。
- 名前だけの `PATCH` で、名前が空 ・空白だけなら 400 `validation_failed` ・field `name` ・`VAL-S06` を返す。文は「セットプレイ名は必須です」で、ステップを送ったときと同じである。
- 名前を送らない更新と、ステップを送る更新は今のままである。

### 3.3 コンボの上書きの `setups` を断る（§4.3 ・`VAL-C26`）

- 定数を足した:
  - `internal/service/validation/combo.go` の `CodeC26PutSetupsNotAccepted = "VAL-C26"`
  - `MessageC26PutSetupsNotAccepted`＝「コンボの上書き(PUT)では setups を受け付けません。セットプレイは POST /api/combos/:id/setups で登録してください」
- `UpdateWithKeyChange` の冒頭で、`len(input.Setups) > 0` なら field `setups` の ERROR を返す。**トランザクションを開く前に返す**ので、何も書かず、版も進まない。
- ハンドラは今の `result.HasError() → 400 validation_failed` をそのまま通る。
- 未設定 ・JSON の `null`（decode で nil）・空の配列は、`len == 0` で今のままである。
- 訳は足していない（§9.4-3）。画面へは届かない経路なので、どの言語でもサーバーの文が出る。

### 3.4 推測で決めたこと（§9.2）

- **推測: `VAL-C26` を断る場所＝サービスと仮定した。**
  - 理由 1：既存の 400 `validation_failed` は、すべてサービスの `ValidationResult` から作られている。
  - 理由 2：サービスのテストで「行も版も変わらない」を実 DB で見られる。
  - ハンドラで断る案は、サービスを直に呼ぶ将来の経路に効かないので採らなかった。
- **推測: `MassPercentInput` に口を足さないと仮定した。** 同部品の props は、破壊確認のテスト（`MassPercentInput.test.tsx` の「props は 7 個ちょうど」・`D-731`）が完全一致で固定している。口を 1 つ足すと、そのテストの期待を広げることになる。⇒ 包む `div` で泡立つ input イベントを拾う形にし、同テストには触れていない。
- **推測: 誤りの一覧の `field` は本文の欄名（`startPositionMass` ・`carryDistanceMass` 等）にした。** 欄名の表示（`comboEditorFieldLabel.ts`）とタブの振り分けが同じ値を見るためである。欄の近くの文の `data-testid` は、`Field` の `fieldKey`（`position` ・`carryDistance` 等）を使う。
- **`check-code-doc-refs.sh` の ALLOW 表に `VAL-C26` ・`VAL-C27` を足した。**
  - 両番号は設計卓が予約したもので、`DES-006` の行は設計卓が受理の手番で足す（指示書の CHANGE の行）。それまで同検査は「指す先が無い」で赤になる。
  - 理由には「DES-006 に足したらこの行を消す」と書いた。設計伝達レポート §4 にも申し送った。

### 3.5 変えていないもの（§7.1-2）

- スキーマ ・マイグレ（`migrations/` は差 0）
- ブラウザストレージ（`check-browser-storage-keys.sh` は違反なし）
- 数値欄の範囲（`min` ・`max` ・`clampNumericString`）・必須（`REQUIRED_PUBLISHED_COMBO_FIELDS`）・キーの制限（`blockNonNumericKeys`）
- `POST /api/combos` の同梱（`Create` の `input.Setups` の扱い）
- 画面のセットプレイの保存の送り方
- `docs/design/` ・`docs/handover/`（`followup-backlog.md` を含む）・`go.mod` ・`web/package.json`

---

## 4. 変更統計（`NEW-FILE-OVERWRITE-GUARD`）

```
$ git diff --stat 2cd1a80 -- . ':!docs/progress/M65-01-completion-report.md'
（Phase A 時点＝260a1af。レビュー後の差し替えは §9 に貼る）
 .../a-draft-knockdown-blocked-w1280.png            | Bin 0 -> 121036 bytes
 .../a-draft-knockdown-blocked-w390.png             | Bin 0 -> 73011 bytes
 .../b-published-drive-damage-blocked-w1280.png     | Bin 0 -> 91508 bytes
 .../b-published-drive-damage-blocked-w390.png      | Bin 0 -> 63520 bytes
 .../api/combo/m65_01_put_setups_handler_test.go    |  87 +++++
 .../api/setup/m65_01_name_only_handler_test.go     |  60 +++
 internal/service/combo/m65_01_put_setups_test.go   |  63 ++++
 internal/service/combo/update_with_key_change.go   |   8 +
 internal/service/setup/m65_01_name_only_test.go    |  89 +++++
 internal/service/setup/service.go                  |   2 +
 internal/service/setup/validate.go                 |  21 +-
 internal/service/validation/combo.go               |   7 +
 scripts/check-code-doc-refs.sh                     |   2 +
 web/e2e/m65-01-unreadable-number.spec.ts           | 107 ++++++
 web/src/constants/api-error.ts                     |  10 +
 web/src/features/combo/comboEditorSaveFlow.ts      |  23 ++
 .../features/combo/components/BasicFieldsField.tsx |  19 +-
 .../features/combo/components/BasicInfoSection.tsx |  83 +++-
 .../ComboEditor.m65-01-unreadable.test.tsx         | 416 +++++++++++++++++++++
 web/src/features/combo/components/ComboEditor.tsx  |  10 +
 .../combo/hooks/useComboEditorFormState.ts         |  20 +-
 web/src/features/combo/unreadableNumber.tsx        | 113 ++++++
 web/src/lib/api-error-message.test.tsx             |   6 +-
 web/src/locales/en.json                            |   1 +
 web/src/locales/ja.json                            |   3 +-
 web/src/locales/ko.json                            |   1 +
 web/src/locales/zh-Hans.json                       |   1 +
 web/src/locales/zh-Hant.json                       |   1 +
 28 files changed, 1129 insertions(+), 24 deletions(-)
```

- **新規のつもりのファイルは `+` だけである**（`m65_01_*_test.go` 4 本 ・`unreadableNumber.tsx` ・`ComboEditor.m65-01-unreadable.test.tsx` ・`m65-01-unreadable-number.spec.ts` ・撮影 4 枚）。作る前に `ls` で同名が無いことを確かめた。
- deletions のある既存ファイルの中身:
  - `validate.go` の判定を関数へ移した。
  - `BasicFieldsField.tsx` ・`BasicInfoSection.tsx` は、属性を足すために行を組み替えた。
  - `useComboEditorFormState.ts` は import の行を書き換えた。
  - `api-error-message.test.tsx` は期待を直した。
  - `ja.json` は `combo_not_in_trash` の 1 行を直した。

---

## 5. テスト

### 5.1 足したテスト

| ファイル | 見ること |
|---|---|
| `internal/service/setup/m65_01_name_only_test.go` | 名前だけの空 ・空白 → VAL-S06 で、行の名前と版が不変で、Rollback 漏れも無い ／ 名前あり → 通って版が進む ／ 名前なし（説明だけ）→ 通る ／ ステップあり ＋ 空の名前 → VAL-S06 ／ ステップあり ＋ 名前あり → 通る |
| `internal/service/combo/m65_01_put_setups_test.go` | 非空の `setups` → VAL-C26 で、後継なし ・旧行の版と `deleted_at` が不変 ・コンボは 1 本のまま ／ `nil` ・`[]` → 今のまま後継が作られる |
| `internal/api/combo/m65_01_put_setups_handler_test.go`（`httptest`） | JSON の `setups` が非空 ／ `null` ／ `[]` ／ 無しのとき、サービスへ届く件数（1 ／ 0 ／ 0 ／ 0）。非空は 400 `validation_failed` ・issue 1 件（VAL-C26 ・`setups`）、ほかは 201 |
| `internal/api/setup/m65_01_name_only_handler_test.go`（`httptest`） | 名前 `"  "` の PATCH → 400 `validation_failed` ・VAL-S06 ・`name` |
| `web/src/features/combo/components/ComboEditor.m65-01-unreadable.test.tsx`（8 件。下の注記） | 下の表 |
| `web/e2e/m65-01-unreadable-number.spec.ts`（幅 1280 ・390） | 実物の Chromium で「-」を打ち、`validity.badInput` が真になる。(a) 仮登録でダウン時の有利が止まる ／ (b) 本登録でドライブダメージが止まる ／ (c) 消すと保存でき、`driveDamage` は null、`isDraft=false`。PATCH ・PUT が 1 本も飛ばないことを数える |

`ComboEditor.m65-01-unreadable.test.tsx` の 8 件。子の部品は本物で、fetch の層だけを差し替える。jsdom の `validity` は常に偽なので、欄の `validity` を差し替えて input イベントを起こす。

| # | 見ること |
|---|---|
| 1 | 仮登録の PATCH が止まる。欄に理由、`aria-invalid` が付き、一覧に VAL-C27 が出て、トーストが出る |
| 2 | 本登録の PATCH が止まる（ドライブダメージ） |
| 3 | コピー（POST）の本登録が止まり、同じ欄の「必須」は重ならない |
| 4 | 運び量のマス数の欄 |
| 5 | 運び量のパーセントの欄 |
| 6 | 空に戻すと印が消え、空（null）で保存できる |
| 7 | 数を入れ直すと、その数で保存できる |
| 8 | 今のまま＝空 ・数の欄だけなら保存される |

### 5.2 直したテスト ・golden

- `web/src/lib/api-error-message.test.tsx`:
  - 「ja: サーバの文面（今と同じ）」の `combo_not_in_trash` の期待を、英語のサーバーの文から「完全に削除できるのはゴミ箱にあるコンボだけです。」へ直した。
  - `not_found` の期待（サーバーの文）と、`en` の期待は不変である。
- 常設の golden は、どれも差 0（作り直していない）。
  - `ComboEditor.golden.test.tsx` ・`ComboEditorBasicFields.golden.test.tsx` は `make test-web-related`（211 ファイル）と `make test-web` で緑だった。
  - 誤りが無いときは、`error` 属性 ・`aria-invalid` ・枠のクラスを 1 つも出さない作りにした。

### 5.3 破壊確認（§4.5）

**(1) §4.1 の止める処理を外す**（`comboEditorSaveFlow.ts` の `if (unreadableIssues.length > 0) {` を `&& false` にした）:

```
$ cd web && pnpm exec vitest run src/features/combo/components/ComboEditor.m65-01-unreadable.test.tsx; echo "EXIT=$?"
EXIT=1
     × 仮登録(PATCH): ダウン時の有利に「-」だけ → 止まり、欄に理由が出る 568ms
     × 本登録(PATCH): ドライブダメージに「-」だけ → 止まる 283ms
     × 新規(POST)の本登録: ダウン時の有利の読めない中身は「必須」ではなく VAL-C27 として 1 件だけ出る 286ms
     × 運び量(マス数の欄＝MassPercentInput)の読めない中身も拾う 239ms
     × 運び量をパーセントで入れる欄(「.」だけ)も拾う 270ms
      Tests  5 failed | 3 passed (8)
```

止める 5 件が赤になった。緑のまま残った 3 件は、「直す（空にする）」「数を入れ直す」「今のまま：空 ・数の欄」である（`E-950`）。

**(2) §4.2 の名前の検査を外す**（`UpdateSetup` の else 枝の `ValidateSetupUpdateName` をコメントにした）:

```
$ go test -count=1 -v -run TestM6501 ./internal/service/setup/; echo "EXIT=$?"
EXIT=1
--- FAIL: TestM6501_UpdateSetup_NameOnly_S06 (0.21s)
    --- FAIL: TestM6501_UpdateSetup_NameOnly_S06/name-only-empty (0.17s)
    --- FAIL: TestM6501_UpdateSetup_NameOnly_S06/name-only-blank (0.01s)
    --- PASS: TestM6501_UpdateSetup_NameOnly_S06/name-only-named (0.01s)
    --- PASS: TestM6501_UpdateSetup_NameOnly_S06/no-name(description-only) (0.01s)
    --- PASS: TestM6501_UpdateSetup_NameOnly_S06/with-steps-empty-name (0.01s)
    --- PASS: TestM6501_UpdateSetup_NameOnly_S06/with-steps-named (0.01s)
```

**(3) §4.3 の断る処理を外す**（`if len(input.Setups) > 0 {` を `&& false` にした）:

```
$ go test -count=1 -v -run TestM6501 ./internal/service/combo/; echo "EXIT=$?"
EXIT=1
--- FAIL: TestM6501_UpdateWithKeyChange_Setups (0.22s)
    --- FAIL: TestM6501_UpdateWithKeyChange_Setups/non-empty (0.20s)
    --- PASS: TestM6501_UpdateWithKeyChange_Setups/nil (0.01s)
    --- PASS: TestM6501_UpdateWithKeyChange_Setups/empty (0.01s)
```

3 つとも、退避したファイルから戻した。戻した後の `git status --short` の出力は空である（コミット `1bed3d0` の上）:

```
$ git status --short
$
```

---

## 6. 開発者の手動確認（§7.1-4）

**【2026-11-30 開発者の確認】(a)〜(d) すべて OK**（開発者の返答の逐語＝「全てOK」）。

- 確認の手順はチャットで示した（準備 → (a) 仮登録で有利フレームに「-」だけ → (b) 本登録でドライブダメージに「-」だけ → (c) 「-」を消して保存 → (d) 幅 390 前後で繰り返し。任意＝その場の編集 ・簡易登録 ・運び量のパーセント欄の「.」・数と空の欄は今のまま）。
- 製造の代わりの確認として、同じ手順を実物の Chromium で回す E2E（`m65-01-unreadable-number.spec.ts`）と撮影を残す。

| # | 手順 | 開発者の確認 | E2E での結果 |
|---|---|---|---|
| (a) | ダウン時の有利に「-」だけを残して仮登録 | OK | 止まった。欄の下に「数値ではありません」、一覧に「VAL-C27 有利フレーム: 数値ではありません」が出た。PATCH ・PUT は 0 本 |
| (b) | ドライブダメージに「-」だけを残して本登録 | OK | 止まった（同上） |
| (c) | 「-」を消して空にすると保存できる | OK | 保存して詳細へ移った。`driveDamage` は無し（null）、`isDraft=false` |
| (d) | スマホ幅 | OK | 幅 390 でも (a)〜(c) が通った |

### 6.1 撮影（`docs/progress/M65-01-shots/`。`M65_01_SHOTS=1 make e2e-only P="m65-01-unreadable-number.spec.ts"` で撮った）

| ファイル | 中身 |
|---|---|
| `a-draft-knockdown-blocked-w1280.png` | (a) 幅 1280。有利フレームの欄が赤枠で、下に「数値ではありません」。タブの見出しに件数 1 |
| `a-draft-knockdown-blocked-w390.png` | (a) 幅 390 |
| `b-published-drive-damage-blocked-w1280.png` | (b) 幅 1280 |
| `b-published-drive-damage-blocked-w390.png` | (b) 幅 390。欄の理由と、保存の行の上の一覧（`VAL-C27 ドライブダメージ: 数値ではありません`） |

---

## 7. 自己テストの結果（段 (i) ・段 (ii)）

### 7.1 基準値（着手基点 `2cd1a80`。編集を始める前に取った）

```
$ make test-go-debug > tmp/m65-base-go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" tmp/m65-base-go.txt
0
$ grep -c "^ok" tmp/m65-base-go.txt
74
$ make test-web > tmp/m65-base-web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  338 passed (338)
      Tests  4938 passed (4938)
$ make e2e > tmp/m65-base-e2e.txt 2>&1; echo "EXIT=$?"
EXIT=2
  1 failed
    [chromium] › e2e/m56-05-inline-edit-compact.spec.ts:198:3 › M56-05 その場の編集＝最小の項目の形 › 幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる
  657 passed (14.0m)
    Error: 一覧(閉じた)
    Expected: <= 0
    Received:    45
```

- E2E の基準値は、編集の前に組んだバイナリ ・`web/dist`（`e2e-build`）で走った。
- 走っているあいだにソースを直したが、E2E のスタックは `vite preview` と組み済みのバイナリを使うので、影響しない（`playwright.config.ts` の webServer）。
- **`m56-05` の失敗は着手前から在る**（下の段 (i) ・段 (ii) でも同じ 45px）。本サブの面ではない（表の幅。並列の `M63-01` の面）。

### 7.2 段 (i)

```
make test-go > tmp/m65-go-i.txt 2>&1; echo "EXIT=$?"            → EXIT=0 ／ --- FAIL 0
make test-web-related F="src/features/combo/unreadableNumber.tsx src/features/combo/components/BasicInfoSection.tsx src/features/combo/components/BasicFieldsField.tsx src/features/combo/comboEditorSaveFlow.ts src/features/combo/hooks/useComboEditorFormState.ts src/features/combo/components/ComboEditor.tsx src/constants/api-error.ts src/locales/ja.json src/lib/api-error-message.test.tsx" > tmp/m65-web-rel.txt 2>&1; echo "EXIT=$?"
                                                                  → EXIT=0 ／ Test Files 211 passed (211) ／ Tests 3277 passed (3277)
make e2e-only P="m12-03-oki-starter-validation m12-06-presence-detection m38-01-required-and-unspecified m56-03-quick-register m56-05-inline-edit-compact m24-13-draft-requires-recipe m22-03-optimistic-locking m23-01-trash-superseded m65-01-unreadable-number" > tmp/m65-e2e-i.txt 2>&1; echo "EXIT=$?"
                                                                  → EXIT=2 ／ 1 failed ／ 37 passed (1.1m)
  失敗＝基準値と同じ m56-05:198（Received: 45）
cd web && pnpm typecheck:e2e                                      → EXIT=0
```

常設の検査（触った面）:

```
check-import-order EXIT=0         結果: 違反なし
check-enum-sync EXIT=0            結果: ベースラインどおり(増加なし)
check-browser-storage-keys EXIT=0 結果: 違反なし
check-ui-japanese-literals EXIT=0 結果: 違反なし
check-code-doc-refs EXIT=0        結果: OK どの種類もベースラインから増えていない(ALLOW 表 8 件)
check-e2e-watch EXIT=0            結果: 違反なし
```

- `check-code-doc-refs` は、ALLOW を足す前は EXIT=1 だった（VAL-C26 の 9 件 ・VAL-C27 の参照が「指す先が無い」）。§3.4。

### 7.3 段 (ii)（実装のコミット `260a1af`）

```
$ make test-go-debug > tmp/m65-ii-go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" tmp/m65-ii-go.txt
0
$ grep -c "^ok" tmp/m65-ii-go.txt
74
$ make test-web > tmp/m65-ii-web.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -E "Test Files|Tests " tmp/m65-ii-web.txt
 Test Files  339 passed (339)
      Tests  4946 passed (4946)
$ make e2e > tmp/m65-ii-e2e.txt 2>&1; echo "EXIT=$?"
EXIT=2
$ grep -E "passed|failed" tmp/m65-ii-e2e.txt | tail -2
  1 failed
  659 passed (13.2m)
$ grep -n "Received:" tmp/m65-ii-e2e.txt
917:    Received:    45
937:    Received:    45
```

- E2E の失敗は基準値と同じ 1 件（`m56-05-inline-edit-compact.spec.ts:198`・45px・再試行でも同じ）。基準値は 657 passed、段 (ii) は 659 passed（足した `m65-01-unreadable-number.spec.ts` の 2 件）。

- Vitest は基準値から 1 ファイル ・8 件増えた（足した `ComboEditor.m65-01-unreadable.test.tsx` の 8 件）。

常設の検査の全数（`check-artifact-integrity.sh` が 1 本目）は §9.2 に貼る（レビュー ・取り込みの後に回す）。

---

## 8. ■ 併せて更新が要るもの

- **消費した番号の登録**: CHANGE 番号は起票していない（設計卓が受理の手番で起票する）。`VAL-C26` ・`VAL-C27` は設計卓が予約した番号で、自分では採番していない。
- **番号の写し先**: なし（CHANGE を消費していない）。
- **マイグレ連番**: 消費なし（`migrations/` は差 0）。
- **版を上げた文書の参照元**: なし（文書の版を上げていない）。
- **`check-code-doc-refs.sh` の ALLOW の 2 行**: 設計卓が `DES-006` に `VAL-C26` ・`VAL-C27` の行を足したら消す（設計伝達レポート §4）。
- **`progress-log.md` の索引行**: Phase D で追記した（§9.3）。

---

## 9. レビューと取り込み

- レビュー報告: `docs/progress/m65-01-review.md`（`tacpendium-reviewer` で起動＝fresh subagent。起動の前後の作業ツリーの指紋は同じ `d439d6b1…f33`。報告書は呼び手が保存した）。
- 集計: 高 0 ／ 中 2 ／ 低 5 ＝ 全 7 件。採用 6 ／ 不採用 1（低）。**「高」指摘の不採用は 0 件**。再レビューの往復 0 回（上限 2）。

| 指摘 | 採否 | 理由 ・したこと |
|---|---|---|
| 中-1 設計伝達レポートが無いのに過去形 | 採用 | `docs/handover/design-reports/20261129-m65-01-design-exceptions.md` を作った（`522cf0e`）。§2-1 に VAL-C26 の日本語、§4-2 に ALLOW の 2 行を消す申し送り、§1 ・§6 を書いた。⇒ 本報告 §1 ・§3.4 の過去形は、レポートを作った後の事実になった |
| 中-2 段 (ii) の常設検査の全数 ・逐語 | 採用 | §7.1 ・§7.3 をコマンドの出力の逐語へ直した。常設検査の全数は §9.2 |
| 低-1 `PutComboRequest` が `setups` を受け付ける ・Go の godoc | 採用 | `Omit<CreateComboRequest, "setups">` にし、Go の `PutRequest` の godoc に VAL-C26 と判定の順を書いた（`5cc9217`） |
| 低-2 VAL-C26 と 404 ・409 の判定の順 | 採用 | 設計伝達レポート §1-3 に書いた（存在 ・版の確認より前） |
| 低-3 昇格のボタンを対象外にした判断 | 採用 | 設計伝達レポート §1-1 に書き、`DES-005` への反映を設計卓に委ねた |
| 低-4 その場の編集 ・簡易登録の経路のテスト | 採用 | `ComboEditor.m65-01-unreadable.test.tsx` に 2 件（その場の編集の PATCH ・簡易登録の POST）を足した。あわせてレビューの「不明」（数が入っている運び量のパーセント欄を「.」にする）も 1 件足した ⇒ 11 件 |
| 低-5 `ComboEditor.tsx` の Provider の中のインデント | 不採用 | 整えると約 300 行の空白だけの差分になり、本サブの変更が読めなくなる。振る舞いに影響しない |

### 9.1 取り込み後の段 (ii)（`5cc9217` の上）

取り込みで触ったのは `types.ts`（型だけ）・`dto.go`（godoc だけ）・テスト 1 本である。実行時の振る舞いの差は 0 なので、E2E 全数は §7.3 のもの（E2E のスタックは取り込みの前のビルド）を使う。Go と Vitest は全数を回し直した。

```
$ git diff --stat 260a1af HEAD -- web/src internal
 internal/api/combo/dto.go                          |  4 ++
 .../ComboEditor.m65-01-unreadable.test.tsx         | 45 +++++++++++++++++++++-
 web/src/features/combo/types.ts                    |  7 +++-
 3 files changed, 53 insertions(+), 3 deletions(-)
$ make test-go-debug > tmp/m65-c-go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" tmp/m65-c-go.txt
0
$ grep -c "^ok" tmp/m65-c-go.txt
74
$ make test-web > tmp/m65-c-web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  339 passed (339)
      Tests  4949 passed (4949)
```

破壊確認 (1) を、足したテストを含めて回し直した（`tmp/m65-break1b.txt`）:

```
EXIT=1
     × 仮登録(PATCH): ダウン時の有利に「-」だけ → 止まり、欄に理由が出る 572ms
     × 本登録(PATCH): ドライブダメージに「-」だけ → 止まる 352ms
     × 新規(POST)の本登録: ダウン時の有利の読めない中身は「必須」ではなく VAL-C27 として 1 件だけ出る 350ms
     × 運び量(マス数の欄＝MassPercentInput)の読めない中身も拾う 252ms
     × 運び量をパーセントで入れる欄(「.」だけ)も拾う 321ms
     × ★数が入っている運び量をパーセント表示で「.」だけにしても拾う(値が空へ変わる経路。レビューの不明) 298ms
     × その場の編集(PATCH): ダウン時の有利に「-」だけ → 止まる 186ms
     × 簡易登録(POST ・仮登録で始まる): ダメージに読めない中身 → 止まる 312ms
      Tests  8 failed | 3 passed (11)
```

（止める 8 件が赤、今のままの 3 件が緑。戻した後の `git status --short` に `comboEditorSaveFlow.ts` は出ない。）

### 9.2 常設の検査（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書き終えた後）

```
# 各 bash scripts/check-<名前>.sh > out 2>&1; echo EXIT=$?(リリース系 5 本を除く全数 23 本。1 本目は check-artifact-integrity.sh。結果は出力の最後の行を 110 バイトで切ったもの)
bash scripts/check-artifact-integrity.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-actions-sha-pin.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-browser-storage-keys.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-change-number-sync.sh → EXIT=0 ／ 結果: 一致
bash scripts/check-code-doc-refs.sh → EXIT=0 ／ 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 8 件。--list-allow で一覧
bash scripts/check-completion-report-md-emphasis.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-derived-docs.sh → EXIT=0 ／ *以上。本レポートは stdout 出力のみで、リポジトリ内のファイルは変更していな
bash scripts/check-doc-inventory.sh → EXIT=0 ／ 結果: 型に無いファイルなし
bash scripts/check-doc-refs.sh → EXIT=0 ／ 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
bash scripts/check-e2e-watch.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-enum-sync.sh → EXIT=0 ／ 結果: ベースラインどおり(増加なし)
bash scripts/check-followup-backlog.sh → EXIT=0 ／ 情報提供型: 未解決件数や判定不能件数では失敗させません。
bash scripts/check-go-test-count1.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-import-order.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-instruction-format.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-md-emphasis.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-migration-license.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-playbook-index.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-progress-log-index.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-public-snapshot.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-stop-discipline.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-third-party-attribution.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-ui-japanese-literals.sh → EXIT=0 ／ 結果: 違反なし
```

- 新しく作った 3 ファイル（本報告 ・レビュー報告 ・設計伝達レポート）は `bash scripts/check-md-emphasis.sh <path>...` にも渡した → 「検出: 0 行」・EXIT=0。

### 9.3 progress-log の索引行

`docs/progress/progress-log.md` の末尾へ `### M65-01: …` の索引行を追記した。

### 9.4 本節を貼った後の再実行（完了報告を入力に取る検査）

```
bash scripts/check-progress-log-index.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-completion-report-md-emphasis.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-doc-inventory.sh → EXIT=0 ／ 結果: 型に無いファイルなし
bash scripts/check-md-emphasis.sh docs/progress/M65-01-completion-report.md → EXIT=0
```
