# M56-06 完了報告——その場の編集を縦に短くする（区分をプルダウンに ・技を足す盤をダイアログに）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M56-06-inline-edit-dropdowns-and-move-dialog.md` v1.0.0 |
| ブランチ | `claude/funny-babbage-5kxpf8`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `3decd02`（`Merge pull request #486`） |
| コミット | 本体 `89a8712` ／ テスト ・E2E ・ドラッグの transition の直し `4be81d1` ／ import 順 `52657f8` ／ ほかは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-16 |

---

## 1. 要約

- **区分のプルダウン（決定 A ・B）**: その場の編集の始動位置（8 択）とヒット種別（9 択）をネイティブの `<select>` にして 1 行に並べた（スマホ幅は 2 行）。**入力方式の切り替え（通常 ／ ％ ／ マス）は出さない。** 選んだときの処理は専用画面の区分のボタンと同じ `setPositionBand`。⇒ 区分を変えなければマス数を保つ ／ 別の区分なら代表値 ／ 不問なら空（開発者の決定＝専用画面と同じ規則）。**マス数が区分の代表値と違うとき（マス ・％で入れた行）だけ**、プルダウンの横に「85 マス (53.1%)」を読むだけで出す（§9.4-2 の決定）。
- **技を足す盤のダイアログ（決定 C ・D）**: 盤（仮想コントローラ ・全技一覧）は普段出さない。ステップの一覧の下の［＋ 技を足す］と、行の［技変更］で**中央のダイアログ**に出す。**技を 1 つ選ぶと足して（置き換えて）閉じる。** 上部にレシピの 1 行と「（ここに足す）」、置き換えのときは見出し「N 手目を置き換え中」とその手の強調。［閉じる］・Esc ・後ろの暗い所で閉じ、閉じると技変更を取り消す（フォームの値は残る）。**PC では見出しをつかんでドラッグで動かせる**（画面の外へは出ない ・開くたびに中央 ・スマホ幅では動かさない）。共有のダイアログのプリミティブは直していない。新しい依存は足していない。
- **ステップの行（決定 A）**: スマホ幅（`sm` 未満）では技名を 1 行目 ・操作を 2 行目に送る（`StepRow` のクラスだけ）。⇒ **専用画面 ・セットプレイの編集のスマホ幅にも効く**（指示書 §4.3 が許している）。その場の編集の行は詰めた（1280 で 1 手 42px → 34px）。
- **物理入力（決定 E ・§9.4-1 の決定＝説明を隠すだけ）**: 盤のダイアログには物理入力の説明の行（パッドの状態とキャリブレーション ・キーボードの状態と登録 ・告知 ・読み取り表示）を出さない。物理入力の口（`usePhysicalRecipeInput`）は変えていない。**実際の効き方は「暗黙」**: 盤はダイアログの中にしか無く、閉じている間はその場の編集に入力面の登録が無いので物理入力は届かない。開いている間は共有のダイアログの目印（`ModalPresenceMarker`）が物理入力の効果を止める。
- **頭の 1 行 ・キャラ固有状態（決定 A）**: 区画の頭に「コンボ #N を編集中」・範囲の注記 ・［全部の項目を編集］を 1 行に置いた（［全部の項目を編集］は保存の行の左から移した。test-id は不変）。キャラ固有状態は枠 ・見出し ・「隠す」を外した 1 行。
- **縦の長さ**（その場の編集の区画。10 手のコンボ ・Chromium）: **1280＝1126px → 648px（−42%）／ 390＝2967px → 1444px（−51%）**（§9）。
- **専用画面（`exit=page`）の盤 ・入力方式 ・物理入力は変えていない。** 常設の golden は期待値を 1 行も更新していない（§5）。API ・スキーマ ・マイグレ ・Go ・ブラウザストレージのキー ・依存は変えていない。

## 1.1 Plan の承認（開発者の回答の引用）

Plan の段の AskUserQuestion への開発者の回答（2026-11-16）:

