# 設計伝達レポート（例外レポート） — `M52-07`（Go の波 3：セットプレイの自動提案 `setplay.SuggestForCombo` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-16。`/ipf M52-07` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-07-split-setplay-suggestforcombo.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/ipf-m52-07-k6p2cu`**（push 済み）。着手基点 `fb31d38`。段 0 `abd4878` ・そのまま移す `e119736` ・切り出し `f49ae69` ・golden の追加 `4fb283f` ・取り込み `89f7558` ＋ docs |
| 関連 | 完了報告 `docs/progress/M52-07-completion-report.md` ／ レビュー `docs/progress/m52-07-review.md` |
| レビュー集計 | 高 1 / 中 3 / 低 3 ＝ 全 7 件。採用 5（うち中-3 は §4 の原稿で）/ 不採用 2（低-2 ・低-3）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 ／ マイグレ 0 本 ／ 新規依存 0（`gocyclo` は scratchpad の `GOBIN` だけ）／ prod の差分は `internal/service/setplay/` の 2 ファイル。範囲の外はコメント ・マーカーだけ（§1-3）／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | 変更なし（提案の行 ・順 ・印 ・件数 ・誤りの文言は前後で同一。§5） |
| Plan の承認 | 2026-10-16。§9.4-1 は **(a) 新しいファイルへ移す**（開発者が「なぜ移す方が推奨か」の説明を求めた後に選択） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §4-1**（最初の golden は呼ぶ順の入れ替えを素通りした。golden も「入れ替えで赤になる入力」を実測で探さないと穴が残る）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 分割後の形（`internal/service/setplay/suggest_for_combo.go`・新規）

`SuggestForCombo`（17 行目）は次の順に呼ぶだけになった。

`findComboForSuggest`（読み取り ・未検出 ・KA NULL）→ `checkSuggestPreconditions`（負 KA ・モードの既定 ・filler の Remain）→ `loadSuggestMaterial`（候補 → 派生 → キャラ code の順に読み、繋ぎの単位まで作る。取り消しの probe もここで作る）→ filler なら `suggestFillerOnly`（`service.go` に残る・不変）→ `suggestTargets`（当てる技のループ。受理帯は `targetOptions`）→ `refineProposals` → `rank` → totalFound → `limitProposals` → `markAlreadyAdopted`

| | 前 | 後 |
|---|---|---|
| `SuggestForCombo` の複雑度 ／ 行数 | 33 ／ 159 | **8 ／ 44** |
| 切り出した 6 関数の最大 | — | `suggestTargets` 12 ／ 43（行数の最大は `loadSuggestMaterial` 53） |
| カバレッジ | 87.6% | 本体と 6 関数すべて 100.0%（パッケージ 92.3% → 95.3%） |
| `service.go` の行数 | 1,196 | 1,034（`suggest_for_combo.go` は 254 行） |

- golden の差 **0** ／ 識別子の多重集合（`--dump`）の差 **0** ／ `go doc -all` の差 **0** ／ 既存のコメントは 1 行も消えていない（移しただけ）。
- **設計書の `<pkg>/<file>.go` の行**: `docs/design/` に `setplay/service.go` ・`SuggestForCombo` を指す行は **0**。直す行は無い。

### §1-2 常設の golden（新しい安全網）

- `setplay/suggest_for_combo_golden_test.go` に `TestSuggestForComboGolden` を足した。fixture は 1 つ（技 15 行 ・派生 2 行）で、設定は 45 通り。期待値は `testdata/suggest_for_combo_golden.json`（34,831 行）。
- 比べるものは次のとおり。
  - 提案の全フィールドと、非公開の `sortName` ・`recipeHash` ・`withoutParentsHash`
  - `Truncated` ・`TotalFound` ・`Reason` ・誤りの文言
  - 読み取りの順
  - **重複判定を呼んだ順**
