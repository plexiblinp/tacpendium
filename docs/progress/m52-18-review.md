# M52-18 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M52-18-split-combo-editor.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-18-review-checklist.md` v1.0.0 |
| 対象 | 着手基点 `09731da` ／ 段 0 `2bfccf4` ／ 段 1 `393acdf` ／ 完了報告 `4373f90`（ブランチ `claude/gracious-curie-usqo0d`） |
| 作成 | 品質レビュー担当（Claude Code）/ 2026-11-08 |

---

## 総評

分割そのものの質は高い。基点の `ComboEditor.tsx` の行を正規化して突き合わせると、分けた 25 ファイルに無い行は閉包を引数へ置き換えた行（`buildCreatePayload()` → `buildCreatePayload(c)`、`runCreate()` → `flow.runCreate()` 等）と、完了報告 §5.4 が挙げた 6 か所の注記の書き換えだけだった。書き順を保ったまま移したことはコードで確かめられる。段 0 の golden は段 1 で 1 バイトも変わっていない（`git diff --stat 2bfccf4 393acdf -- …/testdata …/ComboEditor.golden.test.tsx` が空）。className ・testid ・`t("…")` の多重集合も、レビュー側で計算し直して差 0（21 ／ 7 ／ 54）だった。
**指摘は 2 系統ある。** (1) 移したコメントのうち 1 か所（`ComboEditorSaveRow.tsx` の「ルートが space-y-4」）は、移った先のファイルで読むと指す先を誤る。(2) 段 (ii) の常設の検査の出力と、`progress-log.md` の索引行と、設計伝達レポートがまだ無い。(2) は Phase D で埋める予定の欄（§11.3 が空）なので、完了の判定までに埋まっていればよい。

## 設計準拠性レビュー結果

