# 設計伝達レポート（例外レポート） — `M50-06`（ダークモードのゲートを開ける——配色の切り替えをリリースのビルドに出す ・見張りを全体へ）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-07。`/ipf M50-06` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M50-06-open-theme-gate.md` v1.0.0 |
| 実装コミット | ブランチ `claude/epic-meitner-hzvmyb`（push 済み）。着手基点 `719377e`。ゲート `3016d8b` → 見張り ・小さな残り `5616220` → E2E `6b102b2` → 取り込み `3a9ed94` ほか（報告の文書のコミットを含む） |
| 関連 | 完了報告 `docs/progress/M50-06-completion-report.md` ／ レビュー `docs/progress/m50-06-review.md` |
| レビュー集計 | 高 2 / 中 3 / 低 3 ＝ 全 8 件。採用 7 / 不採用 1（低-1。理由は §4-4）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `internal/` ・`cmd/` ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | §9.4-1 ・2 ・3 とも **(a) 推奨案どおり**（開発者の回答。2026-11-07）。計画は**事後に承認を受けた**（2026-11-07。§3-1） |
| 手動確認（§7.1-4） | **2026-11-07 に受領 ・問題なし**（明暗の写真 52 枚 ＋ 開発者の目視。項目ごとの結果は個別には受けていない）。撤退条件には当たらなかった |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-1（ゲートの撤去の as-built）と §4-1（リリースノートの原稿）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

振る舞いの変化＝**リリースのビルドで配色の切り替えが出る**（`DES-005` §8.1 の「ゲート」の行が失効する）。API ・スキーマは変えていない。

### §1-1 ゲートの撤去（§9.4-1 (a)）

| 場所 | 撤去したもの | 今 |
|---|---|---|
| `web/src/lib/theme.ts` | `THEME_SWITCH_ENV` ・`isThemeSwitchEnabled` ・`THEME_SWITCH_ENABLED` と、`computeSnapshot` ・`refresh` ・`subscribeTheme` ・`setThemePreference` のガード | 常に「保存 → OS」で決める |
| `web/src/components/ThemeToggle.tsx` | 描画の条件 | ヘッダの反転を常に描画 |
| `web/src/features/config/SettingsSectionBasic.tsx` | 描画の条件 | 設定「1. 基本」の 3 択を常に描画 |
| `web/vite.config.ts` | `themeInitScript` の `apply`（serve ‖ development ‖ 印） | どのビルドでも `<script src="/theme-init.js">` を `<head>` の先頭へ |
| `Makefile` | `e2e-build` の印 `VITE_THEME_SWITCH=1` | `cd web && pnpm build`（リリースの各ターゲットと同じ）。E2E とリリースは同じフロントのビルド |
| `web/src/lib/theme.test.ts` | ゲートのテスト 3 本 | 「判定が戻っていない」ことの確かめ 2 本（vite.config.ts に `apply` ・印が無い ／ Makefile のレシピの行に印が無い） |

- ⇒ `DES-005` §8.1 の「ゲート」の行を「`M50-06` で開いた（ゲートは撤去）」へ、§4.1 の配色の反転の行と §5.16 の配色の注記の「リリースのビルドでは出ない」を外してほしい（§6）。

### §1-2 見張りの形（`web/src/lib/theme-recolored-scope.test.ts`）

- `RECOLORED_SCOPE = ["./"]`（`web/src` のテスト以外の `*.ts(x)` 全数。旧は 29 項目）。
- `ALLOWED_RAW` は 2 形。

| file | cls | marker | reason |
|---|---|---|---|
| `lib/theme-color-map.ts` | （ファイル全体） | — | `color-map-itself` |
| `features/config/QRCodeModal.tsx` | `bg-white` | `data-testid="qr-code-surface"`（同じ行に印がある出現だけ） | `qr-exception` |

