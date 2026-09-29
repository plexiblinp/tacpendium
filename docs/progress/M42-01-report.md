# M42-01 決定材料：安全網の方式（自動バックアップ ／ ロールバック ／ 設定画面の 2 ボタン ／ 前方互換の検査）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M42-01-safety-net-decision-material.md` v1.0.0 |
| 型 | 決定材料サブ（実装差分 0・CHANGE 起票なし） |
| 作成 | 製造担当 Claude Code / 2026-09-23 |
| 位置づけ | 本書が決定材料の本体。完了報告は `docs/progress/M42-01-completion-report.md` |

凡例：「実測」＝本手番で使い捨て領域に作った DB・実行ファイルで観測した値 ／ 「実査」＝HEAD のコード・文書を読んで確かめた事実 ／ 「推測」＝仮定。推し（製造の意見）は必ず「推し」と書く。

---

## §0 前提

### §0.1 baseline

- baseline commit：`7dead848bd4e0c1403801f743cdf383cf2355a30`（`git rev-parse HEAD`）
- 実施日：2026-09-23
- ブランチ：`claude/awesome-knuth-razq35`（浅いクローン。到達可能な最古の commit は `bf8d59d`＝2026-09-12）

### §0.2 §3.3 の実査結果（1〜6）

#### 食い違い（先に書く）

1. **指示書 §3.3-2 のコマンドは本リポジトリでは実行できない。** `3b6ecb8a` は公開リポ `plexiblinp/tacpendium` 側の commit であり（`docs/process/public-release-runbook.md` B-5「公開側 `main`＝`3b6ecb8a9fa4…`「Release v0.1.0-rc.1」」／ D-1「`v0.1.0` → `3b6ecb8a…`＝rc と同一 commit」）、公開リポは本リポから一方向同期した snapshot である（同 B-3）。本リポの履歴には無い。逐語：

   ```
   $ git log --oneline 3b6ecb8a..HEAD -- migrations/
   fatal: bad revision '3b6ecb8a..HEAD'
   EXIT=128
   ```

   代替の事実（本リポ内で言えること）は §0.2-2 に書く。
2. `M41-RESEARCH-01` §3（C-1〜C-5）の記述は HEAD で成立していた。食い違いは見つからなかった（詳細は §0.2-1）。
3. followup の行 `character-down-migrations-orphan-user-combos` は、旧系列のファイル名（`000024.down` ／ `000053.down`）を名指ししている。これらは `M33-02`（2026-09-19）の 9 本への統合で存在しない。新系列での現況は §2 の実測で置き換える。

#### §3.3-1 `M41-RESEARCH-01` §3 が HEAD でも成立しているか

| 項目 | HEAD の事実（実査） | M41 §3 との一致 |
|---|---|---|
| `migration.Run()` の手順 | `internal/infra/migration/migrate.go` `Run()`：`iofs.New(fs, "migrations")` → `os.MkdirAll(親)` → `sql.Open("sqlite", dbPath)`（PRAGMA なし＝foreign_keys OFF）→ `sqlitemig.WithInstance`（upstream の `database/sqlite`＝modernc）→ `migrate.NewWithInstance` → `m.Version()`（ログ用）→ `m.Up()`。`ErrNoChange` のみ nil 扱い、それ以外は `fmt.Errorf("migration: up: %w", err)`。dirty の特別扱いなし | 一致 |
| 本番の呼び出し元 | `cmd/tacpendium/main.go` `run()` の 1 か所（`migration.Run(ctx, dbPath, tacpendium.MigrationsFS)`）。他の呼び出しはテストのみ（`internal/testutil/dbtest/dbtest.go` ／ `internal/infra/migration/*_test.go` 等） | 一致 |
| ロールバック経路 | 本番コード（`_test.go` 除外）で `.Down(` ／ `.Steps(` ／ `.Force(` は 0 件。`.Migrate(` は 1 件あるが `datadir.Migrate(params)`（`main.go`・データディレクトリ移行で golang-migrate とは別物）。起動引数は `cmd/tacpendium/args.go` `parseArgs` がすべて拒否する（フラグ定義 0） | 一致 |
| 設定画面の 2 ボタン | `web/src/features/config/SettingsSectionData.tsx` に `disabled` の `<button>` が 2 つ。`title={t("settings.data.notImplemented")}`（ja「今後実装予定」／ en「Coming soon」）、ラベル `settings.data.backup` ／ `settings.data.restore`。API は無い | 一致 |
| `datadir` の `VACUUM INTO` | `internal/infra/datadir/copy.go`：`checkpointWAL` が `PRAGMA wal_checkpoint(TRUNCATE)` を実行し `busy != 0 \|\| logFrames != checkpointed` なら失敗 → `vacuumInto` が ``VACUUM INTO '<dst>'``（`'` を `''` へエスケープしたリテラル）。1 回きりの移行用 | 一致 |

「無い」の根拠とした走査（本番コード・`_test.go` 除外、`internal/` `cmd/`）：語＝`.Down(` `.Steps(` `.Migrate(` `.Force(` `VACUUM INTO` `backup`（大小無視）`snapshot`（大小無視）。`backup` の命中はログローテーション（`MaxBackups` ／ lumberjack）だけ、`snapshot` は `internal/infra/db/busy.go` のコメント（`SQLITE_BUSY_SNAPSHOT`）だけであり、DB のバックアップ機能は無い。

#### §3.3-2 `v0.1.0` と HEAD の `migrations/` の同一性

- 指示書のコマンドは実行できない（上記）。
- 本リポで言える事実：
  - `migrations/` を最後に変えた commit は `1e7900b`（2026-09-19 15:14:55 +0000「fix(M39-01/migrations): D-187 の不変条件を新系列へ折り込む（132 セル）」）。`git log -- migrations/` の到達範囲内の件数は 5。
  - `v0.1.0` の公開は 2026-09-21（ボード `D-927`）。公開 snapshot は本リポのいずれかの commit から作られたが、「snapshot の元 commit」と明記した記録は本リポの文書に見つからなかった（runbook 129 行は「生成元との対応関係は非公開側の記録だけに保持する」と定める）。
  - 記録済みの公開候補：runbook A-1 の SCANOSS の「固定 SHA `51915cf93349deaa1b4a63122fd64c89b2b6d2da`」（2026-09-21）。ボード `D-925` も「公開候補 `51915cf9`」と記録している。本リポから到達でき、以後 `migrations/` は変わっていない：

    ```
    $ git log --oneline 51915cf9..HEAD -- migrations/
    （出力 0 行）
    EXIT=0
    $ git log -1 --format='%h %ad %s' --date=iso 51915cf9
    51915cf 2026-09-21 12:06:02 +0900 Merge pull request #247 from plexiblinp/claude/dreamy-keller-mn6717
    ```

  - ⇒ 「公開候補 `51915cf9` と HEAD の `migrations/` は同一」は実測で言える。ただし `51915cf9` が SCANOSS の走査対象として固定された commit であることは記録されているが、公開 snapshot（`3b6ecb8a`）の生成元であるとは記録されていない。⇒ 「`v0.1.0` と HEAD が同一」は強い推定であり、確認ではない。
- **確認不能（本環境）。開発者が確かめる手順**：公開リポの clone で次を実行し、下の HEAD の値と全 18 行が一致すれば同一である。

  ```
  git -C <tacpendium の clone> checkout v0.1.0
  cd <tacpendium の clone> && sha256sum migrations/*.sql
  ```

  HEAD（`7dead84`）の値（`sha256sum migrations/*.sql`、18 行）：

  ```
  a832a3715482c7b1a4403331df1f77c5ebb0d34888842d13d4d3dd054ad609ec  migrations/000001_init_schema.down.sql
  0071d831ed47fbfba72bc3435e3ec6c6df927f1e8011ee2a4093f18470add83e  migrations/000001_init_schema.up.sql
  561b31dcf530703001ef125d66e427c4d7c968fd986316fa91a93353c8bfb819  migrations/000002_seed_games.down.sql
  89e6c554d367d4ddd116a8dd7f2a27b0d92d8aa3687c7f6b0e6f2b48e1f74ff3  migrations/000002_seed_games.up.sql
  719fb75bd80597bd5aeae941d23e7062b10cd2d5b275eaaaaa30eba5fbfd4eb0  migrations/000003_data_seed_characters.down.sql
  1f7c62797d288c704c28e0c850503969d8b96a58f3370bc2aee568dbcb0aa3a1  migrations/000003_data_seed_characters.up.sql
  20618b8e363e8c987310f25f82468787f477d2d61af01e9dee59bfc0094f59f1  migrations/000004_data_seed_moves.down.sql
  a8080e5878addde42a5c556730711a059fd2f3baedc1c652fbe924a6f9bfcf53  migrations/000004_data_seed_moves.up.sql
  b0c62350ec482bd7c175b0595fe68e7cd23afd6cd4e78a9530464299208141f6  migrations/000005_data_seed_move_commands.down.sql
  69d64c9d31e3acc129676a9bf0898e36286eca1c577a97d95296600e7f7a439e  migrations/000005_data_seed_move_commands.up.sql
  acd5a09d3370be2d0a156dccc0783f024e98b449d197965a68e4e574ed4d48de  migrations/000006_data_seed_move_derivations.down.sql
  90adf50a8290b7bcd2c743ab4dd6ebbc4a2e71f8030b974cb701b95cdb29bae1  migrations/000006_data_seed_move_derivations.up.sql
  2df7615932f1aca87634fc56f6b91a4827673bc4e5ce3df2d5acbcaac4cfebe6  migrations/000007_seed_presets.down.sql
  1e500ab56f40ee4e74c502c91d113fdb75587ae94d1384b0143336197c61628c  migrations/000007_seed_presets.up.sql
  5fca3b2a64d935ef3c6fd397e327ef23c35d5300098ca9acae9136de841018df  migrations/000008_data_seed_preset_aliases.down.sql
  e93624464b2cb14ce630cd869734924f9e4d3338aca15b2414a520e0b4e9a64d  migrations/000008_data_seed_preset_aliases.up.sql
  9eef57217a4993eab2f705b9745af6bc1e9b6f875221bee715b8f7b013c0d9bc  migrations/000009_seed_initial_users_tags.down.sql
  9cc7b97e98865847aaec739105b502d48f9241a09b9566d571c28517b9578f1e  migrations/000009_seed_initial_users_tags.up.sql
  ```

  ※ リリース成果物は `migrations/` を `embed_migrations.go` の `//go:embed migrations/*.sql` で埋め込むため、ソースの一致がそのままバイナリのマイグレの一致になる。

