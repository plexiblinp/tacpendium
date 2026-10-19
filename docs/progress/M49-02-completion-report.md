# M49-02 完了報告: 更新通知（新しい版が出たことを知らせ、公式のリリースのページへ案内する）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M49-02-update-notification.md` v1.0.0 |
| CHANGE | `CHANGE-261`（起票のみ。反映は受理の手番で設計卓） |
| 着手基点 | `ffe92bd`（main。`M49-01` ・`M45-01` のマージ後） |
| 始めの状態 | `git status -sb` → `## main...origin/main`（開発者の指定 2 により `git branch claude/m49-02-work` を作り、切り替えずにコミットのたびに `git branch -f claude/m49-02-work HEAD`） |
| 使ったブランチ | `claude/m49-02-work`（push は `git push origin claude/m49-02-work` の単一形だけ） |
| スキーマ ・マイグレ ・新規依存 | なし ・0 本 ・なし |
| 作業日 | 2026-10-02 |

---

## 1. Plan の承認（§9.4）

開発者の回答（AskUserQuestion・2026-10-02）を逐語で引く。

| 問い | 回答 |
|---|---|
| 更新通知のバナーはどこに出しますか？（指示書 §9.4-1） | **「2 か所 (推奨)」**＝ゲーム更新と同じホーム（スマホ）とコンボ一覧（640px 以上）。並びは 移行告知 → ゲーム更新 → 更新通知 |
| 画面と README の文言は、下の案でよいですか？（指示書 §9.4-2） | **「案のとおり (推奨)」** |

**§9.4-2 で示し、承認された文言**（Plan §5 と AskUserQuestion のプレビューの逐語。en は同じ意味の英文）:

| 面 | 承認された文言 | 実装（`ja.json` の `appUpdate.*`） |
|---|---|---|
| 設定（版の横） | 「新しい版 {v} があります」［ダウンロードページを開く↗］／［今すぐ確かめる］［この版は知らせない］ | `available` ・`openReleasePage` ・`checkNow` ・`dismiss` |
| 結果＝最新 | 「最新の版です（{時刻} に確かめました）」 | `upToDate` |
| 結果＝知らせない版 | 「新しい版 {v} は、お知らせしない設定にしています」 | `dismissedNotice` |
| 失敗＝つながらない | 「確かめられませんでした。インターネットにつながっているかを確かめて、少し待ってからもう一度押してください。」 | `errorUnreachable` |
| 失敗＝回数の上限 | 「確かめる回数が多すぎるため、いまは確かめられません。1 時間ほど待ってからもう一度押してください。」 | `errorRateLimited` |
| 失敗＝応答がおかしい | 「確かめられませんでした。少し待ってからもう一度押してください。新しい版は公式のダウンロードページでも確かめられます。」［開く↗］ | `errorBadResponse` ・`open` |
| 切られているとき | 「更新の確認はオフになっています」（ボタンは出さない） | `disabled` |
| バナー | 「新しい版 {v} が出ています」／「公式のダウンロードページから入手できます。」［ダウンロードページを開く↗］［この版は知らせない］ | `bannerTitle` ・`bannerBody` ・`openReleasePage` ・`dismiss` |
| README の段落 | 「新しい版が出ると、設定画面とホーム（コンボ一覧）でお知らせします。そのため起動時に 1 回と、設定画面の「今すぐ確かめる」を押したときに、GitHub へ最新の版を問い合わせます。送るのは版の問い合わせだけで、コンボなどのデータは送りません。問い合わせを止めるには、config.toml に [update_check] enabled = false と書いてください。この機能が入る前の版をお使いの方は、一度だけ手で新しい版へ入れ替えてください。」 | `README.md` ・`dist-readme.txt` ・操作説明書。**「書いて、アプリを起動し直してください」の 1 句だけ足した**（レビュー 中-3。`enabled` は起動時にだけ読まれるという事実の補い） |

**承認の外で足した文言は 2 つ**: 「確かめています…」（`checking`。押している間のボタンの表示）と、「うまくいきませんでした。少し待ってからもう一度押してください。」（`actionError`。自分のサーバへの要求が失敗したとき。M42 の条件に合わせた）。

