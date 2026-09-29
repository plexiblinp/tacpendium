# M42-02 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `git diff 67fcf0c`（HEAD `438e6f0`・ブランチ `claude/loving-rubin-zybx3o`） |
| 指示書 ／ チェックリスト | `M42-02` v1.0.0 ／ `M42-02-review-checklist` v1.0.0 |
| レビュー日 | 2026-09-23 |
| 自分で回したもの | `go test ./internal/infra/snapshot/ ./internal/infra/migration/ ./cmd/tacpendium/ ./internal/infra/datadir/ -count=1` → 4 パッケージとも `ok`（`EXIT=0`。出力はファイルに落として読んだ）／ `go vet`（同 3 パッケージ）`EXIT=0` ／ `gofmt -l cmd internal` 出力 0 行。`make e2e` は回していない（指示どおり） |

## 総評

最重要ゲート 3 点を確かめた。3 点とも、コード上で反例は見つからなかった。

1. スナップショットが取れないのにマイグレが当たる経路は無い。`startup_schema.go:81-87` は `take` が失敗すると return する。`integrity_check` が `ok` でないときは `snapshot.go:97-100` がエラーを返す。
2. 戻す前の DB を捨てる経路は無い。3 つ組を rename で退避し、`Prune` は `v` 接頭辞のものしか消さない。
3. 戻す処理は、1 回の起動で 1 回までに限られている（`restored` フラグ）。

判定と実行を分けた作りも良い。`Run()` を 1 文字も変えずに `Inspect` を足したので、テストの足場への影響は差分 0 で示せている。OS ごとのエラー番号の表を GOOS 引数で単体テストした点も良い。

一方で、指摘が 2 種類ある。

- **`Inspect` の godoc「DB を書き換えない」は事実と違う。** M42-03 がこの関数を読み取り専用だと思って再利用する。
- **戻す処理の順序に弱いところがある。** 元の DB を退避した後に、スナップショットの複製を始めている。その途中で落ちるか、元へ戻す処理まで失敗すると、次の起動は「新規」と判定され、空の DB が作られる。

## 設計準拠性レビュー結果

### §1 設計・パターンとの照合

| 項目 | 評価 | 所見 |
|---|---|---|
| 5 つの判定が表どおりの分岐に進むか | ◎ | `inspect.go:136-146` の順は dirty → 新しい → 未適用あり → 同じ。`startup_schema.go:75-122` の分岐は指示書 §4.1 の表と一致する。テストも揃っている：`TestInspect_FiveStates` と、`TestPrepareSchema_*`（Fresh ／ UpToDate ／ Pending ／ Newer×4 ／ Dirty×2） |
| 「未適用あり」で、取れた後にだけ `m.Up()` が呼ばれるか | ◎ | `startup_schema.go:81-91`。`TestPrepareSchema_SnapshotFailureDoesNotMigrate` が 4 分類すべてで確かめている。破壊確認も貼られている（完了報告 §4-2） |
| 新規 DB でスナップショットを取らないか | ◎ | `TestPrepareSchema_FreshMigratesWithoutSnapshot` が、`snapshots/` ができないことまで確かめている |
| 世代の整理が 3 を保ち、「戻す前」を数えず、削除の失敗で止まらないか | ◎ | `Prune` の戻り値は無く、失敗は WARN に残すだけ（`snapshot.go:130-147`）。`autoNameRe` は `pre-restore-` に当たらない |
| 戻す前の DB（-wal ／ -shm を含む）が残るか。戻すのは 1 回か | ○ | 正常系とロールバック系は、どちらも問題ない。ただし複製の途中で落ちたときと、元へ戻す処理まで失敗したときに問題が残る。→ **中-1** |
| 互換のスナップショットの選び方 | ◎ | `LatestAtMost`（新しい順の先頭から、版が上限以下の最初の 1 つ）。dirty のときは上限を `min(最大版, dirty の版−1)` に絞る。`TestPrepareSchema_DirtyYesRestoresEarlierSnapshot` が、同じ版の候補を選ばないことを示している |
| CHANGE-238 §2 と as-built の差が書かれているか | ○ | 完了報告 §6 に 4 行ある。設計伝達レポートはまだ無い（→ **中-3**） |

### §2 データ・API 契約・スキーマの不変

