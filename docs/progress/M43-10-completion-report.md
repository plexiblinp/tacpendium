# M43-10 完了報告：確定反撃の採用を、タブと一致するパニッシュカウンター版だけに限る

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M43-10-punish-adoption-guard-type.md` **v2.0.0**。v2.0.0 は開発者から平文で受け取った（repo の同ファイルは v1.0.0 のまま。本サブでは書き換えていない＝§8.2） |
| 実行 | `/ipf M43-10`（`implement_plan_full`）。v1.0.0 の Plan 段で開発者が保留し、設計卓が v2.0.0 へ差し替えた（`D-1155`）。v2.0.0 の §3.3 の実査と §9.4 の 2 点を Plan Mode で示し、開発者の回答を得てから実装した |
| 着手基点 | `fb31d38`（**detached HEAD**。main と同じ） |
| ブランチ | `claude/m43-10`（`git branch` で作ったラベル。v1 の Plan で開発者が許可した） |
| 実施日 | 2026-10-16 |
| 段 | 段 (ii)（`internal/service/`・`internal/api/`・`internal/repository/`・`internal/model/`・`web/` に触れた。全数） |
| 振る舞いの変更 | **新しい採用はタブと一致するパニッシュカウンター版のコンボだけにした**（`punish_counter` ／ `just_parry_punish_counter`）。採用の API・探す画面・「登録して採用」・コンボの更新（区分の変更）の 4 経路で塞いだ。既存の採用の行は変えていない |
| スキーマ ・マイグレ | 変更なし ・消費なし（最新は `000014` のまま） |
| API | `POST /api/combo-punishes` が、パニッシュカウンター版でないコンボを 400 `validation_failed`（VAL-C17）で拒否する。無いコンボは 404 `not_found`（着手前は FK 違反の 500）。`PUT /api/combos/:id` が、採用済みのコンボの区分をパニッシュカウンター版でない値へ変える保存を 400 `validation_failed`（VAL-C18）で拒否する。debug ビルドだけに `POST /api/debug/combo-punishes/legacy` を足した |
| 新規依存 | なし |
| CHANGE | **要る**（`DES-005` §5.20 ・§5.21 ／ `DES-002` の `/api/combo-punishes` と `PUT /api/combos/:id` ／ `DES-006` の VAL コード 2 つ ／ `DES-003` §3.15 の不変条件 1 行。番号は設計卓が受理の手番で採番する。原稿は設計伝達レポート §6） |

---

## 1. 要約

- **採用の API**（`punishfinder.AddPunish`）——採用する前に、生きているコンボの `hit_type` を引く（新設 `punish.Repository.GetLiveComboHitType`）。`model.IsAdoptablePunishHitType` が偽なら VAL-C17 の `*AdoptRejectedError` を返し、何も書かない。
  - 拒否するのは normal ・counter ・未設定 ・`drive_impact_punish_counter`（どちらのタブにも属さない）。
  - 判定の値は `model.PunishHitTypeForGuardType` から引く。許す値の表は新しく写していない。
  - ハンドラは 400 `validation_failed`（issues に VAL-C17 ・field `hitType`）を返す。無い ・論理削除済みのコンボは 404 を返す。
  - **repo の `AddPunish` は `hit_type` を見ないまま**にした。判定はサービス層の 1 か所にある。
- **コンボの更新**（`UpdateWithKeyChange`）——検証の直後、旧行を論理削除する前に `checkAdoptedHitTypeChangeTx` を置いた。条件は「採用あり かつ `hit_type` が変わる かつ 新しい値がパニッシュカウンター版でない」で、満たせば VAL-C18 を返す。tx 内で旧行の `hit_type` と採用の有無を 1 クエリで引く。
  - 採用を黙って外さない。拒否したときは旧行も採用もそのまま残る（テストで固定した）。
  - ガード用とジャストパリィ用の間の変更は通す（§9.4-2 (a)）。採用は新しい行へ付け替わる。
  - 既存の通常版の採用を、区分を変えずに編集する保存（レシピの修正等）は通す（§9.4-1 (a)）。区分の分からない採用が新しく生まれるわけではないため。
- **探す画面**（`PunishTree`）——ボタンの種類を純粋関数 `punishAdoptButton(hitType, guardType, adopted)`（`web/src/constants/punish.ts`）で決める。採用の失敗（VAL-C17 等）は理由つきのトーストで出す（着手前は採用の失敗を黙って捨てていた）。
- **「登録して採用」**（`ComboEditor`）——保存の後に採用する条件を `adoptsAfterCreate` の 1 つにまとめた。保存前の判定と採用の呼び出しが同じ条件を見る。
  - 区分がパニッシュカウンター版でなければ、**コンボを作る前に** `hitType` 欄のエラーで止める。
  - 遷移の state から受け取る区分も、パニッシュカウンター版の 2 値に絞った（`parsePunishHitType`）。
- **E2E の準備**——`POST /api/debug/combo-punishes/legacy` を足した。debug ビルドだけにあり、本番では `routes_noop.go` が何も登録しない。`hit_type` を見ずに、採用の API と同じ `repo.AddPunish` で 1 行入れる。
  - 既存の 5 本（m18-02 / 03a / 03b / 03c / m43-09）のうち、通常版の採用を準備していたものを、この口（`web/e2e/support/legacy-punish.ts`）へ差し替えた。観点は変えていない。
- **参照検査**——`scripts/check-code-doc-refs.sh` の ALLOW 表に VAL-C17 / C18 を理由付きで足した（DES-006 に行が無いため。§8.3）。

## 1.1 Plan の承認（§9.4）——開発者の回答（2026-10-16）

| 問い | 回答 | 実装した形 |
|---|---|---|
| §9.4-1 既存の通常版の採用の行の扱い | **(a) 今のまま両タブに出す** | マイリストは振る舞いを変えていない。探す画面では「確定反撃に採用済み（通常版）」と表示し、押すと外せる。新しく採用するボタンは出さない |
| §9.4-2 採用済みのコンボの区分を PC 系どうしで変える保存 | **(a) 許す** | `checkAdoptedHitTypeChangeTx` は新しい値がパニッシュカウンター版なら通す |
| §3.3-2 PC 版がすでにあるとき、採用のボタンをどの行に出すか | **「#201（基底）には出さない」**（PC 版の行のボタンで足りる） | 「変換済み」に畳まれた基底の行には採用のボタンを出さない。PC 版は同じ始動技の下に自分の行として並び、その行の「確定反撃に採用」がその PC 版の `comboId` で `POST /api/combo-punishes` を呼ぶ（API の追加なし） |
| E2E の準備（既存の通常版の採用を作れなくなる） | **debug 用の準備 API を足す** | 上の §1 のとおり |
| ブランチ（detached HEAD で起動） | **claude/m43-10 を作る** | `git branch claude/m43-10` |

## 1.2 v1.0.0 からの経緯

v1.0.0（`combo_punishes` に `guard_type` 列を足す案）は、Plan 段で開発者が保留した。理由は「探す画面で採用できるのはパニッシュカウンター版だけにし、通常版しかないときはパニッシュカウンター版を作る方が目的に合う」。v1.0.0 の段階ではコードもブランチも変えていない。製造が設計卓への打診の原稿を書き、設計卓が v2.0.0 を出した（`D-1155`）。

---

## 2. as-built

### 2.1 探す画面のボタン（指示書 §4.1 の表）

| コンボの状態（今のタブで見て） | `punishAdoptButton` | 出すもの |
|---|---|---|
| `hit_type` が今のタブのパニッシュカウンター版 ・未採用 | `adopt` | 「確定反撃に採用」 |
| 同 ・採用済み | `adopted` | 「確定反撃に採用済み」（押すと外す。今のまま） |
| パニッシュカウンター版でない ・タブの PC 版がまだ無い | `none` | 「パニッシュカウンター版を作る（<タブ>）」だけ |
| パニッシュカウンター版でない ・タブの PC 版がすでにある（基底） | `none` | 「変換済み」に畳まれ、「PC 版を作成済み」の表示だけ。採用は PC 版の行で行う（§1.1 の回答） |
| パニッシュカウンター版でない ・採用済み（既存の行） | `adopted_other` | 「確定反撃に採用済み（通常版）」（押すと外す）と、未変換なら「パニッシュカウンター版を作る（<タブ>）」 |
| **もう一方のタブのパニッシュカウンター版**（§4.1 の注） | 未採用＝`none` ／ 採用済み＝`adopted_other` | 採用 ・変換のボタンを出さない。変換はもともと出ない（`PUNISH_COUNTER_HIT_TYPES`）。採用済みなら「確定反撃に採用済み（ガード）」／「（ジャストパリィ）」で外せる |
| `drive_impact_punish_counter` | 未採用＝`none` ／ 採用済み＝`adopted_other`（「（通常版）」） | 採用 ・変換のボタンを出さない |

- **もう一方のタブの PC 版はツリーに出る**（§4.1 の注への回答）。`punishfinder.Scan` は始動技だけでコンボを付けており、`hit_type` では絞らない（`service.go:302-347`）。ガードのタブにもジャストパリィ版の行が出る。

### 2.2 VAL コード（**推測：仮の番号**。設計卓が受理の手番で確定する）

| コード | 定数（`internal/service/validation/combo.go`） | 文言 | 出る経路 |
|---|---|---|---|
| **VAL-C17** | `CodeC17PunishAdoptRequiresPC` | 「確定反撃に採用できるのはパニッシュカウンター版のコンボだけです。パニッシュカウンター版を作ってから採用してください」 | `POST /api/combo-punishes`（400 `validation_failed`・field `hitType`） |
| **VAL-C18** | `CodeC18AdoptedHitTypeChange` | 「確定反撃に採用されています。採用を外してから区分を変えてください」 | `PUT /api/combos/:id`（400 `validation_failed`・field `hitType`） |

- **C16 は欠番**（`VAL-RANGE` へ揃えた番号＝M45-03）のため、C17 から採った。

---

## 3. §3.3 の確認結果

1. **M43-09 はマージ済み**（`5532afe` / PR #361）。
2. **探す画面のツリー**——`punishfinder.Scan` は始動技だけで自キャラのコンボを付ける。`hit_type` では絞らない。
   - PC 版は始動技を基底から写すため、同じ始動技の下に**自分の行**として並ぶ。`adopted` は行ごとに決まる（`service.go:339`）。
   - 基底は `hasMaterializedVersion` で「変換済み」に畳まれる。基底は子の `comboId` を持たない。
   - 推しの「既存の PC 版の `comboId` で `POST /api/combo-punishes`」は、PC 版の行のボタンがそのまま満たす。
   - materialize の既存一致の経路は採用しなかった。FR301 の探索（公開済み ・キー一致 ・レシピ一致）が「作成済み」の判定（`materialized_from_combo_id`）と食い違いうるため、黙って新しいコンボを作る恐れがある。
3. **採用の経路の全数**:

   | 経路 | 判定 |
   |---|---|
   | 探す画面の採用 | `POST /api/combo-punishes` → `AddPunish`（VAL-C17） |
   | 「登録して採用」 | 同じ API を通る。加えて、画面がコンボを作る前に止める |
   | materialize の `InsertPunish`（`materialize.go:397`）／ `InsertPunishIfAbsent`（`:211`） | 判定を通らない（repo を直接呼ぶ）。書くのはタブの PC 系の行だけである。生成した PC 版の `hit_type` は `materializeHitType` の値で、FR301 で一致した既存も同じ `hit_type` で探した行である。⇒ 判定を通しても結果は同じ |
   | `MovePunishReferences`（PUT の付け替え） | 付け替え先がパニッシュカウンター版でないことは**ありえた**（PUT で PC → 通常へ変えたとき）。⇒ VAL-C18 で塞いだ |
   | CSV | `combo_punishes` を扱わない |
   | debug の `POST /api/debug/combo-punishes/legacy` | 判定を通らない（E2E の準備専用。本番ビルドには無い） |

4. **「登録して採用」の保存の流れ**——`runCreate` が POST でコンボを作り、`onSuccess` の中で別の要求として `addPunishMut` を呼ぶ（`ComboEditor.tsx`）。採用が失敗すると、作ったコンボは残し、詳細画面へ移る。
   - 採用が走る条件は「`opponentMoveId` ・`punishSelfCharacterId` が state に在る」だけで、区分を見ていなかった。⇒ この条件を `adoptsAfterCreate` に名付け、保存前の判定と共有した。
5. **`hit_type` を変える経路は `PUT /api/combos/:id`（`UpdateWithKeyChange`）の 1 本だけ**（旧行を論理削除し、後継を挿入して `MovePunishReferences` で付け替える）。
   - PATCH（`UpdateMetadata` ・仮登録の本登録化を含む）は `hit_type` を持たない。
   - CSV の取込は挿入だけで、上書きは無い。ゴミ箱の復元は `deleted_at` だけを戻す。バックアップの復元は DB を丸ごと入れ替える。
   - debug は `baseline_version` だけを書く。一括の編集は存在しない。
   - 採用の有無は PUT 1 回につき 1 クエリで引く（N+1 は無い）。
6. **既存の通常版の採用の件数（開発者の DB）**——このクラウド環境に開発者の DB は無い。⇒ **開発者に下のクエリ（読むだけ）で数えてもらう**（§7 の手動確認と同じ手番）。

   ```sql
   SELECT COUNT(*) FROM combo_punishes cp JOIN combos c ON c.id = cp.combo_id
   WHERE c.deleted_at IS NULL
     AND (c.hit_type IS NULL OR c.hit_type NOT IN ('punish_counter', 'just_parry_punish_counter'));
   ```

   件数: **0 件**（開発者の確認 2026-10-17。手動確認 4 で既存の通常版の採用が見つからなかったことを根拠とする。SQL での計数はしていない）
7. **段 (ii) の基準値**——§5 に実測を貼った。
   - Go と Vitest は、着手基点 `fb31d38` を `git archive` で書き出した複製で回した。作業ツリーで最初に回した計測は、編集と同時に走ったため捨てた。
   - **E2E の着手前の全数は回していない**。全数 468 件のうち本サブで足したのは 1 件なので、着手前は 467 件と見込まれる（推測）。

---

## 4. 破壊確認（§4.4）

**(1) 採用の API の判定を外す → サービスのテストが赤**（`internal/service/punishfinder/service.go` の `if !model.IsAdoptablePunishHitType(hitType)` を `if false && …` に）:

```text
$ go test -count=1 -run M4310 ./internal/service/punishfinder/ > break-go.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestM4310_AddPunish_OnlyPunishCounterVersions (0.00s)
    --- FAIL: TestM4310_AddPunish_OnlyPunishCounterVersions/normal (0.00s)
    --- FAIL: TestM4310_AddPunish_OnlyPunishCounterVersions/counter (0.00s)
    --- FAIL: TestM4310_AddPunish_OnlyPunishCounterVersions/drive_impact_punish_counter(どちらのタブにも属さない) (0.00s)
    --- FAIL: TestM4310_AddPunish_OnlyPunishCounterVersions/未設定(NULL) (0.00s)
