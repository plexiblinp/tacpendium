# M53-02 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M53-02-http-entry-hardening.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M53-02-review-checklist.md` v1.0.0 |
| 対象差分 | `git diff fb31d38`（HEAD＝`12ffb82`） |
| 完了報告 | `docs/progress/M53-02-completion-report.md`（§9・「実施の状態」は Phase C/D のプレースホルダのため対象外） |
| レビュー日 | 2026-10-16 |

## 総評

最重要ゲート 4 点（許可外 Host が処理されない ・既定が `D-1129` どおり狭い ・開発／E2E／LAN の経路を壊していない ・タイムアウトが最長の要求を切らない）は、コード上ですべて満たしている。`e.Use` は Echo の `ServeHTTP` で NotFound を含む全経路に掛かり（Echo v4 `echo.go:673-676` で確認）、静的配信も `e.GET("/*")` の 1 本で Echo の外を通る経路は無い。Host のパースは IPv6 ・ポート ・大文字 ・空 ・制御文字 ・末尾ドット ・括弧の IPv4 まで丁寧に拒んでおり、ワイルドカードは `"." + suffix` の後方一致と長さ条件で過剰一致を防いでいる。
一方、**既存コメントに旧い記述が残っている**（`cross_origin.go` の「守れないもの＝DNS rebinding」）。また、**段 (ii) の常設の検査（完了報告 §6）が空**で、**開発者の手動確認 (a)〜(c) が未実施**である。これらは完了承認の前に埋める必要がある。

## 設計準拠性レビュー結果

### チェックリスト §1 許可リスト

| 項目 | 評価 | 所見 |
|---|---|---|
| 判定がすべての要求に掛かるか | ◎ | `main.go:470` で `e.Use(mw.HostAllowlist(...))`。Echo v4.15.4 の `ServeHTTP` は Find の後に `applyMiddleware(h, e.middleware...)` を掛けるため、404 ・405 ・SPA の戻し（`internal/api/static/handler.go:41` の `e.GET("/*")`）・`/api/health` ・OPTIONS のすべてで判定が走る。CORS より前に置いたので、プリフライトも 204 にならず 403 になる。`e.Pre` ・別の `http.Server` ・`pprof` は無い（grep で確認）。`TestHostAllowlist_RejectsEveryRoute` と E2E で固定済み |
| 既定が `localhost` ・`127.0.0.1` ・`[::1]` ＋ lan の LAN IP だけか | ◎ | `http_entry.go:56` の `defaultAllowedHosts` は 3 つだけ。lan のときだけ `ListPrivateIPv4()` の全部を足す（§0 の開発者決定と一致）。`TestBuildAllowedHosts_LocalIsNarrow` は local で IP の取得そのものが呼ばれないことまで固定している |
| ポート ・大文字小文字 | ◎ | ポートは形（1〜5 桁の数字）だけを見て、値は比べない。`strings.ToLower` の後に照合する。IP は `net.IP.String()` の正規形で比べる（`[0:0:0:0:0:0:0:1]` も通る） |
| 設定の名前 ・先頭のワイルドカード（§9.4-1 (a)） | ◎ | `[server] allowed_hosts` だけで、切るスイッチは無い（Plan の決定どおり）。`*.` ＋ 2 ラベル以上だけを受ける。`*.com` ・途中の `*` ・スキーム ・ポート ・パスは起動を止める |
| ワイルドカードの過剰一致 | ○ | `evilapp.github.dev.attacker.com` ・`evilapp.github.dev` ・`app.github.dev` 自身は当たらない（テストで固定）。IP にはワイルドカードを当てない。軽い穴として、数字だけの後ろ側（`*.1.1.1`）や公開サフィックス（`*.co.jp`）は設定で書けてしまう（低-2） |
| 拒否の応答 ・ログ（§3.3-4） | ○ | 403 ＋ 既存の `APIError` の形 ＋ `host_not_allowed`。ログは `strconv.Quote` ＋ 256 文字で切る ＋ `hint` ＋ `config` パスの 1 行。Go の `net/http` は非 ASCII と制御文字を含む Host を 400 で先に落とすため、ログの整形は多重の防御として働く。文言には LAN の利用者を誤誘導する箇所がある（低-3）。拒否ログに `request_id` が無い（低-4） |

