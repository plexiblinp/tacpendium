# M54-02 完了報告——`tacpendium-setplay` の画面の改善を本体のセットプレイ自動提案へ取り込む

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M54-02-import-setplay-twin-ui.md` v1.0.0 |
| ブランチ | `claude/practical-hypatia-0t2h6g`（claude/ ブランチで始まったので、そのまま進めた） |
| 着手基点 | `45f7d3d`（main の Merge pull request #471） |
| 型 | フロント ＋ テスト。**Go ・API ・スキーマ ・マイグレの変更なし** |
| 作成 | 製造担当 Claude / 2026-11-12 |

## 1. 要約

- SP（`tacpendium-setplay`）の条件パネル ・結果の行の改善を、本体の `web/src/features/setplay/` へ取り込んだ。取り込んだもの＝当てる技の**選び方の切り替え** ・**区画の並び** ・**誤りのまとめ**（欄の直下も残す）・**押せない理由** ・**重ねたときの有利** ・**技の表記**（既定のプリセット）・**条件のリセット**（モードは保つ）、ほかに開発者が §3.3-2 で選んだ 4 件（計算中は押せない ／ 見出し「重ねる技」／ 数値欄の全選択〔★既に在った〕／ N の説明と弾の注記の撤去）。
- 計算 ・API ・データ ・採用で保存する形 ・安全飛びのモードの振る舞いは変えていない。golden の「外へ出したもの」（提案のフックへ渡す条件 ・採用の API の引数 ・無効化 ・通知）の差は、既存の 40 場面すべてで **0 件**（§5）。
- SP には書き込んでいない（読んだだけ）。

## 1.1 Plan の承認（開発者の回答の引用）

Plan で `AskUserQuestion` に答えてもらった内容を逐語で引く。

- §9.4-1 技の表記 ＝ 「**(a) 既定のプリセット (Recommended)**」
- §9.4-2 条件のリセットの範囲 ＝ 「**(a) モードは保つ (Recommended)**」
- §9.4-3 欄の誤りの出し方 ＝ 「**(b) まとめ＋直下 (Recommended)**」
- §3.3-2 で追加する改善 ＝ 「**計算中は押せない, 区画の見出しを「重ねる技」に, ★数値欄で中身を全選択, N の説明・弾の注記を撤去**」（4 つすべて）

その後、計画は `ExitPlanMode` で承認された。

## 2. §3.3 着手前の確認の結果

### 3.3-0 SP が読めるか（逐語）

```
$ git -C /home/user/tacpendium-setplay log -1 --format='%H %ad %s'
d9c620b4b4484733d7a11640563587be902ba32f Tue Nov 10 22:34:08 2026 +0900 Merge pull request #28 from plexiblinp/claude/beautiful-babbage-jm17hf
```

### 3.3-1 M54-01 がマージ済みか

`3bab390 Merge pull request #469 from plexiblinp/claude/m54-01-setplay-safe-jump-0qdboq`。条件パネルのモードは 4 つ（meaty ／ gap ／ filler ／ safe_jump）。

### 3.3-2 SP のフィルター周りの改善の全数と、取り込みの選択

走査した範囲：SP の `docs/progress/`（S*-report ・S*-review ・日付の ux 報告）・`web/src/lib/changelog.ts` ・`git log --oneline`（語＝ux ・filter ・picker ・reset ・error ・notation ・絞り ・選び ・リセット ・誤り ・表記 ・ピッカー ・有利）・`docs/`。読んだ実装＝`web/src/components/ConditionsPanel.tsx` ・`TargetPicker.tsx` ・`App.tsx` ・`lib/formState.ts` ・`lib/conditions.ts` ・`lib/advantage.ts` ・`lib/notation.ts` ・`lib/data.ts`。**★＝RESEARCH-01 の B-1 に無いもの。**

