# 設計伝達レポート（例外レポート）: M61-01 設定の画面から利用者を完全に削除する

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-11-28（実装直後のセッション内で作成） |
| 指示書 | `docs/instructions/M61-01-user-delete-from-settings.md` v1.0.0 |
| 実装コミット | ブランチ `claude/practical-johnson-prann3`（起点 `5a42e1c`）。push 済み |
| 関連 | 完了報告 `docs/progress/M61-01-completion-report.md` ／ レビュー `docs/progress/m61-01-review.md` |
| レビューの集計 | 高 3 ／ 中 4 ／ 低 3 ＝ 全 10 件・採用 8 ／ 不採用 2（どちらも低）・「高」の不採用 0 件・再レビュー往復 0 回（上限 2） |

本書は ①製造が独自に確定した実装仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。**最重要は §1-1（経路 2 本の契約）と §2 の 2 件**（拒む理由の順を Plan から入れ替えた ／ ゴミ箱の行の `recipe_cache` にキーが残る）。§2 は受理か却下の裁定が要る。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 経路 2 本の契約 ⇒ `DES-002` §4.2 の経路表へ

**`GET /api/users/:id/deletion-preview`**（`internal/api/user/delete.go` `DeletionPreview`）

- 応答 200（`internal/api/user/m61_01_delete_handler_test.go` `TestDeletionPreview_Shape` が本文を逐字で固定している値）:
  ```json
  {"tags":3,"myCombos":0,"presets":0,"deletable":true,"reason":null}
  ```
  消せないとき＝`{"tags":4,"myCombos":2,"presets":1,"deletable":false,"reason":"default_preset"}`。**`reason` のキーは常に在り、消せるときは `null`**。値域は `"self"` ・`"last_user"` ・`"default_preset"`（`internal/model/user.go` `UserDeleteBlock*` ＝ `web/src/constants/user-delete.ts`）。
- エラー契約の全行: 400 `invalid_id`（`:id` が正の整数でない）／ 428 `current_user_required`（2 人以上でセッションが無い）／ 404 `user_not_found` ／ 500 `internal_error`。
- 母集団: `tags`＝その人のタグの行数（マイコンボのステータス 3 件を含む）。`myCombos`＝その人のタグが 1 つ以上貼られたコンボの数（`COUNT(DISTINCT combo_id)`。**ゴミ箱のコンボも数える**）。`presets`＝その人のカスタムプリセット（`user_id = ? AND is_builtin = 0`）。
- 持たせなかった分岐: 「消せない」は 409 ではなく 200 ＋ `deletable:false` で返す（件数の口は拒まない）。ほかの人の件数も読める（`FR013`＝利用者の区別はラベルであり権限ではない）。

**`DELETE /api/users/:id`**（同 `Delete`）

- 成功 204（本体無し）。
- エラー契約の全行: 400 `invalid_id` ／ 428 `current_user_required` ／ 404 `user_not_found` ／ 409 `user_delete_last_user` ・`user_delete_self` ・`user_delete_default_preset` ／ 409 `restore_in_progress`（リストアの再起動待ちでスナップショットを取れない）／ 500 `backup_failed`（消す前のスナップショットを取れなかった。**消していない**）／ 500 `internal_error`。誤りの本文は既存の共通の形 `{"error":{"code","message"}}`。
- 持たせなかった分岐: 403 は無い（ほかの人も消せる。守るのは 3 条件だけ）。`?force` の類は無い。debug の `DELETE /api/debug/users/:id`（id 1 を 400 で拒む）は別物として残した。
- ⇒ **`DES-002` §4.2 に上の 2 行を足してほしい。あわせて `PUT /api/session/user` の行の「消す API は持たない」**（セッションの話だが、利用者を消す API が無いと読める）**の読み替えを**。

### 1-2 消す順とトランザクション ⇒ `DES-002` §8 ・`DES-003` §3.10 へ

`internal/service/user/delete.go` `Delete`:

1. 居るか → 拒む条件（tx の外。拒んだらスナップショットも取らない）
2. スナップショット（`backup.Service.Create`。手動の世代。`Created=false`＝変わっていないので取らなかった、は成功）。失敗 ・リストア待ちなら消さない
3. `BeginTx` → **tx の中で拒む条件をもう一度**（人数も tx の中で数える）→ 件数（ログ用）
4. その人のカスタムプリセットごとに `notation.DeletePresetCache`（`recipe_cache` のキー）→ `DeleteAliasesByPresetTx` → `DeletePresetTx`
5. `tagrepo.DeleteByUserTx`（`combo_tags` → `tags` を明示的に）
6. `userrepo.DeleteTx` → Commit
7. ログ 1 行: `INFO user deleted user_id=… name=… tags=… my_combos=… presets=…`（`slog.InfoContext`）

