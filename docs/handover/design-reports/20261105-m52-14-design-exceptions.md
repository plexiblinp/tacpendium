# 設計伝達レポート（例外レポート） — `M52-14`（`internal/seedgen` の `resolveCharacter` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-05。`/ipf M52-14` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-14-split-seedgen-resolvecharacter.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m52-14`（push 済み）。着手基点 `46e5654`。段 0 `042df45`（テストと testdata だけ）→ 段 1 `1d29fdc`（prod ＋ 分けて届いた分岐のテスト）→ 取り込み `27c432e` ・`2531181` ほか |
| 関連 | 完了報告 `docs/progress/M52-14-completion-report.md` ／ レビュー `docs/progress/m52-14-review.md` |
| レビュー集計 | 高 0 / 中 3 / 低 4 ＝ 全 7 件。採用 6 / 不採用 1（低-3）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0（gocyclo は自動判定で入れられず、同じ規則の計測器を標準ライブラリだけで scratchpad に書いた＝課題として §4-5。`go.mod` 不変）／ `internal/seedgen/` の外の差分 0 ／ `character_data/` ・`migrations/` ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | 2026-11-05。§9.4-1 は **(a) 新しいファイル `resolve_character.go`** ／ §9.4-2 は **(a) 既存の 17 本はそのまま**。どちらも設計卓の推しと同じ |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-3（常設の golden の表の行の原稿）と §1-5（`04-notation-spec.md:881`）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

振る舞い ・API ・スキーマ ・生成する SQL は変えていない。指示書 §7.4 が §1 に求めた数と事実を置く。

### §1-1 前後の複雑度 ・行数 ・カバレッジ（gocyclo と同じ規則の計測器 ・`M52-RESEARCH-01` §1.2 と同じ行数の定義）

| 関数 | 前 複雑度 / 行数 | 後 複雑度 / 行数 | 関数のカバレッジ 前 → 後 |
|---|---|---|---|
| `resolveCharacter`（`generate_m2002.go:570` → `resolve_character.go:27`） | 44 / 219 | **5 / 45** | 93.0% → 100%（golden だけ: 78.9% → 100%） |
| `indexTokens`（新） | — | 6 / 20 | 100% |
| `(*charResolver).resolveBaseRows`（新） | — | 8 / 24 | 100% |
| `(*charResolver).resolveLayerBRow`（新） | — | 5 / 19 | 100% |
| `(*charResolver).resolveDerivedRow`（新） | — | 4 / 18 | 100% |
| `(*charResolver).resolveLayerARow`（新） | — | 10 / 40 | 100% |
| `reservedAliasTexts`（新） | — | 6 / 19 | 100% |
| `synthesizeRushRows`（新） | — | 5 / 41 | 100% |
| `sortResolved`（新） | — | 4 / 16 | 100% |
| パッケージ ／ ファイルの行数 | 88.7% ／ `generate_m2002.go` 1,294 行 | 93.9% ／ `generate_m2002.go` 1,057 行 ・`resolve_character.go` 317 行 | — |

- 分けた後は、どの関数も「複雑度 30 超 または 150 行超」に当たらない。
- **`generate_m2002.go` はまだ 800 行を超えている**（1,057 行）。範囲の外（`dropCollisions` ・`keepPriorCollisions` ・SQL の書き出し ・`RenderAliasReport` ・`noInputDerivedTargets`）は動かしていない。
- 計測器は、prod 全体で 30 を超える関数として `resolveCharacter` 44 ・`cmd/seedgen.run` 39 を返し、RESEARCH の値と一致した。ソースの全文は完了報告の付録 A にある。

### §1-2 golden の差 ・識別子の多重集合の差

