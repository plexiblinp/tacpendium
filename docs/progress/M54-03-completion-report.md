# M54-03 完了報告——セットプレイ提案の探索に上限側の枝刈りと節数の上限を足す

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M54-03-setplay-search-upper-prune.md` v1.0.0 |
| ブランチ | `claude/sharp-brahmagupta-fgtvc9`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `45f7d3d`（Merge pull request #471） |
| コミット | エンジン ・サービス ・API `52abc24` ／ テスト `2f9c52e` ／ 画面 ・ロケール `c7ac6f8` ／ 取り込み `a319df1` ／ 報告 `092860d` ・`49dd852` ・`dab6c03` ほか |
| 作成 | 製造担当（Claude Code）/ 2026-11-12 |

---

## 1. 要約

- **`searchDepth` に上限側の枝刈りを足した**（監査 F-02 の 1 行と同じ条件。下限側の枝刈りと対称に書き、「結果を変えない理由」を注記した）。**節数の上限に当たらない入力で、提案の結果（行の集合と順）は変わらない**（§4）。
- **探索の節数の上限を足した**＝エンジンの `Options.MaxNodes`（0 以下＝上限なし。`DefaultOptions` は設定しない）と、サービスの `engineNodeCap = 20,000,000`（エンジン 1 回あたり）。到達したら探索を止め、**それまでに見つかった行を返し**、`truncated=true` ＋ **`truncatedReason: "search_limit"`** を返す。
- **画面**＝`truncatedReason` が `search_limit` のときだけ、打ち切りの行の文言を「計算の量が上限に達したため、一部だけを表示しています。条件を絞ってください」に替える（5 言語）。他の上限のときは今の文言のまま。
- **★新しい事実＝枝刈りだけでは終わらないキャラがある**（ジュリ KA 300 は枝刈りありでも 1 技 26 億節 ・約 22 秒、アキ KA 300 は要求全体で 1 分 39 秒）。**⇒ 本当の歯止めは節数の上限である**（§2-3）。
- **直した後**: 計測したすべての入力が 5 秒未満で返る（リュウ KA 300 ＝ 2.2 秒 ・600 ＝ 2.8 秒 ・ジュリ KA 300 ＝ 2.8 秒 ・アキ KA 300 ＝ 4.7 秒。前は 60 秒で打ち切り＝§3.2）。
- **変えていないもの**＝VAL-C10 ・スキーマ ・マイグレ ・`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` ・`tacpendium-setplay`（`git diff --stat 45f7d3d -- migrations/ docs/design/ go.mod go.sum web/package.json` は空）。

## 1.1 Plan の承認（開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-12）:

- §9.4-1 節数の上限＝「**1回 2,000万節（推奨）**」（エンジン 1 回＝当てる技 1 つあたり）
- §9.4-2 打ち切りの見せ方＝「**理由を1つ足す（推奨）**」（`truncatedReason: "search_limit"` ＋ 新しい文言）

その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

計測と比べは、すべて `go test -overlay` でスクラッチパッドのテストを差し込んで行った（**リポジトリに道具を足していない**）。

1. **監査の 1 行の前提は HEAD で成り立つ**（撤退条件 1 に当たらない）。`sanitize` は全体フレームの昇順（同値は Name）に整列するため、`candidates[len-1]` は全体の最大であり、どの範囲（`start` 以降）でも真の最大である。`depth` は「残りちょうど何手置くか」（`depth == 0` で受理判定 `0 ≤ remaining ≤ band`）。1 手は最大でも maxT しか減らさないので、`remaining − maxT·depth > band` なら葉はすべて帯の上へ外れる。
2. **監査の計測を HEAD で再現した**（リュウ ・既定の条件 ・エンジンだけ ・当てる技 21）:

| KA | 元: 節 / 時間 | 枝刈りあり: 節 / 時間 | 一致 |
|---|---|---|---|
| 150 | 14,002,604 / 0.15 s | 10,125,244 / 0.13 s | 21/21 |
| 200 | 419,954,011 / 3.6 s | 22,243,252 / 0.28 s | 21/21 |
| 250 | 17 技が 1 技 4 億節の打ち切りに到達（58 s） | 14,623,436 / 0.18 s | 比べられた 4/4 |

3. **枝刈りだけでは終わらない入力**（全 32 キャラ × 重ねる ・汚連携 ・有利調整 × KA 0〜1000、枝刈りあり ・上限なし。1 技あたりの節の最大）:

| KA | 1 技の節の最大 | 例 |
|---|---|---|
| ≤ 120 | 437,724 | キャミィ 有利調整 |
| 150 | 3,457,387 | キャミィ 重ねる |
| 200 | 222,126,099 | アキ 有利調整 |
| 300 | **2,647,652,445** | **ジュリ 重ねる（21.8 s）** ／ アキ 重ねる（要求全体 1 分 39 秒） |
| 400 | 349,514,251 | マノン 有利調整（マノン 重ねる＝26 s） |
| 1000 | 247,214,591 | マノン 有利調整 |

   原因は、繋ぎの最長が長いと上限側の枝刈りが効かず、浅い手数（2,000 単位から重複ありで選ぶ）の組み合わせをほぼ全部たどること。

4. **既存の打ち切り**: `truncated` は真偽値だけで、理由は持たない（`engineSafetyCap` 6000 ／ `maxChainUnits` 2000 ／ `maxChainLen` 8）。画面の文言は 1 つ（`setplay.truncated`）。KA ≥ 150 では、ほぼすべての技が既に `engineSafetyCap` に届いて `truncated=true` になっている。
5. **節を数える場所**: `searchDepth` の入口で 1 呼び出し＝1 節。取り消しの確認（`probe.tick`。ループの中で 1024 回に 1 回）とは独立に数える＝中断の効き方は変えない。
6. **枝刈りの有無で結果が変わる入力は無かった**（撤退条件 2 に当たらない）: 全 32 キャラ × 3 モード × KA {0, 10, 30, 60, 90, 120, 150, 200}＝エンジン **11,072 回**のうち、比べられた **11,058 回すべてで行の集合と順が同一**（`reflect.DeepEqual`）。残りの 14 回は、枝刈りなしの側が 1 技 2 億節の打ち切りに当たって比べられなかったもの（すべて KA 200）。所要 228 秒。
7. **段 (ii) の基準値**（編集の前に前景で採った）:

```
make test-go-debug  EXIT=0  （--- FAIL / FAIL 行 0）
make test-web       EXIT=0  Test Files 316 passed (316) ／ Tests 4585 passed (4585)
make e2e            EXIT=0  602 passed (12.7m)
```

### 2.1 節数の上限の値の根拠（§9.4-1）

全 32 キャラ × 3 モード（枝刈りあり ・既定の当てる技の種別）で、上限ごとに回した:

| 上限（1 回あたり） | KA 120 ・150 で上限に当たった要求 | 1 要求の最悪の時間（エンジンだけ ・KA 200〜1000） |
|---|---|---|
| **20,000,000** | **0 / 192** | **2.83 s**（アキ KA 300 重ねる） |
| 50,000,000 | 0 / 192 | 6.88 s（アキ KA 300 重ねる） |

- KA ≤ 150 の 1 技あたりの最大（3,457,387 節）に対して約 5.8 倍の余裕。
- 節の数は環境の速さに依らない＝同じ入力なら同じ所で止まり、テストで固定できる。
- 1 要求の時間は「当てる技の数 × 上限」で頭打ちになる（有利調整はエンジン 1 回なので約 0.2 秒）。当てる技の種別を全部選ぶと技の数が増え、最悪の時間は数秒伸びうる。

## 3. 実装（as-built）

| 面 | 変更 |
|---|---|
| エンジン `setplay.go` | 上限側の枝刈り（`upperPruneEnabled` が true のとき。本番は常に true、テストだけが切り替える）／ `Options.MaxNodes` ／ `SearchStats{Nodes, NodeCapReached}` ／ `SuggestContextWithStats`（`SuggestContext` はこれを呼んで統計を捨てる＝シグネチャ不変）／ `searchDepth` が節を数え、上限で `false` を返す |
| サービス `service.go` ・`suggest_for_combo.go` | `var engineNodeCap = 20_000_000` ／ `TruncatedReasonSearchLimit = "search_limit"` ／ `SuggestResult.TruncatedReason` ／ `runEngine` を `SuggestContextWithStats` の形へ ／ 重ねる ・汚連携（`suggestTargets`）と有利調整（`suggestFillerOnly`）の両方で `opt.MaxNodes = engineNodeCap` を渡し、到達したら `truncated` ＋ 理由 |
| API `dto.go` | `truncatedReason`（`omitempty`。後方互換） |
| 画面 | `types.ts` に `truncatedReason?` と `TRUNCATED_REASON_SEARCH_LIMIT` ／ `SetplaySuggestionResults` が理由で文言を出し分ける ／ `SetplaySuggestionSection` が渡す ／ ロケール 5 言語に `setplay.truncatedSearchLimit` |

### 3.1 設計判断（複数案と選定理由）

- **上限はエンジン 1 回あたりにした**（開発者の決定）。要求全体の 1 つの予算にすると、先に回る当てる技が予算を使い切り、後の技が 0 行になる（並べ替えの前の偏り）。1 回あたりなら、どの技も同じだけ探される。
- **エンジンの公開の形**: (a) `SuggestContext` の戻り値を変える ／ (b) 番兵の誤りで知らせる ／ **(c) 統計つきの関数を足す**。**(c) を採った**——`SuggestContext` と `Suggest` のシグネチャを変えず（SP と既存の呼び出し ・テストを壊さない）、上限に当たったことを「誤り」にもしない（行は返すため）。`MaxNodes` の既定は 0（上限なし）で、`DefaultOptions` は変えていない（SP ・既存の呼び方には効かない）。
- **上限の判定の位置**: `searchDepth` の入口で「これまでの節 ≥ 上限なら止める」→ 数える。⇒ 訪れる節は必ず上限以下（ちょうど上限で終わる探索は止まったことにならない＝境界のテスト）。
- **理由は 1 つだけ載せる**: 他の上限（件数 ・単位の個数 ・長さ）にも理由を付ける案は採らなかった（スコープ外 ・画面の文言は今のまま）。節数の上限に当たったときだけ `search_limit`、それ以外は省く。
- 推測で決めた名前: `upperPruneEnabled` ・`SearchStats` ・`SuggestContextWithStats` ・`engineNodeCap` ・`TruncatedReasonSearchLimit` ・`truncatedSearchLimit`（指示書 §9.2）。

### 3.2 計測の前後（同じセッションで背中合わせ ・`SuggestForCombo` の全体 ・重ねる ・既定の当てる技の種別）

「前」は本番のコードで枝刈りを切り（`upperPruneEnabled=false`）、上限を外した（`engineNodeCap=0`）もの＝直す前の探索と同じ。60 秒の締め切りを付けた。

```
BEFORE ryu KA 90: 1.174s truncated=true reason="" totalFound=61185
BEFORE ryu KA 150: 1.497s truncated=true reason="" totalFound=25466
BEFORE ryu KA 200: 6.481s truncated=true reason="" totalFound=106372
BEFORE ryu KA 250: suggest: context deadline exceeded after 1m0.005s
BEFORE ryu KA 300: suggest: context deadline exceeded after 1m0.006s
BEFORE ryu KA 600: suggest: context deadline exceeded after 1m0.002s
BEFORE juri KA 300: 34.466s truncated=true reason="" totalFound=97884
BEFORE aki KA 300: suggest: context deadline exceeded after 1m0.004s
AFTER  ryu KA 90: 1.285s truncated=true reason="" totalFound=61185
AFTER  ryu KA 150: 1.274s truncated=true reason="" totalFound=25466
AFTER  ryu KA 200: 1.858s truncated=true reason="" totalFound=106372
AFTER  ryu KA 250: 2.355s truncated=true reason="" totalFound=114347
AFTER  ryu KA 300: 2.222s truncated=true reason="" totalFound=125798
AFTER  ryu KA 600: 2.842s truncated=true reason="" totalFound=126000
AFTER  juri KA 300: 2.797s truncated=true reason="search_limit" totalFound=92846
AFTER  aki KA 300: 4.667s truncated=true reason="search_limit" totalFound=39660
```

- リュウ KA 90 ・150 ・200 は前後で `totalFound` が同一（結果が変わらない）。KA 90 ・150 の時間は後段（行の組み立て ・並べ替え）が支配的で、探索の短縮は小さい。
- ジュリ KA 300 は、前は 34 秒で返っていた（`totalFound` 97,884）。後は節数の上限に当たる技が 4 つあり、`totalFound` が 92,846 に減った（**上限に当たったときだけ結果が変わる＝指示書 §1.2-2 の想定どおり**。理由 `search_limit` が付く）。

## 4. テスト

| テスト | 何を固定するか |
|---|---|
| `TestUpperPrune_SameResults_Synthetic` | 乱数（固定のシード）の 3,000 入力（候補 ・KA ・meaty の帯と一般の帯〔負の Lo ・幅 0 を含む〕・AllowRepeat ・MaxFillers ・MaxResults）で、枝刈りの有無の出力が同一。節が増えないこと。**枝刈りが効いた入力を含むこと**（3,000 中 1,911 で節が減った） |
| `TestUpperPrune_SameResults_RealData` | 実データ（seed）で、サービスがエンジンへ渡すのと同じ入力（本番の `loadSuggestMaterial` ・`collectTargets` ・`targetOptions`）を、リュウ ・キャミィ ・キンバリー × 3 モード × KA {0, 30, 60, 90, 120, 150} で回し、エンジン **714 回**の出力が同一。比べた入力で節数の上限に当たっていないこと |
| `TestUpperPrune_SameResults_EndToEnd` | 後段まで含めた `SuggestForCombo` の出力全体が同一（リュウ ・重ねる ・KA 90） |
| `TestMaxNodes_Boundary` | 上限ちょうどなら止まらず結果は同じ ／ 1 つ少ないと止まり、訪れた節 ≤ 上限、返る行は上限なしの行の先頭部分 ／ 半分の上限でも見つかった行を返す |
| `TestMaxNodes_ZeroMeansUnlimited` | `DefaultOptions().MaxNodes == 0` ／ 0 ・負は上限なし |
| `TestMaxNodes_CancelStillWins` | 上限があっても取り消しは今までどおり誤りで返る |
| `TestSuggestForCombo_NodeCap_SetsTruncatedReason` | 3 モードで、上限に当たると `truncated` ＋ `search_limit`、当たらなければ理由は空 |
| `TestSuggestForCombo_PassesNodeCapToEngine` | 3 モードで、エンジンへ `MaxNodes = engineNodeCap` を渡している |
| `TestHeavyKA_ReturnsWithinNodeCap` | 実データ。リュウ KA 300 ・600 は上限に当たらずに返り、ジュリ KA 300 は上限に当たって止まる。エンジン 1 回の節 ≤ `engineNodeCap` |
| `TestHandler_TruncatedReason`（API） | `truncatedReason` を載せる ／ 理由が無ければキーごと省く |
| `SetplaySuggestionSection.test.tsx` の 1 本（画面） | 理由なしは `setplay.truncated`、`search_limit` は `setplay.truncatedSearchLimit` |

- **代表のキャラに絞った理由**（指示書 §4.3）: 枝刈りなしの側は KA ≤ 150 でも 1 キャラ 0.2〜0.7 秒かかり、全キャラを常設のテストにすると Go の全数がほぼ倍になる。**全キャラの比べは §2-6 の 11,058 回**。後段まで含めた比べを全入力で回すと 41 秒かかったため、後段まで含めるのは 1 入力にし、全入力の比べはエンジンの段で行う（枝刈りが変えうるのはエンジンの出力だけで、後段は同じ入力に同じ出力を返す）。
- **E2E は足していない**（指示書 §5）: 画面の違いは打ち切りの行の文言 1 つで、部品のテストが固定する。節数の上限に当たる入力を E2E で作ると、1 要求で数秒かかる。
- テストの実行時間: `internal/service/setplay` は 14.4 秒（段 (ii) の `make test-go-debug` の行。パッケージは並列に走る）。

## 5. 常設の golden の差（`SUPP-001` §5.5.9）

**差 0。** `TestSuggestForComboGolden`（`internal/service/setplay`）・`internal/api/setplay` の golden ・画面の `setplay-suggestion-section.golden.json` とも、期待を更新せずに緑（`git diff --stat 45f7d3d -- '*testdata*'` は空）。

## 6. 既存のテストの直し（§2.3 ・主張は減らしていない）

- **`runEngine` を差し替える既存テスト 4 か所**（`cancel_test.go` 1 ・`suggest_for_combo_branches_test.go` 3）: シグネチャを `SuggestContextWithStats` の形へ合わせただけ（戻り値に `SearchStats{}` を足した）。計画では 3 か所と書いたが、実際は 4 か所だった。
- **`cancel_test.go` の `engineHeavyInput`**: 旧の入力（全体フレーム 3 ・4 ・5 ・7 の 4 技）は、KA 80 で「繋ぎ 8 個 × 最長 7 = 56 < 予算 76」となり、**受理される行が 1 つも無い**。上限側の枝刈りはそうした部分木を正しく丸ごと切るため、探索がほぼ空になり（9 節）、`TestSuggestContext_StopsInsideSearchLoop` の「再帰の内側で確認が起きる」が成り立たなくなった（赤）。**入力を、受理される行を実際に持つもの（3〜14 の 12 技。KA 80 で 7,683 行 ・確認 38 回）へ替えた。** 主張（再帰の内側で確認する ・半分で止まる）は変えていない。同じ helper を使う他の 2 本（事前の取り消し ・取り消さなければ同じ結果）も緑。

## 7. 破壊確認（§4.4）

**(1) 枝刈りを緩めすぎる**（`> band` → `>= band-1`）と、同一性のテストが赤になる:

```
--- FAIL: TestUpperPrune_SameResults_Synthetic (0.00s)
    search_prune_test.go:73: case 7: 枝刈りで結果が変わった: ka=62 moves=[{a 14} {b 14} {c 3} {d 12} {e 27} {f 5} {g 2}] target={Name:t Startup:15 Active:4} opt={AllowRepeat:true MaxFillers:6 MaxResults:18 NMin:1 Band:0xb43965384d0 MaxNodes:0} band=&{2 7}
