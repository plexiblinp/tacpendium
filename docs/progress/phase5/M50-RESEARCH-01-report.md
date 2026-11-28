# M50-RESEARCH-01 調査レポート: ダークモードの前の棚卸し（色の指定の出どころ ・テーマの仕組み ・コントラスト）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M50-RESEARCH-01-color-inventory.md` v1.0.0 |
| 実施日 | 2026-11-02 |
| 実施 | 製造担当 Claude Code（`/rsch M50-01`・自動モード） |
| ブランチ | `claude/m50-01`（基準 commit `15d52a5`） |
| 性質 | read-only。事実の列挙のみ（判断 ・提案を含めない＝指示書 §0.3） |

---

## 0. 要旨

- 色の指定は `web/src` のテスト以外 401 ファイル（ts/tsx 400 ＋ css 1）のうち、トークン経由のクラスが 154 件（27 ファイル。うち 16 ファイルが `components/ui/`）、生の Tailwind の色のクラスが 1,905 件（161 ファイル ・148 種類）。`dark:` の付いたクラスは 0 件。
- 生の色の値（`#hex`）は 33 箇所。うち 17 箇所が書き出しの文書（`features/combo-io/export-layout/`）、12 箇所がタグの色のパレット。SVG ・Canvas ・画像ファイルは `web/src` に 0 件（アイコンは lucide-react で `currentColor`、QR は `qrcode.react` の既定の黒 ・白）。
- テーマの仕組みは部分的にしか無い。`tailwind.config.js` に `darkMode: ["class"]` とトークン（CSS 変数）があり、`index.css` に `.dark` のブロックも書かれている。ただし実際に出力される CSS では `.dark` のブロックが消えている（§2 A-1・§7-1）。テーマの状態 ・`prefers-color-scheme` ・ブラウザストレージのキーは 0 件。`<html>` ・`<body>` には配色のクラスも `color-scheme` も付いていない。
- 書き出し（PDF ・PNG）は画面の CSS に従わない。インラインの `style` に色を自前で持ち、画面外のホストの背景も `#ffffff` に固定している。
- 実画面で `<html>` に `dark` を付けると、測った 7 画面 ・786 要素で色 ・背景 ・枠の色の変化は 0 件だった（§5 D-2）。

---

## 1. 調べ方

### 1.1 基準と環境

- 基準 commit は `15d52a5`（`Merge pull request #410`）。作業ツリーは clean で、調査の後も clean のまま（`git status --short` の出力は空）。
- 走査した範囲は `web/src` 配下の `.ts` ・`.tsx` ・`.css`。除いたのは `*.test.ts` ・`*.test.tsx` と `web/src/test/`。対象は 401 ファイル。
- 画面の確認には次の環境を使った。
  - バックエンドは `go build -o <scratchpad>/run/tacp ./cmd/tacpendium`（埋め込みのスタブ版）で作り、`TACPENDIUM_DB_PATH` ・`TACPENDIUM_CONFIG_PATH` をセッションの scratchpad の使い捨てのファイルに向け、`TACPENDIUM_PORT=47555` で起動した。リポジトリ内のファイルは作っていない。
  - フロントは `cd web && VITE_API_PORT=47555 pnpm exec vite --port 5555 --strictPort`（Vite 6.4.5 の開発サーバ）。
  - ブラウザは環境に入っている Chromium（Playwright）で、ヘッドレス ・1280×900 ・`ja-JP`。
  - 初期化は E2E と同じ `PUT /api/config {}`（`web/e2e/support/setup-link.ts` の `initConfig` と同形）。コンボは `POST /api/combos` で仮登録を 1 件作った（ryu ・memo `contrast-probe` ・ステップ 1 本）。
- Tailwind が実際に出す CSS は `cd web && pnpm exec tailwindcss -i src/index.css`（標準出力のみ ・ファイルは書かない）で確かめた。

### 1.2 数え方（B-7）

数えるためのスクリプトは scratchpad に置いた（リポジトリには入れていない）。正規表現は次のとおり。

- 生の色のクラス：

  ```
  (?<![\w\-/])((?:[a-z0-9\-\[\]\.&_>=\"'()]+:)*)
  (bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|fill|stroke|from|via|to|outline|divide|placeholder|accent|caret|decoration|shadow)
  -(?:(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(50|100|…|950)|(white|black))(?:/\d+)?(?![\w\-])
  ```

- トークン経由のクラス：先頭の接頭辞と変種（`hover:` 等）は上と同じで、色の名前の部分を `background|foreground|primary(-foreground)?|secondary(-foreground)?|destructive(-foreground)?|muted(-foreground)?|accent(-foreground)?|popover(-foreground)?|card(-foreground)?|border|input|ring` にしたもの。
- 生の値：`#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(`。任意値のクラス：`(bg|text|border|fill|stroke|ring|from|to|via|shadow)-\[(#|rgb|hsl|oklch|color:|var\()…\]`。
- 走査の接頭辞は `bg-` ・`text-` ・`border-`（`-t/-r/-b/-l/-x/-y/-s/-e` を含む）・`ring-` ・`ring-offset-` ・`fill-` ・`stroke-` ・`from-` ・`via-` ・`to-` ・`outline-` ・`divide-` ・`placeholder-` ・`accent-` ・`caret-` ・`decoration-` ・`shadow-` の 17 形で引いた（playbook §4.78）。当たったのは `text-` 1,000 ・`bg-` 553 ・`border-` 342 ・`ring-` 7 ・`divide-` 3 で、残りの 12 形は 0 件。
- 行頭が `//` ・`*` ・`/*` ・`{/*` の行はコメントとして本数から除いた。除いたのは生の色の 2 件で、トークンは 0 件。
- 補助として次の grep も打った（逐語）：
  - `grep -rnE '(bg|text|border|ring|fill|stroke)-\$\{' web/src`：テンプレート文字列で組み立てる色のクラス。0 件。
  - `grep -rnE "style=\{\{[^}]*(color|background|border)" web/src`：インラインの style の色（§3 B-3）。
  - `grep -rlE "<svg|<path|<circle|<rect" web/src`：0 件。`grep -rnE "getContext\(|<canvas|fillStyle|strokeStyle" web/src`：0 件。
  - `grep -rn "prefers-color-scheme\|matchMedia\|color-scheme\|colorScheme\|classList" web/src`：§2 A-2。
