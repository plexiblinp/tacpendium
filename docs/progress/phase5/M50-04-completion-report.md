# M50-04 完了報告 — ダークモードの画面の置き換え 3（入力面〔ゲームパッド ・キーボード〕・プリセット ・タグ）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M50-04-recolor-input-tag-preset.md` v1.0.0 |
| ブランチ | `claude/upbeat-cray-8am4pr`（着手時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `ae26f7f` |
| 作成日 | 2026-11-06 |
| レビュー | `docs/progress/m50-04-review.md`（高 0 ・中 1 ・低 8。「高」の不採用 0 件） |

## 0. Plan の承認（§9.4。2026-11-06）

- §9.4-1 ＝ **(a)**（開発者＝「(a) 計画どおり（推奨）」）。ページのファイルは主に描く群のサブ、中の部品はそれぞれの群（`D-1263` の形）。
- あわせて、告知を開くリンクの文字の hover の行き先を `text-warning` とすることも承認された（開発者＝「text-warning（推奨）」）。
- 本サブの群＝`features/gamepad` 92 ・`features/keyboard` 62 ・`features/preset` 56 ・`features/tag` 51 ＋ ページ 2 本 36（`PresetEditPage` 29 ・`PresetListPage` 7）＝ **297 件**。`TagManagementPageRoute`（0 件）は見張りにだけ足した。
- 外したページ：`WizardPage`（3 件。ウィザードの群＝`M50-05`）・`ComboListPage`（`M50-02` で済み）。どちらも中で本サブの部品（タグの選択 ・プリセット）を描くが、その部品は本サブで置き換えた。プリセットとタグの両方を主に描く「迷うページ」は無かった。

## 1. 作ったもの（§1.2 の 1〜3）

| # | 作ったもの | 場所 |
|---|---|---|
| 1 | 群の生の色のクラスを 0 件に ・見張りに群を足した | 群の 18 ファイル ＋ ページ 2 本（§2 ・§3）・`theme-recolored-scope.test.ts` |
| 2 | 暗い配色の E2E | `web/e2e/m50-04-input-tag-preset-dark.spec.ts`（§7.3） |
| 3 | タグの色の扱いを保った | 利用者の hex を地にする 5 か所は変えていない（§4） |
| — | 対応表の例外 ・下限 | `theme-color-map.ts` の `overrides` 4 行（§3.2）・`theme-color-map.test.ts` の下限 500 → 400 |

### 1.1 変更統計（`E-225`）

```
$ git diff --stat ae26f7f
 web/e2e/m50-04-input-tag-preset-dark.spec.ts       | 269 +++++++++++++++++++++
 .../components/GamepadCalibrationDialog.tsx        |  46 ++--
 .../gamepad/components/GamepadInputNotice.tsx      |   8 +-
 .../gamepad/components/GamepadRecipeReadout.tsx    |  42 ++--
 .../gamepad/components/GamepadStatusBadge.tsx      |  12 +-
 .../gamepad/components/GamepadStatusControl.tsx    |   4 +-
 .../keyboard/components/KeyboardBindingDialog.tsx  |  54 ++---
 .../keyboard/components/KeyboardStatusControl.tsx  |   6 +-
 .../preset/components/PresetAliasEditor.tsx        |  20 +-
 .../preset/components/PresetCopyDialog.tsx         |  12 +-
 .../components/PresetDeleteConfirmDialog.tsx       |   4 +-
 .../features/preset/components/PresetListTable.tsx |  32 +--
 .../preset/components/PresetSamplePreview.tsx      |   6 +-
 .../features/tag/components/TagColorPalette.tsx    |   8 +-
 .../tag/components/TagDeleteConfirmDialog.tsx      |   4 +-
 web/src/features/tag/components/TagFormDialog.tsx  |   8 +-
 web/src/features/tag/components/TagListTable.tsx   |  22 +-
 .../features/tag/components/TagManagementPage.tsx  |  10 +-
 web/src/features/tag/components/TagSelector.tsx    |  18 +-
 web/src/lib/theme-color-map.test.ts                |   6 +-
 web/src/lib/theme-color-map.ts                     |  26 +-
 web/src/lib/theme-recolored-scope.test.ts          |   8 +
 web/src/pages/PresetEditPage.tsx                   |  40 +--
 web/src/pages/PresetListPage.tsx                   |  10 +-
 24 files changed, 487 insertions(+), 188 deletions(-)
$ git diff --numstat ae26f7f | awk '$2>$1+2'
（出力なし）
```

