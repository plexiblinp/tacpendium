# 設計伝達レポート（例外レポート） — `M42-03`（設定画面の手動バックアップとアプリ内リストア）

| 項目 | 内容 |
|---|---|
| **対象** | **親チャット（設計卓）** |
| **発信** | 製造担当 Claude Code（2026-09-26 初版 ／ **2026-09-26 改訂①＝開発者の実機確認（Windows・LAN）で全項目問題なし。§4-2 を更新**） |
| **指示書** | `docs/instructions/M42-03-manual-backup-and-in-app-restore.md` **v1.0.4** ／ チェックリスト `docs/instructions/reviews/M42-03-review-checklist.md` v1.0.4 |
| **実装コミット** | ブランチ `claude/keen-cerf-jt8e8t`（push 済み）／ 着手基点 `b2b1510`。主なコミットは `d19ee7a`（snapshot）・`dc4915e`（版 0）・`e5d9396`（API と再起動）・`ce2da55`（画面）・`1c2e9f2`（E2E）・`8d818b5`（台帳テスト）・`1758f62`（レビュー指摘の取り込み）。そのほかは文書のみ |
| **関連** | 完了報告 `docs/progress/M42-03-completion-report.md` ／ レビュー `docs/progress/m42-03-review.md` ／ `docs/change-notes/CHANGE-242-notification.md` |
| **レビュー集計** | 高 3 / 中 5 / 低 6 ＝ 全 14 件・採用 13 / 不採用 1（中-3。開発者の判断へ回した）・「高」の不採用 0 件・再レビュー往復 0 回（上限 2） |
| **源泉** | 完了報告、レビュー報告書、CHANGE-242、指示書、同じセッションで実装したときの知識（開発者との Plan のやり取りを含む） |
| **CHANGE / マイグレ / 依存** | CHANGE の新規採番なし（242 は起票済み）／ マイグレ 0 本 ／ 新規依存 0 件 ／ `docs/design/` の差分 0 行 ／ `followup-backlog.md` の差分 0 行 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。

- §2 は 1 件である（戻す先の「印」をファイルではなくメモリに置いた）。
- 最重要は §1-1（起動時の判定の変更）と §1-2（API の as-built）である。どちらも `DES-002` へ反映が要る。
- 次に §4-1 を見てほしい。開発者の判断を要するセキュリティの件（`backup-api-cross-site-post`）と、§J の原稿 3 件がある。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1. 起動時の判定に「版の記録なし」を足した（`DES-002` §6.2・§6.3.1。指示書 §3.3-8・§7.1-7）

- `migration.Inspect` に `StateUnversioned` を足した。版の記録（`schema_migrations` の行）が無いのに利用者の表が在る DB は、M42-02 では `StatePending`（版 0）だった。
  - 実装は `internal/infra/migration/inspect.go`。テストは `TestInspect_NoVersionButTablesIsUnversioned`（旧名 `…IsPending` を改名し、期待値を変えた）。
- この DB へはマイグレを当てない。着手前の HEAD では、`000001` の `CREATE TABLE`（`IF NOT EXISTS` 無し）が既存の表と衝突して必ず失敗していた。そこへ M42-02 の「その場で戻す」が重なり、起動のたびに `pre-restore-*` が 1 つずつ増えていた（3 回起動で 1 → 2 → 3 を実測）。
- 起動時の流れ（`cmd/tacpendium/startup_schema.go` の `handleUnversioned`）。開発者の決定（2026-09-26）で、最初の推し「止めて案内するだけ」から改めた。
  1. 確認を出せる環境（Windows）で、戻せるバックアップ（自動・版 1 以上）があれば「〈日時〉のバックアップに戻して起動しますか？」を問う。［はい］なら戻し（今の DB は `pre-restore-v0-*`）、判定をやり直す。
  2. 候補が無い、または［いいえ］なら「今のデータを脇へ移して、空のデータで起動しますか？」を問う。表題は `Tacpendium: 空のデータで起動しますか？ / Start with empty data?`。
     - ［はい］なら、DB の 3 つ組を `snapshots/set-aside-v0-<UTC 日時>.db{,-wal,-shm}` へ rename する（1 バイトも書き換えない・自動では消さない）。その後、判定をやり直さずに新規としてマイグレする。やり直さない理由は、以前の `pre-restore-*` が在ると「DB が無く pre-restore が在れば止まる」ガードに当たるためである。
     - ［いいえ］なら何も書かずに止まる。
  3. 確認を出せない環境では、何も書かずに止まる（M42-02 の方針と同じ）。
  4. 脇へ移した後に空のデータの準備（マイグレ）に失敗したら、案内で止まる（`freshAfterSetAsideFailedMessage`。レビュー中-5）。