| # | 観点（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1 | §3.3-2 の今の数が報告にある | ◎ | `scc` 242 / 1,899 / 1,286（RESEARCH-02 と一致）、関数 ・部品の表、`611c253..HEAD` で対象のファイルが変わっていないこと |
| 2 | golden の形（§5.2-1）・必須の観点 | ○ | 76 本（シナリオ 75 ＋ 集合の一致 1）。本物の子 ・`PhysicalInputProvider` ・`NavigationGuardProvider` ・`BrowserRouter` ・`@/lib/i18n`（en 6 本）を使い、`location.state` から入るシナリオ、競合 ・重複 ・離脱ガード ・物理キーボードの通しもある。**ただし「差し替えるのは fetch だけ」という記述は実装と合わない**（設計準拠性以外 §2・推奨修正 中-1） |
| 3 | 期待値を変える前の実装で作り、3 回とも緑 ・警告 0 | ◎ | 段 0 のコミット `2bfccf4` は test と json の 2 ファイルだけ（prod に触れていない）。レビュー側でも `vitest run src/features/combo/components/ComboEditor` を回して EXIT=0 ・8 ファイル ・467 本 passed ・`warning|not wrapped in act` は 0 行 |
| 4 | 段 1 の前に呼ぶ順の入れ替え（元の順 ・親が決める順）・素通りしたら入力を足す | ◎ | 14 本。素通りした #1 ・#3 は入力を足して赤にし（`punish-not-pc-hit-type-and-invalid` ・`punish-adopt-with-linked-setup-and-warnings`）、残りの緑 6 本はどれも「原理的に観測できない」理由を書いている（`E-872`）。#11〜#13 は分けた後に親が決める順 |
| 5 | 段 0 の直後に行のカバレッジを測り、処遇の表が全件 | ◎ | 初版の直後に測って 44 腕 → 足して 21 腕。残りの 21 腕と 1 関数にすべて処遇と理由がある |
| 6 | §4.3 の表（export ・注記 ・数 ・識別子 ・多重集合 ・golden の差 0） | ○ | `export` は 3 つとも名前と型が同じ（定数は `export { … } from` で再 export し、リテラルの型を保つ）。`check-code-doc-refs.sh` はレビュー側でも EXIT=0 で、`--dump` は 831 行（報告の前の値と同じ行数）。**注記の読み合わせに 1 件漏れがある**（推奨修正 高-1） |
| 7 | 入口のパス不変 ・TSDoc に識別子なし ・書き順を変えずに移した | ○ | 入口のパスは同じ。3 本の既存テストと `ComboEditorPage` の import はそのまま通る。新しい TSDoc に文書 ID は無い。`ComboEditorFieldsPanel` だけ TSDoc（`/** */`）が無く、移した行のコメントだけが付いている（低-2） |
| 8 | §5.2-8 の目安から外れる | ◎ | 最大は `ComboEditor` 145 行、自身の複雑度の最大は `initialBasic` 23。途中で 2 回目安を超え（作成の流れ 170 行 ・入口 152 行）、どちらも §5.2-10 のとおり分けて直したことを報告に書いている |
| 9 | §4.4 の破壊確認 | ◎ | 親が決める順 ・フックの分岐 ・切り出した関数の分岐の 3 本で赤 75 ／ 8 ／ 2。`build-errs` は 0 で、差の抜粋と、戻した後の `git status --short`（空）がある |
| 10 | §9.4-1 の決定どおり（Plan の承認の引用） | ◎ | 「(a) 新しいファイル（推奨）」を引用している。置き場も (a) どおり |
| 11 | 範囲の外を変えていない（§2.2 ・`D-838`） | ◎ | `features/combo/` の外で変わったのは `lib/theme-color-map.ts` の `where` 1 行だけ（§2.3 で許されている。`hover:bg-secondary/80` は今 `SaveWarningConfirmDialog.tsx` と `ModifiersEditor.tsx` にだけ在ることを確かめた）。`internal/` ・`cmd/` ・`migrations/` ・ロケール ・`package.json` ・lockfile ・CI ・`docs/design/` ・`docs/handover/` の `git diff --stat 09731da` は空 |
| 12 | `E-225`（新しく足したファイルの deletions） | ◎ | `git diff --stat 09731da` で deletions を持つのは既存の 4 本（入口 ・`editorTabs.ts` ・`schema.ts` ・`theme-color-map.ts`）だけ。新しい 26 本は `+` だけ |
| 13 | 段 (ii) の全数（rules-work-map §2.2 ・§2.4） | △ | Go（`go test -count=1 ./...` と `make test-go-debug`。EXIT=0 ・FAIL 0）・Vitest（EXIT=0 ・308 ファイル ・4,500 本）・E2E 全数（EXIT=0 ・595 passed ・`✘` 0）・`pnpm build` ・`lint` ・`typecheck:e2e` はある。**常設の検査（`check-artifact-integrity.sh` を 1 本目に置く全数）の出力が無い**（§7 は「§11.3」を指すが、§11.3 は「〔Phase D の後に埋める〕」のまま）。推奨修正 高-2 |
| 14 | 設計伝達レポート §1 の常設の golden の行の原稿 ・`progress-log.md` の索引行 | × | どちらも未作成（`docs/handover/design-reports/` に M52-18 の報告は無い。`check-progress-log-index.sh` は EXIT=1「作業 ID `m52-18` が progress-log.md に現れない」）。Phase D の作業なので手順の欠陥ではないが、完了の条件には足りていない。推奨修正 高-2 |

### 参考: レビュー側で回したもの（作業ツリーは変えていない）

```bash
cd web && pnpm exec vitest run src/features/combo/components/ComboEditor   # EXIT=0  Test Files 8 passed (8) / Tests 467 passed (467)
bash scripts/check-code-doc-refs.sh             # EXIT=0  「どの種類もベースラインから増えていない」
bash scripts/check-code-doc-refs.sh --dump      # EXIT=0  831 行
bash scripts/check-artifact-integrity.sh        # EXIT=0  違反なし
bash scripts/check-import-order.sh              # EXIT=0  違反なし
bash scripts/check-ui-japanese-literals.sh      # EXIT=0  違反なし
bash scripts/check-enum-sync.sh                 # EXIT=0  ベースラインどおり
bash scripts/check-browser-storage-keys.sh      # EXIT=0  違反なし
bash scripts/check-doc-inventory.sh             # EXIT=0  型に無いファイルなし
bash scripts/check-stop-discipline.sh           # EXIT=0  違反なし
bash scripts/check-progress-log-index.sh        # EXIT=1  m52-18 の索引行が無い（Phase D 待ち）
bash scripts/check-md-emphasis.sh docs/progress/M52-18-completion-report.md   # EXIT=0  検出 0 行
```

