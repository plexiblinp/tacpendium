# 設計伝達レポート（例外レポート）: M67-01 プレイヤー比較のスキーマと API（利用者の削除への組み込みを含む）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-12-02（実装直後のセッション内で作成） |
| 指示書 | `docs/instructions/M67-01-player-compare-schema-and-api.md` v1.0.0 |
| 実装コミット | ブランチ `claude/practical-knuth-d9oigu`（起点 `0af9dfa`）。push 済み |
| 関連 | 完了報告 `docs/progress/M67-01-completion-report.md` ／ レビュー `docs/progress/m67-01-review.md` |
| レビューの集計 | 高 1 ／ 中 3 ／ 低 3 ＝ 全 7 件・採用 6 ／ 不採用 1（低-2）・「高」の不採用 0 件・再レビュー往復 0 回（上限 2） |
| マイグレ | **`000018` を消費**（払い出しどおり。着手時に disk の末尾が `000017` であることを実査した） |

本書は ①製造が独自に確定した実装仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。**最重要は §1-1〜§1-4（表 ・API ・検査 ・利用者の削除の as-built＝CHANGE の材料）と §2-1（`groupKind` の値域の検査を `VAL-PC01` に入れた）・§2-2（前進の検査の表の一覧へ足していない）。** §2 は 2 件あり、どちらも受理か却下の裁定が要る。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 表の as-built ⇒ `DES-003` 新しい節（5 表）・ER 図

| 表 | 列（型 ・NULL） | 外部キー ・制約 |
|---|---|---|
| `player_compare_sessions` | `id` INTEGER PK AUTOINCREMENT ／ `user_id` INTEGER NOT NULL ／ `title` TEXT ／ `self_character_id` INTEGER ／ `opponent_character_id` INTEGER ／ `opponent_category` TEXT ／ `self_state` TEXT ／ `created_at` ・`updated_at` DATETIME NOT NULL DEFAULT (datetime('now')) | `user_id`→`users(id)` ON DELETE CASCADE ／ キャラ 2 つ→`characters(id)`（ON DELETE は既定の NO ACTION＝`combos.character_id` と同じ） |
| `player_compare_targets` | `id` ／ `session_id` INTEGER NOT NULL ／ `tier` TEXT NOT NULL ／ `name` ・`external_id` ・`state` TEXT ／ `position` INTEGER NOT NULL | `session_id`→sessions CASCADE ／ `CHECK (tier IN ('pro','above','equal','below'))` |
| `player_compare_items` | `id` ／ `target_id` INTEGER NOT NULL ／ `group_kind` TEXT NOT NULL ／ `text` TEXT NOT NULL ／ `position` INTEGER NOT NULL | `target_id`→targets CASCADE ／ `CHECK (group_kind IN ('can','cannot'))` |
| `player_compare_axes` | `id` ／ `session_id` INTEGER NOT NULL ／ `axis_name` TEXT NOT NULL ／ `position` INTEGER NOT NULL | `session_id`→sessions CASCADE |
| `player_compare_axis_values` | `axis_id` ・`target_id` INTEGER NOT NULL ／ `text` TEXT ／ PRIMARY KEY `(axis_id, target_id)` | `axis_id`→axes ・`target_id`→targets どちらも CASCADE |

- 索引 5 本＝`idx_player_compare_sessions_user_created (user_id, created_at DESC, id DESC)` ／ `idx_player_compare_targets_session (session_id, tier, position)` ／ `idx_player_compare_items_target (target_id, group_kind, position)` ／ `idx_player_compare_axes_session (session_id, position)` ／ `idx_player_compare_axis_values_target (target_id)`。
- **`position` の意味**（指示書は「同じ Tier の中の並び」とだけ書く）＝相手は同じ Tier の中の 0 始まりの順 ／ 項目は同じ相手 ・同じグループの中の 0 始まりの順 ／ 軸は記録の中の 0 始まりの順。保存のたびに本文の配列の順から振り直す。
- 時刻の列は `DATETIME`（`TEXT` にしない。ドライバが `time.Time` へ読む型＝`combos` と同じ）。
- 字数 ・件数の上限は DB の CHECK に置かない（`DES-006` §1＝サービス層が主たる検証の責任者）。値域の CHECK は tier ・group_kind だけ。
- 根拠＝`migrations/000018_create_player_compare.up.sql` ／ 形は `TestM6701_Schema` ・`TestM6701_CheckConstraints`（`internal/infra/migration/migrate_m6701_test.go`）。
- ⇒ `DES-003` に 5 表の節と ER 図を足してほしい。`§3.10 users` の「利用者の削除の意味」（`CHANGE-318`）に「他プレイヤー比較の記録（子 4 表を含む）も消える」を足してほしい。

