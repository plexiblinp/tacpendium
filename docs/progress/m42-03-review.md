# M42-03 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M42-03-manual-backup-and-in-app-restore.md` v1.0.4 |
| チェックリスト | `docs/instructions/reviews/M42-03-review-checklist.md` v1.0.4 |
| 対象範囲 | `b2b1510..bb36330`（ブランチ `claude/keen-cerf-jt8e8t`・7 コミット・50 ファイル +3967 / −108） |
| 完了報告 | `docs/progress/M42-03-completion-report.md`（§7・§9・§10 は Phase C/D で埋める前提の状態） |
| レビュー日 | 2026-09-26 |

## 総評

最重要ゲート（戻す前の DB を捨てない ／ 開けないファイルへ差し替えない ／ 利用者にファイル操作をさせない ／ 取る・戻すを二重に書かない ／ 版 0 で「戻す → 失敗」を繰り返さない）は、コードの上ではすべて満たしている。チェックリスト §9 の重大はゼロである。手動の世代は種類ごとに整理しており、自動と互いを消さない。`pruneKind` は自動・手動以外を受けない。VAL-B01 の検査は要求時と再起動時の 2 回掛かる。版 0 は `StateUnversioned` として分け、開発者が承認した「戻す → 脇へ移して空で起動 → 問えなければ止まる」の順どおりに実装している。破壊確認も 3 本ある。
一方で、この差分で足した・変えたコメントのうち 3 か所が実装と食い違っている（`snapshot.Restore` の fsync と set-aside、`ApplyRestore` の ErrRollbackFailed、`prepareSchema` の不変条件）。本プロジェクトの較正に従い、これらは「高」に置いた。ほかに、指示書 §5 の 1 行（アプリ内リストアで古い版を選ぶと再起動でマイグレが当たる）に専用のテストが無い。段 (ii) の常設の検査の記録も欠けている。

## 設計準拠性レビュー結果

### チェックリスト §1 設計・パターンとの照合

| 項目 | 評価 | 所見 |
|---|---|---|
| バックアップが `snapshots/` に作られ、自動の整理で消されない。手動の世代が保たれる | ◎ | `take(…, KindManual)` は `manual-v` 接頭辞で作る。`pruneKind(ctx, dir, kind, keep)` は種類ごとに数える（`internal/infra/snapshot/snapshot.go:146-235`）。`ManualGenerations = 5` は定数 1 か所にある（同 :31。N-4 の要望を満たす）。`TestTakeManual_GenerationsAreIndependentOfAuto` あり |
| 一覧に自動・手動が出て、新しい版は選べない（VAL-B02） | ◎ | `ListAll` → `Restorability`（`internal/service/backup/service.go:46-55`）。版 0 も `noVersion` として選べない。画面は `RadioGroupItem disabled={!b.restorable}` で止めている |
| 差し替え前の退避（VAL-B03）／ 開けないファイルへ差し替えない（VAL-B01） | ◎ | 退避は M42-02 の `Restore` をそのまま使う（`moveTrio` へ寄せただけ）。`Verify` は `RequestRestore`（service.go:213）と `ApplyRestore`（service.go:267）の 2 回掛かる。`Find` は区切り・`..`・正規表現に当たらない名前・非通常ファイルを拒む（snapshot.go:302-317） |
| 確認の文面 4 点 | ◎ | `RestoreBackupDialog.tsx:186-193`。E2E が 4 点すべてを文字列で確かめている |
| M42-02 の関数を使い、二重に書いていない | ○ | 手動は `take` を `Take` と共有する。戻すのは `snapshot.Restore` だけである。`vacuumToTemp` は新しい関数だが、中身は既存の `vacuumInto` を呼ぶだけである。ただし高-1 の fsync の欠落はこの新しい分岐にある |
| 実バイナリで「バックアップ → 変更 → リストア → 再起動 → 戻っている」 | ○ | 完了報告 §4-4 にログ・スクリーンショット 7 枚・PID 不変・ポート不変がある。Windows は §4-6 に手順付きで `確認不能`（N-3 で OK） |
| 版 0 で「戻す → 失敗」を繰り返さない。承認された直し方どおりか。問い合わせを促さないか | ◎ | `inspect.go` の判定が `StateUnversioned` に変わり、マイグレを当てなくなった。`handleUnversioned`（`cmd/tacpendium/startup_schema.go:185-236`）は完了報告 §0 の承認内容どおりである。`pickRestoreCandidate` は版 0 を常に除く。`TestPrepareSchema_UnversionedDoesNotLoop` は実 golang-migrate で 2 回起動し、バイト列不変・`snapshots/` 空を確かめている。文面テストには新しい文面 10 本が足されている（高-3・低-1 を参照） |
| CHANGE-242 と as-built の差が書かれているか | △ | 完了報告 §6 に 4 行で書かれている（起動時の判定の差を含む）。設計伝達レポート（`/design_handover_report M42-03`）は未作成で、Phase D の予定である（中-4） |

