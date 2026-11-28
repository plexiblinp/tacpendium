# M58-02 完了報告——登録 ・編集画面とセットプレイの編集画面で、ステップの一覧を仮想コントローラの右へ（幅 1024 以上で 2 段）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M58-02-editor-recipe-two-column.md` v1.0.0 |
| ブランチ | `claude/ipf-m58-02-lzgt3i`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `a0b694a`（`Merge pull request #496`） |
| コミット | 画面 `6bfe7d2` ／ E2E `aef18e3` ／ 撮影 `99e2f23` ／ 取り込み `e1f0f03` ／ ほかは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-17 |

---

## 1. 要約

- **コンボの登録 ・編集 ・コピー**（`/combos/new` ・`/combos/:id/edit` のレシピタブ）と**セットプレイの登録 ・編集**（`/combos/:comboId/setups/new` ・`/setups/:setupId`）のレシピを、**幅 1024（`lg`）以上で 2 段**にした。左＝置き換えの帯 ・上限の知らせ ・仮想コントローラ（入力の設定の行 ・カテゴリタブ ・盤 ・最後の手の削除）・全技一覧 ／ 右＝補足ボタンの説明 ・固定の手の説明 ・ステップの一覧（空の文を含む）・セットプレイの手数。**比は 3:2。1024 未満は今の縦のまま**（DOM の順も「盤 → 一覧」のまま）。
- 2 つの画面は**同じ部品 `RecipeSplitLayout`** を通る（`RecipeBuilder` の `"panel"` ／ `SetupRecipeEditor` の `layout="split"`）。**一覧のその場の編集（`"dialog"`）とコンボの登録画面に束ねたセットプレイの行は本部品を通らず、1 行も変わらない。**
- **右の段**は画面の上に張り付き（`sticky`）、画面より長いと段の中でスクロールする。**技を足したら（手数が増えたときだけ）最後の行が見える位置へ送る。**
- **ステップの行**は右の段では幅 390 と同じ「技名 1 行目 ・操作 2 行目」（`StepRow` の `stackAtLg`。新しい形は作っていない）。
- **盤の並び（方向 3×3 ＋ ボタン 2×3）とボタンのクラスは変えていない。** 縮んだのは幅だけ（幅 1024 で方向 82.5 × 46 ・攻撃 81.2 × 46）。
- **セットプレイの画面の枠**は幅 1024 以上だけ `max-w-6xl`（1152px）へ広げた（Plan の決定 Q1）。1024 未満は 768px のまま。
- **ついで**: (1) セットプレイの編集の幅 390 を E2E で測った（行 < 80px ・技名 1 行）／ (2) タブ 1 の 13 欄に `data-field` の目印を付け、順の突き合わせのテストを目印の並びで見る形へ替えた ／ (3) 詳細の上の操作の行を `flex-wrap` ＋ `whitespace-nowrap` にした（幅 390 で「編集」「コピー」が 1 文字ずつ折れていた → ボタンは 1 行のまま行ごと 2 行に折れる）。
- **API ・スキーマ ・保存の本文 ・ストレージのキー ・`internal/` ・`migrations/` ・`docs/design/` ・`go.mod` ・`web/package.json` は変えていない。**

## 1.1 Plan の承認（開発者の回答の引用・2026-11-17）

| # | 問い（§9.4 ほか） | 開発者の回答（逐語） |
|---|---|---|
| Q1 | セットプレイの編集画面の幅（今は 768px。2 段にすると右の段が約 275px） | 「**1024 以上で広げる（推し）**」 |
| Q2 | 「幅 1024 で盤のボタンは 44px 以上」をどの範囲で確かめるか | 「**通常技タブを測る（推し）**」 |
| Q3 | §9.4-1 ・2 ・3（3:2 ／ 右の段は sticky ＋ 段の中でスクロール ＋ 足したら末尾へ ／ 操作の行は折り返さない ＋ 行ごと 2 行に） | 「**すべて推しどおり（推し）**」 |

計画は承認された（ExitPlanMode）。撤退条件 §9.3-1 ・2 はどちらも当たらなかった（§2）。

## 2. §3.3 着手前の確認の結果

### 2.1 §3.3-1 部品を描く面（全数）

| # | 面 | 経路 | 本サブ |
|---|---|---|---|
| 1 | コンボの新規 ・編集 ・コピー | `ComboEditor.tsx` → `ComboEditorRecipePanel`（compact=false）→ `RecipeBuilder` `"panel"` | **2 段** |
| 2 | 一覧のその場の編集（M56-06） | `ComboEditor.tsx`（inline）→ `ComboEditorRecipePanel standalone compact` → `RecipeBuilder` `"dialog"` | **不変**（2 段の口を通らない＝包む要素も足していない） |
| 3 | コンボの新規 ・コピーに束ねたセットプレイの行 | `SetupRegistrationSection` → `SetupInputRow` → `SetupRecipeEditor`（`layout` 省略） | **不変**（2 段の下の全幅の節の中） |
| 4 | セットプレイの登録 ・編集 | `SetupEditorPage` → `SetupEditorFields` → `SetupRecipeEditor layout="split"` | **2 段** |