--- FAIL: TestUpperPrune_SameResults_RealData (5.03s)
    search_prune_test.go:187: ryu meaty KA 120 standing_light_punch: 枝刈りで結果が変わった(off=6000 件 on=6000 件)
    search_prune_test.go:187: ryu meaty KA 120 standing_medium_punch: 枝刈りで結果が変わった(off=6000 件 on=6000 件)
    （以下略）
break1 EXIT=1
```

戻した後: `git status --short` の出力は 0 行（`status-lines=0`）。

**(2) 節数の上限を 1 にする**（`engineNodeCap = 1`）と、重い KA のテストで上限に当たり、サービスは理由を返す:

```
    search_prune_test.go:316: 既定の上限で理由が立った(この入力は上限に当たらないはず): "search_limit"
--- FAIL: TestSuggestForCombo_NodeCap_SetsTruncatedReason (0.02s)
    search_prune_test.go:406: ryu KA 300: 節数の上限に当たった回数 21(当たることを期待=false)
    search_prune_test.go:411: ryu KA 300: 当てる技 21 ・1 回の最大の節 1 ・上限に当たった回数 21 ・行 0
    search_prune_test.go:406: ryu KA 600: 節数の上限に当たった回数 21(当たることを期待=false)
    search_prune_test.go:409: juri KA 300: 行が 1 つも返らない
