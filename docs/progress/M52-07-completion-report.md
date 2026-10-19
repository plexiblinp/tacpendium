# M52-07 完了報告——Go の波 3：セットプレイの自動提案 `setplay.SuggestForCombo` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-07-split-setplay-suggestforcombo.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-07-review-checklist.md` v1.0.0 |
| ブランチ ・着手基点 | `claude/ipf-m52-07-k6p2cu` ・`fb31d38` |
| 実施 | 2026-10-16 ・製造（`/ipf M52-07`＝`implement_plan_full`） |
| 触った面 | Go のサービス層（`internal/service/setplay/`）。§2.3 の例外で、範囲の外のコメント 2 か所（`internal/api/setplay/handler_cancel_test.go` ・`web/src/features/setplay/components/SetplayLimitationNotice.tsx`） |

---

## 1. 要約

- **`SuggestForCombo` を範囲の外へ出した。** 複雑度 33 ／ 159 行 → **8 ／ 44 行**。切り出した 6 関数のうち最大は `suggestTargets` の **12 ／ 43 行**（§3.4）。
- **置き場は §9.4-1 (a)**（開発者の選択）。新しいファイル `suggest_for_combo.go` を作った。`service.go` は 1,196 行 → **1,034 行**。コミットは「そのまま移す」と「切り出す」に分けた（§2.3）。
- **振る舞いは変えていない。** 次の 4 つが前後で差 0（§3）。
  - 出力全体の golden（45 通り）
  - `go doc -all`
  - `--dump`
  - 文字列リテラル ・既存のコメント
- **段 0 の安全網**: 出力全体の golden と、未到達の分岐を通すテスト 5 本を足した。`SuggestForCombo` のカバレッジは 87.6% → **100%**、パッケージは 92.3% → 95.3%。
- **破壊確認で golden の穴が 1 つ見つかり、埋めた**（§4）。最初の golden（KA 40 以下・43 通り）は、`refineProposals` と `rank` の呼ぶ順の入れ替えを素通りした。KA 50 の 2 通りを足して、golden だけが赤になることを確かめた。足した 2 通りの期待値も、基点の実装で作った。

## 1.1 Plan の承認（§9.4 の 1 点・開発者の回答の引用）

2026-10-16、AskUserQuestion への開発者の回答（逐語）:

```
M52-07 の計画を承認しますか？ §9.4-1（分けた関数の置き場）もあわせて選んでください。 ="詳しく教えて。特になぜ移す方が推奨か"
（(a) を推す理由 3 点 ・弱点と手当て ・(b) が勝る点を説明した後）
§9.4-1 の置き場を選んで、計画を承認しますか？ ="(a) 新ファイルへ移す (Recommended)"
```

- 説明で示した手当て（「そのまま移す」と「切り出す」のコミットを分ける）は、そのとおり行った。
- 説明で示したファイル名（`M52-03` に倣い `suggest_for_combo.go`）も、そのとおりにした。

## 2. 段 0——安全網（§4.1。prod を触る前にコミット `abd4878`）

### 2.1 出力全体の golden（§4-10）

| ファイル | 中身 |
|---|---|
| `setplay/suggest_for_combo_golden_test.go` | `TestSuggestForComboGolden`。入力 × 設定ごとに `SuggestForCombo` を呼び、結果を JSON にして比べる |
| `setplay/testdata/suggest_for_combo_golden.json` | 期待値（34,831 行） |

**比べるもの**:
- 提案の全フィールド（ステップ ・S ・N ・着弾 ・持続 ・採用済み ・モード ・G ・Remain）と、非公開の `sortName` ・`recipeHash` ・`withoutParentsHash`
- `Truncated` ・`TotalFound` ・`Reason` ・誤りの文言
- 読み取りを呼んだ順
- **重複判定を呼んだ順（ハッシュの列）**

**fixture**（`goldenMoves`）: 次を 1 つにまとめた 15 行の技と派生 2 行。
- チェーン員 3 つ（合成単位 ・隣り合い ・重複のまとめが出る）
- through の派生と、その親（キャラ固有の接近技）
- ラッシュ版と元技
- 投げ ・弾 ・ダメージ 0 ・単独で出せない派生 ・最速で当てられない技 ・全体フレームの無い技 ・移動 system 技
- on_block の正 ・0 ・負 ・NULL

**設定は 45 通り**:
- 重ねる: 既定 ／ 全種別 ＋ ダメージ 0 ／ NMin ・NMax ／ NMax<NMin ／ sort=target ＋ Limit ／ Limit ＋ 採用済み ／ Limit>3000 ／ KA 0 ／ 種別なし
- 汚連携: 既定 ／ G 範囲 ＋ Limit ／ GMin>GMax ／ ガード時 0F 以上の無視
- 繋ぎだけ: Remain 0 ／ Remain ＋ Limit ／ 連打キャンセル ／ 接近
- 安全上限: 単位の上限 ・エンジンの上限で `truncated`（3 モード）
- 絞り込み: 3 つを単独と AND（＋ Limit ＋ 採用済み）
- TargetMoveID: through ／ system ／ ダメージ 0 の技を gap で
- 早期の戻り: KA NULL ／ 負 ／ Remain 負 ・＝KA ・＞KA ／ filler 以外での Remain の無視
- 誤り: コンボ未検出 ／ コンボ ・候補 ・派生 ・code の読み取り ／ 重複判定（1 回目 ・親を除いた 2 回目 ・繋ぎだけ）
- KA 50 の 2 通り（§4 で足した）

