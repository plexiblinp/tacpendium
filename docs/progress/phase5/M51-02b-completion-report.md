# M51-02b 完了報告 — 日本語のハードコードを直す②（確定反撃 ・取込 ・書き出し）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M51-02b-hardcode-punish-intake-export.md` v1.0.0 |
| ブランチ | `claude/m51-02b`（セッション開始時は detached HEAD。開発者の許可を得て `git branch claude/m51-02b` で名を付けた＝`remote-ops.md` §6.1.1） |
| 着手基点 | `15d52a5`（`origin/main`） |
| 実施 | 製造担当 Claude Code（`/ipf M51-02b`）。2026-11-02 |
| CHANGE / マイグレ / 依存 | CHANGE 要（設計卓が起票＝指示書ヘッダ。as-built は設計伝達レポート §1）／ マイグレ 0 ／ 新規依存 0 ／ Go ・API の変更 0 |

---

## 0. Plan の承認（§9.4 ・§4.1。2026-11-02・対話）

開発者の回答（逐語の要旨）:

| 点 | 回答 |
|---|---|
| §9.4-1 他から引っ越しのプロンプト | **「いったん日本語のまま。」**（加えて「英語版技名も作って、プロンプトは英語固定、結果の言語は設定次第みたいな形にしたい。このアイデアは今ではないので設計伝達レポートで触れる程度でいい」） |
| §9.4-2 書き出しの言語 | **(a) 書き出す時点の画面の言語** |
| エラーの表示（日本語の見え方が変わる） | **(A) 本文を読んでサーバの文面を出す**（生の `HTTP 400: {json}` をやめる。02a §2-1 と同型の逸脱として設計伝達レポート §2 に書く） |
| §4.1 振り分け | **提示の表のとおり** |

---

## 1. 作ったもの（§1.2 の 1〜7）

| # | 結果 |
|---|---|
| 1 | 確定反撃（2 画面 ・部品 ・`constants/punish.ts`）・取込（`ComboImportPage` ・確認ダイアログ）・他から引っ越し（`IntakeHelperPage` ・`intake/review.ts`）・書き出し（`combo-io/*`）の画面に出る日本語を訳のキーへ移した。**`ja.json` に 276 キー追加**（`punish` 125 ・`intake` 66 ・`importCsv` 58 ・`exportDoc` 24 ・`errors.api` 3〔レビュー 中-4〕）。**既存キーの値の変更 0 ・削除 0**（`15d52a5` との突き合わせ） |
| 2 | PDF ・画像 ・クリップボードの人が読む文言は書き出す時点の画面の言語（§9.4-2 (a)）。CSV は変えていない（サーバ生成。フロントは言語を送らない） |
| 3 | キャラ名: `export-model.ts`（`characterDisplayName(c, lang)`）・`usePreviewNames.ts` ・確定反撃の相手キャラ名（`PunishList` ・`HiddenItemsPanel`）。flag 型のキャラ固有状態の名前も言語に従う（`resolveCustomStatesForDisplay`。統合の手番で見つけた漏れ＝§8-2） |
| 4 | エラー: 共通関数 `apiErrorReason`（`web/src/lib/api-error-message.ts`）を足し、確定反撃 ・取込 ・他から引っ越しの失敗の表示へ当てた（§2.2） |
| 5 | E2E `web/e2e/m51-02b-punish-intake-export-en.spec.ts`（4 本）＋ 下ごしらえ `web/e2e/support/no-japanese.ts`。確定反撃のレシピの `<span>` に `data-i18n-data="recipe"`（§5.1） |
| 6 | 床 **470 → 27**（印の床 28 → 43）。床の値の変更は `452b5e2`。以降のコミット（注記 ・E2E ・取り込み）で件数は変わらない＝最後に回した結果は §10 |
| 7 | `web/CLAUDE.md` §1 #9 に保存値の形を書き足した（`76b23e9`。キー名 ・他の行は不変） |

### 1.1 変更統計（`E-225`）

