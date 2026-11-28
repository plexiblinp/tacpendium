# M56-01 完了報告——コンボの編集フォームを専用画面から切り離す（振る舞いは変えない）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M56-01-detach-combo-editor-from-page.md` v1.0.0 |
| ブランチ | `claude/practical-maxwell-c7fjqh`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `2c825249bf4783ae5a7c62718465c00258831c4a` |
| コミット | 本体 `d43e691` ／ テスト ＋ 修正 `c8fea92` ／ 検査の指摘 `61a5a77` ／ 取り込み `b72b48f` ／ ほかは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-11 |

---

## 1. 要約

- **`ComboEditor` に出口 `exit` を足した**（`features/combo/comboEditorExit.ts`）。省略時の `{ kind: "page" }` は今の動き（専用画面）。`{ kind: "inline", onSaved, onCancel }` を渡すと画面を移らず、保存が済んだ後（警告ありなら確認の［進む］の後 ・紐付けの一部失敗 ・本登録への昇格 ・ゴミ箱からの復元）は `onSaved`、キャンセル ・競合（404）の［一覧へ］は `onCancel` を呼ぶ。競合の［読み込み直す］は inline でも画面ごと読み込み直す。
- **DOM の id は範囲（`lib/dom-id-scope.tsx` の `DomIdScopeProvider` ・`useScopedDomId`）の中だけ接頭辞を付ける。** inline のときだけ `ComboEditor` が `useId()` で接頭辞を作って包む。専用画面は今の id のまま。タブのフォーカスは自分のフォーム（`rootRef`）の中だけで探す。
- **編集 ・コピーの詳細の取得を `ComboEditorLoader` へ出した。** 専用画面はそれを使い、読み込み中 ・失敗の表示の DOM は旧と同じ。URL を読むのはページのまま。
- **常設の golden 2 本は差 0**（期待値は 1 行も更新していない）。スキーマ ・API ・マイグレ ・Go は変えていない。

## 1.1 Plan の承認（開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-11）:

- §9.4-1 専用画面の DOM の id＝「**(a) 今の id のまま (Recommended)**」
- §9.4-2 差し替えの粒度＝「**(b) 印 1 つ + 2 callback (Recommended)**」
- （製造からの追加の問い）inline のときの競合の［読み込み直す］＝「**window.reload のまま (Recommended)**」（DES-005 §5.7 規則 8 の字義どおり。一覧の中でどうするかは後続のサブの材料として設計伝達レポート §4 に書く）

その後、計画（ExitPlanMode）が承認された。セッションの途中でワーカーが再起動し、計画モードに戻ったが、再開の手順を計画に書き足して再び承認された（実装の内容は変えていない）。

## 2. §3.3 着手前の確認の結果

### 2.1 画面の遷移につながる箇所（§3.3-1）＝ 9 か所（RESEARCH は 7 か所）

数え方: `grep -rn "useNavigate\|useLocation\|navigate(\|window\.location\|history\.\|leaveAfterSaveTo\|leaveTo\|leaveBack\|useRequestLeave\|useLeaveWithoutConfirm\|getElementById\|useParams\|useSearchParams"` を `features/combo/comboEditor*.ts` ・`hooks/useComboEditor*.ts` ・`components/ComboEditor*.tsx` ・`SaveWarningConfirmDialog.tsx` ・`ModifiersEditor.tsx` ・`KnockdownAdvantageChangeModal.tsx` ・`PutConfirmDialog.tsx` ・`components/ConflictDialog.tsx`（テストを除く）にかけ、呼び手を辿った。

