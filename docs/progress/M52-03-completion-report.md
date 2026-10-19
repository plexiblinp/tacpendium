# M52-03 完了報告——Go の波 1：`service/combo` の 3 関数を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-03-split-service-combo.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-03-review-checklist.md` v1.0.0 |
| ブランチ ・着手基点 | `claude/ipf-m52-03-19sd9a` ・`8453ee5` |
| 実施 | 2026-10-12 ・製造（`/ipf M52-03`＝`implement_plan_full`） |
| 触った面 | Go のサービス層（`internal/service/combo/`）／ `scripts/check-code-doc-refs.sh` ／ `docs/process/rules-machine-checks.md` ／ 注記だけ 3 ファイル（§8） |

---

## 1. 要約

- **3 関数を「複雑度 30 超 または 150 行超」から外した。** `UpdateMetadata` 36/195 → **13/99** ・`UpdateWithKeyChange` 39/240 → **11/69** ・`Materialize` 33/239 → **15/131**。切り出した 13 関数は最大で 12/59。`service/combo` に 30 超 ・150 行超の関数は残っていない（§3.4）。
- **置き場は §9.4-1 (a)**＝関数ごとに新ファイル（`update_metadata.go` ・`update_with_key_change.go` ・`materialize.go`）。`service.go` は 2,116 → **1,291 行**。1 関数につき「そのまま移す」→「切り出す」の 2 コミットに分けた（移すコミットは `diff` で 1 行も変わっていないことを確かめた）。
- **振る舞いは変えていない**: 公開の API（`go doc -all`）の前後差 0 ・エラーの値と wrap の文字列 ・ログ ・トランザクションの境界は前後で同じ（§3）。**識別子の多重集合（段 0 の `--dump`）の前後差 0。**
- **段 1 の安全網**: `UpdateMetadata` 76.5 → 96.5% ・`Materialize` 84.1 → 96.6%（段 1 の後・分割の前）。テストを 10 本（サブテスト込み 24）足した。残る未通過の分岐は §2 の不達 1 ・不要 4 だけ。
- **怪しい振る舞いを 2 件、今のまま固定した**（§5。prod は変えていない）。とくに **`Materialize` は始動技の読み取りに失敗すると tx を Rollback しない**（defer の条件の `err` に代入していない）。
- **基点で `check-code-doc-refs.sh` が赤だった**（EXIT=1。`M52-01` と `M52-02` の並列マージの衝突）。開発者の決定でテストの架空の値を書き換えて緑にした（§1.1 ・§8）。

## 1.1 Plan の承認（§9.4 の 2 点 ＋ 基点の赤の扱い・開発者の回答の引用）

2026-10-12、AskUserQuestion への開発者の回答（逐語）:

```
（確認）引数 M52-03 は docs/instructions/M52-03-split-service-combo.md の 1 件に解決し、… §9.4-1：分けた関数をどのファイルに置きますか？ ="(a) 関数ごとに新ファイル（推奨）"
§9.4-2：3 関数に似た手順があったら、共通の補助関数にまとめますか？ ="(a) 関数ごとに閉じる（推奨）"
【着手前に見つけた問題】check-code-doc-refs.sh が main の時点で既に赤（EXIT=1）です。… どう扱いますか？ ="テストの値を書き換える"
```

その後 ExitPlanMode で計画が承認された（計画＝§3.3 の実査結果 ・処遇の案 ・切れ目の表 ・作業手順）。

---

## 2. 分岐ごとの処遇の表（§4.2。行は着手基点 `8453ee5` の `service.go`）

処遇: **足** = テストを足した ／ **不達** = 到達できない ／ **不要** = 足すほどでない。

### 2.1 `UpdateMetadata`（テスト＝`internal/service/combo/update_metadata_branches_test.go`）

エラーの経路はすべて 2 段で戻りを確かめる。(1) コミットされた状態が不変＝「版 ・memo（NULL のまま）・タグ 1 ・起き攻め 1 ・紐付け 1 ・成立条件 2」。(2) `db.Stats().InUse == 0`。

