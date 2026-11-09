# M50-06 完了報告 — ダークモードのゲートを開ける（配色の切り替えをリリースのビルドに出す ・見張りを全体へ）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M50-06-open-theme-gate.md` v1.0.0 |
| ブランチ | `claude/epic-meitner-hzvmyb`（着手時から claude/ ブランチ。`git switch` は打っていない） |
| 着手基点 | `719377e`（main。直前のマージ＝`M50-05`〔#437〕と設計卓の文書〔#438〕） |
| 作成日 | 2026-11-07 |
| レビュー | `docs/progress/m50-06-review.md`（高 2 ・中 3 ・低 3。採用 7 ・不採用 1〔低-1〕。「高」の不採用 0 件。再レビューの往復 0 回） |

## 0. Plan の承認（§9.4）

- §9.4 の 3 点は開発者が回答した（2026-11-07・対話）＝**1 (a) 判定と印をコードから消す ／ 2 (a) 別名 `final` を消す ／ 3 (a) コメントを生の色のクラス名を使わない書き方に直す**（3 点とも推奨案）。
- **★計画そのものへの明示の承認は受けていない。** 計画を出した後に作業のプロセスが再起動し、Plan Mode が承認の返事の無いまま抜けた（製造 CLI の「Plan Mode タイムアウト対策」の場面）。未決事項は 0 件（§9.4 は回答済み）だったため、同節 3 に従い計画どおり進めた。計画は §1 のとおりで、外れた所は無い。
- **2026-11-07、開発者が事後に承認した**（「進め方 OK」。レビュー 中-2 への回答）。

## 1. 作ったもの（§1.2 の 1〜4）

| # | 作ったもの | コミット |
|---|---|---|
| 1 | **ゲートの撤去**（§9.4-1 (a)）＝`theme.ts` の `THEME_SWITCH_ENV` ・`isThemeSwitchEnabled` ・`THEME_SWITCH_ENABLED` と 4 か所のガード ／ `ThemeToggle.tsx` ・`SettingsSectionBasic.tsx` の条件 ／ `vite.config.ts` の `themeInitScript` の `apply`（と使わなくなった `loadEnv`）／ `Makefile` の `e2e-build` の印 `VITE_THEME_SWITCH=1`。テストは「判定が戻っていない」ことの確かめへ差し替えた（§2.1） | `3016d8b` |
| 2 | **見張りを全体へ**＝`RECOLORED_SCOPE = ["./"]` ・`ALLOWED_RAW` を 2 形に（§2.2）／ `theme-color-map.test.ts` の件数の下限のテストを外した | `5616220` |
| 3 | **全画面の暗い配色の見回り E2E ・リリースのビルドの確かめ**（§2.3 ・§2.4） | `6b102b2` |
| 4 | **小さな残り**＝台帳 #15（§2.5）・再構築ボタンの hover `hover:bg-muted/40` → `hover:bg-muted` ・別名 `final` の削除 ・`theme-contrast.ts` のコメントの例示 3 件の書き直し | `5616220` |

### 1.1 変更統計（`E-225`）

```text
$ git diff --stat 719377e   （本報告 ・レビュー ・progress-log を足す前の、コードの差分）
 Makefile                                         |   9 +-
 web/CLAUDE.md                                    |   2 +-
 web/e2e/m50-01-theme.spec.ts                     |   3 +-
 web/e2e/m50-02-combo-dark.spec.ts                |   3 +-
 web/e2e/m50-03-punish-setplay-setup-dark.spec.ts |   3 +-
 web/e2e/m50-06-all-routes-dark.spec.ts           | 281 +++++++++++++++++++++++
 web/e2e/m50-06-release-build-theme.spec.ts       |  62 +++++
 web/src/components/ThemeToggle.tsx               |   3 -
 web/src/features/config/SettingsSectionBasic.tsx |  55 +++--
 web/src/index.css                                |   2 +-
 web/src/lib/theme-color-map.test.ts              |  11 +-
 web/src/lib/theme-color-map.ts                   |   7 +-
 web/src/lib/theme-contrast.ts                    |   5 +-
 web/src/lib/theme-recolored-scope.test.ts        | 117 ++++------
 web/src/lib/theme.test.ts                        |  45 ++--
 web/src/lib/theme.ts                             |  35 +--
 web/src/pages/PresetEditPage.tsx                 |   2 +-
 web/tailwind.config.js                           |   4 +-
 web/vite.config.ts                               |  17 +-
 19 files changed, 465 insertions(+), 201 deletions(-)
```