#### §3.3-3 「未適用のマイグレがあるか」を知る手段

- 使える（新規依存なし・既存の `golang-migrate/migrate/v4 v4.19.1` のみ）。
  - DB 側の版：`m.Version()`（`Run()` が既にログ用に呼んでいる）。
  - 埋め込みソースの最大版：`iofs` ソースの `First()` → `Next(v)` を `os.ErrNotExist` まで辿る。
- 実測（§A の `bench maxver`）：

  ```
  $ bench maxver c100.db
  source_max=9 db_version=9 dirty=false version_err=<nil> pending=false
  $ cp c100.db v8.db && bench down v8.db 1 && bench maxver v8.db
  after_down version=8 dirty=false
  source_max=9 db_version=8 dirty=false version_err=<nil> pending=true
  $ bench maxver newer.db
  source_max=9 db_version=10 dirty=false version_err=<nil> pending=false
  ```

  ⇒ 「DB の版 < ソースの最大版」で未適用あり、「DB の版 > ソースの最大版」で DB が実行ファイルより新しい（§2 の状態）を、どちらも `m.Up()` の前に判別できる。新規 DB（ファイルが無い）では `m.Version()` がエラーを返す（実測 `$ bench maxver fresh.db` → `source_max=9 db_version=0 dirty=false version_err=no migration pending=false`。`no migration` は golang-migrate の `ErrNilVersion` の文面）。⇒ 「新規 DB では取らない」も同じ呼び出しで判別できる。

#### §3.3-4 modernc.org/sqlite で使えるバックアップ手段（HEAD の依存 v1.58.0 のみ）

| 手段 | HEAD での入手 | 備考 |
|---|---|---|
| `VACUUM INTO '<path>'` | SQL 文のみ。依存追加なし | 既に `datadir/copy.go` で使用。バインド変数不可のためリテラル（エスケープ要）。journal_mode は写らない |
| チェックポイント後のファイル複製 | `PRAGMA wal_checkpoint(TRUNCATE)` ＋ `os`/`io` のコピー | チェックポイントが完了しない（`busy != 0`）と成立しない。`datadir/copy.go` と同じ判定が使える |
| オンラインバックアップ API | `modernc.org/sqlite` v1.58.0 の `backup.go`：`type Backup`（`Step(n int32) (bool, error)` ／ `Finish() error` ／ `Commit()` 等）と、`conn.go` に定義された非公開型 `conn` のメソッド `NewBackup(dstUri string) (*Backup, error)` ／ `NewRestore(srcUri string) (*Backup, error)` | `conn` が非公開のため `(*sql.Conn).Raw(func(dc any) error { dc.(interface{ NewBackup(string) (*sqlite.Backup, error) }) … })` でのみ届く。本リポでの使用は 0 件。実測で動作を確認した（§1） |

#### §3.3-5 LAN 共有モードがバックアップと復元に与える制約（実査）

- モード：`config.toml` の `[server] mode`（`"local"` 既定 ／ `"lan"`）。`internal/config/config.go`。`lan` のとき待ち受けは `0.0.0.0`（`cmd/tacpendium/main.go`）。モード変更は再起動が要る（`internal/service/config/service.go`）。
- DB 接続：稼働中のサーバは `main.go` の `dbinfra.Open(dbPath)` が返す **1 つの `*sql.DB` プール**を全リポジトリ・サービスで共有する（接続数上限なし・WAL・foreign_keys ON・`_txlock=immediate`）。LAN の全クライアントの要求はこの 1 プールを通る。
- 利用者の区別：ログインは共有パスワード 1 つ（ハッシュは `config.toml` `[security]`、DB ではない）。セッションは `internal/service/auth/service.go` の `sessions map[string]struct{}`（メモリのみ・再起動で消える）。「どの利用者か」は要求ヘッダ `X-User-Id`（`internal/api/middleware/user.go`）であり、DB の `users` 行を指す。
- 二重起動：`cmd/tacpendium/instance.go` に定義された `detectRunningInstance`（呼び出しは `main.go` `run()`）が同じポートの Tacpendium 応答を検出すると、後から起動したプロセスは何にも触らず既存の窓を開いて退く（M34-02）。⇒ 同一 PC で同じ DB を 2 プロセスが開く経路は、ポートが同じ限り塞がれている。
- ⇒ 事実として言えること：
  - **バックアップ**（読み取り）は、稼働中のプールの接続 1 本で行える。`VACUUM INTO` とオンラインバックアップは読み取りトランザクションで、LAN の他クライアントの書き込みを止めない（WAL）。チェックポイント＋複製は `wal_checkpoint(TRUNCATE)` が他接続の読み取り中は `busy` を返しうる。
  - **リストア**（DB ファイルの差し替え）は、共有プール 1 つに対して行うため、**LAN の全クライアントに同時に効く**。稼働中にファイルを差し替えると、開いている接続は旧ファイル（または旧 `-wal`/`-shm`）を掴んだままになる。Windows では開いているファイルの置換自体が通常失敗する。⇒ 稼働中の差し替えは成立しないか危険であり、「停止 → 差し替え → 起動」の形になる（本項は実査と SQLite の一般的な挙動による。稼働中差し替えの再現は取っていない）。
  - リストアで影響を受けない：セッション（メモリ）・`config.toml`（DB 外）。影響を受ける：`X-User-Id` が指す `users` 行（リストア先に同じ id が無いと別人・不在になる）。

#### §3.3-6 `DES-002` §6.3 の「破壊的操作」のうち HEAD に実在するもの（実査）

`DES-002` §6.3 が挙げる語は「全削除・インポート・マイグレーション等」。HEAD の `internal/api/*/routes.go` と `internal/service/` の実査：

| DES-002 の語 | HEAD に在るか | 実体 |
|---|---|---|
| 全削除 | 無い | 一括削除・全削除・リセット・ゴミ箱を空にする API は 0 件（走査語 `DeleteAll` `bulk` `purge` `reset` `empty`、`internal/api` `internal/service`） |
| インポート | 在る（追加のみ） | `POST /import/csv/preview` ／ `POST /import/csv`（`internal/api/comboio` `Handler.Commit` → `internal/service/comboio` `Commit`）。重複時の動作は `skip`（既定）／ `setups_only` だけで、既存行の上書き・置換は無い |
| マイグレーション | 在る | 起動時の `migration.Run()` |
| （単票の不可逆操作） | 在る | `DELETE /combos/:id/permanent`（`combo.Handler.PermanentDelete`）／ `DELETE /setups/:id/permanent` ／ `DELETE /presets/:id`（別名・キャッシュも消す）／ `DELETE /tags/:id` 等。いずれも 1 件単位 |

### §0.3 計測の環境と母数

- 環境：Linux 6.18（x86_64）・Intel Xeon @ 2.10GHz × 4 CPU・メモリ 16GB・ext4・go1.26.8。依存は本リポの `go.mod` と同版（`modernc.org/sqlite v1.58.0` ／ `modernc.org/libc v1.75.7` ／ `golang-migrate/migrate/v4 v4.19.1`）に合わせた独立 module（リポジトリ外の scratchpad、コミットしない。全ソースは §A）。
- 開発者の実 DB は開いていない。全 DB は HEAD の `migrations/` から新規に作った使い捨てのもの。実バイナリの起動は `HOME` ／ `XDG_DATA_HOME` ／ `TACPENDIUM_DB_PATH` をすべて scratchpad へ向けた。
- 母数（推測：利用者の手元の典型規模を 100〜1,000 件、上限側を 10,000 件と仮定した。`DES-002` §6.3 の想定規模は「コンボ1000件・セットプレイ3000件上限」）：

| DB | 作り方 | 利用者の行 |
|---|---|---|
| `c0.db` | HEAD の 9 本を `Run()` と同じ経路で `Up` | 0（seed のみ：characters 31 ／ moves 3,057 ／ users 1 ／ tags 3 ／ presets 3） |
| `c100.db` | 同上 ＋ `addCombos(100)` | combos 100 ／ combo_steps 800 ／ combo_tags 100 |
| `c1000.db` | 同上 ＋ `addCombos(1000)` | combos 1,000 ／ combo_steps 8,000 ／ combo_tags 1,000 |
| `c10000.db` | 同上 ＋ `addCombos(10000)` | combos 10,000 ／ combo_steps 80,000 ／ combo_tags 10,000 |

`addCombos` は 1 件あたり combos 1 行（character_id=1、memo 約 40 字、recipe_cache 約 90 字の JSON）＋ combo_steps 8 行 ＋ combo_tags 1 行を、アプリと同じ DSN（WAL・foreign_keys ON）で 1 トランザクションに入れる（§A）。セットプレイ（setups）は足していない。

---

## §1 論点 1：マイグレ前の自動バックアップ

### §1.1 計測値（実測・Linux）

コマンド（逐語）：

```
$ for n in 0 100 1000 10000; do bench build db/c$n.db $n; done
$ for n in 0 100 1000 10000; do bench bench db/c$n.db 5; done > bench.txt 2>&1; echo "EXIT=$?"
EXIT=0
```

出力（逐語。各手段 5 回、各回の複製に `PRAGMA integrity_check`＝ok と combos 件数一致を確かめた）：

