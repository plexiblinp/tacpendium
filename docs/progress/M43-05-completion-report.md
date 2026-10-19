# M43-05 完了報告：データの訂正の束②（ターゲットコンボの表記 ／ 空中の技に `j.` ／ キンバリーの疾駆け派生の親 ／ seed の手順）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M43-05-data-fixes-batch2-notation.md` v1.0.0 |
| 実行 | `/ipf M43-05`（`implement_plan_full`）。Plan Mode で §3.3 の実査（スクラッチに試作の規則を入れて実測）を示し、§9.4 の論点を開発者が選んでから実装した |
| 着手基点 | `03b13cb`（ブランチ `claude/serene-hamilton-t4pe68`） |
| 実施日 | 2026-09-30 |
| 段 | 段 (ii)（Go のサービス層 ・seedgen ・マイグレ ・`web/e2e/` ・`web/src/` のテストに触れた） |
| スキーマ | **変更なし** |
| マイグレ | **`000014_data_preset_aliases_tc_aerial_and_kimberly_derivations` を消費**（組み込みの numeric 書き換え 153 ・追加 73 ／ srk 書き換え 168 ・追加 58 ／ 削除 0 ＋ カスタムの書き換えていない複製の書き換え ＋ `move_derivations` 8 行） |
| 新規依存 | なし（`go.mod` ・`web/package.json` の差分 0） |
| CHANGE | `CHANGE-257`（as-built は §7.1） |

---

## 1. 要約

- **ターゲットコンボの表記**：段ごとに通常技の表記を書き、`~` でつなぎ、末尾に `(TC)` を付けた。numeric `5HP~5HK(TC)` ／ srk `st.HP~st.HK (TC)`。方向つきの段はテンキー（`6HP`）、srk のしゃがみは `cr.`、空中のターゲットコンボは全段に `j.`（`j.HP~j.HP(TC)`）。**`chain` を持つが TC でない技（必殺技の派生入力等）は今の `>` のまま**（範囲はカテゴリで決めた）。
- **空中から出す技の接頭辞**：`j.` を付けた。垂直ジャンプの通常技は `nj.`、ハイジャンプは `hj.`（ハイジャンプの垂直は `hj.nj.`）。
  - 見分け方：`is_aerial` ∪ 固定表 `aerialTargets` − 除外表 `aerialExcluded`（`internal/seedgen/generate_m4305.go`）。
  - 必殺技 ・SA ・TC の空中版は `is_aerial=0` のため、固定表で持つ。
  - 分類の漏れはテスト 2 本が赤で知らせる（CSV の印の走査 ／ `move_derivations` の親がジャンプの技の照合）。
- **差分マイグレ `000014`**：
  - 組み込みの行は、元の値を条件に書き換える。
  - カスタムプリセットは、値が旧い組み込みの値と一致する行（＝書き換えていない複製）だけを書き換える。
  - `recipe_cache` は書き換えない（`D-615`）。
  - 生成器のテストが生成し、byte 一致で固定する。**範囲の外の行が変わるなら、生成器が止まる。**
- **キンバリー**：疾駆け派生 8 技に親を足した（無印 ← `sprint`、OD ← `sprint_od`）。
  - セットプレイの「採用済み」の突き合わせは、親行を除いた並びでも見るようにした。親の登録より前に採用した行の印が外れないようにするためである。
- **取込**：答えが別の技へ変わる入力は **0**。被りの表を出し直した。プリセットを跨いだ辞書の多義は 15 組 → **0 組**（空中の技の `j.` で解けた）。
- **seed の手順**（`character_data/seed-progress.md`）に、表記の規則 ・空中の分類 ・被りの表の再生成と、適用済みの差分マイグレを書き換えない注意を足した。

## 2. 開発者の選択（Plan の承認の引用）

Plan（`/root/.claude/plans/m43-05-jazzy-wall.md` §0）への開発者の回答（2026-09-30）:

| # | 論点 | 開発者の選択 |
|---|---|---|
| §9.4-1 | TC の形 | **推奨どおり**（numeric `(TC)` 空白なし ／ srk ` (TC)` 空白あり ／ 方向つきはテンキー ／ srk しゃがみ `cr.` ／ 空中 TC は全段 `j.`） |
| §9.4-2 (ii) | 垂直ジャンプ ・ハイジャンプの通常技 11 行（`j.` だけだと `jumping_*` に負けて表記が消える） | 「high jump. や neutral j. を付けられないか打診。すぐ難しいなら対象から外し、今のままにして申し送り」 ⇒ 付けられたため **`nj.` ／ `hj.` ／ `hj.nj.`** を選択 |
| §9.4-2 (i) | 空中の範囲 | 案の固定表に **lily SA2 スカイサンダーバード ・ingrid ソーラーフレア 14 技 ・c_viper【ハイジャンプ】空中バーニングキックの `hj.`** を足す。キャミィ SA2 ・舞 SA2 は案に入っている。**rashid フロント・フリップは `j.` を付けない**（「`is_aerial=1` の修正が必要そうだ。設計卓へ申し送り」）。選ばれなかった候補（alex エアスタンピート ・ingrid エアリートス ・m_bison ヘッドプレス系 ・mai ムササビの舞 ・blanka レイドジャンプ ・zangief ボルシチダイナマイト ・akuma 百鬼襲の派生）は入れない |
| §9.4-3 | キンバリーの採用済み | 回答なし ⇒ Plan の推奨 **(b) 手当てする**（軽微として推奨で進めると Plan に明記） |
| §9.4-4 | 既存のカスタム | **(c) 書き換えていない複製だけを直す**（TC の行を足す (b) は行わない） |
| 追加 5 | `recipe_cache` | 回答なし ⇒ 推奨どおり（マイグレでは書き換えず、リリースノートで「キャッシュ再構築」を案内） |
| 追加 6 | srk の ` (TC)` がステップの注記と似る | 回答なし ⇒ 推奨どおり（逐語の ` (TC)`） |

- 2 つ目の質問の「Something else」には本文が無かったため、選ばれた項目だけを反映した。

## 3. 着手前の確認の結果（指示書 §3.3）

| # | 結果 |
|---|---|
| 3.3-1 | TC は 126 行（今表記が付いているのは両プリセット 120 行）。後は `(TC)` の行が両プリセット **121 行**。`~` ・`(TC)` はどのプリセットも使っていなかった。連結子は全プリセットで `" > "`（`resolver.go:11`）。取込の正規化は `~` ・`(TC)` を壊さない。VAL-P に長さの制限は無い |
| 3.3-2 | 印（`is_aerial` ・`move_code` の語 ・技名 ・`notes_tool`）で拾った候補を 1 行ずつ分類した（§2）。**`is_aerial` は必殺技 ・SA の空中版で 0 のため、語だけでは見分けられない**（`aerial_knee_smash` ・`air_slasher` ・`sa1_aerial_russian_slam` は地上技、無影蹴 ・疾空閃 ・キャノンストライクは語を持たない）。★Plan 時点の試作で「消える 11 行」が出たが、`nj.` ／ `hj.` の決定で **0 行**になった |
| 3.3-3 | 8 技は `through` ・`is_derived=1`、親の行は 0 行だった。`recipeHash` は DB に保存されず、判定のたびに `move_id` の列から計算する。親を足すと提案の先頭に疾駆けが付き、採用済みの印が外れる（手当ては §4）。**親の登録が無い `through` の行は HEAD で 55 行**（ラッシュ版を除く。指示書の 64 行は `000011` を当てる前の数え方）。内訳は akuma 4、blanka 4、cammy 9、chun_li 6、dee_jay 1、ed 4、guile 1、ken 6、kimberly 8、lily 1、mai 2、manon 4、rashid 4、yasmine 1。本サブの後は 47 行 |
| 3.3-4 | 表 §6.2。取込の (a) 別の技へ変わる＝**0** ／ (b) 1 件 → 0 件＝141（旧い表記そのもの）／ (c) 新たに確定＝377 |
| 3.3-5 | `combos.recipe_cache` ・`setups.recipe_cache` が旧い表記を持ち続ける（読むだけで作り直さない。起動時の再構築も無い）。⇒ `D-615` の先例どおりマイグレでは書き換えず、設定の「キャッシュ再構築」に任せる。被りの表（`table_gen.go`）は再生成した。書き出し（CSV）は `move_code`、セットプレイの行は `move_id` で持つため影響なし |
| 3.3-6 | カスタムは作った時点で 1 回複製するだけで、「書き換えた」印は無い。表示は自分の行 → 基の組み込みの行の順に引く。⇒ 000012 より後に作ったカスタムは、自分の旧い行が勝つ（§9.4-4 (c) で手当て） |
| 3.3-7 | 連番 `000014`（`ls migrations/` の最後が 000013）。`_data_` は GAME_TABLES（`preset_aliases` ・`move_derivations`）のため。形は §4 |
| 3.3-8 | **E2E の基準値**（コードに触る前 ・前景）: `make e2e` **EXIT=0 ・451 passed ・`✘` 0 件**（`/tmp/m4305/e2e-base.txt`） |

## 4. 実装

