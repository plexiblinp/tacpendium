# M52-16 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M52-16-split-setplay-suggestion-section.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-16-review-checklist.md` v1.0.0 |
| 対象 | 着手基点 `a958ad76` 〜 `HEAD`（`a2ceedd2`）。段 0 `e6280137` ・`90de0d45` ／ 道具 `cd75d46d` ／ 段 1 `a83182b8` ／ 台帳 `42d2c5eb` ／ 報告 `f75f8004` ・`a2ceedd2` |
| 完了報告 | `docs/progress/M52-16-completion-report.md`（§11 は Phase C ・D のプレースホルダのため対象外） |
| レビュー担当 | 品質レビュー担当（Claude Code）/ 2026-11-07 |

## 総評

振る舞いを変えない分割として、質は高い。元のファイル（`git show a958ad76:…/SetplaySuggestionSection.tsx`）と分けた後の 10 ファイルを突き合わせたところ、JSX ・文言 ・testid ・className ・ハンドラの中の文の順 ・条件式に差は無かった。手での読み合わせに加えて、className ・`data-testid` ・`t(...)` ・コメントの多重集合を機械的に比べた結果も差 0（足したコメント 1 行と、JSX のコメント 1 行を `//` へ書き換えた 1 行だけ）。golden は分ける前の実装で作られ、段 1 の後は 1 バイトも変わっていない（`git diff 90de0d45 HEAD` が空）。`export` ・testid ・ロケールのキーも変わっていない。重大（チェックリスト §6）は 0。ただし、段 1 で書き換えた注記 1 か所に失効した欄の数が残っている（高-1）。完了報告の E-225 の節の数にも誤りがある（中-1）。

## 設計準拠性レビュー結果