### 1-2 API の as-built ⇒ `DES-002` §4.2（新しい 5 行）

**経路と母集団**

| 経路 | 母集団 ・振る舞い |
|---|---|
| `GET /api/player-compare/sessions` | **要求の利用者の記録だけ**（他の利用者の記録は含まない）。並び＝`created_at` 降順 ・`id` 降順。query＝`limit`（既定 100 ・上限 1000）・`offset` ・`selfCharacterId`（その自キャラの記録だけ）。**どれも正の整数でない値は無視する**（400 にしない＝コンボの一覧と同じ）。応答 200 `{ items[], count, total }`（`count`＝このページの件数 ・`total`＝絞り込みに合う全件数。記録が無ければ `items: []`） |
| `POST /api/player-compare/sessions` | 本文の記録を要求の利用者のものとして作る → 201 で記録の全部 |
| `GET /api/player-compare/sessions/:id` | 200 で記録の全部 |
| `PUT /api/player-compare/sessions/:id` | **丸ごと保存**＝主題部を書き換え、子（相手 ・項目 ・軸 ・評価）を全部消して本文から入れ直す（1 トランザクション ・`updated_at` を今にする ・版なし ・後の保存が勝つ ・子の id は振り直し）→ 200 で置き換えた後の全部 |
| `DELETE /api/player-compare/sessions/:id` | 子を明示的に消してから記録を消す（物理削除）→ 204 |

**書き込みの本文（POST ・PUT 共通）**

```json
{
  "title": "比較 1",
  "selfCharacterId": 1,
  "opponentCharacterId": null,
  "opponentCategory": "胴着",
  "selfState": null,
  "targets": [
    {"tier": "below", "name": "下の人", "externalId": null, "state": null,
     "items": [{"groupKind": "can", "text": "対空"}]},
    {"tier": "pro", "name": "プロ", "externalId": "123456789"}
  ],
  "axes": [{"name": "投げ", "values": [{"targetIndex": 1, "text": "抜ける"}]}]
}
```

- 子は配列の順がそのまま並びになる。評価の `targetIndex` は**同じ本文の `targets` の添字**（必須）。
- 任意の文字列の欄（題 ・カテゴリ ・状態 ・相手の名前 ・ID ・状態）の空文字は NULL で保存する。評価の文が NULL ・空文字なら行を持たない（空のセル＝行が無い）。項目の文 ・軸の名前は空白も剥がさず生のまま保存する。

**応答の実 DTO**（使い捨ての DB で `curl` した実際の応答を整形したもの。`POST` の 201）

```json
{
  "id": 1,
  "title": "Aの比較",
  "selfCharacterId": 1,
  "opponentCharacterId": null,
  "opponentCategory": null,
  "selfState": null,
  "createdAt": "2026-12-02T14:48:28Z",
  "updatedAt": "2026-12-02T14:48:28Z",
  "targets": [
    {"id": 1, "tier": "above", "name": "相手", "externalId": "123456789", "state": null, "position": 0,
     "items": [{"id": 1, "groupKind": "can", "text": "対空が速い", "position": 0}]}
  ],
  "axes": [
    {"id": 1, "name": "投げ抜け", "position": 0,
     "values": [{"targetIndex": 0, "targetId": 1, "text": "多い"}]}
  ]
}
```

一覧（`GET` の 200）の実 DTO:

```json
{"items":[{"id":1,"title":"Aの比較","selfCharacterId":1,"opponentCharacterId":null,"opponentCategory":null,"selfState":null,"targetCount":1,"createdAt":"2026-12-02T14:48:28Z","updatedAt":"2026-12-02T14:48:28Z"}],"count":1,"total":1}
```

- **応答の並び**＝相手は Tier の並び（`pro` → `above` → `equal` → `below`）→ `position` → `id`。項目はグループの並び（`can` → `cannot`）→ `position` → `id`。軸は `position` → `id`。評価は `targetIndex` の昇順。**評価の `targetIndex` は応答の `targets` の並びでの添字**である（本文の添字ではない）。⇒ 受け取った中身をそのまま PUT へ送れる（`TestCreateReplace_NormalizeAndRoundTrip`）。
- 子の配列は空でも `[]`（`null` にしない）。

**エラー契約の全行**（5 経路共通。`internal/api/playercompare/handler.go`）

| 状況 | 応答 |
|---|---|
| 利用者が決まらない | 428 `current_user_required`（副作用の前に判定） |
| `:id` が正の整数でない | 400 `invalid_id` |
| 本文を JSON として読めない（POST ・PUT） | 400 `invalid_request`（タグと同じ） |
| 検査で落ちる（POST ・PUT。§1-3） | 400 `validation_failed`（`details.validations.issues[]`） |
| 記録が無い ・**他の利用者の記録**（GET ・PUT ・DELETE） | 404 `not_found`「プレイヤー比較の記録が見つかりません」。**2 つは本文まで同じ応答**（`TestOtherUsersSessionIs404`） |
| その他 | 500 `internal_error` |

**持たせなかった分岐**

- 403 は無い（他の利用者の記録は 404 で「無い」と同じに見せる）。409 は無い（版を持たない）。
- 一覧は他の利用者の記録を 1 件も含まない（`total` も数えない）。一覧の query の不正な値は 400 にしない。
- PUT は検査を先に行う。⇒ 他の利用者の id に検査で落ちる本文を送ると 404 ではなく 400 になる（存在の有無は検査の後に分かる。`TestUserScope_NotFound`）。`DES-002` §4.2 に順を書くかは設計卓に委ねる。
- ゴミ箱 ・戻す経路 ・CSV の入出力 ・集計の経路は無い。

### 1-3 `VAL-PC01`〜`VAL-PC06` の as-built ⇒ `DES-006`（新しい節）

| コード | as-built | field の例 | 重さ |
|---|---|---|---|
| `VAL-PC01` | `tier` が `pro` ・`above` ・`equal` ・`below` のどれか（相手ごとに必須）。**`groupKind` が `can` ・`cannot` のどれか**（§2-1） | `targets[0].tier` ／ `targets[0].items[1].groupKind` | ERROR |
| `VAL-PC02` | 自由入力の欄がそれぞれ **2000 字**（コードポイント）以内。対象＝`title` ・`opponentCategory` ・`selfState` ・相手の `name` ・`externalId` ・`state` ・項目の `text` ・軸の `name` ・評価の `text` | `title` ／ `axes[0].values[0].text` | ERROR |
| `VAL-PC03` | `selfCharacterId` ・`opponentCharacterId`（送ったときだけ）が在るキャラ。0 以下も無いとみなす | `selfCharacterId` | ERROR |
| `VAL-PC04` | 項目の `text` ・軸の `name` が空でない（空白だけも空とみなす） | `targets[0].items[0].text` ／ `axes[0].name` | ERROR |
| `VAL-PC05` | 相手 **20** 人以内 ／ 軸 **20** 本以内 ／ 項目は相手 1 人の 1 グループにつき **50** 件以内。**超えたらほかの検査を走らせずに返す**（相手 ・軸の超過を先に見て、それが無ければ項目を見る。値域の外のグループも数える。issue の順は決まっている＝正典の 2 グループ → 値域の外を辞書順） | `targets` ／ `axes` ／ `targets[3].items` | ERROR |
| `VAL-PC06` | 評価の `targetIndex` が必須 ・同じ本文の相手の範囲内（0〜相手の数−1）・同じ軸の中で同じ相手を 2 回指さない | `axes[0].values[1].targetIndex` | ERROR |

