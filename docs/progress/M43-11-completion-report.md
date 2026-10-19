# M43-11 完了報告：コンボ登録画面の技の一覧——入れ替え（技の訂正）・ドラッグでの並べ替え・補足のボタン

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M43-11-editor-step-list-correct-and-drag.md` v1.0.0 |
| 実行 | `/ipf M43-11`（`implement_plan_full`）。§3.3 の実査と §9.4 の 3 点を Plan Mode で示し、開発者の回答と Plan の承認を得てから実装した |
| 着手基点 | `2306601`（main のマージコミット） |
| ブランチ | `claude/awesome-cannon-70jagu` |
| 実施日 | 2026-10-18 |
| 段 | 段 (ii)（`web/` に触れた。全数） |
| 振る舞いの変更 | 技の一覧の各行に **⠿ つまみ**（ドラッグで並べ替え）と **「入れ替え」**（次に入れた技でその行を置き換える）を足した。「編集」ボタンを **「📝 補足」** にした（押したときの振る舞いは不変）。コンボとセットプレイの両方 |
| スキーマ ・マイグレ ・API ・検証 | **変更なし**（並べ替え ・入れ替えの結果は今の `steps` の配列と同じ形で保存する。`stepOrder` ／ `_order` の振り直しも従来の関数のまま） |
| **★追補（2026-10-18）** | **行のボタン名を「入れ替え」から「技変更」へ改めた**（開発者の要望。§10）。本文の「入れ替え」は、当時のボタン名 ・機能の呼び名として残してある（振る舞いは同じ） |
| 新規依存 | `@dnd-kit/core` ^6.3.1 ・`@dnd-kit/sortable` ^10.0.0（MIT。開発者の承認＝`D-1163`）。§3 の 5 |
| CHANGE | **要る**（`DES-005` §5.7 項目 7 ・§5.9 ・§6.7 ・§6.8 の test-id の表。番号は設計卓が受理の手番で採番する。原稿は設計伝達レポート §6） |

---

## 1. 要約

- **行の部品を 1 つにした**——`StepRow` をコンボ（`RecipeBuilder`）とセットプレイ（`SetupRecipeEditor`）の両方が描く。セットプレイは着手前は自前の `<li>`（▲▼ ・別の aria-label）だった。技が見つからないときの表記はセットプレイ側の `renderStepLabel` のまま（`label` で渡す）。
- **操作の規則を 1 本のフックに集めた**——`useStepListEditing`（足す ・入れ替え ・並べ替え ・削除 ・末尾の削除）。両エディタが同じ規則を通る。
  - **入れ替え中に `add` を呼ぶと、末尾へ足さずにその行を置き換え、入れ替え中を抜ける。** 技を足す経路はすべて `add` を通る（§3 の 2）。⇒ 分岐は 1 か所。
  - 並べ替え（↑↓ とドラッグ）は純粋関数 `moveItem`、入れ替えは `replaceItemAt`（`web/src/features/combo/stepListOps.ts`）。
- **ドラッグ**——`SortableStepList`（`DndContext` ＋ `SortableContext` ＋ `DragOverlay`）。マウス ・タッチ ・キーボードで動く。持ち上げた行は影 ・`scale(1.02)` で浮き、元の位置は薄く残る。他の行は 150ms で動いて場所を空ける。`prefers-reduced-motion` では動きを止める（`usePrefersReducedMotion`）。
- **入れ替え中の目印**——行は琥珀色の枠 ・背景、ボタンは `aria-pressed`。入力欄（仮想コントローラ）の真上に「N 番目の技を入れ替え中。次に入れた技に置き換わります［やめる］」。
- **文言**——新キー `comboEditor.stepList.*`（ja / en）。見出し「編集ボタンについて」を「補足ボタンについて」に、`help.recipeModifier` の本文の「「編集」ボタン」を「「補足」ボタン」に直した（失効した語を残さない）。

## 1.1 Plan の承認（§9.4）——開発者の回答（2026-10-18）

| 問い | 回答 | 実装した形 |
|---|---|---|
| §9.4-1 補足のボタンの文言 ・アイコン | **(c) 文字とアイコン** | lucide `StickyNote` ＋「補足」。aria-label ・title は「補足を編集」 |
| §9.4-2 入れ替えたときの、その行の補足 | **(b) 消す** | 入れ替えた行は、新しく足した技と同じ状態になる。入力と一緒に入る補足（全技一覧の補足欄 ・OD 変種の flags）だけが入る |
| §9.4-3 セットプレイのレシピにも入れるか | **(a) 入れる** | `SetupRecipeEditor`（セットプレイ編集の画面 ・登録画面の中のセットプレイ行の 2 面）にも同じ行 ・同じ操作 |
| 入れ替えを始める操作（Plan で追加で問うた） | 開発者「押下してドラッグで位置入れ替えであることがわかる内容にしたいが、差し替えでは不十分な気がする。案はないか」→ 案を 3 つ示し、**「つまみ＋入れ替え」** | ドラッグは左端の ⠿ つまみ（`GripVertical`）。訂正のボタンは「入れ替え」（lucide `Replace`） |
| ドラッグの掴み方（同） | **つまみだけで掴む** | マウス＝4px 動かすと開始 ／ タッチ＝つまみを 200ms 長押し ／ キーボード＝つまみで Space → ↑↓ → Space（Esc で取り消し）。つまみだけ `touch-action: none` |

**Plan の未決事項 2 点**（どちらも「回答が無ければ推奨案で進める」と書いた軽微なもの。回答は無かった）:

1. ボタン名「入れ替え」とドラッグの「並べ替え」の区別——アイコン（`Replace`）とバナーの文で区別する案で進めた。
2. 複数候補の同期——`useStepListEditing` が最新の並びを ref で持つ形で入れた（§3 の 2 の末尾）。

## 2. as-built

### 2.1 行のボタン（左から）

| 要素 | 文言 ・アイコン | aria-label | test-id |
|---|---|---|---|
| つまみ | `GripVertical` | `N 番目をドラッグで並べ替え` | `step-list-drag-handle`（新） |
| 上へ ・下へ | ↑ ・↓（従来どおり） | `上へ` ・`下へ`（セットプレイは着手前 `上に移動` ・`下に移動`。コンボ側の名前へ揃えた） | なし（従来どおり） |
| **技変更**（旧「入れ替え」＝§10） | `Pencil` ＋「技変更」（旧 `Replace` ＋「入れ替え」） | `N 番目の技を変更`（`aria-pressed`） | `step-list-replace`（新。改名していない） |
| 補足 | `StickyNote` ＋「補足」 | `補足を編集` | `step-list-modifiers`（新） |
| 削除 | 「削除」（従来どおり） | `削除` | なし（従来どおり） |

- 行 `step-list-row`（新。入れ替え中は `data-replacing="true"`）／ バナー `step-list-replace-banner` ・`step-list-replace-cancel`（新）／ 浮かせた行 `step-list-drag-overlay`（新）。
- **★新しい test-id は `step-list-*` に置いた。`recipe-step-*` へは足していない**——`m30-04` が `[data-testid^="recipe-step-"]` で数えているため（`DES-005` §6.8 の `CHANGE-199` の型）。既存の test-id（`recipe-step-list` ・`recipe-step-preset-alias` ・`setup-recipe-steps-empty`）は変えていない。

### 2.2 入れ替え中の各操作

| 操作 | 振る舞い |
|---|---|
| 技を入れる（全技一覧の［追加］・仮想コントローラ ・物理コントローラ ・キーボード ・コマンド技の入力） | その行を置き換え、入れ替え中を抜ける。位置は変えない |
| ［やめる］／ 同じ行の「入れ替え」をもう一度 ／ Esc | 取り消す（Esc はダイアログが開いている間 ・既定動作が止められたキーでは効かない） |
| 別の行の「入れ替え」 | そちらへ移る |
| ↑↓ ・ドラッグ ・削除 ・末尾の削除（仮想コントローラ ・物理の削除） | 入れ替え中を取り消してから行う（指示書 §4.2 の推し） |
| 補足（行のボタン ・物理の「修飾」） | 入れ替え中を取り消してからダイアログを開く |
| ドラッグを始める | 入れ替え中を取り消す（掴んだ時点。同じ位置へ落としても取り消したまま。レビュー 低-2） |

- **★入れ替えを始めた面が物理入力の受け手になる**（レビュー 高-1 の取り込み）。物理 ・キーボード ・コマンド技の入力は「最後に触った面」（`VirtualController` の `onPointerDownCapture` ・`onFocusCapture` の `claim`）へ届く。行の「入れ替え」は `VirtualController` の外に在るため、着手直後の実装では押しても受け手が移らず、登録画面（コンボ ＋ セットプレイ行）でキーボードの入力が別の面の末尾へ足されていた。⇒ `VirtualController` に `replacing` を足し、true になったときに `claim` する。

### 2.3 ドラッグ中の物理 ・キーボードの入力

ドラッグ中は `ModalPresenceMarker`（`src/lib/modal-presence.ts`）を `DragOverlay` の中に置き、物理 ・キーボードの入力を止める。キーボードでの並べ替えの ↑↓ が方向の入力としてレシピへ入らないようにするため。マーカーは浮かせた行と一緒にマウント ・アンマウントされる（同ファイルの「開閉で入れ替わる側へ置く」の規則どおり）。

## 3. §3.3 の確認結果

1. **一覧の部品**——`RecipeBuilder`（`ComboEditor.tsx` の 1 か所。新規 ・編集 ・コピーの 3 モード）→ `StepRow`。`SetupRecipeEditor` は `StepRow` を使わない自前の行で、`SetupEditorPage`（`/combos/:comboId/setups/new` ・`/setups/:setupId`）と `SetupInputRow`（登録画面の中のセットプレイ行）の 2 面が使う。`ModifiersEditor` は元から両者で共有。
2. **技を足す経路**——受け口は各エディタに 2 つ。(a) 全技一覧の `handleAdd`、(b) `handleVCStepAdd`。仮想コントローラの全タブ ・物理コントローラ ・キーボード ・コマンド技の入力（`usePhysicalRecipeInput` → `onStepAdd`）は (b) に来る。ターゲットコンボも 1 回の入力で 1 技。
   - **1 回の効果で複数の技が来うるのは `PhysicalInputProvider.tsx` の候補ループだけ**（`for (let i = fresh.length - 1; …) handler(fresh[i])`）。着手前は各呼び出しが描画時点の `steps` から組み立てていたため、先の候補が後の候補で上書きされうる形だった（コードを読んでの推測。再現はしていない）。
   - ⇒ `useStepListEditing` は最新の並びを ref で持ち、呼ぶたびに直前の結果へ積む。入れ替え中の判定も ref で読む。1 つ目の候補で置き換え、残りは末尾へ足す（単体テストで固定した）。
3. **入れ替えで変わる値**——`Step { id?, stepOrder, moveId?, moveCode?, modifiers? }`。方向 ・強度は `moveId` に畳まれており、派生の付属情報は無い。置き換えると `ComboEditor` の dirty 判定 ・始動技の自動決定（先頭の技）・重複チェック（300ms デバウンス）が既存のまま再計算される。クライアント側のダメージ再計算は無い。
4. **並べ替えの今の実装**——↑↓ はインラインの入れ替えで、純粋関数もテストも無かった（セットプレイ側は同じコードの複製）。⇒ ↑↓ もドラッグも `moveItem` を通す形にした。
5. **依存**（npm レジストリで 2026-10-18 に実査）:

   | パッケージ | 版 | ライセンス | 最終公開 | 種別 |
   |---|---|---|---|---|
   | `@dnd-kit/core` | 6.3.1 | MIT | 2024-12-05 | 直接 |
   | `@dnd-kit/sortable` | 10.0.0 | MIT | 2024-12-04 | 直接 |
   | `@dnd-kit/utilities` | 3.2.2 | MIT | 2023-11-06 | 推移 |
   | `@dnd-kit/accessibility` | 3.1.1 | MIT | 2024-11-23 | 推移 |
   | `tslib` | 2.8.1 | 0BSD | 2026-06 | 推移（lockfile には既に在った） |

   - **2 年の基準**（`rules-dependency-policy.md`）は新しく足す直接依存に当てる。直接の 2 件はどちらも 2 年以内。`@dnd-kit/utilities` は推移依存で 2 年を越えている。
   - `@dnd-kit/modifiers` は足していない（縦の一覧は sortable の戦略で足りる）。後継の `@dnd-kit/react` は 0.x のため採っていない。
   - **バンドルの増分**（`pnpm build` の前後。本サブの自前のコードと文言を含む）: `index-*.js` 1,724.41 kB → 1,783.94 kB（**+59.53 kB**）／ gzip 561.03 kB → 581.10 kB（**+20.07 kB**）。
6. **スマホの幅**——つまみだけで掴む。つまみに `touch-action: none`、200ms の長押しで掴む。行の他の場所はスクロールのまま。
7. **段 (ii) の基準値**——§5 の「着手前」。

## 4. 破壊確認（§4.4）

`moveItem` の入れ替えの向きを逆にした（`splice(from, 1)` → `splice(to, 1)`、`splice(to, 0, …)` → `splice(from, 0, …)`）。

```text
$ git diff --stat
 web/src/features/combo/stepListOps.ts | 4 ++--
 1 file changed, 2 insertions(+), 2 deletions(-)
