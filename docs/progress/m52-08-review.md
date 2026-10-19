# M52-08 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M52-08-split-api-setplay-getsuggestions.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-08-review-checklist.md` v1.0.0 |
| 対象差分 | 着手基点 `fb31d38` → HEAD `2941cac`（段 0＝`702261f` ／ 段 1＝`f865747` ／ 完了報告＝`2941cac`） |
| レビュー日 | 2026-10-16 |
| 担当 | 品質レビュー（コードは変更していない。実験は scratchpad の一時ディレクトリだけで行った） |

## 総評

最重要ゲート 4 つ（golden の差 0 と、その期待値が分割前の実装で作られていること ／ 公開 API 不変 ／ 識別子の多重集合不変 ／ 呼ぶ順の入れ替えで赤）は、すべて独自に再現して確かめた。段 0（テストだけ）と段 1（prod だけ）のコミットは分かれている。分割は 400 の組み立てを 1 か所へ集めただけで、文言・順・ログ・状態コードはバイト単位で同じである。golden の `overlap_*` 行は、隣り合う解析関数のどの 2 つの組についても順序の入れ替えを拾う作りになっている。重大（§6）は 0 件。指摘は、移したブロックに残っていた失効コメント 1 件（較正規則に従い「高」）と、完了報告の数の誤り 1 件（中）が主なものである。

## 設計準拠性レビュー結果

### §1 段 0

| 項目 | 評価 | 所見 |
|---|---|---|
| 通っていない分岐の一覧と処遇の表が全件か ／「到達できない」の理由が事実と合うか | ◎ | 着手基点の archive（`git archive fb31d38`）でカバレッジを取り直した。`count=0` のブロックは `handler.go` に 7 個（51–53 ・59–61 ・83–85 ・109–111 ・149–151 ・205–207 ・209–211）、`routes.go` に 1 個（7–9）。完了報告 §2.2 の表の 8 行と完全に一致する。「不達」は 0 件なので、抜き取りの対象は無い。「不要」の 1 件（`RegisterRoutes`）は対象関数の外であり、理由も事実と合う。`GetSuggestions` 91.5% と `parseIDParam` 71.4%、パッケージ 90.4% も報告どおり |
| golden の入力に、複数の段の結果が同じ行に重なるものがあるか | ◎ | `overlap_*` が 11 行ある。隣り合う解析関数の境目がすべて覆われている（Rank↔Refine＝`overlap_zero_damage_approach` ／ Refine↔TargetMove＝`overlap_chain_target_move` ／ TargetMove↔Mode＝`overlap_target_move_mode` ／ Mode↔IntLimits＝`overlap_mode_nmax` ・`overlap_filler_no_remain_limit`）。comboId とクエリの順は `combo_id_bad_and_query_bad` が見ている。独自の破壊確認として、報告の (A) とは別の組（`parseRefineFilters` ↔ `parseTargetMoveID`）を一時ディレクトリで入れ替えた。結果は `TestGetSuggestionsGolden` が `overlap_chain_target_move` で FAIL（EXIT=1） |
| 期待値が変える前の実装で作られているか | ◎ | `git diff --stat fb31d38 702261f` に `handler.go` が無い（テストの 3 ファイルだけで、1180 insertions ・0 deletions）。`git archive 702261f` を一時ディレクトリへ展開し、分割前の `handler.go` のまま `go test -count=1 ./internal/api/setplay/` を回して `ok`（S0 EXIT=0）。段 1 のコミット（`f865747`）は `handler.go` だけを触り、golden のファイルは不変 |

### §2 段 1