- **最終の HEAD での採り直し（レビュー 低-7。Phase D の索引行まで含めた状態）**：

```
$ git diff --stat ae26f7f | tail -1
 28 files changed, 1075 insertions(+), 189 deletions(-)
$ git diff --stat ae26f7f -- docs/ web/e2e
 .../20261106-m50-04-design-exceptions.md           | 139 +++++++++
 docs/progress/M50-04-completion-report.md          | 341 +++++++++++++++++++++
 docs/progress/m50-04-review.md                     |  95 ++++++
 docs/progress/progress-log.md                      |   6 +
 web/e2e/m50-04-input-tag-preset-dark.spec.ts       | 275 +++++++++++++++++
$ git diff --numstat ae26f7f | awk '$2>$1+2'
（出力なし）
```

  - 上の表との差＝報告の文書 4 本（新規 3 本 ・`progress-log.md` の追記）と、取り込みで E2E に足した 6 行。どれも `+` だけ（本報告の行数は、この採り直しの時点の値）。
- **新規のファイルは `m50-04-input-tag-preset-dark.spec.ts` の 1 本だけで、`+` だけ**。作る前に `ls web/e2e | grep -i m50-04` で同名が無いことを確かめた（0 件）。
- deletions が additions を 3 行以上上回るファイルは 0 本（上の `awk`）。群の部品の差分は 1 行の中のクラス名の置き換えである。足した行は、§3 の例外のコメントと、`PresetAliasEditor` の入力欄の地のコメントだけ。消えたテストは無い。

### 1.2 変えていないもの（§2.2）

- `index.css` ・`tailwind.config.js` ・ロケール ・共通ヘッダ ・設定画面 ・`components/`（`components/ui/` を含む）。
- 群の外の部品とページ。`internal/` ・`cmd/` ・`migrations/` ・`docs/design/`。
- `docs/handover/`（`followup-backlog.md` は 0 文字）。設計伝達レポートは Phase D で `design-reports/` に新規で作る（作ったかどうかは「■ 併せて更新が要るもの」に書く）。
- **トークンの追加 ・値の変更 ・対応表の既定の行き先の変更は無い**（足したのは `overrides` だけ）。

## 2. 件数（`E-873`。`M50-03` 完了報告 §2 と同じ取り方。`theme-color-map.ts` を除外）

```bash
cd web
RE="\b([a-z0-9-]+:)*(bg|text|border|ring|divide|outline|from|to|via|fill|stroke|placeholder|ring-offset|accent|caret|decoration|shadow)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(-[0-9]{2,3})?(/[0-9]+)?\b"
grep -rnoE --include='*.tsx' --include='*.ts' --exclude='*.test.ts' --exclude='*.test.tsx' \
  --exclude='theme-color-map.ts' "$RE" src > raw.txt
wc -l < raw.txt
grep -cE "^src/(features/(gamepad|keyboard|preset|tag)/|pages/(PresetEditPage|PresetListPage|TagManagementPageRoute))" raw.txt
```

| | 着手時（`ae26f7f`） | 本サブの後 |
|---|---|---|
| 全体 | **706** | **409** |
| `features/gamepad` | 92 | **0** |
| `features/keyboard` | 62 | **0** |
| `features/preset` | 56 | **0** |
| `features/tag` | 51 | **0** |
| `pages/PresetEditPage.tsx` | 29 | **0** |
| `pages/PresetListPage.tsx` | 7 | **0** |
| `pages/TagManagementPageRoute.tsx` | 0 | 0 |
| 群の計 | **297** | **0** |

- 減った数は 706 − 409 ＝ **297**（群の件数と一致する）。
- **群の残り（本サブの後の HEAD。後のサブの材料）**＝`pages` 121 ・`features/wizard` 69 ・`features/config` 63 ・`components`（ui 以外）38 ・`features/auth` 30 ・`features/app-update` 23 ・`features/game-update` 16 ・`features/backup` 12 ・`features/data-migration` 11 ・`features/user` 10 ・`features/onboarding` 6 ・`features/combo-io` 6 ・`lib` 3（`theme-contrast.ts` のコメントの例示。着手時からある）・`features/navigation-guard` 1。

## 3. 置き換え（§4.1）と対応表の例外

### 3.1 置き換えの仕方

