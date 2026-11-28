# 設計伝達レポート（例外レポート） — `M52-11`（Go の波 6：`api/combo` の `(*Handler).List` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-04。`/ipf M52-11` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-11-split-api-combo-list.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m52-11`（push 済み。セッションが detached HEAD で始まったため、開発者の許可を得て名を付けた）。着手基点 `010d439`。段 0 `ffdd77a`（テストだけ）→ 段 1a `f33e0f9`（逐語の移動）→ 段 1b `a3de31e`（分割）→ 注記 `fe18fc1` → レビュー取り込み `1c0631b` ／ 文書 `1fe6c5a` ・`51d3839` ・`bb7fa52` ほか |
| 関連 | 完了報告 `docs/progress/M52-11-completion-report.md` ／ レビュー `docs/progress/m52-11-review.md` |
| レビュー集計 | 高 0 / 中 2 / 低 3 ＝ 全 5 件。採用 4 / 不採用 1（低-1）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0（複雑度の計測に使った `gocyclo` v0.6.0 は scratchpad に入れた。リポジトリの依存には足していない）／ `docs/design/` ・`followup-backlog.md` ・`web/` は変えていない |
| Plan の承認（§9.4） | 2026-11-04。§9.4-1＝**(a) 新しいファイル `internal/api/combo/list_handler.go`**。開発者は最初に「過去との比較ではなく、将来を考えて評価して」と求めた。製造は (a) を推した（`List` は絞り込みを足すたびに触られてきた ・パッケージにエンドポイントごとのファイルの型がある）。開発者はそれを選んだ。段 1 は移動と分割の 2 コミットに分けた |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-1（常設の golden の表に足す行の原稿）と §4-1（段 0 で固定した怪しい振る舞い 5 件）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

振る舞いを変えないサブであるため、API の経路 ・DTO ・エラー契約の新設や変更は無い。