| 項目 | 評価 | 所見 |
|---|---|---|
| マイグレ・seed・スキーマ・依存の差分 0 | ◎ | `git diff --stat 67fcf0c -- go.mod go.sum migrations web docs/handover/followup-backlog.md` は 0 行 |
| `Run()` の既存の呼び出しの振る舞い | ◎ | `migrate.go` は差分 0 |
| `datadir` を共通化した場合の既存テスト | ◎ | 共通化はしていない。`datadir` の差分は 0 で、テストも `ok` を確かめた |
| diff --stat の deletions（E-225） | ◎ | deletions は `main.go` の 3 行だけである。新規 10 ファイルはどれも `+` だけ。3 行の中身は完了報告 §2-1 の説明と一致した（コメント 1 行の置き換え ／ import 1 行 ／ `Run` の呼び出し 1 行） |

### §3 表示

| 項目 | 評価 | 所見 |
|---|---|---|
| 原因ごとに分かれ、「何が起きたか ／ データは無事 ／ 自分でできること」が入っているか | ○ | 取れないときの 4 本は満たしている。戻せないときの 4 本は、「データは戻す前の状態のまま」という文が、元へ戻す処理まで失敗した場合には事実と違う（→ **中-1**）。取れた後のマイグレ失敗の文面は、次回に問われると断言しているが、成り立たない経路がある（→ **中-4**） |
| 「管理者として実行」 | ◎ | 案内していない。理由（肩越しの昇格で `%APPDATA%` が変わる）は完了報告 §1-2 とコメント `startup_schema.go:151-153` に書かれている。`TestGuidanceMessages_NoFileOperationsAndBilingual` が禁止語を検査している |
| 見分けられない原因を「その他」に倒しているか | ◎ | `SQLITE_CANTOPEN`・`IOERR`・`integrity_check` の不一致は Other に入る。権限は書き込み試験の OS エラーで見分ける |
| 言語の扱い | ◎ | 起動時には UI の言語を読めないことを実査し、日英を併記した（§3.3-3 のとおり） |

### §4 テストの妥当性

| 項目 | 評価 | 所見 |
|---|---|---|
| 指示書 §5 の各行にテストがあるか | ○ | 各行にテストがある。穴は次の 2 つ。(a) `migrateFailedMessage` へ進む分岐（取れた後のマイグレ失敗）を、`prepareSchema` を通して試すテストが無い（→ **中-4**）。(b) 0 バイトの DB、および版も表も無い DB を「新規」と判定する経路のテストが無い（→ 低-5） |
| 破壊確認 | ◎ | 完了報告 §4-2 に、赤 → 書き戻し → 緑の順で逐語が貼られている |
| 全数の件数が逐語か | ◎ | Go ／ debug ／ Vitest ／ E2E（364 passed）が逐語で貼られている。トップレベル関数 38 本（4 ／ 14 ／ 6 ／ 14）も実数と一致した |

### §5 設計意図との整合

| 項目 | 評価 | 所見 |
|---|---|---|
| ファイル操作をさせる文面が無いか | ◎ | 付録 A の 19 本と、コードの文面関数をすべて読んだ。コピー・移動・削除を求める文は無い。置き場のパスを表示する箇所はあるが、ドライブを指す目印と、退避先の告知だけである |

### §6 コード品質・規約遵守

| 項目 | 評価 | 所見 |
|---|---|---|
| wrap ／ godoc ／ `fmt.Println` | ○ | エラーの wrap と、公開シンボルの godoc は揃っている。`fmt.Println` は無い。ただし godoc 1 件の記述が事実と違う（→ **高-1**） |
| 「N 件」の文が実数と一致するか | △ | 完了報告 §2-5 の「出すのは次の 7 種類」は実数と合わない（→ **中-2**）。ほかの数（新規 10 本 ／ deletions 3 ／ 38 本 ／ 付録 19 本 ／ 否定形確認の 4 行）は一致した |

### §7 既存挙動の温存

| 項目 | 評価 | 所見 |
|---|---|---|
| 「同じ」の判定で起動が重くならないか | ◎ | UpToDate では `Run` も `take` も呼ばない（`TestPrepareSchema_UpToDateDoesNothing`）。増えるのは `Inspect` の 1 回の open だけで、`Run` を呼ばない分、差し引きでほぼ同等である |
| 開発者の実 DB を開いていないか | ◎ | テストは `t.TempDir()` だけを使う。実バイナリは scratchpad へ向けて動かしたと、完了報告に書かれている。レビューでも tempdir 以外は開いていない |