多重集合はレビュー側でも計算し直した（基点のファイルと分けた 25 ファイル。式は完了報告 §5.2 のとおり）。className 21 ／ 21、testid 7 ／ 7、`t("…")` 54 ／ 54 で、`diff` はどれも差 0。
**不明: `--dump` の前後の `diff` を自分では取れなかった。** `git archive 2bfccf4` を scratchpad に展開して回したところ、スクリプトが「git リポジトリ内で実行してください」で止まった。作業ツリーを基点へ戻す確かめ方は取っていない。確かめたのは行数が同じ（831）ことまでである。

## 設計準拠性以外の指摘事項

1. **移したコメントが、移った先で指す先を誤る（`ComboEditorSaveRow.tsx` 54〜57 行）。** 「★理由が無いときは箱ごと隠す——**ルートが space-y-4 である**ため、空の箱が残ると保存ボタン行の上に 1 行ぶんの余白が増える」。基点ではこの「ルート」は同じ部品の `<div className="space-y-4">` だった。移った先の `ComboEditorSaveRow` のルートはフラグメントで、`space-y-4` を持つのは呼び手の `ComboEditor.tsx` 101 行である。今の振る舞いは正しい（フラグメントなので 2 つの子は `ComboEditor` のルートの子になる）。しかし、このファイルだけを読むと、この 1 文は偽になる。**しかも、この部品がフラグメントを返さなければならない理由は、この 1 文にしか書かれていない。** 後の人が `<div>` で包むと余白が変わり、golden は className を持たないので赤にならない。製造は同じ型の 5 か所（「上の 4 つの useState」「本ファイルは」「本コンポーネントの」等）を同じ手番で直している。この 1 か所は、§5.4 の「全 37 件を読んだ」から漏れている。
2. **golden の冒頭のコメントと完了報告が「差し替えるのは API の層（fetch）だけ」と書くが、実装は `sonner` も差し替えている。** `ComboEditor.golden.test.tsx` 25 行の「★差し替えるのは API の層(グローバルの fetch)だけである」と、完了報告 §1 ・§3.1 の「差し替えるのは `fetch` だけ」。実装は 57 行で `vi.mock("sonner", …)` によりトーストを記録係へ差し替え、`window.scrollTo` を `vi.spyOn` し、`window.location` を Proxy（`reload` を記録）に置き換えている。どれも「外へ出したものの記録」として妥当な置き換えで、子の部品とフックが本物であるという主旨は崩れていない。しかし文字どおりには偽で、後続の TS の波（`M52-19`〜`21`）がこのヘッダと報告の文をそのまま写す前提になる。
3. **`createComboEditorSaveFlow` の `const flow = {} as SaveFlow` ＋ `Object.assign` は、型検査の穴になる**（`comboEditorSaveFlow.ts` 105〜115 行）。`as` で空のオブジェクトを `SaveFlow` と断言しているため、どこかの `create…` が `SaveFlow` のメンバーを 1 つ返し忘れても `tsc` は通る（`Object.assign` の戻りの型は断言済みの `flow` との交差になる）。そのときは、イベントの時点で `flow.handleError is not a function` になって初めて分かる。今の 17 メンバーはすべてそろっている（6 つの `create…` の戻りを突き合わせた）。直す案: 段の戻りを `const stages: SaveFlow = { ...createSaveEntry(c, flow), …, ...createSaveErrorHandlers(c, flow) }; Object.assign(flow, stages);` のように一度 `SaveFlow` 型の変数へ受けると、欠けたメンバーを `tsc` が拾う。循環の参照（`flow.` 経由で呼ぶ形）はそのまま保てる。
4. **展開（spread）による受け渡しは、キーが衝突しても黙って後勝ちになる。** `createComboEditorSaveFlow({ mode, initial, navigate, t, ...punish, ...form, ...guard, ...save, ...starter })`、`useComboEditorStarter({ mode, initial, ...form, ...punish })`、`<ComboEditorDialogs {...save} {...flow} {...characterChange} />`、`<ComboEditorRecipePanel {...form} …/>`、`<ComboEditorSaveRow {...save} …/>`。今は衝突するキーが無い（各フックの戻りのキーを突き合わせた。`punish.punishLockedLead` と `form.lockedLead` のように、名前で分けてある）。しかし、たとえばフックの戻りに `mode` や `initial` を足すと、先に書いた値を後の展開が上書きし、型検査も golden もそれを拾わない。今すぐ直す必要は無いが、注記を 1 行置くか、`SaveFlowContext` を組む所だけでも明示の列挙にする価値がある。
5. **`ComboEditorFieldsPanel` に TSDoc が無い**（移した `//` のコメントだけ）。指示書 §4.2 は「切り出した部品 ・フックに TSDoc」と書く。ほかの 5 つの部品と 8 つのフックには `/** */` がある。あわせて、同じファイルの JSX の字下げが `return (` の中で 1 段浅い（`<div` が `return` と同じ列）。`ComboEditorTabList` は子が 1 つ（コメントと `<div>`）なのにフラグメントで包んでいる。どれも体裁の範囲。
6. **`comboEditorForm.ts` 184 行「★characterId は入れない(呼び出し側のコメントを参照)」。** 基点では呼び出し側が同じファイルにあった。今の呼び出しは 2 ファイルに 5 か所あり（`useComboEditorDirtyGuard.ts` に 3 つ、`comboEditorSaveCompletion.ts` に 2 つ）、理由のコメントを持つのは `useComboEditorDirtyGuard.ts` 41〜44 行だけである。誤りではないが、指 1 本で辿れる形（`useComboEditorDirtyGuard` の名を添える）にするとよい。
7. **`useComboEditorRealtimeDuplicate.ts` 13 行「依存は元の並びのまま」。** 「元」は分割の前の実装を指す。分割の履歴を知らない読み手には意味が取れなくなる。依存の配列を `src` でなく個々の値にしている理由（`useMemo` の作り直しの粒度を元と同じにする）を、その形で書くとよい。
8. **完了報告 §7 の「逐語」**（`E-125`）。コマンドの後ろに `# EXIT=0` と件数を注記した形で、出力の行そのものを貼ったのは Vitest と E2E の要約行だけである（Go は `grep -c` の件数だけ）。rules-work-map §2.4 が求める「`EXIT=` と失敗件数」は全コマンドにあるので確かめられる範囲だが、指示書 §7.2 の文言（出力を逐語で貼る）より緩い。
9. **規模**（参考）。期待値 `combo-editor.golden.json` は 88,811 行 ・6.6 MB（`M52-17` の 2.4 倍）。意図して振る舞いを変えるサブがこの期待値を更新したとき、差分は人の目で追いにくい。報告は `css-hidden` の刈り込み（§3.1）でこれでも縮めたと書いている。物理入力のシナリオは本物の時計（同時押しの窓 90 ms ・デバウンス 300 ms → 350 ms 待ち）に依る。3 回とも緑だが、CI の負荷が高い日に揺れる余地は残る（撤退条件 1 の監視の対象）。
10. **`SaveFlowContext` は 30 を超えるメンバーを持つ袋になった**（参考）。閉包が持っていた依存を引数へ出したので当然の結果であり、§5.2-8 の目安とも関係しない。ただし「保存の流れの中で、どの段がどの値を読むか」は、各 `create…` の分割代入を読まないと分からない。将来、段を足す人のために、段ごとの読む値を `Pick<SaveFlowContext, …>` で型に表す余地がある。

