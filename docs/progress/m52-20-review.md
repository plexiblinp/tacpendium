# M52-20 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `M52-20`（`web/src/pages/SetupEditorPage.tsx` を振る舞いを変えずにフック ・部品へ分ける） |
| ブランチ ／ 着手基点 | `claude/quirky-carson-o6er6s` ／ `80477fb` |
| 見たコミット | 段 0 `2013942` ・`1cdb432` → 段 1 `ec714cd` ・`d45ee9a` → 文書 `e098395` ・`10c3412` |
| 基準 | 指示書 `docs/instructions/M52-20-split-setup-editor-page.md` v1.0.0 ／ チェックリスト `docs/instructions/reviews/M52-20-review-checklist.md` v1.0.0 ／ `M52-overview` §4 ・§5.2 ・§6 ／ `docs/process/rules-work-map.md` §1 ・§2.4 |

## 総評

分割そのものは丁寧で、振る舞いの不変を示す材料もそろっている。段 0 の golden（49 シナリオ ＋ 集合の一致 1）は prod に触れる前にコミットされ、期待値の JSON は `2013942` から HEAD まで 1 バイトも変わっていない。golden のテストの変更は段 1 の前の import の並び 1 行だけだった。移した既存のコメントは 1 行も欠けておらず（コメント行の多重集合を前後で比べた。増えたのは新しい TSDoc だけ）、className 18 ・testid 5 ・`t("…")` 19 ・識別子の多重集合も、手元で回し直して差 0 だった。
重大（§6）に当たるものは無い。ただし、移した先のフックに旧い数を述べるコメントが残っている（高-1）。また、完了報告に golden が凍結するものを実際より広く書いた所が 1 か所ある（中-1）。中-1 は設計卓が `M52-overview` §6 の行へ写す元になるので、受理の前に直してほしい。

## 設計準拠性レビュー結果

### チェックリスト §1 段 0

| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-2 の今の数が報告にある | ◎ | 完了報告 §2。`scc` 98 / 650 / 461、関数ごとの数は RESEARCH-02 と一致すると明記。基準 `611c253` の後の変更 0 件も確かめている |
| golden の形と必須の観点（本物の子との結線 ・言語 ・保存 ・競合 ・重複 ・コピー ・離脱ガード ・ゴミ箱からの復元） | ○ | 差し替えは `fetch` だけで、子の部品 ・i18n ・`NavigationGuardProvider` ・`BrowserRouter` は本物。en は 8 シナリオ、キーボードは 1 シナリオ。観点の表（報告 §3.1）とシナリオ名がそろっている。期待値の fetch を集計すると、19 種の要求がどれも表にある経路だった（表に無い要求は 0）。**ただし `dom` に載る `aria-*` は 4 種だけ**であり、報告の記述が実際より広い（中-1） |
| 期待値を変える前の実装で作った ・3 回緑 ・警告 0 | ○ | `git log 80477fb..HEAD -- web/src/pages/testdata/` は `2013942` の 1 件だけ。`git diff 2013942 HEAD` を見ると、golden のテストの差は import の 1 行（`1cdb432`。段 1 より前）だけ。基点で 3 回 ・HEAD で 3 回の出力は報告 §3.4 にある。**不明**: 基点の実装で golden を回し直すことはできなかった（scratchpad への `git archive` は権限で止まった）。そのため、この点は報告の出力とコミットの順から判断した |
| 段 1 の前に呼ぶ順の入れ替えを試し、素通りしたら入力を足した（§4-10 ・§4-11） | ◎ | 報告 §3.3 で A〜I の 9 組を試している。初版では A ・C が素通りしたので、遷移を `history.*` で同期に記録する形へ直して赤にした。残りの 7 組は「同じ同期の区間の setState どうし」などの理由で、観測できない組と判定している（`E-872`）。分けた後に親が決める effect の順（G）も候補に入っている |
| 段 0 の直後の行のカバレッジ ・処遇の表 | ◎ | 92.94% → 96.79%。腕は 11 で、足したもの 6 ・到達できないもの 5。到達できない 5 腕も段 1 で直に呼べるようになったので、テストを足して 156/156 にした（§4-6 に合う） |

### チェックリスト §2 段 1 ・前後の比較

