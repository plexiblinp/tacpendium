# M56-02 完了報告——コンボ一覧の行を開いて、その場で直す

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M56-02-inline-edit-in-combo-list.md` v1.0.0 |
| ブランチ | `claude/dazzling-heisenberg-dwk4z7`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `6cab1ef`（`Merge pull request #479`） |
| コミット | 本体 `f508a95` ／ Vitest `35c50eb` ／ E2E `85ed540` ／ 追加テスト `4e8a161` ／ 幅のはみ出しの直し `4203f07` ／ レビューの取り込み `732f355` ／ ほかは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-14 |

---

## 1. 要約

- **コンボ一覧の行に「その場で直す」の口を足した。** 押すとその行の下（スマホ幅はカードの下）に `ComboEditorLoader` ＋ `ComboEditor`（`exit=inline`）が全項目を縦に出す。**共有の表 `ComboTable` の切り替え `inlineEdit` は既定が切**で、コンボ一覧だけが渡す（決定 A）。マイコンボ ・影響コンボには口もフォームも出ない。
- **開いているフォームは 1 つ**（決定 B）。直しかけ（dirty）のまま、別の行を開く ・行を閉じる（口 ・フォームのキャンセル ・競合 404 の［一覧へ］）・絞り込み ・並べ替え ・キャラ ・クリア ・ページ ・1 ページの件数 ・削除を始める ・選択モードの［比較］・セットプレイのツリーの項目を押すと、「とどまる ／ 破棄して移る」を確かめる。未編集なら確かめずに移る。セットプレイのツリーの展開は今のまま複数開ける。
- **保存の後は一覧に留まり、行を閉じる**（決定 C）。一覧を取り直し、保存した行（識別キーを変えて id が変わったら新しい行）の口へフォーカスと札「保存しました」。並びが変わって今のページから外れたら、ページは移らず一覧の上に札（§9.4-2）。
- **警告の確認の［留まる］も、inline なら保存が済んだことを呼び手へ伝える**（`onSaved(saved, { keepOpen: true })`）。一覧は行を開いたまま、保存の後の行（新しい id なら新しい行）でフォームを開き直す。⇒ 続けて保存しても 2 件目 ・409 にならない。inline の文言は「フォームを閉じる ／ フォームに留まる」。
- **最後のページの最後の 1 件を消したら、1 つ前のページへ移る**（決定 D）。範囲の外の `page` を URL で開いたときの扱い（1 ページ目）は変えていない。**ページを移る間は前のページを出したまま取る**（`placeholderData: keepPreviousData`。コンボ一覧の表の呼び出しだけ）。
- **`exit=page`（専用の編集画面）の振る舞いは変えていない。** 常設の golden は期待値を 1 行も更新していない。スキーマ ・API ・マイグレ ・Go は変えていない。

## 1.1 Plan の承認（開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-14）:

- 指示書 §9.4-1〜4＝「**4 点とも推しどおり（推奨）**」
  - (1) 一覧の確かめは一覧の状態（絞り込み ・ページの値）だけで判定し、離脱ガードの番人の履歴には触れない
  - (2) 保存した行が今のページから外れたら、ページは移らず、一覧の上に札「保存しました（並びが変わったため、このページにはありません）」
  - (3) ページを移るときのちらつき対策として、前のページを出したまま取る（placeholderData）を、コンボ一覧の呼び出しにだけ入れる
  - (4) 「その場で直す」の口は、行の末尾の操作の列で、今の［編集］（専用の編集画面へ）の隣に 1 つ
- （製造からの追加の問い）警告の確認の［留まる］の inline の形＝「**行を開いたまま張り替える（推奨）**」
- （製造からの追加の問い）スマホ幅（カードの並び）＝「**カードでも直せる（推奨）**」

その後、計画（ExitPlanMode）が承認された。段 (ii) の全数の途中でコンテナが再起動し、計画モードに戻ったが、再開の手順を計画に書き足して再び承認された（実装の内容は変えていない）。

## 2. §3.3 着手前の確認の結果

