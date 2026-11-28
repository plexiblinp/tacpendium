# 設計伝達レポート（例外レポート） — `M54-01`（セットプレイ自動提案の安全飛びを、有利調整から分けて自分のタブにする）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-11。`/ipf M54-01` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M54-01-setplay-safe-jump-tab.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m54-01-setplay-safe-jump-0qdboq`（push 済み）。着手基点 `2c82524`。実装 `8652a36` → 部品テスト ・golden `b246efd` → E2E `22af039` → 取り込み `3004a8f` ほか |
| 関連 | 完了報告 `docs/progress/M54-01-completion-report.md` ／ レビュー `docs/progress/m54-01-review.md` |
| レビュー集計 | 高 4 / 中 1 / 低 4 ＝ 全 9 件。採用 8 / 不採用 1（低 L-4）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。★高 H-4 は「開発者の手動確認が未記入」で、開発者の手番として残した（不採用ではない） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` の差分 0 |
| Plan の承認（§9.4） | 2026-11-11。§9.4-1＝**(a) 末尾に足す**（重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び）。§9.4-2＝**(b) 選んでから押す**（種類を選んで「提案を出す」）。撤退条件 1 ・2 とも当たらなかった（Go の変更不要 ・モードは `useState` だけで保存 ・URL が無い） |
| 開発者の手動確認（§7.1-4） | 2026-11-11。**1〜4 は OK。5（値が無いキャラ）は該当なし**（全キャラに値がある＝マイグレ `000010` ・`000015`。値が無いときの扱いは部品テスト ・golden が固定する） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **§2 は 1 件・開発者承認済み（2026-11-11）**（`DES-005` の「安全飛びのボタンを押すと調整後の有利の欄に値が入る」を実装しなくなった）。
- **最重要は §1-1（画面のモードの型と計算への写し）と §2-1。§6 の CHANGE（`DES-005` §5.6 項目 12）の材料である。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

API ・スキーマ ・提案の要求 ・応答の形 ・採用で保存するレシピの形は変えていない（新設 ・変更した API 経路は無い）。

### §1-1 モードの型と既定、計算への写し

- **画面のモード**＝`SetplayUiMode = SetplayMode | "safe_jump"`（`web/src/features/setplay/types.ts`。定数 `SETPLAY_UI_MODE_SAFE_JUMP`）。**`"safe_jump"` は画面だけの値で、API ・バックエンドの列挙値ではない。** `SetplayMode`（`meaty` ・`gap` ・`filler`）は変えていない。既定は今のまま `meaty`。保持は `useState` だけ（URL ・ブラウザの保存なし）。
- **並び**＝重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び（`SetplayConditionPanel.tsx` の定数 `MODE_BUTTONS`）。testid は今の `setplay-mode-meaty` ・`-gap` ・`-filler` を保ち、新しいのは `setplay-mode-safe-jump`。
- **計算への写しの場所**＝`useSetplaySuggestionConditions.ts` の `buildParams`（1 か所）。安全飛びのモードなら `mode: "filler"` ・`remain: <その種類の値>` ・`approachOnly: false`。それ以外の欄は他のモードと同じ（連打キャンセルの絞り込みは載る。ガード時 0F 以上は重ねるだけ）。**要求は M47-04 ・M47-05 の安全飛びのボタンと同じ**（golden の要求の列が着手基点と同一＝§1-4）。
- **押せる条件**＝安全飛びのモードは「選んだ種類（既定は値のある最初の種類）に値がある」ときだけ「提案を出す」を押せる。
- ⇒ **`DES-005` §5.6 項目 12 の「3 つ目のモード『有利調整』」の項に、4 つ目のモード「安全飛び」を独立させ、計算は有利調整と同じ（API の値は `filler`）と明文化してほしい。**

### §1-2 「安全飛びかどうか」の判定を置き換えた箇所（全数 3）

着手基点で行の mode（`s.mode === "filler"`）から安全飛びを決めていたのは 3 か所。すべて `appliedSafeJump`（安全飛びのモードで「提案を出す」を押したときだけ種類、他は null＝`useSetplaySuggestionSearch.ts` `runSearch`）へ置き換えた。

| 箇所（着手基点の行） | 用途 |
|---|---|
| `SetplaySuggestionSection.tsx:94` | 不採用の判定のキー（`suggestionKey`） |
| `SetplaySuggestionResults.tsx:145` | 行の React key（`suggestionKey`） |
| `SetplaySuggestionResults.tsx:153` | 行へ渡す `safeJumpKind`（印 ・採用の形を決める） |

- ⇒ **有利調整で安全飛びと同じ値を入れても、安全飛びの印 ・採用の形にはならない**（部品テスト「M54-01: 有利調整で安全飛びと同じ値(42)を入れても…」・E2E `m54-01-safe-jump-mode.spec.ts` の 3 本目）。
- 判定ではないので残したもの＝`SetplaySuggestionRow.tsx` ・`useSetplaySuggestionAdopt.ts` の `suggestion.mode === "filler"`（有利調整の行の表示 ・既定名の分岐。中で `isSafeJump` を先に見る）。

### §1-3 安全飛びのモードの欄（`SetplayRangeFields.tsx` `SetplaySafeJumpFields`）

- 5F ／ 6F ／ 真のトグル（`aria-pressed`。testid と文言 `safeJumpButton`「5F安全飛び(+42)」は今のまま）。値が無い種類は押せない。
- **既定の選択＝値のある最初の種類**（5F → 6F → 真の順）。選んだ種類に値が無くなったときも同じ規則で落ちる。
- 説明の 1 行（`setplay.safeJumpHelp`）・選んだ種類の値の 1 行（`setplay.safeJumpSelectedValue`「5F安全飛び: 繋ぎの後に残す有利 +42F(キャラクターの値)」）。値の入力欄は無い。
- 値が 1 つも無いキャラ＝モードは選べ、種類はすべて押せず、今の文言（`safeJumpUnavailable`）を出し、「提案を出す」を押せない。
- 接近の注記（`safeJumpApproachNote`）は今と同じく ✓ のときだけ安全飛びの欄に出す。
- 当てる技の条件（種別 ・特定の技）・並び順 ・調整後の有利の欄は出さない。
- ⇒ **`DES-005` §5.6 項目 12 の「安全飛びの 3 ボタン」の項を、上の形（有利調整の中 → 安全飛びのモード、押すとすぐ → 選んで「提案を出す」）へ書き換えてほしい。**

### §1-4 常設の golden の差の内訳（`SetplaySuggestionSection` の golden。41 本）

| 分類 | 本数 | 理由 |
|---|---|---|
| 差なし | 2（`ka-null` ・`ka-null-en`） | 条件パネルを描かない |
| モードのボタン 1 つ ＋ 制約の告知の文面だけ | 27 | 4 つ目のモード ・`limitations.safeJumpScope` の文面 |
| 有利調整の欄から安全飛びのブロックが消えた | 4 | 有利調整から安全飛びを外した |
| 手順を安全飛びのモードへ直した | 7 | 新しいモードと §9.4-2 (b)。うち 3 本は改名した（`filler-fields-and-safe-jump` → `filler-fields-then-safe-jump-mode` ／ `filler-no-safe-jump-values` → `safe-jump-mode-no-values` ／ `filler-partial-safe-jump-values` → `safe-jump-mode-partial-values`。レビュー H-3） |

- 要求（`useSetplaySuggestions` の `applied`）は、安全飛びのある 4 本で着手基点と同一。`filler-fields-then-safe-jump-mode` だけ 2 件が減った（種類を選ぶだけでは要求を出さない ／ 有利調整の欄を書き換えなくなった＝§2-1）。
- 「期待値のシナリオの集合が同じ」1 本を含めて 41 本。

### §1-5 文言（5 言語）

- 新規＝`setplay.modeSafeJump`「安全飛び」・`setplay.safeJumpHelp` ・`setplay.safeJumpSelectedValue`。直した＝`setplay.limitations.safeJumpScope`（「安全飛びは、」→「安全飛びのモードは、」。以下は同文）。zh-Hans ・zh-Hant ・ko は `scripts/locale-merge.mjs`（合計 1959 ／ ja 1959）。
- ⇒ **`DES-005` §5.6 項目 12 の「制約の告知に 1 行」の逐語**を、新しい文面へ直してほしい。

## §2 契約・設計に反する独自判断

### §2-1 安全飛びで調整後の有利の欄に値を書き込まなくなった

- **何に反したか**: `DES-005` §5.6 項目 12「安全飛びの 3 ボタン」＝「押すと X をその値にして同じ提案を出す（**欄が空でも押せ、押すと欄に値が入る**）」。指示書 M54-01 はこの点に触れていない。
- **なぜ**: 安全飛びは別のモードになり、有利調整の欄は安全飛びのモードでは描かれない。値は安全飛びの欄が自分で出す（§1-3）。書き込みを残すと、有利調整へ戻ったときに利用者が入れた値が安全飛びの値に置き換わっている。
- **実装**: `web/src/features/setplay/hooks/useSetplaySuggestionSearch.ts` の旧 `runSafeJump` の `setRemainText(String(v))` を消した（`runSafeJump` ごと消え、`runSearch` が両方を出す）。部品テスト「M54-01: 有利調整の欄が空でも安全飛びのモードは押せ、有利調整の欄は書き換えない」が固定する。E2E `m47-04` A5 ・`m47-05` の「欄が 42 になる」の確かめも消した。
- **開発者が承認した（2026-11-11）**＝「『調整後の有利』の欄についてはこれで良い。設計書 DES-005 は伝達レポートで設計卓へ連絡してください。」
- ⇒ **設計卓は §6 の CHANGE で `DES-005` §5.6 項目 12 の括弧書き（「欄が空でも押せ、押すと欄に値が入る」）を消し、as-built へ合わせてほしい。**

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 モードの並びと表記 | (a) 重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び |
| §9.4-2 提案を出す操作 | (b) 種類を選んでから「提案を出す」を押す |

### §3-2 推測で進めた点

- 安全飛びのモードの既定の種類＝値のある最初の種類（未選択で押せない形より 1 クリック少ない）。
- 文言（モード名 ・説明 ・値の 1 行）。モード名は既存の凡例 `safeJumpLegend` と同じ語にした。
- 型を `SetplayMode` に足さず画面だけの `SetplayUiMode` を別に持った（`SetplayMode` は DTO ・要求の型にも使われ、足すと API へ送れない値が型に入るため）。

## §4 設計担当が未把握の残課題・申し送り

- **開発者の手動確認（指示書 §7.1-4）は済み（2026-11-11）**＝1〜4 は OK、5 は該当なし（レビュー H-4 の解消）。
- **followup の既存行の更新の原稿**: `setplay-safe-jump-separate-tab` ⇒ 状態を「M54-01 で実装（安全飛びを 4 つ目のモードに）。開発者の手動確認済み（2026-11-11）。閉じてよい」へ。根拠＝本レポート §1 ・ヘッダ表の手動確認の行。
- **followup の新規登録の候補（任意）**: スラッグ `setplay-e2e-helpers-duplicated` ／ 何が起きるか＝セットプレイの E2E の各 spec が同じヘルパ（`ryuCharacterId` ・`moveIdByCode` ・`createCombo` ・`savedStepMoveIds`）を複製して持つ（`web/e2e/m47-04-filler-only-and-safe-jump.spec.ts` ・`m54-01-safe-jump-mode.spec.ts` 等）／ 根拠＝レビュー L-4（不採用。理由＝既存の spec の形に倣い、共通化は複数 spec を触る別の手番）／ 割付の候補＝改善レーン ／ 新規登録。
- **レビュー低指摘の繰越**: L-4 だけ（上の候補）。他の 8 件は取り込み済み。
- **`tacpendium-setplay` へ移すときの対応**（本サブは SP を変えていない。SP の所在は `M54-RESEARCH-01` E-1 の表）:

| 本体で変えたもの | SP で対応する所 | 移すときにやること |
|---|---|---|
| モードの切り替えに安全飛び（`SetplayConditionPanel.tsx` `MODE_BUTTONS`） | `ConditionsPanel.tsx:48`（`MODES`）・160-169 | `MODES` に画面だけの値を足す（WASM の suggest へ渡す mode は filler のまま） |
| 有利調整から安全飛びのボタンを外し、安全飛びの欄を新設（`SetplayRangeFields.tsx`） | `ConditionsPanel.tsx:250-279`（`isFiller` の分岐の中の `data-testid="safe-jump"`） | 分岐を安全飛びのモードへ移す。押すとすぐ → 選んで「提案を出す」に合わせるかは SP 側の判断 |
| 計算への写し（`buildParams` の `apiMode` ・`remain` ・`approachOnly:false`） | `lib/formState.ts:144-147` `safeJumpConditions` ・`lib/conditions.ts:87-104`（`approach_only` は `safeJump==null` のときだけ） | 形は既に近い。モードから `safeJump` を決める形へ |
| 判定を画面のモードで（§1-2） | `Results.tsx:107-111,165` ・`lib/notation.ts:29-31`（`itemKey`） | 行の mode でなくモードから種類を渡す |
| ―（本体には URL ・計測 ・共有が無い） | **URL の共有キー `sj`**（filler 以外では捨てる）・**計測** `lib/telemetry.ts:73` ・**共有** `lib/share.ts:24-26` ・`lib/appRun.ts:38-44`（`withSharedSafeJump`） | 3 か所とも「安全飛びは filler だけ」を前提にしている。安全飛びのモードを URL の mode に持つなら、古い共有 URL（`mode=filler&sj=…`）を安全飛びのモードとして読み替える案が要る |

- **リリースノートの原稿**: 「セットプレイ自動提案で、安全飛びを『有利調整』から分けて 4 つ目のモード『安全飛び』にしました。5F ／ 6F ／ 真を選んで『提案を出す』を押します。『有利調整』は調整後の有利を入れる欄だけになりました。提案の中身と、採用したときに保存される形（繋ぎ ＞ 前ジャンプ ＞ 選んだ技）は変わりません。」
- **§J 行の原稿**: なし（停止規律の上限に達していない）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 2c82524 -- internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md` は空。
- 採用の形＝`safeJump.ts` `buildSafeJumpSteps` は不変（E2E `m54-01-safe-jump-mode.spec.ts` ・`m47-04` A5 が保存したステップを API で確かめる）。
- 要求の形＝E2E `m54-01-safe-jump-mode.spec.ts` が要求の URL（`mode=filler` ・`remain=42` ・`approach_only` 無し）を確かめる。
- `suggestionKey`（`suggestionInput.ts`）は不変。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- **`DES-005` §5.6 項目 12（セットプレイ自動提案）**:
  - [ ] モードを 4 つに（重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び）。安全飛びは画面のモードで、計算は有利調整と同じ（API の `mode=filler&remain=<その種類の値>`）＝§1-1
  - [ ] 「安全飛びの 3 ボタン（有利調整のモードの中）」の項を、安全飛びのモードの欄へ書き換え（選んで「提案を出す」・既定は値のある最初の種類 ・選んだ種類の値の 1 行 ・入力欄なし ・値が無いキャラは押せない）＝§1-3
  - [ ] 「押すと欄に値が入る」の括弧書きを消す＝§2-1（開発者承認済み）
  - [ ] 有利調整の項の「このモードでは当てる技の条件…を出さない」に、安全飛びのモードも同じと足す
  - [ ] 「安全飛びかどうか」は画面のモードで決める（有利調整で同じ値を入れても安全飛びの印 ・採用の形にならない）＝§1-2
  - [ ] 制約の告知の逐語を「安全飛びのモードは、…」へ＝§1-5
- マイグレ 0 本。番号は起票時に registry で採番。

## §7 教訓（retrospective 行き）

> 親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映（実施者は設計担当）。

- **`make e2e-only P="a|b"` の `|` は Makefile の中でシェルのパイプになる**（EPIPE で落ち、テストは 1 本も走らない）。複数 spec は空白で区切る（`P="m54-01 m47-04"`）。⇒ Makefile の使い方の例に複数 spec の形を足すと踏まない。
- **キーをそのまま返す i18n のモックは、差し込みの値の確かめを空振りさせる**（文言キーだけを比べて緑になる）。値を見るテストは、モックにそのキーの差し込みを足す（レビュー L-1）。
- **基準値を取るテストを裏で回している間にソースを編集すると、基準値が汚れる**（本サブでは Vitest の着手時の 51 本が赤）。⇒ 基準値は編集を始める前に取り終えるか、本数だけを使うと決めて記録する。