| # | 箇所（着手時の行） | 中身 | 本サブでの扱い |
|---|---|---|---|
| 1 | `ComboEditor.tsx:56` | `useNavigate()` | 残す（page のときだけ使う） |
| 2 | `useComboEditorPunishContext.ts:14` | `useLocation().state` | inline のときは読まない（null） |
| 3 | `comboEditorSaveCompletion.ts:96` | 保存の成功 → `leaveAfterSaveTo` | `exitAfterSave` を通す |
| 4 | `comboEditorSaveCompletion.ts:110` | `leaveAfterPartialFailure` → `leaveAfterSaveTo`（呼び手＝`comboEditorCreateFlow.ts:61,76,86` ・`ComboEditorSaveRow.tsx:86` の本登録への昇格）**RESEARCH の表に無い** | `exitAfterSave` を通す |
| 5 | `SaveWarningConfirmDialog.tsx:91` | 警告の［進む］→ `leaveAfterSaveTo` **RESEARCH の表に無い** | `proceedAfterWarning` を通す |
| 6 | `comboEditorSaveErrors.ts:29` | `window.location.reload()` | 変えない（決定どおり） |
| 7 | `comboEditorSaveErrors.ts:50` | `navigate("/combos")` | inline は `onCancel` |
| 8 | `comboEditorTrashCheck.ts:64` | 復元の後の `navigate` | inline は `onSaved` |
| 9 | `useComboEditorDirtyGuard.ts:66-80` | キャンセル（`leaveTo` ／ `leaveBack`） | inline は `onCancel` |

参考（遷移ではない）: `useComboEditorTabs.ts:39` の `window.scrollTo({ top: 0 })` は変えていない（設計伝達レポート §4）。`ConflictDialog` の `viewTheirsHref` は別の枠で開くリンクなので対象外。

### 2.2 固定の DOM id と全体を探す箇所（§3.3-2）

| 種類 | 箇所 | 直した形 |
|---|---|---|
| `combo-editor-panel-${tab}` | `ComboEditorFieldsPanel.tsx:44` ・`ComboEditorRecipePanel.tsx:55` | `useScopedDomId(comboEditorPanelIdBase(tab))` |
| `combo-editor-tab-${tab}` と `aria-controls` | `ComboEditorTabList.tsx:60,62` | `scopeDomId(useDomIdScope(), …)` |
| `combo-editor-save-blocked-reason`（`SAVE_BLOCKED_REASON_ID`）と `aria-describedby` | `ComboEditorSaveRow.tsx:63,114` | `useScopedDomId(SAVE_BLOCKED_REASON_ID)`（定数の export は残した） |
| `modifiers-notes`（`htmlFor` と `id`） | `ModifiersEditor.tsx:168,177` | `useScopedDomId("modifiers-notes")` |
| `warning-confirm-title`（`aria-labelledby` と `id`） | `SaveWarningConfirmDialog.tsx:45,58` | `useScopedDomId("warning-confirm-title")` |
| **`pre-save-duplicate-body` ・`pre-save-duplicate-caution`（RESEARCH に無い）** | `components/PreSaveDuplicateDialog.tsx:94,100,155` | `useScopedDomId(…)`。セットプレイのエディタ（`SetupEditorDialogs`）は範囲の外なので今の id のまま |
| `getElementById` 2 か所 | `useComboEditorTabs.ts:30,37` | `rootRef.current.querySelector('[id="…"]')` |
| **`document.querySelector('[data-testid="combo-editor-tab-nav"] [tabindex="0"]')`（RESEARCH に無い）** | `useComboEditorTabs.ts:25` | `rootRef.current.querySelector(…)` |

`useFieldSequence.ts` は `rootRef` の中だけを見ているので対象外とした。

### 2.3 そのほか

