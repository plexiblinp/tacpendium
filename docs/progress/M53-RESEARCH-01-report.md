# M53-RESEARCH-01 調査報告: 依存ライブラリのサポート期限の棚卸し（Echo v4 の EOL を起点に）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M53-RESEARCH-01-dependency-support-inventory.md` v1.0.0 |
| 種別 | 調査報告（read-only ・judgement-free） |
| 実施 | 製造担当 Claude Code（クラウドセッション ・自動モード ・ブランチ `claude/wizardly-dirac-0006l9`）／ 2026-10-23 |
| 基準 commit | `f9f3f6b`（`Merge pull request #394`）。使用中の版はすべてこの commit の値 |
| 変更したファイル | 本報告 ＋ `docs/progress/progress-log.md` への索引行の追記だけ（指示書 §0.2 の例外 2 件） |

## 0. 要旨

- Echo v4 → v5 の影響（`cmd` ・`internal` の 102 ファイル）。Echo を import するのは本番 61 ・テスト 41 ファイル。`echo.Context` は本番 154 件（42 ファイル）・テスト 21 件（13 ファイル）。v5 で消える ・形が変わる API の使用は、起動 ・停止で 7 か所（`HideBanner` ・`HidePort` ・`e.Server` ・`e.Listener` ・`Start` ・`Shutdown` ・`httpServer` インタフェース）、`NewHTTPError` が 37 件（うち本番ビルドの経路は 6 件 ・引数にメッセージが無いもの 13 件）、`c.Response()` の `.Status` ・`.Size` ・`.Committed` が 4 行、テストの `SetParamNames` ・`SetParamValues` が 28 行。Echo の `middleware` パッケージは使っていない（0 件）。
- 振る舞いが変わりうる 9 項目（§2.4）のうち、Echo に依らない E2E が覆うのは 3 項目、一部だけ覆うのが 2 項目、覆わないのが 4 項目（`RealIP` の既定 ・サーバのタイムアウト ・シグナルと停止 ・ログの出力）。
- 緊急度「高」は 4 件（Echo v4 ・react-router-dom 6 ・Go 1.26 ・pnpm 9）、「中」は 20 件（§3）。
- 開発者の見立て（§1.1）の 3 つの事実（v5 の公開日 ・v4 の期限 ・Go 1.25 以上）はどれも一次情報と一致した。ただし、指示書が出典にした GitHub の 2 つの URL は、本セッションでは取得できなかった（§2.7）。
- 想定外の発見（§6）: pnpm 10.x のサポートも 2027-04-30 までである（`M53-05` の上げる先）。react-router は 8 系がすでに出ていて、公式の方針では 6.x がサポート外になっている。v5 は `x/crypto` に依存しない。

## 1. 調べ方

### 1.1 基準と範囲

- 基準 commit は `f9f3f6b`。調べる最中にこのブランチの作業ツリーは変えていない（`git status --short` は空）。
- Echo の数は `cmd/` と `internal/` の `*.go` だけを走査した（Echo を import するファイルはこの 2 か所にしか無い。`grep -rl "labstack/echo" --include=*.go .` の 102 件がすべてこの中にある）。本番とテストは `_test.go` の有無で分けた。コメント行（行頭が `//`）は除いた。

### 1.2 使ったコマンド（逐語）

```bash
git log --oneline -1
grep -rl "labstack/echo" --include=*.go .
grep -o 'echo\.Context' <本番 ／ テストのファイル一覧> | wc -l
grep -rn -E "<各 API のパターン>" --include=*.go cmd internal | grep -v -E "^\S+:[0-9]+:\s*//"
#   パターンの例: 'echo\.NewHTTPError\(' ／ 'echo\.NewHTTPError\(http\.Status[A-Za-z]+\)' ／
#   'SetParamNames|SetParamValues' ／ 'c\.Bind\(' ／ '\.Committed' ／ 'RealIP|IPExtractor' ／
#   'HTTPErrorHandler|DefaultHTTPErrorHandler' ／ 'echo/v4/' ／ 'echo\.Header[A-Za-z]+'
go mod graph | grep -E "golang.org/x/crypto|golang.org/x/time|labstack/gommon|valyala|mattn"
go mod why -m golang.org/x/crypto golang.org/x/net golang.org/x/time github.com/labstack/gommon ...
go list -deps ./... | grep -E "golang.org/x/(crypto|net|time)|gommon|valyala|mattn"
go list -f '{{.ImportPath}} {{join .Imports " "}}' -deps ./...   # x/crypto を import するパッケージ
```

### 1.3 一次情報の取り方

| 取り方 | 対象 | 結果 |
|---|---|---|
| `https://proxy.golang.org/<module>/@latest` ・`/@v/<ver>.info` | Go の直接依存 ・Echo v4 ／ v5 ・Go のツールチェイン（`golang.org/toolchain`） | 取得できた |
| `https://registry.npmjs.org/<pkg>`（`dist-tags` ・`time` ・`deprecated`） | `web/package.json` の直接依存 47 件 ・pnpm | 取得できた |
| `https://raw.githubusercontent.com/<owner>/<repo>/<ref>/<file>` | Echo の README ・ROADMAP ・SECURITY ・`API_CHANGES_V5.md` ・v5 の `go.mod` ・ソース。Go の release policy（`golang/website`）・リリースの周期（`golang/wiki`）。Node の `schedule.json`。pnpm ・react-router ・zod ・React ・Vite ・Vitest ・Playwright の方針の文書 | 取得できた（404 になったものは表に書いた） |
| `https://github.com/...`（HTML）・`https://api.github.com/...` | リリースのページ ・アーカイブの有無 | **確認不能**（本セッションの通信の規則で拒否。`api.github.com` は「GitHub access to this repository is not enabled for this session」、`github.com` は HTTP 403） |
| `https://go.dev/...` ・`https://endoflife.date/...` | Go のリリースの履歴 ・EOL の集約 | **確認不能**（プロキシが接続を拒否＝`connect_rejected`） |

取得したファイルは、作業用の置き場（スクラッチパッド）に置いただけで、リポジトリには入れていない。

### 1.4 緊急度の付け方（指示書 §4 の基準を機械的に当てた）

- **高**＝期限切れ、または期限が 2027-04-22（2026-10-22 から 6 か月）以内。
- **中**＝期限が 2027-10-22（1 年）以内、またはメンテの停滞。
- **低**＝それ以外。
- **「メンテの停滞」はこう決めた**＝**使っているメジャーの系列の最後のリリースが 2025-10-22 より前**（1 年以上出ていない）、またはアーカイブ ・非推奨の表明がある。パッケージ全体（別のメジャー）が動いていても、使っている系列が止まっていれば停滞に数えた。**★この線は本調査が置いたものである。** 小さく完成している部品（`clsx` 等）も、機械的に「中」に入る。
- 期限の日付が公表されていないものは「公表なし」と書いた。Go 1.26 だけは、公表されている周期（後述）から期限の月を数えた。そのことは表に書いた。

## 2. 調査 1：Echo v4 → v5

### 2.1（1-1）`echo.Context` を使う箇所

| | ファイル | `echo.Context` の件数 | Echo を import するファイル |
|---|---:|---:|---:|
| 本番 | 42 | 154 | 61 |
| テスト | 13 | 21 | 41 |

