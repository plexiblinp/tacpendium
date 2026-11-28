# M54-03 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | M54-03（セットプレイ提案の探索に上限側の枝刈りと節数の上限を足す） |
| 範囲 | `45f7d3d..HEAD`（`claude/sharp-brahmagupta-fgtvc9`。`52abc24` ・`2f9c52e` ・`c7ac6f8` ・`092860d`） |
| 指示書 ／ チェックリスト | `docs/instructions/M54-03-setplay-search-upper-prune.md` v1.0.0 ／ `docs/instructions/reviews/M54-03-review-checklist.md` v1.0.0 |
| レビュー担当 | 品質レビュー担当（Claude Code）/ 2026-11-12 |

## 総評

上限側の枝刈りは監査 F-02 の 1 行と同じ条件で、結果（行の集合と順・`MaxResults` で止まる位置）を変えないことの論証は正しい（下の 1.1 で端の場合まで確かめた）。節数の上限は「入口で `Nodes >= MaxNodes` なら止める → 数える」の形で、ちょうど上限 ・1 超えの境界がテストで固定されている。`truncated` ／ `truncatedReason` は重ねる ・汚連携（`suggestTargets`）と有利調整（`suggestFillerOnly`）の両方の経路で立つ。旧の「上限は 3 つ」の記述は Go ・フロントとも残っていない。比べのテストは空振りしていない（乱数の 3,000 入力のうち 1,911 で節が減ったことを主張し、破壊確認でも赤になる）。重大な欠陥は無い。指摘の中心は、新しく書いた godoc の時間の数字が完了報告の実測と食い違っていること（H-1）と、受理前に残っているゲート（開発者の手動確認＝H-2）である。

本レビューで自分で回したもの（出力はファイルへ落として EXIT で判定した）:

```
go test -count=1 -v ./internal/service/setplay/ ./internal/api/setplay/   EXIT=0（--- FAIL / FAIL 行 0）
  ok  internal/service/setplay 13.748s ／ ok  internal/api/setplay 0.016s
  TestUpperPrune_SameResults_Synthetic: 3000 件中 1911 件で枝刈りが節を減らした(結果はすべて同一)
  TestUpperPrune_SameResults_RealData : エンジン 714 回を比べた(すべて同一)
  TestHeavyKA_ReturnsWithinNodeCap    : ryu KA 300 最大節 999,717 ・到達 0 ／ ryu KA 600 最大節 360,020 ・到達 0 ／ juri KA 300 最大節 20,000,000 ・到達 4
  TestSuggestForComboGolden / TestGetSuggestionsGolden / TestGoldenCases: PASS
go vet ./internal/service/setplay/ ./internal/api/setplay/   EXIT=0（出力 0 行）
```

（E2E ・`make` 系は別プロセスの `make e2e` と衝突するため回していない。）

## 設計準拠性レビュー結果

### 1. 枝刈り（指示書 §1.2-1 ・§4.1）——◎

`internal/service/setplay/setplay.go:342-345`（`searchDepth` 内）:

```go
if upperPruneEnabled && len(candidates) > 0 && remaining-candidates[len(candidates)-1].TotalFrames*depth > band {
	return true
}
```

#### 1.1 結果を変えないことの論証の検証

- **前提**: `sanitize` は全体フレームの昇順（同値は Name）に並べるため、`candidates[len-1]` は全体の最大 maxT である。`depth` は「残りちょうど何手置くか」（`depth == 0` で `0 ≤ remaining ≤ band` を受理）。今の HEAD で成り立つ（撤退条件 1 に当たらない）。
- **主張**: 部分木のどの葉でも、残り depth 手それぞれが減らす量は maxT 以下なので、葉の remaining ≥ remaining − maxT·depth ＞ band。⇒ 部分木は受理される行を 1 つも持たない。
- **順と `MaxResults` の停止位置**: 切った部分木は行を足さず、`results` の長さを変えない。また切らない場合でもその部分木が `false` を返す経路は (a) `MaxResults` 到達（行を足さないので、入る前に到達していなければ部分木の中でも到達しない）(b) 取り消し のみ。⇒ 取り消しが無い限り、切る前後で残りの兄弟の訪問と行の追加順は同じ。正しい。
- **端の場合**:
  - **帯 band ・負の Lo**: 判定は remaining と band だけで行い、`nLo` は `budgetMax` にしか効かない。`band < 0` は入口で返る。問題なし（乱数テストに負の Lo ・幅 0 の帯がある）。
  - **`AllowRepeat=false`**: maxT は 1 回しか使えないが、maxT·depth は上界なので、より緩い（切る量が少ない）条件になるだけで正しさは保たれる。
  - **`start` の単調性**: 上限側は全体の最大を使うため `start` に依存しない（下限側と違い、範囲の真の最大でなくても上界であればよい）。`start == len` でも結論は同じ（ループが空）。
  - **`MaxFillers`**: `computeMaxDepth` が反復深化の深さを決めるだけで、各 `searchDepth` の `depth` は「ちょうどその手数」。影響なし。
  - **空の candidates**: `len(candidates) > 0` で守っている。`computeMaxDepth` が 0 を返すため `depth > 0` で呼ばれることも無い。
  - **整数の桁あふれ**: `depth` は `MaxFillers`（既定 8）以下で、下限側と同じ形の掛け算。問題なし。
