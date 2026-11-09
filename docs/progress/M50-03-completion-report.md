# M50-03 完了報告 — ダークモードの画面の置き換え 2（確定反撃 ・セットプレイ ・起き攻め ＋ 濃い地の色）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M50-03-recolor-punish-setplay-setup.md` v1.1.0 |
| ブランチ | `claude/m50-03`（着手時は detached HEAD。開発者の許可＝2026-11-06 で名前を付けた） |
| 着手基点 | `bd025c2` |
| 作成日 | 2026-11-06 |
| レビュー | `docs/progress/m50-03-review.md`（高 1 ・中 2 ・低 3。「高」の不採用 0 件） |

## 0. Plan の承認（§9.4。2026-11-06）

- §9.4-1 ＝ **(a)**（開発者＝「推奨案で良い」）。注記 `dark-surface` の 600〜700 の段（地 2 行 ・枠 3 行）の既定の行き先をすべて新しい色へ替えた。
- あわせて未決 2（枠の 600〜700 にも注記 `dark-surface` を付け、`surface-strong` へ寄せる）も推奨案で承認。
- 本サブの群＝`features/punish` 148 ・`features/setplay` 126 ・`features/setup` 122 ・`features/moves` 1 ＋ ページ 3 本 36（`PunishSearchPage` 9 ・`PunishListPage` 7 ・`SetupEditorPage` 20）＝ **433 件**。`MovesEditGridPage`（0 件）は見張りにだけ足した。`IntakeHelperPage` は intake が主（moves は import 2 か所だけ）のため本サブに入れていない。

## 1. 作ったもの（§1.2 の 1〜5）

| # | 作ったもの | 場所 |
|---|---|---|
| 1 | 新しい色 `surface-strong` ・`surface-strong-foreground` と、対応表の濃い地の既定の行き先の変更 | `web/src/index.css`（トークンの `:root` ・`.dark` の塊の中）・`web/tailwind.config.js` ・`web/src/lib/theme-contrast.ts` ・`web/src/lib/theme-color-map.ts`（§3） |
| 2 | `M50-02` の群の戻し | `OptionButtonGroup.tsx` ・`MyComboStatusTabs.tsx`（§4） |
| 3 | 群の生の色のクラスを 0 件に ・見張りに群を足した | 群の 19 ファイル ＋ ページ 3 本（テストを除く。§2 ・§5） |
| 4 | 仮登録のトグルを琥珀色に | `ComboDraftToggleField.tsx`（§6） |
| 5 | 暗い配色の E2E ・`theme-color-map.test.ts` の下限 | `web/e2e/m50-03-punish-setplay-setup-dark.spec.ts` ・下限 1,000 → 500 |
| — | 台帳 #14 の `CHANGE-291` | **書き足し不要だった**。`web/CLAUDE.md` §1 #14 の根拠の列には着手時点で既に「**CHANGE-291**（5 言語＝`M51-03`）」がある（`M51-03` が書いていた）。変えていない |

### 1.1 変更統計（`E-225`）

```
$ git diff --stat bd025c2 | tail -1
 34 files changed, 608 insertions(+), 316 deletions(-)
$ git diff --stat bd025c2 -- web/e2e web/src/lib web/src/index.css web/tailwind.config.js web/src/features/combo web/src/features/mycombo
 web/e2e/m50-03-punish-setplay-setup-dark.spec.ts   | 241 +++++++++++++++++++++
 .../combo/components/ComboDraftToggleField.tsx     |   4 +
 .../components/ComboEditorBasicFields.test.tsx     |  16 +-
 .../combo/components/OptionButtonGroup.tsx         |   6 +-
 .../mycombo/components/MyComboStatusTabs.tsx       |   2 +-
 web/src/index.css                                  |   9 +
 web/src/lib/theme-color-map.test.ts                |   5 +-
 web/src/lib/theme-color-map.ts                     |  43 ++--
 web/src/lib/theme-contrast.ts                      |   2 +
 web/src/lib/theme-recolored-scope.test.ts          |  11 +-
 web/tailwind.config.js                             |   2 +
 11 files changed, 316 insertions(+), 25 deletions(-)
$ git diff --numstat bd025c2 | awk '$2>$1+2'
（出力なし）
```