- 指示書の解決（引数 `M56-06` → `M56-06-inline-edit-dropdowns-and-move-dialog.md`）＝「**はい**」
- §9.4-1（物理入力）＝「**説明を隠すだけ**」（推しは「切る」だった。実査で切る手間は小さいと示した上で、開発者がこちらを選んだ）
- §9.4-2（マス ・％の見せ方）＝「**代表値と違う時だけ (Recommended)**」
- 決定 B の解釈（選び直しの規則）＝「**専用画面と同じ (Recommended)**」（区分を変えなければマス数を保つ ／ 別の区分なら代表値 ／ 不問なら空。別の区分でマス数を残す形はサーバがマス数を勝たせるため採れない、と添えて問うた）
- §9.4-3（ダイアログの見出し）＝推し（モックの (b)）のまま計画に書き、計画（ExitPlanMode）が承認された。計画の「■ 未決事項」に書いた軽微な 3 点（見出しの形 ・［全部の項目を編集］を頭の行へ移す ・行の「削除」の文字は残し余白だけ詰める）は、承認のときに異論が無かったので推しのまま進めた。

## 2. §3.3 着手前の確認の結果

| # | 結果 |
|---|---|
| 1 | `M56-05` の形＝`ComboEditor.tsx` の `isCompact`（`exit.kind==="inline" && mode==="edit"`）の 2 段組。左＝`ComboEditorBasicFields variant="inline"`、右＝`ComboEditorRecipePanel standalone`。始動位置の値は `position`（区分。不問は `""`）と `startPositionMass`（文字列）。％はマス数へ換算して持つ。入力方式は `useStartPositionInput` のローカル state。**不変条件＝区分が決まっていればマス数は必ず値を持つ**（`D-864`）。⇒ 通常入力で選んだ行とマス ・％で入れた行は値だけでは見分けられない（§9.4-2 を問うた理由） |
| 2 | 盤は `RecipeBuilder.tsx` の 1 本の中にある（置き換えの帯 ・`VirtualController` ・全技一覧）。専用画面とその場の編集は同じ `RecipeBuilder` を描く。［技変更］は `useStepListEditing` の `replacingIndex` で、置き換えの分岐は `add()` の 1 か所（盤は置き換えを知らない）。⇒ `RecipeBuilder` に盤の出し方の prop（既定は今のまま）を足せば専用画面は変わらない。**撤退条件 1 に当たらない** |
| 3 | 物理入力の口は、`VirtualController` が `usePhysicalRecipeInput` で入力面を登録するだけ（マウントで登録）。面ごとに切る旗は無い。共有のダイアログが開いている間は効果を止める（`ModalPresenceMarker`。割り当てたキーの `preventDefault` とパッドの読み取りは続く）。**切る手間は小さい**（フックに `enabled` を足して面を登録しない ＋ 説明の行を描かない）と Plan に書き、開発者は「説明を隠すだけ」を選んだ。数字キーで区分を選ぶ仕組み（`OptionButtonGroup`）は物理入力とは別系統で、プルダウンにすれば無くなる |
| 4 | 共有のダイアログ（Radix。`components/ui/dialog.tsx`）に動かす形は無い。ドラッグのフック ・依存も無い（`@dnd-kit` は並べ替え専用）。`DialogContent` が `style` を受け取るので、その場の編集のダイアログだけが `left` ・`top` を上書きして動かす。⇒ **プリミティブは直さない。撤退条件 2 に当たらない** |
| 5 | 390 で技名が折れる原因＝`StepRow.tsx` の技名が `flex-1` で `min-w-0` も行送りも無い。右の操作（↑ ↓ 技変更 補足 削除）と修飾の要約が先に幅を取り、技名には 1 文字分しか残らない。`StepRow` は専用画面と `SetupRecipeEditor`（セットプレイの編集）も使う（コンボ詳細は使わない） |
| 6 | 段 (ii) の基準値は、承認の後、編集を始める前に取った（§7.0。`3decd02`） |

## 3. 実装（as-built）

