# M52-11 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | `M52-11`（`api/combo` の `(*Handler).List` を振る舞いを変えずに分ける） |
| 着手基点 ・対象のコミット | `010d439` → `ffdd77a`（段 0）・`f33e0f9`（段 1a）・`a3de31e`（段 1b）・`fe18fc1`（`doc.go`）・`1fe6c5a` ・`51d3839`（完了報告） |
| 指示書 ・チェックリスト | `docs/instructions/M52-11-split-api-combo-list.md` v1.0.0 ／ `docs/instructions/reviews/M52-11-review-checklist.md` v1.0.0 |
| レビュー日 | 2026-11-04 |

## 総評

最重要ゲートの 4 点（チェックリスト §0.2）は、すべてレビュー側で実測して確かめた。

- (1) golden の期待値は分ける前の実装で作られている。段 1 の後も書き換えられていない。
- (2) 呼ぶ順の入れ替えで golden が赤になる。
- (3) 識別子の多重集合の差は 0。
- (4) 公開の API は変わっていない。

分割は素直である。切り出した 8 関数の範囲は元の手順の切れ目と一致しており、文言 ・コード ・ログ ・呼ぶ順 ・空配列の補いは、`010d439` の 238〜431 行と目視で突き合わせても一致した。

重大な問題はない。指摘は報告の欠けが 2 件（中）と、体裁 ・命名の軽微なものだけである。

## 設計準拠性レビュー結果