- **新規のファイルは `m50-03-punish-setplay-setup-dark.spec.ts` の 1 本だけで、`+` だけ**（作る前に同名が無いことを `ls web/e2e | grep -i m50-03` で確かめた＝0 件）。
- deletions が additions を 3 行以上上回るファイルは 0 本（上の `awk`）。群の部品の差分は 1 行の中のクラス名の置き換えだけである（足した行は §3 の例外のコメントと確認ダイアログの文字色だけ）。消えたテストは無い。

### 1.2 変えていないもの（§2.2）

`index.css` のトークンの塊の外（`:lang()` のフォントの並び ・`@layer base` ・トースト）／ ロケール ・共通ヘッダ ・設定画面 ・`components/`（`components/ui/switch.tsx` を含む）／ 群の外の部品とページ（§4 ・§6 を除く）／ `internal/` ・`cmd/` ・`migrations/` ／ `docs/design/` ／ `docs/handover/`（`followup-backlog.md` は 0 文字）。**新しい色 1 つの外のトークンは足しておらず、既存のトークンの値も変えていない。** 対応表の既定の行き先の変更は濃い地の段の 5 行だけ（§3.2）。

## 2. 件数（`E-873`。`M50-01` 完了報告 §3.1 と同じ取り方。`theme-color-map.ts` を除外）

```bash
RE="\b([a-z0-9-]+:)*(bg|text|border|ring|divide|outline|from|to|via|fill|stroke|placeholder|ring-offset|accent|caret|decoration|shadow)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(-[0-9]{2,3})?(/[0-9]+)?\b"
grep -rnoE --include='*.tsx' --include='*.ts' --exclude='*.test.ts' --exclude='*.test.tsx' \
  --exclude='theme-color-map.ts' "$RE" src > raw.txt
wc -l < raw.txt
grep -cE "^src/(features/(punish|setplay|setup|moves)/|pages/(PunishListPage|PunishSearchPage|SetupEditorPage|MovesEditGridPage))" raw.txt
```

| | 着手時（`bd025c2`） | 本サブの後 |
|---|---|---|
| 全体 | **1,139** | **706**（69 ファイル） |
| `features/punish` | 148 | **0** |
| `features/setplay` | 126 | **0** |
| `features/setup` | 122 | **0** |
| `features/moves` | 1 | **0** |
| `pages/PunishSearchPage.tsx` | 9 | **0** |
| `pages/PunishListPage.tsx` | 7 | **0** |
| `pages/SetupEditorPage.tsx` | 20 | **0** |
| `pages/MovesEditGridPage.tsx` | 0 | 0 |
| 群の計 | **433** | **0** |

- 減った数は 1,139 − 706 ＝ **433**（群の件数と一致。群の外は §4 の 2 か所だけ触ったが、そこは置き換え済みの意味の色どうしの付け替えで生の色の件数は動かない）。
- 着手時の全体 1,139 は `M50-02` の後の 1,142 より 3 件少ない（`M50-02` の後に入った群の外の変更。本サブとは無関係）。
- **群の残り（本サブの後の HEAD。後のサブの材料）**＝`pages` 157 ・`features/gamepad` 92 ・`features/wizard` 69 ・`features/config` 63 ・`features/keyboard` 62 ・`features/preset` 56 ・`features/tag` 51 ・`components`（ui 以外）38 ・`features/auth` 30 ・`features/app-update` 23 ・`features/game-update` 16 ・`features/backup` 12 ・`features/data-migration` 11 ・`features/user` 10 ・`features/onboarding` 6 ・`features/combo-io` 6 ・`lib` 3（`theme-contrast.ts` のコメントの例示。着手時からある）・`features/navigation-guard` 1。

## 3. 新しい色と対応表（§4.1）

### 3.1 新しい色 `surface-strong`（名前は推測＝§9.2 の推し）

| | 地 `--surface-strong` | 文字 `--surface-strong-foreground` | コントラスト比 |
|---|---|---|---|
| 明るい | `215.3 25% 26.7%`（slate-700） | `0 0% 100%`（白） | **10.34** |
| 暗い | `214.3 31.8% 91.4%`（slate-200） | `222.2 47.4% 11.2%`（slate-900） | **14.48** |

