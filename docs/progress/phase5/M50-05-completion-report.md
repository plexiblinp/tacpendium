# M50-05 完了報告 — ダークモードの画面の置き換え 4（設定 ・ウィザード ・認証ほか残りの群と共通の部品）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M50-05-recolor-remaining-and-shared.md` v1.0.0 |
| ブランチ | `claude/compassionate-cerf-6vktdd`（着手時から claude/ ブランチ。`git switch` は打っていない） |
| 着手基点 | `ae26f7f` |
| 作成日 | 2026-11-06 |
| レビュー | `docs/progress/m50-05-review.md`（高 1 ・中 1 ・低 4。すべて採用〔低-3 は一部〕。「高」の不採用 0 件） |

## 0. Plan の承認（§9.4。2026-11-06）

- **§9.4-1 ＝ (a) 推奨案どおり**（開発者の回答＝「(a) 推奨案どおり」）。ページのファイルは主に描く群のサブ、中の部品はそれぞれの群（`D-1263` の形）。本サブ＝`IntakeHelperPage` ・`ComboImportPage` ・`HomePage` ・`GameUpdateCombosPage` ・`HealthCheckPage` ・`WizardPage` ・`SettingsPage` の 7 本（どの群にも入らないホーム ・ヘルスチェックを含む）。`PresetEditPage` ・`PresetListPage` ・`TagManagementPageRoute` は `M50-04`。
- **台帳 `web/CLAUDE.md` §1 #15 の古い記述**（「`web/src` の外＝本検査の走査の外」）＝**直さずに報告する**（開発者の回答）。本サブは `theme-init.js` のコメントだけを直した。台帳の 1 文は設計伝達レポート §4 に followup の候補として書く。

## 1. 作ったもの（§1.2 の 1〜4）

| # | 作ったもの | 場所 |
|---|---|---|
| 1 | 群の生の色のクラスを 0 件に（QR の白い地 1 件は例外）・見張りに群を足した | 群の 48 ファイル（テストを除く）・`theme-color-map.ts` ・`theme-recolored-scope.test.ts` ・`theme-color-map.test.ts` |
| 2 | 3 つの followup の部品 | `components/SearchableSelect.tsx` ・`components/InfoMark.tsx` ・`features/user/UserSelectScreen.tsx`（§4） |
| 3 | 暗い配色の E2E | `web/e2e/m50-05-remaining-dark.spec.ts`（新規 7 本。§8.3） |
| 4 | `theme-init.js` の冒頭のコメントの 1 文 | `web/public/theme-init.js`（コードは不変。§6） |

### 1.1 変更統計（`E-225`）

```
$ git diff --stat ae26f7f | tail -1
 54 files changed, 556 insertions(+), 296 deletions(-)
$ git diff --stat ae26f7f -- web/e2e web/src/lib web/public web/src/index.css web/tailwind.config.js web/src/components/ui
 web/e2e/m50-05-remaining-dark.spec.ts     | 205 ++++++++++++++++++++++++++++++
 web/public/theme-init.js                  |   3 +-
 web/src/lib/theme-color-map.test.ts       |   6 +-
 web/src/lib/theme-color-map.ts            |  35 ++++-
 web/src/lib/theme-recolored-scope.test.ts |  31 ++++-
 5 files changed, 270 insertions(+), 10 deletions(-)
$ git diff --stat ae26f7f -- web/src/components web/src/features web/src/pages | tail -1
 49 files changed, 286 insertions(+), 286 deletions(-)
$ git diff --numstat ae26f7f | awk '$2>$1+2'
（出力なし）
```

- **新規のファイルは `m50-05-remaining-dark.spec.ts` の 1 本だけで、`+` だけ**（作る前に `ls web/e2e | grep -i m50-05` で同名が無いことを確かめた＝0 件）。
- 群の部品 ・ページの差分は 1 行の中のクラス名の置き換えだけ（286 行 ↔ 286 行）。deletions が additions を 3 行以上上回るファイルは 0 本。消えたテストは無い。

### 1.2 変えていないもの（§2.2）

```
$ git diff --stat ae26f7f -- web/src/features/gamepad web/src/features/keyboard web/src/features/preset web/src/features/tag web/src/features/physical-input web/src/pages/PresetEditPage.tsx web/src/pages/PresetListPage.tsx internal cmd migrations docs/design docs/handover | tail -1
（出力なし）
```

`index.css` ・`tailwind.config.js` ・`components/ui/` ・ロケール ・対応表の既定の行き先 ／ `M50-04` の群 ／ `theme-init.js` のコード ／ `internal/` ・`cmd/` ・`migrations/` ／ `docs/design/` ／ `docs/handover/`（`followup-backlog.md` は 0 文字）。

## 2. 件数（`E-873`。`M50-03` 完了報告 §2 と同じ取り方。`theme-color-map.ts` を除外）

