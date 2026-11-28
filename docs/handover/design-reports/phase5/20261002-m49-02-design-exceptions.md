# 設計伝達レポート（例外レポート） — `M49-02`（更新通知: 新しい版が出たことを知らせ、公式のリリースのページへ案内する）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-02。`/ipf M49-02` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M49-02-update-notification.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m49-02-work`、着手基点 `ffe92bd`。順に `a07acde` サービス ・告知ファイル ／ `f9bbc27` API ・設定 ・配線 ／ `a8cf0ff` 画面 ／ `6e88c65` E2E ／ `35c0a4c` 文書 ／ `0681600` 差し替えの口のテスト ／ `b49b228` 完了報告 ／ `724dd81` レビュー取り込み ／ `ad99100` レビュー報告 ・完了報告 ／ `726b9c4` 索引行 ・本レポート ／ **`5272c9c`「小さく表示する」への変更（2026-10-03・§3-1）** ／ `4534a7b` 再レビューの取り込み ／ 以降、索引行の追補。セッションが `main` 上で始まったため、開発者の指定で `git branch` で作業ブランチを作り（切り替えず）、コミットのたびに `git branch -f` で進めた |
| 関連 | 完了報告 `docs/progress/M49-02-completion-report.md` ／ レビュー `docs/progress/m49-02-review.md` ／ `docs/change-notes/CHANGE-261-notification.md` |
| レビュー集計 | **1 巡目**: 高 1 / 中 4 / 低 5 ＝ 全 10 件。採用 9 / 不採用 1（低-2）。「高」の不採用 0 件。**2 巡目**（`5272c9c`「小さく表示する」への変更）: 高 2 / 中 1 / 低 3 ＝ 全 6 件。採用 6 / 不採用 0。「高」の不採用 0 件（前巡既出の再掲 0 件）。**再レビューの往復 2 回（上限 2 に到達。未解消 0 件）** |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0（`CHANGE-261` は起票済み。as-built は §1）／ マイグレ 0 本 ／ 新規依存 0 件 ／ `docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` ・`.github/` は不変 |
| Plan の承認 | 2026-10-02。§9.4-1＝**バナーは 2 か所**（ホーム ・コンボ一覧。並びは 移行告知 → ゲーム更新 → 更新通知）／ §9.4-2＝**文言は案のとおり**（完了報告 §1 に逐語の表） |
| 手動確認 | **2026-10-04 開発者が実施 ・問題なし**（§4-1。開発者の報告の逐語＝「動作確認問題なし」） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- 最重要は §1-1（API の as-built）と §1-2（`DES-002` §10 に足す外への通信）。§1-6 の `SUPP-001` の失効記述も、`CHANGE-261` の反映と同じ手番で直してほしい。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 API の as-built（`DES-002` §4.2 の表へ 3 行。`CHANGE-261` a）

`/api` グループの下（`mw.Auth` ・`mw.UserContext` を通る。素通しの `/api/health` には載せない）。ハンドラ `internal/api/notice/app_update.go`、ルート `internal/api/notice/routes.go` `RegisterAppUpdateRoutes`、配線 `cmd/tacpendium/main.go`（ゲーム更新の告知の直後）。

**応答の実 DTO**（`json.MarshalIndent` の出力。偽の GitHub に `v0.3.0` を返させ、今の版 `0.2.0`）:

```
### 未確認: GET /api/notices/app-update -> 200
{ "currentVersion": "0.2.0", "enabled": true, "updateAvailable": false }

### 新しい版: POST /api/notices/app-update/check -> 200
{
  "checkedAt": "2026-10-02T02:25:36.170737527Z",
  "currentVersion": "0.2.0",
  "enabled": true,
  "latestVersion": "0.3.0",
  "releaseUrl": "https://github.com/plexiblinp/tacpendium/releases/tag/v0.3.0",
  "updateAvailable": true
}

### 小さく表示する: POST /api/notices/app-update/collapse -> 204

### 畳んだ後: GET /api/notices/app-update -> 200
{ …同上…, "collapsedVersion": "0.3.0", "updateAvailable": true }

### もっと新しい版(偽が v0.4.0): POST /api/notices/app-update/check -> 200
{ …, "latestVersion": "0.4.0", "updateAvailable": true }   ← collapsedVersion は出ない(大きいバナーへ戻る)

### 手動の失敗(偽が 429): POST /api/notices/app-update/check -> 200
{ …前に成功した結果のまま…, "checkError": "rate_limited" }

### 切られている: POST /api/notices/app-update/check -> 409
{ "error": { "code": "update_check_disabled", "message": "更新の確認はオフになっています" } }

### 知らせる版が無い: POST /api/notices/app-update/collapse -> 409
{ "error": { "code": "no_update_to_collapse", "message": "知らせる新しい版がありません" } }
```

**エラー契約の全行**:

| 経路 | 状況 → ステータス ・コード |
|---|---|
| `GET /api/notices/app-update` | 成功 → 200 ／ 告知ファイルの読み取りの IO 失敗 → 500 `internal_error` |
| `POST /api/notices/app-update/check` | 成功 → 200 ／ **問い合わせの失敗 → 200 ＋ `checkError`**（`unreachable` ・`rate_limited` ・`bad_response`）／ 切られている → 409 `update_check_disabled`（問い合わせない）／ それ以外 → 500 `internal_error` |
| `POST /api/notices/app-update/collapse` | 成功 → 204 ／ 知らせる新しい版が無い（未確認 ・最新）→ 409 `no_update_to_collapse` ／ データディレクトリが未設定 ・書き込みの IO 失敗 → 500 `internal_error`（**保存できないのに成功を返さない**） |

**母集団の述語**: 返すのは**サーバのメモリにある「最後に成功した問い合わせ」**の結果だけ。`updateAvailable` は「最新の版が今の版より新しい」のときだけ true（**畳んでも true のまま**）。`collapsedVersion` は最新の版を畳んでいるときだけ載る。**画面はこの 2 つで「大きいバナー ／ 灰色の小さな 1 行」を出し分ける**。**`GET` は外へ問い合わせない**（外へ出るのは `POST …/check` と起動時の 1 回だけ）。

**★持たせなかった分岐**:
- **`GET` に失敗の理由は載らない**（起動時の失敗も手動の失敗も）。`checkError` は `POST …/check` の応答にだけ、失敗したときだけ在る（決定 #9）。
- **問い合わせの失敗は 5xx にしない**（外の事情であり、このアプリの不具合ではない）。
- **失敗しても、前に成功した結果を消さない**（`latestVersion` ・`updateAvailable` は残る）。
- **`collapse` は要求本文を取らない**（版はサーバが知っている最新の版を書く。任意の版を畳んだことにできない）。**畳んだのを戻す経路は本番に無い**（もっと新しい版が出れば自然に大きいバナーへ戻る。消すのは debug ビルドの `DELETE /api/debug/notices/app-update` だけ）。
- **畳んでも知らせ（`updateAvailable`）は消さない**（「その版のあいだ何も出さない」経路は持たない。§3-1 の 2026-10-03 の決定）。
- **204（新しい版が無い）は使わない**（ゲーム更新の告知と同じく常に 200）。
- 404 ・412 ・428 は無い。

⇒ `DES-002` §4.2 の表へ上の 3 行（＋ debug の 1 行は `SUPP-001` 側）を足してほしい。

### §1-2 外への通信（`DES-002` §10 へ 1 つ足す。`CHANGE-261` b）