| # | SP の改善（SP のファイル） | なぜ（SP の報告） | 本体の着手時の形 | 選択 |
|---|---|---|---|---|
| A | 選び方の切り替え（種類で選ぶ ／ 1 つの技を指定）・選んだ側だけを出す（`ConditionsPanel.tsx:177-225`） | 旧の 2 つの部品が分かりにくい（S6-report:300、S7 Q4） | 種別の欄と「特定の技から探す」を縦に並べ、技を選ぶと種別は disabled | 決定済み → 入れた |
| B | 技が未選択なら押せない（:89 ・:399） | 隠れた種類で計算していた（S7-review 中-1） | 無い | 決定済み → 入れた |
| C | 種類 0 個なら押せない（`formState.ts:113-117`） | 空の種類はサーバが既定へ戻し、押した条件と違う結果になる（S5-report:133） | 無い（空のまま送る） | 決定済み → 入れた |
| D | 誤りを「提案を出す」の上へ一覧で出す（`form-errors`） | ― | 欄ごとに直下 | 決定済み → (b) で入れた |
| E | ★最初の表示で赤くしない（`ConditionsPanel.tsx:90-97`） | 最初から赤い画面にしない | ― | D に含めた。**推測**: 本体には空欄の KA ・キャラの欄が無く、既定値はすべて正しいので、最初の表示で出る誤りは 0 件。種類 0 個の誤りは利用者が外したときだけ出る |
| F | 条件のリセット（`App.tsx:277-285`） | S5 の開発者の要望 | 無い | 決定済み → (a) で入れた |
| G | 計算中は押せない | ― | 押すと前の要求を取り消す | 選んだ → 入れた |
| H | 見出しを「重ねる技」に（`setplay.targetTypeLegend`） | 「重ねる技」の見出しに合わせた（S7-report:95） | 「当てたい技の種別」 | 選んだ → 入れた（5 言語） |
| I | ★数値欄をクリックすると中身を全選択（`selectAllOnFocus`） | ― | **既に在った**（`suggestionInput.ts` の `selectAllOnFocus`。M47-04 追補。テスト「4 つの欄はクリックで中の数を全選択する」が固定済み） | 選んだ → **取り込むものが無かった**（差なし） |
| J | N の説明 `nRangeHelp` と弾の注記 `projectileNote` を撤去（S6-report:293） | 冗長 | 出している | 選んだ → 撤去した（キーも 5 言語から撤去） |
| K | ピッカーで区分を変えても選んだ技を消さない ・`system` を除く | ― | 同じ | 差なし |
| L | 重ねたときの有利（`lib/advantage.ts`） | 友人の要望（2026-10-25） | 無い | 決定済み → 入れた |
| M | 技の表記 4 種（`SettingsBar`） | ― | `nameJa ?? code` の固定 | 決定済み → (a) 既定のプリセット。画面に切り替えは置かない |
| ― | 計算 ・API の変更が要る改善 | ― | ― | **0 件**（`git log 61e11ec..HEAD -- engine internal cmd` は S8 のローカル版と公開版の取り込みだけ）⇒ §9.3 の撤退条件 2 には当たらない |

**取り込まないと決めたもの**（使い方 ・注意と対策 ・コピー ・計算時間 ・共有 ・票 ・キャラ ・KA の入力）は入れていない。

### 3.3-3 重ねたときの有利の材料

提案の応答（`internal/api/setplay/dto.go` ・`web/src/features/setplay/types.ts`）には on_block ／ on_hit が無い。ただし画面は既に `useMovesByCharacter`（`GET /api/moves?character_id=`）で技の一覧を持っており、`Move.onBlock` ／ `Move.onHit` を含む（`web/src/features/moves/types.ts:37-38`）。行の `steps[role=target].moveId` と `n` から組める。⇒ **§9.3 の撤退条件 1 には当たらない**（応答に項目を足していない）。

### 3.3-4 表記の解決の仕組み

`useMoveAliasLookup`（`web/src/features/combo/hooks/useMoveAliasLookup.ts`）＋ `resolveMoveLabel` ／ `recipeWord` ／ `NO_ALIAS`（`web/src/features/combo/moveLabel.ts`）。確定反撃サーチ（`PunishMovePresetAlias.tsx`）・レシピエディタ（`SetupRecipeEditor.tsx:133`）・1 行のレシピ（`formatRecipeLine`）が使う。DES-004 §5.3 の解決順（当該 → 基 → 公式名 → code）。

### 3.3-5 赤になる見込み（着手前の grep）

- golden（`SetplaySuggestionSection.golden.test.tsx`）は全面的に差が出る ⇒ §5。
- E2E: `m54-01-safe-jump-mode` の `getByTestId("setplay-mode").getByRole("button")` の全数一致 ⇒ **モードの切り替えの中には部品を足していない**ので保てる（選び方の切り替えは別の `setplay-target-mode`）。`m47-04` ・`m54-01` の `setplay-type-fieldset` 0 件 ⇒ testid を残した。`m19-02` の `setplay-type-*` ⇒ 残した。
- 画面全体の `select` ・`combobox` ・`button` を数える E2E：`grep -rn 'locator("select")\|getByRole("combobox")\|getByRole("button")' web/e2e/*.spec.ts` の結果、setplay の画面（`/combos/:id`）で数えるものは 0 件（当たったのは `m49-03` ・`m51-02c` ・`m51-03` の別の画面と、`m54-01` の `setplay-mode` の中に限ったもの）。

### 3.3-6 段 (ii) の基準値（編集の前に取った）

コマンドは §8 と同じ形。