### チェックリスト §2 ヘッダ ・タイムアウト

| 項目 | 評価 | 所見 |
|---|---|---|
| `nosniff` ・クリックジャッキング対策（§9.4-3 (c)） | ◎ | `X-Frame-Options: DENY` ＋ 強制の `Content-Security-Policy: frame-ancestors 'none'` の 1 指令だけ。Plan の決定どおり。`web/src` に `iframe` ・`srcdoc` ・`window.open` は 0 件で、壊すものは無い |
| CSP Report-Only（§9.4-2 (a)） | ◎ | `default-src 'self'` を基本に、`style-src 'unsafe-inline'` ・`img/connect-src data: blob:` ・`font-src data:` を実査の理由つきで足している。`script-src` は `'self'` だけ（テストで緩めないことを固定）。`index.html` のスクリプトはモジュール 1 本、外部 CDN ・Worker ・`eval` も無いことを確認した。Report-Only なので実アプリは壊れない。不足として明らかなものは見当たらない |
| API と静的ファイルの両方に付くか | ◎ | 先頭の `e.Use` で `next` の前に `Set` する。`TestSecurityHeaders_OnEveryResponse`（API ・index ・SPA ・asset ・404 ・403）と E2E で固定済み |
| タイムアウトの値と根拠 | ◎ | `ReadHeaderTimeout` 5 秒 ／ `ReadTimeout` 10 分 ／ `WriteTimeout` 10 分 ／ `IdleTimeout` 2 分。最長の実測は取込 1000 行の 2.53 秒で、取込は `DefaultMaxRows=1000` で頭打ちになる（`csvcore/rules.go:10`）。書き出しは zip をメモリで組み、バックアップは `VACUUM INTO` ＋ `integrity_check` で、どちらもコメントの記述と実装が一致する。SSE ・WebSocket ・長いポーリングは無い。Echo の `Start` → `configureServer` はタイムアウトを上書きしない（ソースで確認） |
| `ReadHeaderTimeout` のテスト | ◎ | `TestReadHeaderTimeout_ClosesSlowRequest` は実際の待ち受けで確かめる。`-race` でも緑（本レビューで実行） |

### チェックリスト §3 経路 ・テスト ・破壊確認

| 項目 | 評価 | 所見 |
|---|---|---|
| 経路 (1)〜(5) の Host の実測 | ○ | (1) は `nc` で生の要求を読んだ実測があり、(2) と (5) は E2E 全数の緑（470 passed）で示している。(3) と (4) は手動確認の待ち。§2.3 の例外は使っておらず、許可リストを広げてもいない。`preview.sh` に `*.app.github.dev` を足したのは開発環境の設定であり、既定ではない（N-2 のとおり）。lan で VPN ・CGNAT ・グローバル IP から開く経路は既知の影響に載っていない（中-2） |
| §5 の表のテスト | ◎ | 既定の 3 つ ・LAN IP ・設定の名前 ・ワイルドカード ・ポートつき ・大文字 ・許可外 ・空の Host ・ヘッダ 2 面 ・タイムアウト 2 本がそろっている |
| §4.4 の破壊確認 ＋ 戻した後の `git status --short` | ◎ | Go（4 本が FAIL）と E2E（2 failed）の両方で裏返しを示し、戻した後の `git status --short` も貼ってある |
| 開発者の手動確認 (a)〜(d) | × | 4 項目とも「未確認（開発者の確認待ち）」。チェックリスト §6 は「開発者の手動確認が無い」を重大としている（高-3）。(d) は Codespaces を使わないなら「未確認」でよい |

