# M52-15 完了報告——seedgen の波 2：`cmd/seedgen` の `run` を分ける（CLI の通しのテストを先に）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M52-15-split-cmd-seedgen-run.md` v1.0.0 |
| ブランチ | `claude/m52-15`（開発者の許可を得て作成。セッション開始時は detached HEAD） |
| 着手基点 | `46e5654`（`Merge pull request #425`） |
| コミット | 段 0 `6714356`（テストと入力の写しだけ）→ `a97a9d1`（段 0 のテストのコメント 1 か所の訂正。§7-2）→ 段 1 `5ed5d1a`（分割）→ 以降は §10 |
| 作成日 | 2026-11-05 |

---

## 1. 要約

- **段 0**: prod を触る前に、CLI の通しのテスト 2 本を足した。
  - `TestRunGolden` は 61 ケースで、一時ディレクトリの中で `run` を呼ぶ。
  - `TestMainExitGolden` は 6 ケースで、テストのバイナリを子プロセスとして起動し、`main` を通す。
  - 入力は `character_data/` の第一波 9 キャラを `46e5654` から `cmd/seedgen/testdata/character_data/` へ写して凍結した。
  - 期待値は分ける前の実装で作った。`-count=1` で 3 回とも緑。
  - `run` の関数のカバレッジは **0.0% → 98.7%**（`TestRunGolden` 単独）。残る 1 ブロックは到達できない（§3.2）。
- **呼ぶ順の入れ替え**: 段 1 の前に 9 通りを試し、**9 通りとも golden が赤**になった。素通りしたものは無い（§3.3）。
- **段 1**: `run` を `main.go` の中で 8 つの非公開の関数（と 1 つの構造体）に分けた（開発者の選択は §9.4-1 (b)）。
  - `run` は**複雑度 39 → 12 ・158 → 57 行**。`main.go` は 493 → 561 行。
  - 分けた後のどの関数も「複雑度 30 超 または 150 行超」に当たらない。最大は `runAliases` の 13 / 63 で、これは範囲の外で手を付けていない。切り出した中の最大は `validate` の 16 / 32。
- **golden の差 0**: 段 1 の後も、段 0 のテストと golden を書き換えずに緑（3 回とも緑）。
- **識別子の多重集合**: 段 0 と段 1 の後で差 0。着手点との差は `SUB M52-15` の 3 件だけで、段 0 のテストの `-note` の引数に由来する意図した差（§5.5）。
- **公開の関数**: `go doc -all ./cmd/seedgen` の出力は前後で同じ（main パッケージで、公開の関数は無い）。
- **振る舞いは変えていない。** 段 0 で見つけた怪しい振る舞い 6 件（レビュー 低-5 で 1 件足した）は、固定して §7 に記録しただけで直していない。

---

## 1.1 Plan の承認（§9.4 の 2 点・開発者の回答の引用）

| 問い | 開発者の回答（逐語） |
|---|---|
| （入口）claude/ ブランチがありません（現在: detached HEAD・46e5654）。…claude/m52-15 を作ってよいですか | **「claude/m52-15 を作る (Recommended)」** |
| 引数 `M52-15` を docs/instructions/M52-15-split-cmd-seedgen-run.md に解決しました。このファイルで続行してよろしいですか？ | **「はい」** |
| §9.4-1: run から切り出した関数をどこへ置きますか。（1 回目） | **「コードを読める製造卓として、過去マイルストーンや設計卓推奨に関わらず判断するならどうなりますか？その評価を聞いてから私が決めます」** |
| §9.4-2: 段 0 の通しのテストをどう書きますか。（1 回目） | **「これは何の話だったか判断のために詳しく教えて」** |
| §9.4-1（2 回目。製造卓の評価＝切り出すものはどれも CLI の流れの一部で、別ファイルにすると 1 本の流れが 2 つに分かれる ／ 将来分けるなら「stem の規則」の側を出すのが自然だが範囲の外、を示した後） | **「(b) main.go の中 (Recommended)」** |
| §9.4-2（2 回目。継ぎ目が何か、(a) と (b) の代償を説明した後） | **「(a) prod を変えない (Recommended)」** |
| 計画（ExitPlanMode） | **承認**（計画ファイル `m52-15-sunny-whistle.md` のとおり） |

---

## 2. §3.3 着手前の確認の結果