| 面 | ファイル | 中身 |
|---|---|---|
| 区分のプルダウン | `BasicInfoSection.tsx` | inline の枝だけ、`InlineStartPositionSelect` ・`InlineHitTypeSelect`（ネイティブの `select`）を 1 行に。マス ・％の読み表示は既存の `formatPositionMass`（詳細画面と同じ丸め）。M56-05 が inline 用に足した `BasicStartPositionField` ・`BasicHitTypeField` の `stacked` は呼び手が無くなったので外した |
| キャラ固有状態 | `CustomStatesSection.tsx` ・`ComboEditorBasicFields.tsx` | `variant="inline"`＝`CollapsibleFieldset` を使わず、flag は名前とボタン群を 1 行に。int は今の欄のまま枠なしで並べる |
| 頭の 1 行 | `ComboEditor.tsx` ・`ComboEditorSaveRow.tsx` | 「コンボ #N を編集中」・注記 ・［全部の項目を編集］。保存の行の `inline` は boolean にした（昇格 ・トグルを出さないだけ） |
| 盤のダイアログ | `RecipeBuilder.tsx` ・新規 `RecipeBoardDialog.tsx` ・`ComboEditorRecipePanel.tsx` | `RecipeBuilder` の `boardPresentation`（既定 `"panel"`＝今のまま）。`"dialog"` は盤を `RecipeBoardDialog`（共有の `DialogContent`）の中に描き、`handleVCStepAdd` ・全技一覧の `handleAdd` の後に閉じる。［技変更］は `toggleReplace` ＋ 開く。閉じたら `cancelReplace`。200 手で［＋ 技を足す］を押せなくする（今の上限と同じ条件）。`ComboEditorRecipePanel` の `compact` で渡す |
| ドラッグ | 新規 `hooks/useDraggableDialogOffset.ts` | 見出しの `pointerdown` → `setPointerCapture` → 動いた量を `left` ・`top` へ。つかんだ時点の矩形と窓から動かせる幅を決めて抑える。閉じたら中央へ。`useIsMobile`（`sm` 未満）なら動かさない。★`transition: none` を付ける（共有の `DialogContent` の `duration-200` で `left` ・`top` が 200ms 遅れて付いて来た。E2E で実測） |
| 物理入力の説明 | `VirtualController.tsx` | `showPhysicalInputUi`（既定 true）。false で説明の行を描かない |
| ステップの行 | `StepRow.tsx` | `flex-wrap sm:flex-nowrap` ・操作の群に `basis-full sm:basis-auto` ・技名に `min-w-0 break-words` ・番号に `shrink-0`。`dense`（その場の編集だけ）で上下の余白とボタンの余白を詰める。ドラッグ中の複製（`StepRowOverlay`）も同じ折り返し |
| レシピの語 | `utils.ts` | `formatRecipeWords`（1 手ずつの語）を足し、`formatRecipeLine` はそれを ` > ` で連結する形にした（出力は不変） |
| ロケール | `locales/*.json` | `comboEditor.inline.editingHeading` ・`comboEditor.boardDialog.{open,addTitle,replaceTitle,appendHere}`。ja ・en は手で、zh-Hans ・zh-Hant ・ko は `scripts/locale-merge.mjs` で。語は既存の訳（連段 ・招式 ・콤보 ・기술 ・「第 N 步」）に揃えた |

### 3.1 設計判断（複数案と選定理由）

- **プルダウンの部品＝ネイティブの `select`**（案: Radix の `Select`〔`components/ui/select.tsx`〕／ ネイティブ）。ネイティブを採った。理由＝(1) Radix の `SelectItem` は `""` を値にできず、不問 ・古い「(未指定)」に番兵の値の包み直しが要る。(2) 開いた一覧で長い語が全文で出る。(3) 同じ編集画面の全技一覧の区分の絞り込みが既にネイティブの `select`。(4) 開いたメニューが物理入力の抑止に関わらない（Radix の Select も目印を置かないので同じ）。計画では Radix と書いていたが、実装の詳細として変えた（推測で進めてよい事項＝指示書 §9.2）。
- **盤をダイアログに出す場所＝`RecipeBuilder` の中**（案: `RecipeBuilder` の外で別の盤を作る ／ 置き換えの状態を持ち上げる ／ 中で出し分ける）。中で出し分けた。理由＝置き換えの状態（`useStepListEditing`）が `RecipeBuilder` の中にあり、同じ `stepList` を通せば「1 つ目で置き換え、残りは末尾」「200 手」などの規則を作り直さずに済む。盤の JSX を `boardCore` にまとめ、`"panel"` は今の位置 ・`"dialog"` はダイアログの中に描く（同じ要素の並び）。
- **閉じる時期＝`stepList.add` を呼んだ後**（案: 手数の変化を見る ／ 足した後）。足した後にした。手数を見ると置き換え（手数が変わらない）で閉じられない。最後の手を消すボタンでは閉じない。
- **置き換えの帯（`StepReplaceBanner`）はダイアログに出さない**。見出し「N 手目を置き換え中」が同じことを言い、帯の［やめる］はダイアログを開いたまま追加の状態に変えるだけで紛らわしいため。取り消しは閉じること。
- **ドラッグ＝自前のフック**（案: `@dnd-kit` を流用 ／ 新しい依存 ／ 自前）。自前にした。`@dnd-kit` は並べ替えの文脈（`DndContext`）を要し、ダイアログの位置合わせには重い。新しい依存は指示書 §2.2 が禁じている。
- **［全部の項目を編集］を頭の行へ移した**（残す ／ 両方に置く ／ 移す）。モックの形と指示書 §4.5（同じ行に置く）に合わせて移した。両方に置くと同じ操作が 2 つになる。

