# 規模・健全性 定点観測 系列表 — 第7回列（退避）

| 項目 | 内容 |
|---|---|
| 退避元 | `docs/audits/scale-health-baseline.md` |
| 退避日 | 2026-11-18（第11回の直後。列数上限 4 列を保つため最古列を退避した＝ランブック §8-3） |
| 性格 | **歴史記録。書き換えない。** 第7回はレポート本体（系列表 §0.2）。★傾きを長く引くときは `scale-health-baseline-round2-4.md`（第4回＝系列の起点）・`scale-health-baseline-round5.md` ・`scale-health-baseline-round6.md` と併せて読むこと |

> **★注記（★ ／ A-n ／ C-n ／ D-n）は退避元の表のものをそのまま残した。** 第1回列は `scale-health-baseline-round1.md`、第2〜4回列は `scale-health-baseline-round2-4.md`、第5回列は `scale-health-baseline-round5.md`、第6回列は `scale-health-baseline-round6.md` に在る。

## 退避元 0.3 各回の識別

| | 第7回 |
|---|---|
| **実施日** | **2026-09-21** |
| **対象 commit** | `53c9880` |
| **窓の長さ** | 6.60 日 |
| **★出所** | **レポート本体** |
| **計測ツール** | `scc` 3.x ＋ `gocyclo` v0.6.0（★旧表記「同左」。第6回列の退避で左が無くなったため展開した） |
| モード | フル |

## 退避元 1.1 prod / test 分離（系列の中核）

| 指標 | 第7回 |
|---|---:|
| `go_prod` | **23,118** |
| `go_test` | **46,853** ★系列切断 |
| `ts_prod` | **39,931** |
| `ts_test` | **38,773** |
| `e2e` | **12,007** |
| テスト:prod 比（全体） | **1.55** |
| ├ Go 単体 | **2.03** |
| └ TS+E2E 単体 | **1.27** |

## 退避元 1.2 `scc`（Code 列）

| 言語 | 第7回 |
|---|---:|
| `scc_go` | **69,994** |
| `scc_ts` | **85,069** |
| `scc_md` | **324,389** |
| `scc_sql` | **27,409** |
| `scc_sh` | **7,626** |
| `scc_html`（ファイル数） | **9,909（31）** |
| `scc_csv`（ファイル数） | **3,088（37）** |
| `scc_total_files` | **3,064** |
| `scc_total_code` | **533,416** |

## 退避元 2.1 Go 複雑度（`gocyclo`・**prod / test 分離**）

| 指標 | 第7回 |
|---|---:|
| `cyclo_prod_n` | **1,034** |
| `cyclo_prod_avg` | **4.24** |
| `cyclo_prod_gt15` | **32** |
| prod の複雑度 30 超（本数） | — |
| `cyclo_test_n` | **2,322** |
| `cyclo_test_avg` | **4.55** |
| `cyclo_test_gt15` | **28** ★系列切断 |
| 関数の平均行数（prod） | **17.8 行** |

## 退避元 2.3 Go 複雑度 上位（prod・複雑度 / 行数）

| 関数 | 第7回 |
|---|---|
| `service/combo.UpdateWithKeyChange` | **38 / 227** |
| `repository/combo.List` | **25 / 104** |
| `api/combo.(*Handler).List` | **40 / 188** |
| `service/punishfinder.Scan` | **37 / 184** |
| `service/combo.UpdateMetadata` | **36 / 195** |
| `cmd/seedgen.run` | **36 / 148** |
| `service/config.Update` | **33 / 126** |
| `service/combo.Materialize` | **33 / 235** |
| `seedgen.resolveCharacter` | **33 / 174** |
| `comboio/csvcore.decodeRow` | **26 / 204** |
| `cmd/tacpendium.run` | **22 / 369** |
| `cmd/tacpendium.runOnce` | — |
| `service/setplay.SuggestForCombo` | — |
| `seedgen.GenerateAliasRewrite` | — |
| `api/setplay.(*Handler).GetSuggestions` | — |
| `gocyclo` test 側の最大 | **27** ★系列切断 |

## 退避元 2.4 TS 複雑度 上位（`scc` Complexity / 行数）

