# M56-01 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M56-01-detach-combo-editor-from-page.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M56-01-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M56-01-completion-report.md`（草稿 `733b765` の時点。§7 の E2E 行 ・§7.1 の表 ・§10 ・§11 はプレースホルダ） |
| 差分 | `git diff 2c82524`（`d43e691` ・`c8fea92` ・`61a5a77` ・`733b765`） |
| レビュー担当 | 品質レビュー担当（Claude Code）/ 2026-11-11 |

## 総評

出口（`exit`）・DOM の id の範囲（`DomIdScopeProvider`）・詳細の取得（`ComboEditorLoader`）の 3 つは、どれも「差し替えないときは今の動き」を `ComboEditor` の中に残す形で作られていた。常設の golden 2 本は期待値を 1 行も変えずに緑で、最重要ゲートの (1)〜(3) はコード上で満たしている。開発者が選んだ §9.4-1 (a) ・§9.4-2 (b) の形とも合っている。
指摘は 3 つの領域に集まった。(i) inline の経路で失効する記述がコードに残っている（警告の確認ダイアログの doc と prop 名、テストのコメント）。(ii) 「2 つのフォームで id が重ならない」テストが、実際にはタブ ・パネルの id しか確かめていない。(iii) 完了条件の未了（E2E 全数 ・常設検査の表 ・開発者の手動確認 ・進捗ログ ・設計伝達レポート）。(iii) が埋まるまで完了承認はできない。

### レビュー担当が自分で回したもの（読み取りのみ）

```bash
cd web && pnpm exec vitest run src/features/combo/components/ComboEditor.inline.test.tsx \
  src/features/combo/components/ComboEditor.golden.test.tsx \
  src/features/combo/components/ComboEditorBasicFields.golden.test.tsx \
  src/features/combo/components/ComboEditorLoader.test.tsx; echo EXIT=$?
#  Test Files  4 passed (4)
#       Tests  145 passed (145)      ← 76 ＋ 52 ＋ 13 ＋ 4
# EXIT=0
```

```text
check-artifact-integrity EXIT=0
check-import-order EXIT=0
check-browser-storage-keys EXIT=0
check-code-doc-refs EXIT=0
check-ui-japanese-literals EXIT=0
check-enum-sync EXIT=0
```

- `git diff --stat 2c82524 -- web/src/features/combo/components/testdata/ web/src/features/combo/components/*.golden.test.tsx migrations internal cmd docs/design docs/handover go.mod web/package.json` は空（golden の期待値 ・禁止領域とも無変更）。
- `git diff --numstat 2c82524` で deletions のあるファイルは既存 15 本だけで、新規 5 本（`comboEditorExit.ts` ・`dom-id-scope.tsx` ・`ComboEditorLoader.tsx` ・`ComboEditor.inline.test.tsx` ・`ComboEditorLoader.test.tsx`）の deletions は 0（`E-225` の型の消失は無い）。
- E2E は製造が実行中のため回していない。途中経過（`e2e.txt`）は 357 件が ✓、✘ ・failed ・flaky の行は 0（途中経過であり判定には使わない）。
- 検査を回した後の `git status --short` は空。

## 設計準拠性レビュー結果

