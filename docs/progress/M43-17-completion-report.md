# M43-17 完了報告: SF6 の 2026-12-17 のバランス調整の反映

- 指示書: `docs/instructions/M43-17-sf6-1217-balance-apply.md`（Plan Mode 必須）
- チェックリスト: `docs/instructions/reviews/M43-17-review-checklist.md`
- ブランチ: `claude/quirky-brown-a5cx4p`
- 着手基点: `271683e`（Merge pull request #547）
- 実行: `/ipf M43-17`（`implement_plan_full`）
- 日付: 2026-12-19

## 1. Plan の承認（§9.4 ・全行の表）

開発者の回答（逐語）:

> Approve all recommended

承認された推し（Plan の ■1〜■4）:

| # | 決めること | 承認された案 | 実際 |
|---|---|---|---|
| ■1（§9.4-1） | マイグレの本数 | 1 本（`000019`）に値の UPDATE ・INSERT ・印 ・版をまとめる。凍結 golden は「変える前の値へ戻して読む」層で守る | 2 本に分けた（§4.2）。指示書 §9.4-1 の推しが予め置いていた「分かれるなら 2 本（`000020`）」の側 |
| ■2（§9.4-2） | 新しい行の move_code ・技名 | `*_holding` ／ `*_max_holding_*`。command は空、`is_derived=true`（akuma の最大溜めと同じ型） | 承認どおり |
| ■3（§9.4-3） | 円筒の 4 行の硬直 | 0（全体は本体が動けるまでのまま。式の例外の一覧に理由を書く） | 承認どおり |
| ■4 | ケン しゃがみ弱K の印 | 印を付ける（`chain_cancel_total` だけが変わる行） | 承認どおり |

承認された全行の表（Plan の逐語。既存の行 64 ・21 CSV、うち連動 25 ／ 新しい行 8 ／ 印 `2026.12.17.01` は 72 行）。`internal/infra/migration/migrate_m4317_test.go` の `m4317WantValueDiffs`（98 値）と `m4317NewMoves`（8 行）は、この表を 1 値ずつ写したものである（レビュー 中-1）。機械の突き合わせは §3.1。

