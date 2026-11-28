# 設計伝達レポート（例外レポート） — `M52-08`（Go の波 4：提案の API のハンドラ `setplay.(*Handler).GetSuggestions` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-16。`/ipf M52-08` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-08-split-api-setplay-getsuggestions.md` v1.0.0 |
| 実装コミット | ブランチ **`claude/m52-08`**（push 済み。**detached HEAD で起動したため `git branch` で名前を付けた**＝§4-2）。着手基点 `fb31d38`。段 0 `702261f` ・分割 `f865747` ・取り込み `628362c` ＋ docs |
| 関連 | 完了報告 `docs/progress/M52-08-completion-report.md` ／ レビュー `docs/progress/m52-08-review.md` |
| レビュー集計 | 高 1 ・中 1 ・低 4 ＝ 全 6 件。採用 6 ・不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 0 ／ マイグレ 0 本 ／ 新規依存 0（`gocyclo` は scratchpad の `GOBIN` だけ）／ prod の差分は `internal/api/setplay/handler.go` だけ ／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| API・画面 | 変更なし（状態 ・本文 ・文言 ・サービスへ渡す引数 ・ログは前後で同じ。§5） |
| 手動 E2E | 2026-10-17 ・開発者 ・**問題なし**。`main` との見比べは既定の条件だけで行い、一致した（完了報告 §10.4） |
| Plan の承認 | 2026-10-16。§9.4-1 は **(b) `handler.go` の中で切り出すだけ**（設計卓の推しと同じ） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §4-1**。golden が `SuggestParams` の全フィールドを凍結しているため、並列の `M52-07` との関係に注意が要る。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 分割後の形（`internal/api/setplay/handler.go`）

`GetSuggestions` の流れは次のとおり。

1. `parseIDParam`
2. `parseSuggestParams`。ここで次の 5 つを順に呼び、最初の失敗の文言で 400（`invalid_query_parameter`）を返す。
   - `parseBaseParams`（`n_min` ・`sort` ・`target_types` ・`include_zero_damage`）
   - `parseRefineFilters`（絞り込み 3 つ）
   - `parseTargetMoveID`
   - `parseModeAndRemain`
   - `parseIntLimits`（`n_max` ・`g_min` ・`g_max` ・`limit`）
3. サービス
4. 失敗なら `writeSuggestError`、成功なら 200

| | 前 | 後 |
|---|---|---|
| `GetSuggestions` の複雑度 ／ 行数 ／ カバレッジ | 31 ／ 130 ／ 91.5% | **4 ／ 17 ／ 100.0%** |
| 切り出した 7 関数の最大 | — | `parseModeAndRemain` 8 ／ 23 ・`parseBaseParams` 8 ／ 33（どれも 100.0%） |
| パッケージのカバレッジ | 90.4% | 99.0% |
| `handler.go` の行数 | 213 | 260 |

- **差はすべて 0**。比べたのは次の 4 つ。
  - golden（53 行）
  - 識別子の多重集合（`--dump`。着手基点と、段 0 ・段 1 ・取り込みの後の 3 時点）
  - `go doc -all`
  - 文字列リテラル（差は `"invalid_query_parameter"` の出現数 9 → 2 だけ。8 か所の 400 の組み立てを 1 か所にまとめたため）
- **設計書の `<pkg>/<file>.go` の行**: `docs/design/` に `api/setplay` ・`setplay/handler` を指す行は **0**。直す行は無い。

### §1-2 常設の golden（新しい安全網）

- `internal/api/setplay/handler_golden_test.go` の `TestGetSuggestionsGolden` を足した。期待値は `testdata/get_suggestions_golden.json`（初版は分割の前の実装で作った）。
- 53 行の要求の表について、行ごとに次をまとめて比べる。
  - (1) 状態コード
  - (2) 本文のバイト列
  - (3) サービスが呼ばれたか（呼ばれたなら comboID と `SuggestParams` 全体）
  - (4) slog の出力（時刻を除く）
- **⇒ 今後、提案の API のクエリ ・文言 ・エラーの写しを意図して変えるサブ（CHANGE を伴うもの）では、この golden が赤になる。** 期待値の更新は `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/api/setplay/ -run TestGetSuggestionsGolden`。
- `SUPP-001` §5.5 等の golden の一覧に 1 行足すかは、設計卓の判断（`M52-06` §1-2 と同じ）。

### §1-3 段 0 で固定した怪しい振る舞い（直していない）

