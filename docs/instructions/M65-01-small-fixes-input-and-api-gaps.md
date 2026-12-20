# 指示書 M65-01: 小さな直し 2（数値欄の読めない中身 ・セットプレイの名前 ・コンボの上書きの setups ・訳の抜け）

| 項目 | 内容 |
|------|------|
| 文書ID | M65-01 |
| バージョン | 1.0.0 |
| 推奨モデル | 標準実装（入力の検査 ・API の契約 ・ロケール。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| Plan Mode | **必須**（API の契約の変更を含む＝`AGENTS.md` §9。§3.3 の実査結果と §9.4 の決めごとを示し、開発者の承認を得てから実装に入る。**★§9.3 の撤退条件に当たったら、Plan の段で止めて報告する**） |
| 型 | 通常（バックエンド ＋ フロント ＋ テスト）。**スキーマ変更なし ・マイグレなし ・ブラウザストレージのキーを足さない** ・**API は断る場面が 2 つ増えるだけ**（応答の形は既存の `validation_failed`） |
| CHANGE | **要る**（`DES-006` の `VAL-S06` の入口 ・新しい `VAL-C26` ・`VAL-C27` ／ `DES-002` §4.2 の `PUT /api/combos/:id` の行 ／ `DES-005` のコンボの編集画面の数値欄。**設計卓が受理の手番で起票＋同時反映する**。製造は設計伝達レポート §1 に as-built を書く） |
| 機械レビュー | 必須。チェックリスト＝`docs/instructions/reviews/M65-01-review-checklist.md` |
| 参照してよい先行資料 | `docs/progress/M57-02-completion-report.md`（`VAL-S11` をセットプレイの更新の経路へ当てた）・`docs/progress/M43-16-completion-report.md`（数値欄の手動確認）（**★他サブの指示書・チェックリストは含めない**＝D-217） |
| 並列性 | `M63-01`（一覧の表の幅）・`M54-04`（seed ・提案）・`M54-RESEARCH-03`（読むだけ）・改善レーン 束 14 と並列可。ロケールの JSON は `M63-01` と重なりうる ⇒ 後にマージする側が数え直す。**★束 14 が先に main に入っていたら、マージの前に CI の「呼ばれない検査」の段を手元で回す**（playbook §4.80 規約 3） |
| 依存 | なし |
| 想定所要時間 | 180〜300 分 |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 の 10 代目）/ 2026-11-29 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-11-29 | 初版（`D-1410`）。上位＝`M65-overview` 0.1.0。開発者の決定（2026-11-29）を §1.1 に記した |

---

## 1. 背景と目的

### 1.1 背景（設計卓が読んだ事実。2026-11-29 の HEAD。**§3.3 で確かめ直す**）

- **数値欄**（followup `combo-editor-number-badinput-saved-as-empty`）＝コンボの編集画面の数値欄は `<Input type="number">`。「-」を打てるのは **ダウン時の有利**（`blockNonNumericKeys(true)`）と **ドライブダメージ**（`blockNonNumericKeys(true, true)`）の 2 欄。欄に「-」だけが残ると、ブラウザは `value === ""`（`validity.badInput`）を渡し、`parseOptInt` ／ `parseOptFloat` が `null` を返す ⇒ **画面に「-」が見えたまま、空で保存される**。本登録はダウン時の有利が必須なので止まるが、**仮登録は止まらない**。ドライブダメージは任意なので、**どちらの保存でも黙って空になる**。
- **セットプレイの名前**（followup `setup-patch-name-only-skips-val-s06`）＝`internal/service/setup/service.go` の更新は、`ValidateSetupUpdate`（`VAL-S06` を含む）を `input.Steps != nil` のときだけ呼ぶ。名前だけの `PATCH` は `VAL-S11`（長さ）だけを通り、空の名前で保存される。**画面は常に名前 ・説明 ・ステップを一緒に送るため、画面からは起きない**（API を直に叩いたときだけ）。
- **コンボの上書きの setups**（followup `combo-put-ignores-setups` ・`put-combo-bundled-setups-ignored`）＝`PutRequest` は `CreateRequest` を埋め込み、`setups` を受け取れるが、更新のサービスは読まない（エラーにも警告にもならない）。画面の上書きは作成の本文を広げて組むが、編集の画面にはセットプレイの入力が出ないため `setups` は常に未設定。
- **訳の抜け**（followup `combo-not-in-trash-ja-message`）＝`errors.api.combo_not_in_trash` の `ja` は空で、サーバーの英語の文（`permanent delete requires the combo to be soft-deleted first`）が日本語の画面に出る。ほかの 4 言語には訳がある。
- **開発者の決定（2026-11-29）**:

| # | 問い | 決定 |
|---|---|---|
| 1 | 数値欄に数として読めない中身が残っているときの保存 | **入力の誤りで止める**（仮登録でも本登録でも保存しない。欄を赤くして理由を出す） |
| 2 | `PUT /api/combos/:id` に `setups` が付いてきたとき | **400 で断る**（黙って捨てない） |
| 3 | 名前だけの `PATCH /api/setups/:id` | **`VAL-S06` を通す** |
| 4 | `combo_not_in_trash` の `ja` | **「完全に削除できるのはゴミ箱にあるコンボだけです。」** |

### 1.2 目的（本サブで作るもの）

| # | 作るもの |
|---|---|
| 1 | **数値欄の読めない中身で保存を止める**（§4.1・新しい `VAL-C27`） |
| 2 | **名前だけの更新でも `VAL-S06`**（§4.2） |
| 3 | **コンボの上書きの `setups` を 400 で断る**（§4.3・新しい `VAL-C26`） |
| 4 | **`combo_not_in_trash` の日本語の訳**（§4.4） |

### 1.3 このサブで作らないもの（スコープ外）

- **数値欄の範囲**（最小 ・最大）**・必須の規則**の変更。**キーの制限**（`blockNonNumericKeys`）の変更。
- **コンボの編集画面にセットプレイの入力を足すこと。** `POST /api/combos` の同梱の振る舞い。
- **セットプレイの名前以外の検査**（`VAL-S06` の中身そのもの）。
- **ほかの `errors.api.*` の `ja` の空の行**（空の行の約束事は §3.3-5 で確かめ、本サブは `combo_not_in_trash` だけを埋める）。
- `modifiers.flags` ・`type` の値域（followup `modifiers-flags-type-not-validated-server-side`＝別件）。

---

## 2. 成果物

### 2.1 作成・変更するファイル（見込み）

| 面 | 見込み（**§3.3 で確かめる**） |
|---|---|
| バックエンド | `internal/service/setup/service.go`（名前だけの更新でも `VAL-S06`）・`internal/api/combo/handler.go` か `internal/service/combo/`（`PUT` の `setups` を断る）・`internal/model` の検査コード（`VAL-C26`） |
| フロント | 数値欄（`BasicInfoSection.tsx` ・`MassPercentInput.tsx` ・`numericInput.ts` ・編集の状態のフック）で読めない中身を覚える ・保存の流れ（`comboEditorSaveFlow.ts`）で止める ・欄の誤りの表示 ・ロケール 5 言語（`VAL-C27` の文 ・`combo_not_in_trash` の `ja`） |
| テスト | Go（名前だけの `PATCH` で空 ・空白は 400 ・名前が入っていれば通る ／ `PUT` に `setups` 非空は 400 ・空の配列 ・未設定は今のまま）・Vitest（数値欄の読めない中身で仮登録 ・本登録とも止まる ・空なら今のまま ・数なら今のまま ／ `combo_not_in_trash` の `ja` の文） |

### 2.2 変更しないもの（原則）

`migrations/` ／ `docs/design/` ／ `docs/handover/`（**★`followup-backlog.md` は 1 文字も編集しない**＝`D-838`）／ `go.mod` ・`web/package.json` ／ ブラウザストレージ ／ 数値欄の範囲 ・必須 ・キーの制限 ／ `POST /api/combos` の同梱 ／ 画面のセットプレイの保存の送り方。

### 2.3 例外条項

- **常設の golden**（`SUPP-001` の常設の golden の節＝**見出しを `grep` で確かめる**。2026-11-29 に §5.5.10 へ付け替えた）。コンボの編集画面 ・誤りの文面の golden に差が出るなら、§4 の差だけが出るのが正しい（どの golden が当たるかは §3.3-6 で名指しする）。

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §4 ・§5 ・§9（Plan Mode）・§10 | 規約 |
| `web/CLAUDE.md` | §1 ・§2 | フロントの規約 |
| `docs/design/06-validation.md`（`DES-006`） | §2.3（コンボの検査の表 ・`VAL-C20`〜`VAL-C25`）・セットプレイの検査の表（`VAL-S06` ・`VAL-S11`） | 今の決め ・コードの並び |
| `docs/design/02-architecture.md`（`DES-002`） | §4.2 の `PUT /api/combos/:id` の行 ・`PATCH /api/setups/:id` の行（`grep -n '/api/combos/:id' docs/design/02-architecture.md` で引く） | 契約 |
| `docs/design/05-screen-design.md`（`DES-005`） | コンボの登録 ・編集画面の基本情報（数値欄） | 欄の誤りの出し方 |
| `docs/process/rules-work-map.md` | §1.1 の製造の行 ／ §2 | 回すテストの段 |

