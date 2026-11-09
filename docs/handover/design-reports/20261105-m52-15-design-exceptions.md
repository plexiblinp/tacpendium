# 設計伝達レポート（例外レポート） — `M52-15`（seedgen の波 2：`cmd/seedgen` の `run` を分ける。CLI の通しのテストを先に）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-05。`/ipf M52-15` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-15-split-cmd-seedgen-run.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m52-15`（push 済み）。着手基点 `46e5654`。段 0 `6714356`（テストと入力の写しだけ）→ `a97a9d1`（段 0 のテストのコメント 1 か所の訂正）→ 段 1 `5ed5d1a`（分割）→ 取り込み `f850a2e`（コメント 2 か所）ほか文書のコミット |
| 関連 | 完了報告 `docs/progress/M52-15-completion-report.md` ／ レビュー `docs/progress/m52-15-review.md` |
| レビュー集計 | 高 2 / 中 2 / 低 5 ＝ 全 9 件。採用 8 / 不採用 1（低-3）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0（gocyclo は scratchpad へ入れた。`go.mod` 不変）／ 差分は `cmd/seedgen/` の中と `docs/` だけ（`internal/` ・`web/` ・`character_data/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` の差分 0） |
| Plan の承認（§9.4） | 2026-11-05。(1) `main.go` の中で切り出すだけ ／ (2) prod を変えずにテストを書く。2 点とも設計卓の推しと同じ。開発者は 1 回目に「設計卓の推しに関わらず製造卓としてどう評価するか」「継ぎ目とは何の話か」を求め、説明を聞いてから選んだ |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- **§2 は 1 件**（範囲の外のコメント 1 行を直した＝レビュー 高-1 の取り込み）。
- **最重要は §1-3（常設の golden の行の原稿）と §2-1。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

振る舞い ・CLI の引数 ・出力 ・書き出すファイルは変えていない。指示書 §7.4 が §1 に求めた数と事実を置く。

### §1-1 前後の複雑度 ・行数 ・カバレッジ（gocyclo v0.6.0 ・`M52-RESEARCH-01` §1.2 と同じ数え方）

| 関数 | 前 複雑度 / 行数 | 後 複雑度 / 行数 | 関数のカバレッジ 前 → 後 |
|---|---|---|---|
| `run`（`cmd/seedgen/main.go`） | 39 / 158 | **12 / 57** | 0.0% → 96.8% |
| 新 8 関数（`parseRunFlags` ・`validate` ・`splitCodes` ・`targets` ・`loadRows` ・`generate` ・`writeOrCheck` ・`writeIndexReport`） | — | 最大は `validate` 16 / 32 | いずれも 100% |
| `runAliases`（範囲の外・不変） | 13 / 63 | 13 / 63 | 0.0% → 82.9% |
| `main.go`（ファイル） | 493 行 | 561 行 | パッケージ 5.5% → 96.0% |

- 分けた後は、どの関数も「複雑度 30 超 または 150 行超」に当たらない。
- `run` に残る未到達の 1 ブロックは `migrationpin.Load()` の誤り（一覧が `//go:embed` のため到達できない）。
- 基準 `90765f7` は浅いクローンの外で届かなかった。`run` の複雑度 ・行数 ・開始行が RESEARCH と同じなので、`run` は変わっていないと判断した（同じファイルの他の関数は確かめていない）。

### §1-2 golden の差 ・識別子の多重集合の差 ・公開の関数

- 段 0 の golden（`cmd/seedgen/testdata/run_golden.json` ・`main_exit_golden.json`）は `6714356` で作られて以降一度も変わっていない。段 1 の後 ・取り込みの後とも、書き換えずに緑（各 3 回）。
- `check-code-doc-refs.sh --dump`: **分割と取り込みによる差は 0**。着手点との差は `SUB M52-15` の +3 だけで、段 0 のテストの `-note` の引数 `"M52-15 golden"` に由来する（意図した差）。
- `go doc -all ./cmd/seedgen` は前後で同じ（main パッケージで公開の関数は無い）。
- 呼ぶ順の入れ替え（段 1 の前・基点の実装で 9 通り）は **9 通りとも golden が赤**。素通りは 0 で、入力を足す必要は無かった。観測できない組は 3 つ（「aliases で `-preset` 必須」⇄「`-preset` 等は aliases 専用」＝条件が排他 ／ 固定の一覧の読み込み ⇄ 拒否＝読み込みが失敗しない ／ `migDirExplicit()` の呼ぶ時点）。