`VirtualController` を描くのは `RecipeBuilder` と `SetupRecipeEditor` の 2 か所だけ（ほかに本番の呼び出しは無い）。

### 2.2 §3.3-2 左右に置いたもの

| もの | `lg` 以上 |
|---|---|
| レシピの流れの 1 行（sticky の summary。コンボの画面だけ） | 2 段の上に全幅（今のまま） |
| 置き換えの帯 ・200 手の上限の知らせ | 左（盤の真上） |
| 入力の設定の行（コントローラ設定 ・キーボード入力 ・告知 ・読取表示）・カテゴリタブ 8 枚 ・盤 ・最後の手の削除 | 左（仮想コントローラの中） |
| 全技一覧の口 | 左 |
| 補足ボタンの説明 ・固定の手の説明 | 右（一覧の頭） |
| ステップの一覧 ／ 空の文 ／ セットプレイの手数 | 右 |
| 補足のダイアログ（`ModifiersEditor`） | 位置なし（ポータル） |
| セットプレイの登録の節 | 2 段の下に全幅（今のまま） |

§4.1 の見込みとの違いは無い。

### 2.3 §3.3-3 盤のボタンの大きさ（実測・E2E の `boundingBox`・ja）

| 幅 | 方向ボタン（9 個） | 攻撃ボタン（6 個） |
|---|---|---|
| 1024（2 段） | **82.5 × 46** | **81.2 × 46** |
| 1280（2 段） | 95.3 × 46 | 94.0 × 46 |
| 1280（着手前＝1 列。クラスからの計算） | 約 169 × 46 | 約 168 × 46 |

- 出所＝`m58-02` の (3) が書き出す `M58-02 board sizes {…}`（§7.0.1）。Plan の計算（82 ・81）と一致した。
- **元から 44px 未満のもの（高さを変えていない。Plan の決定 Q2）**: en の攻撃ボタン（2 段目が空 ⇒ `min-h` 40px）・他タブの技ボタン（`move` の最小 40px）・強度のチップ（約 34px）・削除（約 38px）・スマホの 3 択（約 30px）。どれも幅 1024 未満を含む全幅で着手前から同じ。

### 2.4 §3.3-4 既存のテストの前提

- ルートから引いた spec: コンボの新規 ・編集 56 本、セットプレイ 14 本（`scripts/e2e-specs-for-route.sh`）。
- 位置 ・高さ ・`boundingBox` を見る spec（段 (i) で回した＝§7.0.1）: `m37-02-controller-height` ・`m37-06-modifier-height` ・`m43-11-step-list-replace-and-drag` ・`m44-04-vc-preset-labels` ・`m44-03-editor-tabs` ・`m48-07-small-screen-fixes` ・`m56-06-inline-edit-dropdowns-and-dialog` ・`m44-05-layout-and-titles`（`/combos/new` の枠 1152 は変えていない）・`m44-02-list-display` ・`m58-01-combo-detail-layout`。
- 素の `ol > li` で数える spec が 14 本 ⇒ 2 つ目の `ol` は作っていない（包む `div` だけ）。
- 常設の golden: `ComboEditor.golden` と `SetupEditorPage.golden` がレシピの DOM を凍結していた（§5）。`ComboEditorBasicFields.golden` はレシピを含まず、`data-field` も属性の一覧に無い ⇒ 差 0。

### 2.5 §3.3-5 基準値（編集の前・`a0b694a`）

```bash
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"   # GO EXIT=0
grep -cE "^--- FAIL|^FAIL" go.txt                    # 0
grep -c "^ok" go.txt                                 # 73
make test-web > web.txt 2>&1; echo "EXIT=$?"         # WEB EXIT=0
#  Test Files  330 passed (330)
#       Tests  4801 passed (4801)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"              # E2E EXIT=0
#   624 passed (12.2m)
```

## 3. 実装（as-built）

