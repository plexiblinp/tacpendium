# M43-07 完了報告：適用済みマイグレの固定（10/13 の SF6 追従の前準備）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M43-07-applied-migration-freeze.md` **v2.0.0**（`D-1092`）。★開発者がチャットで渡した版を正とした。リポジトリ内のファイルは v1.0.0 のままで、**本サブでは変更していない**（開発者の指示＝マージ時の衝突を避けるため） |
| 実行 | `/ipf M43-07`（`implement_plan_full`）。v1.0.0 で Plan → 製造が改訂を依頼 → v2.0.0 で Plan をやり直し、承認を得てから実装した |
| 始めの状態 ・ブランチ | 着手時の `git status -sb` は **`## HEAD (no branch)`**（HEAD `498b158`）。⇒ `git branch claude/m43-07-work` を作り（切り替えない）、コミットのたびに `git branch -f claude/m43-07-work HEAD` で進めた |
| 着手基点 | `498b158` |
| 実施日 | 2026-10-01 |
| 段 | 段 (ii)（Go の infra のテスト ・`internal/seedgen` ・`cmd/seedgen` ・新しい内部パッケージ ・seed の手順書） |
| スキーマ ・マイグレ | **変更なし ・消費なし**（`migrations/` の差分 0） |
| 新規依存 | なし（`go.mod` の差分 0。標準ライブラリだけ） |
| CHANGE | `CHANGE-260`（起票のみ。規約の原稿は設計伝達レポート §1） |

---

## 1. 要約

- **判定の基準を「固定の一覧に載っているか」にした**（指示書 §1.2）。番号の大小や、手書きか生成かは問わない。
- **固定の一覧** `internal/migrationpin/applied.sha256` を新設した。
  - `sha256sum` 形式で 28 行（`000001`〜`000014` の up ・down）。
  - 新しい内部パッケージ `internal/migrationpin` に埋め込み、3 か所から引く（infra のテスト ・seedgen のテスト ・`cmd/seedgen`）。
- **固定の漏れの検査**: 未固定は、末尾にまとまっている限り何本でも許す。**固定済みの最大の番号以下に未固定のものが在れば赤**にする。
  - 赤の文面には「書き換えない／直すなら新しい連番で／固定し忘れていないか」を出す。
- **生成物テスト 2 本**（`000012` ・`000014`）とグラウンドトゥルースのテスト 3 本は、照らす先が固定済みなら今の CSV と照らさない。生成物テストは「在る」ことだけを確かめる。
  - `TACPENDIUM_UPDATE_GOLDEN=1` でも `cmd/seedgen` でも、固定済みのファイルへは書かない。
  - 未固定（作業中）のものは、今までどおり照らし合わせる。
- **`cmd/seedgen`**: 固定済みの stem を `-out` に渡すと、書かずにエラーで止まる。差分の案内は「固定済み／凍結 golden／未固定」の 3 通りに分けた。
- **`seed-progress.md`**: 「未固定だけ出し直す／完了報告の前に固定する／レビューで直すときは外す・出し直す・足し直す」の手順に書き直した。

## 2. 開発者の選択（Plan の承認の引用）

**Plan は `/root/.claude/plans/ipf-1-jazzy-cascade.md`。2026-10-01 に開発者が承認した（「進めてください」）。**

| # | 論点 | 開発者の選択 |
|---|---|---|
| v1.0.0 §9.4-1 | グラウンドトゥルース 3 本も縮めるか | 「まずは生成物のテストだけ。この 3 本は設計卓に判断してもらう」⇒ 設計卓が **案 A（縮める）** を選び、v2.0.0 §1.3-5 に入れた（`D-1092`） |
| v1.0.0 §9.4-2 | 番号が最大のマイグレの扱い | 「未マージだけ。1 サブで複数のマイグレを作る場合にも対応した方法を」⇒ 製造の対案（未固定は末尾にまとめる ＋ 固定は作ったサブが完了時に行う）を設計卓が採った（v2.0.0 §1.2 ・§1.3-2 ・3） |
| v2.0.0 §9.4-1 | 失われる主張の表（§4） | 承認 |
| v2.0.0 §9.4-2 | 固定の漏れの隙を本サブでは塞がない | 承認（製造に異論なし） |
| §9.2（推測） | 一覧の持ち方 | `internal/migrationpin` ＋ 埋め込みの `sha256sum` 形式（Plan に「推測」と明記して承認を得た） |

