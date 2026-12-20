# 設計伝達レポート（例外レポート）: M65-01 小さな直し 2（数値欄の読めない中身 ・セットプレイの名前 ・コンボの上書きの setups ・訳の抜け）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-11-29（実装直後のセッション内で作成） |
| 指示書 | `docs/instructions/M65-01-small-fixes-input-and-api-gaps.md` v1.0.0 |
| 実装コミット | ブランチ `claude/confident-volta-jci8rp`（起点 `2cd1a80`）。push 済み |
| 関連 | 完了報告 `docs/progress/M65-01-completion-report.md` ／ レビュー `docs/progress/m65-01-review.md` |
| レビューの集計 | 高 0 ／ 中 2 ／ 低 5 ＝ 全 7 件・採用 6 ／ 不採用 1（低）・「高」の不採用 0 件・再レビュー往復 0 回（上限 2） |

本書は ①製造が独自に確定した実装仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。**最重要は §1-1（数値欄の対象 ・止める場所 ・出し方 ・文）と §2-1（VAL-C26 のサーバーの文を、指示書の「英語」ではなく日本語にした）。** §2-1 は受理か却下の裁定が要る。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 `VAL-C27` 数値欄の読めない中身 ⇒ `DES-006` §2.1 ・§2.2 ・§10 ／ `DES-005` のコンボの登録 ・編集画面の基本情報へ

| 項目 | as-built |
|---|---|
| **対象の全数** | `parseOptInt` ／ `parseOptFloat` を通る **9 欄**＝ダメージ ・有利フレーム（ダウン時の有利）・開始時のドライブ ・開始時の SA ・始動位置のマス数 ・運び量のマス数 ・ドライブダメージ ・SA の消費 ・ドライブの消費。キーで作れるのは「-」を打てる 2 欄と、小数を打てる欄の「.」。残る欄も貼り付けで作れるので全数を対象にした |
| **対象外** | キャラ固有状態の整数欄（`parseOptInt` を通らない）。**本登録への昇格のボタン**（`PromoteToFinalButton`。`{version, isDraft:false}` だけを送り、フォームの値を運ばない。読めない中身があっても送るのは保存済みの値）＝レビュー 低-3。`DES-005` へ書くかは設計卓に委ねる |
| **拾う口** | 欄の `onInput`（ネイティブの input イベント）で `validity.badInput` を読む。**`onChange` では拾えない**——React の onChange は値が変わらないと発火せず、空の欄に「-」を打っても値は `""` のまま。`MassPercentInput`（始動位置 ・運び量）は props を変えず、包む要素で泡立つ input イベントを拾う（同部品の props は破壊確認のテストが完全一致で固定している＝`D-731`） |
| **覚える場所** | 編集画面の状態（値〔`basic`〕とは別の集合）。ブラウザストレージは使わない。値が外から入ったとき（区分のボタン ・離れたときの補完）・欄が消えたときは覚えを消す |
| **止める場所** | 保存の流れの入口（`comboEditorSaveFlow.ts` の `onSave`。`parseComboForm` の直後、要求を組む前）。**仮登録 ・本登録 ・PATCH ・PUT ・POST（新規 ・コピー ・簡易登録）・一覧のその場の編集**がすべてここを通る。物理コントローラのショートカットも同じ関数 |
| **誤りの出し方** | (1) 欄の下に赤い 1 行（文）・入力に `aria-invalid` と赤枠（`MassPercentInput` は包む枠）。**入力した時点で出る**（`DES-006` §10 の即時フィードバック）／ (2) 保存を押すと、保存の行の上の誤りの一覧（`ValidationDisplay`）に欄ごとに 1 件（コード `VAL-C27` ・欄名 ・文）／ (3) トースト「入力内容に誤りがあります。」（既存の文）／ (4) タブの見出しの件数 |
| **zod との重なり** | 同じ欄の zod の誤り（本登録の必須 ・範囲）は落とす（欄は空に見えるだけで、直すべきは読めない中身）。ほかの欄の zod の誤りは一緒に出す |
| **issue の形** | `{code: "VAL-C27", severity: "error", field: <本文の欄名>, message}`。`field` は `startPositionMass` ・`carryDistanceMass` 等の本文の欄名（欄名の表示 ・タブの振り分けが同じ値を見る） |
| **文（`errors.val.VAL-C27`・5 言語）** | ja「**数値ではありません**」（開発者の決定。設計卓の推し「数として読めません。数を入れるか、空にしてください。」とは違う）／ en「Not a number」／ ko「숫자가 아닙니다」／ zh-Hans「不是数字」／ zh-Hant「不是數字」。**ja も空にしない**（サーバーの文が無い。`errors.unreachable` と同じ例外＝`DES-006` §11.3 の「空文字を持つのは ja だけ」の例外として書き足しが要る） |
| **定数** | `web/src/constants/api-error.ts` の `VAL_C27_UNREADABLE_NUMBER`。サーバーには無い |
| **振る舞いが変わる面** | コンボの登録 ・編集の専用画面、一覧のその場の編集、簡易登録（どれも同じ `ComboEditor`）。空の欄 ・数の欄は今のまま |

