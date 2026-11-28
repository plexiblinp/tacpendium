# M42-02 完了報告 — マイグレ前の自動スナップショットと、起動時に失敗したときの案内

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M42-02-pre-migration-snapshot-and-startup-guidance.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M42-02-review-checklist.md` v1.0.0 |
| CHANGE | `CHANGE-238`（起票済み。設計書本体は触っていない） |
| ブランチ ／ 着手基点 | `claude/loving-rubin-zybx3o` ／ `67fcf0c` |
| 実施日 | 2026-09-23 |
| 新規依存 ／ マイグレ消費 ／ スキーマ変更 | 0 ／ 0 ／ 0（`go.mod`・`go.sum` の差分 0） |
| 開発者の実 DB | 開いていない（確認はすべて使い捨ての DB と、`HOME`・`XDG_DATA_HOME`・`TACPENDIUM_DB_PATH` を scratchpad へ向けた実バイナリで行った） |

---

## 0. 解決と計画の承認

- `/ipf M42-02` は規則 1（セグメント境界の前方一致）で 1 件に確定した。`docs/progress/` の実施済みの証跡は 0 件だった。
- Plan Mode で計画を示し、承認を得てから実装した。計画の「未決事項」3 件は、どれも推奨案のまま進めた。3 件とも失わない側・案内を控える側の選択である（指示書 §9.3）。
  1. 解決先は上記のとおり。
  2. 「管理者として実行」は案内しない（§1-2 の理由）。
  3. `pre-restore-*` は自動では消さない（§3-4）。

## 1. §3.3 着手前の確認（HEAD で実査）

| # | 結果 |
|---|---|
| 1 | `M42-01` 報告 §0.2 の実査は HEAD でも成り立つ。食い違いは無い。`Run()` の手順は iofs → MkdirAll → `sql.Open` → `WithInstance` → `m.Up()`（`ErrNoChange` だけを nil にする）。本番の呼び出し元は `cmd/tacpendium/main.go` の 1 か所で、ほかはテストの足場（`internal/testutil/dbtest/dbtest.go`・`template_test.go`・migration の各テスト）。起動時のエラーは `reportFatal` → `alert` を通る。`desktop.Confirm` は Windows では `MessageBoxW` の Yes/No、非 Windows では常に false を返し、stderr に 1 行出す |
| 2 | 失敗の見分け方は §2-3 の表のとおり。**`SQLITE_CANTOPEN` は、権限が無いのか置き場が無いのかを区別できないので「その他」に入れた。** 権限は、VACUUM INTO の前に `snapshots/` へ一時ファイルを書いてみて、OS のエラーで見分ける |
| 3 | 起動時のエラー文は日本語だけで出ている。UI の言語は `config.toml` に無く、フロントの i18next だけが持つ（`web/src/lib/i18n.ts`・`lng: "ja"`）。**⇒ 起動時には読めない。新しい文面は日本語と英語を併記した** |
| 4 | `MessageBoxW` は長い文を自動で折り返す（行数の上限は無い）。そこで各文面は 3〜4 段落に収めた。**非 Windows では `Confirm` を呼ばない。** 呼ぶと stderr に「確認ダイアログ非対応のため中止」が出るため、代わりに「いいえ」と同じ案内を出して起動しない |
| 5 | 戻す処理は DB を開く前、つまり `Inspect` の接続を閉じた後に行う。元の `db`・`-wal`・`-shm` の 3 つを、組のまま `snapshots/pre-restore-v<版>-<日時>.db{,-wal,-shm}` へ rename する（§2-2） |
| 6 | 置き場は `filepath.Dir(dbPath)/snapshots/`。`TACPENDIUM_DB_PATH` の検証は DB のパスそのものにしか掛からず、`snapshots/` はその下なので矛盾しない |
| 7 | ファイル名の形は、自動のものが `v<版>-<UTC YYYYMMDD-HHMMSS>.db`（実測例 `v8-20260923-100823.db`）、戻す前の退避が `pre-restore-v<版>-<同>.db`。同じ秒に 2 つ目を作るときは `-2` などの連番を付ける |

### 1-2. 「管理者として実行」は案内しない

UAC で昇格するとき、**別の管理者アカウントの資格情報**を入力すると（標準ユーザーの PC で起きる「肩越しの昇格」）、`%APPDATA%` がその管理者のものに変わる。すると利用者のデータが見えなくなり、データが消えたと誤解させる。指示書 §4.3 の「変わるなら、その案内は出さない」に当たるため、案内から外した。

- **推測で決めた点**：代わりの手順は「セキュリティソフト（Windows の『コントロールされたフォルダー アクセス』など）が止めていないか確かめる」と「PC を再起動する」の 2 つにした。どちらもファイル操作を伴わない。
- **Windows の実機では確かめていない**（本環境では確認できない）。

## 2. 実装

### 2-1. 変更したファイル

`git diff --stat 67fcf0c`（Phase A の終了時点）：

```text
 cmd/tacpendium/main.go                   |   8 +-
 cmd/tacpendium/notify.go                 |  21 ++
 cmd/tacpendium/startup_schema.go         | 298 +++++++++++++++++++
 cmd/tacpendium/startup_schema_test.go    | 489 +++++++++++++++++++++++++++++++
 internal/infra/migration/inspect.go      | 182 ++++++++++++
 internal/infra/migration/inspect_test.go | 213 ++++++++++++++
 internal/infra/snapshot/classify.go      | 154 ++++++++++
 internal/infra/snapshot/classify_test.go | 159 ++++++++++
 internal/infra/snapshot/doc.go           |  15 +
 internal/infra/snapshot/goos.go          |   6 +
 internal/infra/snapshot/snapshot.go      | 433 +++++++++++++++++++++++++++
 internal/infra/snapshot/snapshot_test.go | 413 ++++++++++++++++++++++++++
 12 files changed, 2388 insertions(+), 3 deletions(-)
```

- **新規ファイルは 10 本で、どれも `+` だけ**（deletions 0）。作る前に、同じ名前のファイルが無いことを `ls` で確かめた（`E-225`）。
- deletions の 3 行はすべて `main.go` のもので、次の 3 つである。
  - `migration.Run(...)` の呼び出し 1 行を `prepareSchema` へ置き換えた。
  - 冒頭のコメント 1 行を書き足した。
  - 使わなくなった `migration` の import を 1 行消した。
- `datadir` パッケージは触っていない。

Phase C（レビュー指摘の取り込み）の後の `git diff --stat 67fcf0c -- cmd internal`：

```text
 cmd/tacpendium/main.go                   |   8 +-
 cmd/tacpendium/notify.go                 |  21 ++
 cmd/tacpendium/startup_schema.go         | 343 +++++++++++++++++++
 cmd/tacpendium/startup_schema_test.go    | 559 +++++++++++++++++++++++++++++++
 internal/infra/migration/inspect.go      | 199 +++++++++++
 internal/infra/migration/inspect_test.go | 258 ++++++++++++++
 internal/infra/snapshot/classify.go      | 154 +++++++++
 internal/infra/snapshot/classify_test.go | 159 +++++++++
 internal/infra/snapshot/doc.go           |  15 +
 internal/infra/snapshot/goos.go          |   6 +
 internal/infra/snapshot/snapshot.go      | 472 ++++++++++++++++++++++++++
 internal/infra/snapshot/snapshot_test.go | 452 +++++++++++++++++++++++++
 12 files changed, 2643 insertions(+), 3 deletions(-)
