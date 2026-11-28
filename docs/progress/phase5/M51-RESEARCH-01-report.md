# M51-RESEARCH-01 調査レポート: 他言語対応の前の棚卸し（日本語のハードコード ・言語の仕組み ・データの名前 ・CJK の表示）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M51-RESEARCH-01-i18n-inventory.md` v1.0.0 |
| 基準 commit | `f9f3f6b`（Merge pull request #394） |
| ブランチ | `claude/sharp-pasteur-6hgogd` |
| 調査日 | 2026-10-23 |
| 調査モード | 自動（開発者の選択） |
| 性質 | read-only。事実の列挙だけで、直し方は書かない（指示書 §0.3） |

---

## 0. 要旨

1. A-1：`web/src` のテスト以外の `.ts` / `.tsx` 395 本のうち 78 本に、ロケールの外の「画面に出る日本語」がある。文字列ノードで 974 件、行で 879 行。このほかに、`jaLabel`（`ja.json` の日本語を固定で引く関数）の呼び出しが 9 ファイル 52 箇所ある。
2. A-2：直書きが当たる画面は 18 画面（ルート）。多い順にコンボ登録・編集エディタ、セットプレイ編集、他から引っ越し、確定反撃マイリスト・サーチ、取込、プリセットの 2 画面、技マスタ編集。英語を選んで開いた実画面では、エディタで約 120 件、プリセット編集で約 210 件の日本語が残った。
3. B：あり。API のエラー・検証の `message` は日本語で、画面の多くはそれをそのまま描いている。Go のテスト以外の日本語リテラルは 710 件。トレイ・MessageBox・起動時の案内は日本語固定で、日英併記はスキーマ関係の一部だけ。配布物の `README.txt` も日本語のみ。
4. C：言語を 1 つ足すときに触る箇所は、実装が 10 箇所（7 ファイル）、ロケールの検査が 5 ファイル。サーバ側の Go が 2 箇所（highlight の ja / en）。言語はどこにも保存されていない。再読み込みすると日本語へ戻る。
5. 設計との食い違い：`DES-002` §5.4（「設定ファイルに保存」「ブラウザの言語から推定」「未対応言語は英語にフォールバック」）は、どれも実装と合っていない。今の実装は `lng: "ja"` ・`fallbackLng: "ja"` で、言語を保存しない（§8-1）。

---

## 1. 調べ方

### 1.1 基準と環境

- 基準 commit：`f9f3f6b`。`git status` はレポートを書く前の時点で clean。
- 環境：クラウドの Linux コンテナ。Node v22.22.0、TypeScript は `web/node_modules/typescript`、Go 1.26 系。
- 画面の確認（A-6）：使い捨ての設定と DB を scratchpad に置いて起動した。
  - バックエンドは `go build -o <scratchpad>/run/tp ./cmd/tacpendium`（port 47555）。
  - フロントは `cd web && VITE_API_PORT=47555 pnpm exec vite --port 5399 --strictPort`。
  - Chromium（`/opt/pw-browsers/chromium-1243`）を `playwright-core` から直接動かした。
  - dev の DB ・`config.toml` には触れていない。確認後に両プロセスを止めた。
- 既存テストの実行（読むだけ）：`cd web && pnpm exec vitest run src/locales` → 5 files / 40 tests、すべて passed。

### 1.2 日本語の判定の範囲

- 画面（TS）の判定：`[぀-ゟ゠-ヿ一-鿿々〆〤！-～　-〿・]`
  - 内訳はひらがな ・カタカナ ・CJK 統合漢字 ・々〆 ・全角英数記号 ・和文の約物（「」（）、。〜 ・中黒 ・全角空白）。
  - 既存の `no-japanese-in-en.test.ts:26` の `JAPANESE` とほぼ同じ範囲だが、`㐀-䶿`（拡張 A）は入れていない。
- 範囲の外の記号（○ ・× ・✓ ・✗ ・※ ・①〜⑳）は別に grep した（§2.6）。
- サーバ（Go）の判定は副調査で行った。正規表現は `[ぁ-んァ-ヶー一-龯々〆〤「」『』（）・、。！？：～]`（§3）。

### 1.3 使ったコマンド（逐語）

すべて scratchpad の自作スクリプトで、リポジトリには置いていない。

```bash
# A-1: TypeScript の AST で文字列リテラル ・テンプレートの断片 ・JSX テキストを拾う(コメントは別に数える)
node <scratchpad>/scan-ja.cjs web <scratchpad>/ja.json
#  対象: web/src 配下の *.ts / *.tsx 全 657 本(うちテスト以外 395 本)
#  テストの判定: パスに .test. / .spec. を含む
#  開発用の判定: export-test-helpers.ts / *.fixture.ts

# A-2: import の推移閉包で、各ファイルがどのページ(src/pages/*.tsx)から届くかを出す
node <scratchpad>/graph.cjs web <scratchpad>/ja.json <scratchpad>/graph.json
node <scratchpad>/classify.cjs <scratchpad>/ja.json <scratchpad>/graph.json <scratchpad>/prod.json

# A-3: テンプレート式 ・+ 連結 ・JSX で日本語テキストと {式} が同じ要素に並ぶもの
node <scratchpad>/assemble.cjs web <scratchpad>/prod.json <scratchpad>/assemble.json

# A-5: 判定範囲の外の記号
LC_ALL=C.UTF-8 grep -rnP "[①-⑳※×○●△▲✓✗✔✖]" --include=*.ts --include=*.tsx web/src | grep -v "\.test\." | LC_ALL=C.UTF-8 grep -vP "[ぁ-ヿ一-鿿]"

# A-6: 英語へ切り替えてから、クライアント側の遷移で各ルートを開き、テキストノードと aria-label ・placeholder ・title を拾う
OUT=<scratchpad>/probe2.json node <scratchpad>/probe.mjs /combos /combos/new /combos/1/edit /combos/1 /combos/1/setups/new /setups/1 /trash /tags/manage /mycombo /compare /health /wizard /settings /moves/edit /import/combo /import/combo/helper /punish/search /punish/list /presets /presets/1/edit /game-update/combos

# C 系
grep -rn "changeLanguage\|i18n.language\|\.language\b\|navigator.language\|lang=" web/src --include=*.ts --include=*.tsx
grep -rn "Intl\.\|toLocaleString\|toLocaleDateString\|toLocaleTimeString\|localeCompare\|Collator" web/src --include=*.ts --include=*.tsx
grep -rn 'startsWith("en")\|=== "en"\|=== "ja"\|"ja" | "en"\|ja\.json\|en\.json' web/src --include=*.ts --include=*.tsx
grep -rn "jaLabel" web/src --include=*.ts --include=*.tsx | grep -v "\.test\."
```

- `<scratchpad>` は `/tmp/claude-0/-home-user-combomgr/29f578a8-dab6-5435-8a69-36eb05fe82b4/scratchpad`（セッション終了で消える）。
- B ・D ・E の一部は副調査が集計した。使ったものは次のとおり。
  - Go の字句解析器（`go/scanner`）を使う自作ツールで、STRING トークンだけを拾う。
  - migrations 15 本を in-memory の SQLite に当てて SELECT する Python スクリプト（`python3 -I`）。
  - grep。
- 副調査の数は、本文で使う前に要所を実コードで確かめた。確かめた箇所は次のとおり。
  - `NAV_LINKS`、`i18n.ts`、`customStates.ts`、`labels.ts`。
  - `character-sort.ts`、`startup_schema.go:293-294`、`internal/model/tag.go:17-19`。

### 1.4 走査の語の 5 つの形（playbook §4.78）

本調査は「日本語が残っている箇所の全数」を数える。数え方は語ではなく文字の範囲なので、語の形による取りこぼしは起きない。そのうえで 5 つの形を次のように当てた。

| 形 | 当て方 | 結果 |
|---|---|---|
| (1) 式 | 文字の範囲（§1.2）で AST の全リテラルを判定 | §2 |
| (2) 意味の語 | 日本語の語を足す経路が他にもあるかを見た。`jaLabel`（`ja.json` 由来の日本語を固定で配る）と、サーバの `message` の素通し | §2.1 の注・§3.1 |
| (3) 語幹 | 文字単位の判定なので不要 | — |
| (4) 件数の語 | 単位の語「件」「行」「ステップ」「文字」「マス」「F」「本」を A-3 の組み立てとして拾った | §2.4 |
| (5) 構造の前提 | 範囲の外の記号（○ ・× ・✓ ・✗ ・※）と、中黒 ・全角コロン ・＋の区切り（`join("・")` 等） | §2.4 ・§2.6 |

---

## 2. A 画面のハードコード

### 2.1 A-2 画面ごとの表（先に）

列の意味は次のとおり。

- 届く件数：そのページから import をたどって届くファイルにある日本語の総数。共通部品は、届く全ページに重ねて数えている。
- 専有：そのページだけから届くファイルにある数。
- 実画面：英語を選んで開いたとき、ヘッダのナビを除いて日本語が出た項目の数（§2.7。データの名前を含む）。