### 1-2 `VAL-S06` の入口 ⇒ `DES-006` §3 の `VAL-S06` ・`VAL-S11` の行へ

- `PATCH /api/setups/:id` で**レシピを送らない更新**（名前 ・説明だけ）でも、`name` が空 ・空白だけなら 400 `validation_failed` ・field `name` ・`VAL-S06`（文「セットプレイ名は必須です」。レシピを送ったときと同じ）。
- 判定は 1 本（`ValidateSetupUpdateName`）で、レシピを送る経路と送らない経路の両方から呼ぶ。`name` を送らない更新は今のまま。
- **`DES-006` の `VAL-S11` の行の注記「`VAL-S06` は今もこの経路で効かない＝followup `setup-patch-name-only-skips-val-s06`」は失効する。** CHANGE で直すこと。

### 1-3 `VAL-C26` コンボの上書きの setups ⇒ `DES-006` §2.1（新しい行）・`DES-002` §4.2 の `PUT /api/combos/:id` の行へ

| 項目 | as-built |
|---|---|
| 入口 | `PUT /api/combos/:id`（`UpdateWithKeyChange`）だけ |
| 条件 | 本文の `setups` が**空でない配列**。未設定 ・`null`（decode で nil）・`[]` は今のまま |
| 応答 | 400 `validation_failed` ・`issues[]` に 1 件（`code: "VAL-C26"` ・`field: "setups"` ・ERROR） |
| 何も書かない | トランザクションを開く前に返す。旧行の版 ・`deleted_at` は不変、後継は作られない |
| **判定の順（レビュー 低-2）** | **存在の確認 ・版の確認より前に走る。** ⇒ 存在しない id ・古い版に `setups` を付けると、404 ・409 ではなく 400 が返る。`DES-002` §4.2 に順を書くか（書くならこの順で）は設計卓が決める |
| 文 | 「コンボの上書き(PUT)では setups を受け付けません。セットプレイは POST /api/combos/:id/setups で登録してください」（**日本語**＝§2-1） |
| 訳 | 足していない（§9.4-3 の決定。画面からは届かない） |
| 型 | フロントの `PutComboRequest` は `Omit<CreateComboRequest, "setups">` にした（送ろうとすると型検査で止まる＝レビュー 低-1）。Go の `PutRequest` の godoc に VAL-C26 を書いた |

### 1-4 `ja` の空の行の約束事（§3.3-5 の結果）⇒ `DES-006` §11.3 は不変でよい

- 空＝「訳文が無い」＝サーバーの文をそのまま出す（D-1231）。空を**要求する**テストは 12 コードだけで、`combo_not_in_trash` は入っていなかった。`locales.test.ts` が空を禁じるのは `zh-Hans` ・`zh-Hant` ・`ko` だけ。⇒ `combo_not_in_trash` の `ja` を「完全に削除できるのはゴミ箱にあるコンボだけです。」にした。約束事は崩れていない。
- ほかの `errors.api.*` の `ja` の空の行（15 件＝`internal_error` ・`not_found` ・`invalid_id` ほか）は今のまま（指示書 §1.3）。

---

## §2 契約・設計に反する独自判断

### 2-1 `VAL-C26` のサーバーの文を日本語にした（指示書 §4.3 は「英語の短い文」）