- 文は日本語（例「Tier は pro ・above ・equal ・below のいずれかである必要があります(現在: "great")」「軸の名前は空にできません」）。応答は既存の 400 `validation_failed`。
- 上限の値の正本＝`internal/model/input_limits.go`（`MaxPlayerCompareTextLength` ・`MaxPlayerCompareTargets` ・`MaxPlayerCompareItemsPerGroup` ・`MaxPlayerCompareAxes`）。写し＝`web/src/constants/input-limits.ts`（`input_limits_sync_test.go` が一致を見る）。
- **画面の訳（`errors.val.VAL-PC0x`）は足していない**（画面が無い。画面のサブで足す）。
- 境目のテスト＝`internal/service/playercompare/service_test.go` の `TestValidation_Boundaries`（2000／2001 ・20／21 ・50／51 ・知らない値 ・無いキャラ ・空白だけ ・targetIndex の欠け ・範囲外 ・負 ・重複）。

### 1-4 利用者の削除の as-built ⇒ `DES-002` §4.2 の `deletion-preview` の行 ・§8 の利用者の削除 ・`DES-005` §5.16

- **件数の口**（`GET /api/users/:id/deletion-preview`）の応答に `playerCompareSessions`（その人の記録の件数。子の行は数えない）を足した。応答は `{ "tags", "myCombos", "presets", "playerCompareSessions", "deletable", "reason" }`。実 DTO（使い捨ての DB で `curl`）＝`{"tags":3,"myCombos":0,"presets":0,"playerCompareSessions":1,"deletable":true,"reason":null}`。
- **消す順**（`internal/service/user/delete.go` の `Delete`）＝居るか → 拒む条件 → **記録の口が配線されているか（無ければスナップショットの前に誤り）** → スナップショット → tx → 拒む条件をもう一度 → 件数 → プリセット（キャッシュのキー → 別名 → 本体）→ タグ（`combo_tags` → 本体）→ **他プレイヤー比較の記録（評価 → 項目 → 相手 → 軸 → 記録）** → 利用者 → Commit → ログ（`player_compare_sessions` の件数を足した）。`users` からの CASCADE は二重の保険。
- **他の利用者の記録は残る**（`snapshotOthers` に 5 表を足し、既存の全テストが見る）。
- 記録の口（`usersvc.Deps.PlayerCompareRepo`）が nil なら、件数の口も削除も誤りを返す（数えずに返さない ・記録を残して利用者の行だけを消さない）。生成時に `depcheck` が警告する。
- **確認ダイアログ**（`web/src/features/user/UserDeleteConfirmDialog.tsx`）＝今の件数の文（`user.delete.counts`）は変えず、**その下に別の段落を 1 つ足した**（`data-testid="settings-user-delete-player-compare"` ・キー `user.delete.playerCompare` ・**0 件でも出す**）。文＝ja「プレイヤー比較の記録 {{sessions}} 件も消えます。」／ en「{{sessions}} player comparison records will also be deleted.」／ zh-Hans「其他玩家对比记录 {{sessions}}个也将被删除。」／ zh-Hant「其他玩家比較記錄 {{sessions}}個也將被刪除。」／ ko「플레이어 비교 기록 {{sessions}}개도 삭제됩니다.」（zh ・ko は `locale-merge.mjs` で入れた）。

### 1-5 列挙の同期の型 ⇒ `SUPP-001` のディレクトリ ・（任意）`architecture-patterns`

- Go＝`internal/model/player_compare.go`（`PlayerCompareTier*` ・`PlayerCompareTiers` ・`PlayerCompareGroup*` ・`PlayerCompareGroups` ・並びの位置の関数）。TS＝`web/src/constants/player-compare.ts`（`PLAYER_COMPARE_TIERS` ・`PLAYER_COMPARE_GROUP_KINDS`）。API の型＝`web/src/types/player-compare.ts`。
- **同期は `check-enum-sync.sh` ではなく Go のテスト**（`internal/model/player_compare_sync_test.go`＝TS を読んで値と並びを突き合わせる）。理由は §3-2-5。
- 新しいパッケージ＝`internal/repository/playercompare` ・`internal/service/playercompare` ・`internal/api/playercompare`。⇒ `SUPP-001` §5.2 のディレクトリへ足してほしい。

