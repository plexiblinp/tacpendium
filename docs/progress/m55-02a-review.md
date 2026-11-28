# M55-02a レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M55-02a-seedgen-accept-feature-column.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M55-02a-review-checklist.md` v1.0.0 |
| 対象範囲 | 着手基点 `2c82524` 〜 HEAD `f5d26e0`（`bd4be47` ・`1507ae9` ・`b1cbadd` ・`f5d26e0`） |
| 完了報告 | `docs/progress/M55-02a-completion-report.md`（§9 ・§10 は Phase C/D のプレースホルダ＝仕様どおり未記入） |
| レビュー担当 | 品質レビュー担当（Claude Code）/ 2026-11-11 |

## 総評

コードの変更は小さく、筋が良い。`Read` は `FieldsPerRecord` を 25 のまま保ち、`ErrFieldCount` が出ても列の数がちょうど 26 のときだけヘッダを通す。そのあとでデータの行の列の数をヘッダに合わせる。この形のおかげで、25 / 26 列以外のヘッダの誤りの文言は 1 バイトも変わらず、常設の golden（`TestRunGolden` の `broken-csv`）は差 0 のまま残った。最重要ゲートは 3 つとも満たしている。(1) 25 列と 26 列を読み、ほかの列の数と名前は止める。(2) 生成物と常設の golden の差 0 を、実 CSV の全 32 キャラと `runCases()` の全 61 ケースで確かめた。(3) 26 列目を保存していない。指摘は文書の側に寄っている。手を入れた `.claude/commands/precheck_seed_data.md` に、定義が無くなった語「新列 3 本」が残った（高-1）。ほかの読み手の一覧にある「読める」には成り立たない条件がある（中-2）。常設の検査の結果は本ごとの出力が無い（中-3）。

## 設計準拠性レビュー結果