| 項目 | as-built（根拠＝`internal/service/appupdate/service.go`） |
|---|---|
| 主体 | **サーバ（Go）だけ。** 画面は自分のサーバの `/api/notices/app-update` に尋ねるだけ |
| 取得先 | `https://api.github.com/repos/plexiblinp/tacpendium/releases/latest`（`DefaultEndpoint`）。**本番のバイナリからは変えられない**（差し替えの口 `TACPENDIUM_UPDATE_CHECK_URL` は debug ビルドだけ。`cmd/tacpendium/updatecheck_endpoint_{debug,release}.go`、テスト `TestUpdateCheckEndpoint_ReleaseBuildIgnoresEnv`） |
| 送るもの | **GET ・本文なし ・クエリなし。** ヘッダは `User-Agent: Tacpendium-update-check`（**アプリの版を載せない**）・`Accept: application/vnd.github+json` ・`X-GitHub-Api-Version: 2022-11-28` だけ（Go が `Accept-Encoding` を足す）。**`Authorization` ・Cookie なし**（Jar を持たない）。テスト `TestRequest_SendsOnlyTheVersionQuery` が想定外のヘッダを許可リストで拒む |
| いつ | 起動時に 1 回（待ち受けの直前に goroutine。**起動を待たせない**。周回の終わりで cancel するため、アプリ内リストアの再起動の周回でももう 1 回）＋ 設定画面の「今すぐ確かめる」。定期の確認なし |
| タイムアウト ・上限 | 1 回 10 秒。応答は 1 MiB で打ち切る |
| プロキシ | `http.DefaultTransport` の複製（環境変数 `HTTPS_PROXY` 等に従う）。`config.toml` にプロキシの項目は無い |
| 比べ方 | `tag_name` の先頭の `v` を 1 つ外し、SemVer 2.0 の順（前リリースの識別子まで）。今の版より新しいときだけ知らせる。前リリース（rc）は `latest` が除く |
| 失敗の分類 | `unreachable`＝接続 ・DNS ・タイムアウト ／ `rate_limited`＝403 ・429 ／ `bad_response`＝それ以外の状態コード（404 を含む）・壊れた JSON ・`tag_name` 無し ・読めない版（最新 ・今の版のどちらでも。ログの文言で区別） |
| 失敗の出し方 | **起動時はログ（`slog` Warn `update check at startup failed`、`kind` 付き）だけ。** 手動は原因を返し、画面が原因ごとの手順を出す |
| 案内先 | 応答の `html_url` は、`https` ・ホスト `github.com` ・正規化したパスが `/plexiblinp/tacpendium/releases/` で始まる（userinfo ・クエリ ・フラグメントなし）ときだけ使う。それ以外は固定の `https://github.com/plexiblinp/tacpendium/releases/latest` |
| 切る | `[update_check] enabled = false` なら起動時も手動も 0 回 |

⇒ `DES-002` §10 の表へ「外への通信（更新の確認）」の行を足し、上の取得先 ・送るもの ・いつ ・切り方 ・失敗の扱いを明文化してほしい。**「このアプリは外へ通信しない」と読める記述は、`DES-002` §10 の表の中には見当たらなかった**（製造は設計書を直していない。§1-6 も参照）。

### §1-3 設定の項目（`DES-002` の設定の節。`CHANGE-261` c）

- `config.toml` の **`[update_check]` 節 ・`enabled`（bool、既定 `true`）**。`internal/config/config.go` `UpdateCheckConfig`。
- 既定の `true` は `Default()` が入れる。`Load` は `Default()` の上へ Decode するため、**項目の無い既存の `config.toml` でも `true`**。`Save`（設定画面の保存 ・ポートの記録）は構造体を全部書き直すため、項目は消えない（`TestLoad_UpdateCheck`）。
- **起動時にだけ読む**（設定 API からは変えられない ・`GET /api/config` にも載せていない）。変えたら起動し直す。
- `config.toml.example` に節と説明を足した。

### §1-4 告知ファイル（`DES-002` のデータディレクトリの記述。`CHANGE-261` d）

- **`.app-update-notice.json`**（データディレクトリ直下＝`filepath.Dir(dbPath)`。`.game-update-notice.json` の隣）。中身 `{"collapsedVersion": "0.3.0", "at": "<RFC 3339>"}`。`internal/infra/datadir/app_update_notice.go`。
- 書き方は tmp → rename。**壊れた JSON ・空の版は「畳んでいない」扱い**（大きいバナーが出る安全側）。
- **最新の版が `collapsedVersion` と一致する間だけ畳む**（知らせは消さない）。もっと新しい版が出たら大きいバナーへ戻る。**LAN では全員に効く**（決定 #5）。
- データディレクトリの移行（`M28-01`）は、DB 本体 ・WAL/SHM ・ロック以外の全ファイルを運ぶ（`internal/infra/datadir/migrate.go` `populateStaging` の `copyTree`）。⇒ 本ファイルも移行で運ばれる。ゲーム更新の告知と同じ扱いで、個別の手当ては要らない。

