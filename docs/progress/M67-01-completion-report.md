# M67-01 完了報告: プレイヤー比較のスキーマと API（利用者の削除への組み込みを含む）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M67-01-player-compare-schema-and-api.md` v1.0.0 |
| ブランチ | `claude/practical-knuth-d9oigu`（セッション開始時から claude/ ブランチ。switch はしていない） |
| 着手基点 | `0af9dfa` |
| 製造 CLI | `/ipf M67-01`（`implement_plan_full`） |
| 作成日 | 2026-12-02 |
| マイグレ | **`000018` を消費した**（`000018_create_player_compare.{up,down}.sql`。払い出しどおり） |

---

## 1. Plan の承認（§9.4）の引用

Plan は 2026-12-02 に開発者が承認した（ExitPlanMode の承認）。§9.4 の 3 点と、実査で見つけた 1 点（確認ダイアログの件数の出し方）を、選択式の問いで聞いた。開発者の回答（逐語）:

| # | 問い | 開発者の回答 | 設計卓の推し |
|---|---|---|---|
| §9.4-1 | 保存の形 | 「**丸ごと保存（推奨）**」 | 丸ごと保存（同じ） |
| §9.4-2 | 件数の上限（`VAL-PC05`）と文字数の上限（`VAL-PC02`） | 「**設計卓の推しの数（推奨）**」＝相手 20 ・項目は相手 1 人の 1 グループにつき 50 ・軸 20 ／ 文字数 2000 | 同じ |
| §9.4-3 | Tier の値の綴り | 「**pro/above/equal/below（推奨）**」（グループは `can` ・`cannot`） | 同じ |
| 追加 | 確認ダイアログで「プレイヤー比較の記録 N 件」をどこに出すか（今の件数は 1 文 `user.delete.counts` で、Vitest と E2E が一字一句で比べている） | 「**別の 1 行にする（推奨）**」＝新しいキー `user.delete.playerCompare` ・0 件でも出す ・今の文は変えない | （指示書は「件数の 1 行」とだけ書く） |

> 最初の問いを英語で出したところ「日本語で教えて」と返ったため、同じ問いを日本語で出し直して得た回答である。

---

## 2. §3.3 着手前の確認（結果）

| # | 確認 | 結果 |
|---|---|---|
| 1 | disk の末尾のマイグレ | `000017_data_seed_special_rush_variants` ⇒ **撤退条件 1 に当たらない**。`000018` を使った |
| 2 | 利用者スコープの今の型（写し元） | タグ。repository の SQL が `WHERE id = ? AND user_id = ?` を持ち、無ければ `ErrNotFound`（`internal/repository/tag/repository.go`）→ service が自分の `ErrNotFound` へ写す → handler の先頭で `mw.RequireUserID`（失敗は `mw.RespondUserError`＝428）・`ErrNotFound` は 404 `not_found`。実 DB のスコープのテストの型＝`internal/api/tag/scope_test.go`。配線＝`cmd/tacpendium/wiring.go` ・`routes.go` |
| 3 | 利用者の削除の今の作り | `internal/service/user/delete.go`。`blockReason` → スナップショット → tx → `blockReason` もう一度 → `counts` → プリセット（キャッシュのキー → 別名 → 本体）→ タグ（`DeleteByUserTx`）→ 利用者 → Commit → ログ。**足した場所＝タグの後 ・利用者の前に明示削除を 1 段、`counts()` に件数を 1 つ**。スナップショット ・拒む 3 条件 ・その順は変えていない ⇒ **撤退条件 2 に当たらない**（変わるのは件数の口の応答のキーが 1 つ増えることと、ログの属性が 1 つ増えることだけ） |
| 4 | 保存の形 | §1 のとおり丸ごと保存 |
| 5 | マイグレの契約テストの型 | 全表 ・全行の往復＝`migrate_m5404_test.go`（`m4308Dump`）／ 形＝`migrate_m5502_test.go`（PRAGMA）／ ピン留め＝`internal/migrationpin/applied.sha256`（up ・down の両方）／ `forward_compat_v010_test.go` は始端が v9 固定（§3.5 の注記） |
| 6 | 既存のテストの前提（名指し） | Go＝`internal/api/user/m61_01_delete_handler_test.go` の `TestDeletionPreview_Shape`（本文を一字一句で比べる ⇒ キーが増えるので期待値を更新）・`internal/service/user/m61_01_delete_test.go`（fixture ・`snapshotOthers` ・件数）・`internal/infra/migration/migrate_test.go` の `wantTables`。Vitest＝`UserDeleteList.test.tsx`（件数の文を一字一句）・`UserManagement.rename.test.tsx`（件数の口の fixture）。E2E＝`m61-01-user-delete.spec.ts`（件数の文を一字一句）。**常設の golden**（`SUPP-001` §5.5.10 の表 15 本）は利用者 ・件数の口 ・経路の一覧のどれも凍結していない ⇒ 差 0 の見込み（§7 で確かめた） |
| 7 | 段 (ii) の基準値 | **編集を始める前に取った**（§7.1）。撤退条件 3（画面のサブが要る読み書きができない）にも当たらない（並びは `position` と Tier の並びで足りる） |

---

## 3. 作ったもの（as-built）

### 3.1 マイグレ `000018_create_player_compare`（§4.1）

層 A（`_data_` を付けない DDL）。今ある表には触れない。

| 表 | 列（型 ・NULL） | 外部キー ・制約 |
|---|---|---|
| `player_compare_sessions` | `id` INTEGER PK AUTOINCREMENT ／ `user_id` INTEGER NOT NULL ／ `title` TEXT ／ `self_character_id` INTEGER ／ `opponent_character_id` INTEGER ／ `opponent_category` TEXT ／ `self_state` TEXT ／ `created_at` ・`updated_at` DATETIME NOT NULL DEFAULT (datetime('now')) | `user_id`→`users(id)` ON DELETE CASCADE ／ キャラ 2 つ→`characters(id)`（NO ACTION＝`combos.character_id` と同じ） |
| `player_compare_targets` | `id` ／ `session_id` INTEGER NOT NULL ／ `tier` TEXT NOT NULL ／ `name` ・`external_id` ・`state` TEXT ／ `position` INTEGER NOT NULL | `session_id` CASCADE ／ `CHECK (tier IN ('pro','above','equal','below'))` |
| `player_compare_items` | `id` ／ `target_id` INTEGER NOT NULL ／ `group_kind` TEXT NOT NULL ／ `text` TEXT NOT NULL ／ `position` INTEGER NOT NULL | `target_id` CASCADE ／ `CHECK (group_kind IN ('can','cannot'))` |
| `player_compare_axes` | `id` ／ `session_id` INTEGER NOT NULL ／ `axis_name` TEXT NOT NULL ／ `position` INTEGER NOT NULL | `session_id` CASCADE |
| `player_compare_axis_values` | `axis_id` ・`target_id` INTEGER NOT NULL ／ `text` TEXT ／ PK `(axis_id, target_id)` | どちらも CASCADE |

