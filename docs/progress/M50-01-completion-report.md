# M50-01 完了報告 — ダークモードの仕組み（テーマの切り替え ・保存 ・意味の色 ・土台の色）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M50-01-theme-foundation.md` v1.0.0 |
| ブランチ | `claude/m50-01`（着手時は detached HEAD。開発者の許可＝2026-11-04 で名前を付けた） |
| 着手基点 | `010d439` |
| 作成日 | 2026-11-04 |
| レビュー | `docs/progress/m50-01-review.md`（高 3 ・中 2 ・低 8。「高」の不採用 0 件） |

## 0. Plan の承認（§9.4。2026-11-04・対話）

| # | 問い | 開発者の決定 |
|---|---|---|
| 1 | 全画面の置き換えが終わるまでの出し方 | **(a) 閉じておく**（リリースのビルドは明るい色に固定し、切り替えも出さない） |
| 2 | 共通ヘッダの切り替えの形 | **(a) アイコンで反転**（押すたびに明るい ⇄ 暗い。「OS に従う」は設定画面だけ） |
| 3 | 対応表の置き場 | **(b) コードにも置く**（`web/src/lib/theme-color-map.ts` ＋ 行き先 0 件の機械検査） |

## 1. 作ったもの（§1.2 の 1〜8）

| # | 作ったもの | 置き場 |
|---|---|---|
| 1 | `.dark` が出力に残る（`@layer base` の外へ出した） | `web/src/index.css` |
| 2 | 土台の色＝`*` に `border-border`、`body` に `bg-background text-foreground`（`@layer base`） | 同上 |
| 3 | 意味の色の一覧と明るい ／ 暗いの値（AA）・対応表 | `index.css` ・`tailwind.config.js` ・`web/src/lib/theme-color-map.ts` |
| 4 | テーマの状態（light ／ dark ／ system）・保存（`ui-theme-v1`）・OS の追随 ・描画の前の適用 | `web/src/lib/theme.ts` ・`web/src/hooks/useTheme.ts` ・`web/public/theme-init.js` ・`web/vite.config.ts` |
| 5 | 切り替えの置き場＝設定画面の 3 択 ＋ 共通ヘッダの反転（仮置き） | `SettingsSectionBasic.tsx` ・`web/src/components/ThemeToggle.tsx` ・`Header.tsx`（配置 1 行） |
| 6 | `components/ui` のオーバーレイ 3 件 ・Sonner をテーマに従わせる ・QR を白地に ・書き出しは明るい色のまま（E2E で確認） | `dialog` ・`alert-dialog` ・`sheet` ・`sonner.tsx` ・`QRCodeModal.tsx` |
| 7 | コントラストの検査（純関数 ＋ Vitest。明るい ・暗いの両方で 55 組） | `web/src/lib/theme-contrast.ts` ・`.test.ts` |
| 8 | 台帳＝#15 `ui-theme-v1` を足した ・#14 の根拠の列に `CHANGE-288` | `web/CLAUDE.md` §1 |

**ゲート（§9.4-1 (a)）**：開くのは次の 2 つで、条件は `isThemeSwitchEnabled`（`web/src/lib/theme.ts`）に 1 つにまとめてある。

- 開発サーバ（`vite` の serve）
- 印 `VITE_THEME_SWITCH=1` を付けたビルド。この印を付けるのは `Makefile` の `e2e-build` だけ

ゲートは次の 2 か所にある。M50 の最後のサブでは、この 2 か所と `Makefile` の印を外す。

- `THEME_SWITCH_ENABLED`：切り替えの描画 ・保存 ・購読を止める
- `vite.config.ts` の `themeInitScript`：`theme-init.js` のタグを差し込むかどうか

### 1.1 変更統計（`E-225`）

`git diff --stat 010d439 31327fd -- . ':!docs/progress/M50-01-completion-report.md'`（全文。本報告そのものは除く）

```
 Makefile                                           |   6 +-
 .../20261104-m50-01-design-exceptions.md           | 243 +++++++++++++++++++++
 docs/progress/m50-01-review.md                     | 149 +++++++++++++
 docs/progress/progress-log.md                      |   5 +
 web/CLAUDE.md                                      |   4 +-
 web/e2e/m50-01-theme.spec.ts                       | 170 ++++++++++++++
 web/public/theme-init.js                           |  29 +++
 web/src/App.tsx                                    |   2 +-
 web/src/components/Footer.test.tsx                 |   9 +-
 web/src/components/Footer.tsx                      |   6 +-
 web/src/components/Header.test.tsx                 |   7 +-
 web/src/components/Header.tsx                      |  19 +-
 web/src/components/ThemeToggle.test.tsx            |  76 +++++++
 web/src/components/ThemeToggle.tsx                 |  35 +++
 web/src/components/ui/alert-dialog.tsx             |   2 +-
 web/src/components/ui/dialog.tsx                   |   2 +-
 web/src/components/ui/sheet.tsx                    |   2 +-
 web/src/components/ui/sonner.tsx                   |   6 +-
 web/src/features/config/QRCodeModal.tsx            |   6 +-
 .../config/SettingsSectionBasic.theme.test.tsx     |  70 ++++++
 web/src/features/config/SettingsSectionBasic.tsx   |  32 +++
 .../features/mycombo/components/MyComboPage.tsx    |   2 +-
 web/src/hooks/useTheme.ts                          |  28 +++
 web/src/index.css                                  | 213 ++++++++++++++----
 web/src/lib/theme-color-map.test.ts                |  66 ++++++
 web/src/lib/theme-color-map.ts                     | 209 ++++++++++++++++++
 web/src/lib/theme-contrast.test.ts                 |  52 +++++
 web/src/lib/theme-contrast.ts                      | 101 +++++++++
 web/src/lib/theme-init.test.ts                     |  90 ++++++++
 web/src/lib/theme.test.ts                          | 205 +++++++++++++++++
 web/src/lib/theme.ts                               | 196 +++++++++++++++++
 web/src/locales/en.json                            |   8 +
 web/src/locales/ja.json                            |   8 +
 web/src/pages/ComboDetailPage.tsx                  |   2 +-
 web/src/pages/ComboImportPage.tsx                  |   2 +-
 web/src/pages/ComboListPage.tsx                    |   2 +-
 web/src/pages/ComparePage.tsx                      |   2 +-
 web/src/pages/GameUpdateCombosPage.tsx             |   2 +-
 web/src/pages/HealthCheckPage.tsx                  |   2 +-
 web/src/pages/HomePage.tsx                         |   2 +-
 web/src/pages/IntakeHelperPage.tsx                 |   2 +-
 web/src/pages/PresetEditPage.tsx                   |   6 +-
 web/src/pages/PresetListPage.tsx                   |   2 +-
 web/src/pages/PunishListPage.tsx                   |   2 +-
 web/src/pages/PunishSearchPage.tsx                 |   2 +-
 web/src/pages/SettingsPage.tsx                     |   2 +-
 web/src/pages/TagManagementPageRoute.tsx           |   2 +-
 web/src/pages/TrashComboDetailPage.tsx             |   2 +-
 web/src/test/stub-match-media.ts                   |  36 +++
 web/tailwind.config.js                             |  79 ++++---
 web/vite.config.ts                                 |  30 ++-
 51 files changed, 2116 insertions(+), 121 deletions(-)
```

