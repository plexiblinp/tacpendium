# 設計伝達レポート（例外レポート） — `M53-06`（Echo v4 → v5 の移行）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-24。`/ipf M53-06` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M53-06-echo-v5-migration.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/clever-lovelace-a5esha`**。着手基点 `9a674f6`。notice の 500 `31ad142` → 段 A `a5eccae` → 段 B `c058111` → NOTICE ・報告 `44fdf34` → 取り込み `2011279` ＋ docs |
| 関連 | 完了報告 `docs/progress/M53-06-completion-report.md` ／ レビュー `docs/progress/m53-06-review.md` |
| レビュー集計 | 高 4 / 中 4 / 低 6 ＝ 全 14 件。採用 13 / 不採用 1（低-5。理由は §4-6）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 要（`DES-001` §2 ・`DES-002` §3 ・§10.2 ・§4.3 ・`SUPP-001` のライセンス表。原稿は §6）／ マイグレ 0 本 ／ **依存の変更＝`echo/v4` v4.15.4 → `echo/v5` v5.4.2**（開発者の承認 `D-1208`）／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | 新しい経路は無い。`GET /api/notices/data-migration` ・`POST …/ack` の 500 の本文の形が変わった（§1-4。§9.4-2 (b) の開発者の決定）。画面の変更なし |
| Plan の承認 | 2026-10-24。§9.4-1 **設計卓の推し**（B-2 ・B-3 ・B-4 は実バイナリ、他はプロセス内の `runOnce`、B-5 の `/assets` は E2E）／ §9.4-2 **(b) 共通の形へ揃える**。★Plan Mode は明示の承認の返事を待たずに抜けた（タイムアウトと見られる）。未決事項 0 件のため、製造 CLI の規則どおり続行した |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **§2 は 0 件。**
- **最重要は §1-2（起動 ・停止の結び方）と §1-6（v4 の今の振る舞い＝トレイの無い OS では SIGTERM で処理中の要求を待たずに終わる）。** 開発者の手動確認（§7.1-4）と govulncheck は **2026-10-31 に済み・すべて合格**（§4-1 ・§4-2）。手動確認の途中で、v4 からある退避の穴が見えた（§4-9）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 v5 の版と依存の変化

- **`github.com/labstack/echo/v5` v5.4.2**（`proxy.golang.org` の `@latest`＝2026-10-23 公開。MIT）。Go の要求は 1.25 以上（本アプリは `go 1.26.4`）。
- `go mod tidy` で外れた間接依存: `labstack/gommon` ・`mattn/go-colorable` ・`valyala/bytebufferpool` ・`valyala/fasttemplate` ・**`golang.org/x/crypto`**。残った: `mattn/go-isatty`（別の経路）・`golang.org/x/net`。`golang.org/x/time` は増えていない（v5 の `require` にあるが、`middleware` パッケージを import しないため刈り込まれる）。
- `x/crypto` はビルドに入らない: `go list -deps ./...` ・`-tags=debug,embed_web` の両方で 0 行 ／ `go mod why -m golang.org/x/crypto` →「main module does not need module golang.org/x/crypto」。
- **govulncheck は本環境で回らない**（`vuln.go.dev` が 403）。⇒ `GO-2026-5932` が消えたかは未判定（§4-2）。
- `NOTICE` の「Go の直接依存 7 件」の Echo の行を `echo/v5`（MIT）へ直した（件数は 7 のまま）。
- ⇒ `DES-001` §2 ・`SUPP-001` のライセンス表へ反映してほしい（§6）。

### §1-2 起動 ・停止の結び方（`cmd/tacpendium/http_entry.go` の `echoServer`）

v4 で `*echo.Echo` の項目に持たせていた設定を、v5 の `echo.StartConfig` へ写した。`runResident`（`tray.go`）の `httpServer` インタフェースは本アプリの型 `echoServer` が満たす。