$ make test-web-related F="web/src/features/combo/stepListOps.ts" > break-unit.txt 2>&1; echo "UNIT EXIT=$?"
UNIT EXIT=2
 FAIL  src/features/combo/stepListOps.test.ts > moveItem(M43-11) > 先頭を末尾へ動かすと、間の要素が 1 つずつ前へずれる
 FAIL  src/features/combo/stepListOps.test.ts > moveItem(M43-11) > 末尾を先頭へ動かすと、間の要素が 1 つずつ後ろへずれる
 FAIL  src/features/combo/hooks/useStepListEditing.test.ts > useStepListEditing(M43-11) > 並べ替え・削除・末尾の削除は、入れ替え中を取り消してから行う
 Test Files  2 failed | 18 passed (20)
      Tests  3 failed | 410 passed (413)
$ make e2e-only P="m43-11" > break-e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=2
  ✘  3 [chromium] › e2e/m43-11-step-list-replace-and-drag.spec.ts:175:3 › M43-11 コンボのレシピ › ★★ドラッグ: つまみで掴んで入れ替えると、↑↓ と同じ並びになり、保存した順が変わる (1.6s)
  ✘  6 [chromium] › e2e/m43-11-step-list-replace-and-drag.spec.ts:224:3 › M43-11 セットプレイのレシピ(§9.4-3 = (a)) › ★★セットプレイの編集でも、入れ替え・ドラッグが効き、保存した順に出る (2.1s)
  2 failed
  3 passed (45.7s)