```bash
RE="\b([a-z0-9-]+:)*(bg|text|border|ring|divide|outline|from|to|via|fill|stroke|placeholder|ring-offset|accent|caret|decoration|shadow)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(-[0-9]{2,3})?(/[0-9]+)?\b"
grep -rnoE --include='*.tsx' --include='*.ts' --exclude='*.test.ts' --exclude='*.test.tsx' \
  --exclude='theme-color-map.ts' "$RE" src > raw.txt
wc -l < raw.txt
grep -E "^src/(features/(wizard|config|auth|app-update|game-update|backup|data-migration|user|onboarding|combo-io|navigation-guard|intake|character|trash)/|components/|pages/(ComboImportPage|GameUpdateCombosPage|HealthCheckPage|HomePage|IntakeHelperPage|SettingsPage|WizardPage))" raw.txt
```

| | 着手時（`ae26f7f`） | 本サブの後 |
|---|---|---|
| 全体 | **706** | **301** |
| `features/wizard` | 69 | 0 |
| `features/config` | 63 | **1**（QR の白い地＝例外。§3） |
| `components`（ui 以外） | 38 | 0 |
| `features/auth` | 30 | 0 |
| `features/app-update` | 23 | 0 |
| `features/game-update` | 16 | 0 |
| `features/backup` | 12 | 0 |
| `features/data-migration` | 11 | 0 |
| `features/user` | 10 | 0 |
| `features/onboarding` | 6 | 0 |
| `features/combo-io` | 6 | 0 |
| `features/navigation-guard` | 1 | 0 |
| `features/intake` ・`character` ・`trash` | 0 | 0（見張りにだけ足した） |
| ページ 7 本（Intake 43 ・Import 27 ・Home 27 ・GameUpdateCombos 15 ・HealthCheck 4 ・Wizard 3 ・Settings 2） | 121 | 0 |
| 群の計 | **406** | **1** |

- 群の後の 2 本目の grep の出力は `src/features/config/QRCodeModal.tsx:54:bg-white` の 1 行だけ。
- 減った数は 706 − 301 ＝ **405**（群の件数 406 − 例外 1 と一致）。
- **残り（本サブの後の HEAD）**＝`features/gamepad` 92 ・`features/keyboard` 62 ・`features/preset` 56 ・`features/tag` 51 ・`pages/PresetEditPage.tsx` 29 ・`pages/PresetListPage.tsx` 7（以上 `M50-04` の群 297）・`lib/theme-contrast.ts` 3（コメントの例示＝指示書 §1.3）・`features/config/QRCodeModal.tsx` 1（QR）。
- 置き換えは `M50-03` と同じやり方：対応表をそのまま読む一時の変換の道具（scratchpad。リポジトリには入れていない）で文字列の単位に置き換え、出力（281 行）を 1 行ずつ読んだ。コメントの中の生の色 2 か所（`SettingsSectionBasic.tsx:82` ・`Step05Network.tsx:48`）は道具が拾わず、手で言い換えた（見張りはコメントも走査する）。

## 3. 対応表に足した例外（`overrides` ・`ALLOWED_RAW`。§7.1-2）

| 場所（`where`） | クラス | 既定の行き先 | 例外の行き先 | 理由の鍵 ・理由 |
|---|---|---|---|---|
| `features/config/QRCodeModal.tsx#close` | `hover:bg-gray-300`（同じ要素の地 `bg-gray-200`） | `bg-secondary` | `bg-secondary/80` | `hover-same-step` |
| `features/game-update/AffectedCombosButton.tsx#hover` | `hover:bg-amber-100`（同じ要素の地 `bg-amber-50`） | `bg-warning-subtle` | `bg-warning/15` | `hover-same-step` |
| `features/data-migration/DataMigrationBanner.tsx#dismiss` | `hover:text-slate-600`（同じ要素の文字 `text-slate-400`） | `text-muted-foreground` | `text-foreground` | `hover-same-step`（文字の hover の段。閉じる ×） |
| `features/onboarding/OnboardingBanner.tsx#dismiss` | 同上 | 同上 | 同上 | 同上 |
| `features/wizard/Step03Character.tsx#skip` | `hover:text-gray-600`（同じ要素の文字 `text-gray-400`） | `text-muted-foreground` | `text-foreground` | 同上（スキップ） |
| `features/app-update/AppUpdateBanner.tsx#collapse` ・`features/game-update/GameUpdateBanner.tsx#postpone` | `disabled:text-slate-400`（同じ要素の文字 `text-slate-600`） | `text-muted-foreground` | `text-muted-foreground/50` | **新しい注記 `disabled-same-step`**（無効の見分けが消える。レビュー 中-1 で足した） |
| `features/app-update/AppUpdateSettingsInfo.tsx#collapse` | `disabled:text-gray-400`（同じ要素の文字 `text-gray-600`） | 同上 | 同上 | 同上 |
| `components/InfoMark.tsx#popover` | `text-slate-700` | `text-foreground` | `text-popover-foreground` | **新しい注記 `popover-text`**（地は `components/ui` の popover。組の文字色へ） |
| `ALLOWED_RAW`：`features/config/QRCodeModal.tsx` | `bg-white`（`data-testid=qr-code-surface`） | — | 置き換えない | `qr-exception`（`D-1247` F） |