### チェックリスト §4 全数 ・ドキュメント ・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 段 (ii) の全数（`E-125`） | △ | Go（debug）`EXIT=0` ・ok 71 ・FAIL 0 ／ `make test-go` `EXIT=0` ／ Vitest `EXIT=0` 3367 passed ／ E2E `EXIT=0` 470 passed。件数は基準値 ＋ 3 で整合する。ただし段 (ii) の「常設の検査」（`check-artifact-integrity.sh` を 1 本目とする全数）と §7.3（`go vet` ・`check-code-doc-refs.sh`）の出力が §6 に無い（高-4）。E2E spec を足したときの `pnpm typecheck:e2e` も記録が無い（中-1） |
| 新規依存 ・認証 ・スキーマ ・`docs/design/` ・`followup-backlog.md` を変えていないか | ◎ | `git diff --stat fb31d38` の 18 ファイルに、これらは含まれない。deletions は 0（`E-225` の観点でも、新規 9 ファイルはすべて `+` だけ） |
| 設計伝達レポート §6 の CHANGE 原稿 ・§4 のリリースノート原稿 | － | 未作成（`docs/handover/design-reports/` に M53-02 のものは無い）。Phase D で作る予定と読み、本レビューでは判定を保留する。作るときは中-2・中-3 の内容を反映すること |
| Plan の承認の引用 ・`progress-log.md` の索引行 | ○ ／ － | §0 に §9.4-1〜3 と LAN IP の決定が逐語で引用されている。`progress-log.md` の M53-02 行はまだ無い（Phase D の予定と読み、判定を保留する） |

## 設計準拠性以外の指摘事項

- **コーディング規約（`AGENTS.md` §4）**: エラーの wrap ・公開 API の godoc ・定数化（ヘッダ名と値 ・上限値 ・`allowedHostWildcardPrefix`）・列挙の同期（`ErrorCodeHostNotAllowed` ↔ `API_ERROR_CODE_HOST_NOT_ALLOWED`）はすべて守られている。`check-enum-sync.sh` ・`check-import-order.sh` ・`check-code-doc-refs.sh` ・`check-artifact-integrity.sh` ・`go vet ./...` は本レビューで回し、いずれも EXIT=0 だった（完了報告への記載は高-4）。
- **ライブラリ選択**: `echo/v4/middleware` が `golang.org/x/time` を引き込むことを避け、自前で書いた。go.mod ・go.sum に `x/time` が無いことを確認しており、判断は妥当である。
- **セキュリティ**: Host の判定は `req.Host` を見る。絶対形の要求行（`GET http://x/`）では Go が `req.Host` を URL のホストで上書きするため、判定対象と実際に使われる値が一致する。`::ffff:127.0.0.1` のような IPv4 射影は括弧つきでは拒み、括弧なしの設定値は IPv4 へ正規化する。どちらも一貫している。
- **config の Save ・omitempty**: `toml:"allowed_hosts,omitempty"` で、書いていない利用者の config.toml へ空の行を足さない（テストで固定）。`PersistPort` と `configForPersistence` はディスクまたは実行時の構造体をそのまま再エンコードするので、`AllowedHosts` は落ちない。`service/config` の浅いコピー（`next := *s.cfg`）がスライスを共有することは godoc に書かれており、どちらも書き換えないため問題ない。ただし、全再エンコードであることから、**起動中に手で書いた `allowed_hosts` は、再起動の前に画面から設定を保存すると消える**（中-3）。

## 推奨修正（優先度別）

