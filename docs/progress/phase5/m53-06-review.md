# M53-06 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M53-06-echo-v5-migration.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M53-06-review-checklist.md` v1.0.0 |
| ブランチ | `claude/clever-lovelace-a5esha`（着手基点 `9a674f6`） |
| 対象コミット | `31ad142`（notice の 500）／ `a5eccae`（段 A）／ `c058111`（段 B）／ `44fdf34`（NOTICE ・完了報告） |
| レビュー日 | 2026-10-24 |
| 担当 | 品質レビュー担当（コードは変更していない。作ったファイルは本書だけ） |

---

## 総評

段 A（Echo に依らない外形のテスト 8 本 ＋ E2E 1 本）を v4 のまま先に入れ、段 B（v5.4.2）でそれを書き換えずに緑にする、という指示書の骨格は守られている。`echoServer` は `StartConfig.Start` を `ctx` 付きで包み、`e.Start` を使わない。止め始めた時点で `Start` が返るので、Linux の SIGTERM で「すぐ終わる」という v4 の振る舞いも保たれている。レビュー担当が自分で確かめたこと: (1) 段 A のテストが v4（`a5eccae`）で緑。(2) 現 HEAD で `-race` 付きでも緑。(3) 405 ／ 404 ／ HEAD ／ `%2F` の応答が v4 と v5 の実バイナリで同じ。(4) バナーを出す、`Start` を終了処理の完了まで待たせる、の 2 つの壊し方で段 A が赤になる。
一方で、壊し方を 1 つ足したところ、**`GracefulTimeout` を外しても段 A のテストは全部緑のまま**だった。完了報告 §5.3 とテストの godoc は「v5 の既定 10 秒の差を捕まえる」と書いているが、実際には捕まえない（高-1）。もう 1 つ、**`http.Server.ErrorLog` の書式の差を「保てない差」と書いているが、`BeforeServeFunc` で v4 と同じ形にできる**（高-2）。開発者の判断を経ずに、ログの形が変わったことになる。このほか、`scripts/vuln-exclusions.tsv` の説明が v5 で事実でなくなったまま残っている（高-3）。開発者の手動確認（§7.1-4）も未実施であり、完了の前提を満たしていない（高-4）。

---

## 設計準拠性レビュー結果

