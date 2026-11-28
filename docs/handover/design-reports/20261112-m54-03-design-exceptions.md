# 設計伝達レポート（例外レポート） — `M54-03`（セットプレイ提案の探索に上限側の枝刈りと節数の上限を足す）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-12。`/ipf M54-03` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M54-03-setplay-search-upper-prune.md` v1.0.0 |
| 実装コミット | ブランチ `claude/sharp-brahmagupta-fgtvc9`（push 済み）。着手基点 `45f7d3d`。エンジン ・サービス ・API `52abc24` → テスト `2f9c52e` → 画面 ・ロケール `c7ac6f8` → 取り込み `a319df1` |
| 関連 | 完了報告 `docs/progress/M54-03-completion-report.md` ／ レビュー `docs/progress/m54-03-review.md` ／ 監査 `docs/audits/20261110-independent-app-audit.md` §3 F-02 |
| レビュー集計 | 高 2 / 中 2 / 低 5 ＝ 全 9 件。採用 9（うち H-2 は記録のみ＝開発者の手動確認 ／ M-1 は記録のみ＝本書 §4-2）/ 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| 開発者の手動確認（§7.1-4） | 2026-11-12 実施・問題なし（開発者の回答「確認した。問題なし。」。項目 1 ・3 は自動テストと計測でも裏付け済み＝完了報告 §10） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `migrations/` ・`docs/design/` ・`followup-backlog.md` ・`go.mod` ・`web/package.json` の差分 0 |
| Plan の承認（§9.4） | 2026-11-12。§9.4-1＝「1回 2,000万節（推奨）」（エンジン 1 回あたり）／ §9.4-2＝「理由を1つ足す（推奨）」。**撤退条件 1 ・2 はどちらも当たらなかった**（監査の 1 行の前提は HEAD で成り立つ ／ 全 32 キャラの比べでエンジン 11,058 回すべて同一） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-2（`truncatedReason` ＝ API の追加）と §4-1（SP へ移すときの対応）。§6 の CHANGE（`DES-002` の提案の API ・`DES-005` §5.6 項目 12 (3)）の材料である。**
- **★新しい事実＝枝刈りだけでは終わらないキャラがある**（ジュリ KA 300 は枝刈りありでも 1 技 26 億節 ・約 22 秒）。**⇒ 本当の歯止めは節数の上限である**（§1-3）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 上限側の枝刈り（`internal/service/setplay/setplay.go` の `searchDepth`）

- 条件＝`remaining − candidates[len−1].TotalFrames × depth > band` なら、その部分木を展開しない（監査の 1 行と同じ。下限側の枝刈りの直後に対称に置いた）。
- **結果を変えない理由**: 候補は全体フレームの昇順（`sanitize`）なので末尾がどの範囲でも最大。1 手は最大でも末尾の分しか `remaining` を減らさないため、残り `depth` 手の葉の `remaining` は必ず `remaining − 最大×depth` 以上。それが `band` を超えるなら葉はすべて受理帯の外＝行を 1 つも含まない部分木だけを切る。訪問順は変わらないため、行の集合も順も（`MaxResults` で止まる位置も）変わらない。
- 証拠: 全 32 キャラ × 3 モード × KA {0〜200 の 8 点}でエンジン 11,058 回すべて同一（完了報告 §2-6）。常設のテスト＝`TestUpperPrune_SameResults_Synthetic`（乱数 3,000 入力。空の候補 ・MaxFillers 0 ・負の Lo の帯を含む）・`_RealData`（エンジン 714 回）・`_EndToEnd`。
- ⇒ **`DES-003` §3.4（提案の探索の意味論）に、枝刈りが 2 つ（下限 ・上限）であることと、どちらも結果を変えないことを明文化してほしい**（今は「枝刈り」とだけ書かれている箇所があれば）。

### §1-2 打ち切りの理由 `truncatedReason`（API の追加 ・`internal/api/setplay/dto.go`）