```

- **★隣どうしの入れ替え（↑↓）は向きを逆にしても結果が同じ**（`moveItem(i, i+1)` と `moveItem(i+1, i)` は一致する）。⇒ ↑↓ のテストはこの破壊を検出しない。検出したのは 2 つ以上離れた移動のテスト（単体の先頭↔末尾 ・E2E のドラッグ）である。
- 戻した後:

```text
$ git status --short
(出力なし)
$ git diff --stat
(出力なし)
```

## 5. 自己テスト（段 (ii)）

**着手前（`2306601`）**:

```text
$ make test-go-debug > base-go.txt 2>&1; echo "GO EXIT=$?"; grep -c "^--- FAIL" base-go.txt; grep -c "^ok" base-go.txt
GO EXIT=0
0
71
$ make test-web > base-web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  256 passed (256)
      Tests  3388 passed (3388)
$ make e2e > base-e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
  471 passed (9.1m)
```

**着手後**: コミット `ab779a9` の作業ツリー（実装 `ee32c0b` ＋ NOTICE）。

```text
$ make test-go-debug > s2-go.txt 2>&1; echo "GO EXIT=$?"; grep -c "^--- FAIL" s2-go.txt; grep -c "^ok" s2-go.txt
GO EXIT=0
0
71
$ make test-web > s2-web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  258 passed (258)
      Tests  3410 passed (3410)
