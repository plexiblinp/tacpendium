# 設計伝達レポート（例外レポート） — `M52-09`（`cmd/tacpendium` の `runOnce` を分ける ＋ ミドルウェアの並び順を本物の組み立てで固める）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-02。`/ipf M52-09` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-09-split-cmd-runonce.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m52-09`（push 済み）。着手基点 `15d52a5`。段 0 `88d19e9`（テストだけ）→ 段 1 `bff9af2`（分割）→ `47bcdf3`（範囲の外のコメントの追随）→ 取り込み `293b7f0` ほか |
| 関連 | 完了報告 `docs/progress/M52-09-completion-report.md` ／ レビュー `docs/progress/m52-09-review.md` |
| レビュー集計 | 高 3 / 中 3 / 低 4 ＝ 全 10 件。採用 8 / 不採用 2（低-1 ・低-2）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0（gocyclo は scratchpad へ入れた。`go.mod` 不変）／ `cmd/tacpendium/` の外はコメントの行だけ（`internal/` 10 ファイル ・`web/e2e/` 2 ファイル）／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | 2026-11-02。(1) 新しいファイルへ移す ／ (2) 並び順のテストは段 0。2 点とも設計卓の推しと同じ |
| 手動確認（§7.1-6） | **通過**（2026-11-02・開発者が Windows の配布物 `make build-windows` で実施）。必須の 3 点（起動とアイコン ・「ブラウザで開く」・「終了」）と、追加の 3 点（二重起動で既存の画面が開く ・アプリ内リストアで同じポートへ再起動 ・残りのメニュー 4 項目）の計 6 点がすべて OK |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §4-1（並び順のテストは 8 段のうち応答に効く順だけを固めた。見分けられない 3 組が残る＝followup の閉じ方）と §4-2（`generate-code-facts.sh` を code-facts の再生成の前に直す）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

振る舞い ・API ・スキーマは変えていない。指示書 §7.4 が §1 に求めた数と事実を置く。

### §1-1 前後の複雑度 ・行数 ・カバレッジ（gocyclo v0.6.0 ・`M52-RESEARCH-01` §1.2 と同じ数え方）

| 関数 | 前 複雑度 / 行数 | 後 複雑度 / 行数 | 関数のカバレッジ 前 → 後 |
|---|---|---|---|
| `runOnce`（`main.go`） | 32 / 403 | **12 / 79** | 71.1% → 85.0% |
| `run` | 2 / 6 | 2 / 6 | 0.0% → 75.0% |
| 新 11 関数（最大） | — | `listenForRound` 9 / 43 ・`registerAPIRoutes` 1 / 73 | `serveEmbeddedWeb` 16.7%（embed の分岐は go test で到達できない）以外は 77.8〜100% |
| `main.go`（ファイル） | 929 行 | 574 行 | パッケージ 83.5% → 86.9% |

- 分けた後は、どの関数も「複雑度 30 超 または 150 行超」に当たらない。
- 段 1 のコミットメッセージは「403 → 86 行」と書いているが、**実測は 79 行**である（コミットは書き換えない）。

### §1-2 外形のテストの差 ・識別子の多重集合の差

- 段 0 で足したテスト 14 本（外形 9 ・並び順 5）は、**段 1 の後も書き換えずに緑**（`-count=1` で前 3 回 ・後 3 回 ・取り込みの後 3 回）。取り込みで変えたのは、並び順のテストの注記（網羅の言い過ぎの訂正）だけである。
- `check-code-doc-refs.sh --dump`: **分割による差は 0**（段 0 の 2 ファイルを外して基点と `diff`）。全体の差は `DOC DES-002` +1 ・`SEC DES-002 §4.4` +1 ・`SUB M52-09` +2 で、どれも段 0 のテストのコメントにある（意図した差）。

### §1-3 ミドルウェアの並びの事実（§3.3-4）