- **鍵の名前（`#close` ・`#hover` ・`#dismiss` ・`#skip` ・`#popover` ・`#collapse` ・`#postpone`）と注記の名前 `popover-text` ・`disabled-same-step` は推測で付けた**（§9.2）。注記 `hover-same-step` の説明に「文字の hover の段」を書き足した。
- **書き方（§4.4）**：`overrides` は各鍵の `overrides` 配列の末尾に、`RECOLORED_SCOPE` は配列の末尾に `// M50-05` の塊として足した。既存の行は並べ替えていない。`overrides` は鍵ごとの配列なので「1 か所」にはまとまらない（足した鍵は `bg-amber-100` ・`bg-gray-300` ・`text-gray-400` ・`text-gray-600` ・`text-slate-400` ・`text-slate-600` ・`text-slate-700` の 7 つ）。
- **残るリスク**：`ALLOWED_RAW` の単位は「ファイル × クラス」なので、`QRCodeModal.tsx` のモーダルの箱（`:41`。`bg-card`）を生の `bg-white` に戻しても見張りは見逃す。
- **700 段の hover**（`hover:bg-blue-700` ・`hover:bg-red-700` の 13 か所）は既存の注記 `hover-strong`（`/90`）で差が残る。`overrides` は要らなかった。
- **地が親の要素にある `hover-same-step`**（`E-895`）：置き換えの後の `hover:bg-*` を全数（32 か所）並べ、親の地と同じトークンへ寄る所を目で探した。0 件（バナーの中のボタンは下線の hover、ボタンはカード ・ダイアログの上にある）。
- **塗りの地があって組の `-foreground` が無い文字列**（`E-896`）：置き換えの後に走査した。
  - 塗り（DEFAULT。`bg-info` 等）で文字色の無い文字列は `WizardProgress.tsx:19`（進み具合のバーで文字を持たない）の 1 つだけ。
  - `bg-secondary` で文字色の無い `QRCodeModal.tsx:63`（閉じる）は、レビュー 低-1 を受けて組の `text-secondary-foreground` を足した。
  - 薄い地（`-subtle`）で文字色を継ぐ所＝`Step02Language.tsx:34` ・`Step05Network.tsx:32 ・39`（選択肢の選ばれた状態）・`ComboImportPage.tsx:356 ・458` ・`IntakeHelperPage.tsx:405`（行の強調）。継ぐ `text-foreground` は薄い地の上で明るい ・暗いの両方で読める組のため変えていない（レビュー 低-1 の申告の範囲をここに足した）。
  - 群の中の `AlertDialogAction`（`ConflictDialog` 2 ・`ImportCommitConfirmDialog` 1）は `className` で地を渡しておらず、部品の既定の組のまま。
- **警告 ・エラー ・LAN の警告 ・バックアップ ・更新のお知らせ**：既定の行き先（yellow ／ amber → warning、red → destructive、green → success、blue → info）で意味が保たれた。追加の例外は無い。**撤退条件 1（意味の色が足りない）には当たらなかった。**

## 4. 共通の部品と 3 つの followup の部品（§4.2）

### 4.1 直し方

| 部品 | 直し方 |
|---|---|
| `SearchableSelect`（followup `searchable-select-white-on-white-dark`） | トリガー＝`border-input bg-card text-card-foreground hover:bg-muted/40`（地と文字を同じ要素に。旧は生の `bg-white` で文字色を持たず、選んだ値が暗い配色で白地に白）／ プレースホルダ ・矢印＝`text-muted-foreground` ／ 区切り＝`border-border` ／ 選ばれた行＝`bg-info-subtle text-info-subtle-foreground` ／ 候補の hover＝`hover:bg-muted/40` ／ ✓ ・選び直すリンク＝`text-info` ／ 件数のバッジ＝`bg-info text-info-foreground`。ポップオーバーの地は `components/ui/popover` の既定のまま |
| `InfoMark`（followup `info-mark-popover-dark-text`） | 説明文＝`text-popover-foreground`（§3 の例外）／ トリガー＝`text-muted-foreground hover:text-info` ・フォーカスの輪＝`ring-info` |
| `UserSelectScreen`（followup `user-select-screen-white-dark`） | ページの地＝`bg-muted/40` ／ 箱＝`bg-card text-card-foreground` ／ 説明＝`text-muted-foreground` ／ ユーザーのボタン＝`border-input hover:bg-muted/40`（ボタンはカードの上にあるので hover の差は残る） |

