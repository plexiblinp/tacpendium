# M52-14 完了報告——seedgen の波 1：`internal/seedgen` の `resolveCharacter` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-14-split-seedgen-resolvecharacter.md` v1.0.0 |
| ブランチ | `claude/m52-14`（着手基点 `46e5654`。detached HEAD から開発者の許可を得て名前を付けた＝remote-ops §6.1.1） |
| コミット | 段 0 `042df45`（テストと testdata だけ）／ 段 1 `1d29fdc`（prod ＋ 分けて届くようになった分岐のテスト） |
| 作成 | 製造担当 Claude（`/ipf M52-14`）/ 2026-11-05 |

## 1. 要約

- `resolveCharacter` を手順ごとに 8 つの非公開の関数・メソッドへ分け、新しいファイル `internal/seedgen/resolve_character.go` へ移した（§9.4-1 (a)）。複雑度 / 行数は **44 / 219 → 5 / 45**。分けた先の最大は複雑度が `resolveLayerARow` の 10、行数が `resolveCharacter` の 45 で、どの関数も「複雑度 30 超 または 150 行超」には当たらない。
- 段 0 の golden `TestResolveCharacterGolden`（30 ケース）は、**入力も `testdata/` へ写して凍結し**、**分ける前の実装で作った**。段 1 の後も**書き換えずに差 0**。既存の `TestGolden_*` 17 本は現役の CSV を読んだまま（§9.4-2 (a)）で、緑。
- 関数のカバレッジは **93.0% → 分けた 9 関数すべて 100%**。golden だけで回したときは 78.9% → 97.4%（基点の実装。残りの 2 か所は公開の経路から届かない。§3.2）。
- 公開の関数は前後で同じ（`go doc -all` の差 0）。識別子の多重集合は段 0 の前と段 1 の後で差 0。
- 呼ぶ順の入れ替えを段 1 の前に 3 通り試した。2 通りは赤になり、1 通りは原理的に観測できない組だった（§3.4）。段 1 の後の破壊確認 3 本も、想定どおり赤 ／ 緑になった（§4）。
- 段 0 で固定した怪しい振る舞い: **なし**（§7 に、気づいたことを書いた）。

## 1.1 Plan の承認（§9.4 の 2 点・開発者の回答の引用）

> 問い: 「§9.4-1: 分けた関数の置き場はどちらにしますか。」
> 開発者の回答: 「**(a) 新しいファイル (Recommended)**」（選択肢の説明＝「resolveCharacter と切り出した関数を internal/seedgen/resolve_character.go へ移す」）
>
> 問い: 「§9.4-2: 既存の golden テスト 17 本の入力はどうしますか。」
> 開発者の回答: 「**(a) そのまま (Recommended)**」（選択肢の説明＝「17 本は現役の CSV を読み続ける（データの追従で赤くなる合図を残す）。本サブは写しを入力にした golden を別に足す」）

⇒ 移したのは `resolveCharacter` と、そこから切り出したものだけである。`dropCollisions` ・`keepPriorCollisions` ・`collision` ・`rushPrefix` ・`rushJoiner` は範囲の外（§1.3）なので `generate_m2002.go` に残した。そのため `generate_m2002.go` は 1,294 → **1,057 行**になったが、800 行は超えたままである。

**§9.4-1 の評価に使った材料（§3.3-8）**: clone が shallow なので、git の履歴からは取れなかった（§2-2）。代わりにコード中の注記から集めた。`resolveCharacter` の段に入った変更は、M20-02（初版）→ M20-05（SA の注記なし）→ M20-06（層 C-3）→ M35-03（rush の注記）→ M43-05（TC ・空中の表記）→ M48-08（派生技を層 A へ ・優先して残す ・他のプリセットの予約）で、**どれも表記の規則の追従**である。同じファイルの他の関数（`GenerateAliases` ・SQL の書き出し ・`RenderAliasReport` ・`noInputDerivedTargets`）は、SQL の形とデータ（キャラ ・層 C-3 の対象）の追従で変わってきた。M43-05 と M48-08 の補助は既に `generate_m4305.go` ・`generate_m4808.go` へ分かれている。

## 2. §3.3 着手前の確認の結果

