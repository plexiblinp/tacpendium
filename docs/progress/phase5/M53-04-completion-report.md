# M53-04 完了報告: データの置き場の権限（0700 ／ 0600）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M53-04-datadir-permissions.md` v1.0.0 |
| CHANGE | 起票なし（`DES-002` §6 ・§10 に足すかは設計卓が as-built で決める＝指示書の CHANGE の行。原稿は設計伝達レポート §6） |
| 着手基点 | `9fa3186`（`main` のまま始まったため、開発者の許可を得て `git branch claude/m53-04` で名前を付け、push の前ごとに `git branch -f claude/m53-04 HEAD` で進めた＝`docs/process/remote-ops.md` §6.1.1） |
| 実施日 | 2026-10-21 |
| 型 | Go ＋ テスト。**スキーマ変更なし ・マイグレ消費 0 ・API ・画面の変更なし ・新規依存なし** |

---

## 1. Plan の承認（§9.4）

Plan で §3.3 の実査結果と §9.4 の 2 点を示し、開発者の回答を得た。回答の逐語は次のとおり。

- §9.4-1 既存データ＝「**軌道ごとに寄せる方式がパフォーマンス影響がなければ、またアプリ停止時に起動時に寄せた権限を戻す？そこで事故が起きないなら推奨案でよい**」
  - 製造の答え（Plan に記載）: 性能＝対象は高々数十ファイルの `Lstat` と、mode が違うときだけの `chmod`（実測は §5.4）／ 停止時に戻すか＝**戻さない**（戻すと停止中ずっと読める状態に戻り、強制終了で戻す処理が走らないと経路差を作り直す）／ 事故の余地＝chmod は中身 ・場所を変えず、所有者は本人のまま。失敗は警告して続ける。触るのはアプリのファイルだけ
  - **⇒ 「本 Plan の承認をもって『戻さない (b)』の承認とみなす」と Plan の未決事項 1 に明記し、計画全体（ExitPlanMode）が承認された。** ⇒ **(b) 起動のたびに寄せる ・停止時に戻さない**
- §9.4-2 ログ＝「**(a) ログも 0600 (Recommended)**」

## 2. §3.3 着手前の確認（HEAD `9fa3186` で実査）

### 2.1 作成箇所の全数（§3.3-1 ・§3.3-2）

走査は関数名（`os.MkdirAll` ・`Mkdir` ・`MkdirTemp` ・`WriteFile` ・`OpenFile` ・`Create` ・`CreateTemp` ・`lumberjack`）と権限の値（`0o755` ・`0755` ・`0o644` ・`0644` ・`fs.ModePerm`）の両方で、`*.go` 全数を対象にした（`grep -rnE "os\.(MkdirAll|Mkdir|MkdirTemp|WriteFile|OpenFile|Create|CreateTemp|Chmod|Rename)\(|0o?755|0o?644|0o?700|0o?600|fs\.ModePerm|lumberjack\.Logger" --include=*.go .`）。フロント（`web/`）はファイルを作らないため対象外（`*.go` に絞った理由）。