| # | 項目 | 結果 |
|---|---|---|
| 1 | ブランチ ・`check-code-doc-refs.sh` | `claude/m52-15` ／ `EXIT=0`。指す先の無い参照は `CHANGE-008` の 2 件だけで、ベースラインどおり |
| 2 | 今の数（gocyclo v0.6.0 ・`M52-RESEARCH-01` §1.2 と同じ数え方。gocyclo はリポジトリの依存に足さず、scratchpad へ入れた） | `run` は複雑度 **39** ／ **158 行**（`main.go:221`）／ 関数のカバレッジ **0.0%** ／ パッケージ **5.5%**（通っていたのは `diffHint` と `refusePinned` だけ）／ `main.go` **493 行**。**RESEARCH（基準 `90765f7`）の値 39 / 158 と同じ。** |
| 2' | 基準 `90765f7` の後に `cmd/seedgen/main.go` を変えたコミット | このクローンは浅く（`git rev-parse --is-shallow-repository` → `true`）、`90765f7` に届かない（`git log 90765f7..HEAD` → `bad revision`）。届く範囲で `cmd/seedgen/` に触れたのは、grafted の境界の `52e057e` だけだった。**ただし、複雑度 ・行数 ・開始行のどれも RESEARCH と同じなので、`run` は変わっていない**（同じファイルの他の関数は確かめていない） |
| 3 | `run` の入出力 | **引数**はグローバルの `flag.CommandLine` と `flag.Parse()`（`os.Args`）から読む。<br>**読むファイル**は `-data`（既定 `character_data`）の下の `<code>.csv` だけで、作業ディレクトリからの相対パスである。固定の一覧（`migrationpin`）は `//go:embed` なので、ファイルを読まない。<br>**書くファイル**は、`outDirFor` が決める置き場の `<stem>.up.sql` ・`.down.sql`（既定は `migrations`。凍結 golden の stem は `internal/seedgen/testdata`。どちらも相対）と、`-index-report` ・`-alias-report` の先。<br>**標準出力**は `fmt.Printf` ・`fmt.Println`。`run` は標準エラーへは書かない。誤りは `error` で返す。<br>**`os.Exit`** は `main()` の `1` と、flag の `ExitOnError`（不明なフラグなどは `2`、`-h` は `0`）。<br>**⇒ prod を変えずに呼べる。** やり方は `t.Chdir(tmp)` ＋ `os.Args` と `flag.CommandLine` の差し替え ＋ `os.Stdout` ・`os.Stderr` を一時ファイルへ差し替え。`os.Exit` の経路は子プロセスで観測する |
| 4 | 通しのテストの入力 | §3.1 |
| 5 | 通っていない分岐 | §3.2 |
| 6 | 切れ目 | §5.1 |
| 7 | `--dump` の前 ・段 (ii) の基準値 | `--dump` は 817 行。段 (ii) の基準値は**採らなかった**。指示書 §7.2 は基準値を求めていない（playbook §4.46 規約 4）。着手点の直前のマージは設計卓の PR #425 の 1 本だけである |
| 8 | §9.4-1 の材料（変更の履歴） | main.go の注記によると、`run` を触ったサブは `M14-03b`（新設）・`M14-03c`（`-chars` ・`-out` ・`-note`）・`M17-02`（`derived-backfill` ・`move-commands`）・`M20-02`（`aliases` ・`-preset` ・`-movement-chars`）・`M20-03`（形式）・`M20-06`（`-noinput-only`）・`M28-02a`（`game-version`）・`M33-03`（置き場の振り分け）・`M43-07`（固定済みの拒否）。同じファイルの `outDirFor` ・`formatFor` ・`diffHint` ・`refusePinned` ・`runAliases` も、同じサブ（`M20-03` ・`M33-03` ・`M43-07` ・`M48-08`）が `run` と一緒に変えていた。変わる理由はどれも「CLI の引数と書き出しの規則」である。浅いクローンのため、コミットの単位では確かめられない |

---

## 3. 段 0——安全網（prod を触る前にコミット `6714356`）

### 3.1 足したテスト（期待値は基点の実装で作った）

**`cmd/seedgen/run_golden_test.go` の `TestRunGolden`**（期待値は `cmd/seedgen/testdata/run_golden.json`。61 ケース）

- **やり方**: ケースごとに次の順で進める。
  1. `t.TempDir()` へ写しの CSV を置く。
  2. ケースが求める置き場（`migrations/` ・`internal/seedgen/testdata/` ・`custom/` など）を作る。作らないケースもある。
  3. `t.Chdir`。
  4. `os.Args` と `flag.CommandLine`（`ExitOnError`）を作り直す。
  5. `os.Stdout` ・`os.Stderr` を別の一時ディレクトリのファイルへ差し替えて `run()` を呼ぶ。
  - 1 つのケースは**手順の列**である（例＝生成 → 同じ場所で `-check` → `OK`）。
- **凍結するもの**:
  - 手順ごとに、返した誤りの文言 ・標準出力 ・標準エラー。
  - 最後に一時ディレクトリに在るファイル（入力の写しと同じ名前 ・中身のものを除く）の相対パス ・サイズ ・sha256。SQL は先頭 3 行も持ち、SQL 以外（索引 ・alias のレポートと、テストが置いた CSV）は全文を持つ。
- **リポジトリの `character_data/` ・`migrations/` は読まない ・書かない**。パスはすべて一時ディレクトリの中の相対パスになる。
- Windows では skip する。パスの区切りと OS の誤りの文言を Linux の形で凍結しているためで、CI は ubuntu だけである。