| # | 項目 | 結果 |
|---|---|---|
| 1 | ブランチ ・`check-code-doc-refs.sh` | `claude/m52-14` ／ EXIT=0（指す先の無い参照は `CHANGE-008` だけ＝ベースラインどおり） |
| 2 | 今の数 | `resolveCharacter` は `generate_m2002.go:570` で複雑度 **44** ／ **219 行** ／ 関数のカバレッジ **93.0%**（golden だけで **78.9%**）／ パッケージ 88.7% ／ ファイル 1,294 行。RESEARCH（`:562` ・44 / 219 ・93.0% ・78.9% ・1,286 行）と比べると、関数の数は同じで、開始行が 8 行、ファイルが 8 行ずれた。**基準 `90765f7` の後のコミットの一覧は取れない**: `git rev-parse --is-shallow-repository` → `true`、`git log --oneline 90765f7.. -- internal/seedgen/generate_m2002.go` → `fatal: bad revision '90765f7..'`。このファイルに届く履歴は `52e057e`（2026-10-18）の 1 コミットだけである。ずれた 8 行は `resolveCharacter` より前の部分にある（関数は 219 行のまま）。どこで増えたかは特定できない。 |
| 3 | 通っていない分岐 | §3.2 の処遇の表 |
| 4 | 凍結する入力 | §3.1 |
| 5 | 切れ目 | §5.1 |
| 6 | `--dump` の前の出力 | 817 行（§5.6） |
| 7 | 段 (ii) の基準値 | 採らない（指示書 §7.2 に「採る」の指定が無い＝`rules-work-map.md` §4.46 規約 4） |
| 8 | §9.4-1 の材料 | §1.1 の末尾 |

**複雑度の数え方**: RESEARCH と同じ `gocyclo` v0.6.0 を scratchpad へ `go install` しようとしたが、自動判定で止められた（外部のコード）。そこで、gocyclo と同じ規則（1 ＋ `if` ・`for` ・`range` ・`case`〔`default` を除く〕・`select` の `case` ・`&&` ・`||`）で数える 60 行ほどの計測器を、標準ライブラリだけで scratchpad に書いた（`go/ast`。リポジトリには入れていない）。prod 全体で 30 を超える関数として **`resolveCharacter` 44 ・`cmd/seedgen.run` 39** の 2 本が出て、RESEARCH の値と一致した。行数は RESEARCH §1.2 と同じ awk（`func` の行から最初の `^}` までの差）で数えた。

## 3. 段 0——安全網（prod は触らずにコミット `042df45`）

### 3.1 足したテストと凍結した入力（期待値は基点の実装で作った）

- **テスト**: `internal/seedgen/resolve_character_golden_test.go` の `TestResolveCharacterGolden`。期待値は `internal/seedgen/testdata/m52-14-resolve-golden.json`（段 0 で 1,457,261 バイト。中-1 で行を足した後は 1,463,133 バイト）。
- **入力の写し**: `internal/seedgen/testdata/m52-14-resolve-input/{jamie,lily}.csv`。`character_data/` のファイルを、基点 `46e5654` から**丸ごと手を加えずに**写した（`cmp` で一致を確かめた）。ライセンスは、既存の `REUSE.toml` の `internal/seedgen/testdata/**`（CC-BY-SA-4.0 の層 B）が当たる（`check-migration-license.sh` EXIT=0）。
- **写すキャラの選び方（実測）**: まず全 32 CSV を一時的に写し（コミットしていない）、golden だけで回した。`resolveCharacter` は 97.4% で、残ったのは 663–665 と 785 の 2 か所（§3.2 の「到達できない」）。ただし期待値が 15,091,417 バイトになったので、大きすぎた。次に、少ないキャラで同じ 97.4% に届く組を探した: `jamie` だけ・`ryu` だけ → 95.6%（層 C-3 の 639–646 が通らない）／ `lily` だけ → 97.4%。lily（層 C-3 を持つ）に、ターゲットコンボが最も多い jamie（14 本）を足した。
- **合成の行**: 実データでは通らない分岐のために、テストの中に Go のリテラルで書いた `MoveRow` を置いた（キャラ `zz_synthetic`。写しではない）。段 0 では 26 行で、レビュー 中-1 を受けて 1 行足し、27 行になった（§10.2）。移動系の行 ・層 B と層 A の両方を持つ行 ・層 B の形の move_code を持つ派生技（中-1 で追加）・被りの組 2 つ ・派生技の被り ・command の無い派生技 ・command の無い技 ・移動系の表記と被る技 ・索引に載らない command 2 種 ・注記の付かない SA ・SA ／ CA ・描けるターゲットコンボ ・描けないターゲットコンボ ・rush 5 種（合成できる ・rush どうしの被り ・元技が空 ・元技が実在しない ・元技に表記が無い）。
- **ケース（30）**: 入力 {写し, 合成} × 規則 {numeric, srk} ×〔`GenerateAliases` × 形式 4 つ（PreM2003 ・PreM4808 ・PreM4305 ・Current）＋ Current の `WithNoInputOnly` ／ `GenerateAliasDelta` ／ `GenerateAliasRewrite`〕＝ 28 ケースと、誤りの経路 2 つ（キャラの CSV が無い ・`movementChars` が空）。
- **凍結するもの**: `AliasResult` の全フィールド（`UpSQL` ・`DownSQL` のバイト ・Rows ・Emitted ・Movement ・Unfilled ・LayerStats ・DiscardedLayerA ・SAWithoutAnnotation ・Collisions）、`RenderAliasReport` の文字列、`AliasRewrite` の全体、誤りの文言（`synthetic/srk/delta` は「既存の表記 "6" が新しい規則で変わる」で止まる。これもそのまま凍結した）。
- **更新のコマンド**: `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestResolveCharacterGolden`（既存の `goldenUpdateEnv` を使った）。