| ページ（ルート） | 届く件数（ノード / 行） | 専有（ノード / 行） | 実画面（英語選択時） |
|---|---|---|---|
| `ComboEditorPage`（`/combos/new` ・`/combos/:id/edit`） | 469 / 437 | 174 / 162 | 123 / 124 |
| `SetupEditorPage`（`/combos/:id/setups/new` ・`/setups/:id`） | 252 / 234 | 10 / 10 | 18 / 18 |
| `IntakeHelperPage`（`/import/combo/helper`） | 218 / 198 | 92 / 77 | 39 |
| `PunishListPage`（`/punish/list`） | 186 / 179 | 66 / 62 | 13 |
| `ComboListPage`（`/combos`） | 149 / 139 | 0 / 0 | 5 |
| `MyComboPageRoute`（`/mycombo`） | 147 / 137 | 0 / 0 | 4 |
| `PunishSearchPage`（`/punish/search`） | 131 / 126 | 64 / 61 | 15 |
| `ComparePage`（`/compare`） | 92 / 91 | 1 / 1 | 1（コンボを足していない状態） |
| `ComboDetailPage`（`/combos/:id`） | 90 / 89 | 1 / 1 | 5 |
| `GameUpdateCombosPage`（`/game-update/combos`） | 89 / 86 | 0 / 0 | 1 |
| `TrashComboDetailPage`（`/trash/combos/:id`） | 86 / 85 | 0 / 0 | 開いていない |
| `TrashPage`（`/trash`） | 85 / 84 | 1 / 1 | 1 |
| `ComboImportPage`（`/import/combo`） | 98 / 83 | 74 / 59 | 8 |
| `MovesEditGridPage`（`/moves/edit`） | 69 / 67 | 45 / 43 | 5（キャラ未選択の状態） |
| `PresetEditPage`（`/presets/:id/edit`） | 53 / 51 | 29 / 27 | 211 |
| `PresetListPage`（`/presets`） | 63 / 50 | 50 / 37 | 15 |
| `TagManagementPageRoute`（`/tags/manage`） | 20 / 20 | 0 / 0 | 4 |
| `SettingsPage`（`/settings`） | 13 / 13 | 0 / 0 | 3 |

- 0 件だった画面は次の 4 つ。
  - 届く件数が 0：`HomePage`（`/`）・`HealthCheckPage`（`/health`）・`WizardPage`（`/wizard`）。
  - 実画面も 0：`/health` ・`/wizard`（§2.7）。`/` は `/combos` へ遷移した。
- 届く件数は「描かれる数」ではない。import が届いても、その画面で描かれない定義が含まれる。例として `labels.ts` は冒頭で「エディタだけが読む」と明記している（`features/combo/labels.ts:1-5`）。描かれた数は実画面の列を見ること。
- 実画面の数には、利用者データ ・seed の日本語（キャラ名 ・プリセット名 ・技の表記 ・タグ名）を含む。内訳は §2.7。
- 共通部品（2 画面以上から届くもの）の件数（行）：

| 共通部品 | 行 | 届くページ数 | t() の使用 |
|---|---|---|---|
| `constants/punish.ts` | 39 | 3 | なし |
| `features/gamepad/components/GamepadRecipeReadout.tsx` | 37 | 2 | なし |
| `features/combo/labels.ts` | 35 | 11 | なし |
| `features/gamepad/components/GamepadCalibrationDialog.tsx` | 25 | 2 | なし |
| `features/keyboard/components/KeyboardBindingDialog.tsx` | 23 | 2 | なし |
| `constants/modifier-flag.ts` | 17 | 11 | なし |
| `features/combo-io/export-model.ts` | 14 | 3 | なし |
| `features/gamepad/logicalButtons.ts` | 14 | 2 | なし |
| `components/Header.tsx` | 13 | 16 | あり（ナビ以外） |
| `features/combo-io/export-items.ts` | 13 | 3 | なし |
| `features/combo/components/ModifiersEditor.tsx` | 11 | 2 | あり |
| `features/keyboard/excludedKeys.ts` | 9 | 2 | なし |
| `features/moves/types.ts` | 9 | 15 | なし |
| `features/setup/components/SetupRecipeEditor.tsx` | 9 | 2 | あり |
| `constants/mycombo.ts` | 7 | 8 | なし |
| `features/combo/customStates.ts` | 7 | 8 | なし（`ja` / `en` を持つ表） |
| `features/combo-io/export-image/capture.ts` | 5 | 2 | なし |
| `features/combo-io/clipboard.ts` | 4 | 3 | なし |
| `features/combo-io/export-layout/ComboExportDocument.tsx` | 4 | 2 | なし |
| `features/gamepad/shortcut.ts` | 4 | 2 | なし |
| `features/keyboard/components/KeyboardStatusControl.tsx` | 3 | 2 | なし |
| その他 2 画面以上の部品 13 本 | 各 1〜2 | 2〜15 | — |

- ファイル単位の件数（行）の上位：
  1. `pages/IntakeHelperPage.tsx` 69
  2. `ComboEditorBasicFields.tsx` 52
  3. `pages/ComboImportPage.tsx` 52
  4. `PunishTree.tsx` 46
  5. `ComboEditor.tsx` 43
  6. `constants/punish.ts` 39
  7. `MoveEditGrid.tsx` 38
  8. `GamepadRecipeReadout.tsx` 37
  9. `labels.ts` 35
  10. `PunishList.tsx` 35
- 日本語を持つ 78 ファイルのうち、`useTranslation` か `t("…")` を使っているのは 18 本。同じファイルの中で i18n と直書きが混ざっている。

> 注（`jaLabel` の経路）：次の 9 ファイルが、`ja.json` の値を固定の日本語として画面へ配っている。合計 52 箇所で、AST の文字列リテラルには出てこないため、上の件数に含まれていない。
> - `constants/field-requirement.ts` ・`constants/oki.ts` ・`constants/combo-list.ts`
> - `features/combo-io/export-model.ts` ・`ComboEditorBasicFields.tsx` ・`DuplicateRealtimeWarning.tsx`
> - `features/combo/utils.ts` ・`features/combo/recipeDisplay.ts` ・`features/tag/components/TagSelector.tsx`
>
> 根拠は `lib/ja-label.ts:1-12`。「i18n を通らない画面〔コンボ登録・編集エディタ / 確定反撃マイリスト / PDF・画像出力〕へは、ここから日本語を固定で配る」とある。

> 注（設計が直書きを定めている面）：`DES-005` は次の面を「固定 ja」と定めている。
> - `DES-005` §5.13（1527 行）：編集欄（§5.7）・エクスポート（§5.13）のラベル。
> - `DES-005` §5.19（2014 行）：他から引っ越しは「i18n キーは追加しない」。
> - 同 §5.13 系（1586 行）：エクスポート文書内のラベル。
>
> 一方 `DES-002` §5.4 は「UIテキストはすべて翻訳キー経由で参照し、ハードコードしない」と書く（§8-2）。

### 2.2 A-1 種類ごとの全数

母集団は `web/src` のテスト以外の `.ts` / `.tsx` 395 本（開発用 2 本を除く）。

| 種類 | ノード | 行 | 画面に出るか |
|---|---|---|---|
| 画面の文（JSX テキスト：見出し ・本文 ・ボタンの中身 ・ラベル） | 388 | 360 | 出る |
| 定数のラベル ・文言（表の値。§2.5） | 196 | 194 | 出る（引く画面による） |
| その他の文言（三項演算の分岐 ・変数に入れたボタン名 ・本文の断片など） | 167 | 141 | 出る |
| トースト（`toast.success` / `error` / `info` / `warning`） | 61 | 50 | 出る |
| `aria-label`（`aria-label` / `ariaLabel` の属性） | 56 | 52 | 支援技術に出る |
| 記号 ・単位（「・」「：」「／」「＋」「〜」「（」「）」だけの断片） | 34 | 26 | 出る |
| ラベル属性（`label=` / `legend=`） | 26 | 24 | 出る |
| プレースホルダ | 21 | 21 | 出る |
| エラー（`throw new Error` の文。クリップボード ・画像 ・PDF の出力） | 10 | 8 | 出うる（呼び手がトーストへ流す） |
| `title` | 8 | 8 | 出る（ホバー） |
| エラー（検証。zod の `message`。`features/combo/schema.ts`） | 6 | 6 | 出る |
| 確認ダイアログ（`window.confirm`） | 1 | 1 | 出る（`GamepadCalibrationDialog.tsx:348`） |
| 小計（出る ・出うる） | 974 | 879 | — |
| 開発用（`console.warn`） | 6 | 3 | 出ない（`ModifiersEditor.tsx:53` ・`RecipeBuilder.tsx:92` ・`SetupRecipeEditor.tsx:115`） |
| 開発用（Provider の外で使ったときの `throw`） | 5 | 5 | 出ない（`NavigationGuardProvider.tsx:84` ほか） |
| 照合用（入力の解決に使う正規表現の断片） | 3 | 3 | 出ない（`inputResolution.ts:384,386,393`） |
| 合計 | 988 | 890 | — |