| コマンド | 基準値（着手基点 `45f7d3d`） |
|---|---|
| `go test -count=1 ./...` | EXIT=0 ・`--- FAIL` 0 件 |
| `make test-go-debug` | EXIT=0 ・`--- FAIL` 0 件 |
| `make test-web` | EXIT=0 ・Test Files 316 passed ・Tests 4585 passed |
| `make e2e` | EXIT=0 ・**602 passed**（10.8m） |

## 3. 実装（as-built）

| 面 | ファイル | 中身 |
|---|---|---|
| 有利 | `web/src/features/setplay/advantage.ts`（新規） | `meatyAdvantage(suggestion, moveById)`＝重ねるモードで、当てる技が投げでなく、on_block か on_hit が在るとき `{block: onBlock+n−1, hit: onHit+n−1}`（無い側は null）。`formatAdvantage`（±0 ／ +v ／ v） |
| 条件 | `hooks/useSetplaySuggestionConditions.ts` | `targetMode`（types ／ move。種類へ戻すと技を外し、種類のチェックは保つ）・`SETPLAY_CONDITION_DEFAULTS`（初期値と reset が同じ値を使う）・`formErrors`（いまのモードの欄の誤り。フォーカス先の id つき）・`submitBlockReasons(running)`・`reset()`。`showPicker` は撤去。★Phase C で旧の `currentModeFieldsValid` ・`usingSpecificMove` も撤去した（押せる条件は `submitBlockReasons` の 1 本＝レビュー H-1） |
| 検索 | `hooks/useSetplaySuggestionSearch.ts` | `clearResults()`（リセットで結果の欄を検索の前へ戻す） |
| パネル | `components/SetplayConditionPanel.tsx` | 並び＝モード → 重ねる技（選び方 → 種類か技）→ 範囲 ＋ 並び順 → 絞り込み → 誤りのまとめ → ［提案を出す］［条件をリセット］→ 押せない理由 → 時間の警告。`setplay-clear-move` を撤去 |
| 欄 | `components/SetplayRangeFields.tsx` | 数値欄へ id（まとめから移る先）。`nRangeHelp` ・`projectileNote` を撤去 |
| ピッカー | `components/SetplayTargetPicker.tsx` | 技名を `moveName`（表記の解決）で出す。「解除」を撤去 |
| 行 | `components/SetplaySuggestionRow.tsx` ・`SetplaySuggestionResults.tsx` | 重ねるモードの行に `setplay-meaty-advantage`（「ガード {block} / ヒット {hit}」。片方だけなら片方）。レシピの span に `data-i18n-data="move-name"` |
| セクション | `components/SetplaySuggestionSection.tsx` | `useMoveAliasLookup(characterId) ?? NO_ALIAS` で `moveName` ・`displayName` を作り、行 ・ピッカー ・採用のパネルへ渡す。採用の既定名だけは `officialName`（公式名）。`running`（計算中 ／ さらに表示の取得中）・`handleReset` |
| ロケール | `web/src/locales/*.json`（5 言語） | 足したキー 13（`setplay.targetModeLabel` ・`targetModeTypes` ・`targetModeMove` ・`targetMoveRequired` ・`targetTypesRequired` ・`reset` ・`formErrorsLabel` ・`blocked.running` ・`blocked.fieldErrors` ・`meatyAdvantage` ・`meatyAdvantageBlock` ・`meatyAdvantageHit` ＋ `targetTypeLegend` の値を「重ねる技」へ）・撤去したキー 5（`pickTargetToggle` ・`clearSelectedMove` ・`picker.clear` ・`nRangeHelp` ・`projectileNote`）。zh-Hans ・zh-Hant ・ko は仮訳 |

### 3.1 設計判断（複数案と選定理由）

