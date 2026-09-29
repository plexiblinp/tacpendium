# M42-04 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M42-04-forward-compat-check-from-v010.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M42-04-review-checklist.md` v1.0.0 |
| 着手基点 | `db5b1d88cd843484f308c92e0fbad3de84164dbb` |
| 対象 commit | `5ea7842`（テスト）／ `aead80d`（完了報告の下書き） |
| 対象 | `internal/infra/migration/forward_compat_v010_test.go`（新規）／ `docs/progress/M42-04-completion-report.md`（下書き） |
| レビュー日 | 2026-09-23 |

## 総評

最重要ゲートである「利用者の行を消すマイグレを重ねると検査が赤くなる」は、16 表のすべてで成立している。破壊確認が主張 (2) に依っていることも、手元で再現した（主張 (2) を外すと FAIL 19 件）。sha256 の固定値は、`M42-01` 報告 §0.2-2・テストの定数表・HEAD の実ファイルの 3 者で 18 行とも一致した。`migrate.go`・マイグレ・seed・`go.mod` の差分は 0 で、差分は新規 2 ファイルの追加だけである。

一方で、母集団の判断に事実誤認が 1 件ある。`moves` を「利用者が行を足す経路が無い」として除外しているが、HEAD の本番ルータには `POST /api/moves/:id/rush-variant`（利用者の操作で `moves` に行が増える）と `PATCH /api/moves/:id` が登録されている（高-1）。また、準備用の小道具 `mv()` の godoc が「技が消えれば NOT NULL 違反で落ちる」と書いているが、NULL を許す列では黙って NULL が入る。これは実験で確かめた（高-2）。

指紋の網羅にも、構造的な穴が 2 つある。1 つは、`combos` の 32 列のうち 15 列が指紋にも準備の行にも無いこと。もう 1 つは、目印を NULL 可の列に置いているため、その列が NULL の利用者の行を表せないことである。どちらも実験で「赤くならない」ことを確認した（中-1・中-2）。

## 設計準拠性レビュー結果

| # | 観点（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1-1 | 利用者が作る行の表の一覧がスキーマと一致し、全表に 1 行以上 | △ | スキーマ 21 表（`000001_init_schema.up.sql` の `CREATE TABLE` 21 件）と、16 表 ＋ 除外 5 表の仕分けは件数で一致する。16 表のすべてに 1 行以上あり、前の指紋が 0 件なら `Fatalf` にする前提確認もある。**ただし `moves` を除外した理由が HEAD の事実と食い違う**（高-1）。seed の行に対する利用者の編集は `users.default` だけを扱っており、`tags` id 1〜3 の改名・色の変更・削除は扱っていない（中-3） |
| 1-2 | 前進の検査の主張が 3 つそろう | ○ | (1) `Up` のエラー（`ErrNoChange` を除く）／ (2) 表ごとの指紋の完全一致（件数と値。`ORDER BY` 付き）／ (3) `PRAGMA foreign_key_check` の件数 0。3 つそろっている。(2) の「主な値」の範囲が狭い点は中-1 |
| 1-3 | sha256 が `M42-01` §0.2-2 と一致し、失敗の文面に承認の文言がある | ◎ | 3 者を機械で突き合わせ、18 行とも一致した（下の「確認した事実」）。失敗文の `guard` に「書き換えてよいのは、開発者が承認した場合だけ」がある。件数 18 の検査、埋め込みからの消失の検査、≦9 に未知のファイルがあるときの検査もある |
| 1-4 | 破壊確認が表ごとに並び、`fstest.MapFS` で重ね、`migrations/` を変えない | ◎ | 16 表 ＋ 値の書き換え 1 ＋ ゴミ箱の行だけが消える型 1 ＝ 18 本。重ねる版は「HEAD の最大版 + 1」で動的に決めるため、`000010` が足されても衝突しない。`userRowTables` の全表が `destroyCases` にあることの自己検査もある。`migrations/` の差分は 0 |
| 1-5 | ファイル冒頭に「終端は HEAD」と次の始端の手順がある | ○ | 5〜7 行目と 28〜40 行目にある。ただし、正当なスキーマ・データの変更で指紋が赤くなったときの直し方が書かれていない（中-4） |
| 1-6 | CHANGE（なし）の反映案と as-built の食い違い | ◎ | CHANGE は無く、`SUPP-001` §5.5.2 の規約 (2) に従っている。設計伝達レポートは Phase D で作る予定である（プレースホルダは意図どおり） |
| 2-1 | `migrate.go`・マイグレ・seed・`REUSE.toml` の差分 0 | ◎ | `git diff --name-status db5b1d8` は `A` の 2 行だけ（完了報告とテスト） |
| 2-2 | `M42-02` の影響を受ける足場を使わない | ◎ | `openMigratorFS` で `golang-migrate` を直接使っている。`newMigrator` と `Run()` には依らない。`db.Open`（アプリの DSN）を使う理由も書かれている |
| 2-3 | マイグレ・seed・スキーマ・依存の変更 0 | ◎ | `testing/fstest`・`crypto/sha256` は標準ライブラリである |
| 3-1 | §5 の破壊確認が完了報告に貼られている | ◎ | §4.3 (a)（主張 (2) を外すと FAIL 19）と (b)（sha256 を 1 文字変えると FAIL）。レビュー担当の手元でも (a) を再現した |
| 3-2 | 全数テストの件数が逐語で貼られている | ○ | `go test ./...` の `ok` 60、FAIL 0 を手元で再現した。Vitest と E2E を回していないことは N-1 に当たり、理由は `git diff --stat` で示されている |
| 4-1 | 利用者のデータを失いうる分岐で、失わない側に倒しているか | △ | 指紋は、id を振り直しても偽の赤を出さない側と、code や名前が変われば赤に倒す側の両方に設計されており、良い。ただし高-1・中-1・中-2 の範囲では「黙って緑」になる |
| 5-1 | wrap・godoc・`fmt.Println` | ○ | `fingerprintRows`・`foreignKeyViolations` は `%w` で wrap している。`fmt.Println` は無い。godoc の誤記は高-2 |
| 5-2 | 「N 件」の文と実数の一致 | ○ | 16 表 ／ 26 行（INSERT 25 ＋ UPDATE 1）／ 18 サブテスト ／ 22 PASS ／ 19 FAIL ／ `ok` 60。すべて実数と一致した |
| 6-x | progress-log・設計伝達レポート・emphasis | —（評価対象外） | Phase D のプレースホルダである。`check-md-emphasis.sh` は完了報告の下書きに対して 0 行だった（手元で実行）。`followup-backlog.md` は編集されていない |