| 項目 | 評価 | 根拠（レビュー側の実測を含む） |
|---|---|---|
| 振る舞いの不変（指示書 §4.2 ・overview §4-1） | ◎ | `git archive 010d439` を scratchpad へ展開し、HEAD の `list_golden_test.go` と `testdata/list_golden.json` を重ねて `go test -count=1 -run TestListGolden` を回した。結果は `ok`（EXIT=0）。**分ける前の実装が、今の golden を 1 バイトも違えずに出す**ことを直接確かめた。目視でも、検査の順（character_id → is_draft → tag_ids → starter_move_id → position/hit_type/opponent_stance → starter_meaty → affected_by_game_update → setup_result → setup_tech_type → setup_in_corner → 削除済み → sort/order → limit/offset）・文言 ・エラーコード（`invalid_query` と `invalid_query_param` の割れ方を含む）・`filter.UserID` を設定する位置 ・List → ListSetupsByComboIDs → Count の順 ・警告ログの文言 ・`Setups` の空配列の補いが一致した。`apiErrorPtr` でポインタを返すようにしたが、`model.APIErrorResponse` は独自の `MarshalJSON` を持たない（`internal/model/api_error.go:177-186`）。本文は値で返した場合と同じになる |
| golden が分ける前の実装で作られ、書き換えられていない（overview §4-10） | ◎ | `git diff --stat ffdd77a HEAD -- list_golden_test.go testdata/` は空だった。上の行のとおり、基点の実装で緑になる。`ffdd77a` が触ったのはテストの 2 ファイルだけで、prod より前にコミットされている |
| 呼ぶ順の入れ替え（§4-10 ・M-263） | ◎ | 隣り合う検査の 8 組 ・全部が同時に落ちる行 ・離れた組 ・後段の警告が 2 つ重なる行（`setups_and_count_errors`）を置いている。段 1b で作った 3 つの境目（Key ⇄ Situation ・Situation ⇄ Setup ・Key ⇄ Setup）は、それぞれ `overlap_starter_move_meaty` ・`overlap_affected_setup_result` ・`overlap_character_in_corner` が拾う。`loadListSetups` と `countListTotal` の入れ替えは `calls` が拾う。`filter.UserID = userID` を動かすと `listFilter` ・`countFilter` が拾う |
| 処遇の表（指示書 §1.2-1 (a)） | ◎ | 全件を「足した」で埋めている。レビュー側でも `go test -count=1 -coverprofile` を回した。切り出した 9 関数はすべて 100.0%、golden 単独でも 100.0%、パッケージ全体は 84.9% で、報告と一致した |
| 分割後の範囲（「複雑度 30 超 または 150 行超」から外れる） | ○ | 行数は報告の値と一致した（`List` 22〜58 行＝36）。複雑度は、`gocyclo` の取得がこの環境で許可されなかったため、目で数えた。`List`＝6、`parseListKeyFilters`＝11 で、報告と一致した。他の関数も目で見る限り 30 よりはるかに小さい（制約事項） |
| 公開の API（overview §4-2） | ◎ | `go doc -all` を基点の展開物と HEAD で比べた。差はパッケージ注記の 1 行だけで、報告 §3.2 と一致した |
| 識別子の多重集合（overview §4-7） | ◎ | `check-code-doc-refs.sh` は EXIT=0。`--dump` は 814 行で md5 が `2b93f13c8a37851fabb44f6f72a89d90` であり、報告 §3.1 の after と一致した。基点の展開物は git リポジトリではないため、before はレビュー側では取り直せていない（報告の値を採った）。新しい godoc に文書 ID を書いていないことは目視で確かめた（§4-8） |
| 注記の 4 系統（overview §4-3） | ○ | `internal` ・`web/src` ・`web/e2e` ・`docs/design` ・`code-facts.md` で `combo/handler.go` ・`Handler).List` を grep した。残るのは `web/e2e/m24-13-draft-requires-recipe.spec.ts:210`（Create の `warnings` を指すもので、`handler.go` に残っている）だけであり、報告 §3.3 と一致した。`handler.go` に残った関数のコメントに、`List` を「このファイルにある」前提で指すものは無い |
| 段 1 を移動と分割の 2 コミットに分ける（Plan の決定 §9.4-1 (a)） | ◎ | `f33e0f9` で `handler.go` から消えた 200 行と、`list_handler.go` のバナーより下を `diff` で比べた。差は末尾の空行 1 行だけで、逐語の移動である。分割は `a3de31e` だけが行っている |
| `git diff --stat 010d439` の deletions | ◎ | 新しく足した 3 ファイル（`list_handler.go` ・`list_golden_test.go` ・`list_golden.json`）と完了報告は `+` だけである。deletions は `handler.go`（-200）と `doc.go`（-1）だけで、内訳は報告 §5 のとおり |
| 範囲の外を変えていない（指示書 §2.2 ・D-838） | ◎ | 変わったのは `internal/api/combo/` と `docs/progress/M52-11-completion-report.md` だけである。`docs/design/` ・`followup-backlog.md` ・`web/` ・`go.mod` に変更はない |
| 段 (ii)（rules-work-map §1.1 の API の行 ・§2.2 ・§2.4） | ◎ | 面は `internal/api/`。必要な 4 つ（`make test-go-debug` ・`make test-web` ・`make e2e` ・常設の検査 21 本）すべてについて、`EXIT=` と件数（FAIL 行 0 件 ・3930 passed ・509 passed）がコードブロックで貼られている。`pnpm install --frozen-lockfile` も先に回している（E-849）。検査の本数は `scripts/check-*.sh` 26 本からリリース系 5 本を除いた 21 本で、数が合う。`check-progress-log-index` の EXIT=1 は後工程の仕様（指示どおり指摘しない） |
| 破壊確認（指示書 §4.4） | ◎ | 呼ぶ順の入れ替え 1 本と、切り出した関数の中の分岐を壊す 1 本（`id <= 0` → `id < 0`）。どちらも赤の出力が貼られ、戻した後の `git status --short` もある |
| Plan の承認の引用（チェックリスト §3） | ◎ | 報告 §1.1 に開発者の回答が逐語で引かれている |
| §3.3-2 の今の数（その後に手を入れたサブの変化を含む） | △ | 中-2 を参照 |
| 設計伝達レポート §1 の常設の golden の行の原稿 | △ | 中-1 を参照 |

## 設計準拠性以外の指摘事項

