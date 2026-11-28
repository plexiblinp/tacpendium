# M51-02a 完了報告 — 日本語のハードコードを直す①（エディタ系 ＋ 共通部品）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M51-02a-hardcode-editors-and-shared-parts.md` v1.0.0 |
| 実施 | 製造担当 Claude Code（`/ipf M51-02a`）／ 2026-10-31 |
| ブランチ | `claude/loving-dirac-wx8x2s`（着手基点 `0b52aba`） |
| 主なコミット | エラーの訳文 ・キャラ名 ・参照キーの検査 `90c5f37` ／ 共通定数 `e6270b6` ／ 台帳 ・E2E の下書き `2daa9bc` ／ 技の編集 ・プリセット `e54f10e` ／ エディタ ・ゲームパッド ・キーボード ・セットプレイ `e4ed72e` ／ 床 ・失効コメント `1cf82a1` ／ E2E の仕上げ `b6756c1` ＋ Phase C 以降 |
| スキーマ ・マイグレ ・依存 ・API ・Go | **変更なし**（§1.2 の差分 0） |
| CHANGE | 要（設計卓が受理の手番で起票＝指示書ヘッダ）。as-built は設計伝達レポート §1 |

## 0. Plan の承認（§9.4 ・開発者の決定）

2026-10-31、対話で 4 点を確定し、計画を承認（「承認して着手」）。

| 点 | 開発者の回答 |
|---|---|
| §9.4-1 文面が 2 つの `VAL-*` | **分けられるものは分ける**（C02 は `details.existingComboId` で 2 キー ・C01 / S01 は 1 つの文面。`ja` はどれもサーバの文面のまま） |
| §9.4-2 参照キーの検査 | **新設する** |
| §4.1 振り分けの表 | **この振り分けで進める**（迷った `move-warning.ts` ・`CollapsibleFieldset` は本サブ） |
| キャラ名のフック | **共通フックを直す**（`useCharacterName` を言語に追随。詳細のヘッダ ・一覧のアバターにも効く） |

## 1. 作ったもの（§1.2 の 1〜7）

| # | 結果 |
|---|---|
| 1 | §4.1 で本サブに入る画面 ・部品の直書きを訳のキーへ移した。**`ja.json` に 500 キーを足した ・既存キーの `ja` の値の変更は 0 件**（`0b52aba` との突き合わせ。下の §1.3） |
| 2 | キャラ名を言語に合わせる（`useCharacterName` → `characterDisplayName`。§2.3） |
| 3 | 本サブの経路の `VAL-*`（値を埋め込む ・文面が 2 つ ・件数の警告）に `en` の訳文（§2.2） |
| 4 | 1 コード複数文面の API エラー 12 件に `en` の汎用の訳文 ・`ja` はサーバの文面（§2.2） |
| 5 | 英語の画面の E2E `web/e2e/m51-02a-editors-en.spec.ts`（§4.6。§5.3） |
| 6 | `check-ui-japanese-literals.sh` の床 994 → **470**、印の床 7 → **28**（§2.4） |
| 7 | `web/CLAUDE.md` §1 #14 に `CHANGE-282` を書き込んだ |
| ＋ | §9.4-2 の参照キーの検査 `web/src/locales/referenced-keys.test.ts`（§2.5） |

### 1.1 変更統計（`E-225`）

★本節は**実装の時点（`b6756c1`）の値**である。取り込み ・報告の後（`fecab60` の次の docs コミットまで）は `132 files changed, 6722 insertions(+), 1209 deletions(-)`・新規 13 本（下の 10 本 ＋ 完了報告 ・レビュー報告 ・設計伝達レポート）で、**新規 13 本の deletions はすべて 0**（`git diff --numstat 0b52aba --diff-filter=A`）。

実装の時点の新規ファイル 10 本はすべて `+` だけ（deletions 0）:

```
203	0	web/e2e/m51-02a-editors-en.spec.ts
275	0	web/src/features/combo/components/ComboEditorParts.i18n.test.tsx
258	0	web/src/features/gamepad/components/GamepadCalibrationDialog.i18n.test.tsx
226	0	web/src/features/gamepad/components/GamepadRecipeReadout.i18n.test.tsx
173	0	web/src/features/keyboard/components/KeyboardBindingDialog.i18n.test.tsx
71	0	web/src/features/navigation-guard/NavigationGuardProvider.test.tsx
93	0	web/src/features/preset/components/PresetDeleteConfirmDialog.test.tsx
46	0	web/src/features/setup/components/SetupBasicInfoForm.i18n.test.tsx
89	0	web/src/features/setup/components/SetupRecipeEditor.i18n.test.tsx
98	0	web/src/locales/referenced-keys.test.ts
```

`git diff --stat 0b52aba` の末尾: `126 files changed, 5980 insertions(+), 1204 deletions(-)`（全行はコミット履歴で再現できる。既存ファイルの deletions は直書きをキーへ置き換えた行）。

### 1.2 変えていないもの（§2.2）

`git diff --stat 0b52aba -- internal/ cmd/ migrations/ docs/design/ docs/handover/ go.mod web/package.json` は**空**。`features/combo/schema.ts`（zod）・`useTagFormDialog.ts` は不変。

### 1.3 `ja` の文言が変わっていないこと

`0b52aba` の `ja.json` と今の `ja.json` を平らにして比べた: `added 500 removed 0 changed []`。移した文言は各部品テストの `ja` の期待（移す前の版で緑を確かめてから移した＝§4.1）で見ている。

## 2. 仕様（as-built）

### 2.1 振り分け（§4.1。着手前の実測 994 行 ・HEAD `0b52aba`）

