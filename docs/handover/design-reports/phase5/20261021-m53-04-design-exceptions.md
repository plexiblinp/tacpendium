# 設計伝達レポート（例外レポート） — `M53-04`（データの置き場の権限＝0700 ／ 0600）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-21。`/ipf M53-04` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M53-04-datadir-permissions.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m53-04`**（push 済み。`main` のまま始まったため、開発者の許可を得て `git branch claude/m53-04` → push の前ごとに `git branch -f`）。着手基点 `9fa3186`。実装 3（`dbdab18` ・`0726c7d` ・`69d05b6`）＋ テストの是正 1（`4700906`）＋ 取り込み 2（`e7e75c7` ・`bfc8a63`）＋ docs |
| 関連 | 完了報告 `docs/progress/M53-04-completion-report.md` ／ レビュー `docs/progress/m53-04-review.md` |
| レビュー集計 | 高 4 / 中 3 / 低 4 ＝ 全 11 件。採用 9 / 不採用 2（低-1 ・低-4）。「高」の不採用 0 件。再レビューの往復 1 回（初回のみ・上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0（原稿は §6）／ マイグレ 0 本 ／ 新規依存 0 ／ `docs/design/` ・`followup-backlog.md` ・`web/` の差分 0 |
| API・画面 | 変えていない。E2E 487 passed は基準値と同数 |
| Plan の承認 | 2026-10-21。§9.4-1 ＝ **(b) 起動のたびに寄せる ・停止時に戻さない**（開発者は「性能に影響が無く、停止時に戻すかどうかで事故が起きないなら推奨案でよい」と回答。製造が「戻さない」理由を示し、Plan の承認で確定）。§9.4-2 ＝ **(a) ログも 0600** |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は **0 件**。
- **最重要は §1-1（作成箇所の全数と権限）と §3-1 の #3（レビュー 高-3 で、旧の既定ディレクトリ ・退避先まで寄せる範囲を広げた。**開発者が 2026-10-24 に承認**）。** **§4-1 の開発者の手動確認（Windows ・既存データ）は合格した。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 作成箇所の全数と権限（as-built）

| 作るもの | 箇所 | 権限 | 手段 |
|---|---|---|---|
| データディレクトリ（DB の親） | `internal/infra/db/db.go` `Open` ・`internal/infra/migration/migrate.go` `Run` | 0700 | `fsperm.MkdirAll` |
| DB 本体 | 新規＝`migration.Run`（`NewWithInstance` の後）／ 毎回＝`db.Open`（Ping の後） | 0600 | `fsperm.TightenSQLite`（SQLite が 0644 で作った直後に寄せる） |
| DB の -wal ・-shm | SQLite が本体の mode を写して作る | 0600 | 本体を寄せることで決まる。既存は `TightenSQLite` |
| `snapshots/` | `snapshot.go` `take` ・`Restore` ・`SetAside` | 0700 | `fsperm.MkdirAll` |
| スナップショット（自動 ・手動）・戻した DB（vacuum 経路） | `snapshot.take` ・`vacuumToTemp`（`VACUUM INTO` の後） | 0600 | `TightenSQLite` |
| 戻した DB（copy 経路）・一時ファイル ・書き込み試験 | `os.CreateTemp` | 0600 | Go の固定値（変えていない） |
| 告知 3 つ（`.migration-notice.json` ・`.game-update-notice.json` ・`.app-update-notice.json`） | `datadir/notice.go` ・`game_update_notice.go` ・`app_update_notice.go` | 0700 ／ 0600 | `fsperm.MkdirAll` ／ `fsperm.File` |
| 移行のロック `.migrating.lock` | `datadir/lock.go` | 0600 | 値は前と同じ。定数へ置換 |
| 移行先（staging → 新ディレクトリ） | `datadir/migrate.go` `os.MkdirTemp` | 0700 | Go の固定値（変えていない） |
| 移行で複製する子ディレクトリ ・ファイル | `datadir/copy.go` | 0700 ／ 元の権限 `& 0600` | 0644 → 0600、0400 は 0400（足さない） |
| 移行先の DB | `datadir.vacuumInto` | 0600 | 直後には寄せず、`populateStaging` の検証で通る `db.Open` が寄せる |
| ログのディレクトリ（新規） | `log/log.go` `Init` | 0700 | `fsperm.MkdirAll` |
| ログ（今のもの ・ローテーション済み） | `log.Init` → `prepareLogFiles` | 0600 | 無ければ 0600 で空のファイルを先に作る（lumberjack v2.2.1 は既存を開いて追記し、ローテーションでも mode を引き継ぐ）。既存は 0600 へ |
| `config.toml` | `internal/config/config.go:231` `os.Create` | 0666 &^ umask（変えていない） | **スコープ外（指示書 §1.3）。アプリは作る**（`PersistPort` ・`PUT /api/config` の保存） |

