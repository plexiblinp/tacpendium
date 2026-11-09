# M53-06 完了報告 — Echo v4 → v5 の移行（段 A＝今の振る舞いをテストで固める → 段 B＝v5.4.2 へ）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M53-06-echo-v5-migration.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M53-06-review-checklist.md` |
| 実施日 | 2026-10-24 |
| ブランチ | `claude/clever-lovelace-a5esha`（着手基点 `9a674f6`＝`Merge pull request #400`） |
| 製造 CLI | `/ipf M53-06`（`implement_plan_full`） |
| 段 | 段 (ii)（Go ・debug タグ ・Vitest ・E2E の全数 ＋ 常設の検査） |
| コミット | `31ad142`（notice の 500）→ `a5eccae`（段 A）→ `c058111`（段 B）→ `44fdf34`（NOTICE ・報告）→ `2011279`（レビューの取り込み）→ 以降は記録 |

---

## 0. Plan の承認（§9.4 ・開発者の決定）

Plan Mode で §3.3 の実査と §9.4 の 2 点を示した。開発者の回答は次のとおり（AskUserQuestion で選んでもらった）。

| 点 | 開発者の回答 | 決まった形 |
|---|---|---|
| §9.4-1 段 A の置き場と重さ | 「設計卓の推し (Recommended)」 | B-2 ・B-3 ・B-4 は**実バイナリ**（`http_binary_unix_test.go`）、B-1 ・B-6 ・B-2 の 4 値 ・B-5 の `/api` 側は **`runOnce` をプロセス内で動かす**（`http_contract_test.go`）。B-5 の `/assets` の欠けは **E2E の `m45-02`** で本文まで見る |
| §9.4-2 notice の 500 の形 | 「(b) 共通の形へ揃える (Recommended)」 | v4 のまま独立したコミット（`31ad142`）で先に変え、段 A はその新しい形を固めた（⇒ 段 B で段 A を書き換えずに済む） |

★Plan の承認について: Plan Mode は開発者の明示の承認の返事を待たずに抜けた（タイムアウトと見られる）。製造 CLI の「Plan Mode タイムアウト対策」の 3 に従い、**未決事項は 0 件**（§9.4 の 2 点は回答済み・撤退条件に当たらない）だったので、計画どおりに続行した。

---

## 1. 作ったもの（§1.2 の 1〜5）

| # | 作ったもの | 主なファイル |
|---|---|---|
| 1 | **段 A**＝Echo に依らない外形のテスト 9 本（＋ E2E 1 本へ確かめを足した）。v4 のまま緑。1 本のコミット `a5eccae` | `cmd/tacpendium/http_contract_test.go`（新規）・`cmd/tacpendium/http_binary_unix_test.go`（新規）・`web/e2e/m45-02-production-static-serving.spec.ts` ・テスト用の口 `httpServeHook`（`http_entry.go`） |
| 2 | **段 B**＝`github.com/labstack/echo/v5` **v5.4.2** へ。段 A のテストは**書き換えなし**で緑（§5.4） | 105 ファイル（`cmd/tacpendium` ・`internal/api/**`）・`go.mod` ・`go.sum` |
| 3 | **停止の振る舞いを保つ**＝`echoServer`（`StartConfig` を包む。`e.Start` を使わない ・`ctx` は本アプリが持つ ・`GracefulTimeout` 5 秒） | `cmd/tacpendium/http_entry.go` ・`main.go` ・`tray.go`（注記） |
| 4 | **`NewHTTPError` のメッセージ無し 13 件**に `http.StatusText(code)` を渡した（本文は今と同じ `{"message":"Not Found"}` 等）。**notice の 2 件は §9.4-2 (b) で共通の形へ** | `internal/api/static/handler.go`（4）・`internal/api/debug/handler.go`（9）・`internal/api/notice/handler.go`（2） |
| 5 | **`go mod tidy` の後の依存の変化**（§6） | `go.mod` ・`go.sum` ・`NOTICE` |

### 1.1 変更統計（`E-225`＝新規のつもりのファイルが `+` だけか）

`git diff --stat 9a674f6 -- . ':!docs'`（コード ・テストの全数。報告書類は除く）の末尾と、新規ファイル 2 本:

```
 112 files changed, 1133 insertions(+), 372 deletions(-)
 cmd/tacpendium/http_binary_unix_test.go | 247 +++++++++++++++++++++++
 cmd/tacpendium/http_contract_test.go    | 342 ++++++++++++++++++++++++++++++++
```

- **新規の 2 本は `+` だけ**（deletions 0）。
- 追加より削除が 6 行以上多いファイルは `go.sum` だけ（`git diff --numstat 9a674f6 | awk '$2>$1+5'` → `2 12 go.sum`＝外れた依存の行）。⇒ 既存のテストを上書きで消していない。
- ★上の数は段 B の時点のもの。**取り込みの後（`2011279`。`NOTICE` ・`scripts/vuln-exclusions.tsv` ・`echoServer` のテスト 4 本を含む）に取り直した値**: `113 files changed, 1284 insertions(+), 373 deletions(-)`。追加より削除が 6 行以上多いファイルは引き続き `go.sum` だけ（`2 12 go.sum`）。

### 1.2 変えていないもの（§2.2 ・§7.1-2）