### 確認した事実（逐語の要約）

- `git diff --stat db5b1d8` の結果は `M42-04-completion-report.md | 241 +++` と `forward_compat_v010_test.go | 615 +++`、「2 files changed, 856 insertions(+)」。**deletions は 0 である**（`E-225`）。
- sha256：`M42-01` 報告 77〜94 行の 18 行、テストの `v010MigrationSHA256` の 18 行、`sha256sum migrations/*.sql` の 18 行を、それぞれ sort して `diff` した。報告とテスト、HEAD とテストのどちらも差分 0 だった。
- `go test ./internal/infra/migration/ -run ForwardCompat -count=1 -v` の結果は PASS 22、FAIL 0。`go vet` は OK、`gofmt -l` の出力は無かった。
- スクラッチのコピー（リポジトリ外）で、`checkForwardCompat` に次の上書きマイグレを重ねた。

| 重ねたマイグレ | 返った問題 | 判定 |
|---|---|---|
| `UPDATE combos SET created_at=…, updated_at=…`（setups も同様） | 0 件 | 黙って緑になる（中-1） |
| `UPDATE combos SET drive_damage=NULL, video_path=NULL, image_path=NULL, …`（指紋に無い 11 列） | 0 件 | 黙って緑になる（中-1。準備の行もこれらの列を埋めていない） |
| `DELETE FROM combos WHERE memo IS NULL;` | 0 件 | 黙って緑になる（中-2） |
| `DELETE FROM setups WHERE name IS NULL;` | 0 件 | 黙って緑になる（中-2） |
| `DELETE FROM moves WHERE category='rush_variant' AND id > 100000;` | 0 件 | 検査できない（高-1。準備に利用者のラッシュ版が無い） |
| `DELETE FROM tags WHERE id = 1;`（seed のタグ） | 2 件（combo_tags ほか） | 赤になる（良い） |
| `UPDATE users SET main_character_id = NULL WHERE name='default'` | 1 件（users） | 赤になる（良い） |
| `UPDATE combos SET deleted_at = NULL`（ゴミ箱の行を戻す） | 1 件（combos） | 赤になる（良い） |

## 設計準拠性以外の指摘事項

