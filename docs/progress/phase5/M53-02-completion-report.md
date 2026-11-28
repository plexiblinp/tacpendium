# M53-02 完了報告 — 通信の入口の防御（Host の許可リスト ・基本のセキュリティヘッダ ・サーバのタイムアウト）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M53-02-http-entry-hardening.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M53-02-review-checklist.md` v1.0.0 |
| 実施日 | 2026-10-16 |
| ブランチ | `claude/m53-02`（着手基点 `fb31d38`。セッションは detached HEAD で始まった。開発者の許可を得て `git branch claude/m53-02` で作った＝remote-ops §6.1.1） |
| 製造 CLI | `/ipf M53-02`（`implement_plan_full`） |
| 段 | 段 (ii)（Go ・debug タグ ・Vitest ・E2E の全数 ＋ 常設の検査） |

---

## 0. Plan の承認（§9.4 ・開発者の決定の引用）

Plan Mode で §3.3 の実査と §9.4 の 3 点を示し、開発者が次を選んで承認した（2026-10-16）。

| 点 | 開発者の回答（逐語） | 決まった形 |
|---|---|---|
| §9.4-1 設定の項目の形 | 「(a) allowed_hosts だけ (Recommended)」 | `[server] allowed_hosts = [...]` だけ。許可リストを切るスイッチは作らない |
| §9.4-2 CSP の中身 | 「(a) 出す (Recommended)」 | `'self'` を基本に、実査で要ると分かったものだけ足して Report-Only で出す |
| §9.4-3 クリックジャッキング対策 | 「(c) 両方 (Recommended)」 | `X-Frame-Options: DENY` ＋ 強制の CSP `frame-ancestors 'none'`（この 1 指令だけ） |
| LAN の IP（Plan で追加で聞いた） | 「起動時の全 私設 IPv4 (Recommended)」 | lan のとき `netutil.ListPrivateIPv4()` の全部を許可（CORS の代表 1 つより広い） |

経緯: §9.4-1〜3 は開発者が 2 度「詳しく」「日本語で」と解説を求め、§9.4-3 は「そもそも現実的にこのアプリに対してありえる攻撃か」と問うた。回答（理論上は成立するが現実味は低い ・費用はほぼゼロ）を読んだうえで (c) を選んだ。

---

## 1. 作ったもの（§1.2 の 1〜4）

| # | 作ったもの | ファイル |
|---|---|---|
| 1 | Host の許可リスト | `internal/api/middleware/host_allowlist.go`（新規）／ `internal/config/allowed_hosts.go`（新規。設定の 1 要素の検査 ・正規化）／ `internal/config/config.go`（`ServerConfig.AllowedHosts` ・`validate`）／ `cmd/tacpendium/http_entry.go`（新規。`buildAllowedHosts`）／ `internal/model/api_error.go`（`ErrorCodeHostNotAllowed`）／ `web/src/constants/api-error.ts`（列挙の同期） |
| 2 | 基本のセキュリティヘッダ | `internal/api/middleware/security_headers.go`（新規） |
| 3 | サーバのタイムアウト | `cmd/tacpendium/http_entry.go`（`applyServerTimeouts` と定数） |
| 配線 | 登録の順 ・タイムアウトの適用 | `cmd/tacpendium/main.go`（runOnce の中の 17 行だけ） |
| 4 | 壊さないことの確かめ | §5（E2E の全数）・§3（Host の実測） |
| 付随 | 設定の例 ・説明書 ・開発の環境 | `config.toml.example`（コメントの例だけ）／ `docs/usermanual/dist-readme.txt` ＋ 生成物 `README.txt`（【4】の節）／ `.devcontainer/mobile-preview/preview.sh`（`allowed_hosts = ["*.app.github.dev"]`） |
| テスト | — | `internal/api/middleware/host_allowlist_test.go` ・`security_headers_test.go` ・`internal/config/allowed_hosts_test.go` ・`cmd/tacpendium/http_entry_test.go` ・`web/e2e/m53-02-host-allowlist.spec.ts`（すべて新規） |

### 1.1 変更統計（`E-225`＝新規のつもりのファイルが `+` だけか）