| キャラ | move_code | 今 → 新 | 根拠 |
|---|---|---|---|
| ryu | standing_heavy_punch | on_block -2→-3 | A1 |
| ryu | rush_standing_heavy_punch | on_block 2→1 | A2 連動 |
| ryu | standing_heavy_kick | on_block 1→3 | A3 |
| ryu | rush_standing_heavy_kick | on_block 5→7 | A4 連動 |
| ryu | high_double_strike | on_block -8→3 | A5 |
| ken | standing_heavy_kick / rush_ | on_block -5→-4 ／ -1→0 | A6 ・A7 |
| ken | forward_step_kick | on_hit 3→2 | Q2 §9.7 |
| ken | crouching_light_kick | chain_cancel_total 13→12 | Q21 §9.8 |
| ingrid | crouching_medium_kick / rush_ | on_hit 1→2 ／ 5→6 | A8 ・A9 |
| ingrid | sun_flare_lv1 / rush_ | active 6→8 ・recovery 21→19（両方） | Q25 §9.6 ・C86 |
| c_viper | crouching_medium_kick / rush_ | rec/total 17/27→19/29 ／ 17/38→19/40 | A12 ・A13 |
| terry | sa2_twin_geyser | rec/total 43/70→42/69 | A14 |
| lily | crouching_medium_punch | startup/total/on_block 8/28/-3→7/27/-2 | A15〜17 |
| lily | rush_crouching_medium_punch | 19/39/1→18/38/2 | A18 |
| lily | horn_breaker / rush_ | rec/total 18/35→20/37 ／ 18/46→20/48 | A19 ・A20 |
| kimberly | standing_heavy_kick / rush_ | on_block 2→3 ／ 6→7 | A21 ・A22 |
| kimberly | hisen_kick / rush_ | on_block -3→-2 ／ 1→2 | A23 ・A24 |
| mai | crouching_medium_punch / rush_ | on_hit 5→4 ／ 9→8（on_block -3 は変えない＝Q7） | A25 ・A26 |
| zangief | german_suplex ・brain_buster | startup/total 5/30→8/33（両方） | Q24 |
| zangief | siberian_express / _od | rec/total 41/70→55/84 ／ 44/68→55/79 | Q9 ・Q10 |
| zangief | rush_siberian_express / _od | 41/81→55/95 ／ 44/79→55/90 | 連動 |
| manon | degage_heavy / rush_ | on_block -9→-10（on_hit は取り下げ） | A33 ・A34 |
| m_bison | crouching_heavy_punch / rush_ | on_block -9→-4 ／ -5→0 | A35 ・A36 |
| jamie | intoxicated_assault_1hit | on_block -11→-10 | A37 |
| alex | standing_heavy_kick_holding / rush_ | on_block 2→3 ／ 6→7 | A38 ・A39 |
| blanka | aerial_rolling_attack_od ・lightning_beast_od_aerial_rolling_attack | rec/total/on_block 15/40/1→19/44/-3（両方） | A40 ・Q13 |
| chun_li | hakkei / rush_ | on_block -1→1 ／ 3→5 | A41 ・A42 |
| chun_li | serenity_stream_cancel | active/total 37/37→32/32 | Q14 |
| chun_li | sa1_aerial_kikosho | on_block -20→-18 | Q23 |
| dee_jay | waning_moon | on_block 1→2 | A44 |
| e_honda | crouching_medium_punch / rush_ | on_hit 3→5 ／ 7→9 | A45 ・A46 |
| e_honda | crouching_heavy_punch | s/a/r/t 11/4/19/33→10/5/18/32 | A47 ・A48 ・C84 |
| e_honda | rush_crouching_heavy_punch | 22/4/19/44→21/5/18/43 | A49 ・C85 |
| ed | crouching_light_punch / rush_ | on_hit 3→4 ／ 7→8 | A50 ・A51 |
| elena | trunk_slap_2hits | on_block -11→-17 | A52 |
| yasmine | standing_heavy_punch / rush_ | damage 800→900 | A53 ・A54 |
| yasmine | bayani_od_alon | on_block -1→1 | Q18 |
| yasmine | talim_ng_hangin_od / rush_ | startup/total 20/49→17/46 ／ 31/60→28/57 | A55〜57 |
| yasmine | linya_ng_liwanag / rush_ | startup/total 22/54→20/52 ／ 33/65→31/63 | A58〜60 |
| arjun | breathing_ring / rush_ | active 32→42（全体 48 ／ 59 は変えない） | `D-1438` #3（例外） |
| arjun | breathing_ring_od / rush_ | startup 17→15 ／ 28→26 ・active 32→79（全体 48 ／ 59） | `D-1438` #3（例外） |

新しい行 8 本（Plan の逐語）:
- `yasmine linya_ng_liwanag_holding`【ホールド】リニャ・ン・リワナグ：22/13/20/54 ・on_block -3 ・1100
- そのラッシュ版 `rush_linya_ng_liwanag_holding`：33/13/20/65
- `ed psycho_flicker_max_holding_{light,medium}`【最大ホールド】弱 ・中サイコフリッカー：89/5/24/117 ・on_hit 空 ・on_block 4 ・1200
- `ed psycho_flicker_max_holding_heavy`：89/10/19/117 ・on_hit 空 ・on_block 空 ・1200 ・fastest_unreachable は true（ホールド版から写す）
- ラッシュ版 3 本：100/…/128（発生と全体だけ +11。ほかの値は元技と同じ）

## 2. §3.3 着手前の確認（Plan で報告済みの要約）

1. マイグレの末尾は `000018`（撤退条件 1 に当たらない）。
2. 今の値 98 個（64 行）を CSV と機械で照合し、不一致 0。新しい値で式に合わないのは円筒の 4 行だけ。
3. 円筒の値は指示書 §1.2 #3（`D-1438`）の 42 ／ 79 を採った（報告 §9.9 と HTML の暫定値 32 ／ 34 より新しい）。撤退条件 3 には当たらない。
4. 式の検算は `internal/seedgen/generate.go` の `validate` だけ。持続（`active`）を読むのはセットプレイの重ねの窓だけで、空振りの消費は全体（`total`）を使う。持続 > 全体でも壊れない（撤退条件 2 に当たらない）。
5. 凍結 golden（`000026` ・`000030` ・`000045` ・`000055` ・`000084` ほか、`readCSVBeforeM5404` で読むテスト）は値を変えるだけでも赤になる。⇒ `readCSVBeforeM4317` を足した。