- **golden の差 0**: `TestResolveCharacterGolden`（30 ケース）は分ける前の実装で作り、段 1 の後も書き換えずに緑だった（`-count=1` で前 3 回 ・後 3 回 ・取り込みの後 3 回）。レビュー 中-1 で合成の入力に 1 行足したときも、期待値は分ける前の実装（`042df45` の `generate_m2002.go`）へ一時的に戻して作り直した。そのとき変わったのは合成の 13 ケースだけで、写しのケースはバイトまで不変だった。
- 既存の `TestGolden_*` 17 本は、現役の CSV を読んだまま緑（§9.4-2 (a)）。
- 呼ぶ順の入れ替え: 段 1 の前に 3 通り試した。rush の合成を衝突の解決より前に動かす（赤 15）／ 他のプリセットの予約を先に積む（赤 5）／ SA の注記を空中の接頭辞の後に付ける（素通り。**原理的に観測できない組**で、注記は SA ／ CA だけに付き、接頭辞は前、注記は後に付くので文字列が同じになる）。レビュー側の入れ替え（層 B ⇄ 派生の判定）は最初は素通りだったが、中-1 で行を足した後は赤 5 になった。
- **`check-code-doc-refs.sh --dump`: 段 0 の前（基点）と取り込みの後で差 0**（817 行。新しい godoc ・テストのコメントに識別子を書いていない）。
- 公開の関数: `go doc -all ./internal/seedgen` の前後の差 0。

### §1-3 `M52-overview` §6 の常設の golden の表の行の原稿（§2.3。設計卓が受理の手番で足す）

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `TestResolveCharacterGolden` | `M52-14` | 表記の解決を通る生成関数の出力全体（30 ケース。**入力も凍結**＝`internal/seedgen/testdata/m52-14-resolve-input/` の jamie ・lily の CSV の写しと、テストの中の合成の 27 行）。規則 numeric ／ srk ×〔`GenerateAliases` × 形式 4 つ（PreM2003 ・PreM4808 ・PreM4305 ・Current）＋ Current の `WithNoInputOnly` ／ `GenerateAliasDelta` ／ `GenerateAliasRewrite`〕と、誤りの経路 2 つ。`AliasResult` の全フィールド（`UpSQL` ・`DownSQL` のバイト ・Rows ・Emitted ・Movement ・Unfilled ・LayerStats ・DiscardedLayerA ・SAWithoutAnnotation ・Collisions）・`RenderAliasReport` の文字列 ・`AliasRewrite` の全体 ・誤りの文言。期待値は `internal/seedgen/testdata/m52-14-resolve-golden.json` | 表記の規則（層の当て方 ・衝突の解き方 ・予約 ・rush の合成 ・TC ／ 空中の表記 ・SA の注記）・`preset_aliases` の SQL の書き出し ・`RenderAliasReport` の文言 ・形式の定数を変える ／ **`AliasResult` ・`AliasRow` ・`UnfilledRow` ・`AliasCollision` ・`DiscardedLayerAValue` ・`AliasRewrite` のフィールドを足す ・名前を変える**（JSON で丸ごと比べる）／ **固定表（`noInputDerivedTargets` ・`aerialTargets` ・`aerialExcluded`）の jamie ・lily の行や、`moveindex` の正規化の語彙を変える** ／ **データの追従（`character_data/*.csv` の変更）では赤にならない**（入力が写しのため。データの追従の合図は既存の `TestGolden_*` が出す）。依存と Go の版上げで変わる文言は凍結していない（誤りの文言はどれも本パッケージが作るもの） | `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestResolveCharacterGolden` |

- **写しの元のコミット**: `46e5654`（`character_data/jamie.csv` ・`character_data/lily.csv` を丸ごと写した。`cmp` で一致）。lily は層 C-3 の対象を持つ。キャラを選ぶときは、全 32 キャラのとき（97.4%）と同じカバレッジに届く最小の組を探して lily を選び、ターゲットコンボが最も多い jamie を足した（全 32 キャラだと期待値が 15MB になる）。
- **★`-run` を付けずに `TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/` を回すと、本テストの期待値も書き直される**（既存の `assertGolden` と同じ環境変数を使う）。入力が凍結されているので、規則を変えていなければ書き直してもバイトは同じになる。

### §1-4 段 0 で固定した怪しい振る舞い

なし。

- `synthetic/srk/delta` は誤り「既存の表記 "6" が新しい規則で変わる(差分マイグレは追加だけを表せる)」で止まる（合成の `step_forward`）。今の仕様どおりの止まり方なので、そのまま凍結した。

### §1-5 設計書が名指すファイル（直すのは設計卓）

