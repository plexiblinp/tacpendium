# M42-03 完了報告 — 設定画面の手動バックアップとアプリ内リストア

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M42-03-manual-backup-and-in-app-restore.md` v1.0.4 |
| チェックリスト | `docs/instructions/reviews/M42-03-review-checklist.md` v1.0.4 |
| CHANGE | `CHANGE-242`（起票済み。設計書本体は触っていない） |
| ブランチ ／ 着手基点 | `claude/keen-cerf-jt8e8t` ／ `b2b1510`（`M44-05` のマージを含む。取り込みは行っていない） |
| 実施日 | 2026-09-26 |
| 新規依存 ／ マイグレ消費 ／ スキーマ変更 | 0 ／ 0 ／ 0（`go.mod`・`go.sum`・`web/package.json` の差分 0。`ls migrations/` は 18 本で最大は `000009` のまま） |
| 開発者の実 DB | 開いていない（確認はすべて使い捨ての DB と、`HOME`・`XDG_DATA_HOME`・`TACPENDIUM_DB_PATH`・`TACPENDIUM_CONFIG_PATH` を scratchpad へ向けた実バイナリで行った） |

---

## 0. 解決と計画の承認

- `/ipf M42-03` は完全一致で確定した。`docs/progress/` の実施済みの証跡は 0 件だった。
- Plan Mode で計画を示した。開発者の回答は次の 2 点である。
  - 再起動の方式：同じプロセスの中で起動し直す（推奨案どおり）。
  - 版 0 の直し方：最初の推し（止めて案内するだけ）に対し、「データは消えてもいいので、とりあえず新しい版を起動できる方法はないか。後から直す余地は残したい」との要望を受けた。そこで「戻せるバックアップを先に勧める → 無ければ・断られたら、今のデータを脇へ移して空のデータで起動するかを問う → 確認の画面を出せない環境では止まる」に改めた。開発者の承認は「その案で進めてください」（2026-09-26）。
- 軽微な 2 点（ボタンの呼び名、`pre-restore-*` の扱い）は推奨どおりとした（§2-4）。

## 1. §3.3 着手前の確認（HEAD で実査）

| # | 結果 |
|---|---|
| 1 | `internal/infra/snapshot` は M42-02 報告どおり。`Take` はパスを受け、自前の接続で VACUUM INTO → integrity_check → 毎回 `Prune(dir, 3)`。整理と `List` は `^v(\d+)-…\.db$` に当たるものだけを数える。⇒ 手動を `Take` で取ると、自動の 3 世代を押し出す。別の接頭辞と別の世代数で取る形にした（§2-2） |
| 2 | M42-01 の実査は HEAD でも成り立つ。プールは `main.go` の 1 つで、LAN の全クライアントがこれを通る。常駐（トレイ）は Windows だけで、他の OS では `RunTray` が `ErrUnsupported` を返す。2 ボタンは `SettingsSectionData.tsx` で `disabled` だった。終了の正規の経路は `runResident` の `quit`（`srv.Shutdown` → `tray.Stop` → `run()` が返る → defer の `sqlDB.Close()`） |
| 3 | 再起動の方式は「同じプロセスの中で起動し直す」（開発者の決定）。新しいプロセスを立てる形を採らなかった理由は 2 つある。(i) 旧プロセスは `Shutdown` の後も `sqlDB.Close()` まで DB を掴むため、新プロセスが先に戻す処理へ入りうる。(ii) E2E のバックエンドは `go run` の子であり、自分で起動した孫は Playwright の管理外になる。二重起動の検出とは衝突しない。同じプロセスが listener を閉じてから張り直し、再起動の周回では検出そのものを呼ばない |
| 4 | 組める。稼働中の周回は「どれに戻すか」をメモリ上の要求に書き、`quit` するだけである。戻す処理は、次の周回で DB を開く前（前の周回の defer で `sqlDB.Close()` した後）に `snapshot.Restore` で行う。印はファイルに書かない。プロセスが強制終了されたとき、何日も後の手動起動で思いがけず戻る経路を作らないため |
| 5 | LAN（§4-5 に実測）。押せるのは設定画面に届く全クライアントである（パスワード有効なら認証済みの者。既存の `PUT /api/config` と同じ扱いで、ホストに限る仕組みは HEAD に無い）。再起動の間は要求がつながらない。再起動の後はセッション（メモリ）が消えるため、パスワード有効なら全員がログインし直す |
| 6 | 手動は 5 件。定数 `snapshot.ManualGenerations = 5` の 1 か所に置いた |
| 7 | 2 ボタンの `disabled` を主張していたのは単体テスト 1 本（`SettingsPage.test.tsx`「バックアップ / リストアは未実装のまま disabled である」）。E2E は 0 本 |
| 8 | 版 0 の繰り返しは HEAD で再現した（§1-1） |

### 1-1. 版 0 の繰り返しの再現（着手前の HEAD・コードは未変更）

一時的なテスト（コミットしていない）で、最新まで当てた DB から `schema_migrations` を落とした。その DB で、本番の部品（実 golang-migrate・実スナップショット）を使って `prepareSchema` を 3 回呼んだ。`pre-restore-*` は起動ごとに 1 → 2 → 3 と増え、`v0-*` も増えた。

```text
start 1: calls=[take migrate restore] confirm=0 pre-restore=1 files=[pre-restore-v1-20260926-094508.db v0-20260926-094508.db]
start 2: calls=[take migrate restore] confirm=0 pre-restore=2 files=[pre-restore-v1-…-2.db pre-restore-v1-….db v0-…-2.db v0-….db]
start 3: calls=[take migrate restore] confirm=0 pre-restore=3 files=[pre-restore-v1-…-2.db pre-restore-v1-…-3.db pre-restore-v1-….db v0-…-2.db v0-…-3.db v0-….db]
err（3 回とも）= migration: up: SQL logic error: table games already exists (1) in line 0: -- 000001_init_schema.up.sql
```

原因は、`000001` の 21 本の `CREATE TABLE` に `IF NOT EXISTS` が無いことである。既存の表と衝突して必ず失敗し、M42-02 の「その場で戻す」がそれを v0 へ戻す。

## 2. 実装

### 2-1. 変更したファイル

`git diff --stat b2b1510`（Phase A の終了時点。Phase C の後の値は §7 に書く）：

```text
 cmd/tacpendium/main.go                             | 106 ++++++-
 cmd/tacpendium/restart.go                          | 137 +++++++++
 cmd/tacpendium/restart_test.go                     | 110 +++++++
 cmd/tacpendium/startup_schema.go                   | 145 ++++++++-
 cmd/tacpendium/startup_schema_test.go              |  10 +
 cmd/tacpendium/startup_unversioned_test.go         | 217 +++++++++++++
 internal/api/backup/doc.go                         |   8 +
 internal/api/backup/dto.go                         |  88 ++++++
 internal/api/backup/handler.go                     |  93 ++++++
 internal/api/backup/handler_test.go                | 157 ++++++++++
 internal/api/backup/routes.go                      |  10 +
 internal/desktop/desktop_other.go                  |   3 +
 internal/desktop/tray_windows.go                   |  35 ++-
 internal/infra/log/log.go                          |  18 ++
 internal/infra/log/log_test.go                     |  43 +++
 internal/infra/migration/inspect.go                |  13 +-
 internal/infra/migration/inspect_test.go           |   8 +-
 internal/infra/snapshot/doc.go                     |   9 +-
 internal/infra/snapshot/manual_test.go             | 220 +++++++++++++
 internal/infra/snapshot/snapshot.go                | 340 +++++++++++++++++----
 internal/model/api_error.go                        |  22 ++
 internal/service/backup/doc.go                     |  13 +
 internal/service/backup/service.go                 | 287 +++++++++++++++++
 internal/service/backup/service_test.go            | 277 +++++++++++++++++
 web/e2e/m42-03-backup-restore.spec.ts              |  82 +++++
 web/src/constants/api-error.ts                     |  23 ++
 web/src/constants/backup.ts                        |  24 ++
 .../features/backup/RestoreBackupDialog.test.tsx   | 129 ++++++++
 web/src/features/backup/RestoreBackupDialog.tsx    | 259 ++++++++++++++++
 web/src/features/backup/api.ts                     | 100 ++++++
 web/src/features/backup/format.test.ts             |  26 ++
 web/src/features/backup/format.ts                  |  20 ++
 web/src/features/backup/restart-wait.test.ts       |  49 +++
 web/src/features/backup/restart-wait.ts            |  64 ++++
 web/src/features/backup/types.ts                   |  55 ++++
 .../features/config/SettingsSectionData.test.tsx   | 103 +++++++
 web/src/features/config/SettingsSectionData.tsx    | 103 ++++++-
 web/src/lib/query-keys.invalidation.test.ts        |   4 +
 web/src/lib/query-keys.ts                          |   2 +
 web/src/locales/en.json                            |  64 +++-
 web/src/locales/ja.json                            |  64 +++-
 web/src/pages/SettingsPage.test.tsx                |  27 +-
 42 files changed, 3459 insertions(+), 108 deletions(-)
