# 設計伝達レポート（例外レポート） — `M52-16`（TS の波 1（先導）：`SetplaySuggestionSection.tsx` を分ける ＋ 行のカバレッジの道具）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-07。`/ipf M52-16` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-16-split-setplay-suggestion-section.md` v1.0.0 |
| 実装コミット | ブランチ `claude/adoring-feynman-ayghpk`（push 済み）。着手基点 `a958ad76`。段 0 `e6280137` ・`90de0d45` → 道具 `cd75d46d` → 段 1 `a83182b8` → 台帳 `42d2c5eb` → 取り込み `b133cf9c` ほか（報告の文書のコミットを除く） |
| 関連 | 完了報告 `docs/progress/M52-16-completion-report.md` ／ レビュー `docs/progress/m52-16-review.md` |
| レビュー集計 | 高 1 / 中 2 / 低 5 ＝ 全 8 件。採用 5 / 不採用 3（低-3 ・低-4 ・低-5。理由は §4-5）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ **開発の依存 1 つ追加**（`@vitest/coverage-v8` 4.1.12。§9.4-2 で開発者が承認）／ `internal/` ・`cmd/` ・`docs/design/` ・`followup-backlog.md` ・CI の差分 0 |
| Plan の承認（§9.4） | §9.4-1＝「同じ feature の新しいファイル（推奨）」／ §9.4-2＝「足す（推奨）」（開発者の回答。2026-11-07）。計画は ExitPlanMode で承認 |
| `M52-RESEARCH-02` の報告 | 本ブランチに無かった（調査のブランチが main へ未マージだった）。開発者がマージし、「**レポートはコミットなどはしないでください**」の指示のもと `git show origin/main:…` で読んだ（自ブランチへは取り込んでいない） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-2（`M52-overview` §6 の常設の golden の行の原稿）と §4-1（後の TS のサブが写す型）。**

---

## §1 製造が独自に確定した実装仕様

### 1-1 前後の数

| 見るもの | 前 | 後 |
|---|---|---|
| `scc` 3.7.0（Cx / Lines / Code）`SetplaySuggestionSection.tsx` | 156 / 1,019 / 912 | **25 / 152 / 130** |
| 同、分けた 10 ファイルの合計 | 156 / 1,019 / 912 | 149 / 1,481 / 1,299 |
| TS の「Cx 60 超 または Lines 600 超」の表 | 13 本 | **12 本**（本ファイルが外れた） |
| 関数 ・部品の最大（`fnlines.js`） | 本体 673 行 ・自身 76 ／ `SuggestionRow` 246 ・21 | **最長 135 行（`useSetplaySuggestionAdopt`）・自身の最大 20（`SetplaySuggestionStatus`）**。§4.3 の目安に当たるもの 0 |
| 行のカバレッジ（`src/features/setplay` の全テスト） | 本ファイル 行 172/172 ・分岐 228/230 | 分けた 10 ファイルとも行 100%。分岐の未通過は `useSetplaySuggestionSearch.ts` の 2 腕だけ（前の「到達できない」2 つが移った先） |
| 段 0 の golden | 41/41 | **41/41（期待値を再生成していない＝差 0）** |
| 識別子の多重集合（`check-code-doc-refs.sh --dump`） | 830 行 | **差 0**（注記の追随 ・台帳の書き込みの後も） |
| testid ／ `t("setplay.…")` ／ `className=` の多重集合 | 57 ／ 81 ／ 105 | 差 0 ／ 差 0 ／ 差 0 |
| Vitest ・E2E | 300 ファイル ・4,180 本 ／ — | 302 ・4,235 本 ／ 595 passed（✘ 0） |

段 0 で固定した怪しい振る舞い＝**なし**。