| # | 確かめたこと | 結果 |
|---|---|---|
| 1 | `M56-01` ・`M56-04` ・`M57-01` の形 | `exit=inline` は `onSaved(saved: {comboId, combo, replacedFromId, via})` ・`onCancel()`。`ComboEditorLoader(comboId, renderStatus?, children(initial))` の本番の使い手は `ComboEditorPage` だけ。送る版 `baseVersion` は `useComboEditorSaveState` で最初に開いたときの版に固定、`handleSaveSuccess` ・`leaveAfterPartialFailure` で応答の版へ進む（規則 10）。利用者の切り替え（規則 11）は inline でも画面ごと読み込み直す（変えていない） |
| 2 | 共有の表の使い手 ・行の展開 | `ComboTable`（PC＝`ComboTableRow` ／ 639px 以下＝`ComboCard`）の使い手は `/combos`（`ComboListPage`）・`/mycombo`（`MyComboPage`）・`/game-update/combos`（`GameUpdateCombosPage`）の 3 画面。ツリーの展開は `ComboTable` の中の sessionStorage `combo-list-expanded-ids-v1`（台帳 #7。複数可 ・セットプレイを持つ行だけ） |
| 3 | 離脱ガード | `NavigationGuardProvider` が登録（`blockedIds`）を OR し、張られたら番人の履歴を `pushState`、`popstate` で積み直して確かめ、外れたら番人の上に居るときだけ `history.go(-1)`。画面を離れる 4 経路（リンク ・戻る ・再読込 ・`requestLeave*`）だけを止め、同じ画面の中の state の変化は止めない。編集フォームは親へ dirty を伝える口を持たなかった（`isUnsaved` は利用者の切り替えだけが使う）。inline のキャンセルは確かめなしに `onCancel()` |
| 4 | 一覧を変える操作の全数 | 絞り込み ・並べ替え ・キャラ＝`useComboListFilters.updateFilters`（URL へ書く ・page を落とす）／ クリア＝`clearFilters` ／ ページ＝`setPage` ／ 件数＝`setPageSize` ／ 削除（＝ゴミ箱へ。論理削除。別の操作は無い）＝`pendingDeleteId` → `DeleteComboConfirm` → `useDeleteCombo` ／ 行の開閉＝本サブで足した state |
| 5 | API | PATCH は同じ id ・新しい版、PUT（識別キーを変えた保存）は新しい id（`replacedFromId` で元の id）。どちらも `combos.all` を無効化する。**⇒ 取り直し ・新しい id の行へのフォーカスは今の API で作れる。撤退条件 1 に当たらない** |
| 6 | 段 (ii) の基準値 | 編集の前に取り終えた（§7.0） |

- **撤退条件 2 にも当たらない。** 番人の `history.go(-1)` は同じ URL へ戻るだけである。一覧は `popstate` ・`location.key` を見ず、一覧の状態の「値」（`JSON.stringify(apiFilter)`＝絞り込み ・ページ ・件数）の変化だけでフォームを閉じる。⇒ 区別のために離脱ガードの作りを変える必要は無かった。
- **ただし「破棄して移る」だけは順序が要った**（§3.1 の判断 3）。

## 3. 実装（as-built）

| ファイル | 変更 |
|---|---|
| `web/src/features/combo/components/ComboTable.tsx` | `inlineEdit?: ComboTableInlineEdit`（`editingId` ・`onToggle` ・`renderEditor` ・`savedId` ・`onDismissSaved`）と `busy?`。渡したときだけ行 ・カードへ口を渡し、開いた行の直下に全幅の 1 セル（カードは次の `<li>`）で `<section aria-label="コンボ N の編集" data-testid="combo-inline-editor">` を描く。ツリーを開いていればその下 |
| `web/src/features/combo/components/ComboTableRow.tsx` | `RowInlineEdit` ・`InlineEditToggle`（［編集］の隣。**アイコンだけ**＝`PencilLine` ／ 開いているとき `ChevronUp`。名前は `aria-label`「コンボ N をその場で直す ／ …の編集を閉じる」、ホバーの説明は `title`「その場で直す ／ 閉じる」・`aria-expanded` ・`data-inline-edit-toggle`）・`InlineSavedBadge`（札「保存しました」。操作の並びの次の行に出す。× で消せる） |
| `web/src/features/combo/components/ComboCard.tsx` | 口を `ComboRowActions` へ渡す |
| `web/src/features/combo/hooks/useInlineComboEdit.ts`（新規） | 開いている行 ・dirty ・確かめ（`request`）・破棄して移る ・保存の後の札（`pending` → `onPage` ／ `offPage`。**起点は届いた時点の時刻で、そこで一覧を取り直す**＝レビュー 高-2。取り直しが失敗したら札を出さない＝低-3）・一覧の状態の値が変わったら閉じる |
| `web/src/features/combo/components/InlineEditDiscardDialog.tsx`（新規） | 共有の `AlertDialogContent`。［とどまる］／［破棄して移る］ |
| `web/src/pages/ComboListPage.tsx` | 上の組み立て。一覧を変える操作をすべて `request` へ通す（**［比較］・ツリーの項目も**＝レビュー 高-1。どちらもボタンの `navigate` で離脱ガードを通らない）。保存した行の口へフォーカス。外れたときの札。削除の後に 1 つ前のページへ（placeholder の間は判定しない）。`useCombos(apiFilter, { keepPreviousPage: true })`。placeholder の間は範囲の外の判定をしない。`refetchList` に `combosQuery.refetch` |
| `web/src/features/combo/components/ComboTable.tsx` ・`ComboCard.tsx`（追記） | 省略可の `onSetupClick` を `SetupTreeRow` ・`SetupTreeItems` へ渡す（一覧だけが渡す。省略時は今のまま `/setups/:id`） |
| `web/src/features/combo/api.ts` | `UseCombosOptions.keepPreviousPage`（既定は切） |
| `web/src/features/combo/comboEditorExit.ts` | inline に `onDirtyChange?` ・`onSaved` の 2 つ目の引数 `ComboEditorSavedOptions { keepOpen? }`。表の［留まる］の行を更新 |
| `web/src/features/combo/components/ComboEditor.tsx` | inline なら `onDirtyChange(guard.isUnsaved)` を呼ぶ。`SaveWarningConfirmDialog` へ `onStay` ・`isInline` |
| `web/src/features/combo/comboEditorSaveCompletion.ts` ・`comboEditorSaveFlow.ts` | `stayAfterWarning`（inline なら控えた応答で `onSaved(…, { keepOpen: true })`。page は何もしない） |
| `web/src/features/combo/components/SaveWarningConfirmDialog.tsx` | inline の文言（`inlineBody` ・`inlineStay` ・`inlineProceed`）・［留まる］の後に `onStay` |
| `web/src/features/combo/hooks/useComboEditorTabs.ts` | inline ならタブの移動で `window.scrollTo(0)` の代わりにフォームの root を `scrollIntoView({ block: "start" })` |
| `web/src/features/combo/hooks/useComboEditorDirtyGuard.ts` | M56-01 の申し送りの注記（「後続のサブが作る」）を、作った形（`useInlineComboEdit`）へ書き換えた（レビュー 高-3） |
| `web/src/features/navigation-guard/NavigationGuardProvider.tsx` | `isOnNavigationGuardSentinel()`（いま番人のエントリの上か、を読むだけ。振る舞いは変えていない） |
| `web/src/locales/*.json` | 5 言語に 15 キー（`comboList.inlineEdit.*` 12 ・`comboEditor.warningDialog.inline*` 3）。中国語 ・韓国語は `scripts/locale-merge.mjs` を通した |
| `web/CLAUDE.md` | §1 台帳 #6 の用途欄に「ページ送りの `page` ・`per_page` も入る」（§4.5） |