| # | 箇所（着手時の行） | 着手時 | gosec 14 件 | 処遇（as-built） |
|---|---|---|---|---|
| 1 | `internal/infra/db/db.go:122` MkdirAll | 0o755 | G301 | `fsperm.MkdirAll`（0700） |
| 2 | `internal/infra/migration/migrate.go:44` MkdirAll | 0o755 | G301 | 同上 |
| 3 | `internal/infra/log/log.go:56` MkdirAll | 0o755 | G301 | 同上 |
| 4〜6 | `internal/infra/snapshot/snapshot.go:155` ・`351` ・`408` MkdirAll | 0o755 | G301 ×3 | 同上 |
| 7 | `internal/infra/datadir/notice.go:65` ／ `:74` | 0o755 ／ 0o644 | G301 ／ G306 | 0700 ／ `fsperm.File`（0600） |
| 8 | `internal/infra/datadir/game_update_notice.go:48` ／ `:57` | 同上 | G301 ／ G306 | 同上 |
| 9 | `internal/infra/datadir/app_update_notice.go:41` ／ `:50` | 同上 | G301 ／ G306 | 同上 |
| 10 | `internal/infra/datadir/copy.go:52` ・`:80`（移行で複製するディレクトリ） | 0o755 ×2 | G301 ×2 | 0700 |
| 11 | `internal/infra/datadir/copy.go:83`（移行で複製するファイル） | 元の権限を引き継ぐ | **14 件外（足した）** | 元の権限 `& fsperm.File`（0644 → 0600、0400 は 0400。足さない） |
| 12 | `internal/infra/datadir/migrate.go:164` MkdirTemp（staging） | 0700（Go 固定） | 14 件外 | 変えない（定数と同じ値。§5.1 の `TestMigrate_PermissionsMatchFreshInstall` で固定） |
| 13 | `internal/infra/datadir/lock.go:42` `.migrating.lock` | 0o600 | 14 件外 | 値は同じ。`fsperm.File` へ置換 |
| 14 | `snapshot.go` の `CreateTemp` ×3（復元の一時 ×2 ・書き込み試験） | 0600（Go 固定） | 14 件外 | 変えない |
| 15 | **SQLite が作る DB 本体**（`migration.Run` の新規作成 ／ `VACUUM INTO` の出力＝`snapshot.take` ・`vacuumToTemp` ・`datadir.vacuumInto`） | **0644 &^ umask** | **14 件外（足した）** | 作った直後に `fsperm.TightenSQLite`（§2.3）。**`datadir.vacuumInto` の出力だけは直後に寄せず、`populateStaging` の検証で通る `db.Open` が寄せる**（レビュー 中-3） |
| 16 | **SQLite の -wal ・-shm** | 本体の mode を写す | 14 件外 | 本体を 0600 にすれば以後 0600。既存は `TightenSQLite` |
| 17 | **lumberjack のログ** | 新規 0600 ／ ローテーションは旧ファイルの mode を引き継ぐ | 14 件外 | `log.Init` が 0600 で先に用意 ＋ 既存（ローテーション済みを含む）を 0600 へ |
| 18 | **移行前の既定データディレクトリ `<旧名>` と、`RetireOld` の退避先 `<旧名>.migrated-*`**（中に利用者の DB の複製が 0755 ／ 0644 のまま残る） | リネームで元の mode のまま | 14 件外（**レビュー 高-3 で足した**） | 起動時に**ディレクトリだけ** 0700（中身には触らない） |
| — | `internal/config/config.go:231` `os.Create`（`config.toml` の tmp） | 0666 &^ umask | 14 件外 | **スコープ外（§1.3）。アプリが作る**（`PersistPort` ・`PUT /api/config` の保存） |
| — | debug タグのコード（`internal/api/debug` ・`cmd/tacpendium/*_debug.go`） | 作成箇所 0 件（告知は `Remove` のみ） | — | — |
| — | `cmd/seedgen/main.go` ×6 ・`internal/testutil/dbtest/dbtest.go:187` | 開発用の道具 ・テスト | G306 偽陽性 ×7 | 変えない |

テストの作成箇所（`*_test.go` の 0o755 ／ 0o644）は事前状態を作る側であり、本サブの対象外として数えない。

### 2.2 定数の置き場（§3.3-3）

既存の定数パッケージで infra の全部（db ・log ・migration ・snapshot ・datadir）から読み込めるものは無い（`log` は `config` しか読み込まない。`internal/infra/db` に置くと log ・migration が db に依存する）。**⇒ 新パッケージ `internal/infra/fsperm`**（推測: 名前）。定数 `Dir = 0o700` ・`File = 0o600` と、`MkdirAll` ・`Tighten` ・`TightenSQLite` だけを持つ。

### 2.3 SQLite のファイル（§3.3-4。modernc.org/sqlite v1.58.0 の翻訳ソースで確認）

- 本体: `robust_open` は既定 mode（`SQLITE_DEFAULT_FILE_PERMISSIONS`＝0644）で open する ⇒ umask 022 で 0644。
- -wal ・-journal: `findCreateFileMode` が**本体の mode を写し**、`robust_open` が新規の空ファイルへ `fchmod` する（umask を越えて本体と同じになる）。-shm も `unixOpenSharedMemory` が本体の `st_mode & 0777` で作る。
- ⇒ **作った直後に本体を 0600 へ寄せれば、以後の -wal ・-shm は 0600 で作られる。** 撤退条件 §9.3-1 には当たらない。破壊確認（§5.3 の 2）で、寄せを外すと -wal ・-shm も 0644 になることを観測した。

### 2.4 umask の扱い（§4.1）

umask はビットを落とすだけで足さない。⇒ 0700 ／ 0600 を指定して作る所は umask 022 でも弱まらないため、**作った後の Chmod を入れていない**。umask で弱まるのは SQLite が自分で作る本体（既定 0644）だけであり、そこに `TightenSQLite` を入れた。