### 3.2 参照不要

**本書と §3.1 の文書以外の指示書 ・チェックリストを参照しないこと**（**D-217**）。

### 3.3 着手前の確認（Plan Mode 必須）

1. **数値欄の全数**＝`parseOptInt` ／ `parseOptFloat` を通る欄（見込み＝ダメージ ・開始位置 ・運び ・開始時の SA ・SA の消費 ・ダウン時の有利 ・開始時のドライブ ・ドライブダメージ ・ドライブの消費）と、それぞれで「数として読めない中身」が作れるか（「-」・「1.」・ほかの経路）。**読めない中身を覚える場所**（`onChange` で `validity.badInput` を拾う 等）の案を Plan に示す（§9.4-2）。
2. **保存の流れ**＝仮登録 ・本登録 ・`PATCH` の保存 ・本登録への昇格のそれぞれで、検査（`parseComboForm`）を通る順番。止める場所を Plan に示す。
3. **`PUT` の `setups`**＝`PutRequest` の decode ・サービスへの渡し方。**断る場所**（ハンドラかサービスか）と、**画面 ・CSV ・E2E ・テストの下ごしらえが `PUT` に `setups` を付けて送っている所が 0 か**を全数で示す（1 つでも在るなら撤退条件 §9.3-2）。
4. **名前だけの `PATCH`**＝`UpdateSetup` の分岐。`VAL-S06` を名前の有無で通す形（`input.Name != nil` のとき）を Plan に示す。
5. **`ja` の空の行の約束事**＝`errors.api.*` の `ja` が空の行は、サーバーの文を出す約束事（サーバーの文が日本語だった時代の名残）か。空の行を埋めることを止める検査 ・テスト（ロケールの検査 ・`api-error-message.test.tsx`）があるか。
6. **既存のテストの前提**＝数値欄 ・保存の流れ ・セットプレイの更新 ・コンボの上書き ・完全削除の誤りを見るテスト ・E2E ・常設の golden を名指しする（`E-931` ・`E-933`）。段 (i) の spec は `e2e-specs-for-files.sh <触るファイル>` で引く。
7. **段 (ii) の基準値。** **★基準値は編集を始める前に取り終える**（`E-934` ・`E-939`）。全数の E2E は単独で、時間の上限を長くとる（`E-976` ・`E-990`）。

---

## 4. 詳細仕様

### 4.1 数値欄の読めない中身で保存を止める（§1.2-1・`VAL-C27`）

- **対象**＝§3.3-1 で数えた数値欄すべて（「-」を打てる 2 欄に限らない）。
- **数として読めない中身が残っている欄**が 1 つでも在るなら、**仮登録 ・本登録 ・`PATCH` の保存とも保存しない**（要求を送らない）。その欄を誤りの色にし、欄の近くに理由を出す。保存のボタンの近くの誤りの一覧（今の形が在るならそれ）にも並べる。
- **空の欄 ・数の欄は今のまま**（空は任意の欄なら空で保存 ・本登録の必須は今の規則）。
- **フロントだけの検査**（サーバーは数か `null` しか受け取らないため）。コードは **`VAL-C27`**（設計卓が予約した。`DES-006` には受理の手番で足す）。
- **文面**は §9.4-1。ロケールは 5 言語（`scripts/locale-merge.mjs`）。

### 4.2 名前だけの更新でも `VAL-S06`（§1.2-2）

- `PATCH /api/setups/:id` で `steps` を送らず `name` を送ったとき、`name` が空 ・空白だけなら **400 `validation_failed`・field `name`・`VAL-S06`**（ステップを送ったときと同じ形）。
- `name` を送らないとき（未設定）は今のまま。`steps` を送ったときは今のまま。

### 4.3 コンボの上書きの `setups` を 400 で断る（§1.2-3・`VAL-C26`）