| ファイル | 変更 |
|---|---|
| `web/src/features/combo/components/RecipeSplitLayout.tsx`（新規） | 2 段の部品。`space-y-3 lg:grid lg:items-start lg:gap-4 lg:space-y-0 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]`。右の段＝`lg:sticky lg:top-10 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:overscroll-contain`。手数が増えたときだけ右の段の `scrollTop` を末尾へ。比は定数 `RECIPE_SPLIT_GRID_CLASS` の 1 か所 |
| `RecipeBuilder.tsx` | 一覧の部分を `stepsSection` に切り出し、`"panel"` は `RecipeSplitLayout`（左＝`board` ・右＝`stepsSection`）、`"dialog"` は `stepsSection` をそのまま（今の DOM）。行に `stackAtLg={!inDialog}` |
| `SetupRecipeEditor.tsx` | `layout?: "stacked" \| "split"`（既定 `"stacked"`）。盤と一覧を `boardPart` ・`stepsPart` に分け、`split` は `RecipeSplitLayout`、`stacked` は今の順 |
| `SetupEditorFields.tsx` | `layout="split"` を渡す |
| `SetupEditorPage.tsx` | 枠を `max-w-3xl … lg:max-w-6xl` |
| `StepRow.tsx` | `stackAtLg`（行と複製に `lg:flex-wrap`、操作の群に `lg:basis-full`） |
| `BasicFieldsField.tsx` ・`BasicInfoSection.tsx` | `Field` に任意の `fieldKey` → `data-field`。13 欄へ `COMBO_BASIC_INFO_FIELD_ORDER` の語 |
| `ComboDetailPage.tsx` | 操作の群を `flex flex-wrap items-center justify-end gap-2 whitespace-nowrap` ＋ testid `combo-detail-actions` |

### 3.1 設計判断（複数案と選定理由）

| 判断 | 採った案 | 採らなかった案と理由 |
|---|---|---|
| 2 段の切り替え | **CSS（`lg:`）だけ** | JS の幅判定のフック（`useIsMobile` 型）＝描画が 2 通りになり、SSR 相当の初回や jsdom で分岐が揺れる。CSS なら DOM が 1 通りで、1024 未満の順が今と同じ |
| 2 つの画面の口 | **共有部品 `RecipeSplitLayout`** | 画面ごとに格子を書く＝指示書 §4.1「画面ごとに別の 2 段を書かない」に反する |
| その場の編集を守る形 | **`"dialog"` の経路は包む要素も足さない** | 包んだうえでクラスを外す＝golden の DOM が変わり、「変わっていない」の主張が弱くなる |
| 右の段の行の形 | **`stackAtLg`（sm 未満の規則を lg に当て直す）** | コンテナクエリ＝Tailwind 3 では追加のプラグイン（依存の追加＝§6）が要る |
| 詳細の操作の行の折り返し止め | **群に `whitespace-nowrap`（子へ継承）** | `PromoteToFinalButton` に足す＝保存の行（`ComboEditorSaveRow`）のボタンにも効いてしまう |
| sticky の `top` | **`top-10`（40px）** | `top-0`＝コンボの画面のレシピの流れの 1 行（sticky ・約 26px）と重なる |

推測で決めたもの（§9.2）: 部品 ・prop ・testid の名前（`RecipeSplitLayout` ・`layout="split"` ・`stackAtLg` ・`recipe-split-*` ・`combo-detail-actions`）。

## 4. テスト

- **Vitest（新規 ・追記）**
  - `RecipeSplitLayout.test.tsx`（新規）＝3:2 の格子のクラス ・1024 未満は `space-y` ／ 手数が増えたら右の段を末尾へ送る ・減った ・同じでは送らない ／ 最初の描画では送らない。
  - `RecipeBuilder.test.tsx`＝`panel` で盤が左 ・補足の説明と一覧が右 ・DOM の順は盤 → 一覧 ・右は sticky ／ 空の文も右 ／ 行が `lg:flex-wrap` ／ **`dialog` は 2 段の口を通らず盤も出さず行も折り返さない**。
  - `SetupRecipeEditor.test.tsx`＝`split` で 2 段 ・行が `lg:flex-wrap` ／ 空の文も右 ／ **既定（束ねた行）は 2 段の口を通らない**。
  - `SetupEditorPage.test.tsx`＝両モードで `layout="split"` を渡し、枠が `max-w-3xl` ＋ `lg:max-w-6xl`。
  - `ComboEditor.inline.test.tsx`＝**その場の編集は 2 段の口を通らない（一覧の側 ・ダイアログの中とも）**／ 専用画面は盤が左の段に入る。
  - `basicInfoFields.editor-order.test.tsx`＝目印の並び ＝ 定数 ／ 各欄にそのラベル。
  - `ComboDetailPage.test.tsx`＝操作の群が `flex-wrap` ・`whitespace-nowrap`。