`GET /api/combos/:comboId/setplay-suggestions` の応答に **`truncatedReason`（`omitempty`）** を足した。**後方互換**（既存のキー ・型 ・意味は不変）。

応答の実 DTO（`json.MarshalIndent(toResponse(…))` の出力）:

```json
{
  "items": [],
  "truncated": true,
  "totalFound": 92846,
  "truncatedReason": "search_limit"
}
```

```json
{
  "items": [],
  "truncated": true,
  "totalFound": 25466
}
```

- **値域**: `"search_limit"` だけ（Go `TruncatedReasonSearchLimit` ／ フロント `TRUNCATED_REASON_SEARCH_LIMIT`）。
- **いつ付くか**: 探索の節数の上限（`engineNodeCap`）に、**どれか 1 つでも**当てる技（または有利調整のエンジン 1 回）が到達したとき。このとき `truncated` も必ず `true`。
- **★持たせなかった分岐**: 他の上限（`engineSafetyCap` ・`maxChainUnits` ・`maxChainLen`）だけに到達したときは **キーを出さない**（`truncated: true` だけ）。複数の理由を並べる形（配列）にはしていない。節数の上限と件数の上限の両方に当たったときは `search_limit` が付く。
- **エラー契約**: 変更なし（新しいエラーは無い。上限に当たっても 200 で、それまでに見つかった行を返す）。
- **母集団**: 上限に当たった技の行は「上限までに見つかった分」（探索順の先頭部分＝`TestMaxNodes_Boundary`）。当たらなかった技の行は今までどおり全部。
- ⇒ **`DES-002` §4.2 の提案の API の行に `truncatedReason` と上の値域 ・付く条件を足し、「`truncated` は安全上限 3 つ」を 4 つへ直してほしい。**

### §1-3 節数の上限 `engineNodeCap`（`internal/service/setplay/service.go`）

- **値 20,000,000 節、エンジン 1 回（当てる技 1 つ ／ 有利調整は 1 回）あたり**（開発者の決定）。1 節＝`searchDepth` の 1 呼び出し。
- 根拠（全 32 キャラ × 3 モード ・既定の当てる技の種別）: KA ≤ 150 の 1 技の最大は 3,457,387 節（キャミィ KA 150）で、**KA 120 ・150 の 192 要求で 0 回到達**。KA 200〜1000 の 1 要求の最悪＝エンジンだけで 2.83 秒、`SuggestForCombo` 全体ではアキ KA 300 で 4.7 秒。
- 計測の前後（同じセッション ・`SuggestForCombo` 全体）:

| 入力 | 前（枝刈りなし ・上限なし） | 後 |
|---|---|---|
| リュウ KA 150 | 1.50 s | 1.27 s（`totalFound` 同一） |
| リュウ KA 200 | 6.48 s | 1.86 s（`totalFound` 同一） |
| リュウ KA 250 ・300 ・600 | 60 s で締め切り（未完） | 2.36 s ・2.22 s ・2.84 s |
| ジュリ KA 300 | 34.5 s（`totalFound` 97,884） | 2.80 s（`totalFound` 92,846 ・`search_limit`） |
| アキ KA 300 | 60 s で締め切り（未完） | 4.67 s（`search_limit`） |

- **エンジンの公開の形**: `Options.MaxNodes`（0 以下＝上限なし。`DefaultOptions` は設定しない）／ `SearchStats{Nodes, NodeCapReached}` ／ `SuggestContextWithStats`。**`Suggest` ・`SuggestContext` のシグネチャは不変**（上限に達したことは返さない＝godoc に明記）。
- ⇒ **`DES-002`（または `SUPP-001` の提案の上限の節）に、安全上限が 4 つになったこと（`engineNodeCap` の値 ・単位 ・1 回あたりであること）を足してほしい。**

### §1-4 画面の文言（`DES-005` §5.6 項目 12 (3)）