$ make e2e > s2-e2e.txt 2>&1; echo "E2E EXIT=$?"; grep -c "✘" s2-e2e.txt
E2E EXIT=0
0
  476 passed (9.1m)
```

- 件数は基準値 ＋ 足した本数どおり: Vitest 3388 ＋ 22（§5.2 の 6 ＋ 7 ＋ 5 ＋ 4）＝ 3410、テストファイル 256 ＋ 2（新規 2 本）＝ 258 ／ E2E 471 ＋ 5 ＝ 476。Go はソースを触っておらず 71 パッケージのまま。
**取り込み後**（コミット `d357184` の作業ツリー。レビューの取り込みでソースを変えたため、段 (ii) を回し直した＝`rules-work-map.md` §1.2 の取り込みの行。★本サブの段 (ii) の記録はこちらである）:

```text
$ make test-go-debug > s3-go.txt 2>&1; echo "GO EXIT=$?"; grep -c "^--- FAIL" s3-go.txt; grep -c "^ok" s3-go.txt
GO EXIT=0
0
71
$ make test-web > s3-web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  259 passed (259)
      Tests  3415 passed (3415)
$ make e2e > s3-e2e.txt 2>&1; echo "E2E EXIT=$?"; grep -c "✘" s3-e2e.txt
E2E EXIT=0
0
  477 passed (9.2m)