```
$ git diff --stat fb31d38
 .devcontainer/mobile-preview/preview.sh          |   3 +
 README.txt                                       |  14 ++
 cmd/tacpendium/http_entry.go                     |  91 ++++++++++++
 cmd/tacpendium/http_entry_test.go                | 146 ++++++++++++++++++
 cmd/tacpendium/main.go                           |  17 +++
 config.toml.example                              |   7 +
 docs/usermanual/dist-readme.txt                  |  14 ++
 internal/api/middleware/host_allowlist.go        | 165 +++++++++++++++++++++
 internal/api/middleware/host_allowlist_test.go   | 180 +++++++++++++++++++++++
 internal/api/middleware/security_headers.go      |  55 +++++++
 internal/api/middleware/security_headers_test.go |  87 +++++++++++
 internal/config/allowed_hosts.go                 |  83 +++++++++++
 internal/config/allowed_hosts_test.go            | 140 ++++++++++++++++++
 internal/config/config.go                        |  15 ++
 internal/model/api_error.go                      |   9 ++
 web/e2e/m53-02-host-allowlist.spec.ts            |  59 ++++++++
 web/src/constants/api-error.ts                   |   7 +
 17 files changed, 1092 insertions(+)
```

（実装の時点。Phase C の取り込みで変わった分は §9。）deletions は 0 件。新規の 9 ファイルは作る前に同名が無いことを確かめた（`ls` の結果は何も出なかった）。

### 1.2 変えていないもの（§2.2 ・§7.1-2）

- 新規依存なし（`go.mod` ・`go.sum` ・`web/package.json` ・`pnpm-lock.yaml` は差分なし）。`echo/v4/middleware` は `golang.org/x/time` を引き込むため使わず、ヘッダは自前で書いた。
- 認証 ・ログイン ・スキーマ ・マイグレ ・`docs/design/` ・`docs/handover/followup-backlog.md` は変えていない。
- `docs-map.md` は再生成していない（`D-979`）。

---

## 2. 仕様（as-built）

### 2.1 Host の許可リスト

- 既定の許可: `localhost` ・`127.0.0.1` ・`::1`（`defaultAllowedHosts`）。lan のときは、起動時に `ListPrivateIPv4()` で見つけた私設 IPv4 を全部足す（開発者の決定）。
- 設定で足す: `[server] allowed_hosts = ["*.app.github.dev", "mypc.local"]`。既定は空。
  - 書ける形（`config.ParseAllowedHost`）: 完全一致の名前 ・IPv4 ・IPv6（`::1` か `[::1]`）、または先頭の `*.` ＋ 2 ラベル以上の名前。小文字に正規化する。
  - 拒む形: 空 ・`*` 単独 ・`*.com`（1 ラベル）・最後のラベルが数字だけのワイルドカード（`*.1.1.1`。レビュー 低-2）・途中の `*` ・スキーム ・ポート ・パス ・空白 ・末尾のドット ・アンダースコア ・角括弧の IPv4 ・IP へのワイルドカード。拒んだら起動を止める（`config: invalid server.allowed_hosts entry ...`）。
  - `toml:"allowed_hosts,omitempty"`。`Save` は構造体の全再エンコードなので、書いていない利用者の config.toml へ空の行を書き足さない（テストで固定）。
  - API（GET ・PUT `/api/config`）には載せない。起動時に読むだけ。
- 判定（`HostAllowlist`）:
  - ポートは見ない（§3 の実測のとおり、dev ・E2E では Vite のポートの Host が届く）。大文字小文字を区別しない。IP は正規形で比べる。
  - ワイルドカードは `"." + 後ろ側` の後方一致で、前に 1 ラベル以上あるものだけ。`app.github.dev` 自身 ・`evilapp.github.dev` ・`evilapp.github.dev.attacker.com` には当たらない。IP にはワイルドカードを当てない。
  - 拒む Host: 空 ・括弧の無い生の IPv6 ・数字でない ／ 空 ／ 6 桁以上のポート ・末尾のドット ・名前として不正な形。