- **E2E 新規** `web/e2e/m58-02-editor-recipe-two-column.spec.ts`（11 本）: コンボの新規を幅 1280 ・1024 で 2 段（一覧の段が盤の段の右 ・上端が揃う ・左は 0.55〜0.65）／ 390 で縦 ／ 幅 1024 で足す ・↑ ・削除 ・盤から足すと右の段の末尾に見える ／ 編集 24 手で右の段が段の中でスクロールし、足すと最後の行が段の中に見える ／ 幅 1024 で通常技タブの方向 ・攻撃 15 個が 44px 以上（1280 の値も記録）／ セットプレイの編集を 1280 ・1024 で 2 段 ・390 で縦 ・行 < 80 ・技名 ≦ 24 ／ 詳細の操作の行が 390 ・1280 でボタンごとに 1 行（1280 は 1 行に並ぶ）。撮影は `M58_02_SHOTS_DIR` のときだけ（`E-967`）。
- `pnpm typecheck:e2e` EXIT=0。

## 5. 常設の golden の差（`SUPP-001` §5.5.9）

`TACPENDIUM_UPDATE_GOLDEN=1` でその 2 本だけを更新した。差を次のスクリプトで読んだ（旧＝`git show HEAD:<path>`、新＝更新後。各場面 ・各手番について、`dom` は行頭の空白を落とし `recipe-split-` を含む行を除いて比べ、`dom` 以外の鍵〔fetch ・トースト ・遷移 ・無効化 ・console.warn の列〕は丸ごと比べる）。

```
web/src/features/combo/components/testdata/combo-editor.golden.json scenarios 75 steps with DOM change 21 wrapper lines added 63 other diffs 0
web/src/pages/testdata/setup-editor-page.golden.json scenarios 49 steps with DOM change 162 wrapper lines added 486 other diffs 0
```

- **変わったのは「2 段の包む `div` が 3 つ増えた（と、その下の行の字下げ）」だけ。** 要素の並びは同じ、**外へ出したもの（保存の本文を含む）の差は 0**。
- ComboEditor の golden で DOM が変わった手番は 21（専用画面の場面だけ）。**その場の編集の場面は差 0**。
- `ComboEditorBasicFields.golden` は差 0（`data-field` は属性の一覧に無い）。

## 6. 破壊確認（§4.6）

どれも直後に手で戻し（`git restore` は使えないため、同じ置換を逆向きに当てた）、`git status --short` が空であることを確かめた。

**(1) 2 段のクラスを外す（`RecipeSplitLayout` の className を `space-y-3` だけに＝幅 1280 でも縦）**

```
E2E EXIT=2
  6 failed
  5 passed (59.2s)
  ✘ … (1) 新規: 幅 1280 で 2 段(一覧が盤の右)
  ✘ … (1) 新規: 幅 1024 で 2 段(一覧が盤の右)
  ✘ … (2) 幅 1024: 足す ・↑ ・削除が 2 段で通り、足した行は右の段に見える
  ✘ … (2) 編集: 手数が多いと右の段の中でスクロールし、足したら最後の行が見える位置へ送る
  ✘ … セットプレイの編集 › (1) 幅 1280 で 2 段 ・技を足すと右に増える
  ✘ … セットプレイの編集 › (1) 幅 1024 で 2 段 ・技を足すと右に増える
VITEST EXIT=1
 FAIL  RecipeBuilder.test.tsx > RecipeBuilder の 2 段(M58-02) > panel: 盤(…)が左、補足の説明と一覧が右の段に入る
 FAIL  RecipeSplitLayout.test.tsx > RecipeSplitLayout(M58-02) > 左に盤 ・右に一覧を置き、lg で 3:2 の格子になる(…)
      Tests  2 failed | 61 passed (63)
```

**(2) セットプレイの編集画面だけ 2 段の口を外す（`SetupEditorFields` の `layout="split"` → `"stacked"`）**

```
E2E EXIT=2
  3 failed
  8 passed (3.7m)
  ✘ … セットプレイの編集 › (1) 幅 1280 で 2 段 ・技を足すと右に増える
  ✘ … セットプレイの編集 › (1) 幅 1024 で 2 段 ・技を足すと右に増える
  ✘ … セットプレイの編集 › (1)(4) 幅 390 では縦 ・行は技名 1 行で高さ 80 未満
VITEST EXIT=1
 FAIL  SetupEditorPage.test.tsx > SetupEditorPage > ★M58-02: 両モードでレシピを layout=split で描き、枠は lg で max-w-6xl
      Tests  1 failed | 75 passed (76)
```

⇒ **コンボの画面の E2E 8 本は緑のまま、セットプレイの 3 本だけが赤**＝2 つの画面を別々に見ている（`E-950`）。

**(3) タブ 1 の目印を 1 つ入れ替える（`opponentStance` と `starterMeaty`）**