- **新規のファイルに deletions が無いこと**：`git diff --numstat 010d439 31327fd --diff-filter=A | awk '$2!=0'` の出力は空。
- deletions のある既存のファイルは、置き換えた行の分だけである（`index.css` ・`tailwind.config.js` ・Header ・Footer ・16 ページの `<main>` の行 等）。テストの削除は 0 件。

### 1.2 変えていないもの（§2.2）

- `migrations/` ・`internal/` ・`cmd/`。Go のコードは 0 行。
- 書き出しの文書の色（`features/combo-io/export-layout/`）・タグの色のパレット ・`docs/design/` ・`docs/handover/`。
- 画面 ・機能の部品の生の色。変えたのは §4.5 の土台だけである（Header ・Footer ・16 ページの `<main>` の行 ・`App.tsx` の読み込み中の文字 ・`components/ui` のオーバーレイ ・QR の地）。

## 2. 仕様（as-built）

### 2.1 `.dark` の直し方（§3.3-2・推測を事実へ）

- **着手前**：`pnpm exec tailwindcss -i src/index.css` の出力に `.dark {` は **0 件**だった。Tailwind 3 は、`@layer base` の中の規則のうち、`content` に現れないクラスの規則を出力から外す。
- **直し方**：`.dark` のブロックを `@layer` の外へ出した。Tailwind の版もプラグインも変えていない（撤退条件 1 には当たらない）。
- **★実装の後に分かったこと**：`theme.ts` が文字列 `"dark"` を持つようになったため、今は `@layer base` の中へ戻しても出力に残る。`content` の走査が拾うからである。
  - ⇒ 元の消失の原因は、上の推測どおり「`content` に `dark` の文字列が無い」だったと確かめられた。
  - ⇒ `@layer` の外へ出す直し方は、`content` に依存しない。`safelist` を採らなかった理由（壊れても気づきにくい）と同じ。
  - 破壊確認 1 は、この事情のため `blocklist: ["dark"]` を併せて加え、元の状態（出力に 0 件）を再現した（§4）。

### 2.2 描画の前の適用（§3.3-4）

- 本体の CSP は `script-src 'self'` である（`internal/api/middleware/security_headers.go`、今は Report-Only）。そこでインラインにせず、**`web/public/theme-init.js`** を `<head>` の先頭から同期の classic script として読む。
- 中身：
  - 保存（ヘルパと同じ JSON の形）を try-catch で読む。
  - `light` ／ `dark` ／ `system` 以外の値、または読めないときは `system`。
  - `system` のときは `prefers-color-scheme` で決める。
  - 結果を `<html>` の `dark` と `color-scheme` へ反映する。
- **リリースのビルドには差し込まない**（ゲート）。実測は次のとおり（`vite build --outDir` をスクラッチへ出した）。

| ビルド | `index.html` の `<script>` |
|---|---|
| 印なし（＝リリース） | `<script type="module" crossorigin src="/assets/index-….js">` の 1 本だけ |
| 印あり（＝E2E） | `<script src="/theme-init.js">` ＋ 上の 1 本 |

  - `public/` の `theme-init.js` そのものは、リリースの `dist` にもコピーされる（どこからも参照されない）。
- **`scripts/check-browser-storage-keys.sh` の死角**：同検査は `web/src` の `*.ts(x)` しか見ず、`theme-init.js` は走査の外である。
  - 代わりに `web/src/lib/theme-init.test.ts` が、本文の保存キー ・値の集合 ・クラス名 ・media query が `theme.ts` と同じであることを見る。
  - 同じテストで本文を jsdom 上で実際に走らせ、6 通りで `<html>` を確かめる。
  - **検査スクリプトは変えていない**（改善レーンの領分。§7 の申し送り）。

### 2.3 テーマの状態と保存（§4.2）

- `theme.ts` の購読は `useSyncExternalStore` で持つ。ヘッダ ・設定 ・Toaster が同時にマウントされるためである（台帳 #11 ・#12 と同じ理由）。
- `system` のときだけ OS の変更に追随する。`matchMedia` が無い環境では明るい色として扱う。
- 書き手は `setThemePreference` の 1 本。設定の 3 択はそのまま保存し、ヘッダの反転は「今の解決後の値の反対」を明示で保存する。
- ゲートが閉じているときは、常に `light` を返す（購読も保存もしない）。

### 2.4 切り替えの置き場（§4.4）

- **設定画面**：基本設定の言語の直後に、`<select>` で 3 択（明るい ／ 暗い ／ OS の設定に従う）を置いた。選んだ時点で反映し、保存ボタンは経由しない。`<label htmlFor>` で結び付けてある。
- **共通ヘッダ**：`<ThemeToggle />` を言語メニューの直前に 1 行で置いた。外すときは、その 1 行と import の 1 行を消す（部品とテストは残ってよい）。アイコンは押した後の配色を示す（暗いときは太陽、明るいときは月）。
- ロケール：`settings.basic.theme` ・`themeLight` ・`themeDark` ・`themeSystem`、`header.theme.toLight` ・`toDark`（`ja` ・`en`）。

### 2.5 意味の色（トークン）の一覧（§4.3）

- **形**：全色を `hsl(var(--x) / <alpha-value>)` に改めた。既存の色と互換で、`bg-muted/40` のような不透明度の指定が効く。
- **既存の土台**：`background` ・`foreground` ・`card` ・`popover` ・`primary` ・`secondary` ・`muted` ・`accent` ・`border` ・`input` ・`ring`。
- **足したもの**：
  - `overlay`
  - 状態の群 `info` ・`success` ・`warning` ・`destructive`（既存を拡張）・`highlight`。それぞれ `DEFAULT` ・`foreground` ・`subtle` ・`subtle-foreground` ・`border` を持つ。
  - 別名 `provisional`（＝`warning`）・`final`（＝`highlight`）。仮登録 ／ 本登録の印に使う。
  - 強度色 `strength-light` ・`-medium` ・`-heavy` ・`-od`。それぞれ `DEFAULT` ・`foreground` ・`border` ・`hover` を持つ。