## 3. 実装

### 3.1 CSV と印（§4.1）

- 21 CSV の 64 行 98 値を書き換え、各 CSV の末尾に 8 行を足した。値が変わった行と足した行だけに `last_changed_game_version`＝`2026.12.17.01`。
- 機械の突き合わせ（書き換えの後。scratchpad の `postcheck.py`。Plan の全行の表を写した `changes.py` と CSV を照らす）:

```
行 64 値 98 新の値と不一致 0
印の付いた行 72 = 変更 64 + 新しい行 8 : True
```

- 同じことを Go のテストも見る: `TestM4317_CSVHoldsNewValuesAndMarks`（印の付いた行の集合 == 変えた行 ＋ 足した行。完全一致）・`TestM4317_NewRows`（足した行の値をリテラルで）・`TestM4317_Counts`（64 ／ 98 ／ 8）。
- 足した 8 行:
  - ed `psycho_flicker_max_holding_{light,medium}`（89/5/24/117 ・on_block 4 ・1200）／ `_heavy`（89/10/19/117 ・on_block 空 ・`fastest_unreachable=true`）／ それぞれのラッシュ版（発生 ・全体 +11＝100/…/128）
  - yasmine `linya_ng_liwanag_holding`（22/13/20/54 ・on_block -3 ・1100）／ `rush_linya_ng_liwanag_holding`（33/13/20/65）
  - いずれも command 空 ・`is_derived=true` ・`startup_basis` は元技 standalone ・ラッシュ版 through。
- `character_data/chain-cancel-measurements.md`: ケン Crouch LK 13 → 12。「再実測ログ」の節（D-211 の欄。レビュー 低-3 で独立の `##` 節にした）と更新履歴 v2.8.0 を足した。

### 3.2 マイグレ（§4.2）——2 本に分けた

| ファイル | 層 | 中身 |
|---|---|---|
| `000019_data_sf6_1217_balance` | B（`_data_`） | moves の値の UPDATE（旧の値のままの行だけ）・足した 8 行（`official_ja_move` の別名 ・`original_move_id` ・`is_derived` ・seedgen が出さない 3 列）・印 |
| `000020_games_version_20261217` | A（`_data_` 無し） | `games.current_data_version` を `2026.12.17.01` へ（引き上げだけ）。down は `2026.08.03.01` へ |

- 製造判断（Plan からの変更）: Plan は 1 本だった。段 (ii) の `bash scripts/check-migration-license.sh` が規則 (4a)「`_data_` を持つファイルが層 A の表（`games`）へ書く＝静かな漏れ」で赤になった（逐語は §5.3）。検討した案:
  - (a) `games` の UPDATE を層 B のまま残す → 検査が赤のまま。ライセンスの宣言が実体と食い違う。不可。
  - (b) `000019` から `_data_` を外す → `moves` へ書くので規則 (4b) で赤。不可。
  - (c) 版の引き上げだけを層 A の `000020` へ分ける → 採用。指示書 §4.2 と §9.4-1 が「同じマイグレか `000020` か」を製造に委ね、`000020` を使うなら設計卓が払い出した扱いと定めている。
- 実装: `GenerateGameVersion` は印と版の引き上げを 1 本で出す。`M4317StripGamesBump` が、その出力から版の引き上げの文をちょうど 1 か所だけ外す（0 か所 ・2 か所以上なら止める）。`000020` は `M4317VersionMigration` が出す。
- stem の注意: `current_data_version` を名前に入れると `_data_` を含んでしまう。そのため `games_version` にした（`seed-progress.md` に申し送り）。
- 値の UPDATE は列ごとに `AND <列> = <旧>` で絞る。利用者が技の画面で直した値は上書きしない。down は `AND <列> = <新>` で絞って旧へ戻す。
- down で忠実に戻せないもの（`000019` の冒頭に明記）: `sqlite_sequence` ／ 利用者が足した行の技で作った行 ／ up の後に利用者が編集した値 ／ 印は NULL へ戻す（`000019` の前は全行 NULL だった）。
- 固定: `internal/migrationpin/applied.sha256` へ 4 行を足した（既存の行は不変）。`sha256sum -c` で OK 以外の行は 0。