- 限界：
  - 静的な走査なので、実行時に組み立てるクラス名は拾えない（テンプレート文字列の形は上のとおり 0 件）。
  - `cn()` ・三項演算子の両方の枝にあるクラスは、どちらも 1 件として数えた。描画される回数ではなく、ソースに書かれた回数である。

---

## 2. A テーマの仕組み

### A-1 Tailwind の設定 ・トークンの定義

| 項目 | 事実 |
|---|---|
| Tailwind の版 | `tailwindcss` `^3.4.19`（`web/package.json:61`） |
| `darkMode` | `["class"]`（`web/tailwind.config.js:5`） |
| `theme.extend.colors` | `border` ・`input` ・`ring` ・`background` ・`foreground` ・`primary` ・`secondary` ・`destructive` ・`muted` ・`accent` ・`popover` ・`card`（後ろの 8 つは `DEFAULT` ／ `foreground` の組）を、すべて `hsl(var(--…))` で参照している（`tailwind.config.js:9-45`） |
| shadcn/ui の設定 | `web/components.json` で `"cssVariables": true` ・`"baseColor": "slate"` ・`"style": "default"` |
| `:root` のブロック | `web/src/index.css:6-27`。19 個の色の変数と `--radius` |
| `.dark` のブロック | `web/src/index.css:29-49`。19 個の色の変数（`--radius` 以外はすべて） |
| 出力される CSS の `.dark` | 0 件。`pnpm exec tailwindcss -i src/index.css` の出力（75,926 バイト）で `\.dark` は 0 件、`--destructive:` は 1 件（`:root` 側だけ）。Vite の開発サーバが返す `/src/index.css` でも `--destructive` は 1 件。実画面の `getComputedStyle(document.documentElement).getPropertyValue('--background')` は、`dark` を付ける前も後も `0 0% 100%` だった |
| `body` ・`*` の基底のスタイル | `index.css` には無い。shadcn/ui の既定のテンプレートにある `* { @apply border-border }` ・`body { @apply bg-background text-foreground }` にあたる記述は 0 件。出力される CSS の preflight は `border-color: #e5e7eb;`（127 行目） |
| `tailwind.config.js` の `content` | `["./index.html", "./src/**/*.{ts,tsx,html}"]` |

`.dark` が消える件は §7-1 に書いた。

### A-2 テーマ ・配色に関わる既存のコード

| 探したもの | 結果 |
|---|---|
| `prefers-color-scheme` | 0 件 |
| `matchMedia` | 2 フックだけ（`web/src/hooks/useIsMobile.ts` ・`web/src/hooks/usePrefersReducedMotion.ts`）。どちらも配色とは関係ない |
| テーマの状態（`theme` ・`Theme` ・`ThemeProvider` ・`next-themes` 等） | 0 件。唯一の `theme` は `web/src/components/ui/sonner.tsx:15` の `theme="light"`（Sonner に明るい色を固定で渡している） |
| `document.documentElement` への書き込み | `web/src/lib/language.ts:77` の `lang` だけ。`classList` の操作は 0 件 |
| ブラウザストレージのキー | `web/CLAUDE.md` §1 の台帳の 14 行（#1〜#14）に配色 ・テーマのキーは無い。コードにも 0 件 |
| `"dark"` という文字列 | `web/src` ・`web/index.html` のどちらにも 0 件 |

### A-3 `index.html` ・`<html>` ・`<body>`

- `web/index.html` は `<html lang="ja">` と `<body>` だけで、`class` ・`style` ・`<meta name="color-scheme">` は無い。
- `color-scheme`（CSS ・メタ）は `web/src` に 0 件。
- 実画面の計算値は、10 画面すべてで `html` の背景が `rgba(0, 0, 0, 0)`、`body` の背景が `rgba(0, 0, 0, 0)`、`body` の文字色が `rgb(0, 0, 0)` だった。白はブラウザの既定のキャンバス色から来ている。

---

## 3. B 色の指定の出どころ

### B-6 画面ごとのまとめ（先に置く）

#### B-6a ページごと（そのページから import で届くファイルの合計）

各ページのファイルから、`@/` と相対パスの import をたどって届く範囲（テストを除く）の件数を足した。共通の部品は、それを使うページそれぞれに数えている。そのため列を縦に足しても総数（1,905）にはならない。

