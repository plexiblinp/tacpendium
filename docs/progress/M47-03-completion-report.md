# M47-03 完了報告：セットプレイ自動提案の計算の中断と警告

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M47-03-suggestion-cancel-and-warning.md` v1.0.0 |
| CHANGE | `CHANGE-253`（設計書本体は編集していない。as-built は §8） |
| 着手基点 | `ede7542`（`origin/main`。M47-04 のマージ後を fast-forward で取り込んだ。取り込みは開発者の指示「マージしました。取得できますか？」による） |
| ブランチ | `claude/jolly-turing-v0qq1r` |
| スキーマ・マイグレ | 変更なし（消費 0 本） |
| 作業日 | 2026-09-27 |

---

## 1. Plan の承認（指示書 §9.4・§7.1-1）

Plan は開発者の承認を得た（2026-09-27。Plan Mode の承認）。§9.4 の 2 点と、Plan の途中で開発者に問うた 1 点の回答は次のとおり（回答の逐語）。

| # | 問い | 開発者の選択 |
|---|---|---|
| §9.4-1 | 中断の置き方と、止めたときの画面の状態 | 「計算中表示の横に中断・空にする」＝「提案を計算中... [中断]」。押したら結果欄を空にし「中断しました。条件を変えるか、もう一度「提案を出す」を押してください」 |
| §9.4-2 | 警告の語・置き方 | 「ボタンの下に 1 行・中断も伝える」＝「提案を出す」の直下に「有利フレームが大きいため、計算に時間がかかることがあります。計算中は「中断」で止められます」 |
| §4.3 の追加 | 合成の繋ぎ単位 2000 のほかに表示に出ない上限 2 つ（`MaxFillers`＝8・`maxChainLen`＝8）の扱い | 「maxChainLen だけ含める」。`MaxFillers` は提案の形の定義として含めない（理由は §3.2） |

> 開発者は §4.3 の追加の問いに一度「判断のために質問です。これを決めると何が起きますか？」と返した。各選択で表示がどう変わるか（`MaxFillers` を近似で含めると KA が大きいとほぼ毎回表示が出て、条件を絞っても消えない等）を説明したうえで、改めて選んでもらった。
>
> ★訂正：そのときの説明で `maxChainLen` について「推測ですが、実データの連鎖はせいぜい 3〜4 段なので、実際にはまず表示されません」と書いた。**この推測は外れていた。** レビュー（高-1）を受けて実 seed で実測したところ、KA 80 以下では到達しないが、KA 100 以上では到達する（§3.2）。`maxChainLen` による表示は、そこで初めて出る分（`maxChainUnits` には達さず長さだけに達する）でも KA 100 で 5 キャラ ・KA 120 で 3 ・KA 150 で 1 だった。判定は正確であり、誤表示ではない。選んだ理由（正確 ・安価 ・誤表示なし）は成り立つが、「まず表示されない」は事実ではなかった。

---

## 2. 変えたもの（as-built）

### 2.1 Go（計算の中断・打ち切り・記録）

| ファイル | 変更 |
|---|---|
| `internal/service/setplay/cancel.go`（新規） | 取り消しを見る部品 `cancelProbe`。`tick()` は `cancelCheckInterval`（1024）回に 1 回だけ `ctx.Err()` を見る。`check()` は間隔に関係なく今すぐ見る。一度観測したら `err` に保持し、以後は常に true |
| `internal/service/setplay/setplay.go` | `SuggestContext(ctx, …)` を追加（`Suggest` は `context.Background()` で呼ぶ包み。シグネチャ不変）。反復深化の各回で `check()`、`searchDepth` の候補ループの内側で `tick()`。取り消されたら `nil, ctx.Err()` を返す |
| `internal/service/setplay/service.go` | `buildFillerUnits` に probe を渡し、内側のループで `tick()`。戻り値に「上限に達したか」を足した（`maxChainUnits` 到達 ／ `maxChainLen` まで伸ばした後に 1 段先の単位が置ける）。`maxChainLen` を `const` から `var` へ（テストで下げるため）。エンジンの入口を `runEngine`（= `SuggestContext`）にまとめ、meaty・gap・filler の 3 経路が要求の ctx を渡す。当てる技のループの先頭・提案の組み立て・ランキングの前で取り消しを見る。`truncated` に繋ぎの単位の構築の上限を OR する。失効していたコメント（「実データでは発火しない」＝`engineSafetyCap`・`maxChainUnits`・`SuggestResult.Truncated` の godoc）を実測に合わせて直した |
| `internal/api/setplay/handler.go` | `errors.Is(err, context.Canceled)` かつ要求自身の ctx が取り消されているときは、ERROR を出さずに 499 を返す。それ以外は今のまま 500 ＋ ERROR |
| `internal/api/setplay/dto.go` | `truncated` のコメントに 3 つの上限を明記 |
| `internal/model/api_error.go` | `StatusClientClosedRequest = 499` |
| `internal/api/middleware/logger.go` | 水準の決め方を `accessLogLevel` へ切り出し、499 を INFO にした（5xx＝ERROR・4xx＝WARN は不変） |

### 2.2 画面（`web/src/features/setplay/**`）

| ファイル | 変更 |
|---|---|
| `api/setplayApi.ts` | `getSuggestions(comboId, params, signal?)`。`fetchJSON(url, { signal })` |
| `hooks/useSetplaySuggestions.ts` | `queryFn: ({ signal }) => …` で signal を通信へ渡す。`cancelSetplaySuggestions(queryClient, comboId, applied)` を追加（`cancelQueries`。キーは `queryKeys` ファクトリ） |
| `components/SetplaySuggestionSection.tsx` | 計算中の行（`setplay-loading`）の横に「中断」（`setplay-cancel`）。押すと取り消し → `applied`・`appliedSafeJump` を null にし「中断しました」（`setplay-canceled`）。3 つの入口（提案を出す・安全飛び・さらに表示）の先頭で「中断しました」を下ろす。KA が `SETPLAY_SLOW_KA_THRESHOLD` 以上なら「提案を出す」の直下に警告（`setplay-slow-warning`）。押せなくはしない。3 モード共通 |
| `types.ts` | `SETPLAY_SLOW_KA_THRESHOLD = 80`（画面だけの閾値。バックエンドの列挙値ではない） |
| `locales/ja.json` ・`en.json` | `setplay.cancel` ・`setplay.canceled` ・`setplay.slowWarning`（`setplay.loading` の直後。§3.4） |

### 2.3 変えていないもの

- 上限の値（`engineSafetyCap` 6000 ・`maxChainUnits` 2000 ・`maxChainLen` 8 ・`MaxFillers` 8 ・`defaultLimit` 200 ・`maxLimit` 3000）
- 提案の結果（行・順・件数。§5）
- 時間の上限は設けていない（§1.3）
- `docs/design/` ・`docs/handover/followup-backlog.md` ・`docs-map.md` ・スキーマ ・マイグレ ・seed ・`web/package.json`

---

## 3. §3.3 の実査の結果（§7.1-4）

### 3.1 §3.3-1 計算の経路の全数

入口は `SuggestForCombo`（`internal/service/setplay/service.go`）の 1 つ。安全飛び（M47-04・A5）は画面が `mode=filler&remain=V` で同じ API を呼ぶだけで、サーバに別の経路は無い（`grep -rn "safeJump\|safe_jump" internal --include=*.go` はコメントとマイグレのテストだけ）。

| # | 経路 | 重い繰り返し | 取り消しを見る所（as-built） |
|---|---|---|---|
| 共通の前段 | `buildFillerUnits`（連鎖の幅優先。`for length` → `frontier` → `conts` の三重） | 最内の `conts` のループ | 最内のループで `probe.tick()` |
| P1 meaty | 当てる技のループ → `runEngine`（`SuggestContext`）→ `searchDepth` の再帰 → `buildProposal` → `rank` | `searchDepth` の候補ループ | 当てる技 1 つごとに `probe.check()` ／ エンジンの反復深化の各回で `check()` ・再帰の候補ループで `tick()` ／ 提案の組み立てで `tick()` ／ ランキングの前に `check()` |
| P2 gap | P1 と同じ関数（受理帯だけが違う＝`gapBand`） | 同上 | 同上 |
| P3 filler（M47-04 の繋ぎだけ・安全飛び） | `suggestFillerOnly` → `runEngine` 1 回 → `buildFillerOnlyProposal` → `rankFillerOnly` | `searchDepth` の候補ループ | エンジンは P1 と同じ ／ 提案の組み立てで `tick()` ／ ランキングの前に `check()` |
| 後段（共通） | `FindDuplicateInCombo(ctx)`（返す分だけ） | DB 照会 | 今までどおり DB が ctx を見る |
| 取り消しを見ない区間（レビュー 低-1） | ソート `rank` ／ `rankFillerOnly`、`buildFillerUnits` の最後で 1 段先を見るループ | 上限つき（ソートの件数は当てる技の数 × 最大 6000、1 段先は frontier × 員） | 見ない。途中で届いた取り消しは、直後のランキング前の `check()` ／ 後段の `FindDuplicateInCombo(ctx)` が拾って 499 になる。推測：この区間の遅れは数十〜百数十 ms で、計測していない |

共通部品とテストの足場（playbook §4.39）:
- `Suggest` のシグネチャは変えていない。`setplay_test.go` の呼び出しはそのまま。
- `buildFillerUnits` のシグネチャを変えた。テストの呼び出しは `cost_test.go` の **6 か所**（Plan では 2 か所と見積もっていた。実数は `grep -n "buildFillerUnits(" internal/service/setplay/cost_test.go` で 6 行）。機械的に `newCancelProbe(nil)` を足した。
- `Service` インタフェースは不変（`handler_test.go` の `fakeService` と perf カナリアは影響なし）。

### 3.2 §3.3-2 打ち切り（`truncated`）を決める上限の全数

| 上限 | 値 | 何を数えるか | 着手前の表示 | as-built の表示 |
|---|---|---|---|---|
| `engineSafetyCap` | 6000 | 当てる技 1 つあたりの受理した解の数 | 出る | 出る（不変） |
| `maxChainUnits` | 2000 | 1 要求あたりの繋ぎの単位（単発＋合成）の数 | 出ない | 出る（`D-1003`） |
| `maxChainLen` | 8 | 合成単位の連鎖の長さ | 出ない | 出る（1 段先に置ける単位が残っていたときだけ。1 段分を見るだけで判定は正確）。実測（レビュー 高-1 の後）は下の表 |
| `MaxFillers` | 8 | 1 提案あたりの繋ぎの数（探索の深さ） | 出ない | 出ない（開発者の選択。提案の形の定義であり、条件を絞っても変わらない。正確に判定するには深さ 9 の探索がもう 1 回要り、近似では 9 手の解が無いのに打ち切りと出る） |
| `defaultLimit` ／ `maxLimit` | 200 ／ 3000 | 返す件数 | 出ない（仕様。`totalFound` ＋「さらに表示」） | 出ない（不変） |
| `gapGMinFloor` ／ `gapGMaxDefault` | 1 ／ 13 | G の範囲の丸め | 出ない（丸めであって打ち切りではない） | 出ない（不変） |

探した語: `grep -rnE "MaxResults|max[A-Z][A-Za-z]*|Cap\b|Limit|capped|truncated" internal/service/setplay/*.go`（テストを除く）。上の 6 行以外に件数・長さで探索を止める所は無かった。

繋ぎの単位の構築の 2 つの上限に、実データで届く範囲（実 seed ・31 キャラ）。scratchpad の複製に使い捨てのテストを置き（コミットしていない）、上限を片方ずつ外して `buildFillerUnits` を回した:

```text
KA40: maxChainLen到達 0 / maxChainUnits到達 0 / 長さだけ到達(個数は未到達) 0
KA60: maxChainLen到達 0 / maxChainUnits到達 0 / 長さだけ到達(個数は未到達) 0
KA80: maxChainLen到達 0 / maxChainUnits到達 20 / 長さだけ到達(個数は未到達) 0
KA100: maxChainLen到達 28 / maxChainUnits到達 25 / 長さだけ到達(個数は未到達) 5 [dhalsim luke e_honda ed elena]
KA120: maxChainLen到達 31 / maxChainUnits到達 28 / 長さだけ到達(個数は未到達) 3 [dhalsim luke marisa]
KA150: maxChainLen到達 31 / maxChainUnits到達 30 / 長さだけ到達(個数は未到達) 1 [dhalsim]
```

本番は 2 つの上限が同時に効く。個数の上限で止まったときは長さを見ない。そのため `maxChainLen` が新しく表示を出すのは「長さだけ到達」の列のキャラである。

### 3.3 §3.3-3〜6

| # | 事実 |
|---|---|
| 3 | 取得は `useQuery`（`enabled` ＋ `applied`）。`queryFn` は signal を受け取っていなかった。`fetchJSON` は `init` を `fetch` へ展開するため、`{ signal }` を渡すだけで足りた。計算中の表示は `setplay.loading` の 1 行だけで、取り消しのボタンは無かった |
| 4 | 取り消しで 500 になる所＝ハンドラの `default` 分岐。着手前はサービスが計算中に ctx を見ず、計算の後の `FindDuplicateInCombo` が `context canceled` を返し、`slog.ErrorContext` ＋ 500 → アクセスログも ERROR（2 行。`M47-RESEARCH-01` B-3 の実測と同じ形） |
| 5 | KA は props の `knockdownAdvantage: number \| null`（`ComboDetailPage` が `comboQuery.data.knockdownAdvantage` を渡す） |
| 6 | 止めたときの状態の候補＝前の結果を残す（`placeholderData` が要り、計算中に古い行が見えたままになる）／ 空にする（今も計算を始めた時点で前の行は消えている）。開発者は「空にする」を選んだ |

### 3.4 i18n のキーの数

`setplay` の小木は ja ・en とも 75 → 78。全体の葉の数は ja 1010 ・en 1010 で、集合も一致（`python3` で両ファイルを平らにして比較）。

---

## 4. 止まるまでの時間の計測（§4.1・§7.1-2）

★追補（§15）：本節の計測は curl で Go を直接叩いた経路である（配布物と同じくプロキシを通らない）。開発サーバ ・E2E のプロキシ経由では、直す前は取り消しがサーバへ届いていなかった（§15 で直した）。

条件は `M47-RESEARCH-01` B-3 と同じ。scratchpad でビルドした本体を、使い捨ての DB とポート 47555 で起動した。リュウ・KA 150 のコンボを `POST /api/combos` で作り、`curl -m <秒>` で切った。値はサーバのアクセスログの `latency_ms` から取った。

| 条件 | 取り消さない所要時間 | 切った時点 | 取り消し後のアクセスログ | 着手前（B-3） |
|---|---|---|---|---|
| meaty ・全 7 種別 | 3846 ms | 0.5 秒 | INFO ・status 499 ・`latency_ms` 501 ／ 500 ／ 501（3 回） | ERROR ・500 ・4203 ms |
| gap ・全 7 種別 | 2988 ms | 0.5 秒 | INFO ・499 ・502 | （計測なし） |
| filler（M47-04）・remain 4 | 52 ms | 0.02 秒 | INFO ・499 ・19 ／ 19（2 回） | （計測なし） |

- 取り消してから計算が止まるまでは 0〜2 ms（切った時点 500 ms に対して 500〜502 ms）。着手前は 4203 ms 計算を続けていた。
- 同じ走行のログ全体で `"level":"ERROR"` は 0 件（`grep -c '"level":"ERROR"' log.txt` → 0）。
- filler は KA 150 でも 52 ms で終わる（当てる技が 1 つだけで、`engineSafetyCap` に早く届くため）。そのため 0.02 秒で切った。

### 4.1 取り消さない要求の所要時間（確認の間隔 1024 の負荷）

着手基点 `ede7542` の本体（旧）と本サブの本体（新）を同じマシンで並べて起動した。同じ条件を交互に 9 回ずつ流した。

| 条件 | 旧 中央値（最小） | 新 中央値（最小） |
|---|---|---|
| meaty ・全 7 種別 | 3213 ms（2938） | 3365 ms（3031） |
| gap ・全 7 種別 | 2985 ms（2835） | 2961 ms（2858） |
| filler ・remain 4 | 51 ms（47） | 55 ms（51） |

差は走行ごとのばらつき（同じ条件で 2938〜5306 ms）の中に収まっている。推測：確認の間隔 1024 は所要時間を目に見えて悪くしていない。

---

## 5. 止めない限り結果が変わらないこと（§7.1-3）

着手基点 `ede7542` の `internal/service/setplay/{service,setplay,cost_test}.go` を `git show` で取り出した複製（旧）と本サブの複製（新）の両方に、同じ使い捨てのテストを置いた（scratchpad のみ。コミットしていない）。実 seed（マイグレ 000001〜000010）で次を JSON に書き出して突き合わせた。

- 範囲：31 キャラ × KA {10, 40, 60, 80} × {meaty 既定種別 ・gap 既定種別 ・filler remain 4}、`limit` 3000。**372 件**
- 突き合わせたもの：`Proposals` の全体（行・順）、`TotalFound`、`Truncated`

```text
cases 372 372 True
proposals_or_totalFound_diffs 0
truncated_false_to_true 26 true_to_false 0
KA10 meaty: truncated old 0/31 new 0/31
KA10 gap: truncated old 0/31 new 0/31
KA10 filler: truncated old 0/31 new 0/31
KA40 meaty: truncated old 0/31 new 0/31
KA40 gap: truncated old 0/31 new 0/31
KA40 filler: truncated old 0/31 new 0/31
KA60 meaty: truncated old 0/31 new 0/31
KA60 gap: truncated old 0/31 new 0/31
KA60 filler: truncated old 0/31 new 0/31
KA80 meaty: truncated old 18/31 new 22/31
KA80 gap: truncated old 19/31 new 21/31
KA80 filler: truncated old 0/31 new 20/31
```

- 行 ・順 ・件数は 372 件すべて一致した。変わったのは打ち切りの印だけで、偽 → 真の 26 件（すべて KA 80）。
- KA 80 の filler で 20/31 キャラが真になった。これは `M47-RESEARCH-01` B-2 の「KA 80 で 31 キャラ中 20 キャラが `maxChainUnits` に到達する」と一致する。

---

## 6. テスト

### 6.1 足したテスト（指示書 §5 の表との対応）

| §5 の行 | テスト | 在る条件 ／ 無い条件 |
|---|---|---|
| 中断（Go） | `cancel_test.go`：`TestSuggestContext_PreCanceled_ReturnsCanceled` ／ `TestSuggestContext_StopsInsideSearchLoop`（取り消さない走行の ctx 確認回数 T を数え、T/2 回目で取り消すとそこで止まる） ／ `TestService_CancelMidway_AllPaths`（meaty ・gap ・filler。同じ手法） ／ `TestService_AllPathsPassRequestCtxToEngine`（3 経路が要求の ctx をエンジンへ渡す。§6.2 で足した） ／ `TestBuildFillerUnits_StopsWhenCanceled` | 取り消す ／ 取り消さない（`TestSuggestContext_NotCanceled_SameAsSuggest` ・`TestService_NotCanceled_SameResult_AllPaths`＝結果が `reflect.DeepEqual` で同じ） |
| 中断（画面） | `SetplaySuggestionSection.test.tsx`「中断（M47-03・A2）」5 件（計算中だけ中断が出る ／ 押すと取り消して空にし「中断しました」 ／ 同じ条件でもう一度押せる ／ 安全飛びから始まった計算も中断できる） ／ `useSetplaySuggestions.test.tsx` 3 件（signal を渡し `cancelSetplaySuggestions` で abort ／ 取り消さなければ abort されない ／ 別の条件は取り消さない） ／ `setplayApi.test.ts` 2 件（signal が init に載る ／ 渡さなければ載らない） ／ E2E `m47-03-…spec.ts` A2（KA 150 ・全種別で押す → 中断 → 「中断しました」→ もう一度押して再び中断） | 計算中 ／ 計算中でない |
| 警告 | 部品テスト「押す前の警告」2 件（KA 79 で出ない ／ KA 80 で出て押せる・3 モード共通） ／ E2E A3（79 ／ 80 ・filler でも出る・押せる） | 境目の両側（79 ／ 80） |
| 合成の上限 | `TestService_ChainUnitCapSetsTruncated`（meaty ・filler で上限を下げると立つ ／ 既定では立たない） ／ `TestBuildFillerUnits_UnitCapTruncated` ／ `TestBuildFillerUnits_ChainLenCapTruncated`（budgetCap 31 なら長さ 3 が置けて立つ ／ 30 なら立たない） | 達する ／ 達しない |
| 記録 | `handler_cancel_test.go`：取り消し → 499 ・ERROR なし ／ 本当の誤り → 500 ・ERROR あり ／ 要求が生きているのに `context.Canceled` → 500 ・ERROR（取り違えない） ／ `middleware_test.go`：499 → INFO ・498 → WARN ・500 → ERROR | 取り消し ／ 本当の誤り |

### 6.2 破壊確認（指示書 §5・playbook §4.32）

型が通る形で壊し、`go test ./internal/service/setplay/ -run 'Cancel|…'` を回した。どの場合もコードは元へ戻した（`git diff` で確認）。

**破壊 1** — `searchDepth` の候補ループから `if probe.tick() { return false }` を外す:

```text
--- FAIL: TestSuggestContext_StopsInsideSearchLoop (0.00s)
    cancel_test.go:81: 再帰の内側で ctx を見ていない(確認 9 回 ≤ 深さの数 9)
FAIL
```

**破壊 2** — M47-04 の filler の経路で `runEngine(ctx, …)`（当時は `SuggestContext(ctx, …)`）を `Suggest(…)` へ戻す:

- **1 回目は緑のままだった（テストの穴）。** filler の経路では、エンジンが最後まで計算しても、後段の提案の組み立てが取り消しを観測する。そのため `context.Canceled` が返り、`TestService_CancelMidway_AllPaths` が通っていた。
- ⇒ エンジンの入口を `runEngine` へまとめ、3 経路が要求の ctx を渡していることを直接確かめる `TestService_AllPathsPassRequestCtxToEngine` を足した（コミット `e127f2d`）。足した後の結果:

```text
--- FAIL: TestService_AllPathsPassRequestCtxToEngine (0.00s)
    --- FAIL: TestService_AllPathsPassRequestCtxToEngine/filler (0.00s)
        cancel_test.go:287: エンジンが runEngine を通して呼ばれていない(取り消しを見ない経路が残る)
FAIL
```

**破壊 3** — meaty ・gap の経路で `runEngine(ctx, …)` を `runEngine(context.Background(), …)` にする:

```text
--- FAIL: TestService_AllPathsPassRequestCtxToEngine (0.00s)
    --- FAIL: TestService_AllPathsPassRequestCtxToEngine/meaty (0.00s)
        cancel_test.go:290: 要求の ctx をエンジンへ渡していない呼び出しがある: 4 / 4
    --- FAIL: TestService_AllPathsPassRequestCtxToEngine/gap (0.00s)
        cancel_test.go:290: 要求の ctx をエンジンへ渡していない呼び出しがある: 4 / 4
FAIL
```

### 6.3 既存のテストを変えたもの

- `cost_test.go`：`buildFillerUnits` のシグネチャ変更に合わせて 6 か所に `newCancelProbe(nil)` を足し、戻り値を `units, _` にした（主張は不変）。
- `middleware_test.go`：`TestLogger_LevelByStatus` の表へ 2 行（499 → INFO ・498 → WARN）を足した。
- `SetplaySuggestionSection.test.tsx`：フックのモックに `cancelSetplaySuggestions` を足した。

---

## 7. 判断したこと（複数案と選定の理由）

| # | 判断 | 検討した案 | 選んだ理由 |
|---|---|---|---|
| 1 | 取り消しの記録 ＝ 499 ＋ アクセスログ INFO 1 行（推測。§9.2 で推測してよいとされた事項） | (a) 何も書かずに返す（Echo の既定で status 200 と記録される） ／ (b) 499 ・アクセスログは 4xx の既定どおり WARN ／ (c) 499 ・INFO | (a) は「成功した」と読み違える。(b) は WARN が誤りのログに見える。§4.4 の「情報の水準で 1 行」に最も近い (c) を選んだ |
| 2 | 499 と判定する条件 ＝ `errors.Is(err, context.Canceled)` かつ要求自身の ctx が取り消されている | `errors.Is` だけ | サーバ内部で生じた `context.Canceled` を利用者の取り消しと取り違えないため（§9.1「本当のサーバの誤りと取り消しの区別」）。テスト `TestHandler_CanceledErrorButRequestAlive_Stays500` で固定した |
| 3 | 確認の間隔 ＝ 1024 回に 1 回 | 毎回 `ctx.Err()` ／ 時間で見る | `ctx.Err()` は mutex を取るため最内で毎回は重い。計測（§4）で、止まるまで 0〜2 ms ・取り消さない要求の所要時間は誤差内だった |
| 4 | `Suggest` を残し `SuggestContext` を足した | `Suggest` に ctx を足す | `setplay_test.go` の多数の呼び出しを変えずに済む。エンジンは標準ライブラリだけに依存する純ロジックで、`context` も標準である |
| 5 | エンジンの入口を `runEngine`（var）にまとめた | テストの仕掛けを置かない | 破壊確認 2 が緑のままだった（§6.2）。後段の確認があるかぎり、「エンジンが ctx を見ているか」は結果の誤りの種類では見分けられない。経路の配線を直接確かめる仕掛けが要った |
| 6 | 取り消しの UI の実装 ＝ `cancelQueries` ＋ `applied` を null | `useMutation` へ置き換える ／ 自前の AbortController | `queryFn` の signal を使うのが既存コードの指す道（`useCheckDuplicate.ts:52-64` のコメント）。signal を使うと、計算中に条件を変えて押し直したときや画面を離れたときも、react-query が前の要求を自動で取り消す（計算が積み重ならない） |
| 7 | 警告の閾値の置き場 ＝ `features/setplay/types.ts` | `web/src/constants/` | バックエンドの列挙値ではない画面だけの閾値。setplay の他の数値定数（`SETPLAY_DEFAULT_LIMIT` 等）と同じ場所に置いた。`check-enum-sync.sh` はベースラインどおり |

---

## 8. `CHANGE-253` §2 と as-built の突き合わせ（§7.4）

根拠の列は、実装・テストを見て書いたものか（実装 ／ テスト ／ 計測）を示す（`rules-verify-and-report` §4.43）。

| # | 反映案（通知書 §2） | as-built | 根拠 |
|---|---|---|---|
| a | `DES-005` 項目 12：計算中に「中断」（置き方と止めたときの状態は Plan で選ぶ） | 計算中の行「提案を計算中...」の横に「中断」。押すとサーバの計算も止まり、結果欄を空にして「中断しました。条件を変えるか、もう一度「提案を出す」を押してください」。3 つの入口（提案を出す ・安全飛び ・さらに表示）のどれから始まった計算も止まる。同じ条件でもう一度押せる | 実装 `SetplaySuggestionSection.tsx` ／ テスト §6.1 ／ E2E |
| b | `DES-005` 項目 12：KA 80 以上で押す前に警告（押せなくはしない） | KA ≥ 80（`SETPLAY_SLOW_KA_THRESHOLD`）のとき「提案を出す」の直下に琥珀色で「有利フレームが大きいため、計算に時間がかかることがあります。計算中は「中断」で止められます」。3 モード共通。押せる | 実装 ／ テスト（79 ／ 80） |
| c | `DES-005` 項目 12 ・`DES-002` §4.2：打ち切りの条件に合成の繋ぎ単位の上限を含める。上限の全数を列挙する | `truncated` を立てる上限は 3 つ＝`engineSafetyCap`（6000）・`maxChainUnits`（2000）・`maxChainLen`（8。1 段先に置ける単位が残るときだけ）。立てない＝`defaultLimit` ／ `maxLimit`（limit 切り）・`MaxFillers`（8。提案の形の定義＝開発者の選択）・G の丸め。値は不変。**通知書の案に無い `maxChainLen` を含めた**（Plan で開発者が選んだ） | 実装 `service.go` ／ テスト ／ §5 の突き合わせ |
| d | `DES-002` §4.2：要求が取り消されたらサーバは計算を途中で止める。取り消しは 500 として記録しない | 取り消しは計算の繰り返しの内側（1024 回に 1 回）で観測し、途中で止まる。応答は 499（利用者には届かない）。アクセスログは INFO 1 行。ハンドラの ERROR は出さない。本当の誤りは 500 ＋ ERROR のまま | 実装 ／ テスト ／ 計測 §4 |

設計書で失効する記述（設計卓の反映のための指摘。設計書は編集していない）:

- `DES-002` §4.2 の「`truncated` は…エンジンの安全上限 `engineSafetyCap`=6000 到達時のみ true」→ 3 つの上限へ。
- 同じ節の「`engineSafetyCap`…後段防御。実データでは非発火」→ KA 80 で発火する（B-1。本サブで同じ趣旨のコードのコメントを直した）。
- 同じ節のエラーの一覧に 499 を足すかは設計卓の判断（利用者には届かず、記録だけの値である）。
- `maxChainLen` を設計書が「実データでは到達しない後段防御」と書いている箇所があれば、それも失効する（KA 100 以上で到達。§3.2。レビュー 高-1 の是正でコードのコメントを直した）。

---

## 9. 変更統計（`E-225`）

最後のソース変更のコミット `371c2fa` までの値（この後のコミットは `docs/` だけ）:

```text
$ git diff --stat ede7542 371c2fa
 docs/progress/M47-03-completion-report.md          | 322 +++++++++++++++++++++
 docs/progress/m47-03-review.md                     |  75 +++++
 internal/api/middleware/logger.go                  |  27 +-
 internal/api/middleware/middleware_test.go         |   5 +
 internal/api/setplay/dto.go                        |   2 +-
 internal/api/setplay/handler.go                    |   9 +
 internal/api/setplay/handler_cancel_test.go        |  89 ++++++
 internal/model/api_error.go                        |   8 +
 internal/service/setplay/cancel.go                 |  55 ++++
 internal/service/setplay/cancel_test.go            | 294 +++++++++++++++++++
 internal/service/setplay/cost_test.go              |  12 +-
 internal/service/setplay/service.go                | 107 +++++--
 internal/service/setplay/setplay.go                |  32 +-
 .../m47-03-suggestion-cancel-and-warning.spec.ts   |  75 +++++
 web/src/features/setplay/api/setplayApi.test.ts    |  16 +
 web/src/features/setplay/api/setplayApi.ts         |   3 +
 .../components/SetplaySuggestionSection.test.tsx   | 117 ++++++++
 .../components/SetplaySuggestionSection.tsx        |  51 +++-
 .../setplay/hooks/useSetplaySuggestions.test.tsx   |  83 ++++++
 .../setplay/hooks/useSetplaySuggestions.ts         |  21 +-
 web/src/features/setplay/types.ts                  |   7 +-
 web/src/locales/en.json                            |   3 +
 web/src/locales/ja.json                            |   3 +
 23 files changed, 1370 insertions(+), 46 deletions(-)
```

- 新規のファイル（`cancel.go` ・`cancel_test.go` ・`handler_cancel_test.go` ・`useSetplaySuggestions.test.tsx` ・`m47-03-…spec.ts` ・完了報告 ・レビュー報告）は `+` だけで、deletions は無い。
- 既存のテストファイルの deletions：`cost_test.go` の 6 行（呼び出しへ引数を足した置き換え）。`SetplaySuggestionSection.test.tsx` と `middleware_test.go` は `+` だけ（`SetplaySuggestionSection.test.tsx` の `-});` はレビュー 低-4 の取り込みで無くなった）。消えたテストは無い。
- この後に足したファイル：設計伝達レポート `docs/handover/design-reports/20260927-m47-03-design-exceptions.md`（新規）・`docs/progress/progress-log.md`（末尾に索引行を追記）。

---

## 10. 作業の種類・触った面・回したテスト（`rules-work-map` §1.1）

触った面：Go のサービス層 ／ API（ハンドラ ・ミドルウェア ・model）／ 画面 ／ E2E spec の追加。4 つとも「E2E 全数＝回す」。

### 10.1 E2E 全数の基準値（指示書 §3.3-7）

着手時（`ede7542` で起動した本体）に `make e2e` を 1 回回した。

```text
make e2e > e2e-baseline.txt 2>&1; echo "EXIT=$?"
EXIT=0
  429 passed (9.8m)
```

### 10.2 段 (i)

```text
make test-go > go-i.txt 2>&1; echo "EXIT=$?"      # Go 側の最初のコミットの前
EXIT=0   /  grep -cE "^--- FAIL|^FAIL" → 0
make test-go > go-i2.txt 2>&1; echo "EXIT=$?"     # e127f2d の前
EXIT=0   /  0
pnpm exec vitest run src/features/setplay          # 画面側
EXIT=0 / Test Files 6 passed (6) / Tests 107 passed (107)
pnpm exec tsc --noEmit -p tsconfig.json            # EXIT=0（src/ の型検査。e2e/ は対象外＝web/CLAUDE.md §3）
bash scripts/check-import-order.sh                 # 当時 EXIT=0 違反なし ← ★偽の緑だった（下の注）
bash scripts/check-enum-sync.sh                    # EXIT=0 ベースラインどおり(増加なし)
bash scripts/check-browser-storage-keys.sh         # EXIT=0 違反なし
make e2e-only P=m47-03                             # EXIT=0 / 2 passed (30.8s)
bash scripts/e2e-specs-for-route.sh /combos/:id → make e2e-only P="…32 spec…"
EXIT=0 / 163 passed (3.7m)
```

★訂正（レビュー 高-2）：上の `check-import-order.sh` の EXIT=0 は偽の緑だった。同検査は `git ls-files` の対象だけを見る（`scripts/check-import-order.sh:174`）。回した時点では新しいテストファイル `useSetplaySuggestions.test.tsx` がまだ未追跡で、検査から見えていなかった。そのファイルは React を先頭に置いておらず、コミット後の HEAD（`d72adef`）では EXIT=1（ベースライン 98 → 99 ファイル）だった。`371c2fa` で直し、HEAD で EXIT=0 を確かめた（§10.3）。**⇒ 追跡対象を見る検査は、新しいファイルを `git add` してから回す。**

### 10.3 段 (ii)（最後のソース変更のコミット `371c2fa` の後に回した）

```text
make test-go-debug > go-final.txt 2>&1; echo "EXIT=$?"
EXIT=0
grep -cE "^--- FAIL" go-final.txt   → 0
grep -cE "^ok" go-final.txt         → 64

make test-web > web-final.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  248 passed (248)
      Tests  3267 passed (3267)

make e2e > e2e-final.txt 2>&1; echo "EXIT=$?"
EXIT=0
  431 passed (8.8m)
```

- E2E は全数緑で 431 件。基準値の 429 件（§10.1）に、本サブの spec 2 件を足した数である。
- 常設の検査は §10.4。

---

### 10.4 常設の検査

（検査の結果は下の「## 14. 常設の検査」に貼る。本報告と索引行を書き終えた後に回したものである）

## 11. ■ 併せて更新が要るもの

- **操作説明書** `docs/usermanual/tacpendium-readme.html`：436 行目「セットプレイを自動で提案させる」と 452 行目の注記に、中断（計算中の表示の横）と、有利フレームが 80 以上のときの警告の記述が無い。追随が要る（本サブでは編集しない。§7.4 の指定は「節を置く」まで）。
- **設計書**：`CHANGE-253` の反映（設計卓）。§8 の失効記述を含む。
- **CHANGE 番号・マイグレ連番**：消費なし（registry ・ボードの写し先の更新は不要）。
- **版を上げた文書**：なし。
- **`progress-log.md` の索引行**：追記済み（Phase D）。
- **`docs-map.md`**：再生成していない（指示書 §7.4 ＝設計卓が行う）。

---

## 12. レビューの取り込み

- レビュー報告：`docs/progress/m47-03-review.md`（fresh subagent。fork ではない）
- 指摘の件数：高 2 ／ 中 0 ／ 低 5（低-3 は開発者への質問）
- 採否：高 2 件を採用（**「高」の不採用は 0 件**）・低 4 件を採用（低-1 は記述のみ）・低-3 は不採用（3 モード共通は Plan の問いの文面に含まれ、開発者が承認した）。各指摘の採否と理由は、レビュー報告の末尾「取り込み結果（自動トリアージ）」に書いた
- 取り込みのコミット：`371c2fa`
- 再レビューの往復：0 回（初回のみ）。未解消として停止した項目は無い

---

## 13. 設計伝達レポート §4 へ回す原稿

設計伝達レポート `docs/handover/design-reports/20260927-m47-03-design-exceptions.md` §4 に置いた（新規登録の候補 2 件＝`setplay-slow-warning-filler-mode` ・`usermanual-setplay-cancel-and-warning`）。停止規律の §J 行の原稿は無い（未解消のまま停止した項目は無い）。

## 14. 常設の検査（本報告 ・索引行 ・設計伝達レポートを書き終えた後に回した）

リリース系の 4 本（`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme`）は `rules-work-map` §2 の段 (ii) の指定どおり除いた。1 本目は `check-artifact-integrity.sh`。各行は「検査 EXIT= | 出力の最終行」。

```text
check-artifact-integrity EXIT=0 | 結果: 違反なし
check-browser-storage-keys EXIT=0 | 結果: 違反なし
check-completion-report-md-emphasis EXIT=0 | 結果: 違反なし
check-derived-docs EXIT=0 | *以上。本レポートは stdout 出力のみで、リポジトリ内のファイルは変更していない。*
check-doc-inventory EXIT=0 | 結果: 型に無いファイルなし
check-doc-refs EXIT=0 | 結果: dead reference なし(例示 8 件は ALLOW 表で除外。--list-allow で一覧)
check-enum-sync EXIT=0 | 結果: ベースラインどおり(増加なし)
check-followup-backlog EXIT=0 | 情報提供型: 未解決件数や判定不能件数では失敗させません。
check-import-order EXIT=0 | 結果: 違反なし
check-instruction-format EXIT=0 | 結果: 違反なし
check-md-emphasis EXIT=0 | 結果: 違反なし
check-migration-license EXIT=0 | 結果: 違反なし
check-progress-log-index EXIT=0 | 結果: 違反なし
check-public-snapshot EXIT=0 | 結果: 違反なし
check-stop-discipline EXIT=0 | 結果: 違反なし
check-third-party-attribution EXIT=0 | 結果: 違反なし
```

新規に書いた報告のファイル引数モード:

```text
bash scripts/check-md-emphasis.sh docs/progress/M47-03-completion-report.md docs/progress/m47-03-review.md docs/handover/design-reports/20260927-m47-03-design-exceptions.md
検出: 0 行 / EXIT=0
```

本節を書き足した後に、完了報告を入力に取る検査（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory` ・`check-md-emphasis` のファイル引数モード）をもう一度回した。結果はコミット前のチャットの報告に書く（本節へ書き足すと再び入力が変わるため）。

---

## 15. 追補：開発者の手動確認（2026-09-27）

### 15.1 確認の結果

開発者の手動確認（手順 A-1〜A-4）の結果：

| 手順 | 結果 |
|---|---|
| A-1 警告（79 で出ない ・80 で出る ・押せる ・3 モード） | 問題なし |
| A-2 中断（ボタン ・空にする ・もう一度押せる） | 問題なし |
| A-3 ログ | **status 499 が出ない**（開発者の逐語「ログを確認したが、status 499が出ている様子がない。フレームを200に増やして最速で中断を押したがでない。」） |
| A-4 打ち切りの表示 | 問題なし |

B の 2 点の回答（逐語）：「1.このままにする」（有利調整でも警告を出す）／「2.設計卓へ連絡」（操作説明書の追随）。

### 15.2 原因

- 開発者は開発サーバ（`pnpm run dev`）経由で確認していた。ブラウザの API 要求は Vite のプロキシ（`web/vite.config.ts` の `server.proxy["/api"]`）を通る。
- Vite 6.4.3 に同梱されたプロキシは、上流への要求を `req.on('aborted', () => proxyReq.abort())` でしか切らない（`web/node_modules/.pnpm/vite@6.4.3…/dist/node/chunks/dep-Dm0c1Wj2.js:34309`）。Node v22 では、本文を受け取り終えた GET に `'aborted'` は発火しない。**⇒ ブラウザが通信を切っても Vite → Go の要求は切れず、Go は最後まで計算して 200 で記録していた。**
- **§4 の計測は curl で Go を直接叩いていた。そのためプロキシを通らず、この差が見えなかった。** E2E もプロキシ（`vite preview` の `preview.proxy`）経由だったが、初版の spec は画面の振る舞いしか見ていなかった。
- 配布物（単体バイナリ）は Go が画面も配るためプロキシが無い。取り消しはサーバへ届く（§4 の計測の経路と同じ）。

再現（使い捨ての DB ・ポート 47557 の Go ＋ ポート 5199 の Vite 開発サーバ。リュウ KA 150 ・全 7 種別。`curl -m 0.5`）。直す前：

| 経路 | Go のアクセスログ |
|---|---|
| Vite 開発サーバ経由 | INFO ・**status 200** ・`latency_ms` 6126（最後まで計算した） |
| Go を直接 | INFO ・status 499 ・`latency_ms` 501 |

### 15.3 直したこと（開発者の選択「直す」）

- `web/vite.config.ts` に `abortUpstreamOnClientClose` を足した。利用者側の応答の接続が、応答を返し終える前（`res.writableFinished` が false）に閉じたら、上流への要求を `destroy()` する。dev（`server.proxy`）と preview（`preview.proxy`）の両方で、同じ関数を `configure` に渡す（第 2 の実装を書き起こさない＝`resolveApiTarget` と同じ方針）。
- 新規依存なし（型は Vite が再輸出する `HttpProxy`）。本番のコード（Go ・画面）は変えていない。
- `web/e2e/m47-03-suggestion-cancel-and-warning.spec.ts` の A2 に、サーバ側の確認を足した。中断した要求が、バックエンドのアクセスログ（`GET /api/config` の `logging.resolvedFile`）に **499 ・`latency_ms` < 2000 で残り、200 の行が無いこと**を確かめる。
- ★足した確認の 1 回目は、修正を外しても緑だった。ログは実行をまたいで残るのに、使い捨て DB の `comboId` は毎回同じ値から振り直されるため、前回の実行の 499 の行を拾っていた。テストの開始時点のログの大きさを覚え、それより後ろに書かれた行だけを見る形に直した。

直した後（同じ再現の手順）：

| 経路 | Go のアクセスログ |
|---|---|
| Vite 開発サーバ経由・取り消し 8 回 | INFO ・499 ・`latency_ms` 1295 ／ 177 ／ 507 ／ 502 ／ 504 ／ 501 ／ 500 ／ 507（最初の 2 回は開発サーバの立ち上がり直後で、要求がバックエンドへ届くまでに時間がかかった） |
| Vite 開発サーバ経由・取り消さない | INFO ・200 ・2850（通常の要求は変わらない） |
| `vite preview` 経由（E2E と同じ）・取り消し 3 回 | INFO ・499 ・501 ／ 506 ／ 502 |
| `vite preview` 経由・取り消さない | INFO ・200 ・2757 |

### 15.4 破壊確認

`vite.config.ts` の `configure: abortUpstreamOnClientClose` を 2 か所とも外して（関数は残す＝型は通る）`make e2e-only P="m47-03 --retries=0"` を回した：

```text
  ✘  2 [chromium] › e2e/m47-03-suggestion-cancel-and-warning.spec.ts:103:3 › M47-03 計算の中断と警告 › A2: …
    Error: expect(received).toContain(expected) // indexOf
    Expected value: 499
    Received array: [200]
    - Timeout 10000ms exceeded while waiting on the predicate
  1 failed
  1 passed (34.7s)
```

戻した後：`make e2e-only P="m47-03 --retries=0"` → EXIT=0 ／ 2 passed（22.7s）。

### 15.5 段 (i)

```text
pnpm exec tsc --noEmit -p tsconfig.json   # EXIT=0（vite.config.ts は tsconfig の include に入っている）
bash scripts/check-import-order.sh         # EXIT=0（変更したファイルを git add した後に回した）
make e2e-only P="m47-03 --retries=0"      # EXIT=0 / 2 passed
```

### 15.6 段 (ii)（コミット `f029dc9` の後）

```text
make test-go-debug > go-final2.txt 2>&1; echo "EXIT=$?"
EXIT=0   /  grep -cE "^--- FAIL" → 0  /  grep -cE "^ok" → 64
make test-web > web-final2.txt 2>&1; echo "EXIT=$?"
EXIT=0   /  Test Files 248 passed (248)  /  Tests 3267 passed (3267)
make e2e > e2e-final2.txt 2>&1; echo "EXIT=$?"
EXIT=0   /  431 passed (6.9m)
```

E2E の件数は 431 で変わらない（A2 のテストへ確認を足しただけで、テストの数は増えていない）。

### 15.7 変更統計（追補の分）

```text
$ git diff --stat 624ebe4 f029dc9
 .../m47-03-suggestion-cancel-and-warning.spec.ts   | 68 +++++++++++++++++++++-
 web/vite.config.ts                                 | 21 ++++++-
 2 files changed, 86 insertions(+), 3 deletions(-)
```

deletions 3 行の内訳：spec の冒頭の注記 2 行（書き換え）と `vite.config.ts` の import 1 行（`HttpProxy` を足した）。消えたテストは無い。

### 15.8 再確認（開発者・2026-09-27）

開発者が修正（`f029dc9`）の後に開発サーバで再確認した。中断した要求は次のとおり記録された（開発者が貼ったログの逐語）:

```text
{"time":"2026-09-27T12:55:46.526224754Z","level":"INFO",…,"msg":"http.request","method":"GET","path":"/api/combos/5/setplay-suggestions","status":499,"bytes":0,"latency_ms":521,…}
```

- 直後に ERROR の行は無い。他の API はすべて INFO（200 ／ 204）。
- 手動確認（A-1〜A-4）はこれですべて期待どおりになった。開発者の判断で、本サブは設計卓へ伝達する。