```

- 新規ファイルは 23 本で、どれも `+` だけである（`git diff --numstat b2b1510 --diff-filter=A` で deletions が 0 でないものは 0 件）。作る前に `ls` で同じ名前が無いことを確かめた（`E-225`）。
- 既存ファイルの deletions は置き換えである。主なものは次のとおり。
  - `snapshot.go`：`Take` / `Prune` / `List` / `Restore` を種類別の内部関数へ寄せた。
  - `startup_schema.go`：`pickRestoreCandidate` の末尾。
  - `inspect.go`：判定 1 行。
  - `SettingsSectionData.tsx`：disabled の 2 ボタン。
  - `SettingsPage.test.tsx`：反転した 1 本。
  - `main.go`：`main` / `run` の署名・ポート取得・二重起動の判別の入れ子。
- Phase C（レビュー指摘の取り込み）の後の `git diff --stat b2b1510 -- cmd internal web` の末尾は `43 files changed, 3670 insertions(+), 111 deletions(-)` である。新規のソースは Phase C で 1 本増えて 24 本（`cmd/tacpendium/inapp_restore_test.go`）。どれも `+` だけで、deletions の増分 3 行は既存ファイルのコメント・分岐の置き換えである。`git diff --numstat` で `-	-` と出る 7 本はスクリーンショットの PNG（バイナリ）であり、削除ではない。
- スクリーンショット `docs/progress/M42-03-shots/`（7 枚）は、上の変更統計の後に足した。寿命は `M42` のクローズまで（`M44-05-shots` と同じ扱い）。

### 2-2. 構成

| 面 | 内容 |
|---|---|
| `internal/infra/snapshot` | ファイルの種類を 4 つにした。自動 `v<版>-<日時>.db`（既存）／ 手動 `manual-v<版>-<日時>.db`（新）／ 戻す前 `pre-restore-v<版>-<日時>.db`（既存）／ 脇へ移したもの `set-aside-v<版>-<日時>.db`（新）。`Info.Kind` を足した。世代の整理は種類ごとで、自動は 3、手動は 5。戻す前と脇へ移したものは消さない（`pruneKind` は自動と手動以外を受けない）。新しい公開 API は `TakeManual`（`Take` と本体を共有）・`ListAll`・`Find`（ファイル名だけを受け、区切りや「..」を拒む）・`Verify`（VAL-B01）・`SetAside`・`ManualGenerations`・`Kind`。`Restore` は、戻す元が `-wal` を伴うとき（`pre-restore-*` を選んだとき）は VACUUM INTO で畳んでから置く。3 つ組を動かす処理は `moveTrio` と `rollbackFailure` に寄せ、`Restore` と `SetAside` が共有する。既存の `List`（自動だけ）は据え置いた（M42-02 の起動時の候補選び） |
| `internal/infra/migration/inspect.go` | `StateUnversioned` を足した。版の記録が無いのに利用者の表が在る DB は、M42-02 では `StatePending`（版 0）だった |
| `cmd/tacpendium/startup_schema.go` | `handleUnversioned`（§3 の 5）。`pickRestoreCandidate` は版 0 のスナップショットを常に除く |
| `internal/service/backup`（新規） | 一覧と「選べるか」の判定（`Restorability`。版 0 は `noVersion`、最大版より新しいものは `newerVersion`）。手動の取得。リストアの要求の検査（`Find` → 版 → `Verify` → 再起動の要求。取る・要求するは mutex で直列にし、要求は 1 周で 1 回まで）。`ApplyRestore`（再起動の周回で DB を開く前に戻す。名前・版・開けることを確かめ直す） |
| `internal/api/backup`（新規） | `GET /api/backups`（`backups`・`folder`・`bootId`・`lastRestore`）／ `POST /api/backups`（201。失敗は 500 `backup_failed` ＋ `details.cause`）／ `POST /api/backups/restore` `{id}`（202。404 `backup_not_found`・422 `backup_not_restorable` ＋ `details.reason`・422 `backup_unreadable`・409 `restore_in_progress`）。`/api` グループの下なので認証の保護対象である |
| `cmd/tacpendium/restart.go`（新規）・`main.go` | `main()` は `run(boot)` を回すループになった。`restarter` は要求を積み、`restartDelay`（300 ms）の後に `quit` を呼ぶ（202 を先に返すため）。再起動の周回では、二重起動の判別とブラウザの起動を飛ばす。直前と同じポートを最大 5 秒待って取り直し、取れなければ従来の探索へ落とす。周回ごとに `bootId` を作り直す |
| `internal/infra/log` | `Init` の呼び直しで前の lumberjack を閉じる（ファイルハンドルを漏らさない） |
| `internal/desktop` | `ResetTray()` を足した（`StopTray` の後にもう一度 `RunTray` できるように）。Windows では、`destroyTray` → `DestroyWindow` → `WM_DESTROY` → `PostQuitMessage` がスレッドのキューに `WM_QUIT` を残す。同じスレッドで次の `RunTray` が即座に抜け、再起動したアプリがすぐ止まる恐れがある。⇒ ループを回したスレッドの上で、残った `WM_QUIT` を `PeekMessageW(PM_REMOVE)` で捨てる（`destroyTrayOnThisThread`）。Windows の実機では確かめていない（§4-6） |
| `internal/model/api_error.go` ／ `web/src/constants/api-error.ts` | エラーコード 5 種を両側に同期した |
| `web/src/features/backup`（新規） | `api.ts`（`BackupApiError`・`useBackups`・`useCreateBackup`・`useRequestRestore`）・`RestoreBackupDialog.tsx`・`restart-wait.ts`（`isRestarted` と `waitForRestart`）・`format.ts`・`types.ts` |
| `web/src/constants/backup.ts`（新規） | 種類・理由・原因・失敗の種類の列挙値。`"in_use"` はマイコンボのステータスと同じ文字列であり、画面側に置くと `check-enum-sync.sh` の散在が 28 → 29 に増えた。ここへ集めて 28 に戻した |
| `web/src/features/config/SettingsSectionData.tsx` | 2 ボタンを有効にした。保存の結果（日時・保存先）、失敗の手順（原因ごと）、起動時のリストアの結果を出す |

### 2-3. 設計判断とその理由

| 判断 | 採った案 | 退けた案と理由 |
|---|---|---|
| 再起動 | 同じプロセスの中で起動し直す | 新プロセスを立てる形は §1 の 3 の理由で退けた |
| 戻す印 | メモリ上の要求 | ファイルの印は、強制終了の後の手動起動で思いがけず戻りうる |
| 手動の世代 | 別の接頭辞 `manual-v` と別の世代数（定数 1 か所） | `Take` をそのまま使う案は、自動の 3 世代を押し出す |
| 起動時の候補 | 自動だけ（`List` 据え置き） | 手動も候補に入れると、M42-02 の起動時の振る舞いが変わる。本サブの射程外と判断した |
| 一覧に出すもの | 4 種類すべて。版 0 と新しい版は理由付きで選べない | 版 0 を選べると、次の起動が「版の記録なし」で止まる |
| 再起動の検知 | `GET /api/backups` の `bootId` が変わる、または 401 | `/api/health` に識別子を足すと、二重起動の検出が `DisallowUnknownFields` で版をまたいで壊れる（`instance.go` の注記） |
| 起動時のリストアの失敗 | DB は元のまま通常の起動を続け、画面に結果を出す | 止めてしまうと、利用者は画面から別の日時を選び直せない |
| `pre-restore-*` を選んだとき | `-wal` があれば VACUUM INTO で畳んで置く | `.db` だけを複製すると、WAL にしか無い変更を落とす |

### 2-4. 推測で決めた点

- ボタンの呼び名は「手動バックアップ」「リストア」とした。説明書（`M42-05`）が合わせる。
- `pre-restore-*` は一覧に「戻す前のデータ」として出し、選べる。削除の UI と自動削除は作らない（指示書 §1.3・§4.2）。
- 一覧・確認の文言は付録 A のとおり。

## 3. 安全の要点（チェックリスト §0.2・§9）

1. 戻す前の DB を捨てる経路は無い。`Restore` は M42-02 のまま、3 つ組を `pre-restore-*` へ rename で退避する。`pruneKind` は自動と手動以外を受けない。`set-aside-*` も rename だけで、消す経路は無い。テストは `TestRestore_KeepsPreviousDBWithWALAndReplaces`・`TestApplyRestore_ReplacesAndKeepsPreviousDB`・`TestTakeManual_GenerationsAreIndependentOfAuto`。
2. 開けないファイルへ差し替える経路は無い。要求の時点（`RequestRestore`）と再起動の周回（`ApplyRestore`）の 2 回、`Verify`（integrity_check）を掛ける。どちらかで通らなければ差し替えない。テストは `TestService_RequestRestoreValidates`・`TestApplyRestore_DoesNotReplaceOnInvalidTarget`・`TestVerify_RejectsNonSQLite`。
3. 利用者にファイル操作をさせる手順は無い。API はファイル名だけを受け（`Find`）、一覧に在るものしか指せない。文面にファイル操作と問い合わせの語が無いことはテストで確かめた。Go は `TestGuidanceMessages_NoFileOperationsAndBilingual` に新しい文面を 11 本足した（Phase A で 10 本、Phase C の中-5 で 1 本。当初「11 本」と書いたのは数え違いで、レビュー低-1 で直した）。Vitest は `SettingsSectionData.test.tsx` が同じ確認をする。
4. 取る・戻すの二重の実装は無い。手動は `take` を `Take` と共有する。戻すのは `snapshot.Restore` だけである。
5. 版 0 の DB で、起動のたびに「戻す → 失敗」を繰り返す経路は無い。版の記録が無い DB にはマイグレを当てない。［いいえ］と「問えない」の場合は 1 バイトも書かない。［空のデータで起動］を選ぶと DB の場所から版 0 のファイルが無くなり、次の起動からは普通の DB になる。テストは次の 2 本。
   - `TestPrepareSchema_UnversionedDoesNotLoop`：実 golang-migrate で 2 回起動し、DB のバイト列が不変・`snapshots/` が空。
   - `TestPrepareSchema_UnversionedSetAsideStartsFresh`：2 回目は何もしない。以前の `pre-restore-*` が在っても止まらない。

## 4. テスト・検査の実測

出力はすべてファイルへ全量を落とし、パイプを挟まずに合否を判定した。

### 4-1. 段 (ii) 全数（Phase A の終了時点）

| 検査 | 結果 |
|---|---|
| `make test-go-debug` | `EXIT=0` ／ `--- FAIL` 0 ／ `ok` 64 件 |
| `go test -json ./...` の集計 | pass 2091 ／ fail 0 ／ skip 7（`EXIT=0`） |
| `make test-web` | 1 回目は `EXIT=2`。`query-keys.invalidation.test.ts` の「queryKeys の全 leaf が QUERIES か INVALIDATIONS で使われている」が `backups` で落ちた。台帳へ 2 行足して（コミット `8d818b5`）回し直し、`EXIT=0` ／ Test Files 241 passed (241) ／ Tests 3117 passed (3117) になった |
| `make e2e` | `EXIT=0` ／ 401 passed (7.5m) ／ 個別行 `✓` 401 行・`✘` 0 行 |
| `gofmt -l cmd internal` ／ `go vet ./...` ／ `make check-windows` | 出力 0 行 ／ `EXIT=0` ／ `EXIT=0` |
| `pnpm lint`（`tsc --noEmit`） | `EXIT=0` |
| `check-import-order.sh` ／ `check-enum-sync.sh` ／ `check-browser-storage-keys.sh` | 違反なし ／ ベースラインどおり（28 件）／ `EXIT=0` |

Phase C の後に回し直した結果（本報告の段 (ii) の記録はこちらを正とする）：

| 検査 | 結果 |
|---|---|
| `make test-go-debug` | `EXIT=0` ／ `--- FAIL` 0 ／ `ok` 64 件 |
| `go test -json ./...` の集計 | pass 2095 ／ fail 0 ／ skip 7（`EXIT=0`） |
| `make test-web` | `EXIT=0` ／ Test Files 241 passed (241) ／ Tests 3118 passed (3118) |
| `make e2e` | `EXIT=0` ／ 401 passed (7.7m) ／ 個別行 `✓` 401 行・`✘` 0 行 |
| `gofmt -l cmd internal` ／ `go vet ./...` ／ `make check-windows` ／ `pnpm lint` | 出力 0 行 ／ `EXIT=0` ／ `EXIT=0` ／ `EXIT=0` |
| `check-enum-sync.sh` | ベースラインどおり（28 件） |
| 常設の検査の全数 | §10 に貼る（完了報告を入力に取る検査があるため、書き終えた後に回す） |

- 破壊確認 (1) は Phase C の後にも回し直した（`Restore` を変えたため）。`moveTrio` を外すと 3 パッケージで 8 本が赤になった（`snapshot` 2・`service/backup` 1・`cmd/tacpendium` 5。`TestInAppRestore_OlderBackupIsMigratedOnRestart` を含む）。書き戻して `cmp` 一致。
- 1 回目の `make test-web` の赤の原因：段 (i) で `make test-web-related F=…` に `src/lib/query-keys.ts` を渡していなかったため、台帳のテストが選ばれなかった。教訓は「触ったファイルは全部 F に渡すこと」。
- 段 (i) の E2E：`bash scripts/e2e-specs-for-route.sh /settings` が挙げた 6 本は `EXIT=0` ／ 55 passed ／ `✘` 0 行。新しい spec 単独では 1 passed。

### 4-2. 足したテスト

- Go（トップレベルの関数）
  - `snapshot/manual_test.go` 7 本
  - `startup_unversioned_test.go` 5 本
  - `restart_test.go` 4 本
  - `service/backup/service_test.go` 7 本
  - `api/backup/handler_test.go` 3 本
  - `log_test.go` 1 本
  - Phase C で足した 4 本：`TestApplyRestore_RollbackFailureIsDistinguished`（高-2）・`TestPrepareSchema_UnversionedSetAsideThenMigrateFailsIsGuided`（中-5）・`TestInAppRestore_OlderBackupIsMigratedOnRestart`（中-1）・`TestRestarter_CancelDropsTheRequest`（低-4）。Vitest は `SettingsSectionData.test.tsx` に 1 本（高-2）
  - 改名 1 本：`TestInspect_NoVersionButTablesIsPending` → `…IsUnversioned`。期待値を `StatePending` から `StateUnversioned` へ変えた（理由は §2-2）。
- Vitest（ファイル）
  - 足した 4 本：`restart-wait.test.ts`・`format.test.ts`・`RestoreBackupDialog.test.tsx`・`SettingsSectionData.test.tsx`。
  - 置き換えた 1 本：`SettingsPage.test.tsx` の「未実装のまま disabled」→「押せる」。呼び名と、「今後実装予定」が出ないことも見る。
  - `query-keys.invalidation.test.ts` に 2 行を足した。
- E2E：`web/e2e/m42-03-backup-restore.spec.ts` 1 本。手順は、手動バックアップ → API でタグを足す → リストア（確認 4 点）→ 再起動 → 読み込み直し。見るのは、結果の表示・タグが無いこと・`bootId` が変わったこと・`pre-restore` が一覧で選べること。既存の E2E の期待値は 1 つも変えていない。
- 指示書 §5 の表との対応
  - バックアップ：`TestTakeManual_*`・`TestService_CreateThenListShowsManual`
  - 一覧：`TestService_ListMarksNotRestorable`・`RestoreBackupDialog.test`
  - リストア：`TestApplyRestore_ReplacesAndKeepsPreviousDB`・E2E
  - 古い版を選ぶと再起動でマイグレが当たる：`TestPrepareSchema_UnversionedRestoresCandidate`（戻した後に `take,migrate`）と、M42-02 の `TestPrepareSchema_NewerYesRestoresThenMigrates`。アプリ内リストアの経路（`ApplyRestore` → `prepareSchema`）は、Phase C で `TestInAppRestore_OlderBackupIsMigratedOnRestart` を足して実 golang-migrate で固定した（レビュー中-1）
  - 失敗：`TestApplyRestore_DoesNotReplaceOnInvalidTarget`・`TestApplyRestore_RestoreFailureIsReported`・`SettingsSectionData.test`（原因 4 種）
  - 版 0：§3 の 5

### 4-3. 破壊確認

(1) 戻す前の退避を外す（指示書 §5）。`Restore` の `moveTrio` の呼び出しを外し、`snapshot` と `service/backup` を回した。

```text
--- FAIL: TestRestore_KeepsPreviousDBWithWALAndReplaces (0.00s)
    snapshot_test.go:339: read …/snapshots/pre-restore-v10-20261020-090000.db: open …: no such file or directory