### 高-1　`moves` の除外理由が HEAD の事実と食い違う（母集団の判断）

- 完了報告 §2.2 の `moves` の行は「同上（利用者が行を足す経路が無い）」と書いている。テストの 117〜118 行目も「ゲームデータだけを持つ 5 表＝… moves …」と書いている。
- HEAD の事実は次のとおりである。
  - `internal/api/move/routes.go:15-16` に `PATCH /moves/:id` と `POST /moves/:id/rush-variant` があり、`cmd/tacpendium/main.go:543` で本番の `apiGroup` に登録されている。デバッグビルドに限った経路ではない。
  - `internal/repository/move/rush.go` の `insertRushVariantSQL` は、`moves` に**新しい行を INSERT する**。
  - 画面は `web/src/router.tsx:46` の `/moves/edit`（`MovesEditGridPage`）である。`M38-02`（2026-09-17）で Header の導線だけを外したが、URL を直接打てば届く。本画面の冒頭コメントには「意図して残してある」とある。
- ⇒ `v0.1.0` の利用者の DB の `moves` には、利用者の操作で作られた行（ラッシュ版）と、利用者が編集した値が在りうる。コンボの `combo_steps.move_id` や `starter_move_id` が、その行を指すこともある。現状の準備の行にはそのような行が無い。このため、後続の seed のマイグレが「seed に無い `moves` の行」を消しても、検査は何も言わない（上の表の実験）。
- 指示書 §9.1 は「利用者が作る行の表の一覧」を「推測で進めてはいけない事項」に挙げている。チェックリスト §9 も「表が漏れている」を重大としている。完了報告 §2.2 は判断の根拠を「推測」と明示しているが、その推測が実査と合わない。
- **取るべき手当て**：次の (a)(b) のどちらかを選ぶ。どちらを選ぶかは、利用者データの扱いに関わるためハード列に当たり、開発者の判断が要る。
  - (a) `moves` を「混在の表」として含める。ラッシュ版の行を 1 行足し（`original_move_id` と code `rush_<元技>` で目印にする）、`combo_steps` から参照させ、`destroyCases` に 1 本足す。
  - (b) 除外する理由を「FR703 の開発者向け経路であり、技データの是正はマイグレで上書きする方針（`MovesEditGridPage.tsx` 冒頭）」に書き直し、開発者の確認を得る。
- どちらの場合も、テストの 117〜118 行目の「ゲームデータだけを持つ」は事実と食い違うため直すこと。**実装と合わない記述がコード上に残る型**であり、テストでは検出できない。

### 高-2　`mv()` の godoc「技が消えれば NOT NULL 違反で準備が落ちる」は、NULL 可の列では成り立たない

- 96 行目は「★id を直書きしない。見本の技が seed から消えれば NOT NULL 違反で準備が落ちる(黙って緑にならない)」と書いている。
- しかし `mv()` を渡している列のうち、`combos.starter_move_id`・`combo_steps.move_id`・`setup_steps.move_id` は NULL を許す。`ch()` を渡している `users.main_character_id` も NULL を許す。サブクエリが 0 行なら、NULL が黙って入る。
- 実験で確かめた。`combo_steps` の 1 行目を `mv("ryu","no_such_move")` にし、`users` の UPDATE を `ch("no_such_char")` に変えた。それでも `TestForwardCompat_V010ToHEAD_KeepsUserRows` は `ok` のままだった。
- 現状では v9 の seed を sha256 で固定しているため、実害は出ない。しかし、次の始端の手順 3（「始端ごとに INSERT を分ける」）で v0.2.0 用の INSERT を書く後任は、この godoc を前提に写す。その結果、「参照が NULL になって値の比較が弱くなったのに緑のまま」という型が複製される。
- **取るべき手当て**：godoc を事実に合わせる（「NOT NULL の列でだけ落ちる。NULL 可の列では NULL が入る」）。あわせて、INSERT 後に「指紋の中の move code・character code が空でないこと」を前提確認に足すのが望ましい。

### 中-1　指紋と準備の行が、`combos` の 32 列のうち 15 列を扱っていない

