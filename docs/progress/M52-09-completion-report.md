# M52-09 完了報告——Go の波 5：`cmd/tacpendium` の `runOnce` を分ける ＋ ミドルウェアの並び順を本物の組み立てで固める

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M52-09-split-cmd-runonce.md` v1.0.0 |
| ブランチ | `claude/m52-09`（開発者の許可を得て作成。セッション開始時は detached HEAD） |
| 着手基点 | `15d52a5`（`Merge pull request #410`） |
| コミット | 段 0 `88d19e9`（テストだけ）→ 段 1 `bff9af2`（分割）→ `47bcdf3`（範囲の外のコメントの追随）→ 以降は §10 |
| 作成日 | 2026-11-02 |

---

## 1. 要約

- **段 0**: prod を触る前に、本物の `runOnce` ／ `run` を通すテスト **14 本**を足した。外形のテスト 9 本、ミドルウェアの並び順のテスト 5 本で、サブテストを含めると 16 件になる。期待値は分ける前の実装で採った。`-count=1` で 3 回とも緑。
- **段 1**: `runOnce` を段ごとに 11 の非公開の関数へ分け、新しい 5 つのファイルへ置いた（開発者の選択は §9.4-1 (a)）。
  - `runOnce` は**複雑度 32 → 12 ・403 → 79 行**、`main.go` は **929 → 574 行**。
  - 分けた後のどの関数も「複雑度 30 超 または 150 行超」に当たらない（最大は複雑度 12 ・73 行）。
- **段 0 のテストは書き換えずに緑**（段 1 の後も 3 回とも緑）。
- **識別子の多重集合**: 分割による差は 0。差が出たのは段 0 のテストのコメントの 3 種 4 件だけで、これは意図した差（§3.1）。
- **ミドルウェアの並び**は `DES-002` §4.4 の 8 段と一致していた（食い違いは無い）。並び順のテストは、試した入れ替え 7 通り（隣どうしは 4 通り）をすべて赤で検出した（§4）。**応答から見分けられない入れ替えが 3 つ残る**（SecurityHeaders ⇄ RequestID ・RequestID ⇄ Logger ・Auth ⇄ UserContext。§3.1。レビュー 高-1 で訂正）。
- 振る舞いを変えていない。SIGTERM（トレイの無い OS は処理中の要求を待たない）と IPv4 の先客は、今の振る舞いとして固定・記録しただけである（`M52-10` で直す）。

## 1.1 Plan の承認（§9.4 の 2 点・開発者の回答の引用）

| 問い | 開発者の回答（逐語） |
|---|---|
| §9.4-1: runOnce から切り出した関数をどこへ置きますか。 | **「(a) 新ファイルへ (Recommended)」** |
| §9.4-2: ミドルウェアの並び順のテストをいつ足しますか。runOnce を今の形のまま本物で起動できることは確認済みです。 | **「(a) 段 0 (Recommended)」** |
| 上の計画で実装に入ってよいですか。 | **「承認する」** |

---

## 2. §3.3 着手前の確認の結果

| # | 項目 | 結果 |
|---|---|---|
| 1 | ブランチ ・`check-code-doc-refs.sh` | `claude/m52-09` ／ EXIT=0（指す先の無い参照は `CHANGE-008` の 2 件だけ＝ベースラインどおり） |
| 2 | 今の数（gocyclo v0.6.0 ・`M52-RESEARCH-01` §1.2 と同じ数え方。gocyclo はリポジトリの依存に足さず scratchpad へ入れた） | `runOnce` 複雑度 **32** ／ **403 行**（`main.go:283`）／ 関数のカバレッジ **71.1%** ／ `run` 0.0% ／ パッケージ 83.5% ／ `main.go` **929 行**。RESEARCH（31 / 381）からの増分は `M53-02` ・`03` ・`06` |
| 3 | `run` と `runOnce` | `main()` のループが `run(boot)` を繰り返し呼ぶ。`run` は周回ごとに `newRestarter()` を作り、`runOnce(boot, rs)` を **1 回だけ**呼んで、`rs.pending()`（アプリ内リストアの要求か nil）を返す。`main` は nil なら終わり、そうでなければ `desktop.ResetTray()` の後に `bootState{restart: next}` で次の周回へ進む。`runOnce` の戻り値は `error` だけである |
| 4 | ミドルウェアの並び | `applyClientIPExtractor`（`e` の設定）→ SecurityHeaders → RequestID → Logger → HostAllowlist → CORS → CrossOrigin → Auth → UserContext。**`DES-002` §4.4（`CHANGE-269` の 8 段）と一致し、食い違いは無い**（撤退条件 §9.3-1 に当たらない）。タイムアウトはミドルウェアではなく、サーバの設定（`newEchoServer` の `BeforeServeFunc`）にある。ログインの試行回数の制限は、認証のハンドラの側にある |
| 5 | 切れ目 | §5 の表 |
| 6 | 通っていない分岐 | §3.2 の処遇の表 |
| 7 | `--dump` の前の出力 | 798 行（§3.1 で前後を比べた） |
| 8 | 段 (ii) の基準値 | `make test-go-debug` → `EXIT=0` ・`--- FAIL` 0 件 ・`ok` 73 パッケージ（基点 `15d52a5`） |