- 上の統計は Phase A の後（`6b102b2`）。レビューの取り込み `3a9ed94` で 6 ファイルを直した（コメント ・テスト名と、見回りの `home-mobile` ・除外の条件。`git diff --numstat 6b102b2 3a9ed94` は §9）。
- 新しいファイルは 2 本（`m50-06-*.spec.ts`）。`--numstat` は 281/0 ・62/0（deletions 0）。
- `SettingsSectionBasic.tsx` の 55 行は、3 択の `<div>` から条件の括弧を外して 1 段浅くしただけである（中身は変えていない）。
- テストで減ったもの＝`theme.test.ts` のゲートの 3 本（2 本へ差し替え）・`theme-color-map.test.ts` の下限の 1 本。Vitest の件数は 4,182 → 4,180（−3 ＋2 −1）。

### 1.2 変えていないもの（§2.2）

既定（OS に従う）・保存のキー `ui-theme-v1` ・トークンの値 ・対応表の既定の行き先 ／ 書き出し ・タグ ・QR の色 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`docs/handover/`（`followup-backlog.md` は編集していない）。

## 2. 仕様（as-built）

### 2.1 ゲートを撤去した形（§4.1）

| 場所 | 撤去したもの | 今 |
|---|---|---|
| `web/src/lib/theme.ts` | `THEME_SWITCH_ENV` ・`isThemeSwitchEnabled` ・`THEME_SWITCH_ENABLED` ・`computeSnapshot` ・`refresh` ・`subscribeTheme` ・`setThemePreference` のガード ・`/// <reference types="vite/client" />`（`import.meta.env` を読まなくなった） | 常に保存 → OS の順で決める |
| `web/src/components/ThemeToggle.tsx` | `if (!THEME_SWITCH_ENABLED) return null` | 常に描画 |
| `web/src/features/config/SettingsSectionBasic.tsx` | `{THEME_SWITCH_ENABLED && (…)}` | 3 択を常に描画 |
| `web/vite.config.ts` | `themeInitScript` の `apply`（serve ‖ mode=development ‖ 印）・`loadEnv` の import | どのビルドでも `<script src="/theme-init.js">` を `head-prepend` |
| `Makefile` | `e2e-build` の `VITE_THEME_SWITCH=1` | `cd web && pnpm build`（リリースの各ターゲットと同じ） |
| `web/src/lib/theme.test.ts` | ゲートの 3 本（定数が開いている ・判定の表 ・vite と Makefile が同じ印） | 「vite.config.ts が apply ・印で絞らずに差し込む」「Makefile のレシピの行に印が無い ・`e2e-build` は `pnpm build`」の 2 本 |
| コメント | `m50-01` ・`m50-02` ・`m50-03` の spec の「ゲートで閉じてある」 | 「M50-06 で撤去した」 |

- `grep -rn "VITE_THEME_SWITCH\|THEME_SWITCH_ENABLED\|isThemeSwitchEnabled" web/src web/e2e web/public web/vite.config.ts Makefile scripts .github` の残りは、撤去の経緯を書いた注記 4 行とテストの定数 1 行だけ（読む所 0 件）。

### 2.2 見張りの形（§4.2）

- `RECOLORED_SCOPE = ["./"]`（`web/src` のテスト以外の `*.ts` / `*.tsx` 全数。旧は 29 項目）。
- **`ALLOWED_RAW` の単位を 2 形にした**（旧は「ファイル × クラス」だけ）。

| file | cls | marker | reason | 形 |
|---|---|---|---|---|
| `lib/theme-color-map.ts` | （無し） | （無し） | `color-map-itself`（対応表そのもの。鍵が生の色のクラス） | ファイル全体 |
| `features/config/QRCodeModal.tsx` | `bg-white` | `data-testid="qr-code-surface"` | `qr-exception`（QR の白い地＝`D-1247` F） | クラス × 印（同じ行に印がある出現だけ） |

