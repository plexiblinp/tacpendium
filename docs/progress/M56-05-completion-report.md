# M56-05 完了報告——コンボ一覧のその場の編集を、最小の項目の形に見直す

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M56-05-inline-edit-compact-redesign.md` v1.0.0 |
| ブランチ | `claude/admiring-euler-ut17qg`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `085f631`（`Merge pull request #481`） |
| コミット | 本体 `8a80536` ／ 欄のラベル ・口の色 ・E2E `cecaa0a` ／ テストの見本のコード `86acd30` ／ レビューの取り込み `773c4a6` ／ ほかは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-15 |

---

## 1. 要約

- **その場の編集（`exit=inline` ・`mode=edit`）は、決定 A の 9 項目だけを出す。** ダメージ ・有利フレーム ・コンボ開始時のドライブ残量 ・コンボ開始時の SA 残量 ・始動位置 ・ヒット種別 ・メモ ・キャラ固有状態（キャラが持つときだけ）・レシピ。**キャラの帯 ・タブ ・「1 前 ／ 2 次 ／ 3 レシピ」・仮登録のトグル ・本登録への昇格は出さない**（決定 B）。並びは開発者が選んだ **A2 の 2 段組**＝PC（`lg` 以上）は左に数値 4 欄（1 行）→ 始動位置 → ヒット種別 → キャラ固有状態 → メモ、右にレシピ。狭い幅は 1 列。
- **出さない欄は、保存（`PATCH` ・識別キーを変える `PUT`）で開いたときの値のまま送る**（`comboEditorPayload.ts` の `keepInlineHiddenFields`）。★フォームは NULL の消費ゲージを `"0"` で読み込むため、**フォームの値を送ると開いて保存しただけで 0 が書かれていた**。その場の編集ではこの副作用も起きない。
- **［全部の項目を編集］**（専用の編集画面へ）を保存の行の左に置いた。直しかけなら一覧の確かめ（§5.4）を通す。**出さない欄の誤り**には誤りの行に「（ここでは直せません）」を添え、下に「ここに出していない項目に誤りがあります。［全部の項目を編集］で直してください。」を出す（§9.4-2 の決定）。
- **口は案 b**（§9.4-4 の決定）＝表の先頭の列に、**セットプレイの展開の口**（文言「セットプレイ」つき）**とその下に「直す」を縦に積む**。開くと「閉じる」。鉛筆のアイコンだけの口（操作の列）は外した。★開発者の追加の要望でセットプレイの展開の口もアイコンだけから文言つきにした（件数は出さない＝開発者の決定）。**幅 1280 で表は枠に収まる**（`m44-02-list-display` (5) が緑。撮影の段で実測 0px）。
- **開いている行のステータスの欄は無効**にし、理由を `title` で出す（§9.4-3 の決定）。⇒ 自分自身と 409 になる経路と、フォームが古いステータスのタグを書き戻す経路の両方が消えた。
- **`ComboEditorLoader` は、裏の取り直しが失敗しても前のデータでフォームを描き続け**、短い知らせを出す（決定 D）。初めの取得の失敗は今のまま。専用画面も同じ動き。
- **専用画面（`exit=page`）の項目 ・並びは変えていない。** 常設の golden は期待値を 1 行も更新していない（§5）。スキーマ ・API ・マイグレ ・Go ・ブラウザストレージのキーは変えていない。

## 1.1 Plan の承認（開発者の回答の引用）

Plan の段の AskUserQuestion への開発者の回答（2026-11-15）:

- §9.4-1（並び）＝最初の問いに「**モックHTMLでまず見せてください**」。モック（`https://claude.ai/artifact/VK1Qr8j8hT9UbvQ4wKuLgc`）を見た後の回答＝「**A2 2 段組**」
- §9.4-2（出さない欄の誤り）＝「**文を添えて誘う (Recommended)**」
- §9.4-3（ステータスの欄）＝「**開いている間は無効 (Recommended)**」
- §9.4-4（口）＝「**b。なおセットプレイの展開ボタンがわかりにくくなるので、こちらもアイコンから直したい。**」
- 展開の口の文言の追加の問い＝「**セットプレイだけでいい。Nはいらない。幅の縮小候補は、マウスオーバーでも内容が見えるレシピ、略しても意味が通じるヒット種別。ヒット種別は一番長いもので「パニッシュカウンター(インパクト、ジャ..」まで見えれば判別できる。**」

計画（ExitPlanMode）はモックの前に承認された（モックを作り、(A)(B) を選んでもらってから実装する、と計画に書いてあった）。**幅の縮小候補（レシピ ・ヒット種別の列）は使わずに済んだ**——実物で幅の検査が緑だったため（§7.1）。

**モック**（リポジトリの外。採らなかった案のコードは作っていない＝モックは単体の HTML）: フォームの並び A1（1 枚）／ A2（2 段組）／ A3（2 タブ）× 口 今の形（鉛筆）／ a（行を押す）／ b（展開の口の下）／ c（［編集 ▾］のメニュー）、展開の口の文言 t1 ／ t2。幅 1280 と 390、閉じた状態と開いた状態。

**採った形の撮影**（実物。E2E の使い捨てスタック ・Chromium ・`deviceScaleFactor: 2`）: `https://claude.ai/artifact/XJ7Jia5Ue3xdj6wCfgpqHi`（幅 1280 ・390、閉じた ・開いた。`docs/` に画像は足していない＝指示書 §4.2）。

## 2. §3.3 着手前の確認の結果

| # | 結果 |
|---|---|
| 1 | M56-02 の形＝`exit=inline` でも描く欄は専用画面と同じ（5 タブ＝基本情報 ／ キャラ固有状態 ／ レシピ ／ 起き攻め ／ リンク・メディア、下に `EditorTabNav`、上にキャラの帯 `ComboEditorCharacterField`）。パネルは CSS で隠すだけ。口＝操作の列の `InlineEditToggle`（アイコンだけ） |
| 2 | 9 項目と欄の対応は下の表。迷ったものは無かった（有利フレーム＝コンボ側の唯一のフレーム有利 `knockdownAdvantage` ／ 始動位置＝入力方式のピル ＋ 区分 `position` とマス数 `startPositionMass` の 1 本の値） |
| 3 | 保存の本文はフォーム全体の state から組む（PATCH ・PUT とも）。出さない欄も読み込んだ値を送るが、**消費ゲージ 2 欄だけは NULL を `"0"` で読み込むため、開いて保存すると 0 が書かれる**（`comboEditorForm.ts` の既知の副作用）。⇒ 出さない欄を開いたときの値で上書きして送る形にした。撤退条件 §9.3-1 には当たらない（PUT も全項目を送る）。本登録の必須（`VAL-C15`）はダメージ ・有利フレームで、どちらも 9 項目の中 |
| 4 | 行の欄 → `useUpdateMyComboStatus` が `PATCH {version, tagIds}` で版 +1。フォームの送る版 `baseVersion` は開いたときのまま ⇒ 409。**あわせて、フォームの `tagIds` は開いたときのステータスのタグを含む** ⇒ 版を合わせても古いステータスへ書き戻す |
| 5 | `ComboEditorLoader` は `isError` を `data` より先に見ていた ⇒ 裏の取り直しが失敗するとフォームがアンマウントされ入力が消える。一覧 ・専用画面の両方が使う |
| 6 | 操作の列は折り返さない（文言の口は M56-02 の実測で 63px はみ出した）。幅の検査＝`m44-02-list-display` (5)（1280 ・1920）。`m48-07-small-screen-fixes` は一覧の幅を見ない（段 (i) で回した） |
| 7 | 段 (ii) の基準値は編集の前に取った（§7.0） |

**9 項目と欄の対応**:

| 決定 A の項目 | フォームの欄（state） | 保存の本文 | 識別キー |
|---|---|---|---|
| ダメージ | `damage` | `damage` | — |
| 有利フレーム | `knockdownAdvantage` | `knockdownAdvantage` | — |
| 開始時のドライブ残量 | `driveAvailableAtStart` | 同名 | — |
| 開始時の SA 残量 | `saAvailableAtStart` | 同名 | — |
| 始動位置 | 入力方式 ＋ `position` / `startPositionMass` | `position`（POST ・PUT）・`startPositionMass` | `position` |
| ヒット種別 | `hitType` | `hitType`（POST ・PUT） | ○ |
| メモ | `memo` | `memo` | — |
| キャラ固有状態 | `customStates` | `situation` | — |
| レシピ | `steps`（始動技は導出） | `steps` ・`starterMoveId` | ○ |

**出さない欄**（保存では開いたときの値を送る＝`INLINE_HIDDEN_PAYLOAD_KEYS`）: `isDraft` ・`opponentStance` ・`opponentSize` ・`starterMeaty` ・`carryDistanceMass` ・`driveDamage` ・`saGaugeConsumed` ・`driveGaugeConsumed` ・`link` ・`videoPath` ・`imagePath` ・`okiOptions` ・`okiVerified` ・`tagIds`（マイコンボのステータスのタグを含む）。`characterId` は編集では変えられないため表に入れていない。

## 3. 実装（as-built）

| 面 | ファイル | 中身 |
|---|---|---|
| フォーム | `ComboEditor.tsx` | `isCompact = isInline && mode === "edit"` のとき、キャラの帯 ・タブ ・`EditorTabNav` を描かず、A2 の 2 段組（左＝`ComboEditorBasicFields variant="inline"`、右＝`ComboEditorRecipePanel standalone`）。範囲の注記。開いたときの行を `inlineHiddenSource` として保存の流れへ渡す |
| 欄 | `BasicInfoSection.tsx` ・`MemoAndLinksSections.tsx` ・`ComboEditorBasicFields.tsx` ・`BasicFieldsField.tsx` ・`basicFieldsValue.ts` | `variant="inline"`＝節の枠なしで、結果と開始残量の 4 欄（1 行・ラベル上）・始動位置 ・ヒット種別 ・メモだけ。ヒット種別の欄を `BasicHitTypeField` へ切り出した（専用画面の DOM は同じ）。`Field` に `stacked`（ラベルを上へ）。描く節は `INLINE_BASIC_FIELDS_SECTIONS`＝basic ・customStates ・memo |
| 保存 | `comboEditorPayload.ts` | `keepInlineHiddenFields`（POST ・PUT ・PATCH の本文の出さない欄を開いたときの値へ戻す。本文に無いキーは足さない）。`ComboEditorPayloadSource.inlineHiddenSource` |
| 保存の行 | `ComboEditorSaveRow.tsx` ・`comboEditorExit.ts` | `inline` を渡すと昇格 ・仮登録のトグルを出さず、左に［全部の項目を編集］。出口に `onOpenFullEditor` |
| 誤り | `ValidationDisplay.tsx` ・`inlineEditFields.ts` | `issueNote`（誤り 1 件ごとの注記）。直せる欄の表 `isInlineEditableIssueField` |
| 一覧 | `ComboTableRow.tsx` ・`ComboCard.tsx` ・`ComboListPage.tsx` | `RowLeadControls`（展開の口 `SetupTreeToggle` ＋ その場で直す口 `InlineEditToggle`）を先頭の列 ・カードの先頭へ。`MyComboStatusCell` の `lockedByInlineEdit`（無効 ＋ 包みに `title`）。［全部の項目を編集］＝`requestListChange(() => navigate('/combos/:id/edit'))` |
| 取り直し | `ComboEditorLoader.tsx` | `isError && data` のときは前のデータで描き、知らせ（`role="status"`）を上に出す。**知らせの場所は出さないときも `null` で取っておく**（下の判断 4） |
| ロケール | 5 言語 | `comboList.inlineEdit.{openShort, closeShort, statusLocked}` ・`comboList.setupTree.toggle` ・`comboEditor.refetchError` ・`comboEditor.inline.{scopeNote, openFullEditor, notEditableHere, hiddenFieldErrorNote}` |

### 3.1 設計判断（複数案と選定理由）

1. **出さない欄の保ち方**＝(a) 保存の本文を組んだ後、出さない欄を開いたときの行（DTO）の値で上書き【採用】／ (b) フォームの読み込みを直す（消費ゲージの `"0"`）。(b) は専用画面の動きも変わる（射程外。M38-01 から開発者の判断待ちの副作用）。(a) は inline だけに効き、zod の検査も上書きした本文で走る（送るものと検査するものが同じ）。
2. **開いたときの行の持ち方**＝`useState(() => initial)` で固定【採用】／ live の `initial`。live は裏の取り直しで他の書き手の値が混ざる。送る版（`baseVersion`）を開いたときに固定しているのと同じ考え。保存の後（［留まる］で開いたまま）も、送った値＝保存された値なので食い違わない。
3. **最小の形を掛ける範囲**＝`exit=inline` かつ `mode=edit` だけ【採用】／ `exit=inline` 全部。inline の新規 ・コピー（今は本番の呼び手が無い。テストが 2 つ並べて描く）でキャラの帯を消すとキャラを選べなくなる。`M56-03`（一覧からの簡易登録）が決める。
4. **取り直しの失敗の知らせの置き場**＝フラグメントの 1 つ目に常に置く（出さないときは `null`）【採用】。★知らせを出すときだけ前に足す形では、children の位置がずれて **React がフォームを作り直し、入力が消える**（本サブのテストが実際に赤で見つけた）。
5. **ステータスの欄の `title` の置き場**＝欄を包む `span`【採用】／ 欄そのもの。無効のボタンはマウスの出来事を受けず、ブラウザによっては `title` が出ない。
6. **展開の口の名前**＝見えている文言「セットプレイ」＋ `aria-expanded`【採用】／ 旧の英語の `aria-label`（"expand" ／ "collapse"。i18n を通っていなかった）。テスト 3 本の選び方を直した（`ComboTable.test.tsx` ・`ComboListPage.inline-edit.test.tsx` ・`ComboListPage.pagination.test.tsx`）。★マイコンボ ・影響コンボの表も同じ部品なので、展開の口は同じく文言つきになる（その場で直す口は出ない）。
7. **推測**: 部品 ・フック ・テストの名前（`RowLeadControls` ・`SetupTreeToggle` ・`keepInlineHiddenFields` ・`isInlineEditableIssueField` 等）と文言の言い回し（「直す」「閉じる」・範囲の注記 ・誤りの文 ・取り直しの知らせ ・ステータスの欄の `title`）。ko ・zh の「セットプレイ」は各言語の既存の語（`comboEditor.fieldLabel.setups`）に合わせた。

## 4. テスト

| 対象 | ファイル | 足した ・直したもの |
|---|---|---|
| フォーム | `ComboEditor.inline.test.tsx` | ★M56-05 の 7 本＝出す 9 項目 ・出さない欄 ・キャラの帯なし ／ キャラ固有状態はキャラが持つときだけ ／ **出さない欄の値が PATCH で変わらない（NULL の消費ゲージ ・タグ ・起き攻め ・リンク ・仮登録）** ／ **識別キーを変える PUT でも変わらない** ／ ［全部の項目を編集］ ／ 出さない欄の誤りの注記 ／ 専用画面は全項目のまま。M56-02 の「本登録への昇格」のテストを「inline に昇格 ・仮登録のトグルが無い」へ置き換えた（昇格は inline に口が無い。仮登録の値が PATCH で変わらないことは上の PATCH のテストが見る） |
| 一覧 | `ComboListPage.inline-edit.test.tsx` | ★M56-05 の 5 本＝口は先頭の列（展開の口の下）に文言つき ・［編集］の列に無い ／ キーボード（Enter）で開け閉め ／ **開いている行のステータスの欄が無効 ＋ title**（ほかの行 ・閉じた後は使える）／ ［全部の項目を編集］（未編集 ／ 直しかけ → 確かめ → 破棄して移る。番人を残さない） |
| 取り直し | `ComboEditorLoader.test.tsx` | ★M56-05 の 2 本＝**取得中を挟む場面**（`E-953`）→ 失敗 → 知らせ ・同じフォーム（アンマウントされない）・入力が残る ・前のデータ → 次の取り直しの成功で知らせが消える ／ 初めの取得の失敗は今のまま |
| 展開の口 | `ComboTable.test.tsx` ・`ComboListPage.pagination.test.tsx` | 選び方を "expand" ／ "collapse" から文言 ・`aria-expanded` へ |
| E2E | `web/e2e/m56-05-inline-edit-compact.spec.ts`（新規 2 本） | キーボードで開いて 9 項目だけ ・数値 4 欄とメモを直して保存 → API で出さない欄（タグ ・リンク ・消費ゲージの NULL ・運び量 ・起き攻めを調べたか ・仮登録）が変わらない ・ステータスの欄が無効 ／ キーボードで閉じるとステータスの欄が使える |

## 5. 常設の golden の差（`SUPP-001` の常設の golden の節）

- `ComboEditor.golden.test.tsx` ・`ComboEditorBasicFields.golden.test.tsx` とも**期待値を更新していない**（`git diff --stat 085f631 -- web/src/features/combo/components/testdata/` は空）。段 (ii) の Vitest 全数で緑（§7.1）。⇒ **専用画面（`exit=page`）の差 0**。取り直しの失敗の場面は golden に入っていないため、決定 D の差も無い。

## 6. 破壊確認（§4.5）

各回とも 1 行だけ書き換えて該当のテストを回し、戻した後に `git status --short` を見た（出力が空＝戻った）。

**(1) 出さない欄の値を保つ処理を外す**（`keepInlineHiddenFields` の先頭を `if (!source || true) return payload;`）:

```
$ git diff --stat
 web/src/features/combo/comboEditorPayload.ts | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
$ pnpm exec vitest run src/features/combo/components/ComboEditor.inline.test.tsx -t "M56-05"; echo "EXIT=$?"
EXIT=1
     × 出さない欄の値は、PATCH で開いたときの値のまま送る(NULL の消費ゲージを 0 にしない) 342ms
     × 出さない欄の値は、識別キーを変える PUT でも開いたときの値のまま送る 380ms
      Tests  2 failed | 6 passed | 18 skipped (26)
$ git status --short
（空）
```

**(2) 行のステータスの欄の無効化を外す**（`ComboTableRow.tsx` の `lockedByInlineEdit={!!inlineEdit?.open}` を `false`）:

```
$ git diff --stat
 web/src/features/combo/components/ComboTableRow.tsx | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
$ pnpm exec vitest run src/pages/ComboListPage.inline-edit.test.tsx -t "M56-05"; echo "EXIT=$?"
EXIT=1
     × 開いている行のステータスの欄は無効で、理由を title で出す(ほかの行 ・閉じた後は使える) 285ms
      Tests  1 failed | 4 passed | 28 skipped (33)
$ git status --short
（空）
```

**(3) 取り直しの失敗で前のデータを保つ処理を外す**（`ComboEditorLoader.tsx` の `const refetchFailed = ...` を `false`）:

```
$ git diff --stat
 web/src/features/combo/components/ComboEditorLoader.tsx | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
$ pnpm exec vitest run src/features/combo/components/ComboEditorLoader.test.tsx; echo "EXIT=$?"
EXIT=1
     × ★M56-05 取り直しの失敗: 取得中を挟んでもフォームは残り、失敗したら知らせを出して入力を消さない 1021ms
      Tests  1 failed | 5 passed (6)
$ git status --short
（空）
```

**(4) 開いたときの行で固定する処理を外す**（取り込みで足したテスト＝レビュー 低-1。`ComboEditor.tsx` の `inlineHiddenSource,` を `inlineHiddenSource: inlineHiddenSource ? initial : undefined` ＝ live の値）:

```
$ pnpm exec vitest run src/features/combo/components/ComboEditor.inline.test.tsx -t "固定"; echo "EXIT=$?"
EXIT=1
     × 裏の取り直しで initial が新しくなっても、出さない欄は開いたときの値で送る(開いたときの行で固定) 543ms
      Tests  1 failed | 26 skipped (27)
$ git diff --stat -- web/src/features/combo/components/ComboEditor.tsx
（空）
```

## 7. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec を足す）

### 7.0 基準値（編集の前・`085f631`）

```
$ make test-go-debug > baseline/go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE "^--- FAIL" baseline/go.txt
0
$ make test-web > baseline/web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  321 passed (321)
      Tests  4715 passed (4715)
$ make e2e > baseline/e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
  612 passed (11.9m)
```

### 7.1 サブ完了の時点（`cecaa0a`）

段 (i) の E2E（触った画面の spec）:

```
$ make e2e-only P="m56-05-inline-edit-compact m56-02-inline-edit-in-combo-list m44-02-list-display m48-07-small-screen-fixes"
  12 passed（1 回目。m56-05 の 1 本は fixture の NULL の判定の誤りで赤 → 直して）
$ make e2e-only P="m56-05-inline-edit-compact"; echo "E2E EXIT=$?"
E2E EXIT=0
  2 passed (31.5s)
$ cd web && pnpm typecheck:e2e; echo "EXIT=$?"
EXIT=0
```

★幅 1280 の実測（撮影の一時 spec。撮影の後に消した）: 開いた状態で表の枠のはみ出し `0`。**ただしこのときの画面の行は、レビュー 中-1 が指摘した「最も広い形」ではなかった**。最も広い形の測定と直しは §10（取り込み）。

段 (ii) の全数:

```
$ make test-go-debug > stage2/go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE "^--- FAIL" stage2/go.txt
0
$ make test-web > stage2/web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  321 passed (321)
      Tests  4729 passed (4729)
$ make e2e > stage2/e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
  614 passed (12.0m)
$ grep -cE "✘" stage2/e2e.txt
0
```

- 件数の説明: Vitest 4715 ＋ 14（フォーム 7 ・一覧 5 ・取り直し 2。置き換えた昇格の 1 本は数に入っていない）＝ 4729。ファイル数は既存のファイルへ足したので 321 のまま。E2E 612 ＋ 新規 2 ＝ 614。
- ★段 (ii) の Vitest の後に `86acd30`（テストの見本のコードを `VAL-X01` ・`VAL-X02` → 台帳にある `VAL-X99`。`check-code-doc-refs.sh` の赤の直し）を入れた。取り込みの後の段 (ii) の再実行（§7.3）でこれも含めて回す。

### 7.2 常設の検査（コマンドごと）

`docs/process/rules-machine-checks.md` に名のある `scripts/check-*.sh` からリリース系 5 本を除いた 22 本（1 本目に `check-artifact-integrity.sh`）。指示書 §7.3 の 3 本（`check-import-order` ・`check-browser-storage-keys` ・`check-code-doc-refs`）はこの中に入っている。

**報告を書く前（`cecaa0a` の時点）**:

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=1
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

- `check-code-doc-refs.sh` の赤＝本サブのテストの見本の `VAL-X01` ・`VAL-X02`（指す先が無い）。台帳の `VAL-X99`（未知のコードの表示のテスト）へ直した（`86acd30`）後は `EXIT=0`。
- `check-import-order.sh` は途中で一度ベースラインを超えた（`ComboTableRow.tsx` の `import type { ReactNode } from "react"` を lucide の後に置いた）。React を先頭へ直して `違反なし`。

### 7.3 取り込み ・報告 ・索引行の後の再実行

**取り込み（`773c4a6`）の後の段 (ii)**:

段 (i) の E2E（取り込みで足した幅の検査を含む）:

```
$ make e2e-only P="m56-05-inline-edit-compact m56-02-inline-edit-in-combo-list m44-02-list-display m48-07-small-screen-fixes m31-03-column-order-and-row-link"; echo "E2E EXIT=$?"
E2E EXIT=0
  19 passed (54.5s)
$ cd web && pnpm typecheck:e2e; echo "typecheck:e2e EXIT=$?"
typecheck:e2e EXIT=0
```

全数:

```
$ make test-go-debug > stage2b/go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE "^--- FAIL" stage2b/go.txt
0
$ make test-web > stage2b/web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=2
 Test Files  1 failed | 320 passed (321)
      Tests  1 failed | 4730 passed (4731)
     × punish-dash-lead-drive-impact 806ms
$ make test-web > stage2b/web2.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  321 passed (321)
      Tests  4731 passed (4731)
$ make e2e > stage2b/e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
  615 passed (12.1m)
$ grep -cE "✘" stage2b/e2e.txt
0
```

- **Vitest の 1 回目の赤**: `ComboEditor.golden.test.tsx > punish-dash-lead-drive-impact` の 1 本（専用画面の新規 ・確定反撃サーチから来た場面）。差は「保存を押す」の場面の後ろに、リアルタイムの重複検知の `POST /api/combos/check-duplicate`（350ms 待ってから送る）が 1 件多く記録されたことだけ。**既知の揺れ**＝`M54-03` ・`M55-01` ・`M56-02` ・`M57-01` ・`M57-02` の完了報告に同じ記録があり、`web/src/features/combo/` に触れないサブでも出ている。同ファイルを単独で 2 回回して 76 本とも緑、全数の再実行（上の 2 回目）も緑。期待値は更新していない。followup の原稿を設計伝達レポート §4-2 に置いた（`combo-editor-golden-realtime-duplicate-flake`）。
- 件数の説明: Vitest 4729 ＋ 取り込みで足した 2 本（開いたときの行で固定 ・カードのステータスの欄）＝ 4731。E2E 614 ＋ 幅の検査 1 本 ＝ 615。

**常設の検査（取り込みの後 ・報告と索引行を書く前）**:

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
check-progress-log-index.sh EXIT=1
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

- `check-progress-log-index.sh` の赤は「`m56-05` が `progress-log.md` に現れない」であり、索引行は Phase D で足す。**完了報告を入力に取る 3 本は、報告 ・索引行を書き終えた後にもう一度回す**（下）。

**報告 ・索引行を書いた後の再実行**:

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

- この手番で `docs/` へ新しく作った 3 本（本報告 ・`docs/progress/m56-05-review.md` ・`docs/handover/design-reports/20261115-m56-05-design-exceptions.md`）をファイル引数の形で `check-md-emphasis.sh` へ渡した（`D-761`）: `EXIT=0`（検出 0 行）。

## 8. 変更統計

`git diff --stat 085f631`（`86acd30` の時点・報告書の前）: **27 files changed, 1275 insertions(+), 157 deletions(-)**。

- **新規ファイル 2 本は `+` だけ**（`git diff --numstat 085f631 --diff-filter=A`）:

```
185	0	web/e2e/m56-05-inline-edit-compact.spec.ts
44	0	web/src/features/combo/inlineEditFields.ts
```

- deletions のあるファイルは既存のファイルの書き換えだけ（`ComboEditor.tsx` はタブの塊を inline の分岐の中へ字下げし直した ・`BasicInfoSection.tsx` はヒット種別の欄の切り出し ・`ComboTableRow.tsx` は口の部品の差し替え ・ロケール 5 本は末尾のキーの後ろの `,`）。
- `git diff --stat 085f631 -- internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` は**空**。ブラウザストレージのキーは足していない（`check-browser-storage-keys.sh` が緑）。
- **取り込み ・報告の後**（本報告の確定の直前・`progress-log.md` の追記の前）: `git diff --stat 085f631` ＝ **32 files changed, 1980 insertions(+), 165 deletions(-)**。新規 5 本（ソース 1 ・E2E 1 ・文書 3）はどれも deletions 0（`git diff --numstat 085f631 --diff-filter=A`）:

```
170	0	docs/handover/design-reports/20261115-m56-05-design-exceptions.md
282	0	docs/progress/M56-05-completion-report.md
95	0	docs/progress/m56-05-review.md
271	0	web/e2e/m56-05-inline-edit-compact.spec.ts
44	0	web/src/features/combo/inlineEditFields.ts
```

## 9. 開発者の手動確認（§7.1-4）

**開発者の手番**（未実施）。次を確かめてもらう:

- (a) 一覧で行の「直す」を押すと、その場の編集が 9 項目だけ（PC は左右 2 段組）で、縦が M56-02 より短い
- (b) 口（先頭の列の「直す」・その上の「セットプレイ」）が［編集］（専用の編集画面へ）と見分けられる
- (c) その場で直して保存した後、専用の編集画面で開いて、出さない欄（タグ ・ステータス ・相手の状態 ・ゲージ消費 ・起き攻め ・リンク ・仮登録）が変わっていない
- (d) 行を開いている間はその行のステータスの欄が押せず（ホバーで理由）、409 が起きない
- (e) 行を開いて直しかけのまま別の窓へ行き、戻っても（取り直し）入力が消えない。★取り直しを失敗させるには、戻る前にサーバを止めるとよい（「最新の状態を取れませんでした…」が出て、入力は残る）

**【追記 2026-11-15】開発者の報告**（チャットで受けた内容）。**(a)〜(e) すべて問題なし**:

| # | 結果 |
|---|---|
| (a) | 問題なし |
| (b) | 問題なし |
| (c) | 問題なし |
| (d) | 問題なし |
| (e) | 問題なし。サーバを止めて窓を行き来すると、開いた行のフォームの上（ダメージ等の上）に「最新の状態を取れませんでした。入力はそのまま残しています。保存のときに、ほかで変わっていないかを確かめます。」が出た。**書き換えていた入力は残り、サーバを起動し直した後に保存できた** |

- あわせて見えた表示（サーバを止めたため。本サブの範囲外）: 一覧の上のゲーム更新の告知「ゲーム更新の告知を取得できませんでした。時間をおいて画面を更新してください。［再試行］」／ フィルタの下 ・表のヘッダの上に、コンボ一覧の取り直しの失敗「エラーが発生しました: HTTP 500:」（表は前のページのまま＝M56-04 の作り）。後者は本文が空で分かりにくい（サーバを止めたとき、開発用のプロキシが本文なしの 500 を返すためと推測）⇒ 設計伝達レポート §4-2 に followup の原稿を置いた。

## 10. レビュー ・取り込み

- レビュー報告 `docs/progress/m56-05-review.md`（fresh subagent。fork ではない）。**高 3 ／ 中 4 ／ 低 4 ＝ 全 11 件。採用 11 ／ 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`773c4a6`）:
  - 高-1 ・高-2: 失効した注記（`ComboTable.tsx` のフォームの行 ・出口の表の昇格 ・保存の後の処理 ・保存の行の要約）を直した。
  - 高-3: 開発者の手動確認＝§9（開発者の手番として依頼）。
  - 中-1: **幅の検査が「最も広い形」を測っていなかった**（`m44-02` (5) はセットプレイを持つ行を作らない）。セットプレイを持つ行 ・タグ ・備考列 ON で一覧（閉じた ・開いた）とマイコンボを幅 1280 で測る E2E を足したら、一覧（閉じた）が **39px**（短いタグ名）〜 **117px**（長いタグ名）はみ出した。先頭の列のセル ・口を詰め、ステータスの列のセルの横の余白も詰めて、**表 1246px ／ 枠 1246px**（余裕 0）で緑。詰めた後の列の幅＝先頭 93 ／ ルート 110 ／ ダメージ 76 ／ ヒット種別 84 ／ 始動位置 81 ／ 相手の状態 93 ／ タグ 94 ／ 登録状態 81 ／ 備考 208 ／ ステータス 136 ／ 操作 189。開発者が挙げた縮小の候補（レシピ ・ヒット種別）は、この測定では幅を決めていなかったので使っていない。余裕 0 は設計伝達レポート §4-2 の原稿へ。
  - 中-2: 5 言語とも見えている文言が読み上げ名に含まれるようにした（en の `openAria` を「Edit here (combo {{id}})」へ）。
  - 中-3 ・中-4: §7.3 ・§11。
  - 低-1〜4: テスト 2 本 ・展開の口の行ごとの名前 ・`issueNote` を 1 回だけ呼ぶ。
- **レビューが判断できなかったもの**: 開発者の手動確認（§9）・実機の幅（レビューは測っていない。上の E2E で測った）。**【追記 2026-11-15】手動確認は (a)〜(e) すべて問題なし（§9）。**

## 11. 記録

- `docs/progress/progress-log.md` の末尾へ索引行を足した（本報告の確定と同じコミット）。
- 設計伝達レポート `docs/handover/design-reports/20261115-m56-05-design-exceptions.md`（`7490730`）。§2 は 1 件（最小の形を inline の編集だけに掛けた）。§4-2 に followup の原稿 3 件、§4-3 に閉じてよい followup 4 件、§6 に `DES-005` §5.4 ・§5.7 の CHANGE のたたき台。
- モック `https://claude.ai/artifact/VK1Qr8j8hT9UbvQ4wKuLgc` ／ 採った形の撮影 `https://claude.ai/artifact/XJ7Jia5Ue3xdj6wCfgpqHi`（どちらもリポジトリの外。private）。
- コミット: 本体 `8a80536` ／ 欄のラベル ・口の色 ・E2E `cecaa0a` ／ 見本のコード `86acd30` ／ 報告の草稿 `c414961` ／ 取り込み `773c4a6` ／ レビュー報告 ・設計伝達レポート `7490730` ／ 本報告の確定と索引行（その次のコミット）。どれも `claude/admiring-euler-ut17qg` へ反映する。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（製造は採番しない。`DES-005` §5.4 ・§5.7 の原稿は設計伝達レポート §6 に書く＝設計卓が起票＋同時反映する）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告の確定と同じコミット）。設計伝達レポートは**作成済み**（`7490730`）。完了報告を入力に取る 3 本は、本報告と索引行を書いた後に回し直した（§7.3 の末尾）。