- 同じ形で、生の `bg-white` の上で文字色を継いでいた要素は、`bg-card` と同じ要素に `text-card-foreground` を足した。上の 2 部品を含めて **24 か所**（ログイン ・設定の 4 節 ・ウィザード ・ヘルスチェック ・取込 ／ 他から引っ越しの表 ・折りたたみ ・入力欄 ・ホームのカード ・QR のモーダル ほか。数えたコマンド＝`git diff ae26f7f -- web/src | grep -E "^\+" | grep -c "bg-card text-card-foreground"` → 24）。同じ文字列にすでに文字色があるもの（`AppUpdateSettingsInfo.tsx:96` 等）には足していない。

### 4.2 共通の部品が出る画面（§3.3-4）

| 部品 | 出る画面 |
|---|---|
| `SearchableSelect` | `CharacterSelector` 経由＝コンボ一覧 ・マイコンボ ・コンボ編集 ・比較の追加 ・確定反撃サーチ ／ マイリスト ・技の一括編集 ・他から引っ越し ・ゴミ箱 ・プリセット編集 ・設定（基本）・ウィザード Step03。`ComboListFilters` も直接使う |
| `ConflictDialog` ・`PreSaveDuplicateDialog` | コンボ編集 ・起き攻めの編集 |
| `InfoMark` | コンボ詳細のメタデータ ・コンボ編集（基本 ・レシピ ・修飾）・起き攻めのレシピ編集 |
| `FieldRequirementBadge` | コンボ編集（基本） |
| `Header` ・`Footer` ・`PageTitle` ・`ThemeToggle` | 全画面（生の色 0 件。変えていない） |

## 5. テストの期待を変えたもの（§5）

- `features/wizard/Step05Network.test.tsx:49 ・52`：`text-yellow-700` → `text-warning`（LAN の警告の見出し。レビュー 低-4 を受けて部分一致の `toContain` から単語の境界つきの正規表現へ）。**理由**：対応表どおりの置き換えでクラス名が替わった。狙い（警告の見出しはヒントの 1 行と同じ見え方にしない）は不変で、`not.toContain` の側も同じ名前で見ている。コメントにその旨を書き足した。
- ほかの部品のテスト（`SearchableSelect.test.tsx` ・`InfoMark.test.tsx` ・`ConflictDialog.test.tsx` 等）はクラス名を見ておらず、そのまま緑。

## 6. `theme-init.js` のコメント（§4.3）

```
-//   src/lib/theme-init.test.ts が見る(本ファイルは scripts/check-browser-storage-keys.sh の走査の外)。
+//   src/lib/theme-init.test.ts が見る。本ファイルは scripts/check-browser-storage-keys.sh の走査に入っており、
+//   localStorage の直の読み取りは同検査の DIRECT_ALLOW が許している(キー ui-theme-v1 は台帳と突き合わせる)。
```

- コードは変えていない（差分はコメントの 2 行だけ）。`theme-init.test.ts` は緑（§8）。
- 同じ型の古い記述が台帳 `web/CLAUDE.md` §1 #15 にもある（§0。直さずに設計伝達レポート §4 へ）。

## 7. 破壊確認（§4.5。壊すのは 1 か所ずつ ・必ず戻した）

戻しは `sed` で行った（`git restore` は deny）。

### 7.1 群の 1 ファイルに生の色を 1 つ戻す → 見張りが赤

```
$ sed -i '29s/text-muted-foreground mb-6/text-gray-600 mb-6/' src/features/user/UserSelectScreen.tsx
$ pnpm exec vitest run src/lib/theme-recolored-scope.test.ts ; echo EXIT=$?
EXIT=1
     × 置き換え済みの群に生の色のクラスが 0 件 73ms
features/user/UserSelectScreen.tsx:29 text-gray-600: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 4 passed (5)
$ sed -i '29s/text-gray-600 mb-6/text-muted-foreground mb-6/' src/features/user/UserSelectScreen.tsx
```

### 7.2 E2E で `SearchableSelect` のトリガーの地を生の `bg-white` に戻す → 赤

```
$ sed -i '106s/bg-card text-card-foreground/bg-white/' src/components/SearchableSelect.tsx
$ make e2e-only P=m50-05 > e-break.txt 2>&1; echo EXIT=$?
EXIT=2
$ grep -cE "^\s+✘" e-break.txt      → 2（本体 ＋ 再試行。落ちたテストは 1 本）
$ grep -c "build failed" e-break.txt → 0
  ✘  6 … › コンボ一覧のキャラ選択のプルダウン: 選んだ値 ・候補の行 ・選ばれた行 (545ms)
  ✘  7 … (retry #1) (749ms)
    Error: 選んだ値 の地が暗い(rgb(255, 255, 255))
  1 failed
  6 passed (37.5s)
$ sed -i '106s/bg-white/bg-card text-card-foreground/' src/components/SearchableSelect.tsx
```