| # | 観点 | 評価 | 所見 |
|---|---|---|---|
| 1 | 段 0 の golden（§4.1）＝描画の結果 ＋ 外へ出したもの | ◎ | シナリオ 40 ＋ 集合の一致 1。要素の木（タグ ・testid ・role ・aria ・value ・checked ・selected ・disabled ・focus ・自身の文言）と、`useSetplaySuggestions` の条件 ・`cancelSetplaySuggestions` ・`setupApi.create` ・`invalidateQueries` ・`onAdopted` を、1 本の列に呼ぶ順で記録し、`toEqual` で丸ごと比べている（`SetplaySuggestionSection.golden.test.tsx`:31-66 ・:752-760 ・:823）。トーストは本部品に無い（完了報告 §3.1 のとおり。コード上でも呼んでいない） |
| 2 | 言語 ・キーボード | ◎ | 本物の `@/lib/i18n` を読み込み、`changeLanguage` する（同 :10 ・:752）。en は 4 シナリオ。キーボードは独自のキー処理が無いことを書いたうえで、`user-event` のネイティブの操作で 1 シナリオ（`keyboard`）を固めている |
| 3 | 期待値が分ける前の実装で作られたか（コミットの順） | ◎ | `e6280137` ・`90de0d45` は test ・testdata だけを変えている（prod の差 0）。段 1 `a83182b8` より前。`90de0d45` 以降、golden のテストと期待値の差は 0 |
| 4 | 呼ぶ順の入れ替え（§4-10 ・§4-11） | ○ | 6 候補を試し、2 つが赤、4 つは React 18 の自動のまとめによって原理的に観測できないと判定している（完了報告 §3.3）。キーの並びで赤になっていた golden の側の誤りを見つけて直した点もよい。分けた後に親が決める順（本体の `handleAdopted` の中の順）も破壊確認 #1 で赤になる。△ に近い点として、フックを呼ぶ順の変更は golden が観測できない（低-1） |
| 5 | 処遇の表（§1.2-1(c)） | ◎ | 行のカバレッジで実測した 6 つの腕のうち、足したもの 3 つ ・到達できないもの 2 つ（`runSafeJump` の `v == null` ・`showMore` の `prev == null`）に理由が付いている。分けた後の `useSetplaySuggestionSearch.ts` で通っていない腕 2/4 が、この 2 つと一致することも書いてある |
| 6 | 道具（§9.4-2） | ◎ | §9.4-2 の承認の引用がある（完了報告 §1.1）。`@vitest/coverage-v8` は完全一致の `4.1.12`（`web/package.json`:58）。ライセンス ・間接の依存 13 個 ・`pnpm audit` の前後 ・supplychain 検査の前後も書いてある。`vite.config.ts`:112-119 の coverage は `--coverage` を付けたときだけ走る。CI のワークフローは変えていない。コミットも別（`cd75d46d`） |
| 7 | 段 1＝書き順を変えずに移す ・コメントの移動（§4.2） | ◎ | 文の順 ・条件式は 1 文字も変わっていない。移したコメントは、どれも正しい対象の直前にある（例＝`VerifiedConditionsField` の import の注記は `SetplayAdoptPanel.tsx`:3-5、`M47-05 追補②` は `runSafeJump` の `setApplied` の直前＝`useSetplaySuggestionSearch.ts`:46-48、`M19-03 §4.5` の 2 か所は `useSetplaySuggestionAdopt.ts`:60-63 と `SetplayAdoptPanel.tsx`:70-73）。新しい TSDoc に識別子は無い（§4-8） |
| 8 | `export` の名前と型 ・testid ・ロケールのキー | ◎ | `SetplaySuggestionSection(Props)` は不変（`SetplaySuggestionSection.tsx`:24-37）。testid ・`t()` のキーの多重集合は、レビュー側で取り直しても差 0。`ComboDetailPage.setupDelete.test.tsx`:68 の `vi.mock` のパスも不変 |
| 9 | §4.3 の目安（150 行超 ・自身の複雑度 30 超に当たらない） | ◎ | 最大＝`useSetplaySuggestionAdopt` 135 行 ・`SetplaySuggestionStatus` 自身 20（完了報告 §5.3）。ファイルの `scc` は 156 / 1,019 / 912 から 25 / 152 / 130 へ下がった |
| 10 | §4.4-3 の注記の走査（4 系統） | ○ | 4 系統とも走査され、範囲の外のファイル 2 か所はコメントだけを直している（§2.3 の例外どおり）。ただし直した 1 か所に失効した欄の数が残っている（高-1） |
| 11 | §4.4-7 識別子（`check-code-doc-refs.sh`） | ◎ | レビュー側でも EXIT=0「どの種類もベースラインから増えていない」。`--dump` の前後の差 0 は完了報告の記録による（基点の dump はレビュー側では取り直していない） |
| 12 | §4.5 破壊確認 | ◎ | 3 本。親が決める順の入れ替え（6 failed）と、切り出したフック 2 つの中の分岐を壊すもの（各 3 failed）。`error TS` 等が 0 であることと、戻した後に `git status --short` が空であることも書いてある |
| 13 | 台帳 #15（§2.3） | ◎ | `web/CLAUDE.md`:39 の空けた欄に `CHANGE-293` が入り、ほかの行は変わっていない。レビュー側でも `check-browser-storage-keys.sh` は EXIT=0「違反なし」 |
| 14 | 段 (ii)（`rules-work-map.md` §1.1「画面」「`web/` のその他」「依存」の行 ／ §2.2 ／ §2.4） | ○ | Go の全数（`-count=1`。EXIT=0 ・FAIL 0）・`make test-go-debug`（EXIT=0 ・FAIL 0）・`make test-web`（EXIT=0 ・302 / 4,235 passed）・`make e2e`（EXIT=0 ・595 passed ・✘ 0）・build ・`typecheck:e2e` が、それぞれ EXIT と件数つきで書いてある（完了報告 §7）。段 (ii) の前の `pnpm install --frozen-lockfile` もある。常設の検査の全数は §11.3（Phase D）へ持ち越しのため、現時点では確かめられない（低-2） |
| 15 | スコープ外を触っていないか（§1.3 ・§2.2） | ◎ | `features/setplay/` の外の prod はコメント 2 か所だけ。ロケール ・`internal/` ・CI ・`docs/design/` ・`followup-backlog.md` は変わっていない（`git diff --stat a958ad76`） |
| 16 | E-225（新規のファイルに deletions が無いか） | ○ | レビュー側で `git diff --stat a958ad76` を読んだ。新規のファイルは 12 本とも `+` だけで、消えた行は無い。ただし完了報告に書いた数が誤っている（中-1） |