**段の結果を同じ行に重ねた**: 採用済みの印を、Limit の内側と外側 ・絞り込みに残る行 ・親を除いた並び ・Limit 3 と 3 つの絞り込みが重なる行に置いた。Limit の外側の行は、重複判定が呼ばれないこと（呼んだ順の列）で見える。

- 更新は既存と同じ `TACPENDIUM_UPDATE_GOLDEN=1`。
- **`.go` には識別子を書いていない**（`--dump` は段 0 の後も差 0。§3.1）。

### 2.2 未到達の分岐の処遇の表（§1.2-1 (a)。全 11 ブロック＝基点のカバレッジのプロファイルで count=0 のもの）

| 基点の行 | 中身 | 処遇 | テスト |
|---|---|---|---|
| 329 | FindByID が NotFound 以外の誤りを返す | **足した** | golden `combo_read_error` |
| 362 | 候補の読み取りの誤り | **足した** | golden `candidates_error` |
| 367 | 派生の読み取りの誤り | **足した** | golden `derivations_error` |
| 382 | キャラ code の読み取りの誤り | **足した** | golden `character_code_error` |
| 393 | 繋ぎの単位を作る途中の取り消し | **足した** | `TestSuggestForCombo_CanceledWhileBuildingFillerUnits` |
| 421 | 当てる技ごとの取り消しの確認 | **足した** | `TestSuggestForCombo_CanceledBeforeFirstTarget` |
| 440 | エンジンが取り消し以外の誤りを返した当てる技を読み飛ばす | **足した**（`runEngine` の差し替え。本番では当てる技を事前に絞るため通常到達しない） | `TestSuggestForCombo_EngineErrorSkipsTarget` |
| 446 | 行を作るループの中の取り消し（確認の間隔ごと） | **足した**（間隔を超える数の提案を返すエンジンの差し替え。Plan では実測の入力が見つからなければ「足すほどでない」としていたが、差し替えで足りた） | `TestSuggestForCombo_CanceledWhileBuildingProposals` |
| 452 | 当てる技のループの後の確認 | **足した**（当てる技 0 件） | `TestSuggestForCombo_CanceledAfterTargetLoop` |
| 469 | Limit > 3000 を丸める | **足した** | golden `meaty_limit_over_max_ka28` |
| 477 | 採用済みの判定の誤り | **足した** | golden `dup_error_*` 3 通り |

- 「到達できない」「足すほどでない」は 0 件である。
- 段 0 の後、`SuggestForCombo` のカバレッジは 100.0%（golden 単独では 92.1%）。
- `-count=1` で 3 回、どれも緑だった（段 0 のコミットの時点・§4 で足した後の時点の両方）:

```
RUN1 EXIT=0 ok  github.com/plexiblinp/tacpendium/internal/service/setplay 1.562s
RUN2 EXIT=0 ok  github.com/plexiblinp/tacpendium/internal/service/setplay 1.411s
RUN3 EXIT=0 ok  github.com/plexiblinp/tacpendium/internal/service/setplay 1.399s
（4fb283f の時点）RUN1 1.541s ／ RUN2 1.661s ／ RUN3 1.541s すべて ok
```

### 2.3 コミットの順

| コミット | 中身 | prod |
|---|---|---|
| `abd4878` | 段 0（golden 43 通り ・分岐のテスト 5 本） | 触らない |
| `e119736` | `SuggestForCombo` を `suggest_for_combo.go` へそのまま移す | 移動だけ |
| `f49ae69` | 手順ごとに切り出す ＋ 注記 2 か所の追随 | 分割 |
| `4fb283f` | golden に KA 50 の 2 通りを足す（§4） | 触らない |

- `e119736` は、移した 160 行を基点の 323〜482 行と `diff` で突き合わせ、差 0 だった（`MOVE-IDENTICAL`）。`service.go` 側に足した行は 0 行（`git diff | grep -c '^+[^+]'` → 0）。
- `abd4878` のコミットメッセージには「44 通り」と書いたが、その時点の実数は **43 通り**であった（書き違い。コミットは書き換えていない）。

## 3. §4.3 の前後の比較（完了条件 1〜10）