- ノードは AST のノード単位で数えた。テンプレートの断片は、1 つの式でも断片ごとに 1 件になる。行は `ファイル:行` の重複を除いた数。
- 種類は機械で振り分けた（`classify.cjs`。toast ・属性名 ・呼び出し名 ・置き場で判定）。「その他の文言」と「定数のラベル ・文言」の境界は、置き場と変数名による近似である。
- 照合用に近いものとして、`MYCOMBO_STATUS_TAG_NAMES`（`constants/mycombo.ts:30-33`「使用中 / 練習中 / 頻度低下」）がある。表示ではなく、DB のタグ名と一致するかの比較に使われている（`ComboTableRow.tsx:337`、`useMyComboStatusTags.ts:33-34`）。上の表では「定数のラベル ・文言」に入れてある。
- テストとコメント（別に数えた）：
  - テストファイル：日本語のノード 6532 件。
  - 開発用ファイル（`export-test-helpers.ts` ・`seedRoster.fixture.ts`）：5 件。
  - コメントのうち日本語を含む行：テスト以外 9537 行、テスト 4965 行。

### 2.3 A-1 の全件

全件の一覧（ファイル ・行 ・種類 ・断片）は scratchpad の `prod.json` に出した。セッション終了で消えるため、再現はコマンド（§1.3）で行う。以下は直書きの量が多いファイルの要点で、画面ごとの細目は §2.1 の表と §2.7 にある。

- `components/Header.tsx:27-48`：ナビ 11 本（`NAV_LINKS`）・`:165` `aria-label="メニューを開く"`。
- `features/combo/components/ComboEditor.tsx`：
  - トースト 14（`:671,692,801,809,810,814,817,899,916,928,1075,1082,1555` ほか）。
  - エラー表示用の欄名の表 `FIELD_LABELS`（`:1824-1849`）。
  - 遷移先の呼び名（`:769-774`）・保存ボタン（`:1443`）。
- `features/combo/components/ComboEditorBasicFields.tsx`：
  - 節 ・欄のラベル ・`aria-label` ・プレースホルダ 52 行（`:601-1498`）。
  - 選択肢の表（`:207-209` 入力方式、`:249-250` はい / いいえ）。
  - 確認の文（`:239-244`）。
- `features/punish/components/PunishTree.tsx` ・`PunishList.tsx` ・`HiddenItemsPanel.tsx`：トースト ・`aria-label` ・プレースホルダ ・件数つきの見出し。
- `features/gamepad/*` ・`features/keyboard/*`：
  - 物理入力の案内 ・未解決の理由（`GamepadRecipeReadout.tsx:36-78`）。
  - ボタン名（`logicalButtons.ts:129-148`）・操作名（`shortcut.ts:97-100`）・登録できないキーの理由（`excludedKeys.ts:36-48`）。
- `features/moves/MoveEditGrid.tsx`：列名（`:310-319`）・`aria-label`（`:174-222`）・`title`（`:240-245`）・トースト。
- `pages/IntakeHelperPage.tsx`：
  - 画面全体（見出し ・手順 ・例文 ・表の見出し ・結果の文言）。
  - AI へ渡すプロンプトの本文は `features/intake/prompt.ts:16-150` で、利用者がコピーして外部の AI へ貼る文字列。
- `pages/ComboImportPage.tsx`：画面全体（重複時の扱いの選択肢 ・プレビュー ・結果）。
- `pages/PresetListPage.tsx` ・`PresetEditPage.tsx` ・`features/preset/components/*`：トースト ・見出し ・確認ダイアログ。
- `features/combo-io/*`：
  - 出力の項目名（`export-items.ts:41-59`、`ExportDialog.tsx:328` がダイアログでそのまま描く）。
  - 出力文書のラベル（`export-model.ts:153-225`）・クリップボードの HTML ・TSV の見出し（`clipboard.ts:52,90`）。

### 2.4 A-3 文字列を組み立てている箇所

| 形 | 件数 | ファイル数 | 例 |
|---|---|---|---|
| テンプレートリテラルに日本語の断片（`console.warn` を除く） | 68 | 33 | `ComboEditor.tsx:809` `` `「${opponentLabel}」への確定反撃を登録しました(始動技: ${starterLabel})` `` ／ `schema.ts:20` `` `${min}以上の値を入力してください` `` ／ `PresetListPage.tsx:58` `` `「${name}」を作成しました` `` |
| `+` 連結 | 2 | 2 | `capture.ts:40-42` ／ `PresetListTable.tsx:10-11` |
| JSX で日本語テキストと `{式}` が同じ要素に並ぶ | 75 | 24 | `PunishTree.tsx:472` `発生 {st.startup} F` ／ `ComboImportPage.tsx:277` `{n} 行中 {m} 行を取込対象に選択中` ／ `PunishTree.tsx:594` `今だけ隠しているもの: 始動技 {n} 件・コンボ {m} 件` |
| 区切りの直書き（`join` / 条件の区切り） | 6 | 5 | `ColumnVisibilityMenu.tsx:73` `join("・")` ／ `ExportDialog.tsx:229,233` `join("・")` ／ `GamepadRecipeReadout.tsx:136,290` `join(" ＋ ")` ／ `customStates.ts:357` `locale === "en" ? ": " : "："` |

- JSX の列は機械で 76 件を検出した。そのうち `ComboEditor.tsx:1544` はコメントだけの子要素による誤検出なので、除いて 75 件。
- 組み立ての中の単位の語：「件」（多数）・「行」・「行目」・「ステップ」・「文字」・「マス」・「F」・「本」・「#」。
  - 「F」は ASCII だが、日本語の文の中で使われている（`PunishTree.tsx:472,475,643`）。
- 助詞を差し込む形：
  - `ACTION_OUTCOME_LABEL`（`GamepadRecipeReadout.tsx:47-50`）。「しました」「する対象がありません」「はこの面では行えません」を操作名の後ろに連結している。
  - `ComboEditor.tsx:1561`。`続行（{pendingNavigateLabel} へ移動）`。
- ロケールの中の値を連結するもの（`okiTechAndGaugeLabel`、`formatStarterStatus` 等）は `composed-en.test.ts` が英語ロケールで組み立てて見ている（§4.4）。本節の数には入れていない。

### 2.5 A-4 定数のファイルに置かれた日本語

| ファイル | 定数 | 値の数 | バックエンドの列挙と対か | 引く画面（import 元） |
|---|---|---|---|---|
| `constants/modifier-flag.ts:45-95` | `MODIFIER_FLAGS_COMMON` ・`_RETIRED` ・`MODIFIER_OD_VARIANT_FLAGS` | 11 ・3 ・3 | 対（値は `internal/service/notation/resolver.go` の修飾フラグ。`model/` ではない） | `RecipeBuilder` ・`ModifiersEditor` ・`ModifierOdVariantFields` ・`SpecialMovePanel` ・`recipeDisplay` ・`labels.ts` |
| `constants/move-warning.ts:13-14` | `WARNING_LABEL_JA` | 2 | 対（`internal/service/movewarning/movewarning.go` の `total_null` ・`extra_throw`） | `MoveEditGrid` |
| `constants/mycombo.ts:12-33` | `MYCOMBO_STATUS_LABELS` ・`_REMOVE_LABEL` ・`_TAG_NAMES` | 3 ・1 ・3 | 対（`internal/model/tag.go:7-19`。Go 側も既定のタグ名を日本語で持つ） | `MyComboStatusTabs` ・`MyComboStatusSelect` ・`ComboEditorBasicFields`（表示）。`ComboTableRow` ・`useMyComboStatusTags` ・`useMyComboStatusCounts` ・`MyComboPage`（タグ名の照合） |
| `constants/punish.ts:27-313` | ガード種別 ・経路 ・理由 ・判定 ・帰属のラベル、PC 版の生成の文言 | 41 ノード | ラベルの 5 表は対（`internal/model/punish.go`）。`MATERIALIZE_DAMAGE_SKIP_LABELS` の理由コードは `internal/service/combo/service.go` と対 | `PunishSearchPage` ・`PunishListPage` ・`PunishTree` ・`ComboEditor` |
| `features/combo/labels.ts:33-352` | `POSITION_LABEL_JA` ・`OPPONENT_STANCE_LABEL_JA` ・`HIT_TYPE_LABEL_JA` ・`OPPONENT_SIZE_LABEL_JA` ・`MODIFIER_NON_MOVE_TYPES` ・ゲージのラベルと注記 | 36 | 対（`internal/model/combo.go`）。`:56` に「語の源泉は ja.json であり、本表はそこからの写しである（label-keys.test.ts が一致を機械検査する）」とある | エディタ |
| `features/moves/types.ts:134-143` | `MOVE_CATEGORY_LABEL_JA` | 9 | 対（`internal/model/move.go`） | `PresetAliasEditor` ・`MoveEditGrid` ・`RecipeBuilder` ・`SetplayTargetPicker` ・`SetupRecipeEditor` ・`intake/prompt.ts` ・`IntakeHelperPage` |
| `features/combo/editorTabs.ts:34-38` | `COMBO_EDITOR_TAB_LABEL_JA` | 5 | 表示だけ | `EditorTabNav` ・`ComboEditor` |
| `features/combo-io/export-items.ts:41-59` | `EXPORT_ITEMS` | 13 | 表示だけ（出力の項目） | `ExportDialog`（i18n を使うダイアログの中でそのまま描く） |
| `features/combo-io/setup-parent-outcome.ts:21-23` | `SETUP_PARENT_OUTCOME_LABELS` | 3（うち日本語 1、記号 ○ ・×） | 表示だけ | `ComboImportPage` |
| `features/gamepad/logicalButtons.ts:129-148` | `DIRECTION_LABEL` ・`BUTTON_LABEL` | 14 | 表示だけ（フロントだけの論理ボタン） | パッド ・キーボードの部品 |
| `features/gamepad/shortcut.ts:97-100` | `ACTION_LABEL` | 4 | 表示だけ | `GamepadRecipeReadout` ・`keyboard/labels.ts` |
| `features/keyboard/excludedKeys.ts:36-48` | `EXCLUSION_MESSAGE` | 7 | 表示だけ | `KeyboardBindingDialog` |
| `features/combo/customStates.ts:318-333` | `STOCK_PHRASE` ・`OPTION_PHRASE` | 6（`ja` と `en` の対） | 表示だけ。言語の分岐を自前で持つ（§4.3） | 詳細 ・比較（i18n の面）・エディタ ・出力 |