- **値**：Tailwind の既定のパレットの HSL を写した（`index.css` のコメントに出所の名前がある）。
  - 明るい：状態の群は 600〜700 の塗り ／ 50 の薄い地 ／ 700〜900 の文字 ／ 300 の枠。
  - 暗い：400 の塗りに暗い文字 ／ 950 の薄い地 ／ 200 の文字 ／ 800 の枠。
  - 強度色は色相を保ったまま（水色 ＝ cyan ／ 黄 ＝ yellow ／ 赤 ＝ red ／ 灰 ＝ gray）、暗い配色では地を 950、文字を 200、枠を 800、hover を 900 にした（撤退条件 3 には当たらない）。
  - **★例外＝OD**（灰）は、地を gray-800、枠を gray-600、hover を gray-700 にした。gray-950 は `--background`（slate-950 相当）とほぼ同じ色で、ボタンが背景に溶けるためである（レビュー 高-2 で、コメントと報告にこの例外を書き足した）。
- **明るい配色で値を変えたもの**（`D-1247` C ・D で承知の範囲）：

| トークン | 旧 | 新 | 理由 |
|---|---|---|---|
| `muted-foreground` | slate-500 相当 | 明度 40%（`muted` の上で 4.34 → 5.58） | AA |
| `destructive` | red-500 相当（白の文字で 3.76） | red-700（6.47）。`-subtle-foreground` は red-800 | AA。red-600 は `destructive-subtle` ・`muted` の上で 4.4 だった（レビュー 高-1） |
| `secondary` | `muted` と同じ 96.1% | slate-200 | `bg-gray-200` ・`bg-gray-300` の行き先として `muted` と区別するため |
| `input` | `border` と同じ | slate-300 | `border-gray-300` の行き先 |

- **暗い配色で値を変えたもの**（shadcn の既定から）：
  - `card` ・`popover` を slate-900 にした（背景と区別するため）。
  - `secondary` ・`input` は slate-700 にした。
  - `destructive` は red-400 に暗い文字を載せる形にした（文字として使うときにも AA を満たすため）。
  - `muted-foreground` は slate-400（65.1%）から明度 72% にした。`secondary`（slate-700）の上で 4.03 だった（レビュー 高-1）。

**コントラスト比**（`theme-contrast.test.ts` の `CONTRAST_PAIRS`。値は同じ計算の写し。レビューの取り込みの後の値）

| 文字 ／ 地 | 明るい | 暗い |
|---|---|---|
| `foreground` ／ `background` | 19.99 | 19.09 |
| `foreground` ／ `card` | 19.99 | 17.04 |
| `foreground` ／ `muted` | 18.25 | 13.95 |
| `muted-foreground` ／ `background` | 6.11 | 9.64 |
| `muted-foreground` ／ `card` | 6.11 | 8.61 |
| `muted-foreground` ／ `muted` | 5.58 | 7.05 |
| `card-foreground` ／ `card` | 19.99 | 17.04 |
| `popover-foreground` ／ `popover` | 19.99 | 17.04 |
| `primary-foreground` ／ `primary` | 17.04 | 17.04 |
| `secondary-foreground` ／ `secondary` | 14.48 | 9.88 |
| `accent-foreground` ／ `accent` | 16.30 | 13.95 |
| `foreground` ／ `secondary` | 16.22 | 9.88 |
| `muted-foreground` ／ `secondary` | 4.96 | 4.99 |
| `foreground` ／ `accent` | 18.25 | 13.95 |
| `muted-foreground` ／ `accent` | 5.58 | 7.05 |
| `foreground` ／ `popover` | 19.99 | 17.04 |
| `muted-foreground` ／ `popover` | 6.11 | 8.61 |
| `info-foreground` ／ `info` | 5.17 | 7.85 |
| `info-subtle-foreground` ／ `info-subtle` | 8.01 | 10.35 |
| `info` ／ `info-subtle` | 4.76 | 5.77 |
| `info` ／ `background` | 5.17 | 7.85 |
| `info` ／ `card` | 5.17 | 7.01 |
| `info` ／ `muted` | 4.72 | 5.74 |
| `success-foreground` ／ `success` | 5.49 | 10.40 |
| `success-subtle-foreground` ／ `success-subtle` | 7.30 | 11.83 |
| `success` ／ `success-subtle` | 5.21 | 7.90 |
| `success` ／ `background` | 5.49 | 10.40 |
| `success` ／ `card` | 5.49 | 9.29 |
| `success` ／ `muted` | 5.01 | 7.60 |
| `warning-foreground` ／ `warning` | 5.01 | 11.99 |
| `warning-subtle-foreground` ／ `warning-subtle` | 8.74 | 12.04 |
| `warning` ／ `warning-subtle` | 4.83 | 8.99 |
| `warning` ／ `background` | 5.01 | 11.99 |
| `warning` ／ `card` | 5.01 | 10.70 |
| `warning` ／ `muted` | 4.57 | 8.76 |
| `destructive-foreground` ／ `destructive` | 6.46 | 7.23 |
| `destructive-subtle-foreground` ／ `destructive-subtle` | 7.61 | 11.15 |
| `destructive` ／ `destructive-subtle` | 5.92 | 5.84 |
| `destructive` ／ `background` | 6.46 | 7.23 |
| `destructive` ／ `card` | 6.46 | 6.45 |
| `destructive` ／ `muted` | 5.90 | 5.28 |
| `highlight-foreground` ／ `highlight` | 6.97 | 7.57 |
| `highlight-subtle-foreground` ／ `highlight-subtle` | 8.12 | 11.03 |
| `highlight` ／ `highlight-subtle` | 6.49 | 5.68 |
| `highlight` ／ `background` | 6.97 | 7.57 |
| `highlight` ／ `card` | 6.97 | 6.76 |
| `highlight` ／ `muted` | 6.37 | 5.53 |
| `strength-light-foreground` ／ `strength-light` | 6.48 | 10.74 |
| `strength-light-foreground` ／ `strength-light-hover` | 5.81 | 7.32 |
| `strength-medium-foreground` ／ `strength-medium` | 6.38 | 12.54 |
| `strength-medium-foreground` ／ `strength-medium-hover` | 5.89 | 7.45 |
| `strength-heavy-foreground` ／ `strength-heavy` | 6.80 | 11.15 |
| `strength-heavy-foreground` ／ `strength-heavy-hover` | 5.74 | 6.92 |
| `strength-od-foreground` ／ `strength-od` | 11.85 | 11.85 |
| `strength-od-foreground` ／ `strength-od-hover` | 9.94 | 8.32 |

最小＝明るい 4.57 ／ 暗い 4.99（55 組。レビュー 高-1 の取り込みで 39 組 → 55 組へ広げた）