| # | 項目（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1-1 | §3.3-1 遷移の全数の数え直し | ◎ | RESEARCH の 7 か所を写さず、9 か所を数え直している（紐付けの一部失敗 ・警告の［進む］が RESEARCH に無い分）。数えたコマンドと対象ファイルも書かれている。レビュー担当の grep（`useLocation` ・`useNavigate` ・`window.location` ・`useParams` ・`useSearchParams`）でも、フォームの木の中に他の依存は見つからなかった |
| 1-2 | 既定の動き ・トーストと確認の順 ・§9.4-2 (b) の粒度 | ○ | `exit` は印 1 つ（`kind`）と `onSaved` ・`onCancel` の 2 callback で、(b) の形。既定は `PAGE_EXIT` で `ComboEditor` の中に残し、トーストは `exitAfterSave` より前に出る（順は旧と同じ）。破壊確認 (3b) で、golden が保存の後の遷移そのものを見ていることも示されている。★ただし inline のときの警告の確認の［留まる］の扱いが決まっていない（中-2） |
| 1-3 | 確定反撃の文脈（§3.3-4） | ○ | page では今のまま `location.state` を読む。inline では読まない（`ignoreLocationState`）。「推測」の明示がコードと報告の両方にある。テストもある |
| 2-1 | §3.3-2 の id の全数 ・`getElementById` ・§9.4-1 (a) | ○ | 指示書の 5 種類に、RESEARCH に無い `pre-save-duplicate-*` 2 つと `document.querySelector` 1 か所を足して直している。範囲の外では今の id を返すので (a) の形。レビュー担当の grep でも、フォームの木の中に固定の id は残っていなかった（`CollapsibleFieldset` ・`ModifierOdVariantFields` ・`SpecialMovePanel` は `useId` 由来）。★テストが確かめているのはタブ ・パネルの id だけ（中-1） |
| 2-2 | 詳細の取得の部品 ・専用画面が使う ・表示が今と同じ | ◎ | `ComboEditorLoader` を作り、専用画面の編集 ・コピーはそれを通る。読み込み中 ・失敗の DOM（`<main class="mx-auto max-w-6xl px-4 py-6"><h1 …/><p …/></main>`）は旧と同じ。`useCombo` を 2 本から 1 本にしたが、キーと `enabled` の条件は同じで、`isLoading` の判定も旧と同じ |
| 3-1 | §5 の表のテスト ・golden 差 0 | ○ | inline 13 本 ・Loader 4 本。golden は差 0（上の実行で 128 件が緑、期待値は無変更）。中-1 の穴がある |
| 3-2 | §4.4 の破壊確認 3 つ ・戻した後の `git status --short` | ○ | (1) ・(2) ・(3) に加えて (3b) まであり、壊す前に型検査を通している点も良い。★ただし出力は件数の要約で、逐語の貼り付けは (2) の 1 行だけ。`git status --short` も「出力なし」と書いただけ（中-3） |
| 3-3 | 開発者の手動確認（§7.1-4） | × | 完了報告 §9 は「まだ（開発者の手番）」。チェックリスト §6 では、無ければ完了承認できない（高-3） |
| 4-1 | 段 (ii) の全数 | △ | Go（`make test-go-debug` EXIT=0 ・FAIL 0）と Vitest（313 ／ 4536 ＝基準値 311 ／ 4519 ＋ 2 ／ 17）は件数の説明がつく。E2E 全数は実行中（報告に埋まるまで承認不可）。§7.1 の常設検査の表は「Phase D の後に埋める」のまま（高-3） |
| 4-2 | 禁止領域 ・設計伝達レポート §4 | △ | `migrations/` ・`internal/` ・`cmd/` ・`docs/design/` ・`followup-backlog.md` は無変更（確かめた）。設計伝達レポートはまだ無い（`docs/handover/design-reports/` に M56-01 のファイルが無い）（高-3） |
| 4-3 | Plan の承認の引用 ・進捗ログの索引行 | △ | §9.4 の 2 点と追加の問いの回答が逐語で引かれている（◎）。`progress-log.md` に M56-01 の行がまだ無い（高-3） |

## 設計準拠性以外の指摘事項

- コーディング規約（`AGENTS.md` §4）: 公開する型 ・関数（`ComboEditorExit` ・`ComboEditorSaved` ・`PAGE_EXIT` ・`toComboEditorSaved` ・`DomIdScopeProvider` ・`scopeDomId` ・`useScopedDomId` ・`ComboEditorLoader`）に doc コメントがある。`any` ・`console.log` ・TODO の放置は無い。import 順の検査は緑。
- ブラウザストレージ（§10.X）: 新しいキーは使っていない（検査も緑）。
- 依存（§6）: 追加 ・固定なし。
- セキュリティ: 外部入力の扱いは変えていない。`findPanel` の `[id="…"]` に入るのは `useId` と定数で、利用者の入力ではない。
- 命名（推測で付けた旨は報告 §3.1 にある）: 高-1 に挙げた `leaveAfterSaveTo`（`SaveWarningConfirmDialog` の prop）と `leaveAfterPartialFailure`（昇格 ・inline でも通る）は、名前が実体と合わなくなっている。