| # | 見るもの | 結果 |
|---|---|---|
| 1 | `go test -count=1` の全数 ・E2E の全数 ・凍結した golden | 緑（§6） |
| 2 | 公開の関数の名前と型 | `go doc -all ./internal/service/setplay` の前後差 0（§3.2） |
| 3 | 移したコードを指す注記 | 4 系統で走査した。直したのはコメント 2 か所（§3.3） |
| 4 | 複雑度 ・行数 | §3.4 |
| 5 | トランザクション | 該当なし（`SuggestForCombo` は読み取りだけで、トランザクションを持たない） |
| 6 | 守られていない分岐 | 該当なし。`M52-02` の 10 ブロックは `service/combo` と `comboio` にある。本関数の未到達 11 ブロックは段 0 ですべて足した（§2.2） |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 **かつ** `--dump` の前後差 0（§3.1） |
| 8 | 足したコメントに識別子を書かない | 新しい godoc 7 本 ・構造体のコメント ・テストの 3 ファイルに識別子は無い（`--dump` の差 0 が裏づけ） |
| 9 | 並列のサブの検査 | 並列可の `M52-08` ・`M43-10` ・`M53-02` は、基点の時点で検査を足していない。本サブの常設の検査の全数は §6.3 |
| 10 | 出力全体の golden | 前後で差 0。期待値は基点の実装で作った（§2.1 ・§4） |

### 3.1 識別子の多重集合（`--dump`）

```
bash scripts/check-code-doc-refs.sh --dump > dump-before.tsv     → EXIT=0 lines=770（基点 fb31d38）
bash scripts/check-code-doc-refs.sh --dump | diff dump-before.tsv - && echo DUMP-SAME
  → DUMP-SAME（段 0 の後 ／ 分割の後 ／ 注記を直した後 の 3 回）
bash scripts/check-code-doc-refs.sh   → EXIT=0（基点 ・分割の後とも）
```

### 3.2 公開の API

```
go doc -all ./internal/service/setplay > doc-before.txt   （基点 fb31d38）
go doc -all ./internal/service/setplay > doc-after.txt    （分割の後）
diff doc-before.txt doc-after.txt && echo GODOC-SAME   → GODOC-SAME
```

`SuggestForCombo` の公開の面は、`Service` インターフェースのメソッド（`service.go` に残る）だけである。実装の受け手 `*service` は非公開なので、`go doc` に出るものは変わらない。

### 3.3 移したコードを指していた注記（4 系統）

走査の範囲は `*.go` ・`*.ts` ・`*.tsx` のリポジトリ全体（Go とフロントの両方）。

| 系統 | 走査 | 件数 | 処置 |
|---|---|---|---|
| (1) 旧位置 | `grep -rnE "service\.go:[0-9]+" --include=*.go --include=*.ts --include=*.tsx . \| grep -i setplay` | 4 | **直さない**。4 件とも `service.go:144`（`moveTargetType` を指す。基点で既に 171 行目にずれていた失効）。関数は動かしていないが、`service.go` の import を 1 行消したため 170 行目へ 1 行ずれた（レビュー 低-1 で訂正）。本サブが生んだ失効ではない（§7 ・§8 に書く） |
| (2) 前提の語 | `grep -rnE "SuggestForCombo" --include=…` | 91 | 呼び出しとテスト名が大半。置き場や位置を述べるものは無かった |
| (3) 素のファイル名 | `grep -rnE "(setplay/)?service\.go" …` から行番号付きを除き、setplay ・提案に関わる行 | 2 | **2 か所とも直した**（下表。コメントのみ・§2.3） |
| (4) `docs/design/` | `grep -rnoE "setplay/service\.go[^ ]{0,20}\|SuggestForCombo" docs/design` | **0** | 設計卓が直す行は無い |

| ファイル | 直したもの |
|---|---|
| `internal/api/setplay/handler_cancel_test.go:54` | 「包んだ context.Canceled を返す(service.go の形)」の `service.go` → `suggest_for_combo.go`（`suggest: %w` で包む箇所が移った） |
| `web/src/features/setplay/components/SetplayLimitationNotice.tsx:16` | 制約の実装の在りかに `suggest_for_combo.go` を足した（KA NULL ／ 負 KA の扱い ・受理帯の差し替え ・打ち切りの注記〔(d)〜(g)〕が移った。当てる技の列挙規則〔(b)〕と定数は `service.go` に残る） |

**Phase C で直したもの（レビュー 高-1）**:
- `web/src/locales/ja.json` ・`en.json` の 999 行目の `_marker` に、`suggest_for_combo.go` を足した（「打ち切り(internal/service/setplay/service.go ・suggest_for_combo.go)」）。
- Phase A では「ロケールはコメントではない」として触らず、設計卓へ渡すつもりであった。
- `_marker` は画面に出ない開発者向けのマーカー（JSON はコメントを持てないため、キーで書いている）であり、§2.3 の「注記の追随」に当たると判断し直した（§10.2）。
- 打ち切りの定数（`engineSafetyCap` ・`defaultLimit` ・`maxLimit`）は `service.go` に残るので、2 つのファイルを並べた。

### 3.4 複雑度 ・行数 ・関数のカバレッジ（前 → 後）