### 2.6 対応表（生の色 → 意味の色。§4.3 ・§7.1-2）

- **正本**：`web/src/lib/theme-color-map.ts`。振り分けの規則は冒頭のコメントにある。
- **行き先の無いクラスは 0 件**。`theme-color-map.test.ts` が `web/src` のテスト以外の `*.ts(x)` を走査して見る（147 種類、すべてに行き先がある）。
- **同じクラスが場所で別の意味になるもの**：強度色の 16 クラスは、`ControllerButton.tsx` の `TONE_STYLES` の中だけ `strength-*` へ寄せる（`overrides`）。
  - 同じファイルの危険ボタン（`border-red-300` ・`bg-red-50` ・`bg-red-100` 等）は `destructive` の群へ行く。
  - 場所で決まるので、行き先は 1 つに定まる（撤退条件 2 には当たらない）。
- **`text-white` は着手時 60 件、今 59 件**（Footer の 1 件を `text-info-foreground` へ置き換えた）。全件が色の付いた地の上にある（実査）。行き先は、組になる地のトークンの `-foreground` である。
- **例外**：`QRCodeModal` の QR の白い地（`qr-code-surface`）は置き換えない（注記 `qr-exception`）。

| 生の色のクラス | 件数（今の HEAD） | 行き先 | 補足 |
|---|---|---|---|
| `text-slate-500` | 135 | `text-muted-foreground` |  |
| `text-gray-500` | 113 | `text-muted-foreground` |  |
| `bg-white` | 104 | `bg-card` | 注記 `qr-exception` |
| `border-gray-300` | 77 | `border-input` |  |
| `text-gray-600` | 77 | `text-muted-foreground` |  |
| `text-slate-600` | 67 | `text-muted-foreground` |  |
| `border-slate-200` | 65 | `border-border` |  |
| `border-slate-300` | 59 | `border-input` |  |
| `text-white` | 59 | `text-<surface>-foreground` | 注記 `paired-text` |
| `text-slate-700` | 58 | `text-foreground` |  |
| `text-red-600` | 52 | `text-destructive` |  |
| `bg-gray-50` | 50 | `bg-muted/40` |  |
| `text-slate-400` | 50 | `text-muted-foreground` |  |
| `bg-blue-600` | 47 | `bg-info` |  |
| `text-blue-600` | 46 | `text-info` |  |
| `text-gray-700` | 41 | `text-foreground` |  |
| `bg-blue-700` | 37 | `bg-info` | 注記 `hover-strong` |
| `bg-blue-50` | 31 | `bg-info-subtle` |  |
| `bg-red-50` | 30 | `bg-destructive-subtle` |  |
| `bg-slate-50` | 29 | `bg-muted/40` |  |
| `bg-gray-100` | 26 | `bg-muted` |  |
| `text-gray-400` | 26 | `text-muted-foreground` |  |
| `text-red-700` | 26 | `text-destructive` |  |
| `bg-amber-50` | 24 | `bg-warning-subtle` |  |
| `text-amber-800` | 23 | `text-warning-subtle-foreground` |  |
| `border-gray-200` | 21 | `border-border` |  |
| `bg-slate-100` | 19 | `bg-muted` |  |
| `text-slate-800` | 18 | `text-foreground` |  |
| `text-blue-700` | 17 | `text-info` |  |
| `text-amber-700` | 16 | `text-warning` |  |
| `text-amber-900` | 16 | `text-warning-subtle-foreground` |  |
| `border-red-200` | 13 | `border-destructive-border` |  |
| `text-gray-800` | 13 | `text-foreground` | TONE_STYLES の中は `text-strength-od-foreground` |
| `text-red-500` | 12 | `text-destructive` |  |
| `text-yellow-700` | 12 | `text-warning` |  |
| `bg-amber-100` | 11 | `bg-warning-subtle` |  |
| `bg-red-600` | 11 | `bg-destructive` |  |
| `text-amber-600` | 11 | `text-warning` |  |
| `bg-red-700` | 10 | `bg-destructive` | 注記 `hover-strong` |
| `bg-slate-200` | 10 | `bg-secondary` |  |
| `border-red-300` | 10 | `border-destructive-border` | TONE_STYLES の中は `border-strength-heavy-border` |
| `text-blue-800` | 9 | `text-info-subtle-foreground` |  |
| `bg-gray-200` | 8 | `bg-secondary` | TONE_STYLES の中は `bg-strength-od` |
| `bg-sky-100` | 8 | `bg-info-subtle` |  |
| `border-amber-200` | 8 | `border-warning-border` |  |
| `text-gray-900` | 8 | `text-foreground` |  |
| `text-yellow-800` | 8 | `text-warning-subtle-foreground` | TONE_STYLES の中は `text-strength-medium-foreground` |
| `border-amber-300` | 7 | `border-warning-border` |  |
| `border-blue-300` | 7 | `border-info-border` |  |
| `border-blue-600` | 7 | `border-info` |  |
| `border-gray-100` | 7 | `border-border` |  |
| `text-emerald-700` | 7 | `text-success` |  |
| `text-red-800` | 7 | `text-destructive-subtle-foreground` | TONE_STYLES の中は `text-strength-heavy-foreground` |
| `bg-emerald-50` | 6 | `bg-success-subtle` |  |
| `border-blue-200` | 6 | `border-info-border` |  |
| `text-purple-700` | 6 | `text-highlight` |  |
| `bg-emerald-100` | 5 | `bg-success-subtle` |  |
| `bg-yellow-50` | 5 | `bg-warning-subtle` |  |
| `border-slate-100` | 5 | `border-border` |  |
| `border-yellow-300` | 5 | `border-warning-border` | TONE_STYLES の中は `border-strength-medium-border` |
| `text-emerald-800` | 5 | `text-success-subtle-foreground` |  |
| `bg-gray-300` | 4 | `bg-secondary` | TONE_STYLES の中は `bg-strength-od-hover` |
| `bg-green-50` | 4 | `bg-success-subtle` |  |
| `bg-red-100` | 4 | `bg-destructive-subtle` | TONE_STYLES の中は `bg-strength-heavy` |
| `bg-rose-50` | 4 | `bg-destructive-subtle` |  |
| `border-amber-400` | 4 | `border-warning-border` |  |
| `border-blue-500` | 4 | `border-info` |  |
| `text-emerald-600` | 4 | `text-success` |  |
| `bg-amber-600` | 3 | `bg-warning` |  |
| `bg-blue-100` | 3 | `bg-info-subtle` |  |
| `bg-purple-50` | 3 | `bg-highlight-subtle` |  |
| `bg-sky-50` | 3 | `bg-info-subtle` |  |
| `bg-slate-300` | 3 | `bg-secondary` |  |
| `border-emerald-200` | 3 | `border-success-border` |  |
| `border-green-300` | 3 | `border-success-border` |  |
| `border-purple-300` | 3 | `border-highlight-border` |  |
| `border-rose-300` | 3 | `border-destructive-border` |  |
| `text-green-700` | 3 | `text-success` |  |
| `text-green-800` | 3 | `text-success-subtle-foreground` |  |
| `text-rose-700` | 3 | `text-destructive` |  |
| `bg-amber-700` | 2 | `bg-warning` | 注記 `hover-strong` |
| `bg-emerald-700` | 2 | `bg-success` | 注記 `hover-strong` |
| `bg-indigo-50` | 2 | `bg-highlight-subtle` |  |
| `bg-purple-100` | 2 | `bg-highlight-subtle` |  |
| `bg-purple-600` | 2 | `bg-highlight` |  |
| `bg-purple-700` | 2 | `bg-highlight` | 注記 `hover-strong` |
| `bg-yellow-200` | 2 | `bg-warning-subtle` | TONE_STYLES の中は `bg-strength-medium-hover` |
| `border-blue-400` | 2 | `border-info-border` |  |
| `border-gray-400` | 2 | `border-input` | TONE_STYLES の中は `border-strength-od-border` |
| `border-indigo-400` | 2 | `border-highlight-border` |  |
| `border-red-400` | 2 | `border-destructive-border` |  |
| `border-sky-200` | 2 | `border-info-border` |  |
| `divide-slate-200` | 2 | `divide-border` |  |
| `ring-blue-300` | 2 | `ring-info` |  |
| `text-blue-500` | 2 | `text-info` |  |
| `text-blue-900` | 2 | `text-info-subtle-foreground` |  |
| `text-indigo-700` | 2 | `text-highlight` |  |
| `text-red-900` | 2 | `text-destructive-subtle-foreground` |  |
| `text-rose-800` | 2 | `text-destructive-subtle-foreground` |  |
| `text-sky-800` | 2 | `text-info-subtle-foreground` |  |
| `bg-amber-500` | 1 | `bg-warning` |  |
| `bg-black/40` | 1 | `bg-overlay/40` | 注記 `overlay` |
| `bg-black/50` | 1 | `bg-overlay/50` | 注記 `overlay` |
| `bg-cyan-100` | 1 | `bg-info-subtle` | TONE_STYLES の中は `bg-strength-light` |
| `bg-cyan-200` | 1 | `bg-info-subtle` | TONE_STYLES の中は `bg-strength-light-hover` |
| `bg-emerald-600` | 1 | `bg-success` |  |
| `bg-gray-600` | 1 | `bg-primary` | 注記 `dark-surface` |
| `bg-green-600` | 1 | `bg-success` |  |
| `bg-red-200` | 1 | `bg-destructive-subtle` | TONE_STYLES の中は `bg-strength-heavy-hover` |
| `bg-rose-100` | 1 | `bg-destructive-subtle` |  |
| `bg-slate-50/50` | 1 | `bg-muted/20` |  |
| `bg-slate-700` | 1 | `bg-primary` | 注記 `dark-surface` |
| `bg-violet-50` | 1 | `bg-highlight-subtle` |  |
| `bg-white/95` | 1 | `bg-card/95` |  |
| `bg-yellow-100` | 1 | `bg-warning-subtle` | TONE_STYLES の中は `bg-strength-medium` |
| `border-amber-500` | 1 | `border-warning` |  |
| `border-black/10` | 1 | `border-foreground/10` |  |
| `border-cyan-300` | 1 | `border-info-border` | TONE_STYLES の中は `border-strength-light-border` |
| `border-emerald-300` | 1 | `border-success-border` |  |
| `border-emerald-600` | 1 | `border-success` |  |
| `border-gray-600` | 1 | `border-input` |  |
| `border-green-600` | 1 | `border-success` |  |
| `border-red-600` | 1 | `border-destructive` |  |
| `border-slate-400` | 1 | `border-input` |  |
| `border-slate-600` | 1 | `border-input` |  |
| `border-slate-700` | 1 | `border-input` |  |
| `border-slate-900` | 1 | `border-input` |  |
| `border-violet-200` | 1 | `border-highlight-border` |  |
| `border-white/60` | 1 | `border-<surface>-foreground/60` | 注記 `paired-border` |
| `border-yellow-400` | 1 | `border-warning-border` |  |
| `divide-slate-100` | 1 | `divide-border` |  |
| `ring-amber-300` | 1 | `ring-warning` |  |
| `ring-blue-400` | 1 | `ring-info` |  |
| `ring-blue-500` | 1 | `ring-info` |  |
| `ring-emerald-500` | 1 | `ring-success` |  |
| `ring-slate-900/20` | 1 | `ring-ring/20` |  |
| `text-cyan-800` | 1 | `text-info-subtle-foreground` | TONE_STYLES の中は `text-strength-light-foreground` |
| `text-emerald-500` | 1 | `text-success` |  |
| `text-emerald-900` | 1 | `text-success-subtle-foreground` |  |
| `text-rose-900` | 1 | `text-destructive-subtle-foreground` |  |
| `text-sky-700` | 1 | `text-info` |  |
| `text-slate-300` | 1 | `text-muted-foreground` |  |
| `text-slate-900` | 1 | `text-foreground` |  |
| `text-violet-700` | 1 | `text-highlight` |  |
| `text-white/80` | 1 | `text-<surface>-foreground/80` | 注記 `paired-text` |
| `text-yellow-600` | 1 | `text-warning` |  |
| `text-yellow-900` | 1 | `text-warning-subtle-foreground` |  |