| 面 | ファイル | 中身 |
|---|---|---|
| 生成器 | `internal/seedgen/format.go` | `FormatPreM4305`（M48-08 の規則を凍結）を足し、`FormatCurrent` を本サブの規則にした |
| 生成器 | `internal/seedgen/generate_m2002.go` | 層 A ・層 B の表記を決めた直後に、TC の写像と空中の接頭辞を当てる（衝突判定より前）。写せない TC は新しい理由 `target-combo-unrenderable` で報告する（実データ 0）。`AliasPresetRule.TargetComboSuffix` を足した |
| 生成器 | `internal/seedgen/generate_m4305.go`（新規） | `renderTargetCombo`（`moveindex` の正規化キーを段に分けて前置きを付け替える。語彙を再定義しない）／ `aerialTargets` ・`aerialExcluded` ・`IsAerialMove` ・`jumpPrefix` ／ `GenerateAliasRewrite`（差分マイグレ。範囲の外の変化 ・更新の途中の UNIQUE の重なりで止まる）／ `KimberlySprintDerivationsSQL` |
| 生成器 | `internal/seedgen/generate_m4808.go` | 000012 の差分は `FormatPreM4305 − FormatPreM4808` で出す（適用済みとの byte 一致を保つ） |
| データ | `migrations/000014_*.{up,down}.sql`（新規 ・生成物） | up＝組み込みの削除 → 書き換え（元の値を条件）→ 追加 → カスタムの書き換えていない複製の書き換え（同じカスタム ・キャラで新しい表記が使われていたら書き換えない）→ キンバリーの 8 組 ／ down＝その逆 |
| 被りの表 | `internal/aliascollision/table_gen.go`（生成物） | 今の規則で再生成 |
| セットプレイ | `internal/service/setplay/service.go` | `Proposal.withoutParentsHash`（表記用の親行を除いた並びのハッシュ）と `markAlreadyAdopted`（主のハッシュで当たらなければそちらも見る）。★保存時の重複検査（VAL-S04）は手当ての外 |
| 文書 | `character_data/seed-progress.md` | 表記の規則 ・空中の分類 ・被りの表の再生成 ・適用済みの差分マイグレを書き換えない注意 ・規則を変えるときの型 |

## 5. 足したテスト ・改めたテスト（指示書 §5）

| 指示書 §5 の行 | テスト |
|---|---|
| ターゲットコンボ | `TestM4305_TargetComboNotation`（地上 ・4 段 ・しゃがみ ・前 ・後ろ ・斜め ・`22` ・強度不問 `p` ・空中 × numeric ・srk。対照＝TC でない `chain` の技は `>` のまま）・`TestM4305_TargetComboUnrenderableIsReported` |
| 空中の技 | `TestM4305_AerialPrefix`（固定表 ・SA ・`hj.` ・`is_aerial` ・`nj.` ・`hj.nj.`。**二重にしない**＝層 B の `j.HP`。**地上の技に付かない**＝波動拳 ・エアニースマッシュ。除外＝フロント・フリップ。rush 版 `DR > j.2MK`）・`TestM4305_AerialCandidatesAreClassified`（CSV 全数）・`TestRun_M4305_JumpChildrenAreClassified`（親がジャンプの 84 技を DB から照合） |
| キンバリー | `TestRun_M4305_RewriteRoundTrip` の 8 組 ・`TestM4305_RealData_KimberlySprintPrefix`（実データで 8 技の直前に正しい疾駆け）・`TestM4305_AlreadyAdoptedWithoutParentRow`（親行なしの採用済みも採用済み。対照 2 つ） |
| 取込 | `TestRun_M4305_IntakeNeverSwitchesToAnotherMove`（v13 と v14 の索引を全 6978 表記で引き比べ、(a)＝0。対照＝新しい表記が 1 件で確定 ・地上の技は変わらない） |
| マイグレ | `TestRun_M4305_RewriteRoundTrip`（v14 の組み込み＝生成器の今の規則 ／ カスタムの 4 形〔書き換えていない複製は新しく ・書き換えた行はそのまま ・UNIQUE に触れる行はそのまま ・up の前から新しい表記の行は up が触らない〕／ srk を基にしたカスタム ／ カスタムの行数不変 ／ `recipe_cache` 不変 ／ down で全行が v13 と一致〔★忠実に戻せない 2 つ＝up の前から新しい表記の行は旧へ戻る ・up の後に作ったカスタムの「足した行」の複製は残る、の振る舞いを固定したうえで比較から外す〕／ 再 up）・既存の `forward_compat_v010_test.go`（緑）・`TestM4305_MigrationIsGenerated` ・`TestM4305_OutOfScopeChangeStopsGeneration` ・`TestM4305_GenerationMeasurements` |
| 画面 | E2E `m43-05-notation-tc-aerial.spec.ts`（5 本：仮想コントローラの 2 段目 × numeric ・srk〔TC 4 ・空中の必殺技 3＝アラビアン・スカイハイ ・斬空波動拳 ・空中百裂脚 ・対照の波動拳〕／ はみ出さない〔最長 4 段〕／ ステップ一覧 ・上部のレシピ行 `5HP~5HK(TC) > 236LP` ／ 対照＝公式表記 ／ 確定反撃の画面で相手の強キャノンストライクに `j.214HK`） |

