# 設計伝達レポート（例外レポート） — `M53-02`（通信の入口の防御：Host の許可リスト ・基本のセキュリティヘッダ ・サーバのタイムアウト）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-16。`/ipf M53-02` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M53-02-http-entry-hardening.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m53-02`**（push 済み。detached HEAD で起動したため、開発者の許可を得て `git branch` で名前を付けた＝§4-4）。着手基点 `fb31d38`。実装 `81eaa63` ・E2E `11aad6c` ・取り込み `0b92f05` ＋ docs |
| 関連 | 完了報告 `docs/progress/M53-02-completion-report.md` ／ レビュー `docs/progress/m53-02-review.md` |
| レビュー集計 | 高 4 / 中 3 / 低 4 ＝ 全 11 件。採用 10 / 一部採用 1（低-2。公開サフィックスの WARN だけ不採用＝§4-3）/ 不採用 0。「高」の不採用 0 件（高-3＝開発者の手動確認は、開発者の手番として依頼した）。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 要（`DES-002` §4.4 ・設定 ・§10。原稿は §6）／ マイグレ 0 本 ／ 新規依存 0 ／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | 新しい経路は無い。全経路の入口に 403 `host_not_allowed` が増えた（§1-2）。画面の変更は無い（フロントは列挙の定数 1 つだけ） |
| Plan の承認 | 2026-10-16。§9.4-1 **(a) `allowed_hosts` だけ** ／ §9.4-2 **(a) Report-Only で出す** ／ §9.4-3 **(c) 両方** ／ 追加の問い「LAN の IP」**起動時の全私設 IPv4**（いずれも推しどおり。開発者は §9.4 の 3 点の解説を求めた後に選んだ） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-1（既定の許可と設定の項目）。** 開発者の手動確認 (a)〜(d) は 2026-10-17 にすべて合格した（§4-1）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 Host の許可リストと設定の項目

- **既定の許可**: `localhost` ・`127.0.0.1` ・`::1`（`cmd/tacpendium/http_entry.go` の `defaultAllowedHosts`）。lan のときは、起動時に `netutil.ListPrivateIPv4()` で見つけた私設 IPv4 を全部足す（`buildAllowedHosts`）。
  - CORS の許可 Origin（代表 1 つ＝`SelectPrimaryLANIP`）より広い。理由: 0.0.0.0 で待つので副 NIC の IP でも届く。`DES-002` §4.4 L1000 の「副 NIC の IP で開いても同一オリジン」を保つ。開発者の決定。
  - 起動時に 1 回だけ取る（CORS と同じ起動時確定）。起動の後に IP が変わったら再起動が要る。
- **設定の項目**: `[server] allowed_hosts = ["*.app.github.dev", "mypc.local"]`（`internal/config/config.go` の `ServerConfig.AllowedHosts`。`toml:"allowed_hosts,omitempty"`）。
  - 既定は空。API（GET ・PUT `/api/config`）には載せない。起動時に読むだけ。
  - `omitempty` にしたのは、`Save` が構造体の全再エンコードだからである。書いていない利用者の config.toml へ空の行を書き足さない（`TestSave_OmitsEmptyAllowedHosts`）。
  - 書ける形（`internal/config/allowed_hosts.go` の `ParseAllowedHost`）:
    - 完全一致の名前 ・IPv4 ・IPv6（`::1` ／ `[::1]`）
    - 先頭の `*.` ＋ 2 ラベル以上の名前
    - 小文字に正規化する
  - 拒む形: 空 ・`*` 単独 ・`*.com` ・途中の `*` ・スキーム ・ポート ・パス ・空白 ・末尾のドット ・アンダースコア ・角括弧の IPv4 ・IP へのワイルドカード ・最後のラベルが数字だけのワイルドカード（`*.1.1.1`）。
  - 不正なら起動を止める（`config: invalid server.allowed_hosts entry "<値>": <理由>`。設定の問題として案内される）。