```

新規 10 本は Phase C の後も `+` だけで、deletions は `main.go` の 3 行のまま変わらない。

### 2-2. 構成

| 面 | 内容 |
|---|---|
| `internal/infra/migration/inspect.go`（新規） | `Inspect(ctx, dbPath, fs) (State, error)`。判定は `StateFresh` ／ `StateUpToDate` ／ `StatePending` ／ `StateNewer` ／ `StateDirty` の 5 つ。**`Run()` は 1 文字も変えていない**（テストの足場の振る舞いを保つため）。DB ファイルが無いか 0 バイトなら、開かずに Fresh を返す（ファイルを作らない）。**★DB へは SELECT しか発行しない**（Phase C で直した＝レビュー高-1）。golang-migrate の sqlite ドライバ（`WithInstance`）は開いた時点で `schema_migrations` を CREATE するため、ドライバを通さずに版の表を直接読む。**★版が無いのに利用者の表が在る DB は Pending（版 0）として扱う**（失わない側に倒した）。版の表を読めないときは「版なし」に倒さずエラーを返す |
| `internal/infra/snapshot/`（新規） | 公開 API は `Take` ／ `Prune` ／ `List` ／ `LatestAtMost` ／ `Restore` ／ `Classify` ／ `CauseOf` ／ `Dir` と、`Error`・`Cause`・`Info` の型。**`M42-03` が使う想定である** |
| `cmd/tacpendium/startup_schema.go`（新規） | `prepareSchema` が判定し、その結果に応じて処理を分ける。原因ごとの文面もここにある。部品は `schemaDeps` に束ね、テストで差し替えられるようにした |
| `cmd/tacpendium/notify.go` | `startupGuidance{message, err}` を足した。`fatalMessage` は、案内を持つエラーのときは案内を本文にする。**★§11 の B で変更した：生のエラーは載せず、「詳しい記録はログに残しました：<ログの置き場>」を添える**（当初は生のエラーを「詳細 / Details:」として添えていた。§4-3 の逐語はその当時の出力である）。設定ファイルの「(参考)」はこのとき添えない。stderr とログには従来どおり生のエラーを出す |
| `cmd/tacpendium/main.go` | `migration.Run` の 1 行を `prepareSchema(ctx, dbPath, defaultSchemaDeps())` に置き換えた。既存のログ `migration failed` と `fmt.Errorf("migration: %w", err)` はそのまま残した |

### 2-3. 失敗の分類（`snapshot.Classify`）

| 分類 | 判定に使う値 |
|---|---|
| 空き容量 | SQLite の `SQLITE_FULL`(13) ／ Unix の `ENOSPC`(28) ／ Windows の 112 `ERROR_DISK_FULL`・39 `ERROR_HANDLE_DISK_FULL` |
| 書き込み権限 | `fs.ErrPermission` ／ Unix の `EACCES`・`EPERM`・`EROFS` ／ Windows の 5 `ERROR_ACCESS_DENIED` ／ SQLite の `SQLITE_READONLY`(8)・`SQLITE_PERM`(3) |
| 他のプログラムが使用中 | `dbinfra.IsBusy`（BUSY・LOCKED） ／ Windows の 32 `ERROR_SHARING_VIOLATION`・33 `ERROR_LOCK_VIOLATION` |
| その他 | 上のどれにも当たらないもの。`SQLITE_CANTOPEN`・`SQLITE_IOERR`・`integrity_check` の不一致もここに入る |

- SQLite の結果コードは下位 8 bit で見る。既存の `dbinfra.IsBusy` と同じ流儀である。
- OS のエラー番号は、OS ごとに意味が違う。Windows の 32 は共有違反だが、Unix の 32 は EPIPE である。そこで GOOS を引数に取る `classifyFor` を置き、両方の OS の表を Linux 上の単体テストで示した。

### 2-4. 設計判断とその理由

| 判断 | 採った案 | 退けた案と理由 |
|---|---|---|
| 判定と実行の分け方 | `Inspect` を新しく足し、`Run` はそのまま残す | `Run` を分割する案は、テストの足場が呼ぶ `Run` の中身に手が入る。チェックリスト §2 の「振る舞いが変わっていない」を、差分 0 で示せる形にした |
| VACUUM INTO の共通化 | しない。エスケープは同じ 1 行を持ち、注記を付けた | 共通化すると `datadir` に手が入る。`datadir` は一度きりの移行の経路であり、既存テストへの影響を 0 にしたかった |
| 「同じ」判定での `Run` | 呼ばない | `Run` は `ErrNoChange` を返すだけの no-op だが、開く回数を増やさないため呼ばない。チェックリスト §7 の「普段の起動の所要時間」を守る |
| 戻す前の DB の退避 | `db`・`-wal`・`-shm` を組のまま rename する | 先にチェックポイントしてから本体だけを残す案は、dirty の DB や新しい DB を書き換えることになる。rename なら 1 バイトも書き換えない |
| スナップショットの戻し方 | 一時ファイルへ複製 → fsync → rename | スナップショットを rename で動かすと、スナップショットそのものが消える。複製なら残る |
| 戻す手順の順序（Phase C で変更＝レビュー中-1） | **複製 → 3 つ組の退避 → 置く**。危ない区間は rename 2 回分だけになる | 当初の「退避 → 複製 → 置く」は、複製の間（DB の大きさに比例）に強制終了すると DB の場所が空になり、次の起動が空の DB を作っていた |
| DB が無く `pre-restore-*` が在るとき（Phase C で追加＝レビュー中-1） | 「新規」として空の DB を作らず、止まって案内する | 作ると、利用者のデータは `snapshots/` に在るのにアプリから二度と見えなくなる |
| 戻す途中の失敗 | 退避したファイルを元の名前へ rename で戻す | 戻しにも失敗したときは、退避先を ERROR ログに残す。ファイルは消さずに `snapshots/` に残る |
| 非 Windows | `Confirm` を呼ばずに案内だけを出す | `desktop.Confirm` は非 Windows で stderr に「中止」を出す。この文言は、利用者が選んだ結果のように読めてしまう |

### 2-5. ログ（`slog`）

本サブで足したログは **13 種類**である（Phase C で数え直した＝レビュー中-2）。数えたコマンドは次のとおり。

```bash
grep -rhoE 'slog\.(Info|Warn|Error)Context\(ctx, "[^"]+"' internal/infra/snapshot/*.go cmd/tacpendium/startup_schema.go | grep -v _test | sort -u | wc -l   # → 13
```

指示書 §4.7 が求める 7 種類：

- `schema state`（判定・DB の版・実行ファイルの最大版・戻した後か）
- `snapshot taken`（パス・版・サイズ・所要 ms）
- `snapshot pruned`
- `snapshot before migration failed; migration was not applied`（分類付き）
- `restore declined by user`
- `snapshot restored`（戻したスナップショット・退避先・戻す前の版）
- `restore from snapshot failed`

そのほかの WARN ／ ERROR 6 種類：

- `snapshot prune: list failed`
- `snapshot prune: remove failed`
- `snapshot restore: rollback failed; the previous db is kept in the snapshot dir`
- `snapshot restore: sync dir failed`
- `snapshot: could not remove incomplete file`
- `could not list snapshots`

## 3. 安全の要点（チェックリスト §0.2）

1. **スナップショットが取れないのにマイグレが当たる経路は無い。** `StatePending` では `take` が成功したときだけ `migrate` を呼ぶ。`integrity_check` が `ok` でないときも `Take` はエラーを返し、作りかけの複製を消す。テストは `TestPrepareSchema_SnapshotFailureDoesNotMigrate`（4 分類すべてで、DB の版が変わらないことを確かめる）。
2. **戻す前の DB を捨てる経路は無い。** スナップショットを先に一時ファイルへ複製し、その後で 3 つ組を rename で退避する。途中で失敗したら元へ戻す。元へ戻すことにも失敗したら `ErrRollbackFailed` を返し、「データは元のまま」とは言わない。DB の場所が空で `pre-restore-*` が在る起動では、空の DB を作らずに止まる（Phase C で追加）。Prune の対象は `v` で始まる名前だけで、`pre-restore-` は一覧にも世代にも入らない。テストは `TestRestore_KeepsPreviousDBWithWALAndReplaces`・`TestRestore_RollsBackWhenCopyFails`・`TestTake_KeepsThreeGenerationsAndIgnoresPreRestore`。
3. **戻す処理は繰り返されない。** `restored` フラグを立てた後に、再び「新しい」か「dirty」になったら、問わずに止まる。テストは `TestPrepareSchema_RestoresAtMostOnce`。
4. **`pre-restore-*` は自動では消さない。** 戻す先を誤ったときの逃げ道にするため。ディスクは、利用者が「戻す」を選んだ回数分だけ増える。消す運用は `M42-03` 以降で決める見込み。

## 4. テスト・検査の実測

出力はすべてファイルへ全量を落とし、パイプを挟まずに合否を判定した。

### 4-1. 全数テスト

| 検査 | 結果 |
|---|---|
| `go test ./...` | Phase A：`EXIT=0` ／ `--- FAIL` **0** ／ `ok` 61 件 ／ `go test -json` の集計（サブテストを含む）pass **2025** ／ fail **0** ／ skip **7**。**Phase C の後**：`EXIT=0` ／ `--- FAIL` **0** ／ `ok` 61 件 ／ pass **2032** ／ fail **0** ／ skip **7** |
| `make test-go-debug` | Phase A・Phase C の後とも `EXIT=0` ／ `--- FAIL` **0** |
| `cd web && pnpm test -- --run` | Phase A：`EXIT=0` ／ Test Files **234 passed (234)** ／ Tests **2974 passed (2974)**。Phase C は `web/` を変えていないため回し直していない |
| `make e2e` | Phase A：`EXIT=0` ／ **364 passed (6.6m)** ／ 個別行 `✓` 364 行・`✘` 0 行。**Phase C の後**：`EXIT=0` ／ **364 passed (6.5m)** ／ 個別行 `✓` 364 行・`✘` 0 行（全量を scratchpad のファイルへ落として数えた） |
| `gofmt -l cmd internal` | Phase A・C とも出力 0 行 |
| `go vet ./...` | Phase A・C とも `EXIT=0` |
| `make check-windows`（GOOS=windows の build・vet・debug build） | Phase A・C とも `EXIT=0` |

- skip の 7 件のうち 2 件は本サブのテストである（`TestTake_PermissionDeniedIsClassified`・`TestPrune_RemoveFailureDoesNotStop`）。**本環境は root で動くため、ディレクトリの権限で書き込みを拒めない。** 同じ分類は、実際の SQLite が返す `SQLITE_READONLY` と、errno の表（`TestClassifyFor_ErrnoTables`）で示した。
- 新しいテストは次の 4 ファイルに、トップレベルの関数が Phase A で 38 本（4 ／ 14 ／ 6 ／ 14）、**Phase C の後で 45 本**（5 ／ 16 ／ 6 ／ 18）ある。これとは別に、`TestInspect_FiveStates` がサブテストを 5 本持つ。Phase C で足したのは、「新規」の残る 2 経路・`schema_migrations` を作らないこと・退避名の空き・`HasPreRestore`・マイグレ失敗の 2 分岐・戻す処理が止まった跡・元へ戻せないときの文面、の 7 本。
  - `inspect_test.go`：判定 5 つと、ファイルを作らないこと・版なし＋表ありは Pending になること・DB を書き換えないこと。
  - `snapshot_test.go`：取れる、`integrity_check`、名前に版が入る、3 世代、pre-restore を数えない、同じ秒、失敗、一覧、`LatestAtMost`、戻す（3 つ組・ロールバック・wal なし）。
  - `classify_test.go`：実際の SQLite の FULL・READONLY・BUSY・CANTOPEN と、errno の表。
  - `startup_schema_test.go`：Pending、取れないとき、Fresh、同じ、新しい × はい／いいえ／問えない／候補なし、dirty × はい（同じ版の候補を選ばない）／候補なし、戻すのは 1 回まで、戻す失敗、文面、`fatalMessage`。

### 4-2. 破壊確認（指示書 §5）

`startup_schema.go` の `d.take(...)` を `snapshot.Info{}, error(nil)` に置き換え、Pending のテストを 1 本だけ回した。その後、退避しておいたファイルを書き戻した。

```text
--- FAIL: TestPrepareSchema_PendingTakesSnapshotBeforeMigrating (0.12s)
    startup_schema_test.go:150: calls = [migrate], want [take migrate]
FAIL
FAIL	github.com/plexiblinp/tacpendium/cmd/tacpendium	0.131s
FAIL
EXIT=1
```

書き戻した後に同じテストを回すと `ok  	github.com/plexiblinp/tacpendium/cmd/tacpendium	0.166s` になった。書き戻した後の `git diff --stat cmd/tacpendium/startup_schema.go` は 0 行だった。

**Phase C の後にも同じ手順で回し直した**。結果は `--- FAIL: TestPrepareSchema_PendingTakesSnapshotBeforeMigrating (0.13s)` ／ `startup_schema_test.go:150: calls = [migrate], want [take migrate]` ／ `EXIT=1`。書き戻した後は `ok  	github.com/plexiblinp/tacpendium/cmd/tacpendium	0.210s`、差分 0 行だった。

### 4-3. 実バイナリでの再現（完了条件 §7.1-6）

`go build -o <scratch>/bin/tacpendium ./cmd/tacpendium` で作ったバイナリを使った（Linux。`alert` は stderr に出る）。環境変数は `HOME=<scratch>/home`、`XDG_DATA_HOME=<scratch>/home`、`TACPENDIUM_PORT=47555`、`TACPENDIUM_DB_PATH=<scratch>/bin/data.db`。v8 の DB は、新規起動で作った v9 の DB に `000009_*.down.sql` を当て、版を 8 にして作った。以下、`<scratch>` は scratchpad の絶対パスを置き換えたもので、ログは `source` の欄を省いた。

**(a) 未適用あり（v8 → 最大版 9）**：起動が続いたので `timeout 6` で止めた（`EXIT=124`）。スナップショットが作られ、DB は v9 になった。

```text
{"level":"INFO","msg":"schema state","state":"pending","db_version":8,"binary_max_version":9,"after_restore":false}
{"level":"INFO","msg":"snapshot taken","path":"<scratch>/bin/snapshots/v8-20260923-100823.db","schema_version":8,"size_bytes":1421312,"duration_ms":34}
{"level":"INFO","msg":"migration starting","from_version":8,"db":"<scratch>/bin/data.db"}
{"level":"INFO","msg":"9/u seed_initial_users_tags (2.43135ms)\n"}
{"level":"INFO","msg":"migration completed","version":9,"dirty":false}
```

実行後、`snapshots/` には `v8-20260923-100823.db`（1421312 バイト）があり、`schema_migrations` は `[(9, 0)]` だった。

**(b) DB が新しい（版を 10 に書き換え・v8 のスナップショットあり・非 Windows）**：

```text
fatal: migration: schema is newer (db version 10, binary max 9)
[Tacpendium を起動できませんでした] このデータは、新しい版の Tacpendium で使われています。この版では開けないため、起動を中止しました。データは変更していません。

新しい版の Tacpendium を使ってください。

（2026-09-23 10:08 に保存した更新前のバックアップがありますが、この環境では確認の画面を出せないため、アプリが自動で戻すことはできません。）

This data has been used by a newer version of Tacpendium. This version cannot open it, so it stopped. Your data has not been changed.

Please use the newer version of Tacpendium.

(A backup saved on 2026-09-23 10:08 exists, but this environment cannot show a confirmation dialog, so Tacpendium cannot restore it automatically.)

詳細 / Details: migration: schema is newer (db version 10, binary max 9)
EXIT=1
--- log
{"level":"INFO","msg":"schema state","state":"newer","db_version":10,"binary_max_version":9,"after_restore":false}
{"level":"ERROR","msg":"migration failed","err":"schema is newer (db version 10, binary max 9)"}
{"level":"ERROR","msg":"Tacpendium を起動できませんでした","err":"migration: schema is newer (db version 10, binary max 9)"}
```

- 着手前は `fatal: migration: migration: up: no migration found for version 10: …` が出ていた（`M42-01` 報告 §2.1）。それが案内に置き換わった。
- `M42-01` §7-4 が指摘した「`migration:` の二重プレフィクス」も、この経路では出なくなった。

**(c) dirty（版 9・dirty=1・v8 のスナップショットあり・非 Windows）**：

```text
fatal: migration: schema is dirty (db version 9, binary max 9)
[Tacpendium を起動できませんでした] 前回、データを新しい版の形式へ更新している途中で止まっているため、起動を中止しました。データはこれ以上変更していません。

（2026-09-23 10:08 に保存した更新前のバックアップがありますが、この環境では確認の画面を出せないため、アプリが自動で戻すことはできません。）

Last time, updating your data to the new version stopped partway, so Tacpendium stopped. Your data has not been changed any further.

(A backup saved on 2026-09-23 10:08 exists, but this environment cannot show a confirmation dialog, so Tacpendium cannot restore it automatically.)

詳細 / Details: migration: schema is dirty (db version 9, binary max 9)
EXIT=1
--- log
{"level":"INFO","msg":"schema state","state":"dirty","db_version":9,"binary_max_version":9,"after_restore":false}
{"level":"ERROR","msg":"migration failed","err":"schema is dirty (db version 9, binary max 9)"}
{"level":"ERROR","msg":"Tacpendium を起動できませんでした","err":"migration: schema is dirty (db version 9, binary max 9)"}
```

実行後も、`schema_migrations` は `[(9, 1)]` のままだった（DB は手つかず）。

**(d) 参考：未適用ありでスナップショットが取れない場合（`snapshots` をファイルにして MkdirAll を失敗させた）**：

```text
fatal: migration: snapshot: create snapshot dir: mkdir <scratch>/bin/snapshots: not a directory
[Tacpendium を起動できませんでした] データを新しい版の形式へ更新する前に、更新前のバックアップを保存できなかったため、起動を中止しました。
データは変更していません。前の版の Tacpendium なら、今のデータをそのまま使えます。

原因を特定できませんでした（下の「詳細」）。しばらく待ってから、もう一度起動してください。

Tacpendium stopped before updating your data to the new version, because it could not save a backup first.
Your data has not been changed. The previous version of Tacpendium can still use it as is.

The cause could not be identified (see "Details" below). Wait a while, then start Tacpendium again.

詳細 / Details: migration: snapshot: create snapshot dir: mkdir <scratch>/bin/snapshots: not a directory
EXIT=1
{"level":"INFO","msg":"schema state","state":"pending","db_version":8,"binary_max_version":9,"after_restore":false}
{"level":"ERROR","msg":"snapshot before migration failed; migration was not applied","cause":"other","err":"snapshot: create snapshot dir: mkdir <scratch>/bin/snapshots: not a directory"}
```

実行後も、`schema_migrations` は `[(8, 0)]` のままだった（マイグレは当たっていない）。

**(e) Phase C の後：DB が無く `pre-restore-*` が在る場合**（Phase C の後のバイナリで (a)〜(c) も回し直し、同じ結果を得た）：

```text
fatal: migration: db "<scratch>/bin2/data.db" is missing but a pre-restore copy exists in "<scratch>/bin2/snapshots"
[Tacpendium を起動できませんでした] 更新前のバックアップに戻す処理が途中で止まったため、起動を中止しました。
データは消えていません。戻す前のデータは「<scratch>/bin2/snapshots」フォルダに残しています。空のデータで始めてしまわないよう、このまま起動はしません。

お手数ですが、Tacpendium の配布元へお知らせください。

Restoring a backup stopped partway, so Tacpendium stopped.
Your data has not been lost. The data from before the restore is kept in "<scratch>/bin2/snapshots". Tacpendium will not start with empty data.

Please contact the Tacpendium distributor.

詳細 / Details: migration: db "<scratch>/bin2/data.db" is missing but a pre-restore copy exists in "<scratch>/bin2/snapshots"
EXIT=1
{"level":"INFO","msg":"schema state","state":"fresh","db_version":0,"binary_max_version":9,"after_restore":false}
{"level":"ERROR","msg":"migration failed","err":"db \"<scratch>/bin2/data.db\" is missing but a pre-restore copy exists in \"<scratch>/bin2/snapshots\""}
```

実行後、`<scratch>/bin2/` に `data.db` は作られていなかった（`ls` の結果は `logs`・`snapshots`・`tacpendium` の 3 つ）。

### 4-4. Windows のダイアログ（完了条件 §7.1-7）＝ **製造の環境では確認不能 → 開発者が実機で確認済み（§11-4）**

本環境には Windows の GUI が無い。開発者が確かめる手順を次に示す。

1. Windows 版を作る（`make build-windows`）。
2. v0.1.0 で作った DB、または本報告 §4-3 と同じ手順で v8 に巻き戻した DB を `%APPDATA%\tacpendium\tacpendium.db` に置く。**実データではなく複製で試すこと。**
3. 1 回起動する。`%APPDATA%\tacpendium\snapshots\v8-….db` ができ、アプリが通常どおり起動すれば (a) は成り立っている。
4. アプリを終了し、DB の `schema_migrations` を版 10 に書き換えて、もう一度起動する。「更新前のバックアップに戻しますか？」の Yes/No が出ることを確かめる。
5. ［はい］を押したら、次の 3 つを確かめる。
   - アプリが起動する。
   - `snapshots\pre-restore-v10-….db` ができている。
   - `snapshots\` に新しい `v8-….db` が 1 つ増えている。戻した v8 に、改めてマイグレを当てる前のスナップショットである。
6. 見え方の確認：長文の折り返しと、日本語・英語の併記が読めるか。

## 5. §4.5 否定形確認（撤回した仕様の残骸）

| # | 走査 | 件数 |
|---|---|---|
| 1 | `grep -rnE "10 世代\|10世代\|10件\|10 件まで" internal cmd` | **0 件** |
| 1' | 同じ語で `docs/design`（走査だけして報告する） | 4 行。関係するのは **`docs/design/02-architecture.md:1035`（DES-002 §6.3「世代は直近10件まで保持」）の 1 行だけ**。残る 3 行はプリセット上限の「10件」（06-validation.md:8・:268、supp-001:2293）で、本件とは関係ない。**⇒ 受理の手番で設計卓が CHANGE-238 §2b に沿って直す対象** |
| 2 | `grep -rniE "snapshot\|スナップショット" internal/service/comboio` | **0 件**（インポートの前にスナップショットを取る実装は入れていない） |

## 6. CHANGE-238 §2 と as-built の差

| # | 通知書 §2 | as-built | 差 |
|---|---|---|---|
| a | 判定 5 つ | 5 つとも実装した | 1 つ補足がある。**版が無いのに利用者の表が在る DB は、「新規」ではなく「未適用あり（版 0）」として扱い、スナップショットを取る**（失わない側に倒した。通知書には書かれていない） |
| b | VACUUM INTO、`snapshots/`、名前に版と日時、3 世代 | そのとおり | 日時は UTC で、形は `v<版>-YYYYMMDD-HHMMSS.db`。**加えて、作った後に `integrity_check` を掛け、`ok` でなければ失敗として扱う**（指示書 §4.2） |
| c(1) | 取れなければ起動しない。原因ごとの手順を出す | そのとおり（4 分類） | 権限の手順から「管理者として実行」を外した（§1-2） |
| c(2)(3) | 新しい／dirty では、互換のスナップショットへ戻すかを問う。戻すときはアプリが差し替える | そのとおり | **追加点が 2 つある。(i) 戻す前の DB を `snapshots/pre-restore-*` として残す。世代には数えず、自動では消さない。(ii) 戻した後に判定をやり直す。戻したものが古い版なら、もう一度スナップショットを取ってからマイグレする。戻すのは 1 回の起動で 1 回まで** |
| c | 確認のダイアログを出せない環境では、手順の文を出して起動しない | 非 Windows では `Confirm` を呼ばずに案内を出す | 差は無い |
| （追加） | — | **DB が無く `snapshots/pre-restore-*` が在る起動では、空の DB を作らずに止まる**（戻す処理が途中で止まった跡。Phase C で追加） | 通知書に無い。§2c へ 1 行足す候補 |
| （追加） | — | **スナップショットを取った後にマイグレが失敗したら、状態を読み直してから案内する**。dirty なら「次回、戻すかを尋ねる」、dirty でなければ「データは更新前のまま。次回やり直す」 | 通知書に無い |

## 7. レビュー結果（Phase B ／ Phase C）

- レビュー報告書：[m42-02-review.md](m42-02-review.md)（fresh subagent。fork ではない）
- 指摘は **12 件**（高 1 ／ 中 4 ／ 低 7）。採用 9 件、不採用 3 件（低-1・低-2・低-7。いずれも記録して停止）。
- 最重要ゲート 3 点（チェックリスト §0.2）について、レビュアーはコード上の反例を見つけなかった。

### 7-1. トリアージ（採否と理由）

| ID | 優先度 | 採否 | 理由 ／ 何をしたか | コミット |
|---|---|---|---|---|
| 高-1 | 高 | **採用** | 修正案 (a) を採った。`Inspect` は golang-migrate のドライバ（`WithInstance`）を通さず、`sqlite_master` と `schema_migrations` を SELECT で読む。版の表を作らないことをテストで示した（`TestInspect_NoVersionButTablesIsPending` に `schema_migrations` の件数 0 の確認を足した）。godoc・テストの注記・完了報告も直した。副次の効果として、版の表を読めないときに「版なし」へ倒さずエラーを返すようになった | `d57dc93` |
| 中-1 | 中 | **採用** | (i) `Restore` を「複製 → 3 つ組の退避 → 置く」の順にした。(ii) 元へ戻すことにも失敗したら `snapshot.ErrRollbackFailed` を連ねて返し、「データは元のまま」とは言わない文面へ分けた。(iii) DB が無く `pre-restore-*` が在る起動では、空の DB を作らずに止まる（`snapshot.HasPreRestore`）。テストは `TestPrepareSchema_InterruptedRestoreDoesNotStartFresh`・`TestRestoreFailedMessage_RollbackFailed`・`TestHasPreRestore`。実バイナリでも再現した（完了報告 §4-3 (e)）。**順序そのものを示すテストは足していない**。外から観測できる差が無く、差し込み口を足すほどの価値は無いと判断した（複製の失敗で退避が起きないことは `TestRestore_RollsBackWhenCopyFails` の終状態で示している） | `d57dc93` |
| 中-2 | 中 | **採用** | 完了報告 §2-5 を「§4.7 が求める 7 種類 ＋ そのほかの 6 種類＝13 種類」に直し、数えたコマンドを貼った | 本報告 |
| 中-3 | 中 | **採用** | Phase D で `progress-log.md` の索引行と設計伝達レポートを作る（本手番の工程どおり） | Phase D |
| 中-4 | 中 | **採用** | マイグレが失敗した後に `inspect` を呼び直し、dirty のときだけ「次回、戻すかを尋ねる」と出す。dirty でなければ「データは更新前のまま。次回やり直す」と出す。`prepareSchema` を通すテストを 2 本足した（`TestPrepareSchema_MigrateFailsBeforeDirty`・`TestPrepareSchema_MigrateFailsLeavingDirty`） | `d57dc93` |
| 低-1 | 低 | **不採用（記録して停止）** | 版が無いのに表が在る DB（Pending v0）の扱いは、「どう直すか」が設計の判断である（例：v0 を dirty の候補から外す／案内を変える）。着手前と比べて悪化していない。完了報告 §9 に §J 行の原稿を置いた | — |
| 低-2 | 低 | **不採用（記録して停止）** | `pre-restore-*` を消す運用は、手動のバックアップ・リストア（`M42-03`）の画面と一緒に決めるのが筋である。完了報告 §9 に §J 行の原稿を置いた | — |
| 低-3 | 低 | **採用** | 空き容量の目安の計算を `bytesToHintMB` の 1 か所にそろえた | `d57dc93` |
| 低-4 | 低 | **採用** | `Take` の godoc を「読み取りの接続しか張らず、論理的な内容は変えない（WAL の自動チェックポイントは SQLite の保守動作）」に直した | `d57dc93` |
| 低-5 | 低 | **採用** | `TestInspect_FreshOtherPaths` を足した（0 バイトのファイル ／ 版の表はあるが行も利用者の表も無い DB） | `d57dc93` |
| 低-6 | 低 | **採用** | `uniquePath` に接尾辞を渡せるようにし、退避名は `.db`・`.db-wal`・`.db-shm` のどれも無い名前を選ぶ。テストは `TestUniquePath_SkipsNamesWithOrphanSidecars` | `d57dc93` |
| 低-7 | 低 | **不採用（追跡のみ）** | 連絡先は説明書（`M42-05`）で決める。完了報告 §8 に入力として注記済み。§J 行の原稿も §9 に置いた | — |

- **「高」の不採用は 0 件である。**
- 再レビューの往復：0 回（初回レビューのみ。上限は 2 回）。


## 8. ■ 併せて更新が要るもの

**更新が要るもの**（何を更新するか。実施したかどうかは本節の末尾に書く）：

- **説明書（`M42-05`）へ写す文面**：付録 A の 23 本（表題を含む。§11 の追補の後）。説明書の「困ったとき」に載せる入力になる。**★§11-3 で「配布元へお知らせください」を全文面から外した**（開発者の方針）。説明書側で連絡先を具体的にする必要は無くなった。
- **`DES-002` §6.2・§6.3**：受理の手番で設計卓が CHANGE-238 を反映する。§5 の 1' の 1 行と、§6 の差を含む。
- **CHANGE 番号**：新たに消費していない（238 は起票済み）。**マイグレ連番**：消費していない（`ls migrations/` は 18 本で、最大は `000009`）。
- **版を上げた文書**：無い。

**実施の状態**（Phase D の後に書いた）：

- `docs/progress/progress-log.md` の末尾へ、M42-02 の索引行を追記した。
- 設計伝達レポート `docs/handover/design-reports/20260923-m42-02-design-exceptions.md` を作った。§8 に挙げた文面の一覧・`DES-002` への反映点・§J の原稿 3 件は、同レポートの §1・§4 へ写した。
- CHANGE 番号・マイグレ連番・版を上げた文書：該当なし（上記のとおり）。

## 9. 未解消のまま停止した項目

再レビューの上限（往復 2 回）には達していない。ただし、トリアージで「不採用（記録して停止）」とした低 3 件を、followup-backlog §J 行の原稿として置く（`D-838`。**`followup-backlog.md` は編集していない**）。設計伝達レポート §4 へ同じ原稿を写す。

| ID（スラッグ） | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| `snapshot-pending-v0-restore-loop` | M42-02 ／ `docs/progress/m42-02-review.md` 低-1 | 版が無いのに利用者の表が在る DB は「未適用あり（版 0）」として扱う。この DB へ 000001 から当てると失敗して dirty v1 になり、次の起動で v0 のスナップショットへ戻す → 同じ失敗、を起動のたびに繰り返しうる（`pre-restore-*` が 1 つずつ増える）。直し方が設計の判断であるため、製造では決めなかった。着手前も生のエラーで止まっており、悪化はしていない | 設計卓が扱いを決める（例：v0 のスナップショットを dirty の候補から外して案内だけにする、または版 0 の Pending を専用の案内で止める） | 2026-09-23・未着手 |
| `snapshot-pre-restore-unbounded` | M42-02 ／ `docs/progress/m42-02-review.md` 低-2 | `snapshots/pre-restore-*` は戻す先を誤ったときの逃げ道として自動では消さない。そのため、利用者が「戻す」を選ぶたびに DB 1 つ分ずつ増える | `M42-03`（手動バックアップとアプリ内リストア）の画面で、退避の一覧・削除の運用を決める | 2026-09-23・未着手 |
| ~~`startup-guidance-distributor-contact`~~（**§11-3 で取り下げ**：問い合わせを促す文言を全文面から外したため不要） | M42-02 ／ `docs/progress/m42-02-review.md` 低-7 | 「dirty・候補なし」「戻す処理が途中で止まった」「戻した後もなお開けない」の 3 本の文面は「配布元へお知らせください」で終わるが、連絡先が決まっていない | `M42-05`（説明書の改訂）で連絡先を決め、説明書に載せる。必要なら文面に説明書の章名を足す | 2026-09-23・未着手 |

## 10. 報告を入力に取る検査の回し直し（`D-890`）

本報告・レビュー報告書・`progress-log.md` の索引行・設計伝達レポートを書き終えた後に、次の検査を回し直した。

| 検査 | 結果 |
|---|---|
| `bash scripts/check-artifact-integrity.sh`（1 本目） | `EXIT=0` ／ 「結果: 違反なし」 |
| `bash scripts/check-progress-log-index.sh` | `EXIT=0` ／ 「OK  検査した 132 件すべてが progress-log に現れる(ALLOW 除外 17 件)」 |
| `bash scripts/check-completion-report-md-emphasis.sh` | `EXIT=0` ／ 「結果: 違反なし」 |
| `bash scripts/check-md-emphasis.sh docs/progress/M42-02-completion-report.md docs/progress/m42-02-review.md` | `EXIT=0` ／ 検出 0 行 |
| `bash scripts/check-doc-inventory.sh` | `EXIT=0` ／ 「結果: 型に無いファイルなし」 |
| `bash scripts/check-stop-discipline.sh` | `EXIT=0` ／ 「結果: 違反なし」 |

本節を書いた後にも、同じ 6 本を回し直す（結果は最後のコミットの前にチャットへ示す）。

---

## 11. 開発者の手動確認のフィードバックによる追補（2026-09-24）

開発者が Windows の実機で手動確認（完了報告 §4-4 を詳しくした手順）を行い、次の 3 点のフィードバックを受けた。3 点ともまとめて直した（コミット `a167bd7`）。

| # | フィードバック | 原因 | 直したこと（開発者が採用した案） |
|---|---|---|---|
| A | 「DB が新しい」ときの問いの文面が分かりにくい | 実際にこの問いが出るのは「新しい版へ上げた後、古い版へ戻したとき」である。今の文面は、その状況と、「新しい版を使えばそのまま使える」という最も簡単な対処を示していなかった | 問いを「このデータは、より新しい版の Tacpendium で更新されています」で始め、「そのまま使うには［いいえ］→新しい版を起動」→「この版で使うには［はい］→更新する直前のデータに戻す」の順に示す形へ書き換えた（`restoreQuestion`。英語も同じ趣旨） |
| B | 手順 7 のダイアログの「詳細」が一般の利用者には分からない | 「詳細 / Details:」に golang-migrate の生のエラーをそのまま出していた。このエラーは、失敗した SQL ファイルを開発用コメントごと丸ごと含む | 案内付きの致命エラーでは、ダイアログに生のエラーを出さない。代わりに「詳しい記録はログに残しました（お問い合わせの際にお伝えください）：<ログの置き場>」を日英で示す。生のエラーは従来どおり stderr とログに残す（`fatalMessage`・`logPathForReport`） |
| C | 手順 7（`v8keep`）の 2 回目の起動で［はい］を押しても、またエラーになる | 「戻す → 同じ更新をやり直す → 同じところで失敗」が起動のたびに繰り返されていた。手順 7 の DB は「版は 8、中身は v9」で、戻す先のスナップショットも同じ矛盾を持つためである。実際の利用でも、マイグレが利用者のデータに対して毎回必ず失敗する場合に同じことが起きる。しかも失敗後の DB は dirty のまま残るため、前の版でも開けなかった | **スナップショットを取った後にマイグレが dirty を残して失敗したら、問わずにその場で直前のスナップショットへ戻す**（`rollBackFailedMigration`）。スナップショットは数秒前に取ったもので、その間に利用者の操作は挟まっていない。戻した DB は更新前の版なので、前の版で開ける。文面は「データは更新前の状態に戻しました。この版を起動し直しても同じところで失敗する可能性が高いです。前の版の Tacpendium なら…」。**「途中で止まっています。戻しますか？」の問いは、アプリが自分で戻せなかった場合**（更新の途中の電源断・強制終了、またはこの戻しが失敗した場合）**だけに残る** |

- **C は `CHANGE-238` §2c(3) に無い振る舞いである。** 開発者の裁定（2026-09-24）で採用した。設計伝達レポート §1-5 に追記した。
- 手動確認の `PermissionDenied|RemoveFailure` の 2 本は、開発者の devContainer（root でない利用者）で pass した（開発者の報告）。§4-1 で「root のため skip」とした 2 本は、これで確かめられた。
- **本追補ではレビューを回していない**（fresh subagent のレビューは Phase B の 1 回のみ）。変更は開発者が採用した案をそのまま実装したもので、テストと破壊確認で示した。

### 11-1. テスト・検査（追補の後）

| 検査 | 結果 |
|---|---|
| `go test ./...` | `EXIT=0` ／ `--- FAIL` **0** ／ `ok` 61 件 ／ `go test -json` の集計は pass **2034** ／ fail **0** ／ skip **7** |
| `make test-go-debug` | `EXIT=0` ／ `--- FAIL` **0** |
| `gofmt -l cmd internal` ／ `go vet ./...` ／ `make check-windows` | 出力 0 行 ／ `EXIT=0` ／ `EXIT=0` |
| `make e2e` | `EXIT=0` ／ **364 passed (7.5m)** ／ 個別行 `✓` 364 行・`✘` 0 行 |
| Vitest | `web/` を変えていないため回し直していない（Phase A で 2974 件 pass） |

足したテストと変えたテスト：

- 足したテスト（3 本）
  - `TestPrepareSchema_MigrateFailsLeavingDirtyRollsBack`：dirty を残して失敗したら、問わずに戻し、版は更新前・`pre-restore` が 1 つできる。
  - `TestPrepareSchema_DeterministicFailureDoesNotLoop`：手順 7 と同じ DB を実際の golang-migrate で 2 回起動し、2 回とも問わずに戻して `(8, false)` のままであることを確かめる。
  - `TestPrepareSchema_RollbackAfterFailedMigrationFails`：戻しにも失敗したら dirty のまま残り、「次回尋ねます」と出る。
- 置き換えたテスト（1 本）：旧 `TestPrepareSchema_MigrateFailsLeavingDirty`（次回尋ねる）は、上の 1 本目に置き換えた。
- 書き換えたテスト（1 本）：`TestFatalMessage_GuidanceReplacesRawError`（生のエラーが出ないこと・ログの置き場が出ること・ロガーの初期化前は案内だけであること）。

**破壊確認**：`rollBackFailedMigration` の呼び出しを外して旧の振る舞い（dirty のまま案内）に戻すと、`TestPrepareSchema_DeterministicFailureDoesNotLoop` が `start 1: confirm=0 restore=0, want 0 and 1` で赤になった（`EXIT=1`）。書き戻した後は `ok`、ファイルは元と同一（`cmp` で一致）。

### 11-2. 実バイナリ（Linux）で手順 7 を再現

`v8keep` と同じ DB（版だけ 8）で 2 回起動した。2 回とも同じ次の表示で止まり、起動後の `schema_migrations` は 2 回とも `[(8, 0)]` だった。ループせず、前の版で開ける状態に戻っている。

```text
[Tacpendium を起動できませんでした] データを新しい版の形式へ更新している途中で失敗したため、起動を中止しました。
データは更新前の状態（2026-09-24 16:25 に保存したバックアップ）に戻しました。

この版を起動し直しても、同じところで失敗する可能性が高いです。前の版の Tacpendium なら、今のデータをそのまま使えます。
お手数ですが、Tacpendium の配布元へお知らせください。

Updating your data to the new version failed, so Tacpendium stopped.
Your data has been put back to its state before the update (the backup saved on 2026-09-24 16:25).

Starting this version again is likely to fail at the same point. The previous version of Tacpendium can still use your data as is.
Please contact the Tacpendium distributor.

詳しい記録はログに残しました（お問い合わせの際にお伝えください）：
<scratch>/bin4/logs/tacpendium.log

Details have been written to the log (please mention it if you contact us):
<scratch>/bin4/logs/tacpendium.log
```

ログには `rolled back to the snapshot taken before the failed migration` が出た。生のエラー（`UNIQUE constraint failed`）はログに残っている。

- **注意**：この直しの後は、手動確認手順の「7」の期待される結果が変わる。**1 回目の起動で「データは更新前の状態に戻しました」が出て、版は `(8, 0)` のまま**になり、2 回目も同じ表示になる（問いは出ない）。「戻しますか？」の問いは手順 6 で確かめる。
- 起動のたびに `pre-restore-*`（失敗した DB）と `v8-*` が 1 つずつ増える。`pre-restore-*` の扱いは §9 の `snapshot-pre-restore-unbounded` で追う。

### 11-3. 問い合わせを促す文言を外した（2026-09-24・開発者の方針）

- 開発者の指示：「エラーのたびに問い合わせが来るのは避けたい。エラーメッセージで『前の版で起動しろ』がはっきりしていれば足りる」。
- 4 文面から「お手数ですが、Tacpendium の配布元へお知らせください」（英語 “Please contact the Tacpendium distributor.”）を外した。
  - 更新に失敗してその場で戻した
  - dirty・候補なし（代わりに「データのファイルは消さずにそのまま残しています」を置いた）
  - 戻す処理が途中で止まった
  - 戻した後もなお開けない
- ログの一文を「詳しい記録はログに残しました：<置き場>」にした（「お問い合わせの際にお伝えください」を外した）。
- 文面のテスト（`TestGuidanceMessages_NoFileOperationsAndBilingual`）の禁止語に「配布元」「distributor」「問い合わせ」「contact」を足した。`TestFatalMessage_GuidanceReplacesRawError` にも同じ確認を足した。
- §9 の停止時記録の原稿 `startup-guidance-distributor-contact` は、**不要になった（取り下げ）**。
- コミット `577466b`。検査の結果は次のとおり。
  - `go test ./...` は `EXIT=0` ／ `--- FAIL` 0 ／ `ok` 61 件。
  - `make test-go-debug` と `go vet ./...` は `EXIT=0`。
  - `make check-windows` は `EXIT=0`。
  - **E2E は回し直していない**（変えたのは起動時の文面の文字列だけで、画面は変わらない）。

### 11-4. 開発者の手動確認の結果（2026-09-24）

開発者が Windows の実機で、§11-3 までを反映した exe を使って確認した。**「内容問題なし」の判定を受けた。**

| 手順 | 内容 | 結果 |
|---|---|---|
| 4 | DB が新しい →［はい］（戻して起動） | 問題なし（§11 の A で文面を改めた後） |
| 5 | DB が新しい →［いいえ］（何も変えずに終了） | 問題なし |
| 6 | dirty →［はい］ | 問題なし |
| 7 | 更新の途中で失敗 → その場で戻す | 問題なし（§11 の C・§11-3 の後）。この版では起動できず、前の版なら使える状態に戻ることを、意図どおりの動きとして開発者が了承した |
| 文面 | 生のエラーを出さない・問い合わせを促さない | 問題なし（§11 の B・§11-3） |
| devContainer | `go test ./internal/infra/snapshot/ -run 'PermissionDenied\|RemoveFailure' -v -count=1` | 2 本とも pass（root でない利用者） |

- 手順 1〜3 は、4〜7 の前提として実施された（個別の報告は受けていない）。
- 手順 8・9（任意）の結果は報告されていない。どちらも Linux の実バイナリで §4-3 (d)・(e) として確かめてある。
- ⇒ **完了条件 §7.1-7（Windows のダイアログの見え方）は、開発者の実機確認で満たされた。**

## 付録 A. 利用者へ出す文面の全文（23 本・§11-3 の後）

- 生成方法：一時的なテスト関数で各文面の関数を呼び、ファイルに落とした。テスト関数は生成後に消したので、コミットには入っていない。
- 生成の条件：`TZ=Asia/Tokyo`。日時は 2026-10-13 12:30、スナップショットの大きさは 5 MiB、データの置き場には 5 MiB の実ファイルを置いた。
- `<データの置き場>` は、Windows では `%APPDATA%\tacpendium` になる。
- 表題は 2 種類ある。
  - 失敗の表示は、既存の `Tacpendium を起動できませんでした` をそのまま使う。
  - 問いの表題は `Tacpendium: 更新前のバックアップに戻しますか？ / Restore a backup?`。
- 失敗の表示では、本文の後に「詳しい記録はログに残しました：<ログの置き場>」の 1 段落が付く（§11 の B。最後の 1 本がその段落である）。

#### 取れない・disk_full

```text
データを新しい版の形式へ更新する前に、更新前のバックアップを保存できなかったため、起動を中止しました。
データは変更していません。前の版の Tacpendium なら、今のデータをそのまま使えます。

ディスクの空きが足りません。次の場所があるドライブの空きを 5 MB 以上にしてから、もう一度起動してください。
場所: <データの置き場>/snapshots

Tacpendium stopped before updating your data to the new version, because it could not save a backup first.
Your data has not been changed. The previous version of Tacpendium can still use it as is.

There is not enough free disk space. Free up at least 5 MB on the drive that contains the folder below, then start Tacpendium again.
Folder: <データの置き場>/snapshots
```

#### 取れない・permission

```text
データを新しい版の形式へ更新する前に、更新前のバックアップを保存できなかったため、起動を中止しました。
データは変更していません。前の版の Tacpendium なら、今のデータをそのまま使えます。

データの置き場に書き込めません。セキュリティソフト（Windows の「コントロールされたフォルダー アクセス」など）が Tacpendium を止めていないか確かめ、許可してから、もう一度起動してください。PC を再起動すると直ることもあります。

Tacpendium stopped before updating your data to the new version, because it could not save a backup first.
Your data has not been changed. The previous version of Tacpendium can still use it as is.

Tacpendium cannot write to its data folder. Check whether security software (such as Windows "Controlled folder access") is blocking Tacpendium, allow it, then start Tacpendium again. Restarting the PC may also help.
```

#### 取れない・in_use

```text
データを新しい版の形式へ更新する前に、更新前のバックアップを保存できなかったため、起動を中止しました。
データは変更していません。前の版の Tacpendium なら、今のデータをそのまま使えます。

データのファイルを他のプログラムが使っています。ウイルス対策ソフトの検査や、同期ソフト（OneDrive など）の処理が終わるのを待ってから、もう一度起動してください。

Tacpendium stopped before updating your data to the new version, because it could not save a backup first.
Your data has not been changed. The previous version of Tacpendium can still use it as is.

Another program is using the data file. Wait until virus scans or sync software (such as OneDrive) have finished, then start Tacpendium again.
```

#### 取れない・other

```text
データを新しい版の形式へ更新する前に、更新前のバックアップを保存できなかったため、起動を中止しました。
データは変更していません。前の版の Tacpendium なら、今のデータをそのまま使えます。

原因を特定できませんでした（下の「詳細」）。しばらく待ってから、もう一度起動してください。

Tacpendium stopped before updating your data to the new version, because it could not save a backup first.
Your data has not been changed. The previous version of Tacpendium can still use it as is.

The cause could not be identified (see "Details" below). Wait a while, then start Tacpendium again.
```

#### 取れた後にマイグレが失敗・dirty になっていない

```text
データを新しい版の形式へ更新している途中で失敗したため、起動を中止しました。

データは更新前のままです。もう一度起動すると、更新をやり直します。何度も失敗する場合は、前の版の Tacpendium に戻せば、今のデータをそのまま使えます。

Updating your data to the new version failed, so Tacpendium stopped.

Your data is still as it was before the update. Start Tacpendium again and it will retry the update. If it keeps failing, the previous version of Tacpendium can still use your data as is.
```

#### 取れた後にマイグレが失敗・その場で戻した

```text
データを新しい版の形式へ更新している途中で失敗したため、起動を中止しました。
データは更新前の状態（2026-10-13 12:30 に保存したバックアップ）に戻しました。

この版を起動し直しても、同じところで失敗する可能性が高いです。前の版の Tacpendium なら、今のデータをそのまま使えます。

Updating your data to the new version failed, so Tacpendium stopped.
Your data has been put back to its state before the update (the backup saved on 2026-10-13 12:30).

Starting this version again is likely to fail at the same point. The previous version of Tacpendium can still use your data as is.
```

#### 取れた後にマイグレが失敗・戻せずに dirty のまま（Windows）

```text
データを新しい版の形式へ更新している途中で失敗したため、起動を中止しました。
更新前のバックアップ（2026-10-13 12:30）は保存してあります。

もう一度起動すると、そのバックアップに戻して起動するかを尋ねます。

Updating your data to the new version failed, so Tacpendium stopped.
A backup from before the update (2026-10-13 12:30) has been saved.

Start Tacpendium again and it will ask whether to restore that backup.
```

#### 取れた後にマイグレが失敗・戻せずに dirty のまま（非 Windows）

```text
データを新しい版の形式へ更新している途中で失敗したため、起動を中止しました。
更新前のバックアップ（2026-10-13 12:30）は保存してあります。

この環境では確認の画面を出せないため、アプリがバックアップへ自動で戻すことはできません。

Updating your data to the new version failed, so Tacpendium stopped.
A backup from before the update (2026-10-13 12:30) has been saved.

This environment cannot show a confirmation dialog, so Tacpendium cannot restore the backup automatically.
```

#### newer・問い（表題: Tacpendium: 更新前のバックアップに戻しますか？ / Restore a backup?）

```text
このデータは、より新しい版の Tacpendium で更新されています。いまお使いの版では開けません。

・そのまま使うには：［いいえ］を選び、新しい版の Tacpendium を起動してください（データはそのまま使えます）。
・この版で使うには：［はい］を選ぶと、新しい版へ更新する直前（2026-10-13 12:30）のデータに戻して起動します。それより後に追加・変更した内容は、この版には出てきません。今のデータは消さずに「snapshots」フォルダに残します。

この版で起動しますか？

This data has been updated by a newer version of Tacpendium. The version you are using cannot open it.

- To keep using it as is: choose [No] and start the newer version of Tacpendium (your data can be used as is).
- To use this version: choose [Yes] to go back to your data from just before it was updated to the newer version (2026-10-13 12:30) and start. Anything you added or changed after that will not appear in this version. Your current data is not deleted; it is kept in the "snapshots" folder.

Start with this version?
```

#### newer・候補なし

```text
このデータは、新しい版の Tacpendium で使われています。この版では開けないため、起動を中止しました。データは変更していません。

新しい版の Tacpendium を使ってください。

This data has been used by a newer version of Tacpendium. This version cannot open it, so it stopped. Your data has not been changed.

Please use the newer version of Tacpendium.
```

#### newer・非 Windows（候補あり）

```text
このデータは、新しい版の Tacpendium で使われています。この版では開けないため、起動を中止しました。データは変更していません。

新しい版の Tacpendium を使ってください。

（2026-10-13 12:30 に保存した更新前のバックアップがありますが、この環境では確認の画面を出せないため、アプリが自動で戻すことはできません。）

This data has been used by a newer version of Tacpendium. This version cannot open it, so it stopped. Your data has not been changed.

Please use the newer version of Tacpendium.

(A backup saved on 2026-10-13 12:30 exists, but this environment cannot show a confirmation dialog, so Tacpendium cannot restore it automatically.)
```

#### newer・［いいえ］

```text
このデータは、新しい版の Tacpendium で使われています。この版では開けないため、起動を中止しました。データは変更していません。

新しい版の Tacpendium を使ってください。

This data has been used by a newer version of Tacpendium. This version cannot open it, so it stopped. Your data has not been changed.

Please use the newer version of Tacpendium.
```

#### dirty・問い（表題: Tacpendium: 更新前のバックアップに戻しますか？ / Restore a backup?）

```text
前回、データを新しい版の形式へ更新している途中で止まっています。このままでは開けません。

2026-10-13 12:30 に保存した更新前のバックアップに戻して起動しますか？
・戻すと、2026-10-13 12:30 より後の変更は失われます（更新を始める直前の状態に戻ります）。
・今のデータは消さずに、データの置き場の「snapshots」フォルダに残します。

［いいえ］を選ぶと、何も変えずに終了します。

Last time, updating your data to the new version stopped partway. Tacpendium cannot open it as it is.

Restore the backup saved on 2026-10-13 12:30 and start?
- Restoring discards changes made after 2026-10-13 12:30 (it returns to the state just before the update began).
- Your current data is not deleted; it is kept in the "snapshots" folder next to your data.

Choose [No] to quit without changing anything.
```

#### dirty・候補なし

```text
前回、データを新しい版の形式へ更新している途中で止まっているため、起動を中止しました。データはこれ以上変更していません。

更新前のバックアップが見つからないため、アプリでは自動で直せません。データのファイルは消さずにそのまま残しています。

Last time, updating your data to the new version stopped partway, so Tacpendium stopped. Your data has not been changed any further.

No backup from before the update was found, so Tacpendium cannot fix this automatically. Your data file has been left as it is.
```

#### dirty・非 Windows（候補あり）

```text
前回、データを新しい版の形式へ更新している途中で止まっているため、起動を中止しました。データはこれ以上変更していません。

（2026-10-13 12:30 に保存した更新前のバックアップがありますが、この環境では確認の画面を出せないため、アプリが自動で戻すことはできません。）

Last time, updating your data to the new version stopped partway, so Tacpendium stopped. Your data has not been changed any further.

(A backup saved on 2026-10-13 12:30 exists, but this environment cannot show a confirmation dialog, so Tacpendium cannot restore it automatically.)
```

#### dirty・［いいえ］

```text
前回、データを新しい版の形式へ更新している途中で止まっているため、起動を中止しました。データはこれ以上変更していません。

もう一度起動すると、更新前のバックアップに戻すかを改めて尋ねます。

Last time, updating your data to the new version stopped partway, so Tacpendium stopped. Your data has not been changed any further.

Start Tacpendium again and it will ask once more whether to restore the backup from before the update.
```

#### 戻せない・disk_full

```text
更新前のバックアップに戻せなかったため、起動を中止しました。
データは戻す前の状態のまま残しています。

ディスクの空きが足りません。次の場所があるドライブの空きを 5 MB 以上にしてから、もう一度起動してください。
場所: <データの置き場>/snapshots

Tacpendium could not restore the backup, so it stopped.
Your data has been left as it was before the restore.

There is not enough free disk space. Free up at least 5 MB on the drive that contains the folder below, then start Tacpendium again.
Folder: <データの置き場>/snapshots
```

#### 戻せない・permission

```text
更新前のバックアップに戻せなかったため、起動を中止しました。
データは戻す前の状態のまま残しています。

データの置き場に書き込めません。セキュリティソフト（Windows の「コントロールされたフォルダー アクセス」など）が Tacpendium を止めていないか確かめ、許可してから、もう一度起動してください。PC を再起動すると直ることもあります。

Tacpendium could not restore the backup, so it stopped.
Your data has been left as it was before the restore.

Tacpendium cannot write to its data folder. Check whether security software (such as Windows "Controlled folder access") is blocking Tacpendium, allow it, then start Tacpendium again. Restarting the PC may also help.
```

#### 戻せない・in_use

```text
更新前のバックアップに戻せなかったため、起動を中止しました。
データは戻す前の状態のまま残しています。

データのファイルを他のプログラムが使っています。ウイルス対策ソフトの検査や、同期ソフト（OneDrive など）の処理が終わるのを待ってから、もう一度起動してください。

Tacpendium could not restore the backup, so it stopped.
Your data has been left as it was before the restore.

Another program is using the data file. Wait until virus scans or sync software (such as OneDrive) have finished, then start Tacpendium again.
```

#### 戻せない・other

```text
更新前のバックアップに戻せなかったため、起動を中止しました。
データは戻す前の状態のまま残しています。

原因を特定できませんでした（下の「詳細」）。しばらく待ってから、もう一度起動してください。

Tacpendium could not restore the backup, so it stopped.
Your data has been left as it was before the restore.

The cause could not be identified (see "Details" below). Wait a while, then start Tacpendium again.
```

#### 戻す処理が途中で止まった（元へ戻すことにも失敗 ／ DB が無く pre-restore が在る）

```text
更新前のバックアップに戻す処理が途中で止まったため、起動を中止しました。
データは消えていません。戻す前のデータは「<データの置き場>/snapshots」フォルダに残しています。空のデータで始めてしまわないよう、このまま起動はしません。

Restoring a backup stopped partway, so Tacpendium stopped.
Your data has not been lost. The data from before the restore is kept in "<データの置き場>/snapshots". Tacpendium will not start with empty data.
```

#### 戻した後もなお開けない

```text
更新前のバックアップに戻しましたが、この版ではまだ開けないため、起動を中止しました。
戻す前のデータは消さずに「<データの置き場>/snapshots」フォルダに残しています。

Tacpendium restored a backup, but this version still cannot open it, so it stopped.
The data from before the restore has not been deleted; it is kept in "<データの置き場>/snapshots".
```

#### （全文面の末尾に付く 1 段落。旧「詳細 / Details:」の置き換え）

```text
〈上の本文〉

詳しい記録はログに残しました：
<exe のフォルダ>\logs\tacpendium.log

Details have been written to the log:
<exe のフォルダ>\logs\tacpendium.log
```

---

*以上、M42-02 完了報告。*
