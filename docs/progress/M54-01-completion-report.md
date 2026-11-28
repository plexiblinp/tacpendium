# M54-01 完了報告——セットプレイ自動提案の安全飛びを、有利調整から分けて自分のタブ（4 つ目のモード）にする

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M54-01-setplay-safe-jump-tab.md` v1.0.0 |
| ブランチ | `claude/m54-01-setplay-safe-jump-0qdboq`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `2c82524`（Merge pull request #465） |
| コミット | 実装 `8652a36` ／ 部品テスト ・golden `b246efd` ／ E2E `22af039` ／ 報告 ・取り込みは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-11 |

---

## 1. 要約

- **モードを 4 つにした**＝重ねる ／ 汚連携 ／ 有利調整 ／ **安全飛び**（`data-testid="setplay-mode-safe-jump"`）。
- **有利調整の欄から安全飛びのボタン群を外した。** 有利調整は「調整後の有利」の欄だけ。
- **安全飛びのモード**＝5F ／ 6F ／ 真のトグル（値つき。値の無い種類は押せない）・説明の 1 行 ・選んだ種類の値の 1 行。値の入力欄は無い。種類を選んで「提案を出す」を押す（§9.4-2 (b)）。
- **計算への要求は今と同じ**＝`mode=filler&remain=<その種類の値>`、`approach_only` は送らない。行の印 ・`suggestionKey` ・採用の形（「繋ぎ ＞ 前ジャンプ ＞ 選んだ技」）も今と同じ。
- **「安全飛びかどうか」は画面の状態のモードで決める。** 有利調整で同じ値を入れても、安全飛びの印は付かない。
- **Go ・API ・マイグレ ・スキーマ ・採用で保存するレシピの形は変えていない**（`git diff --stat 2c82524 -- internal/ cmd/ migrations/` は空）。

## 1.1 Plan の承認（開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-11）:

- §9.4-1 モードの並び＝「**(a) 末尾に足す（推奨）**」（重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び）
- §9.4-2 出す操作＝「**(b) 選んでから押す（推奨）**」（5F ／ 6F ／ 真を選び、「提案を出す」を押す）

その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

| # | 項目 | 結果 |
|---|---|---|
| 1 | モードの今の形 | 型＝`types.ts` `SetplayMode = "meaty" \| "gap" \| "filler"`（API の値）。既定＝`meaty`（`useSetplaySuggestionConditions.ts` の `useState`）。切り替え＝`SetplayConditionPanel.tsx` の `SetplayModeSwitch`。欄の分岐＝同ファイルの `isFiller`（当てる技の条件 2 つ ・有利調整の欄）と `SetplayResultFilters` の `mode === "meaty"` |
| 2 | 安全飛びの今の流れ | ボタン群＝`SetplayRangeFields.tsx` の `SetplayFillerFields` の中。押す＝`useSetplaySuggestionSearch.ts` `runSafeJump`（`setRemainText(v)` ・`setAppliedSafeJump(kind)` ・`buildParams({mode:"filler", remain:v, approachOnly:false})`）。行の印＝`SetplaySuggestionRow.tsx` の `safeJumpRowLabel`。採用＝`useSetplaySuggestionAdopt.ts` ＋ `buildSafeJumpSteps`。**行の mode で安全飛びを決めていた箇所＝3 か所**（下の表） |
| 3 | 値が無いキャラ ・一部だけのキャラ | 値の無い種類のボタンは disabled。1 つも無ければ `setplay-safe-jump-unavailable` の文言 |
| 4 | モードの値を保持する場所 | `useState` だけ。URL ・ブラウザの保存は無い（ブラウザの保存はセットプレイでは制約の告知の既読 `setplay-notice-seen-v1` だけ）。**⇒ 撤退条件 2 に当たらない。** Go の変更も要らない **⇒ 撤退条件 1 にも当たらない** |
| 5 | 常設の golden で赤になる見込み | 条件パネルを描く全シナリオ（ボタンが 1 つ増える）。実測＝41 本中 38 本が赤（§5） |
| 6 | 影響を受ける既存のテスト ・E2E | 部品テスト `SetplaySuggestionSection.test.tsx` の安全飛びのテスト ／ E2E `m47-04-filler-only-and-safe-jump.spec.ts` の A5 ・`m47-05-suggestion-filters.spec.ts` の安全飛び（§6） |
| 7 | 段 (ii) の基準値 | §8 |

**行の mode で安全飛びを決めていた箇所（全数 3）と置き換え**

数えたコマンド: `grep -rn 's.mode === "filler"' web/src/features/setplay`（着手基点で 3 行）。

| 箇所（着手基点） | 旧 | 新 |
|---|---|---|
| `SetplaySuggestionSection.tsx:94` | `suggestionKey(s, s.mode === "filler" ? appliedSafeJump : null)` | `suggestionKey(s, appliedSafeJump)` |
| `SetplaySuggestionResults.tsx:145` | 同上（React の key） | `suggestionKey(s, appliedSafeJump)` |
| `SetplaySuggestionResults.tsx:153` | `safeJumpKind={s.mode === "filler" ? appliedSafeJump : null}` | `safeJumpKind={appliedSafeJump}` |

- `appliedSafeJump` は `runSearch` が `isSafeJump ? safeJumpKind : null` で決める（画面のモード）。
- **判定ではないので残したもの**: `SetplaySuggestionRow.tsx` の `suggestion.mode === "filler"`（行の表示を「残り F」か「安全飛び」かで分ける分岐。中で `isSafeJump` を先に見る）・`useSetplaySuggestionAdopt.ts` の `suggestion.mode === "filler"`（有利調整の既定名。安全飛びは `isSafeJump` が先に取る）。
- **あわせて置き換えたもの**: 旧 `runSafeJump` の `buildParams({ mode: "filler", … })` は、`buildParams` が `apiMode`（画面のモードが安全飛びなら `filler`）を送る形に変えた。

## 3. 実装（as-built）

| ファイル | 内容 |
|---|---|
| `types.ts` | `SETPLAY_UI_MODE_SAFE_JUMP = "safe_jump"` と `SetplayUiMode = SetplayMode \| "safe_jump"`（**画面だけの値で API の値ではない**と注記）。`SetplayMode` は変えていない |
| `hooks/useSetplaySuggestionConditions.ts` | 引数に `safeJumpValues`。`mode` は `SetplayUiMode`。`safeJumpPick` と実効の `safeJumpKind`（選んだ種類に値があればそれ、無ければ値のある最初の種類）・`safeJumpValue` ・`isSafeJump`。`buildParams` は `mode: apiMode`、安全飛びなら `remain: <値>` ・`approachOnly: false`。押せる条件＝安全飛びなら値があるとき |
| `hooks/useSetplaySuggestionSearch.ts` | `runSafeJump` を消した。`runSearch` が `setAppliedSafeJump(isSafeJump ? safeJumpKind : null)`。**有利調整の欄へ値を書き込む `setRemainText` を消した**（モードが分かれたため） |
| `components/SetplayConditionPanel.tsx` | 4 つ目のモードのボタン（並びの定数 `MODE_BUTTONS`）。当てる技の条件は有利調整 ・安全飛びでは出さない（`hasTarget`）。安全飛びなら `SetplaySafeJumpFields`。props `onSafeJump` を消した |
| `components/SetplayRangeFields.tsx` | `SetplayFillerFields` から安全飛びを外した。`SetplaySafeJumpFields` を新設（トグルは今の testid `setplay-safe-jump-<kind>` ・文言 `safeJumpButton` を保ち、`aria-pressed` を足した） |
| `components/SetplaySuggestionSection.tsx` ・`SetplaySuggestionResults.tsx` ・`SetplaySuggestionRow.tsx` | §2 の 3 か所 ・注記 |
| `components/SetplayLimitationNotice.tsx` | 注記だけ（文面はロケール） |
| ロケール 5 言語 | 新規 3 キー `setplay.modeSafeJump` ・`setplay.safeJumpHelp` ・`setplay.safeJumpSelectedValue`、直したキー 1 つ `setplay.limitations.safeJumpScope`（「安全飛びは、」→「安全飛びのモードは、」）。ja ・en は直接（キーの順は ja に合わせ、`json.dumps(indent=2)` の往復が元の書式と一致することを先に確かめた）、zh-Hans ・zh-Hant ・ko は `scripts/locale-merge.mjs`（新規は追加、直すキーは `--replace`。3 言語とも「合計 1959 ／ ja 1959」） |

### 3.1 設計判断（複数案と選定理由）

- **画面のモードの型**——(1) `SetplayMode` に `"safe_jump"` を足す ／ (2) 画面だけの型 `SetplayUiMode` を別に持つ。**(2) を採った**: `SetplayMode` は API の DTO（`SetplaySuggestion.mode`）と `GetSuggestionsParams.mode` に使われており、足すと API へ送れない値が型に入る。
- **安全飛びの既定の種類**——(1) 未選択（押せない）／ (2) 値のある最初の種類。**推測: (2) を採った**（1 回のクリックで出せる。値の無い種類を選んでいた場合も同じ規則で落ちる）。
- **有利調整の欄への書き込み**（旧 `setRemainText(v)`）——**消した。** 旧は同じ欄の中だったため値を見せる役があったが、今は安全飛びのモードが値を自分で出す（`safeJumpSelectedValue`）。残すと有利調整へ戻ったときに利用者の値が書き換わっている。
- **接近の注記**（`safeJumpApproachNote`）——今と同じく、安全飛びの欄で ✓ が付いているときだけ出す。✓ の状態は変えない（`DES-005` の `CHANGE-254`）。
- **文言**（推測）——モード名「安全飛び」（凡例 `safeJumpLegend` と同じ語）、説明「当てる技を持たず、空振りの繋ぎだけで有利フレームをそのキャラクターの安全飛びの値まで減らすレシピを出します。採用すると「繋ぎ ＞ 前ジャンプ ＞ 選んだ技」で保存します。」、値「{種類}: 繋ぎの後に残す有利 +{値}F(キャラクターの値)」。
- **モードのボタンの並べ方**——4 つの `<button>` を手で並べる形から定数の配列 `MODE_BUTTONS` の map へ変えた（DOM は今と同じ。golden の差はボタン 1 つの追加だけ＝§5）。

## 4. テスト

| 対象 | 足した ・直したもの |
|---|---|
| 部品テスト（`SetplaySuggestionSection.test.tsx`。70 → 77 本） | **足した 7 本**: モードが 4 つで並びが §9.4-1 (a) ／ 有利調整に安全飛びのボタンが無い ／ 安全飛びは当てる技の条件 ・並び順 ・調整後の有利の欄を出さない ／ 選んだ種類の値を出す（入力欄は無い）／ **有利調整で同じ値（42）を入れても安全飛びの印が付かない** ／ 安全飛びのモードへ移っても出ている有利調整の結果に印は付かない ／ 一部だけ値のあるキャラ（真だけ。モックにキャラ 9 を足した）。**直した 10 本は §6.1** |
| 常設の golden | §5 |
| E2E | 新規 `web/e2e/m54-01-safe-jump-mode.spec.ts`（3 本）＝モードが 4 つ ・有利調整にボタンが無い ／ **安全飛びのモード → 5F → 提案を出す → 採用 → 保存したステップが「繋ぎ ＞ 前ジャンプ」**（要求の `mode=filler` ・`remain=42` ・`approach_only` 無しを要求の URL で確かめる）／ 有利調整で 42 を入れても行は「残り42F」で、採用にジャンプの技の選択が出ない。既存 2 本の直しは §6.2 |

**★新規ファイルの同名確認**: `ls web/e2e | grep -i m54` は作る前に 0 件。`git diff --stat` で `m54-01-safe-jump-mode.spec.ts` は `+` だけ（§9）。

**★E2E で 1 度目に赤だったこと**: 新規 spec を最初は真（remain 43）で書き、KA 60 のリュウでは行が 0 件で赤になった（画面ではなくデータの事情）。既存の M47-04 の E2E が行の出ることを確かめている 5F（42）へ直した。真は「選び直し」の手順の中で値の表示（+43F）だけを見る。

## 5. 常設の golden の差（`SUPP-001` §5.5.9）

更新＝`TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx`。更新前は **41 本中 38 本が赤**（赤でない 3 本＝`ka-null` ・`ka-null-en`〔条件パネルを描かない〕と「期待値のシナリオの集合が同じ」〔シナリオ名の集合の照合。名前は変えていない〕）。

差の分類は scratchpad のスクリプト（着手基点の json と新しい json を、①安全飛びのモードのボタンの行を除く ②告知の文面を旧へ戻す、で正規化して比べる）で出した:

| 分類 | 本数 | シナリオ | 理由 |
|---|---|---|---|
| 差なし | 2 | `ka-null` ・`ka-null-en` | 条件パネルを描かない |
| モードのボタン 1 つ ＋ 告知の文面だけ | 27 | `initial-and-target-conditions` ・`slow-warning-ka80` ・`slow-warning-ka79` ・`meaty-fields` ・`gap-fields` ・`loading-and-cancel` ・`error` ・`negative-knockdown` ・`empty-plain` ・`empty-filtered` ・`show-more-and-placeholder` ・`show-more-cap` ・`truncated` ・`truncated-empty` ・`reject-and-reset` ・`adopt-meaty-save` ・`adopt-name-empty-and-cancel` ・`adopt-duplicate-409` ・`adopt-error-500` ・`adopt-error-non-api` ・`adopt-pending` ・`adopt-gap-and-unknown-name` ・`adopt-saves-twice-with-on-adopted` ・`other-mode-invalid-fields-defaulted` ・`moves-loading` ・`en-results-and-adopt` ・`keyboard` | §1.2-1（4 つ目のモード）・§1.2-5（告知の安全飛びの記述） |
| 有利調整の欄から安全飛びのブロックが消えた | 4 | `filler-negative-ka-no-hint` ・`empty-remain-not-below` ・`adopt-filler` ・`en-conditions-all-modes`（最後のフレームに安全飛びへの切り替えを 1 つ足した） | §1.2-2 |
| 手順を安全飛びのモードへ直した | 7 | `filler-fields-and-safe-jump` ・`filler-no-safe-jump-values` ・`filler-partial-safe-jump-values`（★この 3 本は Phase C で `filler-fields-then-safe-jump-mode` ・`safe-jump-mode-no-values` ・`safe-jump-mode-partial-values` へ改名した＝レビュー H-3。中身は同一）・`result-filters` ・`adopt-safe-jump` ・`adopt-safe-jump-no-jump-forward` ・`en-safe-jump-adopt` | §1.2-1 ・§9.4-2 (b)（種類を選んでから「提案を出す」）。フレームが 1〜2 増えた |

**要求（effects）の比較**（同じスクリプトで、安全飛びのある 5 シナリオの `useSetplaySuggestions` の `applied` を並べた）:

- `adopt-safe-jump` ・`adopt-safe-jump-no-jump-forward` ・`en-safe-jump-adopt` ・`result-filters` は**要求の列が着手基点と同一**（安全飛びの要求 `mode:"filler"` ・`remain` ・`approachOnly:false` が同じ値で出る）。
- `filler-fields-and-safe-jump` だけ 2 件が減った——①旧は「真」のボタンで即座に `remain:43` を出していた（§9.4-2 (b) で選ぶだけでは出さない）②旧は安全飛びのボタンが有利調整の欄を 41 へ書き換え、その後の有利調整の「提案を出す」が `remain:41, approachOnly:true` を出していた（書き換えを消した＝§3.1）。どちらも決定どおりの差。

## 6. 既存のテストの直し（§2.3）

### 6.1 部品テスト（直した 10 本と理由）

いずれも「有利調整へ → 安全飛びのボタン」の手順を、ヘルパ `runSafeJump(kind)`（安全飛びのモード → 種類 → 提案を出す）へ直した。理由はすべて §1.2-1 ・§9.4-2 (b)。

| テスト | 直し |
|---|---|
| 安全飛び: 3 つのボタン…押すとその値で | 「選んで『提案を出す』を押すと」へ。既定が 5F であること ・選ぶだけでは要求が出ないこと ・6F（41）も足した |
| 安全飛び: 値が無いキャラは… | 安全飛びのモードで見る。「提案を出す」が押せないこと ・他のモードへ戻れば押せることを足した |
| 安全飛びの採用: 技の候補は…「繋ぎ ＞ 前ジャンプ ＞ 技」 | 手順だけ |
| 安全飛びの採用: 技を出さないときは… | 手順だけ |
| 安全飛びの行は採用済みの印を出さない | 手順だけ |
| 繋ぎだけで開いた採用パネルは…引き継がれない | 手順だけ（題を「安全飛びで出し直すと」へ） |
| 有利調整: 空欄でも安全飛びのボタンは押せ、欄にその値が入る | **置き換えた**＝「有利調整の欄が空でも安全飛びのモードは押せ、有利調整の欄は書き換えない」（§3.1 の書き込みを消した） |
| 安全飛びのボタンから始まった計算も中断でき… | 手順だけ（再開は「提案を出す」） |
| 有利フレーム 80 では出し、押せる（3 モード共通） | 4 モード共通へ（安全飛びを足した） |
| ガード時 0F 以上は重ねるモードだけに出る ／ 安全飛びは接近の絞り込みを掛けない | 安全飛びのモードを足した ／ 手順を直し、接近が効くことは有利調整の「提案を出す」で確かめる形へ |

### 6.2 E2E

| spec | 直し | 理由 |
|---|---|---|
| `m47-04-filler-only-and-safe-jump.spec.ts` の A5 | 「有利調整 → 5F のボタン」を「安全飛びのモード → 5F → 提案を出す」へ。「有利調整の欄が 42 になる」の確かめを消した | §1.2-1 ・§3.1（欄へ書き込まない） |
| `m47-05-suggestion-filters.spec.ts` の安全飛び | 同上 | 同上 |

## 7. 破壊確認（§4.4）

一時的に壊し、`pnpm exec tsc --noEmit -p tsconfig.json` を回してから（型の誤りを赤と数えない）、`pnpm exec vitest run src/features/setplay/components/SetplaySuggestionSection.test.tsx` を回した。壊し ・戻しは scratchpad のスクリプトで、置き換えの文字列が 1 回だけ在ることを確かめてから行った。

- **(1) 判定を API の mode（filler）へ戻す**＝`setAppliedSafeJump(isSafeJump || buildParams().mode === "filler" ? safeJumpKind : null)`（旧の「行の mode が filler なら安全飛び」と同じ働き）

```
case 1 TSC EXIT=0
case 1 VITEST EXIT=1
     × 繋ぎだけ: 当てる技の条件を隠し、残す有利を applied.remain へ送る。行は残り F を出す 23ms
     × 繋ぎだけの採用: 繋ぎだけを保存し、既定名は「最後の繋ぎ 残り F」 20ms
     × M54-01: 有利調整で安全飛びと同じ値(42)を入れても、行に安全飛びの印は付かない 9ms
     × M54-01: 安全飛びのモードへ移っても、出ている有利調整の結果に安全飛びの印は付かない(押すまで) 12ms
     × 安全飛びの行は採用済みの印を出さない(保存するレシピが違うため) 10ms
     × 繋ぎだけで開いた採用パネルは、安全飛びで出し直すと引き継がれない 14ms
      Tests  6 failed | 71 passed (77)