**改めたテスト**

| テスト | 改め方 |
|---|---|
| `TestM4808_*`（生成物 ・実測 ・`ExistingRowsSurvive`）・`migrate_m4808_test.go` | 「新しい規則」を凍結した `FormatPreM4305` へ。被りの表の生成は `TestM4305_CollisionTableIsGenerated` へ移した |
| `TestAliases_LayerB_IncompleteFormFallsThrough` | 追補①で元へ戻した（terry/jumping_knee は除外表に在り、今の規則でも `j.` が付かない）。★当初は `FormatPreM4305` に固定していた |
| `TestRun_SeedRowCounts` | numeric 2635 → 2708 ／ srk 2650 → 2708 |
| `TestThirdStage_AliasRowCountUnchanged` | 8342 → 8473 |
| `TestBaseline_Y_ExistingNotationsAllResolve` ・`TestRealData_StrictStageHasNoCollisions` | 辞書の多義 30 表記 ／ 15 組 → **0**（空中の `j.` で解けた。除外の経路は残す） |
| `TestBaseline_Y_RelaxedCollisionBaseline` ・`TestRealData_RelaxedStageCollisionsAreOnlyCAvsSA3` | 47 → 32 組。akuma `236236k` の既知の組から天魔豪斬空が抜けた |
| E2E `m48-06` | 被りに負ける例を rashid【強化】イーグル・スパイクへ（M48-08 の 3 系統は `j.` で表記が出るようになった。akuma ・chun_li には負ける必殺技の系統が残っていない） |
| `VirtualController.presetLabels.test.tsx` | 合成の fixture `LP>MP` → `5LP~5MP(TC)` |

### 5.1 破壊確認（playbook §4.32。型の通る形で壊し、直後に戻した）

| 壊し方 | 赤になったテスト（逐語） |
|---|---|
| 000014 の up の 1 行（aki 渾沌）を旧い表記 `LP>LP` へ戻す | `--- FAIL: TestM4305_MigrationIsGenerated`（`…000014_….up.sql が生成器の出力と不一致`）／ `--- FAIL: TestRun_M4305_RewriteRoundTrip`（`up: 組み込みの行が生成器の出力と一致しない(先頭): +numeric\|aki\|hun_dun\|LP>LP\|(null) -numeric\|aki\|hun_dun\|5LP~5LP(TC)\|(null)`） |
| 地上の ryu 弱波動拳を空中の固定表へ足す | `--- FAIL: TestM4305_AerialPrefix`（`numeric ryu/hadoken_light = "j.236LP" (ok=true), want "236LP"`）／ `--- FAIL: TestM4305_GenerationMeasurements/numeric`（`書き換わる行 = 154, want 153`） |
| 二重の `j.` を防ぐ条件を外す | `--- FAIL: TestM4305_AerialPrefix`（`numeric ryu/jumping_heavy_punch = "j.j.HP" (ok=true), want "j.HP"`）／ `--- FAIL: TestM4305_GenerationMeasurements/numeric`（`書き換わる行 = 339, want 153`） |
| 採用済みの手当て（親行を除いた突き合わせ）を外す | `--- FAIL: TestM4305_AlreadyAdoptedWithoutParentRow`（`親行を持たない採用済みの並び [立弱P, 首狩り] を採用済みと判定しない`） |
| カスタムの書き換えを「旧い組み込みの値と一致する行」に絞る条件を外して 000014 を出し直す | `--- FAIL: TestRun_M4305_RewriteRoundTrip`（`up: カスタムの aki/hun_dun = "5LP~5LP(TC)", want "カスタムTC"`） |

戻した後、同じテストは緑（`RESTORED_EXIT=0`）。生成物は元の byte へ戻した（`git status` で差分なし）。

## 6. 段 (ii) のテスト（逐語）

取り込み（コミット `41bd63d`）でソースを変えたため、取り込み後に回し直した。**§6.0 が最終値**、§6.1 は取り込み前の記録。

### 6.0 取り込み後の全数（最終）

```text
$ make test-go-debug > /tmp/m4305/go-final.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE '^--- FAIL' /tmp/m4305/go-final.txt
0
$ grep -cE '^ok ' /tmp/m4305/go-final.txt
66
$ make test-web > /tmp/m4305/web-final.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  252 passed (252)
      Tests  3315 passed (3315)
$ make e2e > /tmp/m4305/e2e-final.txt 2>&1; echo "EXIT=$?"
  456 passed (10.0m)
EXIT=0
$ grep -c '✘' /tmp/m4305/e2e-final.txt
0
```

