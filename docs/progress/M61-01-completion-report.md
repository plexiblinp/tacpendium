# M61-01 完了報告: 設定の画面から利用者を完全に削除する

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M61-01-user-delete-from-settings.md` v1.0.0 |
| ブランチ | `claude/practical-johnson-prann3`（セッション開始時から claude/ ブランチ。switch はしていない） |
| 着手基点 | `5a42e1cb46a9869cf17fe6c4cd0ec9de82e34016` |
| 製造 CLI | `/ipf M61-01`（`implement_plan_full`） |
| 作成日 | 2026-11-28 |

---

## 1. Plan の承認（§9.4）の引用

Plan は 2026-11-28 に開発者が承認した。§9.4 の 4 点への回答（逐語。問いは日本語で出し直したもの）:

| # | 問い | 開発者の回答 |
|---|---|---|
| §9.4-1 ・-4 | 件数の口は別の経路 `GET /api/users/:id/deletion-preview` ／ 既定の利用者（id 1）は特別に扱わない（debug の経路の id 1 の拒否は今のまま） | 「**どちらも推しどおり（推奨）**」 |
| §9.4-2 | 利用者を消す直前にスナップショット（バックアップ）を取るか | 「**取る（推奨）**」（消す直前に既存の手動バックアップの Create を呼ぶ。失敗したら消さない。「変わっていないので取らなかった」は成功扱い。バックアップの組み立てを前へ移す） |
| §9.4-3 | ［削除］の置き場（「利用者」欄には利用者ごとの行が無かった） | 「**一覧を足す（推奨）**」（全利用者の一覧を足し、各行に［削除］。消せない人は押せなくし、理由を横に 1 行〔スマホは下〕。確認は既存の AlertDialog〔プリセットの削除の確認と同じ形〕で、名前の打ち込みは求めない） |

撤退条件（§9.3）は 2 つとも当たらなかった（§2 の 1 ・2）。

---

## 2. §3.3 着手前の確認（結果）

| # | 確認 | 結果 |
|---|---|---|
| 1 | 利用者を参照するものの全数（`E-954`） | 数え直した（下のコマンド）。`REFERENCES users` は 2 行（`presets.user_id` ・`tags.user_id`、どちらも `ON DELETE CASCADE`）。子は `preset_aliases.preset_id` ・`combo_tags.tag_id`（どちらも CASCADE）。後のマイグレに増えたものは無い。`user_id` を持つ Go の非テストのファイルは 8 本で、うち combo ・datadir は `tags.user_id` をたどるだけ（combos に利用者の列は無い）。全接続が `foreign_keys(1)`（`internal/infra/db/db.go:41`）。⇒ **撤退条件 2 に当たらない** |
| 2 | 既存の削除の部品が 1 つの tx から呼べるか | プリセットの削除の部品（`notation.Service.DeletePresetCache(ctx, tx, id)` ・`presetrepo.DeleteAliasesByPresetTx` ・`DeletePresetTx`）は tx を受ける＝そのまま使った。タグの削除（`tagsvc.DeleteTag` ・`tagrepo.Delete`）は `*sql.DB` だけで tx を受けない ⇒ **既存のメソッドには触れず**、tx を受ける新しいリポジトリのメソッド（`DeleteByUserTx`）を足した。プリセットの削除 ・タグの削除の API の振る舞いは変わらない。⇒ **撤退条件 1 に当たらない** |
| 3 | 今選んでいる利用者の取り方 | ハンドラで `mw.RequireUserID(c)`（`usersession.Resolve` の結果）を取り、サービスへ `actorID` として渡して消す id と比べる。2 人以上でセッションが無ければ既存どおり 428 `current_user_required` |
| 4 | 既定のプリセットの見方 | `configService.DefaultPresetID`（`func() int64`。プリセットのサービスと同じ注入の形） |
| 5 | スナップショットの作り | 要求の中から取る口は無かった（取るのは `POST /api/backups` だけ）。`backup.Service.Create`（手動。DB が前回から変わっていなければ取らない＝`Created=false`）が使えるが、組み立てが `registerBackupAndDebugRoutes` の中にあった ⇒ `newBackupService` へ切り出し、`wireServices` の前に 1 つだけ作って、`/api/backups` の経路と利用者のサービスが同じ値を共有する形にした（同時に 2 つ取らない mutex を共有するため 2 つ作らない） |
| 6 | 消した後の他の端末 | `Resolve` は居なくなった利用者を指すセッションを次の要求で捨て、残りが 1 人ならその人 ／ 2 人以上なら 428 になる。`usersession` は変えていない |
| 7 | 既存のテストの前提 | (a) `web/src/features/user/UserManagement.rename.test.tsx` の「削除の導線を作っていない」→ 仕様の変更として書き換えた（§5.2）。(b) `web/e2e/m22-08-auth-finishing.spec.ts` は `/api/users` を stub している ⇒ 段 (i) で回して緑。(c) `web/e2e/m48-05-user-session.spec.ts`（debug の削除を使う）は変えず、段 (i) で緑。(d) 常設の golden（`SUPP-001` §5.5.9「常設の golden（出力全体を凍結するテスト）」）に設定の画面を凍結したものは無い ⇒ §2.3 の例外は使っていない |
| 8 | 段 (ii) の基準値 | 編集を始める前に、着手基点で Go ・Vitest ・E2E を取った（§7）。E2E は単独で回した。★常設の検査の基準値は取っていない（取り忘れ。§7 の注記） |

数えたコマンド（§2-1）:

```bash
$ grep -n 'REFERENCES users' migrations/*.up.sql
migrations/000001_init_schema.up.sql:84:    user_id           INTEGER REFERENCES users(id) ON DELETE CASCADE,  -- NULL は組み込み
migrations/000001_init_schema.up.sql:93:    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
$ grep -rn 'REFERENCES presets\|REFERENCES tags' migrations/*.up.sql
migrations/000001_init_schema.up.sql:102:    preset_id    INTEGER NOT NULL REFERENCES presets(id) ON DELETE CASCADE,
migrations/000001_init_schema.up.sql:202:    tag_id   INTEGER NOT NULL REFERENCES tags(id)   ON DELETE CASCADE,
$ grep -rln 'user_id' internal --include=*.go | grep -v _test
internal/model/preset.go
internal/model/tag.go
internal/repository/preset/queries.go
internal/repository/combo/repository.go
internal/repository/tag/repository.go
internal/service/user/service.go
internal/service/combo/service.go
internal/infra/datadir/game_update_notice.go
```

（上の `grep` は着手時のもの。本サブで `user_id` を持つファイルは増えていない。足したのは既存のファイルへのメソッドだけである）

---

## 3. 作ったもの（as-built）

### 3.1 経路 2 本（§4.1 ・§4.2）

| 経路 | 応答 |
|---|---|
| `GET /api/users/:id/deletion-preview` | 200 `{ "tags": n, "myCombos": n, "presets": n, "deletable": bool, "reason": "self" \| "last_user" \| "default_preset" \| null }`（`reason` は消せるとき `null`。キーは常に在る）／ 400 `invalid_id` ／ 404 `user_not_found` ／ 428 `current_user_required` ／ 500 `internal_error` |
| `DELETE /api/users/:id` | 204（本体無し）／ 400 `invalid_id` ／ 404 `user_not_found` ／ 428 `current_user_required` ／ 409 `user_delete_self` ・`user_delete_last_user` ・`user_delete_default_preset` ／ 409 `restore_in_progress`（リストアの再起動待ち）／ 500 `backup_failed`（消す前のスナップショットを取れなかった。消していない）／ 500 `internal_error` |

- 件数の数え方: `tags`＝その人のタグの行数（マイコンボのステータスの 3 件を含む）。`myCombos`＝その人のタグが 1 つ以上貼られたコンボの数（`COUNT(DISTINCT combo_id)`。**ゴミ箱のコンボも数える**＝消すとその登録も消えるため。コンボ本体は消えない）。`presets`＝その人のカスタムプリセットの数（`is_builtin = 0`）。
- 誤りのコードは `internal/model/api_error.go` に定数（`ErrorCodeUserDelete*`）として置き、`web/src/constants/api-error.ts` と同期した。理由の値は `internal/model/user.go` の `UserDeleteBlock*` と `web/src/constants/user-delete.ts`。

### 3.2 消す順とトランザクション（§4.2）

`internal/service/user/delete.go` の `Delete`:

1. 居るかを確かめ、拒む条件を見る（tx の外。早く拒む。拒んだらスナップショットも取らない）
2. スナップショットを取る（`Deps.Snapshot`＝`backup.Service.Create`。失敗したら `ErrSnapshotFailed` で消さない）
3. `BeginTx` → **tx の中で拒む条件をもう一度見る**（利用者の人数は tx の中で数える）→ 件数を数える（ログ用）
4. その人のカスタムプリセットごとに `DeletePresetCache`（`combos` ・`setups` の `recipe_cache` のキーを落とす）→ `DeleteAliasesByPresetTx` → `DeletePresetTx`
5. `tagrepo.DeleteByUserTx`（`combo_tags` → `tags` の順に明示的に消す）
6. `userrepo.DeleteTx` → `Commit`
7. ログ 1 行: `slog.InfoContext(ctx, "user deleted", user_id, name, tags, my_combos, presets)`

CASCADE は二重の保険であり、子は明示的に消す（コンボの完全削除 ・プリセットの削除と同じ型）。

### 3.3 拒む 3 条件（§4.3）

`blockReason`（件数の口と削除で同じ関数）。判定の順は **最後の 1 人 → 自分自身 → 既定のプリセット**（返す理由は 1 つ）。

- ★Plan では「自分自身 → 最後の 1 人」の順を書いていたが、実装中に入れ替えた。利用者が 1 人のとき、`Resolve` は必ずその人を返す（`FR502`）ので、自分自身を先に見ると「ほかの人を選んでから削除してください」と、選びようの無い案内が出るためである。E2E の「最後の 1 人」を書いていて気づいた。テスト（`TestDelete_RefusesLastUser` の末尾）で固定した。
- 既定のプリセット: `DefaultPresetID()` がその人のカスタムプリセットの id のどれかと等しいとき。ほかの人のカスタムが既定でも、その人は消せる（テストあり）。

### 3.4 画面（§4.4）

- 設定の「利用者」欄（`UserManagement`）に「使う人の一覧」（`UserDeleteList`）を足した。各行＝名前 ・［削除］・理由。
- 行ごとに件数の口を読み、`deletable` でなければ［削除］を押せなくし、理由を 1 行出す（`flex-col sm:flex-row`＝スマホは下、PC は横）。確かめている間は押せず「削除できるか確かめています...」。取れなかったときは「削除できるか確かめられませんでした。」。
- 確認のダイアログ（`UserDeleteConfirmDialog`。`PresetDeleteConfirmDialog` と同じ AlertDialog の形）:「使う人を削除」／「「〈名前〉」 を削除します。」／「タグ N 件 ・マイコンボの登録 N 件 ・カスタムプリセット N 件も消えます。コンボとセットプレイは残ります。」／「消す前に自動でバックアップを取ります。元に戻せません。」／［キャンセル］［削除］。名前の打ち込みは求めない。
- 消したら toast「削除しました。」、一覧を取り直す。失敗は toast「削除できませんでした。〈サーバーの理由〉」（`apiErrorReason`）。
- 画面の語は既存の ja の語（「使う人」「いま使っている人」）に合わせた（推測で決めたこと。§3.6）。

### 3.5 変えていないもの

`migrations/` ／ `docs/design/` ／ `followup-backlog.md` ／ `go.mod` ・`web/package.json` ／ debug の `DELETE /api/debug/users/:id` ／ `usersession` ／ 利用者の作成 ・改名 ・選ぶ画面 ／ プリセットの削除 ・タグの削除の API ／ ブラウザストレージ。

★`wireServices` に引数（`backupService`）を 1 つ足した。`runOnce` の中の `openChangeWatcher` の呼び出しを、`wireServices` の前へ動かした（`sqlDB` の defer より後に登録する順は保った）。`/api/backups` の振る舞いは変えていない（組み立ての中身は移設）。

### 3.6 推測で決めたこと（§9.2）

- 誤りのコードの綴り（`user_delete_self` ・`user_delete_last_user` ・`user_delete_default_preset`）。既存の `user_*` の系列に合わせた。拒む 3 つは 409。
- 理由の値（`self` ・`last_user` ・`default_preset`）。
- 画面の語は「利用者」ではなく既存の ja の画面の語「使う人」に合わせた（指示書の文例は「利用者」）。
- `myCombos` はゴミ箱のコンボも数える（実際に消える登録の数を見せるため）。
- 消す前のスナップショットは手動の世代として取る（`backup.Service.Create` そのまま）。手動の世代の数を押し出しうる（同じ中身なら取らない）。

### 3.7 撮影で見つけて直したこと

撮影（`00`〜`02`）で、確認の［削除］を押した後、閉じる動きの間に本文が「削除できるか確かめています...」へ戻るのを見つけた。原因は 2 つ: (1) 閉じるときに相手を消していた ／ (2) 消した直後に、本部品だけが親から受けた古い一覧で描き直され、消えた人の行が件数を取りに行っていた（404）。⇒ 開いているかと相手を分けて持ち、件数は開いている間 ・消す前だけ取り、ダイアログは同じ人の最後の件数を出し続ける。一覧は部品の中で `useUsers` から読む。消した人は手元の一覧から先に外し、その人の件数のキャッシュを捨ててから一覧を取り直す。Vitest に 2 本足した（「消えた人の件数を取りに行かない」「閉じる動きの間も名前と件数を出し続ける」。前者は直す前に赤であることを見た）。

---

## 4. 変更統計（`NEW-FILE-OVERWRITE-GUARD`）

取り込み ・文書の追記の後（`7968556`）。本報告そのものは除いた:

```
$ git diff --stat 5a42e1c -- . ':!docs/progress/M61-01-completion-report.md'
 cmd/tacpendium/main.go                             |  15 +-
 cmd/tacpendium/routes.go                           |  25 +-
 cmd/tacpendium/wiring.go                           |  29 +-
 cmd/tacpendium/wiring_test.go                      |   8 +-
 .../20261128-m61-01-design-exceptions.md           | 159 +++++++
 docs/progress/M61-01-shots/00-list-1280.png        | Bin 0 -> 81813 bytes
 docs/progress/M61-01-shots/00-list-390.png         | Bin 0 -> 57064 bytes
 docs/progress/M61-01-shots/01-confirm-1280.png     | Bin 0 -> 90429 bytes
 docs/progress/M61-01-shots/01-confirm-390.png      | Bin 0 -> 49769 bytes
 .../progress/M61-01-shots/02-after-delete-1280.png | Bin 0 -> 78673 bytes
 docs/progress/M61-01-shots/02-after-delete-390.png | Bin 0 -> 51712 bytes
 docs/progress/m61-01-review.md                     | 104 +++++
 docs/progress/progress-log.md                      |   6 +
 internal/api/user/delete.go                        | 110 +++++
 internal/api/user/doc.go                           |   3 +-
 internal/api/user/m61_01_delete_handler_test.go    | 147 +++++++
 internal/api/user/routes.go                        |   9 +-
 internal/model/api_error.go                        |  12 +
 internal/model/user.go                             |  24 +
 internal/repository/preset/repository.go           |  22 +
 internal/repository/tag/repository.go              |  55 +++
 internal/repository/user/doc.go                    |   6 +-
 internal/repository/user/repository.go             |  41 +-
 internal/service/user/delete.go                    | 208 +++++++++
 internal/service/user/m61_01_delete_test.go        | 486 +++++++++++++++++++++
 internal/service/user/service.go                   |  53 ++-
 internal/service/user/service_test.go              |   2 +-
 web/e2e/m61-01-user-delete.spec.ts                 | 188 ++++++++
 web/src/constants/api-error.ts                     |  12 +
 web/src/constants/user-delete.ts                   |  14 +
 web/src/features/config/useUpdateConfig.test.ts    |  29 +-
 web/src/features/config/useUpdateConfig.ts         |   8 +
 web/src/features/user/UserDeleteConfirmDialog.tsx  |  96 ++++
 web/src/features/user/UserDeleteList.test.tsx      | 183 ++++++++
 web/src/features/user/UserDeleteList.tsx           | 147 +++++++
 .../features/user/UserManagement.rename.test.tsx   |  25 +-
 web/src/features/user/UserManagement.tsx           |   8 +-
 web/src/features/user/types.ts                     |  15 +
 web/src/features/user/useUsers.ts                  |  38 ++
 web/src/features/user/userApi.ts                   |  10 +-
 web/src/lib/query-keys.invalidation.test.ts        |   9 +-
 web/src/lib/query-keys.ts                          |   5 +
 web/src/locales/en.json                            |  19 +
 web/src/locales/ja.json                            |  19 +
 web/src/locales/ko.json                            |  19 +
 web/src/locales/zh-Hans.json                       |  19 +
 web/src/locales/zh-Hant.json                       |  19 +
 47 files changed, 2361 insertions(+), 45 deletions(-)
```

**新しく作ったファイルはすべて `+` だけ**（`delete.go` ×2 ・`m61_01_*_test.go` ×2 ・`user-delete.ts` ・`UserDeleteList(.test).tsx` ・`UserDeleteConfirmDialog.tsx` ・`m61-01-user-delete.spec.ts`）。作る前に `ls` で同名が無いことを確かめた。

---

## 5. テスト

### 5.1 足したテスト

| 層 | ファイル | 見ること |
|---|---|---|
| Go サービス | `internal/service/user/m61_01_delete_test.go`（11 本。`TestDelete_RechecksInsideTransaction` は Phase C で足した） | 消える範囲（タグ ・`combo_tags` ・プリセット ・エイリアス ・利用者）／ **ほかの利用者のタグ ・プリセット ・登録、コンボ ・セットプレイ（`version` ・`updated_at` ・`deleted_at` を含む）が 1 件も変わらない**（消す前後の写しを比べる）／ `recipe_cache` に消した人のプリセットのキーが残らず、ほかのキーは残る（combos ・setups）／ 途中（タグを消す段）で失敗したら何も消えない ／ 拒む 3 条件を別々に ／ 1 人のときは自分でも「最後の 1 人」／ 削除の時点でもう一度判定する ／ スナップショットの失敗で消さない ／ 件数（タグ 4 ・登録 2〔同じコンボに 2 つ貼っても 1 件 ・ゴミ箱を含む〕・プリセット 1）／ 404 |
| Go ハンドラ | `internal/api/user/m61_01_delete_handler_test.go`（2 本 ・11 場面） | 204 ・404 ・400 ×2 ・428 ・409 ×3 ・409 `restore_in_progress` ・500 `backup_failed` ・500 ／ 自分自身の判定にセッションの利用者を渡す ／ 件数の口の形（`reason` が null のときもキーが在る）・404 ・428 |
| Vitest | `web/src/features/user/UserDeleteList.test.tsx`（8 本。理由 3 つは it.each） | 確認の件数 ・消した後の取り直し（2 人 → 1 人で残った人の理由が「最後の 1 人」へ）・消えた人の件数を取りに行かない ・閉じる動きの間の表示 ・やめる ・理由 3 つ ・取得中（`E-953`）・サーバーが拒んだときの知らせ |
| E2E | `web/e2e/m61-01-user-delete.spec.ts`（4 本） | 幅 1280 ・390 で、2 人のうち片方を設定から消す（確認に件数、登録は消え、コンボは一覧に残り論理削除もされない、自分自身は押せない、消した後は最後の 1 人）／ 既定のプリセットがその人のカスタムなら押せず、サーバーも 409 ／ 最後の 1 人は押せず、サーバーも 409。作った id は保存の応答から取る（`E-991`）。撮影は `M61_01_SHOTS=1` のときだけ（`E-967`） |
| 配線 | `cmd/tacpendium/wiring_test.go` | `wireServices` に `backupService` を渡す形へ。nil の依存の警告 0 件の検査が、利用者のサービスの新しい 4 つの依存（`presetRepo` ・`notationSvc` ・`defaultPresetID` ・`snapshot`）も見る |
| queryKey | `web/src/lib/query-keys.invalidation.test.ts` | `userDeletionPreview` を表に足し、`users()` の無効化で一緒に当たることを固定 |
| 設定の保存 | `web/src/features/config/useUpdateConfig.test.ts`（2 本。Phase C） | 既定のプリセットを含む更新で件数の口を無効化する ／ 含まない更新ではしない |

### 5.2 直したテスト（仕様の変更として期待値を直した＝§3.3-7）

- `UserManagement.rename.test.tsx`「削除の導線を作っていない」→「利用者の一覧に［削除］が出て、最後の 1 人は押せない」。モックの `userApi` に `deletionPreview` ・`remove` を足した（改名の主張には関わらない）。
- `internal/service/user/service_test.go` の `newSvc` を新しい `New(Deps)` の形へ（振る舞いは同じ）。

### 5.3 破壊確認（§4.5）

`tmp/m61/destroy.py` で、1 か所ずつ書き換えて対応するテストだけを回し、元へ戻した（戻した後にファイルのハッシュが一致することをスクリプトが確かめる）。出力（`INFO` のマイグレのログ行を除く）:

```
=== (1) トランザクションを外す(失敗しても途中まで書いたものを確定する)  →  TestDelete_FailureMidwayDeletesNothing
$ go test -count=1 -run '^TestDelete_FailureMidwayDeletesNothing$' ./internal/service/user/   (EXIT=1)
--- FAIL: TestDelete_FailureMidwayDeletesNothing (0.32s)
    m61_01_delete_test.go:314: B のプリセットが消えている
    m61_01_delete_test.go:314: B のプリセットのエイリアスが消えている
    m61_01_delete_test.go:314: 拒んだ / 失敗したのに B のプリセットのキーが落ちている
FAIL

=== (2) キャッシュのキーを落とす処理を外す  →  TestDelete_DropsRecipeCacheKeysOfTheUsersPresets
$ go test -count=1 -run '^TestDelete_DropsRecipeCacheKeysOfTheUsersPresets$' ./internal/service/user/   (EXIT=1)
--- FAIL: TestDelete_DropsRecipeCacheKeysOfTheUsersPresets (0.27s)
    m61_01_delete_test.go:292: combos 1: 消した人のプリセットのキーが残っている: map[1:builtin 6:b 7:a]
    m61_01_delete_test.go:292: setups 1: 消した人のプリセットのキーが残っている: map[1:builtin 6:b 7:a]
FAIL

=== (3a) 最後の 1 人の判定を外す  →  TestDelete_RefusesLastUser
$ go test -count=1 -run '^TestDelete_RefusesLastUser$' ./internal/service/user/   (EXIT=1)
--- FAIL: TestDelete_RefusesLastUser (0.25s)
    m61_01_delete_test.go:348: err = <nil>, want ErrDeleteLastUser
FAIL

=== (3b) 自分自身の判定を外す  →  TestDelete_RefusesSelf
$ go test -count=1 -run '^TestDelete_RefusesSelf$' ./internal/service/user/   (EXIT=1)
--- FAIL: TestDelete_RefusesSelf (0.30s)
    m61_01_delete_test.go:323: err = <nil>, want ErrDeleteSelf
FAIL

=== (3c) 既定のプリセットの判定を外す  →  TestDelete_RefusesWhenDefaultPresetIsTheUsers
$ go test -count=1 -run '^TestDelete_RefusesWhenDefaultPresetIsTheUsers$' ./internal/service/user/   (EXIT=1)
--- FAIL: TestDelete_RefusesWhenDefaultPresetIsTheUsers (0.30s)
    m61_01_delete_test.go:376: err = <nil>, want ErrDeleteDefaultPreset
FAIL

=== (4) 消す範囲を広げる(タグの利用者の条件を外す)  →  TestDelete_RemovesOnlyTheUsersData
$ go test -count=1 -run '^TestDelete_RemovesOnlyTheUsersData$' ./internal/service/user/   (EXIT=1)
--- FAIL: TestDelete_RemovesOnlyTheUsersData (0.30s)
    m61_01_delete_test.go:271: tags(other) が変わった:
         before=[1 1使用中mycombo_status#10B981 2 1練習中mycombo_status#3B82F6 3 1頻度低下mycombo_status#6B7280 8 1A のタグ<nil> <nil>]
         after =[]
    m61_01_delete_test.go:271: combo_tags(other) が変わった:
         before=[1 8]
         after =[]
    m61_01_delete_test.go:273: A のタグ = 0, want 4
FAIL
```

```
$ git status --short
（空）
```

Phase C（レビュー 中-1 ・中-2）で足したテストの破壊確認（`tmp/m61/destroy2.py` は同じ形。(6) は手で書き換えて回し、写しから戻した）:

```
=== (5) tx の中の再判定を外す  →  TestDelete_RechecksInsideTransaction
$ go test -count=1 -run '^TestDelete_RechecksInsideTransaction$' ./internal/service/user/   (EXIT=1)
--- FAIL: TestDelete_RechecksInsideTransaction (0.26s)
    --- FAIL: TestDelete_RechecksInsideTransaction/既定のプリセットが変わった (0.25s)
        m61_01_delete_test.go:415: err = <nil>, want ErrDeleteDefaultPreset
    --- FAIL: TestDelete_RechecksInsideTransaction/ほかの利用者が消えて最後の_1_人になった (0.01s)
        m61_01_delete_test.go:428: err = <nil>, want ErrDeleteLastUser
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/user	0.270s
FAIL

=== (6) 既定のプリセットの保存で users() を無効化する行を外す  →  useUpdateConfig.test.ts
$ pnpm exec vitest run src/features/config/useUpdateConfig.test.ts   (EXIT=1)
       × presetId を含む更新では無効化する 61ms
AssertionError: expected false to be true // Object.is equality
      Tests  1 failed | 6 passed (7)
```

```
$ git diff --stat web/src/features/config/useUpdateConfig.ts   (戻した後。取り込みで足した 8 行だけ)
 web/src/features/config/useUpdateConfig.ts | 8 ++++++++
 1 file changed, 8 insertions(+)
```

- (3) は 3 条件を別々に外し、別々のテストが赤になった（`E-950`）。
- 出力に混じる `WARN injected dependency is nil` は、テストの下ごしらえで利用者を作るためだけのサービス（削除の依存を渡さない）が出すもので、主張とは関わらない。

---

## 6. 開発者の手動確認（§7.1-4）

### 6.1 結果（2026-11-29・開発者が確認。**(a)〜(e) すべて OK**）

開発者の逐語＝「(a)〜(e) すべて OK」。手順は製造がチャットに示した（使い捨ての DB へ `config.toml` の `[database] path` を向ける）。代替の撮影 6 枚もチャットに表示した。

| 観点 | 結果 |
|---|---|
| (a) 2 人にして片方を設定から消すと、確認に件数が出て、消える | **OK** |
| (b) 消した人のマイコンボの登録は消え、コンボ本体は一覧に残る | **OK** |
| (c) 選んでいる自分自身は消せない（理由が出る） | **OK** |
| (d) 最後の 1 人は消せない | **OK** |
| (e) スマホ幅 | **OK** |

あわせて要望が 2 点あり、直した（§11）。

### 6.2 製造の代替の撮影

`M61_01_SHOTS=1 make e2e-only P="m61-01-user-delete"`（EXIT=0、4 passed）。E2E の独立スタック（使い捨ての DB）で撮った:

| 観点 | 撮影 |
|---|---|
| (c) 自分自身は押せず理由が出る ・消せる人は押せる | `docs/progress/M61-01-shots/00-list-1280.png` ・`00-list-390.png` |
| (a) 確認に件数が出る | `01-confirm-1280.png` ・`01-confirm-390.png` |
| (a) 消える ・(d) 残った 1 人は押せない（「最後の 1 人は削除できません。」） | `02-after-delete-1280.png` ・`02-after-delete-390.png` |
| (b) 登録は消え、コンボ本体は残る | 撮影なし（E2E が API で見る＝コンボの `GET` が 200 ・`deletedAt` が null ・タグから消した人のタグが無い ・一覧に残る） |
| (e) スマホ幅 | `*-390.png` |

---

## 7. 自己テストの結果（段 (ii)）

基準値は編集を始める前、着手基点 `5a42e1c` で取った。E2E は他と並べず単独で回した。

```
# 基準値(着手基点 5a42e1c)
make test-go-debug > base-go.txt 2>&1; echo "EXIT=$?"     → EXIT=0 ／ grep -cE "^--- FAIL" → 0 ／ ok 73 パッケージ
make test-web > base-web.txt 2>&1; echo "EXIT=$?"         → EXIT=0 ／ Test Files 335 passed (335) ／ Tests 4904 passed (4904)
make e2e > base-e2e.txt 2>&1; echo "EXIT=$?"              → EXIT=2 ／ 651 passed ／ 1 failed (15.1m)
    ✘ e2e/m56-05-inline-edit-compact.spec.ts:198:3 › 幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる
      Error: 一覧(閉じた) ／ Expected: <= 0 ／ Received: 45

# 実装後 1 回目(段 (ii)。Go は 61ff690 ・Vitest は de22dc2 ・E2E は de22dc2〜61ff690)
make test-go-debug > ii-go.txt 2>&1; echo "EXIT=$?"       → EXIT=0 ／ grep -cE "^--- FAIL" → 0 ／ ok 74 パッケージ(+1＝internal/api/user にテストができた)
make test-web > ii-web.txt 2>&1; echo "EXIT=$?"           → EXIT=0 ／ Test Files 336 passed (336) ／ Tests 4911 passed (4911)
make e2e > ii-e2e.txt 2>&1; echo "EXIT=$?"                → EXIT=2 ／ 655 passed ／ 1 failed (14.4m)
    ✘ 基準値と同じ 1 本(m56-05 幅 1280。Received: 45 も同じ値)
```

（実装後 2 回目＝撮影で見つけた修正 `9a4a18e` の後の値は §7.1 に貼る）

- **E2E の 1 本の赤は着手前から在る**（基準値で同じ spec ・同じ値〔45px〕で赤）。コンボ一覧の表がセットプレイを持つ行で枠からはみ出す、という主張であり、本サブは一覧 ・マイコンボ ・表の部品に触れていない（`git diff --stat 5a42e1c -- web/src/features/combo web/src/pages web/src/features/mycombo` は空）。⇒ 本サブの外。設計伝達レポート §4 に原稿を置く。
- E2E の増え方: 651 → 655＝新しい spec の 4 本。Vitest: +1 ファイル ・+7 本（1 回目の時点）。
- 段 (i) で名指しの spec を回した（`E-957`）: `bash scripts/e2e-specs-for-route.sh /settings` が出した 15 本 ＋ `m48-05` ＋ 新しい spec → `make e2e-only P="…"` EXIT=0、153 passed。修正の後に `m61-01 m22-08 m48-05 m48-04` → EXIT=0、23 passed。
- `cd web && pnpm typecheck:e2e` → EXIT=0。`make test-web-related F=…`（触ったファイル 10 本）→ EXIT=0、237 files ・3507 tests。修正の後（4 本）→ EXIT=0、37 files ・606 tests。
- ★常設の検査の基準値は取り忘れた（`E-934` の「基準値は編集を始める前」に対し、Go ・Vitest ・E2E だけを取った）。常設の検査は実装後の値だけを §9.2 に貼る。

### 7.1 実装後 2 回目（`9a4a18e` の後。撮影で見つけた修正の後）

```
make test-web > ii2-web.txt 2>&1; echo "EXIT=$?"          → EXIT=0 ／ Test Files 336 passed (336) ／ Tests 4912 passed (4912)
make test-go-debug > ii2-go.txt 2>&1; echo "EXIT=$?"      → EXIT=0 ／ grep -cE "^--- FAIL" → 0 ／ ok 74 パッケージ
make e2e > ii2-e2e.txt 2>&1; echo "EXIT=$?"               → EXIT=2 ／ 655 passed ／ 1 failed (14.9m)
    ✘ 基準値と同じ 1 本(m56-05 幅 1280)
```

- Vitest の 4911 → 4912＝「閉じる動きの間も名前と件数を出し続ける」の 1 本（「消えた人の件数を取りに行かない」は既存の 1 本に主張を足した）。
- m56-05 幅 1280 の赤は v0.5.0 のリリース支援の記録（`progress-log.md` の `20261120-release-support-v0-5-0`）にも「過去の commit でも再現」とある。

---

### 7.2 取り込み後（`ab193ae`。段 (ii) の記録はこの値に差し替える）

```
make test-go-debug > c-go.txt 2>&1; echo "EXIT=$?"       → EXIT=0 ／ grep -cE "^--- FAIL" → 0 ／ ok 74 パッケージ
make test-web > c-web.txt 2>&1; echo "EXIT=$?"           → EXIT=0 ／ Test Files 336 passed (336) ／ Tests 4914 passed (4914)
make e2e > c-e2e.txt 2>&1; echo "EXIT=$?"                → EXIT=2 ／ 655 passed ／ 1 failed (14.1m)
    ✘ 基準値と同じ 1 本(m56-05 幅 1280)
```

- Vitest の 4912 → 4914＝`useUpdateConfig.test.ts` の 2 本。Go のサービスのテストは +1 本（`TestDelete_RechecksInsideTransaction`。2 場面）。
- 取り込みの段 (i): `make test-go` → EXIT=0 ・FAIL 0 ／ `make test-web-related F="src/features/config/useUpdateConfig.ts"` → EXIT=0、12 files ・101 tests。

---

## 8. ■ 併せて更新が要るもの

- **CHANGE 番号**: 製造は起票しない（指示書の CHANGE の行＝設計卓が受理の手番で起票する）。原稿は設計伝達レポート §6 に書く。⇒ registry ・写しの更新は**なし**（設計卓の手番）。
- **マイグレの連番**: 使っていない（なし）。
- **版を上げた文書**: なし。
- **設計書の失効の記述**（設計卓が CHANGE で同時に直す。製造は `docs/design/` を編集しない）: `DES-005` §5.16 の「2. ユーザー」の「★削除は作らない」／ `DES-002` §4.2 の `PUT /api/session/user` の行の「消す API は持たない」（セッションの話だが利用者の削除と読める）／ `DES-002` §4.2 に経路 2 本が無い ／ `DES-003` §3.10 に削除の意味が無い。
- **`docs-map.md`**: 再生成しない（`D-979`）。
- **`progress-log.md` の索引行**: 追記済み（`a37b72c` で足し、Phase C の後に取り込みの結果を 1 行足した）。
- **設計伝達レポート**: 作成済み（`docs/handover/design-reports/20261128-m61-01-design-exceptions.md`。§2 に裁定の要る 2 件）。

---

## 9. レビューと取り込み

- **レビュー**: `docs/progress/m61-01-review.md`（`tacpendium-reviewer` で起動。報告書は製造が保存した）。
- **集計**: 高 3 ／ 中 4 ／ 低 3 ＝ 全 10 件。採用 8 ／ 不採用 2（低-2 ・低-3）。**「高」の不採用は 0 件**。再レビューの往復 0 回（上限 2）。各指摘の採否と理由は、レビュー報告書末尾の「取り込み結果（自動トリアージ）」にある。
  - 高-1: `internal/api/user/doc.go` の失効した godoc → 直した（`ab193ae`）
  - 高-2: 常設の検査を貼る → §9.2 に貼った
  - 高-3: 設計伝達レポート → 作った ／ 開発者の手動確認 → 開発者の手番（§6。代替の撮影あり）
  - 中-1: tx の中の再判定のテスト → 足した（§5.3 の (5)）
  - 中-2: 既定のプリセットを変えた後の可否 → `useUpdateConfig` で無効化（§5.3 の (6)）
  - 中-3: 定数の見出し → 移した
  - 中-4: ゴミ箱の行の `recipe_cache` → 設計伝達レポート §2-2 で裁定を仰ぐ
  - 低-1: nil の依存 → 誤りを返す形へ
- **作業ツリーの指紋**: レビューの前後で一致した（`f4fb69e4…`、HEAD `d2011b5`）。
- **Stop フックの結果ファイル**（`tmp/stop-checks-result.md`）は、その時点の HEAD のものである。下の表は本報告を書き終えた後に自分で回したもの。

### 9.1 取り込み後の段 (ii)

§7.2 のとおり。

### 9.2 常設の検査（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書き終えた後）

```
# 各 bash scripts/<名前> > chk-<名前>.txt 2>&1; echo EXIT=$? (rules-machine-checks.md の表の全数 23 本。リリース系 5 本を除く。1 本目は check-artifact-integrity.sh)
check-artifact-integrity.sh EXIT=0 | 結果: 違反なし
check-actions-sha-pin.sh EXIT=0 | 結果: 違反なし
check-browser-storage-keys.sh EXIT=0 | 結果: 違反なし
check-change-number-sync.sh EXIT=0 | 結果: 一致
check-code-doc-refs.sh EXIT=0 | 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧
check-completion-report-md-emphasis.sh EXIT=0 | 結果: 違反なし
check-derived-docs.sh EXIT=0 | 
check-doc-inventory.sh EXIT=0 | 結果: 型に無いファイルなし
check-doc-refs.sh EXIT=0 | 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
check-e2e-watch.sh EXIT=0 | 結果: 違反なし
check-enum-sync.sh EXIT=0 | 結果: ベースラインどおり(増加なし)
check-followup-backlog.sh EXIT=0 | - L2874 `home-onboarding-banner-hidden-on-pc` — FE. `M48-04`（設定画面の整理）の受理で起票し
check-go-test-count1.sh EXIT=0 | 結果: 違反なし
check-import-order.sh EXIT=0 | 結果: 違反なし
check-instruction-format.sh EXIT=0 | 結果: 違反なし
check-md-emphasis.sh EXIT=0 | 結果: 違反なし
check-migration-license.sh EXIT=0 | 結果: 違反なし
check-playbook-index.sh EXIT=0 | 結果: 違反なし
check-progress-log-index.sh EXIT=0 | 結果: 違反なし
check-public-snapshot.sh EXIT=0 | 結果: 違反なし
check-stop-discipline.sh EXIT=0 | 結果: 違反なし
check-third-party-attribution.sh EXIT=0 | 結果: 違反なし
check-ui-japanese-literals.sh EXIT=0 | 結果: 違反なし
```

- `check-derived-docs.sh` ・`check-followup-backlog.sh` は情報提供型（常に EXIT=0）。結果の行が空 ・既存の行の引用になっているのはその出力の形による。
- 完了報告を入力に取る検査は、本節を貼った後にもう一度回した（§9.3）。

### 9.3 本節を貼った後の再実行

```
check-progress-log-index.sh EXIT=0 | 結果: 違反なし
check-completion-report-md-emphasis.sh EXIT=0 | 結果: 違反なし
check-doc-inventory.sh EXIT=0 | 結果: 型に無いファイルなし
check-md-emphasis.sh docs/progress/M61-01-completion-report.md docs/progress/m61-01-review.md EXIT=0 | 検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

---

## 10. 開発者への依頼

1. ~~手動確認 §7.1-4 (a)〜(e)~~ → 2026-11-29 にすべて OK（§6.1）。
2. **設計伝達レポート §2 の 2 件の裁定**（拒む理由の順 ／ ゴミ箱の行の `recipe_cache`）は設計卓へ。

---

## 11. 手動確認の後の要望（2026-11-29・`5272031`）

開発者の逐語:「なおユーザーが二人以上いた時に選択中のユーザーが少し分かりにくいので表示を変えてもらえますか？ またメッセージは「選んでいる人は削除できません。ほかの人を選んでから削除してください。」は冗長なので、「現在のユーザーは削除できません。」くらいでいいです。」

| 要望 | 直したこと |
|---|---|
| 選んでいる人が分かりにくい | 一覧の、選んでいる人の行の名前を太字にし、「現在のユーザー」の印（共通の `Badge`）を付けた。選んでいる人は `useCurrentUser()` で読む（`UserDeleteList.tsx`）。1 人のときも付く（その人が選ばれているため） |
| 理由の文が冗長 | `user.delete.reasonSelf` を「現在のユーザーは削除できません。」へ。`errors.api.user_delete_self` ・サーバーの文面（`internal/api/user/delete.go`）も同じ文へ揃えた。5 言語（en「The current user cannot be deleted.」ほか。ko ・zh は `locale-merge.mjs` で `--replace`） |

- キーを 1 つ足した: `user.delete.currentBadge`（ja「現在のユーザー」・en「Current user」・ko「현재 사용자」・zh-Hans「当前用户」・zh-Hant「目前的使用者」）。
- テスト: Vitest「選んでいる人の行にだけ「現在のユーザー」の印が付く」を足し、理由の文の期待値を直した。E2E（`m61-01`）に印の有無を足し、理由の文の期待値を直した。
- 段 (i): `make e2e-only P="m61-01-user-delete m22-08-auth-finishing m48-05-user-session m48-04-settings-tidy m51-03-cjk-languages"`（`M61_01_SHOTS=1`）→ EXIT=0、30 passed。撮影 `00-list-*.png` を撮り直した（印と新しい文が写っている）。`vitest run src/features/user src/locales src/lib/query-keys` → EXIT=0、13 files ・149 tests。`pnpm typecheck:e2e` → EXIT=0。`check-import-order` ・`check-ui-japanese-literals` → 違反なし。

### 11.1 要望の後の段 (ii)（`5272031`。段 (ii) の記録はこの値に差し替える）

```
make test-go-debug > d-go.txt 2>&1; echo "EXIT=$?"       → EXIT=0 ／ grep -cE "^--- FAIL" → 0 ／ ok 74 パッケージ
make test-web > d-web.txt 2>&1; echo "EXIT=$?"           → EXIT=0 ／ Test Files 336 passed (336) ／ Tests 4915 passed (4915)
make e2e > d-e2e.txt 2>&1; echo "EXIT=$?"                → EXIT=2 ／ 655 passed ／ 1 failed (15.5m)
    ✘ 基準値と同じ 1 本(m56-05 幅 1280)
```

- Vitest の 4914 → 4915＝「選んでいる人の行にだけ「現在のユーザー」の印が付く」の 1 本。
- 本節は、前のセッション（2026-11-29）で実際に回した結果の転記である。前のセッションのコミット `ad2568b` は、ブランチへの main のマージ（`84080ed`）と食い違って push できなかったため、新しいセッションで貼り直した。
