# M52-12 完了報告: `punishfinder` の `(*service).Scan` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-12-split-punishfinder-scan.md` v1.0.0 |
| ブランチ | `claude/m52-12`（detached HEAD から開発者の許可を得て作った＝remote-ops §6.1.1） |
| 着手基点 | `010d439` |
| コミット | 段 0 `50c62f8` ／ 段 1a `cdc6b60`（そのまま移すだけ）／ 段 1b `4e768bd`（切り出し） |
| 作成日 | 2026-11-04 |

## 1. 要約

- **段 0**: `TestScanGolden` を足した。21 の場合について、`Tree` 全体、誤りの文言、読み取りの順を凍結した。期待値は分ける前の実装で作った。`Scan` の関数カバレッジは 89.2% から 100% になった。
- **段 1a**: 走査を `service.go` から新しいファイル `scan.go` へそのまま移した。消えた行と足した行は import の差を除いて一致する。
- **段 1b**: `Scan` を 7 つの非公開関数へ分けた。複雑度 ／ 行数は **42 ／ 206 → 6 ／ 31**。分けた後の最大は `buildStarters`（もとからあり、変更なし）の 17 ／ 40 で、切り出した関数の中の最大は `classifyOpponentMove` の 14 ／ 50。
- golden の差 0、`go doc -all` の差 0、識別子の多重集合（`--dump`）の差 0。公開の関数、型、interface は変えていない。

## 1.1 Plan の承認（§9.4-1・開発者の回答の引用）

- 1 回目の問い（設計卓の推し (b) を添えた）への回答：「過去のマイルストーンではなく、将来のことを考えてどちらがベストか評価して教えてください。それを聞いて判断します」
- 評価して (a) を推した（理由：走査の規則は書き込みのメソッドや JSON の型とは別の理由で変わる、パッケージの godoc がすでに 2 つの責務に分けて説明している、移すコストがほぼ 0）。2 回目の回答：**「(a) scan.go へ移す (Recommended)」**
- 計画は ExitPlanMode で承認された。gocyclo を scratchpad へ入れることも「インストールを許可する」で承認された。

## 2. §3.3 着手前の確認の結果

| # | 項目 | 結果 |
|---|---|---|
| 1 | ブランチ ・`check-code-doc-refs.sh` | `claude/m52-12` ／ EXIT=0（「どの種類もベースラインから増えていない」） |
| 2 | 今の数 | `service.go:192`、gocyclo **42**、**206 行**、関数のカバレッジ **89.2%**（パッケージ 89.9%）。RESEARCH の時点（37 ／ 184）からの差は `M43-15` が足した分。`FindStepsForCombos` の読み取りとその誤り、`laneMatches` による照合、`otherTab && !adoptedHere` の 3 つ |
| 3 | 通っていない分岐 | 11 ブロック（§3.2） |
| 4 | golden の入力 | §3.1 |
| 5 | 切れ目 | §5.1 |
| 6 | `--dump` の前 | 814 行。sha256 `97687e05e20cd7b1fe0cdeed65dcd55de8d88ad6ec2a1aed43598fc6b99e3dfd`（基点と段 0 の後で一致） |
| 7 | 段 (ii) の基準値 | §6.1 |

## 3. 段 0——安全網（`50c62f8`。prod は触っていない）

### 3.1 足したテスト

`internal/service/punishfinder/scan_golden_test.go` と `testdata/scan_golden.json` を足した。作る前に `ls` で同名のファイルが無いことを確かめた。

- 専用のフェイク `goldenRepo` と `goldenCombos` を置いた（既存の `fakeRepo` は変えていない）。repo と combos の通算で読み取りの順を記録し、n 回目の読み取りで誤りを返せる。
- 場合は 21 ある（4 × 2 ＋ 2 ＋ 1 ＋ 10）。★段 0 のコミット `50c62f8` のメッセージは「26 の場合」と書いているが誤りで、正しくは 21 である（レビュー 高-2。コミットのメッセージは書き換えられないため、ここで訂正する）。
  - ガード 2 種のそれぞれで、通常、移動の合計なし、既定プリセットなし、始動技なし（pass 2 に入らない）の 4 つ
  - 不正なガード（`air` と空文字）
  - 相手技なし
  - 読み取り 10 回のそれぞれで誤りを返すもの