- **判定**（`internal/api/middleware/host_allowlist.go` の `HostAllowlist`）:
  - ポートは見ない（§1-4 の実測のとおり、dev ・E2E では Vite のポートの Host が届く）。
  - 大文字小文字を区別しない。IP は `net.IP.String()` の正規形で比べる。
  - ワイルドカードは `"." ＋ 後ろ側` の後方一致で、前に 1 ラベル以上あるものだけ。`app.github.dev` 自身 ・`evilapp.github.dev.attacker.com` には当たらない。IP の Host にはワイルドカードを当てない。
  - 拒む Host: 空 ・括弧の無い生の IPv6 ・数字でない ／ 空 ／ 6 桁以上のポート ・末尾のドット（`localhost.`）・名前として不正な形 ・`*.localhost`（既定は完全一致だけ）。
- ⇒ **`DES-002` §4.4 と設定の節（`[server]`）に、既定の許可 ・`allowed_hosts` の形 ・判定の規則 ・起動時確定 ・API に載せないことを明文化してほしい。** 設定の節のひな形は `[update_check]`（§10.1 L1620）と同じ形でよい。

### §1-2 拒否の応答とログ（全経路）

- 状態とコード: `403` ＋ `model.ErrorCodeHostNotAllowed = "host_not_allowed"`（`internal/model/api_error.go`。フロント `web/src/constants/api-error.ts` の `API_ERROR_CODE_HOST_NOT_ALLOWED` と同期）。
- 本文（実装の逐語）:

```json
{"error":{"code":"host_not_allowed","message":"このアドレス(名前)で開くことは許可されていません。PC では localhost か 127.0.0.1 で、LAN モードのスマホからは起動時に案内された LAN の IP で開いてください。別の名前で開く必要があるときは、アプリを終了してから config.toml の [server] allowed_hosts にその名前を書き、起動し直してください"}}
```

- 掛かる範囲: `e.Use` なので、API ・静的ファイル ・SPA の戻し ・`/api/health` ・OPTIONS のプリフライト ・未登録の経路（404 になる前）のすべてに掛かる。拒んだ要求はハンドラへ入らない（`TestHostAllowlist_RejectsEveryRoute` がハンドラの呼ばれた回数を数える）。ブラウザで開いた場合、画面にはこの JSON がそのまま出る（画面の部品は無い）。
- ログ: WARN `http.host_rejected` を 1 行出す。属性は次のとおり。
  - `host`: `strconv.Quote` を通し、256 文字で切って `...(truncated)` を付ける。改行で行が割れないことをテストで固定した。
  - `hint`: 英語。終了してから `allowed_hosts` に足し、起動し直す。
  - `config`: 読んでいる config.toml のパス。
  - `request_id`
- 403 になるので、アクセスログ `http.request` にも WARN で残る。
- 起動ログ: INFO `host allowlist`（`exact` ・`wildcard_suffixes`）。
- 持たせなかった分岐: 許可リストを切るスイッチは無い（§9.4-1 (a)）。名前ごとの例外（経路を限っての許可）も無い。⇒ **`DES-002` §4.4 のエラーの表に `403 host_not_allowed` の行を足してほしい。**

### §1-3 ミドルウェアの登録の順（`cmd/tacpendium/main.go`）

**SecurityHeaders → RequestID → Logger → HostAllowlist → CORS → CrossOrigin → Auth → UserContext**（8 段。旧は 6 段）。

- SecurityHeaders を先頭に置いた。拒否 ・エラーの応答にもヘッダを付けるためである。
- HostAllowlist は Logger の後ろに置いた。拒否がアクセスログに残る。
- HostAllowlist は CORS の前に置いた。OPTIONS も拒む。
- `server.mode` でもパスワードの有無でも、構成は変わらない（lan で変わるのは許可の一覧の中身だけ）。
- ⇒ **`DES-002` §4.4 L961 の順序と L1004 の「5 つ」を、この 8 段へ直してほしい。** あわせて L973 の「守れないもの＝… ／ DNS rebinding」から DNS rebinding を外し、「前段の HostAllowlist が守る」と書いてほしい（コードの godoc は `cross_origin.go` で直した＝レビュー 高-1）。