## 設計準拠性以外の指摘事項

- **コーディング規約**: レビュー側で回した `check-import-order.sh` は EXIT=0「ベースラインどおり」、`check-ui-japanese-literals.sh` は EXIT=0、`check-artifact-integrity.sh` は EXIT=0。`any` ・`console.log` ・`eslint-disable` は足されていない。フックは `useXxx`、部品は PascalCase で命名されている。
- **テスト**: `cd web && pnpm exec vitest run src/features/setplay` は EXIT=0（Test Files 8 passed ・Tests 172 passed）。純粋関数 `suggestionInput.ts` に 14 本のテストを足したのは、AGENTS.md §5 の「フロント純粋関数＝必須」に合う。
- **依存**: 開発の道具だけで、配布物に入らない。許可リストのライセンス（MIT ・BSD-3-Clause ・ISC）だけ。§6 の提案と承認の手続きも踏んでいる。
- **セキュリティ**: 該当なし（ブラウザストレージ ・認証 ・入力の境界には触れていない）。
- **観察（指摘ではない）**: `90de0d45`（段 0 の 2 本目）は、行のカバレッジの道具を使って見つけた分岐を固めている。道具のコミット `cd75d46d` はその後に来るので、段 0 の時点では道具が未コミットのまま作業ツリーにあったことになる。コミットは分かれており、§7.1-4 は満たしている。

## 推奨修正（優先度別）

### 高（M52完了前に修正必須）

- **高-1　`web/src/features/combo/numericInput.ts`:24-27　段 1 で書き換えた注記に、失効した欄の数「4 欄」が残っている**
  - 段 1 でこの文を書き換え、指す先を `features/setplay/components/SetplayRangeFields.tsx` へ変えた。ところが同ファイルで `NO_SPINNER` を使う欄は **5 つ**ある。重ねるの最小 ・最大（`SetplayRangeFields.tsx`:156 ・:168）、汚連携の最小 ・最大（:107 ・:118）に加えて、`M47-04` で足した調整後の有利（:33）。⇒ 注記を読んで指す先を開いた人は、「4 欄」と実物の 5 欄が食い違う状態に当たる。
  - 製造は失効に気づき（完了報告 §5.4 の 227 行）、前からの失効だとして直さずに設計伝達レポート §4 の候補へ回した。しかし本サブは同じ文を書き換えており、書き換えた結果も古い数を残している。§2.3 の例外は、範囲の外のファイルでもコメントに限って直すことを許している。本プロジェクトの較正（テストでも lint でも見つからず、後任が数を写す）に従い「高」とする。
  - 直し方の例＝「M47-02 で…4 欄…にも配った。★M47-04 で調整後の有利の 1 欄が加わり、今は 5 欄（`features/setplay/components/SetplayRangeFields.tsx`。…）」。**識別子の多重集合が動く**（`M47-04` が 1 件増える）。直す場合は、意図した差として `--dump` の差を報告に書くこと（§4-7）。直さない場合は、不採用の理由を Phase C に書くこと。

### 中（M53着手と並行可）

- **中-1　`docs/progress/M52-16-completion-report.md`:254　E-225 の節の数が実際と合わない**
  - 「新規のファイル 13 本はすべて `+` だけ（deletions を持つのは既存の 6 本だけ＝本体 ・lockfile ・台帳 ・注記 2 ・`vite.config.ts`）」と書いてある。しかし同じ節に貼った stat（231-251 行）によると、新規は **12 本**（部品 5 ・フック 3 ・`suggestionInput` 2 ・golden のテスト ・期待値）。deletions を持つ既存のファイルは **5 本**（本体 ・lockfile ・`web/CLAUDE.md` ・`RecipeText.tsx` ・`numericInput.ts`）。`vite.config.ts` は `8 +` で、deletions を持たない。結論（新規のファイルに消えた行は無い）は正しいが、E-225 の照合そのものの節で数を誤っている。後の TS のサブはこの節を型として写す。