### §8 ドキュメント・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 完了報告・`progress-log.md` の索引行・設計伝達レポート | △ | 完了報告はある。`progress-log.md` に M42-02 の行は無い（`grep -n M42-02` で 0 件）。`docs/handover/design-reports/` に M42-02 のものも無い（→ **中-3**。Phase D で作る予定なら、受理前に解消されれば足りる） |
| 「■ 併せて更新が要るもの」に説明書へ写す文面の一覧があるか | ◎ | §8 に付録 A の 19 本への参照があり、「配布元へお知らせください」の具体化が要ることも注記している |
| `followup-backlog.md` を編集していないか | ◎ | 差分 0 |
| `check-md-emphasis.sh` をファイル引数で回したか | 不明 | 完了報告 §10 はまだプレースホルダである（Phase D 以降に書く予定と明記されているため、指摘対象にしない） |

## 設計準拠性以外の指摘事項

- **セキュリティ**：`VACUUM INTO` のリテラルは、`'` を二重にするエスケープで組んでいる（`snapshot.go:359`）。`dst` はパッケージ内で組み立てたパスであり、利用者の入力ではない。問題ない。
- **命名・配置**：`internal/infra/snapshot` という置き場、`Take` ／ `List` ／ `Restore` という名前は M42-03 から使いやすい。`goos.go` を分けて `currentGOOS` をテストで差し替えられるようにした作りも妥当である。
- **ライブラリ**：新規依存は 0。`modernc.org/sqlite/lib` の定数は既存の `dbinfra.IsBusy` と同じ流儀で使っている。

## 推奨修正（優先度別）

### 高（M42 完了前に修正必須）

**高-1 `Inspect` の godoc「★DB を書き換えない」は事実と違う**

- 根拠
  - 記述は `internal/infra/migration/inspect.go:63`。
  - `inspect.go:106` の `sqlitemig.WithInstance` は、内部の `ensureVersionTable` で `CREATE TABLE IF NOT EXISTS schema_migrations …; CREATE UNIQUE INDEX IF NOT EXISTS version_unique …` を実行する（golang-migrate `database/sqlite/sqlite.go:68-87`）。
  - ⇒ 版の表が無い DB では、`Inspect` がその表を作る。これは `inspect.go:73-76` がわざわざ扱っている「版が無いのに利用者の表が在る DB」そのものである。しかも作るのは、スナップショットを取る前である。
  - 同じファイルの `inspect.go:70-71` は「ensureVersionTable は…作ってしまう」と認めている。godoc の断言はこの注記と食い違う。
- 波及
  - `inspect_test.go:186` の注記「Inspect は DB を書き換えない」も同じ断言である。このテストは版の行が既にある DB しか試していない。
  - 完了報告 §4-1 の「DB を書き換えないこと」も同じである。
  - 後続の `M42-03` は、この godoc を読んで `Inspect` を読み取り専用の前提で再利用しうる（優先度の較正の基準により「高」とした）。
- 修正案（どちらか）
  - (a) 実装を読み取り専用にする。`Inspect` では `WithInstance` を使わず、`fileURI(dbPath, "mode=ro")` で開いて `SELECT version, dirty FROM schema_migrations LIMIT 1` を直接読む。表が無いときと行が無いときは、`sqlite_master` を見て分ける。副次の効果として、ドライバが版の読み取り失敗をすべて「版なし」に倒す問題（`inspect.go:74`）も、自前で区別できるようになる。
  - (b) 実装を変えないなら、godoc と `inspect_test.go:186` の注記を実態に合わせる。たとえば「版の行と利用者の表は書き換えない。ただし版の表が無い DB には `schema_migrations` を作る」とする。完了報告 §4-1 と §2-2 の表現も合わせる。
  - 推奨は (a)。スナップショットより前に利用者の DB へ書かない方が、「データは変更していません」という文面とも整合する。

### 中（M43 着手と並行可）

**中-1 戻す処理の途中で落ちるか、元へ戻す処理まで失敗すると、次の起動は「新規」になり、空の DB が作られる。文面も事実と違う**