| ページ | 生の色 | トークン | うちページのファイル自身の生の色 | 生の色を持つファイル数 | 届くファイル数 |
|---|---:|---:|---:|---:|---:|
| `ComboEditorPage.tsx` | 537 | 95 | 2 | 55 | 185 |
| `ComboDetailPage.tsx` | 358 | 57 | 28 | 26 | 97 |
| `SetupEditorPage.tsx` | 355 | 77 | 20 | 34 | 134 |
| `ComboListPage.tsx` | 258 | 84 | 44 | 26 | 123 |
| `MyComboPageRoute.tsx` | 188 | 92 | 0 | 20 | 108 |
| `SettingsPage.tsx` | 155 | 62 | 4 | 24 | 82 |
| `PunishSearchPage.tsx` | 127 | 22 | 11 | 9 | 62 |
| `PunishListPage.tsx` | 114 | 22 | 9 | 10 | 64 |
| `ComparePage.tsx` | 112 | 25 | 15 | 12 | 66 |
| `TrashComboDetailPage.tsx` | 110 | 39 | 29 | 10 | 56 |
| `GameUpdateCombosPage.tsx` | 106 | 57 | 16 | 12 | 60 |
| `WizardPage.tsx` | 105 | 41 | 3 | 15 | 50 |
| `TrashPage.tsx` | 85 | 55 | 9 | 14 | 77 |
| `PresetEditPage.tsx` | 81 | 14 | 33 | 7 | 38 |
| `IntakeHelperPage.tsx` | 79 | 48 | 45 | 6 | 60 |
| `PresetListPage.tsx` | 72 | 32 | 9 | 11 | 38 |
| `HomePage.tsx` | 66 | 0 | 29 | 6 | 27 |
| `TagManagementPageRoute.tsx` | 58 | 51 | 2 | 12 | 36 |
| `ComboImportPage.tsx` | 49 | 53 | 29 | 6 | 40 |
| `MovesEditGridPage.tsx` | 35 | 65 | 0 | 6 | 37 |
| `HealthCheckPage.tsx` | 5 | 0 | 5 | 1 | 3 |

- ページは 21 個（`web/src/pages/` のテスト以外の `.tsx`）。
- ヘッダ（`Header.tsx` 12 件）は各ページが描画する。フッタ（`Footer.tsx` 6 件）とトーストは `App.tsx` が全画面に出す。`App.tsx` から届く範囲の合計は 1,899 件。

#### B-6b 部品 ・機能ごと（ソースのある場所で分けた。重複なし）

`pages/` はファイルごと、`features/` は機能のディレクトリごと、`components/` はファイルごとに数えた。

| 単位 | 生の色 | トークン |
|---|---:|---:|
| `features/combo` | 543 | 18 |
| `features/punish` | 148 | 0 |
| `features/setplay` | 126 | 0 |
| `features/setup` | 121 | 0 |
| `features/gamepad` | 92 | 0 |
| `features/wizard` | 72 | 0 |
| `features/keyboard` | 62 | 0 |
| `features/config` | 61 | 0 |
| `features/preset` | 56 | 0 |
| `features/mycombo` | 55 | 0 |
| `features/tag` | 51 | 1 |
| `pages/IntakeHelperPage.tsx` | 45 | 0 |
| `pages/ComboListPage.tsx` | 44 | 0 |
| `pages/PresetEditPage.tsx` | 33 | 0 |
| `features/auth` | 30 | 0 |
| `pages/ComboImportPage.tsx` | 29 | 0 |
| `pages/HomePage.tsx` | 29 | 0 |
| `pages/TrashComboDetailPage.tsx` | 29 | 0 |
| `pages/ComboDetailPage.tsx` | 28 | 0 |
| `features/app-update` | 23 | 0 |
| `pages/SetupEditorPage.tsx` | 20 | 0 |
| `features/game-update` | 16 | 0 |
| `pages/GameUpdateCombosPage.tsx` | 16 | 0 |
| `components/SearchableSelect.tsx` | 15 | 0 |
| `pages/ComparePage.tsx` | 15 | 0 |
| `features/backup` | 12 | 4 |
| `components/Header.tsx` | 12 | 0 |
| `features/data-migration` | 11 | 0 |
| `pages/PunishSearchPage.tsx` | 11 | 0 |
| `components/ConflictDialog.tsx` | 10 | 0 |
| `features/user` | 10 | 0 |
| `pages/PresetListPage.tsx` | 9 | 0 |
| `pages/PunishListPage.tsx` | 9 | 0 |
| `pages/TrashPage.tsx` | 9 | 0 |
| `components/Footer.tsx` | 6 | 0 |
| `features/combo-io` | 6 | 0 |
| `features/onboarding` | 6 | 0 |
| `components/PreSaveDuplicateDialog.tsx` | 5 | 2 |
| `pages/HealthCheckPage.tsx` | 5 | 0 |
| `components/FieldRequirementBadge.tsx` | 4 | 0 |
| `components/InfoMark.tsx` | 4 | 0 |
| `pages/SettingsPage.tsx` | 4 | 0 |
| `pages/WizardPage.tsx` | 3 | 0 |
| `pages/ComboEditorPage.tsx` | 2 | 0 |
| `pages/TagManagementPageRoute.tsx` | 2 | 0 |
| `components/ui/dialog.tsx` | 1 | 6 |
| `components/ui/sheet.tsx` | 1 | 6 |
| `features/moves` | 1 | 5 |
| `components/ui/alert-dialog.tsx` | 1 | 2 |
| `App.tsx` | 1 | 0 |
| `features/navigation-guard` | 1 | 0 |
| `components/ui/button.tsx` | 0 | 18 |
| `components/ui/dropdown-menu.tsx` | 0 | 13 |
| `components/ui/badge.tsx` | 0 | 11 |
| `components/ui/select.tsx` | 0 | 10 |
| `components/ui/sonner.tsx` | 0 | 8 |
| `components/ui/tabs.tsx` | 0 | 8 |
| `components/ui/input.tsx` | 0 | 6 |
| `components/ui/checkbox.tsx` | 0 | 5 |
| `components/ui/switch.tsx` | 0 | 5 |
| `components/ui/table.tsx` | 0 | 5 |
| `components/ui/textarea.tsx` | 0 | 5 |
| `components/ui/radio-group.tsx` | 0 | 4 |
| `components/ui/card.tsx` | 0 | 3 |
| `components/ui/form.tsx` | 0 | 3 |
| `components/ui/popover.tsx` | 0 | 2 |
| `components/ui/tooltip.tsx` | 0 | 2 |
| `pages/MovesEditGridPage.tsx` | 0 | 2 |

