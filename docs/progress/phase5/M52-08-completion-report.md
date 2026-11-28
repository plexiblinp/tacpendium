# M52-08 完了報告——Go の波 4：`api/setplay.(*Handler).GetSuggestions` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-08-split-api-setplay-getsuggestions.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-08-review-checklist.md` v1.0.0 |
| ブランチ ・着手基点 | `claude/m52-08` ・`fb31d38` |
| 実施 | 2026-10-16 ・製造（`/ipf M52-08`＝`implement_plan_full`） |
| 触った面 | Go の API 層（`internal/api/setplay/` だけ。prod は `handler.go` 1 ファイル） |
| コミット | 段 0＝`702261f`（テストだけ）／ 段 1＝`f865747`（prod の分割）／ Phase C 以降は §10 |

---

## 1. 要約

- **`GetSuggestions` は範囲の外に出た。** 複雑度 31 ／ 130 行が **4 ／ 17 行**になった。切り出した 7 関数のうち最大は `parseModeAndRemain` の 8 ／ 23 行と `parseBaseParams` の 8 ／ 33 行（§3.4。`parseBaseParams` は Phase C で `parseRankParams` から改名した）。
- **置き場は同じ `handler.go` の中**（§9.4-1 (b)。開発者が選んだ形）。`handler.go` は 213 行から 260 行になった（Phase C の godoc で 1 行増えた）。
- **振る舞いは変えていない。** 次の 4 つはすべて前後で差 0（§3）。
  - golden（53 行。状態 ・本文 ・サービスへ渡した引数 ・ログ）
  - `go doc -all`
  - `--dump`
  - 文字列リテラル（ただし `"invalid_query_parameter"` の出現数は減った。§3.5）
- **段 0 で `GetSuggestions` のカバレッジは 91.5% から 100% になった**（`parseIDParam` は 71.4% から 100%）。golden 単独でも 100%。
- **呼ぶ順を入れ替える破壊確認は、golden だけが拾った。** 既存のテストはすべて緑のままだった（§4）。

## 1.1 Plan の承認（§9.4 の 1 点・開発者の回答の引用）

2026-10-16、AskUserQuestion への開発者の回答（逐語）:

```
claude/ ブランチがありません（現在: detached HEAD、main 由来 fb31d38）。… claude/m52-08 を作ってよいですか（remote-ops §6.1.1 の補い方：git branch → 単一形 push → コミット毎に git branch -f）。="claude/m52-08 を作る (Recommended)"
§9.4-1: GetSuggestions から切り出す非公開の関数（クエリの解析 5 つ・エラーの写し 1 つ）をどこに置きますか。="(b) handler.go 内で切り出すだけ (Recommended)"
```

その後、ExitPlanMode で計画が承認された。計画には処遇の表の案（§2.2）と切れ目の案（§3.4）を含めていた。

**ブランチについて**: セッションは detached HEAD で始まった（`M52-04` ・`M52-05` ・`M52-06` と同じ型）。開発者の許可を得て `git branch claude/m52-08` で今の HEAD に名前を付け、コミットのたびに `git branch -f claude/m52-08 HEAD` を打った。

## 2. 段 0——安全網（§4.1・コミット `702261f`＝prod より前）

### 2.1 出力全体の golden

| ファイル | 中身 |
|---|---|
| `internal/api/setplay/handler_golden_test.go`（新規） | `TestGetSuggestionsGolden`。53 行の要求の表を `GetSuggestions` に通し、行ごとの出力を 1 つの JSON にまとめて比べる。行ごとの出力は (1) 状態コード、(2) 本文のバイト列そのまま、(3) サービスが呼ばれたか（呼ばれたなら comboID と `SuggestParams` 全体）、(4) slog の出力（時刻だけ落とす） |
| `internal/api/setplay/testdata/get_suggestions_golden.json`（新規） | 期待値（868 行）。**分割の前の実装で `TACPENDIUM_UPDATE_GOLDEN=1` で作った** |

