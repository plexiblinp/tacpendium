# M52-21 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `M52-21`（`web/src/features/punish/components/PunishTree.tsx` を振る舞いを変えずに分ける） |
| 着手基点 | `80477fb0e18e787d6168b1e53d986fa2c3f52d1e` |
| レビュー時の HEAD | `b1fa395`（ブランチ `claude/vigilant-planck-6uieub`） |
| 指示書 ・チェックリスト | `docs/instructions/M52-21-split-punish-tree.md` v1.0.0 ／ `docs/instructions/reviews/M52-21-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M52-21-completion-report.md`（§11 は Phase B 以降に埋める＝未記入で正しい） |
| 作成 | 品質レビュー担当（Claude Code）/ 2026-11-08 |

---

## 総評

段 0（golden）→ 段 1（分割）の順が守られている。golden の期待値は段 1 の後に一度も再生成されていない（`git diff 32fff1b HEAD -- testdata/` は空。段 0 の後に変わったのはテストファイルの import の順の 1 行だけ）。分けたコードを基点と 1 行ずつ突き合わせた。JSX ・分岐の書き順 ・既存のコメントはすべて逐語で移っており、振る舞いが変わった箇所は見つからなかった。className ・`t("…")` ・属性 ・識別子 ・`mutate(` ・`navigate(` ・`toast.*` の多重集合は、レビュー側で再計算しても差 0 だった。golden 単独のカバレッジ（行 100% ・分岐 99.36%）と、3 回連続の緑（49 本 ・警告 0）もレビュー側で再現した。重大（チェックリスト §6）に当たるものは無い。指摘は、完了報告に段 (ii) の常設検査の出力が無いこと（中）と、範囲外のコメントの指し先が 1 か所弱くなったこと（中）が主である。

## 設計準拠性レビュー結果

