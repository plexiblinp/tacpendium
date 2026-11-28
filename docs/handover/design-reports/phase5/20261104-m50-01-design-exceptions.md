# 設計伝達レポート（例外レポート） — `M50-01`（ダークモードの仕組み＝テーマの切り替え ・保存 ・意味の色 ・土台の色）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-04。`/ipf M50-01` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M50-01-theme-foundation.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m50-01`**（push 済み）。着手基点 `010d439`。コードの最終は `1e6c770`（レビューの取り込み） |
| 関連 | 完了報告 `docs/progress/M50-01-completion-report.md` ／ レビュー `docs/progress/m50-01-review.md` |
| レビュー集計 | **高 3 / 中 2 / 低 8 ＝ 全 13 件。採用 11 ／ 工程で埋める 1（高-3）／ 一部採用 1（低-5）／ 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）** |
| CHANGE / マイグレ / 依存 | CHANGE 要（§6）／ マイグレ 0 ／ 新規依存 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` の差分 0。`Makefile` は 1 行変えた（§2-1） |
| Plan の承認 | 2026-11-04（対話）。§9.4-1 **(a) 閉じておく** ／ §9.4-2 **(a) アイコンで反転** ／ §9.4-3 **(b) コードにも置く**（3 点とも設計卓の推し） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **最重要は §1-1（意味の色の一覧）・§1-3（ゲートの as-built）と §2-1（E2E のビルドでゲートを開いた）・§2-2（明るい配色で値を変えた範囲）。**
- **§2 の項目は 2 件**（裁定を要する）。
- **開発者の手動確認（§7.1-4）は 2026-11-04 に (a)〜(e) すべて OK。共通ヘッダの反転は残す**（§4-1）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 意味の色（トークン）の一覧

- **正本**：値は `web/src/index.css`（`:root`＝明るい ／ `.dark`＝暗い）、Tailwind の名前は `web/tailwind.config.js`。
- **形**：全色が `hsl(var(--x) / <alpha-value>)` である（`bg-muted/40` のような不透明度の指定が効く）。

| 群 | Tailwind の名前 | 用途 |
|---|---|---|
| 土台（既存） | `background` ・`foreground` ・`card` ・`popover` ・`primary` ・`secondary` ・`muted` ・`accent` ・`border` ・`input` ・`ring`（＋各 `-foreground`） | 地 ・文字 ・枠 |
| 土台（追加） | `overlay` | モーダルの背後の暗幕 |
| 状態の群 | `info` ・`success` ・`warning` ・`destructive` ・`highlight`。それぞれ `DEFAULT` ・`foreground` ・`subtle` ・`subtle-foreground` ・`border` を持つ | 情報（青）・成功（緑）・警告（琥珀）・エラー（赤）・強調（紫） |
| 別名 | `provisional`（＝`warning` の値）・`final`（＝`highlight` の値） | 仮登録 ／ 本登録の印 |
| 強度色 | `strength-light` ・`-medium` ・`-heavy` ・`-od`。それぞれ `DEFAULT`（地）・`foreground` ・`border` ・`hover` を持つ | 弱＝水色 ／ 中＝黄 ／ 強＝赤 ／ OD＝灰（`DES-005` の色相を保つ） |

- **値の規則**：Tailwind の既定のパレットの HSL を写した。
  - 明るい：状態の群は 600〜700 の塗り ／ 50 の薄い地 ／ 700〜900 の文字 ／ 300 の枠。`destructive` は red-700。
  - 暗い：状態の群は 400 の塗りに暗い文字 ／ 950 の薄い地 ／ 200 の文字 ／ 800 の枠。強度色は地 950 ・文字 200 ・枠 800 ・hover 900。
  - **★例外＝OD の暗い値**：地 gray-800 ・枠 600 ・hover 700。gray-950 では背景に溶けるため。
- **コントラスト**：文字として使う 55 組が、明るい ・暗いの両方で AA（4.5:1）を満たす。最小は明るい 4.57 ／ 暗い 4.99。
  - 組の一覧は `web/src/lib/theme-contrast.ts` の `CONTRAST_PAIRS`、検査は `theme-contrast.test.ts`。
  - 名前 ・値 ・比の全表は完了報告 §2.5。
- ⇒ **`DES-005` §8（色は実装時に決める）に「配色（テーマ）」の節を設け、上の名前の一覧 ・値の規則 ・AA の基準（`D-1247` D）を明文化してほしい。** 値そのものは `index.css` を正本として名指すだけで足りる（設計書に写すと二重になる）。

### §1-2 生の色 → 意味の色の対応表（§9.4-3 (b)）

- **正本**：`web/src/lib/theme-color-map.ts`（147 種類。振り分けの規則は冒頭のコメント）。
- **検査**：`theme-color-map.test.ts` が `web/src` のテスト以外の `*.ts(x)` を走査する。表に無い生の色のクラスが 1 件でもあれば赤になる（行き先の無いクラス 0 件を機械で保つ）。
- **規則の要点**：
  - 灰色の文字：300〜600 → `muted-foreground` ／ 700〜900 → `foreground`。
  - 灰色の地：50 → `muted/40` ／ 100 → `muted` ／ 200〜300 → `secondary` ／ 600〜700 → `primary`。
  - 灰色の枠：100〜200 → `border` ／ 300 以上 → `input`。
  - `bg-white` → `card` ／ `text-white` → 組になる地の `-foreground` ／ `bg-black` → `overlay`。
  - 色相：blue ・sky ・cyan → `info` ／ green ・emerald → `success` ／ amber ・yellow ・orange → `warning` ／ red ・rose → `destructive` ／ purple ・violet ・indigo → `highlight`。
  - 群の中の段：地 50〜200 → `-subtle` ／ 地 500 以上 → DEFAULT ／ 文字 800 以上 → `-subtle-foreground` ／ 文字 700 以下 → DEFAULT。
- **場所で決まる例外**：
  - `ControllerButton.tsx` の `TONE_STYLES` の中だけ、16 クラスを `strength-*` へ寄せる（`overrides`。同じファイルの危険ボタンは `destructive`）。
  - `QRCodeModal` の QR の白い地は置き換えない（注記 `qr-exception`）。
- **★後のサブへの注意**（レビュー 低-7）：地と文字は同じ要素で同時に替えること。`body` が `text-foreground` を持つので、生の `bg-white` の上で文字色を継いでいる要素は、暗い配色で白地に白になる。
- ⇒ **`SUPP-001` か `DES-005` §8 に「生の色は使わず意味の色で書く ・対応表の正本は `theme-color-map.ts`」の 1 行を置いてほしい。** 表そのものは写さない（二重になる）。

### §1-3 テーマの状態 ・保存 ・描画の前の適用 ・ゲート（as-built）

- **状態**：`light` ／ `dark` ／ `system`。保存が無い ・読めない ・壊れた値なら `system` で、`prefers-color-scheme` に従う。
  - OS の変更と他のタブの保存（`storage` イベント）に追随する。
  - 正本は `web/src/lib/theme.ts`。React は `useSyncExternalStore`（`web/src/hooks/useTheme.ts`）で読む。
- **保存**：localStorage の `ui-theme-v1`（台帳 `web/CLAUDE.md` §1 の #15）。書き手は `setThemePreference` の 1 本。
- **描画の前の適用**：`web/public/theme-init.js`（同期の classic script）を `<head>` の先頭から読む。
  - **★インラインにしなかった理由**：本体の CSP は `script-src 'self'` である（`internal/api/middleware/security_headers.go:29`、今は Report-Only）。
- **切り替えの置き場**：
  - 設定画面の基本設定にある言語の直後に `<select>` の 3 択を置いた。即時に反映し、保存ボタンは経由しない。
  - 共通ヘッダは `<ThemeToggle />` を言語メニューの直前に 1 行で置いた（`Header.tsx`）。押すたびに反転し、明示の値を保存する。
- **ゲート（§9.4-1 (a)）**：条件は `isThemeSwitchEnabled`＝`import.meta.env.DEV ‖ VITE_THEME_SWITCH === "1"`（`theme.ts`）。
  - `vite.config.ts` の `themeInitScript` も同じ判定にしている（serve ‖ `mode === "development"` ‖ `loadEnv` の印）。
  - 閉じているときは、切り替えを描画せず、`theme-init.js` のタグも差し込まない。明るい色に固定される。
  - **開け方（M50 の最後のサブ）**：`THEME_SWITCH_ENABLED` を true に固定し、`themeInitScript` の `apply` と `Makefile` の `e2e-build` の印を外す。
- **Sonner**：`theme` にテーマの解決後の値を渡す（旧 `light` 固定）。
- **QR**：`bgColor="#ffffff"` ・`fgColor="#000000"` を明示し、`bg-white p-2` の白い地で包む。
- **書き出し**：変更なし。class を持たずインラインの hex だけで色を持つ。暗い配色で書き出しても、ホスト ・文書の背景は白、文字は `#1b1f24` である（E2E `m50-01-theme.spec.ts` の (4)）。
- ⇒ **`DES-005` §5.16（設定）に配色の 3 択を、§4.1（ヘッダ）に配色の反転を（§4-1 の開発者の判断で残す場合）書き足してほしい。** `DES-002` に `theme-init.js` と CSP の関係を書くかは設計卓の判断。