- 表の中身は次のとおり。
  - comboId の不正 5 行（空 ・数字でない ・0 ・負 ・comboId とクエリの両方が不正）
  - **検査が複数同時に落ちる行 11 行**（`overlap_*`）。どれも最初に落ちた検査の文言だけが返る。読む順を入れ替えれば返る文言が変わる（§4-10）
  - 1 つだけ落ちる行 16 行
  - 正常系 13 行。既定値だけ ／ 全項目 ／ gap ／ filler ／ meaty で remain=-1 ／ 空要素だけの `target_types` ／ 全項目が出る本文 ／ 2 つの reason
  - サービスのエラー 8 行。404 ／ 400×2 ／ 包んだ NotFound ／ 取り消し×2（要求の ctx が取り消し済み → 499、生きている → 500）／ 取り消し済みの ctx での本当の誤り ／ 本当の誤り
- 更新は既存と同じ `TACPENDIUM_UPDATE_GOLDEN=1`（推測：M52-06 の形に合わせた）。
- `.go` には設計書の識別子を書いていない（§3.1 の `--dump` が段 0 の後でも同じ）。
- golden 単独のカバレッジ（`go test -count=1 -run '^TestGetSuggestionsGolden$' -coverprofile`）: `GetSuggestions` 100.0% ・`parseIDParam` 100.0%。

### 2.2 通っていない分岐の処遇の表

処遇: **足** = テストを足した ／ **不達** = 到達できない ／ **不要** = 足すほどでない。行番号は着手基点 `fb31d38` の `handler.go`。

| 行 | 振る舞い | 処遇 | テスト ／ 理由 |
|---|---|---|---|
| 51–53 | comboId が不正 → 400 `invalid_combo_id` | **足** | golden `combo_id_*` ／ `TestGetSuggestions_InvalidQuery_Returns400` |
| 59–61 | `n_min` が整数でない → 400 | **足** | golden `nmin_not_int` ・`overlap_nmin_*` ／ 同上 |
| 83–85 | `include_zero_damage` が真偽値でない → 400 | **足** | golden `zero_damage_not_bool` ・`overlap_zero_damage_approach` ほか ／ 同上 |
| 109–111 | `target_move_id` が整数でない、または 0 以下 → 400 | **足** | golden `target_move_not_int` ／ `_zero` ／ `_negative` ／ 同上 |
| 149–151 | `n_max` ・`g_min` ・`g_max` ・`limit` が整数でない → 400 | **足** | golden `nmax_not_int` ・`gmin_not_int` ・`gmax_not_int` ・`limit_not_int` ／ 同上（4 キーとも） |
| 205–207 | `parseIDParam` の空の param | **足** | golden `combo_id_empty` ／ 同上（パス `/api/combos//…`） |
| 209–211 | `parseIDParam` の不正値 | **足** | golden `combo_id_not_int` ・`_zero` ・`_negative` |
| `routes.go` 7–9 | `RegisterRoutes` | **不要** | 対象の関数の外で、§1.3 の範囲外。ルートの登録は E2E が通る |

- **数**: 着手基点の count=0 のブロックは 8 個（`handler.go` 7 個 ＋ `routes.go` 1 個）。段 0 の後は `routes.go` の 1 個だけが残り、上の表の **不要** の 1 行と一致する。**不達** は 0 件。
- 段 1 で到達できるようになった分岐は無い。分割の後も count=0 は `RegisterRoutes` だけだった（§3.4）。

### 2.3 段 0 で固定した怪しい振る舞い（直していない＝§1.3）

| # | 振る舞い | golden の行 |
|---|---|---|
| 1 | `target_types` が区切りや空白だけ（`,%20,`）のとき、既定に戻らず **空の集合**がサービスへ渡る。サービス側の規約では空は「結果なし」 | `target_types_only_separators` |
| 2 | サービスの `ErrInvalidRemain` を写した 400 の文言（`remain は 0 以上の整数`）は、ハンドラ自身の検査の文言（`remain は 0 以上の整数(mode=filler のとき必須)`）と違う | `err_invalid_remain` ／ `filler_remain_*` |

どちらも挙動としては筋が通る（1 は利用者が明示した値を尊重する、2 は防御の経路）ため、報告に留める。

## 3. §4.3 の前後の比較（完了条件 1〜10）

| # | 見るもの | 結果 |
|---|---|---|
| 1 | `go test -count=1 ./...` ・E2E の全数 ・凍結した golden | 緑（§6） |
| 2 | 公開の関数の名前と型 | `go doc -all` の差 0（§3.2） |
| 3 | 移したコードを指す注記 | 4 系統とも 0 件（§3.3） |
| 4 | 複雑度 ・行数 | §3.4 |
| 6 | 守られていない分岐 | 分割で新たに到達できるようになったものは無い（§2.2） |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0、かつ `--dump` の差 0（§3.1） |
| 10 | 出力全体の golden | 前後で差 0（段 1 で golden のファイルは触っていない。`git diff --stat 702261f f865747` は `handler.go` だけ） |