- 高（M53完了前に修正必須）:
  - **高-1** `internal/api/middleware/cross_origin.go:31`（ほか `:26-28`）— **失効した記述**。L31 の「★守れないもの: Origin も Sec-Fetch-Site も送らない古いブラウザ ／ DNS rebinding」が旧のまま残っている。M53-02 で DNS rebinding は前段の `HostAllowlist` が守るようになった。新しい `host_allowlist.go:44` はこの行を「cross_origin.go の『守れないもの』」として引いているが、後任が L31 だけを読むと「DNS rebinding は未対策」と受け取る。L26-28 の「通るもの: … LAN の IP で開いた画面」も、local モードでは前段で 403 になるため、無条件には成り立たなくなった。根拠: 本レビューの較正規則（失効記述は高）、ユーザー指定の例示。修正案: L31 を「★本ミドルウェア単体では守れないもの: … ／ DNS rebinding（→ 前段の HostAllowlist が Host を許可リストで見て拒む＝M53-02）」に改める。L26-28 には「（いずれも前段の HostAllowlist を通った要求に限る）」を添える。
  - **高-2** `cmd/tacpendium/main.go:482` — **失効した記述**（M53-02 以前の `a4143df` からある）。「★password_enabled = false のときは素通しであり、既存 3 本の構成・順序は不変。」は M22-01 時点（RequestID ・Logger ・CORS）の記述である。M42-06 で CrossOrigin が、M53-02 で SecurityHeaders と HostAllowlist が足され、Auth の前は 6 本になった。M53-02 はこのコメントの 12 行上に 2 本を足しており、直す好機であった。修正案: 「★password_enabled = false のときは素通しであり、前段（SecurityHeaders 〜 CrossOrigin）の構成 ・順序に影響しない」のように、本数を書かない形へ改める。
  - **高-3** `docs/progress/M53-02-completion-report.md` §7 — 開発者の手動確認 (a)〜(c) が未実施である。チェックリスト §6 は「開発者の手動確認が無い」を重大とし、指示書 §7.1-4 は DoD に入れている。とくに (b) の LAN モードでスマホから開く経路は、`ListPrivateIPv4` の IF 除外（仮想 IF）に当たると拒否に変わるため、実機でしか確かめられない。修正案: 開発者が (a)〜(c) を実施し、結果を §7 へ記入する。(d) は Codespaces を使わないなら「未確認」のままでよい。
  - **高-4** `docs/progress/M53-02-completion-report.md` §6 — 段 (ii) の「常設の検査」と §7.3 の品質チェック（`go vet ./...` ・`check-code-doc-refs.sh`）の出力が無い。`rules-work-map.md` §2.2 は段 (ii) の常設の検査を「常に」回すと定め、§2.4 は「出力が無いものは確かめていないもの」と扱う。参考までに、本レビューで `check-artifact-integrity.sh` ・`check-code-doc-refs.sh` ・`check-enum-sync.sh` ・`check-import-order.sh` ・`check-md-emphasis.sh <完了報告>` ・`go vet ./...` を回し、すべて EXIT=0 だった。修正案: `rules-machine-checks.md` の全数（リリース系 5 本を除く）を `check-artifact-integrity.sh` を 1 本目に回し、コマンドごとの `EXIT=` と結果行を §6 へ貼る。完了報告を入力に取る検査（`check-progress-log-index.sh` 等）は、progress-log への追記の後にもう一度回す。

- 中（M54着手と並行可）:
  - **中-1** `docs/progress/M53-02-completion-report.md` §5.2 — E2E spec を足したのに、`cd web && pnpm typecheck:e2e` の記録が無い。`rules-work-map.md` §1.1 の「E2E spec を足す・直す」の行は、段 (i) にこれを求めている（E2E が緑でも型は確かめていない＝`M45-02`）。本レビューで回したところ EXIT=0 だった。修正案: 出力を §5.2 に貼る。
  - **中-2** `docs/progress/M53-02-completion-report.md` §8 ／ 設計伝達レポートの原稿 — lan モードの既知の影響が足りない。許可されるのは `ListPrivateIPv4()` の結果だけである（`IsVirtualInterface` の IF を除いた、私設 IPv4 だけ）。⇒ **Tailscale 等の VPN（CGNAT 100.64/10。IF も仮想として除かれる）・グローバル IPv4 ・リンクローカル 169.254/16 で開いていた利用者は、今後 403 になる**。§8 は mDNS 名 ・別名 ・ポート転送 ・IPv6 だけを挙げている。修正案: §8 と、設計伝達レポート §4 のリリースノート原稿 ・§6 の CHANGE 原稿に「VPN の IP ・グローバル IP で開くときも `allowed_hosts` に書く」を足す。dist-readme【4】の例示にも「VPN（Tailscale 等）の IP」を加えるとよい。
  - **中-3** `docs/usermanual/dist-readme.txt:212-224`（生成物 `README.txt` も同じ）— 【4】は「config.toml の [server] セクションへ次のように書いて、アプリを再起動してください」とだけ書いている。`config.Save` は全再エンコードなので、**起動中に手で書いた `allowed_hosts` は、再起動の前に画面から設定を保存すると、メモリ上の旧い値で上書きされて消える**。同じ README の「方法 B」は「一度起動して終了し、…開きます」と終了を先に書いており、【4】と食い違う。修正案: 【4】を「アプリを終了してから config.toml を開き、[server] へ次のように書いて、もう一度起動してください」に改め、`check-dist-readme.sh --write` で `README.txt` を作り直す。

