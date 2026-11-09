# 設計伝達レポート（例外レポート） — `M51-02c`（日本語のハードコードを直す③＝残りの画面 ・共通ヘッダ ・言語の切り替え ・ウィザード ・組み込みプリセットの名前）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-03。`/ipf M51-02c` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M51-02c-hardcode-rest-header-wizard.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/ipf-m51-02c-mxuxw6`**（push 済み）。着手基点 `647f36c`。実装 ・テスト ・取り込みは `9b45f3c` 〜 `2cd3321`（ほかは報告 ・記録のコミット） |
| 関連 | 完了報告 `docs/progress/M51-02c-completion-report.md` ／ レビュー `docs/progress/m51-02c-review.md` |
| レビュー集計 | **高 5 / 中 3 / 低 6 ＝ 全 14 件。採用 12（低-2 は一部採用）・設計卓へ渡す 1（高-5＝本書 §1-7）・不採用 1（低-5。§4）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）** |
| CHANGE / マイグレ / 依存 | CHANGE 要（原稿は §6）／ マイグレ 0 ／ 新規依存 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` の差分 0 |
| Plan の承認 | 2026-11-03（対話）。§9.4-1 **(a) Step 4 の初期選択だけ** ／ §9.4-2 **(b) アイコンから開く** ／ §9.4-3 **(b) 修飾フラグのバッジだけ** |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **最重要は §2-1（システムタグの名前を訳した＝範囲外の追加。開発者が追認済み）と §1-7（設計書の失効した行 4 つ）。**
- **§2 の項目は 2 件**（裁定を要する）。
- **開発者の手動確認（§7.1-3）は済み**（2026-11-03。(a)〜(e) すべて「問題なし」＝完了報告 §7）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 床の前と後（§4.8）

- **印の無い行 27 → 0**（`scripts/check-ui-japanese-literals.sh` の `BASELINE=0`。`a0f6737`）。**印の床 43 は不変**。⇒ **以後、印の無い日本語の行が 1 行でも増えたら赤**（`M51` の完了の観点 1）。
- `ja.json` ・`en.json` とも **28 キー追加 ・既存の値の変更 0 ・削除 3**（参照 0 になった `trash.common.unknownError` ・`punish.verdict.adopted` ・`punish.verdict.unreachable`）。

### §1-2 共通ヘッダの言語の切り替えの as-built（`DES-005` §4.1 の表の「言語切替」の行）

- 置き場＝ヘッダの右側（利用者の表示とハンバーガーの左）。**地球儀のアイコン（lucide `Globe`）＋ 今の言語のコード（`ja` ／ `en`）のボタン**。押すと `DropdownMenu` で「日本語」「English」の 2 択。`web/src/components/Header.tsx` の `LanguageMenu`。
- 選ぶと `selectLanguage`（`web/src/lib/language.ts`。設定画面 ・ウィザードと同じ）。**再読み込みなしで全体と `<html lang>` が替わる**。保存は台帳 #14 `ui-language-v1`（**新しいキーは無い**）。
- **言語名は各言語の自称**（英語の画面でも「日本語」）。3 面（ヘッダ ・設定 ・ウィザード）とも言語名の要素に `lang` を付けた。
- PC 幅でもスマホ幅でもヘッダの右に常に出る（ハンバーガーの中には入れていない）。
- ⇒ **`DES-005` §4.1 の「言語切替」の行の注記**（「実装のヘッダには無い」）を as-built へ。**`web/CLAUDE.md` §1 #14 の「書き手」は製造が 2 面 → 3 面へ直した**（キー ・値の形 ・用途は不変）。台帳の根拠の列へ本サブの CHANGE 番号を書き足すのは設計卓の手番。
- ナビの語は `header.nav.*` へ（followup `header-nav-links-not-i18n`）。

### §1-3 組み込みプリセットの名前の引き方と出る面

- 見分け方＝`presets.is_builtin = 1` かつ `code` ∈ {`official_ja_move` ・`numeric` ・`srk`}。関数＝`presetDisplayName`（`web/src/features/preset/displayName.ts`）。キー＝`preset.builtin.<code>.name`。
- **`ja` の値は空文字 ⇒ 日本語では DB の `presets.name` をそのまま出す**（`errors.api` と同じ流儀。DB の名前を後で直しても `ja` の見え方が追随する）。`en`＝`Official (Japanese move names)` ・`Numpad Notation` ・`SRK Notation`（製造が付けた名前＝§3-2）。**DB は変えていない**。
- 出る面（すべて同じ関数を通す）:

| 面 | ファイル |
|---|---|
| プリセットの選択（詳細のレシピ ・設定の既定 ・ウィザードの Step 4） | `features/combo/components/PresetSwitcher.tsx` |
| 一覧の表 ・コピー ／ 削除のダイアログ ・一覧のトースト | `features/preset/components/PresetListTable.tsx` ・`PresetCopyDialog.tsx` ・`PresetDeleteConfirmDialog.tsx` ・`pages/PresetListPage.tsx` |
| 編集画面の名前の欄（組み込みは読み取り専用の表示だけ訳す） | `pages/PresetEditPage.tsx` |
| キャッシュ再構築の部分失敗の表示 | `features/config/SettingsSectionData.tsx` |

- **エディタにプリセットを選ぶ UI は無い**（指示書 §1.2-3 の「エディタのプリセットの選択」に当たる面は実在しない。`VirtualController` は別名を引くだけ）。**書き出しもプリセット名を出さない**。
- **コピーの既定の名前**＝英語では「Copy of SRK Notation」（組み込みの英語名から作る）。作った後は利用者のデータ。
- 見張り＝`features/preset/displayName.surfaces.test.ts`（`Preset` 型か `usePresets` を使う本番のファイルを全数で拾い、関数を通すか「名前を出さない理由」を表に持つかを求める）。
- ⇒ **`DES-005` §5.10 ・§5.11 ・§5.16 ・§5.1（Step 4）に「組み込みの名前は画面の言語。日本語は DB の名前」を明文化してほしい。**

### §1-4 ウィザードの Step 3 ・4 の as-built（`DES-005` §5.1）

- Step 3 のキャラ名は着手前から `characterDisplayName`（実査。変更なし）。
- **Step 4 の初期選択＝描画のたびにその時点の言語で決める**（Step 2 で言語を替えると効く）。英語なら組み込みの SRK、日本語なら `config.defaults.presetId`（新しい置き場では `official_ja_move`）。利用者が Step 4 で選んだらそれに従う。`web/src/features/wizard/initialPreset.ts`。
- **言語に合わせるのは未初期化（`isInitialized = false`）のときだけ**。config を読む前は「初期化済み」側に倒す。⇒ **初期化済みの利用者が `/wizard` を URL で開き直しても、選んである既定を言語で書き換えない**（`/wizard` のルートは初期化後も開ける＝実査。指示書 §9.3 撤退条件 2 の経路をこれで塞いだ）。
- ⇒ **`DES-005` §5.1 の Step 4「デフォルトは `official_ja_move`」に「英語なら `srk`（初回だけ）」を書き足してほしい**（`D-1240` ・followup `starter-move-notation-for-en` の初期の既定の部分）。

### §1-5 失敗の表示の経路（`DES-006` §11.3）

- `apiErrorReason`（`web/src/lib/api-error-message.ts`）が **`HTTP <status>: <本文>` の形に加え、本文を構造で持つエラー（`ApiError` 等の `body.error`）も読む**。
- 当てた経路＝タグの保存（`tagApiErrorReason`＝`features/tag/api/tagErrorMessage.ts`）・fetchJSON の読み込みの失敗 7 画面（一覧 ・マイコンボ ・詳細 ・詳細のレシピ ・設定 ・エディタ ・ヘルスチェック）・ゴミ箱の復元 ・完全削除（フックが `ApiError` を投げる形へ。`message` は従来どおり）。**backup ・auth はコード ・status からキーを引いており、サーバの文面を出していなかった**（変更なし）。
- `errors.api.combo_not_in_trash` を足した（`en` だけ。`ja` は空＝サーバの文面。サーバの文面は英語）。
- ⇒ `DES-006` §11.3 の「適用してある経路」へ上を足してほしい。

### §1-6 行番号の参照（`E-846`）

- `useTagFormDialog.ts:57-58` ・`tagApi.ts:80`（`DES-006` の 304 行付近 ・`TagManagementPage.tsx:49` が引く）は**ずらしていない**（`tagApi.ts` の末尾で再 export、`useTagFormDialog.ts` は既存の import 行を書き換えただけ）。**⇒ 直した参照は 0 件**。

### §1-7 設計書の失効した行（レビュー 高-5。本サブで撤去したものを今の正典として名指している）

| 文書:行 | 失効した記述 | 今の形 |
|---|---|---|
| `docs/design/04-notation-spec.md:224` | 「i18n を通らない画面へは `web/src/lib/ja-label.ts` が同じ `ja.json` から日本語を配る」 | `lib/ja-label.ts` は消した。全画面 ・書き出しが i18n を通る。日本語を固定で引く本番の箇所は 2 つだけ（外部の AI へのプロンプトのカテゴリ名 ・キーボードの旧い保存値の照合。どちらも `ja.json` を直に引く） |
| `docs/design/03-data-model.md:1026` | 「語彙の SSOT は `OKI_TECH_TYPE_LABELS`」 | `OKI_TECH_TYPE_LABEL_KEYS`（`web/src/constants/oki.ts`。日本語の写しは撤去） |
| `docs/design/05-screen-design.md:623` | `OKI_ATTACK_TYPE_LABELS` ・`OKI_TECH_TYPE_LABELS` ・`OKI_USES_DR_LABEL` ・`OKI_NO_GAUGE_LABEL` | 各 `*_LABEL_KEY(S)` |
| `docs/design/05-screen-design.md:644` | 「既存 SSOT（項目6 の `OKI_TECH_TYPE_LABELS`）」 | `OKI_TECH_TYPE_LABEL_KEYS` |

- 撤去した写しの全数＝完了報告 §2.6。

### §1-8 レシピの修飾フラグのバッジ（§9.4-3 (b)）

- `RecipeText` のバッジの語は `serverText` → `labelKey` で引き直して画面の言語で出す（`recipeDisplay.ts` の `flagLabelKey`）。**照合は `serverText` のまま**。
- **範囲外のまま**: `title`（ホバー）・書き出し ・コピー ・確定反撃 ・ゴミ箱の詳細のレシピの素の文字列 ・非技ステップの語（生ラッシュ等）。英語の見張り（E2E）からは `data-i18n-data="recipe"` ／ `data-i18n-data-attrs="title"` の印で外し、外した数を毎回出力に出す（`web/e2e/support/no-japanese.ts`）。

---

## §2 契約・設計に反する独自判断

### §2-1 システムタグ（マイコンボの状態 3 件）の名前を画面の言語で出した（指示書 §1.3 の範囲外の追加。**開発者が追認した＝2026-11-03**）

- **何に反したか**: 指示書 §1.2 に無い追加（チェックリスト N-1 ・`AGENTS.md` §10「設計書に記載のない機能を勝手に追加しない」）。`D-1208` #8（データの名前は訳さない）とも緊張がある。
- **なぜ**: 本サブの E2E（英語でタグ管理を開く）が「使用中」「練習中」「頻度低下」を検出した。これらはアプリが利用者ごとに作る固定の名前で、マイコンボの画面では既に状態の語（`MYCOMBO_STATUS_LABEL_KEYS`）で英語に出ている。`D-1240`（組み込みプリセットの名前は言語で切り替える）と同じ型と判断した。
- **実装**: `tagDisplayName`（`web/src/features/tag/displayName.ts`）。`category = mycombo_status` かつ名前が `MYCOMBO_STATUS_TAG_NAMES` の 3 つなら状態の語。当てた面＝タグ管理の表 ・削除の確認 ・`TagBadgeList` ・`TagSelector` ・一覧のタグの絞り込み。**DB は変えず、照合は日本語の名前のまま**。利用者のタグは訳さない。
- **開発者の決定（2026-11-03・対話）**: **残す（追認）**。⇒ 親は受理の手番で `DES-005` のタグ管理 ・マイコンボの節に「システムタグの名前は画面の言語（DB の名前は日本語のまま）」を明文化してほしい（§6 のチェックリストの該当行）。

### §2-2 fetchJSON の読み込みの失敗の日本語の見え方が変わった

- 着手前は生の `HTTP 500: {json}` を出していた。⇒ 日本語ではサーバの文面へ変わる。`M51-02b` §2-1 と同型（開発者が 02b の Plan で選んだ形を 7 画面へ広げた）。**指示書 §4.5 の「ja はサーバの文面」に従った結果**だが、`ja` の見え方が変わるため挙げる。

---

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 ウィザードの外の英語の既定 | (a) Step 4 の初期選択だけ |
| §9.4-2 ヘッダの言語の切り替えの形 | (b) アイコンから開く |
| §9.4-3 レシピのサーバの語 | (b) 修飾フラグのバッジだけ |

### §3-2 推測で進めた点（指示書 §9.2）

- `en` の文言（組み込みプリセットの英語名 ・`header.*` ・`comboEditor.formError.*` ・`errors.api.combo_not_in_trash`）・キーの名前 ・ヘッダのボタンの見た目（`Globe` ＋ 言語のコード）。
- 組み込みプリセットの名前の `ja` を空文字（＝DB の名前）にした（日本語の見え方を 1 文字も変えないため）。
- ゴミ箱のフックは `ApiError`（`features/combo/api.ts`）を投げる形にした（新しい型を作らない）。
- 解決関数の既定の引数（日本語固定）を外して必須にした。⇒ 型検査が既定に頼っていた本番の呼び出しを 2 つ拾った（詳細画面のマス数の単位「マス」が英語でも出ていた。直した）。
- E2E が拾った取りこぼしを 2 件直した（比較表 ・ゲーム更新の影響コンボのキャラ名が `name_ja` 固定）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 `M51-03`（中国語 ・韓国語）への申し送り＝言語を足すときに触る箇所の今の全数

| 箇所 | 何を足すか |
|---|---|
| `web/src/lib/language.ts` の `SUPPORTED_LANGUAGES` | 言語のコード（ブラウザの言語からの推定 ・保存値の読み取りが自動で追随） |
| `web/src/lib/i18n.ts` | ロケールの JSON の読み込み |
| `web/src/locales/<lang>.json` | 全キー（`ja` で空文字のキー＝`errors.api.*` の一部 ・`errors.val*` ・`preset.builtin.*.name` は「サーバの文面 ／ DB の名前を出す」の意味。新しい言語でどうするかを決める要あり） |
| `web/src/components/Header.tsx` の `LANGUAGE_LABEL_KEYS` | 言語名のキー（設定 ・ウィザードは選択肢を直書きで 2 つ並べている＝`features/config/SettingsSectionBasic.tsx` ・`features/wizard/Step02Language.tsx`。3 面とも足す） |
| `settings.basic.language<Lang>` | 言語名（自称。`no-japanese-in-en.test.ts` の例外の表も） |
| `web/src/lib/character-sort.ts` の `collationLocale` ・`characterDisplayName` | キャラ名の言語（今は `ja` ／ それ以外＝`name_en`） |
| `web/src/features/wizard/initialPreset.ts` の `LANGUAGE_DEFAULT_PRESET_CODE` | 初回の既定のプリセット（今は `en`＝`srk` だけ） |
| `web/src/features/combo/customStates.ts` の `toCustomStateLocale` | キャラ固有状態の名前の言語 |
| `web/src/lib/api-error-message.ts` の `VAL_PATTERNS` | 値を差し込む訳文（言語に依らない。キーだけ足す） |
| 英語の見張り（`web/src/locales/no-japanese-in-en.test.ts` ・`web/e2e/support/no-japanese.ts`） | 新しい言語向けの同型の見張り（文字の範囲を言語ごとに決める要あり。中国語は漢字が日本語と重なる） |
| `scripts/check-ui-japanese-literals.sh` | 直書きの検査は日本語の文字の範囲だけを見る（中国語 ・韓国語の直書きは見ない） |

### §4-2 followup の候補（設計卓が §J ・本表へ足すかを決める）

| スラッグ案 | 何が起きるか | 根拠 | 割付の候補 | 新規/更新 |
|---|---|---|---|---|
| `preset-surfaces-watch-variable-names` | `displayName.surfaces.test.ts` の直描きの検出は変数名（`p` ・`preset` ・`base` ・`created` ・`deleting`）に依る。別名（`item.name` 等）で直に描くと見落とす | レビュー 低-2 | 改善レーン | 新規 |
| `combo-not-in-trash-ja-message` | `errors.api.combo_not_in_trash` の `ja` は空＝サーバの文面だが、サーバの文面が英語（`internal/api/combo/permanent_delete_handler.go:27`）。日本語の利用者に英語が出る（着手前から同じ）。画面からは届きにくい（ゴミ箱の外のコンボを完全削除する経路） | レビュー 低-5 | 任意 | 新規 |
| `recipe-japanese-in-en`（既存の更新） | ③ のうち修飾フラグのバッジは本サブで英語にした（§1-8）。残り＝`title` ・書き出し ・コピー ・確定反撃 ・ゴミ箱の詳細の素の文字列 ・非技ステップの語 | §1-8 | 英語の技名の構想と一緒に | 既存の更新 |

- 閉じられる followup（設計卓の判断）: `header-language-switch-missing` ・`header-nav-links-not-i18n` ・`builtin-preset-name-bilingual` ・`starter-move-notation-for-en`（初期の既定の部分）・`wizard-first-run-for-non-japanese` ・`ja-label-removal-and-type-home` ・`e2e-no-japanese-support-unify` ・`e2e-setup-edit-en` ・`punish-recipe-server-words-en`（バッジの部分のみ。素の文字列は残る）。`combo-zod-default-english-messages-on-screen` は処遇なし（本サブは `{ error }` の文言だけ）。

### §4-3 リリースノートの原稿（1 行）

- 英語を選んだとき、コンボ一覧 ・マイコンボ ・詳細 ・比較 ・ゴミ箱 ・タグ ・設定 ・初回ウィザードが英語で出るようになり、画面上部のアイコンから言語を切り替えられるようになりました（英語では組み込みのプリセットが英語名で出て、初回の既定は SRK 記法になります）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 647f36c HEAD -- migrations internal cmd docs/design docs/handover/followup-backlog.md` は空。
- `presets.name` ・`tags.name`（DB のデータ）は不変（表示の関数だけ）。
- `M53-08` の表のテスト（`features/combo/schema.behavior.test.ts` ・`schema.test.ts` ・`constants/combo-damage.test.ts`）の `ja` の期待は不変（先頭に `import "@/lib/i18n";` を足しただけ）。
- `useTagFormDialog.ts:57-58` ・`tagApi.ts:80` の行の中身は不変。
- 既存の E2E は `locale: "ja-JP"` のまま緑（段 (ii)＝完了報告 §5.4）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-005` §4.1 共通ヘッダの表「言語切替」＝§1-2 の as-built（注記「実装のヘッダには無い」を外す）
- [ ] `DES-005` §5.1 ウィザード Step 3 ・4＝§1-4（英語なら初回だけ `srk`。初期化済みでは書き換えない）
- [ ] `DES-005` §5.10 ・§5.11 ・§5.16＝組み込みプリセットの名前は画面の言語（§1-3）
- [ ] `DES-006` §11.3＝`apiErrorReason` の適用の経路（§1-5）
- [ ] `DES-004:224` ・`DES-003:1026` ・`DES-005:623` ・`:644`＝§1-7 の失効した行
- [ ] `DES-005` のタグ管理 ・マイコンボ＝システムタグの名前は画面の言語（§2-1。開発者が追認済み）
- [ ] `web/CLAUDE.md` §1 #14 の根拠の列へ本 CHANGE の番号（書き手 3 面は製造が直した）
- 番号は起票時に registry で採番。マイグレの消費なし。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映＝設計担当）。

- **「日本語固定の既定の引数」は、英語化のあとで本番の取りこぼしを隠す**。既定に頼った呼び出しは型検査でも E2E でも見えない（画面が出るので）。⇒ i18n の解決関数は既定を持たせず必須にし、型検査に呼び出しの全数を拾わせる（本サブで 2 件見つかった）。
- **E2E の見張りの「除き方」を広げる前に、残ったものが本当に範囲外かを確かめる**。本サブでは英語の見張りに残った 3 種（キャラ名 ・システムタグ ・言語名）のうち 2 種が本物の取りこぼしだった。範囲外のものは文字列で除かず、要素に印（`data-i18n-data`）を付けて「データ」と明示し、外した数を毎回出力に残す。
- **行番号で引かれているファイルを直すときは、import を足さない形を先に探す**（再 export ・既存の import 行の書き換え）。直した後に `sed -n <行>p` で中身を確かめる。