| 項目 | 評価 | 所見 |
|---|---|---|
| §4.3 の表（export ・注記 ・数 ・識別子 ・多重集合 ・golden の差 0） | ○ | 下の手元の再確認で一致した。注記の 4 系統の走査（報告 §5.3）も妥当。**ただし移した注記のうち 1 つが、移した先で旧い数を述べたまま**（高-1） |
| 入口のファイルのパス ・export が不変 | ◎ | `export function SetupEditorPage()` のまま。`router.tsx` と既存の 4 本のテストは差分 0 |
| 新しい TSDoc に識別子を書いていない（§4-8） | ◎ | 新しい TSDoc 12 か所に `VAL-` ・`M..-..` ・`D-` 等は無い。書いてあるのはコードの名前（`markSaved` ・`handleSave` ・`saveInFlightRef` ・`checkingTrash`）だけで、§4-7 の多重集合は濁らない |
| 書き順を変えずに移した | ◎ | `handleError` の分岐の順、`runCreateWithTrashCheck` の `setCheckingTrash(false)` の位置、`runCreate` の「トースト → 遷移」の順、`handleTrashRestore` の「候補を消す → トースト → navigate」の順を突き合わせ、すべて元と同じだった。effect の登録順（拒否を消す → 編集の投入 → コピーの投入 → 離脱ガード）を守るため、`useSetupSaveRejection` を `useSetupEditorForm` より先に呼んでいる |
| §5.2-8 の目安から外れた | ◎ | 最大はページの本体で 143 行 ・自身の複雑度の最大は 18。途中で 151 行になったときは「何を開いているか」の塊をフックへ移して直している（§5.2-10 どおり） |
| §4.4 の破壊確認 | ◎ | X1 で入れ替え、X2 でフックの分岐、X3 で部品の分岐を壊すと赤になる。X4 の親が決める順は観測できず緑。どれも `build failed` ・型の誤りが 0 で、戻した後の `git status --short` は 0 行。X3 の 37 本の赤は後片づけの連鎖だと自ら切り分けている |

### チェックリスト §3 全数 ・ドキュメント ・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 段 (ii) の全数をコマンドの出力で貼った | ○ | Go の結果（EXIT=0 ・`ok` 73 ・FAIL 0）、Vitest の結果（EXIT=0 ・304 / 4,291）、E2E の結果（EXIT=0 ・595 passed ・`✘` 0）が貼られている。**常設の検査は「20 本が EXIT=0」とまとめた 1 行だけで、どの 20 本かと、それぞれの EXIT が無い**（中-2） |
| 範囲の外の prod ・ロケール ・testid ・依存 ・CI ・`docs/design/` ・`followup-backlog.md` を変えていない | ◎ | 範囲の外の変更は、§2.3 で許されたコメント 3 行（`errors.ts:14` ・`SetupRecipeEditor.tsx:46` ・`SetupRecipeEditor.test.tsx:449`）だけ。直した後の文も今のコードと合っている |
| 設計伝達レポート §1 に常設の golden の行の原稿がある | — | 報告 §9 にあるとおり Phase D で作る。今はまだ無い（中-3） |
| Plan の承認（§9.4）の引用 ・`progress-log.md` の索引行 | ○ ／ — | 承認は報告 §1.1 に引用されている（置き場は「新しいファイル」）。索引行はまだ無い。`check-progress-log-index.sh` は EXIT=1（中-3） |
| `git diff --stat 80477fb`（`E-225`） | ◎ | 新しい 14 ファイルはどれも `+` だけ。deletions が付くのは `SetupEditorPage.tsx` と、注記を 1 行ずつ直した 3 ファイルだけ。報告 §5.5 の 18 ファイルは完了報告そのものを除いた数で、それを含めた 19 ファイル ・36,302 行と整合する |

### 手元での再確認（読み取り ・テスト ・検査だけ。作業ツリーは書き換えていない）

```text
# cd web && pnpm exec vitest run src/pages/SetupEditorPage src/features/setup
EXIT=0   Test Files 27 passed (27)   Tests 277 passed (277)   警告の行 0
# bash scripts/check-code-doc-refs.sh           EXIT=0  どの種類もベースラインから増えていない
# bash scripts/check-import-order.sh            EXIT=0  違反なし
# bash scripts/check-ui-japanese-literals.sh    EXIT=0  違反なし
# bash scripts/check-artifact-integrity.sh      EXIT=0  違反なし
# bash scripts/check-enum-sync.sh               EXIT=0  ベースラインどおり
# bash scripts/check-browser-storage-keys.sh    EXIT=0  違反なし
# bash scripts/check-md-emphasis.sh docs/progress/M52-20-completion-report.md   EXIT=0  検出 0 行
# bash scripts/check-progress-log-index.sh      EXIT=1  （索引行が未追記＝Phase D の未了）
# 基点の SetupEditorPage.tsx 1 本 ⇄ 分けた 12 ファイルを cat したもの:
#   className 18 ⇄ 18 差 0 ／ testid 5 ⇄ 5 差 0 ／ t("…") 19 ⇄ 19 差 0
#   識別子（VAL- ・M..-.. ・D- ・E- ・CHANGE- ・§ 等）差 0
#   コメント行の多重集合: 元のコメント行は全部残っている（増えたのは新しい TSDoc 12 か所 ＋ 1 行の注記だけ）
# git status --short → 0 行
```