- 明るい配色の値は旧 `bg-slate-700` と同じ（見え方を保つ）。`CONTRAST_PAIRS` に `{ fg: "surface-strong-foreground", bg: "surface-strong" }` を足した（`theme-contrast.test.ts` は明るい ・暗いの両方で緑）。
- Tailwind の名前は `"surface-strong": pair("surface-strong")`（`bg-surface-strong` ・`text-surface-strong-foreground` ・`border-surface-strong`）。
- 置き場所は `index.css` のトークンの `:root` ・`.dark` の塊の中（強度色の手前）。`M51-03` の `:lang()` の塊とは別の所。

### 3.2 替えた既定の行き先（注記 `dark-surface` の 600〜700 の段）

| 鍵 | 前 | 後 |
|---|---|---|
| `bg-gray-600` | `bg-primary`（`dark-surface`） | `bg-surface-strong`（`dark-surface`） |
| `bg-slate-700` | `bg-primary`（`dark-surface`） | `bg-surface-strong`（`dark-surface`） |
| `border-gray-600` | `border-input` | `border-surface-strong`（`dark-surface` を付けた） |
| `border-slate-600` | `border-input` | `border-surface-strong`（`dark-surface` を付けた） |
| `border-slate-700` | `border-input`（`OptionButtonGroup.tsx#pillOn` だけ `border-primary` の `overrides`） | `border-surface-strong`（`dark-surface`。`pillOn` の `overrides` は既定と同じになったため外した） |

- 表の冒頭の規則のコメント（灰色の地 ・枠の行）と注記 `dark-surface` ・`paired-text` の説明も同じ手番で直した（旧 `bg-primary` の記述を残さない）。
- 枠の `border-slate-900`（`features/tag` の 1 件）は `border-input` のまま（濃い地の段ではない。群の外）。
- **未置き換えの群への影響**＝着手時点で、この 5 つの鍵が残っていたのは本サブの群の `PunishTree.tsx:122`（灰のトグルの押下中 `border-gray-600 bg-gray-600 text-white`）の 1 か所だけだった。⇒ 後のサブの群で既定の行き先が替わる所は 0 件。

## 4. `M50-02` の群の戻し（§4.2）

`M50-02` の差分（`46e5654..bd025c2`）から、5 つの鍵から寄せた所を全数拾った（`bg-slate-700` 1 ・`border-slate-700` 1 ・`border-slate-600` 1。`bg-gray-600` ・`border-gray-600` は 0）。

| ファイル | 箇所 | 前 | 後 |
|---|---|---|---|
| `features/combo/components/OptionButtonGroup.tsx:236` | 入力方式のピルの選択中（`#pillOn`） | `border-primary bg-primary … text-primary-foreground` | `border-surface-strong bg-surface-strong … text-surface-strong-foreground` |
| `features/combo/components/OptionButtonGroup.tsx:250` | ピルの選択中の数字の見出し | `text-primary-foreground/80` | `text-surface-strong-foreground/80` |
| `features/mycombo/components/MyComboStatusTabs.tsx:33` | 「控え」のタブの選ばれた枠（元 `border-slate-600`） | `data-[state=active]:border-input` | `data-[state=active]:border-surface-strong` |

- 付随して直した記述：`OptionButtonGroup.tsx:111` の godoc（「濃い灰〔`primary`〕」→「濃い灰〔`surface-strong`。M50-03 で `primary` から替えた〕」）・`ComboEditorBasicFields.test.tsx` の期待（`bg-primary` → `bg-surface-strong`）とそのコメント（「primary ＝ slate-900 相当〔旧の slate-700 より濃い〕」は失効したため書き換えた）。
- **期待を変えた理由**：テストの狙い（方式のピルと値のボタンが見分けられる）は不変で、ピルの地の名前が替わったため。
- `RECOLORED_SCOPE` の見張りは緑のまま（`M50-02` の群は意味の色どうしの付け替えだけ）。

## 5. 群の置き換え（§4.3）と対応表の外の例外

### 5.1 置き換えの仕方

