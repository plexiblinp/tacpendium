# M50-01 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `010d439..fdcef5e`（9 コミット）／ 完了報告 `docs/progress/M50-01-completion-report.md` |
| 指示書 ・チェックリスト | `docs/instructions/M50-01-theme-foundation.md` v1.0.0 ／ `docs/instructions/reviews/M50-01-review-checklist.md` v1.0.0 |
| レビュー日 | 2026-11-04 |

## 総評

仕組みの中心はよくできている。`.dark` を `@layer` の外へ出す直し方、`public/theme-init.js` による描画の前の適用（CSP の `script-src 'self'` に合わせて別ファイルにした判断）、`useSyncExternalStore` による状態の一本化、ゲートの 2 か所化と、それを見張るテスト。最重要ゲートの (1)(2)(5) はコードと破壊確認で裏付けられている。

一方で、ゲート (3)「意味の色の組み合わせが AA を満たし、検査が見張る」には穴がある。検査対象の 39 組はすべて AA を満たす。しかし、対応表どおりに置き換えると実際に生まれる組の中に、AA 未満になるものがある。明るい配色の `text-destructive` ／ `bg-destructive-subtle` は 4.42、暗い配色の `text-muted-foreground` ／ `bg-secondary` は 4.03 である。前者は、今の画面で AA を満たしている「`bg-red-50` の上の `text-red-700`」（21 箇所）を、置き換えによって AA 未満へ下げる。後のサブはこの表をそのまま写すため、`M50` の完了前に直す必要がある。

ほかに、`index.css` のコメントと完了報告に、強度色 OD の値の出所を誤って書いた記述がある（高）。設定画面に新しく足した 3 択は、暗い配色では現在値の文字が白地に白で読めない（中）。

## 設計準拠性レビュー結果

| # | 項目（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1-1 | §3.3-1〜2 の実査 | ◎ | 件数は 1,910 ／ 161 ／ 148（着手時）→ 1,857 ／ 154 ／ 147（後）で、コマンドつき。原因の確定（`@layer base` ＋ `content` に `dark` が無い）も、後から `@layer` へ戻しても残る事情まで書いてある |
| 1-2 | `.dark` が出力に残り、トークンが替わる | ◎ | 自分で `pnpm exec tailwindcss -i src/index.css` を回し、出力に `.dark {` が 1 件あることを確かめた（EXIT=0）。破壊確認 1 は `blocklist` で元の状態を再現しており妥当 |
| 1-3 | `body` ・`*` の基底のスタイル | ◎ | `@layer base` に `* { border-border }`、`body { bg-background text-foreground }` |
| 1-4 | 状態 ・既定 `system` ・OS の追随 ・専用ヘルパ ・壊れた値 | ○ | `theme.ts` の `normalizeThemePreference` ／ `loadThemePreference` ／ `createLocalStorageHelper` 経由で、要件を満たす。気になる点は低-2 ・低-6 |
| 1-5 | 描画の前の決定 ・読めないとき | ◎ | `theme-init.js` は同期の classic script として `head-prepend` で差し込まれ、try-catch で囲んで `system` へ倒す。`theme-init.test.ts` が、`theme.ts` と同じキー ・値の集合であることと、実行結果の 6 通りを見る |
| 1-6 | 台帳 #15 ・#14 `CHANGE-288` ・他行不変 | ◎ | diff は #14 の根拠の列と #15 の行、それに脚注 1 行の追加だけ。`check-browser-storage-keys.sh` は EXIT=0（自分でも実行） |
| 2-1 | 意味の色の一覧 ・明暗の値 ・強度色の色相 | ○ | 一覧と値はある。色相は cyan ／ yellow ／ red ／ gray で保たれている。**ただしコメントと報告の記述が OD の値と食い違う（高-2）** |
| 2-2 | 対応表の行き先 0 件 ・slate ／ gray の揃え | ○ | `theme-color-map.test.ts` が走査で 0 件を保ち、slate ／ gray は同じ行き先へ寄せてある。**ただし行き先どうしの組み合わせのコントラストを見ていない（高-1）** |
| 2-3 | コントラスト検査（明暗 ・AA 未満で赤 ・`muted-foreground` の是正） | △ | 検査はあり、破壊確認 2 で赤になる。`muted-foreground` も 4.34 → 5.58 へ直っている。**しかし `CONTRAST_PAIRS` は、対応表が生む組の一部しか持たない。実在する組に AA 未満が 2 つ残る（高-1）** |
| 2-4 | 対応表の置き場（§9.4-3 (b)） | ◎ | `web/src/lib/theme-color-map.ts` に置かれ、`index.css` と `tailwind.config.js` のコメントから指されている |
| 3-1 | 設定の 3 択 ・ヘッダの仮置き（§9.4-1 (a) ・§9.4-2 (a)） | ○ | ゲートは決定どおりで、ヘッダは反転アイコン。外すときに消すのは配置の行と import の 2 行（とコメント 1 行）である。指示書の「配置の 1 行」とは import の分だけ違うが、報告に明記されているので許容する。**3 択の select に暗い配色で読めない問題がある（中-1）** |
| 3-2 | 置き換えの範囲（§4.5） | ◎ | 置き換えたのはオーバーレイ 3 件、Header ・Footer、16 か所の `<main>` の行、`App.tsx` の読み込み中だけ。`SettingsSectionBasic` と `QRCodeModal` への変更は §4.4 ・§4.6 の範囲内 |
| 3-3 | Sonner ・QR ・書き出し | ◎ | Sonner は `theme={resolved}`。QR は `bg-white p-2` で包み、色を明示した。E2E (4) は MutationObserver で書き出しのホストの計算後の色を取っており、よい |
| 3-4 | 文言の直書き ・新規依存 | ◎ | `check-ui-japanese-literals.sh` は EXIT=0（自分でも実行）。`package.json` ・`go.mod` は変わっていない |
| 4-1 | 段 (ii) の全数 | ○ | Go（debug）・Vitest 全数 ・E2E 全数 ・常設の検査それぞれに EXIT= と件数がある。コードの時点のずれ（`9d8f516` ／ `95cd9b9`）も説明されており、自分で `95cd9b9` の diff を見てランタイムの変更が無いことを確かめた。体裁の点は低-5 |
| 4-2 | 破壊確認 3 つ ・`git status --short` | ○ | 3 つとも 1 か所ずつ壊し、赤の出力を貼っている。`git status --short` は「出力は空」と文で書いてあり、出力そのものは貼られていない（軽微） |
| 4-3 | 開発者の手動確認（§7.1-4） | × | **未実施**（§7 は「未」のまま）。ヘッダを残すかの判断もまだない（高-3） |
| 4-4 | `migrations/` ・Go ・`docs/design/` ・`followup-backlog.md` を変えていない | ◎ | `git diff --stat 010d439` で確かめた。Go ・`migrations/` ・`docs/` 配下は完了報告 1 本だけ |
| 4-5 | Plan の承認の引用 ・progress-log の索引行 | △ | §0 に §9.4 の 3 点の決定がある。**progress-log の索引行と設計伝達レポートはまだない**（Phase D 待ち。`check-progress-log-index` EXIT=1 は報告に明記されている。高-3） |