| # | 項目 | 評価 | 所見 |
|---|---|---|---|
| 1 | 段 0 の golden の形（`M52-overview` §5.2-1〜6） | ◎ | `{ step, dom, effects }`・`dom` は className を持たない ・`toEqual` で丸ごと比べる ・`TACPENDIUM_UPDATE_GOLDEN=1` ・`flush` 5 回 ・本物の `@/lib/i18n` で、型どおり。置き場は `components/testdata/punish-tree.golden.json` |
| 2 | 必須の観点（指示書 §4.1） | ◎ | 3 階層 ・レーン（ground / dash / jump ・同じ始動技の別レーン）・ボタンの出し分け（just_parry / block / 未知のタブ × adopt / adopted / adopted_other / none）・採否 ・pruning ・採用 ・変換 ・今だけ隠す ・新規登録へ渡す `state`（成立 3 レーン ＋ 手動確認）・戻り先 17 本（`focus` と `scrollIntoView` の対象）・キーボード（`fireEvent` と user-event）・en 4 本。48 シナリオ ＋ 集合の一致 1 本＝49 本 |
| 3 | 期待値を変える前の実装で作ったか ・再生成していないか | ◎ | 段 0 のコミット `32fff1b`（golden ＋ JSON）は段 1 `f7f9cce` より前。`32fff1b..HEAD` で JSON の差は 0 |
| 4 | 呼ぶ順の入れ替え（段 1 の前 ・§4-10 ・§4-11） | ○ | 入れ替え 6 本（effect どうし ・focus と scroll ×2 ・畳みの判定 ・セクション ・孫と畳み）。素通りした effect どうしの組は、`E-872` に沿って「原理的に観測できない」と理由が書いてある（どちらの effect も同じ閉包の `pendingFocus` を読み、前の effect は state の予約しかしない）。理由はコードと合う |
| 5 | 段 0 の直後の行のカバレッジ ・処遇の表 | ◎ | 未通過 3 か所を表にした（足した 2 ・到達できない 1）。「到達できない」とした基点 213 行の理由（手動確認の行は開閉を持たない）は正しい。レビュー側の再計測でも、golden 単独で未通過は `usePunishReturnFocus.ts:68`（同じ腕）だけ |
| 6 | 段 0 と段 1 のコミットの分離（§7.1-4） | ◎ | `32fff1b` ・`4ff28f3`（テストの import の順だけ）／ `f7f9cce` |
| 7 | Plan の承認の引用（§9.4-1） | ◎ | 完了報告 §1.1。(a) 新しいファイルへ移す、が選ばれ、実装もその形 |
| 8 | 入口のパス ・`export` ・props の型 | ◎ | `PunishTree.tsx` の `export function PunishTree` と props の型は基点と同じ。呼び手 `PunishSearchPage.tsx` は変わっていない |
| 9 | 書き順を変えずに移したか ・コメントの保存 | ◎ | 基点と後のファイル群で、コメント行の多重集合を比べた。既存のコメントは 1 行も消えておらず、差は新しい TSDoc の追加だけ。hook の呼ぶ順（navigate → t → state ×8 → ref → effect ×2 → mutation ×6）も同じ |
| 10 | 新しい TSDoc に識別子を書いていないか（§4-8） | ◎ | 足したコメントに `M..` ・`VAL-` ・`CHANGE-` ・`§` は無い。`--dump` の差 4 件は golden の fixture とシナリオ名の分で、完了報告 §5.2-7 に理由がある |
| 11 | §5.2-8 の目安（150 行超 ・自身の複雑度 30 超） | ◎ | 最大は `usePunishTreeActions` の 132 行と、フォーカスの effect の自身の複雑度 15。表の数は `fnlines.js` で出したもの（レビュー側は再計測していない） |
| 12 | 多重集合（className ・testid ・`t("…")` ・属性 ・識別子） | ◎ | レビュー側で再計算して差 0（下の「確かめたこと」） |
| 13 | 破壊確認（§4.4） | ○ | 入れ替え 2 本（1 本は観測できないと理由あり）と、部品の分岐 1 本 ・フックの分岐 1 本の 4 本。赤の出力の抜粋と、戻した後の `git status --short`（空）がある。型の誤りになった案を差し替えた経緯（`E-884`）も書いてある |
| 14 | 段 (ii) の全数（`rules-work-map` §2.2 ・§2.4） | △ | Go（`make test-go-debug` EXIT=0 ・FAIL 0）・Vitest（EXIT=0 ・303 / 4,284）・E2E 全数（EXIT=0 ・✘ 0 ・595 passed）は出力がある。**常設の検査の全数（`check-artifact-integrity.sh` を 1 本目に）の EXIT= が完了報告に無い**（中-1） |
| 15 | 範囲外の変更（§2.2 ・§2.3） | ○ | `features/punish/` の外の prod で変わったのは `theme-color-map.ts` の `where` と注記の部品名だけ（§2.3 のとおり）。ロケール ・testid ・依存 ・CI ・`docs/design/` ・`followup-backlog.md` は変わっていない。範囲外のコメントの指し先に 1 か所漏れがある（中-2） |
| 16 | 移したコードを指す注記の走査（§4.3-3） | ○ | 4 系統の走査があり、`theme-color-map.ts` の 2 か所を直した。`docs/design/05-screen-design.md:696` を設計卓へ回すと書いた。系統 (3) の走査語に部品名 `PunishTree` そのものが入っておらず、1 か所が残った（中-2） |
| 17 | 設計伝達レポート ・progress-log の索引行 | （Phase D 待ち） | どちらもまだ無い（`check-progress-log-index.sh` は `m52-21` の欠落で EXIT=1）。完了報告 §10 ・§11 で Phase D に予定されているため、現時点の欠陥とはしない。**受理に出す前に必ず満たすこと**（チェックリスト §3） |

### レビュー側で確かめたこと（出力の要約）

```bash
cd web && pnpm exec vitest run src/features/punish/
# EXIT=0  Test Files 8 passed (8)  Tests 161 passed (161)  警告 0
cd web && for i in 1 2 3; do pnpm exec vitest run src/features/punish/components/PunishTree.golden.test.tsx ...; done
# run1/2/3 EXIT=0  Tests 49 passed (49)  warn=0
cd web && pnpm exec vitest run --coverage --coverage.include='<分けた 10 ファイル>' --coverage.reportsDirectory=<scratchpad> PunishTree.golden.test.tsx
# All files  Stmts 99.55 / Branch 99.36 / Funcs 100 / Lines 100   未通過 usePunishReturnFocus.ts:68
cd web && pnpm exec tsc --noEmit -p .        # EXIT=0
# check-*.sh 全数(リリース系 5 本を除く 21 本): check-progress-log-index.sh だけ EXIT=1(m52-21 の索引行が無い＝Phase D 待ち)。他は EXIT=0
# 基点の PunishTree.tsx と、分けた 10 ファイルを cat したものの間で grep -oE | sort | uniq -c の diff:
#   className / t("…") / data-*・aria-*・role・tabIndex / 識別子(M・SM・CHANGE・VAL・DES・§・D・FR) / mutate( / navigate( / toast.* → すべて差 0
```