```
VITEST EXIT=1
 FAIL  basicInfoFields.editor-order.test.tsx > M58-01 基本情報の順の定数 ＝ 編集画面のタブ 1 の欄の順 > ★★欄の目印(data-field)の並びが定数の順と一致し、各欄にそのラベルが出る
AssertionError: 編集画面のタブ 1 の欄の目印の並びが定数と違う: expected [ 'damage', …(12) ] to deeply equal [ 'damage', …(12) ]
      Tests  1 failed (1)
```

**(4) 2 段の口をその場の編集にも効かせる（`RecipeBuilder` の `{inDialog ? (` → `{false ? (`）**

```
VITEST EXIT=1
 FAIL  ComboEditor.inline.test.tsx > ★M56-06 … > 盤は普段は出さない。［＋ 技を足す］でダイアログに出し、物理入力の説明の行は出さない
 FAIL  ComboEditor.inline.test.tsx > ★M56-06 … > ★M58-02: その場の編集はレシピの 2 段の口を通らない(ダイアログでも一覧の側でも)。行は lg で折り返さない
 FAIL  ComboEditor.inline.test.tsx > ★M56-06 … > 全技一覧から足しても閉じる
 FAIL  RecipeBuilder.test.tsx > RecipeBuilder の 2 段(M58-02) > ★dialog(その場の編集): 2 段の口を通らず、盤は出さず、行も lg で折り返さない(M56-06 の形のまま)
      Tests  4 failed | 96 passed (100)
```

**(5)（追加）詳細の操作の行を着手前のクラス（`flex items-center gap-2`）へ戻す**

```
E2E EXIT=2
  1 failed
  10 passed (42.7s)
  ✘ … 詳細の上の操作の行 › (5) 幅 390: 編集 ・コピー ・本登録に昇格 ・コンボを削除がボタンごとに 1 行
    Error: ボタンの文字が折れている
    Received:   52
```

⇒ 幅 390 の着手前の形を、新しいテストが赤で捉える（幅 1280 の側は緑のまま）。

## 7. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec を足す）

### 7.0 基準値

§2.5。

### 7.0.1 段 (i)（作業中）

```bash
pnpm lint                                   # EXIT=0(tsc --noEmit)
make test-web-related F="…触った 9 ファイル…"   # EXIT=2 → 失敗 56 本はすべて常設の golden 2 本(§5 で更新)
pnpm exec vitest run <新しい ・直したテスト 7 本>   # EXIT=0(63 ＋ 98 passed)
pnpm typecheck:e2e                          # EXIT=0
make e2e-only P="m58-02"                     # EXIT=0  11 passed (39.6s)
make e2e-only P="m37-02-controller-height m37-06-modifier-height m43-11-step-list-replace-and-drag m44-04-vc-preset-labels m44-03-editor-tabs m48-07-small-screen-fixes m56-06-inline-edit-dropdowns-and-dialog m44-05-layout-and-titles m44-02-list-display m58-01-combo-detail-layout m58-02"
                                            # EXIT=0  96 passed (2.4m)
bash scripts/check-import-order.sh          # EXIT=0 違反なし
bash scripts/check-enum-sync.sh             # EXIT=0 ベースラインどおり(増加なし)
bash scripts/check-browser-storage-keys.sh  # EXIT=0 違反なし
bash scripts/check-ui-japanese-literals.sh  # EXIT=0 違反なし
bash scripts/check-code-doc-refs.sh         # EXIT=0 ベースラインから増えていない
```

盤の大きさの記録（`m58-02` (3) の出力から）:

```
M58-02 board sizes {"1024":[{"id":"dir-1","w":82.53125,"h":46}, …(方向 9 個とも 82.53 × 46), {"id":"light-punch","w":81.1875,"h":46}, …(攻撃 6 個とも 81.19〜81.20 × 46)],"1280":[{"id":"dir-1","w":95.328125,"h":46}, …(方向 95.33〜95.34 × 46), {"id":"light-punch","w":94,"h":46}, …(攻撃 94 × 46)]}
```

### 7.1 サブ完了の時点（取り込みの前＝Go ・Vitest は `99e2f23`、E2E は `d89351e`。間のコミットは完了報告の草稿だけ）

```bash
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"   # GO EXIT=0
grep -cE "^--- FAIL|^FAIL" go.txt                    # 0
grep -c "^ok" go.txt                                 # 73
make test-web > web.txt 2>&1; echo "EXIT=$?"         # WEB EXIT=0
#  Test Files  331 passed (331)
#       Tests  4814 passed (4814)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"              # E2E EXIT=0
#   635 passed (12.2m)
```