| 群 | ケース（抜粋。全 61 件は golden の `name`） |
|---|---|
| 既定（第一波） | 生成 → `-check` で OK ／ 置き場が無く up を書けない ／ `-check` で既存のファイルが無い（凍結 golden の案内）／ `-check` ＋ `-index-report` |
| moves（`-chars` ・`-out`） | 空白を含む `-chars`（`"ken, juri"`）で生成 → `-check` ／ `-note` なし ／ 差分あり（未固定の案内）／ down だけ食い違う ／ 凍結 golden の stem（置き場の振り分け ・`-check` の案内 ・`-migrations` の明示 ・旧形式でない凍結 stem ・既定値と同じ値の明示）／ `-index-report`（書く ・書けない）／ up を書けない ／ down を書けない（`<stem>.down.sql` をディレクトリにしておく） |
| 他のモード | `derived-backfill`（生成 → `-check`）・`move-commands` ・`game-version`（＋ `-index-report`）・`aliases numeric`（`-movement-chars` ・`-alias-report` ・生成 → `-check`）・`aliases srk -noinput-only` ・`preM4808` の stem に `-migrations` を明示 ・`aliases` の凍結 stem ・不明な `-preset` ・不明な `-preset` と CSV が無いの重なり ・`aliases` で固定済み |
| 固定済みのマイグレ | 書こうとして拒否 ／ `-check` は拒否されず、固定済みの案内が出る ／ 固定済み ＋ CSV が無い（書くときは拒否が先、`-check` は読み込みの誤り） |
| 入力 | CSV が無い（2 キャラ目）／ `-data` が空 ／ `-data` を明示（既定の置き場を消してから）／ 見出しの壊れた CSV ／ 第一波の 1 キャラが無い |
| 生成関数の検証の誤り | category を不正にした 1 行の CSV（テストの中で写しの `ken.csv` の 1 行から作る。写しは直さない）を、moves ・既定ヘッダの stem ・`derived-backfill` ・`move-commands` ・`game-version` ・`aliases` へ |
| 引数の検査 | 9 通りの誤りを 1 つずつと、2 つの誤りを同時に満たす組（不明な mode ＋ `-preset` ・`-note`、`-noinput-only` ＋ `-movement-chars` ＋ `-chars` なし、`game-version` で `-out` ＋ `-note` だけ、`-out` ＋ `-note` だけ、など）／ 余分な位置引数（黙って無視される＝§7-1） |

**`cmd/seedgen/run_exit_test.go` の `TestMainExitGolden`**（期待値は `cmd/seedgen/testdata/main_exit_golden.json`。6 ケース）

- 親はテストのバイナリを `-test.run=^TestMainHelperProcess$` と環境変数 `SEEDGEN_HELPER_ARGS`（引数の JSON）を付けて起動し、終了コード ・標準出力 ・標準エラーを凍結する。子は `TestMainHelperProcess` の中で `os.Args` と `flag.CommandLine` を作り直し、`main()` を呼ぶ。
- ケース: 不明なフラグ（exit 2 ＋ 使い方の表示）・値の無いフラグ（exit 2）・bool の不正な値（exit 2）・`-h`（exit 0 ＋ 使い方）・`run` の誤り（exit 1 ＋ `seedgen: ` の前置き）・成功（exit 0 ＋ 標準出力）。
- **使い方の表示はフラグの説明文を全文で凍結する**。段 1 でフラグの定義を `parseRunFlags` へ移したが、説明文が 1 文字も変わっていないことはこのテストが示す。

**入力の写し**: `cmd/seedgen/testdata/character_data/{terry,guile,lily,ingrid,kimberly,juri,ken,mai,zangief}.csv`（`seedgen.FirstWaveOrder` の 9 キャラ・計約 105KB）。`46e5654` の `character_data/` から `cp` でそのまま写し、手で直していない。行の抜き出しもしていない（`cmp` で一致を確かめた）。

### 3.2 通っていない分岐の処遇の表

基点（`46e5654`）では、`run` の 58 ブロックがすべて count=0 だった（既存の 2 本は `run` を呼ばない）。段 0 の後に `TestRunGolden` 単独のカバレッジで残った count=0 のブロックと、`main()` の扱いは次のとおり（`go test -count=1 -run '^TestRunGolden$' -coverprofile`。行は基点の `main.go`）。

| # | 行 | 中身 | 処遇 | 理由 ・テスト |
|---|---|---|---|---|
| 1 | 280–282 | `migrationpin.Load()` の誤り → `load migration pins: %w` | **到達できない** | 固定の一覧は `//go:embed` でバイナリに入っている。誤りになるのは一覧そのものが壊れたときだけで、それは `internal/migrationpin` のテストが守る。テストから一覧を差し替える経路は無い（変えるなら prod の継ぎ目が要り、§9.4-2 (a) の外になる） |
| 2 | 72–76 | `main()`（`run` の誤り → 標準エラー ＋ `os.Exit(1)`） | **足した（子プロセス）** | `TestMainExitGolden` の `run-error` ・`success`。`-coverprofile` を付けると子の行も親のカバレッジに合算され、パッケージ全体では `main` が 100% になる（§7-2） |
| 3 | （flag の内部） | 不明なフラグ ・値の無いフラグ ・不正な bool ・`-h` の `os.Exit(2)` ・`os.Exit(0)` | **足した（子プロセス）** | `TestMainExitGolden` の 4 ケース |

残りの 57 ブロックは、すべて `TestRunGolden` で通った（`run` 98.7%）。**生成関数が返す誤り**（基点 337–339 の `if err != nil { return err }`）も、入力で起こせることを確かめて足した（`generate-invalid-*` の 6 ケース。検証の誤り `unknown category` を起こす）。