### 3.3 円筒の 4 行の例外（§4.3）

- `internal/seedgen/generate.go` に `totalFormulaExceptions`（arjun の `breathing_ring` ・`breathing_ring_od` ・`rush_breathing_ring` ・`rush_breathing_ring_od`。理由つき）を置いた。`validate` はこの 4 キーだけ式の検算を飛ばす。一覧に無い行の検算は今のまま。
- 硬直は 0（■3）。

### 3.4 ジャストパリィの除外（§4.4）

- `internal/service/punishfinder/constants.go` の `justParryExcludedCodes` に `model.MoveCodeDriveImpact` を足した。
- 列挙定数の同期: `internal/model/move.go` に `MoveCodeDriveImpact = "drive_impact"`、`web/src/constants/move-code.ts` に `MOVE_CODE_DRIVE_IMPACT` を足した（`check-enum-sync.sh` EXIT=0）。

### 3.5 テスト

| テスト | 見ること |
|---|---|
| `internal/seedgen/generate_m4317_test.go` | `000019` ・`000020` の生成物（固定の一覧の基準）／ 件数 ／ CSV の新の値と印 ／ 足した行 ／ 円筒の例外（キーを 1 つずつ外すと、そのキーだけ 1 件の issue）／ `000019` が `games` へ書かず `000020` が `games` だけへ書く |
| `internal/seedgen/generate_m4317_csv_test.go` | `readCSVBeforeM4317`（足した行を落とし、値を戻し、印を消して 12/17 の前の CSV として読む。CSV の値が「新」でなければ止める） |
| `internal/infra/migration/migrate_m4317_test.go` | v18 → v20 の契約。moves の全行 ・全列の差分 ＝ 期待表（98 値。seedgen の表を写さずリテラルで）＋ 印 64 行 ＋ 足した 8 行。利用者の編集（ryu `high_double_strike` on_block -7）は上書きしない。利用者の技は残る。表ごと（moves 64/72 ・games 1/1 ・preset_aliases 0/8 ・ほか 0/0）。間の v19 で `games` が動かない。down で v18 へ全表一致 |
| `internal/service/combo/m43_17_game_update_test.go` | FR702 を実データの印で。基準 `2026.08.03.01` で印の付いた ryu 立ち強P を含むコンボは影響あり、含まないコンボは影響なし、基準 `2026.12.17.01` なら影響なし |
| `internal/service/punishfinder/m43_17_drive_impact_just_parry_test.go` | ジャストパリィのタブ（承認の経路 ・手動の経路）にインパクトが出ない ／ ガードのタブは今のまま |

期待値の追随（実測で置いた。理由はそれぞれのコメント）:

| テスト | 前 | 後 |
|---|---|---|
| `internal/infra/migration/csv_db_sync_test.go` の `checked` | 3486 | 3494 |
| `internal/aliasindex/m2207b_third_stage_test.go` の行数 | 10572 | 10580 |
| `web/src/features/combo/moveSurfacing.roster.test.ts` の総数 ／ special ／ 判定の付く special | 3486 ／ 1060 ／ 964 | 3494 ／ 1064 ／ 968 |
| 同 混在ファミリー | 7 件 | 9 件（＋ `ed/psycho_flicker` ・`yasmine/linya_ng_liwanag`。akuma `gou_hadoken` と同じ型） |
| `web/src/features/combo/specialFamilyLabel.roster.test.ts` | 139 ／ 161 | 142 ／ 165 |

## 4. 変更統計（`git diff --stat 271683e`。Phase A の終わり＝`7c1de26`）