- 扱っていない列は次の 15 列である：`sa_available_at_start`・`drive_damage`・`opponent_stance`・`opponent_size`・`knockdown_advantage`・`sa_gauge_consumed`・`drive_gauge_consumed`・`video_path`・`image_path`・`materialized_from_combo_id`・`superseded_by_combo_id`・`start_position_mass`・`carry_distance_mass`・`created_at`・`updated_at`。
- 準備の行もこれらの列を埋めていない（すべて NULL か DEFAULT）。このため、SQLite の「表の作り直し」型のマイグレ（新しい表を CREATE → `INSERT … SELECT <列の列挙>` → DROP → RENAME）で列をコピーし忘れても、検出できない。これは `000010` 以降で最も起きやすい事故の形であり、実験でも 0 件のまま緑だった。
- `materialized_from_combo_id` と `superseded_by_combo_id` は、利用者の行どうしの参照である。準備に無いため、主張 (3) もこの 2 列の宙吊りを見られない。
- `created_at` と `updated_at` は一覧の並び順（`idx_combos_updated_at`）に効く、利用者から見える値である。`setups` と `combo_punish_*` の時刻の列も同じく扱っていない。
- 指示書は「主な値」としか書いていないため、違反ではない。しかし、最重要ゲート（黙って緑にならない）の強さに直接効く。**取るべき手当て**：準備の行でこれらの列に NULL でない値を入れる（時刻の列は固定の値を明示して INSERT する）。そのうえで指紋に含める。

### 中-2　目印を NULL 可の列に置いているため、その列が NULL の利用者の行を表せない

- 目印の列は `combos.memo`・`setups.name`・`combo_punish_prunings.note`・`combo_punish_starters.note` であり、どれも NULL を許す。実際の利用者の行では、これらの列が NULL であることが普通にある（メモ無しのコンボ、名前の無いセットプレイ、メモ無しの剪定・採用）。
- 「その列が NULL の行」だけを落とす型のマイグレは検出できない。実験では `DELETE … WHERE memo IS NULL` と `DELETE … WHERE name IS NULL` が 0 件のまま緑だった。現実に起きうる形は、たとえば作り直した表で当該の列を `NOT NULL` にし、`INSERT OR IGNORE … SELECT` で移す場合である。NOT NULL に違反する行は IGNORE で黙って捨てられる。
- **取るべき手当て**：目印を持たない（NULL の）行を表ごとに 1 行ずつ足す。それらの行は別の列（`link`・`recipe_cache`・`description` 等）で見分けるか、「目印付きの行の件数 ＋ 表全体の件数」の 2 本で比べる。

### 中-3　seed の行に対する利用者の編集を、`users.default` 以外で扱っていない

- `tags` の id 1〜3（使用中・練習中・頻度低下）は、`PATCH /tags/:id` と `DELETE /tags/:id` で利用者が改名・色の変更・削除できる。`internal/service/tag/service.go` に seed のタグを守る分岐は無い。`users.default` も `M22-02` で改名できる。
- 準備の行は seed のタグを「付与の先」として使うだけで、編集していない。このため、後続の seed のマイグレが seed のタグを初期値へ戻す型（`UPDATE tags SET color=… WHERE id=1`、あるいは消した seed のタグを復活させる再投入）を検出できない。
- **取るべき手当て**：seed のタグ 1 行の色または名前を変える UPDATE と、別の 1 行を消す DELETE（`combo_tags` の付与が無いもの）を準備に足す。指紋は seed のタグも対象にし、「消した行が戻らないこと」を主張する。

### 中-4　正当な変更で指紋が赤くなったときの直し方が、冒頭の注記に無い

- 指紋は「前（v9 のスキーマ）」と「後（HEAD のスキーマ）」に同じクエリを流す。このため、`000010` 以降で列の改名や表の分割があった場合、あるいは開発者が承認した値の変換（例：`situation` の JSON の正規化）があった場合は、正当な変更でも (2) が赤くなる。
- そのとき後任が取りやすい直し方は、表を `userRowTables` から外すか、列を指紋から外すことである。しかし、それは検査を弱める方向の変更である。
- 次の始端の手順 3 は INSERT の分け方だけを述べており、この場面を扱っていない。**取るべき手当て**：冒頭の注記に 1 段を足す。内容は「指紋のクエリを『前用』と『後用』に分けてよい。表や列を外すのは開発者の承認がある場合だけ。値の変換は、期待値の写像として明示する」の 3 点である。

### 低-1　完了報告 §2.1 の照合方法の書き方

「テストの定数表を同報告から写し、テストが緑であることで照合した」と書いている。これで確かめられるのは「定数表 ＝ HEAD」だけであり、「報告 ＝ 定数表」は写し間違いが無いという前提に頼っている。値そのものはレビュー担当が 3 者の `diff` で一致を確かめたので、実害は無い。今後の型としては、`diff` の逐語を貼ることを推奨する。

