# 規模・健全性 定点観測 系列表 — 第5回列（退避）

| 項目 | 内容 |
|---|---|
| 退避元 | `docs/audits/scale-health-baseline.md` |
| 退避日 | 2026-10-20（第9回の直後。列数上限 4 列を保つため最古列を退避した＝ランブック §8-3） |
| 性格 | **歴史記録。書き換えない。** 第5回はレポート本体（系列表 §0.2）。★傾きを長く引くときは `scale-health-baseline-round2-4.md`（第4回＝系列の起点）と併せて読むこと |

> **★注記（★ ／ C-n ／ D-n）は退避元の表のものをそのまま残した。** 第1回列は `scale-health-baseline-round1.md`、第2〜4回列は `scale-health-baseline-round2-4.md` に在る。


## 退避元 0.3 各回の識別

| | 第5回 |
|---|---|
| **実施日** | 2026-09-08 |
| **対象 commit** | `7dd13b1` |
| **窓の長さ** | 7.29 日 |
| **★出所** | **レポート本体** |
| **計測ツール** | 同左（★退避元では左の第4回列＝`scc` 3.x ＋ `gocyclo` v0.6.0 を指す） |
| モード | 軽量（全項目実測） |

## 退避元 1.1 prod / test 分離（系列の中核）

| 指標 | 第5回 |
|---|---|
| `go_prod` | 21,934 |
| `go_test` | 49,041 |
| `ts_prod` | 37,542 |
| `ts_test` | 34,484 |
| `e2e` | 10,125 |
| テスト:prod 比（全体） | 1.57 |
| ├ Go 単体 | 2.24 |
| └ TS+E2E 単体 | 1.19 |

## 退避元 1.2 `scc`（Code 列）

| 言語 | 第5回 |
|---|---|
| `scc_go` | 70,998 |
| `scc_ts` | 77,715 |
| `scc_md` | 268,999 |
| `scc_sql` | 23,193 |
| `scc_sh` | 6,098 |
| `scc_html`（ファイル数） | 9,103（30） |
| `scc_csv`（ファイル数） | 2,774（31） |
| `scc_total_files` | 2,855 |
| `scc_total_code` | 463,560 |

## 退避元 2.1 Go 複雑度（`gocyclo`・**prod / test 分離**）

| 指標 | 第5回 |
|---|---|
| `cyclo_prod_n` | 972 |
| `cyclo_prod_avg` | 4.30 |
| `cyclo_prod_gt15` | 31 |
| `cyclo_test_n` | 2,243 |
| `cyclo_test_avg` | 4.94 |
| `cyclo_test_gt15` | 62 |
| 関数の平均行数（prod） | — |

## 退避元 2.3 Go 複雑度 上位（prod・複雑度 / 行数）

| 関数 | 第5回 |
|---|---|
| `service/combo.UpdateWithKeyChange` | 38 / 230 |
| `repository/combo.List` | **25 / 104** |
| `api/combo.(*Handler).List` | 38 / 177 |
| `service/punishfinder.Scan` | 36 / 178 |
| `service/combo.UpdateMetadata` | 33 / 129 |
| `cmd/seedgen.run` | 36 / 147 |
| `service/config.Update` | 33 / 126 |
| `service/combo.Materialize` | 33 / 227 |
| `seedgen.resolveCharacter` | 33 / 163 |
| `comboio/csvcore.decodeRow` | 26 / 202 |
| `cmd/tacpendium.run` | — / 313 |
| `cmd/tacpendium.runOnce` | — |
| `service/setplay.SuggestForCombo` | — |
| `api/setplay.(*Handler).GetSuggestions` | — |
| `gocyclo` test 側の最大 | 45 |

## 退避元 2.4 TS 複雑度 上位（`scc` Complexity / 行数）

