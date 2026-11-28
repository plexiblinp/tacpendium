# M54-01 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M54-01-setplay-safe-jump-tab.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M54-01-review-checklist.md` v1.0.0 |
| 対象ブランチ ・範囲 | `claude/m54-01-setplay-safe-jump-0qdboq`、`git diff 2c82524`（HEAD `a14afab`） |
| 完了報告 | `docs/progress/M54-01-completion-report.md` |
| レビュー担当 | 品質レビュー担当（Claude Code・サブエージェント）/ 2026-11-11 |

---

## 総評

最重要ゲートの 3 点はどれも満たしている。(1) モードは 4 つで、有利調整に安全飛びのボタンは無い。(2) 「安全飛びかどうか」の判定は画面の状態（`appliedSafeJump`。`runSearch` が `isSafeJump` から決める）に移った。旧い判定 `s.mode === "filler"` の 3 か所はすべて消えている。(3) 計算への要求（`mode=filler&remain=<値>`。`approach_only` は送らない）・行の印 ・`suggestionKey` ・採用の形は今と同じである。API の型 `SetplayMode` に画面だけの値を混ぜず、`SetplayUiMode` を別に持った設計は筋が良い。破壊確認・golden の差の分類・テスト本数の突き合わせも丁寧である。
指摘は 3 種類に分かれる。1 つ目は失効した記述が 3 か所残っていること（下の「高」。旧の「接近は全モードで効く」・「3 モード共通」、golden のシナリオ名 `filler-*`）。2 つ目は、段 (ii) の常設の検査が全数ではなく 6 本しか貼られていないこと。3 つ目は、開発者の手動確認がまだ無いこと（受理前のゲート）。

---

## 設計準拠性レビュー結果

### §1 モードと欄

| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-1〜4 の実査が報告にあるか | ◎ | 完了報告 §2 の表にある。型・既定・切り替えの部品・欄の分岐、ボタン群の場所・要求・印・採用、値が無いキャラ・一部だけのキャラの扱い、保持場所（`useState` だけで URL ・ブラウザの保存は無い）が書かれている。撤退条件 1 ・2 に当たらないことも明記されている。差分と食い違う点は無い |
| モードが 4 つ、§9.4-1 の決定の並び ・表記か | ◎ | `SetplayConditionPanel.tsx` の `MODE_BUTTONS` が 重ねる ／ 汚連携 ／ 有利調整 ／ 安全飛び の順になっており、開発者の回答 (a) と一致する（完了報告 §1.1）。部品テスト（testid と文言の並び）と E2E（`toHaveText([...])`）の両方が並びを固定している。有利調整は `SetplayFillerFields` の「調整後の有利」の欄だけになった |
| 安全飛びのモードが §4.1 のとおりか | ◎ | `SetplaySafeJumpFields` が 5F ／ 6F ／ 真 のトグル（値つき・`aria-pressed`）、説明の 1 行、選んだ種類の値の 1 行を出す。値の入力欄は無い。値が無い種類は disabled、1 つも無ければ `setplay-safe-jump-unavailable` を出し「提案を出す」も押せない（`currentModeFieldsValid`）。 |
| 提案を出す操作が §9.4-2 の決定の形か | ◎ | 開発者の回答 (b)＝選んでから「提案を出す」。旧 `runSafeJump`（押すとすぐ検索）は消え、トグルは `setSafeJumpPick` だけを呼ぶ。部品テストに「選ぶだけでは要求が出ない」（`lastApplied()` が null ／ 前の値のまま）、E2E に「`setplay-row` が 0 件」の確かめがある |

### §2 判定 ・写し ・採用

| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-2 の旧い判定がすべて置き換わったか（数の一致） | ◎ | 完了報告では 3 か所（`SetplaySuggestionSection.tsx:94`、`SetplaySuggestionResults.tsx:145` と `:153`）。差分でも同じ 3 か所が `appliedSafeJump` へ置き換わっている。HEAD で `grep -rn 's.mode === "filler"' web/src/features/setplay` を回すと 0 件である。残っている `suggestion.mode === "filler"` は 2 か所（`SetplaySuggestionRow.tsx:62` の表示の分岐、`useSetplaySuggestionAdopt.ts:80` の既定名）。どちらも `isSafeJump` を先に見る形であり、判定ではないことを確かめた（報告の「残したもの」と一致） |
| 計算への要求が今と同じか（`approach_only` を含む） | ◎ | `buildParams` は `mode: apiMode`（安全飛びなら `"filler"`）を使う。`remain` は `safeJumpValue`、`approachOnly` は安全飛びなら `false` である。`blockSafeOnly` は meaty のときだけ送り、`chainCancelOnly` は今と同じく掛かる。`setplayApi.ts` は `mode === "filler"` のときに `remain` を送る（変更なし）。E2E が要求の URL で `mode=filler` ・`remain=42` ・`approach_only` 無しを確かめている。golden の effects 比較で、安全飛びのある 4 シナリオの要求の列が着手基点と同一であることも示されている（完了報告 §5） |
| 行の印 ・`suggestionKey` ・採用の形が今と同じか | ◎ | `suggestionKey(s, appliedSafeJump)` は種類を先頭に付ける形のままである。`SetplaySuggestionRow` ・`useSetplaySuggestionAdopt` ・`safeJump.ts`（`buildSafeJumpSteps`）は変えていない。E2E は 2 本で形を確かめている。改修した M47-04 A5 が「繋ぎ ＞ 前ジャンプ ＞ J強K」、新規 spec が「繋ぎ ＞ 前ジャンプ」（技を出さない）である |
| 有利調整で同じ値を入れても印が付かないテスト | ◎ | 部品テスト「M54-01: 有利調整で安全飛びと同じ値(42)を入れても、行に安全飛びの印は付かない」（採用パネルにジャンプの技の選択が出ないことまで見る）と、E2E の 3 本目がある。破壊確認 (1) でこのテストが赤くなることも示されている |

### §3 文言 ・テスト ・破壊確認 ・手動確認

| 項目 | 評価 | 所見 |
|---|---|---|
| 文言が 5 言語にあるか ・告知の記述が新しい形か | ○ | 5 言語すべてに新規 3 キー（`modeSafeJump` ・`safeJumpHelp` ・`safeJumpSelectedValue`）が足され、直したキー 1 つ（`limitations.safeJumpScope`）が「安全飛びのモードは、…」へ改まっている。`check-ui-japanese-literals.sh` は EXIT=0 だった（レビュー担当が再実行）。△ にしなかったが、`safeJumpSelectedValue` の値を確かめる部品テストは i18n のモックのせいで空振りしている（低 L-1） |
| §5 の表のテスト（E2E 1 本以上） | ◎ | 部品テストは 7 本を足し、10 本を直した。新規 E2E の `m54-01-safe-jump-mode.spec.ts` は 3 本である。安全飛びの値が無いキャラ（キャラ 8）と一部だけのキャラ（キャラ 9）も部品テストにある |
| §4.4 の破壊確認 3 つ ・戻した後の `git status --short` ・型の誤りを赤と数えていないか | ◎ | 3 つとも `TSC EXIT=0` を確かめてから Vitest を回しており、赤の内訳（テスト名）も貼られている。1 度目の (1) は `TS6133` の型の誤りで赤になったため数えずに回し直した経緯、(3) は (2) の戻しの失敗を検出して回し直した経緯も、正直に書かれている。戻した後の `git status --short` は空である |
| golden の差の行ごとに理由があるか | ◎ | 41 本を 4 つに分類し（差なし 2 ／ ボタン ＋ 告知だけ 27 ／ 有利調整から安全飛びのブロックが消えた 4 ／ 手順を直した 7）、それぞれに理由がある。要求が 2 件減った `filler-fields-and-safe-jump` の理由（即時検索の廃止と、有利調整の欄への書き込みの廃止）も書かれている。`SUPP-001` §5.5.9（常設の golden。同番号の 2 つのうち 1792 行目の節）に沿っている。ただし、シナリオ名が実態とずれた（高 H-3） |
| 開発者の手動確認（§7.1-4）が完了報告にあるか | △ | 完了報告 §10 は「開発者の確認待ち」で、確かめてほしい 5 項目を並べている。製造の手番としてはこれで正しいが、チェックリスト §6 の「手動確認が無い」は重大扱いである。**受理の前に結果を記入する必要がある**（高 H-4） |

