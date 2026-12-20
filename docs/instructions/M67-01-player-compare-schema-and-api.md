# 指示書 M67-01: プレイヤー比較のスキーマと API（利用者の削除への組み込みを含む）

| 項目 | 内容 |
|------|------|
| 文書ID | M67-01 |
| バージョン | 1.0.0 |
| 推奨モデル | 高精度実装（新しい表 5 本 ・忠実な down ・利用者スコープの API ・利用者の削除との整合。実モデルはセッション起動時に開発者が選ぶ＝`docs/process/model-upgrade-ops.md` §0） |
| Plan Mode | **必須**（スキーマ ・API 契約の追加＝`AGENTS.md` §9。§3.3 の実査結果と §9.4 の決めごとを示し、開発者の承認を得てから実装に入る。**★§9.3 の撤退条件に当たったら、Plan の段で止めて報告する**） |
| 型 | 通常（マイグレ ＋ バックエンド ＋ 利用者の削除の確認ダイアログの 1 行 ＋ テスト）。**スキーマ変更あり（新しい表 5 本 ・今ある表は変えない）＝開発者の承認済み**（`D-1426`）。**マイグレ `000018` を払い出す** |
| CHANGE | **要る**（`DES-003` 新しい表 ・ER 図 ・§3.10 ／ `DES-002` §4.2 の新しい経路 ・§8 利用者の削除 ／ `DES-006` 新しい検査 `VAL-PC01`〜`VAL-PC06` ／ `SUPP-001` のディレクトリ。**設計卓が受理の手番で起票＋同時反映する**。製造は設計伝達レポート §1 に as-built を書く） |
| 機械レビュー | 必須。チェックリスト＝`docs/instructions/reviews/M67-01-review-checklist.md` |
| 参照してよい先行資料 | `docs/progress/M67-RESEARCH-01-report.md`（突き合わせ ・表の案 ・壊れうる面）・`docs/progress/M61-01-completion-report.md`（利用者の削除）（**★他サブの指示書・チェックリストは含めない**＝D-217） |
| 並列性 | `M66-01`（セットプレイの編集 ・確定反撃 ・ゲームパッド）・改善レーン 束 15 と並列可。**来週の `M54` の残りもマイグレを使う見込み**＝本サブが `000018`、`M54` は `000019` 以降（設計卓が払い出す）。**★束 15 が先に main に入っていたら、マージの前に CI の「呼ばれない検査」の段を手元で回す**（playbook §4.80 規約 3） |
| 依存 | `M61-01`（利用者の削除。済み） |
| 想定所要時間 | 300〜480 分 |
| 作成者・作成日 | 設計担当 Claude（設計卓・フェーズ5 の 10 代目）/ 2026-12-01 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-12-01 | 初版（`D-1426`）。上位＝`M67-overview` 0.5.0。開発者の決定（`D-1424` ・`D-1425`）とスキーマの承認（`D-1426`）を §1.1 に記した |

---

## 1. 背景と目的

### 1.1 背景（開発者の決定）

他プレイヤー比較＝他のプレイヤーのリプレイを観察し、相対の位置（Tier）ごとに「この相手が自分よりできていること ／ できていないこと」を書き並べる専用画面（設計メモ `docs/human-notes/future-notes/combmgr-player-comparison-design.md` ・`-resolution.md`。`M67-RESEARCH-01` で今のアプリと突き合わせた）。本サブは**データと API だけ**を作る（画面は `M67-02` ・`M67-03`）。

| # | 決定 | 出典 |
|---|---|---|
| 1 | フェーズ5 で作る | `D-1424` |
| 2 | **記録（セッション）は利用者ごと**（タグと同じ型。他の利用者の記録は一覧に出ず、開けない。利用者を消すと一緒に消える） | `D-1424` |
| 3 | **セッションは確認して物理削除（ゴミ箱なし）・版の楽観排他を持たない**（後の保存が勝つ） | `D-1424` |
| 4 | **Tier＝4 段**（プロ ／ 1 つ上 ／ 同格 ／ 1 つ下。並びはこの順） | `D-1425` |
| 5 | **CSV の入出力に入れない**（バックアップ＝DB の丸ごとの複製には何もせず入る）。**保存は生**（名前 ・ID を隠すのは書き出しの時＝`M67-02`） | `D-1425` |
| 6 | **スキーマ＝下の §4.1 の 5 表**（今ある表は変えない ・細部の列名は Plan で変わりうる） | `D-1426`（開発者の承認） |

