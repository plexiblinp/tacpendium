# 指示書 M53-06: Echo v4 → v5 の移行（v4 のサポート終了 2026-12-31 の前に）

| 項目 | 内容 |
|------|------|
| 文書ID | M53-06 |
| バージョン | 1.0.0 |
| 推奨モデル | 高精度実装（HTTP の土台のメジャーの差し替え。本番 61 ・テスト 41 ファイル。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| Plan Mode | **必須**（§3.3 の実査結果と §9.4 の 2 点を示し、開発者の承認を得てから実装に入る。**★§9.3 の撤退条件に当たったら、Plan の段で止めて報告する**） |
| 型 | 通常（Go ＋ テスト）。**スキーマ変更なし ・マイグレなし ・画面の変更なし。** **依存の変更＝`github.com/labstack/echo/v4` → `v5`**（**開発者の承認＝`D-1208`**。版の固定の変更＝`AGENTS.md` §6）。**Go モジュールの凍結は解除済み**（`D-1206`） |
| CHANGE | **要る**（`DES-001` §2 の Web フレームワークの行 ・`DES-002` §3（起動 ・待ち受け）・§10.2（タイムアウト）・§4.3（エラーの形＝`notice` の 500）。**設計卓が受理の手番で起票＋同時反映する**） |
| 機械レビュー | 必須。チェックリスト＝`docs/instructions/reviews/M53-06-review-checklist.md` |
| 参照してよい先行資料 | `docs/progress/M53-RESEARCH-01-report.md`（§2 全体＝影響の実測 ・§2.4 の振る舞いの差 ・§2.5 のテストの覆い）（**★他サブの指示書・チェックリストは含めない**＝D-217） |
| 並列性 | **単独が望ましい**（`cmd/tacpendium` と `internal/api` の全体に触る）。**`M52` の `cmd/tacpendium.runOnce` を分ける波とは同時に回さない** |
| 依存 | **`M53-03` のマージ**（`IPExtractor` ・試行回数の制限＝v5 で `RealIP` の既定が変わる面の上に積む） |
| 想定所要時間 | 600〜900 分（**段 A と段 B を別のコミットに分ける**） |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目）/ 2026-10-23 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-10-23 | 初版（`D-1209`）。開発者の承認＝`M53-06` ・v4 の期限より前 ・振る舞いを先にテストで固める（`D-1208`） |

---

## 1. 背景と目的

### 1.1 背景（出典＝`M53-RESEARCH-01` 報告 §2）

- **Echo v4 のサポートは 2026-12-31 で終わる**（README ・ROADMAP ・SECURITY.md＝「>= 4.15.x until 2026.12.31」）。v5.0.0 は 2026-01-18 に公開。v5 は Go 1.25 以上（本アプリは満たす）。
- **影響**＝本番 61 ・テスト 41 ファイル ／ `echo.Context` 175 件（v5 で構造体へ＝`*echo.Context`）／ 起動 ・停止の 7 か所（`HideBanner` ・`HidePort` ・`e.Server` ・`e.Listener` ・`Start` ・`Shutdown` ・`httpServer` インタフェース。v5 の受け口＝`StartConfig` の `Listener` ・`BeforeServeFunc`）／ `NewHTTPError` 37 件（**メッセージ無し 13 件＝コンパイルが通らない**）／ `c.Response()` の `.Status` ・`.Size` ・`.Committed` 4 行（v5 は `UnwrapResponse`）／ テストの `SetParamNames` ・`SetParamValues` 28 行（v5 は `SetPathValues`）。**Echo の `middleware` パッケージは使っていない**（自前の 8 本）。
- **E2E が覆わない振る舞いの差 4 項目**（報告 §2.5）＝**B-1** `RealIP` の既定 ／ **B-2** サーバのタイムアウト（v5 の `StartConfig` は `http.Server` をその場で作り `ReadTimeout` 30 秒だけを入れる）／ **B-3** シグナルと停止（v5 の `e.Start` は自分で SIGINT ・SIGTERM を捕まえ、`GracefulTimeout` 既定 10 秒）／ **B-4** ログの出力（v5 の既定の `Logger` は JSON で標準出力へ ・`HideBanner` ／ `HidePort` は `StartConfig` へ）。一部だけ覆う＝**B-5** エラーの応答の形 ・**B-6** `Response` の型。
- `x/crypto` は v5 の `go.mod` に無い＝Echo 経由の import は無くなる（`go.mod` の行 ・GO-2026-5932 が消えるかは未判定＝報告 §2.6）。