- v5 では `Context` がインタフェースから構造体になり、ハンドラは `func(c *echo.Context) error` に変わる（`API_CHANGES_V5.md`「1. Context: Interface → Concrete Struct」）。⇒ 上の 175 件はすべて書き換えの対象になる。
- 関連する型の使用: `echo.HandlerFunc` 本番 9（8 ファイル）・テスト 1 ／ `echo.MiddlewareFunc` 本番 9（8 ファイル）・テスト 1 ／ `*echo.Group` 本番 21（19 ファイル）／ `*echo.Echo` 本番 1 ・テスト 39 ／ `echo.New()` 本番 1 ・テスト 80（41 ファイル）／ `e.NewContext(` テスト 41（16 ファイル）／ `.ServeHTTP(` テスト 192（43 ファイル）。

### 2.2（1-2）v5 で削除 ・変更された API の使用箇所

#### (a) 起動 ・待ち受け ・停止

| 箇所 | 使っているもの | v5 での扱い（一次情報） |
|---|---|---|
| `cmd/tacpendium/main.go:463` ・`:464` | `e.HideBanner = true` ・`e.HidePort = true` | Echo の構造体から削除。`StartConfig` の項目になる（`API_CHANGES_V5.md`「Echo struct changes」） |
| `cmd/tacpendium/main.go:466` | `applyServerTimeouts(e.Server, defaultServerTimeouts)` | `Server *http.Server` は削除（同上）。v5.4.2 の `StartConfig.start` は `http.Server` を**毎回その場で作る**（`ReadTimeout: 30 * time.Second` だけを持つ）。`*http.Server` に触れる口は `StartConfig.BeforeServeFunc func(s *http.Server) error`（`server.go` v5.4.2） |
| `cmd/tacpendium/main.go:627` | `e.Listener = listener` | `Listener net.Listener` は Echo から削除（同上）。v5.4.2 では `StartConfig.Listener` がある（「Listener is used to start server with the custom listener.」） |
| `cmd/tacpendium/tray.go:118-121` | `type httpServer interface { Start(address string) error; Shutdown(ctx context.Context) error }`。注記は「`*echo.Echo` が満たす」 | v5.4.2 の `echo.go` に `func (e *Echo) Shutdown` ・`Close` は**無い**（grep で 0 件）。⇒ `*echo.Echo` はこのインタフェースを満たさなくなる |
| `cmd/tacpendium/tray.go:154` | `srv.Start(bindAddr)` | v5.4.2 の `func (e *Echo) Start(address string) error` は残っているが、中身は `StartConfig{Address: address}` と `signal.NotifyContext(..., os.Interrupt, syscall.SIGTERM)` を作って `sc.Start` を呼ぶだけ。コメントは「this method is created for use in examples/demos」 |
| `cmd/tacpendium/tray.go:172` | `srv.Shutdown(ctx)`（`shutdownTimeout = 5 * time.Second`・`tray.go:45`） | Echo の `Shutdown` は無い。v5 の停止は `StartConfig.Start(ctx, h)` に渡した `ctx` が終わったときに `GracefulTimeout`（既定 10 秒）で行う（`server.go` の `gracefulShutdown`） |
| `cmd/tacpendium/http_entry_test.go:88-89` ・`:120-123` | `e.Server` ・`e.Listener = ln` ・`e.Start("")` ・`e.Close()` | 上と同じ（テスト側） |

**`netutil.ListenAvailable()` との関係**（指示書の指定）:

1. `main.go:394` が `netutil.ListenAvailable(host, cfg.Server.Port, netutil.DefaultPortScanRange)`（`internal/infra/netutil/port.go:17`）で**ポートの競合を避けて待ち受けを先に作る**。アプリ内リストアの再起動の周回では、`main.go:388` の `listenForRestart`（`restart.go:136`）が同じポートを取り直す。
2. 作った `net.Listener` を `main.go:627` で `e.Listener` に入れる（注記「Echo は e.Listener が非 nil なら新規生成しない」）。v4.15.4 の `configureServer` は `e.Listener == nil` のときだけ `newListener` を呼ぶ。
3. `runResident` の `srv.Start(bindAddr)` が v4 の `e.Server.Serve(e.Listener)` に入る。`bindAddr` は、`e.Listener` があるときは待ち受けに使われない。
4. v5 では `e.Listener` が無い。同じ流れを作れる口は `StartConfig.Listener`（v5.4.2 にある）である。v5 の `e.Start(address)` は `StartConfig{Address: address}` だけを作るので、`Listener` を渡す口が無い（`echo.go:870-875` v5.4.2）。

#### (b) ミドルウェア ・エラー処理 ・応答

| 項目 | 使用箇所 | 件数 | v5 での扱い |
|---|---|---|---|
| `middleware.Logger` ・`LoggerWithConfig`（v5 で削除） | **0 件**。`echo/v4/middleware` パッケージの import 自体が 0 件。アクセスログは自前の `internal/api/middleware/logger.go` の `Logger()` | 0 | 影響なし（v5 で削除されるのは Echo 側の `middleware.Logger`） |
| `CORS` ・`RequestID` ・`Secure` ・`BodyLimit` などの Echo のミドルウェア | **0 件**。`main.go:469-489` の 8 本（`SecurityHeaders` ・`RequestID` ・`Logger` ・`HostAllowlist` ・`CORS` ・`CrossOrigin` ・`Auth` ・`UserContext`）はすべて `internal/api/middleware` の自前のもの。`bodylimit.go:36-37` と `security_headers.go:43` の注記に、Echo の `middleware` を使わない理由（`golang.org/x/time` を引き込む）が書いてある | 0 | 自前のものは、`echo.Context` ・`c.Response()` の型の変更だけを受ける |
| `HTTPErrorHandler` の独自の実装（v5 で引数の順が逆） | **0 件**（`HTTPErrorHandler` ・`DefaultHTTPErrorHandler` の grep は 0 件）。既定のエラーハンドラを使っている | 0 | v5 の既定は `DefaultHTTPErrorHandler(false)`（`echo.go:417` v5.4.2）。応答の形は §2.4 |
| `echo.NewHTTPError` | `internal/api/debug/*`（`debug` ビルドだけ）31 件 ・`internal/api/static/handler.go:58,80,124,126` 4 件 ・`internal/api/notice/handler.go:58,85` 2 件 | 37 | v5 は `NewHTTPError(code int, message string)`（引数のメッセージが必須）。**メッセージ無しの呼び出しが 13 件**（`debug/handler.go` 9 ・`static/handler.go` 4）＝コンパイルが通らない。`err.Error()` を渡すものが 12 件 |
| `HTTPError.Message` を読む ・`*echo.HTTPError` を型で扱う | **0 件**（テストも 0 件） | 0 | — |
| `echo.Err*` の変数 | **0 件** | 0 | — |
| `c.Response()` の戻り値（`*Response`）に依るもの | `internal/api/middleware/logger.go:54,59,60`（`res.Status` 2 ・`res.Size` 1）・`internal/api/auth/bodylimit.go:62`（`c.Response().Committed`） | 4 行 | v5 の `c.Response()` は `http.ResponseWriter` を返す（`API_CHANGES_V5.md`「5. Response Type Changed」）。`Status` ・`Size` ・`Committed` は `echo.UnwrapResponse` を通す形になる |
| `c.Response().Header()` ・`http.ServeContent(c.Response(), …)` ・`http.MaxBytesReader(c.Response(), …)` | `comboio/handler.go:80,97` ・`middleware/logger.go:33` ・`security_headers.go:47` ・`cors.go:39` 以下 ・`static/handler.go:114,128,136,138,141` ・`bodylimit.go:53` | 12 行 | `http.ResponseWriter` のメソッドだけを使うので、型の変更を受けない |
| `echo.Header*` の定数 | 11 種 | — | 11 種とも v5.4.2 の `echo.go` にある（grep で確かめた） |