- 対応表の行き先どおり、**文字列の単位**で置き換えた（`"…"` ・`'…'` ・テンプレート文字列。三項の各枝を含む）。修飾（`hover:` ・`disabled:` ・`data-[state=checked]:` 等）はそのまま付け替えた。
- 道具は `M50-03` と同じく、対応表をそのまま読む一時の変換の道具。scratchpad に置き、リポジトリには入れていない。出力（変わった行の前後）は 1 行ずつ読んでから書き込んだ。群ごとに 4 回コミットした（`e69e5bf` gamepad ・`cf97a89` keyboard ・`db09422` preset ＋ ページ ・`7dcec2d` tag）。
- **地と文字は同じ要素で同時に替えた**（同じ文字列の中で一度に置き換える）。`text-white` 8 件は、全部が同じ文字列に塗りの地を持っていた。⇒ 組の `-foreground` へ寄せた。地の無い `text-white` は 0 件。
- **`hover-strong`**（700 段）は、`hover:` の付いた所で `/90` にした（塗りの青 ・琥珀 ・赤のボタン）。
- **確認ダイアログの塗り**：`PresetDeleteConfirmDialog.tsx:73` ・`TagDeleteConfirmDialog.tsx:60` の `AlertDialogAction` は、元に `text-white` が無く、文字色を部品の既定（`text-primary-foreground`）に任せていた。組の規則が働かないため、`text-destructive-foreground` を手で足した（`M50-02` ・`M50-03` と同じ型。3 サブ目）。
  - 置き換えの後、群の中で「塗りの地があって組の `-foreground` が無い文字列」を走査した。残ったのは進捗のバー 2 本（`GamepadCalibrationDialog.tsx:199` ・`KeyboardBindingDialog.tsx:173` の `bg-info`。中に文字が無い）だけ。
- **同じ文字列の中で、修飾の有無だけ違う同じトークン**（`hover-same-step` の取りこぼし）も走査し、0 件だった。
  - 走査が空振りしていないことは、`"rounded bg-muted hover:bg-muted"` を同じ走査に通して当たることで確かめた。
- `GamepadInputNotice.tsx:96` の `hover:text-amber-900` は、既定どおりだと地の文字（`text-amber-800` → `text-warning-subtle-foreground`）と同じトークンへ寄り、hover で文字色が変わらない（`hover:` を付けた同じ色のクラスが残るだけ）。⇒ 意味の無い hover のクラスを外した。hover の差は地（`hover:bg-warning-subtle`）が出す。
- **素の入力欄の地**：`PresetCopyDialog.tsx:86`（複製の名前）・`PresetEditPage.tsx:233`（名前）・`PresetAliasEditor.tsx`（呼び名）の 3 か所は、地のクラスを持たない素の `<input>` である。`bg-background` を足し、`components/ui/input` と揃えた。
  - **★訂正**：`db09422` のコミットメッセージでは、足した理由を「暗い配色で白地に白」と書いた。これは誤りである。`theme.ts` の `applyThemeClass` が `<html>` に `color-scheme` を当てるため、素の入力欄はブラウザが暗い配色の灰色の地で描く（§6 の破壊確認 3 で E2E が緑のままだった）。
  - **残した理由**＝地をブラウザ任せにせず、ほかの入力欄のトークンと揃えるため。明るい配色では `background` が白なので、見え方は変わらない。コメントは `5bdfd14` で実態へ直した。
- **生の `bg-white` の上で文字色を継ぐ要素**（`GamepadRecipeReadout` の区画 ・ダイアログの中の白いボタン等）は、`bg-card` にしたので、継いだ `text-foreground` が card の上で AA を満たす（既存の組）。追加の手当ては要らなかった。

### 3.2 対応表に足した例外（`overrides`。§7.1-2。各鍵の配列の末尾に足した＝§4.3）

| 場所（`where`） | クラス | 既定の行き先 | 例外の行き先 | 理由の鍵 ・理由 |
|---|---|---|---|---|
| `features/gamepad/components/GamepadInputNotice.tsx#dismiss` | `hover:bg-amber-100`（**箱**の地 `bg-amber-50`） | `bg-warning-subtle` | `bg-warning/15` | `hover-same-step`（地が親の要素にある形。告知の箱の中の閉じるボタン） |
| `features/gamepad/components/GamepadInputNotice.tsx#toggle` | `hover:text-amber-900`（同じ文字列の文字 `text-amber-800`） | `text-warning-subtle-foreground` | `text-warning` | `hover-same-step`（文字の hover の段。地 ・下線の変化が無い。**開発者が Plan で承認**） |
| `features/tag/components/TagSelector.tsx#hover` | `hover:border-gray-400`（同じ文字列の枠 `border-gray-300`） | `border-input` | `border-muted-foreground` | `hover-same-step`（枠の hover の段。300 と 400 が同じ `border-input` へ寄る） |
| `features/tag/components/TagColorPalette.tsx#checked` | `data-[state=checked]:border-slate-900` | `border-input` | `border-foreground` | 注記なし（選ばれた見本の枠。既定だと hover の `border-slate-400` → `border-input` と同じ段になり、選ばれた見本が見分けにくい。明るい配色では従来の濃い枠のまま） |