**IPv4 だけの先客（§4.1）は、この環境では再現できない（確認不能）。**
- 実測では、`tcp4` で `0.0.0.0:P` を握った状態で `netutil.ListenAvailable("0.0.0.0", P, 1)` が `bind: address already in use` を返した。Linux のデュアルスタックの bind は、IPv4 の側も使用中かを調べる。⇒ 観測された現象（`[::]:P` で待ち受けてしまう）は Windows に固有と見られる。
- さらに、このコンテナには私設 IPv4 が無い（`ListPrivateIPv4` が空、`SelectPrimaryLANIP` は `no LAN IPv4 available`）。⇒ lan モードはここでは起動できない。

---

## 3. 段 0——安全網（prod を触る前にコミット `88d19e9`）

### 3.1 足したテスト（期待値は基点の実装で採った）

**`cmd/tacpendium/runonce_contract_test.go`**（外形）

| テスト | §4.1 | 固めるもの |
|---|---|---|
| `TestRunOnceContract_StartsServesAndLogsTheStartupSequence` | (1)(2)(4) | 起動すると `/api/health` が `status ok` を返す ／ 起動から停止までのログの並びと各行の属性のキー（8 行。マイグレの 1 本ごとの行 ・裏の goroutine の行 ・アクセスログは除く）／ 値の決まっている属性（`db path resolved` の path ・`server starting` の mode ・addr ・port ・allowed_origins ・`host allowlist` ・`shutting down` の reason）／ quit で nil が返る ・再起動の要求を残さない ・`-wal` が消える（DB が閉じる） |
| `TestRunOnceContract_OccupiedPortFallsBackAndIsPersisted` | (3) | 設定のポートを塞ぐと次のポートへ移る ／ WARN の行 ／ `config.toml` に移った先が記録される ／ 許可 Origin が実ポートで組まれる ／ restarter が移った先を控える |
| `TestRunOnceContract_FallbackFromEnvPortIsNotPersisted`（サブ 2） | (3) | `TACPENDIUM_PORT` から来たポートでは記録しない。**★空の値で設定されているだけでも同じ扱いになる**（今の振る舞い。§7-3） |
| `TestRunOnceContract_SecondInstanceOpensTheExistingOne` | — | 二重起動: 既存の URL を開いて nil で抜ける（ブラウザを開く関数は差し替えて記録する） |
| `TestRunOnceContract_ArgumentsStopBeforeReadingConfig` | — | 引数のエラー（逐語）・設定の問題としては扱わない ・DB とログに触れない |
| `TestRunOnceContract_BrokenConfigIsAConfigProblem` | — | `load config:` ・設定の問題として扱う ・DB とログに触れない |
| `TestRunOnceContract_BadLoggingIsAConfigProblem` | — | `init log:` ・設定の問題として扱う ・DB に触れない |
| `TestRunOnceContract_UnreadableDBStopsBeforeListening` | — | `migration:` ・ERROR の `migration failed` ・待ち受けを始めない |
| `TestRunContract_InAppRestoreRestartsOnTheSamePort` | (5) | `run` の周回でバックアップを取ってリストアを要求すると、`run` が要求（戻す先 ・ポート）を返す。その要求で起こした次の周回は、同じポートで起動し、`lastRestore` が成功で `bootId` が変わる |

**`cmd/tacpendium/middleware_order_test.go`**（§4.2。パスワードを有効にした `runOnce` に要求を送る。テストの中で並びを組み直していない）

| テスト | 見る順 | 帰結 |
|---|---|---|
| `TestMiddlewareOrder_ProtectedRouteIs401WithoutSession` | 前提（対照） | 未認証の `GET /api/combos` は 401 |
| `TestMiddlewareOrder_PreflightIsAnsweredByCORSBeforeAuth` | (1) CORS → Auth | 許可 Origin のプリフライトが 204 ＋ ACAO ・ACAC になり、401 にならない |
| `TestMiddlewareOrder_DisallowedHostIsRejectedBeforeCORSAndAuth`（サブ 2） | (2) HostAllowlist → CORS ・Auth | 許可外の Host は GET もプリフライトも 403 `host_not_allowed` になり、ACAO が付かない |
| `TestMiddlewareOrder_CrossSiteWriteIsRejectedAfterCORSBeforeAuth` | (3) CORS → CrossOrigin → Auth | 他のサイトからの POST は 403 `cross_origin_rejected` になり、拒否の応答にも ACAO が付く |
| `TestMiddlewareOrder_RejectionCarriesHeadersAndIsLogged` | (3) SecurityHeaders ・RequestID → Logger → HostAllowlist | Host で拒んだ応答にもセキュリティヘッダ 3 つと `X-Request-ID` が付き、アクセスログに同じ request_id の 403 が残る |

**見られない順（3 組。応答から見分けられないので、テストに置いていない。テストの注記に書いた）**:

| 組 | 見分けられない理由 |
|---|---|
| SecurityHeaders ⇄ RequestID | どちらも next の前にヘッダを付けるだけで、要求を止めない |
| RequestID ⇄ Logger | Logger は next が返った後に要求 ID を読む。RequestID が後ろでも同じ ID がログに残る |
| Auth ⇄ UserContext | UserContext は要求を止めない。未認証の要求は、Auth が前でも後ろでも同じ 401 になる |

（**レビュー 高-1 で訂正**。初版は「隣どうしの入れ替えをすべて赤で検出」と書いていたが、隣どうし 7 組のうち上の 3 組は検出しない。⇒ followup `middleware-chain-order-not-covered-by-tests` は「8 段のうち、応答に効く順は固めた」として閉じるのが正確である。）

