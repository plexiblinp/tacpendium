# M51-02c 完了報告 — 日本語のハードコードを直す③（残りの画面 ・共通ヘッダ ・言語の切り替え ・ウィザード ・組み込みプリセットの名前）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M51-02c-hardcode-rest-header-wizard.md` v1.0.0 |
| ブランチ | `claude/ipf-m51-02c-mxuxw6` |
| 着手基点 | `647f36c`（`origin/main`。`M51-02b` ・`M43-16` のマージ後） |
| 実施 | 製造担当 Claude Code（`/ipf M51-02c`）。2026-11-03 |
| CHANGE / マイグレ / 依存 | CHANGE 要（設計卓が起票＝指示書ヘッダ。as-built は設計伝達レポート §1）／ マイグレ 0 ／ 新規依存 0 ／ Go ・API の変更 0 |

---

## 0. Plan の承認（§9.4。2026-11-03・対話）

| 点 | 開発者の回答 |
|---|---|
| §9.4-1 ウィザードの外の英語の既定 | **(a) Step 4 の初期選択だけ言語に合わせる**（後から英語に替えても既定のプリセットはそのまま） |
| §9.4-2 ヘッダの言語の切り替えの形 | **(b) アイコンのボタンから開く** |
| §9.4-3 レシピのサーバの語 | **(b) 修飾フラグのバッジだけ**、`serverText` → `labelKey` で表示の語へ引き直す（フロントだけ） |
| 計画 | **承認して実装** |

---

## 1. 作ったもの（§1.2 の 1〜7）

| # | 結果 |
|---|---|
| 1 | 残りの 27 行を訳のキーへ移し、**印の無い行の床 27 → 0**（印の床 43 は不変）。`ja.json` ・`en.json` とも **28 キー追加 ・既存の値の変更 0 ・削除 3**（削除＝参照 0 になった `trash.common.unknownError` ・`punish.verdict.adopted` ・`punish.verdict.unreachable`＝レビュー 中-2。`647f36c` との突き合わせ。内訳＝`header` 14 ・`comboEditor` 4 ・`preset` 3 ・`comboList` 2 ・`comboDetail` 2 ・`compare` 1 ・`trash` 1 ・`errors` 1） |
| 2 | 共通ヘッダ＝ナビ 11 本 ・メニューの 2 語を `header.*` へ。**地球儀のアイコンから開く言語メニュー**（`DropdownMenu` の選択肢＝日本語 ／ English。保存は `selectLanguage`＝台帳 #14。再読み込みなしで全体と `<html lang>` が替わる） |
| 3 | `presetDisplayName`（`web/src/features/preset/displayName.ts`）。組み込み（`is_builtin` かつ `code` が 3 つのどれか）だけ `preset.builtin.<code>.name` で引く。**`ja` の値は空文字＝DB の名前（今の日本語名）をそのまま出す**。名前を出す面の全数（§2.3）へ当てた |
| 4 | ウィザード＝Step 3 のキャラ名は既に `characterDisplayName` だった（実査）。**Step 4 の初期選択は未初期化のときだけ言語に合わせる**（英語なら SRK。`initialWizardPresetId`）。Step 4 で選び直せばそれに従う |
| 5 | 失敗の表示＝タグの保存（`tagApiErrorReason`）・fetchJSON の読み込み 7 画面 ・ゴミ箱の復元 ・完全削除に `apiErrorReason`。**backup ・auth はコード ・status から訳のキーを引いており、サーバの文面を出していなかった**（実査。変更なし） |
| 6 | **`lib/ja-label.ts` を消した**。型（`Translate` ・`LabelVars` ・`LabelKeyMap`）は `lib/translate.ts` へ。テストの `jaLabel` は `src/test/ja-label.ts` へ。読み手が 0 の写し（§2.6）を撤去 |
| 7 | E2E `web/e2e/m51-02c-rest-header-wizard-en.spec.ts`（5 本）。拾い方を `web/e2e/support/no-japanese.ts` 1 本へ寄せ（`m51-02a` の spec も使う形へ）、**共通ヘッダの除外を外した** |

**E2E と型検査が見つけた取りこぼし（本サブで直した）**:

- **詳細画面の位置のマス数の単位が、英語でも「マス」で出ていた**（`ComboDetailHeader` ・`ComboDetailMetadata` が `formatPositionMass` を既定の引数＝日本語固定の `jaLabel` で呼んでいた）。既定の引数を外して必須にしたら型検査が拾った。
- **比較表 ・ゲーム更新の影響コンボの画面のキャラ名が `name_ja` 固定**（英語でも「リュウ」）。`characterDisplayName` へ。
- **システムタグ（マイコンボの状態＝使用中 ・練習中 ・頻度低下）の名前が英語でも日本語**。`tagDisplayName`（§2.4）。

### 1.1 変更統計（`E-225`）

`git diff --stat 647f36c ba70eba -- . ':!docs/progress/M51-02c-completion-report.md'` の末尾（全文は §1.1.1。本報告そのものは貼った瞬間に変わるので除いた。取り直し＝レビュー 低-3）:

```
 133 files changed, 1824 insertions(+), 626 deletions(-)
```

新規・削除・改名（`git diff --name-status 647f36c ba70eba | grep -E "^[ADR]"`。下のほかに文書 3 本＝本報告 ・レビュー報告書 ・設計伝達レポート）:

```
A	web/e2e/m51-02c-rest-header-wizard-en.spec.ts
A	web/src/features/preset/displayName.surfaces.test.ts
A	web/src/features/preset/displayName.test.ts
A	web/src/features/preset/displayName.ts
A	web/src/features/tag/api/tagErrorMessage.test.ts
A	web/src/features/tag/api/tagErrorMessage.ts
A	web/src/features/tag/displayName.test.ts
A	web/src/features/tag/displayName.ts
A	web/src/features/wizard/initialPreset.test.ts
A	web/src/features/wizard/initialPreset.ts
D	web/src/lib/ja-label.ts
A	web/src/lib/translate.ts
R084	web/src/lib/ja-label.test.ts	web/src/test/ja-label.test.ts
A	web/src/test/ja-label.ts
```

- **新規のファイル（`A`）は deletions が 0**（`git diff --numstat 647f36c ba70eba --diff-filter=A | awk '$2!=0'` の出力が空）。`D` は指示書 §4.5 の削除。`R084` は改名 ＋ 注記の 2 行の書き換え。
- **削除の多い既存ファイル**（読んで確かめた）: `web/e2e/m51-02a-editors-en.spec.ts`（＋5 ・−126＝spec の中の拾い方の写しを消し、`support/no-japanese.ts` を使う形へ）・`constants/oki.ts` ・`constants/combo-list.ts` ・`features/combo/labels.ts` ・`features/combo/recipeDisplay.ts` ・`features/moves/types.ts`（日本語の写しの撤去）。**テストを消したのは `constants/label-keys.test.ts` の「`*_LABELS` は ja.json から導出されている」1 本だけ**（対象の写しを撤去したため。§2.6）。

### 1.1.1 `git diff --stat 647f36c ba70eba -- . ':!docs/progress/M51-02c-completion-report.md'`（全文）