- 根拠
  - `snapshot.go:242-260` の順序は、(1) 元の 3 つ組を `snapshots/` へ rename する、(2) `copyToTemp` でスナップショットを丸ごと複製する、(3) rename で置く、である。(2) の時間は DB の大きさに比例する。
  - (2) の途中でプロセスが止まった場合（強制終了・電源断）、または `fail` の中の `rollback` が失敗した場合（`snapshot.go:233-237`）、`dbPath` が存在しない状態で終わる。
  - その場合、次の起動では `Inspect` が `inspect.go:90-92` で `StateFresh` を返す。`prepareSchema` は空の DB を新しく作ってマイグレし、そのまま起動する。
  - 利用者のデータは `snapshots/pre-restore-*` に残っており、消えてはいない。しかしアプリはそれを二度と示さない。ファイル操作をしない利用者から見れば、データが消えたのと同じである。
  - さらに、rollback が失敗したときも、`restoreFailedMessage` は「データは戻す前の状態のまま残しています」と出す（`startup_schema.go:287`）。これは事実と違う。
- 修正案
  - (i) `copyToTemp` を、元の DB を退避する前へ移す。複製 → 退避の rename → 置く rename の順にすれば、危ない区間は rename 2 回分に縮む。複製の失敗は、退避する前の失敗になる。
  - (ii) rollback が失敗したときは別の文面にする。「データは『snapshots』フォルダに退避したまま残っている。もう一度起動しても新しい空のデータで始めない」などとし、分類できるよう専用のエラーを返す。
  - (iii) 可能なら、`dbPath` が無く、`snapshots/pre-restore-*` があるときは Fresh にせず、止めて案内する。
  - テスト：`copyToTemp` が失敗しても元の 3 つ組が元の場所に在り続けることは既存のテストで示せている。これに加えて、(i) の順序になっていることを示すテストを足す。

**中-2 完了報告 §2-5「出すのは次の 7 種類」は実数と合わない**

- 根拠
  - 本サブで足したログは、ほかにも次のものがある。
    - `snapshot prune: list failed`（`snapshot.go:133`）
    - `snapshot prune: remove failed`（`:139`。本文は括弧書きで触れているが、数に入れていない）
    - `snapshot restore: rollback failed; …`（`:235`）
    - `snapshot restore: sync dir failed`（`:263`）
    - `snapshot: could not remove incomplete file`（`:430`）
    - `could not list snapshots`（`startup_schema.go:132`）
  - 合計は 13 種類になる。
- 修正案：「指示書 §4.7 が求める 7 種類」と「そのほかの WARN ／ ERROR 6 種類」に分けて全数を並べる（`E-220` ／ `E-236`）。

**中-3 `progress-log.md` の索引行と設計伝達レポートが、まだ無い**

- 根拠
  - `docs/progress/progress-log.md` に M42-02 の行は無い。
  - `docs/handover/design-reports/` にも M42-02 のものは無い。
  - どちらもチェックリスト §8 と指示書 §7.4 が求めている。
- 修正案：Phase D で作る予定であれば、受理の前にそろえる。設計伝達レポートには、完了報告 §6 の差のほかに、本レビューの高-1 と中-1 の結末も載せる。

**中-4 「取れた後にマイグレが失敗」の文面は「もう一度起動すると…尋ねます」と断言するが、そうならない経路がある。この分岐のテストも無い**

- 根拠
  - 記述は `startup_schema.go:88-89` と `:224-225`。
  - dirty の印が立つのは、golang-migrate が個々のマイグレを始めた後である。それより前に `Run` が失敗すると、次の起動は dirty ではなく「未適用あり」になる。そうした失敗には次のものがある。
    - `sql.Open`
    - `WithInstance`（`ensureVersionTable`）
    - `NewWithInstance`
    - ロックの競合
  - その場合、次の起動はもう一度スナップショットを取ってマイグレするだけで、問わない。
  - `prepareSchema` を通してこの分岐を試すテストも無い。`TestGuidanceMessages_*` は文面の関数を直接呼んでいるだけである。
- 修正案
  - マイグレが失敗した後に `d.inspect` をもう一度呼び、dirty のときだけ「次回尋ねます」を出す。そうでなければ「もう一度起動してください（データは更新前のまま）」にする。
  - `d.migrate` がエラーを返すように差し替えたテストを 1 本足し、スナップショットが残ることと、文面を確かめる。

### 低（将来対応）