- **鍵の名前（`#dismiss` ・`#toggle` ・`#hover` ・`#checked`）は推測で付けた**（§9.2）。`#toggle` は `data-testid="recipe-gamepad-notice-toggle"` に合わせた（レビュー 低-3。当初の `#reopenLink` は、同じファイルの `GamepadNoticeOpenButton` と取り違えやすかった）。
- **表に載せない処遇**：`GamepadInputNotice.tsx:96` の `hover:text-amber-900` は、`overrides` を足さずに**外した**（§3.1。hover の差は地 `hover:bg-warning-subtle` が出す。レビュー 低-1）。
- **元から hover の差が無い所**：`PresetEditPage.tsx:205` の「レシピキャッシュを再構築」ボタン（`data-testid="preset-cache-rebuild"`。レビューは「作り直す」と呼んでいた）の `hover:bg-muted/40` は、親の `<main>` も `bg-muted/40` である。着手時（`hover:bg-slate-50` ／ `<main>` の `bg-slate-50`）から同じ形で、本サブで悪化していない。手は入れていない（レビュー 低-2。手動確認で見てもらう）。
- 注記 `hover-same-step` の説明に、「文字 ・枠の hover も同じ」を書き足した（`theme-color-map.ts` の注記の鍵の説明）。
- **後の 2 行は Plan の時点では挙げていなかった**。置き換えの差分を 1 行ずつ読んで見つけた。`#checked` は、`M50-03` 完了報告 §3.2 が「`border-slate-900`（`features/tag` の 1 件）は `border-input` のまま（群の外）」と書いた当の 1 件である。本サブで群に入ったので、場所の例外にした。
- **道具の穴**：`data-[state=checked]:` の修飾は `=` を含むため、道具の修飾の正規表現が拾わない。⇒ `#checked` の行は、道具の例外の照合に当たらず、既定の `border-input` で一度書き込まれた。差分を読んで気づき、手で直した（同じコミット `7dcec2d` の中）。リポジトリの走査（`src/test/raw-color-scan.ts`）も同じ形（修飾を外したクラスの鍵で照合する）なので、見張り ・対応表の検査への影響は無い。
- **意味を運ぶ色**（§3.3-4）は、既定の行き先のままで見分けが残る。
  - ゲームパッドの入力のオン／オフ＝`info` ／ `muted`
  - 接続の状態＝`success` ・`destructive` ・`muted-foreground`
  - 未割当＝`warning`
  - キーボードの有効／無効＝`foreground` ／ `muted-foreground`
  - タグの選択の ✓＝`info`
  - 呼び名の入力の差分＝`info-subtle`
- 選ばれたプリセットを色で示す所は、群の中に無かった（「使用中」の文字は `success`）。
- `TagSelector` の外すボタン（`bg-gray-100 hover:bg-gray-200`）は `bg-muted hover:bg-secondary` になる。明るい ・暗いの両方で値が違うので、例外は要らない。
- **撤退条件 1（意味の色が足りない）には当たらなかった。**

## 4. タグの色（§4.2）の as-built

利用者が選んだ色（hex）を `style` で地にしている所は 5 か所。**どれも変えていない。**

| 場所 | 地 | 上の文字の色 |
|---|---|---|
| `TagBadgeList.tsx:62`（タグのバッジ。タグの選択の欄の中などで使う） | `tag.color`（未設定は `#9CA3AF`） | `luminance` の判定で `#1F2937` ／ `#FFFFFF`（**変えていない**） |
| `TagListTable.tsx:93`（タグ管理の見本の丸） | `tag.color` | 文字なし |
| `TagColorPalette.tsx:37`（色の選択の見本） | パレットの hex | 文字なし |
| `TagSelector.tsx:152`（候補の行の見本の丸） | `tag.color` ／ `UNSET_TAG_COLOR_FALLBACK` | 文字なし |
| `TagFormDialog.tsx:116`（作成 ・編集の見本） | 入力中の hex | 文字なし |