- 「余りなし」＝ファイル全体は出現 1 件以上 ／ 印つきはちょうど 1 件。生の色の全数は 4 → **1**（QR の地。`lib/theme-contrast.ts` のコメントの例示 3 件は §9.4-3 (a) で書き直した）。
- `theme-color-map.test.ts` の件数の下限（`> 0`）のテストは外した。空振りは、見張りの陽性対照（正規表現）・「走査が空振りしていない」（ファイル数）・`ALLOWED_RAW` の「対応表そのものに出現がある」が見る（破壊確認は完了報告 §4-4）。
- ⇒ `DES-005` §8.1 の「生の色の対応」の行に「新しく書く生の色のクラスは `web/src` 全体の見張りが赤にする（例外は QR の地だけ）」を足すかは設計卓の判断（対応表のコメントが正本でもよい）。

### §1-3 別名 `final` の削除（§9.4-2 (a)）

- 使われ方 0 件を実査（定義は `web/tailwind.config.js:53` だけ）。定義を消し、`index.css:14` ・`theme-color-map.ts` のコメントを直した。本登録の印は `success` のまま（`D-1263`）。
- ⇒ `DES-005` §8.1 の「意味の色」の行の「別名（`provisional`＝仮登録 ・`final`＝本登録）」から `final` を消してほしい（§6）。

### §1-4 リリースのビルドの確かめ

- `make build`（配布物と同じ `-tags=embed_web`）の `web/dist/index.html` は `<head>` の直後が `<script src="/theme-init.js"></script>`。実行ファイルにタグの文字列が 1 件ある。
- `make release-archives` の後に `check-release-extraneous.sh` ・`check-release-archive.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh` が EXIT=0。`theme-init.js` は実行ファイルに埋め込まれるのでアーカイブのエントリにならない（`M50-overview` §5.4 の懸念は当たらない）。
- E2E `web/e2e/m50-06-release-build-theme.spec.ts`＝embed 配信（Go の側は `-tags=debug,embed_web`）で、タグ ・3 択 ・反転 ・保存を見る。

### §1-5 全画面の見回り E2E（`web/e2e/m50-06-all-routes-dark.spec.ts`）

- 26 画面（`router.tsx` の 23 ルート〔`/` は幅 390 で `HomePage`〕＋ ログイン ＋ ユーザー選択 ＋ ポップオーバー 1）× 暗い ・明るい ＝ 52 本。
- 暗い＝body ・main の実効の地の輝度 < 0.1 ・**白く大きな領域 0 件**（自分の地を持ち、見えている面積 1 万 px² 以上、輝度 > 0.6）。除外は QR の地だけ。明るい＝body の輝度 > 0.8。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者 ・設計卓へ確認して確定した点

| 点 | 確定 |
|---|---|
| §9.4-1 ゲートの外し方 | (a) 判定と印をコードから消す |
| §9.4-2 別名 `final` | (a) 消す（0 件） |
| §9.4-3 コメントの例示 3 件 | (a) 生の色のクラス名を使わない書き方へ |
| ★計画の承認 | 計画を出した後に作業のプロセスが再起動し、Plan Mode が返事の無いまま抜けた。未決事項 0 件（§9.4 は回答済み）だったため、製造 CLI の「Plan Mode タイムアウト対策」3 に従い計画どおり進めた（レビュー 中-2）。**2026-11-07 に開発者が事後に承認した**（「進め方 OK」） |

### 3-2 推測で進めた点（§9.2 の範囲）

- 見回りの閾値＝面積 1 万 px²（1280×720 の約 1%）・白の輝度 0.6（m50-02 の塗りのボタンの上限と同じ）・明るい配色の body の輝度 0.8。E2E の名前 `m50-06-all-routes-dark` ・`m50-06-release-build-theme`。
- `ALLOWED_RAW` の印の照合は「同じ行」。印と例外のクラスを書式の都合で別の行へ割ると赤になる（安全側）。
- 再構築ボタンの hover の行き先＝`hover:bg-muted`（指示書の例のとおり。親の `<main>` は `bg-muted/40`）。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 ★リリースノートの原稿（§7.4）

> **画面の配色に「暗い」を選べるようになりました。**
> - 既定は **OS（パソコン ・スマホ）の設定に従います**。OS を暗い配色にしている方は、このバージョンから暗い配色で始まります。
> - 切り替えは **設定 →「1. 基本」→「配色」**（明るい ／ 暗い ／ OS に従う）と、**画面右上の太陽 ・月のボタン**（押すたびに明るい ⇄ 暗い）です。選んだ配色はブラウザごとに保存されます。
> - 書き出し（PDF ・画像）はいつも明るい色、接続用の QR コードは白地のままです。タグの色は登録した色のままです。