**標準出力の起動案内**（`printStartupNotice`）は、embed 配信のビルドでだけ出る。go test のビルドには無い。⇒ 文言は既存の `main_test.go` ・`bilingual_startup_test.go` が関数の単位で固め、embed の経路は E2E の全数が通る（`make e2e-build` が `-tags=debug,embed_web` のバイナリを作る）。

**`M53-06` の段 A の外形のテスト 8 本は、本サブの安全網として数える**（どれも本物の `runOnce` か実バイナリを通る）。
- `http_contract_test.go` の 5 本: `TestHTTPContract_AccessLogRemoteIPStatusAndBytes` ・`_ErrorResponseShapes` ・`_BodyLimit413` ・`_ServedServerHasTimeouts` ・`_QuitWaitsShutdownTimeoutForInFlightRequest`
- `http_binary_unix_test.go` の 3 本: `TestHTTPBinary_SIGTERMExitsNormally`（**トレイの無い OS は処理中の要求を待たずにすぐ終わる**＝§4.1 (4) の今の振る舞いを固定済み）・`_SlowHeaderIsCutAfterReadHeaderTimeout` ・`_NoEchoBannerOnStdout`
- これに `signal_unix_test.go` の `TestRunOnce_SIGTERMStopsLikeTrayQuitAndClosesDB` を合わせて、停止の外形とする。

### 3.2 通っていない分岐の処遇の表（基点のカバレッジで `runOnce` の中の count=0 のブロック、全 30 個）

行は基点 `15d52a5` の `main.go`。

| # | 行 | 中身 | 処遇 | 理由 ・テスト |
|---|---|---|---|---|
| 1 | 286-288 | 引数のエラー | **足した** | `ArgumentsStopBeforeReadingConfig` |
| 2 | 296-299 | 設定の読み込みのエラー | **足した** | `BrokenConfigIsAConfigProblem` |
| 3 | 309-314 | 二重起動 | **足した** | `SecondInstanceOpensTheExistingOne` |
| 4 | 322-324 | データの置き場の移行のエラー | 足すほどでない | 中身は `datadir_wiring_test.go` が `prepareDataDirWith` で固めている。`runOnce` はエラーを返すだけ。本物の既定パス（利用者のデータディレクトリ）を使わずに起こす口が無い |
| 5 | 326-330 | ログの初期化のエラー | **足した** | `BadLoggingIsAConfigProblem` |
| 6 | 340-343 | 設定ファイルが無いときの WARN | 足すほどでない | 設定ファイルが無いと `[update_check]` が既定の有効になり、起動時に本物の更新の確認（外への通信）が走る。環境変数で切る口は無い。WARN の行そのものは 1 行だけである |
| 7 | 351-354 | 再起動の周回でのリストア | **足した** | `InAppRestoreRestartsOnTheSamePort` |
| 8 | 359-364 | スキーマの準備のエラー | **足した** | `UnreadableDBStopsBeforeListening` |
| 9 | 367-369 | `dbinfra.Open` のエラー | 到達できない | 直前の `prepareSchema` が同じパスを開いて成功している。開けない状態にすると、先に `prepareSchema` が落ちる |
| 10 | 371-373 | `sqlDB.Close` のエラー | 到達できない | ドライバの Close の失敗だけを返す。起こす口が無い |
| 11 | 378-380 | `wireServices` のエラー | 足すほどでない | `wiring_test.go` が `wireServices` を直接通す。`runOnce` は返すだけである |
| 12 | 387-392 | 再起動の周回でのポートの取り直し | **足した** | `InAppRestoreRestartsOnTheSamePort`（同じポートで起動する） |
| 13 | 392-394 | 取り直せなかったときの WARN | 足すほどでない | 起こすには 5 秒（`restartPortWait`）待つ必要がある。`listenForRestart` は `restart_test.go` が固める |
| 14 | 398-400 | 空きポートが 20 個とも無い | 足すほどでない | `netutil` の `TestListenAvailable_Exhausted`。`runOnce` は返すだけである |
| 15 | 403-415 | フォールバックとポートの記録 | **足した** | `OccupiedPortFallsBackAndIsPersisted` |
| 16 | 415-417 | 環境変数のポートでは記録しない | **足した** | `FallbackFromEnvPortIsNotPersisted` |
| 17 | 417 | 記録の失敗の WARN | 足すほどでない | 警告 1 行だけである。`config.PersistPort` 側のテストがある |
| 18 | 425-429 | lan で LAN IP が無い | 確認不能（環境で結果が逆になる） | この環境では lan は必ずここで落ちるが、LAN の在る PC では起動する。関数は `main_test.go` の `TestBuildAllowedOrigins_*` が固める |
| 19 | 440-442 | lan の案内のログ | 確認不能 | この環境では lan で起動できない（#18） |
| 20 | 457-459 | Host の許可リストのエラー | 到達できない | 設定の不正は `config.Load` の検証が先に止める。lan の IP の列挙のエラーは #18 が先に当たる |
| 21〜22 | 543-551 | ゲーム更新の告知の 2 つのクロージャ | 足すほどでない（段 1 の後では期待値を基点で作れない） | 要求を受けたときに走る。E2E の `web/e2e/support/game-update.ts` を使う spec が通る |
| 23 | 571-574 | 変更の監視を作れない | 足すほどでない | 専用の接続が取れないときの警告 1 行（続行する） |
| 24 | 577-579 | 変更の監視を閉じるときのエラー | 到達できない | 起こす口が無い |
| 25〜30 | 606-627 | embed 配信の 6 ブロック | go test では到達できない | `WebEmbedded` は `-tags=embed_web` のときだけ真。E2E の全数が `-tags=debug,embed_web` のバイナリで通る（`m45-02-production-static-serving.spec.ts`） |