- `truncatedReason === "search_limit"` のときだけ、打ち切りの行（`data-testid="setplay-truncated"`）の文言を **`setplay.truncatedSearchLimit`** に替える。他の打ち切りは今の `setplay.truncated` のまま。
- ja ＝「計算の量が上限に達したため、一部だけを表示しています。条件を絞ってください」／ en ＝ "The search reached its computation limit, so only part of the results is shown. Please narrow the conditions" ／ ko ・zh-Hans ・zh-Hant も足した（`web/src/locales/*.json`）。
- ⇒ **`DES-005` §5.6 項目 12 (3) の「打ち切りの表示は安全上限 3 つのどれかに届いたときに出る」を 4 つへ直し、節数の上限のときは文言が替わることを足してほしい。**

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 問い | 開発者の回答 |
|---|---|
| §9.4-1 節数の上限の値 | 1回 2,000万節（推奨）＝エンジン 1 回あたり |
| §9.4-2 打ち切りの見せ方 | 理由を1つ足す（推奨）＝`truncatedReason` ＋ 新しい文言 |

### 3-2 推測で進めた点（指示書 §9.2 の範囲）

- 名前: `upperPruneEnabled`（テストだけが切り替える var）・`SearchStats` ・`SuggestContextWithStats` ・`engineNodeCap` ・`TruncatedReasonSearchLimit` ・`truncatedSearchLimit`。
- **`cancel_test.go` の重い入力を差し替えた**: 旧の入力（3 ・4 ・5 ・7 の 4 技 ・KA 80）は受理される行を 1 つも持たず、上限側の枝刈りが探索をほぼ空にするため、「再帰の内側で取り消しを確かめる」テストが成り立たなくなった。受理される行を実際に持つ入力（3〜14 の 12 技）へ替えた。主張は不変（完了報告 §6）。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 `tacpendium-setplay`（SP）へ移すときの対応（公開版のリリースの後 ・SP 側の手番）

- **バイト同一が崩れるファイル**（`docs/progress/M54-RESEARCH-01-report.md` §4 C-1 の表でバイト同一だった 5 つのうち 2 つ）: **`setplay.go`**（枝刈り ・`MaxNodes` ・`SearchStats` ・`SuggestContextWithStats`）・**`suggest_for_combo_branches_test.go`**（`runEngine` の差し替えの形）。`refine.go` ・`cancel.go` ・`setplay_test.go` は不変。`cancel_test.go` も変えた（重い入力の差し替え）。
- **SP の `service.go` ・`suggest_for_combo.go` は本体と既に違う**ため、そのまま写せない。SP 側で要るのは: (a) `setplay.go` を取り込む（`SuggestContext` のシグネチャは不変なので、これだけならコンパイルは通り、**枝刈りだけが効く**＝結果は不変）／ (b) 上限まで入れるなら、SP の `runEngine` を `SuggestContextWithStats` の形にし、`opt.MaxNodes = engineNodeCap` を渡して `TruncatedReason` を返す（本体の `suggestTargets` ・`suggestFillerOnly` と同じ 4 行ずつ）。SP の画面（Worker）にも理由の文言が要る。
- **`engine/conformance_test.go`（5,376 条件の突き合わせ）への影響**: 結果は節数の上限に当たらない限り不変。**ただし片方だけが上限を持つ状態で、上限に当たる条件（KA ≥ 200 前後の一部のキャラ）を突き合わせると不一致になる**。条件の KA の範囲を設計卓で確かめてほしい（本体側では調べていない＝要確認）。
- **`scripts/upstream-oracle/standalone_oracle_test.go.txt`**: 本体のコピーで回す照合。本体の公開関数は増えただけで消えていないため、壊れない見込み（要確認＝本サブでは回していない）。
- **リリースノートの原稿**: 「セットプレイ提案: 有利フレームが大きいコンボ（200 を超える等）でも、提案が数秒で返るようになりました。計算の量が多すぎるときは途中で打ち切り、『計算の量が上限に達したため、一部だけを表示しています』と表示します。普段の有利フレームの提案の結果は変わりません。」