```go
echo.StartConfig{
	Listener:        <netutil.ListenAvailable ／ listenForRestart の待ち受け>,
	HideBanner:      true,
	HidePort:        true,
	GracefulTimeout: shutdownTimeout, // 5 秒。v5 の既定は 10 秒
	OnShutdownError: <控えて Shutdown の戻り値で返す>,
	BeforeServeFunc: func(hs *http.Server) error {
		applyServerTimeouts(hs, defaultServerTimeouts) // ReadHeader 5 秒 ・Read 10 分 ・Write 10 分 ・Idle 2 分
		hs.ErrorLog = log.New(os.Stdout, "echo: ", 0)  // v4 の e.StdLogger と同じ行き先 ・書式
		return nil
	},
}.Start(ctx, e) // ctx は echoServer が持つ context.WithCancel(context.Background())
```

- **`e.Start` は使わない。** v5.4.2 の `e.Start` は中で `signal.NotifyContext(os.Interrupt, syscall.SIGTERM)` を作る（ソースの注記は「examples/demos 用」）。本アプリは `signal.go` が捕まえ、トレイの「終了」と同じ `quit` で止める。**`StartConfig.Start` はシグナルを捕まえない**（v5.4.2 の `server.go` を読んで確かめた）。
- **`Start`**＝待ち受けが落ちたらそのエラー。**止め始めたら（`Shutdown` が呼ばれたら）すぐに `http.ErrServerClosed`**（v4 の `http.Server.Serve` に倣う）。★v5 の `StartConfig.Start` は終了処理を終えてから返る。⇒ そのまま結ぶと、§1-6 の「すぐ終わる」が「5 秒待つ」へ変わる。それを避けるための形である。
- **`Shutdown(ctx)`**＝止め始め、処理中の要求が終わるか（`GracefulTimeout` の 5 秒で打ち切る）、呼び出し側の `ctx`（トレイの「終了」の 5 秒）が切れるまで待つ。打ち切ったら `context.DeadlineExceeded` を返す（今の「graceful shutdown failed」の警告の経路を保つ）。**`Start` の前に呼ばれたら待ち受けを閉じて nil**、その後の `Start` は `http.ErrServerClosed`。
- **v4 との差 2 点**（害の無い向き）: (1) `Start` は止め始めの合図を見た時点で返るので、待ち受けが閉じる前に返りうる（再起動の周回は `listenForRestart` が同じポートを待って取り直す）。(2) `Start` の前の `Shutdown` は待ち受けを閉じる（v4 は閉じなかった）。
- 待ち受けは今までどおり `main.go` が先に作る（`ListenAvailable` ・再起動の周回の `listenForRestart`）。`bindAddr` は v4 と同じく待ち受けに使われない。アプリ内リストアの再起動は E2E `m42-03-backup-restore.spec.ts` が v5 の全数の中で通っている。
- 固定するテスト＝`TestEchoServer_GracefulTimeoutBoundsShutdown`（`GracefulTimeout` を外すと 10.0 秒で赤）・`…ShutdownReturnsCallerCtxError` ・`…ShutdownBeforeStart` ・`…ErrorLogKeepsV4Format` ・`TestReadHeaderTimeout_ClosesSlowRequest`（いずれも `cmd/tacpendium/http_entry_test.go`）と、§1-5 の段 A。
- ⇒ `DES-002` §3（起動）・§10.2（タイムアウト）へ反映してほしい（§6）。

### §1-3 `c.Response()` の `Status` ・`Size` ・`Committed`（`UnwrapResponse`）

| 箇所 | v5 の形 | `UnwrapResponse` が取れないとき（推測） |
|---|---|---|
| `internal/api/middleware/logger.go` の `responseStatusAndSize` | アクセスログの `status` ・`bytes` | 0 ・0（水準は info） |
| `internal/api/auth/bodylimit.go` の `responseCommitted` | 413 の受け皿の「応答済みなら触らない」 | 書いたものとみなす（true）＝二重に書かない側 |

取れないのは `Unwrap()` を持たない書き手へ差し替えたミドルウェアがあるときだけで、本アプリには無い。⇒ 設計書への反映は要らない（実装の細部）。記録のみ。

### §1-4 notice の 500 の応答（§9.4-2 (b)）

