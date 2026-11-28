# M42-04 完了報告：`v0.1.0` の DB からの前進を守る検査（前方互換の検査）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M42-04-forward-compat-check-from-v010.md` v1.0.0 |
| 型 | 実装サブ（テストを足すだけ）。CHANGE は起票しない |
| 実行 | `/ipf M42-04`（`implement_plan_full`）／ 2026-09-23 |
| 着手基点 | `db5b1d88cd843484f308c92e0fbad3de84164dbb` |
| 成果物 | `internal/infra/migration/forward_compat_v010_test.go`（新規・1 ファイル） |
| レビュー | `docs/progress/m42-04-review.md`（fresh subagent。指摘 8 件＝高 2 ／ 中 4 ／ 低 2。全件採用） |

---

## 1. 要約

- **3 本のテストを足した。**
  - `TestForwardCompat_V010ToHEAD_KeepsUserRows`（前進の検査）
  - `TestForwardCompat_V010Migrations_SHA256Pinned`（9 本 18 ファイルの sha256 の固定）
  - `TestForwardCompat_DetectsUserRowLoss`（破壊確認。サブテスト 22 本）
- **前進の検査の流れ**は次の 3 段である。
  1. HEAD の埋め込みマイグレで v9 の DB を作る（`m.Migrate(9)`）。
  2. 利用者が行を作る 17 表のすべてに、アプリと同じ DSN（`db.Open`＝foreign_keys ON）で利用者の行を足す（seed の行への利用者の編集を含む）。
  3. HEAD の `m.Up()` を当てる。
- **前進の検査の主張**は 3 つである。
  - (1) Up がエラーにならない
  - (2) 表ごとに、利用者の行が件数と主な値で一致する
  - (3) `PRAGMA foreign_key_check` の違反が 0
- **HEAD は v9 のままである。** そのため現時点の前進は「何もしない」であり、そのとおり緑になる（レビューチェックリスト N-2）。`000010` 以降が足されたときに効く。
- **利用者の行は id で見分けない。** seed の表への参照は、code を JOIN した値で比べる。こうすると、seed の再生成で id が振り直されても偽の赤は出ない。一方で、利用者の行が消えたり値が変わったりすれば赤になる。行の絞り方は §2.4 に書いた。
- `migrate.go` ・マイグレ・seed ・`REUSE.toml` ・`go.mod`/`go.sum` ・`web/` の差分は 0。新規依存も 0（`testing/fstest` ・`crypto/sha256` は標準ライブラリ）。

---

## 2. §3.3 着手前の確認

### 2.1 9 本の sha256（§3.3-1）

HEAD（`db5b1d8`）の `sha256sum` を、`M42-01` 報告 §0.2-2 の 18 行（同報告の 77〜94 行目）と `diff` で突き合わせた（レビュー 低-1 を受けて逐語で残す）。

```text
$ diff <(sed -n 77,94p docs/progress/M42-01-report.md | sed 's/^ *//') <(sha256sum migrations/00000[1-9]_*) && echo SHA_DIFF_EMPTY
SHA_DIFF_EMPTY
```

- **18 行すべて一致した。** HEAD の `migrations/` は 18 ファイルで、最大版は 9 である。
- テストの定数表は同報告から写した。§4.3 (b) のとおり、値を 1 文字変えると赤になる。
- レビュアーも 3 者（報告 ／ 定数表 ／ 実ファイル）を独立に `diff` し、一致を確かめている。

### 2.2 利用者が作る行を持つ表（§3.3-2）

母集団は `migrations/000001_init_schema.up.sql` の全 21 表である。**17 表を含め、4 表を含めない。**