```
 character_data/alex.csv                            |   4 +-
 character_data/arjun.csv                           |   8 +-
 character_data/blanka.csv                          |   4 +-
 character_data/c_viper.csv                         |   4 +-
 character_data/chain-cancel-measurements.md        |  11 +-
 character_data/chun_li.csv                         |   8 +-
 character_data/dee_jay.csv                         |   2 +-
 character_data/e_honda.csv                         |   8 +-
 character_data/ed.csv                              |  10 +-
 character_data/elena.csv                           |   2 +-
 character_data/ingrid.csv                          |   8 +-
 character_data/jamie.csv                           |   2 +-
 character_data/ken.csv                             |   8 +-
 character_data/kimberly.csv                        |   8 +-
 character_data/lily.csv                            |   8 +-
 character_data/m_bison.csv                         |   4 +-
 character_data/mai.csv                             |   4 +-
 character_data/manon.csv                           |   4 +-
 character_data/ryu.csv                             |  10 +-
 character_data/seed-progress.md                    |  18 +-
 character_data/terry.csv                           |   2 +-
 character_data/yasmine.csv                         |  16 +-
 character_data/zangief.csv                         |  12 +-
 internal/aliasindex/m2207b_third_stage_test.go     |   5 +-
 internal/infra/migration/csv_db_sync_test.go       |   5 +-
 internal/infra/migration/migrate_m4317_test.go     | 293 ++++++++++++
 internal/migrationpin/applied.sha256               |   4 +
 internal/model/move.go                             |   8 +
 internal/seedgen/generate.go                       |  21 +-
 internal/seedgen/generate_m4317.go                 | 335 ++++++++++++++
 internal/seedgen/generate_m4317_csv_test.go        |  90 ++++
 internal/seedgen/generate_m4317_test.go            | 264 +++++++++++
 internal/seedgen/generate_m5404_test.go            |   9 +-
 internal/service/combo/m43_17_game_update_test.go  |  58 +++
 internal/service/punishfinder/constants.go         |   6 +
 .../m43_17_drive_impact_just_parry_test.go         |  72 +++
 migrations/000019_data_sf6_1217_balance.down.sql   | 436 +++++++++++++++++
 migrations/000019_data_sf6_1217_balance.up.sql     | 514 +++++++++++++++++++++
 migrations/000020_games_version_20261217.down.sql  |  15 +
 migrations/000020_games_version_20261217.up.sql    |  16 +
 web/src/constants/move-code.ts                     |   8 +
 41 files changed, 2251 insertions(+), 73 deletions(-)
```

（上は web の roster テスト 2 本を直す前に取った。2 本は `7c1de26` で足した。）

- 新しいファイルに deletions は付いていない。CSV の deletions は書き換えた 64 行分である（CSV の行の削除は無い）。
- 変えていないもの: スキーマ ／ `migrations/000001`〜`000018` ／ `docs/design/` ／ `docs/handover/`（`followup-backlog.md` を含む）／ `go.mod` ・`web/package.json` ／ セットプレイの計算 ／ 確定反撃の走査（除外の 1 行を除く）。

## 5. テスト（段 (ii)）

### 5.1 基準値（着手時・`271683e`・編集の前）

| 対象 | 結果 |
|---|---|
| `go test -count=1 ./...` | EXIT=0 ・FAIL 0 |
| `make test-web` | EXIT=0 ・342 files ／ 5004 tests passed |
| `make e2e` | EXIT=0 ・674 passed (16.6m) |

### 5.2 段 (ii) の結果（Phase A の後）

| 対象 | コマンド | HEAD | 結果 |
|---|---|---|---|
| Go（debug を含む上位集合） | `make test-go-debug` | `7c1de26` | EXIT=0 ・`--- FAIL` 0 件 ・`ok` 77 パッケージ |
| Go | `go test -count=1 ./...` | `0a9f790` | EXIT=0 ・`--- FAIL` 0 件 |
| Vitest | `make test-web` | `7c1de26` | EXIT=0 ・`Test Files 342 passed (342)` ・`Tests 5004 passed (5004)` |
| E2E | `make e2e` | `0a9f790` | EXIT=0 ・`674 passed (15.6m)` ・失敗 0 |