break2 EXIT=1
```

戻した後: `git status --short` の出力は 0 行（`status-lines=0`）。

## 8. 段 (ii) の結果（`rules-work-map` §1.1＝サービス層 ＋ API ＋ 画面）

```
make test-go-debug  EXIT=0  （--- FAIL / FAIL 行 0 ・ok 73 行。internal/service/setplay 14.400s）
go vet ./...        EXIT=0
make test-web       EXIT=0  Test Files 316 passed (316) ／ Tests 4586 passed (4586)
make e2e            EXIT=0  602 passed (12.5m)  （取り込み前）
```

- **`make test-web` は 1 回目が赤だった**（`ComboEditor.golden.test.tsx > punish-dash-lead-drive-impact` の 1 本。保存の要求が 1 つ多く記録された）。本サブは `web/src/features/combo` に触れていない（`git diff --stat 45f7d3d -- web/src/features/combo` は空）。同ファイルを単独で 3 回回して 3 回とも緑（76 本）、全数を回し直して上の緑を得た。**全数の並列の負荷でだけ出る、時間に依る不安定なテストと判断した**（設計伝達レポート §4 に候補として書く）。
- 段 (i) で回したもの: `make test-web-related F="…SetplaySuggestionResults.tsx …types.ts …ja.json"` ／ `vitest run SetplaySuggestionSection.test.tsx src/locales` EXIT=0（8 ファイル ・157 本）／ `pnpm lint`（`tsc --noEmit`）EXIT=0 ／ `check-import-order.sh` ・`check-enum-sync.sh` ・`check-browser-storage-keys.sh` EXIT=0。

### 8.1 常設の検査（コマンドごと ・実装の後）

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

（完了報告を書いた後の再実行は §12。）

### 8.2 取り込み後の段 (ii)（Phase C で `internal/service/setplay` の Go を変えたため回し直した）

```
make test-go-debug  EXIT=0  （--- FAIL / FAIL 行 0 ・ok 73 行）
go vet ./...        EXIT=0
make e2e            EXIT=0  602 passed (12.5m)
```

- `make test-web` は回し直していない: 取り込みは `web/` に触れていない（`git diff --stat c7ac6f8 -- web/` は空。§8 の 2 回目の全数 316 ファイル ・4586 本 EXIT=0 は `c7ac6f8` の後の木で回したもの）。
- 取り込みで変えたのはコメント ・godoc と、乱数の比べの入力の端（空の候補 ・`MaxFillers` 0）だけで、本番の振る舞いは変えていない。乱数の比べは 3,000 入力すべて同一（1,408 で節が減った）。

## 9. 変更統計

`git diff --stat 45f7d3d`（実装の 3 コミット）:

```
 internal/api/setplay/dto.go                        |   7 +-
 internal/api/setplay/handler_test.go               |  28 ++
 internal/service/setplay/cancel_test.go            |  14 +-
 internal/service/setplay/search_prune_test.go      | 413 +++++++++++++++++++++
 internal/service/setplay/service.go                |  39 +-
 internal/service/setplay/setplay.go                |  71 +++-
 internal/service/setplay/suggest_for_combo.go      |  29 +-
 .../setplay/suggest_for_combo_branches_test.go     |  10 +-
 .../components/SetplaySuggestionResults.tsx        |  12 +-
 .../components/SetplaySuggestionSection.test.tsx   |  28 +-
 .../components/SetplaySuggestionSection.tsx        |   1 +
 web/src/features/setplay/types.ts                  |   8 +-
 web/src/locales/en.json                            |   1 +
 web/src/locales/ja.json                            |   1 +
 web/src/locales/ko.json                            |   1 +
 web/src/locales/zh-Hans.json                       |   1 +
 web/src/locales/zh-Hant.json                       |   1 +
 17 files changed, 622 insertions(+), 43 deletions(-)
