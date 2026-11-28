# M42-01 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M42-01-safety-net-decision-material.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M42-01-review-checklist.md` v1.0.0 |
| 対象 | `docs/progress/M42-01-report.md`（決定材料の本体）／ `docs/progress/M42-01-completion-report.md`（完了報告） |
| レビュー時の HEAD | `535b8b5`（製造 commit。baseline `7dead84`） |
| 観点 | 事実性に絞る（数・母数・引用・計測値の正確さ）。設計判断・推しの是非は見ない |
| 実施日 | 2026-09-23 |

## 総評

計測値・再現・引用の大半は、HEAD のコードと scratchpad の使い捨て DB で再現・照合でき、正確であった。バックアップ 3 手段 × 4 段階の中央値 12 個はすべて生データから再計算して一致し、10 世代の容量計算も 8 セルすべて一致した。4.2-1 の逐語メッセージ、down マイグレの実測（利用者の users・tags・presets が消える）、`git log 3b6ecb8a..HEAD` が成立しない事実も再実行で同じ結果になった。
一方で、§5 問 4 の材料になっている §1.5 の表に、HEAD のコードと食い違う記述が 1 件ある（Windows の確認ダイアログは既に在る）。これは「高」とする。ほかに、§5 問 8 と問 2 の材料について、記録済みの事実の見落としと、Windows 計測手順の再現性の欠けが 1 件ずつある（中）。

## 設計準拠性レビュー結果

凡例：◎ 問題なし（再現・照合済み）／ ○ 概ね問題なし（軽微あり）／ △ 要修正 ／ × 重大

### §1 事実の正確さ（最重要）

| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3 の 6 項目の実査結果が HEAD と一致 | △ | 6 項目とも HEAD と一致する。`migrate.go` `Run()` の手順、本番の呼び出し元 1 か所（`main.go` の `migration.Run`）、本番コードの `.Down(`／`.Steps(`／`.Force(` 0 件と `.Migrate(`＝`datadir.Migrate` 1 件、`args.go` `parseArgs` のフラグ 0、2 ボタンの `disabled`、`datadir/copy.go` の `checkpointWAL`／`vacuumInto` を確認した。`M41-RESEARCH-01` §3 との食い違いが無いという記述も、C-1・C-2・C-4 と照合して正しい。ただし §0.2-2 は、本リポに記録済みで到達可能な公開候補 commit を拾っていない（中-1） |
| `git log --oneline 3b6ecb8a..HEAD -- migrations/` の出力と再実行 | ◎ | 再実行して `fatal: bad revision '3b6ecb8a..HEAD'`・EXIT=128 になり、報告と同じ。`3b6ecb8a` が公開リポ側の commit であることは runbook B-5・D-1、ボード `D-927` で裏づけられる。浅いクローンの最古 commit `bf8d59d`（2026-09-12）、`git log -- migrations/` の 5 件、最終変更 `1e7900b`（2026-09-19 15:14:55 +0000）も一致する。18 行の sha256 は HEAD の `sha256sum migrations/*.sql` と完全に一致した |
| 4.2-1 のメッセージが再現手順どおりに再現するか | ◎ | 指示どおり `cp c100.db rv.db && bench setver rv.db 10 && bench up rv.db` を実行し、`fatal: migration: migration: up: no migration found for version 10: read down for version 10 migrations: file does not exist`・EXIT=1 を得た。実行後の `schema_migrations` は `[(10, 0)]` で、「DB は変更されない」も成立する。`binrepro.txt`（実バイナリの出力）の本文も報告と一致する。二重プレフィクスの由来（`main.go` の `fmt.Errorf("migration: %w", err)` と `Run()` の `migration: up:`）も実在する |
| 「触る面」の列のファイル・関数が HEAD に実在するか | △ | 識別子で引いて、`Run`・`run`・`reportFatal`・`fatalMessage`・`ResolveDBPath`・`defaultDBPath`・`AppBaseDir`・`comboio.Commit`・`combo.Handler.PermanentDelete`・`SettingsSectionData.tsx`・`locales.test.ts`・`TestRun_HEAD_NoDanglingForeignKeys` の実在を確認した。ただし §1.5 (c) の「`MessageBoxW` は現在 OK のみ（`notify.go`）」は誤り（高-1）。在処のずれが 2 件ある（低-1） |
| 「無い」と書いた箇所に探した場所と語が併記されているか | ○ | §0.2-1（語 7 つ）と §0.2-6（語 5 つ）には併記がある。§4.3「前進させるテストは 0 本」と §3.1「VAL-B01〜B03 の実装が 0 件」には併記が無い（低-2。レビュー側で走査し、どちらの結論も成立することは確かめた） |
| LAN 共有モードの制約が実コードの事実として書かれているか | ◎ | `config.go` の `Mode`（`local` 既定／`lan`）、bind が `0.0.0.0` になること、`service/config` の `restartRequired`、`db.go` の「`SetMaxOpenConns` は設定していない」、`auth/service.go` の `sessions map[string]struct{}`、`middleware/user.go` の `X-User-Id`、`config.go` `[security]` の `PasswordHash`、`detectRunningInstance` を確認した。稼働中の差し替えは再現していないと明記されており、推測は推測と書き分けられている |