### 3.3 段 0 の 3 回（基点の実装・`88d19e9`）

```
run1 EXIT=0  --- FAIL 0 件  ok  github.com/plexiblinp/tacpendium/cmd/tacpendium 41.718s
run2 EXIT=0  --- FAIL 0 件  ok  github.com/plexiblinp/tacpendium/cmd/tacpendium 39.889s
run3 EXIT=0  --- FAIL 0 件  ok  github.com/plexiblinp/tacpendium/cmd/tacpendium 40.505s
```

（コマンド: `go test -count=1 ./cmd/tacpendium/ > stage0-run$i.txt 2>&1; echo EXIT=$?; grep -cE "^--- FAIL"`）

---

## 4. 破壊確認（§4.5。1 か所ずつ。壊したファイルは scratchpad に控え、`cp` で戻して `cmp` で一致を確かめた）

**4.5-1 認証を CORS より前へ動かす**（`http_chain.go`＝段 1 で切り出した組み立ての関数。テストがそれを通っていることの証拠でもある）

```
EXIT=1
--- FAIL: TestMiddlewareOrder_PreflightIsAnsweredByCORSBeforeAuth (0.44s)
    middleware_order_test.go:99: プリフライト = 401 "unauthorized", want 204(認証より前に CORS が返す)
--- FAIL: TestMiddlewareOrder_CrossSiteWriteIsRejectedAfterCORSBeforeAuth (0.47s)
    middleware_order_test.go:142: 他のサイトからの POST = 401 "unauthorized", want 403 cross_origin_rejected(認証より前で拒む)
RESTORED
```

**追加: 入れ替え 6 通り**（どれも赤。1 段を後ろへ動かしたもので、隣どうしなのは Logger ⇄ HostAllowlist ・HostAllowlist ⇄ CORS ・CORS ⇄ CrossOrigin ・CrossOrigin ⇄ Auth の 4 つ。4.5-1 は隣どうしではない。⇒ 隣どうし 7 組のうち 4 組を検出する）

```
[HostAllowlist after CORS] EXIT=1 → --- FAIL: TestMiddlewareOrder_DisallowedHostIsRejectedBeforeCORSAndAuth
[Logger after HostAllowlist] EXIT=1 → --- FAIL: TestMiddlewareOrder_RejectionCarriesHeadersAndIsLogged
[RequestID after HostAllowlist] EXIT=1 → --- FAIL: TestMiddlewareOrder_RejectionCarriesHeadersAndIsLogged
[SecurityHeaders after HostAllowlist] EXIT=1 → --- FAIL: TestMiddlewareOrder_RejectionCarriesHeadersAndIsLogged
[CrossOrigin after Auth] EXIT=1 → --- FAIL: TestMiddlewareOrder_CrossSiteWriteIsRejectedAfterCORSBeforeAuth
[CORS after CrossOrigin] EXIT=1 → --- FAIL: TestMiddlewareOrder_CrossSiteWriteIsRejectedAfterCORSBeforeAuth
RESTORED
```

**4.5-2 切り出した関数の中の分岐を壊す**（`listen.go` の `listenForRound`。「環境変数から来たか」の条件を反転した）

```
EXIT=1
--- FAIL: TestRunOnceContract_OccupiedPortFallsBackAndIsPersisted (1.02s)
    runonce_contract_test.go:384: config.toml の port = 45271, want 45272(移った先)
--- FAIL: TestRunOnceContract_FallbackFromEnvPortIsNotPersisted (61.95s)
    --- FAIL: TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/port_in_env (30.98s)
        runonce_contract_test.go:436: ログ "port came from env override; skip persisting fallback port" が … に出ない
    --- FAIL: TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/empty_env (30.97s)
        runonce_contract_test.go:436: ログ "port came from env override; skip persisting fallback port" が … に出ない
RESTORED
```

**4.5-3 defer の順**

- **(a) DB を閉じる defer と変更の監視を閉じる defer の入れ替え ⇒ 検出するテストは無い**（`go test -count=1 ./cmd/tacpendium/` が `EXIT=0` ・FAIL 0 件）。
  - どちらも `runOnce` が返る前に走り、最後の状態（接続がすべて閉じて `-wal` が消える）が同じになるためである。
  - 前後で順が同じことは §5.2 の表で示す。
- **(b) 補い: 変更の監視を閉じる defer を外す ⇒ 赤**（`-wal` が残る＝借りた接続が返らず、DB が閉じきらない）。

```
3b EXIT=1
--- FAIL: TestRunOnceContract_StartsServesAndLogsTheStartupSequence (0.30s)
    runonce_contract_test.go:302: round.db-wal が残っている(err=<nil>)。DB が閉じられていない
--- FAIL: TestRunOnce_SIGTERMStopsLikeTrayQuitAndClosesDB (0.31s)
    signal_unix_test.go:89: signal-test.db-wal が残っている(err=<nil>)。DB が閉じられていない
RESTORED
```

戻した後の `git status --short`（4.5-1〜3 を戻した直後。段 1 のコミット前の作業ツリー＝分割と注記の追随だけが差分）:

```
 M cmd/tacpendium/main.go
 M cmd/tacpendium/main_test.go
 M cmd/tacpendium/wiring.go
 M internal/api/auth/handler_test.go
 M internal/api/comboio/handler_test.go
 M internal/api/middleware/boundary_test.go
 M internal/api/middleware/cross_origin.go
 M internal/api/middleware/host_allowlist.go
 M internal/api/middleware/middleware_test.go
 M internal/api/middleware/security_headers.go
 M internal/api/notice/game_update.go
 M internal/config/config.go
 M internal/service/config/service.go
 M web/e2e/m42-06-cross-origin-guard.spec.ts
 M web/e2e/m45-02-production-static-serving.spec.ts
?? cmd/tacpendium/boot_steps.go
?? cmd/tacpendium/http_chain.go
?? cmd/tacpendium/listen.go
?? cmd/tacpendium/routes.go
?? cmd/tacpendium/serve.go
```

---

## 5. 段 1——分割（`bff9af2`）と §4.4 の前後の比較

### 5.1 切れ目（名前と形は推測で置いた＝§9.2）

| ファイル（新規） | 関数 | 受け取る → 返す |
|---|---|---|
| `boot_steps.go` | `loadStartupConfig` | — → 設定ファイルのパス ・不在だったか ・設定 ・err（引数の検査 → 設定の読み込み） |
| 〃 | `initDataAndLogging` | ctx ・パス ・設定 ・不在 → 設定 ・DB のパス ・err（データの置き場の移行 → ロガー → 起動ログの最初の行） |
| 〃 | `prepareDatabase` | ctx ・`bootState` ・DB のパス → リストアの結果 ・err（再起動の周回のリストア → スキーマ ・マイグレ） |
| `listen.go` | `listenForRound` | `bootState` ・設定 ・パス ・restarter → listener ・実ポート ・err（取り直し → 探索 → ポートの記録）**＝`M52-10` の IPv4 の材料** |
| `http_chain.go` | `prepareHTTPBoundary` | 設定 ・パス ・実ポート ・bind ・サービス → `httpBoundary`（許可 Origin ・許可 Host ・認証）・err |
| 〃 | `newHTTPEntry` | `httpBoundary` ・利用者のセッション → `*echo.Echo`（IP の取り方 ＋ 8 段の `Use`）**＝並び順のテストが通る関数** |
| `routes.go` | `registerAPIRoutes` | Echo ・サービス ・認証 ・DB ・設定 ・DB のパス → /api のグループ ・更新の確認のサービス |
| 〃 | `openChangeWatcher` | ctx ・DB → 変更の印の口 ・閉じる関数（作れなければ何もしない関数） |
| 〃 | `registerBackupAndDebugRoutes` | グループ ・DB ・パス ・restarter ・リストアの結果 ・変更の印の口 → —（バックアップ ・デバッグのルート） |
| `serve.go` | `serveEmbeddedWeb` | Echo ・設定 ・実ポート ・再起動か → err（embed のときだけ配信 ・起動案内 ・ブラウザ） |
| 〃 | `serveRound` | ctx ・`roundServe` → err（サーバ → 更新の確認 → シグナル → `runResident`）**＝`M52-10` の SIGTERM の材料** |

`runOnce` に残したもの: 二重起動の判別 ・DB を開いて閉じる defer ・`wireServices` ・`determineBindAddr` ・変更の監視を閉じる defer、と上の関数の呼び出しの並び。

### 5.2 defer の一覧（前 → 後）

| 走る順 | 前（基点＝すべて `runOnce` の中） | 後 |
|---|---|---|
| 1 | `stopSignalWatch`（シグナルの監視の ctx） | `stopSignalWatch`（`serveRound` の中） |
| 2 | `stopSignals`（捕捉をやめる） | `stopSignals`（`serveRound` の中） |
| 3 | `stopUpdateCheck`（更新の確認の ctx） | `stopUpdateCheck`（`serveRound` の中） |
| 4 | `changeWatcher.Close`（作れたときだけ登録） | `closeChangeWatcher`（`runOnce` の中。常に登録し、作れなかったときは何もしない） |
| 5 | `sqlDB.Close`（`runOnce` の中） | `sqlDB.Close`（`runOnce` の中） |

- 1〜3 は `serveRound` が返るときに走る。`runOnce` は `return serveRound(...)` で直ちに返るので、4・5 はその後に走る。⇒ **順は前後で同じ**である。
- 途中で失敗したとき（`serveRound` より前）に走るのは 4・5 だけで、これも前と同じ。

### 5.3 §4.4 の表

| # | 見るもの | 結果 |
|---|---|---|
| 1 | `go test -count=1 ./...` ・debug タグ ・E2E の全数 ・§4.1 ・§4.2 のテスト | §6（段 (ii)）。段 1 の後の `cmd/tacpendium` 3 回は §5.4 |
| 2 | 公開の関数の名前と型 | `cmd/tacpendium` は `package main` で、公開の API は無い。公開名のメソッド（`echoServer.Start` ・`Shutdown` ・`restarter.RequestRestore` ・`desktopTray.Run` ・`Stop` ・`configProblem` ／ `startupGuidance` の `Error` ・`Unwrap`）を持つファイルは無改変。範囲の外の差はコメントの行だけ（`git diff 15d52a5 -- internal/ web/` の `+` ／ `-` の行から `//` の行を除くと 0 行） |
| 3 | 移したコードを指す注記（4 系統） | §5.5 |
| 4 | 複雑度 ・行数 | §5.6 |
| 5 | DB の接続が返る ・defer の順 | `-wal` が消えること（最後の接続が閉じたこと）を、段 0 の起動のテストと既存のシグナルのテストが見る。defer の順は §5.2。`db.Stats().InUse` は `runOnce` の外から `*sql.DB` に触れる口が無いため、見られない（口を足すと prod を変えることになる） |
| 6 | 守られていない分岐 | 分割で新しく到達可能になった分岐は無い（§3.2 の「到達できない」は分けても同じ） |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 **かつ** 分割による `--dump` の差 0（§5.7） |