| 区分 | ファイル（着手前の行） | 計 |
|---|---|---|
| 本サブ：エディタ専有 | ComboEditor 43 ・ComboEditorBasicFields 52 ・KnockdownAdvantageChangeModal 11 ・RecipeBuilder 12 ・SetupInputRow 7 ・SetupRegistrationSection 6 ・SetupSelectorModal 5 ・CharacterChangeConfirmDialog 5 ・editorTabs 5 ・ComboDraftToggleField 4 ・PutConfirmDialog 4 ・EditorTabNav 3 ・ComboEditorCharacterField 1 ・MassPercentInput 1 ・SetupBasicInfoForm 10 | 169 |
| 本サブ：エディタ 2 画面で共有 | gamepad 8 本 95 ・keyboard 4 本 38 ・ModifiersEditor 12 ・SetupRecipeEditor 10 ・StepRow 2 ・NavigationGuardProvider 6 ・DuplicateWarning 3 ・InfoMark 1 ・CollapsibleFieldset 2 | 169 |
| 本サブ：技の編集 | MoveEditGrid 38 ・MovesEditGridPage 6 | 44 |
| 本サブ：プリセット | PresetEditPage 24 ・PresetListPage 12 ・PresetListTable 12 ・PresetDeleteConfirmDialog 8 ・PresetCopyDialog 7 ・PresetAliasEditor 4 ・PresetSamplePreview 1 | 68 |
| 本サブ：11〜15 画面の共通定数 | labels 35 ・modifier-flag 17 ・moves/types 9 ・mycombo 7 ・customStates 7 ・move-warning 2 ・inputResolution 3（既に印）・text-filter 1 | 81 |
| `02b` | constants/punish ・combo-io/* ・intake/* ・ComboImportPage ・IntakeHelperPage ・Punish 系 | — |
| `02c` | Header ・schema.ts（zod）・AddComboToCompareModal ・ColumnVisibilityMenu ・ComboCard ・ComboDetailMetadata ・ComboTableRow ・SetupTreeRow ・TrashBulkActions ・ComboDetailPage | — |

**2 画面以上から届く共通定数 ・共通部品と、届く画面**（import の推移閉包。`Page` / `PageRoute` の接尾は略）:

| 部品 | 届く画面 |
|---|---|
| `features/combo/labels.ts` ・`constants/modifier-flag.ts` | ComboDetail ・ComboEditor ・ComboList ・Compare ・GameUpdateCombos ・IntakeHelper ・MyCombo ・PunishList ・SetupEditor ・TrashComboDetail ・Trash（11） |
| `features/moves/types.ts` ・`constants/move-warning.ts` | 上の 11 ＋ ComboImport ・MovesEditGrid ・PresetEdit ・PunishSearch（15） |
| `constants/mycombo.ts` | ComboEditor ・ComboList ・Compare ・GameUpdateCombos ・IntakeHelper ・MyCombo ・TagManagement ・Trash（8） |
| `features/combo/customStates.ts` | ComboDetail ・ComboEditor ・ComboList ・Compare ・IntakeHelper ・MyCombo ・SetupEditor ・TrashComboDetail（8） |
| `features/combo/inputResolution.ts` | labels.ts の 11 ＋ PunishSearch（12。照合用で既に印） |
| `lib/text-filter.ts` | ComboEditor ・ComboList ・Compare ・IntakeHelper ・MovesEditGrid ・MyCombo ・PresetEdit ・PunishList ・PunishSearch ・Settings ・TagManagement ・Trash ・Wizard（13。照合用） |
| ModifiersEditor ・StepRow ・SetupRecipeEditor ・gamepad ・keyboard の部品 | ComboEditor ・SetupEditor |
| NavigationGuardProvider | ComboDetail ・ComboEditor ・SetupEditor |
| DuplicateWarning | ComboDetail ・ComboEditor |
| InfoMark | ComboDetail ・ComboEditor ・SetupEditor ・TrashComboDetail |
| CollapsibleFieldset | ComboEditor ・ComboList |
| `useCharacterName`（`features/character/hooks/useCharacters.ts`） | 読み手はエディタ ・セットプレイ ・重複の警告 ・詳細のヘッダ ・一覧のアバター（§2.3） |

本サブの合計 531 行（撤退条件 §9.3-1 の 600 行未満）。**完了の時点で、本サブに振ったファイルに残る行は印付きの開発用 ・照合用だけ**（`check-ui-japanese-literals.sh --list` の非印の 470 行はすべて `02b` ・`02c` のファイル。§6）。

### 2.2 エラーの訳文（`web/src/lib/api-error-message.ts`）

- **規則は M51-01 の 1 つのまま**（キーに訳文が在れば訳文、無ければサーバの message）。**値が空文字のキーも「訳文が無い」と読む**——これで `ja` はサーバの文面を出す（`ja.json` の該当キーの値を `""` にした。キーの集合は ja ↔ en で一致したまま）。
- **値を埋め込む ・文面が 2 つの `VAL-*`**: `errors.valDetail.<code>.<variant>`（値を差し込む）→ `errors.val.<code>`（汎用）→ サーバの message の順。値はサーバの文面の **ASCII の部分**（数 ・`id=` ・括弧 ・コロン）から正規表現で取る（日本語の語に依らない）。対象＝C01 ・C02（`details.existingComboId` で 2 つ）・C04 ・C05 ・C08 ・C10 ・C11 ・C12（2 つ）・C13 ・C14 ・C15 ・RANGE ・S01 ・S03 ・S07。C15 ・RANGE の欄名は `errors.field.<field>`。
- **1 コード複数文面の API エラー 12 件**（`internal_error` ほか）: `errors.api.<code>` の `en` だけ汎用の訳文、`ja` は `""`。
- **適用した経路**: M51-01 の 4 経路（ValidationDisplay ・DuplicateWarning ・materializeError ・classifySaveError）は自動で効く。**本サブで足した経路**＝`presetErrorMessage`（プリセットの 2 画面）・`MoveEditGrid` の保存の失敗（`moveErrorReason`）。
  - ★`materializeError`（確定反撃＝`02b` の画面）も、英語では 12 コードが汎用の英文になる（共通関数のため）。
  - ★**日本語の見え方が 1 か所変わった**: 技の編集の保存の失敗は、着手前は生の本文（`保存に失敗しました: HTTP 400: {"error":…}`）を出していた。いまは `保存に失敗しました: <サーバの message>`。§8。

### 2.3 キャラ名

`useCharacterName` が `characterDisplayName(c, i18n.language)` を通る（`en` は `name_en`、空なら `name_ja`）。読み手はエディタ ・セットプレイ ・重複の警告 ・**詳細のヘッダ ・一覧のアバター**（後の 2 つは `02c` の画面。Plan で開発者が承認）。キャラ固有状態の名前（エディタ）は `customStates.ts` の locale を取る関数で言語に従う。選択肢の `label_ja`（データ）は日本語のまま。

### 2.4 見張りの床（`scripts/check-ui-japanese-literals.sh`）

- `BASELINE` 994 → **470**（524 行減）。`ALLOW_BASELINE` 7 → **28**（＋21。すべて照合用）:
  - 修飾フラグの `serverText` 17 行（Go の flagText と照合する語。表示の語は `labelKey` へ分けた）
  - `MYCOMBO_STATUS_TAG_NAMES` 3 行（DB のタグ名と照合）
  - `text-filter.ts:49` の区切りの中黒 1 行
- 床は最後のコード変更のコミット（`1cf82a1`）で下げた。

### 2.5 参照キーの検査（`web/src/locales/referenced-keys.test.ts`）

- `web/src` のテスト以外の `.ts` / `.tsx` の文字列リテラルのうち「ロケールの最上位の名前空間 ＋ `.` ＋ 続き」の形を拾い、`ja` ・`en` の両方に在るか（葉でなくてよい＝前置きの用法を通す）。`t()` の引数だけでなくキーの表も拾う。
- **動的なキー**（テンプレートで組む `t(\`…${…}\`)`）は拾えない。件数は実行時に `console.info` で出す（赤にはしない）。
- 破壊確認は §4.4。

## 3. 着手前の確認（§3.3）

| # | 結果 |
|---|---|
| 1 | 994 行 ・印 7 ・398 本（HEAD `0b52aba`。EXIT=0）。ファイルごとの内訳と、届くページ（import の推移閉包）を取り直した＝§2.1 |
| 2 | §2.1 |
| 3 | 照合用＝`MYCOMBO_STATUS_TAG_NAMES`（`ComboTableRow:337` ・`useMyComboStatusTags:33` ・`useMyComboStatusCounts:24` ・`MyComboPage:171`）・`inputResolution.ts:384,386,393`（既に印）・`text-filter.ts:49`。作業中に修飾フラグの語（`recipeDisplay` の `KNOWN_FLAG_LABELS` がサーバの文面と照合）が加わった。表示と照合を兼ねる定数は表示の側を分けた（撤退条件 §9.3-2 には当たらない） |
| 4 | 着手時点の `ja-label.ts` の利用者は 8 本。本サブで値（`jaLabel`）を外した＝`ComboEditorBasicFields` ・`field-requirement.ts` ・`TagSelector`。★**完了の時点で `@/lib/ja-label` を import する本番ファイルは 21 本**（レビュー 中-3 で数え直した）。**値（`jaLabel`）を使う 9 本**＝`constants/combo-list.ts` ・`constants/oki.ts` ・`DuplicateRealtimeWarning.tsx`（引数の既定値）・`features/combo/labels.ts` ・`recipeDisplay.ts` ・`utils.ts` ・`keyboard/excludedKeys.ts`（旧値の読み替え）・`moves/types.ts` ・`PresetAliasEditor.tsx`（既定値）。**型（`Translate` 等）だけを使う 12 本**＝ComboDraftToggleField ・ComboEditor ・ComboEditorBasicFields ・ModifiersEditor ・StepRow ・gamepad の calibration ・logicalButtons ・shortcut ・keyboard/labels ・MoveEditGrid ・PresetCopyDialog ・SetupRecipeEditor。⇒ `ja-label.ts` を消す本は、**型の移し先**も決める必要がある（設計伝達レポート §4） |
| 5 | キャラ名＝`CharacterSelector` は着手時点で言語に追随。追随していなかったのは `useCharacterName` だけ（§2.3）。`name_en` は NOT NULL |
| 6 | §2.2 |
| 7 | 既存の名前空間に置き、新設＝`modifier` ・`moveCategory` ・`moveWarning` ・`customState` ・`navigationGuard` ・`gamepad` ・`keyboard` ・`preset` ・`moves`。複数形キーは 0 件 |
| 8 | Vitest は `setup-language.ts` で ja ・Playwright は `ja-JP`。英語は Vitest で `i18n.changeLanguage("en")`、E2E で `test.use({ locale: "en-US" })` |
| 9 | 直前のマージは #406（`M53-07`・コード）・#407（設計卓の文書だけ）。playbook §4.46 規約 3 の免除に当たり、基準値は採らなかった |

## 4. 破壊確認（§4.8 ＋ 参照キーの検査）

### 4.1 `ja` の文言が今と同じ（§4.8-1）

各担当の部品テストの `ja` の期待は、**移す前の版で回して緑**を見てから移した（`en` の期待は移す前は赤）。例:

```
# 技の編集（移す前）: Tests  3 failed | 17 passed (20)   ← 赤の 3 件はすべて en:
# プリセットの部品（移す前）: Tests  8 failed | 28 passed (36)   ← 赤はすべて en
# ゲームパッド ・キーボード ・セットプレイ（移す前・-t "ja:"）: Tests  17 passed | 8 skipped (25)  EXIT=0
```

移した後、`ja.json` の `comboEditor.section.basic` を「基本情報!」へ 1 字変えた:

```
EXIT=1
     × ja: 節・欄・aria-label・プレースホルダ・選択肢は移す前の文言 63ms
TestingLibraryElementError: Unable to find an element with the text: 基本情報.
      Tests  1 failed | 157 passed (158)
```

（ほかに `preset.table.inUse`・`comboEditor.putConfirm.confirm` でも同型の赤を確かめた。）

### 4.2 §4.6 の E2E（§4.8-2）

`ComboEditorBasicFields.tsx:609` の `legend={t("comboEditor.section.basic")}` を `legend="基本情報"` へ、`MovesEditGridPage.tsx` の見出しを「技データ編集」へ直書きで戻した:

```
EXIT=2
  ✘  … › コンボの新規(全タブ ・キーボードの設定) (806ms)
  ✘  … › コンボの編集(全タブ) (876ms)
  ✘  … › 技の編集 (1.3s)
    +     "text": "基本情報",
    +     "text": "技データ編集",
```

### 4.3 照合用の日本語（§4.8-3）

`MYCOMBO_STATUS_TAG_NAMES.practicing` を "Practicing" へ替えて `ComboTableRow.test.tsx`:

```
EXIT=1
× en: 既存のタグ「練習中」から状態が判定され、Practicing と出る
× ja: …練習中と出る
Tests 2 failed | 10 passed (12)
```

### 4.4 参照キーの検査

`api-error-message.ts` に `"common.doesNotExistProbe"` を 1 行足した:

```
EXIT=1
+   "common.doesNotExistProbe  <- …/src/lib/api-error-message.ts",
      Tests  2 failed | 2 passed (4)
```

### 4.5 戻した後

各破壊はファイルの写しから戻し、`git status --short` で該当ファイルに差分が無いことを確かめた（例: `ja.json` を戻した後の `git status --short web/src/locales` は空）。

## 5. テスト

### 5.1 段 (ii)（コード `1cf82a1` で実測。出力はファイルへ全量）

```bash
make test-go-debug > go.txt 2>&1; echo "GO_EXIT=$?"     # GO_EXIT=0
grep -cE "^--- FAIL" go.txt                               # 0
make test-web > web.txt 2>&1; echo "WEB_EXIT=$?"         # WEB_EXIT=0
#  Test Files  278 passed (278)
#       Tests  3700 passed (3700)
make e2e > e2e.txt 2>&1; echo "E2E_EXIT=$?"              # E2E_EXIT=0
#   500 passed (10.1m)
```

- `1cf82a1` の後のコミット `b6756c1` は **コメント 2 行 ・E2E の spec だけ**（`web/src` の差分はコメントのみ）。spec は `make e2e-only P=m51-02a-editors-en` → `5 passed`（EXIT=0）、`pnpm typecheck:e2e` EXIT=0、`tsc -p tsconfig.json --noEmit` EXIT=0。
- **Phase C の取り込みでソースを変えたため、段 (ii) を取り込み後（`9573980`）に回し直した**（下の §5.4。こちらが最終）。

### 5.4 段 (ii)（取り込み後 `9573980` で回し直した＝最終。出力ファイルの末尾を逐語で貼る）

```
$ cat stage2b.txt
GO_EXIT=0
WEB_EXIT=0
E2E_EXIT=0
$ grep -cE "^--- FAIL" go2.txt
0
$ grep -c "^ok" go2.txt
73
$ tail -6 web2.txt

 Test Files  278 passed (278)
      Tests  3705 passed (3705)
   Start at  17:24:54
   Duration  112.96s (transform 10.09s, setup 1.44s, import 69.24s, tests 102.30s, environment 123.44s)

$ tail -4 e2e2.txt
  ✓  500 [chromium] › e2e/moves-edit.spec.ts:30:3 › moves 編集グリッド(FR703) › 既存 seed 技を編集(recovery/total 手入力)→ 保存 → GET 反映 → ラッシュ版生成 (1.5s)

  500 passed (9.7m)
E2E ports: free (47390 5273 48390 49390)
$ grep -E "^\s+[0-9]+ (failed|flaky)" e2e2.txt
（出力なし＝失敗 ・flaky 0 件）
```

### 5.2 段 (i)

担当ごとに `make test-web-related F=…`（各担当の報告を逐語で保存）・`pnpm exec vitest run src/locales`（`Tests 44 passed`）・`tsc` ・`check-import-order.sh`。

### 5.3 E2E（§4.6）の中身

英語のブラウザ（`en-US`）で 5 本。データの名前は **API から集めた文字列**（全プリセットのエイリアス ・技の `nameJa` ・プリセット名 ・タグ名）をテキストから取り除いてから見る（要素の種類で丸ごと外していない。キャラ名は除かない）。除いた項目の件数（実測）:

```
[m51-02a] /combos/new タブ 1〜5: 各 2 件 ・残り 0 件
[m51-02a] /combos/new キーボードの設定: 2 件 ・残り 0 件
[m51-02a] /combos/new コントローラ設定(較正): 2 件 ・残り 0 件
[m51-02a] /combos/246/edit タブ 1〜5: 各 2 件 ・残り 0 件
[m51-02a] /combos/247/setups/new: 0 件 ・残り 0 件
[m51-02a] /presets: 4 件 ・残り 0 件
[m51-02a] /presets/1/edit: 188 件 ・残り 0 件
[m51-02a] /moves/edit: 94 件 ・残り 0 件
```

除いた中身は技の表記（エディタの 2 件は既定のプリセットの技名、`/presets/1/edit` の 188 件はエイリアス、`/moves/edit` の 94 件は `nameJa`）とプリセット名。**共通ヘッダ（`<header>`）は `02c` の範囲として除いた。** 既存の spec は `ja-JP` のまま全数緑（§5.1）。

## 6. 品質チェック（§7.3）

1 本目 `check-artifact-integrity.sh`。リリース系 5 本を除く全数（`1cf82a1` 時点。`code-doc-refs` は `b6756c1` で直した後の値）:

```
artifact-integrity EXIT=0      import-order EXIT=0
browser-storage-keys EXIT=0    instruction-format EXIT=0
change-number-sync EXIT=0      md-emphasis EXIT=0
code-doc-refs EXIT=0 (*)       migration-license EXIT=0
completion-report-md-emphasis EXIT=0   playbook-index EXIT=0
derived-docs EXIT=0            progress-log-index EXIT=0
doc-inventory EXIT=0           public-snapshot EXIT=0
doc-refs EXIT=0                stop-discipline EXIT=0
enum-sync EXIT=0               third-party-attribution EXIT=0
followup-backlog EXIT=0        ui-japanese-literals EXIT=0
go-test-count1 EXIT=0
```

(*) 初回は EXIT=1。未発行のサブ ID（`M51-02b` ・`M51-02c`）をコメントで指していた 3 行を「後続のサブ（`M51-overview` §3）」へ直して EXIT=0。

`check-ui-japanese-literals.sh`: `現在 470 行 / ベースライン 470 行(印 i18n-allow で除いた行: 28)` `結果: 違反なし`。非印の 470 行の内訳（すべて `02b` ・`02c`）: Header 13 ・punish.ts 39 ・combo-io 50 ・intake 74 ・punish 部品 99 ・ComboImportPage 54 ・IntakeHelperPage 100 ・Punish の 2 ページ 27 ・schema.ts 6 ・一覧 ・詳細系の部品 8。

## 7. 開発者の手動確認（§7.1-4）

**2026-11-01 に開発者が英語で一通り確認した**（全項目の合否の記録はまだ）。本サブの範囲の漏れ＝**登録画面のキャラ固有状態（Character states）の名前 ・選択肢が日本語のまま**を直した（`a53168d`。`customStateName` ・`optionLabelFor` を通す。Vitest の ja ・en ＋ E2E で `name_en` が在ることを直接見る。どちらも修正前の版で赤を確かめた）。**開発者が直した後の画面を確認し、問題なし（2026-11-01）**。技の表記 ・組み込みプリセットの名前の 2 件は**未確定のまま開発者が持ち帰った**。ほかの指摘（ヘッダ ・詳細の「セットプレイ追加」・確定反撃 ・取込 ・他から引っ越し・始動技の表記 ・組み込みプリセットの名前）は `02b` ・`02c` または設計判断であり、設計伝達レポート §4-5 に処遇を書いた。

以下は着手時の記載:手順: 英語を選び、コンボの新規 ・編集 ・セットプレイの編集 ・プリセットの編集 ・技の編集を開いて、データの名前のほかに日本語が残らないこと。日本語に戻して見え方が変わらないこと。結果は受理の手番で本節へ足すか、設計伝達レポート §4 に記録する。

## 8. 既知の影響 ・判断

1. **技の編集の保存の失敗の文面**（日本語でも変わる）: 生の HTTP 本文 → サーバの message（§2.2）。
2. **キーボードのキー名の保存値**（台帳 #9）: テンキーの表示名「テンキー4」を保存値に入れていたのをやめ、`code`（"Numpad4"）を保存し、表示のときに言語で組む（`displayKeyLabel`）。旧版が保存した「テンキー4」も英語では "Numpad 4" に組み直して出る。キー名 ・構造は不変、`ja` の表示は不変（推測で決めた）。
3. **`PresetCopyDialog`** の既定名は、ダイアログを開いたまま言語を替えると作り直される（`useEffect` の依存に `t`）。
4. **RecipeText のフラグのバッジ**（`{表示語}`）はサーバが組んだ日本語の文字列で、英語でも日本語のまま出る（照合の値を変えないため本サブでは扱わない）。
5. `MoveEditGrid` の並べ替えの `localeCompare(…, "ja")` は固定のまま（順だけで文字は出ない）。
6. **作業の進め方**: 担当を 4 つ（共通定数 → エディタ ／ ゲームパッド ・キーボード ・セットプレイ ／ 技の編集 ・プリセット）に分け、ロケールはロックを掛けた追記スクリプトだけで足した（同時編集の衝突を避けるため）。チェックポイント `e4ed72e` は作業途中の状態を含む（停止フックの求めで切った。後続のコミットで完成）。

## 9. レビューと取り込み（Phase B ・C）

- レビュー報告: `docs/progress/m51-02a-review.md`（fresh subagent。コード不変）。
- 集計: **高 1 / 中 5 / 低 7 ＝ 全 13 件。採用 12 / 不採用 1（低-5）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。**
- 採否と理由は同報告の末尾「## 取り込み結果（自動トリアージ）」。取り込みのコミット＝`cdebc6c` ・`9573980`（＋ docs）。
- 主な取り込み: 高-1（`oki.ts` ・`recipeDisplay.ts` の失効コメント）・中-1（`Trans` の `values` に利用者の入力を入れない＋陰性テスト。旧コードで赤）・中-2（E2E の除外の穴。破壊確認＝`PresetListTable` の「使用中」を直書きへ戻すと `プリセットの一覧と編集` が赤〔`"text": "使用中"`〕）・中-4（旧値「(不明なキー)」の読み替え）・低-2（`returnEmptyString: true`）・低-3（組み立てるキーの全数検査）。
- 不採用: 低-5（`/setups/:id` の E2E）。理由＝`/combos/:id/setups/new` と同じ部品で、部品の ja ・en は Vitest で見ている。実画面は §7 の手動確認で見る。設計伝達レポート §4-4。

## 10. 報告を書いた後の検査

完了報告 ・レビュー報告 ・設計伝達レポート ・`progress-log` の索引行を書いた後（Phase D の後）に、常設の検査の全数（リリース系 5 本を除く）を回し直した。報告を入力に取る 3 本（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）を含む:

```
artifact-integrity EXIT=0
browser-storage-keys EXIT=0
change-number-sync EXIT=0
code-doc-refs EXIT=0
completion-report-md-emphasis EXIT=0
derived-docs EXIT=0
doc-inventory EXIT=0
doc-refs EXIT=0
enum-sync EXIT=0
followup-backlog EXIT=0
go-test-count1 EXIT=0
import-order EXIT=0
instruction-format EXIT=0
md-emphasis EXIT=0
migration-license EXIT=0
playbook-index EXIT=0
progress-log-index EXIT=0
public-snapshot EXIT=0
stop-discipline EXIT=0
third-party-attribution EXIT=0
ui-japanese-literals EXIT=0
```

新規の報告 3 本の `check-md-emphasis.sh`（ファイル引数）: `M51-02a-completion-report.md` ・`m51-02a-review.md` ・`20261031-m51-02a-design-exceptions.md` すべて EXIT=0。

## 11. `origin/main`（M53-08）の取り込み（2026-11-02）

- **開発者の指示**（2026-11-02「解消をお願いします」）で `git merge origin/main` を打ち、**コンフリクト 2 か所を製造が解消した**。★`AGENTS.md` §7 の取り込みの規律 (2)「コンフリクトは解決せず `--abort` して報告する」の**開発者の明示の指示による例外**である。
- 解消の中身（どちらも両方の追加を残しただけで、行の中身は変えていない）:
  - `docs/progress/progress-log.md`: 末尾の索引行。M53-08 → M51-02a の順。
  - `web/src/features/combo/components/ComboEditor.test.tsx`: 末尾の `describe`。M51-02a の `describe` を閉じてから M53-08 の `describe`。M53-08 が `ValidationDisplay` のモックに入れた変更は自動で取り込まれた。M53-08 のテストが待つ日本語（「保存」「入力内容に誤りがあります。」）は本サブで訳のキーへ移したが ja の値は同じ。
- 取り込み後: `git log --oneline -3`＝`e458bf5b Merge origin/main (M53-08) …` ／ `a5734325 Merge pull request #408 …` ／ `763f4cee docs(M51-02a): …`。`git status --short` は空。zod 4.6.7 を `make ensure-web-deps` で入れ直した。
- 取り込み後の段 (ii)（`e458bf5b`）:

```
GO_EXIT=0
WEB_EXIT=0
E2E_EXIT=0
grep -cE "^--- FAIL" go3.txt → 0 ／ grep -c "^ok" go3.txt → 73
 Test Files  281 passed (281)
      Tests  3818 passed (3818)
  500 passed (10.3m)
```

- 常設の検査 21 本（リリース系を除く）すべて EXIT=0。`check-ui-japanese-literals.sh`＝`現在 470 行 / ベースライン 470 行(印 i18n-allow で除いた行: 28)` `結果: 違反なし`。`tsc` ・`pnpm typecheck:e2e` EXIT=0。

## ■ 併せて更新が要るもの

- CHANGE 番号: 本サブでは採番しない（設計卓が受理の手番で起票）。`web/CLAUDE.md` #14 へ既存の `CHANGE-282` を書き込んだだけ。
- マイグレ連番: 消費なし。
- 版を上げた文書: なし（`scripts/check-ui-japanese-literals.sh` の床の値と実測コメントは同じ手番で直した）。
- `docs-map.md` は再生成しない（指示書 §3.1・`D-979`）。
- `progress-log.md` の索引行: **追記済み**（Phase D。`check-progress-log-index.sh` EXIT=0＝§10）。
- 設計伝達レポート: **作成済み** `docs/handover/design-reports/20261031-m51-02a-design-exceptions.md`（§2 の裁定事項 2 件）。
- `web/CLAUDE.md` §1 #9（キーボードの保存値の形）: 製造は書き換えていない。受理されたら設計卓が直す（設計伝達レポート §2-2）。
