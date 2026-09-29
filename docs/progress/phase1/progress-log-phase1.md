# 進捗ログ（フェーズ1 期間・M1〜M7）— アーカイブ

| 項目 | 内容 |
|------|------|
| 文書ID | PROGRESS-LOG-PHASE1 |
| 用途 | `docs/progress/progress-log.md` の L12〜L2672（移設前 commit `389409f3`）を **1 字も書き換えずに** 移したもの（`/cleanup_docs` 2026-09-22・開発者指示＝`docs/progress/cleanup-report-20260922.md` Q1）。**★この時代の多くのサブは完了報告を持たず、本ファイルが唯一の記録である** |
| 行番号の対応 | **本ファイルの行 n ＝ 移設前 `progress-log.md` の行 n＋0**（逆に、歴史記録中の `progress-log.md:NNN`〔NNN が 12〜2672〕は本ファイルの行 NNN−0）。**★本表の行数を変えないこと**（式がずれる） |
| 更新 | **凍結。追記しない。** 新しいサブの索引行は `docs/progress/progress-log.md` へ書く。見出しの ID は `scripts/check-progress-log-index.sh` が本ファイルも走査して照合する |

---

## M3-01: タグ機能とタグ管理 UI(2026-05-10 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go test ./...` 全通過 | ✅ |
| `pnpm exec vitest run` 全通過(123 テスト) | ✅ |
| `pnpm exec tsc --noEmit` 型エラーなし | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| migration 000007 seed 確認(API で初期タグ3件) | ✅ |
| 進捗ログ更新 | ✅ |

### API 動作確認結果

```bash
# GET /api/tags → 使用中・練習中・頻度低下 の3件が返される
# GET /api/tags?include_usage=true → usageCount フィールド付きで返される
# POST /api/tags {"name":"テスト","color":"#FF0000"} → 201 Created
# POST (重複) → 409 {"error":{"code":"TAG_NAME_DUPLICATE",...}}
# POST (空名) → 400 {"error":{"code":"TAG_NAME_EMPTY",...}}
# PATCH /api/tags/4 → 200 更新後タグ返却
# DELETE /api/tags/4 → 204 No Content
```

### 実装上の決定事項

#### 1. JSON 命名規則: camelCase 統一

指示書 §4.2.2 は `user_id`(snake_case)だったが、既存コンボ API が `userId`(camelCase)を使っているため `userId` に統一。TypeScript 型も `userId: number`。

#### 2. Category/Color の Go 型: `*string` 維持

指示書は値型 `string` を記載していたが、SQLite NULL カラムを `database/sql` で正確にスキャンするため既存の `*string` を維持した。

#### 3. エラーレスポンス: ネスト形式

既存のフラット形式 `{error: string, message: string}` ではなく、タグ固有エラーコード(TAG_NAME_DUPLICATE 等)と `details` フィールドが必要なため指示書 §4.2.3 のネスト形式 `{error: {code, message, details}}` を採用。tag パッケージ内に独自 `tagErrorResponse` 構造体を定義。

#### 4. migration 000007 でデフォルトユーザーを seed

`INSERT OR IGNORE INTO users (id, name) VALUES (1, 'default')` を 000007 の up マイグレーションに追加。既存 000001〜000006 にユーザー seed がないため、テスト DB・本番 DB いずれも確実に user_id=1 が存在するようにした。

#### 5. down.sql の `name IN (...)` 条件について

設計書（指示書 §3.2）の down.sql は `WHERE user_id=1 AND category='mycombo_status'` のみを条件としているが、実装では `AND name IN ('使用中', '練習中', '頻度低下')` を追加している。これは「down 実行前に手動作成した同カテゴリのタグを誤って削除しないための安全側の実装」であり、設計書との意図的な乖離。

#### 6. TagFormDialog の color input に data-testid を付与

テスト(`TagFormDialog.test.tsx`)が `getByTestId("color-input")` でカラー入力フィールドを特定するため、`<input id="tag-color">` に `data-testid="color-input"` を追加した。

---

## M2-01: 仮想コントローラ(レバーレス)と modifiers 編集 UI(2026-05-07 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `pnpm exec vitest run` 全通過(42 テスト) | ✅ |
| `pnpm exec tsc --noEmit` 型エラーなし | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| §3.4.1 seed 確認コマンド実行済み | ✅ |
| 進捗ログ更新 | ✅ |

### §3.4.1 seed 確認コマンド出力

```bash
$ curl 'http://localhost:47318/api/moves?character_id=1' | jq '.items[] | select(.code=="drive_parry" or .code=="forward_throw" or .code=="back_throw") | {code, nameJa}'
{
  "code": "forward_throw",
  "nameJa": "前投げ"
}
{
  "code": "back_throw",
  "nameJa": "後ろ投げ"
}
{
  "code": "drive_parry",
  "nameJa": "ドライブパリィ"
}
```

`drive_parry`(id=43)・`forward_throw`(id=40)・`back_throw`(id=41) の3種がリュウの moves に seed 済みであることを確認。新規マイグレーション作成不要。

※ レスポンスの `jq` フィルタが指示書 §3.4.1 の `.[]` ではなく `.items[]` になっている。実際の API レスポンスは `{ "items": [...] }` 形式のため。

### E2E 動作確認手順書(開発者実施)

以下4シナリオを開発者がブラウザで手動実行して確認する。

```
## E2E シナリオ A: 仮想コントローラからのレシピ入力

1. /combos/new で新規コンボ画面を開く
2. キャラ「リュウ」を選択
3. 仮想コントローラの [LP] ボタンをクリック → ステップリストに「立ち弱P」が追加される
4. [MP] ボタンをクリック → 「立ち中P」が追加される
5. ラッシュボタン(parry_drive_rush)をクリック → 「ラッシュ(非技)」のようなステップが追加される
6. [HP] ボタンをクリック → 「立ち強P」が追加される
7. ステップリストに4つのステップが順に並んでいることを確認
8. 削除ボタンをクリック → 最後のステップが削除される
9. ステップリストが3つに戻ることを確認

## E2E シナリオ B: 既存技セレクタとの併存

1. 続けて、既存の技セレクタから「波動拳」を選択して「追加」
2. ステップリストに「波動拳」が追加される
3. 仮想コントローラと技セレクタの両方から追加されたステップが同じリストに並ぶことを確認

## E2E シナリオ C: modifiers 編集 UI

1. ステップリストの「立ち中P」の「編集」ボタンをクリック → modifiers 編集モーダルが開く
2. flags の「link」「just」にチェックを入れる
3. notes に「目押し1F」と入力
4. 「保存」をクリック → モーダルが閉じる
5. ステップリストの該当ステップに修飾情報が反映されていることを確認
6. コンボを保存
7. ブラウザリロード後、コンボ詳細画面 → 編集画面に戻り、当該ステップの編集ボタンをクリック
   → モーダルに「link」「just」チェック、notes に「目押し1F」が反映されていることを確認
   (= 保存ラウンドトリップが正しく動作する)

## E2E シナリオ D: notes の保存(M2-01 範囲、表示は M2-04)

1. シナリオ C の手順 6 でコンボ保存後、ターミナルで以下を実行:
   curl http://localhost:47318/api/combos/<保存したコンボのID> | jq '.steps[].modifiers.notes'
2. 「目押し1F」が JSON レスポンスに含まれていることを確認
3. ※ コンボ詳細画面でこの notes が表示されない件は M2-04 で対応する
```

### notes の保存動作について

ModifiersEditor で notes を入力・「保存」クリック → `handleModifiersSave` → `onChange(steps)` → `ComboEditor` の `handleSave` → `buildCreatePayload` / `useUpdateComboWithKeyChange` 経由で API に送信される。M1-06 の `buildCreatePayload` が `modifiers` を JSON そのまま含めるため、notes フィールドも自動的に保存される。画面表示(詳細画面のレシピ中に括弧付きで表示)は M2-04 で対応(M1 完了時点の既知制限事項として上記に記録済み)。

### 実装上の決定事項

#### 1. `step_commit` ボタンを HitBoxLayout に追加

`LogicalButton` 型に `step_commit` が定義されているが、当初 `HitBoxLayout.tsx` のシステムブロックに `step_commit` ボタンが存在しなかった。レビュー指摘を受け開発者確認の上、案A(「確定」ボタンとして配置、クリック時は何もしない)で追加した。

#### 2. `StepInput` 型を `useControllerInput.ts` からエクスポート

`useControllerInput.ts` / `VirtualController.tsx` / `RecipeBuilder.tsx` の3ファイルで `type StepInput = Pick<Step, "moveId" | "moveCode" | "modifiers">` が重複定義されていた。`useControllerInput.ts` でエクスポートし、他2ファイルはインポートに変更した。

#### 3. `@testing-library/user-event` を devDependency として追加

テストで `userEvent` を使用するため、`pnpm add -D @testing-library/user-event` で追加した。ライセンス: MIT。

---

## M1-05: コンボ一覧・詳細画面(2026-05-05 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go test ./...` 全通過 | ✅ |
| `pnpm test -- --run` 全通過(20 テスト) | ✅ |
| `pnpm lint`(tsc --noEmit)エラーなし | ✅ |
| 開発サーバで DoD 項目を API レベルで確認 | ✅ |
| 進捗ログ更新 | ✅ |

### 暫定処理の記録

#### 1. 一覧の「ルート」列ハイフン表示

**内容:** コンボ一覧テーブルの「ルート(レシピ)」列は `-` 固定表示。

**理由:** 一覧 API(`GET /api/combos`) のレスポンスには `recipe_cache` が含まれない
(`json:"-"` 指定) + `steps` も含まれない設計のため、一覧画面からレシピ文字列を生成できない。
詳細画面のプリセット切替(`GET /api/combos/:id/recipe?preset_id=X`)で正式なエイリアス変換結果を確認可能。

**将来対応:** M3 以降で以下のいずれかを実装して解決する予定。
- 一覧 API に `default_recipe`(official_ja_move プリセットの文字列)を追加
- バルクレシピ取得 API(`GET /api/combos/recipes?preset_id=X&ids=...`)を新設

#### 2. 一覧の「タグ」列ハイフン表示

**内容:** タグ列は `-` 固定表示。

**理由:** M1-03 段階でタグ API が未実装。タグデータの取得手段がない。

**将来対応:** M3 でタグ機能実装時に一覧 API との連携を実装する。

#### 3. 一覧の「始動技」表示が `始動技#<id>` 形式

**内容:** 一覧の始動状況グループ列で始動技を `始動技#42` のように ID 表示している。

**理由:** 一覧 API サマリレスポンスには `starter_move_id`(整数)のみ含まれ、
`move_code` は含まれない。moves API が未整備のため ID からコード文字列を引けない。

**将来対応:** M3 以降で moves API 連携または一覧 DTO 拡張
(`starterMoveCode` フィールド追加)で対応する。

#### 4. recipe エンドポイントを M1-05 で追加(案A 採用)

**内容:** `GET /api/combos/:id/recipe?preset_id=X` エンドポイントをバックエンドに追加した。

**経緯:** 当初 M1-04 指示書 §4.5.3 で M1-05 へ繰越されていた「任意エンドポイント」。
M1-05 のプリセット切替 UI 実装に際して必要性が確定したため、製造担当が Plan Mode で
開発者に確認の上、案A(バックエンドに最小エンドポイントを追加)を採用した。
案B(フロント側で combos detail API のレスポンスから recipe_cache JSON をパースする)は
型安全性と責務分離の観点から不採用。

**実装スコープ:** `internal/api/combo` パッケージ内で完結。`notation.Service.ResolveComboRecipe()`
を経由してプリセット解決後の文字列を返す。フォールバック動作(エイリアスなし → official_ja_move
→ moves.code)はサービス層に委譲。

#### 5. shadcn/ui 未導入

**内容:** 指示書 §4.5 で「任意導入可能」とされていた shadcn/ui を未導入のまま実装した。

**理由:** CLAUDE.md §6 の依存追加事前承認手順に基づき開発者確認を実施したが、
M1-06 並列実装との衝突回避(両マイルストーンでの二重追加リスク)のため両者見送りで合意。
素の Tailwind CSS + lucide-react アイコンで実装。

**将来対応:** M2 以降で両マイルストーン完了後に改めて検討可能。

#### 6. 削除確認ダイアログに `window.confirm()` を使用

**内容:** コンボ削除時の確認を `window.confirm()` で実装した。

**理由:** M1-05 段階では shadcn/ui 未導入のため AlertDialog が利用不可。

**将来対応:** M2 以降で shadcn/ui 導入時に AlertDialog へ差し替え可能。

---

## 2026-05-05 (M1-06: コンボ登録・編集画面)

### ライブラリ追加: zod ^3.23.8

- **追加対象**: `web/package.json` (frontend)
- **理由**:
  - M1-06 はフォーム入力が中核。フロント側の最低限のフォーマットチェック(指示書 §4.6)に
    使用するため型安全な schema バリデータが必要。
  - 仮登録モード(`is_draft=true`)時のバリデーション緩和(SUPP-001 §2.1)を schema 分岐で
    表現できる点が手書き if 文より読みやすく保守しやすい。
  - CLAUDE.md §2 の「フロントエンド」技術スタックに記載済みのため新規ライブラリでは
    なく既定路線(再確認した上での導入)。
- **ライセンス**: MIT(許可ライセンス、CLAUDE.md §6)。
- **代替検討**:
  - Yup: 老舗だが TypeScript 推論が弱く、本プロジェクトの `strict` ポリシーと相性が悪い。
  - React Hook Form の組み込みバリデーション: 採用済み React Hook Form が無いため不要。
  - 自前の if 文: 入力項目数が多くメンテ負荷が高くなる見込み。
- **使用方針**: `web/src/features/combo/schema.ts` に `comboFormSchema` を定義し、
  保存ボタン押下時に `safeParse` で検証する。React Hook Form 等のフォームライブラリは
  M1-06 では導入せず、`useState` ベースで管理する。

### 方針確定: shadcn/ui の M1-06 導入見送り

- **背景**: 並列作業中の M1-05 と shadcn/ui を両ブランチで初期化すると
  `tailwind.config.js`, `index.css`, `components.json` のマージ衝突が確実。
- **判断**: M1-06 では shadcn/ui を導入せず、標準 HTML + Tailwind の薄いラッパーで対応。
  統一導入は M1 完了後の整理フェーズか M2 着手時に行う。
- **影響**: Button/Input/Select/Checkbox/Dialog 等は plain HTML + Tailwind ユーティリティで
  自作する。M2 以降で shadcn/ui に置き換え予定。

### バックエンド変更: GET /api/moves エンドポイント追加

- **追加対象**: `internal/api/move/`、`internal/repository/move/`
- **理由**: M1-06 の技セレクタが現キャラの全技を表示する必要があるが、本指示書 §2.3 の
  「変更しないもの」に該当しないバックエンド側で moves API が未提供だった。最小限の
  read-only 1 エンドポイント(`GET /api/moves?character_id=N`)として追加。
- **責務分離**: `internal/service/combo/deps_adapter.go` の `MoveAdapter` は
  validation 用の小さなアダプタなので、Move CRUD 用には別パッケージ
  `internal/repository/move/` を新設した。
- **JOIN 方針**: moves テーブルには表示名カラムが無いため(DES-004 §1.2)、
  `preset_aliases` の `official_ja_move` プリセットの `alias_text` を LEFT JOIN で
  取得し、`name_ja` フィールドとして返す。

---

## M1 完了時点の既知の制限事項

### modifiers.notes の表示処理が未実装 — ※M2-04 で解消済み (2026-05-09)

**概要:**

`modifiers.notes`(SUPP-001 §3.3.4 で定義した、ステップ単位の自由記述メモ)は、M1-06 のコンボ登録画面で入力可能で、DB(combo_steps.modifiers JSON カラム)にも正しく保存されるが、**コンボ詳細画面のレシピ表示で notes を画面に表示する処理が未実装**。

**確認方法:**

1. コンボ登録時にステップに notes(例: "目押し1F")を入力 → 保存
2. コンボ詳細画面でレシピ表示を確認 → notes が表示されない
3. ただし API レスポンスには notes が含まれている: `curl http://localhost:47318/api/combos/<id> | jq '.steps[].modifiers.notes'`

**原因:**

- M1-04 の notation サービス(resolver.go)で、notes を出力テキストに組み込む処理がない
- M1-05 のコンボ詳細レシピ表示コンポーネントで、step.modifiers.notes を読み取って表示する処理がない
- 設計担当の指示書記述で、notes 表示の責任所在(M1-04 か M1-05 か)を明示していなかったため、両指示書で実装が漏れた

**影響範囲:**

- データの保存・取得には影響なし(DB・API レスポンスは正常動作)
- ユーザー視点では「入力した notes がどこにも見えない」状態
- M1 の DoD(コア機能の動作)には影響なし、優先度は低

**対応方針:**

M2 以降の UI 改善時に統合的に対応する。SUPP-001 §3.3.4 の表示方針(レシピ表示の中で括弧付きまたは別行アイコン付き等)に従って、UI フォーマットを確定したうえで実装する。

**関連箇所:**

- 設計: SUPP-001 §3.3.4(modifiers.notes の用途・表示方針)
- バックエンド: `internal/service/notation/resolver.go`(notes を出力テキストに組み込む処理を追加)
- フロントエンド: `web/src/features/combo/components/ComboDetailRecipe.tsx`(step.modifiers.notes を表示する処理を追加)

**M2-04 での対応:**

- resolver.go の `applyFlags` に notes 出力処理を追加(SUPP-001 §3.3.4 括弧付きインライン形式: `(notes内容)`)
- ComboDetailRecipe.tsx は変更不要(GET /api/combos/:id/recipe 経由でテキスト取得しているため、resolver.go 修正で自動的に notes が表示される)
- 副次効果として、コンボ一覧画面のルート列でも notes が見える

---

## M2-02: 編集系 UX 改善(2026-05-07 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go test ./...` 全通過 | ✅ |
| `pnpm exec vitest run` 全通過(73 テスト) | ✅ |
| `pnpm exec tsc --noEmit` 型エラーなし | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| curl で check-duplicate API 手動確認(重複なし/重複あり構造化/excludeComboId/400) | ✅(レスポンス下記) |
| サービス層 CheckDuplicate テスト追加(レビュー指摘対応) | ✅ |
| v1.1.0 指示書対応(構造化フィールド・ラベル合成・レビュー指摘全件) | ✅ |
| 進捗ログ更新 | ✅ |

### 実装した 4 機能

1. **コピー機能(FR012)**: 一覧・詳細画面にコピーボタン追加。`/combos/new?copyFrom={id}` で ComboEditorPage がコピーモードで動作。常に POST で新規作成。
2. **リアルタイム重複検知**: `POST /api/combos/check-duplicate` API 新設 + `useCheckDuplicate` フック(300ms デバウンス、AbortController 競合回避)+ `DuplicateRealtimeWarning` バナー。
3. **仮登録→本登録昇格(FR010)**: `PromoteToFinalButton` コンポーネント。PATCH に `isDraft: false` を送信。サービス層で `true→false` 変更時にフルバリデーション(VAL-C01〜C12)実行。
4. **PutConfirmDialog 抽出**: ComboEditor 内のインライン確認ダイアログを独立コンポーネントに抽出。

### 設計外の意思決定

- **PATCH API に IsDraft フィールド追加**: 指示書 §2.4 と §4.5.2 が矛盾(バックエンド変更禁止 vs PATCH で isDraft 送信)。§9.3 に従い Plan Mode で開発者に確認し、`UpdateMetadataInput` に `IsDraft *bool` を追加する最小限の変更で承認済み。
- **ComboEditor の mode prop**: `{ initial?: Combo }` → `{ mode: "new" | "edit" | "copy"; initial?: Combo }` に拡張。copy モード時は hasKeyChanges 判定をスキップし常に POST。

### 新規ファイル

| ファイル | 概要 |
|---------|------|
| `internal/api/combo/check_duplicate_handler.go` | 重複検知ハンドラ |
| `internal/api/combo/check_duplicate_handler_test.go` | ハンドラテスト(6 ケース) |
| `web/src/features/combo/hooks/useCheckDuplicate.ts` | 重複検知フック |
| `web/src/features/combo/hooks/useCheckDuplicate.test.ts` | フックテスト(6 ケース) |
| `web/src/features/combo/components/DuplicateRealtimeWarning.tsx` | リアルタイム警告バナー |
| `web/src/features/combo/components/DuplicateRealtimeWarning.test.tsx` | バナーテスト(3 ケース) |
| `web/src/features/combo/components/PromoteToFinalButton.tsx` | 本登録昇格ボタン |
| `web/src/features/combo/components/PromoteToFinalButton.test.tsx` | 昇格ボタンテスト(5 ケース) |
| `web/src/features/combo/components/PutConfirmDialog.tsx` | PUT 確認ダイアログ |
| `web/src/features/combo/components/PutConfirmDialog.test.tsx` | ダイアログテスト(4 ケース) |

### E2E 検証手順(開発者手動確認用)