- **影響が出るのは取り消しの確認の回数だけ**（切った部分木の中の `probe.tick()` が起きない）。結果には効かない。このため `engineHeavyInput` の入力を替えた（`cancel_test.go:46-61`。理由が注記されており、主張は変えていない＝妥当）。

### 2. 節数の上限（§1.2-2 ・§4.2 ・§9.4-1）——◎

- `setplay.go:302-306`: 入口で `opt.MaxNodes > 0 && stats.Nodes >= opt.MaxNodes` なら `NodeCapReached = true` で `false`、そうでなければ `Nodes++`。⇒ 訪れる節は必ず `MaxNodes` 以下。ちょうど `MaxNodes` 節で終わる探索は「到達」にしない。境界は `TestMaxNodes_Boundary`（`search_prune_test.go:224-271`）がちょうど ・1 少ない ・半分で固定し、返る行が上限なしの行の先頭部分であることも見ている。
- 値は Plan で開発者が選んだ 1 回 2,000 万節（完了報告 §1.1 の引用）。エンジン 1 回あたり＝当てる技 1 つあたり。`DefaultOptions` は `MaxNodes` を持たない（SP ・既存の呼び出しに効かない。`TestMaxNodes_ZeroMeansUnlimited`）。
- **取り消しとの関係**: 節数の数えは `probe` と独立で、取り消しの効き方を変えない。取り消しは `probe.err` で誤りとして返り（`TestMaxNodes_CancelStillWins`）、上限到達は誤りにしない。上限到達と取り消しが同時に起きた場合も、サービスは次の `probe.check()` で取り消しの誤りを返す。問題なし。
- 到達しても見つかった行は返す（§4.2）。

### 3. `truncated` ／ `truncatedReason` の全経路（§9.4-2）——◎

| 経路 | 場所 | 確認 |
|---|---|---|
| 重ねる ・汚連携 | `suggest_for_combo.go:192-221` | `opt.MaxNodes = engineNodeCap` を `targetOptions` が写して渡す。技ごとに `stats.NodeCapReached` なら `truncated = true` ＋ 理由 |
| 有利調整 | `service.go:359-370` | 同上（エンジン 1 回） |
| API | `dto.go:34-36 ・69` | `omitempty`（後方互換）。`TestHandler_TruncatedReason` がキーの有無を見る |
| 画面 | `SetplaySuggestionResults.tsx:45-53` | `truncated` が真のときだけ出し、理由が `search_limit` なら新しい文言 |

3 つのモードすべてで、上限に当たると理由が立つ ／ 当たらなければ空であることを `TestSuggestForCombo_NodeCap_SetsTruncatedReason` が、`engineNodeCap` をエンジンへ渡していることを `TestSuggestForCombo_PassesNodeCapToEngine` が固定している。

### 4. 失効した記述（「上限は 3 つ」等）——◎（旧の記述は残っていない ／ 新しく書いた記述の不正確は H-1）

`grep` で Go ・フロント ・i18n を走査した。旧の「上限は 3 つ」「後 2 つは M47-03」は `dto.go:31` ・`service.go:27-29 ・271-273` ・`types.ts:28` ・`SetplaySuggestionResults.tsx:45-47` ですべて直っている。画面の golden（`setplay-suggestion-section.golden.json`）の旧文言は `truncated` の既存の文言であり、正しい。

### 5. 同一性の証明（§4.3）——○