### 2.5 移行の経路（§3.3-5）

着手時: staging は `os.MkdirTemp`＝0700 → 新ディレクトリが無ければリネームで 0700、在れば中身だけリネーム（既存のディレクトリの mode のまま）。中身は 0755 の子ディレクトリ ・元の権限のファイル ・0644 の DB。**⇒ 子ディレクトリ 0700 ・ファイル 0600 ・DB 0600 に揃えた**（DB は `populateStaging` が検証で `db.Open` を通るため、そこで寄る）。

### 2.6 既存データ（§3.3-6）と Windows（§3.3-7）

- 起動時 1 回、`applog.Init` の直後 ・`prepareSchema` の前に `tightenExistingData`（`cmd/tacpendium/datadir_perm.go`）を呼ぶ。寄せる先は §3 の表。
- `fsperm.Tighten` は Windows で何もしない（`os.Chmod` は読み取り専用の属性しか動かさない）。⇒ Windows で失敗しうる呼び出しは無い。権限のテストは `permtest.Prepare` が Windows で飛ばす。`GOOS=windows go build ./...` ・`GOOS=darwin go build ./...` は通る。

### 2.7 段 (ii) の基準値（§3.3-8。基点 `9fa3186`・コードに触る前）

```
make test-go-debug > base/go-debug.txt 2>&1; echo "go-debug EXIT=$?"   → go-debug EXIT=0（ok 71 パッケージ ・--- FAIL 0 件）
make test-go       > base/go.txt 2>&1;       echo "go EXIT=$?"         → go EXIT=0（ok 70 パッケージ ・--- FAIL 0 件）
make test-web      > base/web.txt 2>&1;      echo "web EXIT=$?"        → web EXIT=0（Test Files 262 passed ／ Tests 3511 passed）
make e2e           > base/e2e.txt 2>&1;      echo "e2e EXIT=$?"        → e2e EXIT=0（487 passed (10.9m)）
```

Go のテスト関数の数（`git grep -h "^func Test" <rev> -- '*_test.go' | wc -l`）: 基点 2003 → HEAD 2029（**+26**）。

## 3. 実装（as-built）

| 面 | 内容 |
|---|---|
| 定数 | `internal/infra/fsperm/fsperm.go`: `Dir`（0o700）・`File`（0o600）。`Tighten(path, mode)` は**今の権限から mode に無いビットを落とすだけ**（足さない。0400 は 0400 のまま）。無いパス ・シンボリックリンク ・既に mode 以下のものは何もしない。Windows では何もしない |
| 新規の作成 | §2.1 の 1〜13 を `fsperm.MkdirAll` ／ `fsperm.File` へ置換 |
| SQLite | `db.Open`（Ping の後）・`migration.Run`（`NewWithInstance` の後）・`snapshot.take`（`VACUUM INTO` の後）・`snapshot.vacuumToTemp`（同）で `TightenSQLite`。失敗は `slog.Warn` を 1 行出して続ける |
| ログ | `log.Init` → `prepareLogFiles`: ログが無ければ 0600 で空のファイルを作り（`O_CREATE|O_APPEND`。lumberjack はそれを開いて追記し、ローテーションでも mode を引き継ぐ）、今のログとローテーション済み（`<名前>-*<拡張子>`。ReadDir で引く）を 0600 へ。**既存のログのディレクトリは寄せない**（`logging.file` 次第で実行ファイルの置き場そのものになりうる。新規に作るときだけ 0700）。失敗はロガーを切り替えた後に 1 件 1 行の警告 |
| 既存データ | `tightenExistingData`: (1) `datadir.TightenExisting(dir, isAppDefaultDataDir(dir))`＝**既定のデータディレクトリ（今の名前 ・移行前の旧名）のときだけ** dir を 0700 ＋ 告知 3 つ（`.migration-notice.json` ・`.game-update-notice.json` ・`.app-update-notice.json`）を 0600 ／ (2) `snapshot.TightenExisting`＝`snapshots/` を 0700 ＋ 直下の通常ファイルを 0600。DB ・-wal ・-shm は `db.Open` が毎回寄せる。**利用者が置いたファイル ・`database.path` で既定の外を指したフォルダそのもの ・`config.toml` は触らない。** 失敗は 1 件ごとに警告して続ける。**停止時に戻さない** |
| 旧のディレクトリ（レビュー 高-3） | `datadir.TightenLegacy(db.LegacyDataDir())`＝`<旧名>` と兄弟の `<旧名>.migrated-*`（ディレクトリだけ）を 0700。中のファイルは寄せない（ディレクトリの 0700 で開けなくなる） |
| テスト補助 | `internal/testutil/permtest`: `Prepare`（Windows で Skip ・umask を 022 に固定して戻す）・`AssertMode` ・期待値のリテラル `WantDir` ／ `WantFile` |