- 対応表の行き先どおり、**文字列の単位**で置き換えた（`"…"` ・`'…'` ・テンプレート文字列。三項の各枝を含む）。修飾（`hover:` ・`disabled:` 等）はそのまま付け替えた。手作業の取りこぼしを避けるため、対応表をそのまま読む一時の変換の道具（scratchpad。リポジトリには入れていない）で行い、出力を 1 行ずつ読んだ。
- **地と文字は同じ要素で同時に替えた**（同じ文字列の中で一度に置き換える）。`text-white`（15 件）は同じ文字列の地のトークンの `-foreground` へ（地の無い `text-white` は 0 件だった）。
- **`hover-strong`**（700 段）は `hover:` の付いた所で `/90`（11 か所。塗りの青 ・赤のボタン）。`hover:` の無い 700 段は無かった。
- **確認ダイアログの塗り**：`SetupAccordionItem.tsx` の削除 ・紐付け解除の `AlertDialogAction`（2 か所）は元に `text-white` が無く、文字色を部品の既定（`text-primary-foreground`）に任せていた。組の規則が働かないため `text-destructive-foreground` を手で足した（`M50-02` レビュー 高-1 と同型。`TrashSetupDeleteConfirm.tsx` は元に `text-white` があり、組の規則で揃っていた）。群の中の「塗りの地があって組の文字色の無い文字列」は、足した後に走査して 0 件。
- **生の `bg-white` の上で文字色を継ぐ要素**（§3.3-7）＝`SetplaySuggestionSection.tsx:136 ・251` ・`SetupAccordionItem.tsx:98` の 3 か所。`bg-card` にしたので、継いだ `text-foreground` は card の上で AA を満たす（既存の組）。追加の手当ては要らなかった。
- 動的に組み立てるクラス名（`toggleClass` の三項 ・`mode === … ? … : …`）もソースの文字列を走査するので拾った。色名を部分で組み立てる形（`bg-${c}-100` 等）は群の中に 0 件。

### 5.2 対応表に足した例外（`overrides`。§7.1-2）

| 場所（`where`） | クラス | 既定の行き先 | 例外の行き先 | 理由の鍵 ・理由 |
|---|---|---|---|---|
| `features/setup/components/SetupCandidateList.tsx#hover` | `hover:bg-blue-100`（同じ要素の地 `bg-blue-50`） | `bg-info-subtle` | `bg-info/15` | `hover-same-step` |
| `features/punish/components/PunishTree.tsx#dismissJustRegistered` | `hover:bg-amber-100`（**箱**の地 `bg-amber-50`） | `bg-warning-subtle` | `bg-warning/15` | `hover-same-step`（地と hover が**別の要素**に分かれている。箱の中の閉じるボタン） |
| `features/setplay/components/SetplayLimitationNotice.tsx#hover` | 同上 | 同上 | 同上 | 同上（告知の箱の中の「閉じる」） |
| `features/setup/components/TrashSetupListRow.tsx#hover` | 同上 | 同上 | 同上 | 同上（復元の警告の箱の中のボタン） |

- **鍵の名前（`#hover` ・`#dismissJustRegistered`）は推測で付けた**（§9.2）。
- **`M50-02` の走査（同じ文字列の中で修飾の有無だけ違う同じトークン）では、後ろの 3 か所は拾えない**（地が親の要素の文字列にある）。親の箱の中の hover を目で拾った。置き換えの後に同じ文字列の走査も回し、0 件（`hover-same-step` の取りこぼしは無い）。
- **文字の hover の段**（§4.3 ・`M50-overview` §5.5-4 (d)）：群の中に 2 か所あったが、どちらも別のトークンへ寄り差は残る（`SetplayLimitationNotice.tsx:43` `text-slate-500 hover:text-slate-700` → muted → foreground ／ `SetupEditorPage.tsx:525` `text-blue-600 hover:text-blue-800` → info → info-subtle-foreground）。`overrides` は要らなかった。
- **意味を運ぶ色**（§3.3-6）：確定反撃の採用（緑 → `success`）・手動確認レーンの理由の印 ・新着の印（琥珀 → `warning`）・PC 版の印（紫 → `highlight`）・不採用の押下中（灰 → `surface-strong`）は、対応表の色相の群で区別が保たれる。**仮登録の印ではない琥珀**（手動確認の理由 ・警告）は `provisional` へ寄せず `warning` のまま。
- **1 点の記録**：件数のバッジ（`indigo`）と PC 版の印（`purple`）は、どちらも `highlight` に寄る（`M50-01` の規則＝indigo ・purple ・violet → highlight）。前者は枠を持ち後者は持たないので見分けはつくが、明るい配色で indigo の件数のバッジが紫になる。規則どおりで変えていない（手動確認 (a) で見てもらう）。
- **撤退条件 1（新しい色 1 つで足りない）には当たらなかった。**

## 6. 仮登録のトグル（§4.4）