### 3.1 識別子の多重集合（`--dump`）

```
bash scripts/check-code-doc-refs.sh                         → EXIT=0（着手基点。NG は既知の CHANGE-008 の 2 件・ベースラインから増えていない）
bash scripts/check-code-doc-refs.sh --dump > dump-before.txt → EXIT=0 ・770 行（着手基点 fb31d38）
（段 0 の後）bash scripts/check-code-doc-refs.sh --dump | diff dump-before.txt - && echo DUMP-SAME-S0 → DUMP-SAME-S0
（段 1 の後）bash scripts/check-code-doc-refs.sh --dump | diff dump-before.txt - && echo DUMP-SAME    → DUMP-SAME
（段 1 の後）bash scripts/check-code-doc-refs.sh            → DOCREFS EXIT=0
```

移したコメントの識別子（`M47-05` ・`CHANGE-254` ・`M47-04` ・`M47-03` ・`CHANGE-253 d`）は、消さずに切り出した関数の中へ移した。新しい godoc には識別子を書いていない（§4-8）。

### 3.2 公開の API

```
go doc -all ./internal/api/setplay > godoc-before.txt   （段 1 の前・702261f）
go doc -all ./internal/api/setplay > godoc-after.txt    （段 1 の後）
diff godoc-before.txt godoc-after.txt && echo GODOC-SAME → GODOC-SAME
```

### 3.3 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 件数 |
|---|---|---|
| (1) 旧位置 | `grep -rnE "setplay/handler\.go:[0-9]+"`（`internal cmd web/src docs/design scripts` の `*.go/ts/tsx/md`） | 0 |
| (2) 前提の語 | `grep -rnE "GetSuggestions"`（`internal cmd web/src docs/design` の `*.go/ts/tsx`） | 当たりは関数の呼び出しとテスト名、フロントの `GetSuggestionsParams` 型だけ。中身の位置や手順を前提にした注記は 0 |
| (3) 素のファイル名 | `grep -rnE "handler\.go"`（`internal/api/setplay internal/service/setplay web/src/features/setplay`） | 0 |
| (4) 設計書 | `grep -rnE "api/setplay\|setplay/handler" docs/design` | 0（設計卓へ渡す `<pkg>/<file>.go` の行は無い） |

### 3.4 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

gocyclo v0.6.0（`go install github.com/fzipp/gocyclo/cmd/gocyclo@v0.6.0`、GOBIN は scratchpad。リポジトリの依存には足していない）。行数は `func` の行から最初の `^}` までの差（`M52-RESEARCH-01` §1.2 と同じ定義）。カバレッジは `go test -count=1 -coverprofile` ＋ `go tool cover -func`（パッケージのテストだけ）。

| 関数 | 着手基点 `fb31d38` | 段 0 の後 `702261f` | 段 1 の後 `f865747` |
|---|---|---|---|
| `(*Handler).GetSuggestions` | **31 ／ 130 ／ 91.5%** | 31 ／ 130 ／ 100.0% | **4 ／ 17 ／ 100.0%** |
| `parseSuggestParams`（新） | — | — | 3 ／ 14 ／ 100.0% |
| `parseBaseParams`（新。段 1 では `parseRankParams`） | — | — | 8 ／ 33 ／ 100.0% |
| `parseRefineFilters`（新） | — | — | 4 ／ 19 ／ 100.0% |
| `parseTargetMoveID`（新） | — | — | 4 ／ 9 ／ 100.0% |
| `parseModeAndRemain`（新） | — | — | 8 ／ 23 ／ 100.0% |
| `parseIntLimits`（新） | — | — | 4 ／ 20 ／ 100.0% |
| `writeSuggestError`（新） | — | — | 6 ／ 19 ／ 100.0% |
| `parseIDParam` | 4 ／ 10 ／ 71.4% | 4 ／ 10 ／ 100.0% | 4 ／ 10 ／ 100.0% |
| パッケージ合計 | 90.4% | 98.8% | 99.0% |
| `handler.go` の行数 | 213 | 213 | 259（Phase C の後 260） |