### チェックリスト §2 既存挙動の温存

| 項目 | 評価 | 所見 |
|---|---|---|
| LAN 共有中の影響の実査 | ○ | 本環境に LAN の IPv4 が無い。そのため local モードで、パスワード有効・cookie 別の 2 クライアントを使って観測している（§4-5）。代わりに観測した根拠（部品が同じ）も書かれている。実 LAN は手順 §4-6-7 で開発者へ回した |
| 二重起動の検出と再起動の方式が衝突しない | ○ | 再起動の周回では `detectRunningInstance` を呼ばない（`main.go:328-336`）。同じプロセスが listener を閉じてから張り直す |
| `settings.data.notImplemented` の残り | ◎ | 私の走査も完了報告 §5 と一致した。ja/en ともキーは削除済みである。残る語はコメント 1 か所（経緯）と、否定のテスト 1 か所だけだった |
| マイグレ・seed・スキーマ・依存の変更 0 | ◎ | `git diff --stat b2b1510` に `migrations/`・`character_data/`・`go.mod`・`go.sum`・`web/package.json` は無い |

### チェックリスト §3 テストの妥当性

| 項目 | 評価 | 所見 |
|---|---|---|
| 指示書 §5 の各行にテストがあるか ／ 破壊確認 | △ | 「古い版のものを選ぶと再起動でマイグレが当たる」の行に、アプリ内リストアの経路（`ApplyRestore` → `prepareSchema` の pending）を通すテストが無い。完了報告 §4-2 も「専用のテストは足していない（Phase C で見直す）」と認めている（中-1）。破壊確認は 3 本が逐語で貼られている |
| 版 0 の繰り返しのテスト | ◎ | `startup_unversioned_test.go` の 5 本 |
| 全数テストの件数が逐語か | ○ | Go は pass 2091 / fail 0 / skip 7（`EXIT=0`）、`ok` 64。Vitest は 1 回目 `EXIT=2`（原因と修正コミットあり）→ 3117/3117（`EXIT=0`）。E2E は 401 passed（`EXIT=0`）・`✘` 0 行。ただし常設の検査の全数は記録が欠けている（中-2） |
| E2E の期待値を変えた箇所 | ◎ | 既存の期待値の変更は 0 件（完了報告 §4-2） |

私が行った再実行（ファイルは変更していない）の結果は次のとおり。
- `go test ./internal/infra/snapshot/ ./internal/service/backup/ ./internal/api/backup/ ./cmd/tacpendium/ ./internal/infra/migration/ ./internal/infra/log/`：全 `ok`。
- `pnpm exec vitest run src/features/backup src/features/config/SettingsSectionData.test.tsx src/pages/SettingsPage.test.tsx src/lib/query-keys.invalidation.test.ts`：`EXIT=0`、Test Files 6 passed、Tests 62 passed。
- `bash scripts/check-artifact-integrity.sh`：`EXIT=0`・違反なし。
- `bash scripts/check-md-emphasis.sh docs/progress/M42-03-completion-report.md`：検出 0 行・`EXIT=0`。
- `bash scripts/check-enum-sync.sh`：ベースラインどおり。