- 乱数 3,000 入力（AllowRepeat ・MaxFillers ・MaxResults ・meaty の帯と一般の帯）＋ 実データ（リュウ ・キャミィ ・キンバリー × 3 モード × KA 0〜150、エンジン 714 回）＋ 後段まで含めた 1 入力。比べの対象で上限に当たらないことを主張している（`search_prune_test.go:183-185`）。
- **空振りしていない**: 枝刈りが効いた入力の存在を主張し（`:84-86`）、破壊確認 (1) で実データの比べが `off=6000 件 on=6000 件` の行の中身の差で赤になった（`MaxResults` の停止位置の比べにもなっている）。
- 代表に絞った理由は書かれている（N-2）。全キャラの比べ（11,058 回）は完了報告 §2-6 に記録。
- 端の網羅の小さな穴は L-2。

### 6. 重い KA（§1.2-4）——○

`TestHeavyKA_ReturnsWithinNodeCap` は、リュウ KA 300 ・600 が上限に当たらず返る（＝枝刈りが効いていることの実データの証拠）と、ジュリ KA 300 が上限に当たることを主張している。主張の 1 つが恒真である点は L-1。

### 7. 常設の golden（§2.3）——◎

差 0。`git diff --stat 45f7d3d -- '*testdata*'` は空、`TestSuggestForComboGolden` ・`TestGetSuggestionsGolden` ・`TestGoldenCases` は本レビューの実行でも PASS。

### 8. 変えてはいけないもの——◎

`git diff --stat 45f7d3d -- migrations docs/design docs/handover go.mod go.sum web/package.json` は空。`followup-backlog.md` 不変（`D-838`）。VAL-C10 不変。新規ファイル `search_prune_test.go` は `+413 / -0`（`E-225` の型の消失なし）。既存テストの deletions はシグネチャの追随と入力の差し替えだけで、テスト関数は消えていない（diff を読んで確かめた）。

### 9. 破壊確認 ・計測 ・段 (ii)（§4.4 ・§7.2）——○

- 破壊確認 2 つの出力と、戻した後の `git status --short` が 0 行であることが §7 にある。
- 計測の前後は §3.2 で同じ実行の中で背中合わせ。
- 段 (ii): `make test-go-debug` ・`go vet` ・`make test-web` に EXIT と失敗件数があり、常設の検査も全数 EXIT つき。E2E 全数は「Phase C で埋める」のプレースホルダ（指摘しない）。`make test-web` の 1 回目の赤（`ComboEditor.golden.test.tsx`。本サブの触る面の外）は、再実行の経緯と単独 3 回の結果が書かれている。
- **開発者の手動確認（§7.1-4）は未実施**＝H-2。

## 設計準拠性以外の指摘事項

- 命名（`upperPruneEnabled` ・`SearchStats` ・`SuggestContextWithStats` ・`engineNodeCap` ・`TruncatedReasonSearchLimit`）は「推測」と明示されており、既存の流儀（`engineSafetyCap` ・`runEngine` を var にする）に合う。
- エンジンの公開の形を「統計つきの関数を足す」にした判断（`SuggestContext` ・`Suggest` のシグネチャを変えない）は SP とのバイト同一を崩す範囲を最小にしており妥当。ただし L-3。
- フロントの定数 `TRUNCATED_REASON_SEARCH_LIMIT` は BE と同期（`AGENTS.md` §4）。理由の定数をサービス層に置くのは既存の `ReasonKnockdownNegative` と同じ流儀。
- テストがパッケージの大域変数（`upperPruneEnabled` ・`engineNodeCap`）を書き換えるが、本パッケージに `t.Parallel` は無く、競合しない。
- セキュリティ上の懸念は無い（節数の上限は DoS 耐性を上げる方向）。

## 推奨修正（優先度別）