#### (c) 静的配信 ・SPA のフォールバック

- `Static` ・`StaticFS` ・`e.File` は**使っていない（0 件）**。`internal/api/static/handler.go:39-43` の `Register` が `e.GET("/*", h.serve)` ・`e.HEAD("/*", h.serve)` を自前の handler に結ぶ。`/api` から始まるパスは `echo.NewHTTPError(http.StatusNotFound)`、`/assets` の欠けは 404、それ以外の未知のパスは `index.html` を返す。
- v5 で関わるのは、`echo.Context` ・`NewHTTPError`（メッセージ無しの 4 件）・`c.Blob` の型だけ。`e.GET` の戻り値は v5 で `RouteInfo` になるが、本アプリは戻り値を使っていない。

#### (d) パラメータ ・バインド

| 項目 | 本番 | テスト | v5 での扱い |
|---|---:|---:|---|
| `c.ParamNames` ・`c.ParamValues` ・`SetParamNames` ・`SetParamValues` | 0 | **28 行**（8 ファイル。`preset` ・`setplay` ・`move` ・`inputresolve` のハンドラのテスト） | 削除。`PathValues()` ・`SetPathValues()` に替わる（`API_CHANGES_V5.md`「Context interface → struct」） |
| `FormParam*`（v5 で `FormValue*` に改名） | 0 | 0 | 影響なし |
| `c.FormValue` ・`c.FormFile` | 3（`comboio/handler.go:134,138,274`） | 0 | v5.4.2 の `Context` にある |
| 独自の Binder ・`DefaultBinder` を直接使う | 0 | 0 | 影響なし |
| `c.Bind(&req)` | **35**（20 ファイル） | 0 | v5.4.2 の `func (c *Context) Bind(i any) error` がある。`DefaultBinder.Bind` は「パスの値 → GET ・DELETE ・HEAD ・QUERY のときだけクエリ → 本文」の順（`bind.go:134-148` v5.4.2） |
| `c.Param` ・`c.QueryParam` ・`c.Get` ・`c.Set` | `Param` 18 ・`QueryParam` 系 56 ・`Get` ／ `Set` 8 | `Get` ／ `Set` 60 | v5.4.2 の `Context` にある |
| `echo.Map` ・`c.Logger()` ・`e.Logger` | 0 | 0 | 影響なし |
| 汎用の取り出し（`echo.QueryParam[T]` 等） | 0 | 0 | 影響なし |

### 2.3（1-3）Echo の周辺のモジュール

- `go.mod` の直接依存に `echo-jwt` ・`echo-contrib` 等は**無い**。Echo の名前を持つモジュールは `github.com/labstack/echo/v4` だけ。
- 間接依存で Echo から来ているのは `labstack/gommon` ・`valyala/fasttemplate` ・`valyala/bytebufferpool` ・`mattn/go-colorable` ・`mattn/go-isatty` ・`golang.org/x/crypto` ・`golang.org/x/net`（`go mod why -m` の経路がすべて `github.com/labstack/echo/v4` を通る）。v5.4.2 の `go.mod` の `require` は `stretchr/testify` ・`golang.org/x/net` ・`golang.org/x/time` だけ（間接は `go-spew` ・`go-difflib` ・`golang.org/x/text` ・`yaml.v3`）。

### 2.4（1-4）コンパイルは通るが振る舞いが変わりうる箇所

`API_CHANGES_V5.md`（v5.0.0）の項目と v5.4.2 のソースを、1-2 の箇所と並べた。

| # | API_CHANGES ／ v5 のソース | 本アプリの箇所 | 変わりうる振る舞い |
|---|---|---|---|
| B-1 | `RealIP` の既定（v5.4.2 `context.go:231-238`）。「If no extractor is configured, RealIP falls back to the request RemoteAddr」。v4.15.4 は `IPExtractor` が無いとき `X-Forwarded-For` → `X-Real-IP` → `RemoteAddr` の順に見る | `internal/api/middleware/logger.go:62`（アクセスログの `remote_ip`）。`IPExtractor` の設定は 0 件 | ログの `remote_ip` が、要求のヘッダの値から接続元の値へ変わる。`M53-03`（`IPExtractor` ・試行回数）の前提にも関わる |
| B-2 | `Server` の削除 ・`StartConfig.start` が `http.Server` を作る（`ReadTimeout: 30s` だけ）・`BeforeServeFunc` | `main.go:466` の `applyServerTimeouts`（`ReadHeaderTimeout` 5 秒 ・`Read` ／ `Write` 10 分 ・`Idle` 2 分＝`DES-002` §10.2） | タイムアウトを `BeforeServeFunc` で渡さないと、v5 の既定（`ReadTimeout` 30 秒だけ）になる。`DES-002` §10.2 の「Echo の `Start` はサーバのタイムアウトを上書きしない」は v4 の事実 |
| B-3 | `Echo.Start` の中の `signal.NotifyContext(os.Interrupt, syscall.SIGTERM)` ・`StartConfig` の `GracefulTimeout`（既定 10 秒） | `tray.go:154,172` ・`signal.go:25-30`（自前の `notifyShutdownSignals`）・`shutdownTimeout = 5s` | v5 の `e.Start` を使うと、Echo も同じシグナルを受けて止まり始める。停止の待ち時間の既定が 5 秒から 10 秒へ変わりうる |
| B-4 | `New()` の `Logger` が `slog.New(slog.NewJSONHandler(os.Stdout, nil))`。`StartConfig` は `HideBanner` ・`HidePort` が false ならバナーと「http(s) server started」を出す。`http.Server.ErrorLog` はこの `Logger` へ | 本アプリのログは `slog.Default()`（ファイル）へ出る。v4 では `HideBanner` ・`HidePort` を `true` にしている（`main.go:463-464`）。v4 の `Server.ErrorLog` は `e.StdLogger`（標準出力） | 標準出力に出る行の形が、v4 の文字列から JSON に変わる。`StartConfig` に `HideBanner` ・`HidePort` を渡さないと、起動時に 2 行増える |
| B-5 | エラーの応答（`DefaultHTTPErrorHandler(false)`。`*HTTPError` は `{"message": <Message か StatusText>}`。それ以外のエラーは 500 ・`{"message":"Internal Server Error"}`。HEAD は本文なし） | `NewHTTPError` の 37 件 ・未登録の経路の 404 ／ 405 ・ハンドラが素の `error` を返す経路 | v4.15.4（`Debug` 無し）と同じ形である（両方のソースを突き合わせた）。v5 でメッセージ無しの 13 件にメッセージを足すと、その文字列がそのまま本文に出る |
| B-6 | `Response` の型（`http.ResponseWriter`）・`UnwrapResponse` | `logger.go:54,59,60` ・`bodylimit.go:62` | `UnwrapResponse` が取れない書き手のときの値（エラー）の扱いが加わる。取れないときに `Status` ・`Size` ・`Committed` が何になるかは書き方しだいである |
| B-7 | ルータ（`NewRouter(RouterConfig{AllowOverwritingRoute: true})`・`Router` インタフェース）。404 ／ 405 の handler は `ErrNotFound` ・`ErrMethodNotAllowed` を返す | `static.Register` の `"/*"` と `/api` の経路の優先 ・405 になる組（`POST /combos/new` 等） | **未判定**（v5 を入れて動かす確かめは凍結 ・read-only のためしていない）。v5 でも、`Use` のミドルウェアは 404 ／ 405 の要求にも掛かる（`buildRouterChains` ・`serveHTTP` を読んで確かめた。v4 と同じ） |
| B-8 | ミドルウェアの順 | `main.go:469-489` の 8 本 | 自前のものなので、順は本アプリのコードが決める。v5 の `Use` は登録順に `applyMiddleware` する（v4 と同じ）。**差は見つからなかった** |
| B-9 | `DefaultBinder.Bind`（クエリを結ぶメソッドに `QUERY` が加わる。`BindPathParams` → `BindPathValues`） | `c.Bind` 35 件 | 本アプリの経路は GET ・POST ・PUT ・PATCH ・DELETE（`cors.go` の `allowedMethods`）。GET ・DELETE の動きは v4 と同じ文面である。本文の解釈の細部の差は**未判定** |