---

## §2 契約・設計に反する独自判断

### 2-1 `groupKind` の値域の検査を `VAL-PC01` に入れた（指示書 §4.3 の表は `VAL-PC01` を「`tier` が 4 つの値のどれか」とだけ書く）

- **何に反したか**＝指示書 §4.3 の `VAL-PC01` の定義（tier だけ）。§9.1「`VAL-PC01`〜`06` 以外の番号を使うこと」は推測で進めてはいけない事項。
- **なぜ**＝`groupKind` の値域を検査しないと、知らない値が DB の `CHECK` に当たって 500 になる。6 つの番号はどれも値域の検査を受け持たず（PC02〜06 は字数 ・キャラ ・空 ・件数 ・参照）、新しい番号は使えない。⇒ 同じ「列挙の値域」の検査として `VAL-PC01` に入れた。
- **実装**＝`internal/service/playercompare/service.go` の `CodePC01Enum` の godoc と `validate` の項目の検査（field `targets[i].items[j].groupKind`）。テスト＝`TestValidation_Boundaries` の「groupKind が知らない値」。
- **裁定**＝受理なら `DES-006` の `VAL-PC01` を「tier ・groupKind の値域」と書く。却下なら新しい番号を払い出してほしい（差し替えは定数 1 つとテストの期待値）。

### 2-2 新しい 5 表を前進の検査（`forward_compat_v010_test.go`）の表の一覧へ足していない（`SUPP-001` §5.5.2「利用者の行を持つ表を新しく作ったら、前進の検査の表の一覧へ足す」）

- **何に反したか**＝`SUPP-001` §5.5.2（`CHANGE-243`）の上の 1 文。
- **なぜ**＝前進の検査の始端は v9（v0.1.0）固定で、5 表は v9 に存在しない。`checkForwardCompat` は前の指紋が空の表を赤にする（`internal/infra/migration/forward_compat_v010_test.go:479-484`）ので、一覧へ足すと必ず赤になる。⇒ 今の検査の形では規則を満たせない（設計間の不整合。レビュー 中-3 も同じ判定）。
- **実装**＝一覧は変えていない。代わりに v17 → v18 で既存の全表 ・全行が不変であることと、v18 → v17 の down の往復を `TestRun_M6701_PlayerCompareTables` が見る。
- **裁定**＝(a) 規則に「始端に存在しない表は対象外（始端を足すまで）」を書く ／ (b) 始端を足す（v17 等）サブを立てる ／ (c) followup `forward-compat-table-coverage-guard` の「スキーマの全表＝一覧 ∪ 除外リスト」のテストを立て、5 表を除外の理由つきで載せる。**本サブは閉じていない**（§4-1 に原稿）。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点（2026-12-02・Plan の問い。選択式で問うた）

| # | 問い | 開発者の回答 |
|---|---|---|
| §9.4-1 | 保存の形 | 丸ごと保存（推奨＝設計卓の推しと同じ） |
| §9.4-2 | 上限 | 設計卓の推しの数＝相手 20 ・項目 50（1 人の 1 グループ）・軸 20 ・2000 字 |
| §9.4-3 | Tier の綴り | `pro` ・`above` ・`equal` ・`below`（グループは `can` ・`cannot`） |
| 追加 | 確認ダイアログの件数の出し方 | 別の 1 行（新しいキー ・0 件でも出す ・今の文は変えない）。今の文は Vitest と E2E が一字一句で比べているため、組み込むと両方の期待値が変わることを示して問うた |

### 3-2 推測で進めた点（指示書 §9.2）