参考として範囲の外の `runAliases` は 82.9% である（`TestRunGolden` 単独。段 0 の途中で 80.0% と測ったのは `generate-invalid-aliases` を足す前の値で、取り込みで訂正した＝レビュー 低-1）。`GenerateAliases` の誤り以外の、`-check` の差分 ・書けない ・レポートを書けない、のブロックは通していない。`runAliases` は変えていないので、本サブの安全網の対象にしていない。

### 3.3 呼ぶ順の入れ替え（段 1 の前・基点の実装で。`M52-overview` §4-10 ・`M-263`）

`main.go` を scratchpad に控え、1 通りずつ入れ替えて `go test -count=1 ./cmd/seedgen/` を回し、控えから `cp` で戻した。最後に `cmp` で一致を確かめ、`git status --short` が段 0 の未コミットのファイルだけであることを見た。

| # | 入れ替え | 結果（赤になったケース） |
|---|---|---|
| S1 | 固定済みの拒否 ⇄ CSV の読み込み | 赤（`pinned-refused-before-missing-csv`） |
| S2 | 「moves 以外は `-chars` 必須」⇄「`-chars` と `-out` は対」 | 赤（`non-moves-without-chars-with-out-and-note`） |
| S3 | up ⇄ down の書き出し | 赤（`default-first-wave-no-out-dir` ・`moves-up-unwritable` ・`moves-down-unwritable`） |
| S4 | 概要の表示 ⇄ 索引レポート | 赤（`default-check-with-index-report` ・`moves-index-report` ・`moves-index-report-unwritable` ・`game-version`） |
| S5 | `-check` の比較の up ⇄ down | 赤（`default-check-missing-files` ほか 6 ケース） |
| S6 | `-note` の検査 ⇄ 対の検査 | 赤（`out-without-chars-with-note`） |
| S7 | 不明な mode ⇄ 「`-preset` 等は aliases 専用」 | 赤（`bad-mode-and-preset`） |
| S8 | 「`-noinput-only` と `-movement-chars`」⇄「moves 以外は `-chars` 必須」 | 赤（`noinput-only-with-movement-chars` ・`noinput-movement-before-chars-required`） |
| S9 | aliases への分岐を固定済みの拒否より前へ | 赤（`aliases-pinned-refused` ・`pinned-refused-before-missing-csv`） |

**素通りは 0 通り**なので、入力を足す必要は無かった。**原理的に観測できない組**は次の 3 つで、理由を書いて止めた（`E-872`）。

- 「aliases で `-preset` 必須」⇄「`-preset` 等は aliases 専用」: 条件が `mode == "aliases"` と `!= "aliases"` で排他であり、同時に満たす入力が無い。
- 固定の一覧の読み込み ⇄ 固定済みの拒否: 読み込みは誤りにならない（§3.2 #1）。
- `migDirExplicit()` を呼ぶ時点: `flag.Parse()` の後ならどこで呼んでも値は同じ。

### 3.4 段 0 の 3 回（基点の実装・`6714356` の前）

```bash
$ for i in 1 2 3; do go test -count=1 ./cmd/seedgen/ > s0-$i.txt 2>&1; echo "run$i EXIT=$?"; grep -c -- "--- FAIL" s0-$i.txt; cat s0-$i.txt; done
run1 EXIT=0
0
ok  	github.com/plexiblinp/tacpendium/cmd/seedgen	0.228s
run2 EXIT=0
0
ok  	github.com/plexiblinp/tacpendium/cmd/seedgen	0.215s
run3 EXIT=0
0
ok  	github.com/plexiblinp/tacpendium/cmd/seedgen	0.247s
$ go test -count=1 -race ./cmd/seedgen/ 2>&1 | tail -2
ok  	github.com/plexiblinp/tacpendium/cmd/seedgen	3.593s
```

（レビュー 中-1 を受けて、上は逐語の出力に差し替えた。）

### 3.5 段 1 の後（取り込みの後＝`f850a2e`）の 3 回

段 0 のテストと golden は書き換えていない。`-v` の `--- PASS` の 66 件は、既存 2 本・`TestRunGolden` 本体と 61 サブテスト・`TestMainHelperProcess`・`TestMainExitGolden` である。

```
$ for i in 1 2 3; do go test -count=1 -v ./cmd/seedgen/ > c-$i.txt 2>&1; echo "run$i EXIT=$?"; echo "  --- FAIL: $(grep -c -- '--- FAIL' c-$i.txt)  --- PASS: $(grep -c -- '--- PASS' c-$i.txt)"; tail -1 c-$i.txt; done
run1 EXIT=0
  --- FAIL: 0  --- PASS: 66
ok  	github.com/plexiblinp/tacpendium/cmd/seedgen	0.165s
run2 EXIT=0
  --- FAIL: 0  --- PASS: 66
ok  	github.com/plexiblinp/tacpendium/cmd/seedgen	0.184s
run3 EXIT=0
  --- FAIL: 0  --- PASS: 66
ok  	github.com/plexiblinp/tacpendium/cmd/seedgen	0.195s
```