- 取り込みで触った spec は、全数の前に `make e2e-only P=m43-05`（5 passed）で確かめた。★`P="m43-05|m48-06"` は `|` が Makefile の中でパイプとして解釈され、テスト本体の前に EXIT=2 で落ちた（テストの失敗ではない）。

### 6.1 取り込み前の全数

```text
$ make test-go-debug > /tmp/m4305/go-debug.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE '^--- FAIL' /tmp/m4305/go-debug.txt
0
$ grep -cE '^ok ' /tmp/m4305/go-debug.txt
66
$ make test-web > /tmp/m4305/web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  252 passed (252)
      Tests  3315 passed (3315)
$ make e2e > /tmp/m4305/e2e-mid.txt 2>&1; echo "EXIT=$?"
  456 passed (9.8m)
EXIT=0
$ grep -c '✘' /tmp/m4305/e2e-mid.txt
0
```

- E2E の経過：基準値 451 passed → 取り込み前の全数 **456 passed**（増えた 5 本は `m43-05` の spec。`m48-06` は付け替えて 6 本のまま）。

### 6.2 実測（Plan の試作と実装の一致）

| 項目 | numeric | srk |
|---|---|---|
| 行（v13 → v14。移動系を除く） | 2356 → 2429 | 2371 → 2429 |
| 書き換わる行 | 153（TC 120 ・空中の技 33＝通常技 7 ・特殊技 7 ・必殺技 18 ・SA 1） | 168（TC 120 ・空中の技 48＝通常技 7 ・特殊技 21 ・必殺技 18 ・SA 1 ・rush 版 1） |
| 新たに付く行 | 73 | 58 |
| 消える行 | 0 | 0 |
| 被りの組 | 243 → 198 | 229 → 198 |
| DB の行（移動系を含む） | 2635 → 2708 | 2650 → 2708 |

## 7. ■ 併せて更新が要るもの

### 7.1 `CHANGE-257` の as-built（通知書 §2 との突き合わせ）

| # | 通知書 §2 の反映案 | as-built |
|---|---|---|
| a | `DES-004` §5 TC＝numeric `5MP~5HP(TC)` ／ srk `st.MP~st.HP (TC)`。`CHANGE-256` の「層 A の正規化キー」を撤回 | 反映案どおり。細部＝方向つきの段はテンキー（両プリセット）、srk のしゃがみ `cr.`、強度不問は `5P` ／ `st.P`、空中の TC は全段 `j.`。**範囲は `category=target_combo` だけ**（`chain` を持つ必殺技等は `>` のまま）。写せない TC は投入しない（`target-combo-unrenderable`。実データ 0） |
| b | 空中から出す技に `j.` | **垂直ジャンプ `nj.` ・ハイジャンプ `hj.` ・`hj.nj.` を足した**（開発者決定）。見分け方＝`is_aerial` ∪ 固定表 − 除外表。範囲は §2。rashid フロント・フリップは除外（`is_aerial=1` の是正は申し送り） |
| c | §5.5 ・§5.7.4 の数 | 被りの組 numeric 243 → 198 ・srk 229 → 198。取込 (a) 0 ／ (b) 141 ／ (c) 377。辞書の多義 15 組 → 0。第 2 段の衝突 47 → 32 組 |
| d | §6 既存のカスタム | **(b) ではなく (c)**：書き換えていない複製（値＝旧い組み込みの値）だけを新しい表記へ。行は足さない（`D-1050` は維持） |
| e | `DES-003` §3.20 キンバリー | 無印 4 技 ← `sprint`、`_od` 4 技 ← `sprint_od`（8 行） |
| — | マイグレ | **`000014_data_preset_aliases_tc_aerial_and_kimberly_derivations`**（連番消費 1）。生成器のテストが生成する |
| — | 通知書に無い追加 | セットプレイの「採用済み」を親行を除いた並びでも突き合わせる（§9.4-3 (b)）。`DES-005` §5.6 の「採用済み」の記述に関わる見込み |

### 7.2 その他

- **消費した番号**：マイグレ `000014`（次は `000015`。ボード §2.2 の更新は設計卓）。CHANGE 番号は新たに起票していない（`CHANGE-257` は起票済み）。
- **版を上げた文書**：なし。
- **`docs/design/` に旧い形が残る**（直していない＝指示書 §2.2）：`DES-004` ・`DES-005` の TC の例（`[LMH]P>…` の形）。`CHANGE-257` の反映で直る。
- **リリースノートに書くこと**（設計伝達レポート §4）：表記の変更 ・一覧の表記は設定の「キャッシュ再構築」で新しくなる ・既存のカスタムは書き換えていない行だけが新しくなる。
- **実施の状態（Phase D の後に記入）**：`docs/progress/progress-log.md` へ索引行を追記済み ／ 設計伝達レポート `docs/handover/design-reports/20260930-m43-05-design-exceptions.md` を作成済み ／ `docs-map.md` は再生成していない（設計卓の手番＝`D-979`）。