### 5.4 段 1 の後の 3 回（`cmd/tacpendium`・段 0 のテストは無改変）

```
run1 EXIT=0  --- FAIL 0 件  ok  github.com/plexiblinp/tacpendium/cmd/tacpendium 42.074s
run2 EXIT=0  --- FAIL 0 件  ok  github.com/plexiblinp/tacpendium/cmd/tacpendium 40.853s
run3 EXIT=0  --- FAIL 0 件  ok  github.com/plexiblinp/tacpendium/cmd/tacpendium 42.061s
```

### 5.5 移したコードを指していた注記（4 系統）

- **(1) 旧位置**（`main.go:<行>`）: 現役のコード ・スクリプトに 0 件。文書の 24 件は、歴史記録（`docs/handover/archive/`・`docs/instructions/phase4/`・`docs/audits/`・`docs/human-notes/archive/`）と本サブの指示書であり、直さない。
- **(2) 前提の語 ／ (3) 素のファイル名**: `main.go` か `runOnce` を名指すコメントを全数見て、**移した先を指すよう 19 か所を直した**（コメントだけ。コードの差は 0）。
  - `cmd/tacpendium` の中（`bff9af2`）: `wiring.go` 3 ・`main_test.go` 1 ・`http_chain.go` 1（「下の newEchoServer」→「serve.go の newEchoServer」）・`serve.go` 1（「上の defer」→「runOnce の defer」）
  - 範囲の外（`47bcdf3`）: `internal/api/middleware/` 5（`cross_origin.go` ・`host_allowlist.go` ・`security_headers.go` ・`middleware_test.go` ・`boundary_test.go`）・`internal/api/auth/handler_test.go` ・`internal/api/comboio/handler_test.go` ・`internal/api/notice/game_update.go` ・`internal/config/config.go` ・`internal/service/config/service.go` 2 ・`web/e2e/m42-06-cross-origin-guard.spec.ts` 2 ・`web/e2e/m45-02-production-static-serving.spec.ts`
  - 直さなかったもの: 「元の main.go から」「M45-01 で main.go から移設」「着手前の main.go」のような歴史の記述、`main.go` に残った `db.Open` ・`printStartupNotice` を指すもの（`internal/infra/migration` の 3 か所 ・`scripts/check-dist-readme.sh`）。
- **★スクリプトの追随が要るもの（直していない＝§2.2 の範囲の外。設計卓へ）**: `scripts/generate-code-facts.sh` §4 は、`e.GET` で直に登録したルート（`/api/health`）を `cmd/tacpendium/main.go` から拾っている。`/api/health` は `routes.go` へ移ったため、**次に code-facts を作り直すと §4 の `GET /api/health | healthapi.Handler | (main.go 直登録)` の 1 行が消える**。件数の検査（同スクリプトの 765 行）も同じファイルを数えるので、赤にはならず黙って消える。直し方: 286 行と 765 行の `cmd/tacpendium/main.go` を `cmd/tacpendium/routes.go` に替え、270 ・274 ・284 ・287 行の表記を合わせる。
- **(4) `docs/design/`**: `SUPP-001` の 859 行（ディレクトリ構成の `main.go # エントリポイント(設定読込・マイグレ・サーバー起動)`）は、設定の読み込み ・マイグレ ・サーバの起動が別のファイルへ移ったので、構成の表に新しい 5 ファイルを足すかどうかを設計卓が決める。`DES-002` の 1964 行（同じ構成の図）と `SUPP-001` の 819 行（旧名の `cmd/combomgr/main.go` の `launchBrowser`。今も `main.go` に在る）は、そのままでよい。**`main.go:<行>` を指す設計書の行は 0 件**。

### 5.6 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

| 関数 | 前 複雑度 / 行数 | 後 複雑度 / 行数 | 関数のカバレッジ 前 → 後 |
|---|---|---|---|
| `runOnce` | 32 / 403 | **12 / 79** | 71.1% → 85.0% |
| `run` | 2 / 6 | 2 / 6 | 0.0% → 75.0% |
| `loadStartupConfig`（新） | — | 3 / 17 | 100.0% |
| `initDataAndLogging`（新） | — | 4 / 30 | 83.3% |
| `prepareDatabase`（新） | — | 4 / 21 | 100.0% |
| `listenForRound`（新） | — | 9 / 43 | 87.0% |
| `prepareHTTPBoundary`（新） | — | 4 / 42 | 78.6% |
| `newHTTPEntry`（新） | — | 1 / 30 | 100.0% |
| `registerAPIRoutes`（新） | — | 1 / 73 | 88.9% |
| `openChangeWatcher`（新） | — | 3 / 19 | 77.8% |
| `registerBackupAndDebugRoutes`（新） | — | 1 / 20 | 100.0% |
| `serveEmbeddedWeb`（新） | — | 6 / 29 | 16.7%（embed のブロックは go test では到達できない＝§3.2 #25〜30） |
| `serveRound`（新） | — | 1 / 60 | 100.0% |
| `main.go`（ファイル） | 929 行 | 574 行 | パッケージ 83.5% → 86.9% |