### §4-2 followup の原稿

- **既存行の更新**: `audit-f02-setplay-search-no-upper-prune` → **解決**（本サブ。上限側の枝刈り ＋ 節数の上限 ＋ `truncatedReason`。VAL-C10 は開発者の決定どおり今のまま）。
- **新規の候補 1**（レビュー M-1）: スラッグ `setplay-request-time-scales-with-target-count` ／ 何が起きるか＝上限はエンジン 1 回あたりのため、1 要求の時間は「当てる技の数 × 上限」で頭打ちになるだけで、要求全体の上限は無い。当てる技の種別を全部選んだ汚連携（技の数が最も多い）の最悪は計測していない ／ 根拠＝`internal/service/setplay/suggest_for_combo.go` の `suggestTargets`（技ごとに `opt.MaxNodes = engineNodeCap`）・完了報告 §2.1 ／ 割付の候補＝followup `audit-hypotheses-to-confirm`（`WriteTimeout` がハンドラを止めない件）と一緒に見る ／ 新規登録。
- **新規の候補 2**: スラッグ `combo-editor-golden-flaky-under-load` ／ 何が起きるか＝`web/src/features/combo/components/ComboEditor.golden.test.tsx > punish-dash-lead-drive-impact` が、`make test-web` の全数の 1 回目で赤（保存の要求が 1 つ多く記録された）。同ファイルの単独 3 回 ・全数の 2 回目はすべて緑 ／ 根拠＝完了報告 §8（本サブは `web/src/features/combo` に触れていない）／ 割付の候補＝フロントのテストの安定化をまとめる手番 ／ 新規登録。

### §4-3 レビュー低指摘の繰越

なし（低 5 件はすべて取り込んだ）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 45f7d3d -- migrations/ docs/design/ go.mod go.sum web/package.json` は空。
- `git diff --stat 45f7d3d -- '*testdata*'` は空（常設の golden 3 つ＝`TestSuggestForComboGolden` ・API の golden ・画面の `setplay-suggestion-section.golden.json` は期待を更新せず緑）。
- VAL-C10（`internal/service/validation/combo.go`）は不変。
- `refine.go` ・`cancel.go` ・`setplay_test.go`（SP とバイト同一の 3 つ）は不変。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] **`DES-002` §4.2** 提案の API の行: `truncatedReason`（`omitempty` ・値域 `search_limit` ・付く条件 ・付かない条件）を足す ／ 「`truncated` は安全上限 3 つのどれかに届いたとき true」を 4 つ（＋`engineNodeCap` 20,000,000 節 ・エンジン 1 回あたり）へ直す（本書 §1-2 ・§1-3）。
- [ ] **`DES-005` §5.6 項目 12 (3)**: 打ち切りの表示を「安全上限 4 つ」へ直し、節数の上限のときは文言が「計算の量が上限に達したため、一部だけを表示しています。条件を絞ってください」になることを足す（本書 §1-4）。
- [ ] **`DES-003` §3.4**（必要なら）: 探索の枝刈りが下限 ・上限の 2 つで、どちらも結果を変えないこと（本書 §1-1）。
- [ ] マイグレの新規作成は無い。
- 番号は起票時に registry で採番する。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **「結果を変えない」最適化は、探索の量を数えるテストを壊しうる。** 枝刈りは正しく働くほど「無駄な探索が起きること」を前提にしたテスト（本件は取り消しの確認回数）を空振りさせる。⇒ 探索を減らす変更では、探索の量を主張するテストを先に `grep`（`calls` ・`checks` ・節の数）で洗い、入力が「受理される行を実際に持つか」を確かめる。
- **監査の「1 行で直る」は、計測したキャラの範囲でしか言えない。** リュウで 0.1 秒になった枝刈りが、ジュリ ・アキでは 20 秒〜1 分を残した。⇒ 性能の是正は、まず全キャラ × 全モードで「直した後」の最悪を測ってから、上限の要否を決める。