- 置き換えたのは、見本の周りの生の色だけ。
  - 見本の枠：`border-gray-200` → `border-border`、`border-black/10` → `border-foreground/10`
  - パレットの選ばれた枠：§3.2 の例外
  - カテゴリ名 ・カラーコード ・使用数の文字：`muted-foreground` ／ `foreground`
- E2E で、暗い配色でも見本の地が利用者の色のまま（`#3B82F6` ＝ `rgb(59, 130, 246)`）であることを、タグの選択の欄とタグ管理の一覧の 2 か所で見た（§7.3）。

## 5. 地と文字が別の要素に分かれている所（§3.3-5）

- 白地の上で文字色を継ぐ部品（`GamepadRecipeReadout` の区画 ・ダイアログの中の白いボタン ・`TagSelector` の欄）は、地を `bg-card` にしたので、継いだ `text-foreground` が AA を満たす。手当ては要らない。
- 告知の箱（`bg-warning-subtle`）の中の閉じるボタンは、文字（`text-warning`）と hover（§3.2 の例外）を同じ要素で持つ。

## 6. 破壊確認（§4.4。壊すのは 1 か所ずつ ・必ず戻した）

戻しは `sed` で行った（`git restore` は deny）。

### 6.1 群の 1 ファイルに生の色を 1 つ戻す → 見張りが赤

```
$ sed -i '96s/text-muted-foreground text-xs/text-slate-500 text-xs/' src/features/tag/components/TagListTable.tsx
$ pnpm exec vitest run src/lib/theme-recolored-scope.test.ts ; echo EXIT=$?
EXIT=1
     × 置き換え済みの群に生の色のクラスが 0 件 61ms
features/tag/components/TagListTable.tsx:96 text-slate-500: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 4 passed (5)
$ sed -i '96s/text-slate-500 text-xs/text-muted-foreground text-xs/' src/features/tag/components/TagListTable.tsx
```

### 6.2 E2E で置き換えた要素を生の `bg-white` に戻す → 赤

```
$ sed -i '89s/border-border bg-card"/border-border bg-white"/' web/src/features/preset/components/PresetListTable.tsx
$ make e2e-only P=m50-04 ; echo EXIT=$?
EXIT=2
  ✘  5 … › プリセット管理: 一覧の行 ・複製(塗り)・編集 ・削除 ・編集画面の入力欄 (516ms)
  ✘  6 … (retry #1) (818ms)
    Error: 組み込みの行 の地が暗い(rgb(255, 255, 255))
  1 failed
  5 passed (38.2s)
$ grep -cE '^\s+✘' e2e-break2.txt   → 2（本体 ＋ 再試行。落ちたテストは 1 本）
$ grep -c 'build failed' e2e-break2.txt   → 0
$ sed -i '89s/border-border bg-white"/border-border bg-card"/' web/src/features/preset/components/PresetListTable.tsx
```

- **`build failed` は 0 件**（ビルドが落ちて赤になったのではなく、判定が赤にした＝`E-884`）。

### 6.3 （追加）素の入力欄の `bg-background` を外す → **緑のまま**

```
$ sed -i '233s/border-input bg-background px-3/border-input px-3/' web/src/pages/PresetEditPage.tsx
$ make e2e-only P=m50-04 ; echo EXIT=$?
EXIT=0
  6 passed (36.0s)
$ sed -i '233s/border-input px-3/border-input bg-background px-3/' web/src/pages/PresetEditPage.tsx
```

- 「素の入力欄は暗い配色で白地に白」という当初の見立てを確かめるために壊した。**見立ては外れた**（§3.1 の訂正）。
  - 理由：ブラウザが `color-scheme: dark` に従って入力欄を暗い灰色で描く。ゆえに、地の相対輝度 < 0.1 と比 ≥ 4.5 を満たす。
  - ⇒ `bg-background` は読めるための手当てではなく、トークンに揃えるための足し物である。E2E はそれを見ていない。

### 6.4 戻した後

```
$ git status --short
?? web/e2e/m50-04-input-tag-preset-dark.spec.ts
```

- 出ているのは、その時点で未コミットだった本サブの新しい spec だけ（その後 `5bdfd14` でコミットした）。壊した 3 か所は、どれも差分に残っていない。

