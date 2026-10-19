# 規模・健全性 定点観測 系列表 — 第1回列（退避）

| 項目 | 内容 |
|---|---|
| 退避元 | `docs/audits/scale-health-baseline.md` |
| 退避日 | 2026-09-29（第8回の追加時。ランブック §8-3「第8回を足すときに、最古列（第1回）を `docs/audits/archive/` へ退避すること」） |
| 性格 | **歴史記録。書き換えない。** 第1回は画面表示の転記物であり、系列としては読まない（系列表 §0.2.1 ／ ランブック §5-4） |

> **★注記（★ ／ C-n）は退避元の表のものをそのまま残した。** 意味はランブック §4-C と、系列表 §5 移送台帳の第1回の行を参照。

## 1. 第1回列（系列表の各表から切り出したもの）


### 退避元 0.3 各回の識別

| 指標 | 第1回 |
|---|---|
| **実施日** | **2026-07-25** ★C-11 |
| **対象 commit** | `e608022` ★ |
| **窓の長さ** | 7 日（初回） |
| **★出所** | **画面表示のコピー** |
| **計測ツール** | **`cloc` ＋ `gocyclo`** ★C-1 |
| モード | 初回 |

### 退避元 1.1 prod / test 分離（系列の中核）

| 指標 | 第1回 |
|---|---|
| `go_prod` | **12,290** ★C-3 |
| `go_test` | **15,615** ★C-3 |
| `ts_prod` | **17,365** ★C-3 |
| `ts_test` | **11,258** ★C-3 |
| `e2e` | **1,251** ★C-3 |
| テスト:prod 比（全体） | 0.95 |
| ├ Go 単体 | — |
| └ TS+E2E 単体 | — |

### 退避元 1.2 `scc`（Code 列）

| 指標 | 第1回 |
|---|---|
| `scc_go` | — ★C-1 |
| `scc_ts` | — ★C-1 |
| `scc_md` | — ★C-1 |
| `scc_sql` | — ★C-1 |
| `scc_sh` | — ★C-1 |
| `scc_html`（ファイル数） | — |
| `scc_csv`（ファイル数） | — |
| `scc_total_files` | — ★C-1 |
| `scc_total_code` | — ★C-1 |

### 退避元 2.1 Go 複雑度（`gocyclo`・**prod / test 分離**）

| 指標 | 第1回 |
|---|---|
| `cyclo_prod_n` | — ★C-2 |
| `cyclo_prod_avg` | — ★C-2 |
| `cyclo_prod_gt15` | — ★C-2 |
| `cyclo_test_n` | — ★C-2 |
| `cyclo_test_avg` | — ★C-2 |
| `cyclo_test_gt15` | — ★C-2 |
| 関数の平均行数（prod） | — |

### 退避元 2.3 Go 複雑度 上位（prod・複雑度 / 行数）

| 指標 | 第1回 |
|---|---|
| `service/combo.UpdateWithKeyChange` | 34 / — |
| `repository/combo.List` | 34 / — |
| `api/combo.(*Handler).List` | — |
| `service/punishfinder.Scan` | — |
| `service/combo.UpdateMetadata` | 30 / — |
| `cmd/seedgen.run` | — |
| `service/config.Update` | — |
| `service/combo.Materialize` | — |
| `seedgen.resolveCharacter` | — |
| `comboio/csvcore.decodeRow` | — |
| `cmd/tacpendium.run` | — |
| `gocyclo` test 側の最大 | — |

### 退避元 2.6 健全性スポット

| 指標 | 第1回 |
|---|---|
| `go_vet` | — |
| `go_test_fail` | — |
| `go_test_ok`（パッケージ数） | — |
| `todo` | — |
| `eslint_disable` | — |
| `nolint` | — |
| `any`（TS 本番） | — |
| `console_log` 本番残置 | — |
| 層違反（api → repository の import） | — |

### 退避元 2.7 常設検査

| 指標 | 第1回 |
|---|---|
| 常設検査の本数 | — |
| 結果 | — |
| `check-import-order` | — |
| `check-md-emphasis` | — |
| `check-doc-inventory` の型に無いファイル | — |

### 退避元 2.8 派生資料の鮮度（陳腐化率）

| 指標 | 第1回 |
|---|---|
| `code-facts.md` | — |
| `docs-map.md` | — |
| `custom-commands.md` | — |
| `retrospective-digest.md` | — |

### 退避元 2.9 Go テスト実行時間（秒）