## 3. 着手前の確認（§3.3）

| # | 結果 |
|---|---|
| 1 | 着手時点の HEAD（`010d439`）＝**1,910 件 ・161 ファイル ・148 種類**（RESEARCH は 1,905 ・161 ・148）。本サブの後＝**1,857 件 ・154 ファイル ・147 種類**（土台の置き換えで 53 件減った）。取ったコマンドは §3.1 |
| 2 | §2.1 |
| 3 | §2.6（行き先の無いクラス 0 件） |
| 4 | §2.2（CSP のため別ファイル。読めないときは `system`） |
| 5 | ヘッダは言語メニューの直前（外すのは 2 行）・設定画面は基本設定の言語の直後 |
| 6 | Sonner は `theme="light"` 固定 → 解決後の値 ／ QR は既定色 → 白地に黒を明示して白い地で包む ／ 書き出しは class を持たずインラインの hex だけで色を持つ（変えず、E2E (4) で確認）／ オーバーレイ `bg-black/80` ×3 → `bg-overlay/80` |
| 7 | 共通の Layout は無い（各ページが `<Header/>` と自分の `<main>` を持つ）。置き換えたのは Header ・Footer ・16 ページの `<main>` の行 ・`App.tsx` の読み込み中 ・トースト ・オーバーレイ |
| 8 | 基準値は採らない（直前のマージは `M51-02c` の 1 本。設計卓の `#419` ・`#420` は文書だけ＝playbook §4.46 規約 1 ・3） |