### §1-3 常設の golden の行の原稿（`M52-overview` §6 の表へ。指示書 §2.3）

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `TestRunGolden` | `M52-15` | `cmd/seedgen` の `run` を一時ディレクトリで呼んだ結果の全体（61 ケース。各手順の返した誤りの文言 ・標準出力 ・標準エラー ／ 最後に在るファイルの相対パス ・サイズ ・sha256 ・SQL の先頭 3 行 ・レポートの全文）。入力は `cmd/seedgen/testdata/character_data/` の第一波 9 キャラの写し（`46e5654` から） | CLI の引数 ・検査の順 ・誤りの文言 ・概要の文言 ・置き場の振り分け ・固定済みの拒否を変える ／ **`internal/seedgen` の生成規則 ・ヘッダの文言を変える**（生成物のバイトを sha256 で凍結している。`M43` のデータの追従で生成規則が変わるときも赤になる。入力は写しなので `character_data/` の変更だけでは赤にならない）／ **`migrationpin.Guidance` ・`ManifestPath` の文面を変える** ／ **Go の版上げ**（OS の誤り `no such file or directory` ・`is a directory`、`encoding/csv` の `wrong number of fields` の文言を凍結している＝`E-874`） | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./cmd/seedgen/ -run TestRunGolden` |
| `TestMainExitGolden` | `M52-15` | `main` の終了コード ・標準出力 ・標準エラー（6 ケース。不明なフラグ ・値の無いフラグ ・不正な bool ・`-h` ・`run` の誤り ・成功）。**テストのバイナリを子プロセスとして起動し直して観測する** | フラグを足す ・名前を変える ・説明文を変える（使い方の表示を全文で凍結している）／ `main` の前置き `seedgen: ` ・終了コードを変える ／ **Go の版上げ**（`flag` パッケージの使い方 ・誤りの文言＝`E-874`） | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./cmd/seedgen/ -run TestMainExitGolden` |

- 2 本とも **Windows では skip** する（パスの区切りと OS の誤りの文言を Linux の形で凍結しているため。CI は ubuntu だけ）。
- `-coverprofile` を付けると、子プロセスで通した行も親のカバレッジに合算される（実測）。

### §1-4 段 0 で今の振る舞いとして固定したもの（直していない＝指示書 §1.3）

| # | 振る舞い | 固めたケース（`TestRunGolden`） |
|---|---|---|
| a | 余分な位置引数は黙って無視される（`flag.Args()` を見ていない） | `trailing-positional-args-ignored` |
| b | down を書けないと、up だけが書かれたまま止まる（部分書き込み） | `moves-down-unwritable` |
| c | `-index-report` を書けないと、SQL を書いて概要を表示した後に誤りで終わる | `moves-index-report-unwritable` |
| d | `-mode game-version` の概要は moves の文言で 0 件を出す（`printSummary` に枝が無い）。`-index-report` は空の索引のレポートを書く | `game-version` |
| e | 不明な `-preset` は CSV を読んだ後に検査される（CSV が無いと CSV の誤りが先） | `aliases-unknown-preset-and-missing-csv` |
| f | CSV が無いときの誤りがパスを 2 度出す（`open X: open X: no such file or directory`。`internal/seedgen/csv.go:17` の wrap と `os.Open` の誤りの重なり） | `missing-csv` ほか |

### §1-5 写しの元 ・設計書が名指すファイル

- 入力の写しの元のコミット: **`46e5654`**（`character_data/{terry,guile,lily,ingrid,kimberly,juri,ken,mai,zangief}.csv` をそのまま `cp`。`cmp` で一致）。
- **`docs/design/` に `cmd/seedgen/main.go`（`<pkg>/<file>.go`）を名指す行は 0 件**。設計書は `cmd/seedgen` をコマンドとしてだけ引いている。直すものは無い。

## §2 契約・設計に反する独自判断

### §2-1 範囲の外の関数のコメント 1 行を直した（レビュー 高-1 の取り込み）

- **何に反したか**: 指示書 §1.3「`cmd/seedgen/` の `run` 以外の関数」はスコープ外。§2.3 の例外は「移したコードを指す注記の追随」だけ。
- **なぜ**: `outDirFor` の godoc の「★本ファイル :75 のコメント自身が…」は着手前から指す先がずれていた（:75 は `main()` の `os.Exit`、指したいのは `preM2003Stems` の注記）。レビューが較正（「実装と食い違った記述がコードに残る」は高）に従って高とした。「高」の不採用には開発者確認が要るため、コメント 1 行の訂正で済むなら採るほうが小さいと判断した。
- **実装**: `cmd/seedgen/main.go:113` を「★preM2003Stems の注記自身が…」と名前で指す形にした（`f850a2e`）。振る舞い ・golden ・識別子の多重集合は不変。
- **親の裁定**: 受理（逸脱として記録）か、差し戻し（戻す）か。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| 分けた関数の置き場（§9.4-1） | (b) `main.go` の中で切り出すだけ。製造の評価＝切り出すものはどれも CLI の流れの一部で、別ファイルにすると 1 本の流れが 2 つのファイルに分かれる。将来分けるなら「stem の規則」（`preM2003Stems` ・`frozenGoldenStems` ・`preM4808Stems` と `outDirFor` ・`formatFor` ・`diffHint` ・`refusePinned`）の側が自然な切れ目 |
| 段 0 の継ぎ目（§9.4-2） | (a) prod を変えない。`t.Chdir` ・`os.Args` と `flag.CommandLine` の作り直し ・`os.Stdout` ・`os.Stderr` を一時ファイルへ。`os.Exit` の経路は子プロセス |