- CASCADE は二重の保険（子は明示的に消す）。DB は `_txlock=immediate` なので、同時の削除は直列になる（レビューが確かめた）。
- テスト: `internal/service/user/m61_01_delete_test.go`（消す前後の全表の写しを比べる ・途中の失敗 ・tx の中の再判定 ・3 条件を別々に ほか 11 本）。
- ⇒ **`DES-003` §3.10 に「削除＝その人のタグ（マイコンボの登録）・カスタムプリセットを一緒に消す。コンボ ・セットプレイは残る。消す前にスナップショットを取る」を、`DES-002` §8 に「利用者の削除と拒む 3 条件」を明文化してほしい。**

### 1-3 拒む 3 条件の判定 ⇒ `DES-002` §8

- 判定は `blockReason` の 1 か所（件数の口と削除の両方、削除では tx の内外の 2 回）。**順は 最後の 1 人 → 自分自身 → 既定のプリセット**、返す理由は 1 つ（§2-1）。
- 自分自身＝要求のセッションの利用者（`mw.RequireUserID`＝`usersession.Resolve`）と消す id が等しい。
- 既定のプリセット＝`config.toml` の `[defaults] preset_id` がその人のカスタムプリセットのどれか。ほかの人のカスタムが既定でも、その人は消せる。
- 依存（既定のプリセットの読み口 ・notation ・スナップショット）が無ければ消さない（止まる側。レビュー 低-1 の取り込み）。

### 1-4 画面 ⇒ `DES-005` §5.16 の「2. ユーザー」

- 「利用者」欄に「使う人の一覧」を足した（各行＝名前 ・［削除］・理由）。理由は PC では横、スマホ（`sm` 未満）では下に 1 行。確かめている間は押せない。
- 確認のダイアログ（AlertDialog。名前の打ち込み無し）の文（ja）:
  - 題「使う人を削除」
  - 「「〈名前〉」 を削除します。」
  - 「タグ N 件 ・マイコンボの登録 N 件 ・カスタムプリセット N 件も消えます。コンボとセットプレイは残ります。」
  - 「消す前に自動でバックアップを取ります。元に戻せません。」
- 選んでいる人の行は名前を太字にし、「現在のユーザー」の印（`Badge`。キー `user.delete.currentBadge`）を付ける（2026-11-29・開発者の手動確認の後の要望。`5272031`）。
- 消せない理由（ja）: 自分自身「現在のユーザーは削除できません。」（同じ要望で短くした。`errors.api.user_delete_self` ・サーバーの文面も同じ）／ 最後の 1 人「最後の 1 人は削除できません。」／ 既定のプリセット「この人のプリセットが既定のプリセットになっています。設定で既定のプリセットを変えてから削除してください。」
- 成功 toast「削除しました。」、失敗 toast「削除できませんでした。〈理由〉」。キーは `user.delete.*` ・`errors.api.user_delete_*`（5 言語）。
- 可否の取り直し: 利用者の一覧（`queryKeys.users()`）の無効化で件数の口（`queryKeys.userDeletionPreview(id)`＝先頭が `users`）も取り直す。**既定のプリセットを保存したときも `users()` を無効化する**（`web/src/features/config/useUpdateConfig.ts`。レビュー 中-2）。
- ⇒ **`DES-005` §5.16 の「2. ユーザー」の「★削除は作らない」を、上の画面の記述へ置き換えてほしい。**

### 1-5 起動の配線 ⇒ `SUPP-001`（配線の記述があれば）・`code-facts`

- 手動バックアップのサービスを `newBackupService`（`cmd/tacpendium/routes.go`）へ切り出し、`runOnce` が `wireServices` の前に 1 つだけ作る。`wireServices` は引数 `backupService` を受け、`/api/backups` の経路と利用者の削除が同じ値（同じ mutex）を共有する。
- `openChangeWatcher` の呼び出しを `wireServices` の前へ動かした（`sqlDB` の defer より後に登録する順は保った）。
- `usersvc.New` は `Deps` の struct を受ける形になった（`wiring_test.go` の「nil の依存の警告 0 件」が新しい 4 つも見る）。

---

## §2 契約・設計に反する独自判断

### 2-1 拒む理由の順を、承認された Plan の「自分自身 → 最後の 1 人」から「最後の 1 人 → 自分自身」へ入れ替えた