### §4 全数 ・ドキュメント ・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 段 (ii) の全数（`E-125`）・件数の説明 | ○ | Go（`go test -count=1 ./...`：72 ok ／ 0 FAIL）、`make test-go-debug`（73 ／ 0）、Vitest（311 ファイル ／ 4526 本 ＝ 4519 ＋ 7）、`make e2e`（601 passed、✘ 0、新規 spec 3 本）は、どれも `EXIT=` と失敗件数つきで貼られている。件数の説明も成り立つ。**ただし常設の検査は 6 本と `pnpm typecheck:e2e` しか貼られておらず、`rules-work-map` §2.2 の「`rules-machine-checks.md` の表の全数（リリース系 5 本を除く）」に足りない**（中 M-1）。残りの 15 本はレビュー担当が回した。`check-progress-log-index.sh` の EXIT=1（索引行が未記入。Phase D の予定どおり）を除き、すべて EXIT=0 である |
| `migrations/` ・`internal/` ・`cmd/` ・`docs/design/` ・`followup-backlog.md` を変えていないか | ◎ | `git diff --stat 2c82524` に、これらのパスは 1 行も無い（N-1 ・N-6）。新規ファイルは `m54-01-safe-jump-mode.spec.ts` だけで、`+` だけである（`E-225`。deletions は付いていない）。部品テストの本数は 70 → 77 を `grep -cE "^\s+it\("` で確かめた（消えたテストは無い。置き換えた 1 本は題が変わっただけ） |
| 設計伝達レポート（§4 の SP 対応 ・リリースノート、§6 の CHANGE 原稿） | 対象外 | Phase D で作る予定のため、本レビューでは見ていない |
| Plan の承認の引用 ・`progress-log.md` の索引行 | ◎ ／ 対象外 | §9.4-1 (a) と §9.4-2 (b) への開発者の回答が完了報告 §1.1 に引用されている。索引行は Phase D の予定どおり未記入 |

---

## 設計準拠性以外の指摘事項

- **コーディング規約（`AGENTS.md` §4）**: `any` は無い。画面だけの値は定数 `SETPLAY_UI_MODE_SAFE_JUMP` として定義され、API の列挙と混ざっていない。そのため `check-enum-sync.sh` も増えていない（ベースラインどおり）。`import` の順は `check-import-order.sh` で違反なし。`tsc --noEmit` は EXIT=0（レビュー担当が再実行）。
- **ブラウザストレージ（§10.X）**: 新しいキーは無い。`check-browser-storage-keys.sh` は違反なし。
- **状態の設計**: `safeJumpPick`（利用者の選択）と、そこから導く実効の `safeJumpKind`（選んだ種類に値が無ければ、値のある最初の種類）を分けた形は、キャラが替わって値が無くなった場合にも壊れない。「既定は値のある最初の種類」は推測であり、その旨がコードと報告の両方に書かれている（指示書 §9.2）。
- **有利調整の欄への書き込み（旧 `setRemainText(v)`）の削除**: 理由（モードが分かれたので、残すと有利調整へ戻ったときに利用者の値が書き換わっている）は妥当である。テスト（「有利調整の欄は書き換えない」）と golden の要求の差の説明もある。
- **アクセシビリティ**: 種類のトグルに `aria-pressed` が付いた。旧はただのボタンだった。
- **セキュリティ**: 関係する変更は無い。

---

## 推奨修正（優先度別）