| # | 観点（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1 | §3.3-1 ・§3.3-2 の実査が報告にあるか | ○ | 報告 §2.1 に、列の数を決めていた場所（`Read` ・`checkHeader` ・`csvColumns` ・`parseRow`）と直した後の形がある。§2.2 にほかの読み手の一覧と走査に使ったコマンドがある。レビュー側で `--exclude-dir=docs` の広い grep を回すと、一覧に無い `mobileStanceReachability.test.ts` ・`moveSurfacing.roster.test.ts` ・`specialFamilyLabel.roster.test.ts` ・E2E spec 2 本 ・`internal/model/move.go` が当たった。前 2 種は `seedRoster.fixture.ts` を通すか migrations の SQL を読むもの、後 2 種はコメントだけで、一覧から漏れていても結論は変わらない。ただし `moveOrderDictionary.test.ts` の「読める」には条件がある（中-2） |
| 2 | §4.1 のとおりか（25 ・26 列を読む ・26 列目のヘッダを確かめる ・ほかは止める ・データの行の列の数） | ◎ | `csv.go` の `Read` ・`checkHeader` が §4.1 を満たす。`encoding/csv` は列の数が違うレコードを `ErrFieldCount` と一緒に返し、`ParseError.Unwrap` があるので `errors.Is` は成立する。途中で `FieldsPerRecord` を変えても、そのあとのレコードに効く。26 列目のヘッダは `TrimSpace` してから照合しており、25 列の側の扱いとそろっている。空白の除去（N-2）・値の未使用（N-1）は仕様である |
| 3 | §4.2 のほかの読み手の一覧があり、決め打ちしていたものが直っているか | ○ | 一覧はある。列の数を決め打ちしていた唯一の文書 `precheck_seed_data.md`（「23 列」のまま 2 段古かった）を見つけて直したのは良い。ただ、直した節で語の定義を外したため、別の失効が生まれた（高-1）。first_hit_startup の backfill の警告も範囲が狭まった（中-1） |
| 4 | 26 列の写しから作った生成物が 25 列の元と同じことのテスト | ◎ | `TestRead_FeatureColumnCopyYieldsSameOutput`（全 32 キャラ ・2827 行で `[]MoveRow` ・up/down の SQL ・`Stats` が一致）と `TestRunFeatureColumnSameAsTwentyFive`（61 ケースで外形が一致。SQL 40 本）。写しを `testdata/` にファイルで置かず、テストの中で作った判断（報告 §3.1）は理由も筋が通っている。キャラが増えても写しが古くならない。空回りの検出（`len(order) < 30` ・`wrote == 0`）もある |
| 5 | 常設の golden の差 0（期待を更新していないか） | ◎ | `git diff --stat 2c82524` に `run_golden.json` ・`main_exit_golden.json` ・`internal/seedgen/testdata/` は無い。レビュー側でも回した。`go test -count=1 -v -run 'TestRead_|TestRunFeatureColumn|TestRunGolden|TestMainExitGolden|TestResolveCharacterGolden|TestGolden' ./internal/seedgen/ ./cmd/seedgen/` → `EXIT=0`、`^--- FAIL|^FAIL` は 0 件。ログは `32 キャラ ・2827 行 ・up 596242 bytes で 25 列と 26 列の生成物が一致` ／ `61 ケース ・SQL 40 本で 25 列と 26 列の外形が一致` |
| 6 | §4.3 の破壊確認 2 つと、戻した後の `git status --short` | ○ | (1) 26 列目の照合を外すと `TestRead_RejectsWrongFeatureHeader` が 4 件赤になる出力がある。(2) 26 列だけを受け入れると、25 列のテストと常設の golden 3 本（`TestResolveCharacterGolden` ・`TestMainExitGolden` ・`TestRunGolden`）が赤になる出力がある。戻した後の `git status --short` は出力を貼らず「→ 空」とだけ書いてある。空であることは出力そのものなので許容する |
| 7 | 段 (ii) の全数がコマンド自身の出力で貼られているか | △ | `make test-go-debug` ・`make test-web` ・`go vet` は `EXIT=` と失敗件数がある。E2E を回さない理由と、`git diff --stat 2c82524 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` が空であることも貼ってある（レビュー側でも空を確かめた）。ただし常設の検査 22 本は「残る 21 本は EXIT=0」とまとめて書いただけで、本ごとの `EXIT=` が無い（中-3） |
| 8 | `migrations/` ・`character_data/` ・`web/src` ・`docs/design/` ・`followup-backlog.md` を変えていない | ◎ | レビュー側で `git diff --stat 2c82524 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/ migrations/ character_data/ docs/design/ docs/handover/ go.mod` を回し、空だった |
| 9 | 新規ファイルに deletions が付いていないか（E-225） | ◎ | `cmd/seedgen/run_feature_column_test.go`（+113）・`internal/seedgen/csv_feature_column_test.go`（+202）・完了報告（+192）はどれも `+` だけ |
| 10 | 完了報告に Plan の承認の引用があるか | ○ | §1.1 に承認を得たことと日付がある。承認の文言そのものは引用していない（報告の体裁＝§7 の軽微） |
| 11 | `progress-log.md` の索引行 ・設計伝達レポート §6 の CHANGE の原稿 | 不明（Phase D 待ち） | どちらも §10 で行うと書いてあり、HEAD の時点ではまだ無い。`bash scripts/check-progress-log-index.sh` → `EXIT=1`（`m55-02a` が progress-log に無い）。`docs/handover/design-reports/` に M55-02a のレポートは無い。プレースホルダの仕様の範囲なので欠陥とはしないが、受理の前に満たすこと（中-4） |

## 設計準拠性以外の指摘事項

- **規約（AGENTS.md §4）**: 誤りの返し方は既存の `fmt.Errorf("read header: %w", err)` の形を保っている。定数 `csvColumnFeatureJA` で列名のリテラルが散らばるのを防いでいる。公開 API は増えていない（どれも小文字始まり）。`console.log` / `fmt.Println` は無い。いずれも準拠している。
- **依存（§6）**: 増えたのは標準ライブラリの `errors` だけで、`go.mod` は変わっていない。
- **セキュリティ**: 入力は開発時に使う CSV だけで、範囲外の添字に届く経路は無い。`parseRow` は 0〜24 を位置で引き、どちらのヘッダの形でも行の列の数は 25 以上になる。
- **コメントの体裁**: `model.go` の `csvColumnFeatureJA` の godoc は、`//` だけの空行とタブで字下げした行が交互に並ぶ（gofmt がインデントをコードブロックとして整形した結果）。同じファイルの `csvColumns` の注記と同じ型なので許容する。
- **到達しない分岐**: `checkHeader` の列の数の誤り（`want 25 or 26`）は、`Read` からは届かない（報告 §3.1 が自分で書いている）。単体の契約として残すなら、`checkHeader` を直接呼ぶテストが 1 本あれば文言の失効を防げる（低-4）。