## 推奨修正（優先度別）

- 高（M56完了前に修正必須）:
  - 高-1 inline の経路で失効した記述が残っている。
    - `web/src/features/combo/components/SaveWarningConfirmDialog.tsx` の doc コメント（「警告つきで保存できたとき、遷移する前に警告を見せて、留まるか進むかを選ばせる」）と prop 名 `leaveAfterSaveTo`。`ComboEditor.tsx:219` から渡しているのは `flow.proceedAfterWarning` で、inline では遷移せず `onSaved` を呼ぶ。動きは正しいのでテストは緑のままであり、`M56-02` の担当がこの doc を読んで「［進む］は画面を移る」と前提に置く経路が残る。doc を「［進む］で出口へ進む（page なら移る ／ inline なら onSaved）」の形へ直し、prop 名も実体に合わせる（例＝`onProceed`）。
    - 同型の名前: `SaveFlow.leaveAfterPartialFailure`（`comboEditorSaveFlow.ts`）は、昇格（`via: "promote"`）と inline（画面を離れない）でも通るようになった。少なくとも `comboEditorSaveCompletion.ts` の該当コメント（「素の navigate を書くと…」の節）に、inline では離れないことを 1 行足す。
  - 高-2 テストのコメントが、テストのしていることと食い違っている。`ComboEditor.inline.test.tsx:529` の「保存できない理由(レシピ 0 本)を出すのは新規の側だけ。両方の id を出すため、編集の側も 0 本にはしない。」は文として矛盾しており、実際には理由の段落（`combo-editor-save-blocked-reason`）は新規の側 1 つしか描かれない。⇒ 重複の検査はこの id について空振りしている。さらに `:543` の `if (describedBy)` で、編集の側は何も確かめていない。読む人は「2 つのフォームの理由の id が重ならないことを確かめている」と受け取る。コメントを事実どおりに直すか、両方を 0 本にして実際に確かめる形へ直す（中-1 とまとめて直すとよい）。
  - 高-3 完了条件の未了（完了承認の前に埋める）。
    - 完了報告 §7 の E2E 全数（`EXIT=` と passed ／ failed ／ flaky の件数。基準値 598 passed との説明）。
    - 完了報告 §7.1 の常設検査 22 本の表（コマンドごとの `EXIT=`。完了報告を入力に取る 3 本は書き終えた後に回し直した値）。
    - 開発者の手動確認（指示書 §7.1-4。報告 §9 の 5 項目）の結果。
    - `docs/progress/progress-log.md` への索引行（`AGENTS.md` §8）。
    - 設計伝達レポート（指示書 §7.4。§1 に差し替えの形 ・id の形 ・Loader ・§3.3-1 ・2 の全数、§4 に `M56-02` への注意、§6 は要否）。
    - 完了報告 §10 ・§11、「実施の状態」。