経路＝`GET /api/notices/data-migration` ・`POST /api/notices/data-migration/ack`。

| 状況 | ステータス ＋ 本文 |
|---|---|
| 告知が無い ・閉じた ・データディレクトリ未設定 | 204（変更なし） |
| 告知がある（GET） | 200 ＋ 告知の DTO（変更なし） |
| 告知ファイルを読めない ・書けない（「無い」以外の理由） | **500 `{"error":{"code":"internal_error","message":"サーバーエラーが発生しました"}}`**（旧＝`500 {"message":"<err.Error()>"}`＝Echo の既定の形で、**データディレクトリの絶対パスが本文に出ていた**） |

- 実際の本文（`TestHTTPContract_ErrorResponseShapes` が実際の待ち受けで受けたもの。告知ファイルの場所をディレクトリで塞いで起こす）: `{"error":{"code":"internal_error","message":"サーバーエラーが発生しました"}}`
- 原因は `slog.ErrorContext("data migration notice", err)` でログにだけ残す。文言は兄弟の `app_update.go` と同じ（推測で揃えた）。
- 壊れた JSON は今までどおり「告知が無い」（`datadir.ReadNotice`）で、500 にならない。
- 画面（`useDataMigrationNotice`）は 500 の本文を読まない（`retry: false`。告知が出ないだけ）。
- ⇒ `DES-002` §4.3 の共通の形が notice にも及んだことを、followup `notice-500-uses-echo-default-error-shape` と一緒に反映してほしい（§6）。

### §1-5 段 A のテストの一覧（Echo に依らない ・v4 で緑 → v5 で緑）

| # | テスト | 種類 | 固める振る舞い |
|---|---|---|---|
| B-1 ・B-6 | `TestHTTPContract_AccessLogRemoteIPStatusAndBytes` | プロセス内 `runOnce` | `X-Forwarded-For` 等を付けてもアクセスログの `remote_ip` は `127.0.0.1` ・`status` ・`bytes` は実際の値 |
| B-5 | `TestHTTPContract_ErrorResponseShapes` | 同上 | 未登録の `/api` は 404 `{"message":"Not Found"}`（アクセスログは status 200 ＋ error＝今の振る舞い）・notice の 500 は §1-4 の形 |
| B-6 | `TestHTTPContract_BodyLimit413` | 同上 | 認証 API の本文の上限超え（長さの申告あり ・chunked）→ 413 `request_body_too_large` |
| B-2 | `TestHTTPContract_ServedServerHasTimeouts` | 同上 | 実際に Serve する `*http.Server` の 4 つのタイムアウト（テスト用の口 `httpServeHook`＝§3-2） |
| B-3 | `TestHTTPContract_QuitWaitsShutdownTimeoutForInFlightRequest` | 同上 | 処理中の要求を握ったまま `quit` → 約 5 秒で返る（呼び出し側の 5 秒） |
| B-3 | `TestHTTPBinary_SIGTERMExitsNormally` | 実バイナリ | SIGTERM → 2 秒以内に正常終了（§1-6） |
| B-2 | `TestHTTPBinary_SlowHeaderIsCutAfterReadHeaderTimeout` | 実バイナリ | ヘッダを送り切らない接続を約 5 秒で切る |
| B-4 | `TestHTTPBinary_NoEchoBannerOnStdout` | 実バイナリ | 標準出力 ・標準エラーに Echo のバナー ・待ち受けの行が出ない |
| B-5 | E2E `m45-02`（確かめを足した） | embed 配信 | `/assets` の欠け ・未登録の `/api` が 404 `{"message":"Not Found"}` |

ファイル＝`cmd/tacpendium/http_contract_test.go` ・`cmd/tacpendium/http_binary_unix_test.go`（`!windows` ・`-short` で省く）・`web/e2e/m45-02-production-static-serving.spec.ts`。段 B では書き換えていない。取り込みで 1 件だけ、`http_contract_test.go` の godoc（3 行）を記述の誤りとして直した（完了報告 §5.4）。