--- FAIL: TestRestore_WithoutWALFiles (0.00s)
    snapshot_test.go:410: read …/snapshots/pre-restore-v9-….db: open …: no such file or directory
FAIL	github.com/plexiblinp/tacpendium/internal/infra/snapshot	0.130s
--- FAIL: TestApplyRestore_ReplacesAndKeepsPreviousDB (0.01s)
    service_test.go:218: SQL logic error: no such table: combos (1)
FAIL	github.com/plexiblinp/tacpendium/internal/service/backup	0.056s
EXIT=1
```

退避しておいたファイルを書き戻した。`cmp` で一致し、両パッケージは `ok` に戻った。

(2) 版 0 の判定を M42-02 のまま（`StatePending`）に戻す。`inspect.go` の 1 行を戻して `-run Unversioned` を回した。

```text
--- FAIL: TestPrepareSchema_UnversionedDoesNotLoop/no_dialog (0.18s)
    startup_unversioned_test.go:70: start 1: calls = [take migrate restore], want none (no snapshot, no migration)
--- FAIL: TestPrepareSchema_UnversionedDoesNotLoop/declined (0.17s)
    startup_unversioned_test.go:70: start 1: calls = [take migrate restore], want none (no snapshot, no migration)
--- FAIL: TestPrepareSchema_UnversionedSetAsideStartsFresh (0.17s)
    startup_unversioned_test.go:101: start 1: migration: up: SQL logic error: table games already exists (1) …