- 低（将来対応）:
  - **低-1** `docs/progress/M53-02-completion-report.md:291` — §5.3 は `TestHostAllowlist_Rejected` を「17 件」とするが、`host_allowlist_test.go:87-104` のケースは 16 件である（§4.1 の「サブテストの FAIL は 17 件」は Rejected 16 ＋ SecurityHeaders の 403 の 1 件で、こちらは整合する）。修正案: §5.3 を 16 件に直す。
  - **低-2** `internal/config/allowed_hosts.go:28-29,38` — godoc は「IP へのワイルドカード」を拒むとするが、拒むのは後ろ側全体が IP として解釈できるもの（`*.192.168.1.1`）だけである。`*.1.1.1` ・`*.0.1` は受け付ける（照合側 `hostAllowed` が IP の Host にワイルドカードを当てないため、実害は無い）。また `*.co.jp` のような公開サフィックスのワイルドカードは書けてしまい、許可が利用者の想定より広がる。修正案: 後ろ側の最後のラベルが数字だけなら拒む。広いワイルドカードには起動時に WARN を出すかを検討する（公開サフィックスの一覧を持つと依存が増えるため、最後のラベルが 2〜3 文字の ccTLD 型なら警告する程度の簡易版を推奨）。
  - **低-3** `internal/api/middleware/host_allowlist.go:17-19` — 拒否の本文は「localhost か 127.0.0.1 で開いてください」と案内する。しかし lan でスマホから開いた利用者（起動後に PC の IP が変わった ・VPN の IP で開いた）には localhost が使えない。また、ブラウザの遷移ではこの JSON がそのまま画面に出る。修正案: 「PC で開くときは localhost か 127.0.0.1、スマホから開くときはアプリが起動時に表示した LAN の URL で開いてください。…」のように 2 つの場面を分ける（文言のため持ち越し可＝チェックリスト §7）。
  - **低-4** `internal/api/middleware/host_allowlist.go:70-74` — 拒否ログ `http.host_rejected` に `request_id` が無い。RequestID は前段で付いているので、アクセスログ `http.request` の行と突き合わせられるよう `slog.String("request_id", RequestIDFromContext(c))` を足すとよい。

## 良かった点

- **全経路の証明が二重である**: Go のテストでハンドラの呼ばれた回数を数え（「処理されない」を直接見る）、E2E では embed のサーバへ直結した。vite preview を通すと Vite 自身の `allowedHosts` が先に 403 を返し、Go の判定を証明できないことに気づいて避けている。
- **破壊確認が Go と E2E の両方で裏返っている**。Playwright の `Host` の上書きが実際に送られていることも、破壊確認で同時に示している。
- **Echo の内部挙動をソースで確かめた**（`configureServer` がタイムアウトを上書きしない）うえで、実際の待ち受けのテストで固定した。`ReadHeaderTimeout` の実地（5.0 秒で切断）もある。
- **既定の狭さをテストで固定した**: local では LAN IP の取得そのものを呼ばせない（`t.Fatal`）。`D-1129` の決定が後退すると赤になる。
- **新規依存を避けた理由を具体的に書いた**（`echo/v4/middleware` → `golang.org/x/time`）。
- **CSP の各許可に、実査で見つけた理由を 1 行ずつ付けた**。次の手番（強制化）の材料としてそのまま使える。
- **Host の値をログに載せる前に、引用と切り詰めをかけた**。改行で行が割れないことをテストで固定している。
- **`omitempty` で既存利用者の config.toml を汚さない配慮**をし、テストで固定した。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 本レビューで実行したもの（読み取り・実行のみ）: `go test -count=1 ./internal/api/middleware/ ./internal/config/ ./cmd/tacpendium/`（3 パッケージ ok）・同じテストの `-race`（ok）・`go vet ./...`（EXIT=0）・`check-artifact-integrity.sh` ・`check-code-doc-refs.sh` ・`check-enum-sync.sh` ・`check-import-order.sh` ・`check-md-emphasis.sh <完了報告>`（すべて EXIT=0）・`pnpm typecheck:e2e`（EXIT=0）。Go 全数 ・Vitest 全数 ・E2E 全数は回していない（完了報告の記録による）。
- 不明: Codespaces の転送が Go に渡す `Host` の値（`*.app.github.dev` のまま届くか）は、この環境では判断できない。`preview.sh` の設定が効くかは、開発者の手動確認 (d) に依る。
- 不明: Plan で開発者へ示した拒否の応答（§3.3-4）の文面そのものは、完了報告に引用が無く判断できない。完了報告 §3 #4 は「§2.1 の 403 ＋ JSON とログ」とだけ書いている。