---

## 4. 破壊確認（指示書 §4.4。段 1 の後のコードで。1 か所ずつ壊し、scratchpad の控えから `cp` で戻して `cmp` で一致を確かめた）

| # | 壊したところ | 結果 |
|---|---|---|
| B1 | **呼ぶ順の入れ替え**: `run` の中で `printSummary` ⇄ `writeIndexReport` | `EXIT=1`。赤＝`default-check-with-index-report` ・`moves-index-report` ・`moves-index-report-unwritable` ・`game-version` |
| B2 | **切り出した関数の中の分岐**: `splitCodes` の `TrimSpace` を外す | `EXIT=1`。赤＝`moves-chars-trim-and-check` ・`aliases-numeric-movement-report-and-check`。1 回目の壊し方はコンパイルが通らず（`declared and not used: i`）、破壊確認になっていなかった。`codes[i] = codes[i] + ""` に変えて取り直した |
| B4 | **切り出した関数の中の分岐**: `validate` の「`-noinput-only` と `-movement-chars` の併用」の検査を外す | `EXIT=1`。赤＝`noinput-only-with-movement-chars` ・`noinput-movement-before-chars-required` |
| B3 | **固定済みのマイグレを拒む規則を外す**（`run` の `refusePinned` の呼び出しを消す） | `EXIT=1`。赤＝`aliases-pinned-refused` ・`pinned-refused` ・`pinned-refused-before-missing-csv`（期待の誤り「…は固定済み…のため書かない。」が `null` になり、ファイルが書かれる） |

戻した後:

```
$ cmp main.go.s1 cmd/seedgen/main.go && echo restored   # restored（各回）
$ git status --short
（出力なし）
```

---

## 5. 段 1——分割（`5ed5d1a`）と §4.3 の前後の比較

### 5.1 切れ目（名前と形は推測で置いた＝§9.2）

| 関数（すべて `main.go`・非公開） | 受け取るもの → 返すもの | 中身 |
|---|---|---|
| `runFlags`（構造体） | — | コマンドラインの値 12 個 |
| `parseRunFlags()` | → `runFlags` | フラグの定義（名前 ・既定値 ・説明文はそのまま）と `flag.Parse()` |
| `(runFlags) validate()` | → `error` | モードと組み合わせの検査 7 つ（レビュー 低-2 で数え直した）。**順は元のまま** |
| `splitCodes(s)` | → `[]string` | `Split` ＋ `TrimSpace`（`-chars` と `-movement-chars` に 2 回書かれていたもの） |
| `(runFlags) targets()` | → `charOrder, stem` | 第一波か、`-chars` ・`-out` か |
| `loadRows(dataDir, charOrder)` | → `rowsByChar, error` | CSV を順に読む（行の通し番号もここ） |
| `(runFlags) generate(...)` | → `*seedgen.Result, error` | aliases 以外のモードの switch |
| `writeOrCheck(res, upPath, downPath, check, stem, pins)` | → `error` | `-check` の比較か、up ・down の書き出し |
| `writeIndexReport(path, ix)` | → `error` | 索引レポート |

- `run` に残したのは、上の呼び出しの並びと、固定の一覧の読み込みと拒否、aliases への分岐（移動系の投入先の決定を含む）、置き場とパスの組み立てである。
- **`runAliases` は範囲の外**（§1.3）なので変えていない。`writeOrCheck` と `runAliases` の中の書き出しはほぼ同じ形の重複だが、報告に書くだけにした（§7-4）。
- 新しい godoc には識別子を書いていない（§4-8）。移したコメント（`M43-07` ・`M20-02 レビュー H-2` ・`M14-03f` ・`M28-02a` ・`FR702` ほか）は消さずに一緒に移した。

### 5.2 §4.3 の表

| # | 見るもの | 結果 |
|---|---|---|
| 1 | `go test -count=1 ./...` ・debug タグ ・E2E の全数 ・凍結した golden | すべて `EXIT=0`（§6）。段 0 のテストは段 1 の後に書き換えずに緑 |
| 2 | 公開の関数の名前と型 | `go doc -all ./cmd/seedgen` の出力が段 0（`a97a9d1` の `main.go`）と段 1 で同じ（`diff` の出力なし） |
| 3 | 移したコードを指す注記（4 系統 ＋ 相対の指し方） | §5.4 |
| 4 | 複雑度 ・行数 | §5.3 |
| 6 | 守られていない分岐 | 分割で新しく到達できるようになったブロックは無い（§3.2 #1 は分割の後も到達できない） |
| 7 | 識別子 | `check-code-doc-refs.sh` は `EXIT=0`。`--dump` は段 0 と段 1 の後で同じ（§5.5） |
| 10 | 出力全体の golden | 段 0 と段 1 で差 0（golden のファイルは `6714356` のまま） |

### 5.3 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

