# 設計伝達レポート（例外レポート） — `M51-02a`（日本語のハードコードを直す①＝エディタ系 ＋ 共通部品）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-31。`/ipf M51-02a` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M51-02a-hardcode-editors-and-shared-parts.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/loving-dirac-wx8x2s`**（push 済み）。着手基点 `0b52aba`。12 コミット（`90c5f37` 〜 `fecab60` ＋ 本レポート ・索引行） |
| 関連 | 完了報告 `docs/progress/M51-02a-completion-report.md` ／ レビュー `docs/progress/m51-02a-review.md` |
| レビュー集計 | **高 1 / 中 5 / 低 7 ＝ 全 13 件。採用 12 / 不採用 1（低-5）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）** |
| CHANGE / マイグレ / 依存 | CHANGE 要（`DES-005` §5.13 の境界の注記〔編集欄〕・`DES-006` §11.3。原稿は §6）／ マイグレ 0 ／ 新規依存 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`docs/handover/`（本レポートを除く）の差分 0 |
| Plan の承認 | 2026-10-31（対話）。§9.4-1 **分けられるものは分ける** ／ §9.4-2 **参照キーの検査を新設** ／ §4.1 **推奨の振り分け** ／ キャラ名の共通フック **共通フックを直す**（4 点とも推奨案） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **最重要は §1-2（エラーの訳文の作り＝`ja` は値が空文字のキーでサーバの文面を出す）と §2-1（日本語の見え方が 1 か所変わった）・§2-2（台帳 #9 の保存値の形）。**
- **§2 の項目は 2 件**（裁定を要する）。
- **開発者の手動確認（§7.1-4）は 2026-11-01 に一部行われた**（§4-5。本サブの範囲の漏れ 1 件は直し、**開発者が直した後の画面を確認して問題なし**）。**判断が要るもの 2 件（技の表記 ・組み込みプリセットの名前）は未確定のまま開発者が持ち帰った**（§4-5 #5 ・#6 ・#7）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 振り分けと床（§4.1 ・§4.7）

- 本サブに振った画面 ・部品＝コンボの新規 ・編集（エディタの部品 15 本）・セットプレイ編集 ・ゲームパッド ・キーボード（12 本）・技の編集（2 本）・プリセット（7 本）・11〜15 画面から届く共通定数（`labels` ・`modifier-flag` ・`moves/types` ・`mycombo`〔表示の側〕・`customStates` ・`move-warning`）と小さな共通部品（ModifiersEditor ・StepRow ・InfoMark ・CollapsibleFieldset ・NavigationGuardProvider ・DuplicateWarning ・EditorTabNav）。着手前 531 行。表は完了報告 §2.1（共通部品ごとの届く画面つき）。
- **`check-ui-japanese-literals.sh` の床 994 → 470**（−524）。**印の床 7 → 28**（＋21。すべて照合用＝修飾フラグの `serverText` 17 ・`MYCOMBO_STATUS_TAG_NAMES` 3 ・`text-filter.ts` の区切り 1）。**非印の 470 行はすべて `02b` ・`02c` のファイル**（完了報告 §6 に内訳）。
- `ja.json` に **500 キー**（`comboEditor` 147 ・`gamepad` 107 ・`preset` 53 ・`errors` 44 ・`keyboard` 35 ・`moves` 32 ・`modifier` 29 ・`setup` 19 ・ほか）。**既存キーの `ja` の値の変更 0**（`0b52aba` との突き合わせ）。新しい名前空間＝`modifier` ・`moveCategory` ・`moveWarning` ・`customState` ・`navigationGuard` ・`gamepad` ・`keyboard` ・`preset` ・`moves`。
- **照合用の日本語の扱い**: 表示と照合を兼ねる定数は表示の側をキーへ分けた。修飾フラグは `ModifierFlagOption` を `labelKey`（表示）と `serverText`（照合用。Go の flagText ・`recipeDisplay` の `KNOWN_FLAG_LABELS` と同じ日本語）へ分けた（`web/src/constants/modifier-flag.ts`）。
- ⇒ **`DES-005` §5.13 の「i18n サーフェスの境界」（1527 行付近）の編集欄（§5.7）の部分**を「編集欄も翻訳キー経由（M51-02a）。ロケールの外の日本語は照合用 ・開発用だけで、`i18n-allow:` の印を付け、`check-ui-japanese-literals.sh` が印の行数も床で見張る」へ改めてほしい。エクスポート ・他から引っ越し ・取込の「固定 ja」は `02b` の手番であり、本サブでは改めていない。