### 1-1 `M52-overview` §6 の常設の golden の表に足す行の原稿（指示書 §2.3・§7.4）

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `TestListGolden` | `M52-11` | `GET /api/combos` の 54 行の要求ごとの状態 ・本文 ・サービスを呼んだ順（`List` ／ `ListSetupsByComboIDs` ／ `Count`）・`List` と `Count` に渡した `ListFilter` 全体 ・一括取得に渡した ID ・ログ（428 ・400 の各検査とその重なり ・500 ・セットプレイと総数の警告） | 一覧のクエリ ・検査の順 ・文言 ・エラーコード ・後段の順 ・警告の文言を変える ／ **`ListFilter`（`internal/repository/combo`）・`ComboResponse` ・`ListResponse` ・`SetupSummary` のフィールドを足す ・名前を変える**（本文と渡した `ListFilter` を JSON で丸ごと比べるため） | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/api/combo/ -run TestListGolden` |

- **置き場の注記**: golden は外部テストパッケージ `combo_test` の `internal/api/combo/list_golden_test.go` にある。期待値は `internal/api/combo/testdata/list_golden.json` である。既存の偽物（`mockService` ・`mockSetupService`）を再利用し、`mw.UserContext` と `RegisterRoutes` を通して要求を投げる。`M52-08` の golden は内部パッケージに置いていた。
- 期待値は分ける前の実装（`010d439`）で作った。golden 単独で `List` の 100% を通る。

### 1-2 設計書の `<pkg>/<file>.go` の行

なし（`docs/design` に `api/combo/<file>.go` を書いた行は 0 件。完了報告 §3.3 の系統 (4)）。

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| 作業ブランチ（入口） | detached HEAD だったため、`claude/m52-11` を作る（`git branch` で名を付ける形） |
| 指示書の解決 | `M52-11` → `M52-11-split-api-combo-list.md` |
| §9.4-1 の置き場 | (a) `list_handler.go`。将来の観点での評価を受けて選ばれた（ヘッダ表） |

### 3-2 推測で進めた点（指示書 §9.2 の範囲）

- 切り出した関数の名前と形（推測）は次の 8 つ。
  - `parseListKeyFilters` ・`parseListSituationFilters` ・`parseListSetupFilters`: 400 を `*model.APIErrorResponse` で返し、`nil` が誤りなしを表す。
  - `parseListScopeAndPaging`（レビュー 低-2 で `parseListPaging` から改名）
  - `apiErrorPtr`
  - `(*Handler).loadListSetups`
  - `toListItems`
  - `(*Handler).countListTotal`
- 前後の数: `List` は複雑度 41 ／ 193 行 ／ 77.2% から 6 ／ 36 ／ 100% になった。最大は `parseListKeyFilters` の 11 ／ 55 である。`handler.go` は 695 行から 495 行に、`list_handler.go` は 276 行になった。
- 前後で差 0 だったもの: golden ・識別子の多重集合（`--dump` の md5 `2b93f13c…`）・`List` の文字列リテラル 63 個。
- `go doc -all` の差は、パッケージ注記の 1 行（`doc.go` の「handler.go ・*_handler.go」）だけである。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 段 0 で固定した怪しい振る舞い（直していない＝指示書 §1.3。後の是正のサブの材料）

いずれも着手前からの振る舞いで、golden の行名を括弧内に書いた。

1. **`limit` と `offset` の不正値は黙って無視される。負の値は素通りする**（`limit_offset_not_int` ・`limit_offset_negative`）。他の絞り込みは 400 を返す。一覧は既定 100 件 ・上限 1000 件にリポジトリ層でクランプされる。負の offset の扱いはリポジトリ層次第である（本サブでは見ていない）。
2. **`only_deleted` と `include_deleted` は小文字の `"true"` だけを見る**（`only_deleted_upper`）。`TRUE` や `1` は指定が無いものとして扱われ、全件（生存）が返る。他の真偽値は `ParseBool` で読み、不正なら 400 を返す。
3. **`character_id` は 0 と負の値を通す。`tag_ids` は負の値を通す**（`character_id_zero_and_negative_tag` ・`character_id_negative`）。`starter_move_id` はこれらを弾く。この非対称は `M27-03` のコメントが意図として書いている。
4. **エラーコードが `invalid_query` と `invalid_query_param` の 2 系統に割れている。** 既存の followup `combos-query-error-code-split` の射程であり、新しい事実は無い。
5. **`position` ・`hit_type` ・`opponent_stance` はハンドラで値域を見ない**（`situation_raw_strings`）。`sort` ・`order` もハンドラでは値域を見ない（`sort_order_raw`。リポジトリ層のホワイトリストに委ねる）。

- 新規登録の候補（設計卓の判断）: 1 と 2 をまとめて、スラッグ `combos-list-paging-and-deleted-flags-silently-ignored` とする案。
  - 再現: 上記の golden の行。`internal/api/combo/list_handler.go` の `parseListScopeAndPaging`。
  - 割付の候補: `combos-query-error-code-split` と同じ是正のサブ（クエリの検査を揃える手番）。
- 3 と 5 は登録しなくてよいと考える（意図としてコメントに書かれている ・別の層が見る）。判断は設計卓に委ねる。

### 4-2 レビュー 低-1 の繰越（不採用）

公開のハンドラ `List` に godoc が無い。基点から同じ状態で、パッケージの他のハンドラ（`Create` ・`Get` ・`UpdateMetadata` ・`UpdateWithKeyChange` ・`Delete` 等）も同じである（`AGENTS.md` §4「公開 API には godoc を必ず付ける」に照らすと、パッケージ全体の既存の欠け）。不採用の理由は 2 つある。

- 本サブで `List` にだけ足すと、`go doc -all` の前後比較（指示書 §4.3-2）に差が出る。
- 範囲外の関数を揃えることになる（§1.3）。

新規登録の候補はスラッグ `api-combo-handlers-missing-godoc`、割付はパッケージを次に触るサブとする案である。

### 4-3 範囲外として触らなかった重複

セットプレイの写し（`SetupSummary` を組み立てる 10 行）が、`Create` ・`Get`（`handler.go`）と `toListItems`（`list_handler.go`）の 3 か所に重複している。共通化は範囲外とした。材料として申し送る。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 010d439` の対象は `internal/api/combo/` の 5 ファイルだけである。新規 3 ファイルは deletions が 0。
- golden（`testdata/list_golden.json`）は `ffdd77a` の後に書き換えていない（レビューが `git archive 010d439` の上でも通ることを確かめた）。
- `bash scripts/check-code-doc-refs.sh --dump` の md5 は前後とも `2b93f13c8a37851fabb44f6f72a89d90` である。
- `go doc -all ./internal/api/combo` の差は、パッケージ注記の 1 行だけである。
- 段 (ii)（取り込み前・`fe18fc1`）: Go ・debug ok 73 ・Vitest 3930 ・E2E 509 ・失敗 0。取り込み後の結果は完了報告 §10.2 にある。
- 破壊確認: 検査の呼ぶ順の入れ替え → golden 2 行が赤。`id <= 0` → `id < 0` → golden と既存のテストが赤。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

なし（振る舞いを変えないため CHANGE は要らない。指示書のヘッダのとおり）。番号は起票時に registry で採番する。マイグレの新規は無い。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施は設計担当）。

- **golden の期待値を作った直後に、入力が狙った分岐に届いているかを読む。** `setup_tech_type` の正常値を `back` と書いたため（正しい値は `back_tech`）、「正常系」のつもりの 3 行が 400 で凍結されていた。カバレッジの穴（golden 単独で `List` が 98%、残り 2 ブロック）を見て気づいた。⇒ golden を作ったら、golden 単独のカバレッジで、狙った行がすべて通ったかを確かめる。
- **置き場の判断を「行数の閾値」だけで推すと、将来の変更の集まり方が抜ける。** 開発者の問い（「過去との比較ではなく将来を考えて」）を受けて、変更の履歴（どのサブがどの関数を触ったか）を材料にした。⇒ 置き場の推しには、閾値に加えて「その関数がこれまで何回触られたか」を書く。
