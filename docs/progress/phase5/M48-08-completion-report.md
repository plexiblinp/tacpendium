# M48-08 完了報告：プリセットの表記を派生技にも付け、被ったら優先の 1 つだけ残す（＋ 確定反撃の画面にも表記を添える）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M48-08-preset-alias-derived-and-priority.md` v1.0.0 |
| 実行 | `/ipf M48-08`（`implement_plan_full`）。Plan Mode で §3.3 の実査（スクラッチで実測）を示し、§9.4 の 4 点 ＋ 追加の 1 点を開発者が選んでから実装した |
| 着手基点 | `175cfa0`（ブランチ `claude/vibrant-hypatia-fms4fh`） |
| 実施日 | 2026-09-27 |
| 段 | 段 (ii)（Go のサービス層・seedgen・マイグレ・`web/src/`・`web/e2e/` に触れた） |
| スキーマ | **変更なし**（一意制約はそのまま） |
| マイグレ | **`000012_data_preset_aliases_derived_priority` を消費**（numeric ＋360 ／ srk ＋347 ＝ 707 行を足すだけ。既存の行の変更 0） |
| 新規依存 | なし（`go.mod`・`web/package.json` の差分 0） |
| CHANGE | `CHANGE-256`（as-built は §7.1） |

---

## 1. 要約

- **生成器の規則**（`internal/seedgen`）: 派生技（`is_derived=true` かつ `command` あり）も層 A の対象にした（U-2 の撤回）。同じキャラ・同じプリセットで表記が被ったら、全部落とすのではなく **派生でない技 → 派生技 → `moves.id`（＝CSV の行順）の小さい順** の 1 つだけ残す。移動系の表記と被ったら移動系が残る。**両プリセットの移動系の表記を予約**した（srk の派生技が numeric の `4`・`66` 等を取らない）。旧規則は `FormatPreM4808` として名前付きで凍結した（凍結 golden 000090/000091 と差分の引き算の基準）。
- **マイグレ 000012**: 新しい規則の出力から旧規則の出力（＝000008 の行）を引いた行だけを足す。生成器のテストが生成し、byte 一致を固定する。**今の行は 1 行も変わらない**（生成器が、既存の行が変わるなら生成を止める）。
- **取込（他から引っ越し）**: 生成器が被りの表を `internal/aliascollision/table_gen.go` として出す。取込は「落ちた技 × 被った表記」を辞書へ足してから索引を作る。⇒ 被った表記は当たりが 2 件以上になり、今の規則のまま**候補**として出る（黙って 1 つの技に決まらない）。スキーマ変更なし。
- **カスタムプリセット**: 足さない（開発者決定）。表示は基のプリセットへ戻って引くため、新しい表記は既存のカスタムでも出る。
- **確定反撃の画面**: サーチ・マイリスト（隠したもの管理を含む）の必殺技・特殊技の技名の横に、既定のプリセットの表記を小さく添えた（`DES-005` §6.9 と同じ解決。既定が公式表記なら別名も技の一覧も取得しない）。
- **ボタンの行なし**（`M48-06` 付録 A の数え方）: numeric **558 → 310** ／ srk **549 → 289**。**今は表記が出ていて、変えた後に出なくなるボタン 0**。

## 2. 開発者の選択（Plan の承認の引用）

Plan（`/root/.claude/plans/m48-08-prancy-naur.md`）への開発者の回答（2026-09-27）:

| # | 論点 | 開発者の選択 |
|---|---|---|
| §9.4-1 | 被りの優先の例外 | **「非派生→派生→id」**（具体例の表〔Plan 付録 E〕を求められて示したうえで選択。例外なしとの違いは alex `6MP` チョップ ・ken `214K` 空中竜巻旋風脚の 2 組だけ） |
| §9.4-2 | 取込で黙って決めない仕組み | **(a) で進める**（生成器が被りの表を Go のデータとして出し、取込が辞書へ足す） |
| §9.4-3 | 既存のカスタムプリセット | **(a) 足さない** |
| §9.4-4 ＋ 追加 | 確定反撃の画面の置き方 ／ プリセットを跨いだ移動系の表記との一致 | **横に小さく ＋ 移動系を予約** |

## 3. 着手前の確認の結果（指示書 §3.3）

§3.3 の実査は Plan に全量を載せた（Plan §3.3-1〜8）。要点と、実装後の実測で変わった点:

| # | 結果 |
|---|---|
| 3.3-1 | (a) 行 numeric 1996 → **2356**（＋360）／ srk 2024 → **2371**（＋347）。(b) ボタンの行なし 558 → **310** ／ 549 → **289**。(c) **0**（V2 の規則）。(d) 被りの組 numeric **243** ／ srk **229**（技が残った組。移動系の表記と被った 9 ＋ 9 行は含めない）。★Plan 時点の srk ＋357 ・231 組は、開発者決定「移動系を予約」で srk の派生技 9 行（と DR 版 1 行）が作られなくなった分だけ減った |
| 3.3-2 | 全一覧と「不自然に見える組」の別表 ＝ `docs/progress/M48-08-alias-collisions-report.md`（numeric 57 組 ・srk 43 組に印。「派生が元技より先」は 0） |
| 3.3-3 | 仕組み (b) は今のデータでは成立しない（`moves` に command 列が無い ・`move_commands` は派生技を持たない）。一意を主張していたテストの仕分けと改め方は §5 |
| 3.3-4 | 連番 `000012`。追加だけ（UPDATE ・DELETE を含まない） |
| 3.3-5 | 既存の行の表記が変わるもの **0**（テスト `TestM4808_ExistingRowsSurvive` と `TestRun_M4808_AddsOnlyNewBuiltinAliases` が固定） |
| 3.3-6 | カスタムは作成時に 1 回複製するだけ。「利用者が書き換えた」印は無い。表示は基へ戻って引く |
| 3.3-7 | ノードの型に分類が無い ⇒ 画面側で技の一覧を code で突き合わせる（API は変えない） |
| 3.3-8 | E2E 基準値（コードに触る前・前景）: `make e2e` **EXIT=0 ・441 passed**（`/tmp/m4808/e2e-base.txt`） |

**確定反撃の画面の撮影（§9.4-4。今 ／ 案）**: E2E `m48-08-punish-preset-alias.spec.ts` が `web/test-results/<テスト名>/` へ 3 枚を出す（生成物のためコミットしない。`make e2e-only P=m48-08` で再現できる）。

| 画像 | 見え方 |
|---|---|
| `punish-search-official.png`（今＝既定が公式表記） | M48-08 以前と同じ。技名だけ |
| `punish-search-numeric.png`（案＝既定が numeric） | 相手の技の行が「弱昇龍拳 `623LP` 有利 +30F」、特殊技の行が「紫電カカト落とし `MK` 有利 +20F」。表記は技名の直後に小さい灰色で並ぶ。通常技（しゃがみ強P 等）・投げには付かない |
| `punish-list-numeric.png`（案） | 相手の技 ・採用コンボの始動技の横に `623LP` |

## 4. 実装

| 面 | ファイル | 中身 |
|---|---|---|
| 生成器 | `internal/seedgen/generate_m2002.go` ・`format.go` | 層 A の派生技の扱い ・`keepPriorCollisions`（優先の 1 つ）・両プリセットの移動系の予約 ・`AliasResult.Collisions`。`FormatPreM4808` を新設し、`FormatCurrent` を新規則にした |
| 生成器 | `internal/seedgen/generate_m4808.go`（新規） | `GenerateAliasDelta`（差分マイグレ。既存の行が変わるなら error）・`RenderCollisionTable`（被りの表の Go ソース。gofmt 済み） |
| CLI | `cmd/seedgen/main.go` | 凍結 golden 000090/000091 の stem を `FormatPreM4808` へ（`-check` が赤くならない。実測 `OK: 生成物は既存ファイルと一致`） |
| データ | `migrations/000012_data_preset_aliases_derived_priority.{up,down}.sql`（新規・生成物） | up＝`INSERT … SELECT … NOT EXISTS`（キャラ別）／ down＝numeric ・srk の `preset_id` の中で足した技の行だけを消す |
| 被りの表 | `internal/aliascollision/`（新規） | `aliascollision.go`（`EntriesFor` ・`Groups`）＋ `table_gen.go`（生成物）。seedgen にも aliasindex にも依存しない（`DES-004` §5.7.6） |
| 取込 | `internal/service/intake/service.go` | `loadAliasIndex` が被りの表の行を辞書へ足す。`Service.collided` で差し替え可能（テストの合成の辞書へ実データが混ざらないように） |
| 画面 | `web/src/features/punish/components/PunishMovePresetAlias.tsx`（新規）・`PunishTree.tsx` ・`PunishList.tsx` ・`HiddenItemsPanel.tsx` | 技名の横に `ml-2 text-xs text-gray-500`（`StepPresetAlias` と同じ）。testid `punish-move-preset-alias`（推測で命名） |