分けた後の関数はどれも「複雑度 30 超 または 150 行超」の外にある。

### 3.5 出力 ・順 ・文言が同じであることの確かめ方

- **読む順**: `parseSuggestParams` は 5 つの関数を元の順で並べた表を回す。順は `n_min` → `sort` → `target_types` → `include_zero_damage` → 絞り込み 3 つ → `target_move_id` → `mode` → `remain` → `n_max` ・`g_min` ・`g_max` ・`limit`。どこかで落ちれば、その文言で 400 を返し、サービスは呼ばない。golden の `overlap_*` 11 行が、この順を見ている。
- **文字列リテラル**: 前後の `handler.go` から `"…"` を抜き出して並べ、`diff` した。差は `"invalid_query_parameter"` の出現が 9 から 2 へ減っただけだった（レビュー 中-1 で訂正。初版は「8 から 2」と誤記していた）。
  - 理由: 解析の失敗 8 か所の 400 の組み立てを、`GetSuggestions` の 1 か所にまとめた。message には解析の関数が返した文言をそのまま入れる。
  - 文言そのもの（`n_min は整数` 等）はすべて同じ文字列で残っている。
  - golden の本文がバイトで一致していることでも確かめた。
- **コメント**: 前後の `//…` を並べて `diff` した。差は新しい godoc 8 行の追加だけで、消えた行は 0。
- **エラーの写し**: `writeSuggestError` の `switch` は、元の `switch` を中身ごと移したもの（case の順 ・条件 ・ログの msg とキーは同じ）。

## 4. 破壊確認（§4.4）

すべて `go test -count=1 ./internal/api/setplay/` で回し、壊した後は `cp` で元のファイル（`f865747` の `handler.go`）に戻した。

**(A) 呼ぶ順の入れ替え**（`parseSuggestParams` の表で `parseRankParams`〔Phase C で `parseBaseParams` へ改名〕と `parseModeAndRemain` を入れ替えた）

```
 internal/api/setplay/handler.go | 4 ++--
A EXIT=1
--- FAIL: TestGetSuggestionsGolden (0.00s)
    handler_golden_test.go:270: golden と違う行 "overlap_nmin_sort_mode_limit":
    handler_golden_test.go:270: golden と違う行 "overlap_zero_damage_approach":
    handler_golden_test.go:270: golden と違う行 "overlap_target_move_mode":
```

`--- FAIL` は 1 件（golden）だけだった。**既存のテスト（`handler_test.go` ・`handler_cancel_test.go` と、段 0 で足した 400 の表）はすべて緑のまま通った**。

**(B) 切り出した関数の中の分岐**（`parseTargetMoveID` の `id <= 0` を `id < 0` にした。`parseIDParam` の同じ形の行は触っていない）

```
-		if err != nil || id <= 0 {
+		if err != nil || id < 0 {
B EXIT=1
--- FAIL: TestGetSuggestionsGolden (0.00s)
    handler_golden_test.go:270: golden と違う行 "target_move_zero":
--- FAIL: TestGetSuggestions_InvalidQuery_Returns400 (0.00s)
    handler_test.go:369: /api/combos/5/setplay-suggestions?target_move_id=0: want 400, got 200
```

- 1 回目は `sed` が `parseIDParam` の同じ形の行まで書き換え、`combo_id_zero` も赤になった。2 つの分岐を同時に壊していたため、行を `parseTargetMoveID` の中に限ってやり直した。上はやり直した方の出力である。
- 戻した後:

```
git status --short; echo status-end
status-end                                ← 空
go test -count=1 ./internal/api/setplay/  → ok（RESTORED EXIT=0）
```

## 5. 変更の統計（`git diff --stat fb31d38`。新規のファイルが `+` だけかを読んだ）

```
 internal/api/setplay/handler.go                    | 106 ++-
 internal/api/setplay/handler_golden_test.go        | 274 +++++++
 internal/api/setplay/handler_test.go               |  38 +
 .../setplay/testdata/get_suggestions_golden.json   | 868 +++++++++++++++++++++
 4 files changed, 1256 insertions(+), 30 deletions(-)
```

（Phase A の時点の統計。Phase C 以降の差分は §10）

- 新規の 2 ファイル（`handler_golden_test.go` ・`get_suggestions_golden.json`）は `+` だけ。作る前に、同名のファイルが無いことを `ls` で確かめた。
- `handler_test.go` は末尾への追記だけ（`+38`、deletions 0）。
- deletions の 30 行はすべて `handler.go` で、段 1 で関数を切り出したことによるもの。
- 範囲（§2.1）の外の変更は 0。