- `migrations/` ・`web/src/` ・`docs/design/` ・`docs/handover/followup-backlog.md` ・`docs-map.md`。
- ★`web/` のうち `web/e2e/m45-02-production-static-serving.spec.ts`（＋8 行）だけは変えた。§0 の開発者の決定（B-5 の `/assets` の欠けを E2E で見る）にもとづく例外である（指示書 §2.2 は `web/` を変えないとする。レビュー 低-3）。
- **振る舞い**（タイムアウトの値 ・停止の時間 ・ログの形 ・エラーの形 ・IP の取り方）。**例外は §9.4-2 (b) の notice の 500 だけ**（開発者の決定）。
- `signal.go` ・`runResident`（`tray.go`）の手順。

---

## 2. 仕様（as-built）

### 2.1 起動 ・停止の結び方（`cmd/tacpendium/http_entry.go` の `echoServer`）

```go
echo.StartConfig{
	Listener:        <netutil.ListenAvailable ／ listenForRestart の待ち受け>,
	HideBanner:      true,
	HidePort:        true,
	GracefulTimeout: shutdownTimeout, // 5 秒（tray.go）。v5 の既定は 10 秒
	OnShutdownError: <エラーを控え、Shutdown の戻り値で返す>,
	BeforeServeFunc: func(hs *http.Server) error { applyServerTimeouts(hs, …); notifyHTTPServe(hs); return nil },
}.Start(ctx, e)   // ctx は echoServer が持つ context.WithCancel(context.Background())
```

- **`Start(_)`**（`httpServer` インタフェース）＝待ち受けが落ちたらそのエラーを返す。**止め始めたら（`Shutdown` が呼ばれたら）すぐに `http.ErrServerClosed` を返す**（v4 の `http.Server.Serve` に倣う）。
- **`Shutdown(ctx)`**＝`cancel()` で止め始め、`StartConfig.Start` が返る（処理中の要求が終わるか、`GracefulTimeout` の 5 秒で打ち切る）か、呼び出し側の `ctx`（トレイの「終了」の 5 秒）が切れるまで待つ（v4 の `http.Server.Shutdown` に倣う）。打ち切ったときは `OnShutdownError` で受けたエラー（`context.DeadlineExceeded`）を返す。**`Start` の前に呼ばれたら待ち受けを閉じて即座に nil を返し、その後の `Start` は `http.ErrServerClosed` を返す**。
- **v4 との差 2 点**（どちらも害の無い向き。レビュー 中-3 ・低-2）: (1) `Start` は止め始めの合図を見た時点で返るので、待ち受けが閉じる前に返りうる（v4 の `Serve` は閉じてから返った）。再起動の周回は `listenForRestart` が同じポートを待って取り直すため実害は無い。(2) `Start` の前の `Shutdown` は渡された待ち受けを閉じる（v4 の `Server.Shutdown` は `e.Listener` を閉じなかった）。
- **`http.Server.ErrorLog`**＝`BeforeServeFunc` で `log.New(os.Stdout, "echo: ", 0)` を入れ、v4 の `e.StdLogger` と同じ行き先 ・書式にした（レビュー 高-2）。
- **`e.Start` は使わない**。v5.4.2 の `e.Start` は中で `signal.NotifyContext(os.Interrupt, syscall.SIGTERM)` を作る（「examples/demos 用」）。本アプリは `signal.go` が捕まえ、トレイの「終了」と同じ `quit` で止める。
- **`StartConfig.Start` はシグナルを捕まえない**（v5.4.2 の `server.go` を読んで確かめた）。
- `address`（`bindAddr`）は v4 と同じく待ち受けに使われない（`Listener` があるため）。

### 2.2 ネットワークの結び方（§3.3-5）

- 待ち受けは今までどおり `main.go` が先に作る（`netutil.ListenAvailable`。アプリ内リストアの再起動の周回は `listenForRestart` で同じポートを取り直す）。作った `net.Listener` を `newEchoServer(e, listener, defaultServerTimeouts)` へ渡し、`StartConfig.Listener` に入れる。
- **再起動の周回**: 周回ごとに `runOnce` が `echo.New()` と `newEchoServer` を作り直す。前の周回の `echoServer` は `quit` → `Shutdown` で止まり、その `ctx` は周回の中で閉じる（周回をまたがない）。
- 根拠: E2E `web/e2e/m42-03-backup-restore.spec.ts`（アプリ内リストアの再起動＝同じプロセス ・同じポートで起動し直し、`bootId` が変わる）が v5 の E2E 全数の中で通っている（§5.1。レビュー 低-1）。

### 2.3 `UnwrapResponse` の扱い（`c.Response()` の 4 行）

| 箇所 | v5 の形 | `UnwrapResponse` が取れないとき（推測） |
|---|---|---|
| `internal/api/middleware/logger.go`（`Status` ・`Size`） | `responseStatusAndSize(c)` | **0 ・0** を記録する（水準は `accessLogLevel(0)`＝info） |
| `internal/api/auth/bodylimit.go`（`Committed`） | `responseCommitted(c)` | **書いたものとみなす（true）**＝二重に書かない側へ倒す |

★取れないのは「`Unwrap()` を持たない書き手へ差し替えたミドルウェアがある」ときだけである。本アプリには書き手を差し替えるミドルウェアが無いため起きない（推測。godoc にも書いた）。

### 2.4 notice の 500（§9.4-2 (b)）