### `git diff --stat b2b1510` の deletions の確認（`E-225`）

新規ファイルは 31 本（`--diff-filter=A`）。どれも deletions は 0 だった。deletions がある 11 ファイルはすべて既存ファイルの修正である（`main.go` 15・`startup_schema.go` 2・`tray_windows.go` 3・`inspect.go` 3・`inspect_test.go` 3・`snapshot/doc.go` 2・`snapshot.go` 57・`SettingsSectionData.tsx` 9・`en.json` 3・`ja.json` 3・`SettingsPage.test.tsx` 8）。`snapshot.go` の 57 行は `Take` / `Prune` / `List` / `Restore` を種類別の内部関数へ寄せたものである。既存の公開 API（`Take`・`List`・`Prune`・`Restore`・`LatestAtMost`・`HasPreRestore`）は残っている。消えたテストは無かった（`inspect_test.go` は改名 1 本と期待値の変更だけ）。

### 段 (ii) の充足（`rules-work-map.md` §1.1・§2.4）

触った面は Go のサービス層・API・infra・model・cmd と、画面・E2E である。このため、段 (ii) の Go 全数・Vitest 全数・E2E 全数・常設の検査の全数が要る。前の 3 つは `EXIT=` と件数付きで揃っている。常設の検査は `gofmt`・`go vet`・`make check-windows`・`tsc`・`check-import-order.sh`・`check-enum-sync.sh`・`check-browser-storage-keys.sh` だけである。1 本目に置くはずの `check-artifact-integrity.sh` と、`rules-machine-checks.md` の表の残りの記録が無い（中-2）。

## 設計準拠性以外の指摘事項

- セキュリティ：パスワードを設定していない状態では、`POST /api/backups` を他のサイトからの単純な POST（フォーム送信）で叩ける。6 回叩けば、利用者の手動バックアップ 5 世代が今のデータの複製で押し出される（中-3）。パスワード有効時は cookie が `SameSite=Strict`（`internal/api/auth/cookie.go:32`）なので当たらない。§10 の「セキュリティ関連の自己判断」に当たるため、開発者の判断を求める。
- 規約：`kindOfPrefix` の `"pre-restore-v"` が定数を使わずリテラルで書かれている（低-3）。
- 命名・構成・依存：新規依存 0。`BackupApiError` は `PresetApiError` と同じ流儀であり、`queryKeys.backups` は台帳のテストへ登録してある。`fmt.Println` / `console.log` の残りは 0 件。エラーは wrap している。公開 API に godoc がある。

## 推奨修正（優先度別）

### 高（M42完了前に修正必須）

**高-1　`snapshot.Restore` の godoc が実装と食い違い、-wal を伴う戻す元の分岐で fsync が抜けている**
- 該当：`internal/infra/snapshot/snapshot.go:338-343`（godoc）、`:363-368`（分岐）、`:479-495`（`vacuumToTemp`）。
- 食い違い (a)：godoc は「スナップショットを一時ファイルへ複製 → fsync」と書く。しかし `hasWAL(snap.Path)` の分岐は `vacuumToTemp` を通り、一時ファイルを `Sync()` しないまま `os.Rename(tmp, dbPath)` へ進む。`copyToTemp` の分岐（`:649`）だけが fsync する。
- 食い違い (b)：godoc は「pre-restore- / set-aside- を選んだとき」と書く。しかし set-aside は常に版 0（`handleUnversioned` は `d.setAside(ctx, dbPath, 0)`＝startup_schema.go:227）なので `Restorability` が `noVersion` を返し、選べない。存在しない経路を書いている。
- 何が起きるか：`pre-restore-*` に `-wal` が付いたものを選ぶと、元の DB を退避して rename した直後に電源が落ちうる。そのとき DB の場所には未同期のファイルが残る。場所は空ではないので、`HasPreRestore` のガードに当たらない。後任が (b) を読むと、set-aside から戻せる前提で次のサブ（`set-aside-unversioned-recovery`）を組みうる。
- 修正案：`vacuumToTemp` の最後で一時ファイルを開き直して `Sync()` する。`copyToTemp` と同じ扱いにする。godoc の (b) は「pre-restore- を選んだとき（set-aside は版 0 のため選べない）」へ直す。