- `ComboDraftToggleField.tsx` の `Switch` に `className="data-[state=checked]:bg-provisional"` を渡した。`cn`（twMerge）が `Switch` の既定 `data-[state=checked]:bg-primary` を外す（部品のテストで、オンのクラスが `bg-provisional` で `bg-primary` が残らないこと ・オフの `bg-input` が既定のままであることを確かめた）。
- `components/ui/switch.tsx` と他のスイッチは変えていない。オフ ・つまみ ・フォーカスの輪は既定のまま。
- 見分け（計算値）：明るい配色＝オンの地（warning＝amber-700 相当）とオフの地（input）の比 3.37 ・オンの地とつまみ（background）の比 5.01 ／ 暗い配色＝オンとオフ 6.20 ・オンとつまみ 11.99。
- **開発者が手動確認 (c) で琥珀を採用した**（2026-11-06。§9）。

## 7. 破壊確認（§4.5。壊すのは 1 か所ずつ ・必ず戻した）

戻しは `sed` で行った（`git restore` は deny）。

### 7.1 群の 1 ファイルに生の色を 1 つ戻す → 見張りが赤

```
$ sed -i '138s/text-muted-foreground/text-gray-500/' web/src/features/setup/components/SetupResultGrid.tsx
$ pnpm exec vitest run src/lib/theme-recolored-scope.test.ts ; echo EXIT=$?
EXIT=1
     × 置き換え済みの群に生の色のクラスが 0 件 46ms
features/setup/components/SetupResultGrid.tsx:138 text-gray-500: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 4 passed (5)
$ sed -i '138s/text-gray-500/text-muted-foreground/' web/src/features/setup/components/SetupResultGrid.tsx
```

### 7.2 E2E で置き換えた要素を生の `bg-white` に戻す → 赤

```
$ sed -i '251s/bg-card p-4/bg-white p-4/' web/src/features/setplay/components/SetplaySuggestionSection.tsx
$ make e2e-only P=m50-03 ; echo EXIT=$?
EXIT=2
  ✘  2 … › コンボ詳細のセットプレイ自動提案: 区画 ・方式の選択 ・提案を出すボタン ・候補の行 ・採択のボタン (473ms)
  ✘  3 … (retry #1) (735ms)
    Error: セットプレイ自動提案の区画 の地が暗い(rgb(255, 255, 255))
  1 failed
  3 passed (33.2s)
$ grep -cE "^\s+✘" e2e-break.txt   → 2（本体 ＋ 再試行。落ちたテストは 1 本）
$ grep -c "build failed" e2e-break.txt   → 0
$ sed -i '251s/bg-white p-4/bg-card p-4/' web/src/features/setplay/components/SetplaySuggestionSection.tsx
```

- **`build failed` は 0 件**（ビルドが落ちて赤になったのではなく、判定が赤にした＝`E-884`）。

### 7.3 新しい色の暗い値を AA 未満へずらす → `theme-contrast.test.ts` が赤

```
$ sed -i 's/  --surface-strong: 214.3 31.8% 91.4%;/  --surface-strong: 214.3 31.8% 35%;/' web/src/index.css
$ pnpm exec vitest run src/lib/theme-contrast.test.ts ; echo EXIT=$?
EXIT=1
     × surface-strong-foreground ／ surface-strong が AA を満たす 3ms
 FAIL  src/lib/theme-contrast.test.ts > 暗い配色 > surface-strong-foreground ／ surface-strong が AA を満たす
AssertionError: surface-strong-foreground / surface-strong = 2.35: expected 2.3473001345177913 to be greater than or equal to 4.5
      Tests  1 failed | 115 passed (116)
$ sed -i 's/  --surface-strong: 214.3 31.8% 35%;/  --surface-strong: 214.3 31.8% 91.4%;/' web/src/index.css
```

### 7.4 戻した後

```
$ git status --short
（出力なし。7.2 の時点では未コミットの SetupAccordionItem.tsx と新しい spec だけが出ていた＝どちらも本サブの成果物で、その後コミットした）
```

## 8. テスト

### 8.1 基準値（着手時 `bd025c2`。出力はファイルへ全量）

```
$ cd web && pnpm install --frozen-lockfile ; echo EXIT=$?
Done in 4.9s using pnpm v10.34.8
EXIT=0
$ make test-go-debug > go0.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" go0.txt
0
$ make test-web > web0.txt 2>&1; echo "EXIT=$?"
 Test Files  300 passed (300)
      Tests  4179 passed (4179)
EXIT=0
$ make e2e > e2e0.txt 2>&1; echo "EXIT=$?"
  524 passed (9.5m)
EXIT=0
```