`GET /api/notices/data-migration` ・`POST …/ack` で告知ファイルを読み書きできないとき:

- 旧: `500 {"message": "<err.Error()>"}`（Echo の既定の形。**本文にデータディレクトリの絶対パスが出ていた**）
- 新: `500 {"error":{"code":"internal_error","message":"サーバーエラーが発生しました"}}`（`DES-002` §4.3。兄弟の `app_update.go` と同じ文言＝推測で揃えた）。原因は `slog.ErrorContext` でログにだけ残す。
- 画面（`useDataMigrationNotice`）は 500 の本文を読まない（`retry: false` で告知が出ないだけ）。⇒ 画面の変更は無い。

### 2.5 保てない差

**なし**。★初版はここに「`http.Server.ErrorLog` の行の書式（v4＝標準出力 ・`echo: ` のテキスト、v5＝`e.Logger` の JSON）は保てない」と書いていたが、**事実でなかった**（レビュー 高-2）。`BeforeServeFunc` が `*http.Server` を受け取るので保てる。⇒ v4 と同じ形にした（§2.1）。

---

## 3. 着手前の確認（§3.3）

1. **`M53-03` はマージ済み**（`d243000`）。報告（基準 `f9f3f6b`）からの数の変化（コメント行を含む）:

| 項目 | 報告 | 着手基点 `9a674f6` |
|---|---:|---:|
| Echo を import する本番 ／ テスト | 61 ／ 41 | **62 ／ 43** |
| `echo.Context` | 175 | **177**（置き換えたのはコメントを含めて 178） |
| `NewHTTPError`（うちメッセージ無し） | 37（13） | 37（13） |
| `SetParamNames` ・`SetParamValues` | 28 行 | 28 行（14 組） |
| `c.Response()` の `.Status` ・`.Size` ・`.Committed` | 4 行 | 4 行 |

2. **v5 の最新＝v5.4.2**（`proxy.golang.org/github.com/labstack/echo/v5/@latest` → `"Version":"v5.4.2","Time":"2026-10-23T01:54:36Z"`）。同じ版の zip を proxy から取り、`server.go`（`StartConfig`）・`echo.go`（`DefaultHTTPErrorHandler` ・`ServeHTTP` ・`IPExtractor`）・`response.go`（`UnwrapResponse`）・`httperror.go` ・`group.go`（`Use` の副作用）・`LICENSE`（MIT）を読んだ。★v5.4.2 は公開から 1 日である（指示書 §2.1 の「v5 の最新の版」に従った）。
3. **段 A のテストの案**＝§5.3 の表。
4. **置き場**＝§0（§9.4-1）。実バイナリの起動では `[update_check] enabled = false` を書く（`DES-002` §10.1）。
5. **`ListenAvailable` ・`listenForRestart` と `StartConfig.Listener`**＝§2.2。
6. **停止の結び方**＝§2.1。
7. **段 (ii) の基準値**＝§5.1。

**撤退条件**: 1（保てない振る舞い）には当たらない（§2.5。初版は ErrorLog の書式を保てないとしていたが、保てた）。2（900 分超）にも当たらない。

### 3.1 着手前の実測で分かったこと（★v4 の今の振る舞い）

**★トレイの無い OS（Linux ・macOS）では、SIGTERM ・Ctrl-C を受けると、処理中の要求を待たずにすぐ終わる**（`http_binary_unix_test.go` の初版は「5 秒待つ」を期待して v4 で赤になり、実測は 2.46 ms だった）。

- 理由: `quit` は `srv.Shutdown(5 秒)` を呼ぶが、`Shutdown` を呼んだ時点で `Serve` が `ErrServerClosed` を返し、`runResident` の `<-done` が明ける。トレイの無い OS では `tray.Run` が先に返っているので、`runResident` は `Shutdown` の完了を待たずに返り、プロセスが終わる。
- トレイの在る Windows では、`quit` をメッセージループの中で同期に呼ぶので、`Shutdown`（最大 5 秒）を待ってから終わる。
- **本サブは振る舞いを変えない**（§1.3）ので、段 A はこの今の振る舞いを固めた（`TestHTTPBinary_SIGTERMExitsNormally`＝2 秒以内に正常終了）。停止の待ち時間の 5 秒は、`quit` を直接呼ぶプロセス内のテスト（`TestHTTPContract_QuitWaitsShutdownTimeoutForInFlightRequest`）が固める。
- ★v5 の `StartConfig.Start` は終了処理を待ってから返る。⇒ そのまま `Start` に結ぶと、Linux の SIGTERM が「5 秒待つ」へ変わる。`echoServer.Start` が止め始めた時点で返るのはこのためである（§2.1）。
- ★設計卓へ: 処理中の要求を待たずに DB を閉じうる（`runOnce` の `defer sqlDB.Close()`）。直すかは別の手番（設計伝達レポート §4 に followup の候補として書く）。

---

## 4. 破壊確認

### 4.1 段 A（§4.1。v4 で実施）

**(1) 停止の時間を変える**＝`tray.go` の `shutdownTimeout` を 5 秒 → 10 秒:

```
$ go test -count=1 -run 'TestHTTPContract_Quit' -v ./cmd/tacpendium/ ; echo "EXIT=$?"
EXIT=1
    http_contract_test.go:300: quit が返るまで 10.001864912s。want 約 5 秒(処理中の要求を shutdownTimeout まで待って打ち切る)
--- FAIL: TestHTTPContract_QuitWaitsShutdownTimeoutForInFlightRequest (10.61s)
```