- 複雑度は `gocyclo` v0.6.0（scratchpad の `GOBIN`。リポジトリの依存には足していない）で数えた。
- 行数は `M52-RESEARCH-01` §1.2 と同じ「開始行から次の `^}` までの差」で数えた。
- カバレッジは `go test -count=1 -coverprofile ./internal/service/setplay/` と `go tool cover -func` で取った。

| 関数 | 複雑度 | 行数 | カバレッジ |
|---|---|---|---|
| `SuggestForCombo`（前・`service.go:323`） | 33 | 159 | 87.6% |
| `SuggestForCombo`（後・`suggest_for_combo.go:17`） | **8** | **44** | 100.0% |
| `findComboForSuggest` | 4 | 15 | 100.0% |
| `checkSuggestPreconditions` | 6 | 22 | 100.0% |
| `loadSuggestMaterial` | 8 | 53 | 100.0% |
| `suggestTargets` | 12 | 43 | 100.0% |
| `targetOptions` | 2 | 11 | 100.0% |
| `limitProposals` | 4 | 11 | 100.0% |

| ファイル ・パッケージ | 前 | 後 |
|---|---|---|
| `service.go` の行数 | 1,196 | 1,034 |
| `suggest_for_combo.go` の行数 | — | 254 |
| パッケージのカバレッジ | 92.3% | 95.3% |

- `setplay` の prod で範囲（30 超 または 150 行超）に入る関数は無くなった。
- 残る最大は `buildFillerUnits` の 24（触っていない）。

### 3.5 振る舞いを変えていないことの確かめ方（読んで確かめたこと）

- **呼ぶ順は元の本文と同じ**: コンボの読み取り → KA が NULL → 負 KA → モードの既定 → filler の Remain → 候補 → 派生 → code → 単位の構築 → （filler なら分岐）→ 当てる技のループ → ループ後の確認 → 仕上げ → rank → totalFound → 切る → 採用済み。
  - 読み取りの順は golden の `readerCalls` でも固定した。
- **取り消しの部品（probe）は 1 つのままである。** `loadSuggestMaterial` で作り、同じものを `suggestTargets` へ渡す。単位の構築で数えた回数を、当てる技のループが引き継ぐ形は変わらない。`TestService_CancelMidway_AllPaths` が、取り消しを観測した回数まで見て緑である。
- **文字列リテラルの多重集合は、`return "", …` の空文字 3 つを除いて同じ**（下の差分）。空文字 3 つは `checkSuggestPreconditions` が早期に返すときのモードの値で、呼び手は使わない。
- **既存のコメントは 1 行も消えていない**（行の頭と行の末尾のコメントの両方を、ソートして突き合わせた）。

```
diff <(移す前のリテラル) <(後のリテラル)   → 「> ""」が 3 行だけ
diff <(移す前の // 以降) <(後の // 以降) | grep "^<"   → 0 行
```

- **変えた制御の形は 1 つ**: 早期の戻りを「(mode, early, err) を返し、呼び手が `early != nil || err != nil` で返す」形にした。元の 3 つの `return` と同じ値を返す。

## 4. 破壊確認（§4.4）

`suggest_for_combo.go` を一時的に壊し、`go test -count=1 ./internal/service/setplay/` を回した。毎回 scratchpad のコピーで戻した。

```
== 破壊 1a: refineProposals と rank の呼ぶ順を入れ替える（最初の golden＝43 通りの時点）
 internal/service/setplay/suggest_for_combo.go | 4 ++--
EXIT=0                                   ← ★素通りした
== 破壊 1b: 件数で切る(limitProposals)と採用済みの判定(markAlreadyAdopted)の呼ぶ順を入れ替える
 internal/service/setplay/suggest_for_combo.go | 2 +-
EXIT=1
--- FAIL: TestRefine_AlreadyAdoptedOnReturnedOnly (0.00s)
--- FAIL: TestSuggestForComboGolden (0.04s)
    meaty_sort_target_limit7_ka40: 出力が golden と違う(提案 7 件 ／ golden 7 件、totalFound 63 ／ 63、err "" ／ "")
    meaty_limit5_adopted_ka40: …  gap_g2_g5_limit9_ka40: …  （他 4 通り）
== 破壊 2: targetOptions の gap の分岐を壊す(条件を ModeFiller にする)
 internal/service/setplay/suggest_for_combo.go | 2 +-
EXIT=1
--- FAIL: TestRefine_BlockSafeOnly_IgnoredOutsideMeaty / TestRefine_GapMode / TestRefine_GapRounding / TestRefine_GapIgnoresNMax
--- FAIL: TestSuggestForComboGolden (0.03s)
    gap_default_ka40: 出力が golden と違う(提案 63 件 ／ golden 80 件、totalFound 63 ／ 80、err "" ／ "")
    gap_g2_g5_limit9_ka40: …  gap_gmin_above_gmax_ka40: …
== 戻した後
(git status --short ここまで)        ← 空
```

**破壊 1a が素通りしたので、golden を足した**（コミット `4fb283f`）。