| # | 項目（指示書 ／ チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1 | 段 A が v4 で緑の独立したコミットとして先に在る（§1.2-1 ・§4.1 ／ CL §1） | ◎ | `a5eccae` は `go.mod` が `echo/v4` のまま。レビュー担当が `git archive a5eccae` をスクラッチパッドへ展開し、`TestHTTPBinary\|TestHTTPContract` を回して EXIT=0・8 本 PASS を確かめた。新しい 2 ファイルは `+` だけである（`git diff --name-status 9a674f6` で `A`、`--numstat` で削除が多いのは `go.sum` だけ） |
| 2 | 段 A のテストが Echo に依らない（CL §1） | ○ | 2 ファイルとも Echo を import していない。ただし `TestHTTPContract_ServedServerHasTimeouts` は、本番コードの口 `httpServeHook` を通して値を受け取る。その口を呼ぶ場所が段 B で `main.go:665`（v4。`notifyHTTPServe(e.Server)`）から `http_entry.go:122`（`BeforeServeFunc` の中）へ移った（中-2）。B-2 の実効は、実バイナリのテスト `TestHTTPBinary_SlowHeaderIsCutAfterReadHeaderTimeout` が別に担保している |
| 3 | 段 B で段 A を書き換えていない（§2.3 ／ CL §2） | ◎ | `git diff a5eccae -- <段 A の 3 ファイル>` は 0 行（完了報告 §5.4。レビュー担当も確かめた） |
| 4 | `StartConfig` の結び方 ・`e.Start` を使わない（§4.2 ／ CL §2） | ○ | `Listener` ・`HideBanner` ・`HidePort` ・`GracefulTimeout` ・`OnShutdownError` ・`BeforeServeFunc` は完了報告 §2.1 と実装（`http_entry.go:108-126`）で一致する。`e.Start` は使っていない。v5.4.2 の `server.go:100-168` を読み、`StartConfig.start` がシグナルを捕まえないことを確かめた。アプリ内リストアの再起動の周回は、E2E `m42-03-backup-restore.spec.ts`（同じプロセス ・同じポート ・`bootId` が変わる）が全数 492 passed の中で通っている。ただし完了報告はこれを根拠として挙げていない（低-1） |
| 5 | 停止の振る舞い（5 秒 ・二重の停止なし ・SIGTERM）（§1.2-3 ／ CL §0.2-(3)） | △ | 振る舞いは保たれている。だが「停止の待ち時間を 10 秒にしない」は**テストで固まっていない**（高-1） |
| 6 | `UnwrapResponse` が取れないときの扱いを報告に書いた（§4.2 ／ CL §2） | ◎ | 完了報告 §2.3 に表がある。godoc（`logger.go:75-86` ・`bodylimit.go:70-78`）にも推測と明記してある |
| 7 | `NewHTTPError` のメッセージ無し 13 件 ・本番の経路の本文が今と同じ（§1.2-4 ・§9.4-2） | ◎ | 渡しているのは `http.StatusText(code)` である。v5 の `DefaultHTTPErrorHandler`（`echo.go:463-511`）は、`Message` が空なら同じ文字列を入れる。⇒ 本文は変わらない。実バイナリで v4 と v5 を突き合わせた（`POST /api/health` 405 ・`GET /api/no-such` 404 ・`DELETE /api/combos` 405 ・`HEAD` 404 ・`/api/combos/1%2F2` 400）。本文と状態はすべて一致した |
| 8 | notice の 500（§9.4-2 (b)） | ◎ | 開発者の決定 (b) どおり、`DES-002` §4.3 の形にした（`notice/handler.go:89-100`）。絶対パスが本文に出なくなった。画面が 500 の本文を読まないことも確かめてある（完了報告 §2.4） |
| 9 | 振る舞いを変えていない（タイムアウト ・停止 ・ログ ・エラーの形 ・IP）（§1.3 ・§7.1-2 ／ CL §6） | △ | ログの 1 点（`http.Server.ErrorLog`）が変わっている。報告はこれを「保てない」としているが、実際には保てる（高-2） |
| 10 | 破壊確認（§4.1 ・§4.3） | ○ | 段 A（停止の時間 ・タイムアウトの値）と段 B（`BeforeServeFunc` を外す）の出力が貼られている。§4.3 の「戻した後の `git status --short`」は、段 B の未コミットの変更が多かったため、`grep -c BREAK` で代えたと書いてある。指示書は `git status --short` を貼ることを求めており、厳密には形が違う（低-4） |
| 11 | `go mod tidy` の後の依存の変化 ・govulncheck（§1.2-5） | ○ | 外れた 5 モジュールと、`x/crypto` がビルドに入らないこと（`go list -deps` ・`go mod why -m`）は実測が貼られている。govulncheck はこの環境では回らなかった（403）。報告は未判定と明記し、開発者へ依頼している（高-4 に含める） |
| 12 | 段 (ii)（`rules-work-map.md` §2.2 ・§2.4） | ◎ | 触った面＝`cmd/` ・`internal/api/`（`debug` と `!debug` の両方）・`web/e2e/`。⇒ `make test-go-debug`（EXIT=0 ・FAIL 0）・`make test-go`（EXIT=0 ・0）・`make test-web`（EXIT=0 ・265／3549 passed）・`make e2e`（EXIT=0 ・492 passed ・✘ 0）・常設の検査 17 本（各 EXIT=0）が逐語で貼られている。報告を入力に取る 3 本は §10 で回し直す予定。spec を直した段 (i) の `pnpm typecheck:e2e` も EXIT=0 で記録されている（§5.2）。「緑」とだけ書いて出力が無いものは無い |
| 13 | `migrations/` ・`docs/design/` ・`followup-backlog.md` を変えていない（CL §3） | ◎ | `git diff --stat 9a674f6 -- web/ migrations/ docs/design docs/handover scripts/ .claude/` の結果は `web/e2e/m45-02-…spec.ts` の 8 行だけ。spec は §0 の開発者の決定（B-5 の置き場）にもとづく（低-3） |
| 14 | Plan の承認の引用（CL §3） | ○ | §9.4 の 2 点は回答が引用されている。Plan そのものはタイムアウトで抜けた。ただし製造 CLI の「Plan Mode タイムアウト対策」3 の条件（未決事項 0 件）を満たしたうえで続けたと明記してある。規則の範囲内である |
| 15 | 開発者の手動確認（§7.1-4 ／ CL §6） | × | 未実施（記入待ち）。高-4 |
| 16 | CHANGE の原稿 ・progress-log の索引 ・設計伝達レポート（§7.4） | 確認保留 | Phase D で作る予定のプレースホルダである（依頼の前提どおり）。本レビューでは評価しない。中-4 に、原稿へ入れてほしい記述を挙げた |