- 索引＝`idx_player_compare_sessions_user_created (user_id, created_at DESC, id DESC)` ／ `idx_player_compare_targets_session (session_id, tier, position)` ／ `idx_player_compare_items_target (target_id, group_kind, position)` ／ `idx_player_compare_axes_session (session_id, position)` ／ `idx_player_compare_axis_values_target (target_id)`。
- 持たない列＝`version` ・`deleted_at`。字数 ・件数の上限は DB の CHECK に置かない（サービスの `VAL-PC02` ・`VAL-PC05`）。
- down＝索引と 5 表を子から順に DROP するだけ。
- `internal/migrationpin/applied.sha256` に up ・down の 2 行を足した。

### 3.2 API（§4.2 ・§9.4-1）

| 経路 | 本文 ・応答 |
|---|---|
| `GET /api/player-compare/sessions` | 200 `{ items[], count, total }`。新しい順（`created_at` 降順 ・`id` 降順）。query＝`limit`（既定 100 ・上限 1000）・`offset` ・`selfCharacterId`（**正の整数でない値は無視する＝コンボの一覧と同じ**）。各行＝主題部 ＋ `targetCount` |
| `POST /api/player-compare/sessions` | 本文＝主題部 ＋ `targets[{tier, name, externalId, state, items[{groupKind, text}]}]` ＋ `axes[{name, values[{targetIndex, text}]}]` → 201 で記録の全部 |
| `GET /api/player-compare/sessions/:id` | 200 で記録の全部（下の形） |
| `PUT /api/player-compare/sessions/:id` | 本文は POST と同じ。**1 トランザクションで丸ごと置き換え**（後の保存が勝つ ・版なし ・子の id は振り直し）→ 200 で置き換えた後の全部 |
| `DELETE /api/player-compare/sessions/:id` | 204（子も明示的に消す） |

- 応答の形＝書き込みの本文に `id` ・`createdAt` ・`updatedAt`（と子の `id` ・`position`、評価の `targetId`）を足したもの。**相手は Tier の並び → `position` の順、評価の `targetIndex` はその並びでの添字** ⇒ GET の中身をそのまま PUT へ送れる（往復のテストあり）。子の配列は空でも `[]`（`null` にしない）。
- 並び＝相手の `position` は同じ Tier の中での本文の出現順、項目の `position` は同じ相手 ・同じグループの中の順、軸の `position` は配列の添字。
- 誤り＝400 `invalid_id` ／ 400 `invalid_request`（本文を読めない＝タグと同じ）／ 400 `validation_failed`（`issues[]`）／ **428 `current_user_required`** ／ **404 `not_found`（他の利用者の記録も、存在しない記録も同じ応答＝本文まで一致することをテストで見る）** ／ 500 `internal_error`。
- 保存は生（名前 ・ID をサーバーで隠さない）。JSON は camelCase。

### 3.3 検査 `VAL-PC01`〜`VAL-PC06`（§4.3 ・§9.4-2）

| コード | as-built | field の例 |
|---|---|---|
| `VAL-PC01` | `tier` が 4 値のどれか（相手ごとに必須）。**加えて `groupKind` が 2 値のどれか**（§3.4-2） | `targets[0].tier` ／ `targets[0].items[1].groupKind` |
| `VAL-PC02` | 自由入力の欄が **2000 字**（コードポイント）以内。対象＝`title` ・`opponentCategory` ・`selfState` ・相手の `name` ・`externalId` ・`state` ・項目の `text` ・軸の `name` ・評価の `text` | `title` ／ `axes[0].values[0].text` |
| `VAL-PC03` | `selfCharacterId` ・`opponentCharacterId` が在るキャラ（0 以下も無いとみなす）。`combosvc.CharacterAdapter` を使う | `selfCharacterId` |
| `VAL-PC04` | 項目の `text` ・軸の `name` が空でない（`TrimSpace` の後で見る） | `targets[0].items[0].text` ／ `axes[0].name` |
| `VAL-PC05` | 相手 **20** 人以内 ・軸 **20** 本以内 ・項目は相手 1 人の 1 グループにつき **50** 件以内。**超えたらほかの検査を走らせずに返す**（大きな本文を走査しない） | `targets` ／ `axes` ／ `targets[3].items` |
| `VAL-PC06` | 評価の `targetIndex` が必須 ・同じ本文の相手の範囲内 ・同じ軸の中で重複しない | `axes[0].values[1].targetIndex` |

- 応答は既存の 400 `validation_failed`（`model.NewValidationFailedError`）。文は日本語（ほかの `validation_failed` と同じ）。
- 上限の値の正本＝`internal/model/input_limits.go`（`MaxPlayerCompareTextLength` ・`MaxPlayerCompareTargets` ・`MaxPlayerCompareItemsPerGroup` ・`MaxPlayerCompareAxes`）。写し＝`web/src/constants/input-limits.ts`（既存の `input_limits_sync_test.go` が一致を見る）。
- `scripts/check-code-doc-refs.sh` の ALLOW に `VAL-PC01`〜`06` の 6 行（「DES-006 へ足したらこの行を消す」）。

### 3.4 推測で決めたこと（§9.2）・指示書の表に無かったこと