| 項目 | 評価 | 所見 |
|---|---|---|
| 出力 ・順 ・エラーとログの文言が前後で同じか | ◎ | 前後の `handler.go` から文字列リテラルを抜き出して `uniq -c` で比べた。差は `"invalid_query_parameter"` の出現数だけだった。文言は 8 か所すべてが `errors.New(...)` へ同じ文字列で移っている（`p.key + " は真偽値"` ・`p.key + " は整数"` の連結の形も同じ）。`writeSuggestError` は元の `switch` を case の順・条件・ログの msg とキーごと移したもの。golden（本文のバイト列 ・slog）が HEAD で緑であることも 3 回確かめた |
| 公開の関数の名前と型が同じか | ◎ | 着手基点と HEAD の `go doc -all ./internal/api/setplay` を `diff` して差 0（GODOC-SAME） |
| 分けた後の各関数が範囲から外れるか | ◎ | gocyclo v0.6.0 と「func の行から最初の `^}` までの差」で数え直した。結果は完了報告 §3.4 と全行一致した（`GetSuggestions` 4/17 ・`parseRankParams` 8/33 ・`parseModeAndRemain` 8/23 ・`writeSuggestError` 6/19 ・`parseIntLimits` 4/20 ・`parseRefineFilters` 4/19 ・`parseSuggestParams` 3/14 ・`parseTargetMoveID` 4/9）。カバレッジは全関数 100%、パッケージ 99.0%（未到達は `RegisterRoutes` だけ） |
| 新しい godoc に識別子が無いか ／ 識別子を含む既存コメントを消していないか | ◎ | 前後の `//…` を並べ替えて `diff` した。差は新しい godoc 8 行の追加だけで、消えた行は 0。新しい godoc に `M…` ・`CHANGE-…` ・`D-…` 等は無い。`M47-05・CHANGE-254` ・`M47-04` ・`M47-03・CHANGE-253 d` は切り出した関数の中へそのまま移っている。`check-code-doc-refs.sh` は HEAD で EXIT=0（NG は既知の `CHANGE-008` だけ）。なお `--dump` の前後比較は、着手基点の archive が git リポジトリでないため再現できなかった（スクリプトが「git リポジトリ内で実行してください」で止まる）。上のコメントの diff で代えた。報告の DUMP-SAME と矛盾する材料は無い |
| 失効した記述が残っていないか | △ | 高-1 を参照（`parseIntLimits` 内のコメント） |

### §3 破壊確認 ・全数 ・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 呼ぶ順の入れ替えと、切り出した関数の中の分岐の破壊確認 ／ 戻した後の `git status --short` | ◎ | 完了報告 §4 に (A)（`parseRankParams` ↔ `parseModeAndRemain`）と (B)（`parseTargetMoveID` の `id <= 0` → `< 0`）の出力がある。戻した後の `git status --short` が空であることも貼られている。(A) で既存テストが全部緑のままだったことも書かれており、§4-10 の趣旨（golden だけが拾う）を示している。(B) の 1 回目で `sed` が `parseIDParam` まで書き換えたことを正直に書き、やり直している点も良い |
| 段 (ii) の全数（Go ・debug タグ ・Vitest ・E2E）が出力で貼られ、件数が基準値 ＋ 足した本数か | ○ | `docs/process/rules-work-map.md` §1.1 の API の行（E2E 全数＝回す）と §2.2 に照らした。`make test-go-debug` ・`make test-go` ・`make test-web` ・`make e2e` ・`go vet` ・常設の検査 19 本の全部に、`EXIT=` と失敗件数（`FAIL=0` ／ `✘ 0`）が基準値と並べて貼られている。段 (ii) は満たしている。ただし Go の件数はパッケージ単位（ok=71 → 71）である。足した 2 本はパッケージ内のトップレベル数（23 → 25、§6.3）で別に示されている。報告の節番号が §6.1 → §6.3 と飛んでいる（低-4） |
| 差分が §2.1 の範囲に収まるか | ◎ | `git diff --stat fb31d38` は `internal/api/setplay/` の 4 ファイルと完了報告だけ。新規の 2 ファイル（`handler_golden_test.go` ・`testdata/get_suggestions_golden.json`）は `+` だけで、deletions は無い（E-225）。`handler_test.go` も +38 ・-0。deletions の 30 行はすべて `handler.go`。`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/package.json` への差分は空 |
| Plan の承認（§9.4）の引用 ／ progress-log の索引行 ／ `followup-backlog.md` ・`docs/design/` を編集していないか | ○ | §1.1 に AskUserQuestion の回答が逐語で引用されている（(b) handler.go 内）。実装も (b) で、Plan のとおり。`followup-backlog.md` ・`docs/design/` は不変。`progress-log.md` にはまだ M52-08 の行が無い。これは Phase D（§10）で追記する予定のものと読み、指摘にはしない（確認事項 Q-1） |

### §6 重大の判定基準との照合

該当なし（出力・順・文言の変化なし ／ golden あり、分割前の実装で作成 ／ 公開 API 不変 ／ 識別子コメントの削除なし ／ 呼ぶ順の破壊確認あり、赤 ／ 範囲外の prod 変更なし ／ 依存・設計書・backlog・スキーマの変更なし ／ Plan どおり (b)）。

## 設計準拠性以外の指摘事項