## 4. 変更統計（`git diff --stat 9fa3186`。Phase A 終了時点）

```
 cmd/tacpendium/datadir_perm.go               |  39 ++++++++
 cmd/tacpendium/datadir_perm_test.go          |  70 ++++++++++++++
 cmd/tacpendium/main.go                       |   2 +
 internal/infra/datadir/app_update_notice.go  |   6 +-
 internal/infra/datadir/copy.go               |  10 +-
 internal/infra/datadir/game_update_notice.go |   6 +-
 internal/infra/datadir/lock.go               |   4 +-
 internal/infra/datadir/notice.go             |   6 +-
 internal/infra/datadir/perm.go               |  34 +++++++
 internal/infra/datadir/perm_migrate_test.go  |  80 ++++++++++++++++
 internal/infra/datadir/perm_test.go          | 129 +++++++++++++++++++++++++
 internal/infra/db/db.go                      |  14 ++-
 internal/infra/db/perm_test.go               |  68 ++++++++++++++
 internal/infra/fsperm/fsperm.go              |  86 +++++++++++++++++
 internal/infra/fsperm/fsperm_test.go         | 136 +++++++++++++++++++++++++++
 internal/infra/log/log.go                    |  49 +++++++++-
 internal/infra/log/perm_test.go              |  84 +++++++++++++++++
 internal/infra/migration/migrate.go          |  12 ++-
 internal/infra/migration/perm_test.go        |  25 +++++
 internal/infra/snapshot/perm_test.go         | 115 ++++++++++++++++++++++
 internal/infra/snapshot/snapshot.go          |  49 +++++++++-
 internal/testutil/permtest/permtest.go       |  43 +++++++++
 internal/testutil/permtest/umask_unix.go     |  14 +++
 internal/testutil/permtest/umask_windows.go  |   8 ++
 24 files changed, 1071 insertions(+), 18 deletions(-)
```

**新規のファイル（コード 14 本）はすべて `+` だけである**（deletions 0。`git diff --numstat --diff-filter=A 9fa3186 | awk '$2!=0'` が空）。作る前に同名が無いことを `ls` で確かめた。`git diff --stat 9fa3186 -- web/ migrations/ docs/design/ docs/handover/ go.mod go.sum` は空。

## 5. テスト ・破壊確認 ・実走（逐語）

### 5.1 足したテスト（すべて `permtest.Prepare`＝umask 022 ・Windows で Skip）

| 対象 | テスト |
|---|---|
| fsperm | `TestConstants_AreOwnerOnly` ・`TestMkdirAll_CreatesOwnerOnlyDirsUnderUmask022` ・`TestTighten_DropsGroupAndOtherBits` ・`TestTighten_NeverAddsBits` ・`TestTighten_MissingAndSymlinkAreNoOps` ・`TestTighten_ReturnsChmodFailure` ・`TestTighten_IsNoOpOnWindows`（全 OS で走る）・`TestTightenSQLite_TightensTrio` |
| db | `TestOpen_NewDBIsOwnerOnly`（dir 0700 ・DB ・-wal ・-shm 0600）・`TestOpen_TightensExistingDB`（0644 → 0600 ・中身不変） |
| migration | `TestRun_NewDBIsOwnerOnly` |
| snapshot | `TestTake_SnapshotIsOwnerOnly`（自動 ・手動）・`TestRestore_PutDBIsOwnerOnly`（copy ／ vacuum の 2 経路）・`TestSetAside_CreatesOwnerOnlyDir` ・`TestTightenExisting_SnapshotDirAndFiles` ・`TestTightenExisting_NoSnapshotDirIsNoOp` |
| datadir | `TestNotices_AreOwnerOnly`（3 種）・`TestTightenExisting_AppFiles`（利用者のファイルは 0644 のまま）・`TestTightenExisting_LeavesNonDefaultDir` ・`TestTightenExisting_FailureIsReportedNotFatal`（失敗を注入。残りも試し、消さない）・`TestMigrate_PermissionsMatchFreshInstall`（移行先が無い ／ 在る の 2 経路を新規の `db.Open` と比較） |
| log | `TestInit_NewLogIsOwnerOnly` ・`TestInit_TightensExistingLogs`（ローテーション済みも ・既存のディレクトリは 0755 のまま）・`TestInit_PermissionFailureDoesNotStop` |
| 起動 | `TestTightenExistingData_DefaultDataDir`（XDG_DATA_HOME で既定を付け替え）・`TestTightenExistingData_FailureWarnsAndContinues`（DB の親に通常ファイルが居座る＝root でも失敗する形。警告して戻る） |