### §1-4 `.dark` が出力から消えていた原因と直し方

- **原因**：Tailwind 3 は、`@layer base` の中の規則のうち、`content` に現れないクラスの規則を出力から外す。着手前は `content` に文字列 `dark` が無く、出力の `.dark {` は 0 件だった（RESEARCH の推測を事実にした）。
- **直し方**：`.dark` を `@layer` の外へ出した。
  - 今は `theme.ts` が `"dark"` を持つので、`@layer` の中でも残る。ただし `content` の走査に依存しない形にしておいた。
  - 破壊確認では、`@layer` へ戻すことに加えて `blocklist: ["dark"]` を足し、元の状態を再現した。
- ⇒ 設計書への反映は不要（実装の詳細）。§7 の教訓の候補。

---

## §2 契約・設計に反する独自判断

### §2-1 E2E のビルドでゲートを開いた（指示書 §9.4-1 (a) の「開発のビルドか隠しの設定でだけ開く」の外）

- **何に反したか**：指示書 §9.4-1 (a) ・Plan の「開発サーバでだけ開く」。
- **なぜ**：E2E のスタックは開発サーバではなく `vite preview`（本番と同じ `pnpm build` の成果物）を配る（`web/playwright.config.ts` の webServer。`M24-09c` 追補）。開発サーバの判定（`DEV`）だけでは、§5 の E2E（OS が暗い設定 ・保存 ・書き出し）を 1 本も確かめられない。
- **実装**：
  - `Makefile` の `e2e-build` を `cd web && VITE_THEME_SWITCH=1 pnpm build` にした。
  - リリースの各ターゲット（`build` ・`build-windows` ・`build-darwin` ・`build-linux`）は `web/dist` を自分で組み直し、印を付けない。そのため E2E の `dist` がリリースに混ざることは無い（`theme.test.ts` が `Makefile` を読んで確かめる）。
  - ビルドの実測（完了報告 §5.4）：印なしでは `index.html` に `theme-init.js` が無く、印ありでは在る。