### §1-6 v4 の今の振る舞い＝トレイの無い OS では SIGTERM で処理中の要求を待たずに終わる

- **実測**（段 A の初版が v4 で赤になって分かった）: Linux で処理中の要求を握ったまま SIGTERM → **2.46 ms で終了**。`quit` は `Shutdown(5 秒)` を呼ぶが、`Shutdown` を呼んだ時点で `Serve` が返り、トレイの無い OS では `tray.Run` が先に返っているので、`runResident` が `Shutdown` の完了を待たずに返る。
- トレイの在る Windows は `quit` をメッセージループの中で同期に呼ぶので、`Shutdown`（最大 5 秒）を待ってから終わる。
- 本サブは振る舞いを変えない（§1.3）ので、そのまま保った（§1-2 の `Start` の形）。直すかは §4-3。
- ⇒ `DES-002` §3 か `SUPP-001` §5.2（トレイの無い OS の注記）に、この非対称を 1 行書いてほしい。

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 回答 | 形 |
|---|---|---|
| §9.4-1 段 A の置き場と重さ | 設計卓の推し | §1-5 |
| §9.4-2 notice の 500 | (b) 共通の形へ揃える | §1-4。v4 のまま独立のコミット `31ad142` で先に変え、段 A がその形を固めた |

### 3-2 推測で進めた点（指示書 §9.2）

- notice の 500 の文言（兄弟の `app_update.go` と同じ「サーバーエラーが発生しました」）。
- `UnwrapResponse` が取れないときの値（§1-3）。
- 段 A で握る要求の経路＝`POST /api/auth/login`（本文を読む ・副作用が無い）。時間の幅（4〜8 秒）。テストの名前。
- **本番コードにテスト用の口 `httpServeHook`（`http_entry.go`。本番は nil）を足した。** Echo の型に触れずに「実際に要求を受ける `*http.Server`」を段 A が受け取るためである。呼ぶ位置は段 B で `main.go` → `BeforeServeFunc` の中へ移った（v5 に `e.Server` が無い）。B-2 の実効は口を使わない実バイナリのテストが独立に見る。
- **指示書 §3.3-3 の例の「二重の停止が起きない」をプロセスの外から見るテスト（2 度目の SIGTERM で即座に終わる）は置かなかった。** §1-6 のとおり v4 は 1 度目ですぐ終わり、v4 で観測できないためである。`e.Start` を使わない構造（§1-2）と `TestHTTPBinary_SIGTERMExitsNormally`（Echo が先に捕まえて終了処理を待てば赤＝レビュー担当が壊して確かめた）で担保した。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 開発者の手動確認（指示書 §7.1-4）— **済み（2026-10-31・5 項目とも合格）**

- 環境＝開発者の Windows ・本ブランチの `make build-windows` の配布物 ・LAN モード。1〜4 は開発者の報告（逐語＝「dまではOKです」）。5 は 47318 を IPv4 と IPv6 の両方で塞いで起動し、47319 で開いた（逐語＝「成功しました。47319で開きました。」）。記録は完了報告 §8。
- 以下は依頼したときの文面（記録のため残す）。

本セッション（Linux のクラウドのコンテナ）では Windows の配布物を動かせない。開発者に依頼する（完了報告 §8 に記入欄）:

1. Windows の配布物で起動し、ブラウザが開いて画面が出る。
2. LAN モードで、LAN の端末から開ける。
3. トレイの「終了」で止まる（確認 → アイコンが消え、プロセスが残らない）。
4. アプリ内リストアの再起動で、同じポートに戻る。
5. 既定のポートを塞いでから起動すると、次の空きポートへ退避する。

★レビュー 高-4 のとおり、完了の承認はこの記入の後である。

### §4-2 govulncheck（`GO-2026-5932`）