- 基準値（§2.5）との差: Vitest ＋1 ファイル ＋13 本（`RecipeSplitLayout.test.tsx` の 3 本 ＋ 追記 10 本）／ E2E ＋11 本（`m58-02` の 11 本）。失敗 0。
- **★1 回目の `make e2e` はテストを 1 本も走らせずに EXIT=2 で終わった**（`Error: Timed out waiting 300000ms from config.webServer.`）。同じ時刻に常設の検査（§7.2）を並べて回しており、E2E の使い捨てスタックの起動（vite build）が 300 秒に間に合わなかった。**E2E だけを単独で回し直した 2 回目が上の 635 passed である。** テストの失敗ではない（1 本も走っていない）。

### 7.2 常設の検査（コマンドごと・`d89351e`）

`docs/process/rules-machine-checks.md` の表の全数からリリース系 5 本（`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh` ・`check-release-version.sh`）を除いた 22 本。1 本目は `check-artifact-integrity.sh`。

```
check-artifact-integrity EXIT=0
check-actions-sha-pin EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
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
check-progress-log-index EXIT=1
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

- `check-progress-log-index` の EXIT=1 は「本完了報告に対応する `progress-log` の索引行がまだ無い」（Phase D で足す。足した後の再実行は §11）。
- `bash scripts/check-md-emphasis.sh docs/progress/M58-02-completion-report.md` → 検出 0 行 ・EXIT=0。

## 8. 変更統計

`git diff --stat a0b694a`（取り込みの前の時点。取り込みの後のものは §10 に足す）:

```
 docs/progress/M58-02-completion-report.md          |   287 +
 docs/progress/M58-02-shots/detail-actions-1280.png |   Bin 0 -> 113405 bytes
 docs/progress/M58-02-shots/detail-actions-390.png  |   Bin 0 -> 88344 bytes
 docs/progress/M58-02-shots/edit-1024-long.png      |   Bin 0 -> 139139 bytes
 docs/progress/M58-02-shots/new-1024.png            |   Bin 0 -> 128076 bytes
 docs/progress/M58-02-shots/new-1280.png            |   Bin 0 -> 129814 bytes
 docs/progress/M58-02-shots/new-390.png             |   Bin 0 -> 109859 bytes
 docs/progress/M58-02-shots/setup-1024.png          |   Bin 0 -> 96017 bytes
 docs/progress/M58-02-shots/setup-1280.png          |   Bin 0 -> 97769 bytes
 docs/progress/M58-02-shots/setup-390.png           |   Bin 0 -> 93827 bytes
 web/e2e/m58-02-editor-recipe-two-column.spec.ts    |   292 +
 .../combo/basicInfoFields.editor-order.test.tsx    |    29 +-
 .../features/combo/components/BasicFieldsField.tsx |     8 +
 .../features/combo/components/BasicInfoSection.tsx |    26 +-
 .../combo/components/ComboEditor.inline.test.tsx   |    15 +
 .../combo/components/RecipeBuilder.test.tsx        |    66 +
 .../features/combo/components/RecipeBuilder.tsx    |   129 +-
 .../combo/components/RecipeSplitLayout.test.tsx    |    46 +
 .../combo/components/RecipeSplitLayout.tsx         |    61 +
 web/src/features/combo/components/StepRow.tsx      |    25 +-
 .../components/testdata/combo-editor.golden.json   |  5719 +--
 .../setup/components/SetupEditorFields.tsx         |     2 +
 .../setup/components/SetupRecipeEditor.test.tsx    |    42 +
 .../setup/components/SetupRecipeEditor.tsx         |    56 +-
 web/src/pages/ComboDetailPage.test.tsx             |    17 +
 web/src/pages/ComboDetailPage.tsx                  |     8 +-
 web/src/pages/SetupEditorPage.test.tsx             |    24 +-
 web/src/pages/SetupEditorPage.tsx                  |     4 +-
 .../pages/testdata/setup-editor-page.golden.json   | 36238 ++++++++++---------
 29 files changed, 22286 insertions(+), 20808 deletions(-)
