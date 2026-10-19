# 設計伝達レポート（例外レポート） — `M43-07`（適用済みマイグレの固定）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-01。`/ipf M43-07` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M43-07-applied-migration-freeze.md` **v2.0.0**（`D-1092`）と、チェックリスト v2.0.0。★開発者がチャットで渡した版を正とした。**リポジトリ内の両ファイルは v1.0.0 のままで、製造は触っていない**（開発者の指示＝マージ時の衝突を避けるため。v2.0.0 は設計卓側から入る前提） |
| 実装コミット | ブランチ `claude/m43-07-work`。着手時は `## HEAD (no branch)`（`498b158`）だったため、切り替えずにブランチを作り、`git branch -f` で進めた。本レポートより前のコミットは 9 本。本レポートと同じ手番で push する |
| 関連 | 完了報告 `docs/progress/M43-07-completion-report.md` ／ レビュー `docs/progress/m43-07-review.md` |
| レビュー集計 | 高 2 / 中 2 / 低 5 ＝ 全 9 件 ・採用 8 / 不採用 1（低-3）・「高」の不採用 0 件 ・再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 本（`CHANGE-260` は起票済みを使う）／ マイグレ 0 本 ／ 新規依存 0 件 ／ `migrations/` ・`character_data/*.csv` ・`internal/seedgen/testdata/` ・`docs/design/` ・`docs/instructions/` ・`followup-backlog.md` ・`docs-map.md` の差分 0 |
| Plan の承認 | 2026-10-01。v1.0.0 の Plan で製造が改訂依頼を出し（§9.4-1＝「まずは生成物のテストだけ。この 3 本は設計卓に判断してもらう」／ §9.4-2＝「未マージだけ。1 サブで複数のマイグレを作る場合にも対応した方法を」）、v2.0.0 で計画し直した。v2.0.0 の Plan（失われる主張の表 ・隙は塞がない ・一覧の置き場は推測）は「進めてください」で承認 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実装した部分は割愛する。

- **§2 は 1 件**（固定漏れの判定を「より小さい」ではなく「以下」にした。受理か差し戻しの裁定が要る）。
- 最重要は §1-1（`CHANGE-260` の規約の原稿）と §1-3（失われる主張）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 `SUPP-001` §5.5 へ足す規約の原稿（`CHANGE-260`）

⇒ `SUPP-001` §5.5.4（マイグレ契約テストの規約）へ、次の 1 規約として明文化してほしい。

> **(26) 適用済みマイグレの固定（M43-07）**
>
> 1. **固定の一覧** `internal/migrationpin/applied.sha256`（`sha256sum` 形式。`(cd migrations && sha256sum -c ../internal/migrationpin/applied.sha256)` で人も確かめられる）に、**main にマージ済みのすべてのマイグレの up ・down** を載せる。中身は sha256 で固定し、1 バイトでも変われば赤（`TestAppliedMigrations_SHA256Pinned`）。
> 2. **判定の基準は「一覧に載っているか」である。** 番号の大小 ・手書きか生成かは問わない。
>    - **固定済み**＝適用済み（または完了したサブのもの）。生成物テスト ・グラウンドトゥルースのテストは「在る」ことだけを確かめ、**今の CSV と照らさない**。出し直し（`TACPENDIUM_UPDATE_GOLDEN=1` ・`cmd/seedgen`）でも**書かない**。
>    - **未固定**＝作業中のサブのもの。今の CSV で作り直して照らし合わせ、出し直してよい。
> 3. **固定の漏れ**: 未固定は末尾にまとまっている限り何本でも許す。**固定済みの最大の番号以下に未固定のものが在れば赤**（★同じ番号で up ・down の片方だけが固定済み、も漏れ）。赤の文面は「固定済みのマイグレは書き換えない。直すなら新しい連番のマイグレで。自分のマイグレを固定し忘れていないか」。
> 4. **固定は、マイグレを作ったサブ自身の完了条件である。** 完了報告の前に、自分のマイグレ（up ・down の全部）の sha256 を一覧へ足す（足す前に照らし合わせが緑であることを確かめる）。⇒ マージの時点で全部が固定済みになる。
> 5. **レビューで未マージの自分のマイグレを直すとき**は、一覧の自分の行を外し、出し直し、照らし合わせが緑になってから、もう一度足す。他のサブの行 ・マージ済みの行は外さない。
> 6. **既知の隙**: マージから次のサブの完了までの間に固定し忘れたものは、機械では止まらない（次のサブが自分のマイグレを固定した時点で赤になる）。マイグレを作ったサブのレビューで「自分のマイグレを固定したか」を見る。
> 7. v0.1.0 との同一性の守り（`forward_compat_v010_test.go` の `v010MigrationSHA256`）は別の主張として残す。2 つの表の値の一致は `TestAppliedMigrations_V010TableAgrees` が見る。