### §2 計測値の正確さ

| 項目 | 評価 | 所見 |
|---|---|---|
| 計測の母数が書かれ、再現できるか | ◎ | `build.txt` の件数（combos 0／100／1,000／10,000、steps ×8、tags ×1、seed＝characters 31・moves 3,057・users 1・tags 3・presets 3）が §0.3 と一致する。`bench/main.go` は §A の逐語と diff 0 である |
| 所要時間が 3 回以上の中央値で、コマンドと出力が逐語か | ◎ | 5 回計測で、`bench.txt` と §1.1 の出力は diff 0。12 個の `median_ms` を生データの 5 値から手で再計算し、すべて一致した。c1000 を再計測すると VACUUM INTO 19.5／複製 3.7／オンライン 12.4 ms で、出力サイズはバイト単位で一致し、桁も同じである。環境（4 CPU・Xeon @ 2.10GHz・ext4・カーネル 6.18）も一致する |
| 10 世代の MB 計算が計測値と一致するか | ◎ | 8 セルすべてが「出力 bytes × 10」と一致する。3 世代の 7,360,512 bytes（2,453,504 × 3）、「約 4〜6% 小さい」（実値 4.1〜6.2%）も一致する |
| 推測で埋めた値が無いか | ○ | 推測で埋めた計測値は無い。Windows は `確認不能`＋手順になっている（N-3）。ただしその手順は依存の版を再現しない（中-2） |

### §3 引用の正確さ

| 項目 | 評価 | 所見 |
|---|---|---|
| `DES-002` §6.3 ／ `combmgr-update-strategy.html` ／ `dist-readme.txt` の引用が逐語か | ○ | `DES-002` §6.3 の「全削除・インポート・マイグレーション等」と「コンボ1000件・セットプレイ3000件上限」、HTML §07「データの完全消失は絶対に防ぐ」、§16「ユーザーデータは何があっても守る」、`dist-readme.txt:187`、`tacpendium-readme.html:295`、`REUSE.toml` の注記は逐語で一致する。runbook の「対応は非公開側にのみ保持」は鉤括弧付きだが逐語ではない（原文は `public-release-runbook.md` §2.B 注記「生成元との対応関係は非公開側の記録だけに保持する」。中-1 に含める） |
| followup の行がスラッグで同定されているか | ◎ | §8 の 6 スラッグはすべて `followup-backlog.md` に実在する。`character-down-migrations-orphan-user-combos` が `000024.down`／`000053.down` を名指ししていることも確認した。新規起票候補の 2 スラッグは未登録（新規として正しい） |

### §4 テストの妥当性

| 項目 | 評価 | 所見 |
|---|---|---|
| 論点 4 の案が `SUPP-001` §5.5.2 と矛盾しないか（事実として） | ◎ | 規約 (1) の引用は逐語で、`CHANGE-228` による「休止」も一致する。規約 (2) 改訂後の条件「ファイル冒頭に『本ファイルの終端は HEAD である』を明記すること」も一致する。案（v9 を始端に、HEAD を終端に固定する検査）は、「HEAD を読むテストは『現行の配布状態』を検査する専用テストに限る」（2026-08-02 の終端固定）とも矛盾しない |

### §5 設計意図との整合

| 項目 | 評価 | 所見 |
|---|---|---|
| §5 の問いが 4 論点それぞれに置かれているか | ◎ | 論点 1＝問 1〜4、論点 2＝問 6、論点 3＝問 5、論点 4＝問 7・8 |
| 推しと事実が書き分けられているか | ○ | 推しには「推し」と明記されている。ただし問 4 の選択肢から (c) が落ちている理由の一部が、誤った事実（高-1）に依っている可能性がある |