- 本環境は `vuln.go.dev` へ届かない（403）。開発者の環境か CI（`security-vuln.yml`）で `govulncheck ./...` を回し、`GO-2026-5932` が出なくなったか（`/app_build_check` の「一覧に在るが出ていない」に並ぶか）を確かめてほしい。
- **【2026-10-31 確認済み】** 開発者が devContainer で `APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh` を回した。Go は `go mod verify` OK ・govulncheck の finding 0 件。節 4 に「一覧に在るが出ていない: GO-2026-5932 (go)」。⇒ **出なくなった。`vuln-exclusions.tsv` の同 ID の行は外してよい状態である**（外すのは設計卓 ・開発者。出力は完了報告 §6）。総合判定の WAIT は §4-8。
- `scripts/vuln-exclusions.tsv` の同 ID の行は残し、説明の列だけを v5 の事実へ直した（判定の列は不変）。出なくなったら行を外す（外すのは設計卓 ・開発者の判断）。followup `x-crypto-openpgp-permanent-vuln-finding` は「x/crypto は依存グラフから外れた（M53-06）・govulncheck の確認待ち」へ更新してほしい。

### §4-3 followup の候補（新規）: トレイの無い OS の SIGTERM が処理中の要求を待たない

- スラッグ案: `sigterm-on-non-tray-os-does-not-drain-in-flight-requests`
- 何が起きるか: Linux ・macOS で SIGTERM ・Ctrl-C を受けると、処理中の要求を待たずにプロセスが終わる（`runOnce` の `defer sqlDB.Close()` が、ハンドラが動いている間に走りうる）。
- 根拠: §1-6 ・`cmd/tacpendium/tray.go` の `runResident`（`<-done` が `Serve` の戻りで明ける）・`TestHTTPBinary_SIGTERMExitsNormally`（今の振る舞いを固めている）。
- 割付の候補: `M52` の `runOnce` を分ける波（停止の手順に触る）。直すときは `TestHTTPBinary_SIGTERMExitsNormally` の期待を変える（振る舞いの変更として）。
- 新規登録。公式サポートは Windows（トレイあり＝待つ）のため、実害は非公式の OS に限られる。

### §4-4 v5.4.2 は公開から 1 日である（レビュー 低-6）

指示書 §2.1（v5 の最新の版）に従った。受理の手番か次の依存の見直しで、v5.4.x の修正版の有無を 1 度見てほしい。

### §4-5 リリースノートの原稿（1 行）

- ja: 「内部で使っている Web フレームワーク（Echo）を新しい版（v5）へ上げました（v4 のサポートが 2026 年末で終わるため）。使い方は変わりません。データ移行の告知の読み込みに失敗したときのエラーの応答に、保存場所のパスが含まれなくなりました。」

### §4-6 レビューの不採用 1 件（低）

- 低-5（`internal/api/notice/handler.go` の `"internal_error"` のリテラル）: 既存の 10 か所（`preset` ・`user` ・`middleware/user.go` 等）と同じ慣習で、本サブで 1 か所だけ定数にすると不揃いになる。⇒ followup の候補: スラッグ案 `internal-error-code-literal-to-model-constant`（`model` に `ErrorCodeInternalError` を置いて一括で置き換える。`AGENTS.md` §4 の列挙的な文字列の規約。新規登録）。

### §4-7 followup の閉じ

- `echo-v5-migration`: 閉じてよい（§4-1 の手動確認は 2026-10-31 に全項目合格）。
- `notice-500-uses-echo-default-error-shape`: 閉じてよい（§1-4）。
- `x-crypto-openpgp-permanent-vuln-finding`: 更新（§4-2）。

### §4-8 npm の新しい勧告で総合判定が WAIT（M53-06 の射程外 ・2026-10-31）