- 中（M57着手と並行可）:
  - 中-1 「2 つのフォームで id が重ならない」テストの網羅が足りない。テストの時点で DOM にあるのはタブ ・パネル（と新規の側の理由の段落）の id だけで、`modifiers-notes`（修飾の編集ダイアログ）・`warning-confirm-title`（警告の確認）・`pre-save-duplicate-body` ・`pre-save-duplicate-caution`（ゴミ箱の重複確認）は、2 つのフォームで同時に描かれた状態では確かめていない。破壊確認 (2) の赤もタブの id の 1 本だけである。コード上は 7 か所とも `useScopedDomId` を通しており正しいが、後で 1 か所が固定の文字列へ戻っても今のテストは緑のままである。⇒ 2 つの `DomIdScopeProvider` の中に `ModifiersEditor` ・`SaveWarningConfirmDialog` ・`PreSaveDuplicateDialog` ・`ComboEditorSaveRow` を開いた状態で描いて id を比べる小さなテストを足すか、2 フォームのテストでダイアログを開く。
  - 中-2 inline の警告の確認の［留まる］が、出口の表に無い。`handleSaveSuccess` は警告つきでも保存を済ませているが、［留まる］を押すと `onSaved` も `onCancel` も呼ばれない（`pendingSavedRef` も残る）。一覧の中で使う呼び手は保存されたことを知る手段が無く、新規ならもう一度保存すると 2 件目ができ、編集なら古い版のまま保存して 409 になりうる。あわせて、inline では警告の確認の文言（「{target}へ移動」）と競合の［一覧へ］の文言が、実際の動き（移らない ・フォームを閉じる）と合わない。本サブでは inline の入口がまだどの画面にも無いので害は出ていない。⇒ `comboEditorExit.ts` の表に［留まる］の行（今は「何も呼ばない」）を足し、設計伝達レポート §4 に `M56-02` で決めることとして書く。
  - 中-3 破壊確認と段 (ii) の出力の貼り方（`E-125`）。§6 の破壊確認は件数の表で、逐語は (2) の 1 行だけである。戻した後の `git status --short` も「4 回とも出力なし」と書いただけである。§7 の `pnpm install` ・`make test-go-debug` の `EXIT=0` も、コマンドの後ろのコメントとして書かれている。⇒ 各回の Vitest の要約行（`Test Files … ／ Tests … failed …`）と `git status --short; echo "EXIT=$?"` の出力をそのまま貼る。
- 低（将来対応）:
  - 低-1 `proceedAfterWarning`（`comboEditorSaveCompletion.ts`）は、inline でも `pendingSavedRef` が null なら `leaveAfterSaveTo(dest)` へ落ち、画面を移る。今は警告の分岐が必ず ref を入れるので届かないが、「inline は画面を移らない」の不変条件を壊しうる落ち先である。inline では移らない側（`onSaved` を `combo: null` で呼ぶ等）へ倒すとよい。
  - 低-2 ［留まる］で `pendingSavedRef` を null に戻していない。次の警告つき保存で上書きされるので今は無害（中-2 とまとめて直すとよい）。
  - 低-3 テスト名「トーストの後に onSaved が呼ばれ」（`ComboEditor.inline.test.tsx:332`）は順を確かめていない（トーストと `onSaved` の両方を見ているだけ）。順を見るなら、記録の列を 1 本にする（golden と同じ線）。
  - 低-4 inline の id が `combo-editor:r3:-combo-editor-tab-basic` のように「combo-editor」を 2 回含み、`:` も入る。`findPanel` は `[id="…"]` で引いているので動くが、後で `#` の選択子で引く人がつまずく。接頭辞は `useId()` だけでもよい（名前の範囲なので軽微）。

## 良かった点

- golden がページではなく `<ComboEditor>` をそのまま描いていることを着手前に確かめ、既定の動きを `ComboEditor` の中に残す案 (A) を選んだ。その判断の根拠が報告 §3.1 に複数案つきで書かれている。
- RESEARCH の数を写さず数え直し、表に無い 2 経路（紐付けの一部失敗 ・警告の［進む］）と、`pre-save-duplicate-*` ・`document.querySelector` を自分で見つけている。
- 破壊確認 (3) で golden が 75 本赤くなった結果に満足せず、(3b) で「保存の後の遷移だけ」を外して、赤が遷移のシナリオに限られることまで示した。golden が何を見ているかの確かめとして筋が良い。
- タブのフックへの接頭辞の渡し方の誤り（Provider の外から context を読んでいた）を、2 フォームのフォーカスのテストで自分で見つけて直し、経緯を報告に残している。
- 範囲の外では今の id を返す設計にしたため、共有部品（`PreSaveDuplicateDialog` ・`ModifiersEditor`）をセットプレイのエディタの側から触らずに済んでいる。
- 「画面を移らない」の判定で、離脱ガードの番人の `go(-1)` を数で区別し、その理由をテストのコメントに書いている。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- E2E 全数は製造が実行中のため、レビュー担当は回していない（`make e2e` はポートが衝突する）。途中経過のファイルは参考として見ただけである。
- 常設検査は §7.3 の 4 本と `check-artifact-integrity.sh` ・`check-enum-sync.sh` の 6 本だけを回した。22 本の全数は製造の §7.1 の表で確かめる。