## 5. 足したテスト ・改めたテスト（指示書 §5）

| 指示書 §5 の行 | テスト |
|---|---|
| 生成器: 派生技に行ができる | `TestM4808_DerivedMoveGetsLayerA` |
| 生成器: 被ったら優先の 1 つ ／ 移動系が残る | `TestM4808_CollisionKeepsPrior`（非派生どうし ・派生は後ろ ・派生どうし ・移動系〔他プリセットの予約を含む〕・旧規則は予約しない） |
| 生成器: 今出ている表記が消えない | `TestM4808_ExistingRowsSurvive`（実データ全 31 キャラ × 2 プリセット） |
| 生成器: golden | `TestM4808_DeltaMigrationIsGenerated` ・`TestM4808_CollisionTableIsGenerated` ・実測 `TestM4808_GenerationMeasurements`。旧規則の golden ・実測（000090/91 ・M20-02 ・第四波）は `FormatPreM4808` で凍結 |
| 逆引き: 被りあり → 候補 ／ 被りなし → 1 件 | `TestResolve_CollidedAliasIsNotResolvedSilently`（同じ入力で表の有無の両方）・`TestNew_UsesCollisionTable` ・実データ `TestRealData_CollidedNotationsNeverResolveSilently`（243 表記すべてが 2 件以上 ＋ 対照 ryu `236LP` が 1 件） |
| マイグレ: up ・down ・グラウンドトゥルース ・前進 | `TestRun_M4808_AddsOnlyNewBuiltinAliases`（差分が生成器の差分 707 行と一致 ・down 前に対象外の行を仕込む ・再 up）・`TestRun_M4808_BuiltinAliasesMatchGenerator`（v11＝旧規則 4578 行 ／ v12＝新規則 5285 行が生成器と一致）・既存の `forward_compat_v010_test.go`（sha256 固定は 000001〜000009。緑） |
| カスタム: 行が増えない ・書き換えた行が変わらない | `TestRun_M4808_AddsOnlyNewBuiltinAliases` の中（カスタムを複製して 1 行書き換え、up ・down ・再 up を通す） |
| 確定反撃の画面 | `PunishMovePresetAlias.test.tsx`（5 本: 必殺技 ・特殊技に出る ／ 通常技 ・表記なし ・一覧に無い code には出ない ／ 公式なら取得しない ／ サーチ ／ マイリスト）・E2E `m48-08-punish-preset-alias.spec.ts`（3 本） |

**一意を主張していたテストの改め方**（§4.2「主張の中身＝黙って決まる表記が無い を保つ」）:

| テスト | 改め方 |
|---|---|
| `TestRealData_StrictStageHasNoCollisions` | 正規化の緩めすぎ（別の文字列が同一視される）は引き続き 0 を主張。**辞書そのものが同じ文字列で別の技を指す組**（プリセットを跨いだ一致。15 組）は除外して件数を固定 |
| `TestRealData_RelaxedStageCollisionsAreOnlyCAvsSA3` | 上と同じ除外 ＋ M48-08 で生まれた既知の 2 組（akuma `236236k` に天魔豪斬空が加わる ／ dee_jay `hk`）を顔ぶれごと固定 |
| `TestBaseline_Y_ExistingNotationsAllResolve` | 辞書が多義の表記（30。引く回数の単位）は「2 件以上になること」を主張し、それ以外（8472）は 1 件で確定を主張 |
| `TestBaseline_Y_RelaxedCollisionBaseline` | 31 → 47（内訳はテストの注記） |
| `TestThirdStage_AliasRowCountUnchanged` ・`migrate_test.go` の件数 | 7635 → 8342 ／ numeric 2275 → 2635 ・srk 2303 → 2650 |
| `TestAliases_CollisionDropsBothSides` ・`TestAliases_DoNotGuess` ・`TestM2006_NoInputDerivedJoinsCollisionPool` | 旧規則（`FormatPreM4808`）で回して凍結。M2006 は新規則の期待も足した |
| `TestRepository_FindAlias_NotFound` ・`TestRenderSteps_FallbackToOfficialJaMove` | 対象の技を `denjin_charge_hadoken`（表記を持つようになった）→ `denjin_charge_od_hadoken` へ |
| E2E `m48-06` ・`m44-04` ・`m20-07` | `m48-06`＝表記が出ない側を被りに負けた系統へ付け替え、勝った系統は表記が出ることを足した。`m44-04`＝表記の無い技の例を付け替えた。`m20-07`＝注記を省いた `236236P` の例を ryu（被るようになった）から luke へ |

