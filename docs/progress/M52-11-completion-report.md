# M52-11 完了報告——Go の波 6：`api/combo.(*Handler).List` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-11-split-api-combo-list.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-11-review-checklist.md` v1.0.0 |
| ブランチ ・着手基点 | `claude/m52-11`（detached HEAD で始まったため、開発者の許可を得て `git branch claude/m52-11` で名を付けた＝remote-ops §6.1.1）・`010d439` |
| 実施 | 2026-11-04 ・製造（`/ipf M52-11`＝`implement_plan_full`） |
| 触った面 | Go の API 層（`internal/api/combo/` だけ） |
| コミット | 段 0＝`ffdd77a`（テストだけ）／ 段 1a＝`f33e0f9`（逐語の移動）／ 段 1b＝`a3de31e`（分割）／ 注記の追随＝`fe18fc1`（`doc.go` のコメント）／ Phase C 以降は §10 |

---

## 1. 要約

- **`List` は範囲の外に出た。** 複雑度と行数は 41 ／ 193 から **6 ／ 36** になった。切り出した 8 関数のうち最大は `parseListKeyFilters` で、11 ／ 55 である（§3.4）。
- **置き場は新しいファイル `internal/api/combo/list_handler.go`**（§9.4-1 (a)。開発者が選んだ形）。`handler.go` は 695 行から 495 行に、`list_handler.go` は 276 行になった。
- **振る舞いは変えていない。** 次の 4 つは前後で差 0 である（§3）。
  - golden（54 行。状態 ・本文 ・サービスを呼んだ順 ・渡した `ListFilter` ・ログ）
  - `--dump`（識別子の多重集合）
  - `List` の文字列リテラル 63 個
  - `go doc -all`（公開の関数と型。差はパッケージ注記の 1 行だけで、§3.2 に書いた）
- **段 0 でパッケージのテストによる `List` のカバレッジは 77.2% から 100% になった。** golden 単独でも 100% である。
- **破壊確認の 2 本はどちらも golden が赤にした**（§4）。

## 1.1 Plan の承認（§9.4 の 1 点・開発者の回答の引用）

開発者は最初に「過去のマイルストーンとの比較ではなく、将来のことを考えてどちらがいいか評価して、教えてください。それを聞いて判断します」と答えた。そこで製造は将来の観点で評価して (a) を推した。理由は 3 つある。

- `List` は絞り込みを足すたびに触られてきた（M19-06・M27-03・M28-02a・M29-02・M37-07）。
- パッケージには、エンドポイントごとにファイルを分ける既存の型がある。
- 移しておけば、将来の競合と、後でもう一度移す手間を避けられる。

これを受けた開発者の回答は次のとおり（逐語）。

> **(a) list_handler.go (Recommended)**——List と切り出した関数を新ファイルへ。段 1 を「純粋な移動」→「分割」の 2 コミットに分ける

その後、Plan（`ExitPlanMode`）が承認された。

---

## 2. 段 0——安全網（§4.1・コミット `ffdd77a`＝prod より前）

### 2.0 §3.3-2 今の数と、RESEARCH の後に手を入れたサブ（Phase C で足した＝レビュー 中-2）

- **今の数（`010d439`）**: 複雑度 41 ／ 193 行 ／ 関数のカバレッジ 77.2%（パッケージ 78.9%）。RESEARCH の時点（基準 `90765f7`）の値と同じである。
- **`M43-16` ・`M52-09` が変えたもの**: `List` の範囲（`handler.go` の 238〜431 行）に、どちらの痕跡も無い（`M43-16` の注記は `materialize_handler.go:73` にあるだけ）。ただし浅いクローンのため `90765f7` 以降の履歴は辿れない。⇒ 範囲の数が変わっていないことで、`List` には効いていないと判断した。
- **`GET /api/combos` を投げる既存テスト**: 今も 16 本である（`handler_test.go` 15 ・`m28_02a_handler_test.go` 1。段 0 の golden は含めない）。数えたコマンドは次のとおり。