```

※ 1 度目は `buildParams().mode === "filler" ? …` だけで壊し、`isSafeJump` が未使用になって `tsc` が `TS6133` で赤だった。赤と数えず、上の形で回し直した。

- **(2) 安全飛びのモードの写し（`remain` にその種類の値を入れる）を外す**＝`useSetplaySuggestionConditions.ts` の `...(isSafeJump && safeJumpValue != null ? { remain: safeJumpValue } : {})` を消す

```
case 2 TSC EXIT=0
case 2 VITEST EXIT=1
     × 安全飛び: 3 つの種類が値つきで出て、選んで「提案を出す」を押すとその値で繋ぎだけを計算する 17ms
     × M54-01: 一部の種類だけ値があるキャラは、値の無い種類を選べず、値のある種類が既定になる 8ms
     × M54-01: 有利調整の欄が空でも安全飛びのモードは押せ、有利調整の欄は書き換えない 10ms
       × 安全飛びのモードから始まった計算も中断でき、止めた後にもう一度押せる 8ms
      Tests  4 failed | 73 passed (77)
```

- **(3) 有利調整の欄へ安全飛びのボタン群を戻す**＝`SetplayConditionPanel.tsx` の有利調整の分岐で `SetplaySafeJumpFields` も描く

```
case 3 TSC EXIT=0
case 3 VITEST EXIT=1
     × M54-01: 有利調整の欄には安全飛びのボタンが無い(調整後の有利の欄だけ) 17ms
      Tests  1 failed | 76 passed (77)