- `PUT /api/combos/:id` の本文の `setups` が **空でない配列**なら **400 `validation_failed`・field `setups`・`VAL-C26`**。何も保存しない（版も進めない）。
- **未設定 ・`null` ・空の配列は今のまま**（画面の上書きは未設定を送る）。
- 文面（サーバー）＝英語の短い文（ほかの `validation_failed` の文と同じ書き方）。画面には届かない経路なので、ロケールの訳は足さない（足すなら 5 言語＝§9.4-3）。

### 4.4 `combo_not_in_trash` の日本語の訳（§1.2-4）

- `web/src/locales/ja.json` の `errors.api.combo_not_in_trash` を **「完全に削除できるのはゴミ箱にあるコンボだけです。」**。ほかの 4 言語 ・サーバーの文は変えない。

### 4.5 破壊確認

- (1) §4.1 の止める処理を一時的に外すと、「「-」だけの欄で仮登録が止まる」のテストが赤になり、**空の欄 ・数の欄のテストは緑のまま**であることを示す（`E-950`）。
- (2) §4.2 の名前の検査を一時的に外すと、名前だけの `PATCH` の Go のテストが赤になる。
- (3) §4.3 の断る処理を一時的に外すと、`setups` 非空の Go のテストが赤になり、**未設定 ・空の配列のテストは緑のまま**。
- **必ず戻し、`git status --short` を貼る。**

---

## 5. テスト要件

| 対象 | テスト |
|---|---|
| Go | §4.2（空 ・空白 ・名前あり ・名前なし ・ステップあり）・§4.3（`setups` 非空 ・空の配列 ・未設定 ・`null`。400 のとき行も版も変わらない）。ハンドラは `httptest` で正常系 ＋ 400 |
| Vitest | §4.1（「-」だけの欄で仮登録 ・本登録 ・`PATCH` の保存が止まり要求が飛ばない ・欄に理由が出る ・空 ／ 数の欄は今のまま ・直すと保存できる）・§4.4（`combo_not_in_trash` の `ja` の文） |
| E2E | 要らない見込み（§3.3-6 で名指しした spec を段 (i) で回す＝`E-957` ・`E-962`）。足すなら幅 1280 ・390 で「-」だけの欄 → 仮登録 → 止まる |
| 常設の golden | §2.3 のとおり |
| 全数 | **段 (ii)**（Go の全数 ・debug タグ ・Vitest ・E2E） |

---

## 6. レビュー観点（別ファイル参照）

機械レビューは `docs/instructions/reviews/M65-01-review-checklist.md` に従う。

---

## 7. 完了条件（Definition of Done）

### 7.1 機能要件

1. **§1.2-1〜4。** 開発者の決定（§1.1）のとおり。
2. **スキーマ ・ブラウザストレージ ・数値欄の範囲 ・必須 ・キーの制限 ・`POST /api/combos` の同梱 ・画面のセットプレイの保存の送り方を変えていない。**
3. **§4.5 の破壊確認がある。**
4. **開発者の手動確認**＝(a) コンボの編集画面でダウン時の有利に「-」だけを残して仮登録 → 止まり、欄に理由が出る ／ (b) ドライブダメージに「-」だけを残して本登録 → 止まる ／ (c) 「-」を消して空にすると今のとおり保存できる ／ (d) スマホ幅。結果を完了報告に書く（撮影を添える。置き場は `docs/progress/M65-01-shots/`）。§4.2 ・§4.3 ・§4.4 は画面から届かないので、Go ・Vitest のテストを代わりにする。

### 7.2 自己テスト結果（製造担当の責任範囲）

**段 (ii)**。**★テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る**（`E-125`）。**貼って実行するコマンドは表ではなくコードブロックへ**（`E-126`）。**`go test` は `-count=1` を付ける。** E2E の絞り込みは `make e2e-only P=<パターン>`（複数は空白で区切る＝`E-937`）。

### 7.3 品質チェック

- `AGENTS.md` §4 ・§5 ・§10。`bash scripts/check-import-order.sh` ・`bash scripts/check-browser-storage-keys.sh` ・`bash scripts/check-ui-japanese-literals.sh` ・`bash scripts/check-code-doc-refs.sh` ・`bash scripts/check-enum-sync.sh` ・`bash scripts/check-e2e-watch.sh` が緑。文言を足すならロケールは 5 言語（`scripts/locale-merge.mjs`）。検査コードを定数にするなら、フロントとの同期（`AGENTS.md` §4）。

### 7.4 ドキュメント