生の色が多いファイルの上位 10 件：`features/setplay/components/SetplaySuggestionSection.tsx` 113 ・`features/punish/components/PunishTree.tsx` 77 ・`features/keyboard/components/KeyboardBindingDialog.tsx` 53 ・`features/gamepad/components/GamepadCalibrationDialog.tsx` 46 ・`features/punish/components/PunishList.tsx` 46 ・`pages/IntakeHelperPage.tsx` 45 ・`pages/ComboListPage.tsx` 44 ・`features/combo/components/ComboListFilters.tsx` 39 ・`features/mycombo/components/MyComboPage.tsx` 39 ・`features/combo/components/ComboDetailMetadata.tsx` 36。

### B-1 トークン経由の色

- 154 件（27 ファイル）。コメントの中には 0 件。
- そのうち 16 ファイル（120 件）が `components/ui/`。`components/ui/` の外は 11 ファイル（34 件）。
- 生の色を持たず、トークンだけを持つファイルは 17、両方を持つファイルは 10。
- クラスごとの件数：

| クラス | 件数 | クラス | 件数 |
|---|---:|---|---:|
| `text-muted-foreground` | 26 | `text-secondary-foreground` | 2 |
| `ring-ring` | 15 | `bg-secondary/80` | 2 |
| `bg-background` | 13 | `bg-destructive` | 2 |
| `ring-offset-background` | 11 | `text-destructive-foreground` | 2 |
| `bg-accent` | 11 | `text-primary` | 2 |
| `bg-primary` | 8 | `border-primary` | 2 |
| `text-primary-foreground` | 7 | `text-destructive` | 2 |
| `text-foreground` | 7 | `bg-muted/50` | 2 |
| `border-input` | 7 | `bg-primary/80` ・`bg-destructive/80` ・`bg-primary/90` ・`bg-destructive/90` | 各 1 |
| `text-accent-foreground` | 6 | `bg-card` ・`text-card-foreground` | 各 1 |
| `bg-popover` ・`text-popover-foreground` | 各 5 | `border-border` | 1 |
| `bg-muted` | 5 | `bg-input` ・`bg-muted/30` | 各 1 |
| `bg-secondary` | 3 | | |

- 色を指定しない `border` ・`border-t` などの線の太さのクラスは、コメント以外の行で 335 件ある（近似の数え方）。これらの線の色は、§2 A-1 のとおり preflight の `#e5e7eb` になる。トークンの `--border` は使われない。

### B-2 生の色のクラス

- 1,905 件（161 ファイル ・148 種類）。コメントの中の 2 件は除いた。
- 色の名前ごと：slate 569 ・gray 474 ・blue 231 ・red 181 ・white 167 ・amber 128 ・emerald 38 ・yellow 36 ・purple 18 ・sky 15 ・green 15 ・rose 14 ・black 6 ・indigo 6 ・cyan 4 ・violet 3。
- 接頭辞ごと：`text-` 1,000 ・`bg-` 553 ・`border-` 342 ・`ring-` 7 ・`divide-` 3。
- 変種（`hover:` 等）ごと：なし 1,669 ・`hover:` 204 ・`disabled:` 12 ・`focus-within:` 8 ・`data-[state=active]:` 9 ・`data-[state=checked]:` 2 ・`focus-visible:` 1。
- `dark:` の付いたクラスは 0 件。`dark:` という文字列も 0 件。
- 多いクラスの上位 20 件：`text-slate-500` 136 ・`text-gray-500` 114 ・`bg-white` 104 ・`text-gray-600` 77 ・`border-gray-300` 76 ・`text-slate-600` 69 ・`border-slate-200` 67 ・`text-white` 60 ・`text-slate-700` 59 ・`border-slate-300` 58 ・`text-blue-600` 52 ・`text-red-600` 52 ・`bg-gray-50` 50 ・`text-slate-400` 50 ・`bg-blue-600` 48 ・`bg-slate-50` 48 ・`text-gray-700` 40 ・`bg-blue-700` 37 ・`bg-blue-50` 31 ・`bg-red-50` 30。
- `components/ui/` の中の生の色は 3 件で、どれも `bg-black/80`（`dialog.tsx` ・`sheet.tsx` ・`alert-dialog.tsx` のオーバーレイ）。

### B-3 生の色の値

`#hex` ・`rgb(` ・`hsl(` ・`oklch(` は 33 箇所。そのうち 1 箇所はコメントの中。任意値のクラス（`bg-[#…]` 等）は 0 件。

| 場所 | 件数 | 中身 |
|---|---:|---|
| `features/combo-io/export-layout/ComboExportDocument.tsx` | 17 | 書き出しの文書の背景 ・文字 ・枠の色（`#ffffff` ・`#1b1f24` ・`#f5f7f9` ・`#5b6470` ・`#e3e6ea` ・`#eef3fb` ・`#1b3a6b` ・`#d3deef` ・`#8a5b00` ・`#fff7e6` ・`#f0d9a8`）。`React.CSSProperties` の定数（59〜114 行）とインラインの `style`（164 ・173 ・263 行） |
| `features/combo-io/export-image/capture.ts:29` | 1 | `backgroundColor: options.backgroundColor ?? "#ffffff"` |
| `features/combo-io/export-image/render-and-capture.tsx:46` | 1 | 画面外のホストの `host.style.background = "#ffffff"` |
| `features/combo-io/export-image/types.ts:31` | 1 | コメント（既定 `"#ffffff"` の説明） |
| `features/tag/constants/tagColorPalette.ts:12-21,29` | 11 | タグの色のパレット 10 色と、色が未設定のときの `#9CA3AF` |
| `features/tag/components/TagBadgeList.tsx:16` | 2 | タグの背景の明るさで文字色を `#1F2937` か `#FFFFFF` に切り替える |
| `features/tag/components/TagFormDialog.tsx:110` | 1 | 入力欄の `placeholder="#10B981"` |

インラインの `style` で色を決めている箇所は 7 つ（逐語の grep は §1.2）。