**変えていないもの**: 競合（409）の［読み込み直す］は一覧の中でも画面ごと読み込み直す（規則 8）。inline は確定反撃サーチの文脈を読まない。専用の編集画面（`exit=page`）の文言 ・動き。

### 3.1 設計判断（複数案と選定理由）

1. **確かめを持つ場所**＝一覧（呼び手）。フォームは dirty を `onDirtyChange` で知らせるだけにした。**案**: (a) フォームが自分で確かめる ／ (b) 一覧が確かめる。**(b) を採った**——確かめの対象（別の行 ・絞り込み ・ページ）はどれも一覧の操作であり、フォームは知らない。M56-01 の `useComboEditorDirtyGuard` の注記（「確認を挟むかどうかは呼び手が決める」）とも合う。
2. **フォームを閉じる合図**＝一覧の状態の値（`JSON.stringify(apiFilter)`）の変化。**案**: (a) `location.key` ／ (b) 値。**(b) を採った**——(a) だと、保存で dirty が落ちたときにガードが番人を下ろす `history.go(-1)` でも key が変わり、取り違える（§4.2 ・followup の (2)）。
3. **「破棄して移る」の順序**＝フォームを閉じる → ガードが番人を `go(-1)` で下ろす（非同期）→ その `popstate` を待ってから移る。番人の上に居ないときはすぐ移る（`isOnNavigationGuardSentinel()`）。**理由**: 待たずに URL を積むと、番人が履歴の途中に取り残され、戻るが 1 回空振りする。E2E で実測した（`history.length` が 1 枚でなく 2 枚増える＝§6 (4)）。`popstate` が届かなかったときに備えて 500ms で打ち切る（推測: 実測では即時に届く）。
4. **［留まる］の形**＝開発者の決定（行を開いたまま張り替える）。`ComboEditorLoader` に `key={combo.id}` を付け、新しい id なら作り直す。PATCH（id が変わらない）なら作り直さない——送る版は `handleSaveSuccess` が既に応答の版へ進めている。**並びが変わって今のページから外れたら**、フォームを閉じて一覧の上に札を出す（開いたままにする行が無いため。推測で決めた・§9.2 の範囲）。
5. **口の名前 ・アイコン ・札の文言**は推測（§9.2）: 「その場で直す」（`PencilLine`）／ 開いているとき「閉じる」（`ChevronUp`）／ 札「保存しました」／ ダイアログ「保存していない変更があります」［とどまる］［破棄して移る］。
   - **★口はアイコンだけのボタンにした（`4203f07`）。** 最初は「アイコン ＋ 文言」で作ったが、段 (ii) の E2E 全数で `m44-02-list-display.spec.ts` の (5)（幅 1280 で表が枠に収まる）が **63px のはみ出し**で赤になった（§7.1）。操作の列は折り返さない（`whitespace-nowrap`）ため、文言の分だけ列が広がった。**案**: (a) アイコンだけ ／ (b) 操作の列を折り返す ／ (c) 文言を短くする。**(a) を採った**——(b) は M44-02 が守っている「行の 1 行を保つ」に触れ、(c) は 1 語でも幅が残る。名前は `aria-label`、目で見る説明は `title` に持たせた。**札も同じ理由で、操作の並びの横ではなく次の行（`w-fit` のブロック）へ移した。**
   - **★開発者の手動確認 (a) で、アイコンだけの口で分かるかを見てもらう**（§9）。