```

- 取り込みで足した本数どおり: Vitest 3410 ＋ 5（`commandMode.test.tsx` 2 ・`usePrefersReducedMotion.test.ts` 3）＝ 3415、ファイル 258 ＋ 1 ＝ 259 ／ E2E 476 ＋ 1 ＝ 477。
- 常設の検査は §9.1（完了報告を書いた後に回した）。

### 5.1 段 (i) で回したもの

```text
$ make test-web-related F="…StepRow.tsx …useStepListEditing.ts …stepListOps.ts …SetupRecipeEditor.tsx …RecipeBuilder.tsx …ja.json" ; echo "EXIT=$?"
EXIT=2   ← セットプレイの「補足のボタンでダイアログが開く」1 件。同ファイルは ModifiersEditor をモックしており開いたことを観測できない。⇒ その 1 件は文言だけを見る形にした（開くことは RecipeBuilder.test.tsx と E2E で見る）
$ make test-web-related F="…SetupRecipeEditor.tsx …RecipeBuilder.tsx"; echo "EXIT=$?"
EXIT=0
 Test Files  18 passed (18)
      Tests  400 passed (400)
$ cd web && pnpm exec tsc --noEmit -p tsconfig.json; echo "EXIT=$?"
EXIT=0
$ cd web && pnpm typecheck:e2e; echo "EXIT=$?"
EXIT=0
$ make e2e-only P="m43-11"; echo "EXIT=$?"
EXIT=0
  5 passed (38.3s)