### 3.1 件数を取ったコマンド

```bash
grep -rnoE --include='*.tsx' --include='*.ts' --exclude='*.test.ts' --exclude='*.test.tsx' \
  "\b([a-z-]+:)*(bg|text|border|ring|divide|outline|from|to|via|fill|stroke|placeholder|ring-offset|accent|caret|decoration|shadow)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(-[0-9]{2,3})?(/[0-9]+)?\b" src > raw.txt
wc -l < raw.txt   # 件数
```

- 本サブの後の値は、`theme-color-map.ts`（表そのもの）を `--exclude` して取った。修飾の正規表現は `[a-z0-9-]+:` である。

### 3.2 画面の群ごとの生の色の件数（今の HEAD。後のサブの切り方の材料）

| 群 | 件数 |
|---|---|
| `features/combo` | 544 |
| `pages` | 312 |
| `features/punish` | 148 |
| `features/setplay` | 126 |
| `features/setup` | 122 |
| `features/gamepad` | 92 |
| `features/wizard` | 72 |
| `features/config` | 65 |
| `features/keyboard` | 62 |
| `features/preset` | 56 |
| `features/mycombo` | 53 |
| `features/tag` | 51 |
| `components(ui 以外)` | 38 |
| `features/auth` | 30 |
| `features/app-update` | 23 |
| `features/game-update` | 16 |
| `features/backup` | 12 |
| `features/data-migration` | 11 |
| `features/user` | 10 |
| `features/onboarding` | 6 |
| `features/combo-io` | 6 |
| `features/navigation-guard` | 1 |
| `features/moves` | 1 |

## 4. 破壊確認（§4.8。壊すのは 1 か所ずつ ・必ず戻した）

### 4.1 `.dark` を出力から外す形へ戻す → E2E が赤

- **壊し方**：`.dark` を `@layer base` の中へ戻し、`tailwind.config.js` に `blocklist: ["dark"]` を足した。
  - `@layer` へ戻すだけでは、今は `content` の `"dark"` で残る（§2.1）。そのため元の状態（出力 0 件）を再現するには `blocklist` も要った。
  - 出力の `.dark {` は 0 件になった。
- **結果**：`make e2e-only P=m50-01` → EXIT=2。(1) ・(2)(3) ・(5) が赤になり、(4) 書き出しは緑のままだった（書き出しの色は `.dark` に依らないため正しい）。

```
  ✘  1 [chromium] › e2e/m50-01-theme.spec.ts:42:3 › M50-01 OS が暗い設定のとき › (1) 開くと暗い配色で始まる(<html class=dark> ・背景が暗い) (560ms)
  ✘  3 [chromium] › e2e/m50-01-theme.spec.ts:51:3 › M50-01 OS が暗い設定のとき › (2)(3) 設定で「明るい」→ 再読み込みでも明るい → 「OS に従う」で暗いへ戻る (895ms)
  ✓  5 [chromium] › e2e/m50-01-theme.spec.ts:72:3 › M50-01 OS が暗い設定のとき › (4) 暗い配色で書き出しても、書き出しの文書は明るい色 (2.0s)
  ✘  6 [chromium] › e2e/m50-01-theme.spec.ts:137:3 › M50-01 共通ヘッダの反転(仮置き) › (5) 押すと暗い ⇄ 明るいが替わり、再読み込みしても保たれる (549ms)
    Expected: "rgb(2, 8, 23)"
    Received: "rgb(255, 255, 255)"
  3 failed
```

### 4.2 意味の色の 1 つの暗い値を AA 未満へずらす → コントラストの検査が赤

- **壊し方**：`.dark` の `--info-subtle-foreground` を `213.3 96.9% 87.3%` から `213.3 96.9% 40%` へ変えた。
- **結果**：`pnpm exec vitest run src/lib/theme-contrast.test.ts` → EXIT=1。

```
     × info-subtle-foreground ／ info-subtle が AA を満たす 3ms
AssertionError: info-subtle-foreground / info-subtle = 2.34: expected 2.3400596282132198 to be greater than or equal to 4.5
      Tests  1 failed | 81 passed (82)
```

### 4.3 テーマの保存の読み取りを外す → 再読み込みで配色が戻るテストが赤

- **壊し方**：`theme.ts` の `loadThemePreference` を、保存を読まずに `DEFAULT_THEME_PREFERENCE` を返す形にした。
- **単体**：`vitest run src/lib/theme.test.ts` → EXIT=1（3 件が赤）。

```
     × 保存した値を読む(ヘルパの JSON の形) 5ms
     × setThemePreference は保存し、<html> へ反映する 3ms
     × 明示の選択のときは OS が変わっても替わらない 1ms
      Tests  3 failed | 16 passed (19)
```

- **E2E**：`make e2e-only P=m50-01` → EXIT=2。(2)(3) と (5) が赤になった。再読み込みの後、`theme-init.js` は保存を読んで正しい配色を付けるが、React が `system` として上書きする。

```
  ✘  2 [chromium] › e2e/m50-01-theme.spec.ts:51:3 › … (2)(3) 設定で「明るい」→ 再読み込みでも明るい → 「OS に従う」で暗いへ戻る (5.4s)
  ✘  5 [chromium] › e2e/m50-01-theme.spec.ts:137:3 › … (5) 押すと暗い ⇄ 明るいが替わり、再読み込みしても保たれる (5.6s)
    Expected pattern: not /(^|\s)dark(\s|$)/
    Received string: "dark"
  2 failed
  2 passed (58.9s)
```

### 4.4 戻した後

- 3 件とも、退避した原本をコピーして戻した。
- `git status --short` の出力は空（3 件目を戻した直後に実行）。

## 5. テスト

### 5.1 段 (ii)（Phase A の後。出力はファイルへ全量）

- 前置き：`pnpm install --frozen-lockfile` → EXIT=0（`Done in 973ms using pnpm v10.34.8`）。

```bash
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"   # → EXIT=0
grep -cE "^--- FAIL" go.txt                        # → 0
grep -cE "^ok " go.txt                             # → 73
make test-web > web.txt 2>&1; echo "EXIT=$?"       # → EXIT=0
grep -E "Test Files|Tests " web.txt                # → Test Files 296 passed (296) ／ Tests 4048 passed (4048)
make -C /home/user/combomgr e2e > e2e.txt 2>&1; echo "EXIT=$?"   # → EXIT=0
tail                                                # → 513 passed (10.8m) ／ ✘ の行 0
```