| # | 項目 | 結果 |
|---|---|---|
| 3 | `ComboEditorPage` が持つもの | `useParams` の id ・`useSearchParams` の `copyFrom` と `character` ・mode の決め方 ・`useCombo` ×2 ・読み込み中と失敗の `<main><h1/><p/></main>` ・読み込めたときの `<main data-page-width="fixed"><h1 sr-only/>` |
| 4 | 確定反撃から来たときの文脈 | `useLocation().state` だけに依存している。inline では読まない（null として扱う）。**推測: 指示書は inline のときの扱いを書いていないため、一覧のページの state はエディタ宛てではないと仮定した** |
| 5 | 常設の golden が見ているもの | `ComboEditor.golden.test.tsx` は**ページではなく `<ComboEditor>` をそのまま描き**、DOM（`id` ・`aria-*` を含み、`:r..:` は `<auto>` に伏せる）と、history の操作 ・`location.reload` ・トースト ・fetch ・scrollTo を 1 本の列で記録する。⇒ 既定の動きは `ComboEditor` の中に残した |
| 6 | 段 (ii) の基準値（着手基点で採った） | Vitest 311 ファイル ／ 4519 件 EXIT=0 ・E2E 598 passed EXIT=0 ・Go（`make test-go-debug`）ok 73 ・FAIL 0 EXIT=0 |

**撤退条件（§9.3）**: どちらにも当たらなかった。トーストの後に遷移する順は、遷移を callback に差し替えても保てる。ルートへの依存は `location.state` だけである（`useNavigate` ・`useLocation` ・`NavigationGuardProvider` は一覧のページでも描ける）。

## 3. 実装（as-built）

| ファイル | 内容 |
|---|---|
| `features/combo/comboEditorExit.ts`（新規） | `ComboEditorExit` ・`ComboEditorSaved`（`comboId` ・`combo` ・`replacedFromId` ・`via`）・`PAGE_EXIT` ・`toComboEditorSaved`。出来事ごとの page ／ inline の表を冒頭に置いた |
| `lib/dom-id-scope.tsx`（新規） | `DomIdScopeProvider` ・`scopeDomId` ・`useDomIdScope` ・`useScopedDomId` |
| `features/combo/components/ComboEditorLoader.tsx`（新規） | `comboId` ・`renderStatus?` ・`children(initial)`。id が数でないときは取得せず `undefined` で描く（専用画面の今の動き） |
| `ComboEditor.tsx` | `exit` を受け、`isInline` のときだけ `useId()` の接頭辞で範囲を張る。`rootRef` をタブのフックへ。`SaveWarningConfirmDialog` の［進む］は `flow.proceedAfterWarning` |
| `comboEditorSaveFlow.ts` ・`comboEditorSaveCompletion.ts` ・`comboEditorCreateFlow.ts` ・`comboEditorSaveErrors.ts` ・`comboEditorTrashCheck.ts` | `SaveFlowContext` に `exit` ・`pendingSavedRef`。`exitAfterSave(dest, combo, via)` ・`proceedAfterWarning(dest)` を足し、`leaveAfterPartialFailure` は応答の行を受ける |
| `useComboEditorDirtyGuard.ts` ・`useComboEditorPunishContext.ts` ・`useComboEditorSaveState.ts` ・`useComboEditorTabs.ts` | キャンセルの出口 ・state を読まない選択 ・警告つきの応答を控える ref ・自分のフォームの中だけ探す |
| id を出す部品 7 つ | §2.2 の表 |
| `pages/ComboEditorPage.tsx` | 新規は今のまま。編集 ・コピーは `ComboEditorLoader` を使い、枠と見出しはページが持つ |

### 3.1 設計判断（複数案と選定理由）