### §1-5 画面の置き場（`DES-005` §5.2 ・§5.16。`CHANGE-261` e）

| 面 | as-built |
|---|---|
| §5.16 設定 | **画面の先頭の「バージョン: x.y.z」の行の中**に「新しい版 x.y.z があります」＋［ダウンロードページを開く↗］。**畳んでいるときは灰色で残る**（`data-collapsed="true"`）。**次の行**に［今すぐ確かめる］［小さく表示する］（後者は新しい版があり、畳んでいないときだけ）と結果の 1 行（最新である ・原因ごとの失敗。新しい版があるときは版の横に出ているので重ねない）。切られているときは「更新の確認はオフになっています」だけ（ボタンなし）。**⇒ 先頭の表示は 2 行 → 3 行になった**（`M48-04` の「小さい灰色の文字で 2 行」の記述は更新が要る） |
| §5.2 ホーム ・§5.4 一覧 | **バナー**（青の情報色）「新しい版 x.y.z が出ています」「公式のダウンロードページから入手できます。」［ダウンロードページを開く↗］［小さく表示する］。**畳むと、同じ場所に灰色の小さな 1 行**「ⓘ 新しい版 x.y.z があります　ダウンロードページ↗」**が残る**（`data-testid="app-update-compact"`）。**`HomePage`（スマホ）と `ComboListPage`（640px 以上）の 2 か所**。並びは 移行告知 → ゲーム更新 → 更新通知。**状態の取得に失敗しても何も出さない**（ゲーム更新のバナーは失敗を出すが、こちらは外の事情の知らせであり、自動の失敗を画面に出さない決定 #9 と同じ向き） |
| リンク | 別のタブ（`target="_blank" rel="noopener noreferrer"`） |
| 文言 | `web/src/locales/ja.json` ・`en.json` の `appUpdate.*`（承認された文言の逐語の表は完了報告 §1） |

### §1-6 失効した記述（`SUPP-001`。設計書なので製造は直していない）

- `docs/design/supp-001-detailed-design.md:803`「**★差分は debug ルート 6 本の登録だけであり、本番コードの経路は同一である**」は、本サブで正しくなくなった。debug ビルドには、**更新通知の問い合わせ先を `TACPENDIUM_UPDATE_CHECK_URL` で差し替える口**（`cmd/tacpendium/updatecheck_endpoint_debug.go`）が加わった。debug ルートも 6 本ではない（本サブで `DELETE /api/debug/notices/app-update` を足した。レビュー 高-1）。
  ⇒ 数を持たない形（「(1) `internal/api/debug` のルートの登録と (2) 更新通知の問い合わせ先の差し替えの口」）へ直してほしい。同じ主張を持っていた `web/playwright.config.ts` の注記は製造が直した（`724dd81`）。

## §2 契約・設計に反する独自判断

なし

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| バナーを出す面（§9.4-1） | 2 か所（ホーム ・コンボ一覧）。並びは 移行告知 → ゲーム更新 → 更新通知 |
| **「この版は知らせない」→「小さく表示する」（2026-10-03）** | **決定 #5 ・指示書 §4.2 の「記録した版と同じ版のあいだは、設定画面の横もバナーも出さない」を開発者が改めた**（「消すと二度と現れないのは厳しい」という指摘。AskUserQuestion で「控えめな表示に畳む」を選択）。**知らせは消さず、大きいバナーを灰色の小さな 1 行へ畳む。設定画面の版の横も灰色で残る。** 畳む印の持ち方（サーバの告知ファイル ・版ごと ・LAN 全員共通 ・もっと新しい版で外れる）は変えていない。名前も実態に合わせて改めた（`/dismiss` → `/collapse` ・`dismissedVersion` → `collapsedVersion` ・`no_update_to_dismiss` → `no_update_to_collapse`。リリース前のため互換は要らない）。コミット `5272c9c`。**⇒ `CHANGE-261` の反映で、決定 #5 の記述（`M49-overview` §3）と DES の記述を「畳む」で書いてほしい** |
| 文言（§9.4-2） | 案のとおり。**README などの切り方に「書いて、アプリを起動し直してください」の 1 句だけ足した**（レビュー 中-3。`enabled` は起動時にだけ読まれるという事実の補い） |

