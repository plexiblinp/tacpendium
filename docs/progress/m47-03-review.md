# M47-03 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `ede7542..HEAD`（`6d4450e` ／ `61534b7` ／ `e127f2d` ／ `d72adef`）・ブランチ `claude/jolly-turing-v0qq1r` |
| 指示書 | `docs/instructions/M47-03-suggestion-cancel-and-warning.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M47-03-review-checklist.md` v1.0.0 |
| 完了報告 | `docs/progress/M47-03-completion-report.md`（§9・§10.3・§11〜§13 はレビュー後に埋める欄のため対象外） |
| レビュー日 | 2026-09-27 |

## 総評

最重要ゲートの 3 点は、コードを読んで確かめた範囲ではすべて満たしている。(1) 取り消すと、計算のすべての経路（meaty ／ gap ／ M47-04 の filler・安全飛び）でサーバの計算が止まる。(2) 止めない限り提案の結果は変わらない。(3) 本当のサーバの誤りは 500 ＋ ERROR のまま記録される。取り消しは `cancelProbe` に 1 本化され、重い繰り返しの内側に置かれている。対象は `searchDepth` の候補ループ、`buildFillerUnits` の最内ループ、提案の組み立てのループである。破壊確認で見つけたテストの穴（filler の経路で ctx を渡し忘れても緑のままだった）は `runEngine` という差し替え口と配線のテストで塞いでおり、その経緯も報告に正直に書かれている。一方で、完了を妨げる指摘が 2 件ある。1 つは HEAD で赤くなっている常設の検査で、完了報告はこれを「EXIT=0」と書いている。もう 1 つは、今回打ち切りの条件にした `maxChainLen` のコメントが旧い前提のまま残っていることである。どちらも直すのは小さい。

## 設計準拠性レビュー結果