```
source=c0.db main_bytes=1515520 wal_bytes=-1
  vacuum_into copy_combos=0 integrity=ok
  vacuum_into      runs_ms=[17.8 13.4 14.1 12.9 17.4] median_ms=14.1 out_bytes=1421312
  checkpoint_copy copy_combos=0 integrity=ok
  checkpoint_copy  runs_ms=[4.9 3.7 7.4 3.2 2.8] median_ms=3.7 out_bytes=1515520
  online_backup copy_combos=0 integrity=ok
  online_backup    runs_ms=[6.0 5.5 6.9 5.2 5.8] median_ms=5.8 out_bytes=1515520
source=c100.db main_bytes=1617920 wal_bytes=0
  vacuum_into copy_combos=100 integrity=ok
  vacuum_into      runs_ms=[18.8 14.4 14.9 12.1 13.2] median_ms=14.4 out_bytes=1523712
  checkpoint_copy copy_combos=100 integrity=ok
  checkpoint_copy  runs_ms=[4.0 2.5 2.6 3.2 2.8] median_ms=2.8 out_bytes=1617920
  online_backup copy_combos=100 integrity=ok
  online_backup    runs_ms=[6.2 5.4 6.1 6.0 5.6] median_ms=6.0 out_bytes=1617920
source=c1000.db main_bytes=2576384 wal_bytes=0
  vacuum_into copy_combos=1000 integrity=ok
  vacuum_into      runs_ms=[26.1 24.4 20.7 20.6 21.7] median_ms=21.7 out_bytes=2453504
  checkpoint_copy copy_combos=1000 integrity=ok
  checkpoint_copy  runs_ms=[4.9 4.3 4.0 4.0 4.8] median_ms=4.3 out_bytes=2576384
  online_backup copy_combos=1000 integrity=ok
  online_backup    runs_ms=[12.0 10.3 9.7 10.6 12.0] median_ms=10.6 out_bytes=2576384
source=c10000.db main_bytes=12308480 wal_bytes=0
  vacuum_into copy_combos=10000 integrity=ok
  vacuum_into      runs_ms=[81.3 91.7 92.6 81.0 81.2] median_ms=81.3 out_bytes=11808768
  checkpoint_copy copy_combos=10000 integrity=ok
  checkpoint_copy  runs_ms=[18.1 17.3 17.0 16.7 17.6] median_ms=17.3 out_bytes=12308480
  online_backup copy_combos=10000 integrity=ok
  online_backup    runs_ms=[38.9 35.5 33.3 32.5 32.4] median_ms=33.3 out_bytes=12308480
```

（`median_ms` の行 12 本＝4 段階 × 3 手段。`grep -c median_ms bench.txt` → `12`）

整理（中央値 ms ／ 出力サイズ bytes）：

| DB（元サイズ） | VACUUM INTO | チェックポイント＋複製 | オンラインバックアップ API |
|---|---|---|---|
| c0（1,515,520） | 14.1 ／ 1,421,312 | 3.7 ／ 1,515,520 | 5.8 ／ 1,515,520 |
| c100（1,617,920） | 14.4 ／ 1,523,712 | 2.8 ／ 1,617,920 | 6.0 ／ 1,617,920 |
| c1000（2,576,384） | 21.7 ／ 2,453,504 | 4.3 ／ 2,576,384 | 10.6 ／ 2,576,384 |
| c10000（12,308,480） | 81.3 ／ 11,808,768 | 17.3 ／ 12,308,480 | 33.3 ／ 12,308,480 |

- 計測時の WAL は空（`wal_bytes=0`、c0 は WAL ファイル無し＝`-1`）。起動直後のマイグレ前は、前回終了時に WAL がチェックポイントされている状態が通常であり、この条件に近い（推測）。
- 参考（中央値ではない・1 回ずつ）：新規 DB への 9 本の `Up` は 107.8〜194.4 ms（`build.txt`）。
- **Windows：確認不能**（本環境に Windows 実機が無い）。開発者が測る手順：
  1. §A の `go.mod` と `main.go` を任意の空フォルダ（リポジトリの外）に置き、`repoMigrations` 定数をローカルの `tacpendium\migrations` の絶対パスへ書き換える。
  2. `go mod tidy` → `go get modernc.org/libc@v1.75.7` → `go mod tidy` → `go build -o bench.exe .`（`go mod tidy` だけだと `modernc.org/libc` は v1.75.6 が選ばれ、本リポの v1.75.7 と揃わない。本環境で実際にそうなった。§A の `go.mod` と同じ require になったことを確かめてから測る）
  3. 空の作業フォルダで `bench.exe build c0.db 0` ／ `bench.exe build c100.db 100` ／ `bench.exe build c1000.db 1000` ／ `bench.exe build c10000.db 10000`
  4. `bench.exe bench c0.db 5` を 4 段階ぶん実行し、出力を貼る。
  ※ 実 DB（`%APPDATA%\tacpendium\tacpendium.db`）は使わない。本プログラムは引数で渡したファイルだけを開く。Windows Defender のリアルタイム保護は新規ファイルの書き込みに時間を足しうるため、その有無も併記するとよい。

### §1.2 4.1-1 いつ取るか

| 選択肢 | 何をするか | 触る面（ファイル ＋ 関数） | 利用者から見た振る舞い | 失敗したとき | 計測値 | 製造の推し |
|---|---|---|---|---|---|---|
| (a) 起動のたびに毎回 | `migration.Run()` の前に毎回スナップショット | `cmd/tacpendium/main.go` `run()`（`applog.Init` と `migration.Run` の間）＋ 新関数 | 起動ごとに 3〜81 ms（Linux・§1.1）の遅延。世代は起動回数で回る | §1.5 の方針に従う | §1.1 | — |
| (b) 未適用のマイグレがあるときだけ | `m.Version()` と `iofs` の最大版を比べ、`DB の版 < 最大版` のときだけ取る | `internal/infra/migration/migrate.go`（`Run()` 内、`m.Up()` の直前）または `Run()` を 2 段に分ける | 更新して初めての起動だけ遅延。普段の起動は不変 | 同上 | §0.2-3 の実測で判別可能 | **推し**：(b)。根拠＝§0.2-3 で新規依存なしに判別できることを実測した。(a) だと 10 世代が普段の起動で押し流され、更新前の世代が 10 回起動すると消える（世代数 10 の場合） |
| (c) (b) ＋ 新規 DB では取らない | (b) のうち `ErrNilVersion`（新規）は除外 | 同上 | 初回起動で空の世代を作らない | 同上 | — | (b) の細目として採るのがよい（推し） |

### §1.3 4.1-2 どう取るか

| 選択肢 | 何をするか | 触る面 | 利用者から見た振る舞い | 失敗したとき | 計測値（c1000 ／ c10000） | 製造の推し |
|---|---|---|---|---|---|---|
| VACUUM INTO | `VACUUM INTO '<snapshots/…db>'` | 新関数（`internal/infra/` 配下）。`datadir/copy.go` `vacuumInto` と同形 | 出力は元より約 4〜6% 小さい（断片化解消） | 出力先に同名ファイルがあると失敗（SQLite の仕様）。容量不足で失敗 | 21.7 ms ／ 81.3 ms | **推し**：VACUUM INTO。根拠＝`DES-002` §6.3 の第一選択であり、`datadir/copy.go` に同じ使い方の前例がある。c10000 でも 81 ms で、起動時 1 回なら体感上の差は小さい（推測）。複製が整合していることを全 20 回の `integrity_check` で確かめた |
| チェックポイント＋ファイル複製 | `wal_checkpoint(TRUNCATE)` 後に本体ファイルを複製 | 同上 | 最速 | 他接続が読み取り中だとチェックポイントが `busy` で不成立（マイグレ前は他接続が無いので通常は成立） | 4.3 ms ／ 17.3 ms | — |
| オンラインバックアップ API | `sql.Conn.Raw` 経由で `NewBackup` → `Step(-1)` → `Finish` | 同上。非公開型へのインターフェース断言を要する | 中間 | modernc の非公開 API 形に依存（版上げで形が変わる余地） | 10.6 ms ／ 33.3 ms | — |

### §1.4 4.1-3 どこへ置き、何世代残すか

- データディレクトリ：`internal/infra/db/db.go` `ResolveDBPath` → 既定は `defaultDBPath("tacpendium", "tacpendium.db")`：Windows `%APPDATA%\tacpendium\tacpendium.db` ／ macOS `~/Library/Application Support/tacpendium/tacpendium.db` ／ Linux `$XDG_DATA_HOME/tacpendium/`（無ければ `~/.local/share/tacpendium/`）。`config.toml` の `database.path` または環境変数 `TACPENDIUM_DB_PATH` で変わる。⇒ スナップショットの置き場は「DB と同じディレクトリの `snapshots/`」（`filepath.Dir(dbPath)` 基準）とするのが、`database.path` を変えた利用者にも追随する形である（`internal/config/basedir.go` の `AppBaseDir()` は実行ファイルの場所であり、DB の場所ではない）。
- 10 世代の総量（計測値 × 10。MB＝10^6 bytes）：

| DB | VACUUM INTO × 10 | 複製 ／ オンライン × 10 |
|---|---|---|
| c0 | 14,213,120 bytes（14.2 MB） | 15,155,200 bytes（15.2 MB） |
| c100 | 15,237,120 bytes（15.2 MB） | 16,179,200 bytes（16.2 MB） |
| c1000 | 24,535,040 bytes（24.5 MB） | 25,763,840 bytes（25.8 MB） |
| c10000 | 118,087,680 bytes（118.1 MB） | 123,084,800 bytes（123.1 MB） |

- 事実：seed だけで約 1.4〜1.5 MB あり（moves 3,057 行等）、利用者の行が少ないうちは総量の大半が seed の複製である。

| 選択肢 | 何をするか | 触る面 | 利用者から見た振る舞い | 失敗したとき | 計測値 | 製造の推し |
|---|---|---|---|---|---|---|
| `snapshots/`・10 世代（`DES-002` §6.3 どおり） | 日時付きファイル名、11 本目で最古を削除 | 新関数 ＋ 世代の整理 | 典型規模（〜1,000 件）で 25 MB 前後 | 世代削除の失敗は警告で足りる（推測） | 上表 | — |
| `snapshots/`・3 世代 | 同上 | 同上 | 〜1,000 件で 7.4 MB 前後（c1000 × 3＝7,360,512 bytes） | 同上 | 上表の 3/10 | **推し**：(b)「未適用があるときだけ」と組むなら 3 世代でも「直近 3 回の更新」まで遡れる。根拠＝(b) では世代は更新の回数でしか回らない。ただし世代数は好みが決め手のため開発者の判断（§5 問 3） |

### §1.5 4.1-4 失敗したらどうするか