### §6 件数の正確さ（E-220 / E-236）

| 項目 | 評価 | 所見 |
|---|---|---|
| 「N 件」「N か所」が実数と一致するか | ◎ | i18n の 12 行（うち `settings.data` の 6 行、残る 6 行は `trash.*.restore`）、`notImplemented` の使用 2 か所、単体テスト 1 本（他の `backup` 命中は `maxBackups` のみ）、E2E 0 本（`restore` 命中はゴミ箱 API のみ）、説明書 1 か所、`REUSE.toml` 層 B のグロブ 3 つ、migrations 18 ファイル・930,396 bytes を再計数し、すべて一致した |

### §7 既存挙動の温存（非破壊性）

| 項目 | 評価 | 所見 |
|---|---|---|
| read-only を逸脱していないか | ◎ | `git diff --stat 7dead84` は新規 2 ファイル・946 insertions で、deletions は 0 である（E-225 の型に当たらない）。`git status --short` は空。本番コード・テスト・マイグレ・seed・`docs/design/`・`followup-backlog.md` の変更は無い |
| 開発者の実 DB を開いていないか | ◎ | scratchpad の DB は全て `m4201/db`・`m4201/bin` 配下にある。実バイナリの起動は `HOME`・`XDG_DATA_HOME`・`TACPENDIUM_DB_PATH` を scratchpad に向けており、逐語で残っている |

### §8 ドキュメント・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 完了報告が `*-completion-report.md` として在るか | ◎ | 在る |
| `progress-log.md` へ索引行が追記されているか | 対象外 | 本レビュー時点では未追記（`git diff --stat` に現れない）。完了報告 §7・§8 が Phase D で行うと宣言しており、依頼の範囲外（プレースホルダ）として扱う。Phase D の後に確かめること |
| `followup-backlog.md` を編集していないか | ◎ | 編集なし。原稿は報告 §8 に在る |
| `check-md-emphasis.sh` がファイル引数で回されているか | ◎ | レビュー側でも 2 ファイルを渡して実行し、検出 0 行・EXIT=0 だった |
| 「■ 併せて更新が要るもの」の節 | ◎ | 完了報告 §7 に在る |
| 並列サブとの競合（E-245）の記載 | ◎ | 完了報告 §7 に `M44-01` ／ `M46-RESEARCH-01` との競合と、両方を残して解く方針がある |

## 設計準拠性以外の指摘事項

- コーディング規約：実装差分 0 のため対象外（N-1）。
- セキュリティ：計測は scratchpad の中だけで行われた。リポジトリ内に計測物は無い（N-6）。
- 文書体裁：`check-md-emphasis.sh` は 0 行。表のセル内の `|` は `\|` にエスケープされている（§0.2-1 の `busy != 0 \|\| …`）。

## 推奨修正（優先度別）

- 高（M42完了前に修正必須）:
  - **高-1**：報告 §1.5 の表の (c) 行（§5 問 4 の材料）。「Windows の `MessageBoxW` は現在 OK のみ（`notify.go`）。選択式にするなら新規の UI 経路」は HEAD と食い違う。
    - 根拠：`internal/desktop/desktop_windows.go` に `func Confirm(title, text string) bool`（`mbYesNo|mbIconQuestion` で `MessageBoxW` を呼び、`idYes` を判定する）が在り、`cmd/tacpendium/main.go` の `buildTrayMenu(trayDeps{… Confirm: desktop.Confirm …})` がトレイの「終了」で使っている。非 Windows の `desktop_other.go` の `Confirm` は、stderr に「確認ダイアログ非対応のため中止」と書いて常に `false` を返す。`MessageBoxW` 自体も `notify.go` ではなく `internal/desktop` にある（`notify.go` は `alert = desktop.Alert` を経由するだけ）。
    - 影響：(c)「利用者に選ばせる」は、Windows では既存の関数で実現でき、新しい UI 経路は要らない。一方で macOS／Linux では、既存の `Confirm` が常に「中止」を返すという別の事実が効く。§5 問 4 の選択肢は (a)／(b) だけで (c) が落ちており、その判断材料が誤っている。§1.5 の該当セルを HEAD の事実へ直し、§5 問 4 に (c) を残すかを見直すこと。