```
 .../20261103-m51-02c-design-exceptions.md          | 190 +++++++++++++++++++
 docs/progress/m51-02c-review.md                    | 134 ++++++++++++++
 docs/progress/progress-log.md                      |   5 +
 scripts/check-ui-japanese-literals.sh              |   7 +-
 web/CLAUDE.md                                      |   2 +-
 web/e2e/m51-02a-editors-en.spec.ts                 | 131 +------------
 web/e2e/m51-02c-rest-header-wizard-en.spec.ts      | 206 +++++++++++++++++++++
 web/e2e/support/no-japanese.ts                     |  65 +++++--
 web/src/components/Header.test.tsx                 |  51 ++++-
 web/src/components/Header.tsx                      | 105 +++++++++--
 web/src/constants/combo-damage.test.ts             |   3 +
 web/src/constants/combo-list.ts                    |  25 +--
 web/src/constants/label-keys.test.ts               |  54 ++----
 web/src/constants/oki.test.ts                      |  20 +-
 web/src/constants/oki.ts                           |  45 ++---
 web/src/constants/punish.test.ts                   |   2 +-
 web/src/constants/punish.ts                        |   9 +-
 web/src/constants/setup-result.ts                  |   2 +-
 web/src/features/combo-io/clipboard.test.ts        |   2 +-
 web/src/features/combo-io/clipboard.ts             |   2 +-
 web/src/features/combo-io/export-model.test.ts     |   5 +-
 web/src/features/combo-io/export-model.ts          |   2 +-
 web/src/features/combo-io/run-export.test.ts       |   2 +-
 web/src/features/combo-io/run-export.ts            |   2 +-
 .../features/combo-io/setup-parent-outcome.test.ts |   2 +-
 .../combo/components/AddComboToCompareModal.tsx    |   2 +-
 .../combo/components/ColumnVisibilityMenu.tsx      |   2 +-
 web/src/features/combo/components/ComboCard.tsx    |   2 +-
 .../combo/components/ComboDetailHeader.tsx         |   2 +-
 .../combo/components/ComboDetailMetadata.tsx       |   4 +-
 .../combo/components/ComboDetailRecipe.tsx         |   6 +-
 .../combo/components/ComboDraftToggleField.tsx     |   2 +-
 web/src/features/combo/components/ComboEditor.tsx  |   2 +-
 .../components/ComboEditorBasicFields.test.tsx     |   8 +-
 .../combo/components/ComboEditorBasicFields.tsx    |   2 +-
 .../combo/components/ComboListFilters.test.tsx     |   2 +-
 .../features/combo/components/ComboListFilters.tsx |   7 +-
 .../features/combo/components/ComboTableRow.tsx    |   2 +-
 web/src/features/combo/components/CompareTable.tsx |  10 +-
 .../components/DuplicateRealtimeWarning.test.tsx   |   9 +-
 .../combo/components/DuplicateRealtimeWarning.tsx  |   8 +-
 .../combo/components/ModifiersEditor.test.tsx      |   2 +-
 .../features/combo/components/ModifiersEditor.tsx  |   2 +-
 .../features/combo/components/PresetSwitcher.tsx   |   3 +-
 .../combo/components/RecipeBuilder.test.tsx        |   7 +-
 .../features/combo/components/RecipeText.test.tsx  |  26 ++-
 web/src/features/combo/components/RecipeText.tsx   |  16 +-
 .../combo/components/SetupInputRow.test.tsx        |   7 +-
 .../combo/components/SetupTreeRow.test.tsx         |   7 +-
 web/src/features/combo/components/SetupTreeRow.tsx |   4 +-
 web/src/features/combo/components/StepRow.tsx      |   2 +-
 .../features/combo/components/TrashBulkActions.tsx |   2 +-
 web/src/features/combo/components/TrashListRow.tsx |   5 +-
 web/src/features/combo/customStates.ts             |   2 +-
 web/src/features/combo/editorTabs.test.ts          |   2 +-
 web/src/features/combo/hooks/usePermanentDelete.ts |   9 +-
 web/src/features/combo/hooks/useRestoreCombo.ts    |   9 +-
 web/src/features/combo/labels.test.ts              |  15 +-
 web/src/features/combo/labels.ts                   |  11 +-
 web/src/features/combo/recipeDisplay.test.ts       |   6 +-
 web/src/features/combo/recipeDisplay.ts            |  26 ++-
 web/src/features/combo/schema.behavior.test.ts     |   3 +
 web/src/features/combo/schema.test.ts              |   3 +
 web/src/features/combo/schema.ts                   |  21 ++-
 web/src/features/combo/utils.test.ts               |  86 ++++-----
 web/src/features/combo/utils.ts                    |  37 ++--
 web/src/features/config/SettingsSectionBasic.tsx   |   5 +-
 web/src/features/config/SettingsSectionData.tsx    |   3 +-
 web/src/features/gamepad/calibration.ts            |   2 +-
 web/src/features/gamepad/logicalButtons.test.ts    |   2 +-
 web/src/features/gamepad/logicalButtons.ts         |   2 +-
 web/src/features/gamepad/shortcut.test.ts          |   2 +-
 web/src/features/gamepad/shortcut.ts               |   2 +-
 web/src/features/intake/prompt.ts                  |   7 +-
 web/src/features/intake/review.test.ts             |   3 +-
 web/src/features/intake/review.ts                  |   2 +-
 web/src/features/keyboard/excludedKeys.test.ts     |   2 +-
 web/src/features/keyboard/excludedKeys.ts          |   7 +-
 web/src/features/keyboard/labels.ts                |   2 +-
 web/src/features/moves/MoveEditGrid.tsx            |   2 +-
 web/src/features/moves/types.ts                    |  17 +-
 .../mycombo/components/MyComboPage.test.tsx        |   5 +-
 .../features/mycombo/components/MyComboPage.tsx    |   6 +-
 .../preset/components/PresetAliasEditor.test.tsx   |   5 +-
 .../preset/components/PresetAliasEditor.tsx        |   6 +-
 .../preset/components/PresetCopyDialog.test.tsx    |   9 +-
 .../preset/components/PresetCopyDialog.tsx         |   7 +-
 .../components/PresetDeleteConfirmDialog.tsx       |   5 +-
 .../preset/components/PresetListTable.test.tsx     |  39 ++++
 .../features/preset/components/PresetListTable.tsx |   5 +-
 .../features/preset/displayName.surfaces.test.ts   |  63 +++++++
 web/src/features/preset/displayName.test.ts        |  47 +++++
 web/src/features/preset/displayName.ts             |  39 ++++
 .../setup/components/SetupRecipeEditor.test.tsx    |   5 +-
 .../setup/components/SetupRecipeEditor.tsx         |   2 +-
 .../setup/components/VerifiedConditionsField.tsx   |   2 +-
 web/src/features/tag/api/tagApi.ts                 |   3 +
 web/src/features/tag/api/tagErrorMessage.test.ts   |  33 ++++
 web/src/features/tag/api/tagErrorMessage.ts        |  21 +++
 web/src/features/tag/components/TagBadgeList.tsx   |   5 +-
 .../tag/components/TagDeleteConfirmDialog.tsx      |   5 +-
 web/src/features/tag/components/TagListTable.tsx   |   7 +-
 .../features/tag/components/TagManagementPage.tsx  |   3 +
 web/src/features/tag/components/TagSelector.tsx    |  15 +-
 web/src/features/tag/displayName.test.ts           |  24 +++
 web/src/features/tag/displayName.ts                |  28 +++
 web/src/features/tag/hooks/useTagFormDialog.ts     |   4 +-
 web/src/features/wizard/Step02Language.tsx         |   5 +-
 web/src/features/wizard/initialPreset.test.ts      |  30 +++
 web/src/features/wizard/initialPreset.ts           |  36 ++++
 web/src/lib/api-error-message.test.tsx             |  25 +++
 web/src/lib/api-error-message.ts                   |   8 +-
 web/src/lib/character-sort.ts                      |  10 +-
 web/src/lib/ja-label.ts                            |  47 -----
 web/src/lib/language.ts                            |   4 +-
 web/src/lib/translate.ts                           |  18 ++
 web/src/locales/en.json                            |  65 +++++--
 web/src/locales/ja.json                            |  65 +++++--
 web/src/locales/referenced-keys.test.ts            |   7 +
 web/src/pages/ComboDetailPage.tsx                  |  10 +-
 web/src/pages/ComboEditorPage.tsx                  |   3 +-
 web/src/pages/ComboListPage.tsx                    |   6 +-
 web/src/pages/GameUpdateCombosPage.tsx             |  10 +-
 web/src/pages/HealthCheckPage.tsx                  |   5 +-
 web/src/pages/PresetEditPage.test.tsx              |  44 ++++-
 web/src/pages/PresetEditPage.tsx                   |  10 +-
 web/src/pages/PresetListPage.tsx                   |   7 +-
 web/src/pages/SettingsPage.tsx                     |   3 +-
 web/src/pages/TrashComboDetailPage.tsx             |   9 +-
 web/src/pages/WizardPage.test.tsx                  |  63 ++++++-
 web/src/pages/WizardPage.tsx                       |  20 +-
 web/src/{lib => test}/ja-label.test.ts             |   4 +-
 web/src/test/ja-label.ts                           |  27 +++
 133 files changed, 1824 insertions(+), 626 deletions(-)
```

### 1.2 変えていないもの（§2.2）

`git diff --stat 647f36c HEAD -- migrations internal cmd docs/design docs/handover` の出力は空（Go ・マイグレ ・設計書 ・引き継ぎ書は不変。**`followup-backlog.md` は 1 文字も編集していない**＝`D-838`）。プリセットのデータ（`presets.name` ・別名）・タグのデータも不変。