- `web/src/lib/` にはテスト以外の日本語リテラルが 0 件。`lib/ja-label.ts` は `ja.json` を読むだけで、文字列を持たない。
- `web/src/constants/` の 4 本以外に、`combo-list.ts` ・`oki.ts` ・`field-requirement.ts` がある。この 3 本はリテラルを持たないが、`jaLabel` で `ja.json` から日本語の写しを作っている（§2.1 の注）。

### 2.6 A-5 数え方と、範囲の外の記号

- 数え方は §1.2 ・§1.3。走査の語の 5 つの形は §1.4。
- 判定の範囲の外の記号だけを持つリテラル（日本語の文字を含まないもの）は 11 箇所。
  - ✓ ・✗：`SearchableSelect.tsx:276` ・`export-model.ts:213` ・`ComboDetailMetadata.tsx:232` ・`CompareTable.tsx:56,58` ・`GamepadStatusBadge.tsx:46` ・`TagSelector.tsx:151`。
  - ○ ・×：`setup-parent-outcome.ts:21,23` ・`ComboImportPage.tsx:371`。
  - ※：`ModifiersSummary.tsx:63`。
  - ①〜⑳ だけのリテラルは 0 件。① ②（`PunishList.tsx:452,480,504`）は日本語の文の中にあり、§2.2 に入っている。

### 2.7 A-6 英語を選んで開いた画面

- 手順：
  1. `/settings` を開き、言語の `select` を `en` にした。
  2. `history.pushState` と `popstate` で、ページを再読み込みせずに各ルートへ移った。再読み込みすると日本語へ戻るため（§4.2）。
  3. テキストノードと `aria-label` ・`placeholder` ・`title` から日本語を拾った。
- データ：使い捨ての DB に、リュウのコンボ 1 本（id 1）とセットプレイ 1 本を API で作った。
- 結果（ヘッダのナビ 11 語はヘッダを描く全ページで出たので、下の数から除いた）：

| ルート | 日本語の項目数 | 内容の要点 |
|---|---|---|
| `/combos` | 5 | キャラのアバターの頭文字「リ」（データ）・レシピの技の表記「前方ステップ」「微歩き(前)」（プリセットのデータ）・「マイコンボから外す」（`MYCOMBO_STATUS_REMOVE_LABEL`）・`aria-label` 「メニューを開く」 |
| `/combos/new` | 123 | ほぼ全面。タブ名 ・節名 ・欄名 ・選択肢（位置 7 ・状態 3 ・ヒット種別 9 ・大きさ 4）・ゲージの欄名 ・マイコンボのステータス ・物理入力の案内 ・起き攻めの 12 変種 ・保存ボタン ・`aria-label` 多数。キャラ固有状態の名前「電刃錬気」（データ） |
| `/combos/1/edit` | 124 | `/combos/new` と同じに加えて、キャラ名「リュウ」・「編集モードでは変更不可」 |
| `/combos/1` | 5 | プリセット名（データ）・技の表記（データ）・「セットプレイ追加」（`ComboDetailPage.tsx:224` の直書き） |
| `/combos/1/setups/new` ・`/setups/1` | 18 ・18 | 節名 ・欄名 ・物理入力の案内 ・キーボードの案内 ・「▶ 全技一覧から選ぶ」 |
| `/trash` ・`/compare` ・`/game-update/combos` | 1 ・1 ・1 | `aria-label` 「メニューを開く」だけ（コンボの無い状態。比較は対象を足していない） |
| `/tags/manage` | 4 | タグ名「使用中」「練習中」「頻度低下」（DB のデータ） |
| `/mycombo` | 4 | ステータスのタブ「使用中」「練習中」「頻度低下」（`MYCOMBO_STATUS_LABELS`） |
| `/settings` | 3 | 「日本語」（`settings.basic.languageJa`。例外として許されている）・既定プリセットの名前（データ） |
| `/moves/edit` | 5 | 見出し ・説明 ・キャラ選択のプレースホルダ ・`aria-label` |
| `/import/combo` | 8 | 画面全体（見出し ・説明 ・欄名 ・プレビュー） |
| `/import/combo/helper` | 39 | 画面全体（見出し ・手順 ・例文 ・プレースホルダ） |
| `/punish/search` | 15 | 見出し ・前提と限界の告知 ・欄名 ・ガード種別 ・案内 |
| `/punish/list` | 13 | 見出し ・欄名 ・ガード種別 ・空の案内 |
| `/presets` | 15 | 見出し ・件数 ・節名 ・説明 ・プリセット名と見本（データ）・ボタン |
| `/presets/1/edit` | 211 | 見出し ・説明 ・ボタン ・技の分類名 ・技ごとの表記（データ） |
| `/health` ・`/wizard` | 0 ・0 | — |
| `/trash/combos/:id` | 開いていない | ゴミ箱にコンボが無い |

- `<html lang>` はどのルートでも `ja` のままだった（§4.6）。
- §2.1 の表との差：
  - 届く件数に比べて実画面の数が小さい画面がある。`/combos` は 139 行に対して 5、`/mycombo` は 137 に対して 4。日本語の多くが、ダイアログ ・展開 ・条件で出る要素や、その画面で描かれない共通定義にあるため。
  - 専有の列は、実画面の出方と同じ順に並んだ。
- 開いていない状態は次のとおりで、この中の日本語は実画面の数に入っていない。
  - トースト ・確認ダイアログ ・エラー表示。
  - 物理コントローラを接続した状態。
  - 出力の文書（PDF ・画像）。
  - 確定反撃の候補が出た状態。

---

## 3. B サーバ ・アプリの外側

母集団は `internal/` と `cmd/` のテスト以外の `.go` 270 本で、そのうち 63 本に日本語のリテラルがある（710 件。テストは 319 本中 291 本に 4263 件）。コメントは字句解析の段階で外れる。

| 用途（概算。パッケージと中身を読んでの分類） | 件数 |
|---|---|
| API の応答に載る（`internal/api/*` 249 ・`service/validation` 27 ・`service/setup` 12 ・`service/comboio` 15 ・`service/move` 2 ・`service/notation` 19 ・`model` 4） | 約 330 |
| 起動時の画面 ・MessageBox ・トレイ ・コンソール（`cmd/tacpendium` 74 ・`desktop` 15 ・`config` 7 ・`infra/datadir` 38） | 約 134 |
| ログだけ | 5 |
| 開発ツール ・内部用（`internal/seedgen` 176 ・`cmd/seedgen` 43 ・`migrationpin` 11 ・`testutil/dbtest` 13） | 243 |

### 3.1 B-1 API が返す、画面にそのまま出る文言

- エラーの形：
  - `internal/model/api_error.go:159-176` の `{"error":{"code","message","details?"}}`。
  - `NewAPIError(` の呼び出しはテスト以外で 246 箇所。そのうち 174 箇所は同じ行に日本語の `message` がある。
  - `code` は必ず付くが粗い。`internal_error` 60 ・`not_found` 32 ・`invalid_id` 28 ・`invalid_request` 26 など、1 つの code に複数の文面がつく。
- 検証の結果：
  - `internal/service/validation/result.go:35-38` の `code`（`VAL-C01` 等）・`field` ・`message`（日本語）。
  - 400 応答の `details.validations` に入る。既定の文言は「バリデーションエラーがあります」（`api_error.go:135`。実際に作成の API で返ってくることを確かめた）。
  - `"VAL-` を含むリテラルは 72 件。`validation/combo.go:200,235,396` は `%v` で内部のエラーを埋め込む。
- 取込（comboio）：
  - `service/comboio/types.go:103-165` の `Warnings []string` ・`Errors []string` ・`Reason string` に、専用のコード欄は無い。
  - 一部は本文にコードを埋め込む（`import.go:78` 「既存コンボ(ID %d)と重複(VAL-C02)」）。