- `applyClientIPExtractor` → SecurityHeaders → RequestID → Logger → HostAllowlist → CORS → CrossOrigin → Auth → UserContext。
- **`DES-002` §4.4（`CHANGE-269` の 8 段）と一致し、食い違いは無い。**
- 組み立ては `cmd/tacpendium/http_chain.go` の `newHTTPEntry` に移った。設計書の「`main.go` の `e.Use`」に当たる記述は、今は `http_chain.go` を指す。

### §1-4 段 0 で今の振る舞いとして固定したもの（直していない）

| # | 振る舞い | 固めたテスト |
|---|---|---|
| 1 | トレイの無い OS では、SIGTERM で処理中の要求を待たずにすぐ終わる | 既存の `TestHTTPBinary_SIGTERMExitsNormally`（`M53-06` 段 A）を安全網として数えた |
| 2 | IPv4 だけの先客 | **確認不能**。Linux では `tcp4` の `0.0.0.0:P` を握ると、`ListenAvailable("0.0.0.0", P, 1)` が `address already in use` になり、観測された `[::]:P` での待ち受けは再現しない（Windows 固有と見られる）。このコンテナには私設 IPv4 も無い |
| 3 | **空の `TACPENDIUM_PORT` も「環境変数から来た」と見なし、フォールバック先を `config.toml` へ記録しない**（`os.LookupEnv` の ok だけを見る。`cmd/tacpendium/listen.go:54`） | `TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/empty_env` |
| 4 | `db path resolved` の path は設定の相対値のまま出る | `TestRunOnceContract_StartsServesAndLogsTheStartupSequence` |
| 5 | 起動から停止までのログの並び（8 行）・二重起動 ・引数 ・設定 ・ログ ・DB の失敗 ・アプリ内リストアの再起動が同じポートで起きること | `cmd/tacpendium/runonce_contract_test.go` の 9 本 |

- 起動ログの JSON の `source`（関数名 ・ファイル ・行）は分割で変わった（例＝`runOnce` / `main.go` → `listenForRound` / `listen.go`）。メッセージ ・属性 ・並びは不変である。

### §1-5 設計書が名指すファイル（直すのは設計卓）

- **`SUPP-001` 859 行**のディレクトリ構成は `main.go # エントリポイント(設定読込・マイグレ・サーバー起動)` と書いている。設定の読み込み ・マイグレ ・サーバの起動はそれぞれ別のファイルへ移った（`boot_steps.go` ・`listen.go` ・`http_chain.go` ・`routes.go` ・`serve.go`）。⇒ 構成の表に足すかどうかの判断が要る。
- `DES-002` 1964 行の構成図と `SUPP-001` 819 行（`launchBrowser`。今も `main.go` に在る）はそのままでよい。
- **`main.go:<行>` を指す設計書の行は 0 件**。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| 分けた関数の置き場（§9.4-1） | (a) 新ファイル 5 本（`boot_steps.go` ・`listen.go` ・`http_chain.go` ・`routes.go` ・`serve.go`） |
| 並び順のテストの時期（§9.4-2） | (a) 段 0。既存の `startContractApp` が `runOnce` を本物のまま起動していたので、設定にパスワードの検証子を入れるだけで今の形のまま通せた |

### 3-2 推測で進めた点（指示書 §9.2）

- 切り出した関数 ・テストの名前と形。
- `openChangeWatcher` は閉じる関数を常に返す（作れないときは何もしない関数）。前は作れたときだけ defer を登録していた。走る中身と順は同じである。
- `context.Background()` を作る位置が、ロガーの初期化の後から前へ移った（値は同じ）。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 followup `middleware-chain-order-not-covered-by-tests` の閉じ方（既存行の更新）

