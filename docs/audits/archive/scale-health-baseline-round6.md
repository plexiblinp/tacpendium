# 規模・健全性 定点観測 系列表 — 第6回列（退避）

| 項目 | 内容 |
|---|---|
| 退避元 | `docs/audits/scale-health-baseline.md` |
| 退避日 | 2026-11-09（第10回の直後。列数上限 4 列を保つため最古列を退避した＝ランブック §8-3） |
| 性格 | **歴史記録。書き換えない。** 第6回はレポート本体（系列表 §0.2）。★傾きを長く引くときは `scale-health-baseline-round2-4.md`（第4回＝系列の起点）・`scale-health-baseline-round5.md` と併せて読むこと |

> **★注記（★ ／ C-n ／ D-n）は退避元の表のものをそのまま残した。** 第1回列は `scale-health-baseline-round1.md`、第2〜4回列は `scale-health-baseline-round2-4.md`、第5回列は `scale-health-baseline-round5.md` に在る。

## 退避元 0.3 各回の識別

| | 第6回 |
|---|---|
| **実施日** | 2026-09-14 |
| **対象 commit** | `f0ef8f3` |
| **窓の長さ** | 5.97 日 |
| **★出所** | **レポート本体** |
| **計測ツール** | `scc` 3.x ＋ `gocyclo` v0.6.0（★旧表記「同左」。第5回列の退避で左が無くなったため展開した） |
| モード | 軽量（全項目実測） |

## 退避元 1.1 prod / test 分離（系列の中核）

| 指標 | 第6回 |
|---|---:|
| `go_prod` | 23,073 |
| `go_test` | 53,324 |
| `ts_prod` | 39,796 |
| `ts_test` | 38,511 |
| `e2e` | 11,756 |
| テスト:prod 比（全体） | 1.65 |
| ├ Go 単体 | 2.31 |
| └ TS+E2E 単体 | 1.26 |

## 退避元 1.2 `scc`（Code 列）

| 言語 | 第6回 |
|---|---:|
| `scc_go` | 76,420 |
| `scc_ts` | 84,612 |
| `scc_md` | 315,134 |
| `scc_sql` | 24,722 |
| `scc_sh` | 6,385 |
| `scc_html`（ファイル数） | 10,009（31） |
| `scc_csv`（ファイル数） | 16,217（34） |
| `scc_total_files` | 3,156 |
| `scc_total_code` | 539,847 |

## 退避元 2.1 Go 複雑度（`gocyclo`・**prod / test 分離**）

| 指標 | 第6回 |
|---|---:|
| `cyclo_prod_n` | 1,030 |
| `cyclo_prod_avg` | 4.25 |
| `cyclo_prod_gt15` | 32 |
| `cyclo_test_n` | 2,440 |
| `cyclo_test_avg` | 4.95 |
| `cyclo_test_gt15` | 64 |
| 関数の平均行数（prod） | — |

## 退避元 2.3 Go 複雑度 上位（prod・複雑度 / 行数）

| 関数 | 第6回 |
|---|---|
| `service/combo.UpdateWithKeyChange` | 38 / 227 |
| `repository/combo.List` | 25 / 104 |
| `api/combo.(*Handler).List` | **40 / 188** |
| `service/punishfinder.Scan` | 37 / 184 |
| `service/combo.UpdateMetadata` | 36 / 195 |
| `cmd/seedgen.run` | 36 / 147 |
| `service/config.Update` | 33 / 126 |
| `service/combo.Materialize` | 33 / 233 |
| `seedgen.resolveCharacter` | 33 / 174 |
| `comboio/csvcore.decodeRow` | 26 / 204 |
| `cmd/tacpendium.run` | 22 / 369 |
| `cmd/tacpendium.runOnce` | — |
| `service/setplay.SuggestForCombo` | — |
| `api/setplay.(*Handler).GetSuggestions` | — |
| `gocyclo` test 側の最大 | 45 |

## 退避元 2.4 TS 複雑度 上位（`scc` Complexity / 行数）

| ファイル | 第6回 |
|---|---|
| `ComboEditor.tsx` | 188 / 1,542 |
| `ComboEditorBasicFields.tsx` | 98 / 1,530 |
| `PhysicalInputProvider.tsx` | 126 / 1,028 |
| `customStates.ts` | 104 / 468 |
| `MoveEditGrid.tsx` | 99 / 456 |
| `features/combo/utils.ts` | 99 / 257 |
| `SetupEditorPage.tsx` | 95 / 619 |
| `gamepad/normalize.ts` | 79 / 172 |
| `gamepad/useGamepadPolling.ts` | 75 / 189 |
| `useComboListFilters.ts` | 66 / 194 |
| `SetplaySuggestionSection.tsx` | 65 / 597 |
| `ComboListFilters.tsx` | 64 / 582 |
| `PunishTree.tsx` | — |
| `ts_files_over_500` | 12 |

## 退避元 2.5 巨大 Go ファイル（行数）

| ファイル | 第6回 |
|---|---:|
| `repository/combo/repository.go` | 2,329 |
| `service/combo/service.go` | 2,075 |
| `repository/setup/repository.go` | 1,187 |
| `seedgen/generate_m2002.go` | 1,111 |
| `service/setup/service.go` | 848 |
| `service/setplay/service.go` | — |
| `cmd/tacpendium/main.go` | — |
| **100 行超の Go 関数（本数）** | **15** |

## 退避元 2.6 健全性スポット

| 指標 | 第6回 |
|---|---|
| `go_vet` | 0 |
| `go_test_fail` | 0 |
| `go_test_ok`（パッケージ数） | 60 |
| `todo` | 2 |
| `eslint_disable` | 1 |
| `nolint` | 0 |
| `any`（TS 本番） | 1 |
| `console_log` 本番残置 | 0 |
| 層違反（api → repository の import） | — |