## 7. テスト

### 7.1 基準値（着手時 `ae26f7f`。出力はファイルへ全量）

```
$ cd web && pnpm install --frozen-lockfile ; echo EXIT=$?
Done in 5.5s using pnpm v10.34.8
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
  528 passed (10.7m)
EXIT=0
$ grep -cE "^\s+✘" e2e0.txt
0
```

### 7.2 段 (i)

```
$ pnpm exec vitest run src/features/gamepad ; echo EXIT=$?     → Test Files 17 passed (17) ／ Tests 264 passed (264) ／ EXIT=0
$ pnpm exec vitest run src/features/keyboard ; echo EXIT=$?    → Test Files 10 passed (10) ／ Tests 133 passed (133) ／ EXIT=0
$ pnpm exec vitest run src/features/preset src/pages/PresetEditPage src/pages/PresetListPage ; echo EXIT=$?
                                                               → Test Files 8 passed (8) ／ Tests 88 passed (88) ／ EXIT=0
$ pnpm exec vitest run src/features/tag src/pages/TagManagement ; echo EXIT=$?
                                                               → Test Files 12 passed (12) ／ Tests 100 passed (100) ／ EXIT=0
$ pnpm exec vitest run src/lib/theme ; echo EXIT=$?            → Test Files 5 passed (5) ／ Tests 154 passed (154) ／ EXIT=0
$ pnpm typecheck:e2e ; echo EXIT=$?                            → EXIT=0
$ pnpm lint ; echo EXIT=$?                                     → EXIT=0（tsc --noEmit）
$ make e2e-only P=m50-04 ; echo EXIT=$?                        → 6 passed (38.7s) ／ EXIT=0
$ bash scripts/check-import-order.sh ; echo EXIT=$?            → EXIT=0（結果: 違反なし）
$ bash scripts/check-ui-japanese-literals.sh ; echo EXIT=$?    → EXIT=0（結果: 違反なし）
$ bash scripts/check-browser-storage-keys.sh ; echo EXIT=$?    → EXIT=0（結果: 違反なし）
$ bash scripts/check-enum-sync.sh ; echo EXIT=$?               → EXIT=0（ベースラインどおり）
$ bash scripts/check-code-doc-refs.sh ; echo EXIT=$?           → EXIT=0（どの種類もベースラインから増えていない）
```

- **期待を変えたテストは無い**。群の部品のテストは、生の色のクラス名を見ていなかった（`grep -rlE "(bg|text|border)-(slate|gray|…)" --include='*.test.ts*'` を群のディレクトリと `pages/Preset*` に掛けて 0 件）。

### 7.3 E2E（§5）の中身 ＝ `web/e2e/m50-04-input-tag-preset-dark.spec.ts`

判定は `m50-02-combo-dark.spec.ts` を写した。地の相対輝度 < 0.1 ・比 ≥ 4.5 ・塗りは < 0.6。

| テスト | 見る要素（暗い配色） |
|---|---|
| コンボ編集のコントローラの区画（割当あり） | キーボードの状態 ・登録ボタン ・物理入力の告知（`recipe-gamepad-notice`）・読取表示の区画（`recipe-gamepad-readout`）・その見出し「押している入力」 |
| キーボードの登録ダイアログ（未登録） | ダイアログ ・進捗 ・保存（塗り）・中止 ・全消去 |
| タグの選択（コンボ編集） | タグの欄（トリガ）・**選んだタグの見本の地が利用者の色のまま** ・外すボタン ・候補の一覧 ・候補の行（選択中） |
| タグ管理の一覧 | ページの地 ・名前 ・カテゴリ ・カラーコード ・使用数 ・**見本の丸の地が利用者の色のまま** ・新規作成（塗り） |
| プリセット管理 | ページの地 ・組み込みの行 ・複製（塗り）・カスタムの行 ・編集 ・削除 ／ 編集画面の地 ・名前の入力欄 ・元のプリセット ・呼び名の入力欄 |
| 組み込みプリセットの編集画面 | 読み取り専用の告知（`bg-warning-subtle`） |