**★root で走る環境では本物の EPERM を作れない**（root は他人のファイルも chmod できる）。⇒ 「変えられないとき」は (1) 関数変数への失敗の注入 と (2) `ENOTDIR` を返す配置 の 2 つで作った。

### 5.2 破壊確認の途中で見つかったこと（取り込み済み）

最初の版のテストは期待値に `fsperm.Dir` ／ `fsperm.File` そのものを使っていた。**⇒ 定数を 0755 ／ 0644 へ戻すと期待値も一緒に動き、19 本中 16 本が緑のまま通った**（赤は `TestConstants_AreOwnerOnly` ほか 3 本だけ）。期待値をリテラル（`permtest.WantDir` ／ `WantFile`）へ切り離した（コミット `4700906`）。

### 5.3 破壊確認（§4.5。逐語）

(1) 定数を `0o755` ／ `0o644` に戻す（`internal/infra/fsperm/fsperm.go` の 2 行）:

```
go test -count=1 ./internal/infra/... ./cmd/tacpendium/ > break1.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestNotices_AreOwnerOnly (0.00s)
--- FAIL: TestTightenExisting_AppFiles (0.00s)
--- FAIL: TestTightenExisting_LeavesNonDefaultDir (0.00s)
--- FAIL: TestMigrate_PermissionsMatchFreshInstall (0.01s)
FAIL	github.com/plexiblinp/tacpendium/internal/infra/datadir	0.764s
--- FAIL: TestOpen_NewDBIsOwnerOnly (0.01s)
--- FAIL: TestOpen_TightensExistingDB (0.01s)
FAIL	github.com/plexiblinp/tacpendium/internal/infra/db	1.750s
--- FAIL: TestConstants_AreOwnerOnly (0.00s)
--- FAIL: TestMkdirAll_CreatesOwnerOnlyDirsUnderUmask022 (0.00s)
--- FAIL: TestTighten_DropsGroupAndOtherBits (0.00s)
--- FAIL: TestTighten_ReturnsChmodFailure (0.00s)
--- FAIL: TestTightenSQLite_TightensTrio (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/infra/fsperm	0.011s
--- FAIL: TestInit_NewLogIsOwnerOnly (0.00s)
--- FAIL: TestInit_TightensExistingLogs (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/infra/log	0.038s
--- FAIL: TestRun_NewDBIsOwnerOnly (0.28s)
FAIL	github.com/plexiblinp/tacpendium/internal/infra/migration	37.141s
--- FAIL: TestTake_SnapshotIsOwnerOnly (0.02s)
--- FAIL: TestRestore_PutDBIsOwnerOnly (0.04s)
--- FAIL: TestSetAside_CreatesOwnerOnlyDir (0.00s)
--- FAIL: TestTightenExisting_SnapshotDirAndFiles (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/infra/snapshot	0.405s
--- FAIL: TestTightenExistingData_DefaultDataDir (0.00s)
FAIL	github.com/plexiblinp/tacpendium/cmd/tacpendium	18.252s
FAIL count: 19
```

(2) 土台を壊す＝umask の対策（SQLite の本体を作った直後の `TightenSQLite`）を外す（関数の先頭に `return nil`）:

```
go test -count=1 ./internal/infra/... ./cmd/tacpendium/ > break2.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestMigrate_PermissionsMatchFreshInstall (0.01s)
--- FAIL: TestOpen_NewDBIsOwnerOnly (0.01s)
--- FAIL: TestOpen_TightensExistingDB (0.01s)
--- FAIL: TestTightenSQLite_TightensTrio (0.00s)
--- FAIL: TestRun_NewDBIsOwnerOnly (0.26s)
--- FAIL: TestTake_SnapshotIsOwnerOnly (0.01s)
--- FAIL: TestRestore_PutDBIsOwnerOnly (0.03s)
FAIL count: 7
    perm_test.go:33: mode of ".../data/tacpendium.db" = 0644, want 0600
    perm_test.go:33: mode of ".../data/tacpendium.db-wal" = 0644, want 0600
    perm_test.go:33: mode of ".../data/tacpendium.db-shm" = 0644, want 0600
    perm_test.go:24: mode of ".../data/tacpendium.db" = 0644, want 0600          (migration.Run)
    perm_test.go:31: mode of ".../snapshots/v5-20261021-090000.db" = 0644, want 0600
        perm_test.go:60: mode of ".../tacpendium.db" = 0644, want 0600       (Restore の vacuum 経路)
```