### 2.5（1-5）振る舞いの差を捕まえる既存のテスト

Echo に依らないテストは、Playwright の E2E（`web/e2e/` の spec 108 本）だけである。Go の `cmd/tacpendium/http_entry_test.go` ・`tray_test.go` ・`signal_test.go` 等は Echo を import するか、`runResident` の偽物を使う。⇒ 移行で一緒に書き換わる側に入る。API の外形を Echo の外から叩く Go のテストは見つからなかった（0 件）。

| # | 覆う E2E | 覆い方 |
|---|---|---|
| B-1 `RealIP` の既定 | **無い** | E2E は `remote_ip` を見ない。Go のテストで `remote_ip` ・`X-Forwarded-For` を見るものも 0 件 |
| B-2 サーバのタイムアウト | **無い** | `http_entry_test.go:88-123` が値と実際の待ち受けを確かめるが、Echo の `e.Server` ・`e.Listener` ・`e.Start` を使う（書き換わる側） |
| B-3 シグナルと停止 | **無い** | E2E にシグナル ・停止の確かめは無い。`m42-03-backup-restore.spec.ts` は、アプリ内リストアの再起動（同じプロセス ・同じポート）を通る。⇒ 停止 → 待ち受けの取り直しは**一部だけ**通る |
| B-4 ログの出力 | **無い** | — |
| B-5 エラーの応答の形 | **一部** | `m45-02-production-static-serving.spec.ts:50-51`（`/assets` の欠けが 404）は**状態だけ**を見る。本文の `{"message": …}` を見る spec は 0 件。`m53-02-host-allowlist.spec.ts` ・`m42-06-cross-origin-guard.spec.ts` が見るのは、自前の `error.code` の形（Echo の既定の形ではない） |
| B-6 `Response` の型 | **一部** | `Status` ・`Size` はアクセスログだけで使われ、E2E は見ない。`Committed` は本文が上限を超えた経路（413）で使われるが、413 を見る spec は 0 件 |
| B-7 ルータ | **覆う（SPA ・/api ・/assets）** | `m45-02` が embed のサーバへ直接つなぎ、`/` ・`/assets/*.js` ・深いリンク（`/combos/new`）・`/assets` の欠け ・`/api/games/1/characters` を確かめる。405 の組を見る spec は 0 件 |
| B-8 ミドルウェアの順 | **覆う（Host ・ヘッダ ・Cross-Origin ・認証）** | `m53-02`（許可外の Host が 403 ・全応答にセキュリティヘッダ）・`m42-06`（他のサイトの Origin の POST が 403）・`m22-01-auth-gate`（401）・`m48-05-user-session`（428）。CORS の許可ヘッダ（`Access-Control-Allow-*`）を見る spec は 0 件 |
| B-9 バインド | **覆う（主な経路）** | CRUD の E2E（`combo-crud` ・`m35-01-tag-management-crud` ・`m20-04-preset-management` 等）が、`c.Bind` を通る POST ・PUT ・PATCH を UI から通す |

- 覆わない項目＝B-1 ・B-2 ・B-3 ・B-4。一部だけ＝B-5 ・B-6。覆う＝B-7 ・B-8 ・B-9（それぞれ表の注記の範囲で）。
- 補足: E2E の大半（`m45-02` ・`m53-02` 以外）は、vite preview が画面を配り、`/api` だけを Go へ中継する（`m45-02` の冒頭の注記 ・`web/playwright.config.ts`）。本番の embed の配信を通るのは 2 本だけである。

### 2.6（1-6）`x/crypto` の依存の経路

- **今（v4.15.4）**: `golang.org/x/crypto` のパッケージを import するのは `golang.org/x/crypto/acme` ・`acme/autocert` だけで、どちらも `github.com/labstack/echo/v4` から import されている（`go list -deps` の import の突き合わせ）。`go mod why -m golang.org/x/crypto` の経路は `cmd/tacpendium` → `github.com/labstack/echo/v4` → `golang.org/x/crypto/acme`。標準ライブラリの同梱物（`vendor/golang.org/x/crypto/...`）は別もの。
- モジュールのグラフの辺としては、`golang-migrate/migrate/v4@v4.19.1 → golang.org/x/crypto@v0.45.0` もある（`go mod graph`）。ただし、本アプリのビルドに入る `x/crypto` のパッケージを migrate は import していない。
- **v5**: v5.0.0 と v5.4.2 の `go.mod` の `require` に `golang.org/x/crypto` は**無い**（`golang.org/x/net` ・`golang.org/x/time` ・`stretchr/testify` だけ）。`API_CHANGES_V5.md` は `AutoTLSManager autocert.Manager // Removed` と書く。
- **ビルドの import から `x/crypto` が外れるか**＝上の 2 つの事実からは「Echo 経由の import は無くなる」。**`go.mod` から `x/crypto` の行が消えるか（`go mod tidy` の結果）・`govulncheck` の `GO-2026-5932` が消えるかは未判定**（v5 を入れて確かめる必要がある。凍結中 ・read-only のため、していない）。推測: migrate の辺だけが残る場合、モジュールの刈り込みで `go.mod` の行は消える見込み。

### 2.7（1-7）§1.1 の事実の確かめ