### §1-4 経路ごとに Go へ届く Host（実測）と、変わる前提

| 経路 | Go に届く Host | 結果 |
|---|---|---|
| (1) Vite の dev の proxy | ブラウザの名前と Vite のポート（`localhost:5998` ・`127.0.0.1:5998` ・`192.0.2.2:5998` を `nc` で実測。`changeOrigin: false`） | 通る |
| (2) E2E | `localhost:5273`（preview）／ `localhost:<backend+2000>`（embed） | 通る（E2E 全数 470 が緑） |
| (3) LAN のスマホ | `<LAN IP>:47318` | 通る（開発者の手動確認 (b)。2026-10-17 合格） |
| (4) Codespaces | `*.app.github.dev`（未実測） | `.devcontainer/mobile-preview/preview.sh` が `allowed_hosts = ["*.app.github.dev"]` を書く。開発者の手動確認 (d) で通った（2026-10-17 合格） |
| (5) 偽の GitHub | 外向きの通信だけ | 影響なし |

- 今後 403 になるもの:
  - mDNS 名 ・`hosts` の別名 ・ポート転送の名前
  - lan で私設 IPv4 以外のアドレス（Tailscale 等の VPN ・CGNAT 100.64/10 ・グローバル IP ・IPv6 のリンクローカル）
  - local モードでスマホから Vite の dev（`<LAN IP>:5173`）を開く開発の経路
  - どれも `allowed_hosts` に書けば通る。
- ⇒ **`DES-002` §4.4 L1000「副 NIC の IP ・mDNS 名 ・ポート転送のいずれで開いても同一オリジン」の前提が変わる。** 副 NIC の IP は lan なら通るが、mDNS 名 ・ポート転送は `allowed_hosts` が要る。そう書き改めてほしい。

### §1-5 セキュリティヘッダ（全応答）

| ヘッダ | 値 |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Content-Security-Policy`（強制） | `frame-ancestors 'none'` |
| `Content-Security-Policy-Report-Only` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'` |

- 実装は自前（`internal/api/middleware/security_headers.go`）。`echo/v4/middleware` は `golang.org/x/time` を引き込むため使わなかった。
- `'self'` の外へ足したものと実査の根拠:
  - `style-src 'unsafe-inline'`: sonner ・Radix（react-remove-scroll）が実行時に `<style>` を差し込む。
  - `img-src` ・`connect-src` の `data:` `blob:`: html-to-image の画像 ・PDF の書き出しと、ダウンロードの `blob:`。
  - `font-src data:`: html-to-image のフォントの埋め込み。
- 報告の送り先（`report-uri` ／ `report-to`）は持たない。
- dev（Vite が HTML を配る）では CSP は付かない。付くのは Go の応答（`/api` と embed 配信）だけである。
- ⇒ **`DES-002` §10 にヘッダの行を足してほしい。** あわせて、CSP を強制へ進める条件（Report-Only の報告を見てから）も書いてほしい。

### §1-6 サーバのタイムアウト（`cmd/tacpendium/http_entry.go`）

| 項目 | 値 | 根拠（実測） |
|---|---|---|
| `ReadHeaderTimeout` | 5 秒 | ヘッダを途中で止めた接続が実機で 5.0 秒で切られた |
| `ReadTimeout` | 10 分 | 取込は 1 ファイル 10 MiB で、合計 20 MiB を超えうる。1 Mbps でも約 3 分 |
| `WriteTimeout` | 10 分 | 最長の実測は取込 1000 行の 2.53 秒（5000 件 ・9.4 MB の DB。バックアップ 0.27 秒 ・書き出し 0.12 秒） |
| `IdleTimeout` | 2 分 | keep-alive |