### §1-2 エラーの訳文の形（`web/src/lib/api-error-message.ts`）

- **規則は M51-01 の 1 つのまま**（キーに訳文が在れば訳文、無ければサーバの message）。**値が空文字のキーも「訳文が無い」と読む**。`ja.json` の該当キーの値を `""` にして、**`ja` ではサーバの文面をそのまま出す**（キー集合は ja ↔ en で一致したまま）。`lib/i18n.ts` に `returnEmptyString: true` を明記（false にすると ja が英語へ落ちるため）。
- **1 コード複数文面の API エラー 12 件**（`internal_error` ・`not_found` ・`invalid_id` ・`invalid_request` ・`invalid_query` ・`invalid_query_parameter` ・`invalid_query_param` ・`invalid_character_id` ・`invalid_game_id` ・`database_busy` ・`version_conflict` ・`validation_failed`）: `errors.api.<code>` の `en` だけ汎用の訳文、`ja` は `""`。
- **値を埋め込む ・文面が 2 つの `VAL-*`**: 引く順は `errors.valDetail.<code>.<variant>`（値を差し込む）→ `errors.val.<code>`（汎用）→ サーバの message。**値はサーバの文面の ASCII の部分**（数 ・`id=` ・括弧 ・コロン）から正規表現で取る（日本語の語に依らない）。

| コード | variant（値） | 分け方 |
|---|---|---|
| C02 | `duplicate`（id） | `details.existingComboId` の有無（無ければ汎用＝判定の失敗） |
| C04 ・C05 ・C10 ・C13 | `current` | 末尾の `: <値>)` |
| RANGE | `current`（max ・current）＋ 欄名 | 欄名は `errors.field.<field>` |
| C08 | `notFound`（moveId ・characterId） | 取れなければ汎用＝確認の失敗 |
| C12 | `originNotFound` ／ `noOrigin` | 正規表現の当たり方 |
| C11 | `missingNoGauge`（attackType ・techType のコード） | — |
| S03 | `notFound`（step ・moveId） | — |
| C14 ・S07 | `count`（n） | — |
| C15 | 欄名 | `errors.field.<field>` |
| C01 ・S01 | なし（1 つの文面） | 分ける材料が `field` から取れない（§9.4-1 の (b)） |

- **適用した経路**: M51-01 の 4 経路に自動で効く。本サブで足した＝`presetErrorMessage`（プリセットの 2 画面）・`MoveEditGrid` の保存の失敗。★共通関数のため **`materializeError`（確定反撃＝`02b` の画面）も英語では 12 コードが汎用の英文**になる。
- ⇒ **`DES-006` §11.3** に、M51-01 の as-built（コードから訳文 ・キーの置き場）へ次を足してほしい: 「1 つのコードに複数の文面があるコード ・値を埋め込むコードは、`ja` ではサーバの文面をそのまま出し（ロケールの値は空文字）、`en` はコードごとの汎用の訳文、値を埋め込むものはサーバの文面から値を取り出して訳文へ差し込む。キーは `errors.val` ・`errors.valDetail` ・`errors.api` ・`errors.field`」。

### §1-3 キャラ名（`web/src/features/character/hooks/useCharacters.ts` の `useCharacterName`）