| 事実（開発者が Web で確かめたもの） | 一次情報 | 確かめた文言 | 結果 |
|---|---|---|---|
| Echo v5.0.0 は 2026-01-18 に公開 | `https://raw.githubusercontent.com/labstack/echo/master/README.md` ／ `https://proxy.golang.org/github.com/labstack/echo/v5/@v/v5.0.0.info` | 「`v5` is the current major version, released on 2026-01-18.」／ `"Version":"v5.0.0","Time":"2026-01-18T16:14:41Z"` | 一致 |
| v4 はセキュリティ修正とバグ修正だけで 2026-12-31 まで | 同 README ／ `.../master/ROADMAP.md` ／ `.../master/SECURITY.md` | 「`v4` receives security updates and bug fixes until 2026-12-31.」／「`v4` \| Maintenance / LTS \| **Security and bug fixes until 2026-12-31.** No new features.」／「>= 4.15.x \| :white_check_mark: until 2026.12.31」「< 4.15 \| :x:」 | 一致（SECURITY.md は 4.15.x 以上に限る。使用中の v4.15.4 はその範囲） |
| v5 は Go 1.25 以上 | `.../v5.0.0/go.mod` ・`.../v5.4.2/go.mod` | `go 1.25.0`（両方） | 一致。本アプリは `go 1.26.4` ・`toolchain go1.26.9` |
| 出典 `https://github.com/labstack/echo/releases/tag/v5.0.0` | — | — | **確認不能**（本セッションでは `github.com` ・`api.github.com` を取得できない。§1.3） |
| 出典 `https://github.com/labstack/echo/blob/v5.0.0/API_CHANGES_V5.md` | 同じファイルを `raw.githubusercontent.com/labstack/echo/v5.0.0/API_CHANGES_V5.md` で取得 | 冒頭「Comparison between `master` (v4.15.0) and `v5` (v5.0.0-alpha) branches」「Generated: 2026-01-01」 | 取得できた（blob の URL そのものは確認不能） |

- 補足: v4 にもリリースが続いている（v4 の最新は v4.16.2 ・2026-10-23 公開＝proxy の `@latest`）。使用中は v4.15.4（2026-06-15）。v5 の最新は v5.4.2（2026-10-23）。

## 3. 調査 2：一覧表

基準 commit `f9f3f6b` の値。npm の版は `web/pnpm-lock.yaml` の `importers` で解決した版。日付は npm の `time` ／ Go の proxy の `Time`（UTC の日付）。「系列の最新」は使っているメジャーの中の最新。

### 3.1 ツールチェイン

| 名前 | 使用中の版 | 最新版 | 期限 ・状態 | 出典 URL | 緊急度 |
|---|---|---|---|---|---|
| Go | `go.mod`＝`go 1.26.4` ・`toolchain go1.26.9`（CI は `go-version-file: go.mod`。`.devcontainer/Dockerfile:12` は `GO_VERSION=1.26.9`） | 1.26 系＝1.26.10（2026-10-19）／ 最新＝1.27.3（2026-10-19）。1.27.0 は 2026-08-18 | 方針＝「Each major Go release is supported until there are two newer major releases.」⇒ 1.26 は 1.28 の公開まで。**1.28 の公開日は公表なし**。周期の公表＝「Go is released every six months.」「August / February week 2: Release issued.」⇒ 周期で数えると 1.28 は 2027 年 2 月で、6 か月以内に入る | `https://raw.githubusercontent.com/golang/website/master/_content/doc/devel/release.html` ／ `https://raw.githubusercontent.com/golang/wiki/master/Go-Release-Cycle.md` ／ `https://proxy.golang.org/golang.org/toolchain/@v/list` | **高**（周期で数えた。日付は公表なし） |
| Node.js | 22（CI 5 か所の `node-version: 22`。`.devcontainer/Dockerfile:9` は `javascript-node:1-22-bookworm`）。パッチの版は書かれていない | 26（2026-10-28 に LTS）。24 は 2026-10-20 から Maintenance | v22: `"maintenance": "2025-10-21", "end": "2027-04-30"`（2027-04-22 の 8 日後） | `https://raw.githubusercontent.com/nodejs/Release/main/schedule.json` | **中** |
| pnpm | 9.13.0（`web/package.json` の `packageManager`。`.devcontainer/Dockerfile:13` ・`devcontainer.json:12` は `9.13`。`mobile-preview/devcontainer.json:29` は `pnpm@9.13`） | 12.15.0（2026-10-21）。10 系＝10.34.7 ／ 11 系＝11.28.6 ／ 9 系の最後＝9.15.9（2025-03-10） | 「<= 9.x \| :x:」＝**サポート外**。10.x ・11.x は「till 2027 April 30」 | `https://raw.githubusercontent.com/pnpm/pnpm/main/SECURITY.md` ／ `https://registry.npmjs.org/pnpm` | **高**（期限切れ） |

### 3.2 Go の直接依存（`go.mod` の 7 件）

| 名前 | 使用中の版 | 最新版 | 期限 ・状態 | 出典 URL | 緊急度 |
|---|---|---|---|---|---|
| `github.com/labstack/echo/v4` | v4.15.4（2026-06-15） | v4.16.2 ／ v5.4.2（どちらも 2026-10-23） | v4 は 2026-12-31 まで（§2.7） | §2.7 の URL ／ `https://proxy.golang.org/github.com/labstack/echo/v4/@latest` | **高** |
| `modernc.org/sqlite` | v1.58.0（2026-09-01） | v1.61.0（2026-10-21） | 期限は公表なし（本調査で方針の文書を取っていない）。リリースは続いている | `https://proxy.golang.org/modernc.org/sqlite/@latest` | 低 |
| `github.com/golang-migrate/migrate/v4` | v4.19.1（2025-11-29） | v4.20.1（2026-09-09）。v5 のモジュールは無い（proxy で not found） | README の表＝「**v4** \| :white_check_mark: \| … \| Used for stable releases」。期限は公表なし。README のバッジは「Supported Go Versions 1.25, 1.26」 | `https://raw.githubusercontent.com/golang-migrate/migrate/master/README.md` ／ proxy | 低 |
| `gopkg.in/natefinch/lumberjack.v2` | v2.2.1（2023-02-06） | v2.2.1。`v3.0.0-alpha`（2022-05-10）だけがある | 期限は公表なし。v2 系のリリースは 2023-02 で止まっている。アーカイブの有無は確認不能 | `https://proxy.golang.org/gopkg.in/natefinch/lumberjack.v2/@latest` | 中（停滞）。`rules-dependency-policy.md` の表で「更新不要（完成）」と判定済み |
| `github.com/BurntSushi/toml` | v1.6.0（2025-12-18） | v1.6.0 | 期限は公表なし | `https://proxy.golang.org/github.com/!burnt!sushi/toml/@latest` | 低 |
| `github.com/pkg/browser` | タグの無い commit（2024-01-02） | 同じ | 期限は公表なし。リリースは 2024-01 で止まっている。アーカイブの有無は確認不能 | `https://proxy.golang.org/github.com/pkg/browser/@latest` | 中（停滞）。同表で「放置寄り」と判定済み |
| `golang.org/x/text` | v0.42.0（2026-09-08） | v0.43.0（2026-10-09） | 期限は公表なし | `https://proxy.golang.org/golang.org/x/text/@latest` | 低 |

### 3.3 フロントの直接依存（`web/package.json` の 47 件）

出典は、方針の文書の列に書いたもの以外はすべて `https://registry.npmjs.org/<名前>`。npm の `deprecated` の印は 47 件とも、使用中の版 ・最新版のどちらにも無い。

#### 指示書が名指ししたもの