### 1.2 目的（本サブで作るもの）

| # | 作るもの |
|---|---|
| 1 | **マイグレ `000018`**（新しい表 5 本 ・忠実な down）（§4.1） |
| 2 | **API**（一覧 ・作る ・取る ・保存する ・消す。利用者スコープ）（§4.2） |
| 3 | **検査 `VAL-PC01`〜`VAL-PC06`**（§4.3） |
| 4 | **利用者の削除への組み込み**（明示の削除 ・件数の口 ・確認ダイアログの 1 行）（§4.4） |

### 1.3 このサブで作らないもの（スコープ外）

- **画面**（一覧 ・編集 ・PC の表 ・スマホのカード ・ヘッダのナビ ・コピー ・マスク）＝`M67-02` ・`M67-03`。
- **CSV の入出力 ・ゴミ箱 ・版の楽観排他 ・N 件目標**（開発者が持たないと決めた）。
- 集計 ・分析 ・ハイライト（設計メモの中核＝機械は分析しない）。

---

## 2. 成果物

### 2.1 作成・変更するファイル（見込み）

| 面 | 見込み（**§3.3 で確かめる**） |
|---|---|
| マイグレ | `migrations/000018_create_player_compare.up.sql` ・`.down.sql`（名前は推測。層 A＝`_data_` を付けない）・`internal/migrationpin` の固定の表 |
| バックエンド | `internal/model`（Tier の定数 ・型）・`internal/repository/playercompare`・`internal/service/playercompare`・`internal/api/playercompare`（パッケージ名は推測）・ルート ・`internal/service/user/delete.go`（明示の削除 ・件数） |
| フロント | `web/src/constants/`（Tier の定数＝同期）・API の型（`web/src/types/`）・**利用者の削除の確認ダイアログの件数の 1 行**（`features/user/UserDeleteConfirmDialog.tsx` ・ロケール 5 言語） |
| テスト | マイグレの契約（up ・down ・利用者の行を仕込んだ前後）・リポジトリ ・サービス ・ハンドラ（httptest）・利用者の削除（件数 ・消えること ・他の利用者の記録が残ること）・Tier の同期 |

### 2.2 変更しないもの（原則）

今ある表 ・`migrations/000001`〜`000017` ／ `docs/design/` ／ `docs/handover/`（**★`followup-backlog.md` は 1 文字も編集しない**＝`D-838`）／ `go.mod` ・`web/package.json`（新しい依存なし）／ CSV の入出力 ・バックアップ ・リストアの作り ／ ブラウザストレージ ／ 画面（確認ダイアログの 1 行を除く）。

### 2.3 例外条項

- **常設の golden**（`SUPP-001` §5.5.10＝**見出しを `grep` で確かめる**）。利用者の削除の確認ダイアログ ・件数の口の golden が在るなら、プレイヤー比較の件数の差だけが出るのが正しい。ほかは差 0（§3.3-6 で名指しする）。

---

## 3. 前提条件

> 文書ID ⇄ 実パスの正は `docs/handover/docs-map.md`（自動生成）。

### 3.1 必読ドキュメント