- **コードの時点**：Go は `9d8f516`、E2E は `9d8f516` で組んだ `dist`、Vitest は `95cd9b9`。
  - `9d8f516` の後に入れたのは `95cd9b9`（コメント ・テスト ・対応表のデータだけ）と `0a12ab6`（本報告）である。ランタイムの振る舞いは変えていない。
  - Go のファイルは本サブで 0 行のため、Go の結果は時点に依らない。
- **★1 回目の `make e2e` は空振りした**：バックグラウンドのシェルが `web/` で起動し、`make: Nothing to be done for 'e2e'`（`web/e2e/` が同名のディレクトリ）になった。`make -C /home/user/combomgr e2e` で取り直した値を上に載せた。

### 5.2 段 (i)

- `make test-web-related F=…`（Header ・Footer ・sonner ・dialog ・alert-dialog ・sheet ・QRCodeModal ・App）→ EXIT=0、Test Files 80 passed、Tests 1194 passed。
  - 初回は Header ・Footer のテストが旧クラス名（`text-blue-600` ・`bg-blue-600`）を見ていて 8 件赤だった。トークン名（`text-info` ・`bg-info`）をクラスの単位で見る形へ直した（明るい配色では同じ値）。
- `pnpm typecheck:e2e` → EXIT=0。
- `make e2e-only P=m50-01` → EXIT=0（4 passed）。

### 5.3 E2E（§5）の中身 ＝ `web/e2e/m50-01-theme.spec.ts`

| # | 見ること |
|---|---|
| (1) | `colorScheme: "dark"` で `/settings` を `domcontentloaded` まで開き、その時点で `<html class=dark>` が付いていること（描画の前に決まる）・`body` の背景が `rgb(2, 8, 23)` であること・3 択が `system` であること |
| (2)(3) | 設定で「明るい」→ 再読み込みしても明るい ／ 「OS に従う」へ戻すと暗い（再読み込みの後も） |
| (4) | 暗い配色で PDF を書き出す。書き出しのホストが足された時点で `<html>` は dark だが、ホストと文書の背景は白、文書の文字は `#1b1f24` であること |
| (5) | ヘッダの反転 → 暗い → 再読み込みで保たれる → 反転 → 明るい → 再読み込みで保たれる |

- **★計画からの変更**：計画にあった「embed 配信で、OS が暗くても明るいまま」の spec は作っていない。
  - E2E のスタックは、`vite preview` も embed のバイナリも、同じ `web/dist`（`make e2e-build` が組む）を配る。ゲートを開いて組んだ `dist` では、閉じた状態を観測できない。
  - 閉じていることは代わりに次の 3 つで確かめた。
    - `theme.test.ts` のゲートのテスト：`isThemeSwitchEnabled` の 5 通り、`vite.config.ts` と `Makefile` が同じ印を使うこと、リリースの各ターゲットが印を付けないこと。
    - §2.2 のビルドの実測。
    - 開発者の手動確認。

### 5.4 段 (ii)（取り込みの後。コード `1e6c770` で実測＝最終。出力はファイルへ全量）

```bash
make -C /home/user/combomgr test-go-debug > go.txt 2>&1; echo "EXIT=$?"   # → EXIT=0
grep -cE "^--- FAIL" go.txt                                                 # → 0
grep -cE "^ok " go.txt                                                      # → 73
make -C /home/user/combomgr test-web > web.txt 2>&1; echo "EXIT=$?"        # → EXIT=0
grep -E "Test Files|Tests " web.txt   # → Test Files  296 passed (296) ／ Tests  4083 passed (4083)
grep -cE '^\s+×' web.txt              # → 0
make -C /home/user/combomgr e2e > e2e.txt 2>&1; echo "EXIT=$?"             # → EXIT=0
grep -cE '^\s+✘' e2e.txt              # → 0
```

E2E の末尾（逐語）:

```
  513 passed (11.2m)
E2E ports: free (47390 5273 48390 49390)
```

本サブの spec の行（全数の実行の中から逐語。印付きのビルドでだけ通る）:

```
  ✓  488 [chromium] › e2e/m50-01-theme.spec.ts:42:3 › M50-01 OS が暗い設定のとき › (1) 開くと暗い配色で始まる(<html class=dark> ・背景が暗い) (509ms)
  ✓  489 [chromium] › e2e/m50-01-theme.spec.ts:65:3 › M50-01 OS が暗い設定のとき › (2)(3) 設定で「明るい」→ 再読み込みでも明るい → 「OS に従う」で暗いへ戻る (893ms)
  ✓  490 [chromium] › e2e/m50-01-theme.spec.ts:86:3 › M50-01 OS が暗い設定のとき › (4) 暗い配色で書き出しても、書き出しの文書は明るい色 (3.7s)
  ✓  491 [chromium] › e2e/m50-01-theme.spec.ts:151:3 › M50-01 共通ヘッダの反転(仮置き) › (5) 押すと暗い ⇄ 明るいが替わり、再読み込みしても保たれる (2.1s)
```

**`Makefile` を変えた行**（rules-work-map §1.1「`Makefile` を変える」・レビュー 低-5）：

- Playwright の webServer は make のコマンド行を出力に残さないため、`make -n` の該当行を逐語で貼る。

```
$ make -n -C /home/user/combomgr e2e-build | grep "pnpm build"
cd web && VITE_THEME_SWITCH=1 pnpm build
```

- `e2e-build` は上の `make e2e` の中で実際に回っている。上の 4 件は、ゲートが閉じたビルドでは `header-theme-toggle` も `theme-init.js` も無く、赤になる。
- リリースのビルドの実測（印なし ／ 印あり。`1e6c770`）：

| ビルド | `index.html` の `<script>` |
|---|---|
| 印なし | `<script type="module" crossorigin src="/assets/index-CrhdFhli.js">` だけ |
| 印あり | `<script src="/theme-init.js">` ＋ module の 1 本 |

## 6. 品質チェック（§7.3）

1 本目を `check-artifact-integrity.sh` にして、全数を回した（リリース系の 5 本を除く）。コードの時点は `0a12ab6`。

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=1
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

- **`check-progress-log-index` の赤**は、完了報告があって索引行がまだ無いためである（Phase D で足す。§10 で取り直す）。
- **途中の赤**（直したもの）：
  - `check-code-doc-refs`：指示書の無い `M50-02` を名指していた。「後のサブ」へ直した。
  - `check-ui-japanese-literals`：対応表の注記が日本語の文字列だった（14 行）。ASCII の鍵へ直し、印の床（43）は上げていない。