## 取り込み結果（自動トリアージ）

製造担当（`/implement_plan_full` Phase C）。取り込みのコミットは `b72b48f`。**全 10 件のうち採用 9 ・不採用 1。「高」の不採用は 0 件。再レビューの往復は 0 回（上限 2）。**

| 指摘 | 採否 | 理由 ・したこと |
|---|---|---|
| 高-1 失効した記述（`SaveWarningConfirmDialog` の doc ・prop 名 ／ `leaveAfterPartialFailure`） | 採用 | prop を `onProceed` へ改名し、doc を「［進む］で出口へ進む（page＝遷移 ／ inline＝onSaved）」の形へ直した。`leaveAfterPartialFailure` は名前を残し（呼び手 4 か所）、`comboEditorSaveFlow.ts` の型の doc と `comboEditorSaveCompletion.ts` の注記に、昇格もここを通ることと、inline では離れないことを書いた |
| 高-2 テストのコメントの食い違い ・`if (describedBy)` の空振り | 採用 | 2 つのフォームを両方とも新規（レシピ 0 本）で描き、理由の段落が 2 つあることを `toHaveLength(2)` で確かめたうえで、id の重なりと `aria-describedby` の指す先を `if` なしで確かめる形にした |
| 高-3 完了条件の未了 | 採用 | E2E 全数 ・常設の検査の表 ・§10 ・§11 ・索引行 ・設計伝達レポートを Phase D で埋める。開発者の手動確認は開発者の手番（完了報告 §9 に手順） |
| 中-1 ダイアログの id の網羅 | 採用 | `ModifiersEditor` ・`SaveWarningConfirmDialog` ・`PreSaveDuplicateDialog` を 2 つの `DomIdScopeProvider` の中で開いて描き、id が重ならず、接頭辞の無い id が残らず、`for` ・`aria-labelledby` ・`aria-describedby` の指す先がどれも在ることを見るテストを足した。`ModifiersEditor` の id を固定へ戻すと、このテストが赤になる（完了報告 §6） |
| 中-2 inline の警告の［留まる］・文言 | 採用 | `comboEditorExit.ts` の表に［留まる］の行（page ・inline とも何も呼ばない ・保存できたことが呼び手に伝わらない）を足した。inline のときの扱いと文言（「…へ移動」・［一覧へ］）は一覧の中で使う後続のサブが決めることとして、設計伝達レポート §4 に書く（本サブは振る舞いを変えないサブであり、inline の入口はまだどの画面にも無い） |
| 中-3 出力の貼り方（`E-125`） | 採用 | 完了報告 §6 ・§7 に、各回の Vitest の要約行と `git status --short; echo "EXIT=$?"` の出力をそのまま貼る形へ直す |
| 低-1 inline の［進む］が遷移へ落ちうる | 採用 | inline では応答を控えていなくても遷移へは落とさない形にした（`if (saved) exitAfterSave(…); return;`） |
| 低-2 ［留まる］で `pendingSavedRef` を戻していない | **不採用** | 指摘どおり次の警告つき保存で上書きされ、読むのは［進む］だけなので今は無害。戻すには［留まる］のための口をダイアログへ足すことになるが、［留まる］の inline の扱いそのものが後続のサブの決めごと（中-2）なので、そこで一緒に決める（設計伝達レポート §4 に書く） |
| 低-3 「トーストの後に」の順を確かめていない | 採用 | `onSaved` が呼ばれた時点のトーストの数（1）を控えて確かめる形にした |
| 低-4 inline の id の形 | 採用 | 接頭辞は `useId()` から `:` を外したもの（`ce-r3` の形）にした |