```bash
grep -nE '"/api/combos(\?[^"]*)?"' internal/api/combo/*_test.go | grep -v list_golden | grep -v MethodPost
```

### 2.1 出力全体の golden

- `internal/api/combo/list_golden_test.go` の `TestListGolden` ・`internal/api/combo/testdata/list_golden.json`（54 行）。形は `TestGetSuggestionsGolden`（`M52-08`）に倣った。
- 経路は本物に近づけた。`echo.New()` に `mw.UserContext(usertest.Resolver{Default: 7})` と `RegisterRoutes` を通し、`ServeHTTP` で要求を投げる。偽物は既存の `mockService` と `mockSetupService` を再利用した。`ListSetupsByComboIDs` だけは、埋め込んだ型で上書きして呼ばれた順と ID を記録する。
- 1 行ごとに記録するもの: 状態 ・本文 ・呼んだ順（`List` ／ `ListSetupsByComboIDs` ／ `Count`）・List と Count に渡した `ListFilter` 全体 ・一括取得に渡した ID ・ログ（時刻を落とした slog）。
- 入力は 5 群に分けた。
  - 利用者（2 行）: 428 と、428 に不正なクエリが重なる行。
  - 1 つだけ落ちる（12 行）
  - 複数が同時に落ちる（11 行）: 隣り合う検査の組 8 つ ・全部 ・離れた組 ・ページの不正との重なり。
  - 正常系（19 行）
  - 後段（10 行）
    - 一覧の失敗
    - セットプレイの有無 ・nil の map ・取得の失敗
    - 総数の失敗
    - Total > Count
    - セットプレイと総数の両方が失敗する行（警告 2 行の順を見る）
- **期待値は分ける前の実装（`010d439` の `handler.go`）で作った。**
  - 生成した後、`setup_tech_type` の正常値を `back` と書いて 400 になっていたことに気づいた（正しい値は `back_tech` ・`neutral_tech`）。そこで入力を直して作り直した。このときも prod は触っていない。
  - `-count=1` で 3 回とも緑だった（パッケージ全体も 3 回とも EXIT=0）。
- **呼ぶ順の入れ替え（M-263）を、段 1 の前に分ける前の実装で試した。** 3 通りとも素通りしなかったため、入力は足していない。試した後に `handler.go` を元に戻し、`git status --short` で戻ったことを確かめた（未追跡の段 0 のファイル 2 つだけが残った）。

| 入れ替え | 結果 | 赤になった行 |
|---|---|---|
| `character_id` ⇄ `is_draft` | EXIT=1 | `overlap_character_is_draft` ・`overlap_all` |
| `starter_meaty` ⇄ `affected_by_game_update` | EXIT=1 | `overlap_meaty_affected` |
| 総数をセットプレイの一括取得より先に呼ぶ | EXIT=1 | `items_with_setups` ・`items_setups_nil_map` ・`items_setups_error` ・`setups_and_count_errors` |

### 2.2 通っていない分岐の処遇の表（全件）

対象は `010d439` の `go tool cover`（パッケージのテストだけ）で未実行だった `List` のブロックである。

| 行（`010d439` の `handler.go`） | 分岐 | 処遇 | 足した golden の行 |
|---|---|---|---|
| 241-243 | 利用者が決まらない（428） | 足した | `no_user` ・`no_user_and_bad_query` |
| 248-250 | `character_id` が整数でない | 足した | `character_id_not_int` ほか |
| 312-317 | `starter_meaty` の正常 ・不正 | 足した | `starter_meaty_not_bool` ・`starter_meaty_false` ・`all_filters` |
| 354-356 | `include_deleted=true` | 足した | `include_deleted` ・`only_deleted_false_include_true` |
| 364-367 | `offset` の正常 ・不正 | 足した | `limit_offset_*` |
| 372-375 | 一覧の失敗（500） | 足した | `list_error` |
| 379-389 | セットプレイの一括取得（成功 ・失敗） | 足した | `items_with_setups` ・`items_setups_error` |
| 396-410 | セットプレイの写し | 足した | `items_with_setups` |
| 420-423 | 総数の失敗 | 足した | `count_error` ・`setups_and_count_errors` |