## 3. 着手前の確認の結果（指示書 §3.3）

| # | 結果 |
|---|---|
| 3.3-1 | 今の固定は `forward_compat_v010_test.go` の `v010MigrationSHA256`（18 件＝`000001`〜`000009`）だけで、`000010`〜`000014` は**固定なし**（HEAD `498b158`）。**一覧は別ファイルに分けた**（理由＝3 か所から引くため。テストファイル内の表は別パッケージから引けない）。v010 の表は v0.1.0 との同一性の守りとして残し、一覧と値が一致することを `TestAppliedMigrations_V010TableAgrees` で見る。**「末尾にまとまっている」の判定**＝一覧の番号の最大を `maxPinned` とし、`番号 ≦ maxPinned` の未固定を漏れとする（★同じ番号で up だけ固定 ・down が未固定、も漏れになる） |
| 3.3-2 | 生成物テストは `syncGeneratedMigration`（一覧を引数に取る純粋な関数）で分ける。固定済みなら render（CSV の読み込み）を呼ばず、update でも書かない。グラウンドトゥルースは `targetsPinned`（取り込みで `pinnedOrSkipCSV` から改名）で照らす先の固定を見る。**出し直しの止め方は 3 重**＝(1) `syncGeneratedMigration` が固定済みに書かない ／ (2) `assertGenerated` が書き先が固定済みなら `t.Fatalf` ／ (3) `cmd/seedgen` の `refusePinned` |
| 3.3-3 | §4 の表 |
| 3.3-4 | §6.3 に逐語 |
| 3.3-5 | **E2E の基準値（前景・実装前）**＝`make e2e` **EXIT=0 ／ 456 passed（9.8m）** |

**★v1.0.0 の Plan で見つけて改訂依頼に書いた事実**（v2.0.0 §1.4 に反映済み）——`TestGolden_*` も**今の CSV を読む**（凍結されているのは期待値だけ）。また、件数を固定したテスト ・HEAD と照らすテストも CSV を変えると赤になる。⇒ これらは本サブでは縮めない（次の波で期待値を更新するか、新しいマイグレを足して解く）。

## 4. 縮めて失われる主張（指示書 §3.3-3 ・§9.4-1）

| テスト | 照合が守っていた主張 | sha256 で代わりに守れるか ／ 守れないならそれでよい理由 | 残した主張 |
|---|---|---|---|
| `TestM4808_DeltaMigrationIsGenerated` | `000012` が今の CSV ＋ `FormatPreM4305` で再現できる | **中身の不変は守れる。再現性は失う。** 適用済みの中身は変えてはならず、変えるなら新しいマイグレを起こすため、今の CSV で再現できないのは正しい | 在ること。規則の退行は `TestM4808_GenerationMeasurements` ・`ExistingRowsSurvive` が見る |
| `TestM4305_MigrationIsGenerated` | `000014` が今の CSV ＋ `FormatCurrent` で再現できる | 同上 | 在ること。規則は `TestM4305_GenerationMeasurements` ・`OutOfScopeChangeStopsGeneration` ・`AerialCandidatesAreClassified` が見る |
| `TestRun_M4808_BuiltinAliasesMatchGenerator` | v11 ・v12 の DB の組み込みの行が、今の CSV の旧規則 ・新規則の出力と一致する | **失う。** v12 の DB は固定済みの `000001`〜`000012` だけで決まり、その中身は sha256 で凍結されている。CSV が先へ進めば一致しないのが正しい | なし（`t.Skip` で理由を出す） |
| `TestRun_M4808_AddsOnlyNewBuiltinAliases` | up の差分が「新規則 − 旧規則」（今の CSV）と一致する | 差分の**中身**との照合は失う | 追加だけ ・**足されるのは組み込みの numeric / srk だけ**（レビュー 高-1 で足した）・**707 行**（DB の実測なので CSV に依らない）・再 up が 1 回目の up と同じ ・カスタムの書き換えた行がそのまま ・down が忠実 |
| `TestRun_M4305_RewriteRoundTrip` | (1) v14 の組み込みの行が今の CSV の `FormatCurrent` の出力と一致する | (1) のうち「行の**中身**が今の CSV の出力と一致する」を失う | **「範囲の外の行は変わらない」は残した**（レビュー 中-1 で足した）＝v13 → v14 の組み込みの行の変化が numeric 書き換え 153 ・追加 73 ・削除 0 ／ srk 168 ・58 ・0（M43-05 の実測）と一致する。あわせて「再 up が 1 回目の up と同じ」。(2) down の全行一致 ・(3) カスタム ・キンバリーの 8 組 ・(4) `recipe_cache` はそのまま |