- 戻す候補の選び方（`pickRestoreCandidate`）は、版 0 のスナップショットを常に除く。dirty v1 の候補に v0 が入る経路もこれで塞がる。
- 不変条件：戻すのは 1 回の起動で 1 回まで。「新しい / dirty / 版の記録なし」のどれでも、戻した後に再びそうなら問わずに止まる。
- テスト（`cmd/tacpendium/startup_unversioned_test.go`）
  - `TestPrepareSchema_UnversionedDoesNotLoop`：実 golang-migrate で 2 回起動。DB のバイト列が不変・`snapshots/` が空。
  - `…SetAsideStartsFresh`：2 回目は何もしない。以前の `pre-restore-*` が在っても止まらない。
  - `…RestoresCandidate`
  - `…DeclineRestoreThenSetAside`
  - `…SetAsideThenMigrateFailsIsGuided`
  - `TestPickRestoreCandidate_SkipsVersionZero`
- 文面 8 本（ja/en 併記・ファイル操作なし・問い合わせなし）は、完了報告の付録 B に全文がある。
- ⇒ `DES-002` §6.2 の判定の表に「版の記録なし」の行を足し、§6.3.1 に上の 1〜4 と「戻す候補から版 0 を除く」を明文化してほしい。あわせて、`snapshots/` のファイルの種類に `set-aside-v<版>-*`（自動では消さない）を足してほしい（§1-3）。

### 1-2. API（`DES-002` §4.2 の経路表へ新設 3 本）

ルートは `/api` グループの下にあり、認証の保護対象である（パスワード有効時）。登録は `internal/api/backup/routes.go`、ハンドラは `internal/api/backup/handler.go`、DTO は `internal/api/backup/dto.go` にある。JSON は camelCase。

#### 応答の実 DTO（実バイナリの `curl` の出力。パスは scratchpad を `<data>` へ置き換えた）

`GET /api/backups`（バックアップが無いとき）：

```json
{"backups":[],"folder":"<data>/snapshots","bootId":"a8a1ef22f5e090ff"}
```

`POST /api/backups` → 201：

```json
{"backup":{"id":"manual-v9-20260926-095941.db","kind":"manual","schemaVersion":9,"takenAt":"2026-09-26T09:59:41Z","sizeBytes":1421312,"restorable":true},"folder":"<data>/snapshots"}
```

`POST /api/backups/restore` `{"id":"manual-v9-20260926-095941.db"}` → 202：

```json
{"restarting":true,"backup":{"id":"manual-v9-20260926-095941.db","kind":"manual","schemaVersion":9,"takenAt":"2026-09-26T09:59:41Z","sizeBytes":1421312,"restorable":true}}
```

再起動の後の `GET /api/backups`：

```json
{"backups":[{"id":"pre-restore-v9-20260926-095942.db","kind":"preRestore","schemaVersion":9,"takenAt":"2026-09-26T09:59:42Z","sizeBytes":1515520,"restorable":true},{"id":"manual-v9-20260926-095941.db","kind":"manual","schemaVersion":9,"takenAt":"2026-09-26T09:59:41Z","sizeBytes":1421312,"restorable":true}],"folder":"<data>/snapshots","bootId":"753fa2856916849f","lastRestore":{"succeeded":true,"backup":{"id":"manual-v9-20260926-095941.db","kind":"manual","schemaVersion":9,"takenAt":"2026-09-26T09:59:41Z","sizeBytes":1421312,"restorable":true},"preRestoreId":"pre-restore-v9-20260926-095942.db"}}
```

- 値域
  - `kind`：`auto` ／ `manual` ／ `preRestore` ／ `setAside`
  - `notRestorableReason`：`newerVersion` ／ `noVersion`。選べるときは省く
  - `lastRestore.failure`：`notFound` ／ `notRestorable` ／ `unreadable` ／ `restore` ／ `rollbackFailed`
  - `lastRestore.cause`：`disk_full` ／ `permission` ／ `in_use` ／ `other`。`failure` が `restore` か `rollbackFailed` のときだけ付く