- 仕上げ（隣り合いの並べ替え）は行の `sortName` を変える。そのため rank を先に掛けると、並べ替えの後に名前が変わり、並びが崩れる。
- ただし崩れが出るのは、手数 ・Σ繋ぎまで同じ行が並ぶ大きさの KA だけである。
- 一時のプローブ（`zz_probe_test.go`。コミットしていない。消した）で、3 つの fixture × KA 30〜60 × 3 モード × 2 並びを、入れ替えの前後で比べた。違いが出たのは golden の fixture の KA 50 以上の重ねると汚連携だけであった（例 KA 50 重ねる：221 行中 19 位置）。
- そこで KA 50 の 2 通りを足した。期待値は、**基点 `fb31d38` の `service.go` を一時的に戻し、`suggest_for_combo.go` を退避して生成した**（分ける前の実装）。生成の後に今のファイルを戻し、`git status --short` が golden の 2 ファイルだけであることを確かめた。
- golden の差分は追加だけである（15,204 行の追加 ・削除 0）。既存の 43 通りの期待値は変わっていない。

```
== 破壊 1a(再): refineProposals と rank の呼ぶ順を入れ替える
 internal/service/setplay/suggest_for_combo.go | 4 ++--
EXIT=1
--- FAIL: TestSuggestForComboGolden (0.05s)
    suggest_for_combo_golden_test.go:336: meaty_refine_before_rank_ka50: 出力が golden と違う(提案 191 件 ／ golden 191 件、totalFound 191 ／ 191、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_refine_before_rank_ka50: 出力が golden と違う(提案 200 件 ／ golden 200 件、totalFound 279 ／ 279、err "" ／ "")
== 戻した後
 M internal/service/setplay/suggest_for_combo_golden_test.go     ← 足した golden（コミット前）だけ
 M internal/service/setplay/testdata/suggest_for_combo_golden.json
```

### 4.1 逐語の出力（レビュー 中-1 を受けて Phase C で取り直した。`suggest_for_combo.go` に当てた 3 本）

上の 2 つのブロックは、要約と「…」を含む。Phase C でまったく同じ壊し方を回し直し、出力をそのまま貼る（KA 50 の 2 通りを足した後の golden で回したので、1a も赤になる）。

```
== 破壊 1a: refineProposals と rank の呼ぶ順を入れ替える
 internal/service/setplay/suggest_for_combo.go | 4 ++--
 1 file changed, 2 insertions(+), 2 deletions(-)
EXIT=1
--- FAIL: TestSuggestForComboGolden (0.08s)
    suggest_for_combo_golden_test.go:336: meaty_refine_before_rank_ka50: 出力が golden と違う(提案 191 件 ／ golden 191 件、totalFound 191 ／ 191、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_refine_before_rank_ka50: 出力が golden と違う(提案 200 件 ／ golden 200 件、totalFound 279 ／ 279、err "" ／ "")
    suggest_for_combo_golden_test.go:341: SuggestForCombo の出力が golden と違う(振る舞いが変わった)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/setplay	1.804s
FAIL
== 破壊 1b: limitProposals と markAlreadyAdopted の呼ぶ順を入れ替える
 internal/service/setplay/suggest_for_combo.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
EXIT=1
--- FAIL: TestRefine_AlreadyAdoptedOnReturnedOnly (0.00s)
--- FAIL: TestSuggestForComboGolden (0.07s)
    suggest_for_combo_golden_test.go:336: meaty_sort_target_limit7_ka40: 出力が golden と違う(提案 7 件 ／ golden 7 件、totalFound 63 ／ 63、err "" ／ "")
    suggest_for_combo_golden_test.go:336: meaty_limit5_adopted_ka40: 出力が golden と違う(提案 5 件 ／ golden 5 件、totalFound 63 ／ 63、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_refine_before_rank_ka50: 出力が golden と違う(提案 200 件 ／ golden 200 件、totalFound 279 ／ 279、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_g2_g5_limit9_ka40: 出力が golden と違う(提案 9 件 ／ golden 9 件、totalFound 37 ／ 37、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_sort_target_block_safe_ignored_ka40: 出力が golden と違う(提案 12 件 ／ golden 12 件、totalFound 80 ／ 80、err "" ／ "")
    suggest_for_combo_golden_test.go:336: meaty_chain_unit_cap_truncated_ka40: 出力が golden と違う(提案 6 件 ／ golden 6 件、totalFound 26 ／ 26、err "" ／ "")
    suggest_for_combo_golden_test.go:336: meaty_engine_cap_truncated_ka40: 出力が golden と違う(提案 6 件 ／ golden 6 件、totalFound 17 ／ 17、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_engine_cap_truncated_ka40: 出力が golden と違う(提案 6 件 ／ golden 6 件、totalFound 30 ／ 30、err "" ／ "")
    suggest_for_combo_golden_test.go:336: chain_cancel_only_ka40: 出力が golden と違う(提案 10 件 ／ golden 10 件、totalFound 37 ／ 37、err "" ／ "")
    suggest_for_combo_golden_test.go:336: all_three_filters_ken_limit3_ka45: 出力が golden と違う(提案 3 件 ／ golden 3 件、totalFound 8 ／ 8、err "" ／ "")
    suggest_for_combo_golden_test.go:341: SuggestForCombo の出力が golden と違う(振る舞いが変わった)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/setplay	1.568s
FAIL
== 破壊 2: targetOptions の gap の分岐を壊す(条件を ModeFiller にする)
 internal/service/setplay/suggest_for_combo.go | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
EXIT=1
--- FAIL: TestRefine_BlockSafeOnly_IgnoredOutsideMeaty (0.00s)
--- FAIL: TestRefine_GapMode (0.00s)
--- FAIL: TestRefine_GapRounding (0.00s)
--- FAIL: TestRefine_GapIgnoresNMax (0.00s)
--- FAIL: TestSuggestForComboGolden (0.06s)
    suggest_for_combo_golden_test.go:336: gap_refine_before_rank_ka50: 出力が golden と違う(提案 191 件 ／ golden 200 件、totalFound 191 ／ 279、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_default_ka40: 出力が golden と違う(提案 63 件 ／ golden 80 件、totalFound 63 ／ 80、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_g2_g5_limit9_ka40: 出力が golden と違う(提案 9 件 ／ golden 9 件、totalFound 12 ／ 37、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_gmin_above_gmax_ka40: 出力が golden と違う(提案 63 件 ／ golden 0 件、totalFound 63 ／ 0、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_sort_target_block_safe_ignored_ka40: 出力が golden と違う(提案 12 件 ／ golden 12 件、totalFound 63 ／ 80、err "" ／ "")
    suggest_for_combo_golden_test.go:336: gap_engine_cap_truncated_ka40: 出力が golden と違う(提案 6 件 ／ golden 6 件、totalFound 28 ／ 30、err "" ／ "")
    suggest_for_combo_golden_test.go:336: target_move_id_unreachable_and_zero_damage_ka40: 出力が golden と違う(提案 45 件 ／ golden 13 件、totalFound 45 ／ 13、err "" ／ "")
    suggest_for_combo_golden_test.go:341: SuggestForCombo の出力が golden と違う(振る舞いが変わった)
FAIL
FAIL	github.com/plexiblinp/tacpendium/internal/service/setplay	1.648s
FAIL
== 戻した後
?? docs/progress/m52-07-review.md
(git status --short ここまで)
```