## 7. 開発者の手動確認（§7.1-4）＝**2026-11-04 実施・すべて OK**

- **開き方**：`pnpm run dev`（開発サーバ）で行う。ゲートはリリースのビルドでは閉じている。

| # | 確認 | 結果 |
|---|---|---|
| (a) | OS を暗い設定にして開くと暗い配色で始まり、白い画面が一瞬出ないこと | OK（2026-11-04 開発者） |
| (b) | 設定画面で明るい ／ 暗い ／ OS に従うを切り替え、再読み込みしても保たれること | OK（2026-11-04 開発者） |
| (c) | **共通ヘッダの仮置きの反転を見て、残すか（設定画面だけにするか）を決める**（外すなら `Header.tsx` の配置の 1 行と import の 1 行を本サブの中で消す） | **残す**（太陽 ／ 三日月のアイコン。2026-11-04 開発者） |
| (d) | 明るい配色で、今の画面の見え方が大きく変わっていないこと。承知の変化は次のとおり（レビュー 中-2 で列挙し直した）。<br>・文字の既定（黒 → `--foreground`）と、色を指定しない枠（gray-200 → `--border`）<br>・`muted-foreground` が少し濃い（slate-500 → 明度 40%）・`destructive` が red-500 相当 → red-700<br>・`secondary` ・`input` が slate-200 ・300<br>・16 ページの地は `bg-slate-50` → `bg-muted/40`（ほぼ同じ色）<br>・ヘッダのナビ ・利用者 ・言語の文字は slate-600 → `muted-foreground`（明度 34.5% → 40%、少し薄い）、スマホのメニューの文字は slate-700 → `foreground`、ロゴは slate-800 → `foreground`（少し濃い）<br>・フッタの選ばれていない文字は slate-500 → `muted-foreground`（46.9% → 40%、少し濃い）<br>・値が同じなのは `text-info` ／ `bg-info`（＝blue-600）・`bg-card` ・`border-border` だけ | OK（2026-11-04 開発者。設計伝達レポート §2-2 の値の変化も含めて） |
| (e) | 暗い配色で QR が読み取れ、書き出しが明るい色で出ること | OK（2026-11-04 開発者） |

- **★暗い配色では、多くの画面に明るい部品が混ざって見える**（生の色 1,857 件は後のサブで置き換える＝§1.3）。
- **★さらに、生の `bg-white` の上で文字色を指定せずに継いでいる要素は、白地に白で読めない**（`body` が `text-foreground` を持つため。レビュー 低-7）。
  - 例：設定画面の各節の見出し。
  - 配色の 3 択そのもの（本サブで足した行）は意味の色で書いてあるので読める（レビュー 中-1）。
  - ヘッダの反転も読める。

## 8. 既知の影響 ・判断

- **E2E のビルドでゲートを開いた**（推測で進めた判断）。
  - E2E は `vite preview`（本番と同じビルド）を配るため、開発サーバの判定（`DEV`）だけでは、E2E で暗い配色を確かめられない。
  - そこで `Makefile` の `e2e-build` に `VITE_THEME_SWITCH=1` を付けた。
  - リリースの各ターゲット（`build` ・`build-windows` ・`build-darwin` ・`build-linux`）は `web/dist` を自分で組み直すので、E2E で組んだ `dist` がリリースに混ざることは無い。
  - 既存の spec は Playwright の既定（`colorScheme: light`）のまま明るい配色で走る。
- **`vite.config.ts` は `theme.ts` を import しない**（`browser-storage` を引き、node で読めないため）。そのため印の文字列を 2 か所に持つ。揃っていることは `theme.test.ts` が見る。
- **対応表の注記は ASCII の鍵にした**（`hover-strong` 等。意味はファイルの冒頭のコメント）。日本語の文字列で書くと `check-ui-japanese-literals.sh` に当たり、`i18n-allow` の印の床も上がるため。
- **QR の白い地の `bg-white`** は、生の色のまま残した（替わってはいけない色）。対応表の例外 `qr-exception` に記した。
- **全数の E2E の後に入れたコミット**（`95cd9b9`）は、コメント ・テスト ・対応表のデータだけである（ランタイムの振る舞いは変えない）。

## 9. レビューと取り込み（Phase B ・C）

- **レビュー報告書**：`docs/progress/m50-01-review.md`（fresh subagent。往復は初回の 1 回）。
- **指摘**：高 3 ・中 2 ・低 8。
- **採否**：
  - 採用：高-1 ・高-2 ・中-1 ・中-2 ・低-1 ・低-2 ・低-3 ・低-4 ・低-6 ・低-7 ・低-8。
  - 高-3 は工程で埋める（手動確認は開発者の手番）。
  - 低-5 は一部採用。
  - 採否と理由は、報告書末尾の「取り込み結果（自動トリアージ）」にある。
- **「高」の不採用は 0 件**。
- **取り込みのコミット**：`1e6c770`。取り込みの後に段 (ii) を回し直した（§5.4）。

## 10. 報告を書いた後の検査

本報告 ・レビュー報告書 ・設計伝達レポート ・`progress-log` の索引行を書き終えた後に回した（索引行は `31327fd`）。

```
check-progress-log-index EXIT=0      # OK  検査した 223 件すべてが progress-log に現れる(ALLOW 除外 22 件)
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0           # 結果: 型に無いファイルなし
check-stop-discipline EXIT=0
check-doc-refs EXIT=0
check-md-emphasis（本報告 ・m50-01-review.md ・設計伝達レポートの 3 本） EXIT=0   # 検出: 0 行
```

- `check-md-emphasis` は 1 回目に本報告の 1 行（`**★例外＝OD（灰）**は`）で検出 1 行だった。閉じの `**` の直前の約物を強調の外へ出して直した。
- 本節を書いた後にも、同じ 6 本を回し直した（コミットの直後。結果は同じ）。

## ■ 併せて更新が要るもの

- **CHANGE**：設計卓が受理の手番で起票する（`DES-005` に配色の節 ・設定 ・ヘッダ ／ 台帳 #15 の番号）。本サブは番号を消費していない。
- **台帳**：`web/CLAUDE.md` §1 の #15 の「CHANGE 未採番」を、設計卓が番号で埋める。
- **マイグレの連番**：消費なし。
- **版を上げた文書**：なし。
- **`progress-log` の索引行**：足した（`31327fd`。検査の結果は §10）。
- **設計伝達レポート**：作った（`docs/handover/design-reports/20261104-m50-01-design-exceptions.md`。§2 の裁定 2 件 ・followup の原稿 1 件）。
- **followup の原稿**：`browser-storage-check-misses-web-public`（新規）を設計伝達レポート §4-2 に置いた。`followup-backlog.md` は編集していない（`D-838`）。