### 1.3 `ja` の文言が変わっていないこと

- ロケール: `ja.json` の既存の値の変更 0（上の突き合わせ。削除 3 はどこからも参照されていないキー）。足した 28 キーのうち、移したもの 24 の `ja` は移す前の直書きと同じ文字列（例＝`header.nav.*` の 11 本は `Header.test.tsx` の旧来の期待「コンボ一覧」…「設定」がそのまま緑）。`preset.builtin.*.name` 3 ・`errors.api.combo_not_in_trash` 1 の `ja` は空文字＝DB の名前 ／ サーバの文面をそのまま出す。
- zod の文言: `M53-08` の表のテスト（`schema.behavior.test.ts` ・`schema.test.ts` ・`combo-damage.test.ts`）の `ja` の期待は 1 文字も変えていない（変えたのはテストの先頭に `import "@/lib/i18n";` を足しただけ。§2.5）。
- **日本語の見え方が変わる箇所が 1 つある**: fetchJSON の読み込みの失敗（一覧 ・詳細等）は、着手前は生の `HTTP 500: {json}` を出していた。⇒ サーバの文面へ変わる（`M51-02b` の Plan 案 A と同じ扱い。設計伝達レポート §2）。

---

## 2. 仕様（as-built）

### 2.1 床（§3.3-1 ・§4.8）

着手前（`647f36c` で実測。`M51-02b` の報告を写していない）:

```
$ bash scripts/check-ui-japanese-literals.sh
対象 commit: 647f36c
対象範囲: web/src のテスト以外の *.ts / *.tsx 403 本
現在 27 行 / ベースライン 27 行(印 i18n-allow で除いた行: 43)
```

内訳＝`components/Header.tsx` 13 ・`features/combo/schema.ts` 6 ・部品 7（`AddComboToCompareModal` ・`ColumnVisibilityMenu`〔列名の区切りの「・」〕・`ComboCard` ・`ComboTableRow`〔aria-label〕・`ComboDetailMetadata`〔見出し「タグ」〕・`SetupTreeRow`〔名前の代替〕・`TrashBulkActions`〔理由の前の「：」〕）・`pages/ComboDetailPage.tsx` 1。

床の値の変更は `a0f6737`（`BASELINE=27 → 0`。実測のコメントも同じコミットで直した）。**印の床 `ALLOW_BASELINE=43` は不変**（本サブで印を 1 つも足していない）。

### 2.2 共通ヘッダの言語の切り替え（§4.2 ・§9.4-2 (b)）

- 置き場＝ヘッダの右側（利用者の表示 ・ハンバーガーの左）。**地球儀のアイコン ＋ 今の言語のコード**（`ja` ／ `en`）を出すボタン。押すと `DropdownMenu` で「日本語」「English」の 2 択（`DropdownMenuRadioGroup`）。`data-testid`＝`header-language` ・`header-language-ja` ・`header-language-en`。
- 選ぶと `selectLanguage(i18n, lang)`（設定画面 ・ウィザードと同じ関数）。**言語の保存の新しいキーは足していない**（台帳 #14 `ui-language-v1`）。
- 選択肢の表示名は設定画面と同じキー（`settings.basic.languageJa` ・`languageEn`）。**言語名は各言語の自称**（英語の画面でも「日本語」＝`no-japanese-in-en.test.ts` の既存の例外）。3 面（ヘッダ ・設定 ・ウィザード）とも言語名の要素に `lang` と `data-i18n-data="language-name"` を付けた。
- `aria-label` ・`title`＝`header.language.button`（「言語を切り替える(現在: {{current}})」）。
- **推測**: アイコンは lucide の `Globe`、ボタンにコードの 2 文字を並べた（アイコンだけだと今の言語が読めないため）。

### 2.3 組み込みプリセットの名前（§4.3）

- 見分け方＝`is_builtin = 1` かつ `code` ∈ `BUILTIN_PRESET_CODES`（`official_ja_move` ・`numeric` ・`srk`。`migrations/000007_seed_presets.up.sql` の 3 行）。**撤退条件 1 には当たらない**。
- キー＝`preset.builtin.<code>.name`。`en`＝`Official (Japanese move names)` ・`Numpad Notation` ・`SRK Notation`（**推測**: 英語名は製造が付けた）。`ja`＝空文字＝DB の名前。
- **名前を出す面の全数（同じ関数を通す）**:

| 面 | ファイル |
|---|---|
| プリセットの選択（詳細のレシピ ・設定の既定 ・ウィザードの Step 4） | `features/combo/components/PresetSwitcher.tsx` |
| プリセット一覧の表（組み込み ・カスタム） | `features/preset/components/PresetListTable.tsx` |
| コピーのダイアログ（元の名前 ・既定の名前「Copy of …」） | `features/preset/components/PresetCopyDialog.tsx` |
| 削除の確認 | `features/preset/components/PresetDeleteConfirmDialog.tsx` |
| 一覧のトースト（作成 ・削除 ・既定にした） | `pages/PresetListPage.tsx` |
| 編集画面の名前の欄（組み込みは読み取り専用） | `pages/PresetEditPage.tsx` |
| キャッシュ再構築の部分失敗の表示 | `features/config/SettingsSectionData.tsx` |

- **コンボのエディタにプリセットを選ぶ UI は無い**（実査。`VirtualController` はプリセットの別名を引くだけで名前を出さない）。**書き出し（PDF ・画像 ・CSV ・クリップボード）もプリセット名を出さない**（`features/combo-io` に `preset` の参照 0）。
- 見張り＝`features/preset/displayName.surfaces.test.ts`。`web/src` のテスト以外で `Preset` 型か `usePresets` を使うファイル（15 本）を全数で拾い、(a) `presetDisplayName` を使う か (b) 名前を出さない理由を表に持つ、のどちらかを求める。あわせて `{p.name}` 等の直描きが無いことを見る。