- 中（M43着手と並行可）:
  - **中-1**：報告 §0.2-2・§5 問 8・§7-1・§8-7。本リポに記録済みの公開候補 commit を拾っていない。
    - 根拠：`public-release-runbook.md` の A-1 は「固定 SHA `51915cf93349deaa1b4a63122fd64c89b2b6d2da`」（2026-09-21）を公開候補として記録している（ボード `D-925`、`M26-04-scanoss-followup-report.md` §9.1 にも記録がある）。この commit は本リポから到達可能で（`git merge-base --is-ancestor 51915cf9 HEAD` が真）、`git log --oneline 51915cf9..HEAD -- migrations/` の出力は 0 行、`git diff --stat 51915cf9 HEAD -- migrations/` も空である。`1e7900b` はその祖先にあたる。
    - 影響：この commit は「snapshot の元 commit」と明記されてはいない。したがって「元 commit の記録が見つからない」という記述自体は偽ではない。ただ、公開直前に固定した公開候補から HEAD まで migrations が不変であることは、報告が「推定」とした根拠を強める記録済みの事実であり、§5 問 8 の「決めないと止まるもの」の重みを変える。§0.2-2 に併記し、§8-7 の新規起票候補の前提文も「公開候補 SHA は記録されているが、snapshot の元 commit との同一性が記録されていない」へ精密化すること。あわせて、§0.2-2 の「対応は非公開側にのみ保持」は鉤括弧付きの引用として逐語ではない（原文は「生成元との対応関係は非公開側の記録だけに保持する」）。
  - **中-2**：報告 §1.1 の Windows 計測手順と §A の `go.mod`（§5 問 2 の材料）。手順どおりに実行しても、本リポと同じ依存の版にならない。
    - 根拠：手順 2 は「`go mod tidy` → `go build`」だけで、`go get modernc.org/libc@v1.75.7` が無い。完了報告 §4 と scratchpad の `tidy.log`（`go: downloading modernc.org/libc v1.75.6`）のとおり、`tidy` は v1.75.6 を選ぶ。§A の `go.mod` は「逐語」と題しているが、実ファイル（`bench/go.mod`）の 2 つ目の `require` ブロック（`modernc.org/libc v1.75.7 // indirect` を含む）を省いている。
    - 影響：開発者が測った Windows の値が、Linux の値と異なる libc 版での計測になる。手順へ `go get modernc.org/libc@v1.75.7` を足すか、`go.mod` の全文を貼ること。
- 低（将来対応）:
  - **低-1**：在処の記述のずれが 2 件ある。報告 §0.2-5 の「`main.go` `detectRunningInstance`」の定義は `cmd/tacpendium/instance.go` にあり、`main.go` は呼び出し元である。§0.2-4 は「`backup.go`：`type Backup` … と、非公開型 `conn` のメソッド `NewBackup`／`NewRestore`」と読めるが、`NewBackup`／`NewRestore` の定義は `modernc.org/sqlite@v1.58.0/conn.go` にある。識別子はどちらも実在する。
  - **低-2**：「無い」「0 本」と断定した箇所の一部に、走査した場所と語が無い。報告 §4.3（と §7-5）の「既存の古い DB から前進させるテストは 0 本」と、§3.1 の「VAL-B01〜B03 を満たす実装がコード上に 0 件」。レビュー側の走査（テスト全体での `m.Migrate(`／`.Steps(`＝env 未指定でスキップする `canary_setplay_projection_test.go` のみ／`VAL-B0` の Go・TS 命中 0）で、結論はどちらも成立する。チェックリスト §1 の 5 項目目と §6 (b) に沿って、語を併記すること。
  - **低-3**：報告 §3.2 の「コマンド（逐語）と件数」の出力は一部が要約になっている。i18n の grep 出力が注記に置き換わり、`grep … docs/usermanual/*` が出す `grep: docs/usermanual/images: Is a directory` の行も落ちている。件数は正しい。
  - **低-4**：選択肢・事実の見落とし（チェックリスト §10 の軽微）。§3.1 (c) と §3.2 は、`dist-readme.txt:187`「tacpendium.db ファイルをコピー」を「ボタンを外した後に残る唯一のバックアップ手段」として扱っている。しかし `DES-002` §6.3 は「WALモード運用下ではメインDBファイルの単純コピーはデータ欠落・不整合のリスクがある」と述べており、その案内文と設計書の緊張関係が書かれていない。
  - **低-5**：報告 §2.2 の実測 1 のコマンド列から `bench down dn.db 7` の行が落ちており、`after_down version=2` の出所が本文から辿れない。`repro.txt` には在る。