```
$ git diff --stat 15d52a5 | tail -1
 70 files changed, 4321 insertions(+), 742 deletions(-)    ← fb9b26f の時点（報告 ・レビュー ・設計伝達レポートを含む）

$ git diff --name-status 15d52a5 | grep '^A'
A	docs/handover/design-reports/20261102-m51-02b-design-exceptions.md
A	docs/progress/M51-02b-completion-report.md
A	docs/progress/m51-02b-review.md
A	web/e2e/m51-02b-punish-intake-export-en.spec.ts
A	web/e2e/support/no-japanese.ts
A	web/src/features/combo-io/api.test.tsx
A	web/src/features/combo-io/usePreviewNames.test.tsx
A	web/src/features/intake/example-ai-output.ja.txt
A	web/src/features/intake/example-combos.ja.txt
A	web/src/features/intake/examples.ts
A	web/src/features/intake/prompt-body.ja.txt
A	web/src/features/intake/raw-text.d.ts
A	web/src/pages/IntakeHelperPage.test.tsx
```

新規のファイルはすべて `A`（新規）であり、既存のファイルを上書きしたものは無い（作る前に同名を確かめた）。

### 1.2 変えていないもの（§2.2）

```
$ git diff --stat 15d52a5 -- internal/ cmd/ migrations/ docs/design/ go.mod web/package.json
（出力なし）
```

`docs/handover/` は設計伝達レポートの 1 本だけ（新規）。

`features/combo/schema.ts`（zod）・`useTagFormDialog.ts` ・`components/Header.tsx` の差分 0。`followup-backlog.md` の差分 0。

### 1.3 `ja` の文言が変わっていないこと

- 既存キーの値の変更 0（上）。
- 移す前の版で取った全文の固定（inline snapshot ・全文の文字列）が移した後も緑: `IntakeHelperPage.test.tsx` ・`ComboImportPage.test.tsx`（全文 ・属性 ・トースト）・`prompt.test.ts`（プロンプトの全文 3 通り）・確定反撃の既存 353 件（移す前 EXIT=0 → 移した後 366 件 EXIT=0）。
- **例外（意図した変更）**: 失敗の表示で生の `HTTP 400: {json}` がサーバの文面になった（§0 の (A)。§2.2）。

---

## 2. 仕様（as-built）

### 2.1 振り分け（§4.1。着手前の実測 470 行 ・HEAD `15d52a5`）

| ファイル | 行 | 振り先 |
|---|---|---|
| `pages/IntakeHelperPage.tsx` | 100 | 本サブ |
| `features/intake/prompt.ts` | 72 | 本サブ（プロンプトは日本語のまま＝§2.3） |
| `pages/ComboImportPage.tsx` | 54 | 本サブ |
| `features/punish/components/PunishTree.tsx` | 46 | 本サブ（`/punish/search`） |
| `constants/punish.ts` | 39 | 本サブ（確定反撃 2 画面 ＋ **エディタ**〔`ComboEditor` が 2 定数を使う。呼び出し側を直した〕） |
| `PunishList.tsx` 36 ・`HiddenItemsPanel.tsx` 15 ・`PunishListPage.tsx` 12 | 63 | 本サブ（`/punish/list`） |
| `pages/PunishSearchPage.tsx` | 15 | 本サブ |
| `combo-io/export-model.ts` 14 ・`export-items.ts` 13 ・`ComboExportDocument.tsx` 4 ・`clipboard.ts` 4 ・`export-image/capture.ts` 5 ・`pdf.ts` 1 | 41 | 本サブ（書き出し） |
| `combo-io/components/ExportDialog.tsx` | 2 | 本サブ（**部品が `combo-io` に在る**＝§4.1 の規則。開くのは**コンボ一覧とマイコンボ**〔`ComboListPage` ・`MyComboPage`〕。詳細は開かない＝レビュー 中-5 で是正） |
| `ImportCommitConfirmDialog.tsx` 6 ・`setup-parent-outcome.ts` 1 ・`intake/review.ts` 2 ・`punish/materializeError.ts` 2 | 11 | 本サブ |
| 計 | **443** | 撤退条件 1（450 行超）に当たらない |
| `components/Header.tsx` 13 ・`features/combo/schema.ts` 6 ・`ComboDetailPage.tsx` 1 ・一覧 ・詳細 ・ゴミ箱 ・比較の部品 7 本 各 1 | 27 | `02c` |