- 「余りなし」のテストは 2 形に合わせた＝ファイル全体は出現 1 件以上 ／ 印つきはちょうど 1 件。
- `lib/theme-contrast.ts` のコメントの例示 3 件は書き直した（§9.4-3 (a)。「旧 灰色の 200 ・300 の地」「赤の 50 の地に赤の 700 の文字」）。**⇒ 生の色の全数は 4 → 1**（QR の地。§3-2 と同じ grep で実測）。
- `theme-color-map.test.ts` の件数の下限（「> 0」）は外した。空振りは `theme-recolored-scope.test.ts` の 3 本が見る＝正規表現の陽性対照 ／ 「走査が空振りしていない」（走査したファイルの数）／ `ALLOWED_RAW` の「対応表そのものに出現がある」。外しても空振りを検出することは §4-4 で示した。

### 2.3 全画面の見回り E2E（§5）＝`web/e2e/m50-06-all-routes-dark.spec.ts`

- 26 画面 × 暗い ・明るい ＝ 52 本。画面＝`router.tsx` の 23 ルート（`/` は幅 390 で開き `HomePage` を見る。デスクトップの幅では `/combos` へ移るため＝レビュー 中-1 で直した）・ログイン（`/api/auth/status` を `page.route` で差し替え。m22-02 の形）・ユーザー選択（2 人。m50-05 の形）・ポップオーバー 1 か所（`info-mark-opponent-size`。開いて 500 ms 待つ）。
- id の要る画面は API で作る（コンボ ・セットプレイ ・ゴミ箱のコンボ ・プリセット。後で消す）。
- **暗い**＝`html.dark` ・body と main の実効の地の相対輝度 < 0.1（m50-02 の値）・**白く大きな領域が 0 件**＝見えている要素のうち、自分の地を持ち、見えている範囲が 1 万 px² 以上で、実効の地の輝度が 0.6 を超えるもの（**推測**の閾値。0.6 は m50-02 の塗りのボタンの上限）。除くのは QR の地（`qr-code-surface` の中）だけ（レビュー 低-2 で、インラインの `style` を一律に除く条件を外した）。書き出しの文書は画面の外（`left:-100000px`）にあり、見えている範囲との重なりが 0 で網に掛からない。タグの色の見本は面積 1 万 px² 未満で掛からない。
- **明るい**＝`html` に `dark` が無い ・body の地の輝度 > 0.8（明るい配色の見え方を変えていないことの網）。
- 各画面の写真を `test-results/` へ撮る（git の管理外）。開発者の手動確認の前に渡す。

### 2.4 リリースのビルドの確かめ（§4.4）

- **E2E**＝`web/e2e/m50-06-release-build-theme.spec.ts`。本番と同じ Go の embed 配信（`E2E_EMBED_BASE_URL`。m45-02 と同じ）へつなぐ。埋め込んだフロントは `make e2e-build` の `cd web && pnpm build`＝リリースの各ターゲットと同じコマンドで組む。(1) `index.html` の `<head>` の先頭が `<script src="/theme-init.js"></script>` で、ファイルが 200 で配られる ／ (2) 暗い設定で開くと暗く、設定の 3 択（`system`）とヘッダの反転が出る ／ (3) 「明るい」を選ぶ → 再読み込みで保たれる → ヘッダで反転 → 再読み込みで「暗い」が保たれる。
- **★Go の側は `-tags=debug,embed_web`**（配布物は debug タグ無し。M50-06 レビュー 低-3）。フロントの成果物は同じ `pnpm build` なので、配色の切り替えの確かめとしての結論は変わらない。配布物と同じタグの実測は §5.4。

### 2.5 台帳 #15（§2.3 の例外条項）

- 読み手の欄の「`web/src` の外＝本検査の走査の外」を、今の扱い（`web/public/*.js` も走査に入っていて、`DIRECT_ALLOW` で直の読み取りを許している）へ直した。
- 「`M50` の置き換えが終わるまで、リリースのビルドでは読み書きしない」を「リリースのビルドでも読み書きする（ゲートは `M50-06` で撤去）」へ直した。
- 根拠の列に「CHANGE-（番号は設計卓が受理で書く）」の欄を空けた。実装の列に「M50-06 でリリースのビルドへ」を書いた。ほかの行は変えていない。
- `bash scripts/check-browser-storage-keys.sh` → EXIT=0（§6）。