- **コーディング規約（AGENTS.md §4）**: `gofmt -l` は空、`go vet` は EXIT=0、`check-import-order.sh` も EXIT=0 だった。import の順も規約どおり。`strings` を外した後の `handler.go` もコンパイルが通る。
- **公開メソッド `List` に godoc が無い**（AGENTS.md §4「公開 API には godoc を必ず付ける」）。基点から無かったもので、パッケージの他のハンドラ（`Create` ・`UpdateMetadata` 等）も同じ状態である。本サブで足していないことは「振る舞いを変えない ・範囲を広げない」に照らして妥当だが、新しいファイルで `List` だけが godoc を持たない形になった（低-1）。
- **命名**: `parseListPaging` は、件数と開始位置のほかに削除済みの扱い（`only_deleted` ・`include_deleted`）と並べ替え（`sort` ・`order`）も読む。godoc は中身を正しく書いているが、名前から受ける範囲より広い（低-2）。誤りを返す 3 関数（`*model.APIErrorResponse` を返す）と返さない 1 関数が混ざる形は、godoc に明記されており読み違えにくい。
- **テストの設計**: `slog.SetDefault` でグローバルを差し替えているが、テストは `t.Parallel` を使わない逐次のテストであり、`defer` で戻している。同じパッケージに `t.Parallel` は無く、他のテストのログが混ざる余地は無い。`NewHandler` の nil 警告（`depcheck.WarnIfNil`）を `buf.Reset()` で外している点も、コメントどおりで妥当である。
- **セキュリティ**: 該当する変更は無い（クエリの解釈の順と値域は不変）。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - なし。撤回済み ・失効した記述がコードに残っていないかは、`list_handler.go` の全コメント ・godoc、`handler.go` に残った部分、`doc.go` を読んで確かめた。移したコメント（M27-03 ・M37-07 ・M28-02a ・M19-06 ・M29-02 ・M48-05）は、指す先（`setupResultWhere`＝`internal/repository/combo/repository.go:870`、`StarterMoveIDs` 等）が今も在り、内容も今の実装と合っている。

- 中（M53着手と並行可）:
  - **中-1 常設の golden の表の行の原稿が、まだどこにも無い。** 指示書 §7.4 とチェックリスト §3 が求める「`M52-overview` §6 の行の原稿（テスト名 ・凍結するもの ・赤になるサブ ・更新のコマンド）」は、完了報告 §8 では「設計伝達レポート §1 に書く」とされている。しかし `docs/handover/design-reports/` に M52-11 のレポートはまだ無い。§10 と同じく後工程で作られる予定なら、作った時点で次の 2 点を確かめること。
    - 原稿に、`ListFilter` のフィールドを足したり名前を変えたりしたサブで赤になることを書く。golden は `listFilter` と `countFilter` を JSON で丸ごと凍結しており、`ComboResponse` のフィールドの追加でも赤になる。`TestGetSuggestionsGolden` の行の「`SuggestParams` のフィールドを足す ・名前を変える」と同じ型である。
    - 原稿に、外部テストパッケージ（`combo_test`）であることを書く。
  - **中-2 §3.3-2 の「その後に手を入れたサブの変化」が報告に無い。** 指示書 §1.1 は、`M43-16` と `M52-09` が `List` 周りに手を入れたため「今の数は §3.3-2 で取り直す」とし、テストの本数（RESEARCH 時点で 16 本）も挙げている。報告 §3.4 には基点 `010d439` での 41 ／ 193 ／ 77.2% があるが、次の 2 点が書かれていない。チェックリスト §1 の 1 項目目が未充足である。
    - RESEARCH の値（基準 `90765f7`）から変わらなかったことと、2 つのサブが何を変えたか（コメントだけで、数は不変だったか）。
    - `GET /api/combos` を投げる既存のテストの今の本数。
  - 推奨: 報告の §2 か §3.4 に 1〜2 行足す。

- 低（将来対応）:
  - **低-1** 公開メソッド `List` に godoc が無い（基点からの状態）。新しいファイルでは、非公開の 8 関数だけが godoc を持つ形になった。パッケージのハンドラ全体の godoc の欠けとして、後のサブの材料にする（書くなら §4-8 に従って識別子を書かない）。
  - **低-2** `parseListPaging` の名前が中身（削除済みの扱い ・並べ替えを含む）より狭い。`parseListPagingAndSort` のような名前か、godoc の現状のままでよいかは製造の判断でよい（チェックリスト §7 の軽微）。
  - **低-3** 完了報告 §9 の「`code-facts.md` が `List` の所在を `handler.go` と書いているなら」は確かめていない条件文のままである。レビュー側で確かめた結果、`code-facts.md:426` はシンボル（`combo.Handler.List`）だけでファイルを書いていないため、追随は要らない。報告を直すなら確定形に。

## 良かった点