- 1 回目の `make test-web`（`0a9f790`）は EXIT=2 ・6 failed（seed CSV の全数を見る roster テスト 2 本の件数。§3.5 の表）。件数を実測で直し（`7c1de26`）、2 回目が上の行である。
- E2E は `0a9f790` で回した。その後のコミット `7c1de26` は `web/src/**/*.roster.test.ts` の 2 本だけで、E2E が走らせるコードに触れていない。
- 段 (i) に挙げた E2E（`m43-12-drive-impact-punish` ・`m28-02c`）は全数に含まれ、該当の 12 件はすべて ✓。
- 1 回目の Go 全数（数え直し前）は 2 件の件数テスト（`TestThirdStage_AliasRowCountUnchanged` 10580 vs 10572 ／ `TestCSVAndDBAgreeOnFrameCostColumns` 3494 vs 3486）が赤だった。§3.5 の表のとおり直した。

### 5.3 常設の検査（リリース系 5 本を除く全数・`7c1de26`）

`check-artifact-integrity` を 1 本目に回した。23 本とも EXIT=0:

```
check-artifact-integrity EXIT=0
check-actions-sha-pin EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-e2e-watch EXIT=0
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

1 本目に分ける前の `check-migration-license.sh`（`a4f0c2b`）は赤だった（逐語）:

```
NG  規則(4a) ★静かな漏れ: migrations/000019_data_sf6_1217_balance.down.sql は層 A の表(games)へ書くのに `_data_` を持ち層 B(CC-BY-SA)へ解決している。⇒ `_data_` を外して層 A へ寄せること
NG  規則(4a) ★静かな漏れ: migrations/000019_data_sf6_1217_balance.up.sql は層 A の表(games)へ書くのに `_data_` を持ち層 B(CC-BY-SA)へ解決している。⇒ `_data_` を外して層 A へ寄せること

結果: 違反 2 件
```

完了報告を入力に取る検査（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory`）は、本報告と索引行を書いた後にもう一度回す（§9 に貼る）。

### 5.4 破壊確認（§4.5）

(1) UPDATE の 1 文を外す（`000019` の up の 17〜19 行目＝ryu `standing_heavy_punch` on_block -2 → -3）。分けた後の `000019` で回した:

```
EXIT=1
--- FAIL: TestRun_HEAD_SeedValuesMatchCSV (0.29s)
          ryu/standing_heavy_punch on_block: CSV="-3" DB="-2"
```

戻した後の sha256 の先頭は `7e859ef54870f080`（固定の一覧と同じ）。

(2) 円筒の例外の一覧から 1 行ずつ外す: `TestM4317_BreathingRingFormulaException` が、キーを 1 つずつ一覧から消し、消したキーだけで issue がちょうど 1 件出ること（ほかの 3 行は出ないこと）をテストとして主張している（戻すのもテストの中で行う）。

```
=== RUN   TestM4317_BreathingRingFormulaException
--- PASS: TestM4317_BreathingRingFormulaException (0.03s)
EXIT=0
```

(3) 除外の 1 行を外す（`constants.go` の `model.MoveCodeDriveImpact: true`）:

```
EXIT=1
--- FAIL: TestScan_DriveImpact_JustParryTab_Excluded (0.00s)
```

ガードのタブのテスト（`TestScan_DriveImpact_BlockTab_Unchanged`）は緑のままだった。戻した後の `go test ./internal/service/punishfinder/` は `ok`。

(1)・(3) を戻した後の `git status --short`（(1) は分ける前と後の 2 回打った。後の回）:

```
 M character_data/seed-progress.md
 M internal/infra/migration/migrate_m4317_test.go
 M internal/migrationpin/applied.sha256
 M internal/seedgen/generate_m4317.go
 M internal/seedgen/generate_m4317_test.go
 M migrations/000019_data_sf6_1217_balance.down.sql
 M migrations/000019_data_sf6_1217_balance.up.sql
?? migrations/000020_games_version_20261217.down.sql
?? migrations/000020_games_version_20261217.up.sql
```

（2 本に分ける作業の差分だけ。破壊確認の残りは無い。この差分はコミット `0a9f790` に入った。）

## 6. データ来歴（SUPP-001 §5.5.9）