今の起動時エラーの経路（実査）：`main()` → `run()` がエラー → `reportFatal(err)`（`cmd/tacpendium/notify.go`）→ stderr に `fatal: <err>`、ログへ `slog.Error("Tacpendium を起動できませんでした", …)`、`alert(title, fatalMessage(…))`（Windows は `MessageBoxW`、他 OS は stderr）→ `os.Exit(1)`。本文は `err.Error()` ＋ `(参考) 設定ファイル: <path>`。

| 選択肢 | 何をするか | 触る面 | 利用者から見た振る舞い | 失敗したとき | 計測値 | 製造の推し |
|---|---|---|---|---|---|---|
| (a) マイグレを止めて起動しない | バックアップ失敗を `run()` のエラーとして返す | `main.go` `run()`、`notify.go`（文面） | ダイアログが出て起動しない。容量不足等を解消するまで使えない | 利用者が自力で直せる文面が要る | — | **推し**：(a)。根拠＝`combmgr-update-strategy.html` §07「データの完全消失は絶対に防ぐ」、§16「ユーザーデータは何があっても守る」。取れないまま進めると、マイグレ失敗時に戻る先が無い |
| (b) 警告して続ける | ログ（＋ 起動後の画面通知）だけ出して `Up` する | `main.go`、画面通知を出すなら API ＋ フロント | 普段どおり起動する | マイグレも失敗すると戻る先が無い | — | — |
| (c) 利用者に選ばせる | ダイアログで「続行（バックアップなしでマイグレ）／中止」 | Yes/No のダイアログは既に在る：`internal/desktop/desktop_windows.go` `Confirm`（`messageBox(…, mbYesNo\|mbIconQuestion) == idYes`）。現在の呼び出し元はトレイの「終了」（`cmd/tacpendium/main.go` の `buildTrayMenu` に `Confirm: desktop.Confirm`）。起動エラーの `notify.go` `alert` は OK のみ。非 Windows 版 `internal/desktop/desktop_other.go` `Confirm` は常に `false`（＝中止）を返す | Windows では選べる。macOS/Linux では常に「中止」＝(a) と同じ | 利用者が「続行」を選んだ後にマイグレも失敗すると戻る先が無い（(b) と同じ） | — | — |

### §1.6 4.1-5 マイグレ以外の破壊的操作にも掛けるか

§0.2-6 のとおり、HEAD に「全削除」は無く、インポートは追加のみ（上書きなし）。

| 選択肢 | 何をするか | 触る面 | 利用者から見た振る舞い | 失敗したとき | 計測値 | 製造の推し |
|---|---|---|---|---|---|---|
| マイグレだけ | — | — | — | — | — | **推し**：マイグレだけ。根拠＝HEAD に `DES-002` §6.3 の言う「全削除」「上書きインポート」が実在しない。単票の完全削除はゴミ箱を経由する 2 段階（combos・setups） |
| CSV インポートの前にも取る | `service/comboio.Commit` の前でスナップショット | `internal/service/comboio`、稼働中のプールから取る関数（VACUUM INTO は稼働中でも可） | インポートのたびに数十 ms | インポートを止めるか続けるか | — | — |
| 稼働中の任意時点（手動バックアップと共用） | §3 の「バックアップ」ボタンと同じ関数 | §3 参照 | §3 参照 | — | — | — |

---

## §2 論点 2：ロールバック

### §2.1 4.2-1 今、利用者が古い exe へ戻すと何が起きるか（再現）

状態の作り方：`c100.db` を複製し、`schema_migrations.version` を 10 に書き換えて「実行ファイル（最大版 9）より新しい DB」を作った（実行ファイルを 2 つ作れないため、DB 側を進めて同じ状態を作った）。

(1) `Run()` と同じ経路（§A の `bench up`）：

```
$ cp c100.db newer.db && bench setver newer.db 10 && bench up newer.db
fatal: migration: migration: up: no migration found for version 10: read down for version 10 migrations: file does not exist
errors.Is(err, os.ErrNotExist)=true
EXIT=1
```

(2) HEAD の実バイナリ（`go build -o <scratch>/bin/tacpendium ./cmd/tacpendium`、Linux）：

```
$ cd <scratch>/bin && HOME=<scratch>/home XDG_DATA_HOME=<scratch>/home TACPENDIUM_DB_PATH=<scratch>/bin/newer2.db timeout 20 ./tacpendium
fatal: migration: migration: up: no migration found for version 10: read down for version 10 migrations: file does not exist
[Tacpendium を起動できませんでした] migration: migration: up: no migration found for version 10: read down for version 10 migrations: file does not exist

(参考) 設定ファイル: <scratch>/bin/config.toml
EXIT=1
```

- 2 行目以降は `alert` の非 Windows 版（stderr）の出力。Windows では同じ本文が `MessageBoxW` で出る（`notify.go` の実査。Windows の実表示は確認不能）。
- DB は変更されない：実行後の `schema_migrations` は `[(10, 0)]`（版 10・dirty 0）のまま。
- 起動は `migration.Run()` の段で止まり、サーバは上がらない。
- 付随の事実：`TACPENDIUM_DB_PATH` を「データディレクトリ・実行ファイルのフォルダ・カレントディレクトリ」以外に向けると、`config` の検証で起動しない（1 回目の試行で `invalid database.path … 絶対パスはアプリのデータディレクトリ、アプリ本体の在るフォルダ、または起動時のカレントディレクトリ配下のみ指定できます` を観測した）。

(3) 関連：マイグレが途中で失敗して dirty になった DB（`schema_migrations.dirty=1` に書き換えて再現）：

```
$ cp c100.db dirty.db; (schema_migrations.dirty=1 に書き換え); bench up dirty.db
fatal: migration: migration: up: Dirty database version 9. Fix and force version.
errors.Is(err, os.ErrNotExist)=false
EXIT=1
```

本番コードに `Force` の呼び出しは無く（§0.2-1）、dirty からの回復経路はアプリに無い。

### §2.2 4.2-2 (iv) down マイグレで戻すと利用者の行はどうなるか（新系列で実測）

down の中身（実査、すべて WHERE なし）：`000009`＝`DELETE FROM tags; DELETE FROM users;` ／ `000008`＝`DELETE FROM preset_aliases;` ／ `000007`＝`DELETE FROM presets;` ／ `000006`＝`DELETE FROM move_derivations;` ／ `000005`＝`DELETE FROM move_commands;` ／ `000004`＝`UPDATE moves SET original_move_id = NULL; DELETE FROM moves;` ／ `000003`＝`DELETE FROM characters;`。`combos.character_id` ／ `combo_steps.move_id` 等は `ON DELETE` 句なしの参照であり、マイグレの接続は foreign_keys OFF のため、削除は止まらず連鎖もしない。

実測 1（seed のみ ＋ combos 100）：

```
$ cp c100.db dn.db && bench counts dn.db before && bench down dn.db 7 && bench counts dn.db after_down_to_v2
[before] combos=100 combo_steps=800 combo_tags=100 characters=31 moves=3057 users=1 tags=3 presets=3 orphan_combos_character=0 orphan_steps_move=0 orphan_combo_tags=0
after_down version=2 dirty=false
[after_down_to_v2] combos=100 combo_steps=800 combo_tags=100 characters=0 moves=0 users=0 tags=0 presets=0 orphan_combos_character=100 orphan_steps_move=800 orphan_combo_tags=100
$ bench up dn.db && bench counts dn.db after_reup
up ok
[after_reup] combos=100 combo_steps=800 combo_tags=100 characters=31 moves=3057 users=1 tags=3 presets=3 orphan_combos_character=0 orphan_steps_move=0 orphan_combo_tags=0
```

実測 2（利用者が作った users 1 行・tags 1 行・presets 1 行・combo_tags 100 行を足した DB。§A の `usr.py`）：

```
$ cp c100.db dn2.db; usr.py dn2.db add  (利用者行: users 1 / tag 1 / preset 1 / combo_tags 100 を追加)
[add] users=2 user_tags(id>3)=1 user_presets(is_builtin=0)=1 combo_tags=200 combo_tags_dangling=0 combos=100
$ bench down dn2.db 7 && usr.py dn2.db after_down_to_v2
after_down version=2 dirty=false
[after_down_to_v2] users=0 user_tags(id>3)=0 user_presets(is_builtin=0)=0 combo_tags=200 combo_tags_dangling=200 combos=100
$ bench up dn2.db && usr.py dn2.db after_reup
up ok
[after_reup] users=1 user_tags(id>3)=0 user_presets(is_builtin=0)=0 combo_tags=200 combo_tags_dangling=100 combos=100
```

⇒ 事実：
- down の途中（v2）で combos・combo_steps は残るが、参照先（characters・moves）が 0 行になり全件が孤立する。
- 利用者が作った users・tags・presets は down で削除され、up し直しても戻らない（seed の分だけが戻る）。利用者のタグを指す combo_tags 100 行は、up 後も参照先の無い行として残る。
- combos の character_id・move_id は、up し直した後に孤立 0 件へ戻った（seed が同じ id で入り直すため。今回の 9 本での観測）。
- ⇒ 利用者の行を失うため、down マイグレは利用者向けのロールバック手段として使えない。

### §2.3 4.2-2 ／ 4.2-3 選択肢の表