| # | 項目（チェックリスト節） | 評価 | 所見 |
|---|---|---|---|
| 1 | 計算の経路の表が実装と一致するか（§1） | ◎ | 経路を数え直した。サービスの入口は `SuggestForCombo` の 1 つだけで、`grep` で見ても `internal/` から `Service` を呼ぶのはハンドラだけである。エンジンを呼ぶ箇所は `service.go:388`（meaty・gap）と `service.go:458`（filler）の 2 つで、どちらも `runEngine(ctx, …)` を通る。安全飛びは `mode=filler` で同じ API を呼ぶだけなので、サーバ側に別の経路は無い。これらは完了報告 §3.1 の表と一致する |
| 2 | すべての経路で、繰り返しの内側で取り消しを見ているか（§1） | ○ | 見ている箇所は次のとおり。`setplay.go:303` は `searchDepth` の候補ループで、ここで tick すると再帰の全ノードが数えられる。`setplay.go:207` は反復深化の各回。`service.go:753` は `buildFillerUnits` の最内ループ。`service.go:378` は当てる技 1 つごと。`service.go:400`・`service.go:468` は提案の組み立て。ランキングの前にも確認がある。取り消しを見ない繰り返しとして残っているのは、ソートの `rank` ／ `rankFillerOnly` と、`buildFillerUnits` の最後で 1 段先を見るループの 2 つである。どちらも上限を持つ短い処理で、止まり損ねても、後段の `FindDuplicateInCombo(ctx)` が取り消しを返して 499 になる（低-1） |
| 3 | 止まるまでの時間の計測（§1） | ◎ | §4 に meaty ・gap ・filler（M47-04）の 3 条件がある。止まるまでは 0〜2 ms で、着手前の 4203 ms（B-3）と比べられている。取り消さない要求の所要時間も新旧で交互に 9 回ずつ流して比べている（§4.1） |
| 4 | 止めたときの画面が §9.4-1 の選択どおりか・もう一度押せるか（§1） | ◎ | 選んだ形は「計算中の表示の横に中断 ・空にして『中断しました』」である。`SetplaySuggestionSection.tsx:564-577` と `:557-561` がそのとおりに実装している。もう一度押せることは部品テストと E2E で確かめられている |
| 5 | 止めない限り結果（行 ・順 ・件数）が変わらないか（§2） | ◎ | 報告 §5 で新旧 372 件を突き合わせ、差は 0 である。変わったのは打ち切りの印の偽 → 真 26 件だけで、N-5 に当たる。コード上も、`buildFillerUnits` が単位を作る判定は変わっていない。足したのは戻り値と、最後に 1 段先を見るループだけである |
| 6 | 上限の値が変わっていないか（§2） | ◎ | `engineSafetyCap` 6000 ／ `maxChainUnits` 2000 ／ `maxChainLen` 8 ／ `MaxFillers` 8 ／ `defaultLimit` 200 ／ `maxLimit` 3000 はすべて不変である。`maxChainLen` は `const` から `var` に変わったが、値は同じ |
| 7 | 本当の誤りが 500 のまま記録されるか（§2） | ◎ | `handler.go:143` は `errors.Is(err, context.Canceled)` と `c.Request().Context().Err() != nil` の両方が成り立つときだけ 499 を返す。内部で生じた `context.Canceled` を利用者の取り消しと取り違えないことは、`TestHandler_CanceledErrorButRequestAlive_Stays500` で固定されている |
| 8 | KA 80 以上で警告 ・79 以下で出ない ・境目が定数か（§3） | ◎ | 境目は `SETPLAY_SLOW_KA_THRESHOLD = 80`（`types.ts:64`）で、テストは 79 と 80 の両側を見ている。押せなくはしていない（N-3）。3 モードとも警告を出すことは低-3 で問う |
| 9 | 合成の上限で打ち切りが出るか ・表示に出ない上限が残っていないか（§3） | ○ | `maxChainUnits` と `maxChainLen` の到達を打ち切りに含めた。`MaxFillers` を含めなかったのは開発者の選択であり、報告 §1 に引用がある。報告 §3.2 の上限の全数表は実装と一致する。ただし `maxChainLen` のコメントが旧い前提のまま残っている（高-1） |
| 10 | 取り消しが 500 として記録されないか（§3） | ◎ | 取り消しは 499 を返し、`middleware/logger.go` の `accessLogLevel` で INFO になる。ハンドラの ERROR は出ない。498 が WARN のままであることも、境目の両側としてテストしてある |
| 11 | §5 の表の各行にテスト ・両側 ・破壊確認（§4） | ◎ | 報告 §6.1 の対応表と実際のテストが一致する。破壊確認は型の通る形で 3 通り行い、赤の行も貼られている。破壊 2 が緑のままだったことを隠さず、テストを足してから再度確かめている |
| 12 | 全数の結果がコマンドの出力で貼られているか（§4） | △ | 段 (ii) は §10.3 に貼る運用で、今はプレースホルダである（依頼により指摘しない）。ただし段 (i) の記録 §10.2 に、HEAD の実際と合わない行がある（高-2） |
| 13 | Plan の承認の引用 ・CHANGE-253 §2 の as-built（§5） | ◎ | §1 に 3 点の選択が逐語で引用されている。§8 は通知書 §2 の a〜d と 1 対 1 で突き合わせており、通知書に無い `maxChainLen` を含めたことも明記している |
| 14 | 「N 件」「N 経路」が実数と一致するか（§5） | ◎ | 次の数を数え直し、どれも一致した。`cost_test.go` の変更 6 か所（diff の hunk が 6 つ）。部品テストの中断 5 件（`it` が 5 つ）。フックのテスト 3 件。API のテスト 2 件。E2E は 429 → 431（2 件足した）。i18n は 75 → 78 |
| 15 | i18n の ja ／ en のキーの数（§6） | ◎ | `setplay.cancel` ・`setplay.canceled` ・`setplay.slowWarning` の 3 キーを両方に足している |
| 16 | 新規依存 ・`docs/design/` ・`followup-backlog.md`（§6・§7） | ◎ | どれも差分に無い。`git diff --stat ede7542` で見て、新規のファイル 5 本に deletions は無い（`E-225`） |
| 17 | progress-log ・設計伝達レポート ・「■ 併せて更新が要るもの」（§7） | ○ | 「■ 併せて更新が要るもの」は §11 にある。progress-log の索引行と設計伝達レポートはまだ無く、`check-progress-log-index.sh` は `m47-03` 欠落の違反 1 件で赤である。ただし製造 CLI の手順では Phase D（レビュー取り込みの後）で行うものなので、今の時点の欠落は指摘しない。取り込み後に必ず回すこと |