- **何に反したか**: 開発者が承認した Plan（完了報告 §1 に引用）の判定の順。指示書 §4.3 の表は番号順に 自分自身 ・最後の 1 人 ・既定のプリセット と並べている（順を定めた文ではないが、同じ順）。
- **なぜ**: 利用者が 1 人のとき、`Resolve` は必ずその人を返す（`FR502`）。自分自身を先に見ると、1 人のときに「ほかの人を選んでから削除してください」と、選びようの無い案内が出る。E2E の「最後の 1 人」を書いていて気づいた。
- **実装**: `internal/service/user/delete.go` `blockReason`（人数 → actor → 既定のプリセット）。`TestDelete_RefusesLastUser` の末尾が「1 人のとき自分自身でも `last_user`」を固定。
- 裁定を: 受理なら §1-3 の順で明文化。却下なら順を戻し、1 人のときの文を別に要る。

### 2-2 ゴミ箱のコンボ ・セットプレイの `recipe_cache` に、消した人のプリセットのキーが残る

- **何に反しうるか**: チェックリスト §6「消した人のプリセットのキーが `recipe_cache` に残る」（重大）を文字どおりに読んだ場合。指示書 §4.2 は「プリセットの削除と同じ」とあり、実装はそれに従った。
- **なぜ**: 部品 `notation.DeletePresetCache`（`internal/service/notation/cache.go:188`）は `ListAllActiveCombosTx` ・`ListAllActiveSetupsTx`（`deleted_at IS NULL`）しか見ない。プリセットの削除にもある既存の性質である。本サブで部品の範囲を広げると、プリセットの削除の振る舞いも変わる（指示書 §9.3-1 の撤退条件の型）ので、触らなかった。
- **実装**: 有効な行のキーは消える（`TestDelete_DropsRecipeCacheKeysOfTheUsersPresets`。破壊確認 (2) で赤）。ゴミ箱の行は見ていない（テストの組み立てのゴミ箱のコンボは `recipe_cache` を持たない）。コードに注記（`delete.go` の 4 の段）。
- 裁定を: (a) 受理＝「有効な行だけ」を `DES-002` §4.2 のプリセットの削除 ・利用者の削除の両方へ明文化し、チェックリストの読みを直す ／ (b) 却下＝`DeletePresetCache` をゴミ箱の行まで広げる別のサブ（プリセットの削除と同時に変わる）。ゴミ箱から戻したときに孤児のキーがどう扱われるか（読み出し時に無視されるか）は製造は確かめていない（要確認）。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点（Plan の段 ・2026-11-28）

| # | 問い | 決定 |
|---|---|---|
| §9.4-1 | 件数の口の形 | 別の経路 `GET /api/users/:id/deletion-preview` |
| §9.4-2 | 消す前のスナップショット | 取る（失敗したら消さない。`Created=false` は成功） |
| §9.4-3 | 確認 ・理由の出し方 | 利用者の一覧を足し、各行に［削除］。理由は横（スマホは下）。確認は AlertDialog、名前の打ち込み無し |
| §9.4-4 | id 1 | 特別に扱わない（debug の経路の id 1 の拒否は今のまま） |

### 3-2 推測で進めた点（指示書 §9.2）

- 誤りのコードの綴り（`user_delete_*`）・理由の値（`self` ・`last_user` ・`default_preset`）・拒む 3 つを 409。
- 画面の語を既存の ja の「使う人」に合わせた（指示書の文例は「利用者」）。サーバーの誤りの文面（代わりの文としてだけ出る）は「利用者」のまま。
- 確認の文に「コンボとセットプレイは残ります。」「消す前に自動でバックアップを取ります。」を足した（§9.4-2 の決定と、消えないものを見せるため）。
- `myCombos` はゴミ箱のコンボも数える。

---

## §4 設計担当が未把握の残課題・申し送り