### 2.2 エラー（`apiErrorReason`）

- `apiErrorReason(err, t?)`: 本文が `{ error: { code, message } }` なら `translateApiErrorCode(code, message, t)`（`ja` は空文字のキー＝サーバの文面 ・`en` は汎用の訳文＝02a の形）。JSON でない ・message が無いときは元の message。
- 当てた経路: 確定反撃の採用解除 ・非表示 ・隠したものの解除（2 か所）・走査 ・取得の失敗 ／ 取込のプレビュー ・実行の失敗 ／ 他から引っ越しの照合 ・CSV 生成の失敗。前置きはキー（例 `punish.toast.unadoptFailed`＝「解除に失敗しました: {{reason}}」）。
- `materializeError.ts` の前置き 2 文もキーへ（関数は `t` を任意で受け、省略時は既定の i18n）。

### 2.3 他から引っ越しのプロンプト（§9.4-1 (b)）

- 本文は**1 文字も変えず** `features/intake/prompt-body.ja.txt` へ移し `?raw` で読む（テンプレートリテラルの中には印のコメントを置けないため）。型は `features/intake/raw-text.d.ts`（`*.txt?raw` だけを宣言。`tsconfig` に `vite/client` が無い）。
- プロンプトの中の 1 行の文 5 本（貼付のプレースホルダ ・技データ無しの文 ・`（${category}）`・独自ルールの見出し ・別名辞書の見出し）は印 `i18n-allow: 外部AIへのプロンプト`。カテゴリ名は `MOVE_CATEGORY_LABEL_JA`、キャラ名は `nameJa` のまま。
- 画面の「取り込める例」（AI の出力の見本のパイプ表 ・例の 2 本 ・注記の技名）は日本語のまま `example-*.ja.txt` ・`examples.ts` に置き、`data-i18n-data="intake-example"` の要素へ入れた（E2E が名指しで除く）。周りの説明文 ・「メモの書き方のコツ」は訳した（en の記法の例は推測で書いた＝`2LP x2-3` 等）。
- ★`.txt` は `check-ui-japanese-literals.sh` の対象外である（`.ts` / `.tsx` だけを見る）。

### 2.4 書き出し（§3.3-4）

| 面 | (a) 人が読む文言＝画面の言語 | (b) 機械が読む値＝言語で変えない |
|---|---|---|
| CSV（zip） | なし | **全体**（サーバ生成。列名 ・エントリ名 ・値。フロントは言語を送らない） |
| PDF ・PNG（`ComboExportDocument` ・`export-model`） | 項目名 ・タイトルの「(下書き)」・キャラ名 ・範囲ラベル ・ページ番号 ・注記 ・「出力対象がありません」・状況 ・ゲージ ・起き攻め ・キャラ固有状態の語 | なし |
| クリップボード（TSV ・HTML） | 見出し「コンボ」・項目名 ・上と同じ値の語 | なし（人が貼って読む文） |
| 書き出しダイアログ | 項目のチェックボックス ・形式の区切り（`・` / `, `） | なし |
| 他から引っ越しのプロンプト | 周りの案内文 | **本文**（外部の AI への入力＝§9.4-1 (b)） |

- データの名前（技の表記 ・タグ名 ・メモ ・セットプレイ名）は訳さない。
- 分けられない箇所（撤退条件 2）は無かった。
- ★PDF ・PNG は DOM を画像にして束ねるため、生成物の文字は取れない。⇒ **部品テスト**（`ComboExportDocument.test.tsx` ・`export-model.test.ts` ・`clipboard.test.ts`）で en を見た。

### 2.5 見張りの床

```
$ bash scripts/check-ui-japanese-literals.sh
対象範囲: web/src のテスト以外の *.ts / *.tsx 402 本
現在 27 行 / ベースライン 27 行(印 i18n-allow で除いた行: 43)
結果: 違反なし
```