**-wal ・-shm も 0644 になる**＝§2.3 の「本体の mode を写す」を観測した。

戻した後（どちらも Edit で戻した。`fsperm.go` に差分なし）:

```
git status --short
（fsperm.go は出ない。出ていたのは §5.2 の期待値の切り離しのテスト 9 本だけで、コミット 4700906 に入れた）
git diff --stat -- internal/infra/fsperm/fsperm.go
（空）
```

### 5.4 Linux での実走（製造。クラウドの Linux コンテナ ・root ・umask 022 ・debug ビルド）

`XDG_DATA_HOME` で既定のデータディレクトリを scratchpad へ付け替え、`TACPENDIUM_CONFIG_PATH` ・`TACPENDIUM_PORT=47611` で起動 → `/api/health` → SIGINT で停止。

```
（新規のデータ）
{"status":"ok","version":"0.0.0-dev"}
app exit=0
700 xdg/tacpendium
600 xdg/tacpendium/tacpendium.db
700 bin/logs
600 bin/logs/tacpendium.log

（既存のデータ＝上を 755 ／ 644 へ戻し、snapshots/ ・告知 ・利用者のファイルを足して起動し直した）
--- before                                        --- after
755 xdg/tacpendium                                700 xdg/tacpendium
644 xdg/tacpendium/tacpendium.db                  600 xdg/tacpendium/tacpendium.db
755 xdg/tacpendium/snapshots                      700 xdg/tacpendium/snapshots
644 xdg/tacpendium/snapshots/v1-...db             600 xdg/tacpendium/snapshots/v1-...db
644 xdg/tacpendium/user-notes.txt                 644 xdg/tacpendium/user-notes.txt   ← 利用者のファイルは触らない
644 xdg/tacpendium/.game-update-notice.json       600 xdg/tacpendium/.game-update-notice.json
755 bin/logs                                      755 bin/logs                         ← 既存のログのディレクトリは触らない
644 bin/logs/tacpendium.log                       600 bin/logs/tacpendium.log
{"status":"ok","version":"0.0.0-dev"} ／ app exit=0 ／ 警告の行 0 件
```

起動時の寄せの所要時間（`tightenExistingData` を 1 回呼ぶ時間。snapshots/ に 30 ファイル ・すべて 0644 の状態から。一時のテストで測り、測った後に消した）: **1 回目 206.768µs ／ 2 回目（寄せ済み）89.119µs**。

### 5.5 段 (ii)（Phase A 終了時点）

HEAD `4700906`（Phase A のコードの最終。以後の完了報告のコミットはコードに触れない）:

```
make test-go-debug > after/go-debug.txt 2>&1; echo "go-debug EXIT=$?"   → go-debug EXIT=0（ok 72 パッケージ ・--- FAIL 0 件）
make test-go       > after/go.txt 2>&1;       echo "go EXIT=$?"         → go EXIT=0（ok 71 パッケージ ・--- FAIL 0 件）
make test-web      > after/web.txt 2>&1;      echo "web EXIT=$?"        → web EXIT=0（Test Files 262 passed ／ Tests 3511 passed）
make e2e           > after/e2e.txt 2>&1;      echo "e2e EXIT=$?"        → e2e EXIT=0（487 passed (10.2m)）
```

- ok のパッケージは基準値から +1（`internal/infra/fsperm`。`internal/testutil/permtest` はテストを持たない）。Vitest ・E2E は基準値と同数（`web/` は不変）。Go のテスト関数は +26（§2.7）。
- E2E の全数は、`internal/infra/` を触ったため回した（`rules-work-map` §1.1）。
- `go vet ./...` EXIT=0（出力なし）。`GOOS=windows go build ./...` ・`GOOS=darwin go build ./...` EXIT=0。
- 常設の検査（リリース系を除く 21 本。コマンドごとの結果は §10。完了報告を入力に取る 3 本は §10 で回し直す）。
- **★この記録は取り込み前のもの。取り込み後の記録は §7.3（こちらが最終）。**