- **既定の動きをどこに置くか**: (A) `ComboEditor` の中（省略時＝page）／ (B) ページが既定を渡す。golden がページではなく `ComboEditor` をそのまま描いているため、(B) では golden の描き方まで変わる。⇒ **(A)**。
- **id の接頭辞をどう配るか**: (A) props で各部品へ配る ／ (B) context。`ModifiersEditor`（`RecipeBuilder` の奥）と `PreSaveDuplicateDialog`（共有部品・Portal の中）まで props を通すと、セットプレイのエディタの側も触ることになる。⇒ **(B)**。範囲の外では今の id を返すので、セットプレイのエディタは変わらない。
- **警告つきの保存の応答をどこに控えるか**: `pendingNavigateTo`（文字列の state）の形を変えると、ダイアログの文言の出し分けまで触ることになる。⇒ 描画に使わない **ref** に並べて持った。
- **inline で確定反撃の文脈（`location.state`）を読むか**: 一覧のページの state はエディタ宛てではない。⇒ 読まない（§2.3-4 の推測）。
- **タブのフックへの接頭辞の渡し方**: 初めは context で読んでいたが、フックを呼ぶ `ComboEditor` は範囲の Provider を自分で張る側（Provider の外）であり、接頭辞が読めていなかった。**2 つのフォームのフォーカスのテストが赤で見つけた**ので、引数で受ける形へ直した（`c8fea92`）。
- **名前**（`exit` ・`ComboEditorExit` ・`ComboEditorSaved` ・`ComboEditorLoader` ・`DomIdScopeProvider` ほか）は、推測で付けた（§9.2）。

## 4. テスト

| ファイル | 本数 | 中身 |
|---|---|---|
| `ComboEditor.inline.test.tsx`（新規） | 14（取り込みで 13 → 14） | ページの無い描画（`/combos` に置いた `ComboEditor`、子の部品 ・フック ・離脱ガード ・物理入力 ・router は本物）で、PATCH ・PUT（`replacedFromId`）・警告の［進む］・本登録への昇格 ・紐付けの一部失敗 ・ゴミ箱からの復元 → `onSaved`、キャンセル ・競合の［一覧へ］→ `onCancel`、どれも画面を移らない。［読み込み直す］→ `location.reload` が 1 回呼ばれ、callback は呼ばれない。`exit` を省略すると詳細へ移る。inline は `location.state` を読まない。2 つのフォームで id が重ならず、`aria-controls` ・`aria-describedby` の指す先が自分のフォームの中にある。タブの移動の群のフォーカスが自分のフォームのパネルに入る。**取り込みで足した 1 本**＝`ModifiersEditor` ・`SaveWarningConfirmDialog` ・`PreSaveDuplicateDialog` を 2 つの `DomIdScopeProvider` の中で開いて描き、id が重ならず、接頭辞の無い id が残らず、`for` ・`aria-labelledby` ・`aria-describedby` の指す先がどれも在る（レビュー中-1） |
| `ComboEditorLoader.test.tsx`（新規） | 4 | 読み込み中 ・失敗（`renderStatus` で包む）・成功 ・id が数でない |

- 「画面を移らない」は、ルートが一覧のまま（`probe-elsewhere` が無い ・`pathname` が `/combos`）で、離脱ガードの番人以外の `pushState` ／ `replaceState` が無く、`history.go(-1)` が積んだ番人の数を超えないこと、で見ている。**★`go(-1)` は、保存で dirty が落ちたとき離脱ガードが自分の番人を下ろすもので、同じ URL に戻るだけである**（設計伝達レポート §4）。
- **新しい E2E は足していない**（指示書 §5）。専用画面の振る舞いは変わらず、inline の入口はまだどの画面にも無いためである。

## 5. 常設の golden の差（`SUPP-001` §5.5.9）

**差 0**。`ComboEditor.golden.test.tsx` 76 本 ・`ComboEditorBasicFields.golden.test.tsx` 52 本＝128 件が緑で、期待値のファイルは変えていない（`git diff --stat 2c82524 -- web/src/features/combo/components/testdata/` は空）。

## 6. 破壊確認（§4.4）

どれも、壊した後に `pnpm exec tsc --noEmit -p tsconfig.json; echo "TSC=$?"` を回して `TSC=0` を確かめてから赤を数えた。(2) と (3) の最初の 1 回は「未使用の引数 ・import」で型検査が `TSC=2` になったので、型検査が通る形で壊し直した（下はその値）。下の Vitest の行は出力の要約行の逐語である。

**(1) 差し替えを無視する**（`ComboEditor` の先頭で `exit = PAGE_EXIT;`＝常に既定）→ `ComboEditor.inline.test.tsx`