`E-225`：`git diff --stat 010d439` を見た。新規のファイル（`theme*.ts` ・`theme-init.js` ・`ThemeToggle*` ・`useTheme.ts` ・`stub-match-media.ts` ・E2E spec ・完了報告）には deletions が付いていない。既存のテスト（`Header.test.tsx` ・`Footer.test.tsx`）の書き換えは、部分一致からクラス単位の一致に変えたもので、検査は強くなっている。

## 設計準拠性以外の指摘事項

- **ゲートの条件が 2 か所で厳密には同じでない**（低-1）。`theme.ts` は `import.meta.env.DEV || import.meta.env.VITE_THEME_SWITCH === "1"` で判定し、`vite.config.ts` は `command === "serve" || process.env.VITE_THEME_SWITCH === "1"` で判定する。コメントには「同じ条件（`isThemeSwitchEnabled`）で決まる」とあるが、次の 2 つの場合に食い違う。
  - `web/.env*` に印を書いた場合。`import.meta.env` にだけ載り、`process.env` には載らない。
  - `vite build --mode development` の場合。DEV は真になるが、command は `build` である。
  - どちらも、theme.ts のコメント自身が警告している「切り替えは出るのに白く光る」状態になる。今の経路（Makefile の前置き）では起きない。
- **購読の通知が N² になる**（低-2）。`subscribeTheme` は購読者ごとに `matchMedia` のリスナを足し、各リスナの `refresh()` が全購読者へ通知する。今はヘッダ ・設定 ・Toaster の 3 つで実害はない。モジュールで 1 つのリスナにまとめる形が素直である。
- **セキュリティ**：`theme-init.js` は `localStorage` の値を、固定の 3 値と照合してから使う。DOM への反映もクラスの切り替えと `colorScheme` だけである。注入の余地はない。CSP にも適合する。問題なし。

## 推奨修正（優先度別）