- **`build failed` は 0 件**（ビルドが落ちて赤になったのではなく、判定が赤にした＝`E-884`）。

### 7.3 戻した後

```
$ git status --short
?? e2e/m50-05-remaining-dark.spec.ts
```

（7.2 の時点では spec が未コミットだった。本サブの成果物で、その後 `558f1e6` でコミットした。）

## 8. テスト

### 8.1 基準値（着手時 `ae26f7f`。出力はファイルへ全量）

```
$ cd web && pnpm install --frozen-lockfile ; echo EXIT=$?
Done in 4.7s using pnpm v10.34.8
EXIT=0
$ make test-go-debug > go0.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" go0.txt
0
$ make test-web > web0.txt 2>&1; echo "EXIT=$?"
 Test Files  300 passed (300)
      Tests  4182 passed (4182)
EXIT=0
$ make e2e > e2e0.txt 2>&1; echo "EXIT=$?"
  528 passed (10.1m)
EXIT=0
$ grep -cE "^\s+✘" e2e0.txt
0
```

### 8.2 段 (i)

```
$ pnpm exec vitest run src/lib/theme src/components src/features/{wizard,config,auth,app-update,game-update,backup,data-migration,user,onboarding,combo-io,navigation-guard,intake,trash} src/pages/{ComboImport,GameUpdateCombos,HealthCheck,Home,IntakeHelper,Settings,Wizard}Page
（初回）EXIT=1  Test Files  1 failed | 81 passed (82) ／ Tests  1 failed | 877 passed (878)
  × Step05Network の LAN 警告 > ★警告はヒントと同じ見え方にしない(要件 4)（期待が text-yellow-700）
（期待を text-warning へ追随した後）Step05Network.test.tsx  Tests  5 passed (5)
$ pnpm lint ; echo LINT=$?            → LINT=0
$ pnpm typecheck:e2e ; echo TC=$?     → TC=0
$ make e2e-only P=m50-05 ; echo EXIT=$?
  7 passed (34.3s)
EXIT=0
$ bash scripts/check-import-order.sh        → EXIT=0
$ bash scripts/check-ui-japanese-literals.sh → EXIT=0
$ bash scripts/check-browser-storage-keys.sh → EXIT=0
$ bash scripts/check-enum-sync.sh           → EXIT=0
$ bash scripts/check-code-doc-refs.sh       → EXIT=0（どの種類もベースラインから増えていない）
```

### 8.3 E2E（§5）の中身 ＝ `web/e2e/m50-05-remaining-dark.spec.ts`

| テスト | 見る要素（暗い配色。判定は `m50-02-combo-dark.spec.ts` を写した＝地の相対輝度 < 0.1 ・比 ≥ 4.5 ・塗りは < 0.6） |
|---|---|
| ユーザー選択 | 見出し（`user-select-title`）・箱（見出しの親）・ユーザーのボタン（`user-select-item-2`）。2 人のサーバは `page.route` で再現（`m22-02` と同じ形。users 表は書き換えない） |
| 設定 | 「基本設定」「データ管理」「ネットワーク」「ユーザー管理」の各カード（見出しの完全一致で `section` を絞る）・言語の入力欄 ・バックアップのボタン（塗り） |
| 初回ウィザード | 見出し「ようこそ」・説明 ・次へのボタン（塗り） |
| 他から引っ越し | ページの地 ・手順 1 の見出し ・入力欄（textarea）・折りたたみの欄（details） |
| 取込 | ページの地 ・空のプレビューの欄（`import-empty-preview`）・その文 |
| コンボ一覧のキャラ選択 | 選んだ値（トリガーの中の「リュウ」）・選ばれた行（`aria-selected=true`）・候補の行 |
| インフォメーションボタン | ポップオーバーの文（`info-mark-opponent-size-content`。文の完全一致を確かめてから測る） |

- 見る要素は中身（testid ・見出しの完全一致）で絞った（`E-887`）。既存の spec は明るい配色のまま。

### 8.4 段 (ii)（Phase A の後 `558f1e6`。出力はファイルへ全量）

```
$ make test-go-debug > go2.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" go2.txt
0
$ make test-web > web2.txt 2>&1; echo "EXIT=$?"
 Test Files  300 passed (300)
      Tests  4182 passed (4182)
EXIT=0
$ make e2e > e2e2.txt 2>&1; echo "EXIT=$?"
  535 passed (9.7m)
EXIT=0
$ grep -cE "^\s+✘" e2e2.txt
0
```

- Vitest は基準値と同数（期待を 1 本変えただけ。足したテストは無い）。E2E は +7（本サブの spec）。