- 何が起きたか: §4-2 の同じ実行で、総合判定が **WAIT**。原因は npm 側だけ（Go は finding 0 件）。除外の一覧に無いもの＝critical 0 ・high 1 ・moderate 5 ・low 1:
  - high: `GHSA-mrhx-c7xc-m3w5`（zod。大きな制約つきコレクションの検証でメモリを使い切る）
  - moderate: `GHSA-698v-4r3x-3vcv`（vite ・launch-editor の Windows の `%` のエスケープ）／ `GHSA-r825-w8mm-5pxw`（vite ・launch-editor のエディタの CLI のフラグ）／ `GHSA-rq7h-c2jc-7f22`（vite ・`server.fs.allow` の外のファイル。非 Windows）／ `GHSA-qxg6-89mg-rqv8`（@vitest/mocker ・手動モックの登録）／ `GHSA-xp26-3454-mjgp`（@vitest/mocker ・Windows のバックスラッシュ）
  - low: `GHSA-9jrq-w75r-8gcw`（vite ・独自のミドルウェア経由のクロスオリジンのスクリプト実行）
  - あわせて `GHSA-vfj7-8cjw-p6xm`（braces）が「一覧に在るが出ていない」。
- M53-06 の起因ではない根拠: 本ブランチは `web/package.json` ・`web/pnpm-lock.yaml` を変えていない（`git diff --stat 9a674f6 -- web/package.json web/pnpm-lock.yaml` が空）。⇒ main でも同じに出る、公開の新しい勧告である。
- 割付の候補: zod は既存の followup `zod-3-to-4`（または 3 系の修正版があるかの確認）。vite ・vitest は `M53-05`（pnpm 10 ・vite の更新）か、その後の Node の依存の見直し。vite ・vitest の 6 件は開発 ・テストの道具であり、配布物（Go に embed したビルド済みの資産）には入らない見込み（推測。勧告ごとの到達性は未調査）。zod は画面の入力検証で配布物に入る。
- `GHSA-vfj7-8cjw-p6xm` の行（`vuln-exclusions.tsv`）の見直し。
- 登録 ・割付は設計卓（Node の依存は凍結中で、本サブでは触らない）。新規登録（zod は既存行の更新）。

### §4-9 followup の候補（新規）: IPv4 だけで握られたポートを、退避せずに IPv6 で取ってしまう