```
TSC=0
EXIT=1
 Test Files  1 failed (1)
      Tests  10 failed | 3 passed (13)
```

緑の 3 本＝［読み込み直す］（どちらの出口でも reload）・`exit` 省略（既定）・フォーカス（`rootRef` で範囲を絞る仕組みは id と独立）。

**(2) id の作り方を固定の文字列へ戻す**（`scopeDomId` が `prefix == null ? base : base`）→ 同ファイル

```
TSC=0
EXIT=1
     × DOM の id が重ならず、aria の参照先が自分のフォームの中にある 190ms
AssertionError: expected [ 'combo-editor-tab-basic', …(7) ] to deeply equal []
 Test Files  1 failed (1)
      Tests  1 failed | 12 passed (13)
```

**(2b) 取り込み（中-1）の後に、ダイアログの id 1 つだけを固定へ戻す**（`ModifiersEditor` の `notesId` を `"modifiers-notes"` に）→ 同ファイル（14 本になった後）

```
TSC=0
EXIT=1
     × modifiers-notes ・warning-confirm-title ・pre-save-duplicate-* が重ならない 129ms
 Test Files  1 failed (1)
      Tests  1 failed | 13 passed (14)
```

**(3) 既定の動きを外す**（既定の出口を、何もしない callback の inline に）→ `ComboEditor.golden.test.tsx`

```
TSC=0
EXIT=1
 Test Files  1 failed (1)
      Tests  75 failed | 1 passed (76)
```

緑の 1 本はシナリオの集合を見る 1 本だけである（id の接頭辞も付くため、初期表示の DOM も変わる）。

**(3b) (3) を絞った版**（page のときの `exitAfterSave` の `leaveAfterSaveTo(dest)` だけを外し、id は今のまま）→ 同ファイル

```
TSC=0
EXIT=1
 Test Files  1 failed (1)
      Tests  32 failed | 44 passed (76)
```

赤は保存の後に遷移するシナリオだけである（`new-wiring-save` ・`new-draft-save` ・`guard-new-after-save` ・`punish-adopt-success` ・`return-to-origin` ・`edit-patch` ・`edit-put-confirm` ・`edit-draft-promote` ・`copy-save` ・`physical-keyboard-recipe-and-save` ほか 32 本）。`new-initial` ・`tabs-and-nav` ・`guard-new-dirty-cancel` ・`edit-conflict-version-reload` などは緑のまま。⇒ **golden は保存の後の遷移そのものを見ている。**

**戻した後**（毎回）: `git status --short; echo "EXIT=$?"` の出力は次のとおり（作業ツリーが HEAD と同じ）。

```
EXIT=0
```

- (3b) を回している最中にワーカーが再起動し、壊した状態が作業ツリーに残った。再開した後に golden を回し直して上の値を取り、戻してから同じコマンドで空であることと、`grep -rn "BREAK" web/src | wc -l` が `0` であることを確かめた。
- (2b) を戻した後の `git status --short` には、取り込みの未コミットの変更（`ModifiersEditor.tsx` は入っていない）だけが出た。その後 `b72b48f` にコミットした。

## 7. 段 (ii) の結果（`rules-work-map` §1.1＝画面）

**★取り込み（`b72b48f`）の後に回し直した値**（`rules-work-map` §1.2 の取り込みの行）。出力はファイルへ全量を落とし、パイプを挟まずに判定した。下は出力の逐語（コマンドは前に書いた）。

```
$ cd web && pnpm install --frozen-lockfile; echo "EXIT=$?"     （着手時に 1 回）
Done in 3.7s using pnpm v10.34.8
EXIT=0

$ make test-go-debug > go2.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -c "^ok" go2.txt
73
$ grep -cE "^--- FAIL|^FAIL" go2.txt
0

$ make test-web > web2.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -E "Test Files|Tests " web2.txt
 Test Files  313 passed (313)
      Tests  4537 passed (4537)

$ make e2e > e2e2.txt 2>&1; echo "EXIT=$?"
EXIT=0
$ grep -E "passed|failed|flaky" e2e2.txt | tail -4
  598 passed (12.0m)
$ grep -c '✘' e2e2.txt
0
```