- **副作用**：E2E の embed 配信（本番と同じ Go の静的配信）も同じ `dist` を配る。そのため E2E では「ゲートが閉じている」ことを観測できない。
  - Plan にあった embed の spec 1 本は作っていない。
  - 代わりに単体テストとビルドの実測で確かめた。
- **裁定を求める点**：E2E のビルドでゲートを開くことを受理するか。受理するなら、M50 の最後のサブ（ゲートを外す手番）の指示書に、`Makefile` の印を外すことを含めてほしい。

### §2-2 明るい配色で、承知済みの範囲の外の値も変えた

- **何に反したか**：`D-1247` G ・D で開発者が承知した明るい配色の変化（文字の既定 ・枠 ・薄い文字が少し濃くなる）と、指示書 §7.1-4 (d)「大きく変わっていない」。
- **変えた値**：

| トークン | 変化 | 理由 |
|---|---|---|
| `destructive` | red-500 相当 → red-700 | 白の文字で 3.76、`destructive-subtle` ・`muted` の上で 4.4 ＝AA 未満（`D-1247` D） |
| `secondary` | slate-100 相当（`muted` と同じ）→ slate-200 | 対応表で `bg-gray-200` ・`300` の行き先にするため、`muted` と区別が要る |
| `input` | `border` と同じ → slate-300 | `border-gray-300` の行き先 |