- **同じ行に複数の規則が重なる入力**（推測：名前と形は製造で決めた）：
  - 移動 system 技
  - 空中攻撃かつ damage 0
  - pruned かつ damage NULL（g と b）
  - 飛び道具かつ on_block NULL（c と d）
  - 飛び道具かつ recovery 0（c と f）
  - 飛び道具かつ damage NULL（b と c）
  - 空中攻撃または移動 system 技、かつ damage NULL（完全除外と b）
  - ジャストパリィで外すコード（`drive_reversal`）について、damage NULL（b と JP 除外）、recovery NULL（JP 除外と e）、通常の値の 3 行
  - on_block が正（h）
  - 有利はあるが始動技が無い相手技
  - 同じ始動技が ground、dash、jump の 3 レーンに載る相手技
  - 「レーンが違う」と「もう一方のタブの PC 版」の両方に当たるコンボ
  - 同じコンボが複数の相手技に付き、片方だけで採用されているもの
  - 始動技の無いコンボ
  - 入力に無いコンボ id の採用
- 期待値は `TACPENDIUM_UPDATE_GOLDEN=1` を付けて基点の実装で作った。
- 指示書 §4.1 の「打ち切り ・件数」は該当しない。`Tree` がそのフィールドを持たないためで、凍結の漏れではない（レビュー 低-3）。

### 3.2 通っていない分岐の処遇の表（基点のカバレッジで `Scan` の中の count=0 のブロック、全 11 個）

| 基点の行 | ブロック | 処遇 |
|---|---|---|
| 205 | `list opponent moves` の誤り | 足した（`block/err-at-01`） |
| 209 | `list self moves` の誤り | 足した（`err-at-02`） |
| 213 | `get movement totals` の誤り | 足した（`err-at-03`） |
| 217 | `list pruned` の誤り | 足した（`err-at-04`） |
| 221 | `list starter verdicts` の誤り | 足した（`err-at-05`） |
| 236 | `list registered punishes` の誤り | 足した（`err-at-06`） |
| 308 | h: `adv <= 0` | 足した（相手技 114、on_block +2 ／ recovery −1） |
| 332 | `list combos by starter` の誤り | 足した（`err-at-07`） |
| 344 | `find steps for combos` の誤り | 足した（`err-at-08`） |
| 348 | `list adopted` の誤り | 足した（`err-at-09`） |
| 359 | `list materialized base combos` の誤り | 足した（`err-at-10`） |

「到達できない」と「足すほどでない」は 0 件。段 0 の後の `Scan` の関数カバレッジは 100.0%。

### 3.3 段 1 の前の、呼ぶ順の入れ替え（§4-10 ・M-263）

基点の実装を一時的に書き換えて golden を回し、そのたびに `cp` で戻して `cmp` で一致を確かめた。

| 入れ替え | 結果 |
|---|---|
| g（pruned）と b（damage NULL） | 赤（9 場合） |
| b と c（飛び道具） | **初回は素通りした** → 相手技 120（飛び道具かつ damage NULL）を足し、基点で期待値を作り直した → 赤（9 場合） |
| c を有利の算出の後へ移す（c と d ・f） | 赤（9 場合） |
| JP 除外と e（recovery NULL） | 赤（5 場合） |
| JP 除外を b の前へ移す | 赤（5 場合） |
| 完全除外（移動 ・空中）と b | 足した 121 ・122 で赤（9 場合） |
| 読み取りの順（pruned と verdicts） | 赤（17 場合。読み取りの順を凍結しているため） |
| a（damage 0）と g（pruned） | **素通り**。どちらも副作用の無い `continue` で、結果は論理積になる。そのため差が出る入力は存在しない |
| pass 2 のレーンの照合ともう一方のタブの判定 | **素通り**。理由は上と同じ（副作用の無い `continue` が 2 つ） |