- 拒否の応答: `403` ＋ `{"error":{"code":"host_not_allowed","message":"このアドレス(名前)で開くことは許可されていません。PC では localhost か 127.0.0.1 で、LAN モードのスマホからは起動時に案内された LAN の IP で開いてください。別の名前で開く必要があるときは、アプリを終了してから config.toml の [server] allowed_hosts にその名前を書き、起動し直してください"}}`（レビュー 低-3 で LAN の案内を足した）。拒否された画面にはこの JSON がそのまま出る。
- 拒否のログ: WARN `http.host_rejected` を 1 行出す。`host` は `strconv.Quote` を通し（改行 ・制御文字を潰す）、256 文字で切って `...(truncated)` を付ける。あわせて `hint`（終了してから allowed_hosts に足し、起動し直す）・`config`（読んでいる config.toml のパス）・`request_id`（アクセスログと突き合わせる。レビュー 低-4）を出す。403 なので、アクセスログ `http.request` にも WARN で残る。
- 起動ログ: INFO `host allowlist` に `exact` と `wildcard_suffixes` を出す。

### 2.2 ミドルウェアの登録の順

**SecurityHeaders → RequestID → Logger → HostAllowlist → CORS → CrossOrigin → Auth → UserContext**（`cmd/tacpendium/main.go`）。

- SecurityHeaders を先頭に置いた。拒否（403 ・401）やエラーの応答にもヘッダを付けるためである。
- HostAllowlist は Logger の後ろに置いた。拒否がアクセスログに残る。
- HostAllowlist は CORS の前に置いた。OPTIONS のプリフライトも拒む（CORS は OPTIONS を 204 で先に返すため）。
- `e.Use` は Echo の NotFound を含む全経路に掛かる。したがって API ・静的ファイル ・SPA の戻し ・`/api/health` のすべてで判定する（Go のテスト `TestHostAllowlist_RejectsEveryRoute` と E2E で確かめた）。

### 2.3 ヘッダ（全応答）

| ヘッダ | 値 |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Content-Security-Policy`（強制） | `frame-ancestors 'none'` |
| `Content-Security-Policy-Report-Only` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'` |

Report-Only で足したものと理由（§3.3-6 の実査）:

- `style-src 'unsafe-inline'`: sonner と Radix（react-remove-scroll）が実行時に `<style>` を差し込む。
- `img-src data: blob:` と `connect-src data: blob:`: 画像 ・PDF の書き出し（html-to-image）が `data:` の画像を作り、資源を fetch する。ダウンロードは `blob:` の URL を使う。
- `font-src data:`: html-to-image がフォントを `data:` で埋め込む。
- 報告の送り先は持たない。報告はブラウザの開発者ツールで見る。
- `frame-ancestors` は Report-Only の側には入れていない。強制の側で出している。
- React の `style={}` と `.style.x =` は CSSOM 経由なので、CSP の対象外である。

### 2.4 タイムアウト（§4.3）

| 項目 | 値 | 根拠 |
|---|---|---|
| `ReadHeaderTimeout` | 5 秒 | 指示書の目安。ブラウザ ・curl のヘッダは 1 往復で届く。実機で、ヘッダを送り切らない接続が 5.0 秒で切られることを確かめた（§4） |
| `ReadTimeout` | 10 分 | 本文を含めて読み切る上限。取込は 1 ファイル 10 MiB で、セットプレイの CSV と合わせて 20 MiB を超えうる。スマホから遅い回線（1 Mbps）で上げても約 3 分なので、余裕を持たせた |
| `WriteTimeout` | 10 分 | ヘッダを読み終えてから応答を書き切るまでの上限（ハンドラの処理時間を含む）。実測の最長（取込 1000 行の 2.53 秒）の 200 倍を超える。0（無制限）にはしなかった |
| `IdleTimeout` | 2 分 | keep-alive の接続を次の要求まで待つ上限 |