| 表 | 扱い | 準備で足した・変えた行 | 指紋の行数 |
|---|---|---|---|
| `users` | 含める（混在。全行） | INSERT 1（`M42-04:player2`・`password_hash` あり）＋ seed の利用者 `default` の `main_character_id` を UPDATE（DB に持つ設定） | 2 |
| `tags` | 含める（混在。全行） | INSERT 2（利用者 1・2 のタグ）＋ seed のタグ id 2 の改名・色変更 ＋ seed のタグ id 3 の削除 | 4 |
| `presets` | 含める（混在。`is_builtin=0`） | INSERT 1（カスタムプリセット） | 1 |
| `preset_aliases` | 含める（混在。カスタムプリセットの行） | INSERT 1 | 1 |
| `moves` | **含める（混在。利用者が生成した rush 行）** | INSERT 1。`insertRushVariantSQL` と同じ列で作る。元技は「rush 行をまだ持たない地上の normal / unique」の先頭で、動的に選ぶ | 1 |
| `setups` | 含める（全行） | INSERT 3（通常 ＋ ゴミ箱 ＋ 名前の無い行） | 3 |
| `setup_steps` | 含める（全行） | INSERT 1 | 1 |
| `combos` | 含める（全行・32 列すべて） | INSERT 5（全列に値を持つ行 ＋ 下書き ＋ ゴミ箱 ＋ `memo` の無い行 ＋ 旧版）＋ 自己参照 2 本の UPDATE（`superseded_by` ／ `materialized_from`） | 5 |
| `combo_steps` | 含める（全行） | INSERT 3（うち 1 行は利用者の rush 行を参照） | 3 |
| `combo_tags` | 含める（全行） | INSERT 4（利用者タグ ×2 ＋ seed のタグ id 1 ＋ 改名した seed のタグ id 2） | 4 |
| `combo_setups` | 含める（全行） | INSERT 1 | 1 |
| `combo_setup_results` | 含める（全行） | INSERT 2 | 2 |
| `combo_oki_options` | 含める（全行） | INSERT 2 | 2 |
| `combo_punishes` | 含める（全行） | INSERT 1 | 1 |
| `combo_punish_curations` | 含める（全行） | INSERT 1 | 1 |
| `combo_punish_prunings` | 含める（全行） | INSERT 1 | 1 |
| `combo_punish_starters` | 含める（全行） | INSERT 1 | 1 |
| `games` | **含めない** | seed の 1 行だけ。アプリに利用者が行を足す経路が無い（対象は SF6 のみ） | — |
| `characters` | **含めない** | ゲームデータ（`check-migration-license.sh` の `GAME_TABLES`）。利用者が行を足す経路が無い | — |
| `move_commands` | **含めない** | 同上 | — |
| `move_derivations` | **含めない** | 同上 | — |

- 準備の SQL は、INSERT 31 行と、seed の行 ／ 自己参照への編集 5 件（UPDATE 4 ／ DELETE 1）である。
- 設定を DB に持つもの：スキーマ上は `users.main_character_id` だけである。UI 状態は localStorage（`web/CLAUDE.md` §1）、アプリ設定は TOML にあり、DB には無い。
- **`moves` を含めた経緯（レビュー 高-1）**：初版は `moves` を「利用者が行を足す経路が無い」として除外していた。しかし本番ルータの `POST /api/moves/:id/rush-variant` が `moves` へ行を INSERT するため、誤りだった。製造も `internal/api/move/routes.go` と `internal/repository/move/rush.go` で確かめた。
- **開発者裁定（2026-09-23）＝ seed の技の値の編集は残さない**：`PATCH /api/moves/:id` による seed の技の値の編集は、守る対象に含めない（実装どおり）。
  - 開発者の理由（要旨）：同画面 `/moves/edit` は URL 直打ちでしか遷移できず、存在もどこにも記載していない。
  - 将来、同画面で編集できるのは「セットプレイに出すだけの特殊な技」だけになる。これはアプリが対応できなかった部分を利用者が個別に埋めるものなので、ゲームのアップデートが入っても上書きされずに残る。
  - ⇒ その編集を実装するサブで、その値を本検査（`moves` の指紋）へ足す必要がある。テストの godoc にも同じ申し送りを書いた。
- **開発者の実データ確認（2026-09-23）**：手元の v0.1.0 の DB で `schema_migrations` が `9|0`（version 9・dirty でない）だった。⇒ 「v0.1.0 の DB ＝ v9」の前提は実データでも成り立つ。
- **推測**：「含めない 4 表」は、スキーマ、`GAME_TABLES` / `APP_TABLES`（`scripts/check-migration-license.sh`）の仕分け、本番コードの書き込み経路から判断した。書き込み経路は `grep -rniE "(INSERT INTO|UPDATE|DELETE FROM) +(games|characters|move_commands|move_derivations)\b" internal --include=*.go` で走査した（テストを除く）。ヒットは次の 3 系統だけだった。
  - `internal/seedgen/`：seed の生成器であり、実行時の経路ではない。
  - `internal/repository/character/upsert.go` の `UpsertByCode`：インタフェースに宣言があるだけで、テスト以外に呼び出し元が 0 件である（`grep -rn "UpsertByCode(" internal cmd` で確認）。