- `lastRestore` は、今の周回の起動時にアプリ内リストアを行ったときだけ付く（メモリにしか無い。次の再起動で消える）。
- `bootId` は、周回（起動・再起動）ごとに変わるランダムな 16 桁の 16 進数。画面は、これが変わること（または 401）で再起動が済んだと判断する。

#### エラー契約（全行）

| 経路 | 状況 | ステータス ＋ コード |
|---|---|---|
| `GET /api/backups` | 一覧・版を読めない | 500 `backup_list_failed` |
| `POST /api/backups` | 取れない | 500 `backup_failed` ＋ `details.cause`（`disk_full` ／ `permission` ／ `in_use` ／ `other`） |
| `POST /api/backups` | リストアの再起動を既に要求済み | 409 `restore_in_progress` |
| `POST /api/backups/restore` | 本文が読めない・`id` が空 | 400 `invalid_request` |
| 同上 | `id` が一覧に無い。区切り・「..」を含む名前、既知の 4 形に当たらない名前も含む | 404 `backup_not_found` |
| 同上 | 選べない（版が最大版より新しい／版 0） | 422 `backup_not_restorable` ＋ `details.reason`（`newerVersion` ／ `noVersion`） |
| 同上 | SQLite として開けない・`integrity_check` が ok でない（VAL-B01） | 422 `backup_unreadable`（差し替えも再起動もしない） |
| 同上 | 既に要求済み（1 周で 1 回まで） | 409 `restore_in_progress` |
| 同上 | それ以外 | 500 `restore_request_failed` |

- コード 5 種（`backup_failed`・`backup_not_found`・`backup_not_restorable`・`backup_unreadable`・`restore_in_progress`）は、`internal/model/api_error.go` と `web/src/constants/api-error.ts` に同期してある。

#### 母集団の述語

- `GET` が返すのは、`snapshots/`（DB と同じディレクトリ）直下の通常ファイルのうち、名前が `^(v|manual-v|pre-restore-v|set-aside-v)(\d+)-(\d{8}-\d{6})(?:-(\d+))?\.db$` に当たるものだけである。並びは日時（UTC）の新しい順、同じ秒なら連番の大きい順。
- 返さないもの：`-wal` / `-shm`、作業用の一時ファイル（`.restore-*` / `.write-test-*`）、名前の形に当たらないもの。
- `restore` は一覧と同じ述語で名前を解決する（`snapshot.Find`）。パスは受けない。

#### 持たせなかった分岐

- 任意のファイルを指す経路（パス・アップロード・ダウンロード）は無い（指示書 §1.3）。
- バックアップを消す経路（API・画面とも）は無い。
- 「今すぐ差し替える」経路は無い。差し替えは必ず再起動の周回で、DB を開く前に行う。
- `restore` の成功応答に再起動の結果は載らない（202 を返した後に再起動する）。結果は再起動の後の `GET` の `lastRestore` で返す。

⇒ `DES-002` §4.2 の経路表に 3 本を足し、上の DTO・エラー契約・述語を反映してほしい。

### 1-3. `snapshots/` のファイルの種類と世代（`DES-002` §6.3・CHANGE-242 §2a に足す）

| 種類 | 名前 | 世代 | 作る経路 |
|---|---|---|---|
| 自動 | `v<版>-<UTC 日時>.db` | 3（`snapshot.Generations`） | マイグレの前（M42-02） |
| 手動 | `manual-v<版>-<UTC 日時>.db` | 5（`snapshot.ManualGenerations`。定数 1 か所） | 設定画面の「手動バックアップ」 |
| 戻す前 | `pre-restore-v<版>-<UTC 日時>.db{,-wal,-shm}` | 消さない | 戻す直前（起動時・アプリ内とも） |
| 脇へ移したもの | `set-aside-v<版>-<UTC 日時>.db{,-wal,-shm}` | 消さない | 版の記録が無い DB で［空のデータで起動］ |

- 世代の整理は種類ごとで、自動と手動は互いを消さない（`pruneKind`。テスト `TestTakeManual_GenerationsAreIndependentOfAuto`）。同じ秒に 2 つ目を作るときは `-2` などの連番が付く。
- 起動時の戻す候補（M42-02）は自動だけのまま（`snapshot.List` を据え置いた）。
- 戻す元が `-wal` を伴うとき（戻す前を選んだとき）は、VACUUM INTO で一時ファイルへ畳み、fsync してから置く。そのとき戻す元の WAL は本体へ畳まれうる（論理的な内容は変わらない。レビュー高-1・低-6）。