---

## 設計準拠性以外の指摘事項

1. **`echoServer` の契約に直接のテストが無い**（中-1）。`Start` ／ `Shutdown` の組み合わせは間接的にしか通っていない。間接の経路＝`runOnce` を回すテスト ・実バイナリ ・`TestReadHeaderTimeout_ClosesSlowRequest` の後片付け。直接見ていない組み合わせは 4 つ: (a) `Start` の前の `Shutdown`（待ち受けを閉じて nil）。(b) `Shutdown` の後の `Start`（`http.ErrServerClosed`）。(c) 呼び出し側の `ctx` が切れたときの戻り値（`context.DeadlineExceeded`）。(d) `OnShutdownError` の値が戻り値へ出ること。
2. **止め始めの時刻のずれ**（低-2）。v4 の `Serve` は、待ち受けを閉じてから `ErrServerClosed` を返していた。v5 の `echoServer.Start`（`http_entry.go:149-150`）は `ctx.Done()` を見た時点で返る。このため、待ち受けが閉じる前に返りうる（`gracefulShutdown` の goroutine がまだ `server.Shutdown` を呼んでいない瞬間がある）。再起動の周回は `listenForRestart` が取り直しを待つので、実害は無い。ただし godoc の「v4 の `http.Server.Serve` と同じ」（`http_entry.go:74-75`）は、厳密には成り立たない。同様に、`Start` の前の `Shutdown` が待ち受けを閉じる（`http_entry.go:161-166`）のは v4 に無かった動きである（v4 の `Server.Shutdown` は、追跡していない `e.Listener` を閉じない）。どちらも害は無い方向の差だが、godoc にも報告にも書かれていない。
3. **競合 ・goroutine の漏れ**（指摘なし）。読んだ範囲で問題は見つからなかった。`errCh` は容量 1 なので、送り手の goroutine は詰まらない。`served` は `StartConfig.start` の `wg.Wait()` の後で閉じるので、`OnShutdownError` が書く `shutdownErr` は `served` が閉じる前に確定する。`go test -race -count=1 -run 'TestHTTPContract|TestReadHeaderTimeout|TestRunOnce|TestRunResident|TestRestarter' ./cmd/tacpendium/` も EXIT=0 だった。呼び出し側の `ctx` が先に切れたとき、中の `server.Shutdown` は `GracefulTimeout`（5 秒）まで残る。ただし有限であり、漏れではない。
4. **列挙的な文字列のリテラル**（低-5）。`notice/handler.go:99` は `"internal_error"` をリテラルで書いている。既存の 10 か所（`preset` ・`user` ・`middleware/user.go` ・`combo/materialize_handler.go` 等）と同じ慣習であり、本サブが始めたものではない。ただ `AGENTS.md` §4（列挙的な文字列はパッケージの定数に）とは合っていない。
5. **v5.4.2 は公開から 1 日である**（低-6）。指示書 §2.1（最新の版）に従った結果であり、報告 §3-2 も明記している。サプライチェーンの観点では、受理の手番で「v5.4.x の最初の 1 週間に出る修正版を見る」程度の注記があるとよい。
6. **セキュリティ**（良い変更）。notice の 500 は、データディレクトリの絶対パスを本文に出さなくなった（`notice/handler.go:89-100` ・テスト `TestGetAndAck_ReadFailureUsesCommonErrorShape`）。`IPExtractor` は v5 の既定に頼らず、明示のまま残してある（`http_entry.go:178-187`）。
7. **v5 の移行の罠の確かめ**（指摘なし）。`API_CHANGES_V5.md` §6 の罠は、`echo.ErrNotFound` が `*HTTPError` でなくなり、型の表明が外れると 404 が 500 になる、というものである。本アプリには `*echo.HTTPError` の型の表明が 0 件だった（grep）。ほかに v4 と照らした点: `c.Cookie` の「無い」のエラー（v5 も `c.request.Cookie` で `http.ErrNoCookie`）・マルチパートの既定のメモリ（どちらも 32 MB）・`Group.Use` の副作用の注記（`auth/routes.go:28` ・`middleware/auth.go:49`。v5 の `group.go:31-50` でも `RouteNotFound` を足すので、注記は今も正しい）。