- 告知：
  - データ移行の告知（`api/notice/handler.go:29`）は `message`（日本語。`infra/datadir/migrate.go:122-209` ほか）と、機械可読の `reason` ・`status` を持つ。
  - アプリ更新（`api/notice/app_update.go:41-42`）は `highlightJa` と `highlightEn` の 2 本を返す。
- 表記：`service/notation/resolver.go:17-18,55-83`（「{ディレイ}」「生ラッシュ」等）は、レシピの表示文字列として返る。
- 既定のタグ名：`internal/model/tag.go:17-19` 「使用中」「練習中」「頻度低下」は DB に保存される（§5.2）。
- 画面がどう出すか：
  - サーバの `message` をそのまま描く：
    - `combo/api.ts:197` ・`setup/api/setupApi.ts:39` が `body.error.message` を `Error.message` に入れる。それを次の箇所が描く。
      - `ComboListPage.tsx:331` ・`ComboDetailPage.tsx:198` ・`MyComboPage.tsx:378` ・`ComboDetailRecipe.tsx:78`
      - `ComboEditorPage.tsx:62`（t の補間として）・`TrashListRow.tsx:64,80`
    - `ValidationDisplay.tsx:38,56` ・`DuplicateWarning.tsx:39`：`{code}` のバッジと `{message}`。
    - `preset/errorMessage.ts:14-19`：サーバの message を優先すると明記。
    - `useTagFormDialog.ts:67`、`DataMigrationBanner.tsx:61`（`{notice.message}`）。
    - 取込の画面（`ComboImportPage.tsx:388,462` が `r.warnings` を描く。`:258,479` が `error.message` を補間する）。
    - 他から引っ越し（`IntakeHelperPage.tsx:359,534`）、確定反撃（`PunishListPage.tsx:145`・`PunishSearchPage.tsx:159`）、技マスタ（`MoveEditGrid.tsx:131,147`）、`HiddenItemsPanel.tsx:62,116` ・`PunishList.tsx:299,336`。
  - code を t() のキーへ引き直す：
    - `TrashBulkActions.tsx:347,357` ・`saveError.ts:74-87`（分類だけ）・`RestoreBackupDialog.tsx:50-62` ・`TrashSetupListRow.tsx`。
    - `combo-io/formatIssue.ts:36-51`（文字列から VAL コードを取り出して `comboImport.val.<code>` を引き、無ければ元の文字列を出す）。
    - `ComboEditor.tsx:1070`、`SetplaySuggestionSection.tsx:242`（`reason`）、`app-update/highlight.ts:13-21`。
  - `API_ERROR_CODE_*` を参照するファイルは、定義元を除いて 4 本。

### 3.2 B-2 トレイ ・MessageBox ・起動に失敗したときの案内

- ライブラリ：トレイの依存は `go.mod` に無い。Win32 を直接呼ぶ（`internal/desktop/tray_windows.go:25-47`、`desktop_windows.go:19,49` の `MessageBoxW`）。
- トレイの文言（`cmd/tacpendium/tray.go:34-42`）：
  - 「ブラウザで開く」「設定画面をブラウザで開く」「設定ファイルのフォルダを開く」「ログフォルダを開く」「DB のフォルダを開く」「終了」と、終了確認の文。
  - ツールチップの「稼働中」（`:89`）、エラー（`:74,81,199-200`）。
- MessageBox の表題：
  - `notify.go:15` 「Tacpendium を起動できませんでした」・`:16` 「Tacpendium: 通知領域にアイコンを表示できませんでした」。
  - `instance.go:21` 「Tacpendium は既に起動しています」。
  - `startup_schema.go:297,300` は日英併記。
- 本文：
  - スキーマ ・データの案内（`startup_schema.go:338-536`、約 30 件）のうち、`bilingual(ja, en)`（`:309`）を通すものが 18 回。
  - 日本語だけのもの：`notify.go:148-151`、`args.go:12`、desktop のエラー（`desktop.go:50-199`・`tray_windows.go:197,271,320`）、設定の検証エラー（`config/allowed_hosts.go:36-56`・`config.go:434-447`）。
  - コンソールの起動案内（`main.go:777-801,898-900`）も日本語だけ。
- 言語の決まり方：固定。OS のロケールを読むコードは無い。
  - `startup_schema.go:293-294` のコメント：「起動時は UI の言語を読めない(言語はフロントの i18next だけが持ち、config.toml に無い)。⇒ 日本語と英語を併記する」。
- 本調査で実際に起きたこと：A-6 の準備で DB のパスを許可の外に置いたところ、Linux のコンソールに次が出た。
  - `［OK］を押すと、このフォルダを開きます。` と `絶対パスはアプリのデータディレクトリ、…配下のみ指定できます`（日本語のみ）。

### 3.3 B-3 書き出す ・配布物に入るもの

- CSV のヘッダ：英語の snake_case（`service/comboio/csvcore/contract.go:20-80,86,188`）。csvcore のテスト以外に日本語のリテラルは 0 件。セルの値には利用者のデータ（タグ名 ・メモ等）が入る。
- zip の中の名前：`combos.csv` ・`setups.csv`（`types.go:16-17`）。ダウンロード名は `tacpendium-export.zip`（`api/comboio/handler.go:80`）。
- バックアップ：zip ではなく SQLite のスナップショット。名前の接頭辞は英数字（`infra/snapshot/snapshot.go:26-36`）。
- 配布用の README：
  - 正本は `docs/usermanual/dist-readme.txt`（294 行中 206 行が日本語・英語の版は無い）。
  - 生成物の `README.txt` が同梱される（`scripts/release-targets.sh:41-43`）。
- 同梱の説明書 `docs/usermanual/*.html` は 2 本とも `lang="ja"`。
- 画面側の出力：
  - PDF ・画像 ・クリップボードの出力のラベルは日本語の直書き（§2.3 の `features/combo-io/*`）。
  - `DES-005` §5.13 が「エクスポート文書内のラベルは固定 ja」と定めている。
- 配布物かは確認していない：`config.toml.example`（58 行中 32 行が日本語）。

### 3.4 B-4 ログ

- ログは slog と lumberjack（`internal/infra/log/log.go:19,27`）。
- `internal/`：slog の呼び出し 128 件。英語 124、日本語 3（`service/combo/service.go:361`・`service/setup/service.go:223`・`service/intake/service.go:99`）、リテラルなし 1。
- `cmd/`：46 件。メッセージは英語のリテラルだが、`notify.go:104,162` の 2 件はメッセージが変数で、中身は日本語の表題。
- `err` 属性には日本語のエラー文（datadir 等）が入りうる。

---

## 4. C 言語の仕組み

### 4.1 C-1 i18n の設定

- `web/src/lib/i18n.ts:6-15`：
  - `i18next` と `react-i18next`。リソースは `ja` と `en` の 2 つで、どちらも名前空間は既定の `translation` だけ。
  - `lng: "ja"` ・`fallbackLng: "ja"` ・`interpolation.escapeValue: false`。
- ロケールの置き場と形：
  - `web/src/locales/ja.json` ・`en.json`。どちらも 1385 行、キーは平坦化して 1065 件で、両者のキー集合は一致する（差 0 / 0）。
  - 入れ子の JSON で、補間は `{{name}}`。
- 読み込み：`main.tsx:14` の `import "@/lib/i18n"` で静的に同梱。遅延読み込み ・言語の検出プラグインは無い（`i18next-browser-languagedetector` の import は 0 件）。
- i18n を通らない経路：`lib/ja-label.ts` が `ja.json` を直接読み、日本語を固定で返す（§2.1 の注）。

### 4.2 C-2 言語の選び方と保存

- 選ぶ画面は 2 つ：
  - 設定：`features/config/SettingsSectionBasic.tsx:46-54`。`select` の `option` は `ja` ・`en`、`onChange` は `i18n.changeLanguage(e.target.value)`。
  - 初回ウィザード：`features/wizard/Step02Language.tsx:18,25`。ボタン 2 つで `changeLanguage("ja")` / `("en")`。
- 保存：どこにも保存していない。
  - ブラウザストレージ：言語のキーは `web/CLAUDE.md` §1 の台帳 13 件に無く、`changeLanguage` の後に保存する呼び出しも無い。
  - サーバの設定：設定の保存（`SettingsSectionBasic.tsx:22-24`）が送るのは `defaults.characterId` ・`presetId` だけ。`GET /api/config` の応答にも言語の欄は無い（実際に取得して確かめた）。
  - Go の `internal/config` ・`config.toml.example` ・`internal/model` ・`migrations/` を `language|lang|locale|i18n` で引いて 0 件。`Accept-Language` の処理も 0 件。
  - 結果：再読み込みや再起動で `lng: "ja"` に戻る。A-6 では、このためにページ遷移を `pushState` で行った。
- 既定は `ja` に固定。ブラウザの言語（`navigator.language`）を見るコードは 0 件。

### 4.3 C-3 言語の一覧が書かれている箇所

実装（テスト以外）：