1. **名前**（推測）＝マイグレの stem `create_player_compare` ／ パッケージ `playercompare`（repository ・service ・api）／ 経路の前置き `/api/player-compare`（`/compare` はコンボ比較が使っている＝`M67-RESEARCH-01` F1）／ Go の定数 `PlayerCompareTier*` ・`PlayerCompareGroup*` ／ TS の `PLAYER_COMPARE_TIERS` ・`PLAYER_COMPARE_GROUP_KINDS` ／ テスト `migrate_m6701_test.go` ほか。
2. **`groupKind` の値域の検査を `VAL-PC01` に入れた。** 指示書 §4.3 の表は `VAL-PC01` を「`tier` が 4 つの値のどれか」とだけ書くが、`groupKind` を検査しないと DB の CHECK が 500 を返す。別の番号を使えない（§9.1）ため、値域の検査として同じ番号に入れた（コードの注記と設計伝達レポートに書いた）。
3. **任意の文字列の欄の空文字は NULL で保存**（推測）。評価の文が NULL ・空文字なら行を持たない（空のセル＝行が無い）。項目の文 ・軸の名前は空白を剥がさず生のまま保存する。
4. **一覧の query の不正な値は無視**（推測。コンボの一覧の `parseListScopeAndPaging` と同じ）。
5. **定数名に `Category` ・`Status` ・`Type` ・`Code` を含めなかった（Plan からの変更）。** Plan は「`check-enum-sync.sh` に拾わせるため `Type` を含める」と書いたが、実査で `"below"` が `web/src/features/combo/components/CollapsibleFieldset.tsx` に別の意味で 1 か所あり、拾わせると散在の数え上げがベースラインを 1 つ超える誤検出になると分かった。⇒ 同検査の対象の外に置き、同期は Go のテスト `internal/model/player_compare_sync_test.go`（TS を読んで値と並びを突き合わせる）で見る（`.claude/rules/enum-sync.md` の「`check-enum-sync.sh` が見ない値の同期」の型）。
6. **利用者の削除の依存が無いときは止める側へ倒した。** `usersvc.Deps.PlayerCompareRepo` が nil なら `depcheck.WarnIfNil` の警告を出し、件数の口と削除は誤りを返す（数えずに返さない ・記録を残して利用者の行だけを消さない）。プリセットの口と同じ型。

### 3.5 変えていないもの（§7.1-2）・注記

- 今ある表 ・`migrations/000001`〜`000017` ・CSV の入出力 ・バックアップ ・リストアの作り ・画面（確認ダイアログの 1 行を除く）を変えていない。`go.mod` ・`web/package.json` を変えていない（新しい依存なし）。`docs/design/` ・`docs/handover/`（設計伝達レポートを除く）を変えていない。`followup-backlog.md` は 1 文字も編集していない。
- 版 ・ゴミ箱 ・CSV ・集計の口を足していない。
- **前進の互換テスト（`forward_compat_v010_test.go`）の表の一覧へは足していない。** 始端が v9（v0.1.0）固定で、5 表は v9 に存在しない（`checkForwardCompat` は前の指紋が空の表を赤にする）。`SUPP-001` §5.5.2 の「利用者の行を持つ表を新しく作ったら前進の検査の表の一覧へ足す」は、今の始端のままでは満たせない。既存の followup `forward-compat-table-coverage-guard`（`M67-RESEARCH-01` F7）の範囲として設計伝達レポート §4 に原稿を書いた。代わりに 000017 → 000018 の往復と、利用者の行が残ることは `migrate_m6701_test.go` が見る。
- 指示書 §2.1 は API の型の置き場を `web/src/types/` と書いており、そこへ置いた（`web/src/types/player-compare.ts`）。画面が無いので、まだ誰も import していない。

---

## 4. 変更統計（`NEW-FILE-OVERWRITE-GUARD`）

Phase C の取り込みと設計伝達レポートの後（`45281a1`）:

```
$ git diff --stat 0af9dfa
 cmd/tacpendium/routes.go                           |   3 +
 cmd/tacpendium/wiring.go                           |  50 ++-
 .../20261202-m67-01-design-exceptions.md           | 257 +++++++++++
 docs/progress/M67-01-completion-report.md          | 378 ++++++++++++++++
 docs/progress/m67-01-review.md                     | 134 ++++++
 docs/progress/progress-log.md                      |   6 +
 internal/api/middleware/user.go                    |   4 +-
 internal/api/playercompare/handler.go              | 149 ++++++
 internal/api/playercompare/handler_test.go         | 216 +++++++++
 internal/api/playercompare/routes.go               |  15 +
 internal/api/user/delete.go                        |  26 +-
 internal/api/user/m61_01_delete_handler_test.go    |   7 +-
 internal/api/user/routes.go                        |   5 +-
 internal/api/usersession/doc.go                    |   2 +-
 internal/infra/migration/migrate_m6701_test.go     | 342 ++++++++++++++
 internal/infra/migration/migrate_test.go           |   6 +
 internal/migrationpin/applied.sha256               |   2 +
 internal/model/input_limits.go                     |  16 +-
 internal/model/input_limits_sync_test.go           |   4 +
 internal/model/player_compare.go                   | 189 ++++++++
 internal/model/player_compare_sync_test.go         |  72 +++
 internal/model/user.go                             |  14 +-
 internal/repository/playercompare/repository.go    | 500 +++++++++++++++++++++
 .../repository/playercompare/repository_test.go    | 292 ++++++++++++
 internal/repository/user/doc.go                    |   5 +-
 internal/repository/user/repository.go             |   6 +-
 internal/service/playercompare/service.go          | 352 +++++++++++++++
 internal/service/playercompare/service_test.go     | 295 ++++++++++++
 internal/service/user/delete.go                    |  26 +-
 internal/service/user/doc.go                       |   4 +-
 internal/service/user/m61_01_delete_test.go        |  38 +-
 internal/service/user/m67_01_delete_test.go        | 163 +++++++
 internal/service/user/service.go                   |  17 +-
 migrations/000018_create_player_compare.down.sql   |  15 +
 migrations/000018_create_player_compare.up.sql     |  81 ++++
 scripts/check-code-doc-refs.sh                     |   6 +
 web/e2e/m61-01-user-delete.spec.ts                 |   9 +
 web/src/constants/input-limits.ts                  |  14 +-
 web/src/constants/player-compare.ts                |  15 +
 web/src/features/user/UserDeleteConfirmDialog.tsx  |  21 +-
 web/src/features/user/UserDeleteList.test.tsx      |   5 +
 web/src/features/user/UserDeleteList.tsx           |   3 +-
 .../features/user/UserManagement.rename.test.tsx   |   1 +
 web/src/features/user/UserManagement.tsx           |   5 +-
 web/src/features/user/types.ts                     |   4 +-
 web/src/locales/en.json                            |   1 +
 web/src/locales/ja.json                            |   1 +
 web/src/locales/ko.json                            |   1 +
 web/src/locales/zh-Hans.json                       |   1 +
 web/src/locales/zh-Hant.json                       |   1 +
 web/src/types/player-compare.ts                    | 109 +++++
 51 files changed, 3815 insertions(+), 73 deletions(-)
```

**新規のファイル 18 本（コード ・テスト ・マイグレ 15 ＋ 文書 3〔完了報告 ・レビュー報告 ・設計伝達レポート〕）は deletions が 0** であることを確かめた（`git diff --diff-filter=A --numstat 0af9dfa | awk '$2>0' | wc -l` → `0`）。`git diff 0af9dfa --numstat | awk '$2>0'` に出るのは既存のファイル 19 本だけである。既存のファイルの deletions は、書き換えた行（コメントの列挙 ・DTO の欄）と gofmt の桁揃えである。例として `wiring.go` ・`api/user/delete.go` ・`model/user.go` は、空白を無視すると（`git diff -w`）追加と 1 行の書き換えだけになる。