## 6. テスト（段 (ii)）

出力はすべてファイルへ全量落とし、`EXIT=` と件数を数えた。基準値は、着手基点 `fb31d38` で同じコマンドを回した値。

### 6.1 基準値（着手基点 `fb31d38`）

```
make test-go-debug > base-go-debug.txt 2>&1; echo "GO-DEBUG EXIT=$?"   → GO-DEBUG EXIT=0
  ok=71 ・FAIL 行（^--- FAIL|^FAIL）=0 ・no test files=8
make test-go > base-go.txt 2>&1; echo "GO EXIT=$?"                     → GO EXIT=0
  ok=70 ・FAIL=0 ・no test files=9
make test-web > base-web.txt 2>&1; echo "WEB EXIT=$?"                  → WEB EXIT=0
  Test Files  256 passed (256) ／ Tests  3367 passed (3367)
make e2e > base-e2e.txt 2>&1; echo "E2E EXIT=$?"                       → E2E EXIT=0
  467 passed (8.0m) ・✘ 0 件
```

### 6.2 段 0 ・段 1 の対象パッケージ（`-count=1` を 3 回）

```
段 0 の後: run1 EXIT=0 PASS=25 FAIL=0 ／ run2 EXIT=0 PASS=25 FAIL=0 ／ run3 EXIT=0 PASS=25 FAIL=0
段 1 の後: run1 EXIT=0 PASS=25 FAIL=0 ／ run2 EXIT=0 PASS=25 FAIL=0 ／ run3 EXIT=0 PASS=25 FAIL=0
（go test -count=1 -v ./internal/api/setplay/ > sN-runK.txt 2>&1。PASS は ^--- PASS の数＝トップレベル 23 → 25 本）
```

### 6.3 段 (ii) の全数（Phase A の後・`f865747`）

```
make test-go-debug > after-go-debug.txt 2>&1; echo "GO-DEBUG EXIT=$?"  → GO-DEBUG EXIT=0
  ok=71 ・FAIL 行（^--- FAIL|^FAIL）=0 ・no test files=8              （基準値と一致）
make test-go > after-go.txt 2>&1; echo "GO EXIT=$?"                    → GO EXIT=0
  ok=70 ・FAIL=0 ・no test files=9                                    （基準値と一致）
go vet ./... > after-vet.txt 2>&1; echo "VET EXIT=$?"                  → VET EXIT=0（出力 0 バイト）
make test-web > after-web.txt 2>&1; echo "WEB EXIT=$?"                 → WEB EXIT=0
  Test Files  256 passed (256) ／ Tests  3367 passed (3367)           （基準値と一致）
make e2e > after-e2e.txt 2>&1; echo "E2E EXIT=$?"                      → E2E EXIT=0
  467 passed (8.0m) ・✘ 0 件                                          （基準値と一致）
```

Go の件数はパッケージ単位（`ok` の行数）である。足したテストは、同じパッケージのトップレベル 2 本（§6.2 の 23 → 25）。

### 6.4 常設の検査（リリース系の 5 本を除く 19 本・Phase A の後）

```
check-artifact-integrity EXIT=0（1 本目）
check-browser-storage-keys EXIT=0 ／ check-code-doc-refs EXIT=0 ／ check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0 ／ check-doc-inventory EXIT=0 ／ check-doc-refs EXIT=0 ／ check-enum-sync EXIT=0
check-followup-backlog EXIT=0 ／ check-go-test-count1 EXIT=0 ／ check-import-order EXIT=0
check-instruction-format EXIT=0 ／ check-md-emphasis EXIT=0 ／ check-migration-license EXIT=0
check-playbook-index EXIT=0 ／ check-progress-log-index EXIT=0 ／ check-public-snapshot EXIT=0
check-stop-discipline EXIT=0 ／ check-third-party-attribution EXIT=0
```

この表は完了報告を書く前に回した値である。完了報告を入力に取る検査を、書いた後に回し直した値は §10.3 に書く。

- **段 (i) の E2E**（`e2e-specs-for-route.sh` → `make e2e-only`）は回していない。作業中は基準値の `make e2e` が同じポートで走っていたためである。代わりに段 (ii) で E2E の全数を回した（指示書 §5 が全数を求めている）。