- 値は定数で、設定の項目にはしていない（推測: 利用者がタイムアウトを触る理由が無いため）。指示書 §5 の「値がサーバに入る（設定の読み込み）」は「サーバの設定（`e.Server`）へ値が入る」と読み、`TestApplyServerTimeouts_SetsAllFour` で確かめた。
- Echo v4.15.4 の `Start` → `configureServer` は `e.Server` の `Handler` ・`ErrorLog` しか書かず、タイムアウトを上書きしない（モジュールのソース `echo.go:793-818` で確かめた）。実際の待ち受けでもテストした（`TestReadHeaderTimeout_ClosesSlowRequest`）。

---

## 3. 着手前の確認（§3.3）

| # | 結果 |
|---|---|
| 1 サーバの組み立て | Echo の内蔵 `e.Server`（`*http.Server`）。listener は事前に開き（`netutil.ListenAvailable`）、`e.Listener` へ渡す。`runResident` が `srv.Start(bindAddr)` を呼ぶ（`tray.go`）。bind は local が `127.0.0.1`、lan が `0.0.0.0`。lan は `[server] mode` だけで決まる（PUT `/api/config` で変えても再起動の後に効く）。TLS は無い。ミドルウェアは `main.go` の `e.Use` で 6 段。`Group.Use` は使っていない。タイムアウトはどこにも無かった |
| 2 各経路の Host | 下の §3.1 |
| 3 LAN の IP の取り方 | `ListPrivateIPv4()` は全 IF を回る。down ・loopback ・仮想 IF（docker ・veth ・tailscale 等）は除き、私設 IPv4 だけを返す。IPv6 は返さない。起動時に 1 回だけ取る（CORS の許可 Origin と同じ起動時確定）。起動の後に IP が変わったら再起動が要る（dist-readme の【4】に書いた） |
| 4 拒否の応答 | §2.1 の 403 ＋ JSON とログ |
| 5 最長の要求 | 下の §3.2 |
| 6 今のヘッダ | 変更前は `Cache-Control`（静的）・`X-Request-ID` ・CORS ・書き出しのヘッダだけだった。`iframe` で自分を開く画面は無い（`web/src` に `iframe` は 0 件）。`index.html` のスクリプトはモジュールの 1 本だけで、インラインのスクリプトは無い。`eval` ・`new Function` ・Worker ・WebSocket ・外部 CDN も無い。Report-Only に当たりうるものは §2.3 のとおり |
| 7 設計書の記述 | `DES-002` §4.4: L961 に順序（RequestID → Logger → CORS → CrossOrigin → Auth → UserContext）、L973 に「守れないもの＝Origin も Sec-Fetch-Site も送らない古いブラウザ ／ DNS rebinding」、L1000 に「副 NIC の IP ・mDNS 名 ・ポート転送のいずれで開いても同一オリジン」、L1004 に「5 つ」の登録。§10 にヘッダ ・Host ・タイムアウトの行は無い。設定の節のひな形は §10.1 L1620 の `[update_check]`。これらを CHANGE の原稿の材料にした（設計伝達レポート §6） |
| 8 段 (ii) の基準値 | 変更前（`fb31d38`）に測った。Go（debug）ok 71 ・FAIL 0 ／ Vitest 256 ファイル ・3367 件 ／ E2E 467 passed（下の §5.1） |

### 3.1 経路 (1)〜(5) で Go に届く Host（§3.3-2）

実測の方法: `nc -l -p 5997` を偽の backend にした。Vite の dev（`VITE_API_PORT=5997 vite --port 5998`）を起動し、`curl http://<名前>:5998/api/health` を打った。そのうえで、Vite が転送してきた生の要求を `nc` の出力で読んだ。

```
== dev via localhost
GET /api/health HTTP/1.1
host: localhost:5998
== via 127.0.0.1
GET /api/health HTTP/1.1
host: 127.0.0.1:5998
== via 192.0.2.2         ← このコンテナの IP で開いた場合
GET /api/health HTTP/1.1
host: 192.0.2.2:5998
```