### 低-2　`users` の指紋に `password_hash` と `created_at` が無い

認証は `config.toml` 側にあり、`password_hash` は準備でも NULL である。そのため影響は小さい。中-1 と同じ直し方で一緒に足せる。

## 推奨修正（優先度別）

- 高（M42完了前に修正必須）:
  - 高-1：`moves` の除外理由が HEAD の事実（本番ルータの `POST /api/moves/:id/rush-variant`・`PATCH /api/moves/:id`、`/moves/edit`）と食い違う。含めるか、理由を書き直して開発者の確認を得るか、どちらかにする。テストの 117〜118 行目の「ゲームデータだけを持つ」も直す。
  - 高-2：`mv()` の godoc「NOT NULL 違反で準備が落ちる」は、NULL 可の列（`starter_move_id`・`combo_steps.move_id`・`setup_steps.move_id`・`main_character_id`）では成り立たない。記述を直し、可能なら「参照が解決したこと」の前提確認を足す。
- 中（M43着手と並行可）:
  - 中-1：`combos` の 15 列（時刻の列・自己参照の列・メディアの列等）を、準備の行と指紋に足す。
  - 中-2：目印の列が NULL の利用者の行を表せない。目印の無い行を足し、表全体の件数でも比べる。
  - 中-3：seed のタグ（id 1〜3）の利用者による編集・削除を、準備の行と指紋に足す。
  - 中-4：正当なスキーマ・データの変更で赤くなったときの直し方（前用・後用のクエリの分け方、外すには承認が要ること）を冒頭の注記に足す。
- 低（将来対応）:
  - 低-1：sha256 の照合を `diff` の逐語で完了報告に残す。
  - 低-2：`users` の指紋に `password_hash`・`created_at` を足す。

## 良かった点

- **検査の関数が問題を戻り値で返す**（`t` は準備の失敗にだけ使う）。このため、破壊確認が「赤くなること」を `t` を汚さずに主張できている。`fkCheck` を件数を返す形で持ち直した判断と理由も、明快である。
- **id ではなく code と名前で指紋を取っている**。seed の id を振り直しても偽の赤は出ない。一方で、参照先が消えれば INNER JOIN で件数が変わって赤になる。偽の赤と偽の緑を両方とも意識した設計である。
- **前の指紋が 0 件なら `Fatalf` にする前提確認がある**。「0 == 0 で緑」の型を先回りして塞いでいる。
- **重ねるマイグレの版を「HEAD の最大版 + 1」で動的に決めている**。さらに、`userRowTables` の全表が `destroyCases` にあることを自己検査している。表を足したときに破壊確認を足し忘れる型が、機械的に止まる。
- 破壊確認に、件数を変えない型（`combos_value_rewritten`）とゴミ箱の行だけが消える型（`combos_trash_purged`）を含めている。特に後者は、主張 (2) を外したときに (3) だけが反応することを示しており、(2) が要る理由の実例になっている。
- sha256 の表の名前（`v010…`）を「どのリリースと同じであることの守りか」として扱い、次の始端では別の表を足す方針を書いている。後任が表を 1 本に混ぜる事故を防ぐ。
- `git diff --stat` による差分の範囲（新規 2 ファイル、deletions 0）と、「N 件」の数字がすべて実数と一致していた。

## 制約事項

- 本レビューは、コード上で判定できる範囲だけを対象にした。実際の動作確認・パフォーマンス・実機テストは別途行う必要がある。
- レビュー担当が実行したのは、`go test ./...`（`ok` 60・FAIL 0）、`-run ForwardCompat`（PASS 22）、`go vet`、`gofmt`、`check-md-emphasis.sh`（完了報告に対して）、およびリポジトリ外のスクラッチのコピーでの実験（上の表）である。リポジトリ内のファイルは変更していない。
- 不明：`v0.1.0` の配布時点で `/moves/edit` を実際に使った利用者がいるかどうかは、コードからは判断できない（高-1 の (a)・(b) を選ぶための入力になる）。
- 完了報告の「レビュー」欄と「Phase D」欄（常設の検査・progress-log の索引行・設計伝達レポート）は、意図されたプレースホルダのため評価していない。

---

## 取り込み結果（自動トリアージ）