**取り込みの後（`9bac19d`。レビューの取り込みでソース ・E2E を直したため回し直した）**：

```
$ make test-go-debug > go3.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" go3.txt
0
$ make test-web > web3.txt 2>&1; echo "EXIT=$?"
 Test Files  300 passed (300)
      Tests  4182 passed (4182)
EXIT=0
$ make e2e > e2e3.txt 2>&1; echo "EXIT=$?"
  535 passed (10.7m)
EXIT=0
$ grep -cE "^\s+✘" e2e3.txt
0
```

- 取り込みの直後の段 (i)：`pnpm exec vitest run src/lib/theme src/features/wizard src/features/app-update src/features/game-update src/features/config` → Test Files 26 passed ・Tests 262 passed ／ `pnpm lint` LINT=0 ／ `pnpm typecheck:e2e` TC=0。
- 常設の検査の全数は §12（報告を書いた後に回す）。

## 9. 開発者の手動確認（§7.1-4）

- 画面写真：E2E のスタック（ゲートが開いたビルド ・使い捨ての DB）に対し、**一時的な spec**（`web/e2e/zz-m50-05-shots.spec.ts`。撮った後に消した。`git status --short` は空）で、ユーザー選択 ・設定 ・ウィザード（1 ・2）・他から引っ越し ・取込 ・コンボ一覧のキャラ選択（開いた状態）・インフォメーションボタン（開いた状態）・ホーム ・確定反撃サーチ（キャラ選択が出る他の群の画面）を、明るい ／ 暗いの両方で撮った（1280×900、deviceScaleFactor 2。20 枚）。scratchpad に置き、開発者へ渡した。リポジトリにはコミットしていない。
  - 1 回目はポップオーバーの開くアニメーションの途中を撮っており半透明に見えたため、開いた後に 600ms 待って撮り直した（明るい配色でも同じく半透明だった＝アニメーションの途中であり、置き換えの影響ではない）。
- 見てほしい観点：(a) 明るい配色＝本サブの群の画面と、共通の部品（キャラ選択 ・インフォメーションボタン ・確認ダイアログ）が出る他の画面の見え方が大きく変わっていないこと ／ (b) 暗い配色＝ユーザー選択 ・設定 ・ウィザード ・他から引っ越し ・取込 ・キャラ選択 ・インフォメーションボタンが読めること（警告 ・エラーが見分けられる）。
- 結果：**2026-11-07 に受領**（開発のビルド＝`pnpm run dev`。手順は 9 画面 × 明るい ／ 暗い）。

| # | 観点 | 開発者の結果 | 扱い |
|---|---|---|---|
| (a) | 明るい配色（本サブの群の画面と、共通の部品が出る他の画面の見え方が大きく変わっていない） | 問題なし | — |
| (b) | 暗い配色（ユーザー選択 ・設定 ・ウィザード ・他から引っ越し ・取込 ・キャラ選択 ・インフォメーションボタンが読める。警告 ・エラーが見分けられる） | 問題なし | — |

- **撤退条件 2（明るい配色の見え方が大きく変わった）には当たらなかった。**

## 10. 後のサブの材料（設計伝達レポート §4 にも書く）

- **残る生の色**は §2 の末尾（今の HEAD で 301 件）。`M50-04` の群 297 ・`lib/theme-contrast.ts` のコメント 3 ・QR 1。
- **群の外の白い部品**（本サブの画面から見えた）＝`features/tag/components/TagSelector.tsx`（コンボ編集のタグ欄。`M50-04`）。
- **`ALLOWED_RAW` の単位**は「ファイル × クラス」。`M50-06` で `["./"]` へ反転するときは、QR の例外が同じファイルの他の `bg-white` を隠すことを含めて見直す。
- **`theme-color-map.test.ts` の下限**は Phase A で 200（本サブの後で 301）にした。**その後 `M50-04` を取り込んで残りが 4 件になったため、開発者の決定で `> 0` にした（§13）。**

## 11. レビューと取り込み（Phase B ・C）

- **レビュー報告書**：`docs/progress/m50-05-review.md`（fresh subagent。往復は初回の 1 回）。
- **指摘**：高 1 ・中 1 ・低 4。
- **採否**：採用＝高-1（`theme-recolored-scope.test.ts` 冒頭の失効コメント）・中-1（無効の文字の見分け 3 か所＝注記 `disabled-same-step`）・低-1（QR の閉じるに組の文字色 ・§3 の申告の範囲）・低-2（`"components/"` が ui も見張る旨のコメント）・低-4（期待を単語の境界つきの正規表現へ）／ 一部採用＝低-3（ウィザードの説明を完全一致に。言語 ・LAN の箱の E2E は見送り。理由は報告書末尾）。
- **「高」の不採用は 0 件**。
- **取り込みのコミット**：`9bac19d`。取り込みの後に段 (ii) を回し直した（§8.4 の取り込み後の行）。