到達できない分岐と、足すほどでない分岐はない。段 0 の後、パッケージのテストによる `List` のカバレッジは 100.0% である。

### 2.3 段 0 で固定した怪しい振る舞い（直していない＝§1.3）

1. **`limit` と `offset` の不正値は黙って無視される。負の値は素通りする**（`limit_offset_not_int` ・`limit_offset_negative`）。他の絞り込みは 400 を返す。
2. **`only_deleted` と `include_deleted` は小文字の `"true"` だけを見る**（`only_deleted_upper`）。`TRUE` や `1` は指定が無いものとして扱われる。他の真偽値は `ParseBool` で読む。
3. **`character_id` は 0 と負の値を通す。`tag_ids` は負の値を通す**（`character_id_zero_and_negative_tag` ・`character_id_negative`）。`starter_move_id` はこれらを弾く。この非対称は `M27-03` のコメントが意図として書いている。
4. **エラーコードが `invalid_query` と `invalid_query_param` の 2 系統に割れている。** 既知の followup `combos-query-error-code-split` の射程である。
5. **`position` ・`hit_type` ・`opponent_stance` は値域を見ない**（`situation_raw_strings`）。`sort` ・`order` も値域を見ずに素通しする（`sort_order_raw`。値域はリポジトリ層のホワイトリストが見る）。

---

## 3. §4.3 の前後の比較（完了条件 1〜10）

| # | 見るもの | 結果 |
|---|---|---|
| 1 | `go test -count=1 ./...` ・debug タグ ・E2E の全数 ・golden | §6（Phase C で埋める欄を含む） |
| 2 | 公開の関数の名前と型 | 同じ（§3.2） |
| 3 | 移したコードを指す注記 | 4 系統で走査した（§3.3） |
| 4 | 複雑度 ・行数 | §3.4 |
| 5 | トランザクション | 持たない（ハンドラはサービスを呼ぶだけ）。該当しない |
| 6 | 守られていない分岐 | §2.2 のとおり、すべて足した |
| 7 | 識別子 | `check-code-doc-refs.sh` は EXIT=0。`--dump` は前後で同じ（§3.1） |
| 10 | golden | 段 1a と段 1b の後で差 0（書き換えていない） |

### 3.1 識別子の多重集合（`--dump`）

```text
before: 814 行  md5 2b93f13c8a37851fabb44f6f72a89d90（010d439）
after : 814 行  md5 2b93f13c8a37851fabb44f6f72a89d90（a3de31e ・fe18fc1 の後も同じ）
diff  : 差なし
```

切り出した関数の godoc には識別子を書いていない（§4-8）。既存のコメント（`M48-05` ・`M27-03` ・`P4M-022` ・`DES-002` ・`M37-07` ・`FR702` ・`M28-02a` ・`M19-06` ・`M29-02`）は、消さずに切り出した先へ一緒に移した。

### 3.2 公開の API

`go doc -all ./internal/api/combo` を `010d439` と `fe18fc1` で比べた。差はパッケージ注記の 1 行だけである。関数 ・型 ・メソッドの宣言はすべて同じ。

```text
5c5
< エンドポイント一覧と DTO は handler.go / dto.go / routes.go を参照。
---
> エンドポイント一覧と DTO は handler.go ・*_handler.go / dto.go / routes.go を参照。
```