### 2.4 システムタグの名前（E2E が見つけた取りこぼし）

- `tagDisplayName`（`features/tag/displayName.ts`）。`category = mycombo_status` かつ名前が `MYCOMBO_STATUS_TAG_NAMES` の 3 つのどれかなら、状態の語（`MYCOMBO_STATUS_LABEL_KEYS`＝マイコンボの画面と同じキー）で出す。`ja` の語は DB の名前と同じ。**利用者のタグはデータのまま**（`D-1208` #8）。
- 当てた面＝タグ管理の表（名前 ・編集 ／ 削除の aria-label）・削除の確認 ・`TagBadgeList` ・`TagSelector`（選択肢 ・選んだもの）・コンボ一覧のタグの絞り込み。検索は DB の名前と表示の名前の両方で当たる。**「新規作成」を出すかどうかの照合は DB の名前のまま**（`TagSelector`）。
- **推測: 開発者の決定 `D-1240`（アプリが作った名前は言語で切り替える）の趣旨をシステムタグへ広げた**（設計伝達レポート §3 に書く）。

### 2.5 zod の文言（§4.6）

- `features/combo/schema.ts` の `{ error }` の日本語 4 種（以上 ・以下 ・レシピ 1 ステップ以上 ・本登録では必要）を `comboEditor.formError.*` へ。**文言は関数で渡す**（検証のその時点の言語で引く。モジュールの読み込み時に引くと最初の言語のまま残る）。`@/lib/i18n` は import せず、i18next の既定のインスタンスを使う（`lib/api-error-message.ts` と同じ理由）。
- ⇒ i18n を読まないテスト 3 本（`schema.behavior.test.ts` ・`schema.test.ts` ・`combo-damage.test.ts`）の先頭に `import "@/lib/i18n";` を足した。**期待値は不変**。
- `useTagFormDialog.ts` の `{ error }` は着手前から `t` で引いていた（実査）。zod の既定の文言（`lib/zod-messages.ts`）は変えていない。

### 2.6 `lib/ja-label.ts` の削除（§4.5）

- 本番で値を使っていた 9 本: 解決関数の既定の引数 `= jaLabel`（`constants/oki.ts` 2 ・`features/combo/utils.ts` 6 ・`moves/types.ts` 1 ・`DuplicateRealtimeWarning.tsx` 2 ・`PresetAliasEditor.tsx` 1）は**外して必須にした**。⇒ 型検査が既定に頼っていた本番の呼び出しを 2 つ拾った（§1 の「マス」）。
- 撤去した写し（本番の読み手 0）: `OKI_ATTACK_TYPE_LABELS` ・`OKI_TECH_TYPE_LABELS` ・`OKI_USES_DR_LABEL` ・`OKI_NO_GAUGE_LABEL` ・`OKI_VERIFIED_LABEL` ・`OKI_VERIFIED_STATE_LABELS` ・`STARTER_MEATY_LABEL` ・`POSITION_LABELS` ・`OPPONENT_STANCE_LABELS` ・`HIT_TYPE_LABELS` ・`OPPONENT_SIZE_LABELS` ・`STARTER_MEATY_LABELS` ・`RECIPE_EMPTY_LABEL` ・`RECIPE_STEPS_EMPTY_LABEL` ・`GAUGE_AT_START_LABEL_JA` ・`GAUGE_CONSUMED_LABEL_JA` ・`PUNISH_VERDICT_LABEL_KEYS`。テストだけが読んでいたものはテストの側を `jaLabel(<KEY>)` へ直した。
- **日本語を固定で引く本番の箇所が 2 つ残る**（`ja.json` を直に引く）: 外部の AI へのプロンプトのカテゴリ名（`features/intake/prompt.ts`。旧 `MOVE_CATEGORY_LABEL_JA`。プロンプトは日本語のまま＝`M51-02b` §9.4-1 (b)）・キーボードの旧い保存値「(不明なキー)」の照合（`features/keyboard/excludedKeys.ts`）。
- 型だけの利用者 17 本は import 先を `@/lib/translate` へ付け替えただけ。

### 2.7 失敗の表示（§4.5）

- `apiErrorReason` を広げた: `HTTP <status>: <本文>` の形に加え、**本文を構造で持つエラー（`ApiError` 等の `body.error`）も読む**。
- ゴミ箱の復元 ・完全削除のフック（`useRestoreCombo` ・`usePermanentDelete`）は `Error(サーバの message)` を投げてコードを捨てていた ⇒ **`ApiError` を投げる**（`message` は従来どおり）。表示の 5 か所（ゴミ箱の行 2 ・ゴミ箱の詳細 2 ・詳細のセットプレイ削除 1）を `apiErrorReason` へ。`combo_not_in_trash` に `en` の訳文を足した（`ja` は空＝サーバの文面。サーバの文面は英語のまま）。
- fetchJSON の読み込みの失敗: 一覧 ・マイコンボ ・詳細 ・詳細のレシピ ・設定 ・エディタ ・ヘルスチェックの 7 画面。
- タグ: `tagApiErrorReason`（`features/tag/api/tagErrorMessage.ts`）。**`useTagFormDialog.ts` の 57-58 行と `tagApi.ts` の 80 行は DES-006 ・`TagManagementPage.tsx:49` が行番号で引いている**（`E-846`）。⇒ `tagApi.ts` は末尾で再 export、`useTagFormDialog.ts` は既存の import 行を書き換えただけにし、**行はずらしていない**（`sed -n 57,58p` ・`sed -n 80p` で確かめた）。⇒ **行番号の参照を直した箇所は 0**。