## 4. テスト

- **Vitest**（`ComboEditor.inline.test.tsx` の `★M56-06` の節 12 本 ＋ 新規 `useDraggableDialogOffset.test.ts` 5 本）:
  - 頭の 1 行（見出し ・注記 ・［全部の項目を編集］が頭にあり保存の行に無い）
  - プルダウン 2 つ（始動位置 8 ・ヒット種別 9）で直して PUT
  - 85 マスの行＝読み表示「85 マス (53.1%)」・メモを直して PATCH しても `startPositionMass: 85`
  - 代表値どおり ・不問では読み表示を出さない
  - 選び直しの規則（同じ区分＝85 のまま ／ 別の区分＝代表値 12 で PUT ／ 不問＝空）
  - 盤は普段出さない。［＋ 技を足す］でダイアログ。説明の行（`recipe-gamepad-*` ・`recipe-keyboard-*` 6 種）が無い
  - 盤のボタン（中パンチ）で 1 手足して閉じる。PUT の本文のステップ `[60, 62, 61]`
  - 全技一覧から足しても閉じる
  - ［技変更］で置き換えの状態で開く（見出し ・強調）→ 選ぶと 2 手目を置き換えて閉じる
  - Esc ・［閉じる］で閉じ、技変更を取り消し、メモの入力は残る
  - キャラ固有状態は枠なしの 1 行
  - 専用画面は今のまま（盤 ・キーボードの状態 ・入力方式のピル ・区分のボタンが在り、［＋ 技を足す］・プルダウンは無い）
  - ドラッグ（動かした量を返す ・窓の内側で止まる ・ボタンの上では動かさない ・閉じたら中央 ・スマホ幅では動かさない）
- 既存の inline のテスト 5 本は、始動位置をボタンで押していたのをプルダウンへ直した（`selectAndFlush`）。M56-05 の「出す欄」の検査は「プルダウンが在り、入力方式は無い」へ。
- **E2E** 新規 `web/e2e/m56-06-inline-edit-dropdowns-and-dialog.spec.ts`（4 本）: プルダウンで直して保存（PUT の応答の新しい id を API で引き、`corner_opponent` ・`counter` ・代表値 148）／ ［＋ 技を足す］で 1 手足して閉じる ・［技変更］で 1 手目を置き換えて閉じる ／ 1280 でダイアログを見出しから動かせる（−120 ・+40 動く ・遠くへ引いても窓の内側 ・開き直すと中央）／ 390 で技名の要素が 1 行（≤ 24px）・行が 80px 未満（その場の編集と専用画面の両方）。
- 既存の `m56-05-inline-edit-compact`: 始動位置の入力方式の期待をプルダウンへ直した。

## 5. 常設の golden の差（`SUPP-001` の常設の golden の節）

**差 0**。`ComboEditor.golden.test.tsx` は専用画面だけを描き（inline の場面は無い）、`className` を記録しない。`StepRow` の直しはクラスだけ ・`RecipeBuilder` の `"panel"` は要素の並びが今のまま ・`VirtualController` の既定は今のまま。⇒ 期待値（`testdata/combo-editor.golden.json`）は 1 行も更新していない（§8 の変更統計に無い）。

## 6. 破壊確認（§4.6）

(1) 始動位置で選び直したときにマス数を保つ処理（`useStartPositionInput.ts` の `keepsMass`）を外す:

```
$ git diff --stat
 web/src/features/combo/hooks/useStartPositionInput.ts | 3 +--
$ pnpm exec vitest run src/features/combo/components/ComboEditor.inline.test.tsx -t "M56-06"; echo "EXIT=$?"
EXIT=1
     × 選び直しは専用画面と同じ規則: 同じ区分ならマス数を保ち、別の区分なら代表値、不問なら空 151ms
 FAIL  … > 選び直しは専用画面と同じ規則: …
TestingLibraryElementError: Unable to find an element by: [data-testid="combo-editor-position-mass-readout"]
      Tests  1 failed | 11 passed | 27 skipped (39)
（戻した後）
$ git status --short
?? docs/progress/M56-06-shots/
```