- スラッグ案: `port-fallback-misses-ipv4-only-occupant`
- 何が起きるか: LAN モードで、別のプロセスが IPv4 の `0.0.0.0:47318` だけを握っていても、本アプリは退避せずに `[::]:47318`（IPv6 のデュアルスタック）で待ち受ける。⇒ 「空いている」と判断して起動し、IPv4 で来た要求（`127.0.0.1` ・LAN の IPv4 の端末）はもう一方のプロセスへ届く。スマホ等から開けない、または別のアプリが応答する、の形で見える。
- 根拠: 2026-10-31 の開発者の手動確認 5（完了報告 §8 の「5 のいきさつ」）。`TcpListener([IPAddress]::Any, 47318)` で塞ぐと 47318 のまま開き、netstat にアプリの `[::1]:47318` の行があった。`TcpListener::Create(47318)`（デュアルスタック）で塞ぐと 47319 へ退避した。推測: Go の `net.Listen("tcp", "0.0.0.0:P")` はワイルドカードを `[::]` のデュアルスタックで開き、Windows はそれを IPv4 だけの先客と共存させる（`cmd/tacpendium/main.go` の `determineBindHost` ・`internal/infra/netutil/port.go` の `ListenAvailable`）。
- v4 から変わっていない（ポートを探す処理は本サブで無改変）。⇒ M53-06 の回帰ではない。ローカルモード（`127.0.0.1` で待ち受ける）は本件の対象外の見込み（推測。未実測）。
- 直し方の候補（判断は設計卓）: LAN モードの待ち受けを `tcp4` で開く（IPv6 の LAN の端末から開けなくなる）／ 起動の前に `127.0.0.1:P` へ繋いで先客を確かめる ／ 記録だけにとどめる。
- 割付の候補: 起動 ・待ち受けに触る `M52` の `runOnce` を分ける波か、改善レーン。新規登録。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 9a674f6 -- migrations/ docs/design/ docs/handover/followup-backlog.md web/src/` は空。
- 段 A の 3 ファイルは段 B で無改変（`git diff a5eccae -- <3 ファイル>` が 0 行）。
- 既存の起動 ・停止のテスト `TestRunOnce_SIGTERMStopsLikeTrayQuitAndClosesDB` ・`TestRunResident*` は無改変で緑。
- `signal.go` ・`tray.go` の `runResident` の手順は無改変（`tray.go` は注記 1 行だけ）。
- E2E 全数・Vitest 全数・Go 全数（debug 含む）の記録は完了報告 §5.1。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

番号は起票時に registry で採番。マイグレの新規は無い。

- [ ] `DES-001` §2 の技術スタックの表（L121「Webフレームワーク ｜ Echo または Gin ｜ MIT」）: 採用＝Echo **v5**（`github.com/labstack/echo/v5`。M53-06 で v4 から移行。v4 のサポートは 2026-12-31 まで）を明記する。
- [ ] `SUPP-001` のライセンス表（L1960「Webフレームワーク(Go) ｜ `github.com/labstack/echo/v4` ｜ MIT」）: `echo/v4` → `echo/v5`。
- [ ] `DES-002` §3（起動）: 「HTTP の待ち受けは起動時に確保した `net.Listener` を `echo.StartConfig.Listener` で渡す。バナー ・待ち受けの行は出さない（`HideBanner` ・`HidePort`）。`e.Start` は使わない（Echo にシグナルを捕まえさせない）。停止はトレイの「終了」・シグナルとも `quit` →（`StartConfig.Start` の ctx を切る）→ 処理中の要求を最大 5 秒待つ（`GracefulTimeout`）」を足す（§1-2）。あわせて §1-6 の非対称（トレイの無い OS は待たずに終わる）を 1 行。
- [ ] `DES-002` §10.2 の L1705: **旧文**「Echo の `Start` はサーバのタイムアウトを上書きしない（実際の待ち受けのテストで固定した）。」→ **新文**「Echo v5 の `StartConfig` は `http.Server` を起動のたびにその場で作る（既定は `ReadTimeout` 30 秒だけ）。⇒ 上の 4 つの値は `StartConfig.BeforeServeFunc` で入れる（実際の待ち受けのテストと実バイナリのテストで固定した）。」（レビュー 中-4）
- [ ] `DES-002` §10.2 の L1694「実装は自前（Echo の middleware は追加の依存を引き込むため使わない）」: v5 でも同じ（v5.4.2 の `middleware` も `golang.org/x/time` を引き込む）。変更不要だが、版に依らないことを確かめた旨を注記してよい。
- [ ] `DES-002` §4.3: notice（`/api/notices/data-migration` ・`/ack`）の 500 も共通の形 `internal_error` で返す（§1-4）。followup `notice-500-uses-echo-default-error-shape` を閉じる。
- [ ] followup `echo-v5-migration` を閉じる ／ `x-crypto-openpgp-permanent-vuln-finding` を更新する（§4-2）／ 新規 2 件（§4-3 ・§4-6）。

---

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映（実施者は設計担当）。**

- **「移行の前に今の振る舞いを固める」テストは、まず v4（移行前）で赤くなりうると思って書く。** 本サブの B-3 の初版は「SIGTERM で 5 秒待つ」を期待して v4 で赤になった（実際は 2.46 ms で終わる）。期待を「あるべき姿」で書くと、移行の前から振る舞いが違うことに気づかないまま、移行で「直った」ように見える。⇒ 段 A は v4 で回して赤を見てから期待を確定する。
- **2 つの上限が重なる値は、片方だけを壊さないと固まったか分からない。** 停止の待ち時間は呼び出し側の ctx（5 秒）と `GracefulTimeout`（5 秒）の 2 か所にあり、破壊確認で `shutdownTimeout` を 10 秒にすると両方が動くため、`GracefulTimeout` を外しても緑のままの穴が見えなかった（レビュー 高-1）。⇒ 同じ値を 2 か所が使うときは、破壊確認を 1 か所ずつ行う。
- **「保てない差」と書く前に、その差を作る口が手元に来ていないかを見る。** `BeforeServeFunc` は `*http.Server` を丸ごと受け取るのに、`ErrorLog` の書式を「保てない」と書いた（レビュー 高-2）。⇒ 撤退条件に当たると書く前に、受け口の型を読む。