| 文書 | 節 | なぜ |
|---|---|---|
| `AGENTS.md` | §4 ・§5 ・§6 ・§9 ・§10 | 規約 ・列挙の同期 ・Plan Mode |
| `docs/design/03-data-model.md`（`DES-003`） | §1.2 命名 ・§3.6 ・§3.7 タグ（利用者スコープの型）・§3.10 users | 表の置き方 |
| `docs/design/02-architecture.md`（`DES-002`） | §4.2（`grep -n '/api/tags' docs/design/02-architecture.md` 等で行を引く）・§8 利用者 ・利用者の削除 ・`RequireUserID`（428） | API の型 |
| `docs/design/06-validation.md`（`DES-006`） | §1 の書式 ・文字数の上限の型（`VAL-C22` 〜 `VAL-C25` ・`VAL-S11`） | 検査の型 |
| `docs/design/supp-001-detailed-design.md` | §5.2 ディレクトリ ・マイグレの規約（§5.5.4 ほか） | 置き場 ・マイグレ |
| `docs/progress/M67-RESEARCH-01-report.md` | §3.1 ・§3.4 ・§6 | 表の案 ・壊れうる面 |
| `docs/process/rules-work-map.md` | §1.1 の製造の行 ／ §2 | 回すテストの段 |

### 3.2 参照不要

**本書と §3.1 の文書以外の指示書 ・チェックリストを参照しないこと**（**D-217**）。

### 3.3 着手前の確認（Plan Mode 必須）

1. **disk の末尾のマイグレ**＝`migrations/` の最大が `000017` であること（`D-293`＝違えば自採番せず設計卓へ再請求）。
2. **利用者スコープの今の型**＝タグの表 ・リポジトリ ・サービス ・ハンドラ（`RequireUserID` ・他の利用者の行を 404 にする所）を、新しい表の写し元として Plan に示す。
3. **利用者の削除の今の作り**＝`internal/service/user/delete.go` の明示の削除の順 ・件数の口 ・消す前のスナップショット ・確認ダイアログの文言。プレイヤー比較を足す場所を示す。
4. **保存の形**（§9.4-1）＝丸ごと保存（セッションの中身を 1 回で置き換える）か、部品ごとの API か。画面（`M67-02`）が使いやすい形を案に並べる。
5. **マイグレの契約テストの型**（000016 ・000017 の契約テスト ・`forward_compat_v010_test.go` ・`internal/migrationpin`）。
6. **既存のテストの前提**＝利用者の削除の Go ・Vitest ・E2E（`m61-01-user-delete`）・常設の golden を名指しする（`E-931` ・`E-933`）。
7. **段 (ii) の基準値。** **★基準値は編集を始める前に取り終える**（`E-934` ・`E-1013`）。全数の E2E は単独で、時間の上限を長くとる（`E-976` ・`E-990`）。

---

## 4. 詳細仕様

### 4.1 スキーマ（マイグレ `000018`・開発者の承認済み＝細部の列名は Plan で変わりうる）

| 表 | 列 | 外部キー ・制約 |
|---|---|---|
| `player_compare_sessions`（記録＝主題部） | `id` ／ `user_id` NOT NULL ／ `title` TEXT NULL ／ `self_character_id` NULL ／ `opponent_character_id` NULL ／ `opponent_category` TEXT NULL（自由入力）／ `self_state` TEXT NULL（当時の自分の状態）／ `created_at` ／ `updated_at` | `user_id`→`users(id)` ON DELETE CASCADE（二重の保険。利用者の削除は明示に消す＝§4.4）／ キャラ 2 つ→`characters(id)`。**相手キャラ ・カテゴリがどちらも空＝相手キャラ非依存** |
| `player_compare_targets`（比較する相手＝列） | `id` ／ `session_id` ／ `tier` TEXT NOT NULL ／ `name` ・`external_id` ・`state` TEXT NULL ／ `position` INTEGER NOT NULL（同じ Tier の中の並び） | `session_id` CASCADE ／ `tier` は `pro` ・`above` ・`equal` ・`below` の CHECK（値は推測。Plan で決める） |
| `player_compare_items`（既定 2 グループの項目＝列ごとの可変長リスト） | `id` ／ `target_id` ／ `group_kind` TEXT NOT NULL（`can`＝この相手が自分よりできていること ／ `cannot`＝できていないこと）／ `text` TEXT NOT NULL ／ `position` INTEGER NOT NULL | `target_id` CASCADE ／ `group_kind` の CHECK |
| `player_compare_axes`（カスタム軸＝全列共有の名前付き行。記録につき 1 グループ） | `id` ／ `session_id` ／ `axis_name` TEXT NOT NULL ／ `position` INTEGER NOT NULL | `session_id` CASCADE |
| `player_compare_axis_values`（軸 × 相手の評価） | `axis_id` ／ `target_id` ／ `text` TEXT NULL ／ PK `(axis_id, target_id)` | どちらも CASCADE。**空のセル＝行が無い（疎でよい）** |