最後に `git status --short` を確かめた。出たのは段 0 の新しいファイル 2 つの `??` だけだった（prod は戻っている）。

### 3.4 段 0 の 3 回（基点の実装）

```
run1 EXIT=0
run2 EXIT=0
run3 EXIT=0
```

（`go test -count=1 ./internal/service/punishfinder/` を 3 回）

## 4. 破壊確認（§4.4。分けた後の実装で行った。壊す前のファイルを scratchpad に控え、`cp` で戻して `cmp` で確かめた）

1. **呼ぶ順の入れ替え**：`classifyOpponentMove` の中で、c（飛び道具）の判定を h の直前へ移した。

```
break1 EXIT=1
--- FAIL: TestScanGolden (0.00s)
    scan_golden_test.go:392: block/full が golden と違う:
    scan_golden_test.go:392: block/no-totals が golden と違う:
    scan_golden_test.go:392: block/no-preset が golden と違う:
    scan_golden_test.go:392: block/no-starters が golden と違う:
    scan_golden_test.go:392: just_parry/full が golden と違う:
    scan_golden_test.go:392: just_parry/no-totals が golden と違う:
    scan_golden_test.go:392: just_parry/no-preset が golden と違う:
    scan_golden_test.go:392: just_parry/no-starters が golden と違う:
```

2. **切り出した関数の中の分岐を壊す**：`comboNodesFor` から `&& !adoptedHere` を落とした。

```
break2 EXIT=1
--- FAIL: TestScan_OtherTabPunishCounterHiddenUnlessAdopted (0.00s)
--- FAIL: TestScanGolden (0.01s)
    scan_golden_test.go:392: block/full が golden と違う:
    scan_golden_test.go:392: block/no-totals が golden と違う:
    scan_golden_test.go:392: block/no-preset が golden と違う:
```

戻した後：

```
restored
 M internal/service/punishfinder/scan.go
```

（` M` は段 1b のまだコミットしていない分割そのものである。壊した中身は残っていない。その後 `4e768bd` でコミットした）

## 5. 段 1——移動（`cdc6b60`）と分割（`4e768bd`）

### 5.1 切れ目（名前と形は推測で置いた＝§9.2）

| 関数 | 受け取る → 返す | 中身 |
|---|---|---|
| `Scan` | 公開の形は不変 | 許容値の確認 → tree を作る → `loadScanInputs` → `classifyOpponentMoves` → （始動技があれば）`attachCombos` → 平らにする |
| `loadScanInputs` | `ctx, p` → `scanInputs, error` | 6 つの読み取り（順と文言は不変）と、検証結果の索引 |
| `registeredByOpponentMove` | `[]punish.PunishEntry` → 相手技 id ごとの束 | 手動確認レーンに出す登録済みの確定反撃 |
| `classifyOpponentMoves` | `guardType, in, tree` → `accepted, starterIDSet` | pass 1 のループ |
| `classifyOpponentMove` | `om, guardType, pruned` → `adv, reason, candidate` | 除外規則 a〜h（順に意味があることを godoc に書いた） |
| `attachCombos` | `ctx, p, accepted, starterIDSet` → `error` | pass 2 |
| `loadComboIndex` | `ctx, p, starterIDSet` → `comboIndex, error` | List → FindSteps → adopted → materialized（順と文言は不変） |
| `comboNodesFor` | `st, oppMoveID, idx` → `[]ComboNode` | レーンの照合と、もう一方のタブの扱い |

- 既存のコメント（a〜h、§4.5、M43-09、M43-12、M43-15 の 2 つ）は消さずに、コードと一緒に移した。
- 切り出した関数の godoc に識別子は書いていない（§4-8）。`--dump` に差が出ていないことで裏付けた（§5.6）。
- **段 1a の一致の確かめ方**：`git diff --unified=0` の `-` 行と `+` 行をそれぞれ並べ替えて `diff` した。差は `scan.go` の `package` と import の 6 行だけだった（ログは scratchpad に置いた）。