- `characterDisplayName(c, i18n.language)`（`lib/character-sort.ts`）を通る。`en` は `name_en`（空なら `name_ja`）。**名前を選ぶ関数はこれ 1 つ**（`02b` ・`02c` はこれを使う）。
- 読み手はエディタ ・セットプレイ ・重複の警告 ・**詳細のヘッダ ・一覧のアバター**（後の 2 つは `02c` の画面。Plan で開発者が承認）。キャラ固有状態の名前（エディタ）は `customStates.ts` の locale を取る関数で言語に従う。選択肢の `label_ja` はデータとして日本語のまま。
- ⇒ `DES-005` の該当（キャラ名の表示）に「英語では `name_en`」の as-built を足すことを勧める（`D-1208` #8 の反映）。

### §1-4 参照キーの検査（`web/src/locales/referenced-keys.test.ts`・§9.4-2）

- `web/src` のテスト以外の文字列リテラルのうち「ロケールの最上位の名前空間 ＋ `.` ＋ 続き」の形が `ja` ・`en` の両方に在るか（葉でなくてよい）。組み立てるキーのうち表で持つもの（修飾フラグ ・`VAL_PATTERNS` の variant）は全数を別に見る。テンプレートで組む `t(\`…${…}\`)` は数えるだけ。
- ⇒ followup `i18n-missing-key-not-detected` を「解決（M51-02a）」へ。`docs/process/rules-machine-checks.md` の表に足すかは設計卓の判断（Vitest の 1 本なので段 (ii) の `make test-web` で回る）。

---

## §2 契約・設計に反する独自判断

### §2-1 技の編集の保存の失敗の文面が、日本語でも変わった

- **何に反しうるか**: 指示書 §4.2 ・§9.1「`ja` の文言を変えない」。
- **実装**: 着手前は `MoveEditGrid` が保存の失敗で**生の HTTP 本文**（`保存に失敗しました: HTTP 400: {"error":{…}}`）を出していた。いまは本文の JSON から `code` ・`message` を取り出し `translateApiErrorCode` を通す（`保存に失敗しました: <サーバの message>`）。前置きの文言は不変（`web/src/features/moves/MoveEditGrid.tsx` の `moveErrorReason`）。
- **なぜ**: §4.5 がエラーのコードから訳文を引く形を求めており、生の本文の中にはコードがあるのに文面として出していた。英語で JSON の中の日本語が出るのを避けるには本文を読む以外に無い。
- **裁定してほしいこと**: この変更を受理するか。差し戻すなら、`ja` だけ生の本文を出す分岐を足す。

### §2-2 キーボードの割当の保存値（台帳 #9）の形を変えた

- **何に反しうるか**: `web/CLAUDE.md` §1 #9「保持するのは `KeyboardEvent.code`（物理位置）と表示ラベルのみ」・指示書 §2.3（例外条項は #14 だけ）・§9.1「台帳に無いブラウザストレージのキーを使うこと」（キーは不変なので当たらないが、値の意味が変わる）。
- **実装**（`web/src/features/keyboard/excludedKeys.ts`）: テンキーの保存値（表示ラベル）を「テンキー4」から `code`（"Numpad4"）へ、`code` が空のキーの保存値を「(不明なキー)」から `""` へ。表示は `displayKeyLabel(binding, t)` が今の言語で組む。**旧版が保存した「テンキー4」「(不明なキー)」も読み替える**（テンキーはラベルの長さ、不明なキーは ja.json の値と比べる）。キー名 ・JSON の構造 ・`ja` の表示は不変。
- **なぜ**: 保存値に言語が入ると、言語を替えても保存したときの言語のまま出る。
- **裁定してほしいこと**: 受理するなら、台帳 #9 の「表示ラベル」に「テンキーと不明なキーは言語に依らない形（`code` ・空）を保存し、表示のときに組む」を足してほしい（製造は #9 を書き換えていない）。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 | 結果 |
|---|---|---|
| §9.4-1 文面が 2 つの `VAL-*` | 分けられるものは分ける | §1-2 の表 |
| §9.4-2 参照キーの検査 | 新設する | §1-4 |
| §4.1 振り分け | 推奨の振り分け（迷った `move-warning.ts` ・`CollapsibleFieldset` は本サブ） | §1-1 |
| キャラ名のフック | 共通フックを直す（`02c` の 2 画面にも効く） | §1-3 |

### 3-2 推測で進めた点（指示書 §9.2）