### 8.2 段 (i)

```
$ pnpm exec vitest run src/lib/theme src/features/combo/components/ComboEditorBasicFields.test.tsx src/features/punish src/features/setplay src/features/setup src/features/moves src/pages/Punish src/pages/SetupEditorPage src/pages/MovesEditGridPage
（初回）Test Files  1 failed | 46 passed (47) ／ Tests  1 failed | 801 passed (802)
  × VerifiedConditionsField > variant=section ではページ直下のセクションと同じ枠になる（期待が border-gray-300）
（期待を border-input へ追随した後）VerifiedConditionsField.test.tsx  Tests  13 passed (13)  EXIT=0
$ pnpm lint ; echo EXIT=$?          → EXIT=0（tsc --noEmit）
$ pnpm typecheck:e2e ; echo EXIT=$? → EXIT=0
$ make e2e-only P=m50-03 ; echo EXIT=$?
  4 passed (31.1s)
EXIT=0
$ bash scripts/check-import-order.sh ; echo EXIT=$?          → EXIT=0
$ bash scripts/check-ui-japanese-literals.sh ; echo EXIT=$?  → EXIT=0（現在 0 行 / ベースライン 0 行）
```

- **期待を変えたテスト**：`VerifiedConditionsField.test.tsx:197`（`border-gray-300` → `border-input`。対応表どおりの置き換えで、狙い〔ページ直下のセクションと同じ枠〕は不変）・`ComboEditorBasicFields.test.tsx:2044`（§4）。足したテスト：仮登録のトグルのオンのクラス（§6）。

### 8.3 E2E（§5）の中身 ＝ `web/e2e/m50-03-punish-setplay-setup-dark.spec.ts`

| テスト | 見る要素（暗い配色。判定は `m50-02-combo-dark.spec.ts` を写した＝地の相対輝度 < 0.1 ・比 ≥ 4.5 ・塗りは < 0.6） |
|---|---|
| 確定反撃サーチ | ページの地 ・「自キャラ」「相手キャラ」のラベル ・「反撃候補」の見出し ・始動技の行 ・「採用」「不採用として記録」のボタン ・**パニッシュカウンター版を作るボタン** |
| コンボ詳細のセットプレイ自動提案 | 区画（`setplay-section`）・方式の選ばれた（塗り）／ 選ばれていない ・提案を出すボタン（塗り）・候補の行 ・採択のボタン（塗り） |
| セットプレイの編集（新規） | ページの地 ・見出し ・名前の入力欄 ・確認できた条件の欄 ・保存ボタン（塗り） |
| 明るい配色の入力方式のピル | 選択中のピル（`rounded-full` かつ `aria-checked=true`）の地が slate-700（51, 65, 85）±2 ・文字との比 ≥ 4.5 |

- **見る要素を中身で絞った**（`E-887`）：ラベルは `main` の中の完全一致の文字、行は相手技 ・始動技の名前、コンボの行は `コンボ #<id>`、確認できた条件は `data-testid`。相手キャラの選択欄（`components/SearchableSelect`）は群の外（`M50-05`）のため見ない。
- **採用 ・不採用は押さない**（使い捨て DB は spec をまたいで共有される）。⇒ 不採用の押下中（`surface-strong` の地）は E2E で見ておらず、明るい配色のピルの 1 本と単体（`theme-contrast.test.ts`）で見ている。
- 既存の spec は明るい配色のまま。

### 8.4 段 (ii)（出力はファイルへ全量）

Phase A の後（`35dd35c`）に回した。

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
  528 passed (9.2m)