### 3.3 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 件数 | 処置 |
|---|---|---|---|
| (1) 旧位置 `combo/handler.go(:行)` | `internal` ・`cmd` ・`web/src` ・`web/e2e` ・`scripts` ・`docs/design` ・`code-facts.md` ・`architecture-patterns.md` の `*.go` ・`*.ts(x)` ・`*.sh` ・`*.md` | 1 | `web/e2e/m24-13-draft-requires-recipe.spec.ts:210`。指しているのは Create の `warnings`（`CheckTrashDuplicate`）で、`handler.go` に残っている。直さない |
| (2) 前提の語（`(*Handler).List` を指す語） | `internal` ・`cmd` の Go | 0 | — |
| (3) 素の `handler.go` の前後に一覧 ・絞り込みの語がある行 | `internal/api/combo` ・`service/combo` ・`repository/combo` ・`web/src` | 1 | `internal/api/combo/doc.go:3` の「エンドポイント一覧と DTO は handler.go …」を「handler.go ・*_handler.go …」に直した（`fe18fc1`。コメントだけ） |
| (4) `docs/design` の `api/combo/<file>.go` | `docs/design` | 0 | 設計卓へ渡す行は無い |

### 3.4 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

複雑度は `gocyclo` v0.6.0 で数えた（scratchpad に入れた。リポジトリの依存には足していない）。行数は RESEARCH と同じ awk（開始行から次の `^}` までの差）で数えた。

| 関数 | 複雑度 | 行数 | カバレッジ（パッケージのテスト） |
|---|---|---|---|
| `(*Handler).List`（前・`handler.go:238`） | 41 | 193 | 77.2% |
| `(*Handler).List`（後・`list_handler.go:22`） | **6** | **36** | 100.0% |
| `parseListKeyFilters` | 11 | 55 | 100.0% |
| `parseListSituationFilters` | 8 | 33 | 100.0% |
| `parseListSetupFilters` | 7 | 24 | 100.0% |
| `parseListScopeAndPaging`（段 1b の名は `parseListPaging`。Phase C で改名＝レビュー 低-2） | 7 | 18 | 100.0% |
| `apiErrorPtr` | 1 | 2 | 100.0% |
| `(*Handler).loadListSetups` | 5 | 16 | 100.0% |
| `toListItems` | 5 | 26 | 100.0% |
| `(*Handler).countListTotal` | 2 | 12 | 100.0% |

パッケージのカバレッジは 78.9% から 84.9% になった。ファイルの行数は、`handler.go` が 695 から 495、`list_handler.go` が新規で 276 である。

### 3.5 出力 ・順 ・文言が同じであることの確かめ方

- golden（54 行）は段 1a と段 1b の後に書き換えずに差 0 だった。
- `List` の範囲の文字列リテラル 63 個を、前（`010d439` の 238〜431 行）と後（`list_handler.go` の import より後）で並べて比べた。差は 0。
- 段 1a の移動は逐語である。`diff` で 198 行が一致した。

---

## 4. 破壊確認（§4.4）

`list_handler.go` をいったん scratchpad へ写し、壊して回した後に写しから戻した。戻した後は `cmp` で写しと一致し、`git status --short` には段 1b の未コミットの変更（`M internal/api/combo/list_handler.go`）だけが残った。その後に段 1b をコミットした。

**(1) 呼ぶ順の入れ替え**（`parseListKeyFilters` ⇄ `parseListSituationFilters`）

```text
break1 EXIT=1
    list_golden_test.go:300: golden と違う行 "overlap_starter_move_meaty":
    list_golden_test.go:300: golden と違う行 "overlap_all":
    list_golden_test.go:303: 出力が golden(testdata/list_golden.json)と一致しない
```

**(2) 切り出した関数の中の分岐を壊す**（`parseListKeyFilters` の `id <= 0` → `id < 0`）

```text
break2 EXIT=1
--- FAIL: TestHandler_List_400_InvalidStarterMoveID (0.00s)
--- FAIL: TestListGolden (0.01s)
    list_golden_test.go:300: golden と違う行 "starter_move_id_zero":
```

**戻した後**

```text
RESTORED          （cmp で写しと一致）
 M internal/api/combo/list_handler.go
```

---

## 5. 変更の統計（`git diff --stat 010d439`。新規のファイルが `+` だけかを読んだ）