---

## 取り込み結果（自動トリアージ）

製造（`/ipf M53-02` の Phase C）が 2026-10-16 に自動でトリアージした。取り込みのコミットは `0b92f05`（コード ・報告）と、その後の dist-readme ・報告の追記（同日）。

| ID | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 | 採用 | `cross_origin.go` の godoc を直した。「本ミドルウェア単独で守れないもの」と改め、DNS rebinding は前段の HostAllowlist が守ると書いた。「LAN の IP で開いた画面」が通るのは lan のときか `allowed_hosts` に書いたときだけ、とも書いた |
| 高-2 | 採用 | `main.go` の「既存 3 本の構成・順序は不変」を、前段 6 本を名前で並べる形に直した |
| 高-3 | 採用（開発者の手番） | 手動確認 (a)〜(d) は実機が要り、製造には実施できない。完了報告 §7 を「開発者の確認待ち」とし、チャットで開発者へ依頼した。**完了承認は手動確認の後**。不採用ではない（握り潰していない）。**2026-10-17 追記: 開発者が (a)〜(d) を実施し、すべて合格した。解消** |
| 高-4 | 採用 | 段 (ii) の常設の検査の全数（リリース系 5 本を除く）・`go vet ./...` ・`check-code-doc-refs.sh` を、progress-log への追記の後に回し、EXIT を完了報告 §6 に貼る（結果は完了報告 §6 が正本） |
| 中-1 | 採用 | `pnpm typecheck:e2e` → EXIT=0 を完了報告 §5.3 に書いた |
| 中-2 | 採用 | 完了報告 §8 に、lan で私設 IPv4 以外（VPN ・CGNAT ・グローバル IP ・IPv6 のリンクローカル）は 403 になることを足した。dist-readme【4】の例に「VPN(Tailscale 等)の IP」を足した。設計伝達レポートのリリースノート原稿 ・CHANGE 原稿にも書いた |
| 中-3 | 採用 | dist-readme【4】と `config.toml.example` を「アプリを終了してから書き、起動し直す」に改めた（起動中に書くと、画面の設定の保存で消えうる旨も書いた）。`README.txt` は `check-dist-readme.sh --write` で作り直した |
| 低-1 | 採用 | §5.3 を 16 件に直した（`go test -v` の `--- PASS: TestHostAllowlist_Rejected/` を数えた） |
| 低-2 | 一部採用 | 最後のラベルが数字だけのワイルドカード（`*.1.1.1`）を拒むようにし、テストを足した。**公開サフィックス（`*.co.jp`）の WARN は不採用**。一覧を持つには依存が要る（§6 依存ポリシー）。「2〜3 文字の ccTLD 型なら警告」という簡易版は、`*.app.github.dev` 等の正当な指定とも区別できず誤警告が多い。書いた利用者が自分で広げた許可であり、既定（`D-1129`）は狭いまま。godoc に「公開サフィックスは拒まない」と明記した |
| 低-3 | 採用 | 拒否の本文を「PC では localhost か 127.0.0.1 で、LAN モードのスマホからは起動時に案内された LAN の IP で …」と場面ごとに分け、「終了してから書く」も入れた |
| 低-4 | 採用 | 拒否ログに `request_id` を足し、テストで固定した |
| 不明（Codespaces の Host） | 対応なし → 解消 | 開発者の手動確認 (d) に委ねた。2026-10-17 に合格（完了報告 §7） |
| 不明（Plan の拒否の文面） | 補足 | Plan では「403 ＋ JSON `model.NewAPIError(ErrorCodeHostNotAllowed="host_not_allowed", "<日本語の説明と、config.toml の [server] allowed_hosts に名前を足す旨>")`」と示し、承認を得た。文面そのものは Plan で固定していない（§9.2 の「推測で進めてよい」の範囲） |

- 「高」の不採用は **0 件**（高-3 は開発者の手番として依頼したものであり、不採用ではない）。
- 再レビューの往復: 0 回（初回のレビューだけ。取り込み後に段 (ii) を回し直した）。