### 3.2 通っていない分岐の処遇の表（基点の coverprofile で `resolveCharacter`〔570〜789 行〕のうち count=0 のブロック）

全テストで count=0 だったのは 6 ブロック。golden だけで count=0 だったのは 19 ブロックで、残りの 13 は全テストなら通っていたもの（`priority` ・`notate` の分岐）。どちらも本サブの golden で次のとおり扱った。

| ブロック（基点の行） | 中身 | 全テスト | golden だけ | 処遇 |
|---|---|---|---|---|
| 605–606 | 移動系の行を飛ばす | 0 | 0 | **足した**（合成の `forward`。CSV の読み込みでは落ちないので、合成で混ぜた） |
| 616–618 | 層 B に空中の接頭辞を当てる | 通る | 0 | **通る（差が出る入力は無い）**（写し・Current）。層 B の `jumping_*` は既に `j.` で始まり、立ち ・しゃがみの行は空中の技ではないので、接頭辞が付いても表記は変わらない。実データでは起きない組なので、差が出る入力は足していない（レビュー 低-2） |
| 663–665 | 外れの集合に無いのに正規化キーも無い | 0 | 0 | **到達できない**（公開の経路から）。command を持つ行は、索引に載るか外れの集合に入るかのどちらかである（`moveindex.Add`）。**段 1 で `resolveLayerARow` を直接呼べば届くようになったので、テストを足した**（§5.7） |
| 668–673 | SA ／ CA に注記が付かない | 0 | 0 | **足した**（合成の `super_art_mystery`） |
| 675–687 | ターゲットコンボ ・空中の表記（描けない TC を含む） | 通る | 0 | **足した**（写しの jamie の TC 14 本 ・合成の `tc_ok` ／ `tc_odd`） |
| 700–709 | 他のプリセットの移動系の予約 | 通る | 0 | **足した**（PreM4305 ・Current） |
| 714–716 | 優先して残す衝突の解き方を選ぶ | 通る | 0 | **足した**（同上） |
| 728–730 | rush の元技が空 | 0 | 0 | **足した**（合成の `rush_no_original`） |
| 747–750 | rush の元技が実在しない | 通る | 0 | **足した**（合成の `rush_ghost`） |
| 770–772 | rush どうしの被り | 0 | 0 | **足した**（合成の `rush_crouching_light_punch` ／ `_b`） |
| 785 | 同じ move_code の穴を理由で並べる | 0 | 0 | **到達できない**（公開の経路から）。同じキャラの中で move_code が重なる入力は `validate` が止める。**段 1 で `sortResolved` を直接呼べば届くようになったので、テストを足した**（§5.7） |
| 787 | 被りを表記で並べる（2 件以上のとき） | 通る | 0 | **足した**（合成の被りの組 2 つ ・写し） |

- 足した後、基点の実装で golden だけで回すと `resolveCharacter` は **97.4%**（count=0 は 663–665 と 785 だけ）。
- 「足すほどでない」は 0 件である。

### 3.3 段 0 の 3 回（基点の実装・`042df45` の前）

```bash
for i in 1 2 3; do go test -count=1 -run '^TestResolveCharacterGolden$' ./internal/seedgen/ > $S/run$i.txt 2>&1; echo "run$i EXIT=$?"; done
make test-go > $S/go-s0.txt 2>&1; echo "test-go EXIT=$?"; grep -cE "^--- FAIL|^FAIL" $S/go-s0.txt
```

```
run1 EXIT=0
run2 EXIT=0
run3 EXIT=0
test-go EXIT=0
0
```

### 3.4 呼ぶ順の入れ替え（段 1 の前・`M-263`。基点の `generate_m2002.go` を scratchpad へ控え、`cp` で戻した）