- **見る要素を中身で絞った**（`E-887`）。`data-testid`、作ったタグの名前（`e2e-m50-04-<時刻>-…`）、表の行は名前で絞り、ラベルは完全一致の文字にした。
- **見ていないもの**：
  - **ゲームパッドの状態（`recipe-gamepad-owner`。`GamepadStatusControl`）・接続の印（`GamepadStatusBadge`）・ゲームパッドの割当ダイアログ（`GamepadCalibrationDialog`）**＝機体が接続されたときだけ描かれる。読取表示 ・告知は、キーボードの割当を仕込めば描かれる（`m21-06` と同じ経路）ので、それで見た。⇒ 機体の側の 3 部品は単体のテストと手動確認で見る。
  - キャラの選択欄（プリセットの編集画面の `CharacterSelector` → 群の外）・共通ヘッダ。
- **作ったものは `afterAll` で消す**（タグ ・コンボ ・カスタムのプリセット。使い捨て DB は spec をまたいで共有される）。
- 既存の spec は明るい配色のまま。

### 7.4 段 (ii)（出力はファイルへ全量）

Phase A の後（`5bdfd14`）に回した。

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
  534 passed (10.6m)
EXIT=0
$ grep -cE "^\s+✘" e2e2.txt
0
```

- Vitest は基準値と同数（足したのは E2E だけ。`theme-color-map.test.ts` ・`theme-recolored-scope.test.ts` はテストの本数を変えていない）。E2E は基準値から +6（本サブの spec）。

常設の検査（`check-artifact-integrity.sh` を 1 本目に、リリース系の 5 本を除く全数。`5bdfd14` ＋ 本報告の初稿）：

```
artifact-integrity EXIT=0 ／ browser-storage-keys EXIT=0 ／ change-number-sync EXIT=0 ／ code-doc-refs EXIT=0 ／
completion-report-md-emphasis EXIT=0 ／ derived-docs EXIT=0 ／ doc-inventory EXIT=0 ／ doc-refs EXIT=0 ／ enum-sync EXIT=0 ／
followup-backlog EXIT=0 ／ go-test-count1 EXIT=0 ／ import-order EXIT=0 ／ instruction-format EXIT=0 ／ md-emphasis EXIT=0 ／
migration-license EXIT=0 ／ playbook-index EXIT=0 ／ progress-log-index EXIT=1 ／ public-snapshot EXIT=0 ／
stop-discipline EXIT=0 ／ third-party-attribution EXIT=0 ／ ui-japanese-literals EXIT=0
```

- `progress-log-index` の赤は、本報告の初稿を作ったため（索引行は Phase D で足す）。足した後の値は §11。

**取り込みの後（`6ab66c8`。レビューの取り込みでソースのコメント ・対応表の鍵の名前 ・E2E を変えたため回し直した）**：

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
  534 passed (10.7m)
EXIT=0
$ grep -cE "^\s+✘" e2e3.txt
0
```

## 8. 開発者の手動確認（§7.1-4）

- **画面写真**：E2E のスタック（ゲートが開いたビルド ・使い捨ての DB）に対し、一時的な spec（`web/e2e/zz-m50-04-shots.spec.ts`。撮った後に消した。`git status --short` は空）で撮った。
  - 撮った画面：コンボ編集のコントローラの区画 ・キーボードの登録ダイアログ ・タグの選択 ・タグ管理 ・タグの編集ダイアログ ・プリセット一覧 ・プリセット編集。
  - 明るい ／ 暗いの両方（1280×900、deviceScaleFactor 2。14 枚）。scratchpad に置いて開発者へ渡した。リポジトリにはコミットしていない。
- **結果**：**2026-11-07 に受領**。

| # | 観点 | 開発者の結果 |
|---|---|---|
| (a) | 明るい配色で、本サブの群の画面の見え方が大きく変わっていない | **問題なし** |
| (b) | 暗い配色で、コントローラの区画 ・タグの選択 ・タグ管理 ・プリセット管理が読める | **問題なし** |
| （任意） | 「レシピキャッシュを再構築」ボタンの hover の差（§3.2 ・レビュー 低-2） | **見ていない**（報告で「作り直す」ボタンと書いたため、開発者がボタンを特定できなかった。画面の文言は「レシピキャッシュを再構築」である。⇒ 未確認として記録する。着手時から同じ形で本サブでは悪化していないため、扱いは低-2 の不採用〔記録〕のまま） |