- **見え方への影響**：shadcn/ui の部品は値をそのまま引くので、明るい配色でも見え方が変わる。具体的には、`Button variant="destructive"` が濃い赤になり、`variant="secondary"` ・`Badge secondary` が少し濃い灰、`Input` ・`Select` 等の枠が少し濃くなる。
- **裁定を求める点**：受理するか。却下なら `secondary` ・`input` は元の値に戻し、対応表の行き先を変える必要がある。
- **開発者は手動確認 (d) で見た目を確かめ、OK とした（2026-11-04）。** CHANGE としての裁定は設計卓の手番である。

---

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 出し方 | (a) 閉じておく（リリースのビルドは明るい色に固定） |
| §9.4-2 ヘッダの形 | (a) アイコンで反転（「OS に従う」は設定画面だけ） |
| §9.4-3 対応表の置き場 | (b) コードにも置く（`theme-color-map.ts` ＋ 検査） |
| ブランチ | 着手時は detached HEAD。開発者の許可で `claude/m50-01` を作った |

### §3-2 推測で進めた点（指示書 §9.2 の範囲）

- 名前の細部（`subtle` ・`highlight` ・別名 `provisional` ／ `final`）・値の細部 ・テストの名前 ・ヘッダの反転の見た目（アイコンは押した後の配色＝暗いときは太陽）。
- ゲートの差し込みは Vite のプラグイン（`transformIndexHtml`）にした。`%DEV%` の HTML 置換より確実なため。
- 対応表の注記は ASCII の鍵（`hover-strong` 等）にした。日本語の文字列では `check-ui-japanese-literals.sh` に当たり、`i18n-allow` の床も上がるため。
- 16 ページの `<main>` の枠は `bg-slate-50` → `bg-muted/40`（ほぼ同じ色）。`<main>` に地を持たないページは `body` の `bg-background` で受ける。

---

## §4 設計担当が未把握の残課題 ・申し送り

### §4-1 開発者の手動確認（§7.1-4 (a)〜(e)）＝2026-11-04 すべて OK

- **開き方**：`pnpm run dev`（ゲートが開く開発サーバ）。
- 結果：
  - (a)〜(e) はすべて OK。
  - **(c) 共通ヘッダの仮置きの反転（太陽 ／ 三日月のアイコン）は残す**（`D-1247` B の判断。`Header.tsx` の配置は変えない）。
  - (d) の OK には、§2-2 の明るい配色の値の変化も含まれる。
- ⇒ `DES-005` §4.1 のヘッダの表への追記は「残す」で確定した（§6）。

### §4-2 followup の原稿：`browser-storage-check-misses-web-public`（新規登録）

- **何が起きるか**：`scripts/check-browser-storage-keys.sh` は `web/src` の `*.ts(x)` しか走査しない。そのため `web/public/theme-init.js` の `localStorage` の直の読み取りと `ui-theme-v1` は、検査の外にある。
- **根拠**：同スクリプトの `SRC_DIR="web/src"` と `find … -name '*.ts' -o -name '*.tsx'`。
- **今の守り**：`web/src/lib/theme-init.test.ts`。本文のキー ・値の集合が `theme.ts` と同じであることを見て、jsdom で 6 通り走らせる。
- **割付の候補**：改善レーン。走査に `web/public/*.js` を足し、`DIRECT_ALLOW` に `theme-init.js` を理由付きで足す。
- **新規登録。**

### §4-3 移行期の注意（後のサブの材料。レビュー 低-7 ・中-1）

- **白地に白**：ゲートを開けた開発サーバの暗い配色では、生の `bg-white` の上で文字色を継いでいる要素が白地に白で読めない（例：設定画面の各節の見出し）。
- 本サブが足した配色の 3 択とヘッダの反転は読める。
- 後のサブは、地と文字を同じ要素で同時に替えること（`theme-color-map.ts` の冒頭に書いた）。

### §4-4 後のサブの切り方の材料（画面の群ごとの生の色の件数。本サブの後の HEAD）