FAIL	github.com/plexiblinp/tacpendium/internal/service/punishfinder	0.006s
```

**(2) 同じ壊し方で E2E が赤**（`add_e2e_spec` の E2E の破壊確認）:

```text
$ make e2e-only P="m43-10" > break-e2e.txt 2>&1; echo "EXIT=$?"
EXIT=2
    Expected: 400
    Received: 204
  1 failed
```

**(3) VAL-C18 の判定を外す → コンボの更新のテストが赤**（`if !adopted || …` を `if true || !adopted || …` に）:

```text
$ go test -count=1 -run M4310 ./internal/service/combo/ > break-c18.txt 2>&1; echo "EXIT=$?"
EXIT=1
    --- FAIL: TestM4310_UpdateWithKeyChange_AdoptedHitType/採用あり_PC→normal_は拒否 (0.24s)
    --- FAIL: TestM4310_UpdateWithKeyChange_AdoptedHitType/採用あり_JP-PC→counter_は拒否 (0.02s)
    --- FAIL: TestM4310_UpdateWithKeyChange_AdoptedHitType/採用あり_PC→DI-PC_は拒否(どちらのタブにも属さない) (0.02s)
    --- FAIL: TestM4310_UpdateWithKeyChange_AdoptedHitType/既存の通常版の採用_normal→counter_は拒否 (0.01s)