### 5.1 破壊確認（playbook §4.32。型の通る形で壊し、直後に戻した）

| 壊し方 | 赤になったテスト（逐語） |
|---|---|
| `keepPriorCollisions` の順位で派生技を後ろへ回さない（`tier = 0`） | `--- FAIL: TestM4808_CollisionKeepsPrior/派生技は行順が先でも非派生の後ろ`（`非派生の chop が残っていない`）／ `--- FAIL: TestM4808_ExistingRowsSurvive`（`numeric: alex/chop の表記 "6MP" が新しい規則で "" になった` ほか ken ・rush_chop）／ 実測 ・生成物の一致の 3 本 |
| 取込が被りの表を辞書へ足さない | `--- FAIL: TestResolve_CollidedAliasIsNotResolvedSilently`（`被った表記が黙って確定した: … MoveCode:kept_move Resolved:true`） |
| `aliascollision.EntriesFor` が常に nil | `--- FAIL: TestRealData_CollidedNotationsNeverResolveSilently`（`被った表記が 1 件に確定した` が **229** 行。Plan の「仕組みが無いと 229 表記が黙って確定」と一致） |

戻した後、同じテストは緑（`RESTORED_EXIT=0`）。

## 6. 段 (ii) のテスト（逐語。レビュー取り込み後の最終）

```text
$ make test-go-debug > /tmp/m4808/go-final.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
$ grep -cE '^--- FAIL' /tmp/m4808/go-final.txt
0
$ grep -cE '^ok ' /tmp/m4808/go-final.txt
66
$ make test-go > /tmp/m4808/go-final-nodebug.txt 2>&1; echo "GO(non-debug) EXIT=$?"
GO(non-debug) EXIT=0
$ grep -cE '^--- FAIL' /tmp/m4808/go-final-nodebug.txt
0
$ make test-web > /tmp/m4808/web-final.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  252 passed (252)
      Tests  3305 passed (3305)
$ make e2e > /tmp/m4808/e2e-final.txt 2>&1; echo "EXIT=$?"
  444 passed (8.4m)
EXIT=0
$ grep -cE '✘' /tmp/m4808/e2e-final.txt
0
```

- E2E の経過: 基準値 441 passed（EXIT=0）→ 取り込み前の全数 443 passed ・1 failed（`m20-07` の SA 注記の例。§5 の表のとおり直した）→ **取り込み後の全数 444 passed ・EXIT=0**（増えた 3 本は `m48-08` の spec）。

### 6.1 常設の検査