| 選択肢 | 何をするか | 触る面（ファイル ＋ 関数） | 利用者から見た振る舞い（手順の段数） | 失敗したとき | 計測値 | 製造の推し |
|---|---|---|---|---|---|---|
| (i) 手順書だけ | 「アプリを終了 → 旧 exe に戻す → `snapshots/` の DB を `tacpendium.db` として置く（`-wal` ／ `-shm` を消す）→ 起動」を説明書へ | `docs/usermanual/dist-readme.txt`（「データの保存場所と注意事項」節）・`tacpendium-readme.html` | 5 段（終了・exe を戻す・DB を置く・付随ファイルを消す・起動）。常駐（タスクトレイ）からの終了を含む | 手順を誤ると §2.1 の生エラー、または WAL 不整合 | — | — |
| (ii) 起動時の案内 | `m.Up()` の前に「DB の版 > ソースの最大版」を判定し（§0.2-3）、生エラーの代わりに「この DB は新しい版で使われています。前の版に戻すには…（スナップショットの在処）」を表示 | `internal/infra/migration/migrate.go` `Run()`（判定と型付きエラー）、`cmd/tacpendium/notify.go`（文面）、`main.go` | 手順自体は (i) と同じ 5 段だが、どこで何をするかが画面に出る | 判定の漏れは今と同じ生エラーへ落ちる | §2.1 の再現状態で判別可能（`maxver` の `db_version=10` `source_max=9`） | **推し**：(i) ＋ (ii)。根拠＝§2.2 のとおり (iv) は利用者の行を失う。(ii) は `db-schema-newer-than-binary-raw-error` の解消そのものであり、判定手段が新規依存なしに在る（§0.2-3） |
| (iii) アプリ内の復元 | 設定画面等でスナップショットを選び、差し替えて再起動 | 新 API ＋ 画面 ＋ 差し替え処理（停止 → 置換 → 起動の仕組み）。§3 のリストアと同じ面 | 押して待つだけ。ただし「新しい版の DB」では旧 exe が起動しない（§2.1）ため、旧 exe 側から復元画面に到達できない。新しい exe 側で「前の版のスナップショットへ戻す → 旧 exe に替える」の順になる | LAN の全クライアントに同時に効く（§0.2-5） | — | — |
| (iv) down マイグレ | 起動引数等で `m.Steps(-n)` を実行 | `cmd/tacpendium/args.go`（今は引数を全拒否）、`migrate.go` | — | §2.2 のとおり利用者の users・tags・presets を失い、combo_tags に孤立行が残る | §2.2 | 採らない（推し） |
| (v) 【追加】dirty からの回復の案内 | dirty 検出時に「スナップショットから戻す」を案内（`Force` は使わない） | `migrate.go`（`ErrDirty` の判別）、`notify.go` | §2.1 (3) の生エラーの代わりに案内 | — | §2.1 (3) | (ii) と同じ面で済むため同じ実装サブに含める（推し） |

---

## §3 論点 3：設定画面の 2 ボタン

### §3.1 4.3-1 ／ 4.3-2 選択肢

| 選択肢 | 何をするか | 触る面（ファイル ＋ 関数） | 利用者から見た振る舞い | 失敗したとき | 計測値 | 製造の推し |
|---|---|---|---|---|---|---|
| (a) 両方を有効化 | バックアップ＝稼働中のプールから `VACUUM INTO`。リストア＝アップロードまたは `snapshots/` から選択 → 停止・差し替え・再起動 | 新 API（`internal/api/` ＋ `internal/service/`）、`SettingsSectionData.tsx`、i18n、`DES-006` VAL-B01〜B03 の実装 | バックアップは一瞬（c1000 で 22 ms）。リストアは再起動を伴う | リストアは LAN の全員に効く（§0.2-5）。スキーマ版の違う DB の持ち込み（VAL-B02）。Windows では稼働中のファイル置換が通常失敗する | §1.1 | — |
| (b) バックアップだけ有効化、リストアは外す | バックアップ＝(a) と同じ。リストアは §2 (i) の手順書へ寄せる | 新 API（バックアップのみ）、`SettingsSectionData.tsx`、i18n、テスト | 押すと `snapshots/`（またはダウンロード）へ保存。戻すときは手順書 | バックアップの失敗は画面にエラー表示で足りる（推測） | §1.1 | **推し**：(b)。根拠＝バックアップは読み取りのみで稼働中に安全に取れる（§0.2-5・§1.1）。リストアは停止・差し替え・再起動の仕組みと LAN の全員への影響が伴い（§0.2-5）、§2 のロールバックと同じ面になる |
| (c) 両方を外す | 2 ボタンと関連キーを削除 | §3.2 の追随面 | 画面から消える。バックアップは手順書（`dist-readme.txt` 187 行「ファイルをコピー」）のみ | — | — | — |
| (d) 【追加】バックアップの形をダウンロードにする | ブラウザへ `.db` をダウンロード | API は `Content-Disposition` 付きの応答 | LAN の他 PC からも手元に取れる | 容量（c10000 で 11.8 MB）の転送 | §1.1 | (b) の細目。保存先（データディレクトリ vs ダウンロード）は §5 問 5 |

有効化する場合の形（4.3-2、事実）：
- バックアップ：稼働中の共有プール（§0.2-5）から `VACUUM INTO` またはオンラインバックアップで取れる。他クライアントの書き込みを止めない。
- リストア：実行中の DB の差し替えには再起動が要る（開いている接続が旧ファイルを掴み続けるため・Windows では置換自体が通常失敗）。アプリは常駐（M34）であり、再起動の経路を新たに作る必要がある。`DES-006` VAL-B01〜B03（SQLite 形式か・スキーマ版の互換・実行前の自動スナップショット）を満たす実装がコード上に 0 件（探した場所と語：`grep -rln "VAL-B0" internal cmd web/src` → 0 件。加えて §0.2-1 の走査語 `backup` ／ `snapshot` ／ `VACUUM INTO` で DB の復元・取込の実装が無いことを確認）。

### §3.2 4.3-3 外す場合に追随するもの（実査・件数）

コマンド（逐語）と件数：

```
$ grep -rn -E "settings\.data\.(backup|restore|notImplemented)" web/src web/e2e
web/src/features/config/SettingsSectionData.tsx:94:            title={t("settings.data.notImplemented")}
web/src/features/config/SettingsSectionData.tsx:97:            {t("settings.data.backup")}
web/src/features/config/SettingsSectionData.tsx:102:            title={t("settings.data.notImplemented")}
web/src/features/config/SettingsSectionData.tsx:105:            {t("settings.data.restore")}
$ grep -n -E "\"(backup|restore|notImplemented)\":" web/src/locales/ja.json web/src/locales/en.json
web/src/locales/ja.json:672:      "backup": "バックアップ",
web/src/locales/ja.json:673:      "restore": "リストア",
web/src/locales/ja.json:675:      "notImplemented": "今後実装予定",
web/src/locales/ja.json:1067:      "restore": "復元",
web/src/locales/ja.json:1089:      "restore": "ゴミ箱から復元する",
web/src/locales/ja.json:1129:      "restore": "復元",
web/src/locales/en.json:672:      "backup": "Backup",
web/src/locales/en.json:673:      "restore": "Restore",
web/src/locales/en.json:675:      "notImplemented": "Coming soon",
web/src/locales/en.json:1067:      "restore": "Restore",
web/src/locales/en.json:1089:      "restore": "Restore from trash",
web/src/locales/en.json:1129:      "restore": "Restore",
$ grep -rn -E "バックアップ|リストア" web/src web/e2e --include=*.ts --include=*.tsx
web/src/pages/SettingsPage.test.tsx:117:  // ★バックアップ / リストアは未実装のままであり、そちらの主張は残す
web/src/pages/SettingsPage.test.tsx:119:  it("バックアップ / リストアは未実装のまま disabled である", () => {
web/src/pages/SettingsPage.test.tsx:123:    const backupBtn = screen.getByText("バックアップ");
web/src/pages/SettingsPage.test.tsx:124:    const restoreBtn = screen.getByText("リストア");
$ grep -n -E "バックアップ|リストア" docs/usermanual/*
docs/usermanual/dist-readme.txt:187:  バックアップは、上記の tacpendium.db ファイルをコピーしてください。
grep: docs/usermanual/images: Is a directory
docs/usermanual/tacpendium-readme.html:295:    <div class="note"><b>「手動バックアップ」「リストア」のボタンは、いまは押せません</b>（今後実装予定）。データの実体がどこにあるかは同じ「データ」の欄に出ているので、当面はそのファイルを自分でコピーして備えてください。</div>
```

読み方：locales の 12 行のうち、対象は `settings.data` の 6 行（ja/en の 672・673・675）。1067・1089・1129 の `"restore"` 6 行はゴミ箱の復元で無関係。

| 面 | 件数 | 在処 |
|---|---|---|
| 画面 | 1 ファイル（ボタン 2 つ） | `web/src/features/config/SettingsSectionData.tsx` |
| i18n キー | 6 エントリ（3 キー × ja/en） | `web/src/locales/ja.json` ／ `en.json` の `settings.data.backup` ／ `restore` ／ `notImplemented`。`notImplemented` の使用箇所はこの 2 ボタンだけ（上の grep）。`web/src/locales/locales.test.ts` が ja/en のキー一致を要求するため両方から消す |
| 単体テスト | 1 本 | `web/src/pages/SettingsPage.test.tsx`「バックアップ / リストアは未実装のまま disabled である」 |
| E2E | 0 本 | `web/e2e` に命中なし |
| 説明書 | 1 か所（ボタンに依存） | `tacpendium-readme.html:295`。`dist-readme.txt:187` はボタンに依存しない（ファイルのコピーの案内）ため残る |
| 設計書（参考・製造は編集しない） | — | `DES-005`（`docs/design/05-screen-design.md`「4. データ」の「手動バックアップボタン」「リストアボタン」）／ `DES-006` §8 VAL-B01〜B03 ／ `DES-002` §6.3「手動バックアップ・リストア機能」 |

付随の事実：説明書は「手動バックアップ」と書き、画面のラベルは「バックアップ」（`ja.json:672`）であり、呼び名が一致していない。

---

## §4 論点 4：`v0.1.0` の DB からの前進を守る検査

### §4.1 4.4-1 fixture の作り方

| 選択肢 | 何をするか | 触る面 | 「v0.1.0 の利用者の DB と同じ」と言える根拠 | 失敗したとき | 計測値 | 製造の推し |
|---|---|---|---|---|---|---|
| (a) HEAD のマイグレを v9 まで当て、利用者の行を足す（ファイルを置かない） | テスト内で `m.Migrate(9)` → 利用者の行を INSERT → `m.Up()` | `internal/infra/migration/` の新テスト | `000001〜000009` が `v0.1.0` と同一であること（§0.2-2 で確認不能・sha256 照合の手順を提示）。以後この 9 本が変えられていないことを、sha256 を固定するテストで守れる | 9 本が後から書き換えられると「v0.1.0 の DB」ではなくなる（sha256 の固定で検出） | 構築 108〜194 ms（§1.1 参考値） | **推し**：(a) ＋ 9 本の sha256 固定。根拠＝fixture ファイルを置かないため、ライセンスの層（§4.2）とサイズの問題が生じない |
| (b) `v0.1.0` の配布バイナリで DB を作る | 公開リポの Release の exe で起動して DB を作り、`testdata/` へ置く | `testdata/`（新設）、`REUSE.toml` | 実物のバイナリが作った DB そのもの | バイナリ DB の差分はレビューで読めない。利用者の行を入れるには画面操作が要る | c100 相当で 1,617,920 bytes | — |
| (c) v0.1.0 時点の 9 本の SQL を `testdata/` へ凍結コピー | HEAD の `migrations/` とは別に、凍結した SQL から DB を作る | `testdata/`（約 930 KB＝`wc -c migrations/*.sql` の total 930,396 bytes）、`REUSE.toml` | 凍結コピーが `v0.1.0` と同一（§0.2-2 の sha256 照合） | 層 B のデータを 2 か所に持つ | — | — |