（カバレッジは `go test -count=1 -coverprofile ./cmd/tacpendium/` ＋ `go tool cover -func`。前は基点 `15d52a5`、後は `a0a9743`。行数は `func` の行から最初の `^}` までの差＝RESEARCH と同じ定義。段 1 のコミットメッセージの「403 → 86 行」は誤りで、実測は 79 行である。コミットは書き換えない。）

### 5.7 識別子の多重集合（`check-code-doc-refs.sh --dump`）

- 基点 → 今（全体）: **3 種 4 件の増加**。`DOC DES-002` 150 → 151、`SEC DES-002 §4.4` 3 → 4、`SUB M52-09` 0 → 2。
  - これらは**段 0 のテストのコメント**（`runonce_contract_test.go` 26 行 ・`middleware_order_test.go` 15 ・20 行）にあり、段 0 から段 1 の後まで変わっていない。**意図した差**である。
- **分割による差 0**: 段 0 の 2 ファイルを一時的に外して `--dump` を取り、基点の出力と `diff` をとると、`DIFF_EXIT=0`。注記の追随（19 か所）の後にも取り直して 0 であった。
- 新しい godoc に識別子を書いていない（§4-8）。

---

## 6. テスト（段 (ii)）

段 (ii)（ソースは `cmd/` と範囲の外のコメントに触れた。`web/e2e/` のコメントにも触れたので、E2E の全数を回した）。分割の後のツリー（`47bcdf3`＝`a0a9743` と同じソース）で回した。

```bash
make test-go-debug > go-debug-after.txt 2>&1; echo "EXIT=$?"   # EXIT=0
grep -cE "^--- FAIL" go-debug-after.txt                          # 0
grep -cE "^ok " go-debug-after.txt                               # 73（基点と同じ）

make test-go > go-stage1.txt 2>&1; echo "EXIT=$?"                # EXIT=0（段 (i)・--- FAIL 0 ・ok 72）

(cd web && pnpm install --frozen-lockfile)                       # INSTALL_EXIT=0（Done in 2s using pnpm v10.34.8）
make test-web > web.txt 2>&1; echo "WEB_EXIT=$?"                 # WEB_EXIT=0
#  Test Files  281 passed (281)
#       Tests  3818 passed (3818)

make e2e > e2e.txt 2>&1; echo "E2E_EXIT=$?"                      # E2E_EXIT=0
#  500 passed (10.4m)       ✘ の行 0 件

make check-windows > check-windows.txt 2>&1; echo "EXIT=$?"      # EXIT=0（windows の build ・vet ・debug の build）
go vet ./... ; echo "VET_EXIT=$?"                                # VET_EXIT=0
```

常設の検査（リリース系の 5 本を除く 21 本・1 本目は `check-artifact-integrity.sh`）は、Phase D の後に回し直した値を §10.3 に貼る。

---

## 7. 判断したこと ・推測で進めた点

1. **推測: 切り出した関数 ・テストの名前と形**（§9.2）。
2. **並び順のテストを段 0 に置いた**（開発者の選択 §9.4-2 (a)）。`startContractApp` が既に `runOnce` をプロセスの中で本物のまま起動していたので、設定にパスワードの検証子を入れるだけで、今の形のまま本物の組み立てを通せた。段 1 の後は `newHTTPEntry` を通る（§4 の 4.5-1 がその証拠）。
3. **今の振る舞いとして記録したもの**（直していない）:
   - **空の `TACPENDIUM_PORT`** でも、「環境変数から来た」としてフォールバック先を記録しない（`os.LookupEnv` の ok だけを見ている）。設定ファイルのポートが使われ、`config.toml` は書き換わらない。
     - 既存のテスト（`startContractApp` ・`signal_unix_test.go`）はどれも `t.Setenv(EnvPort, "")` で隔離しており、この経路に入っていた。
     - 本サブの「記録する」テストだけは、環境変数を未設定にして通している。
   - `db path resolved` のログの path は、設定の相対値のまま出る。
   - 起動ログの JSON の `source`（関数名 ・ファイル ・行）は位置に依る値なので、分割で変わる（例＝`runOnce` → `listenForRound`、`main.go` → `listen.go`）。メッセージ ・属性 ・並びは変わらない。段 0 のテストは `source` を見ない。
4. **`openChangeWatcher` は閉じる関数を常に返す**（作れなかったときは何もしない関数）。前は作れたときだけ defer を登録していた。走る中身は同じである（§5.2）。
5. **ctx（`context.Background()`）を作る位置**が、ロガーの初期化の後から前へ移った。値は同じで、振る舞いの差は無い。

---

## 7.1 開発者の手動確認（§7.1-6）

| 項目 | 結果 |
|---|---|
| Windows の配布物（`make build-windows` ほか）で起動し、トレイの「ブラウザで開く」・「終了」が今までどおり動く | **通過**（2026-11-02・開発者が Windows の配布物 `make build-windows` で実施）。必須の 3 点（起動とアイコン ・「ブラウザで開く」・「終了」）と、追加の 3 点（二重起動で既存の画面が開く ・アプリ内リストアで同じポートへ再起動 ・残りのメニュー 4 項目）の計 6 点がすべて OK |

## 8. 設計伝達レポートへ渡すもの（§7.4）