## 8. 判断したこと（複数案と選定の理由）

1. **TC の段の写像の置き場**：`moveindex` が作った正規化キー（`6HP>HP>HK`）を段に分け、前置きだけを付け替えた。代案は `command` のトークンを seedgen で再び写すこと。方向 ・ボタンの語彙を 2 か所に持つことになるため採らなかった（「二度作らない」）。
2. **空中の見分け方を固定表にした**：代案は `move_code` の語で見分けること。地上技を拾い、空中技を落とすため採らなかった（§3 3.3-2）。seed 波の漏れは、分類の漏れを赤にするテスト 2 本で止める。
3. **範囲の外で止まる検査**：書き換わる行は「TC ・空中の技 ・その rush 版」に、付く ・消える行はそれに加えて「新旧の被りの組に範囲内の技が居た技」（被りが解けた技）に限った。指示書 §1.3 の「被りが解ける技はそのまま付いてよい」を満たす最小の許可である。
4. **カスタムの書き換えの UNIQUE**：利用者が別の技へ新しい表記と同じ文字列を付けていた場合は、書き換えずに残す（`NOT EXISTS`）。落とす形にすると、利用者の DB でマイグレが失敗する。
5. **空中の印の走査語**（分類の漏れの検査 `TestM4305_AerialCandidatesAreClassified`）：Plan §2 の 3.3-2 で拾い出しに使った語（技名の `エア` ・`ダイブ`、語の `sky`、`notes_tool` の「ジャンプ・空中」）より狭い語（技名 `空中|斬空|ジャンプ`、語 `skyhigh`、`notes_tool` の「ジャンプから」）にした。広い語では「空中の相手にのみヒット」等の地上技が当たり、雑音になるためである。広い語で増える未分類は 6 行で、すべて地上技（レビュー 低-2 の実測）。ジャンプから出す技の漏れは、DB 側の `TestRun_M4305_JumpChildrenAreClassified` が別の経路で見る。
6. **採用済みの手当ての範囲**：キンバリーに限らず、表記用の親行を持つすべての提案に効かせた。後から他のキャラへ親を足すとき（`gc2-thunder-kick-parent-reference` 等）にも同じ問題が起きるためである。

## 9. 否定形確認（指示書 §4.6）

```bash
for k in '[LMH]?[PK]>[1-9]?[LMH]?[PK]' '正規化キー' 'HP>HK' 'ターゲットコンボ' 'target_combo'; do
  n=$(grep -rnE "$k" internal cmd web/src web/e2e --include=*.go --include=*.ts --include=*.tsx | grep -v "internal/aliascollision/table_gen.go" | wc -l); echo "$k => $n"; done
```

```text
[LMH]?[PK]>[1-9]?[LMH]?[PK] => 11
正規化キー => 14
HP>HK => 1
ターゲットコンボ => 70
target_combo => 94
```

★上の件数は、層 A の注記を足す前に数えたものである（その後に `正規化キー` が 1 行増えた）。

| 語 | 残した理由 |
|---|---|
| `MP>HP` 等（`moveindex` ・`inputresolve` ・`commandMotion` のテスト） | `move_commands` のトークンキーであり、別の概念。本サブの規則ではない |
| `MP>HP` 等（`generate_m4305*` ・`format.go` ・`migrate_m4305_test.go`） | 旧い形を意図して書いた注記 ・テストの値（旧 → 新の書き換え、UNIQUE に触れて残る行、TC でない `chain` の技の対照） |
| `正規化キー` | 取込の正規化キー（別の概念）／ 層 A の定義。**層 A の定義には「M43-05 以降、表記は正規化キーそのままとは限らない」を足した**（`generate_m2002.go` の `LayerA`） |
| `ターゲットコンボ` ・`target_combo` | カテゴリの名前として使う行。表記を「正規化キー」と主張する行は無かった |

- ★`docs/design/04-notation-spec.md` ・`05-screen-design.md` の旧い形は、設計卓が `CHANGE-257` で直す（§7.2）。
- ★歴史記録（`docs/progress/` ・`character_data/command-correction-history.md`）は書き換えていない（`D-274` (3)）。

## 10. 変更統計