6. **ちらつき**＝`placeholderData: keepPreviousData` を `useCombos` の省略可の `keepPreviousPage` で、コンボ一覧の表の呼び出しだけに当てた（書き出しの全件取得 ・マイコンボ ・影響コンボ ・比較の追加は既定の切のまま）。取得中は表に `aria-busy`。

## 4. テスト

| ファイル | 足したもの |
|---|---|
| `web/src/pages/ComboListPage.inline-edit.test.tsx`（新規・28 本。取り込みで 21 → 28） | 共有の表の既定は切 ／ 口で行の下にフォーム ／ 未編集なら別の行 ・閉じる ・キャンセルを素通り ／ 直しかけで別の行 ・行を閉じる ・キャンセル ／ 直しかけでページ ・件数 ・並べ替え ・絞り込み（持続当て）・削除を確かめ、破棄して移る（番人を残さない）／ 未編集でページを変えると素通りでフォームが閉じる ／ 保存の後のフォーカスと札 ・id が変わる保存 ・外れたときの札 ／ ［留まる］（keepOpen）で新しい id で開き直す ／ 最後のページの削除（2→1 ・3→2）／ 前のページを出したまま取る（`aria-busy`）／ **取り込みで足したもの**＝キャラ ・クリア ・［比較］・ツリーの項目の確かめ ・警告を経た保存 2 本 ・取り直しの失敗。**フォームは出口を呼ぶだけの偽物に差し替え、離脱ガードは本物を使う** |
| `web/src/features/combo/hooks/useInlineComboEdit.test.ts`（新規・3 本。取り込みで足した） | 取り直しが済んだ後に届いた保存でも、届いた時点で取り直し、その結果で札を決める ／ ［留まる］でも取り直し、外れたら閉じて上の札 ／ 取り直しの失敗で札を出さない |
| `web/src/features/combo/components/ComboEditor.inline.test.tsx`（追記 5 本 ＋ 1 本の書き換え） | 警告の確認の［進む］を inline の文言へ（M56-01 の 1 本）／ ［留まる］が keepOpen で伝え、続けての保存は応答の版 ／ PUT の［留まる］が新しい id を渡す ／ **［留まる］の後にもう一度保存しても 2 件目 ・409 にならない（一覧と同じ契約で新しい id で開き直す形）**／ `onDirtyChange` ／ タブの移動で画面の先頭へ飛ばずフォームの先頭へ |
| `web/e2e/m56-02-inline-edit-in-combo-list.spec.ts`（新規・3 本） | 一覧で開いて直して保存（行が閉じ ・札 ・フォーカス ・API の値）／ 直しかけで別の行 ・件数の確かめ（とどまる ・破棄して移る ・`history.length` が 1 枚だけ増える ・戻る 1 回で前の一覧）／ 別のタブ（API）で保存した後に一覧の中で保存すると競合のダイアログ ・入力が残る（規則 10） |

- **計画との違い**: 計画では最後のページの削除を `ComboListPage.pagination.test.tsx` へ、共有の表の既定は切を `ComboTable.test.tsx` へ足すとしていたが、どちらも `ComboListPage.inline-edit.test.tsx` へまとめた（一覧の削除の流れ ・偽のフォームの用意が同じファイルに在るため）。

## 5. 常設の golden の差（`SUPP-001` の常設の golden の節）

- `ComboEditor.golden.test.tsx` ・`ComboEditorBasicFields.golden.test.tsx` の期待値（`testdata/*.golden.json`）は 1 行も更新していない（`git diff --stat 6cab1ef -- web/src/features/combo/components/testdata/` が空）。段 (ii) の Vitest 全数で緑（§7）。
- 一覧の画面の golden は存在しない（§2.3 の例外を使う場面が無い）。

## 6. 破壊確認（§4.6）

各々、一時的に外して赤を見て、`cp` で戻した。出力の逐語（テストの名前と失敗の行）:

**(1) dirty のときの確かめを外す**（`useInlineComboEdit.ts` の `if (editingId != null && dirtyRef.current)` を `if (false && …)`）