(1b) 【レビュー 中-2 で追加】決定 B の実際の担保＝ほかの欄を直して保存しても 85 マスが残る経路（PATCH の本文の `startPositionMass`。`comboEditorPayload.ts`）を `null`（NULL クリア）にする:

```
$ git diff --stat -- web/src
 web/src/features/combo/comboEditorPayload.ts            |  2 +-
 （ほかの 5 本はレビューの取り込みの作業中の差分。破壊確認とは無関係）
$ pnpm exec vitest run src/features/combo/components/ComboEditor.inline.test.tsx -t "M56-06"; echo "EXIT=$?"
EXIT=1
     × マス ・％で入れた値(代表値と違う 85 マス)は横に読むだけで出し、ほかの欄を直して保存しても保つ 200ms
AssertionError: expected { version: 4, isDraft: false, …(17) } to match object { startPositionMass: 85 }
      Tests  1 failed | 11 passed | 27 skipped (39)
（戻した後）
$ git status --short
 M web/e2e/m56-06-inline-edit-dropdowns-and-dialog.spec.ts
 M web/src/features/combo/components/ComboEditorBasicFields.tsx
 M web/src/features/combo/components/RecipeBoardDialog.tsx
 M web/src/features/combo/components/RecipeBuilder.tsx
 M web/src/features/combo/components/StepRow.tsx
 M web/src/features/combo/hooks/useDraggableDialogOffset.ts
?? docs/progress/m56-06-review.md
```

（`comboEditorPayload.ts` は戻っている。残りはレビューの取り込みの作業中のファイル）

- ★(1) の `keepsMass` は「同じ区分を選び直す」経路で、ネイティブの `select` は同じ値を選んでも change を出さないので、利用者はこの経路に入らない（レビュー 中-2）。専用画面と同じ規則であることの確認として残した。

(2) 技を選んだらダイアログを閉じる処理（`RecipeBuilder.tsx` の `closeBoardAfterPick` の本体）を外す:

```
$ git diff --stat
 web/src/features/combo/components/RecipeBuilder.tsx | 2 +-
$ pnpm exec vitest run src/features/combo/components/ComboEditor.inline.test.tsx -t "M56-06"; echo "EXIT=$?"
EXIT=1
     × 盤のボタンで技を 1 つ選ぶと、末尾へ足してダイアログを閉じる 235ms
     × 全技一覧から足しても閉じる 228ms
     × ［技変更］は同じダイアログを置き換えの状態で開き、選ぶとその手を置き換えて閉じる 202ms
AssertionError: expected <div role="dialog" …(8)>…(5)</div> to be null
      Tests  3 failed | 9 passed | 27 skipped (39)
（戻した後）
$ git status --short
?? docs/progress/M56-06-shots/
```

(3) スマホ幅のステップの行の 2 行化（`StepRow.tsx` の `flex-wrap sm:flex-nowrap` と操作の群の `basis-full sm:basis-auto`）を外す:

```
$ git diff --stat
 web/src/features/combo/components/StepRow.tsx | 4 ++--
$ make e2e-only P="m56-06-inline-edit-dropdowns-and-dialog"; echo "EXIT=$?"
EXIT=2
  ✘  4 … › 幅 390 でステップの技名が縦に折れない(その場の編集 ・専用画面) (669ms)
  ✘  5 … › 幅 390 でステップの技名が縦に折れない(その場の編集 ・専用画面) (retry #1) (1.0s)
    Error: その場の編集 1 手目の高さ
    Expected: < 80
    Received:   130
  1 failed
  3 passed (36.0s)
（戻した後）
$ git status --short
?? docs/progress/M56-06-shots/
```

（`?? docs/progress/M56-06-shots/` は撮影の置き場。破壊確認の時点では未コミットだった）

## 7. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec を足す）

### 7.0 基準値（編集の前・`3decd02`）

```
$ make test-go-debug > baseline/go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE "^--- FAIL" baseline/go.txt
0
$ make test-web > baseline/web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  321 passed (321)
      Tests  4731 passed (4731)
$ make e2e > baseline/e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
  615 passed (11.4m)
$ grep -cE "✘" baseline/e2e.txt
0
```

### 7.1 段 (i)（触った画面の spec ・幅の検査）