---

## 推奨修正（優先度別）

- 高（M53完了前に修正必須）:
  - **高-1 「停止の待ち時間を 10 秒にしない」がテストで固まっていない。それなのに、報告とテストの godoc は固めたと書いている**
    - 根拠: `cmd/tacpendium/http_contract_test.go:277-279`（「★Echo v5 の既定の待ち時間は 10 秒である(StartConfig.GracefulTimeout)」）・完了報告 §5.3 の B-3 の行（「v5 で効く差＝`GracefulTimeout` 既定 10 秒」）・`cmd/tacpendium/http_entry.go:113-114`。
    - 実測: レビュー担当がリポジトリをスクラッチパッドへ写し、`GracefulTimeout: shutdownTimeout,` の行だけを消して回した。`go test -count=1 -run 'TestHTTPContract_Quit|TestHTTPBinary_SIGTERM|TestRunOnce_SIGTERM' -v ./cmd/tacpendium/` → **EXIT=0（3 本とも PASS。`TestHTTPContract_QuitWaitsShutdownTimeoutForInFlightRequest` は 5.71s）**。
    - 理由: `quit` は 5 秒の `ctx` で `echoServer.Shutdown` を呼ぶ。`Shutdown` は `ctx.Done()` で返る（`http_entry.go:173-174`）。⇒ 中の `GracefulTimeout` が 10 秒でも、`quit` は 5 秒で返る。§4.1 の破壊確認（`shutdownTimeout` を 10 秒に）は、呼び出し側の `ctx` と `GracefulTimeout` を同時に動かしていた。そのため、この穴は見えなかった。
    - 直し方: (a) 完了報告 §5.3 の B-3 の行を、事実（呼び出し側の 5 秒が固める ・`GracefulTimeout` は固めていない）に直す。(b) 段 A ではないテストを `http_entry_test.go` へ足す。例＝`newEchoServer(...).startConfig().GracefulTimeout == shutdownTimeout`、または処理中の要求を握ったまま長い `ctx` で `Shutdown` を呼び、約 5 秒で返ることを見る。(c) 段 A のファイルの godoc を直すなら §2.3 の書き換えにあたる。「理由＝記述の誤り。振る舞いの差ではない」と 1 件として報告する。直さないなら、報告にその旨を書く。
    - 優先度の較正: 実装と食い違う記述が残っている状態であり、テストでは見つからない。
  - **高-2 `http.Server.ErrorLog` の書式の差を「保てない差」としているが、保てる。⇒ ログの形が、開発者の判断を経ずに変わっている**
    - 根拠: 完了報告 §2.5（「保てない差（1 件 ・テストで固めていない）」）と §3 の撤退条件の行（「1 は §2.5 の書式だけ」）。
    - v4: `echo/v4@v4.15.4/echo.go:400`（`e.StdLogger = stdLog.New(e.Logger.Output(), e.Logger.Prefix()+": ", 0)`）と `:796`（`s.ErrorLog = e.StdLogger`）。
    - v5: `echo/v5@v5.4.2/server.go:108-117`（`ErrorLog: slog.NewLogLogger(logger.Handler(), slog.LevelError)`）。
    - 理由: `BeforeServeFunc` は `*http.Server` を受け取る（`http_entry.go:120-124`）。⇒ そこで `hs.ErrorLog = log.New(os.Stdout, "echo: ", 0)` を入れれば、v4 と同じ行き先 ・同じ書式になる。指示書 §1.3 は「ログの形を変えない」、§9.3 撤退条件 1 は「保てないなら Plan で開発者が選ぶ」と定めている。実害は小さい（`net/http` の内部のエラーのときだけ出る ・配布物の `-H=windowsgui` には標準出力が無い）。ただ、「保てない」という事実でない前提が、設計伝達レポートと CHANGE の原稿へ写される。
    - 直し方: どちらかにする。(a) `BeforeServeFunc` で v4 の形を保つ（段 A を足すなら B-4 の実バイナリのテストへ）。(b) 報告の「保てない」を「保てるが、〜の理由で保たなかった」に直し、開発者の決定を得る。
  - **高-3 `scripts/vuln-exclusions.tsv` の `GO-2026-5932` の説明が、v5 で事実でなくなったまま残っている**
    - 根拠: `scripts/vuln-exclusions.tsv:20`（「x/crypto は echo/v4 → acme 経由の indirect」「Echo を使う限り依存グラフから外せない」）。
    - 事実: `go.mod` から `golang.org/x/crypto` が消えた（`git diff 9a674f6 -- go.mod`）。完了報告 §6 の `go mod why -m golang.org/x/crypto` は「main module does not need module golang.org/x/crypto」。この行は `scripts/app-build-supplychain-check.sh` と CI の `security-vuln.yml` が読む正本である。
    - 理由: 解除の条件（「Echo を外すとき」）は、文字どおりには成り立っていない。だが「Echo を使う限り外せない」は、もう偽である。製造が govulncheck の結果待ちで行を残す判断は妥当である。ただし説明の文は今の事実に直すべきである（例＝「M53-06 で x/crypto は依存グラフから外れた。govulncheck で消えたことを確かめ次第、本行を外す」）。行を外すかは設計卓 ・開発者が決める。説明の更新は `scripts/` の範囲であり、§2.2 の禁止に当たらない。
    - 優先度の較正: 失効した記述が、機械の読む正本に残っている。
  - **高-4 開発者の手動確認（§7.1-4）と govulncheck が未実施である（完了の前提。製造の不備ではない）**
    - 根拠: 完了報告 §8 の表（「1〜6 （記入待ち）」）・§6（govulncheck は `vuln.go.dev` が 403）。
    - チェックリスト §6 は「開発者の手動確認が無い」を重大とする。開発者が Windows の配布物で 1〜5 を確かめ、環境とともに §8 へ記入するまで、完了の承認はできない。