- 高（M50完了前に修正必須）:
  - **高-1 対応表どおりに置き換えると、AA 未満の組が生まれる。検査の組の一覧もそれを拾わない。**
    - 次の値は、自分で `index.css` の値から WCAG の式で計算した。

      | 文字 ／ 地 | 明るい | 暗い |
      |---|---|---|
      | `destructive` ／ `destructive-subtle` | **4.42** | 5.84 |
      | `destructive` ／ `muted` | **4.41** | 5.28 |
      | `muted-foreground` ／ `secondary` | 4.96 | **4.03** |

    - 実在の例は次のとおり。
      - `bg-red-50` と同じ className に `text-red-600` ／ `text-red-700` ／ `text-red-500` を持つ行は 21 件ある。例：`GameUpdateBanner.tsx:36`、`MyComboPage.tsx:375`。対応表はこれを `text-destructive` ／ `bg-destructive-subtle` へ寄せる。そのため、今は AA を満たしている red-700 on red-50 が、明るい配色でも AA 未満へ下がる（回帰）。
      - `bg-slate-200` と `text-slate-500` ／ `text-slate-600` の組。例：`AddComboToCompareModal.tsx:129`、`ComboListPage.tsx:198`、`ComboDetailHeader.tsx:52`。これは `bg-secondary` と `text-muted-foreground` になり、暗い配色で 4.03 になる。
    - 原因は、`CONTRAST_PAIRS` が「`<x>-foreground` ／ `<x>`」と「DEFAULT ／ background ・card」しか持たないこと。対応表が実際に作る「DEFAULT の文字 ／ 同じ群の `-subtle` の地」や「`muted-foreground` ／ `secondary`」の組を持っていない。
    - 修正の方向は 2 つある。
      - (a) 値を直す。例：明るい配色の `--destructive` を red-700 寄りへ。暗い配色の `--secondary` か `--muted-foreground` を調整する。
      - (b) 対応表で、`-subtle` の地の上の文字を `-subtle-foreground` へ寄せる規則にし、`text-muted-foreground` を `bg-secondary` の上に置かない規則にする。
    - どちらの場合も、`CONTRAST_PAIRS` に「各群の DEFAULT ／ `-subtle`」と「`muted-foreground` ／ `secondary` ・`accent` ・`popover`」を足し、検査が見張るようにすること。
    - チェックリスト §6「意味の色の組み合わせに AA 未満が残る」に当たる。
  - **高-2 強度色 OD の暗い配色の値について、コメントと報告の記述が実装と食い違う。**
    - `web/src/index.css` の `.dark` には「強度色: 色相を保ち、地を 950、文字を 200、枠を 800、hover を 900 にする」とある。完了報告 §2.5 も「暗い配色では地を 950、文字を 200 にした」と書いている。
    - 実際の OD の値は次のとおりで、950 ／ 800 ／ 900 の規則に当たらない。
      - `--strength-od`：`215 27.9% 16.9%`＝gray-800
      - `--strength-od-border`：`215 13.8% 34.1%`＝gray-600
      - `--strength-od-hover`：`216.9 19.1% 26.7%`＝gray-700
    - 灰色の 950 は地として暗すぎる、という判断なら妥当である。その場合は例外としてコメントに書くこと。
    - コメントと実装の食い違いは、テストでも型でも検出できない。後のサブが「規則」として写すため、高に置く。
  - **高-3 完了の条件のうち、未了のものがある**。工程（Phase C ・D）の後段で埋まる予定なので、受理の前に埋まっていることを確かめる。
    - (1) §7.1-4 の手動確認 (a)〜(e)。とくに (c) のヘッダを残すかの判断と、外すと決めたときの 2 行の削除。
    - (2) `progress-log.md` の索引行と、`check-progress-log-index.sh` の取り直し。
    - (3) 設計伝達レポート（§1 の一覧 ・対応表 ・as-built ／ §4 の件数）。
    - (4) 完了報告 §1.1 の最終の変更統計。今は「Phase D-0 で最終のもの」のまま。実測は `49 files changed, 2176 insertions(+), 121 deletions(-)`。