- **持たない列**＝`version`（楽観排他なし）・`deleted_at`（ゴミ箱なし）。
- 索引＝一覧（`user_id` ・`created_at` 降順 ・`id`）と各子表の親 id。
- **down は忠実に**（5 表と索引を消すだけ。今ある表に触れない）。DDL のマイグレなので層 A（`_data_` を付けない＝`scripts/check-migration-license.sh`）。
- `internal/migrationpin` の固定の表に 1 行（既存の 000001〜000017 は変えない）。

### 4.2 API（利用者スコープ ・案。形は §9.4-1）

| 経路 | 中身 |
|---|---|
| `GET /api/player-compare/sessions` | 今の利用者の記録の一覧。**新しい順**（`created_at` 降順 ・`id` 降順）・`limit` ・`offset` ・`total`。絞り込みの query（自キャラ ・相手のカテゴリ ・Tier）は `M67-02` の Plan で決める ⇒ **本サブは自キャラの `self_character_id` だけ**を受ける（推測。Plan で示す）。各行は主題部 ＋ 相手の数 |
| `POST /api/player-compare/sessions` | 記録を作る（主題部 ＋ 中身を一緒に送れる形を推す） |
| `GET /api/player-compare/sessions/:id` | 記録 1 件の全部（主題部 ・相手 ・項目 ・軸 ・評価） |
| `PUT /api/player-compare/sessions/:id` | **丸ごと保存**（中身を置き換える ・後の保存が勝つ ・版は持たない）＝推し（§9.4-1） |
| `DELETE /api/player-compare/sessions/:id` | 物理削除（子も消える）。204 |

- **利用者**＝どの経路も `RequireUserID`（決まらなければ 428）。**他の利用者の記録は 404**（存在を漏らさない＝タグと同じ）。
- JSON は camelCase（`AGENTS.md` §4）。Tier は文字列の列挙（`internal/model` の定数 ＋ `web/src/constants/` の同期）。
- 保存は生（名前 ・ID をサーバーで隠さない）。

### 4.3 検査（`VAL-PC01`〜`VAL-PC06`＝設計卓が予約した。`DES-006` には受理の手番で足す）

| コード | 中身（案。上限の数は Plan で示す） |
|---|---|
| `VAL-PC01` | `tier` が 4 つの値のどれか（相手ごとに必須） |
| `VAL-PC02` | 自由入力の欄の文字数の上限（`title` ・`opponent_category` ・`self_state` ・`name` ・`external_id` ・`state` ・`text` ・`axis_name`。`VAL-C22` 系と同じ 2000 字を推す） |
| `VAL-PC03` | `self_character_id` ・`opponent_character_id` が在るキャラ |
| `VAL-PC04` | 項目の `text` ・軸の `axis_name` が空でない（空の行は保存しない） |
| `VAL-PC05` | 件数の上限（相手 ・項目 ・軸の数。DoS 避け ・数は Plan で示す） |
| `VAL-PC06` | 評価の `axis_id` ・`target_id` が同じ記録の中のもの（丸ごと保存なら、本文の中の参照の整合） |

- 応答は既存の 400 `validation_failed`（`issues[]`・field は本文の位置）。文はほかの `validation_failed` と同じ日本語（`M65-01` の `M-302`）。

### 4.4 利用者の削除への組み込み（`D-1424`）

- `internal/service/user/delete.go` の明示の削除に、その利用者のプレイヤー比較の記録（子を含む）を足す（CASCADE は二重の保険）。**消す前のスナップショット**の今の型はそのまま。
- **件数の口**（`GET /api/users/:id/deletion-preview`）に記録の件数を足す。**確認ダイアログ**に「プレイヤー比較の記録 N 件」の 1 行（5 言語）。
- **他の利用者の記録は残る**。

### 4.5 破壊確認