- 印の床 28 → 43（＋15）: 書き出しの開発用の `throw` 8（`capture.ts` 5 ・`pdf.ts` 1 ・`clipboard.ts` 2。`runExport` が握って形式の名前だけをトーストし、message は画面に出ない ／ `copyPlainText` の失敗は `IntakeHelperPage` が自前の文でトーストする）・プロンプトの 1 行の文 5 ・見本の技名 2（`examples.ts`。画面に出るが `data-i18n-data` の要素の中＝データ）。
- 残りの 27 行はすべて `02c` のファイル（§2.1 の下の行）。

### 2.6 照合用の日本語（§3.3-3）

- 本サブの範囲に**表示と照合を兼ねる定数は無かった**（`constants/punish.ts` のラベルは比較に使われていない）。
- 取込の照合（技名 ・表記）はサーバ（`intake.Resolve`）で行う。フロントは貼り付けた文をそのまま送る（英語でも同じ＝§4.3 のテスト）。確信度「高 ・中 ・低」は AI の出力の素通し。

### 2.7 `lib/ja-label.ts`（§4.5）

**本サブの範囲で最後の利用者は外れない（消していない）。** 本番の利用者 26 本（`git grep` の実測）:

- **値（`jaLabel`）9 本**: `constants/combo-list.ts` ・`constants/oki.ts` ・`features/combo/components/DuplicateRealtimeWarning.tsx` ・`features/combo/labels.ts` ・`features/combo/recipeDisplay.ts` ・`features/combo/utils.ts` ・`features/keyboard/excludedKeys.ts` ・`features/moves/types.ts`（プロンプトのカテゴリ名＝日本語のまま）・`features/preset/components/PresetAliasEditor.tsx`
- **型（`Translate` 等）だけ 17 本**: `constants/punish.ts` ・`combo-io/clipboard.ts` ・`combo-io/export-model.ts` ・`combo-io/run-export.ts` ・`intake/review.ts`（以上 本サブで増えた）・`ComboDraftToggleField` ・`ComboEditor` ・`ComboEditorBasicFields` ・`ModifiersEditor` ・`StepRow` ・`gamepad/{calibration,logicalButtons,shortcut}` ・`keyboard/labels` ・`moves/MoveEditGrid` ・`preset/PresetCopyDialog` ・`setup/SetupRecipeEditor`
- 本サブで本番の読み手が 0 になった日本語の写し: `GAUGE_AT_START_LABEL_JA` ・`GAUGE_CONSUMED_LABEL_JA`（`features/combo/labels.ts`。テストだけが読む。注記で撤去の候補とした）。02a の申し送りの 5 つ（`STARTER_MEATY_LABEL` 等）は本サブのファイルに無く、触っていない。

---

## 3. 着手前の確認（§3.3）

| # | 結果 |
|---|---|
| 1 | `15d52a5` で 470 行 ・印 28（EXIT=0）。ファイルごとの内訳は §2.1 |
| 2 | §2.1 |
| 3 | §2.6 |
| 4 | §2.4 |
| 5 | `export-model.ts:70` ・`usePreviewNames.ts:79` ・確定反撃の相手キャラ名。キャラの選択欄（`CharacterSelector`）は 02a で済み。プロンプトのキャラ名は `nameJa` のまま（§2.3） |
| 6 | §2.2（生の `e.message` を出していた 9 経路 ＋ `materializeError`） |
| 7 | §2.7 |
| 8 | Vitest は `src/test/setup-language.ts` で ja。英語のテストは中で `i18n.changeLanguage("en")`。E2E は `ja-JP` が既定で、本サブの spec だけ `test.use({ locale: "en-US" })`。複数形キーは使っていない |
| 9 | 段 (ii) の基準は着手前の全数を回していない。⇒ §5 の値を本サブの完了時点の値として記録する |

---

## 4. 破壊確認（§4.8。壊すのは 1 か所ずつ ・必ず戻した）

### 4.1 `ja` の文言（§4.8-1）— `ja.json` の `intake.resolve`「照合」→「照合X」