## 5. テスト

### 5.1 足したテスト

| ファイル | 見るもの |
|---|---|
| `internal/infra/migration/migrate_m6701_test.go` | `TestRun_M6701_PlayerCompareTables`＝v17（利用者 B ・タグを仕込む）→ v18 で既存の全表 ・全行が不変 ・5 表が空で在る ・索引 5 つ → 5 表に行を仕込んで v17 へ down → v17 の dump と全表 ・全行で一致 ・5 表と索引が消える ／ `TestM6701_Schema`＝5 表の列 ・NOT NULL ・PK ・FK（ON DELETE）を PRAGMA で固定 ／ `TestM6701_CheckConstraints`＝tier 4 値は入り、空 ・`Pro` ・`above2` は入らない。group_kind も同じ ／ `TestM6701_CascadeOnAppConnection`＝FK=ON の接続で利用者を消すと 5 表がすべて空 |
| `internal/model/player_compare_sync_test.go` | Tier ・グループの値と並びが TS（`web/src/constants/player-compare.ts`）と一致 ／ 並びの位置の関数 |
| `internal/repository/playercompare/repository_test.go` | 作る ・取るの往復と並び（Tier → position ・グループ → position ・評価の添字）・保存は生 ・丸ごと保存で子が残らない（ほかの記録の子は不変）・他の利用者は Get ・Replace ・Delete とも `ErrNotFound` で何も変わらない ・一覧の並び（同じ秒は id の降順）・`limit` ・`offset` ・`total`（ページ送りを見ない）・自キャラの絞り込み ・空の配列 ・`CountByUser` ・`DeleteByUserTx`（tx の中 ・ほかの利用者の子は残る） |
| `internal/service/playercompare/service_test.go` | `VAL-PC01`〜`06` の境目（2000 は通り 2001 は落ちる ・相手 20／21 ・軸 20／21 ・項目 50／51〔can ・cannot それぞれ〕・知らない tier ・groupKind ・無いキャラ ・id 0 ・空白だけの文 ・targetIndex の欠け ・範囲外 ・負 ・重複）と、落ちた本文は 1 件も作られないこと ／ 件数で落ちたら他を見ない ／ 空文字 → NULL ・空の評価は行を持たない ・GET の中身をそのまま PUT して同じ ／ 他の利用者は `ErrNotFound` |
| `internal/api/playercompare/handler_test.go` | httptest ＋ 実 DB。正常系（201 ・200 ・204 ・camelCase のキー ・空の `items` は `[]`）・**他の利用者の GET ・PUT ・DELETE は 404 で、存在しない記録と応答が本文まで一致** ・一覧に出ない ・持ち主の記録は不変 ・**5 経路とも利用者が決まらなければ 428** ・400（`invalid_id` ・`invalid_request` ・`validation_failed` の `issues[]` のコードと field） |
| `internal/service/user/m67_01_delete_test.go` | B を消すと B の記録と子 9 行がすべて消え、A の記録 9 行は残る ・孤児が残らない ・件数の口が記録の件数を数える（2 件 ・0 件）・記録の口が配線されていなければ件数の口も削除も誤りで、何も消えない |

### 5.2 直したテスト

| ファイル | 直したこと |
|---|---|
| `internal/service/user/m61_01_delete_test.go` | fixture に `PlayerCompareRepo` を渡し、B と A に記録（子つき）を 1 件ずつ仕込む ／ `snapshotOthers` に 5 表（他の利用者の分）を足した＝**既存の全テストが「他の利用者の記録が残る」も見るようになった** ／ `assertNothingDeleted` に「B の記録 9 行が残る」／ 件数の確かめに `PlayerCompareSessions == 1` ／ `TestDelete_RefusesLastUser` の依存に `PlayerCompareRepo` |
| `internal/api/user/m61_01_delete_handler_test.go` | `TestDeletionPreview_Shape` の期待値に `playerCompareSessions` を足した（キーが 1 つ増える意図した差分） |
| `internal/infra/migration/migrate_test.go` | `wantTables` に 5 表 |
| `internal/model/input_limits_sync_test.go` | 上限 4 つを突き合わせに足した |
| `web/src/features/user/UserDeleteList.test.tsx` | fixture に `playerCompareSessions: 3`、新しい行の文「プレイヤー比較の記録 3 件も消えます。」を一字一句で確かめる（**既存の文の期待値は変えていない**） |
| `web/src/features/user/UserManagement.rename.test.tsx` | fixture に `playerCompareSessions: 0`（型が要る） |
| `web/e2e/m61-01-user-delete.spec.ts` | 消す人として記録を 1 件作り、確認に「プレイヤー比較の記録 1 件も消えます。」が出ることを確かめる（既存の文の期待値は変えていない） |

- **常設の golden**：触っていない。段 (ii) の全数で 15 本とも緑（§7.3）＝差 0。

### 5.3 破壊確認（§4.5）

**(1) 他の利用者の記録は 404** を外す（repository の `WHERE id = ? AND user_id = ?` 4 か所を `AND (user_id = ? OR 1 = 1)` へ）→ ハンドラのテストが赤:

```
$ go test -count=1 ./internal/api/playercompare/
--- FAIL: TestOtherUsersSessionIs404 (0.01s)
    handler_test.go:157: GET(他の利用者) status = 200, want 404 (body={"id":1,"title":"比較 1",...
    handler_test.go:157: PUT(他の利用者) status = 200, want 404 (body={"id":1,"title":"乗っ取り",...
    handler_test.go:157: DELETE(他の利用者) status = 204, want 404 (body=)
    handler_test.go:173: 持ち主の記録が変わった: "" (sql: no rows in result set)
FAIL
EXIT=1
```

**(2) 利用者の削除の明示の削除**を外し（`DeleteByUserTx` の呼び出しと `counts()` の `CountByUser` を消す）、テストの中で `PRAGMA foreign_keys = OFF`（`SetMaxOpenConns(1)` で接続を 1 本に絞り、OFF になったことを `PRAGMA foreign_keys` で確かめてから）→ 利用者の削除 ・件数の口のテストが赤:

```
$ go test -count=1 ./internal/service/user/
--- FAIL: TestDeletionPreview_Counts (0.01s)
    m61_01_delete_test.go:485: preview = &{Tags:4 MyCombos:2 Presets:1 PlayerCompareSessions:0 Deletable:true Reason:<nil>}, want tags=4 myCombos=2 presets=1 playerCompareSessions=1 deletable
--- FAIL: TestDelete_RemovesTheUsersPlayerCompareSessions (0.05s)
    m67_01_delete_test.go:88: B の他プレイヤー比較の行が 9 行残っている
    m67_01_delete_test.go:91: B の記録が 1 件残っている
--- FAIL: TestDeletionPreview_CountsPlayerCompareSessions (0.01s)
    m67_01_delete_test.go:119: B の playerCompareSessions = 0, want 2
FAIL
EXIT=1
```

**(3) down を壊す**（`player_compare_axes` とその索引の DROP を消す）→ マイグレの契約テストと HEAD の往復テストが赤:

```
$ go test -count=1 ./internal/infra/migration/ -run 'M6701|HEAD_DownUp'
--- FAIL: TestRun_HEAD_DownUpRoundTrip (0.71s)
    migrate_head_test.go:77: down 全戻しの後も表が残っている: [player_compare_axes]
    migrate_head_test.go:81: re-up to HEAD: SQL logic error: table player_compare_axes already exists (1) in line 0: -- 000018_create_player_compare.up.sql
--- FAIL: TestRun_M6701_PlayerCompareTables (0.38s)
    migrate_m6701_test.go:140: down が v17 と一致しない(先頭 20 件): [残った player_compare_axes: 1|1|差し返し|0]
    migrate_m6701_test.go:144: down の後も player_compare_axes が残っている
    migrate_m6701_test.go:144: down の後も idx_player_compare_axes_session が残っている
FAIL
EXIT=1
```

3 つとも元のファイルを scratchpad へ写してから壊し、`cp` で戻した（`git checkout` は deny）。戻した直後:

```
$ git status --short
（出力なし）
$ (cd migrations && sha256sum -c ../internal/migrationpin/applied.sha256 | tail -2)
000018_create_player_compare.up.sql: OK
000018_create_player_compare.down.sql: OK
```

---

## 6. 開発者の手動確認（§7.1-4）

| # | 確認 | 結果 |
|---|---|---|
| (a) | 使い捨ての DB で利用者 A が記録を作り、B からは一覧に出ず開けない | **OK（開発者 ・2026-12-06）**。使い捨ての DB で A（id 1）が記録を 1 件作り、A の一覧は `total:1`、B（id 2）の一覧は `{"items":[],"count":0,"total":0}`、B から A の記録を取ると HTTP 404 ・`not_found`「プレイヤー比較の記録が見つかりません」。製造が先に API で確かめた逐語は下に残す |
| (b) | A を設定の画面から消すと確認ダイアログに件数が出て、消した後に A の記録が無い | **OK（開発者 ・2026-12-06）**。設定の画面の確認ダイアログで、既存の件数の文に続いて「プレイヤー比較の記録 1 件も消えます。」が出た。消した後、比較の 5 表はすべて 0 行。補助として E2E `m61-01-user-delete`（幅 1280 ・390）と製造の API での確認（下の逐語）もある |
| (c) | 古い版（000017）のバックアップをリストアすると起動で前進して新しい表が空で作られる（任意） | **OK（開発者 ・2026-12-06。任意の項目を実施）**。旧版で取った手動バックアップ（データ形式 v17）を現行版から戻し、再起動の後、DB は v18 ・dirty=0 で、比較の 5 表はすべて在り、どれも 0 行 |

(a) ・(b) の代わりの逐語（`TACPENDIUM_DB_PATH` ・`TACPENDIUM_CONFIG_PATH` を scratchpad に向け、`TACPENDIUM_PORT=47555` で起動。利用者 B を作り、A ・B それぞれのセッションの Cookie で叩いた。要求の本文 ・ヘッダは省略）:

```
--- A: POST
{"id":1,"title":"Aの比較","selfCharacterId":1,...,"targets":[{"id":1,"tier":"above","name":"相手","externalId":"123456789",...}],"axes":[...]}
HTTP 201
--- A: list
{"items":[{"id":1,"title":"Aの比較",...,"targetCount":1,...}],"count":1,"total":1}
HTTP 200
--- B: list
{"items":[],"count":0,"total":0}
HTTP 200
--- B: GET 1
{"error":{"code":"not_found","message":"プレイヤー比較の記録が見つかりません"}}
HTTP 404
--- B: PUT 1
{"error":{"code":"not_found","message":"プレイヤー比較の記録が見つかりません"}}
HTTP 404
--- B: DELETE 1
{"error":{"code":"not_found","message":"プレイヤー比較の記録が見つかりません"}}
HTTP 404
--- no cookie: list (2 users)
{"error":{"code":"current_user_required","message":"操作する利用者を選んでください"}}
HTTP 428
--- A: VAL
{"error":{"code":"validation_failed",...,"issues":[{"code":"VAL-PC01",...,"field":"targets[0].tier",...},{"code":"VAL-PC04",...,"field":"axes[0].name","message":"軸の名前は空にできません"}]}}}}
HTTP 400
--- preview A (as B)
{"tags":3,"myCombos":0,"presets":0,"playerCompareSessions":1,"deletable":true,"reason":null}
HTTP 200
--- B: DELETE /api/users/1
HTTP 204
users 1
player_compare_sessions 0
player_compare_targets 0
player_compare_items 0
player_compare_axes 0
player_compare_axis_values 0
```

### 6.1 開発者の手動確認の手順（2026-12-03 追補＝開発者の依頼）

上の表の (a) ・(b) を開発者が手元でたどるための手順。(c) は任意。

前提：
- devContainer の中でリポジトリの最上位で打つ。
- 使い捨ての DB と設定を `/tmp/m67-check/` に置くので、普段の DB には触れない。
- ポートは 47555 を使う。

#### 準備（(a)・(b) で共通）

```bash
git switch claude/practical-knuth-d9oigu && git pull --ff-only origin claude/practical-knuth-d9oigu
```

```bash
make build
```

```bash
mkdir -p /tmp/m67-check && TACPENDIUM_DB_PATH=/tmp/m67-check/m67.db TACPENDIUM_CONFIG_PATH=/tmp/m67-check/config.toml TACPENDIUM_PORT=47555 ./tacpendium
```

- ブラウザで `http://127.0.0.1:47555/` を開く。初回のウィザードが出たら進める。
- 起動したら、別の端末で次へ進む。

#### (a) 利用者 A の記録は、B からは一覧に出ず開けない

画面はまだ無いので、記録は API で作る。ここでは A＝id 1（既定の利用者）、B＝新しく作る利用者とする。

1. 利用者 B を作る。

