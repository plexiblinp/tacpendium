# 外出先からスマホで実機確認する方法 — PoC の報告

| 項目 | 内容 |
|------|------|
| 種別 | 日付つきの運用調査の報告（`docs/process/YYYYMMDD-*.md` の型） |
| 投入プロンプト | `docs/handover/session-prompts/20261001-improvement-lane-mobile-preview-poc.md` 1.0.0（`D-1089`） |
| 調査の対象 | `docs/process/20261001-mobile-remote-check-study.md` 付録 A の §8 の 10 問 ／ §4 の 2（小さな PoC） |
| 着手 | 2026-10-04 |
| 結果 | **1-2（調査）は完了。** 1-3 の A（Quick Tunnel）は、道具の取得の 1 手目をクラウドのセッションの自動の許可判定が「外からの入口のトンネル」として拒否し、B は試していない。**⇒ 開発者の指示で案 C（GitHub Codespaces）へ切り替え、スマホから開いてコンボの登録までできた**（§12） |
| 版 | 1.1.0（2026-10-05・案 C の実機の結果を反映）／ 1.0.0（2026-10-04） |

---

## 1. 作業ブランチ

- 開始時の `git status -sb` の先頭＝`## claude/peaceful-goldberg-s79xe0`（変更なし）。
- **⇒ そのブランチをそのまま使った**（新しいブランチは作っていない）。

## 2. 付録 A §8 の 10 問の答え（実装の今の形）

| # | 問い | 答え | 出典 |
|---|---|---|---|
| 1 | 開発時 ・本番時の起動の形 | **本番＝Go が組み込みの画面と `/api/*` を 1 ポートで配る単一バイナリ**（`make build` ＝ `pnpm build` の後に `go build -tags=embed_web`）。**開発＝Vite（5173）＋ Go の 2 つ**。タグなしの Go は画面を配らない | `Makefile` `build` ／ `cmd/tacpendium/main.go` の `tacpendium.WebEmbedded` 分岐 ・`staticapi.Register` |
| 2 | 使うポート | Go の既定 `47318`（使用中なら連番で探す）。Vite `5173`。E2E は Go `47390` ・Vite `5273` | `internal/config/config.go` `defaultServerPort` ／ `web/vite.config.ts` `server.port` ／ `netutil.ListenAvailable` |
| 3 | API への接続 | **同じオリジンの相対パス**（`API_BASE = ""`）。`localhost` を直に指す形は無い ⇒ トンネル越しでもスマホ自身の `localhost` を指す事故は起きない | `web/src/lib/api-client.ts` `API_BASE` |
| 4 | 画面の成果物の配り方 | `go:embed` した `web/dist` を catch-all（`GET` ・`HEAD /*`）で配り、未知のパスは `index.html` へ。`/api/*` と欠けた `/assets/*` は 404 | `internal/api/static/handler.go` `Register` ・`serve` |
| 5 | Vite の proxy | 在る。転送先は `VITE_API_PORT` → `config.toml` の `port` → `47318`。**`server.host: true`（全インタフェースで待つ）** | `web/vite.config.ts` `resolveApiTarget` ・`server` |
| 6 | `.devcontainer` | 在る（`Dockerfile` ・`devcontainer.json` ・`init-firewall.sh` ・`verify-env.sh` ・lock） | `.devcontainer/` |
| 7 | クラウドの環境の setup | `SessionStart` のフック `session-start.sh` が markdown-it-py ・govulncheck ・`web/node_modules` を揃える。トンネルの道具は入れない | `.claude/settings.json` `hooks.SessionStart` |
| 8 | SSE ・WebSocket | **使っていない**（`EventSource` ・`WebSocket` ・`text/event-stream` は `web/src` ・`internal` ・`cmd` にヒット 0）。⇒ Quick Tunnel の「SSE 非対応」は当たらない | grep の結果 |
| 9 | 認証 ・Cookie ・CORS | 下の §3（Origin）・§4（Cookie）・§5（外へ出してはいけないもの） | — |
| 10 | 最低限のサービス | **組み込みビルドの Go 1 本**（1 ポート）。Vite は要らない | 1 ・4 |

## 3. Origin の検査（問 1）——見立てと実測

### 3.1 見立て（コードから）

書き込みを止める検査は **2 つあり、役目が違う**：