- **中-2　`docs/progress/M52-16-completion-report.md`:50（golden の形）／ 設計伝達レポート §4 の「写す型」　className を凍結しない golden の守りを、機械の手順で補うことを型に入れる**
  - golden は、色の付け替えで赤にならないよう、意図して className を持たない（`SetplaySuggestionSection.golden.test.tsx`:184-197 の `ATTRS`）。その結果、分割の途中で className が 1 文字変わっても、golden も既存のテストも緑のままになる。本サブで差が無いことは、レビュー側で多重集合を比べて確かめた（className ・`data-testid` ・`t(...)` ・コメント。差 0）。ただし完了報告の §5.2 には className の行が無い。
  - TS の波の残り 5 本（とくに `ComboEditor` ・`PunishTree` は className が多い）が写すことを考え、「前後のファイル群を連結し、`className=` ・`data-testid=` ・`t(` ・コメントの多重集合を `diff` する」1 行を §7.4 の型に足すことを勧める。

### 低（将来対応）

- **低-1　`web/src/features/setplay/components/SetplaySuggestionSection.tsx`:41-53 ／ 完了報告:304　フックを呼ぶ順の変更の根拠が循環している**
  - `useCharacters` を `useSetplaySuggestions` ・`useMovesByCharacter` の前へ動かした（元＝提案 → 技 → キャラ、新＝キャラ → 提案 → 技）。完了報告は「描画 ・外へ出すものに出ない（golden 差 0）」と書く。しかし golden は `useCharacters` ・`useMovesByCharacter` を記録しない形で差し替えているので、この順は原理的に観測できない。実物では、初回のマウントで `/characters` と技の一覧の要求を出す順が入れ替わりうる（並行に走る ・ページの側でキャッシュ済みの見込みが高いので、実害は無いと見る）。
  - 根拠の書き方を「golden は観測しない。要求は並行で、結果に依存しない」に改めることを勧める。§4-11 の「書き順を変えずに移す」は分岐の書き順の規定なので、違反とはしない。
- **低-2　`docs/progress/M52-16-completion-report.md`:299　`pnpm lint` の EXIT が文中にしか無く、常設の検査の全数が未記入**
  - `pnpm lint`（`tsc --noEmit`）EXIT=0 はコードブロックに入っておらず、出力の写しも無い（`E-126`）。常設の検査の全数は「§11.3」へ送られていて、本レビューの時点では空。`rules-work-map.md` §2.4 によれば、Phase D で `EXIT=` と結果の行が埋まるまでは「確かめていないもの」である。Phase D で埋めることを確かめたい（レビュー側で回したのは 6 本だけ＝artifact-integrity ・code-doc-refs ・import-order ・ui-japanese-literals ・browser-storage-keys と、setplay の vitest）。
- **低-3　`web/src/features/setplay/components/SetplaySuggestionResults.tsx`:10-32 ・:40-42　1 つの `Props`（21 項目）を 2 つの内部の部品へ丸ごと展開している**
  - `SetplaySuggestionStatus` ・`SetplaySuggestionList` は、それぞれ半分ほどの項目しか使わない。今は振る舞いに影響しない。次に項目を足す人が、どちらの部品の項目かを型から読めない。将来、`Pick` で部品ごとの型に分けることを勧める。
- **低-4　`web/src/features/setplay/components/SetplayRangeFields.tsx`:42-50　前からある注記の位置のずれ（書き順どおりに移したもの）**
  - 「調整後の有利 ≥ KA は繋ぎを置けない…」の注記は、直後の `remain == null` の区画（:45）ではなく、その次の `remain-hint` の区画（:50）を指している。元のファイル（基点の 372-380 行）からのずれで、本サブは書き順を守って移しただけなので、本サブの欠陥ではない。直すなら設計伝達レポート §4 の候補として書くこと（中身はコメントだけで、識別子は含まない）。
- **低-5　`docs/handover/code-facts.md`:149　`RowProps` の所在が `SetplaySuggestionSection.tsx` のまま**
  - 生成物で、再生成は設計卓の手番（`D-979`）。完了報告 §10 の 319 行が触れているので、設計伝達レポートで行を名指しすれば足りる。