```
$ pnpm exec vitest run src/pages/IntakeHelperPage.test.tsx      EXIT=1
     × ja: 移す前と同じ文言(本文と属性)
      Tests  1 failed | 3 passed (4)
（戻した後）    "resolve": "照合",
```

### 4.2 §4.6 の E2E（§4.8-2）— `ComboImportPage.tsx` の説明文の後ろへ「取込の説明」を直書き

```
$ make e2e-only P=m51-02b      EXIT=2
  ✘ … › 取込(CSV)のプレビュー
  ✘ … › 他から引っ越し(照合結果 → 取込プレビュー)
    +     "text": "取込の説明",
（戻した後 git status --short は新しい spec 2 本の ?? だけ）
```

### 4.3 照合用の日本語（§4.8-3）— プロンプトのカテゴリ名を画面の言語に従わせる（`moveCategoryLabel(m.category, i18next.t)`）

```
$ pnpm exec vitest run src/pages/IntakeHelperPage.test.tsx      EXIT=1
     × en でもコピーするプロンプトは日本語のまま(キャラ名も nameJa)
AssertionError: expected 'あなたは格闘ゲーム「ストリートファイター6」…' to contain '- しゃがみ中K（通常技）'
+ - しゃがみ中K（Normal）
```

あわせて「英語でも照合へ送る貼付テキストは日本語のまま」（`{ characterCode: "ryu", text: <貼付> }`）が緑。★照合そのものはサーバの処理であり、フロントの照合の値はプロンプトの語（技一覧 ・カテゴリ）である。

### 4.4 書き出しの機械の値（§4.8-4）— CSV の要求に `&lang=${document.documentElement.lang}` を足す

```
$ pnpm exec vitest run src/features/combo-io/api.test.tsx      EXIT=1
     × ja と en で URL ・メソッド ・送る値が同じ(言語を送らない)
Expected: "/api/export/csv?range=filter&…&isDraft=false&lang=ja"
Received: "/api/export/csv?range=filter&…&isDraft=false&lang=en"
```

★CSV の列名はサーバ（Go の `csvcore`）が持ち、本サブは Go を変えていない。⇒ 「英語で書き出した CSV の取り込みが日本語のものと同じ」は「**フロントが言語で要求を変えない**」ことで保証し、その破れ方（言語を送る）で赤になることを示した。

### 4.5 戻した後

```
$ git status --short
?? web/e2e/m51-02b-punish-intake-export-en.spec.ts
?? web/e2e/support/no-japanese.ts
$ git diff --stat
（出力なし）
```

---

## 5. テスト

### 5.1 段 (ii)（コード `3646b50` で実測。出力はファイルへ全量）

```
$ (cd web && pnpm install --frozen-lockfile)      INSTALL_EXIT=0
$ make test-go-debug > ii-go.txt 2>&1; echo $?     GO_EXIT=0
$ grep -cE "^--- FAIL" ii-go.txt                   0
$ grep -cE "^ok " ii-go.txt                        73     （internal/api/debug を含む）
$ make test-web > ii-web.txt 2>&1; echo $?         WEB_EXIT=0
 Test Files  284 passed (284)
      Tests  3867 passed (3867)
$ make e2e > ii-e2e.txt 2>&1; echo $?              E2E_EXIT=2
  2 failed
  502 passed (12.2m)
```

- E2E の赤 2 件は本サブの新しい spec（確定反撃の 2 画面）。原因＝**全数では他の spec が作ったコンボが確定反撃の画面に出て、そのレシピの文字列（サーバが組む非技ステップの語「生ラッシュ」）が残った**（単独の実行では出ない）。確定反撃の画面は `RecipeText` を通らずレシピを素の文字列で出す。サーバが組む語は指示書 §1.3 の範囲外。
- 直しの経緯: ① API から集めたレシピの文字列 ・ステップを除く（`f108467`。2 回目の全数 504 passed）→ ② ステップ単位だと「前方ステップ」（レーンの語）を飲むと分かり、全体だけを除く（`f7a225f`）→ 3 回目の全数で赤 2（**1 ステップのレシピ「生ラッシュ」は UI の語と同じで除けない**）→ ③ **確定反撃のレシピの `<span>` に `data-i18n-data="recipe"` を付け、要素ごと除く**（`40d2076`。文字列での除外はやめた）。最終は §5.4。