- 書き出しの文書の 3 箇所。
- `features/tag/components/TagBadgeList.tsx:61`（`backgroundColor: bg, color: textColor(bg)`）。
- `TagListTable.tsx:92` ・`TagColorPalette.tsx:37` ・`TagSelector.tsx:147` ・`TagFormDialog.tsx:116`（タグの色の見本）。
- `components/SearchableSelect.tsx:272`（`option.colorDot`。`ComboListFilters.tsx:195` がタグの色を渡す）。

タグの色は利用者が DB に保存する値（`#RRGGBB`）で、画面の配色とは別に決まる。

### B-4 SVG ・Canvas ・画像

| 種類 | 事実 |
|---|---|
| 手書きの SVG（`<svg>` ・`<path>` 等） | `web/src` に 0 件 |
| Canvas（`getContext` ・`<canvas>` ・`fillStyle`） | 0 件 |
| 画像ファイル | `web/public/` は空。`web/src` から画像を import している箇所は 0 件 |
| アイコン | lucide-react（テスト以外の 32 ファイルが import）。既定の属性は `stroke: "currentColor"`（`node_modules/lucide-react/dist/esm/defaultAttributes.js:14`）なので、文字色に従う。色はクラス（例 `text-red-600`）で付けている |
| QR コード | `features/config/QRCodeModal.tsx:52` の `<QRCodeSVG value={url} size={200} />`。色の props は渡していないので、`qrcode.react` 4.2.0 の既定 `DEFAULT_FGCOLOR = "#000000"` ・`DEFAULT_BGCOLOR = "#FFFFFF"` になる |
| 仮想コントローラ | SVG ・画像を使わず、div ・button と Tailwind のクラスで描いている（`features/combo/components/VirtualController/` の 7 ファイル。生の色 48 件 ・トークン 0 件。うち `ControllerButton.tsx` が 28 件） |

### B-5 書き出しの文書（PDF ・画像）

- 流れは次のとおり（`features/combo-io/export-image/render-and-capture.tsx` 冒頭のコメントと実装）。
  1. `ComboExportDocument` を画面外（`position:fixed; left:-100000px`）のホストへ描く。ホストは `document.body` に足される。
  2. html-to-image でラスタにする。
  3. PDF の場合は pdf-lib へ埋め込む。
- `ComboExportDocument.tsx` に `className` は 0 件で、色はすべてインラインの `style`（B-3 の 17 箇所）。ルートの要素は `background: "#ffffff"` ・`color: "#1b1f24"` を持つ。
- ホストの背景も `#ffffff` に固定（`render-and-capture.tsx:46`）。キャプチャの既定の背景も `#ffffff`（`capture.ts:29`）。
- 事実としてまとめると、書き出しは画面の CSS のクラスにもトークンにも従わず、色を自前で持つ。ホストは `<html>` の子孫に描かれるので、`<html>` に付いたクラスによって継承される値（`color` 等）は届きうる。ただしルートの要素が `color` と `background` を自前で指定している。

---

## 4. C 色に意味を持たせている箇所

### C-1 状態を色で伝えている箇所

意味を持ちうる色（red ・amber ・yellow ・green ・emerald ・rose ・orange ・purple ・sky ・indigo ・cyan ・violet）は 93 ファイルに出てくる。下の表は、指示書が挙げた分類と、走査で見つかった代表を、ソースを読んで並べたもの。93 ファイルのすべての行を分類し終えたわけではない（残りは表の後に書いた）。

| 意味 | 場所 | 色 | 色以外の手がかり |
|---|---|---|---|
| バリデーションのエラー ／ 警告 | `features/combo/components/ValidationDisplay.tsx:33-58` | エラー＝red（枠 ・背景 ・文字）、警告＝yellow | ある。アイコン（`AlertCircle` ／ `AlertTriangle`）・コードのバッジ ・文 |
| 仮登録 ／ 本登録 | `ComboCard.tsx:211-217` ・`ComboTableRow.tsx:236-240` ・`ComboDetailHeader.tsx` | 仮登録＝amber、本登録＝emerald | ある。バッジの文字（`comboList.draftBadge` ／ `officialBadge`） |
| マイコンボの状態（使用中 ・練習中 ・頻度低下） | `features/mycombo/components/MyComboStatusTabs.tsx:27-32` | 使用中＝emerald、練習中＝blue、頻度低下＝slate 系 | ある。タブの文字 |
| 強度（弱 ・中 ・強 ・OD） | `VirtualController/ControllerButton.tsx:25-30` | 弱＝cyan、中＝yellow、強＝red、OD＝gray | ある。ボタンの文字と副ラベル（`DES-005` の行 2730 ・2792 が「強度色」と副ラベルを並べて定めている） |
| 確定反撃の帰属（相手の技 ／ 自分の始動技） | `features/punish/components/PunishAttributionBadge.tsx:30-38` | 相手＝rose、自分＝sky | ある。バッジの文字（定数のラベル） |
| 確定反撃のレーンの印 | `PunishTree.tsx:84`（「今登録しました」）・`PunishList.tsx:381` ・`PunishTree.tsx:531`（「コンボ N件」）・`PunishList.tsx:242` ・`PunishTree.tsx:439`（materialize の生成元） | amber ／ indigo ／ purple | ある。どれもバッジの文字 |
| 確定反撃の手動確認のトグル | `PunishTree.tsx:115-124` | 押下中＝green（または gray）で塗る、押していない＝枠線だけ | 塗りと枠の違い。トグル自身のラベル（文字）もある |
| セットプレイの結果（OK ／ NG） | `features/setup/components/SetupResultGrid.tsx:56-75` | OK＝emerald、NG＝red | ある。アイコン（`Check` ／ `X`）と `aria-label` |
| 比較表の取得失敗 ・一致の印 | `CompareTable.tsx:56`（✓ に emerald）・`:193`（取得失敗のセルを red-500 の文字で） | emerald ／ red | ある。記号 ✓ ・文 |
| 成功 ／ 失敗の通知（保存 ・バックアップ ・選択モード） | `SettingsSectionData.tsx:178-227` ・`MyComboPage.tsx:386-389` ・`ComboListPage.tsx:339-342` | 成功＝green、失敗＝red | ある。文。`role="status"` ／ `role="alert"` も付いている |
| 必須 ／ 任意 | `components/FieldRequirementBadge.tsx:23-24` | 必須＝rose、任意＝gray | ある。バッジの文字 |
| 技の変更中の行 | `StepRow.tsx:98`（行は amber の枠 ・背景 ・`ring-2`）・`:233`（ボタンは amber で塗る） | amber | 行そのものは色とリングだけ。ただしボタンに `aria-pressed`、入力欄の上に `StepReplaceBanner`（文字「N 番目の技を変更中」）が出る |
| LAN 共有の警告 | `features/wizard/Step05Network.tsx:67-71` ・`features/config/LanModeConfirmDialog.tsx:63,100` | yellow（`text-yellow-700` ・`bg-yellow-50`） | ある。見出しの文 ・`role="alert"` |
| 削除の操作 | 確認ダイアログの実行ボタン 7 箇所が `bg-red-600 hover:bg-red-700`（§6 E-1）、題が `text-red-700` | red | ある。ボタンの文字「削除」 |
| 物理コントローラの接続の状態 | `features/gamepad/components/GamepadStatusBadge.tsx:53-87` | emerald ／ red ／ gray ／ amber | ある。状態の文 |
| タグのカテゴリ ・色 | タグの色は利用者が選ぶ hex（B-3）。カテゴリを色で塗り分けるコードは 0 件 | 利用者の値 | タグの名前（文字）がある |
| ヒット種別 | `ComboTableRow.tsx:199-207` などで文字のラベル（`HIT_TYPE_LABEL_KEYS`）を出すだけ。ヒット種別を色で塗り分けるコードは 0 件 | ― | ― |