| 行 | 振る舞い | 処遇 | テスト ／ 理由 |
|---|---|---|---|
| 679-681 | BeginTx の失敗 → `begin tx: …`（何も書かない） | 足 | `TestUpdateMetadata_BeginTxFails_ReturnsErrorWithoutWriting`（キャンセル済みの ctx） |
| 703-705 ・716-719 | 昇格の判定で更新前の姿の読み取りが失敗 → そのエラーを包まずに返す | 足 | `TestUpdateMetadata_LoadCurrentFails_ReturnsErrorUnwrapped/Promoting` |
| 759-762 | 昇格しない PATCH で同じ読み取りが失敗 | 足 | 同 `/NotPromoting` |
| 777-780 | KA 変更 ・引き継ぎ指定なしのときの件数取得の失敗 | 足 | `TestUpdateMetadata_MidTxFailure_RollsBack/CountComboSetups` |
| 800-803 | マス数の補完のための読み取りの失敗 | **不達** | `currentBefore` は 716（昇格を指定）か 758（昇格しない）で**必ず一度**呼ばれ、失敗ならそこで return する。成功なら結果を `loadedCurrent` に持ち、以後は読まずに返す（`service.go:698-708`）。⇒ 799 で失敗する経路が無い |
| 811-813 | タグの置き換えが FK 違反 → `ErrInvalidTagID` | 足 | `TestUpdateMetadata_InvalidTagID_ReturnsSentinelAndRollsBack` |
| 816 | タグの置き換えが FK 以外で失敗 → `replace tag associations: …` | 足 | `…/MidTxFailure_RollsBack/ReplaceTags` |
| 821-824 | 起き攻めの置き換えの失敗 | 足 | `…/ReplaceOkiOptions` |
| 833-835 | unlink_all の解除の失敗 | 足 | `…/UnlinkAll` |
| 837-839 | individual の解除の失敗 | 足 | `…/Individual` |
| 846-848 | `tx.Commit` の失敗 | **不要** | SQLite の commit の失敗は I/O 障害の級であり、起こすにはドライバの差し替えが要る。コミットの前のすべての失敗で戻りを確かめている（`M52-02` §2.1 の 1092-1094 と同じ理由） |
| 851-853 | コミット後の読み直しの失敗 → **エラーを返す（コミットは済んでいる）** | 足 | `TestUpdateMetadata_ReloadAfterCommitFails_ReturnsErrorButCommitted`（**§5-2 の怪しい振る舞い**） |

### 2.2 `Materialize`（テスト＝`internal/service/combo/materialize_branches_test.go`）

エラーの経路は 2 段で戻りを確かめる。(1)「コンボの件数 ・`combo_punishes` の件数 ・基底の採用 1 ・親の無いステップ 0 ・タグ ／ 起き攻めはコンボごとに 1」が不変。(2) `db.Stats().InUse == 0`（§5-1 の 1 本だけは今の振る舞いとして `== 1` を固定し、ctx を取り消して戻ることも確かめる）。

| 行 | 振る舞い | 処遇 | テスト ／ 理由 |
|---|---|---|---|
| 1556-1558 | 基底が無い → `ErrNotFound` を包まずに返す | 足 | `TestMaterialize_BaseMissing_ReturnsNotFound` |
| 1602-1604 | BeginTx の失敗 → `materialize begin tx: …` | 足 | `TestMaterialize_BeginTxFails_ReturnsErrorWithoutWriting`（FindByID の成功の直後に ctx を取り消す注入） |
| 1612-1614 | 重複探索の失敗 → `materialize find duplicates: …` | 足 | `TestMaterialize_MidTxFailure_RollsBack/FindDuplicates`（`FindActiveByDuplicateKey` の注入。アダプタ経由で届く） |
| 1629-1631 | FR301 の経路で自前の Rollback が失敗 | **不要** | 生きた tx の Rollback を失敗させるには、ctx の取り消しと database/sql の非同期のロールバックを競わせる必要があり、テストが揺れる（指示書 §5「順序 ・時刻に依らない」に反する） |
| 1633-1635 | FR301 の経路で drain（短い tx）が失敗 → そのエラーを返す | 足 | `TestMaterialize_FR301_DrainFails_ReturnsErrorAndRollsBack`（2 つの tx がどちらも戻る ・既存の生成物の採用は残る） |
| 1653-1655 | 始動技の読み取りの失敗 → `materialize get starter: …` | 足 | `TestMaterialize_GetStarterFails_ReturnsErrorWithTxLeftOpen`（**§5-1 の怪しい振る舞い**。推測で選んだ手段＝`moves.damage` を整数へ読めない文字列へ書き換える） |
| 1725-1727 | 検証エラーの後の自前の Rollback が失敗 | **不要** | 1629-1631 と同じ理由 |
| 1736-1738 | combos の INSERT の失敗 | 足 | `…/MidTxFailure_RollsBack/InsertCombo` |
| 1740-1742 | ステップの INSERT の失敗 | 足 | `…/InsertSteps` |
| 1745-1747 | 起き攻めの置き換えの失敗 | 足 | `…/ReplaceOkiOptions` |
| 1750-1752 | 表記キャッシュの再計算の失敗 | 足 | `…/RecomputeCache` |
| 1763-1765 | タグの置き換えの失敗 | 足 | `…/ReplaceTags` |
| 1776-1778 | 基底の採用の解除の失敗 | 足 | `…/RemovePunishLink` |
| 1780-1782 | `tx.Commit` の失敗 | **不要** | 846-848 と同じ理由 |

### 2.3 数（不達 ・不要）と、カバレッジの残りとの突き合わせ