```

- 新規のファイル（`RecipeSplitLayout.tsx` ・`RecipeSplitLayout.test.tsx` ・`m58-02-editor-recipe-two-column.spec.ts` ・本報告 ・撮影 9 枚）は**すべて `+` だけ**（deletions なし）。
- deletions の大半は常設の golden 2 本（字下げが 1 段深くなった行の入れ替え。§5）。
- `git diff --stat a0b694a -- internal/ migrations/ docs/design/ go.mod web/package.json docs/handover/followup-backlog.md` は空。

## 9. 開発者の手動確認（§7.1-4）

**未実施（開発者の確認待ち）。** 製造は (a)〜(f) を手で確かめられない（実機で見る手番は開発者）。代わりに撮影を置いた（`docs/progress/M58-02-shots/`）:

| 確認 | 撮影 |
|---|---|
| (a) 幅 1024 ・1280 の盤の大きさ（縮め方の確定） | `new-1024.png` ・`new-1280.png` |
| (b) 一覧が盤の右、足すと右に増える | `new-1024.png` ・`edit-1024-long.png`（24 手 ＋ 1 手。右の段の中でスクロールし、最後の行が見える） |
| (c) セットプレイの編集も同じ形 | `setup-1280.png` ・`setup-1024.png` |
| (d) スマホ幅で今と同じ | `new-390.png` ・`setup-390.png` |
| (e) 一覧のその場の編集が今と同じ | 撮影なし（Vitest ・`m56-06` の E2E が緑。golden のその場の編集の場面は差 0） |
| (f) 詳細の操作の行がスマホ幅で折れない | `detail-actions-390.png`（ボタンは 1 行のまま行ごと 2 行に）・`detail-actions-1280.png`（1 行） |

**(a) の開発者の決定は未取得。** NG なら代案（2 段の境を 1280 へ上げる ／ 比を変える）を `RECIPE_SPLIT_GRID_CLASS` と `lg:` の付け替えで直す。

**【追記 2026-11-17】開発者の手動確認の結果＝「全て問題なし」（逐語）。**

- 確認のしかた: 撮影を (a)〜(f) の項目ごとにチャットの画面（横のパネル）へ出し、開発者が見た。**(e) は撮影ではなく**、Vitest（`ComboEditor.inline.test.tsx` の M56-06 ・M58-02 の節）・E2E `m56-06` ・golden のその場の編集の場面の差 0 を根拠として示したうえでの回答。
- **(a) の決定＝今の形で確定**（2 段の境 1024 ・左右の比 3:2 ・盤は並びを変えず幅だけ縮める）。代案（境を 1280 へ ／ 比を変える）は採らない。
- 上の「未実施」の段落は、確認の前の時点の記録として残す。

## 10. レビュー ・取り込み

- レビュー: `docs/progress/m58-02-review.md`（`subagent_type: "tacpendium-reviewer"` で起動。対象 HEAD `a4f3397`）。作業ツリーの指紋は起動の前後で一致（`a8effa8a…`）＝レビューは作業ツリーを変えていない。
- **集計: 高 1 / 中 3 / 低 3 ＝ 全 7 件。採用 7 / 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込みのコミット `e1f0f03`: 高-1（`StepRow` の失効したコメント 2 か所）／ 中-1（0 → N の読み込みでは右の段を末尾へ送らない ＋ テスト。条件を戻すとそのテストだけが赤＝4 本中 1 本）／ 中-2（`ComboEditor` のコメント）／ 中-3（E2E のコメントの数値）／ 低-1（`fieldKey` を `BasicInfoFieldId` 型に）／ 低-2（`fieldKey` の置き方）／ 低-3（§11.1 の Stop フックの結果）。
- 中-1 の直しは指示書 §9.4-2 の文言（足したら末尾へ）に例外を入れたことになるため、設計伝達レポート §2-1 に挙げた。

### 10.1 取り込みの後の段 (i)

```bash
pnpm lint                                   # EXIT=0
pnpm typecheck:e2e                          # EXIT=0
make test-web-related F="…取り込みで触った 6 ファイル…"   # EXIT=0  Test Files 30 passed (30) / Tests 899 passed (899)
make e2e-only P="m58-02"                     # EXIT=0  11 passed (40.1s)
bash scripts/check-import-order.sh          # EXIT=0
bash scripts/check-code-doc-refs.sh         # EXIT=0
bash scripts/check-ui-japanese-literals.sh  # EXIT=0
```

### 10.2 取り込みの後の段 (ii)（`e1f0f03`。§7.1 の記録をこれに差し替える）

```bash
make test-go-debug > go.txt 2>&1; echo "EXIT=$?"   # GO EXIT=0
grep -cE "^--- FAIL|^FAIL" go.txt                    # 0
grep -c "^ok" go.txt                                 # 73
make test-web > web.txt 2>&1; echo "EXIT=$?"         # WEB EXIT=0
#  Test Files  331 passed (331)
#       Tests  4815 passed (4815)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"              # E2E EXIT=0
#   635 passed (12.2m)
```

- Vitest は §7.1 から ＋1 本（中-1 のテスト）。E2E は単独で回した（他の検査と並べていない）。

### 10.3 取り込みの後の変更統計（`git diff --stat a0b694a`）

```
 .../20261117-m58-02-design-exceptions.md           |   162 +
 docs/progress/M58-02-completion-report.md          |   364 +
 docs/progress/M58-02-shots/detail-actions-1280.png |   Bin 0 -> 113405 bytes
 docs/progress/M58-02-shots/detail-actions-390.png  |   Bin 0 -> 88344 bytes
 docs/progress/M58-02-shots/edit-1024-long.png      |   Bin 0 -> 139139 bytes
 docs/progress/M58-02-shots/new-1024.png            |   Bin 0 -> 128076 bytes
 docs/progress/M58-02-shots/new-1280.png            |   Bin 0 -> 129814 bytes
 docs/progress/M58-02-shots/new-390.png             |   Bin 0 -> 109859 bytes
 docs/progress/M58-02-shots/setup-1024.png          |   Bin 0 -> 96017 bytes
 docs/progress/M58-02-shots/setup-1280.png          |   Bin 0 -> 97769 bytes
 docs/progress/M58-02-shots/setup-390.png           |   Bin 0 -> 93827 bytes
 docs/progress/m58-02-review.md                     |   112 +
 web/e2e/m58-02-editor-recipe-two-column.spec.ts    |   293 +
 .../combo/basicInfoFields.editor-order.test.tsx    |    29 +-
 .../features/combo/components/BasicFieldsField.tsx |    10 +
 .../features/combo/components/BasicInfoSection.tsx |    22 +-
 .../combo/components/ComboEditor.inline.test.tsx   |    15 +
 web/src/features/combo/components/ComboEditor.tsx  |     4 +-
 .../combo/components/RecipeBuilder.test.tsx        |    66 +
 .../features/combo/components/RecipeBuilder.tsx    |   129 +-
 .../combo/components/RecipeSplitLayout.test.tsx    |    57 +
 .../combo/components/RecipeSplitLayout.tsx         |    64 +
 web/src/features/combo/components/StepRow.tsx      |    32 +-
 .../components/testdata/combo-editor.golden.json   |  5719 +--
 .../setup/components/SetupEditorFields.tsx         |     2 +
 .../setup/components/SetupRecipeEditor.test.tsx    |    42 +
 .../setup/components/SetupRecipeEditor.tsx         |    56 +-
 web/src/pages/ComboDetailPage.test.tsx             |    17 +
 web/src/pages/ComboDetailPage.tsx                  |     8 +-
 web/src/pages/SetupEditorPage.test.tsx             |    24 +-
 web/src/pages/SetupEditorPage.tsx                  |     4 +-
 .../pages/testdata/setup-editor-page.golden.json   | 36238 ++++++++++---------
 32 files changed, 22662 insertions(+), 20807 deletions(-)
