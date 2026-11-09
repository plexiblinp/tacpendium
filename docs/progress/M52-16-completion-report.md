# M52-16 完了報告——TS の波 1（先導）：`SetplaySuggestionSection.tsx` を分ける ＋ 行のカバレッジの道具

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-16-split-setplay-suggestion-section.md` v1.0.0 |
| ブランチ | `claude/adoring-feynman-ayghpk`（main ・detached ではないため `git switch -c` は打っていない） |
| 着手基点 | `a958ad76bff5ec82d2ff6bd996232ab9bc14d013` |
| コミット | 段 0 `e6280137` ・`90de0d45` ／ 道具 `cd75d46d` ／ 段 1 `a83182b8` ／ 台帳 `42d2c5eb` ／ 取り込み `b133cf9c` ／ 報告 `f75f8004` ・`a2ceedd2` ・`806f0108` ほか |
| 作成 | 製造担当（Claude Code）/ 2026-11-07 |

---

## 1. 要約

- **段 0**＝描画の結果と外へ出したものの全体を凍結する golden（`SetplaySuggestionSection.golden.test.tsx`・**41 本＝シナリオ 40 ＋ 集合の一致 1**。期待値 `components/testdata/setplay-suggestion-section.golden.json`）。本物の i18n（ja 36 ＋ en 4 シナリオ）・キーボード 1 シナリオを含む。**期待値は分ける前の実装で作り、prod を触る前にコミットした。**
- **道具**＝`@vitest/coverage-v8` **4.1.12** を devDependencies に足し、`vite.config.ts` の `test.coverage` を置いた（`--coverage` を付けたときだけ走る。CI は変えていない）。
- **段 1**＝本体 673 行 ・自身の分岐 76 の部品と、`SuggestionRow` 246 行を、**フック 3 本 ・部品 5 ファイル ・純粋関数 1 ファイル**へ分けた。**分けた後の最大は 121 行（部品の本体）・自身の複雑度 20**（§4.3 の目安＝150 行 ・30 の内）。
- **段 0 の golden は段 1 の後も差 0**（期待値を再生成していない）。識別子の多重集合（`check-code-doc-refs.sh --dump`）・testid の多重集合 ・ロケールのキーの集合も前後で同じ。
- `scc`＝`SetplaySuggestionSection.tsx` 156 / 1,019 / 912 → **25 / 152 / 130**。TS の「Complexity 60 超 または Lines 600 超」の表から外れた（13 本 → 12 本）。
- 台帳 `web/CLAUDE.md` §1 #15 の空けた欄に `CHANGE-293` を書いた。

## 1.1 Plan の承認（§9.4 の 2 点・開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-07）:

- §9.4-1 置き場＝「**同じ feature の新しいファイル（推奨）**」
- §9.4-2 道具＝「**足す（推奨）**」
- 必読の `M52-RESEARCH-02-report.md` が本ブランチに無かった件＝「**mainにマージし忘れていました。いまマージをしたのですが閲覧できますか？無理ならレポートを直接渡します。なお受け取る場合レポートはコミットなどはしないでください。**」⇒ `git fetch origin` の後 `git show origin/main:docs/progress/M52-RESEARCH-02-report.md` で読んだ（**自ブランチへは取り込んでいない**＝開発者の指示）。同 §1.4 の `fnlines.js` を逐語で scratchpad へ写して数えた。

その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

| # | 確認 | 結果 |
|---|---|---|
| 1 | 作業ブランチ ・`check-code-doc-refs.sh` | `claude/adoring-feynman-ayghpk` ／ EXIT=0「どの種類もベースラインから増えていない」 |
| 2 | `scc`（3.7.0。`GOBIN=<scratchpad>/bin go install github.com/boyter/scc/v3@v3.7.0`） | 156 / 1,019 / 912（RESEARCH-02 §2.1 と一致） |
| 2 | 関数 ・部品（`fnlines.js`） | 本体 673 行 ・自身 76 ・内側込み 96 ／ `SuggestionRow` 246 ・21 ・31（同 §2.2 と一致） |
| 3 | 通っていない分岐 | §3.2（行のカバレッジで実測） |
| 6 | `--dump` の前 | 830 行（scratchpad に保存） |
| 7 | 段 (ii) の基準値 | Vitest 300 ファイル ・4,180 本 EXIT=0 ／ `go test -count=1 ./...` EXIT=0（`ok` 72 行 ・FAIL 0）／ `make test-go-debug` EXIT=0（`ok` 73 行 ・FAIL 0） |

**気づいた点**＝指示書 §3.1 の「`docs/design/05-screen-design.md` §5.21（セットプレイ自動提案）」は、実際には確定反撃マイリストの節である。セットプレイの提案は **§5.6 項目 12**（＋ §5.9 の成立条件）に在る。こちらを読んだ（設計伝達レポート §1 に書く）。

## 3. 段 0——安全網（prod を触る前にコミット `e6280137` ・`90de0d45`）

### 3.1 golden の形（後の TS のサブが写す型）

- **1 シナリオ＝操作の列。各手番の後に `{ step, dom, effects }` を 1 つ積む。**
  - `dom`＝セクション配下の要素を木の順に 1 行ずつ。タグ ・`data-testid` ・`type` ・`role` ・`aria-label` ・`aria-pressed` ・`aria-expanded` ・`data-state` ・`placeholder` ・`min` ・`max` ・`for` ・`lang` ・入力の値 ／ checked ・`option` の selected ・disabled ・focus の有無と、自身の文言（子の要素の文言は含めない）。**className は持たない**（色の付け替えで赤にしない）。
  - `effects`＝**1 本の列に呼ぶ順で**：提案のフックへ渡した条件（キーを並べた形で前回と違うときだけ）・`cancelSetplaySuggestions` の引数 ・`setupApi.create` の引数 ・`queryClient.invalidateQueries` のキー（実物の `QueryClient` の関数を包んで記録）・`onAdopted`。**トーストは本部品に無い。**
- 比較は `toEqual` で丸ごと。期待値の更新＝`TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx`（Go の波の常設 golden と同じ環境変数。`toMatchFileSnapshot` は `-u` が他のスナップショットも巻き込むため採らなかった＝推測で決めた）。
- 置き場＝`web/src/features/setplay/components/testdata/`（Go の波の `testdata/*.json` に揃えた＝推測）。20,989 行 ・1.5 MB。
- 言語＝`react-i18next` をスタブにせず `@/lib/i18n` を読み、シナリオごとに `i18n.changeLanguage`（先例＝`components/Header.test.tsx`）。en は `ka-null-en` ・`en-conditions-all-modes` ・`en-results-and-adopt` ・`en-safe-jump-adopt` の 4 本（＋ ja 36 本）。
- キーボード＝**本部品は独自のキー処理を持たない**（`onKeyDown` 等 0 件）。`user-event` のネイティブ操作（欄のクリックで全選択 → 打鍵 ／ Tab で次の欄 ／ ボタンへ focus して Enter ・Space）で 1 シナリオ（`keyboard`）。
- シナリオ（40）＝KA null（ja ・en）／ 種別 ・ダメージ 0 ・特定の技の選択と解除 ／ 遅い警告（KA 80 ・79）／ 重ねる ・汚連携 ・有利調整の欄の不正値と押せなさ ／ 使っていないモードの不正な欄の既定値 ／ 安全飛び（値あり ・無し ・一部だけ ・接近の注記）／ 絞り込み 3 つとモード ／ 読み込み中 ・中断 ・誤り ・負 KA ・空（通常 ・絞り込み中 ・調整後≥KA）／ さらに表示と取得中の中断 ・上限 ／ 打ち切り（行あり ・0 件）／ 不採用と次の検索での戻り ／ 採用（重ね ・汚連携 ・名前の無い技 ・有利調整 ・安全飛び ・前ジャンプ無し ・保存中 ・409 ・500 ・API 以外の誤り ・空白の名前 ・取消 ・2 行続けて）／ 技の一覧が読み込み中 ／ en 3 本 ／ キーボード。

### 3.2 通っていない分岐の処遇の表（`--coverage` で実測。分ける前の実装 ・`src/features/setplay` の全テスト）

段 0 の初版（38 シナリオ）の後に測ったところ、本ファイルの分岐で通っていない腕は 6 つだった。

| 行（基点） | 分岐 | 処遇 | 理由 |
|---|---|---|---|
| 124 ・677 | `movesQ.data ?? []` の右 | **足した**（`moves-loading`） | 技の一覧の読み込み中に到達できる |
| 160 | `nMax ?? 0` の右 | **足した**（`other-mode-invalid-fields-defaulted`） | 重ねるの最大が不正のまま汚連携で押す |
| 167 | `gMax ?? GAP_G_MAX` の右 | **足した**（同上） | 汚連携の最大が不正のまま重ねるで押す |
| 187 | `runSafeJump` の `if (v == null) return` | **到達できない** | 値の無い種類のボタンは `disabled`（押しても呼ばれない）。golden の `filler-no-safe-jump-values` が押して何も起きないことを固定 |
| 202 | `showMore` の `prev == null ? prev` | **到達できない** | 「さらに表示」は `applied != null` のときだけ描く |

足した後＝**本ファイル 行 172/172（100%）・分岐 228/230（99.13%）**。残る 2 つは上の「到達できない」。

### 3.3 呼ぶ順の入れ替え（段 1 の前・基点の実装で。`M52-overview` §4-10 ・§4-11）

1 か所ずつ書き換え、golden を回し、scratchpad の控えから `cp` で戻した（`git status --short` は golden のテストと `testdata/` の 2 行だけ＝当時は未コミット）。

| # | 入れ替え | 結果 | 判定 |
|---|---|---|---|
| 1 | 採用の通知の中の `invalidateQueries` ↔ `onAdopted?.()` | **赤 6 本**（`adopt-*` 5 ・`keyboard`） | 観測できる |
| 2 | 作成の `onSuccess` の `setEditing ・setDuplicate` ↔ `onAdopted()` | 緑 | **原理的に観測できない**（React 18 の自動のまとめ＝同じ呼び出しの中の state の更新は呼び出しの後にまとめて反映。`onAdopted` の時点で描画は変わっていない）。`E-872` |
| 3 | `cancelSearch` の `cancelSetplaySuggestions` ↔ `setApplied(null)` | 緑 | **原理的に観測できない**（渡す `applied` は閉包の値で、`setApplied` の前後で同じ ・state はまとめて反映） |
| 4 | `runSafeJump` の `setRemainText` を `setApplied` の直前へ | 緑 | 同上（state の更新どうし） |
| 5 | `buildParams` の `...overrides` を末尾から先頭へ | **赤 5 本**（`filler-fields-and-safe-jump` ・`result-filters` ・`adopt-safe-jump` ・`adopt-safe-jump-no-jump-forward` ・`en-safe-jump-adopt`） | 観測できる |
| 6 | `runSearch` の 4 つの setter の順を逆に | 緑 | 原理的に観測できない（state の更新どうし） |

**★途中で見つけたこと**＝最初の試しで #5 を「`...overrides` を先頭に足すだけ」（末尾の分を残した）で試したところ、効き目が無いはずなのに `adopt-safe-jump` が赤になった。原因は **golden の側**で、「条件が変わったか」をキーの並びつきの `JSON.stringify` で比べていた。**キーの並びは外から観測できない**（API は決まった順でクエリを組む＝`setplayApi.ts` 51〜85 行 ・TanStack はキーを並べ替えてハッシュする）ため、キーを並べた形で比べるように直した（期待値は不変）。その上で #5 を正しく（末尾から先頭へ移す）試し直した。

**★もう 1 つ**＝初版の fixture で、有利調整の 2 行が同じ React の key（`10#0`）になり、件数 2 件なのに行が 3 つ残る描画を固定しかけた。サーバは同じレシピを 2 行返さないため、fixture の側を別のレシピに直した（**怪しい振る舞いではない**＝実データで起きない入力だった）。

### 3.4 段 0 の 3 回（基点の実装）

```bash
pnpm exec vitest run src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx  # ×3
# run1 EXIT=0  Tests 41 passed (41)
# run2 EXIT=0  Tests 41 passed (41)
# run3 EXIT=0  Tests 41 passed (41)
```

警告（`act` ・key ・stderr）は 0 行（`grep -ciE "warning|not wrapped in act|stderr"` → 0）。

## 4. 道具（`cd75d46d`・§9.4-2 の承認のもと）

| 項目 | 値 |
|---|---|
| 足したもの | `@vitest/coverage-v8` **4.1.12**（`web/package.json` の devDependencies。pnpm が完全一致で書いた＝vitest 4.1.12 の peer と同じ版） |
| ライセンス | 本体 MIT。新しく入った 13 個＝`@bcoe/v8-coverage` ・`ast-v8-to-istanbul` ・`has-flag` ・`html-escaper` ・`js-tokens@10` ・`magicast` ・`make-dir` ・`supports-color@7` が MIT、`istanbul-lib-coverage` ・`istanbul-lib-report` ・`istanbul-reports` が BSD-3-Clause、`semver@7.8.6` が ISC（各 `package.json` の `license` を読んだ）。**すべて許可リスト** |
| 間接を含む数 | `pnpm add` の出力「Packages: +14 -1」＝本体 ＋ 13。`-1` は vitest の lock の行が peer つきの名前へ付け替わっただけ |
| 保守 | 4.1.12 は 2026-10-15 公開（vitest 本体と同じ版 ・同じ monorepo） |
| `pnpm audit` | 前 3 moderate（`react-router` 2 ・`postcss-selector-parser` 1）→ 後 **同じ 3 件**（増えていない） |
| `app-build-supplychain-check.sh` | 前 EXIT=0 ・後 EXIT=0。総合判定は前後とも CAUTION で、出力の差分は 0 行（時刻の行を除いて `diff`） |
| 設定 | `vite.config.ts` の `test.coverage`＝`provider: "v8"` ・`reportsDirectory: "coverage"` ・`reporter: ["text", "json-summary"]`。**`--coverage` を付けたときだけ走る**。CI のワークフローは触っていない |

取り方（後のサブが写すコマンド）:

```bash
cd web
pnpm exec vitest run --coverage --coverage.include='src/features/setplay/**' src/features/setplay
# 分岐ごとの未通過を見るとき（出力先は作業ツリーの外へ）
pnpm exec vitest run --coverage --coverage.include='src/features/setplay/**' \
  --coverage.reporter=json --coverage.reportsDirectory=<scratchpad>/cov src/features/setplay
```

## 5. 段 1——分割（`a83182b8`）と前後の比較

### 5.1 切れ目（名前と形は推測で置いた＝§9.2）

| 新しい単位 | 置き場 | 中身（書き順を変えずに移した） |
|---|---|---|
| `useSetplaySuggestionConditions` | `hooks/useSetplaySuggestionConditions.ts` | 条件の state 15 個 ・欄の解釈 ・`toggleType` ・`buildParams` ・押せるか（`currentModeFieldsValid` 等） |
| `useSetplaySuggestionSearch` | `hooks/useSetplaySuggestionSearch.ts` | 適用中の検索 ・安全飛びの種類 ・不採用 ・中断の state と `runSearch` ・`runSafeJump` ・`showMore` ・`cancelSearch` ・`dismiss` |
| `useSetplaySuggestionAdopt` | `hooks/useSetplaySuggestionAdopt.ts` | 旧 `SuggestionRow` の採用の state ・作成の mutation ・`startAdopt` ・`confirmAdopt`、名前と技の選択の変更（旧 JSX の中の関数を、文の順を変えずに `changeName` ・`changeJumpAttack` へ） |
| `SetplayConditionPanel` ＋ 内部の 4 部品 | `components/SetplayConditionPanel.tsx` | 条件パネルの区画（種別 ・特定の技 ・モード ・絞り込み ・提案を出す ・遅い警告） |
| `SetplayFillerFields` ・`SetplayGapRangeFields` ・`SetplayNRangeFields` ・`SetplaySortSwitch` | `components/SetplayRangeFields.tsx` | モードごとの数値の欄と並び |
| `SetplaySuggestionResults` ＋ 内部の 2 部品 | `components/SetplaySuggestionResults.tsx` | 状態の表示 ・件数 ・行の列 ・さらに表示 ・打ち切り |
| `SetplaySuggestionRow`（旧 `SuggestionRow`） | `components/SetplaySuggestionRow.tsx` | 行の見出しと採用 ／ 不採用のボタン |
| `SetplayAdoptPanel` | `components/SetplayAdoptPanel.tsx` | 旧 `editing && !alreadyAdopted` の区画 |
| `parseIntInRange` ・`selectAllOnFocus` ・`suggestionKey` | `suggestionInput.ts` | そのまま移した（`export` を足しただけ）。純粋関数のテスト `suggestionInput.test.ts`（14 本）を足した |
| `SetplaySuggestionSection`（残り） | 元のファイル | フックの組み立て ・技名の表 ・KA null の早期の return ・採用の通知（`invalidateQueries` → `onAdopted`）・結果の派生の値 ・2 つの部品の配置 |

- **`export` は `SetplaySuggestionSection` の名前と `Props` の形を変えていない**（使う所＝`pages/ComboDetailPage.tsx`。`ComboDetailPage.setupDelete.test.tsx` の `vi.mock` のパスも不変）。既存のテスト `SetplaySuggestionSection.test.tsx`（70 本）の `vi.mock` は部品の外のモジュールを指すため、**1 行も直していない**。
- **置き場の判断の材料**（§9.4-1・`M-278`）＝RESEARCH-02 §2.3 の履歴（`M19`＝採用 ・確認できた条件 ／ `M47`＝モード ・安全飛び ・絞り込み ・中断 ／ `M50-03`＝色）が「条件の欄」「結果の行の採用」に集まる。その境目で切った（条件＝`SetplayConditionPanel` ・`SetplayRangeFields` ・条件のフック ／ 採用＝`SetplaySuggestionRow` ・`SetplayAdoptPanel` ・採用のフック）。
- 新しく書いた TSDoc ・コメントに識別子は書いていない（§4-8）。既存のコメントは識別子ごと移し、直後の 1 文と読み合わせた。

### 5.2 前後の比較（§4.4）

| # | 見るもの | 前 | 後 | 判定 |
|---|---|---|---|---|
| 1 | Vitest ・E2E ・`go test` ・golden | §2（基準値） | §7 | 緑 |
| 2 | `export` の名前と型 | `SetplaySuggestionSection(Props)` | 同じ | 同じ |
| 3 | 移したコードを指す注記 | — | §5.4 | 走査済み |
| 4 | `scc`（ファイル） | 156 / 1,019 / 912 | §5.3 | 表 |
| 6 | 守られていない分岐 | §3.2 | 段 1 で到達可能になった分岐＝`suggestionInput.ts` の境界（純粋関数のテストを足した） | — |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 ／ `--dump` 830 行 | EXIT=0 ／ `diff` → **差 0**（台帳の書き込みの後も差 0） | 同じ |
| 10 | 段 0 の golden | 41/41 | **41/41（期待値を再生成していない）** | 差 0 |
| — | 行のカバレッジ | §5.3 | §5.3 | 表 |
| — | testid | 57 個（多重集合） | `diff` → 差 0 | 同じ |
| — | ロケールのキー | `t("setplay.…")` 81 種（多重集合） | `diff` → 差 0 | 同じ（`referenced-keys.test.ts` ・`locales.test.ts` は §7 の全数で緑） |
| — | className（golden が持たないもの＝レビュー 中-2） | `className=` 105 個（属性の式の多重集合） | `diff` → 差 0 | 同じ |

### 5.3 複雑度 ・行数 ・行のカバレッジ（前 → 後）

`scc` 3.7.0（Complexity / Lines / Code）:

| ファイル | 前 | 後 |
|---|---|---|
| `components/SetplaySuggestionSection.tsx` | 156 / 1,019 / 912 | **25 / 152 / 130** |
| `components/SetplayConditionPanel.tsx` | — | 10 / 259 / 240 |
| `components/SetplayRangeFields.tsx` | — | 24 / 230 / 218 |
| `components/SetplaySuggestionResults.tsx` | — | 23 / 191 / 179 |
| `components/SetplaySuggestionRow.tsx` | — | 6 / 109 / 99 |
| `components/SetplayAdoptPanel.tsx` | — | 9 / 106 / 97 |
| `hooks/useSetplaySuggestionConditions.ts` | — | 34 / 143 / 115 |
| `hooks/useSetplaySuggestionAdopt.ts` | — | 13 / 174 / 138 |
| `hooks/useSetplaySuggestionSearch.ts` | — | 3 / 89 / 66 |
| `suggestionInput.ts` | — | 2 / 28 / 17 |
| 合計 | 156 / 1,019 / 912 | 149 / 1,481 / 1,299（import と props の受け渡しで行が増えた） |

関数 ・部品（`fnlines.js`。行数 ・自身の複雑度 ・内側込み。10 行以上のもの）:

| 前 | 行数 | 自身 | 内側込み |
|---|---|---|---|
| `SetplaySuggestionSection`（本体） | 673 | 76 | 96 |
| `SuggestionRow` | 246 | 21 | 31 |
| `buildParams` | 20 | 9 | 9 |
| `confirmAdopt` | 22 | 3 | 3 |
| `visibleItems.map` の関数 | 27 | 4 | 4 |

| 後 | 行数 | 自身 | 内側込み |
|---|---|---|---|
| `SetplaySuggestionSection` | 121 | 12 | 17 |
| `useSetplaySuggestionConditions` | 120 | 13 | 22 |
| `useSetplaySuggestionAdopt` | 135 | 5 | 15 |
| `useSetplaySuggestionSearch` | 71 | 1 | 3 |
| `SetplayConditionPanel` | 74 | 7 | 7 |
| `SetplayTargetTypeFields` ・`SetplayTargetMoveToggle` ・`SetplayModeSwitch` ・`SetplayResultFilters` | 37 ・30 ・36 ・50 | 2 ・2 ・4 ・2 | 同じ |
| `SetplayFillerFields` ・`SetplayGapRangeFields` ・`SetplayNRangeFields` ・`SetplaySortSwitch` | 72 ・49 ・61 ・25 | 7 ・4 ・5 ・3 | 8 ・4 ・5 ・3 |
| `SetplaySuggestionResults` ・`SetplaySuggestionStatus` ・`SetplaySuggestionList` | 19 ・63 ・71 | 5 ・20 ・4 | 5 ・20 ・6 |
| `SetplaySuggestionRow` ・`SetplayAdoptPanel` | 86 ・92 | 9 ・9 | 9 ・9 |
| `buildParams` ・`confirmAdopt` ・`runSafeJump` | 20 ・22 ・11 | 9 ・3 ・2 | 同じ |

**§4.3 の目安（150 行超 または 自身 30 超）に当たるもの＝0。** 最大は `useSetplaySuggestionAdopt` 135 行 ・`SetplaySuggestionStatus` 自身 20。**★途中で 1 度外れた**＝検索の state を部品に残した版で本体 175 行になり、`useSetplaySuggestionSearch` へ切り出した。

行のカバレッジ（`src/features/setplay` の全テスト。v8 の json から、文の始まりの行 ・分岐の腕を数えた）:

| ファイル | 前 | 後 |
|---|---|---|
| `SetplaySuggestionSection.tsx` | 行 172/172（100%）・分岐 228/230（99.13%） | 行 34/34 ・分岐 27/27 |
| `SetplayConditionPanel.tsx` | — | 行 26/26 ・分岐 24/24 |
| `SetplayRangeFields.tsx` | — | 行 23/23 ・分岐 29/29 |
| `SetplaySuggestionResults.tsx` | — | 行 10/10 ・分岐 42/42 |
| `SetplaySuggestionRow.tsx` | — | 行 6/6 ・分岐 15/15 |
| `SetplayAdoptPanel.tsx` | — | 行 6/6 ・分岐 14/14 |
| `useSetplaySuggestionConditions.ts` | — | 行 34/34 ・分岐 38/38 |
| `useSetplaySuggestionAdopt.ts` | — | 行 47/47 ・分岐 28/28 |
| `useSetplaySuggestionSearch.ts` | — | 行 34/34 ・**分岐 2/4**（未通過＝41 行 `if (v == null)` ・56 行 `prev == null`。§3.2 の「到達できない」2 つが移った先） |
| `suggestionInput.ts` | — | 行 7/7 ・分岐 9/9 |

分岐の総数が 230 → 228 なのは、props の受け渡しで式の形が変わったため（数え方の差。通っていない腕は前後とも同じ 2 つ）。

### 5.4 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 結果 |
|---|---|---|
| (1) 旧位置 `SetplaySuggestionSection.tsx:<行>` | リポジトリ全体を `grep` | コードには 0 件。`docs/` の歴史記録に 10 件（完了報告 ・レビュー ・設計伝達レポート ・監査）＝書き換えない |
| (2) 前提の語（`SuggestionRow` ・`parseIntInRange` ・`selectAllOnFocus` ・`suggestionKey`） | `web/src` ・`web/e2e` ・`internal` ・`cmd` ・`scripts` | `features/setplay/` の外に 0 件 |
| (3) 素のファイル名の前後 | 同上で `SetplaySuggestionSection` | **2 件を直した**＝`features/combo/numericInput.ts` 26 行（数値の欄は `SetplayRangeFields.tsx` へ移った）／ `features/combo/components/RecipeText.tsx` 22 行（レシピの組み立ては行の部品へ移った）。残り＝`lib/query-keys.invalidation.test.ts` 171 行（無効化は本体に残った＝正しい）・`adoptName.ts` 4 行（切り出し元の歴史の記述＝正しい） |
| (4) `docs/design/` の `<pkg>/<file>` | `grep -rn "SetplaySuggestionSection\|setplay/components" docs/design` | 0 件 |

**気づいた点（直していない）**＝`numericInput.ts` の同じ注記は「条件パネルの 4 欄」と数えているが、有利調整の「調整後の有利」の欄（`M47-04`）も `NO_SPINNER` を使っており、実際は 5 欄である。分割とは関係の無い前からの失効なので直していない（設計伝達レポート §4 に候補として書く）。

### 5.5 変更統計（`E-225`。`git diff --stat a958ad76`）

```
 web/CLAUDE.md                                      |     2 +-
 web/package.json                                   |     1 +
 web/pnpm-lock.yaml                                 |   119 +-
 web/src/features/combo/components/RecipeText.tsx   |     2 +-
 web/src/features/combo/numericInput.ts             |     3 +-
 .../setplay/components/SetplayAdoptPanel.tsx       |   106 +
 .../setplay/components/SetplayConditionPanel.tsx   |   259 +
 .../setplay/components/SetplayRangeFields.tsx      |   230 +
 .../components/SetplaySuggestionResults.tsx        |   191 +
 .../setplay/components/SetplaySuggestionRow.tsx    |   109 +
 .../SetplaySuggestionSection.golden.test.tsx       |   826 +
 .../components/SetplaySuggestionSection.tsx        |   975 +-
 .../setplay-suggestion-section.golden.json         | 20989 +++++++++++++++++++
 .../setplay/hooks/useSetplaySuggestionAdopt.ts     |   174 +
 .../hooks/useSetplaySuggestionConditions.ts        |   143 +
 .../setplay/hooks/useSetplaySuggestionSearch.ts    |    89 +
 web/src/features/setplay/suggestionInput.test.ts   |    47 +
 web/src/features/setplay/suggestionInput.ts        |    28 +
 web/vite.config.ts                                 |     8 +
 19 files changed, 23375 insertions(+), 926 deletions(-)
```

**新規のファイル 12 本はすべて `+` だけ**（deletions を持つのは既存の 5 本だけ＝本体 ・lockfile ・台帳 ・注記 2。`package.json` ・`vite.config.ts` は追加だけ）。（★初版は「13 本 ／ 6 本」と誤って書いた＝レビュー 中-1 で是正）

## 6. 破壊確認（指示書 §4.5。段 1 の後のコードで。1 か所ずつ壊し、scratchpad の控えから `cp` で戻した）

| # | 壊したもの | 結果（`pnpm exec vitest run src/features/setplay/components`） |
|---|---|---|
| 1 | **分けた後に親が決める順**＝本体の採用の通知の `invalidateQueries` ↔ `onAdopted?.()` | EXIT=1 ・**6 failed** / 116（`adopt-meaty-save` ・`adopt-gap-and-unknown-name` ・`adopt-filler` ・`adopt-safe-jump` ・`adopt-saves-twice-with-on-adopted` ・`keyboard`） |
| 2 | 切り出したフックの分岐＝`useSetplaySuggestionConditions` の汚連携の `&& !gMaxBelowMin` を消す | EXIT=1 ・**3 failed**（既存「汚連携: 最小 > 最大の間は押せず、直すと押せる」・golden `gap-fields` ・`en-conditions-all-modes`） |
| 3 | 切り出したフックの分岐＝`useSetplaySuggestionSearch` の安全飛びの `approachOnly: false` を消す | EXIT=1 ・**3 failed**（既存「安全飛びのボタンは接近の絞り込みを掛けない…」・golden `filler-fields-and-safe-jump` ・`result-filters`） |

3 本とも **`error TS` ・`SyntaxError` ・`Transform failed` ・`build failed` の行は 0**（赤は比較の失敗）。#1 の差の抜粋：

```
- Expected
+ Received
        {
+         "ev": "onAdopted",
+       },
+       {
          "ev": "invalidateQueries",
```

戻した後の `git status --short` は空。

## 7. テスト（段 (ii)）

段 1 ・台帳の後（`42d2c5eb`）に、出力を全量ファイルへ落として回した（パイプで切っていない）。

```bash
S=<scratchpad>
(cd web && pnpm install --frozen-lockfile > $S/install-after.txt 2>&1; echo "EXIT=$?")   # EXIT=0
go test -count=1 ./... > $S/go-after.txt 2>&1; echo "EXIT=$?"                             # EXIT=0
grep -cE "^(--- FAIL|FAIL)" $S/go-after.txt                                               # 0（ok 72 行）
make test-go-debug > $S/godebug-after.txt 2>&1; echo "EXIT=$?"                            # EXIT=0
grep -cE "^(--- FAIL|FAIL)" $S/godebug-after.txt                                          # 0（ok 73 行）
make test-web > $S/web-after.txt 2>&1; echo "EXIT=$?"                                     # EXIT=0
#  Test Files  302 passed (302)
#       Tests  4235 passed (4235)        （前 300 / 4,180 → +2 ファイル ・+55 本＝golden 41 ＋ suggestionInput 14）
(cd web && pnpm build > $S/build-after.txt 2>&1; echo "EXIT=$?")                          # EXIT=0
(cd web && pnpm typecheck:e2e > $S/tce2e-after.txt 2>&1; echo "EXIT=$?")                  # EXIT=0
make e2e > $S/e2e-after.txt 2>&1; echo "EXIT=$?"                                          # EXIT=0
#  595 passed (11.6m)     grep -c "✘" → 0
#  セットプレイの spec（m19-01 ・m19-02 ・m19-03 ・m24-05 ・m47-03 ・m47-04 ・m47-05 ・m50-03）の ✓ 行 44
```

```bash
(cd web && pnpm lint > $S/lint-after.txt 2>&1; echo "EXIT=$?")                          # EXIT=0（tsc --noEmit）
```

常設の検査（`check-artifact-integrity.sh` を最初に、リリースの検査を除く 21 本）は §11.3。

## 8. 判断したこと ・推測で進めた点 ・段 0 で固定した怪しい振る舞い

- **推測**: 部品 ・フック ・ファイル ・テスト ・期待値の名前と置き場（§9.2）。golden の比較を 1 ファイルの JSON にしたこと、`TACPENDIUM_UPDATE_GOLDEN=1` を流用したこと。
- **フックの呼ぶ順**＝`useCharacters` を条件のフックの直後（`useSetplaySuggestions` の前）へ動かした（検索のフックが安全飛びの値を受け取るため）。**★golden はフックの呼ぶ順を記録しないため、golden 差 0 はこの点の根拠にならない**（レビュー 低-1）。根拠は次のとおり＝(a) 呼ぶ順は毎回の描画で同じ（条件の分岐の外）なので React のフックの規則を満たす ／ (b) 動かした 3 つ（`useCharacters` ・`useSetplaySuggestions` ・`useMovesByCharacter`）はそれぞれ別のキーの TanStack の query で、互いの結果を読まない ／ (c) 呼ばれる時点で渡す値（`characterId` ・`applied`）は同じ描画の中で決まっていて、順に依らない。**★実物で変わりうる点**＝初回のマウントで `/characters` と技の一覧の要求を出す順が入れ替わりうる（並行に走り、互いの結果に依らない ・画面ではキャッシュ済みの見込みが高い）。描画 ・外へ出す値は変わらない。
- **採用の通知**＝旧は行ごとに書いた矢印関数、新は本体の `handleAdopted` 1 つ。中の文の順（無効化 → 通知）は同じ（破壊確認 #1 が守る）。
- **段 0 で固定した怪しい振る舞い＝なし。** 検討した 2 点＝(a) `filler-no-safe-jump-values` で値の無いボタンを押しても何も起きない＝`disabled` による正しい挙動 ／ (b) 安全飛びの後に「提案を出す」を押すと、条件は同じ値（調整後の有利は安全飛びの値のまま）で安全飛びの印だけが外れる＝`runSafeJump` が欄の値を書き換える仕様（`DES-005` §5.6 項目 12「押すと X をその値にして」）どおり。

## 9. 設計伝達レポートへ渡すもの（§7.4）

設計伝達レポートに書く（§1＝前後の数 ・golden の差 ・識別子の差 ・怪しい振る舞い ・常設 golden の行の原稿 ・設計書の `<pkg>/<file>` の行 ／ §4＝後の TS のサブが写す型）。

## 10. ■ 併せて更新が要るもの

- **CHANGE 番号の消費**＝なし（本サブは CHANGE を起票しない。台帳へ書いた `CHANGE-293` は既に登録済み＝`change-number-registry.md` 215 行）
- **マイグレの連番**＝なし
- **版を上げた文書**＝なし
- **`M52-overview` §6 の常設の golden の行**＝設計卓が受理の手番で足す（原稿は設計伝達レポート §1）
- **`numericInput.ts` の「4 欄」**＝前からの失効（§5.4）。設計伝達レポート §4 の候補
- **`docs-map.md` ・`code-facts.md`**＝再生成しない（設計卓＝`D-979`）。`code-facts.md` は `SetplaySuggestionSection.tsx` の中身を指す行を持つ

（実施の状態＝索引行の追記 ・検査の結果は Phase D の後に §11.3 へ書く）

## 11. Phase B〜D（レビュー ・取り込み ・記録）

### 11.1 Phase B（レビュー）

fresh subagent（fork ではない）が `docs/progress/m52-16-review.md` を作った。指摘＝**高 1 ・中 2 ・低 5**（チェックリスト §6 の重大 0）。再レビューの往復＝0 回。

### 11.2 Phase C（取り込み・自動トリアージ）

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

### 11.3 Phase D（記録）と常設の検査

- `docs/progress/progress-log.md` の末尾へ索引行を追記した。
- 設計伝達レポート `docs/handover/design-reports/20261107-m52-16-design-exceptions.md` を作った（`/design_handover_report`）。
- 常設の検査（`check-artifact-integrity.sh` を最初に。リリースの検査 `check-release-*` ・`check-dist-readme` ・`check-public-snapshot` を除く 21 本）。**索引行 ・設計伝達レポート ・本節を書いた後に回した**:

```bash
for c in check-artifact-integrity check-browser-storage-keys check-change-number-sync check-code-doc-refs \
  check-completion-report-md-emphasis check-derived-docs check-doc-inventory check-doc-refs check-enum-sync \
  check-followup-backlog check-go-test-count1 check-import-order check-instruction-format check-manual-images \
  check-md-emphasis check-migration-license check-playbook-index check-progress-log-index check-stop-discipline \
  check-third-party-attribution check-ui-japanese-literals; do bash scripts/$c.sh > $S/chk/$c.txt 2>&1; echo "$c EXIT=$?"; done
# 21 本とも EXIT=0
#   ★1 回目は check-md-emphasis が EXIT=1（ベースライン 49 → 50 行）。原因＝設計伝達レポート 13 行の
#    「**「…」**の」（閉じ ** の直前が約物）。「「**…**」の」へ直して EXIT=0
#   check-derived-docs は code-facts の陳腐化疑いを出す（情報提供 ・EXIT=0。再生成は設計卓＝D-979）
bash scripts/check-md-emphasis.sh docs/progress/M52-16-completion-report.md docs/progress/m52-16-review.md \
  docs/handover/design-reports/20261107-m52-16-design-exceptions.md
# 検出: 0 行
```