- **不達 1**（`UpdateMetadata` 800-803）・**不要 4**（`UpdateMetadata` 846-848 ・`Materialize` 1629-1631 ・1725-1727 ・1780-1782）。
- 段 1 の後（分割の前）に `go tool cover` の count=0 のブロックを列挙すると、**ちょうどこの 5 ブロックだけ**が残った（`UM 800-803 ・846-848 ／ MAT 1629-1631 ・1725-1727 ・1780-1782`）。
- **§4.4-6（`M52-02` と段 1 の不達 ・不要が、分割で到達可能になったか）＝ならなかった。** 切り出した関数はどれも具象の `*sql.Tx` を受け取り、tx の振る舞いを差し替える口は増えていない。`RowsAffected` の err（ドライバが常に nil）・`COUNT(*)` の Scan ・Commit の失敗は、分割の後もドライバの差し替え無しには起こせない。`currentBefore` のキャッシュも元の関数に残した。

---

## 3. §4.4 の前後の比較（完了条件 1〜7）

| # | 見るもの | 結果 |
|---|---|---|
| 1 | Go 全数 ・E2E 全数 ・凍結した golden | 緑。Go は基準値 ＋ 段 1 の本数と一致（§6.1。golden のテストも全数に含まれる）。E2E は §6.3 |
| 2 | 公開の関数の名前と型 ・`combo.Service` | `go doc -all ./internal/service/combo` の前後で **diff 0**（§3.2） |
| 3 | 移したコードを指していた注記 | 3 系統で走査し 6 か所を直した（うち 3 か所はレビュー 高-1 の取り込み）＋ M52-02 のテストの行番号 13 か所。設計書の 3 行は §9 へ（§3.3） |
| 4 | 複雑度 ・行数 | §3.4 の表 |
| 5 | 戻りの確かめ | 3 関数のエラーの経路はすべて 2 段（`UpdateWithKeyChange` は `M52-02` の 19 ケース ＋ 段 1 の 2 関数）。土台を壊す破壊確認で赤（§4） |
| 6 | 守られていない分岐 | §2.3（分割で到達可能になったものは無い） |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0（ベースライン以下）**かつ** `--dump` の前後差 0（§3.1） |

### 3.1 識別子の多重集合（`--dump`）

段 2 の前（段 1 のコミット `d8f3534` の後）に `--dump` を保存し、各コミットの後と最後に比べた。

```
bash scripts/check-code-doc-refs.sh --dump > dump-s2-before.tsv   → EXIT=0 lines=763
（UpdateMetadata の移動 ・分割 ／ UpdateWithKeyChange の移動 ・分割 ／ Materialize の移動 ・分割 ／ 注記の修正 の各コミットの後）
bash scripts/check-code-doc-refs.sh --dump | diff dump-s2-before.tsv - && echo DUMP-SAME   → DUMP-SAME（毎回）
```

**差 0。** 途中で 1 度だけ差が出た（`VAL-C02` 151 → 152）。`validateMetadataPatch` に付けた godoc に `VAL-C02` と書いたためであり、godoc から識別子を外して差 0 に戻した（新しい godoc に識別子を足すと、運んだ ・運ばなかったの比較が濁るため）。

### 3.2 公開の API

```
go doc -all ./internal/service/combo > godoc-before.txt   （段 2 の前）
go doc -all ./internal/service/combo > godoc-after.txt    （段 2 の後）
diff godoc-before.txt godoc-after.txt && echo GODOC-SAME   → GODOC-SAME
```

### 3.3 移したコードを指していた注記（§4.4-3）

走査は当初 2 系統で行い、レビュー 高-1 を受けて 3 系統目を足した（Phase C）。(1) 旧位置＝`combo/service.go` ・`service.go:<行>` を `internal cmd web/src web/e2e scripts` の `*.go *.ts *.tsx *.sh` で（18 件）。(2) 前提の語＝移した 6 つの関数名と `service.go` が同じ行に並ぶもの（1 件）。(3)（Phase C で追加）素の `service.go` の前後 3 行に、移した 6 つの関数名 ・「キー変更」・PATCH ・materialize の語がある行 ／ `internal/service/combo` ・`internal/repository/combo` ・`internal/api/combo` の素の `service.go` を全件目視。**★当初の 2 系統は、行番号も関数名も持たない素の `service.go` を拾えず、3 か所を取りこぼした**（レビュー 高-1）。