- **低-1 版が無いのに表が在る DB（Pending v0）は、起動のたびに「戻す → 失敗」を繰り返しうる。**
  - 根拠：`migrations/000001_init_schema.up.sql` には `IF NOT EXISTS` が 0 件ある（`CREATE TABLE` は 21 件）。この DB には `m.Up()` が 000001 から当たり、失敗して dirty v1 になる。次の起動では `pickRestoreCandidate` の上限が 0 になり、v0 のスナップショットが選ばれて戻され、同じ失敗を繰り返す。そのたびに `pre-restore-*` が 1 つ増える。
  - 着手前の挙動と比べて悪化はしていない（着手前も生のエラーで止まった）。
  - 修正案：`DBVersion == 0` の Pending の扱いを、設計伝達レポート §4 に §J 行の原稿として残す。
- **低-2 `pre-restore-*` が上限なく増える。**
  - 完了報告 §3-4 は承知の上としている。
  - 修正案：停止時記録として、設計伝達レポート §4 の原稿へ回す（完了報告 §9 はまだプレースホルダ）。
- **低-3 空き容量の目安の計算が 2 通りある。**
  - `sizeHintMB` は切り上げで、下限が 1（`startup_schema.go:177-184`）。`restoreFailedMessage` は `Size/MB + 1`（`:284`）。
  - 修正案：`sizeHintMB` 相当の関数 1 つにそろえる。
- **低-4 `Take` の godoc「元の DB は読むだけ」（`snapshot.go:67`）は、物理的には厳密でない。**
  - WAL の DB では、最後の接続を閉じるとチェックポイントが走り、本体へ書き込んで `-wal` を消す（`Inspect` も同じ）。論理的な中身は変わらないので、文面の「データは変更していません」は成り立つ。
  - 修正案：「論理的な内容は変えない」と表現を正す。
- **低-5 「新規」判定の残る 2 経路にテストが無い。**
  - 0 バイトの DB（`inspect.go:96-98`）と、版も表も無い DB（`inspect.go:130-131`）。
  - 修正案：`TestInspect_FiveStates` に行を足す。
- **低-6 `Restore` の退避名は、`.db` についてしか空きを確かめていない（`uniquePath`）。**
  - 同じ名前の `-wal` ／ `-shm` が孤立して残っていると、rename で上書きされうる。
  - 修正案：3 つの接尾辞すべてが無い名前を選ぶ。
- **低-7 「配布元へお知らせください」の連絡先が未定である。**
  - 該当するのは「dirty・候補なし」と「戻した後もなお開けない」。
  - 完了報告 §8 が `M42-05` への入力として注記済みなので、追跡だけでよい。

## 良かった点

- **判定と実行を分けた。** 別関数 `Inspect` を足して `Run` を差分 0 に保ち、「既存の足場の振る舞いが変わらない」ことを、テストではなく差分で示せる形にした。
- **最重要ゲートを、構造とテストの両方で閉じた。** `take` が失敗すると return する ／ `integrity_check` が `ok` でなければ作りかけを消す ／ `restored` フラグで戻すのを 1 回に限る。それぞれに専用のテストがあり、破壊確認も逐語で貼られている。
- **失わない側に倒した判断が一貫している。** 版なし＋表ありを Pending として扱う ／ `pre-restore-*` を自動では消さない ／ 「管理者として実行」を案内しない ／ 非 Windows では `Confirm` を呼ばない。どれも理由がコメントと報告の両方に残っている。
- **失敗の分類を、推測ではなく実際のエラーで示した。** SQLite の FULL ／ READONLY ／ BUSY ／ CANTOPEN は、手で作った値ではなく本物の SQLite に起こさせて試している。OS ごとの errno は GOOS 引数で両方の表を示している。Windows の 32 と Unix の 32（EPIPE）の取り違えも防いでいる。
- **E-225 を守っている。** 新規ファイルを作る前に、同じ名前が無いことを確かめている。deletions 3 行の内訳も、報告に正確に書かれている。

## 制約事項

- 本レビューは、コード上で判定できる範囲だけを対象にしている。実際の動作確認・パフォーマンス・実機テストは別に行う必要がある。
- とくに次のものは、レビュー担当も確かめられない。
  - Windows の `MessageBoxW` での見え方。
  - Windows での rename ／ 共有違反の実際の挙動。
  - 中-1 の「途中で落ちる」区間の再現。
- `make e2e` は回していない。完了報告 §4-1 に貼られた 364 passed を読んだだけである。
- 不明：完了報告 §10 の `check-md-emphasis.sh` を回したかどうかは、まだ書かれていないため判断できない。

## 取り込み結果（自動トリアージ）

製造担当が Phase C で自動トリアージした結果である（2026-09-23）。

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