### 5.2 §4.3 の表

| # | 見るもの | 結果 |
|---|---|---|
| 1 | `go test -count=1 ./...` ・debug タグ ・E2E の全数 ・golden | §6.2 |
| 2 | 公開の関数の名前と型 | `go doc -all ./internal/service/punishfinder` の前後の `diff` が空（`GODOC_SAME`） |
| 3 | 移したコードを指す注記 | §5.4（直したものは 0 件） |
| 4 | 複雑度 ・行数 | §5.5 |
| 5 | トランザクション | `Scan` は読み取りだけで、トランザクションを持たない（該当なし） |
| 6 | 守られていない分岐 | 分けた後の走査の 15 関数はすべて 100.0% |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0、`--dump` の前後の `diff` が空（`DUMP_SAME`） |
| 10 | golden | 前後で差 0（段 1a と段 1b の後でどちらも緑） |

### 5.3 段 1 の後の 3 回（段 0 のテストは書き換えていない）

```
run1 EXIT=0
run2 EXIT=0
run3 EXIT=0
```

### 5.4 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 結果 |
|---|---|---|
| (1) 旧位置 `service.go:<行>` | `grep -rnE "punishfinder/service\.go:[0-9]+"`（internal ・cmd ・web/src ・web/e2e ・scripts） | 0 件 |
| (2) 前提の語 | `pass 1` ・`pass 2` ・移した関数名 ・`punishfinder.Scan` | `internal/repository/punish/queries.go:68,94`、`internal/infra/migration/migrate_m3704_test.go:78,80`、`migrate_m3104_test.go:96`、`canary_punish_scan_test.go:51` が当たった。どれも名前で指しており、名前は変わっていない（`pass 1`・`pass 2` のコメントも `Scan` に残した）。直す要なし |
| (3) 素のファイル名 | punishfinder ・punish 系での `service.go` | 0 件 |
| (4) `docs/design` の `punishfinder/<file>.go` | `grep -rn "punishfinder/" docs/design` | `constants.go` ・`lane.go` ・`testdata/combo_lane_cases.json` だけだった。`service.go` も `scan.go` も載っていない。直す要なし |

### 5.5 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

- 複雑度は `gocyclo` v0.6.0（scratchpad の `GOBIN` に入れた。リポジトリの依存には足していない）で数えた。行数は `func` の行から閉じの `}` までの差で数えた（RESEARCH §1.3 と同じ定義）。

| 関数 | 複雑度 | 行数 | カバレッジ |
|---|---|---|---|
| `Scan`（前） | 42 | 206 | 89.2% |
| `Scan`（後） | **6** | **31** | 100.0% |
| `loadScanInputs` | 8 | 45 | 100.0% |
| `registeredByOpponentMove` | 2 | 15 | 100.0% |
| `classifyOpponentMoves` | 6 | 29 | 100.0% |
| `classifyOpponentMove` | 14 | 50 | 100.0% |
| `attachCombos` | 4 | 12 | 100.0% |
| `loadComboIndex` | 8 | 41 | 100.0% |
| `comboNodesFor` | 6 | 27 | 100.0% |
| `buildStarters`（変更なし） | 17 | 40 | 100.0% |

- パッケージのカバレッジは 89.9%（基点）→ 96.6%（段 0）→ 97.0%（段 1b）。
- ファイルの行数：`service.go` 594 → 225、`scan.go` 0 → 471。

### 5.6 識別子の多重集合（`check-code-doc-refs.sh --dump`）

- 基点：814 行、sha256 `97687e05…`。
- 段 1b の後：基点との `diff` が空。

## 6. テスト（段 (ii)）

### 6.1 基点の基準値（`010d439`）

出力はファイルへ全量を落とし、終了コードはパイプを挟まずに取った。`make e2e` と `make test-web` は、段 0 の作業中に背景で回した。段 0 で足したのはテストのファイルだけで、どちらにも影響しない。