| 関数 | 前 複雑度 / 行数 | 後 複雑度 / 行数 | 関数のカバレッジ（パッケージ全体のテスト） |
|---|---|---|---|
| `run` | **39 / 158** | **12 / 57** | 0.0% → 96.8% |
| `parseRunFlags`（新） | — | 1 / 21 | 100.0% |
| `validate`（新） | — | 16 / 32（取り込みでコメントが 1 行増えた） | 100.0% |
| `splitCodes`（新） | — | 2 / 7 | 100.0% |
| `targets`（新） | — | 2 / 6 | 100.0% |
| `loadRows`（新） | — | 3 / 13 | 100.0% |
| `generate`（新） | — | 5 / 19 | 100.0% |
| `writeOrCheck`（新） | — | 7 / 26 | 100.0% |
| `writeIndexReport`（新） | — | 2 / 6 | 100.0% |
| `runAliases`（範囲の外・不変） | 13 / 63 | 13 / 63 | 0.0% → 82.9% |
| `main.go`（ファイル） | 493 行 | 561 行（段 1 で 560、取り込みで 561） | パッケージ 5.5% → 96.0% |

- 複雑度は gocyclo v0.6.0。行数は `func` の行から最初の `^}` までの差で、RESEARCH と同じ定義である。
- カバレッジは `go test -count=1 -coverprofile ./cmd/seedgen/` ＋ `go tool cover -func`。前は基点 `46e5654`、後は `5ed5d1a`。
- 段 1 の後の `run` の 96.8% のうち残るのは、§3.2 #1 の 1 ブロックだけである。

### 5.4 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 結果 |
|---|---|---|
| (1) 旧位置 `seedgen/main.go:<行>` | `grep -rnE "seedgen/main\.go:[0-9]+"`（`*.go` ・`*.md` ・`*.sh` ・`*.ts` ・`*.tsx`。`docs/progress/` とアーカイブは除いた） | 8 件。すべて歴史記録（`followup-backlog.md` ・設計伝達レポート ・アーカイブの指示書 ・本サブの指示書）で、`run` の中の行を指す生きたコードのコメントは 0 件。直していない（`followup-backlog.md` は触らない＝`D-838`） |
| (2) 前提の語 | `internal/` ・`cmd/` ・`scripts/` ・`web/src/` ・`Makefile` で、`cmd/seedgen` と `run` の組を grep | 当たったのはどれも CLI の使い方（`go run ./cmd/seedgen -mode …`）か生成物のヘッダの文言で、`run` の中の手順を前提にした記述は無い |
| (3) 素のファイル名 | `scripts/check-dist-readme.sh:32` の「`cmd/seedgen/main.go` が `-check` について同じ落とし穴を明記している」 | 指す先はパッケージの doc コメント（`main.go` の先頭）と `preM2003Stems` の注記で、どちらも動かしていない。直す必要は無い |
| (4) `docs/design/` の `cmd/seedgen/main.go` | `grep -rn "seedgen/main\.go" docs/design/` | 0 件。設計書は `cmd/seedgen` をコマンドとしてだけ引いている |
| 相対の指し方 | `main.go` の中の「本ファイル」「上の」「下の」「冒頭」「ここで」「同じ関数」 | 移したコメントのうち「ここで分岐して完結させる」は、`run` の中の同じ分岐の前に残っている。**移していない `outDirFor` の注記の「本ファイル :75 のコメント」は着手前から食い違っている**（:75 は `main()` の `os.Exit` で、指したい「`-check` が恒常的に赤になり…」は `preM2003Stems` の注記の :85）。段 1 の時点では範囲の外として残したが、レビュー 高-1 を採り、取り込み（`f850a2e`）で名前で指す形に直した（§7-5）。**移した `validate` の中の「`-preset` / `-alias-report` は aliases モード専用」の注記は、1 つ前の検査の前に置かれ、後から足された 2 つのフラグも落としていた**。段 1 の走査で見落とし、レビュー 高-2 で同じコミットで直した |

### 5.5 識別子の多重集合（`check-code-doc-refs.sh --dump`）

- 着手点 → 今（全体）: **1 種 3 件の増加**（`SUB M52-15` 0 → 3）。出どころは段 0 のテスト `run_golden_test.go` の `-note` の引数 `"M52-15 golden"`（109 ・121 ・122 行）で、**意図した差**である。
- **分割による差 0**: `main.go` だけを段 0 の版（`git show HEAD:cmd/seedgen/main.go`）へ一時的に戻して `--dump` を取り、段 1 の出力と `diff` をとると、出力は無かった（818 行どうし）。戻した後は `cmp` で一致を確かめた。

### 5.6 変更統計（`E-225`。`git diff --stat 46e5654`。`docs/` を除く）

```
 cmd/seedgen/main.go                              |  212 ++-
 cmd/seedgen/run_exit_test.go                     |  126 ++
 cmd/seedgen/run_golden_test.go                   |  494 +++++++
 cmd/seedgen/testdata/character_data/guile.csv    |   89 ++
 cmd/seedgen/testdata/character_data/ingrid.csv   |   92 ++
 cmd/seedgen/testdata/character_data/juri.csv     |   74 ++
 cmd/seedgen/testdata/character_data/ken.csv      |   81 ++
 cmd/seedgen/testdata/character_data/kimberly.csv |   96 ++
 cmd/seedgen/testdata/character_data/lily.csv     |   82 ++
 cmd/seedgen/testdata/character_data/mai.csv      |   97 ++
 cmd/seedgen/testdata/character_data/terry.csv    |   71 +
 cmd/seedgen/testdata/character_data/zangief.csv  |   79 ++
 cmd/seedgen/testdata/main_exit_golden.json       |   64 +
 cmd/seedgen/testdata/run_golden.json             | 1546 ++++++++++++++++++++++
 14 files changed, 3131 insertions(+), 72 deletions(-)
```