```text
 internal/api/combo/doc.go                    |    2 +-
 internal/api/combo/handler.go                |  200 ---
 internal/api/combo/list_golden_test.go       |  304 +++++
 internal/api/combo/list_handler.go           |  276 ++++
 internal/api/combo/testdata/list_golden.json | 1766 ++++++++++++++++++++++++++
 5 files changed, 2347 insertions(+), 201 deletions(-)
```

新規の 3 ファイル（`list_golden_test.go` ・`list_handler.go` ・`list_golden.json`）は `numstat` の deletions が 0 である。`handler.go` の −200 は、`List` の 198 行と、使わなくなった `strings` の import 1 行と、区切りの前の空行 1 行である。作る前に、同じ名前のファイルが無いことを `ls` で確かめた。

---

## 6. テスト（段 (ii)）

基準値は採っていない（指示書 §7.2 が求めていない）。下はすべて Phase A の後（`fe18fc1` の prod）に回した。各コマンドの出力はファイルへ全量を落とし、そのファイルから終了コードと件数を読んだ（パイプで切っていない）。

### 6.1 段 0 ・段 1 の対象パッケージ（`-count=1` を 3 回）

```text
段 0（ffdd77a）: run1 EXIT=0 / run2 EXIT=0 / run3 EXIT=0（TestListGolden 単独でも 3 回 EXIT=0）
段 1b（a3de31e）: run1 EXIT=0 / run2 EXIT=0 / run3 EXIT=0
```

### 6.2 段 (ii) の全数

```bash
(cd web && pnpm install --frozen-lockfile) > pnpm-install.txt 2>&1; echo "pnpm-install EXIT=$?"
make test-go-debug > go-debug.txt 2>&1; echo "test-go-debug EXIT=$?"
make test-go > go.txt 2>&1; echo "test-go EXIT=$?"
go vet ./... > vet.txt 2>&1; echo "vet EXIT=$?"
make test-web > web.txt 2>&1; echo "test-web EXIT=$?"
make e2e > e2e.txt 2>&1; echo "e2e EXIT=$?"
```

```text
pnpm-install EXIT=0
test-go-debug EXIT=0     FAIL 行 0 件 ・ok のパッケージ 73
test-go EXIT=0           FAIL 行 0 件 ・ok のパッケージ 72
vet EXIT=0
test-web EXIT=0          Test Files 290 passed (290) / Tests 3930 passed (3930)
e2e EXIT=0               509 passed (13.4m)
```

`internal/api/` に触れたため、E2E は全数を回した（rules-work-map §1.1 の API の行）。

### 6.3 常設の検査（リリース系の 5 本を除く 21 本・Phase A の後）

1 本目に `check-artifact-integrity.sh` を回した。