### 2.8 レシピの修飾フラグのバッジ（§9.4-3 (b)）

- `RecipeText` のバッジの表示の語を `flagLabelKey(serverText)` → `t(labelKey)` で引き直す（`recipeDisplay.ts`）。照合は従来どおり `serverText`。
- **範囲外のまま（サーバの語）**: `title`（ホバー）・書き出し ・コピー ・確定反撃のレシピの素の文字列 ・非技ステップの語（生ラッシュ等）。⇒ `RecipeText` の技の表記（バッジを抜いた残り）を `<span data-i18n-data="recipe">` で包み、`title` を持つ要素に `data-i18n-data-attrs="title"` を付けた（英語の見張りがそれと分かって外す。除いた数は毎回出力に出る）。ゴミ箱の詳細のレシピ（素の文字列）にも `data-i18n-data="recipe"`。

### 2.9 ウィザード（§4.4）

- `initialWizardPresetId`（`features/wizard/initialPreset.ts`）。**描画のたびにその時点の言語で決める**（Step 2 で言語を替えると Step 4 に効く）。利用者が Step 4 で選んだら `chosenPresetId` が勝つ。
- **言語に合わせるのは未初期化（`isInitialized = false`）のときだけ**。初期化済みの利用者が `/wizard` を URL で開き直したとき、選んである既定を言語で書き換えないため（**撤退条件 2 の経路を塞いだ**。`/wizard` のルートは初期化の後も開ける＝実査）。
- ウィザードの外（後から英語に替えた）では既定を変えない（§9.4-1 (a)）。

### 2.10 その他

- `lib/character-sort.ts:11` の「ラベルが ja 固定であるあいだは」は **失効していた**（`M24-07` でラベル ・並びとも言語に従う形へ戻っている）。旧記述を残して失効の印を付けた（§3.3-9）。

---

## 3. 着手前の確認（§3.3）

Plan で示した表の要旨（HEAD `647f36c`）:

| # | 事実 |
|---|---|
| 1 | 床 27 行 ・印 43 行（§2.1） |
| 2 | ナビ 11 本 ＋ メニューの 2 語。設定 ・ウィザードと同じ `selectLanguage` を使える |
| 3 | `is_builtin` ＋ `code` で区別できる。名前を出す面は §2.3 の表 |
| 4 | ウィザードは完了の時点で `config.toml` の `defaults.preset_id` を書く。「利用者が選んだ」と「初期のまま」は区別できない（id を 1 つ持つだけ）。`/wizard` は初期化後も URL で開ける |
| 5 | Step 2 で選ぶと i18n はその場で切り替わり、後の段は英語。Step 3 のキャラ名は既に `characterDisplayName`。残りはプリセットの名前 |
| 6 | タグ＝サーバの message を直に出す ・backup ／ auth＝キーを引くだけ ・fetchJSON の生の文面＝7 画面 ・ゴミ箱＝コードを捨てる |
| 7 | `ja-label.ts` の値の利用者 9 本 ・型だけ 17 本 ・テスト 17 本 |
| 8 | バッジは `serverText` の照合で作る ⇒ `labelKey` へ引き直せる。非技ステップの語は素の文字列に混ざる |
| 9 | 失効の疑い ⇒ 失効していた（§2.10） |
| 10 | 段 (ii) の基準値＝下 |

段 (ii) の基準値（`647f36c`。出力はファイルへ全量）:

```
$ (cd web && pnpm install --frozen-lockfile)      INSTALL_EXIT=0
$ make test-go-debug; echo $?                      EXIT=0   ok 73 行 ・"^--- FAIL|^FAIL" 0 件
$ make test-web; echo $?                           EXIT=0
 Test Files  285 passed (285)
      Tests  3871 passed (3871)
```

E2E の全数の基準値は取っていない（段 (ii) の最終で全数を回す）。

---

## 4. 破壊確認（§4.9。壊すのは 1 か所ずつ ・必ず戻した）

### 4.1 `ja` の文言（§4.9-1）— `ja.json` の `header.nav.combos`「コンボ一覧」→「コンボ一欄」

移す前（`647f36c`）は `Header.test.tsx` が直書きの「コンボ一覧」を見て緑（基準値の全数 EXIT=0 に含まれる）。移した後に 1 文字変えた:

```
$ pnpm exec vitest run src/components/Header.test.tsx      D1 EXIT=1
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 8 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/components/Header.test.tsx > Header > PC サイズで NAV_LINKS の全 11 リンクを表示
TestingLibraryElementError: Unable to find an element with the text: コンボ一覧. …
```

### 4.2 本サブの画面の文言を直書きへ戻す（§4.9-2）— `ComboDetailPage.tsx` の `{t("comboDetail.setups.add")}` → `セットプレイ追加`

```
$ bash scripts/check-ui-japanese-literals.sh               D2 floor EXIT=1
現在 1 行 / ベースライン 0 行(印 i18n-allow で除いた行: 43)
NG  ベースラインから 1 行増えた

$ make e2e-only P="m51-02c"                                 D2 E2E EXIT=2
    Error: /combos/1: 英語の画面に残った日本語
    +     "text": "セットプレイ追加",
  1 failed
  4 passed (47.4s)
```

- 1 回目は spec の個別の主張（「Add Setplay が見える」）が先に落ちた。⇒ **汎用の見張りで赤になることを示すため、詳細ページは見張りを先に回す順へ直した**（`dc9082a`）うえで取り直したのが上の出力。