1. 名前＝マイグレの stem `create_player_compare` ・パッケージ `playercompare` ・経路の前置き `/api/player-compare`（`/compare` はコンボ比較）・テスト `migrate_m6701_test.go` 等。
2. 任意の文字列の欄の空文字は NULL で保存。項目の文 ・軸の名前は生のまま（空白を剥がさない）。
3. 一覧の query の不正な値は無視（コンボの一覧と同じ）。
4. キャラへの外部キーは `ON DELETE` を付けない（`combos.character_id` と同じ。キャラは消える前提の無いマスタ）。
5. **定数名に `Category` ・`Status` ・`Type` ・`Code` を含めない**（Plan では「`Type` を含めて `check-enum-sync.sh` に拾わせる」と書いたが変えた）。`"below"` が `web/src/features/combo/components/CollapsibleFieldset.tsx` に別の意味で在り、拾わせると散在の数え上げがベースラインを 1 つ超える誤検出になるため。同期は Go のテストで見る（`.claude/rules/enum-sync.md` の「`check-enum-sync.sh` が見ない値の同期」の型）。
6. API の型は指示書 §2.1 のとおり `web/src/types/player-compare.ts` に置いた（今ある他の機能は `features/<x>/types.ts` に置くものが多い。画面のサブで動かすかは自由）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 followup `forward-compat-table-coverage-guard` の更新（既存行の更新。§2-2）

- **原稿**＝状態欄に「【2026-12-02 `M67-01`】**閉じなかった**。表を足すサブ（000018＝5 表）が来たが、5 表は始端 v9 に存在せず一覧へ足せない（足すと `checkForwardCompat` が前の指紋 0 件で赤）。閉じる形＝§2-2 の (a)〜(c) のどれかを設計卓が選ぶ。送り先の候補＝次にマイグレで表を足すサブ（`M54` の残り＝`000019` 以降）か、改善レーン」を足す。
- 根拠＝`internal/infra/migration/forward_compat_v010_test.go:479-484`（前の指紋が空なら赤）・`TestRun_M6701_PlayerCompareTables`（代わりの守り）。

### 4-2 新規の followup 候補: `debug-users-comment-stale-since-m61-01`

- **何が起きるか**＝`internal/api/debug/users.go:19` の「★本番には利用者の削除が無い(tags / presets が ON DELETE CASCADE のため＝M22-02)」は、`M61-01` で本番の `DELETE /api/users/:id` が入った時点で失効している（本サブの前からの失効。本サブの差分ではない）。
- **根拠**＝同ファイル:19 ・`internal/api/user/routes.go`（本番の DELETE）。
- **割付の候補**＝改善レーン（コメント 1 行。テストは要らない）。新規登録。
- 本サブで直さなかった理由＝本サブの変更が失効させたものではなく、スコープの外の既存行の是正であるため（本サブで失効させた 11 か所は直した＝レビュー 高-1 の 5 か所 ＋ 同型の掃き出しの 6 か所）。

### 4-3 `check-code-doc-refs.sh` の ALLOW の 6 行を消す（受理の手番で）

- `VAL-PC01`〜`06` の 6 行（「DES-006 へ足したらこの行を消す」）。`DES-006` へ足した手番で消してほしい。

### 4-4 開発者の手動確認（指示書 §7.1-4）

- 開発者が (a)〜(c) を確かめ、すべて OK（2026-12-06。(c) の古い版〔v17〕のバックアップのリストアを含む。完了報告 §6）。
- 開発者がたどる手順は完了報告 §6.1 に載せた（2026-12-03 追補）。

### 4-5 観察: 着手前から赤い E2E（既知。新しい §J は要らない）

- `m56-05-inline-edit-compact.spec.ts:199`（幅 1280）が基準値（着手基点 `0af9dfa`）で既に赤く、段 (ii) でも同じ 1 本だけが赤。followup `m56-05-width-1280-overflow-40px` の件。

### 4-6 不採用にしたレビュー指摘（低 1 件）

- **低-2**（en の `user.delete.playerCompare` が単複を区別しない）＝不採用。複数形キー（`_one` 等）は `web/src/locales/locales.test.ts` が禁じており、既存の `user.delete.counts` も単複を分けていない形に揃えた。