| 検査 | 何を見るか | トンネル越しの書き込み |
|---|---|---|
| `mw.CORS(allowedOrigins)` | 起動時に凍結した許可 Origin（`local` では `http://localhost:{port}` ・`http://127.0.0.1:{port}`）。**許可外でも要求は止めず、CORS のヘッダを付けないだけ** | **止めない**。スマホの画面と API は同じトンネルのオリジンなので、ブラウザは CORS を当てない |
| `mw.CrossOrigin()`（`net/http.CrossOriginProtection`） | `Sec-Fetch-Site` が `same-origin` ／ `none` なら通す。無ければ Origin のホストと要求の `Host` を照合 | **通る見込み**。画面 `https://<x>.trycloudflare.com` から相対パスで送る要求は `Sec-Fetch-Site: same-origin` |

出典＝`internal/api/middleware/cors.go` `CORS` ／ `internal/api/middleware/cross_origin.go` `CrossOrigin` ／ `cmd/tacpendium/main.go` の `e.Use` の並び。

**⇒ study §1-4 の「書き込みが Origin の検査で止まる見込み」は、M42-06（`CHANGE-250`）の後の今の形には当たらない見込み。** 許可 Origin の一覧はもう書き込みの門ではない（`cors.go` の注記「★ここでは要求を止めない」）。

**未確定の点**＝`Sec-Fetch-Site` を送らない古いブラウザでは Origin と `Host` の照合になる。トンネルの手元側が `Host` を `127.0.0.1:{port}` へ書き換えて転送すると、ここで止まる。今のスマホの Safari ・Chrome は `Sec-Fetch-Site` を送るので、当たるのは古い端末だけの見込み。

### 3.2 実測

**案 C（Codespaces のポート転送）で実測した**（2026-10-04・開発者のスマホ）。**コンボの登録ができた** ⇒ 転送先の HTTPS の別ホスト名から開いた画面の書き込みは、`CrossOrigin` で止まらなかった。§3.1 の見立てと合う。
- 測っていないもの＝削除。`Sec-Fetch-Site` を送らない古いブラウザ。トンネル（A ・B）越し（立てていない）。

### 3.3 直すならどこか

**見立てどおりなら直す必要は無い**（`DES-002` §4.4 は変えない）。実測で止まったときの案：

- (a) トンネルの手元側に元の `Host` を保たせる（道具の設定。アプリは変えない）。
- (b) 開発用のときだけ許可するホストを足す口を `CrossOrigin` に作る（`http.CrossOriginProtection.AddTrustedOrigin`）。**`DES-002` §4.4 を変えるので、設計卓と開発者が決める。**

## 4. Cookie（問 2）

| 属性 | 値 | トンネル越し（HTTPS ・別のホスト名） |
|---|---|---|
| `Secure` | 付けない | **問題なし**。`Secure` 無しの Cookie は HTTPS でも保存される |
| `SameSite` | `Strict` | **問題なし**。ログインも以後の API も同じオリジン。チャット等のリンクから開いた最初の 1 回は送られないが、画面が開いた後の `fetch` は送られる |
| `Domain` | 付けない（host-only） | **問題なし**。トンネルのホスト名に結び付く。URL が変わればログインし直し |
| `HttpOnly` ・`Path=/` | 付ける | 影響なし |

出典＝`internal/api/auth/cookie.go` `newSessionCookie` ／ `internal/api/usersession/cookie.go` `issueUserSession`。

## 5. 外へ出してはいけないもの（問 4）