- 高（M54完了前に修正必須）:
  - **H-1** `web/src/features/setplay/components/SetplayConditionPanel.tsx` 63 行目のコメント「M47-05: 結果の行の絞り込み…。**接近 ・連打キャンセルは全モードで効く。**」が失効している。本サブで安全飛びがモードになり、`buildParams` は安全飛びのモードで `approachOnly: isSafeJump ? false : approachOnly` を送る。つまり、接近の絞り込みは 4 つのモードのうち安全飛びでは効かない。旧は「安全飛びのボタン」がモードの外にあったので「全モード」は正しかった。本サブで偽になった記述である。「接近は安全飛び以外のモードで効く（安全飛びは ✓ を残して掛けない＝`CHANGE-254`）」の形へ直す。
  - **H-2** `web/e2e/m47-03-suggestion-cancel-and-warning.spec.ts` 98 行目のコメント「// 3 モード共通(有利調整でも出る)。」が失効している。本サブは同じ主張の部品のコメント（`SetplayConditionPanel.tsx` の「4 モード共通」）と部品テストの題（「4 モード共通」）を直したが、E2E のこの 1 行だけが旧のまま残った。「4 モード共通」へ直す（必要なら安全飛びのモードでも警告が出ることを足す）。
  - **H-3** 常設の golden（`SetplaySuggestionSection.golden.test.tsx` と `__golden__/setplay-suggestion-section.golden.json`）のシナリオ名 `filler-fields-and-safe-jump` ・`filler-no-safe-jump-values` ・`filler-partial-safe-jump-values` が実態とずれた。本サブで、後ろ 2 つは有利調整（filler）へ一度も入らずに安全飛びのモードだけを見るシナリオになり、1 つ目も安全飛びの部分は安全飛びのモードで回る。名前は「安全飛びは filler の中にある」という撤回された前提をそのまま述べており、後任が次のシナリオを足すときに複製されうる。名前を変える（期待値は本サブで作り直し済みなので、名前の変更も同じ手番で済む）か、少なくとも各シナリオに「M54-01 以後は安全飛びのモード。名前は M52-16 のまま」の注記を 1 行置く。どちらにしたかを完了報告 §5 に書く。
  - **H-4**（受理前のゲート。製造のコードの欠陥ではない）開発者の手動確認（指示書 §7.1-4、完了報告 §10）の結果を完了報告に記入する。チェックリスト §6 では「手動確認が無い」は重大である。
- 中（M55着手と並行可）:
  - **M-1** 完了報告 §8.1 の常設の検査が 6 本と `pnpm typecheck:e2e` だけである。`rules-work-map` §2.2 の段 (ii) は `rules-machine-checks.md` の表の全数（リリース系 5 本を除く）を求めている。レビュー担当が残りの 15 本（`check-actions-sha-pin` ・`check-change-number-sync` ・`check-completion-report-md-emphasis` ・`check-derived-docs` ・`check-doc-inventory` ・`check-doc-refs` ・`check-followup-backlog` ・`check-go-test-count1` ・`check-instruction-format` ・`check-migration-license` ・`check-playbook-index` ・`check-progress-log-index` ・`check-public-snapshot` ・`check-stop-discipline` ・`check-third-party-attribution`）を HEAD `a14afab` で回した。結果は、`check-progress-log-index.sh` の EXIT=1（索引行が未記入。Phase D で解消する予定）を除き、すべて EXIT=0 だった。取り込みの後に全数を回し直し、`EXIT=` つきで貼る（索引行を足した後の `check-progress-log-index.sh` を含む）。
- 低（将来対応）:
  - **L-1** 部品テスト「M54-01: 安全飛びのモードでは選んだ種類の値を出す」は `textContent` がキー `setplay.safeJumpSelectedValue` と一致することしか見ていない。キーをそのまま返す `t` のモックの下では、`kind` ・`value` を渡し忘れても緑のままである（digest §5「i18n の `t` モックで文面の主張は空振りする」）。実際の値（+42F ／ +43F）は E2E が見ているので実害は小さい。`t` の呼び出しの引数を見る形か、`toMatchObject` で補間の値を確かめる形にすると、題と中身がそろう。
  - **L-2** `useSetplaySuggestionConditions(safeJumpValues: SafeJumpValues | null = null)` の既定値 `= null` は、唯一の呼び元（`SetplaySuggestionSection.tsx:47`）が必ず渡しているので要らない。既定値があると、将来の呼び元が渡し忘れても型検査が通り、安全飛びのモードが黙って押せなくなる。必須の引数にする方が安全である。
  - **L-3** `useSetplaySuggestionConditions.ts` の `currentModeFieldsValid` の入れ子の三項演算子は、字下げがそろっていない（`: isFiller` の次の `? remain != null` が 1 段浅い）。読みやすさだけの問題である。
  - **L-4** 新規 E2E は `ryuCharacterId` ・`moveIdByCode` ・`createCombo` ・`savedStepMoveIds` を `m47-04-filler-only-and-safe-jump.spec.ts` から複製している。`web/e2e/support/` へ寄せる余地がある（既存の spec にも同型の複製があるので、本サブで直す必要は無い）。

---

## 良かった点