### 5.2 段 (i)

- 各レーン: `make test-web-related`（確定反撃 15 ファイル 366 件 ・取込 ・他から引っ越し 13 ファイル 108 件 ・書き出し 19 ファイル 216 件。いずれも EXIT=0）。
- 統合: `make test-web-related F="src/features/combo-io/export-model.ts src/features/combo/customStates.ts"` EXIT=0（42 ファイル 922 件）。
- `pnpm exec tsc --noEmit -p tsconfig.json` EXIT=0（出力 0 行）・`pnpm typecheck:e2e` EXIT=0。

### 5.3 E2E（§4.6）の中身

| テスト | 開いた状態 | 除いた項目（データ） |
|---|---|---|
| 確定反撃サーチ | `just_parry`: 成立ツリーを全部開き（作ったコンボ `#id` まで）、「反撃候補」「自動判定できない相手技」が出ている ・レーンのバッジが英語（「In place」）で、日本語のレーンの語だけのテキストが 0 ／ `block` も全部開く ／ `<details>` を全部開く | just_parry 5466 件 ・`[data-i18n-data]` 1338 個 ／ block 1783 件 ・615 個（全数の実行の値） |
| 確定反撃マイリスト | 採用した反撃を開き、隠したもの管理のタブ | 10 件 ・8 個 ／ 0 件（全数の実行の値） |
| 取込（CSV） | 選ぶ前 ／ プレビュー（仮登録 ・本登録 ・レシピ空のエラーの 3 行。キャラ名が「Ryu」） | 0 件 ／ 2 件 |
| 他から引っ越し | 入力（`<details>` を全部開く）→ 照合結果（技の選択肢のカテゴリが英語＝「(Normal)」「(Drive Impact)」が在り「（通常技）」が 0）→ 取込プレビュー | 0 ／ 195 ／ 0 件。`[data-i18n-data]` の要素 5 個（見本） |

- 除く集合: 技の表記（全プリセットのエイリアス）・技の nameJa ・notes ・プリセット名 ・タグ名 ・貼り付けた入力。**UI の語（`ja.json` の値）と同じタグ名 3 件 ・入力 0 件は除く対象から外した**。
- **除く集合のうち UI の語と同じもの（全種類で数えた＝レビュー 中-1）**: `7 件: ドライブインパクト / 後方ステップ / 前方ステップ / ドライブパリィ / 前ジャンプ / 後ろ投げ / 前投げ`（すべて技名。02a と同じく除く集合に残し、重なるレーンの語 ・カテゴリ名は上の表のとおり英語の表示を直接見る）。
- `[data-i18n-data]` の要素の中は見ない（他から引っ越しの見本 ・確定反撃のレシピの文字列）。textarea の中身（利用者が貼った入力）は見ない（placeholder ・aria-label は見る）。除くのは共通ヘッダ（`<nav>` を持つ `<header>`）だけ（02c の範囲。詳細の `ComboDetailHeader` は除かない＝レビュー 中-2）。
- 「取り込める例」が `[data-i18n-data]` として実在し、パイプ表を持つことを直接見ている。

### 5.4 段 (ii)（取り込み後 `40d2076` で回し直した＝最終。出力はファイルへ全量）

```
$ make test-go-debug > fin-go.txt 2>&1; echo $?     GO_EXIT=0
$ grep -cE "^--- FAIL" fin-go.txt                   0
$ grep -cE "^ok " fin-go.txt                        73
$ make test-web > fin-web.txt 2>&1; echo $?         WEB_EXIT=0
 Test Files  284 passed (284)
      Tests  3868 passed (3868)
$ make e2e > fin-e2e.txt 2>&1; echo $?              E2E_EXIT=0
  504 passed (11.7m)
```