| # | 箇所 | 中身 |
|---|---|---|
| 1 | `lib/i18n.ts:3-4,8-9` | `ja.json` ・`en.json` の import と `resources` |
| 2 | `lib/i18n.ts:11-12` | `lng: "ja"` ・`fallbackLng: "ja"` |
| 3 | `features/config/SettingsSectionBasic.tsx:52-53` | `option` の `ja` ・`en`（ラベルのキーは `settings.basic.languageJa` ・`languageEn`） |
| 4 | `features/wizard/Step02Language.tsx:18-28` | ボタン 2 つ（`"ja"` ・`"en"`。選択中の判定も `=== "ja"` / `=== "en"`） |
| 5 | `features/combo/customStates.ts:315,338-346,357` / `:128` | 型 `CustomStateLocale = "ja" \| "en"`、`toCustomStateLocale`（`en` 始まり以外は `ja`）、名前の選び分け、区切り |
| 6 | `lib/character-sort.ts:48-67,89-102` | `collationLocale` ・`sortByLocale`（戻り型 `"ja" \| "en"`）・`sortCharactersByLocale` ・`characterDisplayName` ・`isEnglishLocale` |
| 7 | `features/app-update/highlight.ts:13-22` | `en` 始まりなら `highlightEn`、それ以外は `highlightJa` |
| 8 | `lib/ja-label.ts:13` | `ja.json` を直接 import |
| 9 | `features/moves/MoveEditGrid.tsx:358` | `localeCompare(…, "ja")` を固定 |
| 10 | `web/index.html:2` | `<html lang="ja">` を固定 |

- 合計 10 箇所（7 ファイル ＋ `index.html`。`i18n.ts` を 2 行に分けて数えた）。
- サーバ側：`internal/api/notice/app_update.go:41-42`（`HighlightJa` ・`HighlightEn`）と `service/appupdate/highlight.go`（リリース本文の `<!-- highlight-ja/en: -->` の印）。
- データ側：`characters.name_ja` ・`name_en`、custom states の `name_ja` / `name_en` ・`label_ja` / `label_en`、`preset_aliases.alias_text_en`（§5）。
- テスト：`ja.json` ・`en.json` ・`"ja"` ・`"en"` を名指しするテストファイルは `web/src` に 37 本。ロケールの検査 5 本は §4.4。
- 補足：`sortByLocale` と `collationLocale` は、テスト以外の呼び出し元が 0 件（`character-sort.test.ts` だけが使う）。画面が使うのは `sortCharactersByLocale` と `characterDisplayName` で、呼ぶのは `CharacterSelector.tsx:67,71` の 1 箇所だけ。

### 4.4 C-4 ロケールの検査

| 検査 | 対象 | 言語を足したときの振る舞い（今のコードで起きること） |
|---|---|---|
| `locales/locales.test.ts` | `ja` ↔ `en` のキー集合が両方向で一致するか | `ja` と `en` を import して名指しで比べる。3 つ目のロケールは見ない |
| `locales/no-japanese-in-en.test.ts` | `en.json` の値に日本語の文字があるか（例外 1 件＝`settings.basic.languageJa`） | `en` だけを見る。中国語 ・韓国語のロケールは漢字 ・ハングルを含むのが正常で、この型の検査はそのまま当てはまらない（推測：判定の範囲 `一-鿿` は中国語の漢字にも当たる） |
| `locales/composed-en.test.ts` | 英語ロケールで組み立てた後の文字列（`okiOptionLabel` ・`okiTechAndGaugeLabel` ・`formatStarterStatus`）に日本語が出ないか | `en.json` を直接読む。合成関数を足したら手で 1 行足す、と本文にある |
| `locales/forbidden-words.test.ts` | `conflict.*` の文言に禁則語があるか（ja ・en の各ブロック） | `ja` ・`en` を名指し |
| `locales/retired-words.test.ts` | 退けた語（旧画面名等）が `web/src` の実装とロケールに戻っていないか | 日本語の語が対象。走査根は `web/src` だけで、Go ・e2e ・docs は見ない（本文 `:28-34`） |

- 実行結果（読むだけ）：5 files / 40 tests、すべて passed。
- ハードコードの検査は無い。ロケールの外の `.ts` / `.tsx` に日本語があるかを見る検査は 0 件で、`retired-words.test.ts` は特定の語だけを見る。
- 参照しているキーが在るかの検査も無い（§7 の `i18n-missing-key-not-detected`）。i18next の `saveMissing` ・`missingKeyHandler` の設定は 0 件。

### 4.5 C-5 日付 ・数 ・並べ替え

| 箇所 | 何を見ているか |
|---|---|
| `features/backup/format.ts:4-14` `formatBackupTime` | `Intl.DateTimeFormat(locale, …)`。呼び手が `i18n.language` を渡す（`SettingsSectionData.tsx:56,207`・`RestoreBackupDialog.tsx:90,164`） |
| `features/app-update/AppUpdateSettingsInfo.tsx:81` | `d.toLocaleString(i18n.language, …)` |
| `pages/HomePage.tsx:97` | `new Date(…).toLocaleDateString()`。引数が無いので、i18n ではなくブラウザの既定ロケールに従う |
| `lib/character-sort.ts:66,94` | `Intl.Collator("ja")` / `("en")`。`en` 始まりかで切り替える |
| `features/moves/MoveEditGrid.tsx:358` | `localeCompare(…, "ja")` を固定 |
| `features/gamepad/stepDetection.ts:184` | `localeCompare(b)`（引数なし。並びの安定化に使い、表示の順ではない） |

- 数の整形（`Intl.NumberFormat` ・`toLocaleString` を数に使うもの）は 0 件。

### 4.6 C-6 `<html lang>` の扱い

- `web/index.html:2` は `<html lang="ja">`。
- `document.documentElement.lang` ・`document.title` を書き換えるコードは 0 件。
- A-6 で英語を選んだ後も、全ルートで `lang` は `ja` のままだった。

---

## 5. D データの名前と表記

### 5.1 D-1 キャラ ・技の名前を画面が選ぶ規則

- 列：
  - `name_ja` ・`name_en` を持つのは `games` と `characters` の 2 表だけ（`migrations/000001_init_schema.up.sql:21-22,35-36`、どちらも NOT NULL）。
  - `moves` には名前の列が無い。技の表示名はプリセット（`official_ja_move` 等）の `preset_aliases.alias_text` から来る。
- 言語で切り替わる箇所は、どれも「`en` で始まるか」で決まり、それ以外は `ja` として扱う。
  - キャラ名：`characterDisplayName` ・`sortCharactersByLocale`（`lib/character-sort.ts:89-120`）。英語なら `nameEn.trim() || nameJa`、それ以外は `nameJa`。呼ぶのは `CharacterSelector.tsx:67,71` だけ。
  - キャラ固有状態：`toCustomStateLocale` ・`intStateName`（`customStates.ts:338-346`）。英語なら `name_en ?? name_ja ?? code`。呼ぶのは `ComboDetailHeader.tsx:45` ・`CompareTable.tsx:136`（i18n の面）。flag のラベルは `name_ja` 固定（`:418`）。
- 言語を見ずに `nameJa` を出す箇所：
  - 技：`StepRow.tsx:271` ・`RecipeBuilder.tsx:360` ・`ModifiersEditor.tsx:213` ・`ComboListFilters.tsx:169,189` ・`ComboTableRow.tsx:279` ・`ComboCard.tsx:246` ・`ComboDetailMetadata.tsx:178` ・`DuplicateRealtimeWarning.tsx:217` ・`MoveEditGrid.tsx:171` ・`moveLabel.ts:46,86` ・`PunishTree.tsx:754`（`moveLabel(rc.starterMoveNameJa, …)`）。
  - キャラ：`CompareTable.tsx:90` ・`combo-io/export-model.ts:70` ・`usePreviewNames.ts:33,79`。
  - キャラ固有状態：`ComboEditorBasicFields.tsx:1084,1088`（`def.name_ja ?? def.code`）。
  - テスト以外で `nameJa` ・`nameEn` を参照するファイルは 38 本。
- `ja` ・`en` 以外の言語のとき（今の実装で起きること）：
  - その値は UI から選べない（§4.2）。`changeLanguage("zh-CN")` 等で設定された場合は、上の判定がすべて `ja` 側へ入る。キャラ名は `nameJa`、キャラ固有状態は `name_ja`、並びは `Intl.Collator("ja")`。
  - `t()` は `fallbackLng: "ja"` によって日本語を返す。
  - 言語を見ない箇所は、言語によらず日本語のまま。
- バックエンド：言語で名前を選ぶ API は無い（`Accept-Language` ・言語のクエリ 0 件）。名前は両方を返し、選ぶのはフロント。

### 5.2 D-2 データとして持つ日本語の名前

migrations 15 本を in-memory の SQLite に当てて数えた（副調査）。