- 戻した後に `??` で出ている `docs/progress/m52-07-review.md` は、Phase B のレビュー報告書である（未コミットの時点）。

**破壊 1a を拾ったのは golden だけである**（既存のテストはすべて緑のまま）。`M52-06` と同じ型であり、§4-10 の前提がそのまま当たった。

## 5. 変更の統計（`git diff --stat fb31d38`。新規のファイルが `+` だけかを読んだ）

Phase A の後（`4fb283f`）の値を先に置き、Phase C の取り込みの後の値を下に足す（ソースの面だけ。docs を除く）。

```
 internal/api/setplay/handler_cancel_test.go        |     2 +-
 internal/service/setplay/service.go                |   162 -
 internal/service/setplay/suggest_for_combo.go      |   254 +
 .../setplay/suggest_for_combo_branches_test.go     |   152 +
 .../setplay/suggest_for_combo_golden_test.go       |   342 +
 .../setplay/testdata/suggest_for_combo_golden.json | 34831 +++++++++++++++++++
 .../setplay/components/SetplayLimitationNotice.tsx |     2 +-
 7 files changed, 35581 insertions(+), 164 deletions(-)
```

```
（Phase C の後・`git diff --stat fb31d38 -- . ':!docs'`）
 internal/api/setplay/handler_cancel_test.go        |     2 +-
 internal/service/setplay/service.go                |   162 -
 internal/service/setplay/suggest_for_combo.go      |   254 +
 .../setplay/suggest_for_combo_branches_test.go     |   152 +
 .../setplay/suggest_for_combo_golden_test.go       |   342 +
 .../setplay/testdata/suggest_for_combo_golden.json | 34831 +++++++++++++++++++
 .../setplay/components/SetplayLimitationNotice.tsx |     2 +-
 web/src/locales/en.json                            |     2 +-
 web/src/locales/ja.json                            |     2 +-
 9 files changed, 35583 insertions(+), 166 deletions(-)
```

- 新規の 4 ファイルは `+` だけ。作る前に同名が無いことを `ls` で確かめた。
- deletions があるのは既存の 3 ファイルだけ（移動 ／ コメント 2 か所）。
- `internal/service/setplay/` の外の prod は変えていない。範囲の外の 2 ファイルはコメントの 1 行ずつである。

## 6. テスト（段 (ii)）

出力はすべてファイルへ全量落とし、`EXIT=` と件数を数えた。基準値は着手基点 `fb31d38` で同じコマンドを回した値。