- その後の `fb9b26f` は本サブの spec に直接の確かめ（レーンの語 ・カテゴリ名＝レビュー 中-1）を足しただけ: `make e2e-only P=m51-02b` EXIT=0 ・4 passed。足した確かめはレーンのバッジを「その場」の直書きへ戻すと赤になる（`getByText('In place')` が無い ・EXIT=2。戻した後 `git status --short` は spec の M だけ）。
- 2 回目の全数（`f108467`）も 504 passed、3 回目（`f7a225f`）は 502 passed ・2 failed（§5.1 の②→③）。

---

## 6. 品質チェック（§7.3）

```
（コード 3646b50 の時点。1 本目 check-artifact-integrity）
artifact-integrity EXIT=0          browser-storage-keys EXIT=0       change-number-sync EXIT=0
code-doc-refs EXIT=0 ※            completion-report-md-emphasis EXIT=0  derived-docs EXIT=0
doc-inventory EXIT=0               doc-refs EXIT=0                   enum-sync EXIT=0
followup-backlog EXIT=0            go-test-count1 EXIT=0             import-order EXIT=0
instruction-format EXIT=0          md-emphasis EXIT=0                migration-license EXIT=0
playbook-index EXIT=0              progress-log-index EXIT=0         public-snapshot EXIT=0
stop-discipline EXIT=0             third-party-attribution EXIT=0    ui-japanese-literals EXIT=0
```

- ※ `check-code-doc-refs.sh` は初回 EXIT=1（本サブの注記 3 か所が未発行の `M51-02c` を指していた）→「後続のサブ（M51-overview §3）」へ直して EXIT=0（`3646b50`）。残る `CHANGE-008` 2 件はベースライン内。
- `check-import-order.sh` は統合の時点で 99 / 98 だった（`usePreviewNames.test.tsx` の新規）→ 並べ替えて 98 / 98。

---

## 7. 開発者の手動確認（§7.1-4）

**済み（2026-11-02・開発者）。** 英語を選び、確定反撃サーチ（候補が出た状態）・確定反撃マイリスト ・コンボの取り込み（プレビューまで）・他から引っ越しの各画面を開き、データの名前のほかに日本語が残らないこと ／ 英語で PDF ・画像を書き出して見出し ・ラベルが英語であること ／ 日本語に戻して見え方が変わっていないこと——**「他の手動確認は問題なし」**（開発者の逐語）。

- **「取り込める例」（レビュー 低-4）**: 開発者の回答＝**「いまのままでいい。今後のテコ入れで英語版技名を作ったりするなら直す」**。⇒ 日本語のまま残すことが確定した（設計伝達レポート §4-2 の構想と一緒に直す）。
- **確定反撃の画面のレシピの「生ラッシュ」**: 開発者の問い＝**「どういう時に確定反撃の画面のレシピに出るか」**（語の意味は承知。「生ラッシュ単体で確定反撃のレシピとしてはどこにも出てこない気がする」）。⇒ **E2E で出たのはテスト用のデータである**: E2E の共通の下ごしらえ `minimalDraftSteps()`（`web/e2e/support/draft-combo.ts:27-31`）は、ステップが `modifiers.type = parry_drive_rush` の 1 本だけのコンボを作る（警告を 1 件も足さない最小の仮登録）。`m18-03a-punish-mylist.spec.ts` の C（:346-380）がこれを 2 件作り、ケンの弱波動拳の確定反撃として debug の口で登録する。全数の E2E は使い捨ての DB を共有するため、`/punish/list` の「区分を判定できない反撃」と `/punish/search` の手動確認レーンの「登録済みの確定反撃」（`PunishTree.tsx:844`）にレシピ「生ラッシュ」として出た。**実データで出るのは、生ラッシュのステップを含むコンボ**（例＝パリィ → 生ラッシュ → …）を確定反撃に採用したときに、レシピの途中に `… > 生ラッシュ > …` として出る場合だけ。

---

## 8. 既知の影響 ・判断