## 設計準拠性以外の指摘事項

- **規約（AGENTS.md §4）**: `any` は 0、class の部品は 0、import 順は検査が緑。フックは `useXxx`、部品は PascalCase。`console.log` は 0。問題は無い。
- **依存**: 追加は 0。`package.json` ・lockfile の差分は 0。
- **セキュリティ ・ブラウザストレージ**: 新しいストレージのキーは無い。認証まわりにも触れていない。
- **設計の筋**: 保存の入口（`useSetupSave`）が登録（`useSetupCreate`）と保存前の確認（`useSetupPreSaveTrash`）を組み立て、ページは押せない条件（`saveDisabled`）の「ここ 1 か所」を持ち続けている。注記の約束（物理コントローラと保存ボタンが同じ式を見る）が分割の後も保たれている。
- **小さな冗長**: `useSetupEditorTarget` が返す `comboQ` を呼び手が使っていない（低-2）。`SetupEditorHeader` は根が 1 つしかないのにフラグメントで包んでいる（低-3）。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - **高-1** `web/src/features/setup/hooks/useSetupEditorTarget.ts:26-30`——移したコメントが失効した数を述べている。「この画面に 6 か所ある `mode === "create"` の分岐〔キャラの引き元 / 上部キャンセルの形 / 成立条件の表示 / 保存前ゴミ箱チェック / 保存経路 / 読み込み判定〕」とあるが、基点の時点でコードは既に 9 か所あった（報告 §5.3 (2) ・§8 で製造自身が確かめている）。分割の後は 5 ファイルに散っており、内訳は本フック 5 ・`useSetupSave.ts` 1 ・`SetupEditorHeader.tsx` 1 ・`SetupEditorFields.tsx` 1 ・ページ 1。しかもこのコメントは今、分岐を 5 か所持つ当のフックのファイルの中にある。そのため「この画面に 6 か所」は、このファイルか分割の後の配置のことを述べているように読める。動作は正しく、テストも lint も緑なので、読む以外に見つける経路が無い。後任が数と内訳を前提として写す型（`D-250` と同型）なので、較正の基準どおり「高」に置く。報告は「書き順を守って移したため直していない ・followup の候補」としているが、書き順の規律（§4-11）が守るのはコードの順であってコメントの文面ではない。指示書 §2.3 ・`M52-overview` §4-3 は、コメントに限って直すことを認めている。**直し方**: コメントだけを直す。数を書かずに「`mode === "create"` の分岐（キャラの引き元 ・上部キャンセルの形 ・成立条件の表示 ・保存前ゴミ箱チェック ・保存経路 ・読み込み判定。分割の後はページと features/setup の各フック ・部品に散っている）」の形にする。既存の識別子（`M24-05` ・`SM-011` ・`M19-07` ・`M22-04` ・`M23-09` ・`M24-04`）は消さない。そうすれば `--dump` の多重集合は変わらない。あわせて、設計伝達レポート §1 の設計書の行に `docs/design/05-screen-design.md:1380`（同じ「6 か所」）を必ず載せる（直すのは設計卓）。直した後は golden ・`check-code-doc-refs.sh --dump` の前後比較を回し直して報告に貼る。