EXIT=0
$ grep -cE "^\s+✘" e2e2.txt
0
```

- Vitest は基準値から +3（仮登録のトグルの 1 本 ・`CONTRAST_PAIRS` に足した組が明るい ／ 暗いの 2 本）。E2E は +4（本サブの spec）。

常設の検査（`check-artifact-integrity.sh` を 1 本目に、リリース系の 5 本を除く全数。`35dd35c`）：

```
artifact-integrity EXIT=0 ／ browser-storage-keys EXIT=0 ／ change-number-sync EXIT=0 ／ code-doc-refs EXIT=0 ／
completion-report-md-emphasis EXIT=0 ／ derived-docs EXIT=0 ／ doc-inventory EXIT=0 ／ doc-refs EXIT=0 ／ enum-sync EXIT=0 ／
followup-backlog EXIT=0 ／ go-test-count1 EXIT=0 ／ import-order EXIT=0 ／ instruction-format EXIT=0 ／ md-emphasis EXIT=0 ／
migration-license EXIT=0 ／ playbook-index EXIT=0 ／ progress-log-index EXIT=0 ／ public-snapshot EXIT=1 ／
stop-discipline EXIT=0 ／ third-party-attribution EXIT=0 ／ ui-japanese-literals EXIT=0
```

- **`check-public-snapshot.sh` の赤は本サブの外**：`NG  未判定: tacpendium-comboauction`（追跡されているエントリが許可リストにも除外リストにも当たらない）。このエントリは着手基点より前の開発者のコミット `8e7de83`（「chore: 権限gocyclo追加」）で入ったもので（`git merge-base --is-ancestor 8e7de83 bd025c2` が真）、本サブは `tacpendium-comboauction` も `scripts/public-snapshot-manifest.txt` も触っていない（`git diff --stat bd025c2 --` の両パスは空）。公開するか除外するかは開発者の判断（設計伝達レポート §4 に書く）。 **⇒ 開発者の判断＝除外（別プロジェクトの混入）。manifest に DENY ・`.gitignore` に `/tacpendium-comboauction/` を足した（`28043bd`）。以後 EXIT=0（除外 18 件）。追跡から外す `git rm --cached` は開発者の手番。**
- `progress-log-index` の緑は完了報告を作る前の値。完了報告を書いた後の値は §12。

**取り込みの後（`d348492`。レビューの取り込みでソースのコメントを直したため回し直した）**：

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
  528 passed (9.1m)
EXIT=0
$ grep -cE "^\s+✘" e2e3.txt
0
```

## 9. 開発者の手動確認（§7.1-4）

- 画面写真：E2E のスタック（ゲートが開いたビルド ・使い捨ての DB）に対し、**一時的な spec**（`web/e2e/zz-m50-03-shots.spec.ts`。撮った後に消した。`git status --short` は空）で、確定反撃サーチ ・確定反撃マイリスト ・コンボ詳細のセットプレイ自動提案 ・セットプレイの編集（既存 ・新規）・コンボ編集（入力方式のピル）・仮登録のトグル ・マイコンボのタブを、明るい ／ 暗いの両方で撮った（1280×900、deviceScaleFactor 2。16 枚）。scratchpad に置き、開発者へ渡した。リポジトリにはコミットしていない。
- 見てほしい観点：(a) 明るい配色＝ピルの選択中が従来の slate-700 に戻ったこと ・マイコンボの「控え」のタブの下線 ・件数のバッジ（indigo → 紫＝§5.2）／ (b) 暗い配色＝確定反撃サーチ ・セットプレイ自動提案 ・起き攻めが読めること（自キャラ ・相手キャラの選択欄は `M50-05` の部品で白のまま）／ (c) 仮登録のトグルの琥珀色を採るか。
- 結果：**2026-11-06 に受領**（開発のビルド＝`pnpm run dev`。Codespace ではなく開発サーバで確認）。

| # | 観点 | 開発者の結果 | 扱い |
|---|---|---|---|
| (a) | 明るい配色（本サブの群の画面 ・入力方式のピルが従来の色 ・件数のバッジの紫） | 問題なし | — |
| (b) | 暗い配色（確定反撃サーチ ・セットプレイ自動提案 ・起き攻め） | 問題なし | — |
| (c) | 仮登録のトグルの琥珀色 | **琥珀を採用** | §6 のまま（`className` は外さない） |

- **撤退条件 2（明るい配色の見え方が大きく変わった）には当たらなかった。**
- **群の外の報告 7 件**（暗い配色。コントローラ関連 ・インフォメーションボタンの中身 ・キャラ選択のプルダウン ・タグ一覧 ／ 他から引っ越し ・取込 ・設定 ・ユーザー選択画面）は、いずれも本サブの群の外。部品の実査と担当の見込みを設計伝達レポート §4-1 に書いた（割付は設計卓）。うち `components/InfoMark.tsx`（ポップオーバーの文字が生の `text-slate-700`）と `features/user/UserSelectScreen.tsx`（生の `bg-white`）は新規の followup の候補。