```
（基準値・fb31d38）
make test-go-debug → GO EXIT=0 ・ok=71 ・FAIL 行（^--- FAIL|^FAIL）=0 ・no test files=8
make test-web      → WEB EXIT=0 ・Test Files 256 passed (256) ／ Tests 3367 passed (3367)
make e2e           → E2E EXIT=0 ・467 passed (10.0m)
```

### 6.1 段 (ii) の全数（Phase A の後・`4fb283f`）

```
make test-go-debug > a-go.txt 2>&1; echo "GO EXIT=$?"              → GO EXIT=0
  ok=71 ・FAIL 行（^--- FAIL|^FAIL）=0 ・no test files=8             （基準値と一致）
make test-go > a-gonodebug.txt 2>&1; echo "GO-NODEBUG EXIT=$?"     → GO-NODEBUG EXIT=0
  ok=70 ・FAIL=0 ・no test files=9
go vet ./... > a-vet.txt 2>&1; echo "VET EXIT=$?"                  → VET EXIT=0（出力 0 バイト）
make test-web > a-web.txt 2>&1; echo "WEB EXIT=$?"                 → WEB EXIT=0
  Test Files  256 passed (256) ／ Tests  3367 passed (3367)         （基準値と一致）
make e2e > a-e2e.txt 2>&1; echo "E2E EXIT=$?"                      → E2E EXIT=0
  467 passed (9.8m) ・✘ 0 件                                        （基準値と一致）
```

- Go の件数は基準値と同じ（ok=71）。足したテストは既存のパッケージ `setplay` の中なので、パッケージの数は増えない。
- Vitest の件数も基準値と同じ。`.tsx` はコメント 1 行だけの変更で、テストは足していない。

### 6.2 段 (ii)（Phase C の取り込みの後）

**本サブの段 (ii) の記録はこれ**（取り込みでロケール 2 本を変えたため、全数を回し直した。HEAD `89f7558`）。

```
make test-go-debug > c-go.txt 2>&1; echo "GO EXIT=$?"              → GO EXIT=0
  ok=71 ・FAIL 行（^--- FAIL|^FAIL）=0 ・no test files=8             （基準値と一致）
make test-go > c-gonodebug.txt 2>&1; echo "GO-NODEBUG EXIT=$?"     → GO-NODEBUG EXIT=0
  ok=70 ・FAIL=0 ・no test files=9
go vet ./... > c-vet.txt 2>&1; echo "VET EXIT=$?"                  → VET EXIT=0（出力 0 バイト）
make test-web > c-web.txt 2>&1; echo "WEB EXIT=$?"                 → WEB EXIT=0
  Test Files  256 passed (256) ／ Tests  3367 passed (3367)         （基準値と一致）
make e2e > c-e2e.txt 2>&1; echo "E2E EXIT=$?"                      → E2E EXIT=0
  467 passed (10.0m) ・✘ 0 件                                       （基準値と一致）
```

取り込みの段 (i): `make test-web-related F="src/locales/ja.json src/locales/en.json src/features/setplay/components/SetplayLimitationNotice.tsx"` → REL EXIT=0 ・Test Files 134 passed (134) ／ Tests 1990 passed (1990)。

### 6.3 常設の検査（リリース系の 5 本を除く 19 本・Phase A の後・`4fb283f`）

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

## 7. 判断したこと ・推測で進めた点

**推測で選んだもの（§9.2）**:
- 切り出した関数の名前 ・材料の構造体 `suggestMaterial` の形
- golden の fixture ・設定の組 ・出力の形（JSON）
- 分岐のテストの差し替え方

**材料の渡し方**: 複数案を比べた。
- (a) 構造体 1 つにまとめて渡す ← **採用**
- (b) 個別の値で渡す
- (c) `service` にフィールドとして持たせる

`suggestFillerOnly` へは、元と同じ個別の引数で渡した（範囲の外の関数の型を変えないため）。(b) は引数が 8 つを超え、(c) は要求ごとの状態をサービスに持たせることになる（並行の要求で壊れる）。

**`targetOptions` の切り出し**: 当てる技のループの複雑度を下げるため、受理帯の差し替えだけを関数にした。`M19-LIMITATION-NOTICE (f)` の注記は、差し替えの本体と一緒に `targetOptions` の中へ移した（元は呼び出しの直前に在った）。

**`limitProposals` を `suggestFillerOnly` と共有しなかった**: `suggestFillerOnly` には同じ切り方の 9 行がある。範囲の外の関数（§1.3）なので触っていない。共有は次の手番の候補として §8 に書く。

**既存の失効（本サブで生じたものではない）**: `service.go:144` を指す注記が 4 件ある（`service_test.go` 3 件 ・`internal/infra/migration/migrate_m3503_test.go` 1 件）。指す先の `moveTargetType` は、基点で既に 171 行目にあった。本サブは関数を動かしていないが、import の削除で 170 行目へ 1 行ずれた。直していない（§1.3 の範囲の外。設計伝達レポート §4 に followup の原稿を置く）。