### §4.2 4.4-2 fixture の置き場とライセンスの層

- `REUSE.toml`（実査）：既定は層 A（`**`＝AGPL-3.0-or-later）。層 B（CC-BY-SA-4.0）は `character_data/**` ／ `migrations/*_data_*.sql` ／ `internal/seedgen/testdata/**` の 3 グロブのみ。すべて `precedence = "override"`、後勝ち。
- ⇒ (b) ／ (c) の fixture（ゲームデータ＝characters・moves 等を含む）を `internal/infra/migration/testdata/` 等へ置くと、どのグロブにも当たらず既定の層 A として扱われ、検査も緑のままになる（`REUSE.toml` 自身の注記「グロブで解決する宣言は、ファイルを動かした瞬間に黙って外れる」と同型）。置くなら `REUSE.toml` の層 B へグロブを足す必要がある。`scripts/check-migration-license.sh` の走査範囲は `migrations/` と `internal/seedgen/testdata/` だけ（実査）。
- サイズ：(b) の DB は c0〜c1000 相当で 1,515,520〜2,576,384 bytes（§1.1）。(c) の SQL は 930,396 bytes。(a) はファイルを置かない。

### §4.3 4.4-3 検査の形と既存規約の関係

- 形（案）：「v9 の DB（＋利用者の行）に HEAD の `m.Up()` を当て、(1) エラーなし (2) 利用者の行の件数・内容が残る (3) 孤立参照 0（既存の `TestRun_HEAD_NoDanglingForeignKeys` と同じ判定）」を主張する。
- 既存テストとの関係（実査）：`internal/infra/migration/*_test.go` はすべて空の一時 DB から始まり、既存の古い DB から前進させるテストは 0 本（`testdata/` も無い）。探した場所と語：`ls internal/infra/migration`（`testdata` 0 件）／ `grep -rn -E 'testdata|\.db"' internal/infra/migration/*_test.go`（命中はコメント 1 行＝`csv_db_sync_test.go:203` のみ）／ `grep -rln '\.Migrate(' internal --include=*_test.go`（2 件：`internal/infra/datadir/migrate_test.go` はデータディレクトリ移行で別物、`canary_setplay_projection_test.go` は `newMigrator(t)` の空 DB を `m.Migrate(n)` で途中版まで進めるだけで、既存 DB は読まない）。
- `SUPP-001` §5.5.2 との関係：
  - 規約 (1)「比較区間は自サブに閉じる。…`m.Up()`（HEAD 終端）を使ってよいのは、「HEAD が何であっても成り立つ」ことを意図的に主張したいときだけ」は、`CHANGE-228` により「休止」（区間が 1 つしか無いため）。
  - 本検査は「始端＝v9（`v0.1.0`）、終端＝HEAD」であり、「HEAD が何であっても利用者の行が残る」を意図的に主張するものである。⇒ 規約 (1) が休止中でも、その但し書きの「HEAD 終端を使ってよい」側に当たる。
  - 規約 (2)（改訂後）は「ファイル冒頭に『本ファイルの終端は HEAD である』を明記すること」を課す。⇒ 新テストのファイル冒頭に同文を置けば矛盾しない。
  - 始端が v9 で固定されるのは、将来 `v0.2.0` 等が出たときに始端を増やす（v0.1.0 → HEAD、v0.2.0 → HEAD）形になる。

### §4.4 4.4-4 破壊確認の案

| 案 | 何をするか | 触る面 | 製造の推し |
|---|---|---|---|
| (A) テスト内で仮想の破壊マイグレを重ねる | 検査関数を「マイグレのソース（`fs.FS`）を引数に取る」形にし、破壊確認では HEAD の `migrations/` に `fstest.MapFS` で `000010_x.up.sql`＝`DELETE FROM combos;` を重ねたソースを渡し、検査が赤になることを主張する | 新テストのみ（`migrations/` は変えない） | **推し**：(A)。根拠＝`migrations/` を触らずに、常設のテストとして「消すマイグレを足すと赤くなる」を示せる |
| (B) 手で一時的に破壊マイグレを足して赤を観測し、完了報告へ貼る | 一度だけの観測 | 実装サブの手元のみ | — |

---

## §5 開発者が決める問い

1. **自動バックアップを取る時機**（論点 1・§1.2）
   - 決めること：(a) 起動のたびに毎回 ／ (b) 未適用のマイグレがあるときだけ。
   - 決めないと止まるもの：`migrate.go` の構造（`Run()` を判定と実行に分けるか）が決まらず、実装サブを起票できない。
   - 製造の推し：(b)（新規 DB では取らない）。根拠＝§0.2-3 の実測で判別可能。
2. **バックアップの手段**（論点 1・§1.3）
   - 決めること：VACUUM INTO ／ チェックポイント＋複製 ／ オンラインバックアップ API。
   - 止まるもの：実装サブの関数の形。
   - 推し：VACUUM INTO。根拠＝`DES-002` §6.3 の第一選択・前例あり（`datadir/copy.go`）・c10000 で 81.3 ms（Linux）。Windows の値は未測定（§1.1 の手順で測れる）。
3. **世代数**（論点 1・§1.4）
   - 決めること：10 世代（`DES-002` §6.3）か、それより少なくするか。
   - 止まるもの：世代整理の実装と、`DES-002` §6.3 を as-built に揃える CHANGE の中身。
   - 推し：(b) と組むなら 3 世代でも足りる（〜1,000 件で約 7.4 MB）。ただし好みが決め手。
4. **バックアップ失敗時の動き**（論点 1・§1.5）
   - 決めること：(a) 起動しない ／ (b) 警告して続ける ／ (c) 利用者に選ばせる（Windows は既存の `desktop.Confirm` で Yes/No が出せる。非 Windows は常に中止になる）。
   - 止まるもの：`run()` のエラー経路と文面。
   - 推し：(a)。根拠＝`combmgr-update-strategy.html` §07「データの完全消失は絶対に防ぐ」。
5. **設定画面の 2 ボタン**（論点 3・§3）
   - 決めること：(a) 両方有効化 ／ (b) バックアップだけ有効化・リストアは外す ／ (c) 両方外す。(a)/(b) の場合、保存先をデータディレクトリ（`snapshots/`）にするかダウンロードにするか。
   - 止まるもの：API の要否・画面・i18n・説明書の追随、`DES-005` ／ `DES-006` VAL-B の扱い。
   - 推し：(b)。保存先はデータディレクトリ（自動バックアップと同じ `snapshots/`）。根拠＝§3.1。ダウンロードは LAN の他 PC から使う場合に利がある。
6. **ロールバックの方式**（論点 2・§2.3）
   - 決めること：(i) 手順書 ／ (ii) 起動時の案内 ／ (iii) アプリ内の復元 の組み合わせ。(iv) down マイグレを候補から外してよいか。
   - 止まるもの：`db-schema-newer-than-binary-raw-error` の解消方式、説明書の改訂。
   - 推し：(i) ＋ (ii)（＋ (v) dirty の案内）。(iv) は外す。根拠＝§2.2 の実測（利用者の users・tags・presets を失う）。
7. **前方互換の検査の fixture**（論点 4・§4.1）
   - 決めること：(a) ファイルを置かず v9 まで当てて作る（＋ 9 本の sha256 固定）／ (b) v0.1.0 のバイナリで作った DB を置く ／ (c) 9 本の SQL を凍結コピー。
   - 止まるもの：`REUSE.toml` の変更要否（(b)/(c) は層 B へのグロブ追加が要る）、テストの形。
   - 推し：(a)。根拠＝§4.2（層とサイズの問題が生じない）。
8. **`v0.1.0` と HEAD の `migrations/` の同一性の確認**（前提・§0.2-2）
   - 決めること：開発者が公開リポで sha256 を照合するか（手順は §0.2-2）。
   - 止まるもの：問 7 で (a) を採る場合、その根拠が「推定」のまま残る（公開候補 `51915cf9` から HEAD まで `migrations/` の変化 0 は実測済み。未確認なのは「`51915cf9` が snapshot の生成元か」だけ）。
   - 推し：照合する（数分で済む見込み・見積り）。または、snapshot の生成元 commit を非公開側で記録していれば、それを `git log <元 commit>..HEAD -- migrations/` に使う。

---

## §6 実装サブの見込み

| 開発者の選び方 | 実装サブ（見込み） | 触る面 |
|---|---|---|
| 推しどおり（問 1〜8） | **3 本**：(1) `M42-02` マイグレ前の自動バックアップ（(b)・VACUUM INTO・世代整理・失敗で起動しない）＋ 起動時の案内（(ii) と dirty の (v)）。(2) `M42-03` 設定画面のバックアップボタンの有効化 ＋ リストアボタンの撤去 ＋ 説明書の手順（(i)）。(3) `M42-04` `v0.1.0` → HEAD の前進検査（(a)・sha256 固定・破壊確認 (A)） | (1) `internal/infra/migration/migrate.go`、`cmd/tacpendium/main.go`・`notify.go`、新しいスナップショット関数（`internal/infra/`）。(2) `internal/api/`・`internal/service/` の新 API、`SettingsSectionData.tsx`、`ja.json`/`en.json`、`SettingsPage.test.tsx`、`tacpendium-readme.html`・`dist-readme.txt`。(3) `internal/infra/migration/` の新テスト |
| 2 ボタンを両方外す（問 5＝(c)） | 2 本＋α：(1) は同じ。(2) は撤去のみ（§3.2 の 6 エントリ・1 テスト・説明書 1 か所）で小さく、(1) か (3) に相乗りできる規模（見積り） | §3.2 |
| 2 ボタンを両方有効化（問 5＝(a)）／ アプリ内の復元（問 6 に (iii)） | 3〜4 本：リストアを独立のサブにする（停止・差し替え・再起動の経路、VAL-B01〜B03、LAN 全体への影響の告知） | 上記 ＋ 常駐（トレイ）からの再起動経路 |
| fixture を (b)/(c)（問 7） | (3) に `REUSE.toml` の層 B のグロブ追加と `check-migration-license.sh` の走査範囲の見直しが加わる | `REUSE.toml`、`scripts/` |