## 設計準拠性以外の指摘事項

- **import 順（`AGENTS.md` §4）**: 新規の `web/src/features/setplay/hooks/useSetplaySuggestions.test.tsx:1-3` は `@tanstack/react-query` → `@testing-library/react` → `react` の順で import しており、React が先頭に来ていない。そのため `bash scripts/check-import-order.sh` が HEAD で EXIT=1 になる（現在 99 ファイル ／ ベースライン 98 ファイル、「ベースラインから 1 ファイル増えた」）→ 高-2。
- **エラーの wrap ・`context.Context` ・godoc ・定数化**: 規約どおりである。サービスが返す取り消しの誤りは、すべて `fmt.Errorf("…: %w", …)` で包んだうえで `errors.Is` が成り立つ。499 は `model.StatusClientClosedRequest`、1024 は `cancelCheckInterval`、80 は `SETPLAY_SLOW_KA_THRESHOLD` として定数化されている。
- **テストの差し替え口**: `runEngine` ・`maxChainLen` ・`maxChainUnits` はパッケージ変数で、テストが書き換える。パッケージ内に `t.Parallel` は無いので、今は競合しない（`go test -race` は緑）。
- **セキュリティ**: 新しい入力面は無い。499 の応答本文は空である。
- **ブラウザストレージ ・列挙の同期**: `check-browser-storage-keys.sh` と `check-enum-sync.sh` はどちらも EXIT=0 だった（レビュアーが回した）。
- **レビュアーが回したもの**: `make test-go` は EXIT=0 で FAIL 0。`go test -race` を `internal/service/setplay` ・`internal/api/setplay` ・`internal/api/middleware` にかけてすべて ok。`pnpm exec vitest run src/features/setplay` は EXIT=0 で 6 files ／ 107 tests。`check-artifact-integrity.sh` は EXIT=0。E2E は回していない。

## 推奨修正（優先度別）

- 高（M47完了前に修正必須）:
  - **高-1 `maxChainLen` のコメントが失効している**（`internal/service/setplay/service.go:634-635`）。コメントは「本値は病的入力に対する後段防御であり、実データでは予算側の枝刈りが先に効く」のままである。しかし本サブで `maxChainLen` は打ち切りの条件になり（同 `:636`・報告 §3.2「出る」）、実データで到達しうる。根拠は次のとおり。budgetCap は KA+2 で、chain_cancel_total は 9〜15F である。KA 100 前後で長さ 9 以上の連鎖が予算に収まる。グループの員が 2 行のキャラでは、長さ 8 まで伸ばしても単位は 2^1〜2^7 の和 ≒ 254 個で、`maxChainUnits` の 2000 に届かない。そのため、個数の上限より先に長さの上限に当たる。レビュアーが seed（マイグレ 000004）の chain_cancel_total を使って近似で数えた（単発のゲートと単独入力不可の員の扱いを省いたので推測の水準である）。KA 80 ではこの条件のキャラは 0 だが、KA 100 では luke ・e_honda ・ed ・elena の 4、KA 120〜150 では marisa を加えた 5 キャラが、`maxChainUnits` に達さずに `maxChainLen` だけに到達した。本サブは同じ型の失効コメント（`engineSafetyCap` と `maxChainUnits` の「実データでは発火しない」）を直したと報告しており（§2.1）、`maxChainLen` だけが旧い前提のまま残っている。後任がこのコメントを読むと「`maxChainLen` による打ち切りは実データでは出ない」と受け取る。直し方：実データで到達する範囲を実測して書き直す。実測しないなら「KA ≦ 60 では到達しない」と範囲を限った書き方にする。あわせて、報告 §8 の「設計書で失効する記述」に `maxChainLen` を足すかどうかも見ること。
  - **高-2 `check-import-order.sh` が HEAD で赤なのに、完了報告は「EXIT=0 違反なし」と書いている**。赤の原因は `web/src/features/setplay/hooks/useSetplaySuggestions.test.tsx:1-3` で、`react` がサードパーティの後ろにある。報告の該当箇所は `docs/progress/M47-03-completion-report.md` §10.2 の `bash scripts/check-import-order.sh  # EXIT=0 違反なし` である。レビュアーが HEAD（`d72adef`）で回すと EXIT=1 になり、「現在 99 ファイル ／ ベースライン 98 ファイル」「NG ベースラインから 1 ファイル増えた」と出た。`--list` で見ると増えたのは上のファイルである。報告の EXIT=0 は、このファイルを足す前に回した値と推測する。これは規約違反であると同時に、報告の中の緑が HEAD と食い違っている状態である（`E-125` の型）。直し方：`import React from "react";` を先頭に移す。そのうえで段 (ii) の常設の検査を HEAD で回し直し、§10.2 ／ §10.3 の値を差し替える。
