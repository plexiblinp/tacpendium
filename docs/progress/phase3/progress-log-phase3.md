# 進捗ログ（フェーズ3 期間・M13〜M24 ＋ 改善レーン（〜2026-09-01））— アーカイブ

| 項目 | 内容 |
|------|------|
| 文書ID | PROGRESS-LOG-PHASE3 |
| 用途 | `docs/progress/progress-log.md` の L3183〜L5235（移設前 commit `389409f3`）を **1 字も書き換えずに** 移したもの（`/cleanup_docs` 2026-09-22・開発者指示＝`docs/progress/cleanup-report-20260922.md` Q1）。**★この時代の多くのサブは完了報告を持たず、本ファイルが唯一の記録である** |
| 行番号の対応 | **本ファイルの行 n ＝ 移設前 `progress-log.md` の行 n＋3171**（逆に、歴史記録中の `progress-log.md:NNN`〔NNN が 3183〜5235〕は本ファイルの行 NNN−3171）。**★本表の行数を変えないこと**（式がずれる） |
| 更新 | **凍結。追記しない。** 新しいサブの索引行は `docs/progress/progress-log.md` へ書く。見出しの ID は `scripts/check-progress-log-index.sh` が本ファイルも走査して照合する |

---

## M13-01: コンボ CSV エクスポート/インポート(FR401/405)実装(2026-06-28)

先行成果物(`autopilot-combomgr/projects/combo-export-csv` 往復ロジック + `combo-csv-import` 検証層)を `internal/service/comboio/csvcore/` へ**ソースコピー+改修統合**(replace 解消・両 Go 一体化)。案A(DES-005 §5.13/§5.14・CHANGE-050 契約)準拠。

### Plan Mode 確定方式(§3.4 全 8 項目)

- **starter 再導出**: export は starter 列を持たず、import 時にレシピ先頭ステップの解決済 move_id を `starter_move_id` とする(VAL-C03 整合・combo.Service.Create は StarterMoveID 直接受領)。**レガシーな「保存 starter ≠ レシピ先頭」のコンボは再 import で先頭へ正規化される**(import 後は常に starter==先頭となり VAL-C03 WARNING は構造的に不発。PUT 時の自動補正と同型でデータ破壊ではない・指示書 §3.4-1)。
- **重複動作**: **skip + 新規追加のみ(既定 skip)**。上書きは繰延 → **CHANGE-051** 起票(DES-005 §5.14 との差分)。
- **タグ解決**: name(user スコープ)で既存解決、無ければ `tag.Service.CreateTag` で新規作成。空 name は VAL-T02 WARNING。
- **セットプレイ別ファイル**: `parent_combo_local_id` で親解決(同一バッチ local_id or 既存実 ID)。親が取込対象外/失敗なら当該 setup スキップ+レポート。
- **code→id**: VAL-I06(character 不在)= ERROR 除外、VAL-I07(move 不在)= WARNING で move_id NULL。char/move リポジトリ参照の遅延キャッシュ resolver(`CodeLookup` 実装)。
- **上限**: 1000 行 / 10MiB(統合元 DefaultMaxRows/DefaultMaxBytes、movesimport の 5000 と別)。
- **無害化担保層**: service で再 export 時 `'` 接頭辞(VAL-I10・対称剥がしで往復同一性維持)、frontend で React 既定エスケープ + URL 非リンク化(プレーン描画)。
- **取り込み単位/json タグ**: csvcore へ一体コピー、json タグは CSV 専用 snake_case、API 境界 dto は camelCase 別建て(CLAUDE.md §4)。
- **型整合(§4.9)**: DriveDamage `*int→*float64`(REAL・小数 -6〜6・VAL-C13)、起き攻め 6 列 `bool→*bool`(nil/false 区別)、`local_id` 列追加。
- **export 配送(開発者回答)**: in-memory ZIP(`archive/zip`+`bytes.Buffer`・ディスク一時ファイルなし)。import は zip 自動展開で往復対称。

### 成果物

- BE: `internal/service/comboio/csvcore/`(契約/DTO/export/import/validate/sanitize)、`internal/service/comboio/`(service/lookup/export/import/types)、`internal/api/comboio/`(handler/routes/dto)、`cmd/combomgr/main.go` 配線。
- エンドポイント: `GET /api/export/csv`(zip)・`POST /api/import/csv/preview`・`POST /api/import/csv`(multipart combo_file/setup_file・zip 自動展開・selected[]・dupAction)。
- FE: `web/src/features/combo-io/`、画面13 `ComboExportPage`・画面14 `ComboImportPage`、router/Header 導線。

### 自己テスト結果

- **Go: 26 ケース全通過**(2 回のレビュー取り込み後。当初 13 → +6 → +7)。csvcore 11(往復 DeepEqual〔local_id/drive_damage 小数/oki nil-false/setplay〕・式注入無害化・式トリガ 4 種・drive_damage 範囲・CodeLookup・行数上限・サイズ上限 VAL-I01・不正 UTF-8 VAL-I02・空 name タグ VAL-T02・列欠落・setup 往復)+ comboio service 8(実 DB: export→zip→再 import 重複 skip・新規+タグ作成+starter 再導出・setplay 親解決・setplay 親失敗スキップ・未知 move NULL 化・部分成功・冪等 skip・add 完全重複→failed)+ comboio handler 7(httptest: Export 正常/range 不正 400・Preview combo_file 欠落 400/**容量ガード 10MiB 超 400**/正常・Commit 正常〔dupAction 既定 skip〕/add)。
- **Vitest: 3 ケース**(rowNeedsConfirmation)。全体 538 通過。`pnpm lint`(tsc)・`vite build` 緑。
- **レビュー取り込み(第1回・指示書代替)**(fresh subagent → 自動トリアージ。詳細 `docs/progress/phase3/m13-01-review.md` 末尾): 採用 6 / 不採用 4(不採用は中1・低3、理由付き)。**「高」指摘の不採用ゼロ**。採用分 = zip 解凍爆弾ガード + body 上限、ParseSetupsCSV の UTF-8 検証、テスト 6 ケース追加。
- **レビュー取り込み(第2回・チェックリスト準拠)**: 専用チェックリスト `docs/instructions/phase3/reviews/M13-01-review-checklist.md`(設計担当作成・初回実行時は不在→後日配置)に厳密準拠して fresh subagent 再レビュー。詳細 `docs/progress/phase3/m13-01-review-checklist.md`。**§9 重大ゼロ・完了承認可**。自動トリアージ: 採用 3(handler httptest 6 ケース新設〔CLAUDE.md §5 準拠〕・starter 正規化の明示追記・export サイレント打ち切りの slog 警告)/ 不採用 2(理由付き)/ 質問は実機確認で解決。
- **既知の制約**: PDF/PNG/クリップボード = M13-02。英語ロケール除外。**上書き(重複動作)未実装**(CHANGE-051)。
- **E2E**: `web/e2e/combo-csv-io.spec.ts` を追加(インポート プレビュー→一部除外→実行→レポート→一覧反映 + エクスポート zip DL、self-contained・draft 取込で冪等)。**devContainer で実行・1 passed を確認済み**(2026-06-28)。**開発者環境で `make e2e` 全 spec 実行 = 14 passed + 1 flaky(`combo-crud.spec.ts` はコールドスタート由来のフレークでリトライ通過=非回帰。M13-01 無関係)を確認**(チェックリスト §4.3/§7 質問1 解決)。当初 Playwright ブラウザの DL が FFmpeg で失敗したが `NODE_OPTIONS=--dns-result-order=ipv4first pnpm exec playwright install chromium-headless-shell` 再試行で取得でき(初回失敗は transient)、webServer 自動起動(`go run` + `pnpm dev`・reuseExistingServer)でグリーン。`make e2e` の 1 段目 `playwright install chromium` が FFmpeg DL で稀に止まる場合はブラウザ取得済みなら `pnpm e2e` 直叩きで可。

## M13-02: コンボ PDF / PNG / クリップボード エクスポート(FR402/403/404)実装(2026-06-28)

人が見る形式(FR402 PDF / FR403 PNG / FR404 クリップボード)を画面13 エクスポートへ追加。**正道方針**(単独=詳細・複数=比較表・セットプレイ同梱・FR404 HTML クリップボード新規)。先行内製成果物 `autopilot-combomgr/projects/combo-export-image` の **PNG/PDF ラスタ化コアをソースコピー**し、比較表・setups 同梱・FR404・表示項目選択は本体側で新規付加。**生成はすべてフロント側**(DOM→画像/PDF、Clipboard API)で、新規 BE エンドポイント・サーバ FS 書込はゼロ(Go 変更なし)。

### Plan Mode 確定方式(指示書 §3.4 全 7 項目)

- **統合範囲**: `combo-export-image` から **ラスタ化コアのみ**(`capture.ts`=html-to-image / `pdf.ts`=pngToPdf / `types.ts`)を `web/src/features/combo-io/export-image/` へコピー。render 層(`demo/list`)は日本語固定・setups/比較表なしのため不使用、出力レイアウトは本体既存表示と整合させ React で新規。依存追加 `html-to-image@1.11.13` / `pdf-lib@1.17.1`(ともに `node_modules` 実体で **MIT 確認**)。
- **単独 vs 比較表の切替**: 出力対象コンボ数で決定(1=詳細§5.6 / 2 件以上=比較表§5.8)。`ComboExportDocument` の `data-export-mode` で表現。
- **setups 同梱**: コンボ直下に「名称: レシピ」(名称未設定はレシピのみ)を並べ、全形式に同梱(CSV の別ファイル方式とは別思想)。
- **FR404 形式**: `ClipboardItem({"text/html": <table>, "text/plain": TSV})` を `navigator.clipboard.write`。単独=2 列(項目|値)、複数=列:各コンボ/行:項目。フォールバック階段(write→writeText→throw)。
- **ラスタ/ベクター**: **ラスタ**採用(DOM→PNG→PDF・日本語はブラウザフォント解決)。ベクター PDF は後続。
- **表示項目選択**: `export-items.ts EXPORT_ITEMS` を**単一の真実源**とし、画像レイアウト・クリップボード双方が同じ `buildComboFields` を参照。既定全選択・キャラ名/始動状況は常時出力。
- **生成所在**: フロント生成のみ。対象は参照系 `GET /api/combos`(ID 解決)+ `GET /api/combos/{id}`(setups/steps 込み詳細)から取得。BE 追加なし。

### 成果物

- `web/src/features/combo-io/export-image/`(`capture.ts`/`pdf.ts`/`types.ts`〔ソースコピー〕・`render-and-capture.tsx`〔画面外 React 描画→capture→DL〕)
- `export-items.ts`(表示項目定義)・`export-model.ts`(値整形 = 既存 `features/combo/utils`・`customStates` 再利用)・`export-layout/ComboExportDocument.tsx`(単独/比較表レイアウト)・`clipboard.ts`(HTML 表/TSV/ClipboardItem)・`export-data.ts`(range→ids→詳細取得)
- `pages/ComboExportPage.tsx`(形式選択 csv/pdf/png/clipboard + 表示項目 UI。**CSV 経路は不変**)・`combo-io/api.ts`(`triggerDownload` を export 公開)
- `web/package.json`(html-to-image / pdf-lib 追加)

### 自己テスト結果

- **Vitest 28 ケース新規**(export-model 8 / clipboard 12 / ComboExportDocument 4 / render-and-capture 4)。形式別生成・単独/複数のレイアウト選択・setups 同梱・ClipboardItem(html+plain)+ フォールバック 4 経路・表示項目選択・日本語/エスケープ・後始末を網羅。**全 566 件通過**(既存非回帰)。`pnpm lint`(tsc)・`vite build` 緑。
- **レビュー取り込み**(チェックリスト `docs/instructions/phase3/reviews/M13-02-review-checklist.md` 準拠・fresh subagent → 自動トリアージ。詳細 `docs/progress/phase3/m13-02-review.md` 末尾): **§9 重大ゼロ・「高」指摘ゼロ**。採用 = 出典ヘッダ license 表記の正確化 + 画像警告閾値 30→20 + 本 DoD ドキュメント整備。不採用 3(低・理由付き = 同時取得上限/即時 revoke〔既存流用〕/行順)。
- **既知の制約**: ラスタ PDF(テキスト非選択。ベクターは後続)/ ページ分割なし(対象多数は canvas 上限 16384px・閾値 20 で事前警告)/ 日本語はブラウザフォント依存。
- **手動/E2E**: 画像生成の実描画・スプレッドシート貼付の表化目視・各ブラウザのクリップボード権限挙動は手順書/実機で別途確認(§5.2)。

### 設計担当への申し送り(実装で具体化した出力契約・DES 反映要否は設計判断)

- **比較表の既定項目が §5.8 の列挙を上回る(superset)**: 既定で `driveDamage`/`driveStart`(ドライブゲージ開始残量)/`saStart`(SAゲージ開始残量)/`situation`/`customStates` も比較表に出る(§5.6 詳細項目を含む)。表示項目選択で解除可・**詳細と比較を単一真実源で兼ねる**ための設計。§5.8「全項目常時表示」列挙との厳密な齟齬の許容可否、DES-005 §5.8/§5.13 の明確化要否を設計判断されたい。
- **比較表のセットプレイ列**: §5.8 は「名称一覧(名前未設定時はレシピ先頭)」だが、本実装は同梱方針(§5.13「コンボの下にセットプレイ」)と統一して「名称: フルレシピ」を出す(richer 方向)。
- **FR404 クリップボード HTML 形式**: `<table border="1">`、単独=2 列(項目|値)/複数=列:各コンボ・行:項目。改行は HTML `<br>`、TSV は ` / ` 畳み・タブは空白化(行崩れ防止)。HTML エスケープあり。
- **行順**: 出力は `EXPORT_ITEMS` 配列順(recipe→damage→…→oki 6 行→setups→tags→memo)。§5.8 の行順(damage→route、有利フレームは oki の後)と一部相違(レイアウト細部)。

---

## M14-01: スキーマ整理(moves 観測不能6列削除＋recovery 追加＋raw_data 退避キー除去)(2026-06-30 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go build ./...` | ✅ |
| `go test ./...` 全通過 | ✅ |
| `cd web && pnpm exec tsc --noEmit`(lint) | ✅ |
| `pnpm exec vitest run` 全通過(566 テスト) | ✅ |
| migration 000018 up/down 検証(`TestRun_Migration000018_SchemaCleanup`) | ✅ |
| レビュー(fresh subagent)→自動トリアージ取り込み(`docs/progress/m14-01-review.md`) | ✅ 重大ゼロ |
| 進捗ログ更新 | ✅ |

### Plan Mode 着手前確認(指示書 §3.4 の7項目・実コードで裏取り)

1. **削除6列の消費者 grep = 0 件**: DB列名・Go フィールド名・TS フィールド名の3表記で全数 grep。recipe_cache/比較/一覧/combo 経路に消費なし(残ヒットは M14-01 注記・温存する import 本体・削除検証テストのみ)。`damage` は削除対象外で温存。
2. **参照経路の全列挙**: Go 11 ファイル + FE 3 ファイル + マイグレを網羅(下記成果物)。
3. **recovery 仕様**: INTEGER・NULL 可・手入力。model/DTO(MoveResponse 一覧・MoveDetailResponse 詳細・UpdateMoveRequest)/repository(MoveListItem・UpdateMoveFields・全SQL・scan)/FE 型/MoveEditGrid に追加。一覧レスポンスにも露出(グリッドが一覧データで編集する導線のため)。既存 ryu 56 行は NULL 据置(backfill は M14-03)、total 非再計算。
4. **raw_data UPDATE 方式**: SQLite `json_remove` で退避5キー(command/condition_ja/condition_en/properties_extra/import_notes)のみ除去、notes/notes_tool 温存。除去後の空オブジェクト行は `json_each` カウント 0 判定で NULL 化。`json_remove`/`json_each` の modernc.org/sqlite 動作はマイグレテストで実証。
5. **マイグレ 000018 技法**: plain `ALTER TABLE moves DROP COLUMN`(SQLite 3.35+、前例 000008/000013)。削除6列は索引・FK 非参照のため再構築不要。ALTER と UPDATE のみで子行 DELETE を伴わず FK=OFF×明示DELETE 同居なし(digest §5)。down で6列を元型(TEXT/INTEGER)復元・recovery 削除(値・退避キーは復元不可=000008/000013 down と同方針)。
6. **警告再導出の縮小**: WarningCode から `unknown_properties`/`unknown_combo_scaling_key` を撤去、StoredMove/DeriveStoredWarnings から削除列参照を除去、`total_null`/`extra_throw`(+取込時 `recovery_word`)は温存。movesimport パッケージ・取込エンドポイント・画面17 は温存(削除は M14-02)。FE move-warning.ts(共有SSOT)も温存。
7. **total の扱い**: 既存行 stored 据置・再計算なし。

### 成果物(修正・作成ファイル)

- **マイグレ(新規)**: `migrations/000018_cleanup_moves_unobservable_columns.{up,down}.sql`
- **Go**: `internal/model/move.go`・`internal/model/doc.go`・`internal/api/move/{dto,handler}.go`・`internal/repository/move/{repository,queries,edit,upsert,rush}.go`・`internal/service/movesimport/{types,warning,parse}.go`・`internal/service/move/service.go`・`internal/api/movesimport/dto.go`
- **FE**: `web/src/features/moves/{types.ts,MoveEditGrid.tsx}`(move-warning.ts は温存)
- **テスト**: `internal/infra/migration/migrate_test.go`(000018 up/down + 退避キー除去 + recovery NULL 据置)・`internal/api/move/handler_test.go`・`internal/service/move/service_test.go`・`internal/service/movesimport/{warning,parse}_test.go`・`internal/service/combo/service_test.go`・`web/src/features/moves/MoveEditGrid.test.tsx`

### 自己テスト結果(ケース数)

- **Go**: 全パッケージ通過。新規/更新 = マイグレ 000018 専用テスト 1(up: 6列消失・recovery 追加・退避5キー除去・notes/notes_tool 温存・空→NULL化、down: 6列復元・recovery 削除)、handler PATCH recovery 更新・反映 1、warnings 縮小(unknown_* 不在)1、warning_test の unknown ケース撤去、service の properties 検証撤去→raw_data 検証へ振替 1。`dbtest.Setup` 経由で全既存テストが新スキーマで通過(M9-1 波及)。
- **FE**: Vitest 全 566 通過。MoveEditGrid 14 ケース(recovery 整数が `{recovery:13}` で PATCH に乗る・削除6列欄なし・notes_tool 非回帰・warnings から撤去2コード除去・aria-label 日本語化)。tsc clean。

### 既知の制約

- 既存 ryu 56 行の `recovery` は NULL 据置。配布 seed 投入・recovery backfill は **M14-03**。
- `total` 既存値は据置(再計算しない)。
- raw_data 退避5キーと削除6列の値は down で復元不可(schema のみ復元)。
- `service/movesimport` の `validateComboScaling`/`comboScalingKeys`(呼出元消失で未使用化)・`normalizeProperties`/`IsKnownProperty` は M14-02 まで温存(パッケージ整理は M14-02 越権回避)。

### M14-02 への followup(レビュー自動トリアージ由来・取りこぼし防止)

- **(F1)** `internal/service/movesimport/parse.go` の `validateComboScaling`/`comboScalingKeys` が未使用化。M14-02 の movesimport 整理で除去すること。
- **(F2)** FE `web/src/features/import/types.ts` の `comboScaling`(およびプレビュー欄)と backend `internal/api/movesimport/dto.go previewRowDTO`(M14-01 で2フィールド削除済)のテンポラリ契約ずれ。M14-02 の画面17 削除タスクに含めること。

### 設計担当への申し送り(実装で具体化した点・DES 反映は設計判断)

- **DES-003 §3.3(moves 列・raw_data キー構造)**: 観測不能6列削除・`recovery INTEGER`(NULL 可・手入力)追加・raw_data 退避5キー除去(notes/notes_tool 温存、空→NULL化)を反映する CHANGE(054〜)が必要。
- **DES-005 §5.18(技編集グリッド)**: properties の Select 編集欄・combo_scaling の詳細編集欄を削除し、recovery 整数入力欄(列「硬直」、既存 total/フレームと同方式)を追加。表示列の properties→recovery。
- **DES-002 §4.2(GET/PATCH /api/moves)**: PATCH フィールドから削除6列を除去し recovery を追加。GET warnings 再導出から `unknown_properties`/`unknown_combo_scaling_key` を縮小(`total_null`/`extra_throw` のみ)。
- **実装上の具体化**: (a) raw_data 空オブジェクト行は NULL 化(DES-003「空なら省略」準拠)、(b) recovery FE は整数入力(`parseNum`、`-`/`e`/`.` は `Number.isFinite` で弾く既存方式)、(c) `MoveResponse`(一覧)にも recovery を露出(グリッドが一覧データで編集初期値を取るため)。

---

## M14-02: 取込パイプライン段階削除(共有シンボル中立移設→movesimport 削除→画面17 除去・FR704 降格)(2026-06-30 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go build ./...` | ✅ |
| `go vet ./...` | ✅ |
| `go test ./...` 全通過 | ✅ |
| `cd web && pnpm tsc --noEmit` | ✅ |
| `pnpm build` | ✅ |
| `pnpm vitest run` 全通過(554 テスト) | ✅ |

### Plan Mode 着手前確認(指示書 §3.4 の 7 項目・実コード確認)

1. **共有シンボル再 grep**: `service/movesimport` を参照する温存側は `internal/api/move/dto.go`(`WarningCode`)・`internal/api/move/handler.go`(`StoredMove`/`DeriveStoredWarnings`)の **2 ファイルのみ**。`service/move/service.go:124` はコメント言及のみ。**`IsKnownProperty` の実消費者はゼロ**(M14-01 で properties PATCH 検証を撤去済み)→ 移設せず削除。repository `UpsertMove`/`UpsertOfficialJaAlias` は取込専用と確認(技編集は `ListByCharacter`/`GetByID`/`UpdateFields`/`InsertRushVariant` のみ使用)。
2. **移設先・対象**: 中立パッケージ `internal/service/movewarning` を新設(§9.2 許容の命名)。`WarningCode` 型+値 `total_null`/`extra_throw`・`StoredMove`・`DeriveStoredWarnings` を移設。`recovery_word` は取込 parse 専用のため移設せず movesimport と共に消滅。依存方向を技編集→movewarning の一方向へ。
3. **movesimport 削除範囲**: `internal/service/movesimport/`(types/warning/parse/service + 3 テスト、F1 dead code `validateComboScaling`/`comboScalingKeys` 含む)・`internal/api/movesimport/`(handler/routes/dto〔F2 previewRowDTO〕)。`cmd/combomgr/main.go` の import 2 行・wiring・ルート登録を除去。
4. **画面17・FE 取込削除範囲**: `web/src/features/import/`・`web/src/pages/ImportMovesPage.tsx`(+test)・`web/e2e/import-moves.spec.ts`。`router.tsx`/`Header.tsx` の導線除去。`move-warning.ts` は温存(死蔵ラベル整理のみ)、`features/moves/` は無編集。
5. **エンドポイント・テスト除去**: `RegisterRoutes` 除去で `POST /api/import/moves`・`/preview` 未登録。取込テスト除去後 `dbtest.Setup` 経由の残テスト全通過(参照切れ無し)。
6. **FR704 降格 CHANGE スコープ**: 製造は REQ/DES 直接編集せず。`docs/progress/m14-02-design-handoff.md` で設計担当へ申し送り(CHANGE-055 起票材料)。
7. **段階削除順**: G1 中立作成 → G2 参照差し替え → G3 movesimport+取込 repo メソッド削除 → F1 画面17/FE 削除+SSOT 整理。各段階で `go build`/`tsc` が通る順序をコミット単位で担保(994d4da=Go、b4cdd5c=FE)。

### Plan Mode 開発者確定事項(2026-06-30)

- **決定1**: `move-warning.ts` の死蔵3ラベル(`recovery_word`/`unknown_properties`/`unknown_combo_scaling_key`)を整理し `total_null`/`extra_throw` のみへ縮小。M14-01 が M14-02 へ繰延したフォローアップを消化。**指示書 §1.3「消失コードのラベルは M14-01 で整理済み」は実態と乖離**(実際は move-warning.ts に残存していた)。§2.5 例外条項により実コードを正とし、指示書は本サブ着手前に開発者が §1.3/§2.2/§2.4 を是正済み。
- **決定2**: 取込専用 repository メソッド `UpsertMove`/`UpsertOfficialJaAlias`(`upsert.go`・interface 宣言・`fakeRepo` モック2メソッド)を併せて削除。技編集の挙動は不変(未使用メソッドのみ除去)。

### 成果物

- **新規**: `internal/service/movewarning/movewarning.go`・`movewarning_test.go`。
- **修正**: `internal/api/move/{dto,handler}.go`(参照差し替え)・`cmd/combomgr/main.go`(wiring/ルート除去)・`internal/repository/move/repository.go`(interface 縮小)・`internal/service/move/service.go`(stale コメント整理)・`internal/service/move/service_test.go`(fakeRepo 縮小)・`internal/service/comboio/csvcore/rules.go`(stale コメント整理)・`web/src/router.tsx`・`web/src/components/Header.tsx`・`web/src/constants/move-warning.ts`(死蔵ラベル整理)。
- **削除**: `internal/service/movesimport/`・`internal/api/movesimport/`・`internal/repository/move/upsert.go`・`web/src/features/import/`・`web/src/pages/ImportMovesPage.tsx`(+test)・`web/e2e/import-moves.spec.ts`。

### 自己テスト結果(ケース数)

- **Go**: 全パッケージ通過。新規 = 中立 `movewarning` の `DeriveStoredWarnings` 単体テスト 5 ケース(total_null 付与/非付与・extra_throw 3件目以降・キャラ単位独立採番・非throw無視・空スライス形状)を `warning_test.go` から移植。技編集(`api/move` handler_test・`service/move` service_test)が中立参照で不変通過。`dbtest.Setup` 経由の全残テスト通過・取込テスト除去後の参照切れ無し。
- **FE**: Vitest 554 全通過・tsc clean・`pnpm build` 成功(画面17 削除で F2 契約ずれ解消)。画面18 warnings 表示は `move-warning.ts`(live 2 種)経由で不変。

### F1/F2/F3 の解消

- **F1**(movesimport parse.go dead code): movesimport パッケージ削除で解消。
- **F2**(FE `import/types.ts comboScaling` と backend previewRowDTO の契約ずれ): 画面17・features/import・movesimport 削除で両端消滅し解消。
- **F3**(取込が退避キーを raw_data に再生成し続ける一時状態): 取込パイプライン削除で恒久解消。**「M14-01〜M14-02 間は取込実行禁止」ガードレールは不要化**。

### 既知の制約・followup

- **moves-edit E2E の seed 依存(M14-03 へ繰延)**: `web/e2e/moves-edit.spec.ts`(温存対象=画面18 E2E)は編集対象 move を取込画面(`/import/moves`)経由で seed していたが、取込削除で seed 経路が消失。move 新規作成 API が存在しない(POST /api/moves なし)ため、**`test.describe.skip` + TODO(M14-03)で保留**(Plan Mode 回答 2026-06-30)。M14-03 の配布 seed 投入で ken 等に編集可能 move が生えた後、import 非依存の seed 前提へ書き換えて再有効化する。
- **E2E 非回帰**: 指示書 §5.3 の「画面18 move 編集 E2E 非回帰」は上記 skip により本サブでは未実施(Playwright は開発者ゲート)。tsc/vitest は非回帰。
- REQ-001 FR704 降格・DES-002/005 反映は設計担当が CHANGE-055 起票(`m14-02-design-handoff.md` 参照)。

---

## M14-03a: 画面18 E2E 再有効化(import 非依存・ryu 対象)(2026-07-01 完了)

### スコープ(指示書 v1.0.1 是正後)

- 本サブは **画面18 E2E(`moves-edit.spec.ts`)の import 非依存 再有効化のみ**。recovery backfill(当初 a に含めた ryu/ajg 分)は **M14-03b へ移設**(指示書 v1.0.1)。**seed マイグレ 000019 は作らない**。

### Plan Mode で確認した前提破綻(指示書 v1.0.0 → v1.0.1 是正の契機)

- 指示書 v1.0.0 §3.2/§1.4 は backfill 対象に **ryu/aki/jamie/guile** を挙げていたが、**aki/jamie/guile は `000017` で完全 DELETE 済み**(characters/moves/combos/preset_aliases を FK=OFF 下で依存順に明示削除)。HEAD の moves は **ryu の 56 技のみ**(すべて `recovery=NULL`)。`migrate_test.go TestRun_SeedRowCounts` も「ajg removed in 000017」を前提。
- ryu 分の recovery 手入力値も未受領。→ §9.3 と開発者判断で **E2E 先行・backfill 全体を M14-03b へ移設**。設計担当が指示書を **v1.0.1** へ是正。詳細は `docs/progress/m14-03a-design-handoff.md`。

### Plan Mode 着手前確認(指示書 §3.4 の 5 項目・実コード確認)

1. **E2E seed 方式**: move 新規作成 API は無い。既存 seed の **ryu(56 技)**を対象に `GET /api/games/1/characters` → `GET /api/moves?character_id=<ryu>` で編集対象行を取得(combo-csv-io.spec.ts と同じ API 起点)。取込画面(削除済み)には非依存。
2. **backfill 対象と値**: ajg 非存在＋値未受領のため **backfill は M14-03b へ移設**(本サブでは実施しない)。
3. **total 整合**: backfill を行わないため本サブでは対象外(既存 total は不変。M14-03b で扱う)。
4. **マイグレ 000019 技法**: 本サブでは **作らない**。既存マイグレ 000002〜000018 も非改変。
5. **テスト追従**: 000019 を作らないため `dbtest.Setup` 波及なし。Go テスト(`migrate_test.go` 等)は変更不要。

### 成果物

- **修正**: `web/e2e/moves-edit.spec.ts`(`test.describe.skip` 解除・TODO(M14-03) 除去・22 列 CSV/取込手順を撤去し ryu 既存 seed を対象とする import 非依存 spec へ全面書換え)。
- **新規(ドキュメント)**: `docs/progress/m14-03a-design-handoff.md`(前提破綻の申し送り・followup §C-1 更新依頼)。

### E2E の設計(import 非依存・冪等)

- 対象は `category ∈ {normal, unique}` かつ `is_aerial=false`(= `isRushEligible`)の ryu 技を **id 昇順先頭で決め打ち**。再実行しても同じ行を操作する。
- recovery(硬直・M14-01 追加列)を NULL から `8`・total を `25` に手入力 → 保存 → `GET /api/moves` に `recovery=8`/`total=25` 反映を `toPass` で検証(保存トーストに非依存)。
- ラッシュ版: ボタンが有効なら生成、既存(無効)なら生成せず、いずれも `rush_<code>`(category=rush_variant・originalMoveId あり)の存在を `toPass` で検証。UI は 409 を info 化(CHANGE-032)するため二重生成でも壊れない。
- 副作用: 共有 seed(ryu)の 1 技の recovery/total を永続変更し rush 版を 1 件生成するが、他 E2E/Go テストは当該特定値に非依存(Go は dbtest 一時 DB で独立)。

### テストケース数

- **E2E**: `moves-edit.spec.ts` = 1 シナリオ(recovery/total 編集→保存→GET 反映→ラッシュ版生成→グリッド反映)。skip 解除済み。
- Go/マイグレ: 変更なし(000019 未作成)。

### 残扱い・followup

- **recovery backfill は M14-03b で実施**(ryu を含む全 recovery 手入力値を b の seed 作業へ集約)。followup-backlog §C-1 の `M14-03a-e2e` は解消・`M14-03a-backfill` は M14-03b へ移設(設計担当が §C-1 を v1.0.1 に整合)。

---

## M15-02: info-mark ヘルプ機構(⑤⑩)＋「比較対象選択」ボタン改称(③)(2026-07-03 完了)

### 完了ステータス

指示書 v1.1.0 に基づき、純 FE・データ/API 契約不変で完了。③ は info-mark ではなくボタン改称(ラベル曖昧性の根治)、⑤ は info-mark 適用、⑩ は再利用可能機構の新設。Vitest・E2E とも緑。fresh subagent レビュー(`docs/progress/phase3/m15-02-review.md`)で重大指摘ゼロ。

### Plan Mode で確定した方式(§3.3 の 5 項目・実査結果)

1. **既存 UI 流用/i18n キー**: 既存 shadcn `Popover`(`web/src/components/ui/popover.tsx`・`@radix-ui/react-popover` 導入済・`TagSelector` 実績)を**流用**(自作再発明せず・playbook §4.6)。Tooltip も存在するが未使用で `TooltipProvider` 未マウントのため、クリック/タップで開きモバイル/LAN 対応(arch §10)しやすい **Popover を採用**。`help.*` i18n キーは main で未占有を確認し新設(digest §4 占有調査)。
2. **「選択モード」実在箇所・比較専用性(③)**: `ComboListPage.tsx`＋`MyComboPage.tsx` の 2 箇所(共通 hook `useSelectMode`)。実査で**比較対象選択の専用モード**(チェックボックス→`比較`ボタン→`/compare` 遷移。一括削除/タグ等の汎用マルチセレクトは兼ねない)と確認 →「比較対象選択」名は正確。両画面が同一 i18n キー参照のため i18n 値変更のみで同時改称。
3. **modifier 付与先(⑤)**: `ModifiersEditor.tsx` の `DialogTitle "ステップ編集"` 隣に info-mark を配置(modifier 概念そのものを説明する文脈位置)。
4. **適用範囲**: **③⑤ のみ**(③＝改称・⑤＝info-mark)。他項目(メタデータ・custom-state・起き攻め等)への info-mark 網羅は後続サブへ切り分け(playbook §4.11)。
5. **DES-005 CHANGE 要否**: **不要と判定**。info-mark は既存画面要素を変えない純付加 UX。③改称は DES-005 §5.6 が機能記述「選択モードトグル」で呼ぶ範囲のラベル文言変更で、画面仕様(表示要素・データ表示)は不変=自由改訂。DES 本体は製造で直接編集していない(要と判断されれば設計担当が起票)。

### 成果物

- **新規**: `web/src/components/InfoMark.tsx`(再利用可能な ⓘ ヘルプ機構。shadcn Popover 流用・lucide `Info`・`type="button"` でフォーム送信副作用なし・クリック/タップで開く)＋ `web/src/components/InfoMark.test.tsx`。
- **新規**: `web/e2e/m15-02-info-mark.spec.ts`(③改称スモーク・コンボ一覧+マイコンボの 2 画面パラメタライズ・seed 非依存 self-contained)。
- **修正**: `web/src/features/combo/components/ModifiersEditor.tsx`(`useTranslation` 追加・DialogTitle 隣に `InfoMark topic="modifier"`)＋ `ModifiersEditor.test.tsx`(info-mark 2 ケース追記)。
- **修正**: `web/src/locales/ja.json` / `en.json`(`help.modifier` 追加・`selectMode.enter` を「選択モード」→「比較対象選択」/「Select Mode」→「Select to Compare」へ改称。`locales.test.ts` の双方向 parity 維持のため en も同時追加)。

### test-id 命名規約(後続 M15 サブ参照・code-facts 再生成では捕捉されない)

- info-mark は **`info-mark-<topic>`** 系統(⑤＝`info-mark-modifier`。Popover 本文は `info-mark-<topic>-content`)。M15-01 の `combo-editor-*`(M15-overview §4.7.1)と**別系統で非衝突**。
- ③(改称)は info-mark を持たず、既存の選択モードボタンの test-id/導線を温存(ラベル文言のみ変更)。

### 適用箇所一覧

- ③(改称): `ComboListPage.tsx` / `MyComboPage.tsx` の 選択モード enter ボタン → ラベル「比較対象選択」(i18n `selectMode.enter`)。
- ⑤(info-mark)は 2 箇所(開発者フィードバックで追加):
  - `ModifiersEditor.tsx` DialogTitle 隣(topic=`modifier`・i18n `help.modifier`)= 編集ダイアログを開いた後の説明。
  - `RecipeBuilder.tsx`(コンボ編集)の「編集ボタンについて」見出し横(topic=`recipe-modifier`・i18n `help.recipeModifier`)= **追加ボタンの下・最初の編集ボタンの上**に配置し、編集を押す前に説明が読める。ステップ 1 件以上のときのみ表示(0 件時は編集ボタンが無いため非表示)。**当初レシピ legend 横に置いたが「分かりにくい」との指摘でこの位置へ移設**。
  - `SetupRecipeEditor.tsx`(セットプレイ編集)にも同じ「編集ボタンについて」見出し横(topic=`setup-recipe-modifier`・`help.recipeModifier` 再利用)= コンボ側と同一 UX(追加ボタンの下・最初の編集ボタンの上・ステップ1件以上で表示)。SetupRecipeEditor も `ModifiersEditor` を再利用するためダイアログ側 info-mark(topic=`modifier`)も同時に効く。
  - 各箇所は同画面(編集ダイアログ表示中)で共存し得るため **topic を分離**(test-id 重複回避): `modifier`(ダイアログ)/`recipe-modifier`(コンボレシピ)/`setup-recipe-modifier`(セットプレイレシピ)。

### テストケース数

- **Vitest**: InfoMark 単体 4 ケース(トリガ test-id 解決/未クリック時 content 非表示/クリックで説明表示/フォーム内クリックで submit 非発火)＋ ModifiersEditor 追記 2 ケース(info-mark-modifier 描画/クリックで説明表示・保存副作用なし)＋ RecipeBuilder 追記 3 ケース(ステップ1件以上で「編集ボタンについて」+info-mark 描画/0件で非表示/クリックで説明表示)＋ SetupRecipeEditor 追記 2 ケース(ステップ1件以上で描画/0件で非表示)。フロント全体 571 テスト緑(95 ファイル)。
- **E2E**: `m15-02-info-mark.spec.ts` = 2 ケース(コンボ一覧・マイコンボ各: ラベル「比較対象選択」表示・旧「選択モード」不在・押下で件数バッジ+選択解除出現・解除で復帰)。⑤ modifier の info-mark は E2E に含めず Vitest 担保(レシピ手順は move セレクタ test-id 不在で E2E では脆いため)。`make e2e` 既存スイート非回帰(16 passed。`moves-edit`/`combo-custom-states` に既存の timing flake がありリトライで緑・本変更と無関係)。

### 既知の制約・残扱い

- ⑤ modifier の info-mark 表示検証は **Vitest(`ModifiersEditor` 直接描画)で担保**。レシピ手順を E2E で組む方式は move セレクタに test-id が無く脆く前例も無いため**意図的に §5.2 のフル E2E から逸脱**(指示書 v1.1.0 §5.1 で決定済み)。
- 説明文は日本語のみ(英語ロケールは parity 維持のためキーのみ英訳を投入)。M16 依存概念(始動 vs 消費・技/非技 taxonomy)には踏み込まず(M15-07 の領分)。
- info-mark の他項目(メタデータ・custom-state・起き攻め等)への網羅は後続サブ or opportunistic。
- `make e2e` 実行時、`moves-edit.spec.ts` が pre-existing flaky(バックエンド rush-variant 生成の 30s タイムアウト)で 1 回失敗→リトライ成功。本サブの変更(info-mark・ラベル改称)とは無関係。

---

## M15-05: 表示整理・縦スクロール軽減(FB①)＋比較画面 生 ID バグ(FB②)(2026-07-04 完了)

### 完了ステータス

指示書 v1.0.1 に基づき、①②とも純表示層・非スキーマ・非破壊で完了。Vitest(FE 607 緑)・Go 全テスト・`make e2e`(18 緑)・本番ビルド緑。fresh subagent レビュー(`docs/progress/phase3/m15-05-review.md`)で**重大(高)/中の指摘ゼロ**・低のみ。

### ②比較画面 生 ID バグ ― 真因(症状≠真因)と修正層

- **症状**: 比較画面のみ始動技が「始動技#<id>」の生 ID 表示。一覧/詳細は正常。
- **真因層 = BE `repository.FindByID` の `StarterMoveCode` 補完漏れ**。共有ヘルパ `formatStarterStatus`(`web/src/features/combo/utils.ts:47`)は `starterMoveCode` が空だと生 ID にフォールバックする。比較は `useCompareCombos` → `GET /api/combos/{id}` → `service.Get` → `FindByID` 経由だが、`List`(`repository.go` の `findMoveCodesByIDs` バッチ補完)と異なり `FindByID` は `StarterMoveCode` を埋めていなかった。詳細画面はレシピ steps から技名を出し `formatStarterStatus` を使わないため露見せず、比較だけが詳細エンドポイントのデータを共有ヘルパに流して症状化していた。指示書 §3.3-2 の候補 **(b) 詳細クエリに名称が来ていない**が真因。
- **修正**: `FindByID` で `StarterMoveID != nil` のとき **List と同一の `findMoveCodesByIDs` を再利用**して補完(自作再発明なし)。**API 契約・スキーマ・DTO 不変**(既存 `starterMoveCode` を埋めるだけの加算的修正)。一覧/詳細の正しい表示は不変(正しい側を壊さない)。作成/更新後の `FindByID` 経由レスポンスにも技コードが乗り整合が向上。

### ①縦スクロール軽減 ― 方針(開発者選定)と実装

- **狭幅の理由実査**: 現行 `max-w-3xl` 単一縦積みは form 系ページ共通デフォルトで**当画面固有のレスポンシブ意図なし**(データ表示系は `max-w-7xl`)= 指示書 §3.3-4 の(b)。**DES-005 §5.7 は「PC:仮想コントローラと入力フォームを横並び可」/§5.6 は「PC 2カラム」を既定済み(未実装)**。
- **サンプル HTML 3案(planA ver1/2/3)＋ before を製造が作成**(`tmp/prototype-20260704/`・非コミット)し開発者が目視選定 →**ver2+ver3 複合**を採用。
- **実装**: `ComboEditorPage` を `max-w-3xl`→`max-w-6xl`。`ComboEditor` を PC(lg+)で**非対称2カラム**(`lg:grid-cols-[5fr_7fr]`・左=基本情報系/右=レシピ広め〔仮想コントローラが広いため〕+セットプレイ)、lg 未満は単一カラムへ落ち**従来のモバイル縦積みを維持**。**起き攻め/マイコンボ/タグ**を新規 `CollapsibleFieldset`(fieldset 見た目維持の軽量ラッパ・**初期展開**・`aria-expanded`/`aria-labelledby`/`aria-controls` 付与)で折りたたみ可に。**キャラ固有状態は折りたたまず**、複数時に横並び(auto-fit)。**全項目温存・機能不変**。
- **既存部品は内部不変で流用**: `RecipeBuilder`(全技一覧プルダウン含む・仮想コントローラに載らない技のため必須)/`VirtualController`/`TagSelector`/`SetupRegistrationSection`・`SetupInputRow`(ステップ毎編集)。
- **状況入力(position/stance/hit/size)は現行グリッドに混在のまま**(将来のプルダウン→ボタン化は別途・開発者確定)。

### test-id 命名(後続 M15 サブ参照)

- 折りたたみ節に **`combo-editor-<section>-section`**(`oki`/`mycombo`/`tag`)を新設。既存 `combo-editor-<field>`(M15-01)/`combo-editor-okiMeatyNeutralTechThrow` 等と `-section` サフィックスで非衝突。

### DES-005 CHANGE 要否(§3.3-5 判定)

- **①②とも不要**。① は §5.7/§5.6 の既定レスポンシブ(PC 横並び/2カラム)の実装で画面仕様・項目不変。② は §5.8「始動技(技名)」表示の**バグ修正**(生 ID は仕様外)。製造は DES 本体を直接編集していない。

### テストケース数

- **Go**: `TestRepository_FindByID_StarterMoveCode`(有効 ID→補完 / nil→nil の 2 ケース。`List` テストのミラー)。
- **Vitest**: `CompareTable` に②回帰 1 ケース(技名表示・生 ID 非表示・実装非依存)/`ComboEditorBasicFields` に①の 全項目温存 1・折りたたみ初期展開 1・トグル動作 1 の計 3 ケース。FE 全体 607 緑。
- **E2E**: `make e2e` 既存 18 スイート非回帰(combo-crud=編集フロー/custom-states/B-7 仮想コントローラ 含む緑)。実画面スクショ(PC 2カラム/スマホ単一)で目視確認。

### モデル・レビュー

- ② の真因は BE(FindByID)まで及んだが修正は既存ヘルパ再利用の小規模のため Opus 格上げ不要(セッション Opus 4.8 で実施)。fresh subagent レビュー重大指摘ゼロ。低指摘のうち a11y(aria 付与)・全項目温存テスト・本 progress-log 追記を採用、FindByID 追加クエリ(意図的・軽微)・legend の JP ハードコード(コンポーネント全体の既存課題)は不採用として記録。

### 既知の制約・残扱い

- キャラ固有状態の横並びは Ryu が 1 状態のため**実機での複数横並びは未検証**(実装先行)。複数状態キャラ登場時に目視確認。
- 情報過密の最終判断は静的コード外(実機操作)。開発者スクショ確認で非悪化を確認済み。
- `CollapsibleFieldset` の legend は JP ハードコード(`ComboEditorBasicFields` 全体が i18n 未適用の既存課題。将来 i18n 化時に本節も対象)。

### ラウンド2(2026-07-04・開発者追加要望・一部スコープ外を同時実施)

ラウンド1後の追加要望(登録/編集画面のさらなる縦圧縮・入力体験改善)。全 FE 表示層・非スキーマ・非破壊。Vitest 615 緑・`make e2e` 18 緑・本番ビルド緑・実画面スクショ(PC/スマホ)確認済み。

- **全セクション折りたたみ化**: 基本情報/キャラ固有状態/起き攻め/その他情報/レシピ/セットプレイを `CollapsibleFieldset` 化(**初期=全展開**=開発者確定)。
- **メモ/マイコンボ/タグを「その他情報」節に統合**(中身は内部不変)。
- **仮登録トグルをキャンセル導線の隣へ + Checkbox→shadcn Switch**(ラッシュ版と同一部品)。edit は基本情報末尾で Switch。testid `combo-editor-draft-checkbox` 据置(Radix Switch も click 応答、E2E 非回帰確認)。
- **キャラ固有 bool(電刃錬気)を Checkbox→Switch**(off で `undefined` 維持)。testid 据置。
- **キャラクター選択をコンパクト化**(単一行・小アバター+プルダウン、大名前の重複除去)。
- **⑩ レシピ「一目で分かる欄」**: 新規 `formatRecipeLine(steps, moves)`(`utils.ts`)で編集中 steps を**技名(公式日本語/nameJa)1行**に整形し、レシピ節・各セットプレイ行に**常時表示のサマリ**(`CollapsibleFieldset` の `summary` スロット新設)。**枠は再利用可能**に作成。
- **既存部品は機能内部不変**: `RecipeBuilder`(全技プルダウン/`VirtualController`/step 編集)・`TagSelector`・`SetupRecipeEditor`。折りたたみ/サマリのため外枠 fieldset→`CollapsibleFieldset` へ差し替えたのみ。
- **テスト**: `formatRecipeLine` 5 ケース、`RecipeBuilder` サマリ/折りたたみ 3 ケース、`ComboEditorBasicFields` の flag アサーションを `role="switch"` へ更新・節統合に追従。

#### ⚠ DES-005 §5.7 CHANGE 要(設計担当が起票)

本ラウンドは §5.7 の表示項目/レイアウト仕様の改訂を伴う。**製造は DES 本体を編集していない**。設計担当は以下を反映して起票のこと:
- 表示項目1・2(キャラクター情報バー+プルダウン)の**コンパクト単一行化**(大名前の重複除去)。
- 表示項目3(仮登録トグル)の**キャンセル導線隣への配置 + Switch 化**。
- 表示項目6(キャラ固有 flag)の **Switch 表記**(§5.7 は既に「type=flag→トグル」と規定=表記整合)。
- メモ/マイコンボ/タグ(表示項目11-13相当)の**「その他情報」グルーピング**。
- 各セクションの**折りたたみ(初期展開)**、レシピ節の**技名1行サマリ欄の新設**。

#### ⚠ 残課題(⑩ の正規 notation 解決・設計/BE 連携)

- ⑩ のサマリは**クライアント側の技名近似**。サーバの正規 notation(`GET /api/combos/:id/recipe`・プリセット解決)は**保存済み combo id 必須**で編集中は取得できず、かつ**プリセット未実装**で現状は公式日本語へフォールバックするため技名で近似した。将来、編集中(未保存)レシピに対する正規 notation 解決(プリセット適用)を提供する場合は BE/設計の対応が必要。`formatRecipeLine` の呼び出し箇所を差し替えれば移行可能な設計にしてある。

---

## M15-06: 初回オンボーディング(FB⑯)(2026-07-04 完了)

### 完了ステータス

指示書 v1.2.0 に基づき、**⑯初回オンボーディングのみ**(⑰上級者モードは M15-05 の `CollapsibleFieldset` 折りたたみで充足済みのため対象外)を完了。非スキーマ・非破壊(DB/API/`ConfigResponse` 不変)。Vitest 641 緑(全体)・`tsc -b --force` 差分ゼロ・`make e2e` 18 緑・fresh subagent レビュー(`docs/progress/phase3/m15-06-review.md`)で**重大(高)指摘ゼロ**(高2件はいずれも本報告書の欠落そのものが原因であり、本追記により解消)。

### Plan Mode 確定内容(指示書§3.3 #1〜#5)

1. **既存の空状態/ガイド/初回導線の実在**: 実査の結果、オンボーディング/空状態/ツアー系 UI は既存に一切なし(`WizardPage` はサーバー側 `isInitialized` フラグによる別物の初回セットアップウィザードで無関係)。`web/src/lib/browser-storage.ts` の `createLocalStorageHelper<T>` は既存(`combo-list-columns-v1` 前例あり)のため自作再発明せず流用。
2. **オンボーディングの形式と再表示**: **Home バナー(スマホ専用・`OnboardingBanner`)＋ コンボ一覧の空状態 CTA(PC/スマホ両対応)** の2本立てに確定(開発者確認・推奨案採用)。DES-005 §5.2 実査で **Home 画面はスマホ専用**(PC/タブレットは一覧へ直行)と判明したため、Home バナーのみでは PC ユーザーに届かず、一覧空状態 CTA を追加して補完。押し付けず(初期表示のみ)・スキップ可(閉じるボタン)・再表示可(設定画面)。「初回か」の判定は `onboarding-seen-v1`(localStorage・`browser-storage.ts` 経由)。簡易ツアー等の高度化は指示書§1.3のスコープ外方針どおり見送り。
3. **メニュー可読性の改善範囲**: 実査で `Header.tsx` の「現在ページ」表示と「プリセット管理」等の disabled(未実装)表示が**同一の `text-gray-400`** で視覚的に区別できない実バグを発見。開発者確認の結果、**この視覚区別修正のみ**(過度な改変をしない・最小スコープ)に確定。ナビ構成・遷移は不変。
4. **test-id・命名**: 既存規約(kebab-case・feature 接頭辞)を grep 実査した結果、Header/Footer には既存 test-id が無く、Vitest は `getByText`/`getByRole` ベースで統一されていたため、本サブでも新規 test-id は追加せず既存書式に合わせた。
5. **DES-005 CHANGE 要否**: 下記「DES-005 CHANGE 要否」節のとおり判定。

### 実装内容

- **`web/src/features/onboarding/`**(新規ディレクトリ): `onboarding-storage.ts`(`onboarding-seen-v1` キーで `createLocalStorageHelper<boolean>` を生成)・`OnboardingBanner.tsx`(Home 画面に表示・閉じるとフラグ永続化)・`OnboardingResetButton.tsx`(設定画面用・フラグ削除+toast)。
- **`HomePage.tsx`**: 主要機能ボタン群の直前に `OnboardingBanner` を追加。
- **`ComboTable.tsx`/`ComboListPage.tsx`**: コンボ0件・フィルタなしの既存空状態メッセージ(`comboList.empty`)に `newComboHref` prop 経由で新規登録 CTA リンクを追加。`ComboListPage` で文脈キャラ付き href(CHANGE-039)を一元化し、既存の情報バー内ボタンと空状態 CTA の両方へ供給(DRY化)。`hasActiveFilters`(フィルタ起因の0件)・`emptyMessage`(MyComboPage、CHANGE-039-errata により新規登録導線なし)の各分岐は非対象のまま維持。
- **`Header.tsx`**: デスクトップ nav・モバイル Sheet メニューの両方で、現在ページの `text-gray-400` を `text-blue-600` に変更(disabled 項目は `text-gray-400` のまま)。ルーティング・`pointer-events-none`・`aria-current` は不変。
- **`SettingsSectionDetails.tsx`**(設定画面「詳細」節): `OnboardingResetButton` を追加。押下で `onboarding-seen-v1` を削除し toast 表示。
- **i18n**: `onboarding.*`(bannerTitle/bannerBody/dismiss)・`comboList.emptyCta`・`settings.details.onboardingReset*` を ja/en 両方に追加。`locales.test.ts` パリティ確認済み。

### DES-005 CHANGE 要否(§3.3-5 判定)

- **CHANGE 要(設計担当が起票)**: 以下3件は DES-005 に記載のない新規表示項目のため、CHANGE-056〜058 の前例(軽微な追加表示要素も正典化)に照らして起票対象と判断する。製造は DES 本体を直接編集していない。
  - §5.2 ホーム: 初回オンボーディングバナー(表示項目リストへの追加)。
  - §5.4 コンボ一覧: 空状態時の新規登録 CTA。
  - §5.16 設定「6. 詳細」: 初回ガイド再表示ボタン。
- **CHANGE 不要**: Header.tsx の現在地/disabled 色修正。DES-005 §1 方針「具体的なビジュアルデザイン・色は含まない」に該当し、ナビ仕様・遷移自体は不変のため。

### その他の申し送り事項(製造は編集せず、設計担当/開発者への引き継ぎとして記録)

- **CLAUDE.md §10.X「許容される用途」表**: 現行は表示列カスタマイズ(`combo-list-columns-v1`)・仮想コントローラ選択保持の2件のみを列挙。新設した `onboarding-seen-v1`(初回オンボーディング表示状態・DB非対象・機微情報なし)はこの表に未収載のため、上記 DES-005 CHANGE 起票と合わせて表への行追加を検討されたい。
- **`followup-backlog.md` §A ⑯ の状態更新**: 本milestoneの完了に伴い「着手可」から更新が必要。
- **`model-allocation.md` への M15-06 実績記入**: 既存運用(各サブ完了時に実績記入)に倣った追記が必要。
- 上記3点は本製造セッションの権限外(設計・引き継ぎ系ドキュメントは開発者/設計担当チャットの管掌)のため、ここに記録するに留め、直接編集はしていない。

### テストケース数

- **Vitest**: `OnboardingBanner.test.tsx` 4 ケース(新規)・`HomePage.test.tsx` +1 ケース・`ComboTable.test.tsx` +3 ケース(newComboHref 有無・フィルタ分岐非干渉)・`Header.test.tsx` +2 ケース(現在地/disabled 区別、デスクトップ+モバイル Sheet)・`SettingsSectionDetails.test.tsx` 2 ケース(新規)。FE 全体 641 緑(既存分含む)。
- **E2E**: `make e2e` 既存 18 スイート非回帰(新バナー・新 CTA と干渉する spec が無いことを事前に grep 確認済み)。

### モデル・レビュー

- 実装は Sonnet 5(model-allocation 推奨は Sonnet 4.6)。fresh subagent レビュー(`docs/progress/phase3/m15-06-review.md`)にて重大(高)指摘2件はいずれも「本完了報告の欠落」自体を指すものであり、本追記により解消。中3件(CLAUDE.md §10.X 表・followup-backlog 状態・model-allocation 実績)は上記「その他の申し送り事項」として記録し設計担当/開発者へ引き継ぎ(製造の編集範囲外のため不採用)。低2件(設定画面での配置のやや不自然さ・英訳が意訳)は実害なしのため不採用、理由を本節に記録。

### 既知の制約・残扱い

- CLAUDE.md §10.X 表・`followup-backlog.md`・`model-allocation.md` の更新は上記のとおり本製造セッションでは未実施(権限外のため)。

### 追補(2026-07-04・開発者指摘に基づく再設計・完了後即日対応)

完了報告・レビュー後、開発者が実機確認しようとした際に**設定画面の「初回ガイドを再表示」を押しても何も見えない**ことを発見。原因を分析した結果、設計上の欠陥と判明したため即日修正した。

- **原因**: `OnboardingResetButton` は `onboarding-seen-v1` フラグを削除するのみで、フラグを参照する `OnboardingBanner` は Home 画面(`/`)にしか置かれていない。Home 画面は DES-005 §5.2 により**スマホ専用**(`App.tsx` が `!isMobile` の場合 `/` → `/combos` へ強制リダイレクト)であり、Header ロゴ等アプリ内のどこにも `/` への導線がない。**PC 幅を保って使う利用者は Home 画面へ到達する手段が無く**、フラグをリセットしても表示箇所へ辿り着けないため、ボタンは実質的に無効だった。一覧空状態 CTA(§3 参照)は「新規登録の位置」というFB⑯の一側面はカバーするが、`onboarding-seen-v1` と連動しておらず、コンボ0件の間しか出ないため、この欠陥を代替できていなかった。
- **再設計**: 「再表示」を「フラグを消して別画面の表示に賭ける」方式から、**押した場でオンボーディング内容をダイアログ表示する**方式へ変更(開発者提案)。`OnboardingResetButton.tsx` を削除し、`OnboardingGuideDialog.tsx`(新規)へ置換。`@/components/ui/dialog`(Radix Dialog、本アプリでの Dialog 系初採用。`Sheet`/`AlertDialog` は既存採用済み)を用い、`onboarding.bannerTitle`/`onboarding.bannerBody`(`OnboardingBanner` と同一 i18n キーを共有・文言重複なし)をダイアログ内に表示。`onboardingStorage` には一切触れず、Home 画面の初回自動表示ロジック(フラグ管理)とは完全に分離。ボタンラベルは自己説明的に `settings.details.onboardingShow`(「初回ガイドを見る」)へ改称(旧 `onboardingReset`/`onboardingResetDone` キーは削除)。
- **効果**: PC/タブレット/スマホいずれの画面幅でも `/settings` からその場で確認可能になり、ページ遷移・ビューポート依存が解消された。手動確認(Playwright、PC幅1280pxで`/settings`→ボタン押下→ダイアログ即時表示→Escで閉じる)で正常動作を確認。
- **テスト**: `SettingsSectionDetails.test.tsx` を全面書き換え(ボタン表示・クリックでダイアログ+タイトル文言表示の2ケース。`sonner`/`onboardingStorage` のモックは不要になり削除)。FE 全体 641 緑(既存分含む、ケース総数は差し引きゼロ)。
- 上記により「既知の制約・残扱い」に記載していた `OnboardingResetButton` 設置場所の軽微指摘(レビュー低指摘)はコンポーネント自体の置換により解消済み。

## M16-04: taxonomy 明文化＋dash 二重表現一本化(④''・G-i)(2026-07-06 完了)

指示書 `docs/instructions/phase3/M16-04-step-taxonomy-and-dash-unification.md` v1.0.0。承認ゲート G-i(破壊的移行)は開発者の個別承認を得てからマイグレ実装に着手(2026-07-06)。**移動 system move の全キャラ seed は M14-03b へ委譲**、本サブは taxonomy 原則明文化＋既存 ryu dash の移行＋再混入経路遮断に限定。

### Plan Mode 着手前確認(§3.4 の 8 項目・実コードで裏取り)

1. **modifier.type dash 全消費経路**: Go 定数 `internal/model/combo.go`(コンパイル結合先 = `internal/service/notation/resolver.go` の `nonMoveTypeText`)、FE 単一ソース `web/src/features/combo/labels.ts` `MODIFIER_NON_MOVE_TYPES`(+ dead な `DASH_MOVE_CODES`)、消費 UI(`ModifiersEditor`・`RecipeBuilder`/`SetupRecipeEditor` の 2 optgroup)を全列挙。Go に modifier.type 許容値検証は存在せず、DES-006 変更不要。
2. **recipe_hash**: `combo.CalcRecipeHash`(`internal/service/combo/duplicate_keys.go`)。SHA-256・type/flags/notes 対象・DB 列でない都度計算。steps 書換で自動追従。
3. **migratable/skip**: 所属 character に system move dash が存在すれば transform、無ければ skip。clean/user DB は ryu のみ=全件 migratable。
4. **published dup 衝突**: 現行 dev DB で 0 件(RESEARCH §C)。**開発者確定でマイグレに Go 依存の検出を積まない**(配布/新 DB は M14-03b の Go remap、既存 user DB は従来 CRUD 時強制)。
5. **cache**: 移行前後で recipe_cache の各プリセット表示文字列がバイト一致(移行前 `nonMoveTypeText`「前ダッシュ/後ろダッシュ」= 移行後 `resolveMoveStep` の official_ja_move alias フォールバック)ため **regen 不要**。
6. **alias 実査**: ryu の dash system move は `official_ja_move` に alias 実在(`migrations/000006`)。→ 000022 の alias INSERT 不発。他キャラ alias は M14-03b。
7. **000022 技法・down**: pure SQL。UPDATE-in-place のみ(digest §5 非該当)。down は逆写像(lossy/非対称)。
8. **taxonomy DES 反映**: 製造は DES 直接編集せず、CHANGE-064 見込みを伝達メモへ(`docs/handover/phase3/M16-04-to-design-memo.md`)。

§9.3 差し戻しトリガー(移行先不在が想定外に多い/dup 衝突発生/alias 実査で想定外)は**いずれも不発**。

### 実装(3 コミット)

- **Phase1(非破壊・再混入経路遮断)**: `model/combo.go` の `ModifierType` から dash 2 値削除(parry/cancel 残置)、`resolver.go` の `nonMoveTypeText` から dash 2 行削除、`labels.ts` の `MODIFIER_NON_MOVE_TYPES` から dash 削除＋dead な `DASH_MOVE_CODES` 撤去、`RecipeBuilder`/`SetupRecipeEditor` の handleAdd dash ブリッジ分岐削除(dash は「システム」optgroup の system move として選択=canonical)。`ModifiersEditor` は配列駆動で自動的に dash 消滅。
- **Phase2(破壊的・マイグレ 000022)**: migratable な modifier.type dash → 同キャラ system move dash 参照へ移行(move_id 設定・type 除去・step_order 保存・type 除去後に空になる modifiers は NULL 化=native 入力と recipe_hash 一致・flags/notes 温存)。移行先不在は `WHERE EXISTS` で skip。combo_steps/setup_steps 両方。down は逆写像(native system move dash と移行由来を区別する marker が無く lossy)。

### 移行結果(専用 fixtures による検証・dev DB 非依存)

- transform: migratable(ryu 相当)= move_id 設定・NULL 化/flags-notes 温存を確認。
- skip: 移行先不在(character_id=999 fixture・dev の ingrid #91 相当)= modifier.type dash のまま据え置きを確認。
- parry_drive_rush = 不変を確認。
- dup 衝突件数: 0(現行 dev DB・RESEARCH §C。M14-03b 後に再測定が前提)。
- recipe_hash 整合: 移行後 step が native system move dash step と同一 hash(modifiers を {} でなく NULL 化したことの確証)。
- down 逆写像: migratable 分は modifier.type dash へ復元(flags/notes 温存)・skip 分据え置きを確認。

### alias 実査結果(M14-03b seed 契約への申し送り)

- ryu の `dash_forward`/`dash_back`(system move)は `official_ja_move` プリセットに alias「前ダッシュ/後ろダッシュ」が実在(`migrations/000006`)。resolver のフォールバック(preset→base→official_ja_move→raw code)により**全 5 プリセットで生 code 表示にならず**、移行後の表示崩れなし。
- **他キャラ(ken/ingrid/c_viper/dhalsim)は system move dash 自体が未 seed**(取込由来 move には無い)。M14-03b で移動 move を seed する際、`preset_aliases` は `(preset_id, move_id)` キーのため新 move_id に既存 alias を流用できず、move seed と alias seed を対にしないと生 code 表示にフォールバックする。**M14-03b の seed 契約に含めること**。

### テスト

- **Go**: `TestRun_Migration000022_UnifyDashToSystemMove` 追加(専用 fixtures)。migratable transform / flags-notes 温存 / parry 不変 / 移行先不在 skip / setup 移行 / recipe_hash 整合 / down 逆写像。`go build`/`go vet`・`go test ./...` 全 33 パッケージ通過(`dbtest.Setup` に 000022 を含む全既存テスト通過)。
- **FE**: `labels.ts`/`ModifiersEditor`/`RecipeBuilder`/`SetupRecipeEditor`/`utils` のテストを新 taxonomy へ更新(dash は system move optgroup 経由・非技 optgroup 非表示を検証)。`tsc --noEmit`・Vitest 664 件通過。

### 既知の制約

- **down は lossy/非対称**: native system move dash(000012 の耐久性 seed combo 116 等)と移行由来を区別する marker が無いため、down は全 system move dash step を modifier.type dash へ戻す(native も modifier.type dash 化される)。移行先不在で skip した行は down でも据え置き。
- **dup 衝突検出はマイグレに非搭載**(開発者確定)。M14-03b 全キャラ seed 後にデータ量が増えた時点で再測定が前提。
- **dev DB の ingrid #91**(移行不能・取込由来 disposable)は本マイグレでは汎用 skip により無損失据え置き。削除は開発者の dev クリーンアップ作業(出荷マイグレに dev 固有 id を直書きしない)。

### DES 反映(CHANGE-064 見込み・設計担当起票)

製造は DES 本体を直接編集していない。taxonomy 原則の確定文言・dash 撤去の DES 反映(DES-004 §2.1/§2.3・DES-003 §3.5・SUPP-001 §3.3.3)は `docs/handover/phase3/M16-04-to-design-memo.md` で設計担当へ申し送り。

## M16-07: int custom_states(ストック系)の始動最低/終了2値化＋増減表示(FB⑬ 深掘り)(2026-07-08 完了)

指示書 `docs/instructions/phase3/M16-07-custom-states-stock.md` v1.0.0。承認ゲート = データモデル判断(着手前承認・G-i 隣接型)を Plan Mode 提示 → 開発者承認の上で着手。**M16 末尾を M16-06→M16-07 へ延長**(開発者承認 2026-07-08)。situation は opaque JSON(BE 素通し)= **スキーマ/DTO/BE 変更なし・FE 整形のみ**。

### 目的

int 型 custom_states(キャラ固有ストック・例 Ingrid `sun_crest`〔0〜4〕)を、①始動時に必要な最低ストック数 / ②終了時ストック数 の **2 値**で保持・表示し、**③ストック増減 = ②−①(符号付き・FE 自動計算)** を `show_delta` def フラグが立つ state のみ派生表示する。各項目に明示ラベル(名称 + 固定句・総称「ストック」)。**ラベル初版は仮**(開発者が出力を見て修正指示予定)。

### Plan Mode 着手前確認(§3.4 の 9 項目・実コードで裏取り)

1. **situation.custom_states の read/write 全経路**: 単一 SSOT `web/src/features/combo/customStates.ts` に集約。write=`buildSituation`・read=`parseSituationCustomStates`・display=`resolveCustomStatesForDisplay`。書込呼出は `ComboEditor.tsx`(create/patch payload)、読込は編集初期化。BE は `Combo.Situation *string` の素通し(スキーマ/DTO 不変)を確認。
2. **show_delta def 追加技法**: 既存 seed 000015 非編集 → **新規マイグレ 000023 の JSON patch**(`json_set('$.states[0].show_delta', json('true'))`。modernc.org/sqlite の JSON1 で boolean true を確認・down は `json_remove`)。実 seed に存在する int state は **Ingrid `sun_crest` のみ**。
3. **ラベル SSOT・i18n 境界**: Approach A(単一 TS-SSOT + locale 引数・開発者確定 2026-07-08)。`STOCK_PHRASE{startMin,end,delta}×{ja,en}` + `customStateIntLabel(def,kind,locale)`。詳細/比較(i18n サーフェス)は locale 連動で en(name_en + en 固定句)、export/入力欄は ja(M16-06 境界)。**flag 型 custom_states の周辺表示は ja のままスコープ外**(開発者確定)。
4. **③増減 calc**: ②end − ①start_min(符号付き)。`show_delta=true` の state のみ・派生表示(入力欄でない)。
5. **editor 1→2**: 既存 int 入力方式(min/max clamp・`Math.trunc`・`blockNonNumericKeys`)を踏襲し ①② の 2 欄へ。`show_delta` 時 ③ を calc 表示。
6. **display surfaces**: 詳細(`ComboDetailHeader`)・比較(`CompareTable`)・エクスポート(`export-model`/`export-items`)いずれも `resolveCustomStatesForDisplay` 経由=現状 1 項目 → ①②(③)の明示ラベル表示へ。
7. **移行(graceful)**: 旧スカラ `{"code":n}` を **②(end) へ写像**(`{start_min:min, end:n}`)。parse は number をそのまま受理し normalize で写像。int 実データは Ingrid のみ(dev-disposable)。
8. **dup/recipe/BE 非波及**: 実コードで裏取り — `DuplicateKey`(6 フィールド・`internal/service/validation/combo.go` / `internal/repository/combo/repository.go`)・`CalcRecipeHash`(steps のみ・`internal/service/combo/duplicate_keys.go`)・`RecomputeComboCache`(steps+presets・`internal/service/notation/cache.go`)いずれも `situation` を読まない。
9. **5 キャラ def の全数実査**: 実 seed に存在する int(level/stock)custom_state def は **Ingrid `sun_crest`(level・min0/max4)のみ**。複数 int state を持つキャラなし。**Mai/Lily/Juri/Kimberly はキャラ行自体が未 seed**(本リポジトリに存在しない)= def フラグ付与対象なし。

### スコープ切り分け(重要・指示書 §3.4-2/§1.3 準拠)

- **モデル + Ingrid(唯一の testable)を実装**。他 4 キャラは未 seed のため **def フラグ設定も E2E も M14-03b(全キャラ seed)契約へ委譲**(指示書は「def フラグ設定のみ」を想定していたが、実査の結果キャラ行が無いため付与先が存在しない=丸ごと M14-03b へ委譲が正)。
- **消費セマンティクスの一般構築はしない**(architecture-patterns §9.1 B-1 据え置き=表示用 2 値 + 派生増減のみ)。flag 型 custom_states・drive/SA ゲージ(M16-02)は不変。

### 実装(1 コミット 98961e6)

- **マイグレ 000023**: Ingrid `sun_crest` def に `show_delta:true`(JSON patch・既存 seed 非編集・up/down 整合)。
- **`customStates.ts`(中核 SSOT)**: `CustomStateDef.show_delta?` 追加。`IntStateValue{start_min?,end?}`・`CustomStatesValues` を union 拡張(旧スカラ number も後方互換で保持)。`parseSituationCustomStates`(構造化 + 旧スカラ graceful)・`buildSituation`(構造化書込・両者 min は省略)・`normalizeIntValue`(構造化/旧スカラ→②写像/欠損の正規化 + clamp)・`intStateDelta`・ラベル SSOT(`STOCK_PHRASE` + `customStateIntLabel` + `toCustomStateLocale` + `formatIntStateValue`)・`resolveCustomStatesForDisplay(situation,defs,locale)` を ①②(③)展開へ改修(`ResolvedCustomState` は `{code,label,type,value,kind}`)。
- **editor**: `ComboEditorBasicFields.tsx` の int ブロックを ①② の 2 欄化(test-id `combo-editor-custom-state-<code>-start|-end`)+ `show_delta` 時 ③ calc 表示(`-delta`)。`setIntField`/`readIntPair` で片側更新・両欄空なら state 削除。
- **display**: 詳細/比較は `resolveCustomStatesForDisplay(..., toCustomStateLocale(i18n.language))` で locale 連動(int ラベルのみ en 化)。export は locale 既定 ja 固定。map key を `code-kind` に(1 state → 複数行のため)。

### 自己テスト(FE 680 / Go migration test 全 green・§5 対応)

- **FE(Vitest / tsc)**: `customStates.test.ts` = 構造化往復・旧スカラ graceful(→②写像)・buildSituation の default 省略/片側付与・`normalizeIntValue` 各分岐・resolver の ①②③展開/`show_delta` 分岐/locale(ja/en)/delta 符号(正+2・負-2)。`ComboEditorBasicFields.test.tsx` = ①② 2 欄描画・min/max・show_delta 有無での ③ 表示/非表示・① 入力が構造化 {start_min,end} で onChange・旧スカラ→②欄表示。`ComboDetailHeader.test.tsx` = ①②③明示ラベル + delta 符号・旧スカラ移行表示。`ComboEditor.test.tsx`/`CompareTable.test.tsx`/`export-model.test.ts` 既存の round-trip・NULL 後方互換は非回帰(680 件全通過)。
- **dup 非回帰**: situation 変更が `DuplicateKey`/`recipe_hash` へ波及しないことを実コードで確認(上記 §3.4-8)。Go `go build ./...`・`go test ./internal/repository/character/... ./internal/infra/...`(全マイグレ適用=000023 含む)通過。
- **マイグレ検証**: modernc.org/sqlite ドライバで `json_set`/`json_remove`/`json_extract` の up/down を実行し、`show_delta` が JSON boolean true として乗る/戻ることを確認。

### E2E 後回し(M14-03b 連動・レビュー中-1 のトリアージ確定)

- **Mai/Lily/Juri/Kimberly は未 seed のため実データ E2E・def フラグ設定とも M14-03b(全キャラ seed 投入)へ委譲**。
- **Ingrid int の E2E(§5.2)も M14-03b へ委譲**(レビュー報告書 §取り込み結果 中-1)。理由: 既存 e2e(`web/e2e/combo-custom-states.spec.ts`)はウィザード既定キャラ ryu の flag を対象にしており、Ingrid int を実データ E2E するにはエディタのキャラ選択フロー駆動(e2e スタックで未確立)＋Ingrid の move seed 前提が要る。Ingrid＋4 キャラを M14-03b でまとめて E2E するのが整合的。機能自体は単体/コンポーネントテスト(customStates/editor/detail/compare/export の int ①②③・show_delta・移行・locale・符号)で厚く担保済み(FE 682 件)。
- M14-03b の seed 契約に「int custom_state def を持つキャラは `show_delta` を付与(方向可変=true・一方向=false)」＋「Ingrid 含む全 int custom_state キャラの ①②(③)E2E」を含めること(伝達メモへ申し送り)。

### DES 反映(CHANGE-067 見込み・設計担当起票)

製造は DES 本体を直接編集していない。`docs/handover/M16-07-to-design-memo.md` で設計担当へ CHANGE-067 三点セット(DES-003 §3.2 def `show_delta`・custom_states int の 2 値表現/DES-005 §5.6/§5.7/§5.8/§5.13 の 2 値・ラベル・増減/DES-006 の 2 int 検証・要否/seed の Ingrid def フラグ)を申し送り。**仮ラベルの確定句は開発者が出力を見て後日指示**。

---

## M14-RESEARCH-02: 公式データ／手入力 CSV のエッジケース調査で確定した課題(2026-07-09 記録)

> 出典: `docs/progress/M14-RESEARCH-02-report.md` §C / §F、`tmp/20260709-official-data-edge-cases.md`。
> read-only 調査で列挙し、開発者トリアージ(2026-07-09)を経て「記録」「課題」「設計判断」に分類された項目のみをここに残す。
> 認識済み・仕様どおりと判断された項目(rush_variant / target_combo / is_aerial の意味 / circle の方向不問 / `_N` の意味 / ryu seed が仮 等)は本ログに残さない。

### 記録(F-13): 公式データの英語名そのものに誤りが 2 件ある

`move_code` は英語名からのみ機械生成される(`combomgr-importer/internal/code/code.go:129` `MoveCode(m.NameEN)`)。したがって公式英語名の誤りは code の誤りへ直結する。

1. **juri**: `[チェーンコンボ]ジャンプ強P（空震脚）` の英語名が `[Chain combo]Neutral Jumping Heavy Kick`(Punch であるべき)。同キャラの `[チェーンコンボ]垂直ジャンプ強K（横圧殺）` と英語名が完全一致し、**code 衝突の原因**になっている(解決後: `chain_combo_neutral_jumping_heavy_kick_jump` / `_neutral_jump`)。
2. **luke**: `OD ノーチェイサー` の英語名が `OD Chaser`(`No` が欠落)。無印は `No Chaser` → `no_chaser` だが、OD 版は `chaser_od` となり base 名が揃わない。

いずれも公式サイト側の表記であり、本リポジトリでは是正できない。seed 投入前に人手補正が要る。

### 課題(F-14): マノンの `move_code` が非 ASCII 欠落で壊れている

`machineTokens`(`code.go:143-158`)が非 ASCII を語境界として扱うため、アクセント付き文字が消える。該当は manon の 21 行のみ(ほかに非 ASCII を含む英語名は ryu の全角括弧 6 行だけで実害なし)。

| 英語名 | 現行 code | 問題 |
|---|---|---|
| `À Terre` | `terre` | 先頭単語が丸ごと消失 |
| `SA2 Étoile` | `sa2_toile` | 先頭 1 文字が落ちて別語に |
| `Manège Doré` | `man_ge_dor` | 2 箇所で分断 |
| `Révérence` | `r_v_rence` | 同上 |
| `L Dégagé` | `d_gag_light` | 同上 |

**開発者方針(2026-07-09)**: `_` に落とすのはよくない。**形が似ているアルファベットで代用する**(例: `é`/`è` → `e`、`À` → `a`、`É` → `e`)。実装先(importer 側の採番か、seed 生成側の remap か)は未定。

### 設計判断(F-15): `command` から `move_code` を一意に解決できない

同一キャラ内で `command` が完全一致する move 群が **442 グループ**。全 30 キャラで発生する(最多 mai 31 / blanka 23 / juri 22、最少 terry・manon・jp 各 8)。

代表例: ryu の `d dl l d dl l plus p` に 6 move(`sa2_shin_hashogeki_lv1/2/3` と `[電刃錬気]` 付き 3 件)が対応する。ほかに「ホールド版とジャスト版が同一 command」(luke)、「ホールドとホールドMAXが同一」(rashid)、「ディレイ派生 3 種が同一」(jamie)、「通常版と連打版が同一」(zangief)、「SA2 の 3 種が同一」(terry) 等。

**開発者方針(2026-07-09)**: 「**一番若いデータを解決する**」か「**`lv` 等の文字を含める**」かの設計判断とする。handover §3-(f) の command 索引は、この判断の結果を前提に設計する必要がある。

関連する周辺事実:
- `command` が空の行が 11 行(cammy 3 / aki 2 / kimberly 2 / marisa 2 / akuma 1 / sagat 1)。うち **aki の 2 行は `condition` も空**で入力情報が皆無。
- 未知トークン `raw{-}` が 3 行(blanka 2 / m_bison 1)。
- `command` 内に日本語条件が残留する行が 1 行(`guile/sonic_cross1_od` の `cond{（ODソニックブレイド中に）}`)。
- 開発者補記: コマンド解決時に溜め(`charge_*`)を無視して通常の矢印として扱える可能性があり、`command` から `charge` を省く選択肢もある(F-7)。

### 課題(F-8): `custom_states` の定義が 3 キャラしか無い

現行マイグレ(000001〜000023)で `custom_states` が定義されているのは **ryu(flag) / ingrid(level int 0-4・`show_delta=true`) / c_viper(flag)** のみ(`000015` + `000023`)。handover §3-(e) が `show_delta` 付与対象とする **mai / lily / juri / kimberly は状態定義そのものが未定義**であり、`show_delta` の UPDATE だけでは成立しない(状態定義の新規投入が先に要る)。

### 未決(開発者総括 2026-07-09): AI 補完のスコープ

> 「公式データから作った CSV もそのままでは使えず一部 AI 補完が必要。手入力 CSV も一部 AI 補完が必要。この補完をどういったスコープでさせるかの検討は必要」

現時点で判明している「そのままでは使えない」箇所:

- **公式由来 CSV**: `recovery` の非整数表記(全 30 キャラ・764 行。`着地後N` 366 / `全体 N` 271 / `N+着地後N` 97 / `※N` 24)、`combo_scaling` が JSON、非整数値の `notes` 退避(`持続原文` 94 / `発生原文` 12 等)、非 ASCII 欠落(manon)、英語名の誤り(juri / luke)。
- **手入力 CSV**(`tmp/terry.csv` 再出力版 80 行を実査): `notes` / `notes_tool` が全行空(**仕様**。備考相当はインゲームに無く、法的リスク回避のため公式と一致しない)、`on_hit` の充填が 31/80、`recovery`/`total` が 59/80(`着地後N`・`全体 N` 系が空欄化。作業途中)、`move_code` の一部が公式由来から改名(`quick_burn_light` / `round_wave_heavy`。この 2 件は `command` も空=移植漏れの可能性)。`command` は 55 行充填され公式と完全一致。
- **確定した公式データの誤り(手入力側が正)**: terry の `jumping_medium_punch` と `jumping_medium_kick` で `active` と `damage` が**公式側で相互に入れ替わっている**(★値は 2026-09-11 に落とした＝`M26-03`(`A3`)・開発者判断。本ファイルは公開される。値の正本は `character_data/terry.csv`)。加えてジャンプ通常技 5 件(jMP/jMK/jHP/jHK/jLK)の `startup` が公式より 1F 大きい。**手入力 CSV の値が正**(開発者確認 2026-07-09)。`is_aerial` も手入力 CSV が最新かつ正しい。
- **除外対象の確定が必要**: `sa2_triple_geyser_dud`(不発)は**意図的に除外**。開発者いわく「他にも意図的に抜くべきデータはありそう」。**seed 投入前に除外リストの確定が要る**。
- **手入力 CSV から削除検討**: 移動 system move 9 種(`forward`/`back`/`micro_forward`/`micro_back`/`dash_forward`/`dash_back`/`jump_neutral`/`jump_forward`/`jump_back`)が手入力 CSV に混入している。**誤りであり削除を検討**(開発者)。M14-03b §1.2 は seed 側で全キャラ投入する契約。なお `rush_variant` 13 行の混入は**問題なし**(ラッシュ版を手入力側へ寄せることは合意済み)。
- **`tmp/terry.csv` は設計担当にも共有すること**(開発者指示 2026-07-09)。


## M14-03c: ryu 正規再 seed(moves 差し替え+combos クリア)(2026-07-16 完了)

> 詳細は `docs/progress/m14-03c-completion-report.md`。指示書 v1.0.2 / チェックリスト v1.0.1。

### 要点

- **マイグレ 000029(手書き)+000030(seedgen 生成)**: ryu の combos+従属行・setups+setup_steps(開発者承認の明示的スコープ拡張)・旧 moves(移動 9 種以外)+alias(全 preset 横断)を FK 逆順で明示 DELETE → 手入力 CSV 由来の 84 技+alias 84 件を seed。ryu は 93 技(84+移動 9)へ。
- **削除は NOT IN(移動 9 種)掃討方式**: ユーザー生成 rush_variant(`POST /moves/:id/rush-variant`)が明示 code 列挙を生き残ると 000030 が UNIQUE 衝突(dirty・起動不能)するため。回帰防止テストあり。
- **drive_parry は削除→CSV 再投入**(000004 由来のため。第一波の 000026 と同一扱い・開発者確認 2026-07-16)。
- **seedgen は §4.3.1 の I/O 境界拡張で再利用**: `-chars`/`-out`/`-note` フラグ+`GenerateWithHeader`/`CustomHeader`。変換規則・moveindex は無改変(diff 立証)。000026 の byte-identical を golden+`-check` で担保(第二波 20 キャラで再利用可能・ryu 非ハードコード)。
- **000029.down は忠実復元**(旧 49 moves+alias 49 件を v28 集合一致で機械検証)。復元不能 4 項目(実コンボ/セットプレイ/ユーザー rush/custom alias・編集値)を up/down に明記。
- **テスト**: 既存 Go テスト修正 0 件で全通過。新規 migrate_m1403c_test 5 本(up 契約 93/93/0・他キャラ非波及スナップショット・移動 9 種同一 id・ユーザー行掃討・down 忠実性/往復)。E2E 18 passed(1 flaky retry 成功)。
- **dev DB**: `.pre-m14-03c-bak` へ退避済み。**適用は次回バックエンド再起動時**(稼働中プロセスは非停止)。コピー実測で version=30 clean・非波及・FK 違反 0 を確認。

### 課題・申し送り

- M14-03b Q4(ryu recovery 将来 total 契約)は本サブで解消(CSV 値で新規 INSERT)。
- 配布 blocker 残: 未投入 20 キャラ(第二波)。
- `character_data/seed-progress.md` の seed_imported 欄は実態と乖離したまま(スコープ外・別途整備)。

## M17-01: G-j メディア 3 フィールド(link・video_path・image_path)(2026-07-16 完了)

> 詳細は `docs/progress/phase3/m17-01-completion-report.md`。指示書 v1.0.2 / チェックリスト v1.0.0。`/implement_plan_full`(実装→fresh subagent レビュー→自動トリアージ)で実施。

### 要点

- **マイグレ 000031**: combos に `link`/`video_path`/`image_path`(TEXT・NULL 可)を `ADD COLUMN` で追加(down=`DROP COLUMN`・範=000020)。着手時実査で M14-03c が 000029+000030 の 2 連番消費と判明し、指示書 v1.0.1 の「000030」を開発者確認のうえ 000031 へ是正(指示書 v1.0.2)。
- **非破壊・非 dup・非 recipe・文字列参照まで**: `DuplicateKey`/`CalcRecipeHash`/`RecomputeComboCache` は変更 0 件(実査で非参照を確認)。PATCH 経路は cache 再計算を呼ばない構造のまま。メディアだけ異なるコンボが重複判定されること・recipe_cache 不変をテストで担保。
- **PATCH トライステート**: `comborepo.Optional[string]` ×3 を memo/situation と同型追加(キー不在=不変更/null=クリア/値=更新)。
- **CSV**: 任意列末尾 3 列(`optionalImportColumns` 登録=旧 CSV 後方互換)。memo と同じ VAL-I10 sanitize/desanitize を対称適用(開発者確認)=verbatim 往復不変。緩検証(import 検証エラーなし)。
- **表示**: 詳細に「メディア」セクション(値がある項目のみ表示)。link は新設 `web/src/lib/safe-url.ts` の `isSafeHttpUrl`(http/https 前方一致のみ)判定時のみ `<a rel="noopener noreferrer" target="_blank">`=危険スキーム(`javascript:` 等)非リンク化。path 2 種は常にテキスト。編集 3 入力欄(空=クリア)・比較表 3 行(テキストのみ)・PDF/PNG は文字列のみ。VAL-I08 に流用可能な既存実装は無く新設した。
- **i18n**: 詳細/比較=ja/en 両ロケール。編集・エクスポートラベルは既存流儀どおり固定日本語(開発者確認)。
- **テスト**: Go 新規 9 本(マイグレ up/down・repo/handler トライステート・dup 非関与・recipe 不変・CSV 3 点+統合往復)全通過(既存修正 0 件)。Vitest 696 全通過(新規 15 本)。`make e2e` 19 passed・exit 0(新規 spec 2 本。flaky 2 は retry 吸収=baseline どおり)。

### 課題・申し送り

- **dev バックエンド再起動が必要**(000031 適用+新 DTO 有効化。dev_backend_restart_pitfall)。
- 指示書 v1.0.2 への是正(開発者編集)は未コミットのまま残置(扱いは開発者判断)。
- CHANGE-068 三点セット(改訂 DES-003/002/005/006+change-report-068+registry)は設計担当が確定(完了報告 §5 に反映要点を記載)。

## M17-02: G-k command 索引源の確立+段階2 解決エンジン(BE)(2026-07-16 完了)

> 詳細は `docs/progress/phase3/m17-02-completion-report.md`。指示書 v1.1.0 / チェックリスト v1.1.0 / CHANGE-069(v2)。`/implement_plan_full`(実装→fresh subagent レビュー→自動トリアージ)で実施。

### 要点

- **マイグレ 000032〜000035**: `moves.is_derived`(bool・DEFAULT false)+索引テーブル `move_commands`(move_id/character_id/token_key・非派生のみ・UNIQUE なし)+seedgen 生成の backfill(10 キャラ 304 code)+索引 seed(530 件)。生成 2 本は golden テストで byte-identical 固定(M14-03c 定石)。既存マイグレ非改変・down 往復テスト済み。
- **CSV 是正**: rush_variant 156 行の `is_derived` を true へ機械是正(§1.5-5 の遡及適用・開発者差分承認済み)。実測=rush 行は全て command 空(偶然の非搭載)だったため「意思として落とす」を確立。
- **numpad 正規化層**: M14-03b の後付け位置(`moveindex.normalizeToken`)へ §9.9 語彙→numpad 断片写像を差し込み(`d dr r plus p_l`→`236LP` 等)。語彙外トークンの機械検出を追加。索引キー・クエリの両方が同一関数=「二度作らない」。
- **段階2 解決=案C(BE が畳んだ解決表を配る)**: `GET /api/characters/:characterId/command-index`(数値 ID)がキャラ 1 体分の `token_key→move_code`(1 対 1 畳み済み)を返す。規則(is_aerial 除外→category ガード→形状フィルタ→特殊技優先→id 最小)は Go に一元化・FE は引くだけ。未 seed キャラは 200+空=壊れない。段階1(FE 構造引き)は不変=一様フォールバックの分岐は M17-03。
- **実測(§3.3-7/10/11/12)**: 1:N 63 グループはすべて空中技衝突(is_aerial 除外後 0=解決表は完全 1:1)。is_aerial 手動 true 化漏れ 0。condition_ja 非空 1 件(CA・スコープ外)=追加規則なし。索引カバレッジ 530/306(CHANGE-069 記載 631/278 と乖離=CSV 是正履歴由来と推定)。
- **共通化 IF(M17-04 の土台)**: `movecommand.LoadIndex` が move_commands から moveindex を本体ランタイム再構築(`AddIndexed`)。正準トークン列でも numpad 形でも同一キーで引ける。
- **rush 一貫性**: `POST /moves/:id/rush-variant` 生成行に `is_derived=1`(§4.7)。
- **テスト**: Go 全緑(新規 26 本+既存修正 0)・Vitest 696 全通過・make e2e 22 passed(新規 API 疎通 spec 1 本)。空中特殊技衝突 3 件(lily/kimberly/zangief)の除外を能動テストで固定。

### 課題・申し送り

- **dev バックエンド再起動が必要**(000032〜000035 適用+新 API 有効化)。
- **DES-003 の節番号矛盾**: CHANGE-069 は「move_commands を §3.13 新設(現行 §3.12 まで)」とするが実物は §3.13 combo_setups が既存 → 新設は **§3.14** が正(設計担当で是正)。
- **manon.csv は対象外**(開発者指示)。第二波 seed で is_derived の INSERT 直接組込(変換規則改訂+golden 更新)と同時に取り込むのが経済的。
- CHANGE-069 三点セット(改訂 DES-004/003/002/006+change-report-069+registry)は設計担当が確定(完了報告 §5 に反映要点を記載)。

## M17-04: ④ 既存フォーマット取込ヘルパー(照合 IF の消費者拡張)(2026-07-17 完了)

> 詳細は `docs/progress/phase3/m17-04-completion-report.md`・レビュー `docs/progress/phase3/m17-04-review.md`・設計伝達 `tmp/20260717-M17-04-design-handover.md`。指示書 v1.0.2。`/implement_plan_full`(実装→fresh subagent レビュー→自動トリアージ)で実施。

### 要点

- **②のみ実装**(①=アプリ外プロンプトは本体外)。`internal/service/intake` が候補トークン列→`move_code` を厳密照合(`moveindex.LoadIndex`+`Lookup`/`LookupAll` の消費者拡張・**フォールバックなし**・段階2 inputresolve を流用しない)。別名照合 `preset.FindMoveCodesByAlias`(全プリセット横断・`alias_text` 完全一致・**1件のときだけ確定**)。
- **新規 API**: `POST /api/intake/resolve`(未解決は未解決のまま返す・未投入/不明キャラでも 200)・`POST /api/intake/csv`(`csvcore.ExportCSV` 再利用・空 code/空ステップ/空コンボは 400)。
- **新画面** `/import/combo/helper`。生成 combos.csv を router state で既存 import へ渡し自動プレビュー(検証・重複を迂回しない)。プロンプト本文の正はコード `web/src/features/intake/prompt.ts`(TSV 出力)。
- **非改変**: moveindex/move_commands/inputresolve/csvcore/migrations/recipe_hash/RecomputeComboCache/スキーマ すべて差分ゼロ。moves 書込ゼロ(read only)。
- **テスト**: Go 全緑(service/handler/preset repo)・Vitest 730 全緑・make e2e 全緑(intake 2 本。既知 flaky は retry 吸収)。

### 課題・申し送り

- **【最重要・今後のテコ入れ課題(スコープ外)】① プロンプトの表現力が SF6 実コンボに不足**(2026-07-17 開発者の実データ検証で判明)。実ユーザーのメモを Gemini 無料版/ChatGPT で正規化させたところ**大半が未解決(`?`)**。原因は 2 層:
  - (a) **技一覧(moves 一覧)未注入だと技名候補が全滅**。生プロンプトの直コピペでは②のエイリアス照合が全く効かない。→ **アプリの「プロンプトをコピー」経由(moves 同梱)が必須運用**であることが実証(生プロンプト運用は不可)。まず**アプリ経由で再検証**が必要(今回の実データ検証は raw prompt で moves 未注入のため過小評価)。
  - (b) **SF6 の頻出システム概念がトークン語彙(24種)で原理的に表現不能**: ドライブラッシュ/キャンセルラッシュ/ラッシュ(DR/CR./R.)・オーバードライブ(OD)・スーパーアーツ(SA1/2/3)・ドライブインパクト(DI)・パニッシュカウンター(PC)・繰り返し(×2〜3)・選択(/)・条件([ストック2])・ダメージ/フレーム注記。これらは numpad 方向+ボタン語彙の外→トークン照合パスでは引けない。**語彙 24 種は索引正規化(DES-004 §2.4.3)と一体で安易に増やせない**ことがボトルネックの根。
  - **示唆する方向(要設計判断)**: ①「必殺技/SA/DI 等は技名候補→エイリアス照合を本線に据える(moves の別名を SA 番号・キャラ通称〔ライズ/フレア等〕まで充実させる)」、②「中間表現プロンプトの二段化(略語・システム概念を自然言語へ展開してから技名+トークンへ)」〔開発者提案〕、③「DR/OD/SA/DI/PC を語彙拡張でなくステップ属性(modifiers.type 相当)/別列で扱う設計」、④「M20 カスタムプリセット(個人辞書)の前倒し効果」、⑤「回数/選択/条件/注記は取込対象外として memo 退避 or 人手補完」。**本サブでは実装変更せず今後の課題として据え置き**(設計担当・M17 後続 or M20 で再検討)。
  - **【追記・重要】アプリ経由(moves 注入)で再検証したら大幅改善**(2026-07-17): 初回は raw prompt で技一覧未注入=過小評価だった。**「プロンプトをコピー」経由(moves 同梱)で技名候補が大幅に埋まり**(しゃがみ弱P/中サンライズ/SA3 コズミックレイ/ソーラーフレア/しゃがみ強P(ラッシュ) 等)、**アーキ本線(技名→エイリアス照合)が機能する見込み**が立った。必殺技/SA/ラッシュ版はトークン `?` でも技名候補が実技名→②の alias で引ける余地。**次工程=この①出力をアプリに貼り「照合」して②の実解決率を実測**(現時点は①出力の質改善まで)。残ギャップ精緻化: (1)多候補ハッジ("A or B or C"=Lv/方向/強度不明)は alias 単一完全一致で引けず人レビュー→プロンプトで単一化 or resolve で "or" 分割候補提示、(2)ラッシュ版は is_derived=true で索引外だが別名 seed 済みなら alias で引ける(**rush_variant の日本語別名有無を要確認**)、(3)適当/2KKK/6KKK/追加派生/DI ガード/PC/回数/条件/注記は人手 or 対象外。本命は「語彙拡張」でなく「エイリアス辞書充実＋多候補の扱い＋システム修飾の別レイヤ化＋M20 個人辞書」。詳細は `tmp/20260717-M17-04-design-handover.md` §4.5 追記。
- **【追記・不具合是正】入力形式を TSV → Markdown パイプ表へ変更**(2026-07-17): 開発者が実 AI 出力を貼って照合したところ**全 0 ステップ**(「取込対象のコンボがありません」)。原因=**AI チャットのコピーでタブが空白へ潰れ**、フィールド内空白(例 `d plus p_l`)と区別できず ParseInput(タブ前提)が 1 行も認識せず。空白区切りは境界復元不能のため、**LLM が安定生成し区切りが曖昧にならない Markdown パイプ表**へ是正(ParseInput はタブ/パイプ両対応・タブ互換維持)。プロンプト(コード/ひな形 v1.2.0)も表出力へ。技名候補は最有力 1 件に絞る指示を追加(多候補 "A or B" は alias 単一完全一致で引けないため)。Go parse テスト追加・E2E をパイプ表化・全 green。**運用は再度プロンプトを再コピー→AI 再実行→貼付が必要**(旧 TSV 出力は復元不能)。
- **DES 反映要点**は完了報告 §5・設計伝達 `tmp/20260717-M17-04-design-handover.md` §5 に記載(製造は DES 直接編集せず)。新規 API 2 本・新画面・別名照合消費者・M20 の `alias_text` 一意性論点。**①出力形式はパイプ表**(上記是正)。
- **【②実解決率の実測 2026-07-17】GPT 経由で 54/67 解決(約 81%)＝技名→エイリアス照合の本線が実データで機能**。通常技はトークン、必殺技/SA(中サンライズ/SA3 コズミックレイ/サンブライト等)は技名候補→alias で解決。**モデル差が決定的**: GPT は安定、**Gemini 無料版は出力が区切り無しの連結文字列になりパース不能(フォーマット不遵守)＝高性能モデルが前提**。未解決 13 件は単一 move に落ちない行(ターゲット連携 `中P~中K`・適当・2KKK/6KKK・4中K~強P・R.系・~追加・"..."続き省略)＝設計どおり人レビュー行きで正常。
- **【運用上の壁→是正済み】未解決を含むコンボが取り込めない問題を解消**: 実コンボには `適当`/`...`/`2KKK` 等**技に割当不能な補足行**が必ず混じるが、「取込プレビューへ進む」は未解決 0 が条件で先へ進めなかった。**開発者判断「行ごとにドロップ/採用」(2026-07-17)を受け、各ステップに「除外」チェックを追加**。除外行は CSV から落とし未解決に数えない(解決 or 除外で進める)。除外ステップを含むコンボは「レシピから外れる(手数が減る)」警告を表示し人に判断させる。`review.ts` に `StepExclusions`/`isStepExcluded`/`comboHasExcludedStep` 追加・`buildCsvPayload`/`countUnresolved` を除外対応(後方互換のオプション引数)。Vitest/E2E に除外フロー追加・全 green。
- **既知未解決 2 件(guile/lily OD)は別名照合で解決され得る**(指示書の「必ず未解決」前提が実装で好転)=伝達レポート §3-1。
- 指示書 v1.0.2 への是正(開発者/設計担当編集)が製造コミットに混入(`git add -A` 由来・扱いは開発者判断)。

## M17-05b: ③ export 動線・形式(A-1 選択エクスポート＋A-2 複数形式＋エクスポートダイアログ＝画面廃止 第1段)(2026-07-18 完了)

> 詳細は `docs/progress/phase3/m17-05b-completion-report.md`・レビュー `docs/progress/phase3/m17-05b-review.md`。指示書 v1.0.0。`/implement_plan_full`(実装→fresh subagent レビュー→自動トリアージ)で実施。

### 要点

- 一覧・マイコンボに常時表示の「エクスポート」ボタンを追加(既存の比較対象選択 UI=`useSelectMode` を流用・選択ゼロは現フィルタ結果の全件=WYSIWYG)。新規 `ExportDialog` で形式(CSV/PDF/PNG/クリップボード)をチェックボックス化し複数同時選択・順次生成(クリップボードのみ相互排他)。**BE 変更なし**(既存の `range=selected&ids=...` 経路をそのまま利用)。エクスポート画面(`ComboExportPage.tsx`/§5.13)は完全に温存(無変更)。
- レビューで、比較対象選択(M15-02)とエクスポート選択の上限分離に伴う副作用(比較上限=5件超過時の即時フィードバックが不正確化)が指摘され、是正済み(高優先度・採用)。
- **テスト**: Vitest 749件全通過(新規15件)。`make e2e` 30件全通過(新規3件、うち1本はレビュー指摘の回帰防止ケース)。
- **持ち越し**: `ExportFormat` 型の重複定義(`run-export.ts`/`ComboExportPage.tsx`)は第2段(画面除去)まで据え置き。`ids` クエリパラメータの長大化は低優先度で据え置き。

## Codex Dev Container sandbox 互換対応(2026-07-20・再ビルド待ち)

### 要点

- **原因**: Codex CLI 0.144.6 の Linux sandbox が Dev Container 内で user namespace を作れず、`pwd` を含む全コマンドが `bwrap: No permissions to create a new namespace` で失敗し、sandbox 外再実行の承認要求へフォールバックしていた。
- **Dev Container 専用依存 `bubblewrap` を追加**: OpenAI Codex 公式 secure devcontainer を根拠に、Debian パッケージを導入して `/usr/bin/bwrap` を `root:root:4755` に固定した。アプリケーションバイナリへのリンク・Go embed・配布物への同梱はなく、開発環境内で Codex の内側 sandbox を構築するためだけに使用する。
- **外側 Docker の設定**: 公式例と同じ `SYS_ADMIN` / `SYS_CHROOT` / `SETUID` / `SETGID` / `SYS_PTRACE` capability と `seccomp=unconfined` / `apparmor=unconfined` を追加。既存の `NET_ADMIN` / `NET_RAW` と allowlist 型ファイアウォールは維持し、外側の緩和後も Codex の bubblewrap + seccomp とファイアウォールで境界を強制する。
- **Codex ポリシーは維持**: `.codex/config.toml` の `approval_policy=on-request`、`sandbox_mode=workspace-write`、`network_access=false` は変更していない。`danger-full-access` や approval 無効化には切り替えていない。
- **検証を追加**: `.devcontainer/verify-env.sh` に bubblewrap の存在、setuid モード、`codex sandbox -P :workspace --include-managed-config` の自己テストを追加した。
- **開発者向け成果物**: `docs/handover/codex-sandbox-rebuild-checklist.html` に再ビルド後チェックリスト、期待する権限境界、Codex へ貼る検証プロンプトを作成した。

### 未実施・次の操作

- 本記録時点では Dev Container を再ビルドしていないため、現在のコンテナ上の `bwrap` エラーは解消していない。
- 開発者が通常の **Dev Containers: Rebuild Container** を実行し、named volume を削除せず認証状態を維持する。
- 再ビルド後は上記 HTML に従い、通常操作が無承認で成功すること、`.git` / `.codex` / `.agents`・workspace 外・shell network の制限が維持されること、hooks が追加承認を要求しないことを確認する。

## M18-01: 確定反撃スキーマ基盤(combo_punishes/距離除外2表/materialize出自/is_projectile/hit_type拡張)(2026-07-22 完了)

### 要点

- 新表 3(`combo_punishes`/`combo_punish_prunings`/`combo_punish_curations`)・新列 2(`combos.materialized_from_combo_id`/`moves.is_projectile`)を非破壊で追加。消費連番 **000036–000039**(次 000040)。
- **設計是正**: 指示書 v0.1.3 の「seedgen を is_projectile SQL 出力へ変更」は Plan Mode 実査で成立不能(golden byte-identical 失敗/既存マイグレ改変抵触/000026・000030 が 000039 前に実行され `no such column`)と判明しエスカレーション。指示書担当が v0.2.0 で **backfill 専用(is_derived 同型)** に確定・seedgen 出力要件を撤回。詳細は `docs/progress/phase3/M18-01-report.md`。
- is_projectile 是正 7 件(kimberly 6・juri 1)後、seeded-10 の true = **104**。backfill 更新件数 104 をテストで assert。golden は CSV 是正後も green(is_projectile は SQL 非投入)。
- hit_type 新値 `just_parry_punish_counter`(FE ラベル「パニッシュカウンター(ジャストパリィ反撃)」・2026-07-22 開発者指示で DES-005 指定「ジャストパリィパニッシュカウンター」から変更・内部値不変)を model 定数・CSV whitelist・FE(constants/labels)に追加。マイグレ不要・dup キーで別コンボ扱いは自動。ラベル表記は DES-005/CHANGE-082/指示書§4.5/チェックリスト§1.2 の中央追随を要す。

### 課題・申し送り

- **manon/luke の is_projectile**: backfill 専用確定により自動反映されない(true 5 件=luke 5・manon 0)。**M14-03d/e の seed 投入時に is_projectile backfill を併走**させる必要あり(中央へ申し送り・指示書 §11-5)。
- **全 CSV 件数の乖離**: 是正後 全 CSV 実測 = 122(指示書想定 109 と +13)。内訳の差は m_bison(1)/rashid(12)=RESEARCH B-2 後に追加された未 seed キャラ。backfill(104)には無影響。
- **CHANGE-081 §2-b/§5 の seedgen 記述是正**: 「保全→SQL 投入」「manon/luke 自動反映」は撤回済み。change-report-081 で backfill 専用へ是正されたい。
- **E2E 未実行**: 本リモート環境の Playwright ブラウザ版数不一致(pin=headless_shell 1223 / 同梱 1194)により確定実行できず。回避で起動後も M18-01 と無関係な動線(取込 UI/CRUD フォーム)が系統的タイムアウト。非回帰は Go 統合テスト + FE コンポーネントテスト + 本番ビルドで担保。pin 一致環境での `make e2e` 再実行を推奨。

## M18-03a: 確定反撃マイリスト(使う画面・画面21)＋隠したもの管理(2026-07-26 完了)

### 要点

- 準拠範囲 = **指示書 v1.0.1 ＋ 2026-07-26 チャット確定分**(第3セクション「区分を判定できない反撃」)。消費 CHANGE = **CHANGE-088**(中央払い出し・自採番なし)、**マイグレ 0 本**(末尾 000041 のまま)。
- `combo_punish_curations` の**初めての消費者**。repository → service → handler → routes → FE を新設。着手前 grep(出力を切らず)で全 10 ヒットがマイグレ 000037 とそのテストのみであることを確認し、「拡張」でなく「新設」であることを実査で確定(L-1)。
- 新サービス `internal/service/punishlist/` を別建て(走査ではなく取得)。**探す=走査 / 使う=取得の非対称を実装でも保つ**ため `punishfinder` に相乗りさせない。
- `RemovePunish` を**リポジトリ層でトランザクション化**し同一キーの curation を連動削除。呼び出し経路に依らず孤児を作らない(既存 `DELETE /api/combo-punishes` のシグネチャは不変)。
- 新 endpoint 3 本: `GET /api/punish-list`(隠したもの一覧を畳む)・`POST`/`DELETE /api/combo-punish-curations`。`GET /api/punish-finder` は `manualReviewNodes[].registeredCombos` を追加(後方互換)。

### 指示書の穴を検出 → 開発者裁定

- 探す画面の「確定反撃に採用」は `hit_type` を見ないため、`normal` / `counter` / **NULL** のコンボが `combo_punishes` に入り得る。§4.3-3 の「hit_type でタブ絞り」を literal に実装すると**どちらのタブにも出ず黙って消える**。
- 開発者裁定(2026-07-26)= 両タブ共通・画面下部に「**区分を判定できない反撃(N 件)**」セクション。条件 3 つ(展開して中身が見える／理由と次のアクションを書く／3 つ目のタブにしない)。**M18-03b の materialize が処理すべき入力キュー**という位置づけ。
- 着手前実測(dev DB・`schema_migrations`=41)で当該バケツは **0 件**(`combo_punishes` が 0 行)。テストは合成データで記述。**NULL ケース**をサービス単体・E2E の両方で固定。

### 課題・申し送り

- **【中央/M18-03b 判断】コンボ編集(PUT)で採用が黙って消える**: 識別キー変更を伴う編集は旧コンボを論理削除するが `combo_punishes` を引き継がない。ゴミ箱経由より頻度が高い経路で silent-drop が起きる。`followup-backlog.md` §I-(b) `combo-punish-carryover-on-edit` に起票。**M18-03a ではスコープ外**(指示書 §2.2 が combo サービスを凍結)。
- **【開発基盤】E2E の SQLite 書き込み競合**: 並列 worker からの書き込みで 500 が出る。**M18-03a 以前から存在**(本サブの spec を除外したベースラインで 1 failed + 2 flaky)。`retries: 1` で吸収されフルスイートは 45/45 pass。`followup-backlog.md` §I-(a) `e2e-sqlite-write-contention` に起票。
- **【要追認】共有 Header をスコープ外で 1 クラス修正**: ナビ 13 本目で 1280px 幅に収まらなくなり、はみ出した nav が本文を覆って**全画面のクリックが通らなくなった**(既存 E2E 15 本が失敗)。`min-w-0 overflow-x-auto whitespace-nowrap` で nav 内横スクロールへ degrade。**グローバルナビの項目数上限**という設計制約が顕在化しており、情報設計の見直しを設計担当へ申し送り済み(設計伝達レポート §1-2)。
- **【中央】query 名の不統一**: `punish-finder` は `self_character_id` 系、`punish-list` は `self` 系(指示書 §4.6 の明示指定に従った)。DES-002 §4.2 反映時に裁定を要す。
- 設計伝達レポート: `docs/handover/phase3/design-reports/20260726-m18-03a-design-handover.md`。レビュー: `docs/progress/phase3/m18-03a-review.md`(重大問題ゼロ・「高」0 件)。

## M18-03b: materialize(パニッシュカウンター版の生成)＋採用の引き継ぎ(2026-07-27 完了・受理)

完了報告 `docs/progress/phase3/M18-03b-completion-report.md`／レビュー `docs/progress/phase3/m18-03b-review.md`(重大問題 0)。消費 CHANGE=**089**・マイグレ **0 本**(末尾 000041)。実装ソースは `M18-03b-materialize.md` v1.0.1(引数の `-design-outline.md` は骨子のため開発者確認で切替)。

### ダメージ丸め(裁定1)= 実測で確定

- 着手前実査 `moves.damage % 5 <> 0` = **10 件**(seed CSV 基準)。開発者裁定(2026-07-27)で整数除算採用のうえ後日実測、**同日中に実測完了**。
- 10 技の seed category は **throw ×3 / special(OD投げ) ×1 / target_combo ×6**(全て非 normal・非空中)。開発者実測でも target_combo 6 技は「計測不可(target combo であり materialize 始動として成立しない)」。**いずれも materialize の始動技になり得ず、× 0.2 が非整数になる適用面が存在しない**ため整数除算で確定。DES に丸め規則は書かない(完了報告 §5-6)。

### 計測中に発見した所見(製造工程の記録・CLAUDE.md §8)

- **SF6 実機バグ「後ろ投げ +1」**: 一部キャラで**後ろ投げのみダメージが +1**(パニッシュカウンター・通常投げの双方)。例: kimberly `throw_back` の PC 実測 **1839** vs `throw_forward` **1838**。**seed は前投げ基準**で両者同値(1082)＝**バグはデータに反映しない**(開発者方針「前投げを基準」)。ゲーム側バグであり本アプリの欠陥ではない。将来 move データを実機準拠で精緻化する際の申し送り。
- **target_combo のダメージは累積値**: kimberly `bushin_prism_strikes`(1178)等は 1 技ではなくターゲットコンボの合計ダメージ。**seed の category は既に `target_combo` で正しく、是正不要**。これらは materialize の始動技にならないため materialize への影響なし。
- 上記いずれも **M18-03b のコード/seed に変更は不要**(記録のみ)。

### 実装の要点

- combo 中核の凍結解除を最小侵襲で実施。`DuplicateKey`/`CalcRecipeHash`/`RecomputeComboCache` 不変・`CreateRequest` に出自を足さない・CSV 非出力・新マイグレ0。
- **§4.6**: 識別キー変更編集で `combo_punishes`/`combo_punish_curations` を新コンボへ FK 再ポイント(`MovePunishReferences`・`UpdateSetupReferences` と同型)。followup §I-(b) を解消。
- **【裁定 2026-07-27】入力キュー解除**: §5.3-A/§1.1 の「変換後に第3セクションから消える」を満たすため、materialize が基底コンボの採用(と同キー curation)を同一 Tx で解除(`RemovePunishLink`・冪等)。基底コンボ自体は独立フォークとして残る。
- E2E `web/e2e/m18-03b-materialize.spec.ts`(A〜D)単独 4/4 green(同梱 Chromium・`PW_EXECUTABLE_PATH`)。

### 残・申し送り

- **✅ E-17 実出力目視**(DoD §7.4)**完了(2026-07-27・開発者実施)** → 目視 OK・DoD 全充足＝**受理**。
- **【git】** push 済みコミットが GitHub 上 Unverified(署名なし)。`git config`/`rebase` は CLAUDE.md §10 で製造側 deny のため開発者が是正。
- DES 反映要点は完了報告 §5(DES-002/003/005/006＋裁定 2 件)。採番・改訂は中央。

---

## M19-03: セットプレイ成立条件の記録（2026-07-28）

新表 `combo_setup_results` を追加し、「コンボ × セットプレイの組」に対する三値（未検証／成立／不成立）を記録できるようにした。完了報告 `docs/progress/M19-03-completion-report.md`。消費 CHANGE=**087**・マイグレ **1 本（000042・中央払い出し。着手時に請求し、disk 実査で末尾 000041・欠番 0 を突合）**。

### ★実装中に発見した既存の作り（followup 候補・完了報告 §9-1）

- **`infra/db.Open` の `PRAGMA foreign_keys = ON` が接続プール全体に効いていない。** `conn.Exec` した 1 接続にしか適用されず、`database/sql` のプールは上限無しのため後から張られた接続は FK=OFF になる。**実測プローブで 16 接続中 7 本が OFF**。
- 影響: FK=OFF の接続がキー変更編集を処理すると `ON UPDATE CASCADE` が発火せず、子行が旧 `combo_id` 側に取り残される＝**ユーザーが実機で検証した記録が編集だけで画面から消える**。`ON DELETE CASCADE` も同様に発火しない。
- M19-03 では自表について **CASCADE ＋ 明示再ポイント（`MoveSetupResultReferences`）／明示削除の併用**で回避した（`combo_punishes` の `MovePunishReferences` と同じ流儀）。**決定的な回帰テスト**（PRAGMA 非適用の生接続を使う `TestUpdateWithKeyChange_CarriesSetupResults_WithForeignKeysOff`）を置き、明示再ポイントを外すと 0 行＝データ消失を検知して落ちることをミューテーションで確認済み。
- **根治は本サブの範囲外**（DSN への `_pragma=foreign_keys(1)` 付与等は全テーブルの FK 強制挙動が変わる全体影響）。`combo_punishes` 等 M18-01 系の CASCADE にも同じ不確実性が残るため、**followup 起票をお願いしたい**。

### 実装の要点

- **§4.2 の方式**: 本表の FK 親は `combos` ではなく `combo_setups` で、その親キーは `UpdateSetupReferences` が UPDATE する。したがって `ON UPDATE CASCADE` は必須（無いと FK 違反でキー変更編集自体が 500）。ただし上記の理由で単独では不十分なため明示再ポイントを併用。**呼び出し順は `UpdateSetupReferences` の「後」**（先だと FK=ON 下で移動先が未作成で FK 違反）。
- **§4.1.3**: `result` は `NOT NULL`。「未検証」は行の有無で表し、未検証へ戻す操作は物理削除。FE の `SETUP_RESULT_UNVERIFIED` は画面表現専用で保存経路に無い。
- **§4.3.1**: (a) コンボ詳細への同梱を採用。1 コンボにつき `ListResultsByComboID` を 1 回だけ呼び `setup_id` で振り分ける（N+1 を API テストで検証）。一覧では取得せず `omitempty` でキーも出さない。
- **語彙**: 受け身種別は `OKI_TECH_TYPE_LABELS`（既存 SSOT・日本語固定）を再利用。端の 2 語のみ i18n に新規追加（ja/en）。**EN でも受け身ラベルは日本語表示**になるのは既存挙動と同一で、SSOT の i18n 化は範囲外＝followup 候補（完了報告 §8-5）。
- テスト: Go 新規 **56 件**（サブテスト込み）／Vitest 新規 **33 件**（全体 883 PASS）／E2E `m19-03-setup-results.spec.ts` **8/8 PASS**（★C = 識別キー変更編集を含む）。

### 残・申し送り

- **`m18-03a-punish-mylist.spec.ts` の C ケースが既存で失敗している**。M18-03b で書き換えた告知文言「変換機能は M18-03b で対応予定です。」を E2E が依然期待（`web/src` に 0 ヒット・DES-005 §5.21 に書き換え済の記録あり）。**M19-03 は punish 系ファイルを 1 本も変更していない**。追随修正の起票をお願いしたい。
- 全 E2E: 60 passed / 1 flaky（`m19-02 E`・再試行で PASS・単独では PASS）/ 1 failed（上記の既存未追随）。
- DES 反映は中央が CHANGE-087 の三点セットで実施。**製造担当は DES 本体を直接編集していない**。

### M19-03 実機確認フィードバックの反映（2026-07-28・開発者テスト後）

開発者の実機確認で UI に 4 件の指摘。1・3・4 を実装し、2 は申し送りとした。

- **1. 成立条件エディタを「巡回トグル」→「選択＋直接指定」へ作り替え**。指摘は (a) 目的の状態にするのに最大 2 クリック要る (b) メモ欄を開くために押すと状態が変わる (c) 未検証に戻すとメモが消える、の 3 点。
  - **セルのクリックは選択のみ**（状態は変わらない）。状態は「未検証／成立／不成立」の**3 択を直接押して 1 クリックで確定**。既定で左上セルを選択済みにし、編集を開いた直後から操作できる。
  - **メモはセル単位のローカル下書き**として保持し、**未検証へ戻しても画面から消えない**。未検証の間は保存を無効化し「未検証のセルのメモは保存されません」と明示。成立／不成立に戻すとその下書きが保存される。
  - **DB は無変更**。「未検証＝行が無い」（CHANGE-087 §2-d）を守るため未検証セルの行は作らない＝**メモの永続化はできない**。完了報告 §8 の既知の制約に追加。
  - 実装時、削除前に表示中のメモを下書きへ退避する処理が抜けており、保存済みメモしか持たないセルで入力欄が空になる不具合を**自分のテストが検出**して修正した。
  - `constants/setup-result.ts` の `nextSetupResultState`（巡回）は廃止。i18n も巡回前提のキー 4 本を削除し新キー 5 本を ja/en 同時追加。
- **2. セットプレイ編集画面での編集は実装せず申し送り**。**コストではなく設計正典との衝突**が理由（指示書 §4.4.1・CHANGE-087 §2-h が「置かない」旨と理由を正典に残すよう指定、レビューチェックリスト §8 の重大問題判定基準）。実現案（`parentComboIds` で 1 件なら自動選択・複数ならセレクタ）を添えて完了報告 §9-3 へ。**採否には CHANGE-087 の改訂が前提**。
- **3. セットプレイ名をリンク色へ**（`text-gray-800` → `text-blue-700 hover:underline`）。成立条件で情報量が増えたことで「行クリックで編集画面へ遷移」が分かりにくくなった＝**本サブが招いた可読性の劣化**のため対応。構造・遷移の挙動は不変。
- **4. `m18-03a` E2E を即修正**（前回「M18 担当へ口頭で」から開発者指示で方針変更）。assert が M18-03b で消えた文言「変換機能は M18-03b で対応予定です。」を期待していたので、現行の変換導線の案内へ追随させた。

**結果: 全 E2E 62 passed / failed 0 / flaky 0**（初の全面グリーン。従来は m18-03a の 1 件が恒常的に赤かった）。Vitest 891 tests / 118 files PASS、`tsc` PASS、Go 側は無変更で全 PASS。

## M18-03c: 確定反撃 drainage（2026-07-28 完了）

完了報告 `docs/progress/phase3/M18-03c-completion-report.md`。消費 CHANGE=**090**、マイグレ **0 本**。disk 上の最新 000042 は先行 M19-03 の既存物で、M18-03c は schema を変更していない。

- 案 C を実装し、ジャンプ強攻撃候補を 21→23 行へ拡張（juri／ken の neutral 各 1）。unique 7 行を除外し、フレーム式・レーン境界・相手技除外は不変。
- materialize 済み基底を相手技非依存で判定し、「変換済み (N 件)」へ理由付きで畳む。draft は含み deleted は除外。
- 手動確認レーンの新規登録をコンボ保存後の `combo_punishes` 登録まで接続。ガード／ジャストパリィの `hit_type` を既存 SSOT からプリフィルし、部分失敗は保存済みコンボを残して明示する。
- 第3セクション限定で curation の「使わない」導線を復活。PC 系タブには置かない。
- 実 DB の SA／CA 始動候補は `super_art=54`／`critical_art=10`（合計 64 行）。materialize は両 category の加算をスキップし、理由コードを返す。多段始動の概算注意は生成成功時に無条件表示。
- `make test` は Go 全 package＋Web 118 files／898 tests green、`make build` 成功。新規 E2E 3/3、既存 03b 4/4、全 E2E は直列 **65/65 passed**。並列時の SQLite 競合は失敗 spec の単独再実行と全件直列で非再現を確認した。
- 独立レビューは重大 0／高 0／中 1／低 0。中指摘（既存 21 件維持・相手技 A→B fold のテスト粒度）を受理し、seed 全体回帰テストと実 repository／service 結合テストを追加して解消。最終未解決 0。
- `model.Combo`／INSERT／dup／recipe hash／cache、Header、M19、setplay、seedgen、migration、DES 本体は不変。見送り確定の repository 重複整理／`getMoveDamage` 層分離も未着手。

### Claude 独立レビュー取り込み（2026-07-29）

- セカンドレビュー（重大 0／高 0／中 3／低 5）を開発者判断後に取り込んだ。自動採用と `hit_type` プリフィルを手動確認レーンだけに限定し、成立ツリー側はコンボ保存のみに戻した。
- 手動登録中は検索時キャラクターを固定し、要求値／保存結果の不一致時にも `combo_punishes` を作らない防御と警告を追加した。
- materialize 成功通知を結果別に再構成した。通常時は「通常版合計＋始動技ダメージ20%」を前提から説明し、スキップ時は理由と元の値を使うこと、全経路で多段技は実測値へ調整することを案内する。未知の理由コードも表示する。
- curation 成功後の note state をクリア。seed 回帰の 21／23／7 は基準日・一次源付きの名前付き canary 定数へ変更した。
- `hit_type` の名前付き定数化と non-null assertion 解消は、M18 の設計凍結範囲を越える同一課題 `hit-type-named-constants` として後続へ延期。製造側から中央 backlog／DES 本体は変更していない。取り込み後のコード上の未解決は 0。
- 取り込み後の検証は対象 Vitest **5 files / 66 tests**、`make test`（Go 全 package＋Web **119 files / 905 tests**）、`make build`、M18-03c E2E **3/3** がすべて green。

### 開発者実機フィードバック追補（2026-07-29）

- materialize 新規生成の説明は既定時間では読み切れないため、当該 toast だけを自動消去せず、×で閉じるまで表示する。「開く」は維持し、共通 `Toaster` と短い通知の既定値は変更しない。
- 手動確認レーンは検索タブから `hit_type` が一意に決まるため、キャラクターに加えて `hit_type` も非活性化した。
- 成立ツリーも検索キャラクターとガード種別別 `hit_type` をプリフィル・固定する。一方、`opponentMoveId` は手動確認レーンだけが渡すため、成立ツリーの自動採用は引き続き行わない。
- 対象 Vitest **6 files / 102 tests**、TypeScript check、`make test`（Go 全 package＋Web **119 files / 908 tests**）、`make build`、M18-03c E2E **4/4** が green。
- 最終フィードバックで、materialize 長文通知の×を左上から右上へ変更。専用 toast クラスの CSS 変数だけを上書きし、共通 `Toaster` と他通知には波及させていない。

### 一次受け Q4：連続 materialize 通知の上限化（2026-07-30）

- Q1〜Q3 は完了として一次受け済み。Q4 で、`duration: Infinity` の新規生成通知が materialize の実行回数だけ積み上がる未保護箇所を確認し、本サブの §4.8 通知実装の不備として修正した。
- 通常加算／counter 変換は固定 ID `materialize-result`、加算スキップ（SA／CA・値欠損・未知理由）は `materialize-result-attention` とした。同種は最新 1 件へ置換するため永続通知は最大 2 件。回復しにくいスキップ理由は通常結果では置換しない。
- 回帰 E2E を 2 件追加。同種 2 回で説明文と「開く」が最新生成物へ更新されること、390×844 で SA／CA→通常→値欠損を連続生成しても通常／要注意の 2 件に収まり、3 回目の materialize が通知に妨げられないことを確認した。
- 通知契約（自動消去しない／右上×／「開く」／FR301 既存一致時は新規生成の長文通知を出さない）は維持。共通 `Toaster`、短い通知、BE、DB、マイグレは変更していない。
- 最終確認は対象 Vitest **3 files / 36 tests**、`make test`（Go 全 package＋Web **119 files / 910 tests**）、`make build`、M18-03c E2E **6/6**、既存 M18-03a/03b E2E 直列 **7/7** が green。実装コミットは `4620448`。

## M19-04（フレーム費用モデルの列追加）2026-08-01

- 消費したマイグレ連番は **000049〜000052 の 4 本**（着手時の末尾は 000048）。**並行レーンの M14-03e は 000053 から払い出すこと。** Phase 2（人手 backfill）は開発者の CSV 記入待ちで未実施のため連番を予約していない。
- `character_data/*.csv` を 20 → **23 列**へ（17 ファイル・1479 データ行・値は空欄）。既存 20 列は全 1496 行で完全一致を機械検証。**`marisa.csv:80` にクォート付きフィールド（`notes_tool` に埋め込みカンマ）があるため、列追加は RFC4180 パーサで行う必要がある**（カンマ数ベースの一括置換・検証は誤検知する）。
- **golden は「4 stem」ではなく実体は 7 stem**（`generate_m1403d_test.go` に manon の 000045/46/47 が追加済み）。指示書・レビューチェックリストの記述が 1 波古い。
- **実測資料 `character_data/chain-cancel-measurements.md` は v2.3.0（55 件 / 18 キャラ）** で、指示書が前提とする v2.1.0（53 件 / 17 キャラ）より新しい。投入 37 行は不変（55 − 未 seed 18）だが、**指示書 §4.4.5 の「投入しない範囲」にマリーザが漏れている**。
- 指示書 §4.6 の括弧書きは連打版の `startup_basis` を `through` と示唆するが、**設計正本 DESIGN-07 §9-1 は `basis=standalone` ＋親参照**と明記しており矛盾する。指示書自身が「DESIGN-07 に従え」としているため `standalone` を採用した。
- **課題**: `move_derivations` は表を作成のみでデータ未投入。DESIGN-07 §9-1 が要求する「親参照」は**親の基数が未確定**（連打版は別ボタンからのチェーンでも出るため親が 3 通りありうる）で、設計自身がリンクを「ザンギエフ着手時の個別承認」に送っている。**M19-05 では親参照が無いと連打版 3 行が単独 filler / target に混入する**。設計伝達レポート §4-1 に起票。
- **課題**: `move_derivations` の明示削除責務が 000049 の DDL コメントにしか無い。seed 再生成波（DELETE → INSERT で id 再発番）で残存行が別の技を指す「静かに壊れる」型。中央 backlog への登録をスラッグ案 `move-derivations-explicit-delete-on-reseed` で依頼済み（設計伝達レポート §4-1b）。**製造は中央帰属資料を直接編集しないため未登録。**
- **課題**: `internal/service/punishfinder/service_test.go:429` に `strings.HasPrefix(move.Code, "jumping_heavy_")` があり、本サブが是正した「前方一致では `neutral_jumping_heavy_kick` を取り落とす」と同型。プロダクション側（`constants.go:26` の部分一致）は正しく、実害はテスト内の参照実装に留まる。**契約 F-1 が `punishfinder` を凍結しているため未修正。**
- **ボード D-104 の未決に回答**: `golang-migrate/migrate/v4 v4.19.1` の `source/migration.go:93` `Next()` は**ソート済み index の次要素**を返す実装で `version+1` を要求しない＝**連番の穴は無害**。真の危険は逆で、**大きい番号が適用済みの後から小さい番号を差し込むとその 1 本が永久にスキップされる**。並行レーンの不変条件は「穴を作らない」ではなく「払い出した番号より小さい番号を後から作らない」。
- 検証は `go test ./...` / `go vet ./...` exit 0、golden 7 stem green、`seedgen -check` OK、`make e2e` は 62 passed / 6 flaky / 1 failed（失敗した `m14-03b-custom-states-realdata` は単独実行 green＝既知 flakiness `e2e-flaky-isolation`）。

## M19 Phase 2（フレーム費用 3 列の人手値投入とデータ是正）2026-08-07

- 消費したマイグレ連番は **000064（①）／ 000065（②）の 2 本**（着手時に `ls migrations/` を実査し、末尾が 000063 であることを確認して払い出した）。**★M19-04b / 04c / 04d は本ファイルへの追記が漏れている**（指示書 §5 の指摘どおり）。本節はその再発を避けるために書いた。
- **マイグレを 2 本に分けた理由**（D-223）: ①は値を変えない（新列 2 本と `move_derivations` のみ）、②は契約 F-2 を条件付き解除して既存フレーム列を是正する。**①②それぞれの直後で canary を測り、どちらが候補集合を動かしたかを行単位で切り分けるため。**
- **canary は①で 1 行も動かず（v63 と v64 の全数射影が byte 一致）、②で 3532 節点が動いた。説明できない差分は 0 件。** 内訳は `docs/handover/design-reports/20260807-m19-phase2-design-exceptions.md` §2-3。

### 投入内訳

- `startup_basis` **293 行**（standalone 225 / through 68）。母数 308（11 キャラ 159 ＋ 第三波 149）。**記入値は `unknown` 5 / `保留` 1 / `空欄` 1 を別々に数えている**（D-138 / D-207。`非攻撃技` は `startup_basis` 側には出現しない）。
- `fastest_unreachable` **35 行**（B 型一覧 8 ＋ §1.4 の名指し 13 系統から 27）。B 型一覧の `非攻撃技` 8 行は投入しない。
- `move_derivations` **63 対（子 37 行）**を追加し 9 → 72 行。
- D-187 の **153 行**（`startup IS NULL` の移動 system move）を `unknown` へ戻した。
- v63 → v64: standalone 1054 → 1126 / through 273 → 341 / unknown 326 → **186** / fastest_unreachable=1 109 → 144。

### ★指示書の想定と食い違った点（実装判断・すべて設計伝達レポートへ）

- **指示書 §1.6 (a) の「ノーマル版 4 行」は 3 行が正**。HEAD の `kasai_thrust_kick` は `name_ja` が「火砕蹴(OD風鎌蹴り派生)」＝②の是正対象そのもので、ノーマル版の行は存在しない。
- **②は 21 行を対象に突合して実際に動いたのは 20 行**。`drink_level_4_ransui_haze_2_retreat` は一次源と現行が完全一致だった。
- **rashid `wall_jump` は指示書の値（startup 34 / active 42）では内部整合が成立しない**（34+42−1+0 = 75 ≠ 現行 total 81）。開発者裁定で **35/42/0/76** に確定。
- **m_bison `devil_reverse_od` / `head_press_od` の `startup_basis` は投入しない**。記入欄の「standalone に変更したい…相談したい」に対する相談結果が D-226（`unknown`）である。親参照だけ付けた（D-227 の新述語が `unknown` も拾う）。
- **`startup` が NULL の 4 行**（m_bison `psycho_mine_auto_detonation` / marisa `scutum_counterattack` / `_od` / rashid `run`）は記入値 `standalone` だが投入しない。C で戻すのと同じ結果になる（D-187）。
- **指示書 §4-13 の「golden 7 stem」は古い**。実測 **10 stem**（M14-03e で 000055〜000057 が増えた）。
- **CHANGE は新規起票しなかった**。D-227 に対応する **CHANGE-093 が registry v1.100.0 で 2026-08-07 に払い出し済み**であり二重起票になる。**ただし `docs/change-notes/CHANGE-092/093-*.md` の実体が未作成**。
- **`docs/process/m18-m19-contract.md` §2 F-1 が D-199 の新文言に未追随**（旧文言のまま）。同 §4 の CHANGE 次番号「092」も失効（registry は 094）。

### 課題・申し送り

- **★B 型の網羅は保証できない**（D-225）。`is_aerial` の実セマンティクスが「ラッシュ版を作るか否か」（D-222）のため、空中から出す必殺技が `is_aerial=0` で入っており機械判別に乗らない。**開発者の名指しリストが一次源**。
- **記入欄に埋め込まれたスコープ外の指示 7 件を投入せず報告に回した**（設計伝達レポート §3-1）。特に **jamie `freeflow_strikes` 系 16 行の親参照**は、非飲酒版と飲酒版で「単発」を表す `move_code` の付き方が反転しており親が一意に定まらない。**誤ってもエラーにならない**ため推測しなかった。
- **案 C の canary（39）はマイグレ側から測れない**。`buildStarters` が非公開で、`internal/service/` に diff 0 が要求されるため測定コードを置けない。全数射影の突合で代替した。M19-05 で F-1 を解除するときに版固定の測定手段を用意すると以後が楽になる。
- **kimberly `elbow_drop` の `startup_basis` は `standalone` のまま**（`is_derived=0` の機械付与）。開発者の「`through` として登録されていない疑い」は事実だが 308 行の母数外。
- **★`M19-DESIGN-07` §4-3 / §9-5 が失効している**（レビュー指摘 H-2・CLAUDE.md §8「設計書間の矛盾」）。同資料は「11 キャラ分の `fastest_unreachable = true` は **1 行のみ**と確定した」「件数固定テストは **1 行ちょうど**で書く」とするが、一次源は **D-207 の振り替え後に `true` 4 行**（kimberly `elbow_drop` / lily `great_spin` / zangief `flying_body_press` / `flying_headbutt`）。指示書 §1.2 B は「11 キャラ 4 行」と正しい値へ更新済みだが `M19-DESIGN-07` 側が追随していない。**M19-05 は同資料を正本として読むため、放置すると「1 行ちょうど」の期待値が書かれて落ちる。**
- **`docs/handover/docs-map.md` の文書ID表に M19-PHASE2 指示書・チェックリストが載らない**。`scripts/generate-docs-map.sh:37` は `^| 文書ID |` を拾うが、両文書のメタ表は `| **文書ID** | **M19-PHASE2** |` と**太字**のため一致しない（設計伝達レポートは非太字なので拾えている）。D-203 と同型の是正（メタ表側を非太字にする）が要る。
- Phase 2 の後に残る `unknown` は **186 行**（c_viper / dhalsim 18 ＋ 移動 system move 153 ＋ 人手で投入しなかった 15）。M19-05 の入力。
- 検証は `go test ./...` 全パッケージ green、`go run ./cmd/seedgen -check` OK（golden 10 stem）、`go vet` / `gofmt -l internal/ cmd/` 出力なし、`internal/service/` と `internal/seedgen/` の diff は 0。

### M19 Phase 2 追補（`000066` / `000067`）2026-08-07

- **jamie 流酔拳の `move_code` が飲酒版と非飲酒版で反転していた**（開発者申告の入力ミス）。`name_ja` は両系統とも正しく、誤っていたのは `move_code` だけ。開発者裁定「`_1hit_` 版を既定にする」により非飲酒版 4 対 8 行を入れ替え（三点更新）。
- **★UNIQUE (character_id, code) があるため A↔B の直接 swap は書けない。** 一時 code へ退避する 3 段階にした（`000063` の改名は片方向で `NOT EXISTS` ガードが使えたが、双方向 swap では同じ手が使えない）。**ガードは `name_ja`（alias の `(単発)`）で行う**——新規 DB は golden 由来で既に新 code を持つため 0 行に当たる。**フレーム値はガードに使わない**（値は再計測で動きうるが `name_ja` は技の同一性を指す）。
- **★改名すると、既存の backfill マイグレが「入れ替わった相手の行」に値を入れる。** `000064` は旧 code で `startup_basis` を投入しており、golden が新 code になった結果、新規 DB では 単発に `through` / フルに `standalone` が入る。**エラーにならない**ので `000066` の末尾で新 code に対して書き直した。**既存マイグレは非改変**なのでこの形になる。
- 追補②（`000067`）で m_bison 4 行の `fastest_unreachable = 1` ／ kimberly `elbow_drop` の `startup_basis` を `through` へ ／ jamie 流酔拳の親参照 16 対を投入。いずれも設計伝達レポート §3-2 で「投入せず報告」としていた項目。
- **★canary の基準ファイルが三点更新で陳腐化した。** 改名前に採った射影を基準に v67 と比較したところ、有利フレーム変化 244 節点・始動技入替 1451 節点という大きな差分に見えた。**これは「13F の単発」と「53F のフル」が code を交換したことによる見かけ上の差**で、旧 code を新 code へ機械変換して突合すると **29655 行が完全一致**した（物理的な候補集合は不変）。**基準は必ず現ツリーで取り直すこと。**
- `docs/seed-data/check-criteria.md` §3 に観点を追加——「`move_code` の接尾辞と `name_ja` の対応が系統内で一貫しているか」。**今回の反転は既存のどのチェックにも掛からない**（重複でも欠損でも異常長でもなく、`total` の内部整合も通り、公式との件数比較も一致する）。行単体では検出できず、系統ごとの対応表を作って初めて見える。
- 検証は `go test ./...` 全パッケージ green ／ `seedgen -check` OK ／ `go vet`・`gofmt` 出力なし ／ `internal/service/`・`internal/seedgen/` の diff 0。新規 DB 経路と既存 DB 経路（dev DB のコピー）の双方で同一の最終状態を実測。

### M19 Phase 2 追補③（`000068`）2026-08-07

- **`fastest_unreachable` の 5 行を既定値へ戻した**（m_bison `devil_reverse` / `devil_reverse_od` / `head_press` / `head_press_od` ＝ `000067` A の全部、kimberly `elbow_drop` ＝ `000064` B）。開発者裁定「最速入力で当たるので `false`」。148 → 143。
- **★列の意味の取り違えが実際に起きた。** `fastest_unreachable = true` は「単独で最速入力しても地上の相手に**当てられない**」であり「当たるか」ではない。**一次源（記入欄・B 型一覧）の記入値が 5 行とも逆だった。値域は 0/1 でどちらも妥当なため、製造・レビューのどちらもコードからは検出できない。** `DES-003` §3.3 と記入用一覧のテンプレートへの注意書きを設計卓へ依頼。
- **`startup_basis` は戻さない**——`elbow_drop` の `through` は維持。「ジャンプからの通し値か」と「単独最速で地上に当たるか」は**独立した軸**である。
- **同型の 7 行は据え置き**（開発者裁定「`elbow_drop` のみが例外。他は通常のジャンプ攻撃と同じ性質」）。`migrate_m19p2b_test.go` の `m19p2bAerialUntouched` で `standalone` / `1` を対固定した。
- **E2E の 4 flaky は `SQLITE_BUSY`**。`insert combo: database is locked (5)` が実エラーで、**同じ signature は 2026-08-03（本サブ着手前）にも出ている**。本サブ由来ではない。
- **★ログの `path` を見ないと、どの DB にマイグレが当たったか分からない。** 2026-08-08 の 2 回の起動はいずれも E2E スタック（`web/e2e/.tmp/combomgr-e2e.db`）で、dev DB ではなかった。**「migration completed version: 67」だけを見て dev DB が追随したと読むと誤る。**

### 課題（M19 Phase 2 の実機確認中に発見）: E2E 実行が `config.toml` に E2E 設定を焼き付ける

**2026-08-08 に実際に発生し、dev DB へのマイグレ適用確認を 3 回空振りさせた。**

- **症状**: `make e2e` の後に `go run ./cmd/combomgr` を起動すると、dev DB ではなく **E2E 用の使い捨て DB**（`web/e2e/.tmp/combomgr-e2e.db` / port 47390）に接続される。ログの `migration completed version: NN` だけを見ると dev DB が追随したように読めるが、**`db path resolved` の `path` を見ないと気付けない**。
- **機序**: `web/playwright.config.ts:89-90` が E2E バックエンドへ `COMBOMGR_DB_PATH` / `COMBOMGR_PORT` を渡す → 実行時 cfg がその値になる → E2E spec（`m18-02` / `m18-03b` / `m18-03c` の `initialize()`）が **`PUT /api/config`** を呼ぶ → **ハンドラは実行時 cfg を起点に `config.toml` を丸ごと書き戻す**ため、env 由来の `database.path` と `server.port` が**ファイルに焼き付く**。
- **既知制約として `internal/config/config.go:22-33` に明記されている**（`EnvDBPath` / `EnvPort` のコメント）。**設計は認識していたが、E2E spec が `PUT /api/config` を呼ぶ経路と組み合わさると自動で踏む**ことまでは書かれていない。
- **`config.toml` は `.gitignore:72` で管理外**のため git から復元できない。今回は過去のアプリログ（`server starting` の `addr`）から dev のポートが **47590** であることを特定し、`database.path` は `""`（`internal/infra/db/db.go:70-73` により OS 既定の `~/.local/share/combomgr/combomgr.db` へ解決）へ手で戻した。
- **★対処案（設計卓・infra レーンへ）**: (a) `PUT /api/config` の書き戻しから env 上書き中の項目を除外する（`main.go:186-188` の L-04 フォールバック永続化が既に同じ考え方でスキップしている。**同じ保護を `PUT /api/config` にも掛ける**のが素直）／(b) E2E spec が `PUT /api/config` を呼ばずに済むよう fixture を用意する／(c) 最低限、`make e2e` の後に `config.toml` を復元する。**(a) が本筋**——既存の L-04 の保護と非対称なのが原因である。
- **【2026-08-14 決着】対処案 (a) を採用して根治した。** `PUT /api/config` は実行時 cfg とレスポンスを変えず、永続化用コピーだけをディスク上の値へ戻す。対象は env override を持つ **`server.port` / `database.path` / `logging.level` の 3 項目**。ファイル不在時は既定値を土台にするため、初回セットアップの他項目は従来どおり書き戻る。env 上書きが無い場合の 3 項目の書き戻しも回帰テストで固定した。**`go test ./...` 全緑、`make e2e` 73/73 passed。実行前後の `config.toml` は 314 bytes・SHA-256 `68fcebe1ea010734438f5d1394e5a68b6d396a18b7c0c7e8dd63957951df9cd6` で一致し、`cmp` も exit 0。** 設計変更・マイグレーションは不要だった。followup `config-toml-write-back-env-asymmetry` は完了へ更新。
- **★運用上の教訓**: 「マイグレが当たったか」をログで確認するときは、`migration completed` の `version` だけでなく **`db path resolved` の `path` を必ず見る**。

### M19-06 成立条件による絞り込み 2026-08-09

- **コンボ一覧に「成立条件（`combo_setup_results`）」の絞り込みを足した。** `ListFilter` に `SetupResult` / `SetupTechType` / `SetupInCorner` の 3 項目（既存 13 は不変）、`GET /api/combos` に `setup_result` / `setup_tech_type` / `setup_in_corner`、FE に native select 3 つ。**マイグレ非消費・スキーマ変更なし・列カスタマイズ非改変。**
- **★3 状態の述語は「混ぜない」ことが全て。** `ok` は EXISTS（**一部が `ng` でも 1 つ `ok` があれば該当**）／`ng` は「`ng` がある」かつ「`ok` が 1 つも無い」（**`ok` の単純な否定ではない**）／`unverified` は「セットプレイを 1 つ以上持つ」かつ「当該セルの行が 1 つも無い」。**セットプレイ 0 件のコンボは 3 値のどれにも該当しない**——「該当なし（圏外）」と「未検証」を混ぜると後から復元できない（`chain_cancel_total` の NULL 2 種＝D-137／D-143 と同じ形）。
- **★指示書が規定していなかった軸が 1 つあった＝論理削除された `setups`。** `setups` の SoftDelete は `combo_setups` の行を消さないため成立条件の行も残るが、画面（`ListSetupsByComboIDs`）は `s.deleted_at IS NULL` で絞って見せている。除外しないと**画面上「セットプレイが無い」コンボが `unverified` に出る**。Plan Mode で開発者へ上げ、**3 述語すべてから除外する裁定**を得た。**「コンボの論理削除」（`IncludeDeleted` / `OnlyDeleted`）とは別の軸である**ことに注意。
- **§5 の否定形走査は 3 系統（本番コード／テスト資産／設計文書）とも混入なし。** `SetupResultGrid.tsx:33` は行が無ければ `unverified` を返しており、`web/e2e/m19-03-setup-results.spec.ts:378-381` は `result:"unverified"` の PUT が 400 になることを固定している（保存値でないことの担保）。**本サブが誤りを引き継ぐ恐れは無い。**
- **★§2.5 の対象画面は 4 項目とも実査し、2〜3 は「触らない」と判定した。** マイコンボは `useComboListFilters` を共有しておらず（独自の `useSearchParams` 実装）、エクスポートは `ExportQuery` の 6 フィールドを明示列挙して詰め替えるため新項目が流れない。**「検索」に相当する独立の面は存在しない**（ルータ全 19 ルートを実査。`/punish/search` は別系統）＝**一覧のフィルタが検索である**。
- **★この環境（クラウド実行・fresh clone）に dev DB が無く、`combo_setup_results` の実行数・分布を実測できなかった**（`*.db` は `.gitignore` 管理外）。代替として **3 値それぞれの該当／非該当をリポジトリ層テストで対固定**した（件数だけでは条件を広く当てすぎても検出できない＝`SUPP-001` §5.5.2 (3)）。**実データ確認は開発者側の dev DB で要実施。**
- **★E2E の 1 回目が 34 failed になったが、原因は本サブと無関係の「コンテナ初回起動で `config.toml` が未初期化」だった。** 失敗した spec のページスナップショットが軒並み **「初期設定 / ようこそ」**（初回セットアップウィザード）で止まっており、`initialize()`（`PUT /api/config`）を持つ m18／m19 系の spec だけが通っていた。**`config.toml` は `.gitignore` 管理外のため fresh clone には存在しない。** m18／m19 系の spec が初期化を書き込んだ後に再実行すると、同じ spec 群が全て green になることを実測して切り分けた。**初回の E2E は初期化の有無で結果が変わる**——落ちた spec 名だけを見て回帰と読むと誤る。
- 検証は `go test ./...` 全パッケージ green ／ `pnpm test` 119 files・924 tests green ／ `go vet`・`gofmt -l internal/ cmd/` 出力なし ／ `tsc --noEmit` clean ／ `migrations/`・`moves`・`character_data/`・`internal/service/punishfinder/`・`internal/service/setplay/` はいずれも diff 0。
- **機械レビュー（fresh subagent）は重大ゼロ・高ゼロ。** 中 3 件・低 3 件のうち **4 件を取り込み、低 2 件を理由付きで不採用**とした（採否は `docs/progress/m19-06-review.md` 末尾「取り込み結果（自動トリアージ）」に事後監査可能な形で記録）。取り込んだ主なもの——**(a) 成立状態を「全て」へ戻すとき軸 2 つも落とす**（軸だけが残ると `disabled` のせいで個別に消せず、`hasActiveFilters` は true のまま、次に成立条件を選んだ瞬間に意識していない軸が復活する。**絞り込み結果は正しく UI の一貫性の問題**だが、裁定「効かない指定を作れないようにする」の趣旨とねじれていた）／**(b) テストの `labelsOf` を fixture 由来のコンボだけに閉じる**（`allLabels` の完全一致が「HEAD の `combos` が空」に依存しており、`000012` が「フェーズ3で総入れ替え」と述べている以上、将来の seed で巻き添えに落ちうる＝`SUPP-001` §5.5.2 (1)(2)）。
- **★軸「不問」時の意味は CHANGE-094 へ 1 行残すよう上げた。** 軸が nil のとき述語はセル横断で評価するため、**4 セル中 1 セルだけ `ok` を記録したコンボは `ok` に該当し `unverified` には該当しない**。指示書 §2.1 (b) の逐語実装だが「一部だけ記録済みを未検証として拾いたい」という読み方も自然に起きうるので、**後から「どちらだったのか」を復元できるように書き残す**（本サブが警戒している NULL 2 種＝D-137／D-143 と同じ形の予防）。
- **【2026-08-09 追記】開発者が dev DB（`/home/node/.local/share/combomgr/combomgr.db`）で実測し、§3-6・§3-7 の一部が埋まった。** **セットプレイを持たないコンボ 31 件／持つコンボ 4 件（全 35 件）**、**成立条件の行は 0 件**（3 値の内訳 `ok=0` / `ng=0` / `unverified=4`）。**★G-2 は実データで確認できた**——`unverified` に**圏外の 31 件が 1 件も混ざっていない**。混ぜていれば 35 件すべてが出ていたはずで、**除外されたこと自体が述語の実証**である。値域外 400 も実データ経路で確認。
- **★ただし `ok` / `ng` の述語と軸は実データを 1 度も通っていない**（対象行が 0 件のため）。**「3 値の合計＝セットプレイを持つコンボ数」の一致も、全件が `unverified` に落ちた状態では検算として弱い。** **0 件のデータに対する検算は「壊れていない」ことしか言わず、「効いている」ことを言わない**——分割の一致だけを見て確認済みと読むと、最も込み入った `ng`（`EXISTS` + `NOT EXISTS`）が未評価のまま通過する。**成立条件を 2 件だけ手入力すれば `ok` / `ng` / 軸の 3 つが一度に評価対象になる**ので、実データ確認は「データが無いなら作ってから引く」まで含めて手順にすべきだった。
- **★【要裁定・2026-08-09】軸の「不問（全て）」が単調でないことが実機確認で表面化した。** 開発者が dev DB で「不成立 × 画面端=全て → 0 件／画面中央 → 1 件」を観測し、続けて「未検証 × 受け身=全て → 1 件／後ろ受け身 → 3 件」も報告。**製造側で fixture を組んで両方とも再現した**（検証用テストは実行後に削除）。
- **原因は `EXISTS` と `NOT EXISTS` で単調性が逆を向くこと。** 軸を「全て」にすると相関サブクエリが見る行が増える。`ok`（`EXISTS` のみ）は単調増加で直感どおりだが、**`ng`（`EXISTS` ∧ `NOT EXISTS`）は単調でなく、`unverified`（実質 `NOT EXISTS`）は単調減少する。** **現行の「全て」は「各セルの答えの OR」ではなく「セルを問わず 1 回だけ問う」である。** 問いが肯定形のときだけ両者が一致するため、`ok` では違和感が出ない。
- **★これは指示書 §2.1 (b) の逐語実装であり実装の誤りではない。** 一方で**指示書は「3 値の述語（当該セル基準）」と「軸の不問」を別々に定義しており、両者を組み合わせた意味を定義していない。** 機械レビューの中2 として「1 行書き残してほしい」で上げていた論点が、**書き残すだけでは済まない裁定事項**として実データで表面化した形。
- **★製造は現行のまま止め、独自に変更していない**（CLAUDE.md §9 / 指示書 §7.3）。選択肢 A（現行維持）／B（各セルで問うて OR）／C（A＋ラベル明示）と、**B のコスト見積り**を設計伝達レポート §4-2c に記載した。**B の性能コストは実質ゼロ**（`ok` は現行と完全同一、`ng` はむしろサブクエリが 2→1 に減る、索引の効き方も不変）だが、**3 値の排他性が失われる**ことと **`unverified` が「対象セル数」＝`OKI_TECH_TYPES` の要素数に結合する**という 2 つの非性能コストがある。
- **★教訓: 「述語 P」と「評価範囲 R」を別々の節で定義した仕様は、P に否定が入った瞬間に組み合わせの意味が自明でなくなる。** 単調性（R を広げたとき該当が増えるか）は**肯定形の述語でしか保証されない**。**仕様に「不問／すべて」の類の値を置くときは、否定を含む述語との組み合わせを 1 例でも表に書いて確かめる**と、実装前に気づける。今回は `ok` だけを頭に置いて「不問＝絞らない」と読んでいた。
- **【裁定・2026-08-09】開発者が B（各セルで問うて OR）を選択。実装・テストとも完了。** **判定の単位を「セル」（`tech_type` × `in_corner` の組）へ変え、3 値とも「対象セルのいずれかで成り立つか」を問う形にした。** 実装は `setupResultWhere` の 1 関数のみ（**API・FE・型・保持機構は変更なし**）。`ng` は `GROUP BY csr.tech_type, csr.in_corner` ＋ `HAVING SUM(ng)>0 AND SUM(ok)=0`、`unverified` は「記録済みセル数 < 対象セル数」。対象セル数は `model.OkiTechTypes`（新設した値域の正典スライス）の要素数から導出する。
- **観測されていた例①は解消**——同じデータで「不成立 × 画面端=全て」が **0 件 → 1 件**（条件2・条件3 は従来どおり）。**`ok` は 1 件も結果が変わらない**（`EXISTS` はセルの OR に対して分配的）。
- **★既存のリポジトリ層テスト 11 本を 1 行も変えずに green だった。** これは偶然ではなく、**「軸を両方指定したときの結果は変更前と完全に一致する」**（対象セルが 1 つに定まる）ことの機械的な担保になっている。**変わったのは `ng` と `unverified` の「軸に不問を含む場合」だけ**である。新規 3 本を追加——うち **`AxisIsMonotone` は 3 値 × 軸 8 通りで「個別指定の結果 ⊆ 全ての結果」を固定**しており、**今回の裁定の眼目そのものをテストにしている**。
- **★代償として 3 値は排他でなくなった。** 画面端では成立し画面中央では不成立のコンボは `ok` にも `ng` にも出る。**開発者が実データ確認に使っていた「3 値の合計＝セットプレイを持つコンボ数」の検算はもう成立しない**——**代わりに単調性（個別指定 ⊆ 全て）が検算になる**。**★`unverified` の意味も変わった**（旧「1 セルも記録が無い」→ 新「未記録のセルが 1 つ以上残っている＝埋め残しがある」）。いずれも `DES-005` §5.4 への明記が要る（CHANGE-094）。
- **★教訓: 「不問／すべて」は述語の外側の話に見えて、実は述語の一部である。** 当初は「不問＝その軸で絞らない」と読んで実装したが、**否定を含む述語では「絞らない」が「評価範囲を広げる」を意味し、結果は狭くなる**。**評価範囲を変える選択肢を UI に置くときは、述語ごとに単調性を 1 度確かめる**——肯定形だけを頭に置いて設計すると、否定形の側で必ず裏切られる。
- **【2026-08-09 是正】完了報告 §4 と設計伝達レポート §4-1 の「`ok` / `ng` / 軸は実データを 1 度も通っていない」が失効したまま残っていた**（開発者の指摘で発覚）。**同じ文書の §4-2c に「4 セルすべて記録済みのコンボで `ng` × 画面端を実測」した記録があり、正面から矛盾していた。** 実際には (1) 成立条件 3 行を投入しての 3 値・軸・EXISTS 意味論の確認（一時データは投入後に削除して原状復帰）(2) 4 セル記録済みコンボでの `ng` 3 通り (3) **B 採用後の条件1〜3 の引き直しで「意図通り」の確認** (4) 画面の実機確認、まで完了している。**§4-3 として実測の経過を表で追記し、§6 既知の限界 1 も解消に更新した。**
- **★教訓: 「未確認」と書いた節は、確認が済んだ時点で更新しないと、同じ文書の中で自分と矛盾する。** 本件は**確認の依頼を書いた節と、確認結果が入ってきた節が別だった**ために起きた。**依頼を書くときに「結果はどこへ書くか」を同じ節に決めておく**と、更新先が一意になって取り残されない。**未確認の記述は、放置すると「まだ危ない」という誤ったシグナルを設計卓へ送り続ける**——今回は開発者が読んで気づいたが、気づかれなければマージ判断を誤らせていた。
### M19-05 消費側（段階 A・B。マイグレ非消費）2026-08-09

- **契約 F-3 を解除して新列の消費を開始した。** M19-04 と Phase 2 で投入した `startup_basis` / `chain_cancel_total` / `fastest_unreachable` / `move_derivations` が、初めてエンジンから読まれる。**API には露出させていない**（`GET /api/moves` 非露出は維持）。
- **★Plan Mode の実測が設計卓の想定を 5 件覆した。** いずれも「11 キャラ時点の値が第三波 seed 後も生きた記述として残っていた」型である。裁定は `M19-05-PLAN-MODE-RULINGS` v1.1.0（D-260〜D-266）。
  - **段階 C の除外述語に一致するのは 16 行**（想定 3 行）。うち ken 3 行・m_bison 2 行は**現に成立レーンに載っており**、除外すると「親から出せば実機で成立する技」を落とす偽陰性になる。**同じ述語を setplay と punishfinder で共用する前提そのものが誤り**——問いが「自分が単独入力できるか」と「相手が出しうるか」で別である（D-260）。⇒ 段階 C は M19-05 から外れた。
  - **§2.5 の前提（D-131(b)）が実装と食い違っていた。** `HasPrefix` は「従来 prefix 方式」を意図的に再現した**対照群**であり、是正すると canary 37 と増分検証がまとめて無効化される（D-261）。⇒ 是正しない。
  - **`target_combo` は 67 → 80 行**（維持側 63 → **76**）。**案 α の副作用は ~187 → 508 行**。いずれも設計文書の数字を写さず実測で固定した。
- **★素案の target ゲートが `M19-DESIGN-07` §9-4 を落としており、実測で検出した。** 「`is_derived` → basis」を素直に書くと**+172 行**が解禁され、`denjin_charge_*` / `mai/flame_*` / `mine_set_*` / `drink_level_*` / `windclad_*` 等の**状態前提技が一斉に target へ入る**。§9-4 は「状態変種 standalone の target 除外は**暫定 `is_derived` ゲート継続**」と明記しており、解禁してよいのは `startup_basis='through'` の行だけである。**是正後は解禁 57 / 除外 23 に収まった。**
  - **機構上の原因**: `§5-3`（除外条件を `basis=unknown` のみへ狭められる）は **filler 側**の記述で、target 側の継続条件は **§9-4** にある。**節をまたいで読み合わせないと誤る配置**になっている。設計卓へ注記を依頼した。
- **合成 filler 単位は「キャラ名でなく性質」で書けた。** 2 番目以降の候補を「単独入力不可のチェーングループ員があればその集合、無ければグループ全員」とすると、**ザンギエフ連打版の特例が要らなくなる**（`M19-DESIGN-07` §9-1 の実測性質 ①②の一般化）。実データで両分岐が発生する（zangief のみ前者・他 16 キャラは後者）ため、両方をテストで対に固定した。
- **★残件（開発者裁定＝除去せず報告）**: 合成単位は**追加**したが、チェーングループ員を単発として複数含む解を**除去していない**。同じ表記が KA によって S=42（実機 22F）と S=46（全 total 26F）の 2 通りで出る。後者は §1-2-6 が「実現不能レシピであり除去対象」と名指すが、**何をもって「隣接」とするかの判定法が DESIGN-07/08 に無い**。M19-01/02 からの既存挙動でありデグレではない。設計卓の裁定待ち。
- **★GC-2 の green は実データでの動作を保証していない。** golden は fixture 側で `thunder_kick` に親参照を与えているが、実データには無い（`quick_dash` を親に取れるかが D-233 の未裁定事項）。**この 3 点対を `golden_test.go` の冒頭コメントにも書いた**——テストだけ読む後任が「green だから実装できている」と読まないため。
- **測定手段を常設化した**（D-237）。`internal/infra/migration/canary_setplay_projection_test.go`（`CANARY_SETPLAY_OUT` / `CANARY_SETPLAY_VERSION`・SHA256 付き）。**規則を SQL で書き写さず `setplay.ProjectCandidates`（本番と同じ関数）を呼ぶ**ため、述語を直したときに測定側が静かに古くなることがない。
- 検証は `go test ./...` 全パッケージ green（46 パッケージ）／ golden **5/5** ／ canary `37/39/16` 不変 ／ `go vet`・`gofmt` 出力なし ／ `internal/service/punishfinder/`・`internal/seedgen/`・`migrations/`・`character_data/` の **diff 0**。
- **フロントは `web/node_modules` が本実行環境に無く `lint` / `tsc --noEmit` を実行できていない。** 変更は locale JSON の 3 キーのみ（JSON 妥当性は検証済み）。

#### M19-05 レビュー取り込み（2026-08-09）

- **重大判定（R-1〜R-7）はゼロ**。指摘 14 件は**全件採用**（不採用ゼロ＝「高」の握り潰しは発生していない）。
- **★「候補集合は測ったが提案結果を測っていない」という測定の穴を突かれた**（指示書 §4.1 の段階 B の測定点）。実測ハーネスを常設化して測ったところ、**`DES-002` §4.2 の性能実測「juri KA40 gap 全種別＝4884 件 / 25.6ms」は現行と合わない**（現行の最大は **juri meaty 全種別＝1215 件 / 6.1ms**）。
  - **★ただし 4884 との差を M19-05 の効果と読んではならない。** `M19-02` 完了報告 v1.1.0 の注記が「gap 列は**初期 gap 実装（第 1 active 基準）時点の測定値**」と述べており、**gap 定義の確定（完全空振り）後に再測定されていなかった**。本測定はその再測定を兼ねる。
  - **★meaty は gap の定義変更の影響を受けないため、こちらは M19-05 の増分として読める**——meaty 既定 323 → 550（+70%）／meaty 全種別 677 → 1215（+80%）。
  - **副産物**: `M19-overview` §3 の「残件導線の再検討（`maxLimit(3000) < totalFound(4884)`）」は、**現行の最大 1215 が `maxLimit` を下回るため前提が消えた**。再検討は不要と判定した。
- **★合成単位の生成量に上限が無かった。** `budgetCap = KA + 2` は KA に比例して緩み、**KA は VAL-C10 が WARNING のみで −600〜+600 が警告なしに保存できる**。KA=600 では 3 員グループでも Σ3^k ≒ 9,840 単位を**エンジンの枝刈りが効く前に確定的に構築**する。`maxChainUnits = 2000` を追加し、あわせて**深さ優先を幅優先へ変更**して上限到達時に短い連鎖が残るようにした。
- **★`role=parent` を実際に出力するようになったのに、コメント 3 か所が「本サブでは未出力」のまま残っていた。** D-250 と同型（実装者はコードを読み、注記は読まない）。**通常のテストでは絶対に検出できない**。指示書 §5 の否定形確認の走査キーワードに「**本サブが値域を増やした識別子**」（今回なら `parent`）を含める運用を次サブへ申し送る。
- **★テストが HEAD 依存になっていた**（指示書 §4.2-12 の確認そのものを report に書いていなかった）。`dbtest.Setup`（HEAD 適用）から **v68 への版固定**へ変更。**残り 14 キャラの seed 波が入ると `TestM1905_*` が落ち、しかも「M19-05 が契約を破った」と読める名前で落ちる**——正しい対応（期待値の更新）と名前が示唆する対応（実装を疑う）が食い違う。
- 枝刈りの是正 1 件（末端判定と非末端判定を分離）・gap × 合成単位のテスト追加・`recipe_hash` の既存 setup 非マッチの明記など、低優先 6 件も取り込んだ。

### M19-07 コンボ新規登録時のセットプレイ成立条件の入力 2026-08-09

- **`BundledSetupRequest`(コンボ同梱)に `verifiedConditions` を足し、`CreateSetupRequest`(単独作成)との非対称を解消した。** コンボ新規登録・コピー時に同梱で作るセットプレイの「確認できた条件」を入力でき、**コンボと同一トランザクション**で `combo_setup_results` へ記録される。**変更は 10 ファイル・+968/−6 行**(うち 5 ファイルがテスト、1 ファイルは E2E のコメントのみ)。
- **★指示書が求めたサービス層の作業は、実は既に入っていた。** 指示書 §2.1 は「サービス層でコンボ作成の Tx 内に `combo_setup_results` を書く」と書いていたが、**`CreateSetupInTx` は M19-03 の時点で既に `InsertComboSetup` の直後・同一 Tx 内で `insertVerifiedConditions` を呼んでいた**(`service.go:243-250`)。**欠けていたのは API 層の写像 1 か所だけ**(`toServiceCreateInput` が `VerifiedConditions` を埋めていなかった)。結果 `internal/service/` ／ `internal/repository/` に **diff 0** で、R-4(新しい書き込み経路)は構造的に発生しなかった。
  - **★着手前の実査で欠落箇所を特定していなければ、既にあるものを二重に書いていた。** 同一 Tx 内で `insertVerifiedConditions` が 2 回呼ばれても `ON CONFLICT DO UPDATE` のため**エラーにならず気づけない**形になる。「指示書が書いている作業＝まだ無い作業」と読まないこと。
- **★§3-2 の突合は「差は `verifiedConditions` だけ」で確定した**(前提は崩れていない)。ただし副産物として **`BundledSetupStepRequest` と `SetupStepRequest` が「構造同一・別名」の 2 型**であることが分かった。**R-8 が禁じるのは「同名で中身が違う型」**なので別事象と判定し、統合していない(§8.3)。
- **パッケージ境界は「import して型をそのまま使う」で跨いだ**。type alias も共有パッケージも作らず、`setupapi.SetupResultConditionRequest` を直接使う(宣言ゼロ＝「型は 1 つ」が自明)。**`internal/api/setup` は `internal/api/combo` をテスト含め一切 import しておらず循環しない**ことを実査済み。**★これが本プロジェクト初の api → api 参照である**(既存 0 件)。
- **`SetupResultGrid` / `SetupResultEditor` はどちらも再利用できなかった。** Grid は表示専用かつ**全セル未検証だと `null` を返して何も描かない**(本サブの既定と正面衝突)、Editor は `comboId`/`setupId` 必須で**1 クリックごとに即時保存**する(**そのまま載せることが R-9＝M19-01 の再発そのもの**)。新規 `VerifiedConditionsField`(API を呼ばない controlled component)を作り、**セルの組・語彙・i18n キーはすべて既存の正典を参照**した。
- **★§2.5-1 の `SetupSelectorModal` は v3 原則に反していない。触らなかった。** 全 87 行を実査した結果、**ネットワーク呼び出しは読み取り 1 本のみ**で、選択時は親の `linkedSetups` へステージングするだけ。実際の `POST …/setup-links` は**コンボ作成成功後**に発番された id で走る＝**保存時点では親が確定している**。保存 UI ではなく選択 UI である。触らない理由は 2 つあり(スコープ外／link の POST はコンボ作成 Tx の外で走るため同一 Tx 要件を満たせない)、どちらか一方でも十分。
- **★§5 の否定形走査で、テスト資産に v1 形の残骸が 1 件見つかった。** `web/e2e/m19-03-setup-results.spec.ts:349` の `// セットプレイ編集画面には成立条件 UI を置かない(comboId を持たないため)`。**アサーションも括弧内の理由も現行(v3)どおり正しい**のに、**文頭の言い回しだけが撤回済み v1(画面名による禁止)の形**だった。コメントに v3 の根拠を明記して是正(アサーション・テスト名は不変)。
  - **★指示書の走査キーワードと文字列が一致しない**(指定は `セットプレイ編集画面に置かない`、実際は `セットプレイ編集画面には成立条件 UI を置かない`)。**完全一致では取り落とす。** 走査は近縁変形(助詞の挿入・目的語の追加)まで広げる必要がある。**原則を撤回したとき危ないのは原則そのものではなく、正しい判断に貼り付いた古い言い回し**である——中身が正しいぶん見逃されやすい。
- **★CHANGE 番号レジストリと契約 §4 が同時に失効していた。** `change-number-registry.md:126` は「次回起票は **095** から」と書いているが、**`CHANGE-095-notification.md`(M19-06 分)が既にディスク上に存在する**。レジストリ §1 表に 095 の行が無く、契約 `m18-m19-contract.md:102` も **094** のまま。**⇒ 本サブの番号は `096`。** 同 126 行が「★この行は連番を消費するサブが完了するたびに古くなる」「**サブの完了報告と対で更新する運用が要る**」と**自ら予告していたとおりに失効した**。警告文を書くことは運用にならないため、設計伝達レポート §8 に「併せて更新が要るもの」を常設項目として置いた。
- **★既知の非対称を 1 つ作った(意図的)。** 値域外 `techType` の応答が **同梱＝400 / 単独＝500** になる。原因は `internal/api/setup/handler.go:46-53` の `CreateSetup` が `ErrInvalidResultValue` を写像していない **M19-03 からの取りこぼし**。直すと §4-8 / R-2(`CreateSetupRequest` を使う既存経路の不変)に抵触するため**本サブでは直さず、裁定を設計卓へ上げた**。
- **`copy` は「成立条件だけ」ではなく「同梱セットプレイごと」引き継がない**(`ComboEditor.tsx:145-146` が モードに依らず空配列で開始し、`initial.setups` は copy 経路から読まれない)。**M19-07 以前からの挙動**で `DES-005` §5.7:374 どおり。本サブは変えずテストで固定した(N-7 も維持)。
- 検証は `go test ./...` 全パッケージ green(46 パッケージ)／`pnpm test` **120 files・940 tests green**(変更前 119・924)／`go vet`・`gofmt -l internal/ cmd/` 出力なし／`pnpm lint`(tsc --noEmit) clean ／**E2E 70 passed・0 failed**。`migrations/` ／ `internal/service/punishfinder/` ／ `internal/service/setplay/` ／ `internal/api/setup/` ／ `internal/repository/` ／ `character_data/` ／ `internal/seedgen/` はすべて **diff 0**。
- **★E2E の 1 回目が 36 passed / 34 failed になったが、M19-06 が記録したのと同一の環境要因**(fresh clone に `config.toml` が無く初回セットアップウィザードで止まる。`initialize()` を持つ `m18-*`/`m19-*` 系だけが通る)。**落ちた 34 件の顔ぶれも M19-06 完了報告 §9 の記載と一致**。1 回目の実行中に初期化が書き込まれたため、そのまま再実行して **70/70 green**。**落ちた spec 名だけを見て回帰と読むと誤る**(M19-06 からの申し送りが 2 サブ連続で当たった)。
- **`code-facts.md` を再生成した際、M19-05 / M19-06 の未反映分も一緒に取り込まれた**(`ListFilter` の 3 列・`MoveCandidate` の 3 列・`MoveDerivation` の新規行)。生成物であり本サブが手で書いた差分ではない。

#### M19-07 レビュー取り込み（2026-08-09）

- **重大判定(R-1〜R-9)はゼロ・優先度「高」もゼロ**。指摘 12 件のうち **採用 9・不採用 3**(不採用はいずれも「低」＝`cornerLabelKey` の置き場／マークアップ重複／BE-FE 値域の機械的固定。いずれも followup 送りで理由を記載)。**「高」の握り潰しは発生していない。**
- **★レビューが新規の穴を 1 つ突いた——`CreateRequest` は POST と PUT(キー変更編集)で共用されており、PUT に載せた `verifiedConditions` は黙って無視される。** `handler.go:371` が `toServiceCreateInput(req.CreateRequest)` を呼ぶ一方、サービス層で `input.Setups` を読むのは `Create`(`service.go:252-253`)だけで `UpdateWithKeyChange` は一切読まない。**`setups` 自体が以前から同じ扱いで本サブの不具合ではない**が、本サブは「`edit` には入力 UI を出さない」を明示仕様として選んだため、**`DES-002` に「PUT では無視される」を併記しないと API 単体利用者が「PUT でも書ける」と読む**。実装は変えず(対称化の範囲を超える)、設計伝達レポート §4-8 と CHANGE たたき台へ反映依頼を追加した。
- **★「制約がコードのどこにも書かれていない」型の指摘を受けた。** api → api 参照(本プロジェクト初)について、`dto.go` のコメントは「現時点で循環しない」しか述べておらず、**逆向きの依存を作れないという制約が残っていなかった**。`architecture-patterns.md` は §0 が「新パターンは**設計担当が**追記する」と定めているため製造は編集せず、**コード側に制約を明記**(逆向き禁止／必要になったら共有パッケージへ切り出す)＋設計卓へ追記依頼、の分割対応とした。
- **★指示書 §3 の 8 項目のうち §3-8(BE / FE の値域一致)だけが報告に明示されておらず、テストコメントに埋もれていた**と指摘された。結論自体は正しかった(両側とも `neutral_tech`/`back_tech` の 2 値)が、完了報告 §2.2 として独立の節を新設した。**「実査した」と「実査結果を報告した」は別**である。
- 低の即修正 3 件——テストコメントと実体の不一致(「システムエラー」と書いて実体はバリデーションエラー経路)／完了報告のファイル数の自己矛盾(4 と 5)／copy テストへの「仕様変更時はこのテストでは G-3 を守れない」注記。
- **取り込みによる実装ロジックの変更はゼロ**(コード変更はコメント 3 か所のみ)。再検証は `go vet`・`gofmt` 出力なし／`go test`(2 パッケージ) ok／`tsc --noEmit` clean／`ComboEditor.test.tsx` 32 passed。**E2E は実装ロジック不変のため再実行しないと判断した。**

#### M19-07 未決事項の確定（2026-08-09・開発者回答）

- **★Plan Mode が回答前にタイムアウトし、未決事項 3 件は推奨案(現状維持)のまま実装が完了していた。** 事後に再提示して確認したところ、**3 件とも現状維持で確定**(実装変更ゼロ)。①FE 共通化は新規箇所のみ ②CHANGE-096 は製造では起票せず設計卓へ ③作成レスポンスに `results` は載せない。
- **★再提示にあたって変更コストを実査したところ、当初の説明に誤りが 1 件あった。** 「`SetplaySuggestionSection` を差し替えても既存 7 テストは無改変で通る」と述べていたが、**既存テストは fieldset に `setplay-confirmed-conditions` を期待している**のに対し本 component は fieldset の testid を `testIdPrefix` そのままにするため、**2 テストが落ちる**。さらに**採用ダイアログは slate 系・コンボエディタは gray 系で配色が違う**ため、素直な差し替えでは採用ダイアログの色味が変わる。**「変更コストは小」と答える前に実測すべきだった。**
- **★共通化の利得も過大評価していた。** 重複しているのは**マークアップと配色だけ**で、**セルの組(`SETUP_RESULT_CELLS`)・受け身の語彙・端の i18n キー・legend/hint の i18n キーは既に両方が同じ正典を参照している**。値域が増えても放っておいて両方へ伝播するため、片肺更新の危険があるのは見た目と a11y 属性のみ。**「重複している」と「同期が壊れうる」は別**である。
- **★開発者依頼で「`POST /api/combos` のレスポンスの `setups[]` はデッドコードか」を調査した。** 結論＝**厳密にはデッドコードではないが、本番コードの消費者はゼロ**。FE 本番コードは読まない(`useCreateCombo` は `setQueryData` せず、`handleSaveSuccess` は `id`/`characterId`/`validations` のみ読む)／E2E が `combo.setups` を読む 6 か所は**すべて GET のレスポンス**／**Go ハンドラテスト `TestHandler_Create_201_WithSetups` だけが assert している**／`DES-002` §4.2 は `POST /api/combos` のレスポンス形状を規定していない。**実体は「コンボ作成のたびに走る余分な `ListSetupsByComboID` クエリ 1 本 ＋ 誰も読まないペイロード」。**
  - **削除検討時の注意**: `ComboResponse.Setups` フィールド自体は GET 詳細が使うので消せず、消せるのは **`Handler.Create` の埋め込みブロック(`handler.go:66-90`)だけ**。テスト 1 本の改修が要り、**レスポンスからフィールドが消える＝後方互換を破る変更なので CHANGE が要る**。
  - **★未決事項③と同根である**——「作成レスポンスの `setups[]` はそもそも使われていない」から「`results` を足しても誰も読まない」が導かれている。**2 件は同時に裁定するのが自然。**
  - **`followup-backlog.md` §H への登録は設計卓へ依頼した**(設計伝達レポート §4-10・§8)。**製造は同書を直接編集していない**——§H・§I が「中央登録」と明記し、`git log` 上も設計卓セッションのみが編集しているため。
- 本追記による**コード変更はゼロ**(ドキュメント 3 ファイルのみ)。

#### M19-07 追補: 成立条件入力の 2×2 グリッド化とセットプレイ登録画面への追加（2026-08-10・開発者要望）

- **★要望 1 はこちらの実装不足だった。** 指示書 §2.3 は「`DES-005` §5.6 項目10 と**同じ 2×2 グリッド**(受け身種別 × 画面端)を再利用する」と求めていたのに、**`SetplaySuggestionSection`(採用ダイアログ)のインライン実装をそのまま流用したため、チェックボックス 4 個の横並びになっており「2×2」という構造が画面に現れていなかった**。開発者が実機で「分かりにくい」と指摘。**指摘のほうが指示書に忠実である。**
  - **★「既存の同型実装を流用する」は、その実装が正典に忠実である保証にならない。** 採用ダイアログ側も同じ形をしており、**2 か所が同じ誤りを共有していたため相互チェックが効かなかった**。流用元が正典どおりかを確認せずに写した。
- `VerifiedConditionsField` を `SetupResultEditor` と**同じテーブル構造・同じ Tailwind クラス**で描き直した。セルは **`<input type="checkbox" className="sr-only">` を `<label>` で包み、label へ編集画面のセルと同じクラスを当てる**——見た目を揃えつつ**複数選択のセマンティクスと既存 `data-testid` を保つ**ため、`SetupInputRow` の既存 4 テストが無改変で通った。
- **`SetupResultLegend` に optional な `states` を追加**し、本フィールドは `[ok, unverified]` の 2 値だけ出す。**選べない「不成立」を凡例に出すと「不成立も付けられる」と誤読される。** 既定値を現行と同一にしたため**コンボ詳細側の DOM は不変**で、`SetupResultGrid`/`SetupResultEditor` の既存テストも無改変。
- **★E2E が a11y 欠陥を 1 件検出した。** Playwright が「アイコンがポインタを遮る」で落ちたのが発端だが、**根本は `sr-only` の checkbox がフォーカスされても視覚的な手がかりを出さないこと**だった。label に `focus-within:ring-2` を足して是正。**テストが落ちた原因を回避せず、落ちた理由が指している実際の欠陥を直した**——`force: true` で通していたら a11y 欠陥がそのまま残っていた。
- **要望 2(セットプレイ登録画面への追加)は BE 変更ゼロで済んだ。** `POST /api/combos/{comboId}/setups` は M19-03 で既に `verifiedConditions` を受け付け同一 Tx 内で書いており、TS の `CreateSetupInput` にもフィールドがある。**FE の配線のみ**(`internal/` に diff 0)。
  - **v3 原則の判定＝`親確定 ○`**(URL に `comboId` がある)。
  - **★`/combos/:comboId/setups/new` と `/setups/:setupId` は同一コンポーネント(`SetupEditorPage`)である。** 編集画面は `DES-005` §5.6 が「実装しない(開発者判断 2026-07-28)」と明記しているため、**`mode === "create"` の分岐が唯一のガード**になる。E2E `m19-07-setup-conditions.spec.ts` の `B:` でこれを固定した。
- **★`DES-005` に 2 か所の未記載が見つかった**——(1) **§5.9 の表示項目は 5 項目で成立条件が無い**(登録画面の仕様なのに今回追加した項目が載らない) (2) **§5.6 の v3 判定表に `/combos/:comboId/setups/new` の行が無い**(編集ルート `/setups/:id` しか挙げていないが、**同一コンポーネントなのに登録側だけ未記載**)。CHANGE-096 の範囲へ追加するよう設計卓へ依頼した。
- **★採用ダイアログだけが旧デザインで残り、新しい不統一が生まれた。** 2026-08-09 に「差し替えない」とご判断いただいた根拠は「**見た目は同じだから実害がない**」だったが、**今回のグリッド化でその前提が失われた**。明示的な判断を無回答で覆さない方針で現状維持とし、設計伝達レポート §4-3 に「開発者判断待ち」として記録した。**判断の根拠が失効したときは、判断そのものを再提示する必要がある。**
- 検証は `pnpm test` **120 files・948 tests green**／`tsc --noEmit` clean／**E2E 73 passed・0 failed**(新規 spec 3 件を含む。70 → 73)／`go build`・`go vet`・`gofmt` OK／**`internal/`・`migrations/` に diff 0**。

#### M19-07 追補その2: 採用パネルの成立条件も 2×2 グリッドへ統一（2026-08-10・開発者判断）

- 追補その1 で残った唯一の旧デザイン面、**コンボ詳細 →「セットプレイ自動提案」→「採用」で展開されるインラインパネル**(`SetplaySuggestionSection`)を `VerifiedConditionsField` へ差し替えた。**本番コードで「確認できた条件」を持つ 4 面すべてが同一の 2×2 グリッド**になった。
- **★UI の指し方を誤って開発者判断を誤らせかけた。** 製造が「採用ダイアログ」と呼んだため、開発者は**「既存から紐付け」ボタン**(`ComboDetailPage.tsx:144` → `LinkExistingSetupModal`)のことと解釈し、いったん「問題ない」と判断した。**`LinkExistingSetupModal` は全 72 行・`SETUP_RESULT_CELLS` の出現 0 件で、そもそも成立条件を持たない**別物である。実際の対象はモーダルですらなくインラインパネルだった。**UI を指すときは呼称ではなく到達経路(どのセクションのどのボタンを押すと出るか)で書く。** 開発者の「問題ない」を額面どおり受けて終えていたら、誤った前提のまま不統一が残っていた。
- **既存 26 テストを無改変で通すため `fieldsetTestId`(optional・既定＝`testIdPrefix`)を足した。** 採用パネルは **fieldset が `setplay-confirmed-conditions`・セルが `setplay-confirmed-{key}`** と**接頭辞と fieldset 名が別**の契約を持つため、`testIdPrefix` 一本では表せなかった。
- 状態を `Set<string>` → `SetupResultCondition[]` へ変え、`toggleConfirmed` を削除、payload は素通しにした。**`VerifiedConditionsField` の `toggle` が `SETUP_RESULT_CELLS` 順で組み直すため、payload はセルの順序まで従来と同一**である(等価性の根拠)。
- **★配色は当初の説明と逆に倒した。** 「slate → gray に変わる」と説明していたが、実装を見ると**中身(テーブル)が既に slate で外枠だけ gray** という混在だった。**外枠を slate へ寄せる**ほうが (1) 採用パネルの配色が一切変わらない (2) コンポーネント自身の混在も解消する、で変更が小さい。**説明した方針でも、実装時に根拠が変わったなら倒し直す。**
- **★E2E の破損を実装前の grep で先に潰した。** `m19-03-setup-results.spec.ts:184` が `setplay-confirmed-*` を直接 `.check()` しており、**`sr-only` 化でクリック不能になる**ところだった。追補その1 で同じ失敗(「アイコンがポインタを遮る」)を踏んでいたため、計画段階で「既存 E2E に `.check()` があれば同じ失敗が出る」と予見して確認できた。label クリックへ変更し `toBeChecked()` の確認を追加。
- 検証は `pnpm test` **120 files・949 tests green**(`SetplaySuggestionSection` の既存 26 件は無改変)／`tsc --noEmit` clean／**E2E 73 passed・0 failed**／**`internal/`・`migrations/` に diff 0**。
- **`DES-005` §5.6 項目12 への反映依頼**を設計伝達レポート §8 に追加(採用パネルが項目10 と同じ 2×2 になった旨)。

### 反映レーン: `scripts/generate-docs-map.sh` の生成ガードが SIGPIPE で誤判定していた（2026-08-10・反映係）

- **★症状**——`bash scripts/generate-docs-map.sh` が「❌ 抽出破損の疑い: §1 文書ID逆引き(DES-002) が見つかりません」で中止する。**当初は低頻度**（1 回目が落ちて 2 回目が通る）だったが、**2026-08-10 に失敗率が 96% まで上がった**（下記の実測）。
- **★原因**——本スクリプトは `set -euo pipefail` で走る。ガードの `need()` が `printf '%s\n' "$sec1" | grep -qE "$3"` の形をしており、**`grep -q` は最初の一致で即座に終了する**。すると上流の `printf` が **SIGPIPE で落ちる**（終了コード 141）。**`pipefail` がそれを拾ってパイプライン全体を非ゼロにする**——**一致しているのに「不一致」と判定される。**
- **★間欠だった理由**——`printf` が書き終わるより先に `grep -q` が終わるかどうかは、**セクションの大きさとパイプバッファ（既定 64KiB）の関係で決まる**。**再現率は §1 が育つほど上がる。** **実測**——親コミット `3dacf8e` 時点の §1 は **68,712 バイト**で、旧形でも **10 回中 10 回通った**。本日 `M19-CLOSE-REPORT`／`M19-OVERVIEW` の 2 行を収録して **95,184 バイト**になった時点で **50 回中 48 回失敗**する。**★「恒常再現」ではない**——**失敗はあくまで確率的で、`printf` と `grep` の実行タイミングに依存する**（**当初 5 回連続で失敗したため恒常と記述したが、50 回の標本で 48/50 と判明した。クリーンルームレビュー第 2 ラウンドの実測**）。**数値は `docs/handover/docs-map.md` の §1 ブロックの実測。再測できる形で残す。**
- **★是正**——`need()` の `grep -qE` から **`-q` を外し `>/dev/null` へ**（入力を最後まで読み切るため SIGPIPE が起きない）。**判定ロジックそのものは変えていない。** 意図と再発防止をコメントで残した。
- **★検証**——**3 回連続実行で `docs/handover/docs-map.md` が byte 一致**（`md5sum` 同値）。`M19-CLOSE-REPORT` と `M19-OVERVIEW` の 2 行が §1 に載ることを確認。
- **★教訓**——**`set -o pipefail` と `grep -q`（および `head` / `sort -u` 等の早期終了コマンド）は同居させない。** 「入力が小さいうちは通り、育つと落ちる」ため、**導入時のテストをすり抜ける**。

### M20-RESEARCH-01 web 調査（A／B／C／E、2026-08-12）

- **結果**: 指示書 §0.5 の環境割当により **Claude Code on the web で軸 A／B／C／E の 18 項目**を実測（**軸 D／F の 9 項目はローカル担当＝下記の別エントリが正**。本セッションは相手側レポートを読んでいない）。マイグレをクリーン適用した使い捨て DB（`schema_migrations` 68／`combos` 0 行・`setups` 0 行）と `character_data/*.csv` 全 17 ファイル 1,479 行を SELECT／grep。`(character_id, alias_text)` の衝突 **0 グループ／走査 1,653 行**、`move_commands` 未対応 `moves` **759／1,653**（実質の未割当は OD 技 4 件）、`rush_variant` 272 件は **268 件が「元技エイリアス + `(ラッシュ)`」の 1 形のみ**、通常投げは 17 キャラ全て正規化済みで `背負い投げ` 0 件（**followup §G-14b 解消**）。read-only 逸脱なし（`git status` 空・使い捨て DB とビルド成果物はリポジトリ外）。
- **横断課題**:
    1. **★指示書 §6 DoD の「`progress-log.md` へ索引行を追記」と §2.1／§2.2 の「変更してよいのは成果物 1 本のみ・`docs/` 配下の他ファイルは変更しない」が直接衝突する。** 本追記は**開発者判断（2026-08-12）により実施**。**本体（設計卓）へ連絡済み**——read-only 調査指示書のテンプレートが `CLAUDE.md` §8 の常設要求と両立しない形になっており、実行者が read-only 逸脱の判定を独断で行わされる。
    2. **★指示書 §6 の「A-1 〜 F-4 の計 22 項目」が実数と合わない。** 実数は **27 項目**（A5+B5+C5+D5+E3+F4）。§0.5 でセッションを 2 分割した際に DoD の項目数が旧のまま残っている。
    3. **★指示書 §5 の見出しが `M20-RESEARCH-01-report.md` のまま**で、§2.1 の 2 本立て（`-report-web.md` ／ `-report-local.md`）に追従していない。
    4. **★前提事実 12 が失効している。** `BUILTIN_PRESET_CODES` は `numpad_ja` ／ `numpad_en` ではなく DB seed と**完全一致**（`official_ja_move` ／ `official_ja_command` ／ `numeric_ja` ／ `numeric_en` ／ `srk`）。`numpad_` はコード側 0 件。「未参照のため実害なし」も不正確で `ComboDetailRecipe.tsx:30` が実参照。**D-299 ／ D-300 に「コード値不一致の是正」が含まれるなら不要。**
    5. **★A-4 の「0 件」の 1 つは段 1 に隠れている。** `guile.csv` の 3 行が `command` 列に `cond{` を実際に含むが `is_derived=true` のため skip 段 1 で落ち、段 4 に到達しない（`raw{` は 17 ファイル全文で真に 0 件）。さらに **`SkipUnknownToken` が段 3〔`raw{`〕と段 5〔語彙外〕で共用**のため、`seedgen -index-report` の理由別内訳では 2 段を切り分けられない。
    6. **★既定プリセット id が 2 か所に独立してハードコードされている。** `config.Default().Defaults.PresetID = 1`（int64）と `model.DefaultPresetID = "1"`（string・`recipe_cache` のキー）が**非連動**で、`PUT /api/config` で既定を変えても cache から引くキーは `"1"` のまま。あわせて **`config` の検証は `preset_id >= 1` の範囲検査のみで `presets` への実在確認をしていない**（`internal/config/config.go:225` ／ `internal/service/config/service.go:227` の 2 経路とも）。
    7. **★`numeric_ja` ／ `numeric_en` にエイリアスを投入すると既存テストが落ちる。** 「0 件であること」を固定したテストが `internal/infra/migration/migrate_test.go:928` と `internal/repository/preset/repository_test.go:157,163` にある。
    8. **★不可視文字は 0 件だが、括弧の全角／半角が混在している。** `alias_text` 1,653 行のうち全角括弧 33 行、**同一文字列に両方を含むものが 12 行**。完全一致で引く逆引き契約（`DES-004` §5）に対して不可視文字と同型の影響を持つ。
    9. **★本セッションのクローンは shallow（56 コミット）** で `git log -S` の追跡が取得済み範囲に限られる。前提事実 12 の是正時期は**未確認**。full clone を持つ環境での確認が要る。
- **報告書**: [`M20-RESEARCH-01-report-web.md`](M20-RESEARCH-01-report-web.md)（指示書 `docs/instructions/M20-RESEARCH-01-preset-data-reality.md` v1.1.0）
### M20-RESEARCH-01 ローカル調査（D／F、2026-08-12）

- **結果**: 開発 DB の WAL-aware copy を SELECT し、有効 combo 39 行・setup 14 行、保存済み cache 53 JSON / 265 表示値を実測。raw `moves.code` 固定化と現行 resolver との差はいずれも 0/265 件。
- **横断課題**: `RecomputePresetCache` / `DeletePresetCache` の本番呼出元は 0 件。`SUPP-001` §7.1 の delete → insert 記述に対して実装は inline JSON の逐次 UPDATE。combo mutation 3 経路は `defaultRecipe` field を空文字で返す組立経路。
- **報告書**: [`M20-RESEARCH-01-report-local.md`](M20-RESEARCH-01-report-local.md)

### M20-01: 初期プリセットの 3 種化（2026-08-12）

- **結果**: `go test ./...` 全緑（57 パッケージ・FAIL 0）／ `pnpm test` 949 テスト pass ／ `tsc --noEmit` exit 0。**消費マイグレ連番 `000069`**（`m20_initial_presets_three`）。**組み込みプリセットを 5 種 → 3 種へ**（`official_ja_move` / `numeric` / `srk`）。**`id` は詰めず `1` / `3` / `5` で `2`・`4` は欠番。** 契約テスト 10 件（up 7・down 3）を `migrate_m2001_test.go` に新設し、**ミューテーション 2 件で検査力を裏取り**（down から `id` を落とす → DN-2 が FAIL ／ up に id 詰めを足す → U-3 が FAIL）。レビュー重大判定 **0 件**、高 5・中 3・低 2 は**全件採用**（「高」の不採用なし＝エスカレーションなし）。
- **報告**: 完了報告 [`M20-01-completion-report.md`](M20-01-completion-report.md) ／ レビュー [`m20-01-review.md`](m20-01-review.md)
- **★横断課題**:
    1. **★リポジトリ上の指示書 `M20-01-initial-presets-three.md` とレビューチェックリストが v1.0.0 のままで、設計卓の追加裁定 4 件（A-1〜A-4）が未反映である。** Plan Mode の着手前実査が設計卓の誤り 3 件（**M-42** ＝ §2.1 のテスト配置が `SUPP-001` §5.5.2 (2) 違反 ／ **M-43** ＝ §4.6 #2・#3 の「削除」は同一関数の 2 行を独立 2 件と誤読したもの ／ **M-44** ＝ §4.6 の母数が旧 code の文字列 grep だったため「個数」で主張する 7 か所が漏れていた）を拾い、設計卓が全件を自らの誤りと認めて裁定を出したが、**ファイルには入っていない**。**指示書だけを読む後続担当は、`srk` への付け替え・`migrate_m2001_test.go` の新設・追随 7 件・`preset.go` godoc の是正を「指示書違反」と誤読する。** ⇒ **設計卓へ v1.1.0 化を依頼したい。**
    2. **★本サブで失効する設計書記述が、現在の是正スコープ（`CHANGE-098` ＝ `DES-004` §3.1・§3.4・§4.2 ／ `SUPP-001` §7.3）の外側に 5 か所ある。** `DES-006:134`（**VAL-P05**「組み込み 5 件＋カスタム、上限 10 件」）／ `DES-006:138` の根拠段落 ／ `DES-004:405`（**§8**）／ `DES-003:889`（§6）／ `SUPP-001:1291`（**§7.5.5**）。**製造は編集していない。誰の手番にも載っていないため、設計卓の判断が要る**（詳細は完了報告 §4.4）。**特に (a)(b) の VAL-P05 は M20-04 のプリセット作成機能が直接参照する検証仕様である。**
    3. **★`docs/handover/architecture-patterns.md:616` の「残り 4 プリセット」が失効している**（本サブ後の実体は**残り 2**）。**歴史記録ではなく「フェーズ3 の前提」としての前向き参照**であり §4.9 (b) の免除に当たらない。**対になる `followup-backlog.md:93` は設計卓が「残り 2」へ更新済みで、片側だけ直っている状態。** 同書は所管が設計担当と明記されているため製造は編集せず記録にとどめた。
    4. **`make e2e` は開発者のローカル環境で成功した**（2026-08-12・開発者報告）。**⇒ 本サブによる E2E 回帰は無い。解消済み。** なお**クラウド実行環境（Claude Code on the web）では `make e2e` が完走しない**——`playwright install` がネットワークポリシーで 403 拒否され、プリインストール Chromium（ビルド 1194）がプロジェクト要求（1223）と不一致であるため。**この制約は本サブ固有ではなく環境固有であり、以後のサブでも同じ壁に当たる。** 回避策として `web/playwright.config.ts` の `PW_EXECUTABLE_PATH` でプリインストール版を指せば起動はするが、フルスイートでは資源競合により大量に落ちる（小バッチでは通る）。**クラウド実行時の E2E は「小バッチでの切り分け＋開発者機での完走」を前提とする運用が要る。**
    5. **★`recipe_cache` の既存行に、消えた id `2` / `4` のキーが残る。** 本サブは再計算しない（**D-313** ＝ M20-05 が持つ）。読み出しキーは `model.DefaultPresetID = "1"` 固定のため表示影響は無いが、**M20-05 が `recipe_cache` を扱うときの前提**として記録する。
    6. **★`PRAGMA foreign_keys = 0` を実測で確認した**（ボード **P-04** は生きている）。`preset_aliases.preset_id` は `ON DELETE CASCADE` を持つため、**M20-04 でカスタムプリセット削除を作るときに、この PRAGMA が効いていないと孤児行が残る。**
    7. **消費した連番の反映**: `000069` を消費したため、**ボード §2.2 と `change-number-registry.md:132` の「次マイグレ連番は 000069」が更新対象**（次に払い出す番号は `000070`、disk 末尾は `000069`）。**CHANGE-098 は設計卓が起票・registry 登録済みで、製造の追加登録は不要だった**（実査済み）。

### M21-RESEARCH-01 Gamepad 入力の実測 PoC（2026-08-12）

- **結果**: 3 段構成（段 1 製造がハーネス作成／段 2 開発者が実機計測／段 3 製造が解析）で完遂。**経路 (a) 使い捨てハーネス・経路 (b) 本体アプリ（Windows ネイティブ exe）とも Gamepad は取得できた ⇒ M21 は成立する**。**経路 (c)（非 localhost）は未測定**——**試行したが LAN 経由でページに到達できず、Gamepad API を一度も実行していない**〔**「取得できなかった」ではない**＝`E-84`〕。**D-309** によりブロッカーではない。**2 機種**（RushBox Mini＝レバーレス／GameSir G7 SE＝パッド・いずれも USB・Chrome 151/Windows 10）で **同時押し各 90 回・単押し各 50 回・長押し各 3 回**を実測。**同時押しのズレは中央値 8.30 ms（2 機種一致）／p95 20.90 ms（レバーレス）〜33.30 ms（パッド）／最大 20.90〜45.80 ms**。**チャタリングは 2 機種とも観測されず**（立ち上がり 50/50 回、多重立ち上がり 0 件／検査 50 グループ、1〜32 ms 帯に 3 指標とも 0 件）＝**`E-41` 型「対策が不要」の候補**（**ただし 2 機種のみで一般化しない**）。**閾値・判定方式は提案していない**（§0.1／§0.3）。本体リポの diff は本報告 1 本と本追記のみ（ハーネス・生ログは `tmp/m21-poc/` ＝ `.gitignore` の `/tmp/` で追跡外・commit していない）。
- **横断課題**:
    1. **★配布バイナリが既存 DB のある環境で起動できない**（**M21 範囲外・`DES-002` §11.2 に直結**）。Windows で `%APPDATA%\combomgr\combomgr.db` が残っていると **000026 が `UNIQUE constraint failed: moves.character_id, moves.code` で落ち、以後 `Dirty database version 26`** で起動不能。**マイグレーション自体は正常**（まっさらな DB では `schema_migrations = (68, 0)`・moves 1,653 行・characters 19 行を実測確認）。**【2026-08-12 開発者判断】当該 DB は「もう使っていないので削除してよい」**〔⇒ 本インスタンスに保全すべきデータは無かった。**削除は開発者が行う**＝`CLAUDE.md` §10 により Claude Code は `*.db` を直接削除しない〕。**ただし観測された挙動そのものは残る。**PoC は `COMBOMGR_DB_PATH` で別 DB へ退避して完結。
    2. **★`DES-002` の参照節が 2 文書でずれている。** 指示書 §3.1／主参照と `docs/process/m21-contract.md` **F-6** は「§11・§14（LAN 利用・バインド）」とするが、**実査では §11 =「対応OSとパッケージング・配布」、§14 =「未決定事項」**。**実体は §3.2（バインドアドレスの制御）・§3.3（ポート番号 47318）・§3.4（公開状態の明示）**。
    3. **★指示書 §6 DoD の「A-1 〜 D-4 の計 16 項目」が実数と不一致。** **A-5 を v1.1.0 で削除したため実数は 15 項目**（A4+B3+C4+D4）。**M20-RESEARCH-01 の横断課題 2 と同型**（DoD の項目数が改訂に追随していない）。
    4. **★指示書「開発者への確認事項」2 件が解決済みのまま残置。** 確認事項 1 は**削除済みの A-5**、確認事項 2 は**是正済みの「100 回」**を参照している。
    5. **★`E-84` の実例**——**A-2（user gesture の要否）は「列挙より前に押されたか」では原理的に判定できない**（列挙されるまでボタン状態を観測できないため）。実ブラウザでは**検出と初回入力が同一フレームに乗る**ため、当初の判定式は **3 経路すべてで答えが逆に出ていた**。**段 1 の自己検査（`harness.html` の実コードを Node で走らせる方式）で実機計測の前に検出・是正**。
    6. **★指示書 §6 DoD の「progress-log へ索引行を追記」と §0.2'／§2.2 の「`docs/` 配下の他ファイルを変更しない」が直接衝突する（再演）。** **M20-RESEARCH-01（2026-08-12 開発者判断）の先例に従い追記した。** **read-only 系 RESEARCH 指示書のテンプレートが `CLAUDE.md` §8 の常設要求と両立していない**——2 本連続で実行者に read-only 逸脱の判定を独断させている。
    7. **計測範囲の限界**（本実装の前提にする場合は追加計測が要る）＝**ブラウザは Chrome 151 のみ**／**接続は USB のみ**／**機種は 2 種のみ**（`DES-005` §6.2〜§6.5 はアケコン・キーボードを含む 4 レイアウトを将来仕様として温存）。**計測環境は約 238 Hz** のため、**フレーム単位の値を 60 Hz 環境へそのまま持ち込めない**。
    8. **新論点＝アナログ値の機種差。** **パッドのトリガー（button 7）は 12 段階の中間値を返すが、レバーレスは 0/1 のみ**。`pressed` だけを見るか `value` も見るかで機種による挙動差が出る面がある（**本 PoC では決めない**）。
- **報告書**: [`M21-RESEARCH-01-report.md`](M21-RESEARCH-01-report.md)（指示書 `docs/instructions/M21-RESEARCH-01-gamepad-poc.md` v1.2.0）

### M21-01: 取得基盤・機種プロファイル・キャリブレーション・接続状態表示（2026-08-13）

- **結果**: `pnpm test` **1023 / 125 files 全緑**（着手前 949/120 ＝ +74）／ `tsc --noEmit` exit 0 ／ `go test ./...` 46 パッケージ ok・FAIL 0 ／ `check-browser-storage-keys.sh` 緑（台帳 8・本番 7）／ `check-enum-sync.sh` ベースラインどおり。**消費マイグレ連番なし**（スキーマ変更なし）。**消費 CHANGE 番号なし**（`CHANGE-106` は設計卓が起票済み。本サブは **addendum** を追加）。**新規ブラウザストレージキー `gamepad-profiles-v1`（台帳 #8）**。`web/src/features/gamepad/` を新設し、**正規化を純粋関数**（`navigator`/`window` 非依存・index 直書き 0・`mapping` 不参照）として実装。**否定形確認は 4 項目とも真の該当 0 件**。レビュー**重大判定 0 件**、高 4・中 6 は**全件採用**（**「高」の不採用なし＝エスカレーションなし**）、低 7 のうち 4 採用・3 は理由つき不採用。
- **報告**: 完了報告 [`M21-01-completion-report.md`](M21-01-completion-report.md) ／ レビュー [`m21-01-review.md`](m21-01-review.md) ／ addendum `docs/change-notes/CHANGE-106-addendum-gamepad-localstorage-key.md`
- **★横断課題**:
    1. **★`DES-005` §6.2 の「14 論理ボタン」は表の行数であって個数ではない。** `direction_1〜9` を 1 行に畳み `direction_neutral` と `5` が重複するため**実個数は 21**、実装は **25**（差分 +4 ＝ `throw_forward` / `throw_back` / `dash_forward` / `dash_back`）。**`CHANGE-106` の反映時に「14」という数え方そのものを改める必要がある。** 実装側の失効コメント（`controllerTypes.ts` の「(14種)」）は本サブで是正済み。**設計書本体は未編集**（設計卓の手番）。
    2. **★`LogicalButton` の方向枝・攻撃枝は本サブが最初の消費者になった。** 従来は参照 0 の死んだ定義で、`useControllerInput.handleSystemButton` はシステム技枝しか扱わない。**M21-03 は物理側の `direction_*` ＋ 攻撃ボタンを既存の `NumpadDirection` ＋ `Strength`/`AttackButton`（`buildTokenKey` が消費する形）へ橋渡しする必要がある。本サブでは橋渡しを実装していない。**
    3. **★台帳 #2 `virtual-controller-layout-v1` は未実装のまま残置。** 本サブは流用していない（用途が「種類選択の値 1 個」で別物、かつ脚注どおり**実装コードへ書くと lint が赤になる**）。**M21-04 / M21-05 がレイアウト種別の選択保持を実装する際に取消線を外して使うのが本来の筋。**
    4. **★`CHANGE-106` §2.2-f の「レイアウト名は残す」が実装に現れていない。** キャリブレーション方式では機体を問わないためレイアウト名を分岐にも提示にも使っていない。**設計卓が §6.3 を改訂する際の判断材料。**
    5. **`step_commit` / `step_delete` はキャリブレーション対象から外して M21-04 へ譲った**（指示書 §1.3 ＝ 余りボタンへの機能割当は M21-04）。**M21-04 は「案内に従って押させる」形に縛られない。**
    6. **★`scripts/check-artifact-integrity.sh` がクラウド実行環境で常に赤になる**（違反 1 件）。`check-md-emphasis.sh --self-test` が `markdown-it-py` 未導入のため「未実行」で非ゼロ終了する（**スクリプトの設計どおりの正しい挙動**であり、リポジトリの欠陥ではない）。**着手前から赤であり本サブ起因ではない。** 開発者機では緑になる可能性が高いが未確認。**M20-01 の横断課題 4（クラウドで `make e2e` が完走しない）と同型の環境固有制約。**
    7. **`check-browser-storage-keys.sh` が stderr へ 3 行のエラーを吐く**（同スクリプト 113-114 行の `DIRECT_ALLOW` 配列要素がダブルクォート内にバックティックを含み bash がコマンド置換を試みる）。**着手前から出ており判定には影響しない**（EXIT=0）。後続サブが自分の変更で壊したと誤認しないよう記録する。
    8'. **【2026-08-13 追補】実機確認は全項目成功し、`make e2e` も開発者機で成功した。** そのうえで出た指摘 4 件へ対応（完了報告 §12）——**(a) 標準配置の既定プロファイルを追加**（`mapping === "standard"` の機体は登録なしで即使える。**★標準は要件ではなく速い経路であり、`normalize` は引き続き `mapping` を読まない**）／**(b) 1 ボタンで出せない 5 件**（前後投げ・前後ステップ・ラッシュ）**をキャリブレーション対象から削除**（マクロは DI / DP / 投げ の 3 件）／(c) 取り直し完了時の文言を `mode` で出し分け／(d) 方向ラベルを「左」「右」へ。**★`CHANGE-106` の as-built が変わった**——`DES-005` §6.3 は「決め打ちの撤回 → キャリブレーション」ではなく「**標準配置の既定 ＋ キャリブレーションによる上書き**」である。**既定の配置は SF6 クラシック既定に基づく推測であり実測ではない**（再確認は開発者手番）。`pnpm test` **1045 / 127 全緑**。**保存キー・保存形式は不変のため台帳と addendum は更新不要。**
    8''. **【2026-08-13 追補 2】★標準配置の既定は実機で正しく動いた**（開発者確認。**推測で置いた index 表が実機と一致していた**＝本サブ最大の未確認事項が解消）。そのうえで指摘 3 件へ対応（完了報告 §13）——**(a) 取り直したあと未設定が残っていれば案内を続ける**（`resumeAfterRetake`。「間違えたから 1 つ戻す → 次の技から再開」。**全部埋まっていれば従来どおり 1 件で完了**）／**(b) 「初期化」導線を追加**（DevTools 不要。他機体は消さない。**未使用だった `clearProfileStore` を削除**）／**(c) devContainer の `pip` 未導入を `followup-backlog.md` §E へ後日課題として登録**（影響は文書 lint のみ・着手前から赤・`exit 2` で「未実行」を申告し緑を返さないため放置可）。**★既存テスト 2 件は旧挙動を固定していたため更新した**（期待値を緩めたのではなく正しい対象を数え直した）。`pnpm test` **1052 / 127 全緑**。
    9. **★実機依存の確認が開発者手番として残っている**（完了報告 §8。**追補 2 ぶんの再確認**）。**アケコン・Bluetooth・Firefox・経路 (c)・60 Hz 環境はいずれも未検証であり、「対応した」とは書いていない。** とくに **Firefox を担保しているのは §5.1 (b) の単体テストだけで、それは「index を仮定していないこと」の検査であって実機動作確認ではない。**
### M20-02: エイリアス生成規則と実データ投入（`numeric` / `srk`）（2026-08-13）

- **結果**: `go test ./...` 全緑（FAIL 0）／ `pnpm test` 949 テスト pass ／ `tsc --noEmit` exit 0。**消費マイグレ連番 `000070`〜`000073` の 4 本**（`alias_text_en` 列追加 ／ OD 技 4 件の索引追随 ／ `numeric` ／ `srk`）。**`numeric` 1,245 行・`srk` 1,260 行を投入**（移動系 171 ＋ 層 B 301/306 ＋ 層 A 513/518 ＋ rush 260/265）。**`alias_text_en` は 76 行**（`micro_forward` / `micro_back` × 19 キャラ × 2 プリセット）。**作ったのは「17 キャラ分を入れるマイグレ」ではなく「規則」**（`internal/seedgen/generate_m2002.go` ＋ `cmd/seedgen -mode aliases`。D-181）。新設テスト 19 本、**破壊テスト 5 件で検査力を裏取り**。
- **報告**: 完了報告 [`M20-02-completion-report.md`](M20-02-completion-report.md) ／ レビュー [`m20-02-review.md`](m20-02-review.md)
- **★横断課題**:
    1. **★ブランチ上の指示書は v1.0.0 のままである。** 設計卓の差分（指示書 v1.2.0 ／ チェックリスト v1.1.0 相当の裁定 D-1〜D-6）を**会話経由で受領して実装した**。**repo 側の v1.2.0 を読めば整合するが、ブランチ側の v1.0.0 を読むと本サブの実装を「指示書違反」と誤判定する。** M20-01 の横断課題 1 と同型の再演である。
    2. **★指示書 §4.3（層 A 先行）と §4.4（サンプル表・構造引き表）が内部矛盾していた。** 実データでは立ち技と J 攻撃の `command` が同一（ともに `p_l`）であり、`command` は地上/空中を表現していない。層 A 先行では DoD §7.1 を満たせず衝突が 102 キー増える。**設計卓が原理化して決着**——「`command` が表記を決める行は層 A、`move_code` の構造が決める行は層 B」（D-1）。
    3. **★`DES-004` §3.4 サンプル表の 7 行のうち 3 行は原理的に生成できない。** `sa1` は実在する `move_code` ではなく（ryu の実体は `sa1_shinku_hadoken`）、numeric 期待値 `236236HP` に対し CSV の `command` は強度指定のない `p` で `236236P` にしかならない。`parry_drive_rush` / `cancel_drive_rush` は `modifiers.type` の非技ステップで `preset_aliases` に入らない。**固定点は 4 行 × 2 プリセット = 8 件**（D-4）。**同節自身が「実装時の確定表記ではない」と明記している。**
    4. **★同一キャラ内の表記衝突を全件検出し、投入していない**（§9.3-5 の停止条件が発動）。**`numeric` 35 キー / 84 行 ／ `srk` 30 キー / 74 行。** SA 注記（D-5）が SA3 vs CA の 17 組を全数解消した後の値である。**★差の 5 キーはすべて「空中版 vs しゃがみ版」**（`zangief/flying_body_press` vs `crouching_heavy_punch` 等）——**`srk` は `cr.` 接頭辞で偶然解けるが `numeric` は表記が「空中で押した」ことを表現できない。** `is_aerial` に `j.` を冠せば解ける見込みだが**層 A の規則変更であり製造の裁量を超える**ため報告にとどめた。**設計卓の判断が要る。**
    5. **★三点更新で適用済みマイグレ `000035` / `000057` を再生成した。** OD 技 4 件の `command` を CSV へ補記した結果 golden が落ちたため。**指示書 §2.2「適用済みマイグレは改変しない」と緊張関係にあるが、`SUPP-001` §5.5.4 (6) が名前を付けたパターンであり、golden をレッドのまま放置する・期待値を緩める・CSV を補記しない、のいずれも採れなかった。** 再生成の diff はちょうど 4 行分。
    6. **★M20-07 に正規化が 1 件増える**（D-6・記録のみ）。SA 注記 ` (SA1)` を含む `alias_text` は `FindMoveCodesByAlias` の完全一致に当たらない。**あわせて `rush_variant` の `DR > 2LP` は 1 ステップの表示文字列の中に連結子と同じ `>` を含む**（§4.7）。どちらも本サブでは直していない。
    7. **★M20-03 の前提**——`(character_id, alias_text)` の**単純 UNIQUE は 714 件に当たるため張れない**（`numeric` と `srk` が同値になる特殊技があるため）。**ただし逆引きが実際に壊れる条件（同一キャラ・同一 `alias_text` で `move.code` が 2 つ以上）は 0 件**である（`findMoveCodesByAliasSQL` が `SELECT DISTINCT m.code` のため）。**一意にすべき単位は `alias_text` と `alias_text_en` の合併集合**（D-317）。
    8. **★データ不備 2 件を発見したが直していない。** (a) **`original_move_code` の入力ミス 4 件**——`glowing_touch_1` 等が実体 `glowing_touch_1hits` と食い違い、`original_move_id` が NULL になっている（ingrid 2・lily 1・mai 1）。`zangief/rush_power_stomps_1hits` だけは正しい。(b) **`lily/windclad_od_condor_spire` の `command` が空欄**——同系統の強度版 3 行は入力を持つ。**本サブで補記した OD 技 4 件（D-318）と完全に同型の入力漏れの疑いが濃い。**
    9. **★`character_data/seed-progress.md` の `seed_imported` が失効している**——`jamie` / `luke` / `m_bison` / `rashid` / `jp` / `marisa` の 6 キャラが「未」だが第三波（`000053` / `000055` / `000057`）で投入済み。**同列は「seed 投入工程/開発者が手動更新」と明記されているため製造は書き換えず注記にとどめた。更新をお願いしたい。**
    10. **★静的分析（awk）で CSV を読んではならない。** `character_data/marisa.csv` に引用符付きフィールドが 1 つあり、`awk -F,` はその行以降で列位置がずれる。**しかもずれた結果がもっともらしい値になるため気づけない**（本サブでは「穴 5 件」「`(hold)` 38 件」等を誤検出した）。**`seedgen.ReadFile`（正式パーサ）を通すこと。**
    11. **`make e2e` はクラウド実行環境で完走できない**（M20-01 横断課題 4 の再演）。`playwright install` がネットワークポリシーで拒否され、プリインストール Chromium は build 1194 でプロジェクト要求 1223 と不一致。`PW_EXECUTABLE_PATH` で起動はするが `combo-crud` / `m12-06` とも失敗する（**失敗の形はエディタ画面の locator 待ちタイムアウトと `/wizard` へのリダイレクトであり、エイリアス表記を検証する assertion は 1 つも含まれない**）。**代わりに実アプリ（`go run ./cmd/combomgr` ＋ 使い捨て DB）で全項目を実測確認した。開発者機での完走をお願いしたい。** なお**表示文字列を固定している spec は実査で 0 件**であり、更新した spec 件数は 0。
    12. **`check-artifact-integrity.sh` が違反 1 件を報告する**——`check-md-emphasis.sh --self-test` が `markdown-it-py` 未導入で不合格。**環境要因であり本サブの変更に起因しない。** `CLAUDE.md` §6 により新規依存の追加は開発者へ提案してからとなるため導入していない（ボード v2.66.0 の「常設検査への昇格は保留」と同じ理由）。
    13. **【2026-08-13 追補・開発者裁定 4 件を反映】** 完了報告 §18 が正本。**(1) `make e2e` は開発者ローカルで全通過** ⇒ 上記 11 は**解消**。**(2) `lily/windclad_od_condor_spire` の `command` を `d dr r plus k k` で補記**——**28 件のうち 1 件は「値を決める対象」ではなく入力漏れだったため、★P-34 の対象は 27 件になった**（`notes_tool` 列の「追加入力（弱中or弱強か中強）」＝任意の 2 キックが値を裏付けた）。**★本行は `is_derived=true` のため生成物が 1 つも変わらず、CSV 1 行で閉じた**（`raw_data` は `command` を含まず、索引は派生を載せず、層 A は非派生のみ）。**(3) `original_move_code` の入力ミス 4 件は別サブへ**——`followup-backlog` §K `rush-original-move-code-typo` へ登録。**★実害を特定した**＝`internal/service/setplay/service.go:144` が `OriginalMoveID == nil` で `TargetType` を空にするため**4 技がセットプレイ自動提案から静かに脱落している**。**(4) 「空中版 vs しゃがみ版」は現状維持。★ただし開発者見解で方向が変わった**——本報告の当初案「`is_aerial=true` の行に `j.` を冠す」は**衝突技への例外付与**に読めるが、開発者案は**「通常の技全体に `j` をつける」＝空中技全体への一貫した規則**である。`followup-backlog` §K `numeric-aerial-vs-crouching-collision` へ登録。**(5) `seed_imported` を 6 キャラ「済」へ是正**——「既配布の保護」が発動しない状態だった（**本サブで OD 技を補記して golden が落ちたのが、まさにその保護が働かなかった結果である**）。あわせて手順書の失効 2 件（「移動系は再適用不要」は H-2 の是正で**誤りになっていた** ／ `-movement-chars` の追記）も直した。
    14. **★★常設検査 `check-md-emphasis.sh` が、新設以来どの環境でも一度も実行できていなかった。** `markdown-it-py` が **devContainer にもクラウド実行環境にもローカルにも入っておらず**（開発者確認）、導入手順が `.devcontainer/` にも `postCreateCommand` にも無かった。同検査は D-319（2026-08-12）で新設され `CLAUDE.md` §8 の検査表にも載っている。スクリプトは未導入時に `exit 2` で「未実行」を返す正しい設計（`E-84`）だったため、**`check-artifact-integrity.sh`（★1 本目に回す検査）が恒常的に赤だった。** ⇒ **開発者承認を得て `.devcontainer/Dockerfile` へ `python3-markdown-it` を追加**（pip ではなく apt。PEP 668 と既存依存の揃えのため）。**初めて実行した結果、自己検査は合格**（スクリプト自体は正しい）**だが実データはベースラインから +1 行**。**★本サブは検査対象ディレクトリを 1 バイトも触っていない**（本サブの文書はすべて対象外の `docs/progress/` 配下）ため**+1 は検査が動かない間に main へ入った既存の回帰**である。**★+1 の所在は当初「特定できない」と報告したが、追補②で特定して是正した**——`git archive 4cab307 docs/ | tar -x` でベースライン時点のツリーを出し、**スクリプトではなく判定ロジックだけを直接回す**と**ちょうど 375 を再現**でき、差分は **`docs/handover/design-reports/20260812-m20-01-design-exceptions.md:161`**（M20-01 の設計伝達レポート・同一行に `**` が 3 個）だった。除去して **375（＝ベースライン）へ復帰**。**★「件数しか保存していないから無理」という当初の結論は誤りで、実際にはスクリプトごと回そうとして `git rev-parse --show-toplevel` の `cd` で詰まっていただけだった。⇒ 一覧の保存は不要。この手順を検査のコメントへ書くよう設計卓へ申し送る。**
    15. **【2026-08-13 追補②】★ベースライン定数を書き換えない**（**D-335**・会話経由で受領。**作業開始後に届いたため事後確認**）。`check-md-emphasis.sh` の `BASELINE_BROKEN` ／ `check-instruction-format.sh` の `BASELINE_FORBIDDEN` ／ `check-enum-sync.sh` の `BASELINE_SCATTER` は**製造が触らない**——**M21-01 と並走しており、同じ 1 行を両ブランチが書き換えると、後からマージした側の古い値が勝ってラチェットが黙って緩む**ため。定数の更新は**設計卓が両レーンのマージ後に一括**で行う。**⇒ 実査の結果、本サブは `scripts/` を 1 バイトも触っていなかった**（`git diff -- scripts/` が空）。**実測値**＝`check-md-emphasis.sh` **375 / 375**（違反そのものを直して復帰・上記 14）／`check-instruction-format.sh` **74 / 74**／`check-enum-sync.sh` **24 / 24**。**⇒ 設計卓の一括更新で本レーンからの持ち込みは無い。**
### 改善レーン: ドキュメント汚染の予防機構と M18/M19 期 作業ファイルの棚卸（2026-08-13・継続改善レーン）

- **結果**: 開発者要求「既存運用から外れるファイルの新作成は制御。少なくとも私の承認は通して欲しい」に対し、**検出（`scripts/check-doc-inventory.sh` 新設）＋ ルール（3 面）＋ 起動条件（CLAUDE.md §8 表・`/next_milestone_kit` Step 5-8）**を配線した。あわせて `docs/handover/` 直下に残っていた M18/M19 期の作業ファイル **6 本・108 KB** を `docs/handover/phase3/` へ移設した（**削除ではない**。移設先には `m13`〜`m18` の同種が既に揃っている）。常設検査は **8 本すべて緑**（`check-artifact-integrity.sh` を 1 本目に実行。新設スクリプトは同検査の対象に自動で入り、検査 10 件になった）。
- **横断課題**:
    1. **★orphan（参照ゼロ）検出は試作して棄却した。** 滞留していた 6 本は **1〜9 か所から参照**されていたが、**参照元が「これは消す予定」という行**だった。逆に `m14-*-review.md` のような正当な記録が参照ゼロで誤検出された。**参照されている ≠ 生きている。** 判定材料は **(a) 本文が自ら宣言した寿命 (b) 実質の参照元**で、**`docs-map.md` は数に入れない**（自動生成で `docs/handover/` 直下を全件列挙するため、死んだファイルも必ず 1 件参照されて見える）。
    2. **★検査は初回実行で実害を 1 件検出した**——`M19-RESEARCH-03-is-derived-semantics.md` が `docs/instructions/` と `docs/progress/` に**同一内容（9,301 B・`diff` 差分なし）で重複**していた。削除は開発者手番（**D-196** 境界条件 3）のため例外表へ理由付きで載せ、followup `doc-inventory-gate-residuals` へ登録した。
    3. **★実装上の罠**: `git ls-files` は非 ASCII 名を `"docs/handover/M19-\345\274\225..."` とエスケープして返す。試作時に**日本語名 4 本が全部「型なし」へ誤判定**された。本スクリプトは `find` で作業ツリーを直接見る（新規作成された直後の未 add ファイルこそ検出対象、という理由も兼ねる）。
    4. **★問題は規則の不足ではなく実行者の不在だった。** `m19-desk-status.md` は §0 で寿命を宣言し、ボード **P-24** が 2026-08-12 に「削除の前提は満たされた」と記録してなお存在していた。**宣言も検査も追跡もあったが、「消す」が開発者手番のまま忘れられた。** ⇒ 検査を **exit 0 の情報提供型**にしたのはこのため（赤にすると「緑にするために消す」圧力が D-196 を破る方向に働く）。
    5. **本検査は事後検出でありゲートではない。** 真のゲートは PreToolUse フックだが、`.claude/hooks/` への書き込みはハーネスの分類器に拒否される実績があり（`20260811-improvement-lane-handover.md` §264）、フック追加は開発者の明示的許可が前提のため着手していない。
    6. **共有直列リソースに触れている**——`docs/process/parallel-board.md`（§4 P-25 への追記・§2.4 の playbook 版行）と `docs/handover/followup-backlog.md`。**M20／M21 設計卓が稼働中**であり、コンフリクトは開発者が解消する前提（2026-08-13 開発者指示）。
- **残**: followup `doc-inventory-gate-residuals` §J（重複ファイルの削除／`m19-desk-status` の廃止＝M20 手番／`cleanup-assistant-prompt.md` の置き場／移設 6 本のファイル名の揺れ）

### M21-02: 同時押し判定（`FR107`）とチャタリングの決着（`FR108`）（2026-08-13）

- **結果**: `pnpm test` **1094/130 全緑**（着手前 1052/127）／`go test ./...` **46 ok・FAIL 0**／`make e2e` **73 passed**／**消費マイグレ番号なし・消費 CHANGE 番号なし**（`CHANGE-107` は設計卓が起票・registry 登録済）。**判定法は (α) 単一の広い窓**（(β) 実行時の自己校正は PoC B-3 の実測により前提が成立せず）／**判定窓 `SIMULTANEOUS_PRESS_WINDOW_MS = 90 ms`**（`D-324` の実測最大 押し始め 45.80・離し始め 83.30 の大きいほうを下回らせない）／**チャタリング対策は実装しない**（2 機種・USB・Chrome で観測されず＝`E-41` 型）／**SOCD は左右相殺・上下は上優先**。レビュー指摘 **13 件すべて採用**（重大 0 件・往復 1 回）。
- **報告**: 完了報告 `docs/progress/M21-02-completion-report.md` ／ レビュー `docs/progress/m21-02-review.md`
- **★横断課題**:
    1. **★指示書 `M21-03` は未発行である**（ボード **D-342**）。`/implement_plan_full M21-03` は指示書不在で着手できず、開発者の選択で **M21-02**（発行済・投入可）へ切り替えた。**M21-03 は overview §3 の依存列で「M21-02 後」であり、本サブの完了で前提は揃った。**
    2. **★`CHANGE-107` の三点セットは完了報告 §2 の 6 点で書ける**（判定法と理由／窓の実値と単位／窓の起点／押し始めか離し始めか／チャタリングの決着と根拠／SOCD の規則）。**`DES-005` §6.4 の「例：16ms」は実測と合わない**ため是正が要る（押し始めの p95 が既に 20.90 / 33.30 ms）。
    3. **★M21-01 の資産を 3 ファイル触った**（§2.3 で事前記録）——`useGamepadPolling.ts`（`onSample` の追加のみ。**単調増加の時刻は rAF のコールバック引数にしか存在せず、かつ 2 本目のループを作らないためループの内側から渡すほか無い**）／`logicalButtons.ts`（SOCD コメントのみ。**M21-01 の「推測」記述が本サブの決定採用で残骸になるため**）／`GamepadStatusControl.tsx`（配線）。**正規化とプロファイル解決は不変**で、既存 7 スイート非回帰。
    4. **★指示書が定義していなかった論点で実装を変えた**——**「その時点の方向」の「その時点」**。初版は窓の起点で 1 度だけ引いていたが、**押し始めのズレ（実測 中央値 8.30 ms / 最大 45.80 ms）は方向にも等しく効く**ためレバーレスの `6 + 強P` が `5 強P` として確定しうる。**「窓の内側で観測された最後の非ニュートラル方向」へ変更**（方向は集合に加えていないため §4.1-2 に抵触しない）。**M21-03 / M21-06 はこの前提で設計すること。**
    5. **★E2E は「書かなかった」ではなく「書けなかった」**（`E-84`）。Gamepad API は実機接続がないと列挙されず、かつ全経路に user gesture が要る（**D-324** 軸 A-2）ため、**Playwright から物理入力を模擬する経路が無い**。既存 E2E の非回帰のみ確認した。
    6. **`scripts/check-browser-storage-keys.sh` が着手前から stderr にシェル構文エラーを出している**（`line 115: syntax error near unexpected token '('`）。**判定は完走して有効**だが常時ノイズが出る。**D-335 により並走中は `scripts/*.sh` を触らないため本サブでは直していない。** 両レーンのマージ後に見ること。
    7. **`scripts/check-md-emphasis.sh` は `markdown-it-py` 未導入でクラウド実行環境から実行できない**（M20-02 横断課題 14 と同型・レビュー担当も同じ状態を観測）。**環境要因であり本サブの変更に起因しない**が、`check-artifact-integrity.sh` を 1 本目に回す運用に影響する。
    8. **開発者手番（§7.6）は実施済み**（2026-08-13・開発者。**「動作に関してはほぼ問題ありません」**）。2 機種での同時押し／意図的にずらした 2 ステップ化／**上記 4 で変更した「方向つきの同時押し」（`6 + 強P` → `6 強P`）**のいずれも想定どおりだった。
    9. **★【M21-03 への入力】素早く入力したとき、意図せず同時押しになる瞬間がある**（2026-08-13・開発者の実機確認）。**指示書 §4.3 が予測していた「窓が広すぎる副作用」そのものであり、画面に出ているため silent ではない**（`CHANGE-107` §2-c の実機での裏付け）。**★窓は現状維持**（`90 ms` を狭めない）——**狭める側の誤りは「入力が黙って落ちる」方向で、本サブで唯一 silent な失敗である。** 開発者判断は「コンボの入力アプリという意味で、ゲームより緩い感度にするのは悪くない」。**⇒ 本体側への申し送り＝利用者への注意喚起を UI のどこかに置きたい**（「素早く入れると 1 ステップにまとまることがある」「ゆっくり正確に」＋**不具合ではなく意図的な設定である**旨）。**置き場は `M21-03` が適任**（`FR106` 読取表示と `DES-005` §6.6-2・§6.6-5 を持つ。**本サブの最小可視化は撤去前提のため告知の置き場にできない**）。**`CHANGE-107` §2-c には「画面に出る ≠ 利用者が気づく」の 1 文を足す余地がある。** 詳細は完了報告 §8.1-5。
### M20-03: `preset_aliases` の一意制約（`character_id` の非正規化 ＋ UNIQUE 2 本）（2026-08-13）

- **結果**: `go test ./...` 全緑 ／ `pnpm test` 127 ファイル・1,052 テスト pass ／ `go run ./cmd/seedgen -check` 緑。**消費マイグレ連番 `000074` / `000075` の 2 本**（列追加 ＋ backfill ／ UNIQUE 索引 2 本）。**⇒ 次に払い出す番号は `000076`。** **`UNIQUE(preset_id, character_id, alias_text)` と `UNIQUE(preset_id, character_id, alias_text_en) WHERE alias_text_en IS NOT NULL` を `CREATE UNIQUE INDEX` で張った**（`ALTER TABLE ADD CONSTRAINT` が無いため。テーブル定義側の `UNIQUE(preset_id, move_id)` は無改変で残る）。**`character_id` は nullable・FK なし**（`NOT NULL` はテーブル再構築を要するため。§4.1-3 / §4.1-4 の判断）。**backfill 4,158 行・NULL 0 件・`moves.character_id` と全行一致。** **着手前実査で制約違反は 3 種とも 0 件**（`(character_id, alias_text)` の重複 714 件は無害であり、指示書 §1.1 #2 と一致）。**破壊テスト (i)(j)(k) で制約が実際に噛むことを確認**（狙った索引の構成列がエラー文に出る）。
- **報告**: 完了報告 [`M20-03-completion-report.md`](M20-03-completion-report.md) ／ レビュー [`m20-03-review.md`](m20-03-review.md)
- **★横断課題**:
    1. **★`character_id` は nullable であるため、M20-04 以降が `preset_aliases` へ INSERT する経路を作るときは必ず値を入れること。** 入れなくても INSERT は通り、**`UNIQUE(preset_id, character_id, alias_text)` に当たらない行が静かにできる。落ちないため気づけない。** 本サブの時点で `preset_aliases` へ書く**本番経路は 1 つも存在しない**（`internal/repository/preset` は読み取り 6 メソッドのみ）ため、M20-04（カスタムプリセットのコピー時のエイリアス実体化）が**最初の該当箇所**になる。⇒ 「投入は生成器を通す」規約（`DES-004` §5・設計卓の手番）が実際に試されるのはそこから。
    2. **★指示書 §4.5 が名指しした生成器は 1 本だが、実在するのは 2 本だった。** `internal/seedgen/generate_m2002.go`（表記プリセット）に加え **`internal/seedgen/generate.go` の `writeAliasInsert`（`official_ja_move`）**があり、`character_data/seed-progress.md` の手順は新キャラ波で**両方を回す**。片方だけ直すと次の波で NULL 行が入る。**両方に `character_id` を出させた。**
    3. **★適用済みマイグレ 6 本は `character_id` を含まない旧形式である**（`000026` / `000030` / `000045` / `000055` / `000072` / `000073`）。**閉じた集合であり今後増えない。** 生成器側は `internal/seedgen/format.go` の `FormatPreM2003`、CLI 側は `cmd/seedgen/main.go` の `preM2003Stems` が**出力先 stem から自動判別**する。⇒ **既存の再生成コマンドと `-check` はそのまま使え、新しい波は指定なしで新形式になる。** フラグ方式を採らなかったのは、付け忘れた実行が適用済みファイルを壊すため。
    4. **★レビューで「`go run ./cmd/seedgen -check`（変換規則の無改変ゲート）が恒常的に赤」を検出し、取り込んだ。** 生成器だけ直して CLI 側を放置したのが原因で、**しかも `-check` のエラーメッセージが「再生成しろ」＝適用済みマイグレの上書き（§2.2 違反）へ誘導していた。** 同型の誤誘導が `generate_test.go` / `generate_m1702_test.go` の golden 失敗メッセージにもあり、3 箇所とも是正した。**⇒ 生成器の出力形式を変えるときは、CLI・golden・doc コメント・失敗メッセージが 1 組であることを忘れないこと。**
    5. **`check-artifact-integrity.sh` が違反 1 件を報告する**——`check-md-emphasis.sh --self-test` が `markdown-it-py` 未導入で不合格（M20-02 横断課題 12・14 の再演）。**本サブは `scripts/` を 1 バイトも触っていない**（`git diff -- scripts/` が空）ため環境要因である。M20-02 で `.devcontainer/Dockerfile` へ `python3-markdown-it` を追加済みだが、**クラウド実行環境のコンテナには入っていない。** `CLAUDE.md` §6 により製造が依存を足さない。
    6. **索引名の接頭辞 `ux_` はリポジトリ初出である**（既存の非 UNIQUE 索引はすべて `idx_`。`migrations/` に既存の `CREATE UNIQUE INDEX` は 1 本も無かった）。**どこにも規約として書かれていないため次の担当が揺れる。** `CHANGE-100` の三点セットか `SUPP-001` §5.5 に 1 行残すことを提案する（**設計卓の手番**のため製造は書いていない）。

### 改善レーン: `config.toml` 書き戻し env 非対称の根治（2026-08-14）

- **結果**: `config-toml-write-back-env-asymmetry` を完了。`internal/service/config/` の範囲で `PUT /api/config` の永続化から有効な env override 項目を除外し、env 無しの従来書き戻しと初回ファイル不在を回帰テストで固定した。設計書・マイグレーション・`parallel-board.md` は変更なし。
- **検証**: `go test ./...` 全緑 ／ `make e2e` **73 passed** ／ E2E 前後の `config.toml` は SHA-256・314 bytes・`cmp` の三点で同一。
- **追跡**: 2026-08-08 の「E2E 実行が `config.toml` に E2E 設定を焼き付ける」節へ決着を追記し、[`followup-backlog.md`](../handover/followup-backlog.md) の同スラッグを `完了` として着地。
### M20-04: プリセット管理 UI ＋ カスタムプリセット作成（2026-08-13）

- **結果**: `go test ./...` **47 パッケージ ok・FAIL 0** ／ `pnpm test` **134 ファイル・1,115 件 全緑** ／ `pnpm lint` exit 0 ／ E2E 新規 7 本を小バッチで **7/7 green**。**消費マイグレ番号なし**（disk 末尾は `000075` のまま。**⇒ 次に払い出す番号は `000076` で不変**）／**消費 CHANGE 番号なし**（`CHANGE-101` は設計卓が起票・承認済み）。**`internal/service/preset/` を新設し、`preset_aliases` へ書く本番コードが初めて存在するようになった**（`DES-004` §5.7 の投入経路の規約が初適用）。**保護（組み込みは削除もエイリアス編集も 403＝D-290）・上限（全体 8 件＝VAL-P05）・コピー時の `character_id` 実体化・CASCADE に頼らない削除**の 4 点をすべてサービス層に置き、テストで固定した。**API は書き込み 3 本 ＋ `GET /api/presets/:id/aliases` の計 4 本**。レビュー指摘は**高 3・中 5・低 5 のすべてを採用**（**「高」の不採用 0 件＝安全弁の発動なし**・往復 1 回）。
- **報告**: 完了報告 [`M20-04-completion-report.md`](M20-04-completion-report.md) ／ レビュー [`m20-04-review.md`](m20-04-review.md)
- **★横断課題**:
    1. **★`M20-05` は「層を作る」サブではなく「既にある 2 メソッドを配線する」サブである。** `notation.RecomputePresetCache`（`cache.go:94`）と `notation.DeletePresetCache`（同 `:151`）は**既に実装済みで、本番の呼出元が 0 件**だった（テスト以外から呼ばれていない）。本サブがトリガを引く面（プリセット編集 UI）を作ったため、**`architecture-patterns` §9.2 の「未実装なのはトリガを引く機能自体がフェーズ3 だから」という状態はここで解けた**。`DeletePresetCache` は `*sql.Tx` を取る形なので、本サブの削除トランザクションへそのまま挿せる。**`M20-overview` §3 の M20-05 の行の是正（ボード M-53）は正しかった。**
    2. **★`recipe_cache` の as-built**（`M20-05` の入口）——**作成直後はエントリ無しだが表示は壊れない**（`ResolveComboRecipe` がキャッシュミス時に遅延計算して書き戻す＝§3.3-5 の停止条件 1 は不発動。E2E で固定した）。**編集後は当該 `preset_id` のエントリが stale のまま残り、表示は更新されない。** 削除後は JSON 内に孤児キーが残る。**コンボ一覧は `DefaultPresetID = "1"` 固定で読むため影響を受けない。**
    3. **★`P-04` の記述は片側だけだった。** `SUPP-001` §7.3 と指示書は「`PRAGMA foreign_keys` はプール全体に効かない」とするが、**実測では `PRAGMA foreign_keys = 1` を返す接続を引く場合があり、その接続では `ON DELETE CASCADE` も `presets.user_id → users(id)` の FK も実際に発火する**。⇒ **「削除後に孤児 0 件」の観測だけでは CASCADE 非依存を主張できない**（FK=ON 接続を引けば CASCADE 依存の実装でも緑になる）。**削除の呼び出し順を spy で固定する 2 本目のテストを足した。** 指示書 §5 (g) が求めた検査は、そのままでは主張が成立しない種類のものだった。**次に同型の検査を書く担当は、観測ではなく実装の形を固定すること。**
    4. **★`DES-004` §5.7-2「直接 INSERT する経路を増やさない」から逸脱した。** 編集経路（`updateAliasTextSQL`）は利用者が任意の文字列を入れられるため、**D-317 の交差条件（ある技の `alias_text` が同一キャラの別の技の `alias_text_en` と一致する）が DB でもサービス層でも検出されない状態になっていた**（レビュー指摘 D）。⇒ **サービス層に交差検査を足して塞いだ**（`FindCrossingAliasEn`）。**seed 経路は `migrate_m2003_test.go` (g) が守っていたが、利用者編集の経路には誰も検査を置いていなかった。** 設計卓は §5.7 の規約が「生成器を通す経路」だけを想定していたことを認識されたい。
    5. **★`DES-005` §5.10 の「作成日」を表示していない。** `presets` に `created_at` が存在せず（`DES-003` §3.8 にも定義なし）、列追加にはマイグレが要るが**自採番しない**（**D-293**）ため。**`CHANGE-101` の三点セットで「作成日を落とす」か「列追加を伴う将来対応」かを決めてほしい。**
    6. **★`GET /api/presets/:id/aliases` を新設した**（指示書 §4.2 の 3 本にも `CHANGE-101` §2.2 にも無い）。**編集画面（`DES-005` §5.11）を実装する手段が他に無かった**（`GET /api/presets/:id` はメタ情報しか返さない）。**`DES-002` §4 への反映が要る。** 契約は完了報告 §7.2。
    7. **`SUPP-001` §7.3 が名指しした 3 点のうち、`config.preset_id` の実在確認は半分しか実装していない**——削除側の拒否（409）は入れたが、**config 側が実在しない `preset_id` を指せる状態は残っている**（`config` サービスに DB 依存を持たせる変更になり §2.3・§9.4 停止条件 3 に当たるため独断で進めなかった）。`followup-backlog` §J **`preset-config-preset-id-existence`** へ登録。**`M20-05` が §7.1・§7.2 の as-built 是正を持つため同サブで扱うのが自然。**
    8. **`docs/handover/code-facts.md` が失効している**——§305 / §339-340 / §406 が `/presets` を「router.tsx に未定義」「Header は disabled」「API は読み取り 2 本」と記述したままである。**次の設計卓が引く一次情報**であるため再生成が要る（`/regen_code_facts`。**製造が武装中に再生成すると差分が読めないため本サブでは実施していない**）。
    9. **クラウド実行環境に `markdown-it-py` が入っていない**（M20-02 横断課題 14・M20-03 横断課題 5・M21-02 横断課題 7 の再演）。**`check-artifact-integrity.sh` が 1 本目で赤になる。** 本サブでは `pip install markdown-it-py` で解消して全検査を緑にしたが、**コンテナが作り直されると消える**。`.devcontainer/Dockerfile` には M20-02 で追加済みなので、**クラウド側のイメージへ反映する手番が残っている。**
    10. **`scripts/check-md-emphasis.sh` の `BASELINE_BROKEN` が 375 に対し実測 373**（2 行減少）。**`scripts/` は D-335 により製造が触らないため据え置いた。** 両レーンのマージ後に設計卓が一括更新する対象。
    18. **★開発者の実機 1 周が完了した**（2026-08-13）。開発者の言葉は「**想定通り動いていました**」で、**1 周ができたという意味である**（本人確認済み）。**あわせて開発者機の `make e2e` も成功**（上記 16 で是正した spec の修正が開発者機でも有効であることの確認になった）。**⇒ 指示書 §7.2 の完了条件に未達項目は無い。** **★ただし実機で目視されたのは完了報告 §9.1 の手順 2〜7 であり、`上限到達時の見え方`（8 件でコピーが disabled ＋ 告知）と `一意制約違反の見え方`（表記衝突の 409）は手順に含まれていない**——この 2 つは **E2E でのみ固定されており人の目では見ていない**。`CHANGE-101` §2.1-b・§2.1-d を `DES-005` へ書き起こす担当は、この切り分けを前提にすること（設計伝達レポート §3-1）。**★`recipe_cache` の stale を「利用者向けに許容してよいか」という評価は得ていない**（1 周ができたという報告のみ）。M20-05 着手前に必要なら別途確認する。**⇒ 残るのは設計卓・開発者の判断待ちの 5 件のみで、製造側の実装作業は無い。**
    15. **★★「クラウド実行環境では `make e2e` が完走しない」と報告したのは誤りだった**（2026-08-13 訂正）。**真因は前段の smoke test で起動したバックエンドが E2E ポート 47390 を掴んだまま残っていたこと**で、E2E スタックが自分のサーバを起動できず全滅していた（直後の単体実行が `http://localhost:47390 is already used` を明示的に返していた）。**残プロセスを落とすと同じ環境で 1.8 分・exit 0・79 passed / 1 flaky で完走する。** **★`remote-ops.md` §5.1 が名指しで警告している「サブの失敗を環境要因として流さない」の型そのものを踏んだ**——既知事象 `cloud-e2e-browser-mismatch` の分布に似ていたため当てはめてしまった。**⇒ 切り分け手順 1（失敗が広範囲なら環境要因を疑う）は必要条件でしかない。「E2E スタック自身が起動できているか」を先に見ること**（`Error: http://localhost:<port> is already used` は Playwright が明示的に出す）。**開発ツールを手で起動したセッションでは、E2E の前にポートを空けたか確認する。**
    16. **★開発者機でだけ落ちる spec を書いていた**（2026-08-13・開発者報告 → 修正済み）。`m20-04-preset-management.spec.ts` が `GET /api/presets/{id}/aliases?character_id=1`（ryu 直書き）で引いたエイリアスの入力欄を編集画面に探していたが、**`PresetEditPage` の初期キャラは `config` の `[defaults] character_id`** である。**`config.toml` は `.gitignore` 管理外で開発者ごとに値が違う**ため、既定キャラが ryu でない環境では画面が別キャラを描画し、`alias-input-<ryu の moveId>` が永遠に現れない。**`character_id = 5` に変えて同一の失敗を再現し、修正後は再現構成・元構成の双方で 7/7 green を確認した。** **製品側は正しい**（編集画面が config の既定キャラで開くのは設計どおり）ため変更していない。**⇒ 教訓: 画面の初期状態が `config.toml` に依存する面を E2E で触るときは、初期状態を仮定せず利用者と同じ操作で明示的に選ぶ**（`moves-edit.spec.ts:69-70` が既に同型）。**`config.toml` が per-machine である以上、「自分の環境で通った」は「通る」の証明にならない。**
    17. **★E2E が開発者の `[defaults] preset_id` を書き換えたままにしていた**（上記 16 とあわせて修正）。本 spec の `beforeEach` は削除を通すため既定プリセットを 1 へ戻すが、**元の値へ復元していなかった**——**`make e2e` のたびに開発者の既定プリセットが 1 にリセットされる**。**既存 `m18-*` spec は `cfg.defaults?.characterId ?? 1` / `presetId ?? 1` の形で保存しており、本 spec だけが規約から外れていた。** `beforeAll` で退避し `afterAll` で復元する形に是正し、`preset_id = 3` / `character_id = 5` を設定して全 7 本を回し**実行後も両方が保持される**ことを確認した。**⇒ E2E が `PUT /api/config` を呼ぶときは、書き換えた設定を必ず戻す。**
    12. **★指示書 §7.2 の DoD 文言では画面を触れない**——「`go run ./cmd/combomgr` で起動し、実機で 1 周する」と書かれているが、**タグ無しの `go run` は API しか起動しない**（`embed_web_stub.go` が `WebEmbedded = false` を返し、静的配信ハンドラもブラウザ自動起動も登録されない）。**画面を伴うサブでは `make run-server` ＋ `make run-web` の 2 プロセスか、`make build` した配布バイナリが要る。** ⇒ 実行できる手順を完了報告 §9.1 に書いた。**次に画面を伴うサブの指示書を書くとき、DoD 文言を是正されたい**（テンプレート側の問題であり本サブ固有ではない）。**あわせて `db path resolved` のログは標準出力ではなく `logs/combomgr.log`（JSON）に出る**——コンソールには起動バナーしか出ないため、DB の取り違えを目視で確認するにはログファイルを見る必要がある（2026-08-13 実測）。
    13. **★`config.toml` 焼き付きの再演**——`make e2e` の後は `config.toml` の `[database].path` が `web/e2e/.tmp/combomgr-e2e.db`、`[server].port` が `47390` になる（**本クラウド環境で実測**）。**既知事象であり機序も対処案も 4085 行目に記録済み**だが、**2026-08-08 に dev DB へのマイグレ確認を 3 回空振りさせた前科がそのまま残っている。** 本サブの spec も `PUT /api/config` を呼ぶため**既存 8 本に続く 9 本目**になった（新しい種類の問題ではないが、踏む機会を 1 つ増やした）。**★根治は対処案 (a)**——`PUT /api/config` の書き戻しから env 上書き中の項目を除外する。**`main.go` の L-04 フォールバック永続化は既に同じ保護を持っており（`COMBOMGR_PORT` 上書き中はポートを永続化しない）、`PUT /api/config` だけが非対称なのが原因である。** config ドメインへの変更のため本サブでは触っていない（§2.3・§9.4 停止条件 3）。**⇒ 実機確認の手順 0 として「`config.toml` を戻してから始める」を完了報告 §9.1 に置いた。**
    14. **★配布バイナリ経路は E2E が一度も通っていなかった**——E2E は Vite dev server 上で回るため、**`internal/api/static` の SPA フォールバックを通らない。** 本サブは新規ルートを 2 本足したので、`make build` した埋め込みバイナリで実測した（`/presets` と `/presets/1/edit` が直 URL で `200 text/html`／`/api/presets` が `200 application/json`／`/api/no-such-route` が `404`＝**API を SPA に飲ませていない**／書き込み・保護も成立）。**⇒ ルートを足すサブは、E2E が緑でも配布形態での直 URL 経路が未検証であることに注意。**
    11. **`Header.tsx` の `disabled` 分岐を削除した。** 「プリセット管理」が `NAV_LINKS` で最後の `disabled` リンクであり、有効化した結果 `span + cursor-not-allowed + tooltip` の分岐（PC nav / モバイル Sheet の 2 箇所）が**到達不能**になったため。**`NAV_LINKS` はモジュールスコープの const で注入できず、到達不能な分岐はテストで動かす手段が無い。** 再び未実装リンクが要るときは Git 履歴から戻せる。**指示書 §2.1 の表に無い変更であるため（D-348 により禁止列ではないと判断）、開発者の確認対象として上げる。**
### M21-03: レシピ入力への接続 ＋ 読取表示（`FR105` / `FR106`）（2026-08-13）

- **結果**: `pnpm test` **1135/131 全緑**（着手前 1094/130。**うち +5 はレビュー取り込みぶん**）／`go test ./...` 全 ok・FAIL 0／`make e2e` **exit 0**（実装完了時 73 passed ／ レビュー取り込み後 72 passed ＋ 1 flaky。**flaky は `POST /api/combos` が 500 を返した前準備の一過性で、本サブは `internal/` の diff 0 のため無関係**。retry で通過）／**消費マイグレ番号なし・消費 CHANGE 番号なし**（`CHANGE-111` は設計卓が起票・registry 登録済）。**物理入力の合流点は `web/src/features/gamepad/recipeInputResolution.ts` の 1 か所**（解決規則は 0 件。既存の `resolveDirectionalInput` / `resolveDirectionalRushInput` / `resolveSystemButtonStep` を呼ぶだけ）／**接続層は `VirtualController` の内側に置き 2 面が共有**（**セットプレイ入力面の変更は 0 行**）／**告知 3 点は `GAMEPAD_INPUT_NOTICE_POINTS` の 1 定数が正本**／**点灯の状態源は論理ボタン層**／**M21-02 の最小可視化 `GamepadStepPreview` は撤去**。**投げの向きは §9.2-7 の余地を使い、後方入力で `throw_back` を採った。**
- **報告**: 完了報告 [`M21-03-completion-report.md`](M21-03-completion-report.md) ／ レビュー [`m21-03-review.md`](m21-03-review.md)（**差し戻し事由 0 件・往復 1 回。指摘 13 件中 12 件採用・1 件不採用〔低-3〕。「高」の不採用は 0 件のためエスカレーションなし**）
- **★横断課題**:
    1. **★指示書 v1.2.0 ／ チェックリスト v1.2.0 が本ブランチに無い。** 設計卓は `ed18f36` でコミットしたが **push が拒否**されており、**本ブランチの `docs/instructions/M21-03-*.md` は v1.1.0 のまま**である。製造は v1.2.0 を開発者からの添付で受領して実装した（添付はコミットしていない）。**⇒ 本ブランチの指示書を読むと撤回済みの旧 §4.2-2「2 ボタン同時は OD 技（`_od`）」が見える**（**D-352** で差し替え済み）。**旧版のまま判定すると正しい実装が「未実装」と判定される**（**D-323** の同型）。**設計卓の v1.2.0 が main へ入るまでこの食い違いは残る。**
    2. **★製造が実装中に指示書内の両立不能を検出し、開発者経由で設計担当の裁定を得た**（**D-352**）。**旧 §4.2-2「2 ボタン同時は OD 技（`_od`）」は §4.1-2（解決規則を新設しない）および契約 F-3 と両立しない**——**OD の `move_code` は `<family>_od` であり、family を決める写像は「入力から技を選ぶ」新設規則になる**（既存の解決経路は方向＋ボタンの `token_key` しか引かず OD のキーを持たない）。**裁定＝同強度の P＋K は既存のシステム技へ、OD は物理から出さない**（`M21-06` の領分）。**★止めて上げたことで、動くが契約を壊す実装を回避できた。**
    3. **★指示書が予見していなかった問題を 1 件検出し、独自に設計した**——**コンボ編集画面では入力面が同時に複数マウントされる**（レシピ節 1 個 ＋ 紐づくセットプレイ行 N 個。`CollapsibleFieldset` は既定展開）。**面ごとに接続を置くと (a) rAF ループが面の数だけ増え (b) 1 回の物理入力が全部の面へステップを足す。** ⇒ **単一 provider（`App.tsx` に 1 個）＋ 受け手の調停**を入れた。**受け手は「最後に触った面」・選択中は常時表示**（2026-08-13 開発者判断）。**★`M21-04`（コントローラ完結入力）・`M21-05`（キーボード）はこの調停の上に乗ること**——確定・削除をパッドへ割り当てるとき、どの面へ効くかは受け手が決める。
    4. **★`web/src/App.tsx` を触った**（§2.1 の一覧に無いが §2.2 の禁止列にも当たらない＝**D-348**）。**供給元を 1 個だけ持てる場所が他に無い**ため。**入力面が 0 の間はポーリングを回さない**ので M21-01 §4.1-2 は保たれている。
    5. **★`ls migrations/` の disk 末尾は `000075`。次に払い出す番号は `000076`。** M21-02 完了報告の「末尾 `000073` / 次は `000074`」は同報告時点の値であり、以降 M20 レーンが 74・75 を消費した（M20-03 と一致）。**ボード §2.2 は実査で確認すること。**
    6. **★【要対応・環境】クラウド実行環境で `make e2e` を回すには 2 手が要る。** (a) **`cp config.toml.example config.toml`**——`isInitialized` は `config.toml` の存在有無で決まり、不在だと `App.tsx` が全ページを `/wizard` へリダイレクトするため **73 件すべてが落ちる**（`config.toml` は `.gitignore` 済みでクローンに含まれない）。(b) **`PW_EXECUTABLE_PATH=/opt/pw-browsers/chromium`**——`playwright install` は `cdn.playwright.dev` が 403（host not permitted）で失敗する（既存 followup `cloud-e2e-browser-mismatch`）。**★この 2 手を踏まないと「全件落ちる」から始まり、自分の変更が壊したように見える。** 恒久対策（Makefile / セットアップスクリプト / `remote-ops.md`）は **`scripts/` と `Makefile` を D-335 で触らない約束のため本サブでは実施していない。**
    7. **`scripts/check-md-emphasis.sh` の自己検査が `markdown-it-py` 未導入で不合格**（`check-artifact-integrity.sh` の違反 1 件）。**M21-02 横断課題 7 ／ M20-03 横断課題 5 の再演**であり、本サブは `scripts/` の diff 0 のため環境要因。
    8. **★E2E は「書かなかった」ではなく「書けなかった」**（`E-84`）。実機コントローラと user gesture を要するため Playwright から模擬できない（M21-02 で確認済み）。**告知の存在・点灯・2 面の一致はコンポーネントテストで固定した**（`useGamepadPolling` と `useGamepadProfiles` だけを差し替え、判定は実物を動かす）。
    9. **★開発者手番（実機確認）が残っている。** 受け手の切り替えの直感性 ／ 点灯の視認性 ／ 告知の置き場が邪魔でないか ／ 読取表示の情報量——**この 4 点は実機でしか判断できない**（完了報告 §8.1-5）。
### M21-04: コントローラ完結入力（前置きボタン方式・`DES-005` §6.5）（2026-08-14）

- **結果**: `pnpm test` **1197/137 全緑**（着手前 1157/135。**新設 2 ファイル・+40 件**。**うち +1 はレビュー取り込み／v1.2.0 の撤去で −5 / +1**）／`pnpm lint` exit 0／`go test ./...` 全 ok・FAIL 0（47 パッケージ）／`make e2e` **80 passed / 0 failed**／**消費マイグレ番号なし**（disk 末尾 `000075` を実査・ボード記載と一致）／**`internal/` ／ `migrations/` ／ `scripts/` ／ `docs/design/` の diff すべて 0**／**新規ブラウザストレージキーなし**（台帳 8 件 / 本番 7 件で着手前から不変）。**割当＝前置き `shortcut_prefix`（登録制）＋ 後続は既登録の攻撃ボタン（中P=修飾 / 強P=保存 / 強K=削除。★削除だけキック段の対角へ離した。★弱P は D-364 の撤去で意図的に空けたまま）**／**前置き中は判定へサンプルを渡さない形で後続ボタンを吸収**／**★「ステップの追加確定」は v1.2.0 で撤去（D-364）。`closePendingStep` は残し docblock を事実へ是正**／**登録対象 13 → 14（増分は前置き 1 件・必須ではない）**／**★`stepDetection.ts` は 1 行も変えていない**（M21-02 の判定不変）。
- **報告**: 完了報告 [`M21-04-completion-report.md`](M21-04-completion-report.md) ／ レビュー [`m21-04-review.md`](m21-04-review.md)（**差し戻し事由 0 件・往復 1 回。指摘 15 件中 13 件採用・2 件不採用〔低-2 / 低-3〕。「高」の不採用は 0 件のためエスカレーションなし**）
- **★横断課題**:
    1. **★「確定」操作は実運用ではほぼ空振りになる**（設計卓の判断事項）。判定窓が 90 ms である以上、入力してから前置き ＋ 弱P を押し終えるまでに窓は閉じている。**`DES-005` §6.5 が書かれた時点には自動確定が無かった**ためリストに載っている操作であり、**現在の as-built では既に自動で確定している**。要件（同じ結果を 2 経路で起こさない）は満たしているが、**操作としての実用性は低い**。**⇒ 実機確認の結果を見て `M21-05` 以降で「割り当てを外す」判断もありうる。**
    2. **★`DES-005` の件数記述が 2 か所動く**（`CHANGE-108` の反映材料）。**§6.2 の論理ボタン実個数 21 → 22**（M21-01 as-built の union メンバー数 25 → 26。**同節の「数え方の注記」も同じ手番で直すこと**）／**§6.3.2 の登録対象 13 → 14**。**★製造は設計書を編集していない**（`CLAUDE.md` §8）。
    3. **★`step_commit` / `step_delete` には物理バインディングを与えなかった。** M21-01 が「余りボタンへの機能割当は M21-04 の所管」として予約していた 2 件だが、**`D-358` で方式が「1 ボタン ＝ 1 操作」から前置き方式へ変わった**ため、割り当てる対象そのものが無くなった。**⇒ M21-01 の申し送りは消化済みだが「割り当てた」ではなく「不要になった」が正しい。**
    4. **★標準配置の既定プロファイルに前置きを入れなかった**（§9.2-6 の委任事項）。W3C 標準の index 9 は仕様上 Start だが、`defaultProfile.ts` は「推測で当てると誤った割当が黙って入る」としてマクロを既定に含めない方針であり、それに倣った。**未登録の機体で不意に前置き状態へ入るほうが害が大きい**と判断。**⇒ 異論があれば設計卓の判断で既定へ入れられる**（1 行）。
    5. **★破壊確認で「緑だが効いていないテスト」を 1 件検出した**（`SUPP-001` §5.5 (10) の実例）。(f2)「前置き中の後続ボタンをステップにしない」の初版 3 件は、**ガードを外しても緑のままだった**——抜けるときの同期（`seedNow`）が pending 窓を捨てるため二重に守られており、**当該ガード自体を主張できていなかった**。**⇒ 割当の無いボタンを前置き中に押すケースを追加して初めて赤くなった。** **「非破壊条件のテストは実際に破って確認する」が無ければ、守っているつもりのガードが無防備なまま残っていた。**
    6. **★テスト作成中に実欠陥を 1 件発見・是正した。** 「前置きから抜けたら**次の 1 サンプル**を種付け扱いにする」形だと、**タイムアウトで抜けた直後に押した最初のボタンが食われて入力が 1 つ落ちる**。⇒ 「抜けた**その場**で最後に観測済みのサンプルと同期する」形へ変更（`seedNow`）。**手で触ると「たまに 1 入力落ちる」形であり、再現条件に気づくのは難しい。**
    7. **★(b)「受け手が 1 面も無い」はテストとして書けなかった**（`E-84`）。入力面が 0 になると provider の `enabled` が false になりポーリングが止まるため、**公開 API から到達できない**。ガード自体は `dispatchAction` の `ownerId === null` で実装済みで、(a)「受け手でない面には効かない」が隣接を固定している。**E2E も実機コントローラと user gesture を要するため「書けなかった」**（M21-02 / M21-03 と同じ制約）。
    8. **`scripts/check-md-emphasis.sh` の自己検査が `markdown-it-py` 未導入で不合格**（`check-artifact-integrity.sh` の違反 1 件）。**M21-03 横断課題 7 / M21-02 / M20-03 の再演**であり、本サブは `scripts/` の diff 0 のため環境要因。**2 件以上になったら別の原因。**
    9. **★開発者の実機確認は 2026-08-14 に完了した（問題の報告なし）。** ⇒ **指示書 §9.4 の停止条件はどれも発火せず。** とくに **§3.3-6「前置きに使うボタンがブラウザから観測できるか」が解消した**——**観測できなければ前置きの登録が完了せずショートカットが 1 つも動かない**ため、問題が無かったこと自体が観測できた証拠である。**項目 7′（押しっぱなしの感触）・項目 8（削除を強K に置いた判断）にも変更要望なし** ⇒ **委任事項の as-built をそのまま `CHANGE-108` へ反映してよい。** ★**機種ごとの詳細（どの物理ボタンを充てたか）は受領していない**が、`DES-005` §6.3 が「対応機種一覧を作らない」と定めているため設計書へ書く必要は無い（完了報告 §7）。
    13. **★【v1.2.0・D-364】「ステップの追加確定」を撤去した。** **私が「実運用ではほぼ空振り」として設計卓へ判断を仰いだ項目に、実機確認が答えを出した**——**10 回とも空振り・押しっぱなしでも変わらず・開発者所見「何をやる機能かもわかりにくい」**。**★撤去の理由は並び替え（followup 送り）とは違う**——**機能が要らないのではなく、判定窓が閉じた時点の自動確定に既に置き換わっている**。⇒ **`DES-005` §6.5 へは「落とした」ではなく「自動確定に置き換わった」と書くこと。** **★教訓＝「同じ結果を 2 経路で起こさない」という要件は満たしていたが、満たされていなかったのは「その操作に意味があるか」であり、設計卓も製造もそれを問うていなかった**（**M-59**）。**机上で満たせる要件と、実機でしか判定できない要件がある。**
    14. **★指示書 v1.2.0 / チェックリスト v1.2.0 が本ブランチに入っていない**（**M21-03 横断課題 1 の再演。本サブで 2 度目**）。開発者から手渡しで受領して実装したが、**開発者の指示によりコミットしていない**（`docs/instructions/` の diff 0）。⇒ **本ブランチの指示書は v1.1.0 のまま**であり、**旧版で判定すると撤去済みの「確定」が「未実装」と判定される**（`D-323` の同型）。**設計卓の v1.2.0 が main へ入るまで食い違いが残る。**
    11. **★レビューが「緑だが効いていない走査」を検出した**（`SUPP-001` §5.5 (11) の実例）。**§4.6 否定形確認④ の初回走査は母数を識別子だけに取ったため、撤回済みの前提を『文章で』述べている記述 4 件を見逃していた**（`types.ts` ／ `useGamepadPolling.ts` ／ `stepDetection.ts` ／ `profile.test.ts`）。**⇒ 2 軸（識別子 ／ 前提を述べている散文）で再実施し、走査コマンドを完了報告 §6.1 に残した。** **★教訓: 否定形確認は識別子だけを走査すると「撤回された前提を述べた散文」が母数から丸ごと落ちる。** あわせて **走査⑤（個数を主張している箇所）を新設**——`controllerTypes.ts` の「union の実体は 25」が失効しており、**`CHANGE-108` の §6.2 反映材料そのものが古いまま残っていた**。
    12. **★ブラウザストレージ台帳の扱いは設計卓の判断事項**（レビュー 低-7）。**新規キーは無く機械検査も緑**だが、**「登録対象が 13 → 14 になった」事実は台帳の用途欄に現れない**（`web/CLAUDE.md` §1 は保存する情報の内容を書く運用であるため）。**製造の判断は「同一キー内の非破壊的追加であり追記対象外」**だが、**addendum を出すかは設計卓で決めていただきたい。**
    10. **`M21-05`（キーボード・直列）への入力材料**——**割当の登録の形**＝既存キャリブレーション導線の任意区間へ 1 件足す。**受け手の調停への乗り方**＝`setActionHandler` を `setStepHandler` と同じ形で使う。**★別の登録の仕組み・別の調停を作らせないこと。** `shortcut.ts` の `SHORTCUT_ASSIGNMENTS` は入力方式に依存しないため、キーボードからも同じ表を引ける見込み。

### M21-05 追補: 実機確認で見つかったスクロール抑止の不具合 ＋ Space の登録解禁（2026-08-14）

- **結果**: `pnpm lint` exit 0 ／ `pnpm test` **1320/146 全緑**（追補前 1306）／`go test ./...` FAIL 0 ／`make e2e` **91 passed / 0 failed**（追補で 3 件増）／**消費マイグレ 0 本**。**契約（`internal/` `migrations/` `scripts/` `docs/design/` `docs/change-notes/`）は引き続き diff 0。** **★`CHANGE` 通知書は不要**——`CHANGE-110` §1.3 が「除外するキーの具体的な集合」を CHANGE 対象外と定め、指示書 §9.2-2 が製造へ委ねているため
- **報告**: 完了報告 [`M21-05-completion-report.md`](M21-05-completion-report.md) §8.1（実機確認で見つかった不具合）・§3.1（Space の解禁）
- **★横断課題**:
    1. **★`preventDefault()` の位置が early-return より後ろにあり、押し始めの 1 回しか既定動作を抑止していなかった。** ⇒ **矢印キーを方向に割り当てると、押しっぱなしのリピートが素通りしてブラウザがスクロールした。** 方向入力は押しっぱなしが普通の使い方であるため実質ほぼ毎回起きる。**是正は「自分のキーか判定 → 即 preventDefault → その後にリピート／重複判定」への並べ替え。** キー名を列挙しないため、矢印・Space・PageUp/Down・Home/End がまとめて塞がる
    2. **★★テストが緑のまま通した理由が 4 つ重なっていた（教訓）。** **(a) `defaultPrevented` を一度も見ていなかった**——「押下集合が正しく増減するか」しか見ておらず、「既定動作を止めているか」は誰も見ていなかった。**(b) テスト用イベントに `cancelable: true` が無いと `preventDefault()` を呼んでも `defaultPrevented` は false のまま**——付け忘れるとテストが常に緑になる。**(c) ★E2E の「押しっぱなし」が押しっぱなしになっていなかった**——`page.keyboard.down()` を 1 回呼んで待っても **Playwright は自動でリピートを送らない**ため keydown は 1 回しか飛ばず、**初版の E2E は不具合を復元しても緑のままだった**（`down()` を繰り返し呼ぶと 2 回目以降に `repeat: true` が立つ）。**(d) 起点が `scrollY === 0` では ↑ の検証が空振りする**（先頭では上へ動けない）。**⇒ 「破壊確認で赤くなること」を E2E でも必ず確かめること。単体だけで確かめると (c) を見逃す**
    3. **★対照実験を置いた。** 「割り当てていなければ矢印キーは従来どおりスクロールする」を**同じキー・同じ画面**で確かめる E2E を追加。**これが無いと「実は全キーの既定動作を殺しているだけ」でも抑止テストは緑になる**——抑止が**利用者の割当に紐づいている**ことまで主張する必要がある
    4. **★登録ダイアログにも同型の不具合があった（開発者の報告には無く、調査中に自力で発見）。** リピートガードが無く、押しっぱなしで**身に覚えのない二重割当の確認が出る**。**★当初の見立て「次々と別の対象へ割り当たる」は実測で外れた**——2 件目で衝突検出が次の記録を止めるため暴走はそこで止まり、**利用者が見るのは「勝手に出る確認ダイアログ」だった**。**この差はテストの強さに直結した**——「暴走しないこと」だけを主張したテストはガードを外しても緑で、**「衝突が出ないこと」まで主張して初めて固定できた**
    5. **`Space` の登録を解禁した**（開発者要求）。**代償＝Space を登録した利用者は、入力面が出ている間 Space でフォーカス中のボタンを実行できなくなる**（テキスト欄では従来どおり空白が入る／**未登録なら既存挙動は不変**）
    6. **★開発者の実機確認が完了した**（2026-08-14・是正後）。**方向キーの押しっぱなしでページが動かない ／ Space を登録して同様に動かず入力できる ／ メモ欄では従来どおり空白と矢印が使える ／ 登録ダイアログの押しっぱなしで確認が出ない**——**すべて通った**。既報の 4 項目（未登録の状態表示・除外キーの理由つき拒否・キーボードのみでの入力と保存・メモ欄での非発火）とあわせ、**指示書 §7.5-8 はこれで閉じた**
    7. **★開発者裁定 2 件**（2026-08-14）。**(a) Space の代償を許容する**——「入力面が出ている間 Space でボタンを実行できなくなる」ことを製造から明示的に提示し、「良い」との判断を得た。**⇒ 見落とされた副作用ではない。** **(b) `Enter` は解禁しない**——「Space と同じ理屈で解禁できる」と提示したうえで「解禁は不要」との判断。**★これは「判断した結果の現状維持」であって、やり残しではない。** **次の担当は `ACTIVATION_KEYS` から `Enter` を外さないこと**（外すのは裁定を覆す変更である）
    8. **★製造側の説明の誤りを 1 件記録する。** 上記 4（登録ダイアログのリピート）について、開発者へは当初「押しっぱなしで次々と別の対象へ割り当たる」と説明したが**実測で外れていた**。**開発者から「イメージがついていない」と指摘を受けて実物を確認し、訂正した**（実際は「勝手に出る確認ダイアログ」だけ）。**★症状の説明は推論ではなく実測で書くこと**——**本サブで 2 度目の同型**である（否定形確認の走査 false negative も「回したつもり」の推論だった）

### M20-05: `recipe_cache` 再計算の配線（eager）＋ 既定プリセットへの追随（2026-08-14）

- **結果**: `go test ./...` **全緑（47 パッケージ・FAIL 0）**／`pnpm test` **1156/135 全緑**／`make e2e` **84 passed / 0 failed（フルスイート完走）**／**消費マイグレ 0 本**（disk 末尾 `000075` のまま。ボード §2.2 の「次 `000076`」と一致）。**再計算の実測＝53 エンティティ（有効 combos 39 ＋ 有効 setups 14）・212 move step で 5.5〜6.5 ms**（`D-303` の前提から桁で外れず、停止条件 1 は発動せず）。**`P-34` は実測 27 件（見込みどおり）**。**レビューは差し戻し事由 0 件・往復 0 回**（指摘 11 件のうち**「高」2 件を含む 10 件を採用**、低 1 件は記録のみで不採用。**「高」の不採用は 0 件**）
- **報告**: 完了報告 [`M20-05-completion-report.md`](M20-05-completion-report.md) ／ レビュー [`m20-05-review.md`](m20-05-review.md)（**取り込み結果は同報告書末尾の「取り込み結果（自動トリアージ）」節**）
- **★横断課題**:
    1. **★`SUPP-001` §7.2 の呼出元表に `config` 起点の行が無い。** as-built のプリセット側呼出元は 3 経路だが内訳が違う——**「作成」と「コピー」は同一経路**（`POST /api/presets` = `Create()` が組み込みをコピーする形で、独立した duplicate エンドポイントは無い）であり、代わりに**「既定プリセットの切替」（`PUT /api/config`）が呼出元に加わる**（§4.2-3）。**⇒ 指示書 §4.1-4 が数える「4 経路」は as-built では 3 経路である。** 是正は設計卓の手番
    2. **★`RecomputePresetCache` は 4 兄弟のうち唯一 `*sql.Tx` を取らず、さらに内部の読み（エイリアス解決）が渡された tx を見ない。** ⇒ 書き込み tx の内側で呼ぶと**コミット前のエイリアスが見えて古い表記を書き込む**。エラーにならず全テストが緑のまま通る。**加えて `sql.DB` のプールが無制限・`busy_timeout` 5 秒のため、内側で呼ぶと `SQLITE_BUSY` にもなる**（陽性対照で実測）。**`SUPP-001` §7.1 にこの性質が書かれておらず、誰かが必ず踏む**。設計卓が §7.1 の是正へ含める
    3. **★既定プリセットの固定値は 3 か所だった**（`D-313` の記録「2 か所」より 1 多い）——`model/recipe.go` ／ `service/combo` ／ `service/setup`。**3 つとも撤去して注入 1 か所へ寄せた**（`D-360` ＝案 B）。**`internal/config/config.go` の `PresetID: 1` は設定そのものの既定値であり残骸ではない**
    4. **★E2E spec がグローバル資源（プリセット総数）を奪い合う。** `playwright.config.ts` は `fullyParallel: false` だが**ファイル単位では並列に走る**一方、E2E スタックは**バックエンド 1 本・DB 1 個の共有資源**である。プリセットを作る spec を別ファイルへ置くと `m20-04` の「上限 8 件」テストが落ちる（**実測**。当該 spec 単独では 4/4 緑）。**本サブは同一ファイルへ寄せて回避した**が、**今後グローバル資源を触る spec を足すたびに同じ罠がある**。恒久策は全 E2E の実行方針に関わるため設計卓・改善レーンの判断が要る＝followup `e2e-shared-global-resource-parallel`
    5. **★`P-34` の 27 行すべてが `original_move_code`（派生元）も空だった。** これが除外した 272 件（`rush_variant`）との判別条件である——**除外側は派生元を持つため段階1 解決で到達できるが、27 件はコマンドも派生元も持たず現状どの経路からも解決できない**。値決めに直接効く一次情報。**うち 4 件（guile `sonic_break`・manon `grand_fouette_{light,medium,heavy}`）は同族に command を持つ兄弟が実在するため入力漏れ側**（`D-312` と同型。値決めではなく CSV を埋めるのが筋）。**`rashid` の `buffed_*` 5 件は移動系 9 code と同一入力になる衝突懸念に該当**（`D-337` の指摘どおり）
    6. **followup `preset-config-preset-id-existence` は本サブで解消した**（更新時 422 ＋ 起動時フォールバック）。**config サービスへは関数注入で渡し、DB・preset・notation への直接依存を増やしていない**（`M20-04` が止めた形を、依存の向きを増やさずに引き取った）
    7. **★`SUPP-001` §7.5.4 から作成・エイリアス更新の 2 経路だけが外れる。逸脱ではなく明示的な例外である**（`D-360`）。**削除経路は §7.5.4 の流儀どおり同一 tx 内**。同節への注記は設計卓の手番
    8. **★挙動差 1 件**——`UpdateRecipeCacheTx` は `updated_at` を bump しないため、**エイリアス編集で全コンボの `updated_at` が動かなくなった**（従来の非 tx 版は bump していた）。望ましい方向だが挙動が変わった事実として記録する
    9. **`scripts/check-md-emphasis.sh` の `BASELINE_BROKEN` が 373 に対し実測 372**（1 行減少）。**`scripts/` は `D-335` により製造が触らないため据え置いた**（`M21-03` 横断課題 7・`M20-03` 横断課題 5 等の再演）
    10. **クラウド実行環境に `markdown-it-py` が入っていない**（`M21-03` 横断課題 7 の再演）。**`check-artifact-integrity.sh` が初回赤になる**が、**同スクリプトは依存欠落時に緑を返さない設計になっており正しく振る舞っている**。`pip install markdown-it-py` の後は全緑
    11. **★`make run-web` は起動していない。** 本サブはフロントを実質変えておらず（コメント 1 か所とテストのみ）、画面経由の 1 周は `make e2e`（84 件・ブラウザ実行）が同じ面をカバーしているため。**画面を目視した 1 周ではない**ことを明記する
    12. **★否定形確認の走査が 1 件を取りこぼしていた**（レビュー指摘 高-1 で是正）。**原因は「`未実装` を含む行」を ASCII の `recipe|preset|cache` で絞ったこと**——**本リポジトリのコメントは日本語であり「プリセット」は `preset` に一致しない**。⇒ `web/src/features/combo/utils.ts:68` を落とし、件数を実態より少なく報告していた。**★教訓: 否定形確認のキーワードは、コメントが書かれている言語で書くこと。** 是正後の真の件数は 3 件（うち 3 件とも入力面・スコープ外のため是正せず記録）
    13. **★`web/src/features/combo/utils.ts:68` の失効記述は本サブでは直せない。** `formatRecipeLine` の呼出元は `RecipeBuilder.tsx`（レシピ入力面）と `SetupInputRow.tsx`（セットプレイ入力面）だけで、**§2.2-1 の diff 0 要求の範囲にある**。**★`M21-04` 完了後の手番として設計卓へ**。実害＝既定プリセットを切り替えた利用者に**編集中プレビュー（公式日本語固定）と保存後表示が食い違う**（本サブが作った差ではなく、追随を入れたことで顕在化した既存の近似の限界）
    14. **★E2E のグローバル資源競合は「作る側」だけでなく「消す側」も同じ罠だった**（レビュー指摘 中-2）。`deleteCustomPresets` の全削除を `beforeEach` で撃つと、上限テストがカスタムを保持している最中に数え損ねさせる。**本サブは該当 spec から全削除を除去して閉じた**が、**規約として残っているわけではない**＝followup `e2e-shared-global-resource-parallel`
    15. **★注入漏れを検出する検査が無い**（レビュー指摘 中-3）。本サブで「nil を渡すと機能が黙って無効になる」注入点が **8 か所**に増えた。**将来サービスを 1 本足して `defaultPresetID` を渡し忘れると、レシピ行が空になるだけで誰も落ちない**＝followup `di-injection-missing-detection`
    16. **★`RecomputeComboCache` は tx を取りながら preset / alias の読みが tx を見ない**（レビュー指摘 中-4）。**§4.4-4 が禁じた形そのものだが本サブが作った形ではない**（M1-04 以来）。**今日は害が無い**（コンボ書き込み tx は `presets` / `preset_aliases` を書かない）。**`SUPP-001` §7.1 の是正と同じ束で設計卓へ**＝followup `notation-recompute-combo-cache-tx-read-asymmetry`
    17. **★`followup-backlog.md` の `recipe-cache-stale-preset-keys` が撤去済みの `model.DefaultPresetID = "1"` を根拠にしたまま残っていた**（レビュー指摘 高-2）。**根拠を現在の機構へ書き換え、担当を `M20-05` → `未割付` へ修正した。** **★生きた台帳の 1 行だけが旧世界のまま残る形**であり、テストでも lint でも検出できない
    18. **★開発者の実機確認が完了した**（2026-08-14・実装後）。**(a) 起動時 `WARN` は出ず**（＝`config.toml` が実在プリセットを指している正常状態。同 `WARN` は不在のときだけ出る）**(b) 設定保存は成功**（新規プリセット作成で確認。`PUT /api/config` 自体は製造が実機で 200／422 の両方を実測済み）**(c) 既定プリセット切替の体感影響なし**（現在のコンボ数では）。**⇒ 指示書 §7.2 のうち製造が未実施だった「画面での目視 1 周」は開発者側で確認され、未達項目は残っていない**
    19. **★再計算のスケールは未測定である**（開発者の依頼で後日課題化＝followup `recipe-cache-recompute-scale-unmeasured`）。**再計算は eager・同期で `PUT /api/config` と `PUT /api/presets` の応答をブロックする。** 実測 **53 エンティティ・212 move step で 5.5〜6.5 ms**、開発者機でも体感影響なし。**ただし大量登録後は未知**で、計算量は**エンティティ数 × 1 プリセットの線形**。加えて `configsvc.Update` は `s.mu` 保持中に回す。**★`D-292` が置いた「実件数の実測で閾値を超えたら lazy を再検討する」条件は生きている**——**桁が変わったら再測定し、lazy 化・非同期化（`SUPP-001` §7 の改訂）を設計卓が判断する。製造の独断では変えられない**（§9.4 停止条件 1）
    20. **指示書・チェックリスト v1.2.0 を開発者から受け取りディスクへ反映したが、指示によりコミットしていない。** **Phase B のレビューはチェックリストをディスクから読むため、v1.1.0 のままだと `punishfinder` の diff を理由に裁定どおりの実装が差し戻される**（チェックリスト v1.2.0 自身が `D-323` と同型として警告している事象）

### M21-05: キーボード入力（既定を持たない全キー登録制）（2026-08-14）

- **結果**: `pnpm lint` **exit 0**／`pnpm test` **1297/146 全緑**（着手前 1197/137）／`go test ./...` **FAIL 0**（`internal/` 無改造）／`make e2e` **88 passed / 0 failed（フルスイート完走・新規 spec 4 件を含む）**／**消費マイグレ 0 本**（disk 末尾 `000075` のまま）。**`bash scripts/check-browser-storage-keys.sh` 緑**（台帳 #9 `keyboard-bindings-v1` を新設）。**主要な確定事項＝判定・受け手の調停・操作の配送は 1 組のまま、供給元だけを 2 つにした**（`mergeNormalized` で 1 本の押下集合へ合流）。**`stepDetection.ts`（判定の本体）は 1 行も変えていない。** **登録対象は 16 件**（必須 10 ＋ 任意 6。Gamepad の 14 件との差 +2 は「前置き 1 件を持たない代わりに操作 3 件を直接持つ」ため）。**停止時記録 0 件**
- **報告**: 完了報告 [`M21-05-completion-report.md`](M21-05-completion-report.md) ／ レビュー [`m21-05-review.md`](m21-05-review.md)（**取り込み結果は同報告書末尾の「取り込み結果（自動トリアージ）」節**）
- **★横断課題**:
    1. **★`scripts/check-browser-storage-keys.sh` に既存の不具合がある。** 実行のたびに `syntax error near unexpected token '('` 等が **stderr へ 3 行**出る。原因は同スクリプト 113〜114 行の `DIRECT_ALLOW` 配列で、**二重引用符の中にバックティックが入っており bash がコマンド置換として実行してしまう**ため。**判定結果・exit code は正しい（「違反なし」/ 0）ため実害は無いが、ノイズが常に出る。** **★`scripts/` は `D-335` により製造が触らないため据え置いた**（`M20-05` 横断課題 9・`M21-03` 横断課題 7 と同型の「触れない検査スクリプトの不具合」）
    2. **★`GamepadInputProvider` の名前が実態と合わなくなった。** 供給元が 2 つになったのに "Gamepad" を名乗っている。**改名は `useGamepadInputContext` / `useGamepadRecipeInput` / `GamepadInputContextValue` まで波及し、`M21-03` / `M21-04` の as-built を広く触る機械的 diff になる**ため製造判断では見送り、docblock を事実へ是正するに留めた。**`M21-06` が同じ層に乗るため、改名するならその着手前が最も安い**＝設計卓の手番
    3. **★`DES-005` §6.4.3 項目 4 の「供給元はアプリ全体で 1 個」は as-built と矛盾したままである。** コード側の docblock は是正したが設計書本体は製造の対象外。**`CHANGE-110` §2-f の反映で解消される見込み**
    4. **★`web/CLAUDE.md` #2 `virtual-controller-layout-v1` は「未実装」のまま残った。** `CHANGE-106` §2.2-g の「レイアウト種別の保持は `M21-04` / `M21-05` が実装する際に使う」という見込みは**失効した**——**どちらも種別選択を実装していない**。`M21-05` はレイアウトを選ばせる形を採らず全キー登録制を採ったためである（**D-370**）。台帳の脚注へ明記済み。**`CHANGE-110` 反映時に設計卓で確認されたい**
    5. **★破壊確認で「緑のままのガード」が 2 つ見つかった**（`SUPP-001` §5.5 (10) の想定どおりの形）。**(f) キーリピートは供給層のガードを両方外しても統合テストが緑**——**判定層が押下集合の差分で立ち上がりを採るため、同じ集合を何度 push しても新しいステップは生まれない**。**(e) 操作キーの分離も 1 段目を外しただけでは緑**（保存の時点で Record が分かれているため）。**⇒ 供給層の契約を固定する `useKeyboardInput.test.ts` を追加して閉じた。** **★教訓: 「別の機構が代わりに守っている」場合、統合テストだけでは当該ガードが『外しても誰も気づかない』状態になる。ガードと同じ層に契約テストを置くこと**
    6. **★`event.repeat` ガードは押下集合の重複ガードと完全に冗長である**（同じキーには後者が必ず先に効く）。要件（`§4.5-3`）を直接表現しているのは前者であり、リピート連打時の早期脱出にもなるため残したが、**簡素化の余地がある**＝改善レーン
    7. **★E2E の `ol > li` は M21-05 でステップ一覧と読取表示の両方に当たるようになった。** 読取表示（`GamepadRecipeReadout`）も `ol > li` を描画するが、**M21-04 まではパッド接続時にしか出なかったため既存 spec では露見しなかった**。**⇒ `RecipeBuilder` の `<ol>` へ `data-testid="recipe-step-list"` を追加した**（既存 test-id は変更していない＝`DES-005` §6.8）。**既存 spec（`m15-03` 等）は素の `ol > li` のままだが、キーボード未登録では読取表示が出ないため緑のまま。今後キーボードを登録する spec を足すと同じ罠がある**
    8. **★否定形確認の走査コマンドがロケール依存で false negative を返した**（レビュー指摘 高-1 で検出）。**`LC_CTYPE=POSIX` の環境では `grep -E` の否定文字クラス `[^。]` が**バイト単位**で解釈され、`を`（`E3 82 92`）が `。`（`E3 80 82`）の構成バイトと衝突して一致しない。** ⇒ 走査 [3]（「供給元は 1 個」）が 0 件を返し、**`web/src/App.tsx:35` の失効記述を見逃していた**（provider をマウントしている当の場所であり、次に入力層へ来る `M21-06` が最初に読む行）。**`LC_ALL=C.UTF-8` を付けて再走査し是正済み。** **★教訓＝日本語の散文を否定文字クラスで走査するときは必ずロケールを固定する。軸 (b) は本プロジェクトで常用されるため、本件限りの回避ではなく運用の型として指示書テンプレートへ持ち込む価値がある。** **★「緑だが効いていない走査」の実例がまた出た**（`M21-04` 横断課題 11・`M20-05` 横断課題 12 に続き 3 度目。**毎回スコープの取り方が違う**——今回は正規表現でもキーワードでもなく**実行環境のロケール**だった）
    9. **★レビューが指摘 14 件（高 4 / 中 4 / 低 6）を出し、12 件を採用した。** **差し戻し事由 0 件・往復 0 回・「高」の不採用 0 件。** **★とくに `mergeNormalized` の方向 `source` の食い違い（中-1）は、破壊確認まで行って「`value` 側は実は差が出ない（`readBinding` の性質上、押されていない cardinal の値は必ず押されている値以下）」ことを確かめたうえで、**差が出る唯一の条件（上下同時押し・斜めではない・axis と button の混在）**を突くテストを足して閉じた。** 不採用 2 件は 低-4（修正の副作用のほうが大きい）・低-6（設計卓の手番）
    10. **★実行環境の制約を 2 件記録する。** **(a) `cdn.playwright.dev` がネットワークポリシーで遮断されており、`@playwright/test` 1.60.0 が要求する chromium v1223 を取得できない。** プリインストール済みの **chromium-1194** を `PW_EXECUTABLE_PATH` で指して完走させた（`Makefile` の e2e ターゲットが同変数に対応済み）。**(b) `make e2e` を `go test ./...` と並走させると大量に落ちる**——**4 コア環境で 13.7 分かかり 36 件が時間切れになった。単独実行では 2.3 分・0 件**。**⇒ E2E は単独で回すこと**（同じ結果を「実装の不具合」と読み違えかけた）
### M20-06: 命名規則の正典化 ＋ `P-34` 13 件のエイリアス投入（2026-08-14）

- **結果**: `go test ./...` **FAIL 0**／`pnpm test` **1197/137 全緑**／`pnpm lint` **exit 0**／`make e2e` **83 passed / 0 failed（フルスイート完走）**／**消費マイグレ 2 本**（`000076` / `000077`。着手時の disk 末尾実査 `000075` ⇒ 次は `000078`）。**投入は 13 `move_code` × 2 プリセット ＝ 26 行**（`D-373` ＝案 A）。**`alias_text_en` 非 NULL は 76 → 102 行**。**`official_ja_move` は無改変**。**`(ラッシュ)` は 272/272 件が接尾辞を持ち揺れ 0 件**（`D-305` は不変）。**レビューは差し戻し事由 0 件・往復 0 回**（指摘 7 件のうち**「高」1 件を含む 5 件を採用**、低 2 件は記録のみで不採用。**「高」の不採用は 0 件**）
- **報告**: 完了報告 [`M20-06-completion-report.md`](M20-06-completion-report.md) ／ レビュー [`m20-06-review.md`](m20-06-review.md)（**取り込み結果は同報告書末尾の「取り込み結果（自動トリアージ）」節**）
- **★横断課題**:
    1. **★クラウド実行環境では `make e2e` の前にアプリを 1 度起動して `config.toml` を作る必要がある。** 同ファイルは `.gitignore` 対象でクリーンな clone に存在せず、**初回 E2E は「初期設定ウィザードが出て先へ進めない」形で 34 件失敗する**（アプリが実行途中で生成するため、生成後に走った後半のファイルだけ通る）。**★本サブの変更とは無関係の環境要因であり、次の担当も必ず踏む**。恒久策は E2E ハーネス側（`playwright.config.ts` の webServer 起動前に config を用意する等）だが、全 E2E の実行方針に関わるため改善レーンの判断が要る
    2. **★`playwright install` はネットワークポリシーで 403 になる**（`cdn.playwright.dev` が許可されていない）。**プリインストール済み Chromium を `PW_EXECUTABLE_PATH=/opt/pw-browsers/chromium` で渡す**。`Makefile` の `e2e` は既に同変数へ対応済みであり、**クラウド実行時は必ず付ける**
    3. **★背景コマンドの終了コードは信用できない。** `cd web && pnpm test` を背景実行したところ、実体は `vitest: not found`（`web/node_modules` 未インストール）で失敗しているのに **wrapper が「exit code 0」を報告した**。**一度「フロントは緑」と誤って報告している**。⇒ **終了コードではなくコマンド自身の出力（テスト件数）で判定すること**。`pnpm install --frozen-lockfile` 後に走らせ直して 1197/137 全緑
    4. **★`DES-004` §5 ／ `DES-003` §3.9 の `alias_text_en` 充足範囲の記述が失効した**（「値が入っているのは移動系 2 code のみ・76 行」）。**as-built は 102 行・対象は移動系 2 code ＋ 層 C-3 の 13 code**。`CHANGE-103` の (d) が「増える場合のみ改訂する」としており、増えた。**反映は設計卓の手番**
    5. **★適用済みマイグレ `000074` / `000075` のヘッダにも同じ失効記述がある**（76 行 ／ 移動系 2 code ／「`P-34` の 27 件が将来投入されると」）。**適用済みマイグレは改変しない**（M20-03 §2.2）ため据え置いた。**⇒ マイグレのヘッダに実測値を書くと必ず失効するが、直せない**。次に件数を書く担当への申し送り
    6. **★生成 SQL ヘッダの失効記述を是正した**（`D-361`）。「移動系 9 code は `characters` を CROSS JOIN する」は **M20-02 レビュー H-2 がキャラの明示列挙へ是正した時点で失効**しており、**`000072` 本体と矛盾したまま以後のすべての波へ複製される状態**だった。**旧文面は `FormatPreM2003` でのみ再現する**（適用済み 2 本との byte 一致は golden が主張しており、崩すと「赤いのが普通」になる）
    7. **★`is_derived=true` の行は `command` を補記しても `move_commands` に載らない**（`moveindex` が `SkipDerived` で最優先 skip する）。**⇒ `P-34` の (b) 13 件の CSV 補記は、表示にも逆引きにも効かない**。効果は「入力情報が CSV に記録される」ことに留まる。**起票先を決める際の材料**（`§4.6` 調査の副産物）
    8. **★`alias_text_en` は入れても今日は表示されない**（`§4.9`）。**表示ロケール分岐も、逆引きが同列を引く経路も実装 0 件**であり、**26 行を入れても画面は 1 文字も変わらない**。**本サブが作った状態ではなく `M20-02` から続く状態**（既存 76 行も同じ）。**⇒ 「投入した」と「表示に効いている」を書き分けた**。実装は `M20-07` 以降
    9. **★`rush_variant` の `original_move_code` に dangling 参照が 4 件ある**（`_1hits` とすべきところが `_1`。ingrid 2 / lily 1 / mai 1）。**`D-305` の「268/272」の正体はこれであり、命名の揺れではない**——揺れは 272/272 で 0 件である。**加えて lily `rush_desert_storm_1hits` の `name_ja` が規則から外れている**（`デザートストーム(ラッシュ)`。規則どおりなら `デザートストーム(単発)(ラッシュ)`）。**いずれも `D-305` により補正しておらず、設計卓の判断待ち**
    10. **★破壊確認が「空振りするテスト」を検出した。** `Test_P34_CustomPresetWinsOnDisplay` は当初、ステップに `move_code` を持たせておらず、**`move_code` を鍵にした固定表を置かれても赤くならなかった**。実データのステップは `move_code` を持つため、テストを実態へ揃えて再確認した。**⇒ 破壊確認が無ければ緑のまま通していた**
    11. **★「別の機構が代わりに守っている」を先に疑った例**（`SUPP-001` §5.5 (10)）。層 C-3 の衝突テストを「同一キャラで同じ `name_ja` を持つ 2 件」で書いたら、**`csv.go` の `validate` が先に fail させて生成器まで到達しなかった**。⇒ 層 C-3 固有の危険は「`name_ja` が同キャラの別技の**表記**と一致する」形（`name_ja` の重複ではないので validate を素通りする）と特定し、そちらを固定した
    12. **★否定形確認の走査は行単位 grep では取りこぼす**（レビュー指摘 高-1 で発覚）。`write_repository_test.go` は `alias_text_en` が 130 行目、`micro` / `2 code` が 131 行目にあり、**2 段 grep のどちらの条件も同時に満たさなかった**。さらに失効値「38 行」は**語ではなく数値**でどのパターンにも入っていなかった。**⇒ 走査は (1) 行を跨ぐ文脈（`-A1 -B1`）またはファイル単位（`grep -rl`）で回し、(2) 数値で書かれた実測値を数値のパターンでも探すこと。** `M20-05` 横断課題 12「キーワードはコメントが書かれている言語で書くこと」と対をなす教訓であり、**同じ節の走査が 2 サブ続けて取りこぼしている**
    13. **★コメントに実測件数を書くと必ず失効する。** 是正では**エラー文言から件数そのものを削った**——当該アサーションは `enCount == 0` しか主張しておらず、件数を書く必要が無かった。**件数の正本はサブ別の契約テストに 1 か所だけ置く**（`migrate_m2006_test.go`）。**適用済みマイグレ `000070` / `000074` / `000075` のヘッダにも同種の件数記述があるが、改変できないため失効したまま残る**（横断課題 5 と同根）
    14. **指示書・チェックリスト v1.2.0 は開発者から手渡しで受領し、指示によりコミットしていない**（`docs/instructions/` の diff は 0）。**Phase B のレビュアーには手渡し版のパスを明示して渡した**——ディスク上の版は v1.0.0 のままであり、そのまま読ませると `D-373` の裁定どおりの実装（26 行）が「13 件でない」と差し戻される（`M20-05` 横断課題 20 と同型）

### M21-06: コマンド技入力モード（必殺技の方向連続入力）（2026-08-14）

- **結果**: `pnpm test` 148 files / 1364 tests 全緑 ／ `pnpm lint` exit 0 ／ `go test ./...` FAIL 0 ／ `make e2e` 96 passed（flaky 2 は既存 spec で retry 成功） ／ **消費マイグレ 0 本**（disk 末尾 `000077`）。**★`DES-005` §6.6 は 0 件になり、M21 レーンは全 6 サブ完了。** 操作の種別は 3 → 4 値（`command_mode`）、キーボードの登録対象は 16 → 17 件、**Gamepad は 14 件のまま**。**★停止条件 3 が発火し `D-379` で裁定・解除**（`internal/service/inputresolve/` は契約のどの条項でも凍結されていない＝**M-65**）。コミットは 5 本で、**改名（`8011a1e`）とバックエンド（`b473abd`）を単独で分離**した
- **報告**: 完了報告 `docs/progress/M21-06-completion-report.md` ／ レビュー `docs/progress/m21-06-review.md`
- **★横断課題**:
  1. **★破壊確認が「別の機構が代わりに守っている」を検出した**（`D-375` の要求どおり）。§5 (a)「モード中に方向を入れてもステップが増えない」は**壊しても赤くならなかった**——`stepDetection.ts` の `pressedButtons`（:248）が方向を押下集合から除き、窓が開くのは**ボタンの立ち上がりだけ**（:402）であるため、**ゲートを壊しても方向だけでは永久に緑**である。**露出しているのは確定の契機になる攻撃ボタンのほう**であり、そこへ契約テストを置き直した（「窓を閉じ切ってもステップが 1 つだけ」）。**⇒ 「方向を振って件数を見る」形のテストは、この層では常に無意味である。次に入力系を触る担当への申し送り**
  2. **★否定形確認の陽性対照が最初に外れ、走査の壊れを検出した。** `契約 F-3` で引いたが 0 件——契約は表セル内で `**F-3**` と書いており「契約 F-3」という並びが存在しなかった。**⇒ 陽性対照が無ければ「0 件＝残骸なし」と読んで終わっていた。** `M20-06` 横断課題 12（行を跨ぐ取りこぼし）に続き、**同じ節の走査が 3 サブ連続で別々の理由により壊れている**。**⇒ 走査は「対象の実文面を 1 度 grep して確かめてからパターンを書く」こと**
  2′. **★それでも取りこぼした。走査は「同じファイルの別行」に弱い**（レビュー指摘 高-1 で発覚）。`stepDetection.ts` は :87 を是正しながら **:110 / :351 を残した**——パターンが当たった行だけを直し、**同じファイルの残りを読まなかった**ためである。他に件数の写しが 3 か所、区画数が 1 か所残っていた（計 6 件）。**⇒ 走査は 2 段で回すこと**——**(1) パターンで当該ファイルを `grep -l` で出す (2) 出たファイルは全文を目で見る**。**行を直して終わりにしない。** 本サブは是正の方針も「件数を書き直す」から**「件数を書かない／列挙から導出する」**へ統一した（書き直しても次に増えたとき同じことが起きる）
  3. **★未来形の記述は、指した先のサブが終わった時点で必ず失効する。** `stepDetection.ts` / `types.ts` / `recipeInputResolution.ts` の 3 か所が「`M21-06` が乗る見込み」「`M21-06` の領分である」と書いていたが、**答えは 3 件とも「乗らなかった／出せないまま」**だった（モードは `StepCandidate` ではなく `MotionCandidate` を持つ ／ OD はボタン部が複数で一致しない ／ ステップ・ラッシュは `move_commands` に 1 行も無い）。**⇒ 「次のサブが持つ」と書くときは、そのサブの完了時に**答え**を書き戻す手番まで含めて設計すること**
  4. **★「操作が 1 つ増えたから両側の登録件数も +1」ではない。** キーボードは 16 → 17 になったが **Gamepad は 14 件のまま**である——増えたのは**前置きのあとに押す後続ボタン**であって、**登録する前置きボタンは 1 件のまま**だからである。`web/CLAUDE.md` §1 の「件数を釣られて直さないこと」が実際に効いた場面であり、**脚注へ実例として書き足した**
  5. **★件数をコメントへ書き写すと、増えたときに黙って古くなる。** `judgmentParity.test.ts` は「操作 3 件も登録しておく」と書いて**実際に 3 件しか登録していなかった**——4 値目が押下集合へ混ざらないことを検証できていない状態になる。**列挙から回す形へ改めた**（`M20-06` 横断課題 13 と同根で、あちらは「件数を削る」、こちらは「列挙から導出する」で解いた）
  6. **★followup `e2e-config-toml-bootstrap-on-clean-clone` が予告どおり再現した。** クリーンな clone では `config.toml` が無く初期設定ウィザードが出るため、**新規 spec も既存 spec も全滅する**。`cp config.toml.example config.toml` だけで解消する。**★あわせて本実行環境では Playwright のブラウザ版が食い違い**（要求 `-1223` / 実在 `-1194`）、`PW_EXECUTABLE_PATH` を渡す必要があった。**どちらも本サブ固有ではない**
  6′. **★「取得に失敗しても壊れない」は入る側だけでは足りない**（レビュー指摘 高-2）。`§4.6-6` を「索引が無ければモードに入れない」と読んで可否ガードを入切の**両方**へ掛けたところ、**入ったあとに索引が失われると抜けられない状態**ができていた（キャラ切替中の再取得／取得失敗／未 seed キャラへの切替の 3 経路）。**方向はステップにならず・解決もせず・抜けられず・溜まった列は画面から消える。** ⇒ **状態を持つ機能の可否ガードは「入る側」だけに掛け、「抜ける側」は常に通すこと。** 併せて索引が失われたらモードを自動で畳む形にした（畳む経路を通すため溜めた列は捨てられる前に読取表示へ出る＝`E-84`）
  8. **★実データの数え方は、実装と同じ規則で数えること**（2026-08-14・開発者の確認で発覚）。`§3.3-7`／`§4.2-4` の「同長候補が複数ある組」を**自作の走査で数えた**ところ、`[4]646K` のようなブラケット付きを除外していた——**実装は角括弧を外して方向列にするため実際には参加している。** さらに「強度を問わない token（`214K`）と強度指定 token（`214LK`）が同じ方向列で共存する」型を丸ごと落としており、**リュウ・ケンの竜巻旋風脚など 21 通りの主力技が入らない状態を報告し損ねた**（開発者が「ガイルのサマーソルトは？」と聞いてこなければ気づかなかった）。**⇒ 実測は「実装の関数と同じ規則を再現して」行うこと。** 走査の陽性対照（横断課題 2）と同じ性質の話であり、**「自分で書いた別の規則で数えた数字」は検証になっていない**
  9. **★指示書に無い規則を 1 つ足した**（開発者判断・2026-08-14）。**「ボタン具体度の同点判定」**——方向列が同長なら押されたボタンに強度まで一致する候補を優先する（`214LK` が `214K` に勝つ）。**設計卓が `§4.2-3` の最長一致を加えたのと同じ性質の決定論的タイブレークであり、曖昧一致・入力ミス補正ではない。** **★`CHANGE-109` の反映時に `DES-005` へ書き足す必要がある**（完了報告 §14-11）。**書かないと次の担当が「指示書どおりに実装すると竜巻が入らない」を再発見する**
  7. **★指示書・チェックリスト v1.1.0 は開発者から手渡しで受領し、指示によりコミットしていない**（`docs/instructions/` の diff は 0）。**⇒ ディスク上の v1.0.0 には `M-65` の残骸（「`internal/` 全体の diff 0」）が 4 か所残っており、そのまま読ませると `D-379` の裁定どおりの実装が「契約違反」として差し戻される。** Phase B のレビュアーには手渡し版のパスを明示して渡した（`M20-06` 横断課題 14 と同型で、**2 サブ連続で発生している**）
### M20-07: 取込の逆引き活用 ＋ 多候補ハッジの分割 ＋ 逆引き前段の正規化（2026-08-14）

- **結果**: `go test ./...` FAIL 0 ／ `pnpm test` 1,326 件全緑 ／ `pnpm lint` exit 0 ／ `make e2e` 96 件全緑（新規 5 本）。**消費マイグレ 0 本**（disk 末尾 `000077`・次は `000078`）。**正規化の範囲は NFKC ＋ 前後空白 ＋ 大文字小文字の畳み込みに確定**（全 4,184 行の実測で同一視 0 組）。**SA / CA 注記は 2 段構えで対応**（開発者裁定。第 1 段が 0 件のときだけ落とし、第 2 段でも「1 件のときだけ確定」を崩さない）。**逆引きは `alias_text` と `alias_text_en` の両引きになった**（`D-317` の未実装分を解消）。**多候補ハッジは `" or "` のみで分割**。**API の形は変えていない**（`DES-002` §4.2 の契約は不変）
- **報告**: 完了報告 `docs/progress/M20-07-completion-report.md` ／ レビュー `docs/progress/m20-07-review.md`
- **★横断課題**:
    1. **★設計書の失効記述が 5 件ある**（完了報告 §10-1）。`DES-004` §5 冒頭注記・§5.6 の 2 件・`DES-003` §3.9・`DES-002` §4.2。**うち 2 件は `preset.FindMoveCodesByAlias` を名指ししており、本サブが同メソッドを撤去したため識別子ごと失効した**。**設計書は編集していない**（重大 14）。**反映は `CHANGE-104` で設計卓の手番**
    2. **★「緑だが効いていない走査」が 4 度目に出た。今回のスコープは設計書の記法である**——`alias_text 完全一致` というパターンが、設計書側の `` `alias_text` 完全一致 ``（バッククォート）に当たらず **0 件を返した**。`D-375` が数えた 3 度（正規表現 ／ キーワードを書いた言語 ／ 実行環境のロケール）に続く**新しい取りこぼし方**であり、**毎回スコープが違うという観察がここでも成立した**。**陽性対照を別に立てていなければ「該当なし」と報告していた**。⇒ **`D-375` の「原因を潰すのではなく陽性対照で当たることを毎回確かめる」という判断を追認する実例**
    3. **★キャラ横断でしか見えない衝突がある。** `微歩き(後)`（`micro_back`・official）の末尾注記を落とすと `微歩き`（`micro_forward`・numeric / srk）と一致する——**19 組。`(preset_id, character_id)` 単位で数えると 0 組に見える**。**逆引きは全プリセット横断であるため本番で成立する**。⇒ **正規化・エイリアスの衝突検査は必ずキャラ単位で行うこと。プリセット単位の分析は本物の衝突を見落とす**
    4. **★技データ（CSV）を持たないキャラでも逆引き辞書は空ではない。** `c_viper` / `dhalsim` は移動系 9 code × 3 プリセット = **27 行**を持つ（生成規則が `characters` を列挙して投入するため）。**「moves 未投入だから別名も無い」という前提のテストは実データで落ちる**（本サブで実際に踏んだ）
    5. **★`DES-004` §5.6 の 2 件目（`DR > 2LP`）は BE の手番ではない**（完了報告 §10-2）。合成形は実測 533 行あるが、**取込 BE は `>` で切っておらず、ステップ分割は ① プロンプトが出力した表の行で決まる**。⇒ 危険は ① 側（`G-14a` ＝ `M17-05d`）にある。**BE で `>` を切ると逆に 533 行の正規の別名を壊す**。**あわせて流儀が 2 つあることが判明した**——525 行は `DR > ` の空白つき、**8 行は空白なしの `MP>MP` 形**（zangief）。**`DES-004` §5.6 は前者しか挙げていない**
    6. **★マイグレのヘッダに書いた実測値がまた失効していた**（横断課題 5 / 13 と同根）。`000074` / `000075` が引く「4,158 行 / 76 行」は v73 時点の値で、`000076` / `000077` により **4,184 / 102** へ動いている。**適用済みマイグレは改変できないため直せない**。⇒ **マイグレのコメントを現況として読まないこと**
    7. **★クリーンな clone で `make e2e` を回すと初回だけ落ちる問題を再演した**（followup `e2e-config-toml-bootstrap-on-clean-clone`）。`config.toml` が無いと `isInitialized=false` になり初期設定ウィザードへ飛ばされる。**`cp config.toml.example config.toml` で回避した**。**M20-06 に続き 2 サブ連続で踏んでいる**——恒久策は改善レーンの判断待ち
    8. **★クラウド実行環境には `markdown-it-py` が入っていない。** ⇒ `check-md-emphasis.sh` が実行できず、**`check-artifact-integrity.sh` が「自己検査が合格を出力しない」として赤になる**。`pip install markdown-it-py` で解消する。**★スクリプト側は正しく振る舞っている**——依存欠落時に「未実行として非ゼロ終了・緑を返さない」陽性対照を自ら持っており、**「依存が無いのでスキップして緑」にはならない**。**`config.toml` と同じ形の環境要因であり、次の担当も必ず踏む**
    9. **★★レビューが「緩めた側の失敗」を 1 件実際に捕まえた。** 第 2 段(SA / CA 注記の除去)を**入力側にも掛けていた**ため、利用者が `236236P (SA3)`(ryu には実在しない組み合わせ)と書くと**入力の注記を捨てて SA1 へ確定していた**。**★第 1 段の衝突検査は 0 組のままで、動作は「解決できた」ように見え、既存のどのテストも赤くならなかった**——本サブが最も警戒していた形が、**第 2 段の入力側という想定外の経路**から現実になった。**⇒ 注記を落とすのは辞書側だけに直した**(第 2 段の目的は「利用者が注記を**省いた**入力を拾う」ことであり、「利用者が**書いた**注記を無視する」ことではない)。**★教訓＝「両側へ同じ関数を掛ける」という不変条件は第 1 段については検査があったが、第 2 段の非対称性そのものには検査が無かった。** 段を足すときは、その段の適用側も明示して固定すること
    10. **★`golang.org/x/text` を indirect → direct へ昇格した**(`unicode/norm` の NFKC。**新規モジュールの追加ではなく `go.sum` は不変**)。**選定理由＝NFKC は標準ライブラリに無く代替が存在しない**／ライセンスは **BSD-3-Clause**(許可リスト内)／最終更新も新しい。**`CLAUDE.md` §6 の「新規依存追加は事前提案」に当たるかは開発者判断**(モジュール自体は既に依存グラフに居た)
    11. **★手順書の「貼り付ける内容」を Markdown 表のセルへ置いてはならない。** セル内でパイプを書くには `\|` とエスケープが要るが、**レンダリングを経ずに生テキストからコピーするとエスケープごと入る**。すると `ParseInput` が先頭セルを `\` と読み、`strconv.Atoi` に失敗した行を**黙ってスキップする**(ヘッダ行・散文を無視する仕様のため)。**⇒ エラーも警告も出ず、照合結果が 0 件になるだけ**——**`E-84` の形そのものが手順書側に空いていた**。**★本サブの完了報告 §12 が実際にこの形で、開発者の指摘で判明した**。**⇒ 貼り付け内容はフェンス付きコードブロックへ置き、期待値は別の表にする**。**取込ヘルパーの手順を書く担当は必ず踏む**
    12. **★開発者の実機確認が完了した**（2026-08-14）。**完了報告 §12 の全 5 手順が期待どおり**——**A（ingrid の全角括弧を半角入力で解決）／ B（SA 注記省略の解決・CA と SA3 のダブりが候補 2 件・ハッジ分割・候補なしの文言差・英語表記の両引き）／ 手順 4（`236236P (SA3)` が未解決＝レビュー指摘 高-1 の回帰）／ 手順 5（表示が変わっていないこと）**。**⇒ 指示書 §7.5-8 はこれで閉じた**
    13. **★`check-md-emphasis.sh` の走査対象に `docs/progress/` は含まれない**（対象は `docs/{change-notes,design,handover,instructions,process}`）。⇒ **完了報告と本ファイル自身の閉じない強調は、この検査では捕まらない**。なお本サブ完了時点の実測は **373 行 / ベースライン 372 行（+1）**だが、**走査対象 5 ディレクトリはいずれも本サブで 0 行の diff であり、+1 は本サブ由来ではない**（`D-335` により並走中はベースライン定数を触らず実測値の報告に留めた）

### 改善レーン 第 1 束: `check-md-emphasis.sh` の走査対象 ＋ `make e2e` の起動前提（2026-08-15）

- **結果**: followup 3 件を完了。**(1)** `check-md-emphasis.sh` の走査対象へ `docs/progress` を追加し、除外を `/phase1/` `/phase2/` の名指しから `/phase[0-9]+/` の形へ一般化した（`docs/*/phase3/` が漏れていた）。ベースラインは 372 → **438**（旧 373 − phase3 除外 121 ＋ progress 追加 186）。**(2)** `make e2e` が `config.toml` を**不在時のみ**生成し、`/opt/pw-browsers/chromium` が実在するときだけ `PW_EXECUTABLE_PATH` を自動採用するようにした。**上書きしないのは `wt-new.sh` が worktree ごとの port / DB path を同ファイルへ書いているためである**（指示書は上書きを許可していたが、許可は要求ではない。開発者確認済み）。設計書・マイグレーション・CHANGE 番号の消費はいずれも 0
- **検証**: `check-artifact-integrity.sh` 違反なし ／ `check-md-emphasis.sh` 緑（新ベースライン）＋ 自己検査 合格 ／ `go test ./...` FAIL 0 ／ `pnpm test` 148 ファイル・1,377 件 全緑 ／ `pnpm lint` exit 0 ／ `make e2e` は **config 不在で 103 passed**・**前段を無効化すると 58 failed**（`error-context.md` に「初期設定 / ようこそ」）・**既存 config ありでも 103 passed で port と database.path が保たれる**
- **報告**: [`docs/progress/20260815-improvement-lane-batch1-report.md`](20260815-improvement-lane-batch1-report.md)。指示は `docs/handover/session-prompts/20260814-improvement-lane-batch1.md`
- **★クリーンルームレビュー**（2026-08-15・[`20260815-improvement-lane-batch1-review.md`](20260815-improvement-lane-batch1-review.md)）: **完了報告の数値主張を一切採用せず全数を回し直す方針**で実施し、ベースラインの内訳・陽性対照 3 件の母数・§1.4 の原因分析・完了条件 10 項目のいずれも一致した。**指摘 高 2 / 中 4 / 低 6 のうち 10 件を採用して是正**し、残り 2 件は本束で対応しない（**高-2 は `followup-backlog.md` の失効行で D-382 により設計卓の手番** ／ **中-3 は `config.toml.example` の既定値の話で配布物の範囲**）。**★最も重い指摘は「`remote-ops.md` §5.1 に『クラウドでは `make e2e` が完走しない』という失効した断定が残った」**——**本束が直下の §5.1.1 だけを更新したため、直前の節が古い結論のまま残っていた。** **⇒ 節を更新したら、その節を含む親の結論も読み直すこと。** **★次に重い指摘は `cp` の失敗が検出されず「Created config.toml」と出して exit 0 で進む形**で、**本束が潰そうとした「全 spec が落ちて自分の変更を疑う」形そのものであり、しかも出力が嘘をつく分だけ悪い**（`cp ... && test -f ... || exit 1` へ是正）
- **★ドキュメント棚卸 3 件の分配漏れ検査**（開発者要求・完了報告 §5）: `check-doc-inventory.sh` が型に無いと報告する 2 件と、寿命を宣言してなお残る `m19-desk-status.md` について「そこにしか無い情報が残っていないか」を実査した。**`m19-desk-status.md` は分配漏れゼロ**（全節の追跡先を実証。ボード **P-24** の「削除の前提が満たされた」は正しい）。**`m21-measurement-scope-assessment.md` も分配漏れゼロだが、ステータス行が失効している**（「残るは Q3 のみ」のままだが Q3 は **D-329** で決着済み）。**★`m20-desk-startup-prompt.md` に分配漏れが 1 件あった**——§補足の「交代のよい節目」4 点と「交代の合図（劣化は自覚できない）」4 点が他のどの資料にも無い。**`remote-ops` §6.2 は「いつ交換するか」と「作業ツリーが片付いているか」を持つが、「仕事の状態として畳んでよいか」の軸を持っていない。** **⇒ 昇格が先で、仕分けはそのあとである。** **★あわせて `CLAUDE.md` §8 の「参照されている ≠ 生きている」の実例が出た**——同ファイルは複数箇所から参照されているが、**実質の参照元はゼロ**であり、検出したのは `check-doc-inventory` の出力を引用した完了報告と「仕分けが要る」と書いた handover だけだった。**ファイルは 1 つも動かしていない**（移設も削除も開発者の手番＝**D-196** 境界条件 3）
- **★横断課題**:
    1. **★「ベースラインが基点で 1 行ずれている」の原因が判明した**（`M20-07` §11 ／ `M21-06` §10.2 が報告していた +1）。**測り間違いではなく並走レーンの持ち込みである**——`734cd9b`（M21-05 レーン）のツリーを取り出して測ると **ちょうど 372 行**で、同コミットが書いた定数と一致する。差分の正体は `docs/handover/design-reports/20260814-m20-05-design-exceptions.md:29` の 1 行だけで、これを持ち込んだ `7ea1877` と `734cd9b` は**互いに祖先ではない**（merge-base は `6d86e56`）。**⇒ 一般則＝ベースライン定数は作業ツリー全体の総数であり、部分的なツリーで測った値を書き込むとマージした瞬間にずれる。下げるのは並走が解けている手番に限ること**。同型の危険は `check-enum-sync.sh` ／ `check-doc-inventory.sh` にもある
    2. **★閉じない強調には既知の型とは別の形がある。** 上記の 1 行は「開き `**` の直後がコードスパンのバッククォートで、直前が日本語文字」という形だった。CommonMark の left-flanking 条件を満たさず**開き側が認められない**ため両方リテラルで残る。**スクリプトのヘッダが挙げている例（閉じ `**` の直前が全角の約物）だけを覚えていると見落とす**
    3. **★本検査は行単位で描画するため、フェンス付きコードブロックを認識しない。** 壊れた形を報告書へ引用すると、引用そのものが検出される（本束の完了報告で実際に踏んだ）。**⇒ 引用は 1 行のインラインコードとして置くこと**
    4. **★E2E スイート自身が `config.toml` を書き換える。** 実行後は TOML が再シリアライズされてコメントが全部落ち、`[defaults]` が追加される（`PUT /api/config` を踏む spec による既存挙動）。**値は保たれており、`COMBOMGR_PORT` / `COMBOMGR_DB_PATH` の env override は焼き付いていない**——`config-toml-write-back-env-asymmetry` の是正が効いていることを対照 3 で再確認した
    5. **★`config.toml.example` の `port = 47318` が `playwright.config.ts` の `BASE_DEV_PORT = 47320` と一致していない。** example から生成すると E2E ポートがオフセット −2 で 47388 / 5271 になる。**両ポートが揃ってずれるだけで害は無く 3 条件とも完走している**が、どちらを正とするかは配布物の既定値の話であり本束では触っていない
    6. **★クラウド実行環境に `markdown-it-py` が入っていない状態が続いている**（`M20-07` 横断課題 8 に続き再現）。`pip install markdown-it-py` で解消するが恒久策は開発者（環境構築）の手番。**踏むと `check-artifact-integrity.sh` が 1 本目で赤になるため、入口で必ず気づく形にはなっている**

### M21-07: モーダル表示中の物理入力の遮断（2026-08-15）

- **結果**: `pnpm test` 151 ファイル・1,407 件 全緑（着手前 148 / 1,377 ＝ +3 / +30）／ `pnpm lint` exit 0 ／ `go test ./...` FAIL 0（49 パッケージ）／ `make e2e` **107 passed・flaky 0**（着手前 101 passed ＋ 2 flaky ＝ +4）。**消費マイグレ 0 本・消費 CHANGE 番号 0 本**（`105` は起票済み）。`internal/` ／ `migrations/` ／ `character_data/` ／ `scripts/` ／ `docs/design/` は **diff 0 を実測**。**軸は合流層に 1 本**（`isAnyModalOpen()`）で、**合流層の 2 つの入口**（押下集合の `handleSources` ／ 操作の `dispatchAction`）が同じものを読む。**判定は DOM のセレクタ・属性値を見ず、共有プリミティブ 3 つ〔`DialogContent` / `AlertDialogContent` / `SheetContent`〕が申告する登録ストア**（**D-380**）。**名指しの抑止〔キー登録ダイアログ〕は畳まない**／**コマンド技入力モードからは強制的に出さない**（いずれも理由は完了報告 §4・§5）
- **報告**: 完了報告 [`docs/progress/M21-07-completion-report.md`](M21-07-completion-report.md) ／ レビュー [`docs/progress/m21-07-review.md`](m21-07-review.md)
- **★横断課題**:
    1. **★`markdown-it-py` の欠落が 3 度目の再現**（`M20-07` 横断課題 8 ／ 改善レーン 第 1 束 横断課題 6）。`check-artifact-integrity.sh` が 1 本目で赤になる。**本サブ由来ではない**（`scripts/` の diff は 0）。**本セッションでは `pip install markdown-it-py` で解消して緑を確認したが、コンテナは使い捨てであり次のセッションでは再現する。** 恒久策は開発者（環境構築）の手番
    2. **★「守っていたもの」が新しいスコープで出た。** 破壊確認で「観測まで止める」形を当てても**初版のテストは全部緑のまま通った**——**判定層が立ち上がりで窓を開くため、押下を見落とせば解放も何も起こさない**。⇒ **「押されたまま」の害は、ステップが増える方向ではなく増えなくなる方向に出る**（開く前から押していたボタンを開いている間に離すと、閉じたあとの押し直しが黙って消える）。**⇒ 抑止を見るテストは、害が出る向きを先に特定してから書くこと。** 特定したうえで同じ層へ契約テストを 3 件足し、当て直して赤を確認した
    3. **★Portal を内包するラッパは、閉じていてもマウントされたままである。** 目印を `DialogContent` の関数本体へ置いた初版は、**画面に置いてあるだけのダイアログを常に「開いている」と数え、物理入力が恒久的に効かなくなる**形だった。**検出したのは「閉じれば戻る」1 件だけで、「開いていれば数えられる」3 件は全部緑のまま通った。** ⇒ 目印は**開閉で入れ替わる側**（Content の内側）へ置く。**Radix に限らず同型の目印を置く担当は必ず踏む**
    4. **★`GamepadCalibrationDialog` に `setCapturing` 相当が無かった**。⇒ **`D-383` の非対称〔Gamepad には DOM フォーカス由来の守りが構造的に掛からない〕は、報告された編集ダイアログ以外にも出ていた**。本サブの一般の軸で塞がったため追加対応は不要
    5. **★E2E の破壊確認は「対照が緑のまま」まで見ないと意味がない。** 欠陥を復元して A・C・操作の 3 件が赤／B（対照）が緑という**非対称**を確認した。**全部赤なら「入力そのものが飛んでいない」空振り**であり、抑止が効いている証拠にならない
    6. **改善レーン 第 1 束の成果を確認した**。クリーンな状態から `make e2e` が完走し、**3 サブ連続で踏んだ `config.toml` の罠の 4 回目は踏んでいない**（**D-384** の投入条件は充足）
    7. **★★「網羅したこと」の実査は、母集合の作り方で嘘になる**（レビュー指摘 高-1 で判明）。**「アプリ内のモーダルは例外なく共有プリミティブを通る」と断定していたが、根拠にした 22 という数は「共有プリミティブを import するファイル」の数であって「モーダル」の数ではなかった**——**問いに答えていない数を根拠にしていた**。**実際には自作のオーバーレイが 2 件あり、うち 1 件は入力面と同じツリーに居て `D-383` の欠陥がそのまま残っていた**（`ComboEditor` の「保存完了 — 警告があります」）。⇒ **網羅性を主張するときは母集合が問いと一致しているかを先に確かめる。実装の側（import・型）からしか探していないなら、見た目の側（`aria-modal` ／ `createPortal` ／ `fixed inset-0`）からも当たること。** **★走査そのものは正しく動いていた点が `D-375` の型と違う——壊れていたのは母集合の定義である**
    8. **★★「参加が要る仕組み」は、参加漏れを検出する番人と対で置くこと。** 本サブの登録ストアは**抑止しすぎない側は構造的に 0** だが、**取りこぼさない側は「申告に参加していること」が前提**である。**保証の強さが違う 2 つを同じ強さで書いたことが誤りの本体だった。** ⇒ 参加漏れを機械で検出する検査を置き、破壊確認した（目印を外すと当該ファイル名を挙げて赤になる）
    9. **★モーダル表示中も登録キーの既定動作の抑止（`DES-005` §6.5.1 (3)）が掛かり続ける**（レビュー指摘 中-2・**起票候補**）。`ModifiersEditor` の `RadioGroup`（矢印）・`Checkbox`（Space）が割当次第でダイアログ内で操作不能になる。**本サブの回帰ではなく、むしろ「同時にステップも入る」状態が解消された分だけ改善している。** **★本サブでは直していない**——直すには供給元（`useKeyboardInput`）へモーダルの条件を持ち込むことになり、**チェックリスト §9-1 の最重要ゲートに違反する**。⇒ 設計伝達レポート §4 へ回す（`D-382`）
    10. **レビュー指摘の採否**: 高 2 系統・中 3 件・低 5 件のうち **9 件を採用して是正**、**中-2 は記録して起票候補へ**（上記 9）、**低-2〔立ち上がり同期 3 か所のヘルパ化〕のみ持ち越し**（3 か所は同期対象が違い、共通化は既存の状態機械への変更になるため回帰の危険が釣り合わない）。**★「高」指摘の不採用は 0 件であり、Phase C の安全弁は発動していない。** **再レビューの往復は 0 回で、§J 停止時記録は発生していない**
    11. **★★開発者の実機確認（2026-08-15）で「点灯」だけが残っていた**。抑止そのものはキーボード・コントローラとも期待どおりだったが、**裏の仮想コントローラが入力に連動して光っていた**——**キーボードはメモ欄にフォーカスがあれば光らず、Gamepad はフォーカスに関わらず光る**。**⇒ `D-383` の非対称が、規模を縮めて点灯という 1 点に残っていた。** 是正は合流層の出口で `held: modalOpen ? EMPTY_HELD : held` の 1 行（**観測は止めていない。伏せているのは出口の見せ方だけであり、閉じた瞬間にそのとき押されているものが点灯する**）。**★「点灯の更新自体を止める」誤った直し方を破壊確認 B6 として実際に当て、契約テストが弾くことを確かめた。** **⇒ 一般則＝「経路 A にしか無いガード」を一般の軸で置き換えたら、その軸が覆っていない出力（表示・音・触覚など）にも同じ非対称が残っていないかを確かめること**
    12. **★E2E の操作を手順書の日本語へ翻訳するときは、「人間には同じ手が無い」API を素通りさせないこと。** 完了報告 §12 の手順 A が `.focus()` を「キャンセルボタンをクリックしてフォーカスを当てる」と書いており、**実機ではクリックするとダイアログが閉じて手順が成立しなかった**（開発者はダイアログの余白クリックで代替）。**⇒ 手順書に落とす前に、その操作を人間の手で再現できるかを 1 度考えること**
    13. **★`m18-03b-materialize.spec.ts` の一意化が効いていない**（起票候補）。`Date.now()` を **`memo` にしか**入れていないが、`VAL-C02` の重複キーは**キャラ・レシピ・状況**であり memo を含まない。⇒ 共有 DB 上で衝突しうる（`D-362` の類型。実機確認後の `make e2e` 1 回目で実際に落ち、再実行で 107 passed・flaky 0）。**本サブとは無関係**（同 spec は UI を介さず API で直接コンボを作るため、点灯の表示変更が到達する経路が無い）
### M22-RESEARCH-01 協調基盤の実態調査（7 軸）（2026-08-15）

- **結果**: `M22` の 7 軸（A 楽観排他 ／ B `version` 非保持経路 ／ C `users` ／ D `[security]` ／ E CORS・CSRF ／ F 設定画面・LAN IP ／ G ハッシュ候補とライセンス）を **read-only・judgement-free** で実測。読んだ commit は **`8af2ca6`**（`git status --porcelain` 空 ＝ `M21-07` の作業中ファイルは本ツリーに無い）。**軸 A**: `version` を受け取る更新経路は **3 件**（`PATCH /api/combos/:id` ／ `PUT /api/combos/:id` ／ `PATCH /api/setups/:id`）で **3 件とも `WHERE ... AND version = ?` で DB の現在値と突き合わせている**（受け取るだけ 0 件・不一致を無視 0 件）。**`code-facts` §7-2 の 3 件は全数**。`version` を `+1` する SQL は **2 本のみ**。**軸 B**: 非 GET ルート **36 件**中 `version` 保持は 3 件 ＝ **非保持 33 件**（DB へ書くものに限れば 28 件）。**`version` 列を持つ表は `combos` と `setups` の 2 表だけ**で、`combo_setups` / `combo_setup_results` / `tags` / `presets` は持たない。「コンボの一部を変えるが `combos` 行を触らない」経路は **13 件**。**軸 C**: `users` は seed `000007` が `id=1, name='default'` を 1 行入れるだけで、**`users` へ SELECT/INSERT/UPDATE/DELETE を発行するコードは 0 件**（`internal/{api,service,repository}/user/` は `doc.go` のみ）。利用者 ID は **`defaultUserID int64 = 1` が 3 か所・参照 10 か所**。**ログイン・セッション相当は 0 件**。**軸 D**: `SecurityConfig` は `PasswordEnabled bool` の 1 フィールドのみで、**値で分岐する実装は 0 件**（全参照が定義・転記・表示）。**軸 E**: ミドルウェアは **`RequestID` → `Logger` → `CORS` の 3 本のみ**（すべて `e.Use`・グループ/ルート単位 0 件）。**CSRF 相当はコード側 0 件**（`SameSite` / `Set-Cookie` / `document.cookie` も 0 件）。`server.mode` はミドルウェア構成を変えず `allowedOrigins` の中身と bind ホストだけを変える。設定変更系 API に固有の保護は無い。**軸 F**: 設定画面は 6 セクション構成、LAN IP は `internal/infra/netutil` に実在。**軸 G**: `golang.org/x/crypto v0.46.0` は **indirect** で依存グラフに実在（要求元 3 モジュール ＋ `go.mod` の indirect 行）、**`bcrypt` / `scrypt` / `argon2` の 3 パッケージすべてが `GOMODCACHE` 実体に存在**。ライセンスは `LICENSE` の実体から逐語引用（**SPDX 識別子は当該ファイルに文字列として無いため、記憶による付与はしていない**）。`/app_build_check` は **WAIT**（`pnpm audit` high=3 / moderate=4、`govulncheck` は未インストールで SKIP）。本体リポの diff は本追記と報告書 1 本のみ（`go.mod` / `go.sum` は `go mod download` の前後で sha256 不変を確認済み）
- **横断課題**:
    1. **★C-1 / C-2 / C-3（`users` ／ `tags.user_id` ／ `presets.user_id` の実データ）は取れていない**。**「行が 0 件」ではなく「測っていない」**（`E-84`）。クラウド実行環境はクリーンクローンのみで DB ファイルが無く（`find / -name "*.db"` は OS 同梱の 1 件のみ・`~/.local/share/combomgr/` も `config.toml` も不在）、**DB を作るにはマイグレ適用＝書き込みになり指示書 §0.2 に触れる**。`sqlite3` CLI も未インストール。**⇒ 開発 DB を持つ環境での追補が要る**（`M20-RESEARCH-01` がローカル担当を分けた前例と同型）
    2. **★`DES-002` §4.4 の CSRF 対策 2 本が、どちらも実装に存在しない**。第一対策の「SameSite=Strict Cookie」は **Cookie を発行・検証するコードが 0 件**で前提が成立していない。補助対策の「`X-Requested-With` を要求し検証する」は **サーバ側の検証が 0 件**で、フロントは `PUT /api/config` の 1 経路だけ付けている（`cors.go:27` の出現は許可ヘッダの列挙であって検証ではない）
    3. **★`DES-002` §8（ユーザー選択画面・簡易パスワード・サーバサイドセッション・12 時間タイムアウト・LAN 切替時のパスワード誘導）は実装 0 件**。設定画面の該当ボタン 2 個は `disabled` ＋ `notImplemented`、`LanModeConfirmDialog` は `passwordEnabled` を参照していない
    4. **★`DES-002` §4.2 に版不一致時のステータス・エラーコードの規定が無い**。§4.2（127〜198 行）を `楽観|version|409` で走査した結果、楽観排他に触れるのは `PATCH /api/moves/:id` の「楽観ロックは設けない」と `PATCH /api/combos/{id}` の用例言及の 2 行のみ。**⇒ 指示書 A-3 の「§4.2 の記述と一致するか」は照合対象が無く判定できない**（規定は §6.4 の方針一文だけ）
    5. **★同一の楽観排他衝突に対しエラーコードが割れている**——`combos` 系 `conflict` ／ `setups` 系 `version_conflict`。**ハンドラ層テストの固定強度も非対称**で、setups はコード文字列まで固定するが combos はステータス 409 のみを固定する
    6. **★`config.toml.example` と `SUPP-001` §5.8 の例が 6 グループで食い違う**。とくに **`[defaults]` セクションが example にだけ丸ごと無い**（実装にも `PUT /api/config` にも在る）。`[security]` のコメントも「フェーズ2以降」対「フェーズ3以降」で割れ、CHANGE-049 のパス制約コメントが example に無い。**2026-08-15 改善レーン第 1 束 横断課題 5（`port` の不一致）と同じ面**
    7. **★QR は「依存が入っているか」ではなく実装済み・配線済みだった**。指示書 §0.4 は軸 F を `FR407`（QR）の前提と位置づけ F-4 を「依存が入っているか」としているが、`qrcode.react@4.2.0` を使う `QRCodeModal.tsx` が実在し `SettingsSectionNetwork.tsx` に配線され、BE も `network.lanUrl` を供給済みでテストも 3 ケースある。**⇒ `M22-06` の起点は未実装ではない**
    8. **★`migrations/000007` の「M6 着手時にウィザード経由生成へ切り替える」が果たされないまま残っている**。`internal/{api,service,repository}/user/` は 3 レイヤとも `doc.go` だけの空パッケージで、`model.User` も定義のみ・参照 0 件
    9. **★`PATCH /api/combos/:id` は `SET` 対象が空でも `version` を +1 する**（`repository.go:886-887`）一方、**`recipe_cache` の更新は `updated_at` を進めるが `version` を進めない**（同 `:205` のコメント ＋ `:1335` / `:1345` / `:1355`）。**`updated_at` と `version` が同期しない書き込みが実装上存在する**（粒度論点＝`M22-overview` §4.2 の材料）
    10. **★`ComboEditor.buildPatchPayload` が `initial` 不在時に `version: 0` を送る**（`ComboEditor.tsx:237` の `initial?.version ?? 0`）。`combos.version` は `NOT NULL DEFAULT 1` で **`0` の行が生成される経路は無い**（新規行の初期値はすべて 1）
    11. **★関数名だけの走査では A-5 を取りこぼす**。`internal/api/combo/handler_test.go` の 409 テスト 2 件は関数名に `Conflict` / `Version` を含まないため `^func Test` + 名前パターンでは出てこない。**本文（`StatusConflict` / `ErrConflict`）走査を併用して確定した**
    12. **★指示書 §0.2 が書き込み例外 2 件（報告書 ＋ `progress-log` 索引行）を明示していたため、`M20-RESEARCH-01`（M-40）／`M21-RESEARCH-01`（M-49）で 2 本連続して起きた「DoD と禁止表の正面衝突」は再演しなかった**。**テンプレート側の是正が効いている**
    13. **★`golang.org/x/crypto` は `GOMODCACHE` に未展開だった**（`cache/download/.../@v/` に `.info` と `.mod` のみで `.zip` 無し）。指示書 G-4 の「`GOMODCACHE` 配下を `ls` する」は**そのままでは空振りする**。`go.sum` に `h1:` と `/go.mod` の両ハッシュが既に在るため `GOFLAGS=-mod=readonly go mod download golang.org/x/crypto` で取得し（**新規依存の追加ではない**）、**前後で `go.mod` / `go.sum` の sha256 不変・`git status` 空**を確認して進めた
    14. **`/app_build_check` の Go 側 CVE 検査は実行されていない**（`govulncheck` 未インストールで SKIP）。**「Go 側に脆弱性が無い」ではない**（`E-84`）。検出された 7 件はすべてフロント依存
    15. **★`markdown-it-py` 欠落が本セッションでも再現した**（2026-08-15 改善レーン 横断課題 6 と同じ）。`check-artifact-integrity.sh` が 1 本目で `check-md-emphasis.sh --self-test` を NG にする形は設計どおり効いていた。`pip install markdown-it-py`（4.2.0）で解消し本検査を回したところ、**本報告書が閉じない強調を 3 行作っていた**ので是正した（**2 行は「閉じ `**` の直前が全角の約物」の既知型**、**1 行は「インラインコード内でバッククォートをバックスラッシュ escape した」形**——**コードスパン内で escape は効かず境界が壊れる。⇒ 構造体タグの引用はインラインコードではなくフェンス付きコードブロックで置くこと**）。是正後 **436 行 / ベースライン 436 行で緑**
- **報告書**: [`M22-RESEARCH-01-report.md`](M22-RESEARCH-01-report.md)（指示書 `docs/instructions/M22-RESEARCH-01-collaboration-baseline.md` v1.0.0）。**followup の更新候補 10 件は同報告書 §11 に置いた**（`D-382` により製造は `followup-backlog.md` を編集しない）

### M22-01: 簡易パスワードとセッションの骨格（2026-08-15）

- **結果**: `go test ./...` **51 ok / 0 FAIL**（`-race` も `internal/service/auth` で緑）／ `pnpm test` **151 files・1412 tests passed** ／ `make e2e` **114 passed**（基線 107 + 新規 7）。**消費マイグレーション なし**（DB スキーマ不変）。**消費 CHANGE 番号 なし**（既存の `CHANGE-112` に紐づく。新規起票なし ⇒ registry §1 と「次の番号」4 か所は変更不要）。**主要な確定事項**——(1) **ハッシュは標準ライブラリ `crypto/pbkdf2`**（`go doc` の実査で Go 1.26.4 の std に在ることを確認）。**⇒ `golang.org/x/crypto` の `indirect → direct` 昇格は行わず、`go.mod` / `go.sum` の diff は 0**（§1.2-4 の承認枠は未使用）。(2) **セッションは Cookie `combomgr_session`**（`HttpOnly` / `SameSite=Strict` / `Path=/` / `Secure` なし＝平文 HTTP のため）。**`web/src/` は 1 行も触っていない**（既存の `credentials: "same-origin"` がそのまま効く）。(3) **未認証は `401` + `{"error":{"code":"unauthorized",...}}`。リダイレクトしない**。(4) **認証ミドルウェアは `e.Use` の 4 本目・CORS の直後**（CORS が `OPTIONS` を早期に返すためプリフライトが 401 にならない。`Group.Use` は `/api` と `/api/*` へ `NotFoundHandler` を副作用で登録して経路表を変えるため採らなかった＝OFF でも挙動が変わってしまう）。(5) **`password_enabled = true` かつ `password_hash` 空は、API 経路で 422 拒否 ／ ファイル経路（手書き）は WARN を出して OFF 扱い**（開発者判断・起動は止めない）。(6) **破壊確認 A / B はいずれも赤くなった**（代替の守り手の特定は不要）
- **報告**: 完了報告 `docs/progress/m22-01-completion-report.md` ／ レビュー `docs/progress/m22-01-review.md`
- **★横断課題**:
    1. **`preset-config-unsynchronized-read` は未解消のまま**（状態は変えていない）。ただし**本サブが新設した `[security]` の読み経路は最初から `configsvc.Security()` 経由で `s.mu` の保護下**にあり、**同じ面へ無同期のリードを 1 つも増やしていない**。残るのは `main.go` の `defaultPresetID` クロージャ 1 件で、**範囲は狭まった**
    2. **★`migrations/000007` のヘッダ「M6 着手時にウィザード経由生成へ切り替える」は否定形確認の走査で当たったが、適用済みマイグレーションのため直せない**（`M22-RESEARCH-01` 横断課題 8 と同じ対象）。**是正後は本行を陽性対照として使った**——指示書が指定した陽性対照（`internal/api/user/doc.go` の「M6 で実装」）は是正で消えるため、**走査の健全性を保つ対照を差し替える必要がある**
    3. **★`users.password_hash` 列は未使用のまま残る**。簡易パスワードは全ユーザー共通の 1 本であり `config.toml` に置いたため、`M22-02`（ユーザー選択＝認証ではない）の後も使われない見込み。**「将来の利用者ごと認証のために予約されている」と読めてしまう**ため、`DES-003` への明記が要るかは設計卓の判断（完了報告 §8 に 3 案）
    4. **★クリーンな clone では `make e2e` が `Cannot find package '@playwright/test'` で落ちる**。`make e2e` は `config.toml` 不在は吸収するが **`web/node_modules` 不在は吸収しない**。`cd web && pnpm install --frozen-lockfile` が要る。**次の担当も同じ切り分けを踏む**
    5. **★E2E で「保護中の画面」を見るときの落とし穴**——`page.route("**/api/**")` は **Vite が dev で配るソースモジュールのパス**（例 `/src/features/tag/api/tagApi.ts`）にも当たり、**JS モジュールが 401 JSON へ化けてアプリが起動しなくなる**。**その状態を「保護すると白画面になる」と報告する寸前だった**。オリジン直下の `/api/` に限定した正規表現へ改めたところ、**実際は外枠が完全に描画され、データ領域が `エラーが発生しました: HTTP 401: {...}` になる**のが真の状態だった（`M22-02` が引き取る）。**対照実験を置いていなければ気づけていない**
    6. **★認証状態は共有バックエンドのグローバル資源であり、1 ファイルへ寄せても守れない**。`fullyParallel: false` が直列化するのは**ファイル内だけ**で、ファイル単位では並列に走るため、**`password_enabled = true` にすると同時実行中の他 spec が軒並み 401 で落ちる**。⇒ 本サブは**サーバの認証状態を一切書き換えない**形（`page.route` によるコンテキスト単位の差し替え）を採った。`config.toml` の復元も不要になった。**followup `e2e-shared-global-resource-parallel` に対する 1 つの回避策の実例である**
    7. **★`internal/service/combo/deps_adapter.go:13` の「後続の指示書（M3 タグ、M6 ユーザー）で character リポジトリパッケージが整備される予定」が失効している**（`internal/repository/character/` は実在）。**本サブの走査対象（認証・タイムアウト）ではない別件のため是正していない**。followup 候補として完了報告 §16 に置いた
    8. **★レビューが挙動の穴を 1 件見つけた(往復 1 回目で解消)**——**`Service.Login` が `Enabled()` を見ておらず、`password_enabled = false` かつパスワード設定済みで `POST /api/auth/login` が 204 + Set-Cookie を返していた**。**この状態は例外ではない**——`SetPassword` は `PasswordEnabled` を触らず、ゲートを外しても `password_hash` は消えないため、**ゲートを外した後の通常状態**である。**指示書 §4.9-4 が「Cookie を発行する方式を採った場合、OFF でも Cookie が付いていないか」と名指しで警戒した形がそのまま残っていた**。**★初版のテストは「未設定かつ OFF」しか通しておらず緑のままだった**——OFF 側の網は「保護対象が通ること」に寄っていて、**認証 API 自身の OFF 挙動が抜けていた**。是正後、破壊確認 C を新設して当該判定を外すと赤くなることを確認した。**「高」指摘 4 件はすべて採用し、不採用は 0 件**(⇒ Phase C 安全弁の発動なし)
    9. **`markdown-it-py` 欠落がまたも再現した**（`M22-RESEARCH-01` 横断課題 15 と同じ）。`check-artifact-integrity.sh` が 1 本目で NG を出す形は設計どおり効いていた。**クリーンな実行環境では毎回 `pip install markdown-it-py` が要る**——**3 セッション連続で踏んでいる**

### M22-02: ログイン画面・ユーザー選択・ウィザードのパスワード UI（2026-08-15）

- **結果**: `go test ./...` **52 ok / 0 FAIL** ／ `pnpm test` **157 files・1460 tests passed** ／ `pnpm lint`（`tsc --noEmit`）エラーなし ／ `make e2e` **128 passed**（基線 114 + 新規 14）。**消費マイグレーション なし**（`combo_tags` へ列を足さず、既定タグの生成は Go 側で行うため。`ls migrations/` の最大は `000077` のまま ⇒ ボード §2.2 の「次に払い出す番号」は不変）。**消費 CHANGE 番号 なし**（既発行の `CHANGE-113` を消費しただけ ⇒ registry §1 と「次の番号」4 か所は変更不要）。**主要な確定事項**——(1) **`defaultUserID` の 3 定義・10 参照を撤去**し、タグ／プリセット／取込ヘルパーの 3 経路をセッション由来の値へ差し替えた（⇒ `FR501` が初めて効き始めた）。(2) **`X-User-Id` を運ぶ経路と 401 を捕まえる経路を、フロントの `window.fetch` ラッパ 1 か所へ集約**（API 呼び出しが `fetchJSON` へ一本化されておらず、独自 `request`・素の `fetch` 8 か所が併存するため、ここが「1 か所」を成立させられる唯一の層だった）。(3) **ログイン画面・ユーザー選択画面は URL を持たない条件表示**（`CHANGE-113` §7-1 の案 (α)〔選んだ利用者は保持しない〕と §4.8-5〔済んだ画面へ戻さない〕を同時に満たす唯一の形）。(4) **`D-405` の案 B を (1) と (3) を同じ手番で実装**。(2) ステータス判定と (4) エクスポートは**いずれも従属で済み、個別の作業は不要**だった。(5) **破壊確認 A / B / C はいずれも赤くなった**（代替の守り手の特定は不要）
- **報告**: 完了報告 `docs/progress/m22-02-completion-report.md` ／ レビュー `docs/progress/m22-02-review.md`
- **★横断課題**:
    1. **★指示書 §4.5-2「受け側は変えない」はコンボには成立しなかった**。同項は「サービス層・リポジトリ層は既に `userID` を引数で受け取っている」としているが、これが真なのは**タグとプリセットだけ**である。`internal/repository/combo/` の `ReplaceTagAssociations` と `findTagsByComboIDs` は `userID` を受け取っておらず、**`D-405` の案 B は受け口の追加を必須とした**。⇒ **チェックリスト §3 の「サービス層・リポジトリ層の `userID` の受け口を変えていない」は、そのままだと案 B を正しく実装した結果を違反と読む**。次に同型の指示を書くときは §4.5-2 の射程を明示すること
    2. **★`combo_tags` は利用者の列を持たない接続表であり、コンボ共有 × タグ個人スコープの組み合わせで固有の穴が生まれる**。読み出しを絞ると編集画面の初期値が自分の分だけになり、**全消し ＋ 挿入が他人の紐づけを消す**。⇒ **絞り込みと置換の形は必ず同じ手番で入れる**。片方だけだと**双方の画面に何も出ないまま他人のデータが消える**（破壊確認 C がこの一点を守っている）
    3. **★「既存のプリセットはすべて `user_id = 1` に紐づいている」という前提は実測では成り立たなかった**（指示書 §4.5-3）。実測では `presets` の 3 行はすべて `user_id IS NULL`＝**組み込み**である。⇒ 2 人目が編集できないのは「他人のものだから」ではなく**「組み込みだから」**（`VAL-P01` と `VAL-P07` の別）。**他人のカスタムプリセットは 2 人目が作って初めて発生する**
    4. **★既存の `internal/api/tag/handler_test.go` はサービスをモックしており、`userID` が SQL の絞り込みへ届くかを見ていない**。供給元を定数へ戻しても緑のままだったため、**実 DB と実サービスを通す `internal/api/tag/scope_test.go` を新設して破壊確認 B の的にした**。⇒ **モックしたハンドラテストは「値が届いているか」の網にならない**
    5. **★取り込みが既存コンボを更新する経路は存在しない**（`DupAction` は `skip` / `setups_only` のみで、どちらも既存コンボ本体をスキップする）。⇒ 指示書 §5.1-22 後段・§3.3-13 が想定した手当ては**新規作成経路だけで足りた**
    6. **★`GET /api/auth/status` と `GET /api/users` の 2 本が起動時に増えた**。`password_enabled = false` かつ 1 人の環境でも飛ぶ。**§4.2-2「余計な問い合わせを増やさない」との関係で最小である**——前者は §4.1 が実効値で出し分けよと定めており、後者は `FR502`（1 人なら選択画面を出さない）の判定に件数が要るため。**いずれも保護対象外またはログイン後の 1 回だけで、画面表示は既存の `common.loading` と同じ**
    7. **★`migrations/000007` のヘッダは今回も否定形確認で当たったが、適用済みのため直せない**（`M22-01` 横断課題 2 と同じ対象）。ただし**本サブで実体が追いついた**（既定タグを利用者作成時に生成するようになった）。⇒ **ファイルの記述だけが恒久的に取り残される**。`M22-01` が提起した「陽性対照の差し替え」は、本サブでは `git show HEAD~4` の旧コメントを対照に使うことで解決した
    8. **指示書 v1.5.0 とチェックリスト v1.5.0 に不整合 6 件**（実装前に報告済み）——実査項目数が 10 と 13 で混在 ／ チェックリスト §9-24 の参照節が §4.5-15（正しくは §4.5-17） ／ 破壊確認 B の対象が §5.1-11・12 のみ（指示書は 11・12・17） ／ 上記 1 の衝突 ／ §2.1 成果物表に案 B の対象パッケージが未記載 ／ §5.1-22 の「取り込みが既存コンボを更新する経路」が不在。詳細は完了報告 §18
    9. **★レビューが「実装ミスによる既存機能の回帰」を 1 件見つけた**（往復 1 回目で解消）——**`internal/api/combo` が書き込み経路へ `userID` を一度も渡していなかった**。`toServiceCreateInput` / `toServiceUpdateMetadataInput` / `Materialize` のいずれも `UserID` を設定せず実行時は常に 0。⇒ 絞り込んだ `DELETE` が 0 行になり、続く `INSERT INTO combo_tags` が主キー衝突して **500**。**タグの付いたコンボを編集保存すると必ず落ちる**（パスワード無効・利用者 1 人でも＝最重要ゲート 2 違反）。**★緑だった理由が重要である**——サービス層のテストは入力を直接組み立てるため API 層の欠落を踏まず、API 層のテストは**サービスをモックしている**ため `UserID` を検証していなかった。**⇒ 破壊確認 C は SQL の形は守っていたが、HTTP の配線を見ていなかった**。実 DB と実サービスを HTTP から通す `internal/api/combo/scope_test.go` を新設して回帰を固定した
    10. **★「モックしたハンドラテスト＋実物のサービステスト」の組み合わせには、両者の境界に穴が残る**（上記 9 の一般化）。本サブでは `tag`（実物）・`preset`（id 固定）・`comboio`（モックが `userID` を捨てる）・`combo`（モック）で**4 経路のうち実際に配線を見ていたのは 1 つだけ**だった。**⇒ 値の供給元を差し替えるサブでは、経路ごとに「HTTP から実 DB まで」を 1 本ずつ通すこと**。レビュー後に 4 経路すべてへ置き直した
    11. **★`POST /api/auth/password` は検証子しか書かない**。有効化フラグ（`password_enabled`）は `PUT /api/config` の担当であり、**パスワードを決めただけでは入場ゲートは効かない**。初版はこれを配線しておらず、**パスワードを決めても何も起きない状態**だった（レビュー H-2）。⇒ 画面が 2 本を続けて呼ぶ形にした。**★順序が要る**——検証子が未設定のまま有効化すると `VAL-N03` が 422 で拒否する
    12. **★E2E のフレーキーを 5 回の実測で確認した**——3 回は 128 passed、2 回は**別々の spec** が 1 件ずつ落ちた（`m18-03a` / `m20-05`）。いずれも `PUT /api/config` 等で**共有資源を書き換える spec** であり、followup `e2e-shared-global-resource-parallel` の型そのものである。**本サブの E2E は共有状態を一切書き換えていない**（`D-399 (1)` の形）が、**恒久策の選択が未着手であることが再確認された**
    13. **★指示書 v1.2.0〜v1.5.0 とチェックリスト、ボードの `D-402`〜`D-405` が repo に存在しない**（HEAD は v1.1.0 / D-401 まで）。製造はこれらを**セッション内で直接受け取って**作業した。**⇒ 本完了報告が引く節番号は、同期されるまで repo の指示書と対応しない**。次サブの前に設計卓が同期すること（レビュー M-6）

### M22-02 手動確認ラウンド: 開発者の実機確認と反映（2026-08-16）

- **結果**: 開発者が §7.1 の 5 項目を実施し、**指摘 6 件**（質問 2 件・要修正 4 件）。**要修正 4 件を同日反映**（`7649450`）。`pnpm test` **158 files・1471 tests passed**（基線 157 / 1462）／ `make e2e` **129 passed**（基線 128）／ `tsc --noEmit` 緑 ／ `go test ./...` **変更なし**。**★`internal/` ／ `cmd/` ／ `migrations/` ／ `docs/design/` ／ `go.mod` ／ `go.sum` の diff は 0 行**（サーバ・API 契約・DB を一切変えていない）。**消費マイグレーション なし ／ 消費 CHANGE 番号 なし**
- **報告**: 完了報告 `docs/progress/m22-02-completion-report.md` §22 ／ 設計伝達レポート `docs/handover/design-reports/20260816-m22-02-manual-check-design-exceptions.md`
- **★横断課題**:
    1. **★「パスワードが分からないとき」の案内に絶対パスを出す案は、設計・製造の双方が筋を外していた**。`CHANGE-113` §3.8 は「`<config.toml の実際のパス>` ＋ コピー」を描き、製造は「設定画面なら認証済みだから出せる」と提案したが、**開発者の裁定は「そもそも出さない——パスワードが分からない人は設定画面に入れない」**。⇒ **画面ごとに「その画面へ来られる人は誰か」を先に置くと、機能の要否がその場で決まる**。副次的に、未認証で読める `GET /api/auth/status` へ `C:\Users\<名前>\...` を載せる案も消えた
    2. **★「打ち直せば済む」は照合される入力欄には成立しない**（指摘 ④）。実装は現在パスワード欄に表示切替を持たせず、コメントで「揃えようとしないこと」とまで書いていたが、**打ち間違えたとき返るのは「いまのパスワードが違います」だけで、何を打ったか確かめる手段が無い**。⇒ **新規入力欄（打ち直せばよい）と照合される入力欄（合っているかを確かめたい）は要求が違う**
    3. **★「1 人運用の画面をいままでと変えない」は API だけの話ではなかった**（指摘 ⑤）。ヘッダの利用者表示は **2 人以上のときだけ出す**形にした。`FR502`（1 人なら選択画面を出さない）と同じ考え方であり、**既存 E2E が 1 人構成のため非回帰が自動的に成立する**という実利もあった。⇒ **最重要ゲート 2 の思想は、UI にも同じ形で当てはまる**
    4. **★製造が「設計書に無い UI 要素」を足した唯一の例**（⑤ のヘッダ表示）。開発者の直接指示によるものだが、`DES-005` §2 に記述が無く、**表示条件を書き残さないと次の担当が「常に出す」に直して 1 人運用の画面を変えてしまう**。⇒ 設計伝達レポート §1-4 で条件ごと明記した
    5. **★`Header.tsx` の `NAV_LINKS` は生の日本語リテラルのまま**（13 本）。本ラウンドで足した文字列は i18n を通したが、既存分は範囲外として触っていない。⇒ 未着手
    6. **★★パスワード忘れの復旧手順が成立していなかった**（開発者の追加の問いで判明。完了報告 §22-6）。`password_enabled = false` に戻しても **`password_hash` が残るため `PasswordSet()` は true のまま**で、設定画面は「変える」を出し、`SetPassword` が**忘れた当のパスワードを要求する**（`internal/service/auth/service.go:155` は `password_enabled` を見ない）。⇒ **`password_hash` の行も消して初めて成立する**。**★誤っていた記述は 3 か所——`CHANGE-113` §3.8 ／ `config.toml.example` のコメント ／ 本ラウンドで製造が書いた案内文。設計・実装・製造が独立に同じ思い込みを写していた**。裁定は「案内文だけ直す」（振る舞い側の直しは、無効中に `POST /api/auth/password` が無認証で通るため LAN の誰でも上書きできる状態を作る）。⇒ **「アプリからは復旧できないが、ファイルを編集できれば復旧できる」型の設計は、復旧手順を実際に 1 度通してみないと成立を確認できない**。文言のテストで固定した
    7. **★パスワード入力のバリデーションが実質ゼロである**（開発者が実機で「日本語入力が通る」ことを発見・2026-08-16）。実測すると検査は **`SetPassword` の `next == ""` だけ**で、長さ・文字種・正規化・前後の空白・本文サイズがすべて素通りする（`internal/service/auth/service.go:151` ／ `trim()` は auth 配下に 0 件 ／ `BodyLimit` 未導入）。**★最も重いのは正規化のゆれ（NFC / NFD）**——検証子は受け取ったバイト列に対して計算するため（`password.go:52`）、**決めた端末と入れる端末で正規化が違うと、正しく打っているのに永久に入れない。しかも症状は「パスワードが違います」だけで原因が分からない**。**「ほかの機器から開く」ことが目的のアプリでは、これは例外経路ではなく主経路である**。⇒ **製造単独では直せない**（`DES-006` §7 の VAL 採番と `DES-002` §8 の方針決定＝日本語を許すか・正規化するか・ASCII に絞るかが先。文字種の方針は `CLAUDE.md` §10「セキュリティ関連の自己判断」に当たる）。設計伝達レポート §4-15 / §4.1 に案 4 つと実測を添えて起票を依頼した

### M22-03: 楽観排他の実効化（版の突き合わせを固定し、契約を 1 つに揃える）（2026-08-16）

- **結果**: `go test ./...` **52 パッケージすべて ok（FAIL 0）** ／ `pnpm test` **158 files・1474 tests passed** ／ `make e2e` **133 passed（failed 0）**。**消費マイグレーション 0 本**（`D-394` のとおり。`migrations/` の diff 0 行）／ **消費 CHANGE 番号 なし**（既存 `CHANGE-114` に紐づく。「次に採番する番号」＝`115` は不変）。**確定事項**——エラーコードを **`version_conflict`** に統一（`combos` 系の総称 `conflict` を `setups` 側へ揃えた＝片方だけ動かす）／ `model.ErrorCodeVersionConflict` を新設 ／ `ComboEditor` の `version: 0` フォールバックを**型で不在を表せなくする形**で除去（既定値の差し替えではない）／ **38 経路（DB へ書くもの 31 件）を §1.3 の線引きで判定し、「対象なのに版を上げていない」経路は 0 件**。**★本番コードの差分は 4 ファイル・実質 40 行未満で、残りはすべてテストである**（「固定する」サブであることの帰結）
- **報告**: 完了報告 `docs/progress/m22-03-completion-report.md` ／ レビュー `docs/progress/m22-03-review.md`
- **★横断課題**:
    1. **★破壊確認 B が 1 回目に空振りした。そしてそれが本サブ最大の発見である**——ハンドラ層 3 本の期待値に `model.ErrorCodeVersionConflict` を使っていたため、**定数の値を変えるとテストの期待値も一緒に動き、通信の契約が変わったことを検出できなかった**。**⇒ 応答本文のコードは定数参照ではなくリテラルで固定すること**。本番コードが定数を使うことと、テストがリテラルで固定することは**両立させるべき別の要求**である（前者は散在の防止、後者は契約の固定）。破壊確認を回さなければ「テストは緑・契約だけ変わる」状態で完了していた
    2. **★破壊確認 A でハンドラ層テストが赤にならなかった。代わりに守っていたのは repository / service の実 DB テストと E2E である**（`SUPP-001` §5.5 (10′)）。ハンドラ層は `mockService` を使うため実 SQL を通らず、**版の突き合わせはそもそもハンドラ層の関心ではない**——層の切り分けとして正しい状態であり「テストが弱い」ではない。**⇒ ただし E2E を置いていなければ「ハンドラ層が緑だから守られている」と読み違える余地が残った**。E2E 3 本が赤くなったことで、外せば利用者の操作が実際に通ることが示された。**M22-02 横断課題 9/10 の「モックしたハンドラテストは配線の網にならない」と同じ面である**
    3. **★指示書の実測値が 2 か所で古かった**（`E-56` の型）。**(a) 非 GET ルート「33 経路（DB へ書くもの 28 件）」→ HEAD では 38 / 30**（`M22-01` / `M22-02` が `users` 2 本・`auth` 3 本を足したため）。開発者裁定で HEAD の実測 38 件を判定対象とした。**(b) `recipe_cache` の「3 本」→ 実測 6 本**（`combos` 側 3 本 ＋ **`setups` 側 3 本**）。**⇒ `DES-003` への明記は両表について書く必要がある**。**★先行サブが as-built でルートを増やすと、後続サブの指示書に書かれた「全数」は着手時点で失効している**
    4. **★`DELETE /api/tags/:id` は `combo_tags` を `ON DELETE CASCADE` で消すため、「コンボに付いているタグ」が `combos.version` を上げずに変わる**。判定は §1.3 の線引きで「対象外」に収まる（ルート自身は `tags` にしか書かない）ため §9.3-4 の停止条件には当たらないが、**塞ぐ／塞がないは「上げる経路を増やす」判断であり設計卓の手番**。塞ぐとタグ削除のたびにそのタグが付いた全コンボの版が上がる。`FR013` によりタグ削除は作成者のみが行えるため実害の窓は狭い
    5. **★`CHANGE-114` 通知書のステータス行が実態と食い違っていた**——「起票（未承認・未反映）／承認者＝開発者（承認待ち）」のまま。**開発者は本セッションで「承認済み。設計卓の更新漏れ」と回答**し、作業はブロックしないとの裁定。**先行 2 サブ（`CHANGE-112` / `CHANGE-113`）は着手時点で通知書が更新されていたため本件だけが例外**。⇒ 通知書とボード §1.6 の M22-03 行の CHANGE 欄を設計卓が更新すること。**★指示書メタ表が「承認済みであること」を着手前ゲートにしている以上、通知書の更新漏れは着手判断を止めうる**
    6. **★エラーコードの集中定義が「版不一致 1 種類だけ定数、残り 10 コードは生リテラル」という中途の状態にある**。本サブが触る 3 箇所に限って定数化した（無関係な差分を増やさないため）。**⇒ 次に同じ不整合が起きうる面はまだ残っている**。409 を返すコードだけで実測 **10 種**（`alias_conflict` / `preset_name_duplicate` / `preset_limit_exceeded` / `preset_in_use_by_config` / `tag_name_duplicate` / `tag_in_use` / `duplicate_setup` / `combo_not_in_trash` / `rush_variant_exists` / `user_name_duplicate`）
    7. **★`scripts/check-md-emphasis.sh` の自己検査が「未実行」で NG になっていた**——`markdown-it-py` が未導入の環境だったため。**★スクリプトは緑を返さず非ゼロ終了する設計であり、正しく動いていた**（`check-artifact-integrity.sh` が拾った）。`pip install markdown-it-py` で解消。**⇒ `e2e-requires-pnpm-install-on-clean-clone` と同型の「クリーンな環境で検査が回らない」型がもう 1 件ある**
    8. **★レビューが「結論は当たっているが導出が実装を見ていない」型を 2 件見つけた**（高2・低9。往復 1 回で解消）——**`PUT /api/config` を「DB を書かない」と根拠づけていたが、`defaults.preset_id` の変更で `RecomputePresetCache` が走り `recipe_cache` へ書く**（`CHANGE-102` / `M20-05` の as-built）。判定「対象外」は `recipe_cache` が線引きの対象外であるため変わらないが、根拠は「書かない」ではなく「書くのは `recipe_cache` 列だけ」である。**⇒ 指示書 §4.2-4 が根拠を経路ごとに 1 行求めているのは、まさにこの型を防ぐためである**。**★判定表は「結論」ではなく「導出」を検査される**
    9. **★`PUT /api/combos/:id` に負けた側は 409 ではなく 404 を受け取る**（レビュー高3）。`PUT` は旧行を論理削除して新 id で採番し直すため、旧 id を握っていた文脈の `PATCH` は「`deleted_at IS NULL` の行が 0 件」となり `ErrNotFound` になる。**⇒ 「版不一致は 409 ＋ `version_conflict`」という契約の実装上の例外であり、`M22-04` が作る「他の人が編集した」体験の前提に直結する**（キー変更編集に負けた側には 409 の導線が出ない）。**実装は変更していない**——旧行はもう存在しないため 404 が正しい
    10. **★E2E の flaky が 2 回・別々の spec で出た**（1 回目＝`m18-03b-materialize` の `POST /api/combo-punishes` が 500 ／ 取り込み後の最終実行＝`m17-05c-pdf-pagination` の UI 表示）。**いずれもリトライで緑・failed は 0 件**。**★flaky になる spec が実行のたびに変わることが本サブでも再現した**——`M22-02` 横断課題 12 の実測（5 回中 2 回・別々の spec）と一致し、followup `e2e-shared-global-resource-parallel` の型そのものである。**本サブが触った 4 ファイルはどちらの経路も通らない**ため無関係と判断した。**⇒ 恒久策は依然として未着手であり、3 サブ連続で観測されている**

### M22-04: 競合したときの利用者体験（409 の見せ方・編集を失わせない導線）（2026-08-16）

- **結果**: `go test ./...` **52 パッケージ ok（FAIL 0。ほかに no test files 8 件）** ／ `pnpm test` **162 files・1538 tests passed** ／ `make e2e` **135 passed（failed 0 / flaky 1）**。**消費マイグレーション 0 本**（`migrations/` の diff 0 行。次に払い出す番号は `000078` で不変）／ **消費 CHANGE 番号 なし**（既存 `CHANGE-115` に紐づく）。**★`internal/` の diff は 0 行**（本サブは画面のサブである）。**確定事項**——**§4.4 は案 (A)**〔応答本文は `code` と `message` だけで `details` が無い〕⇒ **上書きの道は出さない** ／ 判定を `web/src/features/combo/saveError.ts` の `classifySaveError` 1 本へ集約し、**ステータスではなくエラーコードで分岐** ／ 競合モーダル `web/src/components/ConflictDialog.tsx` を新設（`AlertDialogContent` 経由のため `M21-07` の物理入力抑止に自動参加）／ **404（キー変更編集の負け側）を 409 と同じモーダルへ寄せた**〔導線は「閉じる」のみ・文言は作り直し／削除を**区別しない**〕 ／ **`duplicate_setup` を版不一致から分離**（`D-416`）
- **報告**: 完了報告 `docs/progress/m22-04-completion-report.md` ／ レビュー `docs/progress/m22-04-review.md`
- **★横断課題**:
    1. **★着手前実査で指示書の前提が 2 件外れ、設計卓の裁定で指示書が v1.4.0 へ改訂された（`D-416`）**。**(a) `version` を送る画面は 3 つではなく 4 つ**——指示書 §3.3-4 が「3 経路以外に版を送る画面が無いこと」と書き、**ルートの本数と画面の数を同一視していた**。実体は `ComboEditor`（PATCH / PUT）・`SetupEditorPage`・**`PromoteToFinalButton.tsx:49`**・**`useUpdateMyComboStatus.ts:23`** の 4 つ。**(b) `duplicate_setup` が版不一致の文言で表示されていた**（下記 2）。**⇒ 「N 経路」と書かれた数字は、経路と画面のどちらを数えたものかを実査で確かめること**
    2. **★最重要ゲート 2 が名指しした取り違えが、既存挙動として現に在った**——`web/src/features/setup/errors.ts:26` が `err.status === 409` だけで判定しており、**同一レシピ重複（`duplicate_setup`）が「他のタブで更新されています。ページを再読み込みしてやり直してください。」と版不一致の文言で出ていた**。`M22-03` が「409 の見せ方は `M22-04` の担当」として意図的にコード分岐を足さなかった帰結であり、**引き継ぎとしては正しいが、その間ずっと利用者には誤った文言が出ていた**。⇒ 本サブで分離。**巻き込まれていた他の 409 コードは実測 0 件**（セットプレイ系ルートが返す 409 は `version_conflict` と `duplicate_setup` の 2 種類だけ＝`internal/api/setup/handler.go:56/194/201`）
    3. **★`errors.test.ts` の主張を反転させた**（`Header.test.tsx` / `D-308` と同じ扱い）。旧主張「409 の分類はエラーコード文字列に依存しない」は `M22-03` の線引きを守るものだったが、**`M22-04` でその線引き自体が動いた**。**期待値を緩めるのではなく主張を作り替えた**。**⇒ 「前サブが意図して置いた主張」は、後サブで無効化されうる。テストのコメントに置いた理由が、反転の可否を判断する材料になった**
    4. **★破壊確認 A が 1 回目に空振りし、その原因はテストの主張が鈍かったことだった**——「レシピ(ステップ)も消えない」を `件数 === 1` で主張していたが、**初期値へ戻す実装では件数が変わらないため、リセットを検出できない**。**何かが代わりに守っていたのではなく、主張そのものが無力だった**（`SUPP-001` §5.5 (10′) の「別の機構が守っていた」型ではない）。⇒ 検出はキー項目でない `memo` / `damage` の 2 本が受け持つ形へ作り替え、件数の主張は「空にならない」という**別の失敗モードの網**として残した。**★「リセット」と「クリア」は別の失敗モードであり、1 つの主張で両方は見られない**
    5. **★フォームのテストで入力を作るとき、キー項目を触ると経路が変わる**——コンボ編集でステップを足すと `hasKeyChanges` が真になり、**PATCH ではなく PUT 経路（再登録の確認ダイアログ）へ分岐する**。破壊確認 A の 1 回目はこれに気づかず 15 本を巻き込んで落とした。**⇒ PATCH 経路を検証するテストの入力は、キー項目（キャラ・始動技・状況・ステップ）を避けること**
    6. **★マイコンボ状態変更の「無言の失敗」は、裁定の基準では塞ぐ対象にならなかった**（§4.2-6 不発動）。`page.route` で 409 を注入して実際に失敗させたところ、**プルダウンの表示は元の値のまま**だった——`MyComboStatusSelect` が完全な制御コンポーネントで、`useUpdateMyComboStatus` が楽観更新を持たないため。**⇒ 「無言である」ことと「嘘をつく」ことは別である**。表示は「変わっていない」という真実を示しており、DB と一致している。followup `mycombo-status-update-fails-silently` へ回した
    7. **★`M22-08` との交差点は 4 点。並列は可だが `make e2e` の固定ポートが最初に踏む**——**(1) i18n が 1 ロケール 1 ファイル**（`web/src/locales/ja.json` / `en.json`。名前空間は交わらないが末尾追記だと衝突する ⇒ 本サブは `comboDetail` と `comboEditor` の間へ ja/en 同位置で入れた） ／ **(2) `progress-log.md` の末尾**（構造的に避けられない。マージ順を人間が握ること） ／ **(3) `make e2e` のポート 47390 / 5273 は worktree を分けても分かれない**（同一マシンで 2 本同時に回せない） ／ **(4) `components/ui/` は双方とも編集しない**。**★`ja.json` / `en.json` は元から名前順に並んでおらず、指示書 §4.6 の「名前順の位置へ入れる」は厳密には実行不能だった**（目的〔末尾衝突の回避〕は満たしている）
    8. **★`M22-overview.md:108` の CHANGE 欄が実態と食い違っている**（設計卓の手番）。`115`（★起票済・未反映）のままだが、**`CHANGE-115` は 2026-08-16 に承認済み**（`D-415`。通知書側は更新済み）。**★`M22-03` 横断課題 5 が `CHANGE-114` で報告したのとまったく同型である**——通知書だけが更新され、overview / ボード / registry が取り残される。**⇒ 2 サブ連続で同じ形で起きており、「承認したら写し先を全数直す」が運用として定着していない**
    9. **★`docs/process/m22-contract.md` v1.7.0 §3.3 に `M22-08` の行が無い**（設計卓の手番）。同節は「`M22-01` 〜 `M22-05` は直列必須」と書いたままで、`M22-08` は `D-408` / `D-409` で後から新設されたため表に載っていない。**⇒ `D-413` の並列許可は両サブの指示書メタ表にしか存在しない**。契約が「ズレ検出の基準」である以上、基準側が古いとズレを検出できない
    10. **★E2E の flaky が 4 サブ連続で観測された**（本サブ＝`m19-03-setup-results` の `POST /api/combos` が 500）。リトライで緑・failed は 0 件。**`M22-03` の `m18-03b-materialize`（`POST /api/combo-punishes` が 500）と同型**であり、followup `e2e-shared-global-resource-parallel` の型そのもの。**本サブの E2E は共有状態を書き換えていない**（`D-399 (1)`）ため打てる手が無い。**⇒ `M22-01` / `M22-02` / `M22-03` / `M22-04` の 4 サブ連続。恒久策は依然として未着手**

### M22-04（追補）: 404 の行き止まりを塞ぐ（§4.7・`D-417`）（2026-08-16）

- **結果**: `go test ./...` **52 パッケージ ok（FAIL 0。★`internal/` は無変更）** ／ `pnpm test` **163 files・1571 tests passed（追補前 1561・+10 本）** ／ `make e2e` **137 passed（failed 0 / flaky 0。追補前 136・+1＝シナリオ B''）**。**消費マイグレーション 0 本 ／ 消費 CHANGE 番号 なし**。**確定事項**——404 の競合モーダルへ **「この内容で新しく登録する」**〔2 段階・既存の `runCreate()` ＝ `POST /api/combos` を再利用〕と **「コンボ一覧へ」**〔2 段階〕を追加 ／ **2 段目の確認ダイアログは 3 操作で 1 つを共用**（`E-76`。既存 `conflict-dialog-reload-confirm` 系の test-id は改名せず） ／ **重複（`VAL-C02`）は既存の `DuplicateWarning` へ落とし、新しい見せ方を作らない** ／ **★破壊確認 C（404 の導線を落とす＝v1.4.0 の状態へ戻す）で赤 9 本**、撤去後 本番コード diff 0
- **報告**: 完了報告 `docs/progress/m22-04-completion-report.md` §15 ／ レビュー `docs/progress/m22-04-review.md`
- **★横断課題**:
    1. **★「導線が出ていること」を固定しても「そこから先へ進めること」は固定されない**——これが本サブ最大の教訓である。本体は「モーダルが出る」「ボタンが 2 つある」「404 では読み込み直す導線を出さない」まで主張し、**すべて正しく、すべて緑で、レビューも通した**。それでも利用者は行き止まりに入った。**⇒ 導線のテストは存在ではなく到達可能性を主張する**。追補では §5.1-15 を「POST が叩かれる」で止めず、**E2E で `GET /api/combos/<新 id>` の `memo` を突き合わせ、サーバに実際に行ができたところまで**見る形にした
    2. **★とくに危ないのは「出せない導線がある」と正しく判断したときである**。本体の「見る先が無い」「読み込み直す先が無い」はどちらも正しかった。**正しい消去法の結果として選択肢が 0 になったことに気づく仕組みが無かった**。⇒ チェックリスト v1.3.0 §1 が「到達可能性」を最重要ゲートの筆頭へ置いた形が正しい
    3. **★実査 §4.7.1 は「既に在るか」を見る形だった**——`buildCreatePayload()` と `runCreate()` が既に在り、`POST /api/combos` を叩く経路も成功後の遷移も揃っていた。**⇒ 追補の実装は「新しく作る」ではなく「既存の経路を別の入口から呼ぶ」だけで済んだ**。**★行き止まりを塞ぐコストは、行き止まりを作ったときの見積もりより小さいことがある**（本体で「旧行が無いから導線を出せない」と判断したとき、`POST` という別の出口を検討していなかった）
    4. **★完了報告の `go test` の件数が誤っていた**（本追補で是正）。「60 パッケージ ok」と書いていたが、実測は **`ok` が 52 行・`no test files` が 8 件で合計 60 パッケージ**である。**⇒ `E-125`〔コマンド自身の出力を転記する〕を守ったつもりで、要約する過程で数字の意味を取り違えた**。**★「転記」と「要約」は別である**。要約するなら、何を数えた値かを同じ文に書くこと
    5. **★2 段目の確認が 3 操作へ増えたとき、ダイアログを共用した**（読み込み直す／新しく登録する／一覧へ）。**別々に書くと必ずドリフトする**（`E-76`）。**★ただし test-id は操作ごとに分けた**——共用したのは実装であって契約ではない。**既存の `conflict-dialog-reload-confirm` 系を改名すると E2E とコンポーネントテストの回帰になる**（`DES-005` §6.8「既存の test-id を変更・削除しない」）
### M22-08: 入場まわりの仕上げ（パスワードの検証・ログアウトの導線・利用者の改名）（2026-08-16）

- **結果**: `go test ./...` **52 パッケージすべて ok（FAIL 0）** ／ `pnpm test` **162 files・1564 tests passed** ／ `make e2e` **145 passed（failed 0・flaky 0）**（**★追補後の値**）。**消費マイグレーション 0 本**（`migrations/` の diff 0 ファイル）／ **消費 CHANGE 番号 なし**（既存 `CHANGE-119` に紐づく。「次に採番する番号」は 4 か所とも不変）。**確定事項**——`VAL-N05`＝文字種〔印字可能な ASCII のみ・半角スペースを含む〕は **400 `password_charset_invalid`** ／ `VAL-N06`＝長さ〔前後の空白を除いて 4〜128〕は **400 `password_length_invalid`** ／ `VAL-N07`＝本文サイズは **`/api/auth/*` の 4 経路に限り 8KiB・413 `request_body_too_large`**。**★検査は「決めるとき」だけに掛け、照合には掛けていない**（破壊確認 A で赤を確認 → 復旧後 diff 0）。ログアウトは設定画面へ〔`passwordRequired` が true のときだけ出す〕、改名は `UserManagement` へ〔ヘッダの利用者表示が追随する〕。**★新規依存 0 件・`go.mod` / `go.sum` の diff 0。**
- **報告**: 完了報告 `docs/progress/m22-08-completion-report.md` ／ レビュー `docs/progress/m22-08-review.md`
- **★横断課題**:
    1. **★★指示書が示唆した実装手段が、別の完了条件と衝突した**。§4.6-3 は本文サイズの上限に「Echo はミドルウェアを持つ」と示唆していたが、**`echo/v4/middleware` は `golang.org/x/time/rate` を取り込むため、採ると `go.mod` / `go.sum` に新規モジュールが載る**——同じ指示書の §2.3・§7.3・§9.3-3 が禁じている。**⇒ 標準ライブラリの `net/http.MaxBytesReader` へ寄せて解決した**（依存 0・応答封筒も本プロジェクト形式に揃う）。**★「標準の仕組みを使え」と「依存を増やすな」は、フレームワークのサブパッケージでは両立しないことがある**——`echo/v4` 本体が依存グラフに居ても、**サブパッケージを import した瞬間に新しいモジュールが増える**。**⇒ 指示書が特定の仕組みを名指しするときは、その import が依存グラフへ何を足すかまで確かめてから書くこと。**
    2. **★`DES-005` に、`CHANGE-119` の反映射程から外れる食い違いが 1 件ある**（完了報告 §9-3 の差分 5）。**§4.1 ヘッダの表**が「ユーザー表示 ／ 現在のユーザー名表示、**ログアウト（複数ユーザー時のみ）**」と書いており、as-built〔**設定画面** ／ **`passwordRequired` が true のときだけ**〕と **置き場・表示条件・利用者表示との関係の 3 点で食い違う**。**`CHANGE-119` §2-g は §5.16 への追記しか書いていないため、反映しても §4.1 は取り残される。** ⇒ **放置すると次の担当が「ログアウトはヘッダに在るはずだ」と読んで二重に作る。** 設計卓は反映時に §4.1 も併せて直すこと。**★否定形確認の走査キーワードでは「失効」として当たらない形であり、目視でしか見つからなかった**——**「無い」と書いてある記述だけでなく、「別の場所に在る」と書いてある記述も失効しうる。**
    3. **★破壊確認 A で既存テストも赤くなったが、それは網ではなかった**。`TestService_Login_IssuesDistinctSessions` と `TestService_ConcurrentAccess` が赤くなったのは、**fixture の `"pw"` がたまたま下限 4 文字を下回っていた**ためである。パスワードを 4 文字以上に直せば緑のまま通る。**⇒ 締め出しを実際に検出しているのは本サブが新設した 2 本だけである。** **★「破壊確認で N 本赤くなった」を網の厚みと読み違えないこと**——**赤くなった理由を 1 本ずつ確かめると、偶然の当たりが混じる。**
    4. **★画面側の検査を足すと、既存テストの fixture が「値として無効」になる**（完了報告 §15-1）。`PasswordForms.test.tsx` の 2 本が `newPassword: "new"`（3 文字）を使っており、**検査が正しく効いた結果として赤くなった**。**⇒ 検査を緩めず fixture を直すのが正しい**が、**「自分の変更でテストが赤くなった」ときに、実装の欠陥か fixture の失効かを毎回切り分ける必要がある。** 本件は後者だった。**★`currentPassword: "old"`（3 文字）はそのまま残した**——現在欄に検査が掛からないことを既存テストが兼ねて固定する形になり、網が 1 本増えた。
    5. **★並列相手（`M22-04`）は着手時点で走っていなかった**（ボード §1.6 が「投入待機中」・ブランチ 0 件・`docs/progress/m22-04*` 0 件）。**交差点の規律は前提として守った**が、**実際の突合はできていない**。**★`make e2e` の固定ポートは既定では衝突する**——`playwright.config.ts` は `config.toml` の `[server].port` からオフセットを導出するものの、`make e2e` は `config.toml` 不在時に `config.toml.example`（`port = 47318` 固定）をコピーするため、**どの worktree も同じ 47388 / 5271 に落ちる**。**⇒ 回避策は「その worktree の `config.toml` の `port` をずらす」の 1 行である。** 同一マシンで 2 本流すときはこれが要る。
    7. **★クリーンな環境で検査が回らない型を、本サブでも 2 件とも踏んだ**（`web/node_modules` 不在 ／ `markdown-it-py` 未導入）。**`M22-03` に続いて 2 サブ連続である**（followup `e2e-requires-pnpm-install-on-clean-clone`）。**⇒ 恒久策は依然として未着手であり、着手のたびに同じ 2 コマンドを打っている。**

    7. **★★開発者の実機確認のあとに要望が 2 件入り、うち 1 件が承認済み CHANGE の「恒久の規則」を部分的に覆した**（追補・2026-08-16。完了報告 §9-4）。**非 ASCII をログイン欄でも入力段階で落とす**という要望であり、`CHANGE-119` §2-b の「照合には掛けない・**移行の都合ではなく恒久の規則**」と正面から衝突する。**★開発者の裁定根拠は「リリース前だから既存パスワードは重要でない」であり、これは §2-b が挙げる 2 つの理由のうち①だけを解除する**——②「将来、検査の内容を変えたときも同じ問題が起きる」は残る。**⇒ ②は実装側の歯止めで潰した**〔落とすのは非 ASCII だけ・長さには連動させない ／ サーバ側は 1 行も変えない（`internal/` の diff 0）／ 入力補助と照合の検査を doc コメントで線引き〕。**★「開発者が裁定で覆した」で終わらせず、覆された規則が挙げていた理由を 1 つずつ数え直すと、残っている理由が見つかる。**
    8. **★`type="password"` に頼る設計は、表示/マスクの切替えと両立しない**（追補の診断）。日本語が入っていたのは「決めるとき」の欄だけで、**理由は表示既定（`D-396`）により `type="text"` になっていたから**である。**★IME をページ側から無効化する標準の手段は存在しない**——`ime-mode` は非標準で Firefox も 2021 年に削除済み、Chrome / Safari は元から未対応。**⇒「パスワード欄だから IME は無効になるはず」という前提はブラウザ任せであり、表示切替を持つ画面では成立しない。** 確実に効くのは値そのものを濾す方法だけである。
    9. **★IME の変換中に濾すと未確定文字列が壊れる。** `onCompositionStart` / `onCompositionEnd` で変換中かを **ref** に持ち（state だと同じイベントターン内で読めない）、**変換中は素通し・確定時に落とす**形にした。**★`InputEvent.isComposing` は採らなかった**——ブラウザ差が大きく、**jsdom では `fireEvent` の init に載せても `nativeEvent` へ伝わらない**（実測。プローブで確認）ため、テストで固定できない。**⇒ 「テストで固定できない実装」は、その時点で選択肢から外れる。**
    10. **★入力段階で落とすと、それまで書いた検査・文言・テストが「到達しない防御」に変わる**（追補）。`validateNewPassword` の `charset` 分岐と `errorCharset` の文言は、画面からは到達しなくなった。**残す判断をしたうえで、doc コメントへ「到達しない防御である。デッドコードとして消さないこと」と明記した**——サーバ側（`VAL-N05`）も同じ理由で弾くため、後ろ盾として要る。**★同型の扱いを本サブ内で 2 度行っている**（`user.rename.empty` の空名分岐が先例）。

### M22-05: CORS / CSRF の境界（LAN の他端末を塞がずに、設定変更系を守る）（2026-08-16）

- **結果**: `go vet ./...` **緑** ／ `go test ./...` **52 パッケージ ok（FAIL 0）** ／ `pnpm test` **167 files・1664 tests passed（着手前と同数）** ／ `pnpm lint`（`tsc --noEmit`）**緑** ／ `make e2e` **149 passed（flaky 0・着手前ベースラインと同数）** ／ **★開発者の実機確認（§7.1・`D-398`）実施済み・合格**（2026-08-17。スマートフォンからコンボ保存 ＋ セットプレイ登録）。**消費マイグレーション 0 本 ／ 消費 CHANGE 番号 なし**（既存 `CHANGE-116` に紐づく。「次に採番する番号」は 4 か所とも不変）。**確定事項**——**方式は案 A**（`D-423`）で、**`internal/` の CSRF 差分は 0・許可 Origin も 1 文字も変えていない**。実際に行ったのは (1) 撤回された補助対策 `X-Requested-With` の**フロント 6 経路からの撤去**、(2) 境界の契約テスト新設（`boundary_test.go` **10 本** ＋ `buildAllowedOrigins` **4 本**＝従来 0 本）、(3) `DES-002` §4.4 と as-built の差の全数確定（**既存記述への差 3 件 ＋ 書き足しが要る as-built 10 件**）。**★破壊確認 A で §5.1-3 が赤・§5.1-1／§5.1-2 は緑のまま**（＝締めすぎていない証拠）。復旧後 `cors.go` の diff は コメントのみ。
- **報告**: 完了報告 `docs/progress/m22-05-completion-report.md` ／ レビュー `docs/progress/m22-05-review.md`
- **★横断課題**:
    1. **★開発者の実機確認（§7.1・`D-398`）は 2026-08-17 に実施され合格した**（完了報告 §12）。「スマートフォンから開いてコンボを 1 つ保存できる」の 1 項目に加え、**セットプレイの登録も通った**（要求範囲外の追加確認）。**★これは主張を 1 段強めている**——セットプレイは `internal/api/setup/routes.go` の非 GET 経路を通るため、**登録ファイルの異なる 2 系統が LAN 端末から通った**ことになり、「その 1 経路がたまたま通った」possibility が消える。**⇒ チェックリスト §9-3 の重大は解消。** 加えて**クラウド実行環境では lan モードの起動自体ができない**——非ループバックが `192.0.2.2`（RFC 5737 の TEST-NET-1）1 本のみで、`netutil.IsPrivateIPv4` が正しく弾くため `SelectPrimaryLANIP` が `ErrNoLANIP` を返し起動が中止される。**★これは M22-06（QR コード）にも同じ形で効く**——代表 LAN IP を要する機能はクラウド側で実測できない。設計卓は M22-06 の指示書へ、この環境制約を前提として書くこと。**★本サブで実物の代表 LAN IP に対して `buildAllowedOrigins` が働くことを確かめたのは、この手動確認だけである**（Go テスト側は許可リストを注入しており、`lan` モードの分岐は skip されている）。
    2. **★指示書が引いていた実測値が 2 つとも陳腐化していた**（followup `instruction-total-counts-stale-at-start` の 4 例目）。§1.2 の「フロントは `PUT /api/config` の 1 経路にだけ `X-Requested-With` を付与」は**実測 6 経路**（`M22-01` が `authApi.ts` へ、`M22-02` が `userApi.ts` へ「configApi と同じ」というコメント付きで複製していた）。非 GET ルート数も **41**（`/api/auth/*` を除くと 38）。**★数字そのものより、増え方が示唆的である**——**半分だけ実装された設計（付ける側だけ在り、検証する側が無い）は、copy-paste で静かに増える。** 検証が無いため増えても何も起きず、`followup csrf-design-vs-implementation-gap` として 2 年近く残っていた。
    3. **★「締めない」が正解でありうる設計判断を、実測で裏づける形が要る**。本サブは境界を 1 か所も締めなかったが、その根拠は「**本アプリにクロスオリジン経路が存在しない**」という実測である——本番（embed 配信）・dev（Vite proxy・`API_BASE=""`）・E2E・スマートフォンのすべてが同一オリジンであり、ブラウザは同一オリジン要求に CORS を適用せずプリフライトも飛ばない。**★とくに重要なのは、いま dev と E2E が動いているのが「許可外 Origin でも `next(c)` へ通す」現行実装のおかげだという点である**——Vite proxy は `changeOrigin: false` で `Origin: http://localhost:5173` を転送するが、`buildAllowedOrigins` は `:5173` を一切生成しない。**⇒ 「CORS を厳格化する」という一見無害な変更が、開発環境と E2E を同時に壊す。** 次に §4.4 を触る担当への警告として残す。
    4. **★E2E の flaky が 5 サブ連続で観測された**（本サブ＝`m18-03a-punish-mylist.spec.ts:268`。**レビュー取り込み前の 1 回のみ**）。`M22-01` / `M22-02` / `M22-03` / `M22-04` に続く。**★ただし本サブでは再現しなかった**——個別実行で緑（3/3）、着手前ベースラインで緑（149 passed）、**取り込み後の一括実行でも緑（149 passed・flaky 0）**。⇒ 本サブの変更とは無関係であり、**一括実行時にだけ再現性なく出る**。**followup `e2e-shared-global-resource-parallel` の恒久策は依然として未着手であり、5 サブ連続で同じ報告を書いている。**
    5. **★個別実行で切り分けるときは `PW_EXECUTABLE_PATH` を明示すること**（本サブで 1 度誤った赤を踏んだ）。`make e2e` は `PW_EXECUTABLE_PATH=/opt/pw-browsers/chromium` を設定してから `pnpm e2e` を呼ぶ（Makefile:84,95-104）が、`pnpm exec playwright test` を直接叩くとその env が渡らず、**既定の headless shell（未導入）を探して `browserType.launch: Executable doesn't exist` で落ちる**。**⇒ テストの失敗に見えるが環境の問題である。** flaky の切り分け手順としてここに残す。
    6. **★クリーンな環境で検査が回らない型を、本サブでも 2 件とも踏んだ**（`web/node_modules` 不在 ／ `markdown-it-py` 未導入）。**`M22-03` / `M22-08` に続いて 3 サブ連続**。`markdown-it-py` に至っては `M22-01` §4-5 から数えて **5 回目の再発**である。**⇒ 恒久策は依然として未着手。**
    7. **★`DES-002` §4.4 の反映で、§4.4 に「記述が無い」as-built が 10 件ある**（完了報告 §8-2）。設計卓が `CHANGE-116` を反映するとき、既存記述の書き換え 3 件だけでは足りない。**とくに #5・#6〔許可外 Origin をサーバ側でブロックしない。それは意図した設計であり、`curl` 経路と dev/E2E を守っている〕を書かないと、次の担当が「ブロックしていないのは実装漏れだ」と読んで締めに行く**——本サブが実測で「締めると壊れる」と確かめた当のものである。
    8. **★ミドルウェア列の順序を、実組立で検査できる形になっていない**（レビュー指摘・中-3。完了報告 §13.5）。本サブの契約テストは本番と同じ順序〔RequestID → Logger → CORS → Auth〕を**テスト内で再構成**しており、`cmd/combomgr/main.go:285-296` の実組立そのものは見ていない。**⇒ 誰かが Auth を CORS より前へ動かしても全テストが緑のまま通る**——そしてその壊れ方は「プリフライトが 401 になる」形で現れるため、**同一オリジンの主経路では 1 度も観測されない**（プリフライトが飛ばないため）。**★本サブで直さなかった理由**——実組立を検査するにはルータ組立を関数として切り出す必要があり、指示書 §2.2-1（認証ミドルウェアと保護対象の経路の列は `M22-01` の as-built）に抵触しうる。**⇒ 次にルータ組立を触るサブで検討すること。**

### M22-07: 取込の別名辞書の充実（`G-14b` の残り半分）（2026-08-18）

- **結果**: `go test ./...` **52 パッケージ ok（FAIL 0）** ／ `pnpm test` **167 files・1664 tests passed** ／ `make e2e` **149 passed** ／ 常設検査 5 本すべて緑（`check-artifact-integrity.sh` は `markdown-it-py` 導入後に違反なし）。**消費マイグレーション 0 本**（`000078` は**未消費**。ボード §2.2・registry §1 とも更新不要） ／ **消費 CHANGE 番号 なし**。**★確定事項——「増やす」ことができなかった。** 理由は 2 段ある。**(1) 制約が塞ぐぶん**＝`preset_aliases` は `UNIQUE (preset_id, move_id)`（`DES-003` §3.9 制約①「1 技 1 表記」）を持ち、SA / CA の **96 技は全数が `official_ja_move` に別名を持つ**ため、`SA1` を 2 本目の別名行として足せない。**(2) 規約が禁じるぶん**＝`numeric` / `srk` に空きがある **30 技は 14 の (キャラ, SA 番号) 組に属し、組サイズ 1 の空き枠は 0** である。**★制約②は塞いでいない**（`(preset_id, character_id, alias_text)` であり 1 組 1 行なら通る。空きが 1 技だけの組が 6 ある）が、**1 技だけへ素の SA 番号を与えると `DES-004` §5.5 が「両方落とす」と定めた組を 1 件に確定させる**ため入れてはならない。**空いた理由も単一原因ではない**（生成器の `unfilledReason` 別で `derived` 17 / `collision` 13）。**⇒ 入れてよい行は 0 行。** **開発者裁定（2026-08-18・Plan Mode 提示時）により、本サブは測定・分類・報告までで閉じ、投入方式は設計卓へ返す。** 成果は **(1) 基準値の実測**〔母集合 X＝(キャラ, SA 番号) **68 組が全数未解決** ／ 母集合 Y＝既存 **4286 表記が全数 1 件で解決**〕、**(2) (a)/(b) の全数分類**〔(a) 導ける＝68 組・うち投入可 **53** / 衝突 **15** ／ (b) 導けない＝**747 技・値は 0 技**〕、**(3) 契約テスト 2 本の新設**。**3 数値は (a) 0 / (b) 0 / (c) 0**（投入 0 行のため）。
- **報告**: 完了報告 `docs/progress/m22-07-completion-report.md` ／ レビュー `docs/progress/m22-07-review.md`
- **★横断課題**:
    1. **★「投入可能な行は 0 行」の根拠を、レビュー（高-1）で是正した。** 当初は「空き枠 30 も制約②で再衝突する」と書いたが**誤り**である——**制約②は 1 組 1 行なら通る**（空きが 1 技だけの組が 6 ある）。**塞いでいるのは制約ではなく `DES-004` §5.5 の規約である。** **★結論（入れてよい行は 0 行）は変わらない**が、**設計卓が投入方式 A / B / C を裁定する前提が変わる**——「制約が塞いでいる」と「規約が禁じている」では採るべき案が違いうる（例＝C 案「制約①の撤回」は、②も塞いでいるという前提では過大に見える）。**★誤りの発生経路は「件数をコメントにだけ書き、assert していなかった」ことである**（`E-136`）。**⇒ 是正として `TestM2207_EmptySlotsAreNotUsableForSANumbers` / `TestM2207_EmptySlotReasonsAreNotSingleCause` を新設し、空き枠の性質（30 / 14 組 / 空き 1 技の組 6 / **組サイズ 1 の空き枠 0**）と理由の内訳（`derived` 17 / `collision` 13）を assert の正本にした。**
    2. **★`CHANGE-118` の前提が成立しなかった。** 同通知書メタ表は「**★スキーマ変更 0 件（新テーブル・新列・制約追加なし。★既存の `preset_aliases` へ行を増やすだけである）**」と明記しているが、**制約①により行を増やせない。** **⇒ 設計卓は同通知書自身の改訂が要る**（メタ表・§3 リスク表・`DES-004` §5.7 への「1 技 1 表記であり同義語を持てない」の明記）。**★これを書かないと、次に辞書を増やす担当が本サブと同じ実査をやり直す。**
    3. **★制約①は M17-04 の時点で調べてあったが、必要な場面で引かれなかった。** `followup-backlog.md` の `G-14b` 行は「**【M20 の要件】`preset_aliases` に `alias_text` の一意制約は無い**（UNIQUE は `(preset_id, move_id)` のみ＝M17-04 が実スキーマで確認）」と**自ら記録している**。**⇒ 「調べていなかった」型ではなく「調べた結果が、それを使うべきサブの起票時に突合されなかった」型である。** followup の当該行に書かれた実測は、起票時のチェック対象になっていない。
    4. **★投入方式は 3 案とも設計判断であり、製造の手番ではない**（完了報告 §7）。**A＝逆引き専用の 4 枚目の組み込みプリセット**（`DES-004` §3.1 の改訂・管理 UI にほぼ空のプリセットが 1 枚出る）／**B＝逆引き専用の別テーブル**（スキーマ変更＝開発者承認事項）／**C＝制約①の撤回**（★`findAliasSQL` は `ORDER BY` も `LIMIT` も持たないため、代表行を選ぶ規約が同時に要る＝`DES-004` §5 に触れるため契約 F-2 の対象）。**★どの案でも 15 組は入らない**（`DES-004` §5.5 が衝突組を両方落とすため）。
    5. **★(b) は「値を決める」だけでは足りない。** 疎通確認で観測——guile の公式別名は `弱ソニックブーム` であり、利用者が書く `ソニックブーム` は**強度を含まないため弱／中／強／OD の 4 技に当たり、通称を与えても一意には定まらない。** **⇒ (b) の設計論点は「どの粒度の技へ結びつけるか」を含む。** followup `character-nickname-aliases-need-per-wave-human-input`（`M23` 候補）へ引き継ぐ。
    6. **★次のキャラ波での落ち方は変わっていない**（`DES-004` §5.4 の注記どおり）。**新キャラだけエイリアスが空になり、フォールバックで `official_ja_move` の日本語技名が出る。画面は壊れず、テストも緑。人が見る以外に発見経路が無い。** **★本サブが増やすはずだったぶんも同じ落ち方をする。** `character_data/seed-progress.md` へは**追記していない**——本サブが新しい生成規則を 1 つも作っていないため（裁定後に投入するなら、そのときに 1 行足すこと）。
    6. **★クリーンな環境で検査が回らない型を、本サブでも 2 件とも踏んだ**（`web/node_modules` 不在 ／ `markdown-it-py` 未導入）。**`M22-03` / `M22-08` / `M22-05` に続いて 4 サブ連続**、`markdown-it-py` は **6 回目の再発**である（`D-435` が恒久策を改善レーンへ割り当て済み・未着手）。**★ただし `check-md-emphasis.sh` は依存欠落時に緑を返さず「未実行」として非ゼロ終了しており、機構としては正しく動いていた。**

### M22-07b: SA 番号の逆引きを規則で解く（案 E・`M22-07` の続き）（2026-08-18）

- **結果**: `go test ./...` **53 パッケージ ok（FAIL 0）** ／ `pnpm test` **167 files・1664 tests passed** ／ `make e2e` **149 passed**（2 回目・1 回目は既知の flaky 1 件） ／ 常設検査 5 本すべて緑。**消費マイグレーション 0 本**（`000078` は**未消費**） ／ **スキーマ変更 0 件** ／ **消費 CHANGE 番号 なし**。**★確定事項——SA 番号が辞書に 1 行も足さずに解決するようになった。** `preset_aliases` の制約①（1 技 1 表記）で `M22-07` が投入 0 行に終わった問題を、**辞書ではなく規則**で解いた（開発者裁定＝案 E・**D-442**）。**母集合 X 76 通り → 確定 53 / 候補どまり 15 / 該当なし 8**（`M22-07` 時点は 確定 0）。**3 数値は (a) 0 / (b) 0 / (c) 53。** 実装は **(1) `internal/sanumber` を新設して SA / CA 番号の導出規則を 1 か所へ集約**（消費者＝`seedgen` の層 A 注記 と `aliasindex` の第 3 段。`seedgen` の非公開 `saPattern` を移設）、**(2) `aliasindex.Lookup` を早期 return の 3 段構えにし、前 2 段が 1 件でも返したら第 3 段を引かない形にした**。**★多義 15 組は捨てず候補として返る**（`DES-004` §5.0.2 規約 1）。**★技通称は `D-443` で「いったん非対応・将来課題」。案 B の器も作っていない。**
- **報告**: 完了報告 `docs/progress/m22-07b-completion-report.md` ／ レビュー `docs/progress/m22-07b-review.md`
- **★横断課題**:
    1. **★破壊確認 A で `M22-07` の基準値テストが赤くならなかった**（指示書 §5.3 の但し書きに該当・要報告）。**段順を入れ替えても実データ上の答えが 1 つも変わらないため**——**素の `SA1` を `alias_text` に持つ行が実データに 1 行も無い。** ⇒ **実データだけを見る検査ではこの不変条件を主張できない。** **本サブで `TestThirdStage_DoesNotOverrideEarlierStages`（合成 fixture で段の順序そのものを主張）を足して塞いだ。** **★この 1 本が、チェックリスト §9-2「第 3 段が前 2 段より先に引かれうる形」の唯一の検出器である。消すと段順の入れ替えはどのテストでも赤くならない。**
    2. **★golden テストは接頭辞つき SA の分岐を守っていない**（破壊確認 C で実測）。**接頭辞つきの move は `is_derived=true` であり層 A へ届く前に除外されるため、注記を落としても生成 SQL が変わらない。** ⇒ **「golden が緑だから安全」と読まないこと。** 当該分岐を守っているのは `TestAliases_SAAnnotation` である。**この事実は `internal/sanumber/sanumber.go` の注記にも書いた。**
    3. **★設計卓の成果物が製造の作業ツリーから見えない形が続いている**（完了報告 §0）。**`CHANGE-120` 通知書・改訂 `DES-004`（§5.7.1〜§5.7.5）・指示書・チェックリストのいずれも本ブランチに存在しなかった**（基点 `2f472be`・設計卓は別ブランチ）。**指示書 §3.1 が必読と定めた節が読めない状態だった。** **★本サブは指示書本文が自己完結していたため止まらなかったが、自己完結していなければ止まる。** **★`M22-06` の成果物が見えなかったのと同じ形である**（`M22-07` 設計伝達レポート §4-3 の誤りの原因でもある）。**⇒ 指示書・チェックリストは製造が配置した。設計卓が自ブランチで同じパスへコミットしている場合はマージ時に衝突する。**
    4. **★`M22-07` の設計伝達レポート §4-3 は誤りである**（`M22-06` は実施済み。根拠＝`change-report-117.md` が対象サブ `M22-06`・ブランチ `claude/m22-06-implementation-plan-j5l13h` を明記し、同レポートの §7-5 / §3-2 を節番号で引用している ／ `followup-backlog` §R「`M22-06` 由来の新規論点」）。**あわせてクリーンな環境の連続回数がずれている**（`M22-07` の記載「4 サブ連続 / `markdown-it-py` 6 回目」に対し、backlog の現行記録は `M22-06` 時点で 4 サブ連続 / 6 回目 ⇒ **`M22-07` を足すと 5 サブ連続 / 7 回目**）。**★2026-08-18 に開発者が「今は何もしない」と決定済み。** 是正は投入方式の裁定後にまとめて行う想定だったが、**その裁定は本サブ（案 E）で下りたため、次の手番で処理できる。**
    5. **★`M22-07` の契約テストのうち母集合 X の 2 本を後状態へ更新した**（完了報告 §6）。**落としていない・置き換えていない**——母集合は同じままで、内訳を「確定 / 候補どまり / 該当なし」の 3 つに割って固定したため**主張はむしろ強くなっている**。**(a)(b) の番人である母集合 Y の 2 本は無改造で緑のまま。**
### M22-06: 接続用 QR コードの検証と穴埋め（`FR407`）（2026-08-18）

- **結果**: `go test ./...` **全パッケージ ok（FAIL 0・Go 側は 1 行も変更していない）** ／ `pnpm exec vitest run` **170 files・1674 tests passed**（着手前 167 / 1664 → **+3 files・+10 cases**） ／ `pnpm lint`（`tsc --noEmit`）**緑** ／ `make e2e` **153 passed**（着手前ベースライン **149 passed** → **+4**・flaky 0） ／ 機械検査は `check-artifact-integrity` / `check-browser-storage-keys` / `check-stop-discipline` / `check-md-emphasis` とも**違反なし**。**消費マイグレーション 0 本 ／ 消費 CHANGE 番号なし**（`CHANGE-117` は設計卓が 2026-08-17 に起票済み・「次に採番する番号」は 4 か所とも不変）。**確定事項**——**★穴は 1 件も無く、本番コードの差分は 0 バイトである**（`git diff f223723..HEAD` は新規テスト 4 ファイル・412 行のみ）。**§4.3 の穴の候補 4 件はすべて在否が確定した**〔1 = ボタンは `disabled` ではなく**非描画**・2 = 接続可能IP/ポート表示は**在った**・3 / 4 = 撤回済み〕。**★破壊確認 A / B とも赤を確認し、そのとき既存 20 ケース（`QRCodeModal.test.tsx` 3 ／ `SettingsSectionNetwork.test.tsx` 7 ／ `SettingsPage.test.tsx` 10）はいずれも緑のままだった。**
- **報告**: 完了報告 `docs/progress/m22-06-completion-report.md` ／ レビュー `docs/progress/m22-06-review.md`
- **★横断課題**:
    1. **★`QRCodeModal` の消費側は 2 つある。設定画面だけではない。** 否定形確認の走査（§4.9）で `web/src/features/wizard/Step06LanInfo.tsx:44` が同じモーダルへ接続 URL を渡していることが判明した。**指示書も `M22-RESEARCH-01` も、この消費側を挙げていない**——調査は「QR は実装済み」を確かめた時点で止まっており、**「どこから使われているか」は測っていなかった**。**⇒ `FR407`（接続 URL のみ・サーバ由来）は消費側ごとに守られる必要がある。片方だけ固定すると、もう片方を `window.location` から組み立てる実装へ変えても全テストが緑のまま通る。** 本サブで両方に契約テストを置いたが、**3 つ目が足されたときに気づく仕組みは無い。** 次に共有モーダルへ値を渡す実装を足す担当は、消費側の数を数え直すこと。
    2. **★`DES-005` §5.16 の「LAN共有モードON時のみ有効」は、as-built では「無効」ではなく「非描画」である。** `disabled` 属性は 1 つも無く、`{isLan && (…{lanUrl && (…<button>…)})}` の二重の条件レンダリングで DOM から消える。**⇒ 指示書 §4.3-1 が最有力の穴として挙げた「押せてモーダルが出ない無反応なボタン」は構造的に発生しない。** **★ここで `disabled` を足すと二重の守りになる**（`CHANGE-117` §5 リスク 2 が名指しで警告していた形）。設計卓は §5.16 へ「非描画である」と書くこと——**「有効/無効」と書いたままだと、次の担当が「押せてしまうのは欠陥だ」と読んで `disabled` を足す。**
    3. **★設計と as-built の差が 3 件ある**（完了報告 §10-2）。(i) **接続 URL の末尾スラッシュ**——`REQ-001` `FR407`（`requirements.md:176`）と `SUPP-001` §2.6.2 は `http://<IP>:<Port>/` と書くが、`service.go:381` の実体はスラッシュ無し（機能差は無いが §6.5-4 に該当）。(ii) **「接続可能IP/ポート表示」は代表 IP 1 件のみ**で候補一覧ではない——一方 `SUPP-001` §5.6 の起動時案内は「LAN URL **一覧**」であり、`main.go:349-353` が `ListPrivateIPv4()` で実際に一覧を出している。**画面と stdout で粒度が違う。** `ListPrivateIPv4()` は `internal/api` から一度も呼ばれておらず、画面へ一覧を出すにはサーバ側の新設が要る。(iii) **CORS と config は同じ関数を別経路で呼び、値もキャッシュも共有していない**——CORS は起動時 1 回で以後凍結・失敗すると **fatal**、`resolveNetwork` は毎リクエスト・失敗すると **warn ＋ 空**。**⇒ 稼働中に NIC が変わると `network.primaryLanIp` が凍結済みの CORS Origin から乖離しうる。** `CHANGE-117` §2-d へ「同じ関数で決まる」とだけ書くと、この非対称が落ちる。
    4. **★`CHANGE-117` §2-b と §2-c は別物である。** 同 §4-1 は「同じものである可能性がある／同じなら 1 項にまとめる」としていたが、**実査の結論は別物**——§2-b はネットワーク節の 3 行（常時見える）、§2-c は QR モーダル内の 1 行（ボタンを押さないと出ない）であり、位置も出現条件も違う。**⇒ §5.16 へは 2 項として書くのが as-built に忠実である。** なお**どちらもコピーボタンを持たない**（`web/src/features/config/` 配下に `clipboard` / `copy` / `readOnly` の出現 0 件）。
    5. **★開発者の実機確認は未了である**（完了報告 §9 に手順を記載）。**クラウド実行環境では `lan` モードでバックエンドが起動しない**ことを実測で確認した——`fatal: build allowed origins: LAN モードで起動できる IP が見つかりません…netutil: no LAN IPv4 available`。非ループバックが `192.0.2.2`（RFC 5737 TEST-NET-1）1 本のみで `IsPrivateIPv4` が正しく弾くためであり、**実装の欠陥ではない**（followup `cloud-env-cannot-start-lan-mode`。`M22-05` の予告どおり同じ形で効いた）。**⇒ QR に埋まる値を機械で実測することはできない。** チェックリスト §12.1 が「実機確認が未了なら重大ではなく未完了として扱う」と明記している。
    6. **★クリーンな環境で検査が回らない型を、本サブでも 2 件とも踏んだ**（`web/node_modules` 不在 ／ `markdown-it-py` 未導入）。**`M22-03` / `M22-08` / `M22-05` に続いて 4 サブ連続**であり、`markdown-it-py` は `M22-01` から数えて **6 回目の再発**である。**★今回わかった追加の事実**——この未導入は E2E だけの問題ではなく、**`check-artifact-integrity.sh` を赤にする**（`check-md-emphasis.sh --self-test` が依存欠落で「未実行」を返すため）。**⇒ followup `e2e-requires-pnpm-install-on-clean-clone` は E2E の前提としてのみ記録されているが、射程はもっと広い。** なお**スクリプト側は依存が無いとき緑を返さない設計になっており、正しく振る舞っている**——赤の原因は環境であってスクリプトではない。
    7. **★`M22-RESEARCH-01` の行番号は失効していた**（`E-56` の型）。同レポートは HEAD `8af2ca6` のスナップショットで、その後 `2789d11`（M21-07）と `b786540`（M22-02）が対象 2 ファイルを触っている——`QRCodeModal.tsx` は 58 → **68 行**、QR ボタンは `:96-101` → **`:99-105`**。**★停止条件（指示書 §9.3-4）には当たらない**——**成り立たなくなったのは行番号だけで、実測の中身（何が在るか）は不変だったため。** **⇒ 調査レポートを引くときは「結論」と「座標」を分けて扱うこと。座標は必ず古くなる。**
    8. **★指示書 §3.3-6 に 1 件の誤りがあった**。`UserManagement.tsx` は `web/src/features/config/` ではなく **`web/src/features/user/`** に在る（`SettingsSectionUser.tsx` から import されている）。交差の判定結論（`M22-08` とファイル交差なし）は変わらない。
    9. **★`resolveNetwork()` の `Update()` 経路が未テストである**。既存 3 テスト（`service_test.go:333` / `:353` / `:374`）はいずれも `Get()` のみを見ており、`Update()` が返す network ペイロード（`service.go:284`）を主張するテストは無い。**★§5.1-7 の範囲外のため本サブでは足していない**（同項は「既存テストが在るなら足さない」）。followup 候補として設計伝達レポート §4 へ回す。
    10. **★新規 `data-testid` を 1 つも足さなかったのは、規約と凍結の両方が効いた結果である。** `testid-convention.md` は「`getByRole` で一意に取れるなら付けない」を方針としており、QR ボタンはアクセシブル名で引ける。**加えて、付けると台帳 2 か所（`DES-005` §6.8 ／ `testid-convention.md`）への追記が要り、`docs/design/` に差分が出る**——これはチェックリスト §9-7 の重大判定に当たる。**⇒ 「test-id を足すべきか」は、規約だけでなく台帳の置き場が凍結対象かどうかでも決まる。** 次に `docs/design/` 凍結下で E2E を足す担当への注意として残す。
    11. **★「既存テストは何も守っていなかった」は、`§5.1-5` には当てはまらない**（レビュー指摘・高-1 の取り込み。完了報告 §1-4b）。**製造の重複調査が `QRCodeModal.test.tsx` の 1 ファイルに閉じていた**ため、`SettingsPage.test.tsx:60` / `:67` に **QR ボタン専用のケースが 2 件ある**ことを見落としていた（`:48` の「6 セクションの合成」とは別物）。**⇒ LAN OFF 時のボタンの状態は着手前から画面層で守られていた。** **★「既存は無力だった」が成り立つのは破壊確認 A / B が対象とする §5.1 の 1〜4 だけである**——そこは実測で既存 20 ケースが緑のままだった。**★教訓は「重複調査の対象範囲を、指示書が名指ししたファイルで閉じないこと」である**——指示書 §3.3-4 は `QRCodeModal.test.tsx` の 3 ケースだけを名指ししており、**その通りに調べると調べた範囲の外は見えない。** 消費側・呼出元の層まで数え直すこと（本サブでは同じ型の見落としを §4.9 の走査が別途 1 件拾っている＝横断課題 1）。
    12. **★指示書側に版ずれが 1 件ある**（レビューが発見）。**指示書 §7.5-1 / §9.4 とチェックリスト §0.1 / §12 が「§3.3 の実査 6 項目」と書くが、§3.3 の実体は 8 項目である**（v2.1.0 で 7 へ、v2.2.0 で 8 へ増補した際に参照側が追随していない）。**製造は 8 項目すべて実査・報告しているため実害は無かった**が、**レビュー側が「6 項目」で足切りすると 2 項目が検査されないまま通る**。**⇒ 節の項目数を本文へ書き写している箇所は、増補のたびに `grep` で全数拾うこと**（`E-118` と同型）。設計卓へ回す。
    13. **★実機確認は解消した**（2026-08-18・開発者申告。完了報告 §9）。**上記 5 は「未了」と書いたが、その後の申告により覆った**——**開発者は本サブの直前の工程で (1) QR コードによるスマートフォンからのアクセス と (2) 設定画面に表示された URL からのアクセス を両方実施済みであり、いずれも成功している。** **⇒ チェックリスト §1 / §9-4 の最重要ゲートは満たされた。** **★先行工程での確認が本サブの完了時点でも有効と判断した根拠は「QR 経路のバイト同一性」である**——(a) 本サブの本番コード差分は 0 バイト、(b) QR 経路の本番コード 7 ファイルを **2026-08-16 以降に触ったコミットは 0 件**（最終変更 2026-08-15）、(c) **`resolveNetwork()` / `SelectPrimaryLANIP()`（URL 生成ロジック本体）はこの窓で一度も変わっていない**、(d) `qrModal.*` / `settings.network.*` の i18n も不変。**⇒ 検証されたバイナリと完了時点のバイナリは QR 経路について同一であり、同じ手動確認を再度当てても新しい情報は得られない。** **★この判断が成り立たなくなる条件を明記しておく**——上記 7 ファイルのいずれかが変わったら再確認が要る。**とくに `resolveNetwork()` と `SelectPrimaryLANIP()` は、壊しても `localhost` では正常に見えるため、機械の緑では代替できない**（§4.2-3 の型）。**★教訓は「実機確認の有効期間は日付ではなく、確認した経路のバイトが変わっていない範囲で決まる」ことである**——本サブは本番コード差分 0 だったため窓が閉じなかったが、1 バイトでも触っていれば同じ理屈は使えなかった。

### IMPROVE-01: クリーンなクローンで検査とテストが回る状態を作る（2026-08-19）

- **結果**: 改善レーン。**`check-artifact-integrity.sh` が「違反 1 件」から「違反なし」へ**。`node_modules` を消した状態から `make e2e` が完走（153 passed）。`go test ./...` FAIL 0 ／ `pnpm test` 1674 passed ／ `check-md-emphasis` はベースライン 436 不変。**消費した CHANGE 番号・マイグレ連番はなし。** 差分は `.claude/hooks/session-start.sh`（新規）・`.claude/settings.json`・`Makefile`・報告 2 本のみで、**本番コードと依存ファイルは 1 バイトも触っていない**。
- **報告**: 完了報告 `docs/progress/improve-01-completion-report.md` ／ レビュー `docs/progress/improve-01-review.md`
- **★横断課題**:
    1. **★`govulncheck` の失敗は 2 原因の重ね合わせだった。片方はネットワークではない。** `go install golang.org/x/vuln/cmd/govulncheck@vX` は **govulncheck 自身の `go.mod`** からツールチェーンを決めるため、**素の `go` が本体コードより古い環境では、型検査できないバイナリができる**（クラウド実行環境の素の go は **go1.24.7**。go1.26.4 は `go.mod` 由来の toolchain 自動取得でのみ現れる）。**⇒ `GOTOOLCHAIN` をプロジェクトの版へ固定しないと直らない。版を上げても直らない**（v1.7.0 でも go1.25 が降ってきて同じ結果）。**★この失敗を `scripts/app-build-supplychain-check.sh:92` は「ネットワーク/FW で vuln.go.dev に到達できない可能性」と表示する**——ロード段階の失敗と DB 取得の失敗が同じメッセージに畳まれており、**ネットワークを疑って時間を溶かす**（実際に溶かした）。**スクリプトの改修は本サブの歯止め §1.3-1 に当たるため行っていない。** 設計卓・開発者の裁定事項（完了報告 §9-4 に改修案）。**次に Go のツールを `go install` で入れる担当は、ツールチェーンの版を必ず確認すること。**
    2. **★クラウド実行環境では `vuln.go.dev` が組織の egress ポリシーで 403 である**（実測 `CONNECT tunnel failed, response 403`。pypi / proxy.golang.org / npm registry はいずれも 200）。**⇒ `govulncheck` を入れても CVE 検査は回らない。** これは claude.ai の cloud environment 設定（Network access を Custom にして `vuln.go.dev` を allowlist へ追加）で解ける**開発者の手番**であり、リポジトリ側からは設定できない。**⇒ followup `govulncheck-not-installed` は「未インストール」としては解消したが、CVE 検査が未実行である状態は続く。** 手順は完了報告 §9-1。§J へ登録済み。
    3. **★`node_modules` が揃うと、これまで黙って失敗していた既存 hook 2 本が実際に動き出す。** `post-edit-check.sh` の `tsc --noEmit`（`.ts`/`.tsx` 編集ごと）と `stop-test.sh` の `make test-web`（実測 91.7 秒）。**壊れていた品質ゲートが機能を取り戻す変化であり意図した方向だが、編集ごと・応答ごとの待ちが増える**という体感の変化がある。次に「急に遅くなった」と感じた担当は本項を見ること。
    4. **★`check-doc-inventory.sh` の TYPES 表が改善レーンの命名を拾えていない。** `IMPROVE-01-…` 形式の指示書と `improve-01-completion-report.md` が「型に無いファイル」として挙がる（同検査は常に exit 0 の情報提供型なので赤にはならない）。**本サブでは TYPES 表にも EXCEPT 表にも足していない**——`scripts/` は変更禁止領域であり、かつ `CLAUDE.md` §10.Y が「定着した型だけを昇格させる」と定めているため（改善レーンの成果物はこれが 1 件目）。**⇒ 2 件目の改善レーンが出た時点で昇格を判断すること。**
    5. **★`.codex/hooks.json` への SessionStart 同期は行っていない。** `human-notes/codex/README.md:129` は「`.claude/settings.json` の hook 変更 → `.codex/hooks.json`」を求めるが、(a) Codex に `SessionStart` 相当が在る証拠が無い（同 README の 2026-08-12 実測が列挙するのは PreToolUse / PostToolUse / Stop / SessionEnd のみ）、(b) 同 README が同期の完了条件に課す「発火の実測」がクラウドからは行えない、の 2 点による。**差分と必要な同期内容は完了報告 §9-3 に置いた。** `/sync_codex_config` の手番。§J へ登録済み。
    6. **★hook の導入結果がクラウドの環境キャッシュに載るかは未確定である。** cloud environments のドキュメントは「Setup script の完了後にスナップショット／hook は resume 含む毎セッション実行」と読め、`session-start-hook` スキル `SKILL.md:66` は「container state gets cached after the hook completes」と書いており、**両者が食い違う。** **⇒ 新規セッションを 2 本起動して 2 本目の hook が無音かを見れば決まる**（開発者の起動確認のついでに観察できる）。載らない側だった場合、Setup script 欄へ同じ 3 件を置くと毎セッションの待ちが消える（貼り付け用の本文は完了報告 §9-2）。
    7. **★本サブは「開発者の起動確認待ち」で止まっている**（指示書 §4.5-2）。**製造セッションは自分を再起動できないため、hook が壊れていないことの最終確認は開発者の手番である。** 復旧手順は完了報告 §8-2（構造指定。行番号は補助）。
    8. **★2026-08-19 追記＝起動確認は完了した（判定 OK）。** 別環境の新規セッションで hook が起動時に発火し、3 件すべてを導入したことを実測（コンテナ起動 +14 / +37 / +41 秒のファイル mtime で確認）。冪等の再実行は 0.064 秒・無音・exit 0。**⇒ 上記 7 の「起動確認待ち」は解消。** 詳細は完了報告 §13。
    9. **★`vuln.go.dev` は塞がったままである。** 一度「到達可否は environment ごとに違う」と書いたが**撤回した**。起動確認セッションの `govulncheck -version` が `No vulnerabilities found.` を返したのを到達できた証拠と誤読したのが原因で、**同コマンドはパッケージ引数が無く走査対象がゼロのため DB を引かない**——403 の環境でも同じ出力になることを再現で確認した。**⇒ 到達可否を測るなら `govulncheck ./...` を打つこと。** **★これは `check-artifact-integrity.sh` §4.1 の「成功表示は証拠ではない」と同じ型である**——**緑を返した経路が、確かめたい対象を通っていなかった。** **★誤りは実行側ではなく検証手順の側にあった**（製造が出した起動確認プロンプトが `govulncheck -version` を指定していた）。**加えて製造は自セッションで同じ出力を得ていながら `head -3` で末尾を切り落としており、矛盾に気づく機会を自分で潰していた**——**出力を切るときは、切った先に判定材料が無いことを確かめること。** 開発者は claude.ai/code の設定を一切変更していない（同日申告）ため、環境差で説明する余地もそもそも無かった。
    10. **★hook の出力は Claude からは観測できない。** 全出力を stderr に出しているため（意図した設計＝文脈を汚さない）、SessionStart で文脈へ注入される stdout には 1 行も出ない。**⇒ 「静かであること」は構造的に保証される代わりに、発火の有無を Claude に言葉で確認させることはできない。** 起動確認では**ファイルの mtime とコンテナ起動時刻の突合**で実測した。**次に同種の hook を検証する担当はこの手法を使うこと**（完了報告 §13-1）。

### M24-RESEARCH-01 `Memo_Someday` 未完行 と 繰越項目の二系統 ledger（2026-08-20）

- **結果**: 指示書 `docs/instructions/M24-RESEARCH-01-someday-and-carryover-ledger.md` v1.0.0 の軸 A〜F を **read-only・judgement-free** で実測。読んだ commit は HEAD **`e3db6a5`**、`Memo_Someday.txt` の baseline は **`5b775a1`**（`git status --porcelain` 空）。**軸 A**: マーカー付き項目 **211**（`[未]`104 / `[済]`51 / `[一部]`35 / `[調査]`10 / `[予定 M24]`9 / `[予定 M23]`1 / `[不明]`1）・未完集合 **150**・マーカー無し `・` 行 **10**（4〜13 行目）で、**設計卓の §3.2 実測値と 6 項目すべて一致**（不一致 0）。**軸 B**: 未完集合 150 ＋ `[調査]` 10 の計 **160 行に `SM-001`〜`SM-160`** を出現順で採番。**軸 C/D**: disposition は `実装` 60 ／ `返却` 52 ／ `要判断` 36 ／ `調査` 8 ／ `却下` 4（**未付与 0**）、系統 2 は **`CO-001`〜`CO-026`（26 項目）**。重複は **17 クラスタ・24 行**を代表 ID へ束ねた（束ねた側も残置）。**軸 E**: `既に解消` **0 件**（未完集合は定義上 `[済]` を除いた集合であり、2026-08-19 の再仕分けが baseline で済んでいる）／`再現不能` 0 件・**特定不能 1 件**（`SM-129`）／`要追加仕様` 6 件。**軸 F**: `実装` 60 件が触る route は **17 / 22**（`/trash` は 0）、locale 8 件、DB スキーマ変更 **0 件**、**マイグレを要する M24 項目は 0 件**（次の空きは `000078`＝`M23-overview` の記載と一致）。**`queryKey` は本番コードに 84 箇所 / 39 ファイル**。差分は本報告と本索引行の 2 ファイルのみ（**指示書 §0.2 の許可された書き込み例外 2 つ**）。
- **横断課題**:
    1. **★ドラフトの `Lnn` は「失効」ではなく決定論的に読み替えられた。** 指示書 §1.1 (c) は「locator は既にずれている」を前提に 1 件ずつの目視照合を求めていたが、**ドラフト作成時点のファイルが git に残っている**（`da5be16`・2026-08-13）。同 blob のマーカー内訳はドラフト §1.3 と完全一致（88/32/7/3/1＝131・`[調査]`8・`[済]`51）し、**`Lnn` → 当時 blob の行 → 逐語本文 → 現行行 の経路で 131/131 が解決、重複 0・`[調査]` の紛れ込み 0** だった。**⇒ 「行番号は失効した」と判断する前に、その行番号が指していた版が git に在るかを見ること**（`E-56` の型への対処法）。
    2. **★`followup-backlog` §E の 1 行に旧番号 `M23` が残存している**（`docs/handover/followup-backlog.md:169` の E2E timing flake 行＝「→ **M23（旧M20 表記を同期）** or fe-e2e 安定化サブ」）。**同じ §E の見出し行（166）は M24 へ改番済みである。** **D-386 (5)** で旧 M23 は M24 へ繰り下がり M23 はデータバージョン管理になったため、**字句どおり読むと「データバージョン管理のマイルストーンで E2E flake を直す」ことになる。** **★あわせて記録する**——`phase3-overview` v1.2.0 は「一括置換はしていない（機械置換すると新 M23 まで巻き込む）」と明記しており、**本件はその方針の副作用である**。**★この行は `grep 'M24'` では拾えない**ため、指示書 §4 D-1 の抽出条件を字句どおり適用すると落ちる（本調査は `CO-025` として収容）。
    3. **★`M23-overview` §5.3 (b) の「ゴミ箱の一覧が**新設**する `queryKey`」は as-built と食い違う。** `["combos","trash",characterId]` は `useTrashCombos.ts:7` に**既に存在**し、`useRestoreCombo.ts:17` / `usePermanentDelete.ts:17` が `["combos"]` を invalidate している。**⇒ 交差の性質は「新設キーとの衝突」ではなく「既存 4 箇所の同時改変」である。** **★同一文書群の中で as-built の認識が割れている**——`phase3-overview` §M23（254 行）は「`/trash` 画面・`restore`/`permanent` API・`deleted_at` 2 表はいずれも実在する」と正しく書いている。
    4. **★M23 と M24 の交差は「ゴミ箱の一覧」ではなく「削除の入口」で起きる。** `/trash` の実装は `pages/TrashPage.tsx` ＋ `Trash*` 3 部品 ＋ hooks 3 本 ＋ `Header.tsx` / `router.tsx` に閉じており **`ComboListPage.tsx` / `ComboDetailPage.tsx` を参照していない**。一方 `useDeleteCombo` ＋ `DeleteComboConfirm` は **`ComboDetailPage.tsx` と `MyComboPage.tsx`** にあり、**`SM-019`（`ComboDetailPage.tsx:144`「既存から紐付け」＝`CO-002`/`E-1`）・`SM-041`（`MyComboPage.tsx` の `INITIAL_CHARACTER_ID`＝`CO-001`/`E-2`）と同一ファイルである。** **⇒ 交差面は画面名でなくファイルで測ること。**
    5. **★`code-facts` §2-2 は `queryKey` の 20 箇所を取りこぼす。** 掲載 64 行に対し**本番コードの実測は 84 箇所**で、差は **(a) 変数参照 15 箇所**（`queryKey: PRESETS_KEY` 等）と **(b) `PUNISH_FINDER_KEY` / `PUNISH_LIST_KEY` の const 定義**（実体は**配列ではなく文字列定数**のため抽出パターン `_KEY = [` に合致しない）。**(a) は同資料「本資料の限界」節が予告している範囲内だが、(b) は const 表にも載っていないため案内どおり辿っても実体に届かない。** **⇒ `CO-009`（`queryKey` 統一）の規模を `code-facts` だけで見積もると 24% 過小になる。**
    6. **★「マイルストーンがクローズした」ことと「そこへ割り付けた行が処理された」ことは一致しない。** `SM-098`（確定反撃での D リバの扱い）は M18 が 2026-07-31 にクローズした後も未処理で、**M18 の指示書・完了報告のいずれにも「リバーサル」の記載がゼロ**である。同型は `SM-080`（followup `G-2` が「実機確認できるタイミング」のまま M21 完了後も未着手）にもある。**⇒ 本調査は両者を `要判断`（割付先が消えている）として ledger に載せた**（該当 4 件）。
    7. **★文面が同型でも実態は違う。** ドラフト §5.3 は `SM-092`（ポジションはデフォルトで不問）と `SM-093`（状態はデフォルトで不問）を同じ枠へ入れているが、**`position` の列挙値には「不問」が存在せず値の新設が要る**のに対し、**相手スタンスには `any` が既にあり初期値が空文字なだけ**である（2026-08-11 実査）。**⇒ 一方は列挙値の追加、他方は初期値の変更。** 本調査は `SM-092` を `要判断`、`SM-093` を `実装` とした（**ドラフト §5 全 58 行のうち仕分けが分かれたのはこの 1 件だけ**）。
    8. **★指示書 §4 E-4 の「36 行前後」は実数と 2 件ずれる**（ドラフト §5.3 の実数は **38 行**。同 §6.1 の集計欄も 38）。**本報告は 38 行すべてを確認した。** `M20-RESEARCH-01` 横断課題 2・`M21-RESEARCH-01` 横断課題 3 と同型（**指示書が書き写した件数が本体に追随していない**）。
    9. **★系統 2 の 26 項目のうち 16 項目は memo 側に対応行が無い**（`CO-003`・`CO-006`〜`CO-009`・`CO-011`・`CO-013`・`CO-015`〜`CO-019`・`CO-021`・`CO-022`・`CO-025`・`CO-026`）。**⇒ memo だけを母集団にするとこれらは検査の外に落ちる。** ドラフトが「二系統の ledger」を求めた理由がここで実測として裏付いた。
    10. **★`ja.json` / `en.json` は leaf キー 487・トップレベル 23 で一致している。** **⇒ `D-2`（`CO-026`）が扱うのはキーの欠落ではなく訳文の実データ整備である。** なお `CO-026` は **`followup-backlog` に独立行を持たない**（`G-4` のメモが「英語ロケール整備」と参照するのみ）＝`phase3-overview` §M24 のみが出所。
    11. **★指示書 §0.2 が書き込み例外 2 件を明示していたため、`M20-RESEARCH-01`（M-40）／`M21-RESEARCH-01`（M-49）で起きた「DoD と禁止表の正面衝突」は再演しなかった**（`M22-RESEARCH-01` 横断課題 12 に続き 2 本連続）。**テンプレート側の是正が効き続けている。**
    12. **★`check-md-emphasis.sh` が本報告の執筆時に 1 件を検出し、その場で是正した**（`**M14-03b 後（全キャラ seed 後）**に構築` → `**M14-03b 後**（全キャラ seed 後）に構築`）。ベースライン 436 行へ復帰済み。**★クラウド実行環境では同スクリプトが動く**（`IMPROVE-01` の SessionStart hook で `markdown-it-py` が入るため）＝followup §E の「devContainer で常に赤」の状態とは異なる。
- **報告書**: [`M24-RESEARCH-01-report.md`](M24-RESEARCH-01-report.md)（指示書 `docs/instructions/M24-RESEARCH-01-someday-and-carryover-ledger.md` v1.0.0）
### M23-RESEARCH-01: ゴミ箱・復元の実態調査（8 軸）（2026-08-20）

- **結果**: 調査サブ（read-only・judgement-free）。**実装・マイグレ・seed・設計書の差分は 0**（差分は本調査レポートと本追記の 2 ファイルのみ）。**消費 CHANGE 番号なし ／ 消費マイグレ連番なし。** 8 軸すべてを実コード・実 SQL・実テストで実査した。**確定事項**——**A: 「残日数」表示は実在する（`TrashListRow.tsx:12-22, 97-107`）が、自動完全削除を実行する機構は 0 件** ／ **B: ゴミ箱専用 API は無く `GET /api/combos?only_deleted=true` の絞り込み 1 本。queryKey は `["combos","trash",characterId]`** ／ **C: セットプレイの復元・完全削除はルート・ハンドラ・サービス・リポジトリの 4 層すべてに 0 件（`setups.deleted_at` を NULL に戻す SQL も 0 件）** ／ **D: `PATCH` / `PUT` / `PATCH setups` の 3 経路すべてが `WHERE ... AND deleted_at IS NULL` を持つ ⇒ 復元のすり抜けは構造的に起きない。復元は `version` に触れず、子には何もしていない** ／ **E: combos を読む SQL 15 本中 述語を持つ 11 / 持たない 3 / 部分 1、setups を読む SQL 14 本中 持つ 13 / 持たない 1。`hiddenCurations` の除外は `DES-005` と一致** ／ **F: `HardDelete` の明示削除は 2 表のみで残り 5 表は CASCADE 依存。`SetMaxOpenConns` は本番コードに 0 件 ⇒ `P-04` の影響下。CASCADE 依存 5 表の消滅を主張するテストは 0 件** ／ **★G: `PUT` の旧行と新行を結びつける情報は候補 (a)〜(d) すべて「無い」。`materialized_from_combo_id` は `buildComboFromInput` が設定しないため PUT 経路で常に NULL。旧行は現在ゴミ箱に出ている** ／ **H: 重複判定は `deleted_at IS NULL` を持ち削除済み行は判定の外。`recipe_hash` は列ではなく `CalcRecipeHash`（SHA-256）の計算値。復元は判定を通らない**。**★軸 G-4 / H-5（dev DB への `SELECT`）は未実査**（クラウドの使い捨てコンテナに dev DB が構造的に不在。`find /` 0 件・`.gitignore:24-27` が `*.db` を除外）。開発者が手元で回せる SQL をレポート §G-4 / §H-5 に完成形で置いた。
- **報告**: 調査レポート `docs/progress/M23-RESEARCH-01-report.md`（レビュー報告は無し＝指示書が「レビュー不要・実装差分 0」と定めているため）
- **★横断課題**:
    1. **★`materialize` の出自が `PUT` で失われる**（レポート §想定外の発見 ①）。**`internal/service/combo/service.go:1102-1123` `buildComboFromInput` の struct literal 20 フィールドに `MaterializedFromComboID` が無く、`PUT` はこの関数の戻り値を `InsertCombo` へ渡す**（`:558` → `:628` → `repository.go:310`）。**⇒ materialize 生成物を識別キー変更編集すると新行の `materialized_from_combo_id` は NULL になり、`PunishList.tsx:143` の生成元バッジが消え、`listMaterializedBaseComboIDsSQL` が基底コンボを「materialize 済み」と見なさなくなる。** **★同ファイル `:691-699` は `combo_punishes` / `combo_punish_curations` について同型の再ポイントを実装済みであり（コメント「これを行わないと識別キー変更編集で採用が silent に消える」）、`materialized_from_combo_id` だけが同じ手当てを受けていない。** `M18-03b` の領域。followup 候補 ① として設計伝達の対象。
    2. **★`architecture-patterns` §11 の一般化がセットプレイに当てはまらない**（同 ④）。同節は「論理削除された親の子は物理的に残る」「復元は親の `deleted_at` を戻せば子が繋がったまま復帰する形になりうる」と書くが、**`internal/service/setup/service.go:467-470` の `DeleteSetup` は `combo_setups` を明示的に物理削除しており（コメント「案 P1: `combo_setups` を明示的に削除（論理削除時は CASCADE 不発火）」）、`:472-475` で `recipe_cache` も消している。** **⇒ セットプレイは仮に復元 API を足しても紐付けと `recipe_cache` が戻らない。** **★コンボ側の `service.Delete`（`service.go:746-769`）は `combo_setups` を消さないため、両者は非対称である。** `M23-02` が同節を前提にすると外す。**同書は `docs/handover/` 配下のため製造は編集していない（設計卓の手番）。**
    3. **★dev DB がクラウド実行環境に構造的に存在しない**（同 followup 候補 ④）。`find / -name '*.db' -path '*combomgr*'` が 0 件、`~/.local/share/` に `combomgr/` 無し、`.gitignore:24-27` が `*.db` 系 4 パターンを除外。**⇒ 「dev DB への `SELECT`」を DoD へ入れた指示書は、クラウド実行では必ず未実査になる。** **★これは実装の欠陥ではなく指示書設計時の前提である**——`IMPROVE-01` が扱った「クリーンなクローンで検査が回らない」と同じ型で、対象が `node_modules` ではなく dev DB。**空 DB を作って回す案は採らなかった**（母集団ゼロで全件 0 になり問いに答えられず、DB ファイル生成は read-only を厳密には逸脱するため。2026-08-20 開発者判断）。
    4. **★ゴミ箱の行をクリックすると 404 に落ちる**（同 ③）。`TrashListRow.tsx:73`（行の `onClick`）と `:83`（2 列目の `<Link>`）がともに `/combos/${combo.id}` を指すが、遷移先の `GET /api/combos/:id` は `repository.go:363-364` の `WHERE id = ? AND deleted_at IS NULL` で締め出し、`handler.go:114-116` が 404 を返す。**`DES-005` §5.15 の「行クリック → 詳細表示（読み取り専用のコンボ詳細）」が機能していない。** **★読み取り専用の詳細を出す道具（`FindByIDAllowDeleted`・`repository.go:408-431`）は既に在り、`service.PermanentDelete:805` の 1 か所でしか使われていない。** `M23-01` の要決定事項（レポート §要決定事項 5）。**★実機 HTTP での 404 確認は未実施**（dev サーバ未起動。SQL の述語と 404 分岐は逐語で確認済み）。
    5. **★ゴミ箱に関する E2E は 0 本である**（全 40 spec 走査）。`grep -rln "trash\|restore\|permanent" web/e2e/` のヒット 2 本（`m22-03-optimistic-locking.spec.ts:81` / `m22-04-conflict-ux.spec.ts:45`）は**後片付けで `DELETE /api/combos/:id/permanent` を叩いているだけ**で、`/trash` 画面を開いていない。**`web/src/pages/TrashPage.test.tsx` も存在しない**（ページ層のテストは無く、配下コンポーネント／フックの 24 ケースのみ）。**⇒ ゴミ箱画面を通しで守るテストは 1 本も無い。** `M23-06` の入力。
    6. **★`only_deleted=true` は `is_draft` で絞っていない**ため、仮登録（`is_draft = 1`）の削除済みコンボもゴミ箱に並ぶ。**一方 `FindActiveByDuplicateKey` は `is_draft = 0` を持つ**（`repository.go:1033`）ため、重複判定の側では仮登録も判定の外に居る。**両者の非対称は意図の記述が無い**（判断はしていない）。
    7. **★`useRestoreCombo` / `usePermanentDelete` は共通の `fetchJSON` を使わず素の `fetch` を直接呼んでいる**（`useRestoreCombo.ts:7` / `usePermanentDelete.ts:7`）。エラー整形も両者で同一の 4 行を独自実装。**一方 `useTrashCombos.ts:9` は `fetchJSON` を使う。** **★あわせて queryKey が `["combos", filter]` / `["combos","trash",id]` / `["combos","recent"]` の 3 形に分かれ、第 2 要素の型がオブジェクトと文字列で揃っていない。** `M24-RESEARCH-01` 軸 F（queryKey 統一）の入力。
    8. **★`PermanentDelete` の前チェックがトランザクション外である**（`service.go:805-811` の `FindByIDAllowDeleted` と `DeletedAt == nil` 判定が `BeginTx`（`:813`）より前）。判定してから Tx を開くまでの間に他の利用者が復元しうる形。**在否の記述にとどめ、問題かどうかは判断していない。**
### M23-01: ゴミ箱の実態を仕様へ揃える（`PUT` が積む旧行を既定で隠す ＋ 残日数表示の撤回）（2026-08-20）

- **結果**: **マイグレ `000078` を 1 本消費**（`combos.superseded_by_combo_id INTEGER REFERENCES combos(id) ON DELETE SET NULL`。**disk 末尾 `000077` を実査してから払い出し・自採番なし**＝**D-293**）。**消費 CHANGE 番号なし**（既存 `CHANGE-121` に紐づく）。**`PUT /api/combos/:id` が新行 id 確定後・同一トランザクションで旧行へ後継 id を書き、ゴミ箱の絞り込み（`OnlyDeleted`）へ `AND superseded_by_combo_id IS NULL` を足した**（`version` / `updated_at` は不変）。**存在しない 90 日の残日数を画面から撤去**（8 列 → 7 列。定数・計算・列・ヘッダ・本文告知。**i18n キーは両ロケールとも対象 0 件**＝ゴミ箱画面は i18n を通っていない）。**テスト green**——`go test ./...` **53 packages ok / FAIL 0**（新規 14 本）／ `pnpm test` **170 files・1676 tests passed**（新規 4 本）／ `make e2e` **最終走 155 passed・flaky 0**（全走 3 回。新規 spec 2 本は毎回 green）。**マイグレは up → down → 再 up を実際に流して検算済み。** **設計書本体（`DES-002` / `DES-003` / `DES-005`）は 1 文字も編集していない**（反映は設計卓が `CHANGE-121` で行う）。**レビューの「高」2 件はいずれも採用・修正済み（不採用ゼロ）。**
- **報告**: 完了報告 [`m23-01-completion-report.md`](m23-01-completion-report.md) ／ レビュー [`m23-01-review.md`](m23-01-review.md) ／ 設計伝達 `docs/handover/design-reports/20260820-m23-01-design-exceptions.md`（指示書 `docs/instructions/M23-01-trash-as-built-and-superseded-rows.md` v1.0.0）
- **★横断課題**:
    1. **★★`parallel-board.md` §2.2 のマイグレ連番が失効している。** **§2.1 は「次に払い出すマイグレ連番 ＝ `000079`」へ更新済み**（`D-479`）**なのに、§2.2 の「次に払い出す番号」は `000078`・「disk 末尾」は `000077` のまま**（いずれも 2026-08-14・M20-06 時点の値）。**⇒ 同じ数字の写し先が 2 か所あり、片方だけが直っている**（**`E-114`** の同型）。**本サブが `000078` を消費したため、放置すると次のサブが `000078` を再払い出しして衝突する**（**D-120** が禁じる状態）。**実査値は disk 末尾 `000078` ／ 次は `000079`。** **★`parallel-board` は共有直列リソースであり製造ブランチでは触れないため、設計卓が §2.2 を戻すこと。**
    2. **★`CHANGE-121` の反映範囲に `DES-003` §5 の残骸が入っていない。** 指示書 §4.9 の否定形走査（系統③＝設計文書）で、**`docs/design/03-data-model.md:946`（§5 論理削除と復元）に「物理削除は … **ゴミ箱に90日以上保持されたレコード（設定で変更可能）**」が現存している**ことを検出した。**`CHANGE-121` の起票文が挙げているのは `DES-003` §3.4（列追加）だけであり、§5 は射程外である。** **⇒ `DES-005` §5.15 だけを撤回すると、こちらが生き残って次の担当の前提になる**（**D-458** は保持を無期限で確定させている。しかも「（設定で変更可能）」という存在しない設定項目まで書いてある）。**製造は設計書本体を編集していない。**
    3. **★「次の番号」の写し先は実査で 3 か所だった**（4 か所ではない）。**M23 には `docs/process/m23-contract.md` が存在しない**（`docs/process/` にあるのは m18-m19 / m20 / m21 / m22 の 4 本）。**⇒ M23 レーンの写し先は registry §1 ／ ボード §2.1 ／ ボード §2.4 の 3 か所で、3 か所とも「次に採番する CHANGE ＝ `122`」で一致している（ズレなし）。** **★「総数は都度実査する」という指定が実際に効いた場面である**——4 と決め打つと「1 か所見つからない」で止まる。M23 の契約ファイルを作るか否かは設計卓の判断。
    4. **★`superseded_by_combo_id` の見え方が接続依存で割れる**（`P-04` の症例）。指示書 §3.3-7 の実測として、**後継を完全削除したとき FK=ON の接続では `ON DELETE SET NULL` が発火して旧行がゴミ箱へ再び現れ、FK=OFF の接続では連鎖せず隠れたまま**になることを 2 系のテストで固定した（`internal/infra/migration/migrate_m2301_test.go`）。**設計卓の暫定「現れてよい」は FK=ON 側と一致したため実装は変えていない。** **★どちらの系でもデータは壊れない**（旧行は物理削除されず `FR601` の対象として残る）。恒久の解決は `P-04` の根治側。
    5. **★`make e2e` の並列走行で `POST /api/combos` が 500 を返す事象を観測した**（全走 3 回で **1 件 → 2 件 → 0 件**。最終走は `155 passed` の完全 green）。落ちたのは `m19-03-setup-results` F ／ `m18-03a-punish-mylist` C ／ `m18-03b-materialize` C で、**3 件とも fixture 作成の段であり spec 本体のアサーションには到達していない**（`m18-03b` C は `PUT` のテストだが、落ちたのは前段の `POST` である）。**本サブ起因ではないと判断した根拠 4 点**——3 件とも単独走では green ／ 失敗経路が本サブの触った箇所を 1 つも通らない ／ `POST` 経路への変更は INSERT の列 1 つだけで新しい文・ロック・トランザクションを足していない ／ 落ちる spec が毎回違い 3 回目は 0 件。**★ただし本サブが E2E の書き込み量を増やしたことは事実であり**（新規 spec 2 本＋その後片付け）、**競合を悪化させた可能性は否定しない。** **★「flake」と断定はしない**（`E-84` の型を避ける）。followup 候補として設計伝達レポート §4-6 へ。
    6. **★`docs/handover/code-facts.md` §10 の `combos` 列一覧が新列を含まない**（2026-08-19 生成）。本サブでは再生成していない（派生資料の再生成は独立した手番）。`check-derived-docs.sh` が変化量を出すので、**丸ごと捨てずに当該節だけ実物で確認する**運用でよい。
### M23-02: セットプレイの復元と完全削除（＋ 案 P1 の撤回と、その後始末）（2026-08-20）

- **結果**: **マイグレ消費 0 本**（`ls migrations/` 実査末尾は `000078` のまま。スキーマ変更なし）。**消費 CHANGE 番号なし**（既存 `CHANGE-122` に紐づく）。**as-built は 4 経路**——`POST /api/setups/:id/restore`（200 ＋ SetupResponse・`version` 据え置き・`recipe_cache` を同一 Tx で再計算）／ `DELETE /api/setups/:id/permanent`（204。**明示削除で `combo_setup_results` → `combo_setups` → `setup_steps` → `setups` の 4 表**。生きたコンボから参照中は **409 `setup_in_use` ＋ `details.combos`=[{id, memo}]** で拒否）／ **挙動が変わる `DELETE /api/setups/:id`**（案 P1 の撤回。`combo_setups` / `combo_setup_results` を消さなくなった）／ **`GET /api/setups?characterId=N&onlyDeleted=true`**（§3.3-7 の授権で新設）。**★引数の綴りは本経路の既存の流儀（camelCase）に揃えた**——コンボ側の `character_id` / `only_deleted` を持ち込むと同一経路内で綴りが割れる（**D-491**）。**★§4.1-6（D-491）＝撤回で壊れる不変条件に依存していた 2 ヘルパを同じサブで是正した**（`comborepo.CountComboSetupsByComboID` ／ `setuprepo.comboSetupExists`）。**テスト green**——`go test ./...` **53 packages ok / FAIL 0**（新規 24 本）／ `pnpm test` **171 files・1682 tests passed**（新規 6 本）／ `make e2e` **158 passed**（新規 spec 3 本）。**必須テスト 2 本は「是正を戻すと実際に赤くなる」ことまで確認済み。** **設計書本体（`DES-002` / `DES-005` / `DES-006`）は 1 文字も編集していない。**
- **報告**: 完了報告 [`m23-02-completion-report.md`](m23-02-completion-report.md) ／ レビュー [`m23-02-review.md`](m23-02-review.md) ／ 設計伝達 `docs/handover/design-reports/20260820-m23-02-design-exceptions.md`（指示書 `docs/instructions/M23-02-setup-restore-and-permanent-delete.md` **v1.3.0**）
- **★横断課題**:
    1. **★★指示書 v1.3.0 / チェックリスト v1.3.0 がリポジトリに入っていない状態で作業した。** 反映 commit `f9d3f7b` は本作業ツリーから到達できず（`git cat-file -t` → `Not a valid object name`）、`docs/instructions/M23-02-*.md` と `docs/instructions/reviews/M23-02-*.md` は **v1.2.0 のまま**である。`git fetch` / `git merge` は `CLAUDE.md` §10 で deny 機械強制のため製造は実行できない。**開発者判断（2026-08-20）で、添付された v1.3.0 の全文を正本として進めた**（コード変更を伴わないため）。**レビュー担当サブエージェントにも v1.3.0 の実体を正本として読ませてある。** **⇒ 取り込みは開発者・設計卓の手番として残っている。未取り込みのまま次の担当が `docs/instructions/` を開くと、§4.1-6（是正 2 か所）・§4.2-8（一覧の経路）・§4.5-5（独立テーブル）・§9.1-2 の限定が存在しない v1.2.0 を読む。**
    2. **★★`§4.1-6` の「2 か所限定」は、実装上「ヘルパ 2 本 / 症状 3 つ」になった。** 裁定（**D-491**）は (a) 引き継ぎオプションの数え上げ ／ (b) 検証結果の書き込みガード の 2 つを挙げたが、**(b) の実体である共有ヘルパ `setuprepo.comboSetupExists` には呼び元が 2 つある**——`requireComboSetupLinkTx`（裁定が挙げた症状）と **`CreateSetupLink` の冪等判定**である。**後者は、結合が無いままだとゴミ箱のセットプレイでも `exists=true` になり、後続の `SetupExistsActive` による `ErrNotFound` へ到達せず黙って成功を返す**（撤回前は行ごと消えていたため `exists=false` に落ちていた）。**⇒ 同一ヘルパ・同一不変条件であり §9.1-2 の区別（本サブの変更によって初めて挙動が変わる）に合致するためスコープ拡大ではないと判断し、ヘルパ側を直して 3 症状とも閉じた。** **★片方だけ直すと同じヘルパの 2 呼び元のうち一方だけが不変条件を回復した状態になる。** `CHANGE-122` へ写す際の数え方の確認を設計伝達レポート §2-1 で求めている。
    3. **★完全削除の前チェックをトランザクション内に置き、コンボ側と揃えなかった**（指示書 §4.3-1 の「揃えられない事情」枠）。**`M23-RESEARCH-01` §D-6 がコンボ側の前チェックを「Tx 外であり TOCTOU の窓を作る形」と実測して記録している**ため、新しい経路にその窓を最初から作らない側を採った。**⇒ 両者が非対称になった。** **コンボ側は触っていない**（§2.2-2）。既存の窓の是正は followup 候補（`setup-permanent-delete-precheck-tx`）として設計伝達レポート §4-3 / §4-6 へ。**`M23-06`（コンボ側の完全削除が CASCADE に依存している 5 表の是正）と同じ手番で揃えるのが自然に見える。**
    4. **★`change-number-registry.md` §1 の `122` 行と改訂履歴 `1.170.0` が「(1) 機能の新設 2 本」のままである**（本作業ツリーの版で実査）。**§4.2-8 で削除済み一覧の経路が加わったため 3 本である。** 設計卓から「`CHANGE-122` を 3 本へ、経路表の追記も 4 本立てへ直した（§2.1-a2）」と連絡を受けているが、**`registry` 側は本作業ツリーの版では未修正。** **⇒ `E-114`（同じ数字の写し先が複数あり片方だけ直る）の同型であり、取り込み時に併せて確認が要る。** **`registry` は設計卓の手番。**
    5. **★`followup-backlog.md` の `architecture-patterns-s11-setup-exception` は解消した。** 同項は「`architecture-patterns` §11 の一般化がセットプレイに当てはまらない」と記録していたが、**本サブが案 P1 を撤回して `combo_setups` の物理削除をやめたため当てはまるようになった。** **⇒ 本項は「§11 に例外を書き足す」ではなく「例外が消えたことを §11 へ反映する」へ変わる**（`CHANGE-122` §2.3 の見立てどおり）。**同書も `followup-backlog` も設計卓の手番であり、製造は編集していない**（**D-382**）。
    6. **★`docs/handover/code-facts.md` の再生成が要る。** `internal/repository/setup/restore.go` ／ `internal/service/setup/restore.go` ／ `internal/api/setup/restore_handler.go` の 3 本が新規で、ルートも 2 本増えている。**本サブでは再生成していない**（派生資料の再生成は独立した手番であり、**設計卓の武装中には実行できない**＝実装ソースが作業ツリーに無いため）。**製造・改善セッションか開発者の手番。**
    7. **★§3.3-1 の走査で見つかった穴のうち 3 件は塞がず報告のみとした**（§9.1-2）。**`FindComboIDsBySetupID` / `FindComboIDsBySetupIDs`**（`parentComboIds` に削除済みコンボ id が混ざる。`M23-overview` §4.9 の穴 6 と同一・**`M23-03` の担当**）と、**`FindCandidateSetups` の除外副問い合わせ**（**除外方向のため安全側**）。**いずれも「本サブの変更が無くても同じ挙動」であり、§9.1-2 の区別で「他所の穴」に落ちる。** **★「壊した分は直す」を「見つけた分は直す」へ広げていない**——広げると `M23-03` が空になり担当が二重になる（**D-491** の指定）。
    8. **★`make e2e` は 158 passed で flaky 0 だった**（1 走）。`M23-01` が観測した「並列走行で `POST /api/combos` が 500 を返す事象」（同サブ横断課題 5）は**本サブの走行では再現しなかった**。**★ただし 1 走のみであり、再現しなかったことを「解消した」とは読まないこと**（`E-84` の型を避ける）。本サブも E2E の書き込み量を増やしている（新規 spec 3 本＋その後片付け）。
### M24-09a: CI の新設（PR＝高速検査 ／ nightly＝3 OS クロスビルド）と依存の棚卸し（2026-08-20）

- **結果**: **本番コード・テスト資産の diff 0 バイト。消費マイグレ連番 0 本（disk 末尾 `000077` のまま）／ 新規依存 0 件 ／ スキーマ変更なし ／ 画面の変更なし。** 消費 CHANGE ＝ **`CHANGE-129`**（設計卓が 2026-08-20 に起票済み・registry §1 登録済み ⇒ **製造側の追加登録は無い**）。**`.github/workflows/pr-checks.yml`（PR 高速検査・3 job 並列）と `.github/workflows/nightly-crossbuild.yml`（nightly 3 OS クロスビルド）を新設**（`.github/` はそれまで不在で、本サブがこのリポジトリで最初の CI 定義）＋ **README に「CI」節**（純粋な挿入・既存記述の書き換え 0）。自己テスト＝`go test -count=1 ./...` **53 ok / 9 no test files / FAIL 0**（142.2 秒）／ `pnpm test -- --run` **170 files / 1674 tests passed**（64.9 秒）／ **`make e2e` は実行していない**（本サブは E2E に触れないため。「緑」ではない）。レビュー往復 **1 回**（上限 2 回・未到達）・**高 4 / 中 9 / 低 6**・**高の不採用 0 件**・**§J 停止時記録の新規 0 件**。
- **報告**: 完了報告 [`m24-09a-completion-report.md`](m24-09a-completion-report.md) ／ レビュー [`m24-09a-review.md`](m24-09a-review.md)（**末尾に自動トリアージの採否記録あり**） ／ 設計伝達レポート `docs/handover/design-reports/20260820-m24-09a-design-exceptions.md`
- **★横断課題**:
    1. **★両ワークフローは 1 度も実行されていない。DoD §5-1 / §5-2 / §5-4 は未達のまま残る。** 製造セッションから GitHub Actions を起動できず、実行結果も取得できなかった（**Actions API がエージェントプロキシで HTTP 403** ／ GitHub MCP は `.claude/settings.json` の `mcp__*` 一括 deny ／ `gh` CLI 未インストール）。**指示書 §2.3 / §9.1-3 は「実行できない場合はワークフローを書かずに停止」と定めるが、§11-1 の暫定案に従い Plan Mode で開発者へ提示し「案 B（製造が書き、実行と緑の確認は開発者の手番）」が選ばれた**（2026-08-20）。誤読対策は 3 重（両ファイル冒頭の削除条件つき `★★ 未検証 ★★` ブロック ／ README の注意書きと「初回の受入確認」5 手順 ／ 完了報告 §8 の DoD で ✗ 明示）。**⇒ 開発者が初回の緑・意図的失敗での赤・nightly の artifact を確認するまで「CI は在る」と読まないこと。** 条文側の扱い（「repo で使えない場合」へ狭めるか、「製造が観測できない場合は人の手番へ渡す」分岐を足すか）は `CHANGE-129` の as-built 確定時の論点として設計伝達レポート §2-1 へ出した。
    2. **★`.claude/hooks/stop-test.sh:26` が `-count=1` を欠いた検査を毎セッション自動で走らせている。** 同行は `make test-go` を呼び、`Makefile:63` の `test-go` は `go test ./...` である。**⇒ 結果キャッシュが効いている状態では、何も実行せずに「失敗なし」と報告しうる。** 実測（4 コア）＝`go test -count=1 ./...` **142.2 秒 / `(cached)` 0**、`go test ./...`（キャッシュ投入後）**0.385 秒 / 53/53 が `(cached)` / exit 0**。**369 倍の差で終了コードは両方 0＝終了コードでは区別できない。** **本サブが CI 側で塞いだ穴が、フック側には残っている**（`E-84` と同型で、しかもフック側のほうが日常的に踏む）。`-count=1` を欠く箇所は他に 3 つ（`Makefile:76` ／ `CLAUDE.md:410` ／ `scripts/audit-resource-scan.sh:277`）。**`.claude/hooks/` も `Makefile` も指示書 §2.1 の対象外のため本サブでは直していない。`M24-09b` の候補**（レビュー 中-7 の「`-count=1` を守る機械検査の新設」と束ねられる）。
    3. **★`parallel-board` のマイグレ連番が §2.1 と §2.4 で食い違っている**（**本サブ由来ではない**）。§2.1（L40）は「次に払い出す ＝ `000079`」（`M23-01` へ `000078` を払い出し済み＝`D-479`）だが、**§2.4 の表（L297）は「次に払い出す番号 ＝ `000078`」のまま**。disk 末尾は `000077`（`ls migrations/` で実査）。**放置すると次の消費者が `000078` を再払い出しして衝突する**（`D-120` と同型）。**★同じ型の失効は過去に 2 度起きており、これが 3 度目である**（`D-144` の是正が 2 日で再失効 ／ `M20-02` のぶんは製造のレポートが検出）。`parallel-board` は共有直列リソースのため製造は触らず、設計伝達レポート §4-3 経由で戻す。
    4. **★followup `M14-i`（MPL 依存 `hashicorp/golang-lru/v2` の非リンク確認）を実測で解消できる。** `go.sum` に v2.0.7 が居るが `go.mod` の require には無く、**`go list -deps ./cmd/combomgr` に 0 件**（`-tags=embed_web` でも 0 件）。`go mod why -m` の経路は `modernc.org/sqlite` → `modernc.org/libc` → **`modernc.org/libc.test`** → `modernc.org/ccgo/v4/lib` → 当該モジュールで、**`.test` を経由する＝`libc` 自身のテストバイナリ専用**。**⇒ MPL-2.0 のコードは配布物に含まれない。配布判定前のゲートが 1 つ外れる**（対になる `M14-h`＝LICENSE 追加・README「ライセンス: 未定」の更新は未着手のまま）。**followup の状態更新は設計卓の手番**（`D-382`）。
    5. **ベースライン計測（`20260810-ci-baseline-measurement.md`）§5 の未決 5 件の消化状況。** **未決 1（可視性と Actions の可用性・課金）＝可視性のみ解消**（**private**・個人 User アカウント・既定ブランチ `main`。可用性と課金枠は 403 で読めず未解消）／ **未決 2（ランナーの実コア数）＝未解決**（初回実行の job summary で判明する。出力するようにしてある）／ **★未決 3（`pnpm install` の所要）＝ローカルで実測した**（**cold 5.51 秒 / warm 1.48 秒**。scratchpad へ `package.json` と `pnpm-lock.yaml` だけを複製し専用 store を切って計測。**既存 `node_modules` とロックファイルには触れていない**。ただし `--ignore-scripts` 付き・プロキシ経由であり **CI の実測で置き換えること**）／ **未決 4（`internal/infra/migration` の 91.3 秒の内訳）＝未調査**（**本環境 4 コアでは 53.1 秒で、パッケージ所要 1 位は `internal/service/combo` の 81.2 秒へ替わっている**）／ **未決 5（「3 回緑」は flaky でない証明ではない）＝README「赤いときの扱い」4 に明記**（3「flaky だから再実行を既定にしない」と両立することも説明した）。
    6. **★テストパッケージ数がベースライン計測時の 46 から 62 へ増えている**（テスト有 53 ＋ `no test files` 9）。ベースライン §3 の推定はすべて 46 パッケージ時点の値である。**環境差の実測**＝24 コア温 130.2 秒 → 4 コア温 **142.2 秒**（+9%・2 コア相当の 245.6 秒より速い）／ 冷 GOCACHE の追加コストは 13 秒 → **52.2 秒**へ拡大 ／ Vitest は 24 コア 13.2 秒 → 4 コア **64.9 秒**（**Go テストよりコア数の影響が大きい**）。
    7. **依存棚卸しの結果**（増減 0 件・`indirect` → `direct` 昇格 0 件）。**禁止ライセンス 0 件。** Go は `go list -deps ./cmd/combomgr` で**配布バイナリに実際にリンクされる 21 モジュール**まで降ろして判定（MIT 9 / BSD-2-Clause 2 / BSD-3-Clause 10）。npm は宣言依存 **45 件**（MIT 40 / Apache-2.0 3 / ISC 2）＋ 推移依存 **207 件**も走査。**★`CLAUDE.md` §6 の許可リストに明示の無い区分が推移依存に 4 件**（`pako`＝MIT AND Zlib〔`pdf-lib` 経由でバンドルに入る〕／ `tslib`×2＝0BSD ／ `caniuse-lite`＝CC-BY-4.0〔ビルド時のみ〕）——**禁止にも条件付きにも当たらないが、リストに書かれていない**。**★§6「最終更新が 2 年以上前」該当 5 件**（`lumberjack.v2` 3 年 6 か月 ／ `pdf-lib` 4 年 9 か月 ／ `tailwindcss-animate` 3 年 0 か月 ／ `pkg/browser` 2 年 7 か月 ／ `clsx` 2 年 4 か月。**上流 latest の公開日で判定**したため `react` 18.3.1〔上流 latest は 19.2.8〕は意図的なピン留めとして非該当）。**いずれも判断は開発者の手番**。
    8. **★否定形確認で「記載済みとされているもの」を探す際、走査対象を絞ると偽の否定が出る。** `followup-backlog` §F の「LAN の FW・AV 既知制約（README/log 記載済）」を確認する際、**`README.md` だけを走査して「実在しない」と結論しかけた**（Plan Mode でそう提示した）。**実体は `README.txt`（配布物 README）L61 / L68-94 にあり、ログ出力（`cmd/combomgr/main.go:421-424` 日本語 ／ `:466-469` 英語）と `main_test.go:22/44/61` の検証も実在した。** **⇒ §F の記述は真であり、指示書 §4.5 の分岐「実在する場合はそのままにし、書き直さない」に従って README.md への追記は取り止めた**（誤ったまま進めていれば二重管理を作っていた）。**`find . -iname "README*"` を先に打っていれば防げた。**
    9. **★nightly の artifact は `DES-002` §11.2 の配布物そのものではない。** artifact に入るのは素のバイナリ 3 点で、§11.2 が定めるのは `combomgr-windows-amd64.zip`（中身＝`combomgr.exe` ＋ **`README.txt`**）／ `combomgr-macos-arm64.tar.gz` ／ `combomgr-linux-amd64.tar.gz` の**アーカイブ 3 点**（名称も `macos-arm64` で `darwin-arm64` ではない）。**⇒ artifact をそのまま Releases へ上げると `README.txt` を欠いた配布物が出る**——**その `README.txt` こそ横断課題 8 で実在を確認した FW/AV トラブルシューティングの本体である。** アーカイブ化と同梱は公開時の人の手番（指示書 §1.3-3）。**あわせて `DES-002` §11.1（macOS は amd64 / arm64 の両方が非公式対応）と §11.2（配布物は macos-arm64 の 1 点のみ）が食い違っており、Intel Mac 向けの成果物は nightly でも出ない**（Makefile も §11.2 に揃っている。**本サブは Makefile の構成をそのまま使ったため温存**）。
    10. **★`M23-01` との交差は 0**（`D-477` / `D-481` の並列可判定は as-built でも成立）。base commit `3aaf3e5` 時点で `M23-01` の as-built は無く、本サブの diff 3 ファイル（`.github/workflows/` 2 本 ＋ `README.md`）はいずれも `M23-01` の touched area（`migrations/000078` ／ Go サービス層・リポジトリ層テスト ／ `web/e2e/` spec ／ `ComboDetailPage.tsx` ／ ゴミ箱 UI ／ `Header.tsx` ／ `router.tsx`）に含まれない。**`web/e2e/` と Go テストの read-only も遵守**（diff 0 バイト）。
    11. **★`M24-overview` §5.2 の `E-14` 交差表が未同期。** 同表は `M24-09a` の touched area に `internal/api/config/`・`internal/service/config/`（`CO-012`）を挙げているが、**指示書 §1.3-5 は `CO-012` を `M24-09b` へ明示的に移している**（`D-481` による分解）。**製造は指示書に従い config 系 BE に一切触っていない。** 同期の可否は設計卓の判断（設計伝達レポート §2-2）。あわせて **`CO-025` の割付が「M23（旧M20 表記を同期）」のままで `D-386 (5)` の改番が未適用**（`M24-RESEARCH-01` §6① が既に指摘済み。**`grep 'M24'` では拾えない行**）。
### M24-09a: CI 初回受入確認の実測値（2026-08-22）

- **結果**: **PR checks が 2 経路とも緑で完走した**——`pull_request`（ブランチ）**5m53s** ／ `push: main`（マージ）**6m46s**。いずれも受入条件の **10 分以内**を満たす。**job 別の実測**＝`go test` **5m48s** ／ `web test (Vitest)` **4m1s** ／ `go vet + go build` **1m16s**。**★課金は job 単位・1 分未満切り上げの合算で 13 分/run**（ウォールクロックの 5m48s とは別物）。**`go test` の `(cached)` パッケージ ＝ 0**（`-count=1` が効いていることの確認）。**ランナー実コア数 ＝ 2**。**`pnpm install` の CI 実測 ＝ 6 秒**。意図的失敗テストで `go test` job が赤になることを確認（run: `32559162042`）。nightly を手動起動し `combomgr-crossbuild` に 3 点が残ることを確認（run: `32557933392`）。branch protection へ必須 check 3 件（`go vet + go build` ／ `go test` ／ `web test (Vitest)`）を登録。両ワークフローの未検証マーカーを削除。
- **報告**: 完了報告 [`m24-09a-completion-report.md`](m24-09a-completion-report.md) §8.2 の §5-1 / §5-2 / §5-4 を未達 → 達成へ更新 ／ 設計伝達レポート `docs/handover/design-reports/20260820-m24-09a-design-exceptions.md` §1-3 を訂正
- **★横断課題**:
    1. **★設計伝達レポート §1-3 の断定は誤りだった。** 同節は「リポジトリ最初のワークフローは既定ブランチに載るまで `pull_request` で拾われない」と書いたが、**実測で否定された**——`pull_request` の run（`32554255983`）は **`main` にワークフローが無い状態で起動し、緑で完走した**。**PR #87 の作成直後だけ `no runs found` だった原因は特定できていない**（`Settings → Actions → General` を開いた際に設定が保存され初期化された可能性 ／ 初回登録の時間差、のいずれか）。**⇒ 分からないことを分かったように書いたのが誤りであり、次に同型の事象が起きたら「原因未特定」のまま記録すること。**
    2. **★GitHub Actions の Node 20 deprecation 警告が全 job で出た。** `actions/checkout@v4` ／ `actions/setup-go@v5` ／ `actions/setup-node@v4` ／ `actions/cache@v4` ／ `pnpm/action-setup@v4` が `using: node20` を宣言しており、ランナーが強制的に Node 24 で実行している。**緑だが、Node 20 は 2026-09-16 にランナーから完全撤去される。** 本追記と同じ手番で最新メジャーへ更新した（`pnpm/action-setup` は Node 24 対応版の有無を実査して判断）。**★製造時のピンは訓練時点の知識に基づいており、この移行を織り込めていなかった。**
    3. **★無料枠の実消費ペースが確定した。** **13 分/run**（3 job の切り上げ合算）× 直近ペース **5.5 PR/日** × 1 PR あたり 2〜3 run ＋ nightly 約 5 分/日 ＝ **148〜220 分/日**。**private の無料枠 2,000 分は 9〜14 日で尽きる。** 尽きると workflow が止まり、**必須 check を登録済みのため PR がマージできなくなる。** 削減策は効果順に——`paths-ignore` の導入（直近 commit の 57% が `docs:`。**ただし skip した job は必須 check として pending のまま残るため受け皿 job が要る**）／ `push: main` トリガの削除（PR で同じツリーを検査済み）／ nightly を毎日から週 1 へ ／ `retention-days` を 14 から 5 へ（artifact は zip 後 32 MB/回で、14 日保持だと 448 MB ＝ 500 MB 枠の 90%）。**判断は開発者。**
### M23-03: 参照側の `deleted_at` 除外の穴を 1 件ずつ塞ぐ（＋ 削除・復元の契約を as-built で固定）（2026-08-22）

- **結果**: **`go test ./... -count=1` 全 62 パッケージ green（FAIL 0・`(cached)` 0）／ `pnpm test` 171 files・1682 tests green ／ `make e2e` 160 passed。消費マイグレ 0 本（disk 末尾 `000078` のまま）／ 消費 CHANGE ＝ `CHANGE-123`（設計卓が起票済み・登録済み）。** 6 か所を裁定どおり処理——**`#1` は塞がず理由コメントを 2 か所へ固定 ／ `#2` `#3` `#4` `#5` に述語追加 ／ `#6` を表示用 `FindLiveComboIDsBySetupID(s)` と検証用 `FindComboIDsBySetupIDAllowDeleted` へ分割し呼び出し側 7 か所を全数割り当て**。**Go テスト 12 本新設・E2E spec 1 本新設。是正を戻すと赤くなることを 6 件すべてで実測**（`#1` を塞ぐと `TestService_PermanentDelete_OK` が赤＝指示書 §4.1-2 の主張が確定）。**フロント差分 0。**
- **報告**: 完了報告 [`m23-03-completion-report.md`](m23-03-completion-report.md) ／ レビュー [`m23-03-review.md`](m23-03-review.md) ／ 設計伝達レポート `docs/handover/design-reports/20260822-m23-03-design-exceptions.md`
- **★横断課題**:
    1. **★`#3` を塞ぐ理由が指示書 §4.3-2 の記述と食い違っていた（`CHANGE-123` へ写すときに要訂正）。** 同項は「塞がないとゴミ箱のコンボが『採用済み』を主張し続ける＝利用者に誤った状態が見える」と書くが、**実査ではその状態は応答に出ていなかった**——`listAdoptedComboPunishesSQL` の本番の呼び元は `service/punishfinder/service.go:306` の 1 か所だけで、そこで作る `adoptedSet` を引くのは同じ関数が `combos.List`（既定で `deleted_at IS NULL`）で並べた生存コンボのみである。**⇒ `#4` とまったく同じ構図であり、`architecture-patterns` §11 の判断の軸では「段 2（誤った状態が見える）」ではなく「段 4（どちらでも実挙動が変わらない）」に属していた。** **裁定（塞ぐ＝D-495）は変えずに実装したが、理由は「別経路の絞り込みに守られているだけの状態の解消」へ差し替えた**（コメントにもそう書いた）。停止条件は §3.3-4（`#4`）にしか置かれていないため報告のうえ進めた。**設計卓が `DES-002` へ写す際、指示書の文面をそのまま使うと as-built と食い違う。**
    2. **★「N か所直す」の N は調査時点の値であって着手時点の値ではない（2 例目）。** `M23-RESEARCH-01` 軸 E-5 は `#6` の使用箇所を 5 か所と数えていたが、**着手時点では 7 か所**だった——`M23-02` が `ListDeletedSetups`（`service/setup/restore.go:157`）を新設して増えていた。`architecture-patterns` §11 の既存注記（`M23-02` の「1 本のヘルパに呼び元 2 つ」）と同型であり、**同節へ「呼び元の数は着手時に数え直す」の追記候補として設計伝達レポート §4-6 へ出した**（`docs/handover/` は設計卓の手番）。
    3. **★コンボ側とセットプレイ側の削除・復元が 3 点で非対称であることが逐語で確定した**（`M23-06` の入力）。**(a) 論理削除の `WHERE`**＝コンボは `WHERE id = ?`（述語なし・2 度目の DELETE も 204 で冪等・`deleted_at` を上書き）／ セットプレイは `AND deleted_at IS NULL`（2 度目は 404・上書きしない）。**(b) 完全削除の前チェックの位置**＝コンボは Tx 外 ／ セットプレイは Tx 内（`M23-02` §9 が意図的に揃えなかった箇所）。**(c) 復元は両者一致**（`AND deleted_at IS NOT NULL` → 0 行なら 404・`version` 据え置き）。**本サブでは揃えず報告に留めた**（§4.6-5）。
    4. **★`notation.ResolveSetupRecipe` に本番の呼び出し元が 0 件である。** `#5`（`setups` 側 `GetRecipeCache`）は `#2` と対で塞いだが、**参照は `setup_resolver_test.go` と `api/combo/handler_test.go` の mock のみ**で、セットプレイのレシピ文字列を返す経路は画面にも API にも無い。**撤去するか実装するかは設計判断**（followup 新規候補として設計伝達レポート §4-5 へ出した）。
    5. **★レビュー「高」指摘 1 件——失効した帰結が `M23-overview` §4.9 に残っている**（**採用済み。訂正は設計卓の手番**）。横断課題 1 と同根で、**`DES-002` を直しても `docs/instructions/M23-overview.md` §4.9 の表（`#3` 行）の「⇒ ゴミ箱のコンボが採用済みを主張し続ける」は残る。同表は `M23-04`〜`M23-06` が読む正本であり、動作は正しいためテスト・lint・型検査のいずれも緑になる**（`M19-DESIGN-08` §3.1 の `D-250` と同型）。**製造は overview・指示書を編集しないため、設計伝達レポート §4-7 へ訂正先として名指しした。** **⇒ 不採用にした「高」は 0 件。**
    6. **★`GetRecipeCache` を「キャッシュが NULL 化されたか」の観測手段に使っていた既存テストが 1 本あった。** `internal/service/notation/cache_test.go` の `TestDeleteComboCache_NullifiesCache`。`#2` を塞いだ時点で `(nil, nil)` ではなく `ErrNotFound` が返るようになり赤くなったため、**主張は変えず観測を列の直読みへ変更した**（`SELECT recipe_cache FROM combos WHERE id = ?`）。**⇒ 述語を足す変更は「その関数を観測器として使っているテスト」を壊しうる。実装側の呼び元だけでなくテスト側の呼び元も数えること。**
### M23-04: 復元時のバリデーション（落とさずに戻して警告する）（2026-08-22）

- **結果**: **`go test ./...` 53 パッケージ green（FAIL 0・テスト関数 1246 本 PASS）／ `pnpm test` 172 files・1686 tests green ／ `make e2e` 162 passed（flaky 1 ＝ `m19-03` B2・単体 8/8 緑で非回帰を確認）。消費マイグレ 0 本 ／ 消費 CHANGE 0 件（`CHANGE-124` は設計卓が起票）。** 復元 2 経路の成功応答へ `warnings` を新設（**変更系の応答に `warnings` を載せる実装は既存に無く、本サブが最初の実装者になった**＝§3.3-1 の実査）。**`VAL-C08` / `VAL-S03` を復元経路でも走らせ**（`VAL-S03` はインライン重複 2 か所を 1 本へ切り出し）、**`VAL-R01` / `VAL-R02` を新設**（発火条件の非対称は意図・D-494）。**作らないと決めた検証 4 件を理由付きで記録。**
- **報告**: 完了報告 [`m23-04-completion-report.md`](m23-04-completion-report.md) ／ レビュー [`m23-04-review.md`](m23-04-review.md)
- **★横断課題**:
    1. **★`VAL-D01` は実装が存在しない。** 指示書 §1.3 の表は「`character_id` が存在するキャラクターか＝`VAL-D01`・ERROR」を**既存コード**として挙げているが、`grep -rn "VAL-D01" --include=*.go internal/` のヒットは doc コメント 1 行のみで、**その役割は `VAL-C01`（コンボ）と `VAL-S01`（セットプレイ）が担っている。** 本サブでは新設していない（`characters` にアプリ操作での削除経路が無く、§4.5-2 と同じ「起こりえないことに検証を書かない」＝`E-117` に当たるため）。**★2026-08-22 決着＝設計卓の対応は不要。** `DES-006` §2.2 の `VAL-D01`〜`D03` は**仮登録（`is_draft = true`）向けの緩和ルールの記述**であり、独立実装を持つ前提ではない。**同節は `VAL-D03` について既に「独立した実装関数・定数を持たない／`VAL-Cxx` の nil スキップに畳み込まれた挙動」と明記している**（`CHANGE-060` ／ `M16-01`）。**`VAL-D01` も同型で、実体は `VAL-C01`。** ⇒ 設計伝達レポート §4-4 で閉じた。**★教訓**: 「実装が無い」を報告する前に、**同じ表の隣の行に先例注記が無いかを見る**（先に読んでいれば往復を作らずに済んだ）。
    2. **★`ValidationIssue` に `Details` を足した。共有型であり、影響先は復元 2 経路に限らない。** `omitempty` かつ復元経路以外では nil のままなので**既存の `400 validation_failed` ＋ `details.validations` の応答形は変わらない**が、**型としては全 VAL 経路が持てるようになった。** `M23-05` はこの器へ載る（衝突相手の id を `details` で返せる）。
    3. **★一括復元の警告は「件数を畳んだ 1 枚」までしか出していない**（指示書 §11-1 の暫定案）。**どの件に警告が付いたかを一覧で出す導線は作っていない**（`M23-06` / `M23-07` の担当）。応答の `details` には id が入っているため材料は揃っている。
    4. **★フロントの i18n テストで「キーをそのまま返す `t` モック」を使うと、本サブの主張は 2 つとも判定できない。** 「サーバの日本語文をそのまま出していないこと」も「件数が畳まれたこと」も、キー文字列を見ているだけでは通ってしまう（実際に一度それで空振りした）。**⇒ `restoreWarnings.test.tsx` は実 `ja.json` を引いて `{{var}}` を差し込む最小の `t` を使っている。** 副産物として翻訳キーの実在も守られる。既存の `TrashSetupListRow.test.tsx` 等はキー返しモックであり、**文面に関する主張を足すときは同じ落とし穴がある。**
    5. **★レビュー実測（`m23-04-review.md` ＋ 同書「取り込み結果（自動トリアージ）」節）＝重大 0 件・高 1 件・中 3 件・低 8 件。採否は 高 1/1 採用・中 3/3 採用・低 5/8 採用（不採用 3 件は理由を同節に記載）。★「高」指摘の不採用は 0 件（＝開発者エスカレーションの発火なし）。**
    6. **★本エントリは当初、レビュー実施前に「不採用 0 件」と断定していた**（レビュー高-1 指摘・訂正済み）。**結果的に真になったが、レビュー前に書いた断定であったこと自体が誤りである。** 原因は製造 CLI（`implement_plan_full`）が完了報告と索引行を Phase B（レビュー）より前に commit する流れにあり、**同じ形は他サブでも起こりうる。恒久是正の要否は設計卓の手番**（設計伝達レポートへ申し送り候補）。
### M23-05: 削除済み行と再登録の衝突（`VAL-C02` を変えずに、その外側へ落とさない検証を 4 件足す）（2026-08-22）

- **結果**: **`go test ./... -count=1` 53 パッケージ green（FAIL 0・テスト関数 1271 本 PASS）／ `pnpm test` 174 files・1707 tests green ／ `make e2e` 165 件中 163 passed（flaky 2 は M20 系 spec 同士の競合。根本原因まで切り分け済み＝横断課題 3）。消費マイグレ 0 本 ／ 消費 CHANGE 0 件（`CHANGE-125` は設計卓が起票）。** **`VAL-C14` / `VAL-S07`（登録側）と `VAL-R03` / `VAL-R04`（復元側）の 2×2 を新設**し、**`VAL-C02` / `VAL-S04` は 1 バイトも変えていない**（`internal/service/validation/combo.go` は diff が空 ／ リポジトリ 2 ファイルは削除行 0 の純粋追加）。**母集団は `VAL-C14` が `superseded_by_combo_id IS NULL`（PUT の旧行を除く）、`VAL-R03` / `VAL-R04` が `id <> ?`（復元対象自身を除く）。破壊確認 2 件とも実測で赤くなることを確認。**
- **報告**: 完了報告 [`m23-05-completion-report.md`](m23-05-completion-report.md) ／ レビュー [`m23-05-review.md`](m23-05-review.md)
- **★横断課題**:
    1. **★`scripts/check-progress-log-index.sh` は偽陽性で緑を返す（検査そのものの欠陥）。** 本サブは索引行を 1 行も書いていない状態でも**同検査が「違反なし」を返した**（レビュー高-2 で指摘され、取り込み工程で実測して確認した）。原因は、**`M23-04` のエントリ本文に「`M23-05` はこの器へ載る」という文字列が含まれており、作業 ID の出現だけを見る照合が通ってしまう**こと。**⇒ 「検査が緑でも欠落は実在する」の実例である**（`check-artifact-integrity.sh` の注記「他の検査が緑でも、その緑が信用できるとは限らない」がまさに当たった）。**恒久是正は `scripts/` の変更であり設計卓／開発者の手番**——照合を見出し行（`### <作業ID>:`）に限定する等。**★次サブ以降も、索引行の追記は検査ではなく手順で担保すること。**
    2. **★指示書 §4.2 と §4.4 が食い違っていた（`VAL-R03` の旧行除外）。`CHANGE-125` 確定前に設計卓の裁定が要る。** §4.2 の散文は「`VAL-C14` と `VAL-R03` の母集団から旧行を除く」と書くが、§4.4 の表の `VAL-R03` 行にその述語が無い。**実装は §4.4 を採った**——§4.2 が挙げる 2 つの根拠（「旧行はゴミ箱の一覧に出ず利用者が復元できない」「`PUT` のたびに警告が出る」）は**どちらも削除済み側の母集団にしか当てはまらず**、生存行を見る `VAL-R03` に述語を足すと「隠された旧行を API 直叩きで復元した」場合に**画面に見えている重複を黙って見逃す偽陰性**になるため。**★ただしチェックリスト §9 は「`VAL-C14` / `VAL-R03` の母集団に旧行が入っている」を重大の判定基準に挙げており、放置すると `DES-006` に「`VAL-R03` は旧行を除く」が書かれない状態で確定する。** 理由はコード注釈（`FindActiveByDuplicateKeyExcludingTx`）と完了報告 §4.2 に残した。**★着手時点で気づいて報告すべきだった**（レビュー高-3）。
    3. **★`make e2e` の flaky は「フレーク」ではなく再現条件の判っている競合である（M20 系 spec の担当範囲）。** `m20-04-preset-management` と `m20-05-recipe-cache-wiring` は**どちらも既定プリセット（`config` のグローバル状態）を書き換える**が、`playwright.config.ts` は `workers` を設定しておらず `fullyParallel: false` は**ファイル内の直列化しか保証しない**ため、両者が別ワーカーで同時に走る。**実測＝`--workers=1` なら 22 passed、既定の並列なら 3 failed で再現**（落ちるのはすべて `D-313` 系）。**⇒ 「再実行したら緑になった」で閉じないこと。** 恒久対応（同一ワーカーへの固定等）は M20 系 spec の担当。
    4. **★`M23-04` §1.6-2（「既存の登録・更新経路へ `warnings` を遡って足さない」）を本サブが解禁した。その結果、失効したコメントが 5 ファイルに残った。** 「`warnings` / `details` を設定するのは復元経路だけである」という命題が `internal/api/combo/dto.go` ／ `internal/api/setup/dto.go` ／ `internal/service/validation/result.go` ／ `web/src/features/combo/types.ts` ／ `web/src/features/setup/types.ts` の 5 か所で断言されたままだった（レビュー高-1・取り込みで全件是正）。**動作は正しくテスト・lint・型検査のいずれも緑になるため、人が読む以外に見つける経路が無い。** **★とくに `internal/api/combo/dto.go` は `CHANGE-125` の逐語源になりうる。** **⇒ 「器を広げる」変更は、その器を説明している全箇所を `grep` で数えてから着手すること。**
    5. **★`POST /api/setups` というルートは存在しない**（実ルートは `POST /api/combos/:comboId/setups`）。指示書 §4.1 / §2.1 の表記は略称であり、`CHANGE-125` の逐語には実ルート名で書くこと。**あわせて `VAL-S04` の応答は `409 duplicate_setup` であって `400 validation_failed` ではない。**
    6. **★`VAL-S07` / `VAL-R04` は `M23-02` 適用前に論理削除されたセットプレイを 1 件も検出できない**（当時の論理削除が `combo_setups` を DELETE していたため、JOIN で拾えない）。**⇒ dev DB で件数を数えたときに「0 件だった」の解釈を誤らせる**——検出できていないのか本当に無いのかが区別できない。`CHANGE-125` へ注記が要る。
    7. **★セットプレイ側の実データ件数は未計測のままである**（指示書 §3.3-7）。本セッションに dev DB が存在せず（`find . -name '*.db'` → 0 件）、`M23-RESEARCH-01` 追補 H-5 も `combos` / `combo_steps` しか数えていない。**推測で埋めず「数えられない」と記録した。件数は優先度を決めるだけであり、4 件とも実装済み。**
    8. **★登録応答では `validations` と `warnings` の両方に警告が載りうる**（`VAL-C03` / `VAL-C08` / `VAL-C10` / `VAL-C11` は `validations`、`VAL-C14` は `warnings`）。**同じ severity の警告が 2 経路に分かれた状態が新しく生まれている。** 実害は無いが、`DES-002` §4.2 / §4.3 へ登録経路を書き足すときに明記しないと後任が迷う（レビュー中-5）。
    10. **★★登録側の警告の文面が「実装がしないこと」を約束していた（開発者の実機確認・レビュー後に判明）。原因は文言選びではなく、指示書の目的と手段の食い違いである。** 当初の文面「作り直す代わりに復元できます」は**選べるという誤解を生む**が、警告が出る時点で**登録は完了して詳細画面へ遷移しており、選べる瞬間はどこにも無い**。**★根本原因＝指示書 §1.3 は「作り直す前に告げる ⇒ 重複そのものが減る」を目的に掲げるが、§2.1 / §4.6 が指定した手段は「保存成功後の応答に載せるトースト」である。保存後に告げるものは、定義上「作り直す前」に告げられない。** 製造は文面を**実装がしていること**ではなく**§1.3 の目的**から書いてしまった。**⇒ 文面のみ実装に合わせて是正し（ja/en ＋ Go の診断文 ＋ 回帰ガードのテスト）、保存前ダイアログは設計卓へ返した**（§1.4-2「重複を解消する導線」＝`M23-06`/`M23-07` ／ §4.6「モーダルにしない」／ チェックリスト §9 が §1.4 への踏み込みを重大としているため）。**★自動テストでは検出できない型である**——文面は翻訳キー経由で正しく描画され、テストも lint も型検査も緑になる。**実機で人が読む以外に見つける経路が無い。**
    11. **★上記の設計判断が要る点 3 つ**（`M23-06`/`M23-07` の入力）: (a) **「両方入れる」はセットプレイでは矛盾する**——同一親・同一レシピの生きたセットプレイ 2 件は `VAL-S04` が ERROR（409）で拒否している状態であり、許すと**通常の登録では作れない状態をこの導線からだけ作れる**。(b) 保存前チェックの土台は `POST /api/combos/check-duplicate` に在るが**生きた行しか見ず、セットプレイ側には同等の API が無い**。(c) **`DES-006` §11.2 は「ERROR はモーダル」であり、WARNING でモーダルを出すのは §11.1 からの逸脱**になる。
    9. **★チェックリスト §9（「§7.5 の 6 件のいずれかが完了報告に無い」＝重大）と `M23-04` 教訓 3（「レビュー結果を参照する記述はレビュー後に埋める」）が正面から衝突する。** 本サブは「意図と再開条件を書いたプレースホルダを置く」形で両立させたが、**恒久の解は指示書テンプレート側にある**（レビュー中-4 も同じ指摘）。設計卓の手番。
### M23-06: ゴミ箱の列と見せ方（同じ根から出た 2 つの症状に、逆の答えを出す）（2026-08-23）

- **結果**: **`go test ./...` 53 パッケージ green（FAIL 0）／ `pnpm test` 175 files・1752 tests green ／ `make e2e` 168 passed（FAIL 0）。消費マイグレ 0 本 ／ 消費 CHANGE 0 件（`CHANGE-127` は設計卓が起票）。** **コンボ表は 7 列 → 6 列（「ルート」列を撤去）、セットプレイ表は 3 列 → 4 列（選択列を追加）。** 削除済みセットプレイのレシピ文字列を `setup_steps` からサーバ側で解決し、既存 `defaultRecipe` を埋める形にした（**応答のフィールドは増やしていない**＝開発者裁定 A）。一括選択はコンボ用・セットプレイ用の 2 本の配列（案 b）。**破壊確認 5 件すべて実測で期待どおり（3 件は赤、1 件は緑のまま、取り込みで足した 2 件は赤）。**
- **報告**: 完了報告 [`m23-06-completion-report.md`](m23-06-completion-report.md) ／ レビュー [`m23-06-review.md`](m23-06-review.md)（**重大 1 件・高 4 件・中 4 件・低 6 件。採否は 高 4/4 採用・中 3/4 採用・低 4/6 採用。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし**）
- **★横断課題**:
    1. **★★指示書 §4.3-2 の前提が実装と食い違っていた。`ResolveSetupRecipe` は論理削除済みの行に使えない。** 内部で引く `setupRepo.GetRecipeCache` の SQL が `WHERE id = ? AND deleted_at IS NULL` であり（**`M23-03` §4.2 が「combos 側と 2 つで 1 組」として意図的に塞いだ**）、削除済み行では `ErrNotFound` になる。**⇒ `D-513`（「`resolve-setup-recipe` を撤去するか」）の決着は「撤去しない／塞ぎに触らず、計算本体を本番の経路から使う」という第三の形になった**（開発者裁定 B）。**★`ResolveSetupRecipe` 自体は依然として本番の直接呼び出し元を持たない。撤去の可否を将来また問うなら、この事実が出発点である。**
    2. **★開発者裁定 A / B（2026-08-23）は、指示書の明示的な指定を覆している。** A＝「応答にフィールドが増える」（§4.3-3）を覆し、既存 `defaultRecipe` を埋める形にした ／ B＝「`resolve-setup-recipe` の本番呼び出し元をここで作る」（§4.3-2）を覆し、読み取り専用の経路を新設した。**⇒ `CHANGE-127` の反映後に一次記録を辿れるよう、ボード登録は設計卓の手番**（設計伝達レポート §4 の候補。完了報告 §9 に置いてある）。
    3. **★`scripts/check-progress-log-index.sh` が索引行の欠落を検出できない状態が、`M23-05` に続いて 2 サブ連続で当たった。** 同スクリプトは作業 ID の文字列が本ファイル中に現れるかを見るが、**その ID は他サブの本文から「入力になる」等の文脈で既に言及されている**（`M23-06` は `M23-03`〜`M23-05` の行から 7 回）。**⇒ 自分の節が無くても緑を返す。** `M23-05` 横断課題 1 と同型であり、**同じ穴が繰り返し当たっている事実**として §J（`progress-log-index-check-false-green-recurrence`）へ登録した。**恒久是正は `scripts/` の変更であり設計卓／開発者の手番。それまでは製造 CLI Phase D の手順で担保する。**
    4. **★★テストの親が実アプリの親と違うと、実装した機能が 1 フレームも表示されないまま緑になる。** 本サブが §4.6-3 で足した「一括復元の警告の内訳」は、`onComplete()` が親（`TrashPage`）の選択状態を空にした瞬間に `TrashBulkActions` が `totalCount === 0` で `return null` するため、**実アプリでは表示されなかった**（レビュー高-1）。テストが緑だったのは `onComplete` を `vi.fn()`（no-op）にしており、**親の再描画が起きなかった**ためである。**⇒ 結果表示を主張するテストは、親と同じ「選択を空にする」動きを持つ形（`renderWithRealParent`）で書くこと。** **★同じ理由で「N 件失敗」の `role=alert` は `M23-02` 期からずっと不可視だった**——本サブの修正で同時に直った。**⇒ 「新しい要求を既存の描画経路の上に載せるとき、その経路が実際に見えているかを先に確かめる」。**
    5. **★`resolveMoveStep` の `FindPresetByID` がステップごとに走る（`N × S`）。射程外として見送り §J（`recipe-resolver-preset-lookup-per-step`）へ登録した。** **★ただし、一覧経路で resolver を通したのは本サブが最初である**——従来の一覧は `recipe_cache` から読むだけだった。**⇒ 今後 resolver を一覧経路で使うサブが増えると効いてくる。**
    6. **★警告文面の連結作法が復元側と登録側で割れた。** 本サブが復元側（`restoreWarnings.ts`）の区切り・終端を i18n キーへ移したが、登録側（`saveWarnings.ts`・`M23-05` の射程）は `" / "` の直書きのままで終端句点も付かない。**本サブでは直していない**——登録側の文面は `M23-05` が実機確認を経て確定させたばかりであり（「復元できます」の撤回）、末尾を変えるとその確定を無断で動かすことになるため。**⇒ 揃えるなら `M23-05` の系統で判断すること。**
    7. **★名前が空のセットプレイは、現在の API では作れない（`VAL-S06` が登録・更新の両方で空名を弾く）。** **⇒ ゴミ箱に並ぶ名無しの行は `VAL-S06` 導入前の既存データだけである。** 本サブ §4.3 はその既存データに効くが、**E2E から名無しの行を作れない**ため、E2E は「削除済み一覧の応答にレシピ文字列が載ること」までを見て、画面のフォールバックはコンポーネントテストで確かめている。§J（`m23-06-unnamed-setup-unreachable-by-api`）へ登録済み。**設計卓が (a) 仕様として書く / (b) E2E 用の経路を用意する を選ぶこと。**
### M23-08: 削除・完全削除のサーバ側の是正（5 つの DELETE 文より、子表の一覧のずれを検出し続けるテスト）（2026-08-23）

- **結果**: **`go test ./... -count=1` 53 パッケージ green（FAIL 0・テスト関数 1291 本 PASS）／ `pnpm test` 175 files・1752 tests green ／ `make e2e` 168 passed（FAIL 0）。消費マイグレ 0 本 ／ 消費 CHANGE 0 件（`CHANGE-126` は設計卓が起票）。** **`HardDelete` へ CASCADE 依存 5 表の明示削除 ＋ self-FK 2 本の NULL 化／`PermanentDelete` の前チェックを Tx 内へ／`SoftDelete` へ `deleted_at IS NULL`（2 度目も成功する契約は保つ）／引き継ぎオプションの解除対象を生きたセットプレイに限定。** **★`web/` の差分 0 バイト**（`git diff --stat cdfcf0c -- web/` が空）。**破壊確認 3 件（明示削除を 1 表分消す ／ self-FK の NULL 化を消す ／ 列挙を空にする）とも実測で赤を確認。**
- **報告**: 完了報告 [`m23-08-completion-report.md`](m23-08-completion-report.md) ／ レビュー [`m23-08-review.md`](m23-08-review.md)（**重大 0 件・高 2 件・中 3 件・低 6 件。採否は 高 2/2 採用・中 3/3 採用・低 6/6 採用＝全件採用。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし**）
- **★横断課題**:
    1. **★★`P-04` の影響は「発火しないことがありうる」ではなく「接続によって実際に両方起きる」だった（実測）。** 実装前の probe で、FK=ON の接続では CASCADE が発火して 5 表とも 0 件になり、FK=OFF の接続では `combo_steps` 2 行ほか 5 表すべてが残った。self-FK は **FK=ON なら完全削除そのものが `FOREIGN KEY constraint failed (787)` で落ち**、FK=OFF なら dangling が残る。**⇒ `P-04` の根治を起こすかどうかの材料は、推論ではなく実測として揃った**（`M23` のスコープ外のまま。設計卓の手番）。
    2. **★★FK=ON だけで回すテストは、明示削除を 1 行も守らない。** 破壊確認 1 で `combo_tags` の明示削除を消したとき、**`fk_on` は PASS したまま `fk_off` だけが赤**になった（CASCADE が代わりに消すため）。**⇒ CASCADE 依存を明示削除へ移す作業では、FK を適用しない生接続で回す枝が必須である。** `setups` など他表で同型の作業をするときも同じ。
    3. **★指示書 §4.5 の見立て（読み側の問題）は実測で覆った。** 落ちる機序は「読みが除外している」ではなく「**読みが除外しているものを、書き（`DELETE ... NOT IN`）が除外せずに消している**」。文言どおり読み側を緩めていたら、ゴミ箱のセットプレイがコンボ詳細画面に出て `M23-02` / `M23-03` の意図した除外を壊していた。**開発者裁定（2026-08-23・Plan Mode）で書き側の限定へ切り替えた。ボード登録は設計卓の手番。**
    4. **★`unlink_all` の値域が変わった（`DES-002` §4.2 の契約更新項目）。** 「全部外す」から「利用者に見えている（＝生きた）紐付けを全部外す」へ。**⇒ 現状、削除済みセットプレイとの紐付けを解除する手段はどの画面にも API にも無い。** 導線を将来作るかは画面の判断であり設計卓へ渡す。**あわせて `DES-002` §4.2 の非対称 2 件（削除日時の上書き・前チェックの位置）が両方とも解消した。**
    5. **★`P-04` の「今日の実害」を特定した。** タグ削除ガードの `CountUsage`（`tag/repository.go:212-219`）は結合も述語も持たないため、orphan の `combo_tags` 行がタグを「使用中」に見せ続ける。**★詰み方は「画面は 0 件と表示 → 削除を押すと 409 → `force` は表示値から決まるので送られない → 何度押しても同じ」であり、UI からは抜けられない**（`TagManagementPage.tsx:60-62`）。**API を直接叩けば `?force=true` で消せるので絶対に不可能ではない。****タグ一覧の `usage_count` は `COUNT(c.id)` なので影響しない**——同じ表を読む 2 つの経路で結論が割れる。**射程外として §J（`tag-count-usage-inflated-by-orphan-combo-tags`）へ登録。★orphan の供給源は 2 つあり、本サブが塞いだのは `combos` 経由だけである**（`tags` 削除経由は `tag/repository.go:194-196` に同型の CASCADE 依存が残る）。
    6. **★★実 DB に orphan が 19 件実在した（開発者が 2026-08-23 に読み取り専用で計測）。`P-04` の物証である。** 内訳＝`combo_oki_options` **12** ／ `combo_steps` **6** ／ `combo_tags` **1** ／ 他 4 表は 0 ／ **self-FK の dangling は 2 本とも 0**。**⇒ 静的走査と probe が示せたのは「接続によって発火したりしなかったりする」という可能性までだったが、残骸が実在するということは本番で実際に発火していなかった時期があるということである。** **★根治サブを起こすかどうかの材料が、仮定ではなく実測として揃った**（M23 のスコープ外である点は変わらない）。**★`combo_tags` の 1 件には今日の実害がある**——横断課題 5 の `CountUsage` により、**タグ 1 件が「使用中」に見えて消せない状態が今この瞬間に存在する。** **★掃除はしていない**（データを消す変更＝開発者の判断）。§J（`combos-orphan-child-rows-count-unmeasured`）を「計測済み・掃除の要否が未決」へ更新した。**★あわせて開発者が実機で任意確認を 1 件実施**——materialize 生成物を持つ基底コンボの完全削除で生成物を巻き込まないことを実データで確認済み。
    7. **★★「新規ファイルを作る」ときも、作る前に同名の存在を確かめること。** `setup_carry_trashed_test.go` を新規のつもりで `Write` したが既存ファイル（`M23-02`・`D-491` の回帰テスト）で、テスト 3 本を一度消していた。**`go test` は緑のまま通る——消えたテストは走らないだけだからである。** 気づけたのは `git diff --stat` の deletions を読んだからであり、**テスト結果・lint・型検査のいずれからも検出できない型**。完全復元のうえ新規分を別ファイルへ分離した（完了報告 §7.5）。
    8. **★`unlink_all` の解除範囲を狭めるだけでは足りず、`PUT` へ再ポイントを同時に入れる必要があった。** 入れないと `MoveSetupResultReferences` が存在しない `(新 combo_id, setup_id)` の組へ結果行を移そうとし、**FK=ON の接続でキー変更編集そのものが `FOREIGN KEY constraint failed (787)` で落ちる**（実測）。**⇒ 中間表の解除範囲を変える変更は、その表を親キーごと動かす経路と一緒に見ること。**

### M23-07: ゴミ箱の未達の導線（入口と出口をつなぐ）（2026-08-23）

- **結果**: **`go test ./...` 1287 件 green（FAIL 0・53 パッケージ）／ `pnpm test` 178 files・1773 tests green（着手前 1752 → +21）／ `make e2e` 170 passed ／ `tsc --noEmit` 緑。消費マイグレ 0 本 ／ 消費 CHANGE 0 件（`CHANGE-128` は設計卓が起票済み＝D-523）。** **★画面操作だけでセットプレイをゴミ箱へ入れて戻せるようになった（`M23-02` 以来 1 度も通せなかった経路）。** 読み取り専用のコンボ詳細を `GET /api/combos/{id}/deleted` ＋ 画面 `/trash/combos/:id` で新設（**`GET /api/combos/{id}` にフラグを足していない**）。完全削除の拒否から紐付けを解除できるようにし、ゴミ箱画面の日本語直書き 22 件を i18n 化、一括操作バーを画面下部の sticky へ移した。**破壊確認 3 件すべて実測で期待どおり赤。**
- **報告**: 完了報告 [`m23-07-completion-report.md`](m23-07-completion-report.md) ／ レビュー [`m23-07-review.md`](m23-07-review.md)（**重大 0 件・高 1 件・中 4 件・低 7 件。採否は 高 1/1・中 4/4・低 5/7 採用。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 1 回で完了**）
- **★横断課題**:
    0. **★★「N 件」と書いたコメントを機械的に +1 すると、元から在ったずれが温存される**（レビュー高-1）。`internal/api/combo/routes.go` の「登録される N ルート」を **`10 → 11`** と増やしたが、**実数は 12 だった**。**★テスト・lint・型検査のいずれでも検出できない**——動作は正しく、数だけが嘘になる。**⇒ 「N か所」を書き換えるときは、増やす前に数え直すこと**（`architecture-patterns` §11 と同じ要求が、指示書 §3.3-8 / §3.3-10 で 2 回も出ていたのに、自分が書いた行では守れていなかった）。
    1. **★★`D-485`（「参照元コンボを列挙する専用の表示は作らない」＝`M23-02`）を本サブが上書きした。設計卓の裁定が要る。** 指示書 §4.3-1 とチェックリスト §1 / §9 が列挙を**必須**として要求しているため指示書を正とした。**設計上の理由は「拒否されたあとに紐付けを解除する導線が画面に無く、拒否された利用者が詰む」ことであり、`D-485` が想定していなかった状況である。** **⇒ 既存の否定テスト（`TrashSetupListRow.test.tsx`「拒否のとき、参照元コンボを列挙しない」）を列挙を主張するテストへ書き換え、`D-485` を根拠にしていたコメント 6 か所（`api-error.ts` ／ `model/api_error.go` ／ `model/setup.go` ×2 ／ `restore_handler.go` ／ `restore.go`）を as-built へ是正した。** **★`CHANGE-128` で `D-485` の扱い（撤回か条件付き維持か）を裁定すること。**
    2. **★★画面 URL を変えると E2E の行ロケータが広範囲に壊れる。実測 12 か所・6 spec。** ゴミ箱の遷移先を `/trash/combos/:id` へ変えたことで、`tr:has(a[href="/combos/${id}"])` の形のロケータが `M23-01` / `02` / `03` / `04` / `05` / `06` に跨って壊れた。**★指示書 §3.3-8 が数えさせたのは「画面側の遷移リンク 2 件」であり、その 2 件を直すと E2E が 12 か所壊れるという波及は数えられていない。** **⇒ 「URL を変える」変更では、画面側の参照だけでなく `href` に依存するテストの全数を先に `grep` すること。**
    3. **★設計卓の見立てと実測が 2 項目でずれた。どちらも実測を採った。** (a) **§3.3-10 実装コード内の `M23-07` 言及＝見立て 7 件・実測 11 件**（見立てが挙げていなかった 4 件は `repository.go` の 2 か所目 ／ `restore_validation_test.go` ／ `saveWarnings.unit.test.ts` ／ `m23-06-trash-columns.spec.ts` の 2 件）。(b) **§3.3-9 日本語直書き＝見立て「バー ＋ TrashPage」・実測 22 リテラル / 5 ファイル**（**`PermanentDeleteConfirm.tsx` は `t()` の使用が 0 件で丸ごと未 i18n だった**）。
    4. **★★sticky / fixed な要素を「null を返しうるコンポーネント」の外側でラップすると、空の枠だけが画面に貼り付く。** 一括操作バーを画面下部へ移す際、当初ページ側で `<div className="sticky ...">` を被せたが、`TrashBulkActions` は選択も結果も無いとき `null` を返すため**枠線だけが残った**。**⇒ sticky の指定はコンポーネント自身に持たせた。** `M23-06` 横断課題 4（「テストの親が実アプリの親と違うと 1 フレームも表示されないまま緑になる」）と同じ面での落とし穴であり、**どちらも「描画されない条件」を先に確かめていれば避けられる。**
    5. **★一括操作バーが失敗の理由を握り潰したままである（直していない・報告のみ）。** `TrashBulkActions` の `FailedItem.error` は捕捉されるが**画面に描画されない**（表示は `label` のみ）。**⇒ 一括での `409 setup_in_use` は「N 件失敗: 名前」としか出ず、理由も逃げ道も無い。** §4.3 は行単位の拒否表示を対象としており射程外と判断した。**後続サブの候補。**
    6. **★`make e2e` は毎回 1 件が flaky（リトライで成功）になる。毎回別のテストが当たる。** 2 回実行し、1 回目は `m19-03`（紐付け解除が 500）、2 回目は `m17-05b`（URL 遷移待ち）。**本サブの変更とは無関係であり、E2E スタック全体の実行タイミングに起因すると見ている。** **★1 回目は本サブが画面から呼ぶようになった経路だったため個別に追ったが、2 回目は同経路が緑だった。**
    7. **★「読み取り専用モード」を既存画面へ後付けする案は、書き込み導線の散在数で判断できる。** `ComboDetailPage`（210 行）は書き込み導線が **7 か所の JSX** に散在し、mutation フックを **3 本**無条件に生成していた。**⇒ `readOnly` prop を足すと生きたコンボの画面の全編集経路が条件分岐の下に入る。** 純表示の子部品（`ComboDetailHeader` / `ComboDetailMetadata`）だけを再利用して**別ページにした**。**★同型の判断が要るときは「純表示の子がどれだけ切り出せているか」を先に数えること。**

### M23-09: 登録前の重複ダイアログ（告げる場所を保存の後から保存の前へ移す）（2026-08-23）

- **結果**: **`go test ./... -count=1` 53 パッケージ green（FAIL 0・テスト関数 1557 本 PASS）／ `pnpm test` 182 files・1829 tests green（着手前 178 / 1773）／ `make e2e` 175 passed・flaky 0・FAIL 0（着手前 171 ⇒ +4 本。★セットプレイ側 E2E を足した後の最終実測。途中の回に出た flaky 2 件は `m18-03b` / `m18-03c` で本サブと無関係＝`M23-06` 横断課題 6 の既知事象）／ `gofmt` / `go vet` / `tsc --noEmit` 緑。消費マイグレ 0 本 ／ 消費 CHANGE 0 件（`CHANGE-141` は設計卓が起票済み＝D-520）／ 新規依存 0 件。** **★`M23-05` が構造上達成できなかった目的（作り直す前に告げる）を初めて成立させた。** コンボの保存前チェックへ `deletedDuplicates` を足し（**母集団は `findDeletedDuplicateRefsByKey` を `VAL-C14` と共有する 1 本**）、セットプレイ側へ同型の経路 `POST /api/combos/{comboId}/setups/check-duplicate` を新設。保存ボタン押下で「ゴミ箱から復元する／新しく作る／戻って編集を続ける」を選ばせる。**判定は `M23-05` のものを呼ぶだけで書き直していない。** **破壊確認 2 件は実測で期待どおり赤（1 件は指示書の期待とのずれを完了報告 §7 に明記）。**
- **報告**: 完了報告 [`m23-09-completion-report.md`](m23-09-completion-report.md) ／ レビュー [`m23-09-review.md`](m23-09-review.md)（**重大 0 件・高 4 件・中 5 件・低 3 件。採否は 高 4/4 採用・中 5/5 採用・低 2/3 採用（残 1 は確認結果で対応不要）。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 1 回で完了**） ／ 設計伝達レポート [`20260824-m23-09-design-exceptions.md`](../handover/design-reports/20260824-m23-09-design-exceptions.md)（**契約違反の独自判断 1 件＝破壊確認 1 の期待とのずれ。設計卓へ裁定を求めている**）
- **★開発者による実機の手動確認 3 件はすべて OK**（2026-08-24。可読性 ／ 読み上げ順 ／ 文面の納得感）。**★いずれもコードでは判定できない点であり、`DES-005` へ文面を写す根拠になる**（完了報告 §15）。
- **★横断課題**:
    1. **★★E2E の判定キーは spec ごとに分けること。`afterEach` の後片付けでは足りない。** playwright は `fullyParallel: false` でも**ファイル単位では並行**に走り、DB を 1 本共有する。並行実行中は「まだ消していない時間」が必ず在るため、後片付けでは原理的に埋められない。**⇒ `m23-09` は「中パンチ + 強パンチ」の 2 手にした**（`m23-05` は「弱パンチ 1 手」）。**★ゴミ箱を作る spec が増えるほど当たりやすくなるため、後続サブは先に他 spec の判定キーを確認すること。**
    2. **★★「行が作られていないこと」を一覧の件数で判定しない。** `/api/combos` の一覧はページングされるため、1 件増えても総数が変わらないことがある。**⇒ 登録要求（`POST /api/combos`）の発生回数を見る形にした。** 同型の主張をする後続 spec も件数を避けること。
    3. **★★「押下と同時に state を更新して、同じハンドラでその state を読む関数を呼ぶ」形は必ず壊れる。** 保存後トーストの抑制フラグを `useState` で持つと、`setState(true)` の直後に呼ぶ `runCreate` が捉えるのは更新前の値になり抑制が効かない。**⇒ 引数で渡す形にした**（呼び出し位置と抑制の有無が 1 行で対応する）。**★型検査も lint も緑のまま通る型の欠陥である。**
    4. **★★リアルタイム検知の門（`isFormReadyForDuplicateCheck`）を保存時の条件に流用しないこと。** 同関数は状況 4 項がすべて埋まっていることを要求するが、**あれは未完成のフォームで API を打たないための門であり、判定の条件ではない。** 流用すると、**状況を空のまま保存したコンボでダイアログが出ないのに `VAL-C14` だけが保存後に出る**（NULL 同士は一致するため）——保存前と保存後で見えるものがずれる。**★実装当初これを流用しており、E2E を書く段で気づいた。単体テストでは検出できていなかった。**
    5. **★★フロントテストはサーバの SQL 変更を原理的に検出できない。** 破壊確認 1（保存前チェックの母集団から `deleted_at IS NOT NULL` を外す）で、指示書 §5.3-1 は「§5.1-3 と §5.2-2 が赤くなる」を期待していたが、**§5.2-2 は応答を stub するため赤くならない。この継ぎ目を持つのは E2E だけである。** **⇒ 「母集団のずれ」を守らせたい指示書は、フロント側に受け皿を求めないこと。**
    6. **★保存経路へ非同期の一段を挟むと、押下直後に同期でアサートしている既存テストが落ちる。** `ComboEditor.test.tsx` の 5 本が該当した（`waitFor` で待つ形へ改めた。**主張は 1 つも変えていない**）。**★当該ファイル単体でも出る**——新規テストだけを回して緑を確認した段階では見えない。**⇒ 既存ファイルも必ず回すこと。**
    7. **★登録側の衝突が出る場所が変わったため `m23-05` の E2E を更新した（欠陥ではない）。** トースト → 保存前ダイアログ。**「新しく作る」を選んだ後は保存後トーストを出さないのが意図であり**（`M23-09` §4.5・チェックリスト N-5）、**これを「警告が消えた」と読んで直さないこと。** `M23-05` の文面の回帰ガード（`saveWarnings.unit.test.ts`）の `expect` には触れていない（コメントのみ失効を是正）。
    8. **★`POST /api/combos/check-duplicate` は `DES-002` §4.2 に載っていない**（走査ヒット **0 件**・設計卓の実査値を再現）。`M23-01` と同じ「実装が在るのに経路表に無い」形である。応答の逐語形は完了報告 §5 に置いた。**`CHANGE-141` の反映がこれ待ちである。** あわせて **`DES-005` §5.15 の「既知の限界」ブロック（保存後にしか気づけない）は本サブで解消したため改訂対象である。**
    9. **★`followup-backlog.md` の `save-time-duplicate-choice-missing` は本サブで解消した。** 状態は「★起票済・投入待ち」のままである。**★製造が直接書けるのは §J だけなので（D-382）編集していない。⇒ 設計卓が畳むこと。**
    10. **★保存前チェックの拡張がリアルタイム重複検知（300ms debounce・入力のたび）と CSV 取込（1 行ごと）にも波及した。** 指示書 §4.1-1 / §4.1-4 が求めた形であり実装は変えていないが、**両経路とも削除済み側を読み捨てるため追加コストは無駄である。** 将来「要求ボディで要否を切る／専用経路に分ける」を判断するときの入力として記録する。
    11. **★★サーバと単体が緑でも、画面 → API → DB を貫く経路が 1 度も通っていないことがある。** 本サブはセットプレイ側がサーバ 13 本・単体 18 本とも緑でありながら、**E2E は 0 本だった**（`grep -rn "setups/check-duplicate" web/e2e/` が 0 件）。指示書 §5.4 の E2E 2 本はどちらもコンボ側の文言であり契約違反ではないが、**単体テストは stub の上で緑になるため「経路が繋がっていないこと」を構造的に検出できない。** **⇒ 面が 2 つあるサブは、面ごとに E2E の有無を数えること。** レビュー完了後に気づいて 1 本足した（完了報告 §14）。
    12. **★spec 単体を回すときは `PW_EXECUTABLE_PATH=/opt/pw-browsers/chromium` を付けること。** `make e2e` だけが同変数を設定するため、`pnpm exec playwright test <file>` を素で叩くと**全件がブラウザ起動失敗で赤くなる**。**★破壊確認でこれを踏むと「赤くなった」を破壊の証拠と誤読する**（実際に 1 度誤読した）。**赤くなった理由を読むこと。**
    13. **★生きた重複と削除済み重複が同居するとき、ダイアログの「新しく作る」は `VAL-C02` で必ず落ちる。** §4.1-4（生きた重複には手を広げない）の範囲内で本サブでは直していない。応答の `duplicates` は取得済みで読み捨てているため、**将来「新しく作るを出さない／注記を添える」を判断する材料は手元に在る。** 次サブの検討材料。

### M23-10: `P-04` の根治（FK をプール全体で有効にする ＋ 回帰ゲート）（2026-08-24）

- **結果**: **`go test ./... -count=1` 53 パッケージ green（FAIL 0・サブテスト込み PASS 1582 本／着手前 1557 ＝ +25 はすべて本サブの新規テスト）／ `pnpm test` 182 files・1829 tests green（★着手前と同一＝`web/src` 0 バイトの裏づけ）／ `make e2e` 175 passed・flaky 0・FAIL 0（★着手前と同一）／ `tsc --noEmit` `gofmt` `go vet` 緑。消費マイグレ 0 本 ／ 消費 CHANGE 0 件（`CHANGE-142` は設計卓が反映）／ 新規依存 0 件。** `db.Open` の PRAGMA をプール確立後の `Exec` から接続文字列（`file:` URI ＋ `_pragma`）へ移し、**プール中の全接続で 4 種の PRAGMA が有効であることを「16 接続を同時に掴んで」主張する回帰ゲートを置いた。** 破壊確認 3 件はすべて期待どおり（**★とくに 2 番＝「1 本ずつ取って返す形なら壊れた実装でも緑」を実証**）。
- **報告**: 完了報告 [`m23-10-completion-report.md`](m23-10-completion-report.md) ／ レビュー [`m23-10-review.md`](m23-10-review.md)（**重大 0 件・高 2 件・中 3 件・低 3 件。採否は 高 2/2 採用・中 3/3 採用・低 2/3 採用（残 1 は射程外でレビュー自身が「記録のみ」と明記）。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 1 回で完了**）
- **★`followup-backlog.md` §J へ 1 件登録**: `db-open-file-uri-unverified-on-windows`（**`file:` URI 形式が Windows 実機で未検証。Windows 利用者の DB オープン経路そのものであり、外すと起動不能になる**。必須 5 フィールド付き。**★§J 以外の節は編集していない＝D-382**）
- **★開発者による実機の手動確認 3 件はすべて OK**（2026-08-24。**Windows 実機での起動** ／ **実 dev DB でアプリを一巡** ／ **タグ削除**）。**★いずれもコードでは判定できない点である**——**CI に Windows ランナーが無く、テストも E2E も使い捨て DB で走る。** **⇒ `followup-backlog` §J の `db-open-file-uri-unverified-on-windows` は「完了」。手順と結果欄は完了報告 §14。** **★機械検査に置き換わる見込みは無いため、接続の開き方や削除経路を変える改修が来たら同じ 3 件をもう一度回すこと。**
- **★横断課題**:
    1. **★★`P-04` は FK だけの問題ではなかった。** 同時 16 接続の実測で、`foreign_keys` と同じ 15 本で **`busy_timeout`（0＝既定。WAL 下の書き込み競合で `SQLITE_BUSY` を即返す）と `synchronous`（2＝FULL）も効いていなかった**。`journal_mode` だけは DB 単位で永続化されるため全接続 `wal` だった。**⇒ 回帰ゲートは 4 種すべてを検査する形にした。FK だけを守ると、同じ形で戻された残り 3 つを取り逃がす。** ボード `P-04` 本文が FK だけを挙げているなら範囲を広げて記録するのが正確である。
    2. **★★「プール全体で PRAGMA が効く」ことを主張するテストは、接続を 1 本ずつ取って返す形で書くと壊れた実装でも必ず緑になる。** プールが返却済みの接続を再利用するため、16 回読んでも同じ 1 本（＝唯一 PRAGMA が届いていた接続）を見ている。実測で **FK=OFF 本数 0 / 16** と報告された。**⇒ 同種の「プールの性質」を守るテストを今後書くときは、必ず全接続を先に掴み切ってから読むこと。**
    3. **★`?` を含む DB パスは、本サブ以前から壊れていた。** ドライバ（`modernc.org/sqlite`）は DSN を最初の `?` でパスとクエリに割り、`file:` 接頭辞が無いとパス側を切り詰める。**`config.ValidateDataPath` は `?` `#` `%` を 1 文字も禁止していない**ため、設定次第で別名の DB ファイルが黙って作られる状態だった。本サブは接続側（`file:` URI ＋ パーセントエンコード）で直したが、**設定検証をどうするかは別の論点として残る。**
    4. **★`modernc.org/sqlite` の `RegisterConnectionHook` は使えない。** パッケージ全体のシングルトン `Driver` に登録されるため、`migration.Run` の `sql.Open` にも掛かる。**マイグレーションを FK=OFF のまま走らせる前提（表を作り直すマイグレがある）を壊すので、接続ごとの初期化を足したくなっても採らないこと。**
    5. **★★`combo_tags` の orphan 1 件が生む実害は解消していない。** 本サブは供給（`tags` 削除経由）を止めたが、既に溜まった分は消さない。**「タグが `使用 0 件` と表示されているのに画面からは削除できない」状態は残る**（`CountUsage` が orphan を数え、画面の表示値は別経路で 0 を出すため `force` が永久に立たない）。**★解消には既存 orphan 19 件の掃除が要り、それは開発者の手番である**（掃除 SQL は `m23-08-completion-report.md` §4.1）。followup `tag-count-usage-inflated-by-orphan-combo-tags` は畳んでいない。
    6. **★適用済みマイグレーション（`migrations/000078` ＋ `migrations/000049`＝★レビュー高-2 で 1 件 → 2 件へ訂正）の失効コメントを直さない判断をした（契約違反の独自判断 1 件）。** 指示書 §4.3 は失効記述の是正を求めているが、適用済みマイグレーションは歴史的記録であり本文を後から書き換えない運用の線を優先した。**同じ論点は実装側（`combo/repository.go` `HardDelete`）で是正済みのため、現役のコードを読む経路では失効記述に当たらない。** 覆る場合の手戻りは 1 行。**設計卓の裁定を求める。**
    7. **★実 DB を持たない実行環境では、「実 DB の状態に依存する実査」は代替で再現するしかない。** 本サブ §3.3-1（実 DB の orphan を FK=ON で触ると何が起きるか）は、クラウド実行環境に実 DB が無いため（`find / -name "*.db" -path "*combomgr*"` が 0 件）、**素の接続で同じ形の orphan を仕込んでから FK=ON で触るテストとして再現した。** 言えるのは「この形の orphan は落ちない」までであり、実 DB の 19 件そのものを触った証拠ではない。**★同型の実査を課す指示書は、実行環境に実 DB が在るかを先に確かめること。**
    8. **★Windows の `file:` URI 形式は実機確認が残っている。** テストは DSN 文字列の形（`C:%5CUsers%5C...`）を固定するに留まる。SQLite の URI 解釈上は動作すると判断し、**レビューも独立に SQLite の URI 解析を追って「失敗する見込みは低い」と一致したが、「低い」は「確かめた」ではない。** **⇒ `followup-backlog` §J `db-open-file-uri-unverified-on-windows` として登録した。開発者の手番。**
    9. **★★「同型の記述を 1 件ずつ判定する」工程は、片方だけ直った状態がいちばん紛れやすい。** 本サブは走査 B（`P-04` の番号を引かない同型記述 70 件）を当てていながら、**`SetMaxOpenConns(1)` の根拠コメント 5 か所を判定の段で落とした**（レビュー高-1）。**同型 4 件（`service/preset` / `repository/preset`）は是正済みで、残り 5 件が旧のまま**という状態になっていた。**★とくに `hard_delete_children_test.go` は冒頭を是正済みのファイルであり、下部だけが旧のまま残っていた** —— 冒頭を読んで納得した後任が下部を複製する形（`D-250` と同型）。**⇒ 走査が当たっていることと、全数を判定しきったことは別である。判定漏れは「同じファイルの中」で起きる。**
    10. **★★2026-08-24 後日談＝開発者が実 DB の orphan 19 件を掃除した（開発者報告）。** **⇒ `tag-count-usage-inflated-by-orphan-combo-tags` と `combos-orphan-child-rows-count-unmeasured` の 2 件を §J で `完了` にした**（**★状態欄のみ更新・本文は不変**）。**★ただし「FK を根治したら残骸も消えた」ではない**——**供給を止めたのが本サブ、溜まった分を消したのが開発者の別手番であり、2 つは別の作業である。** 混ぜて読むと、次に同じ状況が起きたとき「根治すれば残骸も消える」という誤った期待を持つ。**★製造は実 DB を持たず、掃除の結果は未検証である**（完了報告 §6 後日談）。
    11. **★件数の申告は、走査の結果ではなく判定の結果から数えること。** 本サブは完了報告 §7 で「失効しているのはこの 1 件だけである」と書いたが、**`migrations/000049:37` を落として 2 件だった**（レビュー高-2）。`000078` と `000049` は**同じ主張を別の言い回しでしている**ため、片方の文字列で走査しても他方は出ない。**⇒ 「N 件だけである」と書くときは、走査コマンドを 2 通り以上当ててから数えること。** 誤った件数のまま渡すと、設計卓が `CHANGE` で拾い損ねる。

### M24-09b: テスト資産と残リファクタ（2026-08-25）

- **結果**: **`go test ./... -count=1` 55 パッケージ ok / FAIL 0（PASS 1610 本・着手前 53 パッケージ／`pnpm test` 182 files・1829 tests は着手前と同一／`make e2e` 175 passed も着手前と同一）。消費マイグレ 0 本・スキーマ変更 0・消費 CHANGE 0 件・新規依存 0 件。** `CalcRecipeHash` 相当の 3 実装を `internal/recipehash` の 1 本へ統合（**統合前の 3 本の出力を 9 入力クラスで実測して全一致を確認し、その値を golden として固定**。公開入口を残したため本番の呼び元 19 か所は 1 行も変更なし）。config の TOML 全再エンコード＋アトミック書込の重複を `internal/config.Save` へ統合。`CO-025` / `CO-007` は**調査のみ**（実装しないのが正しい結末）。
- **報告**: 完了報告 [`M24-09b-completion-report.md`](M24-09b-completion-report.md) ／ レビュー [`m24-09b-review.md`](m24-09b-review.md)（**重大 0 件・高 3 件・中 4 件・低 5 件。採否は 高 3/3 採用・中 4/4 採用・低 3/5 採用（不採用 2 件はレビュー自身が「記録のみ・対応不要」と明記したもの）。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 1 回で完了**）
- **★横断課題**:
    1. **★★`CO-025` は「3 spec の問題」ではなかった。** `make e2e` 3 回 ＋ `--workers=1` 1 回の実測で、**`CO-025` の 3 spec（`moves-edit` / `combo-custom-states` / `m12-06-draft-promotion`）は 1 度も落ちていない。** 落ちたのは `m23-09-pre-save-duplicate-dialog.spec.ts` の 2 本で、**`--workers=1` では緑**（教訓 `E-216` の基準＝結果が変わるなら timing ではなく競合）。**E2E は 1 スイートにつき使い捨て DB を 1 個だけ作り全 worker で共有する**ため、spec ファイル間でデータが干渉しうる。**⇒ 個別 spec ではなくスイート全体の構造の問題であり、`m23-close-report` §7-1 の見立てを支持する。** **★followup の同型 7 件（`CO-021` / `CO-022` / `CO-025` ／ `e2e-flaky-isolation` / `e2e-sqlite-write-contention` / `e2e-flaky-combo-post-500` / `e2e-flaky-m18-03c-drainage`）を束ねる先が要るが、「fe-e2e 安定化サブ」は `M24-overview` v1.1.0 の 11 本に存在しない。サブの新設は開発者の承認事項。**
    2. **★★マイグレーション接続は FK=OFF であり、これは意図である**（`architecture-patterns` §11・`D-494`）。**⇒ `migrations/000012` の down は `ON DELETE CASCADE` を発火させず orphan を残す**（実測＝`combo_steps` 96 行・`combo_tags` 1 行）。**down.sql 自身のコメント「`combo_steps` は ON DELETE CASCADE で連動削除」は成立していない。** **★あわせて指示書が求めていない発見**——**down の条件は `character_id` だけなので、up が入れた 36 行以外（利用者が後から作った aki / jamie / guile のコンボ）も消す**（実測で確認）。**本文は 1 バイトも編集していない**（`D-535`）。rollback 方針は設計卓の手番。
    3. **★指示書 §2.1-4 の記述と実体が食い違った。** `CO-012` の面として `internal/api/config/` が挙がっていたが、**同ディレクトリに TOML 書込は 1 行も無い**（`handler.go` 117 行は DTO 変換と HTTP 応答のみ）。実体は `internal/config/` と `internal/service/config/` の間だった。**⇒ 層をまたぐ話ではなかった。**
    4. **★★`scripts/check-progress-log-index.sh` は部分文字列一致で偽の緑を返す。** 照合が `grep -qiF -- "$id" "$logfile"` であり、**他エントリからの前方参照でヒットするだけで緑になる。本サブで実際に踏んだ**（索引行が未追記の状態で `exit 0`。レビューが検出）。**⇒ スクリプト本体の改修は改善レーンの手番であり本サブでは触っていない。設計伝達レポート §4 へ回した。**
    5. **★`internal/config.replaceAtomically` の `f.Sync()` を守るテストが無い。** 現テストが守るのは「一時ファイル経由であること」まで（破壊確認 2 で実証済み）。**`f.Sync()` の 1 行を削っても緑のまま**であり、「書込*中*に落ちても壊れない」の側は**コードの構造としてのみ担保されている**。テストで守るには `os.File` を挟むインタフェースが要り、それは「使われるか分からない抽象」になるため採らなかった。
    6. **★`CO-006` は 149 か所中 16 か所しか寄せていない**（低優先・指示書 §4.3 が後回しを許容）。**寄せ先の道具（`dbtest.Insert`。既定値を 1 つも埋めない設計）は用意したので、後続は 1 か所ずつ足せる。** 残り 133 か所を寄せなかった理由は列集合が 1 か所ずつ違い、既定値を試すために意図的に列を省いているものがあるため。
    7. **★否定形確認の母集合は「指定どおり」に当ててから絞ること**（レビュー高-3）。初版は手で選んだ集合へ当てており、**しかもその中の指示書 1 本は既に残骸と判っていたものだった＝答えを知ってから母集合を選ぶ形**になっていた。**指定母集合へ当て直し、除外基準を先に宣言してから除外したところ結論は変わらなかったが、「変わらない」を実測で言えることが成果物である。** **★キーワードを 2 通り当てても母集合が狭ければ件数は動かない**（`E-236` の射程の補足）。
### M24-01: 一覧・ナビゲーション・既定キャラの配線（2026-08-25）

- **結果**: **`go test ./...` 53 パッケージ ok（★分岐 A のため `internal/` `migrations/` の差分 0 バイト）／ `pnpm exec vitest run` 184 files・1871 tests 全 pass（着手前 182/1829）／ `make e2e` 178 passed・0 failed・0 flaky（着手前 175 passed・0 flaky）／ `tsc --noEmit` エラー 0。消費マイグレ 0 本 ／ 消費 CHANGE 番号 0 件（`CHANGE-130` 起票済みの射程内）／ 新規依存 0 件。** **★扱った 8 件のうち実装 5・実装せず 3**——`SM-002`（M12-01 C-07 で既に解消）・`SM-004`（M12-01 C-17 で既に解消）・`SM-044`（`DES-005` §5.4 の戻り時保持で既に充足）は**実装せず、成立をテストで固定した**。`SM-083` はスコープ外（`D-541`）で 1 バイトも実装していない。**既定キャラの解決順を純粋関数 1 本へ畳み、`INITIAL_CHARACTER_ID` の実使用点を 9 か所 → 0 か所**（解決関数内の段 4 を除く）。**段 3a（`users.main_character_id`）は `D-545` により未実装で、段の列挙 1 か所へ 1 行足せば差し込める形。**
- **★開発者による手動確認は実施済み**（2026-08-25。結果＝想定どおり）。**★ただしこの確認が解決順の穴を 1 件掘り出した**（既定キャラを書き換えても段 2 が勝つ）——**追補②で是正し再確認済み**。手順と結果欄は完了報告 §14。**★ダルシムは `moves` 未登録のため、確認にはイングリッドを用いた**（開発者報告）
- **報告**: 完了報告 [`M24-01-completion-report.md`](M24-01-completion-report.md) ／ レビュー [`m24-01-review.md`](m24-01-review.md)（**重大 0 件・高 3 件・中 6 件・低 7 件。採否は 高 3/3 採用・中 6/6 採用・低 6/7 採用（残 1 は `M24-07` へ行き先確定）。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 0 回で完了**）／ 画面変更のモック [`M24-01-mock/m24-01-screens.html`](M24-01-mock/m24-01-screens.html)
- **★横断課題**:
    1. **★★`SM-119` は指示書の指定した画面が違っていた。** 指示書 §4.1-4 は「新規登録画面側に明示的な入力を置く」と指定していたが、**元の要求は一覧画面についてのものだった**（2026-08-25 開発者ご指摘。逐語＝「一覧画面のフィルタのプルダウンが新規登録対象キャラ選択も兼ねているのが不自然」）。**⇒ 開発者提案により、キャラ選択をフィルタ欄から一覧ヘッダ帯（「新規登録」の隣）へ移し、「対象キャラ」というラベルと「一覧の絞り込みと、新規登録の対象を兼ねます」の補足を添える形へ差し替えた。あわせてキャラ名の大見出しを撤去した（プルダウンが同じ名前を出しており重複していたため）。** **★`CHANGE-130:78` はこの差し替えで失効している。設計卓の手番。**
    2. **★ledger の「参照点 4 面」は実測と違った（実測 6 ファイル / 9 か所）。** `ComboListPage.tsx` と `ComparePage.tsx` が漏れていた。**ledger の数は 2026-08-20 時点の値であり identity ではない**という指示書の注意書きが、そのまま効いた。**同型の指示書は「N か所は着手時に数え直す」を必ず残すこと。**
    3. **★★E2E の blast radius は「実装の参照数」では測れない。** §3.3-9 で数えた「E2E 1 ファイル」は**実装を参照する数**であり、`SM-084`（保存後の遷移先）が動かした**挙動の依存**は **22 か所 / 10 spec** だった（保存後 URL 12・削除後 URL 10）。**⇒ 遷移先・URL・画面遷移を変えるサブでは、実装の参照数とは別に「その挙動を主張している spec」を数える項目を立てること。**
    4. **★同じ 3 行を 10 ファイルへ複製しない。** 作成された combo id を `POST /api/combos` の応答から取る補助を `web/e2e/support/new-combo.ts` へ 1 本置いた（**playwright はファイル単位で並行に走り DB を 1 本共有する＝`E-232`**）。複製すると、並行実行を避ける理由がコメントごと 10 か所へ散り、次に 1 か所だけ直されても気づけない。**`web/e2e/` に spec 以外のファイルを置いたのは本サブが最初である。**
    5. **★指示書の破壊確認が「実行不能」になることがある。** §5.3-2「マイコンボ側で一覧側の項目集合に差し替える」は、**両画面が既に 1 本の部品と 1 本の定数へ統合されていたため真の no-op** だった。**趣旨（集合がずれたら赤くなる）を保つ等価な破壊へ差し替えた。** 設計卓が破壊確認を書くときは、**壊す対象が「まだ 2 つある」ことを実査項目に含めること。**
    6. **★「N 件だけである」は判定の結果から数えること**（`E-220` / `E-236` の再演）。完了報告 §4.9 で「是正 5 件」と断定したが、**実数は 8 件**（本番コードのコメント 3 行を仕分け表から落としていた。レビュー高-3）。**是正そのものは全件行われており、壊れていたのは記録のほうである。** M23-10 の横断課題 11 とまったく同じ形で再発した。
    7. **★遅延初期化子で「後から届く値」を読むと、検査が永久に効かない画面ができる。** 段 3b の実在検査はキャラ一覧（`useCharacters`）に依存するが、**`App.tsx` がゲートしているのは `useConfig` だけ**である。一覧・マイコンボは毎描画で解決し直すため自己修復するが、`ComboEditor` は `useState` の遅延初期化子で 1 回だけ読むため修復しない（レビュー中-2）。**採り直しの `useEffect` を置いて是正した。★`isFormDirty` は `characterId` を除いて判定するため、dirty だけでは「利用者が触れたか」を守れない**——別に ref を持たせる必要があった。
    8. **★一覧応答のセットプレイ取得が失敗すると、新しい「セットプレイ数」列が全行 `0` になる**（`internal/api/combo/handler.go:311-314` が warn ログだけで握る）。**「本当に 0 件」と区別できない。** フロント単独では直せず、区別には `DES-002` §4.2 の契約変更が要る。**本サブでは触っていない。設計卓へ回す材料。**
    9. **★`make e2e` で 1 度だけ flaky を観測した**（`m14-03e-third-wave-seed.spec.ts`）。**フレークで閉じず、隔離実行（1 passed）と直列実行（`--workers=1` で 178 passed・flaky 0）の 2 手を回した**（`E-216`）。**本サブの差分と接点が無く、以後 3 回の実行でも再現していない。** M23 期から続く「毎回 1 件・毎回別のテスト」の型（`m23-close-report` §7-1）。**手当てはしていない。**
    10. **★`followup-backlog.md` `F12-1 / E-2`（デフォルト表示キャラ配線漏れ）は本サブで解消した。** **★製造が直接書けるのは §J だけ**（`D-382`）のため状態は更新していない。**設計伝達レポート §4 へ候補として回した。** あわせて **`web/CLAUDE.md` §1 台帳 #6 の用途欄**（`combo-list-filters-v1` の読み手が 3 面増えた）も同じ扱い。
    11. **★★解決順を作るときは、「その段の値を書き換える経路」が上位の段を無効化するかまで決めること。順序だけでは穴が残る**（**2026-08-25 追補②。開発者の実機確認で発見**）。段 2（セッション）＞ 段 3b（config の既定）という順序は指定どおりだったが、**既定キャラを書く 2 経路（ウィザード・設定画面）が段 2 を触っていなかった**ため、**「設定やウィザードで既定を変えても一覧が変わらない」**状態だった。**★`config.toml` を消したときだけの話ではなく、設定画面から変えたときも起きる＝実運用で普通に通る導線である。** **⇒ 「利用者が既定を明示的に宣言したイベントで、それ以前のセッションの記憶を捨てる」を 1 条足した**（キャラのみ。他の軸は残す。順序は変えない——段 3b を先にすると `SM-044` が壊れる）。**★呼び出し口は `useUpdateConfig` の `onSuccess` 1 か所に集約した**——画面側に置くと**次に既定キャラを書く画面が現れたとき呼び忘れても何も言わない**ためである。
    12. **★`docs/progress/M24-01-mock/` の寿命を宣言した**（`CLAUDE.md` §10.Y）。**「`CHANGE-130` が `DES-005` へ反映され、設計卓が形を確認し終えた時点まで」。★「消す」は開発者の手番**（`D-196`）のため、**`M24-CLOSE` の観点として挙げる。**

### M24-09c: E2E スイートの安定化（2026-08-26）

- **結果**（**★2026-08-26 時点。下の「追補（2026-08-27）」が 4 点を更新している**）: **`workers: 1` の 1 行で spec ファイル間の干渉を止めた。** `make e2e` 5 回連続で **180 passed / 0 failed / 0 flaky**。~~消費 CHANGE 0 本~~ ／ 消費マイグレ 0 本 ／ 新規依存 0 本。~~既存 spec の書き換えは 0 本~~。~~実行時間は既定（2 worker）の約 1.54 倍（248s → 386s）~~。
- **報告**: 完了報告 [`M24-09c-completion-report.md`](M24-09c-completion-report.md) ／ レビュー [`m24-09c-review.md`](m24-09c-review.md)（**重大 0 件・高 2 件・中 5 件・低 4 件。採否は 高 2/2 採用・中 5/5 採用・低 3/4 採用 ＋ 1 件を一部採用。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 0 回で完了**）
- **★横断課題**:
    1. **★★本番コードのバグを 1 件見つけた。直していない**（完了報告 §9）。**VAL-C02 の重複判定と INSERT が不可分でなく、同一識別キーの本登録コンボが 2 件同時に存在した。** `internal/service/combo/service.go:253-279` で検証は `BeginTx` の**前**に走り、6 項識別キーへの UNIQUE 制約も無い（レビューが独立に裏を取った）。**決定論的な再現手順つき**（`workers` を外して probe を `--workers=2` で回すと 10 回に 1 回）。**単独利用では踏まないが、`M22` の LAN・多人数モードでは 2 クライアントから到達しうる。** `POST /api/combos` は `DES-002` §4.2 の経路表の API であり §2.3 条件 2 が不成立 ⇒ **CHANGE の要否は設計卓の手番。**
    2. **★★同じ症状の未着手記録は 8 件ではなく 9 件ある。** `e2e-shared-global-resource-parallel`（`followup-backlog.md:348`・**未着手**・**5 サブ連続で観測**・**docs 配下 26 ファイルから参照＝9 件中で最多**）が §AH の束ねに入っていない。**開発者の裁定により本サブの射程に含めた。★同行は恒久策候補として `workers: 1` を自ら名指ししていた。** **⇒ 畳むときは 9 件すべてと束ね行を同時に。**
    3. **★指示書 §1.1 の分類が実測と食い違っていた。** 同表は `M24-09b` を `flaky` としているが、`M24-09b-completion-report.md:101` の逐語は「**両方とも retry #1 でも赤**」＝ §4.1.1 の定義では **`fail`** である。**⇒ 「開発者は `fail`、製造は `flaky` を見ていた」という `D-557` の見立ては成り立たない。クラウド実行環境でも `fail` は出ている。**
    4. **★束ね行 §AH `:800` に内部矛盾がある。** 割付列は `★開発者の承認待ち`（`P-41`）のままだが、内容列冒頭は `【2026-08-25 決着・D-554】…承認した`。`parallel-board.md:712` では `P-41` は解消済み。**また 9 件中 `e2e-flaky-one-per-run-persists` だけが followup に独立行を持たない。**
    5. **★★`CLAUDE.md:158` が実態と食い違っている**（完了報告 §13 条件 6）。「使い捨て DB + 専用ポート…で実行され、**dev DB・dev サーバに影響しない**」とあるが、**E2E スイート自身が `PUT /api/config` を踏み、リポジトリ直下の `config.toml`（dev と同じ実ファイル）を再シリアライズしてコメントを落とす**（`Makefile:97-101` が自認）。**★本サブの変更が原因ではなく既存の齟齬。★`CLAUDE.md` は開発者のファイルなので編集していない。** **★2026-08-27 追補で状況が変わった**——**汚染そのものは段 1 で両方向とも消えたが、`CLAUDE.md:158` は依然として古い**（さらに配信方式が `vite preview` になったため書き換える内容も変わった）。**逐語の提案は完了報告 §22 にある。**
    6. **★★自分の計測器が壊れていた。実測 1・2 のポート証跡は無効である**（完了報告 §2.7）。ポート確認を `ss` 前提で書いたが**本環境に `ss` は無く、grep が常に空振りして「OK: 空き」と誤答していた**。**「走査の前に対象が実在することを確かめる」を怠った形である**（`add_e2e_spec.md` の同趣旨の注記＝**描画されていなければ走査は常に真を返す**）。**⇒ 是正版は listener を立てて検知できることを対照実験で確認した**（`D-375`）。**★次の担当へ: 環境に `ss` / `lsof` があるとは限らない。ポート確認は「使用中を検知できること」を先に確かめてから使うこと。**
    7. **★製造側の見立て 3 件が実測で否定された**（完了報告 §10.1）。`"e2e-c-setup"` の衝突（**VAL-S04 はコンボ単位**＝`internal/service/setup/validate.go:133`）／ `memo:"m20-05"` の衝突（**ラベルであり検索キーではない**）／ `m20-04`↔`m20-05` の `defaults.presetId` 衝突（**2 本だけを `--workers=2` で 5 回走らせたが 5 回とも緑**）。**⇒ 裏取りせずに書いていれば虚偽の主張を 3 件出していた。** **★しかもうち 1 件は取り込み前まで `playwright.config.ts` のコメントに残っていた**（レビュー高-1 が検出）。**撤回は本文だけでなく、コードコメント側も同じ手番で直すこと。**
    8. **★★flake の対策は「緑の回数」では判定できない。** 対策前も既定 worker で **3/3 緑**であり、5 回連続緑は**必要条件にすぎない**。**⇒ 根拠は機序と破壊確認に置いた。** 決定論 spec（`web/e2e/aa-interference-probe-{a,b}.spec.ts`）が **並列 10/10 赤・直列 10/10 緑**で、確率を決定論へ翻訳している。
    9. **★回帰の検出器には `retries: 0` を宣言すること**（レビュー高-2）。スイート既定 `retries: 1` のままだと、**`workers` を戻す変更が入っても「1 回目は赤・retry で緑」＝ flaky 扱いで終了コード 0** になり、**検出器が黙って効かなくなる。** `test.describe.configure({ retries: 0 })` で構造的に保証し、既定経路で 3 回実測して確かめた（3 回とも `1 failed`）。
    10. **★`retries: 1` は無注釈で置かれており、それを事後正当化する記述が 25 ファイルに生えていた**（完了報告 §7.1）。**うち 2 件は受入条件・レビュー合格基準という「制度化された場所」に入っている**（`M17-03-stage2-ui.md:182` ／ `M17-03-review-checklist.md:81`）。**⇒ 次の担当が「落ちても retry で通るから正常」と読む経路がそこに残る。★完了済み MS の指示書は当時の記録として書き換えていない**（`D-535`）。**本サブでは `workers: 1` の側に理由を書いた。**

#### ★追補（2026-08-27・指示書 v1.3.0 / v1.4.0 ・ `CHANGE-135` ・ 裁定 `D-569`）

- **結果**: **段 1（`COMBOMGR_CONFIG_PATH` の新設）／ 段 2（14 spec の既定キャラ依存の除去）／ 段 3（配信を `vite preview` へ）** を同じブランチで実施。`make e2e` **3 回とも 180 passed（一発緑 3/3）**。**消費 CHANGE ＝ `CHANGE-135`（設計卓が起票。★製造は参照のみで本ブランチにコミットしていない）** ／ 消費マイグレ 0 本 ／ 新規依存 0 本。
- **★開発者の実機確認（2026-08-27）**: **画面から既定キャラを「ガイル」・既定プリセットを「2」にしたまま `make e2e` ⇒ 180 passed / flaky 0 / failed 0 / 3 分以内。「許容可能」と判定された。** **★製造の環境では構造的に取れなかった証拠である**（クリーンな clone には `config.toml` が無く `config.toml.example` に `[defaults]` も無いため、事実 A を踏めない）。**★1 回目は赤だったが原因は pull 漏れであり、実装ではなかった。⇒ 実機確認の依頼文の 1 行目に `git log --oneline -3` を置くこと。**
- **報告**: 完了報告 [`M24-09c-completion-report.md`](M24-09c-completion-report.md) **§16〜§27** ／ レビュー [`m24-09c-review.md`](m24-09c-review.md)（追補分＝**重大 0 / 高 3 / 中 3 / 低 3。9 件すべて採用。「高」の不採用 0 件＝エスカレーション発火なし。往復 0 回**）
- **★2026-08-26 の記録のうち、追補が偽にした 4 点**:
    1. **「消費 CHANGE 0 本」→ `CHANGE-135` が起票された。** **製造の CHANGE 要否判定が誤っていた**——走査したのが env 変数名で、正しい対象は **`SUPP-001` §5.8 の「配置場所: アプリ実行ディレクトリ直下」**だった。**「既存 3 つの env が文書化されていないのだから 4 つ目も要らない」という理由付けは、過去の欠落を根拠にしている**（設計卓 `CHANGE-135` §3-2）。
    2. **「既存 spec の書き換えは 0 本」→ 段 2 で 14 本を書き換えた。** 判定基準 1 は `workers: 1` を選ぶ段では満たしていたが、**事実 A の根治には spec 側の暗黙依存を消す必要があった。**
    3. **「248s → 386s（約 1.54 倍）」→ 母数として使えない。** **2 worker → 1 worker の比であり、開発者は 12 worker で回す。** さらに**同じ環境が別時点で 307〜309 秒と 402 秒を出しており**、**別時点の値どうしを引き算してはいけない**（完了報告 §18.2）。**⇒ 根拠に使えるのは同一セッションの背中合わせだけ: `pnpm dev` 402 秒 → `vite preview` 223〜253 秒。**
    4. **横断課題 5（`CLAUDE.md:158`）→ 汚染は段 1 で両方向とも消えた。** ただし **`CLAUDE.md:158` 自体は古いまま**であり、**配信方式が変わったので書き換える内容も変わった**（完了報告 §22。**開発者の手番**）。
- **★横断課題（追補分）**:
    1. **★★「製造の環境では踏めない」が構造的に 2 度起きた。** ① **事実 A** ＝ クリーンな clone には `config.toml` が無いので、dev 設定による汚染を踏めない。② **`launchBrowser`** ＝ クラウドでは `xdg-open` が失敗し warn ログだけになる。**⇒ どちらも「3 回緑だった」ことが「問題が無い」ことの証拠になっていなかった。★緑は環境の証明にしかならない。**
    2. **★★破壊確認は「壊す対象が実在するか」だけでなく「壊すと観測が動くか」まで示すこと。** UI 文字列の**末尾に 1 文字足した**破壊確認が **180 passed** で返った。原因は **`getByRole` の `name` が既定で部分一致**であること。**⇒ 置換でやり直して初めて対照になった**（`M-78` ／ playbook §4.32 の一般形を UI 文字列へも広げる）。
    3. **★比較の基準は「比べたい変化の直前」に取ること。** 破壊確認 1 の副作用判定を、**自分の `sed` より前のバックアップと比べてしまい**、実行後の差分を誰が書いたか分けられなくなった（**本サブ 2 度目**）。**⇒ 完了報告 §25.1 で測り直した**（`md5sum` を `sed` の後・実行の直前に取り、実行後 `md5sum -c` が OK）。
    4. **★★撤回した数字がコード注記に残った**（追補レビュー H-5。**本サブ 2 度目**）。**完了報告で「再現しなかった」と申告した数字が、同じコミットで入れた `web/vite.config.ts` / `web/playwright.config.ts` の注記に「実測・同一環境」の断定形で残っていた。** **⇒ 撤回は本文・コード注記・索引を同じ手番で直して初めて成立する。**
    5. **★`vite preview` は本番の静的配信経路（Go の embed）を通らない。** その経路は E2E で一切検査されないままである（`embed_web` を撤回した代償）。followup `e2e-does-not-exercise-production-static-serving`（裁定 §7 で起票済み）。**本サブでは直していない。**
    6. **★E2E のビルド（`pnpm build`）は `web/playwright.config.ts` にしか無い。** **`Makefile` へ移すと `cd web && pnpm e2e` を直接叩いた経路が古い `dist` を検査し、しかも緑で通る。** **破壊確認 3-(b) で再現済み**（完了報告 §19.3）。**移設を禁じる注記を両側へ置いたが、機械検査は無い。**
    7. **★`SUPP-001` §4.5 の齟齬は 2 件**（`reuseExistingServer: true` vs 実装は両方 `false` ／ `resolveBackendPort()` の名と役割が実装と違う）。**設計卓の手番**（§6-2 受理済み）。**`CHANGE-135` の射程は §4.5 へ広がる**（完了報告 §27）。
    8. **★`VAL-C02` の競合は本サブでは直していない**（別サブへ出た）。**CI にも 1 ファイルも触っていない。** **`cmd/` の差分は `configPath` の 1 か所のままで、`launchBrowser` は着手基点と逐語一致。**
### M24-02: フィルタ・タグ・キャラ選択（2026-08-26）

- **結果**: **`go test ./... -count=1` 55 パッケージ ok / FAIL 0 ／ `pnpm exec vitest run` 187 files・1952 tests 全 pass（着手前 184 / 1881）／ `tsc --noEmit` エラー 0 ／ `make e2e` 182 passed・0 failed・0 flaky（exit 0）。消費マイグレ **1 本**（`000079`）／ 消費 CHANGE 番号 0 件（`CHANGE-133` 起票済みの射程内）／ 新規依存 0 件 ／ スキーマ変更 0 列。** タグフィルタをドロップダウン＋検索＋件数バッジへ、フィルタ欄を折りたたみ可へ（新キー `combo-list-filters-collapsed-v1`）、キャラ選択を検索欄付きコンボボックスへ（**13 コントロール / 11 ファイル**）、タグ管理へ検索と 0 件 2 状態の区別。`CHANGE-130` の残ゲート（台帳 #6 の用途欄）を畳んだ。`000079` で `mai` の表示名を `不知火舞` → `舞`（**全 19 体の突合として実施**）。
- **報告**: 完了報告 [`M24-02-completion-report.md`](M24-02-completion-report.md) ／ レビュー [`m24-02-review.md`](m24-02-review.md)（**重大 0 件・高 6 件・中 7 件・低 4 件。採否は 高 6/6 採用・中 7/7 採用・低 4/4 採用。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 1 回で完了**）／ 画面変更のモック [`M24-02-mock/m24-02-screens.html`](M24-02-mock/m24-02-screens.html)
- **★横断課題**:
    1. **★★指示書 §4.3.1 の分岐表に反して並び順を実装した。根拠は開発者裁定である**（2026-08-26・逐語＝「例外1件を許容して実装」「漢字キャラは一番下に並べていいです」）。**`name_ja` に漢字を含むキャラは実測 1 件（`mai`）であり、字句どおりなら未実装が正しい結末だった。** 受容挙動（漢字は末尾・ラテン文字は先頭）は `web/src/lib/character-sort.ts` の冒頭ブロックとテスト 2 件で固定してある。**★後任が「バグ」と読んで読み仮名マップをフロントへ持たせないため。**
    2. **★★英語ロケールの「a〜z の昇順」は実装していない**（`M24-07` へ接する）。**`CharacterSelector` は言語に関わらず `name_ja` を表示しており、`name_en` を表示する画面は 1 つも無い。** 初回実装は §4.3.1 の字句どおり `name_en` でソートしたため、**英語 UI で「日本語名のリストが見えない英語名の順に並ぶ」＝無順序に見える状態になっていた**（レビュー 高-5 が検出）。**⇒ 開発者裁定で「表示している値で並べる」へ着地し、キーを `name_ja` 固定にした。** **★同要件を撤回するか、ラベルもロケールに従わせるかは設計卓の手番。**
    3. **★★キャラ表示名の不一致は「見つかった 1 件」ではなく「全数を突合して 1 件」だった。** `M19-04` の完了報告に同じ不一致が既に記録されていたが `character_code` で回避され、followup にも ledger にも上がらなかった。**⇒ `docs/seed-data/check-criteria.md` §7 に「キャラの表示名はインゲーム表示に合わせる」＋突合結果を残した。書かないと次の seed 投入でまた入る。** **★2 件（`ingrid` / `c_viper`）は SF6 の playable キャラではなくインゲーム表示が存在しないため「不明」として保留。`m_bison` の `name_en` も要確認。推測で直していない。**
    4. **★★「キャラを選ばせる UI」の実測は予見 5 面に対し 13 コントロール / 11 ファイルだった。** パニッシュ 2 画面（各 2 個）・技マスタ編集・プリセット編集・ウィザード・設定・取込ヘルパーが予見に無かった。**★初出で「14 / 13」と書き誤り、同じ誤りをソースコメントにも固定していた**（レビュー 高-4 が検出＝**`E-220` / `E-236` の再演**）。**「N 件だけである」は判定の結果から数えること。**
    5. **★★`§4.3.2` の blast radius は既存 E2E に及んだ。** `selectOption()` でキャラを選んでいた **4 spec / 10 ケース**が落ちた（1 回目の `make e2e` は 10 failed / 172 passed）。**追随のしかたも `web/e2e/support/characters.ts` へ寄せた**（`pickCharacter` / `pickCharacterByCode`）。**★`toHaveValue` は「Not an input element」で落ちる**——native `<select>` を button 系の部品へ替える変更は、value ベースの assert を全部壊す。
    6. **★破壊確認は「壊す対象が実在するか」だけでは足りない。** 破壊 3（`combo-list-filters-v1` から `character_id` 以外も読む）は、**1 度目の壊し方〔読むだけ〕では 33 件すべて緑のままだった**——読むだけでは送信するリクエストが変わらないため。**実際に絞り込みへ持ち込む形にして初めて赤くなった。** **⇒ 計測点 `M-78` に「その壊し方で本当に観測が変わるか」を足すこと。**
    7. **★自分の採取ミスを 2 件記録する。** (a) 着手前の `go test` は採取コマンドに `| tail -60` を付けたため出力が切れており、**「54 パッケージ」は実測値ではない**。(b) **着手前の `make e2e` は採取していない**（モック提示を先に済ませたため、最初のフル実行は既に変更が入った状態だった）。**⇒ 基準値は「変更を入れる前」に、切らずに採ること。**
    8. **★`Radix DropdownMenu` の中にテキスト入力は置けない。** Content の typeahead が打鍵を奪い、抑止すると矢印キー移動も死ぬ。**⇒ 検索欄付きドロップダウンは `Popover` ＋ `Input` ＋ `<ul>` が本リポジトリの型である**（付与側 `TagSelector` の先例）。**★`Popover` へ移すと矢印キー移動が消えるため、自分で実装する必要がある**（レビュー 中-4 で追加）。
    9. **★テストの `defaultFilters.sort` が `"default"` になっており「既定状態」を表していなかった。** `"default"` は**始動状況順という別の並び順の値**であり、既定は `DEFAULT_SORT_FIELD = "updated_at"` である。**⇒ `"updated_at"` へ是正した。** 名前が紛らわしく、同種の取り違えは再発しうる。
    10. **★★開発者確認で「見た目」の要望が 2 件出て、追補が 2 本になった**（`1c35272` / `d84afb4`）。**(1) 要約ピルを見出し行の隣へ**〔逐語「少しでも縦の枠を確保するのが目的」。実測で常用域 −24px〕**／ (2) ピルを `{軸名}: {値}` へ**〔**軸名の前置は「画面中央」の衝突も解消する**——`POSITION_LABELS.mid_screen` と `setupResult.corner.midScreen` は同一文字列〕**／ (3) 追補1 の副作用で「隠す」が右端から見出しの直後へ移動したため、右端へ戻した**。 **★★教訓——レイアウトを動かす変更は「動かした要素」だけでなく「同じ行にある他の要素がどこへ行くか」も併せて提示すること。** **★共有部品（`CollapsibleFieldset`）は任意 prop を足して既定を従来値にしたため、登録画面 6 節は追補 2 本とも無変更で済んだ。** **★挙動の差分 1 件＝見出し文字のクリックでは開閉しなくなった**〔押下領域はトグルのみ。**開発者確認で現状維持と判定済み＝未決ではない**〕。

### M24-11: `VAL-C02` の check-then-act 競合を閉じる（2026-08-27）

- **結果**: **`go test ./... -count=1` 55 パッケージ ok / FAIL 0（着手前と同数）／ `pnpm test` 187 files・1952 tests 全 pass（着手前と同一＝フロント非改変の対照）／ `tsc --noEmit` エラー 0 ／ `make e2e` 184 passed・0 failed・0 flaky（exit 0）。消費マイグレ 0 本（`migrations/` の差分 0 バイト）／ 消費 CHANGE 番号 0 件（`CHANGE-136` は設計卓が起票済み）／ 新規依存 0 件。** 採った手＝**DSN へ `_txlock=immediate`（書き込み tx 24 か所すべてが `BEGIN IMMEDIATE` で開く）＋ 判定を `POST` / `PUT` / `materialize` の 3 経路でトランザクションの内側へ移し `*sql.Tx` で読む ＋ `SQLITE_BUSY` を 503 `database_busy` へ翻訳**。判定ロジックは 1 文字も変えていない。
- **報告**: 完了報告 [`M24-11-completion-report.md`](M24-11-completion-report.md) ／ レビュー [`m24-11-review.md`](m24-11-review.md)（**重大 0 / 高 2 / 中 8 / 低 3。13 件すべて採用・不採用 0 件＝「高」不採用による開発者エスカレーションの発火なし。往復 1 回**） ／ 設計伝達レポート [`20260828-m24-11-design-exceptions.md`](../handover/design-reports/20260828-m24-11-design-exceptions.md)（**★§2 に受理／却下の裁定を要する項目が 2 件**）
- **★開発者が実施した確認**（2026-08-28）: **① 既存データの重複＝母数 61 件・重複 0 組**（DoD §7.1-7 を閉じた。掃除の手番は発生しない） ／ **② 実機での `PATCH /api/combos/:id` 3 操作がすべて成功**〔仮登録→本登録の昇格 ／ メタデータのみ編集 ／ タグのみ変更〕**——高-1 の修正で `BeginTx` を関数先頭へ動かした日常経路であり、本サブで最もリスクが高い** ／ **③ `main` は進んでいない**（着手基点 `36b41f4` のまま）
- **★横断課題**:
    0. **★★★適用面は 3 経路ではなく 4 経路だった**（**レビュー指摘 高-1・初回提出時に落としていた**）。**`UpdateMetadata` の仮登録→本登録昇格（`PATCH /api/combos/:id`）が、判定を `BeginTx` の 33 行前・非 tx ハンドルで行っていた。** 昇格は INSERT ではないが **`is_draft` を 0 にする＝重複判定の母集団へ行を持ち込む操作**であり、`POST` / `PUT` / `materialize` と同型の check-then-act である。**★破壊確認 4 で実在を確認**（着手基点の形＝行 2 件・`VAL-C02` なし → 修正後＝1 件・停止）。**⇒ 塞いだ。as-built は 4 経路である。** **★★`CHANGE-136` §2.3 と指示書 §4.2 は「3 経路」と書いている。設計卓は実装ソースを読めないため（指示書 §1.1.4）、`DES-006` §2.3 へ「3 経路で閉じた」として反映しないこと。** **★欠落を招いた一因は `validation/combo.go` の godoc が `POST` と `PUT` の 2 経路しか挙げていなかったことであり、これも是正した。** **★一般化＝「`BeginTx` する関数」と「`tx` を受け取る関数」を母数に取ると、`BeginTx` の*前*で走る判定は視野に入らない。**
    1. **★★指示書 §4.1.2 / §3.3-5 の前提が実査で崩れた。** 設計卓は「DSN の `_txlock=immediate` は全トランザクションに効くため『読み取り専用は含めない』と衝突する」として書き込み用ヘルパを推していたが、**`modernc.org/sqlite v1.50.0` の `tx.go:22-25` が `opts.ReadOnly` を見て `beginMode` を外す**ため衝突しない。**加えて本リポジトリに読み取り専用 tx は 0 件である**（`TxOptions` / `ReadOnly` の出現が 0）。**⇒ 前提の 2 本足が両方折れた。開発者が DSN 方式を選択（2026-08-27）。** **★同型の危険**——設計卓は実装ソースを読めないため、ドライバの挙動に関する断定は毎回実査で裏を取る必要がある（`M-77`）。
    2. **★★一次源の再現手順は「決定論的」ではなかった。** `M24-09c` 設計伝達レポート §4-1 の逐語は「繰り返す。**10 回中 1 回**の頻度で」＝確率的である。指示書 §5.1 は同手順を「決定論的な再現手順」と呼んでいたが、**その語に当たるのは `M24-09c` が作った probe spec 2 本の「並列なら必ず赤」であって、`VAL-C02` の競合そのものの出方ではない。** **⇒ 真に決定論的な Go テストへ翻訳した（3/3 赤 → 3/3 緑）。あわせて一次源そのものを同一セッションで背中合わせに回し、着手基点 7/10 再現 → 修正後 0/10 を実測した。**
    3. **★★`§4.3` の最大リスクは顕在化しなかった。母数 39 中、非 tx ハンドルでクエリを撃つのは 6 本で、その 6 本ともすべて「読み」だった**（`SUPP-001` §7.1.1-3 が名指しした「非 tx の UPDATE」は 0 件）。**WAL では読みは writer と競合しない。** **⇒ `SUPP-001` §7.1.1-3 の記述を「UPDATE」に限定しておく価値がある（設計卓の手番＝`D-564`）。** **★★あわせて、本サブの変更自体が 3 件を新たに tx の内側へ入れた**〔`PUT` の M4-03 検査 ／ `materialize` のダメージ計算（`moves` 読み）／ VAL-C01 / VAL-C08 の master 読み〕。**⇒ 完了時点の全数は 6 + 3 = 9 本。すべて「読み」であり非 tx の UPDATE 文は依然 0 件である**（完了報告 §3.2.1）。**★ただし「書きに行く形」は 1 件あった**（`Materialize` → `drainBasePunish` の入れ子 tx）——**`SUPP-001` §7.1.1-3 が言う害に該当するのはそれである。「書きは 0 件」と読まないこと**（レビュー指摘 高-2）。**★あわせて母数は 39 ではなく 40 である**（旧記載は数え方が復元できずレビューで再現不能と指摘された＝中-7。完了報告 §3.0 にコマンドを併記した）。 **★ただし 1 件だけ実際に踏む形が在り、直した**——`materialize` の「既存 id を返す」経路が `drainBasePunish`（自前で書き込み tx を開く）を呼ぶため、**呼ぶ前に自分の tx を閉じる形にした。**
    4. **★★破壊確認 3 が当初は空振りしていた。** 「検証に `*sql.DB` を渡す」で赤くなるはずのテストが、**アダプタを自分で組み立てて `WithTx` を呼ぶ形だったため、配線（`txScopedDeps`）を壊しても緑のままだった。** **⇒ 配線そのものを通る内部テストを足して是正した。** **★あわせて報告すべき非対称**——**破壊確認 3 では再現テストは緑のままである。** `BEGIN IMMEDIATE` の直列化により 2 本目が判定する時点で 1 本目は既に commit しているためで、**`*sql.Tx` の束ねは `VAL-C02` の正しさにとって今日は必須ではない。** 束ねが守っているのは `D-360` の規約と、将来「判定より前に同じ tx が書く」形が生まれたときの防御である。
    5. **★★`BEGIN IMMEDIATE` でなければならない理由が、破壊確認で独立に裏づけられた。** `_txlock` だけを外すと、再現テストは「行が 2 件」ではなく **`SQLITE_BUSY`** で落ちた。機序＝**検証を tx の内側へ入れた状態で DEFERRED にすると、読んでから書きへ昇格しようとするが、WAL では昇格は待てず SQLite が即座に `SQLITE_BUSY` を返す（`busy_timeout` は効かない）。** **⇒ 「内側検証だけ」でも「IMMEDIATE だけ」でも足りず、両方が要る。**
    6. **★他の check-then-act の一覧（§4.4）。守られる 1 件／手当てが要る 3 種。** 守られる＝**`VAL-P05`**（`preset/service.go:166` の `CountPresets(ctx, tx)` が INSERT と同じ tx の内側）。手当てが要る＝**`VAL-S04`**（3 経路すべて tx の外。うち `CreateSetupInTx` は開いた tx の内側から非 tx で読む二重の形）／**タグ重複**（tx を持たないが DB の `UNIQUE (user_id, name)` が重複行は防ぐ。生じるのは**制約違反が `ErrTagNameDuplicate` へ翻訳されず 500 になる**こと）／**その他 4 件の tx 外検査**。**★本サブでは直していない（指示書 §4.4 が「一覧を作るところまで」と定めている）。** **★`VAL-P05` の成立をテストで固定したかったが、`internal/service/preset/` は契約 F-1 の凍結パッケージでありテストであっても差分になるため、根拠となる「機構」の側を `internal/infra/db/check_then_act_test.go` で固定した。**
    7. **★既存データの重複（§4.5）＝母数 61 件・重複 0 組**（**2026-08-28 に開発者がローカル DB で実測。DoD §7.1-7 は閉じた**）。**⇒ 掃除の手番は発生しない。** 着手時点では本実行環境（クラウドのクリーンな clone）に dev DB が無く製造の手では数えられなかったため、**数える手（`COMBOMGR_AUDIT_DB` を指したときだけ走る監査テスト）を用意して開発者へ回した。消していない。** **★「重複は存在しない」と読まないこと**——本結果は開発者のローカル DB の実行時点の状態であり、本サブが閉じたのは「これ以上増えない」ことである。 **★監査そのものの有効性も固定した**——これが無いと「重複 0 件」が「本当に 0 件」なのか「監査が何も見ていない」のか区別が付かない（`M-78`）。
    8. **★followup `e2e-flaky-combo-post-500` は本サブの競合では説明が付かない**（競合の帰結は 201 が 2 本であって 500 ではない）。**★隣接機序の候補が 1 つある**——当時 `busy_timeout` は 16 接続中 15 本で失効しており（実効 0＝即座にビジー）、かつ `SQLITE_BUSY` の扱いが `internal/` に 0 件で 500 `internal_error` に落ちていた。**⇒ 症状と一致するが、サーバ側ログが未採取のため断定しない（`E-84`）。★本サブにより次回は 503 として区別が付く。** `M24-CLOSE` へ回す。
    9. **★保存ボタンの二度押し（§3.3-11）は既に守られていた。** `ComboEditor.tsx:884` の `disabled={isMutating}` に加え、`:203` に `saveInFlightRef` の再入ガードがある（`M23-09` §4.6-3 が「ダイアログを挟むと `disabled` だけでは窓が閉じない」として入れたもの）。**⇒ `M24-04` へ渡す課題は無い。**
    10. **★`FindActiveByDuplicateKey` を共通述語へ寄せなかった。** 当初プランでは `duplicateKeySelectSQL` / `duplicateKeyPredicates` へ寄せる予定だったが、**同ファイル（`repository.go:1325-1328`）が「⇒ 本定数を `FindActiveByDuplicateKey` へ後から適用しないこと」と名指しで戒めていた**ため取り下げ、ハンドル 1 行（`r.db` → `r.runner(tx)`）だけを変えた。**⇒ `addNullable` の重複（同 `:1352-1353` が自認）は残る。followup 候補へ。**
    11. **★`make e2e` はクラウド実行環境で完走した**（184 passed / exit 0 / 3.2m）。既知の followup `cloud-e2e-browser-mismatch` は `Makefile:122` の `PW_EXECUTABLE_PATH` 既定で回避されており、**開発者の手番へ回す必要は無かった。**
### M24-03: 比較・詳細・レシピ可読性（2026-08-26）

- **結果**: **`go test ./... -count=1` 全パッケージ ok（着手前と同じ＝Go は 1 バイトも触っていない）／ `pnpm test -- --run` 191 files・1995 tests 全 pass（着手前 187 / 1952）／ `tsc --noEmit` エラー 0 ／ `make e2e` 187 passed・0 failed（exit 0）。消費マイグレ **0 本**（次は `000080` のまま）／ 消費 CHANGE 番号 0 件（`CHANGE-134` は設計卓が起票済み・その射程内）／ 新規依存 0 件 ／ `internal/` `cmd/` `migrations/` の差分 **0 バイト**（分岐 A で着地）。** レシピの見せ方を **4 面（一覧・詳細・比較・比較の追加モーダル）へ 1 つの規則で通し**、`DES-005` §5.4 の 6 択を 6 番目（既定は末尾省略・トグルで全文表示）へ畳んだ。新キー `recipe-full-view-v1` を台帳 #11 へ登録。比較へキャラ名（`name_ja`）と詳細への導線、メモ 1 行目を一覧と詳細へ、`okiOptionLabel` へノーゲージを 1 か所で付与。**9 項目のうち 8 件を実装し、`SM-096` は実測により「既に成立」として E2E で固定した。**
- **報告**: 完了報告 [`M24-03-completion-report.md`](M24-03-completion-report.md) ／ レビュー [`m24-03-review.md`](m24-03-review.md)（**重大 0 件・高 3 件・中 6 件・低 7 件。採否は 高 3/3 採用・中 6/6 採用・低 7/7 採用。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 1 回で完了**） ／ 画面変更のモック [`M24-03-mock/m24-03-screens.html`](M24-03-mock/m24-03-screens.html) ／ **開発者の手動確認 実施済み（2026-08-26。完了報告 §12）**——**比較・追加モーダルは「問題なし」。修正依頼 2 件〔備考列・セットプレイ数を既定 OFF〕は本サブで実施、違和感 1 件〔比較→詳細→戻る→一覧〕は申し送り。編集画面のノーゲージは「案 A＝正典へ寄せたまま」で決着。★取り込み後の再確認も実施済み〔逐語＝「既定で消えていました。一覧とマイコンボの両方を見ました。」〕＝`D-429` 条件 1（同一ビルド）を満たすのはこちら**
- **★横断課題**:
    1. **★★`SM-096`「一定以上の長さで画面が崩れる」は、現行コードでは再現しなかった。** memo の見立て（「レシピ縦表示で解決余地」）は**機序ではなかった**。実測——レシピを **5 文字から 263 文字まで伸ばしても表の幅は 1155px のまま変わらない**（`truncate` の `white-space:nowrap` が効いて列幅が動かない）。**ページ本体は 1280 / 768 / 390 のいずれの幅でも横へ溢れない**（`overflow-x-auto` が表内スクロールとして吸収する）。**⇒ 崩れの原因はレシピ長ではなく「列数 × 各列の最小幅」である。** 実装せず、成立を E2E ケース (6) で固定した。**★静的な読みでは `SetupTreeRow`（truncate も max-width も無い唯一の面）が最有力候補に見えたが、実測では flex の子が折返して溢れなかった。読みだけで手を選んでいたら、ここを直して「直った」と報告するところだった。**
    2. **★★`SM-097`（ノーゲージのラベル）は `DES-005` §5.6 項目6 の「ラベル生成規則」と §5.13 の出力に及ぶ。** 同項は生成規則を逐語で書いており（`"投げ重ね(その場受け身)"`）、as-built は `"投げ重ね(その場受け身・ノーゲージ)"` へ変わった。**★呼び元 3 件のうち 1 件は出力（エクスポート）面である**（`export-model.ts:185`）。**⇒ `CHANGE-134` の射程へ §5.6 / §5.13 を加えるかは設計卓の手番。** 設計伝達レポート §2 へ回した。
    3. **★★「4 面が 1 つの値を共有する」は `useState` では成立しない面がある。** `/compare` では**比較表とコンボ追加ダイアログが同時にマウントされる**ため、面ごとに state を持つとダイアログ側の操作が比較表へ伝わらない（再マウントまで古い値を見る）。**⇒ `useSyncExternalStore` + モジュールレベルの購読者集合にした。** **★`M24-02` の `useFilterPanelCollapsed`（#10）は素の `useState` だが、あちらは読み手が 1 つしか無い。形を釣られて揃えないこと**（`web/CLAUDE.md` §1 の脚注にも書いた。#8 / #9 の「件数を釣られて直さない」と同じ型）。
    4. **★★`SM-089`（メモ 1 行目）は既存 E2E 6 ファイルを壊した。** メモが 1 画面に 2 か所出るようになり、`getByText(memo)` が strict mode violation になる。**★これは実装の欠陥ではなく要求どおりの表示である。** 全数 grep（`grep -rn "getByText(memo" e2e/ | grep -v exact`）で洗い出して `{ exact: true }` へ揃えた（現在 0 件）。**★`M24-02` の教訓「表示の DOM 種別を変えると assert が壊れる」が、DOM 種別ではなく「同じ文字列が増える」形で再演した。**
    5. **★★破壊確認の予測が 1 件外れた（隠さず記す）。** 指示書 §5.3 の破壊確認 1 は「E2E (1) と **(2)** が赤くなる」と予測していたが、**(2) は緑のままだった**——(2) が見ているのは「詳細の既定が全文であること」であり、トグルを既定へ固定しても詳細は全文のままだからである。**代わりに (5) と (6) が赤くなり、趣旨は 8 経路で成立した。** **⇒ 破壊確認の期待経路は「壊す対象」からではなく「その観測が何を見ているか」から立てること。**
    6. **★★セットプレイのレシピ表示は本サブの共通部品を通っていない**（実査 6・指示書 §1.3-6 でスコープ外）。5 か所で個別描画のままであり（`SetupAccordionItem` / `SetupCandidateList` / `LinkExistingSetupModal` / `SetupTreeRow` / `SetupSelectorModal`）、**空表示の文言リテラル `"（レシピなし）"` も 6 件そこに残っている**（実装側は 9 → 7、うち 1 件は新設の定数定義）。**寄せるなら別サブ。** 設計伝達レポート §4 へ回した。
    7. **★`SM-089` により、詳細と一覧でメモが 1 画面に 2 か所出る**（レシピの上の 1 行目 ＋ 既存の「備考」欄／列）。**要求どおりだが、二重表示そのものが気になる可能性がある。** 既存の備考欄を畳むかは開発者の判断。
    8. **★★開発者の手動確認で「メモの二重表示」が修正依頼になった**（2026-08-26）。**`SM-089` を一覧にも出した結果、既存の「備考」列と同じ文字列が 1 画面に 2 か所並んだ**〔逐語＝「失念していたが備考欄に同じくメモが出ている。こちらの列は消してもらえますか？」〕。**⇒ 備考列を既定 OFF にした**（型・`COLUMN_DEFINITIONS`・保存キーは不変で、表示列カスタマイズから戻せる）。**★あわせてセットプレイ数も既定 OFF にした**〔開発者依頼〕——**★これは `M24-01` が `SM-012` に応えて追加し `D-553` で受理済みの列である。受理済みサブの成果物の見え方を後続サブが変えた事例として、設計伝達レポート §4-10 で設計卓へ回した。** **★★教訓＝「情報を足す」要望を実装するときは、同じ情報を既に出している面が無いかを先に数えること。** 本サブは 4 面のレシピ表示は数えたが、**メモを既に出している列は数えていなかった。**
    9. **★★`Memo_Someday.txt` の注記が誤っていた事例**（2026-08-26 に判明）。`SM-097` の 2026-08-11 注記は**「実際にラベルを組む `okiOptionLabel`」と断定していた**が、**編集画面は `okiOptionLabel` を経由せずインラインで組んでいた。** **⇒ memo → ledger → 指示書 §3.3-12 → 初回実査の全員が同じ盲点を共有し、レビュー 高-2 だけが拾った。** **★教訓＝「ラベルを組み立てている箇所の全数」を問うときは、関数名ではなく組み立ての材料（ラベル定数そのもの）を引くこと。** なお ledger の要約列は `／【2026-` で切れていた（`SM-018` = `M-82` と同型）が、**今回は要旨が無傷で実害は無かった。**
    10. **★「戻る」の遷移の違和感は既存実装である**（2026-08-26 開発者指摘）。`ComboDetailPage.tsx:97` の「戻る」は `<Link to="/combos">` のハードコードで、**本サブでは触っていない。** **`SM-003` の「詳細を開く」導線が初めてそれを露出させた。** **⇒ 申し送り**（設計伝達レポート §4-8）。**★`followup-backlog` §J へは書いていない**——**§J は「上限に達して止めた項目」の受け皿**であり、本件は**開発者判断による意図的な先送り**だからである。
    11. **★実測値を残す（後続の基準値）。** 一覧のレシピ列は幅 **320px 固定**で、**4 ステップ・31 文字から切れ始め**、32 ステップ・263 文字では **11%** しか見えない。比較の追加モーダルは **200px**（一覧の **62.5%**）。一覧の 1 行は **93px**（幅 1280）／ **213px**（幅 768 以下）で、**1 画面に収まるのは 2 行**（表の上端が y=385 にあるため）。**★既定を「末尾省略のまま」にした開発者裁定（案 A）は、この 2 行という数を材料にしている。**

### M24-04: エディタ操作・dirty state・入力事故の防止（2026-08-28）

- **結果**: **`go test ./... -count=1` 55 パッケージ ok / FAIL 0（着手前と同一＝Go は 1 バイトも触っていない）／ `pnpm test -- --run` 195 files・2067 tests 全 pass（着手前 191 / 1998）／ `tsc --noEmit` エラー 0 ／ `make e2e` 203 passed・0 failed・0 flaky（exit 0）。★数値は開発者の手動確認まで済ませた後である〔レビュー取り込み前 vitest 2056 / e2e 198、手動確認前 e2e 200〕。消費マイグレ **0 本**（次は `000080` のまま）／ 消費 CHANGE 番号 0 件（`CHANGE-137` は設計卓が起票済み・その射程内）／ 新規依存 0 件 ／ ブラウザストレージ新キー **0 件** ／ `internal/` `cmd/` `migrations/` の差分 **0 バイト**（分岐 A で着地）。** 9 項目のうち **8 件を実装**し、`SM-067` は開発者裁定「変えない」で決着。離脱ガード（`web/src/features/navigation-guard/`）を新設し、入力面を幅で切り替える形（lg 未満＝タブ 2 枚 ／ lg 以上＝2 カラム＋「メタデータを隠す」でレシピ全幅）へ。
- **報告**: 完了報告 [`M24-04-completion-report.md`](M24-04-completion-report.md) ／ レビュー [`m24-04-review.md`](m24-04-review.md)（**重大 3 件・高 2 件・中 3 件・低 5 件。採否は 重大 3/3 採用・高 2/2 採用・中 3/3 採用・低 3/5 採用〔2 件は申し送り〕。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 1 回で完了**） ／ 画面変更のモック [`M24-04-mock/m24-04-screens.html`](M24-04-mock/m24-04-screens.html)（**Plan Mode の承認直後・実装前に提示済み**）
- **★横断課題**:
    1. **★★`REQ-001` §7 の「編集中の画面遷移時データ保持」は未達のままである。** `CO-003` の followup 行は 2 要求を 1 行にまとめており、本サブが実装したのは dirty 確認（「止める」）だけ。**入力内容はブラウザストレージにも React 外にも一切保存していない**（確認ダイアログの本文にも「戻ってきても復元されません」と明記した）。**followup `F12-3 / E-3` を 2 行へ割るのは設計卓の手番。**
    2. **★★`SM-093`（状態の既定を不問に）は表示だけの変更ではなかった。** 実査で **空文字と `any` は同じ扱いではない**と判明——保存時に `nullIfEmpty` を通り `""` は NULL、`"any"` は文字列になり、**重複判定キー（`VAL-C02`）と一覧フィルタの等値比較で別の値になる。** ⇒ 今後の新規登録の保存値が変わる（既存データには触れていない）。**`CHANGE-137` の射程へ `DES-006` を加えるかは設計卓の判断。**
    3. **★★コンボ登録/編集画面にはヘッダが無い**（`ComboEditorPage` / `SetupEditorPage` とも `Header` を呼ばない。ヘッダを描くページは 17 本）。**⇒ チェックリスト 4-1 が言う「ヘッダのリンク」はこの画面では起こらない。** PC 幅では画面内リンクが 1 つも無く、離脱導線は「キャンセル」ボタンとブラウザバックだけである。実装は **document の click キャプチャで画面内リンクを一括で捕まえる**形にしたため、将来ヘッダを足しても素通りしない。**`SM-060` が名指しした「ヘッダでの画面遷移」は保存後の遷移先（一覧・詳細）で起きている。**
    4. **★★破壊確認 2 の予測が外れた（隠さず記す）。** 指示書 §5.3 は「E2E (2) が赤くなる」としていたが、素朴に書いた「保存直後の遷移で確認が出ないこと」は**dirty を落とすのをやめても緑のまま**だった——**通常の保存はプログラム側から `navigate()` で遷移し、その遷移は離脱ガードを通らない**ため、dirty の有無に関わらず確認は出ない（＝何も観測していない）。**⇒ 「保存は成功したが警告があるので画面に留まる」分岐（1 ステップ目を技以外にすると `VAL-C03` が出る）を使う形へ作り直して初めて赤くなった。** `D-572` の実例。
    5. **★`useBlocker` は使えない。** 本アプリは `<BrowserRouter>` ＋ `<Routes>` で data router ではなく、react-router 6.30 の `useBlocker` は data router 専用である。`createBrowserRouter` へ移すと `AuthGate` / `CurrentUserProvider` / `App` の合成と `MemoryRouter` で描く既存コンポーネントテスト群に波及するため、**ルータ移行はしていない**。**⇒ 離脱ガードを入れたい他の画面も、同じ自前の仕組み（`useUnsavedChangesGuard`）を通すこと。第 2 の方式を作らない。**
    6. **★`SM-148` を「幅で切替」にしたのは E2E の被害範囲が決め手だった**（開発者裁定）。**PC 幅でタブに割って片側を隠すと、`/combos/new` を開く既存 spec 23 本の大半が赤くなる。** 幅で分ける形にしたため既存 spec は無傷（198 passed のうち本サブ分は 9 件）。**★後任がこれを「中途半端」と読んで全幅タブへ寄せると、その 23 本を一度に壊す。**
    7. **★`SM-112` の旧称リテラルは ledger の見込み「2 か所」ではなく 5 箇所だった**（`SetupRecipeEditor` の `renderStepLabel` にフォールバックが隠れていた）。定数 1 本へ集約済み。**★共有定数 `MOVE_CATEGORY_LABEL_JA.system`（「システム」）は変えていない**——消費者が 8 か所あり、被りの解消には不要だから。
    8. **★E2E の flaky を retry で流さず根治した。** ガードは「dirty になった次の描画」で張られる（番人の履歴エントリを積むのは `useEffect`）ため、待たずに `page.goBack()` を押すと本当に戻る。**張られたことの目印を出して待つ形にした。**
    9. **★自分の採取ミスを 1 件記録する。** **着手前の `make e2e` を採っていない**（モック提示を先に済ませたため、最初のフル実行は既に spec を足した状態だった）。`M24-02` §7-2 と同じ落とし穴である。代わりに `playwright test --list` の件数で対照を作った（本サブ以外 189 件 / 総数 198 件）。
    10. **★★レビューが重大 3 件を検出した。いずれも既存 E2E が踏んでいない経路であり、`198 passed` と両立していた。** (1) `SetupEditorPage` が保存成功で dirty を落としていない（`ComboEditor` だけ対応＝2 面のうち 1 面）。(2) 下部「キャンセル」が離脱ガードを通っていない（上部だけ対応＝非対称）。(3) **番人の履歴エントリの後始末が無く、`navigate(-1)` 系の離脱が空振りする。** **⇒ (3) は API を作り直して是正した**——`requestLeave(任意の関数)` を廃し **`leaveTo(to)` / `leaveBack()` の 2 択**にした。**★任意の関数を預かる形は、番人 1 枚ぶんの補正がしようがないという意味で構造的に誤りだった。** **★教訓＝「同じ要求を 2 面へ掛ける」ときは、片面だけのテストで緑になる。網は面ごとに掛けること。**
    11. **★★タブへのエラー振り分けは完全一致では足りない。** バックエンドは `steps[0].moveId`（`fmt.Sprintf("steps[%d].moveId", …)`）、FE zod は `steps.0.moveId` を返す。完全一致集合だと**「基本情報」タブへ誤計上**し、利用者を直す欄の無いタブへ誘導する。前方一致へ是正。**★何ステップ目かは表示しない**——**BE の `stepOrder` は 1 始まり、FE zod の添字は 0 始まりで基点が違う。** 片方に合わせると他方が 1 つずれた番号を出す。
    12. **★件数は必ずその場で数え直すこと（規則が実際に誤りを 2 件捕まえた）。** 完了報告の初出「ヘッダを描くページ 17 本」は正しくは **15 本**（テストファイル 2 本を数えていた）、「`MOVE_CATEGORY_LABEL_JA` の消費者 8 か所」は正しくは **7 ファイル**。**★どちらもコマンドを併記していなかった箇所である。**
    13. **★整形した文字列を「出力」として載せてはいけない。** ポート確認をコマンド `|| echo "PORTS FREE"` と書きながら、出力を `PORTS FREE: 47390 / 5273 とも空き` と載せていた（そのコマンドからは出得ない行）。レビュー 中-1 で指摘され是正。
    14. **★★`SM-148` / `SM-118` は新サブに飲まれる可能性がある**（2026-08-27 設計卓連絡＝`D-578`）。エディタの全面テコ入れ（タブ分割 ＋ 1 カラム縦積み ＋ ボタン化 ＋ キーボード操作）を別サブで行う方針が検討中。**`SM-112` は飲まれない**（レシピ側で構造が変わらないため）。**★「飲まれたときに外すもの」の対応表を設計伝達レポート §4-3 に置いた**——**9 項目のうち 6 項目（`CO-003` / `SM-007` / `SM-101` / `SM-093` / `SM-112` / `SM-060`）は新画面と独立で残る。** **★あわせて「新規画面分を最後のコミットに寄せる」指示は本セッションでは受領しておらず、現在の履歴はその形になっていない**（`SM-148` / `SM-118` は 8 コミット中 3 番目の `1f82768`）。**履歴の組み替えは開発者の手番である。**
    15. **★選択肢の個数を実測した**（`D-578` の依頼。新サブの「何個までボタンにするか」の材料）。**母数 20 個の入力コントロールのうち選択式は 7 個（35%）。10 を超えるのは 4 つ**——技 **9〜136**（中央 90）／キャラクター **19**／起き攻めの全数 **12**／区分フィルタ **11**。**★技とキャラは今後さらに増えるため、線の内外が将来動く。** **★起き攻め 12 と補足フラグ 10 はすでにチェックボックス＝実質ボタンである。** 全表は完了報告 §15 と設計伝達レポート §4-1（設計卓は完了報告を読めないため両方に置いた）。
    16. **★★開発者の手動確認（2026-08-28）で 2 件の欠陥が出た。15 観点のうち 13 は想定どおり。** **どちらも「番人の履歴エントリ」の扱いが原因で、既存のどのテストも踏んでいなかった。** (1) **セットプレイ編集で保存したのに離れられない**——`markSaved()` は state 更新（非同期）なのに `navigate(-1)` は同期実行されるため、番人が残ったまま編集画面自身のエントリへ戻っていた。**★★レビュー 重大-1 で「dirty を落とす」側は直したが、それだけでは消えなかった——原因が 2 つあり、片方だけ直っていた。** (2) **リロードを挟むと「保存せずに離れる」で一発で戻れない**——`pushState` の state はリロードを跨いで残るため、番人の上で復帰して 2 枚目を積んでいた。**⇒ 確認なしで番人の補正だけを行う入口を新設し、保存後の遷移をすべてそこへ通した。あわせて番人の引き継ぎと起動時の片づけを入れた。** E2E 3 ケースと破壊確認 2 件（7・8）で「壊すと報告どおりの症状で赤くなる」ことまで固定した。
    17. **★★「履歴を操作する機構」は、機械検査だけでは穴が残った。** 本サブは E2E 200 passed・破壊確認 6 件・独立レビュー 1 回を通したうえで、**手動確認で 2 件出た**。**★どちらも `window.history` の実挙動（リロードを跨ぐ state の残存・同期/非同期の実行順）に依存し、jsdom と E2E の両方をすり抜けた。** レビュー報告書も「重大-1 / 重大-3 は実機確認を推奨する」と明記していた。**⇒ 履歴・タイマー・ブラウザ標準ダイアログに触る変更は、緑を根拠にせず手動確認を前提に見積もること。**
    18. **★保存後の遷移は離脱ガードの補正を通すこと。** 素の `navigate()` を書くと同じ穴が再発する。**★あわせて先行サブの assert 形式を更新した**——`navigate(dest, { replace: true })` の形になったため、`toHaveBeenCalledWith(dest)` を「遷移先だけを見る」形へ置き換えた（`M24-01` の遷移先テスト 3 本を含む・**遷移先そのものは 1 つも変えていない**）。**★引数の形は契約ではない。** 形で固定すると、履歴の補正を直すたびに遷移先の契約テストが巻き添えで落ちる。
    19. **★「相手の状態」というラベルが分かりにくい**（2026-08-28 開発者指摘・**本サブ起因ではない**）。逐語＝「状態という言葉が持つ意味が広すぎて、パット見で何を入れたらいいか分からない」。**`SM-093` では既定値だけを変えてラベルは触っていない。** 設計伝達レポート §4-1c へ回した（`opponent-stance-vocabulary-split` と同じ欄）。
    20. **★harness 由来の赤を証拠にしかけた。** 破壊確認で `pnpm exec playwright test` を直に叩くと `PW_EXECUTABLE_PATH` が渡らず、ブラウザ起動失敗で赤になる。**テストが観測した赤ではない。** `make e2e` 以外で単体 spec を回すときは同変数を明示すること。

### M24-12: エディタの作り替え（1 カラム縦積み ＋ タブ ＋ キーボード中心の入力）（2026-08-28）

- **結果**: **`make e2e` 208 passed / 0 failed / 0 flaky**（着手前 203 → +5）／ `pnpm test` **198 files / 2155 tests passed**（着手前 2067）／ `go test` **55 パッケージ ok・FAIL 0**（Go は 1 バイトも触っていない）／ **`internal/` `cmd/` `migrations/` の差分 0 バイト・マイグレ消費 0 本・新規依存 0・ブラウザストレージの新キー 0**。**★★指示書の版が 3 回上がった**——`v1.0.0` で着手 → 開発者の実機確認で 5 件（**`D-582`**）→ さらに 1 件（**`D-583`**）。**`CHANGE-138` も v1.2.0 で射程が広がったが、番号は消費していない**（設計卓が起票時に広げた）。**4 段が独立コミット**〔第 1 段 `c7dd285` ／ 第 2 段 `36a83c2` ／ 第 3 段 `97234f4` ／ **第 4 段は 2 コミットに分かれる**＝`f75e22b`（指示書 v1.2.0 の 4 件）＋ `b64159d`（スピナー撤廃を 9 欄へ拡大）〕。**そのほか**＝破壊確認の穴塞ぎ `5685f0d` ／ 1 回目のレビュー取り込み `312a96a` ／ 実機確認の 2 件 `5de3d49` ／ 旧データ NULL 経路のテスト `54b58a6` ／ 報告の v1.2.0 追随 `abc4beb`。**★レビューは 2 回**（`m24-12-review.md` 重大 0 / 高 4 / 中 7 / 低 6 ／ `m24-12-review-2.md` 重大 0 / 高 1 / 中 7 / 低 6。**★往復上限 2 回に到達した**）。
- **報告**: 完了報告 `docs/progress/M24-12-completion-report.md` ／ レビュー `docs/progress/m24-12-review.md`（**重大 0 / 高 4 / 中 7 / 低 6**） ／ 再レビュー `docs/progress/m24-12-review-2.md`（**重大 0 / 高 1 / 中 7 / 低 6**） ／ 設計伝達レポート `docs/handover/design-reports/20260829-m24-12-design-exceptions.md` ／ モック `docs/progress/M24-12-mock/m24-12-editor.html`
- **★横断課題**:
    1. **★★破壊確認 5 件のうち 2 件が空振りし、「守られていない経路」が 2 つ見つかった。** (1) **「タブ切替でアンマウントしない」を守るテストが 1 本も無かった**——フォーム state が `ComboEditor` へリフトアップされているため、子をアンマウントしても親から再描画されて値が消えず、「入力が消えない」系のテストは条件付きレンダリングでも緑のままだった（E2E 17/17 緑）。(2) **「保存後の遷移が補正を通る」を守る観測が無かった**（チェックリスト 1-2 ＝**重大**項目）——素の `navigate(dest)` でも遷移先には着くため、「確認が出ない」「URL が編集画面でない」では区別できない。**★★違いは履歴の枚数にしか出ない。** **⇒ どちらも観測を追加して赤くなることを確認した。** **★教訓＝「重大」と定めた条件ほど、それを実際に赤くするテストが在るかを破壊確認で確かめること。緑は「守られている」ことを意味しない。**
    2. **★★playbook §4.32 (b)「その壊し方で本当に観測が変わるか」が 2 つの理由で破れた。** (a) **jsdom は Tailwind CSS を読まない**ため、`class="hidden"` を付ける壊し方は単体テストで観測が変わらない（`lg:` が無害なのと同じ理由）。(b) **state がリフトアップされていると、子のアンマウントは値の消失として観測されない。** **⇒ 壊し方は「クラスを足す」ではなく「構造を変える」側で選ぶこと。**
    3. **★★ユニットテストに履歴由来の flake が 1 件あった（アプリの欠陥ではない）。** `ComboEditor.test.tsx` を通しで回すと 6 回に 1 回ほど「保存が成功すると dirty が落ちる」が落ちた（単体実行では 6/6 緑）。**機序＝`NavigationGuardProvider` の unmount 後始末が呼ぶ `history.go(-1)` は jsdom では非同期**で、RTL の cleanup で unmount された後に popstate が発火し、**次のテスト**へ流れ込んで新しいガードが「戻るが押された」と解釈していた。`afterEach` でマクロタスクを 1 つ空けて流し切り、8/8 緑にした。**★`CHANGE-137` 反映レポート §3-1 の一般形（履歴に触る変更は緑を根拠にしない）がテスト側にも当たった。**
    4. **★E2E が実装の欠陥を 1 件捕まえた。** 「キーボードだけで基本情報タブを最後まで進める」が 5 番目の欄で止まり、原因は**始動技が読み取り専用の表示でフォーカスを受けられない**ことだった（C-12 でプルダウンを撤去済み）。**⇒ フォーカスを受けられない停止点は数に入れない形にした**（読み取り専用の欄が将来増えても自動的に飛ばされる）。
    5. **★★E2E 書き換えの母数は合計だけ一致し、内訳はずれていた。** 見込み 30 / 実測 30 だが、per-file は `m21-05` が 7 の予測に対し実測 6。**しかも見込みの内訳は算術が合っておらず（9 ファイルの小計を 28 と書いたが和は 29）、2 つの誤りが打ち消し合って合計だけ正しく見えていた。** **⇒ playbook §4.40 がそのまま当たった。合計の一致を内訳の正しさの証拠にしないこと。**
    6. **★`m21-05` の 1 本が「隠れた要素」を見ていた。** `toHaveAttribute` は可視性を要求しないため、レシピパネルが `hidden` でも通っていた。**⇒ 観測対象が見えている要素になるよう直した。★`toHaveCount` / `toHaveAttribute` は隠れた要素にも通ることを、書くときに意識すること。**
    7. **★★状況コード値のラベルマップが 2 本ある**（`constants/combo-list.ts` ＝ 一覧・詳細・比較・出力・フィルタ・重複警告・utils の 7 面 ／ `features/combo/labels.ts` ＝ **エディタだけ**）。**17 値中 3 値が割れていた**〔`any`＝不問/どちらでも可 ／ `normal`＝通常/通常ヒット ／ `counter`＝カウンター/カウンターヒット〕。**本サブは開発者指示により `any` だけを正典へ寄せた。`normal` / `counter` は一覧の列幅の都合で意図的な可能性があり、どちらへ寄せるかの判断が要るため触っていない。⇒ 2 本の統合は横断リファクタとして申し送り。**
    8. **★離脱ガードの補正を通っていない素の `navigate()` が 3 か所残っている**（`handleTrashRestore` ／ `handleConflictGoToList` ／ `PromoteToFinalButton` の `onPromoted`）。**★POST 成功後の部分失敗 3 経路は本サブで直した**（開発者確認済み）が、残る 3 件は意味が違う——前 2 つは利用者が入力を捨てると承知して選ぶ経路であり、**むしろ確認を出すべきかという設計判断が要る**。3 つ目は保存に近く直す候補として筋が通るが別コンポーネントである。**⇒ 設計伝達レポート §4 へ。**
    9. **★`CHANGE-137` の 3 ブロックは `DES-005` §5.7 ではなく §5.6 の末尾（498〜525 行目）に置かれている**（`### 5.7` は 527 行目）。反映レポートは「§5.7 へ新設した」と書いているが、物理的には §5.6 コンボ詳細の中に在る。**製造は設計書本体を編集しないため報告に留める。**
    10. **★基本情報タブでマウスが要るのはタグ欄だけになった。** タグは上限が無く数字キーを割り当てられず、`TagSelector` に候補の矢印キー移動が実装されていない。**本サブの範囲外として申し送り。**
    11. **★モック HTML の提示タイミングが `M24-overview` §1.5 と食い違った。** 同節は「Plan Mode の提示に含める」と定めるが、**`implement_plan_full` の Plan Mode はプランファイル以外の書き込みを禁じており、Plan Mode 内でファイルを作れない。** ⇒ 開発者確認のうえ**承認直後・コード変更前**に提示する形を採った。**★同じ制約は `_wt` 版にも当たる。運用の型として整理が要る。**
    12. **★第 0 段で「新規のつもりの編集」ではなく「既存ファイルの一括置換」で事故りかけた。** モックの並べ替えで節名（`その他情報`）を接頭辞にしたスクリプト置換を行い、**変更前セクションの側に先に当たって右カラムを消した**（`div` 101 → 63）。**対応数の検査で気づき、コミット済みだったため `git show HEAD:<path>` で復元できた。** **⇒ 同じ形が繰り返し現れるファイル（`CollapsibleFieldset` は 6 回）では、節名ではなく一意な文字列を指して編集すること。教訓 `E-225` の隣接形である。**
    13. **★索引行を「まだ無いファイル」を指した状態でコミットした**（レビュー 低-15）。Phase D で本索引行を書いた時点では、Phase B のレビュー報告書はまだ生成されていなかった。**指示書 §7.5「工程順として『まだ無い』ものを過去形で書かないこと」に触れる。** **⇒ 索引行は Phase B/C の成果物が出揃ってから書くこと。★リンク切れは検査では捕まらない**——`check-progress-log-index.sh` が見るのは「完了報告に対応する追記の欠落」であって、リンク先の実在ではないためである。
    14. **★★設計書の失効箇所は、レビューではなく「設計書を直接開いて `grep` する」ことでしか全数にならない。** `DES-005` §5.7 の失効箇所は完了報告で 0 件、レビュー（中-9）で 6 件挙がったが、**設計伝達レポートの執筆時に §5.7 を直接開いて 7 件目が見つかった**——`CHANGE-068`／`M17-01` の「メディア 3 入力欄はメモの直後に置く」（`05-screen-design.md:635`）が、**メモを節末尾へ移した開発者指示で失効していた。** **⇒ 「設計書との差異」を書く節は、記憶からの転記ではなく実物の走査で埋めること。**
    15. **★★物理キーボード入力（`M21-05`）と画面側のショートカットは、既定では衝突する。** `useKeyboardInput` は `window` の **capture 段**で `preventDefault()` するため、後から足した画面側のキーハンドラは**二重発火**するか**黙って負ける**かのどちらかになる。**⇒ 画面側にキーハンドラを足すときは `event.defaultPrevented` を必ず見ること。** 本サブは二重発火を塞いだが、**「割り当て済みのキーが勝つ」は `useKeyboardInput` の作り替えを伴うため申し送りとした**（指示書 §9.1）。 **★★2026-08-29 開発者裁定＝エディタ側は変えず、キーボードの技設定時に警告を出す**〔対象＝`Digit1`〜`Digit0` ／ `ArrowDown` `ArrowUp` ／ `Numpad1`〜`Numpad0`。**★割当は `code`、エディタのショートカットは `key` を見るため、Numpad も対象になる**〕。**★頻度は実測で二分された**——**未登録 0% ／ 英字割当ほぼ 0% ／ 数字割当なら選択肢を選ぶたび毎回**。**★危険な停止点は本サブでむしろ減っている**（起き攻めの 12 チェックボックスが roving tabindex で 3 停止へ畳まれ、23 → 15）。
    16. **★★「A をやめたら B が壊れる」という期待は、B が本当に A を見ているかを確かめてから書くこと。** 破壊確認 7（タグ欄で順送り時に候補を開くのをやめる）が空振りした。指示書は「E2E (5) とコンポーネントテストが赤くなる」と期待していたが、**E2E (5) は「タグ欄で止まらない」しか見ておらず、開くのをやめても成立する**——**むしろ開かないほうが通りやすい。** **⇒ B は A の必要条件ですらなかった。** コンポーネント側も「印が付いているか」しか見ておらず、**印を読む側を見ていなかった。** ⇒ E2E (5) へ観測を足して赤にした。**★本サブの空振りは通算 3 件**（タブ切替のアンマウント ／ 保存後の遷移の補正 ／ タグ欄で候補を開く）。**いずれも「守っているつもりの経路に、それを守るテストが 1 本も無かった」形である。**
    17. **★★破壊確認の壊し方が `vite build` を落とすと、赤の意味が確かめられない。** `false && ...` の形は TypeScript が通らず、**E2E の webServer が起動しない**（`Process from config.webServer was not able to start`）。⇒ **属性名を存在しないものへ変える**等、**ビルドが通る壊し方**を選ぶこと。
    18. **★★`<input type="number">` の `step` は「消す」と既定 1 になる。** ゲージ欄で `step={0.5}` を素直に削ると、**最もよく使う `0.5` が `stepMismatch`（ブラウザ的に不正な値）になる。** **⇒ 「刻みの制約は無い」は `step="any"` で明示する。** **★本アプリでは現時点で実害がゼロである**（`<form>` も `:invalid` のスタイルも無い）**が、将来フォームで囲んだ瞬間に黙って弾かれ始める。** しかも原因は「フォームを足した変更」に見えて追いにくい。
    19. **★★Radix の Popover を順送りから開くと、フォーカスが Portal 側へ飛んで順送りが行き止まりになる。** `PopoverContent` は `<body>` 直下に描かれるため、「このパネルの中に居るときだけ効く」ガードに掛かる。**⇒ 開いた直後に `requestAnimationFrame` でトリガへフォーカスを戻す**（Radix は effect の中で移すため、同じターンでは上書きされる）。**★E2E が実際に捕まえた**——素直に実装すると「タグ欄を開いた結果タグ欄から出られない」状態になっていた。
    20. **★「N 個ある」と書かれた列挙は、指示書でも数え直すこと**（playbook §4.40）。v1.2.0 で 2 件ずれていた——**§5.1「E2E 6 ケース」は列挙 7 件** ／ **§7.1-1「実査 12 件」は表 18 行**。**`CHANGE-136` の「3 経路」（実は 4 経路）と同じ型である。**
    21. **★実装の射程は、指示書の名指しより実物のほうが広いことがある。** §4.9 は「ゲージ 4 欄」と名指ししていたが、基本情報タブの `type="number"` は **9 欄**あった。**開発者の理由（スピナーは便利でない）は 9 欄すべてに同じだけ当てはまる。** **⇒ 名指しに従って 4 欄だけ直すと画面がまだらになる。実測して報告し、裁定を得て広げた。★あわせて 4 欄の外の `ドライブダメージ` にも `step={0.5}` が残っていた**（`VAL-C13` は刻みを見ていないので **UI だけが主張している状態**だった）。
    22. **★★「数え直す」だけでは足りない。数える源泉を間違えると同じ誤りが出る。** 実査 §3.3-17（`type=flag` の状態名の全数）で「全 11 状態中 5 件」と報告したが、**実在は 9 状態中 4 件**だった（2 回目のレビュー 中-2）。**機序＝マイグレーション SQL を静的に走査したため、後続の `000017_cleanup_ajg_seed_and_unify_ryu_move_code` が `aki` を削除していることを見落とした。** **⇒ seed データの母数は、マイグレーションを使い捨て DB へ適用してから数えること**〔`COMBOMGR_DB_PATH=.tmp-probe.db go run ./cmd/combomgr` → `sqlite3 -readonly` で照会〕。**★`grep` で数えられるのは「書かれた回数」であって「実在する数」ではない。**
    23. **★★教訓を書いただけでは守れない。** 完了報告 §14.1 に「設計書の失効箇所は、記憶からの転記ではなく実物を開いて `grep` すること」と書いた同じ報告書で、**v1.1.0 / v1.2.0 の失効箇所 5 行を取りこぼした**（2 回目のレビュー 高-1）。**`grep -n "0.5 刻み\|0.5刻み" docs/design/05-screen-design.md` を 1 回打てば出た。** **⇒ 失効箇所を挙げる節には、使った `grep` の出力そのものを添えること。** 添えれば「打っていない」が一目で分かる。
    24. **★破壊確認で塞いだ穴が「片側だけ」になっていないか確かめること。** 破壊確認 7 の空振りを受けて E2E (5) へ観測を足したが、**指示書 §5.1 はコンポーネント層にも同じ要求をしており、そちらは空のままだった**（2 回目のレビュー 中-6）。**⇒ 「どの層で書けているか」は指示書の表に書いてある。空振りを直すときは、その表の全列を見ること。**

### M24-13: 仮登録もレシピのステップ 1 本以上を要する（2026-08-29）

- **結果**: `go test ./... -count=1` **55 パッケージ ok / FAIL 0**（着手前と同じ）／ `pnpm exec vitest run` **198 files / 2166 tests passed**（着手前 2156）／ `make e2e` **215 passed / 0 failed**（着手前 208）。**マイグレ消費 0 本・新規依存 0・ブラウザストレージの新キー 0。** **★★本サブは 2 本立てである**——**`VAL-C09`＝適用範囲を広げる**（既存 1 本のガードを外すだけ。新しい VAL を作らず `VAL-D02` も 1 文字も変えていない） ／ **`VAL-S04`＝判定の位置を移す**（`D-588` で着手後に射程が広がった。`M24-11` の `ComboDuplicateAdapter` を踏襲）。**★既存データのステップ 0 本の仮登録は 0 件だった**（開発者のローカル DB で照会。コンボ総数 86）。**★破壊確認は 5 件 ＋ 自発的な 5b の計 6 件。**
- **報告**: 完了報告 `docs/progress/M24-13-completion-report.md` ／ レビュー `docs/progress/m24-13-review.md`（**重大 0 / 高 3 / 中 4 / 低 5。全 12 件を採用・不採用 0**） ／ モック `docs/progress/M24-13-mock/m24-13-save-blocked.html`
- **★横断課題**:
    1. **★★`SUPP-001` §2.1 の 2 行（`:93` / `:94`）と `REQ-001` FR305 が失効した。★指示書も `CHANGE-139` も影響先に挙げていなかった。** 挙がっていたのは `DES-006` §2.2 ／ `REQ-001` FR009 ／ `DES-005` §5.7 ／ `DES-002` §4.2 の 4 つだけである。**⇒ 「影響設計書」の欄は起票時の見込みであって全数ではない。as-built で設計書を直接 `grep` して数え直すこと**（`M24-12` 教訓 14 / 23 の再来。**★しかも本サブは 1 度取りこぼした**——走査語を「全て適用しない」「仮登録＋レシピ／空」に限ったため FR305 に当たらず、レビュー 中-1 で拾われた。**⇒ 走査語そのものを複数の言い換えで用意すること**）。
    2. **★★画面から到達できる検証エラーが 1 件も無くなった。** メモ（`maxLength=2000`）・ステップメモ（`maxLength=200`）・数値欄（`clampNumericString`）はすべて UI 側で上限が掛かっており、**残る唯一の経路だった「レシピ 0 件」を本サブが塞いだ**ためである。**⇒ `M24-04`（SM-148）／`M24-12` の「エラーの在り処をタブ見出しで示す」は、実装としては生きているが利用者が見る機会がほぼ無い。** `VAL-C02` は `field` が空で振り分け対象外（モーダルで出る）。**★E2E は `page.route` でサーバ応答を差し替える形へ替えた**（先例＝`m22-01` / `m22-02`。命題も主張も不変）。**機能そのものの位置づけは設計卓の判断が要る。**
    3. **★★「A をやめたら B が壊れる」は、B が本当に A を見ているかを確かめてから書くこと**（`M24-12` 教訓 16 の再来）。E2E の対照「警告なしで通る」が `body.warnings` を見ていたが、**同欄は `VAL-C14` 専用**であり検証 WARNING は `body.validations.issues` に入る。**⇒ 何本警告が出ても常に真になる assert だった**（レビュー 高-3）。**★直したあと、故意に `VAL-C03` を発火させて赤くなることを実測してから戻した。**
    4. **★★`BEGIN IMMEDIATE` があると「直っていなくても緑」になる**（`M24-11` の教訓がそのまま当たった）。破壊確認 5b（**束ねだけを外す**）を自発的に足したところ、**競合テストは緑のまま**で `..._SeesUncommittedSiblings` の 1 本だけが赤くなった。**⇒ `D-360`（tx を取るならその tx を読みにも使う）を守っていることを見ているのは、同一 tx 内のテスト 1 本だけである。★この 1 本を消すと、束ねが外れても誰も気づかない。**
    5. **★★`VAL-S04` は競合とは別に決定論的な穴を持っていた。** `CreateSetupInTx`（`POST /api/combos` の同梱セットプレイ）は tx を持ちながら判定が `*sql.DB` 直読みで、**同一リクエストの 2 本目が 1 本目を見られていなかった**。**⇒ 名前だけ違う同一レシピが 2 本通っていた**（`VAL-S04` は名前を見ない）。**★既存テスト 2 件がその穴に乗っていた**（`TestService_Create_WithMultipleSetups_OK` ／ `TestService_Create_BundledVerifiedConditions_PerSetup`）。**緩めずに fixture のレシピを分ける形で直した。** **★CSV 取込へは波及しない**（`CreateSetup` を 1 本ずつ呼んで個別にコミットするため、2 本目は以前から見えていた）。
    6. **★母数は「見る単位」で割れることがある。** `VAL-S04` の適用面は **判定関数の呼出元 3 ／ 入口（API ＋ CSV 取込）4** であり、followup の「3 経路」は前者としては正しい。**⇒ `M-89`（3 と書いて実は 4）の型を、数を訂正するのではなく単位を明示することで避けた。**
    7. **★★`pnpm exec tsc --noEmit -p tsconfig.json` はテストファイルを型検査しない。** 本サブで実際に取りこぼし、`tsc` が緑のまま `pnpm build` が落ちた。**`make e2e` は `pnpm build` を通るため webServer が起動せず、「赤の意味が確かめられない」状態になった**（`M24-12` 教訓 17 の隣接形）。**⇒ フロントの型検査は `pnpm build` で見ること。**
    8. **★★回していない検査の結果を完了報告へ書いた**（レビュー 高-1）。`check-progress-log-index.sh` を「違反なし」と書いたが 1 度も回しておらず、実測は `NG 1 件` だった。**★報告書 §10 の緑は、後任にとって「回した証拠」として機能する。⇒ 検査表は 1 行ずつ実際の出力から埋めること。** **★是正の記録は消さずに §10 へ残した。**
    9. **★E2E の spec ヘッダのコメントは、本文を直しても取り残される。** 「仮登録モードで保存するためステップ入力は不要」が 4 か所残り、**直後の行が `addMinimalRecipeStep` を呼んでいる**状態になっていた（レビュー 高-2）。**⇒ 本文を直したら、同じファイルのヘッダを `grep` で当たること。**
    10. **★★「失効記述の走査」は設計書だけでは足りない。実装側の *利用者に見える文字列* が残った**（2 回目のレビュー 高-A）。仮登録トグルのラベル「仮登録として保存(**★レシピ未入力**や重複コンボの登録等を許容)」が残り、**同じ画面の下で保存ボタンが `disabled` になって「レシピを 1 つ以上入力してください」と出る**——**画面が上下で正反対のことを言っていた。** **★しかもテスト 2 本が旧文字列を固定しており、後から直すと赤くなる形だった。** **★モック HTML はトグルのラベルを描いていないため、開発者の目視確認でも見えなかった。** **⇒ 失効記述の節は「設計書」「コメント」「利用者に見える文字列」の 3 面を別々に走査すること。**
    11. **★★「数値は書く前に採る」。本サブで同型を 3 度やった。** (1) 回していない検査を「違反なし」と完了報告へ書いた（1 回目 高-1） ／ (2) 取り込み後に `git diff --stat` を採り直さず、**deletions が減っているのに気づかなかった**（2 回目 低-B。古いのではなく両方向にずれていた） ／ (3) 再実行の表に実行前の見込み値を書きかけた（実測は ±0 で、書きかけの値は誤りだった）。**★報告書の数値は後任にとって「回した証拠」として機能する。**
    12. **★「唯一の観測である」と書くときは、消費側が本当にそれを見ているかを確かめること**（2 回目 中-A）。BE の `field` 書式を固定するテストを足したが、押さえたのは `VAL-C08`（**WARNING**）であり、**フロントの `countErrorsByTab` は `severity !== "error"` を捨てる**。⇒ 前方一致 `steps[` を本番で実際に通る唯一の生産者は `VAL-C12`（ERROR）だった。**★同じ書式文字列でも呼び出し箇所が別なら、片方だけ変えられる。**

### M24-09d: テスト実行基盤の高速化（2026-08-30）

- **結果**: `go test ./... -count=1` の **wall 137.2 秒 → 43.2 秒（−69%）**。**ok 55 パッケージ / FAIL 0 / skip 5 は不変で、消えたテストは 0 本**（集合差分で確認。増分は本サブが足した 4 本ちょうど）。`make e2e` **全数緑（215 件）** ／ Vitest **198 files / 2,166 tests** ／ `pnpm build` 緑。**マイグレ消費 0 本・新規依存 0・ブラウザストレージ新キー 0・`CHANGE-145` の番号は消費していない。** 方式＝**テストバイナリごとに 1 回だけマイグレーションを流し、テンプレートをメモリ上のバイト列で保持して各テストへ書き出す**（`Setup` / `SetupWithPath` の署名は不変＝呼び出し元 213 か所を 1 行も触っていない）。**除外は `internal/infra/migration` の 1 本のみで、効いていることは速度ではなく `dbtest.MigrationRunCount()` で観測する。**
- **報告**: 完了報告 `docs/progress/M24-09d-completion-report.md` ／ レビュー `docs/progress/m24-09d-review.md`（**重大 0 / 高 2 / 中 2 / 低 7。高 2・中 2・低 5 を採用、低 2 件を設計卓へ回した。不採用の「高」は 0 件**）
- **★横断課題**:
    1. **★★`DES-002` §11.3 の契約 (4)「★E2E は CI に載せない。★否定形で書いておかないと、次の担当が再実行で緑にして載せる」が as-built で失効した。** 本サブは nightly へ E2E job を載せている。**★`CHANGE-145` の影響設計書欄は `SUPP-001` §5.5 / §4.5 のみで `DES-002` を含まず、起票時に誰も参照していなかった**——**契約自身が予告していた事態が、契約を読まないまま起きた形である。** 失効箇所は実査で 3 か所（`02-architecture.md:1168` の契約 (4) ／ `:1153` の表の「nightly クロスビルド」行 ／ `:1189` の「CI は本フェーズでは構築せずローカル実行」）。**⇒ 設計卓の手番**（`M24-13` 横断課題 1 と同型＝「影響設計書」の欄は起票時の見込みであって全数ではない）。
    2. **★★`M24-13` 横断課題 7 の「`pnpm exec tsc --noEmit -p tsconfig.json` はテストファイルを型検査しない」が再現しなかった。** 4 通りの実験（`src/` 配下のテスト ／ `web/e2e/` の spec ／ `tsc -b` ／ `tsbuildinfo` の有無）で**両経路の守備範囲は同一**であり、外れているのは **`web/e2e/`（spec 58 本）と `playwright.config.ts`** である（`tsconfig.json` の `include` が `["src","vite.config.ts"]`＝`SUPP-001` §4.5 の「積み残し」そのもの）。**⇒ `web/CLAUDE.md` §3 には実測のほうを書いた。** followup `§AR` の `tsc-noemit-excludes-test-files` の記述は旧のまま残っており、**設計卓の手番**。
    3. **★これ以上の `go test` の短縮は `internal/infra/migration` に手を入れない限り得られない。** 導入後の wall 43.2 秒のうち **37.6 秒が同パッケージ**であり、その 99 テスト中 **97 本が自前で `migration.Run` を呼ぶ**（`dbtest.Setup` を使うのは 2 本だけ）。**⇒ 本サブのスコープ外（§1.6-3）。やるなら別サブの規模になる。**
    4. **★★nightly の `e2e` job は、マージ前に CI 実機で観測済みである**（2026-08-30・開発者が本ブランチで手動起動。**緑 / 215 passed / failed 0 / flaky 0 / ランナー 2 コアで 335 秒**）。**★件数がローカルと一致した（215）ことが、job の緑よりも強い根拠である**——「緑だが 1 件も走っていない」（`E-125`）が排除されたため。**⇒ `CHANGE-145` §2.2 の条件「§4.3 が成立した場合のみ `SUPP-001` §4.5 を反映」は満たされた。設計卓の反映対象である。** **★残るのは 2 つ**——(a) 先回りした手当て 2 件〔`Warm Go build cache` ／ `playwright install --with-deps`〕**が必要だったかは切り分けていない**（外すなら実測すること） ／ (b) **破壊確認 4 を「本物」で採るかは未了**（製造セッションからは `mcp__*` と `gh` が deny のため起動できず、ローカルで job の打つシェル構文を回す代替に留めた。未検証のまま残るのは GitHub 自身の step 失敗の契約だけである）。**★あわせて devContainer での `make e2e-only` も実測済み**（`Using preinstalled Chromium: /usr/bin/chromium`）。**⇒ クラウド／devContainer／CI の 3 環境すべてで `PW_EXECUTABLE_PATH` の解決経路が通った。**
    5. **★除外（`internal/infra/migration`）は、現時点では既存テストの結果を 1 本も変えていない。** 破壊確認 2 で除外を外しても、赤くなったのは本サブが足した観測 1 本だけで既存 99 テストは全緑、所要も 0.9 秒しか変わらない。**残す判断とその根拠 3 件は完了報告 §9 にある。⇒ `CHANGE-145` を as-built へ合わせるとき、この事実を落とさないこと。**
    6. **★ワークフロー名を `Nightly cross-build` → `Nightly` へ変えた**（job が 2 本になったため）。`README.md` 3 か所を追随済み。**必須 check ではないため PR への影響は無い。**
### M24-05: セットプレイ導線・紐付け UI 統合（2026-08-30）

- **結果**: `go test ./... -count=1` **全パッケージ ok**（着手前と同じ。`internal/` / `cmd/` / `migrations/` の差分 **0**）／ `cd web && pnpm test` **199 files / 2192 tests passed**（着手前 198 / 2166）／ `make e2e` **222 passed**（着手前 215）。**マイグレ消費 0 本〔次は `000080`〕・新規依存 0・ブラウザストレージ新キー 0・スキーマ変更なし。** **★★核心＝`CO-002` は「役割が被っている」ことを API・SQL・react-query の `queryKey` まで下りて実測してから消した**（両者は同一エンドポイント・同一 SQL・同一キャッシュだった＝指示書 §3.3-2 のゲート）。**★候補 0 件でもセクションを出す**（`D-588`）。**★`SM-088` は既に成立しており実装していない**——規則の実測値は **ja `"{{move}} 持続{{n}}F目重ね"`** で、**設計卓の暫定案 `{attack_type}・{最後の技}` とは一致しない**。**★`SM-146` は射程外であり 1 行も触れていない。** **★破壊確認 3 件。**
- **報告**: 完了報告 `docs/progress/M24-05-completion-report.md` ／ レビュー `docs/progress/m24-05-review.md`（**重大 0 / 高 4 / 中 8 / 低 5。採用 15 件・不採用 2 件〔いずれも設計卓の手番であり製造が触れないもの〕**） ／ モック `docs/progress/M24-05-mock/m24-05-link-ui.html` ／ 設計伝達レポート `docs/handover/design-reports/20260830-m24-05-design-exceptions.md`
- **★横断課題**:
    1. **★★開発者から新規の要求が出た**——**「編集については、KA入力して既存セットプレイを検索して紐づけるような形にしたい」**（逐語）。**⇒ コンボ登録・編集エディタ側の `SetupSelectorModal` は本サブでは消していない**（代替の形がまだ無く、消すと登録中に既存セットプレイを紐付ける手段がゼロになるため。**母集団も詳細画面側とは別で、「当該コンボ未紐付け」条件が効かない**）。**★新機能として起票が要る。`DES-002` §4.2 の経路が要る見込み。**
    2. **★★チェックリスト v1.0.0 が指示書 v1.1.0 と食い違ったまま残っている。** 実査件数（12 → 正 9）／ E2E ケース数（4 → 正 3）／ 破壊確認件数（5 → 正 3）／ 参照先 `§3.3-4` `-5` `-10` と `§7.1-8` が v1.1.0 に存在しない。**★`check-instruction-format.sh` は指示書内の版数一致しか見ておらず、この版ずれを緑のまま通す。** **⇒ 改版は設計卓の手番。検査への追加も検討されたい。**
    3. **★★`SM-052` の実体は指示書の見立てと違った。** 指示書 §4.2 と `CHANGE-140` §2.2 は「`RecipeText` へ通せば解ける」としていたが、実体は **modifiers 要約表示の 2 重実装**（flags を内部コードのまま出す・notes を本文ごと行内展開する・型だけのステップで主ラベルと同じ情報を内部コードで二重に出す等 5 点）。**⇒ 共通部品 `ModifiersSummary` へ寄せて解決した。★症状の記述と機序は別に確かめること。**
    4. **★★`internal/service/setup` に記述と実装の食い違いがある**（本サブでは触っていない）。`validate.go` のコメントは「レシピ未変更でも実行する」だが、呼び手は `if input.Steps != nil` の内側でしか `ValidateSetupUpdate` を呼ばない。**⇒ `steps` 抜きで `name: ""` を `PATCH` すると `VAL-S06` が走らない**（画面からは踏めない）。**レビューも独立に追試して事実を確認済み。★割付先の判断が要る。**
    5. **★記録の訂正 2 件**——**離脱ガード 3 フックの出所は `M24-12` ではなく `M24-04`(CO-003)**（指示書 §3.3-11 と followup `setup-editor-not-on-shared-editor-parts` の記述が誤り。`M24-12` は `SetupEditorPage.tsx` を 1 度も変更していない）／ **followup `setup-recipe-display-not-through-shared-component` の「5 か所」は実測 12 か所**（`SetupRegistrationSection` が漏れていた。**信じていれば 1 か所取り残していた**）。
    6. **★★射程を削ると、その項目に紐づく観測も一緒に消える。** チェックリスト §8 が最大の危険 2 件のうち 1 件に挙げた「入力済みの名前を上書きしない」は、指示書 v1.1.0 が破壊確認 5 を落とした結果、**どの層にも観測が無くなっていた**（レビュー 中-4 で発覚し、本サブで 1 ケース足した）。**⇒ 射程を動かしたら、その射程が守っていた観測を数え直すこと。**
    7. **★コピー直後にレシピを変えずに保存すると `VAL-S04` で止まる**（コピー先の親に同一レシピが既に紐付いているため）。**仕様どおりの挙動であり、memo の「途中までレシピが同じ場合がある」とも整合するが、`DES-005` §5.9 へ 1 行残さないと後任が「コピーが壊れている」と起票する。** E2E に対照ケースとして固定した。
    8. **★★開発者の実機確認（2026-08-30）で 2 件出た。** **(1)** **`DES-005` §5.4 の「通常は末尾省略、トグルで全文表示モードへ切替」というモデルが、コンボ詳細では成立していない**——同面だけ `compactClassName` が `whitespace-pre-wrap break-words` で幅の制約を持たないため、**OFF でも全文が読める**。⇒ トグルが実際に切り替えているのは「ステップごとの改行＋連番」であり、ラベル「レシピ全文表示」が機能を表していない。**★`M24-03` / `CHANGE-134` 由来であり `M24-05` は挙動を変えていない**（`RecipeText.tsx` の差分はコメントのみ）。**★語彙は `DES-005` §5.4 に記録されているため、直すなら語彙ごと決め直す必要がある**（設計伝達レポート §4-10 へ申し送り）。 **(2)** **★★製造の説明が不正確で、開発者の検証を妨げた**——`SM-052` の変更点を「中身が空でも灰バッジが残っていた」と書いたが、**完全に空の修飾は画面操作では作れない**（`ModifiersEditor` が中身ゼロなら `undefined` を返す）。実際に見えていたのは**型だけのステップで主ラベルの日本語と同じ情報が内部コードで二重に出ていた**状態だった。開発者の回答は「空のときの変更前後は何のことか分からず検証できず」。**⇒ 変更点を説明するときは「その状態を画面操作で作れるか」を確かめてから書くこと。★誤記は 7 か所へ複製されており、全数を訂正した。**

### M24-06: 取込・出力の UX（2026-08-30）

- **結果**: `go test ./... -count=1` **全パッケージ ok**（`internal/` / `cmd/` / `migrations/` の差分 **0**）／ `cd web && pnpm test` **全数緑（202 files / 2246 tests）**／ `cd web && pnpm build` 緑 ／ `make e2e` **全数緑（226 件）**。**マイグレ消費 0 本〔次は `000080`〕・新規依存 0・ブラウザストレージ新キー 0・スキーマ変更なし。** **★★核心＝`/export/combo` を廃止した**——実態確認で「しかできないこと」が **4 件／母数 12** 見つかったため**停止して開発者の判断を仰ぎ**（指示書 §11 確認事項 2）、**逐語「廃止する (memo の方向)」**を得た。判断材料は「アプリ内バックアップは未実装だが DB ファイルのコピーが成立している」「CSV は **1000 件で静かに打ち切られる**ためバックアップとして成立していない」。**★`SM-071` は FE で除外し BE は弾かない**〔API 直叩きでは入る。不変条件ではない〕。**★`SM-075` の自動命名は外側だけ。ZIP 内のエントリ名は `combos.csv` / `setups.csv` のまま固定。** **★`CO-023` は着手時点で既に入っており実装していない**〔成立をテストで固定〕。**★`SM-110` は 1 語も変えていない**〔候補 20 語を `M24-07` へ渡す〕。**★破壊確認 5 件 ＋ 追加 1 件。**
- **報告**: 完了報告 `docs/progress/M24-06-completion-report.md` ／ レビュー `docs/progress/m24-06-review.md` ／ モック `docs/progress/M24-06-mock/m24-06-import-export-ux.html` ／ 設計伝達レポート `docs/handover/design-reports/20260830-m24-06-design-exceptions.md`
- **★横断課題**:
    1. **★★`DES-006` の節番号が 3 文書で誤っている。** 指示書 v1.2.0・チェックリスト v1.2.0・`CHANGE-144` v1.2.0 が一貫して「`DES-006` §5（取込 VAL）」と書くが、**§5 はタグ編集**であり取込 VAL（`VAL-I01`〜`I10`）は **§6** である。**⇒ §6 を正として作業した。3 文書とも設計卓の手番。**
    2. **★★ZIP エントリ名の定数が 2 パッケージに独立して定義されている。** `internal/service/comboio/types.go:11-13`（export 側）と `internal/api/comboio/handler.go:42-43`（import 側）。**片方だけ変えれば Go テストも E2E も赤くなるが、両方を同時に変えると緑のまま `DES-002` §7.6 の往復対称が壊れる。** 一本化は `internal/` に触るため本サブでは行っていない。**⇒ 割付の判断が要る。**
    3. **★★E2E だけでは「ファイル名が衝突しないこと」を決定的に検出できない**（破壊確認 4b で判明）。2 回の出力が同じ秒に落ちたときだけ衝突するため、retry が秒をまたぐと緑になる。**決定的に守っているのはクロックを注入した純粋関数テストである。⇒ 「時刻に依存する性質」は E2E ではなく純粋関数側へ観測を置くこと。**
    4. **★★計測器を取り違えかけた（`D-570` の再来）。** `make e2e` 前のポート確認に使う `ss` も `netstat` も**本環境に存在せず**、`(ss || netstat) | grep ... || echo "空き"` が**常に「空き」と答える**。**⇒ 対照実験（既知の listener を立てて USED と答えるか）を通してから使うこと。** 本サブは python の `connect_ex` で代替した。**★指示書の §7.2 が例示しているコマンドがこの形であるため、他サブでも同じ空振りが起きうる。**
    5. **★破壊確認は「単純な早期 return」では作れない場合がある。** `noUnusedParameters` / `TS18047` でビルドが落ち、**「テストが赤い」ではなく「起動しない」**になる（`make e2e` は `pnpm build` を通るため webServer が上がらない）。**⇒ 引数を使ったまま結果を捨てる／条件を never true にする形で壊すこと**（`M24-05` の記録が役に立った）。
    6. **★CSV エクスポートの 1000 件の静かな打ち切り**（`export.go:28-32`。利用者へ通知しない）と、**アプリ内バックアップ／リストアが未実装のまま `disabled` で画面に出ていること**（`SettingsSectionData.tsx:22-45`）。**どちらも `/export/combo` の廃止判断の前提になった事実**であり、`FR401` の「バックアップ用途」との齟齬として記録する。本サブの射程外。
    7. **★`CO-023`（`G-15`）は閉じきっていない。** (a) の router 層リファクタと (b) の「候補:」先頭提示は本サブの射程外。**⇒ followup を閉じるかは設計卓の判断。**
    8. **★★`FR401` の見直しを開発者が指示した**（2026-08-30・実機確認 3 件の通過後）。**★案の正本は設計伝達レポート §4.1**（before / after の逐語つき）。**★構造＝`REQ-001` で「バックアップ」に触れるのは `FR401` の括弧書き 1 か所だけであり、バックアップの機能要件は存在しない。** 実機構（`VACUUM INTO` スナップショット 10 世代・手動バックアップ／リストア・`VAL-B01`〜`B03`）は **`NFR201` 由来で `DES-002` §6.3 ／ `DES-006` §8 に設計だけが先行**している。**⇒ `FR401` の語が別の責務を肩代わりしている。★設計書の編集は設計卓の手番であり、製造は 1 文字も触れていない。**

### M24-07: 用語・i18n・内部値露出の最終 sweep（2026-08-30）

- **結果**: `go test ./... -count=1` **全 55 パッケージ ok** ／ `cd web && pnpm test` **205 files / 2278 tests 全数緑**（着手前 202 / 2244 ＝ **増加のみ・1 本も減らしていない** ） ／ `pnpm build` 緑 ／ `make e2e` **226 passed（着手前基準値 226 と同一セッション内の背中合わせで一致）**。**マイグレ消費 0 本〔次は `000080`〕・新規依存 0・ブラウザストレージ新キー 0・`CHANGE-147` の番号は製造が消費していない。** **★★核心＝「CSV 列名の契約を守る観測が PR チェック側に存在しなかった」**——既存の Go 往復テストは `ExportCSV` と `ParseAndValidate` が同じ定数を読むため**列名を変えても緑のまま通り**、検出できるのは nightly の E2E だけだった（破壊確認 3 で実証）。⇒ PR で必ず走る側へ列名契約テストを新設。 **★★指示書 §4.2 と §2.3 が正面から衝突していた**——共有ラベル定数を i18n 化すると全面直書きの 3 画面が「1 画面で 2 系統混在」になる。⇒ 停止して開発者へ確認し**案 A** （`ja.json` から導出）の裁定を得た。 **★i18n 化: タグ管理 7 部品 / セットプレイ編集 3 面 / 仮想コントローラ 70 本。ハードコード日本語は 143 ファイル 1,862 行 → 122 ファイル 1,409 行。** **★`SM-016` の単位語は開発者判断で見送り**（影響箇所が多く手動確認の手間が大きい）。調査結果のみ完了報告 §6 へ記録。
- **報告**: 完了報告 `docs/progress/M24-07-completion-report.md` ／ モック `docs/progress/M24-07-mock/m24-07-step-vocabulary.html` ／ レビュー `docs/progress/m24-07-review.md`（**高 4 件・中 6 件・低 4 件・質問 4 件。採否は 高 4/4 採用・中 6/6 採用・低 4/4 採用＝全 14 件採用。★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 1 回で完了**。取り込み結果は同ファイル末尾の「## 取り込み結果（自動トリアージ）」）
- **★★レビュー取り込みで判明したこと（横断で効く）**:
    - **「失効記述を是正する」作業にも母数の数え直しが要る。** 本サブは commit `2c0e4eb` で「失効記述『4 面』を『5 面』へ是正」とし、**コミットメッセージ自身が「この型の失効はテスト・lint・型検査のいずれでも検出できないため『高』として扱う」と書きながら、数え直さずに 3 か所だけ直した**。実測は **28 行**が失効したままで、**是正したファイル自身の中に 4 行**と**トグル部品の冒頭の名指し列挙**が残っていた。⇒ **是正後は「N を書かず列挙で持つ」形に寄せた**（数だけを書くと面が増えたときに同じ失効が起きる）。
    - **★★「テストが緑」が根拠にならない第 3 の場面が実在した。** `labelFor` の第 1 引数の意味が「値→ラベル」から「値→i18n キー」へ変わったのに呼び出し側 5 か所が旧のまま残り、**`jaLabel` の「引けなければキーをそのまま返す」フォールバックに偶然救われて緑**だった。型も両方 `Record<string,string>` で効かず、既存テストが**誤用のほうを正しい使い方として固定**していた。⇒ テンプレートリテラル型（i18n キーは必ずドットを含む）で分け、**コンパイルで止まる**ようにした。
    - **★辞書だけを走査するテストでは「コードが合成した文字列」を守れない。** en.json に日本語が無くても、`okiTechAndGaugeLabel` が区切り `・`（U+30FB）を直書きしていたため英語 UI に和文の中黒が出ていた。⇒ **合成後の文字列を走査する観測**を新設（`composed-en.test.ts`）。同型の穴として、統一した語の再発ガードも**辞書だけでは効かない**ことが実測で判明した（`取込` は ja.json に **0 件**で、取込まわりの画面は全面直書き）⇒ `retired-words.test.ts` は `web/src` の実装ファイルも走査する。
    - **★UI の要素を分割すると、それに依存していた E2E が静かに壊れうる。** 帰属ラベルをバッジへ揃えて技名が単独 `span` になった結果、1 手コンボでレシピ文字列と**完全一致で衝突**し `m18-03a-punish-mylist.spec.ts` が strict mode 違反で赤くなった。同 spec は「連結文字列だから完全一致では当たらない」という**偶然の前提**に依存していた。⇒ セレクタを緩めるのではなく、実装側に `data-testid` を足して名乗らせた。
- **★★開発者の実機確認（2026-08-30・レビュー取り込み後）**: **A-1〜A-4 は通過**（英語 UI の技ボタン二重ラベル解消・起き攻めラベルのスラッシュ区切り・キャラ名と並べ替えの同時切替・タグ管理／ 日本語 UI の語彙 3 件 ／ 製造の裁量 2 件の承認）。**⇒ 英語 UI は実装もレビューも実物を見ておらず、本サブの目的の半分が未検証のまま手交されるところだった**（レビュー §制約事項の逐語＝「静的読解による判定であり、実機での確認はしていない」）。**★見つかった 2 面**＝`/setups/:id`（`SetupBasicInfoForm` 8 行 ＋ `SetupRecipeEditor` 10 行が日本語）／ `/punish/search`（`CharacterSelector` のプルダウン内だけ英語）。**★どちらも本サブが作った回帰ではない**——着手前の実測で `SetupEditorPage` も `CharacterSelector` も既に `useTranslation` を持っており、**混在は元から在って、本サブが深めた**。**⇒ 開発者判断＝直さない**（逐語＝「まずはリリースなのでいったんはこれぐらいでいいかと思っています」）。理由＝回帰でない／en 全体が未完成（122 ファイル 1,409 行・`useTranslation` 0 の面が 20 面中 7 面）で 2 面直しても en はリリースできない／部分是正は再確認の往復を招く。**代案 2 件**（`/setups/:id` を閉じる 18 語 ／ `CharacterSelector` に `locale` を渡して 5 面のキャラ名を日本語へ戻す 25 行）**は `CO-026` の候補として設計卓へ送った**。詳細は完了報告 §5.4。
- **★★教訓（横断で効く・レビューも本サブも見落とした型）**: **共有部品を i18n 化すると、消費側の面の数だけ混在が生まれる。** `CharacterSelector` は **`useTranslation` 0 の全面直書き画面 5 つ**（`PunishSearchPage` / `PunishListPage` / `PresetEditPage` / `MovesEditGridPage` / `IntakeHelperPage`）に埋まっており、工程 10 で**キャラ名＝画面で最も目に入る要素**がロケール従属になったため、混在が一気に見えるようになった。**★これは工程 3 で 1 度検出した型そのものである**——`TagSelector` を `t()` で i18n 化した際、唯一の消費者が全面直書きだと気付いて `jaLabel` へ差し替えた（案 A）。**同じ問いを `CharacterSelector`（消費側 12 面）へ向けていれば実機確認の前に見つかっていた。** **★レビュー 中-5 も見落としている**——完了報告の残存一覧を**行数順**で読んだため、10 行しかない `PunishSearchPage` が埋もれた。**⇒ 共有部品を i18n 化したら、消費側の面を全数挙げて「その面は i18n 側か直書き側か」を 1 件ずつ判定する。部品の側だけを見ても混在は見えない。**
- **★横断課題**:
    1. **★★`DES-002` §7.6 の往復契約に観測の穴があった。** 往復テストは列名の契約を守らない（両側が同じ定数を読むため対称に変わる）。本サブで PR チェック側へ観測を足したが、**§7.6 本文にその旨を 1 行残すかは設計卓の判断**。
    2. **★★共有ラベル定数の i18n 化は「1 画面で 2 系統混在」を誘発する。** 消費側に `useTranslation` 0 の画面が 3 つある（`ComboEditorBasicFields` 236 行 / `PunishList` 60 行 / `export-model.ts` 34 行）。案 A で回避したが、**これらの面ごとの i18n 化が済むまで同じ衝突が再発する**。
    3. **`CO-026`（英語ロケール整備）は閉じていない。** 残存 122 ファイル / 1,409 行。上位は `IntakeHelperPage`(115) / `ComboEditor`(91) / `ComboEditorBasicFields`(86) / `intake/prompt.ts`(71) / `ComboImportPage`(63)。
    4. **地上ダッシュの表示語が 2 系統**（ボタン「前方ステップ」＝正 ／ `alias_text`「前ダッシュ」＝誤）。**`M24-08` へ送った**（**D-615**）。
    5. **★`SM-008` は既に実現済みだった**（`link` → 「目押し」）。ledger の「未対応」は失効。残るのは内部値 `link` が URL と目押しの両方で使われている点のみ。
    6. **★`RecipeText` の `compactClassName` は prop 契約（幅制御クラス）と実際に渡している値（折返し制御クラス）が矛盾している**（詳細面のみ）。`truncate` と同時適用される。**本サブでは直していない**（`CHANGE-147` 案 B を採らないため）。
    7. **★指示書・ledger の失効した母数 2 件**——locale は「23 / 487」ではなく実測 **26 / 607**（着手前）。followup は「§AS 2 件」ではなく **§AS 4 ＋ §AT 1**。
    8. **★`features/combo/labels.ts` とフィルタ定数で `normal` / `counter` が割れたまま**（「通常」vs「通常ヒット」等）。エディタを触らずには畳めない。
    9. **★★画面名の改名が `DES-005` へ届いていない**（レビュー 高-3）。画面14「インポート(CSV)」→**「取込(CSV)」**、画面19「取込ヘルパー」→**「引っ越し取込」**。`DES-005` の画面一覧 row 19 ／ §5.19 見出し ／ §5.14 の連携口記述が旧名のまま。**⇒ 設計卓の手番**（コード内コメント 14 か所は本サブで改名済み）。**★`playbook` §4.44「影響設計書の欄は起票時の見込みであって全数ではない」の実例である。**
    10. **★指示書 §4.8「並び順を勝手に変えないこと」が正本を圧縮しすぎている**（レビュー 中-3）。正本の followup は「ラベルの i18n が実現したときに並べ替えのキーも `name_en` へ揃えること。★片方だけ変えないこと」であり、as-built はそちらと整合する。**指示書の 1 行だけを読むと「禁じられた並び替えを勝手にやった」と読める**（実際にレビューで一度そう判定されかけた）。
    11. **★E2E の基準値と確定実行は「実行したコマンド行」ごと報告へ貼る**（レビュー 質問-1 / 質問-2）。本サブは結果の要約だけを書いたため、**レビュー側から「パイプで切り詰めていないか」を判定できなかった**（`D-599` / `D-600` を守った証拠にならない）。次サブ以降の作法とする。

---

### M24-08: `queryKey` の統一 ＋ M24 の繰越 4 件（2026-08-30）

- **結果**: `go test ./... -count=1` **exit 0** ／ `gofmt -l .` **0 件** ／ `cd web && pnpm test` **210 files / 2328 tests 全数緑**（着手前 207 / 2291 ＝ **増加のみ・1 本も減らしていない**） ／ `pnpm build` 緑 ／ `make e2e` **226 passed（第 1 部完了時点 4.1m ／ 全体完了時点 3.7m。どちらも絞っていない）**。**マイグレ `000080` を 1 本消費〔次は `000081`〕・新規依存 0・ブラウザストレージ新キー 0・`CHANGE-148` の番号は製造が消費していない。** **★★核心 1 ＝「`alias_text` を直しても直せる経路が存在しなかった」**——起動時の自動再構築は無く、`DES-005` §5.16 の「レシピキャッシュ再構築」ボタンは `disabled` の未実装で対応 API も無く、`official_ja_move` は組み込みのため `PUT` が 403 でエイリアス更新経由の再計算にも乗らない。**⇒ §9.1-3 の分岐が成立し、手を止めて開発者へ報告。再構築ボタンを実装する裁定を得た**〔設定＝全プリセット ／ プリセット編集＝その 1 枚。**`internal/service/notation/` と `internal/service/preset/` は 1 行も触っていない**＝契約 F-1〕。 **★★核心 2 ＝「invalidate が当たることを守る観測が 3.4% しか無かった」**——本番 58 件の `invalidateQueries` のうち **39 件が前方一致に依存**し、`exact`/`predicate` は 0 件。当たりを観測していたのは 2/58 で、**前方一致依存 39 件を守る E2E は 0 件**だった。**破壊確認 2' で実証**＝query 側だけをずらすと**既存 2294 テストも型検査も緑のまま**で、本サブが足した観測だけが検出する。 **★契約 F-2 は「モデルの契約であって表記法の凍結ではない」で確定**（実査 21 箇所中リテラル説を支持する記述 0 件。§4.1.1 の裁定＝`D-619` と食い違わず、止めていない）。 **★あわせて `DES-002` §11.3 契約 2 の既存の違反 1 件を是正**（`web-test` の `tee` に `pipefail` が無く、**Vitest の失敗が PR を止めていなかった**。実測＝pipefail なし exit 0 ／ あり exit 1）。
- **報告**: 完了報告 `docs/progress/M24-08-completion-report.md` ／ レビュー `docs/progress/m24-08-review.md`（**高 5 件・中 6 件・低 6 件。採否は 高 5/5 採用・中 6/6 採用・低 4/6 採用**〔不採用 2 件はいずれも理由付き＝テストの流儀 ／ `CO-026` の手番〕。**★「高」指摘の不採用は 0 件＝開発者エスカレーションの発火なし。往復 1 回で完了**。取り込み結果は同ファイル末尾の「## 取り込み結果（自動トリアージ）」）
- **★横断課題**:
    1. **★★`D-415`「差分の自動提示は作らない」（2026-08-16）の射程が未確定。** 同裁定は編集競合（`FR501`）の文脈だが、文面は「コンボの差分提示」一般を否定する形で書かれている（`DES-005` §5.7 の近接）。本サブは `SM-068`（重複＝`VAL-C02`）を別物として扱い差分表示を実装した〔根拠＝`D-415` の理由は「ステップの配列の対応付けに専用の比較 UI が要る」であり、**本サブはステップを比較していない**。判定キーとレシピは一致が確定しているため比較対象は非キーのスカラー 7 項目だけである〕。**⇒ この読み方でよいか設計卓の判定が要る。**
    2. **★★指示書・先行資料の失効した母数 5 件。** (a) `queryKey` は「84 箇所 / 39 ファイル」ではなく **92 / 43**〔キーを持つ本番サイトは 96 / 44〕 ／ (b) **`code-facts.md` §2-2 は現物では 72 行**であり、指示書と followup が引く「64」は現在のファイルと一致しない ／ (c) followup の「取りこぼし 20 箇所」の内訳（15＋2）は **17 で合わない** ／ (d) `alias_text` の対象は **38 行**（19 キャラ × 2 code。投入元 5 マイグレ） ／ (e) `labels.ts:5-13` の「マップ 2 本」は **実測 3 系統**（`PunishList.tsx:339` の JSX 直書きが数えられていなかった）。**⇒ ledger と `code-facts` 側の是正は設計卓の手番。**
    3. **★followup `combo-labels-normal-counter-split` の前提が失効していた。** 「`ComboEditorBasicFields` 236 行の直書きを触らずには畳めない」とあるが、**同ファイルは実測 910 行で直書きは無く** `labels.ts` の `HIT_TYPE_OPTIONS` を import している。**⇒ 開発者裁定で「通常／カウンター」へ寄せ、3 系統とも畳んで解消した。**
    4. **★★「既存の再構築機構に任せる」という前提を持つ指示は、その機構の実在を実査で確かめること。** 指示書 §4.3 と `CHANGE-148` §4 はどちらも `DES-005` §5.16 のボタンへ委ねていたが、**そのボタンは `disabled` の未実装だった**。**★設計書に書かれていることと、実装されていることは別である**——`DES-005` §5.16 に記述が在ったために、設計卓も指示書も「在る」と読んだ。
    5. **★`queryKey` の平坦化を完了させるには挙動の変更が要る箇所が 3 件残っている**（`tags` の `partialDeepEqual` 依存 ／ `setupCandidates` の同一ルート共有 ／ `combo.recipe` の前方一致依存＝契約 F-2 の FE 側の実体）。**本サブは値を動かさずファクトリへ写し、理由を逐語で残した。** 平坦化したいなら挙動変更として別途起票が要る。
    6. **★マイグレの連番**: `000080` を消費した。**次に払い出す番号は `000081`**。ボード §2.2 の更新は設計卓の手番。
    7. **★★レビューが見つけた「空振りしていた観測」1 件**（中-2）——`recipe_cache` をマイグレが書かないことを見るガードが、**新規 DB にコンボが 1 件も無いため何を壊しても緑で通る**形だった。**⇒ 「テストが在る」と「テストが効いている」は別である。** 取り込みで実効化し、破壊確認まで行った。**★同型は `M24-07` の `toContain("ステップ")` でも起きている**（部分文字列で緑のまま通る）。
    8. **★★import 順の規約に機械検査が無い。** 本サブは自動挿入の副作用で **27 ファイルを規約外にしたまま気づかず**、レビューで指摘されて戻した（同一分類器で 21 → 48 → 21）。**規約が存在するのに検査が無い領域では、一括変換が静かに規約を壊す。** `eslint-plugin-import` の `import/order` をベースライン付きで入れるかは設計卓・開発者の判断。
    9. **★削除した識別子を名指しする資料が 2 か所ある**（高-4）——`DES-005` §5.16 の `USERS_KEY` 参照（**設計卓の手番**）と `code-facts.md` §2-2 の const 定義 6 件（**`/regen_code_facts` で再生成できる**）。
    10. **★`DES-005` §5.16 の「進捗表示付き、中断耐性あり」は未達のまま**（高-2）。再構築ボタンは実装したが、進捗表示も中断耐性も持たない。**設計卓が as-built で節を直すか followup を立てる手番。**
    11. **★★実機確認（2026-08-30・開発者）で確認 1 が通った**——**既存 DB の古い表記が再構築で直ることを実機で確認した**。**本サブで唯一「自動テストが原理的に届かない」主張であり、E2E も Go テストも構造上そこへ到達できない**〔E2E は使い捨て DB で stale cache が発生しえず、Go テストは「stale のまま残ること」までしか見ない〕。**⇒ 実機確認を挟まなければ、本サブの目的が未検証のまま手交されていた**（`M24-07` が記録した型と同じ）。
    12. **★★実機確認で `trash-bulk-permanent-delete-reason-hidden` を踏み、開発者判断を更新して前倒し是正した**〔割付は `M23-CLOSE`、状態は「未着手（2026-08-23『申し送りで構わない』）」だった〕。**★本サブ由来ではない**——`TrashSetupList` / `TrashBulkActions` を 1 行も触っておらず、復元は動き、症状も followup の逐語と一致した。**★それでも直したのは、開発者が実機で「セットプレイの削除が一切できない」と読んだためである**。**⇒ 「申し送りで構わない」という判断は、その項目を実際に踏むまでの暫定である**——**踏んだ人が居た時点で判断は更新されうる。followup の状態欄はそれを書ける形になっている。**
    13. **★解消したのは 3 つの欠落のうち 2 つである**〔理由 ／ 参照元コンボの列挙〕。**残る「紐付け解除の導線」は行部品との重複を避けるため共通化のリファクタを伴い、別サブの量として `M23-CLOSE` に残した。****★「一部解消」を状態として書けることが効いた**——全か無かで書くと、次の担当は「未着手」と読んで 3 つとも作り直す。
    14. **★★手交後に見つかった 1 件＝`web test (Vitest)` の summary が件数を 1 度も記録できていなかった**（`M24-09a` の新設以来。**本サブが作った回帰ではない**）。**根因＝`CI=true` では Vitest が色を付けるため〔picocolors は TTY ではなく `CI` を見る〕、`tee` したログの行頭がエスケープになり、行頭アンカーの `grep` が 1 件も当たらない。** **★job は緑・他の行は埋まる・テストも実際に走るため、空欄 1 つでは異常に見えなかった。** **⇒ 見つかったのは、開発者が手動起動の summary を人の目で読んだときである。** 是正は 2 段〔ANSI を落としてから抽出 ／ 空のときは `**行が無い(読めなかった)**` を出す〕で、**合否を決める `pnpm test` step には触っていない**。**★後者は `nightly-crossbuild.yml` の E2E summary が最初から持っていた形である——先例が同じリポジトリに在ったのに揃っていなかった。** **★★「テストが在る」と「効いている」は別（項 7）の、観測そのものへ向けた形である＝観測の観測が無かった。** コミット `0ebb4b4`。設計伝達レポート §1-7 で設計卓へ伝達済み。

### improve-02: 改善レーン 第 2 束（フェーズ3 → フェーズ4 の境界）（2026-09-01）

- **結果**: 6 作業すべて実施。**新設検査 1 本**（`check-import-order.sh`・ベースライン 101）／**是正 2 本**（`check-progress-log-index.sh` の偽陰性 ／ `generate-code-facts.sh` の抽出）／**派生資料 4 本すべて ✅ 最新へ**（`code-facts` 16% ／ `docs-map` 10% ／ `custom-commands` 12% → 0）／`progress-summary` の 2 MS 遅れを解消（§25 M23・§26 M24）。**CHANGE 消費 0・マイグレ消費 0・新規依存 0。** 常設検査 11 本すべて緑、破壊確認 3 件。
- **報告**: 完了報告 `docs/progress/improve-02-completion-report.md` ／ レビュー `docs/progress/improve-02-review.md`（**クリーンルーム・fresh subagent**。**方針は第 1 束に合わせ「完了報告の数字を一切採用せず全数を回し直す」**）
- **★横断課題**:
    1. **★★`D-510` は誤帰属だった。** 「`implement_plan_full` の Phase 順が誤っており Phase D を Phase C の後へ移すのが最小の是正」と認定されていたが、**`git show` で遡ると Phase 順は到達可能な最古のリビジョン（2026-08-22＝浅いクローンの境界）以降 A → B → C → D-0 → D であり、`D-510` 起票時点で既にこの順序だった。⇒ 移すべき対象が存在しなかった**（**★「初版から」とは言えない**——**到達できる範囲の全リビジョンが同一 blob であり、それ以前は観測できない。クリーンルームレビュー A-2 の指摘で訂正**）。**⇒ 是正が「開発者の手番」に置かれたまま実施されなかったのは、実施すべきものが無かったからである。** **★board / retrospective 側の `D-510` の記述は、現状のままだと次の担当を誤らせる。**
    2. **★★真の穴は「完了報告を*いつ*書くか」を CLI 群が一度も述べていなかったことである。** とくに**分割フロー（`implement_plan` → `review_plan` → `incorporate_plan`）のほうが穴が大きかった**——`implement_plan` は完了報告をレビュー実施前に書き、**`incorporate_plan` は `progress-log` の追補しか定めておらず、完了報告のレビュー参照欄を埋める手番がどこにも無かった**。**⇒ 製造 CLI 4 本へ工程を足して塞いだ。**
    3. **★★`scripts/check-progress-log-index.sh` の偽陰性を是正した結果、7 件の実在する欠落が初めて見えた**〔`m14-03b` / `m14-03d` / `m14-03e` / `m17-03` / `m18-02` / `m19-04b` / `m19-phase2`〕。**★とくに `m19-04b` は `CLAUDE.md` §8 と `implement_plan.md` が「実際に追記が落ちた」と名指ししている件であり、ALLOW 表に無かったこと自体が偽陰性の証拠だった。** 7 件とも ALLOW 表へ移した（**完了済み MS の記録は当時のまま残すため索引行を捏造しない**＝`D-535`）。
    4. **★★`code-facts.md` は「古い」のではなく「再生成できない」状態だった。** `M24-08` の `queryKey` 集約で `generate-code-facts.sh` の §2-2 抽出が 0 件になり、破損ガードが `exit 1` で止めていた。**⇒ followup §AY-3 の見立て「`/regen_code_facts` を回すこと」では直らない。** **★「再生成手段が在る」と「再生成できる」は別である。**
    5. **★★破損ガードは「1 件でも在れば緑」であり、部分的な取りこぼしを検出できない。** 上記の是正版が多行定義 4 件（`recipe` / `aliases` / `byKnockdown` / `byMatchup`）を静かに落としたまま緑だった（28 / 33 件）。**全数突合をしなければ気づけなかった。** 同型のガードは `generate-code-facts.sh` に 13 件ある。
    6. **★`M24-08` の import 順の失敗形は「最後の import が相対パスのファイル」でのみ顕在化する**（545 中 271 件）。**同じ自動挿入でもファイルによって壊れたり壊れなかったりする。** ⇒ 破壊確認の 1 本目に `App.tsx`（最後が `@/`）を選んで空振りし、危うく「検査が効いていない」と誤読するところだった（playbook §4.37 と同型）。
    7. **★`CLAUDE.md` §4 / §10 のコード規約を全数実測した。** ESLint の射程に入る規約のうち **import 順以外の実違反は合計 1 件**〔`any`=1 / `console.log` 本番=0 / class コンポーネント=0 / `eslint-disable`=1 / `fmt.Println` 本番=0 / `nolint`=0〕。**⇒ 案 (C) 自作を採り、(B) ESLint は提案として完了報告 §6-3 に残した。** **★`export-filename.ts:98` の `eslint-disable-next-line` は ESLint 不在のため現在まったく効いていない死んだディレクティブである。**
    8. **★playbook §4 の実数は 61 節・13 系統**（一度 64 と誤り、`grep` がレビューチェックリストのテンプレート骨格 3 行を拾っていたことを突き止めて訂正した＝**§4.40 の自己適用**）。**設計卓の処方 (i) の前提 1 件は成り立たない**——**§4.55 は自ら「`check-doc-refs.sh` はこれを検出しない」と明記している**。**★★あわせて 2026-09-01 に自分の集計の誤りを 1 件訂正した**——**「機械検査を名指ししているのは 5 節」は `scripts/check-*.sh` だけを grep した結果であり、`web/src/locales/` ＋ `web/src/lib/` の Vitest 規約テスト 7 本を数え落としていた**〔`locales` / `retired-words` / `no-japanese-in-en` / `forbidden-words` / `composed-en` / `query-keys.convention` / `query-keys.invalidation`〕。**正しくは 6 節で、§4.13 は `locales.test.ts` が既に機械強制している。** **★★playbook 3,106 行から Vitest 規約テストへの言及は 1 件しか無く、既に機械が守っている原理が「本文から消せる候補」として見えていない**〔最も明確な例＝**§4.18 は `retired-words.test.ts` が同じ原理を陰性対照つきで守っているのに 1 度も名指ししていない**〕。
    8b. **★★playbook のサイズは健全ではない**（2026-09-01 実測・開発者の問い）。**2026-08-22 → 2026-09-01 の 10 日間で §4 が 25 → 61 節（2.4 倍）・playbook が 2,209 → 3,106 行（+41%）。** **★`§4.1`〜`§4.59` に欠番が 1 つも無く、過去に一節も退役していない。playbook 自身に退役の条件の規定も無い。** **★増加の駆動源は設計卓の計測点である**〔M24 は 17 件＝M23 の約 3 倍。同期間に §4 が倍増〕**⇒ 誤り 1 件 → §4 に 1 節の運用であり、誤りが減らない限り単調増加する構造。** 参考＝`scripts/check-*.sh` 11 本の合計 3,161 行に対し **playbook 単体が 3,106 行**。
    8c. **★★機械検査への移植は「難しい」のではなく「その形では移植できない」**（2026-09-01・開発者の問い）。**決定的な理由＝守りたいのが「成果物の性質」ではなく「著者の行為」だから**——§4 の規約文の動詞は **確かめる ／ 数え直す ／ 実査項目にする ／ 原文へ当たる ／ 節を開いて確認する** が大半であり、**完成した指示書を読んでも著者がその節を開いたかは分からない。実査した指示書と推測で書いた指示書は文面が同一になりうる。** **★ただし変換の型は既に本リポに 5 か所ある**〔「行為」→「成果物への痕跡の強制」→「痕跡の検査」。§J の必須 5 フィールド ／ 完了報告の常設節 ／ `--self-test` の対照 ／ 生成日＋変化量 ／ ja-en parity〕。**★★そしてこれをやっても playbook は縮まない**——**§4.8 は `check-enum-sync.sh` を持つのに本文が残っており、それが正しい**（検査は「守られたか」を見るが本文は「なぜ・どう埋めるか」を持つ）。**⇒ Lint 化の見返りは「削減」ではなく「観測」である。** **★削減の主力は ① 退役の手番（未実施・効果最大） ② 蒸留（読む量 1/8） ③ 統合（-7 節）であり、④ Lint 化の節数削減はほぼ 0。** 61 節の機械化可否＝**L 11 / S 16 / N 34**、新規に作れる検査は 6 本〔うち **§4.27 と §4.55 は本文が自ら「検査が無い」と宣言している**〕。
    9. **★`check-doc-inventory.sh` の例外表 28 件のうち 2 件は、参照元が例外表エントリそのもの 1 件しか無い**〔`cleanup-report-20260627.md` / `transport-audit-20260725.md`〕。**⇒ 検査の例外表が、他に誰も参照していないファイルを台帳に留めている。** **`m19-desk-status.md` は実証済みから 2 週間以上、5 つの資料が「消せる」と言い続けている**（**★消すのは開発者の手番**＝`D-196`）。
    10. **★ベースライン固定型 5 本はすべてベースラインちょうどで、下げられるものは 1 つも無い**〔md-emphasis 436 / instruction-format 78・14 / enum-sync 24 / import-order 101〕。
    11. **★`followup-backlog` 本表への更新候補 16 件を完了報告 §7-2 に列挙した**（**★本表は 1 文字も編集していない**＝`D-382`）。うち**新規登録候補 6 件**〔`main-lacks-graceful-shutdown` / `bulk-rename-must-exclude-check-scripts` / `no-single-verify-command` / `no-periodic-lesson-lint-review` / `code-facts-generator-drifts-with-refactor` / `check-guard-cannot-see-partial-extraction`〕。
    12. **★外部 AI の提案（資料 3）は「◯◯が無いから作るべき」6 件のうち、実際に無かったのは 2 件だけだった**〔単一 verify コマンド ／ 教訓・Lint の定期整理〕。**残り 4 件は名前が違うだけで既に在る**〔custom lint = `check-*.sh` 12 本 ／ 3 段階の強度 = 赤・warning・情報提供型 ／ hook = `.claude/hooks/` 6 本 ／ Failure Registry = retrospective-log ＋ followup-backlog ＋ parallel-board〕。**★実在確認をせずに採っていたら、既に在るものを 4 つ作り直していた。**
    13. **★★本セッション自身が playbook §4.34 / §4.58 を踏んだ。設計卓へ渡す前の最終確認で捕まえた。** 索引行へ「**レビュー なし（改善レーンは投入プロンプト方式でありレビュー工程を持たない＝先例 `20260815-improvement-lane-batch1-report.md`）**」と書いたが、**原文を開くと第 1 束にはクリーンルームレビューが実在した**〔`20260815-improvement-lane-batch1-review.md`・33KB。**その方針は逐語で「完了報告の数字は一切採用せず、全数を自分で回し直した」**〕。**⇒ 先例は「レビューを持たない」ではなく「持つ」だった。** **★あわせて投入プロンプト §3 自身が成果物型に `improve-NN-review(-N).md` を挙げ、停止規律で「再レビュー往復 2 回」を前提にしていた**——**要求の正本にも書いてあった。** **★これは本セッションが 3 件目に出した同型の誤りである**〔playbook §4 を 64 と誤った ／ 機械検査を名指しする節を 5 と誤った ／ 本件〕。**いずれも「数える・確かめる対象を実物で開かなかった」ことが原因であり、⇒ 自己申告だけで閉じないこと（本束がクリーンルームレビューを受けた理由）。**
    14. **★★クリーンルームレビューが、自認済みの誤りの型がまだ 2 件残っていたことを示した**（指摘 14 件＝高 4 / 中 6 / 低 4。**全件採用・不採用 0・往復 0 回**）。**(a) `generate-code-facts.sh` はなお 4 件落としていた**〔`commandIndex` / `motionCommands` / **`config`** / **`users`**＝`queryKeys` 直下のトップレベル定義。33 → **37**〕——**★自力で気づけなかったのは、全数突合の分母をネスト定義から作っており、抽出器と同じ前提だったからである。⇒ 突合の分母は検証対象と独立に取らないと意味がない。** **★`config` / `users` は投入プロンプトが名指しした `CONFIG_KEY` / `USERS_KEY` の後継であり、落とすと派生資料の情報が純減していた。** **(b) 「Phase 順は初版から変わっていない」は成立しない**〔`321f06f` は `.git/shallow` の**境界コミット**。挙げた 4 リビジョンは **blob が全て同一**〕——**`implement_plan_full.md` へ埋め込んだ恒久記述を含め全 3 箇所を弱化した。** **(c) 作業 1 の是正が `D-510` の事故現場を外していた**〔`implement_plan.md` の**索引行テンプレート**が完了時に存在しないレビュー報告書へリンクさせるままで、`incorporate_plan.md` は「追記のみ」なので訂正もされない〕——**テンプレをプレースホルダ化し、`incorporate_plan` へ例外を明記して塞いだ。** **⇒ 数値主張の多い成果物は独立に回し直す工程を通すこと。**