### §3-2 推測で進めた点（指示書 §9.2 が許した範囲。Plan に載せ、承認された）

- API のパス `/api/notices/app-update` ・設定 `[update_check] enabled` ・告知ファイル `.app-update-notice.json` ・タイムアウト 10 秒。
- **開発中のビルド（`0.0.0-dev`）でも比べる**（`M49-01` の godoc の想定どおり。E2E も同じ経路）。
- **サービス層を置いた**（`internal/service/appupdate`）。ゲーム更新の告知はサービス層が無くクロージャだけだが、こちらは外への取得 ・メモリの状態 ・起動時の goroutine を持つため。
- **読めない最新の版は「知らせない」**（指示書 §4.1「新しい版は無いと同じに扱い、ログに残す」）。**ただし手動の確認では「最新です」とは出さず `bad_response` を返す**（事実と違う「最新」を出さないため）。前に成功した結果は保つ。
- **E2E の偽の GitHub は node の標準ライブラリだけの小さなサーバ**（`web/e2e/support/fake-github.mjs`）。`playwright.config.ts` の webServer の 1 本目。既定は 404（起動時の確認は静かに失敗し、他の spec にバナーが出ない）。
- **本物の GitHub へ通信しないよう、実バイナリを起動するテスト ・スクリプトは確認を切った**（`version_ldflags_test.go` ・`signal_unix_test.go` ・`scripts/check-release-version.sh` が `[update_check] enabled = false` を書いてから起動）。本番ビルドに差し替えの口が無いため、切る以外に止める方法が無い。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 開発者に頼む手動確認（指示書 §7.4）

**★2026-10-04 開発者が実施 ・問題なし**（開発者の報告の逐語＝「動作確認問題なし」）。手順は開発者へ渡した手順書 A〜C（必須）を含む。「この版は知らせない」に当たる操作は「小さく表示する」で確かめた形である（完了報告 §11.5 ・§12）。

本物の GitHub での動作は、テストからは確かめていない（テストも E2E も偽の GitHub だけ）。次を開発者に頼みたい。

1. **Windows の配布物**（タグから組んだもの。今のソースの最初のリリース）で起動し、**公開リポの最新のリリースより古い版を名乗らせたとき**に、設定画面の版の横とコンボ一覧のバナーに知らせが出て、［ダウンロードページを開く］で公式のリリースのページが別のタブで開くこと。
   - ★今のリリースが最新なら知らせは出ない（「今すぐ確かめる」が「最新の版です」を出せば正常）。古い版を名乗らせるには `make build-windows APP_VERSION=0.0.1` 等で組む。
2. **オフライン**（LAN ケーブルを抜く ・Wi-Fi を切る）で起動しても、画面に何も出ず普通に使えること。「今すぐ確かめる」で「インターネットにつながっているか…」が出ること。
3. **社内の網 ・プロキシの下**で届くか（届かなければ 2. と同じ出方になること）。
4. `config.toml` に `[update_check]` `enabled = false` を書いて起動し直すと、「更新の確認はオフになっています」になり、ログに `update check is disabled by config; skipped` が出ること。

### §4-2 次のリリース（`M43` レーン）への申し送り

- 指示書 §10 のとおり、**本サブが入った最初のリリースのリリースノートに「この版から更新をお知らせします」と書く**（`docs/release-notes/<タグ>.md`）。README の段落は本サブで書いた。

### §4-3 レビュー低指摘の繰越