| 場所 | 指していたもの | 処遇 |
|---|---|---|
| `internal/service/validation/combo.go:145` | 昇格の経路（PATCH）＝`service/combo/service.go` | `update_metadata.go` へ直した |
| `internal/service/combo/val_c02_race_test.go:256` | 「service.go の UpdateWithKeyChange」 | `update_with_key_change.go` へ直した |
| `web/e2e/support/interference-probe.ts:169` | `service.go:1017` の「2 つの『同じ』が並ぶと…」 | `service.go:783` へ直した。**★基点で既にずれていた**（その注記は基点で 1300 行目。分割で 783 行目へ） |
| `internal/repository/combo/repository.go:1567`（Phase C） | 「service.go の『version は動かさない／updated_at も触らない』」＝`UpdateWithKeyChange` の注記 | `service/combo/update_with_key_change.go` へ直した（レビュー 高-1） |
| `internal/service/combo/trash_duplicate_test.go:218`（Phase C） | 「service.go の既知コメント」＝`UpdateWithKeyChange` の注記 | `update_with_key_change.go` へ直した（レビュー 高-1） |
| `internal/service/combo/doc.go`（Phase C） | パッケージの godoc「詳細実装は service.go / duplicate_keys.go」 | 3 経路を新しいファイルへ分けたことを足した（レビュー 高-1） |
| `docs/design/supp-001-detailed-design.md` §7.2 の表（2304 ・2305 ・2308 行。Phase C） | `combo/service.go` の `UpdateWithKeyChange` ・`UpdateMetadata` ・`Materialize` | **設計書は製造が編集しない**（`AGENTS.md` §8）。§9 と設計伝達レポート §4 へ（レビュー 高-2） |
| `internal/service/combo/update_with_key_change_branches_test.go` 13 か所 | `service.go:874-876` 等の行番号（`M52-02` が書いた） | `update_with_key_change.go:<行>` へ直した（中身で突き合わせた） |
| `validation/combo_test.go:581` ・`migrate_m3503_test.go:46`（`service.go:368`）・`m27-02a-reachability.spec.ts:119`（`service.go:382`） | `Create` | **直していない。** `Create` は移しておらず、その行番号は本サブで動いていない（移した節はすべて `Create` より後ろ）。ただし基点の時点で 368 ・382 行目は指す中身（`HasError()` ・同梱セットプレイのループ）と合っていない＝**既存のずれ**（§9 の候補） |
| 上記以外の 11 件 | 他パッケージの `service.go`（setplay ・preset ・auth ・move）／ 行番号の無い `combo/service.go`（`Create` の同梱 setups ・`duplicateKeyOf`） | 移したコードを指していない |

### 3.4 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

数え方は `M52-RESEARCH-01` §1.2 と同じ（`gocyclo` v0.6.0 ／ `func` の行から最初の `^}` までの差）。カバレッジは `go test -count=1 -coverprofile` ＋ `go tool cover -func`（`./internal/service/combo/`）。

| 関数 | ファイル | 前（`8453ee5`）複雑度 ／ 行数 ／ カバレッジ | 後 複雑度 ／ 行数 ／ カバレッジ |
|---|---|---|---|
| `UpdateMetadata` | `update_metadata.go` | 36 ／ 195 ／ 76.5%（段 1 の後 96.5%） | **13 ／ 99 ／ 92.7%** |
| └ `validateMetadataPatch` | 同 | — | 11 ／ 59 ／ 100% |
| └ `checkMetadataKAChange` | 同 | — | 7 ／ 16 ／ 100% |
| └ `writeMetadataChildrenTx` | 同 | — | 12 ／ 36 ／ 100% |
| `applyMetadataInput`（移しただけ） | 同 | 19 ／ 62 | 19 ／ 62 ／ 91.7% |
| `UpdateWithKeyChange` | `update_with_key_change.go` | 39 ／ 240 ／ 95.6% | **11 ／ 69 ／ 97.0%** |
| └ `checkKeyChangeKACarry` | 同 | — | 6 ／ 18 ／ 100% |
| └ `softDeleteOldForKeyChangeTx` | 同 | — | 6 ／ 24 ／ 85.7%（`M52-02` の不達 ・不要の 2 ブロック） |
| └ `insertSuccessorTx` | 同 | — | 5 ／ 40 ／ 100% |
| └ `carrySetupLinksTx` | 同 | — | 11 ／ 37 ／ 100% |
| └ `carryKeyChangeRefsTx` | 同 | — | 10 ／ 53 ／ 100% |
| `Materialize` | `materialize.go` | 33 ／ 239 ／ 84.1%（段 1 の後 96.6%） | **15 ／ 131 ／ 93.0%** |
| └ `checkMaterializeEligible` | 同 | — | 4 ／ 21 ／ 100% |
| └ `findExistingMaterialized` | 同 | — | 4 ／ 11 ／ 100% |
| └ `materializeDamage` | 同 | — | 8 ／ 33 ／ 100% |
| └ `buildMaterializedCombo` | 同 | — | 1 ／ 27 ／ 100% |
| └ `writeMaterializedTx` | 同 | — | 11 ／ 47 ／ 100% |
| `drainBasePunish` ・`getMaterializeStarter`（移しただけ） | 同 | 6 ／ 26 ・4 ／ 15 | 同じ ／ 76.9% ・90.9% |
| パッケージ `service/combo` | — | 81.3% | 86.8% |

- 元の 3 関数の後のカバレッジが 100% でないのは、§2 の不達 ・不要（Commit ・自前の Rollback ・キャッシュ済みの読み取り）が元の関数に残っているためである（tx の境界を元に残したため）。
- **入ったまま残った関数＝なし。** `service/combo` の prod に複雑度 30 超 ・150 行超の関数は無い（`gocyclo` の 30 超はリポジトリ全体で 11 → 8 本。消えたのはこの 3 本）。
- ファイル: `service.go` 2,116 → 1,291 行 ・`update_metadata.go` 307 ・`update_with_key_change.go` 279 ・`materialize.go` 370。