| # | 入れ替え | 結果 |
|---|---|---|
| A | rush の合成（層 C-2）を、基底の衝突の解決より前へ動かす | **赤**（15 ケース。写しの 14 ケース全部と合成の 1 ケース）。パッケージ全体では既存の `TestGolden_FourthWave*Aliases*` ・`TestGolden_M2002NumericAliases*` ・計測のテスト 6 本も赤 |
| B | 他のプリセットの移動系の予約を、自分の移動系の予約より先に積む | **赤**（5 ケース。合成の numeric の PreM4305 ・Current ・noinput-only ・delta ・rewrite）。写しでは差が出ない。差が出るのは、移動系の表記と被る技（合成の `step_forward`）があり、その報告の出所（`forward` か `srk:forward` か）が変わるときだけである |
| C | SA の注記を、ターゲットコンボ ・空中の表記の後に付ける | **緑のまま（素通り）**。**原理的に観測できない組**として止めた（`E-872`）: 注記はカテゴリが SA ／ CA のときだけ付き、ターゲットコンボ（カテゴリ `target_combo`）には付かない。空中の接頭辞は文字列の**前**に付き、注記は**後**に付くので、`j.` ＋ (表記 ＋ 注記) と (`j.` ＋ 表記) ＋ 注記は同じ文字列になる。差が出る入力は無い |

```
swapA EXIT=1
15
swapB EXIT=1
5
swapC EXIT=0
0
```

戻した後: `cmp internal/seedgen/generate_m2002.go <控え>` → 一致。`git status --short` は新しく足した 3 つ（未コミットのテストと testdata）だけだった。

## 4. 破壊確認（§4.4。段 1 の後・1 か所ずつ。scratchpad へ控えて `cp` で戻した）

| # | 壊したもの | 結果 |
|---|---|---|
| 1 | **呼ぶ順の入れ替え**: `resolveCharacter` で `synthesizeRushRows` を、基底の衝突の解決（`resolveCollisions`）より前に呼ぶ | **赤**（15 ケース） |
| 2 | **切り出した関数の中の分岐**: `resolveLayerBRow` で、捨てた層 A の値を記録する条件 `a != text` を `a == text` にする | **赤**（27 ケース） |
| 3 | **写しの凍結**: `character_data/jamie.csv` の最初のデータ行（`standing_light_punch`）の `name_ja` を「立ち弱P(一時)」に変える | **本サブの golden は緑**（写しを読んでいる）／ **既存の `TestGolden_ThirdWaveMovesMatchesRegeneration` は赤**（現役の CSV を読む＝§9.4-2 (a) の合図が残っている） |

```
破壊1 EXIT=1
15
破壊2 EXIT=1
27
写しの凍結 本サブの golden EXIT=0
写しの凍結 既存の TestGolden_* EXIT=1
--- FAIL: TestGolden_ThirdWaveMovesMatchesRegeneration (0.01s)
```

戻した後（3 本とも）: `cmp` で控えと一致。`git status --short` の出力は空。

## 5. 段 1——分割（`1d29fdc`）と §4.3 の前後の比較

### 5.1 切れ目（名前と形は推測で置いた＝§9.2）

| 関数 | 受け取るもの | 返すもの | 元の行 |
|---|---|---|---|
| `resolveCharacter` | 変えていない | 変えていない（5 つの返り値の順と型） | 手順 1〜5 の流れと、衝突の解決 2 回だけを残した |
| `charResolver`（型） | — | — | 規則 ・キャラ ・形式から決まる 3 つの切り替え ・索引 ・積み上げる結果をまとめた |
| `indexTokens` | rows | 正規化キー ・索引の外れ | 583–597 |
| `(*charResolver).resolveBaseRows` | rows | （状態へ積む） | 603–693 のループ |
| `(*charResolver).resolveLayerBRow` | 1 行 | 当てたか | 613–628 |
| `(*charResolver).resolveDerivedRow` | 1 行 | （状態へ積む） | 634–653 |
| `(*charResolver).resolveLayerARow` | 1 行 | （状態へ積む） | 654–692 |
| `reservedAliasTexts` | rule ・priority | 予約した表記と出所 | 696–712 |
| `synthesizeRushRows` | charCode ・rush の行 ・byMove ・base ・unfilled | rush の表記 ・unfilled | 725–762 |
| `sortResolved` | base ・rush の表記 ・unfilled ・collisions | 並べた行（unfilled ・collisions はその場で並べる） | 774–787 |

- `resolveDerivedRow` の分岐の書き順は、段 1 では反転させていた。レビュー 中-2（注記と分岐の位置がずれる）を受けて、元の順（command が空 → 層 C-3 か derived-no-command ／ それ以外 → derived）へ戻した（`2531181`）。
- 返す・積む順（unfilled ・discarded ・SA の注記なし ・collisions）は元と同じにした。並べ替えが `sort.Slice`（安定でない）なので、並べる前の順を変えないためである。