## 12. 報告を書いた後の検査

本報告 ・レビュー報告書 ・設計伝達レポート ・`progress-log` の索引行を書き終えた後（`772d888`）に、`check-artifact-integrity.sh` を 1 本目に、常設の検査の全数（リリース系の 5 本を除く 21 本）を回した。

```
artifact-integrity EXIT=0 ／ browser-storage-keys EXIT=0 ／ change-number-sync EXIT=0 ／ code-doc-refs EXIT=0 ／
completion-report-md-emphasis EXIT=0 ／ derived-docs EXIT=0 ／ doc-inventory EXIT=0 ／ doc-refs EXIT=0 ／ enum-sync EXIT=0 ／
followup-backlog EXIT=0 ／ go-test-count1 EXIT=0 ／ import-order EXIT=0 ／ instruction-format EXIT=0 ／ md-emphasis EXIT=0 ／
migration-license EXIT=0 ／ playbook-index EXIT=0 ／ progress-log-index EXIT=0 ／ public-snapshot EXIT=0 ／
stop-discipline EXIT=0 ／ third-party-attribution EXIT=0 ／ ui-japanese-literals EXIT=0
check-md-emphasis（本報告 ・m50-05-review.md ・設計伝達レポートの 3 本） EXIT=0   # 検出: 0 行
```

- 本節を書いた後にも同じ検査を回し直す（結果が変われば本節を直す）。

## 13. main の取り込み（M50-04。`D-1278`）

設計卓の連絡（`D-1278`。開発者の指示による取り込み＝`AGENTS.md` §7 規律 (1)）で、受理の前に `origin/main`（`M50-04` のマージ後）を取り込んだ。

### 13.1 1 回目＝衝突して `--abort`（2026-11-07）

`git fetch origin` → `git merge origin/main` が 4 ファイル ・5 塊で衝突した。規律 (2) どおり解かずに `git merge --abort` し、開発者へ報告した。

| # | ファイル（行） | 本サブの側 | `M50-04` の側 |
|---|---|---|---|
| 1 | `web/src/lib/theme-color-map.ts:66`（注記の説明） | 「文字の hover の段」・注記 `disabled-same-step` ・`popover-text` | 「文字 ・枠の hover」 |
| 2 | `web/src/lib/theme-color-map.ts:107`（`bg-amber-100` の `overrides` の末尾） | `AffectedCombosButton.tsx#hover` | `GamepadInputNotice.tsx#dismiss` |
| 3 | `web/src/lib/theme-color-map.test.ts:30`（下限） | 200 | 400 |
| 4 | `web/src/lib/theme-recolored-scope.test.ts:39`（`RECOLORED_SCOPE` の末尾） | 本サブの 22 項目 | `M50-04` の 7 項目 |
| 5 | `docs/progress/progress-log.md:2361`（末尾の索引行） | `M50-05` の節 | `M50-04` の節 |

- 設計卓が見込んでいた鍵（`border-gray-400` ・`border-slate-900` ・`text-amber-900`）は衝突しなかった（本サブはこの 3 つに足していない）。

### 13.2 開発者の決定（2026-11-07）と 2 回目の取り込み

- **解き方**＝製造の案（すべて両方を残し、`M50-04` の行を先に置く）で製造が解いてよい（開発者が許可）。
- **下限**＝案 (ii)：`> 0` にして、`M50` の最後のサブ（ゲートを開ける）で見張りを全体へ広げるときにテストごと見直す。

`git fetch origin` → `git merge origin/main`（同じ 5 塊）→ 決定どおり解いた。マージのコミット `b758cf7d`。

- 塊 1 ・2 ・4 ・5＝`M50-04` の行のあとに本サブの行（重複なし。`theme-color-map.ts` の鍵の重複 0 件＝`grep -oE '^  "[a-z0-9/-]+": ' … | sort | uniq -d` が空）。
- 塊 3＝`expect(total).toBeGreaterThan(0)`。説明の注記を「M50-04 と M50-05 の後で数件」へ直した。あわせて `theme-recolored-scope.test.ts:99` の陽性対照の注記の下限の経緯に「M50-05 で > 0 へ」を足した（古い記述を残さない）。
- 衝突の印の残り＝`grep -nE "^(<<<<<<<|=======|>>>>>>>)"` で 0 件。

```
$ git log --oneline -3
b758cf7d Merge origin/main（M50-04）into M50-05（D-1278）
93d3482a docs(M50-05): 開発者の手動確認の結果を記録（(a)(b) とも問題なし）
b3b1c19d Merge pull request #436 from plexiblinp/claude/upbeat-cray-8am4pr
$ git status --short
（空）
```