```
$ pnpm exec vitest run src/pages/ComboListPage.inline-edit.test.tsx -t "直しかけで別の行を開くと確かめる"; echo "EXIT=$?"
EXIT=1
     × 直しかけで別の行を開くと確かめる:［とどまる］なら入力はそのまま ／［破棄して移る］なら移る 537ms
      Tests  1 failed | 20 skipped (21)
AssertionError: expected null not to be null
 ❯ src/pages/ComboListPage.inline-edit.test.tsx:255:33
```

**(2) 警告の［留まる］で呼び手へ伝える処理を外す**（`SaveWarningConfirmDialog.tsx` の `onStay?.();` をコメントに）

```
$ pnpm exec vitest run src/features/combo/components/ComboEditor.inline.test.tsx -t "2 件目"; echo "EXIT=$?"
EXIT=1
     × ★M56-02 ［留まる］の後にもう一度保存しても 2 件目 ・409 にならない(呼び手が新しい id で開き直す形) 1408ms
      Tests  1 failed | 18 skipped (19)
AssertionError: expected [] to have a length of 1 but got +0
```

（`PATCH /api/combos/51` が 0 回＝古い id 7 へ送っている）

**(3) 最後のページの削除で 1 つ前へ移る処理を外す**（`ComboListPage.tsx` の `if (lastOneOnPage) setPage(page - 1, { replace: true });` をコメントに）

```
$ pnpm exec vitest run src/pages/ComboListPage.inline-edit.test.tsx -t "3 ページ目"; echo "EXIT=$?"
EXIT=1
     × 最後のページの最後の 1 件(3 ページ目)を消すと 2 ページ目へ(1 ページ目へは飛ばない) 1957ms
      Tests  1 failed | 20 skipped (21)
AssertionError: expected null to be '2' // Object.is equality
```

（範囲の外の判定が 1 ページ目へ寄せた＝着手前の動き）

**(4) 追加: 「破棄して移る」で番人が下りるのを待つ処理を外す**（`const waitForPop = false && isOnNavigationGuardSentinel();`）

- Vitest（`MemoryRouter`）では赤にならなかった（`Tests  5 passed | 16 skipped (21)`）——`MemoryRouter` は `window.history` へ積まないため、番人の取り残しが観測できない。**⇒ E2E で見た**（`add_e2e_spec` の「E2E でも破壊確認を回す」）:

```
$ make e2e-only P="m56-02-inline-edit-in-combo-list"; echo "EXIT=$?"
EXIT=2
  ✘  2 … › 直しかけで別の行 ・1 ページの件数を変えると確かめる。破棄して移ると、戻る 1 回で前の一覧へ戻る (6.6s)
  1 failed
  2 passed (46.6s)
    Error: expect(received).toBe(expected) // Object.is equality
    Expected: 3
    Received: 4
```

**(5) 取り込みで足したもの（レビュー 高-1 ・高-2）**

```
（高-1）handleCompare ・handleSetupClick を navigate を直に呼ぶ形へ戻す
$ pnpm exec vitest run src/pages/ComboListPage.inline-edit.test.tsx -t "比較|ツリーの項目"; echo "EXIT=$?"
EXIT=1
     × 直しかけで比較(選択モードの［比較］)を変えると確かめ、［破棄して移る］で移る(番人を取り残さない) 4826ms
     × 直しかけでセットプレイのツリーの項目を変えると確かめ、［破棄して移る］で移る(番人を取り残さない) 2736ms
      Tests  2 failed | 26 skipped (28)

（高-2）handleSaved の起点を dataUpdatedAt に ・取り直し無しに ・判定を <= に戻す（旧の作り）
$ pnpm exec vitest run src/features/combo/hooks/useInlineComboEdit.test.ts; echo "EXIT=$?"
EXIT=1
     × 取り直しが済んだ後に届いた保存でも、届いた時点で一覧を取り直し、その結果で札を決める 18ms
     × ［留まる］(keepOpen)でも取り直し、新しい id が今のページから外れたらフォームを閉じて一覧の上に札 4ms
      Tests  2 failed | 1 passed (3)
AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times
```

- **高-2 は一覧のテストでは赤にならなかった**（旧の作りに戻しても一覧の「警告を経た保存」2 本は緑）。偽のフォームが呼ぶ `onSaved` の起点が古い値（`since=0` をファイルへ書き出して確かめた）になり、旧の作りでも即座に判定が済むためである。⇒ フックの単位のテストで固定した。

**戻した後**:

```
$ git status --short
 M web/e2e/m56-02-inline-edit-in-combo-list.spec.ts
 M web/src/features/combo/components/ComboEditor.inline.test.tsx
```

（どちらも足したテストで、`4e8a161` にコミットした。戻した後に spec 単体 `3 passed (32.0s)` ・`pnpm typecheck:e2e` EXIT=0）

(5) を戻した後（`732f355` のコミットの直前）:

```
$ git status --short
 M web/src/features/combo/components/ComboCard.tsx
 M web/src/features/combo/components/ComboTable.tsx
 M web/src/features/combo/hooks/useComboEditorDirtyGuard.ts
 M web/src/features/combo/hooks/useInlineComboEdit.ts
 M web/src/pages/ComboListPage.inline-edit.test.tsx
 M web/src/pages/ComboListPage.tsx
?? docs/progress/m56-02-review.md
?? web/src/features/combo/hooks/useInlineComboEdit.test.ts
```

（取り込みの変更だけ。戻したあとに `useInlineComboEdit.test.ts` は `Tests  3 passed (3)`）

## 7. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec を足す）

### 7.0 基準値（編集の前・`6cab1ef`）

```
$ make test-go-debug > base/go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -cE "^--- FAIL" base/go.txt
0
$ make test-web > base/web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  319 passed (319)
      Tests  4679 passed (4679)
$ make e2e > base/e2e.txt 2>&1; echo "EXIT=$?"
EXIT=0
  609 passed (12.0m)
```

### 7.1 サブ完了の時点

**1 回目（`4e8a161` の時点・コンテナ再起動の後に回し直したもの）**——E2E が 1 件赤:

```
$ make test-go-debug > s2/go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -c "^ok" s2/go.txt
73
$ grep -cE "^--- FAIL|^FAIL" s2/go.txt
0
$ make test-go > s2/go-nodebug.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -c "^ok" s2/go-nodebug.txt
72
$ grep -cE "^--- FAIL|^FAIL" s2/go-nodebug.txt
0
$ make test-web > s2/web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  320 passed (320)
      Tests  4705 passed (4705)
$ make e2e > s2/e2e.txt 2>&1; echo "EXIT=$?"
EXIT=2
  1 failed
  611 passed (12.9m)
$ grep -n '✘' s2/e2e.txt
465:  ✘  403 [chromium] › e2e/m44-02-list-display.spec.ts:293:1 › (5) ★★M44-02 追補: 備考列 ON・メモのある行でも、既定(縦)なら表は枠に収まり、備考は 1 か所だけ (784ms)
466:  ✘  404 [chromium] › e2e/m44-02-list-display.spec.ts:293:1 › (5) ★★M44-02 追補: 備考列 ON・メモのある行でも、既定(縦)なら表は枠に収まり、備考は 1 か所だけ (retry #1) (1.5s)
    Error: 幅 1280: 表が枠を 63px はみ出した
```

- **本サブが起こした赤である**（基準値では緑）。口の文言が操作の列を広げた。`4203f07` で直した（§3.1 の判断 5）。直した後に `make e2e-only P="m44-02-list-display m56-02-inline-edit-in-combo-list m48-07-small-screen-fixes"` が `EXIT=0` ／ `11 passed (48.3s)`、`make test-web-related F="src/features/combo/components/ComboTableRow.tsx"` が `EXIT=0` ／ `9 passed (9)` ／ `114 passed (114)`。
- Go は 2 回目に触れていない（`4203f07` は `web/src/features/combo/components/ComboTableRow.tsx` だけ）ので、1 回目の値が段 (ii) の値である。

**2 回目（`4203f07` の時点）**——Vitest ・E2E の全数:

```
$ make test-web > s3/web.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -E "Test Files|Tests " s3/web.txt
 Test Files  320 passed (320)
      Tests  4705 passed (4705)
$ make e2e > s3/e2e.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -E "passed|failed|flaky" s3/e2e.txt | tail -3
  612 passed (11.7m)
$ grep -c '✘' s3/e2e.txt
0
```

- 件数の説明: Vitest は基準値（319 ／ 4679）＋ 足した 1 ファイル（`ComboListPage.inline-edit.test.tsx` 21 本）＋ `ComboEditor.inline.test.tsx` に足した 5 本 ＝ 320 ／ 4705。E2E は基準値 609 ＋ 足した spec の 3 本 ＝ 612。Go は基準値と同じ（Go には触れていない）。

**3 回目（取り込みの後＝`732f355`。`rules-work-map` §1.2 の取り込みの行）**——**★段 (ii) の値はこれである**:

```
$ make test-go-debug > s4/go.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -c "^ok" s4/go.txt
73
$ grep -cE "^--- FAIL|^FAIL" s4/go.txt
0
$ make test-web > s4/web.txt 2>&1; echo "EXIT=$?"
EXIT=2
 Test Files  2 failed | 319 passed (321)
      Tests  3 failed | 4712 passed (4715)
 FAIL  src/pages/ComboListPage.inline-edit.test.tsx > ComboListPage のその場の編集(M56-02) > 直しかけで比較(選択モードの［比較］)を変えると確かめ、［破棄して移る］で移る(番人を取り残さない)
 FAIL  src/features/combo/components/ComboEditor.golden.test.tsx > ComboEditor golden(描画と外へ出したものの全体) > punish-dash-lead-drive-impact
 FAIL  src/features/combo/components/ComboEditor.golden.test.tsx > ComboEditor golden(描画と外へ出したものの全体) > punish-adopt-with-linked-setup-and-warnings
$ make e2e > s4/e2e.txt 2>&1; echo "EXIT=$?"
EXIT=0
  612 passed (13.1m)
$ grep -c '✘' s4/e2e.txt
0
```