| 経路 | Go に届く Host | 判定 |
|---|---|---|
| (1) 開発（Vite の dev の proxy） | ブラウザで開いた名前と Vite のポート（`localhost:5173`）。`changeOrigin: false` のため、そのまま届く（上の実測） | 通る（ポートを見ない） |
| (1') 開発でスマホから Vite の dev を開く（`<LAN IP>:5173`） | `<LAN IP>:5173`（上の実測の 3 つ目と同じ形） | local モードでは拒否される。§8 の既知の影響 |
| (2) E2E | `vite preview` 経由では `localhost:5273`（baseURL。proxy は dev と同じ設定 `changeOrigin: false`）。embed のサーバでは `localhost:<backend+2000>`。§5.1 の E2E の全数が緑であることで示した | 通る |
| (3) LAN でスマホから開く | `<LAN IP>:47318`（lan のとき、起動時の私設 IPv4 を全部許可） | 通る。開発者の手動確認 (b) で実機を確かめた（2026-10-17・合格） |
| (4) Codespaces（案 C） | `*.app.github.dev` の名前（未実測。この環境では Codespaces を起動できない） | `preview.sh` が `allowed_hosts = ["*.app.github.dev"]` を書く。開発者の手動確認 (d) で通ることを確かめた（2026-10-17・合格） |
| (5) 更新通知の偽の GitHub | Go から外向きに `127.0.0.1:<backend+1000>` を呼ぶだけ。受信側の Host 検査は関係しない。E2E の更新通知の spec が全数で緑 | 影響なし |

あわせて: `detectRunningInstance` の健康確認（`http://localhost:<port>/api/health`）・トレイの「開く」（`localAppURL`＝localhost）・DES-002 §8.2 の curl の復旧経路（localhost ／ 127.0.0.1）は、すべて既定の許可に当たる。

### 3.2 最長の要求の実測（§3.3-5）

debug ビルドを使い捨ての DB で起動し（`127.0.0.1:5996`）、`POST /api/combos` で 12 手のコンボを 5000 件作った（DB 9.4 MB）。そのうえで `curl -w '%{time_total}'` で測った。

```
export csv: status=200 size=19660 time=0.118394s
backup: status=201 time=0.274911s          （sizeBytes 9437184）
import preview: status=200 time=0.044434s  （1000 行）
import(1000 rows): status=200 time=2.530674s
```

- CSV の書き出しは 1000 行で打ち切られる（zip 19 KB）。
- 最長は取込 1000 行の 2.53 秒だった。`WriteTimeout` 10 分はその 200 倍を超える。
- 更新の確認（外向き）は `appupdate.DefaultTimeout` の 10 秒で打ち切られる。

---

## 4. 破壊確認（§4.4）

### 4.1 Go

`host_allowlist.go` の判定を `if true || hostAllowed(...)` に変え（常に通す）、Host ・ヘッダのテストを回した。

```
$ git diff --stat
 internal/api/middleware/host_allowlist.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
$ go test -count=1 -run 'TestHostAllowlist|TestSecurityHeaders' ./internal/api/middleware/
EXIT=1
--- FAIL: TestHostAllowlist_Rejected (0.00s)
--- FAIL: TestHostAllowlist_RejectsEveryRoute (0.00s)
--- FAIL: TestHostAllowlist_LogsQuotedHostAndHint (0.00s)
--- FAIL: TestSecurityHeaders_OnEveryResponse (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/api/middleware	0.015s
（サブテストの FAIL は 17 件）
```

戻した後:

```
$ git status --short
?? web/e2e/m53-02-host-allowlist.spec.ts      ← この時点ではまだコミット前の新しい spec。判定のファイルは戻っている
```

### 4.2 E2E

同じ変更で `make e2e-only P="m53-02"` を回した。

```
EXIT=2
  ✘  2 … m53-02-host-allowlist.spec.ts:37:3 › … 許可外の名前(DNS リバインディング)は …
  ✘  4 … m53-02-host-allowlist.spec.ts:51:3 › … 書き込みの要求も 403 …
  2 failed
  1 passed (34.4s)
```

戻した後の `git status --short` は空だった（出力なし）。

### 4.3 ReadHeaderTimeout の実地

§3.2 のサーバへ、ヘッダの途中まで（終わりの空行を送らない）送った接続の結果:

```
recv b'' after 5.0 s
```

5.0 秒で接続が切られた。設定の前はタイムアウトが無く、切られなかった。

---

## 5. テスト

### 5.1 段 (ii)（全数。出力はファイルへ全量を落とし、EXIT と FAIL の件数を貼る）

基準値（変更前 `fb31d38`）:

```
make test-go-debug  EXIT=0  ok 71 ・--- FAIL 0
make test-web       EXIT=0  Test Files 256 passed (256) ・Tests 3367 passed (3367)
make e2e            EXIT=0  467 passed (9.9m)
```

変更後（`11aad6c`。実装 ＋ E2E spec。出力は各ファイルへ全量を落とし、`grep -c` で数えた）:

```
make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"   → EXIT=0
  grep -cE '^ok' go-debug.txt        → 71
  grep -cE '^--- FAIL' go-debug.txt  → 0
make test-go > go.txt 2>&1; echo "EXIT=$?"               → EXIT=0
  grep -cE '^ok' go.txt              → 70   （!debug の側。debug だけのパッケージが 1 つ減る）
  grep -cE '^--- FAIL' go.txt        → 0
make test-web > web.txt 2>&1; echo "EXIT=$?"             → EXIT=0
  Test Files  256 passed (256)
       Tests  3367 passed (3367)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"                  → EXIT=0
  470 passed (9.4m)
  grep -c m53-02-host-allowlist e2e.txt → 3
```

- 件数は基準値 ＋ 足した本数と一致した。E2E は 467 ＋ 3（`m53-02` の 3 本）＝ 470。Vitest は足していないので 3367 のまま（フロントの変更は列挙の定数 1 つだけ）。Go のテストはパッケージの数が変わらない（新しいテストは既存の 3 パッケージに入った）。
- E2E の全数が緑であることで、経路 (1) の proxy の形 ・(2) ・(5) が壊れていないことを示した。

取り込み後（`0b92f05` のコードで回し直した。その後の変更は dist-readme ・報告だけ）:

```
make test-go-debug  EXIT=0  ok 71 ・--- FAIL 0
make test-go        EXIT=0  ok 70 ・--- FAIL 0
make test-web       EXIT=0  Test Files 256 passed (256) ・Tests 3367 passed (3367)
make e2e            EXIT=0  470 passed (9.2m) ・m53-02-host-allowlist の行 3
```

### 5.2 段 (i)

```
$ make e2e-only P="m53-02 m42-06 m45-02"
EXIT=0
  6 passed (31.8s)
```

`m42-06`（CrossOrigin の境界）と `m45-02`（embed 配信）は、新しいミドルウェアを積んだ後も緑のままだった。

### 5.3 足したテスト（§5 の表との対応）

| §5 の対象 | テスト |
|---|---|
| 許可リスト: 既定の 3 つ ・LAN の IP ・設定の名前 ・ワイルドカード ・ポートつき ・大文字 | `TestHostAllowlist_Allowed`（14 件） |
| 許可外（拒否）・空の Host | `TestHostAllowlist_Rejected`（16 件。`go test -v` の `--- PASS: TestHostAllowlist_Rejected/` を数えた。`evilapp.github.dev.attacker.com` ・`app.github.dev` 自身 ・`localhost.` ・生の IPv6 ・制御文字 ・登録していない私設 IP を含む）／ `TestHostAllowlist_RejectsEveryRoute`（API ・書き込み ・OPTIONS ・`/` ・`/assets` ・SPA の戻し）／ `TestHostAllowlist_LogsQuotedHostAndHint` |
| 設定 | `TestParseAllowedHost_Accepts` ・`_Rejects` ／ `TestLoad_AllowedHosts` ・`_DefaultIsEmpty` ・`_Invalid` ／ `TestSave_OmitsEmptyAllowedHosts` ／ `TestBuildAllowedHosts_*`（local が狭いこと ・lan で全 IP ・設定の振り分け ・不正 ・IP が取れないとき） |
| ヘッダ: API ・静的ファイルの両方 | `TestSecurityHeaders_OnEveryResponse`（API ・index ・SPA の戻し ・asset ・404 ・403 の拒否） |
| タイムアウト: 値がサーバに入る ・遅い要求が切れる | `TestApplyServerTimeouts_SetsAllFour` ／ `TestReadHeaderTimeout_ClosesSlowRequest`（実際の待ち受けで、ヘッダの途中で止めた接続が切られる） |
| 経路 | E2E `m53-02-host-allowlist.spec.ts`（`cd web && pnpm typecheck:e2e` → EXIT=0）（embed のサーバへ直接つなぐ。localhost ・127.0.0.1 は 200 でヘッダ付き、許可外は API ・画面 ・書き込みが 403 `host_not_allowed`）＋ E2E の全数 |

- E2E を embed のサーバへ直接つないだ理由: baseURL（vite preview）を通すと、許可外の Host は Vite 自身の `allowedHosts` が 403 で止めてしまい、Go の判定を証明できないため。
- Playwright の `request` は `Host` ヘッダの上書きを実際に送る。上書きできていなければ、拒否の 2 本は 200 になって赤になる（§4.2 の破壊確認で裏返しを確かめた）。

---

## 6. 品質チェック（§7.3）・常設の検査（段 (ii)）

`progress-log.md` へ索引行を足した後に回した。`check-artifact-integrity.sh` を 1 本目にし、`rules-machine-checks.md` の表の全数を回した（リリース系 5 本＝`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme` ・`check-release-version` は除く）。出力は各ファイルへ全量を落とした。

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0          （情報提供型。code-facts ・docs-map ・retrospective-digest は変更前から「陳腐化疑い」）
check-doc-inventory EXIT=0         （情報提供型。M53-02 の新規ファイルは当たらない）
check-doc-refs EXIT=0
check-enum-sync EXIT=0             （結果: ベースラインどおり(増加なし)）
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0    （結果: 違反なし）
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
go vet ./... EXIT=0（出力 0 行）
bash scripts/check-md-emphasis.sh docs/progress/M53-02-completion-report.md docs/progress/m53-02-review.md → EXIT=0
```

- `check-dist-readme.sh`（リリース系）も、正本を直したので回した。`--write` の後の照合で EXIT=0。
- `cd web && pnpm typecheck:e2e` → EXIT=0（§5.3）。

---

## 7. 開発者の手動確認（§7.1-4）

**2026-10-17、開発者が (a)〜(d) をすべて実施し、すべて合格した**（逐語＝「a~d全て上手くいった。」）。

| # | 確認 | 結果 |
|---|---|---|
| (a) | PC のブラウザで `localhost` から開ける | 合格（2026-10-17） |
| (b) | LAN モードでスマホから開ける | 合格（2026-10-17） |
| (c) | 許可外の名前（`hosts` で作った別名）で開くと拒否される | 合格（2026-10-17）。製造は手順を 2 通り示した（A＝curl で `Host` を偽る ／ B＝`hosts` の別名をブラウザで開き、`allowed_hosts` に足すと開けることを対照として見る）。どちらで実施したかは記録していない |
| (d) | Codespaces の実機確認の手順（設定で `*.app.github.dev` を足す）が説明どおりに通る | 合格（2026-10-17） |

- (b) により、経路 (3) LAN のスマホが通ることを実機で確かめた（§3.1）。
- (d) により、経路 (4) Codespaces が `preview.sh` の `allowed_hosts = ["*.app.github.dev"]` で通ることを実機で確かめた（§3.1）。Go に届いた `Host` の生の値は記録していないが、許可が効いたことから `*.app.github.dev` の名前で届いたと読める（推測）。

---

## 8. 既知の影響 ・判断

- **local モードで、スマホから Vite の dev（`<LAN IP>:5173`）を開く開発の経路は、今後拒否される**（Plan で開発者に示した）。使うなら、開発者の config.toml に `allowed_hosts = ["<LAN IP>"]` を書く。
- **mDNS 名 ・別名 ・ポート転送で開いていた利用者は、今後 `allowed_hosts` が要る**。`DES-002` §4.4 L1000「副 NIC の IP ・mDNS 名 ・ポート転送のいずれで開いても同一オリジン」の前提が変わる（CHANGE の原稿へ）。副 NIC の IP は、lan のとき起動時の全私設 IPv4 を許可するので通る。
- **lan で IPv6 の Host（`[fe80::…]` 等）で開くと拒否される**。`ListPrivateIPv4` は IPv4 しか返さず、CORS の許可 Origin も IPv4 だけなので、合わせた。必要なら `allowed_hosts` に書く。
- **lan で、私設 IPv4 以外のアドレスで開くと 403 になる**（レビュー 中-2）。`ListPrivateIPv4` が返さないもの＝VPN（Tailscale 等の仮想 IF や CGNAT の 100.64/10）・グローバル IP ・IPv6 のリンクローカル。使うなら `allowed_hosts` に書く。リリースノートと CHANGE の原稿にも書いた。
- **`allowed_hosts` はアプリを終了してから書く**（レビュー 中-3）。設定の保存（PUT `/api/config`）は構造体の全再エンコードなので、起動中に手で書いた行は、再起動の前に画面で設定を保存すると消える。dist-readme の【4】と `config.toml.example` に書いた。
- `localhost` の下の名前（`evil.localhost`）は通さない。ブラウザは `*.localhost` をループバックへ向けるが、既定は完全一致の 3 つだけにした（`D-1129`＝既定は狭く）。
- 推測で決めたもの（§9.2）: ミドルウェア ・関数 ・設定の項目 ・エラーコードの名前（`HostAllowlist` ・`SecurityHeaders` ・`allowed_hosts` ・`host_not_allowed`）、拒否の応答の形（403 ＋ 既存の `APIError` の形）、タイムアウトを設定の項目にしないこと。

---

## 9. レビューと取り込み（Phase B ・C）

- レビュー: `docs/progress/m53-02-review.md`（fresh なサブエージェント。fork は使っていない）。指摘は 高 4 ・中 3 ・低 4。
- トリアージ（同報告の末尾「取り込み結果（自動トリアージ）」が正本）: 採用 10 ・一部採用 1（低-2。公開サフィックスの WARN だけ不採用）。**「高」の不採用は 0 件**。高-3（開発者の手動確認）は製造には実施できないため、開発者の手番として依頼した。2026-10-17 に (a)〜(d) がすべて合格し、解消した（§7）。
- 再レビューの往復: 0 回。
- 取り込みで変えたもの:
  - `cross_origin.go` の godoc（高-1）と `main.go` のコメント（高-2）。どちらも失効していた記述である。
  - 拒否の本文（低-3）、拒否ログの `request_id`（低-4）、数字の TLD のワイルドカードを拒む（低-2）。テストを 1 件ずつ足した。
  - dist-readme【4】・`config.toml.example` の「終了してから書く」（中-3）と、VPN の IP の例（中-2）。
  - 本報告の §5.3 ・§6 ・§8。
- 取り込みの後に、段 (ii) の Go ・Vitest ・E2E の全数を回し直した（§5.1 の「取り込み後」）。

---

## ■ 併せて更新が要るもの

- **CHANGE**: 要る（`DES-002` §4.4 ・設定の節 ・§10）。番号は設計卓が受理の手番で採番する。製造は採番していないので、registry ・契約 ・ボードの「次の番号」の写し先は変わらない。原稿は設計伝達レポート §6。
- **マイグレ連番**: 消費なし（`migrations/` は不変）。
- **版を上げた文書**: なし（`docs/usermanual/dist-readme.txt` に節を足したが、版の行を持たない。生成物 `README.txt` は `check-dist-readme.sh --write` で作り直した）。
- **`docs/handover/code-facts.md`**: 新しいミドルウェア 2 つ ・設定の項目 1 つ ・エラーコード 1 つが増えた。再生成は設計卓の手番に委ねる（`check-derived-docs.sh` は変更前から「陳腐化疑い」を出している）。
- **実施の状態**: `docs/progress/progress-log.md` の末尾へ M53-02 の索引行を追記した。追記の後に `check-progress-log-index.sh` を回し、EXIT=0（違反なし）を確かめた（§6）。設計伝達レポート `docs/handover/design-reports/20261016-m53-02-design-exceptions.md` を作った。`docs-map.md` ・`code-facts.md` は再生成していない（設計卓の手番）。