| 名前 | 使用中の版 | 系列の最新 ／ 最新版 | 期限 ・状態 | 方針の文書 | 緊急度 |
|---|---|---|---|---|---|
| `react` ・`react-dom` | 18.3.1（2024-04-26） | 18.3.1 ／ 19.3.1（2026-10-14） | 期限は公表なし。方針＝「If we learn of a security vulnerability in React, we release a backported fix for all major versions that are affected by the vulnerability.」。docs は 19.3 が最新で、18 は `18.react.dev` へ移った。18 系のリリースは 2024-04 が最後 | `https://raw.githubusercontent.com/reactjs/react.dev/main/src/content/community/versioning-policy.md` ・`.../versions.md` | 中（停滞） |
| `react-router-dom` | 6.30.6（2026-08-18） | 6.30.6 ／ `react-router-dom` 7.18.4（2026-09-15）・`react-router` 8.5.0（2026-10-19） | SECURITY.md＝「8.x \| :white_check_mark:」「7.x \| :white_check_mark:」「**6.x and below \| :x:**」＝**サポート外**。followup `react-router-v7-major-bump` が既にある | `https://raw.githubusercontent.com/remix-run/react-router/main/SECURITY.md` | **高**（期限切れ） |
| `vite` | 6.4.3（2026-06-01） | 6.4.5（2026-10-21）／ 8.3.5（2026-10-21）。7 系＝7.3.7 | 方針＝「**Second-to-last Major** (only for its latest minor) … receives security patches.」⇒ 6 系は 6.4 だけがセキュリティ修正の対象。次のメジャー（9）が出ると外れる。9 の公開日は公表なし | `https://raw.githubusercontent.com/vitejs/vite/main/docs/releases.md` | 低 |
| `tailwindcss` | 3.4.19（2025-12-10） | 3.4.19 ／ 4.3.3（2026-07-16） | 期限は公表なし（SECURITY.md は 404。ほかの方針の文書は見ていない）。npm の dist-tag に `v3-lts: 3.4.19` がある | registry | 低 |
| `@tanstack/react-query` | 5.102.8（2026-08-27） | 5.104.5（2026-10-19） | 期限は公表なし（SECURITY.md は 404）。dist-tag の `previous` は 4.44.0 | registry | 低 |
| `i18next` | 23.16.8（2024-11-20） | 23.16.8 ／ 26.5.6（2026-10-22） | 期限は公表なし（SECURITY.md は 404）。23 系のリリースは 2024-11 が最後 | registry | 中（停滞） |
| `react-i18next` | 15.7.4（2025-09-26） | 15.7.4 ／ 17.1.4（2026-10-23） | 期限は公表なし。15 系のリリースは 2025-09 が最後 | registry | 中（停滞） |
| `zod` | 3.25.76（2025-07-08） | 3.25.76 ／ 4.6.7（2026-10-12） | 方針＝「Security fixes are published in the latest release line. Older major versions may receive fixes at maintainer discretion.」。3 系のリリースは 2025-07 が最後 | `https://raw.githubusercontent.com/colinhacks/zod/main/SECURITY.md` | 中（停滞） |
| `@playwright/test` | 1.63.0（2026-09-04） | 1.64.1（2026-10-14） | 期限は公表なし（SECURITY.md に版の方針は無い） | `https://raw.githubusercontent.com/microsoft/playwright/main/SECURITY.md` | 低 |
| `vitest` | 4.1.11（2026-08-18） | 4.1.12（2026-10-15）／ 5.0.5（2026-10-15） | 方針＝「**Previous Major** (only for its latest minor) and **Previous Minor** receives important fixes and security patches.」「All versions before these are no longer supported.」⇒ 4 系は 4.1 だけが対象。次のメジャー（6）の公開日は公表なし | `https://raw.githubusercontent.com/vitest-dev/vitest/main/docs/releases.md` | 低 |

#### そのほかの直接依存

| 名前 | 使用中の版 | 系列の最新 ／ 最新版 | 状態 | 緊急度 |
|---|---|---|---|---|
| `@dnd-kit/core` | 6.3.1（2024-12-05） | 6.3.1 ／ 6.3.1 | パッケージ全体で 2024-12 が最後 | 中（停滞） |
| `@dnd-kit/sortable` | 10.0.0（2024-12-04） | 10.0.0 ／ 10.0.0 | 同上 | 中（停滞） |
| `@hookform/resolvers` | 5.9.1 | 5.9.2（2026-10-17）／ 6.0.0（2026-10-19） | — | 低 |
| `@radix-ui/react-*`（13 件） | 2026-07-24 の版 | 同じメジャーの最新（2026-10-12）。メジャーの差は無い | — | 低 |
| `class-variance-authority` | 0.7.1（2024-11-26） | 0.7.1 ／ 0.7.1 | パッケージ全体で 2024-11 が最後。**2026-11-26 に `rules-dependency-policy.md` の「2 年」に達する**（表には載っていない） | 中（停滞） |
| `clsx` | 2.1.1（2024-04-23） | 2.1.1 ／ 2.1.1 | 同表で「更新不要（完成）」と判定済み | 中（停滞） |
| `html-to-image` | 1.11.13（2025-02-14） | 1.11.13 ／ 1.11.13 | パッケージ全体で 2025-02 が最後 | 中（停滞） |
| `lucide-react` | 0.460.0（2024-11-15） | 0.577.0（2026-03-04）／ 1.61.0（2026-10-21） | 0 系 → 1 系のメジャーの差がある | 低 |
| `pdf-lib` | 1.17.1（2021-11-06） | 1.17.1 ／ 1.17.1 | 同表で「放置」と判定済み | 中（停滞） |
| `qrcode.react` | 4.2.0（2024-12-11） | 4.2.0 ／ 4.2.0 | パッケージ全体で 2024-12 が最後 | 中（停滞） |
| `react-hook-form` | 7.87.0 | 7.90.0（2026-10-11） | — | 低 |
| `sonner` | 2.0.8（2026-08-09） | 2.0.8 | — | 低 |
| `tailwind-merge` | 3.6.0 | 3.7.0（2026-09-12） | — | 低 |
| `tailwindcss-animate` | 1.0.7（2023-08-28） | 1.0.7 ／ 1.0.7 | 同表で「更新不要（完成）」と判定済み | 中（停滞） |
| `@testing-library/react` | 16.3.3（2026-08-27） | 16.3.3 | — | 低 |
| `@testing-library/user-event` | 14.6.7 | 14.6.8（2026-10-13） | — | 低 |
| `@types/node` | 20.19.43（2026-06-10） | 20.19.43 ／ 26.6.5（2026-10-09） | Node 20 は 2026-04-30 で EOL（`schedule.json`）。使っている Node は 22（§6-5） | 低 |
| `@types/react` | 18.3.31（2026-06-05） | 18.3.31 ／ 19.3.0 | — | 低 |
| `@types/react-dom` | 18.3.7（2025-04-30） | 18.3.7 ／ 19.3.0 | 18 系は 2025-04 が最後 | 中（停滞） |
| `@vitejs/plugin-react` | 4.7.0（2025-07-18） | 4.7.0 ／ 6.1.2（2026-10-05） | 4 系は 2025-07 が最後 | 中（停滞） |
| `autoprefixer` | 10.5.5 | 10.6.1（2026-09-15） | — | 低 |
| `jsdom` | 25.0.1（2024-09-22） | 25.0.1 ／ 30.1.3（2026-10-15） | 25 系は 2024-09 が最後 | 中（停滞） |
| `postcss` | 8.5.28 | 8.5.31（2026-10-18） | — | 低 |
| `typescript` | 5.9.3（2025-09-30） | 5.9.3 ／ 7.0.2（2026-07-08） | 5 系は 2025-09-30 が最後（基準日の 22 日前）。方針の文書は見ていない | 中（停滞） |