```bash
cd web && pnpm install --frozen-lockfile > $S/base/pnpm-install.txt 2>&1; echo "EXIT=$?"   # EXIT=0
make test-go-debug > $S/base/go.txt 2>&1; echo "EXIT=$?"                                  # EXIT=0
grep -cE "^--- FAIL|^FAIL" $S/base/go.txt                                                 # 0（ok 73 パッケージ）
go vet ./... > $S/base/vet.txt 2>&1; echo "VET EXIT=$?"                                    # VET EXIT=0
make test-web > $S/base/web.txt 2>&1; echo "WEB EXIT=$?"                                  # WEB EXIT=0（Test Files 290 passed ／ Tests 3930 passed）
make e2e > $S/base/e2e.txt 2>&1; echo "E2E EXIT=$?"                                       # E2E EXIT=0（509 passed (11.8m)。✘ 0 件）
```

### 6.2 完了の前（`4e768bd` の後）

回した時点の HEAD は `fb4cdbf` だった（`4e768bd` に完了報告の下書きを足しただけで、ソースは同じ）。

```bash
cd web && pnpm install --frozen-lockfile > $S/after/pnpm-install.txt 2>&1; echo "EXIT=$?"  # EXIT=0
make test-go-debug > $S/after/go.txt 2>&1; echo "GO EXIT=$?"                             # GO EXIT=0
grep -cE "^--- FAIL|^FAIL" $S/after/go.txt                                               # 0（ok 73 パッケージ。基点と同じ）
go vet ./... > $S/after/vet.txt 2>&1; echo "VET EXIT=$?"                                  # VET EXIT=0
make test-web > $S/after/web.txt 2>&1; echo "WEB EXIT=$?"                                 # WEB EXIT=0（Test Files 290 passed ／ Tests 3930 passed）
make e2e > $S/after/e2e.txt 2>&1; echo "E2E EXIT=$?"                                      # E2E EXIT=0（509 passed (11.1m)。✘ 0 件）
```

`make test-go`（debug タグなし）も段 1b のコミットの前に回した。結果は `test-go EXIT=0`、FAIL は 0 件。

### 6.3 取り込みの後（`7b12614`。Phase C でソースのコメントを直したため、段 (ii) の記録をこれに差し替える）

```bash
make test-go > $S/c/go-nodebug.txt 2>&1; echo "GO-NODEBUG EXIT=$?"   # GO-NODEBUG EXIT=0（FAIL 0 ・ok 72）
make test-go-debug > $S/c/go.txt 2>&1; echo "GO EXIT=$?"             # GO EXIT=0（FAIL 0 ・ok 73）
go vet ./... > $S/c/vet.txt 2>&1; echo "VET EXIT=$?"                  # VET EXIT=0
make test-web > $S/c/web.txt 2>&1; echo "WEB EXIT=$?"                 # WEB EXIT=0（Test Files 290 passed ／ Tests 3930 passed）
make e2e > $S/c/e2e.txt 2>&1; echo "E2E EXIT=$?"                      # E2E EXIT=0（509 passed (11.2m)。✘ 0 件）
```

### 6.4 常設の検査（リリース系の 5 本を除く全数。`check-artifact-integrity.sh` を 1 本目に回した）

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

- 新しく作った報告書 3 本（本書 ・`m52-12-review.md` ・設計伝達レポート）を `bash scripts/check-md-emphasis.sh` に渡した。結果は EXIT=0、検出 0 行。
- `check-progress-log-index.sh` は、索引行を足す前は EXIT=1（予定どおり）、足した後は EXIT=0。

## 7. 判断したこと ・推測で進めた点