```

※ 1 度目の (3) は、(2) の戻しがスクリプトの不具合（空文字への置き換えを逆にできない）で失敗した状態で走った。その結果は捨て、(2) を手で戻して `git status --short` が空なのを確かめてから (3) を回し直した（上が回し直しの出力）。

**戻した後の `git status --short`**（出力なし＝空）:

```
$ git status --short
$
```

## 8. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec）

前処理＝`cd web && pnpm install --frozen-lockfile`（EXIT=0）。出力はすべて scratchpad のファイルへ全量を落とし、終了コードはファイルへ書いた（パイプ越しに判定していない）。コマンドは HEAD `0fe6fda`（実装 ＋ テスト ＋ E2E のすべてを含む）で回した。

```
go test -count=1 ./... > go.txt 2>&1; echo "EXIT=$?"        → EXIT=0
grep -cE "^--- FAIL" go.txt                                   → 0
grep -cE "^ok" go.txt ／ grep -cE "^FAIL" go.txt              → 72 ／ 0

make test-go-debug > godebug.txt 2>&1; echo "EXIT=$?"         → EXIT=0
grep -cE "^--- FAIL" godebug.txt                              → 0
grep -cE "^ok" godebug.txt ／ grep -cE "^FAIL" godebug.txt    → 73 ／ 0