**(2) タイムアウトの値を入れない**＝`main.go` の `applyServerTimeouts(e.Server, defaultServerTimeouts)` をコメントにする:

```
$ go test -count=1 -run 'TestHTTPContract_Served|TestHTTPBinary_SlowHeader' -v ./cmd/tacpendium/ ; echo "EXIT=$?"
EXIT=1
    http_binary_unix_test.go:225: 20 秒待っても接続が切られない(ReadHeaderTimeout が効いていない)
--- FAIL: TestHTTPBinary_SlowHeaderIsCutAfterReadHeaderTimeout (21.70s)
    http_contract_test.go:264: ReadHeaderTimeout = 0s, want 5s
    http_contract_test.go:267: ReadTimeout = 0s, want 10m
    http_contract_test.go:270: WriteTimeout = 0s, want 10m
    http_contract_test.go:273: IdleTimeout = 0s, want 2m
--- FAIL: TestHTTPContract_ServedServerHasTimeouts (0.31s)
```

戻した後の `git status --short`（段 A のコミット前。`tray.go` ・`main.go` の破壊は消えている）:

```
 M cmd/tacpendium/http_entry.go
 M cmd/tacpendium/main.go
?? cmd/tacpendium/http_binary_unix_test.go
?? cmd/tacpendium/http_contract_test.go
```

（`main.go` ・`http_entry.go` の `M` は段 A の口 `httpServeHook` の追加。`grep -c BREAK cmd/tacpendium/main.go` → 0）

### 4.2 段 B（§4.3。v5 で実施）

**`BeforeServeFunc` を外す**（`echoServer.startConfig` から項目ごと消す）:

```
$ go test -count=1 -run 'TestHTTPContract_Served|TestHTTPBinary_SlowHeader|TestReadHeaderTimeout' -v ./cmd/tacpendium/ ; echo "EXIT=$?"
EXIT=1
    http_binary_unix_test.go:225: 20 秒待っても接続が切られない(ReadHeaderTimeout が効いていない)
--- FAIL: TestHTTPBinary_SlowHeaderIsCutAfterReadHeaderTimeout (21.73s)
    http_contract_test.go:261: httpServeHook が呼ばれていない(待ち受けの直前に http.Server を渡していない)
--- FAIL: TestHTTPContract_ServedServerHasTimeouts (0.31s)
    http_entry_test.go:143: server kept the slow connection open for 5s (ReadHeaderTimeout not applied)
--- FAIL: TestReadHeaderTimeout_ClosesSlowRequest (5.00s)
```

★v5 の既定の `http.Server`（`ReadTimeout` 30 秒だけ）では、ヘッダの途中で止めた接続が 20 秒たっても切られない（v5 の既定が効く）ことも、ここで見えている。

戻した後: `grep -c BREAK cmd/tacpendium/http_entry.go` → 0。破壊の行は残っていない（コミット `c058111` の `http_entry.go` に `BeforeServeFunc` がある）。★このときの `git status --short` の出力は取っていない（段 B の未コミットの変更 105 ファイル ＋ `go.mod` ・`go.sum` が並んでいた。指示書 §4.3 の形と違う＝レビュー 低-4。後から作ると観測ではなく再現になるため、作らない）。

### 4.3 取り込み（レビュー 高-1 ・高-2）

`GracefulTimeout` の行と `hs.ErrorLog = …` の行を同時に壊した:

```
$ go test -count=1 -run 'TestEchoServer_Graceful|TestEchoServer_ErrorLog' -v ./cmd/tacpendium/ ; echo "EXIT=$?"
EXIT=1
    http_entry_test.go:194: Shutdown が返るまで 10.000506219s。want 約 5 秒(GracefulTimeout ＝ shutdownTimeout)
--- FAIL: TestEchoServer_GracefulTimeoutBoundsShutdown (10.30s)
    http_entry_test.go:267: ErrorLog が入っていない
--- FAIL: TestEchoServer_ErrorLogKeepsV4Format (0.00s)
```

戻した後の `git status --short`（`grep -c BREAK cmd/tacpendium/http_entry.go` → 0）:

```
 M cmd/tacpendium/http_entry.go
 M cmd/tacpendium/http_entry_test.go
 M scripts/vuln-exclusions.tsv
?? docs/progress/m53-06-review.md
```

（`M` は取り込みの変更そのもの。コミット `2011279`）

---

## 5. テスト

### 5.1 段 (ii)（★取り込みの後＝`2011279` で回し直した値に差し替えた。出力はファイルへ全量を落とした）

```
$ make test-go > go-c.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL|^FAIL" go-c.txt; grep -c "^ok" go-c.txt
EXIT=0
0
72
$ make test-go-debug > godbg-c.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL|^FAIL" godbg-c.txt; grep -c "^ok" godbg-c.txt
EXIT=0
0
73
$ make e2e > e2e-full2.txt 2>&1; echo "EXIT=$?"; grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" e2e-full2.txt; grep -c "✘" e2e-full2.txt
EXIT=0
  492 passed (10.5m)
0
```