- (1) §4.2 の「他の利用者の記録は 404」を一時的に外すと、ハンドラのテストが赤になる。
- (2) §4.4 の明示の削除を一時的に外し、CASCADE も効かない形（テストの中で外部キーを切る 等）にすると、利用者の削除のテストが赤になる（件数の口のテストも）。
- (3) down を一時的に壊す（1 表を消さない）と、マイグレの契約テストが赤になる。
- **必ず戻し、`git status --short` を貼る。**

---

## 5. テスト要件

| 対象 | テスト |
|---|---|
| マイグレ | up ・down の往復で全表 ・全行が一致（利用者の行を仕込んだ v17 から）・層 A の検査 ・`migrationpin` |
| Go | リポジトリ（一覧の並び ・`total` ・子の読み書き ・丸ごと保存の置き換え）・サービス（`VAL-PC01`〜`06` ・利用者スコープ）・ハンドラ（httptest＝正常系 ・428 ・他の利用者の 404 ・400 ・削除の 204）・利用者の削除（件数 ・記録が消える ・他の利用者の記録が残る） |
| Vitest | Tier の定数の同期（Go の定数と突き合わせる型＝`target_type_sync_test.go` を写す）・確認ダイアログの件数の 1 行 |
| E2E | `m61-01-user-delete` を段 (i) で回す（件数の 1 行が増えても緑か）。新しい E2E は画面のサブで |
| 全数 | **段 (ii)**（Go の全数 ・debug タグ ・Vitest ・E2E） |

---

## 6. レビュー観点（別ファイル参照）

機械レビューは `docs/instructions/reviews/M67-01-review-checklist.md` に従う。

---

## 7. 完了条件（Definition of Done）

### 7.1 機能要件

1. **§1.2-1〜4。**
2. **今ある表 ・`000001`〜`000017` ・CSV の入出力 ・バックアップ ・リストアの作り ・画面（確認ダイアログの 1 行を除く）を変えていない。新しい依存なし。**
3. **§4.5 の破壊確認がある。**
4. **開発者の手動確認**＝(a) 使い捨ての DB で、利用者 A で記録を作り（API を `curl` 等で叩いてよい）、利用者 B からは一覧に出ず開けない ／ (b) 利用者 A を設定の画面から消すと、確認ダイアログに記録の件数が出て、消した後に A の記録が無い ／ (c) 古い版のバックアップ（000017 の時点）をリストアすると、起動で前進して新しい表が空で作られる（任意）。結果を完了報告に書く。

### 7.2 自己テスト結果（製造担当の責任範囲）

**段 (ii)**。**★テストの成否はコマンド自身の出力で判定し、出力を逐語で貼る**（`E-125`）。**貼って実行するコマンドは表ではなくコードブロックへ**（`E-126`）。**`go test` は `-count=1` を付ける。** E2E の絞り込みは `make e2e-only P=<パターン>`（`E-937`）。終了コードは打った直後に変数へ取ってから出す（`E-1014`）。

### 7.3 品質チェック

- `AGENTS.md` §4 ・§5 ・§10。`bash scripts/check-enum-sync.sh` ・`bash scripts/check-migration-license.sh` ・`bash scripts/check-import-order.sh` ・`bash scripts/check-browser-storage-keys.sh` ・`bash scripts/check-code-doc-refs.sh`（`VAL-PC01`〜`06` は `DES-006` にまだ無い ⇒ ALLOW 表に足すなら「`DES-006` に足したら消す」と書き、設計伝達レポートに書く＝`M65-01` と同じ）・`bash scripts/check-e2e-watch.sh` が緑。

### 7.4 ドキュメント

- **`docs/progress/progress-log.md` への追記**（`AGENTS.md` §8）。
- **本サブで `docs/progress/` へ新規に作った報告書を `bash scripts/check-md-emphasis.sh <path>...` へ渡す**（`D-761`）。
- **設計伝達レポート**（`/design_handover_report`）を作る。**★§1 に＝表の as-built（列 ・型 ・制約 ・索引）・API の as-built（経路 ・本文 ・応答 ・428 ・404）・`VAL-PC01`〜`06` の as-built（上限の数）・利用者の削除の as-built。§6 に CHANGE の原稿**（`DES-003` ・`DES-002` ・`DES-006` ・`SUPP-001`）。
- **`docs-map.md` は再生成しない**（設計卓が行う＝`D-979`）。