1. **失敗の表示の日本語が変わった**（§0 の (A)）: 生の `HTTP 400: {"error":…}` → サーバの文面。
2. **flag 型のキャラ固有状態の名前**（`resolveCustomStatesForDisplay`）を `customStateName(def, locale)` にした。ja は従来どおり `name_ja ?? code`。書き出しの en で `name_ja` が残る漏れを統合の手番で見つけた。共有の関数のため、**詳細 ・比較の画面（02c の範囲）の en でも flag の名前が英語になる**（ja の見え方は不変）。
3. **確定反撃の相手キャラ名**は部品の中で `useCharacters` を引き、`characterDisplayName` で出す（一覧に無ければサーバの日本語名）。
4. 失効した注記を直した（「i18n を通らない画面〔PDF・画像出力 / 確定反撃マイリスト〕」等。`constants/oki.ts` ・`constants/combo-list.ts` ・`features/combo/utils.ts` ・`labels.ts` ・`customStates.ts` ・`moves/types.ts` ・`lib/ja-label.ts` ・`api-error-message.ts` ・`ComboExportDocument.tsx`）。`lib/character-sort.ts` の「ラベルが ja 固定であるあいだは」（02a 以前の記述）は本サブの範囲外として残した（§4 の申し送り）。
5. 作業はレーン 3 つ（確定反撃 ／ 取込 ・他から引っ越し ／ 書き出し）に分けて並行し、ロケールはロックを掛けた追記スクリプト（ja ・en のキー一致と既存値との衝突を書く前に検査）だけで足した。統合で使われていないキー 1 本（`punish.list.emptyAllHint`。`Trans` の `<link>` が空要素として読まれたため別キーへ移した残り）を消した。

---

## 9. レビューと取り込み（Phase B ・C）

- レビュー報告書: `docs/progress/m51-02b-review.md`（fresh subagent。**高 3 ・中 6 ・低 4 ＝ 全 13 件**。低-4 は質問）。
- 自動トリアージ（同書の末尾「取り込み結果（自動トリアージ）」）: **採用 7**（高-1 ・高-2 ・高-3 ・中-2 ・中-4 ・中-5 ・中-6）・**一部採用 2**（中-1 ・中-3）・**不採用 3**（低-1 ・低-2 ・低-3＝申し送り）・**回答 1**（低-4）。**「高」の不採用 0 件**（エスカレーション不要）。
- 再レビューの往復 0 回（上限 2）。取り込みのコミット＝`40d2076` ・`fb9b26f`（ほか本報告の直し）。取り込み後の段 (ii) は §5.4。

---

## 10. 報告を書いた後の検査

Phase D の索引行を足し、本報告 ・レビュー ・設計伝達レポートを書き終えた後に回した（完了報告を入力に取る検査を含む）。

```
artifact-integrity EXIT=0            progress-log-index EXIT=0         completion-report-md-emphasis EXIT=0
doc-inventory EXIT=0                 stop-discipline EXIT=0            doc-refs EXIT=0
code-doc-refs EXIT=0                 ui-japanese-literals EXIT=0       import-order EXIT=0
browser-storage-keys EXIT=0
$ bash scripts/check-md-emphasis.sh docs/progress/M51-02b-completion-report.md docs/progress/m51-02b-review.md \
    docs/handover/design-reports/20261102-m51-02b-design-exceptions.md
EXIT=0   検出: 0 行   （初回は設計伝達レポートの 1 行＝閉じ `**` の直前の約物。直して 0）
```

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 製造は払い出していない（設計卓が受理の手番で起票＝指示書ヘッダ）。⇒ `change-number-registry.md` の更新なし。原稿は設計伝達レポート §6。
- **マイグレ連番**: 消費なし（`migrations/` の差分 0）。
- **版を上げた文書の参照元**: 版を上げた文書なし。
- **`progress-log.md` の索引行**: Phase D で追記した（§10 の `check-progress-log-index.sh` で確かめた）。
- **`web/CLAUDE.md` §1 #9**: 書き足した（`76b23e9`）。⇒ followup `ui-keyboard-binding-ledger-row-9-value-form` を閉じるのは設計卓。
- **`docs-map.md`**: 再生成しない（`D-979`。設計卓の手番）。
- **`followup-backlog.md`**: 編集していない（`D-838`）。候補は設計伝達レポート §4-3。