#### シナリオ A: コピー機能
1. コンボ一覧から既存コンボの「コピー」ボタンをクリック
2. タイトルが「コンボ新規登録(コピー元: #ID)」となることを確認
3. コピー元のフィールド値がフォームに反映されていることを確認
4. 保存ボタンで新規コンボが POST で作成されることを確認

#### シナリオ B: リアルタイム重複検知
1. 新規コンボ登録画面で、既存コンボと同一の 6 キーフィールド + ステップを入力
2. 300ms 後に黄色い重複警告バナーが表示されることを確認
3. バナー内の既存コンボリンクが詳細ページに遷移することを確認
4. フィールドを変更すると警告が消えることを確認

#### シナリオ C: 本登録昇格
1. 仮登録コンボの詳細画面で「本登録に昇格」ボタンが表示されることを確認
2. ボタンクリック→確認ダイアログ→OK で本登録に変わることを確認
3. 本登録コンボでは「本登録に昇格」ボタンが表示されないことを確認

#### シナリオ D: PUT 確認ダイアログ
1. 既存コンボ編集画面でキーフィールド(ポジション等)を変更
2. 保存時に「再登録になります」確認ダイアログが表示されることを確認
3. キャンセルで戻れること、確認で PUT が実行されることを確認

### v1.1.0 指示書対応(2026-05-08 追加修正)

指示書が v1.0.0→v1.1.0 に更新され、`CheckDuplicateResponse` のレスポンス形式が `{ id }` のみから構造化フィールド 8 件に変更。あわせてレビュー指摘を全件対応。

**バックエンド変更:**
- `DuplicateCandidate` に `StepCount int` 追加
- `DuplicateInfo` を 8 フィールドに拡張
- `DuplicateInfoResponse` (dto) を 8 フィールドに拡張
- ハンドラの全フィールドマッピング追加
- `UpdateMetadata` is_draft 切替時テスト追加(`PromoteDraft_OK` / `PromoteDraft_DuplicateBlocks`)

**フロントエンド変更:**
- `DuplicateRealtimeWarning` にキャラ名・opponentStance/Size 表示追加（CHARACTER_NAMES 定数マップ、OPPONENT_STANCE/SIZE_LABELS 利用）
- `buildDuplicateLabel` をエクスポート純粋関数として切り出し、実ラベル検証テスト 4 件追加

### curl 実行結果(2026-05-08 v1.1.0 対応確認)

#### 正常系: 重複なし(200)

```bash
$ curl -s -X POST http://localhost:47318/api/combos/check-duplicate \
  -H 'Content-Type: application/json' \
  -d '{"characterId":1,"starterMoveId":99999,"position":"mid_screen","opponentStance":"standing","hitType":"normal","opponentSize":"medium","steps":[{"stepOrder":1,"moveId":99999}]}' | jq .
{
  "duplicates": []
}
```

#### 正常系: 重複あり・構造化フィールド全件確認(200)

```bash
$ curl -s -X POST http://localhost:47318/api/combos/check-duplicate \
  -H 'Content-Type: application/json' \
  -d '{"characterId":1,"starterMoveId":1,"position":"mid_screen","opponentStance":"standing","hitType":"normal","opponentSize":"medium","steps":[{"stepOrder":1,"moveId":1}]}' | jq .
{
  "duplicates": [
    {
      "id": 10,
      "characterId": 1,
      "starterMoveId": 1,
      "position": "mid_screen",
      "opponentStance": "standing",
      "hitType": "normal",
      "opponentSize": "medium",
      "stepCount": 1
    }
  ]
}
```

`label` フィールドなし・8 フィールド全て含むことを確認。

#### excludeComboId 指定: 自己除外(200)

```bash
$ curl -s -X POST http://localhost:47318/api/combos/check-duplicate \
  -H 'Content-Type: application/json' \
  -d '{"characterId":1,"starterMoveId":1,"position":"mid_screen","opponentStance":"standing","hitType":"normal","opponentSize":"medium","steps":[{"stepOrder":1,"moveId":1}],"excludeComboId":10}' | jq .
{
  "duplicates": []
}
```

#### 異常系: characterId 欠落(400)

```bash
$ curl -s -X POST http://localhost:47318/api/combos/check-duplicate \
  -H 'Content-Type: application/json' \
  -d '{"steps":[]}' | jq .
{
  "error": "invalid_request",
  "message": "characterId is required"
}
```

### 保守上の注意事項

- **CheckDuplicate と validation 層の関係**: `service.go` の `CheckDuplicate` メソッドは `validation.ValidateComboForCreate`(VAL-C02)を経由せず、`FindActivePublishedDuplicates` + `CalcRecipeHash` を直接呼び出す構造。現時点で問題はないが、将来 VAL-C02 の重複判定対象範囲を変更する場合(例: draft も対象に含める等)、`CheckDuplicate` メソッドも同時に更新が必要。

---

## M2-03: ゴミ箱画面 完了報告

**実施日**: 2026-05-09

### 実装内容サマリ

- `DELETE /api/combos/:id/permanent` 完全削除 API を新設
- `GET /api/combos` に `only_deleted=true` クエリパラメータを追加
- `/trash` ページを新設(TrashPage, TrashList, TrashListRow, TrashBulkActions, PermanentDeleteConfirm)
- `useTrashCombos`, `usePermanentDelete`, `useRestoreCombo` フックを新設
- 各ページのヘッダに「ゴミ箱」ナビゲーションリンクを追加

### §3.4 確認結果

| 確認事項 | 結果 |
|---------|------|
| §3.4.1 Restore に RecomputeComboCache 呼出があるか | YES - `service.go` L414 に実装済み → §4.6 スキップ |
| §3.4.3 RecomputeComboCache が存在するか | YES - `internal/service/notation/cache.go` に実装済み |
| §3.4.4 combo_steps に ON DELETE CASCADE | YES - `migrations/000001_init_schema.up.sql` L98 |

### E2E シナリオ(開発者がブラウザで実行)

```
## E2E シナリオ A: 論理削除 → ゴミ箱表示

1. 既存の本登録コンボ(リュウ)を1件、コンボ一覧画面で「削除」アイコンをクリックして論理削除
2. ヘッダの「ゴミ箱」リンクをクリック → /trash 画面に遷移
3. 削除したコンボがゴミ箱一覧に表示されている
4. 削除日時、残日数(あと89〜90日)が表示されている

## E2E シナリオ B: 単体復元

1. ゴミ箱画面で1件選び、「復元」ボタンをクリック
2. 当該コンボがゴミ箱から消える
3. コンボ一覧画面に戻り、復元したコンボが本登録コンボとして表示されている
4. コンボ一覧でレシピ列(ルート)が正しく表示されている(recipe_cache が再計算されている)

## E2E シナリオ C: 単体完全削除

1. ゴミ箱画面で1件選び、「完全削除」ボタンをクリック
2. 確認ダイアログ「このコンボを完全削除します。この操作は取り消せません。続行しますか?」が表示
3. 「完全削除する」をクリック
4. 当該コンボがゴミ箱から消える
5. ターミナルで以下を実行し、DB から物理削除されていることを確認:
   curl 'http://localhost:47318/api/combos/<削除した ID>'  → 404 が返る
6. コンボ一覧画面に戻り、当該コンボが表示されないことを確認(復元できない)

## E2E シナリオ D: 一括復元

1. ゴミ箱に複数コンボを溜める(2〜3件論理削除)
2. ゴミ箱画面でチェックボックスで全選択
3. 「選択を復元」ボタンをクリック
4. 全件が復元され、ゴミ箱が空になる
5. コンボ一覧で全件が表示される

## E2E シナリオ E: 一括完全削除

1. ゴミ箱に複数コンボを溜める(2〜3件論理削除)
2. ゴミ箱画面でチェックボックスで全選択
3. 「選択を完全削除」ボタンをクリック
4. 確認ダイアログで件数表示「選択した N 件のコンボを完全削除します。この操作は取り消せません。続行しますか?」
5. 確認後、全件が完全削除される
6. ターミナルで `curl 'http://localhost:47318/api/combos?character_id=1&only_deleted=true'` → `"items":[]` が返る

## E2E シナリオ F: 完全削除の安全策(誤操作防止)

1. ターミナルで以下を実行(通常コンボに対する完全削除):
   curl -X DELETE 'http://localhost:47318/api/combos/<通常コンボの ID>/permanent'
2. 409 Conflict が返り、メッセージ「permanent delete requires the combo to be soft-deleted first」が表示される
3. DB を確認し、当該コンボが残っていることを確認
```

### 自己テスト結果

- `go test ./...` 全通過
- `pnpm test -- --run` 全通過(87テスト)
- `pnpm tsc --noEmit` 型エラーなし
- `pnpm build` 成功

---

## M2-04: 統合・仕上げ 完了報告

**実施日**: 2026-05-09

### 実装内容サマリ

- resolver.go: `applyFlags` に modifiers.notes を括弧付きインライン表示で出力する処理を追加(SUPP-001 §3.3.4)
- RecipeBuilder.tsx: draftNotes 50文字超警告を ModifiersEditor と同パターンで追加
- PermanentDeleteConfirm.tsx: `createPortal` で `document.body` 直下にレンダリングし DOM 不正ネスト解消
- PutConfirmDialog.tsx: 同様に `createPortal` 化で一貫性確保
- TrashListRow.tsx: 始動状況セルに `stopPropagation` 追加で二重発火対策、復元・完全削除失敗時の `role="alert"` 行内エラー表示追加
- テスト: resolver_test.go に3ケース追加、RecipeBuilder.test.tsx 新規(4ケース)、TrashListRow.test.tsx 新規(3ケース)

### §3.4 確認結果

| 確認事項 | 結果 |
|---------|------|
| §3.4.1 resolver.go: flags 処理が `{ }` 付きで実装済み | YES — `applyFlags` L140-153, flagText マップに just/delay/link/low_jump |
| §3.4.1 resolver.go: notes 処理が未実装 | YES — Modifiers.Notes フィールドは存在するが参照なし → 本指示書で実装 |
| §3.4.2 ComboDetailRecipe.tsx: テキスト経由取得 | YES — `useComboRecipe` 経由で API テキスト取得、変更不要 |
| §3.4.3 RecipeBuilder.tsx: draftNotes 警告なし | YES — L208-215 に maxLength=200 のみ → 本指示書で警告追加 |
| §3.4.3 TrashListRow.tsx: 始動状況セルに stopPropagation なし | YES — L69 の `<td>` に未設定 → 本指示書で追加 |
| §3.4.3 TrashListRow.tsx: エラーハンドリングなし | YES — handleRestore/handlePermanentDelete に try-catch なし → 本指示書で追加 |
| §3.4.3 PermanentDeleteConfirm/PutConfirmDialog: createPortal 未使用 | YES — `fixed inset-0` で直接レンダリング → 本指示書で createPortal 化 |
| §3.4.4 progress-log.md: notes 未実装項目 | YES — L229-264 に記載 → 本指示書で解消済みに更新 |

### 設計判断

- TrashListRow 二重発火対策: **案A(stopPropagation)を選択**。チェックボックスセル・アクションセルで既に同パターン使用済みで統一性が高い。`<Link>` を残すことで右クリック→新規タブのアクセシビリティも維持。

### 持ち越し課題の消化状況

| 出処 | 課題 | M2-04 での扱い |
|------|------|--------------|
| M2-01 連絡事項1 | RecipeBuilder の draftNotes 50文字超警告 | **解消** — §4.2 で実装 |
| M2-01 連絡事項2 | console.warn テストの追加 | M3 以降に持ち越し(記録維持) |
| M2-02 連絡事項1 | useCharacters フック実装時の差し替え(TODO 残置) | M3 で対応(記録維持) |
| M2-02 連絡事項2 | 重複警告リンクの新規タブ開き | M7 で対応(記録維持) |
| M2-02 連絡事項3 | useCheckDuplicate の setIsLoading タイミング | M7 で対応(記録維持) |
| M2-03 連絡事項1 | PermanentDeleteConfirm の createPortal 化 | **解消** — §4.3 で実装 |
| M2-03 連絡事項2 | TrashListRow の二重発火対策 | **解消** — §4.4.1 で実装 |
| M2-03 連絡事項3 | 個別行の復元・完全削除失敗時のエラー表示 | **解消** — §4.4.2 で実装 |

### E2E シナリオ(開発者がブラウザで実行)

```
## E2E シナリオ A: notes 表示(SUPP-001 §3.3.4)

1. /combos/new で新規コンボ作成、ステップに notes("目押し1F")を入力して保存
2. コンボ詳細画面でレシピ表示を確認 → "立ち中P (目押し1F)" のように表示される
3. プリセット切替で他のプリセットでも notes が表示されることを確認
4. ターミナルで以下を実行:
   curl 'http://localhost:47318/api/combos/<id>/recipe?preset_id=1' | jq
   → "text" に notes 入りのテキストが含まれる
5. コンボ一覧画面に戻り、ルート列で notes 入りテキストが表示されることを確認

## E2E シナリオ B: draftNotes 50文字超警告

1. コンボ編集画面で技セレクタ経由でステップを追加
2. notes 入力欄に 50文字以下を入力 → 通常の枠色
3. 51文字以上を入力 → 赤い枠色(警告)
4. 保存して、保存ラウンドトリップが正常動作することを確認(警告は UI のみ、保存は許可される)

## E2E シナリオ C: モーダルの DOM 整合性

1. ゴミ箱画面で完全削除ボタンクリック → PermanentDeleteConfirm 表示
2. ブラウザの開発者ツールで DOM を確認 → モーダルが document.body 直下に配置されている
3. 同じくコンボ編集画面で PUT 編集を試行 → PutConfirmDialog が body 直下に配置されている
4. ESC キー・背景クリックでキャンセル動作することを確認(挙動は M2-02 / M2-03 と同じ)

## E2E シナリオ D: TrashListRow の二重発火対策

1. ゴミ箱画面で行の始動状況セルをクリック
2. ブラウザの戻るボタンでゴミ箱画面に戻る → 1回の戻る操作でゴミ箱画面に戻る(履歴が二重登録されていない)
3. 始動状況セル以外(タグ列など)をクリックでも同様に動作

## E2E シナリオ E: 個別行のエラー表示

1. バックエンドサーバーを停止する(または存在しない ID にアクセスする状況を意図的に作る)
2. ゴミ箱画面で復元ボタンクリック → 行内にエラーメッセージが表示される(role="alert")
3. 同じく完全削除ボタンクリック → 行内にエラーメッセージが表示される
4. バックエンドを復活させて再操作 → 成功し、エラー表示が消える

## E2E シナリオ F: M2 全体の統合 E2E(中核確認)

1. 新規コンボ作成(レバーレス UI でレシピ入力、modifiers 編集 UI で notes 入力、本登録)
2. コンボ一覧で当該コンボのルート列に notes 入りテキストが表示される
3. コンボ詳細を表示、notes が括弧付きで表示
4. コピー機能で当該コンボをコピー → 入力中にリアルタイム重複検知バナー表示
5. メモを変更してコピー保存(POST 経由)
6. 元コンボを編集モードで開き、レシピを変更 → PUT 確認ダイアログ → 続行
7. 旧コンボがゴミ箱に移動、新コンボが本登録
8. ゴミ箱画面で旧コンボを確認、復元ボタンクリック
9. 復元後、コンボ一覧でレシピ・notes が正常表示(recipe_cache 再計算済み)
10. ゴミ箱画面で残ったコンボを完全削除
11. すべての E2E が一貫してエラーなく動作する
```

### 自己テスト結果

- `go test ./...` 全通過(19テスト、notation パッケージ)
- `pnpm test -- --run` 全通過(109テスト)
- `pnpm tsc --noEmit` 型エラーなし
- `pnpm build` 成功

### レビュー結果取り込み (2026-05-09)

Sonnet 4.6 によるレビュー (`docs/progress/m2-04-review.md`) の指摘を取り込み。

**取り込んだ指摘 (4件):**

1. TrashListRow.tsx: エラーメッセージに `復元に失敗しました:` / `完全削除に失敗しました:` の文脈を付加(指示書 §4.4.2 の形式に準拠)
2. TrashListRow.test.tsx: 始動状況セルクリックの二重発火テスト追加(指示書 §5.1.2 必須要件)
3. TrashListRow.test.tsx: 完全削除成功時のエラー非表示テスト追加
4. resolver_test.go: notes 空文字列(`Modifiers{Notes: ""}`)で括弧が出力されないことの明示的テスト追加

**取り込まなかった指摘 (3件):**

5. `applyFlags` 関数名リネーム — 軽微、diff 最小化を意図した判断を維持(将来対応可)
6. PutConfirmDialog ESC キーハンドラ追加 — M2-02 からの継続問題で M2-04 範囲外
7. PutConfirmDialog `role="dialog"` 位置移動 — 同上、M2-02 からの構造的問題で M2-04 範囲外

### M2 全体の完了宣言

M2-01〜M2-04 の全指示書が完了し、M2(編集系の本格化)は完了となります。

---

## M3-02: コンボへのタグ付け UI (2026-05-10)

### 実装完了

- **バックエンド**: `combo_tags` 中間テーブルへの書き込み・読み取りを全 API に統合
  - `CreateRequest.TagIDs`, `UpdateMetadataRequest.TagIDs`, `ComboResponse.Tags` を追加
  - `ReplaceTagAssociations(ctx, tx, comboID, tagIDs)` を repository 層に追加(DELETE 全件 + INSERT 一括)
  - `List` / `FindByID` でタグを 2 クエリ方式(IN 句)で一括取得・マージ
  - `ErrInvalidTagID` 定義、FK 制約違反を 400 + `INVALID_TAG_ID` に変換
  - `UpdateMetadata` / `Create` / `UpdateWithKeyChange` で TagIDs を処理
- **フロントエンド 型・フック**:
  - `Combo.tags: Tag[]`, `ComboSummary.tags: Tag[]` を追加
  - `CreateComboRequest.tagIds?: number[]`, `UpdateMetadataRequest.tagIds?: number[]` を追加
  - `useTagsForSelector` 新規作成(excludeCategories フィルタ付き軽量取得)
- **フロントエンド コンポーネント**:
  - `TagBadgeList` 新規作成(輝度判定でテキスト色自動計算、maxVisible/excludeCategories 対応)
  - `TagSelector` 新規作成(標準 HTML + Tailwind、検索フィルタ、新規タグ作成オプション)
  - `ComboEditorBasicFields`: タグ placeholder を `<TagSelector>` に差し替え、`BasicFieldsValue.tagIds` 追加
  - `ComboEditor`: `initialBasic` で `tagIds` 初期化、`buildCreatePayload`/`buildPatchPayload` に `tagIds` 追加
  - `ComboTableRow`: タグ列「-」を `<TagBadgeList maxVisible={3} excludeCategories={["mycombo_status"]}>` に差し替え(M1-05 暫定処理2 解消)
  - `ComboDetailMetadata`: タグ表示行(`<TagBadgeList size="md">`)を追加

### M1-05 暫定処理2 解消

コンボ一覧のタグ列が「-」固定だった暫定処理を解消。`combo_tags` から実データを取得して表示するよう変更。

### テスト

- `go test ./...` 全通過
- `pnpm vitest run` 全通過(139 テスト)
- `pnpm build` 成功(TypeScript 型エラーなし)

### E2E シナリオ(手動確認用)

**シナリオ A: タグ付きコンボ作成**
1. 新規コンボ登録画面を開く
2. タグフィールドをクリック → ドロップダウン表示
3. 既存タグを選択 → バッジが表示される
4. 保存 → コンボ一覧でタグバッジが表示される

**シナリオ B: 新規タグ作成**
1. タグフィールドをクリック → 「新しいタグ名」を入力
2. 「を新規作成」オプションをクリック → タグが選択される
3. 保存 → タグ管理画面で新タグが存在することを確認

**シナリオ C: タグ全解除**
1. タグ付きコンボを編集
2. バッジ下の削除ボタンで全タグを除去
3. 保存 → 一覧でタグなし表示

**シナリオ D: 存在しない tagId → 400**
```bash
curl -X POST http://localhost:47318/api/combos \
  -H "Content-Type: application/json" \
  -d '{"characterId":1,"isDraft":false,"tagIds":[9999],"steps":[]}'
# → 400 INVALID_TAG_ID
```

**シナリオ E: コンボ詳細でタグ表示**
1. タグ付きコンボの詳細画面を開く
2. メタデータセクションにタグバッジが表示される(size="md")

---

## M3-03: フィルタ・ソート・表示列カスタマイズ + browser-storage ヘルパ(2026-05-11 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go test ./...` 全通過 | ✅ |
| `pnpm test -- --run` 全通過(157 テスト、+10) | ✅ |
| `pnpm build` ビルド成功(tsc + vite) | ✅ |
| browser-storage.ts 新設 | ✅ |
| constants/combo-list.ts 新設 | ✅ |
| ComboFilterBar → ComboListFilters 置換 | ✅ |
| 進捗ログ更新 | ✅ |

### 新設ファイル

| ファイル | 用途 |
|---------|------|
| `web/src/lib/browser-storage.ts` | 共通 localStorage ヘルパ。M6/M7 で再利用する共有資産 |
| `web/src/lib/browser-storage.test.ts` | ユニットテスト(8件) |
| `web/src/constants/combo-list.ts` | ソート種別・状況コード値・表示列定義 |
| `web/src/features/combo/hooks/useColumnVisibility.ts` | 表示列カスタマイズフック(localStorage 永続化) |
| `web/src/features/combo/hooks/useComboListFilters.ts` | フィルタ・ソート状態管理フック(URL パラメータ連動) |
| `web/src/features/combo/components/ColumnVisibilityMenu.tsx` | 表示列カスタマイズ UI |
| `web/src/features/combo/components/ColumnVisibilityMenu.test.tsx` | コンポーネントテスト(3件) |
| `web/src/features/combo/components/ComboListFilters.tsx` | フィルタ・ソート統合 UI(ComboFilterBar 置換) |
| `web/src/features/combo/components/ComboListFilters.test.tsx` | コンポーネントテスト(7件) |

### 修正ファイル

- `internal/model/combo.go`: Position 定数追加(5値)
- `internal/repository/combo/repository.go`: ListFilter 拡張(TagIDs/Position/HitType/OpponentStance)、ソートホワイトリスト化
- `internal/api/combo/handler.go`: tag_ids/position/hit_type/opponent_stance クエリパラメータ解析追加
- `internal/api/combo/handler_test.go`: 新規テスト4件追加
- `internal/service/combo/service_test.go`: 新規テスト5件追加
- `web/src/features/combo/api.ts`: ComboListFilter に tagIds/position/hitType/opponentStance 追加
- `web/src/features/combo/components/ComboTable.tsx`: visibility props 対応
- `web/src/features/combo/components/ComboTableRow.tsx`: 条件描画(visibility)
- `web/src/pages/ComboListPage.tsx`: useComboListFilters/useColumnVisibility 統合
- `web/src/locales/ja.json` / `en.json`: フィルタ・ソート・表示列関連 i18n キー追加

### 指示書との乖離(開発者確認済み)

1. **Position 値**: 指示書の `any/center/corner` → 既存コードベースの5値(`mid_screen` 等)を採用
2. **OpponentStance 値**: 指示書の `jumping` → 既存の `airborne` を採用
3. **ソートカラム名**: API パラメータ名は実カラム名 `drive_gauge_consumed_total` / `sa_gauge_consumed_total` を使用

### 共通ヘルパ `browser-storage.ts` について

CLAUDE.md §10.X で許容された3用途のうちの1つ(表示列カスタマイズ)で利用開始。キー名 `combo-list-columns-v1`。後続マイルストーンでの再利用予定:
- M6: `combo-draft-<id>-v1`(下書き自動保存)
- M7: `virtual-controller-layout-v1`(仮想コントローラ選択保持)

---

## M3-04: マイコンボ画面 + useCharacters フック化(2026-05-12 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go test ./...` 全通過 | ✅ |
| `pnpm exec vitest run` 全通過（190 テスト） | ✅ |
| `pnpm exec tsc --noEmit` 型エラーなし | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| `grep -rn 'CHARACTER_NAMES' web/src/` → 0件 | ✅ |
| `curl /api/games/1/characters` → items 配列返却 | ✅ |
| 進捗ログ更新 | ✅ |

### スコープ拡張: バックエンド Character API 新規実装

Character API (`GET /api/games/{id}/characters`) が未実装であることが判明。
Plan Mode で開発者に確認の上、DES-002 §4.2 で定義されたエンドポイントを本マイルストーン内で3層パターン（handler→service→repo）で新規実装した。
（開発者からスコープ拡張の指示を受領済み。設計書に定義済みの API のため CHANGE 通知書は不要と判断。）

### 実装内容

#### バックエンド（Character API + MyComboStatus 定数）

- `internal/repository/character/repository.go`: ListByGame メソッド（SQL 直結）
- `internal/service/character/service.go`: 薄い pass-through + gameID バリデーション
- `internal/service/character/service_test.go`: 正常/不正 gameID テスト
- `internal/api/character/handler.go`: List ハンドラ（`{"items": [...]}` ラッパー形式）
- `internal/api/character/routes.go`: `GET /games/:gameId/characters` ルート登録
- `internal/api/character/handler_test.go`: dbtest.Setup 使用の統合テスト
- `internal/api/character/doc.go`: パッケージドキュメント
- `cmd/combomgr/main.go`: DI 配線 + ルート登録追加
- `internal/model/tag.go`: MyComboStatus 定数（in_use/practicing/reduced）+ タグ名マップ追加

#### フロントエンド（useCharacters + マイコンボ画面）

- `web/src/constants/mycombo.ts`: MyComboStatus 列挙定数（バックエンド同期）
- `web/src/features/character/api/characterApi.ts`: Character API クライアント
- `web/src/features/character/hooks/useCharacters.ts`: useCharacters + useCharacterName フック
- `web/src/features/character/hooks/useCharacters.test.ts`: フックテスト（7件）
- `web/src/features/combo/components/DuplicateRealtimeWarning.tsx`: CHARACTER_NAMES → useCharacterName 差し替え
- `web/src/features/mycombo/hooks/useMyComboStatusCounts.ts`: ステータス別件数集計フック
- `web/src/features/mycombo/hooks/useMyComboStatusCounts.test.ts`: テスト（4件）
- `web/src/features/mycombo/components/CharacterInfoBar.tsx`: キャラ情報バー（件数ダッシュボード付き）
- `web/src/features/mycombo/components/CharacterInfoBar.test.tsx`: テスト（4件）
- `web/src/features/mycombo/components/MyComboStatusTabs.tsx`: 3タブ（使用中/練習中/頻度低下）+ カウントバッジ
- `web/src/features/mycombo/components/MyComboStatusTabs.test.tsx`: テスト（3件）
- `web/src/features/mycombo/components/CharacterSelector.tsx`: キャラ切替プルダウン基盤（1キャラ時は disabled）
- `web/src/features/mycombo/components/CharacterSelector.test.tsx`: テスト（3件）
- `web/src/features/mycombo/components/MyComboPage.tsx`: マイコンボメインページ
- `web/src/features/mycombo/components/MyComboPage.test.tsx`: テスト（4件）
- `web/src/pages/MyComboPageRoute.tsx`: ページルートラッパ
- `web/src/router.tsx`: `/mycombo` ルート追加
- `web/src/pages/ComboListPage.tsx`: マイコンボナビリンク追加
- `web/src/pages/TrashPage.tsx`: マイコンボナビリンク追加
- `web/src/pages/TagManagementPageRoute.tsx`: マイコンボナビリンク追加
- `web/src/locales/ja.json` / `en.json`: myCombo セクション i18n キー追加

### 設計判断

1. **ComboListFilters 非再利用**: ソート・フィルタが一体のため MyComboPage 用にシンプルなソート+列カスタマイズ UI を自作
2. **URL クエリ管理**: `useComboListFilters` は status パラメータを上書きするため、MyComboPage では独自の `useSearchParams` で管理
3. **タグ ID ルックアップ**: status → MYCOMBO_STATUS_TAG_NAMES → タグ名照合 → tag.id → useCombos({ tagIds }) のフロー
4. **buildDuplicateLabel 引数追加**: 非コンポーネント関数のため hook 呼び出し不可 → `characterName: string` 引数を追加して外出し

---

## M3-05: コンボ一覧仕上げ + エラーレスポンス共通化(2026-05-15 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go test ./...` 全通過 | ✅ |
| `pnpm exec vitest run` 全通過（203 テスト） | ✅ |
| `pnpm exec tsc -b`（型エラーなし） | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| 進捗ログ更新 | ✅ |

### CHANGE-010 取り込み: エラーレスポンス共通化

#### 変更内容

`internal/model/api_error.go` に共通型 `APIError` / `APIErrorResponse` を新設し、5 ハンドラの独自エラー型をすべて置き換えた。

| ハンドラ | 削除した独自型 | 置き換え先 |
|---------|------------|----------|
| tag | `tagErrorDetail` / `tagErrorBody` / `tagErrorResponse` | `model.APIErrorResponse` |
| character | `charErrorBody` / `charErrorResponse` | `model.APIErrorResponse` |
| combo | `ErrorResponse`（dto.go） | `model.APIErrorResponse` |
| preset | `map[string]string` | `model.APIErrorResponse` |
| move | `map[string]string` | `model.APIErrorResponse` |

#### 後方非互換変更の周知（combo ハンドラ）

**combo ハンドラのみ**、エラーレスポンスの JSON 構造が変更された:

- **旧形式（フラット）**: `{"error": "not_found", "message": "..."}`
- **新形式（ネスト）**: `{"error": {"code": "not_found", "message": "..."}}`

tag / character / preset / move ハンドラは元から `{"error": {"code": "...", "message": "..."}}` ネスト形式だったため影響なし。

フロントエンド側は以下を対応済み:
- `ComboErrorResponse` 型をネスト形式に更新（`web/src/features/combo/types.ts`）
- `ApiError` クラスの `validations` getter と `requestJSON` のエラーパース修正（`web/src/features/combo/api.ts`）
- `useRestoreCombo` / `usePermanentDelete` のエラーパース修正、テストモックも新形式に更新

#### Validations の Details 格納

バリデーションエラー（Create / UpdateWithKeyChange）は以下の形式で返す:
```json
{
  "error": {
    "code": "validation_failed",
    "message": "バリデーションエラーがあります",
    "details": { "validations": { "issues": [...] } }
  }
}
```

### M1-05 暫定処理の解消

#### 1. defaultRecipe（暫定処理1・レシピ列が "-" 固定だった問題）

- サービス層 `List()` が `recipe_cache` JSON からプリセット ID=1 のレシピ文字列を抽出して `combo.DefaultRecipe` にセット
- `ComboResponse.DefaultRecipe string json:"defaultRecipe"` を追加
- `ComboTableRow.tsx` の `recipePreview = "-"` を `combo.defaultRecipe || "-"` に置き換え

#### 2. starterMoveCode（暫定処理3・始動技が ID 表示だった問題）

- リポジトリ層 `List()` が `findMoveCodesByIDs()` バッチクエリで始動技コードを取得し注入
- `ComboResponse.StarterMoveCode string json:"starterMoveCode"` を追加
- `formatStarterStatus()` が `starterMoveCode` を優先表示するよう更新

### M3-03 持ち越し課題の解消: 空状態メッセージ改善

- `useComboListFilters` に `hasActiveFilters` / `clearFilters` を追加
- `ComboTable` がフィルタ適用中の空状態で「フィルタ条件にマッチするコンボがありません」+「フィルタを解除」ボタンを表示
- `MyComboPage` の空状態に「この状態のコンボはありません」メッセージを追加

### M2-04 持ち越し課題（RecipeBuilder console.warn テスト）の扱い

M2-04 の実際の実装は `console.warn` ではなく視覚的 UI 警告（赤ボーダー + 文字数メッセージ）で実装されている。既存テスト4件（notes 入力欄の存在、50文字以下で警告クラスなし、51文字以上で border-red 付与、文字数メッセージ表示）がこの実装を網羅しているため、追加テストなしで完了とした。

**ただし P-01 として既知課題を残す**: 指示書 M3-05 §4.4 は `console.warn` の追加とテスト3ケースの追加を要求しており、実装との乖離がある。後続マイルストーンで `RecipeBuilder.tsx` に `console.warn` を追加し、`vi.spyOn(console, 'warn')` による3テストケースを追加する必要がある。

### 設計判断

1. **defaultRecipe の取得方式**: `recipe_cache` 活用方式（追加クエリ不要、サービス層で JSON パース）を採用。指示書の「案Y（steps バッチロード）」より低コスト。開発者確認済み。
2. **Validations の格納先**: `APIError.Details` に `map[string]any{"validations": result}` として格納。開発者確認済み。
3. **5 ハンドラ全て統一**: 指示書の3ハンドラ（tag/character/combo）に加え、preset / move も同一方針で統一。開発者確認済み。

### M3 全体サマリ（M3-01 〜 M3-05）

| マイルストーン | 内容 | 完了日 |
|--------------|------|-------|
| M3-01 | タグ機能 + タグ管理 UI | 2026-05-10 |
| M3-02 | コンボ-タグ紐付け | 2026-05-11 |
| M3-03 | コンボ一覧フィルタ拡張 + 列表示カスタマイズ | 2026-05-11 |
| M3-04 | マイコンボ画面 + useCharacters フック化 | 2026-05-12 |
| M3-05 | コンボ一覧仕上げ + エラーレスポンス共通化（CHANGE-010） | 2026-05-15 |

M3（マイコンボ系）のすべてのマイルストーンが完了。次は M4（セットプレイ系）に着手。

---

## M4-00: RecipeBuilder console.warn 実装 + テスト3ケース追加(2026-05-16 完了)

### 背景

m3-to-m4-handover §4.1 持ち越し課題 P-01 の清算。M3-05 指示書 §4.4 の前提（「M2-04 で RecipeBuilder に console.warn 実装済み」）が誤りだったため、M3-05 では取り込まずに持ち越した課題を本マイルストーンで解消。retrospective-log §1 パターン A（既存実装の確認漏れ）の事例として記録継続。

### §3.4 着手前確認結果

| 確認項目 | 期待 | 実態 | 判定 |
|---------|------|------|------|
| §3.4.1 RecipeBuilder.tsx の console.warn | 検出ゼロ | 検出ゼロ | ✅ |
| §3.4.2 ModifiersEditor.tsx の console.warn | 1〜2件検出 | 検出ゼロ（未実装） | ⚠️ 参考実装なしで指示書 §4.1.2 のパターンを直接使用 |
| §3.4.3 既存テストケース数 | 4件 | 4件存在 | ✅ |
| §3.4.4 console.warn スパイ方式 | vi.spyOn 方式 | console 系スパイなし（新規導入） | ✅ |
| §3.4.5 draftNotes の型 | string / useState | `useState<string>("")` + `NOTES_MAX_LENGTH = 50` | ✅ |

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `pnpm test` 全通過（209 テスト: 既存 202 + 新規 3 + RecipeBuilder 既存 4） | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| TypeScript 型エラーなし | ✅ |
| RecipeBuilder.tsx に useEffect + console.warn 追加 | ✅ |
| RecipeBuilder.test.tsx に3ケース追加（新規 describe ブロック） | ✅ |
| 既存4ケース回帰なし | ✅ |
| 進捗ログ更新 | ✅ |

### 実装内容

- `web/src/features/combo/components/RecipeBuilder.tsx`: `useEffect` import 追加、`draftNotes.length > 50` 時に `console.warn("draftNotes が 50 文字を超えています: N 文字")` を発火する `useEffect` を追加（依存配列 `[draftNotes]`）
- `web/src/features/combo/components/RecipeBuilder.test.tsx`: `describe("RecipeBuilder draftNotes 50文字超 console.warn 警告", ...)` ブロックに3ケースを追加（50文字以下未発火 / 51文字以上1回発火＋文言確認 / 超過→減少時の過剰発火なし）

### P-01 解消確認

handover §4.1 持ち越し課題 P-01「RecipeBuilder console.warn 未実装」を本マイルストーンで清算。残る持ち越し課題: L-01（M4-04）、L-02 / L-03（M5 以降または M7）。

### 動作確認手順（開発者向け E2E シナリオ A）

1. `cd web && pnpm dev` で開発サーバーを起動
2. ブラウザでコンボ登録画面（`/combos/new`）を開く
3. ブラウザの開発者ツール（F12）→ Console タブを開く
4. レシピステップの「ステップメモ(任意)」入力欄に 51 文字以上を入力
5. 期待: Console に「draftNotes が 50 文字を超えています: 51 文字」のような警告が表示される
6. 入力を 50 文字以下に減らす → 追加の警告が表示されないことを確認
7. 視覚的 UI 警告（赤ボーダー + 文字数メッセージ）が引き続き正しく表示されることを確認

---

## M4-00b: ModifiersEditor console.warn 実装 + テスト3ケース追加(2026-05-16 完了)

### 背景

M4-00 §3.4.2 着手前確認で発見された「隠れ P-01 相当」課題の清算。M2-04 設計担当が ModifiersEditor / RecipeBuilder 両側に console.warn を実装したつもりで、実際には視覚的 UI 警告のみだった M2-04 設計担当ミスの双子事例（retrospective-log §1 パターン A）。

### §3.4 着手前確認結果

| 確認項目 | 期待 | 実態 | 判定 |
|---------|------|------|------|
| §3.4.1 ModifiersEditor.tsx の console.warn | 検出ゼロ | 検出ゼロ | ✅ |
| §3.4.2 警告対象フィールド特定 | notes 系フィールド | `localNotes`（`useState<string>(step.modifiers?.notes ?? "")`）+ `NOTES_MAX_LENGTH = 50` 定数使用済み | ✅ 単一フィールドのみ・確認不要 |
| §3.4.3 既存テストケース数 | M2-04 実装分 | 7ケース（`describe("ModifiersEditor", ...)`）、156行 | ✅ |
| §3.4.4 console.warn スパイ方式 | M4-00 と同パターン | ModifiersEditor.test.tsx には spy なし（新規導入） | ✅ |

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `pnpm test` 全通過（212 テスト: 既存 209 + 新規 3） | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| TypeScript 型エラーなし | ✅ |
| ModifiersEditor.tsx に useEffect + console.warn 追加 | ✅ |
| ModifiersEditor.test.tsx に3ケース追加（新規 describe ブロック） | ✅ |
| 既存7ケース回帰なし | ✅ |
| RecipeBuilder 側（M4-00）の7ケース回帰なし | ✅ |
| 進捗ログ更新 | ✅ |

### 実装内容

- `web/src/features/combo/components/ModifiersEditor.tsx`: `useEffect` import 追加、`localNotes.length > NOTES_MAX_LENGTH` 時に `console.warn("localNotes が 50 文字を超えています: N 文字")` を発火する `useEffect` を追加（依存配列 `[localNotes]`、`NOTES_MAX_LENGTH` 定数を再利用）
- `web/src/features/combo/components/ModifiersEditor.test.tsx`: `describe("ModifiersEditor localNotes 50文字超 console.warn 警告", ...)` ブロックに3ケースを追加（50文字以下未発火 / 51文字以上1回発火＋文言確認 / 超過→減少時の過剰発火なし）

### 隠れ P-01 相当の清算確認

M4-00 §3.4.2 発見の「ModifiersEditor 側 console.warn 未実装」を本マイルストーンで清算。RecipeBuilder（M4-00）と ModifiersEditor（M4-00b）の両側で console.warn パターンが揃い、将来課題 §8.3「警告ヘルパフック統一」の前提条件が整った。

### 動作確認手順（開発者向け E2E シナリオ A）

1. `cd web && pnpm dev` で開発サーバーを起動
2. ブラウザでコンボ登録画面（`/combos/new`）を開く
3. ブラウザの開発者ツール（F12）→ Console タブを開く
4. レシピステップを1件追加し、ステップ行の編集ボタンで ModifiersEditor（修飾子編集ダイアログ）を開く
5. 「メモ」テキストエリアに 51 文字以上を入力
6. 期待: Console に「localNotes が 50 文字を超えています: 51 文字」のような警告が表示される
7. メモを 50 文字以下に減らす → 追加の警告が表示されないことを確認
8. 視覚的 UI 警告（赤ボーダー）が引き続き正しく表示されることを確認
9. RecipeBuilder 側（draftNotes）も独立して動作することを確認（片方の発火が他方に影響しない）

---

## M4-01: セットプレイ ドメイン バックエンド基盤(2026-05-16 完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go build ./...` ビルド成功 | ✅ |
| `go vet ./...` エラーなし | ✅ |
| `go test ./...` 全通過（既存 + 新規回帰なし） | ✅ |
| E2E シナリオ A〜F 全通過 | ✅ |

### §3.4 着手前確認結果

| 確認項目 | 結果 |
|---------|------|
| §3.4.1 Setup 系テーブル DDL | ✅ `migrations/000001_init_schema.up.sql` で setups(L165-176)、setup_steps(L181-188)、combo_setups(L193-197) 確認。CASCADE は物理削除のみ発火 → 案 P1 採用 |
| §3.4.2 Notation サービス層 | ✅ Service interface + `service` struct、cache.go の Recompute/Delete 系関数を確認。セットプレイ拡張が必要 |
| §3.4.3 既存 combo ハンドラの DTO 構造 | ✅ `CreateRequest` の TagIDs 後に Setups フィールド予約位置を確認 |
| §3.4.4 共通エラー型 | ✅ `model.APIError` / `model.APIErrorResponse` / `ValidationResult` 確認 |
| §3.4.5 トランザクション扱い | ✅ `s.db.BeginTx` + `defer rollback` + repo に `*sql.Tx` パターン確認。`sqlRunner` interface 確認 |
| §3.4.6 SUPP-001 §7.1/§7.2/§7.5 | ✅ 案 X 採用、トランザクション境界、プリセット連動、削除時挙動を確認 |

### 実装内容

#### 新規作成ファイル
- `internal/repository/setup/repository.go` — setup CRUD リポジトリ（20+ メソッド）
- `internal/service/setup/validate.go` — VAL-S01〜S05 バリデーション
- `internal/service/setup/service.go` — setup サービス層（7 メソッド）
- `internal/service/setup/duplicate_keys.go` — `CalcSetupRecipeHash`（SHA-256）
- `internal/api/setup/handler.go` — 7 エンドポイントのハンドラ
- `internal/api/setup/dto.go` — リクエスト/レスポンス DTO + 変換ヘルパ
- `internal/api/setup/routes.go` — `RegisterRoutes`
- `internal/service/notation/setup_resolver.go` — `ResolveSetupRecipe` / `RecomputeSetupCache` / `DeleteSetupCache` / `ComputeSingleSetupCache`

#### テストファイル
- `internal/repository/setup/repository_test.go` — FindDuplicateInCombo（VAL-S04 SQL 正確性）、FindByID + steps
- `internal/service/setup/validate_test.go` — VAL-S01〜S05 全件カバー
- `internal/service/setup/service_test.go` — CRUD 正常系 + 全 VAL 異常系 + リンク + version conflict + 論理削除
- `internal/service/notation/setup_resolver_test.go` — cache hit/miss、RecomputeSetupCache、DeleteSetupCache、RecomputePresetCache 拡張、DeletePresetCache 拡張
- `internal/api/setup/handler_test.go` — 全エンドポイント正常系 + 異常系 + camelCase JSON 確認

#### 修正ファイル
- `internal/service/notation/service.go` — Service interface に 4 メソッド追加、constructor に setupRepo 引数追加
- `internal/service/notation/cache.go` — `RecomputePresetCache` / `DeletePresetCache` にセットプレイループ追加
- `internal/api/combo/dto.go` — `CreateRequest` に `Setups json.RawMessage` フィールド予約
- `internal/api/combo/handler.go` — `len(req.Setups) > 0` 時の `slog.Warn` 追加
- `cmd/combomgr/main.go` — setup DI 配線 + `notation.New` 引数追加

### 設計判断

| 項目 | 採用方針 |
|------|---------|
| combo_setups 論理削除時 | 案 P1: サービス層で明示的 DELETE（CASCADE は物理削除のみ発火） |
| recipe_cache 配置 | 案 R2: `setups.recipe_cache` カラム（JSON map） |
| combo CreateRequest.Setups | `json.RawMessage` で予約（循環 import 回避、M4-04 で本実装） |
| CreateSetup 時のコンボ存在確認 | E2E テスト中に発見、service 層に `ComboExists` チェック追加 |

### E2E シナリオ結果

- **A** (CRUD ライフサイクル): setup 作成 → recipe_cache 生成 → metadata 更新 → recipe 変更 → cache 更新 → 論理削除 → 404 確認 ✅
- **B** (VAL-S05): `comboId=0` → 400 `invalid_combo_id`、`comboId=99999` → 404 `not_found` ✅
- **C** (VAL-S04): 同一コンボに同一レシピ → 400 `validation_failed` (VAL-S04) ✅
- **D** (リンク操作): setup-links create → 複数紐付き確認 → delete → 元に戻る → 冪等 → 404 ✅
- **E** (notation 連動): recipe_cache 自動生成 → recipe 変更で cache 更新 ✅
- **F** (M3 回帰): combo 作成（setups なし → 正常、setups あり → slog.Warn + 正常処理） ✅

---

## M4-02: セットプレイ単体 UI + コンボ詳細展開 + 紐付け操作 UI(2026-05-17 完了)

### 実施内容

#### バックエンド M4-01 補修 2 件

**補修 A: `GET /api/setups` エンドポイント追加**
- `internal/repository/setup/repository.go`: `ListByCharacterID`、`ListSetupsByComboID` メソッド追加
- `internal/service/setup/service.go`: `ListSetups(ctx, characterID *int64)`、`ListSetupsByComboID(ctx, comboID int64)` 追加
- `internal/api/setup/handler.go`: `SetupListResponse` 型定義 + `ListSetups` ハンドラ追加
- `internal/api/setup/routes.go`: `GET /setups` ルート追加

**補修 B: `ComboDetail` に `setups` フィールド追加**
- `internal/api/combo/dto.go`: `SetupSummary` 構造体 + `ComboResponse.Setups []SetupSummary` フィールド追加
- `internal/api/combo/handler.go`: `Handler.setupSvc` フィールド追加、`Get` ハンドラでセットプレイ埋め込み
- `cmd/combomgr/main.go`: `comboHandler` の初期化順序を `setupService` の後に移動

#### フロントエンド setup フィーチャ新設

**新規作成ファイル(20 ファイル)**

- `web/src/features/setup/types.ts`: `Setup`, `SetupStep`, `SetupResponse`, `SetupSummary`, `SetupStepInput`, `CreateSetupInput`, `UpdateSetupInput`, `SetupListResponse`
- `web/src/features/setup/api/setupApi.ts` + `.test.ts`: fetchJSON ベース API クライアント 7 関数
- `web/src/features/setup/hooks/useSetup.ts` + `.test.ts`: 単一取得フック
- `web/src/features/setup/hooks/useCreateSetup.ts`: 新規作成 mutation
- `web/src/features/setup/hooks/useUpdateSetup.ts`: 更新 mutation(楽観的排他)
- `web/src/features/setup/hooks/useDeleteSetup.ts`: 論理削除 mutation
- `web/src/features/setup/hooks/useSetupLinks.ts` + `.test.ts`: 紐付け追加・解除 mutation
- `web/src/features/setup/hooks/useCharacterSetups.ts` + `.test.ts`: キャラ別 setup 候補フック
- `web/src/features/setup/components/SetupBasicInfoForm.tsx` + `.test.tsx`: 基本情報フォーム
- `web/src/features/setup/components/SetupRecipeEditor.tsx` + `.test.tsx`: レシピ入力(VirtualController + ModifiersEditor 再利用)
- `web/src/features/setup/components/SetupAccordionItem.tsx` + `.test.tsx`: コンボ詳細アコーディオン行
- `web/src/features/setup/components/LinkExistingSetupModal.tsx` + `.test.tsx`: 既存紐付けモーダル
- `web/src/pages/SetupEditorPage.tsx` + `.test.tsx`: セットプレイ登録・編集画面

**修正ファイル(4 ファイル)**

- `web/src/features/combo/types.ts`: `import type { SetupSummary }` 追加、`ComboDetail.setups?: SetupSummary[]` フィールド追加
- `web/src/pages/ComboDetailPage.tsx`: セットプレイ展開セクション(DES-005 §5.6 item 8)実装、紐付けモーダル追加
- `web/src/pages/ComboEditorPage.tsx`: 「既存セットプレイから紐付け」ボタン追加(編集モード時のみ表示)
- `web/src/router.tsx`: `/combos/:comboId/setups/new` と `/setups/:setupId` ルート追加

### 設計判断

| 項目 | 採用方針 |
|------|---------|
| useCharacterSetups API | 案 A1: M4-01 補修で `GET /api/setups?characterId=X` を追加 |
| ComboDetail.setups 取得 | 案 B1: M4-01 補修で ComboResponse に setups フィールド埋め込み |
| SetupSummary 型の配置 | `setup/types.ts` に定義し `combo/types.ts` が `import type` で参照(type-only で循環無害) |
| SetupEditorPage テストの OOM 対策 | `useEffect([setupQ.data])` の依存が毎レンダーで新オブジェクト参照になり無限ループ → モックで安定参照を返すよう修正(module スコープ const) |
| FR011 候補セクション | 本マイルストーンでは非表示(コードコメントで M4-03 で実装予定を明記) |

### テスト結果

- `go test ./...`: 全パッケージ通過
- `pnpm test -- --run`: 43 ファイル 249 テスト全通過
- `pnpm build`: 成功(438.67 kB JS / 22.02 kB CSS)

---

## M4-02 完了後対応: レビュー指摘取り込み + E2E 不具合修正(2026-05-17)

M4-02 本体完了後、機械レビュー 2 回と開発者 E2E テストを経て以下を実施。

### 第1回レビュー指摘の取り込み

`docs/progress/m4-02-review.md`(第1回)の指摘を反映。

- バックエンド:
  - `GET /api/setups` の `characterId` 必須バリデーション追加(未指定・非数値で 400 `invalid_query_parameter`)
  - `internal/api/combo/dto.go` の `Setups` フィールドから `omitempty` 除去(0 件時も `"setups":[]` を返す)
  - handler / service / repository / combo handler にテスト追加
- フロントエンド:
  - `SetupSummary` を `extends Omit<Setup, "createdAt" | "updatedAt">` に修正(Go の軽量型と整合)
  - `useCombo` の queryKey を number に正規化(`parseInt`)— string/number 不一致でキャッシュ無効化が空振りする問題を解消
  - `SetupBasicInfoForm` から未使用の `mode` prop を削除
  - mutation フックテスト 3 ファイル追加

### SetupAccordionItem UX 修正(指示書 v1.0.3 §4.7)

E2E 指摘を受け設計担当と協議。DES-005 §5.6 アクション(セットプレイ行クリック=編集画面遷移)に実装を整合。

- 行ヘッダークリック = `/setups/:setupId` へ遷移、展開アイコン(▶/▼)= 開閉トグル、`stopPropagation` で領域分離
- `編集` ボタンを廃止(行クリックが編集遷移の直接表現のため)、`onEdit` prop は遷移上書き用に存置
- 紐付け解除ボタンに `stopPropagation` 追加

### 第2回レビュー

`docs/progress/m4-02-review.md`(第2回、v1.0.3 基準)で **完了承認**。取り込み修正なし。`SetupRecipeEditor.tsx` の `as any` キャストは低優先度(M5 リファクタ候補)として見送り。

### E2E 不具合修正 2 件

開発者 E2E 再テストで判明した実装バグ 2 件を修正。

- **Issue D(紐付け解除後に画面が再描画されない)**: 共通ヘルパ `fetchJSON`(`web/src/lib/api-client.ts`)が末尾で必ず `res.json()` を呼ぶため、204 No Content を返す DELETE 系エンドポイントで `SyntaxError` を throw → ミューテーションが `onError` に落ち、キャッシュ無効化・`refetch` が発火しなかった。`fetchJSON` に「204 のとき `undefined` を返す」処理を追加して根本修正。`setupApi.remove`(`DELETE /api/setups/:id`、204)の同種潜在バグも同時解消。
- **技名表示(セットプレイのステップが技コードで表示される)**: `SetupRecipeEditor.tsx` が存在しないフィールド `move.name` を参照していた(正しくは `move.nameJa`)。`nameJa` 参照に修正。あわせて `movesById` の型を `Move` に正し、不要になった `movesById as any` キャストを除去。コンボ側 `StepRow` は元から `nameJa` を使用しており影響なし。

### 課題・TODO(M5 以降)

- `SetupRecipeEditor.tsx` の `step ... as any` キャスト 1 箇所 — `SetupStepInput` と `ModifiersEditor` 期待型(`InternalStep`)の乖離。型を正式対応させて解消(M5 リファクタ候補)。`movesById as any` は技名修正に伴い解消済み。
- `useDeleteCombo` / `usePermanentDelete` の raw fetch 個別実装は、`fetchJSON` の 204 対応により `fetchJSON<void>` へ統一可能(任意リファクタ)。
- API クライアント層テストの注意点: `setupApi.test.ts` は `fetchJSON` をフルモックしていたため Issue D(204 非対応)を検出できなかった。void/DELETE 系はヘルパの実挙動を含むテストが望ましい。

### 最終テスト結果(完了後対応を含む)

- `go test ./...`: 全パッケージ通過
- `pnpm exec vitest run`: 46 ファイル 256 テスト全通過
- `pnpm build`: 成功

---

## M4-03: FR011 転用候補 API + knockdown_advantage 確認モーダル

### 実装内容

1. **FR011 候補抽出 API 本実装**: `GET /api/combos/{id}/setup-candidates` — 同一キャラ + 同一 knockdown_advantage の他コンボに紐付く setup を候補として返す。リポジトリ層で JOIN クエリ、サービス層で `FindComboIDsBySetupIDs` 一括取得(N+1 回避)。`SetupCandidateSummary` 軽量型(createdAt/updatedAt/steps 除外)を導入。
2. **コンボ更新 API に `setupCarryOptions` パラメータ追加**: PATCH(`UpdateMetadata`)・PUT(`UpdateWithKeyChange`)両方で `carry_all` / `unlink_all` / `individual` の 3 モードをサポート。combo_setups 操作メソッド 3 件(`DeleteComboSetupsByComboID` / `Excluding` / `Count`)を combo リポジトリに追加。
3. **knockdown_advantage 変更確認モーダル**: `KnockdownAdvantageChangeModal` コンポーネント新設。`ComboEditor` で KA 変更検知 → モーダル → `proceedSave(options)` の流れ。(a)(b) 両保存方式で発火。
4. **候補表示 UI**: `useSetupCandidates` フック + `SetupCandidateList` コンポーネント新設。`ComboDetailPage` に候補セクション追加(0 件時は非表示)。

### 機械レビュー(第 1 回)

`docs/progress/m4-03-review.md` — 重大問題 5 件 + 軽微問題 3 件を検出。完了承認保留。

### レビュー指摘修正

| 問題 | 修正内容 |
|------|---------|
| B: `invalid_setup_carry_mode` が 500 返却 | `ErrInvalidSetupCarryMode` sentinel error を追加し、ハンドラで 400 返却に修正 |
| B: `missing_setup_carry_options` 未実装 | KA 変更 + setups ≥ 1 + carryOptions nil → `ErrMissingSetupCarryOptions` バリデーション追加(PATCH/PUT 両方) |
| C: `GetSetupCandidates` エラーコード不正 | `"invalid_param"` → `"invalid_combo_id"` に修正 |
| D: バックエンドテスト大幅不足 | setup service(6 件)、setup repo(5 件)、combo service(11 件)、combo repo(3 件)テスト追加 |
| A: フロントエンドテスト 5 件未作成 | `useSetupCandidates.test.ts`、`SetupCandidateList.test.tsx`、`KnockdownAdvantageChangeModal.test.tsx`、`ComboDetailPage.test.tsx`、`ComboEditorPage.test.tsx` 新設 |
| F: `comboReader.FindByID` エラー粗粒度 | `errors.Is(comborepo.ErrNotFound)` で分岐、他エラーは wrap して返却 |
| G: topMessage 未実装 | PATCH + KA 変更なし + linkedSetups ≥ 1 で「紐づくセットプレイ N 件を引き継ぎました」表示 |
| H: Props 型 `SetupSummary[]` vs `SetupResponse[]` | 見送り(機能的問題なし、Props 最小化観点から適切) |

### E2E シナリオ手順書

以下のシナリオを開発者がブラウザで実機確認すること。

**シナリオ A: 候補表示(正常系)**
1. KA=25 のコンボ A を作成、セットプレイを紐付け
2. 同キャラ・KA=25 のコンボ B を作成
3. コンボ B 詳細画面を開く → 候補セクションにコンボ A のセットプレイが表示
4. 「このコンボにも紐付ける」ボタンを押す → 紐付け成功、候補から消える

**シナリオ B: 候補表示(0 件)**
1. KA=NULL のコンボ詳細画面を開く → 候補セクション非表示

**シナリオ C: KA 変更 + carry_all (PATCH)**
1. KA=25 のコンボにセットプレイ 2 件を紐付け
2. 編集画面で KA を 30 に変更、保存 → モーダル表示
3. 「すべて引き継ぐ」選択 → 保存成功、セットプレイ 2 件が残っている

**シナリオ D: KA 変更 + unlink_all (PATCH)**
1. 同上の初期状態
2. KA を変更、「紐付けをすべて外す」選択 → セットプレイ 0 件

**シナリオ E: KA 変更 + individual (PATCH)**
1. 同上の初期状態
2. KA を変更、「個別に選択」→ 1 件のみチェック → セットプレイ 1 件のみ残る

**シナリオ F: KA 変更 + carry_all (PUT)**
1. キー変更(position 変更)+ KA 変更 + セットプレイ紐付きコンボ
2. 保存 → KA モーダル → 「すべて引き継ぐ」→ PUT 確認ダイアログ → 保存成功
3. 新コンボにセットプレイが転写されている

**シナリオ G: KA 未変更(PATCH)**
1. KA=25 のコンボにセットプレイ 2 件紐付き
2. KA 以外のメタデータを変更して保存 → モーダル非表示、即座に保存成功
3. topMessage に「紐づくセットプレイ 2 件を引き継ぎました」が表示

**シナリオ H: API 直接呼び出し(missing_setup_carry_options)**
1. `curl -X PATCH /api/combos/{id} -d '{"version":N,"knockdownAdvantage":30}'`（carryOptions なし、紐付き setup あり）
2. → 400 + `missing_setup_carry_options`

**シナリオ I: API 直接呼び出し(invalid_setup_carry_mode)**
1. `curl -X PATCH /api/combos/{id} -d '{"version":N,"knockdownAdvantage":30,"setupCarryOptions":{"mode":"bad"}}'`
2. → 400 + `invalid_setup_carry_mode`

### テスト結果

- `go test ./...`: 全パッケージ通過
- `pnpm exec vitest run`: 51 ファイル 280 テスト全通過
- `go build ./...` + `go vet ./...`: 成功
- `pnpm build`: 成功

---

## M4-04: コンボ + セットプレイ同時登録(2026-05-20 実装完了)

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go build ./...` ビルド成功 | ✅ |
| `go vet ./...` 問題なし | ✅ |
| `go test ./...` 全通過 | ✅ |
| `pnpm exec tsc --noEmit` 型エラーなし | ✅ |
| `pnpm exec vitest run` 全通過(54 ファイル 297 テスト) | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| curl 動作確認(setups なし / あり / バリデーションエラー) | ✅ |

### 実装内容

#### バックエンド

1. **`internal/service/setup/service.go`** — `CreateSetupInTx` メソッド追加
   - 外部 tx を受け取り、ComboExists チェックをスキップ（同一 tx 内でコンボ作成直後のため）
   - バリデーション（VAL-S01〜S05）は通常通り実行
   - 既存 `CreateSetup` は変更なし

2. **`internal/service/combo/service.go`** — setupSvc 依存追加 + Create 拡張
   - `service` 構造体に `setupSvc` フィールド追加、`New()` 引数追加
   - `CreateInput` に `Setups []setupsvc.CreateSetupInput` フィールド追加
   - `Create()` 内でタグ処理後・コミット前に setup 一括作成
   - setup バリデーションエラー時: `setups[i].field` プレフィックス付き Issue にマージ → 明示的 `tx.Rollback()` → `(nil, result, nil)` 返却

3. **`internal/api/combo/dto.go`** — `Setups json.RawMessage` → `[]BundledSetupRequest` に変更
   - `BundledSetupRequest` / `BundledSetupStepRequest` DTO 新設
   - `toServiceCreateInput()` に Setups 変換ロジック追加

4. **`internal/api/combo/handler.go`** — Create ハンドラ修正
   - setups 警告ログ削除
   - 成功時に `ListSetupsByComboID` で setup サマリを取得してレスポンスに含める

5. **`cmd/combomgr/main.go`** — DI 順序変更（setupService → comboService）

#### フロントエンド

6. **`web/src/features/combo/types.ts`** — `CreateComboRequest` に `setups?: CreateSetupInput[]` 追加

7. **`web/src/features/combo/api.ts`** — `useCreateCombo` の onSuccess で setup 系 queryKey を追加 invalidate

8. **新規コンポーネント 3 件**:
   - `SetupSelectorModal.tsx` — 既存セットプレイ選択モーダル（API 呼び出しなし）
   - `SetupInputRow.tsx` — 新規セットプレイ入力行（名前・説明・SetupRecipeEditor）
   - `SetupRegistrationSection.tsx` — セクションコンテナ（追加/紐付けボタン + リスト管理）

9. **`ComboEditor.tsx`** — 統合
   - `setupsToCreate` / `linkedSetups` state 追加
   - `buildCreatePayload()` に `setups` フィールド追加
   - `runCreate()` で作成成功後に `linkedSetups` を `useCreateSetupLink` で順次紐付け
   - new / copy モードでのみ `SetupRegistrationSection` を表示

### 設計判断

| 項目 | 判断 | 根拠 |
|------|------|------|
| tx 対応 | `CreateSetupInTx` 新設、既存 `CreateSetup` 変更なし | 既存は自前 tx + ComboExists チェック、combo tx 内から呼べない |
| ComboExists スキップ | `CreateSetupInTx` ではスキップ | 同一 tx 内でコンボ作成直後、committed data を読む ComboExists では未コミットのコンボを検出不可 |
| VAL-S04 バッチ内重複 | v1 では未検出を許容 | FindDuplicateInCombo は committed data を読むため、同一 tx バッチ内の重複は検出不可 |
| LinkExistingSetupModal | 修正せず `SetupSelectorModal` 新設 | parentComboId 必須 + 内部で API 呼び出し |
| VirtualController | 各 SetupInputRow が SetupRecipeEditor を個別レンダリング | 共有 VC は RecipeBuilder の大幅変更が必要、M5+ で検討 |
| copy モード | 同時登録セクション表示、コピー元 setups は引き継がない | copy も POST でコンボ作成、セクションは空状態で表示 |

### curl 動作確認結果

```bash
# Test 1: setups なし（回帰確認）→ 成功、setups: [] で返却
# Test 2: setups 1件同時登録 → 成功、レスポンスに setup サマリ含む、parentComboIds に新コンボ ID
# Test 3: setup バリデーションエラー（steps 空）→ 400 + setups[0].steps / VAL-S02、コンボ未作成（ロールバック）
```

### テスト結果

- `go test ./...`: 全パッケージ通過
- `pnpm exec vitest run`: 54 ファイル 297 テスト全通過（新規 3 ファイル 17 テスト追加）
- `go build ./...` + `go vet ./...`: 成功
- `pnpm build`: 成功

---

## M4-04: レビュー指摘取り込み（2026-05-20）

### 対応概要

`docs/progress/m4-04-review.md` のレビュー指摘 8 件を評価し、5 件を取り込み、3 件を見送り。

### 取り込み済み

| # | 指摘 | 対応 |
|---|------|------|
| 1 | サービス層テスト欠落（重大） | `service_test.go` に 7 テスト追加（nil/empty/1件/複数/バリデーションエラー/2件目エラー/characterId 不一致） |
| 2 | ハンドラ層テスト欠落 | `handler_test.go` に 2 テスト追加（201 + setups / 400 バリデーションエラー） |
| 3 | SetupSelectorModal 新設の変更通知 | `docs/change-notes/change-report-014.md` 起票済み |
| 4 | useCreateCombo onSuccess の queryKey スコープ | 分析の結果変更不要と判断（`["setups"]` は prefix match で `["setups", { characterId }]` に正しくヒット。`["setups", characterId]` に狭めると構造不一致で invalidation が壊れる） |
| 5 | ComboEditor の M4-04 テスト | `ComboEditor.test.tsx` 新設、3 テスト（new/copy で表示、edit で非表示） |

### 取り込まなかった指摘と理由

| # | 指摘 | 理由 |
|---|------|------|
| 6 | BundledSetupRequest 型二重定義 | 低優先改善候補。combo/setup パッケージ間の DTO 分離は循環 import 回避に正当 |
| 7 | Props 最小化 | linkedSetups は SetupSummary 表示に必要、index は「セットプレイ N」ラベルに必要 |
| 8 | variables.setups → data.setups 判定 | Combo 型に setups フィールドがないため data.setups は型エラー。現状が正しい |

### テスト結果

- `go test ./...`: 全パッケージ通過
- `pnpm vitest run`: 55 ファイル 300 テスト全通過（+1 ファイル +3 テスト）
- `go build ./...` + `go vet ./...` + `pnpm tsc --noEmit`: 成功
- `pnpm build`: 成功

---

## M4-05: M4 統合 E2E + L-01 オプショナル型解消 + C-1 検証（2026-05-21 完了）

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go test ./...` 全通過 | ✅ |
| `go build ./cmd/...` 成功 | ✅ |
| `go vet ./...` エラーなし | ✅ |
| `pnpm vitest run` 全通過（55 ファイル 301 テスト） | ✅ |
| `pnpm tsc --noEmit` 型エラーなし | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| CHANGE 通知書起票 | 不要（設計書本体への影響なし） |

### §3.3 着手前確認結果

#### §3.3.1 L-01 既存型定義の実態

- `ComboSummary.defaultRecipe?: string` / `starterMoveCode?: string`（オプショナル） — `types.ts` lines 64-65
- `Combo.defaultRecipe?: string` / `starterMoveCode?: string`（オプショナル） — `types.ts` lines 132-133
- バックエンド `ComboResponse` は `DefaultRecipe string` / `StarterMoveCode string`（非ポインタ = 必須、常に返却） — `dto.go` lines 153-154

#### §3.3.2 L-01 影響範囲

- 型定義修正: `web/src/features/combo/types.ts`（4箇所の `?` 削除）
- 使用箇所: `||`/`&&`/`if` パターンは必須型でも正常動作のためコード変更不要
- テストモック修正: 4ファイル（`utils.test.ts`、`TrashList.test.tsx`、`TrashListRow.test.tsx`、`PromoteToFinalButton.test.tsx`）

#### §3.3.3 C-1 implicitCarry 判定の実装確認

| 項目 | DES-005 §5.7 (b) 規定 | 実装での動作 | 整合性 |
|------|---------------------|------------|-------|
| メタデータのみ変更時の保存方式 | PATCH API で直接更新 | `hasKeyChanges()` = false → `runPatch()` | ○ |
| `combo_setups` 状態変化 | なし | バックエンド: `SetupCarryOptions == nil` → combo_setups 不変 | ○ |
| トースト通知 | 表示しない | **修正前**: `implicitCarry=true` → トースト表示（×）、**修正後**: `false` 固定 → トースト非表示（○） | ○（修正済み） |
| implicitCarry 判定 | (b) パスでは引き継ぎ不要 | **修正後**: PATCH パスは常に `false`、PUT パスのみ判定 | ○（修正済み） |

C-1 バグの経緯: M4-02 以前から `runPatch` に `implicitCarry` 判定が存在していたが、M4-03 以前はセットプレイ紐付きのコンボが少なく顕在化しなかった。M4-05 C-1 検証で DES-005 §5.7 (b) 規定との不整合として検出・修正（設計担当承認済み 2026-05-21）。

#### §3.3.4 設計書本体への影響なし確認

- L-01 型変更: フロント型定義のみ、設計書本体への影響なし
- C-1 修正: フロント UI ロジック修正のみ、設計書本体への影響なし
- CHANGE 通知書起票不要（playbook §16 規定の起票基準に該当しない）

#### §3.3.5 queryKey 規約の踏襲確認

- combo 系: flat tuple（`["combos", filter]`、`["combo", numId]`）
- setup 系: object（`["setups", { characterId }]`、`["setup", { id }]`）
- architecture-patterns.md v1.0.3 §1.1 と一致

### 変更ファイル一覧

| # | ファイル | 変更内容 |
|---|---------|---------|
| 1 | `web/src/features/combo/types.ts` | L-01: `defaultRecipe?` / `starterMoveCode?` → `defaultRecipe` / `starterMoveCode`（4箇所） |
| 2 | `web/src/features/combo/components/ComboEditor.tsx` | C-1: `runPatch` の `implicitCarry` 判定を削除、常に `false` を渡す |
| 3 | `web/src/features/combo/components/ComboEditor.test.tsx` | C-1: 回帰検出テスト追加 + L-01: 既存モックに必須フィールド追加 |
| 4 | `web/src/features/combo/utils.test.ts` | L-01: `ComboSummary` モックに `defaultRecipe`/`starterMoveCode` 追加 |
| 5 | `web/src/features/combo/components/TrashList.test.tsx` | L-01: 同上 |
| 6 | `web/src/features/combo/components/TrashListRow.test.tsx` | L-01: 同上 |
| 7 | `web/src/features/combo/components/PromoteToFinalButton.test.tsx` | L-01: `Combo` モックに `defaultRecipe`/`starterMoveCode` 追加 |

### M4 統合 E2E シナリオ手順書

以下のシナリオを開発者が実機で確認してください。

#### A. コンボ + セットプレイの新規同時登録（M4-04 機能）

1. キャラクター A を選択、コンボ新規登録画面を開く
2. コンボ本体（キャラ・始動技・状況・レシピ・ダメージ）を入力
3. 同時登録セクションが表示されることを確認
4. 「+ セットプレイを追加」で setup 入力行を 2 つ追加、各 setup 名・説明・レシピを入力
5. 「既存のセットプレイを紐付け」→ SetupSelectorModal で既存 setup B を選択
6. 保存 → コンボ + 新規 setup 2 件 + 既存 setup B 1 件の紐付けが完了
7. コンボ詳細画面に遷移、全 3 件の setup が表示されることを確認
- **期待**: 全 3 件の setup が紐付き済みで表示

#### B. FR011 転用支援（M4-03 機能）

1. コンボ X（KA = 35）に setup α が紐付き済み
2. コンボ Y（同キャラ、KA = 35）を新規作成
3. Y の詳細画面で「転用可能なセットプレイ」に setup α が候補表示
4. 「このコンボにも紐付ける」→ setup α が Y にも紐付く
5. 候補欄から setup α が消える（リロードしても消える）
6. Y の紐付き一覧に setup α が表示
- **期待**: 1 つの setup が複数コンボに紐付く

#### C. knockdown_advantage 変更時の確認モーダル（M4-03 機能）

1. コンボ X（KA = 35）に setup α / β / γ が紐付き済み
2. X を編集、KA を 35 → 40 に変更
3. 保存 → 確認モーダル表示（3 選択肢）
4. 「個別に選択」→ α は引き継ぎ、β / γ は紐付け解除
5. 保存実行 → α のみ X に紐付き
- **期待**: 個別選択が正確に動作

#### D. セットプレイ単体 UI + 編集（M4-02 機能）

1. setup 単体画面に新規作成エントリポイントがないことを確認（CHANGE-003）
2. コンボ詳細 or 同時登録セクションから setup を新規作成
3. setup 単体画面で編集 → 保存 → 反映
- **期待**: 新規作成は combo 側 UI のみ、編集は setup 単体画面

#### E. PATCH 保存方式（(b) 保存方式、C-1 検証）

1. コンボ X（KA = 35、setup 3 件紐付き済み、ダメージ = 3000）を編集
2. ダメージのみ 3000 → 3200 に変更（KA 不変）
3. 保存 → 確認モーダルは**表示されない**
4. PATCH API で更新される
5. **C-1 動的検証**:
   - `combo_setups` テーブルに変化なし（`curl /api/combos/{id}` で確認）
   - **トースト通知が表示されない**（DES-005 §5.7 (b) 準拠）
6. リロード後も状態維持
- **期待**: (b) 保存方式、combo_setups 不変、トースト通知なし

#### U-1. 「コンボとセットプレイをまとめて登録」（M4-04 + M4-02 横断）

1. キャラ A → コンボ新規登録 → コンボ本体入力
2. 同時登録セクションで setup α / β を入力 + 既存 setup γ を紐付け
3. 保存 → コンボ詳細で 3 件の setup 表示
4. setup α をクリック → 単体画面で編集可能 → 保存 → 反映
- **期待**: 同時登録から個別編集まで一連の流れが動作

#### U-2. 「FR011 で既存セットプレイを別コンボに転用」（M4-03 + M4-02 横断）

1. コンボ X（KA = 35）、setup α 紐付き済み
2. コンボ Y（同キャラ、KA = 35）を新規作成
3. Y の詳細 → 転用候補に setup α → 紐付け
4. setup α は X と Y の両方に紐付き
- **期待**: 1 setup 複数コンボ紐付きが正常動作

#### U-3. 「KA 変更時のセットプレイ引き継ぎフロー」（M4-03、C-1 検証含む）

1. コンボ X（KA = 35、setup α / β / γ 紐付き）を編集、KA → 40
2. 保存 → 確認モーダル → 「個別に選択」→ α のみ引き継ぎ
3. 保存実行 → α 紐付き、β / γ 解除
4. バックエンド API レスポンスで combo_setups の差分更新を確認
5. リロード後も状態維持
- **期待**: 確認モーダル個別選択が正確動作、DES-005 §5.7 (a) 規定通り

#### U-4. 「既存機能（M3-05 まで）の回帰確認」

1. キャラ選択 → コンボ新規登録 → 編集 → 詳細 → マイコンボ → 削除 の基本フロー
2. `defaultRecipe` / `starterMoveCode` を表示するコンポーネント（コンボ一覧のレシピプレビュー等）が正しく動作
3. L-01 解消による表示動作の改善（undefined フォールバック削除で表示がより堅牢に）
- **期待**: M3-05 機能の回帰なし

### M4 完了宣言

M4-00 / M4-00b / M4-01 / M4-02 / M4-03 / M4-04 / M4-05 すべてが完了。開発者の E2E 実機確認・承認をもって M4（セットプレイ系）を完了状態とする（M4-overview v1.1.3 §11）。M5 着手の前提条件が整った。

---

## M5-01: コンボ比較画面新規 + 選択モード追加（2026-05-23 完了）

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `pnpm test -- --run` 全通過（327 テスト、M4-05 時点 301 件 + 新規 26 件） | ✅ |
| `pnpm build` ビルド成功（TypeScript 型エラーなし） | ✅ |
| `go test ./...` 全通過（バックエンド変更なし、回帰なし） | ✅ |

### §3.4 着手前確認結果

#### 3.4.1 既存 UI コンポーネント 3 点セット確認

| コンポーネント | 構造 | 責務 |
|---|---|---|
| `ComboTable.tsx`（132 行） | `<table>` + `Map<number,boolean>` 展開状態。ComboTableRow + SetupTreeRow を描画 | 表示専用テーブル、API 呼出なし |
| `ComboListPage.tsx`（154 行） | 6 フック統合。ヘッダ + フィルタ + ComboTable を合成 | ページ統合層。選択モードなし（→ 本指示書で追加） |
| `MyComboPage.tsx`（266 行） | `useSearchParams` で status/sort/order。ステータスタブ + ComboTable | ページ統合層。タブ切替あり（→ 本指示書で選択モード追加 + タブ切替時クリア） |
| `LinkExistingSetupModal.tsx`（96 行） | `fixed inset-0 z-50 bg-black/40` オーバーレイ + リスト形式 | モーダルパターンの参考実装 → `AddComboToCompareModal` で踏襲 |

#### 3.4.2 useQueries 方針

- プロジェクト内未使用（grep 確認済み） → 本指示書で初導入
- 各クエリの queryKey: `["combo", id]`（number、flat tuple）= `useCombo`（api.ts L69）と一致、キャッシュ共有成立
- エラーハンドリング最終決定: 全成功→通常表示 / 全失敗→画面エラー / 部分失敗→成功分表示 + 失敗列に「取得失敗」

#### 3.4.3 選択モード共通フック化判断: **採用**

- コンボ一覧・マイコンボの選択モードロジック（selectedIds, toggle, clear, isAtMax）は完全に同一
- マイコンボのタブ切替時の `clear()` 呼出は、フックの `clear` を呼ぶだけで実現可能
- `useSelectMode(maxItems: number)` を新設。TrashPage の `selectedIds` とは別機能（用途・挙動が異なるため分離維持）
- **実装時の知見**: toggle の戻り値（成功/失敗）を React の `setSelectedIds` updater コールバック内の `rejected` フラグで返す方式は React バッチング下で同期的に参照できない問題があり、クロージャの `selectedIds` を直接参照する方式に変更した

#### 3.4.4 URL parse/serialize

- parse: `searchParams.get("ids")?.split(",").map(Number).filter(n => !Number.isNaN(n) && n > 0).slice(0, MAX_COMPARE_COMBOS)`
- 不正値は silently 除外、上限超過は先頭 5 件 + Toast 通知
- `useComboListFilters` の URL SearchParams 操作パターンを踏襲

#### 3.4.5 設計書本体への影響なし

- M5-overview v1.0.1 + CHANGE-015 で全設計判断確定済み。追加 CHANGE 不要
- CHANGE 通知書起票不要の根拠: バックエンド変更なし、既存 `GET /api/combos/{id}` の並列呼出のみ、DES-002 v1.8.0 の API 定義に変更なし

#### 3.4.6 queryKey 規約踏襲

- `useCompareCombos` 内部: `["combo", id]`（number、flat tuple）、architecture-patterns.md v1.0.3 §1.1 準拠

#### 3.4.7 シミー DR 有データ未保持 確認済み

- `ComboSummary` / `ComboDetail` に `okiShimmyNeutralTechDr` / `okiShimmyBackTechDr` は存在しない（types.ts 確認済み）
- DR 有時の起き攻めセルは `okiMeaty*ThrowDr` のみで判定（「投げ重ねのみ可」or「両方不可」の 2 パターン）
- M7 持ち越し課題 R-2 に該当

### 実装ファイル一覧

#### 新規作成（12 ファイル: 7 ソース + 5 テスト）

| # | ファイル | 概要 |
|---|---------|------|
| 1 | `web/src/constants/compare.ts` | `MAX_COMPARE_COMBOS = 5` |
| 2 | `web/src/features/combo/hooks/useCompareCombos.ts` | `useQueries` ベースの並列取得フック |
| 3 | `web/src/features/combo/hooks/useSelectMode.ts` | 選択モード状態管理の共通フック |
| 4 | `web/src/pages/ComparePage.tsx` | 比較画面ページ（URL パラメータ解析 + 統合） |
| 5 | `web/src/features/combo/components/CompareTable.tsx` | 比較表本体（12 行 × N 列） |
| 6 | `web/src/features/combo/components/CompareTargetList.tsx` | 比較対象一覧カード（削除ボタン付き） |
| 7 | `web/src/features/combo/components/AddComboToCompareModal.tsx` | コンボ追加モーダル |
| 8 | `web/src/features/combo/hooks/useCompareCombos.test.tsx` | 並列取得フックのテスト |
| 9 | `web/src/features/combo/hooks/useSelectMode.test.ts` | 選択モードフックのテスト |
| 10 | `web/src/features/combo/components/CompareTable.test.tsx` | 比較表テスト（12 行・oki パターン・エラー列・状況タグ） |
| 11 | `web/src/features/combo/components/AddComboToCompareModal.test.tsx` | モーダルテスト |
| 12 | `web/src/pages/ComparePage.test.tsx` | ページテスト（URL パース・空状態・ヘッダ） |

#### 修正（7 ファイル）

| # | ファイル | 概要 |
|---|---------|------|
| 1 | `web/src/router.tsx` | `/compare` ルート追加（`*` の前） |
| 2 | `web/src/features/combo/utils.ts` | `formatKnockdownAdvantage()` 追加 |
| 3 | `web/src/features/combo/components/ComboTable.tsx` | 選択 Props 追加（isSelectMode, selectedIds, onToggleSelect, isSelectionAtMax） |
| 4 | `web/src/features/combo/components/ComboTableRow.tsx` | チェックボックス列追加（選択モード時のみ） |
| 5 | `web/src/pages/ComboListPage.tsx` | 選択モードトグル + 件数バッジ + 「比較」ボタン |
| 6 | `web/src/features/mycombo/components/MyComboPage.tsx` | 選択モード + タブ切替時 clear |
| 7 | `web/src/locales/ja.json` + `web/src/locales/en.json` | i18n キー追加（`compare` + `selectMode` セクション） |

### 設計判断サマリ

| 判断項目 | 結論 | 理由 |
|---|---|---|
| 選択モード共通化（§4.2.4 / §3.4.3） | 共通フック `useSelectMode` 採用 | ロジック完全同一、タブ切替は caller 側で clear() 呼出 |
| スティッキーヘッダ | 不採用 | 12 行 × 5 列で縦方向は画面内に収まる。ラベル列のみ `sticky left` |
| AddComboModal の実装 | 簡素なリスト新規実装 | YAGNI。LinkExistingSetupModal パターン踏襲 |
| 比較表のレイアウト | 標準 HTML `<table>` | 既存 ComboTable パターンと整合、`overflow-x-auto` で横スクロール |
| マイコンボ タブ切替時 | selectedIds クリア | タブ変更で不可視コンボが選択中に残ることを防止 |
| useQueries エラーハンドリング（§4.1.3） | 部分失敗列に「取得失敗」表示 | 1 件の取得失敗で全体を潰さない、ユーザーが個別に除去可能 |

### 統合 E2E シナリオ手順書（開発者実機確認用）

#### シナリオ A: 基本動作（2 件比較）

1. コンボ一覧画面で「選択モード」ボタンをクリック → 選択モード ON
2. リュウのコンボを 2 件チェック → 「2/5件選択中」バッジ表示
3. 「比較」ボタン押下 → `/compare?ids=X,Y` に遷移
4. 比較表に 2 列で全 12 行が表示されている（始動状況〜備考）
5. URL をコピーして別タブで開く → 同じ比較状態が再現される
- **期待**: 2 列 × 12 行の比較表表示、URL 再現性

#### シナリオ B: 上限 5 件制御（v1.0.2 訂正）

1. コンボ一覧画面で「選択モード」ボタン ON
2. リュウのコンボを 4 件チェック → チェック可能（上限未到達）
3. 5 件目をチェック → 「比較」ボタンが有効化、「5/5件選択中」バッジ表示
4. **6 件目以降のコンボ行のチェックボックスが非活性（disabled）状態になっている** ことを確認
5. 「比較」ボタン押下 → `/compare?ids=...` に遷移、5 列表示
6. **URL 直接アクセスでの上限超過検証**: `/compare?ids=1,2,3,4,5,6,7` を直接入力 → 先頭 5 件採用 + Toast 通知
- **期待**: 5 件上限制御、非活性化表示、URL 上限超過 Toast

#### シナリオ C: URL 直アクセスと不正値除外（v1.0.2 改訂、全件失敗ケース明示化）

1. **不正値混在ケース**: `/compare?ids=<存在ID1>,<存在ID2>,99999,abc,-3,0` を直接入力
2. 期待: `abc` / `-3` / `0` は silently 除外。存在する ID は表示、存在しない ID（99999）は「取得失敗」表示 + 削除ボタンで個別除去可能
3. **全件失敗ケース**: `/compare?ids=99999,88888,77777`（すべて存在しない ID）を直接入力 → CompareTable が描画され、全列に「取得失敗」表示 + 削除ボタンで個別除去可能。全列を削除すると「比較対象が選択されていません」プレースホルダに遷移
4. 上限超過テスト: シナリオ B 手順 6 を参照
- **期待**: 不正値フィルタリング、部分失敗表示、全件失敗時も CompareTable 描画

#### シナリオ D: コンボ追加モーダル

1. 比較画面で「コンボを追加」ボタン押下
2. モーダル内コンボ一覧から 1 件選択
3. URL が `/compare?ids=...,新ID` に更新、比較表に新列追加
4. 既に比較中のコンボは「選択済み」バッジ付きで disabled 表示
- **期待**: 追加後の URL 更新・列追加、重複防止

#### シナリオ E: マイコンボ画面の選択モード

1. マイコンボ画面で「選択モード」ボタン ON
2. ステータスタブ「使用中」のコンボを 2 件選択
3. ステータスタブを「練習中」に切替 → `selectedIds` がクリアされる（「0/5件選択中」に戻る）
4. 「練習中」のコンボを選び直して「比較」ボタン押下 → 比較画面遷移
- **期待**: タブ切替時に選択がクリア、比較画面遷移

#### シナリオ F: PC ブラウザでの横スクロール確認

- Chrome / Firefox / Safari いずれかで:
  - 5 件比較時の横スクロール動作確認（`overflow-x-auto` でラベル列 sticky）
  - 表形式横並び表示の崩れなし確認
- スマホ向けレイアウト確認は **本 M5 では対象外**（M7 持ち越し）
- **期待**: 5 列表示で横スクロール可能、ラベル列が sticky で追従

#### シナリオ G: loading 中の表示（v1.0.2 新規追加）

1. ブラウザに `/compare?ids=<存在ID>,99999,88888` を直接入力
2. 画面初期表示: 各列の各セルがスケルトン（animate-pulse）表示。「-」フラッシュは発生しない
3. 上部の比較対象一覧カードもスケルトン表示（`#id 取得失敗` の赤表示でフラッシュしない）
4. クエリ完了後: 存在 ID 列は通常表示、存在しない ID 列は「取得失敗」表示 + 削除ボタン
- **期待**: loading 中はスケルトン表示、「-」はフィールド値 null 時のみ使用

#### U-1: 複数キャラ比較（将来検証用）

- 本 M5 期間中は **キャラ = リュウのみ実装**（プロジェクト現状の認識）
- 複数キャラ間比較シナリオは **M7 完了後の AKI 追加時（SUPP-001 §3.1）に検証**
- **期待**: M7 以降に実機検証

#### U-2: 既存機能（M4-05 まで）の回帰確認

- コンボ一覧画面の既存機能（フィルタ・ソート・表示列カスタマイズ・新規登録 etc）が選択モード ON / OFF にかかわらず動作する
- マイコンボ画面の既存機能（ステータスタブ切替 etc）が選択モード ON / OFF にかかわらず動作する
- ゴミ箱画面の `selectedIds`（一括復元・永久削除用、M2-03 実装）に影響なし
- セットプレイ画面（M4-02 / M4-04）に影響なし
- **期待**: M3-05 / M4-05 機能の回帰なし

### 残課題・気付き事項

- **R-2 持ち越し**: シミー DR 有データ（`okiShimmyNeutralTechDr` / `okiShimmyBackTechDr`）は現在のデータモデルに未保持。M7 で対応予定（M5-overview §6.6）
- **R-1 持ち越し**: M1〜M4 期間のレスポンシブ対応ばらつき調査（M7 着手前の調査推奨）
- 比較画面はキャラ = リュウのみで検証（M7 完了後の AKI 追加時にマルチキャラ比較を検証）

### M5-01 完了判定

レビュー完了承認 ≠ M5-01 完了承認。開発者の E2E 実機確認（シナリオ A〜G + U-2）が完了判定の必須ゲート。

---

## M6-01: 設定 API 基盤（2026-05-23 実装完了）

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| サービス層テスト 7 件（`internal/service/config/service_test.go`） | ✅ |
| ハンドラ層テスト 6 件（`internal/api/config/handler_test.go`） | ✅ |
| `go test ./...` 全通過（既存回帰なし） | ✅ |
| `go build ./...` ビルド成功 | ✅ |
| `go vet ./...` エラーなし | ✅ |
| `gofmt -l` 未整形ファイルなし | ✅ |

### 実装ファイル一覧

**新規作成**:
- `internal/service/config/service.go` — ビジネスロジック、状態保持、TOML 書き戻し
- `internal/api/config/dto.go` — リクエスト/レスポンス DTO（JSON camelCase タグ）
- `internal/api/config/handler.go` — HTTP ハンドラ（Get / Update）
- `internal/api/config/routes.go` — Echo ルーター登録
- `internal/service/config/service_test.go` — サービス層テスト 7 件
- `internal/api/config/handler_test.go` — ハンドラ層テスト 6 件

**変更**:
- `cmd/combomgr/main.go` — confighandler / configsvc import 追加 + DI 配線 + ルート登録
- `internal/api/config/doc.go` — M6-01 完了コメント更新

### §3.4 着手前確認サマリ（レビュー C-01 対応追記）

| 確認項目 | 確認結果 |
|---|---|
| §3.4.1 `internal/config/config.go` | JSON タグ未付与（TOML タグのみ）。`validate()` は非エクスポートで mode("local"/"lan") と Port(1-65535) を検証。`Load()` はファイル不在時に `errors.Is(err, fs.ErrNotExist)` で `Default()` を返す。→ `dto.go` に JSON camelCase タグを別途定義する方針を決定 |
| §3.4.2 `cmd/combomgr/main.go` | `configPath = "config.toml"` 定数（行53）。`cfg` は `config.Load(configPath)` 戻り値（行63）。confighandler は未 import。追加場所は `setuphandler.RegisterRoutes` の直後・debughandler の前（行164） |
| §3.4.3 既存 DTO 配置パターン | combo / preset / setup は `dto.go` 分離。character は handler.go 内同居（read-only 軽量例外）。→ M6-01 も `dto.go` 分離を採用 |
| §3.4.4 `model.APIError` / `APIErrorResponse` | `Code(string)` / `Message(string)` / `Details(map[string]any, omitempty)` + `Error(APIError)` のラッパー構造 |
| §3.4.5 テスト命名規則 | `TestFunctionName_Scenario` 形式（例: `TestLoad_FileMissing_ReturnsDefault`）。標準 `testing` ライブラリのみ使用 |
| §3.4.6 SUPP-001 §5.9 PATCH ポリシー | 部分更新を採用。`UpdateConfigRequest` の各サブ構造体をポインタ型で受け取り、nil フィールドは変更なし |

**M-01 設計判断（fileExists 非 ErrNotExist エラー時の挙動）**:
`fileExists` が `os.Stat` で権限エラー等の非 ErrNotExist エラーを受け取った場合は `false`（isInitialized: false）を返す保守的設計を採用。根拠: 「存在確認できない = 初期化済みとは扱えない」。将来的には `os.IsNotExist(err)` でエラー種別を区別し上位伝搬する改善を検討（レビュー I-01、M7+ スコープ）。

### §3.4.7 Plan Mode 必須項目の承認結果

設計担当推奨を全採用（開発者承認 2026-05-23）:

| # | 項目 | 採用内容 |
|---|---|---|
| 1 | isInitialized 判定 | サービス層（`os.Stat(configPath)`） |
| 2 | バリデーション失敗時 | 全件失敗 + 422 + `details.validations.issues` |
| 3 | config.toml 書き戻し | アトミック（`.tmp` → fsync → `os.Rename`） |
| 4 | メモリ状態保持 | サービス層に `sync.Mutex`（`type service struct` 非公開実装） |
| 5 | PUT スタイル | 部分更新（SUPP-001 §5.9、`*T` ポインタ型） |
| 6 | restartRequired | レスポンス DTO に含める（mode 変更時のみ true） |

### 設計判断: Service インターフェースの定義位置

`internal/service/config/service.go` に `Service` インターフェースを定義し、具体実装を非公開 `service` 構造体で行うパターンを採用（`setupsvc.Service` の慣例と一致）。ハンドラは `configsvc.Service` インターフェースを受け取るため、テスト時にモックを差し込み可能。

### E2E シナリオ実行結果（製造担当による curl 検証）

**シナリオ A**: `GET /api/config`（config.toml 不在）→ `isInitialized: false` + デフォルト値 ✅

**シナリオ B**: `PUT /api/config {"logging":{"level":"debug"}}` → 200 OK、logging.level が debug、他フィールド変更なし、config.toml 新規作成、`isInitialized: true` ✅

**シナリオ C**: `PUT /api/config {"server":{"mode":"invalid"}}` → 422 + `code: "validation_failed"` + `details.validations.issues[0].field: "server.mode"` ✅

**シナリオ D**: 不正 JSON → 400 + `code: "invalid_request"` ✅

**シナリオ E**: `PUT /api/config {"server":{"mode":"lan"}}` → 200 OK + `restartRequired: true`（バインドアドレスは再起動なしでは変わらない） ✅

**シナリオ G（回帰）**: `/api/characters`（1件）、`/api/combos`（56件）、`/api/setups`（正常応答）、`/api/health` — 全回帰なし ✅

### 例外条項適用箇所（§2.4）

- (a) `internal/api/config/doc.go` コメント更新 — 実施済み
- (b) DTO フィールド設計 — 指示書 §4.2 サンプルに準拠（逸脱なし）
- (c) エラーコード文字列新規追加 — `config_read_failed` / `config_write_failed` / `validation_failed` / `invalid_request` を小文字スネークケースで定義

### 既知制限事項

- mode 変更後のアプリ再起動なしではバインドアドレスは変わらない（SUPP-001 §4.2 既定の挙動温存、コメントに明記済み）
- ポート競合フォールバックは未実装（DES-002 §3.3、M6-RESEARCH-01 L-04 として次工程持ち越し）

---

## M6-02: 設定画面 + 初回起動ウィザード + ConfigResponse 拡張（2026-05-24 完了）

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `go test ./...` 全通過（21 件、M6-01 既存 13 件 + 追加 8 件） | ✅ |
| `pnpm test` 全通過（334 テスト、64 ファイル） | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| tsc 型エラーなし（`pnpm build` に含む） | ✅ |
| `go build ./...` ビルド成功 | ✅ |

### 実装ファイル一覧

**バックエンド（M6-01 拡張: network + defaults）**:

- `internal/config/config.go` — `DefaultsConfig` 構造体追加 + `Config.Defaults` フィールド + `Default()` デフォルト値 + `validate()` バリデーション（§2.4 例外条項 f）
- `internal/config/config_test.go` — 4 テスト追加: DefaultsFromFile / DefaultsFromDefault / DefaultsCharacterIDZero / DefaultsPresetIDZero（§2.4 例外条項 g）
- `internal/service/config/service.go` — `NetworkInfo` 型 + `LanIpResolver` DI + `resolveNetwork()` + Defaults 部分更新対応。`Service` インターフェース戻り値拡張: `Get() → (cfg, NetworkInfo, isInitialized, error)`, `Update() → (cfg, NetworkInfo, issues, restartRequired, error)`
- `internal/service/config/service_test.go` — 6 テスト追加（NetworkLocalMode / NetworkLanMode / NetworkLanModeFailure / Update_DefaultsPartial / Update_DefaultsValidationFailure / Get_DefaultsValues）+ 既存 7 件シグネチャ更新
- `internal/api/config/dto.go` — `NetworkDTO` + `DefaultsDTO` + `DefaultsUpdateDTO` 追加、`ConfigResponse` / `UpdateConfigRequest` 拡張
- `internal/api/config/handler.go` — `Get()` / `Update()` / `toConfigResponse()` 戻り値拡張対応
- `internal/api/config/handler_test.go` — 4 テスト追加（NetworkLocalMode / NetworkLanMode / Get_DefaultsValues / Update_DefaultsPartial）
- `cmd/combomgr/main.go` — `configsvc.NewService(cfg, configPath, netutil.SelectPrimaryLANIP)` 第3引数追加

**フロントエンド（新規）**:

- `web/src/lib/configApi.ts` — GET/PUT `/api/config` クライアント（`X-Requested-With: XMLHttpRequest`）
- `web/src/features/config/types.ts` — ConfigResponse / UpdateConfigRequest / NetworkInfo / DefaultsInfo 型
- `web/src/features/config/useConfig.ts` — `useQuery` フック（queryKey: `["config"]`, staleTime: 60s）
- `web/src/features/config/useUpdateConfig.ts` — `useMutation` フック（onSuccess: `setQueryData` でキャッシュ即時更新）
- `web/src/features/config/QRCodeModal.tsx` — QR コード表示モーダル（qrcode.react、Portal、ESC キー対応）
- `web/src/features/config/SettingsSectionBasic.tsx` — 基本セクション（言語 / デフォルトキャラ / プリセット）
- `web/src/features/config/SettingsSectionUser.tsx` — ユーザーセクション（disabled）
- `web/src/features/config/SettingsSectionNetwork.tsx` — ネットワークセクション（モード表示 / IP / QR ボタン）
- `web/src/features/config/SettingsSectionData.tsx` — データセクション（DB パス + disabled ボタン群）
- `web/src/features/config/SettingsSectionPresetLink.tsx` — プリセット管理リンク（disabled + ツールチップ）
- `web/src/features/config/SettingsSectionDetails.tsx` — 詳細セクション（ログパス / バージョン）
- `web/src/features/wizard/WizardProgress.tsx` — 進捗バー
- `web/src/features/wizard/Step01Welcome.tsx` 〜 `Step07Complete.tsx` — 7 ステップコンポーネント
- `web/src/pages/SettingsPage.tsx` — 設定画面（6 セクション + インラインヘッダ）
- `web/src/pages/WizardPage.tsx` — ウィザード（ステップ管理 + 完了時 PUT + navigate）

**フロントエンド（修正）**:

- `web/src/App.tsx` — `useConfig()` + `isInitialized: false` 時 `/wizard` リダイレクト
- `web/src/router.tsx` — `/wizard` + `/settings` ルート追加
- `web/src/locales/ja.json` / `en.json` — settings / wizard / qrModal 計 60+ キー追加
- `web/src/pages/ComboListPage.tsx` — ヘッダに「設定」リンク追加（v1.0.2）
- `web/src/pages/ComboDetailPage.tsx` — ヘッダに「設定」リンク追加（v1.0.2）
- `web/src/features/mycombo/components/MyComboPage.tsx` — ヘッダに「設定」リンク追加（v1.0.2）
- `web/src/pages/TrashPage.tsx` — ヘッダに「設定」リンク追加（v1.0.2）
- `web/src/pages/TagManagementPageRoute.tsx` — ヘッダに「設定」リンク追加（v1.0.2）
- `web/src/pages/ComparePage.tsx` — ヘッダに「設定」リンク追加（v1.0.2）

**テスト（新規）**:

- `web/src/features/config/useConfig.test.ts` — 1 テスト
- `web/src/features/config/useUpdateConfig.test.ts` — 1 テスト
- `web/src/features/config/QRCodeModal.test.tsx` — 3 テスト
- `web/src/features/wizard/WizardProgress.test.tsx` — 2 テスト

### Plan Mode 必須項目 8 件の承認結果

| # | 項目 | 承認内容 |
|---|------|---------|
| 1 | ConfigResponse.network 最終形 | `network: { primaryLanIp, lanUrl }` 構造、ローカル時空文字、LAN 失敗時空文字+ログ警告 |
| 2 | QR コードライブラリ | `qrcode.react`（MIT、React コンポーネント） |
| 3 | 初回判定リダイレクト位置 | `App.tsx` でグローバル判定 |
| 4 | 進捗バー方式 | `WizardProgress` 専用コンポーネント分離 |
| 5 | レスポンシブ実装 | Tailwind ブレークポイント |
| 6 | 言語選択方式 | react-i18next（既に初期化済み、キー追加のみ） |
| 7 | ウィザード完了遷移先 | コンボ一覧（`/`）固定 |
| 8 | [defaults] フィールド設計 | TOML `character_id`/`preset_id`、JSON `characterId`/`presetId`、Go `CharacterID`/`PresetID`、値型 int64 デフォルト 1 |

### E2E シナリオ A〜J 手順書

**A（初回起動正常系）**: config.toml 削除 → サーバー起動 → `/wizard` リダイレクト → Step 1-7 通過 → `/` 遷移 + config.toml 生成（`[defaults]` 含む）

**B（LAN モード）**: Step 5 で LAN 有効化 → Step 6 表示 → 完了 → `[server].mode = "lan"`

**C（設定画面表示・編集）**: `/settings` → 6 セクション表示 → 言語変更 → Toast → QR ボタン

**D（データセクション disabled）**: disabled ボタン + ツールチップ確認

**E（ユーザーセクション disabled）**: disabled ボタン + ツールチップ確認

**F（リダイレクト確認）**: config.toml 存在時 → `/wizard` リダイレクトなし

**G（回帰確認）**: 既存画面全動作確認

**H（defaults 永続化）**: Step 3/4 選択 → config.toml `[defaults]` 確認 → 設定画面で表示確認

**I（プリセット管理リンク disabled）**: 設定画面セクション 5 + ヘッダのプリセットリンク disabled 確認

**J（v1.0.2 追加: ヘッダ設定リンク + Step 3 スキップ）**: ヘッダ「設定」クリック → `/settings` 遷移 / Step 3 スキップ → Step 4 遷移 + config.toml `character_id = 1`

### 例外条項適用箇所（§2.4）

- (a) `ConfigResponse.network` フィールド追加（M6-01 拡張）
- (b) `qrcode.react` 依存追加（MIT、Plan Mode で承認）
- (c) react-i18next 初期化（既存利用、キー追加のみ）
- (f) `internal/config/config.go` に `DefaultsConfig` 構造体追加（既存 4 サブ構造体は変更なし）
- (g) `internal/config/config_test.go` に 4 テスト追加（既存 7 件は変更なし）

### バグ修正

- **ウィザード完了後の /wizard リダイレクトバグ**: `useUpdateConfig.ts` の `onSuccess` を `qc.invalidateQueries()` → `qc.setQueryData(CONFIG_KEY, data)` に変更。PUT レスポンス（`isInitialized: true`）でキャッシュを即時更新することで、`navigate("/")` 後の App.tsx 再レンダリング時に stale データ参照を防止

### 既知制限事項

- Step 6（パスワード設定 UI）は認証未実装のため省略（フェーズ 2 でパスワード認証実装時に復活、m6-to-m7-handover で記録予定）
- ウィザード中の LAN 接続情報（Step 6）は config 未保存のため「LAN IP を取得できませんでした」表示（設計担当に連絡済み、連絡事項 2）
- `/settings` はヘッダリンクからアクセス可能（v1.0.2 で対応済み）
- SettingsPage のみ disabled プリセットリンクあり。既存ページへの disabled プリセットリンク追加は v1.0.2 の別指示で対応予定

### 設計担当への連絡事項

1. **Step 6 パスワード設定 UI 省略**: 認証未実装のためスキップ。フェーズ 2 でのパスワード認証実装時に復活が必要
2. **ウィザード中 LAN 接続情報の表示見送り**: config 未保存状態では `resolveNetwork()` が空を返すため、ウィザード完了前の LAN 情報表示は不可
3. **ヘッダの「設定」リンク追加**: v1.0.2 で全主要ページに追加済み
4. **ウィザード Step 3 スキップボタン**: v1.0.2 で追加済み（スキップ時 characterId = 1）

---

## M6-03: スマホ専用ホーム画面 + スマホフッター（2026-05-24 完了）

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `pnpm test` 全通過（377 テスト、M6-02 の 334 件 + 新規 21 件 + 既存修正 22 件） | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| tsc 型エラーなし（`pnpm build` に含む） | ✅ |
| バックエンド変更なし（API / service / repository / model / migration） | ✅ |

### §3.4.2 着手前確認サマリ

| 確認項目 | 結果 |
|---------|------|
| `/combos` ルート → `ComboListPage` | ○ 存在確認 |
| `/mycombo` ルート → `MyComboPageRoute` | ○ 存在確認（`/mycombos` ではなく `/mycombo`） |
| `/combos/new` ルート → `ComboEditorPage` | ○ 存在確認 |
| `/compare` ルート → `ComparePage` | ○ 存在確認 |
| `/settings` ルート → `SettingsPage` | ○ 存在確認（M6-02 で追加済み） |
| `/presets` ルート | × 未実装（P-1 持ち越し） |
| `GET /api/combos?sort=updated_at&order=desc&limit=3` | ○ API 対応済み |
| 既存 Header 実装方式 | 各ページにインライン `<header>` 実装、共有 `Header.tsx` なし |
| `App.tsx` の `isInitialized` リダイレクト | ○ M6-02 で実装済み |
| `t("settings.presetLink.notImplemented")` 翻訳キー | ○ M6-02 で追加済み |

### §3.4.6 ホーム + フッター + リダイレクト ↔ 既存実装実態の対応表

| 系統 | 表示項目 / 機能 | 既存実装 | 有無 | M6-03 アクション |
|------|---------------|---------|------|-----------------|
| ホーム | アプリロゴ / 名称 | `t("app.title")` = "CombMgr" | ○ | 流用、HomePage 上部に表示 |
| ホーム | 現在のユーザー名 | 未実装（単一ユーザー運用） | × | 非表示（YAGNI、Phase 2） |
| ホーム | 主要機能ボタン 6 件 | 共有 Button なし | × | 新規実装、Tailwind `<Link>` で縦並び |
| ホーム | 「コンボ一覧」 | `/combos` → `ComboListPage` | ○ | `<Link to="/combos">` |
| ホーム | 「マイコンボ」 | `/mycombo` → `MyComboPageRoute` | ○ | `<Link to="/mycombo">` |
| ホーム | 「新規コンボ登録」 | `/combos/new` → `ComboEditorPage` | ○ | `<Link to="/combos/new">` |
| ホーム | 「コンボ比較」 | `/compare` → `ComparePage` | ○ | `<Link to="/compare">` |
| ホーム | 「プリセット管理」 | `/presets` 未実装（P-1） | × | disabled + tooltip |
| ホーム | 「設定」 | `/settings` → `SettingsPage` | ○ | `<Link to="/settings">` |
| ホーム | 最近更新コンボ 3 件 | API 対応済み、フロントフックなし | API○ Hook× | `useRecentCombos` 新設 |
| フッター | 「コンボ一覧」 | `/combos` ルート | ○ | `<Link to="/combos">` + `List` アイコン |
| フッター | 「マイコンボ」 | `/mycombo` ルート | ○ | `<Link to="/mycombo">` + `Bookmark` アイコン |
| フッター | 「新規登録」（中央大） | `/combos/new` ルート | ○ | `<Link to="/combos/new">` + `Plus` アイコン |
| フッター | 「設定」 | `/settings` ルート | ○ | `<Link to="/settings">` + `Settings` アイコン |
| リダイレクト | スマホ + initialized | 未実装 | × | `App.tsx`: スマホなら `/` に滞在（HomePage 表示） |
| リダイレクト | PC + initialized | 未実装 | × | `App.tsx`: PC なら `/combos` にリダイレクト |
| リダイレクト | !isInitialized | `App.tsx` で `/wizard` リダイレクト | ○ | 既存挙動温存、変更なし |

### 実装ファイル一覧

**フロントエンド（新規）**:

- `web/src/hooks/useIsMobile.ts` — スマホ判定フック（`useSyncExternalStore` + `window.matchMedia("(max-width: 639px)")` ）
- `web/src/hooks/useRecentCombos.ts` — 最近更新コンボ取得フック（`fetchJSON` 直接、queryKey: `["combos", "recent"]`）
- `web/src/components/Footer.tsx` — スマホフッター（4 ボタン固定ナビ、`sm:hidden`、中央「新規」ハイライト）
- `web/src/pages/HomePage.tsx` — スマホ専用ホーム画面（ロゴ + 6 ボタン + 最近コンボ 3 件）

**フロントエンド（修正）**:

- `web/src/App.tsx` — `useIsMobile` import + PC→`/combos` リダイレクト分岐追加 + `<Footer />` グローバル配置 + `pb-16 sm:pb-0` ラッパー
- `web/src/router.tsx` — `/` ルートを `ComboListPage` → `HomePage` に変更
- `web/src/locales/ja.json` — `home.*`（10 キー）+ `footer.*`（5 キー）追加
- `web/src/locales/en.json` — 同上（英語版）

**テスト（新規）**:

- `web/src/hooks/useIsMobile.test.ts` — 4 テスト
- `web/src/hooks/useRecentCombos.test.ts` — 3 テスト
- `web/src/components/Footer.test.tsx` — 6 テスト
- `web/src/pages/HomePage.test.tsx` — 9 テスト（ロゴ / 6 ボタン / disabled / リンク先 / ローディング / 成功 / 0 件 / エラー / 詳細リンク）

**テスト（修正）**:

- `web/src/App.test.tsx` — `useIsMobile` / `Footer` モック追加、7 テストケース（wizard リダイレクト / PC リダイレクト / モバイル滞在 / `/combos` 非リダイレクト / フッター表示 / フッター非表示 / wizard 優先）

### Plan Mode 必須項目 5 件の承認結果

| # | 項目 | 承認内容 |
|---|------|---------|
| 1 | スマホ判定方式 | ハイブリッド: JS `useSyncExternalStore` + `window.matchMedia("(max-width: 639px)")` でリダイレクト判定、Tailwind `sm:hidden` でフッター CSS 制御。外部依存追加なし |
| 2 | リダイレクト実装位置 | `App.tsx` グローバル判定（M6-02 既存パターン踏襲）。判定順序: ① isLoading → ② !isInitialized→/wizard → ③ /+PC→/combos → ④ 通常描画 |
| 3 | ホームのルート設計 | `/` 出し分け（案 b）: `router.tsx` の `/` を `HomePage` に変更、PC は `App.tsx` で `/combos` にリダイレクト |
| 4 | **フッター配置方式** | **案 B（App.tsx グローバル配置）を採用**。§3.4.2 着手前確認で既存 Header が per-page 実装（共有 `Header.tsx` なし）であることを確認。案 C（Header に揃える）の論理的帰結は案 A（per-page）だが、DES-005 §4.2 は「全スマホ画面で固定ナビ」を規定しており、per-page では実装漏れリスクがある。フッターは全画面同一の 4 ボタン固定ナビであり、ヘッダ（ページごとに構成が異なる）とは性質が異なるため、案 B が最適と判断し開発者が承認。`/wizard` ではフッター非表示 |
| 5 | 最近更新コンボ取得方式 | 案 α（既存 API そのまま）: `GET /api/combos?sort=updated_at&order=desc&limit=3`、`character_id` なし（全キャラ横断）、`useRecentCombos` フック新設 |

### E2E シナリオ A〜F 手順書（開発者実施）

**A（スマホホーム画面表示）**: devTools でスマホサイズ（390×844）→ `/` アクセス → ロゴ「CombMgr」+ サブタイトル「SF6 コンボマネージャー」表示 → 6 ボタン表示 → 「プリセット管理」disabled + 「今後実装予定」ツールチップ → 最近更新コンボセクション表示

**B（PC リダイレクト）**: devTools で PC サイズ（1280×800）→ `/` アクセス → 自動で `/combos` にリダイレクト → コンボ一覧画面表示

**C（スマホフッター表示）**: スマホサイズ → 任意の画面 → 画面下部に固定フッター表示（コンボ / マイコンボ / 新規（中央・青丸・大きめ）/ 設定）→ 各ボタンタップで正しい画面に遷移 → 現在のルートに対応するボタンがハイライト表示

**D（PC フッター非表示）**: PC サイズ → 任意の画面 → フッター非表示を確認（`sm:hidden` による CSS 制御）

**E（ウィザード優先）**: config.toml 削除（または `isInitialized: false`）→ スマホサイズで `/` アクセス → `/wizard` にリダイレクト → フッター非表示

**F（回帰確認）**: 既存画面（コンボ一覧 / コンボ詳細 / コンボ編集 / マイコンボ / 比較 / タグ管理 / 設定 / ウィザード）が正常に動作することを確認。スマホサイズでフッターが表示され、コンテンツが隠れていないこと（`pb-16` ラッパー）

### 例外条項適用箇所

- **(a)** `/` ルートの `ComboListPage` → `HomePage` への変更（`router.tsx`）
- **(b)** 依存追加なし（`react-responsive` 不要、`window.matchMedia` はブラウザ標準 API）
- **(c)** `App.tsx` に `<Footer />` 全画面共通配置 + `pb-16 sm:pb-0` ラッパー追加
- **(d)** `useIsMobile.ts` フック新設（JS `window.matchMedia` 使用）

### 既知制限事項

- `HomePage.tsx` の主要機能ボタン 6 件リスト・最近コンボリストは表示専用サブコンポーネントに未分離（指示書 §4.1.2）。ロジック分離（`useRecentCombos`）は実施済み。113 行と小規模のため M7 以降で分離を検討
- Footer の `isActive` は `/`（ホーム画面）を `/combos` のアクティブ状態として扱う。ホーム画面でフッターのコンボボタンがハイライトされる動作は UX 設計判断
- Footer は `sm:hidden`（640px 以上で非表示）を使用。指示書例示の `md:hidden` ではなく、DES-005 §4.4 のスマホ定義「〜640px（sm 未満）」に正確に合致する `sm:hidden` を選択

---

## M6-04: M6 統合 E2E + 残課題 4 軽微修正（2026-05-24 完了）

| 自己テスト | 結果 |
|-----------|------|
| `pnpm vitest run` 全通過（380 テスト、M6-03 の 377 件 + 新規 3 件） | ✅ |
| `go test ./...` 全通過（バックエンド変更なし、形式的確認） | ✅ |
| `pnpm run build` 成功 | ✅ |
| `pnpm tsc --noEmit` 成功 | ✅ |

### §3.4 着手前確認結果

| 確認項目 | 結果 |
|---------|------|
| §3.4.1 M6-01 / M6-02 / M6-03 完了確認 | ✅ progress-log.md で 3 件完了報告確認。App.tsx / SettingsSectionNetwork.tsx / Footer.tsx 存在確認 |
| §3.4.2 残課題 4 修正対象特定 | ✅ `SettingsSectionNetwork.tsx` L30 のポート表示が `{config.server.port}` のみ（`127.0.0.1:` プレフィックス欠落）。修正方針: 案 a（文字列リテラルでホスト固定）採用 |
| §3.4.3 テストベースライン | ✅ フロント 377 テスト / バックエンド全テスト pass |
| §3.4.4 CHANGE-016 反映確認 | ✅ docs/ + CLAUDE.md: 論理削除注記のみ残存（意図通り）。web/src/ `combo-draft` / `draftStorage` / `useDraftSave`: 0 件（意図通り） |

### §4.3 設計判断事項との整合確認

| 項目 | 整合 | 備考 |
|------|------|------|
| 統合 E2E パターン: M3-05 / M4-05 / M5-01 踏襲 | ✅ | `docs/progress/m6-integration-e2e-results.md` に手順書記載 |
| 残課題 4 修正方針: 案 a 文字列リテラル | ✅ | `127.0.0.1:${config.server.port}` で実装 |
| 下書き自動保存: CHANGE-016 廃止、スコープ外 | ✅ | 未実装、スコープ外 |
| 残課題 1 / 3: スコープ外 | ✅ | 未対応 |
| LAN モード回帰確認: U-1 含む | ✅ | E2E シナリオ U-1 に記載 |

### 修正ファイル

**残課題 4 軽微修正**:
- `web/src/features/config/SettingsSectionNetwork.tsx` — ネットワークセクションのローカルモード表示を `127.0.0.1:<port>` 形式に修正（L30、1 行変更）

**テスト追加**:
- `web/src/pages/SettingsPage.test.tsx` — 3 テスト追加:
  1. `mode === "local"` 時に `127.0.0.1:47318` 表示確認（新規）
  2. `mode === "lan"` 時に `192.168.1.100` IP 表示確認（新規、既存テストは QR ボタンのみ）
  3. `mode === "lan"` + `primaryLanIp` 空文字時に「LAN IP を取得できませんでした」エラー表示確認（新規）

**ドキュメント新設**:
- `docs/progress/m6-integration-e2e-results.md` — M6 統合 E2E シナリオ手順書（A〜G + U-1〜U-4、全 11 シナリオ）。開発者の実機検証結果記入用

### E2E シナリオ手順書（§5.2）

全 11 シナリオを `docs/progress/m6-integration-e2e-results.md` に記載:
- A: 初回起動ウィザード正常系（M6-02）
- B: 設定画面での設定変更 + 永続化（M6-01 + M6-02）— 残課題 4 修正後の `127.0.0.1:<port>` 表示確認を含む
- C: スマホホーム画面表示 + 主要機能ボタン遷移（M6-03）
- D: ヘッダ「設定」リンクからの遷移（M6-02 v1.0.2）
- E: アプリ起動時リダイレクト分岐（M6-02 + M6-03）
- F: CHANGE-016 反映後の挙動確認（下書き自動保存廃止）
- G: 既存機能の回帰確認（M1〜M5、9 画面）
- U-1: LAN モードでの動作確認（M6-RESEARCH-01 由来）
- U-2: config.toml 完全削除 → 再初期化
- U-3: データセクションの DB パス表示
- U-4: 言語切替の永続化

### 例外条項適用箇所

- **(a)** `SettingsSectionNetwork.tsx` L30 の表示文字列修正（1 行、M6-02 v1.0.2 §4.5.4 規定との整合確保）
- **(b)** `SettingsPage.test.tsx` にテスト 3 件追加（`mode === "local"` 表示確認 + LAN IP 表示確認 + LAN IP 空文字エラー表示確認）
- **(c)** `docs/progress/m6-integration-e2e-results.md` 新設（統合 E2E 実行結果記録ファイル）

### 変更しなかったもの（§2.3 / §7.3 確認）

- バックエンド全般: 変更なし ✅
- 既存ルート定義: 変更なし ✅
- M6-01 / M6-02 / M6-03 本体ロジック: 残課題 4 修正以外で変更なし ✅
- 設計書本体 / SUPP-001 / playbook / architecture-patterns / handover / CLAUDE.md: 変更なし ✅
- 新規 CHANGE 通知書: 起票なし ✅
- プリセット管理画面 `/presets`: 未実装 ✅
- 下書き自動保存: 未実装（CHANGE-016 廃止） ✅
- 残課題 1（Step 6 パスワード設定）/ 残課題 3（ヘッダ他ページ反映）: 未対応 ✅
- shadcn/ui: 未使用 ✅

### 機械レビュー取り込み結果（2026-05-24）

レビューファイル: `docs/progress/m6-04-review.md`
レビュー判定: **条件付き承認（軽微な問題あり、完了承認可）**。重大な問題なし。

| 指摘 | 判断 | 理由 |
|------|------|------|
| [軽微-1] LAN テストが `<IP>:<port>` 結合形式を未確認 | 取り込み不要 | コンポーネント（M6-02 既存実装）では IP とポートが別行表示。テストは実装を正しく反映。指示書 §4.1.4 文言との乖離は仕様記述の粒度の問題 |
| [軽微-2] "ポート番号" ラベルで `127.0.0.1:47318` を表示 | 取り込み不要 | 指示書 §4.1.3 概念コードは「製造担当が実装で確定」と明記。§2.4(a) 最小変更方針から既存ラベル維持は合理的。i18n キー追加はスコープ拡大。m6-to-m7-handover で改善候補として記録推奨 |
| [提案-1] テスト名の具体化 | 取り込み不要 | テスト名は十分明確。次回マイルストーン以降の改善余地として認識 |

コード修正: なし（全指摘が取り込み不要判断）

---

## M7-02 完了報告

### 基本情報

| 項目 | 内容 |
|------|------|
| 指示書 | M7-02 v1.0.0 |
| 実施日 | 2026-05-31 |
| 推奨モデル | Opus 4.6 |

### 実施内容

#### Phase 1: 基盤整備
- shadcn/ui 追加コンポーネント 9 件導入: form, input, label, badge, card, table, sonner, switch, tooltip
- button.tsx は M7-01 で既に導入済みのためスキップ（指示書 Table A との差異として報告済み）
- 依存追加: react-hook-form 7.76.1, @hookform/resolvers 5.4.0, sonner 2.0.7
- App.tsx に `<Toaster position="top-center" />` 配置
- `useSessionStorage.ts` フック新設

#### Phase 2: バックエンド List API 拡張
- `internal/repository/setup/repository.go` に `ListSetupsByComboIDs` バッチ取得メソッド追加（N+1 回避、候補 (b) 2クエリ方式）
- `internal/service/setup/service.go` に対応サービスメソッド追加
- `internal/api/combo/handler.go` の List ハンドラで setupSvc.ListSetupsByComboIDs 呼出 + resp.Setups セット
- テストモック更新（combo handler_test.go, setup handler_test.go）

#### Phase 3: Toast 移行（M4-03/M5-01 由来全件）
- ComboEditor.tsx: topMessage state 全廃 → sonner toast（成功/エラー/警告）
- ComparePage.tsx: topMessage state 全廃 → sonner toast
- ComboDetailPage.tsx: location.state.topMessage 参照廃止
- SettingsSectionBasic.tsx: message state 全廃 → sonner toast

#### Phase 4: ComboDetailMetadata Q10 修正
- 表示フィールド: driveGaugeConsumedTotal → driveAvailableAtStart, saGaugeConsumedTotal → saAvailableAtStart
- i18n キー値変更: "ドライブゲージ消費" → "ドライブゲージ開始残量", "SAゲージ消費" → "SAゲージ開始残量"
- バックエンドカラム/API フィールド/フロント型定義は温存（Q15 確定）

#### Phase 5: 分離パターン逸脱解消（D-1〜D-4）+ C-3
- D-4: `useTagFormDialog.ts` 新設 + TagFormDialog を react-hook-form + zodResolver + shadcn/ui Form 統合
- D-3: `useTagSelectorForm.ts` 新設 + TagSelector から useMutation 分離（Props 経由で onCreateTag/creating）
- D-1: `useLinkExistingSetupForm.ts` 新設 + LinkExistingSetupModal を callback 委譲化（→ C-3 自動解消）
- D-2: `useSetupAccordionActions.ts` 新設 + SetupAccordionItem を presentation-only 化
- ComboDetailPage / ComboEditor 呼出元修正

#### Phase 6-8: SetupTreeRow + ComboTable + C-4
- ComboSummary 型に `setups?: SetupSummary[]` 追加
- SetupTreeRow.tsx 本実装（Props: setups, colSpan, onSetupClick、`└ 名前 [レシピ]` 表示）
- ComboTable.tsx の展開状態を sessionStorage 化（`combo-list-expanded-ids-v1` キー）
- ComboTableRow.tsx に `canExpand` Props 追加（展開アイコン条件表示）
- C-4: defaultRecipe 条件描画パターン統一（SetupRegistrationSection, SetupCandidateList, SetupSelectorModal, LinkExistingSetupModal を「（レシピなし）」フォールバックに統一）、HomePage は除外

#### Phase 9: Dialog scroll + テスト修正
- dialog.tsx に `max-h-[85vh] overflow-y-auto` fallback 追加
- テスト修正: LinkExistingSetupModal.test.tsx, SetupAccordionItem.test.tsx, TagFormDialog.test.tsx, TagSelector.test.tsx, App.test.tsx

### Plan Mode 確定事項（10 項目）
1. shadcn/ui 追加: 9 件（button 既存スキップ）
2. Toast: (a) sonner 採用
3. Dialog scroll: (c)+(a) 二段構え
4. TagSelector cmdk: (θ) 不採用継続
5. List API: (b) 2クエリ方式
6. Toast 対象: 4 ファイル全件一括移行
7. フック命名: 指示書提案通り
8. C-2: (β) 現状維持
9. C-3: (γ) callback 委譲統一
10. C-4: (ε) パターン2統一（HomePage 除外）+ sessionStorage `combo-list-expanded-ids-v1`

### テスト結果
- フロントエンド: 73 ファイル、390 テスト 全 PASS
- バックエンド: 全 PASS
- ビルド: `pnpm build` 成功（chunk size warning のみ、既知）

### Phase 6-8 追加実施（2セッション目、2026-05-31）

自作ラッパー9件のshadcn/uiコンポーネント移行を完了:

#### Form/Field 系（3件）
- ComboEditorBasicFields.tsx: `<input>` → Input、`<textarea>` → Textarea、`<checkbox>` → Checkbox、`<label>` → Label。native `<select>` は Radix Select の空文字列非対応の問題を回避するため維持（CSS クラスを `border-input bg-background` に統一）
- SetupBasicInfoForm.tsx: `<input>` → Input、`<textarea>` → Textarea、`<label>` → Label
- ComboListFilters.tsx: `<label>` → Label。native `<select>` は同様に維持

#### Badge/Display 系（2件）
- TagBadgeList.tsx: inline `<span>` → shadcn Badge（動的背景色は `style` prop で維持）
- ValidationDisplay.tsx: `<ul>`/`<li>` → Card + CardContent + Badge + lucide-react アイコン（AlertCircle/AlertTriangle）

#### Table/List 系（4件 + Row コンポーネント）
- ComboTable.tsx: `<table>` → Table/TableHeader/TableBody/TableRow/TableHead
- ComboTableRow.tsx: `<tr>`/`<td>` → TableRow/TableCell、`<input type="checkbox">` → Checkbox
- CompareTable.tsx: `<table>` → Table系、renderCell の `<td>` → TableCell
- TrashList.tsx: `<table>` → Table系、全選択 checkbox → Checkbox（indeterminate 対応）
- TrashListRow.tsx: `<tr>`/`<td>` → TableRow/TableCell、checkbox → Checkbox
- TagListTable.tsx: `<table>` → Table系、`<button>` → Button（variant="link"）

#### 設計判断
- native `<select>` は shadcn/ui Select（Radix UI ベース）に置換しなかった。理由: Radix Select は `value=""` を uncontrolled と見なすため、「(未指定)」プレースホルダーの動作が壊れるリスク。M7-03 以降のレスポンシブ対応時に再検討する候補として記録

### テスト結果（最終）
- フロントエンド: 73 ファイル、390 テスト 全 PASS
- バックエンド: 全 PASS
- ビルド: `pnpm build` 成功

### 温存事項
- バックエンドキャッシュ計算 + VAL-C06/C07 復活 → M7-04
- drive_gauge_consumed_total / sa_gauge_consumed_total カラム + API フィールド + フロント型定義 → 温存（Q15）
- ModifiersEditor の console.warn 残存（P-01）→ 温存
- VirtualController ステップ変換ロジック分散（C-2）→ (β) 現状維持
- native `<select>` の shadcn Select 置換 → M7-03 以降検討

### E2E シナリオとの差分
- G-1（C-2）: 共通フック集約ではなく現状維持
- G-3（C-4 の HomePage 除外）: HomePage は starterMoveCode フォールバック維持

---

## M7-03 完了報告

### 完了ステータス

| チェック項目 | 結果 |
|-------------|------|
| `pnpm exec vitest run` 全通過(426 テスト) | ✅ |
| `tsc --noEmit` 型エラーなし | ✅ |
| `pnpm build` ビルド成功 | ✅ |
| `go test ./...` 全通過 | ✅ |
| 進捗ログ更新 | ✅ |

### 実装内容

#### R-3 解消: AddComboToCompareModal キャラクターフィルタ追加

- `AddComboToCompareModal.tsx` に CharacterSelector 統合
  - `useState<number>(INITIAL_CHARACTER_ID)` でキャラ選択 state 追加
  - `useCombos` の `characterId` を state 連動に変更（固定 → 動的）
  - DialogHeader 直後に「キャラクター:」ラベル + CharacterSelector 配置
  - `INITIAL_CHARACTER_ID` 定数は温存（初期値として継続使用）
  - Props 契約(`open` / `currentIds` / `onAdd` / `onOpenChange`)変更なし
  - Dialog scroll 制約パターン修正: `DialogContent` から `max-h-[70vh] flex flex-col` を削除、内部リスト div を `max-h-[60vh] overflow-y-auto` に変更（M7-02 確立パターン architecture-patterns §7.5 準拠、レビュー指摘対応）

#### 既存固定幅 3 件の対応

| # | ファイル | 変更内容 | 採用候補 |
|---|---------|---------|---------|
| 1 | CompareTargetList.tsx:50 | `max-w-[200px]` → `sm:max-w-[200px]` | (B) |
| 2 | AddComboToCompareModal.tsx:89 | `max-w-[200px]` → `sm:max-w-[200px]` | (B) |
| 3 | ColumnVisibilityMenu.tsx:45 | 現状維持 | (D) ポップオーバー形式で横スクロール影響ゼロ |

#### R-2 解消済み確認（新規実装なし）

- ComboDetailMetadata.tsx: シミー(行109-122) + DR有(行84-106) 表示動作確認 ✓
- CompareTable.tsx: renderOkiCell 内でシミー + DR有 表示動作確認 ✓
- ComboEditor.tsx / ComboEditorBasicFields.tsx: OKI_FIELDS 経由 Checkbox 編集可能 ✓
- M4-04 で既に解消済み = 本 M7-03 で新規実装なし

#### テスト追加

- `AddComboToCompareModal.test.tsx` に 4 ケース追加（計 8 ケース）
  - CharacterSelector 統合: ラベル + mock-character-selector 表示確認
  - 初期状態で useCombos が INITIAL_CHARACTER_ID(1) で呼ばれることを確認
  - 初期キャラでコンボ候補が表示されることを確認
  - 他キャラ切替で useCombos が新 characterId で呼ばれることを確認
  - ※ CharacterSelector は Radix UI Select の jsdom pointer capture API 非対応のためモック化

### Plan Mode 確定事項

- Q1: モーダル上部に「キャラクター:」ラベル付きで CharacterSelector 配置（推奨通り）
- Q2: 既存の `combosQuery.isLoading` 分岐を活用（推奨通り）
- Q3: #1/#2 = (B) sm:max-w-[200px]、#3 = (D) 現状維持（推奨通り）
- Q4: R-2 = view 確認のみ、新規実装なし（推奨通り）
- Q5: テストケース 4 件追加（推奨通り）

### 温存事項
- バックエンドキャッシュ計算 + VAL-C06/C07 復活 → M7-04
- バグ #5（仮登録コンボ昇格時エラー）→ M7-04
- `window.confirm` 全件 AlertDialog 化 → M7-05
- バグ #6（レシピなしセットプレイ登録）→ M7-05
- 本格スマホ UI（カード形式等）→ フェーズ 3 以降
- `lg:` / `xl:` / `2xl:` ブレークポイント新規導入 → フェーズ 2 以降
- テーブル系 4 件の `overflow-x-auto` 廃止 → フェーズ 3 以降
- ColumnVisibilityMenu.tsx の `min-w-[160px]` → (D) 現状維持（ポップオーバー形式）

---

## M7-04-1: CHANGE-019 クリーンアップ + バグ #5 修正（2026-06-03 完了）

指示書 `M7-04-1-change019-cleanup-and-bug5.md`。削除箇所マップは M7-RESEARCH-04 レポート（47 箇所）を正本とした。

### 系統 A: CHANGE-019 クリーンアップ（ゲージ消費量キャッシュ列の全削除）

`combos.drive_gauge_consumed_total` / `sa_gauge_consumed_total`（集計未実装で全行 NULL、書き込み経路なし）をコードベースから全削除。

- **マイグレーション（新規）**: `000008_drop_gauge_consumed_total.up.sql` / `.down.sql`。SQLite 3.50 系（modernc.org/sqlite v1.50.0）対応の `ALTER TABLE combos DROP COLUMN`。down は REAL / INTEGER NULL 可で復元。過去マイグレ 000001〜000007 は不改変。
- **バックエンド削除**:
  - `model/combo.go`: `DriveGaugeConsumedTotal` / `SAGaugeConsumedTotal` フィールド削除
  - `repository/combo/repository.go`: INSERT 列+バインド / SELECT 5 本の列指定 / scanCombo / sortFieldWhitelist 2 キー / ソートコメント削除
  - `api/combo/dto.go`: `ComboResponse` フィールド + `toComboResponse` マッピング削除
  - `service/validation/combo.go`: `validateC06DriveConsumption` / `validateC07SAConsumption` 関数 + 呼出 + 定数 `CodeC06DriveConsumption` / `CodeC07SAConsumption` 削除。**VAL-C08 以降はリネームせず C06/C07 を欠番化**
- **フロント削除**:
  - `types.ts`: `ComboSummary` / `Combo` のフィールド削除（`ComboDetail` は継承で追従）
  - `constants/combo-list.ts`: `SORT_FIELD_VALUES` / `SORT_FIELD_LABELS` の 2 要素削除（`Record<SortField,...>` 網羅性は保持）
  - `CompareTable.tsx`: ドライブ消費 / SA 消費の 2 行削除 + 未使用となった `formatDriveGauge` / `formatSAGauge` import 削除（関数本体は utils.ts に温存）
  - i18n `ja.json` / `en.json`: `comboList.sort.*_consumed_total` + `compare.row.driveGauge` / `saGauge`（消費行ラベル）削除
- **テスト修正**: `validation/combo_test.go` の TestC06/C07 系 4 件削除 + 未使用化した `ptrFloat` ヘルパ削除。`CompareTable.test.tsx` / `useCompareCombos.test.tsx` のフィクスチャ該当フィールド削除 + `CompareTable.test.tsx` の行ラベルアサーション（ドライブ消費 / SA 消費）削除。

### 系統 B: バグ #5 修正（仮登録コンボ本登録昇格時のエラー表示崩れ）

- **原因**: `PromoteToFinalButton` が独自の赤 box（`message` を join）でエラー表示し、`ComboDetailPage` のボタン横並び（flex）内に置かれるため「ボタン状」に崩れていた。バックエンドのバリデーション（VAL-C09 等）・レスポンス構造は正常 = 表示のみの問題。
- **修正方針（開発者確定）**: 共有 `ValidationDisplay` を再利用、全 validation エラーを統一表示、テスト追加。
- **実装**:
  - `features/combo/errors.ts`（新規・再利用ヘルパ）: `parseComboApiError(err)` で `{ validations, duplicateIssue(VAL-C02), fatalMessage }` に分類。M7-05 バグ #6 が踏襲できる汎用形。
  - `PromoteToFinalButton.tsx`: `errorMessage` 文字列 state を廃止。`onError` を `parseComboApiError` 経由に。重複は従来通り `DuplicateWarning` ダイアログ（内包）、致命エラーは `toast.error`、バリデーションエラーは新規 `onValidationError` コールバックで親に委譲。
  - `ComboDetailPage.tsx`: `promoteError` state + ボタン行とは別位置（全幅）に `ValidationDisplay` を配置。これで「ボタン状崩れ」を解消。
  - `ComboEditor.tsx`: `onValidationError={setValidationResult}` で既存 `ValidationDisplay` に合流。
  - `PromoteToFinalButton.test.tsx`: 400 バリデーションエラー時に `onValidationError` が内容を受け取ることを検証するテストを追加。

### 検証結果

- `go test ./...` パス（マイグレ 000008 適用含む repository テスト緑）。テスト件数 −4（TestC06/C07）。
- `pnpm exec vitest run`: 79 ファイル / 427 テスト パス（バグ #5 新規テスト +1）。
- `pnpm exec tsc --noEmit` / `pnpm build` / `go vet ./...` クリーン。
- grep 全数確認: `consumed_total` / `ConsumedTotal` / `GaugeConsumed` がコード領域 0 件（000001 履歴 + 000008 を除く）。
- 温存確認: `moves.*_gauge_increase` / `*_available_at_start` / `formatDriveGauge` / `formatSAGauge` / `comboDetail.metadata.driveGauge`（開始残量ラベル）残存。

### 開発者への確認事項

- **E2E シナリオ 6（バグ #5 の見た目）は開発者実機での目視確認を依頼**: 仮登録（レシピ空）→ 本登録昇格 → 400 が全幅の通常エラー表示（ValidationDisplay）で出て「ボタン状」に崩れないこと。
- **観察事項（スコープ外・未着手）**: i18n の `comboList.sort.driveGauge` / `saGauge`（ja.json 54-55、"ドライブゲージ消費" / "SAゲージ消費"）は camelCase の重複キーで、ソートラベル参照（`comboList.sort.${SortField}`、snake_case のみ）から到達しない**本変更以前からの未使用キー**。CHANGE-019 の 47 箇所（grep `consumed_total` 対象）に含まれず、スコープ厳守のため本指示書では未削除。整理要否は設計担当判断に委ねる。

### 温存事項（次マイルストーン以降）

- バグ #6（レシピなしセットプレイ登録、VAL-S02）→ M7-05。本 M7-04-1 で確立した `parseComboApiError` + `ValidationDisplay` パターンを踏襲予定。
- 残り 4 プリセット切替確認 / AKI + 残り 3 キャラ追加 / スキーマ耐久テスト → M7-04-2。

---

## M7-04-2: 残り 4 プリセット切替確認 + AKI / ジェイミー / ガイル 追加 + スキーマ耐久テスト（2026-06-03 完了）

指示書 `M7-04-2-presets-characters-schema-durability.md` v1.1.0。開発者提供 HTML(`work_html/{aki,jamie,guile}.html`、各約 64 技のフレームデータ表)から抽出して seed SQL 化。データ正確性は不問(§0.2、フェーズ3で総入れ替え)。Plan Mode 必須 5 項目は AskUserQuestion で確定(下記)。

### Plan Mode 確定事項（§3.4.10）

1. **HTML→スキーマ対応付け**: `frame_skill` セルの日本語技名を抽出。技種別から code(DES-004 §2.1 命名)/ category / properties を判定。数値カラムは全 NULL(リュウ seed 踏襲)。
2. **custom_states 耐久範囲**: 既存 `characters.custom_states`(JSON TEXT 列)に収まり**スキーマ変更不要**。消費/表示コードは無いため耐久 = seed投入 → API ラウンドトリップ → 当該キャラのコンボ非破綻の確認。新規表示 UI は作らない(フェーズ2+)。
3. **検証用リュウデータ全クリア**: → **M7-05 送り**(本タスクは既存リュウデータを回帰確認に活用)。
4. **代表コンボ投入方式**: → **seed SQL**。各キャラ 12 件 = 計 36 件。
5. **キャラ固有技名のプリセット扱い**: → **フェーズ2送り**。official_ja_move エイリアスのみ投入、空 4 プリセットはフォールバック動作。
- **フロント de-hardcode 範囲**: → **閲覧のみ**(ComboEditor のリュウ固定は変更せず、コンボは seed 投入)。
- **ジェイミー飲酒レベル**: → **composite**(DES-003 §3.2 正準例。level integer 0-4 + unlocked_moves string_list)。AKI 毒 = opponent/flag/boolean、ガイル = NULL。

### 系統 B: 追加 3 キャラの seed（新規マイグレーション 000009〜000012）

- `000009_seed_characters_aki_jamie_guile`: `characters` 3 件。AKI=毒 / ジェイミー=飲酒レベル(composite) / ガイル=NULL の custom_states。リュウ(000003)は不改変。
- `000010_seed_moves_aki_jamie_guile`: 共通の通常技 18 + システム技 6(throw/drive_impact/system)を 3 キャラ一括 + キャラ固有 unique/special/super_art。数値カラム NULL。**投入結果: AKI 44 技 / ジェイミー 45 技 / ガイル 41 技**(リュウ 56 技は不変)。
- `000011_seed_aliases_official_ja_move_aki_jamie_guile`: official_ja_move エイリアスを 1 本の CASE で全技マッピング(NULL 行は除外)。残り 4 プリセットは空のまま(000005 不改変)。down は move_id の所属キャラで絞りリュウのエイリアス(000006)を温存。
- `000012_seed_combos_durability`: 各キャラ 12 件 = 36 件のコンボ + combo_steps。memo を相関キーに WITH 句(CTE)で投入(SQLite は `FROM (VALUES...) AS v(cols)` の列別名を非対応のため CTE を使用)。starter_move_id を step_order=1 で更新。recipe_cache は official_ja_move エイリアスを `group_concat(... ORDER BY step_order)` + `json_quote` で計算し全プリセット ID に同一文字列で投入(空プリセットは official_ja_move へフォールバックするため全プリセット同表記。連結子 " > " = notation/resolver.go)。

### 系統 A: 残り 4 プリセット切替確認（フォールバック動作）

- 新規プリセットデータは作らず、空プリセット選択時の DES-004 §5.3 フォールバック(`official_ja_move` → `moves.code`)の動作確認のみ。
- 実機 API で確認: AKI コンボのレシピを srk(5)/numeric_ja(3) 空プリセットで取得 → official_ja_move(1) と同一文字列を返す(フォールバック成立)。

### フロント de-hardcode（閲覧のみ、既存 useCharacters/CharacterSelector を再利用）

- `ComboListFilters.tsx`: ハードコードの単一リュウ `<option>` を `useCharacters` の動的リストに置換(取得前/0件はリュウのフォールバック option)。
- `ComboDetailHeader.tsx`: 固定 "リュウ"/"R" バッジを `useCharacterName(combo.characterId)` + 動的イニシャルに置換。
- `MyComboPage.tsx`: `characterId` を `useState` 化し `CharacterSelector` の no-op `onChange` を実配線(キャラ切替時に選択モード解除)。
- ComboEditor(`RYU_CHARACTER_ID` 固定)は変更せず(他キャラの登録 UI はフェーズ2送り)。

### M7-15 持ち越し（B-2/B-4）

- `AddComboToCompareModal` は M7-03 時点で既にキャラ切替実装済み。キャラ追加により別キャラのコンボ追加動作が初めて検証可能になった(キャラ動的リストで成立)。

### 検証結果

- `go test ./...` パス。**回帰修正**: `service/combo/service_test.go` の `countCombos` ヘルパ + ロールバック確認 1 箇所を、耐久 seed(aki/jamie/guile)を除外する scope に変更(全テーブル件数 0 前提が seed 36 件で崩れていたため)。
- マイグレーション up / down→up(冪等性)検証: down 4 段で chars=1(リュウのみ)/ combos=0 に戻り、リュウの moves 56 + aliases 56 を温存。up 再適用で chars=4 / 耐久コンボ 36 に復帰。
- データ整合(テスト確認): 全 combo_steps が official_ja_move エイリアスを持ち recipe で欠落なし / custom_states は AKI・ジェイミーとも `json_valid` / starter_move_id 全件投入 / recipe_cache 全 36 件投入。
- `pnpm exec vitest run`: 79 ファイル / 427 テスト パス。**回帰修正**: `ComboListFilters.test.tsx` を `QueryClientProvider` でラップ(useCharacters 追加に伴う)。
- `pnpm exec tsc --noEmit` クリーン。
- 実機 API スモーク(`XDG_DATA_HOME` を一時ディレクトリに向け隔離 DB で起動): `GET /api/games/1/characters` が 4 キャラ + custom_states 正常 / `GET /api/combos?character_id=2`(AKI) が 12 件 + defaultRecipe 表示 / 空プリセットのフォールバック成立。
- **テスト件数増減**: 初回実装時点では Go ±0 / フロント ±0(後述のレビュー取り込みで Go +1 / フロント +1)。

### レビュー取り込み（m7-04-2-review.md、2026-06-03）

レビュー結果は **完了承認可**(重大問題なし)。推奨修正のうち優先度 高・中を取り込み:

- **(高)非リュウ作成パスの service テスト追加**: `service/combo/service_test.go` に `TestService_Create_NonRyu_CustomStatesCharacter_OK`。AKI(character_id=2)の技で `svc.Create()` → エラーなし + ID 付与 + recipe_cache が全プリセット分(presets 件数と一致)設定を検証。ComboEditor のキャラ選択 UI 非対応(閲覧のみ)の代わりに custom_states キャラの作成パス耐久を担保。
- **(中)migrate_test の custom_states JSON 妥当性**: `TestRun_SeedRowCounts` に `code IN ('aki','jamie') AND json_valid(custom_states)` = 2 のアサーション追加(従来は `IS NOT NULL` のみ)。
- **(中)CharacterSelector 複数キャラテスト**: `CharacterSelector.test.tsx` に 2 キャラ返却時 select が enabled になるテスト追加(MyComboPage のキャラ切替が依存する経路)。Radix Select のポータル特性上 onChange 実発火検証は既存方針どおり対象外とし enabled 確認に留めた。
- **(低・見送り)**`ComboDetailHeader` ロード中フォールバック文言の汎用化("リュウ"→`common.unknown` 等): レビューも将来対応評価。今回の変更は従来の無条件 "リュウ" 固定を動的化した上での短命ロードフォールバックで既存挙動より改善済みのため、i18n フォールバック整備はフェーズ2でまとめる。指摘1(`html_work`/`work_html` 表記差)は指示書側の記述ミスでコード変更不要(本ログに記録済み)。
- 取り込み後の再検証: `go test ./...` / `go vet ./...` / `pnpm exec tsc --noEmit` クリーン、`pnpm exec vitest run` **79 ファイル / 428 テスト**パス。**テスト件数: Go +1 / フロント +1**。

### 開発者への確認事項・依頼

- **実機目視依頼(NFR001)**: 各キャラ 12 件投入状態での検索・フィルタ・ソートの体感即時性(100ms)、プリセット切替の見た目。E2E シナリオ 1〜6 のうち画面目視部分。
- **`work_html/` は完了後に開発者が削除する一時フォルダ**(seed SQL 化済み、HTML 原本は不要)。
- **指示書の表記差異**: 指示書は HTML フォルダを `html_work/` と記載するが実体は `work_html/`。実体を使用した。
- **スキーマ変更は発生せず**(custom_states は既存 JSON 列に収まる)。CHANGE 通知書起票なし。

### 温存事項（次マイルストーン以降）

- 検証用リュウデータの全クリア(SUPP-001 §3.1 手順1) → M7-05。
- 残り 4 プリセットのエイリアス実データ整備 → フェーズ2。
- 他キャラのコンボ登録 UI(ComboEditor のキャラ選択化)/ custom_states 表示 UI / キャラ固有技名のプリセット本格再設計 → フェーズ2+。

---

## M7-05: 系統 F リファクタ/バグ修正/クリーンアップ + 系統 G 統合 E2E + フェーズ 1 完了判定（2026-06-05 完了）

指示書 M7-05 v1.1.0。フェーズ 1 完了マイルストーンの最終サブマイルストーン。品質維持のため §0.1 の推奨ターン区切り（4 分割、各ターン末に開発者コミット）で実施。

### ターン 1: バグ修正（バグ#6 / E-3）

着手前確認（§3.2）で、両バグとも指示書の想定（バグ#5 と同型のバックエンド分岐欠落）と**真因レイヤが異なる**ことを特定（§9.1 のとおり症状から決めつけず確認）。

- **バグ#6（VAL-S02 セットプレイ登録）= フロント修正**: バックエンド `setup/handler.go` の `CreateSetup` は既に `result.HasError() → 400 + details.validations` 分岐を持ち正しかった。真因は `SetupEditorPage` の登録経路に `onError` がなく VAL-S02 を表示していなかったこと。`features/setup/errors.ts`（`parseSetupApiError`、combo の `parseComboApiError` と同型）を新設、`setupApi` の create/update を構造化エラー（`ApiError` + `details.validations`）対応に、`SetupEditorPage` の create/edit 両経路に `onError` を追加し既存 `ValidationDisplay` で全幅表示（architecture-patterns §3.1 踏襲）。
- **E-3（マイコンボ件数キャラ追従）= バックエンド+フロント（スキーマ変更なし）**: `tag` の usage_count 集計（`repository.go listWithUsage`）に任意 `characterID` を追加。フィルタは LEFT JOIN の ON 句に置き `COUNT(c.id)`（紐付け 0 件のタグも count 0 で残す / nil 時は従来どおり全集計）。`service.ListTags` / `tag handler`（character_id クエリ、不正値 400）/ フロント `tagApi.list` / `useMyComboStatusCounts(characterId)` / `MyComboPage` を連携。
- 回帰テスト追加: setup `errors.test.ts`(4) / `setupApi.test.ts`(400 分岐) / `SetupEditorPage.test.tsx`(VAL-S02 全幅表示) / tag `repository_test.go`(キャラ別集計) / tag `handler_test.go`(character_id 貫通 + 400) / `useMyComboStatusCounts.test.ts`(クエリ付与)。

### ターン 2: クリーンアップ（window.confirm / i18n）

- **window.confirm 全 3 件 → AlertDialog**: `ComboListPage:62` / `ComboDetailPage:44` / `MyComboPage:156`（いずれもコンボ削除確認）を共通 `DeleteComboConfirm`（shadcn/ui AlertDialog、`common.delete`/`common.cancel` 使用）に置換。`grep -rn "window.confirm" web/src` 残存ゼロ（コメント 2 行のみ）。
- **i18n クリーンアップ**: `comboList.sort` の到達不能 camelCase キー 5 件（`starterStatus`/`updatedAt`/`starterMoveId`/`driveGauge`/`saGauge`、`SORT_FIELD_LABELS` に置換され未参照）を ja/en 削除。C-1: `common.unknown` を新設し `ComboDetailHeader` のキャラ名フォールバックを `comboDetail.characterRyu` → `common.unknown` に汎用化、orphan 化した `comboDetail.characterRyu` も削除。英語ロケール整備はフェーズ 3 送り（未着手が正）。`comboList.characterRyu`（E-2 リュウ固定ラベル）は据え置き。

### ターン 3: リファクタ（L-02 / L-03 / L-04、M-1〜M-4 はフェーズ 2/3 送り）

- **L-02（エラーコード lower_snake 統一）**: `INVALID_TAG_ID`/`INVALID_QUERY_PARAM`(combo)、`INVALID_GAME_ID`/`INTERNAL_ERROR`(character)、`TAG_NAME_EMPTY`/`TAG_NAME_DUPLICATE`/`TAG_IN_USE`(tag) を lower_snake へ。不正形式コード `"combo is not in trash"`（空白入り）→ `combo_not_in_trash`。**DES-006 改訂なし**（DES-006 が規定するのは `VAL-*` バリデーションコードであり HTTP `error.code` は規定対象外）→ CHANGE 不要。フロント依存は `useTagFormDialog`（`tag_name_duplicate`）の 1 件のみ、テストと共に同期。
- **L-03（ハンドラエラーヘルパ統一）**: `model.NewAPIError(code, message)` / `model.NewAPIErrorWithDetails(code, message, details)` を shared な model 層の正準コンストラクタとして新設し、各パッケージ独自の散在ヘルパ（`comboErrResp`/`comboErrCode`/`charErrResp`/`errResp`/`errRespDetail`）を全削除して combo/character/tag/setup を集約。**判断メモ**: architecture-patterns §3 は「直接 `model.APIErrorResponse{...}` を書き独自ヘルパを増やさない」を推奨。約 70 箇所の純インライン化は冗長・高リスクと判断し、model 型に属する単一コンストラクタへ集約した（per-handler ヘルパの不統一 = L-03 の本質を解消、churn 最小化）。
- **L-04（ポート競合フォールバック = 連番+1）**: `netutil.ListenAvailable(host, startPort, maxAttempts)`（連番探索でリスナ確保）+ `config.Save(path, cfg)`（アトミック TOML 書き戻し）を新設。`main.go` は bind/CORS 構築の前に実ポートを確定し、起動ログに常時記録 + **フォールバック発生時のみ** config.toml に記録、確保済みリスナを `e.Listener` に設定（echo v4.15.1 が非 nil 時に再 bind しないことをソース確認、二重 bind なし）。テスト: 空きポート採用 / 競合時フォールバック / 探索枯渇エラーの 3 ケース。

### ターン 4: 統合 E2E + スマホ LAN + リュウデータ全クリア + フェーズ 1 完了判定

- **統合 E2E 記録**: `docs/progress/m7-integration-e2e-results.md` を新設（M6-04 形式踏襲）。自動回帰（go test 全パス / pnpm 435 テスト / tsc クリーン / build OK / window.confirm・UPPER コード残存ゼロ）を製造担当が記入済み。系統 F（F-1〜F-5）/ 既存回帰（G-1〜G-9）/ M7 横断（shadcn/ui・3 段階レスポンシブ・複数キャラ・R-2/R-3 再確認）/ スマホ LAN（U-1）の手動シナリオは開発者記入。
- **スマホ LAN 検証手順**: U-1 として手順整備（開発者がホスト OS で LAN モード起動 → 実機アクセス）。
- **検証用リュウデータ全クリア**: `scripts/clear-validation-data.sql`（物理削除、§3.4-7 確定方式）を作成。**実行は開発者が統合 E2E 回帰確認の後**（指示書 §5.3）。全コンボ・セットプレイ + 依存行を削除しマスタ/タグ定義は保持。DB ファイル自体は削除せずスキーマ変更なし。
- **フェーズ 1 完了判定**: M7-overview §13 DoD で確認。「未実装 = 正」項目（ComboEditor キャラ選択 / custom_states 機能 / recipe_cache プリセット無効化 / プリセット管理 UI / 本格スマホ UI / i18n 英語）はバグ扱いせずフェーズ 2/3 送り確定として整理。

### スコープ・確定事項

- **構成**: 単一 M7-05 + Opus（開発者確定）。品質維持のため 4 ターン分割で実施。
- **M-1〜M-4**: §3.4-2 決定によりフェーズ 2/3 送り確定（recipeCache API 露出 / queryKey 形式統一 / useCheckDuplicate の TanStack 化 / SetupSummary 型集約 = 設計層・一部フェーズ 2 隣接の調査知見）。handover 素材に記録。
- **E-2（リュウ固定 UX）**: §3.4-8 決定によりフェーズ 3 送り（B-1 ComboEditor キャラ選択に起因）。
- **スキーマ変更なし** / CHANGE 起票なし。

### 検証

- `go test ./...` 全パス（23 パッケージ）、`go build ./...` OK、`go vet` クリーン。
- `pnpm run lint`（tsc）クリーン、`pnpm test --run` **80 ファイル / 435 テスト**パス（M7-04-2 比 +7）。

### 開発者への依頼事項

1. 各ターン末のコミット（製造担当は Git 操作不可）。
2. `m7-integration-e2e-results.md` の手動 UI / レスポンシブ / スマホ LAN 部分の実機検証・結果記入。
3. **統合 E2E 回帰確認の後** に `scripts/clear-validation-data.sql` を実行（破壊的操作、事前バックアップ推奨）。
4. `web/prototypes/` の削除（M7 完了承認後、開発者作業）。

### handover 作成（設計担当作業）

- `m7-to-phase2-handover.md` は設計担当が M7-05 完了承認時に作成。製造担当は素材整理まで。フェーズ 2/3 送り確定項目: M-1〜M-4 / E-2 / B-1（ComboEditor キャラ選択）/ B-2・B-3 / custom_states 消費・表示 / recipe_cache プリセット無効化 / プリセット管理 UI / 本格スマホ UI / i18n 英語ロケール / 残り 4 プリセットのエイリアス実データ整備。

### レビュー取り込み（m7-05-review.md、2026-06-05）

レビュー結果は **完了承認可**（重大問題なし、フェーズ 1 完了を妨げる事項なし）。レビュー側でも `go test ./...`（23pkg）/ `vitest run`（80 ファイル 435 テスト）/ `tsc --noEmit` 全パス、window.confirm・UPPER_SNAKE 残存ゼロを裏取り済み。指摘は軽微のみ。取り込み判断:

- **(中〜低・取り込み)`config.Save` の env override 巻き戻し**: `Load` が `applyEnvOverrides`（`COMBOMGR_LOG_LEVEL`→`Logging.Level`）適用後の `cfg` を返すため、ポートフォールバック時の `config.Save(configPath, cfg)` が env 上書き済みログレベルを config.toml に焼き付けるエッジケース。`config.PersistPort(path, port)` を新設し、**ディスク内容を起点に**（`Default()` + ファイル decode、env override 非適用）port のみ更新して `Save` する方式に変更。`main.go` のフォールバック保存を差し替え（実行時 `cfg.Server.Port` 代入は bind/CORS/configService 用に維持）。回帰テスト 2 件追加（env override 非永続化 / ファイル不在時のデフォルト生成）。`go test ./...` 全パス。
- **(中・設計担当確認に回す)L-03 実装方式**: `model.NewAPIError`/`NewAPIErrorWithDetails` への集約がチェックリスト文言「独自ヘルパを増やさない／直接呼出に統一」と表面上ずれる点。レビューも「実装として許容範囲」。約 70 箇所の純インライン化は churn 大・回帰リスクのため現状維持とし、architecture-patterns §3 の意図適合は設計担当確認に委ねる（progress-log の判断メモ + レビュー所見を根拠提示）。開発者確定（2026-06-05）。
- **(低・見送り)** 指摘2（`config.Save` の TOML コメント/整形喪失、AST 保存ライタ要・大改修）、指摘3（`requestSetupJSON` が `fetchJSON` を部分再実装、combo 側との共通基盤化）はフェーズ 2/3 のリファクタ機会に検討（レビューも「低/将来・今回スコープ許容」）。

### 追加対応: L-04 dev proxy 追従（開発者検証で顕在化、2026-06-05）

開発者の F-5（ポート競合フォールバック）検証で、**Go 側は 47319 へ正しくフォールバック・config.toml も更新されたが、`pnpm run dev` でフロントの API 呼び出しがエラー**になる事象を確認。

- **真因**: `web/vite.config.ts` の dev proxy target が `http://localhost:47318` にハードコードされており、L-04 フォールバックポート（47319）に追従しない。フロントは `api-client.ts` の `API_BASE=""` で開発時すべての `/api/*` を Vite proxy 経由でバックエンドへ転送する設計。かつ**フロントは Go に embed/配信されていない**（embed は `migrations/*.sql` のみ）ため、開発時は proxy に完全依存しており不整合が顕在化した。**Go 側 L-04 + `PersistPort` は正常**（config.toml = `port=47319` / `logging.level="info"` で env 焼き付きなし、を裏取り）。
- **影響範囲**: 開発時（`pnpm run dev`）のみ。`go test` / `pnpm test`(vitest) は fetch モックのため無関係。本番の同一オリジン配信（フロント embed = 未実装）が実現すれば本事象は発生しない。
- **対応（開発者承認: config.toml 自動追従）**: `vite.config.ts` の proxy target を `resolveApiTarget()` 化。優先順位 = `VITE_API_TARGET`（完全URL）> `VITE_API_PORT` > **リポジトリルート `config.toml` の `[server].port`**（L-04 が実ポートを書くため自動追従）> 既定 `47318`。`config.toml` 不在・読取失敗は既定にフォールバック（try/catch、新規依存なし・簡易 regex）。`api-client.ts` の古いコメントも実態に更新。
- **検証**: 現 `config.toml`(`port=47319`) で resolver が `http://localhost:47319` を返すことを確認。`tsc --noEmit` クリーン、`pnpm test --run` 80 ファイル 435 テストパス（vite.config を読む vitest も正常）。dev サーバ再起動で proxy が実ポートへ転送される。
- **設計担当への連携事項**: フロント embed（同一オリジン配信）が未実装のため、現状フェーズ 1 は「Vite dev server + Go API の 2 プロセス + proxy」構成で動作する。SUPP-001/DES の「Go embed 単一バイナリ配布」は未達。embed 実装時に本 dev proxy 追従は不要になる。`m7-integration-e2e-results.md` F-5 手順は embed 前提の記述（`http://localhost:<actual_port>/`）であり、現 dev 構成（`http://localhost:5173/` + proxy 追従）とは異なる点に留意（手順追記は開発者判断で見送り）。

---

## M7-06: フロント embed + 単一バイナリ成立 + 配布構成でのスマホ LAN 実機検証（2026-06-06 実装）

指示書 M7-06 v1.0.0。フェーズ 1 完了の最終サブマイルストーン。M7-05 F-5 で判明したフロント embed 未実装（単一バイナリ未成立）への対応。DES-002 §5.1/§11 + NFR303/304 の配布アーキテクチャの**実装（設計準拠）= CHANGE 不要・スキーマ変更なし**。

### Plan Mode 確定事項（開発者回答 2026-06-06）

1. **dev/embed 両立 = build タグ `embed_web` で分離**（既存 `-tags=debug` と同 idiom）。配布ビルドのみ embed 有効、dev/test は web/dist 不要。
2. **クロスビルド = ホスト OS 起動・配信確認 + Makefile クロスビルドターゲット**（Windows 公式 / macOS・Linux 非公式のビルド成立確認まで）。GitHub Actions CI はスコープ外（§10 軽微）。
3. **README.txt = 最小限を作成**（配布物構成の雛形）。

> 背景: `web/dist` は `.gitignore` で完全に無視され追跡ファイルゼロのため、素朴な `//go:embed web/dist` は clean checkout で `go build`/`test`/`run` を壊す。build タグで dev/test を stub FS に分離することで開発フローを破綻させずに embed を両立した。

### 実装内容

- **embed 宣言（build タグ分離）**: ルートに `embed_web_release.go`（`//go:build embed_web` + `//go:embed all:web/dist`、`WebFS()`/`WebEmbedded=true`）と `embed_web_stub.go`（`//go:build !embed_web`、`WebEmbedded=false`）を新設。`embed_migrations.go` と同じくルート配置（`//go:embed` は `..` 不可）。両ファイル冒頭に dev/embed の区別を明記。
- **SPA 静的配信ハンドラ**: `internal/api/static/handler.go` を新設。catch-all `/*`(GET/HEAD) で、(1) `/api`・`/api/*` は即 404（**SPA フォールバックに API を飲ませない最重要対策**。未登録 API パスでも index.html を返さない）、(2) 実体ファイルは `http.ServeContent` で配信（`/assets/` = `public, max-age=31536000, immutable`、フィンガープリント付き）、(3) `/assets/` の欠落は 404、(4) その他未知パスは `index.html` を `no-cache` で返す（React Router 直 URL/リロード/共有リンク対応）。テスト `handler_test.go` を `fstest.MapFS` で 9 ケース（GET: ルート/クライアントルート/API 非干渉/未登録 API 404/アセット immutable+MIME/欠落アセット 404、HEAD: アセット ヘッダのみ・ボディ空/クライアントルート フォールバック/未登録 API 404）。build タグ不要で常時実行。
- **main.go 配線**: API ルート登録の**後**に `if combomgr.WebEmbedded { staticapi.Register(e, webFS); launchBrowser(actualPort) }`。**ブラウザ自動起動**（NFR303/304）は `github.com/pkg/browser` で実ポートを開き、失敗時も `slog.Warn` + 案内 URL を必ずログ出力（利用者は L-04 で変わった実ポートを知らないため）。dev（embed なし）では登録せず Vite 配信を維持。
- **同一オリジン / CORS 両立**: `api-client.ts`（`API_BASE=""`）は embed 同一オリジン・dev proxy の両方で成立済みのため**変更なし**。CORS ミドルウェアは header 付与のみ・ワイルドカードなしで同一オリジンに無害のため**変更なし**。
- **Makefile**: `build` を `-tags=embed_web` 化（pnpm build 先行で dist 保証）。`build-windows`(amd64 公式)/`build-darwin`(arm64)/`build-linux`(amd64)/`build-all` を追加（`GOOS/GOARCH` + `CGO_ENABLED=0`、出力先 `dist/`=gitignore 済み）。`build-debug` は据え置き。
- **配布物 README.txt**（ルート新設）: 起動方法・ブラウザ自動起動/実ポート案内・LAN モード設定・データ保存先・注意事項。
- **ドキュメント整合**: `m7-integration-e2e-results.md` F-5 を配布構成（単一バイナリ起動 + 実ポート直アクセス + ブラウザ自動起動確認）に整合（M7-05 Q3 保留分の解消）。

### 依存追加

- **`github.com/pkg/browser`**: DES-002 §11.1 で指定済み（設計承認済み）。ライセンス BSD-2-Clause（許可リスト適合）。ブラウザ自動起動（NFR303/304）に使用。devContainer firewall でのモジュール取得は proxy 経由で成立（追加設定不要）。

### 検証

- `go test ./...` 全パス（static 含む）、タグなし `go build ./cmd/combomgr` が web/dist 不在でも成功（stub）、`go vet` クリーン。
- `pnpm build`（1950 modules）→ `go build -tags=embed_web` で 18MB 単一バイナリ生成。クロスビルド windows/amd64・darwin/arm64・linux/amd64 いずれもコンパイル成立。
- 単一バイナリ起動 + curl スモーク全合格: `GET /`→200/no-cache/html、`/combos/123`→200 index.html フォールバック、`/api/health`→200 JSON（index.html を返さない）、`/api/does-not-exist`→404、`/assets/<hash>.js`→200/immutable/`text/javascript`、`/assets/missing.js`→404、`/api/config`→200。ブラウザ自動起動ログ（INFO 案内 URL + 環境非対応時 WARN フォールバック）を確認。
- dev 構成（Vite + proxy）は変更なしで継続動作。

### 開発者への依頼事項

1. 変更のコミット（製造担当は Git 操作不可）。
2. **配布構成でのスマホ LAN 実機検証**（DES-002 §14）: ホスト OS で `make build` → `./combomgr`（LAN モード: config.toml `[server].mode="lan"`）を実行 → LAN 内スマホ実機から表示される LAN IP URL（`http://192.168.x.x:<actual_port>/`）にアクセスし主要機能（コンボ一覧/詳細/編集/タグ/設定）を確認。結果を `m7-integration-e2e-results.md`（F-5 / U-1）に記入。
3. ホスト OS での配布構成スモーク（PC ブラウザ全機能）の最終確認。

### フェーズ 1 完了判定 + handover（設計担当作業）

- M7-06 完了をもって設計担当がフェーズ 1 完了判定（M7-overview §13 DoD + embed/単一バイナリ成立 + 配布構成 LAN 検証）を実施し `m7-to-phase2-handover.md` を作成（製造担当スコープ外）。

### レビュー取り込み（m7-06-review.md、2026-06-06）

レビュー結果は **完了承認可**（重大問題なし、フェーズ 1 完了を妨げる事項なし）。SPA フォールバックの /api 二重保護・build タグ分離・起動 UX が設計準拠と評価。指摘は軽微/情報のみ。取り込み判断:

- **(情報-4・取り込み)README.txt データ保存先の正確化**: 「実行ファイル付近」表現が実装と不整合。`db.ResolveDBPath`（`Database.Path` 空時）は DB を **OS アプリデータディレクトリ**（Windows `%APPDATA%\combomgr\`、macOS `~/Library/Application Support/combomgr/`、Linux `~/.local/share/combomgr/`、DES-002 §6.1 準拠）に置く。一方 config.toml / logs は起動時カレントディレクトリ。README をこの実態（DB の OS 別パス + バックアップ対象 = combomgr.db）に修正。
- **(軽微-1・取り込み)HEAD テスト追加**: `e.HEAD("/*")` 登録の意図を明示するテストを 3 件追加（アセット=ヘッダのみ・ボディ空 / クライアントルート フォールバック 200 / 未登録 API 404）。static テストは 6→9 ケース。
- **(軽微-2・取り込み)progress-log テストケース数の整合**: 上記 HEAD 追加に伴い記述を実数（9 ケース）に修正。
- **(軽微-3・見送り)pkg/browser の更新日付**: `v0.0.0-20240102...` は 2 年超だが DES-002 §11.1 で明示指定・設計承認済みのため採用は正当（レビューも明記）。コード変更なし。**後続フェーズの依存ライブラリ棚卸し時に代替検討**のメモとして残す。
- **(情報-5・対応不要)build-debug が embed_web 非含**: 意図的（本節「据え置き」明記済み）。将来 debug を配布構成で使う場合のみターゲット追加。

`go test ./internal/api/static/`（9 ケース）/ `go test ./...` 全パスを再確認。

### 配布構成 E2E バグ修正: Windows での起動失敗（2026-06-06、開発者ホスト OS 検証で顕在化）

開発者がホスト OS（Windows）で `combomgr.exe` をビルド・実行したところ、起動時に
`fatal: migration: migration: new instance: failed to open database: parse "sqlite://C:\Users\...\combomgr.db": invalid port ":\Users\..." after host` で**起動不能**となった。配布構成（単一バイナリ起動）の DoD を直接妨げる不具合のため M7-06 内で修正（スキーマ変更なし・配信層/起動層の修正）。

- **真因 1（URL パース）**: `internal/infra/migration/migrate.go` が DSN を `"sqlite://" + dbPath` で構築していた。golang-migrate の sqlite ドライバは内部で `net/url.Parse` するため、Windows の絶対パス（`C:\Users\...`）が「ホスト `C` + 不正ポート `:\Users...`」と解釈されて失敗。Linux の絶対パス（`/home/...`）は `//` 直後がスラッシュで偶然成立していたため未顕在だった（プラットフォーム依存）。
- **真因 2（親ディレクトリ不在）**: マイグレーションは `main.go` の `db.Open`（`MkdirAll` で親作成）**より前**に走る。初回起動の Windows では `%APPDATA%\combomgr\` が未作成のため、真因 1 を直しても次に DB ファイル作成で失敗する潜在不具合があった。
- **対応**: `migration.Run` を (a) `os.MkdirAll(filepath.Dir(dbPath))` で親ディレクトリ作成、(b) `sql.Open("sqlite", dbPath)`（生パス）+ `sqlite.WithInstance(db, ...)` + `migrate.NewWithInstance(...)` に変更し **URL パースを完全に回避**（クロスプラットフォームでパス非依存）。マイグレーション時の DB 接続は旧ドライバ挙動と同じく PRAGMA 非適用（FK オフ）を維持し、マイグレーション意味論を変えない。`m.Close()` が source/driver(+内部 *sql.DB) を閉じるため二重 Close なし。
- **テスト**: `TestRun_CreatesMissingParentDir`（未作成のネストディレクトリでも成功）を追加。既存マイグレーションテスト群 + `go test ./...` 全パス。embed 単一バイナリをローカル（Linux）で再ビルド・起動し、`WithInstance` 経路で migration 完了 → `/api/health` 200 を確認。
- **開発者への依頼**: ホスト OS（Windows）で `combomgr.exe` を**再ビルド**（`make build` 相当 = `pnpm build` → `go build -tags=embed_web`、またはクロスビルド `make build-windows`）の上、起動・スマホ LAN 実機検証を再実施。

### 配布構成 E2E: スマホ LAN アクセス不可 = ファイアウォール/ウイルス対策ソフト起因（2026-06-06、開発者ホスト OS 検証で確定・解消）

Windows で `combomgr.exe` 起動・PC アクセスは成功するが、**スマホからの LAN アクセスが QR・直接 URL とも失敗し、接続試行時にサーバーログが出ない**事象。

- **診断**: `config.toml` は `mode="lan"`（= `0.0.0.0` bind）かつ `localhost:47318` は表示可。だが**PC 自身のブラウザでも `http://<LAN-IP>:47318/` が開けず**、Windows ファイアウォール許可ダイアログも未表示。ログ順は `Logger`→`CORS` で、届けばログは出るはず → **TCP がアプリに届く前に遮断**。`localhost`（ループバック）は FW 対象外で通り LAN IP 宛 inbound が遮断、という典型像から **inbound ブロック**と確定。
- **根本原因（解消済み）**: ファイアウォール/ウイルス対策ソフトによる inbound 遮断。**開発者環境では Norton が Windows 標準ファイアウォールを代替して制御しており、Windows 側設定では解決せず、Norton 側で許可して接続成立**。
- **恒久対応（コード/ドキュメント、製造担当）**:
  - `cmd/combomgr/main.go`: lan モード起動時に `logLANAccessGuide(port)` を追加。`netutil.ListPrivateIPv4` で**検出した全プライベート IP を URL 列挙**（有線/無線複数環境で利用者が正しい IP を選べる）+ 「接続不可時は Windows FW（プライベート）を許可、サードパーティ AV（例 Norton）が制御している場合はそちらで許可」のヒントを出力。
  - `README.txt`: 「スマホから接続できないとき(トラブルシューティング)」節を追加。①FW/AV 許可（GUI / `netsh` / **サードパーティ AV が Windows FW を無効化し代替制御するケースの明記。製品ごとに設定が異なり本アプリでは保証外**）②PC 自身で LAN IP を開けるか + `ipconfig` で IP 一致確認 ③同一ネットワーク/AP アイソレーション。
- **対応しない**: ホストの FW/AV 設定をアプリから自動変更しない（要管理者・CLAUDE.md §10）。案内とログ改善に留める。スキーマ変更なし。
- **検証**: ローカル（Linux/コンテナ）lan モード起動で新ログ（全 IP 列挙 + FW/AV ヒント）出力を確認。`go test ./...` 全パス。開発者ホスト OS で Norton 許可後にスマホ実機アクセス・全機能操作成功を確認（U-1 実機）。

### 追補 A-1 / A-2: embed/配布 UX 積み残し2件（2026-06-07、指示書 `M7-06-..._append.md`）

設計書定義済み要件の実装（CHANGE 不要・スキーマ変更なし）。

- **A-2（設定画面 LAN 共有モード切替トグル、DES-005 §16 / DES-002 §3.4）**: 後から LAN 化するのに config.toml 手編集が必要だった点を解消。
  - `web/src/features/config/SettingsSectionNetwork.tsx`: `@/components/ui/switch` のトグルを追加。`useUpdateConfig`（ウィザード `WizardPage.tsx` と同一経路で `server.mode` 永続化）+ `sonner` トースト。**LAN 有効化時のみ確認ダイアログ**（DES-002 §3.4「LAN 共有モードへの切替操作時にのみ」）、無効化（local 化）は露出減のため即時適用。成功時 `restartRequired` トースト（既存挙動踏襲）。
  - 新規 `LanModeConfirmDialog.tsx`（`PutConfirmDialog` 踏襲の AlertDialog）: ポート番号 + 「このポートが外部に公開されていないことを念のためご確認ください」+ LAN IP は再起動後確定の旨。i18n キー `settings.network.{shareMode,enableConfirmTitle,enableConfirmBody({{port}}),enableConfirmAction}` を ja/en に追加。restartRequired/validationError は既存キー再利用。
  - **バックエンド変更なし**（PUT /api/config は mode 受理・restartRequired 返却済み）。
  - 補足: local→lan の確認時点では LAN IP 未確定（`resolveNetwork` は lan 時のみ IP 返却）。ダイアログはポートを明示し IP は再起動後にネットワーク欄/起動案内で表示、とした。
  - テスト `SettingsSectionNetwork.test.tsx`（4 ケース）: ON で確認ダイアログ表示・即時 mutate なし / 確認で `{server:{mode:"lan"}}` / 取消で mutate なし / lan 時 OFF で確認なし `{server:{mode:"local"}}`。
- **A-1（起動時案内を stdout にも出す、NFR303/304・DES-002 §3.4「起動時にバインドアドレスを標準出力ログに明示」）**: アクセス URL・FW/AV ヒントが slog(info) でファイルのみだった点を解消。
  - `cmd/combomgr/main.go`: 新規 `printStartupNotice(w io.Writer, mode, port, lanIPs)` を **level 非依存で stdout 出力**（運用ログでも debug でもない CLI UX 出力、専用命名関数。CLAUDE.md §10 の `fmt.Println` 禁止は散発デバッグ出力残留防止の趣旨で意図的起動案内は対象外、と整理）。内容 = PC URL（localhost:実ポート、L-04 追従）/ lan 時は検出 IP の LAN URL 一覧 + FW・サードパーティ AV（Norton 等）許可ヒント。`WebEmbedded` 配布バイナリのみ（`launchBrowser` と同 gating、dev は対象外）。既存 slog ファイルログ（`logLANAccessGuide`/`launchBrowser`）は記録として維持（二重持ち）。
  - テスト `cmd/combomgr/main_test.go`（3 ケース）: local で PC URL のみ・LAN/FW 行なし / lan で渡した全 IP の URL + FW・Norton ヒント / lan で IP 未検出時のメッセージ。
- **ドキュメント**: `README.txt` の LAN 節を「方法 A: 設定画面トグル（推奨）/ 方法 B: config.toml 編集」に更新。
- **検証**: `go test ./...` / `go vet`（両タグ）/ `pnpm test`（全パス）/ `pnpm lint`(tsc)。embed ビルドで local/lan 起動の stdout 案内出力を確認（実ポート追従）。dev 構成は stdout 案内なしで継続動作。
- **設計反映（設計担当）**: SUPP-001 §5.6 に「起動時ユーザー向け案内は level 非依存で stdout（ログとは別カテゴリの CLI UX）」を後日追記予定（製造側は実装と本記録まで）。
- **完了後**: 配布構成で「設定トグルで LAN 化 → 再起動 → スマホ実機接続」の再確認は開発者最終確認に回す（コンテナ制約のため製造担当はユニット/ビルド確認まで）。

---