### 3.4 件数

| 緊急度 | 件数 | 名前 |
|---|---:|---|
| **高** | 4 | Echo v4 ・react-router-dom 6 ・Go 1.26 ・pnpm 9 |
| **中** | 20 | Node 22 ・lumberjack ・pkg/browser ・react ・react-dom ・i18next ・react-i18next ・zod ・@dnd-kit/core ・@dnd-kit/sortable ・class-variance-authority ・clsx ・html-to-image ・pdf-lib ・qrcode.react ・tailwindcss-animate ・@types/react-dom ・@vitejs/plugin-react ・jsdom ・typescript |
| 低 | 残り | （`@radix-ui/react-*` 13 件は 1 行に束ねた） |

- 「中」20 件のうち 19 件は「停滞」（§1.4 の線）によるもので、期限によるものは Node 22 の 1 件。19 件のうち 5 件（lumberjack ・pkg/browser ・clsx ・pdf-lib ・tailwindcss-animate）は `rules-dependency-policy.md` の「2 年の基準を越えた既存の依存」の表に載っている（followup `deps-upstream-stale-5`）。

## 4. followup への登録案

**★登録は設計卓が行う。以下は案である。** 割付案 ・着手の目安は、指示書 §5 の様式の欄として書いた。

### 4.1 Echo v5 の移行

| スラッグ案 | 内容 | 割付案 | 着手の目安 |
|---|---|---|---|
| `echo-v5-migration` | Echo v4（2026-12-31 でサポート終了）→ v5。影響＝本番 61 ・テスト 41 ファイル、`echo.Context` 175 件、起動 ・停止の 7 か所（`e.Listener` ・`e.Server` ・`Start` ・`Shutdown`。`StartConfig` の `Listener` ・`BeforeServeFunc` が受け口）、`NewHTTPError` 37 件（メッセージ無し 13）、`c.Response()` の 4 行、テストの `SetParamNames` ／ `SetParamValues` 28 行。E2E が覆わない振る舞いの差 4 項目（`RealIP` の既定 ・タイムアウト ・シグナルと停止 ・ログ）。`DES-002` §10.2 の「Echo の `Start` はサーバのタイムアウトを上書きしない」は v4 の事実。依存の凍結（`D-1193`）・`M53-03`（`IPExtractor`）・`M52` の `cmd/tacpendium.runOnce` の分割と、触る面が重なる。出典＝本報告 §2 | フェーズ5（`cmd/tacpendium` ・`internal/api` 全体 ・`go.mod`＝改善レーンの面の外） | v4 の期限 2026-12-31 より前（期限までの残りは基準日から約 10 週） |

### 4.2 調査 2 で緊急度「中」以上（新規）

| スラッグ案 | 内容 | 割付案 | 着手の目安 |
|---|---|---|---|
| `go-1-26-support-ends-at-1-28` | Go 1.26 は 1.28 の公開でサポートが終わる（方針の文書）。1.27.0 は 2026-08-18 に出ている。1.28 の日付は公表なし（周期では 2027 年 2 月）。版の写しは `go.mod` ・`.devcontainer/Dockerfile:12` ・`AGENTS.md` §2 ほか（`no-check-for-version-string-sync`）。golang-migrate の README のバッジは Go 1.25 ・1.26（§3.2） | フェーズ5 ／ 改善レーン（`go.mod` の `go` ・`toolchain` の行＝`AGENTS.md` §6 の提案に当たる） | 1.28 の公開（周期では 2027 年 2 月）より前 |
| `node-22-eol-2027-04` | Node 22 は 2027-04-30 で EOL（`schedule.json`）。版は CI 5 か所の `node-version: 22` と devContainer のベースのイメージに直書き（正本が無い＝`no-check-for-version-string-sync`）。`@types/node` は 20 系 | 改善レーン（CI ・`.devcontainer/` は開発者の判断を含む）。`M53-05`（ベースのイメージ）と同じ面 | 2027-04-30 より前 |
| `react-18-to-19` | React ・react-dom 18.3.1。18 系のリリースは 2024-04 が最後。React の方針は「影響する全メジャーへセキュリティ修正を戻す」。`@types/react` ・`@types/react-dom` も 18 系 | フェーズ5（`web/src` 全体） | 公表された期限なし |
| `zod-3-to-4` | zod 3.25.76（3 系は 2025-07 が最後）。方針＝「Older major versions may receive fixes at maintainer discretion.」。`@hookform/resolvers` と関わる | フェーズ5 | 公表された期限なし |
| `i18next-23-react-i18next-15-stale` | i18next 23（2024-11 が最後。最新 26）・react-i18next 15（2025-09 が最後。最新 17） | フェーズ5 ／ 改善レーン | 公表された期限なし |
| `frontend-dev-tooling-stale-majors` | `@vitejs/plugin-react` 4（2025-07 が最後。最新 6）・`jsdom` 25（2024-09 が最後。最新 30）・`typescript` 5.9（2025-09 が最後。最新 7.0）。どれもビルド ・テストだけで使う | 改善レーン | 公表された期限なし |
| `frontend-small-libs-stale` | `@dnd-kit/core` ・`@dnd-kit/sortable`（2024-12 が最後）・`html-to-image`（2025-02 が最後）・`qrcode.react`（2024-12 が最後）・`class-variance-authority`（2024-11 が最後。2026-11-26 に 2 年）。どれも最新版を使っている（上がる先が無い） | 改善レーン（`rules-dependency-policy.md` の表へ載せるかの判定） | `class-variance-authority` は 2026-11-26 |

### 4.3 既存の行への追記案（新規にしない）

| 既存の行 | 追記案 |
|---|---|
| `react-router-v7-major-bump` | react-router の SECURITY.md が「6.x and below \| :x:」＝6 系は公式にサポート外（2026-10-23 確認）。最新は `react-router` 8.5.0（2026-10-19）・`react-router-dom` 7.18.4。8.x ・7.x がサポート対象。行の名前（v7）と、今の最新（v8）がずれている。出典＝本報告 §3.3 |
| `pnpm-9-unsupported-high-advisories`（`M53-05`） | pnpm の SECURITY.md＝「10.x \| till 2027 April 30」「11.x \| till 2027 April 30」「12.x \| :white_check_mark:」。10 系の最新は 10.34.7（2026-10-12）、12 系は 12.15.0（2026-10-21）。上げる先の 10 系も 2027-04-30 で終わる。出典＝本報告 §3.1 ・§6-1 |
| `no-check-for-version-string-sync` ・`devcontainer-arg-override-undetected` | Node 22 の EOL は 2027-04-30。版の写しは基準 commit で `node-version: 22` が 5 か所（`security-vuln.yml:92` ・`nightly-crossbuild.yml:195,339` ・`pr-checks.yml:420` ・`release.yml:256`）＋ `.devcontainer/Dockerfile:9` のベースのイメージ名。pnpm は `packageManager`（正本）・`Dockerfile:13` ・`devcontainer.json:12` ・`mobile-preview/devcontainer.json:29` の 4 か所。Go 1.26 の期限（1.28 の公開）でも同じ写しを直す。出典＝本報告 §3.1 |
| `x-crypto-openpgp-permanent-vuln-finding` | 行の (3)「Echo を使う限り依存グラフから外せない」は v4 の事実。v5 の `go.mod` は `golang.org/x/crypto` を require しない（v5.0.0 ・v5.4.2）。v5 へ移ると Echo 経由の import は無くなる。`go.mod` の行 ・`GO-2026-5932` が消えるかは未判定（migrate の辺が残る）。出典＝本報告 §2.6 |
| `deps-upstream-stale-5`（`rules-dependency-policy.md` の表） | `class-variance-authority` 0.7.1（2024-11-26）が 2026-11-26 に 2 年の基準に達する。表に載っていない |
| `echo-v4-eol-and-dependency-support-inventory` | 本報告で調査を済ませた（閉じるかは設計卓）。登録案は §4.1〜§4.3 |