1 本目は `check-artifact-integrity.sh`。各コマンドを `bash scripts/<名前>.sh > <ファイル> 2>&1; echo "EXIT=$?"` の形で回した（Phase D の後）。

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
check-import-order EXIT=1
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
```

- `check-import-order.sh` の EXIT=1 は着手前から（現在 99 ／ ベースライン 98）。本サブの変更 ・新規ファイルは違反一覧に 0 件（§12）。
- `check-doc-inventory.sh`（情報提供型）: 「型に無いファイル 1 件」＝`docs/progress/M48-08-alias-collisions-report.md`。置き場は指示書 §7.4 が求めたとおり。型への登録は設計卓の判断（レビュー 低-8）。
- リリース系の 4 本は回していない（段 (ii) の定め）。

## 7. ■ 併せて更新が要るもの

### 7.1 `CHANGE-256` の as-built（通知書 §2 との突き合わせ）

| # | 通知書 §2 の反映案 | as-built |
|---|---|---|
| a | `DES-004` §5.5: 派生技も対象 ・被ったら `moves.id` の小さい 1 つ ・実測表 | **派生技も対象**（`command` が空の派生技は今までどおり）。**優先＝派生でない技 → 派生技 → `moves.id` の小さい順**（例外 1 つ＝開発者決定）。**両プリセットの移動系の表記を予約**（通知書に無い追加。取込で `4` ・`66` 等が割れないため）。実測: 被りの組 numeric 243 ・srk 229 ／ 落ちた技 335 ・321 ／ 移動系と被って作らない 9 ・9 |
| b | 逆引き ・`DES-002` | **仕組み (a)**: 生成器が `internal/aliascollision/table_gen.go` を出し、取込が「落ちた技 × 被った表記」を辞書へ足す。**② 表記照合（名前の列）の経路で**、被った 243 表記はすべて候補になる。★① トークン照合（`move_commands`）が先に当たる入力は既存の挙動のまま（§12）。★**DES-004 §5.7.4 の「(b) 解決しなくなった入力 0」とは衝突する**（Plan の実測＝今は 1 件で確定している入力 127 が候補になる。開発者決定 D-1037 の帰結として進めた）。★トークン照合（`move_commands`）は変えていない |
| c | `DES-004` §6.1 | **既存のカスタムには足さない**。新しく作るカスタムには入る（複製元に在るため）。表示は `base_preset_code` へ戻って引く |
| d | `DES-005` §6.9 | ボタンの行なし numeric 558 → 310 ／ srk 549 → 289（表記の出ないボタン 574 → 335 ／ 565 → 314） |
| e | `DES-005` §5.20 ・§5.21 | 相手の技 ・自分の始動技が `special` ・`unique` のとき、技名の横に小さく（隠したもの管理のタブも含む） |
| — | マイグレ | **`000012_data_preset_aliases_derived_priority`**（連番消費 1）。**★差分マイグレは CLI ではなく生成器のテストが生成する**（`TACPENDIUM_UPDATE_GOLDEN=1 go test ./internal/seedgen/ -run TestM4808_`） |

### 7.2 その他

- **説明書**: プリセットの章（派生技にも表記が付く ・被った表記は 1 つだけ ・既存のカスタムには新しい行が無いが表示はされる）／ 確定反撃の章（技名の横の表記）。**本サブでは編集していない**（指示書 §7.4 が求めるのは本節への記載）。
- **`DES-004` §5.5 の実測表**（`des004-alias-collision-table-stale`）: 上の 7.1-a の数へ（設計卓の手番）。
- **マイグレ連番**: 次は `000013`（`ls migrations/` の実査＝最後が 000012）。ボード §2.2 の「次に払い出す番号」の更新は設計卓。
- **CHANGE 番号**: 新たに起票していない（`CHANGE-256` は起票済み）。
- **版を上げた文書**: なし。
- **実施の状態（Phase D の後に記入）**: `docs/progress/progress-log.md` へ索引行を追記済み ／ 設計伝達レポート `docs/handover/design-reports/20260927-m48-08-design-exceptions.md` を作成済み ／ `docs-map.md` は再生成していない（設計卓の手番＝`D-979`）。

## 8. 判断したこと（複数案と選定の理由）

1. **優先の順位の「派生技」の範囲**: 派生技のうち**層 A で新しく作る行だけ**を後ろへ回した（層 C-3 ・層 B が既に作っていた派生技の行は順位を落とさない）。代案＝派生技を一律に後ろ。一律にすると、既存の層 C-3 の行（派生技）と新しい派生技の層 A の行が同じ順位になり、`moves.id` の順で既存の行が負けうる（「今ある行は変えない」が崩れる）ため。実データでの結果は同じ（`TestM4808_ExistingRowsSurvive` が固定）。
2. **差分マイグレを CLI ではなくテストで生成**: 代案＝`cmd/seedgen` に `-mode aliases-delta` を足す。凍結 golden の再生成（M33-03）と同じ「生成に使う引数がテスト本体と同一」の形を採り、byte 一致の検査を同じテストに持たせた。
3. **被りの表の置き場**: Go のデータ（`internal/aliascollision`）。代案＝SQL の表（スキーマ変更で不可）／ 実行時に command から検出（データが無く不可）。
4. **取込の被りの表をサービスへ注入**: 本番は `New` が実データの表を入れる。テストの合成の辞書（キャラ `ryu` 等）へ実データの被りが混ざり、既存の単体テストが実データに依存する形になったため、`Service.collided` で差し替えられるようにした。
5. **画面の分類の取り方**: API を変えず、キャラの技の一覧（既存のキャッシュ）を code で突き合わせた。代案＝ノードの DTO に `category` を足す（API 変更。指示書の範囲外）。

## 9. 否定形確認（指示書 §4.6）

```bash
for k in 'ReasonDerived\b' '"derived"' 'dropCollisions' '非派生のみ' '派生は投入しない' '両方落とす' '両方とも' 'U-2'; do
  n=$(grep -rnE "$k" internal cmd web/src --include=*.go --include=*.ts --include=*.tsx | wc -l); echo "$k => $n"; done