⇒ `DES-002` §6.3 の「手動バックアップ・リストア機能」に、この表を明文化してほしい。

### 1-4. 再起動の方式（`DES-002` §6.3。CHANGE-242 §2a の「アプリが DB を差し替えて再起動する」の具体）

- 同じプロセスの中で起動し直す（開発者の決定）。`main()` は `run(boot)` を回すループである。流れは次のとおり。
  1. リストアの要求を受けると 202 を返す。
  2. 300 ms 後にトレイの「終了」と同じ `quit`（`srv.Shutdown` → `tray.Stop`）で今の周回を抜ける。
  3. defer で DB のプールを閉じる。
  4. 次の周回で、DB を開く前に `ApplyRestore` が戻す。
- 次の周回では、二重起動の判別とブラウザの起動を飛ばす。直前と同じポートを最大 5 秒待って取り直し、取れなければ従来の探索へ落とす。
- 再起動でセッション（メモリ）は消える。パスワード有効なら、全クライアントがログインし直す（実測は完了報告 §4-5）。
- 再起動の待ち（300 ms）の間にトレイの「終了」が押されたら、要求を取り消して終了する（レビュー低-4）。
- 周辺の変更：`log.Init` の呼び直しで前の出力先を閉じる。`desktop.ResetTray()` を足した。Windows では `DestroyWindow` が残す `WM_QUIT` を、ループを回したスレッドの上で捨てる（`destroyTrayOnThisThread`）。
- 実測（Linux）：要求から次の周回が待ち受けるまで約 340 ms、PID・ポートは不変。

⇒ `DES-002` §6.3 に再起動の方式として明文化してほしい（§2-1 の「印をメモリに置く」を受理する場合）。

### 1-5. 起動時のリストアの結果の扱い

- `ApplyRestore` が戻すのに失敗したら、DB は元のまま（`Restore` が元へ戻す）。通常の起動を続け、結果を `lastRestore` で画面に出す（原因ごとの手順つき）。
- 元へ戻すことにも失敗したら（`snapshot.ErrRollbackFailed`）、`failure` は `rollbackFailed` になる。画面は「データは元のまま」と言わず、「リストアが途中で止まりました。データは消えていません。戻す前のデータは「…」フォルダに残しています。」を出す（M42-02 の契約。レビュー高-2）。DB の場所が空なら、続く `prepareSchema` の「新規」のガードが空の DB を作らずに止まる。
- 差し替える前に、要求の時点と再起動の周回の 2 回、`snapshot.Verify`（`integrity_check`）を掛ける（VAL-B01）。

⇒ `DES-006` §8 の VAL-B01〜B03 の記述と、`DES-005` §5.16 の画面の説明へ反映してほしい。

### 1-6. 画面（`DES-005` §5.16「4. データ」）

- ボタンの呼び名は「手動バックアップ」「リストア」（説明書と一致させた）。
- リストアは 2 段である。まず一覧（日時・自動（更新前）／手動／戻す前のデータ／起動時に脇へ移したデータ・データの形式 v<版>）から選ぶ。選べないものは理由付きで無効。次に確認の 4 点（失われる範囲・退避していて同じ一覧から選べる・再起動する・LAN 共有中は全員に効く）を出し、「戻して再起動する」。
- 再起動の待ち合わせは最長 60 秒。過ぎたら「再起動に時間がかかっています…」と再読み込みのボタンを出す。
- 文言の全文は、完了報告の付録 A（i18n 46 キーの追加・1 キーの値の変更）。

---

## §2 契約・設計に反する独自判断

### 2-1. 戻す先の「印」をファイルではなくメモリに置いた（指示書 §3.3-4 の推しと違う形）

- 何に反したか：指示書 §3.3-4 は「稼働中のプロセスは『どれに戻すか』を**印に書いて**終わるだけにする形を推しとする」と書く（CHANGE-242 には印の形の規定は無い）。
- なぜ：再起動を「同じプロセスの中で起動し直す」形にしたため（開発者の決定）、次の周回へはメモリで渡せる。印をファイルに書くと、プロセスが強制終了されたとき、何日も後の手動起動で思いがけずリストアが走る経路ができる。そこで失わない側に倒した。
- 実装：`cmd/tacpendium/restart.go` の `restartRequest`・`restarter.RequestRestore`、`main.go` の `run` / `runOnce`（`boot.restart.restoreName`）。強制終了されたときは何も起きない。利用者は画面からもう一度選び直す。
- 裁定をお願いしたい：受理なら §1-4 を `DES-002` §6.3 へ。却下（ファイルの印が必要）なら差し戻してほしい。