FAIL	github.com/plexiblinp/tacpendium/internal/service/combo	0.367s
```

**(4) レビュー 中-1 の取り込み（判定と書き込みを 1 文に）の後に、壊し方を変えてやり直した**（`addPunishIfHitTypeInSQL` の `c.hit_type IN (?, ?)` を `(c.hit_type IN (?, ?) OR 1)` に）:

```text
$ go test -count=1 -run M4310 ./internal/repository/punish/ > break-go2.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestM4310_AddPunishIfHitTypeIn (0.02s)
    m43_10_combo_hit_type_test.go:71: hit_type=0x1d90176089a0: written=true err=<nil>, want 書かない
FAIL	github.com/plexiblinp/tacpendium/internal/repository/punish	0.292s
$ make e2e-only P="m43-10" > break-e2e2.txt 2>&1; echo "EXIT=$?"
EXIT=2
    Expected: 400
    Received: 204
```

（(4) は退避した写しで戻し、`diff -q` で一致を確かめた。戻した後の `go test -run M4310 ./internal/repository/punish/` は ok。）

**戻した後**（どれも退避した写しで戻した。(1)(2) の後の `git status --short internal/` は空、(3) の後も空）:

```text
$ git status --short internal/
$
```

---

## 5. 自己テスト（段 (ii)）

**着手前（`fb31d38` の複製）**:

```text
$ go test -count=1 -tags=debug ./... > base-go.txt 2>&1; echo "GO EXIT=$?"; grep -cE "^--- FAIL" base-go.txt; grep -c "^ok" base-go.txt
GO EXIT=0
0
71
$ make test-web > base-web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  256 passed (256)
      Tests  3367 passed (3367)