### 3-2 推測で進めた点（指示書 §9.2）

- 切り出した関数 ・テスト ・golden の名前と形、写しの置き場（`cmd/seedgen/testdata/character_data/`）。
- golden は SQL のバイトを sha256 ＋ サイズ ＋ 先頭 3 行で持つ（第一波の up は 146KB あり、全文を持つと数 MB になるため）。
- 生成関数の誤りの経路は、テストの中で写しの `ken.csv` の 1 行から category を不正にした CSV を作って起こした（写しは直していない）。
- 段 0 のテストのコメント 1 か所（子プロセスのカバレッジの扱い）を、段 1 のコミットの前に別コミット `a97a9d1` で訂正した。テストの動作 ・golden は変えていない。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 段 0 で固定した怪しい振る舞いを直すかどうか（新規登録の候補）

- **スラッグ案**: `seedgen-cli-partial-write-and-ignored-args`
- **何が起きるか**: §1-4 の a〜f。とくに b（down を書けないと up だけ残る）と c（索引レポートを書けないと成果物を書いた後に exit 1）は、失敗したのにファイルが残る。a は打ち間違いの引数を黙って捨てる。
- **根拠**: `cmd/seedgen/main.go` の `writeOrCheck` ・`run` の末尾 ／ golden の該当ケース。
- **割付の候補**: 後の是正のサブ（dev 専用ツールのため優先度は低い）。直すと `TestRunGolden` が赤になるので、期待値を更新して差分を報告する形になる。

### §4-2 `writeOrCheck` と `runAliases` の重複（新規登録の候補）

- **スラッグ案**: `seedgen-runaliases-write-or-check-duplicate`
- **何が起きるか**: `-check` の比較と up ・down の書き出しが、`writeOrCheck`（`run` から切り出した）と `runAliases` の中で同じ形のまま 2 か所に在る。片方だけ直すと aliases モードだけ振る舞いが食い違う。
- **根拠**: `cmd/seedgen/main.go` の `writeOrCheck` と `runAliases` の `if check {…} else {…}`。`runAliases` は指示書 §1.3 の範囲の外なので触っていない。
- **割付の候補**: §4-1 の是正と同じサブ（部分書き込みを直すなら 2 か所を同時に直す必要がある）。`runAliases` の `-check` の差分 ・書けない ・レポートを書けない、の枝は今テストで通っていない（`runAliases` 82.9%）ので、そのサブで足す。

### §4-3 レビュー低指摘の繰越（不採用 1 件）

- **低-3**（`callRun` が差し替えを `defer` で戻していない）: 不採用。直すと段 0 のテストを段 1 の後に書き換えることになり、チェックリスト §6 の重大の型に触れるため。`run` が panic してもテストは失敗として落ち、安全網の判定は変わらない。§4-1 の是正のサブでテストに手を入れるときに一緒に直す候補。

## §5 参考（触れていない=不変の証跡）

- `git diff --stat 46e5654 -- internal/ web/ character_data/ migrations/ docs/design/ go.mod go.sum Makefile` が空。
- `git diff 46e5654 -- docs/handover/followup-backlog.md` が空。
- `runAliases` ・`outDirFor`（コメント 1 行を除く）・`formatFor` ・`diffHint` ・`refusePinned` ・`printSummary` ・`renderIndexReport` の本体は不変。
- 既存のテスト `TestRefusePinned` ・`TestDiffHint`（`cmd/seedgen/main_test.go`）は不変で緑。
- 段 (ii): `make test-go-debug` ・`make test-go` ・`go vet` ・`make check-windows` ・`make test-web`（4083）・`make e2e`（513）がすべて EXIT=0（完了報告 §6）。

## §6 CHANGE 起票のたたき台

なし（振る舞いを変えていない。マイグレも作っていない）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施は設計担当）。

- **破壊確認の「赤」がコンパイルエラーでないかを確かめる。** 分岐を壊すつもりで変数を未使用にすると、`go test` は `build failed` で赤になり、テストが検出したように見える。`--- FAIL` の件数と `build failed` の有無を両方見る形にすると取り違えない。
- **子プロセスで観測するテストのカバレッジは、親に合算されうる。** Go のテストのバイナリは環境変数を通じて子のカバレッジも親の `-coverprofile` へ集める。「子の行は数字に出ない」と書く前に、そのテスト単独で測る。
- **移したコメントの走査は「指す先が今も合っているか」まで見る。** 相対の指し方の語（`E-871`）の grep だけでは、「位置は動いていないが、もともと 1 つ隣の検査を説明していた」コメントを拾えない（`M52-15` レビュー 高-2）。移した各コメントを直後の 1 文と読み合わせる。