- 高（M54完了前に修正必須）:
  - **H-1 `engineNodeCap` の godoc の時間の数字が、完了報告の実測と食い違う**（`internal/service/setplay/service.go:45-49`）。godoc は「KA 200〜1000 で **1 要求の最悪が約 2.8 秒**」と書くが、これは完了報告 §2.1 の表の「**エンジンだけ ・既定の当てる技の種別**」の値である。同じ報告の §3.2（`SuggestForCombo` の全体）ではアキ KA 300 が **4.667 s**、§2.1 の注記は「当てる技の種別を全部選ぶと最悪の時間は数秒伸びうる」と書いている。⇒ godoc は条件を落とした数字を「1 要求の最悪」として載せており、実装の実態と合わない。動作は正しいままなので、テストでは検出できない。後任がこの数字を写すと「1 要求は 3 秒で頭打ち」が前提として複製される（本レビューの較正の基準どおり「高」）。直し方の例＝「エンジンだけ ・既定の当てる技の種別で 1 要求の最悪 約 2.8 秒（`SuggestForCombo` 全体ではアキ KA 300 で約 4.7 秒。時間は当てる技の数 × 上限で決まり、種別を増やすと伸びる）」。
  - **H-2 開発者の手動確認（指示書 §7.1-4）が未実施**（完了報告 §10）。チェックリスト §6 では「開発者の手動確認が無い」が重大の基準である。コードの欠陥ではなく、開発者の手番で残っている受理前のゲートとして挙げる。完了報告 §10 の 3 項目の結果を、受理の前に完了報告へ書くこと。
- 中（M55着手と並行可）:
  - **M-1 1 要求の時間の上限が「当てる技の数」に比例し、上限は無い**（`suggest_for_combo.go:192-193`。上限はエンジン 1 回あたり）。Plan で開発者が選んだ形（技どうしの偏りを避ける）であり不具合ではないが、当てる技の種別を全部選んだ汚連携（技の数が最も増える）での最悪は計測されていない（完了報告 §2.1 の注記は「数秒伸びうる」とだけ書く）。設計伝達レポート §4 の候補として、全種別 ・汚連携の最悪の 1 点の計測（または followup `audit-hypotheses-to-confirm` の `WriteTimeout` の件との関係）を残すことを推す。
  - **M-2 設計伝達レポートと `progress-log.md` の索引行がまだ無い**（完了報告「■ 併せて更新が要るもの」で Phase D の後とされている）。チェックリスト §4 は「設計伝達レポート §4 に SP へ移すときの対応、§6 に CHANGE の原稿」「`progress-log.md` の索引行」を求める。本レビュー時点では未着地のため、受理の前に在ることを確かめる（SP のエンジン 3 ファイルのバイト同一が崩れる点 ・`engine/conformance_test.go` ・`upstream-oracle` への影響の記載を含む）。
- 低（将来対応）:
  - **L-1 `TestHeavyKA_ReturnsWithinNodeCap` の「節 ≤ `engineNodeCap`」の主張は恒真**（`search_prune_test.go:402-404`）。`searchDepth` の構造上、`Nodes` は `MaxNodes` を超えない。このテストで意味を持つのは「到達の有無」と「行が返る」の主張である。godoc の「節は engineNodeCap の内に収まって返る」を主張の中心のように書かない方が誤読が少ない。また指示書 §1.2-4 は「一定の時間 ・節数の内に」と書くが、時間は主張していない（節で代えた理由＝環境の速さに依らないことは書かれており、妥当）。
  - **L-2 乱数の比べの入力の端**（`search_prune_test.go:46-58`）。`MaxFillers` は常に 1 以上で、0（上限なし）の場合が無い ／ `moves` は常に 1 つ以上で、空の候補が無い ／ KA は 120 未満。論証上は影響しないが、指示書のレビュー観点が挙げた「空の candidates」を明示的に含めると証明の網羅が文字どおりになる。
  - **L-3 `Suggest` ／ `SuggestContext` は `NodeCapReached` を捨てる**（`setplay.go:155-180`）。`opt.MaxNodes` を設定してこの 2 つを呼ぶと、打ち切りを知る手段が無いまま一部の行だけが返る。`Options.MaxNodes` の godoc は「`SuggestContextWithStats` で分かる」と書くが、`Suggest` の godoc（「受理帯を満たす空振り組み合わせを列挙する」）には触れていない。SP へ移したとき SP 側の呼び出しが同じ罠を踏まないよう、`Suggest` の godoc に 1 行足すことを推す。
  - **L-4 `realEngineRuns` の有利調整の入力の注記**（`search_prune_test.go:125 ・136-138`）。注記は「`suggestFillerOnly` と同じ(発生 Remain+1 …)」と書くが、コードは `Startup: 1`（＝Remain 0 固定）で、画面の既定（`FILLER_REMAIN_DEFAULT = 4`）ではない。Remain 0 は API の値域内なので比べとしては正しいが、「Remain 0 で回す」と書く方が正確。
  - **L-5 `sanitize` の godoc**（`setplay.go:252-256`）は昇順整列が要る理由として「残予算を超えた時点で打ち切り」と提案内の正準順だけを挙げる。上限側の枝刈りも「末尾が最大」に依存するようになったので、その旨を 1 語足すと、将来の並びの変更で枝刈りの前提を壊す事故を防げる。