```

**着手後**（コミット `12a797a` の作業ツリー。この後の `fee6187` は `scripts/` だけを変えた）:

```text
$ make test-go-debug > go.txt 2>&1; echo "GO-DEBUG EXIT=$?"; grep -cE "^--- FAIL" go.txt
GO-DEBUG EXIT=0
0
(ok 71 パッケージ)
$ make test-go > go-nodebug.txt 2>&1; echo "GO EXIT=$?"; grep -cE "^--- FAIL" go-nodebug.txt
GO EXIT=0
0
(ok 70 パッケージ。debug だけのパッケージ 1 つが外れる)
$ make test-web > web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  256 passed (256)
      Tests  3388 passed (3388)
$ make e2e > e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
Running 468 tests using 1 worker
  468 passed (9.8m)
```

**取り込み（Phase C・`24a905a`）の後にもう一度全数**:

```text
$ make test-go-debug > go2.txt 2>&1; echo "GO-DEBUG EXIT=$?"; grep -cE "^--- FAIL" go2.txt
GO-DEBUG EXIT=0
0
(ok 71 パッケージ)
$ make test-go > go2-nodebug.txt 2>&1; echo "GO EXIT=$?"; grep -cE "^--- FAIL" go2-nodebug.txt
GO EXIT=0
0
(ok 70 パッケージ)
$ make test-web > web2.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  256 passed (256)
      Tests  3388 passed (3388)