| 指標 | 第1回 |
|---|---|
| `go_test_total_s` | — |
| `infra/migration` | — |
| `cmd/tacpendium` | — |
| `api/auth` | — |
| `service/auth` | — |
| `service/combo` | — |
| `repository/combo` | — |

### 退避元 3.1 構造カウント

| 指標 | 第1回 |
|---|---|
| `endpoints` | 43 |
| `tables` | 19 |
| `migrations_up` | 39 |
| `components_tsx` | 約 101 |
| `go_packages` | 56 |
| `go_test_funcs` | — |
| `vitest_cases` | — |
| `e2e_specs` | — |
| `e2e_cases` | — |
| Go ファイル 非テスト / テスト | 130 / 56 |
| TS ファイル 非テスト / テスト | 212 / 110 |
| カスタムフック | — |
| ルート | — |

### 退避元 3.2 ドキュメント（行数 / md ファイル数）

| 指標 | 第1回 |
|---|---|
| instructions | 73.2k |
| progress | 25.8k |
| change-notes | 13.7k |
| handover | 13.5k |
| human-notes | — |
| design | — |
| process | — |
| audits | — |
| seed-data | — |
| `usermanual_bytes` | — |
| **docs 合計** | — |

### 退避元 3.3 ペース

| 指標 | 第1回 |
|---|---|
| `commits` | 114 |
| コミット率（本/日） | 16 |
| 非マージ（本/日） | — |
| `merges` | — |
| `authors` 著者 Claude 比率 | 22% |
| `code_net` | — ★C-7 |
| └ うち `migrations/` | — |
| └ `migrations/` 以外 | — |
| `docs_net` | — |
| docs増 / コード増 比 | — |
| `completion_reports` | — |
| レビュー報告 | — |
| docs-only コミット比 | — |
| コード系 コミット比 | — |
| マージ コミット比 | — |
| その他 コミット比 | — |

### 退避元 3.4 プロセス

| 指標 | 第1回 |
|---|---|
| `board_max_m`（計測点） | — |
| 窓内の新規件数 | — |
| 誤り（件/日） | — |
| `board_rows`（総行数） | — |
| **誤り / 完了報告** | — |
| 分類名の分散度 | — |
| 族1 の比率 / 3 族合計 | — |
| `followup_j_rows` | — |
| §J 完了 | — |
| §J 未解消 | — |
| §J フェーズ割付 | — |
| §J アーカイブ本数 | — |
| CHANGE ファイル総数 | — |
| 設計伝達レポート | — |

### 退避元 3.5 コメント・トレーサビリティ

| 指標 | 第1回 |
|---|---|
| Go コメント密度 | — |
| TS コメント密度 | — |
| ステップマーカー `// N.` | — |
| 装飾バナー `// -----` | — |
| コード内の設計書 ID 参照 | — |

### 退避元 4. 容量（配布物）

| 指標 | 第1回 |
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
| リポジトリ全体 / `.git` | **52 MB / 16 MB** ★ |
| DB サイズ | — |
| キャッシュ・ログ | — |

## 2. 第1回だけの表（系列表 §1.3 ／ §2.2 から丸ごと移したもの）

### 退避元 1.3 `cloc`（第1回のみ・**★別ツールのため別行**）

**★`scc` の行へ寄せていない。** コメント・空行の扱いが違うためである（ランブック §4-C の C-1）。

| 指標 | 第1回 |
|---|---:|
| `cloc_total_files` / `cloc_total_code` | **1,376 / 183,338**（コメント 7,325・空行 51,973 は別計上） |
| `cloc_md` | 105,942（682 ファイル） |
| `cloc_ts` | 29,792（344 ファイル） |
| `cloc_go` | 27,924（189 ファイル） |
| `cloc_html` | 6,646（24 ファイル） |
| `cloc_sql` | 4,455（79 ファイル） |
| `cloc_yaml` | 3,321（2 ファイル） |
| `cloc_sh` | 1,915（18 ファイル） |
| `cloc_json_csv_other` | 2,839（39 ファイル） |

### 退避元 2.2 Go 複雑度（第1回のみ・**★prod / test 混合のため別行**）

**★第4回 §7.3 はこの混合値を prod 行へ並べた。⇒ prod 系列の実質的な起点は第2回である。**

| 指標 | 第1回 |
|---|---:|
| `cyclo_mixed_n` | **1,317** |
| `cyclo_mixed_avg` | **4.41** |
| `cyclo_mixed_gt15` | **29** |

---

*以上*