### 4.3 ウィザードの初期選択（§4.9-3）— `WizardPage.tsx` の初期選択を `config.defaults.presetId` 固定へ戻す

```
$ pnpm exec vitest run src/pages/WizardPage.test.tsx       D3 EXIT=1
 FAIL  src/pages/WizardPage.test.tsx > WizardPage > Step 4 の初期選択(M51-02c) > 英語を選ぶと Step 4 の初期選択は SRK(id 5)
Expected: "5"
Received: "1"
```

### 4.4 組み込みプリセットの名前の関数（§4.9-4）— `PresetSwitcher.tsx` の `{presetDisplayName(p, t)}` → `{p.name}`

```
$ pnpm exec vitest run src/features/preset/displayName.surfaces.test.ts   D4 EXIT=1
 FAIL  … > features/combo/components/PresetSwitcher.tsx は presetDisplayName を通すか、名前を出さない理由を持つ
 FAIL  … > features/combo/components/PresetSwitcher.tsx はプリセットの .name を直に描かない
AssertionError: features/combo/components/PresetSwitcher.tsx: expected [ '              {p.name}' ] to deeply equal []
```

### 4.5 戻した後

各破壊の後に写し（`scratchpad/bk/`）から戻し、`git status --short` を見た。D1 の後＝空 ／ D2〜D4 の後＝`M web/e2e/m51-02c-rest-header-wizard-en.spec.ts` だけ（§4.2 の意図した直し。`dc9082a` でコミット）。

---

## 5. テスト

### 5.1 段 (ii)（コード `dc9082a` で実測。出力はファイルへ全量）

```
$ (cd web && pnpm install --frozen-lockfile)      INSTALL_EXIT=0
$ make test-go-debug > go.txt 2>&1; echo $?        EXIT=0
$ grep -cE "^ok " go.txt                           73     （internal/api/debug を含む）
$ grep -cE "^--- FAIL|^FAIL" go.txt                0
$ make test-web > web.txt 2>&1; echo $?            EXIT=0
 Test Files  290 passed (290)
      Tests  3928 passed (3928)
$ make e2e > e2e.txt 2>&1; echo $?                 EXIT=0
  509 passed (9.8m)
$ grep -cE "^\s+✘" e2e.txt                         0
```

- 実行中に `fa16c65`（`Header.tsx` の**コメント 1 行だけ**の直し）をコミットした。振る舞いは変わらない。
- 全数でも新しい spec（5 本）は緑（M51-02b で起きた「他の spec のデータが出て赤」は、`data-i18n-data` の印 ・`apiData` で起きなかった）。

### 5.2 段 (i)

- 触った面ごとに `pnpm exec vitest run <ファイル>`（ヘッダ ・スキーマ ・プリセット ・ウィザード ・タグ ・ゴミ箱 ・エラー ・RecipeText ・ロケール 等。いずれも EXIT=0）。`pnpm exec tsc --noEmit -p tsconfig.json` EXIT=0 ・`pnpm typecheck:e2e` EXIT=0。
- 途中の全数（`efca9f5` の後、`ja-label` の作業中）: 赤は実行中に移した `src/lib/ja-label.test.ts` の 1 本だけ（3917 件は緑）。⇒ ヘッダの変更が他のページのテストを赤にしていないことを確かめた。
- E2E: `make e2e-only P="m51-0"` EXIT=0（17 passed。`m51-01` ・`m51-02a` ・`m51-02b` ・`m51-02c`）。

### 5.3 E2E（§4.7）の中身

| テスト | 見るもの |
|---|---|
| 一覧 ・マイコンボ ・詳細 ・/setups/:id | 日本語が残らない ・詳細の「Add Setplay」・/setups/:id のキャラ名 Ryu |
| 比較 ・比較の追加 ・ゴミ箱 ・ゴミ箱の詳細 | 日本語が残らない ・捨てたコンボの行が出ている |
| タグ ・設定 ・プリセット | 日本語が残らない ・組み込みの英語名（SRK Notation ・Numpad Notation）が出る |
| ヘッダの言語の切り替え（ブラウザは ja-JP） | ヘッダで English → 英語 ・`<html lang="en">` ・再読み込み後も英語 |
| ウィザード Step 1〜8（LAN を有効にして全段） | 各段で日本語が残らない ・Step 4 の初期選択が SRK ・完了の PUT の `presetId` が SRK の id |

- ウィザードは、使い捨てスタックが他の spec で初期化済みになるため、**`GET /api/config` の `isInitialized` だけを `page.route` で false に差し替えて** `/wizard` を開く。**完了の `PUT` は横取りして中身を記録するだけで、実物の設定は書き換えない**。
- 除いた件数の出力（抜粋。`make e2e-only P="m51-0"` の 2 回目）:

```
[no-japanese] /combos: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 5 個 ・データの属性 0 個 ・残り 0 件
[no-japanese] /compare 追加のダイアログ: データの名前として除いた項目 2 件 ・[data-i18n-data] の要素 7 個 ・データの属性 7 個 ・残り 0 件
[no-japanese] /settings: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 2 個 ・データの属性 0 個 ・残り 0 件
[no-japanese] wizard step 2: データの名前として除いた項目 0 件 ・[data-i18n-data] の要素 2 個 ・データの属性 0 個 ・残り 0 件
```

### 5.4 段 (ii)（取り込み後。コード `2cd3321` で実測＝最終。出力はファイルへ全量）