- **⇒ 今後、提案の規則 ・並び ・絞り込み ・打ち切り ・誤りの文言を意図して変えるサブでは、この golden が赤になる。** 期待値の更新は `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/service/setplay/ -run TestSuggestForComboGolden`。更新したら差分を読むこと。
- 未到達だった 11 ブロックは、golden と分岐のテスト 5 本（`suggest_for_combo_branches_test.go`。取り消しの 4 か所 ・エンジンの誤りの読み飛ばし）ですべて通した。

### §1-3 範囲の外で直したもの（§2.3 の注記の追随）

| ファイル | 直したもの |
|---|---|
| `internal/api/setplay/handler_cancel_test.go:54` | コメントの `service.go の形` → `suggest_for_combo.go の形` |
| `web/src/features/setplay/components/SetplayLimitationNotice.tsx:16` | 制約の実装の在りかに `suggest_for_combo.go` を足した |
| `web/src/locales/ja.json` ・`en.json` の 999 行目 `_marker` | 「打ち切り(…service.go)」に `suggest_for_combo.go` を足した（レビュー 高-1） |

- `_marker` は JSON の値であり、文字としてはコメントではない。画面に出ない開発者向けのマーカーなので、§2.3 の「注記の追随」に当たると製造が判断した。
- ⇒ 「ロケールの `_marker` は §2.3 の例外条項に含まれる」とするかは設計卓の判断。含めないなら差し戻し（1 行ずつ戻すだけ）。
- **並列の注意**: `handler_cancel_test.go` は `M52-08`（`api/setplay`）と同じパッケージにある。直したのはコメント 1 行だが、マージの順によっては衝突しうる。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| §9.4-1（置き場） | **(a) 新しいファイル `suggest_for_combo.go`**。開発者は先に「なぜ移す方が推奨か」を尋ね、得失の説明（「そのまま移す」と「切り出す」のコミットを分ける手当てを含む）の後に選んだ |

### 3-2 推測で進めた点（指示書 §9.2）

- 関数の名前 ・材料の構造体 `suggestMaterial` ・golden の fixture ・設定 ・出力の形（JSON）。
- 材料は構造体 1 つで渡した。`suggestFillerOnly` へは元と同じ個別の引数で渡した（範囲の外の関数の型を変えない）。
- `M19-LIMITATION-NOTICE (f)` は受理帯の差し替えの本体（`targetOptions`）の中へ、`(g)` は順の規則なので呼び出し側に置いた。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 （申し送り・登録は任意）golden も「入れ替えで赤になる入力」を実測で選ぶ

- **何が起きたか**: 最初の golden（KA 40 以下の 43 通り）は、`refineProposals` と `rank` の呼ぶ順の入れ替えで**緑のまま**だった（完了報告 §4）。
- **原因**: 仕上げ（隣り合いの並べ替え）は行の `sortName` を変えるので、rank を先に掛けると並びが崩れる。ただし崩れが出るのは、手数 ・Σ繋ぎまで同じ行が並ぶ大きさの KA（この fixture では 50 以上）だけである。
- **どう塞いだか**:
  - 一時のプローブ（コミットしていない）で、入れ替えの前後の出力を fixture × KA × モード × 並びで比べ、差が出る組を探した。
  - 見つかった KA 50 の 2 通りを足し、期待値は基点の `service.go` を一時的に戻して生成した。
  - 足した後は golden だけが赤になる（既存のテストはすべて緑のまま）。
- **割付の候補**: 指示書テンプレートの段 0（§4-10 の写し）に、次を足す。
  - 「golden を置いたら、段 1 の前に呼ぶ順の入れ替えを試し、素通りするなら入力を足す」
  - 「差が出る入力は、入れ替えの前後の出力を比べて実測で探す」
  - 足すかは設計卓の判断。次の `api/setplay`（`M52-08`）・`punishfinder` の波で効く。
- 新規登録は不要と考える（申し送りだけ）。