Plan（`ExitPlanMode`）は承認された。§2 の「推測」で決めた項目（API のパス ・設定の名前 ・ファイル名 ・タイムアウト 10 秒 ・開発中のビルドでも比べる ・取得先の差し替えは debug ビルドだけ）は、Plan の承認をもって確定とした。

## 2. §3.3 着手前の確認（`ffe92bd` で実査）

| # | 結果 |
|---|---|
| 1 | 版の元は `internal/api/health/handler.go` の `var Version = DefaultVersion`（`"0.0.0-dev"`）。リリースでは `-X` でタグの版が入る。**既定値でも比べる**（同ファイルの godoc が「どのリリースより古いので開発中のビルドで通知が出ても害が無い」と既に書いている）。 |
| 2 | ゲーム更新の型（告知ファイル ・`/api/notices/...` ・バナー ・延期）に乗せた。**型と違う所は 1 つ**＝サービス層 `internal/service/appupdate` を置いた（外への取得 ・メモリの状態 ・起動時の goroutine を持つため。ゲーム更新はクロージャだけで済んでいる）。 |
| 3 | バナーは 2 か所（§1）。 |
| 4 | タイムアウト 10 秒 ・起動を待たせない（待ち受けの直前に goroutine）・プロキシは `http.DefaultTransport` の複製（環境変数に従う）・`403` / `429` は「上限」。取得先を差し替える口は **debug ビルドだけ**の環境変数 `TACPENDIUM_UPDATE_CHECK_URL`。 |
| 5 | API と設定の項目は §3。 |
| 6 | 文言は §1 で承認済み。 |
| 7 | E2E の基準値は §5.1（手を入れる前に前景で採った）。 |

## 3. 実装（as-built）

### 3.1 外への通信（`internal/service/appupdate`）

| 項目 | as-built |
|---|---|
| 取得先 | `https://api.github.com/repos/plexiblinp/tacpendium/releases/latest`（`DefaultEndpoint`） |
| 送るもの | **GET ・本文なし ・クエリなし。** ヘッダは `User-Agent: Tacpendium-update-check`（**アプリの版を載せない**）・`Accept: application/vnd.github+json` ・`X-GitHub-Api-Version: 2022-11-28` だけ（Go が `Accept-Encoding` を足す）。**`Authorization` ・Cookie を送らない**（Jar を持たない） |
| いつ | 起動時に 1 回（待ち受けの直前に goroutine。周回の終わりで cancel）＋ 設定画面の「今すぐ確かめる」。定期の確認はしない |
| タイムアウト ・上限 | 1 回 10 秒。応答は 1 MiB で打ち切る |
| プロキシ | `http.DefaultTransport` の複製＝`ProxyFromEnvironment` |
| 比べ方 | 先頭の `v` を外し SemVer 2.0 の順（前リリースの識別子も扱う。`0.0.0-dev < 0.0.0`）。新しいときだけ「新しい版がある」。自前で書いた（新規依存なし） |
| 失敗の分類 | `unreachable`（接続 ・DNS ・タイムアウト）／ `rate_limited`（403 ・429）／ `bad_response`（それ以外の状態コード ・壊れた JSON ・`tag_name` 無し ・読めない版） |
| 失敗の出し方 | **起動時の失敗はログ（`slog` Warn）にだけ残し、状態に載せない。** 手動の失敗は原因を返す。**失敗しても最後に成功した結果は保つ** |
| 案内先 | 応答の `html_url` が `https://github.com/plexiblinp/tacpendium/releases/` で始まるときだけ使い、それ以外は固定の `…/releases/latest` |
| 切る | `Enabled=false` なら起動時も手動も問い合わせない（0 回） |

### 3.2 API（`internal/api/notice/app_update.go`。`/api` グループ＝認証を通す）

| メソッド ・パス | 応答 |
|---|---|
| `GET /api/notices/app-update` | 200 `{currentVersion, enabled, latestVersion?, releaseUrl?, updateAvailable, dismissedVersion?, checkedAt?}`。**外へ問い合わせない**（メモリの結果）。告知ファイルの IO 失敗は 500 `internal_error` |
| `POST /api/notices/app-update/check` | 200（同じ形。**失敗は `checkError` に原因**）／ 切られている → 409 `update_check_disabled`（問い合わせない）／ それ以外 500 |
| `POST /api/notices/app-update/dismiss` | 204。**本文を取らず、サーバが知っている最新の版を書く** ／ 知らせる版が無い → 409 `no_update_to_dismiss` ／ データディレクトリが無い ・IO → 500 |
| `DELETE /api/debug/notices/app-update` | **debug ビルドだけ**。E2E の後片付け用（本番に「知らせないの解除」は無い） |