- **撤退条件 2（明るい配色の見え方が大きく変わった）には当たらなかった。**
- **範囲の確認**（開発者の質問。2026-11-07）：次の 6 つは、どれも本サブの群（`features/gamepad` ・`keyboard` ・`preset` ・`tag` とプリセット管理 ・タグ管理のページ）の外である。`M50-05` の指示書（`docs/instructions/M50-05-recolor-remaining-and-shared.md`）§1.1 が名指ししており、本サブでは触っていない。
  - キャラ選択の欄（`components/SearchableSelect`）
  - インフォメーションマークの中身（`components/InfoMark`）
  - 設定（`features/config`）
  - 他から引っ越し（`pages/IntakeHelperPage`）
  - パスワード入力（`features/auth`）
  - ユーザー選択画面（`features/user`）

## 9. レビューと取り込み（Phase B ・C）

- **レビュー報告書**：`docs/progress/m50-04-review.md`（fresh subagent。往復は初回の 1 回）。
- **指摘**：高 0 ・中 1 ・低 8。
- **採否**：
  - 採用＝中-1（設計伝達レポートの記述）・低-1（`:96` の処遇を §3.2 へ）・低-3（鍵 `#reopenLink` → `#toggle`）・低-5 の一部（組み込みの編集画面に `dark` の確認 ・呼び名の入力欄の変更中の地を測る）・低-6（§3.1 の言い回し）・低-7（§1.1 の採り直し）・低-8（`theme-recolored-scope.test.ts` のコメント）。
  - 不採用（記録）＝低-2（元から hover の差が無い。本サブで悪化していない）・低-4（§4.3 の書き方に従った結果）・低-5 の一部（見本の丸をクラス名で引く）。理由はレビュー報告書の末尾。
- **「高」の不採用は 0 件**。
- **取り込みのコミット**：`6ab66c8`。取り込みの後に段 (ii) を回し直した（§7.4 の取り込み後の行）。

## 10. 後のサブの材料（設計伝達レポート §4 にも書く）

- **群の外の白い部品（本サブの群の画面から見えるもの）**：
  - プリセットの編集画面のキャラの選択（`features/mycombo/components/CharacterSelector` が中で使う `components/SearchableSelect.tsx`。生の色 15 件。`M50-05`。followup `searchable-select-white-on-white-dark`）。
  - `components/InfoMark.tsx`（4 件）。
  - 共通ヘッダ ・`PageTitle` は生の色を持たない。
- **群の残り**は §2 の末尾（今の HEAD で 409 件）。
- **`theme-color-map.test.ts` の下限**は 400（本サブの後で 409）。**`M50-05` の置き換えでまた割れる**。後にマージする側が、マージの後の件数で下げ直す（§4.3）。
- **`hover-same-step` は文字 ・枠にもある**（§3.2。文字 800 → 900 ・枠 300 → 400）。`M50-02` の走査（同じ文字列の中の、修飾の有無だけ違う同じトークン）は、置き換えた**後**に当てれば拾える。本サブはそれで 0 件を確かめた。
- **確認ダイアログの塗りに文字色が無い型**（`AlertDialogAction` に地だけを渡す）は 3 サブ続けて出た（followup `destructive-token-bypassed-in-delete-buttons` の処遇の材料）。
- **修飾に `=` を含む形（`data-[state=checked]:`）**：リポジトリの走査は修飾を外したクラスで照合するので問題は無い。一方、置き換えの道具を書くときは、修飾の正規表現に `=` を入れないと、場所の例外が当たらない。

## 11. 報告を書いた後の検査

本報告 ・レビュー報告書 ・設計伝達レポート ・`progress-log` の索引行を書き終えた後（`e8c47ac` ＋ 索引行 ・本報告の更新）に回した。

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
check-md-emphasis（本報告 ・m50-04-review.md ・設計伝達レポートの 3 本） EXIT=0   # 検出: 0 行
```

- 本節を書いた後にも同じ検査を回し直す（結果が変われば本節を直す）。

## ■ 併せて更新が要るもの

- **CHANGE**：消費なし（指示書ヘッダ「CHANGE なし」。任意の 1 文のたたき台は設計伝達レポート §6）。
- **台帳**：`web/CLAUDE.md` §1 は変えていない（ブラウザストレージのキーの追加 ・変更なし）。
- **マイグレの連番**：消費なし。
- **版を上げた文書**：なし。
- **`progress-log` の索引行**：足した（検査の結果は §11）。
- **設計伝達レポート**：作った（`docs/handover/design-reports/20261106-m50-04-design-exceptions.md`。§2 は 0 件）。
- **`docs-map.md`**：再生成していない（設計卓が行う＝`D-979`）。
- **followup**：`followup-backlog.md` は編集していない（`D-838`）。処遇の材料は設計伝達レポート §4-3。