製造（`/ipf M42-04` Phase C）が 2026-09-23 に記入した。**8 件すべてを採用し、不採用は 0 件（「高」の不採用も 0 件）。** 取り込みのコミットは `185f694`（高-1・高-2・中-1〜3・低-2）と `f78f367`（中-4）。低-1 は完了報告の側で対応した。

| ID | 採否 | 理由と取り込みの内容 |
|---|---|---|
| 高-1 | 採用（(a) を部分採用） | 製造も `internal/api/move/routes.go` と `internal/repository/move/rush.go` の `insertRushVariantSQL` を読み、事実を確かめた。`POST /api/moves/:id/rush-variant` が作る利用者の rush 行を、母集団へ含めた（17 表）。この行は `raw_data` の目印で見分ける。元技は「rush 行をまだ持たない地上の normal / unique」から動的に選ぶ。ryu は seed で全対象に rush 行を持つことを実測した（ryu で絞ると 0 行で、前提確認が赤になった）。破壊確認 `moves`＝`DELETE FROM moves WHERE category='rush_variant'` も足した。**`PATCH /api/moves/:id` による seed の技の値の編集は含めていない**。seed の値は後続の seed 更新が正当に上書きする対象であり、ここで固定すると正当な seed 更新で赤くなるためである。**推測であり、開発者の確認事項として完了報告・設計伝達レポートへ上げる**。テスト冒頭の「ゲームデータだけを持つ 5 表」は「4 表」へ直した |
| 高-2 | 採用 | godoc を直した。`seedRefs`（見本の seed 行の一覧）を置き、準備の前に全件が 1 件ずつ在ることを確かめる。欠けていれば `t.Fatalf` で止まる。利用者の rush 行を参照する `combo_steps` も、`moves` の前提確認（0 件なら赤）で守られる |
| 中-1 | 採用 | `combos` の指紋を 32 列すべてへ広げた。自己参照 2 列は、参照先の `memo` で比べる。準備の行も、全列に値を持つ 1 行と、`superseded_by` ／ `materialized_from` を張った行を足した。破壊確認 `combos_column_dropped` も足した。`setups` と確反系 4 表の時刻列も指紋へ足した |
| 中-2 | 採用 | 利用者の行だけを持つ表（`combos` ／ `setups` とその子）は、目印で絞らず全行を取る形へ改めた。並びは Go 側で整列する。`memo` の無いコンボと `name` の無いセットプレイを準備へ足した。破壊確認 `combos_memo_null` も足した |
| 中-3 | 採用 | `tags` ／ `users` は全行を取る形へ改めた（seed の行も利用者が編集できるため）。準備で seed のタグ id 2 を改名・色変更し、id 3 を削除した。改名後のタグへの付与も足した。破壊確認 `tags_seed_reset` も足した |
| 中-4 | 採用 | 冒頭へ「正当な変更で赤くなったときの直し方」を足した。前用・後用のクエリを分ける仕組みとして `userRowTable.after` を足した。あわせて、表・列・破壊確認を外すことは承認なしに行わないこと、赤の原因が本物の消失ならマイグレを直すことを書いた |
| 低-1 | 採用 | 完了報告 §2.1 へ `diff`（M42-01 報告の 18 行 ⇔ `sha256sum` の実測）の逐語を貼った |
| 低-2 | 採用 | `users` の指紋へ `password_hash`・`created_at` を足した。準備の利用者 2 に `password_hash` の見本値を入れた |

- **取り込み後の実測**
  - `-run ForwardCompat` は PASS 26 ／ FAIL 0（破壊確認は 22 本）。
  - `go test ./...` は EXIT=0 ／ FAIL 0 ／ ok 60。
  - 主張 (2) を外すと、破壊確認 22 本すべてと親が赤になった（FAIL 23）。
  - 逐語は完了報告 §4。
- **不明（レビュー §不明）**：v0.1.0 時点で `/moves/edit` を使った利用者がいるか。高-1 を (a) の側で取り込んだため、利用者が生成した rush 行はいずれにせよ守られる。seed の技の値の編集を守るかどうかは、上記のとおり開発者の確認事項である。
  - **決着（開発者裁定 2026-09-23）**：残さない。同画面は URL 直打ちでしか遷移できず、記載もしていない。将来は「セットプレイに出すだけの特殊な技」だけが編集対象になる（完了報告 §2.2）。
- **再レビュー**：往復は初回の 1 回だけである（上限 2 回の内側）。未解消のまま停止した項目は無い。