### 3.3 設定 ・告知ファイル

- `config.toml` の `[update_check] enabled`（既定 `true`）。`Default()` が `true` を入れ、`Load` は Default の上へ Decode するため**項目の無い既存の `config.toml` でも true**。`Save` は構造体を全部書き直すため項目は消えない（`TestLoad_UpdateCheck`）。`config.toml.example` に節と説明を足した。
- 告知ファイル `.app-update-notice.json`（データディレクトリ直下＝`filepath.Dir(dbPath)`）`{dismissedVersion, at}`。tmp → rename。壊れた JSON は「知らせない、は無い」扱い（知らせが出る安全側）。**LAN では全員に効く**。

### 3.4 画面

| 置き場 | as-built |
|---|---|
| 設定画面の先頭（`SettingsHeaderInfo`） | 版の行の中に「新しい版 x.y.z があります」＋［ダウンロードページを開く↗］（`AppUpdateVersionNote`）。次の行に［今すぐ確かめる］［この版は知らせない］と結果（`AppUpdateSettingsInfo`）。切られているときは「更新の確認はオフになっています」だけ |
| バナー（`AppUpdateBanner`） | `HomePage`（スマホ）と `ComboListPage`（640px 以上）。並びは 移行告知 → ゲーム更新 → 更新通知。青の情報色。**状態の取得に失敗しても何も出さない** |
| リンク | `target="_blank" rel="noopener noreferrer"`。http(s) 以外は描かず固定の URL へ倒す |
| 状態 | TanStack Query `queryKeys.notices.appUpdate()`。「今すぐ確かめる」は結果でキャッシュを上書き（`checkError` は載せない）、「知らせない」は無効化。**ブラウザの保存は使わない** |
| 定数 | `web/src/constants/app-update.ts`（失敗の 3 値 ・公式のページの URL）／ `api-error.ts`（エラーコード 2 つ） |

### 3.5 本物の GitHub へ通信しない手当て

- Go のテストはすべて `httptest` の偽の GitHub。
- E2E は `web/e2e/support/fake-github.mjs`（node の標準ライブラリだけ）を `playwright.config.ts` の 1 本目の webServer にし、debug ビルドのバックエンドへ `TACPENDIUM_UPDATE_CHECK_URL` で渡す。偽の既定は 404（起動時の確認は静かに失敗し、他の spec にバナーが出ない）。
- **実バイナリを起動するテスト ・スクリプトは確認を切った**: `cmd/tacpendium/version_ldflags_test.go` ・`cmd/tacpendium/signal_unix_test.go` ・`scripts/check-release-version.sh`（`[update_check] enabled = false` を書いてから起動）。本番ビルドには差し替えの口が無いため。
- 差し替えの口が debug ビルドだけであることをテストで固定（`updatecheck_endpoint_release_test.go` ・`_debug_test.go`）。

## 4. 変更統計（`git diff --stat ffe92bd`。Phase A 終了時点）