（ほか 2 本も同じ失敗）
EXIT=1
```

書き戻した後は `cmp` で一致し、`ok` に戻った。

(3) `log.Init` で前の出力先を閉じない。`prev.Close()` を外すと、`TestInit_ReinitClosesPreviousRotator` が `the previous log file is still open (fd 7)` で赤になった（`/proc/self/fd` で確かめる）。書き戻して `ok`。

### 4-4. 実バイナリでの再現（完了条件 §7.1-4）

`pnpm build` の後、`go build -tags=embed_web -o <scratch>/rb2/tacpendium ./cmd/tacpendium` でバイナリ（Linux）を作った。`TACPENDIUM_PORT=47562` と scratchpad の DB・設定で起動し、Playwright（プリインストールの Chromium）で設定画面を操作した。スクリーンショットは `docs/progress/M42-03-shots/` の 01〜07。

| 手順 | 結果 |
|---|---|
| 手動バックアップを押す | 「バックアップを保存しました（2026/09/26 10:25）。保存先: <scratch>/rb2/data/snapshots」（02） |
| データを変える | `POST /api/tags` → 201。タグは「使用中 / 練習中 / 頻度低下 / M42-03 確認用（リストアで消える）」の 4 件 |
| リストア → 手動を選ぶ → 確認 | 確認の 4 点を表示（04）。「戻して再起動する」を押す |
| 再起動 → 読み込み直し | 「再起動しています」（05）→「2026/09/26 10:25 のバックアップに戻しました。戻す前のデータは、…選べます。」（06） |
| 中身 | タグは「使用中 / 練習中 / 頻度低下」の 3 件（足したタグが無い） |
| 一覧 | 「戻す前のデータ」と「手動」が出て、どちらも選べる（07） |

ログ（抜粋。`source` を省き、パスを `<scratch>` に置き換えた）：

```text
{"time": "2026-09-26T10:24:56.623457902Z", "level": "INFO", "msg": "schema state", "state": "fresh", "db_version": 0}
{"time": "2026-09-26T10:24:56.75414582Z", "level": "INFO", "msg": "server starting", "port": 47562}
{"time": "2026-09-26T10:25:13.257384312Z", "level": "INFO", "msg": "snapshot taken", "kind": "manual", "path": "<scratch>/rb2/data/snapshots/manual-v9-20260926-102513.db", "duration_ms": 48}
{"time": "2026-09-26T10:25:13.989600113Z", "level": "INFO", "msg": "restart requested", "restore": "manual-v9-20260926-102513.db"}
{"time": "2026-09-26T10:25:14.290315579Z", "level": "INFO", "msg": "shutting down", "reason": "quit requested"}
{"time": "2026-09-26T10:25:14.292145652Z", "level": "INFO", "msg": "restarting in the same process", "restore": "manual-v9-20260926-102513.db"}
{"time": "2026-09-26T10:25:14.325541298Z", "level": "INFO", "msg": "snapshot restored", "from_snapshot": "<scratch>/rb2/data/snapshots/manual-v9-20260926-102513.db", "previous_db_kept_as": "<scratch>/rb2/data/snapshots/pre-restore-v9-20260926-102514.db"}
{"time": "2026-09-26T10:25:14.325579023Z", "level": "INFO", "msg": "in-app restore done", "name": "manual-v9-20260926-102513.db", "previous_db_kept_as": "pre-restore-v9-20260926-102514.db", "duration_ms": 3}
{"time": "2026-09-26T10:25:14.326449437Z", "level": "INFO", "msg": "schema state", "state": "up_to_date", "db_version": 9}
{"time": "2026-09-26T10:25:14.328489766Z", "level": "INFO", "msg": "server starting", "port": 47562}
```

- 要求から新しい周回が待ち受けるまで約 340 ms（`restartDelay` の 300 ms を含む）。プロセスは同じまま（PID 不変）で、ポートも同じ 47562。
- 退避した `pre-restore-*` に `-wal` は付いていない。前の周回がプールを閉じてチェックポイントが済んでから退避しているため。

### 4-5. LAN 共有中の他のクライアントへの影響（§3.3-5・完了条件 §7.1-5）＝ 実際の LAN は確認不能 → 開発者が実機で確認済み（§11）

本環境には LAN の IPv4 が無く、`mode = "lan"` では起動できない（`fatal: build allowed origins: LAN モードで起動できる IP が見つかりません。… netutil: no LAN IPv4 available`）。そこで、ローカルのまま観測した。根拠は、他のクライアントへの影響を決める部品が同じであることである。部品とは、共有プール 1 つ・メモリのセッション・同じサーバを指す（lan モードとの差は、待ち受けのアドレスと CORS の許可元だけ）。パスワードを有効にし、別々の cookie を持つクライアント A・B で行った。

| 観測 | 結果 |
|---|---|
| A・B がそれぞれログイン | 204 ／ 204。未認証の `GET /api/tags` は 401 |
| B が 0.1 秒ごとに `GET /api/tags` を打ち続ける中で、A がリストアを要求 | A は 202。B は 200 が 8 回続いた後、401 が 32 回続いた（再起動でセッションが消えた）。つながらない（接続拒否）は観測されなかった。落ちていた時間はログで約 36 ms（`shutting down` 10:26:18.027 → `server starting` 10:26:18.063）であり、0.1 秒の間隔では捉えられない |
| A も再起動の後は 401 | 画面はこれを「再起動が済んだ」とみなしてページを読み込み直し、ログイン画面が出る（`isRestarted`） |
| B がログインし直す | 204。以後の `GET /api/tags` は 200 |
| A がログインし直して `GET /api/backups` | `lastRestore` は `succeeded: true`、`preRestoreId: "pre-restore-v9-20260926-102618.db"` |

- パスワードが無効なら、セッションの切れ目は無い。B は再起動の数十 ms だけ失敗しうるが、その後は戻した DB のデータを見る。B の画面のキャッシュ（TanStack Query）は次の取得まで古いままである。
- `X-User-Id` が戻した DB に無い id を指すときは、最小の `users.id` へ倒れる（`middleware/user.go` の既存の振る舞い）。本サブでは変えていない。
- 確認不能：実際の LAN（別の PC から `0.0.0.0` の待ち受けへ）での見え方。開発者が確かめる手順は §4-6 の 7 に書いた。

### 4-6. Windows での再起動の見え方 ＝ 確認不能（完了条件 §7.1-6）→ 開発者が実機で確認済み（§11）

本環境には Windows の GUI が無い。`make check-windows` で build・vet（通常と debug）が通ることまでは確かめた。開発者が確かめる手順は次のとおり。

1. `make build-windows` で exe を作る。実データではなく複製で試すこと。
2. 起動し、設定画面で「手動バックアップ」を押す。「バックアップを保存しました（日時）。保存先: %APPDATA%\tacpendium\snapshots」が出ることを見る。
3. コンボかタグを 1 つ足す。
4. 「リストア」→ いま取った「手動」を選ぶ →「次へ」→ 確認の 4 点を読む →「戻して再起動する」を押す。
5. 次の点を見る。
   - (a) 通知領域のアイコンがいったん消えて、また出る。消えたまま戻らない、またはアプリが終わってしまうなら不具合である（§2-2 の `WM_QUIT` の件）。
   - (b) ブラウザの画面が数秒のうちに読み込み直され、「…のバックアップに戻しました」が出る。
   - (c) 3 で足したものが無い。
   - (d) ブラウザの新しいタブ・窓が開かない。
6. もう一度「リストア」を開き、「戻す前のデータ」を選んで戻す。3 で足したものが戻ることを見る。トレイの「終了」でアプリが普通に終わることも見る。
7. （LAN）`config.toml` の `[server] mode = "lan"` とパスワードを設定する。別の PC（スマートフォンでも可）で開いた状態で、ホスト側でリストアを実行する。別の PC の画面が、次の操作でログイン画面に戻ることを見る（再起動でセッションが消えるため）。

### 4-7. 版 0 の実バイナリでの確認（非 Windows）

`manual-v9-*.db` の複製から `schema_migrations` を落とした DB で 2 回起動した。2 回とも `EXIT=1` で同じ案内を出した。DB の sha256 は前後で同じ（`6f93f7fb305fd4d1…`）で、`snapshots/` は作られなかった。ログの判定は 2 回とも `"state":"unversioned"`。案内の全文は付録 B の「止まる・確認の画面を出せない（候補なし）」である。

## 5. §4.5 否定形確認

| # | 走査 | 件数 |
|---|---|---|
| 1 | `grep -rnE 'settings\.data\.notImplemented\|"notImplemented"\|今後実装予定\|Coming soon' web/src web/e2e` | 2 行。どちらも意図したもの。1 つは `SettingsSectionData.tsx:30` のコメント（「着手前は 2 ボタンとも disabled(「今後実装予定」)だった」＝経緯の記録）。もう 1 つは `SettingsPage.test.tsx` で「今後実装予定」が出ないことの確認（`toBeNull()`）。別キーの `notImplementedYet`（ja/en 各 1）は本件と無関係で残した |
| 2 | i18n の増減 | ja・en とも、追加 45 ／ 削除 1（`settings.data.notImplemented`）／ 値の変更 1（`settings.data.backup`：「バックアップ」→「手動バックアップ」、"Backup" → "Manual backup"）。ja と en のキーは一致する（`locales.test.ts` が緑） |

## 6. CHANGE-242 §2 と as-built の差 ／ 起動時の判定の差

| # | 通知書 §2 | as-built | 差 |
|---|---|---|---|
| a | `DES-002` §6.3：手動は自動と別の世代。一覧（自動・手動）から選び、アプリが差し替えて再起動する | そのとおり | 追加点が 4 つある。(i) 手動のファイル名は `manual-v<版>-<UTC 日時>.db`、世代は 5（`snapshot.ManualGenerations`）。(ii) 一覧には自動・手動に加えて、戻す前（`pre-restore-*`）と脇へ移したもの（`set-aside-*`）も出る。戻す前は選べる。(iii) 再起動は同じプロセスの中で起動し直す形で、印はファイルに書かない。(iv) 再起動の後の結果（成功・失敗の原因・退避先）を画面に出す（`GET /api/backups` の `lastRestore`） |
| b | `DES-005` §5.16：2 ボタンの disabled と注記を外す | そのとおり | 呼び名は「手動バックアップ」「リストア」。確認は 2 段（選ぶ → 確認 4 点）。再起動の待ち合わせは最長 60 秒で、過ぎたら「ページを再読み込みしてください」を出す |
| c | `DES-006` §8 VAL-B01〜B03 | そのとおり | VAL-B01 は、ファイル名だけを受ける（`Find`）ことと、要求時・再起動時の 2 回の `Verify` で満たす。VAL-B02 は「新しい版」に加え、版 0（版の記録が無い DB から取ったもの）も選べない。VAL-B03 は M42-02 の `Restore` のまま |
| 起動時の判定（`DES-002` §6.2・§6.3.1） | — | `StateUnversioned` を足した（旧：未適用あり（版 0））。マイグレを当てない。戻せるバックアップ（自動・版 1 以上）があれば戻すかを問い、無い・断られたら「今のデータを脇へ移して空のデータで起動するか」を問う。［はい］なら `snapshots/set-aside-v0-*` へ rename し、新規として起動する。問えない環境では何も書かずに止まる。戻す候補から版 0 のスナップショットを常に除く（dirty の候補にも効く） | 通知書に無い。開発者の決定（2026-09-26）。設計卓が受理の手番で `CHANGE-242` の射程へ足す（指示書 §7.1-7） |

## 7. レビュー結果（Phase B ／ Phase C）

- レビュー報告書：[m42-03-review.md](m42-03-review.md)（fresh subagent。fork ではない）。
- 指摘は 14 件（高 3 ／ 中 5 ／ 低 6）。採用 13 件、不採用 1 件（中-3。開発者の判断へ回す）。チェックリスト §9 の重大は 0 件。
- 修正はコミット `1758f62`。トリアージ（採否と理由）の全文は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。

| ID | 採否 | 要点 |
|---|---|---|
| 高-1 | 採用 | `-wal` を伴う戻す元を畳んだ一時ファイルも fsync してから置く。`Restore` の godoc を直した（set-aside は選べない、など） |
| 高-2 | 採用 | 元へ戻すことにも失敗したら `rollbackFailed` を返し、画面は「元のまま」と言わない（M42-02 の契約） |
| 高-3 | 採用 | `prepareSchema` の不変条件のコメントに「版の記録なし」と、脇へ移した後の経路を足した |
| 中-1 | 採用 | アプリ内リストアで古い版を選ぶと、再起動でマイグレが当たることを固定するテスト |
| 中-2 | 採用 | 常設の検査の全数を §10 に貼る |
| 中-3 | **不採用（開発者の判断へ）** | パスワード無効時に、他のサイトからの単純な POST で手動バックアップの世代を押し出せる。セキュリティの自己判断（`AGENTS.md` §10）に当たるため決めない。既存の書き込み系 API も同じ条件で叩ける。§9 に原稿 |
| 中-4 | 採用 | Phase D の工程どおり |
| 中-5 | 採用 | 脇へ移した後の空のデータの準備に失敗しても案内で止める |
| 低-1〜低-6 | 採用 | 件数の是正・`restorable` の実態・接頭辞の定数化・トレイの「終了」で再起動を取り消す・説明書への申し送り・godoc |

- 「高」の不採用は 0 件である。
- 再レビューの往復：0 回（初回レビューのみ。上限は 2 回）。

## 8. ■ 併せて更新が要るもの

更新が要るもの（何を更新するか。実施したかどうかは本節の末尾に書く）：

- 説明書（`M42-05`）へ写す文言と手順
  - 画面の文言：付録 A（足した 46 キー・値を変えた 1 キー。参考に変えていない `settings.data.restore` も載せた）。
  - 起動時の新しい文面：付録 B の 8 本（ja/en 併記）。
  - 再起動の後につながらないときの手順：「トレイの『ブラウザで開く』で開き直す」を載せる（レビュー低-5。同じポートを取り直せず別のポートへ落ちたとき、読み込み直しでは古いポートへ行くため）。
  - ボタンの呼び名：説明書の「手動バックアップ」と画面が一致した。
  - 手順の骨子：§4-4 の表と §4-6 の 1〜6。
- `DES-002` §6.2・§6.3 ／ `DES-005` §5.16 ／ `DES-006` §8：受理の手番で設計卓が `CHANGE-242` を反映する（§6 の差を含む）。
- `docs/design/testid-convention.md`：新しい `data-testid` を「付与済み一覧」へ足す候補（設計書のため製造では触っていない）。対象は 17 個で、`settings-backup`・`settings-backup-done`・`settings-backup-failed`・`settings-restore`・`settings-last-restore`・`restore-backup-dialog`・`restore-backup-row-<id>`・`restore-backup-option-<id>`・`restore-backup-next`・`restore-backup-back`・`restore-backup-execute`・`restore-backup-cancel`・`restore-backup-confirm`・`restore-backup-reload`・`restore-backup-request-failed`・`restore-backup-load-failed`・`restore-backup-empty`。
- `docs/handover/docs-map.md`：再生成しない（`D-979`。設計卓が受理の手番で再生成する）。新しく作った文書は、本報告・レビュー報告・設計伝達レポート・`docs/progress/M42-03-shots/`（7 枚）である。
- CHANGE 番号：新たに消費していない（242 は起票済み）。マイグレ連番：消費していない（`ls migrations/` は 18 本・最大 `000009`）。版を上げた文書：無い。

実施の状態（Phase D の後に書いた）：

- `docs/progress/progress-log.md` の末尾へ、M42-03 の索引行を追記した。
- 設計伝達レポート `docs/handover/design-reports/20260926-m42-03-design-exceptions.md` を作った。§8 の文言の一覧・`DES-002` / `DES-005` / `DES-006` への反映点・§9 の §J 原稿 3 件は、同レポートの §1・§4 へ写した。M42-02 の §J 原稿 `snapshot-pending-v0-restore-loop` は本サブで解消した旨も、同レポート §4-1 に書いた。
- `docs/design/testid-convention.md`・`docs/handover/docs-map.md`：触っていない（上記のとおり設計卓の手番）。
- CHANGE 番号・マイグレ連番・版を上げた文書：該当なし（上記のとおり）。

## 9. 未解消のまま停止した項目

再レビューの上限（往復 2 回）には達していない。トリアージで残した項目を、followup-backlog §J 行の原稿として置く（`D-838`。`followup-backlog.md` は編集していない）。設計伝達レポート §4 へ同じ原稿を写す。

| ID（スラッグ） | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| `snapshot-pre-restore-unbounded`（継続） | M42-02 ／ M42-03（本報告 §2-4） | `pre-restore-*` は自動では消さず、削除の UI も作っていない（指示書 §1.3・§4.2）。起動のたびに増える経路は §3 の 5 で塞いだが、利用者がリストアを選ぶたびに DB 1 つ分ずつ増える | 退避の削除の運用（残す数・画面からの削除の可否）を設計卓・開発者が決める | 2026-09-26・未着手（増える条件を「利用者がリストアを選んだ回数」に絞った） |
| `backup-api-cross-site-post` | M42-03 ／ `docs/progress/m42-03-review.md` 中-3 | パスワード無効時、他のサイトのページから `POST /api/backups` を単純な POST で繰り返し叩くと、手動バックアップ 5 世代が今のデータの複製で押し出されうる（CORS は送信を止めない）。セキュリティ関連の判断（`AGENTS.md` §10）のため製造では決めなかった。既存の書き込み系 API も同じ条件で叩けるため、手動バックアップだけの問題ではない | 開発者が対策を決める（例：3 本の POST で `Content-Type: application/json` 以外を 415 で拒む ／ `Origin` を許可リストと照合する ／ 据え置いて記録する）。API 全体に揃えるかも含む | 2026-09-26・未着手 |
| `set-aside-unversioned-recovery` | M42-03（本報告 §6 の起動時の判定） | 起動時に脇へ移した版 0 の DB（`set-aside-v0-*`）は残るが、中身を取り出す仕組みは無い（一覧では選べない）。開発者の要望「後から直す余地は残す」のうち、「残す」までを本サブで満たした | 取り出し方（例：新しい DB へ中身を移す取り込み）を設計卓が起票する | 2026-09-26・未着手 |

## 10. 報告を入力に取る検査の回し直し（`D-890`）

本報告・レビュー報告書・`progress-log.md` の索引行・設計伝達レポートを書いた後に、`docs/process/rules-machine-checks.md` の表の全数（リリース系の 4 本＝`check-release-archive.sh`・`check-release-extraneous.sh`・`check-manual-images.sh`・`check-dist-readme.sh` を除く）を回した。

| 検査 | 結果 |
|---|---|
| `check-artifact-integrity.sh`（1 本目） | `EXIT=0` ／ 「結果: 違反なし」 |
| `check-browser-storage-keys.sh` | `EXIT=0` ／ 違反なし |
| `check-completion-report-md-emphasis.sh` | `EXIT=0` ／ 違反なし |
| `check-derived-docs.sh`（情報提供型） | `EXIT=0` ／ `code-facts.md`（121 / 1119 件）と `docs-map.md`（44 / 1987 件）に「陳腐化疑い」。どちらも再生成していない（`docs-map.md` は `D-979`。`code-facts.md` は `M44-05` と同じく受理の手番で設計卓） |
| `check-doc-inventory.sh` | `EXIT=0` ／ 「型に無いファイルなし」 |
| `check-doc-refs.sh` | `EXIT=0` ／ 「dead reference なし」 |
| `check-enum-sync.sh` | `EXIT=0` ／ ベースラインどおり（28 件） |
| `check-followup-backlog.sh`（情報提供型） | `EXIT=0`（`followup-backlog.md` の差分は 0 行） |
| `check-import-order.sh` | 1 回目は `EXIT=1`（99 ファイル / ベースライン 98）。本サブで足したテスト 2 本（`RestoreBackupDialog.test.tsx`・`SettingsSectionData.test.tsx`）が `react` を `@tanstack/react-query` の後に置いていた。並べ替えて `EXIT=0` ／ 97 ファイル（着手前と同じ）。並べ替えた後に `make test-web` を回し直し、`EXIT=0` ／ 241 files ／ 3118 tests passed |
| `check-instruction-format.sh` | `EXIT=0` ／ 違反なし |
| `check-migration-license.sh` | `EXIT=0` ／ 違反なし |
| `check-progress-log-index.sh` | `EXIT=0` ／ 違反なし |
| `check-public-snapshot.sh` | `EXIT=0` ／ 違反なし |
| `check-stop-discipline.sh` | `EXIT=0` ／ 違反なし |
| `check-third-party-attribution.sh` | `EXIT=0` ／ 違反なし |
| `check-md-emphasis.sh docs/progress/M42-03-completion-report.md docs/progress/m42-03-review.md` | `EXIT=0` ／ 検出 0 行 |

- `check-import-order.sh` の赤は、段 (i) の「触った面の検査」で一度緑を見た後に足したテスト 2 本によるものだった。完了報告を書く前の全数で見つかった。
- 本節を書いた後にも、報告を入力に取る検査（`check-progress-log-index.sh`・`check-completion-report-md-emphasis.sh`・`check-doc-inventory.sh`・`check-stop-discipline.sh`・`check-md-emphasis.sh`）を回し直す。結果は最後のコミットの前にチャットへ示す。


## 11. 開発者の手動確認の結果（2026-09-26）

開発者が Windows の実機で手動確認を行い、**全項目「問題なし」の判定を受けた**。手順は、§4-6 を並べ直した A〜D である。

- 使ったもの：`make build-windows` の exe。
- 実データを使わないため、`TACPENDIUM_DB_PATH` / `TACPENDIUM_CONFIG_PATH` / `TACPENDIUM_PORT` を作業用のフォルダ（リポジトリ内の `testdata\`。git の対象外）へ向けて起動した。

| 手順 | 内容 | 結果 |
|---|---|---|
| A | `mode = "lan"` にして起動し直し、パスワードを設定し、別の端末からログインする | 問題なし |
| B（確認 1） | 手動バックアップ → タグを足す → リストア（確認 4 点）→ 再起動。トレイのアイコンが付き直り、アプリが終わらないこと（§2-2 の `WM_QUIT` の対策）。読み込み直し・結果の表示・足したタグが消えること・新しいタブが開かないこと | 問題なし |
| B（確認 3） | 再起動の後、LAN の別の端末が次の操作でログイン画面に戻る。ログインし直すと、戻したデータが見える | 問題なし |
| C（確認 2） | 「戻す前のデータ」へ戻す（足したタグが戻る）→ `snapshots` のファイルを確かめる → トレイの「終了」→ `mode = "local"` に戻して起動し直す | 問題なし |
| D-3（4-A） | 版の記録が無い DB。戻せるバックアップ（版 8）へ戻すかの問い →［はい］→ 普通に起動する。`pre-restore-v0-*` と新しい `v8-*` ができる | 問題なし |
| D-4（4-B） | ［いいえ］→「空のデータで起動しますか？」→［はい］→ 空のデータで起動する。一覧に「起動時に脇へ移したデータ」が出て選べない。起動し直しても問われない | 問題なし |
| D-5（4-C） | 2 つとも［いいえ］→「データは変更していません」で終わり、ファイルは増えない | 問題なし |

- ⇒ **完了条件 §7.1-6（Windows での再起動の見え方）と §7.1-5（LAN）は、開発者の実機確認で満たされた。** 設計伝達レポート §4-2 も「確認済み」に改めた（改訂①）。
- 手動確認の途中で、手順の書き方による取り違えが 1 件あった。devContainer（bash）で打つはずの原本づくりを、Windows の PowerShell で打ってしまった。そのとき `C:\data\snapshots` が 1 つ作られたが、開発者が片付け済みである。アプリの不具合ではない。
- 後片付け（`testdata\`・`dist\logs` の削除）も開発者が済ませた。`git status --short` に差分は無い。
- 本追補ではコードを変えていない。レビューも回していない。

---

## 付録 A. 画面の文言（`settings.data.*` のうち本サブで足した 46 キー・値を変えた 1 キー。参考に 1 キー）

| キー | ja | en |
|---|---|---|
| `settings.data.backup`（値を変更） | 手動バックアップ | Manual backup |
| `settings.data.restore`（参考・変更なし） | リストア | Restore |
| `settings.data.backupHint` | 今のデータを、データの置き場の「snapshots」フォルダへバックアップとして保存します。古い手動バックアップは自動で整理されます。 | Saves your current data as a backup in the "snapshots" folder next to your data. Older manual backups are cleaned up automatically. |
| `settings.data.backupSaving` | 保存中… | Saving... |
| `settings.data.backupDone` | バックアップを保存しました（{{when}}）。保存先: {{folder}} | Backup saved ({{when}}). Location: {{folder}} |
| `settings.data.backupFailed` | バックアップを保存できませんでした。 | Could not save the backup. |
| `settings.data.restoreHint` | 保存してあるバックアップの一覧から日時を選んで、データをその時点に戻します。Tacpendium は再起動します。 | Choose a date from the saved backups to put your data back to that point. Tacpendium will restart. |
| `settings.data.cause.disk_full` | ディスクの空きが足りません。次の場所があるドライブの空きを増やしてから、もう一度お試しください。場所: {{folder}} | There is not enough free disk space. Free up space on the drive that contains the folder below, then try again. Folder: {{folder}} |
| `settings.data.cause.permission` | データの置き場に書き込めません。セキュリティソフト（Windows の「コントロールされたフォルダー アクセス」など）が Tacpendium を止めていないか確かめ、許可してから、もう一度お試しください。PC を再起動すると直ることもあります。 | Tacpendium cannot write to its data folder. Check whether security software (such as Windows "Controlled folder access") is blocking Tacpendium, allow it, then try again. Restarting the PC may also help. |
| `settings.data.cause.in_use` | データのファイルを他のプログラムが使っています。ウイルス対策ソフトの検査や、同期ソフト（OneDrive など）の処理が終わるのを待ってから、もう一度お試しください。 | Another program is using the data file. Wait until virus scans or sync software (such as OneDrive) have finished, then try again. |
| `settings.data.cause.other` | 原因を特定できませんでした。しばらく待ってから、もう一度お試しください。 | The cause could not be identified. Wait a while, then try again. |
| `settings.data.cause.network` | Tacpendium に接続できませんでした。しばらく待ってから、もう一度お試しください。 | Could not connect to Tacpendium. Wait a while, then try again. |
| `settings.data.restoreDialog.title` | バックアップから戻す（リストア） | Restore from a backup |
| `settings.data.restoreDialog.intro` | 戻したい日時のバックアップを選んでください。 | Choose the backup to go back to. |
| `settings.data.restoreDialog.loading` | 一覧を読み込んでいます… | Loading the list... |
| `settings.data.restoreDialog.loadFailed` | バックアップの一覧を読めませんでした。しばらく待ってから、もう一度開いてください。 | Could not read the list of backups. Wait a while, then open it again. |
| `settings.data.restoreDialog.empty` | 戻せるバックアップがありません。先に「手動バックアップ」でバックアップを保存してください。 | There are no backups to restore. Save one first with "Manual backup". |
| `settings.data.restoreDialog.kind.auto` | 自動（更新前） | Automatic (before an update) |
| `settings.data.restoreDialog.kind.manual` | 手動 | Manual |
| `settings.data.restoreDialog.kind.preRestore` | 戻す前のデータ | Data from before a restore |
| `settings.data.restoreDialog.kind.setAside` | 起動時に脇へ移したデータ | Data moved aside at startup |
| `settings.data.restoreDialog.version` | データの形式 v{{version}} | Data format v{{version}} |
| `settings.data.restoreDialog.notRestorable.newerVersion` | 新しい版の Tacpendium のデータのため、この版では戻せません | This data is from a newer version of Tacpendium and cannot be restored in this version |
| `settings.data.restoreDialog.notRestorable.noVersion` | 版の記録が無いデータのため、戻せません | This data has no version record and cannot be restored |
| `settings.data.restoreDialog.confirmHeading` | {{when}} のバックアップに戻します。よろしいですか？ | Restore the backup from {{when}}? |
| `settings.data.restoreDialog.confirmLost` | {{when}} より後に追加・変更した内容は失われます。 | Anything you added or changed after {{when}} will be lost. |
| `settings.data.restoreDialog.confirmKept` | 今のデータは消さずに退避します。戻したくなったら、この一覧の「戻す前のデータ」から選べます。 | Your current data is not deleted; it is kept aside. To go back to it, choose it from "Data from before a restore" in this list. |
| `settings.data.restoreDialog.confirmRestart` | Tacpendium が再起動します。数秒のあいだ画面が使えなくなります。 | Tacpendium will restart. The screen cannot be used for a few seconds. |
| `settings.data.restoreDialog.confirmLan` | LAN で共有している場合は、接続中の全員のデータが戻ります。パスワードを設定していれば、再起動の後に全員がログインし直すことになります。 | If you share Tacpendium on your LAN, everyone connected gets the restored data. If a password is set, everyone will need to log in again after the restart. |
| `settings.data.restoreDialog.next` | 次へ | Next |
| `settings.data.restoreDialog.back` | 選び直す | Choose again |
| `settings.data.restoreDialog.execute` | 戻して再起動する | Restore and restart |
| `settings.data.restoreDialog.cancel` | キャンセル | Cancel |
| `settings.data.restoreDialog.close` | 閉じる | Close |
| `settings.data.restoreDialog.restarting` | 再起動しています。しばらくお待ちください… | Restarting. Please wait... |
| `settings.data.restoreDialog.restartTimeout` | 再起動に時間がかかっています。しばらく待ってから、ページを再読み込みしてください。 | Restarting is taking a while. Wait a moment, then reload the page. |
| `settings.data.restoreDialog.reload` | ページを再読み込みする | Reload the page |
| `settings.data.restoreDialog.requestFailed.notFound` | 選んだバックアップが見つかりませんでした。一覧を開き直してください。 | The selected backup was not found. Open the list again. |
| `settings.data.restoreDialog.requestFailed.notRestorable` | このバックアップには戻せません。別の日時を選んでください。 | This backup cannot be restored. Choose another date. |
| `settings.data.restoreDialog.requestFailed.unreadable` | このバックアップは壊れているか読めないため、戻せません。データは変更していません。別の日時を選んでください。 | This backup is damaged or unreadable, so it cannot be restored. Your data has not been changed. Choose another date. |
| `settings.data.restoreDialog.requestFailed.inProgress` | すでにリストアのため再起動しています。しばらく待ってから、ページを再読み込みしてください。 | Tacpendium is already restarting for a restore. Wait a moment, then reload the page. |
| `settings.data.restoreDialog.requestFailed.other` | リストアを始められませんでした。しばらく待ってから、もう一度お試しください。 | Could not start the restore. Wait a while, then try again. |
| `settings.data.lastRestore.succeeded` | {{when}} のバックアップに戻しました。戻す前のデータは、リストアの一覧の「戻す前のデータ」から選べます。 | Restored the backup from {{when}}. The data from before the restore can be chosen from "Data from before a restore" in the restore list. |
| `settings.data.lastRestore.failedHead` | リストアできませんでした。データは戻す前の状態のままです。 | The restore did not complete. Your data is still as it was before the restore. |
| `settings.data.lastRestore.failed.notFound` | 選んだバックアップが見つかりませんでした。 | The selected backup was not found. |
| `settings.data.lastRestore.failed.notRestorable` | 選んだバックアップには戻せません。 | The selected backup cannot be restored. |
| `settings.data.lastRestore.failed.unreadable` | 選んだバックアップを読めませんでした。別の日時を選んでください。 | The selected backup could not be read. Choose another date. |
| `settings.data.lastRestore.rollbackFailed` | リストアが途中で止まりました。データは消えていません。戻す前のデータは「{{folder}}」フォルダに残しています。 | The restore stopped partway. Your data has not been lost. The data from before the restore is kept in "{{folder}}". |

## 付録 B. 起動時の新しい文面（版の記録が無い DB。8 本）

- 生成方法：一時的なテスト関数で各文面の関数を呼び、ファイルに落とした。テスト関数は生成後に消したので、コミットには入っていない。条件は `TZ=Asia/Tokyo`、日時 2026-10-13 12:30。
- 失敗の表示には、M42-02 と同じく末尾に「詳しい記録はログに残しました：<ログの置き場>」が付く。
- 原因ごとの手順（空き容量・権限・使用中・その他）は、M42-02 の付録 A と同じ 4 種である（`causeAction` を共有）。

#### 問い（表題: Tacpendium: 更新前のバックアップに戻しますか？ / Restore a backup?）・戻せるバックアップがある

```text
このデータには、Tacpendium の版の記録がありません。このまま新しい版の形式へ更新すると失敗するため、このままでは開けません。