### 5.2 §4.3 の表

| # | 見るもの | 結果 |
|---|---|---|
| 1 | `go test -count=1 ./...` ・debug タグ ・E2E の全数 ・凍結した golden | 緑（§6）。本サブの golden は段 1 の後も 3 回とも緑、既存の 17 本も緑（§5.3） |
| 2 | 公開の関数の名前と型 | `go doc -all ./internal/seedgen` の差 **0 行**（前は、作業ツリーを scratchpad へ写して `internal/seedgen/generate_m2002.go` だけを `042df45` の版へ戻し、`resolve_character.go` を外して取った）。`go doc -u -all` で増えたのは非公開の 8 関数 ・メソッドと型 `charResolver` だけ |
| 3 | 移したコードを指す注記 | §5.4 |
| 4 | 複雑度 ・行数 | §5.5 |
| 6 | 守られていない分岐 | 分けて届くようになった 2 つにテストを足した（§5.7） |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 **かつ**、`--dump` の前後の差 0（§5.6） |
| 10 | 出力全体の golden | 差 0（`git diff --stat 042df45 -- internal/seedgen/testdata` は空） |

### 5.3 段 1 の後の 3 回（段 0 のテストは書き換えていない）

```
golden run1 EXIT=0
golden run2 EXIT=0
golden run3 EXIT=0
TestGolden_* EXIT=0
17          ← `--- PASS: TestGolden_` の行数
0           ← `--- FAIL` の行数
test-go EXIT=0
0
```

### 5.4 移したコードを指していた注記（4 系統）

1. **旧位置（`generate_m2002.go:<行>`）**: `grep -rnE "generate_m2002\.go:[0-9]+"`（`*.go` ・`*.sh` ・`*.ts` ・`*.tsx` ・`*.md`。`docs/progress/` と `archive/` は除いた）で **7 件**。コードと scripts には 0 件。7 件はどれも文書で、設計伝達レポート（phase3 ・phase4）・アーカイブの指示書 ・`followup-backlog.md` ・本サブの指示書だった。**移した範囲を指すのは `20260911-m35-03-design-exceptions.md:77`（`:635-638` ＝ rush の注記）だけ**で、これは歴史の記録なので直していない（`D-274` (3)）。`followup-backlog.md:1805` は製造が編集しない（`D-838`）。
2. **前提の語**: `generate_m2002.go` の冒頭の注記「本ファイルは…『規則』の実体である」は、解決の部分が移ったので前提がずれる。**1 文足した**（「キャラ 1 人分の表記の解決(層の当て方 ・衝突の解き方 ・rush の合成)は resolve_character.go にある。」。識別子は書いていない）。「層順の原理」の節は、ファイルに依らない原理なのでそのままにした。
3. **素のファイル名**: コードと scripts で `generate_m2002.go` を含む行は、`generate_m2003_test.go:60`（「generate_m2002.go の 2 つの writer」＝書き出しの関数で、移していない）と、移した rush の注記の中の `generate_m2002_golden_test.go`（別のファイル）だけだった。直したものは無い。
4. **`docs/design/` の `<pkg>/<file>.go`**: `docs/design/04-notation-spec.md:881` が `internal/seedgen/generate_m2002.go`（`numeric` / `srk`）を「エイリアスを投入する生成器」として挙げている。生成器（`GenerateAliases` と SQL の書き出し）は `generate_m2002.go` に残ったので、記述は今も正しい。表記の解決が `resolve_character.go` へ移ったことを書き足すかは設計卓が決める（設計伝達レポートに書く）。

**相対の指し方**（`E-871`）: 移したコメントの中の「下で別に行う」（索引のコメント。指す先が関数の外へ出た）を、「resolveBaseRows で別に行う」に直した。他の「ここで」（`resolveCharacter` の godoc の手順 1 ・`indexTokens` の索引のコメント）・「同じ関数で解く」（手順 5。手順 3 と同じ衝突の解き方を指す）は、移した後も同じものを指しているので、そのままにした。

### 5.5 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