`git diff --stat 80477fb`（`E-225`）: 新規のはずの 11 ファイル（部品 5 ・`.ts` 4 ・golden のテスト ・JSON）は、すべて `+` だけ。deletions が付いたのは書き換えた `PunishTree.tsx`（821 行）と `theme-color-map.ts`（2 行）の 2 本だけで、どちらも想定どおり。上書きで消えたテストは無い（既存の `PunishTree.test.tsx` ・`PunishTree.returnTarget.test.tsx` ・`PunishMovePresetAlias.test.tsx` は差 0）。

## 設計準拠性以外の指摘事項

- **コーディング規約（`AGENTS.md` §4）**: import の順は `check-import-order.sh` が緑。`any` は無い。`console.log` は無い。プロジェクトに ESLint は無い（`lint`＝`tsc --noEmit`）。このため、`usePunishReturnFocus` の effect の依存配列が引数のセッター（`setPendingFocus` ・`setExpandedMaterialized`）と `rootRef` を含まないことは検査で止まらない。基点と同じ依存配列なので振る舞いは同じであり、指摘にはしない（今後 `react-hooks/exhaustive-deps` を入れると警告が出る、という事実だけ書いておく）。
- **置き場（低-1）**: フック 2 本と純粋な関数 ・型を `components/` に置いた。同じ feature の非部品ロジック（`returnTarget.ts` ・`materializeError.ts`）は feature の直下にある。
- **テストの頑健さ（低-2）**: golden の `runScenario` は、`scroll: true` のシナリオで `HTMLElement.prototype.scrollIntoView` を定義し、片付けは関数の末尾で行う。シナリオが途中で例外を投げると片付けが走らない。すると後のシナリオが「scrollIntoView の在る環境」で走り、赤が連鎖して本当の 1 本が読みにくくなる。
- **セキュリティ ・依存**: 新規依存なし。ブラウザストレージの利用なし（`check-browser-storage-keys.sh` 緑）。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - なし（撤回済み ・失効した記述がコードに残る型も確かめた。移したコードの既存のコメントはすべて逐語で、指す先も合っている。新しい TSDoc も実装と合っている。中-2 は記述そのものは今も偽ではないため「中」に置いた）

- 中（M53着手と並行可）:
  - **中-1**: 完了報告に段 (ii) の「常設の検査」の行が無い（`rules-work-map` §2.2 の 4 行目 ・指示書 §7.3「`check-*.sh` の全数（`check-artifact-integrity.sh` を最初に。`check-import-order.sh` ・`check-ui-japanese-literals.sh` ・`check-code-doc-refs.sh` を含む）」）。§2 ・§5.2 にある EXIT= は `check-code-doc-refs.sh` の 1 本だけ。§2.4 によれば、出力が無いものは「確かめていない」として扱う。レビュー側で回すと、`check-progress-log-index.sh`（Phase D 待ち）以外は全数 EXIT=0 だった。**⇒ Phase D の後（索引行を足した後）に全数を回し直し、コマンドごとの `EXIT=` を §7 へ逐語で貼る**（完了報告を入力に取る検査は、書き終えた後にもう一度回す＝§2.2 の注記）。
  - **中-2**: 範囲外のコメント `web/src/features/combo/lockedLead.ts:41`「遷移の state で渡す形(`PunishTree` の「このコンボを新規登録する」が作る)」の指し先が弱くなった。この形（`{ lane, starterMoveId, starterCode }`）を組むのは、今は `PunishStarterRow.tsx`（ボタン）であり、`state` へ載せるのは `usePunishTreeActions.ts`（`goNewCombo`）である。`PunishTree.tsx` を開いても見つからない。部品の木として `PunishTree` の下にあるので、記述は偽ではない。ただし完了報告 §5.4 の系統 (3) の走査語に部品名 `PunishTree`（ファイル名なし）が入っていなかったため、走査から漏れた。`M52-overview` §4-3 により、範囲外でもコメントに限って直してよい。**⇒ 指し先を `PunishStarterRow`（または `usePunishTreeActions` の `goNewCombo`）に直すか、部品の木を指す意図なら意図を書き足す。走査語の漏れは設計伝達レポート §4（型に足すこと）の候補**＝「部品を分けたときは、ファイル名だけでなく入口の部品名の素の言及も系統 (3) で拾う」。