**高-2　`ApplyRestore` の godoc が ErrRollbackFailed を「DB の場所が空」と言い切り、画面は M42-02 の契約「データは元のままと言わない」を守っていない**
- 該当：`internal/service/backup/service.go:244-246`、`:275-279`。`web/src/features/config/SettingsSectionData.tsx`（`LastRestoreNotice` の `failedHead`＝「データは戻す前の状態のままです」）。
- 根拠：`snapshot.ErrRollbackFailed` の godoc（snapshot.go:99-102）は「呼び手は『データは元のまま』と言ってはならない」と定めている。しかし `ApplyRestore` は `errors.Is(rerr, snapshot.ErrRollbackFailed)` を見ずに `FailureRestore` へ畳む。`moveTrio` は `.db` → `-wal` → `-shm` の順に動かす。たとえば `.db` の rename は元へ戻せたが `-wal` を戻せなかった場合、DB の場所に `.db` はあるのに WAL の分が snapshots/ に残る。この形は起動を止めず、画面は「元のまま」と表示する。godoc の「DB の場所が空」はこの形を書いていない。
- 修正案：`Outcome` に `RolledBack bool` を足すか、`FailureKind` に `restorePartial` を足す。ErrRollbackFailed のときは、画面に「データは消えていません。『戻す前のデータ』として一覧に残っています」の系統を出す（ファイル操作を求めない文面にする）。godoc は「空とは限らない」ことを含めて直す。
- 注記：通常の再起動の周回では、前の周回がプールを閉じて `-wal` が畳まれている（完了報告 §4-4 の実測）。このため起こりにくい。しかし契約違反の記述をそのまま残すと複製されるため「高」に置く。

**高-3　`prepareSchema` の不変条件のコメントが、版の記録なしの分岐を足した後も旧のまま**
- 該当：`cmd/tacpendium/startup_schema.go:65-66`。
- 内容：「restored を立てた後に再び『新しい / dirty』なら問わずに止まる」。実装は `StateUnversioned` でも `restored` を立てる（:147）。戻した後に再び `StateUnversioned` なら `stillIncompatibleMessage` で止まる（:137-142）。さらに、脇へ移した後は判定をやり直さずに `migrate` を直接呼ぶ（:235）。どちらもこの節に書かれていない。
- 修正案：「新しい / dirty / 版の記録なし」へ直し、「版の記録なしで［空のデータで起動］を選んだときは、判定をやり直さずに新規としてマイグレする（スナップショットを取らない。脇へ移した DB が残るため）」を 1 行足す。

### 中（M43着手と並行可）

**中-1　指示書 §5「古い版のものを選ぶと再起動でマイグレが当たる」の、アプリ内リストアの経路のテストが無い**
- 該当：`cmd/tacpendium/`（`ApplyRestore` と `prepareSchema` の結線は `main.go:366-383`）。
- 現状：`TestPrepareSchema_UnversionedRestoresCandidate` と M42-02 の `TestPrepareSchema_NewerYesRestoresThenMigrates` で代用しているが、どちらも起動時の候補選びの経路である。
- 修正案：`cmd/tacpendium` に 1 本足す。実 golang-migrate で最大版より 1 つ古い `manual-v<max-1>-*.db` を作り、`backupsvc.ApplyRestore` → `prepareSchema(defaultSchemaDeps 相当)` を順に呼ぶ。そして、`schema_migrations` が最大版になっていることと、`v<max-1>-*` の自動スナップショットができていることを確かめる。

**中-2　段 (ii) の常設の検査の記録が欠けている**
- 該当：完了報告 §4-1。
- 内容：`rules-work-map.md` §2.2 は `check-artifact-integrity.sh` を 1 本目に、`rules-machine-checks.md` の表の全数（リリース系 4 本を除く）を求めている。完了報告にあるのは 7 本だけで、`check-artifact-integrity.sh` の記録が無い。私が回した結果は `EXIT=0`・違反なしだったが、製造側の記録として残っていない。
- 修正案：Phase C の後の段 (ii) を回し直すときに、表の全数を `EXIT=` 付きで §4-1 へ貼る。`check-md-emphasis.sh`（`D-761`）の結果も §10 へ貼る（私の実行では 0 行）。