```

```text
ReasonDerived\b => 12
"derived" => 13
dropCollisions => 5
非派生のみ => 6
派生は投入しない => 0
両方落とす => 6
両方落ち => 5
両方とも => 9
U-2 => 14
```

★「両方落ち」は取り込み（レビュー 高-2）で走査語に足した（活用形を取りこぼしていた）。件数は取り込み後の値。

残した行の理由:

| 語 | 残した理由 |
|---|---|
| `ReasonDerived` ・`"derived"`（seedgen） | 旧規則（`FormatPreM4808` ・`FormatPreM2003`）の凍結のため定数を残す。定数の godoc に「FormatCurrent では出ない」を足した。新規則のテストは 0 件を主張 |
| `"derived"`（`moveindex.SkipDerived` ・`web/src` の gamepad/keyboard の `source`） | 別の概念（`move_commands` の索引 ／ 方向入力の由来）。本サブの規則ではない |
| `dropCollisions` | 旧規則の関数として残す。godoc に「旧規則。M48-08 で改めた」を足した |
| `非派生のみ` | `move_commands` の seed の説明（索引は引き続き非派生のみ）。本サブの規則ではない |
| `両方落とす` ・`両方落ち` ・`両方とも` | seedgen ・aliasindex の歴史の注記（M20-02 ・M22-07 の当時の理由）は残し、今の規則と読まれうる箇所へ「M22-07 当時の規約。M48-08 以降は優先の 1 つ」を添えた（`d42ccb3` ・取り込みで `classify_m2207_test.go` の 114 行も）。旧規則を凍結したテスト（`FormatPreM4808`）の文言 ・`format.go` の旧規則の説明はそのまま。他は無関係の文脈（原子性 ・入力の由来 等） |
| `U-2` | 撤回の記録（「U-2 の撤回」）と、旧規則の説明。`resolver_test.go` ・`repository_test.go` の M20-02 当時の段落は「当時の記録」と明示した（レビュー 高-1） |

★歴史記録（`docs/progress/`・`character_data/command-correction-history.md`）は書き換えていない（`D-274` (3)）。

## 10. 変更統計

```text
$ git diff --stat 175cfa0
 cmd/seedgen/main.go                                |   14 +
 docs/progress/M48-08-alias-collisions-report.md    |  643 +++++++++
 docs/progress/M48-08-completion-report.md          |  221 +++
 internal/aliascollision/aliascollision.go          |   48 +
 internal/aliascollision/table_gen.go               |  312 ++++
 internal/aliasindex/m2207_baseline_test.go         |   31 +-
 internal/aliasindex/m2207b_third_stage_test.go     |    6 +-
 internal/aliasindex/realdata_contract_test.go      |  143 +-
 internal/infra/migration/migrate_m4808_test.go     |  252 ++++
 internal/infra/migration/migrate_test.go           |    8 +-
 internal/repository/preset/repository_test.go      |   16 +-
 internal/seedgen/classify_m2207_test.go            |   10 +-
 internal/seedgen/format.go                         |   28 +-
 internal/seedgen/generate_m1403f_test.go           |   12 +-
 internal/seedgen/generate_m2002.go                 |  169 ++-
 internal/seedgen/generate_m2002_golden_test.go     |   21 +-
 internal/seedgen/generate_m2002_test.go            |   24 +-
 internal/seedgen/generate_m2006_test.go            |   16 +-
 internal/seedgen/generate_m4808.go                 |  182 +++
 internal/seedgen/generate_m4808_test.go            |  330 +++++
 internal/service/intake/service.go                 |   14 +-
 internal/service/intake/service_test.go            |   54 +-
 internal/service/notation/resolver_test.go         |   20 +-
 ...2_data_preset_aliases_derived_priority.down.sql | 1156 +++++++++++++++
 ...012_data_preset_aliases_derived_priority.up.sql | 1526 ++++++++++++++++++++
 web/e2e/m20-07-intake-reverse-lookup.spec.ts       |   11 +-
 web/e2e/m44-04-vc-preset-labels.spec.ts            |   17 +-
 web/e2e/m48-06-vc-preset-label-missing.spec.ts     |   57 +-
 web/e2e/m48-08-punish-preset-alias.spec.ts         |  129 ++
 .../punish/components/HiddenItemsPanel.tsx         |   12 +-
 web/src/features/punish/components/PunishList.tsx  |    7 +-
 .../components/PunishMovePresetAlias.test.tsx      |  198 +++
 .../punish/components/PunishMovePresetAlias.tsx    |   54 +
 web/src/features/punish/components/PunishTree.tsx  |   13 +-
 34 files changed, 5667 insertions(+), 87 deletions(-)