- **CHANGE の要否**：要る見込み。`DES-002` §6.3（世代数・「全削除・インポート等」への適用範囲・手動リストアの有無）を as-built へ揃える CHANGE を、(1) または (2) の実装サブで起票する。問 5 で (b)/(c) を採る場合は `DES-005`（設定画面「4. データ」）と `DES-006` §8（VAL-B01〜B03）も対象になる。
- マイグレ番号の消費：推しどおりなら 0（スキーマ変更なし）。

---

## §7 想定外の発見・矛盾の事実指摘

1. **指示書 §3.3-2 のコマンドが本リポで成立しない**（§0.2）。`3b6ecb8a` は公開リポの commit。本リポ側に「公開 snapshot の生成元」と明記された commit は見つからず、代わりに公開候補 `51915cf9`（SCANOSS の固定 SHA）で `migrations/` の変化 0 を確かめた。⇒ 今後 `v0.2.0` 以降で同じ確認を要するなら、公開のたびに「元 commit」を非公開側（ボード等）へ残す運用が要る（§8 の原稿 7）。
2. **down マイグレは seed の表だけでなく利用者の行も消す**（§2.2 の実測）。`000009.down` が `users`・`tags` を、`000007.down` が `presets` を WHERE なしで全削除する。followup `character-down-migrations-orphan-user-combos` は旧系列の 2 本を名指ししており、新系列では範囲が広がっている。
3. **dirty の DB からの回復経路がアプリに無い**（§2.1 (3)）。マイグレが途中で失敗すると `Dirty database version N. Fix and force version.` で起動しなくなり、利用者にできることの案内が無い。
4. **起動時の二重プレフィクス**：本文が `migration: migration: up: …` と `migration:` を 2 度含む（`main.go` の `fmt.Errorf("migration: %w", err)` と `Run()` 内の `migration: up:`）。文面を直すときに合わせて整う。
5. **既存のマイグレのテストは、すべて空の DB から始まる**。既存の古い DB を前進させる検査は 0 本（§4.3。探した場所と語は同節）。
6. **説明書と画面の呼び名が不一致**（「手動バックアップ」vs「バックアップ」、§3.2）。
7. **説明書のバックアップ案内と `DES-002` §6.3 の食い違い**：`dist-readme.txt:187` は「バックアップは、上記の tacpendium.db ファイルをコピーしてください。」と案内する。`DES-002` §6.3 は「WALモード運用下ではメインDBファイルの単純コピーはデータ欠落・不整合のリスクがある」と書く。説明書はアプリの終了を条件にしておらず、`-wal` ／ `-shm` にも触れていない。アプリが常駐（M34）である現在、利用者が起動中にファイルだけを複製する経路が在る。論点 3 (b)/(c)・論点 2 (i) の手順書改訂で合わせて扱う材料。

## §8 設計卓への原稿（followup の状態更新・起票の依頼）

`followup-backlog.md` は編集していない（`D-838`）。以下はスラッグで引いた行への原稿。

1. `db-schema-newer-than-binary-raw-error`：状態欄へ「`M42-01` で新系列・HEAD の実バイナリで再現（報告 §2.1、逐語 `fatal: migration: migration: up: no migration found for version 10: read down for version 10 migrations: file does not exist`）。判別手段は新規依存なしで在る（報告 §0.2-3）。方式は開発者の回答待ち（報告 §5 問 6）」を追記。
2. `character-down-migrations-orphan-user-combos`：「名指しの `000024.down` ／ `000053.down` は `M33-02` で消滅。新系列では `000009.down`（users・tags 全削除）・`000007.down`（presets 全削除）・`000003/000004.down`（characters・moves 全削除）により、利用者の users・tags・presets が失われ、combos は down の途中で全件孤立する（報告 §2.2 の実測）」へ事実を更新。
3. `backup-restore-buttons-disabled`：「選択肢と追随面の件数を `M42-01` 報告 §3 に並べた。開発者の回答待ち（§5 問 5）」。
4. `settings-backup-restore-buttons-disabled-in-release`：主行（3）に従う。変更なし。
5. `des002-snapshot-before-migration-unimplemented`：「HEAD でも未実装を再確認（報告 §0.2-1）。as-built へ揃える CHANGE は実装サブで起票する見込み（報告 §6）」。
6. `migration-forward-compat-check-from-v010`：「fixture の 3 案と `REUSE.toml` の層の事実、`SUPP-001` §5.5.2 との関係を `M42-01` 報告 §4 に並べた。開発者の回答待ち（§5 問 7）」。
7. 新規起票の依頼（候補）：
   - `public-snapshot-source-commit-unrecorded`：公開 snapshot（`v0.1.0` ＝公開側 `3b6ecb8a`）の生成元の本リポ commit が、「生成元」として本リポの文書に明記されていない（近いものは SCANOSS の固定 SHA `51915cf9`＝runbook A-1・`D-925`）。⇒ 指示書が書いた `git log 3b6ecb8a..HEAD` 型の確認は本リポで成立しない（報告 §0.2-2・§7-1）。runbook 129 行の「非公開側の記録だけに保持する」の記録先を決め、公開のたびに残すことの依頼。
   - `migration-dirty-state-no-recovery-path`：dirty の DB で起動不能になり、案内も回復経路も無い（報告 §2.1 (3)）。`M42` の実装サブ (1) に含める候補。

（停止規律の §J 行の原稿：該当なし。未解消のまま停止した項目は無い。）

## §9 教訓（retrospective-log 行き）

- 指示書が「別リポの commit ID」を本リポの `git log` の範囲に使っていた。公開リポは一方向の snapshot で、履歴を共有しない。⇒ 公開物の ID を範囲指定に使う指示は、その ID がどのリポの履歴に在るかを先に確かめる。
- modernc の SQLite はモジュールキャッシュが空の環境でも、リポジトリ外の独立 module（同版を require）で計測できた。`internal/` はモジュール外から import できないため、`Run()` の手順は写しで再現し、実バイナリでの再現を別に取って両者の一致を確かめた。

---

## §A 計測の再現材料（リポジトリ外に置いたもの・逐語）

作業領域：`/tmp/claude-0/…/scratchpad/m4201/`（コミットしない）。構成：`bench/`（下の 2 ファイル）・`db/`（使い捨て DB）・`bin/`（HEAD の実バイナリ）・`usr.py`。

`bench/go.mod`（計測時の最終形・逐語。最初に下の 1 つ目の require ブロックだけを書き、`go mod tidy`（libc が v1.75.6 になった）→ `go get modernc.org/libc@v1.75.7` → `go mod tidy` で本リポと同版へ揃えた）：

```
module m4201bench

go 1.26.4

require (
	github.com/golang-migrate/migrate/v4 v4.19.1
	modernc.org/sqlite v1.58.0
)

require (
	github.com/dustin/go-humanize v1.0.1 // indirect
	github.com/google/uuid v1.6.0 // indirect
	github.com/mattn/go-isatty v0.0.24 // indirect
	github.com/ncruces/go-strftime v1.0.0 // indirect
	github.com/remyoudompheng/bigfft v0.0.0-20230129092748-24d4a6f8daec // indirect
	golang.org/x/sys v0.47.0 // indirect
	modernc.org/libc v1.75.7 // indirect
	modernc.org/mathutil v1.7.1 // indirect
	modernc.org/memory v1.12.1 // indirect
)
```

`usr.py`（§2.2 実測 2 の利用者行の追加と計数。Python 標準の sqlite3）：

```python
import sqlite3,sys
c=sqlite3.connect(sys.argv[1])
if sys.argv[2]=="add":
    c.execute("INSERT INTO users(id,name) VALUES(2,'friend')")
    c.execute("INSERT INTO tags(id,user_id,name,category,color) VALUES(4,1,'対空','custom','#FF0000')")
    c.execute("INSERT INTO presets(user_id,code,name,base_preset_code,is_builtin) VALUES(1,'user_custom_1','自分用',NULL,0)")
    c.execute("INSERT INTO combo_tags(combo_id,tag_id) SELECT id,4 FROM combos")
    c.commit()
q=lambda s:c.execute(s).fetchone()[0]
print(f"[{sys.argv[2]}] users={q('select count(*) from users')} user_tags(id>3)={q('select count(*) from tags where id>3')} user_presets(is_builtin=0)={q('select count(*) from presets where is_builtin=0')} combo_tags={q('select count(*) from combo_tags')} combo_tags_dangling={q('select count(*) from combo_tags where tag_id not in (select id from tags)')} combos={q('select count(*) from combos')}")
```

`bench/main.go`：