## 推奨修正（優先度別）

- 高（M55完了前に修正必須）:
  - **高-1 `precheck_seed_data.md` に、定義が外れた語「新列 3 本」が 3 か所残っている（失効した記述）。** 本サブは §「CSV の列」の段落の見出しを「**末尾 3 列(新列)の読み方**」から「**startup_basis 〜 fastest_unreachable の 3 列の読み方**」へ書き換え、「新列」という呼び名の定義を外した。ところが同じファイルの 73 行（`新列 3 本の整合`）・108 行（`★新列 3 本の整合`）・112 行（`★新列 3 本の整合(B に含める。列の意味は §「CSV の列」を参照)`）はそのまま残っている。112 行が指す先の §「CSV の列」には、もう「新列」の語が無い。しかも同じ節の直前に、新しく足した 3 項目（24 列目 `last_changed_game_version` ・25 列目 `first_hit_startup` ・26 列目 `feature_ja`）が箇条書きで並んでいる。⇒ 読み手（このコマンドを動かす AI）は「新列 3 本」を**この 3 つ**と読み違えうる。そう読むと、`startup_basis` ・`fastest_unreachable` の整合の検査がどの列に効くのか分からなくなる。テストでも lint でも検出できない型である。**直し方**: 3 か所を `startup_basis` ・`chain_cancel_total` ・`fastest_unreachable` の 3 列（旧 `000049`）と名前で書く。あるいは §「CSV の列」の段落の見出しへ「（以下、旧称『新列 3 本』）」と定義を戻す。
- 中（M56着手と並行可）:
  - **中-1 `precheck_seed_data.md` の D-181 の警告（backfill マイグレを別途起こさないと既定値のまま残る ・E 節の投入波チェックリストに載せる）が、明示的に 3 列だけに狭まった。** 本サブの見出しの書き換えで、警告の対象は「startup_basis 〜 fastest_unreachable の 3 列」と名前で決まった。`first_hit_startup` も同じ「保全のみ・SQL 非投入」であり、`model.go` のパッケージの doc は「CSV を埋めたあと DB へ入れる backfill マイグレが別途要る」と明記している。48 行の「（下の 3 列と同じ流儀）」から類推はできるが、E 節のチェックリストに載せるという行動の指示は 3 列にしか付いていない。⇒ 見出しを「SQL 非投入の 4 列（startup_basis ・chain_cancel_total ・fastest_unreachable ・first_hit_startup）」にするか、48 行へ「D-181 の警告も同じく当てはまる」と書き足す。（失効ではなく、本サブが範囲を明示的に狭めたために生じた欠け。そのため「中」に置いた。）
  - **中-2 ほかの読み手の一覧（報告 §2.2）で、`web/src/features/moves/moveOrderDictionary.test.ts` を「読める」と書いているが、成り立たない場合がある。** このテストは `.split("\n")` で行に分け、`.split(",")` で列に分ける（66〜72 行）。`feature_ja` は自由文（依頼 A＝1〜2 文）であり、本サブ自身の単体テストも、改行を含む値（`"改行\nを含む"`）を正しい入力の見本に入れている。引用された値に改行があると 1 レコードが 2 行に割れ、2 行目が偽の技の行になる。jamie.csv をツールで保存し直した時点で赤（または誤った緑）になりうる。カンマについての報告の主張（前の列の位置はずれない）は正しい。⇒ 本サブで `web/` を直す必要は無い（触ると E2E 全数の段に入る）。ただし報告 §2.2 と設計伝達レポート §1 の as-built では「改行を含まない限り読める」と条件付きに直し、§4 の残課題に「`seedRoster.fixture.ts` の RFC4180 の parser へ寄せる」を候補として置くこと。
  - **中-3 段 (ii) の常設の検査の結果に、本ごとの `EXIT=` が無い（rules-work-map §2.4）。** 報告 §7 は「1 本目は `check-artifact-integrity.sh`…22 本」「残る 21 本は EXIT=0」とまとめて書くだけで、どの 22 本を回したかの一覧も、本ごとの出力も無い。§2.4 の「『緑』とだけ書いて出力が無いものは確かめていないもの」に当たる。レビュー側では 6 本を回した: `check-artifact-integrity` / `check-code-doc-refs` / `check-md-emphasis` / `check-stop-discipline` / `check-doc-refs` は EXIT=0、`check-progress-log-index` は EXIT=1（Phase D 前のため。中-4）。§10 で再実行するときは、本ごとに `<名前> EXIT=<n>` の形で貼ること。`make test-go-debug` ・`make test-web` も逐語の抜粋（最後の数行）ではなく要約の矢印書きである。§2.4 の要件（EXIT と失敗件数）は満たしているが、指示書 §7.2 の「出力を逐語で貼る」（E-125）にそろえるのが望ましい。
  - **中-4 Phase D で必ず満たすもの（現時点では未着地）。** (a) `progress-log.md` の索引行（`check-progress-log-index.sh` が今は EXIT=1）。(b) 設計伝達レポート: §1 に列の数を決めていた場所と直した形・ほかの読み手の一覧（中-2 の条件付きの記述を含める）、§6 に `DES-003` の列契約 25 → 26 列の CHANGE の原稿。(c) 報告類を書いた後の `check-md-emphasis.sh docs/progress/M55-02a-completion-report.md` と常設の検査の再実行（レビュー側で回した完了報告の `check-md-emphasis` は今は EXIT=0）。