- 中（M51着手と並行可）:
  - **中-1 設定画面に新しく足した配色の 3 択が、暗い配色で読めない。**
    - `SettingsSectionBasic.tsx` の select は `bg-white border-slate-300` で、文字色を指定していない。Tailwind の preflight で `select` は `color: inherit` になる。暗い配色では `body` の `--foreground`（ほぼ白）を継ぐため、白地に白の文字で現在値が見えない。
    - 見出しの `<h2>` も同じ理由で、`bg-white` の section の上で白文字になる。
    - これは暗い配色から戻るための操作そのものである。開発者の手動確認 (b) で最初に当たる。
    - 新しく書く行なので、生の色ではなくトークンで書くことを勧める（例：`border-input bg-background`）。少なくとも select には文字色を明示する。
    - 生の色を新しく足すことは、対応表のテストでは咎められない（既知のクラスのため）。そのため件数（1,857）にも黙って加わる。
  - **中-2 完了報告 §7 (d) の「ヘッダ ・フッタは同じ値のトークン」は正しくない。**
    - Header の `text-slate-600`（明度 34.5%）と Footer の `text-slate-500`（46.9%）は、どちらも `text-muted-foreground`（40%）になった。ロゴの `text-slate-800` は `text-foreground`（slate-950 相当）になった。
    - 値が同じなのは `text-info` ／ `bg-info`（＝blue-600）と `bg-card` ／ `border-border` だけである。
    - 開発者の手動確認の前提を誤らせるので、変化として列挙し直すこと。
- 低（将来対応）:
  - **低-1** ゲートの条件の不一致（上記）。`vite.config.ts` で `loadEnv(mode, cwd, "VITE_")` を使って印を読む。あわせて、theme.ts のコメントの「同じ条件」を「同じ印を見る（serve ＝DEV とみなす）」へ正確にする。
  - **低-2** `subscribeTheme` の N² 通知（上記）。
  - **低-3** 完了報告 §2.6 の本文は「`text-white` は 60 件」だが、同じ節の表は 59 件である。どちらかに揃える。
  - **低-4** E2E (1) の `toHaveClass` は自動で再試行するので、「`domcontentloaded` の時点で付いている」ことを厳密には示さない。React 側は初回の snapshot で class を付けないので、付いていれば theme-init.js が付けたことになり、実質は成立している。`page.evaluate` で同期に 1 回読む形にすると、意図がそのまま検査になる。
  - **低-5** 段 (ii) の §5.1 は、コマンドの後に `# → EXIT=0` と要約を注記した形で、出力の逐語ではない（`E-125` の文言）。Makefile の `e2e-build` を変えたので、rules-work-map §1.1 の「Makefile を変える」の行に従い、そのターゲットの出力の該当箇所（`VITE_THEME_SWITCH=1 pnpm build` の行）を逐語で貼るのが望ましい。
  - **低-6** 初回の snapshot（`getThemeSnapshot`）は `<html>` を同期しない。class を付けるのは theme-init.js だけである。theme-init.js が読み込めなかった場合（404 等）、設定の 3 択は `dark` を示すのに画面は明るい、という不整合が残る。初回の購読で `applyThemeClass` を 1 回呼ぶと、二重の守りになる。
  - **低-7** 移行期の注意（後のサブの材料）。`body` が `text-foreground` を持ったので、生の `bg-white` の上で文字色を継いでいる要素は、暗い配色で白地に白になる。N-1 の「明るい部品が混ざる」より強く、読めなくなる。設計伝達レポート §4 か対応表の冒頭に、「地を置き換えるときは同じ要素の文字色も同時に」と一言あると、後のサブが迷わない。
  - **低-8** ほかの tab での変更（`storage` イベント）には追随しない。要件にはないので、記録だけ。

## 良かった点

- **推測を事実へ変える手順が丁寧である。** `.dark` が消える原因を出力の実測で確かめた。そのうえで「今は `@layer` へ戻しても残る」という後から分かった事情を報告し、それに合わせて破壊確認 1 を `blocklist` で組み直した。壊し方を検査の実態に合わせる姿勢は、破壊確認の模範である。
- **CSP を見て、インラインのスクリプトをやめた判断。** Report-Only の今でも、将来の enforce を見越して `script-src 'self'` に適合させた。
- **検査の死角を自分で塞いだ。** `check-browser-storage-keys.sh` が `public/` を見ないことに気づいた。`theme-init.test.ts` で、文字列の同期と実際の実行の両方を押さえた。
- **ゲートの 2 か所と Makefile の印が揃っていることを、テストで見張っている。** 加えて、リリースのビルドの `index.html` に差し込みがないことをビルドの実測で示した。
- **対応表を、検査付きのデータとしてコードに置いた。** 0 件を機械で保つ形で、後のサブの製造が迷わない。注記を ASCII の鍵にして、日本語の文字列の床を上げなかった配慮もよい。
- **Header ・Footer のテストを、部分一致からクラス単位の一致に変えた。** `hover:text-info` との取り違えを防ぎ、検査が強くなった。
- **E2E (4) で、書き出しのホストの計算後の色を MutationObserver で取った。** 「暗い配色で書き出しても明るい」をそのまま検査にしている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー担当が実行したもの（すべて読み取り ・実行系）：
  - `check-artifact-integrity` ／ `check-browser-storage-keys` ／ `check-ui-japanese-literals` ／ `check-import-order` ／ `check-enum-sync` ／ `check-code-doc-refs`。いずれも EXIT=0。
  - テーマに関係する Vitest 8 ファイル：EXIT=0、Test Files 8 passed、Tests 149 passed。
  - `tailwindcss -i src/index.css`：EXIT=0、`.dark {` が 1 件。
  - 高-1 の比は、`index.css` の値をスクラッチのスクリプトで計算した（`theme-contrast.ts` と同じ式）。
  - E2E の全数は回していない。