| 関数 | 複雑度 | 行数 | カバレッジ（全テスト） | カバレッジ（本サブの golden だけ） |
|---|---|---|---|---|
| `resolveCharacter`（前） | **44** | **219** | 93.0% | 97.4%（既存の `TestGolden_*` だけなら 78.9%） |
| `resolveCharacter`（後） | 5 | 45 | 100% | 100% |
| `indexTokens` | 6 | 20 | 100% | 100% |
| `(*charResolver).resolveBaseRows` | 8 | 24 | 100% | 100% |
| `(*charResolver).resolveLayerBRow` | 5 | 19 | 100% | 100% |
| `(*charResolver).resolveDerivedRow` | 4 | 18 | 100% | 100% |
| `(*charResolver).resolveLayerARow` | 10 | 40 | 100% | 91.3% |
| `reservedAliasTexts` | 6 | 19 | 100% | 100% |
| `synthesizeRushRows` | 5 | 41 | 100% | 100% |
| `sortResolved` | 4 | 16 | 100% | 92.3% |

- 行数は「`func` の行から最初の `^}` までの差」（RESEARCH と同じ定義）。複雑度は `resolve_character.go` だけを計測器に通して 9 本すべてを数えた。分けた後の `internal/seedgen` と `cmd/seedgen` で最大は `cmd/seedgen.run` の 39（`M52-15` の範囲）、次が `GenerateAliasRewrite` の 26 である。
- パッケージのカバレッジ: 88.7% → 93.7%（段 1 の後）→ 93.9%（Phase C の後）。表の関数のカバレッジは Phase C の後に取り直しても同じだった。
- ファイル: `generate_m2002.go` 1,294 → 1,057 行 ／ `resolve_character.go` 316 行（新。低-1 で godoc を 1 行足して 317 行）。

### 5.6 識別子の多重集合（`check-code-doc-refs.sh --dump`）

段 0 の前（基点）に 817 行を落とし、段 1 の後（本サブの注記の追随を含む）と `diff` した。**差 0**（`diff` EXIT=0）。新しい godoc と足したコメントには、識別子（`D-` ・`M-` ・`E-` ・`CHANGE-` 等）を書いていない（§4-8）。移したコメントの識別子は消さずに一緒に移した。

### 5.7 分けて届くようになった分岐のテスト（§4-6）

`internal/seedgen/resolve_character_test.go`（新）:

- `TestSortResolved_UnfilledTieBreaksByReason` — 同じ move_code の穴が理由の順に並ぶこと（基点の 785 行）。行と被りの並びも見る。
- `TestResolveLayerARow_MissingTokenIsIndexSkip` — 正規化キーが無い行を、command を補足に付けて index-skip として記録すること（基点の 663–665 行）。

どちらも今の振る舞いをそのまま期待値にした。

## 6. テスト（段 (ii)）

段 1 の後（`1d29fdc`）。出力は scratchpad へ全量を落とし、終了コードはパイプを挟まずに取った。

```bash
(cd web && pnpm install --frozen-lockfile > $S/pnpm-install.txt 2>&1; echo "pnpm install EXIT=$?")
make test-go-debug > $S/go-debug.txt 2>&1; echo "test-go-debug EXIT=$?"
echo "go FAIL=$(grep -cE '^--- FAIL' $S/go-debug.txt) ok=$(grep -c '^ok' $S/go-debug.txt) FAILpkg=$(grep -c '^FAIL' $S/go-debug.txt)"
go vet ./... > $S/vet.txt 2>&1; echo "go vet EXIT=$?"
make test-web > $S/web.txt 2>&1; echo "test-web EXIT=$?"
make e2e > $S/e2e.txt 2>&1; echo "e2e EXIT=$?"
echo "e2e ✘ lines=$(grep -c '✘' $S/e2e.txt)"
```

```
pnpm install EXIT=0
test-go-debug EXIT=0
go FAIL=0 ok=73 FAILpkg=0
go vet EXIT=0
test-web EXIT=0
 Test Files  296 passed (296)
      Tests  4083 passed (4083)
e2e EXIT=0
  513 passed (11.1m)
e2e ✘ lines=0
```

- `!debug` のファイルは触っていない。段 (i) の `make test-go` は段 0 ・段 1 の両方で EXIT=0 ・失敗 0 件（§3.3 ・§5.3）。
- E2E は、触った面（Go のその他）の決まりでは不要だが、指示書 §5 が段 (ii) に E2E を含めているので回した。`git diff --stat 46e5654 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/` の出力は空。

常設の検査（`check-artifact-integrity.sh` を 1 本目に。リリース系の 5 本は除いた。完了報告を書く前に回した値）:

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

完了報告そのものを入力に取る検査（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory`）は、報告を書いた後に回し直す（§10.3）。

### 6.1 `git diff --stat 46e5654`（新規のファイルが `+` だけかを読んだ）

```
 internal/seedgen/generate_m2002.go                 |   239 +-
 internal/seedgen/resolve_character.go              |   316 +
 internal/seedgen/resolve_character_golden_test.go  |   241 +
 internal/seedgen/resolve_character_test.go         |    71 +
 .../seedgen/testdata/m52-14-resolve-golden.json    | 41405 +++++++++++++++++++
 .../testdata/m52-14-resolve-input/jamie.csv        |   128 +
 .../seedgen/testdata/m52-14-resolve-input/lily.csv |    82 +
 7 files changed, 42244 insertions(+), 238 deletions(-)