```
$ make e2e-only P="m56-06-inline-edit-dropdowns-and-dialog m56-05-inline-edit-compact m56-02-inline-edit-in-combo-list m44-02-list-display m48-07-small-screen-fixes m43-11-step-list-replace-and-drag m37-02-controller-height"; echo "E2E EXIT=$?"
E2E EXIT=0
  51 passed (1.7m)
$ cd web && pnpm typecheck:e2e; echo "TYPE=$?"
TYPE=0
```

### 7.2 段 (ii) の全数（`4be81d1`）

```
$ make test-go-debug > stage2/go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE "^--- FAIL" stage2/go.txt
0
$ make test-web > stage2/web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  322 passed (322)
      Tests  4748 passed (4748)
$ make e2e > stage2/e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
  619 passed (11.5m)
$ grep -cE "✘" stage2/e2e.txt
0
```

- 件数の説明: Vitest 4731 ＋ 12（inline の `★M56-06` の節）＋ 5（`useDraggableDialogOffset.test.ts`）＝ 4748。ファイル 321 ＋ 1 ＝ 322。E2E 615 ＋ 4（新規 spec）＝ 619。
- ★段 (ii) を走らせている間に `52657f8`（`useDraggableDialogOffset.test.ts` の import の並びだけ。中身は不変）を入れた。取り込みの後の段 (ii) の再実行（§10）でこれも含めて回す。

### 7.3 常設の検査（コマンドごと）

`docs/process/rules-machine-checks.md` に名のある `scripts/check-*.sh` 27 本からリリース系 5 本を除いた 22 本（1 本目に `check-artifact-integrity.sh`）。指示書 §7.3 の 4 本（`check-import-order` ・`check-browser-storage-keys` ・`check-ui-japanese-literals` ・`check-code-doc-refs`）はこの中にある。完了報告を書く前（`4be81d1`）の 1 回目:

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=1
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

- `check-import-order.sh` の赤＝新規の `useDraggableDialogOffset.test.ts` が `@testing-library/react` を `react` より先に import していた（99 ／ ベースライン 98）。`52657f8` で直し、`EXIT=0`（98 ／ 98）。
- 完了報告 ・索引行を書いた後の再実行は §10 の後に置く（完了報告を入力に取る 3 本を含む）。

## 8. 変更統計

```
$ git diff --stat 3decd02
 web/e2e/m56-05-inline-edit-compact.spec.ts         |   4 +-
 ...m56-06-inline-edit-dropdowns-and-dialog.spec.ts | 217 ++++++++++++++++++
 .../features/combo/components/BasicInfoSection.tsx | 130 +++++++++--
 .../combo/components/ComboEditor.inline.test.tsx   | 249 ++++++++++++++++++++-
 web/src/features/combo/components/ComboEditor.tsx  |  38 +++-
 .../combo/components/ComboEditorBasicFields.tsx    |   1 +
 .../combo/components/ComboEditorRecipePanel.tsx    |   6 +
 .../combo/components/ComboEditorSaveRow.tsx        |  19 +-
 .../combo/components/CustomStatesSection.tsx       |  84 ++++---
 .../combo/components/RecipeBoardDialog.tsx         | 108 +++++++++
 .../features/combo/components/RecipeBuilder.tsx    | 234 +++++++++++++------
 web/src/features/combo/components/StepRow.tsx      |  37 ++-
 .../VirtualController/VirtualController.tsx        |  12 +-
 .../combo/hooks/useDraggableDialogOffset.test.ts   |  96 ++++++++
 .../combo/hooks/useDraggableDialogOffset.ts        | 120 ++++++++++
 web/src/features/combo/utils.ts                    |  18 +-
 web/src/locales/en.json                            |   9 +-
 web/src/locales/ja.json                            |   9 +-
 web/src/locales/ko.json                            |   9 +-
 web/src/locales/zh-Hans.json                       |   9 +-
 web/src/locales/zh-Hant.json                       |   9 +-
 21 files changed, 1257 insertions(+), 161 deletions(-)
```

- 新規のつもりのファイル 4 本（`RecipeBoardDialog.tsx` ・`useDraggableDialogOffset.ts` ・同 `.test.ts` ・`m56-06-…spec.ts`）は `+` だけ（作る前に同名が無いことを `ls` で確かめた）。
- `RecipeBuilder.tsx` の deletions は、盤の JSX を `boardCore` ・`board` へまとめ直した字下げの移動。
- `internal/` ・`migrations/` ・`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/package.json` ・golden の期待値は差分に無い。

## 9. 縦の長さと撮影 ・開発者の手動確認（§7.1-4）