- 根拠: `internal/migrationpin/migrationpin.go`（`Check` ・`Guidance`）／ `internal/infra/migration/applied_migrations_pin_test.go` ／ `internal/migrationpin/migrationpin_test.go` の `TestCheck`（(a) ・(a') ・(b) ・(c) ・(c) の対照）。
- ★§5.5.8（seed 生成器の世代ゲート）にも 1 行あるとよい：`cmd/seedgen` は固定済みの stem を `-out` に渡されると書かずに止まる（`cmd/seedgen/main.go` の `refusePinned`）。

### 1-2 一覧の置き場（推測で決めた＝指示書 §9.2）

- 新しい内部パッケージ **`internal/migrationpin`** に `applied.sha256` を `//go:embed` で埋め込んだ。理由＝一覧を 3 か所から引くため（`internal/infra/migration` のテスト ／ `internal/seedgen` のテスト ／ `cmd/seedgen`）。テストファイル内の Go の表は別パッケージから引けない。`migrations/` へ置くのは §2.2 が禁じている。
- 本体ランタイムからは引かない（dev ツールとテストだけ）。
- ⇒ `DES-002` のパッケージ一覧（または `SUPP-001` §5.2）に `internal/migrationpin` を 1 行足してほしい。

### 1-3 縮めて失われる主張（指示書 §3.3-3。§1-1 と同じ版として反映してほしい）

| テスト | 失った主張 | 残した主張（CSV に依らない） |
|---|---|---|
| `TestM4808_DeltaMigrationIsGenerated` ・`TestM4305_MigrationIsGenerated` | `000012` ・`000014` が今の CSV ＋ 規則で再現できる | 在ること（中身は sha256）。規則の退行は件数 ・規則のテストが見る |
| `TestRun_M4808_BuiltinAliasesMatchGenerator` | v11 ・v12 の DB が今の CSV の出力と一致する | なし（`t.Skip` で理由を出す） |
| `TestRun_M4808_AddsOnlyNewBuiltinAliases` | up の差分の中身が「新規則 − 旧規則」と一致する | 追加だけ ・足されるのは組み込みの numeric / srk だけ ・707 行 ・再 up が 1 回目と同じ ・カスタムの書き換えた行がそのまま ・down が忠実 |
| `TestRun_M4305_RewriteRoundTrip` | v14 の組み込みの行の中身が今の CSV の出力と一致する | 範囲の外の行は変わらない（v13 → v14 の変化が numeric 153/73/0 ・srk 168/58/0）・再 up が 1 回目と同じ ・down ・カスタム ・キンバリーの 8 組 ・`recipe_cache` |

- 照らす先が未固定なら、今までどおり今の CSV と照合する（`targetsPinned`）。
- **生成器と CSV の照合そのものは、次の未固定のマイグレで引き続き行われる。** 失うのは「マージ済みのものを今の CSV と照らす」主張だけである。

## §2 契約・設計に反する独自判断

### 2-1 固定漏れの判定を「より小さい」ではなく「以下」にした

- **何に反したか**: 指示書 v2.0.0 §1.3-2 ・§4.1「固定済みの最大の番号より**小さい**番号に未固定のものが在れば赤」。
- **なぜ**: 「より小さい」だと、最大の番号のマイグレで up だけが固定済み ・down が未固定（またはその逆）のとき漏れとして捕まらない。目的（固定し忘れの検出）に沿わせた。
- **実装**: `internal/migrationpin/migrationpin.go` の `Check`（`v <= maxPinned`）。`TestCheck` の (a') が固定する。
- **影響**: §1.3-2 の (a)〜(c) の振る舞いは変わらない（完了報告 §6.2 の破壊確認）。
- ⇒ 受理なら §1-1 の原稿（「以下」）のまま反映、却下なら `<` へ戻す（1 文字の差し戻し）。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| v1.0.0 §9.4-1（グラウンドトゥルース 3 本） | 開発者が設計卓へ回し、v2.0.0 で案 A（縮める）になった |
| v1.0.0 §9.4-2（番号が最大の 1 本） | 開発者「未マージだけ。1 サブで複数のマイグレにも対応を」⇒ 製造の対案（未固定は末尾にまとめる ＋ 作ったサブが完了時に固定）を設計卓が v2.0.0 で採った |
| v2.0.0 §9.4-1 ・2 | 失われる主張の表 ・隙を塞がない、を承認 |
| 指示書ファイル | リポジトリ内の v1.0.0 を変更しない（開発者の指示） |

### 3-2 推測で進めた点

- 一覧の置き場（§1-2）。
- グラウンドトゥルースの縮め方＝テストごと skip せず、**CSV を読む部分だけ外した**（`BuiltinAliasesMatchGenerator` は全体が CSV 照合なので skip）。
- `cmd/seedgen` は `-check`（書かない）のときは固定済みでも止めず、差分の案内（`diffHint`）を 3 通りに分けた（固定済み＝出し直さない ／ 凍結 golden＝`-run TestGolden_` ／ 未固定＝出し直してよい ・完了報告の前に固定）。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 指示書のテンプレートへ足す文言の案（指示書 §7.4）

- 対象: `docs/instructions/templates/` の製造指示書のテンプレート。マイグレを作るサブの完了条件（§7.1 か §7.4）。
- 案: 「**マイグレを作ったら、完了報告の前に自分のマイグレ（up ・down の全部）の sha256 を `internal/migrationpin/applied.sha256` へ足す**（`(cd migrations && sha256sum <files>) >> internal/migrationpin/applied.sha256`）。レビューで直すときは行を外し、出し直し、もう一度足す。」
- あわせてレビューチェックリストのテンプレートに「自分のマイグレを固定したか（§1-1 の 6）」を 1 行。

### 4-2 生成器が出す文面の失効（指示書 §1.4・本サブでは触らない）

- スラッグ案: `seedgen-delta-regen-hint-stale`（新規登録の候補。`seed-delta-migration-golden-freeze` を閉じるときに同じ行で扱ってもよい）。
- 何が起きるか: `internal/aliascollision/table_gen.go:3` と `internal/seedgen/generate_m4808.go:152` は「再生成: `-run TestM4808_`」と書く。実際に `table_gen.go` を書くのは `TestM4305_CollisionTableIsGenerated` である。`generate_m4808.go:121`（000012 の前書き）・`generate_m4305.go:505-506`（000014 の前書き）も、出し直しの案内を出す。
- **本サブの後は直せる**: `000012` ・`000014` は固定済みで照合しないため、生成器の文面を変えても赤にならない（変えた文面は次の差分マイグレから効く）。`table_gen.go` の冒頭は、直すと `TestM4305_CollisionTableIsGenerated` で出し直しになる（マイグレではないので出し直してよい）。
- 割付の候補: 次の seed 波のサブ（同じファイルを触る）。

### 4-3 凍結 golden の再生成の案内が 2 通り（レビュー 低-3・不採用の理由）

- 何が起きるか: `cmd/seedgen/main.go` の冒頭は「`-run TestGolden_` に絞る」（本サブで直した）。一方、凍結 golden 17 本のテストの godoc（`internal/seedgen/generate_m1403d_test.go` ・`generate_m1403e_test.go` ・`generate_m1403f_test.go` ・`generate_m1702_test.go:141` ほか）は、絞らない `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/` のままである。
- 不採用の理由: M43-07 より前からの文面で、本サブが撤回した前提（適用済みの `migrations/` を今の CSV と照らす）とは別。固定済みのものは絞らずに回しても書かれなくなった。17 本を直すと射程を越える。
- 割付の候補: 改善レーン（文面をそろえるだけ）。新規登録の候補（スラッグ案 `seedgen-golden-regen-hint-unify`）。

### 4-4 既存の失効記述（本サブの前提とは別）

- `internal/sanumber/sanumber.go:19`「seedgen の golden テスト … 生成 SQL がコミット済みマイグレと byte 一致すること」は、`M33-03` で golden が `internal/seedgen/testdata/` へ移った時点から失効している（照らす先は testdata）。
- 割付の候補: 4-3 と同じ行でよい。

### 4-5 固定の漏れの隙を塞ぐ検査（指示書 §9.4-2・改善レーンの候補）

- 案: `origin/main` の `migrations/`（`git ls-tree origin/main migrations/`）と一覧を突き合わせ、main に在って一覧に無いものを赤にする `scripts/check-*.sh`。`rules-machine-checks.md` の作法に従う。
- 割付: 改善レーン（`D-1092` のとおり）。

### 4-6 リポジトリの指示書が v1.0.0 のまま

- `docs/instructions/M43-07-applied-migration-freeze.md` と `reviews/M43-07-review-checklist.md` は v1.0.0。完了報告 ・レビュー ・本書は v2.0.0 を前提に書いた。⇒ 受理の手番で v2.0.0 を入れてほしい（入れないと、v1.0.0 の「番号が最大の 1 本」と食い違って読める）。

### 4-7 次の seed 波で CSV を変えたときに赤になるもの（v2.0.0 §1.4 のとおり。事実だけ）

- 本サブで赤にならなくなったのは 5 本だけである。`TestGolden_*` ・件数を固定したテスト（`TestM2002_` ・`TestM4808_` ・`TestM4305_GenerationMeasurements` ・`classify_m2207_test.go` の 747 ・`TestCSVAndDBAgreeOnFrameCostColumns` の 2743）・HEAD と照らすテスト（`TestRun_HEAD_SeedValuesMatchCSV` ・`TestRun_M1403c_UpContract`）・`TestM4305_CollisionTableIsGenerated` は、今までどおり赤になる（期待値の更新か新しいマイグレで解く）。次の波の指示書に書いておくとよい。

### 4-8 閉じてよい候補の followup

- `seed-delta-migration-golden-freeze`（本サブで解いた。§1-1 の反映をもって閉じる）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 498b158 -- migrations/ character_data/ internal/seedgen/testdata/` は `seed-progress.md` だけ（30+ ・10−）。
- `sha256sum -c` で `000001`〜`000014` の 28 本が一致（`TestAppliedMigrations_SHA256Pinned` 緑）。
- 生成器が出す文面（`generate_m4808.go:121,152` ・`generate_m4305.go:505-506`）・`table_gen.go` の差分 0（`TestM4305_CollisionTableIsGenerated` 緑）。
- `docs/design/` ・`docs/instructions/` ・`docs/handover/followup-backlog.md` ・`go.mod` の差分 0。
- 本体ランタイム（`internal/api/` ・`internal/service/` ・`web/src/`）の差分 0。E2E 456 passed（着手前と同数）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- `CHANGE-260` の反映＝§1-1（`SUPP-001` §5.5.4 の規約）・§1-2（パッケージ一覧）・§1-3（失われる主張）。§2-1 の裁定（「以下」）を含める。
- マイグレは作っていない（連番の消費なし。次は `000015` のまま）。
- テンプレートの文言（§4-1）。
- 新しい CHANGE 番号は起票していない（番号は起票時に registry で採番）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **「作業中のもの」を番号の大小で表すと、1 サブで 2 本以上作る場合とマージ直後に破れる。** ⇒ 作業中か適用済みかは、機械が読める台帳（固定の一覧）への登録の有無で表し、登録を作ったサブの完了条件にする。
- **主張を縮めるサブでは、「残した」と書く主張を、縮めた後のコードの分岐ごとに 1 つずつ照らし直す。** 縮める前の検査（`want` との完全一致）が暗黙に守っていた部分主張（カスタムに足さない ・範囲の外が変わらない）は、分岐を分けた瞬間に誰も見なくなる（本サブのレビュー 高-1 ・中-1）。
- **指示書の前提（「凍結 golden は凍結した入力を読む」）は、Plan の実査で 1 本ずつ確かめる。** 名前が「凍結」でも、凍結されていたのは期待値だけだった。