- 中（M48着手と並行可）:
  - なし。
- 低（将来対応）:
  - **低-1 ソートと、最後に 1 段先を見るループが取り消しを見ない**。該当は `service.go:412` の `rank(proposals, …)`、`service.go:480` の `rankFillerOnly`、`service.go:785-791` のループである。ソートの対象は「当てる技の数 × 最大 6000」件になりうる。取り消しがソートの途中で届くと、ソートが終わるまで止まらない（その後は `FindDuplicateInCombo(ctx)` が取り消しを返して 499 になるので、記録と結果は正しい）。報告 §4 の計測はエンジンの区間で切っているため、この区間の遅れは計っていない。推測：数十〜百数十 ms の規模で、B-3 の 4.2 秒の問題とは桁が違う。今は直さなくてよいが、§3.1 の表に「ソートは止めない（上限つき）」と 1 行書いておくと、経路の全数表が閉じる。
  - **低-2 `cancel.go:9` の参照先がぼんやりしている**。「実測は完了報告 §計測」と書いているが、そういう名前の節は無い（実際は §4 ・§4.1）。`docs/progress/M47-03-completion-report.md §4` のように、パスと節番号で指すこと。
  - **低-3（質問）警告を 3 モードとも出すことは Plan の承認に含まれているか**。`SetplaySuggestionSection.tsx:208` は、モードに関係なく KA ≧ 80 で警告を出す。E2E も filler で出ることを主張している。しかし報告 §4 の実測では、filler は KA 150 でも 52 ms で終わる。§1 に引用された §9.4-2 の選択は置き方と語だけで、モードには触れていない。指示書 §4.2 は「KA が 80 以上なら」としか書いておらず、準拠はしている。ただし「時間がかかることがあります」が filler では実態と合わない。ユーザー体験に関わるので、開発者の確認事項として設計伝達レポートに載せることを勧める（指示書 §4.2 ／ 報告 §2.2 に対し、実装は 3 モード共通。意図を確認したい）。
  - **低-4 新しい describe の入れ子**。`SetplaySuggestionSection.test.tsx` の「中断（M47-03・A2）」と「押す前の警告（M47-03・A3）」は、既存の `describe("採用時の「確認できた条件」(M19-03)")` の閉じ括弧を動かし、その内側に入れてある（diff の `-});`）。テストの名前が無関係な親の下に並ぶ。トップレベルの describe に出すこと。
  - **低-5 `null` との大小比較に頼っている**。`SetplaySuggestionSection.tsx:208` の `knockdownAdvantage >= SETPLAY_SLOW_KA_THRESHOLD` は、`number | null` を比べている。`null >= 80` が false になるので動作は正しい。ただし意図が読みにくい（既存の `:366` と同じ書き方ではある）。`hasKnockdown && knockdownAdvantage >= …` のように書くと明示的になる。

## 良かった点

- 破壊確認 2 で、テストが緑のままだった（テストの穴）ことを隠さず、原因（後段の確認が取り消しを拾ってしまう）を分析している。そのうえで、配線を直接確かめる `TestService_AllPathsPassRequestCtxToEngine` を足し、再度赤を確かめた。破壊確認を「形式」でなく「テストの穴を探す道具」として使えている。
- `countdownCtx` で ctx の確認回数を数え、T/2 回目で取り消す手法がよい。「途中で止まる」ことと「観測した後に確認が続かない」ことの両方を、時間に頼らず確定的に確かめられる。
- 499 の判定に、要求自身の ctx が取り消されていることを要求した。内部の `context.Canceled` を利用者の取り消しと取り違えない配慮で、テストでも固定されている。
- 結果が変わらないことを、テスト用の小さな入力だけでなく、実 seed の 372 件で新旧を突き合わせて確かめた。打ち切りの印が 20/31 キャラで変わったことを B-2 の値と照合している点もよい。
- `Suggest` のシグネチャを変えずに `SuggestContext` を足したので、既存テストへの波及を最小にできた。`buildFillerUnits` のシグネチャ変更で直した箇所の数を、Plan の見積もり（2）と実数（6）で並べて書いている。
- `MaxFillers` を打ち切りに含めるかを開発者に問い、「決めると何が起きるか」を説明してから選んでもらった経緯を記録している。