セキュリティ ・依存 ・ライセンス: 新しい依存は無い（`@vitest/coverage-v8` は `M52-16` が入れたもの）。ブラウザストレージの新しいキーは無い（golden の中で既存のキーボードの割当のキーへ書くだけ）。`console.log` は無い。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - **高-1**: `web/src/features/combo/components/ComboEditorSaveRow.tsx` 54〜57 行の「ルートが space-y-4 であるため」を、移った先で正しく読める形へ直す（例＝「呼び手（`ComboEditor`）のルートが space-y-4 であり、本部品はフラグメントを返してその子に並ぶため」）。**この部品がフラグメントを返さなければならないことも、同じ文で読めるようにする**（設計準拠性以外 §1）。コメントだけの変更なので golden ・多重集合には影響しない。ただし直した後に `check-code-doc-refs.sh --dump` を回し直すこと（直した文に文書 ID を入れないこと）。
  - **高-2**: Phase D の 3 点を完了の判定までに埋める。(a) 完了報告 §11.3 に、常設の検査の全数（`check-artifact-integrity.sh` を 1 本目に）の `EXIT=` と結果を貼る。(b) `progress-log.md` へ索引行を足し、`check-progress-log-index.sh` を回し直して EXIT=0 を貼る。(c) 設計伝達レポートを作る（§1 に `M52-overview` §6 の常設の golden の表の行の原稿と、観測できない入れ替え 6 本〔§3.3 の #4 ・#5 ・#6 ・#8 ・#10 ・#14〕の注記を書く）。チェックリスト §3 の 2 項目と rules-work-map §2.4 の要件である。