- **API の型と画面の型を分けた判断**（`SetplayMode` はそのまま、`SetplayUiMode` を新設）。API へ送れない値が DTO の型に入るのを型の段で防いでいる。注記にも「画面だけの値であり、API・バックエンドの列挙値ではない」と明記されている。
- **旧い判定の全数を、数えたコマンドごと報告した**こと。差分と 1 対 1 で突き合わせられた。「判定ではないので残したもの」2 か所も理由つきで挙げており、レビューで残りを探す手間が要らなかった。
- **破壊確認の失敗を隠さなかった**こと。(1) の 1 度目の型の誤り（`TS6133`）と (3) の 1 度目の戻しの失敗を、結果を捨てて回し直したと書いている。`E-125` の趣旨どおりである。
- **golden の差を分類しただけでなく、要求（effects）の列を着手基点と並べて比べた**こと。「要求が同じ」を DOM の差とは別に示しており、最重要ゲート (3) の根拠が強い。
- **E2E で要求の URL そのものを確かめた**こと（`mode` ・`remain` ・`approach_only` の不在）。画面の印だけでなく計算への写しまで実スタックで固定している。
- **E2E が 1 度目に赤くなった理由（KA 60 では真の 43 で行が出ない＝データの事情）を書き、既に行が出ると分かっている値へ直した**こと。

---

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー担当が回したのは、`pnpm exec vitest run src/features/setplay`（EXIT=0、8 ファイル ／ 179 本）、`pnpm exec tsc --noEmit -p tsconfig.json`（EXIT=0）、常設の検査 21 本（上の M-1 のとおり）だけである。E2E 全数と Go の全数は回していない（完了報告の出力に拠る）。
- 設計伝達レポートと `progress-log.md` の索引行は Phase D で作る予定のため、見ていない。
- `prettier --check` は 13 ファイルで警告を出したが、リポジトリに prettier ・eslint の設定ファイルが無い（ESLint は設定ファイルが無いため起動しない）。既定の書式との差であり、規約違反とは判断しなかった。

## 取り込み結果（自動トリアージ）

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| H-1 `SetplayConditionPanel.tsx` の「接近 ・連打キャンセルは全モードで効く」が失効 | **採用** | 注記を「欄は全モードで出す ／ 安全飛びのモードでは接近を送らない ／ 連打キャンセルは全モードで効く」へ直した |
| H-2 `m47-03-suggestion-cancel-and-warning.spec.ts` の「3 モード共通」 | **採用** | 「4 モード共通」へ直した |
| H-3 golden のシナリオ名が「安全飛びは filler の中」の前提のまま | **採用** | `filler-fields-and-safe-jump` → `filler-fields-then-safe-jump-mode` ／ `filler-no-safe-jump-values` → `safe-jump-mode-no-values` ／ `filler-partial-safe-jump-values` → `safe-jump-mode-partial-values`。期待の json は `TACPENDIUM_UPDATE_GOLDEN=1` で作り直し、**中身はキーの名前の置き換えを除いて取り込み前と同一**（スクリプトで比べて `True`。40 シナリオ） |
| H-4 開発者の手動確認が未記入 | **採用（開発者の手番として残す）。⇒ 開発者の確認済み（2026-11-11。1〜4 OK ・5 は該当なし）** | 製造のコードの欠陥ではなく、確認は開発者だけが行える（指示書 §7.1-4）。完了報告 §10 に確認の手順 5 点を置き、開発者の確認待ちのまま提出する。**不採用ではない**（握り潰していない） |
| M-1 §8.1 の常設の検査が表の全数に足りない | **採用** | `rules-machine-checks.md` の表の全数（リリース系の 5 本を除く 22 本）を完了報告を書き終えた後に回し、完了報告 §8.1 へ貼った |
| L-1 「選んだ種類の値を出す」の確かめが i18n のモックで空振り | **採用** | モックに `setplay.safeJumpSelectedValue` の差し込みを足し、5F（42）と真（43）の値そのものを確かめる形へ |
| L-2 引数の既定値 `= null` が要らない | **採用** | 既定値を外した（呼び元は 1 か所で、値を渡している） |
| L-3 入れ子の三項演算子の字下げ | **採用** | 字下げをそろえた |
| L-4 新規 E2E のヘルパが m47-04 からの複製 | **不採用** | 既存の setplay の spec（m47-04 ・m47-05 等）も各 spec が自分のヘルパを持つ形であり、それに倣った。共通化は複数 spec を触る別の手番（低のため理由を記して進める） |

- 「高」の不採用は **0 件**。再レビューは行っていない（往復 1 回目で取り込みを終えた）。