### 3.5 トランザクションの境界とエラーの扱い（読んで確かめたこと）

- **`BeginTx` ・`defer` の `Rollback` ・明示の `Rollback`（検証エラー ・FR301）・`Commit` ・コミット後の読み直しは、3 関数とも元の関数に残した。** 切り出した関数は `*sql.Tx` を受け取るだけで、閉じない。
- **切り出した関数の呼び出しはすべて `err = …`（`if newID, err = …; err != nil` を含む）で受けた。** `:=` で `err` をシャドーしていない。
- 元のコードの `err = fmt.Errorf(…); return nil, result, err` は、切り出した関数の `return fmt.Errorf(…)` と呼び出し側の `err = …` に置き換わった。**返る値も、defer の条件（`err != nil`）も前後で同じ。** 元が `return nil, vres, fmt.Errorf("…: %w", err)`（`err` には包む前の値が入る）の箇所は、後では包んだ値が `err` に入る。**どちらも非 nil であり、Rollback の有無は変わらない。**
- **★§5-1 の経路だけは、今の振る舞いを保つために `dmgErr` を `err` へ代入しない形を残した**（`materialize.go` の呼び出し側にその旨のコメント）。
- 元のコメント（手順の印 `// 1.` 等 ・設計書 ・裁定 ・CHANGE ・サブの識別子を含むもの）は消さずに、切り出した関数か呼び出し側へ運んだ（§3.1 の差 0）。

---

## 4. 破壊確認（§4.5）と否定形確認（§4.6）

### 4.1 段 1（prod を一時的に壊す → 赤 → 戻す → 緑）

| # | 壊したもの | 回したテスト | 結果 |
|---|---|---|---|
| D1（**土台**） | `Materialize` の defer の `_ = tx.Rollback()` を消す | `TestMaterialize_(MidTx\|GetStarter\|BaseMissing\|BeginTx\|FR301_DrainFails)` | EXIT=1。`MidTxFailure_RollsBack` の 7 ケースすべてが「接続が 1 本使われたまま」で赤 |
| D2（**土台**） | `UpdateMetadata` の defer の `_ = tx.Rollback()` を消す | `TestUpdateMetadata_(MidTx\|InvalidTag\|LoadCurrent\|BeginTx\|Reload)` | EXIT=1。`MidTx` 5 ・`InvalidTagID` ・`LoadCurrent` 2 の 8 件が InUse で赤 |
| D3 | `UpdateMetadata` の wrap `unlink all setups` → `unlink setups` | `TestUpdateMetadata_MidTx` | EXIT=1（`UnlinkAll`） |
| D4 | `UpdateMetadata` の `isInvalidTagIDErr` の分岐を無効化 | `TestUpdateMetadata_InvalidTag` | EXIT=1（`FOREIGN KEY constraint failed … want ErrInvalidTagID`） |
| D5 | `Materialize` の wrap `materialize get starter` → `materialize starter` | `TestMaterialize_GetStarter` | EXIT=1 |

各行の後に元へ戻して同じテストを回し EXIT=0。最後に `cmp` で元のファイルと一致を確かめた。出力（D1 の抜粋・逐語）:

```
--- FAIL: TestMaterialize_MidTxFailure_RollsBack (0.33s)
    --- FAIL: TestMaterialize_MidTxFailure_RollsBack/FindDuplicates (0.27s)
    --- FAIL: TestMaterialize_MidTxFailure_RollsBack/InsertCombo (0.01s)
    …（InsertSteps ・ReplaceOkiOptions ・RecomputeCache ・ReplaceTags ・RemovePunishLink も同じ）
        materialize_branches_test.go:198: 接続が 1 本使われたまま(トランザクションが Rollback されず漏れている)
restored EXIT=0
```

### 4.2 段 2 の後（切り出した関数の中を一時的に壊す）

| # | 壊したもの | 結果 |
|---|---|---|
| P1 | `writeMaterializedTx` の wrap `materialize replace tags` → `materialize replace tag` | EXIT=1（`MidTxFailure_RollsBack/ReplaceTags`） |
| P2 | `Materialize` の呼び出し側で `err = dmgErr` を足す（§5-1 を「直す」変更） | EXIT=1（`InUse = 0, want 1`）＝**振る舞いの変更をテストが拾う** |
| P3 | `carrySetupLinksTx` の wrap `unlink all setups` → `unlink setups` | EXIT=1（`UpdateWithKeyChange_MidTxFailure_RollsBack/UnlinkAll_Delete`） |
| P4 | `validateMetadataPatch` が検証エラーで `invalid=false` を返す | EXIT=1（既存の `TestService_UpdateMetadata_PromoteDraft_*` 3 本） |
| P5（土台） | `UpdateWithKeyChange` の defer の `_ = tx.Rollback()` を消す | EXIT=1（`MidTxFailure_RollsBack` の 18 ケースが InUse で赤） |

戻した後:

```
for f in materialize.go update_with_key_change.go update_metadata.go; do cmp $D/$f $S/$f.bak || echo "DIFF $f"; done; git status --short; echo "status-end"
status-end
```

（`git status --short` の出力は空。）

### 4.3 否定形確認（§4.6）

撤回する前提＝「入口（API ・`combo.Service`）経由のテストが多ければ、分けた中の関数も守られている」。`internal/service/combo/*_test.go` を `経由で(網羅|守|カバー|通)|網羅|入口(から|経由)|間接的に(守|通|カバー)|カバーされ` で走査した＝3 件。

- `bundled_setup_results_test.go:256`（値域の網羅の失敗文）・`m37_01_position_mass_patch_test.go:32`（詳細は別ファイル）＝前提とは無関係。
- `m28_02a_game_update_test.go:347`＝「FindByID 経由で通っていたが判定の入口は 1 度も通っていなかった」＝**撤回する前提と逆のことを書いている**（事実と合う）。
- **⇒ 前提で書かれたコメントは無い。直したものは無い。** 段 1 の 2 ファイルと `M52-02` のファイルは、冒頭で「入口が通っていても戻りは 2 段で確かめないと守れない」と書いている。

---

## 5. 今の振る舞いのまま固定した「怪しい振る舞い」（§4.2。prod は変えていない）

1. **`Materialize`：始動技の読み取り（`getMaterializeStarter`）が失敗すると、開いている tx を Rollback しない。** 基点 `service.go:1652-1655` は `dmgErr` を返すだけで関数の `err` へ代入しない。⇒ defer の `if err != nil { tx.Rollback() }` が走らず、tx（と `BEGIN IMMEDIATE` の書き込みロック）は **ctx が取り消されるまで**開いたまま。本番では要求の ctx が応答の後に取り消されるため漏れは要求の終わりまでだが、その間は他の書き込みが `busy_timeout` まで待つ。起きる条件は moves の行が読めないとき（`starter_move_id` の FK があり、通常は起きない）。テスト＝`TestMaterialize_GetStarterFails_ReturnsErrorWithTxLeftOpen`（`InUse == 1` を固定し、ctx を取り消すと 0 へ戻ることも確かめる）。直す変更は破壊確認 P2 のとおりテストが赤で拾う。
2. **`UpdateMetadata`：コミット後の読み直しが失敗すると、エラーを返す（コミットは済んでいる）。** `UpdateWithKeyChange` は同じ状況で入力から組んだ combo を nil エラーで返す（followup `uwk-reload-failure-returns-input-built-combo`）。**⇒ 2 つの経路で扱いが逆である。** 呼び手（PATCH）は失敗として扱うが、DB には版 +1 で書けている。利用者が再試行すると版の不一致（409）になる。テスト＝`TestUpdateMetadata_ReloadAfterCommitFails_ReturnsErrorButCommitted`。

---

## 6. テスト（段 (ii)）

### 6.1 Go 全数（`make test-go-debug` ＋ 件数の突き合わせ）

```
make test-go-debug > fin-go.txt 2>&1; echo "EXIT=$?"   → EXIT=0
grep -c "^--- FAIL" fin-go.txt                         → 0

go test -count=1 -tags=debug -v ./... > fin-go-v.txt 2>&1; echo "go test -v EXIT=$?"
go test -v EXIT=0
FAIL=0 PASS(top)=1919 PASS(all)=2456 SKIP=8 ok=71
```

基準値（着手前に前景で回した）＝ EXIT=0 ・ok 71 ・FAIL 0 ・PASS(all) 2432（`go test -count=1 -tags=debug -json ./...` の pass 2,432）。PASS(top) の基準 1909 は `M52-02` 完了報告 §6.3 の値（同じ PASS(all) 2432 から）。**段 1 で足した本数＝トップレベル 10 ・サブテスト込み 24。1909 ＋ 10 ＝ 1919、2432 ＋ 24 ＝ 2456 で一致する。**

`make test-go`（非 debug）も回した＝§6.3 ・§6.4。

### 6.2 段 1 で足したテストを `-count=1` で 3 回

```
run1 EXIT=0 PASS=24 FAIL=0
run2 EXIT=0 PASS=24 FAIL=0
run3 EXIT=0 PASS=24 FAIL=0
```

（`go test -count=1 -v -run 'TestMaterialize_(MidTx|GetStarter|BaseMissing|BeginTx|FR301_DrainFails)|TestUpdateMetadata_(MidTx|InvalidTag|LoadCurrent|BeginTx|Reload)' ./internal/service/combo/`。PASS はサブテスト込みの `--- PASS` 行。）

### 6.3 Vitest 全数 ・E2E 全数 ・Go（非 debug）全数（Phase A の最後・`296c88d`）