```bash
curl -s -H 'Content-Type: application/json' -H 'Origin: http://127.0.0.1:47555' -X POST http://127.0.0.1:47555/api/users -d '{"name":"利用者B"}'
```

   - `"id":2` が返ることを確かめる。

2. A・B それぞれのセッションを作る。Cookie はファイルに取る。

```bash
curl -s -c /tmp/m67-check/a.jar -H 'Content-Type: application/json' -H 'Origin: http://127.0.0.1:47555' -X PUT http://127.0.0.1:47555/api/session/user -d '{"userId":1}'
```

```bash
curl -s -c /tmp/m67-check/b.jar -H 'Content-Type: application/json' -H 'Origin: http://127.0.0.1:47555' -X PUT http://127.0.0.1:47555/api/session/user -d '{"userId":2}'
```

3. A として記録を作る。HTTP 201 が返り、`"id":1` が入っていることを確かめる。

```bash
curl -s -w '\nHTTP %{http_code}\n' -b /tmp/m67-check/a.jar -H 'Content-Type: application/json' -H 'Origin: http://127.0.0.1:47555' -X POST http://127.0.0.1:47555/api/player-compare/sessions -d '{"title":"Aの比較","targets":[{"tier":"above","name":"相手","items":[{"groupKind":"can","text":"対空が速い"}]}],"axes":[]}'
```

4. A の一覧に出ることを確かめる（`"total":1`）。

```bash
curl -s -b /tmp/m67-check/a.jar http://127.0.0.1:47555/api/player-compare/sessions
```

5. B の一覧には出ず（`"total":0`）、開くと 404 であることを確かめる。

```bash
curl -s -b /tmp/m67-check/b.jar http://127.0.0.1:47555/api/player-compare/sessions
```

```bash
curl -s -w '\nHTTP %{http_code}\n' -b /tmp/m67-check/b.jar http://127.0.0.1:47555/api/player-compare/sessions/1
```

期待：B の一覧は `{"items":[],"count":0,"total":0}`、B から開くと `HTTP 404` と `not_found`「プレイヤー比較の記録が見つかりません」。

#### (b) A を設定の画面から消すと、件数が出て、A の記録が消える

1. ブラウザで、画面の利用者を **B** にする。
   - 自分自身は消せないため。
   - 利用者が 2 人になると、ブラウザを読み込み直したときに選ぶ画面が出る。そこで「利用者B」を選ぶ。
   - 既に A で入っているときは、ヘッダの利用者名、または設定の「ユーザー」欄の「使う人を選び直す」から B を選ぶ。
2. 設定（`/settings`）の「ユーザー」欄で、A（`default`）の行の［削除］を押す。
3. 確認ダイアログに、次の 2 行が出ることを確かめる。
   - 今までの件数の文：「タグ 3 件 ・マイコンボの登録 0 件 ・カスタムプリセット 0 件も消えます。…」
   - その下の新しい 1 行：「**プレイヤー比較の記録 1 件も消えます。**」
4. ［削除］を押して消す。
5. A の記録が無いことを確かめる。次のどちらかで見る。
   - DB の 5 表の行数が、どれも 0 であることを確かめる。

```bash
sqlite3 /tmp/m67-check/m67.db 'SELECT (SELECT count(*) FROM player_compare_sessions),(SELECT count(*) FROM player_compare_targets),(SELECT count(*) FROM player_compare_items),(SELECT count(*) FROM player_compare_axes),(SELECT count(*) FROM player_compare_axis_values);'
```

   - `sqlite3` が無ければ API で見る。B の一覧が空で、id 1 は 404 のまま（A の記録そのものが消えた）。消す前の件数の口は、`curl -s -b /tmp/m67-check/b.jar http://127.0.0.1:47555/api/users/1/deletion-preview` の `"playerCompareSessions":1` で見られる。

期待：`0|0|0|0|0`。

#### (c)（任意）古い版（000017）のバックアップを戻すと、新しい表が空で作られる

1. 着手基点の版を別の作業ツリーでビルドする。

```bash
git worktree add /tmp/m67-base 0af9dfa
```

```bash
cd /tmp/m67-base && make build && cd -
```

2. 古い版を、別の使い捨ての DB で起動する。

```bash
mkdir -p /tmp/m67-old && TACPENDIUM_DB_PATH=/tmp/m67-old/old.db TACPENDIUM_CONFIG_PATH=/tmp/m67-old/config.toml TACPENDIUM_PORT=47556 /tmp/m67-base/tacpendium
```

   - 設定のバックアップから手動で 1 つ取って止める。版 17 のスナップショットができる。
3. 新しい版を同じ DB で起動する。

```bash
TACPENDIUM_DB_PATH=/tmp/m67-old/old.db TACPENDIUM_CONFIG_PATH=/tmp/m67-old/config.toml TACPENDIUM_PORT=47556 ./tacpendium
```

4. 設定のバックアップから、版 17 のスナップショットを戻す。
5. 再起動の後、マイグレが前進して 5 表が空で在ることを確かめる。

```bash
sqlite3 /tmp/m67-old/old.db "SELECT name FROM sqlite_master WHERE name LIKE 'player_compare_%' AND type='table';"
```

   - 5 行が出ればよい。
6. 後片付け。

```bash
git worktree remove /tmp/m67-base
```

#### 後片付け（共通）

- サーバを Ctrl+C で止める。
- `rm -rf /tmp/m67-check /tmp/m67-old` で消す。

---

## 7. 自己テストの結果（段 (i) ・段 (ii)）

作業の種類と触った面（`rules-work-map.md` §1.1）＝マイグレ ／ repository ・model ／ service ／ API ／ 画面（確認ダイアログの 1 行 ・ロケール）。⇒ 段 (ii) は E2E の全数を含む。

### 7.1 基準値（着手基点 `0af9dfa`。編集を始める前に取った）

```
$ make test-go-debug > tmp/m67-01/base-go.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL|^FAIL" tmp/m67-01/base-go.txt
EXIT=0
0
$ make test-web > tmp/m67-01/base-web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  339 passed (339)
      Tests  4962 passed (4962)
$ make e2e > tmp/m67-01/base-e2e.txt 2>&1   （単独 ・バックグラウンド ・上限 2 時間）
  1 failed
    [chromium] › e2e/m56-05-inline-edit-compact.spec.ts:199:3 › M56-05 その場の編集＝最小の項目の形 › 幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる
  665 passed (13.6m)
EXIT=2
```

**★基準値の時点で E2E は 1 本赤い**（`m56-05-inline-edit-compact` の幅 1280。本サブの編集の前＝着手基点の状態）。本サブの差分はこの spec の面（一覧 ・マイコンボの表のその場の編集）に触れていない。

### 7.2 段 (i)