## 3. 着手前の確認（§3.3）

| # | 結果 |
|---|---|
| 1 | ブランチ `claude/epic-meitner-hzvmyb`。`M50-04`（#436）・`M50-05`（#437）はマージ済み |
| 2 | 生の色は **4 件**（見込みどおり）＝`features/config/QRCodeModal.tsx:54 bg-white` ／ `lib/theme-contrast.ts:84 bg-gray-200` ・`:91 bg-red-50` ・`:91 text-red-700`。取り方は M50-01 完了報告 §3.1 の grep に `--exclude='theme-color-map.ts'` を足したもの |
| 3 | ゲートを読む所＝§2.1 の表。閉じる方向に mock するテストは 0 件（`vi.mock("@/lib/theme")` は無い） |
| 4 | ルート 23 本 ＋ 入場の画面 2 ＝§2.3。`colorScheme` を指定する spec は m50-01〜05 の `test.use` だけで、`playwright.config.ts` は指定しない（Playwright の既定は明るい）。**⇒ 既存の spec の配色はゲートを外しても変わらない**（E2E のビルドはもとから開いていた） |
| 5 | 別名 `final` の使われ方＝**0 件**（定義は `tailwind.config.js:53` だけ。他はコメント 4 行） |
| 6 | `ALLOWED_RAW` の案＝§2.2 |
| 7 | 基準値は採らない（直前のマージは `M50-05` の 1 本。#438 は設計卓の文書だけ＝playbook §4.46 規約 1 ・3）。参照値は `M50-05` の報告＝Vitest 4,182 ・E2E 541 |

## 4. 破壊確認（§4.5。壊すのは 1 か所ずつ ・必ず戻した）

### 4-1 ゲートの判定を閉じる形へ戻す → リリースのビルドの E2E が赤

`vite.config.ts` の `themeInitScript` に `apply: "serve"` を足した（開発サーバだけで差し込む＝旧の閉じた形）。

```text
$ make e2e-only P="m50-06-release"   → EXIT=2
  ✘  1 … m50-06-release-build-theme.spec.ts:28:3 › … › (1) index.html の <head> の先頭に theme-init.js が在り、配られる
    Expected: true
    Received: false
    > 32 |     expect(head.trimStart().startsWith('<script src="/theme-init.js"></script>'), head.slice(0, 200)).toBe(true);
  1 failed
  1 passed (30.5s)
```

- 赤はアサーションの失敗で、ビルドの失敗ではない（`E-884`）。(2)(3) が緑のままなのは、`theme.ts` が最初の購読で `<html>` を合わせる（二重の守り）ため。描画の前の適用が抜けたこと＝白く光ることは (1) が見る。

### 4-2 範囲の外だったファイルに生の色を足す → 見張りが赤

旧の `RECOLORED_SCOPE` に入っていなかった `hooks/useTheme.ts` と `App.tsx` に生の色を 1 つずつ足した。あわせて QR のモーダルの、QR ではない箱（`<div className="flex justify-center mb-4">`）に `bg-white` を足した（旧の「ファイル × クラス」の例外では見逃していた形）。

```text
$ pnpm exec vitest run src/lib/theme-recolored-scope.test.ts   → EXIT=1
     × 置き換え済みの群に生の色のクラスが 0 件
+ [
+   "App.tsx:75 text-red-700",
+   "features/config/QRCodeModal.tsx:53 bg-white",
+   "hooks/useTheme.ts:29 bg-gray-100",
+ ]
      Tests  1 failed | 4 passed (5)
```

### 4-3 1 画面の地を生の白へ戻す → 見回りの E2E が赤（2 通り）

(a) `pages/HealthCheckPage.tsx` の `<main>` の `bg-muted/40` → `bg-white`：

```text
$ make e2e-only P="m50-06-all-routes -g health"   → EXIT=2
  ✘  1 … m50-06-all-routes-dark.spec.ts:260:7 › M50-06 全画面の見回り(dark) › health
    Error: health: main の地が暗い
    Received:   1
  1 failed
  1 passed (33.4s)
```