分けた先（推測で名付けた＝§9.2）＝`hooks/useSetplaySuggestionConditions.ts`（条件）・`hooks/useSetplaySuggestionSearch.ts`（適用中の検索と 4 つの入口）・`hooks/useSetplaySuggestionAdopt.ts`（行の採用）・`components/SetplayConditionPanel.tsx` ・`SetplayRangeFields.tsx` ・`SetplaySuggestionResults.tsx` ・`SetplaySuggestionRow.tsx` ・`SetplayAdoptPanel.tsx` ・`suggestionInput.ts`（純粋関数）。`export` は `SetplaySuggestionSection(Props)` だけで不変。

### 1-2 `M52-overview` §6 の常設の golden の行の原稿

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `SetplaySuggestionSection golden`（`web/src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx`） | `M52-16` | セットプレイ自動提案の部品の、操作の列ごと ・各手番の後の **DOM の木**（タグ ・testid ・状態の属性 ・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**）と、**外へ出したものの列**（提案のフックへ渡した条件〔キーを並べた形で変わったときだけ〕・中断 ・`setupApi.create` の引数 ・`invalidateQueries` のキー ・`onAdopted`、呼ぶ順のまま）。40 シナリオ（ja 36 ・en 4 ・キーボード 1 を含む）。期待値＝`web/src/features/setplay/components/testdata/setplay-suggestion-section.golden.json` | 提案の部品の表示 ・文言（**ja ・en のロケールの `setplay.*` ・`setupResult.*` を含む**）・testid ・属性 ・欄の検証 ・API へ渡す条件 ・採用の保存の形 ・無効化と通知の順を変える ／ **`GetSuggestionsParams` ・`CreateSetupInput` のフィールドを足す ・名前を変える** ／ `VerifiedConditionsField` ・`SetplayLimitationNotice` ・`SetplayTargetPicker` の描画を変える（子として本物を描く）。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx` |

表の後の注記の原稿＝**★観測できない入れ替え**＝同じ呼び出しの中の state の更新どうし（React 18 の自動のまとめ。`runSearch` ・`runSafeJump` ・`cancelSearch` の setter の順、作成の `onSuccess` の setter と `onAdopted` の順）。**★`onAdopted` の中の「無効化 → 呼び手への通知」と `buildParams` の `...overrides` の位置は赤になる**（段 0 の入れ替え #1 ・#5 ・段 1 の破壊確認 #1）。

### 1-3 設計書の `<pkg>/<file>` の行

`docs/design/` に `SetplaySuggestionSection` ・`features/setplay/components` を指す行は 0（`grep` で確かめた）。直すものは無い。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 |
|---|---|
| §9.4-1 切り出した先の置き場 | 同じ feature の新しいファイル（推奨） |
| §9.4-2 `@vitest/coverage-v8` 4.1.12 を足すか | 足す（推奨）。新しく入るのは 14 パッケージ（MIT ・BSD-3-Clause ・ISC のみ）・`pnpm audit` 前後とも同じ 3 moderate ・`app-build-supplychain-check.sh` 前後とも EXIT=0 で差 0 |
| 必読の `M52-RESEARCH-02-report.md` が本ブランチに無い | 開発者が main へマージ ・「コミットなどはしないでください」⇒ `git show origin/main:` で読んだ |

### 3-2 推測で進めた点

- golden の形（1 本の JSON ・`TACPENDIUM_UPDATE_GOLDEN=1` の流用 ・置き場 `components/testdata/`）。`toMatchFileSnapshot` は `-u` が他のスナップショットも巻き込むため採らなかった。
- 部品 ・フック ・ファイルの名前と境目（条件 ／ 検索 ／ 結果 ／ 行の採用。変更の履歴が「条件の欄」と「結果の行の採用」に集まるため）。
- フックの呼ぶ順を 1 か所変えた（`useCharacters` を `useSetplaySuggestions` の前へ。検索のフックが安全飛びの値を受け取るため）。描画 ・外へ出す値は変わらない。初回のマウントで `/characters` と技の一覧の要求の順が入れ替わりうる（並行 ・互いに依らない）。golden はこの順を記録しない（レビュー 低-1）。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 後の TS のサブが写す型（★`D-1286` の残り 5 本の指示書へ）

1. **golden の形**＝シナリオ（操作の列）× 各手番の後の `{ step, dom, effects }`。`dom` は要素の木を 1 行ずつ（タグ ・testid ・状態の属性 ・入力の値 ・disabled ・focus ・自身の文言）、**className は持たない**。`effects` は差し替えたモジュールの呼び出し ・`QueryClient` の `invalidateQueries`（実物の関数を包む）・props のコールバックを **1 本の列に呼ぶ順で**。条件の変化は**キーを並べた形で比べる**（キーの並びは外から観測できない。並びつきの `JSON.stringify` で比べると、意味の無い並びの違いで赤になった）。比較は `toEqual` で丸ごと。
2. **直列化の置き場と更新**＝`<部品のディレクトリ>/testdata/<名前>.golden.json`、`TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run <file>`（vitest は `web/` を root に走るため、パスは `join(process.cwd(), "src/…")`。jsdom では `import.meta.url` がファイルの URL にならない）。
3. **言語**＝`react-i18next` をスタブにせず `@/lib/i18n` を import し、シナリオごとに `await i18n.changeLanguage(…)`（`afterAll` で ja に戻す）。ja を既定に、en を数シナリオ。
4. **キーボード**＝独自のキー処理が無いなら「無い」と書き、`@testing-library/user-event`（既に devDependencies）のネイティブ操作で 1 シナリオ（クリック → 打鍵 ／ `tab()` ／ focus して `{Enter}` ・`" "`）。
5. **非同期の落ち着かせ方**＝各手番の後に `act(async () => setTimeout 0)` を 5 回（TanStack の通知が `setTimeout(0)` で配られるため）。3 回連続で緑 ・警告 0 を確かめる。
6. **fixture の注意**＝**行の React の key が重ならない入力にする**（重なると件数と行の数が食い違う描画を凍結しかけた。サーバが返さない入力）。
7. **golden が守らないものの補い**（レビュー 中-2）＝**className ・testid ・`t("…")` の多重集合を、前後のファイル群で `grep -oE` して `diff`** する。本サブの式：`grep -oE 'className=("[^"]*"|\{\`[^\`]*\`\}|\{[^}]*\})'` ・`grep -oE 'data-testid=\{?["\`][^"\`]+["\`]|testIdPrefix="[^"]+"|fieldsetTestId="[^"]+"'` ・`grep -oE 't\(["\`]setplay\.[^"\`]+["\`]'`（前は `git show <基点>:<file>`）。
8. **関数ごとの数え方**＝`M52-RESEARCH-02` §1.4 の `fnlines.js` を逐語で scratchpad へ写し、`cd web/src && node fnlines.js /home/user/combomgr/web/node_modules/typescript 0 <files>`。`scc` は `GOBIN=<scratchpad>/bin go install github.com/boyter/scc/v3@v3.7.0`。
9. **行のカバレッジの取り方**＝`cd web && pnpm exec vitest run --coverage --coverage.include='src/features/<feature>/**' src/features/<feature>`。分岐ごとの未通過は `--coverage.reporter=json --coverage.reportsDirectory=<scratchpad>/cov` の `coverage-final.json` の `b` が 0 の腕を `branchMap` で行へ引く。**段 0 を置いた直後に測ると、見立てで見落とした分岐が出る**（本サブでは 6 腕＝足した 4 ・到達できない 2）。
10. **置き場の判断の材料**＝変更の履歴が集まる境目で切った。分けた先のファイル数は 9 本になったが、`vi.mock` は部品の外のモジュールを指すため既存のテストは 1 行も直さずに済んだ（`ComboEditor` の列は子の部品のパスを `vi.mock` しているため、同じにはならない＝`M52-RESEARCH-02` §4.2）。
11. **途中で目安から外れたら**＝state ごと別のフックへ移す（本サブでは検索の state を残した版で本体 175 行になり、`useSetplaySuggestionSearch` へ切り出した）。

### 4-2 指示書 §3.1 の節番号の誤り

`docs/design/05-screen-design.md` **§5.21 は確定反撃マイリスト**の節である。セットプレイ自動提案は **§5.6 項目 12**（653 行〜）。後の TS のサブの指示書で同じ書き方を写さないよう、テンプレートの側で直してほしい（割付の候補＝設計卓。新規の followup は要らない見込み）。

### 4-3 `code-facts.md` の古い行

`docs/handover/code-facts.md` 149 行の `RowProps` の所在が `SetplaySuggestionSection.tsx` のまま（生成物。再生成は設計卓＝`D-979`）。分けた後の所在＝`web/src/features/setplay/components/SetplaySuggestionRow.tsx`。

### 4-4 followup の候補（新規登録）

| スラッグ | 何が起きるか | 根拠 | 割付の候補 |
|---|---|---|---|
| `setplay-filler-hint-comment-offset` | 「調整後の有利 ≥ KA は繋ぎを置けない…」の注記が、直後の区画（空欄のとき）ではなく、その次の区画（≥ KA のとき）を指している。元のファイルからのずれで、書き順を守って移したため残した | `web/src/features/setplay/components/SetplayRangeFields.tsx` 42〜50 行（基点の `SetplaySuggestionSection.tsx` 372〜380 行）・レビュー 低-4 | セットプレイを次に触るサブ（コメントだけ。識別子を含まない） |
| `setplay-results-props-split` | `SetplaySuggestionResults` の Props（21 項目）を内部の 2 部品へ丸ごと渡している。項目を足す人がどちらの部品のものか型から読めない | `web/src/features/setplay/components/SetplaySuggestionResults.tsx` 10〜42 行 ・レビュー 低-3 | 同上（`Pick` で部品ごとの型へ。振る舞いは不変） |

### 4-5 レビュー指摘の繰越（不採用 3 件の理由）

- 低-3（Props の丸ごとの展開）＝振る舞いに影響しない。分けると受け渡しの行が増え、「書き順を変えずに移す」の範囲を超える ⇒ §4-4 の候補。
- 低-4（注記の位置）＝元からのずれ ・書き順を守った結果 ⇒ §4-4 の候補。
- 低-5（`code-facts.md`）＝再生成は設計卓 ⇒ §4-3。

### 4-6 progress-log のマージ

`docs/progress/progress-log.md` の末尾へ本サブの索引行を足した。main 側にも `M52-RESEARCH-02` の索引行（6 行）が末尾に足されているため、マージで同じ位置の追記どうしが重なる見込み（解消は両方を残すだけ）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat a958ad76 -- internal/ cmd/ migrations/ docs/design/ .github/` は空。
- 既存の `SetplaySuggestionSection.test.tsx`（70 本）・`ComboDetailPage.setupDelete.test.tsx` の `vi.mock` のパスは 1 行も変えていない。
- `lib/query-keys.invalidation.test.ts` 171 行の「(SetplaySuggestionSection)」は今も正しい（無効化は本体に残った）。
- ロケール（`web/src/locales/*.json`）の差分 0。

## §6 CHANGE 起票のたたき台

なし（振る舞いを変えない。台帳 `web/CLAUDE.md` §1 #15 には既存の `CHANGE-293` を書いただけ。マイグレ 0）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映＝設計担当）。

1. **golden の「変わったか」の判定に、外から観測できない性質（オブジェクトのキーの並び）を混ぜると、破壊確認が偽の赤を出す。** 赤になったら「赤であること」で満足せず、差の中身を読んで原因が入れ替えそのものかを確かめる。比較はキーを並べた形にする。
2. **fixture の React の key の重なりは、描画を壊したまま golden に凍結しうる**（件数 2 件で行が 3 つ）。凍結の前に、件数の表示と行の数が合っているかを 1 度読む。
3. **段 0 の直後に行のカバレッジを取ると、テストの名前からの見立てで見落とした分岐が出る**（本サブでは 6 腕）。道具の追加は段 0 の初版の後 ・段 1 の前に置くと、凍結の追加が「変える前の実装」で間に合う。