```
$ (cd web && pnpm install --frozen-lockfile)      INSTALL_EXIT=0
$ make test-go-debug > go.txt 2>&1; echo $?        EXIT=0
$ grep -cE "^ok " go.txt                           73     （internal/api/debug を含む）
$ grep -cE "^--- FAIL|^FAIL" go.txt                0
$ make test-web > web.txt 2>&1; echo $?            EXIT=0
 Test Files  290 passed (290)
      Tests  3930 passed (3930)
$ make e2e > e2e.txt 2>&1; echo $?                 EXIT=0
  509 passed (9.8m)
$ grep -cE "^\s+✘" e2e.txt                         0
```

- §5.1 からの増分＝Vitest ＋2（`PresetEditPage.test.tsx` の回帰 2 本＝レビュー 中-3）。
- 1 回目の取り込み後の実行（`c16f1b7`）は、低-1 の直しを入れるため途中で止めた（結果は使っていない）。`2cd3321` 以降のコミットは文書だけ（`git diff --stat 2cd3321 HEAD -- web internal cmd migrations` は空＝§10）。

---

## 6. 品質チェック（§7.3）

HEAD `ba70eba`（＋本報告の未コミットの追記）で、`check-artifact-integrity.sh` を 1 本目に、`scripts/check-*.sh` の全数からリリース系 5 本（`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-release-version.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh`）を除いた 21 本:

```
check-artifact-integrity.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

- 途中で 1 回 `check-code-doc-refs.sh` が赤（`Header.tsx` の注記が指示書の無い `M51-03` を名指していた）⇒ `fa16c65` で直した。
- この手番で `docs/progress/` に作ったファイル（本報告 ・レビュー報告書）と設計伝達レポートを `check-md-emphasis.sh` のファイル引数モードへ渡した＝検出 0 行。

---

## 7. 開発者の手動確認（§7.1-3）

**実施済み（2026-11-03）。逐語＝「確認完了。全て問題なし。」**

- 手順（製造が対話で示した形）: `make build-windows` の exe を空のフォルダへ置き（`config.toml` 無し）、PowerShell で `$env:APPDATA` を別のフォルダへ向けて起動 ・ブラウザの言語を英語にしてプライベートウィンドウで開く。
- 項目: (a) 英語で初回起動しウィザードを最後まで通す ・日本語が残らない ・Step 4 の初期選択が SRK ／ (b) ヘッダの切り替えで日本語 ⇄ 英語 ・再読み込み後も保たれる ／ (c) 英語でプリセット管理 ・設定 ・詳細のプリセットの選択に組み込みの英語名 ／ (d) 英語で一覧 ・詳細 ・比較 ・ゴミ箱 ・タグ ・設定にデータの名前のほかに日本語が残らない ／ (e) 日本語に戻して見え方が変わらない ⇒ **すべて問題なし**。

---

## 8. 既知の影響 ・判断

- **指示書の範囲外の追加 1 件＝システムタグの名前の翻訳（`tagDisplayName`。§2.4）**。E2E がタグ管理の画面で日本語のシステムタグ名を検出したため足した。**レビュー 中-1 が開発者の追認事項とした ⇒ 開発者が追認した（2026-11-03・対話。「残す」）**。設計伝達レポート §2-1 は受理の扱いで設計卓へ（`DES-005` への明文化）。
- **日本語の見え方が変わる 1 か所**＝fetchJSON の読み込みの失敗の文面（§1.3）。
- 設計書が撤去した `lib/ja-label.ts` ・`OKI_*_LABELS` を名指している（DES-004:224 ・DES-003:1026 ・DES-005:623 ・:644。レビュー 高-5）⇒ 設計伝達レポート §1 で設計卓へ。

---

## 9. レビューと取り込み（Phase B ・C）

- レビュー報告書: `docs/progress/m51-02c-review.md`（fresh subagent。レビュー時点の HEAD＝`841e1c8`）。
- **高 5 / 中 3 / 低 6 ＝全 14 件。採用 12（うち一部採用 1）・不採用 1（低-5＝繰越）・設計卓へ渡す 1（高-5＝採用扱い）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。**
- 採否と理由の表はレビュー報告書の末尾「取り込み結果（自動トリアージ）」。取り込みのコミット＝`c16f1b7` ・`2cd3321`。
- 取り込みでソースを変えたので、段 (ii) を回し直した（§5.4。最終）。

---

## 10. 報告を書いた後の検査

`progress-log.md` へ索引行を追記した後（`ba70eba`）、本報告を書き終えてから、報告を入力に取る検査を回し直した（結果は下のコマンドの実行で確かめ、最後のコミットの直前に回した値）:

```
check-progress-log-index.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-doc-inventory.sh EXIT=0
```

- `git diff --stat 2cd3321 HEAD -- web internal cmd migrations` は空（取り込み後の段 (ii) の後はコードを変えていない）。

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 製造は払い出していない（設計卓が受理の手番で起票＝指示書ヘッダ）。⇒ `change-number-registry.md` の更新なし。原稿は設計伝達レポート §6。
- **マイグレ連番**: 消費なし（`migrations/` の差分 0）。
- **版を上げた文書の参照元**: 版を上げた文書なし。
- **`progress-log.md` の索引行**: 追記した（`ba70eba`。§10 の `check-progress-log-index.sh` で確かめた）。
- **`web/CLAUDE.md` §1 #14**: **書き手を 2 面 → 3 面へ直した**（共通ヘッダの言語メニューが加わった。キー ・値の形 ・用途は不変。レビュー 高-4）。新しいキーは足していない。CHANGE の反映は設計卓（設計伝達レポート §1）。
- **`docs-map.md`**: 再生成しない（`D-979`。設計卓の手番）。
- **`followup-backlog.md`**: 編集していない（`D-838`）。候補は設計伝達レポート §4。