| # | 振る舞い |
|---|---|
| 1 | `target_types` が区切りや空白だけ（`,%20,`）のとき、既定に戻らず**空の集合**がサービスへ渡る。サービス側の規約では空は「結果なし」（golden `target_types_only_separators`） |
| 2 | サービスの `ErrInvalidRemain` を写した 400 の文言（`remain は 0 以上の整数`）は、ハンドラ自身の検査の文言（`…(mode=filler のとき必須)`）と違う（golden `err_invalid_remain`） |

どちらも筋は通る（1 は明示した値を尊重する、2 は防御の経路）。直すかは設計卓の判断で、製造は followup の登録を求めない。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 確定 |
|---|---|
| §9.4-1（置き場） | **(b) `handler.go` の中で切り出すだけ** |
| ブランチ | 開発者の許可を得て `git branch claude/m52-08`（§4-2） |

### 3-2 推測で進めた点（指示書 §9.2）

- 関数の名前 ・形。解析の関数は `func(echo.Context, *SuggestParams) error` に揃え、`parseSuggestParams` が表で順に回す。読む順を 1 か所で見せるためである。
- 400 の組み立てを 1 か所にまとめ、解析の関数は文言だけを `error` で返す。`error` は包まないこと（包むと文言が応答に出る）を godoc に書いた（レビュー 低-3）。
- golden の入力の行と出力の形（JSON）。`SuggestParams` は Go の型をそのまま JSON にして載せた（§4-1）。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 （申し送り）golden が `SuggestParams` の全フィールドを凍結している

- golden の「サービスへ渡した引数」は、`setplaysvc.SuggestParams` を Go のフィールド名で JSON にしたものである（json タグが無いため `NMin` 等）。
- **⇒ `service/setplay` で `SuggestParams` のフィールドを足す ・名前を変えるサブは、本パッケージの golden も直すことになる。** 並列の `M52-07`（`service/setplay.SuggestForCombo`）は振る舞いを変えない前提なので、影響しない見込みである。マージの順が前後しても衝突はしない（本サブは `internal/api/setplay/` だけを触る）。
- 新規登録は不要と考える（申し送りだけ）。

### §4-2 （既存の候補の追加の観測）`session-started-on-main-without-claude-branch`

- 本セッションも **detached HEAD**（`HEAD detached from refs/heads/main`）で起動した（`M52-04` ・`M52-05` ・`M52-06` ・`M43-09` に続く）。
- 製造 CLI の入口の確認（`git branch --show-current` が空）で検出した。開発者に聞いてから、remote-ops §6.1.1 の補い方（`git branch` → コミットのたびに `git branch -f`）で進めた。手順書のとおりに機能した。

### §4-3 レビュー低指摘の繰越

なし（低 4 件はすべて採用した）。

### §4-4 停止時記録の原稿

なし（往復 0 回で未解消の指摘なし）。

## §5 参考（触れていない＝不変の証跡）

- 段 (ii)（Phase C の後）は着手前の基準値と一致した（完了報告 §10.2）。
  - Go `make test-go-debug`: ok 71 ・FAIL 0
  - Vitest: 256 files ／ 3367
  - E2E: 467 passed
- `internal/api/setplay/` の外の prod の差分 0 ／ 公開の API（`go doc -all`）の差分 0 ／ `--dump` の差分 0（完了報告 §3）。
- 既存のテストは 1 行も変えていない（`handler_test.go` は末尾への追記だけ）。
- 開発者の手動 E2E（2026-10-17）は問題なし。`main` との見比べは既定の条件だけで一致した（完了報告 §10.4）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

なし（振る舞いを変えていない。設計書に直す行も無い）。

## §7 教訓（retrospective 行き）

※ 親は本節を読まなくてよい（設計担当が `retrospective-log` へバッチ反映する）。

- **入力を検査する関数でも、§4-10（出力全体の golden ＋ 重なる入力 ＋ 呼ぶ順の入れ替え）は効く。** 検査が複数同時に落ちる入力では、最初に落ちた検査の文言だけが返る。呼ぶ順を入れ替えると、既存のテストはすべて緑のままで、golden だけが赤になった（`M52-06` の「結果を積む関数」と同じ型）。
- **破壊確認を `sed` で作ると、同じ形の行を複数書き換えることがある。** 本サブでは `id <= 0` が `parseIDParam` にもあり、1 回目は 2 つの分岐を同時に壊した。⇒ 行を関数の中に限って書き換え、`git diff` で 1 行だけ変わったことを確かめてから回す。
- **移すブロックの中の既存コメントも、移す手番で読む。** `n_max` を落としたコメントは着手基点からあったが、新しい godoc の隣に並んだことでレビューに見つかった（高-1）。