## 良かった点

- 計測の生データ（`bench.txt`）・ソース（`main.go`）・DB がすべて scratchpad に残っており、報告の逐語と diff 0 で突き合わせられた。中央値・容量の二次計算にも誤りが無かった。
- 指示書 §3.3-2 のコマンドが成立しないことを隠さず、EXIT=128 を逐語で貼っている。代わりに、開発者が数分で照合できる sha256 の 18 行を添えた（値は HEAD と一致する）。
- 4.2-1 を、`Run()` と同じ経路の再現と実バイナリの 2 通りで取り、両者の文面の一致を示している。`internal` を import できない制約への対処として適切である。
- down マイグレの実測で、旧系列の followup が名指ししていた範囲を超えて、利用者が作った users・tags・presets が消えることを数値で示した。再実行でも同じ数値になった。
- 推測（母数の仮定、稼働中の差し替え、体感）に都度「推測」と付いており、計測値と混ざっていない。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 計測値は c1000 の 1 段階だけを再計測した（桁とサイズの一致を確認）。4 段階全数の再計測はしていない。
- Windows・macOS 上の挙動（`MessageBoxW` の表示、稼働中のファイル置換の失敗）は本環境で確かめられない。
- 不明: `v0.1.0` の公開 snapshot が `51915cf9` から生成されたかどうかについて、本リポの記録からは判断できない（中-1 は「記録済みの近接事実の欠落」としての指摘であり、同一性を主張するものではない）。
- `progress-log.md` の索引行と完了報告 §5・§6・§8 は後工程（Phase C・D）で埋まる前提のため、本レビューの評価対象外とした。

*以上、M42-01 レビュー報告書。*

---

## 取り込み結果（自動トリアージ）

製造担当が `implement_plan_full` Phase C で追記（2026-09-23）。8 件すべて採用・不採用 0 件（「高」の不採用 0 件）。再レビューの往復は 0 回（初回のみ）。

| ID | 採否 | 理由と対応 |
|---|---|---|
| 高-1 | 採用 | HEAD で確認：`internal/desktop/desktop_windows.go` `Confirm`（`mbYesNo`）が在り、`cmd/tacpendium/main.go` `buildTrayMenu` が `Confirm: desktop.Confirm` で使う。非 Windows 版は常に `false`。⇒ 報告 §1.5 (c) 行を実在する面・非 Windows の挙動で書き直し、§5 問 4 の選択肢へ (c) を戻した |
| 中-1 | 採用 | `git log --oneline 51915cf9..HEAD -- migrations/` を再実行し 0 行・EXIT=0 を確認。報告 §0.2-2 に公開候補 `51915cf9`（runbook A-1・`D-925`）とその実測を足し、「生成元とは記録されていない＝強い推定」と区別した。runbook の引用を 129 行の逐語「生成元との対応関係は非公開側の記録だけに保持する」へ直した。§5 問 8・§7-1・§8-7 を追随 |
| 中-2 | 採用 | 報告 §1.1 の Windows 手順に `go get modernc.org/libc@v1.75.7` を足し、§A の `go.mod` を計測時の最終形（indirect の require ブロックを含む）の逐語へ差し替えた |
| 低-1 | 採用 | `detectRunningInstance` を「`cmd/tacpendium/instance.go` に定義・呼び出しは `main.go` `run()`」、`NewBackup` を「modernc の `conn.go` に定義」へ直した |
| 低-2 | 採用 | §4.3 に走査の場所と語（`ls` ／ `testdata`・`.db"` ／ `.Migrate(` の 2 件の内訳）を、§3.1 に `grep -rln "VAL-B0" internal cmd web/src`→0 件を併記した。§7-5 は §4.3 を参照 |
| 低-3 | 採用 | §3.2 のコマンド出力を逐語（locales 12 行・テスト 4 行・`Is a directory` 行・readme 295 行の全文）へ差し替え、読み方は枠外へ出した |
| 低-4 | 採用 | 報告 §7-7 に `dist-readme.txt:187` と `DES-002` §6.3（WAL 下の単純コピーのリスク）の食い違いを事実として足した |
| 低-5 | 採用 | §2.2 実測 1 の冒頭へコマンド行 `$ cp c100.db dn.db && bench counts dn.db before && bench down dn.db 7 && bench counts dn.db after_down_to_v2` を足した |