- **赤 3 本の内訳**:
  - **足した確かめのテスト（［比較］）**: `Error: Test timed out in 5000ms.`。単体で約 4.8 秒かかる（120 行を描き、選択モードで 2 件を選ぶ）。全数の負荷で既定の 5 秒を超えた。**本サブの赤である** ⇒ `c4444af` で操作ごとのテスト（`it.each(ops)`）の上限を 15 秒へ延ばした。
  - **`ComboEditor.golden` の 2 本**: 差分は「保存の前の重複の確かめ（`POST /api/combos/check-duplicate`。350ms 待ってから送る）が 1 回多い」だけ（期待値の外に 1 件多く出た）。**単独で 2 回回して 2 回とも `Tests  76 passed (76)`**。基準値 ・1 回目 ・2 回目の全数では緑。取り込みは編集フォームに触れていない（`useComboEditorDirtyGuard.ts` の注記だけ）。**既知の型である**——`M57-01` ・`M57-02` の `progress-log` の索引行が、同じ `punish-dash-lead-drive-impact` の全数の 1 回だけの赤を記録している（全数の負荷で待ちの時間がずれる）。**期待値は 1 行も更新していない。**
- **直した後の Vitest の全数（`c4444af`）**:

```
$ make test-web > s5/web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  321 passed (321)
      Tests  4715 passed (4715)
```

- 件数の説明（取り込みの後）: 2 回目の 320 ／ 4705 ＋ 足した 1 ファイル（`useInlineComboEdit.test.ts` 3 本）＋ 一覧のテストに足した 7 本 ＝ 321 ／ 4715。E2E は 2 回目と同じ 612（取り込みは E2E の spec を足していない。`c4444af` は Vitest の時間の上限だけ）。

### 7.2 常設の検査（コマンドごと）

`docs/process/rules-machine-checks.md` に名のある `scripts/check-*.sh` 27 本（`grep -oE "scripts/check-[a-z0-9-]+\.sh" docs/process/rules-machine-checks.md | sort -u`）からリリース系 5 本を除いた 22 本（1 本目に `check-artifact-integrity.sh`）。指示書 §7.3 の 3 本（`check-import-order` ・`check-browser-storage-keys` ・`check-code-doc-refs`）はこの中に入っている。

**レビューの前（`59e2ccb` の時点）**:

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

- `check-progress-log-index.sh` の赤は「`m56-02` が `progress-log.md` に現れない」であり、索引行は Phase D（レビューの後）で足す。**完了報告を入力に取る 3 本は、報告 ・索引行を書き終えた後にもう一度回す**（§7.3 に貼る）。

### 7.3 報告 ・索引行を書いた後の再実行

本報告 ・レビュー報告 ・設計伝達レポート ・`progress-log.md` の索引行を書き終えた後（`c4444af` ＋ 未コミットの文書）に、22 本を回し直した:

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

- この手番で `docs/` へ新しく作った 3 本をファイル引数の形で `check-md-emphasis.sh` へ渡した（`D-761`）: 本報告 ・`docs/progress/m56-02-review.md` ・`docs/handover/design-reports/20261114-m56-02-design-exceptions.md` とも `EXIT=0`（検出 0 行）。

## 8. 変更統計

`git diff --stat 6cab1ef`（`4e8a161` の時点・報告書の前）: **23 files changed, 1521 insertions(+), 62 deletions(-)**。

- **新規ファイル 4 本は `+` だけ**（`git diff --numstat 6cab1ef --diff-filter=A`）:

```
180	0	web/e2e/m56-02-inline-edit-in-combo-list.spec.ts
52	0	web/src/features/combo/components/InlineEditDiscardDialog.tsx
199	0	web/src/features/combo/hooks/useInlineComboEdit.ts
466	0	web/src/pages/ComboListPage.inline-edit.test.tsx
```

- deletions のあるファイルは既存のファイルの書き換えだけである。いちばん大きい `ComboTable.tsx` は、スマホ幅のカードを `Fragment` で包んで字下げし直したため。
- `git diff --stat 6cab1ef -- internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` は**空**。
- **報告書の後**（本報告の確定の直前・`progress-log.md` の追記の前）: `git diff --stat 6cab1ef` ＝ **29 files changed, 2460 insertions(+), 66 deletions(-)**。新規 8 本（ソース 3 ・テスト 3 〔`useInlineComboEdit.test.ts` を取り込みで足した〕・文書 3 のうち 2 本は `docs/progress/`）はどれも deletions 0（`git diff --numstat 6cab1ef --diff-filter=A`）。