### 13.3 取り込みの後の件数と見張り（`E-873`）

```
$ grep -rnoE --include='*.tsx' --include='*.ts' --exclude='*.test.ts' --exclude='*.test.tsx' --exclude='theme-color-map.ts' "$RE" src > raw.txt
$ wc -l < raw.txt
4
$ cat raw.txt
src/features/config/QRCodeModal.tsx:54:bg-white
src/lib/theme-contrast.ts:84:bg-gray-200
src/lib/theme-contrast.ts:91:bg-red-50
src/lib/theme-contrast.ts:91:text-red-700
$ grep -nE '^  "(features/(gamepad|keyboard|preset|tag|wizard|config|auth|app-update|game-update|backup|data-migration|user|onboarding|combo-io|navigation-guard|intake|character|trash)/|components/|pages/(Preset|TagManagement|ComboImport|GameUpdateCombos|HealthCheck|Home|IntakeHelper|Settings|Wizard))' web/src/lib/theme-recolored-scope.test.ts | wc -l
29
```

- 全体 **4 件**＝QR の白い地 1（例外）・`lib/theme-contrast.ts` のコメントの例示 3（指示書 §1.3）。`$RE` は §2 と同じ。
- 見張りに `M50-04` の 7 項目と本サブの 22 項目（features 14 ・`components/` ・ページ 7）＝**29 項目**がある。

### 13.4 取り込みの後の段 (i) ・(ii)

```
$ pnpm exec vitest run src/lib/theme      → Test Files 5 passed ・Tests 154 passed
$ pnpm lint ; echo LINT=$?                → LINT=0
$ pnpm typecheck:e2e ; echo TC=$?         → TC=0
$ cd web && pnpm install --frozen-lockfile ; echo EXIT=$?   → EXIT=0
$ make test-go-debug > go4.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" go4.txt
0
$ make test-web > web4.txt 2>&1; echo "EXIT=$?"
 Test Files  300 passed (300)
      Tests  4182 passed (4182)
EXIT=0
$ make e2e > e2e4.txt 2>&1; echo "EXIT=$?"
  541 passed (9.6m)
EXIT=0
$ grep -cE "^\s+✘" e2e4.txt
0
$ grep -cE "✓.*m50-04-input-tag-preset-dark" e2e4.txt
6
```

- E2E は 535 → 541（`M50-04` の spec 6 本）。**`M50-04` の spec 6 本はすべて緑**（本サブで直した `SearchableSelect` ほか共通の部品が出る `M50-04` の画面を含む）。
- 常設の検査は §12 の形で回し直した（§13.5）。

### 13.5 取り込みと記録の後の検査

本節 ・設計伝達レポート（§3-1 ・§4-1 ・§4-7 ほか）・`progress-log` の M50-05 の行を書き直した後に、`check-artifact-integrity.sh` を 1 本目に、常設の検査の全数（リリース系の 5 本を除く 21 本）を回した。

```
artifact-integrity EXIT=0 ／ browser-storage-keys EXIT=0 ／ change-number-sync EXIT=0 ／ code-doc-refs EXIT=0 ／
completion-report-md-emphasis EXIT=0 ／ derived-docs EXIT=0 ／ doc-inventory EXIT=0 ／ doc-refs EXIT=0 ／ enum-sync EXIT=0 ／
followup-backlog EXIT=0 ／ go-test-count1 EXIT=0 ／ import-order EXIT=0 ／ instruction-format EXIT=0 ／ md-emphasis EXIT=0 ／
migration-license EXIT=0 ／ playbook-index EXIT=0 ／ progress-log-index EXIT=0 ／ public-snapshot EXIT=0 ／
stop-discipline EXIT=0 ／ third-party-attribution EXIT=0 ／ ui-japanese-literals EXIT=0
check-md-emphasis（本報告 ・m50-05-review.md ・設計伝達レポートの 3 本） EXIT=0   # 検出: 0 行
```

## ■ 併せて更新が要るもの

- **CHANGE**：消費なし（`DES-005` §8.1 へ足すかの判断の材料は設計伝達レポート §6）。
- **台帳**：`web/CLAUDE.md` §1 は変えていない（#15 の古い記述は開発者の回答どおり直さず、設計伝達レポート §4-3 に followup の候補として書いた）。
- **マイグレの連番**：消費なし。
- **版を上げた文書**：なし。
- **`progress-log` の索引行**：足した（検査の結果は §12）。
- **設計伝達レポート**：作った（`docs/handover/design-reports/20261106-m50-05-design-exceptions.md`。§2 は 0 件）。
- **main の取り込み**：`b758cf7d`（§13）。下限は `> 0`（開発者決定）。
- **followup**：`followup-backlog.md` は編集していない（`D-838`）。閉じる候補 4 件と新規の候補 1 件は設計伝達レポート §4-3 ・§4-4。