- 低（将来対応）:
  - **低-1 後続のサブを指す名前が、コードと文書で食い違っている。** `model.go` は `check-code-doc-refs.sh` に合わせて「後続のサブ(特徴の置き場。`M55-overview` §5)」へ向け直した（`b1cbadd`）。一方 `precheck_seed_data.md` の 49 行は「保存・前後の空白の除去・継承は `M55-02`」のままである。どちらも誤りではないが、後で検索するときに片方が漏れる。さらに `M55-overview` の §5 は「要決定事項」の表であり、サブの所在は §3（サブ構成）にある。指す先は §3 の方が正確である。
  - **低-2 `precheck_seed_data.md` 40 行の「★件数をここへ写して固定しない」と、同じ段落の書き方が食い違っている。** 同じ段落と 48・49 行が「25 列 ＋ 任意の 26 列目」「24 列目」「25 列目」「26 列目」と件数 ・位置を書いている。次に必須の列が増えたら、ここが「23 列」と同じ形で失効する。列名で書く（「`first_hit_startup` の後ろの任意の `feature_ja`」）ほうが、自ら掲げた方針にかなう。
  - **低-3 cmd 側の等価テストの「61 ケース」には、26 列を経由しないケースも入っている。** `Setup` が自分で CSV を書くケース（例＝`broken.csv`）は 26 列を通らない。そのため「61 ケースで 26 列でも同じ」は、そのぶん主張が強めである。また cmd 側の見本の値には、内部側の単体テストにある改行入りの値が無い。報告の件数の書き方を「入力の写しを使う N ケース」とするか、見本へ改行入りの値を足すと、主張とテストが一致する。
  - **低-4 `checkHeader` の列の数の分岐（`want %d or %d`）は `Read` から届かない。** 文言を 25/26 へ直したのは良いが、検証する経路が無い。単体の契約として残すなら、`checkHeader` を直接呼ぶテストを 1 本足す。

## 良かった点