2026-10-13 12:30 に保存したバックアップに戻して起動しますか？
・戻すと、2026-10-13 12:30 より後の変更は失われます。
・今のデータは消さずに「snapshots」フォルダに残します。

［いいえ］を選ぶと、次に「空のデータで起動するか」を尋ねます。

This data has no Tacpendium version record. Updating it to the new version would fail, so Tacpendium cannot open it as it is.

Restore the backup saved on 2026-10-13 12:30 and start?
- Restoring discards changes made after 2026-10-13 12:30.
- Your current data is not deleted; it is kept in the "snapshots" folder.

Choose [No] to be asked next whether to start with empty data.
```

#### 問い（表題: Tacpendium: 空のデータで起動しますか？ / Start with empty data?）・空のデータで起動するか

```text
このデータには、Tacpendium の版の記録がありません。このまま新しい版の形式へ更新すると失敗するため、このままでは開けません。

今のデータを脇へ移して、空のデータで起動しますか？
・今のデータは消さずに、データの置き場の「snapshots」フォルダに残します。
・起動後は、登録したコンボなどが空の状態から始まります。

［いいえ］を選ぶと、何も変えずに終了します。

This data has no Tacpendium version record. Updating it to the new version would fail, so Tacpendium cannot open it as it is.

Move your current data aside and start with empty data?
- Your current data is not deleted; it is kept in the "snapshots" folder next to your data.
- After starting, your combos and other entries start out empty.