```
$ go test -count=1 ./internal/infra/migration/ -run 'M6701|AllTablesExist|HEAD_DownUp|HEAD_NoDangling|ForwardCompat|SHA256'
EXIT=0
ok  	github.com/plexiblinp/tacpendium/internal/infra/migration	5.809s
$ make test-go > tmp/m67-01/go-i2.txt 2>&1; echo "EXIT=$?"; grep -E "^(--- FAIL|FAIL)" tmp/m67-01/go-i2.txt
EXIT=0
$ make test-web-related F="src/features/user/UserDeleteList.test.tsx src/features/user/UserManagement.rename.test.tsx src/locales/locales.test.ts src/locales/referenced-keys.test.ts"
EXIT=0
 Test Files  4 passed (4)
      Tests  48 passed (48)
$ (cd web && pnpm lint); echo "EXIT=$?"
EXIT=0
$ (cd web && pnpm typecheck:e2e); echo "EXIT=$?"
EXIT=0
$ make e2e-only P=m61-01-user-delete > tmp/m67-01/e2e-m61.txt 2>&1; echo "EXIT=$?"
EXIT=0
  4 passed (29.3s)
$ bash scripts/e2e-specs-for-files.sh web/src/features/user/UserDeleteConfirmDialog.tsx web/src/features/user/types.ts
# 該当 0 本(監視する部品に触れていない)。画面から引くのは e2e-specs-for-route.sh
```

常設の検査（触った面）: `check-migration-license` ・`check-enum-sync`（ベースラインどおり）・`check-import-order` ・`check-browser-storage-keys` ・`check-code-doc-refs`（ALLOW 14 件）・`check-e2e-watch` がすべて EXIT=0。

### 7.3 段 (ii)（実装のコミット `91479bb` の上）

```
$ make test-go-debug > tmp/m67-01/ii-go.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" tmp/m67-01/ii-go.txt; grep -cE "^FAIL" tmp/m67-01/ii-go.txt
EXIT=0
0
0
$ make e2e > tmp/m67-01/ii-e2e.txt 2>&1; echo "EXIT=$?"   （単独 ・バックグラウンド ・上限 2 時間）
  1 failed
    [chromium] › e2e/m56-05-inline-edit-compact.spec.ts:199:3 › M56-05 その場の編集＝最小の項目の形 › 幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる
  665 passed (13.3m)
EXIT=2
$ grep -c flaky tmp/m67-01/ii-e2e.txt
0
$ make test-web > tmp/m67-01/ii-web.txt 2>&1; echo "EXIT=$?"   （E2E の全数が終わってから単独で）
EXIT=0
 Test Files  339 passed (339)
      Tests  4962 passed (4962)
```

- **E2E の赤 1 本は基準値（§7.1）と同じ spec ・同じテスト**（`m56-05-inline-edit-compact.spec.ts:199` の幅 1280）。着手基点で既に赤く、本サブの差分はこの面に触れていない ⇒ 本サブ由来の赤は 0。`m61-01-user-delete`（4 本）は全数でも緑。
- Vitest の件数が基準値と同じ 4962 なのは、足した確かめが既存のテストの中の `expect` だからである（新しい `it` は足していない）。
- 常設の golden（`SUPP-001` §5.5.10 の表）は上の Go ・Vitest の全数の中で緑＝差 0（期待値の更新はしていない）。

---

## 8. ■ 併せて更新が要るもの

| 項目 | 状態 |
|---|---|
| 消費したマイグレ連番 | **`000018` を消費した**（`ls migrations/` の末尾＝`000018_create_player_compare.{up,down}.sql`）。ボード §2.2 の「次に払い出す番号」は `000019` へ進める必要がある（ボードは設計卓が持つ＝設計伝達レポート §6） |
| CHANGE 番号 | 起票していない（設計卓が受理の手番で起票する＝指示書の CHANGE 欄）。たたき台は設計伝達レポート §6（`DES-003` ・`DES-002` §4.2 ・§8 ・`DES-006` ・`DES-005` §5.16 ・`SUPP-001`） |
| 版を上げた文書の参照元 | なし（版を上げた文書は無い） |
| `check-code-doc-refs.sh` の ALLOW | `VAL-PC01`〜`06` の 6 行を足した。`DES-006` へ足した手番で消す（設計伝達レポート §4-3） |
| `progress-log.md` | 索引行を追記済み（`check-progress-log-index.sh` EXIT=0＝§9.3） |
| `docs-map.md` ・`code-facts.md` | 再生成していない（指示書 §7.4・`D-979`）。`check-derived-docs.sh` は陳腐化疑いを出す（情報提供） |
| `followup-backlog.md` | 編集していない（`D-838`）。更新 1 件（`forward-compat-table-coverage-guard`）・新規候補 1 件（`debug-users-comment-stale-since-m61-01`）の原稿は設計伝達レポート §4-1 ・§4-2 |

---

## 9. レビューと取り込み

- レビュー＝`tacpendium-reviewer`（fresh subagent。fork ではない）で 1 回。報告書＝[m67-01-review.md](m67-01-review.md)（呼び手が保存）。起動の前後で作業ツリーの指紋が一致（`ff647877…`）＝レビューは作業ツリーを変えていない。
- 集計＝**高 1 ／ 中 3 ／ 低 3 ＝ 全 7 件・採用 6 ／ 不採用 1（低-2）・「高」の不採用 0 件・再レビュー往復 0 回（上限 2）**。