- 件数の説明: Vitest は基準値（311 ／ 4519）＋ 足した 2 ファイル ／ 18 本（`ComboEditor.inline.test.tsx` 14 ＋ `ComboEditorLoader.test.tsx` 4）。Go は基準値と同じ（Go には触れていない）。E2E の基準値は 598 passed（新しい spec は足していない）。
- 取り込みの前にも全数を回した（`c8fea92` の時点）: Vitest `313 passed (313)` ／ `4536 passed (4536)` ・Go `ok` 73 ／ FAIL 0 ・E2E `598 passed (12.2m)` で EXIT=0。

### 7.1 常設の検査（コマンドごと）

`docs/process/rules-machine-checks.md` に名のある `scripts/check-*.sh` 27 本（`grep -oE "scripts/check-[a-z0-9-]+\.sh" docs/process/rules-machine-checks.md | sort -u`）からリリース系 5 本を除いた 22 本（1 本目に `check-artifact-integrity.sh`）。§7.3 の 4 本（`check-import-order` ・`check-browser-storage-keys` ・`check-code-doc-refs` ・`check-ui-japanese-literals`）はこの中に入っている。

- 1 回目（`c8fea92`）は 2 本が赤だった。**どちらも本サブが足したもの**——`check-code-doc-refs.sh`（`NG  SUB    web/src/features/combo/hooks/useComboEditorDirtyGuard.ts:80  M56-02`＝コメントがまだ無い指示書の ID を指していた）と、`check-import-order.sh`（`NG  ベースラインから 2 ファイル増えた`＝新しいテスト 2 本で `import type { ReactNode } from "react"` がサードパーティの後ろにあった）。`61a5a77` で直した。
- **下は本報告 ・索引行 ・設計伝達レポートを書いた後に回し直した値**（完了報告を入力に取る 3 本＝`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory` を含む）。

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

## 8. 変更統計

`git diff --stat 2c82524`（`61a5a77` の時点）: 24 files changed, 1129 insertions(+), 169 deletions(-)。取り込み ・報告書の後（本報告の確定の直前・`progress-log.md` の追記の前）: 27 files changed, 1728 insertions(+), 173 deletions(-)。

