# M49-RESEARCH-01 調査レポート: 更新通知（アップデート戦略②）の前提の事実

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M49-RESEARCH-01-update-notification-facts.md` v1.0.0 |
| 調査日 | 2026-09-30 |
| 調査者 | 製造担当 Claude Code（`/rsch` ＝ `research_plan`・対話モード） |
| 基準コミット | `03b13cb`（ブランチ `claude/friendly-hamilton-cjh850`） |
| 性質 | read-only・事実列挙のみ（判断 ・提案 ・推奨を含めない） |
| 開発者の回答（補足調査計画） | (1) 外部文書は公開文書の参照のみ・`api.github.com` は叩かない ／ (2) タグは手元の `.git` から読み、確かめられなければ「確認不能」 ／ (3) レポートと progress-log の 2 ファイルをコミットして push する |

---

## 0. 要旨（5 行以内）

1. アプリの版は `internal/api/health/handler.go:11` の手書きの定数 `Version = "0.1.0"` だけで、タグ ・配布物の名前 ・`web/package.json`（`"0.1.0"`）とは結ばれていない。README は「0.2.0（2026-09-29）」と書いているが、基準コミットの定数は `0.1.0` のままである。
2. 今のアプリが外へ出る通信は、Go 側 ・フロント側とも見つからなかった。唯一の HTTP クライアントは二重起動の判定で自分自身（`127.0.0.1`）の `/api/health` を叩くものである。フロントの `fetch` はすべて同一オリジンの相対パスである。CSP ヘッダは付けていない。
3. GitHub の公開仕様（OpenAPI 記述）では、`GET /repos/{owner}/{repo}/releases/latest` は「下書きでも前リリースでもない最新の公開リリース」を返す。認証なしの上限は発信元の IP ごとに 1 時間 60 回である。
4. 「知らせ」の既存の型は 3 つある。バナー 3 種（ゲーム更新 ・データ移行 ・初回案内）、トースト（sonner）、起動時のダイアログ（Windows の MessageBox ・他 OS は stderr）である。「この版は知らせない」に近い先例として、サーバ側の告知ファイル `.game-update-notice.json` がある。
5. 構想の「②」という番号は、`combmgr-update-strategy.html` の中ではリリースの 3 区分の「② SF6 追従」を指す。更新通知の中身は同書 §12（方式 B）と §16-04 にある（§6-1）。

---

## 1. 調べ方

### 1.1 読んだ範囲

- 指示書 §3.1 の必読 4 本
  - `docs/human-notes/future-notes/combmgr-update-strategy.html`（全体。タグを外して読んだ）
  - `docs/handover/m42-close-report.md`（全体）
  - `docs/design/02-architecture.md`（§3.1 ・§3.2 ・§4.4 ・§11 の見出しと該当行）
  - `docs/process/public-release-runbook.md`（版 ・タグの記録行）
- 実コード
  - `internal/api/health/handler.go`、`cmd/tacpendium/{main,instance,notify,tray,startup_schema}.go`
  - `internal/api/middleware/cross_origin.go`、`internal/api/notice/*.go`、`internal/infra/datadir/{notice,game_update_notice}.go`
  - `internal/desktop/*.go`、`internal/config/config.go`
  - `web/src/features/config/SettingsHeaderInfo.tsx`、`web/src/pages/HealthCheckPage.tsx`、`web/src/features/game-update/GameUpdateBanner.tsx`、`web/src/features/onboarding/OnboardingBanner.tsx`、`web/src/App.tsx`（Toaster）、`web/src/lib/api-client.ts`、`web/index.html`
- リリース
  - `.github/workflows/release.yml`、`scripts/release-targets.sh`、`scripts/sync-public-snapshot.ps1`（`PublicVersion` の扱い）、`Makefile`
- 利用者向け文書
  - `README.md`、`README.en.md`、`docs/usermanual/dist-readme.txt`、`docs/usermanual/tacpendium-readme.html`
- 台帳
  - `web/CLAUDE.md` §1（ブラウザストレージ）、`docs/handover/followup-backlog.md` の `app-version-single-source` 行、`docs/instructions/phase5-overview.md` `M43` の射程 6
- 先行調査
  - `docs/progress/M41-RESEARCH-01-report.md` の版と通信の記述（`:423` ・`:694`）。本調査では、その記述が今のコードとずれていないかを確かめ直した（§6-3）。

### 1.2 使ったコマンド（代表。すべて読み取り）

```bash
# 版
grep -rn 'health\.Version\|api/health\|\bversion\b' (docs・node_modules 除く)
grep -rn '0\.1\.0' web/e2e web/src internal cmd
grep -nE 'v?0\.[0-9]+\.[0-9]+' README*.md docs/usermanual/ docs/process/public-release-runbook.md web/package.json
grep -rn 'ldflags|-X main|-X github' (リポ全体)
git log --oneline -- internal/api/health/handler.go web/package.json README.md
ls .git/refs/tags ; cat .git/packed-refs   # タグの有無

# 通信（Go）
grep -rnE 'net\.Dial|net\.Lookup|http\.(Get|Post|Head)\(|&http\.Client|http\.DefaultClient|http\.NewRequest|websocket|smtp|os/exec|exec\.Command' cmd internal
grep -rn '"https?://' cmd internal
# 通信（フロント）
grep -rnE 'https?://|fetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|serviceWorker|axios' web/src web/index.html web/vite.config.ts web/public（テスト除く）
# CSP ・セキュリティヘッダ
grep -rnE 'Content-Security-Policy|CSP|Secure\(|SecureWithConfig|X-Frame|Referrer-Policy' cmd internal（テスト除く）
```

### 1.3 参照した外部の文書

| 出典 | 取り方 | 使った箇所 |
|---|---|---|
| `https://raw.githubusercontent.com/github/rest-api-description/main/descriptions/api.github.com/api.github.com.yaml`（GitHub 公式の OpenAPI 記述） | scratchpad へ取得して grep（リポ外の一時領域） | B-2（`releases/latest` ・`releases` ・`release` スキーマ） |
| `https://raw.githubusercontent.com/github/docs/main/content/rest/using-the-rest-api/rate-limits-for-the-rest-api.md` | WebFetch | B-2（上限のヘッダ ・超過時の状態コード） |
| `https://raw.githubusercontent.com/github/docs/main/data/reusables/rest-api/primary-rate-limit-unauthenticated-users.md` | WebFetch | B-2（認証なしの上限値） |
| `https://raw.githubusercontent.com/github/docs/main/content/rest/using-the-rest-api/best-practices-for-using-the-rest-api.md` | WebFetch | B-2（条件付き要求と 304） |
| `https://raw.githubusercontent.com/github/docs/main/content/rest/using-the-rest-api/getting-started-with-the-rest-api.md` | WebFetch | B-2（`User-Agent` ・`Accept`） |

- `docs.github.com` は、このセッションの外向き通信の制限（egress proxy）で遮断された。上の表は、同じ文書の源泉である公式リポ `github/docs` と `github/rest-api-description` の生ファイルで代えた。WebFetch は要約する道具なので、引用として扱えるのは OpenAPI の YAML から grep した部分（§3 B-2 の逐語）だけである。
- `api.github.com` への要求は、合意（未決事項 1）のとおり 1 回も出していない。⇒ 実際の応答ヘッダ（CORS の `Access-Control-Allow-Origin` 等）は「確認不能」とした（B-4）。

---

## 2. A 版の事実

### A-1 アプリが自分の版をどこで持つか

| 場所 | 値 | 結び付き |
|---|---|---|
| `internal/api/health/handler.go:10-11` | `// Version はバイナリバージョン。M1 では固定文字列、ビルド時上書き対応は将来検討。` ／ `const Version = "0.1.0"` | `const` なので `-ldflags -X` で上書きできない（Go の `-X` は string の var にしか効かない）。 |
| `web/package.json:3` | `"version": "0.1.0"` | Go 側からも画面からも読まれていない（`grep` で参照なし）。 |
| `Makefile:66,70` | `WINDOWS_GUI_LDFLAGS := -H=windowsgui` のみ | 版を埋め込む `-X` は無い。darwin ・linux のレシピ（74 ・78 行）は `-ldflags` 自体を持たない（`M41-RESEARCH-01` の記述と一致）。 |
| `scripts/release-targets.sh` | アーカイブ名 `tacpendium-windows-amd64.zip` ・`tacpendium-darwin-arm64.tar.gz` ・`tacpendium-linux-amd64.tar.gz` | アーカイブ名にも中の実行ファイル名にも版を含まない。 |
| `.github/workflows/release.yml:74-77,408-419` | `on.push.tags: 'v*'` ／ `gh release create "$TAG" --title "$TAG"` ／ `*-rc*` ・`*-beta*` ・`*-alpha*` は `--prerelease` | タグ名がリリースの名前になる。`Version` 定数とタグ名を照合する段は無い（`grep 'health/handler\|Version ='` の当たりは `.github` ・`scripts` ・`Makefile` に 0 件）。 |
| `scripts/sync-public-snapshot.ps1:90,409-414,612-614` | `-PublicVersion` 引数 | 公開同期のコミットメッセージに版名を載せるためだけに使う。ソースの定数は書き換えない。 |
| `README.md:35,42` ／ `README.en.md:35,42` | 「0.2.0（2026-09-29）」 ・「0.1.0（2026-09-21）初回公開」 | 手で書いた記述（`70df4f5` `docs(M43-02): … 0.2.0 と明記`）。 |

`Version` の参照元（テストを除く）は次のとおり。

| 参照元 | 使い方 |
|---|---|
| `cmd/tacpendium/main.go:542` | 起動ログに `slog.String("version", healthapi.Version)` |
| `cmd/tacpendium/main.go:603` | `e.GET("/api/health", healthapi.Handler)`。認証を素通しするルートで、`/api` グループの外にある（`main.go:639` のコメント） |
| `cmd/tacpendium/instance.go:33-56` | 二重起動の判定。応答が `status` と `version` の 2 キーだけで、`status=="ok"` かつ `version` が空でないことを「同じアプリ」の条件にしている。値そのものは比べない |
| `web/src/features/config/SettingsHeaderInfo.tsx:22-39` | 設定画面の先頭に「バージョン: x.y.z」を出す（`M48-04` ・`CHANGE-251`）。取得に失敗すると `...` のまま（`.catch(() => {})`） |
| `web/src/pages/HealthCheckPage.tsx:17-41` | `/health` ページに出す |

- テストに固定値の `"0.1.0"` がある。`cmd/tacpendium/instance_test.go:36,57` は疑似サーバの応答として使っており、定数とは結ばれていない。E2E（`web/e2e`）とフロントのテストに `0.1.0` は 0 件である。
- 追跡の行: followup `app-version-single-source`（`followup-backlog.md:2783`・割付 `M43`・未着手）と `phase5-overview` `M43` の射程 6。
- `M41-RESEARCH-01`（`:423`）が挙げた設定画面の表示箇所 `SettingsSectionDetails.tsx` は、今は存在しない。`M48-04` で `SettingsHeaderInfo.tsx` へ移った（§6-3）。

### A-2 版の書式と比べ方の前提

- タグの書式: `v` 付き。`release.yml` の契機は `v*`。runbook の実績は `v0.1.0-rc.1`（C-1）と `v0.1.0`（D-1）。rc は `-rc.N` の形である。
- アプリ内の版の書式: `v` なし（`"0.1.0"`）。README の表記も `v` なし（`0.2.0`）。⇒ タグ名（`v0.1.0`）とアプリの版（`0.1.0`）は `v` の有無が違う。
- 前リリース: `release.yml:410-413` は `-rc` ・`-beta` ・`-alpha` を含むタグを `--prerelease` で作る。`v0.1.0-rc.1` は Pre-release として公開された（runbook C-2）。
- 下書き: `release.yml` は `--draft` を使わない。CI から直接公開する。
- GitHub の「latest」の定義（B-2）は「下書きでも前リリースでもない最新の公開リリース」で、`created_at`（リリースに使ったコミットの日時）の順である。
- 版の付け方の規則: 構想 §04 は SemVer を「推奨だが決定は保留（急がない）」とし、SF6 の調整表記の併記（例 `v1.3.0 (SF6: 対応表記)`）を案として挙げている。設計書（`docs/design/`）に、アプリの版番号の規則を定めた節は見つからなかった（`grep -rniE "semver|セマンティック" docs/design/` で 0 件）。
- 比べる処理: アプリにもスクリプトにも無い。

### A-3 最初に通知が届くのはどの版からか

- `v0.1.0` のバイナリには、外へ版を問い合わせる処理が無い（B-1 のとおり外への通信が 0 件）。⇒ `v0.1.0` の利用者は、通知の機能が入った版へ少なくとも 1 回は手で上げない限り、通知を受け取らない。
- README は 0.2.0（2026-09-29）を「最近の更新」に載せている。基準コミットの `internal/` と `web/src/` にも更新通知の処理は無い。⇒ 0.2.0 が基準コミット以前のソースから作られているなら、0.2.0 の利用者も同じ条件になる。
- 0.2.0 のタグが実際に打たれたか、どのコミットから作られたかは確認不能である。手元の `.git` にタグが無く（`.git/refs/tags` は空、`packed-refs` も無い）、`git tag` は権限で拒否され、公開リポ `plexiblinp/tacpendium` はこのセッションの GitHub の範囲外である。確かめるには、公開リポのタグ一覧かリリースページを見る必要がある。
- 旧版から新版へのデータの前進は `M42-04` の検査が守っている（`forward_compat_v010_test.go`。v0.1.0 = マイグレ最大版 9 から HEAD まで）。同ファイルの 39-40 行は「v0.1.0 の利用者が v0.2.0 を飛ばして来ることがある」と書いている。

---

## 3. B 通信の事実

### B-1 今のアプリは外へ通信しているか

探した範囲とパターンは §1.2 のとおりである。結果は次のとおり。

| 面 | 見つかったもの | 外へ出るか |
|---|---|---|
| Go ・HTTP クライアント | `cmd/tacpendium/instance.go:46` `&http.Client{Timeout: healthProbeTimeout}` → `http://127.0.0.1:<port>/api/health`（二重起動の判定） | 出ない（loopback） |
| Go ・`net.Dial` ・`net.Lookup` ・`websocket` ・`smtp` | 0 件 | ― |
| Go ・外部 URL のリテラル（テストを除く） | `main.go:789,800,934,968-981`（`http://localhost` ・`127.0.0.1` ・LAN の IP で自分の URL を組む）、`internal/service/config/service.go:383`（LAN の URL を組む） | 出ない（自分の URL の文字列を作るだけ） |
| Go ・`os/exec` | `internal/desktop/desktop_{windows,other}.go`。既定ブラウザ ・ファイラの起動（`github.com/pkg/browser` へ委譲。`ValidateURL` で http/https だけを通す） | アプリ自身は通信しない。開いたブラウザが何を読むかは URL しだいである |
| Go の依存（`go.mod` の直接依存 7 本） | `toml` ・`migrate` ・`echo` ・`pkg/browser` ・`x/text` ・`lumberjack` ・`sqlite` | HTTP クライアントとして外へ出る用途の依存は無い |
| フロント ・`fetch` | `web/src/lib/api-client.ts:4-7`（`API_BASE = ""`・`credentials: "same-origin"`）ほか feature ごとの `fetch(path…)` がすべて `/api/...` の相対パス | 出ない（同一オリジン） |
| フロント ・`XMLHttpRequest` ・`WebSocket` ・`EventSource` ・`sendBeacon` ・`serviceWorker` ・`axios` | 0 件 | ― |
| フロント ・外部 URL のリテラル（テストを除く） | `web/src/lib/safe-url.ts:9-12`（http/https の判定だけ）、`web/vite.config.ts:16-25`（開発時のプロキシ先 `http://localhost`） | 出ない |
| `web/index.html` | 外部のフォント ・CDN ・スクリプトの読み込みなし（`/src/main.tsx` だけ） | 出ない |
| 利用者が入れたリンク（コンボの `link`） | 画面に `<a>` として出す（`safe-url.ts` で http/https のみ） | 利用者が押したときだけ、ブラウザが遷移する（アプリからの取得ではない） |

- CSP ・セキュリティヘッダ: `Content-Security-Policy` ・`echo` の `Secure` ミドルウェア ・`X-Frame-Options` ・`Referrer-Policy` は、テスト以外のコードで 0 件だった。⇒ 今は、ブラウザ側で外部への `fetch` を制限する CSP は掛かっていない。
- 入口の検査（`M42-06`）: `internal/api/middleware/cross_origin.go:14-35` は、外から入ってくる書き込み系の要求（GET ・HEAD ・OPTIONS 以外）を `net/http.CrossOriginProtection` で判定する。外へ出る通信には関わらない。
- CORS: `mw.CORS(origins)` の許可リストは `http://localhost:{port}` ・`http://127.0.0.1:{port}` と、LAN モードのときは LAN の IP（`main.go:968-981`）。これは入ってくる要求に対するものである。
- 先行の記述との照合: `M41-RESEARCH-01` の軸 D も「外部送信なし」と記録している（`progress-log.md:1325`）。本調査の結果と一致する。

### B-2 版の取得先の候補の公開仕様

| 候補 | 事実 | 出典 |
|---|---|---|
| GitHub REST `GET /repos/{owner}/{repo}/releases/latest` | 逐語「View the latest published full release for the repository. The latest release is the most recent non-prerelease, non-draft release, sorted by the `created_at` attribute. The `created_at` attribute is the date of the commit used for the release, and not the date when the release was drafted or published.」。応答は `200`（`release` スキーマ）と `404`（`not_found`） | OpenAPI 記述 54652 行〜 |
| 同 `release` スキーマの必須項目 | `tag_name`（例 `v1.0.0`）・`name` ・`html_url` ・`draft` ・`prerelease` ・`published_at` ・`created_at` ・`assets` ・`tarball_url` ・`zipball_url` ほか。`body`（本文）は任意項目で nullable。`immutable` という項目もある | OpenAPI 記述 `components.schemas.release` |
| GitHub REST `GET /repos/{owner}/{repo}/releases` | 逐語「Information about published releases are available to everyone. Only users with push access will receive listings for draft releases.」 | OpenAPI 記述 54310 行〜 |
| 認証なしの上限 | 逐語「The primary rate limit for unauthenticated requests is 60 requests per hour.」「Unauthenticated requests are associated with the originating IP address, not with the user or application that made the request.」 | `github/docs` の reusable（WebFetch の要約内の引用） |
| 上限のヘッダ ・超過時 | `x-ratelimit-limit` ・`x-ratelimit-remaining` ・`x-ratelimit-used` ・`x-ratelimit-reset` ・`x-ratelimit-resource`。超過すると `403` または `429` | `rate-limits-for-the-rest-api.md`（WebFetch の要約） |
| 条件付き要求 | 「Making a conditional request does not count against your primary rate limit if a `304` response is returned and the request was made while correctly authorized with an `Authorization` header.」⇒ 304 が上限に数えられない扱いは、認証付きの要求に限る記述である | `best-practices-for-using-the-rest-api.md`（WebFetch の要約内の引用） |
| ヘッダの要件 | 「Requests with no `User-Agent` header will be rejected.」。`Accept: application/vnd.github+json` を渡すよう案内している | `getting-started-with-the-rest-api.md`（WebFetch の要約内の引用） |
| Web ページ `https://github.com/<owner>/<repo>/releases/latest` | README が「最新版のページ」としてすでにこの URL を案内している（`README.md:56`）。ブラウザで開くと最新のリリースのページが出る | README（利用者の導線の事実。API ではない） |
| 静的なファイル（例: 公開リポに版を書いたファイルを置き、raw で読む） | 今のリポに、その用途のファイルは無い（`release.yml` ・`sync-public-snapshot.ps1` の成果物にも無い）。raw 配信の上限や仕様は確かめていない | 確認不能（公開仕様を取得していない） |

- 取得先の owner/repo: 利用者向けの URL はすべて `plexiblinp/tacpendium`（README ・`dist-readme.txt`）。開発リポは `plexiblinp/combomgr`（非公開）で、`release.yml` は公開リポでだけ走る（`if: github.event.repository.private == false`）。⇒ Releases が在るのは公開リポの側である。
- Go のモジュールパスも `github.com/plexiblinp/tacpendium` である（import 文）。

### B-3 オフライン ・社内の網 ・LAN 公開のとき

- 今は外へ通信しないので、「取得に失敗したとき」の処理はまだ無い。
- 失敗を見せる既存の型（取得先はすべて自分のサーバ）は次のとおり。
  - `GameUpdateBanner.tsx:33-50`: 取得に失敗すると「0 件」とみなさず、赤い帯に `gameUpdate.noticeError` と「再試行」を出す（コメント「失敗を黙って消さない」。先例 `combo-list-setup-count-hides-fetch-failure`）。
  - `SettingsHeaderInfo.tsx:28`: 版の取得に失敗しても何も出さず、`...` のまま。
  - 起動時の失敗（`M42-02`）: `cmd/tacpendium/notify.go`・`startup_schema.go`。Windows は `MessageBox`（`desktop.Alert` ・`Confirm`）で、原因ごとに手順を出す。他 OS は stderr へ出す（`desktop_other.go:16-25`）。これは起動を止める失敗の型である。
- LAN の設定: `DES-002` §3.2（`local` ＝ `127.0.0.1:PORT` が既定、`lan` ＝ `0.0.0.0:PORT`）。指示書が挙げた `DES-002` §8 は「認証・ユーザー管理」の節で、LAN の設定は §3.2、入口の検査は §4.4 にある（§6-4）。
- LAN モードでは、スマホなど別の端末のブラウザが PC のサーバを開く（`main.go:934` で LAN の URL を組む）。フロントから外へ取りに行く形なら、要求を出すのは各端末のブラウザで、B-2 の IP ごとの上限は各端末の回線の外向き IP に数えられる。サーバから取りに行く形なら、要求を出すのは PC 1 台である（仕組みから導いた事実）。
- プロキシ: `instance.go:46` の `http.Client` は `Transport` を指定しないので、Go の `http.DefaultTransport`（`ProxyFromEnvironment`＝`HTTP_PROXY` ・`HTTPS_PROXY` ・`NO_PROXY` を読む）を使う。アプリ独自のプロキシ設定は `config.toml` に無い（`[server]` ・`[database]` ・`[logging]` ・`[security]` ・`[defaults]` の 5 節。`internal/config/config.go:64-110`）。社内の網で実際に届くかは確認不能（実機が要る）。

### B-4 フロントから出すか、サーバから出すかで変わる事実

| 観点 | フロント（ブラウザ）から | サーバ（Go）から |
|---|---|---|
| CSP | 今は CSP が無いので止められない（B-1）。将来 CSP を足すと `connect-src` に外部ホストが要る | CSP は関係しない |
| CORS（取得先の側） | ブラウザが外部 API の CORS ヘッダを見る。`api.github.com` の実際の応答ヘッダは、叩かない合意のため確認不能 | CORS は関係しない（ブラウザではない） |
| 入口の検査（`M42-06`） | 外への要求には掛からない（入ってくる書き込みだけを見る） | 同左。フロントからサーバへの問い合わせ（GET）を足すなら、GET は `CrossOrigin` を常に通る（`cross_origin.go:19`） |
| 認証 | `/api` の外の外部ホストへ直接行くので、アプリの認証（`mw.Auth`）は関係しない | 新しいルートを `/api` グループに置けば `mw.Auth` ・`mw.UserContext` を通る（`main.go:596-601`）。`/api/health` は素通しである |
| プロキシ | ブラウザ（OS）のプロキシ設定に従う | 環境変数のプロキシに従う（B-3） |
| 通信の主体と回数 | 画面を開いた端末ごとに出る（LAN の端末も） | PC 1 台から出る |
| 見えるもの | 利用者のブラウザの開発者ツールで見える | ログ（`slog`・lumberjack）に書ける |
| 依存 | 標準の `fetch` のみ | 標準の `net/http` のみ（`M42-06` と同じく新規依存 0 で済む形がある。`AGENTS.md` §6 の提案は、依存を足す場合に要る） |

---

## 4. C 見せ方の事実

### C-1 今の画面で「知らせ」を出している所

| 部品 | 置き場 | 出す面 | 消し方 ・抑え方 | 状態の持ち場 |
|---|---|---|---|---|
| `GameUpdateBanner` | `web/src/features/game-update/GameUpdateBanner.tsx` | `HomePage` ・`ComboListPage`（640px 以上では `HomePage` を描かないため 2 か所。コメント `:12-15`） | 「延期」＝この版のあいだ出さない（`postponedForVersion === currentDataVersion` のとき出さない） | サーバの告知ファイル `.game-update-notice.json`（`internal/infra/datadir/game_update_notice.go:15`） |
| `DataMigrationBanner` | `web/src/features/data-migration/DataMigrationBanner.tsx` | `HomePage` ・`ComboListPage` | ack（`POST /api/notices/data-migration/ack`） | サーバの告知ファイル `.migration-notice.json`（`internal/infra/datadir/notice.go:14`） |
| `OnboardingBanner` | `web/src/features/onboarding/OnboardingBanner.tsx` | `HomePage` | ×で閉じる | `localStorage` `onboarding-seen-v1`（台帳 #3） |
| トースト（sonner） | `web/src/components/ui/sonner.tsx` ・`App.tsx:66-71`（`position="top-center"`・`closeButton`） | 全画面 | 自動で消える ・× | なし（一時） |
| 設定画面の版の表示 | `web/src/features/config/SettingsHeaderInfo.tsx`（`M48-04`） | 設定画面の先頭 | ― | `/api/health` |
| `/health` ページ | `web/src/pages/HealthCheckPage.tsx` | 専用ページ | ― | `/api/health` |
| 起動時のダイアログ（`M42-02`） | `cmd/tacpendium/notify.go` ・`startup_schema.go` ・`internal/desktop` | Windows は `MessageBox`、他 OS は stderr | 起動のたび | なし |
| トレイのメニュー | `cmd/tacpendium/tray.go:92-103` | Windows の通知領域 | ― | 項目は「開く」「設定」「設定の場所」「ログの場所」「DB の場所」「終了」の 6 つ。通知（バルーン等）の処理は無い |

- 告知の API は `internal/api/notice/`（`routes.go` の `RegisterRoutes` ・`RegisterGameUpdateRoutes`）。どちらも `/api` グループの下で、認証の保護を受ける（`main.go:636-660`）。
- 文言の置き場: `web/src/locales/ja.json` ・`en.json`（`gameUpdate.*` ・`settings.info.version` 等）。Go 側の起動時の文言は、コードに日英を並べて書いている（`startup_schema.go`）。

### C-2 利用者の設定を保存する所

| 保存先 | 内容 | 「通知を切る」「この版は知らせない」を置く場合の事実 |
|---|---|---|
| サーバの設定 `config.toml` | 5 節（B-3）。更新や通知の項目は無い | 項目を足すと `internal/config` ・設定 API ・`config.toml.example` に波及する。LAN では全端末に共通の値になる |
| サーバの告知ファイル（データディレクトリ直下） | `.migration-notice.json` ・`.game-update-notice.json` | 先例がある。`GameUpdateResponse.PostponedForVersion` は「この版のあいだは出さない」を版の文字列で持ち、版が上がれば抑止が外れる（`game_update.go:33-37`）。コメント（`main.go:647-648`）は「マイグレもブラウザストレージ台帳も消費しない = CHANGE-162 §2.3」と書いている。LAN では 1 人の延期が全員に効く（`GameUpdateBanner.tsx:17-19`） |
| ブラウザの保存（`web/CLAUDE.md` §1 台帳） | 実装済み 12 キー（#2 は未実装。#1〜#13） | 台帳に更新通知のキーは無い。`AGENTS.md` §10.X により、新しいキーは CHANGE（または addendum）で台帳へ足してから使う。検査は `scripts/check-browser-storage-keys.sh`。端末ごと ・ブラウザごと ・origin ごと（`localhost` 固定＝`DES-002` §3.1 `:163`）の値になる |
| DB | 利用者（`users`）に通知の設定の列は無い。`User` は `id` ・`name` ・`password_hash` ・`main_character_id` ・`created_at`（`internal/model/user.go:11-16`） | 列を足すとマイグレになる（`AGENTS.md` §9 の Plan Mode 必須の対象）。利用者ごとの値になる |

- 構想 §12 の「更新するのはオーナーのみ（ゲストは不要）」について: 今のアプリに、オーナー ・ゲスト ・管理者の区別は無い（`users` に役割の列が無く、`grep -i 'owner\|role\|is_admin'` で 0 件）。認証は `config.toml` の `password_enabled` だけである。

### C-3 更新の手順を利用者に案内する既存の文書

| 文書 | 該当箇所 | 内容 |
|---|---|---|
| `README.md` | `:44` ・`:48` ・`:56` ・`:68` | Releases ページへのリンク、「最新版のページ」（`/releases/latest`）、「新しい版が出たときも、同じ手順でダウンロードして展開してください。」 |
| `README.en.md` | `:44` ・`:68` | 同じ内容の英語（「When a new version is released, download and extract it in the same way.」） |
| `docs/usermanual/dist-readme.txt`（配布物の `README.txt` の正本） | `:221-225` | 「アプリを更新する際は、実行ファイルのみ差し替えてください（データベースは上記の場所に、config.toml は起動フォルダに残るため、そのまま引き継げます）。新しい版がデータの形を更新するときは、更新する前に自動で控えを取ります（3 つまで残ります）。」 |
| `docs/usermanual/dist-readme.txt` | `:61` | ウイルス対策の除外の前に、ファイルを公式の Releases ページと照合するよう案内している |
| `docs/usermanual/tacpendium-readme.html`（操作説明書） | `:338` ・`:346` ・`:1129-1170` | 自動の控え（更新前）、新しい版のデータを旧版で開けないときの案内、付録「困ったとき」の起動時の案内。新しい版の入手方法そのものは書いていない（`grep '新しい版\|バージョンアップ'` の当たりはデータの控え ・互換の文脈だけ） |
| リリースページ本文 | `scripts/generate-release-notes.sh` が生成する | SHA-256 ・`gh attestation verify` の手順を含む（runbook C-2） |

---

## 5. D 構想との突き合わせ

`combmgr-update-strategy.html` のうち、アプリ本体の更新の知らせに関わる項目を並べる（§12 ・§16-04 が中心。関連する §04 ・§06 ・§13 も含めた）。

| # | 構想の項目（節） | 今の実装 ・設計書 | 区分 |
|---|---|---|---|
| 1 | 方式 B「更新通知のみ。新版を通知し公式ページへ誘導。実コードは自動取得しない」を「公開後の基本」とする（§12） | 実装なし。設計書にも更新通知の節は無い（`DES-002` ・`REQ-001` ・`DES-005` ・`SUPP-001` を `grep '更新通知'` で 0 件） | 無い |
| 2 | 方式 A「完全手動」＝「先行リリースはこれで十分」（§12） | 今の状態がこれである（README の「同じ手順でダウンロード」） | 在る |
| 3 | 方式 C「通知＋DL 補助」・方式 D「完全自動（基本やらない）」（§12） | どちらも実装なし（指示書 §1.3 の射程外。自動更新の処理は見つからなかった） | 無い |
| 4 | 誘導先 URL をアプリにハードコードする（サーバから動的に受け取らない）（§12） | アプリのコードに公開リポの URL は無い（B-1）。README ・`dist-readme.txt` には `https://github.com/plexiblinp/tacpendium/releases` が在る | アプリには無い（文書には在る） |
| 5 | 版の取得元を固定する（GitHub Releases API）（§12） | 実装なし。公開仕様は B-2 | 無い |
| 6 | HTTPS（§12） | 外への通信が無いので該当なし。`desktop.ValidateURL` は http と https を通す | 無い |
| 7 | DL 後の SHA256 の検証を案内する（§12） | 在る（リリース本文 ・`dist-readme.txt` ・README の `.sha256` の説明。`M36-02`） | 在る |
| 8 | 「公式はここ」と明示する（§12） | README ・`dist-readme.txt:61` に公式の Releases ページの記述が在る。アプリの画面には無い | 文書には在る |
| 9 | 更新はポータブル版のファイル差し替え（新 exe に置き換えるだけ）（§12） | `dist-readme.txt:221-222`「実行ファイルのみ差し替えてください」。データは `%APPDATA%\tacpendium\` 等の別の場所（`dist-readme.txt:209-215`） | 在る |
| 10 | 版の確認は GitHub Releases API（追加インフラ不要 ・無料）（§12） | 実装なし | 無い |
| 11 | 確認は任意で無効化可能に（オフライン動作を尊重）（§12） | 設定の項目なし（C-2） | 無い |
| 12 | 更新するのはオーナーのみ（ゲストは不要）（§12） | 役割の区別が無い（C-2） | 無い（前提になる概念も無い） |
| 13 | 情報は自動取得してよいが、実行コードは人間を経由（§16-04） | 自動取得の処理が無い | 無い |
| 14 | アプリ本体の版と SF6 の調整表記の併記（§04） | アプリの版は `0.1.0` の定数だけ。SF6 のデータ版は `games.current_data_version`（`YYYY.MM.DD.NN`・`GET /api/notices/game-update` で返す）。併記する画面は無い | 部品は在る（併記は無い） |
| 15 | 新 → 旧は担保しない。利用者には「動く可能性があるかも」程度の通知（§06） | 新しい版で使ったデータを旧版で開くと、起動時に「このデータは、より新しい版の Tacpendium で更新されています」と出して止まる（`startup_schema.go:429` ・説明書 `:1169-1170`）。構想の「動く可能性があるかも」より強い（止まる）挙動である | 在る（構想と挙動が違う） |
| 16 | マイグレ前の自動バックアップ ・手動バックアップ（§13） | 在る（`M42-02` ・`M42-03`） | 在る |

---

## 6. 想定外の発見 ・矛盾の事実

1. 構想の番号と指示書の番号が合っていない。指示書は「アップデート戦略②（アプリ本体の更新通知）」「`M42` が取ったのは①＝安全網」と書く。構想の HTML で丸数字が付いているのは §03「リリースの 3 区分」だけで、① 脆弱性対応 ・② SF6 追従 ・③ 機能追加 である。更新通知は §12 の方式 B、安全網は §13 と §07 にあり、どちらにも丸数字は無い。⇒ 「①」「②」は構想の外（`phase5-overview` ・`M42-overview` の側）で付けた呼び名である（`phase5-overview:116,140,208`）。
2. README の版と、アプリが名乗る版が一致していない。`README.md:35` は「0.2.0（2026-09-29）」と書くが、基準コミット `03b13cb` の `handler.go:11` は `"0.1.0"` のままで、`web/package.json:3` も `"0.1.0"` である。⇒ 0.2.0 がこのソースから作られていれば、設定画面 ・`/health` ・起動ログは `0.1.0` と出す。0.2.0 のタグが実際に打たれたか、どのコミットから作られたかは確認不能（A-3）。`progress-log.md:1808` に「公開日がずれたら 0.2.0 の日付を直す」とあり、2026-09-29 の時点では公開の予定の記述である。
3. `M41-RESEARCH-01` の記述の一部が古くなっている。`M41-RESEARCH-01-report.md:423` は版の表示箇所を `web/src/features/config/SettingsSectionDetails.tsx:18,30-31` と書くが、このファイルは今は無く、`M48-04`（`CHANGE-251`）で `SettingsHeaderInfo.tsx` へ移った。版の定数と `-ldflags` についての記述（`:694`）は今のコードと一致する。
4. 指示書の節の指定が実際の節とずれている。指示書 §3.1 と B-3 は `DES-002` の「§8（セッション ・入口の検査）」と「§8 の LAN の設定」を挙げるが、`DES-002` §8 は「認証・ユーザー管理」である。LAN の設定は §3.2（`:165-`）、入口の検査（`CHANGE-250`）は §4.4（`:941-`）にある。§11（配布）は指示書のとおりである。
5. 構想の HTML は、ライセンスを「MIT ライセンスと一貫」（§09）・「MIT+注意事項」（§15）と書いている。実際のライセンスは三層（本体 AGPL-3.0-or-later ・ゲームデータ CC BY-SA 4.0 ・開発運用の文書 MIT。`dist-readme.txt` のライセンスの節・`LICENSE`）である。構想の見出しは「DRAFT」で、`phase5-overview` §2.3 は構想を「決定ではない」としている。
6. `SettingsHeaderInfo.tsx:28` は版の取得に失敗しても何も出さず `...` のままにする。同じ面の近くにある `GameUpdateBanner` は「失敗を黙って消さない」を明示している。両者の失敗の出し方が違うという事実である。
7. 条件付き要求（ETag）で上限を節約できるという GitHub の記述は、認証付きの要求に限っている（B-2）。構想 §12 は「追加インフラ不要 ・無料」とだけ書いており、認証なしの上限（IP ごとに 1 時間 60 回）には触れていない。
8. 自動更新（指示書 §1.3 により 1 行だけ）: 自動でダウンロードして置き換える処理は、コード ・スクリプトのどこにも無い。構想 §12 は方式 D を「基本やらない」としている。
9. `SECURITY.md:6` ・`README.md:112` ・`dist-readme.txt:246` は「インターネットへ直接公開しないこと」と書いている。これは入ってくる通信（公開）についての記述で、外へ出る通信について書いた利用者向けの文書（プライバシーの説明等）は見つからなかった（`grep 'プライバシー\|外部送信\|送信しない'` の当たりは無関係の 2 件だけ）。

---

## 7. 要決定事項（開発者が決めること。推奨は書かない）

1. 版の問い合わせを誰が出すか（フロント ・サーバ）。関係する事実は B-4 と B-3（LAN の端末ごとか PC 1 台か）。
2. 版をどこから取るか（GitHub REST の `releases/latest` ・公開リポに置く静的なファイル ・その他）。関係する事実は B-2 と、静的ファイルの仕様が確認不能であること。
3. いつ確かめるか（起動時 ・画面を開いたとき ・設定画面を開いたとき ・定期 ・手動のボタン）と回数。関係する事実は、認証なしの上限（IP ごとに 1 時間 60 回）である。
4. 何を見せるか（バナー ・トースト ・設定画面の版の横 ・トレイ ・起動時のダイアログ）と、そこから何へ誘導するか（`html_url` ・README の `/releases/latest` ・本文 `body` の表示）。関係する事実は C-1 と D の 4 ・8。
5. 「通知を切る」と「この版は知らせない」を持つか。持つならどこに置くか（`config.toml` ・サーバの告知ファイル ・ブラウザの保存〔台帳への登録が要る〕・DB〔マイグレ〕）。LAN で全員共通か端末ごとか。関係する事実は C-2。
6. 既定を「確かめる」にするか「確かめない」にするか（初めて外へ出る通信になる。B-1）。利用者への説明（プライバシー ・外への通信の記述）を文書に足すか。関係する事実は §6-9。
7. 版の正本をどうするか（手書きの定数を続けるか、ビルド時に埋め込むか）。followup `app-version-single-source`（`M43`）との順序も含む。関係する事実は A-1 と §6-2。`Version` が `const` なので、`-X` で埋め込むには `var` にする必要がある。`Makefile` の `-ldflags` は `windows_gui_link_test.go` の門と関わる（`followup-backlog.md:2611`）。
8. 比べ方（`v` の有無の扱い ・前リリースを通知に含めるか ・SemVer を採るか）。関係する事実は A-2（構想 §04 は SemVer を保留としている）。
9. 取得に失敗したとき（オフライン ・社内の網 ・上限超過の `403` ／ `429`）に何を出すか、何も出さないか。関係する事実は B-3（既存の 2 つの型）と §6-6。
10. 構想 §12 の「オーナーのみ」を扱うか。今のアプリには役割の概念が無い（C-2）。
11. 0.1.0 ・0.2.0 の利用者に、通知の機能が入った版へ上げてもらう最初の 1 回をどう届けるか（A-3。アプリの外の導線だけになる）。

---

*以上、M49-RESEARCH-01 調査レポート。*