---

## §3 製造の判断

### 3-1. 開発者へ確認して確定した点

| 点 | 確定内容 | 経緯 |
|---|---|---|
| 再起動の方式 | 同じプロセスの中で起動し直す | Plan の問いへの回答（推奨案どおり） |
| 版 0 の直し方 | §1-1 の 1〜3（戻せるバックアップを勧める → 空のデータで起動するかを問う → 問えなければ止まる） | 最初の推し（止めて案内するだけ）に対し、開発者から「データは消えてもいいので、とりあえず新しい版を起動できる方法はないか。後から直す余地は残したい」との要望。改めた案を開発者が承認（2026-09-26「その案で進めてください」） |
| 手動の世代数 | 5（定数 1 か所） | 指示書 v1.0.1 で確定済み（`D-974`） |

### 3-2. 推測で進めた点（指示書 §9.2）

- ボタンの呼び名（「手動バックアップ」「リストア」）と、一覧・確認の文言。
- `pre-restore-*` を一覧に「戻す前のデータ」として出し、選べるようにした（確認文 (b) の約束のため）。削除の UI・自動削除は作らない（§1.3・§4.2）。
- `set-aside-*` を一覧に出す（選べない・理由つき）。利用者に「残っている」ことを見せるため。
- 起動時の戻す候補に手動を入れない（M42-02 の振る舞いを変えないため）。
- 再起動の検知に `/api/health` を使わない。識別子を足すと、`detectRunningInstance` の `DisallowUnknownFields` で版をまたいで壊れるため（`instance.go` の注記）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1. §J の原稿（`D-838`。`followup-backlog.md` は編集していない）

| ID（スラッグ） | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| `backup-api-cross-site-post`（**新規・開発者の判断を要する**） | M42-03 ／ `docs/progress/m42-03-review.md` 中-3 | パスワード無効時、他のサイトのページから `POST /api/backups` を単純な POST で繰り返し叩くと、手動バックアップ 5 世代が今のデータの複製で押し出されうる（CORS は送信を止めない）。`POST /api/backups/restore` は `c.Bind` でフォーム本文も受けるが、ファイル名（UTC 秒まで）の推測が要るため成立しにくい。セキュリティ関連の判断（`AGENTS.md` §10）のため製造では決めなかった。既存の書き込み系 API（コンボ・タグの削除など）も同じ条件で叩けるため、手動バックアップだけの問題ではない。ブラウザの Private Network Access で止まるかはブラウザ依存で、判断できない | 開発者が対策を決める。例＝(a) POST で `Content-Type: application/json` 以外を 415 で拒む（画面は既に JSON を送る）／ (b) `Origin` を許可リストと照合する ／ (c) 据え置いて記録する。API 全体に揃えるかも含む | 2026-09-26・未着手 |
| `snapshot-pre-restore-unbounded`（**既存行の更新**） | M42-02 ／ M42-03 完了報告 §2-4 | `pre-restore-*` は自動では消さず、削除の UI も作っていない（指示書 §1.3・§4.2）。起動のたびに増える経路は §1-1 で塞いだが、利用者がリストアを選ぶたびに DB 1 つ分ずつ増える | 退避の削除の運用（残す数・画面からの削除の可否）を設計卓・開発者が決める | 2026-09-26・未着手。更新後の状態：増える条件を「利用者がリストアを選んだ回数」に絞った |
| `set-aside-unversioned-recovery`（**新規**） | M42-03 ／ 本書 §1-1 | 起動時に脇へ移した版 0 の DB（`set-aside-v0-*`）は残るが、中身を取り出す仕組みは無い（一覧では選べない）。開発者の要望「後から直す余地は残す」のうち、「残す」までを本サブで満たした | 取り出し方（例：新しい DB へ中身を移す取り込み）を設計卓が起票する | 2026-09-26・未着手 |

- 既存行 `snapshot-pending-v0-restore-loop`（M42-02 の §J 原稿）は、本サブで解消した（§1-1）。**更新後の状態＝解消（M42-03 `dc4915e`・`1758f62`）**。

### 4-2. 確認不能だった 2 点 ＝ 開発者が実機で確認済み（2026-09-26・改訂①）