- `en` の文言 ・キー名 ・名前空間 ・テストの名前（すべて）。
- JSX の改行が空白 1 つに詰まる箇所は、`ja` の値にその空白を入れた（移す前の版で表示が一致するテストを回して確かめた。8 キー）。
- プリセット名を `Trans` に渡すときは `values` ではなく `components` の子にした（`values` だと名前に含まれるタグが要素になる＝レビュー 中-1）。訳文は `<name/>`。
- 英語の画面の E2E は、データの名前を画面に目印を足さず **API から集めた文字列をテキストから取り除いて**見る形にした（タグ名のうち UI の語と同じもの〔システムタグ 3 件〕は除く対象から外す ・2 字以下の名前は要素のテキスト全体が一致するときだけ除く）。
- 作業は担当 4 つ（共通定数 → エディタ ／ ゲームパッド ・キーボード ・セットプレイ ／ 技の編集 ・プリセット）に分けて並行し、ロケールはロックを掛けた追記スクリプトだけで足した。チェックポイント `e4ed72e` は途中の状態を含む（停止フックの求め。後続で完成）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 開発者の手動確認（指示書 §7.1-4）— 一部済み（2026-11-01。§4-5）

英語を選び、コンボの新規 ・編集 ・セットプレイの編集 ・プリセットの編集 ・技の編集を開き、データの名前のほかに日本語が残らないこと。日本語に戻して見え方が変わらないこと。

### §4-2 `02b` ・`02c` へ渡すもの

- **振った部品**: 完了報告 §2.1 の表（`02b`＝`constants/punish.ts` ・`combo-io/*` ・`intake/*` ・ComboImportPage ・IntakeHelperPage ・確定反撃の部品 ・2 ページ ／ `02c`＝Header ・`features/combo/schema.ts`（zod）・一覧 ・詳細 ・比較 ・ゴミ箱の部品 ・ComboDetailPage）。
- **`ja-label.ts` の残りの利用者**（完了の時点で本番 21 本）: **値（`jaLabel`）9 本**＝`constants/combo-list.ts` ・`constants/oki.ts` ・`DuplicateRealtimeWarning.tsx`（既定値）・`features/combo/labels.ts` ・`recipeDisplay.ts` ・`utils.ts` ・`keyboard/excludedKeys.ts`（旧値の読み替え）・`moves/types.ts` ・`PresetAliasEditor.tsx`（既定値）。**型（`Translate` 等）だけ 12 本**。⇒ **`ja-label.ts` を消す本は型の移し先（例 `@/lib/translate-types.ts`）も決めること**（レビュー 中-3）。
- **本番の読み手が 0 になった日本語の写し**（撤去の候補。コメントで注記済み）: `STARTER_MEATY_LABEL`（`constants/combo-list.ts`）・`OKI_ATTACK_TYPE_LABELS` ・`OKI_VERIFIED_LABEL`（`constants/oki.ts`）・`RECIPE_EMPTY_LABEL`（テストだけ）・`RECIPE_STEPS_EMPTY_LABEL`（`recipeDisplay.ts`）。
- **キャラ名を選ぶ関数**: `useCharacterName` ／ `characterDisplayName`（§1-3）。`CompareTable.tsx:90` ・`combo-io/export-model.ts:70` ・`usePreviewNames.ts` は今も `nameJa` を直に読む（`02b` ・`02c`）。
- **訳文を適用していない経路**: `useTagFormDialog` ・backup ・auth ・`fetchJSON` ・ゴミ箱（`useRestoreCombo` / `usePermanentDelete`）・`PunishList` ・`HiddenItemsPanel`（M51-01 の一覧から本サブで外れたのは preset ・MoveEditGrid）。**RecipeText のフラグのバッジ**（サーバが組んだ日本語の `{表示語}`）は英語でも日本語のまま出る（サーバ側の変更か、照合の値と別に表示の語を持つ形が要る）。
- **英語の画面の E2E の範囲の外**: `/setups/:id`（既存のセットプレイの編集。`/combos/:id/setups/new` と同じ部品。レビュー 低-5 を不採用＝部品の ja ・en は Vitest で見ており、実画面は §4-1 の手動確認で見る）・共通ヘッダ（`02c`）。