### 2.3 足場（§3.3-3）

- `newMigrator`（`helpers_test.go`）はソースが `tacpendium.MigrationsFS` に固定されており、`fs.FS` を渡せない。`migrate.go` の `Run()` は `M42-02` が変える。
- ⇒ **どちらも使わず**、`golang-migrate`（`iofs.New` ＋ `sqlitemig.WithInstance` ＋ `migrate.NewWithInstance`）を直接使うファイルローカルの小道具 `openMigratorFS` を作った。マイグレ接続は既存と同じ FK=OFF である。
- 利用者の行の INSERT と前進後の読み取りには `internal/infra/db.Open`（アプリと同じ DSN）を使った。
- `fkCheck` は `t.Errorf` で直接落とすため、破壊確認では「赤くなること」を観測できない。そこで同じ判定（`PRAGMA foreign_key_check` ＋ `rows.Err()`）を件数で返す `foreignKeyViolations` をファイル内に置いた。

### 2.4 seed の行と利用者の行の見分け方（§3.3-4）

- **利用者の行だけを持つ表**（`combos` ／ `setups` とその子）は、**目印で絞らず全行を取る**。そのため、`memo` の無いコンボも見える（レビュー 中-2）。
- **seed と利用者が混ざる表**は、次のように絞る。
  - 構造の述語で seed の行を外す：`presets.is_builtin = 0` ／ カスタムプリセットの別名 ／ `moves.raw_data` の目印。
  - `users` と `tags` は、seed の行も利用者が編集できるため、全行を取る（同 中-3）。
- 参照先が seed の表（`characters` / `moves` / `tags`）の列は、id ではなく code（タグは name）を JOIN した値で比べる。`combos` の自己参照は、参照先の `memo` で比べる。
- ⇒ 後から seed のマイグレが seed の行を入れ替えても（id が振り直されても）、利用者の行が参照ごと残っていれば緑になる。消えるか値が変われば赤になる。
- **見本の seed 行が消えたとき（レビュー 高-2）**：`mv` / `ch` は id をサブクエリで引く。NULL を許す列では、見本が消えても NULL が黙って入り、「NULL == NULL」で緑になる。そこで準備の前に、`seedRefs` の全件が 1 件ずつ在ることを確かめる。欠けていれば `t.Fatalf` で止まる。各表の指紋が 1 件以上あることも、前提として確かめる（初版からある）。
  - この前提確認は、実装中に 1 度実際に効いた。rush 行の元技を ryu で絞っていたとき、ryu は seed で全対象に rush 行を持つため INSERT が 0 行になった。そのとき、`moves: 足したはずの利用者の行が 0 件` で赤になった。

---

## 3. DoD の充足（指示書 §7）

### 7.1 機能要件

| # | 要件 | 状態 | 根拠 |
|---|---|---|---|
| 1 | §4.1 の前進の検査が緑 | 満たす | §4.1 の出力 `TestForwardCompat_V010ToHEAD_KeepsUserRows/from_v9` PASS |
| 2 | §4.2 の sha256 の固定が緑で、値が M42-01 報告 §0.2-2 と一致 | 満たす | §2.1 の `diff` ／ §4.1 の出力 ／ §4.3 (b)（値を 1 文字変えると赤） |
| 3 | §4.3 の破壊確認が表ごとに赤くなることを主張して緑 | 満たす | 表ごとの 17 本 ＋ 型ごとの 5 本（値の書き換え ／ ゴミ箱だけ消える ／ `memo` の無い行だけ消える ／ 列の写し落とし ／ seed のタグの巻き戻し）＝ 22 サブテストが PASS（§4.1）。全表が破壊確認を持つことは、同テスト冒頭の網羅検査で守る |
| 4 | 表の一覧と足した行の件数が完了報告にある | 満たす | §2.2 |
| 5 | ファイル冒頭に「本ファイルの終端は HEAD である」と次の始端の手順 | 満たす | テストファイルの冒頭注記（終端 HEAD ／ 正当な変更で赤くなったときの直し方 ／ 次の始端の手順） |

### 7.2 自己テスト