| ファイル | 第5回 |
|---|---|
| `ComboEditor.tsx` | 185 / 1,508 |
| `ComboEditorBasicFields.tsx` | 71 / 1,148 |
| `PhysicalInputProvider.tsx` | 126 / 1,028 |
| `customStates.ts` | 86 / 248 |
| `MoveEditGrid.tsx` | 99 / 456 |
| `features/combo/utils.ts` | 92 / 242 |
| `SetupEditorPage.tsx` | 95 / 619 |
| `gamepad/normalize.ts` | 79 / 172 |
| `gamepad/useGamepadPolling.ts` | 75 / 189 |
| `useComboListFilters.ts` | 64 / 189 |
| `SetplaySuggestionSection.tsx` | 65 / 597 |
| `ComboListFilters.tsx` | — / 537 |
| `ts_files_over_500` | 10 |

## 退避元 2.5 巨大 Go ファイル（行数）

| ファイル | 第5回 |
|---|---|
| `repository/combo/repository.go` | 2,254 |
| `service/combo/service.go` | 1,939 |
| `repository/setup/repository.go` | 1,187 |
| `seedgen/generate_m2002.go` | 1,100 |
| `service/setup/service.go` | 848 |
| `service/setplay/service.go` | — |
| `cmd/tacpendium/main.go` | — |
| **100 行超の Go 関数（本数）** | **15** |

## 退避元 2.6 健全性スポット

| 指標 | 第5回 |
|---|---|
| `go_vet` | 0 |
| `go_test_fail` | 0 |
| `go_test_ok`（パッケージ数） | 58 |
| `todo` | 2 |
| `eslint_disable` | 1 |
| `nolint` | 0 |
| `any`（TS 本番） | 1 |
| `console_log` 本番残置 | 0 |
| 層違反（api → repository の import） | — |

## 退避元 2.7 常設検査

| 指標 | 第5回 |
|---|---|
| 常設検査の本数 | 10 |
| 結果 | 全 exit 0・違反 0 |
| `check-import-order` | 100 / BL 101 |
| `check-md-emphasis` | — |
| `check-doc-inventory` の型に無いファイル | — |
| `check-enum-sync` | — |

## 退避元 2.8 派生資料の鮮度（陳腐化率）

| 派生物 | 第5回 |
|---|---|
| `code-facts.md` | **18%** |
| `docs-map.md` | 9% |
| `custom-commands.md` | **35%** ★C-12 取り下げ済み |
| `retrospective-digest.md` | 0% |

## 退避元 2.9 Go テスト実行時間（秒）

| パッケージ | 第5回 |
|---|---|
| `go_test_total_s` | 150.5 |
| `infra/migration` | 68.2 |
| `cmd/tacpendium` | — |
| `api/auth` | 19.3 |
| `service/auth` | 16.4 |
| `service/combo` | 4.3 |
| `repository/combo` | — |

## 退避元 3.1 構造カウント

| 指標 | 第5回 |
|---|---|
| `endpoints` | 88 |
| `tables` | 22 |
| `migrations_up` | 105 |
| `components_tsx` | 176 |
| `go_packages` | 67 |
| `go_test_funcs` | 1,584 |
| `vitest_cases` | 2,424 |
| `e2e_specs` | 68 |
| `e2e_cases` | 270 |
| Go ファイル 非テスト / テスト | — |
| TS ファイル 非テスト / テスト | — |
| カスタムフック | — |
| ルート | — |

## 退避元 3.2 ドキュメント（行数 / md ファイル数）

| バケット | 第5回 |
|---|---|
| instructions | 130.2k（433） |
| progress | 118.7k（356） |
| change-notes | 34.7k（300） |
| handover | 48.7k（172） |
| human-notes | 17.9k（88） |
| design | 9,095（9） |
| process | 5,045（17） |
| audits | 573（2） |
| seed-data | — |
| legal | — |
| `usermanual_bytes` | — |
| **docs 合計** | 366,938（1,385） |

## 退避元 3.3 ペース