- **`docs/design/04-notation-spec.md:881`**: 「エイリアスを投入する生成器は 2 本ある」として `internal/seedgen/generate_m2002.go`（`numeric` / `srk`）を挙げている。**生成器（`GenerateAliases` と SQL の書き出し）は `generate_m2002.go` に残ったので、記述は今も誤りではない。** 表記の解決（層の当て方 ・衝突 ・rush の合成）は `internal/seedgen/resolve_character.go` へ移った。書き足すかどうかは設計卓が決める。
- 他に `docs/design/` で `seedgen/generate_m2002.go` を名指す行は 0 件。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 決定 |
|---|---|
| 分けた関数の置き場（§9.4-1） | **(a) 新しいファイル `internal/seedgen/resolve_character.go`**。材料は、コード中の注記から集めた変更の履歴である（shallow clone のため git の履歴は `52e057e` の 1 コミットしか取れなかった）。`resolveCharacter` の段に入った変更（M20-02 → M20-05 → M20-06 → M35-03 → M43-05 → M48-08）は、どれも表記の規則の追従で、SQL の書き出しとは別の手番で動いてきた。移したのは `resolveCharacter` とそこから切り出したものだけである |
| 既存の golden 17 本の入力（§9.4-2） | **(a) そのまま**（現役の CSV を読む）。§4.4 の写しの凍結の確認で、`character_data/jamie.csv` を一時的に変えると、本サブの golden は緑のまま、`TestGolden_ThirdWaveMovesMatchesRegeneration` は赤になった（合図が残っていることを実測で確かめた） |

### 3-2 推測で進めた点（指示書 §9.2）

- 切り出した関数 ・型 `charResolver` ・テスト ・testdata の名前と形。基底の表記を作る 3 つの段は、受け渡すものが多い（規則 ・キャラ ・3 つの切り替え ・索引 ・積み上げる 6 つの結果）。そのため引数を並べず、非公開の型のメソッドにした。
- 実データでは通らない分岐は、写しを手で直さずに、テストの中の合成の行（キャラ `zz_synthetic`）で通した。
- 公開の経路から届かない 2 か所（同じ move_code の穴を理由で並べる ・正規化キーが無い）は、分けて直接呼べるようになったので、`resolve_character_test.go` にテストを足した（§4-6）。

## §4 設計担当が未把握の残課題・申し送り

- **4-1（新規登録の候補）スラッグ `seedgen-sort-slice-unstable-ties`**
  - 何が起きるか: `sortResolved`（`internal/seedgen/resolve_character.go:300` 付近）は、出力の行 ・穴 ・被りを `sort.Slice`（安定でない）で並べる。同点のときの順は、並べる前の順と標準ライブラリの実装に依る。
  - 再現条件 ・根拠: 公開の経路では、穴の同点（同じ move_code ・同じ理由）は `validate` が重複を止めるので起きない。被りの同点は、推測では起きない（基底の被りの記録は表記ごとに 1 つで、rush の表記は `DR > ` で始まるので基底の表記と重ならない）。ただし実測で網羅はしていない。`TestResolveCharacterGolden` は 3 回とも同じ結果だった。
  - 割付の候補と理由: 是正のサブ（振る舞いを変えるので `M52` の波の外）。`sort.SliceStable` へ変えるか、同点のキーを足すかを決める。急がない（今の入力では同点が起きない）。
  - 新規登録（レビュー 低-4）。