- 全体は 1,857 件 ・154 ファイル ・147 種類（着手時 1,910 ・161 ・148）。
- 取り方は完了報告 §3.1。`theme-color-map.ts` は除く。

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

### §4-5 followup `destructive-token-bypassed-in-delete-buttons` の処遇

- 削除ボタンが `bg-red-600` 等の生の色で `destructive` を迂回している件は、対応表で `bg-destructive`（`text-white` → `text-destructive-foreground`）へ寄せる行き先が決まった。
- 置き換えそのものは後のサブ（画面の群）で行う。指示書 §10 の「後のサブへ」の処遇でよい。

### §4-6 リリースの `dist` に、参照されない `theme-init.js` が入る

- `web/public/` の中身は常に `dist` へコピーされる。そのためゲートが閉じたリリースにも `theme-init.js` は入る（`index.html` から参照されないので動かない）。
- 害は無い。`check-release-extraneous.sh` が問題にするかは、リリースの手番で確かめる（本サブでは回していない）。

### §4-7 レビュー 低-5 の一部不採用

- 段 (ii) の要約の注記（`# → EXIT=0`）を、逐語の出力へ置き換えることは採らなかった。既存の完了報告と同じ形だからである。
- `Makefile` の変えた行は、`make -n` の逐語で貼った（完了報告 §5.4）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 010d439 -- internal/ cmd/ migrations/ docs/design/` は空。
- 書き出しの文書 `web/src/features/combo-io/export-layout/` の差分は 0（色は E2E (4) で明るいことを確認）。
- タグの色のパレットは差分 0。§4.5 の外の画面 ・機能の部品の生の色も差分 0（`QRCodeModal` の QR の地だけ）。
- 既存の E2E は明るい配色のまま全数が緑（513 passed、`1e6c770`）。
- `followup-backlog.md` ・`docs-map.md` は差分 0。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-005` §8 に「配色（テーマ）」の節：状態 3 つ ・既定 ＝OS に従う ・保存はブラウザごと ・意味の色の名前の一覧と値の規則 ・AA の基準 ・正本は `index.css` ／ `theme-color-map.ts`（§1-1 ・§1-2）
- [ ] `DES-005` §5.16 の基本設定に配色の 3 択（§1-3）
- [ ] `DES-005` §4.1 のヘッダの表に配色の反転（太陽 ／ 三日月のアイコン。押すたびに明るい ⇄ 暗い。**開発者が残すと決めた**＝§4-1）
- [ ] 書き出しはいつも明るい色 ・QR は白地 ・Sonner はテーマに従う（`D-1247` E ・F）の as-built を、§8 の配色の節に 1 行
- [ ] 台帳 `web/CLAUDE.md` §1 の #15 の「CHANGE 未採番」を番号で埋める（受理の同時反映）
- [ ] §2-1 ・§2-2 の裁定の結果
- 番号は起票時に registry で採番。マイグレは新規作成していない。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映＝設計担当）。

- **Tailwind 3 の `@layer` の中の独自の規則は、`content` に現れないクラスの規則が黙って出力から消える。** テーマの切り替えのように JS が実行時に付けるクラスは、`content` に文字列があるかどうかで残ったり消えたりする。⇒ 状態のクラスの規則は `@layer` の外へ置き、出力に残ることを E2E（計算後の色）で見張る。
- **「開発サーバでだけ開く」ゲートは、本番と同じビルドを配る E2E では観測できない。** ⇒ ゲートを指示するときは、E2E で開く手段（ビルドの印）と、閉じていることの確かめ方（単体 ・ビルドの実測）を同時に決める。
- **検査スクリプトの走査範囲（`web/src` の `*.ts(x)`）の外にファイルを置くと、規約の検査が黙って外れる。** ⇒ `public/` ・設定ファイルへ規約の対象を置くときは、走査範囲を確かめ、外なら代わりのテストを置いて申し送る。
- **コントラストの検査は、トークンの定義の組だけでなく、対応表が実際に作る組も持たないと、置き換えの後に AA 未満が生まれる**（レビュー 高-1）。⇒ 対応表と検査の組を同じ規則から作る。