| 表 ・列 | 行数 | 日本語を含む行 | 英語の対応 |
|---|---|---|---|
| `games.name_ja` | 1 | 1 | `name_en` あり |
| `characters.name_ja` | 32 | 30（日本語を含まないのは JP ・AKI） | `name_en` あり（NOT NULL） |
| `characters.custom_states`（JSON） | 32 | 18 | 定義 33 件すべてに `name_ja` と `name_en`。options の `label_ja` 系 46 ・`label_en` 52 |
| `moves.raw_data`（notes） | 3151 | 361 | なし |
| `presets.name`（`000007`） | 3 | 3（「公式表記(日本語・技名表示)改善版」「ナンバリング記法」「SRK 記法」） | なし |
| `preset_aliases.alias_text`（全体） | 8731 | 3322 | `alias_text_en` が非 NULL 172（日本語 0） |
| └ `official_ja_move` | 3151 | 3150（日本語でないのは "DDT"） | `alias_text_en` 0 |
| └ `numeric` | 2790 | 86（例：微歩き） | 86（例：microwalk） |
| └ `srk` | 2790 | 86 | 86 |
| `tags.name`（`000009`、mycombo_status） | 3 | 3（使用中 ・練習中 ・頻度低下） | なし。フロントも同じ語で照合する（§2.5） |

- `character_data/*.csv`：32 ファイル ・2827 行。日本語を含む列は `name_ja` 2826 ・`notes_tool` 357 ・`notes` 4 ・`command` 3 ・`condition_ja` 2。英語の列は `condition_en` だけ。
- 状況（位置 ・状態 ・ヒット種別等）は DB にコードで入り、表示は i18n キー（`constants/combo-list.ts:243-255`）か、エディタでは日本語の表（§2.5）。
- タグのカテゴリ：DB に持つ日本語の名前はタグ名の 3 件（上の表）。
- `move_commands` ・`move_derivations` に日本語は 0 件。

### 5.3 D-3 表記は言語で変わるか

- 変わらない。`formatRecipeLine`（`features/combo/utils.ts:145`）・`moveLabel.ts` ・`useMoveAliasLookup.ts` ・`inputResolution.ts` は `i18n.language` を見ない。
- 選ぶ順はプリセット → ベースプリセット → `nameJa` → `code`（`moveLabel.ts:15-16,46`）。`t()` を使うのは `aria-label` の組み立てだけ（`moveLabel.ts:108`）。
- サーバのレシピの取得が受けるのは `preset_id` だけ。
- `alias_text_en` を使うのは、入力の照合（`internal/aliasindex/aliasindex.go:71-72`）と表示用の DTO だけで、描くコードは無い。
- 表記の側の日本語（`service/notation/resolver.go` の「{ディレイ}」等、§3.1）もプリセットに従い、言語を見ない。
- `DES-004` §7（「UIラベル：react-i18nextで日英切替 ／ 技名のエイリアス：プリセット選択で切替」）と合っている。

---

## 6. E CJK の表示

### 6.1 E-1 フォント

- `web/src/index.css` に `font-family` ・`@font-face` は無い。`web/tailwind.config.js` に `fontFamily` の設定も無い。画面はブラウザの既定のフォントで出る。
- フォントのファイル（woff / woff2 / ttf / otf）は、`node_modules` と `dist` を除いて 0 件。配布物は同梱しない。
- 日本語のフォント名が出るのは 1 箇所だけ：`features/combo-io/export-layout/ComboExportDocument.tsx:48-49,61`。
  - 指定は `"Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", Meiryo, -apple-system, "Segoe UI", sans-serif`。
- 画像 ・PDF の出力は `html-to-image` で PNG にしてから `pdf-lib` で埋め込む。フォントは埋め込まない（`export-image/pdf.ts:1-4,13`・`capture.ts:8`）。
- `lang` 属性は `ja` 固定（§4.6）。推測：ブラウザは `lang` を見て漢字の字形 ・既定のフォントを選ぶため、中国語 ・韓国語の文を出しても日本の字形で描かれうる。

### 6.2 E-2 文字列の長さで崩れやすい箇所（幅の固定）

- 母集団：`web/src` のテスト以外の `.tsx` 192 本。
- 正規表現 `w-[…]` ・`w-16/20/24/28/32` ・`min-w-*` ・`max-w-*` ・`whitespace-nowrap` ・`truncate` の一致は 182 件（72 ファイル）。
  - 内訳は `max-w-*` 83 ・`min-w-*` 27 ・`whitespace-nowrap` 23 ・`truncate` 22 ・`w-16` 11 ・`w-20` 6 ・`w-24` 4 ・`w-28` 1 ・`w-32` 0。
  - `w-[…]` は語境界の都合で 5 件と出た。行単位で引くと 31 箇所ある。
- ファイル別の上位：
  - `CompareTable` 14 ・`ComboTableRow` 11 ・`ComboEditorBasicFields` 11 ・`MoveEditGrid` 10 ・`SpecialMovePanel` 7。
  - `RecipeText` ・`ComboListFilters` ・`Header` が各 6。
- 幅を固定している主な箇所：
  - `w-[11rem]`：`ComboEditorBasicFields.tsx:656,965,998,1017,1158,1199,1226`。
  - `w-[120px]`：`MyComboStatusSelect.tsx:34` ・`CharacterSelector.tsx:100` ・`PresetSwitcher.tsx:36`。
  - `w-[380px]`：`RecipeText.tsx:115` ・`AddComboToCompareModal.tsx:144`。
  - `ComboListFilters.tsx:400,431,596`（7.5rem ・8rem ・6rem）、`PresetAliasEditor.tsx:88`（32rem）。
  - 比較表の行見出し：`w-20 min-w-20 max-w-20`（`CompareTable.tsx:97`。`M44-02` で 80px にした）。
  - 表の見出しの幅：`IntakeHelperPage.tsx:390,397`（`w-12` ・`w-16`「除外」）。
- 折り返さない指定の共通箇所：
  - `components/ui/button.tsx:8`：Button の基底が `whitespace-nowrap` で、すべての Button に効く。
  - `tabs.tsx:32`、`ComboTable.tsx:28`（見出しすべて）、`Header.tsx:124`（ナビが `nowrap` と `overflow-x-auto`）。
- `M44` の完了報告で幅 ・width が出る箇所：

| 報告 | 出現数 | 主な内容 ・触ったファイル |
|---|---|---|
| `M44-01` | 5 | 幅 390 で 23 ルートを実測した（モックのみ） |
| `M44-02` | 41 | 比較の行見出しを `w-20`（80px）にした。`ComboCard` ・`ComboTable` ・`CompareTable` ・`SetupTreeRow` ・`ComboListPage` ・`useRecipeFullView` ・`combo-list.ts` |
| `M44-03` | 7 | `sm` 未満で選択肢を 2 列、タブの列を横スクロールにした。`ComboEditor` ・`editorTabs` |
| `M44-04` | 18 | 幅 390 で 1 ボタンが 40 → 46px になる。`StepRow` ・`VirtualController` ・`moveLabel` ・`utils` ・`useMoveAliasLookup` ・`inputResolution` ・`SetupRecipeEditor` ・`ComboEditor` |
| `M44-05` | 52 | 表のページ 7 画面を `max-w-none` にした。`Header` ・`Footer` ・`PageTitle` ・`nav-current` と pages 配下の 20 ファイル前後 |

---

## 7. F 既存の行との対応

`docs/handover/followup-backlog.md` を grep で読んだ（編集していない）。