§4 に逐語で貼った。Vitest と E2E は回していない。§4.4 の `git diff --stat` のとおり `web/` に触れていないためである（指示書 §7.2）。

### 7.3 品質チェック

- 新規依存 0。`migrate.go` ・マイグレ・seed の差分 0（§4.4）。
- 常設の検査：§8 に記録した（完了報告を書き終えた後に取り直した値）。

### 7.4 ドキュメント

- `progress-log.md` への索引行：末尾へ `### M42-04` 節を追記済み（Phase D）。
- `check-md-emphasis.sh`：本書とレビュー報告を渡して検出 0 行（§8）。
- CHANGE：無い。`SUPP-001` §5.5.2 の規約は変えていない（規約 (2) に従い、冒頭に終端 HEAD を明記した）。
- 設計伝達レポート：`docs/handover/design-reports/20260923-m42-04-design-exceptions.md`（Phase D で作成）。

---

## 4. 実測の記録（逐語）

**以下は Phase C の取り込み後（コミット `f78f367`）の実測である。** Phase A 時点の実測（PASS 22 ／ 破壊確認 18 本）は、取り込みで置き換わった。

### 4.1 足したテストの単独実行

```text
$ go test ./internal/infra/migration/ -run ForwardCompat -count=1 -v > fc3.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^\s*--- PASS" fc3.txt
26
$ grep -cE "^\s*--- FAIL" fc3.txt
0
--- PASS: TestForwardCompat_V010Migrations_SHA256Pinned (0.00s)
--- PASS: TestForwardCompat_V010ToHEAD_KeepsUserRows (0.00s)
    --- PASS: TestForwardCompat_V010ToHEAD_KeepsUserRows/from_v9 (0.26s)
--- PASS: TestForwardCompat_DetectsUserRowLoss (0.00s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/users (0.27s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combo_oki_options (0.27s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combos (0.27s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combo_setups (0.21s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combo_setup_results (0.22s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combo_tags (0.22s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combo_steps (0.23s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/setup_steps (0.20s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/preset_aliases (0.22s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/setups (0.22s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/presets (0.21s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/tags (0.23s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combos_trash_purged (0.23s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combos_value_rewritten (0.23s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combos_memo_null (0.25s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/tags_seed_reset (0.20s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combos_column_dropped (0.24s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combo_punish_prunings (0.25s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combo_punish_starters (0.25s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/moves (0.18s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combo_punish_curations (0.16s)
    --- PASS: TestForwardCompat_DetectsUserRowLoss/combo_punishes (0.16s)
ok  	github.com/plexiblinp/tacpendium/internal/infra/migration	1.359s
```

26 件の内訳は、親テスト 3 ＋ `from_v9` 1 ＋ 破壊確認のサブテスト 22 である。

### 4.2 全数テスト ／ gofmt ／ go vet

```text
$ go test ./... > gotest3.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" gotest3.txt
0
$ grep -c FAIL gotest3.txt
0
$ grep -cE "^ok" gotest3.txt
60
$ gofmt -l internal/infra/migration/
（出力なし）
$ go vet ./internal/infra/migration/ && echo VET_OK
VET_OK
```

### 4.3 破壊確認（指示書 §5）

**(a) 主張 (2) を外すと、§4.3 のテストが赤くならなくなる**（＝§4.3 は §4.1 の主張 (2) に依っている）。

`checkForwardCompat` の `if want := before[tb.name]; !equalStrings(want, after)` を一時的に `false && !equalStrings(...)` へ書き換えて回し、その後で元へ戻した（戻した後の `grep -c 'false && '` は 0）。取り込み後（`185f694` の内容）で取り直した。