- 中（M53着手と並行可）:
  - **中-1** `docs/progress/M52-20-completion-report.md` §3.1（`dom` の列挙）——「`aria-*`」と書いてあるが、golden が書き出すのは `web/src/pages/SetupEditorPage.golden.test.tsx` の `ATTRS` にある `aria-label` ・`aria-pressed` ・`aria-expanded` ・`aria-checked` の 4 種だけである。本物の子とダイアログが使う `aria-describedby` ・`aria-hidden` ・`aria-required`（`features/setup/components` ・`ConflictDialog` ・`PreSaveDuplicateDialog` ・`ValidationDisplay` を `grep` して確かめた）は凍結されていない。この記述は設計卓が `M52-overview` §6 の「凍結するもの」の列へ写す元なので、実際より広い安全網が台帳に載る。**直し方**: 報告 §3.1 を 4 種の列挙へ直す。設計伝達レポート §1 の行の原稿も同じ書き方にする。広げるかどうかは §4（型に足すこと）の候補として書く。golden を段 1 の後に書き換えることはしない。
  - **中-2** 完了報告 §7（常設の検査）——「`check-artifact-integrity.sh` EXIT=0 を含め 20 本が EXIT=0」の 1 行だけで、20 本の名前とそれぞれの EXIT が無い。`rules-work-map.md` §2.4 は、段 (ii) の各コマンドの `EXIT=` と失敗件数を求めている。**直し方**: 21 本（`scripts/check-*.sh` 26 本からリリース系 5 本を除いたもの）を 1 行 1 本で `<名前> EXIT=<n>` の形にしてコードブロックへ貼る。`check-progress-log-index.sh` は Phase D の後の値に差し替える。
  - **中-3** Phase D で済ませるもの——`docs/progress/progress-log.md` の索引行（`check-progress-log-index.sh` は今 EXIT=1）、設計伝達レポート（§1＝前後の数 ・多重集合の差 ・固定した怪しい振る舞い 2 件 ・常設の golden の行の原稿 ・設計書の 3 行。§4＝型に足すこと）。手順の上ではまだ着手前なので、欠陥ではない。ただしチェックリスト §3 の 2 項目が満たされるのはこの後なので、受理の前に必ず済ませること。行の原稿には観測できない入れ替え（報告 §3.3 の B ・D〜I と X4）の注記を含める。

- 低（将来対応）:
  - **低-1** `web/src/features/setup/hooks/useSetupSave.test.tsx:134`——テスト名は「親コンボかキャラが無ければ送らない」だが、確かめているのは `comboId: null` だけである。`runCreate` の `!characterId` の腕と、`handleSave` ・`runCreateWithTrashCheck` の `!comboId` の腕を直に確かめるテストが無い。分岐のカバレッジ 156/156 は、`||` の各項を別の腕として数えているとは限らない。**直し方**: 足りない腕のケースを足すか、テスト名を「親コンボが無ければ」に縮める。
  - **低-2** `web/src/features/setup/hooks/useSetupEditorTarget.ts:61`——`comboQ` を返しているが、`SetupEditorPage` は使っていない。返り値の契約が広いと「どこかで使われている」と読まれる。**直し方**: 返り値から外す（キャラの id と読み込み中かは既にフックの中で導いている）。
  - **低-3** `web/src/features/setup/components/SetupEditorHeader.tsx:23,79`——根が `div` 1 つなのにフラグメントで包んでいる。DOM は同じなので振る舞いは変わらない。**直し方**: フラグメントを外す。コメントは `div` の前の JSX 式としてそのまま残せる。
  - **低-4** `web/src/pages/SetupEditorPage.golden.test.tsx` の `runScenario`——包んだ `history.pushState` ・`replaceState` ・`go` の戻しが `finally` に入っていない。シナリオが例外を投げると次のシナリオへ持ち越し、赤の数が膨らむ（報告 §6 X3 で製造自身が確かめた）。偽の緑にはならない。段 1 の後に段 0 のテストを書き換えないという規律に従い、今回は直さない。**直し方**: 設計伝達レポート §4 に「TS の波の型 §5.2 に、golden の後片づけは `try/finally` で書く」を足す（報告 §6 の方針どおり）。

## 良かった点

- **golden の素通りを自分で見つけて直した。** 最初は遷移を `useLocation` の effect でだけ記録していたため、入れ替え A ・C が素通りした。製造はこれに気づき、`history.*` を同期で記録する形へ改めて赤にした。そのうえで期待値を分ける前の実装で作り直してからコミットしている（報告 §3.3）。§4-10 の趣旨（緑を疑う）を体現している。
- **観測できない組の判定に理由がある。** B ・D〜I ・X4 のそれぞれに「同じ同期の区間の setState どうし」などの根拠を付け、入力を足せば赤になる組と区別している（`E-872`）。
- **識別子の多重集合の差を切り分けた。** 着手直後の `--dump` との 4 行の差は、段 0 の fixture の文字列の数と一致した。製造はそこで止めず、段 0 の木で取り直して差 0 を示した（報告 §5.1）。
- **コメントを 1 行も落としていない。** 長い経緯の注記（`M24-04` ・`M45-03` ・`M22-04` ほか）をそのまま移し、「下の useEffect」「下の ConflictDialog のコメント」のような前提の語が、移した先でも同じ並びになるように部品の境目を選んでいる。
- **到達できなかった 5 腕を、分割で直に呼べるようになった時点で守った**（`useSetupSave.test.tsx`）。§4-6 の求めに先回りしている。
- **破壊確認の赤の数が膨らんだ理由まで読んでいる**（X3 の 37 本＝後片づけの連鎖）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 段 (ii) の全数（`make test-go-debug` ・`make test-web` ・`make e2e`）は回し直していない。完了報告 §7 の貼られた出力で判断した。
- 基点の実装に対して golden を回し直すことはできなかった（scratchpad への `git archive` が権限で止まった）。そのため、期待値が分ける前の実装で作られたことは、コミットの順（`2013942` が prod の変更より前 ・期待値の JSON は以後不変）と報告 §3.4 の出力から判断した。
- `scc` ・`fnlines.js` の数は測り直していない（行数は `wc -l` の計 1,099 が報告の計と一致することだけを確かめた）。