| 行 | 行の記述 | HEAD（`f9f3f6b`）の事実 |
|---|---|---|
| `header-nav-links-not-i18n`（389 行） | 「ヘッダのナビゲーション 13 本が生の日本語リテラル」 | 今もそのとおり（直書き）。ただし本数は 11（`components/Header.tsx:26-49` の `NAV_LINKS`）。技編集のナビは `M38-02` で外れた（`:43-47` のコメント）。`aria-label="メニューを開く"`（`:165`）も直書き。A-6 で英語を選んでも 11 語が出ることを確かめた |
| `i18n-missing-key-not-detected`（478 行） | 「参照しているキーがロケールから消えても、parity ・全テストが緑のまま」 | 今もそのとおり。参照キーの実在を見る検査は `web/src` ・`scripts/` に 0 件。`missingKeyHandler` ・`saveMissing` の設定も 0 件。行が言う当座の回帰テスト（`PasswordForms.test.tsx`）の在否は確かめていない |
| `F12-2`（SA ゲージ、80 行） | 「SA ゲージ『(0〜3本)』日本語のみ・情報バー頭文字 i18n（B-9）」 | 「(0〜3本)」は `features/combo/labels.ts:350-353` の `GAUGE_NOTE_JA`（`start.sa: "0〜3本"`）にあり、エディタで直書きの日本語として出る（A-6 で「コンボ開始時のSAゲージ残量(0〜3本)」を確かめた）。`ja.json` の `saGauge` は「コンボ開始時のSAゲージ残量」で注記を持たない。「情報バー頭文字」は確認不能（行の記述から対象を特定できなかった。特定には B-9 の原文が要る） |
| `sa-gauge-unit-suffix-split`（871 行は 894 行へ統合済み） | 894 行：「ドライブ始動＝`…残量(0〜6.0本)` ／ ドライブ消費＝`ドライブゲージ消費`（注記なし）／ SA 始動＝`SAゲージ(0〜3)` ／ SA 消費＝`SAゲージ消費(0〜6本)`」 | SA 始動は今は「コンボ開始時のSAゲージ残量(0〜3本)」（`labels.ts:305,351`、A-6 で表示を確かめた）で、行が書く `SAゲージ(0〜3)` ではない。単位「本」は 4 欄のうち注記を持つ 3 欄すべてに付く（ドライブ消費は注記なし＝`labels.ts:348-349` に「D-582 の裁定どおり」とある）。行が書く「割れ」の形は HEAD と合わない |
| `field-labels-start-side-mismatch`（872 行） | 「エラー表示用の短ラベルが、始動側だけ入力欄のラベルと一致しない」 | `ComboEditor.tsx:1822-1828` のコメントに「M29-01: 始動側 2 件が短縮形だった。⇒ 正典（`GAUGE_AT_START_LABEL_JA`）へ寄せた」とある。`FIELD_LABELS.driveAvailableAtStart` ・`saAvailableAtStart` は入力欄と同じ `GAUGE_AT_START_LABEL_JA` を引く。始動側のゲージ 2 件の不一致は HEAD では無い。他の欄（位置 ・状態 ・ヒット種別 ・大きさ）の `FIELD_LABELS` は入力欄のラベル（`ComboEditorBasicFields.tsx:744,814,833,884`）と同じ語である。ただし入力欄は `ComboEditorBasicFields` 側に別に直書きされており、同じ語を 2 箇所が持つ |
| `custom-states-flag-label-readability`（893 行） | 「`type=flag` のラベルを『はい / いいえ』に統一した」「`M24-12` の実査で読めないものが在れば報告」 | 「はい / いいえ」は今も直書き（`ComboEditorBasicFields.tsx:249-250` の `FLAG_STATE_OPTIONS`）で、エディタだけに出る。英語の対は無い。flag の状態名は `name_ja` 固定（`customStates.ts:418`）。実査の結果の有無は本調査の範囲の外 |
| `setup-result-unverified-label`（280 行） | 「『未検証』は『手つかず』を想起させる…M19 では変えない」 | 今も「未検証」（`ja.json:1059` ・`:1129`）。英語は `en.json:1059` が「Not tested」。ラベルは i18n を通っている（直書きではない） |

---

## 8. 想定外の発見 ・矛盾の事実

1. 言語の保存 ・初期値 ・フォールバックが `DES-002` §5.4 と合わない。
   - `DES-002` §5.4（1066-1074 行）の記述：
     - 「言語設定はユーザーごとに設定ファイルに保存し、画面から切り替え可能」
     - 「初期言語はブラウザの言語設定から推定し、未対応言語の場合は英語にフォールバック」
   - 実装：
     - 言語を保存しない（§4.2）。
     - 初期値は `ja` 固定で、ブラウザの言語を見ない。
     - `fallbackLng` は `ja`（英語ではない）。
   - 結果：利用者が英語を選んでも、再読み込み ・再起動で日本語へ戻る。初回ウィザードで英語を選んでも同じ。
   - `cmd/tacpendium/startup_schema.go:293-294` のコメントは「言語はフロントの i18next だけが持ち、config.toml に無い」と、この状態を前提にしている。
2. `DES-002` §5.4 の「UIテキストはすべて翻訳キー経由で参照し、ハードコードしない」と、`DES-005` の i18n の境界が食い違う。
   - `DES-005` §5.13 系の注記（1527 行）は、編集欄（§5.7）とエクスポート（§5.13）のラベルを「固定 ja」としている。
   - `DES-005` §5.19 の他から引っ越しは「i18n キーは追加しない」（2014 行）。
   - 実装は `DES-005` 側に従っている（`lib/ja-label.ts:1-12`）。
   - `DES-005` 1527 行は「export／入力欄の full en 化は英語ロケール整備と連動する別マイルストーン（followup §124(b)・§151 M13-j）」と書いている。本調査ではその 2 行を引いていない。
3. `header-nav-links-not-i18n` の本数が HEAD と合わない（行は 13 本、HEAD は 11 本＝§7）。
4. 他にも followup の行が HEAD と合わない（§7）。
   - `sa-gauge-unit-suffix-split` の SA 始動のラベル。
   - `field-labels-start-side-mismatch` の始動側のゲージ 2 件（`M29-01` で寄せた旨のコメントが実装にある）。
5. ナビの語の正本はコードにある。
   - `DES-005` §5.19 の注記（2015 行付近）が「本画面の表示語の正本はコードである」「`ja.json` を探さないこと」と書く。
   - ヘッダのナビ 11 語には `ja.json` 側の対が無い。
6. 英語の画面に出る日本語の一部は、表示ではなくデータの照合に使われている。
   - マイコンボのステータスは、DB のタグ名（日本語）とフロントの定数（日本語）の文字列一致で引いている（§2.2 ・§5.2）。
   - タグ名はサーバ側でも日本語で作られる（`internal/model/tag.go:17-19`）。
7. 同じ画面に、言語で切り替わる部分と固定の部分が混ざる箇所がある。
   - `ExportDialog.tsx` は i18n を使う。ただし項目名は `EXPORT_ITEMS`（日本語）をそのまま描く（`:328`）。`DES-005` 1586 行は「ダイアログ ・一覧の UI ラベルは i18n」としている。
   - 一覧（i18n）の行の中に「マイコンボから外す」（直書き）が出る。
   - 詳細（i18n）に「セットプレイ追加」（`ComboDetailPage.tsx:224` の直書き）が出る。
8. 日付の 1 箇所だけ、言語ではなくブラウザのロケールに従う（`HomePage.tsx:97` の引数なしの `toLocaleDateString()`）。技マスタの並べ替えは `"ja"` 固定（`MoveEditGrid.tsx:358`）。
9. `sortByLocale` と `collationLocale` は、テスト以外の呼び出し元が 0 件（§4.3）。
10. 他から引っ越しのプロンプト本文（`features/intake/prompt.ts:16-150`）は、外部の AI へ渡す日本語の指示文である。
    - 利用者のメモ（日本語の技名の表記を前提にした例を含む）と組み合わせて使われる。
    - 画面の言語を見ていない。
11. 本調査の実行中、サーバの起動の失敗が Linux のコンソールに日本語だけで出た（§3.2）。

---

## 9. 要決定事項（開発者 ・設計卓が決めること。推奨は書かない）

1. ハードコードの扱いの範囲。`DES-005` が「固定 ja」と定めている面（エディタ ・エクスポート ・他から引っ越し ・取込）を、`M51-01` の範囲に入れるか（§8-2）。入れる場合は `DES-005` の境界の注記を変える必要がある。
2. `DES-002` §5.4 の言語の保存 ・初期値 ・フォールバックの記述と実装の食い違い（§8-1）を、どちらへ揃えるか。保存するなら置き場（ブラウザストレージの台帳への追加 ／ サーバの設定）。
3. サブの切り方（`M51-overview` §5 #1）。材料は §2.1 の表（専有の多い画面＝エディタ ・他から引っ越し ・確定反撃 2 画面 ・取込 ・プリセット 2 画面 ・技マスタ）と、共通部品（§2.1 下表）。
4. サーバが返す文言（§3.1）・トレイ ・MessageBox ・コンソール（§3.2）を本 MS で扱うか（`M51-overview` §5 #3）。
   - 画面がサーバの `message` をそのまま描く経路と、code からキーへ引き直す経路の両方がある。
   - 起動時にはフロントの言語を読めない（§3.2）。
5. データの名前が無い言語での出し方（`M51-overview` §5 #2）。
   - 技の名前は `official_ja_move` の 1 本だけで、英語の列が無い（§5.2）。
   - 言語を見ずに `nameJa` を出す箇所がある（§5.1）。
6. データとして持つ日本語の名前（既定のタグ名 3 件 ・組み込みプリセット名 3 件 ・`moves.raw_data` の notes）を言語に合わせるか。タグ名はフロントの照合に使われている（§8-6）。
7. 言語の既定（`M51-overview` §5 #4）。今は `ja` 固定で、ブラウザの言語を見ない。
8. ロケールの検査を言語の追加にどう追従させるか（§4.4）。`no-japanese-in-en` 型の検査は中国語 ・韓国語のロケールにはそのまま当てはまらない。ハードコードを見張る検査は今は無い。
9. `<html lang>` とフォント（§4.6 ・§6.1）。中国語 ・韓国語の字形に関わる。
10. 配布物の `README.txt` ・説明書 ・出力文書のラベルの言語（`M51-overview` §5 #5）。
11. followup の行の扱い（§7）。HEAD と合わない記述を持つ行（`header-nav-links-not-i18n` の本数、`sa-gauge-unit-suffix-split`、`field-labels-start-side-mismatch`）を、本 MS で直す ・閉じる ・残すのどれにするか。

---

*以上、M51-RESEARCH-01 調査レポート。配置 `docs/progress/M51-RESEARCH-01-report.md`。基準 commit `f9f3f6b`。*