```
 README.en.md                                       |   4 +
 README.md                                          |   4 +
 README.txt                                         |   6 +
 cmd/tacpendium/main.go                             |  19 +
 cmd/tacpendium/signal_unix_test.go                 |   3 +-
 cmd/tacpendium/updatecheck_endpoint_debug.go       |  15 +
 cmd/tacpendium/updatecheck_endpoint_debug_test.go  |  13 +
 cmd/tacpendium/updatecheck_endpoint_release.go     |   9 +
 .../updatecheck_endpoint_release_test.go           |  14 +
 cmd/tacpendium/version_ldflags_test.go             |   9 +-
 config.toml.example                                |   8 +
 docs/usermanual/dist-readme.txt                    |   6 +
 docs/usermanual/tacpendium-readme.html             |   8 +
 internal/api/debug/game_version.go                 |  16 +
 internal/api/debug/routes.go                       |   1 +
 internal/api/notice/app_update.go                  | 139 +++++++
 internal/api/notice/app_update_test.go             | 200 ++++++++++
 internal/api/notice/routes.go                      |  10 +
 internal/config/config.go                          |  15 +
 internal/config/config_test.go                     |  47 +++
 internal/infra/datadir/app_update_notice.go        |  94 +++++
 internal/infra/datadir/app_update_notice_test.go   |  65 ++++
 internal/model/api_error.go                        |  11 +
 internal/service/appupdate/semver.go               | 148 ++++++++
 internal/service/appupdate/semver_test.go          |  58 +++
 internal/service/appupdate/service.go              | 336 +++++++++++++++++
 internal/service/appupdate/service_test.go         | 408 +++++++++++++++++++++
 scripts/check-release-version.sh                   |   5 +-
 web/e2e/m49-02-update-notification.spec.ts         | 130 +++++++
 web/e2e/support/app-update.ts                      |  52 +++
 web/e2e/support/fake-github.mjs                    |  73 ++++
 web/playwright.config.ts                           |  19 +
 web/src/constants/api-error.ts                     |  13 +
 web/src/constants/app-update.ts                    |  26 ++
 web/src/features/app-update/AppUpdate.test.tsx     | 212 +++++++++++
 web/src/features/app-update/AppUpdateBanner.tsx    |  65 ++++
 .../features/app-update/AppUpdateSettingsInfo.tsx  | 160 ++++++++
 web/src/features/app-update/ReleasePageLink.tsx    |  35 ++
 web/src/features/app-update/api.ts                 |  57 +++
 web/src/features/app-update/types.ts               |  27 ++
 .../features/config/SettingsHeaderInfo.test.tsx    |  26 +-
 web/src/features/config/SettingsHeaderInfo.tsx     |   6 +
 web/src/lib/query-keys.invalidation.test.ts        |   5 +
 web/src/lib/query-keys.ts                          |   7 +
 web/src/locales/en.json                            |  17 +
 web/src/locales/ja.json                            |  17 +
 web/src/pages/ComboListPage.tsx                    |   5 +-
 web/src/pages/HomePage.tsx                         |   4 +
 48 files changed, 2618 insertions(+), 9 deletions(-)
```

**新規のファイル（`A`）はすべて `+` だけ**（deletions を持つのは既存ファイルの書き換え 5 本＝`signal_unix_test.go` ・`version_ldflags_test.go` ・`check-release-version.sh` ・`SettingsHeaderInfo.test.tsx` ・`ComboListPage.tsx`。いずれも行の置き換え）。

**既存テストの書き換え 1 件**: `SettingsHeaderInfo.test.tsx` の「先頭の表示は 2 行」の主張を「版 → 更新通知の操作 → ログ の 3 行」へ改めた（版の行の次に「今すぐ確かめる」の行が入るため。先頭が版 ・最後がログは保った）。あわせて TanStack Query を使う部品が載ったため、`QueryClientProvider` の下で描く形にした。

## 5. テスト ・破壊確認（逐語）

### 5.1 E2E の基準値（手を入れる前・前景・`ffe92bd`）

```
make e2e > e2e-base.txt 2>&1; echo "EXIT=$?"
EXIT=0
  456 passed (9.7m)
（✘ ・flaky の行 0 件）
```

### 5.2 指示書 §5 の表とテストの対応

| §5 の行 | テスト |
|---|---|
| 比べ方 | `semver_test.go` `TestIsNewer`（v の有無 ・同じ ・古い ・新しい ・`0.10.0`/`0.9.0` ・dev ・rc）・`TestIsNewer_Unreadable` |
| サーバの確認 | `service_test.go` `TestCheckNow_NewerVersion` ・`_SameVersionIsNotAnUpdate` ・`_FailureKinds`（404 ・403 ・429 ・500 ・壊れた JSON ・tag 無し ・読めない版 ・つながらない ・タイムアウト）・`TestCheckOnStartup_FailureGoesOnlyToLog`（**起動時の失敗は状態に出ずログに残る**）・API 層 `TestAppUpdate_CheckFailureReturnsReason`（**手動の失敗は理由が出る**） |
| この版は知らせない | `TestDismiss_HiddenWhileSameVersion_ShownOnNewer`（**在る条件 ・無い条件の両方。再起動の後も効く**）・`TestAppUpdate_FlowNewerDismissNewer` ・`app_update_notice_test.go` |
| 切る | `TestDisabled_NoRequests`（**偽の GitHub の呼ばれた回数 0**）・`TestAppUpdate_Disabled` |
| 送るもの | `TestRequest_SendsOnlyTheVersionQuery`（GET ・本文なし ・`Authorization`/`Cookie` なし ・`User-Agent` あり ・UA に版なし ・想定外のヘッダなし）・E2E test 3 |
| 画面 | Vitest `AppUpdate.test.tsx`（13 件）・E2E `m49-02-update-notification.spec.ts`（3 件） |