### 5.6 gosec（§7.3。`M53-01` と同じ回し方＝v2.29.0 を scratchpad へ `go install`、`gosec -quiet -fmt json -out gosec.json ./...`）

```
着手基点 9fa3186: {'files': 262, 'lines': 44043, 'nosec': 0, 'found': 70}
  G301 11 件 ・G306 10 件（要判断 14 ＝ G301 11 ＋ G306 3 ／ G306 の偽陽性 7）
HEAD:             {'files': 267, 'lines': 44381, 'nosec': 0, 'found': 57}
  G301 0 件 ・G306 7 件（cmd/seedgen/main.go ×6 ・internal/testutil/dbtest/dbtest.go:187＝M53-01 の偽陽性 7 件のまま）
  増えたもの: G304 14 → 15 件（internal/infra/log/log.go:111 の os.OpenFile(file, …)）
```

- **要判断 14 件はすべて直した**（§2.1 の 1〜10。G301 ×11 ・G306 ×3）。
- 増えた G304 の 1 件（`log.go:111`）は、`logging.file`（`config.ValidateDataPath` で検証済み）を開くものであり、lumberjack が元から同じパスを開いている。**⇒ M53-01 の G304 と同じ扱い（偽陽性）**。他の G304 は行番号がずれただけ（同じコードが着手時にも在る）。

## 6. 開発者の手動確認（§7.1-4）

| 環境 | 確認 | 結果 |
|---|---|---|
| Windows（`make build-windows` の exe ・**既存のデータ**） | 今までどおり起動して既存のデータが見える | **合格**（開発者が 2026-10-24 に確認。逐語＝「buildしローカルで動作確認できました」。環境の逐語＝「Windows・既存データ」） |
| macOS（データディレクトリ 700 ・DB 600） | 確かめていない（指示書 §7.1-4 の「確かめられる場合」） | — |
| Linux（製造が §5.4 で実走。クラウドのコンテナ ・新規と既存の両方） | データディレクトリ 700 ・DB 600 ・snapshots 700 ／ 600 ・告知 600 ・ログ 600 | 製造の実走では成立（開発者の環境ではない） |

## 7. レビューと取り込み

### 7.1 集計

レビュー `docs/progress/m53-04-review.md`（新しいサブエージェント＝fork ではない）。**高 4 ／ 中 3 ／ 低 4 ＝全 11 件。採用 9 ／ 不採用 2（低-1 ・低-4）。「高」の不採用 0 件。再レビュー往復 1 回（上限 2）。** 採否と理由の全文はレビュー報告の末尾「取り込み結果（自動トリアージ）」。

| 指摘 | 採否 | 対応 |
|---|---|---|
| 高-1 ・高-2 ・中-2 ・低-3 | 採用 | godoc ・注記の失効を是正（`e7e75c7`） |
| 高-3 | 採用 | `datadir.TightenLegacy`（`<旧名>` ・`<旧名>.migrated-*` をディレクトリだけ 0700）。**§9.4-1 (b) の範囲に含めた判断は、開発者が 2026-10-24 に承認した**（逐語＝「このままでよい (Recommended)」）（`e7e75c7`） |
| 高-4 | 採用（開発者の手番） | §6 の手動確認を開発者に依頼する |
| 中-1 ・中-3 | 採用 | 本報告 §2.1 ・§5.5 ・§10 を直した |
| 低-2 | 採用 | lumberjack の時刻の書式まで照合（`bfc8a63`） |
| 低-1 ・低-4 | 不採用 | 理由はレビュー報告の末尾 |

### 7.2 取り込み分の破壊確認（高-3。逐語）

`cmd/tacpendium/datadir_perm.go` の `datadir.TightenLegacy(legacy)` の呼び出しを外す:

```
go test -count=1 ./cmd/tacpendium/ -run TightenExistingData > break3.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestTightenExistingData_DefaultDataDir (0.00s)
    datadir_perm_test.go:55: mode of ".../combomgr.migrated-20261021" = 0755, want 0700
FAIL	github.com/plexiblinp/tacpendium/cmd/tacpendium	0.009s
```

戻した後: `grep -c "TightenLegacy(legacy)" cmd/tacpendium/datadir_perm.go` → `1` ／ `go test -count=1 ./cmd/tacpendium/ -run TightenExistingData` → `ok`。

### 7.3 段 (ii)（取り込み後。§5.5 の記録をこれで差し替える）