### §4-3 followup の処遇の材料

- `ui-language-ledger-row-change-number`: `web/CLAUDE.md` §1 #14 に `CHANGE-282` を書き込んだ（行と脚注の 2 か所）。⇒ **閉じてよい**。
- `i18n-missing-key-not-detected`: §1-4。⇒ **解決（M51-02a）**。

### §4-4 レビュー指摘の不採用（繰越）

- **低-5（`/setups/:id` の E2E）**: 不採用。理由は §4-2 の最後の項。新規 followup にするかは設計卓の判断（スラッグ案 `e2e-setup-edit-en`／何が起きるか＝既存のセットプレイの編集画面を英語で開く E2E が無い／根拠＝`web/e2e/m51-02a-editors-en.spec.ts` は `/combos/:id/setups/new` だけ／割付の候補＝`02c` の E2E と一緒に／新規登録）。

### §4-5 開発者の実画面の確認（2026-11-01）で出た事項

開発者が英語で一通り画面を開いた結果（§7.1-4 の手動確認の一部を兼ねる。全項目の合否の記録は未）。

| # | 指摘（開発者の逐語の要旨） | 処遇 |
|---|---|---|
| 1 | 登録画面の Character states の選択肢が日本語のまま | **本サブの範囲の漏れ。直した**（`a53168d`）。**開発者が直した後の画面を確認し、問題なし（2026-11-01）**。flag の名前と int の選択肢だけ `name_ja` / `label_ja` を直に描いていた。`customStateName` を export し、選択肢は `optionLabelFor` を通す。E2E はリュウの状態名「電刃錬気」と同名の技が除外に当たって見逃していたため、`name_en` が DOM に在ることを直接見る形を足した（修正前の版で赤） |
| 2 | ヘッダが日本語のまま | `02c` の範囲（`components/Header.tsx`） |
| 3 | 詳細（参照画面）の「セットプレイ追加」が日本語のまま | `02c` の範囲（`pages/ComboDetailPage.tsx:224`） |
| 4 | 確定反撃サーチ ・確定反撃マイリスト ・取込 ・他から引っ越しは対象外か | 対象外＝`02b` の範囲（§4-2） |
| 5 | 一覧の Starter move（始動技）が日本語のまま。海外でメジャーな SRK にするか、英語の技名を出すのがよさそう | **★未確定（開発者が持ち帰り・2026-11-01）。** 設計判断が要る（`D-1208` #8「技の名前は日本語のまま」との関係）。技の表記はプリセットで決まり（`DES-004` §7）、既定のプリセットは `official_ja_move`。案＝(a) 英語を選んだときの既定のプリセットを SRK にする（初回の既定だけ／設定の既定プリセットとは別に持つか）／(b) `official_ja_move` に英語の表記（`alias_text_en`）を足して英語で出す（3150 行のデータの投入が要る）／(c) 今のまま（利用者が設定で SRK を選ぶ）。**新規 followup 候補**: スラッグ `starter-move-notation-for-en`／根拠＝一覧の始動技の列は `moveLabel`（プリセット → ベース → `nameJa`）で言語を見ない（`features/combo/moveLabel.ts`）／割付の候補＝`02c` の前に設計卓が方針を決める |
| 6 | プリセット管理: ナンバリングと SRK は外国の人も使うので、「記法」が混ざらないように、英語と日本語の名前を「/」等で区切って両方出すべきかも | **★未確定（開発者が持ち帰り・2026-11-01）。** 設計判断が要る。製造の推奨は (a)。組み込みプリセットの名前は DB のデータ（`presets.name`。`000007` が投入した「公式表記(日本語・技名表示)改善版」「ナンバリング記法」「SRK 記法」）で、本サブはデータとして訳していない。案＝(a) 組み込みプリセットだけ `code` からロケールのキーで名前を引く（例 `numeric` → 「ナンバリング記法 / Numpad notation」。利用者が作ったプリセットの名前はそのまま）／(b) DB に英語名の列を足す（マイグレが要る）。**新規 followup 候補**: スラッグ `builtin-preset-name-bilingual`／根拠＝`PresetListTable.tsx` ・`PresetEditPage.tsx` は `preset.name` をそのまま出す／割付の候補＝`02c`（設定画面と一緒に）。★(a) なら API ・DB は不変 |
| 7 | 設定画面の既定のプリセットのプルダウンも同じ。海外勢がよく使う記法は英語版も記載したい | **★未確定（開発者が持ち帰り・2026-11-01）。** #6 と同じ判断（`02c`＝設定画面）。#6 で (a) を選べば、プリセットの名前を出す全面（プリセット管理 ・設定 ・エディタのプリセット選択）を 1 つの関数で揃えられる |