(b) 白く大きな領域の検出そのもの＝設定の「基本設定」のカード（`<section>`）の `bg-card` → `bg-white`：

```text
$ make e2e-only P="m50-06-all-routes -g settings"   → EXIT=2
  ✘  1 … m50-06-all-routes-dark.spec.ts:260:7 › M50-06 全画面の見回り(dark) › settings
    Error: settings: 白く大きな領域が残っている
    +   "<section class=\"bg-white text-card-foreground rounded-lg shadow p-6\"> 736x422 輝度 1.00",
  1 failed
  1 passed (34.0s)
```

### 4-4 下限のテストを外しても、走査の空振りは赤になる

`web/src/test/raw-color-scan.ts` の `productionFiles` を、`web/src` を渡されたら空の配列を返す形にした。

```text
$ pnpm exec vitest run src/lib/theme-recolored-scope.test.ts src/lib/theme-color-map.test.ts   → EXIT=1
     × 走査が空振りしていない(一覧の範囲に *.ts(x) が在る)
      Tests  1 failed | 6 passed (7)
```

### 4-5 戻した後

```text
$ git status --short     （4-1〜4-4 をすべて戻した後。E2E の spec をコミットする前の時点）
?? web/e2e/m50-06-all-routes-dark.spec.ts
?? web/e2e/m50-06-release-build-theme.spec.ts
```

## 5. テスト

### 5.1 段 (i)

- `make test-web-related F="src/lib/theme.ts src/components/ThemeToggle.tsx src/features/config/SettingsSectionBasic.tsx src/lib/theme.test.ts"` → EXIT=0（24 files ・192 tests）
- `make test-web-related F="src/lib/theme-recolored-scope.test.ts src/lib/theme-color-map.test.ts src/lib/theme-contrast.ts src/pages/PresetEditPage.tsx"` → EXIT=0（5 files ・141 tests）
- `cd web && pnpm lint` → EXIT=0 ／ `cd web && pnpm typecheck:e2e` → EXIT=0
- `make e2e-only P="m50-06"` → EXIT=0（54 passed。見回り 52 ＋ リリースのビルド 2）

### 5.2 段 (ii)（レビューの取り込みの後＝コード `3a9ed94`。出力はファイルへ全量。下は各ファイルの末尾の要約行の逐語）

Phase A の後にも同じ段 (ii) を回して緑だった（Vitest 4,180 passed ・E2E 595 passed ・Go EXIT=0）。取り込みでソースを変えたため回し直し、記録はこちらに差し替えた（rules-work-map §1.2 の取り込みの行）。

```bash
(cd web && pnpm install --frozen-lockfile) > /tmp/claude-0/install.txt 2>&1; echo "EXIT=$?"
make test-go-debug > /tmp/claude-0/go2.txt 2>&1; echo "EXIT=$?"
grep -c "^ok" /tmp/claude-0/go2.txt; grep -cE "^--- FAIL|^FAIL" /tmp/claude-0/go2.txt
make test-web > /tmp/claude-0/web2.txt 2>&1; echo "EXIT=$?"
make e2e > /tmp/claude-0/e2e2.txt 2>&1; echo "EXIT=$?"
make check-windows > /tmp/claude-0/checkwin.txt 2>&1; echo "EXIT=$?"
make e2e-build > /tmp/claude-0/e2ebuild.txt 2>&1; echo "EXIT=$?"
```

```text
install:        EXIT=0
test-go-debug:  EXIT=0
  ok 行 73 ／ FAIL 行 0
  …
  ok  	github.com/plexiblinp/tacpendium/internal/service/validation	0.004s
  ok  	github.com/plexiblinp/tacpendium/internal/testutil/dbtest	0.506s
test-web:       EXIT=0
   Test Files  300 passed (300)
        Tests  4180 passed (4180)
check-windows:  EXIT=0（Phase A の後に回した。Go を触っていないため取り込みの後は回していない）
  GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build ./...
  GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go vet ./...
  GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -tags=debug ./...
e2e-build:      EXIT=0（変えたターゲットそのもの＝rules-work-map §1.1 の Makefile の行）
  cd web && pnpm build
  ✓ built in 9.39s
  go build -tags=debug -o web/e2e/.tmp/bin/tacpendium-e2e ./cmd/tacpendium
  go build -tags=debug,embed_web -o web/e2e/.tmp/bin/tacpendium-e2e-embed ./cmd/tacpendium
```