- **何が起きるか**: 並び順のテストは、パスワードを有効にした本物の `runOnce` → `newHTTPEntry` を通る（テストの中で並びを組み直していない）。**隣どうし 8 段の 7 組のうち 4 組の入れ替えを検出する**（Logger ⇄ HostAllowlist ・HostAllowlist ⇄ CORS ・CORS ⇄ CrossOrigin ・CrossOrigin ⇄ Auth）。指示書の例（認証を CORS より前へ）も赤になる。**応答から見分けられない 3 組は残る**（SecurityHeaders ⇄ RequestID ・RequestID ⇄ Logger ・Auth ⇄ UserContext）。
- **根拠**: `cmd/tacpendium/middleware_order_test.go` の冒頭の注記 ／ 完了報告 §3.1 ・§4（入れ替え 7 通りの逐語の出力）。レビュー 高-1 で、初版の「すべての入れ替えを検出」を訂正した。
- **更新後の状態の案**: 解決＝「8 段のうち、応答に効く順は固めた」。見分けられない 3 組は、入れ替えても利用者に見える差が無い。

### §4-2 `scripts/generate-code-facts.sh` の追随（新規登録の候補 ・code-facts の再生成より前に）

- **スラッグ案**: `code-facts-health-route-moved-out-of-main-go`
- **何が起きるか**: 同スクリプトの §4 は、`e.GET` で直に登録したルート（`/api/health`）を `cmd/tacpendium/main.go` から拾う。**`/api/health` は `routes.go` へ移ったため、次に code-facts を作り直すと `GET /api/health | healthapi.Handler | (main.go 直登録)` の 1 行が黙って消える。** 件数の検査（765 行）も同じファイルを数えるため、赤にならない。
- **根拠**: `scripts/generate-code-facts.sh:286` ・`:765`（対象のファイル）、`:270` ・`:274` ・`:284` ・`:287`（表記）。`cmd/tacpendium/routes.go:44`（`e.GET("/api/health", …)`）。
- **直し方**: 286 行と 765 行の `cmd/tacpendium/main.go` を `cmd/tacpendium/routes.go` に替え、表記も合わせる。製造は指示書 §2.2（`cmd/tacpendium/` の外はコメントだけ）に従い、直していない。
- **割付の候補**: 設計卓の code-facts の再生成の手番（`D-979`）の直前。1 行の置き換えで済む。

### §4-3 空の `TACPENDIUM_PORT`（新規登録の候補 ・`M52-10` への申し送り）

- **スラッグ案**: `empty-env-port-counts-as-override`
- **何が起きるか**: `TACPENDIUM_PORT=`（空）が設定されているだけで、「環境変数でポートを一時上書き中」と見なされ、フォールバック先を `config.toml` へ記録しない。ポートそのものは設定ファイルの値が使われる（`config.Load` 側は空を無視する）。
- **根拠**: `cmd/tacpendium/listen.go:54`（`os.LookupEnv` の ok だけ）／ テスト `TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/empty_env`。
- **副作用**: 既存のテスト（`startContractApp` ・`signal_unix_test.go`）はどれも `t.Setenv(EnvPort, "")` で隔離していたため、「記録する」経路を一度も通っていなかった。
- **割付の候補**: `M52-10`（待ち受けとポートの振る舞いを直すサブ）か、記録だけ。直すなら、上のテストの期待を赤 → 緑にする。

### §4-4 `M52-10` への材料（指示書 §7.4）

| 直す件 | 触る関数（分割の後） | 形 |
|---|---|---|
| IPv4 だけの先客（先客を確かめる） | `cmd/tacpendium/listen.go` の `listenForRound(boot bootState, cfg *config.Config, configPath string, rs *restarter) (net.Listener, int, error)` | 中で `netutil.ListenAvailable(host, port, DefaultPortScanRange)` と、再起動の周回の `listenForRestart(host, port, wait, interval)`（`restart.go`）を呼ぶ。ポートを確かめる処理を足すなら `ListenAvailable` の前か、`netutil` 側 |
| SIGTERM で処理中の要求を待つ（トレイの無い OS） | `cmd/tacpendium/serve.go` の `serveRound(ctx context.Context, in roundServe) error` → `runResident`（`tray.go`）。シグナルは `watchShutdownSignals`（`signal.go`）が quit を呼ぶ | トレイの無い OS では `tray.Run` が `ErrUnsupported` を返し、`<-done`（`Serve` が返った時点）で抜ける。`srv.Shutdown` の完了を待っていない。期待を改めるテストは `TestHTTPBinary_SIGTERMExitsNormally`（`http_binary_unix_test.go`） |