| ファイル | 第7回 |
|---|---|
| `ComboEditor.tsx` | **187 / 1,584** |
| `ComboEditorBasicFields.tsx` | **94 / 1,566** |
| `PhysicalInputProvider.tsx` | **126 / 1,028** |
| `customStates.ts` | **104 / 468** |
| `MoveEditGrid.tsx` | **99 / 456** |
| `features/combo/utils.ts` | **99 / 257** |
| `SetupEditorPage.tsx` | **95 / 619** |
| `gamepad/normalize.ts` | **79 / 172** |
| `gamepad/useGamepadPolling.ts` | **75 / 189** |
| `useComboListFilters.ts` | **66 / 194** |
| `SetplaySuggestionSection.tsx` | **65 / 597** |
| `ComboListFilters.tsx` | **64 / 582** |
| `PunishTree.tsx` | — |
| `ts_files_over_500` | **12** |

## 退避元 2.5 巨大 Go ファイル（行数）

| ファイル | 第7回 |
|---|---:|
| `repository/combo/repository.go` | **2,330** |
| `service/combo/service.go` | **2,077** |
| `repository/setup/repository.go` | **1,187** |
| `seedgen/generate_m2002.go` | **1,111** |
| `service/setup/service.go` | — |
| `service/setplay/service.go` | **874** |
| `cmd/tacpendium/main.go` | **872** |
| **100 行超の Go 関数（本数）** | **15** |

## 退避元 2.6 健全性スポット

| 指標 | 第7回 |
|---|---|
| `go_vet` | **0** |
| `go_test_fail` | **0** |
| `go_test_ok`（パッケージ数） | **60** |
| `todo` | **2** |
| `eslint_disable` | **1** |
| `nolint` | **0** |
| `any`（TS 本番） | **1** |
| `console_log` 本番残置 | **0** ★既知の誤検出 1 件 |
| 層違反（api → repository の import） | — |

## 退避元 2.7 常設検査

| 指標 | 第7回 |
|---|---|
| 常設検査の本数 | **18** |
| 結果 | **16 本が exit 0・違反 0 ／ 2 本は情報提供型** |
| `check-import-order` | **99 / BL 99** |
| `check-md-emphasis` | **247 / BL 247** ★C-9 |
| `check-doc-inventory` の型に無いファイル | **2** |
| `check-enum-sync` | — |

## 退避元 2.8 派生資料の鮮度（陳腐化率）

| 派生物 | 第7回 |
|---|---|
| `code-facts.md` | **0%**（2 / 1,082） |
| `docs-map.md` | **2%**（33 / 1,740） |
| `custom-commands.md` | **掲載差分 0**（実体 34 件） |
| `retrospective-digest.md` | **1 / 1 件** ★母数 1 |

## 退避元 2.9 Go テスト実行時間（秒）

| パッケージ | 第7回 |
|---|---:|
| `go_test_total_s` | **154.0** |
| `infra/migration` | **25.9** |
| `cmd/tacpendium` | **46.6** |
| `api/auth` | **31.2** |
| `service/auth` | **19.9** |
| `service/combo` | **7.5** |
| `repository/combo` | **2.0** |

## 退避元 3.1 構造カウント

| 指標 | 第7回 |
|---|---:|
| `endpoints` | **88** |
| `tables` | **21** ★計器の補正（A-4） |
| `migrations_up` | **9** ★系列切断 |
| `components_tsx` | **180** |
| `go_packages` | **69** |
| `go_test_funcs` | **1,631** |
| `vitest_cases` | **2,748** |
| `e2e_specs` | **81** |
| `e2e_cases` | **332** |
| Go ファイル 非テスト / テスト | — |
| TS ファイル 非テスト / テスト | — |
| カスタムフック | — |
| ルート | — |

## 退避元 3.2 ドキュメント（行数 / md ファイル数）

| バケット | 第7回 |
|---|---|
| instructions | **145,951（517）** |
| progress | **156,823（441）** |
| change-notes | **40,738（365）** |
| handover | **63,949（221）** |
| human-notes | **17,882（88）** |
| design | **11,004（9）** |
| process | **5,570（18）** |
| audits | **573（2）** |
| seed-data | **2,028（8）** |
| legal | — |
| release-notes | — |
| `usermanual_bytes` | **14MB ／ 33 ファイル ／ md 1** |
| **docs 合計** | **444,564（1,670）** |

## 退避元 3.3 ペース