ほかに意味を持ちうる色を使っているファイル（分類していない残り）：

- 告知 ・バナー：`GameUpdateBanner` ・`DataMigrationBanner` ・`AppUpdateBanner` ・`GamepadInputNotice` ・`SetplayLimitationNotice` ・`SetplaySuggestionSection` ・`ExportDialog` ・`TrashSetupListRow` ・`TagListTable`。
- 入力のエラーの文：auth の各フォーム ・`TagFormDialog` ・`SetupInputRow` ・`RecipeBuilder` ・`ModifiersEditor` 等。
- 編集のタブ ・欄の強調：`EditorTabNav` ・`ComboEditorBasicFields` の sky、`ComboEditorCharacterField` ・`PromoteToFinalButton` の emerald、`ComboListFilters` の violet。

### C-2 `DES-005` が色を指定している行と実装

`grep -nE '色|赤|警告|ダーク|dark|テーマ' docs/design/05-screen-design.md` を打った（全 3,229 行。結果の一部は 300 字で切って読んだ）。

| `DES-005` の行 | 記述（要約） | 実装 |
|---|---|---|
| 18 ・3220（§8） | 本書は色を含まない。「具体的なビジュアルデザイン、色、フォント、余白」は実装時に決める | ― |
| 334（§5.x Step 5 の要件 4） | 視覚的な強さをふつうのヒントと同じにしない。設定画面は見出しを警告色で出している | ウィザードの警告の枠は `text-yellow-700` ・`bg-yellow-50` ・`border-yellow-300`（`Step05Network.tsx:67-71`。コメントの 48 行に「text-yellow-700 で出しており、同じ強さに揃える」とある）。設定の確認ダイアログの題は `text-yellow-700`（`LanModeConfirmDialog.tsx:63,100`） |
| 868（始動位置 ・運び量の入力方式） | 方式ボタンは丸ピルで、選択色は `slate-700`。値のボタンは角丸長方形で `blue-600` | `OptionButtonGroup.tsx:236` に `border-slate-700 bg-slate-700 font-semibold text-white` がある |
| 2730 ・2792（仮想コントローラ） | 強度色は維持する（弱＝水色 ／ 中＝黄 ／ 強＝赤 ／ OD＝灰） | `ControllerButton.tsx:25-30` が cyan ／ yellow ／ red ／ gray |
| 2134 ・2338（技名に添えるプリセットの表記） | 「小さく灰色で添える」 | 灰色のクラスで書かれている（行は特定していない） |
| 2537 | 見た目の区別（区切り線 ・淡色化）は設けない | 色を足さないという定め |

- 「ダーク」「dark」「テーマ」は 0 件。
- 「赤」は 2730 ・2792 行の強度色の中だけ。
- 「警告」の多くは警告の表示（バリデーションの警告 ・ダイアログ）の機能の記述で、色を指定していない。

---

## 5. D コントラストの事実

### D-1 今の明るい配色で AA を下回る組み合わせ

- 道具：Playwright（Chromium）で各画面を開き、ページの中で次のスクリプトを走らせた。
  - 自分の直下に文字を持ち、見えている要素ごとに、計算された `color` と実効の背景色を取る。
  - 背景色は、祖先をたどって半透明の層を重ねたもの。不透明な背景が無ければ白とした。
  - WCAG 2.x の相対輝度でコントラスト比を出した。
  - 基準は 4.5:1。大きい文字（24px 以上、または 18.66px 以上かつ太さ 700 以上）は 3:1。
  - `opacity` が 1 未満の要素と、disabled の要素は別に数えた。
- 限界：
  - 背景画像 ・グラデーション ・`box-shadow`、ホバー ・フォーカスの状態は見ていない。
  - 開いたままのダイアログ、トースト、データの多い状態（コンボ 1 件だけ）も見ていない。
  - 幅 1280px なので、`/`（ホーム）は `/combos` へ飛んだ（`App.tsx` の 640px 以上の転送）。