- **常設の golden を守る形を選んだ判断。** `FieldsPerRecord = -1` にすれば実装は単純になるが、`broken-csv` の凍結された文言が変わる。その点を先に読み、`ErrFieldCount` ＋ 26 列だけを救う形にした。理由はコードのコメントと報告 §2.1 の両方に書いてある。`TestRead_RejectsOtherHeaderColumnCounts` が誤りの文言を完全一致で固定しているのも、golden と同じものを単体の層で守っていて良い。
- **26 列の写しをテストの中で作った判断**（`testdata/` の重複を作らず、実 CSV の全 32 キャラで見続ける）。空回りの検出（`len(order) < 30` ・`wrote == 0`）も付いている。
- **cmd 側の比較から入力を外す方法を、パスではなく拡張子にした。** 初回の実装が赤になったのを見て理由（`data-dir-explicit` ・`badCategoryCSV`）を突き止め、報告に残している。
- **ほかの読み手を数えたときに、`precheck_seed_data.md` が「23 列」のまま 2 段失効していたのを見つけた。** DES-003 の注記が「反映先が機構化されていない」と書いていた穴を、実際に 1 つ埋めた。
- **破壊確認 (2) で、25 列のテストだけでなく常設の golden 3 本が赤になることまで示した。** 「差 0」の主張に陽性対照が付いている。
- 新規ファイルの deletions 0 を、`ls` の事前確認と diff stat の両方で示している（E-225）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー側で回したのは、`internal/seedgen` ・`cmd/seedgen` の関係するテスト（`EXIT=0`）と常設の検査 6 本だけである。`make test-go-debug` ・`make test-web` の全数と、残りの常設の検査は回していない。
- 外部の入力ツールが実際に出す CSV（引用の仕方 ・改行コード ・BOM の有無）の実物は見ていない。不明: ツールの出力に BOM が付くかどうかは判断できない（付くなら 25 列の時代から止まっていたはずなので、本サブの退行ではない）。
- 設計伝達レポートと progress-log の索引行は、Phase D の前なので見ていない（中-4）。

## 取り込み結果（自動トリアージ）

製造担当（`/ipf` の Phase C）が 2026-11-11 に記入した。取り込みのコミット＝`eeb9a9e`。**採用 9 / 不採用 0。「高」の不採用は 0 件。**

| # | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | 採用 | 指摘のとおり、失効した記述である。`precheck_seed_data.md` の見出しを「新列 3 本(`startup_basis` / `chain_cancel_total` / `fastest_unreachable`。CHANGE-091 §2.4・旧マイグレ `000049`)の読み方」へ戻した。これで 73 ・108 ・112 行の語の定義が戻る |
| 中-1 | 採用 | `first_hit_startup` の箇条に「下の D-181 の警告はこの列にも当たる」と書いた。D-181 の段落の末尾にも「`first_hit_startup` も同じ扱いで載せる」と書いた |
| 中-2 | 採用（文書のみ） | 完了報告 §2.2 と設計伝達レポート §1-2 を「改行が入らない限り読める」と条件付きに直した。followup の候補 `move-order-dictionary-test-csv-newline-split` を設計伝達レポート §4-1 に置いた。`web/` のテストは本サブでは直さない（指摘自身が「直す必要は無い」とし、触ると E2E 全数の段に入る）。あわせて precheck にも「値に改行が入りうる。行で split して読まない」と書いた |
| 中-3 | 採用 | 完了報告 §10 に、常設の検査を本ごとの `<名前> EXIT=<n>` で貼った。Go と Vitest は出力の末尾を逐語で貼った |
| 中-4 | 採用 | Phase D で満たした（progress-log の索引行 ・設計伝達レポート `docs/handover/design-reports/20261111-m55-02a-design-exceptions.md` ・報告を書いた後の検査の再実行） |
| 低-1 | 採用 | `model.go` の godoc と precheck の両方の指し先を `M55-overview` §3（サブ構成）にそろえた。コードでは、指示書がまだ無い `M55-02` を ID で書かない（`check-code-doc-refs.sh` が赤にするため） |
| 低-2 | 採用 | precheck の列の節から件数と位置を外した。列名で書き、正本を指すだけにした |
| 低-3 | 採用 | cmd の見本へ `改行\nを含む` を足した。ログを「61 ケースで外形が一致。うち SQL を書き出した(＝26 列の入力を読んで生成まで進んだ)ケース 21 ・SQL 40 本」へ変え、主張とテストを合わせた |
| 低-4 | 採用 | `TestCheckHeader_ColumnCount`（25 ・26 列は通す、24 ・27 列は `want 25 or 26` で止める）を足した |