- Vitest の件数は `M50-05` の 4,182 から −2（ゲートの 3 本 → 2 本 ・下限の 1 本を外した）。

### 5.3 E2E 全数

```text
make e2e:       EXIT=0
  595 passed (11.2m)
E2E ports: free (47390 5273 48390 49390)
```

- 失敗 0 ・flaky 0（`grep -c "✘"` → 0）。`M50-05` の 541 ＋ 本サブの 54（見回り 52 ＋ リリースのビルド 2）。本サブの spec の行は 54（`grep -c m50-06`）。
- 明るい配色の既存の spec はすべて緑のまま（Playwright の既定が明るいため。§3-4）。

### 5.4 リリースのビルドの実測（§4.4。配布物と同じ `make build`＝`-tags=embed_web`）

```text
$ make build > /tmp/claude-0/build.txt 2>&1; echo "EXIT=$?"
EXIT=0
go build -tags=embed_web -ldflags="" -o tacpendium ./cmd/tacpendium
$ head -c 300 web/dist/index.html
<!doctype html>
<html lang="ja">
  <head>
    <script src="/theme-init.js"></script>
$ ls -la web/dist/theme-init.js
-rw-r--r-- 1 root root     1624 Nov  7 13:33 web/dist/theme-init.js
$ strings tacpendium | grep -c 'src="/theme-init.js"'
1
```

リリース系の検査（`make release-archives` の後）:

```text
make release-archives:          EXIT=0
check-release-extraneous.sh:    EXIT=0  結果: 誤混入なし(検査したアーカイブ: 3 本)
check-release-archive.sh:       EXIT=0  違反なし(検査したアーカイブ: 3 本)
check-manual-images.sh:         EXIT=0  違反なし(説明書の図はすべて実在します: docs/usermanual)
check-dist-readme.sh:           EXIT=0
```

- `theme-init.js` は実行ファイルに埋め込まれていてアーカイブのエントリではないため、`check-release-extraneous.sh` の射程に入らない（`M50-overview` §5.4 の懸念は当たらない）。版を付けて組んでいないので `check-release-version.sh` は回していない。
- 撤退条件 2（差し込まれない ・CSP の違反）には当たらない。CSP は embed の E2E（`m50-06-release-build-theme`）で外部の script として読まれ、画面が出ることで見た。

### 5.5 写真（§7.1-4）

全 26 画面 × 明るい ・暗い ＝ 52 枚を `make e2e` の見回りで撮り、開発者へ渡した（リポジトリにはコミットしない）。製造が目で見た範囲（コンボ詳細 ・スマホの `HomePage` ・ゲーム更新の影響コンボ ほか）で、暗い配色の読めない所は見当たらなかった。撤退条件 1 には当たらない（最終は開発者の手動確認 (b)）。

## 6. 品質チェック（§7.3）

1 本目は `check-artifact-integrity.sh`。リリース系の 5 本は §5.4 で回す。

| 検査 | EXIT |
|---|---|
| `check-artifact-integrity.sh` | 0 |
| `check-browser-storage-keys.sh` | 0 |
| `check-change-number-sync.sh` | 0 |
| `check-code-doc-refs.sh` | 0 |
| `check-completion-report-md-emphasis.sh` | 0（本報告を書く前。§10 で書いた後にもう一度回す） |
| `check-derived-docs.sh` | 0 |
| `check-doc-inventory.sh` | 0（情報提供型） |
| `check-doc-refs.sh` | 0 |
| `check-enum-sync.sh` | 0（ベースラインどおり） |
| `check-followup-backlog.sh` | 0 |
| `check-go-test-count1.sh` | 0 |
| `check-import-order.sh` | 0 |
| `check-instruction-format.sh` | 0 |
| `check-md-emphasis.sh` | 0 |
| `check-migration-license.sh` | 0 |
| `check-playbook-index.sh` | 0 |
| `check-progress-log-index.sh` | 0（本報告を書く前。§10 でもう一度回す） |
| `check-public-snapshot.sh` | 0 |
| `check-stop-discipline.sh` | 0 |
| `check-third-party-attribution.sh` | 0 |
| `check-ui-japanese-literals.sh` | 0（印の無い行 0 ／ ベースライン 0） |