- **定数の置き場**＝新パッケージ `internal/infra/fsperm`（`Dir = 0o700` ・`File = 0o600`）。既存の定数パッケージには infra の全部から読み込めるものが無い。`Tighten(path, mode)` は**今の権限から mode に無いビットを落とすだけ**（足さない）。無いもの ・シンボリックリンク ・既に mode 以下のものは何もしない。**Windows では何もしない**。
- **umask**＝ビットを落とすだけで足さない。⇒ 0700 ／ 0600 を指定して作る所は umask 022 でも弱まらず、作った後の Chmod を入れていない。**弱まるのは SQLite が自分で作る本体（既定 0644＝`SQLITE_DEFAULT_FILE_PERMISSIONS`）だけ**であり、そこにだけ寄せを入れた（modernc.org/sqlite v1.58.0 の `robust_open` ・`findCreateFileMode` ・`unixOpenSharedMemory` で確認。寄せを外すと -wal ・-shm も 0644 になることを破壊確認で観測）。
- **移行の経路と新規の経路**＝どちらもデータディレクトリ 0700 ・子ディレクトリ 0700 ・DB 0600 ・複製したファイル 0600（`TestMigrate_PermissionsMatchFreshInstall`。移行先が無い ／ 在る の 2 経路）。⇒ followup `datadir-migrated-dir-perm-differs-from-fresh-install` の差は消えた。

⇒ `DES-002` §6（データ永続化）に「アプリが作るディレクトリは 0700、ファイルは 0600（macOS ・Linux。Windows は ACL）。起動時に既存を寄せる」の 1 行を、§10 の `NFR106` の行に権限の項を足すかの判断をお願いしたい（原稿は §6）。

### §1-2 既存データの寄せ（§9.4-1 (b)。起動のたびに 1 回）

`cmd/tacpendium/datadir_perm.go` `tightenExistingData`。`applog.Init` の直後 ・`prepareSchema` の前（`main.go` の `logDataDirMigration` の次）。

| 対象 | 権限 | 条件 |
|---|---|---|
| データディレクトリそのもの | 0700 | **既定のデータディレクトリ（今の名前 ・移行前の旧名）のときだけ**。`database.path` で既定の外を指したフォルダそのものは寄せない |
| 告知 3 つ | 0600 | 在れば |
| `snapshots/` とその直下の通常ファイル | 0700 ／ 0600 | 在れば（作らない） |
| DB ・-wal ・-shm | 0600 | `db.Open` が毎回寄せる |
| ログ（今のもの ・ローテーション済み＝`<名前>-<lumberjack の時刻の書式><拡張子>`） | 0600 | `log.Init` が寄せる。**既存のログのディレクトリは寄せない**（`logging.file` 次第で実行ファイルの置き場そのものになりうる） |
| 移行前の既定データディレクトリ `<旧名>` と退避先 `<旧名>.migrated-*` | **ディレクトリだけ** 0700 | 在れば。中のファイルには触らない（レビュー 高-3） |

- **触らない**: 利用者が置いたファイル（名前の決まったアプリのファイル以外）・`config.toml` ・シンボリックリンク。
- **失敗**（他人の所有 ・読み取り専用の置き場）: 1 件ごとに `slog.Warn` を 1 行出して続ける。**起動を止めない。消さない ・移さない ・作り直さない。停止時に戻さない。**
- **所要時間**（`snapshots/` に 30 ファイル）: 1 回目 206.768µs ／ 2 回目（寄せ済み）89.119µs。

### §1-3 gosec の要判断 14 件の処遇（v2.29.0 ・`gosec -quiet -fmt json ./...`）

**14 件すべて直した**（G301 ×11＝`snapshot.go` ×3 ・`migration/migrate.go` ・`log/log.go` ・`db/db.go` ・`datadir` の notice ・game_update_notice ・app_update_notice ・copy ×2 ／ G306 ×3＝告知 3 つ）。着手基点 found 70 → HEAD found 57。G306 の残り 7 件は M53-01 の偽陽性（`cmd/seedgen` ×6 ・`internal/testutil/dbtest`）のまま。**G304 が 1 件増えた**（`internal/infra/log/log.go` の `os.OpenFile(file, …)`。`logging.file`＝`config.ValidateDataPath` で検証済みのパスであり、lumberjack が元から同じパスを開いている ⇒ M53-01 の G304 と同じ扱い＝偽陽性）。⇒ gosec を常設にするとき G301 ／ G306 を足す前提（M53-01 §4）は満たされた。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| # | 点 | 決定 |
|---|---|---|
| 1 | §9.4-1 既存データ | (b) 起動のたびに寄せる。**停止時に戻さない**（戻すと停止中ずっと読める状態に戻り、強制終了で戻す処理が走らないと経路差を作り直すため。Plan で示して承認） |
| 2 | §9.4-2 ログ | (a) 0600 |
| 3 | 旧の既定ディレクトリ ・退避先まで寄せる（レビュー 高-3 の取り込み） | **製造が (b) の範囲に含めて実装し、開発者が 2026-10-24 に承認した**（逐語＝「このままでよい (Recommended)」。中身に触らずディレクトリの 0700 で守る形。旧 DB の完全な複製が 0755 ／ 0644 で残るため） |