| 指標 | 第7回 |
|---|---|
| `commits` | **201** |
| コミット率（本/日） | **30.5** |
| 非マージ（本/日） | **25.8** |
| `merges` | **31（4.70/日）** |
| `authors` 著者 Claude 比率 | **77.1%** |
| `code_net` | **−9,420** |
| └ うち `migrations/` | **−17,579** |
| └ `migrations/` 以外 | **+8,159** |
| `docs_net` | **+14,423** |
| docs増 / コード増 比 | **1.77** |
| `completion_reports` | **13（1.97/日）** |
| レビュー報告 | **14** |
| docs-only コミット比 | **62.2%** |
| コード系 コミット比 | **12.9%** |
| マージ コミット比 | **15.4%** |
| その他 コミット比 | **9.5%** |
| **部分窓** `commits`（窓の長さ・起点はセル内） | — |
| 部分窓 非マージ / `merges` | — |
| 部分窓 著者 Claude 比率 | — |
| 部分窓 `code_net`（うち `migrations/`） | — |
| 部分窓 `docs_net` | — |
| 部分窓 docs増 / コード増 比 | — |
| 部分窓 完了報告 / レビュー報告 | — |
| 部分窓 docs-only / コード系 / マージ / その他 | — |

## 退避元 3.4 プロセス

| 指標 | 第7回 |
|---|---|
| `board_max_m`（計測点） | **`M-211`** |
| 窓内の新規件数 | **+29** |
| 誤り（件/日） | **4.39** |
| `board_rows`（総行数） | **211** |
| **誤り / 完了報告** | **2.23** ★警報線 1.8 超 |
| 分類名の分散度 | **測定不能** ★A-3 |
| 族1 の比率 / 3 族合計 | **45% / 72%** |
| `followup_j_rows` | **38** |
| §J 完了 | **12** |
| §J 未解消 | **17** |
| §J フェーズ割付 | **8** |
| §J アーカイブ本数 | **3** |
| CHANGE ファイル総数 | — |
| 設計伝達レポート | — |
| board §6 の最終記録日 | — |

## 退避元 3.5 コメント・トレーサビリティ

| 指標 | 第7回 |
|---|---:|
| Go コメント密度 | **21.5%** |
| TS コメント密度 | **17.8%** |
| ステップマーカー `// N.` | **17** |
| 装飾バナー `// -----` | **372** ★退役 |
| コード内の設計書 ID 参照 | **6,991** |

## 退避元 3.6 `service` パッケージ別 test:prod

| パッケージ | 第7回 |
|---|---:|
| combo | **5.22** |
| preset | **4.59** |
| punishfinder | **3.32** |
| movewarning | **3.00** |
| inputresolve | **2.53** |
| setplay | **2.51** |
| tag | **2.46** |
| auth | **2.34** |
| setup | **2.17** |
| character | **2.03** |
| intake | **2.01** |
| move | **1.89** |
| notation | **1.89** |
| user | **1.79** |
| usersession | — |
| backup | — |
| appupdate | — |
| depcheck | — |
| config | **1.76** |
| punishlist | **1.50** |
| validation | **1.14** |
| loginlimit | — |
| **comboio** | **0.85** ／ 全ツリー **0.93** ★A-6 |
| パッケージ数 | **18** |

## 退避元 4. 容量（配布物）

| 指標 | 第7回 |
|---|---|
| 実行ファイル linux/amd64 | **22 MB** |
| 実行ファイル darwin/arm64 | **22 MB** |
| 実行ファイル windows/amd64 | **23 MB** |
| アーカイブ windows / linux / darwin | **24 / 24 / 23 MB** |
| **展開後サイズ** | **—（第7回は未測定）** ★基準値の軸 |
| フロント bundle raw / gzip | **1,658.40 kB / 542.61 kB** |
| `web/dist` 合計 | **1.7 MB** |
| 操作説明書 html | **103,957 B** |
| seed CSV | **792 KB / 31 CSV** |
| Go 直接依存 | **7** |
| フロント直接依存 | **45** |
| リポジトリ全体 / `.git` | — |
| DB サイズ | **—（未測定）** |
| キャッシュ・ログ | **—（未測定）** |
| 展開後 linux / darwin | — |
| 展開後ファイル総数（windows） | — |
| 展開後 内訳「その他」 | — |
| 展開後 内訳 exe / `manual/` | — |
| `check-release-extraneous` | — |
| `docs/progress/` 直下の画像ディレクトリ合計 | — |

---

*以上*