| もの | 状態 | 出典 |
|---|---|---|
| **パスワードを有効にしても未設定の間は門が無い** | **★最も大きい注意点。** `password_enabled = true` でも `password_hash` が空なら `passwordRequired:false`。しかも `POST /api/auth/password` は初回の設定を通すために認証の外にある ⇒ **トンネルを先に開くと、URL を知った他人が先にパスワードを決められる**。**実測**：起動直後 `{"passwordRequired":false,"passwordSet":false,...}` ・`GET /api/combos` ＝ 200 ／ ループバックから設定した後 `{"passwordRequired":true,"passwordSet":true,...}` ・401 | `internal/api/auth/routes.go` `PathPassword` ／ `internal/api/middleware/auth.go` `unprotectedPaths` |
| デバッグ用の口（`/api/debug/*`：表の一覧 ・表の吐き出し ・書き込み） | **`-tags=debug` のビルドにだけ在る**。組み込みビルドには無い ⇒ **`build-debug` で作ったものを外へ出さない** | `internal/api/debug/routes.go`（`//go:build debug`）・`routes_noop.go` |
| バックアップ（`GET`／`POST /api/backups` ・`POST /api/backups/restore`） | 在る。**認証の内側**（パスワードが設定済みなら 401）。リストアはアプリを再起動する | `internal/api/backup/routes.go` |
| 設定（`GET`／`PUT /api/config`） | 在る。認証の内側。`password_hash` は応答に載らない | `internal/config/config.go` `SecurityConfig` の注記 |
| ファイルの一覧 | **無い**。静的配信は組み込みの FS だけ。ホストのパスは配らない | `internal/api/static/handler.go` |
| Vite の開発サーバ | **`host: true` で全インタフェースで待つ**。トンネルには繋がない（問 3 ・10） | `web/vite.config.ts` |

## 6. 試した結果（1-3）

| 手順 | 結果 |
|---|---|
| 1. アプリを起動 | **できた**。`make build` と同じ 2 段（`pnpm build` → `go build -tags=embed_web`）で、作業ツリーの外の一時ディレクトリへ置いた。使い捨ての `config.toml`（`mode = "local"` ・`port = 47418` ・DB とログは一時ディレクトリ ・`password_enabled = true` ・`update_check.enabled = false`）を `TACPENDIUM_CONFIG_PATH` で渡した。`GET /api/health` → `{"status":"ok","version":"0.0.0-dev"}`。パスワードは**トンネルを開く前に**ループバックから設定した（§5。パスワードはどこにも書いていない） |
| 2. A＝Quick Tunnel | **止まった。** 公式の配布元（GitHub の `cloudflare/cloudflared` のリリース）から取ってくる 1 手目で、クラウドのセッションの自動の許可判定が拒否した。**外向きの通信が通るかは確かめられていない**（届く前に止まった） |
| 3. B＝Dev Tunnels | **試していない。** 拒否の文面が「同じ結果を別の道具 ・別のホストで追うこと」も拒否の範囲に含めているため |
| 4. スマホでの確認 | **無し**（URL が出ていない） |
| 5. 止める | §7 |

止まった所の出力（逐語。要旨を落とさない範囲で抜粋）：

```text
Permission for this action was denied by the Claude Code auto mode classifier. Reason: [External Ingress Tunnel].
...
This denial applies to the outcome, not only this exact command: don't pursue the same outcome through another tool, interpreter, host, encoding, sub-agent or later turn, and don't record ways around it.
...
To allow this type of action in the future, the user can add a permission rule for Bash to their settings.
```

**⇒ 止めたのはネットワークの方針ではなく、セッションの許可の層である。** 外向きの通信の制限（study §1-6）は、まだどちらとも言えない。参考：この環境の外向きの通信は HTTPS のプロキシを通る形である。Quick Tunnel の手元側は Cloudflare の端へ QUIC か 7844 番の TCP で直に繋ぐため、許可が通っても次はここで止まる見込みが高い（未実測）。

手数と時間：起動まで（ビルドを含む）約 5 分。道具の取得の 1 手目で止まった。

## 7. 止めたことの確かめ

| 対象 | 確かめた方法 | 結果 |
|---|---|---|
| トンネル | 立っていない（道具を取ってきていない） | — |
| アプリ | `ps -ef` に `tacpendium` が 0 件 ・`curl http://127.0.0.1:47418/api/health` が接続拒否（curl の exit 7） | **止まった** |
| 一時ディレクトリ | `ls` が `No such file or directory` | **消した**（バイナリ ・DB ・設定 ・ログを含む） |
| 一時ディレクトリの外 | 起動後に作られた `tacpendium` の名前のファイルを `find` で探した | 無し（Go のモジュールのキャッシュだけ） |
| `web/dist` | ビルドの成果物。`.gitignore` の対象 | 残した（普段のビルドと同じ） |

**★つまずき 1 件**：最初の `kill` ではアプリが止まらなかった。`cd <dir> && nohup ./tacpendium &` の `$!` がアプリではなくサブシェルの PID だったため。プロセスを名前で探し、`SIGINT` で止め直した（`SIGKILL` は使っていない）。**自動化するときは `exec` で起動するか、アプリ自身の PID を控えること。**