```

★新規のつもりのファイル（`internal/aliascollision/*` ・`generate_m4808*.go` ・`migrate_m4808_test.go` ・`000012_*` ・`PunishMovePresetAlias*` ・`m48-08-*.spec.ts` ・`M48-08-*-report.md`）は `+` だけであることを Phase A 後に確認した（deletions 0）。

## 11. レビューの取り込み

レビュー報告書 `docs/progress/m48-08-review.md`（fresh subagent）。**高 3 ・中 2 ・低 8**。採否と理由は同報告書の末尾「## 取り込み結果（自動トリアージ）」。

| 優先度 | 件数 | 採用 | 不採用 |
|---|---|---|---|
| 高 | 3 | 3 | **0** |
| 中 | 2 | 2 | 0 |
| 低 | 8 | 7 | 1（低-6 描画部の共通化＝他の面に触れる改修で射程外） |

- **「高」指摘の不採用は 0 件**（エスカレーション不要）。再レビューは行っていない（往復 1 回）。
- 取り込みでソースを変えたため、段 (ii) は取り込み後に回し直した（§6）。

## 12. 設計伝達レポート §4 へ回す原稿

設計伝達レポート `docs/handover/design-reports/20260927-m48-08-design-exceptions.md` §4 へ書いた（`m48-08-alias-collision-review` ・`intake-token-stage-silent-min-id` の新規登録の候補、`check-import-order.sh` の既存の赤、`check-doc-inventory.sh` の 1 件、低-6 の不採用、説明書）。★停止規律の §J 原稿は無い（往復上限に達していない）。

- **トークン照合の黙った確定**（射程外で見つけた事実）: 取込の ① トークン照合（`move_commands`）は、同じコマンドの非派生技が複数あると `moves.id` 最小へ黙って確定する（例 rashid `214LK`＝イーグル・スパイク vs アラビアン・スカイハイ）。本サブは表記照合だけを扱った。**該当しうる被りの組の上限の見積もり＝非派生が 2 技以上の組 numeric 61 ／ srk 52**（トークンの一致までは数えていない）。
- **`check-import-order.sh` が着手前から赤**（ベースライン 98 ／ 現在 99。本サブの変更・新規ファイルは違反一覧に 0 件）。

## 13. 開発者の手動確認（2026-09-28・追記）

| 確認 | 結果 | 扱い |
|---|---|---|
| 仮想コントローラ | 基本的に問題なし。ターゲットコンボの表記が numeric ・srk で分かりにくい | 設計伝達レポート §4-7（`target-combo-preset-alias-readability`）へ。本サブでは直さない（表記の出し方の判断＝ハード列） |
| 確定反撃の画面 | 問題なし | — |
| 取込（他から引っ越し） | 製造が用意した貼り付け表（ラシード ・舞 ・リュウ ・ザンギエフ ・アレックス）で確認し、問題なし | — |
| 既存のカスタムプリセット | 問題なし | — |
| ホールド版（2026-09-28） | ほぼ問題なし。マリーザ【ホールド】カエルムアークだけ numeric ・srk でも技名だけ（被りに負けて表記が無い） | 類似の全数（派生でない技で表記が付かない＝両方 66 技 ・numeric だけ 9 技）を設計伝達レポート §4-9 へ。本サブでは直さない（指示書 §1.3「区別の付く別の表記」は射程外） |
| 共通の要望: 長いカスタムの表記 | 設計卓へ申し送り（直すかは製造の判断） | 設計伝達レポート §4-8（`custom-preset-alias-length-limit`）へ。本サブでは直さない（`DES-006` に VAL を足す設計の変更で、プリセット管理の面） |

## 付録：本報告を書き終えた後の再検査

本報告を書き終えた後に、完了報告を入力に取る 3 本と `check-md-emphasis.sh`（この手番で新規に作った 4 ファイル）を回し直した。

```text
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-md-emphasis(4 ファイル) EXIT=0
```