1. **有利の材料の取り方**——(a) 画面が既に持つ技の一覧から組む ／ (b) 応答に出力専用の項目を足す。⇒ **(a)**。指示書の型の行（Go の変更なし）と §1.3 に合う。サーバの `blockSafe` の絞り込み（`refine.go:43-55`）と同じ式（`onBlock + N − 1`）で、E2E `m47-05` J が同じ式でサーバの絞り込みを確かめている。
2. **値の無い側**——(a) 「—」を出す（SP）／ (b) 出さない（指示書 §4.2）。⇒ **(b)**。指示書どおり。片方だけのときの文言キーを 2 つ足した。
3. **技の表記を行に出す形**——(a) `recipeWord`（表記が在れば表記、無ければ公式名）／ (b) 公式名 ＋ 表記を添える（技ボタンの形）。⇒ **(a)**。行はレシピ 1 行であり、上部のレシピ行（`formatRecipeLine`）と同じ形にした。ピッカーの選択肢も同じ関数で出すので、行とピッカーで食い違わない。
4. **採用で付ける既定のセットプレイ名**——(a) 表記で付ける ／ (b) 公式名のまま。⇒ **(b)**。**推測**: 名前は保存されるデータであり、表記は見せ方の設定である。表記の設定を変えると保存される名前が変わる形は避けた。採用のパネルのジャンプ攻撃の選択肢は表記で出す（§4.3 の「採用のパネルの技名」）。
5. **選び方を「種類」へ戻したときの技**——(a) 外す（SP）／ (b) 保つ。⇒ **(a)**。SP の形。種類のチェックは保つ（SP も同じ）。もう一度「1 つの技を指定」へ移ると未選択から始まる。
6. **押せない理由の並べ方**——1 行ずつ全部出す（計算中 ／ 技が未選択 ／ 種類 0 個 ／ 欄の誤り ／ 安全飛びの値が無い）。欄の誤りの中身はまとめに出すので、理由の側は「欄の誤りを直すと押せます」の 1 行にした（推測: 同じ文を 2 回並べない）。種類 0 個はまとめと理由の両方に出す（指示書 §4.1 が理由の 1 つとして挙げているため）。
7. **計算中**——`applied != null && (isLoading || isPlaceholderData)`。「さらに表示」の取得中も計算中に含めた（推測: 同じ要求の続きであり、中断も同じボタンで止まる）。
8. **リセットの範囲**——モードは保つ（§9.4-2 (a)）。今のモードの欄に限らず、全モードの欄 ・並び順 ・種類 ・ダメージ 0 ・絞り込み ・選び方 ・安全飛びの種類を既定へ戻す（推測: 「今のモードの条件だけ」を厳密に取ると、別のモードへ移ったときに古い値が残る。SP も全部を戻す）。結果の欄は検索の前へ戻す（SP の形）。

## 4. テスト

| 種類 | ファイル | 足したもの |
|---|---|---|
| 純粋な関数 | `advantage.test.ts`（新規・8 本） | 式（N − 1）・N=1 ・当てる技を見る（繋ぎではない）・投げ ・他のモード ・技が無い ・値が両方無い ／ 片方だけ ・表記 |
| 部品 | `SetplaySuggestionSection.test.tsx` | 選び方（出す欄 ・値の保ち方）・区画の並び ・誤りのまとめ（フォーカス ・モードごと）・押せない理由（種類 0 個 ／ 技が未選択 ／ 欄の誤り ／ 安全飛びの値なし ／ 計算中 ／ さらに表示の取得中）・リセット（モードを保つ ・全欄 ・結果）・有利の行（重ねる ／ 汚連携）・表記（行 ・ピッカー ・既定が公式名 ・採用の既定名は公式名） |
| golden | `SetplaySuggestionSection.golden.test.tsx` | 場面 3 本を追加（`target-mode-errors-and-reset` ・`running-blocks-generate-and-reset` ・`notation-preset-alias`）。`useMoveAliasLookup` のモック ・鎖骨割りへ on_block −2 ／ on_hit +1 |
| E2E | `web/e2e/m54-02-setplay-twin-ui.spec.ts`（新規・3 本） | ①重ねるモードで「1 つの技を指定」→ 技を選ぶ → 提案を出す → 行の有利が API の値（on_block ／ on_hit ＋ N − 1）と一致 ②リセット（モードを保つ ・欄 ・結果）③誤りのまとめ → 欄へフォーカス。英語の画面の見張りには入らない（setplay を見る英語の spec は無い）。技名の要素には `data-i18n-data` を付けた |

## 5. 常設の golden の差（`SUPP-001` §5.5.9）

更新＝`TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/features/setplay/components/SetplaySuggestionSection.golden.test.tsx`。更新前は **42 本中 42 本が赤**（追加した場面 3 本 ・「期待値のシナリオの集合が同じ」を含む）。

分類は scratchpad のスクリプト（着手基点の json と新しい json を手番ごとに並べ、変わった DOM の行を下の 6 つの型に当てた）で出した。**未分類の行は 40 場面すべてで 0**。**外へ出したもの（effects）の差は既存の 40 場面すべてで 0**（提案のフックへ渡す条件 ・中断 ・採用の API の引数 ・無効化 ・通知が同じ）。