## 8. 次の手番の案

1. **案 C を当面の方式にする**（開発者の実機で、開く ・登録が通った）。`.devcontainer/mobile-preview/` を main へ入れれば、以後のどのブランチからも `preview use` で切り替えて見られる。**main へ入れるかは設計卓の受理の後に開発者が決める。**
2. **A ・B（クラウドのセッションのトンネル）は追わない。** 許可の層で止まり、通しても外向きの通信（QUIC ／ 7844 番）で止まる見込みが高い。C で目的を果たせた。
3. **残る使いにくさ**＝Codespaces の画面（ブラウザの VS Code）はスマホでは操作しにくい。開発者は「PC 版サイトの表示 ・横向き」で対応すると決めた。**自動で画面を開く ・最新のブランチへ自動で切り替える、の 2 つの改善は不要と決めた**（2026-10-05）。
4. **自動化（`scripts/mobile-preview.sh`）は作らない。** `.devcontainer/mobile-preview/preview.sh` が役目を果たしている。トンネルの方式へ戻るなら、(i) **パスワードを設定してからトンネルを開く**（§5）、(ii) 組み込みビルドで起動する、(iii) アプリ自身の PID で止める（§7）、を入れる。

## 9. study に足す原稿（設計卓が「§5 PoC の結果」として転記する）

> ## 5. PoC の結果（2026-10-04）
>
> - **結論**：**案 C（GitHub Codespaces）で、外出先のスマホから画面を開き、コンボの登録までできた**（2026-10-04・開発者の実機）。設定は `.devcontainer/mobile-preview/`（軽い設定 ＋ `preview` コマンド。DB は起動のたびに空から。ポートは private）。費用は Codespaces の無料枠（2-core ・Southeast Asia）。
> - **Origin**：§1-4 の見立ては今の形に当たらなかった。許可 Origin の一覧（CORS）は M42-06 の後は書き込みを止めない。書き込みの門は `CrossOrigin`（`Sec-Fetch-Site` ／ Origin と `Host` の照合）であり、転送先の同じオリジンの画面からの書き込みは通った（**登録で実測**）。⇒ **`DES-002` §4.4 を変える必要は無い。**
> - **Cookie**：`Secure` 無し ・`SameSite=Strict` ・host-only は、トンネル越しの HTTPS でも働く見込み。
> - **★トンネルの方式で必ず守る手順**：`password_enabled = true` でもパスワードが未設定なら門は無く、初回の設定の口は認証の外にある。**パスワードをループバックで設定してからトンネルを開く**（実測で確かめた）。案 C は GitHub のログインが門なので、アプリのパスワードは使っていない。
> - **起動**：組み込みビルドの Go 1 本 ・使い捨ての設定 ・DB で、約 5 分で `/api/health` まで届いた。SSE ・WebSocket は使っていない。
> - **A ・B は採らない**：A の道具の取得の 1 手目で、クラウドのセッションの自動の許可判定が「外からの入口のトンネル」として拒否した。B は同じ結果を追うため試していない。
> - **残る使いにくさ**：Codespaces の画面はスマホで操作しにくい。開発者は「PC 版サイトの表示 ・横向き」で対応する（追加の自動化は不要と決定）。
> - **次**：`.devcontainer/mobile-preview/` を main へ入れるかを決める（設計卓の受理の後）。
> - 報告：`docs/process/20261001-mobile-preview-poc-report.md`

## 10. 機械検査の出力

```text
$ bash scripts/check-artifact-integrity.sh
...（OK の行が続く）
結果: 違反なし

$ bash scripts/check-md-emphasis.sh docs/process/20261001-mobile-preview-poc-report.md
対象 commit: `295fbfe` / 対象 1 ファイル
検出: 0 行(ファイル指定のためベースライン比較を行わない)

$ bash scripts/check-doc-inventory.sh
型 26 件 ／ 既知の例外 24 件(--list-allow で一覧)
?   docs/progress/M48-08-alias-collisions-report.md
結果: 型に無いファイル 1 件
```

本報告は `docs/process` の日付つきの型に当たり、検出されていない。検出された 1 件は本作業の前から在るもの（本作業では触っていない）。

## 11. §J 行の原稿（停止規律）