```

新規のファイル（`RecipeSplitLayout.tsx` ・`RecipeSplitLayout.test.tsx` ・`m58-02-editor-recipe-two-column.spec.ts` ・本報告 ・レビュー報告 ・設計伝達レポート ・撮影 9 枚）はすべて `+` だけ。

## 11. 記録

- 設計伝達レポート: `docs/handover/design-reports/20261117-m58-02-design-exceptions.md`（`55a7e22`。リモートの claude/ ブランチへ反映済み）。§2 は 1 件（§10 の中-1）。
- `docs/progress/progress-log.md` へ索引行を追記した（本報告の §10 ・§11 と同じコミット）。
- 報告 ・索引行を書いた後の再実行は §11.1。

### 11.1 報告 ・索引行の後の再実行



## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（設計卓が受理の手番で起票する。原稿は設計伝達レポート §6）
- マイグレ連番の消費: **なし**
- 版を上げた文書: **なし**
- ブラウザストレージの台帳（`web/CLAUDE.md` §1）: **なし**（キーを足していない）
- `docs/progress/progress-log.md` への索引行: **Phase D で行う**（実施の状態は §11 に書く）
- 設計伝達レポート: **作る**（`docs/handover/design-reports/` 。実施の状態は §11 に書く）
```
check-artifact-integrity EXIT=0
check-progress-log-index EXIT=0      # OK  検査した 263 件すべてが progress-log に現れる(ALLOW 除外 22 件)
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0           # 結果: 型に無いファイルなし
check-stop-discipline EXIT=0
check-doc-refs EXIT=0
check-code-doc-refs EXIT=0
check-md-emphasis.sh docs/progress/M58-02-completion-report.md                        # 検出: 0 行
check-md-emphasis.sh docs/progress/m58-02-review.md                                    # 検出: 0 行
check-md-emphasis.sh docs/handover/design-reports/20261117-m58-02-design-exceptions.md # 検出: 0 行
```

- **Stop フックの結果**（`tmp/stop-checks-result.md`。レビュー 低-3）: 最後に書かれたもの＝HEAD `55a7e22`（設計伝達レポートのコミット）・作業ツリー clean・**赤（検査 13 本のうち `check-progress-log-index.sh` の 1 本だけ＝違反 1 件）**。赤の理由は本報告に対応する索引行がまだ無かったこと（上の再実行で EXIT=0 になった）。索引行の後の HEAD での Stop フックの結果は、本報告のコミットの後に走るため本報告には貼れない。