| 画面（URL） | 文字のある要素 | AA 未満（disabled ・半透明を除く） | 組み合わせ（比 ・文字色 ／ 背景 ・例） |
|---|---:|---:|---|
| コンボ一覧 `/combos` | 64 | 6 | 2.56 ・`text-slate-400` ／ 白 ×3（例「一覧の絞り込みと、新規登録の対象を兼ねます」）／ 3.86 ・`text-slate-500` ／ `bg-slate-200`（キャラの頭文字の丸）／ 2.45 ・`text-slate-400` ／ `bg-slate-50`（「絞り込みなし」）／ 1.48 ・`text-slate-300` ／ 白（✎） |
| 新規登録 `/combos/new` | 123 | 1 | 2.54 ・`text-gray-400` ／ 白（「タグを選択、または、新規登録」） |
| 編集 `/combos/1/edit` | 126 | 1 | 同上 |
| 詳細 `/combos/1` | 76 | 5 | 2.56 ・`text-slate-400` ／ 白 ×3（例 memo の 1 行）／ 3.86 ・頭文字の丸 ／ 1.48 ・✎ |
| 確定反撃の検索 `/punish/search` | 25 | 2 | 2.56 ・`text-slate-400` ／ 白（「相手キャラを選択」）／ 4.34 ・`rgb(100,116,139)` ／ `rgb(241,245,249)`（選ばれていないタブ「ガード」） |
| 確定反撃の一覧 `/punish/list` | 24 | 3 | 4.34 ・選ばれていないタブ ×2（例「隠したもの管理」）／ 2.56 ・`text-slate-400` ／ 白（「すべての相手」） |
| 設定 `/settings` | 49 | 0 | ― |
| マイコンボ `/mycombo` | 26 | 4（disabled ・半透明を含めると 5） | 3.52 ・`rgb(59,130,246)`（`text-blue-500`）／ `rgb(248,250,252)` ×2（選ばれていないタブ「練習中」）／ 2.45 ・`rgb(148,163,184)` ／ `rgb(248,250,252)` ×2（選ばれていないタブ「頻度低下」） |
| タグ管理 `/tags/manage` | 31 | 0 | ― |

- 4.34 の組み合わせ（`rgb(100,116,139)` ／ `rgb(241,245,249)`）は、`components/ui/tabs.tsx` のトークン（`text-muted-foreground` ／ `bg-muted`）から来る値と一致する。
- 色の名前と RGB の対応は Tailwind v3 の既定パレットによる。`rgb(148,163,184)`＝slate-400、`rgb(203,213,225)`＝slate-300、`rgb(156,163,175)`＝gray-400、`rgb(100,116,139)`＝slate-500。

### D-2 `<html>` に `dark` を付けたとき

- 手順：§1.1 の環境で、各画面を開いたあと `document.documentElement.classList.add('dark')` を実行した。その前と後で、見えているすべての要素の `color` ・`backgroundColor` ・`borderTopColor` を比べた。
- 結果：

| 画面 | 見えている要素 | 変わった要素 | `--background` の前 → 後 |
|---|---:|---:|---|
| `/combos` | 142 | 0 | `0 0% 100%` → `0 0% 100%` |
| `/combos/new` | 241 | 0 | 同上 |
| `/combos/1` | 131 | 0 | 同上 |
| `/punish/search` | 45 | 0 | 同上 |
| `/settings` | 91 | 0 | 同上 |
| `/mycombo` | 52 | 0 | 同上 |
| `/tags/manage` | 64 | 0 | 同上 |

- 変わった画面 ・部品：なし。トークンを使う部品（ボタン ・タブ ・入力欄 ・セレクト等）も変わらない。原因は §2 A-1 のとおり、配信される CSS に `.dark` のブロックが無いこと。
- 変わらなかった画面 ・部品：上の 7 画面のすべての要素（786 要素）。
- 仮の話として、`.dark` のブロックが出力されたとしても変わりうるのはトークン経由の 154 件に限られる。生の色のクラス 1,905 件 ・書き出し ・`sonner.tsx` の `theme="light"` ・QR の既定色は、クラス `dark` を見ない。これはソースから読んだ事実で、画面では確かめていない（確かめるには CSS が出力される状態が要る）。

---

## 6. E 既存の行との対応

### `destructive-token-bypassed-in-delete-buttons`（`followup-backlog.md:1594`）

| 行の記述 | 今の HEAD |
|---|---|
| 削除ボタンが `bg-red-600` ／ `text-red-700` を使う。2 箇所で複製されている：`DeleteComboConfirm.tsx:30` `:37` ／ `PresetDeleteConfirmDialog.tsx:63` | `DeleteComboConfirm.tsx:30`（題 `text-red-700`）・`:37`（`bg-red-600 hover:bg-red-700`）は合っている。`PresetDeleteConfirmDialog.tsx` の該当は 72 行で、63 行は別の行（行番号がずれている） |
| 同じイディオム（`AlertDialogAction` に `className="bg-red-600 hover:bg-red-700"`） | 7 箇所ある：`DeleteComboConfirm.tsx:37` ・`PermanentDeleteConfirm.tsx:41` ・`PresetDeleteConfirmDialog.tsx:72` ・`TagDeleteConfirmDialog.tsx:59` ・`SetupAccordionItem.tsx:246` ・`:266` ・`TrashSetupDeleteConfirm.tsx:38`（`text-white` 付き）。`bg-red-600` は ほかに `TrashBulkActions.tsx:246` ・`ComboEditor.tsx:1297`（件数のバッジ）・`SetupAccordionItem.tsx:184` ・`RestoreBackupDialog.tsx:234` にあり、全部で 11 箇所 |
| トークンは `button.tsx:13` に定義済み | 合っている（`button.tsx:13-14`） |
| `--destructive` は `index.css:21` で `0 84.2% 60.2%` | 合っている |
| `.dark` のブロックは既に在り（`index.css:29`）、`--destructive` のダーク値も定義済み（`:44` ＝`0 62.8% 30.6%`）。トークン側は追随の準備ができている | ソースの行番号と値は合っている。ただし出力される CSS には `.dark` のブロックが無い（§2 A-1）ため、そのままではトークン側も追随しない |
| `variant="destructive"` の使用 | `Badge` の 4 箇所だけ（`ValidationDisplay.tsx:40` ・`IntakeHelperPage.tsx:452` ・`ComboImportPage.tsx:394` ・`:466`）。`Button` ・`AlertDialogAction` での使用は 0 件 |