## 良かった点

- **golden の側の誤りを自分で見つけた**（完了報告 §3.3 の 85 行）。キーの並びつきの `JSON.stringify` で「条件が変わったか」を比べていたため、外から観測できないキーの並びで赤になっていた。`canonical` へ直し、期待値が変わらないことも確かめている。破壊確認が「赤になった」ことを鵜呑みにせず、赤の原因まで読んだ。
- **fixture の重複した React の key を「怪しい振る舞い」と取り違えなかった**（§3.3 の 87 行）。実データで起きない入力だと判定して、fixture の側を直している。
- **観測できない入れ替えを、理由（React 18 の自動のまとめ ・閉包の値）つきで分類した**（`E-872` の型どおり）。
- **行のカバレッジで、処遇の表を見立てから実測へ置き換えた**。分けた後の未通過 2 つが、前の「到達できない」2 つと一致することまで突き合わせている。
- **途中で §4.3 の目安から外れた版（本体 175 行）を見つけ、検索のフックへ切り出して戻した**ことを隠さずに書いている。
- **指示書 §3.1 の節番号の誤り**（`DES-005` §5.21 は確定反撃の節。正しくは §5.6 項目 12）を見つけ、設計伝達レポートへ回している。
- 移したコメントの位置が、ほぼすべて正しい対象の直前にある。JSX のコメントを `//` へ書き換えた 1 か所（`SetplayConditionPanel.tsx`:37）も、文面は 1 文字も変えていない。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- `make e2e` と Vitest の全数は、指示どおり回していない（完了報告 §7 の記録を読んだ）。`check-code-doc-refs.sh --dump` の基点の出力は取り直しておらず、前後の差 0 は完了報告の記録による。
- 不明: `scc` ・`fnlines.js` による前後の数（完了報告 §5.3）は取り直しておらず、正しいかどうかは判断できない。基点の数が RESEARCH-02（`git show origin/main:docs/progress/M52-RESEARCH-02-report.md` の 223 ・256 ・257 行）と一致することだけを確かめた。
- 不明: 設計伝達レポート（§7.4。§1 の常設の golden の行の原稿 ・§4 の写す型）は、本レビューの時点で `docs/handover/design-reports/` に無い。Phase D で作る予定と読んだが、チェックリスト §3 の該当項目は判定できない。`progress-log.md` への索引行も同じ理由で未確認。
- 作業ツリーは変えていない（レビュー側の一時ファイルは scratchpad だけ。`git status --short` は本ファイルの新規を除いて空）。

## 取り込み結果（自動トリアージ）

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 `numericInput.ts` の「4 欄」 | **採用** | 5 欄へ直した（`b133cf9c`）。識別子を足さずに書き、`--dump` の差 0 を保った |
| 中-1 完了報告 §5.5 の本数の誤り | **採用** | 新規 12 本 ・deletions のある既存 5 本へ直した |
| 中-2 className を golden が守らない | **採用** | className の多重集合（105 個）を前後で比べ、差 0 を §5.2 に足した。後の TS のサブが写す型（設計伝達レポート §4）に手順を入れる |
| 低-1 フックの呼ぶ順の根拠 | **採用** | 根拠を書き直した（§8） |
| 低-2 `pnpm lint` の EXIT ・常設の検査 | **採用** | `pnpm lint` をコードブロックへ。常設の検査は §11.3 |
| 低-3 `SetplaySuggestionResults` の Props の丸ごとの展開 | 不採用 | 振る舞いに影響しない。部品ごとの型に分けると props の受け渡しの行が増え、本サブの「書き順を変えずに移す」の範囲を超える。後の候補として設計伝達レポート §4 に書く |
| 低-4 `SetplayRangeFields.tsx` の注記の位置のずれ | 不採用（記録） | 元のファイルからのずれで、書き順を守って移した結果（§4-11）。設計伝達レポート §4 の候補 |
| 低-5 `code-facts.md` の `RowProps` の所在 | 不採用 | 生成物の再生成は設計卓（`D-979`）。設計伝達レポートで行を名指す |

**「高」の不採用は 0 件。**