### §3-2 推測で進めた点（指示書 §9.2）

- 名前（`fsperm` ・`Tighten` ・`TightenSQLite` ・`TightenExisting` ・`TightenLegacy` ・`tightenExistingData` ・`permtest`）と警告の文言。
- データディレクトリそのものを寄せるのは既定のデータディレクトリのときだけ。移行で複製するファイルは `& 0600`（実行ビットは落ちる）。
- `os.MkdirAll` は途中の全階層に同じ権限を使う。⇒ Linux で `~/.local/share` 自体が無い環境では、アプリがそれを 0700 で作る（従来 0755）。既に在る親は変えない。

## §4 設計担当が未把握の残課題・申し送り

- **§4-1 開発者の手動確認（指示書 §7.1-4）は合格した**（2026-10-24。`make build-windows` の exe を**既存のデータ**に対して起動し、今までどおり起動して既存のデータが見えた。逐語＝「buildしローカルで動作確認できました」）。macOS は確かめていない（「確かめられる場合」）。製造は Linux のコンテナ（root ・umask 022）で新規と既存の両方を実走して確かめた（完了報告 §5.4）。
- **§4-2 followup を閉じる候補**: `security-datadir-permissions`（§1-1 ・§1-2）・`datadir-migrated-dir-perm-differs-from-fresh-install`（§1-1 の最後）・`datadir-copytree-drops-dir-permissions`（複製のディレクトリは 0700 に統一、ファイルは元の権限 `& 0600`。**元の権限は保たない形で閉じる**）。既存行の更新（状態を「解決済み＝M53-04」へ）。
- **§4-3 ログのディレクトリだけ経路差が残る**（レビュー 低-1。不採用）。新規は 0700、更新した環境の既存のディレクトリは 0755 のまま（中のファイルは 0600）。見えるのはファイル名だけ。寄せるなら「既定の `logs/` のときだけ」とする案がある。新規登録の候補（スラッグ案 `log-dir-perm-not-tightened-on-upgrade`・優先度 低）。
- **§4-4 lumberjack が自分でディレクトリを作る経路**: 実行中にログのディレクトリが消えたときだけ、lumberjack v2.2.1 の `openNew` が `os.MkdirAll(dir, 0755)` を呼ぶ。依存の中であり、通常の起動では `log.Init` が先に作るため通らない。登録は不要と考える（設計卓の判断）。
- **§4-5 リリースノートの原稿（1 行）**: 「macOS ・Linux で、データの置き場（DB ・バックアップ ・ログ）を、ほかのユーザーから読めない権限で作るようにしました。今あるデータも起動時に同じ権限へそろえます（Windows は変わりません）。」
- **§4-6 停止時記録の原稿**: なし（往復上限に達していない）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 9fa3186 -- web/ migrations/ docs/design/ docs/handover/followup-backlog.md go.mod go.sum` が空。
- 新規のコードファイル（14 本）はすべて `+` だけ（`git diff --numstat --diff-filter=A 9fa3186` の deletions 0）。
- `internal/config` は変えていない（`config.toml` の権限は §1.3 のとおりスコープ外）。
- 段 (ii)：Go の ok パッケージは基準値 +1（`fsperm`）・Vitest 3511 ・E2E 487 は基準値と同数。

## §6 CHANGE 起票のたたき台

- `DES-002` §6（データ永続化）に 1 行：「アプリが作るディレクトリは 0700、ファイルは 0600 とする（macOS ・Linux。Windows は ACL で決まり対象外）。SQLite の DB は作った直後に 0600 へ寄せ、-wal ・-shm は本体の権限を継ぐ。起動のたびに、既定のデータディレクトリ ・告知 ・`snapshots/` ・ログ ・移行前のディレクトリとその退避先を同じ権限へ寄せる（寄せられなければ警告して続ける。停止時に戻さない）。値の正本は `internal/infra/fsperm`。」
- `DES-002` §10 の `NFR106` の行に「データの置き場は本人だけが読める権限（§6）」を足すかは設計卓の判断。
- 番号は起票時に registry で採番。マイグレは作っていない。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **値を定数へ寄せたときは、テストの期待値を定数で書かない。** 定数を元の値へ戻す破壊確認で、期待値も一緒に動いて大半のテストが緑のまま通った（19 本中 16 本）。期待値はリテラル（`permtest.WantDir` ／ `WantFile`）で持つ。**破壊確認は「書いたテストが本当に壊れを見るか」の検査として効いた。**
- **「アプリが持つファイル」の全数を、作成の関数だけで数えると漏れる。** リネームで生まれる置き場（移行の退避先 `<旧名>.migrated-*`）は `MkdirAll` も `WriteFile` も通らないため、関数名でも権限の値でも引けない。作る経路に加えて、`os.Rename` の行き先も数えること（レビュー 高-3）。
- **root の環境では「権限を変えられない」を本物では作れない。** 関数変数への注入と、`ENOTDIR` を返す配置（親の位置に通常ファイル）の 2 つで作った。