- 中（M53着手と並行可）:
  - **中-1**: golden のヘッダ（25〜28 行）と完了報告 §1 ・§3.1 の「差し替えるのは fetch だけ」を、実装どおりに直す（例＝「差し替えるのは API の層（fetch）と、外へ出したものを記録する受け口（`sonner` ・`window.scrollTo` ・`location.reload`）だけ」）。設計伝達レポート §1 の常設の golden の行の原稿にも同じ形で書く。後続の TS の波がこの文を写すため。
  - **中-2**: `createComboEditorSaveFlow` の `{} as SaveFlow` を、欠けたメンバーを `tsc` が拾える形にする（設計準拠性以外 §3 の案）。振る舞いは変わらない。
- 低（将来対応）:
  - **低-1**: 展開による受け渡しのキーの衝突について、注記を置くか明示の列挙にする（§4）。
  - **低-2**: `ComboEditorFieldsPanel` に TSDoc を付け、字下げを直す。`ComboEditorTabList` の不要なフラグメントを外す（§5）。
  - **低-3**: `comboEditorForm.ts` 184 行の「呼び出し側」と、`useComboEditorRealtimeDuplicate.ts` 13 行の「元の並び」を、分割の後の読み手に通じる形へ直す（§6 ・§7）。
  - **低-4**: 完了報告 §7 の出力を、要約の注記ではなく出力の行で貼る（§8）。

## 良かった点