$ bash scripts/check-import-order.sh / check-enum-sync.sh / check-browser-storage-keys.sh
EXIT=0 / EXIT=0 / EXIT=0
```

- 1 回目の `make e2e-only P="m43-11 m21-07 m37-06 m30-04 m21-05"` は EXIT=2（20 passed ・2 failed）。新 spec の 2 本が、基本情報タブにあるメモ欄をレシピタブのまま埋めようとして時間切れになった。メモは要らないため消した（後片付けは作った id で行う）。追随した既存 3 本（m21-07 ・m37-06 ・m30-04）と m21-05 はこの回で緑。

### 5.2 足したテスト

| 種類 | ファイル | 本数 |
|---|---|---|
| 純粋関数 | `web/src/features/combo/stepListOps.test.ts`（新） | 6 |
| フック | `web/src/features/combo/hooks/useStepListEditing.test.ts`（新）——入れ替え ・候補が続けて来たとき ・取り消し ・Esc とダイアログ ・他の操作で取り消す ・並びが縮んだとき | 7 |
| 部品 | `RecipeBuilder.test.tsx`（追記）——全技一覧で入れ替え ・補足が消える ・取り消し 3 つ ・↑↓ ・補足のボタン ・つまみ | 5 |
| 部品 | `SetupRecipeEditor.test.tsx`（追記）——仮想コントローラで入れ替え ・やめる ・↑ で `_order` ・補足のボタン | 4 |
| E2E | `web/e2e/m43-11-step-list-replace-and-drag.spec.ts`（新）——入れ替え（全技一覧 ・仮想コントローラ ・キーボードの 3 経路 ・取り消し 3 つ）／ 補足が消えた形で保存の要求に出る ／ ドラッグ＋↑ の後の保存の要求 ／ 補足のボタン ／ セットプレイの入れ替え ・ドラッグ ・保存の要求 | 5 |
| **取り込みで足したもの** | `commandMode.test.tsx`（追記）——コマンド技の入力 ・Gamepad で入れ替え（レビュー 中-2）／ `web/src/hooks/usePrefersReducedMotion.test.ts`（新。中-3）／ E2E に「入力面が 2 つある登録画面でキーボードの入力が入れ替えた行へ届く」（高-1）・ドラッグの E2E に「掴むと入れ替え中が取り消される」（低-2） | Vitest 2 ＋ 3 ／ E2E 1（＋確認 1 行） |

- **ドラッグの後の順は E2E で見る**（マウス）。jsdom は要素の位置を持たないため、部品テストでキーボードセンサーの移動を確かめられない。
- **物理コントローラ ・コマンド技の入力は E2E で通していない**（実機を要する＝`m21-05` spec の冒頭）。どちらもキーボードと同じ `onStepAdd` → `handleVCStepAdd` → `stepList.add` を通る。⇒ 取り込みで `commandMode.test.tsx`（`PhysicalInputProvider` の実体の上で Gamepad のサンプル ・キーボードを流す既存の土台）に 2 本を足して固定した。

### 5.3 既存のテストの追随

| ファイル | 何を変えたか |
|---|---|
| `RecipeBuilder.test.tsx` ・`SetupRecipeEditor.test.tsx` | 見出し「編集ボタンについて」→「補足ボタンについて」（5 か所 ・4 か所） |
| `web/e2e/m21-07-modal-input-suppression.spec.ts` | 名前「編集」でボタンを探していた 1 か所を test-id `step-list-modifiers` へ |
| `web/e2e/m37-06-modifier-height.spec.ts` | 同（`exact: true` の理由のコメントも新しい名前に合わせて直した） |
| `web/e2e/m15-02-info-mark.spec.ts` ・`recipeDisplay.ts` | 旧名「編集ボタンについて」を書いたコメントを直した（取り込み。レビュー 高-2 ・高-3） |

- 名前「編集」でボタンを探す spec の全数: `grep -rn '"編集"' web/e2e/*.ts` で `link` 以外は上の 2 件だけ（他の 7 件は詳細画面の「編集」リンク）。

## 6. 変更統計（`git diff --stat 2306601 ab779a9`＝実装 ・NOTICE。文書の手番は含まない）

```text
 NOTICE                                                       |   5 ++-
 web/e2e/m21-07-modal-input-suppression.spec.ts               |   7 +++-
 web/e2e/m37-06-modifier-height.spec.ts                       |  11 ++----
 web/e2e/m43-11-step-list-replace-and-drag.spec.ts            | 265 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 web/package.json                                             |   2 +
 web/pnpm-lock.yaml                                           |  53 +++++++++++++++++++++++++++
 web/src/features/combo/components/RecipeBuilder.test.tsx     | 140 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++---
 web/src/features/combo/components/RecipeBuilder.tsx          |  96 ++++++++++++++++++++++++++++++++----------------
 web/src/features/combo/components/SortableStepList.tsx       | 145 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 web/src/features/combo/components/StepReplaceBanner.tsx      |  35 ++++++++++++++++++
 web/src/features/combo/components/StepRow.tsx                | 174 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++-------
 web/src/features/combo/hooks/useStepListEditing.test.ts      | 117 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 web/src/features/combo/hooks/useStepListEditing.ts           | 110 ++++++++++++++++++++++++++++++++++++++++++++++++++++++
 web/src/features/combo/stepListOps.test.ts                   |  51 ++++++++++++++++++++++++++
 web/src/features/combo/stepListOps.ts                        |  37 +++++++++++++++++++
 web/src/features/setup/components/SetupRecipeEditor.test.tsx |  86 +++++++++++++++++++++++++++++++++++++++++--
 web/src/features/setup/components/SetupRecipeEditor.tsx      | 193 +++++++++++++++++++++++++++++++++++++++++++++--------------------------------------------------
 web/src/hooks/usePrefersReducedMotion.ts                     |  29 +++++++++++++++
 web/src/locales/en.json                                      |  25 ++++++++++++-
 web/src/locales/ja.json                                      |  25 ++++++++++++-
 20 files changed, 1434 insertions(+), 172 deletions(-)
```

- **新規のファイルは 8 本で、すべて追加だけ**（deletions 0）。`StepRow.tsx` は既存のファイルの書き換え。

## 7. 開発者の手動確認（§7.1-4）

**2026-10-18 に開発者が実施し、8 項目すべて合格した**（逐語＝「手動確認は全部OKでした」。ボタン名を「技変更」へ改めた後〔§10〕の画面で確認）。

| # | 確認すること | 結果 |
|---|---|---|
| 1 | PC のマウスで、つまみを掴んで行を並べ替えられる。持ち上げた行が浮き、他の行が動いて場所を空ける | **OK** |
| 2 | スマホのタッチで、つまみを長押しして並べ替えられる。行の他の場所では縦にスクロールできる | **OK** |
| 3 | 行の「技変更」→ 仮想コントローラ（または物理 ・キーボード）で技を入れる → その行が置き換わる。補足は消える | **OK** |
| 4 | 取り消し（［やめる］・同じ行の「技変更」・Esc） | **OK** |
| 5 | 補足のボタンの見た目（技の訂正に見えないか） | **OK** |
| 6 | セットプレイの編集画面 ・登録画面のセットプレイ行でも同じ | **OK** |
| 7 | キーボードでの並べ替え（つまみへ Tab → Space → ↑↓ → Space ／ Esc で取り消し）。並べ替えの間、↑↓ がレシピへ方向として入らない | **OK** |
| 8 | OS の「視差効果を減らす」を入れると、ドラッグ中に他の行が滑らず、落としたときのアニメーションも出ない | **OK** |

## 8. 製造判断 ・注記

### 8.1 判断した点（ハード列に当たらないもの）

- **行の id は位置で振った**（`step-0` …）。steps は行ごとの固有 id を持たない。ドラッグ中は並びが変わらないため、位置の id で足りる（推測）。
- **値は推測で決めた**: 他の行が動く長さ 150ms ・マウスの起動距離 4px ・タッチの長押し 200ms ・許す揺れ 5px（指示書 §2.3 の例外条項）。
- **en の語**: 「補足」は `Supplement`（`help.modifier` の en「supplementary settings」に合わせた）。「入れ替え」は `Replace`（§10 で「技変更」＝`Change move` へ）。
- **NOTICE §5 の数を直した**（フロントの直接依存 45 → 47、MIT 40 → 42）。数が失効するため。

### 8.2 着手前から在った性質で、本サブで直ったもの

- 物理入力の候補ループで、先の候補が後の候補に上書きされうる形（§3 の 2）。入れ替えを全経路で正しく動かすのに要るため直した（Plan の未決事項 2）。

### 8.3 キーボードの割り当てとつまみ

- 利用者が Space や矢印キーを技の入力へ割り当てていると、つまみにフォーカスがある状態でそのキーを押したとき、ドラッグを始める前に技の入力も走る。ボタンにフォーカスがあるときの既存の振る舞いと同じである（編集できる要素ではないため、`isEditableElementFocused` のガードは効かない）。ドラッグが始まった後は §2.3 で止まる。

## 9. レビュー ・取り込み ・記録

- **レビュー報告書**: `docs/progress/m43-11-review.md`（Phase B。fresh subagent。fork は使っていない）。
- **指摘の件数 ・採否**: 高 4 ・中 5 ・低 6。
  - 採用は 10 件（高-1〜3 ・中-2〜4 ・低-1 ・低-2。中-4 は §9.1 で実施）。
  - 開発者へ依頼 1 件（高-4＝手動確認。§7）。判断を回す 2 件（中-1 ・中-5。設計伝達レポート §4）。不採用 3 件（低-3〜5）・記録のみ 1 件（低-6）。
  - **「高」の不採用は 0 件。**
  - 採否と理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。取り込みのコミットは `d357184`。
- **再レビューの往復**: 0 回。未解消のまま停止した項目は無い（§J 行の原稿なし）。
- **取り込み後の段 (ii)**: §5 の「取り込み後」。
- **Phase D**: `docs/progress/progress-log.md` の末尾へ索引行と依存の選定理由を足した。設計伝達レポート `docs/handover/design-reports/20261018-m43-11-design-exceptions.md` を作った。

### 9.1 常設の検査（`rules-machine-checks.md` の表。リリース系の 5 本〔`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme` ・`check-release-version`〕を除く全数）

完了報告 ・レビュー報告 ・索引行 ・設計伝達レポートを書いた後（`b4b4d93` ＋ 未コミットの Phase D）で回した。各コマンドは `bash scripts/<名前>.sh > <名前>.txt 2>&1; echo "<名前> EXIT=$?"` の形で、出力をファイルへ全量落とした。

```text
check-artifact-integrity EXIT=0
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
check-md-emphasis EXIT=1   ← 設計伝達レポート :95 の閉じない強調（自分の行）。直して再実行 → EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-md-emphasis(ファイル指定: M43-11-completion-report.md ・m43-11-review.md ・20261018-m43-11-design-exceptions.md) EXIT=1 → 同じ 1 行を直して EXIT=0
```

- **本節を書き足した後に、完了報告を入力に取る検査をもう一度回した**——結果は下の 1 行。

```text
check-progress-log-index EXIT=0 / check-completion-report-md-emphasis EXIT=0 / check-doc-inventory EXIT=0 / check-md-emphasis EXIT=0 / check-md-emphasis(files) EXIT=0
```

## 10. 追補（2026-10-18）——ボタン名を「技変更」へ

- **開発者の要望（逐語）**: 「入れ替えボタンですが、やはり編集とか技変更にラベルを変えてもらえますか？」→ 選択肢「技変更」／「編集」を示し、**「技変更」**。「編集」は着手前に補足のダイアログを開くボタンの名前だったため、推しから外した。
- **変えたもの**（コミット `459f497`）: 文言（`comboEditor.stepList.replace` ＝「技変更」・`replaceAria` ＝「N 番目の技を変更」・`replacingBanner` ＝「N 番目の技を変更中。次に入れた技に置き換わります」。en は `Change move` 等）／ アイコン `Replace` → `Pencil`（行のボタンとバナー）／ ボタン名を書いたコメント ・テスト名。
- **変えていないもの**: 押したときの振る舞い ・test-id（`step-list-replace` ・`step-list-replace-banner` 等）・内部名（`replace` ・`replacingIndex`）。
- **足したテスト**: `RecipeBuilder.test.tsx` に「技変更のボタンは「技変更」と読める」1 本（文言 ・aria-label ・バナーの文）。それまでボタンの文言を主張するテストは無かった。
- **段 (i)**: `tsc` EXIT=0 ／ `typecheck:e2e` EXIT=0 ／ `check-import-order` EXIT=0 ／ `make test-web-related F="…StepRow.tsx …StepReplaceBanner.tsx …ja.json"` EXIT=0（132 files ・2007 tests）／ `make e2e-only P="m43-11"` EXIT=0（6 passed）。
- **段 (ii)**（コミット `459f497` の作業ツリー）:

```text
$ make test-go-debug > s4-go.txt 2>&1; echo "GO EXIT=$?"; grep -c "^--- FAIL" s4-go.txt; grep -c "^ok" s4-go.txt
GO EXIT=0
0
71
$ make test-web > s4-web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  259 passed (259)
      Tests  3416 passed (3416)
$ make e2e > s4-e2e.txt 2>&1; echo "E2E EXIT=$?"; grep -c "✘" s4-e2e.txt
E2E EXIT=0
0
  477 passed (9.2m)
```

  - 件数: Vitest 3415 ＋ 1（技変更の文言）＝ 3416 ／ E2E 477（増減なし）。

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 起票していない（設計卓が受理の手番で採番する）。⇒ registry ・ボードの写しの直しは無い。
- **マイグレ連番**: 消費していない。
- **版を上げた文書**: なし（製造は設計書を編集していない）。
- **設計卓の手番で要るもの**:
  - `DES-005` §5.7 項目 7 ・§5.9 ・§6.7（「「編集」ボタンから修飾情報を付与」の記述）・§6.8（test-id の表に `step-list-*`）を as-built へ。
  - `Memo_Someday` の該当行（ドラッグの入れ替え）を開発者が畳む（指示書 §10）。
- **`progress-log.md` の索引行 ・依存の選定理由 ・設計伝達レポート**: 追記 ・作成済み（`progress-log.md` の末尾に索引行と依存の選定理由。設計伝達レポート `docs/handover/design-reports/20261018-m43-11-design-exceptions.md`）