| 指標 | 第5回 |
|---|---|
| `commits` | 387 |
| コミット率（本/日） | 53.1 |
| 非マージ（本/日） | 46.4 |
| `merges` | 49（6.7/日） |
| `authors` 著者 Claude 比率 | 82.7% |
| `code_net` | +34,769 |
| └ うち `migrations/` | — |
| └ `migrations/` 以外 | — |
| `docs_net` | +43,280 |
| docs増 / コード増 比 | 1.24 |
| `completion_reports` | 18（2.5/日） |
| レビュー報告 | — |
| docs-only コミット比 | 58.9% |
| コード系 コミット比 | 25.6% |
| マージ コミット比 | 12.7% |
| その他 コミット比 | 2.8% |
| **部分窓** `commits`（窓の長さ・起点はセル内） | — |
| 部分窓 非マージ / `merges` | — |
| 部分窓 著者 Claude 比率 | — |
| 部分窓 `code_net`（うち `migrations/`） | — |
| 部分窓 `docs_net` | — |
| 部分窓 docs増 / コード増 比 | — |
| 部分窓 完了報告 / レビュー報告 | — |
| 部分窓 docs-only / コード系 / マージ / その他 | — |

## 退避元 3.4 プロセス

| 指標 | 第5回 |
|---|---|
| `board_max_m`（計測点） | `M-143` |
| 窓内の新規件数 | +25 |
| 誤り（件/日） | 3.43 |
| `board_rows`（総行数） | — |
| **誤り / 完了報告** | 1.39 |
| 分類名の分散度 | — |
| 族1 の比率 / 3 族合計 | — |
| `followup_j_rows` | 25 |
| §J 完了 | 8 |
| §J 未解消 | 12 |
| §J フェーズ割付 | 4 |
| §J アーカイブ本数 | 3 |
| CHANGE ファイル総数 | — |
| 設計伝達レポート | — |
| board §6 の最終記録日 | — |

## 退避元 3.5 コメント・トレーサビリティ

| 指標 | 第5回 |
|---|---|
| Go コメント密度 | 19.4% |
| TS コメント密度 | 15.6% |
| ステップマーカー `// N.` | 17 |
| 装飾バナー `// -----` | 348 |
| コード内の設計書 ID 参照 | 5,916 |

## 退避元 3.6 `service` パッケージ別 test:prod

| パッケージ | 第5回 |
|---|---|
| combo | 4.98 |
| preset | 4.59 |
| punishfinder | 2.78 |
| movewarning | 3.00 |
| inputresolve | 2.53 |
| setplay | 2.45 |
| tag | 2.46 |
| auth | 2.34 |
| setup | 2.17 |
| character | 2.03 |
| intake | 2.01 |
| move | 1.89 |
| notation | 1.76 |
| user | 1.79 |
| usersession | — |
| backup | — |
| config | 1.76 |
| punishlist | 1.50 |
| validation | 1.06 |
| **comboio** | 0.85 |
| パッケージ数 | 18 |

## 退避元 4. 容量（配布物）

| 指標 | 第5回 |
|---|---|
| 実行ファイル linux/amd64 | — |
| 実行ファイル darwin/arm64 | — |
| 実行ファイル windows/amd64 | — |
| アーカイブ windows / linux / darwin | — |
| **展開後サイズ** | — |
| フロント bundle raw / gzip | — |
| `web/dist` 合計 | — |
| 操作説明書 html | — |
| seed CSV | — |
| Go 直接依存 | — |
| フロント直接依存 | — |
| リポジトリ全体 / `.git` | — |
| DB サイズ | — |
| キャッシュ・ログ | — |
| 展開後 linux / darwin | — |
| 展開後ファイル総数（windows） | — |
| 展開後 内訳「その他」 | — |
| 展開後 内訳 exe / `manual/` | — |
| `check-release-extraneous` | — |
| `docs/progress/` 直下の画像ディレクトリ合計 | — |

---

*以上*