### 7.5 完了報告

`docs/progress/M67-01-completion-report.md`。**Plan の承認（§9.4）を引用する。**

---

## 8. 参照ドキュメント

| 文書（実パス） | 節 | 用途 |
|------|-----|------|
| `AGENTS.md` | §4 ・§5 ・§9 ・§10 | 規約 |
| `docs/design/03-data-model.md` | §1.2 ・§3.6 ・§3.7 ・§3.10 | 表 |
| `docs/design/02-architecture.md` | §4.2 ・§8 | API ・利用者 |
| `docs/design/06-validation.md` | §1 ・`VAL-C22`〜`25` | 検査 |
| `docs/progress/M67-RESEARCH-01-report.md` | §3 ・§6 | 突き合わせ |

---

## 9. 注意事項・判断に迷ったら

### 9.1 推測で進めてはいけない事項

- **今ある表を変えること。** `000017` 以前のマイグレを変えること。
- **CSV の入出力 ・ゴミ箱 ・版の楽観排他 ・集計の口を足すこと**（開発者が持たないと決めた ・設計メモの中核）。
- **保存の時に名前 ・ID を隠すこと**（保存は生）。
- **`VAL-PC01`〜`06` 以外の番号を使うこと。** マイグレの番号を自分で変えること。

### 9.2 推測で進めてよい事項（その旨を明示）

- **パッケージ ・型 ・テスト ・マイグレの stem の名前。** Tier の値の綴り。**★「推測」と書く。**

### 9.3 不明事項発見時の対応 ・撤退条件

**原則は「進めて報告する」**（`roles-and-routing` 共通原則 1）。

**★撤退条件**（Plan の段で当たったら、実装に入らずに報告して止める）：

1. **disk の末尾のマイグレが `000017` でない**（`D-293`＝設計卓へ再請求）。
2. **利用者の削除の作り（明示の削除 ・スナップショット ・件数の口）に、新しい表を足すと既存の利用者の削除の振る舞いが変わる口の変更が要る。** ⇒ 案を Plan に並べる。
3. **承認されたスキーマ（§4.1）で、画面のサブ（`M67-02`）が要る読み書きができない見込みが立つ**（例＝並びの列が足りない）。⇒ 列を足す案を Plan に並べる（スキーマの承認の範囲を超えるなら開発者に問う）。

### 9.4 Plan で開発者が決めること

| # | 決めること | 設計卓の推し（**推し。ただし指定ではない**） |
|---|---|---|
| 1 | 保存の形 | 丸ごと保存（`POST` ・`PUT` でセッションの中身を一度に送る。画面は手元で組み立てて保存する。版は持たない） |
| 2 | 件数の上限（`VAL-PC05`）と文字数の上限（`VAL-PC02`） | 相手 20 ・項目は相手 1 人の 1 グループにつき 50 ・軸 20 ／ 文字数は 2000 |
| 3 | Tier の値の綴り | `pro` ・`above` ・`equal` ・`below`（並び＝この順） |

---

## 10. 完了後の次ステップ

- **設計卓が受理し、CHANGE を起票＋同時反映する**（`DES-003` ・`DES-002` ・`DES-006` ・`SUPP-001`）。
- **`M67-02`（画面 PC ・コピー ・マスク）を発行する**（残る細部＝グループの削除の単位 ・相手のカテゴリの絞り込み ・Tier のフィルタ ・「なし」の記録 ・行と列の並べ替えは、その Plan で問う）。見た目は HTML のモックで開発者に問う。

---

## 11. 開発者への確認事項

§9.4 の 3 点（Plan の段）。§9.3 の撤退条件に当たったときの判断。

---

*以上、M67-01 製造指示書 v1.0.0。配置 `docs/instructions/M67-01-player-compare-schema-and-api.md`。プレイヤー比較のスキーマと API（利用者の削除への組み込みを含む）。*
