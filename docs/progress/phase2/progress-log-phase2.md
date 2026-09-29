# 進捗ログ（フェーズ2 期間・M8〜M12 ＋ フロント依存 CVE 一括解消）— アーカイブ

| 項目 | 内容 |
|------|------|
| 文書ID | PROGRESS-LOG-PHASE2 |
| 用途 | `docs/progress/progress-log.md` の L2673〜L3182（移設前 commit `389409f3`）を **1 字も書き換えずに** 移したもの（`/cleanup_docs` 2026-09-22・開発者指示＝`docs/progress/cleanup-report-20260922.md` Q1）。**★この時代の多くのサブは完了報告を持たず、本ファイルが唯一の記録である** |
| 行番号の対応 | **本ファイルの行 n ＝ 移設前 `progress-log.md` の行 n＋2661**（逆に、歴史記録中の `progress-log.md:NNN`〔NNN が 2673〜3182〕は本ファイルの行 NNN−2661）。**★本表の行数を変えないこと**（式がずれる） |
| 更新 | **凍結。追記しない。** 新しいサブの索引行は `docs/progress/progress-log.md` へ書く。見出しの ID は `scripts/check-progress-log-index.sh` が本ファイルも走査して照合する |

---

## フェーズ 2

### M8-01: moves フレームデータ列追加マイグレーション（8列）+ model / DTO / GET 反映（2026-06-12、指示書 `M8-01-moves-frame-columns-migration.md` v1.1.0）

CHANGE-022 v0.3.0 / CHANGE-025 で確定した moves 8列（`startup` / `active` / `total` / `on_hit` / `on_block` / `drive_gauge_decrease_guard` / `is_aerial` / `setup_only`）を DES-003 v1.17.0 §3.3 に従い加算的に追加。M8 はフェーズ2のゲートで後続 M9/M10 が本スキーマに依存する。`total` 算出・`properties` 正規化・CSV 取込・画面表示はスコープ外（M9 以降）。

- **実装サマリ**:
  - マイグレーション新規1組: `migrations/000013_add_moves_frame_columns.{up,down}.sql`。NULL 可6列は DEFAULT なしの単純 ADD COLUMN（既存行 NULL）、bool 2列は `INTEGER NOT NULL DEFAULT 0`（既存行 0/false 補完）。一時 DEFAULT・backfill なし（CHANGE-025、seed は M9 で再生成）。down は `DROP COLUMN`（逆順）。
  - Go モデル `internal/model/move.go`: 8フィールド追加。NULL 可6列は `*int`（既存パターン踏襲、`json:",omitempty"` camelCase）、bool 2列は `bool`（omitempty なし）。※`model.Move` は現状どこからもスキャン/構築されていないが指示書 §4.2 の明示要求で仕様整合のため追加。
  - リポジトリ `internal/repository/move/`: `listByCharacterSQL` の SELECT に8列追加、`MoveListItem` に8フィールド追加。NULL 可列は `sql.NullInt64`→`*int` 変換ヘルパ `nullInt64ToIntPtr` を新設、bool は NOT NULL のため直接 `&item.IsAerial` でスキャン（modernc が 0/1 INTEGER→bool を変換、問題なし）。
  - DTO `internal/api/move/dto.go`: `MoveResponse` に8フィールド追加 + `toMoveResponse` マッピング追加。レスポンスは追加のみ（既存フィールドの削除・改名・型変更なし）。
  - フロント型 `web/src/features/moves/types.ts`: `Move` interface に8フィールド追加（camelCase、NULL 可は `?: number | null`、bool は必須 `boolean`）。表示の追加なし（型の器のみ）。
  - 既存テスト追従: `isAerial`/`setupOnly` を必須 boolean としたため、Move を構築する既存テストフィクスチャ3件（`DuplicateRealtimeWarning.test.tsx` / `ModifiersEditor.test.tsx` / `VirtualController.test.tsx`）に `isAerial: false, setupOnly: false` を追加（型整合のための必須追従、挙動変更なし）。
- **§3.4 Plan Mode 着手前確認の結果**:
  - 次マイグレーション番号 = `000013`（最新 `000012`、想定どおり）。
  - 既存 moves スキーマに8列は未追加、DES-003 §3.3 と一致。
  - 既存 seed 行は nullable ADD COLUMN で NULL 存続、bool は DEFAULT 0。backfill 不要。
  - NULL 表現は既存方式（Go `*int`+omitempty、TS `?: number | null`）に揃えた。
  - `DROP COLUMN` は migration 000008（CHANGE-019）で実績あり = SQLite 3.35+ 確認、down.sql で使用可。
- **開発者への確認と実装判断**:
  - BOOLEAN 列の物理宣言を `INTEGER NOT NULL DEFAULT 0 -- BOOLEAN`（既存 `combos.is_draft` / `presets.is_builtin` と同慣習）とするか、指示書 §4.1 / DES-003 表記の `BOOLEAN ... DEFAULT false` とするかを質問 → **開発者回答: 既存慣習の `INTEGER ... DEFAULT 0`**。SQLite では両者機能的に等価だが、init_schema の方針（「BOOLEAN は INTEGER(0/1)」）と一貫させた。
  - down.sql 方式 = `DROP COLUMN`（テーブル再構築不要）。
  - DTO/モデルの NULL 表現 = 既存ポインタ方式（`*int` + omitempty）。
- **エンドポイントの差異（記録）**: 指示書は `GET /api/characters/{id}/moves` と記すが、実装は `GET /api/moves?character_id=N`（`internal/api/move/handler.go`）。論理的に同一の「キャラ別技一覧」であり、この実エンドポイントのレスポンスへ8フィールドを反映した。
- **自己テスト結果（§5.1 / §7.2）**:
  - `internal/infra/migration/migrate_test.go` に `TestRun_MovesFrameColumnsExist` を追加（up 適用後8列存在 + 既存 seed 行が NULL/0 補完）。
  - up/down 往復は一時テスト（golang-migrate `Steps(-1)`→`Steps(1)`）で down が8列を除去し既存列を保持・再 up で復元することを確認後、当該一時テストは削除。
  - `go test ./...` 全パス。`pnpm exec vitest run` = 81 ファイル / 439 テスト全パス。`pnpm tsc --noEmit` クリーン。
- **§5.2 実機確認（開発者責任範囲）**: シナリオA（コンボ一覧→詳細→編集の既存非破壊）はコンテナ制約のため開発者の最終確認に委ねる。製造担当はユニット/型/ビルド確認まで。
- **既知の制限**: 8列は値投入なし（既存 seed 行は新列 NULL / bool false）。実データ投入・`total` 算出・`properties` 正規化は M9 取込パイプラインで対応。

#### レビュー取り込み（`docs/progress/m8-01-review.md`、2026-06-12）

レビュー判定は **合格**（§9 重大指摘 0 件）。設計準拠性・API 整合性・スコープ規律はいずれも ◎ 評価。残る指摘は **テスト網羅の軽微 2 件（中）** のみで、回帰テストとして恒久化した。

- **（中・取り込み）down ロールバックの恒久テスト追加**: up/down 往復は実装時に一時テストで確認後に削除しており回帰テストが残っていなかった。`internal/infra/migration/migrate_test.go` に `TestRun_MovesFrameColumnsDownRollback` を新設。本番 `migration.Run` は Up のみのため、テスト内で golang-migrate インスタンスを直接構築（`iofs.New` + `sqlitemig.WithInstance` + `migrate.NewWithInstance`）し、`Up()`→8列存在→`Steps(-1)`→8列が `PRAGMA table_info` で消失 + 無関係列（`id`/`character_id`/`code`/`category`/`damage`/`properties`）残存→`Steps(1)` で復元、を検証。
- **（中・取り込み）GET レスポンスの新フィールドを JSON レベルでアサート**: `internal/api/move/handler_test.go: TestHandler_List_200` を拡張。レスポンスボディを `map[string]json.RawMessage` へ再デコードし、先頭アイテムに `isAerial`/`setupOnly`（常時出力の bool 2列）+ 既存キー `id`/`characterId`/`code`/`category` が存在することを確認。NULL 可6列は seed 行が全 NULL + omitempty のため JSON に現れないのが仕様どおりで、キー存在はアサートしない。
- **（低・非対応）チェックリスト v1.0.0 の陳腐化**（§1.1/§4.1 の `startup`/`total` = NOT NULL、§5 の暫定 DEFAULT 前提）: CHANGE-025 で撤回済み。**設計担当**がチェックリストを更新すべき事項で、本実装の判定には影響しない（実装側の変更なし）。
- **（低・非対応）指示書のエンドポイント表記**（`GET /api/characters/{id}/moves` → 実体 `GET /api/moves?character_id=N`）: レビュー §1.3 が既に**設計担当へ申し送り**済み。実装は実エンドポイントに正しく反映済みのため製造側の対応不要。
- **（低・非対応）Plan Mode 質問書ファイルの非永続化**: §7.5 が要求する開発者回答・実装判断は本ログ §開発者への確認 / §3.4 に統合済みで実害なし（レビューも明記）。対応不要。
- **検証**: `go test ./...` 全パス（新規2テスト含む）。フロント変更なしのため `pnpm` 系の再実行は不要。