## 7. 判断したこと ・推測で進めた点

| # | 判断 | 理由 ・検討した案 |
|---|---|---|
| 1 | 解析の関数は `func(echo.Context, *setplaysvc.SuggestParams) error` の形に揃え、`parseSuggestParams` が表で順に回す | 案: (a) 1 つずつ `if err := …` を並べる ／ (b) 表で回す。(b) を選んだ。読む順が 1 か所に並んで見えるため。破壊確認 (A) もこの表の入れ替えで作った |
| 2 | 400 の組み立て（`invalid_query_parameter`）を `GetSuggestions` の 1 か所にまとめ、解析の関数は文言だけを `error` で返す | 8 か所の解析の失敗は、すべて同じ code と状態コードだったため（レビュー 中-1 で「7 か所」から訂正）。文言は golden の本文がバイトで一致することで確かめた（§3.5） |
| 3 | 関数の名前（推測。§9.2） | 段 1 では `parseRankParams` としたが、`target_types` ・`include_zero_damage` を表さないとの指摘（レビュー 低-1）を受け、Phase C で `parseBaseParams`（基本の条件）に改めた |
| 4 | golden に `SuggestParams` の Go の型をそのまま JSON にして載せた（推測） | 振る舞い＝サービスへ渡す引数を、フィールドの漏れなく凍結するため。代わりに、`SuggestParams` のフィールドを足したり名前を変えたりすれば、本パッケージの golden も直すことになる（§8） |
| 5 | 段 (i) の E2E の絞り込みを回さず、段 (ii) の全数で代えた | §6.4 の末尾 |

## 8. 設計伝達レポートへ渡すもの（§7.4）

- 前後の複雑度 ・行数 ・カバレッジ（§3.4）／ golden の差 0 ／ 識別子の多重集合の差 0 ／ 段 0 で固定した怪しい振る舞い 2 件（§2.3）
- 設計書の `<pkg>/<file>.go` の行: なし（§3.3 (4)）
- 横断: golden が `SuggestParams` の全フィールドを凍結している（§7-4）。並列の `M52-07`（`service/setplay`）は振る舞いを変えない前提なので影響しない見込みだが、フィールドを動かすなら本 golden が赤になる。

## 9. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE 0 ／ マイグレ 0）。
- **番号の写し先**: なし。
- **版を上げた文書の参照元**: なし（文書の版は上げていない）。
- **設計書**: 直す `<pkg>/<file>.go` の行は無い（§3.3 (4)）。golden の一覧（`SUPP-001` §5.5 等）に 1 行足すかは、設計卓の判断（設計伝達レポート §1-2）。
- **`docs-map.md` ・`code-facts.md`**: 再生成しない（指示書 §7.4・`D-979`。設計卓が行う）。
- **`progress-log.md`**: 索引行を追記した（Phase D）。

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

- fresh subagent（general-purpose。fork ではない）がレビューし、`docs/progress/m52-08-review.md` を作った。
- 指摘は **高 1 ・中 1 ・低 4**、確認事項 2。チェックリスト §6 の重大は 0。
- レビュー側でも最重要ゲート 4 つを再現している。
  - 段 0 の時点の golden が緑
  - `go doc -all` の差 0
  - コメント行の突き合わせ
  - 別の組（`parseRefineFilters` ↔ `parseTargetMoveID`）の入れ替えで golden が赤

### 10.2 Phase C（取り込み・自動トリアージ）

| 指摘 | 採否 | 対応 |
|---|---|---|
| 高-1 `parseIntLimits` のコメントが `n_max` を落としている（着手基点からの失効。移したブロックの中） | 採用 | 4 キーに直した（`628362c`） |
| 中-1 本報告 §3.5 ・§7-2 の数（9 → 2 ・8 か所） | 採用 | 実測を確かめて直した |
| 低-1 `parseRankParams` の名前 | 採用 | `parseBaseParams` に改めた（`628362c`） |
| 低-2 golden の注記の寿命 | 採用 | 「初版の期待値は…」に直した（`628362c`） |
| 低-3 error を包まない旨 | 採用 | `parseSuggestParams` の godoc に 1 行足した（`628362c`） |
| 低-4 §6 の節番号の飛び | 採用 | 振り直した |

- 「高」の不採用は **0 件**。再レビューの往復は 0 回（上限 2）。採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」にも書いた。
- 取り込み後の確認:

```
go test -count=1 -v ./internal/api/setplay/（3 回）  → run1〜3 EXIT=0 ・PASS=25 ・FAIL=0
git diff --stat -- internal/api/setplay/testdata      → 空（golden は不変）
go doc -all ./internal/api/setplay | diff godoc-before.txt - && echo GODOC-SAME → GODOC-SAME
bash scripts/check-code-doc-refs.sh --dump | diff dump-before.txt - && echo DUMP-SAME → DUMP-SAME（着手基点の値と比べた。レビュー Q-2）
bash scripts/check-code-doc-refs.sh                   → DOCREFS EXIT=0
gocyclo: parseModeAndRemain 8 ・parseBaseParams 8 ・writeSuggestError 6 ・GetSuggestions 4（以下略）
```

- **段 (ii)（Phase C の取り込みの後・`628362c`＝本サブの段 (ii) の記録はこれ）**:

```
make test-go-debug > c-go-debug.txt 2>&1; echo "GO-DEBUG EXIT=$?"  → GO-DEBUG EXIT=0
  ok=71 ・FAIL 行（^--- FAIL|^FAIL）=0 ・no test files=8              （基準値と一致）
make test-go > c-go.txt 2>&1; echo "GO EXIT=$?"                    → GO EXIT=0
  ok=70 ・FAIL=0 ・no test files=9                                    （基準値と一致）
go vet ./... > c-vet.txt 2>&1; echo "VET EXIT=$?"                  → VET EXIT=0（出力 0 バイト）
make test-web > c-web.txt 2>&1; echo "WEB EXIT=$?"                 → WEB EXIT=0
  Test Files  256 passed (256) ／ Tests  3367 passed (3367)           （基準値と一致）
make e2e > c-e2e.txt 2>&1; echo "E2E EXIT=$?"                      → E2E EXIT=0
  467 passed (8.4m) ・✘ 0 件                                          （基準値と一致）
```

### 10.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾へ、索引行（`### M52-08: …`）を追記した。
- 設計伝達レポート `docs/handover/design-reports/20261016-m52-08-design-exceptions.md` を作った。
- `followup-backlog.md` ・`docs/design/` は編集していない。
- 完了報告 ・レビュー報告 ・設計伝達レポートを書き終えた後に、常設の検査を回し直した結果:

```
check-artifact-integrity EXIT=0（1 本目）
check-browser-storage-keys EXIT=0 ／ check-code-doc-refs EXIT=0 ／ check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0 ／ check-doc-inventory EXIT=0 ／ check-doc-refs EXIT=0 ／ check-enum-sync EXIT=0
check-followup-backlog EXIT=0 ／ check-go-test-count1 EXIT=0 ／ check-import-order EXIT=0
check-instruction-format EXIT=0 ／ check-md-emphasis EXIT=0 ／ check-migration-license EXIT=0
check-playbook-index EXIT=0 ／ check-progress-log-index EXIT=0（「検査した 192 件すべてが progress-log に現れる」）
check-public-snapshot EXIT=0 ／ check-stop-discipline EXIT=0 ／ check-third-party-attribution EXIT=0
bash scripts/check-md-emphasis.sh docs/progress/M52-08-completion-report.md docs/progress/m52-08-review.md → EXIT=0 ・検出 0 行
```

- この結果を貼る編集は、上の検査の入力（完了報告）を変える。そこで、貼った後に、完了報告を入力に取る 3 本（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory`）と、ファイル指定の `check-md-emphasis` をもう一度回した。結果はコミットの直前の値として、コミットメッセージに書く。

### 10.4 開発者の手動 E2E（2026-10-17・remote-ops §1-2）

開発者の回答（逐語）:

```
問題なし。main版確認は既定で一致したので残りは省略しました
```

- PC で `claude/m52-08` を取り込み、「セットプレイ自動提案」で次を確かめた。結果は問題なし。
  - 有利フレームありのコンボ: 既定 ／ 並び順と持続の位置の最大 ／ 汚連携 ／ 有利調整（残り ・KA 以上の文言）／ 絞り込み 3 つ ／ 特定の技から探す ／ 中断
  - 有利フレームが未入力 ・負のコンボの文言
- `main` との見比べ（任意の手順）は、既定の条件だけで行い、一致した。残りの条件の見比べは省略した。