- **4-2（記録だけ）** `rushPrefix` ・`rushJoiner` を使うのは `resolve_character.go` だけになったが、定数は `generate_m2002.go` に残した（§9.4-1 の決定の範囲）。後でファイルを整理するときに寄せる候補である（レビュー 低-3 ＝不採用。理由は「範囲の外を動かさない」）。followup は立てない。
- **4-3（記録だけ）** 層 B の行に空中の接頭辞を当てる分岐（`resolveLayerBRow` の `cr.notate`）は、カバレッジでは通るが、表記が変わる入力は golden に無い。層 B の `jumping_*` は既に `j.` で始まり、立ち ・しゃがみの行は空中の技ではないので、実データでは起きない組である（レビュー 低-2）。
- **4-4（`seedgen` の波 2 との重なり）** `M52-15`（`cmd/seedgen` の `run`）は別のパッケージなので、本サブとファイルは重ならない。後からマージする側は、`TestResolveCharacterGolden` を回してから受理に出すこと（`M52-overview` §4-9）。
- **4-5（新規登録の候補）スラッグ `gocyclo-install-blocked-by-auto-mode`**
  - 何が起きるか: クラウドのセッションの auto mode で、複雑度を数える `go install github.com/fzipp/gocyclo/cmd/gocyclo@v0.6.0`（`GOBIN` は scratchpad。リポジトリの依存には入れない形）が、自動判定（外部のコード）で止められた。複雑度を数える手順（`M52-RESEARCH-01` §1.1 ・§1.2 ・`scripts/observe-scale-scan.sh` §2-3）が、セッションによって回らない。
  - 再現条件 ・根拠: 2026-11-05 の M52-14 のセッションで 2 回止められた（プランモードの中で 1 回 ・実装中で 1 回。2 回目の理由は「Code from External」）。M52-13 のセッションでは同じ手順で入れられていた（M52-13 完了報告 §2「gocyclo v0.6.0 は scratchpad へ入れた」）。⇒ 判定はセッションや時期で揺れる。`scripts/observe-scale-scan.sh:121-142` は、gocyclo が無いと SKIP し、cyclo 系の値を -1 にして続ける（系列が黙って欠ける）。
  - 影響: `M52-15`（`cmd/seedgen.run`）の前後の数 ・規模の定点観測の系列 ・M52 のクローズの数。自作の計測器で代わりに数えると、第三者が数え方の同一性を検証しにくい（M52-14 レビューの「不明」）。
  - 割付の候補と理由（判断は設計卓 ・開発者）: (a) 開発者が `.claude/settings.json` に、この `go install` の固定形の許可の規則を足す（設定の変更なので開発者の手番。製造は設定を変えない）／ (b) devContainer やクラウドの環境の setup で事前に入れておく ／ (c) 標準ライブラリだけの計測器をリポジトリ（`scripts/` 等）に置き、数え方を固定する（依存は増えないが、新しい道具になるので改善レーンの手番）。**急ぐのは `M52-15` の着手前。**
  - 新規登録。
  - M52-14 での代わりの手当て: 自作の計測器（gocyclo と同じ規則。完了報告の付録 A にソースの全文）。prod 全体の 30 超の 2 本（`resolveCharacter` 44 ・`cmd/seedgen.run` 39）が RESEARCH の値と一致することで較正した。
- レビューの低指摘の繰越: 低-3 だけ（4-2）。低-1 ・低-2 ・低-4 は採用した（低-2 は記述の補い、低-4 は 4-1 の申し送り）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 46e5654 -- web/ internal/api/ internal/service/ internal/repository/ internal/model/ internal/infra/ character_data/ migrations/ docs/design/` は空。
- `git diff --numstat 46e5654`: 新しいファイルの deletions は 0。deletions は `internal/seedgen/generate_m2002.go` だけ（移した行）。
- 公開の関数: `go doc -all ./internal/seedgen` の前後の差 0。
- 段 (ii)（段 1 の後）: Go ・debug ok 73 ・Vitest 4083 ・E2E 513（失敗 0。完了報告 §6）。取り込みの後の回し直しは完了報告 §10.2。

## §6 CHANGE 起票のたたき台

なし（振る舞いを変えない。マイグレの作成も無い）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **入力を凍結する golden は、写すキャラをカバレッジで選ぶと小さくできる。** 全キャラを写すと期待値が 15MB になった。全キャラのときと同じカバレッジに届く最小の組を探すと、1〜2 キャラで足りた。実データで通らない分岐は、写しを直さずに、テストの中の合成の行で通す。
- **分けて新しく生まれた「振り分けの順」（どの段を先に当てるか）は、元の golden が通らない入力でしか差を出さないことがある。** 段 0 の入れ替えの試しは「元の関数の中の順」だけでなく、「分けた後に呼び手が決める順」の候補も挙げて試すこと（`M52-14` のレビューが、層 B ⇄ 派生の順の素通りを見つけた）。
- **分けるときに分岐の書き順を入れ替えると、直前の注記が別の分岐を指すようになる**（真理値表が同じでも）。書き順は変えずに移すのを既定にする。
- **計測の道具を `go install` で都度入れる手順は、auto mode の判定で止まることがある**（同じ手順が前のセッションでは通った）。系列を取る道具は、許可の規則か環境の setup で固定しておく。