- **書き順を変えずに移したことが、コードの上で確かめられる。** 基点の行の範囲をスクリプトで切り出したため、正規化した行の差に残ったのは、閉包を引数へ置き換えた行と、意図して直した注記だけだった。手で写し直していれば、レビューで 1,400 行を目で突き合わせる必要があった。
- **呼ぶ順の入れ替えが素通りしたとき、緑で止めずに「重なる入力」を実測で探して足した**（#1 ・#3）。残った緑 6 本も「観測できない」理由を 1 本ずつ書いている。`M52-overview` §4-10 ・§4-11 の手順をそのまま踏んでいる。
- **`SaveWarningConfirmDialog` の分岐の数が 1 つ増えることを、隠さずに書いた**（§5.1 の注。合計の複雑度 242 → 243）。条件を親に残すと `!pendingNavigateTo` の腕が死ぬ、という理由まで添えてある。`""` の遷移先（`returnTo` が空文字のとき）でも、基点の `{pendingNavigateTo && …}` と新しい `if (!pendingNavigateTo) return null` は同じく何も描かない。
- **effect の呼ぶ順を保つことを、切れ目の制約として先に置いた**（既定キャラの採り直し → タブを戻す → 固定の手の事前入力 → 要求 → ヒット種別 → 重複検知）。フックの呼び出しの並びをそのとおりに組んでおり、`useState` ・`useMutation` の位置の移動は外から観測できない範囲に収まっている。
- **コミット本文の誤り（「注記 4 か所」）を、完了報告で自分から訂正した**（§5.4 の末尾）。
- 途中で目安を 2 回超えたことと、その直し方（§5.2-10 の「state ごと別へ」）を書いた。Plan に無かった 1 点（`comboEditorTrashCheck.ts`）も明示している。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- `make e2e` と `pnpm build` は回していない（依頼の範囲どおり）。E2E 全数 ・ビルドは完了報告の記録による。
- `--dump` の前後の `diff` は、作業ツリーを基点へ戻さない方法では取れなかった（上の「不明」）。行数の一致までを確かめた。
- 作業ツリーは書き換えていない。scratchpad に基点の写しを置いただけである。

## 取り込み結果（自動トリアージ）

製造（`/ipf M52-18` の Phase C）が 2026-11-08 に追記。取り込みのコミット＝`c3a0701`（ソース）。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 `ComboEditorSaveRow.tsx` の「ルートが space-y-4」 | **採用** | 「呼び手(ComboEditor)のルートが space-y-4」へ直し、本部品がフラグメントを返す理由（箱と保存ボタン行が呼び手の直下の兄弟であること）を書き足した。文書の ID は足していない（`--dump` は段 0 の後と差 0 のまま） |
| 高-2 Phase D の 3 点 | **採用** | 常設の検査の全数 ・`progress-log.md` の索引行 ・設計伝達レポート（常設の golden の行の原稿と、観測できない入れ替え 6 本の注記）を Phase D で作り、完了報告 §11.3 に貼った |
| 中-1 「差し替えるのは fetch だけ」 | **採用** | golden の冒頭の注記と完了報告 §1 ・§3.1 を「fetch と、外へ出したものを記録する口（`sonner` の toast ・`window.scrollTo` ・`window.location` の reload）」へ直した。設計伝達レポートの行の原稿も同じ形 |
| 中-2 `{} as SaveFlow` | **採用** | 段の結果を 1 つのオブジェクトにまとめて `satisfies SaveFlow` で型検査にかけてから `Object.assign` する形にした（振る舞いは不変） |
| 低-1 展開による受け渡しのキーの衝突 | 不採用 | 今の受け渡しに衝突は無い（レビューの確認と同じ）。明示の列挙にすると入口が 150 行を超え、§5.2-8 の目安から外れる。設計伝達レポート §4 の候補 |
| 低-2 `ComboEditorFieldsPanel` の TSDoc ・字下げ ／ `ComboEditorTabList` のフラグメント | **一部採用** | TSDoc を足し、返り値の JSX の字下げを直した。`ComboEditorTabList` のフラグメントは DOM に出ず振る舞いに影響しないため残した |
| 低-3 「呼び出し側」「元の並び」 | **採用** | 「呼び出し側＝useComboEditorDirtyGuard の基準値のコメント」・「依存は buildRealtimeCheckInput が読む値」へ直した |
| 低-4 §7 の出力 | **採用** | 取り込みの後の段 (ii) の記録（完了報告 §11.2）は、出力ファイルから `grep` した行を逐語で貼った |

**「高」の不採用は 0 件。** 不明（`--dump` の前後の diff）＝製造の側では段 0 の後（`dump-s0`）と段 1 の後（`dump-s1`）と取り込みの後をどれもリポジトリの中で取り、`diff` が空であることを確かめている（完了報告 §5.2 #7）。