$ make e2e > e2e2.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
Running 468 tests using 1 worker
  468 passed (9.8m)
```

- **Vitest は 3,367 → 3,388（+21）**。内訳は次の 4 ファイル。
  - `punish.test.ts` ＋13（`it.each` の 11 行 ＋ 2）
  - `PunishTree.test.tsx` ＋4
  - `ComboEditor.test.tsx` ＋2
  - `materializeError.test.ts` ＋2
- **E2E は新しい spec 1 本**（`m43-10-punish-adopt-pc-only.spec.ts`）。既存の 5 本は準備を差し替えただけで、件数は変わらない。
- **Go の新しいテスト**:
  - `punishfinder/m43_10_adopt_pc_only_test.go`（6 通り ＋ 不在）
  - `repository/punish/m43_10_combo_hit_type_test.go`（値 ・NULL ・不在 ・論理削除済み）
  - `api/punish/m43_10_create_punish_test.go`（400 ・404）
  - `service/combo/m43_10_adopted_hit_type_change_test.go`（8 通り。実 DB）
  - `api/debug/legacy_punish_test.go`（debug タグ）
- **E2E の型検査**: `cd web && pnpm typecheck:e2e` → EXIT=0。
- **フロントの型検査**: `cd web && pnpm lint` → EXIT=0。

### 5.1 常設の検査

```text
$ go vet ./... ; echo "VET EXIT=$?"            → VET EXIT=0
$ go vet -tags=debug ./... ; echo "EXIT=$?"     → EXIT=0
$ bash scripts/check-artifact-integrity.sh      → EXIT=0
$ bash scripts/check-code-doc-refs.sh           → EXIT=0（ALLOW 表 8 件。§8.3）
$ bash scripts/check-enum-sync.sh               → EXIT=0
$ bash scripts/check-import-order.sh            → EXIT=0
$ bash scripts/check-browser-storage-keys.sh    → EXIT=0
$ bash scripts/check-migration-license.sh       → EXIT=0
```

`check-progress-log-index.sh` ・`check-md-emphasis.sh` ・`check-doc-inventory.sh` は、完了報告を書き終えた後（Phase D の後）に回す（§9 に貼る）。

---

## 6. 変更統計（`git diff --stat fb31d38`）

Phase D の後（本節を書いた時点の作業ツリー。本報告 1 本の行数だけは、この後の追記で増えうる）:

```text
 .../20261016-m43-10-design-exceptions.md           | 226 +++++++++++
 docs/progress/M43-10-completion-report.md          | 422 +++++++++++++++++++++
 docs/progress/m43-10-review.md                     | 104 +++++
 docs/progress/progress-log.md                      |  18 +
 internal/api/debug/legacy_punish.go                |  42 ++
 internal/api/debug/legacy_punish_test.go           |  58 +++
 internal/api/debug/routes.go                       |   2 +
 internal/api/punish/handler.go                     |   8 +
 internal/api/punish/handler_test.go                |   4 +
 internal/api/punish/m43_10_create_punish_test.go   |  54 +++
 internal/model/punish.go                           |  30 ++
 internal/repository/punish/crud.go                 |  36 ++
 .../punish/m43_10_combo_hit_type_test.go           |  85 +++++
 internal/repository/punish/queries.go              |  17 +
 internal/repository/punish/repository.go           |  11 +
 .../combo/m43_10_adopted_hit_type_change_test.go   |  94 +++++
 internal/service/combo/update_with_key_change.go   |  58 +++
 .../punishfinder/m43_10_adopt_pc_only_test.go      |  74 ++++
 internal/service/punishfinder/service.go           |  52 ++-
 internal/service/punishfinder/service_test.go      |  32 +-
 internal/service/punishlist/service.go             |  12 +-
 internal/service/validation/combo.go               |  14 +
 scripts/check-code-doc-refs.sh                     |   2 +
 web/e2e/m18-02-punish-search.spec.ts               |   2 +
 web/e2e/m18-03a-punish-mylist.spec.ts              |  10 +-
 web/e2e/m18-03b-materialize.spec.ts                |  13 +-
 web/e2e/m18-03c-drainage.spec.ts                   |  33 +-
 web/e2e/m43-09-just-parry-materialize.spec.ts      |  10 +-
 web/e2e/m43-10-punish-adopt-pc-only.spec.ts        | 190 ++++++++++
 web/e2e/support/legacy-punish.ts                   |  20 +
 web/src/constants/punish.test.ts                   |  45 +++
 web/src/constants/punish.ts                        |  51 +++
 .../features/combo/components/ComboEditor.test.tsx |  60 +++
 web/src/features/combo/components/ComboEditor.tsx  |  47 ++-
 .../features/punish/components/PunishTree.test.tsx | 130 ++++++-
 web/src/features/punish/components/PunishTree.tsx  |  53 ++-
 web/src/features/punish/materializeError.test.ts   |  29 +-
 web/src/features/punish/materializeError.ts        |  17 +-
 38 files changed, 2086 insertions(+), 79 deletions(-)