**計測**（一時の撮影 spec。`ryu` の技名 4 文字以上の 10 手のコンボ ・仮登録 ・その場の編集の区画〔`role=region`〕の高さ。spec は測った後に消した）:

| 幅 | 前（`3decd02`） | 後 | ステップの行（前 → 後） |
|---|---:|---:|---|
| 1280 | 1126px | **648px（−42%）** | 1 手 42px → 34px |
| 390 | 2967px | **1444px（−51%）** | 1 手 98〜138px → 58px |

**撮影**（`docs/progress/M56-06-shots/`。E2E の使い捨てスタック ・Chromium）:

- `before-inline-1280.png` ・`before-inline-390.png` ・`after-inline-1280.png` ・`after-inline-390.png`＝上の計測の一時 spec で撮った（spec は消した）。
- `after-dialog-moved-1280.png`（見出しで動かした後）・`after-dialog-390.png`（ほぼ全画面）＝新規 spec が **`M5606_SHOTS=1` を付けたときだけ**撮る（レビュー 高-1。ふだんの `make e2e` は撮らない）。今の 2 枚はレビューの取り込みの後の形（盤だけスクロールする形）で撮り直した。

**開発者の手動確認**＝**開発者の手番**（未実施）。次を確かめてほしい:

- (a) 幅 1280 でその場の編集が縦に短くなった（上の表の実測と並べる）
- (b) 区分をプルダウンで直せ、マス ・％で入れた値（専用画面で 85 マスなど）が、ほかの欄を直して保存しても消えない
- (c) ［＋ 技を足す］・［技変更］のダイアログが、選ぶと閉じる。PC で見出しをつかんで動かせる
- (d) 幅 390 で技名が縦に折れない（その場の編集 ・専用画面のレシピのタブ）
- (e) コントローラの説明（ボタンを押してください ・コントローラ設定 ・キー登録）が、その場の編集のダイアログに出ない

**【追記 2026-11-17】開発者の報告**（手動確認のページ＝private の Artifact `https://claude.ai/artifact/KansMjYUujJ4Z2Hsmjy5nZ` で確かめ、結果をチャットで受けた）。**(a)〜(e) すべて問題なし**（メモなし）:

| # | 結果 |
|---|---|
| (a) 幅 1280 でその場の編集が縦に短くなった | 問題なし |
| (b) 区分をプルダウンで直せ、マス ・％で入れた値が消えない | 問題なし |
| (c) ［＋ 技を足す］・［技変更］のダイアログが、選ぶと閉じる ・PC で動かせる | 問題なし |
| (d) 幅 390 で技名が縦に折れない | 問題なし |
| (e) コントローラの説明が、その場の編集のダイアログに出ない | 問題なし |

- 判断待ちの 3 点（設計伝達レポート §2-1 ・§2-2 ・レビュー 低-5）への回答は無かった＝未決のまま。
- **【追記 2026-11-17】開発者の回答＝「判断待ちはこれでいいです」**（チャット）。⇒ §2-1（ステップの行の直しがセットプレイの編集にも効く）・§2-2（ダイアログでは置き換えの帯と［やめる］を出さず、閉じると取り消す）・低-5（キャラ固有状態のボタンの数字の手掛かりを残す）は、どれも今の形のまま受け入れ。

## 10. レビュー ・取り込み

- レビュー報告 `docs/progress/m56-06-review.md`（fresh subagent。fork ではない）。**高 2 ／ 中 3 ／ 低 5 ＝ 全 10 件。採用 9 ／ 不採用 1（低-5＝質問への回答）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`63dba94`）:
  - 高-1: E2E の撮影を `M5606_SHOTS=1` のときだけにした（§9）。
  - 高-2 ・中-3 ・低-1 ・低-4: 失効 ・不正確な注記を直した。
  - 中-1: 索引行 ・設計伝達レポート（§11）。
  - 中-2: 破壊確認 (1b)（§6）。
  - 低-2: ドラッグ中の複製も詰めた行の高さ。
  - 低-3: 盤のダイアログは外枠をスクロールさせず、盤だけをスクロール（見出し ・［閉じる］・× が隠れない）。窓の大きさが変わったら中央へ戻す（単体テスト 1 本）。★見出しを `sticky` にする形は、盤の中のタブの列が上に描かれ、`z-index` を付けると × を覆うので採らなかった。
  - 低-5（不採用）: キャラ固有状態のボタンの数字の手掛かりは残した（ボタン群にフォーカスがあるときだけの系統で、決定 E の物理入力とは別。消すには共有部品に口が要る）。設計伝達レポート §4 に開発者の判断として置いた。