1. **失効コメント（移したブロック内）**: `internal/api/setplay/handler.go` の `parseIntLimits` の中のコメントが、ループの実際のキーと合っていない。コメントは `// g_min / g_max / limit: 整数のみ検査し、範囲丸めはサービス側(絞り込み設定＝不正入力ではない)。` だが、ループは `n_max` ・`g_min` ・`g_max` ・`limit` の 4 キーを回す。`n_max` は後から加わったときに注記が追随しなかったものと見られ、着手基点から存在する。ただし本サブはこのブロックを移し、直上に「持続番号の上限 ・gap の範囲 ・返却件数の上限を読む」という 4 キー版の godoc を足した。そのため、同じ関数の中で godoc と本文コメントの対象が食い違う状態になった。
2. **完了報告の数の誤り**: 完了報告 §3.5 は「`"invalid_query_parameter"` の出現が 8 から 2 へ減った」「7 か所の 400 の組み立てを…1 か所にまとめた」と書き、§7-2 も「7 か所の解析の失敗」と書いている。実測は **9 → 2**、まとめた解析の失敗は **8 か所**（着手基点の 60 ・71 ・84 ・101 ・110 ・124 ・132 ・150 の 8 行と、サービスのエラーの写しの 162 行で計 9。HEAD は 57 行と 211 行の 2）。報告 §1 の要約は数を書いていないため正しい。誤りは §3.5 と §7-2 にある。
3. **命名**: `parseRankParams` は `n_min` ・`sort` に加えて `target_types` ・`include_zero_damage`（対象の選び方）も読む。「Rank」はこの後ろの 2 つを表さない。報告 §7-3 は「推測」として理由を書いている（§9.2 の範囲。軽微）。
4. **golden の注記の寿命**: `handler_golden_test.go` 冒頭の「期待値は分割の前の実装で作った。」は今は正しい。しかし、振る舞いを意図して変えて `TACPENDIUM_UPDATE_GOLDEN=1` で作り直した瞬間に偽になる。手順はファイル自身が案内している。
5. **golden が `SuggestParams` を Go のフィールド名で凍結している**: `SuggestParams` に json タグが無いため、golden には `"NMin"` 等の PascalCase で載る。テスト用の記録であり API DTO ではないので、`AGENTS.md` §4 の camelCase 規約の対象外と判断する。ただし、並列の `M52-07` や将来の変更がフィールド名を変えると、このパッケージの golden が赤になる。報告 §8 がこれを横断事項として明記しており、扱いは適切。
6. **エラー値を利用者向けの文言として運ぶ形**: 解析関数の `error` の `.Error()` が、そのまま 400 の message になる。`AGENTS.md` §4「エラーは必ず wrap する」に従って将来だれかが `fmt.Errorf("parse rank: %w", err)` と包むと、API の文言が変わる（golden が拾うので壊れたまま出荷はされない）。`parseSuggestParams` の godoc に「呼び手は文言をそのまま 400 の message にする」とあるので、意図は読める。
7. セキュリティ ・依存 ・ログの出し方（`slog.ErrorContext` の位置と属性）に変化は無い。`go vet` は報告どおり出力 0。テストの `slog.SetDefault` の差し替えは `defer` で戻しており、パッケージ内に `t.Parallel` は無いので競合しない。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - **高-1** `internal/api/setplay/handler.go` の `parseIntLimits` 内のコメント `// g_min / g_max / limit: 整数のみ検査し…` を、ループの実際のキー（`n_max` を含む 4 つ）に合わせて直す。例: `// n_max / g_min / g_max / limit: 整数のみ検査し、範囲丸めはサービス側(…)。` 失効の発生は着手基点より前だが、本サブで移したブロックの中にあり、直上の新しい godoc とも食い違っている。コメントだけの変更で、識別子を含まないので `--dump` は動かず、golden にも影響しない。較正規則（失効した記述＝「高」）に従って高に置く。
- 中（M53着手と並行可）:
  - **中-1** 完了報告 §3.5 と §7-2 の数を実測に直す（`invalid_query_parameter` は 9 → 2、まとめた解析の失敗は 8 か所）。この報告は設計伝達レポート §1 の源泉になるため、誤った数が受理の記録へ写る前に直す。
- 低（将来対応）:
  - **低-1** `parseRankParams` の名前を、読むもの（並べ方と対象の選び方）を表す名前へ改めることを検討する。ゲート上の問題ではない。
  - **低-2** golden の冒頭注記を、作り直しで偽にならない書き方にする。例: 「最初の期待値は分割の前の実装（コミット 702261f）で作った」。
  - **低-3** 解析関数の godoc（または `parseSuggestParams` の godoc）に「返す error を包まない（文言がそのまま応答に出る）」と一言足す。
  - **低-4** 完了報告 §6 の節番号が §6.1 → §6.3 と飛んでいる（§6.2 が無い）。

## 良かった点

