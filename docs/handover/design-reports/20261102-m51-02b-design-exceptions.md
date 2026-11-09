# 設計伝達レポート（例外レポート） — `M51-02b`（日本語のハードコードを直す②＝確定反撃 ・取込 ・書き出し）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-02。`/ipf M51-02b` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M51-02b-hardcode-punish-intake-export.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m51-02b`**（push 済み）。着手基点 `15d52a5`。全 16 コミット。実装 ・テスト ・取り込みは `e63eaa9` 〜 `fb9b26f`（ほかは報告 ・記録のコミット。最新 `3437633`） |
| 関連 | 完了報告 `docs/progress/M51-02b-completion-report.md` ／ レビュー `docs/progress/m51-02b-review.md` |
| レビュー集計 | **高 3 / 中 6 / 低 4 ＝ 全 13 件（低-4 は質問）。採用 7 ・一部採用 2（中-1 ・中-3）・不採用 3（低-1〜3。申し送り）・回答 1（低-4）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）** |
| CHANGE / マイグレ / 依存 | CHANGE 要（原稿は §6）／ マイグレ 0 ／ 新規依存 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` の差分 0 |
| Plan の承認 | 2026-11-02（対話）。§9.4-1 **プロンプトは日本語のまま** ／ §9.4-2 **書き出す時点の画面の言語** ／ エラー **(A) 本文を読んでサーバの文面** ／ §4.1 **提示の表のとおり** |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **最重要は §1-2（書き出しの (a) ・(b) と境界の as-built）・§2-1（失敗の表示の日本語の見え方が変わった）・§2-2（flag のキャラ固有状態の名前が 02c の画面でも言語に従う）。**
- **§2 の項目は 2 件**（裁定を要する）。
- **開発者の手動確認（§7.1-4）は済み**（2026-11-02。「問題なし」。§4-1）。
- **開発者の構想（§4-2）**: 英語の技名を作り、プロンプトは英語に固定して、結果の言語を設定に従わせる形。**今の手番ではない。触れておく程度でよい**とのこと。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 振り分けと床（§4.1 ・§4.7）

- 本サブ＝確定反撃 2 画面（`PunishSearchPage` ・`PunishListPage` ・`PunishTree` ・`PunishList` ・`HiddenItemsPanel` ・`PunishAttributionBadge` ・`materializeError`）・`constants/punish.ts`（**エディタ**〔`ComboEditor`〕にも届く。呼び出し側も直した）・取込（`ComboImportPage` ・`ImportCommitConfirmDialog` ・`setup-parent-outcome` ・`usePreviewNames`）・他から引っ越し（`IntakeHelperPage` ・`intake/review` ・`intake/prompt`）・書き出し（`combo-io` の `export-items` ・`export-model` ・`clipboard` ・`ComboExportDocument` ・`run-export` ・`ExportDialog` ・`export-image/*`）。着手前 443 行。表は完了報告 §2.1。
- **書き出しダイアログ（`ExportDialog`）は `combo-io` に在るので本サブ**（開くのはコンボ一覧 ・マイコンボ）。
- **床 470 → 27**（−443）。**印の床 28 → 43**（＋15＝書き出しの開発用の `throw` 8 ・プロンプトの 1 行の文 5 ・見本の技名 2）。**残りの 27 行はすべて `02c` のファイル**（`Header.tsx` 13 ・`features/combo/schema.ts` 6 ・`ComboDetailPage.tsx` 1 ・一覧 ・詳細 ・ゴミ箱 ・比較の部品 7 本 各 1）。
- `ja.json` に **276 キー**（`punish` 125 ・`intake` 66 ・`importCsv` 58 ・`exportDoc` 24 ・`errors.api` 3）。**既存キーの値の変更 0**。

### §1-2 書き出し（§9.4-2 (a)）と i18n の境界の as-built

| 面 | 人が読む文言＝**書き出す時点の画面の言語** | 機械が読む値＝**言語で変えない** |
|---|---|---|
| CSV（zip） | なし | 全体（サーバが生成し、フロントは言語を送らない。`web/src/features/combo-io/api.test.tsx` が ja ・en の要求の一致を見る） |
| PDF ・PNG | 項目名 ・タイトルの「(下書き)」・キャラ名（en は `name_en`）・範囲ラベル ・ページ番号 ・注記 ・空のときの文 ・状況 ・ゲージ ・起き攻め ・キャラ固有状態の語 | なし |
| クリップボード（TSV ・HTML） | 見出し ・項目名 ・上と同じ値の語 | なし |
| 書き出しダイアログ | 項目のチェックボックス ・形式の区切り | なし |

- データの名前（技の表記 ・タグ名 ・メモ ・セットプレイ名）は訳さない。
- 実装＝`buildComboFields(combo, characters, selected, t, lang)` ・`buildComboHeader(…, t, lang)` ・`buildClipboard{Html,Text}(…, t, lang)`（`t` ・`lang` は必須）。`ComboExportDocument` は `useTranslation()` で、画面外の別 root に描画しても i18next の既定のインスタンスから同じ言語が届く。
- ⇒ **`DES-005` §5.13** の「i18n サーフェスの境界」（1527〜1529 行付近）のエクスポートの部分と、1588 行付近の「エクスポート文書内のラベルは固定 ja」を、上の表の形（人が読む文言は書き出す時点の画面の言語 ・CSV は言語で変えない）へ改めてほしい。**02a の注記も失効した**（1527 行の「エクスポート〔§5.13〕・他から引っ越し ・取込の『固定 ja』は `M51-02b` まで残る」）。

### §1-3 他から引っ越し（§9.4-1 (b)）と取込の as-built

- **外部の AI へのプロンプトは日本語のまま。** 本文は 1 文字も変えずに `web/src/features/intake/prompt-body.ja.txt` へ移し、`?raw` で読む（テンプレートリテラルの中には印を置けないため）。プロンプトの中の 1 行の文 5 本には印 `i18n-allow: 外部AIへのプロンプト` を付けた。カテゴリ名は `MOVE_CATEGORY_LABEL_JA`、キャラ名は `nameJa` のまま（`prompt.test.ts` が全文を 3 通りで固定する）。
- **画面の「取り込める例」（AI の出力の見本 ・例の 2 本 ・注記の技名）も日本語のまま**（日本語のプロンプトの出力の見本だから）。`example-*.ja.txt` ・`examples.ts` に置き、`data-i18n-data="intake-example"` の要素に入れた。周りの案内文と「メモの書き方のコツ」は訳した。
- 取込（CSV）の画面 ・確認ダイアログ ・結果の表は翻訳キー経由。照合（技名 ・表記）はサーバの処理で、フロントは貼り付けた文をそのまま送る（英語でも同じ。`IntakeHelperPage.test.tsx`）。
- ⇒ **`DES-005` §5.19 の「i18n キーは追加しない（import/export 系の固定 ja 流儀）」（2017 行付近）とその帰結の 2 行**（「本画面の表示語の正本はコード ・`ja.json` に本画面のキーは 0 件」「改名するときは `ja.json` を探さない」）は失効した。**いまの正本は `ja.json` の `intake.*`**（`h1` ＝`intake.title`）。ナビの語は今も `components/Header.tsx` の `NAV_LINKS`（02c の範囲）。**§5.14 取込（CSV）の画面の語は `importCsv.*`**。プロンプト本文と見本だけが日本語のまま `.txt` に在る、と改めてほしい。

### §1-4 エラーの訳文の経路（§3.3-6）

- 共通関数 **`apiErrorReason(err, t?)`**（`web/src/lib/api-error-message.ts`）＝本文の JSON から `code` ・`message` を取り、`translateApiErrorCode` を通す（JSON でなければ元の message）。前置きはキー（`{{reason}}` で差し込む）。
- 本サブの経路のコードと en の訳文（すべて在る）:

| 経路 | コード（handler） | en の訳文 |
|---|---|---|
| 確定反撃（`internal/api/punish`） | `internal_error` ・`invalid_body` ・`invalid_character_id` ・`invalid_guard_type` ・`invalid_id` ・`invalid_verdict` ・`not_found` ・検証の `VAL-*`（materialize ・採用） | 在る（**`invalid_body` ・`invalid_guard_type` ・`invalid_verdict` は本サブで足した**。ja は空文字＝サーバの文面） |
| 他から引っ越し（`internal/api/intake`） | `empty_combos` ・`empty_steps` ・`internal_error` ・`invalid_character_code` ・`invalid_request` ・`unresolved_step` | 在る |
| 取込（`internal/api/comboio`） | `invalid_request`（`badRequest`）・利用者の検査（`mw.RespondUserError`） | 在る |

- ⇒ `DES-006` §11.3 の「適用してある画面の経路」に「確定反撃 ・取込 ・他から引っ越しの失敗の表示（`apiErrorReason`・M51-02b）」を足してほしい。

### §1-5 キャラ名 ・キャラ固有状態の名前

- 書き出し ・取込のプレビュー ・確定反撃の相手キャラ名は `characterDisplayName(c, lang)`（`name_en`、空なら `name_ja`）。
- **flag 型のキャラ固有状態の名前**（`resolveCustomStatesForDisplay`）も `customStateName(def, locale)` に従う（§2-2）。

---

## §2 契約・設計に反する独自判断

### §2-1 失敗の表示の日本語の見え方が変わった（開発者が Plan で (A) を選んだ）

- **何に反しうるか**: 指示書 §4.2 ・§9.1「`ja` の文言を変えない」。
- **実装**: 確定反撃（採用の解除 ・非表示 ・隠したものの解除 ・走査 ・取得）・取込（プレビュー ・実行）・他から引っ越し（照合 ・CSV 生成）の失敗の表示は、着手前は**生の `HTTP 400: {"error":{…}}`** を出していた。いまは `apiErrorReason` でサーバの文面を出す（前置きは不変）。
- **なぜ**: 開発者が Plan で (A) を選んだ（02a §2-1 と同じ型）。
- **裁定してほしいこと**: 受理するか（開発者の選択の記録として）。

### §2-2 flag 型のキャラ固有状態の名前が、02c の画面（詳細 ・比較）でも言語に従うようになった

- **何に反しうるか**: 指示書 §1.3（詳細 ・比較は `02c` の範囲）。
- **実装**: `web/src/features/combo/customStates.ts` の `resolveCustomStatesForDisplay` の flag の行のラベルを `def.name_ja ?? def.code` から `customStateName(def, locale)` へ。**ja の結果は同じ**（`customStateName(def, "ja")` ＝ `name_ja ?? code`）。en では `name_en`（無ければ `name_ja`）。テスト＝`customStates.test.ts` の「M51-02b: flag の名前は…」・`export-model.test.ts` の「flag のキャラ固有状態も…」。
- **なぜ**: 書き出し（本サブ）の en で flag の名前だけ日本語が残っていた。この関数は書き出し ・詳細（`ComboDetailHeader`）・比較（`CompareTable`）の共有であり、書き出しだけを分けると同じ状態が面によって別の名前になる。
- **裁定してほしいこと**: 受理するか。差し戻すなら、書き出しだけ別の関数で名前を引く。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 | 結果 |
|---|---|---|
| §9.4-1 プロンプト | 日本語のまま（構想は §4-2） | §1-3 |
| §9.4-2 書き出しの言語 | 書き出す時点の画面の言語 | §1-2 |
| エラーの表示 | (A) 本文を読んでサーバの文面 | §1-4 ・§2-1 |
| §4.1 振り分け | 提示の表のとおり | §1-1 |

### 3-2 推測で進めた点（指示書 §9.2）

- `en` の文言 ・キー名 ・名前空間 ・テストの名前（すべて）。「メモの書き方のコツ」の en の記法の例（`2LP x2-3` ・`cr.MK DR > HP > b.HP > HP DP` 等）。
- 見本（「取り込める例」）を日本語のまま残す範囲を、プロンプトの決定の範囲として扱った（レビュー 低-4 の質問。手動確認で開発者が確かめる＝§4-1）。
- `*.txt?raw` の型は `web/src/features/intake/raw-text.d.ts` で宣言した（`tsconfig` に `vite/client` が無い）。
- 英語の画面の E2E（`web/e2e/m51-02b-punish-intake-export-en.spec.ts` ・下ごしらえ `web/e2e/support/no-japanese.ts`）は 02a の拾い方を踏襲し、次を足した: `[data-i18n-data]` の要素（見本 ・確定反撃のレシピの文字列）を除く ・除くのは共通ヘッダ（`<nav>` を持つ `<header>`）だけ ・textarea の中身（貼り付けた入力）は見ない ・除く集合と UI の語の重なりを全種類で数えて出す。**確定反撃のレシピの `<span>` に `data-i18n-data="recipe"` を付けた**（全数の E2E で、他の spec のテスト用のデータ〔`minimalDraftSteps()`＝生ラッシュ 1 本だけのレシピ。`m18-03a` の C が確定反撃に登録する〕が UI の語と同じで除けなかったため）。
- 作業はレーン 3 つに分けて並行し、ロケールはロックを掛けた追記スクリプトだけで足した（02a §7-1 と同じ）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 開発者の手動確認（指示書 §7.1-4）— 済み（2026-11-02）

英語を選び、確定反撃サーチ（候補が出た状態）・確定反撃マイリスト ・コンボの取り込み（プレビューまで）・他から引っ越しを開き、データの名前のほかに日本語が残らないこと ／ 英語で PDF ・画像を書き出して見出し ・ラベルが英語であること ／ 日本語に戻して見え方が変わらないこと——**「問題なし」**。

- **「取り込める例」（レビュー 低-4）**: 開発者＝**「いまのままでいい。今後のテコ入れで英語版技名を作ったりするなら直す」**（§4-2 の構想と一緒に直す）。
- **「生ラッシュ」**: 開発者の問い＝「どういう時に確定反撃の画面のレシピに出るか」（語の意味は承知）。⇒ E2E で出たのは**テスト用のデータ**（`web/e2e/support/draft-combo.ts` の `minimalDraftSteps()`＝ステップが生ラッシュ 1 本だけの仮登録。`m18-03a` の C が確定反撃として登録する）。実データでは生ラッシュのステップを含むコンボのレシピの途中に出るだけ（§4-3 の 1 行目）。

- ★見込まれる残り（範囲外）: 確定反撃の 2 画面のレシピの文字列に、**サーバが組む非技ステップの語**（「生ラッシュ」「キャンセルラッシュ」）が英語でも日本語で出る（`internal/service/notation` の `nonMoveTypeText`。確定反撃は `RecipeText` を通らず素の文字列で出す）。⇒ §4-3 の新規 followup 候補。

### §4-2 開発者の構想（2026-11-02・逐語の要旨）

- 「いま思うのは英語版技名も作って、プロンプトは英語固定、結果の言語は設定次第みたいな形にしたい。このアイデアは今ではないので設計伝達レポートで触れる程度でいい」。
- 製造の補足（判断はしない）: 実現には (1) 技の英語の名前のデータ（followup `starter-move-notation-for-en` の (b) と重なる）、(2) サーバの照合（`intake.Resolve` の別名照合）が英語の技名を引けること、(3) プロンプトの技一覧 ・カテゴリ名 ・見本の英語化、が要る。今のプロンプト本文は `web/src/features/intake/prompt-body.ja.txt` の 1 本で、言語ごとの本文を並べる形にしやすい。

### §4-3 followup の候補（設計卓が §J ・本表へ足すかを決める）

| スラッグ案 | 何が起きるか | 根拠 | 割付の候補 | 新規/更新 |
|---|---|---|---|---|
| `punish-recipe-server-words-en` | 確定反撃の 2 画面のレシピに、サーバが組む非技ステップの語（「生ラッシュ」等）が英語でも日本語で出る。**★実データで出るのは、生ラッシュのステップを含むコンボのレシピの途中**（`… > 生ラッシュ > …`）。E2E で単体の「生ラッシュ」が出たのはテスト用のデータ（`minimalDraftSteps()`＝生ラッシュ 1 本だけの仮登録を `m18-03a` の C が確定反撃に登録）であり、実際の画面には出ない | `PunishTree.tsx` ・`PunishList.tsx` の `{combo.recipe}`（`data-i18n-data="recipe"`）。サーバ＝`nonMoveTypeText`。02a §4-2 の「RecipeText のフラグのバッジ」と同根 | `02c`（修飾フラグのバッジと一緒に） | 新規 |
| `recipe-japanese-in-en`（★開発者の指示＝申し送り・2026-11-02） | **レシピの文字列の日本語は、生ラッシュに限らず英語の画面でも残る**。種類は 3 つ: ①**既定のプリセット（`official_ja_move`）では技の表記がすべて日本語**（システム寄りの技＝前方ステップ ・前ジャンプ ・ドライブパリィ ・前投げ ・ドライブインパクト等を含む。`D-1208` #8 の決定どおり。既存 `starter-move-notation-for-en` と同根）。②**SRK ・ナンバリングでも日本語が残る技**＝(a) 表記そのものが日本語：微歩き ・微下がり（全キャラ。ほか special 17 ・unique 5）、(b) エイリアスが無く `official_ja_move` へ落ちる：**ドライブリバーサル（全 32 キャラ）**・special 266（電刃錬気の派生等）・SA2 の Lv2 ／ Lv3 等 21 ・ラッシュ版 11。③**プリセットに依らずサーバが日本語で組む語**＝非技ステップ（生ラッシュ ・キャンセルラッシュ）・修飾フラグの語（`flagText`。02a §4-2 の「RecipeText のフラグのバッジ」） | フォールバックの順＝選んだプリセット → base → `official_ja_move` → code（`internal/service/notation/resolver.go:134-183`）。非技 ・修飾＝`resolver.go:16-19` ・`flagText`。件数は E2E の使い捨て DB（全マイグレ ＋ seed）で `preset_aliases` を数えた実測（2026-11-02） | 英語版の技名 ・プロンプトの構想（§4-2）・`starter-move-notation-for-en` ・`builtin-preset-name-bilingual` と一緒に方針を決める。③はサーバの語（データでなく表示語）なので、`02c` の修飾フラグのバッジと一緒に扱える | 新規（`punish-recipe-server-words-en` を含む上位の行。片方だけ登録するならこちら） |
| `ui-japanese-literals-txt-blindspot` | `check-ui-japanese-literals.sh` は `.ts` / `.tsx` だけを見る。`?raw` の `.txt` へ画面の文言を移すと床をすり抜ける | 検査の注記の「限界」（本サブで明記）。いまの `.txt` は `features/intake/*.ja.txt` の 3 本（開発者の決定） | 改善レーン（`.txt` を数え、許可の一覧と照らす） | 新規 |
| `ja-label-removal-and-type-home` | `lib/ja-label.ts` の残りの利用者＝値 9 本 ・型だけ 17 本（完了報告 §2.7）。本番の読み手が 0 の写しに `GAUGE_AT_START_LABEL_JA` ・`GAUGE_CONSUMED_LABEL_JA`（本サブで 0 になった）・`PUNISH_VERDICT_LABEL_KEYS`（着手前から 0）が加わった | 完了報告 §2.7 ・レビュー 低-1 | `02c` | 既存の更新 |
| `e2e-no-japanese-support-unify` | 英語の見張りの拾い方が 2 系統（02a の spec の中 ・`web/e2e/support/no-japanese.ts`）。後者だけが `[data-i18n-data]` ・textarea ・共通ヘッダの絞り込みを持つ | レビュー 低-2 | `02c`（02a の spec を寄せる） | 新規 |
| `http-error-body-parse-dedupe` | `HTTP <status>: <body>` の解釈が 3 か所（`apiErrorReason` ・`materializeError` ・`MoveEditGrid`） | レビュー 低-3 | 任意（改善レーン） | 新規 |

### §4-4 `02c` へ渡すもの

- 残りの 27 行（§1-1）。`useTagFormDialog` ・backup ・auth ・`fetchJSON` ・ゴミ箱の経路のエラーの訳文（`apiErrorReason` を使える）。
- flag の名前の変更（§2-2）は詳細 ・比較の en に及んでいる（ja は不変）。
- `web/src/lib/character-sort.ts:11` の「ラベルが ja 固定であるあいだは」は 02a 以前からの記述で、キャラ名はすでに言語に従う（失効の疑い。本サブの範囲外として触っていない）。
- 英語の見張りの下ごしらえは `web/e2e/support/no-japanese.ts` を使える（共通ヘッダは `<nav>` を持つ `<header>` だけを除く＝02c で Header を見るなら除外を外す）。

### §4-5 レビュー指摘の不採用（繰越）

- 低-1 ・低-2 ・低-3: §4-3 の 3 行（`ja-label-removal-and-type-home` ・`e2e-no-japanese-support-unify` ・`http-error-body-parse-dedupe`）。
- 中-1 の一部（UI の語と重なる技名 ・技の表記を除く集合に残した）: 02a と同じ判断。代わりに重なりの一覧を毎回出力し、技の選択肢の英語のカテゴリ名が DOM に在ることを直接見る。
- 中-3 の一部（検査を `.txt` へ広げる）: §4-3 `ui-japanese-literals-txt-blindspot`。

### §4-6 リリースノートの原稿（1 行）

- 英語を選んだとき、確定反撃サーチ ・確定反撃マイリスト ・取込（CSV）・他から引っ越しの画面と、PDF ・画像 ・クリップボードへの書き出しが英語で出るようになりました（外部の AI に貼るプロンプト、技の名前 ・プリセット名 ・タグ名は日本語のままです）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff 15d52a5 -- internal/ cmd/ migrations/ docs/design/ go.mod web/package.json` が空。
- `features/combo/schema.ts`（zod）・`useTagFormDialog.ts` ・`components/Header.tsx` ・`docs/handover/followup-backlog.md` の差分 0。
- `ja.json` の既存キーの値の変更 0（追加 276）。
- プロンプト本文: `prompt.test.ts` の全文 3 通り（移す前に緑）・レビューが旧テンプレートと `.txt` の 2,499 文字の一致を確かめた。
- CSV の要求: `web/src/features/combo-io/api.test.tsx`（ja ・en で URL ・送る値が同じ）。
- 既存の E2E は `ja-JP` のまま全数緑（完了報告 §5.4）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] **`DES-005` §5.13 の「i18n サーフェスの境界」（1527〜1529 行付近）**: エクスポートの「固定 ja」→「人が読む文言は書き出す時点の画面の言語 ・CSV は言語で変えない（M51-02b）」。02a の注記の「`M51-02b` まで残る」を失効に（§1-2）。
- [ ] **`DES-005` §5.13 の 1588 行付近**「エクスポート文書内のラベルは固定 ja」→ 同上。
- [ ] **`DES-005` §5.19（2017 行付近）**: 「i18n キーは追加しない」とその帰結の 2 行を失効に。いまは `intake.*`（他から引っ越し）・`importCsv.*`（§5.14 取込）。プロンプト本文と見本は日本語のまま `web/src/features/intake/*.ja.txt`（§1-3）。
- [ ] **`DES-006` §11.3**: 適用してある経路に `apiErrorReason`（確定反撃 ・取込 ・他から引っ越し）を足す（§1-4）。
- [ ] **§2-1 ・§2-2 の裁定**。
- [ ] `web/CLAUDE.md` §1 #9: 指示書 §2.3 のとおり書き足した（`76b23e9`）。⇒ followup `ui-keyboard-binding-ledger-row-9-value-form` を閉じてよい。
- [ ] マイグレ: なし。
- 番号は起票時に registry で採番すること。

---

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい**（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

1. **英語の見張りの E2E は、単独で緑でも全数で赤になりうる。** 全数では他の spec が作ったデータ（1 ステップのレシピ「生ラッシュ」）が同じ画面に出る。データの除外を文字列で行うと、UI の語と同じデータを除けない（あるいは除くと UI の語を飲む）。⇒ データを出す要素に目印（`data-i18n-data`）を付けて要素ごと除くのが確実。
2. **除く集合と UI の語の重なりは、種類を絞らず全部数えて出す。** 一部の種類（タグ名）だけを数えると、技名（「ドライブインパクト」＝カテゴリ名）の重なりが見えない。
3. **テンプレートリテラルの中の日本語には行の印を付けられない。** 文面を変えずに外へ出す（`?raw` の `.txt`）と床は守れるが、検査の対象外へ出たことを検査の注記に書かないと抜け道になる。
4. **共有の関数を直したら、その関数のテストにも足す。** 呼び手（書き出し）のテストだけでは、他の呼び手（詳細 ・比較）への効きが記録に残らない。