```

`--numstat` では、新しい 6 ファイルの deletions はすべて 0。deletions があるのは `generate_m2002.go`（1 / 238＝移した 236 行 ・使わなくなった import 2 行 ／ 足した 1 行は冒頭の注記）だけである。（`docs/progress/` の報告書は、この表の後に足した。）

## 7. 判断したこと ・推測で進めた点

1. **関数 ・型 ・テスト ・testdata の名前と形は推測で置いた**（§9.2）。基底の表記を作る 3 つの段は、受け渡すもの（規則 ・キャラ ・3 つの切り替え ・索引 ・積み上げる 6 つの結果）が多い。そのため引数を並べず、非公開の型 `charResolver` のメソッドにした。
2. **期待値を 1 つの JSON にまとめた**（1.46MB）。全 32 キャラにすると 15MB になるので、カバレッジが下がらない最小の組（lily）に jamie を足した 2 キャラにした（§3.1）。比較が落ちたときは、どのケースが違うかを名前で出す。
3. **気づいたこと（怪しい振る舞いには数えない）**: `sortResolved` は 3 つとも `sort.Slice`（安定でない）で並べる。同点のときの順は、並べる前の順と実装に依る。公開の経路では、unfilled の同点（同じ move_code ・同じ理由）は `validate` が止めるので起きない。collisions の同点（同じキャラで同じ表記の被りの記録が 2 つ）は、**推測では起きない**（基底の被りの記録は表記ごとに 1 つで、rush の表記は `DR > ` で始まるため基底の表記と重ならない）。ただし実測では確かめていない。本サブの golden は 3 回とも同じ結果になった。直していない（振る舞いの変更になる）。
4. **`synthetic/srk/delta` が誤りで止まる**（合成の `step_forward` の表記 `6` が、旧い規則と新しい規則で変わる）。差分マイグレは追加だけを表せる、という今の仕様どおりの止まり方なので、文言を凍結した。
5. **複雑度は自作の計測器で数えた**（§2）。数え方は gocyclo と同じで、prod 全体の 30 超の 2 本が RESEARCH の値と一致した。

## 8. 設計伝達レポートへ渡すもの（§7.4）

設計伝達レポート `docs/handover/design-reports/20261105-m52-14-design-exceptions.md` に書いた。§1-1 前後の数 ／ §1-2 golden の差 0 と識別子の多重集合の差 0 ／ §1-3 常設の golden の表の行の原稿（「赤になるサブ」に、データの追従では赤にならないこと ・結果の型のフィールド ・固定表を書いた。依存と Go の版上げで変わる文言は凍結していない＝`E-874`）・写しの元のコミット `46e5654` ／ §1-4 怪しい振る舞い「なし」／ §1-5 設計書の `<pkg>/<file>.go` の行（`04-notation-spec.md:881`。記述は今も誤りではない）／ §4-1 followup の原稿 `seedgen-sort-slice-unstable-ties`。

## 9. ■ 併せて更新が要るもの

- CHANGE 番号の消費: なし
- マイグレの連番の消費: なし（`migrations/` は不変）
- 版を上げた文書: なし
- `M52-overview` §6 の常設の golden の表への 1 行: **設計卓が受理の手番で足す**（原稿は設計伝達レポート §1）
- `docs/design/04-notation-spec.md:881` に `resolve_character.go` を書き足すか: **設計卓が決める**（§5.4-4）
- docs-map ・code-facts: 再生成しない（`D-979`）
- 実施の状態（索引行 ・設計伝達レポート）: §10.3 に書く

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

fresh な general-purpose のサブエージェントで実施した（fork は使っていない）。報告書は `docs/progress/m52-14-review.md`。**高 0 ・中 3 ・低 4 ＝ 全 7 件。** 重大（チェックリスト §6）は 0 件。最重要ゲートの 4 点は、レビューアが自分で回して確かめた。段 0 のツリーで golden が緑であること ・入れ替え A ／ B が赤になること ・`go doc` の差 0 ・識別子の件数の差 0 の 4 つである。

### 10.2 Phase C（取り込み・自動トリアージ）

| 指摘 | 採否 | 対応 |
|---|---|---|
| 中-1 「層 B → 派生」の順を守るテストが無い | 採用 | 合成の入力に `standing_heavy_kick`（派生 ・層 B の形）を足した。期待値は分ける前の実装へ一時的に戻して作り直した（変わったのは合成の 13 ケースだけ）。入れ替えは赤 5 になった（`27c432e`） |
| 中-2 `resolveDerivedRow` の注記と分岐の位置 | 採用 | 分岐の書き順を元へ戻した（`2531181`） |
| 中-3 索引行と設計伝達レポートが無い | 採用 | Phase D で行った（§10.3） |
| 低-1 `reservedAliasTexts` の godoc | 採用 | 他のプリセットの予約も godoc に書いた（`2531181`） |
| 低-2 層 B の空中の接頭辞で差が出る入力が無い | 採用（記述の補い） | §3.2 の 616–618 の行を直した |
| 低-3 `rushPrefix` ・`rushJoiner` が `generate_m2002.go` に残る | **不採用** | §9.4-1 の決定の範囲内で、範囲の外（§1.3）を動かさないため。設計伝達レポート §4-2 に記録した |
| 低-4 `sort.Slice` が安定でない | 採用（申し送り） | 設計伝達レポート §4-1 に followup の原稿を書いた |
| 不明（自作の計測器） | 採用 | 付録 A にソースの全文を載せた |

- 「高」の不採用は 0 件（エスカレーションなし）。再レビューの往復は 0 回。採否の記録は、レビュー報告書の末尾（「取り込み結果（自動トリアージ）」）にもある。
- 取り込みでソースを変えたので、段 (ii) を回し直した。§6 の記録はこれに差し替える。golden は取り込みの後も 3 回とも緑。`--dump` は基点との差 0 だった。

```
test-go-debug EXIT=0
go FAIL=0 ok=73 FAILpkg=0
go vet EXIT=0
test-web EXIT=0
 Test Files  296 passed (296)
      Tests  4083 passed (4083)