- **`docs/progress/progress-log.md` への追記**（`AGENTS.md` §8）。
- **本サブで `docs/progress/` へ新規に作った報告書を `bash scripts/check-md-emphasis.sh <path>...` へ渡す**（`D-761`）。
- **設計伝達レポート**（`/design_handover_report`）を作る。**★§1 に＝数値欄の対象の全数 ・止める場所 ・誤りの出し方 ・`VAL-C27` の文 ／ `VAL-S06` の入口 ／ `VAL-C26` の入口 ・文 ／ `ja` の空の行の約束事（§3.3-5 の結果）。§6 に CHANGE の原稿**（`DES-006` ・`DES-002` §4.2 ・`DES-005`）。
- **`docs-map.md` は再生成しない**（設計卓が行う＝`D-979`）。

### 7.5 完了報告

`docs/progress/M65-01-completion-report.md`。**Plan の承認（§9.4）を引用する。**

---

## 8. 参照ドキュメント

| 文書（実パス） | 節 | 用途 |
|------|-----|------|
| `AGENTS.md` | §4 ・§5 ・§9 ・§10 | 規約 |
| `docs/design/06-validation.md` | §2.3 ・セットプレイの検査の表 | 検査 |
| `docs/design/02-architecture.md` | §4.2 の `PUT /api/combos/:id` ・`PATCH /api/setups/:id` の行 | 契約 |
| `docs/design/05-screen-design.md` | コンボの登録 ・編集画面の基本情報 | 画面 |

---

## 9. 注意事項・判断に迷ったら

### 9.1 推測で進めてはいけない事項

- **スキーマ ・ブラウザストレージのキーを足すこと。**
- **数値欄の範囲 ・必須 ・キーの制限を変えること。**
- **`POST /api/combos` の同梱の振る舞いを変えること。**
- **`VAL-C26` ・`VAL-C27` 以外の番号を使うこと**（番号は設計卓が予約した）。

### 9.2 推測で進めてよい事項（その旨を明示）

- **部品 ・フック ・テストの名前。** 断る場所（ハンドラかサービスか）。**★「推測」と書く。**

### 9.3 不明事項発見時の対応 ・撤退条件

**原則は「進めて報告する」**（`roles-and-routing` 共通原則 1）。

**★撤退条件**（Plan の段で当たったら、実装に入らずに報告して止める）：

1. **数として読めない中身を、欄の部品を作り直さずには拾えない**（`validity.badInput` を拾う口が無く、数値欄の部品の口を変えると一覧のインライン編集 ・簡易登録の数値欄も変わる）。⇒ 案を Plan に並べる。
2. **画面 ・CSV ・E2E ・テストの下ごしらえのどこかが、`PUT /api/combos/:id` に空でない `setups` を付けて送っている**（§3.3-3）。⇒ 400 にすると壊れる所を Plan に並べる。
3. **`errors.api.*` の `ja` の空の行を埋めると、検査 ・テストの約束事が崩れる**（§3.3-5）。⇒ 案を Plan に並べる。

### 9.4 Plan で開発者が決めること

| # | 決めること | 設計卓の推し（**推し。ただし指定ではない**） |
|---|---|---|
| 1 | 数値欄の誤りの文面（`VAL-C27`） | 「数として読めません。数を入れるか、空にしてください。」 |
| 2 | 読めない中身を拾う場所 | 欄の `onChange` で `validity.badInput` を拾い、編集の状態に「読めない欄」を持つ（保存の検査がそれを見る） |
| 3 | `VAL-C26` の文に訳を足すか | 足さない（画面から届かない。サーバーの英語の文のまま） |

---

## 10. 完了後の次ステップ

- **設計卓が受理し、CHANGE を起票＋同時反映する**（`DES-006` の `VAL-S06` ・`VAL-C26` ・`VAL-C27` ／ `DES-002` §4.2 ／ `DES-005`）。followup `combo-editor-number-badinput-saved-as-empty` ・`setup-patch-name-only-skips-val-s06` ・`combo-put-ignores-setups` ・`put-combo-bundled-setups-ignored` ・`combo-not-in-trash-ja-message` を閉じる。
- **`M65` のクローズ**（`M65-overview` の完了の観点）。

---

## 11. 開発者への確認事項

§9.4 の 3 点（Plan の段）。§9.3 の撤退条件に当たったときの判断。

---

*以上、M65-01 製造指示書 v1.0.0。配置 `docs/instructions/M65-01-small-fixes-input-and-api-gaps.md`。数値欄の読めない中身 ・セットプレイの名前 ・コンボの上書きの setups ・訳の抜け。*