## 7. 開発者の手動確認（§7.1-4）

**2026-11-07 実施 ・問題なし**。開発者は明暗の写真 52 枚（§5.5）に加え、画面を目視でも確かめた（開発者の言＝「画像だけでなく目視でも念のため確認したが OK」）。撤退条件 1（暗い配色で読めない画面）には当たらない。

- (a)〜(e) の項目ごとの結果は個別には受けていない。上の「問題なし」は確認全体への回答として記録する。

## 8. 既知の影響 ・判断

- **利用者に見える変化**＝OS が暗い設定の利用者は、次のリリースから暗い配色で始まる。設定画面「1. 基本」に配色の 3 択、共通ヘッダに反転のボタンが出る。
- **再構築ボタンの hover**＝明るい配色で hover の地が `muted/40` → `muted`（親の `<main>` の地より一段濃い）に変わる。手動確認（2026-11-07）で問題なし。
- **`ALLOWED_RAW` の印の照合は行の単位**＝印（`data-testid`）と例外のクラスが同じ行に無いと許されない。書式の都合で改行すると赤になる（安全側）。
- **見回りの閾値は推測**（§9.2）＝面積 1 万 px² ・白の輝度 0.6。小さな白い部品（1 万 px² 未満）は本 spec の網の外で、m50-02〜05 の個別の判定が見る。

## 9. レビューと取り込み（Phase B ・C）

- レビュー＝`docs/progress/m50-06-review.md`（fresh subagent。高 2 ・中 3 ・低 3）。
- 採否と理由はレビュー報告書の末尾「取り込み結果（自動トリアージ）」。**「高」の不採用は 0 件**。不採用は低-1 だけ（理由は同節）。
- コードの取り込みは `3a9ed94`（高-1 ・中-1 ・低-2）。文書の取り込み（高-2 ・中-3 ・低-3）は本報告に入れた。中-2（計画の事後承認）は 2026-11-07 に開発者の事後承認を受けた（§0）。

```text
$ git diff --numstat 6b102b2 3a9ed94 -- web/
1	1	web/e2e/m50-02-combo-dark.spec.ts
15	8	web/e2e/m50-06-all-routes-dark.spec.ts
1	1	web/src/lib/theme-color-map.test.ts
3	1	web/src/lib/theme-color-map.ts
5	5	web/src/lib/theme-recolored-scope.test.ts
1	1	web/src/test/raw-color-scan.ts
```

## 10. 報告を書いた後の検査

progress-log の索引行と設計伝達レポートを書いた後に回した（結果は下の通り。この節を書いた後にもう一度回して同じ値を確かめた）。

```text
check-progress-log-index.sh:            EXIT=0
check-completion-report-md-emphasis.sh: EXIT=0
check-doc-inventory.sh:                 EXIT=0
check-md-emphasis.sh docs/progress/M50-06-completion-report.md docs/progress/m50-06-review.md docs/handover/design-reports/20261107-m50-06-design-exceptions.md: EXIT=0
check-artifact-integrity.sh:            EXIT=0
check-stop-discipline.sh:               EXIT=0
```

## ■ 併せて更新が要るもの

- **progress-log**＝索引行を追記済み（§10 の検査で確かめた）。
- **設計伝達レポート**＝`docs/handover/design-reports/20261107-m50-06-design-exceptions.md`（作成済み）。
- **CHANGE**＝要る（`DES-005` §8.1 のゲートの行 ・§4.1 ・§5.16 の「リリースのビルドでは出ない」の注記 ・§8.1 の名前の一覧から `final`）。**設計卓が受理の手番で起票する**（製造は自採番しない）。たたき台は設計伝達レポート §6。
- **台帳 #15 の CHANGE 番号の欄**＝空けてある（設計卓が受理で書く）。
- **マイグレ連番**＝消費 0。
- **版を上げた文書**＝無し。
- **`docs-map.md`**＝再生成しない（`D-979`）。
