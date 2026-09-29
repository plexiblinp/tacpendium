# M42-06 完了報告 — バックアップの API を他のサイトからの POST から守る ／ 手動バックアップの連打

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M42-06-backup-api-guard-and-repeat.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M42-06-review-checklist.md` v1.0.0 |
| CHANGE | `CHANGE-250`（起票済み。設計書本体は触っていない） |
| ブランチ ／ 着手基点 | `claude/hopeful-lamport-d7l6u9` ／ `79f3929`（取り込みは行っていない） |
| 実施日 | 2026-09-26 |
| 新規依存 ／ マイグレ消費 ／ スキーマ変更 | 0 ／ 0 ／ 0（`git diff --stat 79f3929 -- go.mod go.sum web/package.json migrations/` は空。`ls migrations/` の最大は `000009` のまま） |

---

## 0. 解決と計画の承認（§9.4 の 2 点）

- `/ipf M42-06` は接頭語の規則 1 で `M42-06-backup-api-guard-and-repeat.md` の 1 件に確定した。`docs/progress/` の実施済みの証跡は 0 件だった。
- Plan で開発者へ示し、次のとおり決まった（2026-09-26。AskUserQuestion の回答の逐語）。
  - **(A) の形**＝「**(b) 標準ライブラリで照合 (推奨)**」＝`net/http.CrossOriginProtection` を `/api` の入口に置き、他のサイトからの書き込みを 403 `cross_origin_rejected` で拒む。
    - 途中で開発者から「推奨案について、本アプリの基本的に自宅内LANで利用の観点から、コスパはどう思いますか？動作への影響等が気になる。」と問いがあった。そこで次の 3 点を説明した上で、改めて選んでもらった。
      - 攻撃者は LAN の相手ではなく、同じ PC のブラウザで開いた別のサイトであること。
      - 費用は約 30 行と 0 依存であること。
      - 正規の経路（LAN の IP ・curl ・Vite ・Playwright）が通ること。
  - **(B) の形**＝「**変更なしなら取らない＋一回押したら設定画面を開き直すまでボタン非活性**」（開発者の自由記述）。
    - 補足の問い「失敗したときも止めるか」には「**失敗したときは押せるまま (推奨)**」と答えた。
- 計画の承認＝ExitPlanMode で承認（2026-09-26）。

## 1. §3.3 着手前の確認（HEAD `79f3929` で実査）

| # | 結果 |
|---|---|
| 1 | **書き込み系の API は本番 50 本 ・`-tags debug` で 3 本足して 53 本**。<br>数え方は、ルートの登録（`internal/api/*/routes.go`）から `grep -rnE '\.(POST\|PUT\|PATCH\|DELETE)\(' internal/api --include='routes*.go'` を取り、53 行のうち debug の 3 行を除いた。<br>`routes*.go` 以外での登録（`e.POST` ・`Any` ・`Match`）は 0 件だった。<br>表は §1-1 に置く |
| 2 | **単純な要求として他のサイトから届く形**は、`POST` の本文なし ・`text/plain` ・フォーム ・multipart である。<br>今の API のうち処理まで届いていたのは次のとおり。<br>・本文なしの POST 9 本（§1-1 の「本文なし」）は完走していた。<br>・multipart の 2 本（`/import/csv/preview` ・`/import/csv`）は、multipart を実際に読んでいた。<br>・Bind の POST は、`text/plain` なら 400、フォーム ・multipart なら零値の構造体で処理へ入っていた。<br>**CORS の前提**: `internal/api/middleware/cors.go` が `Access-Control-Allow-*` を返すのは許可 Origin にだけである。したがって、他のサイトからの JSON の POST ・`PUT` ・`PATCH` ・`DELETE` は preflight で止まり、送られない（HEAD で成り立つ）。<br>**★本サブの検査はこの前提に依存しない**（サーバ側で `PUT` ・`PATCH` ・`DELETE` も拒む＝テスト `TestCrossOrigin_RejectsOtherWriteMethods`） |
| 3 | **正規の経路の `Origin` と `Host`**:<br>・本番の画面は同一オリジンである（`http://127.0.0.1:<port>` ／ `http://localhost:<port>` で開けば、`Origin` と `Host` が一致する）。<br>・LAN の端末は `http://<LAN IP>:<port>`（QR ＝ `config.network.lanUrl`）で開くため、`Origin` と `Host` が一致する。起動時の案内に出る副 NIC の IP でも一致する。<br>・Vite の dev ／ preview は、`web/vite.config.ts` の `changeOrigin:false` により `Host` と `Origin` が `localhost:5273` のまま届く。<br>・`curl`（`scripts/e2e-m4-01.sh`）と Playwright の `request.*` は `Origin` を送らない。<br>**★照合の基準は「`Origin` のホスト＝要求の `Host`」（許可リストではない）なので、上のすべてが通る**。<br>実機の LAN（別の端末）はクラウド環境では確かめられない（私用アドレスが無い＝followup `cloud-env-cannot-start-lan-mode`）。テストの `Host` と `Origin` の組み合わせは、実際のブラウザの形に合わせた。**⇒ 開発者の実機確認で、別の端末からの保存 ・手動バックアップが通ることを確かめた（2026-09-27・§11）** |
| 4 | **検査に当たりうる既存の呼び出し**:<br>・Playwright の直接の書き込みは 254 か所・48 ファイル（うち `web/e2e/support/` が 7 ファイル。数えたコマンドは `grep -rnE "request\.(post\|put\|patch\|delete)\(" web/e2e \| wc -l`）。すべて `request.*` で `Origin` を送らない（`extraHTTPHeaders` ・`newContext` は 0 件）。<br>・画面内の `fetch` は GET だけである。<br>・`scripts/e2e-m4-01.sh` の `curl` も `Origin` を送らない。<br>・Go の `httptest` は、境界テスト（`boundary_test.go`）だけが他の Origin の書き込みを送っていた（§2-3 の期待の変更）。<br>**★他の走行中のサブ（`M48-02` ・`M48-03`）への注意**: E2E で `request.*` を使う限り当たらない。`page.evaluate` の中の `fetch` で他の Origin を付けた書き込みを送ると 403 になる（通常の同一オリジンの `fetch` は当たらない） |
| 5 | **手動バックアップの流れ**:<br>`POST /api/backups` → `Handler.Create` → `service.Create`（`sync.Mutex` で直列）→ `snapshot.TakeManual`（`VACUUM INTO` ・整合性検査 ・手動 5 世代へ整理）。<br>**変更を知る手段の比較**:<br>・ファイルの更新日時は、WAL のため commit が `-wal` へ入り、本体が動かないので使えない。<br>・内容のハッシュは、毎回 DB 全体を読むので費用が大きい。<br>・`updated_at` の最大値は、タグ ・プリセット等が列を持たないので取りこぼす。<br>・アプリの書き込みのたびに世代番号を持つ方式は、書き込み経路 24 か所に手を入れることになる。<br>・**`PRAGMA data_version`（専用の接続を 1 本保持）** が、確かさ（他の接続の commit で必ず変わる）と費用（PRAGMA 1 回）の両方で最良だった。<br>★「プロセスの中の変化しか見ない」は本用途では問題にならない（DB を書くのはこのプロセスだけ＝`detectRunningInstance`。再起動の直後は必ず取る） |
| 6 | **E2E 全数の基準値**（着手時）: `401 passed (7.9m)` ／ `EXIT=0`。<br>**★注記**: 基準値の走行は着手直後に背景で起動した。起動と Go のビルドが実装の最初のコミット前の編集と重なったため、ビルドに編集が含まれたかは確定できない。**本数（401）の基準としてだけ使う** |

### 1-1. 書き込み系の API の全数と、各経路の検査の結果

**★検査は `e.Use` で全経路に掛かる（`cmd/tacpendium/main.go`。経路で絞らない）。⇒ 下表のすべてで、他のサイトから送れる形（`text/plain` ・フォーム ・multipart ・本文なし、他の `Origin` ／ `Sec-Fetch-Site: cross-site`）は 403 `cross_origin_rejected` になり、ハンドラへ入らない。** 代表の実測はテスト `TestCrossOrigin_*` と `TestBoundary_ForeignOriginNonGETIsRejectedBeforeHandler`（§4-2）。

| # | メソッド | パス | 本文 | 検査 |
|---|---|---|---|---|
| 1 | POST | /api/combos | JSON | 拒む |
| 2 | POST | /api/combos/check-duplicate | JSON | 拒む |
| 3 | PATCH | /api/combos/:id | JSON | 拒む |
| 4 | PUT | /api/combos/:id | JSON | 拒む |
| 5 | DELETE | /api/combos/:id | なし | 拒む |
| 6 | POST | /api/combos/:id/restore | なし | 拒む |
| 7 | DELETE | /api/combos/:id/permanent | なし | 拒む |
| 8 | POST | /api/combos/:id/materialize | JSON | 拒む |
| 9 | POST | /api/combos/:id/acknowledge-version | なし | 拒む |
| 10 | POST | /api/presets | JSON | 拒む |
| 11 | PUT | /api/presets/:id | JSON | 拒む |
| 12 | DELETE | /api/presets/:id | なし | 拒む |
| 13 | POST | /api/presets/:id/recipe-cache/rebuild | なし | 拒む |
| 14 | PATCH | /api/moves/:id | JSON | 拒む |
| 15 | POST | /api/moves/:id/rush-variant | なし | 拒む |
| 16 | POST | /api/tags | JSON | 拒む |
| 17 | PATCH | /api/tags/:id | JSON | 拒む |
| 18 | DELETE | /api/tags/:id | なし（query） | 拒む |
| 19 | POST | /api/users | JSON | 拒む |
| 20 | PATCH | /api/users/:id | JSON | 拒む |
| 21 | POST | /api/intake/resolve | JSON | 拒む |
| 22 | POST | /api/intake/csv | JSON | 拒む |
| 23 | POST | /api/combo-punish-starters | JSON | 拒む |
| 24 | DELETE | /api/combo-punish-starters | JSON | 拒む |
| 25 | POST | /api/combo-punishes | JSON | 拒む |
| 26 | DELETE | /api/combo-punishes | JSON | 拒む |
| 27 | POST | /api/combo-punish-prunings | JSON | 拒む |
| 28 | DELETE | /api/combo-punish-prunings | JSON | 拒む |
| 29 | POST | /api/combo-punish-curations | JSON | 拒む |
| 30 | DELETE | /api/combo-punish-curations | JSON | 拒む |
| 31 | POST | /api/import/csv/preview | **multipart** | 拒む |
| 32 | POST | /api/import/csv | **multipart** | 拒む |
| 33 | POST | /api/combos/:comboId/setups | JSON | 拒む |
| 34 | POST | /api/combos/:comboId/setups/check-duplicate | JSON | 拒む |
| 35 | POST | /api/combos/:comboId/setup-links | JSON | 拒む |
| 36 | DELETE | /api/combos/:comboId/setup-links/:setupId | なし | 拒む |
| 37 | PATCH | /api/setups/:id | JSON | 拒む |
| 38 | DELETE | /api/setups/:id | なし（query） | 拒む |
| 39 | POST | /api/setups/:id/restore | なし | 拒む |
| 40 | DELETE | /api/setups/:id/permanent | なし | 拒む |
| 41 | PUT | /api/combos/:comboId/setups/:setupId/results | JSON | 拒む |
| 42 | DELETE | /api/combos/:comboId/setups/:setupId/results | なし（query） | 拒む |
| 43 | PUT | /api/config | JSON | 拒む |
| 44 | POST | /api/auth/login | JSON（8 KiB 上限） | 拒む |
| 45 | POST | /api/auth/logout | なし | 拒む |
| 46 | POST | /api/auth/password | JSON（8 KiB 上限） | 拒む |
| 47 | POST | /api/notices/data-migration/ack | なし（ファイルを書く） | 拒む |
| 48 | POST | /api/notices/game-update/postpone | なし（ファイルを書く） | 拒む |
| 49 | POST | /api/backups | なし（スナップショットを作る） | 拒む |
| 50 | POST | /api/backups/restore | JSON | 拒む |
| D1 | POST | /api/debug/moves/:id/game-version | JSON（debug のみ） | 拒む |
| D2 | POST | /api/debug/combos/:id/baseline-version | JSON（debug のみ） | 拒む |
| D3 | DELETE | /api/debug/notices/game-update | なし（debug のみ） | 拒む |

- **本文なしの POST は 9 本**（#6 ・9 ・13 ・15 ・39 ・45 ・47 ・48 ・49）。**multipart は 2 本**（#31 ・32）。
- **GET で書く経路**: `GET /api/combos/:id/recipe?preset_id=`（`internal/api/combo/handler.go` → `notation.ResolveComboRecipe`）がキャッシュの取りこぼしのときに `combos.recipe_cache` と **`combos.updated_at`** を UPDATE する（`internal/repository/combo/repository.go` の `UpdateRecipeCache`。レビュー 中-3 で `updated_at` も進むことを確かめた）。
  - 派生キャッシュであり、利用者の入力は変わらない。他のサイトから叩いても、正しい値でキャッシュが埋まるだけである。★ただし `updated_at` が進むため、「更新日時の順」の並びと、手動バックアップの「変更の有無」の判定（「変わった」側）に影響しうる。既存の振る舞いであり、本サブでは変えない。
  - **⇒ 対象外のまま置く**（CHANGE-250 §2-a の「GET で書き込む経路を持たない前提」は、この 1 本の例外を明記して反映してほしい＝§6）。
  - `GET /api/backups` は一覧を読むだけである（`snapshot.ListAll`。ファイルを作らない）。

## 2. 実装

### 2-1. 変更したファイル（`git diff --stat 79f3929`）

```
 cmd/tacpendium/main.go                             |  18 ++
 internal/api/backup/dto.go                         |   5 +-
 internal/api/backup/handler.go                     |  17 +-
 internal/api/backup/handler_test.go                |  29 ++-
 internal/api/middleware/auth_test.go               |   1 +
 internal/api/middleware/boundary_test.go           |  57 ++++--
 internal/api/middleware/cors.go                    |   4 +-
 internal/api/middleware/cross_origin.go            |  43 ++++
 internal/api/middleware/cross_origin_test.go       | 219 +++++++++++++++++++++
 internal/infra/db/change_watcher.go                |  65 ++++++
 internal/infra/db/change_watcher_test.go           |  85 ++++++++
 internal/model/api_error.go                        |   9 +
 internal/service/backup/service.go                 |  60 +++++-
 internal/service/backup/service_test.go            | 165 +++++++++++++++-
 web/e2e/m42-03-backup-restore.spec.ts              |  46 +++++
 web/src/constants/api-error.ts                     |   9 +
 web/src/features/backup/types.ts                   |   6 +
 .../features/config/SettingsSectionData.test.tsx   |  49 ++++-
 web/src/features/config/SettingsSectionData.tsx    |  23 ++-
 web/src/locales/en.json                            |   1 +
 web/src/locales/ja.json                            |   1 +
 21 files changed, 876 insertions(+), 36 deletions(-)
```

（Phase A の時点。Phase C 以降の差分は §7 と §10 に記す）

- **新規のつもりのファイル 4 本**（`cross_origin.go` ・`cross_origin_test.go` ・`change_watcher.go` ・`change_watcher_test.go`）は、いずれも `+` だけである（作る前に `ls` で同名が無いことを確かめた＝`E-225`）。
- deletions のあるファイルは既存ファイルだけである。
  - `boundary_test.go` の 57 行は、旧テストの本文と冒頭のコメントを書き換えた分である（§2-3）。
  - `service_test.go` は `Create` の戻り値の形に合わせた 3 行である。

### 2-2. 構成

- **(A)** 新規 `internal/api/middleware/cross_origin.go` の `CrossOrigin()` は、`http.NewCrossOriginProtection()` を 1 回作り、要求ごとに `Check` を呼ぶ。
  - エラーなら 403 `{"error":{"code":"cross_origin_rejected",...}}` を返し、`next` を呼ばない。
  - `main.go` では `CORS` の直後 ・`Auth` の前に置く。
  - 判定は標準ライブラリどおりである。
    - `GET` ・`HEAD` ・`OPTIONS` は通す。
    - `Sec-Fetch-Site` が `same-origin` ／ `none` なら通し、それ以外は拒む。
    - `Sec-Fetch-Site` が無ければ、`Origin` のホストと `Host` を照合する。
    - どちらも無ければ通す。
  - エラーコード `ErrorCodeCrossOriginRejected` ／ `API_ERROR_CODE_CROSS_ORIGIN_REJECTED` を同期して足した。
- **(B)** 新規 `internal/infra/db/change_watcher.go` の `ChangeWatcher` は、プールから 1 本借りた接続で `PRAGMA data_version` を返す。
  - `main.go` で起動時に作り、`sqlDB` より先に閉じる（`defer` の順序。再起動の周回で DB ファイルを差し替える前に接続を返すため）。
  - `service.Create` は、取る前に値を読む。前回の手動バックアップを取ったときと同じ値で、そのファイルが一覧に残っていれば、取らずに `CreateResult{Info: 直前, Created: false}` を返す。
  - 値が読めないとき ・`ChangeToken` が nil のとき ・前回のファイルが消えているときは取る。
  - 失敗したときは覚えない。
  - ハンドラは、取ったら 201、取らなかったら 200 を返す。どちらも `{ backup, folder, created }`。
  - 画面（`SettingsSectionData.tsx`）は次のとおりにした。
    - 結果が成功（取れた ／ 変更なし）なら、コンポーネントを作り直すまでボタンを `disabled` にする。失敗のときは押せるまま。
    - `created:false` なら `settings.data.backupUnchanged` を出す。

### 2-3. 設計判断とその理由

- **既存テストの期待の変更（1 本）**: `TestBoundary_ForeignOriginNonGETIsProcessedWithoutCORSHeaders`（200 を期待）を、`TestBoundary_ForeignOriginNonGETIsRejectedBeforeHandler`（403 ・ハンドラ未到達 ・CORS ヘッダなし）へ改めた。
  - **理由＝CHANGE-250 で開発者が決めた振る舞いの変更そのものであり、旧テストはその旧仕様を固定していた。**
  - 旧テストのコメントが止めない理由として挙げていた 2 経路（curl 相当 ・Vite の proxy）は、Origin と Host の照合では壊れない。これは同じファイルの `TestBoundary_CurlEquivalentReachesAuthRoutes` ・`TestBoundary_SameOriginPathNeverEngagesCORS` と、新規の `TestCrossOrigin_AllowsLegitimateWrites` が引き続き固定している。
  - チェックリスト §8「既存のテストの期待値を変えた」との関係は §7 のレビューで判定を受ける。
- **境界テストの補助関数の `Host` を実際の形に揃えた**（期待値は変えていない）。
  - 旧 `boundaryRequest` は `httptest` の既定の `Host`（`example.com`）のまま、許可 Origin（`http://192.168.1.23:47318` 等）を付けていた。これは実在しない組み合わせであり、照合を入れると LAN のテストが偽の赤になる。
  - そこで、許可 Origin からの要求はその Origin の host:port へ届き、他のサイトからの要求は `127.0.0.1:47318` へ届く形にした。
- **`auth_test.go` の `newAuthServer`** に `CrossOrigin` を 1 行足した（「本番と同じ順序」をうたう関数のため）。期待値の変更はない。
- **(A) の置き場所**: `Auth` の前に置いた。拒む要求を認証 ・利用者解決 ・ハンドラへ入れないためである。パスワード有効時も、他のサイトからの書き込みは 401 ではなく 403 になる（`TestCrossOrigin_RejectsEvenWhenPasswordEnabled`）。同一オリジンの未認証は今までどおり 401 である。
- **(B) の値の性質（実測）**: `data_version` は `wal_checkpoint(TRUNCATE)` でも変わった。これは「変わった」と誤って取る側（安全側）であり、変更を取りこぼす側には誤らない。稼働中に TRUNCATE を打つ経路は無い（`datadir` の checkpoint は DB を開く前の起動時だけ）。
  - `VACUUM INTO`（別の接続）では変わらないことを実 DB で確かめた（`TestService_CreateSkipsWhenUnchanged`）。
  - この性質を `db` パッケージのテストの主張から外し、コメントに実測として書いた。

### 2-4. 推測で決めた点

- **推測**: 取らなかったときの応答を **200 ＋ `created:false`** にした（エラーにしない）。利用者の操作としては失敗ではないため、画面は緑でも赤でもない灰色の 1 行を出す。
- **推測**: 文言。
  - ja「前回のバックアップ（{{when}}）から変更がないため、新しく取りませんでした。保存先: {{folder}}」
  - en「Nothing has changed since the last backup ({{when}}), so no new backup was taken. Location: {{folder}}」
  - `when` は直前の手動バックアップの日時である。問い合わせを促す文言は置いていない。
- **推測**: 「開き直す」は、設定画面のデータの節（`SettingsSectionData`）が作り直されること（画面の再読み込み ・他の画面へ移って戻る）とした。

## 3. 安全の要点（チェックリスト §0.2）

| # | 要点 | 確かめ |
|---|---|---|
| 1 | 他のサイトから送れる形の書き込みが、全数で拒まれる | 検査は `e.Use` で全経路に掛かる（§1-1）。本文の形 4 種 × 送り方 3 種 × 代表 3 経路と、`PUT` ・`PATCH` ・`DELETE`、同じホストの別ポートで 403 ・ハンドラ未到達を確かめた（§4-2） |
| 2 | 同じアプリの画面と LAN の画面からの操作が通る | `127.0.0.1` ・`localhost` ・LAN の IP（代表 ・副 NIC）・Vite の preview ・`Sec-Fetch-Site: same-origin` ／ `none` ・Origin なし で 200 を確かめた（§4-2）。E2E 全数（Vite 経由の同一オリジン。画面の操作はブラウザが同一オリジンの Origin を送る）が `402 passed` ・`EXIT=0`（Phase A・§4-1）。Phase C の後の全数は §10 |
| 3 | 簡易パスワードの挙動が変わらない | `auth_test.go` の全テストが期待値そのままで緑。同一オリジンの未認証は 401 のまま（`TestCrossOrigin_RejectsEvenWhenPasswordEnabled`）。プリフライトはパスワード有効でも 204 のまま |

## 4. テスト・検査の実測

### 4-1. 段 (ii) 全数（Phase A の終了時点・コミット `e803a39`）

触った面は API ・サービス ・infra ・model ・画面 ・E2E spec である（`rules-work-map` §1.1）。E2E 全数を回す面に当たる。

```
$ make test-go > go.txt 2>&1; echo "EXIT=$?"          → EXIT=0 ／ grep -cE "^--- FAIL|^FAIL" → 0
$ make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?" → EXIT=0 ／ FAIL 0 ／ ok 64 パッケージ
$ make test-web > web.txt 2>&1; echo "EXIT=$?"        → EXIT=0 ／ Test Files 241 passed (241) ／ Tests 3121 passed (3121)
$ make e2e > e2e.txt 2>&1; echo "EXIT=$?"             → EXIT=0 ／ 402 passed (7.0m) ／ ✘ の行 0（着手時の 401 ＋ 新規 1）
$ make e2e-only P=m42-03                              → EXIT=0 ／ 2 passed（既存 1 ＋ 新規 1）
$ bash scripts/check-enum-sync.sh                     → EXIT=0
$ bash scripts/check-import-order.sh                  → EXIT=0
$ bash scripts/check-browser-storage-keys.sh          → EXIT=0
```

**常設の検査の全数は、完了報告を書き終えた後に §10 で回す**（1 本目は `check-artifact-integrity.sh`）。

### 4-2. 足したテスト（指示書 §5 の表との対応）

| §5 の行 | テスト |
|---|---|
| (A) 拒む側 | `TestCrossOrigin_RejectsSimpleCrossSitePOSTs`（`/api/backups` ・`/api/import/csv` ・`/api/combos/1` × `text/plain` ・フォーム ・multipart ・本文なし × 「Origin のみ」「Origin ＋ Sec-Fetch-Site」「Sec-Fetch-Site のみ」＝36 通り。403 ・ハンドラ呼び出し 0 回・`cross_origin_rejected`）／ `TestCrossOrigin_RejectsOtherWriteMethods` ／ `TestCrossOrigin_RejectsSameSiteOtherPort` ／ `TestCrossOrigin_RejectsEvenWhenPasswordEnabled` ／ `TestBoundary_ForeignOriginNonGETIsRejectedBeforeHandler`（登録の違う 7 経路） |
| (A) 通す側 | `TestCrossOrigin_AllowsLegitimateWrites`（8 通り × 本文の形 4 種 ＋ JSON。**Host が違う LAN の IP で開いた画面を含む**＝「在る条件と無い条件の両方」）／ `TestCrossOrigin_SafeMethodsAreNotChecked`（他の Origin の GET は通る ・プリフライトはパスワード有効でも 204） |
| (A) 既存 | 既存テストは緑のまま（§2-3 の 1 本を除き、期待値は変えていない）。E2E の直接の呼び出しは `Origin` を送らないため直す必要が無かった |
| (B) | Go: `TestService_CreateSkipsWhenUnchanged`（実 DB ・実 `VACUUM INTO`。手動の世代数 5 を超えて 7 回押しても手動は 1 本のまま・直前のものを返す・書き込みの後は取れる）／ `TestService_CreateTakesWhenPreviousFileIsGone` ／ `TestService_CreateTakesWhenTokenUnavailable`（nil ・エラー）／ `TestService_CreateFailureDoesNotRemember` ／ `TestChangeWatcher_TokenMovesOnlyOnCommits` ／ `TestChangeWatcher_CloseReturnsConnection` ／ `TestHandler_Create_CreatedFlag`（201 ／ 200）<br>Vitest: 「取れたら、開き直すまでボタンを押せない」「変更が無く取らなかったら、その理由を出し、ボタンを押せない」「失敗したときはボタンを押せるまま」<br>E2E: `M42-06: 変更が無ければ取らず理由を出し、手動の世代が増えない`（`web/e2e/m42-03-backup-restore.spec.ts`。取れる → 押せない → 開き直して押すと「変更がないため」＋手動の一覧が変わらない → データを変えると取れる） |
| (A) 本物のバイナリの配線（Phase C で追加＝レビュー 中-1） | E2E `web/e2e/m42-06-cross-origin-guard.spec.ts`: 他のサイトの Origin からの `text/plain` の POST は 403 ・タグが増えない ／ 本文なしの `POST /api/backups` は 403 ・一覧の本数が変わらない ／ 同じ画面の Origin からは作成 ・削除が通る |

- 既存の Vitest「押すと日時と保存先を出す」の応答の見本に `created: true` を足した（応答の形に合わせただけで、期待値は変えていない）。

### 4-3. 破壊確認（playbook §4.32）

**(A)** `cross_origin.go` の条件を `if err := protection.Check(c.Request()); err != nil && false {` へ壊した（型は通る）→ `go test ./internal/api/middleware/` は `EXIT=1`。赤の行:

```
--- FAIL: TestBoundary_ForeignOriginNonGETIsRejectedBeforeHandler (0.00s)
--- FAIL: TestCrossOrigin_RejectsSimpleCrossSitePOSTs (0.00s)
--- FAIL: TestCrossOrigin_RejectsOtherWriteMethods (0.00s)
--- FAIL: TestCrossOrigin_RejectsSameSiteOtherPort (0.00s)
--- FAIL: TestCrossOrigin_RejectsEvenWhenPasswordEnabled (0.00s)
    cross_origin_test.go:118: POST /api/backups [Origin only / text/plain] = 200, want 403
    cross_origin_test.go:121: POST /api/backups [Origin only / text/plain]: handler called 1 times, want 0 (書き込みに入った)
```

**狙った拒む側の 5 本だけが赤である（通す側は緑のまま）。** 元へ戻して緑を確かめた（`git diff --stat` は空）。

**(B)** `service.go` の比較を `... && s.lastManual.token == token && false {` へ壊した → `EXIT=1`。赤の行:

```
--- FAIL: TestService_CreateSkipsWhenUnchanged (0.01s)
    service_test.go:364: press 2: {Info:{Path:.../snapshots/manual-v9-20260926-153354-2.db Kind:manual ... Created:true}, want not created and the first backup
```

元へ戻して緑を確かめた。

**(C) 配線（Phase C・レビュー 中-1）** `cmd/tacpendium/main.go` の `e.Use(mw.CrossOrigin())` をコメントにした → `make e2e-only P=m42-06` は `EXIT=2`。赤の行:

```
  ✘  1 [chromium] › e2e/m42-06-cross-origin-guard.spec.ts:13:1 › M42-06: 他のサイトの Origin からの POST は 403 で、データが変わらない ／ 同じ画面の Origin は通る (54ms)
    Expected: 403
    Received: 400
        at /home/user/combomgr/web/e2e/m42-06-cross-origin-guard.spec.ts:26:28
```

（400 は、検査が無いと `text/plain` の本文が Bind で拒まれるためである。フォームや本文なしなら処理まで届く＝§1-1）元へ戻して `make e2e-only P=m42-06` が `EXIT=0` ・`1 passed` になることを確かめた。

## 5. §4.3 否定形確認

指示書の表は「該当なし」である。あわせて、本サブで失効させた記述（「許可外 Origin の書き込みもサーバは止めない」「CSRF は SameSite の 1 本立て」）を 3 面で走査した（`rules-verify-and-report` §4.45）。

- **コメント**: `grep -rnE "1 本立て|サーバ側では(止|拒)|サーバは止めない|許可外.*(通す|処理する)|CSRF 対策は" internal cmd web/src web/e2e` → 2 件。どちらも `boundary_test.go` の「旧版の…は失効した」と書いた行である。`cors.go` の「ブラウザ側で拒否される」は、後段の `CrossOrigin` を名指す形へ直した。
- **利用者に見える文字列**: 該当なし（`settings.data.backupHint` は連打に触れていない）。
- **設計書**: `DES-002` §4.4「許可外 Origin を、サーバ側では拒否しない（これは意図である）」と「CSRF 対策＝`SameSite=Strict` Cookie の 1 本立て」が失効する。§4.2.1 ・`DES-005` §5.16 の「既知の残課題」の注記も閉じる対象である。**設計書は編集していない**（受理の手番で設計卓が反映する＝§6）。

## 6. CHANGE-250 §2 と as-built の突き合わせ

| # | 通知書 §2（反映案） | as-built |
|---|---|---|
| a | 入口の検査の形 ・拒む要求のステータスとコード ・通す基準 ・GET は対象外 | **形**: `net/http.CrossOriginProtection`（`Sec-Fetch-Site`、無ければ `Origin` のホストと `Host` の照合、どちらも無ければ通す）。`/api` だけでなく `e.Use` で全経路に掛かる（静的配信は GET のみ）。<br>**拒む**: 403 `cross_origin_rejected`。<br>**通す**: 同一オリジン（`127.0.0.1` ・`localhost` ・LAN の IP。副 NIC を含む）・Vite の proxy ・Origin なし（curl ・Playwright）。<br>**★CORS の許可 Origin の一覧とは独立している**（照合は一覧を使わない）。<br>**GET**: 対象外。**例外として `GET /api/combos/:id/recipe` が派生キャッシュ（`recipe_cache`）と `updated_at` を書く**（利用者の入力は変わらない）。<br>**★§4.4 の「許可外 Origin をサーバでは拒否しない」「CSRF は SameSite の 1 本立て」は失効する**。止めない理由とされた curl ・Vite の 2 経路は照合で壊れない |
| b | §4.3 のエラーコード | `cross_origin_rejected`（403）。`internal/model/api_error.go` と `web/src/constants/api-error.ts` に同期した |
| c | 手動バックアップを取らない場合の応答 | 前回の手動バックアップ（今の周回で取ったもの）から `PRAGMA data_version` が変わっておらず、そのファイルが一覧に残っていれば取らない。**200** `{ backup: 直前の手動, folder, created: false }` を返す。取ったときは 201 で `created: true`。<br>再起動の直後 ・値が読めないとき ・前回のファイルが消えたときは取る。失敗は覚えない |
| d | `DES-005` §5.16 の取らなかった理由の表示 | 灰色の 1 行 `settings-backup-unchanged`（§2-4 の文言）。**★ボタンは、取れた ／ 変更なしのとき、設定画面を開き直すまで押せない。失敗のときは押せるまま**（開発者の決定。通知書に無い画面の振る舞いであり、反映の対象） |

## 7. レビュー結果（Phase B ／ Phase C）

- レビュー報告書: `docs/progress/m42-06-review.md`（fresh な subagent。チェックリスト §8 の重大は 0 件）。
- 指摘は 8 件（高 0 ・中 4 ・低 4）。**「高」指摘の不採用は 0 件**（「高」が 0 件のため）。中 ・低はすべて採用した（低-1 は記録として設計卓へ回す）。採否と理由は報告書末尾の「取り込み結果（自動トリアージ）」にある。
- 再レビューの往復: 0 回。
- Phase C で変えたもの:
  - `web/e2e/m42-06-cross-origin-guard.spec.ts`（新規）
  - `main.go`（`ChangeWatcher` が作れなくても起動を止めない）
  - `cross_origin.go`（診断文を日本語に。godoc に GET の例外と全経路に掛かることを書いた）
  - `api_error.go` ・`api-error.ts` のコメント

## 8. ■ 併せて更新が要るもの

- **説明書（`M42-05` への申し送り）**:
  - 手動バックアップは「前回から変更が無ければ新しく取らず、その旨を出す」「押した後は設定画面を開き直すまで押せない（失敗したときは押し直せる）」。
  - 他のサイトのページから本アプリへの書き込みは拒まれる（利用者が意識する操作はない）。
- **設計書（設計卓が受理の手番で）**: `DES-002` §4.4（CORS ・CSRF の節の書き換え）・§4.3 ・§4.2.1（`created` ・200 ・残課題の注記を閉じる）、`DES-005` §5.16。§5 ・§6 を参照。
- **実機の確認**: 済み（2026-09-27・開発者。§11）。LAN の別の端末から、コンボの保存 ・手動バックアップが通った。
- **消費した番号**: CHANGE 番号の新規の払い出しは無い（`CHANGE-250` は起票済み）。マイグレの消費は 0（`ls migrations/` の最大は `000009` のまま）。
- **版を上げた文書**: なし。
- （Phase D の実施の状態は §10 に書く）

## 9. 未解消のまま停止した項目

なし（停止規律の上限には達していない）。

- 設計卓への申し送り（§J の原稿ではない。設計伝達レポートに書く）:
  - `boundary_test.go` の期待を 200 から 403 へ変えた件の追認（レビュー 低-1）。
  - `GET /api/combos/:id/recipe` が `updated_at` を進める件（既存の振る舞い。本サブの対象外）。
  - （LAN の実機での確認は 2026-09-27 に開発者が済ませた＝§11）

## 10. 報告を入力に取る検査の回し直し（`D-890`）

### 10-1. 段 (ii) を取り込みの後に回し直した結果（コミット `2a33617` の内容）

```
$ make test-go > go2.txt 2>&1; echo "EXIT=$?"            → EXIT=0 ／ grep -cE "^--- FAIL|^FAIL" → 0
$ make test-go-debug > go-debug2.txt 2>&1; echo "EXIT=$?" → EXIT=0 ／ FAIL 0 ／ ok 64 パッケージ
$ make test-web > web2.txt 2>&1; echo "EXIT=$?"          → EXIT=0 ／ Test Files 241 passed (241) ／ Tests 3121 passed (3121)
$ make e2e > e2e2.txt 2>&1; echo "EXIT=$?"               → EXIT=0 ／ 403 passed (7.5m) ／ ✘ の行 0（Phase A の 402 ＋ m42-06-cross-origin-guard 1）
```

### 10-2. 常設の検査の全数（1 本目は `check-artifact-integrity.sh`。リリース系 4 本を除く）

完了報告 ・レビュー報告書 ・設計伝達レポート ・progress-log の索引行を書いた後に回した。

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0（型に無いファイルなし）
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
```

- `check-md-emphasis.sh` のファイル引数モード（`D-761`）を、本手番で作った 3 本に回した。`docs/progress/M42-06-completion-report.md` ・`docs/progress/m42-06-review.md` ・`docs/handover/design-reports/20260926-m42-06-design-exceptions.md` のいずれも検出 0 行である。
- Phase D の実施:
  - `docs/progress/progress-log.md` の末尾へ `M42-06` の索引行を追記した。
  - 設計伝達レポート `docs/handover/design-reports/20260926-m42-06-design-exceptions.md` を作成し、push した。
  - `docs-map.md` は再生成していない（指示書 §7.4）。

## 11. 開発者の手動確認の結果（2026-09-27）

- 開発者の報告（逐語）:「スマートフォンなど別の端末から、コンボの保存と手動バックアップができました。」
- 確かめられたこと:
  - LAN の IP で開いた画面（別の端末）からの書き込みが、入口の検査（`CrossOrigin`）で拒まれない。確かめたのは、コンボの保存（`POST` ／ `PUT` ／ `PATCH` の JSON）と、手動バックアップ（本文なしの `POST /api/backups`）である。
  - 手動バックアップは、この端末から取れた。
- クラウド環境で確かめられなかった唯一の経路（§1 の #3）が、これで埋まった。