## 10. 後のサブの材料（設計伝達レポート §4 にも書く）

- **群の外の白い部品**（本サブの群から見えた）＝`components/SearchableSelect.tsx`（確定反撃の自キャラ ・相手キャラの選択。`M50-05`。followup `searchable-select-white-on-white-dark`）。本サブの群が import する群の外の部品のうち、生の色を持つのはこれだけ（`TagSelector` 等は本サブの画面には出ない）。
- **群の残り**は §2 の末尾（今の HEAD で 706 件）。
- **対応表の既定の行き先を替えた**（§3.2）。後のサブで `bg-slate-700` ・`bg-gray-600` ・600〜700 の枠が出たら、`surface-strong` へ寄る（今の HEAD の残りには 0 件）。
- **`hover-same-step` は「地が別の要素」の形もある**（§5.2）。`M50-02` の走査（同じ文字列の中）では拾えない。後のサブも、薄い地の箱の中のボタンの hover を目で見ること。
- **`theme-color-map.test.ts` の下限**は 500（本サブの後で 706）。`M50-04` 以降の置き換えでまた割れる。
- **確認ダイアログの塗りに文字色が無い型**（`AlertDialogAction` に地だけを渡す）は `M50-02` に続いて 2 度目。後のサブの群にも残っている見込み（followup `destructive-token-bypassed-in-delete-buttons` の処遇の材料）。

## 11. レビューと取り込み（Phase B ・C）

- **レビュー報告書**：`docs/progress/m50-03-review.md`（fresh subagent。往復は初回の 1 回）。
- **指摘**：高 1 ・中 2 ・低 3。
- **採否**：採用＝高-1（`VerifiedConditionsField.tsx:83` の失効コメント）・中-1（Phase D の索引行 ・設計伝達レポート）・低-2（§1 の本数）・低-3（注記 `hover-same-step` に「地が親の要素」の形）／ 採用＝中-2（手動確認。2026-11-06 に受領＝§9）／ 不採用（記録）＝低-1（押下中の地 ・確認ダイアログを E2E で見ていない。理由は報告書末尾）。
- **「高」の不採用は 0 件**。
- **取り込みのコミット**：`d348492`。取り込みの後に段 (ii) を回し直した（§8.4 の取り込み後の行）。

## 12. 報告を書いた後の検査

本報告 ・レビュー報告書 ・設計伝達レポート ・`progress-log` の索引行を書き終えた後（`3c499e9` の後）に回した。

```
check-artifact-integrity EXIT=0              # 結果: 違反なし
check-progress-log-index EXIT=0              # 結果: 違反なし
check-completion-report-md-emphasis EXIT=0   # 結果: 違反なし
check-doc-inventory EXIT=0                   # 結果: 型に無いファイルなし
check-stop-discipline EXIT=0                 # 結果: 違反なし
check-doc-refs EXIT=0                        # 結果: dead reference なし
check-code-doc-refs EXIT=0                   # 結果: OK どの種類もベースラインから増えていない
check-browser-storage-keys EXIT=0            # 結果: 違反なし
check-import-order EXIT=0                    # 結果: 違反なし
check-ui-japanese-literals EXIT=0            # 結果: 違反なし
check-md-emphasis（本報告 ・m50-03-review.md ・設計伝達レポートの 3 本） EXIT=0   # 検出: 0 行
```

- 本節を書いた後にも同じ検査を回し直す（結果が変われば本節を直す）。

## ■ 併せて更新が要るもの

- **CHANGE**：消費なし（`DES-005` §8.1 の意味の色の名前 ・値の規則の濃い地 ・仮登録のトグルの色は、設計卓が受理の手番で起票する＝指示書ヘッダ。たたき台は設計伝達レポート §6）。
- **台帳**：`web/CLAUDE.md` §1 #14 は書き足し不要だった（§1）。ほかの行も変えていない。
- **マイグレの連番**：消費なし。
- **版を上げた文書**：なし。
- **`progress-log` の索引行**：足した（検査の結果は §12）。
- **設計伝達レポート**：作った（`docs/handover/design-reports/20261106-m50-03-design-exceptions.md`。§2 は 0 件）。
- **followup**：`ui-language-ledger-row-14-change-291` は着手時点で既に書かれていた（処遇の材料は設計伝達レポート §4）。`followup-backlog.md` は編集していない（`D-838`）。