Vitest は取り込みの前（`c058111` ＋ `NOTICE`）の値である。取り込み（`2011279`）は `cmd/` ・`scripts/` ・`docs/` だけを変え、`web/` に触れていないため回し直していない（`git diff --stat 44fdf34 2011279 -- web/` は空）:

```
$ make test-web > web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  265 passed (265)
      Tests  3549 passed (3549)
```

- `make test-go` ・`make test-go-debug` の両方を回した（`internal/api/debug/routes_noop.go` が `!debug` で、本サブはそれを触っている）。
- 取り込みの前の 1 回目も同じ結果だった（Go ・debug とも EXIT=0 ・FAIL 0 ／ E2E 492 passed ・✘ 0）。
- E2E の全数の出力に `m45-02-production-static-serving.spec.ts:26:3`（段 A で確かめを足したテスト）の `✓` がある。
- ★Vitest は `web/src/` を触っていないため、件数は本サブで動いていない（基準として記録）。
- 取り込みの後の `go vet ./...` ・`go vet -tags=debug ./...` → どちらも EXIT=0。

### 5.2 段 (i)

- 段 A のコミットの前（v4）: `make test-go` EXIT=0 ・FAIL 0 ／ `make test-go-debug` EXIT=0 ・FAIL 0 ／ `make e2e-only P=m45-02` EXIT=0（2 passed）／ `cd web && pnpm typecheck:e2e` EXIT=0。
- notice のコミットの前（v4）: `make test-go` EXIT=0 ・FAIL 0。

### 5.3 段 A のテストの一覧（§1.2-1 ・B-1〜B-6 との対応）

| # | テスト | 種類 | 何を外から見るか | v5 で効く差 |
|---|---|---|---|---|
| B-1 ・B-6 | `TestHTTPContract_AccessLogRemoteIPStatusAndBytes` | プロセス内 | `X-Forwarded-For` ・`X-Real-IP` を付けても、アクセスログの `remote_ip` が `127.0.0.1`。`status`=200 ・`bytes`＝返した本文の長さ | `RealIP` の既定 ・`c.Response()` の型 |
| B-5 | `TestHTTPContract_ErrorResponseShapes` | プロセス内 | 未登録の `/api` の経路が 404 ・本文 `{"message":"Not Found"}`（アクセスログは status 200 ＋ error あり＝今の振る舞い）／ 告知を読めない 500 が共通の形 | 既定のエラーハンドラ ・ルータの 404 |
| B-6 | `TestHTTPContract_BodyLimit413` | プロセス内 | 認証 API へ上限超えの本文（長さの申告あり ・chunked）→ 413 ・`error.code = request_body_too_large` | `Committed` の経路の型 |
| B-2 | `TestHTTPContract_ServedServerHasTimeouts` | プロセス内 | **実際に Serve する** `*http.Server`（`httpServeHook`）の 4 値＝5 秒 ・10 分 ・10 分 ・2 分 | `StartConfig` がその場で作る `http.Server` |
| B-3 | `TestHTTPContract_QuitWaitsShutdownTimeoutForInFlightRequest` | プロセス内 | 処理中の要求を握ったまま `quit`（トレイの「終了」）→ 約 5 秒（4〜8 秒）で返る ・待ち受けが閉じる | 呼び出し側（`quit`）の 5 秒。★`GracefulTimeout`（既定 10 秒）は**固めない**——呼び出し側の 5 秒の ctx が先に効くため（レビュー 高-1。外しても緑だった）。その値は段 A ではない `TestEchoServer_GracefulTimeoutBoundsShutdown` が固める |
| B-3 | `TestHTTPBinary_SIGTERMExitsNormally` | 実バイナリ | 処理中の要求を握ったまま SIGTERM → 2 秒以内に**正常終了**（§3.1） | `e.Start` のシグナル ・`StartConfig.Start` が終了を待つ |
| B-2 | `TestHTTPBinary_SlowHeaderIsCutAfterReadHeaderTimeout` | 実バイナリ | ヘッダを送り切らない接続が約 5 秒（4〜8 秒）で切られる | `ReadHeaderTimeout` |
| B-4 | `TestHTTPBinary_NoEchoBannerOnStdout` | 実バイナリ | 起動から停止まで、標準出力 ・標準エラーに `High performance` ・`minimalist Go web framework` ・`server started` ・`⇨` が出ない | `HideBanner` ・`HidePort` の置き場 |
| B-5 | `m45-02` E2E（足した確かめ） | E2E（embed 配信） | `/assets` の欠け ・未登録の `/api`（static の handler）が 404 ・本文 `{"message":"Not Found"}` | `NewHTTPError` のメッセージが必須に |

- 実バイナリのテストは `//go:build !windows`（`syscall.Kill` が無い）で、`-short` では省く。バイナリは `sync.Once` で 1 回だけリンクする（`go build ./cmd/tacpendium`。タグなし）。
- **指示書 §3.3-3 の例のうち、固めなかったもの**: B-3 の「二重の停止が起きない」を**プロセスの外から**確かめる案（1 度目の SIGTERM の後、2 度目の SIGTERM で即座に終わる）。§3.1 のとおり v4 は 1 度目ですぐ終わるため、v4 で観測できず、段 A に置けなかった。⇒ `e.Start` を使わないことは §2.1 の構造（`StartConfig.Start` はシグナルを捕まえない）と、`TestHTTPBinary_SIGTERMExitsNormally`（Echo が先に捕まえて 10 秒待てば赤）で担保した。
- 握る要求の経路＝`POST /api/auth/login`（本文を読む ・副作用が無い。推測: 本文を読むどの POST でもよい）。