### 4-7 `code-facts.md` ・`docs-map.md` は再生成していない（指示書 §7.4）

- 新しい 5 経路と `deletion-preview` の応答のキーは `code-facts.md` に載っていない（`check-derived-docs.sh` は陳腐化疑いを出す＝情報提供）。

---

## §5 参考（触れていない＝不変の証跡）

- `migrations/000001`〜`000017` ・`internal/migrationpin/applied.sha256` の既存行＝不変（`TestAppliedMigrations_SHA256Pinned` 緑。`sha256sum -c` で 000018 の 2 行も OK）。
- 今ある表＝v17 → v18 で全表 ・全行が不変（`TestRun_M6701_PlayerCompareTables`）。
- `go.mod` ・`web/package.json` ・`docs/design/` ・`followup-backlog.md`＝`git diff --stat 0af9dfa` に出ない。
- CSV の入出力（`internal/service/comboio`）・バックアップ（`internal/service/backup`）＝`git diff --stat 0af9dfa` に出ない。
- 利用者の削除の今の件数の文 `user.delete.counts`（5 言語）と、それを比べる Vitest ・E2E の期待値＝不変。
- 常設の golden（`SUPP-001` §5.5.10）＝期待値の更新なし。段 (ii) の全数で緑。
- 段 (ii)＝Go（debug タグ）EXIT=0 ・FAIL 0 ／ Vitest 339 files ・4962 tests ／ E2E 665 passed ・1 failed（§4-5 の既知の 1 本。基準値と同じ）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-003`＝5 表の節（§1-1 の列 ・型 ・制約 ・索引 ・`position` の意味 ・持たない列 ・上限を CHECK に置かない理由）・ER 図（`users` ・`characters` から）・§3.10 の利用者の削除の意味に「他プレイヤー比較の記録も消える」。
- [ ] `DES-002` §4.2＝`/api/player-compare/sessions` の 5 行（§1-2 の本文 ・応答 ・並び ・誤り ・持たせなかった分岐）／ `deletion-preview` の行に `playerCompareSessions` ／ 428 の対象の経路の一覧（§7 の注記「利用者のスコープを持つ 20 経路」）に 5 経路を足す。
- [ ] `DES-002` §8＝利用者の削除の消す順に「他プレイヤー比較の記録」（タグの後 ・利用者の前）と「記録の口が無ければスナップショットの前に止める」。
- [ ] `DES-006`＝`VAL-PC01`〜`06` の節（§1-3。`VAL-PC01` の範囲は §2-1 の裁定どおり）。
- [ ] `DES-005` §5.16（設定の画面の利用者の削除の確認）＝件数の文の下に「プレイヤー比較の記録 N 件も消えます。」の 1 行（0 件でも出す）。※指示書の CHANGE 欄には無いが、画面の文言が 1 行増えたため。
- [ ] `SUPP-001` §5.2＝`internal/{repository,service,api}/playercompare` ／ §5.5.2＝§2-2 の裁定。
- [ ] マイグレ＝`000018` を消費（着手時に disk の末尾 `000017` を実査して払い出しどおり使った）。ボード §2.2 の「次に払い出す番号」は `000019`。
- 番号は起票時に registry で採番。

---

## §7 教訓（retrospective 行き）

> 親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **「何が消えるか」「誰のスコープか」を列挙するコメントは、仲間が 1 つ増えると一斉に失効する。** 本サブは実装を正しく足した一方で、列挙のコメントを 11 か所（godoc ・パッケージの doc ・画面の doc）取りこぼし、レビューが「高」で拾った。⇒ 既存の集合（タグ ・プリセット）へ仲間を足すサブは、集合の名前を並べた行（`タグ・プリセット` 等）を `grep` で全数拾ってから完了とする（`E-118` の全数 grep と同型。走査は Go と TS の両方）。
- **列挙の同期の検査が汎用の英単語を誤って拾う値（`below` 等）は、名前で検査の対象から外し、Go のテストで同期を見る方が安全。** 検査に拾わせるために名前を寄せると、散在の数え上げのベースラインが誤検出で上がる。