- **低-2（不採用）**: 「今すぐ確かめる」を連打したときのサーバ側の抑止（実行中の問い合わせの共有 ・短い時間窓での再利用）。不採用の理由は 3 つ。押している間はボタンを押せない。手で押す速さでは GitHub の認証なしの上限（IP ごとに 1 時間 60 回）にほぼ届かない。届いても「回数の上限」の文言で原因と待ち時間を出す。**定期の確認を足すときに見直す**。followup の登録は要らないと考えるが、設計卓の判断に委ねる。登録するなら原稿は次のとおり。
  - スラッグ `app-update-manual-check-throttle` ／ 起きること＝「今すぐ確かめる」を短時間に何度も押すと、押した回数だけ GitHub へ問い合わせる ／ 根拠＝`internal/service/appupdate/service.go` `CheckNow`（共有 ・時間窓なし）、画面は押している間だけ `disabled` ／ 割付の候補＝更新通知を広げるとき（定期の確認 ・トレイの通知） ／ 新規登録。

### §4-4 その他

- `check-enum-sync.sh` は「(3) 29 件（ベースライン 28 件）」の WARN を出すが、着手基点 `ffe92bd` の中身で回しても同じ 29 件だった（本サブの増加ではない）。ベースラインの取り直しは本サブの射程外。
- 更新通知の失敗の原因（`FailureKind`）は `internal/model` ではなく service に居るため、`check-enum-sync.sh` の対象外である（先例＝`constants/backup.ts`）。代わりに `internal/service/appupdate/failurekind_sync_test.go` が `web/src/constants/app-update.ts` を読んで突き合わせる（レビュー 低-5）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat ffe92bd -- docs/design/ docs/handover/followup-backlog.md go.mod go.sum web/package.json migrations/ .github/` は空。
- ブラウザの保存のキーは増えていない（`check-browser-storage-keys.sh` EXIT=0）。
- 既存の E2E 456 件は取り込み後も緑（459 passed ＝ 456 ＋ 本サブ 3）。
- `GET /api/health` の応答（`{status, version}` の 2 キー）は不変（二重起動の判別の契約）。
- ゲーム更新の告知（`internal/api/notice/game_update.go` ・`GameUpdateBanner.tsx`）は不変。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

`CHANGE-261`（起票済み）の §2 の a〜e は、上の §1-1〜§1-5 で as-built が確定した。あわせて次を反映してほしい。

- [ ] `DES-002` §4.2 に 3 行（§1-1）。
- [ ] `DES-002` §10 に外への通信の行（§1-2）。
- [ ] `DES-002` の設定の節に `[update_check] enabled`（§1-3）。
- [ ] `DES-002` のデータディレクトリの記述に `.app-update-notice.json`（§1-4）。
- [ ] `DES-005` §5.16 の先頭の表示（2 行 → 3 行）と、§5.2 ・§5.4 のバナー（§1-5）。
- [ ] `SUPP-001` の debug ビルドの差分の記述（§1-6）。debug ルートの表に `DELETE /api/debug/notices/app-update` を足す。
- 番号は新たに消費していない（`CHANGE-261` を使う）。マイグレは作っていない。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **アプリが初めて外へ通信する機能を足すときは、「実バイナリを起動するテスト ・スクリプト」を全数で拾い、本物の外へ出ないよう手当てする。** 本サブでは `version_ldflags_test.go` ・`signal_unix_test.go` ・`check-release-version.sh` の 3 つが既定値で起動しており、そのままでは CI ・手元のテストが毎回 GitHub へ問い合わせる形になっていた。**テストは緑のまま通るため、`grep "exec.Command\|runOnce("` と起動スクリプトの全数で拾う以外に見つける経路が無い。** 差し替えの口を本番に持たせない設計にした場合、止める手段は「切る」設定だけになる点も併せて押さえる。
- **debug ビルドに口を 1 つ足すと、「debug ビルドとの差分は○○だけ」と数で書いた注記がすべて失効する。** 本サブでは `playwright.config.ts` と `SUPP-001` の 2 か所で起きた（レビュー 高-1）。**差分を数で書かず、種類で書く**と失効しにくい。