cd web && pnpm test > web.txt 2>&1; echo "EXIT=$?"            → EXIT=0
 Test Files  311 passed (311)
      Tests  4526 passed (4526)

make e2e > e2e.txt 2>&1; echo "EXIT=$?"                       → EXIT=0
Running 601 tests using 1 worker
  601 passed (10.4m)
grep -c "✘" e2e.txt                                           → 0
grep -c "m54-01-safe-jump-mode" e2e.txt                       → 3（新規 spec の 3 本が走った）
```

**基準値との突き合わせ**

- **Go**: 着手時の `go test -count=1 ./...` は EXIT=0 ・`--- FAIL` 0 ・`ok` 72 パッケージ。Go は触っていないので同数。
- **Vitest**: 着手時は 311 ファイル ／ 4519 本。**4526 − 4519 ＝ 7 ＝ 部品テストに足した 7 本**（§4）。golden の本数（41）は変わっていない。★着手時の Vitest は、走っている途中で本サブのソースの編集が始まったため 51 本が赤だった（テストのファイルはまだ触っていないので本数は着手時の値として使える。赤は途中の編集によるもので、基準の合否には使っていない）。
- **E2E**: 着手時の全数は回していない。601 本 ＝ 着手時の spec の本数 ＋ 新規 spec の 3 本（既存 2 本の手順は直したが、本数は変えていない）。
- **Go ・API を触っていないこと**: `git diff --stat 2c82524 -- internal/ cmd/ migrations/` の出力は空（0 行）。

### 8.2 取り込み後の段 (ii)（Phase C でソースを変えたため回し直した）

HEAD `47ec638`（取り込み `3004a8f` を含む）で回した。★1 度目の回し直しはコンテナの再起動で途中で止まり、結果が無かった。下は 2 度目の結果である。

```
go test -count=1 ./... > go.txt 2>&1; echo "EXIT=$?"        → EXIT=0
grep -cE "^--- FAIL" go.txt ／ "^ok" ／ "^FAIL"               → 0 ／ 72 ／ 0