### 5.3 破壊確認（逐語。戻した後 `git diff --stat -- internal/service/appupdate/service.go` は空）

```
## D1: CheckOnStartup の「切られていたら何もしない」を消す
--- FAIL: TestDisabled_NoRequests (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/service/appupdate	0.009s

## D2: 要求に Authorization を足す
--- FAIL: TestRequest_SendsOnlyTheVersionQuery (0.00s)
    service_test.go:323: Authorization を送っている: "token leak"
    service_test.go:330: 想定外のヘッダ Authorization: "token leak"
FAIL	github.com/plexiblinp/tacpendium/internal/service/appupdate	0.008s
```

### 5.4 段 (ii)（Phase A 終了時点。HEAD `35c0a4c`）

```
make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"   → EXIT=0 ／ FAIL 0 件 ／ ok 71 パッケージ
make test-go > go.txt 2>&1; echo "EXIT=$?"               → EXIT=0 ／ FAIL 0 件 ／ ok 70 パッケージ
make test-web > web.txt 2>&1; echo "EXIT=$?"             → EXIT=0 ／ Test Files 253 passed (253) ／ Tests 3328 passed (3328)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"                  → EXIT=0 ／ 459 passed (9.6m) ／ ✘ 0 件
```

（E2E は基準の 456 ＋ 本サブの 3 件。）`!debug` のファイル（`updatecheck_endpoint_release.go`）を触ったため `make test-go` も回した。`0681600`（差し替えの口のテスト 2 本）は段 (ii) の後に足したため、§5.6（取り込み後）で回し直す。

### 5.5 常設の検査（Phase A 終了時点）

```
artifact-integrity EXIT=0 ／ browser-storage-keys EXIT=0 ／ completion-report-md-emphasis EXIT=0 ／ derived-docs EXIT=0
doc-inventory EXIT=0 ／ doc-refs EXIT=0 ／ enum-sync EXIT=0 ／ followup-backlog EXIT=0 ／ import-order EXIT=0
instruction-format EXIT=0 ／ md-emphasis EXIT=0 ／ migration-license EXIT=0 ／ playbook-index EXIT=0
progress-log-index EXIT=0 ／ public-snapshot EXIT=0 ／ stop-discipline EXIT=0 ／ third-party-attribution EXIT=0
（リリース系のうち触った面）check-dist-readme EXIT=0 ／ check-manual-images EXIT=0 ／ check-release-version --self-test EXIT=0
```

- `check-enum-sync.sh` は「(3) 29 件（ベースライン 28 件）」の WARN を出すが、**着手基点 `ffe92bd` の中身で回しても同じ 29 件**であり、本サブの増加ではない（`git archive ffe92bd` を展開して同じ検査を回し、(3) の節を diff して差が 0 行）。

### 5.6 段 (ii)（取り込み後。HEAD `724dd81`。§5.4 の記録をこれで差し替える）

```
make test-go-debug > go-debug2.txt 2>&1; echo "EXIT=$?"  → GO-DEBUG EXIT=0 ／ FAIL 0 件 ／ ok 71 パッケージ
make test-go > go2.txt 2>&1; echo "EXIT=$?"              → GO EXIT=0 ／ FAIL 0 件 ／ ok 70 パッケージ
make test-web > web2.txt 2>&1; echo "EXIT=$?"            → WEB EXIT=0 ／ Test Files 253 passed (253) ／ Tests 3328 passed (3328)
make e2e > e2e2.txt 2>&1; echo "EXIT=$?"                 → E2E EXIT=0 ／ 459 passed (9.5m) ／ ✘ 0 件
bash scripts/check-dist-readme.sh                        → EXIT=0（README.txt を --write で作り直した後）
```