- 値は定数で、設定の項目にはしていない（§3-2）。
- Echo v4.15.4 の `Start` は `e.Server` のタイムアウトを上書きしない（`configureServer` のソースで確認し、実際の待ち受けのテストで固定した）。
- ⇒ **`DES-002` §10（NFR の表）と §3（起動）に、4 つの値と根拠を明文化してほしい。**

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 設定の形 | (a) `allowed_hosts` だけ。切るスイッチは作らない |
| §9.4-2 CSP | (a) Report-Only で出す |
| §9.4-3 クリックジャッキング | (c) 両方。開発者は「現実的にありえる攻撃か」と問い、「理論上は成立するが現実味は低い ・費用はほぼゼロ」の回答を読んで選んだ |
| LAN の IP（Plan で追加で聞いた） | 起動時の全私設 IPv4 |

### 3-2 推測で進めた点（指示書 §9.2 の範囲）

- 名前: `HostAllowlist` ・`SecurityHeaders` ・`allowed_hosts` ・`host_not_allowed` ・`buildAllowedHosts` ・`applyServerTimeouts`。
- 拒否の応答は 403 ＋ 既存の `APIError` の形にした（421 Misdirected Request は採らなかった）。理由: 既存の拒否（`cross_origin_rejected`）と揃え、画面 ・ログの扱いを変えないため。
- タイムアウトは設定の項目にしなかった。利用者が触る理由が無いためである。指示書 §5 の「値がサーバに入る（設定の読み込み）」は「`e.Server` へ値が入る」と読んだ（`TestApplyServerTimeouts_SetsAllFour`）。
- `*.localhost` は既定に入れなかった（`D-1129`＝既定は狭く）。

---

## §4 設計担当が未把握の残課題・申し送り

### §4-1 開発者の手動確認 (a)〜(d)：すべて合格（2026-10-17）

指示書 §7.1-4 の (a)〜(d)（PC の `localhost` ／ LAN のスマホ ／ 許可外の名前の拒否 ／ Codespaces）を開発者が実施し、すべて合格した（逐語＝「a~d全て上手くいった。」）。レビュー 高-3 はこれで解消した。完了報告 §7 に記録した。

### §4-2 リリースノートの原稿（1 行）

> 安全のため、アプリを開いてよいアドレスを絞りました。localhost ・127.0.0.1 と（LAN モードでは）PC の LAN の IP 以外の名前（mypc.local のような名前 ・別名 ・転送サービス ・VPN の IP など）で開いていた方は、アプリを終了してから config.toml の `[server]` に `allowed_hosts = ["その名前"]` を書き、起動し直してください。

### §4-3 レビュー 低-2 の一部不採用（公開サフィックスの WARN）

- `*.co.jp` のような公開サフィックスのワイルドカードは書けてしまい、受け付ける。
- 起動時に WARN を出す案は不採用にした。
  - 一覧（PSL）を持つには依存が要る。
  - 「2〜3 文字の ccTLD 型なら警告」という簡易版は誤警告が多い。
  - 書いた利用者が自分で広げた許可であり、既定は狭いまま。
- godoc に「公開サフィックスは拒まない」と明記した（`internal/config/allowed_hosts.go`）。
- 将来、設定画面から許可を足す口を作るなら、そこで再検討する。

### §4-4 セッションが detached HEAD で始まった

`claude/` ブランチが無かった。`M52-04` ・`M52-05` ・`M43-09` ・`M49-03` に続く同型である。入口の確認（`implement_plan_full` の「ブランチの確認」）で止まり、開発者の許可を得て `git branch claude/m53-02` で補った。

### §4-5 `allowed_hosts` を起動中に手で書くと、画面の設定の保存で消える