- 指示書 §4.3 は「英語の短い文（ほかの `validation_failed` の文と同じ書き方）」と書いていた。実査では、**ほかの `validation_failed` の文はすべて日本語**である（例 `セットプレイ名は必須です` ・`character_id=%d のキャラクターが存在しません`。`ja` はサーバーの文をそのまま出す約束＝D-1231）。2 つの記述が食い違うため、Plan の段で開発者に問うた。
- **開発者の決定（2026-11-29）＝「日本語（推奨）」。** ⇒ 周りの文に揃えた。
- 裁定が要る：受理なら `DES-006` の `VAL-C26` の行に日本語の文を書く。却下なら英語へ直す 1 行の変更（`internal/service/validation/combo.go` の `MessageC26PutSetupsNotAccepted`）。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点（2026-11-29・Plan の問い。選択式で問うた）

| # | 問い | 開発者の回答 | 設計卓の推し |
|---|---|---|---|
| §9.4-1 | `VAL-C27` の文面 | 「数値ではありません」（自分で書いた文） | 「数として読めません。数を入れるか、空にしてください。」（**違う**） |
| §9.4-2 | 拾う場所 | onInput ＋ 状態（推奨） | 欄の onChange で `validity.badInput`（考えは同じ。口は onInput＝§1-1） |
| §9.4-3 | `VAL-C26` の訳 | 足さない（推奨） | 足さない |
| 追加 | `VAL-C26` のサーバーの文の言語 | 日本語（推奨） | （指示書は英語）＝§2-1 |

### 3-2 推測で進めた点（指示書 §9.2）

- **`VAL-C26` を断る場所＝サービス。** 既存の 400 `validation_failed` はすべてサービスの結果から作られ、サービスのテストで「行も版も変わらない」を実 DB で見られる。
- **`MassPercentInput` に口を足さない。** 包む要素で input イベントを拾う（§1-1）。
- **欄の近くの文の `data-testid` は `combo-editor-field-error-<fieldKey>`**（`Field` の `fieldKey`。始動位置は `position`、運び量は `carryDistance`）。
- **`check-code-doc-refs.sh` の ALLOW 表に `VAL-C26` ・`VAL-C27` の 2 行を足した**（§4-2）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 観察: 着手前から赤い E2E（既知の件。新しい §J は要らない）

- `web/e2e/m56-05-inline-edit-compact.spec.ts:198`（幅 1280「セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる」）が、着手基点 `2cd1a80` の基準値ですでに赤い（「一覧(閉じた)」が 45px はみ出す。再試行でも同じ）。段 (i) ・段 (ii) でも同じ 45px で落ちた。本サブは一覧の表 ・共有の表の部品に触れていない。
- `M64-01` の設計伝達レポート §4-1 と同じ件（改善レーン 束 12 が判断を待っている）。⇒ 本サブの観測（`2cd1a80` で 45px）だけを足す。

### 4-2 `check-code-doc-refs.sh` の ALLOW の 2 行を消す（受理の手番で）

- `VAL-C26` ・`VAL-C27` は `DES-006` にまだ行が無いので、同検査は「指す先が無い」で赤になる。⇒ ALLOW 表に 2 行を足した（理由に「DES-006 に足したらこの行を消す」）。
- **`DES-006` に両行を足す CHANGE と同じ手番で、ALLOW の 2 行を消すこと。** 消し忘れると、両番号を別の場所で誤って引いても検出されない。

### 4-3 開発者の手動確認（指示書 §7.1-4 (a)〜(d)）

- 【2026-11-30 開発者の確認】**(a)〜(d) すべて OK**（任意の項目を含む。結果は完了報告 §6）。
- 製造の代わりは、実物の Chromium で回す E2E（`web/e2e/m65-01-unreadable-number.spec.ts`。幅 1280 ・390）と撮影 4 枚（`docs/progress/M65-01-shots/`）。

### 4-4 E2E の母集団

- 新しい spec は `dee_jay` に本登録を 2 本作る（幅ごとに始動位置を変えて、互いに重複〔`VAL-C02`〕しないようにした）。`dee_jay` は `M64-01` の spec がゴミ箱の仮登録だけに使う。後片付けで完全削除するまでの間、2 本が一時的に `dee_jay` のゴミ箱に入るが、`M64-01` の spec は自分の id の集合で判定するので影響しない。

### 4-5 閉じてよい followup