- **レビューが判断できなかったもの**: 設計卓のモック（Artifact）との見た目の一致 ・開発者の手動確認（§9）。**【追記 2026-11-17】手動確認は (a)〜(e) すべて問題なし（§9）。**

### 10.1 取り込みの後の段 (i) ・段 (ii)

段 (i)（撮影つき＝取り込みの後の形で 2 枚を撮り直した）:

```
$ M5606_SHOTS=1 make e2e-only P="m56-06-inline-edit-dropdowns-and-dialog m56-05-inline-edit-compact m56-02-inline-edit-in-combo-list m44-02-list-display m48-07-small-screen-fixes m43-11-step-list-replace-and-drag m37-02-controller-height"; echo "E2E EXIT=$?"
E2E EXIT=0
  51 passed (1.6m)
$ cd web && pnpm typecheck:e2e; echo "TYPE=$?"
TYPE=0
$ make test-web-related F="src/features/combo/components/RecipeBoardDialog.tsx src/features/combo/hooks/useDraggableDialogOffset.ts src/features/combo/components/StepRow.tsx src/features/combo/components/RecipeBuilder.tsx src/features/combo/components/ComboEditorBasicFields.tsx"; echo "REL EXIT=$?"
REL EXIT=0
 Test Files  29 passed (29)
      Tests  891 passed (891)
```

段 (ii)（`63dba94`。§7.2 を差し替える値）:

```
$ make test-go-debug > stage2b/go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE "^--- FAIL" stage2b/go.txt
0
$ make test-web > stage2b/web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  322 passed (322)
      Tests  4749 passed (4749)
$ make e2e > stage2b/e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
  619 passed (10.7m)
$ grep -cE "✘" stage2b/e2e.txt
0
（E2E の後のワークツリーは汚れていない＝ふだんの E2E が撮影を書き換えない。レビュー 高-1 の取り込みの確認）
```

- 件数: Vitest 4748 ＋ 1（窓の大きさが変わったら中央へ戻す）＝ 4749。E2E は 619 のまま。

### 10.2 完了報告 ・索引行を書いた後の常設の検査

本報告と `progress-log.md` の索引行を書いた後に、22 本を回し直した（完了報告を入力に取る `check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh` を含む）:

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

- `check-progress-log-index.sh`＝「検査した 258 件すべてが progress-log に現れる」。`check-doc-inventory.sh`＝「型に無いファイルなし」（撮影の置き場 `docs/progress/M56-06-shots/` を含む）。
- `check-md-emphasis.sh` のファイル引数モード（本報告 ・レビュー報告 ・設計伝達レポート）＝下の 3 行。

```
check-md-emphasis.sh docs/progress/M56-06-completion-report.md EXIT=0
check-md-emphasis.sh docs/progress/m56-06-review.md EXIT=0
check-md-emphasis.sh docs/handover/design-reports/20261116-m56-06-design-exceptions.md EXIT=0
```

## 11. 記録

- `docs/progress/progress-log.md` の末尾へ索引行を足した（本報告の確定と同じコミット）。
- 設計伝達レポート `docs/handover/design-reports/20261116-m56-06-design-exceptions.md`（`aae82db`）。§2 は 2 件、§4 に低-5 の判断待ち ・閉じてよい followup 2 件、§6 に `DES-005` §5.4 ・§5.7 の CHANGE のたたき台。
- コミット: 本体 `89a8712` ／ テスト ・E2E ・ドラッグの transition `4be81d1` ／ import 順 `52657f8` ／ 報告の草稿と撮影 `1c8ec03` ・`b4c3f16` ・`51d5084` ／ 取り込み `63dba94` ／ レビュー報告 ・設計伝達レポート `aae82db` ／ 本報告の確定と索引行（その次のコミット）。どれも `claude/funny-babbage-5kxpf8` のリモートへ反映する。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（製造は採番しない。`DES-005` §5.4 ・§5.7 の原稿は設計伝達レポート §6 に書く＝設計卓が起票＋同時反映する）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- `web/CLAUDE.md` §1 の台帳: **変更なし**（新しいキーは無い。ダイアログの位置は覚えない）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告の確定と同じコミット）。設計伝達レポートは**作成済み**（`aae82db`）。完了報告を入力に取る 3 本は、本報告と索引行を書いた後に回し直した（§10.2）。