### 1.2 目的（本サブで作るもの）

| # | 作るもの |
|---|---|
| 1 | **段 A（移行の前）＝Echo に依らないテストで、今の振る舞いを固める**＝B-1〜B-4（＋ B-5 の本文の形 ・B-6 の 413 の経路）。**テストは実バイナリ ・実際の待ち受けを通すか、`net/http` の外形だけを見る**（ハンドラの単体テストは移行で一緒に書き換わるため、安全網にならない）。**段 A は v4 のまま緑で、1 本のコミットに分ける** |
| 2 | **段 B＝v5 へ移す**。段 A のテストを**書き換えずに**緑にする（書き換えが要るなら理由を 1 件ずつ報告）。起動 ・停止は `StartConfig`（`Listener`＝`netutil.ListenAvailable()` の待ち受け ・`BeforeServeFunc`＝`applyServerTimeouts` ・`HideBanner` ／ `HidePort`）で今の振る舞いを保つ |
| 3 | **停止の振る舞いを保つ**＝本アプリの `signal.go`（自前の `notifyShutdownSignals`）とトレイの「終了」が今と同じ手順で止める ・停止の待ち時間 5 秒。**Echo が別にシグナルを捕まえて二重に止めない**（`e.Start` を使わない ・`StartConfig.Start(ctx, …)` の `ctx` を本アプリが持つ） |
| 4 | **`NewHTTPError` のメッセージ無し 13 件を直す**。本番の経路（`static` 4 件 ・`notice` 2 件）は**今の応答の本文と同じ**になるメッセージを渡す（§9.4-2）|
| 5 | **`go mod tidy` の後の依存の変化を報告する**（`x/crypto` ・`gommon` ・`fasttemplate` 等が外れるか ・govulncheck の結果） |

### 1.3 このサブで作らないもの（スコープ外）

- **`cmd/tacpendium.runOnce` の分割**（`M52`）。
- **振る舞いの変更**（タイムアウトの値 ・停止の時間 ・ログの形 ・エラーの形を変えない）。**`notice` の 500 の形を `DES-002` §4.3 の共通の形へ揃えること**（followup `notice-500-uses-echo-default-error-shape`）は §9.4-2 で決める。
- **Echo 以外の依存の更新**（Node の依存は凍結中）。

---

## 2. 成果物

### 2.1 作成・変更するファイル（見込み）

| 面 | 見込み |
|---|---|
| `go.mod` ・`go.sum` | `echo/v4` → `echo/v5`（v5 の最新の版を一次情報で確かめる）・`go mod tidy` |
| Go | `cmd/tacpendium`（`main.go` ・`tray.go` ・`signal.go` の周り）・`internal/api/**`（`echo.Context` → `*echo.Context` ・`NewHTTPError` ・`c.Response()`）・`internal/api/middleware`（自前の 8 本）・テストの `SetParamNames` ／ `SetParamValues` |
| テスト | 段 A の外形のテスト（置き場は §3.3-4）|

### 2.2 変更しないもの（原則）

`migrations/` ／ `web/` ／ `docs/design/` ／ `docs/handover/`（**★`followup-backlog.md` は 1 文字も編集しない**＝`D-838`）／ 振る舞い（§1.3）。

### 2.3 例外条項

- **段 B で段 A のテストを書き換えたら**、1 件ずつ「何を ・なぜ（v5 の API の形だけか ・振る舞いの差か）」を報告する。**振る舞いの差で書き換えたなら撤退条件 1。**

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §4 ・§5 ・§6 | 規約 ・依存 |
| `docs/design/02-architecture.md`（`DES-002`） | §3（起動 ・待ち受け ・ポート）・§4.3（エラーの形）・§4.4 ・§10.2（タイムアウト）| 契約 |
| `docs/progress/M53-RESEARCH-01-report.md` | §2 | 影響の実測 |
| Echo v5 の `API_CHANGES_V5.md` ・リリースノート（一次情報） | 全体 | 差 |
| `docs/process/rules-work-map.md` | §1.1 ・§2 | 回すテストの段 |

### 3.2 参照不要

**本書と §3.1 の文書以外の指示書 ・チェックリストを参照しないこと**（**D-217**）。

### 3.3 着手前の確認（Plan Mode 必須）