- golden の 1 行の出力に「本文のバイト列 ・状態 ・サービスが呼ばれたか ・渡した引数全体 ・ログ」を全部載せている。出力全体の凍結として隙が無い。サービスが呼ばれなかったことまで固定しているので、早期 return の順序の誤りも拾える。
- `overlap_*` の入力を、解析関数の境目ごとに漏れなく置いている。破壊確認 (A) で「既存テストは全部緑のまま、golden だけが赤」を示したことは、§4-10 の教訓（`M52-06`）をそのまま検証の形にしたもの。
- 解析関数を表で並べ、読む順を 1 か所に見える形にした（§7-1）。順序が振る舞いを決めることを `parseSuggestParams` の godoc に書いている点も良い。
- 取り消しの 2 つの場合（要求の ctx が取り消し済み → 499 ／ 生きている → 500）と、取り消し済みの ctx での本当の誤りまで golden に入れている。`writeSuggestError` の条件の結合（`&&`）を両側から固定している。
- 破壊確認 (B) で `sed` が別の関数まで書き換えた失敗を隠さず報告し、範囲を絞ってやり直している。新規ファイルが `+` だけであることを `ls` で事前に確かめた記録もある（E-225）。
- 処遇の表の行番号と件数が、着手基点のカバレッジの `count=0` のブロックと 1 対 1 で一致しており、検証可能な形で書かれている。

## 確認事項

- **Q-1**（チェックリスト §3 ／ 完了報告 §10）: `docs/progress/progress-log.md` への M52-08 の索引行が HEAD 時点でまだ無い。Phase D で追記する予定と理解したが、追記後に `bash scripts/check-progress-log-index.sh` を回し直した値を §10 に貼ること。
- **Q-2**: `--dump` の前後比較は、着手基点の archive が git の外のためレビュー側では再現できなかった。不明: 完了報告 §3.1 の DUMP-SAME はレビュー側でバイト比較できていない。コメント行の diff（消えた行 0 ・足した行は識別子なし）で代替確認した。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー側で実行したもの: `go test -count=1 ./internal/api/setplay/`（HEAD で 3 回 ok）／ 段 0 の archive での golden（ok）／ 着手基点の archive でのカバレッジ ／ gocyclo ・行数 ・`go tool cover -func` ／ `go doc -all` の前後比較 ／ `check-code-doc-refs.sh`（HEAD・EXIT=0）／ 順序入れ替えの独自の破壊確認 1 本（一時ディレクトリ）。E2E ・Vitest ・Go 全数は回していない（完了報告の貼り付けで判定）。リポジトリの作業ツリーは変更していない（`git status --short` は空）。

## 取り込み結果（自動トリアージ）

製造が Phase C で記入（2026-10-16）。取り込みのコミットは `628362c`（コードとテスト）と、完了報告の訂正を載せた docs のコミット。

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 `parseIntLimits` のコメントが `n_max` を落としている | **採用** | `// n_max / g_min / g_max / limit: …` に直した。識別子を含まないので `--dump` は動かない（`DUMP-SAME` を確かめた） |
| 中-1 完了報告の数（9 → 2 ・8 か所） | **採用** | 実測（`git show fb31d38:… \| grep -c` → 9、HEAD → 2）を確かめ、§3.5 ・§7-2 を直した |
| 低-1 `parseRankParams` の名前 | **採用** | `parseBaseParams` に改めた（基本の条件＝持続番号の下限 ・並べ替え ・対象の種別 ・ダメージ 0）。完了報告の破壊確認 (A) は旧名で行った記録として残し、改名を注記した |
| 低-2 golden の注記の寿命 | **採用** | 「初版の期待値は、分割の前の実装で作った(作り直したら、その時点の実装が期待値になる)」に直した。コミットのハッシュはコードに書かなかった（完了報告 §2.1 に `702261f` がある） |
| 低-3 error を包まない旨 | **採用** | `parseSuggestParams` の godoc に 1 行足した |
| 低-4 §6 の節番号の飛び | **採用** | 完了報告 §6 の節番号を振り直した |
| Q-1 progress-log の索引行 | 対応 | Phase D で追記し、追記後に検査を回し直した値を完了報告 §10 に貼る |
| Q-2 `--dump` の再現 | 対応 | 製造側で、取り込み後にも着手基点の `dump-before.txt` との `diff` が `DUMP-SAME` であることを確かめた（完了報告 §10.2） |

- 「高」の不採用は **0 件**。再レビューの往復は 0 回（上限 2）。
- 取り込み後: `go test -count=1 -v ./internal/api/setplay/` を 3 回 → 3 回とも EXIT=0 ・PASS=25 ・FAIL=0。golden のファイルは不変（`git diff --stat -- internal/api/setplay/testdata` は空）。`go doc -all` は `GODOC-SAME`、`check-code-doc-refs.sh` は EXIT=0。