---

## M8-02: Playwright E2E 基盤導入(2026-06-13)

### §3.4 Plan Mode 着手前確認の結果

| 確認項目 | 決定事項 |
|---------|---------|
| §3.4.1 spec 化対象 | `combo-crud.spec.ts` 1本(コンボ登録→詳細→編集→削除) |
| §3.4.2 testid 付与対象 | `combo-editor-draft-checkbox`(Radix Checkbox は labelable 非対応のため) |
| §3.4.3 webServer 起動方式 | dual webServer array + `reuseExistingServer: true`。`make e2e` 1コマンドで完結 |
| §3.4.4 DB 前提 | spec が自前でデータ作成・削除。seed 件数に非依存 |

### 導入内容

- **`@playwright/test` 1.60.0** を `web/` に追加。Chromium ダウンロード済み
- **`web/playwright.config.ts`**: `testDir: ./e2e`・`baseURL: http://localhost:5173`・dual `webServer`(backend 47318 + vite 5173・`reuseExistingServer: true`)・chromium プロジェクト
- **`web/e2e/combo-crud.spec.ts`**: 仮登録モードで seed 非依存の CRUD スモーク(登録→詳細確認→編集→削除)。1 テスト関数のシリアル実行
- **`web/e2e/tsconfig.json`**: playwright 型用の tsconfig(メイン tsconfig から除外済みの e2e ディレクトリ用)
- **`docs/design/testid-convention.md`**: test-id 命名規則・付与方針・付与済み一覧
- **`Makefile`**: `e2e` ターゲット追加(`cd web && pnpm e2e`)
- **`web/src/features/combo/components/ComboEditorBasicFields.tsx`**: `data-testid="combo-editor-draft-checkbox"` 付与(仮登録モード Radix Checkbox)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go test ./...` 全通過 | ✅ |
| `pnpm test -- --run` 全通過(81 ファイル / 439 テスト) | ✅ |
| 既存ユニットテスト非破壊 | ✅ |
| `make e2e` 実行確認 | ✅ (2026-06-13、1 passed / 3.9s) |

### §5.2 開発者ローカル実行確認

```
実行日: 2026-06-13
結果: PASS
備考: 1 passed (3.9s) — devContainer 再ビルド後にトラブルシューティング記録(下記問題3)の
      修正を適用して確認。