## 退避元 2.7 常設検査

| 指標 | 第6回 |
|---|---|
| 常設検査の本数 | 11 |
| 結果 | 全 exit 0・違反 0 |
| `check-import-order` | 99 / BL 99 |
| `check-md-emphasis` | 247 / BL 247 |
| `check-doc-inventory` の型に無いファイル | 0 |
| `check-enum-sync` | — |

## 退避元 2.8 派生資料の鮮度（陳腐化率）

| 派生物 | 第6回 |
|---|---|
| `code-facts.md` | 10% |
| `docs-map.md` | 4%（66 / 1,628） |
| `custom-commands.md` | 掲載差分 0 |
| `retrospective-digest.md` | 0 / 1 件 |

## 退避元 2.9 Go テスト実行時間（秒）

| パッケージ | 第6回 |
|---|---:|
| `go_test_total_s` | 240.8 |
| `infra/migration` | 105.5 |
| `cmd/tacpendium` | 38.3 |
| `api/auth` | 27.3 |
| `service/auth` | 16.3 |
| `service/combo` | 4.7 |
| `repository/combo` | 4.7 |

## 退避元 3.1 構造カウント

| 指標 | 第6回 |
|---|---:|
| `endpoints` | 88 |
| `tables` | 22 |
| `migrations_up` | 115 |
| `components_tsx` | 180 |
| `go_packages` | 69 |
| `go_test_funcs` | 1,718 |
| `vitest_cases` | 2,724 |
| `e2e_specs` | 80 |
| `e2e_cases` | 320 |
| Go ファイル 非テスト / テスト | — |
| TS ファイル 非テスト / テスト | — |
| カスタムフック | — |
| ルート | — |

## 退避元 3.2 ドキュメント（行数 / md ファイル数）

| バケット | 第6回 |
|---|---|
| instructions | 141.2k（494） |
| progress | 154.5k（419） |
| change-notes | 38.8k（340） |
| handover | 59.4k（205） |
| human-notes | 17.9k（88） |
| design | 10,511（9） |
| process | 5,287（17） |
| audits | 573（2） |
| seed-data | 2,028（8） |
| legal | — |
| release-notes | — |
| `usermanual_bytes` | 60KB ／ md 0 |
| **docs 合計** | 430,141（1,582） |

## 退避元 3.3 ペース

| 指標 | 第6回 |
|---|---|
| `commits` | 412 |
| コミット率（本/日） | 69.0 |
| 非マージ（本/日） | 57.6 |
| `merges` | 68（11.4/日） |
| `authors` 著者 Claude 比率 | 82.3% |
| `code_net` | +55,857 |
| └ うち `migrations/` | — |
| └ `migrations/` 以外 | — |
| `docs_net` | +96,739 |
| docs増 / コード増 比 | 1.73 |
| `completion_reports` | 27（4.52/日） |
| レビュー報告 | — |
| docs-only コミット比 | 53.9% |
| コード系 コミット比 | 28.4% |
| マージ コミット比 | 16.5% |
| その他 コミット比 | 1.2% |
| **部分窓** `commits`（窓の長さ・起点はセル内） | — |
| 部分窓 非マージ / `merges` | — |
| 部分窓 著者 Claude 比率 | — |
| 部分窓 `code_net`（うち `migrations/`） | — |
| 部分窓 `docs_net` | — |
| 部分窓 docs増 / コード増 比 | — |
| 部分窓 完了報告 / レビュー報告 | — |
| 部分窓 docs-only / コード系 / マージ / その他 | — |

## 退避元 3.4 プロセス

| 指標 | 第6回 |
|---|---|
| `board_max_m`（計測点） | `M-182` |
| 窓内の新規件数 | +39 |
| 誤り（件/日） | 6.53 |
| `board_rows`（総行数） | — |
| **誤り / 完了報告** | 1.44 |
| 分類名の分散度 | 0.97（31 / 32） |
| 族1 の比率 / 3 族合計 | 22% / 53% |
| `followup_j_rows` | 32 |
| §J 完了 | 12 |
| §J 未解消 | 15 |
| §J フェーズ割付 | 4 |
| §J アーカイブ本数 | 3 |
| CHANGE ファイル総数 | 159 |
| 設計伝達レポート | 115 |
| board §6 の最終記録日 | — |

## 退避元 3.5 コメント・トレーサビリティ

| 指標 | 第6回 |
|---|---:|
| Go コメント密度 | 20.6% |
| TS コメント密度 | 17.4% |
| ステップマーカー `// N.` | 17 |
| 装飾バナー `// -----` | 372 |
| コード内の設計書 ID 参照 | 6,825 |

## 退避元 3.6 `service` パッケージ別 test:prod

| パッケージ | 第6回 |
|---|---:|
| combo | 5.22 |
| preset | 4.59 |
| punishfinder | 3.32 |
| movewarning | 3.00 |
| inputresolve | 2.53 |
| setplay | 2.51 |
| tag | 2.46 |
| auth | 2.34 |
| setup | 2.17 |
| character | 2.03 |
| intake | 2.01 |
| move | 1.89 |
| notation | 1.89 |
| user | 1.79 |
| usersession | — |
| backup | — |
| appupdate | — |
| depcheck | — |
| config | 1.76 |
| punishlist | 1.50 |
| validation | 1.10 |
| **comboio** | 0.85 |
| パッケージ数 | 18 |

## 退避元 4. 容量（配布物）

| 指標 | 第6回 |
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