**並列のサブとの重なり**: `handler_cancel_test.go` は `M52-08`（`api/setplay`）の範囲のパッケージにある。直したのはコメント 1 行だけだが、マージのときに衝突しうる。

## 8. 設計伝達レポートへ渡すもの（§7.4）

- 前後の複雑度 ・行数 ・カバレッジ: §3.4。
- golden の差: 0（§2.1 ・§4）。識別子の多重集合の差: 0（§3.1）。
- 段 0 で固定した怪しい振る舞い:
  - エンジンが取り消し以外の誤りを返した当てる技は、黙って読み飛ばす（誤りもログも出ない）。本番では通常到達しない防御であり、テストで今の形を固定した（§2.2 の 440 行）。
  - **推測**: 怪しいとまでは言えないが、読み飛ばしたことは結果からは分からない。
- 設計書の `<pkg>/<file>.go` の行: `docs/design/` に `setplay/service.go` を指す行は無い（§3.3 (4)）。設計卓が直す行は無い。
- ロケール 2 本の `_marker` は Phase C で直した（§3.3 の末尾）。
- 既存の失効 `service.go:144` の 4 件と、`limitProposals` の共有は followup の原稿にする（§10.2）。
- 次の手番の候補: `suggestFillerOnly` の Limit の切り方を `limitProposals` と共有する（§7）。

## 9. ■ 併せて更新が要るもの

- 消費した番号（CHANGE ・マイグレ）: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md` ・`code-facts.md`: 再生成しない（§7.4・`D-979`）。
  - `code-facts.md` は `SuggestForCombo` ・`setplay/service.go` を名指ししていない（`grep` で 0 件）。本サブで失効する行は無い。
- 記録の状態: `progress-log` に索引行を追記した ／ 設計伝達レポート `docs/handover/design-reports/20261016-m52-07-design-exceptions.md` を作った（§10.3）。

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

- fresh subagent（`general-purpose`。fork ではない）で実施した。報告書は `docs/progress/m52-07-review.md`。
- 結論: チェックリスト §6 の重大は 0 件。最重要ゲート 4 つ（golden の出自 ・公開の API ・識別子 ・入れ替えの破壊確認）は、レビュー側でも確かめた（基点の実装に HEAD の golden を当てて緑 ・入れ替えで KA 50 の 2 通りだけ赤）。
- 指摘: 高 1 ・中 3 ・低 3 ＝ 全 7 件。

### 10.2 Phase C（取り込み・自動トリアージ）

| ID | 採否 | 処置 |
|---|---|---|
| 高-1 | 採用 | ロケール 2 本の `_marker` に `suggest_for_combo.go` を足した（`89f7558`。§3.3 の末尾） |
| 中-1 | 採用 | 破壊確認を同じ壊し方で回し直し、出力をそのまま §4.1 に貼った。§6.2 も出力の行をそのまま貼った |
| 中-2 | 採用 | Phase D で索引行と設計伝達レポートを作った（§10.3） |
| 中-3 | 採用（原稿で） | `service.go:144` の既存の失効 4 件。範囲の外のため直さず、設計伝達レポート §4-2 に followup の原稿を置いた |
| 低-1 | 採用 | §3.3 (1) ・§7 の「動かしていない」を「import の削除で 1 行ずれた」に直した |
| 低-2 | 不採用（本サブでは） | 範囲の外（§1.3）。設計伝達レポート §4-3 に原稿を置いた |
| 低-3 | 不採用 | `(g)` は順の規則なので呼び出し側に置くのが合う（レビューも妥当と認めている） |

- **「高」の不採用: 0 件。** 再レビューの往復: 0 回（上限 2）。未解消の指摘なし（停止時記録の原稿は不要）。
- 同じトリアージをレビュー報告書の末尾「## 取り込み結果（自動トリアージ）」に書いた。
- 取り込みの後の段 (ii) は §6.2。

### 10.3 Phase D（記録）

- `docs/progress/progress-log.md` の末尾に索引行 `### M52-07: …` を追記した。
- 設計伝達レポートを作った（`docs/handover/design-reports/20261016-m52-07-design-exceptions.md`）。
- 完了報告 ・レビュー報告書 ・索引行を書き終えた後に回し直した検査は、下のとおり。

```
bash scripts/check-md-emphasis.sh docs/progress/M52-07-completion-report.md docs/progress/m52-07-review.md docs/handover/design-reports/20261016-m52-07-design-exceptions.md
  → EXIT=0 ・検出: 0 行
check-artifact-integrity EXIT=0（1 本目）
check-progress-log-index EXIT=0 ／ check-completion-report-md-emphasis EXIT=0 ／ check-doc-inventory EXIT=0
check-stop-discipline EXIT=0 ／ check-doc-refs EXIT=0 ／ check-md-emphasis EXIT=0
check-followup-backlog EXIT=0 ／ check-code-doc-refs EXIT=0
```

- `followup-backlog.md` ・`docs/design/` は編集していない（`git diff --stat fb31d38 -- docs/handover/followup-backlog.md docs/design/` は空）。