```

- **新規のファイルは `search_prune_test.go` の 1 つで、`+413 / -0`（deletions なし）。** 作る前に同名が無いことを `ls` で確かめた。
- 既存のテストの deletions（`cancel_test.go` −2 ・`suggest_for_combo_branches_test.go` −5 ・`SetplaySuggestionSection.test.tsx` −1）は、§6 のシグネチャの追随 ・入力の差し替え ・import の 1 行で、テストの関数は 1 つも消えていない。
- **失効した記述の足し先**（「上限は 3 つ」等）: 着手前に Go とフロントの両方を走査して 5 か所（`dto.go:31` ・`service.go:27` ・`service.go:256` ・`SetplaySuggestionResults.tsx:45` ・`types.ts:28`）。すべて直した。直した後の同じ走査は 1 行（`dto.go:31`。4 つの上限を並べた直した後の行が、パターンの一部に当たるだけ）:

```
grep -rnE "上限は 3 つ|安全上限 3 つ|上限 3 つ|安全上限は 3|後 2 つは M47-03|engineSafetyCap ・maxChainUnits ・maxChainLen\(|エンジンの件数・繋ぎの単位の個数と長さ\(後" internal web/src cmd --include=*.go --include=*.ts --include=*.tsx | wc -l
```

## 10. 開発者の手動確認（§7.1-4）

**開発者の確認済み（2026-11-12）・問題なし。** 開発者の回答（逐語）＝「確認した。問題なし。」（アプリの画面での確認。インゲームの確認ではない）。

- 問いの前置き（製造が添えたもの）: 項目 1（KA 300 で数秒で返る）と項目 3（打ち切りの文言）は自動テストと計測で裏付け済み（§3.2 ・`TestHeavyKA_ReturnsWithinNodeCap` ・`SetplaySuggestionSection.test.tsx`）。KA 300 を確かめる意味は「38 を 380 と打ち間違えたときに固まらないこと」。いちばん見る価値があるのは項目 2。

確かめる項目（手順として置いていたもの）:

1. 有利フレームの大きいコンボ（例＝KA 300）で「提案を出す」を押すと、数秒の内に提案が返る
2. 普段の KA（〜150）の提案が今と同じに見える（件数 ・並び）
3. （任意）ジュリ ・アキ等で KA 300 にすると、打ち切りの行が「計算の量が上限に達したため、一部だけを表示しています。条件を絞ってください」になる

## 11. レビュー ・取り込み

- レビュー報告書: `docs/progress/m54-03-review.md`（fresh subagent。fork ではない）。**指摘＝高 2 ／ 中 2 ／ 低 5。**
- 取り込み（自動トリアージ。採否と理由はレビュー報告書末尾の「取り込み結果（自動トリアージ）」）:
  - **採用 9**＝H-1（`engineNodeCap` の godoc の時間を、エンジンだけ 2.8 秒と要求全体 4.7 秒に分け、1 回あたりの上限であることを足した）・H-2（開発者の手動確認＝§10 に手順を置いて開発者の手番として残す）・M-1（全種別 ・汚連携の最悪＝設計伝達レポート §4-2 の followup 原稿）・M-2（設計伝達レポートと索引行＝§12）・L-1〜L-5（テストの注記 ・乱数の比べの端 ・`Suggest` と `sanitize` の godoc）
  - **不採用 0。「高」の不採用は 0 件。** 再レビューの往復は 0 回（初回の 1 回で取り込みを終えた）。
- 取り込みのコミット＝`a319df1`。取り込み後の段 (ii) は §8.2。

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 消費 0（製造は自採番しない。`DES-002` の `truncatedReason` と `DES-005` §5.6 項目 12 (3) の改訂は、設計伝達レポート §6 の原稿として設計卓へ）。`change-number-registry.md` の更新なし。
- **マイグレ連番**: 消費 0（`migrations/` の差分なし）。
- **版を上げた文書**: なし（`docs/design/` の差分なし）。
- **`docs-map.md`**: 再生成しない（`D-979`）。
- **`followup-backlog.md`**: 編集しない（`D-838`）。`audit-f02-setplay-search-no-upper-prune` を閉じる判断と新しい候補は、設計伝達レポート §4 の原稿。
- **設計伝達レポート**: `docs/handover/design-reports/20261112-m54-03-design-exceptions.md`（作成済み・コミット `dab6c03`）。
- **`progress-log.md` の索引行**: 末尾へ追記済み（コミット `dab6c03`）。

## 12. 書き終えた後の検査（表の全数 22 本）

完了報告 ・索引行 ・設計伝達レポートを書き終えた後に回した（各 `bash scripts/check-<名>.sh > <file> 2>&1` の終了コード）:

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

`check-md-emphasis.sh <path>`（この手番で作ったファイル）: `docs/progress/M54-03-completion-report.md` ・`docs/progress/m54-03-review.md` ・`docs/handover/design-reports/20261112-m54-03-design-exceptions.md` とも EXIT=0 ・検出 0 行。

本節を書き足した後、完了報告を入力に取る 3 本（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）と `check-md-emphasis.sh docs/progress/M54-03-completion-report.md` をもう一度回し、すべて EXIT=0 だった。