## 5. 開発者の見立て（§1.1）と結果の突き合わせ

| 見立て | 結果 | 食い違い |
|---|---|---|
| v5.0.0 は 2026-01-18 公開 ・v4 は 2026-12-31 まで ・v5 は Go 1.25 以上 | 3 つとも一次情報と一致（§2.7） | 無い |
| EOL の後すぐに危険にはならない（LAN 前提で公開面が小さい） | 本調査は危険の大きさを判定していない。事実＝v4 にはリリースが続いている（v4.16.2 ・2026-10-23）。使用中は v4.15.4。SECURITY.md の対象は「>= 4.15.x」 | 判定の材料を超えるため、食い違いの有無は言えない |
| フェーズ5 のうちに計画的に移行する | v4 の期限 2026-12-31 は基準日から約 10 週である（日付の事実だけを書く） | 無い（時期の推奨は書かない） |
| （暗黙の前提）期限の問題は Echo が起点 | Echo のほかに「高」が 3 件（react-router-dom 6 ・pnpm 9 は期限切れ。Go 1.26 は周期で 6 か月以内） | 見立ては Echo を名指しした。調査 2 の結果は Echo 以外にも「高」がある |

## 6. 想定外の発見 ・矛盾の事実

1. **pnpm 10.x のサポートは 2027-04-30 まで**（pnpm の SECURITY.md）。`M53-05` の上げる先（10 系の最新）は、基準日から約 6 か月 ＋ 8 日で期限を迎える。11.x も同じ日まで。12.x は期限の記載なし。
2. **react-router は 8 系が出ている**（`react-router` 8.5.0 ・2026-10-19）。SECURITY.md の対象は 8.x と 7.x で、6.x はサポート外。followup の行の名前は `react-router-v7-major-bump`。
3. **Echo の README と ROADMAP で、対応する Go の数が違う**。README＝「Echo supports the three most recent Go releases and may work with older ones.」／ ROADMAP＝「Echo supports the **latest four Go major releases** and may work with older versions.」（ROADMAP は冒頭に「DRAFT」とある）。
4. **followup `x-crypto-openpgp-permanent-vuln-finding` の (3)「Echo を使う限り依存グラフから外せない」は、v5 には当てはまらない**（§2.6）。
5. **`@types/node` が 20 系**（20.19.43）。使っている Node は 22（CI ・devContainer）。Node 20 は 2026-04-30 で EOL。
6. **`DES-002` §10.2 の「Echo の `Start` はサーバのタイムアウトを上書きしない（実際の待ち受けのテストで固定した）」は v4 の事実**。v5 の `StartConfig.start` は `http.Server` をその場で作り、`ReadTimeout: 30 * time.Second` を入れる（`server.go` v5.4.2）。
7. **v5 の `Echo.Start` は自分で SIGINT ・SIGTERM を捕まえる**（`signal.NotifyContext`）。本アプリは `signal.go` で同じシグナルを自前で捕まえ、トレイの「終了」と同じ手順で止める（`M45-01`）。
8. **`echo.NewHTTPError` を使う本番ビルドの経路**（`notice/handler.go:58,85`＝`GET /api/notices/data-migration` ・`POST …/ack` の 500）は、`DES-002` §4.3 の共通の形（`{"error":{"code","message"}}`）ではなく、Echo の既定の形（`{"message": …}`）で返す。`DES-002` §4.3 は「全 HTTP ハンドラはこの共通型を使用し」と書く。v4 ・v5 に共通の、今の事実である。
9. **golang-migrate の README のバッジは「Supported Go Versions 1.25, 1.26」**。Go 1.27 はすでに出ている（2026-08-18）。
10. **アーカイブの有無はどの依存も確認不能**（`github.com` ・`api.github.com` を本セッションで取得できない）。npm の `deprecated` の印は 47 件とも無い。
11. **指示書 §4 が触れていた並列の緊急作業**（Go 1.26.10 ・Node の修正版）は、基準 commit の `go.mod` ・`.devcontainer/` には入っていない（`toolchain go1.26.9` ・`GO_VERSION=1.26.9`。Node の上書きの記述は `.devcontainer/` に 0 件）。本報告の「使用中」はこの値である。

## 7. 要決定事項（開発者 ・設計卓）

1. `echo-v5-migration` を登録するか、どこへ割り付けるか（フェーズ5 のサブ ／ 改善レーン）。v4 の期限（2026-12-31）との関係をどう扱うか。
2. Echo v5 の移行と、依存の凍結（`D-1193`）・`M53-03`（`IPExtractor`。v5 では `RealIP` の既定が変わる）・`M52` の `cmd/tacpendium.runOnce` の分割を、どういう順に置くか。
3. 移行で E2E が覆わない 4 項目（`RealIP` の既定 ・サーバのタイムアウト ・シグナルと停止 ・ログ）を、移行の前に Echo に依らないテストで固めるか。
4. `M53-05` の上げる先を 10 系のまま進めるか（10.x ・11.x とも 2027-04-30 まで。12.x は期限の記載なし）。
5. `react-router-v7-major-bump` の行の上げる先（7 系 ／ 8 系）と、名前を付け直すか。
6. Go 1.26 → 1.27 以上（`go-1-26-support-ends-at-1-28`）を登録するか。`go.mod` の `go` ・`toolchain` の行を変えるのは、`AGENTS.md` §6 の提案に当たる。
7. Node 22 の EOL（2027-04-30）を、`no-check-for-version-string-sync` ・`devcontainer-arg-override-undetected` ・`M53-05` と束ねるか、別に登録するか。
8. 「停滞」の 19 件（§1.4 の線による）のうち、どれを followup にするか。`class-variance-authority` を `rules-dependency-policy.md` の表へ載せるか（2026-11-26 に 2 年）。
9. `DES-002` §10.2 の「Echo の `Start` はサーバのタイムアウトを上書きしない」・§4.3 と `notice` の 500 の形（§6-6 ・§6-8）を、CHANGE の対象として扱うか。
10. `x-crypto-openpgp-permanent-vuln-finding` の (3) の文面を v5 の事実で補うか（§6-4）。

---

*以上、M53-RESEARCH-01 調査報告。基準 commit `f9f3f6b`。*