### `screen-req-12-dark-mode`（`followup-backlog.md:2762`）

記述は「12. ダークモード実装」で、状態は「未着手・未照合【2026-11-02 割付＝M50…】」。HEAD に実装は無く、記述と食い違うところは無い。

### `cosmetic-minor-cleanups-20260908`（`followup-backlog.md:1597`。配色に触れる部分）

`alert-dialog.tsx:22` の `bg-black/80  data-[state=open]`（二重スペース）は今もある。対照の `dialog.tsx:23` は 1 個で、記述と合っている。

followup の中で、画面の配色に触れる行はほかに見つからなかった（`grep -iE "destructive-token|dark-mode|screen-req-12|bg-red-600|color|配色|色の"` で当たったのは、上の 3 行とタグの色の値の行だけ）。

---

## 7. 想定外の発見 ・矛盾の事実

1. `index.css` の `.dark` のブロックは、出力される CSS に出てこない。`pnpm exec tailwindcss -i src/index.css` の出力にも、Vite の開発サーバが配る CSS にも無く、実画面で `dark` を付けても `--background` は変わらない。
   - 事実として、`.dark` は `@layer base` の中にある（`index.css:5` から始まる `@layer base {`）。そして `content` の対象（`index.html` と `src/**/*.{ts,tsx,html}`）に `dark` という文字列は 0 件。
   - 推測：Tailwind v3 は `@layer` の中の規則を、`content` に現れないクラスについては出力から外す。そのため `.dark` が外れている。
   - 製品ビルド（`pnpm build`）は、ファイルを書くので打っていない。CLI の出力は同じ設定を読んでいる。
2. `body` ・`*` に基底のスタイル（`bg-background` ・`text-foreground` ・`border-border`）が無い。
   - 画面の白はブラウザの既定のキャンバス色、文字の既定は黒 `rgb(0,0,0)` で、どちらも `--foreground`（`222.2 84% 4.9%`）とは違う。
   - 色を指定しない `border` の線（335 件）は preflight の `#e5e7eb`（gray-200）になり、`--border`（`214.3 31.8% 91.4%`）は使われない。
   - `components.json` は shadcn/ui の `cssVariables: true` の構成だが、shadcn/ui の既定のテンプレートが持つこの基底の層は `index.css` に無い。
3. `components/ui/sonner.tsx:15` が `theme="light"` を固定で渡している。トーストの色のクラスはトークン（`bg-background` 等）だが、Sonner 自身のテーマは明るい色に固定されている。
4. `followup-backlog.md:1594` の「2 箇所で同じイディオム」は、今の HEAD では 7 箇所（§6）。`PresetDeleteConfirmDialog.tsx:63` は 72 行へずれている。
5. `followup-backlog.md:1594` の「トークン側は追随の準備ができている」は、ソースの上では合っているが、出力される CSS の上では合わない（1 の事実による）。
6. 同じ役割の色で、slate 系（569 件）と gray 系（474 件）が並んで使われている。例として、補足の文字に `text-slate-500` 136 件と `text-gray-500` 114 件、入力欄の枠に `border-slate-300` 58 件と `border-gray-300` 76 件がある。これは件数の事実だけで、どちらが意図かは判断していない。

---

## 8. 要決定事項（開発者 ・設計卓が決めること。推奨は書かない）

`M50-overview` §5 の #1〜#5 は、そのまま要決定事項として残っている。本調査で次の問いが見えた。

1. `.dark` のブロックが出力に出ないこと（§7-1）を、M50 のどのサブで扱うか。
2. `body` ・`*` の基底のスタイルが無いこと（§7-2）を扱うか。扱うと、明るい配色でも文字の既定色（黒 → `--foreground`）と、色を指定しない枠の色（gray-200 → `--border`）が変わる。
3. 生の色のクラス 1,905 件（161 ファイル）を暗い配色へ対応させる形。たとえばトークンへ寄せる、`dark:` を足す、などがある。B-6 の表がサブの切り方の材料になる。
4. 書き出し（PDF ・画像）の配色。`M50-overview` §5 #4 にあたる。今は自前の固定の色（§3 B-5）。
5. タグの色（利用者の hex）と、その上の文字色の計算（`TagBadgeList.tsx:16` の明るさの閾値 128）を、暗い背景でどう扱うか。
6. QR コード（既定の黒 ・白）と Sonner（`theme="light"` 固定）を暗い配色に従わせるか。
7. 明るい配色で AA を下回る組み合わせ（§5 D-1。`text-slate-400` ・`text-gray-400` ・`text-slate-300` ・選ばれていないタブ等）を M50 の範囲に含めるか。基準は `M50-overview` §6-2 で「§5 で決める」となっている。
8. slate と gray が並んで使われていること（§7-6）を、配色を揃える対象にするか。
9. `followup-backlog.md:1594` の箇所の数と行番号の古さ（§7-4）を、どこで直すか。製造は `followup-backlog.md` を編集しない（`AGENTS.md` §9 ・§10.Y）。

---

*以上、M50-RESEARCH-01 調査レポート。基準 commit `15d52a5`。*