- **置き場**：(a) `scan.go` へ移した（§1.1。開発者が決めた）。
- **段 1 を 1a と 1b に分けた**：移動と分割を同じコミットに混ぜると、移しただけの行と変えた行の見分けがつかない。そのため 1a は移しただけにし、一致を機械的に確かめた。
- **golden 専用のフェイクを置いた**：既存の `fakeRepo` に誤りの差し込みと呼んだ順の記録を足すと、既存の 22 本のテストが使うフェイクの形が変わる。範囲を広げないため、別に置いた。
- **`classifyOpponentMove` の戻り値の形**：「出さない ／ 手動確認（理由） ／ 候補（有利）」の 3 通りを、`(adv, reason, candidate)` で表した。別の型（列挙）を作る案も考えたが、呼び手が 1 か所だけなので、この形の方が小さい（推測）。
- **怪しい振る舞い（直していない。固定して報告する）**：ジャストパリィのタブで外すコード（`drive_reversal`）は、外す判定が b（damage NULL）と c（飛び道具）より後にある。そのため damage が NULL なら、ジャストパリィのタブでも手動確認レーンに `unknown_damage` として出る（golden の相手技 111）。M31-04 の注記は「手動確認レーンにも出さない」と書いており、その意図と食い違う可能性がある。いまの seed で `drive_reversal` の damage が NULL の行があるかは調べていない。

## 8. 設計伝達レポートへ渡すもの（§7.4）

`docs/handover/design-reports/20261104-m52-12-design-exceptions.md`。§1 に前後の数、golden の差、多重集合の差、常設の golden の表の行の原稿、設計書の行（なし）を書いた。§4-1 に怪しい振る舞いを書いた。

## 9. ■ 併せて更新が要るもの

- CHANGE 番号：消費していない（なし）。
- マイグレ連番：消費していない（なし）。
- 版を上げた文書：なし。
- `M52-overview` §6 の常設の golden の表に足す行：設計卓が受理の手番で足す（原稿は設計伝達レポート §1）。
- 設計書の `<pkg>/<file>.go` の行：なし（§5.4 (4)。`scan.go` を書く必要のある設計書の行は無い）。
- `docs-map.md` ・`code-facts.md`：製造は再生成しない（`D-979`）。`code-facts` は `Scan` の所在が `scan.go` に変わるため、設計卓の再生成で追随する。
- `progress-log.md` の索引行：Phase D で足した（§10.3）。

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

- fresh subagent（fork ではない）でレビューした。報告は `docs/progress/m52-12-review.md`。
- 指摘は高 2 ・中 2 ・低 4 ＝ 全 8 件。チェックリスト §6 の重大は 0 件。
- レビューは独立に次を再現した：`git archive 50c62f8` で golden が分ける前の実装で作られていること、段 1a の行の一致、`go doc` と `--dump` の不変。

### 10.2 Phase C（取り込み・自動トリアージ）

| 指摘 | 採否 | 対応 |
|---|---|---|
| 高-1 `scan.go:282` の「冒頭」が失効 | 採用 | 「走査の入口(Scan の冒頭)」に直した（`7b12614`） |
| 高-2 golden の場合の数 26 → 21 | 採用 | §1 ・§3.1 を直した。段 0 のコミットのメッセージの誤りは §3.1 で訂正した |
| 中-1 常設の検査の出力が無い | 採用 | §6.4 に貼った |
| 中-2 常設の golden の行の原稿 | 採用 | 設計伝達レポート §1-3 |
| 低-1 golden の注記 | 採用 | コメントだけ直した（期待値とテストの処理は不変） |
| 低-2 godoc の言い方 | 採用 | 「変えると赤になる(意図した変更なら期待値を更新する)」に直した |
| 低-3 「打ち切り ・件数」が該当しない | 採用 | §3.1 に 1 行足した |
| 低-4 誤りの差し込みがブロックのタブだけ | 不採用 | 実害が無く範囲が広がるため。設計伝達レポート §4-2 に繰り越した |

- 「高」の不採用は 0 件。再レビューの往復は 0 回（上限 2）。
- 取り込みの後、`--dump` と `go doc -all` の差 0 をもう一度確かめた。golden は 3 回とも緑。段 (ii) は §6.3 で回し直した。

### 10.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾に `M52-12` の索引行を足した。
- 完了報告を書き終えた後に、報告を入力に取る検査（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）をもう一度回した（§6.4）。
- 新しく作った報告書を `check-md-emphasis.sh` に渡した（§6.4）。