- Windows での再起動の見え方：トレイのアイコンが付き直り、アプリは終わらなかった（残った `WM_QUIT` の対策が効いている）。ブラウザは新しく開かなかった。「戻す前のデータ」へ戻す・終了・起動し直しも問題なし。
- 実際の LAN：再起動の後、別の端末は次の操作でログイン画面に戻り、ログインし直すと戻したデータが見えた。
- 版の記録が無い DB の Windows のダイアログ（4-A・4-B・4-C）も、すべて意図どおりだった。
- 詳細は完了報告 §11。

### 4-3. 説明書（`M42-05`）への申し送り

- 画面の文言は完了報告の付録 A、起動時の文面 8 本は付録 B。
- 再起動の後につながらないとき（同じポートを取り直せず別のポートへ落ちた場合）は、「トレイの『ブラウザで開く』で開き直す」を載せる（レビュー低-5）。
- 版の記録が無い DB での「空のデータで起動」の意味（元のデータは `snapshots` に残る）。

### 4-4. 製造では触らなかった文書

- `docs/design/testid-convention.md`：新しい `data-testid` 17 個を「付与済み一覧」へ足す候補（`/add_e2e_spec` の手順は同ファイルの更新を求めるが、設計書のため触らなかった）。一覧は完了報告 §8。
- `docs/handover/docs-map.md`：再生成していない（`D-979`）。新しい文書は完了報告・レビュー報告・本書・`docs/progress/M42-03-shots/`（7 枚。寿命＝`M42` のクローズまで）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff b2b1510 -- migrations/ character_data/ go.mod go.sum web/package.json docs/design/ docs/handover/followup-backlog.md` は空。
- 既存の E2E の期待値は変えていない（`make e2e` 401 passed。新しい spec は `web/e2e/m42-03-backup-restore.spec.ts` の 1 本）。
- `snapshot.List`（自動だけ）と M42-02 の起動時の候補選びは据え置き（`TestPrepareSchema_NewerYesRestoresThenMigrates` などが無変更で緑）。
- `internal/infra/datadir`・`migration.Run` の差分 0。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `CHANGE-242` の射程に §1-1（起動時の判定＝`StateUnversioned`・`DES-002` §6.2・§6.3.1）を足すか、別番号で起こすか（指示書 §7.1-7 は「設計卓が受理の手番で `CHANGE-242` の射程へ足す」）。
- [ ] `DES-002` §4.2：経路 3 本（§1-2）。
- [ ] `DES-002` §6.3：ファイルの種類と世代（§1-3）・再起動の方式（§1-4、§2-1 の裁定しだい）・起動時のリストアの結果（§1-5）。
- [ ] `DES-005` §5.16：2 ボタンの形と確認の 4 点（§1-6）。
- [ ] `DES-006` §8：VAL-B01（名前だけ・2 回の Verify）／ VAL-B02（版 0 も選べない）／ VAL-B03（M42-02 の `Restore`）。
- [ ] マイグレの新規作成なし（`ls migrations/` は 18 本・最大 `000009`）。
- 番号は起票時に registry で採番する。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- `make test-web-related F=…` は、渡したファイルから import をたどってテストを選ぶ。そのため、「キーの台帳」のように対象をソースから読むテスト（`query-keys.invalidation.test.ts`）は、定義ファイル（`query-keys.ts`）を F に渡さないと選ばれない。段 (i) で緑でも、段 (ii) の全数で初めて赤になった。⇒ 段 (i) では、触ったファイルを全部 F に渡す。台帳・定義ファイルを触ったら、段 (ii) を待たずに全数を回すのが早い。
- 列挙の散在検査（`check-enum-sync.sh`）は文字列の一致で数えるため、別の列挙の値と同じ文字列（`"in_use"` がマイコンボのステータスと同じ）を画面側に書くと増える。⇒ 新しい列挙値は、初めから `web/src/constants/` に置く。
- 「その場で戻す」系の自動復旧は、「毎回必ず失敗する入力」と組むと、起動のたびに退避を増やす繰り返しになる（M42-02 の版 0）。⇒ 自動復旧を足すときは、「同じ入力で 2 回目を起動したら何が増えるか」をテストで固定する（本サブの `…DoesNotLoop`）。
- Windows のメッセージループを同じプロセスで回し直すときは、`DestroyWindow` → `WM_DESTROY` → `PostQuitMessage` が残す `WM_QUIT` が、次のループを即座に終わらせうる。⇒ 回し直す設計では、ループを抜けたスレッドの上で残った `WM_QUIT` を捨てる。