```go
// M42-01 計測用の使い捨てプログラム(リポジトリ外・コミットしない)。
// migrate() は internal/infra/migration/migrate.go Run() の手順を写したもの。
package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/golang-migrate/migrate/v4"
	sqlitemig "github.com/golang-migrate/migrate/v4/database/sqlite"
	"github.com/golang-migrate/migrate/v4/source/iofs"
	"modernc.org/sqlite"
)

const repoMigrations = "/home/user/combomgr/migrations"

func newM(dbPath string) (*migrate.Migrate, error) {
	src, err := iofs.New(os.DirFS(filepath.Dir(repoMigrations)), "migrations")
	if err != nil {
		return nil, err
	}
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return nil, err
	}
	drv, err := sqlitemig.WithInstance(db, &sqlitemig.Config{})
	if err != nil {
		return nil, err
	}
	return migrate.NewWithInstance("iofs", src, "sqlite", drv)
}

// migrate は Run() と同じ: Up、ErrNoChange は nil、他は "migration: up: %w"。
func runMigrate(dbPath string) error {
	m, err := newM(dbPath)
	if err != nil {
		return fmt.Errorf("migration: new instance: %w", err)
	}
	defer m.Close()
	if err := m.Up(); err != nil {
		if errors.Is(err, migrate.ErrNoChange) {
			return nil
		}
		return fmt.Errorf("migration: up: %w", err)
	}
	return nil
}

// appDSN は internal/infra/db/db.go buildDSN と同じ PRAGMA。
func appOpen(p string) (*sql.DB, error) {
	return sql.Open("sqlite", "file:"+p+"?_txlock=immediate&_pragma=busy_timeout(5000)&_pragma=foreign_keys(1)&_pragma=journal_mode(WAL)&_pragma=synchronous(NORMAL)")
}

func must(err error) {
	if err != nil {
		fmt.Fprintln(os.Stderr, "ERR:", err)
		os.Exit(2)
	}
}

// addCombos は利用者の行を n 件足す: combos 1 行 + combo_steps 8 行 + combo_tags 1 行 / 件。
func addCombos(p string, n int) {
	db, err := appOpen(p)
	must(err)
	defer db.Close()
	var ids []int64
	rows, err := db.Query(`SELECT id FROM moves WHERE character_id=1 ORDER BY id LIMIT 8`)
	must(err)
	for rows.Next() {
		var id int64
		must(rows.Scan(&id))
		ids = append(ids, id)
	}
	rows.Close()
	tx, err := db.Begin()
	must(err)
	memo := strings.Repeat("端で当てたら最大。画面中央ではDRで繋ぐ。", 2)
	recipe := `{"1":"2LP > 2LP > 2MK > 214HP > DR > 5HP > 236236K","2":"2弱P 2弱P 2中K 波動 DR 立強P SA2"}`
	for i := 0; i < n; i++ {
		res, err := tx.Exec(`INSERT INTO combos (character_id, damage, drive_available_at_start, sa_available_at_start, starter_move_id, position, hit_type, memo, step_count, recipe_cache, baseline_version) VALUES (1, ?, 6, 3, ?, 'center', 'normal', ?, 8, ?, '2026.08.03.01')`, 2000+i%3000, ids[0], memo, recipe)
		must(err)
		cid, _ := res.LastInsertId()
		for s := 0; s < 8; s++ {
			_, err = tx.Exec(`INSERT INTO combo_steps (combo_id, step_order, move_id, modifiers) VALUES (?, ?, ?, '{"flags":[],"type":"","notes":""}')`, cid, s, ids[s%len(ids)])
			must(err)
		}
		_, err = tx.Exec(`INSERT INTO combo_tags (combo_id, tag_id) VALUES (?, 1)`, cid)
		must(err)
	}
	must(tx.Commit())
}

func fsize(p string) int64 {
	st, err := os.Stat(p)
	if err != nil {
		return -1
	}
	return st.Size()
}

func vacuumInto(db *sql.DB, dst string) error {
	_, err := db.Exec(`VACUUM INTO '` + strings.ReplaceAll(dst, "'", "''") + `'`)
	return err
}

func checkpointCopy(db *sql.DB, src, dst string) error {
	var busy, lf, cp int
	if err := db.QueryRow(`PRAGMA wal_checkpoint(TRUNCATE)`).Scan(&busy, &lf, &cp); err != nil {
		return err
	}
	if busy != 0 || lf != cp {
		return fmt.Errorf("checkpoint incomplete busy=%d log=%d cp=%d", busy, lf, cp)
	}
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	if _, err := io.Copy(out, in); err != nil {
		out.Close()
		return err
	}
	if err := out.Sync(); err != nil {
		out.Close()
		return err
	}
	return out.Close()
}

type backuper interface {
	NewBackup(string) (*sqlite.Backup, error)
}

func onlineBackup(db *sql.DB, dst string) error {
	c, err := db.Conn(context.Background())
	if err != nil {
		return err
	}
	defer c.Close()
	return c.Raw(func(dc any) error {
		b, err := dc.(backuper).NewBackup(dst)
		if err != nil {
			return err
		}
		for {
			more, err := b.Step(-1)
			if err != nil {
				b.Finish()
				return err
			}
			if !more {
				break
			}
		}
		return b.Finish()
	})
}

func median(d []time.Duration) time.Duration {
	s := append([]time.Duration(nil), d...)
	sort.Slice(s, func(i, j int) bool { return s[i] < s[j] })
	return s[len(s)/2]
}

func bench(src string, reps int) {
	db, err := appOpen(src)
	must(err)
	defer db.Close()
	must(db.Ping())
	dir := filepath.Dir(src)
	fmt.Printf("source=%s main_bytes=%d wal_bytes=%d\n", filepath.Base(src), fsize(src), fsize(src+"-wal"))
	methods := []struct {
		name string
		fn   func(dst string) error
	}{
		{"vacuum_into", func(d string) error { return vacuumInto(db, d) }},
		{"checkpoint_copy", func(d string) error { return checkpointCopy(db, src, d) }},
		{"online_backup", func(d string) error { return onlineBackup(db, d) }},
	}
	for _, m := range methods {
		var ds []time.Duration
		var out int64
		for r := 0; r < reps; r++ {
			dst := filepath.Join(dir, fmt.Sprintf("out-%s-%d.db", m.name, r))
			os.Remove(dst)
			t0 := time.Now()
			must(m.fn(dst))
			ds = append(ds, time.Since(t0))
			out = fsize(dst)
			// 取れた複製が整合しているか
			cdb, err := sql.Open("sqlite", dst)
			must(err)
			var ic string
			must(cdb.QueryRow(`PRAGMA integrity_check`).Scan(&ic))
			var nc int
			must(cdb.QueryRow(`SELECT count(*) FROM combos`).Scan(&nc))
			cdb.Close()
			if ic != "ok" {
				must(fmt.Errorf("integrity %s", ic))
			}
			if r == 0 {
				fmt.Printf("  %s copy_combos=%d integrity=%s\n", m.name, nc, ic)
			}
			os.Remove(dst)
		}
		fmt.Printf("  %-16s runs_ms=%v median_ms=%.1f out_bytes=%d\n", m.name, msList(ds), float64(median(ds).Microseconds())/1000, out)
	}
}

func msList(d []time.Duration) []string {
	var s []string
	for _, x := range d {
		s = append(s, fmt.Sprintf("%.1f", float64(x.Microseconds())/1000))
	}
	return s
}

func q1(db *sql.DB, q string) int {
	var n int
	must(db.QueryRow(q).Scan(&n))
	return n
}

func counts(p, label string) {
	db, err := sql.Open("sqlite", p)
	must(err)
	defer db.Close()
	fmt.Printf("[%s] combos=%d combo_steps=%d combo_tags=%d characters=%d moves=%d users=%d tags=%d presets=%d orphan_combos_character=%d orphan_steps_move=%d orphan_combo_tags=%d\n", label,
		q1(db, `SELECT count(*) FROM combos`), q1(db, `SELECT count(*) FROM combo_steps`), q1(db, `SELECT count(*) FROM combo_tags`),
		q1(db, `SELECT count(*) FROM characters`), q1(db, `SELECT count(*) FROM moves`), q1(db, `SELECT count(*) FROM users`), q1(db, `SELECT count(*) FROM tags`), q1(db, `SELECT count(*) FROM presets`),
		q1(db, `SELECT count(*) FROM combos WHERE character_id NOT IN (SELECT id FROM characters)`),
		q1(db, `SELECT count(*) FROM combo_steps WHERE move_id IS NOT NULL AND move_id NOT IN (SELECT id FROM moves)`),
		q1(db, `SELECT count(*) FROM combo_tags WHERE tag_id NOT IN (SELECT id FROM tags)`))
}

func main() {
	switch os.Args[1] {
	case "build": // build <db> <n>
		p := os.Args[2]
		n, _ := strconv.Atoi(os.Args[3])
		t0 := time.Now()
		must(runMigrate(p))
		fmt.Printf("migrate_up_ms=%.1f\n", float64(time.Since(t0).Microseconds())/1000)
		if n > 0 {
			addCombos(p, n)
		}
		counts(p, "built")
	case "bench": // bench <db> <reps>
		r, _ := strconv.Atoi(os.Args[3])
		bench(os.Args[2], r)
	case "setver": // setver <db> <ver>  (schema_migrations を書き換えて「新しい版の DB」を作る)
		db, err := sql.Open("sqlite", os.Args[2])
		must(err)
		_, err = db.Exec(`UPDATE schema_migrations SET version=?`, os.Args[3])
		must(err)
		db.Close()
	case "up": // up <db>: Run() と同じ経路でメッセージを取る
		err := runMigrate(os.Args[2])
		if err != nil {
			fmt.Printf("fatal: %v\n", fmt.Errorf("migration: %w", err))
			fmt.Printf("errors.Is(err, os.ErrNotExist)=%v\n", errors.Is(err, os.ErrNotExist))
			os.Exit(1)
		}
		fmt.Println("up ok")
	case "down": // down <db> <steps>
		m, err := newM(os.Args[2])
		must(err)
		n, _ := strconv.Atoi(os.Args[3])
		must(m.Steps(-n))
		v, d, _ := m.Version()
		m.Close()
		fmt.Printf("after_down version=%d dirty=%v\n", v, d)
	case "counts":
		counts(os.Args[2], os.Args[3])
	case "maxver": // 埋め込みソースの最大版を First/Next で得られるかの確認
		src, err := iofs.New(os.DirFS(filepath.Dir(repoMigrations)), "migrations")
		must(err)
		v, err := src.First()
		must(err)
		for {
			nx, err := src.Next(v)
			if err != nil {
				break
			}
			v = nx
		}
		m, err := newM(os.Args[2])
		must(err)
		cur, dirty, verr := m.Version()
		m.Close()
		fmt.Printf("source_max=%d db_version=%d dirty=%v version_err=%v pending=%v\n", v, cur, dirty, verr, verr == nil && cur < v)
	}
}
```

*以上、M42-01 決定材料。*