```
make test-go > fin-go-nodebug.txt 2>&1; echo "EXIT=$?"   → EXIT=0
grep -c "^--- FAIL" fin-go-nodebug.txt                   → 0

make test-web > fin-web.txt 2>&1; echo "EXIT=$?"         → EXIT=0
 Test Files  255 passed (255)
      Tests  3349 passed (3349)

make e2e > fin-e2e.txt 2>&1; echo "EXIT=$?"              → EXIT=0
grep -cE "^\s+✘" fin-e2e.txt                             → 0
  463 passed (9.2m)
E2E ports: free (47390 5273 48390 49390)
```

基準値（着手前に前景で回した）＝ Vitest 255 ファイル ・3349 テスト ・EXIT=0 ／ E2E 463 passed（9.5m）・EXIT=0。**どちらも基準値と同数**（本サブは Vitest ・E2E のテストを足していない）。出力はファイルへ全量を落とした。

### 6.4 段 (ii)（Phase C の取り込みの後＝`2fc5f15` で回し直した値。**本サブの段 (ii) の記録はこれ**）

```
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"            → EXIT=0
grep -c "^--- FAIL" go.txt                                  → 0
go test -count=1 -tags=debug -v ./... > go-v.txt 2>&1        → EXIT=0
FAIL=0 PASS(top)=1919 PASS(all)=2456 SKIP=8 ok=71
make test-go > go-nd.txt 2>&1; echo "EXIT=$?"               → EXIT=0
grep -c "^--- FAIL" go-nd.txt                               → 0
make test-web > web.txt 2>&1; echo "EXIT=$?"                → EXIT=0
 Test Files  255 passed (255)
      Tests  3349 passed (3349)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"                     → EXIT=0
grep -cE "^\s+✘" e2e.txt                                   → 0
  463 passed (9.0m)
E2E ports: free (47390 5273 48390 49390)
```

| 対象 | 基準値（着手前） | 後（`2fc5f15`） | 差の理由 |
|---|---|---|---|
| Go（debug）PASS(top) ／ PASS(all) | 1909 ／ 2432 ・EXIT=0 | 1919 ／ 2456 ・EXIT=0 | 段 1 で足した 10 ／ 24 |
| Go（非 debug） | EXIT=0 | EXIT=0 | — |
| Vitest | 255 ファイル ／ 3349 | 255 ／ 3349 | なし |
| E2E | 463 passed | 463 passed | なし |

### 6.5 常設の検査 ・`go vet`

Phase D の後（progress-log の索引行 ・本報告 ・レビュー報告 ・設計伝達レポートを書き終えた後・`2fc5f15` ＋ 未コミットの docs）に回した。1 本目は `check-artifact-integrity.sh`。リリース系 5 本と生成器 `generate-release-notes.sh` は除く。

```
go vet EXIT=0
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-playbook-index EXIT=0
check-doc-refs EXIT=0
check-code-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-migration-license EXIT=0
check-go-test-count1 EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
md-emphasis(files) EXIT=0   ← 本報告 ・m52-03-review.md ・設計伝達レポートの 3 本をファイル引数で
検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

- `check-doc-inventory.sh`（情報提供型・常に exit 0）の「型に無いファイル 1 件」は `docs/progress/M48-08-alias-collisions-report.md` であり、着手前（`296c88d` の時点）から在る。本サブが足したファイルは型に合っている。
- `check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh` は、本節を書いた後にもう一度回した（下の 3 行）。

```
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
```


---

## 7. 段 0（`--dump`）

- `bash scripts/check-code-doc-refs.sh --dump` ＝ `種類<TAB>識別子<TAB>件数`（`LC_ALL=C` の `sort`）。判定（種類 ・正規表現 ・ベースライン ・ALLOW）は変えず、`judge` の結果を集計するだけ。本番 ・テスト ・判定の状態を区別せずに数える（ツリー全体の多重集合）。オプション名は推測で付けた（§9.2）。
- `--self-test` に 2 本足した（どちらも合格）:

```
OK  陰性対照(--dump を 2 度) → 差 0
OK  陽性対照(識別子を含む行を 1 行消す) → --dump に差が出る(2 行)
自己検査: 合格(陽性は赤・陰性は緑)
```

- 実ツリーでの陽性対照（一時的に `update_with_key_change_branches_test.go` の 3 行目＝`M52-02` を含む行を消す → 戻す）:

```
673c673
< SUB	M52-02	7
---
> SUB	M52-02	6
DIFF_EXIT=1
restored-same
```

- `rules-machine-checks.md` の同検査の行に 1 文（1.3.1）。

---

## 8. 判断したこと ・推測で進めた点 ・指示書の範囲の外へ出たもの

- **基点の赤（`check-code-doc-refs.sh` EXIT=1）**: `internal/service/comboio/import_branches_test.go` の架空の検証コード `VAL-X1` / `VAL-X2` を、ALLOW 表に既にある `VAL-R99` / `VAL-X99` へ書き換えた（期待文字列も同時）。**§2.1 の範囲の外のファイルであり、開発者の決定による**（§1.1）。スクリプトの判定 ・ALLOW 表は変えていない。コミット `155f487`。
- **注記の修正で §2.2 の外（`internal/service/combo/` 以外）に 3 ファイル触れた**: `internal/service/validation/combo.go`（prod。コメント 1 行）・`internal/repository/combo/repository.go`（prod。コメント 1 行。Phase C）・`web/e2e/support/interference-probe.ts`（E2E の支援。コメント 1 行）。§4.4-3 が「指す先がずれた注記を直す」を求めるため、コメントだけを直した。振る舞いは変わらない。
- 切り出した関数の名前 ・テストの名前 ・`--dump` の名前 ・故障注入の手段（`moves.damage` の書き換え ・FindByID の成功の直後に ctx を取り消す）は推測で選んだ（§9.2）。
- `uwkFaultNotation`（`M52-02` のテスト）を `Materialize` のテストでも使った（同じパッケージ）。
- 手順の印（`// 1.` 等）は、指示書が置き換えてよいとしていたが**残した**（識別子を含むものが多く、逐語で運ぶほうが §4.4-7 の差 0 を保ちやすいため）。切り出した関数へ運んだ印と、呼び出し側に残した印が重ならないようにした。