- 中（M54着手と並行可）:
  - **中-1 `echoServer` の `Start` ／ `Shutdown` の契約に、直接の単体テストが無い**
    - 根拠: `cmd/tacpendium/http_entry.go:128-176`。
    - 「設計準拠性以外の指摘事項」1 の (a)〜(d) を `http_entry_test.go` へ足すとよい（偽の `net.Listener` か `127.0.0.1:0` で足りる）。今は `runOnce` と実バイナリを通す間接の覆いしかない。v5 の次の版で `StartConfig.start` の手順が変わったとき、どこが壊れたかが見えにくい。
  - **中-2 段 A の B-2（プロセス内）の測り口 `notifyHTTPServe` の呼び出し位置が段 B で移った。報告はそれを開示していない**
    - 根拠: `a5eccae` の `cmd/tacpendium/main.go:664-665`（`notifyHTTPServe(e.Server)`）→ `c058111` で削除。`cmd/tacpendium/http_entry.go:120-123`（`BeforeServeFunc` の中へ）。完了報告 §5.4 は段 A の 3 ファイルの diff 0 だけを示す。
    - テストのファイルは書き換えていない。だが、テストが見る値を作る本番コードの口は動いた。§2.3 の趣旨（安全網を動かしていないこと）に照らすと、「測り口を移した ・移した理由（v5 には `e.Server` が無い）・移した後も実バイナリのテストが B-2 の実効を独立に見ている」を §5.4 か §5.5 に 1 行書くべきである。
  - **中-3 完了報告 §2.1 の「v4 と同じ手順」に、差が 2 つ書かれていない**
    - 「設計準拠性以外の指摘事項」2 の 2 点。根拠: `cmd/tacpendium/http_entry.go:73-77` ・`:149-150` ・`:161-166`。
    - 害は無いが、設計伝達レポート §1（停止の結び方）へ写すなら、差として 1 行ずつ書く。
  - **中-4 CHANGE の原稿（Phase D）に、v5 で失効した設計書の 1 文を明示して入れる**
    - 根拠: `docs/design/02-architecture.md:1705`（「Echo の `Start` はサーバのタイムアウトを上書きしない（実際の待ち受けのテストで固定した）」は v4 の事実である。v5 では `StartConfig` が `http.Server` をその場で作る）・`docs/design/supp-001-detailed-design.md:1960`（`echo/v4`）。
    - 完了報告「■ 併せて更新が要るもの」は `DES-002` §10.2 と SUPP-001 を挙げている。ただ、§10.2 のどの文が失効したかまでは書いていない。設計卓が見落とさないよう、原稿に旧文 → 新文の形で書く。