HEAD `bfc8a63`（コードの最終。以後のコミットは `docs/` だけ）:

```
make test-go-debug > after3/go-debug.txt 2>&1; echo "go-debug EXIT=$?"   → go-debug EXIT=0（ok 72 パッケージ ・--- FAIL 0 件）
make test-go       > after3/go.txt 2>&1;       echo "go EXIT=$?"         → go EXIT=0（ok 71 パッケージ ・--- FAIL 0 件）
make test-web      > after3/web.txt 2>&1;      echo "web EXIT=$?"        → web EXIT=0（Test Files 262 passed ／ Tests 3511 passed）
make e2e           > after3/e2e.txt 2>&1;      echo "e2e EXIT=$?"        → e2e EXIT=0（487 passed (10.0m)）
go vet ./...                                                             → EXIT=0
```

- Go のテスト関数: 基点 2003 → HEAD **2031**（+28。取り込みで `TestTightenLegacy_*` 2 本を足した）。Vitest ・E2E は基準値と同数。
- gosec（取り込み後）: `{'files': 267, 'lines': 44425, 'nosec': 0, 'found': 57}`。G301 0 件 ・G306 7 件（偽陽性のまま）・G304 15 件（§5.6 のとおり）。§5.6 から変化なし。

## 8. 併せて更新が要るもの

- CHANGE 番号の消費: なし（起票しない）
- マイグレ連番の消費: なし（`migrations/` は不変）
- 版を上げた文書: なし
- `docs/progress/progress-log.md` へ索引行を追記した（Phase D）。
- 設計伝達レポート `docs/handover/design-reports/20261021-m53-04-design-exceptions.md` を作った（§1 as-built ・§4 リリースノートの原稿 ・§6 CHANGE の原稿）。
- `docs-map.md` は再生成していない（指示書 §7.4＝設計卓が行う）。
- `followup-backlog.md` は編集していない（閉じる候補 3 件は設計伝達レポート §4-2）。

## 9. 推測で決めたこと

- パッケージ名 `fsperm` ・関数名 `Tighten` ／ `TightenSQLite` ／ `TightenExisting` ／ `tightenExistingData` ・テスト補助 `permtest`・警告の文言（指示書 §9.2）。
- データディレクトリそのものを寄せるのは「既定のデータディレクトリ（今の名前 ・旧名）」のときだけ（Plan の未決事項 2。推奨で進めた）。
- 移行で複製する利用者由来のファイルも `& fsperm.File`（Plan の未決事項 3。実行ビットは落ちる）。
- 既存のログのディレクトリは寄せない（`logging.file` 次第で実行ファイルの置き場そのものになりうるため）。中のログのファイルは寄せる。
- **`MkdirAll` が新しく作る親も 0700 になる**（`os.MkdirAll` は途中の全階層へ同じ権限を使う）。Linux で `~/.local/share` 自体がまだ無い環境では、アプリがそれを 0700 で作る（従来は 0755）。`XDG_DATA_HOME` の仕様は権限を定めておらず、既に在る親は変えないため、そのままにした。macOS の `~/Library/Application Support` ・Windows の `%APPDATA%` は常に在る。
- lumberjack は、実行中にログのディレクトリが消えたときだけ自分で `os.MkdirAll(dir, 0755)` を呼ぶ（v2.2.1 `openNew`）。依存の中であり、`log.Init` が先に作るため、通常の起動では通らない。直していない（設計伝達レポート §4）。

## 10. 常設の検査（完了報告 ・`progress-log` ・設計伝達レポートを書き終えた後に回し直したもの）

`check-artifact-integrity.sh` を 1 本目に、リリース系（`check-release-archive` ・`check-release-extraneous` ・`check-release-version` ・`check-manual-images`）を除く 21 本。各 `bash scripts/check-<名前>.sh > final/chk-<名前>.txt 2>&1; echo "check-<名前> EXIT=$?"`:

```
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-playbook-index EXIT=0
check-doc-refs EXIT=0
check-code-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-dist-readme EXIT=0
check-migration-license EXIT=0
check-go-test-count1 EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
check-change-number-sync EXIT=0
```

この手番で `docs/progress/` に新しく作ったファイルの閉じない強調（`bash scripts/check-md-emphasis.sh <path>`）: `M53-04-completion-report.md` 検出 0 行 ／ `m53-04-review.md` 検出 0 行。`check-doc-inventory.sh` は新しいファイルを「型に無い」として挙げていない。