make test-go-debug > godebug.txt 2>&1; echo "EXIT=$?"         → EXIT=0
grep -cE "^--- FAIL" godebug.txt ／ "^ok" ／ "^FAIL"          → 0 ／ 73 ／ 0

make test-web > web.txt 2>&1; echo "EXIT=$?"                  → EXIT=0
 Test Files  311 passed (311)
      Tests  4526 passed (4526)

make e2e > e2e.txt 2>&1; echo "EXIT=$?"                       → EXIT=0
Running 601 tests using 1 worker
  601 passed (11.4m)
grep -c "✘" e2e.txt                                           → 0
grep -c "m54-01-safe-jump-mode" e2e.txt                       → 3
```

- 本数は取り込み前と同じ（Vitest 4526 ・E2E 601）。取り込みはテストの本数を変えていない（L-1 は既存のテストの中の確かめを直しただけ。H-3 は golden のシナリオ名だけ）。

### 8.1 常設の検査（コマンドごと）

```
check-artifact-integrity EXIT=0   結果: 違反なし
check-import-order EXIT=0         結果: 違反なし
check-browser-storage-keys EXIT=0 結果: 違反なし
check-code-doc-refs EXIT=0        結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧)
check-ui-japanese-literals EXIT=0 結果: 違反なし
check-enum-sync EXIT=0            結果: ベースラインどおり(増加なし)
cd web && pnpm typecheck:e2e      EXIT=0
```

**表の全数**（`docs/process/rules-machine-checks.md` の表からリリース系の 5 本を除いた 22 本。レビュー M-1 の取り込み）。完了報告と索引行を書き終えた後に回した:

（§12 に貼った）

## 9. 変更統計

```
$ git diff --stat 2c82524
 web/e2e/m47-04-filler-only-and-safe-jump.spec.ts   |    7 +-
 web/e2e/m47-05-suggestion-filters.spec.ts          |    5 +-
 web/e2e/m54-01-safe-jump-mode.spec.ts              |  126 ++
 .../setplay/components/SetplayConditionPanel.tsx   |   84 +-
 .../setplay/components/SetplayLimitationNotice.tsx |    3 +-
 .../setplay/components/SetplayRangeFields.tsx      |  104 +-
 .../components/SetplaySuggestionResults.tsx        |    5 +-
 .../setplay/components/SetplaySuggestionRow.tsx    |    3 +-
 .../SetplaySuggestionSection.golden.test.tsx       |   28 +-
 .../components/SetplaySuggestionSection.test.tsx   |  218 ++-
 .../components/SetplaySuggestionSection.tsx        |   10 +-
 .../setplay-suggestion-section.golden.json         | 1943 ++++++++++++--------
 .../hooks/useSetplaySuggestionConditions.ts        |   43 +-
 .../setplay/hooks/useSetplaySuggestionSearch.ts    |   34 +-
 web/src/features/setplay/types.ts                  |    6 +
 web/src/locales/en.json                            |    5 +-
 web/src/locales/ja.json                            |    5 +-
 web/src/locales/ko.json                            |    5 +-
 web/src/locales/zh-Hans.json                       |    5 +-
 web/src/locales/zh-Hant.json                       |    5 +-
 20 files changed, 1729 insertions(+), 915 deletions(-)