- `000019` は層 B（CC-BY-SA-4.0。SF6 の事実）。値の正本は `docs/progress/M43-RESEARCH-01-report.md`（開発者の回答を当てた形）と指示書 §1.2（`D-1434` ・`D-1438`）。
- `000020` は層 A（AGPL-3.0-or-later）。`games` の版の文字列だけで、ゲームデータを含まない。
- `check-migration-license.sh` EXIT=0。

## 7. 開発者の手動確認（§7.1-4）

開発者が 2026-12-19 に画面で確かめた。製造は画面を見ていない。手順（製造が出した案）:

| # | 確かめること | 手順 |
|---|---|---|
| (a) | 既存の DB（12/17 より前に登録したコンボがある DB）で起動する。ゲーム更新の知らせが出て、印の付いた技を含むコンボが「影響あり」になる | 今の DB（v18）を写しておき、このブランチのバイナリで起動（`000019` ・`000020` が自動で当たる）。ryu の立ち強P を含むコンボが影響コンボの画面 ・一覧の絞り込みに出て、立ち弱P → 波動拳だけのコンボは出ないことを見る |
| (b) | 値を変えた技を 2〜3 つ選び、技の画面 ・確定反撃 ・セットプレイの提案で新しい値になっている | 例＝ryu 上段二連撃 on_block 3（旧 -8）／ zangief シベリアンエクスプレス 全体 84（旧 70）／ lily しゃがみ中P 発生 7（旧 8） |
| (c) | 確定反撃のジャストパリィのタブにインパクトが出ない | 相手技にドライブインパクトを含むキャラで、確定反撃の画面のジャストパリィのタブを開く。ガードのタブには今までどおり出る |
| (d) | アルジュンの円筒が、重ねの提案で 42 ・79 の残るフレームとして扱われる | アルジュンのセットプレイの提案で、円筒 ・OD 円筒を重ねる技に選び、当たりの窓が持続 42 ／ 79 で計算されることを見る。テスト用の架空の有利フレームは下の表 |

(d) のテスト用の有利フレーム（製造が出した。空振りの技なしで円筒だけを出す行を見る。N ＝ 有利 ＋ 2 − 発生、1 ≤ N ≤ 持続で提案に出る＝`internal/service/setplay/setplay.go`）:

| 有利フレーム | 息吹の円筒（発生 17 ・持続 42） | OD 息吹の円筒（発生 15 ・持続 79） | 確かめること |
|---|---|---|---|
| 50 | 出る（持続 35 フレーム目） | 出る（持続 37 フレーム目） | 古い持続 32（OD は発生 17）では出なかった値 |
| 57 ／ 58 | 出る（42）／ 出ない（43） | 出る（44 ／ 45） | 通常の上限の前後 |
| 80 | 出ない | 出る（67） | 42 と 79 の違い |
| 92 ／ 93 | 出ない | 出る（79）／ 出ない（80） | OD の上限の前後 |

結果（開発者の回答の逐語）:

> cまでOK.

> dもOK、完了報告に書いて

| # | 結果 |
|---|---|
| (a) | OK |
| (b) | OK |
| (c) | OK |
| (d) | OK |

## 8. 次のリリースノートの材料

- ストリートファイター6 の 2026-12-17 のバランス調整に追従した（21 キャラ・64 技の値の変更。ed の最大ホールド版サイコフリッカー 3 種と、yasmine のホールド版リニャ・ン・リワナグを追加）。
- 更新すると「ゲーム更新の知らせ」が出る。12/17 より前に登録したコンボのうち、今回値が変わった技を含むものが「影響あり」になる。
- 影響のあるコンボの確かめ方: 知らせから影響コンボの画面を開く（コンボ一覧の「ゲーム更新の影響」の絞り込みでも出せる）。確かめ終わったら確認済みにすると、そのコンボは影響ありから外れる（画面の文言は M28-02c の画面に合わせて設計卓が整える）。
- 確定反撃のジャストパリィのタブに、相手のドライブインパクトが出なくなった（12/17 の調整でジャストパリィ後の扱いが変わったため）。
- 利用者が技の画面で直した値は上書きしない。