```text
$ go test ./internal/infra/migration/ -run 'ForwardCompat_DetectsUserRowLoss' -count=1 > break2.txt 2>&1; echo "BREAK_EXIT=$?"
BREAK_EXIT=1
$ grep -cE "^\s*--- FAIL" break2.txt
23
$ grep -cE "^\s*--- PASS" break2.txt
0
    --- FAIL: TestForwardCompat_DetectsUserRowLoss/moves (0.22s)
        forward_compat_v010_test.go:709: 利用者の行を壊すマイグレ "DELETE FROM moves WHERE category = 'rush_variant';" を重ねたのに、主張 (2) が moves を名指ししなかった(検査が黙って緑になる)
              返った問題=[(3) foreign_key_check の違反が 1485 件(宙吊りの参照)]
    --- FAIL: TestForwardCompat_DetectsUserRowLoss/tags_seed_reset (0.21s)
        forward_compat_v010_test.go:709: 利用者の行を壊すマイグレ "UPDATE tags SET name = '練習中', color = '#3B82F6' WHERE id = 2;" を重ねたのに、主張 (2) が tags を名指ししなかった(検査が黙って緑になる)
              返った問題=[]
    --- FAIL: TestForwardCompat_DetectsUserRowLoss/combos_column_dropped (0.24s)
        forward_compat_v010_test.go:709: 利用者の行を壊すマイグレ "UPDATE combos SET video_path = NULL, carry_distance_mass = NULL;" を重ねたのに、主張 (2) が combos を名指ししなかった(検査が黙って緑になる)
              返った問題=[]
    --- FAIL: TestForwardCompat_DetectsUserRowLoss/combos_memo_null (0.25s)
        forward_compat_v010_test.go:709: 利用者の行を壊すマイグレ "DELETE FROM combos WHERE memo IS NULL;" を重ねたのに、主張 (2) が combos を名指ししなかった(検査が黙って緑になる)
              返った問題=[]
```

- 23 件は、22 サブテストのすべてと親 1 である。
- 値の書き換えや、子を持たない行の消失は、主張 (3) では拾えない（`返った問題=[]`）。**⇒ 主張 (2) が無ければ、検査は黙って緑になる。**
- Phase A 時点（破壊確認 18 本）でも同じ実験をして、FAIL 19 件（18 ＋ 親）を得ている。

**(b) sha256 の固定が書き換えで赤くなる。**

定数表の `000001_init_schema.down.sql` の先頭 1 文字を一時的に変えて回し、元へ戻した。

```text
$ go test ./internal/infra/migration/ -run 'SHA256Pinned' -count=1 > shabreak.txt 2>&1; echo "SHA_BREAK_EXIT=$?"
SHA_BREAK_EXIT=1
    forward_compat_v010_test.go:540: 000001_init_schema.down.sql: sha256 = a832a3715482c7b1a4403331df1f77c5ebb0d34888842d13d4d3dd054ad609ec, want 0832a3715482c7b1a4403331df1f77c5ebb0d34888842d13d4d3dd054ad609ec
        ★これは「v9 まで当てた DB が v0.1.0 の利用者の DB と同じである」ことの守りである。000001〜000009 を書き換えてよいのは、開発者が承認した場合だけ(M42-04・D-966)。承認を得て書き換えたなら、本表の値も同じ手番で直すこと
```

### 4.4 変更の統計（教訓 `E-225`）

Phase D の後（progress-log の追記と設計伝達レポートを含む・コミット前に staged で取得）：

```text
$ git diff --cached --stat db5b1d8
 .../20260923-m42-04-design-exceptions.md           | 102 +++
 docs/progress/M42-04-completion-report.md          | 274 ++++++++
 docs/progress/m42-04-review.md                     | 170 +++++
 docs/progress/progress-log.md                      |  16 +
 .../infra/migration/forward_compat_v010_test.go    | 722 +++++++++++++++++++++
 5 files changed, 1284 insertions(+)
$ git diff --stat db5b1d8 -- internal/infra/migration/migrate.go migrations/ go.mod go.sum REUSE.toml web/ internal/infra/migration/helpers_test.go internal/infra/migration/migrate_head_test.go | wc -l
0
```

- 新規のファイルはすべて insertions だけであり、deletions は 0 である。既存ファイルへの変更は `progress-log.md` の追記 16 行だけである。
- `web/` ・`migrations/` ・`migrate.go` ・`go.mod` ・既存の共通の小道具には触れていない（Vitest ／ E2E を回さない理由）。
- この統計を取った後に、本節と §8 を書き足した。そのため本書の行数は、上の値より増えている。

---

## 5. 次の始端の手順（指示書 §4.4）

テストファイル冒頭の注記と同じ内容である。`v0.2.0` を公開したら、次を行う。