Choose [No] to quit without changing anything.
```

#### 止まる・［いいえ］を選んだ

```text
このデータには、Tacpendium の版の記録がありません。このまま新しい版の形式へ更新すると失敗するため、起動を中止しました。データは変更していません。

もう一度起動すると、改めて尋ねます。

This data has no Tacpendium version record. Updating it to the new version would fail, so Tacpendium stopped. Your data has not been changed.

Start Tacpendium again and it will ask again.
```

#### 止まる・確認の画面を出せない（候補なし）

```text
このデータには、Tacpendium の版の記録がありません。このまま新しい版の形式へ更新すると失敗するため、起動を中止しました。データは変更していません。

（この環境では確認の画面を出せないため、アプリが空のデータで起動することはできません。）

This data has no Tacpendium version record. Updating it to the new version would fail, so Tacpendium stopped. Your data has not been changed.

(This environment cannot show a confirmation dialog, so Tacpendium cannot start with empty data.)
```

#### 止まる・確認の画面を出せない（候補あり）

```text
このデータには、Tacpendium の版の記録がありません。このまま新しい版の形式へ更新すると失敗するため、起動を中止しました。データは変更していません。

（2026-10-13 12:30 に保存したバックアップがありますが、この環境では確認の画面を出せないため、アプリがバックアップへ戻したり、空のデータで起動したりすることはできません。）