## 9. 開発者の手動確認（§7.1-4）

**開発者の手番**（未実施）。次を確かめてもらう:

- (a) 一覧で行の操作の列の鉛筆のアイコン（［編集］の隣。ホバーで「その場で直す」）を押して直し、保存すると、行が閉じ、その行に札「保存しました」が出る（口にフォーカス）。**あわせて、アイコンだけの口で分かるか**（§3.1 の判断 5）
- (b) 直しかけのまま、別の行の［その場で直す］・絞り込み ・ページ（次へ ・件数）を変えると、「とどまる ／ 破棄して移る」が出る（［とどまる］で入力が残る）
- (c) 最後のページの最後の 1 件を消すと、1 つ前のページへ移る（1 ページ目へ飛ばない。3 ページ以上で確かめると分かりやすい）
- (d) ページを移るとき、表が「読み込み中」へ置き換わらず、前のページを出したまま次のページへ替わる（スクロールの位置が跳ばない）

**【追記 2026-11-15】開発者の報告**（チャットで受けた内容）。**(a)〜(d) すべて問題なし**:

| # | 結果 |
|---|---|
| (a) | 問題なし。**ただし口のアイコンは分かりにくい**（ぱっと見で［編集］〔専用の編集画面へ〕との違いが分からない）⇒ テコ入れで見直す（設計伝達レポート §4-5） |
| (b) | 問題なし |
| (c) | 問題なし |
| (d) | 問題なし |

- **あわせて受けた要望**（テコ入れ）: その場の編集は最低限の編集だけをする機能のつもりだったが、編集画面をそのまま持ってきた見た目になっており、縦のスクロールも大きく使う ⇒ デザインを見直したい。設計伝達レポート §4-5 に followup の原稿として置いた。

## 10. レビュー ・取り込み

- レビュー報告 `docs/progress/m56-02-review.md`（fresh subagent。fork ではない）。**高 3 ／ 中 2 ／ 低 5 ＝ 全 10 件。採用 6 ／ 不採用 4（中-1 ・低-1 ・低-2 ・低-5）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`732f355`）: 高-1 ［比較］・ツリーの項目を一覧の確かめへ ／ 高-2 保存の後の札の起点 ・取り直し ／ 高-3 失効した注記 ／ 中-2 テストの抜け ／ 低-3 取り直しの失敗 ／ 低-4 placeholder の間の削除の判定。
- 不採用: 中-1（開いている行のステータスの欄で自分自身と 409。直し方が利用者の体験に関わる＝開発者の判断）・低-1（削除の前に破棄の確かめ。指示書どおり）・低-2（記録のみ）・低-5（M56-01 から在る動き。指示書 §1.3）。中-1 ・低-1 ・低-5 は設計伝達レポート §4 に書く。
- **レビューが判断できなかったもの**: 開発者の手動確認（§9）。開発者の手番である。
- **【追記 2026-11-15】中-1 の開発者の判断＝いったん (c) 受け入れ。** その場の編集のデザインの見直し（テコ入れ）で対応する（例＝その場の編集の側にはステータスの列を出さない）。手動確認は (a)〜(d) すべて問題なし（§9）。

## 11. 記録

- `docs/progress/progress-log.md` の末尾へ索引行を足した（本報告の確定と同じコミット）。
- 設計伝達レポート `docs/handover/design-reports/20261114-m56-02-design-exceptions.md`（`5519cf7`）。§2 は 0 件。§4-2 に followup の原稿 2 件、§4-3 に閉じてよい followup 4 件、§6 に `DES-005` §5.4 ・§5.7 の CHANGE のたたき台。
- コミット: 本体 `f508a95` ／ Vitest `35c50eb` ／ E2E `85ed540` ／ 追加テスト `4e8a161` ／ 草稿 `c9faf81` ／ 幅の直し `4203f07` ／ 報告 `59e2ccb` ・`fb0bef3` ／ 取り込み `732f355` ／ 取り込みの記録 `8513a93` ／ 設計伝達レポート `5519cf7` ／ 時間の上限 `c4444af` ／ 本報告の確定と索引行（その次のコミット）。すべて `claude/dazzling-heisenberg-dwk4z7` へ push する。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（製造は採番しない。`DES-005` のコンボ一覧の節 ・§5.7 の原稿は設計伝達レポート §6 に書く＝設計卓が起票＋同時反映する）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**（`web/CLAUDE.md` の台帳 #6 の用途欄に 1 文を足しただけ）。
- `docs-map.md`: 再生成しない（`D-979`）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告の確定と同じコミット）。設計伝達レポートは**作成済み**（`5519cf7`）。完了報告を入力に取る 3 本は、本報告と索引行を書いた後に回し直した（§7.3 の値）。