- 低（将来対応）:
  - **低-1**: フック ・純粋な関数 ・型（`usePunishReturnFocus.ts` ・`usePunishTreeActions.ts` ・`punishTreeHelpers.ts` ・`punishTreeView.ts`）を `components/` に置いた。feature の既存の非部品ロジックは feature の直下にある（`AGENTS.md` §3「`features/<feature>/` ← 機能別の状態・ロジック」）。§9.4-1 (a)「同じ feature の新しいファイル」には合っており、名前と置き場は推測でよい事項（§9.2）なので、持ち越してよい。
  - **低-2**: golden の `scrollIntoView` の片付けを `try/finally`（または `afterEach`）に移すと、失敗したときに赤が連鎖しない（上記「テストの頑健さ」）。
  - **低-3**: 完了報告の数の食い違い。(a) §1「部品 5 ファイル（7 部品）」→ 数えると 8 部品（`JustRegisteredBadge` ・`PunishComboRow` ・`PunishStarterRow` ・`PunishStarterHeader` ・`PunishCandidatesSection` ・`PunishOpponentRow` ・`PunishManualSection` ・`PunishManualRow`。移しただけの札を除いて 7 と数えたなら、そう書く）。(b) 段 0 のコミット `32fff1b` のメッセージ「49 シナリオ(ja 45 ・en 4 ・キーボード 2)」→ 実際はシナリオ 48（ja 44 ・en 4）＋ 集合の一致 1。コミットメッセージは直せないので、完了報告の側が正である旨を一言書けば足りる。
  - **低-4**: 段 0 の「3 回とも緑」の出力（§3.4）は 47 本の版のもので、最終の 49 本の版は「EXIT=0・49 passed・警告 0」と書いてあるだけで出力が無い。レビュー側で 3 回回して 49 passed ・警告 0 を確かめたので実害は無い。次のサブからは、最終の版で 3 回の出力を貼る。
  - **低-5**: `PunishStarterRow.tsx` の移したコメント「注: 採否は現状 (自キャラ×相手技×始動技) 粒度でレーン非依存…」は、採否のボタンを持たない `PunishStarterRow` の `return` の前に残った。ボタンは子の `PunishStarterHeader` にある。直後の要素がそのヘッダなので指す先は辿れるが、ヘッダの採否のボタンの前へ移すと読み合わせ（`E-871`）が素直になる。
  - **低-6**: `docs/design/05-screen-design.md:696`「(i) (ii) とも 探す側の `PunishTree.tsx` に同居している」は、(ii) 採否のトグルが `PunishStarterRow.tsx` ・`usePunishTreeActions.ts` へ移ったため、ファイル名の単位では失効した。製造は設計書を直さないのが正しい（`AGENTS.md` §8 ・チェックリスト N-4）。完了報告 §5.4 (4) で設計卓へ回すと書いてあるので、**設計伝達レポート §1 にこの行が実際に載ることだけを Phase D で確かめる**。
  - **低-7**: `PunishStarterHeader` の props 名 `starterKeyValue: key`（受け取った側ですぐ `key` へ改名している）。`key` が React の予約 prop だから避けたと思われるが、`starterKey` 関数との衝突を避けるにしても `rowKey` 等のほうが読みやすい。体裁のみ。

## 良かった点