- 新規のファイル（テスト 2 本 ・testdata 11 本）はすべて `+` だけで、deletions は 0。deletions 72 は `main.go`（`run` の分割）だけである。

---

## 6. テスト（段 (ii)）

段 (ii)。触った面は `cmd/` だけで、E2E は指示書 §5 に従って全数を回した。段 1 の後のツリー（`5ed5d1a`）で回した。出力はファイルへ全量落とした。

```bash
(cd web && pnpm install --frozen-lockfile)                       # EXIT=0（Done in 2.4s using pnpm v10.34.8）
make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"            # EXIT=0
grep -cE "^--- FAIL" go-debug.txt                                 # 0
grep -cE "^ok " go-debug.txt                                      # 73
make test-go > go.txt 2>&1; echo "EXIT=$?"                        # EXIT=0
grep -cE "^--- FAIL" go.txt                                       # 0
grep -cE "^ok " go.txt                                            # 72
go vet ./... > vet.txt 2>&1; echo "EXIT=$?"                       # EXIT=0（出力なし）
make test-web > web.txt 2>&1; echo "EXIT=$?"                      # EXIT=0
#  Test Files  296 passed (296)
#       Tests  4083 passed (4083)
make e2e > e2e.txt 2>&1; echo "EXIT=$?"                           # EXIT=0
#  513 passed (9.7m)        ✘ の行 0 件（grep -c "✘" → 0）
make check-windows > check-windows.txt 2>&1; echo "EXIT=$?"       # EXIT=0（windows の build ・vet ・debug の build）
```

常設の検査（リリース系の 5 本を除く 21 本・1 本目は `check-artifact-integrity.sh`）は、Phase D の後に回し直した値を §10.3 に貼る。

---

## 7. 判断したこと ・推測で進めた点 ・段 0 で固定した怪しい振る舞い

1. **段 0 で固定した怪しい振る舞い**（直していない。指示書 §1.3）:
   - (a) **余分な位置引数は黙って無視される**（`-check extra` は `-check` と同じ。`flag.Args()` を見ていない）。`trailing-positional-args-ignored`。
   - (b) **down を書けないと、up だけが書かれたまま止まる**（部分書き込み）。`moves-down-unwritable`。
   - (c) **`-index-report` が書けないと、SQL を書いて概要も表示した後に誤りで終わる**（exit 1 だが成果物は残る）。`moves-index-report-unwritable`。
   - (d) **`-mode game-version` の概要は moves の文言で 0 件を出す**（`投入 moves 合計 = 0 / 索引キャラ数 = 0 …`。`printSummary` に game-version の枝が無い）。`-index-report` も、空の索引のレポートを書く。`game-version`。
   - (e) **不明な `-preset` は CSV を読んだ後に検査される**ので、CSV が無いと CSV の誤りが先に出る。`aliases-unknown-preset-and-missing-csv`。
   - (f) **CSV が無いときの誤りがパスを 2 度出す**（`open character_data/nosuch.csv: open character_data/nosuch.csv: no such file or directory`。`internal/seedgen/csv.go` の wrap と `os.Open` の誤りが重なる）。`missing-csv` ほか。レビュー 低-5 で足した。
2. **段 0 のテストのコメントを 1 か所訂正した**（`a97a9d1`）。段 0 では `run_exit_test.go` に「子で通した行は親のカバレッジの数字には出ない」と書いた。段 1 の分割を作業ツリーで終えた（まだコミットしていない）時点でカバレッジを測ると、`-coverprofile` を付けたときは子の行も合算されていた（`TestMainExitGolden` 単独で `main` 100%。子は親の環境変数を引き継ぐため）。**コメントだけの訂正で、テストの動作と golden は変えていない。** 訂正のコミットを先に切り、その後に段 1 をコミットした（レビュー 低-4 で時系列を書き直した）。
3. **推測: 切り出した関数 ・テスト ・golden の名前と形 ・写しの置き場**（§9.2）。golden は SQL のバイトを sha256 ＋ サイズ ＋ 先頭 3 行で持つ。第一波の up は 146KB あり、全文を持つと期待値が数 MB になるためである。食い違いは件名と先頭行で見え、中身の差は `TACPENDIUM_UPDATE_GOLDEN=1` で作り直した後の diff ではなく、生成物そのものを比べて読む。
4. **`runAliases` は範囲の外なので触っていない。** `writeOrCheck` と `runAliases` の中の書き出し（`-check` の比較 ・up ・down の書き出し）は同じ形の重複である。まとめると `runAliases` を変えることになるので、後のサブの候補として設計伝達レポート §4 に書く。将来ファイルを分けるとしたら、自然な切れ目は「stem の規則」（`preM2003Stems` ・`frozenGoldenStems` ・`preM4808Stems` と `outDirFor` ・`formatFor` ・`diffHint` ・`refusePinned`）の側である（§9.4-1 の評価）。
5. **`outDirFor` の注記の「本ファイル :75」は着手前から指す先がずれていた**（§5.4）。段 1 では範囲の外として残したが、レビュー 高-1 を採り、取り込みで「`preM2003Stems` の注記自身が」と名前で指す形に直した（`f850a2e`）。**指示書 §1.3（`run` 以外の関数は範囲の外）からの逸脱**であり、変えたのはコメント 1 行だけである。
6. **E2E の全数を回した**。触った面は `cmd/` だけで、面の表では E2E は不要だが、指示書 §5 が全数を求めているためである。