`0681600`（差し替えの口のテスト 2 本）と `724dd81`（取り込み）は、この回に含まれる。

## 6. 否定形確認（§4.5）

撤回する前提＝「このアプリは外へ通信しない」。走査したコマンドと結果:

```
grep -rnE "通信しない|通信は(一切)?しない|外部(へ|に)?送信|送信しない|外へ出ない|外部通信|インターネット(へ|に)(接続|アクセス)しない|オフラインで|offline|no network|does not (connect|send)|never (connect|send)|outbound" \
  README.md README.en.md README.txt SECURITY.md SUPPORT.md docs/usermanual internal cmd web/src
```

| 当たり | 扱い |
|---|---|
| `internal/api/config/dto.go:9`「値は外へ出ない」 | **残す**。API の応答にパスワードの検証子を載せない話であり、外への通信ではない |
| `web/src/features/combo/types.ts:334`「null は送信しない」 | **残す**。API の要求本文の話 |
| `README.en.md:72` | 本サブが足した段落 |

`grep "インターネット|internet"` の当たり（`SECURITY.md:6,19` ・`README.md:116` ・`README.en.md:109` ・`dist-readme.txt:252`）は**すべて「インターネットへ直接公開しない」＝入ってくる通信の話**であり残す（指示書 §4.5 のとおり）。**「外へ通信しない」と書いた利用者向けの文書 ・コードのコメントは 0 件だった。** 設計書（`docs/design/`）の記述は直さない（§2.2）。設計伝達レポート §1 に `DES-002` §10 へ足す内容を書く。

## 7. レビューと取り込み

- レビュー報告書: `docs/progress/m49-02-review.md`（fresh subagent・非 fork）。**指摘＝高 1 ／ 中 4 ／ 低 5。チェックリスト §6 の重大は 0 件。**
- 取り込み: **高 1 ・中 4 ・低 4 を採用、低-2 だけ不採用**（「今すぐ確かめる」を連打したときのサーバ側の抑止。押している間ボタンは押せず、手で押す速さでは上限にほぼ届かない。届いても原因と待ち時間が出る）。**「高」の不採用は 0 件。** 採否と理由の全表はレビュー報告書の末尾「取り込み結果（自動トリアージ）」。
- 取り込みのコミット: `724dd81`。
- 再レビューの往復: 0 回（初回のみ。停止規律の上限 2 回に届いていない）。

## 8. 併せて更新が要るもの

- CHANGE 番号: **新たに消費していない**（`CHANGE-261` は指示書の発行時に設計卓が消費 ・登録済み）。
- マイグレ連番: 消費なし。
- 版を上げた文書: なし。
- 設計書への反映（`DES-002` §4 ・§10 ・設定 ・データディレクトリ ／ `DES-005` §5.2 ・§5.16）: **設計卓が `CHANGE-261` で行う**（設計伝達レポート §1）。
- `docs-map.md`: 再生成しない（`D-979`）。

**実施の状態（Phase D の後）**:
- `docs/progress/progress-log.md` の末尾へ `M49-02` の索引行を追記した（`check-progress-log-index.sh` EXIT=0）。
- 設計伝達レポート `docs/handover/design-reports/20261002-m49-02-design-exceptions.md` を作った（§1 に API ・外への通信 ・設定 ・告知ファイル ・画面の置き場 ・`SUPP-001` の失効記述、§4 に開発者の手動確認）。
- `followup-backlog.md` ・`docs/design/` は編集していない（`D-838`）。

## 9. 推測で決めたこと（§9.2）

| 項目 | 決めた値 | 理由 |
|---|---|---|
| API のパス | `/api/notices/app-update`（＋`/check` ・`/dismiss`） | ゲーム更新の告知 `/api/notices/game-update` と並べた |
| 設定の項目 | `[update_check] enabled = true` | 節を分けて将来の項目（例＝間隔）を足せる形にした |
| 告知ファイル | `.app-update-notice.json` | `.game-update-notice.json` と並べた |
| タイムアウト | 10 秒 | 起動時は裏で回るため待たせない。手動のボタンが長く固まらない値 |
| 開発中のビルド | 比べる | `M49-01` の godoc が想定済み。E2E も同じ経路を通る |
| 読めない版 | 「新しい版は無い」扱い ＋ ログ ＋ 手動では `bad_response` | 指示書 §4.1 は「新しい版は無いと同じに扱い、ログに残す」。手動で「最新です」と出すと事実と違うため、原因は「応答がおかしい」として出した |
| 状態の取得に失敗したときのバナー | 何も出さない | 決定 #9（自動の失敗を画面に出さない）と同じ向き。理由は設定画面の手動の確認が出す |
| User-Agent | `Tacpendium-update-check`（版なし） | 「送るのは版の問い合わせだけ」を広く取った |