| 型 | 理由 | 当たった場面 |
|---|---|---|
| A 選び方 ・区画の並び ・見出し | §1.2-2 ・3、§3.3-2 H | 条件パネルを描く 38 場面すべて |
| F 条件をリセット（ボタン 1 つ） | §1.2-6 | 同じ 38 場面 |
| J N の説明 ・弾の注記の撤去 | §3.3-2 J | 同じ 38 場面（最初の手番が重ねるモード） |
| L 重ねたときの有利 | §1.2-4 | 重ねるモードの行を出す 17 場面（`adopt-*` の重ね ・`keyboard` ・`meaty-fields` ・`result-filters` ・`show-more-*` ・`truncated` ・`reject-and-reset` ・`en-results-and-adopt` ほか） |
| D 誤りのまとめ ・押せない理由 | §1.2-3 | 欄の誤りを作る 8 場面（`meaty-fields` ・`gap-fields` ・`other-mode-invalid-fields-defaulted` ・`en-conditions-all-modes` ・`filler-fields-then-safe-jump-mode`）・技が未選択（`initial-and-target-conditions`）・計算中（`loading-and-cancel` ・`show-more-and-placeholder`）・安全飛びの値なし（`safe-jump-mode-no-values`） |
| G 計算中は押せない | §3.3-2 G | `loading-and-cancel`（2 手番）・`show-more-and-placeholder`（1 手番）。ほかに `initial-and-target-conditions` の「1 つの技を指定」へ移った手番で押せなくなった（技が未選択＝B） |
| 差なし | 条件パネルを描かない | `ka-null` ・`ka-null-en` |

**手順を直した場面**: `initial-and-target-conditions` だけ。「特定の技から探すを開く ／ 閉じる」「選択を解除」の 3 手番を、「選び方を『1 つの技を指定』へ」「選び方を『種類で選ぶ』へ戻す」の 2 手番へ替えた（撤去した部品を押していたため）。

**分類の限界**: 型の当て方は行の文字列の正規表現であり、`<div>` ・`<label>` のような汎用の行は A に寄せている（A の再構成で増減するため）。

## 6. 既存のテストの直し（§2.3）