## 制約事項

- 本レビューはコード上で判定できる範囲だけを対象にした。実際の動作確認・パフォーマンス・実機テストは別途行う必要がある。
- E2E（`make e2e`）はレビュアーは回していない。レビュー前の値（431 passed）は依頼文によるもので、完了報告にはまだ貼られていない（§10.3 はプレースホルダ）。
- 高-1 の実データでの到達の数え方は、レビュアーの近似計算である（単発のゲート ・単独入力不可の員の扱いを省いた）。正確な値は実装での実測が要る。
- 低-1 のソート区間の所要時間は推測であり、計測していない。
- progress-log の索引行 ・設計伝達レポート ・完了報告の §9 ／ §10.3 ／ §11〜§13 は、手順上レビュー後に行うものなので評価していない。取り込み後、`check-progress-log-index.sh` と `check-md-emphasis.sh` を完了報告に対してもう一度回すこと。

## 取り込み結果（自動トリアージ）

製造担当（implement_plan_full Phase C）が 2026-09-27 に記入。取り込みのコミットは `371c2fa`。「高」の不採用は 0 件。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | 採用 | `maxChainLen` のコメントを実測に基づいて書き直した。レビュアーの近似ではなく、実 seed（31 キャラ）で `buildFillerUnits` を上限ごとに分けて回し、実測した：KA ≦ 80 は 0 キャラ ／ KA 100 は 28 キャラ（うち `maxChainUnits` に達さず長さだけに達するのが 5＝dhalsim ・luke ・e_honda ・ed ・elena）／ KA 120 以上は 31 キャラ（長さだけは KA 120 で 3 ・KA 150 で 1）。完了報告 §3.2 と §8（設計書で失効する記述）にも反映した |
| 高-2 | 採用 | `useSetplaySuggestions.test.tsx` の import 順を直した（React を先頭へ）。`check-import-order.sh` は HEAD で EXIT=0（違反なし）。★報告の「EXIT=0」が偽の緑だった原因：同検査は `git ls-files` の対象だけを見る（`scripts/check-import-order.sh:174`）。回した時点では新しいテストファイルが未追跡だったため、見えていなかった。完了報告 §10.2 を訂正し、この原因を書いた |
| 低-1 | 採用（記述のみ） | コードは変えない。ソート（`rank` ／ `rankFillerOnly`）と、最後に 1 段先を見るループは上限つきで短い。途中で届いた取り消しも後段の `FindDuplicateInCombo(ctx)` が拾って 499 になる。完了報告 §3.1 の表に「取り消しを見ない区間」として 1 行足した |
| 低-2 | 採用 | `cancel.go` の参照を `docs/progress/M47-03-completion-report.md §4` へ直した |
| 低-3 | 不採用（質問への回答） | 3 モード共通は Plan で開発者が承認している。§9.4-2 の問いの文面そのものが「KA 80 以上のときの警告の語と置き方はどれにしますか？（押せなくはしません。3 モード共通です）」であり、開発者はこれに対して選んだ。ただし filler は KA 150 でも 52 ms で終わる（完了報告 §4）という事実は、設計伝達レポート §4 に確認の候補として載せる |
| 低-4 | 採用 | M47-03 の 2 つの describe を、M19-03 の describe の外（新しいトップレベルの describe「SetplaySuggestionSection の中断と警告(M47-03)」）へ出した。既存行の削除は 0 行になった（`git diff ede7542 -- …test.tsx` の `-` 行 0） |
| 低-5 | 採用 | `knockdownAdvantage != null && knockdownAdvantage >= SETPLAY_SLOW_KA_THRESHOLD` にした |

再レビューの往復：0 回（初回のみ。「高」は 2 件とも採用で、未解消として停止する項目は無い）。