```text
$ git diff --stat 03b13cb   （progress-log の追記の前に取得）
 character_data/seed-progress.md                    |   43 +
 .../20260930-m43-05-design-exceptions.md           |  168 +
 docs/progress/M43-05-completion-report.md          |  232 ++
 docs/progress/m43-05-review.md                     |  159 +
 internal/aliascollision/table_gen.go               |  247 +-
 internal/aliasindex/m2207_baseline_test.go         |   21 +-
 internal/aliasindex/m2207b_third_stage_test.go     |    5 +-
 internal/aliasindex/realdata_contract_test.go      |   27 +-
 internal/infra/migration/migrate_m4305_test.go     |  433 +++
 internal/infra/migration/migrate_m4808_test.go     |    6 +-
 internal/infra/migration/migrate_test.go           |    4 +-
 internal/seedgen/format.go                         |   26 +-
 internal/seedgen/generate_m2002.go                 |   40 +-
 internal/seedgen/generate_m2002_test.go            |    4 +-
 internal/seedgen/generate_m4305.go                 |  561 ++++
 internal/seedgen/generate_m4305_test.go            |  324 ++
 internal/seedgen/generate_m4808.go                 |    9 +-
 internal/seedgen/generate_m4808_test.go            |   28 +-
 internal/service/setplay/service.go                |   58 +-
 internal/service/setplay/service_m4305_test.go     |  120 +
 ...ses_tc_aerial_and_kimberly_derivations.down.sql | 3185 ++++++++++++++++++
 ...iases_tc_aerial_and_kimberly_derivations.up.sql | 3444 ++++++++++++++++++++
 web/e2e/m43-05-notation-tc-aerial.spec.ts          |  211 ++
 web/e2e/m48-06-vc-preset-label-missing.spec.ts     |   67 +-
 .../VirtualController.presetLabels.test.tsx        |    5 +-
 25 files changed, 9170 insertions(+), 257 deletions(-)
```

★新規のつもりのファイル（`generate_m4305*.go` ・`migrate_m4305_test.go` ・`service_m4305_test.go` ・`000014_*` ・`m43-05-notation-tc-aerial.spec.ts`）は、`+` だけであることを Phase A 後に確かめた（`git diff --numstat 03b13cb` で deletions のある行に出ない）。

## 11. レビューの取り込み

レビュー報告書 `docs/progress/m43-05-review.md`（fresh subagent）。**高 1 ・中 4 ・低 5**。採否と理由は同報告書の末尾「## 取り込み結果（自動トリアージ）」。取り込みコミット `41bd63d`。

| 優先度 | 件数 | 採用 | 不採用 |
|---|---|---|---|
| 高 | 1 | 1 | **0** |
| 中 | 4 | 4 | 0 |
| 低 | 5 | 5 | 0 |

- **「高」指摘の不採用は 0 件**（エスカレーション不要）。再レビューは行っていない（往復 1 回）。
- 中-4 ・低-1 の一部 ・低-4 は、設計伝達レポート §4 への原稿で応えた。
- 取り込みでソースを変えたため、段 (ii) は取り込み後に回し直した（§6）。

## 12. 設計伝達レポート §4 へ回す原稿

設計伝達レポート `docs/handover/design-reports/20260930-m43-05-design-exceptions.md` §4 へ書いた：
- 4-1 適用済みの差分マイグレの生成物テストが次の seed 波で必ず赤になる（`seed-delta-migration-golden-freeze`）
- 4-2 rashid フロント・フリップの `is_aerial=1`（開発者の依頼）
- 4-3 状態違いの空中必殺技の表記
- 4-4 空中技に入れなかった候補
- 4-5 採用済みの手当ての範囲と VAL-S04
- 4-6 sha256 固定 ・`diffHint`
- 4-7 リリースノートに書くこと
- 4-8 閉じてよい followup の候補
- 4-9 `through` の件数
- 4-10 `docs/design/` の旧い形

§2 は 1 件（`DES-004` §5.7.4 (b)）。★停止規律の §J 原稿は無い（往復上限に達していない）。

## 13. 追補①：terry の 2 技から `j.` を外した（2026-09-30・開発者の指摘）