- 既存の構造である（`Save` は構造体の全再エンコード）。本サブで手で書く項目が増えたため、目立つようになった（レビュー 中-3）。
- 説明書（dist-readme【4】）と `config.toml.example` に「アプリを終了してから書く」を書いて済ませた。
- 根本の解消（保存のとき、ディスクの未知の値を保つ等）は、設定の書き戻しの設計の課題である。followup へ登録するかは設計卓の判断に委ねる（候補スラッグ `config-save-overwrites-hand-edited-keys`。新規登録）。

### §4-6 `docs/handover/code-facts.md` の陳腐化

ミドルウェア 2 つ ・設定の項目 1 つ ・エラーコード 1 つが増えた。`check-derived-docs.sh` は変更前から「陳腐化疑い」を出している。再生成は設計卓の手番に委ねる（`docs-map.md` も同じ＝`D-979`）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat fb31d38 -- go.mod go.sum web/package.json web/pnpm-lock.yaml migrations/ docs/design/ docs/handover/followup-backlog.md` は空。
- 認証（`internal/api/middleware/auth.go` ・`internal/service/auth/`）の差分は 0。
- 既存の E2E 467 本はすべて緑のまま（全数 470 ＝ 467 ＋ 新規 3）。`m42-06`（CrossOrigin）・`m45-02`（embed 配信）を含む。
- `TestBoundary_*`（`internal/api/middleware/boundary_test.go`）は不変で緑。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-002` §4.4: ミドルウェアの順序（L961）を 8 段へ直し、登録の数（L1004）も直す。HostAllowlist の節を新設する（§1-1 ・§1-2）。
- [ ] `DES-002` §4.4 L973「守れないもの」: DNS rebinding を外し、前段の HostAllowlist が守ると書く。
- [ ] `DES-002` §4.4 L1000: mDNS 名 ・ポート転送 ・VPN の IP は `allowed_hosts` が要る、と書く（§1-4）。
- [ ] `DES-002` §4.4 のエラーの表: `403 host_not_allowed` を足す。
- [ ] `DES-002` の設定の節（`[server]`）: `allowed_hosts` の形 ・既定は空 ・起動時に読むだけ ・API に載せない ・`omitempty`（§1-1）。`SUPP-001` §5.8 の設定ファイルの例にも 1 行。
- [ ] `DES-002` §10（NFR の表）: セキュリティヘッダ（§1-5）とサーバのタイムアウト（§1-6）の行を足す。CSP を強制へ進める条件も書く。
- [ ] `DES-002` §3（起動）: 起動時に許可の一覧を確定し、ログに出すこと。lan では全私設 IPv4 を許可すること（CORS の代表 1 つとは別）。
- [ ] followup の 3 行（`security-dns-rebinding-host-allowlist` ・`security-headers-clickjacking-csp` ・`security-http-server-timeouts`）を閉じる。
- [ ] リリースノートに §4-2 の 1 行を入れる。
- 番号は起票時に registry で採番。マイグレは無し。

---

## §7 教訓（retrospective 行き）

※ 本節は設計担当が `retrospective-log` へバッチ反映する。親は読まなくてよい。

- **入口の許可リストを E2E で証明するときは、前段の proxy（Vite）が同じ種類の拒否を先に返さないかを先に確かめる。** Vite 6 の既定の `allowedHosts` は、許可外の Host を 403 で止める。baseURL を経由すると、Go の判定を通らずに緑になる。拒否は Go 固有のエラーコードで見分け、バックエンドへ直結した spec にする。
- **「既存 N 本」「順序は A → B → C」のように数 ・順を書いたコメントは、隣にミドルウェアを足すと失効する。** 本サブでは前のサブの残した 1 行（`main.go` の「既存 3 本」）と、自分が足した前段で失効した 1 行（`cross_origin.go` の「守れないもの」）の 2 つをレビューが見つけた。数を書かず、名前を並べるか、正本（DES）を指す。
- **`make e2e-only P="a|b"` は、レシピがシェルへ渡すので `|` がパイプになって落ちる。** 空白区切り（`P="a b"`）で渡す。