**★生成器と CSV の照合そのものは、次の未固定のマイグレ（作業中のサブ）で引き続き行われる。** 失うのは「マージ済みのものを今の CSV と照らす」主張だけである。

## 5. 実装

| ファイル | 内容 |
|---|---|
| `internal/migrationpin/migrationpin.go`（新規） | `Load` ・`Parse`（sha256sum 形式）・`Manifest.Has` ・`Pinned` ・`Version` ・`Check` ・`Guidance` ・`ManifestPath`。パッケージ文書に規則 ・一覧への足し方 ・レビューでの直し方を書いた |
| `internal/migrationpin/applied.sha256`（新規） | 28 行。`(cd migrations && sha256sum 0000{01..14}_*.sql)` の出力そのもの |
| `internal/migrationpin/migrationpin_test.go`（新規） | `TestCheck`（対照 ・1 バイト改変 ・消失 ・(a) ・(a') ・(b) ・(c) ・(c) の対照）・`TestParse` ・`TestLoad` |
| `internal/infra/migration/applied_migrations_pin_test.go`（新規） | `TestAppliedMigrations_SHA256Pinned`（埋め込みの migrations/ を一覧と照合）・`TestAppliedMigrations_V010TableAgrees` ・`targetsPinned` |
| `internal/infra/migration/migrate_m4808_test.go` ・`migrate_m4305_test.go` | §4 のとおり分けた。冒頭に【M43-07】の注記（失われる主張）を足した |
| `internal/seedgen/generate_m4808_test.go` | `assertGenerated` に固定済みのガードを足した。`syncGeneratedMigration` ・`assertGeneratedMigration` を足し、`TestM4808_DeltaMigrationIsGenerated` を差し替えた |
| `internal/seedgen/generate_m4305_test.go` | `TestM4305_MigrationIsGenerated` を `assertGeneratedMigration` へ差し替えた。冒頭の説明を直した |
| `internal/seedgen/generate_m4307_pin_test.go`（新規） | `TestM4307_SyncGeneratedMigration`（一時ディレクトリで 6 通り）・`TestM4307_AppliedDeltaMigrationsArePinned` |
| `cmd/seedgen/main.go` | `refusePinned`（非 `-check` で固定済みなら書かない）・`diffHint(stem, pins)` の 3 通り ・冒頭の案内（`-run TestGolden_` に絞る ・固定の手順） |
| `cmd/seedgen/main_test.go`（新規） | `TestRefusePinned` ・`TestDiffHint` |
| `internal/seedgen/format.go` ・`generate_m4808.go` | 失効したコメント（「000012 は byte 一致を保つ」）を直した。**生成器が出す文面は触っていない** |
| `character_data/seed-progress.md` | §6.4 |

**判断したこと（複数案と選定の理由）**

- **一覧の置き場**（推測。§9.2）:
  - 案 1: テストファイル内の Go の表 → 別パッケージ（seedgen ・cmd）から引けない。
  - 案 2: `migrations/` に置く → 指示書 §2.2 が `migrations/` の変更を禁じており、`embed` の対象（`*.sql`）とも紛れる。
  - 案 3: `internal/infra/migration/testdata/` → `cmd/seedgen` が他パッケージの testdata を読むことになる。
  - **⇒ 新しい内部パッケージへ埋め込んだ。** 本体ランタイムからは引かない（dev ツールとテストだけ）。
- **グラウンドトゥルースの縮め方**:
  - 案 1: テストごと skip する。
  - 案 2: CSV を読む部分だけを外す。
  - **⇒ 案 2 を採った。** CSV を読まない主張（down ・カスタム ・`recipe_cache` 等）まで失う理由が無い。`BuiltinAliasesMatchGenerator` は全体が CSV との照合なので skip にした。
- **漏れの判定を `<` ではなく `≦` にした**: 同じ番号で up だけ固定 ・down が未固定、を漏れとして捕まえるため（指示書は「より小さい」と書くが、目的〔固定し忘れの検出〕に沿う。§8 で報告する）。

## 6. テストと破壊確認

### 6.1 段 (ii) の全数（取り込み前）

```bash
make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"   # EXIT=0
grep -cE "^--- FAIL|^FAIL" go-debug.txt                  # 0
grep -c "^ok" go-debug.txt                               # 68
make test-go > go.txt 2>&1; echo "EXIT=$?"               # EXIT=0（FAIL 0 ／ ok 67）
make test-web > web.txt 2>&1; echo "EXIT=$?"             # EXIT=0
#  Test Files  252 passed (252)
#       Tests  3315 passed (3315)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"                  # EXIT=0
#  456 passed (9.1m)          ← 基準値 456 passed と同数
bash scripts/check-migration-license.sh                  # EXIT=0「結果: 違反なし」
```

**常設の検査**（1 本目は `check-artifact-integrity.sh`。リリース系の 4 本は除く）は、すべて EXIT=0 だった（16 本）。最終の値は §11 の再検査を見ること。

### 6.2 破壊確認（実ファイル。試したら戻した）

```text
== 1 バイト改変（migrations/000013_…up.sql の末尾に空白）==
--- FAIL: TestAppliedMigrations_SHA256Pinned
  000013_data_fix_air_throw_fastest_unreachable.up.sql: 固定済みなのに中身が変わった(sha256 = 33cbd31d…, want 511a149f…)
  ★固定済みのマイグレは書き換えない。直すなら新しい連番のマイグレで。自分のマイグレを固定し忘れていないか(…)

== (a) 一覧から途中の 000010 を外す ==
--- FAIL: TestAppliedMigrations_SHA256Pinned
  000010_data_seed_safe_jump.down.sql: 固定の一覧に無いのに、固定済みの最大の番号(000014)以下である(固定漏れ)
  000010_data_seed_safe_jump.up.sql:   （同上）

== (b) 末尾に仮の 000015・000016（未固定）を足す ==
ok  	github.com/plexiblinp/tacpendium/internal/infra/migration

== (c) 大きい方 000016 だけ固定する ==
--- FAIL: TestAppliedMigrations_SHA256Pinned
  000015_m4307_wip_generated.down.sql: 固定の一覧に無いのに、固定済みの最大の番号(000016)以下である(固定漏れ)
  000015_m4307_wip_generated.up.sql:   （同上）

== 固定済みのまま CSV に 1 行足す（ryu,m4307_probe_kick,special,…,d dr r d dr r plus k_h。派生でない技）==
--- PASS: TestM4305_MigrationIsGenerated
--- PASS: TestM4808_DeltaMigrationIsGenerated
--- PASS: TestRun_M4305_RewriteRoundTrip
--- PASS: TestRun_M4808_AddsOnlyNewBuiltinAliases
--- SKIP: TestRun_M4808_BuiltinAliasesMatchGenerator   ← 固定済みのため照合しない（理由をログに出す）
EXIT=0

== 同じ状態で TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run 'TestM4808_Delta|TestM4305_MigrationIsGenerated' ==
EXIT=0 ／ git status --short migrations/ → 空（書かれていない）

== 一覧から 000011・000012・000014 を外し（未固定）、同じ CSV で回す ==
--- FAIL: TestRun_M4305_RewriteRoundTrip
    up: 組み込みの行が生成器の出力と一致しない(先頭):
      -numeric|ryu|m4307_probe_kick|236236HK|(null)
      -srk|ryu|m4307_probe_kick|236236HK|(null)
--- FAIL: TestRun_M4808_BuiltinAliasesMatchGenerator
--- PASS: TestRun_M4808_AddsOnlyNewBuiltinAliases
--- PASS: TestM4305_MigrationIsGenerated / TestM4808_DeltaMigrationIsGenerated
EXIT=1
```

- **未固定なら照合する**ことの確認:
  - グラウンドトゥルースの 2 本は赤になった。
  - `AddsOnlyNewBuiltinAliases` と生成物テスト 2 本は緑のままである。派生でない ・被りの無い技は差分（新規則 − 旧規則）と書き換えの範囲（TC ・空中）の**どちらにも入らない**ため、生成物が変わらないからである。
  - 生成物テストが未固定なら照らし、不一致を赤にすること、および出し直しで書くことは、常設の `TestM4307_SyncGeneratedMigration` が一時ディレクトリで示している。
- **出し直しが固定済みに書かない**ことの確認: 上の `TACPENDIUM_UPDATE_GOLDEN=1` の行 ／ `TestM4307_SyncGeneratedMigration`「固定済み: 出し直し(update)でも書かない」／ `cmd/seedgen` の実行は §6.3。
- **一覧から外して回す確認は、グラウンドトゥルースの変更をコミットする前にも 1 回行った**（CSV は元のまま）。グラウンドトゥルース 3 本 ・生成物テスト 2 本とも照合が走り、緑だった。⇒ 未固定の経路が今の CSV で今までどおり通ることを確かめた。
- **戻した後の `git status --short`**（レビュー 低-4 で逐語に差し替えた）:

```text
$ cp $S/applied.bak internal/migrationpin/applied.sha256; cp $S/ryu.bak character_data/ryu.csv; git status --short; echo "(clean if empty)"
(clean if empty)
```

### 6.3 `cmd/seedgen` の案内（逐語）

```text
$ go run ./cmd/seedgen -mode aliases -preset numeric -chars ryu -out 000014_data_preset_aliases_tc_aerial_and_kimberly_derivations -note x
seedgen: 000014_data_preset_aliases_tc_aerial_and_kimberly_derivations.up.sql は固定済み(internal/migrationpin/applied.sha256 に載っている＝適用済み)のため書かない。★固定済みのマイグレは書き換えない。直すなら新しい連番のマイグレで。自分のマイグレを固定し忘れていないか(完了報告の前に internal/migrationpin/applied.sha256 へ sha256 を足す。レビューで未マージの自分のマイグレを直すときは、行を外し・出し直し・もう一度足す)
exit status 1
```

`diffHint`（`-check` で差分を見つけたとき）の 3 通り:

- 固定済み: `生成物と既存ファイルに差分あり。★%s は固定済み(internal/migrationpin/applied.sha256 に載っている＝適用済み)であり、出し直してはならない。今の CSV ・規則と食い違うのは正常である。` ＋ `Guidance`
- 凍結 golden: `…どちらが変わったかを特定してから TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestGolden_ で更新すること`
- 未固定: `生成物と既存ファイルに差分あり。%s は未固定(作業中のサブのもの)なので、-check を外して出し直してよい。★出し直してよいのは未固定のものだけである。終えたら完了報告の前に sha256 を internal/migrationpin/applied.sha256 へ足すこと(レビューで直すときは、行を外し・出し直し・もう一度足す)`

`go run ./cmd/seedgen -check`（既定の第一波＝凍結 golden）は EXIT=0（変化なし）。

### 6.4 `seed-progress.md` の手順の差分（要点）

- 旧「★★適用済みの差分マイグレを書き換えない」（赤になるが書き換えるな ／ 解き方は設計卓へ相談）を、「★★固定の一覧と、出し直してよいマイグレ（M43-07 で書き直した）」**へ置き換えた**。
  - 内容: 状態の表（固定済み／未固定）・`000001`〜`000014` は固定済み・手順 1〜3・固定の漏れの隙。
- 手順:
  - 1. 作業中は一覧に足さず、`-run` で自分のテストに絞って出し直す。
  - 2. 完了報告の前に `(cd migrations && sha256sum …) >> internal/migrationpin/applied.sha256` で足す（足す前に照らし合わせが緑であることを確かめる）。
  - 3. レビューで直すときは、自分の行を外し、出し直し、もう一度足す（他のサブ ・マージ済みの行は外さない）。
- 被りの表の項の「★`-run` を絞ること」の理由を、「作業中の未固定の差分マイグレまで出し直す（固定済みは M43-07 以降、絞らずに回しても書かれない）」へ直した。
- 差分は `git diff 498b158 -- character_data/seed-progress.md`（30 行追加 ・10 行削除）。

## 7. ■ 併せて更新が要るもの

- **消費した番号**: CHANGE ・マイグレとも**消費なし**（`CHANGE-260` は設計卓が起票済み。本サブは原稿を出すだけ）。
- **版を上げた文書の参照元**: なし。
- **★`docs/instructions/M43-07-applied-migration-freeze.md` と同 `reviews/` はリポジトリでは v1.0.0 のまま**。v2.0.0 は設計卓側から入る（開発者の指示で本サブは触っていない）。
- **`docs/handover/code-facts.md`**: 新しいパッケージ `internal/migrationpin` が増えたため、陳腐化の疑いがある（`check-derived-docs.sh` は着手前から ⚠）。再生成は設計卓または別の手番で行う。**`docs-map.md` は再生成しない**（`D-979`）。
- **指示書のテンプレート**: 「マイグレを作ったら完了報告の前に固定の一覧へ足す」の文言の案を、設計伝達レポート §4 に書く（テンプレートそのものは触らない）。
- 実施の状態（`progress-log` の索引行 ・設計伝達レポート）は §11 に書く（Phase D の後）。

## 8. 否定形確認（指示書 §4.4）

**走査**:

```bash
grep -rn "byte 一致\|UPDATE_GOLDEN\|適用後\|番号が最大\|再生成しない\|書き換えてはならない\|改変してはならない" internal cmd character_data migrations > neg-scan.txt
wc -l < neg-scan.txt   # 73
```

**仕分け**（`--include` で絞っていない）:

| 区分 | 件数（ファイル） | 扱い |
|---|---|---|
| 直した（撤回した前提で書かれていた） | `seed-progress.md`（旧節）・`generate_m4808_test.go` ・`generate_m4305_test.go`（テストのコメント）・`format.go:77` ・`generate_m4808.go:22` ・`cmd/seedgen/main.go:170`（「000012 はテストが生成する／byte 一致を保つ」） | 固定済みの形へ直した |
| 残した: 生成器が出す文面 | `generate_m4808.go:121,152` ・`generate_m4305.go:505-506` ・`internal/aliascollision/table_gen.go:3` | §1.4 ・§2.2（変えると `000012` の再現が変わる）。設計伝達 §4 に候補として書く |
| 残した: SQL の前書き | `migrations/000012` ・`000014` の up ・down（計 6 行。「再生成: … -run …」「適用済みになった後は再生成しない」） | §4.4（SQL ファイルの中は直さない） |
| 残した: 凍結 golden（`internal/seedgen/testdata/`）との byte 一致 | `generate_test.go` ・`generate_m1403d/e/f_test.go` ・`generate_m1702_test.go` ・`generate_m2002_golden_test.go` ・`generate_m2003_test.go` ・`generate_m2006_test.go` ・`generate.go` ・`generate_m2002.go` ・`format.go`（000090/91 ・旧形式の行） | 照らす先は testdata であり、migrations/ ではない（撤回した前提と別。§1.4 で縮めない） |
| 残した: 別の意味の語 | `command-correction-history.md`（「適用後」＝CSV 訂正の適用）・`migrate_head_test.go` ・`migrate_m1904c_test.go` ・`rules_m1905_test.go`（「適用後」＝DB の状態）・`fkgate_test.go` ・`migrate_m3704_test.go` ・`service_test.go`（別の文脈の「書き換えてはならない」）・`seed-progress.md:230`（CSV 往復の byte 一致）・`seed-progress.md:329`（旧形式 6 stem を再生成しない＝今も正しい） | 無関係 |
| 既存の失効（本サブの前提とは別） | `internal/sanumber/sanumber.go:19`「生成 SQL がコミット済みマイグレと byte 一致」（M33-03 で golden が testdata へ移った時点から失効） ・`csv_db_sync_test.go:198`（M33-03 の経緯の説明で正しい） | 前者は設計伝達 §4 に候補として書く |

**指示書の「より小さい」と実装の「以下」**: §5 の判断のとおり、同じ番号の片側だけ固定、を漏れとして捕まえるため `≦` にした（`TestCheck` (a')）。

## 9. 変更統計

```text
$ git diff --stat 498b158
 character_data/seed-progress.md                    |  40 ++++--
 cmd/seedgen/main.go                                |  60 ++++++--
 cmd/seedgen/main_test.go                           |  58 ++++++++
 .../infra/migration/applied_migrations_pin_test.go |  65 +++++++++
 internal/infra/migration/migrate_m4305_test.go     |  30 +++-
 internal/infra/migration/migrate_m4808_test.go     |  66 +++++++--
 internal/migrationpin/applied.sha256               |  28 ++++
 internal/migrationpin/migrationpin.go              | 152 +++++++++++++++++++++
 internal/migrationpin/migrationpin_test.go         | 133 ++++++++++++++++++
 internal/seedgen/format.go                         |   3 +-
 internal/seedgen/generate_m4305_test.go            |  20 +--
 internal/seedgen/generate_m4307_pin_test.go        | 120 ++++++++++++++++
 internal/seedgen/generate_m4808.go                 |   3 +-
 internal/seedgen/generate_m4808_test.go            | 103 ++++++++++++--
 14 files changed, 827 insertions(+), 54 deletions(-)

$ git diff --stat 498b158 -- migrations/ character_data/ internal/seedgen/testdata/
 character_data/seed-progress.md | 40 ++++++++++++++++++++++++++++++----------
 1 file changed, 30 insertions(+), 10 deletions(-)
```

- 新規ファイル 6 本（`main_test.go` ・`applied_migrations_pin_test.go` ・`applied.sha256` ・`migrationpin.go` ・`migrationpin_test.go` ・`generate_m4307_pin_test.go`）は、**すべて `+` だけ**（deletions なし。`E-225`）。
- `migrations/` ・`character_data/*.csv` ・`internal/seedgen/testdata/` の差分は 0。
- 上の統計は取り込み前（`de8241f`）のもの。取り込み後の統計は §11 を見ること。

## 10. レビューの取り込み

レビュー報告書 `docs/progress/m43-07-review.md`（fresh subagent・初回）。指摘は **高 2 ・中 2 ・低 5**。**「高」の不採用は 0 件**。再レビューの往復は 0 回。採否と理由の全文は同報告書の末尾「取り込み結果（自動トリアージ）」に書いた。

| # | 採否 | 対応 |
|---|---|---|
| 高-1 | 採用 | M4808 の固定済みの分岐に「足されるのは組み込みの numeric / srk だけ」を足した（§4 を直した）。破壊確認＝判定を `+srkX\|` にすると `+srk\|aki\|entrapment\|LP+LK\|(null)` で赤 |
| 高-2 | 採用 | §11 に常設の検査 16 本をコマンドごとに逐語で貼った |
| 中-1 | 採用 | M4305 の固定済みの分岐に v13 → v14 の変化の件数（153/73/0 ・168/58/0）を足した（§4 を直した）。破壊確認＝期待を 152 にすると `= [153 73 0], want [152 73 0]` で赤 |
| 中-2 | 採用 | Phase D（§11） |
| 低-1 | 採用 | `pinnedOrSkipCSV` → `targetsPinned`、godoc に一部固定時の挙動 |
| 低-2 | 採用 | 未使用の `rendered` を消した |
| 低-3 | 不採用 | 凍結 golden 17 本の godoc（`-run` を絞らない）は本サブの前提と別で、固定済みは絞らずとも書かれない。設計伝達 §4 の候補へ |
| 低-4 | 採用 | §6.2 に `git status --short` を逐語で |
| 低-5 | 採用 | 設計伝達 §1 の原稿は「以下」で書く |

取り込みのコミットは `74d7cdd`（コード）。取り込み後の段 (ii) は §11。

## 11. 取り込み後の段 (ii) ・記録 ・本報告を書き終えた後の再検査

### 11.1 取り込み後の全数（最終。`74d7cdd` の後）

```bash
make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"   # EXIT=0
grep -cE "^--- FAIL|^FAIL" go-debug.txt                  # 0
grep -c "^ok" go-debug.txt                               # 68
make test-go > go.txt 2>&1; echo "EXIT=$?"               # EXIT=0（FAIL 0 ／ ok 67）
make test-web > web.txt 2>&1; echo "EXIT=$?"             # web EXIT=0
#  Test Files  252 passed (252)
#       Tests  3315 passed (3315)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"                  # e2e EXIT=0
#  456 passed (8.6m)          ← 基準値 456 passed と同数
```

### 11.2 取り込み後の変更統計（ソース・手順書）

```text
$ git diff --stat 498b158 -- . ':!docs'
 character_data/seed-progress.md                    |  40 ++++--
 cmd/seedgen/main.go                                |  60 ++++++--
 cmd/seedgen/main_test.go                           |  58 ++++++++
 .../infra/migration/applied_migrations_pin_test.go |  67 +++++++++
 internal/infra/migration/migrate_m4305_test.go     |  91 +++++++++++-
 internal/infra/migration/migrate_m4808_test.go     |  70 ++++++++--
 internal/migrationpin/applied.sha256               |  28 ++++
 internal/migrationpin/migrationpin.go              | 152 +++++++++++++++++++++
 internal/migrationpin/migrationpin_test.go         | 133 ++++++++++++++++++
 internal/seedgen/format.go                         |   3 +-
 internal/seedgen/generate_m4305_test.go            |  20 +--
 internal/seedgen/generate_m4307_pin_test.go        | 120 ++++++++++++++++
 internal/seedgen/generate_m4808.go                 |   3 +-
 internal/seedgen/generate_m4808_test.go            | 101 ++++++++++++--
 14 files changed, 890 insertions(+), 56 deletions(-)

$ git diff --stat 498b158 -- migrations/ character_data/ internal/seedgen/testdata/
 character_data/seed-progress.md | 40 ++++++++++++++++++++++++++++++----------
 1 file changed, 30 insertions(+), 10 deletions(-)
```

新規ファイル 6 本は、取り込み後も `+` だけである（deletions なし）。

### 11.3 記録（Phase D）

- `docs/progress/progress-log.md` の末尾へ、`M43-07` の索引行を**追記した**。
- 設計伝達レポート `docs/handover/design-reports/20261001-m43-07-design-exceptions.md` を**作成した**。
- `followup-backlog.md` ・`docs/design/` ・`docs/instructions/` ・`docs-map.md` は編集していない。

### 11.4 本報告を書き終えた後の常設の検査（逐語。レビュー 高-2）

1 本目は `check-artifact-integrity.sh`。リリース系の 4 本は除く。各行＝コマンド → `EXIT=` ／ 出力の結果の行（最後の 1 行）。

```text
bash scripts/check-artifact-integrity.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-browser-storage-keys.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-completion-report-md-emphasis.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-derived-docs.sh  → EXIT=0 ／ 未コミット変更は §1 の判定に反映されない。コミット後に再実行すること。
bash scripts/check-doc-inventory.sh  → EXIT=0 ／ **これは違反の宣言ではない。** 新種のファイルが増えたことの通知である。
bash scripts/check-doc-refs.sh  → EXIT=0 ／ 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
bash scripts/check-enum-sync.sh  → EXIT=0 ／ 結果: ベースラインから 1 件増加。新規に追加した列挙値が web/src/constants を経由していない可能性がある。
bash scripts/check-followup-backlog.sh  → EXIT=0 ／ 情報提供型: 未解決件数や判定不能件数では失敗させません。
bash scripts/check-import-order.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-instruction-format.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-md-emphasis.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-migration-license.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-progress-log-index.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-public-snapshot.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-stop-discipline.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-third-party-attribution.sh  → EXIT=0 ／ 結果: 違反なし
```

- `check-enum-sync.sh` の「ベースラインから 1 件増加（29 件 ／ ベースライン 28 件）」は**着手前から出ていた**（取り込み前の回でも同じ `WARN  29 件(ベースライン 28 件)`）。対象は `web/src` の生リテラルであり、本サブの `web/` の差分は 0（`git diff --stat 498b158 -- web/` が空）。⇒ 本サブ由来ではない。
- `check-derived-docs.sh` の `code-facts.md` ・`docs-map.md` ・`retrospective-digest*` の陳腐化の疑いは、着手前から出ていた（§7）。
- `check-doc-inventory.sh` は情報提供型（新種の通知。本サブで増えた文書は完了報告 ・レビュー ・設計伝達レポートの既存の型だけ）。

### 11.5 本節（§11.4）を書いた後の再実行（完了報告を入力に取る 3 本）

```text
bash scripts/check-progress-log-index.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-completion-report-md-emphasis.sh  → EXIT=0 ／ 結果: 違反なし
bash scripts/check-doc-inventory.sh  → EXIT=0 ／ **これは違反の宣言ではない。** 新種のファイルが増えたことの通知である。
```