## 10. 常設の検査（完了報告 ・`progress-log` ・設計伝達レポートを書き終えた後に回し直したもの）

```
artifact-integrity EXIT=0（1 本目）
browser-storage-keys EXIT=0 ／ completion-report-md-emphasis EXIT=0 ／ derived-docs EXIT=0 ／ doc-inventory EXIT=0
doc-refs EXIT=0 ／ enum-sync EXIT=0 ／ followup-backlog EXIT=0 ／ import-order EXIT=0 ／ instruction-format EXIT=0
md-emphasis EXIT=0 ／ migration-license EXIT=0 ／ playbook-index EXIT=0 ／ progress-log-index EXIT=0
public-snapshot EXIT=0 ／ stop-discipline EXIT=0 ／ third-party-attribution EXIT=0
（リリース系のうち触った面）dist-readme EXIT=0 ／ manual-images EXIT=0
```

この手番で `docs/progress/` へ新たに作ったファイル（本報告 ・`m49-02-review.md`）と設計伝達レポートは、`check-md-emphasis.sh <path>` のファイル引数モードでどれも 0 行だった。

## 11. 追補: 「この版は知らせない」を「小さく表示する」へ改めた（2026-10-03・開発者の指摘）

**★本節は §3.2 ・§3.3 ・§3.4 ・§5.2 の「この版は知らせない」「`/dismiss`」「`dismissedVersion`」の記述を置き換える**（§1 の文言の表は、承認時の逐語として残す）。

### 11.1 開発者の決定

- 開発者の問い（逐語）:「アップデートの通知を一度消すと二度と現れない認識でいいですか？ これは厳しいため、一時的に目立たない表示に変える、という方法にはできませんか」
- 製造の回答: 「二度と」ではない（もっと新しい版が出れば再び出る）。ただし、同じ版のあいだはバナーも設定画面の版の横も一切出ず、戻す操作も無い。
- AskUserQuestion の選択: **「控えめな表示に畳む (推奨)」**。実装の指示（逐語）は「その内容で実装を進めてください」。
- **決定 #5（`M49-overview` §3）と指示書 §4.2 の挙動を、開発者が改めたもの**である。設計伝達レポート §3-1 に記録した。

### 11.2 as-built（コミット `5272c9c`）

| 面 | as-built |
|---|---|
| 操作 | ［この版は知らせない］→ **［小さく表示する］** |
| 畳んだ後のバナー | 青い大きいバナーは消え、**同じ場所に灰色の小さな 1 行**「ⓘ 新しい版 x.y.z があります　ダウンロードページ↗」（`app-update-compact`）。**知らせそのものは消えない** |
| 畳んだ後の設定画面 | 版の横の「新しい版 x.y.z があります」は**灰色で残る**（`data-collapsed="true"`）。［小さく表示する］は畳んでいないときだけ出す。「今すぐ確かめる」の結果から「お知らせしない設定にしています」を外した（新しい版があるときは版の横に出ている） |
| 戻るとき | もっと新しい版が出たら大きいバナーへ戻る（サーバが判定）。同じ版のあいだは再起動しても畳んだまま |
| API | `POST /api/notices/app-update/collapse`（204 ／ 409 `no_update_to_collapse` ／ 500）。GET の `updateAvailable` は**畳んでも true**。`collapsedVersion` は最新の版を畳んでいるときだけ載る |
| 告知ファイル | `.app-update-notice.json` の中身を `{"collapsedVersion": …, "at": …}` へ。ファイル名は不変 |
| 名前 | Go `Collapse` ・`ErrNothingToCollapse` ・`CollapseAppUpdate` ・`ErrorCodeNoUpdateToCollapse`、TS `useCollapseAppUpdate` ・`API_ERROR_CODE_NO_UPDATE_TO_COLLAPSE`、i18n `appUpdate.collapse` ・`compact` ・`compactOpen`（`dismiss` ・`dismissedNotice` は削除）。**リリース前のため互換は残していない** |
| 文書 | 操作説明書の「この版は知らせない」の項目を「小さく表示する」へ。README ・`dist-readme.txt` はこの操作に触れていない（`grep "知らせない"` 0 件） |