| テスト | 直し | 理由 |
|---|---|---|
| 「特定技を選ぶと種別欄が無効化、クリアボタンで再活性化(#3)」 | 「選び方は既定で『種類で選ぶ』。切り替えると選んだ側の欄だけを出す」と「技を選んで…『種類で選ぶ』へ戻すと技は外れ…」の 2 本へ置き換えた | 開閉 ・クリアの部品を撤去した（§1.2-2） |
| 「M47-02: 重ねるモードは項目名・範囲表記・説明の 1 行を出し…」 | 説明の行が「無い」ことを確かめる形へ | §3.3-2 J |
| 「M47-02: 弾の説明は…ON のときだけ出る」「…汚連携モードでは出ない」 | 「弾の注記は ON でも出ない」の 1 本へ | §3.3-2 J |
| 「M54-01: 安全飛びのモードは当てる技の条件…を出さない」 | `pickTargetToggle` の文言で無いことを見ていたのを、`setplay-target-fieldset` が無いことへ | 開閉のボタンを撤去した |

E2E は既存の spec を 1 本も直していない。

## 7. 破壊確認（§4.5）

型検査を回してから赤を数えた。どれも型検査は緑（EXIT=0）。

### (1) もう一方の側の欄を出したままにする

`SetplayConditionPanel.tsx` の `targetMode === TARGET_MODE_MOVE ? (…) : (<SetplayTargetTypeFields …/>)` を、ピッカーの後ろに種類の欄を常に出す形へ替えた。

```
B1 TSC EXIT=0
B1 EXIT=1
     × M54-02: 選び方は既定で「種類で選ぶ」。切り替えると選んだ側の欄だけを出す 32ms
      Tests  1 failed | 91 passed (92)
```

### (2) 有利の関数の「＋ N − 1」を外す

`advantage.ts` の `const shift = suggestion.n - 1;` を `const shift = 0;` へ替えた。

```
B2 TSC EXIT=0
B2 EXIT=1
     × 当てる技の on_block ／ on_hit に N − 1 を足す 8ms
     × 見るのは当てる技(role=target)であり、繋ぎの技ではない 1ms
     × 値が両方無ければ出さない。片方だけなら、無い側は null 1ms
     × 重ねたときの有利: 重ねるモードの行に on_block ／ on_hit ＋ N − 1 を出す 17ms
      Tests  4 failed | 96 passed (100)
```

### (3) 表記の解決を `nameJa ?? code` へ戻す

`SetplaySuggestionSection.tsx` の `const aliasLookup = useMoveAliasLookup(characterId) ?? NO_ALIAS;` を `(useMoveAliasLookup(characterId) && NO_ALIAS) ?? NO_ALIAS` へ替えた（常に表記なし＝`nameJa ?? code`）。**★1 回目と 2 回目は型検査が赤になる形**（`moveName` を直に `m.nameJa ?? m.code` にすると import が使われず TS6133 になる）だったので、型の通る形でやり直した。

```
B3 TSC EXIT=0
B3 EXIT=1
     × 技の表記: 既定のプリセットの表記で行 ・ピッカー ・採用のパネルの技名を出す(同じ解決) 15ms
     × 技の表記: 採用で付ける既定の名前は公式名のまま(保存される名前を表記の設定で変えない) 6ms
     × notation-preset-alias 90ms
      Tests  3 failed | 133 passed (136)
```

3 つとも戻した後の `git status --short` は空（出力なし）。

### Stryker（`D-1330`）

入れ方は `docs/audits/20261111-trial-shellcheck-stryker.md` §1-2 の逐語どおり（scratchpad に `@stryker-mutator/core@10.1.1` ・`@stryker-mutator/vitest-runner@10.1.1` を `npm install --ignore-scripts --no-audit --no-fund --legacy-peer-deps`。integrity は同書の値と一致：core＝`sha512-4xJAOCw9…ABB3Q==` ・vitest-runner＝`sha512-w/OmNt1v…xy1IQ==`。`web/` を tar で写し、`node_modules` は本物へのリンク）。**リポジトリには道具を足していない。** 設定＝`mutate: ["src/features/setplay/advantage.ts"]` ・`coverageAnalysis: perTest` ・`vitest.related: true`。

```
STRYKER EXIT=0
All files     |  98.00 |   98.00 |       49 |         0 |          1 |        0 |        0 |
 advantage.ts |  98.00 |   98.00 |       49 |         0 |          1 |        0 |        0 |
real	0m56.018s
```

生き残った変異は 1 つ：

```
[Survived] EqualityOperator
src/features/setplay/advantage.ts:50:10
-     return v > 0 ? `+${v}` : String(v);
+     return v >= 0 ? `+${v}` : String(v);
```

**等価な変異**である（直前の行 `if (v === 0) return "±0";` で 0 は先に返るため、`v > 0` と `v >= 0` は同じ値を返す）。テストを足して殺すことはできないので、そのままにした。

## 8. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec）

```bash
go test -count=1 ./... > s2/gotest.txt 2>&1; echo "GO EXIT=$?"; grep -cE "^--- FAIL" s2/gotest.txt
make test-go-debug > s2/godebug.txt 2>&1; echo "DEBUG EXIT=$?"; grep -cE "^--- FAIL" s2/godebug.txt
make test-web > s2/web.txt 2>&1; echo "WEB EXIT=$?"; sed 's/\x1b\[[0-9;]*m//g' s2/web.txt | grep -E "Test Files|Tests  "
make e2e > s2/e2e.txt 2>&1; echo "E2E EXIT=$?"; sed 's/\x1b\[[0-9;]*m//g' s2/e2e.txt | grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)"
```

```
GO EXIT=0
0
DEBUG EXIT=0
0
WEB EXIT=0
 Test Files  317 passed (317)
      Tests  4611 passed (4611)
```

```
E2E EXIT=0
  605 passed (11.4m)
```

- E2E は基準 602 → 605（新規 `m54-02-setplay-twin-ui.spec.ts` の 3 本）。failed ・flaky ・skipped は 0（出力の集計行は `605 passed` の 1 行だけ）。

- Vitest は 4585 → 4611（+26。足したもの − 置き換えたもの）。Test Files は 316 → 317（`advantage.test.ts`）。
- `cd web && pnpm typecheck:e2e`：TCE EXIT=0。
- 段 (i) で回した E2E（`make e2e-only P="m54-02 m54-01 m19-01 m19-02 m19-03 m47-03 m47-04 m47-05 m24-05 m50-03"`）：E2E-REL EXIT=0 ・**47 passed**（新しい 3 本を含む）。

### 8.1 常設の検査（コマンドごと）

| コマンド | 結果 |
|---|---|
| `bash scripts/check-artifact-integrity.sh` | 1 回目 EXIT=1（`NG check-md-emphasis.sh の --self-test が「自己検査: 合格」を出力しない`）。原因はこのセッションの環境に markdown-it-py が無かったこと（`--self-test` の出力＝`ERROR: markdown-it-py が見つかりません`）。**今回の変更とは無関係**。スクリプトが測定に使った版を `pip install markdown-it-py==4.2.0` で入れ（リポジトリの依存ではなく、検査の道具の導入）、2 回目 EXIT=0 ・NG 0 件 |
| `bash scripts/check-import-order.sh` | EXIT=0 |
| `bash scripts/check-enum-sync.sh` | EXIT=0 |
| `bash scripts/check-browser-storage-keys.sh` | EXIT=0（新しいキーは使っていない） |
| `bash scripts/check-code-doc-refs.sh` | EXIT=0 |
| `bash scripts/check-ui-japanese-literals.sh` | EXIT=0 |

### 8.2 取り込み後の段 (ii)（Phase C でソースを変えたため回し直した。取り込みのコミット `b158699`）

```
GO EXIT=0
0
DEBUG EXIT=0
0
WEB EXIT=0
 Test Files  317 passed (317)
      Tests  4613 passed (4613)
E2E EXIT=0
  605 passed (11.5m)
```

- Vitest は 4611 → 4613（M-3 ・L-5 のテスト 2 本）。

### 8.3 撤去した文言の残り

検索語＝`特定の技から探す` ・`選択技をクリア` ・`当てたい技の種別` ・`弾等は持続が長く` ・`起き上がりに、当てる技の持続の何フレーム目` ・`pickTargetToggle` ・`clearSelectedMove` ・`projectileNote` ・`nRangeHelp` ・`picker.clear` ・`setplay-clear-move` ・`setplay-projectile-note` ・`setplay-n-range-help` ・`Search from a specific move` ・`Clear selected move` ・`Meaty move type`。走査範囲＝`web/src` ・`web/e2e` ・`docs/usermanual` ・`internal`（`grep -rnF`。`node_modules` ・`.tmp` を除く）。ロケールの 5 言語は `web/src` に含む。

- 当たったのは 11 行で、すべて「撤去した」と書く注記か、無いことを確かめるテストの行（`SetplaySuggestionSection.test.tsx` 227 ・242-244 ・500-501 ・537 ・541、`SetplayRangeFields.tsx` 210、`golden.test.tsx` 298 ・311）。**利用者に見える文字列（5 言語）の残りは 0。**
- `docs/design/` には残る（`DES-005` §5.6 項目 12 の N の説明 ・弾の説明）。製造は設計書を直さない（`AGENTS.md` §8）ので、設計伝達レポート §2 ・§6 へ載せた。
- 利用者マニュアルの画面写真 `docs/usermanual/images/ch07-combo-detail-3.png` は古い条件パネルを写している（`M54-01` の時点で既に古い）。followup 原稿 `usermanual-setplay-panel-screenshot`（設計伝達レポート §4-4）。

## 9. 変更統計

取り込み ・Phase D の後（報告書 ・設計伝達レポート ・progress-log を含む）:

```
$ git diff --stat 45f7d3d
 .../20261112-m54-02-design-exceptions.md           |  153 +
 docs/progress/M54-02-completion-report.md          |  355 +
 docs/progress/m54-02-review.md                     |  174 +
 docs/progress/progress-log.md                      |    9 +
 web/e2e/m54-02-setplay-twin-ui.spec.ts             |  135 +
 web/src/features/combo/hooks/useMoveAliasLookup.ts |    3 +-
 web/src/features/combo/moveLabel.ts                |    4 +-
 web/src/features/setplay/advantage.test.ts         |   78 +
 web/src/features/setplay/advantage.ts              |   51 +
 .../setplay/components/SetplayConditionPanel.tsx   |  220 +-
 .../setplay/components/SetplayRangeFields.tsx      |   25 +-
 .../components/SetplaySuggestionResults.tsx        |    7 +
 .../setplay/components/SetplaySuggestionRow.tsx    |   30 +-
 .../SetplaySuggestionSection.golden.test.tsx       |   67 +-
 .../components/SetplaySuggestionSection.test.tsx   |  363 +-
 .../components/SetplaySuggestionSection.tsx        |   43 +-
 .../setplay/components/SetplayTargetPicker.tsx     |   20 +-
 .../setplay-suggestion-section.golden.json         | 9432 ++++++++++++--------
 .../hooks/useSetplaySuggestionConditions.ts        |  199 +-
 .../setplay/hooks/useSetplaySuggestionSearch.ts    |   10 +
 .../setplay/hooks/useSetplaySuggestions.ts         |    4 +-
 web/src/features/setplay/types.ts                  |    3 -
 web/src/locales/en.json                            |   23 +-
 web/src/locales/ja.json                            |   23 +-
 web/src/locales/ko.json                            |   23 +-
 web/src/locales/zh-Hans.json                       |   23 +-
 web/src/locales/zh-Hant.json                       |   23 +-
 27 files changed, 7652 insertions(+), 3848 deletions(-)
```

- 新規のファイル（`m54-02-setplay-twin-ui.spec.ts` ・`advantage.test.ts` ・`advantage.ts` ・完了報告 ・レビュー報告書 ・設計伝達レポート）は `+` だけ（deletions なし）。`progress-log.md` も追記だけ（+9）。作る前に `ls` で同名が無いことを確かめた（`No such file or directory`）。
- `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/package.json` は変えていない（上の一覧に無い）。

## 10. 開発者の手動確認（§7.1-4）——お願いすること

SP を横に並べて見比べてください。

1. 選び方の切り替え（種類で選ぶ ／ 1 つの技を指定。選んだ側の欄だけが出るか）
2. 区画の並び（モード → 重ねる技 → 範囲 ＋ 並び順 → 絞り込み → 誤りのまとめ → ［提案を出す］［条件をリセット］→ 押せない理由 → 時間の警告）
3. 誤りのまとめ ・押せない理由（欄を空にする ／ 種類を全部外す ／ 技を選ばない ／ 計算中）
4. 重ねたときの有利が SP と同じ値か（同じキャラ ・同じ KA ・同じ技で）
5. 技の表記（設定の既定のプリセットを numeric ／ srk へ替えて、行 ・ピッカー ・採用のパネル）
6. 条件のリセット（モードが保たれるか）
7. §3.3-2 で選んだ改善（計算中は押せない ／ 見出し「重ねる技」／ N の説明 ・弾の注記が無い）

### 10.1 結果（2026-11-12・開発者）

- **1〜6 は問題なし。**
- **7 は確認待ち**——開発者から「どこの話か」の質問があり、場所を説明した（見出し＝モードの直下の区画〔選び方の上〕の見出し。N の説明 ・弾の注記＝重ねるモードの「重ねる持続の位置」の欄の下にあった灰色の 1 行〔撤去したので出ないのが正しい〕。計算中＝「提案を計算中...」の間は［提案を出す］［条件をリセット］が押せず「計算中は押せません」が出る）。結果をもらったら本節へ追記する。
- **【同日追記】7 も問題なし**（2026-11-12・開発者）。⇒ **手動確認は 1〜7 すべて OK。**

### 10.2 決めることの回答（2026-11-12・開発者）

- 設計伝達レポート §2 の 3 件（N の説明 ・弾の説明の撤去 ／ 計算中は押せない）＝**問題なし**（承認）。
- 汚連携のモードでも見出しが「重ねる技」＝**問題なし**（今のまま）。
- 利用者マニュアルの画面写真＝**問題なし**（followup の原稿 `usermanual-setplay-panel-screenshot` を設計伝達レポート §4-4 に書いただけで、マニュアルも `followup-backlog.md` も本セッションでは変えていない。登録は設計卓の手番）。
- markdown-it-py 4.2.0 の導入（検査の道具。リポジトリの依存ではない）＝**問題なし**。

## 11. レビュー ・取り込み

- レビュー報告書＝`docs/progress/m54-02-review.md`（fresh subagent。高 6 ・中 4 ・低 6 ＝ 全 16 件）。
- 自動トリアージ＝採用 13 ／ 不採用 3（低 L-2 ・L-3 ・L-4）。**「高」の不採用は 0 件。** 採否と理由はレビュー報告書の末尾「取り込み結果（自動トリアージ）」。
- 取り込みのコミット＝`b158699`。再レビューの往復は 0 回（上限 2）。
- 取り込みで足したテストの破壊確認（M-3）：`SetplaySuggestionRow.tsx` で `SetplayAdoptPanel` へ `displayName` ではなく `officialName` を渡すと、

```
B4 TSC EXIT=0
B4 EXIT=1
     × 技の表記: 採用のパネル(安全飛びのジャンプ攻撃の選択肢)も表記で出す 21ms
      Tests  1 failed | 93 passed (94)
```

  戻した後、そのファイルの差分は取り込みの変更（L-1）だけ。
- H-6 のうち**開発者の手動確認は開発者の手番**（§10）。

## ■ 併せて更新が要るもの

- **CHANGE 番号**：消費なし（製造は自採番しない。`DES-005` §5.6 項目 12 の CHANGE は設計卓が受理の手番で起票＝設計伝達レポート §6）。
- **その番号の写し先**：該当なし。
- **マイグレ連番**：消費なし（`migrations/` の差分 0）。
- **版を上げた文書の参照元**：該当なし（版を上げた文書は無い）。
- **`progress-log.md` へ索引行を追記済み**（Phase D。`check-progress-log-index.sh` EXIT=0）。
- **設計伝達レポートを作成済み**（`docs/handover/design-reports/20261112-m54-02-design-exceptions.md`。push 済み）。
- `docs-map.md` は再生成していない（指示書 §7.4・`D-979`）。

## 12. 書き終えた後の検査（表の全数 22 本 ＋ ファイル引数の md-emphasis）

`docs/process/rules-machine-checks.md` の表の全数から、リリース系の 5 本（`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh` ・`check-release-version.sh`）を除いた 22 本（`rules-work-map` §2.2）。`check-artifact-integrity.sh` を 1 本目に。出力はファイルへ全量を書き、`EXIT=` だけをここに貼る。**本報告 ・progress-log ・設計伝達レポートを書き終えた後に回した。**

```
check-artifact-integrity EXIT=0
check-actions-sha-pin EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
md-emphasis(files) EXIT=0
```

- 最後の行＝`bash scripts/check-md-emphasis.sh docs/progress/M54-02-completion-report.md docs/progress/m54-02-review.md`（本手番で `docs/progress/` に作った 2 本）。設計伝達レポートにも同じ検査を回して EXIT=0。
- `check-doc-inventory.sh` の出力に M54-02 の新しいファイルは出ていない（型に合っている）。
- `check-artifact-integrity.sh` は §8.1 のとおり、markdown-it-py 4.2.0 を入れた後の値。