- **段 0 の golden が「API のフックを差し替えず `fetch` を差し替える」形**になっている。mutation の引数 ・`invalidateQueries` の順 ・トーストまで、本物の TanStack Query を通した結果を凍結している。分けた後にフックの境界が動いても、golden が同じ観測点を保つ。
- **子の部品が引く GET を積まない理由を書いたうえで、どちらのキャラの id で引いたかを DOM（別名の有無）で観測している**。自キャラと相手キャラの取り違えを、記録の量を増やさずに捕まえる設計になっている。
- **カバレッジで見つけた分岐を足すとき、怪しい振る舞い（閉じた相手技を待ち続け、無関係な契機でフォーカスする）を見つけて、直さずに固定して報告した**（§1.3 ・N-1 どおり）。
- **観測できない入れ替えに、コードから言える理由を付けて止めた**（`E-872`）。破壊確認で型の誤りになった案を、偽の赤として捨てて差し替えた経緯も残した（`E-884`）。
- **移したコードが逐語である**。レビュー側でコメント行 ・className ・`t()` ・属性 ・識別子の多重集合を取り直しても、すべて差 0 だった。`theme-color-map.ts` の `where` と、走査では拾えない注記の部品名まで直した。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 破壊確認（完了報告 §6）は、ファイルを変更しない制約によりレビュー側では再現していない。報告の出力の抜粋と、壊した箇所がコード上で観測点を持つこと（`aria-pressed` の分岐 → 要求の method とトースト ／ `refreshing` の待ち → `focused` と `scrollIntoView`）を読み合わせて妥当と判断した。
- `scc` ・`fnlines.js` による前後の数（完了報告 §5.3）は再計測していない。カバレッジだけは再計測して一致を確かめた。
- E2E 全数 ・Go 全数はレビュー側で回していない（完了報告 §7 の出力で判断した）。

---

*以上。配置 `docs/progress/m52-21-review.md`。*

---

## 取り込み結果（自動トリアージ）

製造担当（Claude Code）が `implement_plan_full` の Phase C で記入した（2026-11-08）。**「高」は 0 件**であり、「高」の不採用は無い。再レビューは行っていない（往復 1 回）。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 中-1 | **採用** | Phase D の後に `check-*.sh` の全数（リリース系 5 本を除く 21 本）を回し直し、コマンドごとの EXIT= を完了報告 §11.3 に貼った |
| 中-2 | **採用** | `web/src/features/combo/lockedLead.ts:41` を移し先（`PunishStarterRow` が渡し `usePunishTreeActions` の `goNewCombo` が載せる）へ直した。同じ型（部品名 `PunishTree` だけで指す注記）を `git grep -nE "\bPunishTree\b"` でコードの全体から拾い直し、`web/src/features/combo/components/RecipeText.tsx:59`（レシピを素の文字列で描く所）も直した。`web/src/constants/punish.ts:64` ・`:68` は「3 面」「第 2 階層」という画面 ・木の単位の言及で今も正しいため直していない（コメントだけの変更。`b24b117`） |
| 低-1 | **不採用** | 置き場は開発者が §9.4-1 で (a)「同じ feature の新しいファイル」を選んだ。分けたフック ・関数 ・型はどれも結果ツリーの部品だけが使うものであり、`components/` に置くと変更が集まる所（ツリーの部品群）が 1 つのディレクトリにまとまる。feature の直下の `returnTarget.ts` ・`api.ts` は画面（`PunishSearchPage`）やマイリストからも使う feature 全体のモジュールであり、性質が違う |
| 低-2 | **採用** | golden の `runScenario` を `try / finally` にし、記録用の `scrollIntoView` の後片付けを `finally` へ移した（期待値の JSON は不変・3 回とも 49 passed）（`b24b117`） |
| 低-3 | **採用** | 完了報告の「7 部品」を 8 へ直した。段 0 のコミットメッセージ（`32fff1b` の「49 シナリオ（ja 45）」）は履歴の書き換えができないため、完了報告 §3 に正しい数（シナリオ 48 ＝ ja 44 ・en 4 ＋ 集合の一致 1 本）と食い違いを書いた |
| 低-4 | **採用** | 49 本の版で 3 回回した出力を完了報告 §3.4 に貼った |
| 低-5 | **採用** | 「注: 採否は…」を採否のボタンを持つ `PunishStarterHeader` の中へ移した（`b24b117`） |
| 低-6 | **採用** | 設計伝達レポート §1 に `docs/design/05-screen-design.md:696` の行を載せた（直すのは設計卓） |
| 低-7 | **採用** | props 名を `starterKeyValue` → `rowKey` にした（`key` は React の予約、`starterKey` は同名の関数と重なるため）（`b24b117`） |

## 未解消のまま停止した項目

なし。