---

## 9. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE ・マイグレの消費なし）。
- **版を上げた文書の参照元**: `docs/process/rules-machine-checks.md` 1.3.0 → 1.3.1。`grep -rn "rules-machine-checks.md.*1\.3\.0" docs AGENTS.md .claude` ＝ 2 件で、どちらも完了報告（本報告 ・`M52-01` の歴史記録）。現行の版を写している生きた箇所は 0 件。
- **`docs-map.md` ・`code-facts.md`**: 再生成しない（`D-979`。設計卓が行う）。`code-facts.md` は 3 つのルートをハンドラ名（`combo.Handler.UpdateMetadata` 等）で載せているだけで、サービス層のファイルの置き場は書いていない（`grep` で確かめた）＝本サブで失効する行は無い。新しいファイル 3 本は次の再生成で現れる見込み。
- **★設計書の失効（レビュー 高-2）**: `docs/design/supp-001-detailed-design.md` §7.2 の表の 3 行（2304 ・2305 ・2308 行）が、`UpdateWithKeyChange` ・`UpdateMetadata` ・`Materialize` を `combo/service.go` に在ると書いている。新しい置き場は `combo/update_with_key_change.go` ・`combo/update_metadata.go` ・`combo/materialize.go`。製造は設計書を直接編集しないため、設計伝達レポート §4 で設計卓へ渡す。
- **既存のずれ（本サブで動かしていない）**: `service.go:368`（`validation/combo_test.go:581` ・`migrate_m3503_test.go:46`）と `service.go:382`（`web/e2e/m27-02a-reachability.spec.ts:119`）は、基点の時点で指す中身と合っていない（§3.3）。直す手番は設計卓が決める（設計伝達レポート §4 の候補）。

---

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

fresh subagent（fork ではない）がレビューし、`docs/progress/m52-03-review.md` を作った。**高 3 ／ 中 1 ／ 低 3 ＝ 全 7 件。** レビュアーは移動のコミットの一致 ・切り出しの差分（wrap の文字列 ・センチネル ・ログ ・tx の境界 ・`err` のシャドー）・`go doc` ・`--dump` を独立に確かめ、scratch に写したツリーで破壊確認を 2 本回した（どちらも赤）。

### 10.2 Phase C（取り込み・自動トリアージ）

| ID | 採否 | 処置 |
|---|---|---|
| 高-1（素の `service.go` を指す注記 3 か所の取りこぼし） | 採用 | 3 か所を直し、3 系統目の走査で残り 0 を確かめた（§3.3。コミット `2fc5f15`） |
| 高-2（`SUPP-001` §7.2 の表 3 行の失効） | 採用（報告として） | 設計書は製造が編集しない。§9 と設計伝達レポート §4-3 へ |
| 高-3（`materialize.go` の「下で塞いだ」が逆向き） | 採用 | 「呼び出し側の Materialize で、本関数の後に」へ直した |
| 中-1（走査の手順に 3 系統目と設計書が無い） | 採用（報告として） | 設計伝達レポート §4-5 へ |
| 低-1（行番号で打ち直した注記は再びずれる） | 不採用 | `M52-02` の書式を保った。次の波の候補（設計伝達レポート §4-6） |
| 低-2（2 秒のポーリング） | 不採用 | 主張は ctx の取り消しの前に同期で見ている。待つのは後片付けだけ（同 §4-6） |
| 低-3（浮いた手順の印の続きの行） | 採用 | `Materialize` の印の下へ戻した |

- **「高」の不採用は 0 件。** 再レビューの往復 0 回（上限 2）。トリアージはレビュー報告書の末尾にも追記した。
- 取り込みの後に段 (ii) を回し直した（§6.4。基準値 ＋ 段 1 の本数と一致）。`--dump` の差は取り込みの後も 0。

### 10.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾へ索引行を追記した。
- 設計伝達レポート `docs/handover/design-reports/20261012-m52-03-design-exceptions.md` を作った。
- 完了報告を入力に取る検査は、本報告を書き終えた後に回し直した（§6.5）。