- §1: 前後の複雑度 ・行数 ・カバレッジ（§5.6）／ 外形のテストの差 0（§5.4）／ 識別子の多重集合（§5.7）／ ミドルウェアの並びは `DES-002` §4.4 と一致（§2-4）／ 段 0 で固定した振る舞い（SIGTERM・IPv4 の先客・空の `TACPENDIUM_PORT`）／ 設計書の構成の表（`SUPP-001` 859 行）／ `generate-code-facts.sh` の追随（§5.5）。
- §4: `M52-10` への材料。待ち受けは `listen.go` の `listenForRound`（中で `netutil.ListenAvailable` ・`listenForRestart` を呼ぶ）、停止は `serve.go` の `serveRound` → `runResident`（`tray.go`）である。

---

## 9. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE 0 ・マイグレ 0）。registry ・ボードの写しの更新は要らない。
- **版を上げた文書**: なし。
- **本サブで済ませたもの**:
  - `docs/progress/progress-log.md` へ索引行を追記済み（Phase D）。
  - 設計伝達レポート `docs/handover/design-reports/20261102-m52-09-design-exceptions.md` を作成済み。
- **設計卓の手番のもの（製造は触っていない）**:
  - `scripts/generate-code-facts.sh` の追随。code-facts を作り直す前に行う（§5.5 ・設計伝達レポート §4-2）。
  - `SUPP-001` の構成の表（859 行）。
  - followup `middleware-chain-order-not-covered-by-tests` を閉じる（閉じ方は設計伝達レポート §4-1）。
  - 空の `TACPENDIUM_PORT` の登録（同 §4-3）。
  - `docs-map.md` ・`code-facts.md` の再生成（`D-979`）。

---

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

- fresh subagent（fork ではない）が、レビュー報告書 `docs/progress/m52-09-review.md` を作成した。
- 指摘は **高 3 ・中 3 ・低 4 ＝ 10 件**。
- レビュアーは `go test -count=1 ./cmd/tacpendium/` ・gofmt ・go vet（Linux と Windows）・`check-code-doc-refs.sh` と `--dump` の比較を自分で回した。分割の前後の振る舞いは、基点の `runOnce` と 1 ブロックずつ突き合わせて同じと判定した。

### 10.2 Phase C（取り込み・自動トリアージ）

- **採用 8 件 ・不採用 2 件（低-1 ・低-2）。「高」の不採用は 0 件。** 各件の理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」に書いた。
  - 高-1: 並び順のテストの網羅の言い過ぎを訂正した（本報告 §1 ・§3.1 ・§4、テストの注記）。
  - 高-2: defer の順の注記を `runOnce` へ移した。
  - 高-3: `boundary_test.go` の注記を直した。
  - 中-1 ・中-2: 設計伝達レポート §4 へ。
  - 中-3: §7.1 の欄を足した。
  - 低-3 ・低-4: 注記を直した。
- 取り込みの差はコメントと本報告だけである（Go の差のうち、`//` 以外の行は 0）。コミットは `293b7f0`。
- 取り込みの後の段 (ii) は Go の分だけ回し直した。`web/` に差が無いので、Vitest ・E2E は回し直していない（取り込みの `git diff --stat` に `web/` が無い）。

```
go test -count=1 ./cmd/tacpendium/ ./internal/api/middleware/   # 3 回とも EXIT=0 ・--- FAIL 0
make test-go-debug > go-debug-phasec.txt 2>&1; echo "EXIT=$?"     # EXIT=0 ・--- FAIL 0 ・ok 73
bash scripts/check-code-doc-refs.sh --dump                        # 取り込みの前と diff 0
```

- 再レビューは行っていない（往復 0 回 ・上限 2）。停止規律の原稿は無い（未解消の指摘が無い）。

### 10.3 Phase D（記録）と常設の検査

- `progress-log.md` へ索引行を追記した。
- 常設の検査は、本報告を書き終えた後に回した（リリース系の 5 本を除く 21 本。1 本目は `check-artifact-integrity.sh`）。結果は下のとおり。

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
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

### 10.4 PR の後の是正（2026-11-03・secret-scan）

- **何が起きたか**: PR の検査の 1 つが赤になった。製造からは GitHub の結果を読めない（`gh api` ・`mcp__*` は deny）ので、ワークフローの各 step を手元で再現した。静的な検査 ・Go の全数（2 CPU で 2 回）はすべて緑で、**`secret-scan`（betterleaks 1.8.1。CI と同じ版を checksum で照合して取得）だけが赤**を再現した。
- **原因**: 段 0 で足した `cmd/tacpendium/middleware_order_test.go:28` の `const orderTestPassword = "order-test-password"` が、規則 `generic-password` に当たった。
- **直し方**: 使い捨ての値を、`HashPassword` の呼び出しの中に直接書く形にした。既存の `client_ip_test.go` と同じ形である。許可リスト（`.github/betterleaks.toml`）は足していない。テストの期待値は変えていない（値は検証子を作るためだけに使う）。
- **確かめたこと**:
  - betterleaks を CI と同じ引数で、追跡外の `web/dist`（gitignore 済みのビルドの成果物。CI のチェックアウトには無い）を除いて回した。結果は `EXIT=0` ・`no leaks found`。
  - `go test -count=1 -run TestMiddlewareOrder ./cmd/tacpendium/` は `EXIT=0` ・FAIL 0 件。
- **教訓**: テストで使う秘密情報の形の値は、`password` を名に含む定数へ代入しない。手元の段 (ii) には secret-scan が入っておらず、PR で初めて見えた。