1. **開発者の手動確認 §7.1-4 (a)〜(e) は 2026-11-29 にすべて OK**。あわせて要望 2 点（選んでいる人の印 ・自分自身の理由の文の短縮）を直した（§1-4）。撮影＝`docs/progress/M61-01-shots/`。
2. **E2E 全数の 1 本の赤は着手前から在る**: `web/e2e/m56-05-inline-edit-compact.spec.ts:198`「幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる」（`一覧(閉じた)` が 45px はみ出す）。着手基点の基準値でも同じ値で赤。v0.5.0 のリリース支援の記録にも「過去の commit でも再現」とある。本サブは一覧の部品に触れていない。⇒ followup の登録の候補: スラッグ案 `m56-05-list-overflow-1280-setplay-row` ／ 新規 ／ 何が起きるか＝コンボ一覧でセットプレイを持つ行を閉じた状態で、幅 1280 のとき表が枠から 45px はみ出す ／ 割付の候補＝一覧の表の部品を触る次のサブ。
3. **§2-2 の裁定の結果、範囲を広げる場合**は、プリセットの削除と利用者の削除が同時に変わる（部品が 1 つ）。
4. スナップショットと tx の間の隙間（レビュー 低-5。記録のみ）: スナップショットを取り終えてから tx を始めるまでの間にリストアの要求が入ると、削除は確定するが、再起動でリストアに上書きされる。リストアが優先されるので害は小さい。
5. レビュー 低の不採用 2 件の理由: 低-2（完了報告 §7 の貼り方が要約の行）＝数は生ログと一致することをレビューが確かめ、形は `M60-01` で受理された形と同じ。低-3（消す順を見るテストが CASCADE に隠れる）＝結果の状態はテストが見ており、順を見るには FK を切った接続か順を記録する偽物の repo が要り、費用に見合わない。
6. 常設の検査の基準値（着手前）は取り忘れた（Go ・Vitest ・E2E だけを取った。`E-934`）。実装後の値だけが完了報告 §9.2 にある。
7. §J 行の原稿: なし（停止していない）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 5a42e1c -- migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json internal/api/debug/ internal/service/usersession/` は空。
- プリセットの削除 ・タグの削除の API（`internal/service/preset/service.go` `Delete` ・`internal/service/tag/service.go` `DeleteTag`）は不変（足したのはリポジトリのメソッドだけ）。
- `web/e2e/m48-05-user-session.spec.ts`（debug の削除を使う）は不変で緑。
- `git diff --stat 5a42e1c -- web/src/features/combo web/src/pages web/src/features/mycombo web/src/components` は空（§4-2 の一覧の赤とは無関係）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-002` §4.2: `GET /api/users/:id/deletion-preview` ・`DELETE /api/users/:id` の 2 行（§1-1 の応答 ・エラー契約の全行 ・母集団 ・持たせなかった分岐）。`PUT /api/session/user` の行の「消す API は持たない」の読み替え。§2-2 の裁定（有効な行だけ）をプリセットの削除の行にも。
- [ ] `DES-002` §8 認証 ・ユーザー管理: 利用者の削除 ・拒む 3 条件と順（§1-3 ・§2-1）・消す前のスナップショット。
- [ ] `DES-003` §3.10 users: 削除の意味（その人のタグ ・カスタムプリセットを一緒に消す。コンボ ・セットプレイは残る。明示的に消し CASCADE は二重の保険）。
- [ ] `DES-005` §5.16 設定の「2. ユーザー」: 「★削除は作らない」を、一覧 ・［削除］・理由 ・確認の文（§1-4）へ置き換え。
- [ ] `DES-006` §11.3（誤りのコードの訳の表があれば）: `user_delete_self` ・`user_delete_last_user` ・`user_delete_default_preset`。
- [ ] マイグレ: 新規作成なし（連番の消費なし）。
- 番号は起票時に registry で採番。

---

## §7 教訓（retrospective 行き）

> 親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映（実施者は設計担当）。

1. **「拒む条件」の判定の順は、条件が重なる場面を 1 つずつ数えてから決める**: 「自分自身」と「最後の 1 人」は、利用者が 1 人のとき必ず重なる（セッションの解決が必ずその人を返すため）。重なったときにどの理由を見せるかで、利用者に出る案内が「選びようの無い」ものになりうる。⇒ 拒む条件を足す指示書は、条件が同時に成り立つ組を表にして、出す理由を決めておくとよい。
2. **「tx の中でもう一度判定する」のテストは、tx の外の判定を通った後に状態を変えなければ意味が無い**: 事前の判定と同じ関数を tx の中でも呼ぶ形では、「件数の口を見た後に変える」テストは tx の外の判定で赤になり、tx の中の判定を外しても緑のままである。⇒ 依存（スナップショット等）の差し込み口で状態を変えるテストにする。レビューが見つけた。
3. **撮影は UI の不具合の検出器になる**: 閉じる動きの間に表示が古い状態へ戻ることは、テストの主張（最終状態）では見えず、撮影で見つかった。原因の 1 つは「親から受けた一覧で、本部品だけが一度古い描画をする」で、TanStack Query の通知が後回しになる間に起きる。⇒ 消す操作の後の描画は、一覧を props で受けず、部品の中でキャッシュを読む形にすると避けられる。