---

## 8. 設計伝達レポートへ渡すもの（§7.4）

- §1: 前後の複雑度 ・行数 ・カバレッジ（§5.3）／ golden の差 0（§5.2）／ 識別子の多重集合（§5.5）／ 段 0 で固定した怪しい振る舞い（§7-1 の 6 件）／ 常設の golden の表の行の原稿（`TestRunGolden` ・`TestMainExitGolden`）／ 写しの元のコミット `46e5654` ／ 設計書の `<pkg>/<file>.go` の行は 0 件（§5.4 (4)）。
- §4: `writeOrCheck` と `runAliases` の重複（§7-4）／ `outDirFor` の注記を範囲の外で直した逸脱（§7-5）／ 段 0 の怪しい振る舞いを直すかどうか。
- §1 の常設の golden の行の原稿には `E-874` の観点（Go の版上げで変わる `flag` ・OS ・`encoding/csv` の文言、`migrationpin` の案内、`internal/seedgen` の生成物を凍結していること）を書く（レビュー 中-2）。

---

## 9. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE 0 ・マイグレ 0）。registry ・ボードの写しの更新は要らない。
- **版を上げた文書**: なし。
- **本サブで済ませたもの**:
  - `docs/progress/progress-log.md` へ索引行を追記済み（Phase D）。
  - 設計伝達レポート `docs/handover/design-reports/20261105-m52-15-design-exceptions.md` を作成済み。
- **設計卓の手番のもの（製造は触っていない）**:
  - `M52-overview` §6 の常設の golden の表へ `TestRunGolden` ・`TestMainExitGolden` の行を足す（原稿は設計伝達レポート §1-3）。
  - 範囲の外のコメント 1 行の訂正の裁定（同 §2-1）。
  - `docs-map.md` ・`code-facts.md` の再生成（`D-979`）。

---

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

- fresh subagent（fork ではない）が、レビュー報告書 `docs/progress/m52-15-review.md` を作成した。
- 指摘は **高 2 ・中 2 ・低 5 ＝ 9 件**。チェックリスト §6 の重大は 0 件。
- レビュアーは `go test -count=1 ./cmd/seedgen/`（3 回）・gofmt ・go vet ・`check-code-doc-refs.sh` を自分で回し、基点と `5ed5d1a` の diff を 1 行ずつ突き合わせて振る舞いの差が無いと判定した。入力の写し 9 件を基点と `cmp` で照合した。

### 10.2 Phase C（取り込み・自動トリアージ）

- **採用 8 件 ・不採用 1 件（低-3）。「高」の不採用は 0 件。** 各件の理由は、レビュー報告書の末尾「取り込み結果（自動トリアージ）」に書いた。
  - 高-1 ・高-2: コメント 2 か所を直した（`f850a2e`。高-1 は範囲の外＝§7-5）。
  - 中-1: §3.4 を逐語の出力に、§3.5 を足し、§6 に数えたコマンドを足した。
  - 中-2: 設計伝達レポート §1-3 に `E-874` の観点を書いた。
  - 低-1 ・低-2 ・低-4 ・低-5: 本報告を直した。
  - 低-3: 不採用（段 0 のテストを段 1 の後に書き換えることになるため。設計伝達レポート §4-3）。
- 取り込みの Go の差はコメントだけである（`//` 以外の差分行は 0）。
- 取り込みの後の段 (ii) は Go の分だけ回し直した。`web/` ・`internal/` に差が無いので、Vitest ・E2E は回し直していない。

```
go test -count=1 -v ./cmd/seedgen/      # 3 回とも EXIT=0 ・--- FAIL 0 ・--- PASS 66（§3.5）
make test-go-debug > go-debug-c.txt 2>&1; echo "EXIT=$?"   # EXIT=0
grep -cE "^--- FAIL" go-debug-c.txt     # 0
grep -cE "^ok " go-debug-c.txt          # 73
bash scripts/check-code-doc-refs.sh --dump   # 取り込みの前と diff 0
git diff --stat 46e5654 -- web/ internal/    # 出力なし
```

- 再レビューは行っていない（往復 0 回 ・上限 2）。停止規律の原稿は無い（未解消の指摘が無い）。

### 10.3 Phase D（記録）と常設の検査

- `progress-log.md` へ索引行を追記した。
- 常設の検査は、本報告を書き終えた後に回す（リリース系の 5 本を除く 21 本。1 本目は `check-artifact-integrity.sh`）。結果は下のとおり。

```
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
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```