## 良かった点

- 結果を変えない理由の注記（`setplay.go:335-341`）が、指示書 §4.1 の求めどおり「下限側と対称」「切るのは行を生まない部分木だけ」「`MaxResults` の停止位置も変わらない」まで書いてあり、レビューで論証をそのまま検証できた。
- 比べのテストが空振りしないことを、テスト自身が主張している（枝刈りが効いた入力の数 ・比べの対象で上限に当たっていないこと）。破壊確認で実データの比べが行の中身の差で赤になることも示している。
- 「枝刈りだけでは終わらないキャラがある」（ジュリ ・アキ KA 300）を計測で見つけ、節数の上限が本当の歯止めであることを報告し、実データのテストでも固定した。
- 旧の入力が枝刈りで意味を失った `engineHeavyInput` を、理由を注記したうえで、主張を変えずに入力だけ替えた。
- 計測の前後を同じ実行の中で背中合わせに取り、「上限に当たったときだけ結果が変わる」ことを `totalFound` の差で示した。
- `SuggestContext` ・`Suggest` のシグネチャと `DefaultOptions` を変えず、SP ・既存の呼び出しへの影響を最小にした。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- E2E 全数（完了報告 §8.2）は別プロセスで実行中のため、本レビューでは確かめていない。
- 完了報告 §2-6 の全キャラの比べ（11,058 回）と §2.1 の上限の値ごとの計測は、スクラッチパッドの道具による記録であり、本レビューでは再現していない（常設のテストの範囲だけを回した）。

## 取り込み結果（自動トリアージ）

製造（`/implement_plan_full` Phase C）が 2026-11-12 に判断した。取り込みのコミット＝`a319df1`。

| ID | 優先度 | 採否 | 理由 ・やったこと |
|---|---|---|---|
| H-1 | 高 | **採用** | `engineNodeCap` の godoc（`service.go`）を、エンジンだけ ・既定の種別の約 2.8 秒と、`SuggestForCombo` 全体のアキ KA 300 の約 4.7 秒に分けて書き直した。上限はエンジン 1 回あたりで、1 要求の時間は「当てる技の数 × 上限」で決まる（要求全体の上限ではない）ことも足した |
| H-2 | 高 | **採用**（開発者の手番として残す） | 開発者の手動確認は製造が代われない。完了報告 §10 に確かめる 3 項目を置き、受理の前の開発者の手番として残した（`M54-01` と同じ扱い）。**不採用ではない** |
| M-1 | 中 | **採用**（記録） | 上限の形（1 回あたり）は Plan で開発者が選んだもの。全種別 ・汚連携の最悪の計測と `WriteTimeout` の件との関係を、設計伝達レポート §4 の候補として残した |
| M-2 | 中 | **採用** | Phase D で設計伝達レポートと `progress-log.md` の索引行を作った（完了報告 §12） |
| L-1 | 低 | **採用** | `TestHeavyKA_ReturnsWithinNodeCap` の注記を、主張の中心が「上限に当たるか否か」と「行が返る」であること、「節 ≤ 上限」は不変条件の歯止めとして残すこと、時間は主張しないことへ直した |
| L-2 | 低 | **採用** | 乱数の比べに、空の候補（`n = 0`）と `MaxFillers = 0`（上限なし。KA < 30 に抑える）を足した。3,000 入力すべて同一（1,408 で節が減った） |
| L-3 | 低 | **採用** | `Suggest` の godoc に「`MaxNodes` を設定しても達したことを返さない。知るなら `SuggestContextWithStats`」を足した |
| L-4 | 低 | **採用** | `realEngineRuns` の注記を「同じ形を Remain 0 で作る（画面の既定 4 ではない）」へ直した |
| L-5 | 低 | **採用** | `sanitize` の godoc に、上限枝刈りが「末尾が最大」に頼ること、並びを変えるときは前提を確かめることを足した |

- **「高」の不採用は 0 件。** 再レビューの往復は 0 回（初回の 1 回で取り込みを終えた）。
- 取り込みの後に回し直したもの＝完了報告 §8.2。