- 低（将来対応）:
  - **低-1 アプリ内リストアの再起動の周回の根拠に、E2E `m42-03` を挙げていない**
    - 根拠: 完了報告 §2.2 は推論だけである。`web/e2e/m42-03-backup-restore.spec.ts:8-10 ・:67`（同じプロセス ・同じポートで再起動し、`bootId` が変わる）が、v5 の E2E 全数（492 passed）の中で通っている。これを §2.2 の根拠として 1 行足すとよい。
  - **低-2 止め始めに `Start` が返る時刻が、待ち受けを閉じる前になりうる**
    - 中-3 の 1 点目。`listenForRestart`（`cmd/tacpendium/restart.go:136-148`）が待って取り直すので実害は無い。記録だけでよい。
  - **低-3 完了報告 §1.2 の「変えていないもの」は `web/src/` と書いているが、指示書 §2.2 は `web/` である**
    - `web/e2e/m45-02-production-static-serving.spec.ts`（+8 行）は §0 の開発者の決定（B-5 の置き場）にもとづく例外である。その旨を §1.2 に明記する。
  - **低-4 §4.3 の「戻した後の `git status --short`」が貼られていない**
    - 根拠: 完了報告 §4.2 の末尾。指示書 §4.3 は `git status --short` を貼ることを求めている。報告は `grep -c BREAK` → 0 と、コミット `c058111` に `BeforeServeFunc` があることで代えている。中身は足りているが、指示書の形と違う。
  - **低-5 `"internal_error"` のリテラル**
    - 根拠: `internal/api/notice/handler.go:99`。既存の慣習に倣ったものであり、本サブで直す必要は無い。`model` に定数を置いて一括で置き換える候補として、設計伝達レポート §4 に挙げてもよい。
  - **低-6 v5.4.2 は公開から 1 日である**
    - 根拠: 完了報告 §3-2。受理の手番で、修正版の有無を 1 度見る注記を付けるとよい。

---

## 良かった点