### 5.4 段 A のテストを書き換えていないこと（§2.3）

```
$ git diff --stat a5eccae -- cmd/tacpendium/http_contract_test.go cmd/tacpendium/http_binary_unix_test.go web/e2e/m45-02-production-static-serving.spec.ts
$ echo "diff-lines=$(git diff a5eccae -- <同じ 3 ファイル> | wc -l)"
diff-lines=0
```

★段 B の時点では diff 0 である。**レビューの取り込み（`2011279`）で段 A のファイルを 1 件だけ書き換えた**: `http_contract_test.go` の `TestHTTPContract_QuitWaitsShutdownTimeoutForInFlightRequest` の godoc（コメント 3 行）。何を＝「Echo v5 の既定の待ち時間は 10 秒である」の 1 文を、「本テストが固めるのは呼び出し側の 5 秒であり、`GracefulTimeout` はここでは見えない」へ。なぜ＝**記述の誤り**（v5 の API の形でも振る舞いの差でもない）。テストの本体は変えていない（レビュー 高-1。§2.3 の報告）。

★**測り口の移動**（レビュー 中-2）: 段 A のテストのファイルは変えていないが、B-2（プロセス内）の測り口 `notifyHTTPServe` を呼ぶ本番コードの位置が、段 B で `main.go`（v4＝`notifyHTTPServe(e.Server)`）から `echoServer` の `BeforeServeFunc` の中（`http_entry.go`）へ移った。理由＝v5 に `e.Server` が無く、要求を受ける `http.Server` は `StartConfig` がその場で作るため。B-2 の実効（ヘッダの読み取りの上限 5 秒）は、測り口を使わない実バイナリのテスト `TestHTTPBinary_SlowHeaderIsCutAfterReadHeaderTimeout` が独立に見ている。

v5（`c058111` の作業ツリー）で段 A ＋関連のテストを `-v` で回した:

```
$ go test -count=1 -run 'TestHTTPBinary|TestHTTPContract|TestReadHeaderTimeout|TestApplyServerTimeouts|TestRunOnce_SIGTERM' -v ./cmd/tacpendium/ ; echo "EXIT=$?"
EXIT=0
--- PASS: TestHTTPBinary_SIGTERMExitsNormally (1.72s)
--- PASS: TestHTTPBinary_SlowHeaderIsCutAfterReadHeaderTimeout (5.32s)
--- PASS: TestHTTPBinary_NoEchoBannerOnStdout (0.31s)
--- PASS: TestHTTPContract_AccessLogRemoteIPStatusAndBytes (0.31s)
--- PASS: TestHTTPContract_ErrorResponseShapes (0.31s)
--- PASS: TestHTTPContract_BodyLimit413 (0.31s)
--- PASS: TestHTTPContract_ServedServerHasTimeouts (0.31s)
--- PASS: TestHTTPContract_QuitWaitsShutdownTimeoutForInFlightRequest (5.61s)
--- PASS: TestApplyServerTimeouts_SetsAllFour (0.00s)
--- PASS: TestReadHeaderTimeout_ClosesSlowRequest (0.30s)
--- PASS: TestRunOnce_SIGTERMStopsLikeTrayQuitAndClosesDB (0.31s)
ok  	github.com/plexiblinp/tacpendium/cmd/tacpendium	14.806s
```

### 5.5 段 B で書き換えた既存のテスト（段 A ではない ・v5 の API の形だけ）

| ファイル | 何を | なぜ |
|---|---|---|
| `cmd/tacpendium/http_entry_test.go` | `TestApplyServerTimeouts_SetsAllFour` は `&http.Server{}` を直接渡す ／ `TestReadHeaderTimeout_ClosesSlowRequest` は `newEchoServer` を通して待ち受ける | v5 に `e.Server` ・`e.Listener` ・`e.Close` が無い |
| ハンドラのテスト 8 ファイル（14 組 28 行） | `SetParamNames` ＋ `SetParamValues` → `SetPathValues(echo.PathValues{{Name, Value}})` | v5 で削除 |
| `internal/api/notice/handler_test.go` | `TestGetAndAck_ReadFailureUsesCommonErrorShape` を足した（`31ad142`） | §9.4-2 (b) |
| `cmd/tacpendium/http_entry_test.go` | `echoServer` の契約の単体テスト 4 本を足した（`2011279`）＝`TestEchoServer_GracefulTimeoutBoundsShutdown` ・`…ShutdownReturnsCallerCtxError` ・`…ShutdownBeforeStart` ・`…ErrorLogKeepsV4Format` | レビュー 高-1 ・高-2 ・中-1 |
| 全テスト | import のパス ・`echo.Context` → `*echo.Context` | v5 の型 |

---

## 6. 依存の変化（`go mod tidy` の後 ・§1.2-5）

```
$ git diff 9a674f6 -- go.mod   （抜粋）
-	github.com/labstack/echo/v4 v4.15.4
+	github.com/labstack/echo/v5 v5.4.2
-	github.com/labstack/gommon v0.5.0 // indirect
-	github.com/mattn/go-colorable v0.1.15 // indirect
-	github.com/valyala/bytebufferpool v1.0.0 // indirect
-	github.com/valyala/fasttemplate v1.2.2 // indirect
-	golang.org/x/crypto v0.57.0 // indirect
 go.sum | 14 ++------------
```