**文言（承認の外で足したもの）**: 「小さく表示する」/"Show smaller"、「新しい版 {{version}} があります」/"A new version {{version}} is available"、「ダウンロードページ」/"Download page"。**選択肢のプレビューで示した形のとおり**である。

### 11.3 テスト（逐語）

- Go: `TestCollapse_KeepsNoticeWhileSameVersion_ExpandsOnNewer`（畳んでも `UpdateAvailable`=true ・同じ版で確かめ直しても畳んだまま ・新しい版で外れる ・再起動の後も畳んだまま）・`TestCollapse_Errors` ・`TestAppUpdate_FlowNewerCollapseNewer`（旧名の `/dismiss` が 404/405 であることも）・`TestAppUpdate_CollapseErrors` ・`TestCollapseAppUpdate_RoundTrip`。
- Vitest: 畳むと小さな 1 行が残りリンクが同じ公式のページ ・版の横は `data-collapsed="true"` ・本文なしの POST ／ 畳んでいない版は大きいバナー（在る ・無いの両方）。
- E2E（`make e2e-only P=m49-02`）: `3 passed (36.8s)`。test 1 は「畳む → 小さな 1 行 → 再読み込みでも同じ → 一覧でも同じ → 設定の版の横は灰色 → v9.9.10 で大きいバナーへ戻る」。

段 (ii)（**再レビューの取り込み後**。HEAD `4534a7b`。§5.6 の記録を、これで差し替える）:

```
make test-go-debug → GO-DEBUG EXIT=0 ／ FAIL 0 件 ／ ok 71 パッケージ
make test-go       → GO EXIT=0 ／ FAIL 0 件 ／ ok 70 パッケージ
make test-web      → WEB EXIT=0 ／ Test Files 253 passed (253) ／ Tests 3328 passed (3328)
make e2e           → E2E EXIT=0 ／ 459 passed (8.9m) ／ ✘ 0 件
```

（`5272c9c` の直後にも同じ 4 本を回し、同じ件数で EXIT=0 だった。E2E は 9.1m。）

### 11.4 再レビュー（2 往復目）

- fresh subagent（非 fork）。対象 `726b9c4..5272c9c`。報告は `docs/progress/m49-02-review.md` の末尾「再レビュー（2 往復目）」。
- **指摘＝高 2 ／ 中 1 ／ 低 3。全 6 件を採用、「高」の不採用 0 件。** 高の 2 件は改名の取りこぼし（`SettingsHeaderInfo.tsx` ・`query-keys.ts` の注記）。製造の走査が `features/app-update` に限られていたため。
- 取り込みのコミット `4534a7b`。**再レビューの往復はこれで上限の 2 回**。未解消のまま止めた項目は無い。

### 11.5 開発者の手動確認への影響

設計伝達レポート §4-1 の手順のうち「この版は知らせない」に当たる操作は、**「小さく表示する」と読み替える**。期待は「バナーが消える」ではなく、「**灰色の小さな 1 行に変わり、設定画面の版の横は灰色で残る**」である。

## 12. 開発者の手動確認（2026-10-04）

- **結果**: 問題なし。開発者の報告（逐語）＝「動作確認問題なし。レポートを設計卓へ渡していいですね？」
- **対象**: 設計伝達レポート §4-1 の手動確認（本物の GitHub ・Windows の配布物）。開発者へ渡した手順書の A（新しい版の知らせ ・小さく表示する）・B（オフライン）・C（切る）を必須とした。「この版は知らせない」に当たる操作は §11.5 の読み替え（小さく表示する）による。
- **★範囲**: 余裕があればとした D〜G（最新の版 ・ブラウザの通信 ・LAN のスマホ ・社内の網）のどこまでを行ったかは、報告に無い。製造は推測で書き足さない。