```

#### トラブルシューティング記録(2026-06-13)

開発者から `make e2e` が 30秒→60秒でタイムアウトする報告を受け原因調査・修正を実施した。

**問題1: webServer タイムアウト(30秒→60秒)**

- **根本原因**: L-04 ポートフォールバックにより、バックエンドが `config.toml` の
  `port = 47318` を起動時に 47319 に更新していた。一方 `playwright.config.ts` は
  `port: 47318` を固定値で持っていたため、バックエンドが 47319 でリッスンしているのに
  Playwright は 47318 を待ち続けてタイムアウト。
- **修正**: `resolveBackendPort()` を追加して起動時に `config.toml` から動的読取し
  (`vite.config.ts` の `resolveApiTarget()` と同パターン)、timeout を 30_000 → 60_000 に拡張。
  コミット `c2b13ca`。

**問題2: Chromium ブラウザ起動失敗**

- **根本原因**: devContainer の Dockerfile に Playwright の Chromium headless shell が
  必要とするシステムライブラリ(libnspr4 等 26 パッケージ)が含まれていなかった。
  webServer タイムアウトが解消されてブラウザ起動フェーズに到達したところで発覚。
  `chrome-headless-shell: error while loading shared libraries: libnspr4.so: cannot open shared object file`
- **修正**: `.devcontainer/Dockerfile` に Playwright ブラウザ依存パッケージを追加。
  コミット `9c1d353`。
- **対応が必要な開発者作業**: devContainer の**リビルド**が必要。
  VS Code コマンドパレットで「Dev Containers: Rebuild Container」を実行してから
  `make e2e` を再試行してください。

---

## M9-03: FR703 手動修正(moves 編集・ラッシュ版生成・編集グリッド)(2026-06-15、指示書 `M9-03-instruction.md` v1.0.2、CHANGE-032 反映)

### CHANGE-032 反映(設計書 DES-002 v1.17.0 / DES-005 v2.17.0、2026-06-15 取り込み)

Plan Mode 4 決定を設計書本体へ明文化した CHANGE-032 に追従し、以下を実装で確定した(初回実装 v1.0.1 時点から差分対応):

- **`GET /api/moves/:id` は全列 + 表示用 `name_ja`(official_ja_move エイリアス)を返す**。リポジトリ層に `MoveDetail`(`model.Move` 埋め込み + `NameJa`)を新設し、`getByIDSQL` に preset_aliases LEFT JOIN を追加。`model.Move` 自体には `name_ja` を持たせない(DES-004 §1.2 の設計を維持、§4.8 乖離ガードの前提も不変)。
- **`PATCH` / `rush-variant` は更新後/生成後のフル move(`MoveDetailResponse`、`nameJa` 含む)を返す**(in-place 同期)。
- **rush-variant 重複時は 409 + 既存 rush_variant の `existingId`** を返す(`RushConflictError`)。リポジトリは事前チェックで既存 id を取得し、生 UNIQUE 制約エラーを漏らさない。フロントは 409 をハードエラーにせず info トースト表示(既存行誘導)。
- **name_ja(エイリアス)編集はスコープ外**を踏襲(グリッドで表示のみ、`PATCH` に nameJa を含めない)。

### §3.4 Plan Mode 着手前確認の結果(開発者確定 2026-06-15)

1. **編集グリッドのフル項目取得(-1 関連)**: GET `/api/moves`(`MoveResponse`)が返さないフル項目(`combo_scaling` / `raw_data` 等)は、新規 **`GET /api/moves/:id`**(`MoveDetailResponse`)で取得。既存 `GET /api/moves` 契約は不変(§2.3 / §7.1 を遵守)。
2. **編集エンドポイントの形・楽観ロック(-2)**: `PATCH /api/moves/:id` はポインタ部分更新(nil=不変更、`PATCH /api/combos/:id` と同方式)。**楽観ロックは入れない**(moves に `version` 列がなく、ローカル単一ユーザー前提のマスタ編集のため)。マイグレーション追加なし(§2.3 のスキーマ不変方針を遵守)。
3. **ラッシュ版生成の対象判定・重複(-3)**: サーバ側で `category ∈ {normal, unique}` ∧ `is_aerial = false` を強制(違反は 400)。同一 `original_move_id` の `rush_variant` が既存なら **409 Conflict** で拒否(冪等性・データ重複防止)。
4. **notes 付記編集対象(-4)**: `raw_data.notes_tool`(`【ツール付記】`)のみ編集可。`notes`(原文)は表示のみ(CHANGE-030 のキー構造に従う)。
5. **検証強度(-5)**: 要確認状態(total NULL 等)のまま保存可(手動補正は段階的)。ただし `properties` の enum 値域・`combo_scaling`/`raw_data` の JSON 整形式違反は拒否(DES-006、§4.7)。total は手動入力値をそのまま保存(自動算術しない)。

### 先送り(将来マイルストーン)

- **§4.4 通常投げ補正の name_ja(preset_aliases)編集・並び補正は今回スコープ外**(開発者確定 2026-06-15、Plan Mode 質問3)。本マイルストーンの投げ補正は `is_aerial` トグル(`PATCH` 経由)のみ実装。エイリアス命名補正・並び補正は後続マイルストーンで対応する(実例: dhalsim `yoga_splash`)。`POST /api/moves/:id/rush-variant` 生成時のエイリアス派生は当初 repo 内でコピー生成していたが、指示書 v1.0.2 §4.4「preset_aliases 書込経路は本 MVP では作らない」に反するため、**レビュー取り込み #1 で削除**(下記)。rush_variant は `moves` 行のみ生成する。

### 実装メモ

- バックエンド: `internal/repository/move`(`GetByID` / `UpdateFields` 動的 SET / `InsertRushVariant` 自前 tx・重複 409)、新規 `internal/service/move`(検証 + rush 規則強制)、`internal/api/move`(`Get` / `Update` / `GenerateRushVariant` ハンドラ + `MoveDetailResponse` / `UpdateMoveRequest` DTO)、ルート 3 本追加、`main.go` で service 配線。
- **§4.8 乖離検出ガード**: `internal/repository/move/divergence_test.go` で reflection により `MoveListItem`(`NameJa` 除く)の全フィールドが `model.Move` に同名・同型で存在することを検証。GET 読取路の集約は行わず(M9-overview §3.9 の「フェーズ2 中は集約不要」に従う)、両 struct に相互参照コメントを追加。
- フロント: `MoveDetail` / `UpdateMoveRequest` 型、`useMoveDetail` / `useUpdateMove` / `useGenerateRushVariant`(invalidate 規約準拠)、`MoveEditGrid` + `MovesEditGridPage` + `/moves/edit` ルート、取込 commit 後の導線リンク。
- テスト: Go service 9 ケース / handler 6 ケース(新規分)/ divergence 1 ケース、Vitest `MoveEditGrid` 7 ケース、E2E `moves-edit.spec.ts`(編集→GET 反映→ラッシュ生成)。`go test ./...` 全パス、`pnpm test` 84 ファイル/458 テスト全パス、`make e2e` 3 spec(combo-crud / import-moves / moves-edit)全パス。

### レビュー取り込み(`docs/progress/m9-03-review.md`、2026-06-15)

総合判定: Plan Mode 5 決定におおむね忠実・合格。重大 1 件 + 中 1 件 + 低 3 件を**全件取り込み**(開発者決定 2026-06-15)。

- **[#1 重大] 取り込み**: ラッシュ版生成の `preset_aliases` 自動書込(`rush.go` の `sourceAliasSQL`/`rushAliasSuffix`/`UpsertOfficialJaAlias` 呼出)を**削除**。指示書 v1.0.2 §4.4「preset_aliases 書込経路は本 MVP では作らない」・チェックリスト §1.3 に反するスコープ違反だったため是正(name_ja は表示のみ=Plan Mode-Q3 と整合)。生成 rush_variant の `nameJa`=nil を回帰テストで担保。`UpsertOfficialJaAlias` は importer で継続使用のため残置。
- **[#2 中] 取り込み**: 未保存 `is_aerial` トグル中はラッシュ版ボタンを非活性化(`MoveEditGrid.tsx` の `isAerialDirty`)。サーバ永続値判定との 400 デシンクを防ぎ保存を促す(§4.3 の意図も満たす)。Vitest 回帰追加。
- **[#3 低] 取り込み**: `InsertRushVariant` の事前チェックを `(character_id, rush_code)` ベースへ統一。同 original の rush_variant 既存も別 move による rush コード占有も 409 + 既存 id に変換し、生 `UNIQUE(character_id, code)` 制約エラー(→500)を回避。handler テスト追加。
- **[#4 低] 取り込み**: properties 入力をフリーテキストから select 化(`MOVE_PROPERTY_VALUES` 6 値、`model.MoveProperty*` と同期)。許可値外の誤入力(保存時 400)を未然防止、現値が一覧外でも消失させない。
- **[#5 低] 取り込み**: `Header.tsx` の `NAV_LINKS` に「技編集」(`/moves/edit`)を追加し独立アクセス性を向上。
- **[ドキュメント懸念・低] 対応不要**: レビューが疑問視した `docs/design/02-architecture.md`/`05-screen-design.md` の差分は、開発者が CHANGE-032 反映として編集した内容を製造コミット `e557fe9` に同梱したもの。`03-data-model.md` は earlier `docs:` コミット由来。いずれも開発者(設計担当ロール)由来で、製造担当による DES 本体の創作・直接改変ではない(履歴改変はできず現状維持)。

## M9-02: FR704 アプリ側 CSV 取込(moves インポート)(2026-06-14、指示書 `M9-02-instruction.md` v1.0.3)

### §3.4 Plan Mode 着手前確認の結果(開発者確定 2026-06-14)

1. **model.Move 集約(-1/-2)**: GET 読取路(`listByCharacterSQL` / `MoveListItem` / `MoveResponse` DTO)は**一切変更せず**、取込 upsert を `model.Move` の初の構築箇所とした(全 20 列を書く)。GET 契約は不変。
2. **preset_aliases 投入経路(-3)**: 既存のランタイム upsert 経路は無かったため(seed 000006/000011 の CASE マッピングは migration 専用)、`move` リポジトリに `UpsertOfficialJaAlias`(キー `(preset_id, move_id)`)を新設。
3. **recovery parse(-4)**: `整数`→式適用、`全体 N`→total=N 直接、`着地後N`/`N+着地後M`/`※N`/未知/空→total=NULL + 要確認。
4. **ファイルサイズ上限(-6)**: 5,000 行/ファイル(`MaxImportRows`)。
5. **seed クリア方式(-7)**: 下記「重要決定」を参照。

### 重要決定: seed 破壊的クリアは M12-02 へ延期(2026-06-14)

- **発見**: `dbtest.Setup` が全マイグレを適用するため、`000014` で旧 seed(ryu 技群等)を DELETE すると、seed 済リュウ技に依存する既存テスト **13 ファイル/185 箇所**(combo/setup/tag/notation 等)が一斉に壊れる。M9-02 の DoD「既存 spec 通過」と矛盾する。
- **決定(開発者)**: M9-02 の `000014` は**加算のみ**(classic 5 体のうち未 seed の ken/ingrid/c_viper/dhalsim のキャラ名を追加)。旧 seed の破壊的クリア + 再投入(配布クリーン初期状態)は **M12-02 へ延期**(§4.9 が M12-02 整合を明記)。取込は既存 seed に upsert して機能する。
- **TODO(M12-02)**: 旧 seed(ryu/aki/jamie/guile の moves・preset_aliases・参照 combos/combo_steps/recipe_cache)の破壊的クリア + ツール CSV 取込による再投入。配布 DB クリーン初期状態の確定。

### 延期: 純粋入力ジャンプの seed 管理(2026-06-14)

- 実 CSV(classic 5 体)に `system` カテゴリの技は 1 件もなく、純粋入力ジャンプ(`jump_neutral`/`jump_forward`/`jump_back`)・基本ダッシュ・`drive_parry` 等は取込データに含まれない(公式 HTML 行なし)。§4.9 はこれらを seed 管理継続としているが、**後続マイルストーンへ延期**(開発者確定)。classic 5 体のキャラは取込技のみを持ち、純粋入力ジャンプは未投入。

### 設計書との差分(要確認・軽微)

- **`critical_art` enum 定数の欠落を補完**: `model.MoveCategoryCriticalArt = "critical_art"`(DES-003 §3.3 L285 enum・CHANGE-025 で定義済みだがコード未反映)をバックエンド `internal/model/move.go` に追加し、CLAUDE.md §4 の同期ルールに従いフロント `web/src/features/moves/types.ts`(`MoveCategory` union・`MOVE_CATEGORY_LABEL_JA`・`MOVE_CATEGORY_ORDER`)へ同期した。GET 契約(MoveResponse の公開フィールド)は不変。
- **取込キャラの表示名**: CSV にキャラ表示名が無いため、classic 5 体の正規名は `000014` seed で投入。`character` リポジトリの `UpsertByCode` は未 seed の `character_code` に対してのみ暫定表示名(code)で新規作成し、既存(seed 済)行の表示名は ON CONFLICT DO NOTHING で保持する。

### 実装内容

- バックエンド: `internal/repository/move`(UpsertMove・UpsertOfficialJaAlias 追加)、`internal/repository/character`(GameIDByCode・UpsertByCode 追加)、`internal/service/movesimport`(ParsePreview 共通ロジック + Commit 行単位 upsert)、`internal/api/movesimport`(preview/commit ハンドラ・ルート)、`cmd/combomgr/main.go` 配線、`migrations/000014_seed_characters_classic5`。
- フロント: `web/src/features/import`(types/api)、`web/src/pages/ImportMovesPage.tsx`、`router.tsx`・`Header.tsx`(技取込導線)。

### テスト結果(製造担当の自己テスト)

- **Go test**: `go test ./...` 全パス(26 パッケージ)。取込サービス単体(total 算出 7 ケース・properties 正規化 3・combo_scaling キー照合 6・critical_art 写像・notes パース 3・検出エラー 2・ヘッダ検証)+ commit 統合(happy path・冪等・部分成功・未選択スキップ・未 seed キャラ作成 = 依存順)。
- **Vitest**: `pnpm test -- --run` 全パス(83 ファイル/451 テスト)。import feature 純関数(要確認強調 (i)〜(vi)・rowKey)+ ImportMovesPage コンポーネント(ハイライト・既定全チェック・個別解除・行単位レポート)。
- **E2E**: `pnpm exec playwright test` 2 spec 通過。新 `import-moves.spec.ts`(CSV 選択→プレビュー→要確認ハイライト確認→一部解除→取込→行単位レポート→GET /api/moves 反映・name_ja 解決)+ 既存 `combo-crud.spec.ts` 継続通過。

### 既知の制約

- `着地後N` / `N+着地後M` / `※N` 等の要確認行は total NULL のまま(FR703 待ち、自動算術しない)。M9-03 でグリッド編集・ラッシュ版生成等に対応予定。

### レビュー取り込み(`docs/progress/m9-02-review.md`、2026-06-14)

総合判定: 設計準拠・重大指摘 0 件。明確な実装欠陥 1 件(NUL バイト)を完了前修正。

- **[指摘1] 取り込み(高)**: `web/src/features/import/types.ts` の `rowKey()` 区切り文字に NUL バイト(`\x00`)が混入し、git がバイナリ判定(差分レビュー不能、CLAUDE.md §10 トレーサビリティに反する)。**スペース区切りへ修正**(`ImportMovesPage.tsx` のレポート行 key と統一)。`character_code`/`move_code` は snake_case でスペースを含まないため衝突なし。`tsc` + import feature テスト(12)再パスで非回帰確認。
- **[指摘2] 非対応・設計担当確認ポイント(中)**: §4.8「`MoveListItem` を `model.Move` から導出/埋め込みへ」は**未実施**(従来どおり約 14 フィールドを独立保持)。ただし Plan Mode-1 で開発者が「**GET 読取路(SQL/`MoveListItem`/DTO)は一切変更しない**」と確定済みで、`model.Move` のデッドコード解消(取込での初構築)・GET 契約不変は達成。レビューも「違反ではない」と認定。**重複保持を確定とするか、後続で集約するかは設計判断に委ねる**(製造担当は確定事項に従い現状維持。集約を行う場合は GET 読取路の変更を伴うため別途指示が必要)。
- **[指摘3/4] 非対応(良好/妥当と評価)**: camelCase 統一・`critical_art`/`WarningCode` 定数の BE↔フロント同期(CLAUDE.md §4 準拠)・multipart 用の生 fetch 使用(コメント明示)はいずれも適切。
- **[§1.6 軽微] 持ち越し(低・将来対応)**: character upsert 失敗(親失敗→子スキップ)の異常系テスト追加。`UpsertByCode` が失敗しにくく実害が薄いため後続へ。
- **[M12-02 TODO] 記録済み**: 旧 seed 破壊的クリア + 再投入・配布クリーン初期状態(本ログ上記「重要決定」に記載済み)。

**問題3: devContainer リビルド後も `make e2e` がタイムアウト続発 → ESM `__dirname` バグ**

- **根本原因**: `web/package.json` が `"type": "module"` のため `playwright.config.ts` は
  ESM として実行される。ESM スコープでは `__dirname` が未定義のため、
  `resolveBackendPort()` 内の `path.resolve(__dirname, "../config.toml")` が
  `ReferenceError` を投げ、catch ブロックがそれを捕捉してデフォルト値 `47318` を返していた。
  結果: Playwright はポート 47318 を待ち続け、バックエンドは `config.toml` の 47320 で
  起動するため永久に検出されず 60 秒タイムアウト。
- **修正**:
  - `web/playwright.config.ts`: `import { fileURLToPath } from "node:url"` を追加し、
    `__dirname` を `path.dirname(fileURLToPath(import.meta.url))` に置き換え。
  - `Makefile`: `e2e` ターゲットに `cd web && pnpm exec playwright install chromium --quiet`
    を先行ステップとして追加。devContainer 再ビルド後の Chromium 未インストール問題を
    `make e2e` 実行時に自動解決する。

#### レビュー取り込み(`docs/progress/m8-02-review.md`、2026-06-13)

総合判定: 軽微指摘あり・合格。重大指摘 0 件。

- **[B] 取り込み(中)**: `docs/design/testid-convention.md` の付与済み一覧に既存 `color-input`(TagFormDialog.tsx)を追記。規約ドキュメントがプロジェクト全体の testid を一元管理する状態に整備。
- **[C] 取り込み(中)**: `testid-convention.md` に「spec 実行前の環境前提」セクションを追加。ウィザード完了済み DB が必要な旨を明記し、初回実行者が見逃さない形に整備。
- **[D] 取り込み(低)**: `playwright.config.ts` の `use:` に `headless: true` を明示。動作変更なし・意図の可読化のみ。
- **[A] 非対応(低・将来対応)**: `playwright.config.ts` を `web/tsconfig.json` include に追加する件。vitest/globals との型競合リスクと実害の薄さを考慮し将来対応とする。
- **[開発者タスク]**: `make e2e` 実行・PASS 結果を §5.2 に記入するのは開発者の責任範囲(Claude はブラウザ実行不可)。
- **検証**: `go test ./...` 全パス・`pnpm test -- --run` 81 ファイル/439 テスト全パス(コード変更なしのため影響なし)。

---

## M9-04: FR703 編集グリッド仕上げ(要確認再導出・ラッシュ非活性・表示順)(2026-06-17 完了)

### Plan Mode 確定(§3.4 / §9.4)

- **接地点**: `MoveResponse.warnings: WarningCode[]` をサーバ算出で後方互換加算(推奨案、開発者承認)。`combo_scaling` は一覧クエリ(`MoveListItem`)に内部追加して warnings 算出に使うが JSON へは非露出(MoveResponse 契約不変)。
- **判定共有**: 既存 `internal/service/movesimport` を共有元とし、保存済み move からの再導出関数 `DeriveStoredWarnings` を新設。既存ホワイトリスト(`knownProperties` / `comboScalingKeys`)・`validateComboScaling` を再利用し二重実装の乖離を防止。`move/service.go` の重複 `knownProperties` も `movesimport.IsKnownProperty` へ寄せ単一情報源化。
- **recovery_word は保存データから再導出不可**(recovery 原文は moves に非永続)→ `total_null` に吸収。再導出は **total_null / unknown_properties / unknown_combo_scaling_key / extra_throw の4種**。

### 実装メモ・発見

- **properties のパリティは「述語共有」止まり(end-to-end では不一致が正)**: 取込時 `normalizeProperties` は未知 properties を `raw_data` へ退避し列を NULL にするため、CSV→保存→再導出の end-to-end では `unknown_properties` が再現しない。再導出は「**保存済み値が値域外か**」を問う別観点(§4.1)。よってパリティテストは「両者が同一ホワイトリスト/正準キー集合を参照し同一入力で一致する」述語レベルで担保(`TestStoredWarnings_ShareWhitelistWithPreview`)。`combo_scaling` は原文を保存するため end-to-end でも一致する。
- **フロント定数集約**: `WarningCode` 型・ラベルを `web/src/constants/move-warning.ts` に集約(CLAUDE.md §4)。`features/import/types.ts` は後方互換エイリアス(`ImportWarningCode` / `IMPORT_WARNING_LABEL_JA`)で再エクスポートし既存参照を非破壊。
- **表示順並び替え**は列ヘッダクリックのクライアントソート(表示のみ)。DB の並び・主キー・API・スキーマ不変。`localStorage` 等の永続化は行わない(許容3用途外、CLAUDE.md §10.X)。

### テスト(全パス)

- **Go**: `movesimport` 再導出 各種別 + 述語パリティ(`warning_test.go`、4 関数 / サブテスト計 ~16)。`api/move` の `TestHandler_List_Warnings`(warnings 付与・既存フィールド不変・`comboScaling` 非露出)。`go test ./...` 全パス。
- **Vitest**: `MoveEditGrid.test.tsx` 12 ケース(warnings 全種強調・空時非強調・rush 既存で非活性・表示順が API を呼ばず変わる を追加)。`pnpm test -- --run` 84 ファイル / 463 テスト全パス。`tsc --noEmit` / `pnpm build` クリーン。
- **E2E**: `make e2e` 3 spec(import-moves / combo-crud / moves-edit)全パス。

### 申し送り

- **CHANGE-034(設計担当)**: 既に反映済み。指示書 v1.0.2 §4.1 の記載どおり DES-002 §4.2(v1.18.0 / `MoveResponse` に `warnings` 加算)・DES-005 §5.18(v2.19.0 / 要確認強調を warnings 全種へ・表示順並び替え追記)へ反映済みのため、製造担当からの追加起票は不要。
- **M9-04-overview.md の取り違えと是正**: Phase B コミットで、セッション開始前から作業ツリーにあった `docs/instructions/M9-04-overview.md` の未ステージ削除が pathspec なし `git commit` に巻き込まれた。当初「意図しない削除」と誤認し一旦 227c48f 時点の内容を復元したが、開発者確認の結果**本ファイルは v1.0.1 で正式に廃止済み**(独立 overview を M9-overview §12 へ統合)であり、製造工程でも本ファイルは一切参照不要(指示書 §3.1/§8 は M9-overview §12 を指す)と確定。よって復元を取り消し**再削除**した。履歴上は delete→restore→delete の往復が残るため、必要なら開発者が squash 等で整理(push 前)。

### レビュー取り込み(`docs/progress/m9-04-review.md`、2026-06-17)

総合判定: **完了承認可(重大ゼロ)**。高・中の指摘なし。低(将来対応)3件 + 制約「不明」1件。

- **[低#1] 取り込み(防御的堅牢化)**: `DeriveStoredWarnings` の extra_throw 採番が「単一キャラ・スライス順」を暗黙の前提にしていた(唯一の呼出元 `List` は満たすため実害なし)。`StoredMove` に `CharacterID` を追加し `throwCount` を `map[int64]int`(キャラ ID キー)化して**キャラ混在入力でも独立採番**されるよう根本修正。取込側 `parse.go`(CharacterCode キー)と方針一致。`handler.go` の `StoredMove` 構築で `CharacterID` を設定。複数キャラ混在の新テスト `TestDeriveStoredWarnings_ExtraThrowPerCharacter` を追加(既存 extra_throw テストは CharacterID=0 のまま通過)。`go test ./...` 全パス。
- **[低#2] 非対応(設計担当へ申し送り)**: properties の再導出 `unknown_properties` は end-to-end では取込時 `normalizeProperties` の raw_data 退避により不一致が正で、実質「PATCH 等で値域外値が保存された場合の防御検出」に限られる旨を **DES 側脚注**へ残す案。レビューも「設計担当判断・任意」と明記。DES 本体編集は製造担当スコープ外(CLAUDE.md §8)のため設計担当に委ねる。
- **[低#3] 非対応(開発者の git 操作)**: M9-04-overview.md の delete→restore→delete 往復の squash 整理は push 前に開発者対応(製造担当は rebase/squash 不可、CLAUDE.md §7)。
- **[制約「不明」] 開発者確認事項**: 範囲内コミット(`3304c54` 等)に含まれる DES-002/DES-005・CHANGE-034・instruction v1.0.2 は**設計担当の未コミット成果物**であり、製造担当の `git add -A` 取り違えで同梱されたもの(内容は無改変)。製造担当が DES 本体を直接編集した事実はない。コミット分割・主体確認は開発者に委ねる。

---

## M10-01: ComboEditor キャラクター選択化(A-1)(2026-06-19 完了)

### Plan Mode 確定(§3.4 / §9.4)

- **characterId の出所**: 従来 `RYU_CHARACTER_ID = 1` ハードコードだった ComboEditor のキャラを撤廃し、`basic.characterId`(フォーム state)を単一の出所に一本化。`useMovesByCharacter` / `RecipeBuilder` も `basic.characterId` 参照へ切替。
- **既定キャラ**: 閲覧系(MyComboPage 等)と統一して `INITIAL_CHARACTER_ID`(`@/lib/constants`)を新規/コピーの初期値に採用(`config.defaults.character_id` はフロント未露出のため)。
- **状態管理**: react-hook-form ではなくローカル `useState`(既存方針)を踏襲。
- **CharacterSelector 流用**: `features/mycombo/components/CharacterSelector` を移設せず現位置 import(`AddComboToCompareModal` の前例に倣い 8 ファイル波及を回避)。
- **CHANGE-036 切替挙動**: dirty 時はキャラ変更で確認ダイアログ→「破棄」で全フォームリセット / 「キャンセル」で元キャラへ revert。コピーは投入済みのため初回から dirty=true。

### 実装メモ・発見

- **dirty 判定は決定的比較を採用**: 追跡 boolean ではなく「新規初期状態との JSON 差分(characterId 除外)＋ steps/setups/linked の有無」で判定(`isFormDirty`)。新フィールド追加に自動追従しテスト容易。
- **キャラ情報バーは自作**: mycombo の `CharacterInfoBar` は `statusCounts` 必須(マイコンボ専用)のため流用せず、`ComboEditorCharacterField` に icon+name の簡易バーを用意(DES-005 §5.7 表示項目1)。編集モードは固定表示(「編集モードではキャラクターは変更できません」)。
- **配置**: DES-005 §5.7 の表示順(item1 情報バー → item2 プルダウン)に従い縦並び。

### 追加修正(E2E 指摘②・スコープ外先回り)

- **数値欄の不正キー抑止**: `type="number"` がタイプを許す `e`/`E`/`+`/`-`、および追加報告を受けて小数点 `.` のキー入力を抑止する `blockNonNumericKeys` を新設し、ダメージ/ドライブゲージ/SAゲージ/ドライブダメージ/有利フレームに適用(有利フレームのみ負値正当として `-` を許可)。全欄整数項目のため `.` も一律抑止。
- **既知の限界**: キータイプのみ抑止。ペースト(`1e3` / `1.5` 等)は素通り(保存時 `parseOptInt` で整数化されるため不正値保存はなし)。ペーストガードの要否は設計判断に委ねる(下記課題)。

### テスト・E2E(全パス)

- **Vitest**: `ComboEditor.test.tsx`(キャラ切替・送信 characterId・moves 再取得・破棄での全フォームリセット・キャンセル revert を網羅)、`ComboEditorCharacterField.test.tsx`(new/copy=プルダウン・edit=固定表示)、`ComboEditorBasicFields.test.tsx`(`blockNonNumericKeys` 純粋関数、`e/E/+/-/.` 抑止)。`pnpm exec vitest run` 86 ファイル / 477 テスト全パス。`tsc --noEmit` クリーン。
- **E2E(スコープ内)**: 開発者実機にて **M10-01 範囲は問題なし**を確認。A-1 のキャラ選択・切替(破棄/キャンセル)・保存導線、および数値欄キーガード・情報バー配置の非回帰を確認。

### 申し送り

- **CHANGE-036(設計担当)**: DES-005 は §5.7 に挙動反映済みだが、通知書 `change-036-combo-editor-character-switch.md` のステータスが「ドラフト・承認待ち」のまま陳腐化。「反映済み」へ更新と registry 整合確認を設計担当に委ねる。
- **課題【要設計判断・スコープ外】仮想コントローラの move_code 規約分裂**: CSV インポートしたキャラ(ヴァイパー/ダルシム/ケン/イングリッド)で仮想コントローラの通常技ボタンが解決されず無反応。原因は通常技 code の規約ズレで、**seed/コントローラ＝原形 / M9 インポータ CSV＝現在分詞(-ing)**。立ち(`stand_`↔`standing_`)で表面化するが、しゃがみ(`crouch_`↔`crouching_`)・飛び(`jump_`↔`jumping_`)も同根で **3 姿勢 18 種すべてが相違**。投げ(`forward_throw`↔`throw_forward` / `back_throw`↔`throw_back`)・`drive_parry`(CSV に存在せず)も同様。**正典は DES-004 §2.1 の原形系**(`tmp/moves-code-report.md` の DB 実査で確認)であり逸脱はインポータ側。推奨は **インポータ/CSV を DES-004 §2.1 準拠へ是正＆再インポート**(コントローラ・seed は無改変、低リスク)。製造の独断パッチはコントローラを `standing_*` へ寄せると seed キャラが逆に壊れるため不可。詳細・対比表は `tmp/m10-01-handover-report.md`(課題1)・`tmp/normal-moves-code-diff.md`。
- **M10-02(A-2)未着手**: ComboEditor 外のエントリポイント既定キャラ追従は M10-02 範囲として想定内残件。

---

## M10-02: リュウ固定依存 UX の画面横断解消(A-2)(2026-06-20 完了)

### Plan Mode 最終 view 確認(§3.4 / §9.4 の3項目)

- **伝播機構**: `?character=` route param 方式を採用(指示書 §4.3 推奨)。閲覧系のキャラ state は画面ローカル(MyComboPage=useState / ComboListPage=URL `character_id` filter)で共有 context は存在しないことを実 view で確認。新規登録へは route param で伝播するのが既存実装と整合。
- **ComboEditor 初期値受け口**: M10-01 で導入済みのローカル `useState(() => initialBasic(...))` 初期化(react-hook-form ではない)。`initialBasic(initial, initialCharacterId)` の第2引数として流し込み、新規(`!initial`)時のみ採用。編集/コピーは `initial.characterId` 優先。
- **ComparePage→モーダル経路**: ComparePage はページレベルのキャラ state を持たず、`useCompareCombos(ids)` 由来の `combos` 配列先頭の非 null コンボの `characterId` を `defaultCharacterId` として `AddComboToCompareModal` へ渡す(空なら `INITIAL_CHARACTER_ID`)。

### 実装メモ・推測内容

- **スコープ確定(survey 結果)**: A-2 の対象は (1)新規登録の既定キャラ文脈追従 (2)コンボ追加モーダルの既定キャラ の2点。`useSelectMode`/`ComboTable`/`ComboTableRow` は **キャラ非依存**でリュウ固定の解消対象なし＝スコープ外を実コードで確認(指示書 §1.3 と一致)。
- **後方互換**: 4経路すべて `?? INITIAL_CHARACTER_ID` に一本化。プロップ(`initialCharacterId`/`defaultCharacterId`)不在時は従来挙動。
- **パース堅牢化**: `?character=` は `Number.isFinite` + `> 0` + `mode === "new"` の三条件で採用し、`character=0`/非数値/`copyFrom` 競合を排除。

### 開発者判断による乖離報告(2件・要設計担当認識)

- **(a) MyComboPage に新規登録導線が存在しない**: `/combos/new`(非コピー)導線は HomePage / Footer / ComboListPage の3箇所のみ(Header になし)。指示書 §2.1 は「マイコンボの新規登録アクション」を修正対象に挙げ E2E-A もそれを前提とするが、実在しない。**開発者判断によりリンクは追加せず、一覧(ComboListPage)のみ文脈伝播**とした。→ E2E-A(マイコンボ→新規→ダルシム)は導線非存在で**非該当**。マイコンボへの新規登録導線追加の要否は設計担当へ申し送り。
- **(b) ComboListPage 情報バーのリュウ固定を今回スコープに追加**: 情報バーがアバター「R」+ `comboList.characterRyu` のリュウ固定で実フィルタ(`filters.characterId`)と不一致だった。DES-005 §5.4「現在選択中キャラクター情報バー(アイコン+名前を動的表示)」の既述 defect。**開発者判断により今回修正に追加**(`useCharacterName` で動的化)。既存 spec 準拠のため新規 CHANGE 不要。

### テスト(§5.1 5ケース・全パス)

- `ComboEditor.test.tsx`: initialCharacterId 指定で既定追従 / 不在で INITIAL / 編集モードで無視(initial.characterId 優先) の3件追加。
- `ComboEditorPage.character.test.tsx`(新規): `?character=5`→新規モードへ伝播 / 文脈なし→none / `character=0`・非数値→無視 の4件。
- `AddComboToCompareModal.test.tsx`: defaultCharacterId 指定で既定追従 / 不在で INITIAL の2件追加。
- `ComparePage.character.test.tsx`(新規): 先頭コンボのキャラが defaultCharacterId / 空リストで INITIAL の2件。
- `pnpm exec vitest run` **88 ファイル / 488 テスト全パス**。`pnpm build`(tsc -b + vite)・`tsc --noEmit` クリーン。

### レビュー・自動トリアージ(implement_plan_full Phase B/C)

- fresh subagent レビュー: `docs/progress/m10-02-review.md`。優先度「高」**なし**(完了承認可水準)。
- 自動トリアージ: **指摘1(中・useEffect 立ち上がりエッジ同期の厳密化)を採用**(`prevOpenRef` で open のまま defaultCharacterId 変化時の手動選択上書きを防止)。**指摘2/3(低)は持ち越し**(情報バーのロード中フォールバック中立化・頭文字 i18n=情報バー全体課題)。採否理由は同報告書「## 取り込み結果(自動トリアージ)」に記録。

### 申し送り

- **CHANGE-039**: DES-005 v2.21.0 §4.3/§5.7/§5.8 に既定キャラの文脈追従は設計担当が反映済み(製造は DES 本体未編集)。
- **実機 E2E が完了の必須ゲート(DoD §7)**: シナリオ B(フッター新規→INITIAL)/ C(比較でダルシム→追加モーダル既定ダルシム)/ D(既存 E2E 非回帰) の手動 E2E を開発者に依頼。A は上記乖離(a)により非該当。

## M11-01: custom_states 開始時状態の機能化(付与・表示・参照)(2026-06-20 完了)

指示書 `M11-01-instruction.md` v1.1.0 / CHANGE-040(反映済み前提)/ CHANGE-041(PATCH situation 加算)。スコープ: フロント + seed マイグレーション + 軽微バックエンド。

### 実装概要

- **バックエンド(CHANGE-041)**: `PATCH /api/combos/:id` に `situation` を加算(`UpdateMetadataRequest` / repo `UpdateMetadataInput` / メタデータ UPDATE SET の3点)。custom_states 単独編集(識別キー不変=PATCH 経路)の往復保持を永続化。CREATE/PUT と対称化。`*string` 素通しで検証・業務ロジックは追加なし。サービス層は型エイリアスで自動追従。
- **seed `000015`**: ryu=`'{}'`→`denjin_charge` / ingrid=NULL→`sun_crest`(min0/max4) / c_viper=NULL→`limit_decoupler`。加算的 UPDATE、破壊的クリアなし。down で投入前へ復元。aki/jamie/guile 不変。投入 JSON は m11-custom-states-definitions §3.1 逐語。
- **フロント**: `customStates.ts`(parse/build 独立モジュール)、ComboEditor の「キャラ固有状態」fieldset(データ駆動)、ComboDetailHeader / CompareTable の表示、i18n 新系統(`comboDetail.customStates.*` / `compare.row.customStates`)、initialBasic round-trip。

### Plan Mode §3.4 確認結果(着手前 view)

situation 組立4経路(buildCreatePayload:144/buildPatchPayload:173/runPut:305/initialBasic:523)/ PATCH の BE 受け口欠落を確認→ CHANGE-041 で加算 / useCharacters→find→parseCustomStateDefs 配線 / 既存ゲージ弾き `blockNonNumericKeys(false)` 踏襲 / fieldset を基本情報と起き攻めの間に設置 / seed 次番号 000015 個別 UPDATE / 詳細`<dl>`後・比較 rows への追加 / composite スキップ・状態なし非表示 / situation 他キー保全マージ。

### 実装裁量・推測内容

- **`CustomStateDef` 型は格納 raw JSON 構造(snake_case)で定義**: API DTO ではなく DB 格納 JSON のため `name_ja`/`value_definition` 等 snake_case。CLAUDE.md camelCase 規約(API DTO 対象)は非該当と解釈しコメント明記。
- **buildSituation 定義空ガード追加(推測判断)**: `useCharacters` 未ロード等で定義が空のとき、付与値の型判定ができないため既存 situation をそのまま保持し誤消去を防ぐ(round-trip 保全)。指示書明記外の防御だが round-trip 要件の安全側補強。
- **エディタ legend「キャラ固有状態」はハードコード JP**: 既存エディタ(基本情報/起き攻め等)がハードコード JP 統一のため踏襲。i18n 新系統キーは表示(詳細/比較)側で使用。

### テスト(§5.1 16→18 ケース・全パス)

- seed: migrate_test に値検証(denjin/sun_crest min0max4/limit)+ down/up ロールバック(§5.1 1-4)。
- PATCH 永続化: repository_test に situation 保存・未指定時保全(§5.1 16/17)。
- 付与/組立/表示/round-trip/後方互換: customStates.test(14)、ComboEditorBasicFields.test(描画 5/6/8/9)、ComboEditor.test(round-trip 14/15/18)、ComboDetailHeader/CompareTable.test(表示・後方互換)。
- **Go 全テスト / web 513 テスト / tsc / lint / 本番ビルド すべてグリーン**。§5.1(7)「int 入力弾き」は共通関数 `blockNonNumericKeys(false)` テストで実質カバー(custom_states 専用番号テストは未作成=軽微)。

### レビュー・自動トリアージ(implement_plan_full Phase B/C)

- fresh subagent レビュー: `docs/progress/m11-01-review.md`。優先度「高」**なし**(完了承認可水準)。
- 自動トリアージ: **中-1(ComboEditor.test の useCharacters 明示モック)を採用**(将来安定性)。**低-1(000015 seed の `scope` フィールド追加)は不採用=持ち越し**。確認C(buildSituation 新規時 existing=undefined)は無害で対応不要。採否理由は同報告書「## 取り込み結果(自動トリアージ)」に記録。

### 申し送り(設計担当・開発者)

- **低-1(seed `scope`)は設計判断として保留**: 指示書 §4.1/§2.1 は definitions §3.1 の確定 JSON を「逐語」投入と指示し、そこに `scope` は含まれない。一方 DES-003 §3.2 例示・既存 000009 seed は `scope:"persistent"` を持つ。この不整合の解消(正典化/据え置き)は definitions §6 が「CHANGE-040 で設計担当が判断」と明記する設計領域のため、製造では逐語投入を優先し `scope` を追加していない。設計担当の判断を仰ぐ。
- **CHANGE-041**: DES-002 v1.21.0 §4.2(PATCH に situation 追加)は設計担当が反映済み。製造は DES 本体未編集。
- **実機 E2E が完了の必須ゲート(DoD §7)**: §5.2 シナリオ A(リュウ電刃 往復 + custom_states のみ変更の PATCH 永続化)/ B(イングリッド数値・入力制約)/ C(C.ヴァイパー)/ D(ケン非表示)/ E(非回帰) の手動 E2E を開発者に依頼。

---

## M11-01 事後バグ修正: custom_states(電刃錬気)あり→なし が編集で永続化されない(2026-06-20)

### 症状・発見経路

- 実機 E2E(§5.2 シナリオ A「リュウ電刃 往復」)で発見。電刃錬気「あり」で登録 → 編集でチェックを外して保存しても「なし」にならない。登録は あり/なし 両方可、編集は なし→あり 可・**あり→なし 不可**。int 状態(イングリッド サンシンボルを min へ戻す等)も同症状。

### 根本原因(トライステート衝突)

- フロント意図(`customStates.ts:103` コメント + 指示書 §4.4): 全 off で `buildSituation()` が `undefined`(=「NULL 保存」のつもり)。
- バックエンド契約(CHANGE-041 / DES-002 §4.2): `situation == nil` は「不変更」。
- `buildPatchPayload` の `buildSituation(...) ?? null` がクリア時 `"situation": null` を送信 → Go は JSON null を **nil ポインタ**にアンマーシャル(omitempty はアンマーシャル無関係)→ UpdateMetadata が `nil=不変更` で SET 句から除外 → 旧値温存。POST/PUT は INSERT で列を無条件に書くため正常、**PATCH 経路のみ**の欠陥。

### 修正(空文字センチネル → NULL。開発者確定方針)

- BE `internal/repository/combo/repository.go` UpdateMetadata: `situation==""` → `add("situation", nil)`(NULL)、非空はその値、nil は従来どおり除外。`UpdateMetadataInput.Situation` doc 更新(`nil=不変更 / ""=NULL クリア / 非空=更新`)。
- FE `ComboEditor.tsx` buildPatchPayload: situation を `?? null` → `?? ""`。`buildCreatePayload`/`runPut`/`buildSituation` は不変(スコープ厳守)。
- testid `combo-editor-custom-state-{code}` を flag トグルに付与(Radix Checkbox は accessible name 無し)。`docs/design/testid-convention.md` 更新。

### テスト(全グリーン)

- BE `repository_test.go (18)`: `Situation: ptrStr("")` → FindByID で situation==nil(NULL クリア)。(16)(17) 維持。
- FE `ComboEditor.test.tsx (19)`: edit で全 off → 保存 → PATCH payload.situation === ""。
- E2E `web/e2e/combo-custom-states.spec.ts`: 電刃錬気 あり登録 → 詳細表示 → 編集 off → 詳細非表示 → 削除。
- Go 全テスト / web 514 単体 / tsc / lint / E2E 6 件 すべてグリーン。

### 設計担当への申し送り(CHANGE-042 ドラフト起票)

- `docs/change-notes/CHANGE-042-M11-01-patch-situation-clear-sentinel.md` を起票(ドラフト・反映待ち)。依頼内容:
  - (a) DES-002 §4.2 に「PATCH situation の空文字 `""`=NULL クリア」細則を正典化。
  - (b) `customStates.ts:103` コメント「undefined=NULL 保存」⇔ CHANGE-041「nil=不変更」の**文言矛盾**の解消(本 CHANGE で正典化)。
  - (c) 同型潜在課題(memo/damage 等 他 nullable メタデータも PATCH で空クリア不可)は**今回スコープ外**=設計判断として申し送り。
  - registry 次番号 042 を使用(registry 更新は設計担当)。

## M12-05: seed 整理 + B-7 move_code 旧形→新形統一(2026-06-25)

指示書 `M12-05-seed-cleanup-and-movecode-unification.md` / 研究報告 `M12-RESEARCH-02-report.md` / 確定判断 §10。

### 実施内容(案A=新規マイグレ 000017 追記)

- **マイグレ 000017**(`000017_cleanup_ajg_seed_and_unify_ryu_move_code.{up,down}.sql`):
  - ajg(aki/jamie/guile)除去。マイグレ接続 FK=OFF で CASCADE 非発火のため、子(combo_steps/combo_tags/combo_setups)を先に明示 DELETE → combos → preset_aliases(move_id 参照分)→ moves → characters の依存順。custom_states は characters 行ごと消える。耐久 seed(000012 由来 36 件)も内包除去。
  - ryu の moves.code 旧形 26 件(通常技18+投げ2+rush6)を CASE+`WHERE code IN(...)` で明示列挙 UPDATE。`jump_neutral`/`dash_*`/`micro_*` 等の正典 movement code を破壊しないため接頭辞一括置換は不使用。UNIQUE(character_id, code) 衝突なし、rush の original_move_id(数値参照)不変、preset_aliases(move_id 参照)不変。
  - down は前方専用最小化(既配布 DB なし=開発者確定。復元せず SQL コメントで明記)。
- **コントローラ(B-7(a))**: `useControllerInput.ts` の `BUTTON_TO_MOVE_CODE` 旧形7値→新形(standing_* 6 + throw_forward)。drive_impact/drive_parry 不変。`controllerTypes.ts` コメントも追従。
- **fixture ロックステップ**: migrate_test の耐久36件依存(L452/453)を ajg 除去後(combos=0)へ意図再設計、RushVariant を新形へ更新、000017 専用検証テスト(`TestRun_Migration000017_*`)追加(ajg=0 / 旧形=0 / movement code 温存 / orphan 不在)。旧形直書きの Go テスト + フロント5テストを新形へ追従。ajg 依存テスト(service/combo の NonRyu→ingrid 置換、repository/tag の id 直書き→code 引き)を再設計。

### 着手前確認(§3.4 HEAD 再確認)結果

- 次連番=000017、FK 定義(moves/combos の character_id は CASCADE なし)、旧形 code/A-2 対応表、movement code 実在、preset_aliases の move_id 格納、000012=ajg 36 combos のみ・drive_damage 未投入 — 全て研究報告(commit `5acf478`)と HEAD 一致。
- fixture 実測差分: 指示書/研究報告は「フロント7・計19」だが HEAD 実測は「フロント5」+「Go 12 + ajg id 依存の repository/tag 1 = Go 13」。受入は「grep で旧形ゼロ(最終 DB 状態)」で担保。

### テスト結果

- Go 全テスト緑(`go test ./...` / `-count=1` 28 パッケージ ok)。`dbtest.Setup` 依存テスト全緑(version=17 / dirty=false)。
- フロント 90 ファイル / 535 テスト緑(`pnpm vitest run`)。
- E2E spec `web/e2e/m12-05-seed-cleanup-and-controller-resolve.spec.ts` 追加(配布クリーン=ajg 不在 + ryu の B-7 回帰)。製造環境はブラウザ未導入のため未実行=開発者ゲート(B-7(e) 実機確認)。

### CHANGE 要否 / DES

- **CHANGE 不要**(確定どおり)。seed/移行はデータ=DES-003 §6/§7 規定外、B-7 は DES-004 §2.1 が既に新形=実装是正のみ。**製造担当は DES 本体を直接編集していない**。

### followup-backlog §B-7

- **クローズ**(残課題なし)。実機回帰の最終確認のみ開発者ゲート。backlog §B-7 にステータス追記済み。

### レビュー(fresh subagent)/ 自動トリアージ

- レビュー報告書 `docs/progress/m12-05-review.md`。重大・優先度「高」指摘ゼロ。
- 取り込み: 中(本 progress-log 記録 + backlog §B-7 クローズ追記)=採用・反映済み。低(`countCombos` の陳腐化コメント整理)=採用・コメント更新。`CharacterSelector.test.tsx` の mock `code:"aki"`(DB 非依存の固定 props)はスコープ外・無害のため不採用(現状維持)。

## M12-06: 統合 E2E(E-1 回帰穴埋め)+ 先行リリース配布判定(2026-06-26)

指示書 `M12-06-integration-e2e-and-release-decision.md`。フェーズ2(先行リリース準備)の最終サブ。
着手前確認(§3.4)で既存 E2E を棚卸しし、最大回帰リスク **E-1**(CHANGE-043 presence-detection 単一トライステート化後の「通常編集で触っていない nullable メタデータが消える」退行)の穴を最小で埋めた。

### スコープ確定(着手前確認の実態調査結果)

- 既存 E2E 7 本中、E-1 相当は `combo-crud.spec`(memo 編集で situation 温存)/ `combo-custom-states.spec`(situation クリア)の **situation 1 種のみ**。numeric/boolean 型(damage/drive_damage/ゲージ/knockdown/起き攻め6)の保持検証は皆無だった。
- **スコープ制約(§2.3)**: アプリ本体(FE/BE)・DES・seed・マイグレは変更不可 = **E2E spec のみ**。numeric/okizeme は test-id 未付与だが、付与は FE 変更=スコープ逸脱のため**新規 test-id を付与しない**方針を採用。

### 実施内容(E2E spec 2 本新規 + 棚卸し対応表)

- **E-1 回帰 spec**(`web/e2e/m12-06-presence-detection.spec.ts`): 複数型をまたぐ多項目で「保持」「クリア」を検証。
  - 方式(実装方式非依存・§10-2): **fixture 作成=API POST**(全 nullable 項目を確実に設定。FE への新規 test-id を回避)/ **1 項目編集=UI**(editor が GET で全項目をロードし `buildPatchPayload` が全キー再送するかを実検証。memo=placeholder・drive_damage=既存 testid・保存=role の安定セレクタのみ)/ **アサート=API GET**(= §4.1「再取得」、DOM 非依存)。
  - ケース1(保持): memo のみ編集 → 他の全 nullable 項目(damage/ゲージ/knockdown/起き攻め3/situation)が温存。**逆方向ガード**(未設定の起き攻め3項目が誤って true 化されない)も併せて確認し presence-detection の対称的健全性を担保。
  - ケース2(クリア): drive_damage(小数)のみクリア → 当該のみ NULL・他は保持。既存(situation クリア)と異なる**数値型のクリア**を補完。
- **仮登録→本登録昇格スモーク**(`web/e2e/m12-06-draft-promotion.spec.ts`): 既存 spec は draft 作成のみで draft→非draft の**昇格検証が皆無**だったため、最小 1 ケース追加(draft 作成 → 弱パンチ+投げの 2 ステップ付与[VAL-C09 充足] → 昇格 → API GET で `isDraft=false`)。
- **棚卸し対応表**(完了報告に記載): 主要フロー×既存 spec の対応を整理。E-1 多項目=本サブで穴埋め、昇格=本サブで追加、他は既存で充足を確認。過剰作成は回避(§10-5)。

### テスト結果

- 静的: `tsc --noEmit` 緑(プロジェクトの lint script は tsc。eslint は未設定)。
- E2E: **全 14 spec 緑**(新規 3 + 既存 11、非回帰確認、6.9s)。devContainer で実機実行(2026-06-26)。`cdn.playwright.dev` を init-firewall.sh allowlist に追加 + `NODE_OPTIONS=--dns-result-order=ipv4first` で chromium install(IPv6 経路無 + CDN が AAAA も返す罠の回避)。§7 #6 の自動化分が充足。

### スコープ / CHANGE 要否

- **CHANGE 不要**。E2E spec のみの追加で、アプリ本体・DES・seed・マイグレ・既存 spec の挙動・test-id 規約いずれも未変更。
- **§7 先行リリース配布判定チェックリストの実施は開発者ゲート**(製造担当は判定しない)。完了報告に申し送りのみ。手動必須範囲(#1 実機UX / #2 取込パイプライン実機 / #7 取込5体の B-7 / #3 ingrid・c_viper)と自動化済み範囲(#5 配布クリーン / #6 E-1・昇格 / #7 ryu 分)を切り分けて引き継ぎ。

### レビュー(fresh subagent)/ 自動トリアージ

- レビュー報告書 `docs/progress/m12-06-review.md`。重大・優先度「高」指摘ゼロ。
- 取り込み: 採用 2 / 不採用 3。**不採用の中(整数/BOOLEAN クリアの型網羅)**は UI クリアに新規 test-id が必要=スコープ逸脱、かつ `Optional[T]` は型非依存で追加価値小のため見送り(理由付きで自動不採用)。詳細は同報告書末尾の自動トリアージ表。
- 申し送り(将来改善・別サブ): メタデータ入力欄の test-id 化、クリア検証の整数/BOOLEAN 型網羅(いずれも FE 変更を伴う)。**ラッシュ技は E2E 未カバー**(VAL-C12 を踏むケース無し。ラッシュ仕様見直し時は別途回帰要)。

## フロント依存 CVE 一括解消(vite6 + vitest3 + pnpm overrides)(2026-06-27)

`/app_build_check`(`scripts/app-build-supplychain-check.sh`)が **WAIT** を返したことを起点に、`pnpm audit` 検出の **計10件**(critical=1 / high=3 / moderate=5 / low=1)を一括解消。全件 devDependencies(ビルド/テストツールチェーン)由来で、本番ランタイム(`dependencies`)・Go embed 配布バイナリには非同梱。開発者方針「今のうちに効果の高い修正をまとめ、しばらく大きな環境変更を不要にする」に従い、最小パッチではなくメジャー更新+推移依存ピン留めを採用。

### 変更内容(`web/package.json` + `web/pnpm-lock.yaml`)

- **直接 devDep 更新**: `vite ^5.4.11 → ^6.4.3`(解決 6.4.3)、`vitest ^2.1.5 → ^3.2.6`(解決 3.2.6)。`@vitejs/plugin-react`(4.7.0, peer `^4||^5||^6`)・`jsdom`(25.0.1)は据え置き(更新不要)。
- **新規 `pnpm.overrides`**(セレクタ限定 = 脆弱レンジのみ書換、無関係な将来解決をピンしない):
  - `ws@>=8.0.0 <8.21.0` → `>=8.21.0`(解決 8.21.0)。jsdom@25 経由(high CRLF/DoS + moderate uninit memory)。**実効的に必要**。
  - `form-data@>=4.0.0 <4.0.6` → `>=4.0.6`(解決 4.0.6)。jsdom@25 経由(high CRLF)。**実効的に必要**。
  - `esbuild@<0.25.0` → `>=0.25.0`(解決 0.25.12)。**vite6.4.3 が `esbuild ^0.25.0` を内包するため、esbuild CVE は vite 更新だけで解消済み**。この override は防御的セーフティで、更新後はマッチせず **no-op**(「必須」ではない)。
  - `@babel/core@<7.29.6` → **`^7.29.6`**(解決 7.29.7)。plugin-react 経由(low)。**当初案 `>=7.29.6` は最新メジャー 8.0.1 へ解決し plugin-react の `@babel/core ^7.0.0` 系 peer を外れたため、`^7.29.6` に修正**して 7.x 系内に固定(実装中の実測で判明・是正)。**実効的に必要**。
- **追加で react-router を patch 更新**(開発者承認のうえ・影響再評価済み): 検証中に新規 advisory **GHSA-2j2x-hqr9-3h42**(`react-router@6.30.3` moderate, patched 6.30.4)が表面化。本アプリはクライアント専用 `BrowserRouter`(`src/main.tsx`)+ 宣言的 `<Routes>` のみで、advisory が刺さる SSR/pre-render/data-router(`createBrowserRouter`/loader/`useLoaderData`)経路は不使用 = 実害限定的と評価。`react-router-dom ^6.28.0 → ^6.30.4`(レンジ内パッチ、解決 6.30.4)。

### 検証結果(devContainer, Node22.16 / pnpm9.13.0)

- `pnpm lint`(tsc --noEmit)緑。`/// <reference types="vitest" />` の型問題は不発(`vitest/config` への変更は不要だった)。
- `make test-web`(vitest3, `--run`): **90 ファイル / 535 テスト全緑**。要注視だった `vi.hoisted`(ImportMovesPage)/`vi.useFakeTimers({shouldAdvanceTime})`(useCheckDuplicate)/`vi.stubGlobal("fetch")`(api-client)は 2→3 で挙動変化なし。既定プール(`forks`)起因の不安定も発生せず。
- `make build`(`tsc -b && vite build` → Go embed): 緑(vite6.4.3, `web/dist` 生成, バイナリ生成)。チャンクサイズ警告は従前から既知で本件無関係。
- dev サーバ煙テスト: vite6.4.3 が :5173 で起動(200)、`/api` プロキシは `resolveApiTarget()` 経由で config.toml のポートへ到達(バックエンド未起動のため ECONNREFUSED まで確認 = プロキシ設定は健全)。
- `pnpm audit` / `pnpm audit --prod`: **既知脆弱性なし(0)**。`app-build-supplychain-check.sh` のフロント検査は **OK**、`go mod verify` OK。

### 残課題・申し送り

- **総合判定は CAUTION**(SAFE ではない)。要因はフロントではなく、**Go の `govulncheck` がスキップ**(未インストール + `vuln.go.dev` が init-firewall.sh の allowlist に無い)であるため。SAFE 到達には govulncheck 導入 + FW 許可が別途必要(本作業スコープ外)。
- DES-001(`docs/design/01-tech-stack.md`)は Vite/Vitest をバージョン無記載で列挙のため設計書編集なし(§8 遵守)。
- フォールバック(未使用): vite6/vitest3 が広範に不安定化した場合は overrides のみ運用に退避可だが、その場合 critical(vitest)/high(vite 本体)は解消不可。今回は不要だった。