```

- 新規のファイルは `m54-01-safe-jump-mode.spec.ts` の 1 本で、`+` だけ。deletions のある新規ファイルは無い。
- deletions の多いもの＝golden の json（モードのボタンの行の追加で全フレームの行がずれる）・部品テスト（安全飛びの手順の直し）。消えたテストは無い（部品テスト 70 → 77 本＝足した 7 本。数えたコマンド `git show 2c82524:<file> \| grep -cE "^\s+it\("` ＝ 70、HEAD で 77。置き換えた 1 本は本数に入っている）。

## 10. 開発者の手動確認（§7.1-4）

**開発者の確認済み（2026-11-11）＝1〜4 は OK。5 は該当なし。** 開発者の回答（逐語）＝「手動確認完了。安全飛びの値がないキャラはいないので確認していませんが4までOK。」

- 5 が該当なしの根拠: マイグレ `000010`（31 キャラ）と `000015`（アルジュン）で、全キャラに `safe_jump` の値が入っている。値が無いときの扱い（種類を押せない ・理由の 1 行 ・「提案を出す」を押せない）は、部品テスト「安全飛び: 値が無いキャラは種類を選べず…」と golden `safe-jump-mode-no-values` が固定する。
- **設計伝達レポート §2-1 の開発者の決定（2026-11-11）**: 「『調整後の有利』の欄についてはこれで良い。設計書 DES-005 は伝達レポートで設計卓へ連絡してください。」⇒ 書き込みをやめた形のまま。`DES-005` の改訂は設計卓へ（設計伝達レポート §2-1 ・§6）。

確かめた項目（手順として置いていたもの）:

1. コンボ詳細のセットプレイ自動提案に、モードが「重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び」の 4 つ並ぶ
2. 有利調整に安全飛びのボタンが無い（調整後の有利の欄だけ）
3. 安全飛びのモードで 5F ／ 6F ／ 真を選び、「提案を出す」で提案が出る（行に「5F安全飛び(残りXF)」等）
4. 行を採用すると、ジャンプから出す技を選べ、「繋ぎ ＞ 前ジャンプ ＞ 選んだ技」で保存される（今と同じ）
5. 安全飛びの値が無いキャラ（在るなら）では、種類を選べず「提案を出す」も押せず、理由の 1 行が出る

## 11. レビュー ・取り込み

- レビュー報告書: `docs/progress/m54-01-review.md`（fresh subagent。fork ではない）。**指摘＝高 4 ／ 中 1 ／ 低 4。**
- 取り込み（自動トリアージ。採否と理由はレビュー報告書末尾の「取り込み結果（自動トリアージ）」）:
  - **採用 8**＝H-1（接近の注記の失効）・H-2（E2E の「3 モード共通」）・H-3（golden のシナリオ名 3 本を改名。中身は同一）・H-4（開発者の手動確認＝§10 に手順を置いて開発者の手番として残す）・M-1（常設の検査の全数＝§8.1）・L-1（値の確かめの空振り）・L-2（引数の既定値）・L-3（字下げ）
  - **不採用 1**＝L-4（E2E のヘルパの複製。既存の setplay の spec と同じく各 spec が自分のヘルパを持つ形に倣った）
  - **「高」の不採用は 0 件。** 再レビューの往復は 0 回（初回の 1 回で取り込みを終えた）。
- 取り込み後に回し直したもの: `make test-web-related F="…SetplaySuggestionSection.test.tsx …useSetplaySuggestionConditions.ts"` EXIT=0（5 ファイル ／ 140 本）・`tsc --noEmit` EXIT=0 ・`pnpm typecheck:e2e` EXIT=0 ・golden 41 本。段 (ii) の全数の取り込み後の記録は §8.2。

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 消費 0（製造は自採番しない。起票は設計卓＝設計伝達レポート §6 に原稿）。`change-number-registry.md` の更新なし。
- **マイグレ連番**: 消費 0（`migrations/` の差分なし）。
- **版を上げた文書**: なし（`docs/design/` の差分なし）。
- **`docs-map.md`**: 再生成しない（`D-979`）。
- **`followup-backlog.md`**: 編集しない（`D-838`）。`setplay-safe-jump-separate-tab` の状態の更新と新規の候補 1 件は、設計伝達レポート §4 の原稿。
- **設計伝達レポート**: `docs/handover/design-reports/20261111-m54-01-design-exceptions.md`（作成済み・コミット `47ec638`）。
- **`progress-log.md` の索引行**: 末尾へ追記済み（本報告と同じコミット）。

## 12. 書き終えた後の検査（表の全数 22 本）

完了報告 ・索引行を書き終えた後に回した（各 `bash scripts/check-<名>.sh > <file> 2>&1` の終了コード）:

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

`check-md-emphasis.sh <path>`（この手番で作ったファイル）: `docs/progress/M54-01-completion-report.md` ・`docs/progress/m54-01-review.md` ・`docs/handover/design-reports/20261111-m54-01-design-exceptions.md` とも EXIT=0 ・検出 0 行。