- **着手前の実測で、v4 の今の振る舞いを掘り当てた**（完了報告 §3.1）。トレイの無い OS は、SIGTERM で処理中の要求を待たずに終わる（2.46 ms）。初版のテストが v4 で赤になったのを見て、期待を直さずに今の振る舞いを固めた。さらに、v5 の `StartConfig.Start` が終了処理を待つ差を見抜き、`echoServer.Start` が止め始めた時点で返る形にした。レビュー担当が「`Start` を終了処理の完了まで待たせる」に壊したところ、`TestHTTPBinary_SIGTERMExitsNormally` は「SIGTERM から終了まで 5.003462976s」で赤になった。安全網として実際に効いている。
- **B-4 のテストも実際に効く**。`HideBanner` ・`HidePort` を false にすると、v5 の JSON のバナー行で `TestHTTPBinary_NoEchoBannerOnStdout` が赤になった（レビュー担当の確かめ）。
- **notice の 500 を v4 のまま独立のコミットで先に変えた**。段 A は新しい形を固め、段 B で段 A を書き換えずに済む順序にした。設計の判断（§9.4-2）と移行が混ざらない。
- **`IPExtractor` を v5 の既定に頼らず明示のまま残した**（`http_entry.go:180-186` の注記）。版で既定が変わっても振る舞いが動かない。
- **段 (ii) の記録が丁寧である**。全数を EXIT= と件数つきで貼った。`!debug` のファイルを触ったので `make test-go` も別に回した。新規ファイルの deletions が 0 であることも示した（`E-225`）。
- **依存の変化の記録**（外れた 5 モジュール ・`x/crypto` が `go list -deps` の両方のタグ構成で 0 行）が実測で示されている。`NOTICE` の Echo の行を `LICENSE` を読んだうえで直した。

---

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー担当が回したもの（作業ツリーは変えていない。一時ファイルはすべてスクラッチパッドの中）:
  - 現 HEAD: `go vet ./cmd/... ./internal/api/...` → EXIT=0 ／ `go test -count=1 -run 'TestHTTPBinary|TestHTTPContract|TestReadHeaderTimeout|TestApplyServerTimeouts|TestRunOnce|TestRunResident' ./cmd/tacpendium/` → EXIT=0 ／ 同じ範囲（`TestRestarter` を足す）の `-race` → EXIT=0。
  - 段 A の時点（`git archive a5eccae` を展開）: `TestHTTPBinary|TestHTTPContract` → EXIT=0（8 本 PASS）。
  - 壊したコピーで回したもの: `GracefulTimeout` を外す → EXIT=0（高-1）。`Start` を終了処理の完了まで待たせる → EXIT=1（SIGTERM のテストが赤）。バナーを出す → EXIT=1（B-4 が赤）。
  - v4 ・v5 の実バイナリ（タグなし）の 405 ／ 404 ／ HEAD ／ `%2F` の応答の突き合わせ → 一致。
  - レビューの後の `git status --short` → 出力なし（本書を作る前）。
- Windows の配布物（トレイの「終了」・`-H=windowsgui`）は、この環境では確かめられない。
- 完了報告の §9 ・§10 ・「併せて更新が要るもの」の実施状況、`progress-log.md` の索引行、設計伝達レポートは Phase C ／ D で埋める予定のため、評価していない。
- 不明: 段 (ii) の E2E の全数は `c058111` ＋ `NOTICE` の時点の値である。`44fdf34` は文書だけなので結果に影響しないと判断したが、レビュー担当は E2E の全数を回し直していない。

---

## 取り込み結果（自動トリアージ）

製造担当（`/ipf M53-06` Phase C）が 2026-10-24 に判定した。取り込みのコミット＝`2011279`。集計＝**高 4 ／ 中 4 ／ 低 6 ＝全 14 件。採用 13 ／ 不採用 1。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。**