```

- **新規のつもりのファイルは、すべて `+` だけである**（`E-225` の観点で読んだ。Phase C で足した `AddPunishIfHitTypeIn` のテストも、新規ファイル `m43_10_combo_hit_type_test.go` への追記で `+` だけ）。
  - `legacy_punish.go` ・`legacy_punish_test.go`
  - `m43_10_*_test.go` の 4 本
  - `m43-10-punish-adopt-pc-only.spec.ts` ・`support/legacy-punish.ts`
- `migrations/` ・`docs/design/` ・`docs/handover/followup-backlog.md` ・`go.mod` ・`web/package.json` は変えていない。

---

## 7. 開発者の手動確認（§7.1-4）——2026-10-17 実施

| # | 確かめること | 結果 |
|---|---|---|
| 1 | ガードのタブで、ノーマルのコンボに採用のボタンが無い ・「パニッシュカウンター版を作る」で作ると採用される | OK |
| 2 | ジャストパリィのタブで、同上（「パニッシュカウンター版を作る（ジャストパリィ）」） | OK |
| 3 | PC 版がすでにあるコンボで、PC 版の行に「確定反撃に採用」が出て、その PC 版が採用される（畳まれた基底の行には出ない） | OK |
| 4 | 既存の通常版の採用が、今のまま両タブのマイリストの第 3 セクションに出る ・探す画面で「確定反撃に採用済み（通常版）」を押すと外せる | **実データが無く手では確かめられなかった ⇒ 自動テストで代替**（開発者の回答）。第 3 セクションに出る ・変換できるは E2E `m18-03a` ・`m18-03b` ・`m18-03c` ・`m43-09`（debug の口で既存の行を作る）、「採用済み（通常版）」を押すと外れる（DELETE）は `PunishTree.test.tsx`「既存の通常版の採用は「外す」(DELETE)で外せる」 |
| 5 | 採用済みの PC 版の区分を通常へ変える保存が、理由つき（VAL-C18）で止まる | 問題なし |
| 6 | §3-6 の既存の通常版の採用の件数 | 0 件（4 で見つからなかったことを根拠とする） |

---

## 8. 製造判断 ・注記

### 8.1 判断した点（ハード列に当たらないもの）

- **`AddPunish` のサービスの戻り値は変えず、型付きのエラー `*AdoptRejectedError` で返した**——`Service.AddPunish` の署名を `(ValidationResult, error)` に変える案と比べた。署名を変えると、fake を含むすべての呼び出し元が変わる。既存の型付きエラー（`move.ValidationError` 等）の先例に寄せた。
- **VAL-C18 の判定は repo に足さず、`update_with_key_change.go` 内の tx の SQL で引いた**——Plan では `HasPunishesTx` を repo に足す見込みだった。同じファイルの `softDeleteOldForKeyChangeTx` が tx の SQL をサービスで直接引いているため、その形に揃えた。repo の interface（とその fake）を増やさずに済む。
- **判定の条件に「`hit_type` が変わる」を入れた**——入れないと、既存の通常版の採用を持つコンボのレシピを直す保存まで止まる。指示書 §1.2-3 は「変える保存」を対象にしている。
- **無いコンボを 404 にした**——着手前は FK 違反の 500 だった。判定のために `hit_type` を引く以上、不在は判定の副産物として分かる。
- **`materializeErrorMessage` の本体を `punishMutationErrorMessage` へ切り出し、`adoptErrorMessage` と共有した**——検証エラーを並べる解析を 2 つに写さないため。`materializeErrorMessage` の振る舞いは変えていない（既存のテストは緑のまま）。

### 8.2 指示書 v2.0.0 の置き場所

repo の `docs/instructions/M43-10-punish-adoption-guard-type.md` とチェックリストは v1.0.0 のままである。v2.0.0 は開発者から平文で受け取った。設計卓の書き込みと衝突させないため、本サブでは書き換えていない。Phase B のレビュアーには、v2.0.0 の写しをセッションのスクラッチパッドから渡した。**⇒ 設計卓が v2.0.0 を repo へ入れること。**

### 8.3 `check-code-doc-refs.sh` の ALLOW 表

VAL-C17 / C18 は DES-006 に行が無い。製造は設計書を編集しないため、参照検査は「指す先が無い」で赤になった。理由（「M43-10 の仮番号。DES-006 に行が入ったら本行を外すこと」）を付けて ALLOW 表へ足した。**⇒ 設計卓が DES-006 へ行を足す手番で、ALLOW 表の 2 行を外すこと。**

### 8.4 画面の文言の「PC」

本サブで足した画面の文言は、すべて「パニッシュカウンター」と書いている。以前からある「PC 版を作成済み」（探す画面）と「PC 版に置き換える」（マイリスト）は、略称のまま変えていない（開発者の質問への回答・2026-10-16）。

### 8.5 DI-PC のコンボ（レビュー 中-4・開発者への確認事項）

`drive_impact_punish_counter` はどちらのタブにも属さない。採用の API は指示書 §1.2-2 の値の指定（PC 2 値）どおり VAL-C17 で拒否する。変換ももともとできない。⇒ **DI-PC のコンボは、確定反撃に入れる手段が無くなった**（着手前は採用でき、「区分を判定できない反撃」に出ていた）。指示書 §1.1 の見立て「変換で PC 版を作れないコンボは無い」は、DI-PC について成り立たない。**開発者の決定（2026-10-17）＝設計卓の課題として挙げる。本サブのスコープ外で、コードは変えない。** 開発者の見立ては「パニッシュカウンター（インパクトジャストパリィ反撃）がまず区分として抜けている。パニッシュカウンターの場合のみ、インパクト用のヒット種別になるようにしたい」（設計伝達レポート §4-1 に followup の原稿）。

---

### 8.6 開発者の手動確認で出た要望 ・不具合（本サブのスコープ外。設計伝達レポート §4-9 ・§4-10）

- **要望**: 探す画面で、もう一方のタブのパニッシュカウンター版の行が何も押せないのが不自然（ガードのタブのジャストパリィ版 ／ ジャストパリィのタブのガード版）。
- **不具合**: 確定反撃マイリストを開くと、相手キャラが未選択なのに、前回選択したキャラの確定反撃が出ていることがある（再現条件は未特定）。

---

## 9. レビュー ・取り込み ・記録

- **レビュー報告書**: `docs/progress/m43-10-review.md`（Phase B。fresh subagent。fork は使っていない）。
- **指摘の件数 ・採否**: 高 4 ・中 4 ・低 4。
  - 採用は 10 件（高-1〜4 ・中-1〜3 ・低-3 ・低-4。中-2 ・中-3 は Phase D で実施）。
  - 不採用は 3 件（中-4＝開発者へ確認として回す ・低-1 ・低-2）。
  - **「高」の不採用は 0 件。**
  - 採否と理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。取り込みのコミットは `24a905a`。
- **再レビューの往復**: 0 回。未解消のまま停止した項目は無い（§J 行の原稿なし）。
- **Phase D**: `docs/progress/progress-log.md` の末尾へ索引行を足した。設計伝達レポート `docs/handover/design-reports/20261016-m43-10-design-exceptions.md` を作った。
- **常設の検査・完了報告を入力に取る検査の再実行**: 下の §9.1（本報告を書き終えた後に回した）。

### 9.1 常設の検査（`rules-machine-checks.md` の表。リリースのアーカイブを入力に取る 3 本〔`check-release-archive` ・`check-release-extraneous` ・`check-release-version`〕を除く全数）

`fae57b9`（完了報告 ・索引行 ・設計伝達レポートを書いた後）で回した。各コマンドは `bash scripts/<名前> > <名前>.txt 2>&1; echo "<名前> EXIT=$?"` の形で、出力をファイルへ全量落とした。

```text
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-public-snapshot EXIT=0
check-dist-readme EXIT=0
check-manual-images EXIT=0
check-md-emphasis(ファイル指定: M43-10-completion-report.md ・m43-10-review.md) EXIT=0
check-md-emphasis(ファイル指定: 20261016-m43-10-design-exceptions.md) EXIT=0（検出 0 行）
```

- **本節を書き足した後に、完了報告を入力に取る 4 本（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory` ・ファイル指定の `check-md-emphasis`）をもう一度回した**——結果は下の 1 行（コミット直前）。

```text
check-progress-log-index EXIT=0 / check-completion-report-md-emphasis EXIT=0 / check-doc-inventory EXIT=0 / check-md-emphasis(files) EXIT=0
```

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 起票していない（設計卓が受理の手番で採番する）。⇒ registry ・ボードの写しの直しは無い。
- **マイグレ連番**: 消費していない（最新は `000014`。`000015` は `M43-08` へ）。
- **版を上げた文書**: なし（製造は設計書を編集していない）。
- **設計卓の手番で要るもの**:
  - `DES-006` へ VAL-C17 / C18 の行を足す。足したら `scripts/check-code-doc-refs.sh` の ALLOW 表の 2 行を外す（§8.3）。
  - v2.0.0 の指示書 ・チェックリストを repo へ入れる（§8.2）。
  - `docs/handover/code-facts.md`（派生）の debug のルートの表へ `POST /api/debug/combo-punishes/legacy` が入るのは、次の再生成のとき。
- **`progress-log.md` の索引行 ・設計伝達レポート**: 追記 ・作成済み（§9）。