### §4-2 （followup の原稿・新規登録）`setplay-service-go-144-stale-line-refs`

- **何が起きるか**: `service.go:144` を指す注記が 4 件ある。指す先の `moveTargetType` は今は 170 行目にある。
  - 失効は基点で既にあった（当時 171 行目）。本サブの import の削除で、さらに 1 行ずれた。
  - 読む人は、行番号の先に違う関数を見る。
- **根拠**: `internal/service/setplay/service_test.go:348,382,400` ・`internal/infra/migration/migrate_m3503_test.go:37`（レビュー 中-3）。
- **割付の候補**: 次に `internal/service/setplay/` を触るサブで、行番号を関数名 `moveTargetType` で指す形に直す（コメントだけ）。本サブは範囲の外（§1.3）なので直していない。
- **新規登録**。

### §4-3 （followup の原稿・新規登録）`setplay-filler-only-limit-dup`

- **何が起きるか**: 件数で切る処理（既定 200 ・上限 3000 に丸める ・切る）が、`limitProposals`（`suggest_for_combo.go:243`）と `suggestFillerOnly`（`service.go` の中の 9 行）の 2 か所にある。片方だけ直すと、モードによって切り方が食い違う。
- **根拠**: レビュー 低-2。
- **割付の候補**: `suggestFillerOnly` を触るサブで `limitProposals` を呼ぶ形にする。振る舞いは同じなので、golden の差 0 で確かめられる。
- **新規登録**。

### §4-4 レビュー低指摘の繰越

- 低-2: 不採用（本サブでは）。§4-3 の原稿にした。
- 低-3（`(g)` の注記の位置）: 不採用。`(g)` は「ランキングの後に切る」という順の規則なので、順を決める呼び出し側に置くのが合う。レビューも「今の位置で妥当」としている。
- 「高」の不採用は 0 件（開発者確認は不要だった）。

### §4-5 停止時記録の原稿

なし（往復 0 回で、未解消の指摘なし）。

## §5 参考（触れていない＝不変の証跡）

- 段 (ii)（取り込みの後）: 完了報告 §6.2（Go debug ・Go ・vet ・Vitest ・E2E。着手前の基準値 ok 71 ／ 256 files 3,367 tests ／ 467 passed と比べる）。
- `internal/service/setplay/` の外の prod の差分 0（§1-3 のコメント ・マーカーを除く）／ 公開の API（`go doc -all`）の差分 0 ／ `--dump` の差分 0（完了報告 §3）。
- `e119736`（そのまま移す）で移した 160 行は、基点の 323〜482 行と差 0（完了報告 §2.3）。
- 既存のテストの期待値は変えていない（既存のテストファイルの差分は `handler_cancel_test.go` のコメント 1 行だけ）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

なし（振る舞いを変えていない。設計書に直す行も無い）。

## §7 教訓（retrospective 行き）

※ 親は本節を読まなくてよい（設計担当が `retrospective-log` へバッチ反映する）。

- **出力全体の golden を置いても、呼ぶ順の入れ替えが素通りすることがある。** 入れ替えで出力が変わるのは、段が同じ行に重なり、かつ並びのキーが同点になる入力だけである（本サブでは KA 50 以上）。⇒ golden を置いたら段 1 の前に入れ替えを試す。素通りしたら、入れ替えの前後の出力を広い入力で比べて差が出る組を探し、golden に足す。
- **golden に「依存の呼び出しの順」（読み取り ・重複判定のハッシュの列）を入れると、「切る → 印を立てる」のような戻り値に出にくい順も凍結できる。**
- **新しいファイルへ移すときは「そのまま移す」と「切り出す」を別のコミットにし、移した本文を `diff` で差 0 と示す。** レビューが段 1 を 2 段に分けて読める。
- **期待値を足すときも、分ける前の実装で作る。** 分けた後に golden を足す場合は、基点のファイルを一時的に戻して生成し、戻した後に `git status` で確かめる。