- **外れた**: `labstack/gommon` ・`mattn/go-colorable` ・`valyala/bytebufferpool` ・`valyala/fasttemplate` ・**`golang.org/x/crypto`**。
- **残った**: `mattn/go-isatty`（別の経路の間接依存）・`golang.org/x/net`（v5 の `require` にある）。`golang.org/x/time` は**増えていない**（v5 の `require` にあるが、`middleware` パッケージを import しないため刈り込まれる）。
- **`x/crypto` はビルドに入らない**: `go list -deps ./...` ・`go list -deps -tags=debug,embed_web ./...` の `golang.org/x/crypto` の行＝0 ／ `go mod why -m golang.org/x/crypto` →「main module does not need module golang.org/x/crypto」。
- **govulncheck**: クラウドのセッションでは回らなかった（`govulncheck ./...` → EXIT=1 ・`fetching vulnerabilities: Get "https://vuln.go.dev/index/modules.json.gz": Forbidden`）。**⇒ 2026-10-31 に開発者が devContainer で回し、`GO-2026-5932` が出なくなったことを確かめた**（下の出力。Go 側は finding 0 件）。

```
node ➜ /workspaces/combomgr (claude/clever-lovelace-a5esha) $ APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh
アプリビルド前 サプライチェーン安全確認  (2026-10-31 08:17)
=== 1. Go 依存の整合性 (go mod verify) ===
  OK: all modules verified
=== 2. Go 既知脆弱性 (govulncheck) ===
  OK: 既知脆弱性なし(finding 0 件)
=== 4. 除外の一覧 (scripts/vuln-exclusions.tsv) ===
  一覧に在るが出ていない: GHSA-vfj7-8cjw-p6xm (npm) → 直った ・依存が外れた可能性。一覧の行を見直す
  一覧に在るが出ていない: GO-2026-5932 (go) → 直った ・依存が外れた可能性。一覧の行を見直す
=== 総合判定 ===
WAIT
```

（抜粋。節 3〔npm〕と節 4 の「除外した」の行は省いた。全文は設計伝達レポート §4-8 に ID を並べた）

- ★**総合判定の WAIT は npm 側だけが原因であり、M53-06 の起因ではない**。除外の一覧に無いもの＝high 1（zod）・moderate 5（vite 3 ・@vitest/mocker 2）・low 1（vite）。本ブランチは web の依存を変えていない（`git diff --stat 9a674f6 -- web/package.json web/pnpm-lock.yaml` が空）。⇒ main でも同じに出る新しい勧告である。設計伝達レポート §4-8 で設計卓へ回す。
- **`scripts/vuln-exclusions.tsv` の `GO-2026-5932` の行**は、**行は残し、説明の列だけを v5 の事実へ直した**（`2011279`。レビュー 高-3。3 列目 dependency ・5 列目 reason ・6 列目 revisit。判定に使う 1 列目 ・2 列目は不変）。上の確認で「一覧に在るが出ていない」になった。⇒ 行は外してよい状態である。外すのは、followup `x-crypto-openpgp-permanent-vuln-finding` と一緒に設計卓 ・開発者が決める（指示書 §10）。
- **`NOTICE`** の「Go の直接依存 7 件」の Echo の行を `echo/v4` → `echo/v5`（MIT。v5.4.2 の `LICENSE` を読んだ）へ直し、1 行の注記を足した（先例＝`M43-11` が同じ節の数を直した）。

---

## 7. 品質チェック（§7.3）・常設の検査（段 (ii)）

- `go vet ./...` → EXIT=0 ／ `go vet -tags=debug ./...` → EXIT=0（`c058111` の時点）。
- `gofmt -l cmd internal` → 出力なし。

`check-artifact-integrity.sh` を 1 本目に、`docs/process/rules-machine-checks.md` の表の全数（リリース系 5 本を除く）を、段 B ＋ `NOTICE` の時点で回した:

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-derived-docs EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
```

報告を入力に取る検査（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory`）は、報告を書き終えた後に §10 で回し直す。

---

## 8. 開発者の手動確認（§7.1-4）— **1〜6 とも済み**

本セッション（Linux のクラウドのコンテナ）では Windows の配布物を動かせない。以下を開発者に依頼する。

1. Windows の配布物（`make build-windows`）で起動する。ブラウザが開き、画面が出る。
2. LAN モードで、スマホなど LAN の端末から開ける。
3. トレイの「終了」で止まる（確認のダイアログ → アイコンが消え、プロセスが残らない）。
4. アプリ内リストア（設定 → バックアップからの復元）の再起動で、同じポートに戻ってくる。
5. 既定のポート（47318）を別のプロセスで塞いでから起動すると、次の空きポートへ退避する。
6. （任意）`govulncheck ./...` が回る環境で、`GO-2026-5932` が出なくなったか。