1. v0.2.0 時点の最大版 N を `forwardCompatStarts` へ足す。v0.1.0（9）→ HEAD と v0.2.0（N）→ HEAD の 2 本が走る。9 は消さない。v0.1.0 の利用者が v0.2.0 を飛ばして来ることがあるためである。
2. v0.2.0 で増えた `000010`〜N の up / down の sha256 は、`v020MigrationSHA256` のような**別の表**として足し、同じ形のテストで固定する。`v010MigrationSHA256` には足さない。
3. 版 N のスキーマに合わない INSERT があれば、利用者の行の INSERT を始端ごとに分ける。v9 用の行は v9 のスキーマのまま残す。
4. `000010`〜N で利用者が行を作る表が増えたら、`userRowTables` と `destroyCases` へ足す。`userRowTables` へ足して `destroyCases` へ足し忘れた場合は、破壊確認のテスト冒頭の網羅検査で赤くなる。一方、`userRowTables` へ足し忘れた場合は機械では検出できない。スキーマの差分を読んで判断すること。

---

## 6. ■ 併せて更新が要るもの

- **CHANGE 番号の消費**：なし。
- **マイグレ連番の消費**：なし（`ls migrations/` は 18 ファイル・最大版 9 のまま）。
- **版を上げた文書**：なし。
- **`M43`（リリース）のサブが引く候補**：「リリース前に `go test ./internal/infra/migration/ -run ForwardCompat -count=1` を通す」。あわせて、リリース後に §5 の「次の始端の手順」を行う行も足す（受理の手番で設計卓が判断する）。
- **`M42-02` との関係**：本サブは `migrate.go` と `newMigrator` に依らない。`M42-02` の後も、本テストの修正は要らない見込みである。ただし `M42-02` が `db.Open` の DSN を変えた場合は、本テストの INSERT 経路もそれに追随する（アプリと同じ DSN を使うことが目的なので、追随は正しい）。
- 実施の状態：`progress-log` 索引行は追記済み。設計伝達レポートは作成済み。検査の結果は §8。

---

## 7. レビューと取り込み（Phase B ／ C）

- レビュー報告：`docs/progress/m42-04-review.md`（fresh subagent。レビュアーは自分でテストを回し、リポジトリ外のコピーで穴を実験した）。
- 指摘は 8 件（高 2 ／ 中 4 ／ 低 2）。**8 件すべてを採用し、不採用は 0 件（「高」の不採用も 0 件）。** 採否と理由は、レビュー報告の末尾「取り込み結果（自動トリアージ）」にある。
  - 高-1：`moves` の除外が HEAD と食い違っていた。rush-variant の経路があるため、利用者が生成した rush 行を含めた。seed の技の値の編集は含めていない（§2.2 の開発者確認事項）。
  - 高-2：`mv()` の godoc が NULL 可の列で成り立っていなかった。godoc を直し、`seedRefs` の存在確認を足した。
  - 中-1〜4 ／ 低-1・2：`combos` の全 32 列 ／ 目印に依らない全行比較 ／ seed のタグへの編集 ／ 正当な変更への直し方（`after`）／ sha256 の `diff` の逐語 ／ `users` の列。
- 取り込みのコミット：`185f694` ／ `f78f367`。
- 再レビューの往復：初回の 1 回だけ（上限 2 回の内側）。未解消のまま停止した項目は無い。

---

## 8. 常設の検査（Phase D・完了報告を書き終えた後に取り直した）

```text
$ bash scripts/check-artifact-integrity.sh; echo "EXIT=$?"      # 1 本目
結果: 違反なし
EXIT=0
$ bash scripts/check-progress-log-index.sh; echo "EXIT=$?"
OK  検査した 132 件すべてが progress-log に現れる(ALLOW 除外 17 件)
結果: 違反なし
EXIT=0
$ bash scripts/check-md-emphasis.sh docs/progress/M42-04-completion-report.md docs/progress/m42-04-review.md; echo "EXIT=$?"
検出: 0 行(ファイル指定のためベースライン比較を行わない)
EXIT=0
$ bash scripts/check-doc-inventory.sh > di.txt; echo "EXIT=$?"; grep -ci "m42-04" di.txt   # 情報提供型
EXIT=0
0
$ bash scripts/check-stop-discipline.sh; echo "EXIT=$?"
結果: 違反なし
EXIT=0
```

- 上の値は、本節以外の完了報告・progress-log の追記・設計伝達レポートを書き終えた後に取った。
- 本節を書き足した後にも、`check-md-emphasis.sh` と `check-progress-log-index.sh` を取り直した。両方とも EXIT=0 だった（検出 0 行 ／ 違反なし）。