## 取り込み結果（自動トリアージ）

製造担当（Phase C・2026-11-08）。集計＝高 1 ／ 中 3 ／ 低 4 ＝全 8 件。**採用 6 ／ 不採用 2。「高」の不採用 0 件。** 再レビューの往復 0 回（上限 2）。

| ID | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 | **採用** | `useSetupEditorTarget.ts` の注記を、数を書かず「この画面(ページと、そこから分けたフック ・部品)の `mode === "create"` の分岐〔… ほか〕」の形へ直した（`0a2b472`）。識別子は 1 つも消していない。直した後に `--dump` を取り直し、段 1 の後と **差 0**、className ／ testid ／ `t("…")` の多重集合も差 0、`mode === "create"` の数（コメントを含めて 10）も不変。`docs/design/05-screen-design.md:1380` は設計伝達レポート §1-3 に載せた |
| 中-1 | **採用** | 完了報告 §3.1 の「`aria-*`」を、実際に書き出す 4 種（`aria-label` ・`aria-pressed` ・`aria-expanded` ・`aria-checked`）の列挙へ直した。設計伝達レポート §1-2 の行の原稿も同じ書き方にした。凍結しない `aria-describedby` ・`aria-hidden` ・`aria-required` を広げるかは §4 の型への足しの候補として書いた。golden は書き換えていない |
| 中-2 | **採用** | 完了報告 §7 の常設の検査を、1 行 1 本の `<名前> EXIT=<n>` で 21 本並べる形へ直した。Phase D の後の値に差し替えた |
| 中-3 | **採用** | Phase D で `progress-log.md` の索引行と設計伝達レポートを作った（観測できない入れ替えの注記を含む）。完了報告を書き終えた後に `check-progress-log-index.sh` を回し直した（完了報告 §11.3） |
| 低-1 | **採用** | テスト名を「useSetupCreate: 親コンボが無ければ送らない」へ縮めた（`0a2b472`）。足りない腕（`runCreate` の `!characterId` ほか）はどれも画面からは届かない同型の早期の return であり、テストを足すほどではないと判断した |
| 低-2 | **採用** | `useSetupEditorTarget` の返り値から `comboQ` を外した（`0a2b472`。中で使うだけ）。TSDoc も合わせた |
| 低-3 | **不採用** | 移した 2 つの長い注記（`M31-01` ・`M44-05`）は JSX のコメントであり、`div` の外に置くには親の要素が要る。`return ( {/*…*/} <div>…` は構文の誤りになるため、フラグメントを外すには注記を `div` の内側か `return` の前の JS のコメントへ動かす必要がある。注記の位置（区画の直前）を変えないことを優先した。DOM は同じで振る舞いに影響しない |
| 低-4 | **不採用（申し送り）** | 段 1 の後に段 0 のテストを書き換えない規律に従った。設計伝達レポート §4-1 に「TS の波の型 §5.2 に、golden の後片づけは `try/finally` で書く」を足した |

**取り込みの後の確かめ**: `pnpm lint` EXIT=0 ／ `vitest run src/pages/SetupEditorPage src/features/setup` EXIT=0（277/277）／ `check-code-doc-refs.sh` ・`check-import-order.sh` ・`check-ui-japanese-literals.sh` EXIT=0 ／ ページの本体 143 行 ・自身 11、`useSetupEditorTarget` 60 行 ・自身 18。段 (ii) の全数は取り込みの後に回し直した（完了報告 §7）。

**制約事項の 1 点について**: 基点の実装に対して golden を回し直す件は、製造の側で行った。scratchpad の控えを一時的に `pages/SetupEditorPage.tsx` へ戻して 3 回、`git show HEAD:` で戻した後に 3 回、どれも 50/50（完了報告 §3.4）。