- 中-1 の「白地に白」は、preflight の `color: inherit` と CSS のカスケードからの判定である。実機の表示では確かめていない。

## 取り込み結果（自動トリアージ）

取り込みのコミットは `1e6c770`（製造が Phase C で記入）。

| ID | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 | **採用** | 指摘の 3 組を自分で再現した（`CONTRAST_PAIRS` を広げると、ちょうどこの 3 組が赤になった）。<br>**値を直した**（方向 (a)）：明るい `--destructive` を red-700 にし、`-subtle-foreground` を red-800 にした。暗い `--muted-foreground` は明度 65.1% → 72% にした。<br>**検査の組を広げた**：各群の DEFAULT ／ `-subtle` ・`background` ・`card` ・`muted`、`foreground` ・`muted-foreground` ／ `secondary` ・`accent` ・`popover`。39 組から 55 組に増え、Vitest は 114 件がすべて通った。<br>方向 (b)（対応表の規則を変える）は採らなかった。`bg-red-50 text-red-700` のような実在の組を、値の側で満たす方が後のサブの迷いが少ないため |
| 高-2 | **採用** | OD（灰）は規則の例外であると `index.css` のコメントに書いた。gray-950 は `--background` とほぼ同じ色で、ボタンが背景に溶けるためである。完了報告 §2.5 も直した |
| 高-3 | **採用（工程で埋める）** | (2) 索引行 ・(3) 設計伝達レポート ・(4) 最終の変更統計は Phase D ・D-0 で埋める。<br>(1) 手動確認 (a)〜(e) は開発者の手番である（完了報告 §7 に記入欄を置いた。製造は代行できない）。**不採用ではない** |
| 中-1 | **採用** | 新しく書いた select と label を意味の色（`border-input bg-background text-foreground` ／ `text-foreground`）で書き直した。<br>節の見出し `<h2>` ・節の `bg-white` は既存の行であり、§4.5 の外のため触っていない。暗い配色では白地に白になる。ヘッダの反転は読めるので、戻る手段は残っている。完了報告 §7 に注意として書いた |
| 中-2 | **採用** | 完了報告 §7 (d) を、変化の列挙に直した |
| 低-1 | **採用** | `vite.config.ts` の判定を `command === "serve" ‖ mode === "development" ‖ loadEnv(…).VITE_THEME_SWITCH === "1"` にした。`theme.test.ts` の同期の検査も足した。ビルドの実測（印なし ／ 印あり）を取り直し、ゲートが保たれていることを確かめた |
| 低-2 | **採用** | OS の設定 ・`storage` の購読を、購読者の数に依らず 1 本にした。「3 人の購読者へ 1 回ずつ通知する」テストを足した |
| 低-3 | **採用** | 完了報告 §2.6 を「着手時 60 件、今 59 件（Footer の 1 件を置き換えた）」に直した |
| 低-4 | **採用** | E2E (1) で、`<head>` の先頭が同期の classic script `/theme-init.js` であることと、DOMContentLoaded の時点の dark を、同期の 1 回の読み取りで見る形にした |
| 低-5 | **一部採用** | `Makefile` の `e2e-build` の出力の該当行を、完了報告 §5.4 に逐語で貼る。<br>コマンドの後に要約を注記する形は、本プロジェクトの既存の完了報告と同じ（製造 CLI の「EXIT と失敗件数を貼る」形）なので、そのままにする |
| 低-6 | **採用** | 最初の購読で `applyThemeClass` を 1 回呼ぶ。テストを足した |
| 低-7 | **採用** | 対応表の冒頭のコメントに「地と文字を同じ要素で同時に替える」を足した。設計伝達レポート §4 にも書く |
| 低-8 | **採用** | `storage` イベントで他のタブの保存に追随する。テストを足した |

- **「高」の不採用は 0 件**（エスカレーションなし）。
- **再レビューは行っていない**（往復は初回の 1 回のみ）。取り込みの後に段 (ii) を回し直した（完了報告 §5.4）。