| ID | 採否 | 理由 ・したこと |
|---|---|---|
| 高-1 | **採用** | 指摘どおり、`GracefulTimeout` を外しても段 A は緑だった。(b) `http_entry_test.go` に `TestEchoServer_GracefulTimeoutBoundsShutdown` を足した（呼び出し側の ctx を 30 秒にしても約 5 秒で打ち切り、`context.DeadlineExceeded` を返す）。破壊確認＝`GracefulTimeout` を外すと「10.000506219s」で赤。(c) 段 A のファイルの godoc（`http_contract_test.go` の quit のテストの 3 行）を事実へ直した。★§2.3 の書き換えに当たる。理由＝記述の誤りであり、振る舞いの差ではない（テストの本体は 1 行も変えていない）。(a) 完了報告 §5.3 の B-3 の行を直した |
| 高-2 | **採用**（(a) 保つ） | 指摘どおり保てる。`BeforeServeFunc` で `hs.ErrorLog = log.New(os.Stdout, "echo: ", 0)` を入れ、v4 の `e.StdLogger`（`echo/v4@v4.15.4/echo.go:400`。`gommon` の `log.New("echo")` の出力＝標準出力）と同じ行き先 ・書式にした。`TestEchoServer_ErrorLogKeepsV4Format` で固定（破壊確認＝その行を外すと赤）。完了報告 §2.5 の「保てない差」を撤回した |
| 高-3 | **採用** | `scripts/vuln-exclusions.tsv` の `GO-2026-5932` の 3 列目（dependency）・5 列目（reason）・6 列目（revisit）を v5 の事実へ直した。1 列目（id）・2 列目（ecosystem）は変えていない（判定は変わらない）。行を外すかは設計卓 ・開発者（govulncheck の結果待ち） |
| 高-4 | **採用**（製造の範囲＝依頼の明記） | コードで直す指摘ではない。開発者の手動確認（§7.1-4）と govulncheck は、本環境では行えない（Windows の配布物を動かせない ・`vuln.go.dev` が 403）。完了報告 §8 に手順と記入欄を置き、設計伝達レポート §4 で依頼する。★完了の承認はその記入の後である（指摘のとおり） |
| 中-1 | **採用** | `TestEchoServer_ShutdownReturnsCallerCtxError`（(c)）・`TestEchoServer_ShutdownBeforeStart`（(a) ・(b)）・`TestEchoServer_GracefulTimeoutBoundsShutdown`（(d)＝`OnShutdownError` の値が戻り値へ出る）を足した。`-race` で緑 |
| 中-2 | **採用** | 完了報告 §5.4 に、測り口 `notifyHTTPServe` の呼び出し位置が段 B で `main.go` → `BeforeServeFunc` の中へ移ったこと ・理由 ・実バイナリのテストが B-2 の実効を独立に見ていることを書いた |
| 中-3 | **採用** | `echoServer` の godoc の「v4 と同じ」を「v4 に倣う」に改め、差 2 点を書き足した（`http_entry.go`）。完了報告 §2.1 にも書いた |
| 中-4 | **採用** | 設計伝達レポート §6 の CHANGE 原稿に、`DES-002` §10.2 の失効した 1 文と `SUPP-001` の `echo/v4` を、旧文 → 新文の形で入れる（Phase D） |
| 低-1 | **採用** | 完了報告 §2.2 に E2E `m42-03-backup-restore.spec.ts` を根拠として足した |
| 低-2 | **採用** | 中-3 で godoc ・報告に書いた |
| 低-3 | **採用** | 完了報告 §1.2 に `web/e2e/` の例外（§0 の開発者の決定）を明記した |
| 低-4 | **採用**（記録） | 当時の `git status --short` の出力は取っていなかった。後から作ると観測ではなく再現になるため、完了報告 §4.2 に「取っていない」と書き、代わりに確かめたもの（`grep -c BREAK` ・コミットの中身）を残した。★本取り込みの破壊確認では `git status --short` を貼った |
| 低-5 | **不採用** | 既存の 10 か所と同じ慣習であり、本サブで 1 か所だけ定数にすると不揃いになる。一括の置き換えの候補として設計伝達レポート §4 に挙げる |
| 低-6 | **採用**（記録） | 設計伝達レポート §4 に「v5.4.x の修正版の有無を受理の手番で見る」を書く |

★取り込み後の段 (ii) は完了報告 §5.1 を差し替えた（取り込みでソースを変えたため）。
