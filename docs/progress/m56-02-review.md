# M56-02 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `git diff 6cab1ef..HEAD`（`claude/dazzling-heisenberg-dwk4z7`。HEAD＝`59e2ccb`） |
| 指示書 ・チェックリスト | `docs/instructions/M56-02-inline-edit-in-combo-list.md` v1.0.0 ／ `docs/instructions/reviews/M56-02-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M56-02-completion-report.md` |
| レビュー担当 | 品質レビュー担当（Claude Code）/ 2026-11-14 |

## 総評

全体の作りは筋がよい。確かめは一覧（呼び手）が持ち、フォームは `onDirtyChange` で知らせるだけ。閉じる合図には `location.key` ではなく一覧の状態の値を使い、番人の `go(-1)` と取り違えない。［破棄して移る］では番人が下りるのを待ってから移る。これらはどれも理由つきで決めてあり、E2E の `history.length` で実際に確かめてもある。`placeholderData` はコンボ一覧の表の呼び出しにしか当てておらず、`exit=page` の golden も差 0 である。
**ただし最重要ゲート (1) に 1 件の穴がある。** 一覧の画面にある 2 つの遷移は、離脱ガードの 4 経路のどれも通らない素の `navigate()` である。1 つは選択モードの［比較］、もう 1 つはセットプレイのツリーの項目である。直しかけのまま押すと、確かめなしに入力が消える（高-1）。
**決定 C にも 1 件の穴がある。** 警告の確認を経た保存（［フォームを閉じる］／［フォームに留まる］）では、札とフォーカスがまず出ない（高-2）。
ゲート (2)（［留まる］の後の再保存で 2 件目 ・409 にならない）と (3)（`exit=page` ・golden の差 0）は、コード上は満たしている。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| 決定 A（切り替えの既定は切 ・コンボ一覧だけ） | ◎ | `ComboTable.inlineEdit` は省略可で、渡すのは `ComboListPage` だけである（`MyComboPage` ・`GameUpdateCombosPage` は渡さない）。テストは「既定は切」の 1 本 |
| 決定 B（1 行だけ ・確かめ） | △ | 次の操作はどれも `request` を通っている。別の行 ・口で閉じる ・キャンセル ・404 の［一覧へ］・絞り込み ・並べ替え ・キャラ ・クリア ・ページ ・件数 ・削除。画面を離れるリンク（ヘッダ ・［編集］・［コピー］・新規登録）・戻る ・再読込は離脱ガードが止める。**ただし［比較］とセットプレイのツリーの項目は、どちらでも止まらない**（高-1）。行のステータスの変更も確かめを通らず、自分自身との 409 を起こす（中-1） |
| 離脱ガードとの組み合わせ（§9.4-1） | ○ | 判定に使うのは `isOnNavigationGuardSentinel()`（読むだけ）だけで、番人を積む ・下ろす動きには触れていない。決定の形どおりである。`popstate` を待つ順序の理由もコメントと E2E に残してある。打ち切りの 500ms は推測と明記してある（低-2） |
| 決定 C（保存の後） | △ | 通常の保存は、行を閉じる → 取り直し → 口へフォーカス ・札、外れたら上の札（§9.4-2）、で正しい。**警告の確認を経た保存では `since` が既に取り直しの後の時刻になっており、判定が来ない**（高-2） |
| §4.3-2 競合の［読み込み直す］（規則 8） | ◎ | 変えていない（N-3） |
| §4.3-3 ［留まる］ | ○ | `stayAfterWarning` が `onSaved(…, { keepOpen: true })` を呼ぶ。一覧は `key={combo.id}` で新しい id のフォームを作り直す。破壊確認 (2) で赤が出ることも見てある。高-2 と重なる一点（外れたときの扱い）を除いて正しい |
| §4.3-4 タブの移動 | ◎ | inline のときは `rootRef.scrollIntoView({block:"start"})` を使い、page は今のまま |
| 決定 D ・§4.4 | ○ | 削除の `onSuccess` で `page-1`（replace）。範囲の外の扱い（1 ページ目）は変えていない。`useDeleteCombo` の `onSuccess` は invalidate を await しない。そのため寄せの effect より先に `setPage(page-1)` が走る。順序は成り立っている |
| §9.4-3 ちらつき | ◎ | `keepPreviousPage` の既定は切。当てているのは一覧の表の呼び出しだけで、書き出しの全件取得 ・マイコンボ ・影響コンボ ・比較の追加は既定のまま。placeholder の間は範囲の外の判定をしない。共有の queryKey でも `placeholderData` は observer ごとの設定なので、ほかの画面へは効かない |
| §4.5 台帳 #6 | ◎ | 1 文の追記だけ。`check-browser-storage-keys.sh` EXIT=0（本レビューで実行） |
| §4.6 破壊確認 | ◎ | 3 つ ＋ 追加 1 つ（番人の待ち）。E2E で赤を出し、戻した後の `git status --short` も貼ってある |
| 変えてはならない面（§2.2） | ◎ | `internal/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`package.json` に差は無い（報告 §8。`git diff --stat` で確認） |
| 新規ファイルの deletions（`E-225`） | ◎ | 新規 4 本はどれも `+` だけ。消えた行は既存のファイルの書き換えの分だけである（`ComboTable.tsx` は `Fragment` で包み直した字下げ） |
| 段 (ii)（rules-work-map §1 ・§2.4） | ○ | 基準値（Go debug ・Vitest 319/4679 ・E2E 609）は編集の前に取ってある。1 回目は E2E で 1 件赤（本サブ起因の幅のはみ出し）だったが、`4203f07` で直した。2 回目は Vitest EXIT=0 320/4705、E2E EXIT=0 612 ・✘ 0。Go（debug ・nodebug）は 1 回目の値で、`4203f07` は TSX の 1 ファイルだけなので妥当。常設の検査は 22 本で、`check-progress-log-index.sh` だけ EXIT=1（Phase D 待ち。前置きどおり） |
| 開発者の手動確認（§7.1-4） | 不明 | 報告 §9 は「開発者の手番（未実施）」。チェックリスト §6 は「無い」を重大としている。完了承認の前に (a)〜(d) の結果が要る |

## 設計準拠性以外の指摘事項

- **規約**: import 順は `check-import-order.sh` が EXIT=0（本レビューで実行）。`any` は使っていない。i18n は 5 言語に揃っている。`console.log` は無い。
- **命名**: `keepPreviousPage`・`InlineEditToggle`・`INLINE_EDIT_TOGGLE_ATTR` 等は意図が読める（§9.2 の推測の範囲）。
- **a11y**: アイコンだけの口に `aria-label` ・`title` ・`aria-expanded` を付けてある。編集の領域は名前つきの `<section>`。表には `aria-busy` を付けてある。よい。
- **セキュリティ**: 新しいストレージのキーも API も足していない。問題は無い。

## 推奨修正（優先度別）

### 高（M56完了前に修正必須）

- **高-1 一覧の画面に、離脱ガードの 4 経路のどれも通らない素の `navigate()` が 2 つある。直しかけの入力が確かめなしに消える（ゲート (1)）。**
  - 該当箇所: `web/src/pages/ComboListPage.tsx:233`（`handleCompare` → `navigate("/compare?ids=…")`）／ `web/src/features/combo/components/SetupTreeRow.tsx:43`（`SetupTreeItems.handleClick` → `navigate("/setups/…")`。`ComboTable` も `ComboCard` も `onSetupClick` を渡していない）。
  - 失敗の筋書き: 行 A を開いて直しかける。そのまま選択モードで 2 件を選んで［比較］を押すか、セットプレイを持つ行のツリーを開いて項目を押す。すると `/compare` ／ `/setups/:id` へ移ってフォームがアンマウントされ、確かめは出ない。離脱ガードはリンクのクリック ・`popstate` ・`beforeunload` ・`requestLeave*` しか見ないため、`navigate()` は素通りする（`NavigationGuardProvider.tsx` の 4 経路の注記）。しかも番人の上で push するので、後始末の `onSentinelEntry()` は偽になり、番人が履歴に残る（戻るが 1 回空振りする）。
  - 本サブより前には、一覧に dirty な面が無かったので実害は無かった。**inline の編集を足したことで生まれた経路**である。
  - 直し方の案: 2 つとも `useRequestLeave().leaveTo(...)` を通す（`SetupTreeItems` は一覧からだけ `onSetupClick` を渡す形でもよい）。あわせて、直しかけで［比較］／ツリーの項目を押すと確かめが出るテストを足す。
- **高-2 警告の確認を経た保存（［フォームを閉じる］も［フォームに留まる］も）では、札とフォーカス（決定 C）がまず出ない。** ［留まる］で id が変わり、その行が今のページから外れたときは、フォームが黙って消える。
  - 該当箇所: `web/src/features/combo/hooks/useInlineComboEdit.ts:141` ・`:147`（`since: dataUpdatedAt`）と `:170`（`dataUpdatedAt <= savedNotice.since` なら待つ）。
  - 理由: 保存の mutation の `onSuccess` は `combos.all` を invalidate して、すぐ警告の確認を出す（`comboEditorSaveCompletion.ts` の `pendingSavedRef`）。利用者がダイアログを読んで押すころには、一覧の取り直しは済んで再描画も終わっている。`createComboEditorSaveFlow` は描画ごとに作り直されるので、押した時点の `exit.onSaved` は最新の `handleSaved` であり、`dataUpdatedAt` も取り直しの後の値になる。⇒ `since` が既に最新で、`isFetching` も偽になる。それより新しい取得はもう来ないので、`status` は `pending` のまま止まる（札もフォーカスも出ない。関係の無い後の取り直しで、遅れて札が出ることはある）。keepOpen で新しい id の行が外れた場合も、閉じる判定が来ない。`editingId` が今のページに無い id を指したまま、フォームが表から消え、上の札も出ない。
  - テストが見逃した理由: 一覧のテストの偽のフォームは `onSaved` をその場で（取り直しの前に）呼ぶ。`ComboEditor.inline.test.tsx` は一覧を持たない。
  - 直し方の案: `handleSaved` の中で一覧の `refetch()` を待ってから判定する。あるいは `since` を保存の mutation が成功した時点で取る（`onSaved` の引数に載せる等）。警告の経路（`onSaved` が取り直しの後に来る）のテストも足す。
- **高-3 撤回済みの申し送りがコード上に残っている（失効した記述）。**
  - 該当箇所: `web/src/features/combo/hooks/useComboEditorDirtyGuard.ts:80`「同じ画面の中の切り替えを止める形は、一覧の中で使う後続のサブが作る」。
  - 本サブがまさにその形を作った（確かめは `useInlineComboEdit` が持ち、フォームは `onDirtyChange` で知らせる）。にもかかわらず、注記は未来形の申し送りのまま残っている。`comboEditorExit.ts` と `SaveWarningConfirmDialog.tsx` の同型の申し送りは直してあるので、ここだけ取り残された。後任は「まだ無い」と読んで二重に作りうる。直す先は `useInlineComboEdit`（M56-02）である、と書き換える。

### 中（M57着手と並行可）

- **中-1 開いている行のステータスを、行のステータスの欄から変えると、フォームが自分自身と 409 になる。確かめも通らない。**
  - 該当箇所: `web/src/pages/ComboListPage.tsx:198`（`handleStatusChange` は `request` を通らない）。
  - 筋書き: 行 X を開いて直しかける。同じ行の［ステータス］を変えると、`useUpdateMyComboStatus` が `version` 付きで PATCH し、版が進む。フォームの送る版は規則 10 により開いたときの版のままなので、次の保存は 409 になる。競合の［読み込み直す］（規則 8）を選ぶと入力が消える。フォーム自身もステータスの欄（`ComboEditorBasicFields`）を持つので、同じ値の入口が 2 つ並ぶ形でもある。
  - 案: (a) 開いている行のステータスの欄を無効にする ／ (b) `request` を通す ／ (c) 仕様として受け入れ、設計伝達レポートに書く。ユーザー体験に関わるので、開発者の判断を仰ぐ（ハード列）。
- **中-2 確かめの対象の操作のテストに抜けがある。**
  - `ComboListPage.inline-edit.test.tsx` の `ops` にあるのは、ページ ・件数 ・並べ替え ・絞り込み（持続当て）・削除だけである。キャラの切り替え（`CharacterSelector` → `changeFilters`）とクリア（`changeClearFilters`）は配線されているが、テストが無い。指示書 §5「§3.3-4 の操作ごと」を満たすには足す。高-1 の 2 経路と、高-2 の警告の経路も同じく抜けている。

### 低（将来対応）

- **低-1** 削除の順序。直しかけで別の行の［削除］を押すと、［破棄して移る］の後に削除の確認が出る（`ComboListPage.tsx:178`）。削除の確認で［キャンセル］を選んでも、入力は既に捨てた後である。破棄の確かめと削除の確認を 1 つにまとめるか、削除を確定したときに閉じる順序を検討する。
- **低-2** 番人の `popstate` を待つ打ち切りの 500ms（`useInlineComboEdit.ts:109`）。遅れて届いたときは番人が履歴に残る。推測と明記してあり、実測では即時に届く。記録だけでよい。
- **低-3** 取り直しが失敗したとき（`isError`）も、`offPage` の札「並びが変わったため、このページにはありません」を出す（`useInlineComboEdit.ts:171` ／ `ComboListPage.tsx:458`）。理由の文言が事実と合わない。
- **低-4** `lastOneOnPage` を `combosQuery.data?.items.length` から求めている（`ComboListPage.tsx:187`）。placeholder（前のページのデータ）を出している間に削除すると、`page` と `items` のページが食い違う。起きにくい。
- **低-5（質問）** `ComboEditorLoader` は、裏の取り直し（窓へ戻ったときの取得など）が失敗すると `isError` を描き、フォームをアンマウントする。M56-01 で専用画面から移した前からある動きだが、inline では一覧のタブを開いたまま別のタブで消す場面が増える。指示書 §1.3（専用画面の振る舞いを変えない）の範囲として持ち越してよいか、確認したい。

## 良かった点

- 「閉じる合図を `location.key` ではなく値で取る」と「破棄して移るは番人が下りるのを待つ」を、案と理由つきで決めている。後者は Vitest（`MemoryRouter`）では観測できないことに気づき、E2E の `history.length` で破壊確認をした。
- `placeholderData` を既定は切の省略可の設定にして、当て先を 1 か所に絞った。placeholder の間は範囲の外の判定を止める副作用まで押さえてある。
- E2E 全数で出た自分起因の赤（幅 1280 のはみ出し）を基準値との比較で切り分けた。直し方は 3 案から、M44-02 の契約（行の 1 行を保つ）を壊さない案を選んだ。
- 破壊確認を指示の 3 つより 1 つ多く回し、戻した後の `git status --short` まで貼ってある。
- `comboEditorExit.ts` の表 ・`SaveWarningConfirmDialog` の docstring にあった M56-01 の申し送りを、実装に合わせて書き換えている（高-3 の 1 か所を除く）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 高-1 ・高-2 はコードを読んで導いた筋書きで、ブラウザでの再現はしていない。高-2 は「利用者がダイアログを読む時間が一覧の取り直しより長い」という前提に立つ（通常の操作ではそうなる）。
- 本レビューで回したもの:
  - `cd web && pnpm exec vitest run src/pages/ComboListPage.inline-edit.test.tsx src/features/combo/components/ComboEditor.inline.test.tsx` → EXIT=0 ／ `Test Files 2 passed (2)` ／ `Tests 40 passed (40)`
  - `bash scripts/check-browser-storage-keys.sh` → EXIT=0
  - `bash scripts/check-import-order.sh` → EXIT=0
  - E2E は回していない（製造の 2 回目の全数の値を採った）。
- 不明: 開発者の手動確認（§7.1-4 の (a)〜(d)）の結果。報告の時点では未実施で、完了承認の判定はその結果を待つ。

## 取り込み結果（自動トリアージ）

製造担当（`/implement_plan_full` Phase C・2026-11-14）。**指摘 10 件（高 3 ／ 中 2 ／ 低 5）。採用 6 ／ 不採用 4。「高」の不採用は 0 件**（安全弁のエスカレーションは不要）。取り込みのコミットは `732f355`。再レビューの往復は 0 回（上限 2）。

| 指摘 | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 ［比較］・ツリーの項目が確かめを通らない | **採用** | 一覧の確かめ（`useInlineComboEdit.request`）を通す形にした（`useRequestLeave` は離脱ガードの Provider の外で投げるため、Provider を持たない既存の一覧のテスト 2 本を巻き込む。一覧の確かめなら「破棄して移る」で番人が下りるのを待つ処理も共有できる）。`ComboTable` ・`ComboCard` に省略可の `onSetupClick` を足し、一覧だけが渡す（マイコンボ ・影響コンボは今のまま `/setups/:id`）。テスト 2 本（`ops` の［比較］・ツリーの項目）。**破壊確認**: `navigate` を直に呼ぶ形へ戻すと 2 本とも赤（`Tests  2 failed | 26 skipped (28)`）。一覧の画面の中の素の `navigate()` を `grep` で洗い、残りが無いことを確かめた（ヘッダ ・バナー ・書き出し ・絞り込み ・キャラ ・行 ・カードは 0 件） |
| 高-2 警告の確認を経た保存で札 ・フォーカスが出ない | **採用** | `handleSaved` の起点を「届いた時点の時刻」（`Date.now()`）にし、そこで一覧を取り直す（`refetchList`＝`combosQuery.refetch`）。判定はその取り直しの結果で行う。フックの単位のテスト `useInlineComboEdit.test.ts`（新規・3 本）を足した——一覧のテストの偽のフォームでは時間差を作りにくい（実測＝偽のフォームが呼ぶ `onSaved` の起点が古い値になり、旧の作りでも緑のままだった）。**破壊確認**: 起点を `dataUpdatedAt` ・取り直し無し ・`<=` に戻すと 2 本が赤（`expected "vi.fn()" to be called 1 times, but got 0 times`）。一覧のテストにも「警告を経た保存」2 本を足した（流れの回帰の見張り） |
| 高-3 失効した申し送り（`useComboEditorDirtyGuard.ts:80`） | **採用** | 「コンボ一覧では `useInlineComboEdit` が確かめる」へ書き換えた。`grep "後続のサブ\|一覧の中で使う後続"` で同型の残りが無いことを確かめた（当たりは `labels.ts:253` の M51 の別件だけ） |
| 中-1 開いている行のステータスを変えると自分自身と 409 | **不採用（開発者の判断へ）** | 直し方が利用者の体験に関わる（(a) 開いている行の欄を無効にする ／ (b) 確かめを通して閉じる ／ (c) 仕様として受け入れる）＝`roles-and-routing` のハード列。データは失われない（409 は規則 1〜9 で入力を残す。［読み込み直す］を選んだときだけ入力が消える）。**設計伝達レポート §4 に followup の原稿として書く** |
| 中-2 確かめのテストの抜け | **採用** | キャラ（`CharacterSelector` を押すとキャラ 2 を選ぶボタンに差し替え）・クリア ・［比較］・ツリーの項目 ・警告を経た保存 2 本 ・取り直しの失敗 1 本を足した（`ComboListPage.inline-edit.test.tsx` 21 → 28 本） |
| 低-1 削除の確認より先に入力を捨てる | **不採用** | 指示書 §3.3-4 ・§4.2 が削除を確かめの対象に挙げており、確かめの文言（「破棄して移ると、入力した内容は失われます」）どおりの動きである。2 つの確認を 1 つにまとめる形は、確かめの部品を操作ごとに分けることになり、本サブの範囲を超える。設計伝達レポート §4 に記録する |
| 低-2 番人を待つ打ち切りの 500ms | **不採用（記録のみ）** | 指摘のとおり記録だけでよい。推測と明記してあり、E2E で即時に届くことを見ている（`history.length` の検査） |
| 低-3 取り直しの失敗で事実と合わない札 | **採用** | `isError` なら札を出さない（保存できたことはフォームのトーストが伝えている）。テスト（一覧 1 本 ・フック 1 本） |
| 低-4 placeholder の間の `lastOneOnPage` | **採用** | `!isPlaceholder` を条件に足した |
| 低-5（質問）`ComboEditorLoader` の取り直しの失敗でフォームが消える | **不採用（持ち越し）** | M56-01 から在る動きで、指示書 §1.3（専用画面の振る舞いを変えない）の範囲。`ComboEditorLoader` は専用画面と共有しており、変えると専用画面も変わる。設計伝達レポート §4 に記録する |

- 取り込みの後に段 (ii) を回し直す（`rules-work-map` §1.2 の取り込みの行）。値は完了報告 §7.1 の「3 回目」。