### 4-2 followup の処遇の材料（設計卓が処遇する）

| スラッグ | 本サブでの状態 | 根拠 |
|---|---|---|
| `ui-theme-ledger-says-outside-storage-check` | 直した（台帳 #15 の読み手 ・ゲートの記述）。根拠の列の CHANGE 番号の欄は空けてある | `web/CLAUDE.md` §1 #15 ・`check-browser-storage-keys.sh` EXIT=0 |
| `preset-cache-rebuild-hover-same-as-main` | 直した（`hover:bg-muted/40` → `hover:bg-muted`）。明るい配色の見え方が少し変わる所を含めて、手動確認で問題なし | `web/src/pages/PresetEditPage.tsx:205` |
| `screen-req-12-dark-mode` | ゲートを開けた（全画面の見回り E2E が緑 ・開発者の手動確認で問題なし＝2026-11-07） | §1-1 ・§1-5 |

### 4-3 開発者の手動確認（§7.1-4）は受領済み

- 2026-11-07 に問題なし（写真 52 枚 ＋ 目視）。撤退条件 1 には当たらなかった。完了報告 §7 に記録した。

### 4-4 レビューの不採用の繰越

- **低-1**（`theme-recolored-scope.test.ts` の `inScope` 等が、範囲が `["./"]` だけになって汎用部になっている）＝不採用。害が無く、簡素にすると見張りの陽性対照 ・破壊確認を取り直す手間に見合わない。範囲を絞り直す必要が出たら、そのまま使える形でもある。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 719377e -- internal/ cmd/ migrations/ docs/design/` が空。
- `docs/handover/followup-backlog.md` の差分 0。
- トークンの値（`web/src/index.css` の `:root` ・`.dark`）の差分 0（変えたのはコメント 1 行）。
- 既存の spec 541 本は緑のまま（`make e2e` 595 passed ＝ 541 ＋ 本サブの 54）。
- `web/public/theme-init.js` の差分 0。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-005` §8.1「ゲート」の行 → 「`M50-06` で開いた。リリースのビルドでも切り替えが出て、描画の前に `theme-init.js` が当たる。ビルドの印（`VITE_THEME_SWITCH`）と判定は撤去した」
- [ ] `DES-005` §8.1「意味の色」の行 → 別名から `final`（本登録）を消す（`provisional` は残る）
- [ ] `DES-005` §4.1 の配色の反転の行 → 「M50 の画面の置き換えが終わるまで、リリースのビルドでは出ない（§8.1 のゲート）」を外す
- [ ] `DES-005` §5.16 の配色 →「リリースのビルドではゲートが閉じているあいだ出ない」を外す
- [ ] （任意）`DES-005` §8.1「生の色の対応」の行 → `web/src` 全体の見張り（例外は QR の地だけ）
- [ ] 台帳 `web/CLAUDE.md` §1 #15 の根拠の列 → 空けた欄へ CHANGE 番号
- 番号は起票時に registry で採番。マイグレは新規作成なし。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **「見回り」型の E2E は、除外の条件を広く取ると網の目がそこだけ抜ける。** 初版はインラインの `style` に `background` を含む要素を一律に除いていたが、除外したかった対象（タグの見本 ・書き出し）は面積と画面外の位置で自然に外れていた。⇒ 除外は印（testid）で 1 要素に絞り、他は判定の側の条件（面積 ・見える範囲）で外れることを実測で確かめる。
- **ルートの見回りで、リダイレクトされる画面は重複になる。** `/` はデスクトップの幅で `/combos` へ移るため、`HomePage` が一度も描かれていなかった（レビューが検出）。⇒ 全ルートを開く spec は、条件で描き分ける画面（幅 ・権限 ・状態）を開いた後の URL で確かめる。
- **フルビルドを伴う検査（`make build`）は、裏で回る E2E が配っている `web/dist` を書き換える。** ⇒ E2E の全数を裏で回している間は、`pnpm build` を含むターゲットを回さない。