- **新規ファイル（ソース 5 本＝`comboEditorExit.ts` ・`lib/dom-id-scope.tsx` ・`ComboEditorLoader.tsx` ・`ComboEditor.inline.test.tsx` ・`ComboEditorLoader.test.tsx` ／ 文書 3 本＝本報告 ・レビュー報告 ・設計伝達レポート）は `+` だけ**（`git diff --numstat 2c82524` で deletions 0）。
- deletions のあるファイルは既存のファイルの書き換えだけである。いちばん大きい `ComboEditor.tsx`（122 / 97）は、`DomIdScopeProvider` で包んだときに中の JSX を 2 桁字下げし直したためである（中身は §3）。
- `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`docs/handover/followup-backlog.md` ・`go.mod` ・`web/package.json` は変えていない。

## 9. 開発者の手動確認（§7.1-4）

専用画面で次を確かめてもらった。どれも今と同じであること:

1. 新規登録（`/combos/new`）→ 保存の後に一覧（`/combos?character_id=…`）へ移る
2. 編集（`/combos/:id/edit`）→ 保存の後に詳細へ移る。識別キーを変えると PUT の確認が出る
3. コピー（`/combos/new?copyFrom=…`）→ 保存の後に詳細へ移る。読み込み中 ・存在しない id の失敗の表示が出る
4. キャンセル（入力があると未保存の確認が出る）
5. 競合のダイアログ（別のタブで同じコンボを先に保存してから保存）＝［ほかの人の内容を見る］［読み込み直す］（2 段の確認）［閉じる］

**2026-11-11 開発者の報告**（チャットで受けた内容の要約）。**5 項目すべて今までどおり**（5 は別ブラウザで確かめた）:

| # | 結果 |
|---|---|
| 1 | レシピが空のときは保存を押せない（今までどおり）。保存ボタンの上の「保存できない理由」の確認として受けた |
| 2 | OK（今までどおり） |
| 3 | `/combos/new?copyFrom=999999` で「コンボ新規登録」の見出しと「コンボの読み込みに失敗しました: コンボが見つかりません」が出た。**今までどおり**（旧 `ComboEditorPage` も、読み込み中 ・失敗の見出しは編集なら「コンボ編集」、それ以外は「コンボ新規登録」） |
| 4 | OK（今までどおり） |
| 5 | **別ブラウザでは競合のダイアログが出た。同じブラウザの別タブでは出なかった** |

- **手順 5 の書き方は誤りだった**（「別のタブで」と書いたが、同じブラウザの別タブでは競合にならない）。別ブラウザで確かめるのが正しい。
- **同じブラウザで出ないのは M56-01 の前からの動き**と考えている（推測・コードを読んだ範囲）。タブへ戻ったときに詳細を取り直し、`initial` の版が新しくなるため、PATCH が新しい版で通る。フォームの入力は最初の値のまま残るので、**他のタブの変更を黙って上書きしうる**。M56-01 は取得を `ComboEditorLoader` へ移しただけで、取り直しの動きは変えていない。データの消失の型なので、本サブでは直さず、設計伝達レポート §4-3 に followup の原稿（`combo-editor-refetch-on-focus-bypasses-version-conflict`）として書いた。

## 10. レビュー ・取り込み

- レビュー報告 `docs/progress/m56-01-review.md`（fresh subagent。fork ではない）。**高 3 / 中 3 / 低 4 ＝ 全 10 件。採用 9 / 不採用 1（低-2）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`b72b48f`）: 高-1 `SaveWarningConfirmDialog` の prop を `onProceed` へ改名 ・doc を出口の形へ ・`leaveAfterPartialFailure` の注記 ／ 高-2 2 つのフォームのテストを両方新規にし、理由の id を `if` なしで確かめる ／ 中-1 ダイアログの id を 2 つの範囲で開いて比べるテスト（§6 の (2b)）／ 中-2 出口の表に［留まる］の行 ／ 低-1 inline の［進む］は遷移へ落とさない ／ 低-3 トーストが先であることを見る ／ 低-4 接頭辞を `ce-r3` の形へ。中-3 は本報告の §6 ・§7 を逐語の形へ直した。高-3 は E2E 全数 ・常設の検査 ・索引行 ・設計伝達レポートで埋めた（開発者の手動確認は §9 のとおり開発者の手番）。
- 不採用の低-2（［留まる］で控えた応答を戻していない）は、今は無害で、［留まる］の inline の扱いと一緒に `M56-02` で決める（設計伝達レポート §4-2）。
- 設計伝達レポート: `docs/handover/design-reports/20261111-m56-01-design-exceptions.md`（§2 は 0 件 ・§6 の CHANGE は不要の見込み）。

## 11. 記録

- `docs/progress/progress-log.md` の末尾へ索引行を足した（本報告の確定と同じコミット）。
- コミット: 本体 `d43e691` ／ テスト ＋ 修正 `c8fea92` ／ 検査の指摘 `61a5a77` ／ 草稿 `733b765` ／ 取り込み `b72b48f` ／ レビュー ・設計伝達レポート `cb2c63a` ／ 本報告の確定と索引行（その次のコミット）。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（画面の振る舞いは変えていない）。部品の在り処が設計書に書かれていて失効するかは、設計伝達レポート §6 に書く。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告の確定と同じコミット）。設計伝達レポートは**作成済み**（`cb2c63a`）。完了報告を入力に取る 3 本は、本報告と索引行を書いた後に回し直した（§7.1 の値）。