- IPv4 の先客は、Linux の CI ・コンテナでは再現しない（§1-4 の 2）。直したときの赤 → 緑は、Windows の手動確認か、`netutil` の単体で先客を作る形が要る。

### §4-5 レビュー低指摘の繰越（不採用 2 件）

| ID | 内容 | 不採用の理由 |
|---|---|---|
| 低-1 | 新しい 2 本のテストに build タグが無く、トレイの無い OS の行を期待値に入れている | 既存の `http_contract_test.go`（`M53-06` 段 A）も同じ前提に立つ。Windows で走らせる経路は build と vet だけである。段 0 のテストに手を入れると、「段 1 で段 0 を書き換えない」の確かめが濁る |
| 低-2 | 1 周目の `run` が途中で失敗すると止める手段が無い | 起きるのはテストが既に落ちたときだけで、`go test` の `-timeout` が歯止めになる。直すには prod に口を足すことになる |

### §4-6 停止規律の原稿

なし（往復上限に達していない。未解消の指摘は無い）。

## §5 参考（触れていない＝不変の証跡）

- 公開の名前と型: `cmd/tacpendium` は `package main`。公開名のメソッドを持つ `http_entry.go` ・`notify.go` ・`restart.go` ・`tray.go` ・`signal.go` は無改変。
- 範囲の外: `git diff 15d52a5 -- internal/ web/` の `+` ／ `-` の行から `//` の行を除くと 0 行。
- defer の走る順（シグナルの監視 → 捕捉 → 更新の確認 → 変更の監視 → DB）は前後で同じ（完了報告 §5.2）。
- 段 (ii): `make test-go-debug` EXIT=0（ok 73・基点と同数）／ `make test-web` 3818 passed ／ `make e2e` 500 passed ／ `make check-windows` EXIT=0。
- 新規ファイルは `+` だけ（`git diff --stat 15d52a5`）。

## §6 CHANGE 起票のたたき台

なし（振る舞い ・API ・スキーマを変えていない）。`SUPP-001` の構成の表（§1-5）を直すなら、自由改訂か CHANGE かは設計卓が決める。番号は起票時に registry で採番する。

## §7 教訓（retrospective 行き）

（親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映＝設計担当。）

1. **並び順のテストの網羅は「入れ替えの数」ではなく「隣どうしの組のうち、応答に効くもの」で数える。** 1 段を後ろへ動かす入れ替えは、隣どうしでないものも混ざる。「試した N 通りがすべて赤」を「すべての順を固めた」と読み替えると、followup を閉じる根拠が言い過ぎになる。⇒ 並びを固めるテストを書くときは、隣どうしの組を全数挙げ、見分けられない組を注記に名指す。
2. **環境変数の隔離に `t.Setenv(key, "")` を使うと、`os.LookupEnv` の ok を見る分岐の片側を一度も通らなくなる。** 本サブで、ポートの記録の経路が既存のテストから見えていなかったのはこれが原因である。⇒ 「未設定」を作るときは `t.Setenv` の後に `os.Unsetenv` する。
3. **分割で defer の登録を呼び手へ移したら、順の理由の注記も呼び手へ移す。** 注記が「登録しなくなった関数」に残ると、順を守る理由が読み手の前から消える。順の入れ替えをテストで検出できないときは、なおさらである。