| # | 結果 | 環境 |
|---|---|---|
| 1〜4 | **合格** | 2026-10-31 ・開発者の Windows ・本ブランチを取り込んで `make build-windows` で組んだ配布物（`dist/tacpendium-windows-amd64.exe`）・LAN モード。開発者の報告（逐語＝「dまではOKです」） |
| 5 | **合格**（47318 を塞いで起動すると 47319 で開いた） | 同上 ・LAN モード。PowerShell の `$l = [System.Net.Sockets.TcpListener]::Create(47318); $l.Start()` で塞いだ。開発者の報告（逐語＝「成功しました。47319で開きました。」）。いきさつは表の下 |
| 6 | **合格**（`GO-2026-5932` が「一覧に在るが出ていない」になり、Go の finding は 0 件） | 2026-10-31 08:17 ・開発者の devContainer ・ブランチ `claude/clever-lovelace-a5esha` ・`APP_CHECK_GO_VULN=1 bash scripts/app-build-supplychain-check.sh`（出力は §6）。総合判定 WAIT は npm 側が原因で M53-06 と無関係（§6） |

**5 のいきさつ**: 最初は IPv4 だけで塞いだ（`TcpListener([System.Net.IPAddress]::Any, 47318)`）。この塞ぎ方では、LAN モードのアプリは退避せずに 47318 で開いた。そのときの `netstat -ano | findstr :47318` には、アプリ（PID 32800）側の `[::1]:47318` の行があった（ブラウザ PID 7680 との接続）。また、PowerShell（PID 33544）の `127.0.0.1:47318` の行は、アプリの起動時の二重起動の確かめ（`detectRunningInstance`）が繋がった跡と読める。⇒ アプリは IPv6 の `[::]:47318` で待ち受けていた。推測: Go の `net.Listen("tcp", "0.0.0.0:47318")` はワイルドカードをデュアルスタック（`[::]`）で開く。Windows は、別のプロセスが IPv4 の 0.0.0.0:47318 だけを握っていても、それを許す。IPv4 と IPv6 の両方を握る `TcpListener::Create(47318)` で塞いで初めて退避した。ポートを探す処理（`netutil.ListenAvailable`）は v4 から変えていないので、M53-06 の回帰ではない。ただ、実運用でも「他のアプリが IPv4 だけで 47318 を握っている」と同じことが起きうるので、設計伝達レポート §4-9 で followup の候補として設計卓へ回した。★Windows の `netstat` ・`Get-NetTCPConnection` には、PowerShell の待ち受けの LISTENING の行が 3 回とも出なかった（理由は未確定）。最後は `Test-NetConnection` ・`$l.LocalEndpoint` で確かめる手順を案内した。

---

## 9. レビューと取り込み（Phase B ・C）

- レビュー報告書: `docs/progress/m53-06-review.md`（fresh subagent。指摘＝高 4 ・中 4 ・低 6 ＝全 14 件）。
- 取り込み: `2011279`。採否と理由は同報告書の「取り込み結果（自動トリアージ）」節。**採用 13 ・不採用 1**（低-5＝`"internal_error"` のリテラル。既存の 10 か所と同じ慣習のため。一括の置き換えの候補として設計伝達レポート §4 へ）。**「高」の不採用は 0 件。**
- 高-4（開発者の手動確認 ・govulncheck）はコードで直す指摘ではない。§8 の記入を開発者に依頼する（完了の承認はその後）。
- 再レビューの往復: 0 回（初回のみ。停止規律の上限 2 回の内側）。

---

## 10. 報告を書いた後の検査

`progress-log.md` へ索引行を追記し、本報告 ・レビュー報告書 ・設計伝達レポートを書き終えた後に回した（本節を書いた後にもう一度回し、同じ結果だった）:

```
check-progress-log-index EXIT=0             結果: 違反なし
check-completion-report-md-emphasis EXIT=0  結果: 違反なし
check-doc-inventory EXIT=0                  結果: 型に無いファイルなし
check-stop-discipline EXIT=0                結果: 違反なし
check-artifact-integrity EXIT=0             結果: 違反なし
check-md-emphasis docs/progress/M53-06-completion-report.md                        EXIT=0 検出: 0 行
check-md-emphasis docs/progress/m53-06-review.md                                   EXIT=0 検出: 0 行
check-md-emphasis docs/handover/design-reports/20261024-m53-06-design-exceptions.md EXIT=0 検出: 0 行
```

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 本サブでは起票しない（設計卓が受理の手番で起票＋同時反映＝指示書の CHANGE の行）。原稿は設計伝達レポート §6（`DES-001` §2 ・`DES-002` §3 ・§10.2 ・§4.3 ・`SUPP-001` のライセンス表）。
- **マイグレ連番**: 消費なし（`migrations/` 不変）。
- **版を上げた文書**: なし。
- **`NOTICE`**: Echo の行を v5 へ直した（`44fdf34`。§6）。
- **`scripts/vuln-exclusions.tsv`**: `GO-2026-5932` の説明の列を v5 の事実へ直した（`2011279`。§6）。2026-10-31 の govulncheck で出なくなったことを確かめた。行を外すかは設計卓 ・開発者。
- **`SUPP-001`**（`docs/design/supp-001-detailed-design.md` L1960）に `echo/v4` の記述がある。設計書は製造が直さない（`AGENTS.md` §8）。設計伝達レポート §6 の CHANGE 原稿に入れた。
- **`progress-log.md` の索引行**: 追記した（`### M53-06:` の節。検査の結果は §10）。
- **設計伝達レポート**: 作った（`docs/handover/design-reports/20261024-m53-06-design-exceptions.md`。§2 は 0 件）。
- `docs-map.md` は再生成しない（設計卓が行う＝`D-979`）。