```text
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=1   ← この報告に対応する索引行がまだ無い（Phase D で足す。足した後の値は §10.3）
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

---

## 7. 判断したこと ・推測で進めた点

- **推測:** 切り出す関数の名前は Plan から変えた。Plan の `parseListIdentityFilters` は `parseListKeyFilters` に、`loadSetupsByComboID` は `loadListSetups` に、`countOrFallback` は `countListTotal` にした。パッケージの中で「List 用」と分かる名前に揃えるためである（§9.2 の推測で進めてよい事項）。
- **推測:** 誤りの返し方は `*model.APIErrorResponse` にした。`nil` が「誤りなし」を表す。呼び手は従来と同じ `c.JSON(http.StatusBadRequest, …)` を返す。値を包むための `apiErrorPtr` を足した。本文の JSON はポインタでも値でも同じになることを golden で確かめた。
- 検査の 4 つの関数は、元の書かれた順に呼ぶ。`List` にその旨のコメント（識別子なし）を足した。
- `Create` と `Get` にもセットプレイの写しが重複しているが、範囲外（§1.3）のため触っていない。共通化するなら後のサブの材料になる。
- golden は外部テストパッケージ（`combo_test`）に置いた。既存の偽物を再利用でき、ミドルウェアを含めた本物に近い経路を通せるからである（`M52-08` は内部パッケージに置いた）。

## 8. 設計伝達レポートへ渡すもの（§7.4）

設計伝達レポート §1 に書く（§10.3）。中身は次の 6 つである。

- 前後の数（§3.4）
- golden の差 0
- 多重集合の差 0
- 怪しい振る舞い 5 件（§2.3）
- 常設の golden の表の行の原稿
- `docs/design` の `<pkg>/<file>.go` の行（0 件）

## 9. ■ 併せて更新が要るもの

- **CHANGE 番号**: 消費していない。
- **マイグレ連番**: 消費していない。
- **版を上げた文書**: なし。
- **`M52-overview` §6 の常設の golden の表**: 設計卓が受理の手番で足す（原稿は設計伝達レポート §1）。
- **`docs-map.md` ・`code-facts.md`**: 再生成しない（`D-979`）。`code-facts.md:426` は `combo.Handler.List` とシンボルだけを書き、ファイル名を書いていないため、追随は不要である（Phase C で確かめた＝レビュー 低-3）。

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

- fresh subagent（fork ではない）がレビューし、報告書 `docs/progress/m52-11-review.md` を作った。
- 指摘は **高 0 件 ・中 2 件 ・低 3 件**。重大（チェックリスト §6）は 0 件である。
- レビュアーは最重要ゲートの 4 点を自分で確かめた。
  - `git archive 010d439` の上で今の golden が通る。
  - golden は段 0 の後に書き換えていない。
  - `--dump` の md5 は同じ。
  - `go doc -all` の差はパッケージ注記の 1 行だけ。
- 再レビューの往復は 0 回（初回のみ）。

### 10.2 Phase C（取り込み・自動トリアージ）

採否と理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。

| 指摘 | 採否 | 処置 |
|---|---|---|
| 中-1 | 採用 | 常設の golden の行の原稿を設計伝達レポート §1 に書く |
| 中-2 | 採用 | §2.0 を足した |
| 低-1（`List` に godoc が無い） | 不採用 | 基点からの状態で、パッケージの他のハンドラと同じである。足すと公開 API の比較に差が出る。後のサブの候補として設計伝達レポート §4 に書く |
| 低-2 | 採用 | `parseListScopeAndPaging` に改名した（`1c0631b`） |
| 低-3 | 採用 | §9 を書き換えた |

**「高」を不採用にしたものは 0 件である。**

取り込みでソース（関数名）を変えたため、段 (ii) を `1c0631b` の上でもう一度回した。§6 は取り込み前の記録であり、取り込み後の結果は次のとおり。

```text
test-go-debug EXIT=0     FAIL 行 0 件 ・ok のパッケージ 73
test-go EXIT=0           FAIL 行 0 件 ・ok のパッケージ 72
vet EXIT=0
test-web EXIT=0          Test Files 290 passed (290) / Tests 3930 passed (3930)
e2e EXIT=0               509 passed (13.4m)
```

対象パッケージは改名の後に `-count=1` で 3 回とも EXIT=0 だった。`--dump` の md5 は `2b93f13c…` のままで、`go doc -all` は段 1b の後と同じだった。

### 10.3 Phase D（記録）

- 設計伝達レポート `docs/handover/design-reports/20261104-m52-11-design-exceptions.md`（`fc2d829`）を作った。§1 に常設の golden の行の原稿を、§4 に怪しい振る舞い 5 件と低-1 の繰越を書いた。
- `docs/progress/progress-log.md` の末尾に索引行を足した。
- 報告を書き終えた後に回した検査の結果は、下のとおりである。

```text
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-doc-refs EXIT=0
check-md-emphasis（この手番で作った 3 ファイル＝本報告 ・レビュー報告 ・設計伝達レポート）EXIT=0
```

この表を書き込んだ後にも、上の 3 本（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-md-emphasis` の 3 ファイル）をもう一度回し、EXIT=0 のままであることを確かめた。

- **未解消のまま停止した項目**: なし（往復 1 回 ・「高」0 件。停止規律の原稿は要らない）。