- **golden の作り方が overview §4-10 ・M-263 に忠実である。** 段 0 で検査の隣り合う全組を `overlap_*` として網羅し、後段の警告が 2 つ重なる行まで置いた。そのため、段 1b で生まれた関数の境目の入れ替えも漏れなく赤になる形になっている。誤った正常値（`setup_tech_type=back`）に気づいて、prod を触らずに作り直した経緯を正直に書いている点も良い。
- **段 1 を「逐語の移動」と「分割」の 2 コミットに分けた**（Plan の決定どおり）。レビュー側は移動を `diff` 1 回で確かめられ、分割だけに注意を集中できた。
- **公開 API ・識別子の多重集合 ・文字列リテラル 63 個 ・golden の 4 つの軸で「同じ」を示した。** どれもレビュー側で再現できる形（コマンド ・md5 ・件数）で書かれている。
- **怪しい振る舞い 5 件を直さずに固定して列挙した**（§2.3）。指示書 §1.3 どおりである。とくに `only_deleted` が小文字の `"true"` だけを見る点と、`limit` ・`offset` の不正値を黙って無視する点は、後の是正のサブの良い材料になる。
- 段 (ii) を「ファイルへ全量を落とし、`EXIT=` と件数を読む」形で回し、表ではなくコードブロックで貼っている（E-125 ・E-126）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー側で回したのは次のとおり。いずれもファイルを変更しない（基点の展開と測定の出力は scratchpad に置いた）。
  - `go test -count=1 ./internal/api/combo/`（3 回とも EXIT=0）
  - 基点の展開物に対する `TestListGolden`（EXIT=0）
  - `go vet ./internal/api/combo/`
  - カバレッジ
  - `go doc -all` の前後比較
  - `check-code-doc-refs.sh`（`--dump` を含む）・`check-artifact-integrity.sh` ・`check-import-order.sh` ・`check-md-emphasis.sh`（どれも EXIT=0）
- E2E と Vitest の全数はレビュー側では回していない（報告の出力を採った）。
- **不明: 複雑度の値をツールで独立に再計測できなかった**（`gocyclo` の取得がこの環境の権限で拒否された）。目で数えた `List`＝6 ・`parseListKeyFilters`＝11 は報告と一致する。
- `--dump` の before（基点）はレビュー側で取り直せていない（展開物が git リポジトリでないため検査が動かない）。after の md5 が報告の before ・after と一致することだけを確かめた。

## 取り込み結果（自動トリアージ）

製造が `implement_plan_full` の Phase C で行った（2026-11-04）。「高」の指摘は 0 件であり、「高」を不採用にしたものは無い。

| 指摘 | 採否 | 理由 ・処置 |
|---|---|---|
| 中-1 常設の golden の表の行の原稿が無い | **採用** | 設計伝達レポート §1 に原稿を書く（Phase D）。原稿には次の 2 点を入れる。(1) `ListFilter` ・`ComboResponse` ・`ListResponse` ・`SetupSummary` のフィールドを足す ・名前を変えるサブで赤になること。(2) 外部テストパッケージ `combo_test` に置いたこと |
| 中-2 §3.3-2 の「その後に手を入れたサブ」と既存テストの本数が無い | **採用** | 完了報告 §2.0 に足した。`List` の範囲に `M43-16` ・`M52-09` の痕跡は無い。数（41 ／ 193 ／ 77.2%）は RESEARCH の時点と同じ。`GET /api/combos` を投げる既存テストは今も 16 本（`handler_test.go` 15 ・`m28_02a_handler_test.go` 1） |
| 低-1 公開メソッド `List` に godoc が無い | **不採用** | 基点からの状態であり、パッケージの他のハンドラ（`Create` ・`Get` ・`UpdateMetadata` 等）も同じである。足すと `go doc -all` の前後比較（§4.3-2）に差が出る。足すなら、パッケージのハンドラを揃えて後のサブで行うのが筋である（§1.3 の範囲外）。設計伝達レポート §4 の候補に書く |
| 低-2 `parseListPaging` の名前が中身より狭い | **採用** | `parseListScopeAndPaging` に改名した（`1c0631b`）。golden の差 0 ・`--dump` の md5 不変 ・`go doc -all` は段 1b と同じ ・パッケージのテストは 3 回 EXIT=0 |
| 低-3 完了報告 §9 の `code-facts.md` が条件文のまま | **採用** | レビューの実測（`code-facts.md:426` はシンボルだけを書き、ファイル名を書いていない）を確かめて、§9 を「追随は不要」へ書き換えた |

再レビューは行っていない（往復 1 回目で「高」が 0 件のため）。取り込みでソースを変えたので、段 (ii) を取り込み後にもう一度回した（完了報告 §10.2）。