- `combo-editor-number-badinput-saved-as-empty` ・`setup-patch-name-only-skips-val-s06` ・`combo-put-ignores-setups` ・`put-combo-bundled-setups-ignored` ・`combo-not-in-trash-ja-message`。いずれも本サブの範囲で解消した。開発者の手動確認（4-3）は済んだので、受理の手番で 5 件とも閉じてよい。

### 4-6 不採用にしたレビュー指摘（低 1 件）

- 低-5（`ComboEditor.tsx` の Provider の中のインデントを整える）。整えると約 300 行の空白だけの差分になり、本サブの実際の変更が読めなくなる。⇒ 不採用。次に同ファイルを広く直すサブで整えるのがよい（§J の原稿は不要＝振る舞いに影響しない）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 2cd1a80 -- migrations/ docs/design/ docs/handover/followup-backlog.md go.mod go.sum web/package.json` は空。
- 数値欄の範囲（`min` ・`max` ・`clampNumericString`）・必須（`REQUIRED_PUBLISHED_COMBO_FIELDS`）・キーの制限（`blockNonNumericKeys`）は差 0。
- `POST /api/combos` の同梱（`Create` の `input.Setups`）は差 0。`MassPercentInput.tsx` は差 0。
- ブラウザストレージの台帳（`web/CLAUDE.md` §1）は差 0（`check-browser-storage-keys.sh` 違反なし）。
- 常設の golden（`ComboEditor` ・`ComboEditorBasicFields` ほか）は差 0（作り直していない）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-006` §2.1: 新しい行 `VAL-C26`（§1-3。入口 ・条件 ・応答 ・判定の順 ・文〔§2-1 の裁定に従う〕）。
- [ ] `DES-006` §2.1（または §10）: 新しい行 `VAL-C27`（§1-1。フロントだけの検査 ・9 欄 ・止める場所 ・出し方 ・昇格のボタンは対象外）。§2.2（仮登録）にも「`VAL-C27` は仮登録にも当てる」を足す。
- [ ] `DES-006` §3: `VAL-S06` の入口に「レシピを送らない `PATCH /api/setups/:id`」を足す。`VAL-S11` の行の注記「`VAL-S06` は今もこの経路で効かない」を失効させる（§1-2）。
- [ ] `DES-006` §11.3: `errors.val.VAL-C27` は `ja` も空でない（サーバーの文が無い例外）。`errors.api.combo_not_in_trash` の `ja` に訳文。
- [ ] `DES-002` §4.2: `PUT /api/combos/:id` の行に「空でない `setups` は 400 `VAL-C26`」（判定の順を書くかは §1-3）。
- [ ] `DES-005` のコンボの登録 ・編集画面の基本情報（数値欄）: 読めない中身の欄の誤りの出し方（§1-1 の「誤りの出し方」）。
- [ ] `scripts/check-code-doc-refs.sh` の ALLOW の 2 行を消す（§4-2）。
- [ ] followup 5 件を閉じる（§4-5）。
- 番号は起票時に registry で採番する。マイグレは使っていない。

---

## §7 教訓（retrospective 行き）

- **`<input type="number">` の読めない中身は、React の `onChange` では拾えない。** 空の欄に「-」を打っても値は `""` のままで、React は値が変わらない change を落とす。⇒ `onInput`（ネイティブの input イベント）で `validity.badInput` を読む。jsdom の `validity.badInput` は常に偽なので、テストは `validity` を差し替えて input イベントを起こし、実物のブラウザは E2E で確かめる（2 層）。
- **E2E で本登録へ上げる spec は、重複（`VAL-C02`）の母集団をほかの spec ・同じ spec の別の幅と分ける。** 幅 1280 と 390 で同じキャラ ・レシピ ・状況の行を本登録へ上げたところ、後に走った幅が重複のダイアログで止まった（初回の実行で幅 390 が赤、再試行で緑＝揺らぎに見える）。⇒ 幅ごとに始動位置を変え、ほかの spec が本登録を作らないキャラを使った。「揺らいだら再試行で済ませず、失敗時の画面のスナップショットを読む」で原因が分かった。
- **指示書の 1 文の中で 2 つの指定がぶつかることがある**（「英語の短い文」と「ほかの文と同じ書き方」）。§3.3 の着手前の確認で、周りの文を実際に読んで拾えた。⇒ Plan の問いへ回した。