1. **`M53-03` がマージ済み**であること（`IPExtractor` の設定の在り処）。報告（基準 `f9f3f6b`）の数が今もそのとおりか（`M53-03` ・`M53-04` ・`M43-15` の後で変わった数を書く）。
2. **v5 の最新の版**と、その版の `API_CHANGES` ・`StartConfig` ・`DefaultHTTPErrorHandler` の形（一次情報）。
3. **段 A のテストの案**＝B-1〜B-6 ごとに、何を外から見るか（例＝B-1：`X-Forwarded-For` を付けた要求でログの `remote_ip` が接続元か ／ B-2：実際の待ち受けで `ReadHeaderTimeout` 等が効くか ／ B-3：SIGTERM で 5 秒以内に止まり二重の停止が起きないか ／ B-4：標準出力にバナー ・起動の行が出ないか ／ B-5：`/assets` の欠け ・`notice` の 500 の本文 ／ B-6：本文の上限を超えた 413）。
4. **段 A のテストの置き場**（`cmd/tacpendium` の外形のテスト ・実バイナリを起動するテスト＝起動のときは `[update_check] enabled = false` を書く＝`DES-002` §10.1）。
5. **`netutil.ListenAvailable()` ・`listenForRestart` と `StartConfig.Listener` の結び方**（アプリ内リストアの再起動の周回を含む）。
6. **停止の結び方**（`StartConfig.Start(ctx, …)` の `ctx` と `GracefulTimeout` を、本アプリの 5 秒 ・`signal.go` ・トレイの「終了」と合わせる）。
7. **段 (ii) の基準値。**

---

## 4. 詳細仕様

### 4.1 段 A（移行の前）

- §3.3-3 のテストを足し、**v4 のまま全数が緑**。1 本のコミット（`test(M53-06): ...`）。
- **破壊確認**＝B-2 のタイムアウトの値 ・B-3 の停止の時間を一時的に変えると、段 A のテストが赤になる出力を貼る（土台を壊す＝playbook §4.28 の規約 4）。

### 4.2 段 B（v5 へ）

- `go.mod` を v5 へ。`echo.Context` → `*echo.Context`。`NewHTTPError` のメッセージ。`c.Response()` は `echo.UnwrapResponse` を通す（取れないときの値は §3.3 で決めて報告に書く）。テストの `SetParamNames` ／ `SetParamValues` → `SetPathValues`。
- **起動 ・停止**＝`StartConfig{Listener: <ListenAvailable の待ち受け>, BeforeServeFunc: applyServerTimeouts, HideBanner: true, HidePort: true, GracefulTimeout: 5 秒}` の形で今の振る舞いを保つ（項目名は v5 の一次情報で確かめる）。`e.Start` は使わない。`tray.go` の `httpServer` インタフェースは本アプリの側で持ち直す。
- **段 A のテストが書き換えなしで緑**（§2.3）。

### 4.3 破壊確認（段 B）

- `BeforeServeFunc` を一時的に外すと、段 A の B-2 のテストが赤になる出力を貼る。**必ず戻し、`git status --short` を貼る。**

---

## 5. テスト要件

| 対象 | テスト |
|---|---|
| 段 A | B-1〜B-6 の外形のテスト（Echo に依らない）。v4 で緑 → v5 で書き換えなしで緑 |
| Go | 既存のテストの全数（`SetPathValues` 等の書き換えを含む） |
| E2E | **全数**（`make e2e`。HTTP の土台を差し替えるため） |
| 全数 | **段 (ii)**（Go の全数 ・debug タグ ・Vitest ・E2E）・`govulncheck`（環境で回るなら） |

---

## 6. レビュー観点（別ファイル参照）

機械レビューは `docs/instructions/reviews/M53-06-review-checklist.md` に従う。

---

## 7. 完了条件（Definition of Done）

### 7.1 機能要件

1. **§1.2-1〜5。**
2. **振る舞い（タイムアウト ・停止 ・ログ ・エラーの形 ・IP の取り方）を変えていない**（§9.4-2 の決定を除く）。
3. **§4.1 ・§4.3 の破壊確認がある。**
4. **開発者の手動確認**（Windows の配布物で起動 ・LAN から開く ・トレイの「終了」・アプリ内リストアの再起動 ・ポートが使用中のときの退避）を、確かめた環境と一緒に完了報告に記録する。

### 7.2 自己テスト結果（製造担当の責任範囲）

**段 (ii)**。**★テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る**（`E-125`）。**貼って実行するコマンドは表ではなくコードブロックへ**（`E-126`）。**`go test` は `-count=1` を付ける。**