e2e EXIT=0
  513 passed (11.3m)
e2e ✘ lines=0
```

### 10.3 Phase D（記録）と常設の検査

- `docs/progress/progress-log.md` の末尾へ索引行を足した。
- 設計伝達レポート `docs/handover/design-reports/20261105-m52-14-design-exceptions.md` を作った。
- 完了報告 ・レビュー報告 ・設計伝達レポートを `check-md-emphasis.sh` へ渡した。
- 報告を書き終えた後に回し直した検査の結果は、下に貼る。

```
check-md-emphasis EXIT=0   （完了報告 ・レビュー報告 ・設計伝達レポートの 3 本。検出: 0 行）
check-artifact-integrity EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-stop-discipline EXIT=0
check-doc-refs EXIT=0
check-code-doc-refs EXIT=0
```

- 停止規律: 上限には達していない（再レビューの往復 0 回）。未解消のまま止めた項目は無いので、§J 行の原稿は無い。

## 付録 A. 複雑度の計測器（scratchpad に置いたもの・全文）

レビューの「不明」（計測器を検証できない）に応えて載せる。`go build` してから、`find internal cmd -name '*.go' ! -name '*_test.go'` の全ファイルを引数に渡して使った。

```go
// gocyclo v0.6.0 と同じ規則で関数の循環的複雑度を数える(計測用・標準ライブラリだけ)。
package main

import (
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
)

func main() {
	fset := token.NewFileSet()
	for _, path := range os.Args[1:] {
		f, err := parser.ParseFile(fset, path, nil, 0)
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(2)
		}
		for _, d := range f.Decls {
			fd, ok := d.(*ast.FuncDecl)
			if !ok || fd.Body == nil {
				continue
			}
			c := 1
			ast.Inspect(fd, func(n ast.Node) bool {
				switch n := n.(type) {
				case *ast.IfStmt, *ast.ForStmt, *ast.RangeStmt:
					c++
				case *ast.CaseClause:
					if n.List != nil {
						c++
					}
				case *ast.CommClause:
					if n.Comm != nil {
						c++
					}
				case *ast.BinaryExpr:
					if n.Op == token.LAND || n.Op == token.LOR {
						c++
					}
				}
				return true
			})
			name := fd.Name.Name
			if fd.Recv != nil && len(fd.Recv.List) > 0 {
				t := fd.Recv.List[0].Type
				if s, ok := t.(*ast.StarExpr); ok {
					t = s.X
				}
				if id, ok := t.(*ast.Ident); ok {
					name = "(" + id.Name + ")." + name
				}
			}
			p := fset.Position(fd.Pos())
			fmt.Printf("%d %s %s %s:%d:%d\n", c, f.Name.Name, name, path, p.Line, p.Column)
		}
	}
}
```