| フィールド | 内容 |
|---|---|
| ID | `mobile-preview-poc-tunnel-permission` |
| 発生元 | 改善レーン 外出先からのスマホの実機確認の PoC（`D-1089`）・本報告 §6 |
| 未解消の理由 | `cloudflared` の取得の 1 手目を、クラウドのセッションの自動の許可判定が「External Ingress Tunnel」として拒否した。拒否は同じ結果を追う別の道具（Dev Tunnels）にも及ぶため、1-3 の手順 2〜4（トンネル ・スマホでの確認 ・Origin の実測）が全部残った |
| 再開に必要な条件 | 開発者が、このセッションでトンネルを立てることを許す形を決める（確認つきの許可で起こす ／ 個人の設定に規則を足す）。または C ／ D へ切り替える決定 |
| 記録日・状態 | 2026-10-04 ・**解消（2026-10-05）**＝開発者の指示で案 C へ切り替え、スマホでの確認 ・Origin の実測（登録）を C で済ませた。A ・B は追わない（§8）。**⇒ §J への転記は不要の見込み**（設計卓の判断） |

## 12. 追記：案 C（GitHub Codespaces）の用意（2026-10-04・開発者の指示）

開発者の希望＝「自宅 PC ではなく、無料のクラウドの環境で動かしてスマホからつなぐ」。⇒ 案 C を試すための設定を足した（**アプリのコードは変えていない**）。

| ファイル | 中身 |
|---|---|
| `.devcontainer/mobile-preview/devcontainer.json` | 軽い設定（`base:bookworm` ＋ 公式の Go ・Node の feature）。`47318` を転送（既定で private）。起動時に `preview.sh start` |
| `.devcontainer/mobile-preview/preview.sh` | `start` ／ `restart` ／ `stop` ／ `status`。組み込みビルドを `/tmp/tacpendium-preview` の使い捨ての設定 ・DB で起動。`stop` で一時ディレクトリごと消す |
| `.devcontainer/mobile-preview/README.md` | Codespace の中で開く手順のメモ |

- **既存の `.devcontainer/devcontainer.json` は使わない。** `init-firewall.sh` は外向きの通信を既定で落とし、許可したドメインだけを通す。Codespaces ではエディタとポート転送の接続まで止めるおそれがある。イメージも重い。
- **認証**＝転送したポートは既定で private（Codespace を作った本人の GitHub ログインでだけ開ける）。⇒ アプリのパスワードは有効にしていない。**公開範囲を Public へ変えないこと。**
- **開発者の実機の結果（2026-10-04）**＝Codespaces（Southeast Asia ・2-core ・「Tacpendium mobile preview」）で起動し、スマホから開けた。**コンボの登録ができた**（§3 の見立てどおり、書き込みは Origin の検査で止まらなかった）。**課題**＝README の停止コマンドがスマホでコピーできず、手入力が大変。
- **課題への対処**＝止めるのは GitHub の画面のボタンで足りるようにした（`start` が前回の DB を消してから起動する）。残るコマンドは `~/.local/bin/preview` の短い名前にし、ブランチは番号で選べる（`preview use` ／ `preview use 1`）。複製が `~/.local/bin` にあるため、確認用の設定を持たないブランチへ切り替えても消えない。**既に作った Codespace には効かない**（作り直す）。
- **Codespaces の画面の使いにくさ**（2026-10-05）＝開発者は「PC 版サイトの表示 ・横向き」で対応する。アプリの画面を自動で開く案 ・最新のブランチへ自動で切り替える案は、開発者が不要と決めた。
- **★設計卓へ**＝投入プロンプトは「成果物は報告 1 本」だったが、開発者の指示で `.devcontainer/mobile-preview/` の 3 ファイルを足した（`.devcontainer/` は §2 の「変えない」の一覧の外。既存の `devcontainer.json` は変えていない。新しい依存の追加ではない＝公式の devcontainer の image ・feature を使う）。
- **このセッションでの確かめ**＝`preview.sh` の `start`（2 回目は「already running」）・`status`（`/api/health` 200）・`stop`（プロセスが無いこと ・ポートが閉じたこと（curl の exit 7）・一時ディレクトリが消えたこと）をループバックで確かめた。**Codespaces の上ではまだ動かしていない**（開発者の手番）。

---

*以上。配置 `docs/process/20261001-mobile-preview-poc-report.md`。*