### 7.3 品質チェック

- `AGENTS.md` §4 ・§5 ・§6。`go vet ./...`。`bash scripts/check-code-doc-refs.sh` ・`bash scripts/check-go-test-count1.sh` が緑。

### 7.4 ドキュメント

- **`docs/progress/progress-log.md` への追記**（`AGENTS.md` §8）。
- **本サブで `docs/progress/` へ新規に作った報告書を `bash scripts/check-md-emphasis.sh <path>...` へ渡す**（`D-761`）。
- **設計伝達レポート**（`/design_handover_report`）を作る。**★§1 に＝v5 の版 ・`StartConfig` の結び方 ・停止の結び方 ・`UnwrapResponse` の扱い ・段 A のテストの一覧 ・`go mod tidy` の後の依存の変化 ・govulncheck。§6 に CHANGE の原稿（`DES-001` ・`DES-002` §3 ・§10.2 ・§4.3）。§4 にリリースノートの原稿の 1 行。**
- **`docs-map.md` は再生成しない**（設計卓が行う＝`D-979`）。

### 7.5 完了報告

`docs/progress/M53-06-completion-report.md`。

---

## 8. 参照ドキュメント

| 文書（実パス） | 節 | 用途 |
|------|-----|------|
| `AGENTS.md` | §4 ・§5 ・§6 | 規約 |
| `docs/design/02-architecture.md` | §3 ・§4.3 ・§10.2 | 契約 |
| `docs/progress/M53-RESEARCH-01-report.md` | §2 | 実測 |

---

## 9. 注意事項・判断に迷ったら

### 9.1 推測で進めてはいけない事項

- **振る舞いを変えること**（§1.3）。
- **段 A のテストを、振る舞いの差に合わせて書き換えること**（§2.3）。
- **Echo 以外の依存を足す ・上げること。**

### 9.2 推測で進めてよい事項（その旨を明示）

- **`NewHTTPError` に渡す文言（今の本文と同じになるもの）・定数 ・テストの名前。** **★「推測」と書く。**

### 9.3 不明事項発見時の対応 ・撤退条件

**原則は「進めて報告する」**（`roles-and-routing` 共通原則 1）。**★ただし §9.4 は開発者が決める**（Plan の承認で）。

**★撤退条件**（Plan の段で当たったら、実装に入らずに報告して止める）：

1. **v5 で、段 A が固めた振る舞いのどれかを保てない**（`StartConfig` に受け口が無い等）。⇒ その項目と、保てない理由 ・代わりの形を Plan に並べ、開発者が選ぶ。
2. **見積りが 900 分を超える。** ⇒ 段 A だけを先に入れ（v4 のまま）、段 B を別の手番に分ける案を Plan に並べる。

### 9.4 ★Plan で開発者に示し、決めてもらう点

1. **段 A のテストの置き場と重さ**——(a) 実バイナリを起動するテスト（遅いが土台ごと見る）／ (b) `cmd/tacpendium` の中で実際の待ち受けを作る外形のテスト（速い）。**設計卓の推し＝B-2 ・B-3 は (a)、ほかは (b)**（停止 ・タイムアウトはプロセスの外から見ないと Echo の差が見えない。**ただし指定ではない**）。
2. **`notice` の 500 の形**——(a) 今の形（Echo の既定の `{"message"}`）を保つ ／ (b) `DES-002` §4.3 の共通の形へ揃える。**設計卓の推し＝(b)**（v5 で `NewHTTPError` を直す同じ手番で、設計書との食い違いを消せる。画面が 500 の本文を読んでいないことを §3.3 で確かめたうえで。**ただし指定ではない**）。

---

## 10. 完了後の次ステップ

- **設計卓が受理し、CHANGE を起票＋同時反映する。** followup `echo-v5-migration` ・`notice-500-uses-echo-default-error-shape`（(b) のとき）・`x-crypto-openpgp-permanent-vuln-finding`（(3) の更新）を処遇する。

---

## 11. 開発者への確認事項

**§9.4 の 2 点**（Plan の承認で決める）・§9.3 の撤退条件に当たったときの判断 ・§7.1-4 の手動確認。

---

*以上、M53-06 製造指示書 v1.0.0。配置 `docs/instructions/M53-06-echo-v5-migration.md`。Echo v4 のサポート終了の前に v5 へ移す。振る舞いを先にテストで固めてから差し替える。*