## 9. レビューと取り込み

- レビュー: `docs/progress/m43-17-review.md`（`subagent_type: "tacpendium-reviewer"` の fresh subagent。fork ではない）。作業ツリーの指紋はレビューの前後で一致した（`ef3aaced…6255`）。報告書は呼び手が逐語で保存した。
- 指摘: 高 2 ／ 中 3 ／ 低 6 ＝ 全 11 件。採用 11 ／ 不採用 0。「高」の不採用 0 件。再レビュー往復 0 回。各指摘の採否と理由はレビュー報告書の「取り込み結果（自動トリアージ）」節。
- 取り込みのコミット: `1d70719`（失効した記述 ・値の正本の記述 ・000019 の冒頭。000019 を再生成し固定の一覧の 2 行を差し替え）・`a842742`（gofmt）。
- 設計伝達レポート: `docs/handover/design-reports/20261219-m43-17-design-exceptions.md`（§2 に 1 件＝マイグレを 2 本にした）。

## ■ 併せて更新が要るもの

（何を更新するか。実施の状態は §10 に書く。）

- 消費した番号: マイグレ連番 `000019` ・`000020`（`ls migrations/` の末尾＝`000020`）。ボード §2.2 の「次に払い出す番号」は設計卓が受理の手番で `000021` へ直す（製造は `docs/process/parallel-board.md` を編集しない）。CHANGE 番号は起票していない。
- CHANGE の原稿: 設計伝達レポート §6（`DES-003` の `games.current_data_version` の版 ・円筒の例外 ・ジャストパリィの除外）。起票と同時反映は設計卓。
- `docs/progress/progress-log.md` への索引行（Phase D）。
- `character_data/seed-progress.md` の 12/17 の波の申し送り。本サブのコミットに入れた。
- `docs-map.md` は再生成しない（`D-979`）。
- 版を上げた文書: 無し（`chain-cancel-measurements.md` の v2.8.0 は同書の中だけ）。

## 10. Phase D の記録 ・段 (ii)（取り込み後）

- `docs/progress/progress-log.md` の末尾へ索引行を追記した（コミット `60d16ba`）。
- 設計伝達レポートを作った: `docs/handover/design-reports/20261219-m43-17-design-exceptions.md`（同じコミット）。
- 「■ 併せて更新が要るもの」のうち、本サブの手番のもの（索引行 ・`seed-progress.md` ・設計伝達レポート）は済んだ。残りは設計卓の手番（ボード §2.2 の次の番号 ・CHANGE の起票 ・followup の閉じと登録）。

### 10.1 段 (ii)（レビュー取り込み `a842742` の後）

| 対象 | コマンド | HEAD | 結果 |
|---|---|---|---|
| Go（debug を含む上位集合） | `make test-go-debug` | `a842742` | EXIT=0 ・`--- FAIL` 0 件 ・`ok` 77 パッケージ |
| Vitest | `make test-web` | `a842742` | EXIT=0 ・`Test Files 342 passed (342)` ・`Tests 5004 passed (5004)` |
| E2E | `make e2e` | `a842742` | EXIT=0 ・`674 passed (16.1m)` ・失敗 0 |

### 10.2 常設の検査（リリース系 5 本を除く全数。完了報告 ・索引行を書いた後＝`60d16ba`）

```
check-artifact-integrity EXIT=0
check-actions-sha-pin EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-e2e-watch EXIT=0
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

- `check-md-emphasis.sh` を本サブで書いた・直した報告に当てた: 完了報告 ・レビュー報告書 ・設計伝達レポートはそれぞれ 検出 0 行。`progress-log.md`（2522 行 ・2615 行）と `seed-progress.md`（377 行）の 3 行は、本サブの追記より前からある行である（全体の検査はベースライン比較で EXIT=0）。

## 11. 気づいたこと（本サブの範囲外）

- `internal/seedgen/model.go:120` のコメントが、無い関数 `writeGameVersionUpdate` を指している（今の名前は `buildGameVersionUpdate`、入口は `GenerateGameVersion`）。前からある失効記述で、本サブでは直していない。設計伝達レポート §4 の原稿に載せる。