This data has no Tacpendium version record. Updating it to the new version would fail, so Tacpendium stopped. Your data has not been changed.

(A backup saved on 2026-10-13 12:30 exists, but this environment cannot show a confirmation dialog, so Tacpendium cannot restore it or start with empty data.)
```

#### 脇へ移せなかった・in_use（原因ごとの手順は M42-02 と同じ 4 種）

```text
今のデータを脇へ移せなかったため、起動を中止しました。
データは移す前の状態のまま残しています。

データのファイルを他のプログラムが使っています。ウイルス対策ソフトの検査や、同期ソフト（OneDrive など）の処理が終わるのを待ってから、もう一度起動してください。

Tacpendium could not move your current data aside, so it stopped.
Your data has been left as it was.

Another program is using the data file. Wait until virus scans or sync software (such as OneDrive) have finished, then start Tacpendium again.
```

#### 脇へ移す途中で止まった（元へ戻すことにも失敗）

```text
今のデータを脇へ移す途中で止まったため、起動を中止しました。
データは消えていません。「<データの置き場>/snapshots」フォルダに残しています。

Moving your current data aside stopped partway, so Tacpendium stopped.
Your data has not been lost. It is kept in "<データの置き場>/snapshots".
```

#### 脇へ移した後、空のデータの準備に失敗した

```text
空のデータを準備している途中で失敗したため、起動を中止しました。
元のデータは消えていません。「<データの置き場>/snapshots」フォルダに残しています。

しばらく待ってから、もう一度起動してください。

Preparing empty data failed, so Tacpendium stopped.
Your original data has not been lost. It is kept in "<データの置き場>/snapshots".

Wait a while, then start Tacpendium again.
```