- **指摘（逐語）**：「ジャンプラリアットパンチ、ジャンプニーアタックはジャンプ攻撃ではないので、j.は除いて欲しいです。名前がややこしいですが例外の技です。」
- **原因**：製造が CSV の `notes`（「地上では繋がらない」）と名前から空中のターゲットコンボと読み、空中の固定表 `aerialTargets` に入れていた。
- **対応**（コミット `b3617ab`）：
  - 2 技を除外表 `aerialExcluded` へ移した（理由＝開発者決定。名前に jumping を含むため、除外表に無いと分類の漏れの検査が赤になる）。
  - 表記は numeric `5MP~5MK~5MP(TC)` ／ `5MP~5MK~5MK(TC)`、srk `st.MP~st.MK~st.MP (TC)` ／ `st.MP~st.MK~st.MK (TC)`。
  - 000014 は未適用のため出し直した。変わったのは terry の 2 技 × 2 プリセットの書き換え値（組み込み ・カスタム ・down）だけで、行数 ・被りの表 ・実測（§6.2）は不変。
  - テスト：`TestM4305_TargetComboNotation` の空中 TC の例を chun_li 鷹嘴連拳（`j.HP~j.HP(TC)`）へ替え、terry を対照（`j.` なし）に足した。`TestAliases_LayerB_IncompleteFormFallsThrough` の `FormatPreM4305` 固定を外した（注記が失効するため）。E2E も同じ差し替え。
- **破壊確認**：terry を空中の固定表へ戻すと `--- FAIL: TestM4305_TargetComboNotation`（`numeric jumping_knee = "j.MP~j.MK~j.MK(TC)" (ok=true), want "5MP~5MK~5MK(TC)"`）と `--- FAIL: TestM4305_MigrationIsGenerated`。戻して緑（`RESTORED_EXIT=0`）。
- **段 (ii)（追補の後）**：

```text
$ make test-go-debug > /tmp/m4305/go-add1.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE '^--- FAIL' /tmp/m4305/go-add1.txt
0
$ make test-web > /tmp/m4305/web-add1.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  252 passed (252)
      Tests  3315 passed (3315)
$ make e2e > /tmp/m4305/e2e-add1-full.txt 2>&1; echo "EXIT=$?"
  456 passed (9.1m)
EXIT=0
$ grep -c '✘' /tmp/m4305/e2e-add1-full.txt
0
```

- 設計伝達レポートは改訂①として §3-1 に 1 行足した。レビューは再実施していない（開発者の指摘どおりの局所の直しで、範囲の外は生成器が止める）。

## 14. 開発者の実機確認（2026-09-30）

製造が示した手順（0〜7）で開発者が実機（dev DB）を確認した。**結果＝すべて問題なし。追補①（テリーの 2 技から `j.` を外した）も確認済み。**

| # | 確認 | 結果 |
|---|---|---|
| 0 | dev DB のバックアップ ・マイグレ `000014` の適用（`migration completed version=14`） | 問題なし |
| 1 | 仮想コントローラの表記（numeric ・srk。TC ・空中の必殺技 ・`nj.` ・`hj.` ・フロント・フリップに `j.` なし ・長い TC がはみ出さない ・srk の ` (TC)` の読みやすさ） | 問題なし |
| 2 | ステップ一覧 ・上部のレシピ行（`5HP~5HK(TC) > 236LP`） | 問題なし |
| 3 | 既存のコンボは旧い表記のまま → 設定の「キャッシュ再構築」で新しい表記へ | 問題なし（想定どおり） |
| 4 | 既存のカスタムプリセット（書き換えていない行だけが新しい表記） | 問題なし |
| 5 | 確定反撃の画面（空中の必殺技に `j.` 付きの表記） | 問題なし |
| 6 | セットプレイ（キンバリー）：疾駆けが前に付く ／ 以前の採用済みの印が残る（§9.4-3 の推奨 (b)） | 問題なし |
| 7 | 取込：製造が用意した 6 キャラ（ryu ・cammy ・ken ・terry ・c_viper ・zangief）の貼り付け表。新しい表記は 1 件で確定 ・旧い表記は未解決（期待値は HEAD の辞書で実測した値） | 問題なし |

## 付録：本報告を書き終えた後の再検査（常設の検査の全数 ＝レビュー 中-1）

本報告と `progress-log` の索引行を書き終えた後に、常設の検査の全数（1 本目は `check-artifact-integrity.sh`。リリース系の 4 本は段 (ii) の定めにより除く）と、この手番で新規に作った 3 ファイルの `check-md-emphasis.sh` を回した。各コマンドは `bash scripts/<名前>.sh > <ファイル> 2>&1; echo "EXIT=$?"` の形。

```text
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-enum-sync EXIT=0
check-migration-license EXIT=0
check-doc-refs EXIT=0
check-derived-docs EXIT=0
check-followup-backlog EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-public-snapshot EXIT=0
check-instruction-format EXIT=0
check-import-order EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-md-emphasis(3 ファイル) EXIT=0
```

- `check-doc-inventory.sh`（情報提供型）の「型に無いファイル 1 件」は `docs/progress/M48-08-alias-collisions-report.md`（M48-08 からの既存）。本サブで足したファイルは 0 件。
- `character_data/seed-progress.md` の `check-md-emphasis.sh` は 1 行（317 行目）を検出したが、既存の行であり本サブで書いた行（81〜123 行目）ではない（直していない）。