**中-3　パスワード無効時、他のサイトからの単純な POST で手動バックアップの世代を押し出せる（要・開発者判断）**
- 該当：`internal/api/backup/handler.go:53-67`（`Create` は本文不要）・`:70-74`（`Restore` は `c.Bind` なのでフォーム本文も受ける）。
- 想定：利用者が別のサイトを開いたとき、そのページが `http://127.0.0.1:<port>/api/backups` へフォームで 6 回 POST する。すると `ManualGenerations = 5` の手動バックアップが、今のデータの複製で押し出される（CORS は応答の読み取りを止めるだけで、送信は止めない）。`Restore` はファイル名（UTC 秒まで）を推測する必要があるため、成立しにくい。ブラウザ側の Private Network Access の制限で止まるかどうかはブラウザ依存であり、判断できない。
- 修正案（どれを採るかは開発者が決める）：(a) 3 本の POST で `Content-Type: application/json` 以外を 415 で拒む（画面の `request()` は既に JSON を送っている）。(b) `Origin` を許可リストと照合する。(c) 既存の方針（CHANGE-116）のまま据え置き、判断を記録する。

**中-4　progress-log の索引行・設計伝達レポート・完了報告 §7 / §9 / §10 が未作成**
- 該当：`docs/progress/progress-log.md`（差分なし）、`docs/handover/design-reports/`（差分なし）、完了報告 §7・§8 の末尾・§9・§10 の「（Phase C/D で埋める）」。
- 内容：`/implement_plan_full` の Phase B の時点としては想定どおりである。ただしチェックリスト §6 は完了承認の条件にしている。取り込みの手番で必ず埋めること。§9 の原稿 2 行（`snapshot-pre-restore-unbounded`・`set-aside-unversioned-recovery`）は必須 5 フィールドを満たしており、設計伝達レポート §4 へ写せる形になっている。

**中-5　版の記録なしで［空のデータで起動］を選んだ後、マイグレに失敗したときの振る舞いが報告・テストに無い**
- 該当：`cmd/tacpendium/startup_schema.go:235`（`return false, d.migrate(ctx, dbPath)`）。
- 内容：この `migrate` の失敗は `rollBackFailedMigration` を通らず、生のエラーで止まる。次の起動は新しい空の DB を dirty（または pending）として扱う。脇へ移したデータは残るので、データを失う経路ではない。しかし、利用者に出る文面が M42-02 の案内の系統から外れる。
- 修正案：失敗時に `startupGuidance`（原因ごとの手順と、「元のデータは snapshots に残っている」旨）で包む。あわせて、完了報告 §6 の起動時の判定の行へ 1 文足す。

### 低（将来対応）

**低-1　完了報告の件数が実数と 2 か所ずれている（`E-220` / `E-236`）**
- 完了報告 §3-3 の「`TestGuidanceMessages_NoFileOperationsAndBilingual` に新しい文面 11 本を足した」は、実数 10 本である（`startup_schema_test.go` の差分：`unversionedRestoreQuestion` 1 ＋ `setAsideQuestion` 1 ＋ `unversionedMessage` 3 ＋ `setAsideFailedMessage` 5）。
- 付録 A の見出し「本サブで足した・変えたもの。47 キー」と §8 の「付録 A の 47 キー」は、実際には追加 45 ＋ 値の変更 1 ＝ 46 である。表の 47 行目は値を変えていない `settings.data.restore` である。
- 修正案：「10 本」へ直す。見出しは「足した 45・変えた 1・参考に載せた 1（`settings.data.restore`）」の形にする。