| ID | 指摘（要約） | 採否 | 理由 ・取り込み |
|---|---|---|---|
| 高-1 | 利用者の削除で「消えるもの」を列挙するコメント ・godoc 5 か所が M61-01 のまま（DTO の応答の形の godoc を含む） | 採用 | 5 か所を直した。**同型を `grep`（`タグ・プリセット` ・`タグ ・プリセット` ・`tags / presets` ・`tags, myCombos, presets`）で Go と TS の両方を掃き、本サブの変更が失効させた列挙をさらに 5 ファイル 6 か所直した**（合わせて 11 か所）（`internal/repository/user/doc.go` ・`internal/api/middleware/user.go` の 2 行 ・`internal/api/usersession/doc.go` ・`internal/service/user/doc.go` ・`web/src/features/user/types.ts`）。`internal/api/debug/users.go:19`（「本番には利用者の削除が無い」）は M61-01 の時点から失効していた既存の行で、本サブの差分ではないため直さず、設計伝達レポート §4-2 に原稿を書いた |
| 中-1 | 完了報告 ・progress-log が、まだ無い設計伝達レポートを「書いた」と過去形で参照 | 採用 | 設計伝達レポート `docs/handover/design-reports/20261202-m67-01-design-exceptions.md` を作った（`45281a1`）。過去形で書いた 2 か所（§3.4-2 の注記 ＝レポート §2-1 ／ §3.5 の原稿＝レポート §4-1）が実在することを確かめた。`forward-compat-table-coverage-guard` の原稿はレポート §4-1 にある |
| 中-2 | `VAL-PC05` で値域の外のグループの issue の順が map の走査順で揺れる | 採用 | `otherGroups` を辞書順に並べた。テスト `TestValidation_CountIssueOrderIsDeterministic`（値域の外の 3 グループ × 51 件を 20 回送って順が同じ） |
| 中-3 | `SUPP-001` §5.5.2「前進の検査の表の一覧へ足す」を満たしていない（質問を兼ねる） | 採用（原稿） | 今の検査の形では満たせない（始端 v9 に 5 表が無い）。設計伝達レポート §2-2 に「契約に反する判断」として挙げ、§4-1 に「本サブは閉じなかった ・送り先の候補」の原稿を書いた。閉じ方は設計卓の裁定 |
| 低-1 | 依存が無いときの誤りがスナップショットの後で起きる | 採用 | `Delete` でスナップショットの前に `playerCompare` の nil を確かめるようにした（`notationSvc` と揃えた）。`TestDelete_FailsClosedWithoutPlayerCompareRepo` に「スナップショットを 0 回」を足した |
| 低-2 | en のロケールが単複を区別しない | **不採用** | 複数形キー（`_one` 等）は `web/src/locales/locales.test.ts` が禁じている。既存の `user.delete.counts` も単複を分けていない形であり、それに揃えた |
| 低-3 | Stop フックの結果ファイルを完了報告に貼っていない | 採用 | §9.2 に、最後の検査の結果と HEAD を貼る |

### 9.1 取り込み後の段 (ii)（`45281a1` の上）

取り込みで `internal/service`（`playercompare` ・`user`）の振る舞いと、Go ・TS のコメントを変えたため、段 (ii) を回し直した。

```
$ make test-go-debug > tmp/m67-01/c-go.txt 2>&1; echo "EXIT=$?"; grep -cE "^--- FAIL" tmp/m67-01/c-go.txt; grep -cE "^FAIL" tmp/m67-01/c-go.txt
EXIT=0
0
0
$ make e2e > tmp/m67-01/c-e2e.txt 2>&1; echo "EXIT=$?"   （単独 ・バックグラウンド）
  1 failed
    [chromium] › e2e/m56-05-inline-edit-compact.spec.ts:199:3 › M56-05 その場の編集＝最小の項目の形 › 幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる
  665 passed (12.8m)
EXIT=2
$ grep -c flaky tmp/m67-01/c-e2e.txt
0
$ make test-web > tmp/m67-01/c-web.txt 2>&1; echo "EXIT=$?"   （E2E の全数が終わってから単独で）
EXIT=0
 Test Files  339 passed (339)
      Tests  4962 passed (4962)
```

- E2E の赤 1 本は基準値 ・§7.3 と同じ（着手前から赤い `m56-05`）。本サブ由来の赤は 0。

### 9.2 常設の検査 ・Stop フックの結果（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書き終えた後）

```
# 各 bash scripts/check-<名前>.sh > out 2>&1; echo EXIT=$?(リリース系 5 本を除く全数 23 本。1 本目は check-artifact-integrity.sh。
# 結果は出力の最後の空でない行を 110 バイトで切ったもの＝末尾の欠けはその切り方による)。最後の行は本手番で新規に作った報告 2 本をファイル引数で渡したもの。
check-artifact-integrity EXIT=0  結果: 違反なし
check-actions-sha-pin EXIT=0  結果: 違反なし
check-browser-storage-keys EXIT=0  結果: 違反なし
check-change-number-sync EXIT=0  結果: 一致
check-code-doc-refs EXIT=0  結果: OK  どの種類もベースラインから増えていない(ALLOW 表 14 件。--list-allow で一
check-completion-report-md-emphasis EXIT=0  結果: 違反なし
check-derived-docs EXIT=0  *以上。本レポートは stdout 出力のみで、リポジトリ内のファイルは変更していな
check-dist-readme EXIT=0    ✅ アーカイブ名: tacpendium-linux-amd64.tar.gz
check-doc-inventory EXIT=0  結果: 型に無いファイルなし
check-doc-refs EXIT=0  結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
check-e2e-watch EXIT=0  結果: 違反なし
check-enum-sync EXIT=0  結果: ベースラインどおり(増加なし)
check-followup-backlog EXIT=0  情報提供型: 未解決件数や判定不能件数では失敗させません。
check-go-test-count1 EXIT=0  結果: 違反なし
check-import-order EXIT=0  結果: 違反なし
check-instruction-format EXIT=0  結果: 違反なし
check-md-emphasis EXIT=0  結果: 違反なし
check-migration-license EXIT=0  結果: 違反なし
check-playbook-index EXIT=0  結果: 違反なし
check-progress-log-index EXIT=0  結果: 違反なし
check-stop-discipline EXIT=0  結果: 違反なし
check-third-party-attribution EXIT=0  結果: 違反なし
check-ui-japanese-literals EXIT=0  結果: 違反なし
md-emphasis(files) EXIT=0
```

- `check-derived-docs` は `code-facts.md` ・`docs-map.md` ほかに陳腐化疑いを出す（情報提供型 ・EXIT=0）。再生成は指示書 §7.4 のとおり設計卓の手番。
- Stop フックの結果ファイル（`tmp/stop-checks-result.md`）の直近＝「HEAD `ee5696e` ／ 作業ツリー clean ／ 結果 緑（検査 16 本。未実行なし）」。本節 ・§8 ・§9.1 ・progress-log の更新はその後のコミットである（下の §9.4 で、報告を入力に取る検査を回し直した）。

### 9.3 progress-log の索引行

`docs/progress/progress-log.md` の末尾へ `### M67-01: …（2026-12-02）` を追記した（結果 ・報告 ・横断課題の 3 行）。`check-progress-log-index.sh` EXIT=0（上）。

### 9.4 本節を貼った後の再実行（完了報告を入力に取る検査）

§9.2 ・§9.3 を貼った後に回した:

```
check-progress-log-index EXIT=0  結果: 違反なし
check-completion-report-md-emphasis EXIT=0  結果: 違反なし
check-doc-inventory EXIT=0  結果: 型に無いファイルなし
check-stop-discipline EXIT=0  結果: 違反なし
check-md-emphasis EXIT=0  結果: 違反なし
md-emphasis(files: M67-01-completion-report.md m67-01-review.md) EXIT=0
```