### §4-6 リリースノートの原稿（1 行）

- 英語を選んだとき、コンボの登録 ・編集、セットプレイの編集、プリセット、技の編集の画面が英語で出るようになりました（技の名前 ・プリセット名 ・タグ名は日本語のままです）。キャラ名は英語の名前で出ます。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff 0b52aba -- internal/ cmd/ migrations/ docs/design/ go.mod web/package.json` が空（`docs/handover/` は本レポートだけ）。
- `features/combo/schema.ts`（zod）・`useTagFormDialog.ts` の差分 0。
- `ja.json` の既存キーの値の変更 0（追加 500）。
- 照合の値: `MYCOMBO_STATUS_TAG_NAMES` ・修飾フラグの `serverText` ・`inputResolution.ts` の正規表現は不変（`ComboTableRow.test.tsx` の en の照合 ・`modifier-flag-labels.sync.test.ts`）。
- 既存の E2E は `ja-JP` のまま全数緑（500 passed・取り込み後の `9573980`）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] **`DES-005` §5.13 の「i18n サーフェスの境界」（1527 行付近）の編集欄（§5.7）の部分**: 「固定 ja」→「翻訳キー経由（M51-02a）。照合用 ・開発用の日本語だけ印を付けてロケールの外に残し、`check-ui-japanese-literals.sh` が床で見張る」（§1-1）。エクスポート ・他から引っ越し ・取込（1586 ・2014 行）は `02b` の手番で、今回は変えない。
- [ ] **`DES-006` §11.3**: `ja` はサーバの文面（値が空文字のキー）・`en` は汎用の訳文 ・値を埋め込むコードはサーバの文面から値を取り出す ・キーの置き場 4 つ（§1-2）。
- [ ] **`DES-005` のキャラ名の表示**（任意）: 英語では `name_en`（§1-3）。
- [ ] **`web/CLAUDE.md` §1 #9**（§2-2 を受理する場合）: 保存値の形（テンキー ・不明なキー）。
- [ ] マイグレ: なし。
- 番号は起票時に registry で採番すること。

---

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい**（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

1. **数百キーを並行で足すときは、ロケールの JSON を直接編集させない。** ロックを掛けた追記スクリプト（ja ・en のキー一致を書く前に確かめ、既存値との衝突で何も書かない）だけを通すと、同時編集の上書きも ja ・en の片側漏れも起きない。
2. **`Trans` の `values` に利用者の入力を入れない。** `escapeValue: false` の下では補間後の文字列が HTML として解析され、名前に含まれるタグが要素になる。データの名前は `components` の子として渡す。
3. **「データの名前を除いて日本語が残らない」を見る E2E は、除く集合が UI の語と重なると穴が開く**（システムタグ「使用中」とプリセット一覧の「使用中」）。除く集合とロケールの値の重なりを数えて出し、重なるものは除かない。ただし技の表記のように UI の語（仮想コントローラ）と同じ文字列のデータもあるため、外すのは重なりの原因の種類（タグ名）に絞る。
4. **保存値に言語を入れない。** 表示ラベルを localStorage に保存する形は、言語を替えても保存したときの言語で出る。保存は言語に依らない値（コード）にし、表示のときに組む。旧値の読み替えも同時に足す。