**低-2　`LastRestoreDTO.Backup.restorable` が常に `true` になる**
- 該当：`internal/api/backup/dto.go`（`toLastRestoreDTO` が `toDTO(o.Info, true, backupsvc.ReasonNone)`）。`Failure = notRestorable` でも `restorable: true` を返す。
- 修正案：`Restorability` の結果を渡すか、フィールドを省く。

**低-3　`kindOfPrefix` のリテラル `"pre-restore-v"`**
- 該当：`internal/infra/snapshot/snapshot.go:87`。ほかの 3 種類は定数で書かれている。
- 修正案：`preRestorePrefix + autoPrefix` か、専用の定数にする（`AGENTS.md` §4 共通のマジックストリング）。

**低-4　再起動の要求から `quit` までの 300 ms の間にトレイの「終了」を押すと、終了せずに再起動する**
- 該当：`cmd/tacpendium/main.go:295-301`（`run` は quit の出どころを問わずに `rs.pending()` を返す）。
- 内容：利用者の意図とずれるが、データは失わない。
- 修正案：トレイの「終了」の経路で要求を取り消す印を立てるか、仕様として完了報告に書く。

**低-5　再起動で同じポートを取れず別ポートへ落ちたとき、画面は 60 秒待ってから「ページを再読み込み」を出すだけになる**
- 該当：`main.go:490-507`、`restart-wait.ts`。
- 内容：読み込み直しても旧ポートへ行くため、つながらない。起こりにくい。
- 修正案：説明書（M42-05）への申し送りに「つながらないときはトレイから開き直す」を足す。

**低-6　`Verify` が `-wal` を伴う退避を読み書きの接続で開き、退避したファイルの本体を書き換える**
- 該当：`snapshot.go:427-432`。
- 内容：論理的な内容は変わらないとコメントにある。ただし、「退避は 1 バイトも書き換えない」系の説明（`SetAside` の godoc 等）と並ぶと誤読されうる。
- 修正案：`Restore` の godoc か `doc.go` に「pre-restore を選んで検査・複製すると、その WAL は本体へ畳まれる」を 1 行足す。

## 良かった点

- 着手前に版 0 の繰り返しを HEAD で再現し、`pre-restore-*` が 1 → 2 → 3 と増える出力を貼ってから直している。原因（`000001` の `CREATE TABLE` に `IF NOT EXISTS` が無い）まで特定している。
- 「戻す印をファイルに書かない」判断の理由（強制終了の後、何日も後に思いがけず戻る経路を作らない）が、失わない側に倒す指示書 §9.3 の精神に合っている。
- `Restore` の複製を退避より前に置く M42-02 の順序を、-wal の分岐でも崩していない（fsync の件は高-1）。
- 破壊確認を 3 本用意した（退避を外す・判定を旧へ戻す・ログの出力先を閉じない）。どれも赤の出力を逐語で貼り、`cmp` で書き戻しを確かめている。
- 1 回目の `make test-web` の赤を隠さず、原因（`test-web-related` に `query-keys.ts` を渡していなかった）と教訓を書いている。
- Windows の `WM_QUIT` が残る件（同じスレッドで次の `RunTray` がすぐ抜ける）を読み筋で見つけ、`PeekMessageW` で捨てる対処と、実機での確認手順（§4-6-5 (a)）を添えている。
- `log.Init` の呼び直しでファイルハンドルが漏れる件を、`/proc/self/fd` で確かめるテストで固定している。
- 画面の文言・起動時の文面を付録に全文で並べ、M42-05 へそのまま渡せる形にしている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- Windows の再起動の見え方（トレイの付け直し・`WM_QUIT` の除去）と、実際の LAN（別の PC）での見え方は確認していない（完了報告 §4-6 の手順で開発者が確かめる）。
- E2E 全数は回していない（指示により不要）。
- 不明：中-3 がブラウザ側の Private Network Access の制限で実際に止まるかは、ブラウザの版に依存するため判断できない。
- 不明：SQLite の `VACUUM INTO` が出力ファイルを fsync するかは、本レビューでは確かめていない。高-1 は「コードとして明示の fsync が無く、godoc と食い違う」ことを根拠にしている。

## 取り込み結果（自動トリアージ）

製造（`/implement_plan_full` Phase C）が各指摘の採否を決めた。修正はコミット `1758f62`。「高」の不採用は 0 件である。

| ID | 優先度 | 採否 | 理由 ／ 何をしたか |
|---|---|---|---|
| 高-1 | 高 | 採用 | `vacuumToTemp` の最後で一時ファイルを fsync する（`syncFile`）。`Restore` の godoc を直した。(a) 置く前に必ず fsync する。(b) set-aside は版 0 のため選べない。(c) 畳むと戻す元の WAL が本体へ畳まれうる |
| 高-2 | 高 | 採用 | `FailureRollbackFailed`（`"rollbackFailed"`）を足した。`snapshot.ErrRollbackFailed` のときはこれを返す。画面は「リストアが途中で止まりました。データは消えていません。戻す前のデータは「…」フォルダに残しています。」を出し、「元のまま」と言わない。`ApplyRestore` の godoc は「DB の場所は空とは限らない」ことを含めて直した。テストは `TestApplyRestore_RollbackFailureIsDistinguished` と Vitest の 1 本 |
| 高-3 | 高 | 採用 | 不変条件のコメントを「新しい / dirty / 版の記録なし」に直した。「［空のデータで起動］では判定をやり直さずに新規としてマイグレする」を足した |
| 中-1 | 中 | 採用 | `TestInAppRestore_OlderBackupIsMigratedOnRestart` を足した（`cmd/tacpendium/inapp_restore_test.go`。実 golang-migrate で `ApplyRestore` → `prepareSchema`。版が最大版になること・`v<max-1>-*` と `pre-restore-v<max>-*` ができることを確かめる） |
| 中-2 | 中 | 採用 | Phase C の後の段 (ii) を回し直すときに、`rules-machine-checks.md` の表の全数を `EXIT=` 付きで完了報告 §10 へ貼る |
| 中-3 | 中 | 不採用（開発者の判断へ回す） | `AGENTS.md` §10「セキュリティ関連の自己判断」に当たるため、製造では決めない。既存の書き込み系 API（コンボ・タグの削除など）も同じ条件（パスワード無効・他のサイトからの単純な POST）で叩ける。手動バックアップだけが新しく危ういわけではない。完了報告 §9 に停止時記録の原稿を置き、開発者の判断事項として報告する |
| 中-4 | 中 | 採用 | Phase D で `progress-log.md` の索引行・設計伝達レポートを作り、完了報告 §7〜§10 を埋める（本手番の工程どおり） |
| 中-5 | 中 | 採用 | 脇へ移した後のマイグレの失敗を `startupGuidance`（`freshAfterSetAsideFailedMessage`＝「元のデータは消えていません。「…」フォルダに残しています。しばらく待ってから、もう一度起動してください。」）で包んだ。テストは `TestPrepareSchema_UnversionedSetAsideThenMigrateFailsIsGuided`。文面の禁止語テストにも足した |
| 低-1 | 低 | 採用 | 完了報告の件数を直す（文面 10 本 ＋ 中-5 の 1 本＝11 本。付録 A は「足した 46（高-2 の 1 を含む）・変えた 1・参考 1」） |
| 低-2 | 低 | 採用 | `toLastRestoreDTO` は、`notRestorable` のとき `restorable: false` を返す |
| 低-3 | 低 | 採用 | `kindOfPrefix` を `preRestorePrefix + autoPrefix` にした |
| 低-4 | 低 | 採用 | トレイの「終了」は `restarter.cancel()` で要求を取り消してから `quit` する。テストは `TestRestarter_CancelDropsTheRequest` |
| 低-5 | 低 | 採用（申し送り） | 説明書（`M42-05`）への申し送りに「再起動の後につながらないときは、トレイの『ブラウザで開く』で開き直す」を足す（完了報告 §8） |
| 低-6 | 低 | 採用 | `Restore` の godoc に「畳むと戻す元の WAL が本体へ畳まれうる（`Verify` も同じ）」を書いた |

- 再レビューの往復：0 回（初回のみ。上限は 2 回）。
