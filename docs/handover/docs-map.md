# docs-map.md(自動生成 — **手編集禁止**)

生成: 2026-12-20 / commit `ef4dd3b` / `scripts/generate-docs-map.sh`
生成したツリー: ブランチ `claude/phase5-design-desk-10-06n1y2` ／ **★`origin/main` の 224 コミットを含まない**(main にあって本表に無い文書がありうる)

本資料は設計担当(Web 版 Claude、リポジトリのファイル構成を直接見られない)向けの
**文書ID ⇄ 実パス対応** と **docs 配下の役割マップ** です。指示書で `DES-002` のように
**文書ID で参照** した資料の実パスをここで確認できます(実装担当 Claude Code の無駄な探索や
「読まずに着手」を防ぐ目的)。

## 本資料の限界

- **静的 grep/awk 抽出** のため、以下は取りこぼし・不正確になりうる:
  - 文書ID/バージョンは各文書 **冒頭メタデータ表**(`| 文書ID |` / `| バージョン |`)の
    最初の行から取る。表が無い文書は §1 に出ない(§2 では出る)
  - 各ファイルの「役割」は **先頭 `# ` 見出し(タイトル)** を採用する。手書きの概要説明は
    持たない(決定論にならないため)。タイトルが説明的でないファイルは役割が読み取りにくい
  - §2 は **フォルダごとに粒度が異なる**(design / handover はファイル単位、その他はフォルダ役割)。
    粒度方針とフォルダ役割文は本スクリプト内の config。フォルダ構成が変わったらスクリプトを更新する
  - `archive/` `phase{N}/`(phase1 / phase2 / …)等のバックアップは件数のみで中身は列挙しない
  - **`docs/instructions/templates/` 配下は §1 の対象外**(プレースホルダ ID のため逆引きが
    成立しない)。**テンプレートは実パスで開くものである。§2 のフォルダ役割マップには残る**
- 最終的な正は常にリポジトリの実ファイル。疑わしい場合は本資料ではなく実パスを確認すること。

---

## 1. 文書ID → 実パス 逆引き表

> Web 版設計担当が指示書で `DES-002` 等の **文書ID で参照** したものを実パスへ解決する表。
> ID は各文書のメタデータ表(`| 文書ID |`)から抽出。タイトルは先頭見出し、Ver は `| バージョン |`。

| 文書ID | バージョン | タイトル | 実パス |
|---|---|---|---|
| `**CHANGE-REPORT-093**` | — | change-report-093: 「単独では出せない」の判定述語の拡張 | `docs/change-notes/phase3/change-report-093.md` |
| `**M19-05**` | **1.1.1**（2026-08-10） | 指示書 M19-05: 消費側 — 費用規則の実装と filler 規則の変更 | `docs/instructions/phase3/M19-05-consumption-side.md` |
| `**M19-05-REVIEW**` | **1.1.1**（2026-08-10） | M19-05 レビューチェックリスト | `docs/instructions/phase3/reviews/M19-05-review-checklist.md` |
| `**M19-CLOSE-SESSION-HANDOVER**` | **1.1.0**（2026-08-07） | 起動プロンプト: M19 クローズ期 設計セッション（親チャット） | `docs/handover/phase3/m19-close-session-handover.md` |
| `**M19-DESIGN-08**（暫定。採番は M19-overview §3 の慣行に従う）` | **1.3.0**（2026-08-10） | 設計判断: 除外述語の決着（保留 P-16 / P-18 / TP-01）— M19-05 の前提 | `docs/handover/phase3/M19-DESIGN-08-exclusion-predicates.md` |
| `**M19-DESIGN-09**` | **1.0.0**（2026-08-04） | 設計判断: ゲーム側アップデートへの追従 — 割り込み判断と設計判断 4 点 | `docs/handover/phase3/M19-DESIGN-09-game-update-followup.md` |
| `**M19-PHASE2**` | **1.0.0**（2026-08-07） | M19 Phase 2 実装指示書 — フレーム費用 3 列の人手値投入とデータ是正 | `docs/instructions/phase3/M19-PHASE2-frame-cost-manual-input.md` |
| `**M19-PHASE2-REVIEW**` | **1.0.0**（2026-08-07） | M19 Phase 2 レビューチェックリスト | `docs/instructions/phase3/reviews/M19-PHASE2-review-checklist.md` |
| `20260902-M14-03f-manual-input-list` | — | M14-03f 第四波 seed — 開発者への記入依頼（第二段の投入材料） | `docs/progress/phase4/20260902-M14-03f-manual-input-list.md` |
| `ARCHITECTURE-PATTERNS` | — | 確立アーキテクチャパターン(architecture-patterns) | `docs/handover/architecture-patterns.md` |
| `CHANGE-172` | **1.0.0**（2026-09-09） | CHANGE-172 設計変更通知書: タグの API 契約を as-built で明文化する（`M35-01`） | `docs/change-notes/phase4/CHANGE-172-notification.md` |
| `CHANGE-173` | **1.0.0**（2026-09-09） | CHANGE-173 設計変更通知書: `internal/desktop/` の新設と Windows 側のビルド検査（`M34-01`） | `docs/change-notes/phase4/CHANGE-173-notification.md` |
| `CHANGE-174` | **1.0.0**（2026-09-09） | CHANGE-174 設計変更通知書: コンボ一覧の列の並びと行内リンクの位置（`M31-03`） | `docs/change-notes/phase4/CHANGE-174-notification.md` |
| `CHANGE-175` | **1.0.0**（2026-09-09） | CHANGE-175 設計変更通知書: 必殺技ファミリー UI が 3 軸になった（`M30-02`） | `docs/change-notes/phase4/CHANGE-175-notification.md` |
| `CHANGE-NUMBER-REGISTRY` | — | CHANGE 番号運用レジストリ(change-number-registry) | `docs/handover/change-number-registry.md` |
| `CI-BASELINE-20260810` | — | CI ベースライン計測（工程改善 第一波 P2 ／ harness 計画 Track A Step A0） | `docs/progress/phase3/20260810-ci-baseline-measurement.md` |
| `CLEANUP-REPORT-20260607` | — | ドキュメント整理レポート(/cleanup_docs)— 2026-06-07 | `docs/progress/phase1/cleanup-report-20260607.md` |
| `CLEANUP-REPORT-20260627` | — | ドキュメント整理レポート(/cleanup_docs)— 2026-06-27 | `docs/progress/phase2/cleanup-report-20260627.md` |
| `CLEANUP-REPORT-20260922` | — | ドキュメント整理レポート(/cleanup_docs)— 2026-09-22 | `docs/progress/cleanup-report-20260922.md` |
| `CONTEXT-LOAD-AB-EXPANSION-20260811` | — | context 読込変更の A/B 拡大（M19-05）結果報告 | `docs/progress/phase3/20260811-context-load-ab-expansion.md` |
| `CONTEXT-LOAD-AB-PILOT-20260811` | — | context 読込変更の A/B パイロット 結果報告（工程改善 第二波） | `docs/progress/phase3/20260811-context-load-ab-pilot.md` |
| `CROSS-SESSION-MESSAGING-ISSUES-REPORT` | **1.0.0**（2026-09-22） | Claude Code セッション間メッセージング 外部調査 結果（2026-09-22） | `docs/progress/phase4/20260922-claude-code-cross-session-messaging-issues-report.md` |
| `DENY-RULES-INVENTORY` | — | deny ルール 仕分け表（ヘルメット判定の土台） | `docs/process/deny-rules-inventory.md` |
| `DEPENDENCY-PIN-OPS` | **1.5.1**（2026-11-16） | dependency-pin-ops — 依存の版固定と、その解除の手順 | `docs/process/dependency-pin-ops.md` |
| `DES-001` | **1.18.0** | 技術スタック選定書 | `docs/design/01-tech-stack.md` |
| `DES-002` | **1.140.0** | アーキテクチャ設計書 | `docs/design/02-architecture.md` |
| `DES-003` | **1.99.0** | データモデル設計書 | `docs/design/03-data-model.md` |
| `DES-004` | **1.40.0** | 内部表現仕様書 | `docs/design/04-notation-spec.md` |
| `DES-005` | **2.193.0** | 画面設計書 | `docs/design/05-screen-design.md` |
| `DES-006` | **1.72.0** | バリデーション設計書 | `docs/design/06-validation.md` |
| `DESIGN-DESK-ISOLATION` | — | 設計卓の武装 — 実装ソースの物理排除と git 系遮断（正本） | `docs/process/design-desk-isolation.md` |
| `DESIGN-DESK-SURFACE-STUDY-20260811` | — | 設計卓の面（Web / Code）— 決定材料レポート | `docs/progress/phase3/20260811-design-desk-surface-study.md` |
| `DESIGN-INSTRUCTION-PLAYBOOK` | **3.8.1** | 詳細設計・指示書作成 Playbook | `docs/handover/design-instruction-playbook.md` |
| `DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）` | — | 詳細設計・指示書作成 Playbook —— CHANGE と設計書の改訂 | `docs/handover/playbook-change-and-design-docs.md` |
| `DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）` | — | 詳細設計・指示書作成 Playbook —— 全作業に共通の前提（通読） | `docs/handover/playbook-common.md` |
| `DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）` | — | 詳細設計・指示書作成 Playbook —— 受理・台帳・ボード ／ 並列 | `docs/handover/playbook-acceptance-and-ledgers.md` |
| `DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）` | — | 詳細設計・指示書作成 Playbook —— 指示書・チェックリストを書く | `docs/handover/playbook-writing-instructions.md` |
| `DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）` | — | 詳細設計・指示書作成 Playbook —— 起動キット・引き継ぎ ／ Q&A ／ 本書の保守 | `docs/handover/playbook-kits-and-handover.md` |
| `DESIGN-INSTRUCTION-PLAYBOOK（**退役した節の置き場**）` | — | 詳細設計・指示書作成 Playbook —— 退役した節（アーカイブ） | `docs/handover/archive/playbook-retired-20260923.md` |
| `DISK-GROWTH-BASELINE` | — | ディスク増大のベースライン計測（environment-reliability §3） | `docs/process/disk-growth-baseline.md` |
| `FOLLOWUP-BACKLOG（フェーズ3・phase2 版から継承）` | — | 後続課題バックログ（followup-backlog・フェーズ3・マイルストーン横断の生きた計画資料） | `docs/handover/followup-backlog.md` |
| `FOLLOWUP-BACKLOG（旧 M9-03-FOLLOWUP-BACKLOG から改称）` | — | 後続課題バックログ（followup-backlog・マイルストーン横断の生きた計画資料） | `docs/handover/phase2/followup-backlog.md` |
| `HANDOVER-001` | — | SF6コンボ管理アプリ 要件定義〜基本設計 引継ぎ資料 | `docs/handover/phase1/handover_1.md` |
| `HANDOVER-M1-06` | — | M1-06 引継ぎ書(WSL → devContainer 移行) | `docs/handover/phase1/m1-06-handover.md` |
| `IMPROVE-01` | 1.2.0 | 指示書 IMPROVE-01: クリーンなクローンで検査とテストが回る状態を作る（改善レーン） | `docs/instructions/phase3/IMPROVE-01-clean-clone-toolchain.md` |
| `IMPROVE-02-COMPLETION-REPORT` | **1.2.0**（2026-09-01） | 改善レーン 第 2 束 完了報告（フェーズ3 → フェーズ4 の境界） | `docs/progress/phase3/improve-02-completion-report.md` |
| `IMPROVEMENT-LANE-HANDOVER-20260810` | — | 工程改善レーン 引き継ぎ書（2026-08-10 停止時点） | `docs/handover/phase3/20260810-improvement-lane-handover.md` |
| `IMPROVEMENT-LANE-HANDOVER-20260811` | — | 工程改善レーン 引き継ぎ書（2026-08-11 停止時点・第二波） | `docs/handover/phase3/20260811-improvement-lane-handover.md` |
| `INSTRUCTION-GOAL-AUDIT-20260811` | — | 指示書のゴール指向監査（監査タスク B） | `docs/progress/phase3/20260811-instruction-goal-orientation-audit.md` |
| `M1-01-REVIEW` | 1.0.0 | M1-01 レビューチェックリスト | `docs/instructions/phase1/reviews/M1-01-review-checklist.md` |
| `M1-02-REVIEW` | 1.0.0 | M1-02 レビューチェックリスト | `docs/instructions/phase1/reviews/M1-02-review-checklist.md` |
| `M1-03-REVIEW` | 1.0.0 | M1-03 レビューチェックリスト | `docs/instructions/phase1/reviews/M1-03-review-checklist.md` |
| `M1-04-REVIEW` | 1.0.0 | M1-04 レビューチェックリスト | `docs/instructions/phase1/reviews/M1-04-review-checklist.md` |
| `M1-05-REVIEW` | 1.0.0 | M1-05 レビューチェックリスト | `docs/instructions/phase1/reviews/M1-05-review-checklist.md` |
| `M1-06-REVIEW` | 1.0.0 | M1-06 レビューチェックリスト | `docs/instructions/phase1/reviews/M1-06-review-checklist.md` |
| `M1-07-REVIEW` | 1.0.0 | M1-07 レビューチェックリスト | `docs/instructions/phase1/reviews/M1-07-review-checklist.md` |
| `M1-OVERVIEW` | 1.0.0 | M1 サブマイルストーン マップ | `docs/instructions/phase1/M1-overview.md` |
| `M1-TO-M2-HANDOVER` | 1.0.0 | M1 → M2 引き継ぎメモ(次セッション用) | `docs/handover/phase1/handover_2_m1-to-m2.md` |
| `M10-OVERVIEW` | 1.0.1 | M10 マイルストーン全体像(M10-overview): 複数キャラ登録 UI | `docs/instructions/phase2/M10-overview.md` |
| `M10-TO-M11-HANDOVER` | 1.0.0 | M10 → M11 引き継ぎ（設計担当チャット継続用） | `docs/handover/phase2/m10-to-m11-handover.md` |
| `M11-OVERVIEW` | 1.1.0 | M11 マイルストーン全体像(M11-overview): custom_states 開始時状態の機能化 | `docs/instructions/phase2/M11-overview.md` |
| `M12-05` | 1.0.0 | 指示書 M12-05: 検証データ / seed 整理 + B-7 move_code 旧形→新形統一(案B) | `docs/instructions/phase2/M12-05-seed-cleanup-and-movecode-unification.md` |
| `M12-06` | 1.0.0 | 指示書 M12-06: フェーズ2 統合 E2E(E-1 回帰穴)+ 先行リリース配布判定 | `docs/instructions/phase2/M12-06-integration-e2e-and-release-decision.md` |
| `M12-DESIGN-SESSION-HANDOVER` | 1.0.0 | M12 期間 設計セッション継承資料(m12-design-session-handover) | `docs/handover/phase2/m12-design-session-handover.md` |
| `M12-RESEARCH-02` | 1.0.0 | 指示書 M12-RESEARCH-02: M12-05(seed 整理 + B-7 move_code 統一・案B)着手前調査 | `docs/instructions/phase2/M12-RESEARCH-02-seed-cleanup-movecode-survey.md` |
| `M12-RESEARCH-02-report` | — | M12-RESEARCH-02 調査報告: M12-05(seed 整理 + B-7 move_code 統一・案B)着手前調査 | `docs/progress/phase2/M12-RESEARCH-02-report.md` |
| `M13-RESEARCH-01` | 1.1.0 | 指示書 M13-RESEARCH-01: 先行 export/import 成果物の統合可否調査 | `docs/instructions/phase3/M13-RESEARCH-01-export-import-artifact-survey.md` |
| `M13-RESEARCH-01-report` | — | M13-RESEARCH-01 調査報告: 先行 export/import 成果物の統合可否 | `docs/progress/phase3/M13-RESEARCH-01-report.md` |
| `M14-03B-M17-DESIGN-SESSION-HANDOVER` | 1.1.0（2026-07-16） | M14-03b / M17 期 設計セッション継承資料（m14-03b-m17-design-session-handover） | `docs/handover/phase3/m14-03b-m17-design-session-handover.md` |
| `M14-03f` | **1.1.0**（2026-09-02） | 指示書 M14-03f: 第四波 seed（残り 14 キャラ） | `docs/instructions/phase3/M14-03f-fourth-wave-seed.md` |
| `M14-03f-review-checklist` | **1.1.0** | M14-03f レビューチェックリスト: 第四波 seed（残り 14 キャラ） | `docs/instructions/phase3/reviews/M14-03f-review-checklist.md` |
| `M14-RESEARCH-01` | 1.1.0 | 指示書 M14-RESEARCH-01: 公式データ配布是正・スキーマ整理・取込画面廃止の着手前調査 | `docs/instructions/phase3/M14-RESEARCH-01-distribution-fix-schema-cleanup-survey.md` |
| `M14-RESEARCH-02` | 1.0.1 | 指示書 M14-RESEARCH-02: 配布 seed 第一波キャラ選定のための特性調査 | `docs/instructions/phase3/M14-RESEARCH-02-first-wave-roster.md` |
| `M14-RESEARCH-03` | **1.0.1**（2026-09-02） | 指示書 M14-RESEARCH-03: seed 波 1 回あたりの工程の全数（第四波の着手前調査） | `docs/instructions/phase3/M14-RESEARCH-03-seed-wave-work-inventory.md` |
| `M15-DESIGN-SESSION-HANDOVER` | 1.0.0 | M15 期間 設計セッション継承資料（m15-design-session-handover） | `docs/handover/phase3/m15-design-session-handover.md` |
| `M16-DESIGN-SESSION-HANDOVER` | 1.5.0（2026-07-06） | M16 期間 設計セッション継承資料（m16-design-session-handover） | `docs/handover/phase3/m16-design-session-handover.md` |
| `M16-RESEARCH-01` | 1.0.0 | 指示書 M16-RESEARCH-01: ④ 移動 move 化・④'' dash 一本化・レシピ同一性/FR301 dup の着手前調査 | `docs/instructions/phase3/M16-RESEARCH-01-taxonomy-dash-dup-survey.md` |
| `M18-01` | **v0.2.3** | 指示書 M18-01: 確定反撃スキーマ基盤（combo_punishes／距離除外 2 表／materialize 出自／is_projectile／hit_type 拡張） | `docs/instructions/phase3/M18-01-schema-foundation.md` |
| `M18-01-REPORT` | — | M18-01 完了報告（確定反撃スキーマ基盤） | `docs/progress/phase3/M18-01-report.md` |
| `M18-01-REVIEW` | **v0.2.3** | M18-01 レビューチェックリスト | `docs/instructions/phase3/reviews/M18-01-review-checklist.md` |
| `M18-02` | **v1.0.1**（2026-07-23） | 指示書 M18-02: 確定反撃サーチ（探す画面・走査サービス・3 階層ツリー） | `docs/instructions/phase3/M18-02-punish-search.md` |
| `M18-02-DESIGN（骨子・実装指示書の前段）` | **v0.7.0**（2026-07-23） | M18-02 設計方針書（骨子）: 確定反撃の探索画面 | `docs/instructions/phase3/M18-02-design-outline.md` |
| `M18-02-RESEARCH-01` | v1.1.0（2026-07-22） | M18-02-RESEARCH-01 調査指示書: 移動 system move（前ダッシュ・ジャンプ）のフレーム保持実態 | `docs/instructions/phase3/M18-02-RESEARCH-01-dash-frames.md` |
| `M18-02-REVIEW` | **v1.0.1** | M18-02 レビューチェックリスト | `docs/instructions/phase3/reviews/M18-02-review-checklist.md` |
| `M18-03-DESIGN（骨子・実装指示書の前段）` | **v0.1.0**（2026-07-26） | M18-03 設計方針書（骨子）: materialize ＋ 確定反撃マイリスト（使う） | `docs/instructions/phase3/M18-03-design-outline.md` |
| `M18-03a` | **v1.0.2**（2026-07-26） | 指示書 M18-03a: 確定反撃マイリスト（使う画面）＋隠したもの管理 | `docs/instructions/phase3/M18-03a-punish-mylist.md` |
| `M18-03a-REPORT` | — | M18-03a 完了報告: 確定反撃マイリスト（使う画面）＋隠したもの管理 | `docs/progress/phase3/M18-03a-completion-report.md` |
| `M18-03a-REVIEW` | **v1.0.2** | M18-03a レビューチェックリスト | `docs/instructions/phase3/reviews/M18-03a-review-checklist.md` |
| `M18-03b` | **v1.0.2**（2026-07-27） | 指示書 M18-03b: materialize（パニッシュカウンター版の生成）＋ 採用の引き継ぎ | `docs/instructions/phase3/M18-03b-materialize.md` |
| `M18-03b-DESIGN（骨子・実装指示書の前段）` | **v0.2.0**（2026-07-26） | M18-03b 設計方針書（骨子）: materialize ＋ 登録導線（生成系） | `docs/instructions/phase3/M18-03b-design-outline.md` |
| `M18-03b-REPORT` | — | M18-03b 完了報告: materialize（パニッシュカウンター版の生成）＋採用の引き継ぎ | `docs/progress/phase3/M18-03b-completion-report.md` |
| `M18-03b-REVIEW` | **v1.0.2** | M18-03b レビューチェックリスト | `docs/instructions/phase3/reviews/M18-03b-review-checklist.md` |
| `M18-03c` | **v1.0.2**（2026-07-27） | 指示書 M18-03c: 導線整備 ＋ 案C ＋ materialize 後のノーマル版非表示 ＋ ダメージ加算の訂正 | `docs/instructions/phase3/M18-03c-drainage.md` |
| `M18-03c-DESIGN（骨子・実装指示書の前段）` | **v0.2.0**（2026-07-27） | M18-03c 設計方針書（骨子）: 導線整備 ＋ 案C ＋ materialize 後のノーマル版非表示 ＋ ダメージ加算の訂正 | `docs/instructions/phase3/M18-03c-design-outline.md` |
| `M18-03c-REVIEW` | **v1.0.2** | M18-03c レビューチェックリスト | `docs/instructions/phase3/reviews/M18-03c-review-checklist.md` |
| `M18-CLOSE` | **v1.0.1**（2026-07-30） | M18 クローズ報告 ＋ CHANGE-090 DES 反映要点（M18 指示書担当 → 新・統合担当） | `docs/handover/phase3/M18-close-report.md` |
| `M18-M19-CONTRACT` | **v1.9.0**（2026-08-10） | M18/M19 残タスク 軽量契約 | `docs/process/archive/m18-m19-contract.md` |
| `M18-M19-UNIFIED-HANDOFF` | **v1.2.0**（2026-07-27） | M18/M19 統合セッション 引き継ぎ資料（中央 → 統合担当） | `docs/handover/phase3/M18-M19-UNIFIED-SESSION-HANDOFF.md` |
| `M18-OVERVIEW` | **v1.3.0**（2026-08-02） | M18 マイルストーン全体像（M18-overview）: 確定反撃記録（別コンボ materialize） | `docs/instructions/phase3/M18-overview.md` |
| `M18-RESEARCH-01` | **1.0.0** | 指示書 M18-RESEARCH-01: 確定反撃 seed 充足の確認 ＋ G-b ジャストパリィ有利算出（飛び道具）の実装前詰め | `docs/instructions/phase3/M18-RESEARCH-01-seed-coverage-and-gb-projectile-survey.md` |
| `M18-RESEARCH-02` | **1.0.0** | 指示書 M18-RESEARCH-02: FR301 重複判定の実機序 ＋ materialize 実装面 ＋ 案C 影響範囲の実測（M18-03 着手前） | `docs/instructions/phase3/M18-RESEARCH-02-dup-key-and-materialize-surface.md` |
| `M19-01` | **1.4.1** | 指示書 M19-01: セットプレイ自動提案（エンジン移植・窓化・提案 API・提案 UI・採択保存） | `docs/instructions/phase3/M19-01-setplay-suggestion-engine-and-ui.md` |
| `M19-01-REVIEW` | 1.4.1 | M19-01 レビューチェックリスト | `docs/instructions/phase3/reviews/M19-01-review-checklist.md` |
| `M19-02` | 1.2.1 | 指示書 M19-02: セットプレイ自動提案のテコ入れ（filler 規則是正・汚連携モード・打ち切り是正・採用時の条件記録） | `docs/instructions/phase3/M19-02-suggestion-refinement.md` |
| `M19-02-REVIEW` | 1.2.1 | M19-02 レビューチェックリスト | `docs/instructions/phase3/reviews/M19-02-review-checklist.md` |
| `M19-03` | **1.0.4**（2026-08-10） | 指示書 M19-03: セットプレイ成立条件の記録（受け身種別・画面端 × 成立/不成立） | `docs/instructions/phase3/M19-03-setplay-condition-record.md` |
| `M19-03-REVIEW` | 1.0.1 | M19-03 レビューチェックリスト | `docs/instructions/phase3/reviews/M19-03-review-checklist.md` |
| `M19-04` | **1.2.0** | 指示書 M19-04: フレーム費用モデルの列追加（`moves` 新列 3 ＋ 新表 1 ＋ backfill） | `docs/instructions/phase3/M19-04-frame-cost-columns.md` |
| `M19-04-report` | 1.0.0 | M19-04 完了報告書（フレーム費用モデルの列追加） | `docs/progress/phase3/M19-04-completion-report.md` |
| `M19-04-REVIEW` | **1.2.1** | M19-04 レビューチェックリスト | `docs/instructions/phase3/reviews/M19-04-review-checklist.md` |
| `M19-04B` | **1.1.1**（2026-08-07） | M19-04b 指示書: 第三波 `chain_cancel_total` の投入 ＋ `move_derivations` の親参照 ＋ 第三波 6 キャラの人手判断一覧 | `docs/instructions/phase3/M19-04b-chain-cancel-and-derivations.md` |
| `M19-04B-REVIEW` | **1.0.1** | M19-04b レビューチェックリスト | `docs/instructions/phase3/reviews/M19-04b-review-checklist.md` |
| `M19-04C` | **1.4.2**（2026-08-08） | M19-04c 指示書: 既存データの是正（`move_code` / `command` / フレーム値） | `docs/instructions/phase3/M19-04c-data-corrections.md` |
| `M19-04C-REVIEW` | **1.2.0** | M19-04c レビューチェックリスト | `docs/instructions/phase3/reviews/M19-04c-review-checklist.md` |
| `M19-04D` | **1.1.1**（2026-08-07） | M19-04d 指示書: 統合追随（第三波への機械 backfill ＋ マイグレ契約テストの比較区間の是正） | `docs/instructions/phase3/M19-04d-integration-catchup.md` |
| `M19-04D-REVIEW` | **1.1.3** | M19-04d レビューチェックリスト | `docs/instructions/phase3/reviews/M19-04d-review-checklist.md` |
| `M19-05-COMPLETION-REPORT` | 1.0.0（2026-08-09） | M19-05 完了報告: 消費側（費用規則の実装と filler 規則の変更） | `docs/progress/phase3/m19-05-completion-report.md` |
| `M19-05-DESIGN-EXCEPTIONS` | **1.4.0**（2026-08-09） | 設計伝達レポート: M19-05 消費側（例外のみ） | `docs/handover/design-reports/phase3/20260809-m19-05-design-exceptions.md` |
| `M19-05-REVIEW-REPORT` | 1.0.0（2026-08-09） | M19-05 レビュー報告書 | `docs/progress/phase3/m19-05-review.md` |
| `M19-06` | **1.1.0**（2026-08-10） | 指示書 M19-06: 成立条件による絞り込み | `docs/instructions/phase3/M19-06-setup-result-filter.md` |
| `M19-06-REVIEW` | **1.1.1**（2026-08-10） | M19-06 レビューチェックリスト | `docs/instructions/phase3/reviews/M19-06-review-checklist.md` |
| `M19-07` | **1.0.0** | 指示書 M19-07: コンボ新規登録時のセットプレイ成立条件の入力 | `docs/instructions/phase3/M19-07-bundled-setup-verified-conditions.md` |
| `M19-07-REVIEW` | **1.0.0** | M19-07 レビューチェックリスト | `docs/instructions/phase3/reviews/M19-07-review-checklist.md` |
| `M19-CLOSE-REPORT` | **1.1.0**（2026-08-10） | M19 クローズ報告（セットプレイ自動提案・reorg②） | `docs/handover/phase3/m19-close-report.md` |
| `M19-OVERVIEW` | **1.26.1**（2026-08-10） | M19 マイルストーン全体像（M19-overview）: セットプレイ自動提案（reorg②） | `docs/instructions/phase3/M19-overview.md` |
| `M19-PHASE2-DESIGN-EXCEPTIONS` | — | M19 Phase 2 設計伝達レポート（例外レポート） | `docs/handover/design-reports/phase3/20260807-m19-phase2-design-exceptions.md` |
| `M19-RESEARCH-01（**M19 ローカル採番**）` | 1.0.3 | 指示書 M19-RESEARCH-01: セットプレイ自動提案エンジン（別リポ）の実体確定と出力品質 PoC | `docs/instructions/phase3/M19-RESEARCH-01-setplay-suggestion-engine-poc.md` |
| `M19-RESEARCH-02` | 1.0.0 | 指示書 M19-RESEARCH-02: 窓方式の追試 と 派生技フレーム表現の現況棚卸し | `docs/instructions/phase3/M19-RESEARCH-02-window-and-derived-move-survey.md` |
| `M19-RESEARCH-03` | 1.0.0 | 指示書 M19-RESEARCH-03: `is_derived` 実セマンティクスと `target_combo.total` の実データ確定（filler 規則の一次源） | `docs/instructions/phase3/M19-RESEARCH-03-is-derived-semantics.md` |
| `M19-RESEARCH-04` | 1.0.0 | 指示書 M19-RESEARCH-04: 新列（M19-04）の CSV → DB 流通経路と backfill 母数の実態調査 | `docs/instructions/phase3/M19-RESEARCH-04-csv-new-column-distribution.md` |
| `M19-RESEARCH-04-report` | 1.0.0 | M19-RESEARCH-04 調査報告: 新列（M19-04）の CSV → DB 流通経路と backfill 母数の実態 | `docs/progress/phase3/M19-RESEARCH-04-report.md` |
| `M19-RESEARCH-04-report-addendum` | 1.0.0 | M19-RESEARCH-04 追補調査報告（X-1 / X-2） | `docs/progress/phase3/M19-RESEARCH-04-report-addendum.md` |
| `M2-OVERVIEW` | 1.1.0 | M2 サブマイルストーン マップ | `docs/instructions/phase1/M2-overview.md` |
| `M2-TO-M3-HANDOVER` | 1.0.0 | 引き継ぎ: M2 → M3(設計担当 Claude セッション間) | `docs/handover/phase1/m2-to-m3-handover.md` |
| `M20-01` | 1.0.1 | 指示書 M20-01: 初期プリセットの 3 種化 | `docs/instructions/phase3/M20-01-initial-presets-three.md` |
| `M20-01-REVIEW` | 1.1.0 | M20-01 レビューチェックリスト | `docs/instructions/phase3/reviews/M20-01-review-checklist.md` |
| `M20-02` | 1.2.0 | 指示書 M20-02: エイリアス生成規則と実データ投入（`numeric` / `srk`） | `docs/instructions/phase3/M20-02-alias-generation-rules.md` |
| `M20-02-REVIEW` | 1.1.0 | M20-02 レビューチェックリスト | `docs/instructions/phase3/reviews/M20-02-review-checklist.md` |
| `M20-03` | 1.0.0 | M20-03 製造指示書: `preset_aliases` の一意制約（`character_id` の非正規化 ＋ UNIQUE 2 本） | `docs/instructions/phase3/M20-03-alias-uniqueness-constraint.md` |
| `M20-03-COMPLETION-REPORT` | — | M20-03 完了報告: `preset_aliases` の一意制約（`character_id` の非正規化 ＋ UNIQUE 2 本） | `docs/progress/phase3/M20-03-completion-report.md` |
| `M20-03-REVIEW-CHECKLIST` | 1.0.0 | M20-03 レビューチェックリスト | `docs/instructions/phase3/reviews/M20-03-review-checklist.md` |
| `M20-04` | 1.0.1 | M20-04 製造指示書: プリセット管理 UI ＋ カスタムプリセット作成 | `docs/instructions/phase3/M20-04-preset-management-ui.md` |
| `M20-04-REVIEW-CHECKLIST` | 1.0.1 | M20-04 レビューチェックリスト | `docs/instructions/phase3/reviews/M20-04-review-checklist.md` |
| `M20-05` | 1.2.0 | M20-05 製造指示書: `recipe_cache` 再計算の配線（eager）＋ 既定プリセットへの追随 | `docs/instructions/phase3/M20-05-recipe-cache-wiring.md` |
| `M20-05-REVIEW-CHECKLIST` | 1.2.0 | M20-05 レビューチェックリスト | `docs/instructions/phase3/reviews/M20-05-review-checklist.md` |
| `M20-06` | 1.2.0 | M20-06 製造指示書: 命名規則の正典化 ＋ `P-34` 13 件のエイリアス投入 | `docs/instructions/phase3/M20-06-naming-canonicalization.md` |
| `M20-06-REVIEW-CHECKLIST` | 1.2.0 | M20-06 レビューチェックリスト | `docs/instructions/phase3/reviews/M20-06-review-checklist.md` |
| `M20-07` | 1.0.0 | M20-07 製造指示書: 取込の逆引き活用 ＋ 多候補ハッジの分割 ＋ 逆引き前段の正規化 | `docs/instructions/phase3/M20-07-intake-reverse-lookup.md` |
| `M20-07-REVIEW-CHECKLIST` | 1.0.0 | M20-07 レビューチェックリスト | `docs/instructions/phase3/reviews/M20-07-review-checklist.md` |
| `M20-CONTRACT` | **v1.14.0**（2026-08-14） | M20 契約（プリセット管理・カスタムプリセット） | `docs/process/archive/m20-contract.md` |
| `M20-DESK-STARTUP-PROMPT` | — | M20/M21 設計卓 起動プロンプト（セッション交代用） | `docs/handover/phase3/m20-desk-startup-prompt.md` |
| `M20-RESEARCH-01` | 1.1.0 | 指示書 M20-RESEARCH-01: プリセット周辺データの実態調査 | `docs/instructions/phase3/M20-RESEARCH-01-preset-data-reality.md` |
| `M20-RESEARCH-01-report-local` | — | M20-RESEARCH-01 ローカル調査レポート（D／F） | `docs/progress/phase3/M20-RESEARCH-01-report-local.md` |
| `M20-RESEARCH-01-report-web` | — | M20-RESEARCH-01 調査結果レポート（web セッション：軸 A / B / C / E） | `docs/progress/phase3/M20-RESEARCH-01-report-web.md` |
| `M21-01` | 1.0.2 | M21-01 製造指示書: 取得基盤・機種プロファイル・キャリブレーション・接続状態表示 | `docs/instructions/phase3/M21-01-gamepad-input-foundation.md` |
| `M21-01-REVIEW-CHECKLIST` | 1.0.2 | M21-01 レビューチェックリスト | `docs/instructions/phase3/reviews/M21-01-review-checklist.md` |
| `M21-02` | 1.0.0 | M21-02 製造指示書: 同時押し判定（FR107）とチャタリングの決着（FR108） | `docs/instructions/phase3/M21-02-simultaneous-press-and-chatter.md` |
| `M21-02-REVIEW-CHECKLIST` | 1.0.0 | M21-02 レビューチェックリスト | `docs/instructions/phase3/reviews/M21-02-review-checklist.md` |
| `M21-03` | 1.2.0 | M21-03 製造指示書: レシピ入力への接続 ＋ 読取表示（`FR105` / `FR106`） | `docs/instructions/phase3/M21-03-recipe-input-and-readout.md` |
| `M21-03-REVIEW-CHECKLIST` | 1.2.0 | M21-03 レビューチェックリスト | `docs/instructions/phase3/reviews/M21-03-review-checklist.md` |
| `M21-04` | 1.2.0 | M21-04 製造指示書: コントローラ完結入力（`DES-005` §6.5） | `docs/instructions/phase3/M21-04-controller-complete-input.md` |
| `M21-04-COMPLETION` | — | M21-04 完了報告: コントローラ完結入力 | `docs/progress/phase3/M21-04-completion-report.md` |
| `M21-04-REVIEW-CHECKLIST` | 1.2.0 | M21-04 レビューチェックリスト | `docs/instructions/phase3/reviews/M21-04-review-checklist.md` |
| `M21-05` | 1.0.0 | M21-05 製造指示書: キーボード入力（**既定を持たない全キー登録制**） | `docs/instructions/phase3/M21-05-keyboard-input.md` |
| `M21-05-REVIEW-CHECKLIST` | 1.0.0 | M21-05 レビューチェックリスト | `docs/instructions/phase3/reviews/M21-05-review-checklist.md` |
| `M21-06` | 1.1.0 | M21-06 製造指示書: コマンド技入力モード（必殺技の方向連続入力） | `docs/instructions/phase3/M21-06-command-motion-input.md` |
| `M21-06-REVIEW-CHECKLIST` | 1.1.0 | M21-06 レビューチェックリスト | `docs/instructions/phase3/reviews/M21-06-review-checklist.md` |
| `M21-07` | 1.0.0 | 指示書 M21-07: モーダル表示中の物理入力の遮断 | `docs/instructions/phase3/M21-07-modal-input-suppression.md` |
| `M21-07-REVIEW` | 1.0.0 | M21-07 レビューチェックリスト | `docs/instructions/phase3/reviews/M21-07-review-checklist.md` |
| `M21-CONTRACT` | **v1.16.0**（2026-08-15） | M21 契約（物理コントローラ入力・コマンド実モーション入力） | `docs/process/archive/m21-contract.md` |
| `M21-MEASURE-ASSESS` | — | M21 追加計測の要否判定（m21-measurement-scope-assessment） | `docs/process/archive/m21-measurement-scope-assessment.md` |
| `M21-RESEARCH-01` | 1.2.0 | 指示書 M21-RESEARCH-01: Gamepad 入力の実測 PoC | `docs/instructions/phase3/M21-RESEARCH-01-gamepad-poc.md` |
| `M21-RESEARCH-01-REPORT` | — | M21-RESEARCH-01 報告: Gamepad 入力の実測 PoC | `docs/progress/phase3/M21-RESEARCH-01-report.md` |
| `M21-TO-M22-HANDOVER` | — | M20 / M21 → M22 引き継ぎ書 | `docs/handover/phase3/m21-to-m22-handover.md` |
| `M22-01` | 1.2.0 | 指示書 M22-01: 簡易パスワードとセッションの骨格（`FR501` / `FR502` / `F12-8`） | `docs/instructions/phase3/M22-01-auth-skeleton.md` |
| `M22-01-REVIEW` | 1.1.0 | M22-01 レビューチェックリスト | `docs/instructions/phase3/reviews/M22-01-review-checklist.md` |
| `M22-02` | 1.5.0 | 指示書 M22-02: ログイン画面・ユーザー選択・ウィザードのパスワード UI（`FR501` / `FR502` / `FR013`） | `docs/instructions/phase3/M22-02-login-ui-and-user-select.md` |
| `M22-02-REVIEW` | 1.5.0 | M22-02 レビューチェックリスト | `docs/instructions/phase3/reviews/M22-02-review-checklist.md` |
| `M22-03` | 1.0.0 | 指示書 M22-03: 楽観排他の実効化（版の突き合わせを固定し、契約を 1 つに揃える） | `docs/instructions/phase3/M22-03-optimistic-locking.md` |
| `M22-03-REVIEW` | 1.0.0 | M22-03 レビューチェックリスト | `docs/instructions/phase3/reviews/M22-03-review-checklist.md` |
| `M22-04` | 1.6.0 | 指示書 M22-04: 競合したときの利用者体験（409 の見せ方・編集を失わせない導線） | `docs/instructions/phase3/M22-04-conflict-ux.md` |
| `M22-04-REVIEW` | 1.3.0 | M22-04 レビューチェックリスト | `docs/instructions/phase3/reviews/M22-04-review-checklist.md` |
| `M22-05` | 1.1.0 | 指示書 M22-05: CORS / CSRF の境界（LAN の他端末を塞がずに、設定変更系を守る） | `docs/instructions/phase3/M22-05-cors-csrf-boundary.md` |
| `M22-05-REVIEW` | 1.1.0 | M22-05 レビューチェックリスト（CORS / CSRF の境界） | `docs/instructions/phase3/reviews/M22-05-review-checklist.md` |
| `M22-06` | 2.7.0 | 指示書 M22-06: 接続用 QR コードの検証と穴埋め（`FR407`） | `docs/instructions/phase3/M22-06-connection-qr-code.md` |
| `M22-06-REVIEW` | 2.4.0 | M22-06 レビューチェックリスト | `docs/instructions/phase3/reviews/M22-06-review-checklist.md` |
| `M22-07` | 1.4.0 | 指示書 M22-07: 取込の別名辞書の充実（`G-14b` の残り半分） | `docs/instructions/phase3/M22-07-alias-dictionary-enrichment.md` |
| `M22-07-REVIEW` | 1.4.0 | M22-07 レビューチェックリスト | `docs/instructions/phase3/reviews/M22-07-review-checklist.md` |
| `M22-07b` | 1.0.0 | 指示書 M22-07b: SA 番号の逆引きを規則で解く（`M22-07` の続き・案 E） | `docs/instructions/phase3/M22-07b-sa-number-rule-based-lookup.md` |
| `M22-08` | 1.3.0 | 指示書 M22-08: 入場まわりの仕上げ（パスワードの検証・ログアウトの導線・利用者の改名） | `docs/instructions/phase3/M22-08-auth-finishing.md` |
| `M22-08-REVIEW` | 1.1.0 | M22-08 レビューチェックリスト | `docs/instructions/phase3/reviews/M22-08-review-checklist.md` |
| `M22-CLOSE-REPORT` | **1.0.0**（2026-08-20） | M22 クローズ報告（協調基盤 — 簡易ログイン・楽観排他・QR・CORS/CSRF） | `docs/handover/phase3/m22-close-report.md` |
| `M22-CONTRACT` | **v1.18.0**（2026-08-16） | M22 契約（協調基盤 — 簡易ログイン・楽観排他・QR・CORS/CSRF） | `docs/process/archive/m22-contract.md` |
| `M22-RESEARCH-01` | 1.0.0 | 調査指示書 M22-RESEARCH-01: 協調基盤の実態調査（7 軸） | `docs/instructions/phase3/M22-RESEARCH-01-collaboration-baseline.md` |
| `M23-01` | 1.0.0 | 指示書 M23-01: ゴミ箱の実態を仕様へ揃える（`PUT` が積む旧行を既定で隠す ＋ 残日数表示の撤回） | `docs/instructions/phase3/M23-01-trash-as-built-and-superseded-rows.md` |
| `M23-01-REVIEW` | 1.0.0 | M23-01 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-01-review-checklist.md` |
| `M23-02` | 1.3.0 | 指示書 M23-02: セットプレイの復元と完全削除（＋ 論理削除が紐付けを壊すのをやめる） | `docs/instructions/phase3/M23-02-setup-restore-and-permanent-delete.md` |
| `M23-02-REVIEW` | 1.3.0 | M23-02 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-02-review-checklist.md` |
| `M23-03` | 1.1.0 | 指示書 M23-03: 参照側の `deleted_at` 除外の穴を 1 件ずつ塞ぐ（＋ 削除・復元の契約を as-built で固定する） | `docs/instructions/phase3/M23-03-reference-side-exclusion-and-delete-contract.md` |
| `M23-03-REVIEW` | 1.0.0 | M23-03 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-03-review-checklist.md` |
| `M23-04` | 1.0.0 | 指示書 M23-04: 復元時のバリデーション（落とさずに戻して警告する） | `docs/instructions/phase3/M23-04-restore-validation.md` |
| `M23-04-REVIEW` | 1.0.0 | M23-04 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-04-review-checklist.md` |
| `M23-05` | 1.1.0 | 指示書 M23-05: 削除済み行と再登録の衝突（`FR301` の重複判定が見ていない側を、落とさずに知らせる） | `docs/instructions/phase3/M23-05-deleted-row-duplicate-collision.md` |
| `M23-05-REVIEW` | 1.1.0 | M23-05 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-05-review-checklist.md` |
| `M23-06` | 1.0.0 | 指示書 M23-06: ゴミ箱の列と見せ方（消す列と、出す列を 1 件ずつ決める） | `docs/instructions/phase3/M23-06-trash-columns-and-presentation.md` |
| `M23-06-REVIEW` | 1.0.0 | M23-06 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-06-review-checklist.md` |
| `M23-07` | 1.1.0 | 指示書 M23-07: ゴミ箱の未達の導線（入口と出口をつなぐ） | `docs/instructions/phase3/M23-07-trash-missing-paths.md` |
| `M23-07-REVIEW` | 1.0.1 | M23-07 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-07-review-checklist.md` |
| `M23-08` | 1.1.0 | 指示書 M23-08: 削除・完全削除のサーバ側の是正（CASCADE 依存を明示削除へ ＋ 非対称の解消 3 件） | `docs/instructions/phase3/M23-08-delete-server-side-corrections.md` |
| `M23-08-REVIEW` | 1.1.0 | M23-08 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-08-review-checklist.md` |
| `M23-09` | 1.1.0 | 指示書 M23-09: 登録前の重複ダイアログ（保存する前に、ゴミ箱に同じものがあることを知らせて選ばせる） | `docs/instructions/phase3/M23-09-pre-save-duplicate-dialog.md` |
| `M23-09-REVIEW` | 1.0.1 | M23-09 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-09-review-checklist.md` |
| `M23-10` | 1.0.0 | 指示書 M23-10: `P-04` の根治（FK をプール全体で有効にする ＋ それを守り続ける回帰ゲート） | `docs/instructions/phase3/M23-10-foreign-key-enforcement-root-fix.md` |
| `M23-10-REVIEW` | 1.0.0 | M23-10 レビューチェックリスト | `docs/instructions/phase3/reviews/M23-10-review-checklist.md` |
| `M23-CLOSE-REPORT` | **1.0.0**（2026-08-24） | M23 クローズ報告（データバージョン管理 — `FR601`・ゴミ箱／復元の拡充） | `docs/handover/phase3/m23-close-report.md` |
| `M23-RESEARCH-01` | **1.0.0**（2026-08-20） | 指示書 M23-RESEARCH-01: ゴミ箱・復元の実態調査（8 軸） | `docs/instructions/phase3/M23-RESEARCH-01-trash-and-restore-baseline.md` |
| `M23-RESEARCH-01-report` | — | M23-RESEARCH-01 調査報告: ゴミ箱・復元の実態調査（8 軸） | `docs/progress/phase3/M23-RESEARCH-01-report.md` |
| `M24-01` | 1.3.0 | 指示書 M24-01: 一覧・ナビゲーション・既定キャラの配線 | `docs/instructions/phase3/M24-01-list-navigation-and-default-character.md` |
| `M24-01-REVIEW` | 1.3.0 | M24-01 レビューチェックリスト | `docs/instructions/phase3/reviews/M24-01-review-checklist.md` |
| `M24-02` | 1.2.0 | 指示書 M24-02: フィルタ・タグ・キャラ選択 | `docs/instructions/phase3/M24-02-filter-tag-character-selection.md` |
| `M24-02-review-checklist` | 1.2.0 | M24-02 レビューチェックリスト: フィルタ・タグ・キャラ選択 | `docs/instructions/phase3/reviews/M24-02-review-checklist.md` |
| `M24-03` | 1.1.0 | 指示書 M24-03: 比較・詳細・レシピ可読性 | `docs/instructions/phase3/M24-03-compare-detail-recipe-readability.md` |
| `M24-03-review-checklist` | 1.1.0 | M24-03 レビューチェックリスト: 比較・詳細・レシピ可読性 | `docs/instructions/phase3/reviews/M24-03-review-checklist.md` |
| `M24-04` | 1.1.0 | 指示書 M24-04: エディタ操作・dirty state・入力事故の防止 | `docs/instructions/phase3/M24-04-editor-input-safety.md` |
| `M24-04-review-checklist` | 1.1.0 | M24-04 レビューチェックリスト: エディタ操作・dirty state・入力事故の防止 | `docs/instructions/phase3/reviews/M24-04-review-checklist.md` |
| `M24-05` | 1.2.0 | 指示書 M24-05: セットプレイ導線・紐付け UI 統合 | `docs/instructions/phase3/M24-05-setup-navigation-and-link-ui.md` |
| `M24-05-review-checklist` | 1.1.0 | M24-05 レビューチェックリスト: セットプレイ導線・紐付け UI 統合 | `docs/instructions/phase3/reviews/M24-05-review-checklist.md` |
| `M24-06` | 1.2.0 | 指示書 M24-06: 取込・出力の UX | `docs/instructions/phase3/M24-06-import-export-ux.md` |
| `M24-06-review-checklist` | 1.2.0 | M24-06 レビューチェックリスト: 取込・出力の UX | `docs/instructions/phase3/reviews/M24-06-review-checklist.md` |
| `M24-07` | 1.1.0 | 指示書 M24-07: 用語・i18n・内部値露出の最終 sweep | `docs/instructions/phase3/M24-07-terminology-and-i18n.md` |
| `M24-07-review-checklist` | 1.1.0 | M24-07 レビューチェックリスト: 用語・i18n・内部値露出の最終 sweep | `docs/instructions/phase3/reviews/M24-07-review-checklist.md` |
| `M24-08` | 1.0.0 | 指示書 M24-08: `queryKey` の統一 ＋ M24 の繰越 4 件 | `docs/instructions/phase3/M24-08-querykey-and-carryover.md` |
| `M24-08-review-checklist` | 1.0.0 | M24-08 レビューチェックリスト: `queryKey` の統一 ＋ M24 の繰越 4 件 | `docs/instructions/phase3/reviews/M24-08-review-checklist.md` |
| `M24-09a` | 1.0.0 | 指示書 M24-09a: CI の新設（PR＝高速検査 ／ nightly＝3 OS クロスビルド）と依存の棚卸し | `docs/instructions/phase3/M24-09a-ci-distribution-and-dependency-audit.md` |
| `M24-09a-REVIEW` | 1.0.0 | M24-09a レビューチェックリスト | `docs/instructions/phase3/reviews/M24-09a-review-checklist.md` |
| `M24-09b` | 1.1.0 | 指示書 M24-09b: テスト資産と残リファクタ | `docs/instructions/phase3/M24-09b-test-assets-and-residual-refactor.md` |
| `M24-09b-REVIEW` | 1.1.0 | M24-09b レビューチェックリスト | `docs/instructions/phase3/reviews/M24-09b-review-checklist.md` |
| `M24-09c` | 1.4.0 | 指示書 M24-09c: E2E スイートの安定化 | `docs/instructions/phase3/M24-09c-e2e-suite-stabilization.md` |
| `M24-09c-review-checklist` | 1.4.0 | M24-09c レビューチェックリスト: E2E スイートの安定化 | `docs/instructions/phase3/reviews/M24-09c-review-checklist.md` |
| `M24-09d` | 1.0.0 | 指示書 M24-09d: テスト実行基盤の高速化 | `docs/instructions/phase3/M24-09d-test-execution-speedup.md` |
| `M24-09d-review-checklist` | 1.0.0 | M24-09d レビューチェックリスト: テスト実行基盤の高速化 | `docs/instructions/phase3/reviews/M24-09d-review-checklist.md` |
| `M24-11` | 1.1.0 | 指示書 M24-11: `VAL-C02` の check-then-act 競合を閉じる | `docs/instructions/phase3/M24-11-val-c02-check-then-act-race.md` |
| `M24-11-review-checklist` | 1.1.0 | M24-11 レビューチェックリスト: `VAL-C02` の check-then-act 競合 | `docs/instructions/phase3/reviews/M24-11-review-checklist.md` |
| `M24-12` | 1.2.0 | 指示書 M24-12: エディタの作り替え（1 カラム縦積み ＋ タブ ＋ キーボード中心の入力） | `docs/instructions/phase3/M24-12-editor-rebuild.md` |
| `M24-12-review-checklist` | 1.2.0 | M24-12 レビューチェックリスト: エディタの作り替え（1 カラム縦積み ＋ タブ ＋ キーボード中心の入力） | `docs/instructions/phase3/reviews/M24-12-review-checklist.md` |
| `M24-13` | 1.1.0 | 指示書 M24-13: 仮登録もレシピのステップ 1 本以上を要する | `docs/instructions/phase3/M24-13-draft-requires-recipe-step.md` |
| `M24-13-review-checklist` | 1.1.0 | M24-13 レビューチェックリスト: 仮登録もレシピのステップ 1 本以上を要する | `docs/instructions/phase3/reviews/M24-13-review-checklist.md` |
| `M24-CLOSE-REPORT` | **1.1.0**（2026-08-31） | M24 クローズ報告（UX 整理・i18n・繰越・リファクタ ＋ 蓄積した改善要望） | `docs/handover/phase3/m24-close-report.md` |
| `M24-DESK-STARTUP-PROMPT` | — | M24 設計卓 起動プロンプト（セッション交代用） | `docs/handover/phase3/m24-desk-startup-prompt.md` |
| `M24-RESEARCH-01` | **1.0.0**（2026-08-20） | 指示書 M24-RESEARCH-01: `Memo_Someday` 未完行 と 繰越項目の二系統 ledger | `docs/instructions/phase3/M24-RESEARCH-01-someday-and-carryover-ledger.md` |
| `M25-RESEARCH-01` | **1.1.0** | 指示書 M25-RESEARCH-01: フェーズ4 スコープ再編のための 3 層 ledger | `docs/instructions/phase4/M25-RESEARCH-01-phase4-scope-ledger.md` |
| `M26-01` | **1.0.0**（2026-09-02） | 指示書 M26-01: 依存ライセンスの棚卸しと三層の割当（`A2` → `A1`） | `docs/instructions/phase4/M26-01-license-inventory-and-three-layer.md` |
| `M26-01-review-checklist` | **1.0.0**（2026-09-02） | M26-01 レビューチェックリスト — **★★欠番。そもそもレビュー不要だった** | `docs/instructions/phase4/reviews/M26-01-review-checklist.md` |
| `M26-02` | **1.3.0**（2026-09-06） | 指示書 M26-02: 公開スナップショット生成の基盤 ＋ ライセンスの配置（`α③` ／ `A1` / `A3` / `A7` / `A8`） | `docs/instructions/phase4/M26-02-public-snapshot-and-license-placement.md` |
| `M26-02-review-checklist` | **1.0.3** | M26-02 レビューチェックリスト: 公開スナップショット生成の基盤 ＋ ライセンスの配置 | `docs/instructions/phase4/reviews/M26-02-review-checklist.md` |
| `M26-03` | **1.4.0**（2026-09-11） | 指示書 M26-03: 法務ポスチャの再点検とデータ来歴の切り分け（`A4` ＋ `A3`） | `docs/instructions/phase4/M26-03-legal-posture-recheck.md` |
| `M26-03-REVIEW-CHECKLIST` | **1.3.0**（2026-09-11） | M26-03 レビューチェックリスト（法務ポスチャの再点検とデータ来歴の切り分け） | `docs/instructions/phase4/reviews/M26-03-review-checklist.md` |
| `M26-04` | **1.2.0**（2026-09-11） | 指示書 M26-04: セキュリティ実査と公開前スキャン（`A6` / `A9` / `A7`） | `docs/instructions/phase4/M26-04-security-survey-and-prerelease-scan.md` |
| `M26-04-REVIEW-CHECKLIST` | **1.1.0**（2026-09-11） | M26-04 レビューチェックリスト（セキュリティ実査と公開前スキャン） | `docs/instructions/phase4/reviews/M26-04-review-checklist.md` |
| `M26-05` | **1.2.0**（2026-09-12） | 指示書 M26-05: 初回起動ウィザードの LAN 公開に警告と同意を入れる（`A6` の穴） | `docs/instructions/phase4/M26-05-wizard-lan-consent-parity.md` |
| `M26-05-REVIEW-CHECKLIST` | **1.0.0**（2026-09-12） | M26-05 レビューチェックリスト（ウィザードの LAN 公開に警告と同意を入れる） | `docs/instructions/phase4/reviews/M26-05-review-checklist.md` |
| `M27-01` | **1.0.0**（2026-09-02） | 指示書 M27-01: ヒット種別の追加と区分名の整理 | `docs/instructions/phase4/M27-01-hit-type-and-size-labels.md` |
| `M27-01-review-checklist` | **1.0.0**（2026-09-02） | M27-01 レビューチェックリスト — **★★欠番。作成されなかった** | `docs/instructions/phase4/reviews/M27-01-review-checklist.md` |
| `M27-02a` | **1.3.0**（2026-09-03） | 指示書 M27-02a: 届かないものを届かせる（保存の理由・候補選択の操作） | `docs/instructions/phase4/M27-02a-reachability-save-path-and-selectors.md` |
| `M27-02a-review-checklist` | **1.0.0** | M27-02a レビューチェックリスト: 届かないものを届かせる（保存の理由・候補選択の操作） | `docs/instructions/phase4/reviews/M27-02a-review-checklist.md` |
| `M27-02b` | **1.2.0**（2026-09-03） | 指示書 M27-02b: 入力仕様の 3 状態（必須・任意・未検証） | `docs/instructions/phase4/M27-02b-required-fields-and-strength-display.md` |
| `M27-03` | **1.2.0**（2026-09-05） | 指示書 M27-03: 一覧・詳細（欄の除去・フィルタ・符号の見せ方・戻り先） | `docs/instructions/phase4/M27-03-list-and-detail.md` |
| `M28-01` | **1.0.1**（2026-09-05） | 指示書 M28-01: 正式名リネーム（`combomgr` → `Tacpendium`） | `docs/instructions/phase4/M28-01-official-name-rename.md` |
| `M28-01-review-checklist` | **1.0.0** | M28-01 レビューチェックリスト: 正式名リネーム（`combomgr` → `Tacpendium`） | `docs/instructions/phase4/reviews/M28-01-review-checklist.md` |
| `M28-02a` | **1.6.0**（2026-09-06） | 指示書 M28-02a: `FR702` 追従のスキーマとバックエンド ＋ 運び量の記録 | `docs/instructions/phase4/M28-02a-game-update-schema-and-backend.md` |
| `M28-02a-review-checklist` | **1.0.1** | M28-02a レビューチェックリスト: `FR702` 追従のスキーマとバックエンド ＋ 始動位置・運び量 | `docs/instructions/phase4/reviews/M28-02a-review-checklist.md` |
| `M28-02b` | **1.2.0**（2026-09-06） | 指示書 M28-02b: ゲーム更新の影響コンボを見せる画面 | `docs/instructions/phase4/M28-02b-game-update-impact-screen.md` |
| `M28-02b-review-checklist` | **1.0.0** | M28-02b レビューチェックリスト: ゲーム更新の影響コンボを見せる画面 | `docs/instructions/phase4/reviews/M28-02b-review-checklist.md` |
| `M28-02c` | **1.0.0**（2026-09-06） | 指示書 M28-02c: `FR702` のバックエンド追補 ＋ 影響コンボ画面の実装 | `docs/instructions/phase4/M28-02c-game-update-backend-remainder.md` |
| `M28-02c-review-checklist` | **1.0.0** | M28-02c レビューチェックリスト: `FR702` のバックエンド追補 ＋ 影響コンボ画面の実装 | `docs/instructions/phase4/reviews/M28-02c-review-checklist.md` |
| `M28-03` | **1.0.0**（2026-09-05） | 指示書 M28-03: ツールチェーンと依存の版上げ | `docs/instructions/phase4/M28-03-toolchain-and-dependency-bump.md` |
| `M28-03-review-checklist` | **1.0.0** | M28-03 レビューチェックリスト: ツールチェーンと依存の版上げ | `docs/instructions/phase4/reviews/M28-03-review-checklist.md` |
| `M28-04` | **1.2.0**（2026-09-06） | 指示書 M28-04: `move_code` / `command` / `startup_basis` の是正（guile 3 件） | `docs/instructions/phase4/M28-04-move-code-and-command-corrections.md` |
| `M28-04-review-checklist` | **1.0.1** | M28-04 レビューチェックリスト: `move_code` / `command` の是正 ＋ `startup` / `total` の 6 行 | `docs/instructions/phase4/reviews/M28-04-review-checklist.md` |
| `M28-05` | **1.0.0**（2026-09-06） | 指示書 M28-05: terry `quick_burn_light` の `move_code` 是正 | `docs/instructions/phase4/M28-05-terry-quick-burn-code-fix.md` |
| `M28-05-review-checklist` | **1.0.0** | M28-05 レビューチェックリスト: terry `quick_burn_light` の `move_code` 是正 | `docs/instructions/phase4/reviews/M28-05-review-checklist.md` |
| `M29-01` | **1.0.0**（2026-09-06） | 指示書 M29-01: 語彙・ラベルの統一（★内訳の実査から始める） | `docs/instructions/phase4/M29-01-vocabulary-and-labels.md` |
| `M29-01-review-checklist` | **1.0.0** | M29-01 レビューチェックリスト: 用語・ラベルの統一 | `docs/instructions/phase4/reviews/M29-01-review-checklist.md` |
| `M29-02` | **1.1.0**（2026-09-06） | 指示書 M29-02: 入出力（CSV ／ バックアップ・復元 ／ 下書きの往復） | `docs/instructions/phase4/M29-02-io-csv-backup-draft.md` |
| `M29-02-review-checklist` | **1.0.0** | M29-02 レビューチェックリスト: 入出力（CSV・バックアップ・下書き） | `docs/instructions/phase4/reviews/M29-02-review-checklist.md` |
| `M3-OVERVIEW` | 1.0.2 | M3 サブマイルストーン マップ | `docs/instructions/phase1/M3-overview.md` |
| `M3-TO-M4-HANDOVER` | 1.1.0 | 引き継ぎ: M3 → M4(設計担当 Claude セッション間) | `docs/handover/phase1/m3-to-m4-handover.md` |
| `M30-01` | **1.2.0**（2026-09-08） | 指示書 M30-01: 仮想コントローラの技の出し分け（何を出すか） | `docs/instructions/phase4/M30-01-controller-move-surfacing.md` |
| `M30-01-completion-report` | **1.3.0**（2026-09-08） | M30-01 完了報告: 仮想コントローラの技の出し分け（何を出すか） | `docs/progress/phase4/M30-01-completion-report.md` |
| `m30-01-review` | — | M30-01 レビュー報告書 | `docs/progress/phase4/m30-01-review.md` |
| `M30-01-review-checklist` | **1.0.0** | M30-01 レビューチェックリスト: 仮想コントローラの技の出し分け（何を出すか） | `docs/instructions/phase4/reviews/M30-01-review-checklist.md` |
| `M30-02` | **1.0.0**（2026-09-06） | 指示書 M30-02: 仮想コントローラの技の選び方と見た目（強度・変種 ＋ ボタン名・配置） | `docs/instructions/phase4/M30-02-controller-selection-and-labels.md` |
| `M30-02-completion-report` | **2.0.0**（2026-09-09） | M30-02 完了報告: 仮想コントローラの技の選び方と見た目（強度・変種 ＋ ボタン名・配置） | `docs/progress/phase4/M30-02-completion-report.md` |
| `M30-02-review` | 1.0.0（2026-09-09） | M30-02 レビュー報告書 | `docs/progress/phase4/m30-02-review.md` |
| `M30-02-REVIEW-CHECKLIST` | **1.0.0** | M30-02 レビューチェックリスト（仮想コントローラの技の選び方と見た目） | `docs/instructions/phase4/reviews/M30-02-review-checklist.md` |
| `M30-03` | **1.0.0**（2026-09-08） | 指示書 M30-03: 必殺技ファミリーの導き方を「`code` のどこかにある強度語」へ広げる | `docs/instructions/phase4/M30-03-special-family-code-anywhere.md` |
| `M30-03-REVIEW-CHECKLIST` | **1.0.0** | M30-03 レビューチェックリスト（必殺技ファミリーの導き方を「`code` のどこかにある強度語」へ広げる） | `docs/instructions/phase4/reviews/M30-03-review-checklist.md` |
| `M30-04` | **1.1.0**（2026-09-10） | 指示書 M30-04: 必殺技ファミリー行の派生変種を末尾へ回す（`special-family-derived-variants-crowd-the-row`） | `docs/instructions/phase4/M30-04-derived-variants-to-row-end.md` |
| `M30-04-REVIEW-CHECKLIST` | **1.0.0** | M30-04 レビューチェックリスト（ファミリー行の派生変種を末尾へ回す） | `docs/instructions/phase4/reviews/M30-04-review-checklist.md` |
| `M30-05` | **1.1.0**（2026-09-12） | 指示書 M30-05: ファミリー行の表示名に残る強度語を落とす（`special-family-label-keeps-strength-word`） | `docs/instructions/phase4/M30-05-family-label-strength-word.md` |
| `M30-05-REVIEW-CHECKLIST` | **1.0.0**（2026-09-12） | M30-05 レビューチェックリスト（ファミリー行の表示名に残る強度語） | `docs/instructions/phase4/reviews/M30-05-review-checklist.md` |
| `M30-06` | **1.0.0**（2026-09-12） | 指示書 M30-06: ファミリー行の代表名が 1 メンバーの名前になっている（cammy 4 行） | `docs/instructions/phase4/M30-06-family-label-representative-name.md` |
| `M30-06-REVIEW-CHECKLIST` | **1.0.0**（2026-09-12） | M30-06 レビューチェックリスト（ファミリー行の代表名が 1 メンバーの名前になっている） | `docs/instructions/phase4/reviews/M30-06-review-checklist.md` |
| `M30-07` | **1.0.1**（2026-09-12） | 指示書 M30-07: 【ジャスト】版の `move_code` を接尾形へ揃える（ガイル 3 ファミリー） | `docs/instructions/phase4/M30-07-perfect-variant-code-suffix.md` |
| `M30-07-REVIEW-CHECKLIST` | **1.0.1**（2026-09-12） | M30-07 レビューチェックリスト（【ジャスト】版の `move_code` を接尾形へ揃える） | `docs/instructions/phase4/reviews/M30-07-review-checklist.md` |
| `M30-overview` | **1.12.0**（2026-09-12） | M30-overview: 仮想コントローラ（`α②` 画面品質） | `docs/instructions/phase4/M30-overview.md` |
| `M31-01` | **1.0.0**（2026-09-07） | 指示書 M31-01: セットプレイ ＋ 確定反撃 ＋ 起き攻めの連動（`materialize` の穴を含む） | `docs/instructions/phase4/M31-01-setplay-punish-and-oki.md` |
| `M31-01-review-checklist` | **1.0.0** | M31-01 レビューチェックリスト: セットプレイ ＋ 確定反撃 ＋ 起き攻めの連動 | `docs/instructions/phase4/reviews/M31-01-review-checklist.md` |
| `M31-02` | **1.1.0**（2026-09-08） | 指示書 M31-02: 共通画面部品 — キャラ選択の入力挙動 | `docs/instructions/phase4/M31-02-shared-character-picker.md` |
| `M31-02-review-checklist` | **1.1.0**（2026-09-08） | M31-02 レビューチェックリスト: 共通画面部品 — キャラ選択の入力挙動 | `docs/instructions/phase4/reviews/M31-02-review-checklist.md` |
| `M31-03` | **1.1.0**（2026-09-09） | 指示書 M31-03: 一覧の列の並び ＋ 詳細への行内リンクの位置 | `docs/instructions/phase4/M31-03-combo-list-columns-and-row-link.md` |
| `M31-03-REVIEW-CHECKLIST` | **1.0.0** | M31-03 レビューチェックリスト（一覧の列の並び ＋ 詳細への行内リンクの位置） | `docs/instructions/phase4/reviews/M31-03-review-checklist.md` |
| `M31-04` | **1.0.0**（2026-09-08） | 指示書 M31-04: 確定反撃でドライブリバーサルを扱う（`SM-098`） | `docs/instructions/phase4/M31-04-drive-reversal-punish.md` |
| `M31-04-REVIEW-CHECKLIST` | **1.0.0** | M31-04 レビューチェックリスト（確定反撃でドライブリバーサルを扱う） | `docs/instructions/phase4/reviews/M31-04-review-checklist.md` |
| `M31-05` | **1.3.0**（2026-09-10） | 指示書 M31-05: 各キャラの設置系 `custom_states` を足す（`P4M-023`） | `docs/instructions/phase4/M31-05-custom-states-placement-expansion.md` |
| `M31-05-REVIEW-CHECKLIST` | **1.1.0**（2026-09-10） | M31-05 レビューチェックリスト（各キャラの設置系 `custom_states` を足す） | `docs/instructions/phase4/reviews/M31-05-review-checklist.md` |
| `M31-06` | **1.2.0**（2026-09-12） | 指示書 M31-06: `setup_only` の技をコンボの入力面から外す経路を作る（`P4M-005` のフェーズ4 分） | `docs/instructions/phase4/M31-06-setup-only-input-exclusion.md` |
| `M31-06-REVIEW-CHECKLIST` | **1.0.0**（2026-09-12） | M31-06 レビューチェックリスト（`setup_only` を入力面 2 面から外す） | `docs/instructions/phase4/reviews/M31-06-review-checklist.md` |
| `M31-RESEARCH-01` | **1.0.0**（2026-09-09） | RESEARCH 指示書 M31-RESEARCH-01: `moves.setup_only` は何を出し分ける列か（`P4M-005`） | `docs/instructions/phase4/M31-RESEARCH-01-setup-only-flag.md` |
| `M32-01` | **1.1.1**（2026-09-12） | 指示書 M32-01: 操作説明書の器と `README` の整理（`B4` の構造 ＋ `B6`） | `docs/instructions/phase4/M32-01-usermanual-shell-and-readme.md` |
| `M32-01-REVIEW-CHECKLIST` | **1.0.0**（2026-09-12） | M32-01 レビューチェックリスト（操作説明書の器と `README` の整理） | `docs/instructions/phase4/reviews/M32-01-review-checklist.md` |
| `M32-02` | **1.2.0**（2026-09-12） | 指示書 M32-02: 操作説明書の本文（`B4` の中身）＋ UI の粗の記録 | `docs/instructions/phase4/M32-02-usermanual-body.md` |
| `M32-02-REVIEW-CHECKLIST` | **1.0.0**（2026-09-12） | M32-02 レビューチェックリスト（操作説明書の本文 ＋ UI の粗の記録） | `docs/instructions/phase4/reviews/M32-02-review-checklist.md` |
| `M32-03` | **1.3.0**（2026-09-15） | 指示書 M32-03: 操作説明書を `M37` の着地へ追随させる（改稿 ＋ 撮影の置き場の点検） | `docs/instructions/phase4/M32-03-usermanual-revision-after-m37.md` |
| `M32-03-REVIEW-CHECKLIST` | **1.3.0**（2026-09-15） | M32-03 レビューチェックリスト（操作説明書を `M37` の着地へ追随させる） | `docs/instructions/phase4/reviews/M32-03-review-checklist.md` |
| `M33-01` | **1.1.0**（2026-09-13） | 指示書 M33-01: 凍結と実測（**統合の前に、消してよいものを数え切る**） | `docs/instructions/phase4/M33-01-freeze-and-survey.md` |
| `M33-01-REVIEW-CHECKLIST` | **1.0.0**（2026-09-13） | M33-01 レビューチェックリスト（凍結と実測） | `docs/instructions/phase4/reviews/M33-01-review-checklist.md` |
| `M33-02` | **1.2.0**（2026-09-19） | 指示書 M33-02: 9 群の生成と同一性の検証 | `docs/instructions/phase4/M33-02-generate-and-verify-groups.md` |
| `M33-02-REVIEW-CHECKLIST` | **1.0.0**（2026-09-13） | M33-02 レビューチェックリスト（9 群の生成と同一性の検証） | `docs/instructions/phase4/reviews/M33-02-review-checklist.md` |
| `M33-03` | **1.0.0**（2026-09-19） | 指示書 M33-03: ガードと資料の作り直し（歴史テスト ／ golden ／ 失効参照 ／ 移行手順） | `docs/instructions/phase4/M33-03-guards-docs-and-migration-path.md` |
| `M33-03-REVIEW-CHECKLIST` | **1.0.0**（2026-09-19） | M33-03 レビューチェックリスト（ガードと資料の作り直し） | `docs/instructions/phase4/reviews/M33-03-review-checklist.md` |
| `M34-01` | **1.0.0**（2026-09-09） | 指示書 M34-01: 実査と移植と OS 分離（**Linux のビルドを壊さずに Windows 用の足場を置く**） | `docs/instructions/phase4/M34-01-desktop-port-and-os-split.md` |
| `M34-02` | **1.0.0**（2026-09-09） | 指示書 M34-02: 常駐ランチャと黒窓の除去（**消す前に、見えなくなるものを塞ぐ**） | `docs/instructions/phase4/M34-02-tray-residency-and-no-console.md` |
| `M34-02-REVIEW-CHECKLIST` | **1.0.0** | M34-02 レビューチェックリスト（常駐ランチャと黒窓の除去） | `docs/instructions/phase4/reviews/M34-02-review-checklist.md` |
| `M34-OVERVIEW` | **1.6.0**（2026-09-12） | M34-overview: Windows での起動・常駐方式（**黒いコンソール窓を出さない**） | `docs/instructions/phase4/M34-overview.md` |
| `M35-01` | **1.0.0**（2026-09-08） | 指示書 M35-01: タグまわりの是正 3 件（**公開前**） | `docs/instructions/phase4/M35-01-tag-fixes.md` |
| `M35-01-REVIEW-CHECKLIST` | **1.0.0** | M35-01 レビューチェックリスト（タグまわりの是正 3 件） | `docs/instructions/phase4/reviews/M35-01-review-checklist.md` |
| `M35-02` | **1.0.0**（2026-09-09） | 指示書 M35-02: `ryu` の `axe_kick_2` → `axe_kick`（**入力できない技を 1 件直す**） | `docs/instructions/phase4/M35-02-ryu-axe-kick-code-fix.md` |
| `M35-02-REVIEW-CHECKLIST` | **1.0.0** | M35-02 レビューチェックリスト（`ryu` の `axe_kick_2` → `axe_kick`） | `docs/instructions/phase4/reviews/M35-02-review-checklist.md` |
| `M35-03` | **1.0.0**（2026-09-10） | 指示書 M35-03: ラッシュ版 4 件の `original_move_code` の誤りを直す（`rush-original-move-code-typo`） | `docs/instructions/phase4/M35-03-rush-original-move-code-typo.md` |
| `M35-03-REVIEW-CHECKLIST` | **1.0.0** | M35-03 レビューチェックリスト（ラッシュ版 4 件の `original_move_code`） | `docs/instructions/phase4/reviews/M35-03-review-checklist.md` |
| `M35-OVERVIEW` | **1.5.0**（2026-09-11） | M35-overview: 公開前の是正束（**タグまわり ＋ データ 1 件**） | `docs/instructions/phase4/M35-overview.md` |
| `M36-01` | **1.3.0**（2026-09-15） | 指示書 M36-01: 配布アーカイブの組み立てとチェックサム（射程 1 ＋ 2） | `docs/instructions/phase4/M36-01-release-archive-and-checksums.md` |
| `M36-01-REVIEW-CHECKLIST` | **1.3.0**（2026-09-15） | M36-01 レビューチェックリスト（配布アーカイブの組み立てとチェックサム） | `docs/instructions/phase4/reviews/M36-01-review-checklist.md` |
| `M36-02` | **1.1.0**（2026-09-19） | 指示書 M36-02: リリースの門と来歴（attestation ／ SBOM ／ タグ署名 ／ CI からのリリース） | `docs/instructions/phase4/M36-02-release-provenance-and-gate.md` |
| `M36-02-REVIEW-CHECKLIST` | **1.1.0**（2026-09-19） | M36-02 レビューチェックリスト（リリースの門と来歴） | `docs/instructions/phase4/reviews/M36-02-review-checklist.md` |
| `M36-OVERVIEW` | **1.6.0**（2026-09-20） | M36 overview — リリースパッケージング（配布物の組み立てと来歴） | `docs/instructions/phase4/M36-overview.md` |
| `M37-01` | **1.0.0**（2026-09-13） | 指示書 M37-01: 始動位置・運び量の 3 方式入力 UI（`A`） | `docs/instructions/phase4/M37-01-carry-distance-three-way-input.md` |
| `M37-01-REVIEW-CHECKLIST` | **1.0.0**（2026-09-13） | M37-01 レビューチェックリスト（始動位置・運び量の 3 方式入力 UI） | `docs/instructions/phase4/reviews/M37-01-review-checklist.md` |
| `M37-02` | **1.0.0**（2026-09-13） | 指示書 M37-02: 仮想コントローラ UI の 10 件（`B04` `B05` `B07`〜`B14`） | `docs/instructions/phase4/M37-02-virtual-controller-vertical.md` |
| `M37-02-REVIEW-CHECKLIST` | **1.0.0**（2026-09-13） | M37-02 レビューチェックリスト（仮想コントローラ UI の 10 件） | `docs/instructions/phase4/reviews/M37-02-review-checklist.md` |
| `M37-03` | **1.0.0**（2026-09-13） | 指示書 M37-03: 一覧・マイコンボ・ゴミ箱の 3 件（`B01` / `B03` / `B15`） | `docs/instructions/phase4/M37-03-list-mycombo-trash-fixes.md` |
| `M37-03-REVIEW-CHECKLIST` | **1.0.0**（2026-09-13） | M37-03 レビューチェックリスト（一覧・マイコンボ・ゴミ箱の 3 件） | `docs/instructions/phase4/reviews/M37-03-review-checklist.md` |
| `M37-04` | **1.0.3**（2026-09-14） | 指示書 M37-04: 確定反撃候補の初段発生（`B02` / `B06`） | `docs/instructions/phase4/M37-04-punish-candidate-first-hit-startup.md` |
| `M37-04-REVIEW-CHECKLIST` | **1.0.3**（2026-09-14） | M37-04 レビューチェックリスト（確定反撃候補の初段発生） | `docs/instructions/phase4/reviews/M37-04-review-checklist.md` |
| `M37-05` | **1.0.0**（2026-09-13） | 指示書 M37-05: 始動位置のマス数の不変条件（`P-60` の決着） | `docs/instructions/phase4/M37-05-position-mass-null-invariant.md` |
| `M37-05-COMPLETION` | — | M37-05 完了報告: 始動位置のマス数の不変条件（`P-60` の決着） | `docs/progress/phase4/M37-05-completion-report.md` |
| `M37-05-REVIEW-CHECKLIST` | **1.0.0**（2026-09-13） | M37-05 レビューチェックリスト（始動位置のマス数の不変条件） | `docs/instructions/phase4/reviews/M37-05-review-checklist.md` |
| `M37-06` | **1.1.0**（2026-09-13） | 指示書 M37-06: modifier の項目確定と表現形式（`B04` / `B05` の未了分） | `docs/instructions/phase4/M37-06-modifier-set-and-display.md` |
| `M37-06-REVIEW-CHECKLIST` | **1.1.0**（2026-09-13） | M37-06 レビューチェックリスト（modifier の項目確定と表現形式） | `docs/instructions/phase4/reviews/M37-06-review-checklist.md` |
| `M37-07` | **1.2.0**（2026-09-14） | 指示書 M37-07: 始動技の持続当てを重複判定キーへ加える | `docs/instructions/phase4/M37-07-starter-meaty-key.md` |
| `M37-07-REVIEW-CHECKLIST` | **1.2.0**（2026-09-14） | M37-07 レビューチェックリスト（始動技の持続当てを重複判定キーへ） | `docs/instructions/phase4/reviews/M37-07-review-checklist.md` |
| `M37-DESIGN-01` | **1.2.0**（2026-09-13） | M37-DESIGN-01: modifier 12 値の棚卸しと「出し方メモ」の被覆調査 | `docs/handover/phase4/M37-DESIGN-01-modifier-and-execution-notes-coverage.md` |
| `M37-OVERVIEW` | **1.14.0**（2026-09-14） | M37 overview — リリース前要望の束（`A` 運び量 UI ＋ `B01`〜`B15`） | `docs/instructions/phase4/M37-overview.md` |
| `M37-RESEARCH-01` | **1.0.0**（2026-09-13） | RESEARCH 指示書 M37-RESEARCH-01: リリース前要望の実査（`A` の配線 ／ `B05` ／ `B06` ／ `B11`） | `docs/instructions/phase4/M37-RESEARCH-01-request-batch-survey.md` |
| `M38-01` | **1.1.0**（2026-09-18） | 指示書 M38-01: 新規登録・編集の必須と値域の是正（矢印 ／ 並び ／ 必須の入れ替え ／ 不問 ／ ヒット種別） | `docs/instructions/phase4/M38-01-combo-editor-required-and-domain.md` |
| `M38-01-REVIEW-CHECKLIST` | **1.1.0**（2026-09-18） | M38-01 レビューチェックリスト（新規登録・編集の必須と値域の是正） | `docs/instructions/phase4/reviews/M38-01-review-checklist.md` |
| `M38-02` | **1.2.0**（2026-09-18） | 指示書 M38-02: 技編集をメニューから外し、「引っ越し取込」を「他から引っ越し」へ改名する | `docs/instructions/phase4/M38-02-moves-grid-hide-and-rename.md` |
| `M38-02-REVIEW-CHECKLIST` | **1.2.0**（2026-09-18） | M38-02 レビューチェックリスト（技編集の導線除去 ＋ 改名） | `docs/instructions/phase4/reviews/M38-02-review-checklist.md` |
| `M38-03` | **1.1.0**（2026-09-18） | 指示書 M38-03: 説明書へ画像を貼り込み、macOS の名前を寄せ、検査を表へ載せる | `docs/instructions/phase4/M38-03-manual-images-and-macos-naming.md` |
| `M38-03-REVIEW-CHECKLIST` | **1.1.0**（2026-09-18） | M38-03 レビューチェックリスト（説明書の画像貼り込み ＋ macOS の名前寄せ ＋ 検査の表載せ） | `docs/instructions/phase4/reviews/M38-03-review-checklist.md` |
| `M38-OVERVIEW` | **1.4.0**（2026-09-19） | M38 overview — 撮影で出たリリース前要望の第 2 束 | `docs/instructions/phase4/M38-overview.md` |
| `M39-01` | **1.1.0**（2026-09-19） | 指示書 M39-01: `startup_basis` の不変条件の是正（新系列への折り込み ＋ CSV 6 行 ＋ 常設ガード） | `docs/instructions/phase4/M39-01-startup-basis-invariant-fix.md` |
| `M39-01-REVIEW-CHECKLIST` | **1.1.0**（2026-09-19） | M39-01 レビューチェックリスト（`startup_basis` の不変条件の是正） | `docs/instructions/phase4/reviews/M39-01-review-checklist.md` |
| `M39-02` | **1.0.0**（2026-09-19） | 指示書 M39-02: ラッシュ版の生成経路が実行時に `D-187` を破る穴を塞ぐ | `docs/instructions/phase4/M39-02-rush-variant-invariant-fix.md` |
| `M39-02-REVIEW-CHECKLIST` | **1.0.0**（2026-09-19） | M39-02 レビューチェックリスト（ラッシュ版の生成経路が実行時に `D-187` を破る穴） | `docs/instructions/phase4/reviews/M39-02-review-checklist.md` |
| `M39-OVERVIEW` | **1.4.0**（2026-09-20） | M39-overview: `startup_basis` の不変条件の是正（**`D-187` の 132 行 ＋ 常設ガード化**） | `docs/instructions/phase4/M39-overview.md` |
| `M4-OVERVIEW` | 1.1.3 | M4 サブマイルストーン マップ | `docs/instructions/phase1/M4-overview.md` |
| `M4-TO-M5-HANDOVER` | 1.0.0 | M4 → M5 Handover: セットプレイ系完了から コンボ比較系開始へ | `docs/handover/phase1/m4-to-m5-handover.md` |
| `M40-01` | **1.1.0**（2026-09-20） | 指示書 M40-01: 帰属と宣言の是正（shadcn/ui の MIT ／ 三層の第三者素材の軸 ／ 残 3 件） | `docs/instructions/phase4/M40-01-attribution-and-declarations.md` |
| `M40-01-REVIEW-CHECKLIST` | **1.1.0**（2026-09-20） | M40-01 レビューチェックリスト（帰属と宣言の是正） | `docs/instructions/phase4/reviews/M40-01-review-checklist.md` |
| `M40-02` | **1.0.0**（2026-09-20） | 指示書 M40-02: 5 ファイルの独立実装への書き換え（**★書き換えるかどうかの判定を含む**） | `docs/instructions/phase4/M40-02-independent-reimplementation.md` |
| `M40-02-REVIEW-CHECKLIST` | **1.0.0**（2026-09-20） | M40-02 レビューチェックリスト（5 ファイルの独立実装への書き換え） | `docs/instructions/phase4/reviews/M40-02-review-checklist.md` |
| `M40-OVERVIEW` | **1.0.0**（2026-09-20） | M40-overview: 公開前の来歴と帰属の是正束（**SCANOSS の結果 ＋ `M26-03` の法務残件**） | `docs/instructions/phase4/M40-overview.md` |
| `M41-RESEARCH-01` | **1.0.1** | 指示書 M41-RESEARCH-01: フェーズ5 の失効確認（followup の開いている行 ＋ アップデート機能と誤検知の現況） | `docs/instructions/M41-RESEARCH-01-staleness-check.md` |
| `M42-01` | 1.0.0 | 指示書 M42-01: 安全網の方式を決める材料（自動バックアップ ／ ロールバック ／ 手動バックアップの 2 ボタン ／ 前方互換の検査） | `docs/instructions/phase5/M42-01-safety-net-decision-material.md` |
| `M42-01-REVIEW` | 1.0.0 | M42-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M42-01-review-checklist.md` |
| `M42-02` | 1.0.0 | 指示書 M42-02: マイグレ前の自動スナップショットと、起動時に失敗したときの案内 | `docs/instructions/phase5/M42-02-pre-migration-snapshot-and-startup-guidance.md` |
| `M42-02-REVIEW` | 1.0.0 | M42-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M42-02-review-checklist.md` |
| `M42-03` | 1.0.4 | 指示書 M42-03: 設定画面の手動バックアップとアプリ内リストア | `docs/instructions/phase5/M42-03-manual-backup-and-in-app-restore.md` |
| `M42-03-REVIEW` | 1.0.4 | M42-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M42-03-review-checklist.md` |
| `M42-04` | 1.0.0 | 指示書 M42-04: `v0.1.0` の DB からの前進を守る検査（前方互換の検査） | `docs/instructions/phase5/M42-04-forward-compat-check-from-v010.md` |
| `M42-04-REVIEW` | 1.0.0 | M42-04 レビューチェックリスト | `docs/instructions/phase5/reviews/M42-04-review-checklist.md` |
| `M42-05` | 1.0.0 | 指示書 M42-05: 説明書の手順（手動バックアップ ・リストア ・起動時の自動スナップショット） | `docs/instructions/phase5/M42-05-usermanual-backup-and-restore.md` |
| `M42-05-REVIEW` | 1.0.0 | M42-05 レビューチェックリスト | `docs/instructions/phase5/reviews/M42-05-review-checklist.md` |
| `M42-06` | 1.0.0 | 指示書 M42-06: バックアップの API を他のサイトからの POST から守る ／ 手動バックアップの連打 | `docs/instructions/phase5/M42-06-backup-api-guard-and-repeat.md` |
| `M42-06-REVIEW` | 1.0.0 | M42-06 レビューチェックリスト | `docs/instructions/phase5/reviews/M42-06-review-checklist.md` |
| `M42-CLOSE-REPORT` | — | M42 クローズ報告（アップデート戦略①——次のリリースの安全網） | `docs/handover/m42-close-report.md` |
| `M42-OVERVIEW` | **2.0.0**（2026-09-27） | M42-overview: アップデート戦略①——次のリリースの安全網 | `docs/instructions/phase5/M42-overview.md` |
| `M43-01` | 1.1.0 | 指示書 M43-01: 利用者向け README への書き直しと開発者向け文書の分離 | `docs/instructions/M43-01-readme-for-users.md` |
| `M43-01-REVIEW` | 1.1.0 | M43-01 レビューチェックリスト | `docs/instructions/reviews/M43-01-review-checklist.md` |
| `M43-02` | 1.0.4 | 指示書 M43-02: 次の公開の準備（README の目玉機能 ／ リリースノート ／ 説明書の暫定方針） | `docs/instructions/M43-02-release-prep-readme-and-manual-note.md` |
| `M43-02-REVIEW` | 1.0.4 | M43-02 レビューチェックリスト | `docs/instructions/reviews/M43-02-review-checklist.md` |
| `M43-03` | 1.0.0 | 指示書 M43-03: データの訂正の束（ダルシムの弾 ／ 豪鬼の前ジャンプ） | `docs/instructions/M43-03-data-fixes-dhalsim-akuma.md` |
| `M43-03-REVIEW` | 1.0.0 | M43-03 レビューチェックリスト | `docs/instructions/reviews/M43-03-review-checklist.md` |
| `M43-04` | 1.0.0 | 指示書 M43-04: 指示書の置き場の仕分け（フェーズ3 ・フェーズ4 をアーカイブへ移す） | `docs/instructions/M43-04-instructions-archive-phase3-phase4.md` |
| `M43-04-REVIEW` | 1.0.0 | M43-04 レビューチェックリスト | `docs/instructions/reviews/M43-04-review-checklist.md` |
| `M43-05` | 1.0.0 | 指示書 M43-05: データの訂正の束②（ターゲットコンボの表記 ／ 空中の技に `j.` ／ キンバリーの疾駆け派生の親 ／ seed の手順） | `docs/instructions/M43-05-data-fixes-batch2-notation.md` |
| `M43-05-REVIEW` | 1.0.0 | M43-05 レビューチェックリスト | `docs/instructions/reviews/M43-05-review-checklist.md` |
| `M43-06` | 1.0.0 | 指示書 M43-06: リリースノートの「変更点」を CI の本文へ入れる入口 | `docs/instructions/M43-06-release-notes-changes-input.md` |
| `M43-06-REVIEW` | 1.0.0 | M43-06 レビューチェックリスト | `docs/instructions/reviews/M43-06-review-checklist.md` |
| `M43-07` | 2.0.0（2026-10-01） | 指示書 M43-07: 適用済みマイグレの固定（10/13 の SF6 追従の前準備） | `docs/instructions/M43-07-applied-migration-freeze.md` |
| `M43-07-REVIEW` | 2.0.0 | M43-07 レビューチェックリスト | `docs/instructions/reviews/M43-07-review-checklist.md` |
| `M43-08` | 1.5.0 | 指示書 M43-08: SF6 の 10/13 の更新への追従——新キャラ アルジュン（ARJUN）の追加 | `docs/instructions/M43-08-sf6-1013-arjun.md` |
| `M43-08-REVIEW` | 1.5.0 | M43-08 レビューチェックリスト | `docs/instructions/reviews/M43-08-review-checklist.md` |
| `M43-09` | 1.0.0 | 指示書 M43-09: ジャストパリィのタブの変換を、ジャストパリィのパニッシュカウンターとして生成する（ダメージは自動で計算しない） | `docs/instructions/M43-09-just-parry-materialize.md` |
| `M43-09-REVIEW` | 1.0.0 | M43-09 レビューチェックリスト | `docs/instructions/reviews/M43-09-review-checklist.md` |
| `M43-10` | 2.0.0 | 指示書 M43-10: 確定反撃の採用を、タブと一致するパニッシュカウンター版だけに限る | `docs/instructions/M43-10-punish-adoption-guard-type.md` |
| `M43-10-REVIEW` | 2.0.0 | M43-10 レビューチェックリスト | `docs/instructions/reviews/M43-10-review-checklist.md` |
| `M43-11` | 1.0.0 | 指示書 M43-11: コンボ登録画面の技の一覧——技の訂正 ・ドラッグでの入れ替え ・補足のボタンの見た目 | `docs/instructions/M43-11-editor-step-list-correct-and-drag.md` |
| `M43-11-REVIEW` | 1.0.0 | M43-11 レビューチェックリスト | `docs/instructions/reviews/M43-11-review-checklist.md` |
| `M43-12` | 1.0.0 | 指示書 M43-12: ヒット種別に「パニッシュカウンター(インパクト、ジャストパリィ反撃)」を足し、確定反撃のタブでインパクト始動の反撃を扱う | `docs/instructions/M43-12-hit-type-drive-impact-just-parry-punish-counter.md` |
| `M43-12-REVIEW` | 1.0.0 | M43-12 レビューチェックリスト | `docs/instructions/reviews/M43-12-review-checklist.md` |
| `M43-13` | 1.0.0 | 指示書 M43-13: 確定反撃サーチからの新規登録で、選んだ始動技（とレーンの移動）をレシピの先頭に固定する | `docs/instructions/M43-13-punish-registration-lock-starter.md` |
| `M43-13-REVIEW` | 1.0.0 | M43-13 レビューチェックリスト | `docs/instructions/reviews/M43-13-review-checklist.md` |
| `M43-14` | 1.0.0 | 指示書 M43-14: 確定反撃サーチから新規登録した後、ツリーの登録した場所へ戻す ／ CSV の取込で始動技を保つ | `docs/instructions/M43-14-punish-registration-return-and-import-starter.md` |
| `M43-14-REVIEW` | 1.0.0 | M43-14 レビューチェックリスト | `docs/instructions/reviews/M43-14-review-checklist.md` |
| `M43-15` | 1.0.0 | 指示書 M43-15: 確定反撃の改善の束——ツリーの照合でレーンを区別する ／ 手動確認レーンの戻りにフォーカス ／ もう一方のタブの PC 版の行を出さない ／ マイリストの空の「② 再利用可能」を消す | `docs/instructions/M43-15-punish-tree-lane-and-screen-fixes.md` |
| `M43-15-REVIEW` | 1.0.0 | M43-15 レビューチェックリスト | `docs/instructions/reviews/M43-15-review-checklist.md` |
| `M43-16` | 1.0.0 | 指示書 M43-16: コンボのダメージの範囲（0〜99999）をサーバ ・CSV の取り込みにも揃える | `docs/instructions/M43-16-combo-damage-range-all-paths.md` |
| `M43-16-REVIEW` | 1.0.0 | M43-16 レビューチェックリスト | `docs/instructions/reviews/M43-16-review-checklist.md` |
| `M43-17` | 1.0.0 | 指示書 M43-17: SF6 の 12/17 のバランス調整を反映する（CSV ・版の印 ・マイグレ） | `docs/instructions/M43-17-sf6-1217-balance-apply.md` |
| `M43-17-REVIEW` | 1.0.0 | M43-17 レビューチェックリスト | `docs/instructions/reviews/M43-17-review-checklist.md` |
| `M43-RESEARCH-01` | 1.0.0 | 指示書 M43-RESEARCH-01: SF6 の 12/17 のバランス調整を、データに効く変更として洗い出す | `docs/instructions/M43-RESEARCH-01-sf6-1217-balance-changes.md` |
| `M44-01` | 1.0.0 | 指示書 M44-01: 画面モックと照合（開発者の画面の不満 `02` / `04`〜`10`） | `docs/instructions/phase5/M44-01-screen-quality-mock.md` |
| `M44-01-REVIEW` | 1.0.0 | M44-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M44-01-review-checklist.md` |
| `M44-02` | 1.0.0 | 指示書 M44-02: コンボ一覧・マイコンボ・比較の表示（見出しの折り返し ／ フィルタ ／ 縦表示の既定 ／ スマホ） | `docs/instructions/phase5/M44-02-list-and-mycombo.md` |
| `M44-02-REVIEW` | 1.0.0 | M44-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M44-02-review-checklist.md` |
| `M44-03` | 1.0.0 | 指示書 M44-03: コンボ登録・編集のタブ構成と選択肢の並び（5 タブ ／ 4 列 ／ スマホ） | `docs/instructions/phase5/M44-03-combo-editor-tabs.md` |
| `M44-03-REVIEW` | 1.0.0 | M44-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M44-03-review-checklist.md` |
| `M44-04` | 1.0.0 | 指示書 M44-04: 仮想コントローラの技ボタンのラベルをプリセットの表記にする | `docs/instructions/phase5/M44-04-virtual-controller-preset-labels.md` |
| `M44-04-REVIEW` | 1.0.0 | M44-04 レビューチェックリスト | `docs/instructions/phase5/reviews/M44-04-review-checklist.md` |
| `M44-05` | 1.0.0 | 指示書 M44-05: 外枠の幅と画面名（表のページは画面いっぱい ／ 画面名を外してナビの現在地で示す ／ マイコンボのヘッダ削除） | `docs/instructions/phase5/M44-05-layout-width-and-page-titles.md` |
| `M44-05-REVIEW` | 1.0.0 | M44-05 レビューチェックリスト | `docs/instructions/phase5/reviews/M44-05-review-checklist.md` |
| `M44-CLOSE-REPORT` | — | M44 クローズ報告（画面品質） | `docs/handover/m44-close-report.md` |
| `M44-OVERVIEW` | **2.0.0**（2026-09-26） | M44-overview: 画面品質——モックから | `docs/instructions/phase5/M44-overview.md` |
| `M45-01` | 1.0.0 | 指示書 M45-01: 起動 ・配線 ・終了（`cmd/tacpendium/main.go` まわりの内部品質） | `docs/instructions/phase5/M45-01-startup-wiring-and-shutdown.md` |
| `M45-01-REVIEW` | 1.0.0 | M45-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M45-01-review-checklist.md` |
| `M45-02` | 1.2.0（2026-10-01） | 指示書 M45-02: テスト基盤 ・CI（E2E が本番の配信を通らない ・型検査 ・`-count=1` ・debug タグ ・ポート ・flaky） | `docs/instructions/phase5/M45-02-test-infra-and-ci.md` |
| `M45-02-REVIEW` | 1.2.0 | M45-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M45-02-review-checklist.md` |
| `M45-03` | 1.0.0 | 指示書 M45-03: コンボの保存と検証（重複キー ・更新の経路 ・`DES-006` との食い違い ・書き出しの上限） | `docs/instructions/phase5/M45-03-combo-save-and-validation.md` |
| `M45-03-REVIEW` | 1.0.0 | M45-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M45-03-review-checklist.md` |
| `M45-04` | 1.0.0 | 指示書 M45-04: 定数の二重持ち（位置の帯 ・修飾のラベル ・zip の名前 ・検証コード ・`dash_forward` ・列挙の個数 ・queryKey） | `docs/instructions/phase5/M45-04-duplicated-constants.md` |
| `M45-04-REVIEW` | 1.0.0 | M45-04 レビューチェックリスト | `docs/instructions/phase5/reviews/M45-04-review-checklist.md` |
| `M45-05` | **1.2.0**（2026-10-07） | 指示書 M45-05: 依存の更新（既知の脆弱性の残り ・版の固定の撤去条件 ・上流が止まった 5 件） | `docs/instructions/phase5/M45-05-dependency-updates.md` |
| `M45-05-REVIEW` | 1.2.0 | M45-05 レビューチェックリスト | `docs/instructions/phase5/reviews/M45-05-review-checklist.md` |
| `M45-CLOSE-REPORT` | — | M45 クローズ報告（内部品質 ・検査 ・設計書の整合） | `docs/handover/m45-close-report.md` |
| `M45-OVERVIEW` | **1.14.0**（2026-10-12） | M45-overview: 内部品質 ・検査 ・設計書の整合 | `docs/instructions/phase5/M45-overview.md` |
| `M45-RESEARCH-01` | 1.0.0 | 指示書 M45-RESEARCH-01: 内部品質 ・検査 ・文書の生きている行の実査 | `docs/instructions/phase5/M45-RESEARCH-01-internal-quality-inventory.md` |
| `M46-02` | 1.0.0 | 指示書 M46-02: 作業の種類ごとの「読むルール」と「回すテスト」の表（テストマップと段） | `docs/instructions/phase5/M46-02-work-map-and-test-stages.md` |
| `M46-02-REVIEW` | 1.0.0 | M46-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M46-02-review-checklist.md` |
| `M46-03` | 1.0.1 | 指示書 M46-03: playbook を作業の種類ごとに分ける（退役の反映 ／ 構造の崩れの是正 ／ 表に設計卓の行） | `docs/instructions/phase5/M46-03-playbook-split-by-work.md` |
| `M46-03-REVIEW` | 1.0.1 | M46-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M46-03-review-checklist.md` |
| `M46-04` | 1.0.0 | 指示書 M46-04: 教訓の蒸留版（retrospective-digest）を作業の種類で分ける | `docs/instructions/phase5/M46-04-retrospective-digest-by-work.md` |
| `M46-04-REVIEW` | 1.0.0 | M46-04 レビューチェックリスト | `docs/instructions/phase5/reviews/M46-04-review-checklist.md` |
| `M46-CLOSE-REPORT` | — | M46 クローズ報告（開発プロセスの作業別分冊化とテストマップ） | `docs/handover/m46-close-report.md` |
| `M46-OVERVIEW` | **2.0.0**（2026-09-26） | M46-overview: 開発プロセスの作業別分冊化とテストマップ | `docs/instructions/phase5/M46-overview.md` |
| `M46-RESEARCH-01` | 1.0.0 | 指示書 M46-RESEARCH-01: 規約と作業の種類の対応 ／ テストと変更の対応の実測 | `docs/instructions/phase5/M46-RESEARCH-01-rules-and-test-map.md` |
| `M47-01` | 1.0.0 | 指示書 M47-01: セットプレイ自動提案の条件パネルのモック（A1「最小持続」「最大持続」ほか） | `docs/instructions/phase5/M47-01-condition-panel-mock.md` |
| `M47-01-REVIEW` | 1.0.0 | M47-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M47-01-review-checklist.md` |
| `M47-02` | 1.0.0 | 指示書 M47-02: セットプレイ自動提案の条件パネルの分かりやすさ（A1 ・ H ほか） | `docs/instructions/phase5/M47-02-condition-panel-clarity.md` |
| `M47-02-REVIEW` | 1.0.0 | M47-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M47-02-review-checklist.md` |
| `M47-03` | 1.0.0 | 指示書 M47-03: セットプレイ自動提案の計算の中断と警告（A2 ・A3 ・合成の上限の打ち切り表示 ・取り消しを 500 で記録しない） | `docs/instructions/phase5/M47-03-suggestion-cancel-and-warning.md` |
| `M47-03-REVIEW` | 1.0.0 | M47-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M47-03-review-checklist.md` |
| `M47-04` | 1.0.1 | 指示書 M47-04: 新しい提案の形——繋ぎだけのレシピ（A4）と安全飛び（A5・C） | `docs/instructions/phase5/M47-04-filler-only-and-safe-jump.md` |
| `M47-04-REVIEW` | 1.0.0 | M47-04 レビューチェックリスト | `docs/instructions/phase5/reviews/M47-04-review-checklist.md` |
| `M47-05` | 1.0.0 | 指示書 M47-05: セットプレイ自動提案の絞り込みとデータ（B 接近 ／ J 持続当てのガード時 ／ G 連打キャンセル ・重複 ／ D `air_throw` の印 ／ キャラ固有の接近技） | `docs/instructions/phase5/M47-05-suggestion-filters-and-data.md` |
| `M47-05-REVIEW` | 1.0.0 | M47-05 レビューチェックリスト | `docs/instructions/phase5/reviews/M47-05-review-checklist.md` |
| `M47-CLOSE-REPORT` | — | M47 クローズ報告（セットプレイ自動提案の改善） | `docs/handover/m47-close-report.md` |
| `M47-OVERVIEW` | **2.0.0**（2026-09-28） | M47-overview: セットプレイ自動提案の改善 | `docs/instructions/phase5/M47-overview.md` |
| `M47-RESEARCH-01` | 1.2.0 | 指示書 M47-RESEARCH-01: セットプレイ自動提案の仕組みと実データの事実 | `docs/instructions/phase5/M47-RESEARCH-01-setplay-suggestion-facts.md` |
| `M48-01` | 1.0.0 | 指示書 M48-01: 事実の調査と今の画面の撮影（画面の分かりやすさ・見てから決める行） | `docs/instructions/phase5/M48-01-facts-and-screens.md` |
| `M48-01-REVIEW` | 1.0.0 | M48-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M48-01-review-checklist.md` |
| `M48-02` | 1.0.0 | 指示書 M48-02: コンボの画面の文言と配置（画面の分かりやすさ） | `docs/instructions/phase5/M48-02-combo-screens-wording-and-layout.md` |
| `M48-02-REVIEW` | 1.0.0 | M48-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M48-02-review-checklist.md` |
| `M48-03` | 1.0.0 | 指示書 M48-03: 確定反撃・ゲーム更新・取込・ゴミ箱の分かりやすさ（画面の分かりやすさ） | `docs/instructions/phase5/M48-03-punish-gameupdate-import-trash.md` |
| `M48-03-REVIEW` | 1.0.0 | M48-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M48-03-review-checklist.md` |
| `M48-04` | 1.0.0 | 指示書 M48-04: 設定画面の整理（プリセット管理のボタン ／ ログファイルのパスを絶対パスに ／ バージョンとログのパスを先頭へ ／「初回ガイドを見る」を消す） | `docs/instructions/phase5/M48-04-settings-screen-tidy.md` |
| `M48-04-REVIEW` | 1.0.0 | M48-04 レビューチェックリスト | `docs/instructions/phase5/reviews/M48-04-review-checklist.md` |
| `M48-05` | 1.0.2 | 指示書 M48-05: 選んだ利用者をサーバのセッションに持つ（複数タブで選び直さない） | `docs/instructions/phase5/M48-05-user-select-server-session.md` |
| `M48-05-REVIEW` | 1.0.1 | M48-05 レビューチェックリスト | `docs/instructions/phase5/reviews/M48-05-review-checklist.md` |
| `M48-06` | 1.0.0 | 指示書 M48-06: 仮想コントローラのボタンでプリセットの表記が出ない技（調査 ＋ 修正） | `docs/instructions/phase5/M48-06-vc-preset-label-missing.md` |
| `M48-06-REVIEW` | 1.0.0 | M48-06 レビューチェックリスト | `docs/instructions/phase5/reviews/M48-06-review-checklist.md` |
| `M48-07` | 1.0.0 | 指示書 M48-07: 画面の小さな直し（確定反撃の画面の幅 ／ キャラの検索を先頭一致に ／ スマホで通常技タブの方向パッドを隠す） | `docs/instructions/phase5/M48-07-small-screen-fixes.md` |
| `M48-07-REVIEW` | 1.0.0 | M48-07 レビューチェックリスト | `docs/instructions/phase5/reviews/M48-07-review-checklist.md` |
| `M48-08` | 1.0.0 | 指示書 M48-08: プリセットの表記を派生技にも付け、被ったら優先の 1 つだけ残す（＋ 確定反撃の画面にも表記を添える） | `docs/instructions/phase5/M48-08-preset-alias-derived-and-priority.md` |
| `M48-08-REVIEW` | 1.0.0 | M48-08 レビューチェックリスト | `docs/instructions/phase5/reviews/M48-08-review-checklist.md` |
| `M48-CLOSE-REPORT` | — | M48 クローズ報告（画面の分かりやすさ） | `docs/handover/m48-close-report.md` |
| `M48-OVERVIEW` | **2.0.0**（2026-09-29） | M48-overview: 画面の分かりやすさ（説明書が肩代わりしている箇所） | `docs/instructions/phase5/M48-overview.md` |
| `M48-RESEARCH-01` | 1.0.0 | 指示書 M48-RESEARCH-01: 組み込みプリセットに行が無い技の原因の全数 | `docs/instructions/phase5/M48-RESEARCH-01-preset-alias-missing-rows.md` |
| `M49-01` | 1.0.0 | 指示書 M49-01: 版の正本（ビルド時にタグから版を埋め込む） | `docs/instructions/phase5/M49-01-version-single-source.md` |
| `M49-01-REVIEW` | 1.0.0 | M49-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M49-01-review-checklist.md` |
| `M49-02` | 1.0.0 | 指示書 M49-02: 更新通知（新しい版が出たことを知らせ、公式のリリースのページへ案内する） | `docs/instructions/phase5/M49-02-update-notification.md` |
| `M49-02-REVIEW` | 1.0.0 | M49-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M49-02-review-checklist.md` |
| `M49-03` | 1.0.0 | 指示書 M49-03: 更新通知に「目玉の一言」を出す | `docs/instructions/phase5/M49-03-update-notice-highlight.md` |
| `M49-03-REVIEW` | 1.0.0 | M49-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M49-03-review-checklist.md` |
| `M49-CLOSE-REPORT` | — | M49 クローズ報告（更新通知＝アップデート戦略②） | `docs/handover/m49-close-report.md` |
| `M49-OVERVIEW` | **0.9.0**（2026-10-20） | M49-overview: 更新通知（アップデート戦略②） | `docs/instructions/phase5/M49-overview.md` |
| `M49-RESEARCH-01` | 1.0.0 | 指示書 M49-RESEARCH-01: 更新通知（アップデート戦略②）の前提の事実 | `docs/instructions/phase5/M49-RESEARCH-01-update-notification-facts.md` |
| `M5-OVERVIEW` | 1.0.1 | M5 マイルストーン全体像(M5-overview): コンボ比較系 | `docs/instructions/phase1/M5-overview.md` |
| `M5-TO-M6-HANDOVER` | 1.0.0 | M5 → M6 引き継ぎ資料(m5-to-m6-handover) | `docs/handover/phase1/m5-to-m6-handover.md` |
| `M50-01` | 1.0.0 | 指示書 M50-01: ダークモードの仕組み——テーマの切り替え ・保存 ・意味の色（トークン）・土台の色 | `docs/instructions/phase5/M50-01-theme-foundation.md` |
| `M50-01-REVIEW` | 1.0.0 | M50-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M50-01-review-checklist.md` |
| `M50-02` | 1.0.0 | 指示書 M50-02: ダークモードの画面の置き換え 1——コンボ（`features/combo` ・`features/mycombo` とそのページ） | `docs/instructions/phase5/M50-02-recolor-combo.md` |
| `M50-02-REVIEW` | 1.0.0 | M50-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M50-02-review-checklist.md` |
| `M50-03` | 1.1.0 | 指示書 M50-03: ダークモードの画面の置き換え 2——確定反撃 ・セットプレイ ・起き攻め ＋ 濃い地の色 | `docs/instructions/phase5/M50-03-recolor-punish-setplay-setup.md` |
| `M50-03-REVIEW` | 1.1.0 | M50-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M50-03-review-checklist.md` |
| `M50-04` | 1.0.0 | 指示書 M50-04: ダークモードの画面の置き換え 3——入力面（ゲームパッド ・キーボード）・プリセット ・タグ | `docs/instructions/phase5/M50-04-recolor-input-tag-preset.md` |
| `M50-04-REVIEW` | 1.0.0 | M50-04 レビューチェックリスト | `docs/instructions/phase5/reviews/M50-04-review-checklist.md` |
| `M50-05` | 1.0.0 | 指示書 M50-05: ダークモードの画面の置き換え 4——設定 ・ウィザード ・認証ほか残りの群と共通の部品 | `docs/instructions/phase5/M50-05-recolor-remaining-and-shared.md` |
| `M50-05-REVIEW` | 1.0.0 | M50-05 レビューチェックリスト | `docs/instructions/phase5/reviews/M50-05-review-checklist.md` |
| `M50-06` | 1.0.0 | 指示書 M50-06: ダークモードのゲートを開ける——配色の切り替えをリリースのビルドに出す ・見張りを全体へ | `docs/instructions/phase5/M50-06-open-theme-gate.md` |
| `M50-06-REVIEW` | 1.0.0 | M50-06 レビューチェックリスト | `docs/instructions/phase5/reviews/M50-06-review-checklist.md` |
| `M50-CLOSE-REPORT` | — | M50 クローズ報告（ダークモード） | `docs/handover/m50-close-report.md` |
| `M50-OVERVIEW` | **1.0.0**（2026-11-07） | M50-overview: ダークモード | `docs/instructions/phase5/M50-overview.md` |
| `M50-RESEARCH-01` | 1.0.0 | 指示書 M50-RESEARCH-01: ダークモードの前の棚卸し（色の指定の出どころ ・テーマの仕組み ・コントラスト） | `docs/instructions/phase5/M50-RESEARCH-01-color-inventory.md` |
| `M51-01` | 1.0.0 | 指示書 M51-01: 言語の仕組み——保存 ・既定 ・フォールバック ・`<html lang>` ・ハードコードの見張り ・エラーのコードから訳文 ・起動時の案内の日英併記 | `docs/instructions/phase5/M51-01-language-foundation.md` |
| `M51-01-REVIEW` | 1.0.0 | M51-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M51-01-review-checklist.md` |
| `M51-02a` | 1.0.0 | 指示書 M51-02a: 日本語のハードコードを直す①——エディタ系 ＋ 共通部品 | `docs/instructions/phase5/M51-02a-hardcode-editors-and-shared-parts.md` |
| `M51-02a-REVIEW` | 1.0.0 | M51-02a レビューチェックリスト | `docs/instructions/phase5/reviews/M51-02a-review-checklist.md` |
| `M51-02b` | 1.0.0 | 指示書 M51-02b: 日本語のハードコードを直す②——確定反撃 ・取込 ・書き出し | `docs/instructions/phase5/M51-02b-hardcode-punish-intake-export.md` |
| `M51-02b-REVIEW` | 1.0.0 | M51-02b レビューチェックリスト | `docs/instructions/phase5/reviews/M51-02b-review-checklist.md` |
| `M51-02c` | 1.0.0 | 指示書 M51-02c: 日本語のハードコードを直す③——残りの画面 ・共通ヘッダ ・言語の切り替え ・ウィザード ・組み込みプリセットの名前 | `docs/instructions/phase5/M51-02c-hardcode-rest-header-wizard.md` |
| `M51-02c-REVIEW` | 1.0.0 | M51-02c レビューチェックリスト | `docs/instructions/phase5/reviews/M51-02c-review-checklist.md` |
| `M51-03` | 1.0.0 | 指示書 M51-03: 中国語（簡体 ・繁体）・韓国語に対応する | `docs/instructions/phase5/M51-03-add-chinese-korean.md` |
| `M51-03-REVIEW` | 1.0.0 | M51-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M51-03-review-checklist.md` |
| `M51-CLOSE-REPORT` | — | M51 クローズ報告（他言語対応） | `docs/handover/m51-close-report.md` |
| `M51-OVERVIEW` | **1.0.0**（2026-11-10） | M51-overview: 他言語対応（日本語のハードコードをなくす ／ 中国語〔簡体 ・繁体〕・韓国語に対応する） | `docs/instructions/phase5/M51-overview.md` |
| `M51-RESEARCH-01` | 1.0.0 | 指示書 M51-RESEARCH-01: 他言語対応の前の棚卸し（日本語のハードコード ・言語の仕組み ・データの名前 ・CJK の表示） | `docs/instructions/phase5/M51-RESEARCH-01-i18n-inventory.md` |
| `M52-01` | 1.0.0 | 指示書 M52-01: コード内の設計書の識別子の参照を検査する（分割の安全網） | `docs/instructions/phase5/M52-01-code-doc-id-ref-check.md` |
| `M52-01-REVIEW` | 1.0.0 | M52-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-01-review-checklist.md` |
| `M52-02` | 1.0.0 | 指示書 M52-02: 分割の前の安全網（`comboio` の取込 ・`UpdateWithKeyChange` のテストを厚くする） | `docs/instructions/phase5/M52-02-safety-net-tests.md` |
| `M52-02-REVIEW` | 1.0.0 | M52-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-02-review-checklist.md` |
| `M52-03` | 1.0.0 | 指示書 M52-03: Go の波 1——`service/combo` の 3 関数を分ける（`UpdateWithKeyChange` ・`Materialize` ・`UpdateMetadata`） | `docs/instructions/phase5/M52-03-split-service-combo.md` |
| `M52-03-REVIEW` | 1.0.0 | M52-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-03-review-checklist.md` |
| `M52-04` | 1.0.0 | 指示書 M52-04: 波の後の是正 1——`service/combo` のエラーの経路（PUT の読み直し ・`Materialize` の Rollback） | `docs/instructions/phase5/M52-04-combo-error-path-fixes.md` |
| `M52-04-REVIEW` | 1.0.0 | M52-04 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-04-review-checklist.md` |
| `M52-05` | 1.0.0 | 指示書 M52-05: 波の後の是正 2——取込の確定で、setup CSV の検証をコンボの作成より先にする | `docs/instructions/phase5/M52-05-import-commit-order.md` |
| `M52-05-REVIEW` | 1.0.0 | M52-05 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-05-review-checklist.md` |
| `M52-06` | 1.0.0 | 指示書 M52-06: Go の波 2——取込の `csvcore.decodeRow` を分ける | `docs/instructions/phase5/M52-06-split-csvcore-decoderow.md` |
| `M52-06-REVIEW` | 1.0.0 | M52-06 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-06-review-checklist.md` |
| `M52-07` | 1.0.0 | 指示書 M52-07: Go の波 3——`setplay.SuggestForCombo` を分ける（セットプレイの自動提案） | `docs/instructions/phase5/M52-07-split-setplay-suggestforcombo.md` |
| `M52-07-REVIEW` | 1.0.0 | M52-07 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-07-review-checklist.md` |
| `M52-08` | 1.0.0 | 指示書 M52-08: Go の波 4——`api/setplay.GetSuggestions` を分ける（提案の API のハンドラ） | `docs/instructions/phase5/M52-08-split-api-setplay-getsuggestions.md` |
| `M52-08-REVIEW` | 1.0.0 | M52-08 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-08-review-checklist.md` |
| `M52-09` | 1.0.0 | 指示書 M52-09: Go の波 5——`cmd/tacpendium` の `runOnce` を分ける（起動から停止まで）＋ ミドルウェアの並び順を本物の組み立てで固める | `docs/instructions/phase5/M52-09-split-cmd-runonce.md` |
| `M52-09-REVIEW` | 1.0.0 | M52-09 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-09-review-checklist.md` |
| `M52-10` | 1.0.0 | 指示書 M52-10: 波の後の是正 3——待ち受けと停止の振る舞いを直す（IPv4 だけの先客 ・SIGTERM で処理中を待つ ・空の `TACPENDIUM_PORT`） | `docs/instructions/phase5/M52-10-listen-and-shutdown-fixes.md` |
| `M52-10-REVIEW` | 1.0.0 | M52-10 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-10-review-checklist.md` |
| `M52-11` | 1.0.0 | 指示書 M52-11: Go の波 6——`api/combo` の `(*Handler).List` を分ける | `docs/instructions/phase5/M52-11-split-api-combo-list.md` |
| `M52-11-REVIEW` | 1.0.0 | M52-11 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-11-review-checklist.md` |
| `M52-12` | 1.0.0 | 指示書 M52-12: Go の波 7——`punishfinder` の `(*service).Scan` を分ける | `docs/instructions/phase5/M52-12-split-punishfinder-scan.md` |
| `M52-12-REVIEW` | 1.0.0 | M52-12 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-12-review-checklist.md` |
| `M52-13` | 1.0.0 | 指示書 M52-13: Go の波 8——`config` の `(*service).Update` を分ける | `docs/instructions/phase5/M52-13-split-service-config-update.md` |
| `M52-13-REVIEW` | 1.0.0 | M52-13 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-13-review-checklist.md` |
| `M52-14` | 1.0.0 | 指示書 M52-14: seedgen の波 1——`internal/seedgen` の `resolveCharacter` を分ける | `docs/instructions/phase5/M52-14-split-seedgen-resolvecharacter.md` |
| `M52-14-REVIEW` | 1.0.0 | M52-14 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-14-review-checklist.md` |
| `M52-15` | 1.0.0 | 指示書 M52-15: seedgen の波 2——`cmd/seedgen` の `run` を分ける（CLI の通しのテストを先に） | `docs/instructions/phase5/M52-15-split-cmd-seedgen-run.md` |
| `M52-15-REVIEW` | 1.0.0 | M52-15 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-15-review-checklist.md` |
| `M52-16` | 1.0.0 | 指示書 M52-16: TS の波 1（先導）——`SetplaySuggestionSection.tsx` を分ける ＋ 行のカバレッジの道具 | `docs/instructions/phase5/M52-16-split-setplay-suggestion-section.md` |
| `M52-16-REVIEW` | 1.0.0 | M52-16 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-16-review-checklist.md` |
| `M52-17` | 1.0.0 | 指示書 M52-17: TS の波 2——`ComboEditorBasicFields.tsx` を分ける | `docs/instructions/phase5/M52-17-split-combo-editor-basic-fields.md` |
| `M52-17-REVIEW` | 1.0.0 | M52-17 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-17-review-checklist.md` |
| `M52-18` | 1.0.0 | 指示書 M52-18: TS の波 3——`ComboEditor.tsx` を分ける | `docs/instructions/phase5/M52-18-split-combo-editor.md` |
| `M52-18-REVIEW` | 1.0.0 | M52-18 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-18-review-checklist.md` |
| `M52-19` | 1.0.0 | 指示書 M52-19: TS の波 4——`PhysicalInputProvider.tsx` を分ける | `docs/instructions/phase5/M52-19-split-physical-input-provider.md` |
| `M52-19-REVIEW` | 1.0.0 | M52-19 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-19-review-checklist.md` |
| `M52-20` | 1.0.0 | 指示書 M52-20: TS の波 5——`SetupEditorPage.tsx` を分ける | `docs/instructions/phase5/M52-20-split-setup-editor-page.md` |
| `M52-20-REVIEW` | 1.0.0 | M52-20 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-20-review-checklist.md` |
| `M52-21` | 1.0.0 | 指示書 M52-21: TS の波 6——`PunishTree.tsx` を分ける | `docs/instructions/phase5/M52-21-split-punish-tree.md` |
| `M52-21-REVIEW` | 1.0.0 | M52-21 レビューチェックリスト | `docs/instructions/phase5/reviews/M52-21-review-checklist.md` |
| `M52-CLOSE-REPORT` | — | M52 クローズ報告（長い関数 ・巨大ファイルの分割） | `docs/handover/m52-close-report.md` |
| `M52-OVERVIEW` | **1.0.0**（2026-11-08） | M52-overview: 長い関数 ・巨大ファイルの分割 | `docs/instructions/phase5/M52-overview.md` |
| `M52-RESEARCH-01` | 1.0.0 | 指示書 M52-RESEARCH-01: 長い関数 ・巨大ファイルの分割の前の棚卸し | `docs/instructions/phase5/M52-RESEARCH-01-split-inventory.md` |
| `M52-RESEARCH-02` | 1.0.0 | 指示書 M52-RESEARCH-02: TS の波の前の棚卸し | `docs/instructions/phase5/M52-RESEARCH-02-ts-wave-inventory.md` |
| `M53-01` | 1.0.0 | 指示書 M53-01: CI の検査——脆弱性（govulncheck ・pnpm audit）・秘密情報（betterleaks）・gosec の 1 回の計測 | `docs/instructions/phase5/M53-01-ci-security-scans.md` |
| `M53-01-REVIEW` | 1.0.0 | M53-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M53-01-review-checklist.md` |
| `M53-02` | 1.0.0 | 指示書 M53-02: 通信の入口の防御——Host の許可リスト ・基本のセキュリティヘッダ ・サーバのタイムアウト | `docs/instructions/phase5/M53-02-http-entry-hardening.md` |
| `M53-02-REVIEW` | 1.0.0 | M53-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M53-02-review-checklist.md` |
| `M53-03` | 1.0.0 | 指示書 M53-03: ログインの試行回数の制限 ／ アクセス元の IP を詐称させない | `docs/instructions/phase5/M53-03-login-rate-limit.md` |
| `M53-03-REVIEW` | 1.0.0 | M53-03 レビューチェックリスト | `docs/instructions/phase5/reviews/M53-03-review-checklist.md` |
| `M53-04` | 1.0.0 | 指示書 M53-04: データの置き場の権限——データディレクトリ ・DB ・告知 ・ログ ・スナップショットを本人だけが読める権限にする | `docs/instructions/phase5/M53-04-datadir-permissions.md` |
| `M53-04-REVIEW` | 1.0.0 | M53-04 レビューチェックリスト | `docs/instructions/phase5/reviews/M53-04-review-checklist.md` |
| `M53-05` | 1.2.0 | 指示書 M53-05: pnpm を 10 系へ上げる ／ devContainer のベースのイメージを上げる | `docs/instructions/phase5/M53-05-pnpm-10-and-devcontainer-base.md` |
| `M53-05-REVIEW` | 1.2.0 | M53-05 レビューチェックリスト | `docs/instructions/phase5/reviews/M53-05-review-checklist.md` |
| `M53-06` | 1.0.0 | 指示書 M53-06: Echo v4 → v5 の移行（v4 のサポート終了 2026-12-31 の前に） | `docs/instructions/phase5/M53-06-echo-v5-migration.md` |
| `M53-06-REVIEW` | 1.0.0 | M53-06 レビューチェックリスト | `docs/instructions/phase5/reviews/M53-06-review-checklist.md` |
| `M53-07` | 1.1.0 | 指示書 M53-07: 凍結の解除の後の依存の更新（vite 6.4.5 ・zod の勧告 ・除外の一覧の整理 ・公開リポの Dependabot の棚卸し） | `docs/instructions/phase5/M53-07-dependency-updates-after-unfreeze.md` |
| `M53-07-REVIEW` | 1.1.0 | M53-07 レビューチェックリスト | `docs/instructions/phase5/reviews/M53-07-review-checklist.md` |
| `M53-08` | 1.0.1 | 指示書 M53-08: zod 3 → 4（GHSA-mrhx-c7xc-m3w5 を塞ぐ） | `docs/instructions/phase5/M53-08-zod-3-to-4.md` |
| `M53-08-REVIEW` | 1.0.1 | M53-08 レビューチェックリスト | `docs/instructions/phase5/reviews/M53-08-review-checklist.md` |
| `M53-CLOSE-REPORT` | — | M53 クローズ報告（セキュリティ強化＝脆弱性の検査体制 ＋ アプリ側の防御） | `docs/handover/m53-close-report.md` |
| `M53-OVERVIEW` | **1.0.0**（2026-11-01） | M53-overview: セキュリティ強化（無料の範囲で） | `docs/instructions/phase5/M53-overview.md` |
| `M53-RESEARCH-01` | 1.0.0 | 指示書 M53-RESEARCH-01: 依存ライブラリのサポート期限の棚卸し（Echo v4 の EOL を起点に） | `docs/instructions/phase5/M53-RESEARCH-01-dependency-support-inventory.md` |
| `M54-01` | 1.0.0 | 指示書 M54-01: セットプレイ自動提案の安全飛びを、有利調整から分けて自分のタブにする | `docs/instructions/M54-01-setplay-safe-jump-tab.md` |
| `M54-01-REVIEW` | 1.0.0 | M54-01 レビューチェックリスト | `docs/instructions/reviews/M54-01-review-checklist.md` |
| `M54-02` | 1.0.0 | 指示書 M54-02: `tacpendium-setplay` の画面の改善を本体のセットプレイ自動提案へ取り込む | `docs/instructions/M54-02-import-setplay-twin-ui.md` |
| `M54-02-REVIEW` | 1.0.0 | M54-02 レビューチェックリスト | `docs/instructions/reviews/M54-02-review-checklist.md` |
| `M54-03` | 1.0.0 | 指示書 M54-03: セットプレイ提案の探索に上限側の枝刈りと節数の上限を足す（有利フレームが大きいと終わらない） | `docs/instructions/M54-03-setplay-search-upper-prune.md` |
| `M54-03-REVIEW` | 1.0.0 | M54-03 レビューチェックリスト | `docs/instructions/reviews/M54-03-review-checklist.md` |
| `M54-04` | 1.0.0 | 指示書 M54-04: セットプレイ自動提案に「必殺技のラッシュ版」を足し、ジャンプ攻撃を重ねる技の対象にする | `docs/instructions/M54-04-special-rush-and-jump-attack-targets.md` |
| `M54-04-REVIEW` | 1.0.0 | M54-04 レビューチェックリスト | `docs/instructions/reviews/M54-04-review-checklist.md` |
| `M54-OVERVIEW` | **0.9.0**（2026-11-30） | M54-overview: セットプレイの改善（`tacpendium-setplay` の取り込み ／ 安全飛びの別タブ ／ 消費 ・重ねのバリエーション ／ ジャンプ攻撃 ・構え） | `docs/instructions/M54-overview.md` |
| `M54-RESEARCH-01` | 1.0.0 | 指示書 M54-RESEARCH-01: 本体と `tacpendium-setplay` の比較（画面 ・提案の計算 ・事前計算の作り ・共通にできる境目） | `docs/instructions/M54-RESEARCH-01-setplay-twin-comparison.md` |
| `M54-RESEARCH-02` | 1.0.0 | 指示書 M54-RESEARCH-02: セットプレイの続きの前の棚卸し（消費 ・重ねのバリエーション ・ジャンプ攻撃 ・構えのデータと、再計測の値の一覧の材料） | `docs/instructions/M54-RESEARCH-02-setplay-remaining-data-inventory.md` |
| `M54-RESEARCH-03` | 1.0.0 | 指示書 M54-RESEARCH-03: 派生元の行が無い派生技と、aki ・ダルシムのジャンプ攻撃の全体を 1 行ずつ判別する | `docs/instructions/M54-RESEARCH-03-derived-moves-without-parent.md` |
| `M55-01` | 1.0.0 | 指示書 M55-01: 確定反撃サーチで、相手の技を絞るのを既定にする ＋ ツリーの操作の失敗を画面に出す | `docs/instructions/M55-01-punish-opponent-move-filter.md` |
| `M55-01-REVIEW` | 1.0.0 | M55-01 レビューチェックリスト | `docs/instructions/reviews/M55-01-review-checklist.md` |
| `M55-02` | 1.0.0 | 指示書 M55-02: 技の特徴のデータの受け口——別の表 ・差分 CSV の合わせ込み ・強度への継承 ・各言語の訳 | `docs/instructions/M55-02-move-feature-data.md` |
| `M55-02-REVIEW` | 1.0.0 | M55-02 レビューチェックリスト | `docs/instructions/reviews/M55-02-review-checklist.md` |
| `M55-02a` | 1.0.0 | 指示書 M55-02a: seed の生成器が `character_data/*.csv` の 26 列目（`feature_ja`）を受け取れるようにする | `docs/instructions/M55-02a-seedgen-accept-feature-column.md` |
| `M55-02a-REVIEW` | 1.0.0 | M55-02a レビューチェックリスト | `docs/instructions/reviews/M55-02a-review-checklist.md` |
| `M55-04` | 1.0.0 | 指示書 M55-04: 確定反撃サーチの相手の技の選び場を、種類で選べるようにし、確定反撃の無い技を出さない | `docs/instructions/M55-04-punish-move-filter-by-type.md` |
| `M55-04-REVIEW` | 1.0.0 | M55-04 レビューチェックリスト | `docs/instructions/reviews/M55-04-review-checklist.md` |
| `M55-OVERVIEW` | **0.8.0**（2026-11-13） | M55-overview: 確定反撃の改善 第 2 弾（相手の技のフィルタを既定に ／ 特徴検索） | `docs/instructions/M55-overview.md` |
| `M56-01` | 1.0.0 | 指示書 M56-01: コンボの編集フォームを専用画面から切り離す（振る舞いは変えない） | `docs/instructions/M56-01-detach-combo-editor-from-page.md` |
| `M56-01-REVIEW` | 1.0.0 | M56-01 レビューチェックリスト | `docs/instructions/reviews/M56-01-review-checklist.md` |
| `M56-02` | 1.0.0 | 指示書 M56-02: コンボ一覧の行を開いて、その場で直す | `docs/instructions/M56-02-inline-edit-in-combo-list.md` |
| `M56-02-REVIEW` | 1.0.0 | M56-02 レビューチェックリスト | `docs/instructions/reviews/M56-02-review-checklist.md` |
| `M56-03` | 1.0.0 | 指示書 M56-03: コンボ一覧から、その場の編集と同じ形でコンボを簡易登録する | `docs/instructions/M56-03-quick-register-in-combo-list.md` |
| `M56-03-REVIEW` | 1.0.0 | M56-03 レビューチェックリスト | `docs/instructions/reviews/M56-03-review-checklist.md` |
| `M56-04` | 1.0.0 | 指示書 M56-04: コンボ一覧のページ送り（1 ページの件数をプルダウンで選ぶ ・全件数の表示） | `docs/instructions/M56-04-combo-list-pagination.md` |
| `M56-04-REVIEW` | 1.0.0 | M56-04 レビューチェックリスト | `docs/instructions/reviews/M56-04-review-checklist.md` |
| `M56-05` | 1.0.0 | 指示書 M56-05: コンボ一覧のその場の編集を、最小の項目の形に見直す | `docs/instructions/M56-05-inline-edit-compact-redesign.md` |
| `M56-05-REVIEW` | 1.0.0 | M56-05 レビューチェックリスト | `docs/instructions/reviews/M56-05-review-checklist.md` |
| `M56-06` | 1.0.0 | 指示書 M56-06: その場の編集を縦に短くする——区分をプルダウンに ・技を足す盤をダイアログに | `docs/instructions/M56-06-inline-edit-dropdowns-and-move-dialog.md` |
| `M56-06-REVIEW` | 1.0.0 | M56-06 レビューチェックリスト | `docs/instructions/reviews/M56-06-review-checklist.md` |
| `M56-CLOSE-REPORT` | — | M56 クローズ報告（一覧のインライン編集 ・簡易登録） | `docs/handover/m56-close-report.md` |
| `M56-OVERVIEW` | **1.0.0**（2026-11-18） | M56-overview: 一覧のインライン編集 ・簡易登録 | `docs/instructions/M56-overview.md` |
| `M56-RESEARCH-01` | 1.0.0 | 指示書 M56-RESEARCH-01: 一覧のインライン編集 ・簡易登録の前の棚卸し（一覧 ・編集のフォーム ・離脱ガード ・楽観排他 ・必須の項目） | `docs/instructions/M56-RESEARCH-01-inline-edit-inventory.md` |
| `M57-01` | 1.0.0 | 指示書 M57-01: 書き込みの正しさの是正（CSV の数値の `local_id` ・タグの持ち主 ・無い技 id ・改名 ・別タブの版） | `docs/instructions/phase5/M57-01-write-integrity-fixes.md` |
| `M57-01-REVIEW` | 1.0.0 | M57-01 レビューチェックリスト | `docs/instructions/phase5/reviews/M57-01-review-checklist.md` |
| `M57-02` | 1.0.0 | 指示書 M57-02: 入力の上限（メモ ・ステップ数 ・リンク類 ・修飾の文 ／ 設定の API の値）と、仮の検証コードの番号への差し替え | `docs/instructions/phase5/M57-02-input-limits.md` |
| `M57-02-REVIEW` | 1.0.0 | M57-02 レビューチェックリスト | `docs/instructions/phase5/reviews/M57-02-review-checklist.md` |
| `M57-CLOSE-REPORT` | — | M57 クローズ報告（監査の是正） | `docs/handover/m57-close-report.md` |
| `M57-OVERVIEW` | **1.0.0**（2026-11-15） | M57-overview: 監査の是正（書き込みの正しさ ・入力の上限） | `docs/instructions/phase5/M57-overview.md` |
| `M58-01` | 1.0.0 | 指示書 M58-01: コンボ詳細を、PC は 2 段 ・編集画面と同じ順とまとまりに組み替える | `docs/instructions/M58-01-combo-detail-two-column.md` |
| `M58-01-REVIEW` | 1.0.0 | M58-01 レビューチェックリスト | `docs/instructions/reviews/M58-01-review-checklist.md` |
| `M58-02` | 1.0.0 | 指示書 M58-02: 登録 ・編集画面とセットプレイの編集画面で、ステップの一覧を仮想コントローラの右へ移す（幅 1024 以上で 2 段） | `docs/instructions/M58-02-editor-recipe-two-column.md` |
| `M58-02-REVIEW` | 1.0.0 | M58-02 レビューチェックリスト | `docs/instructions/reviews/M58-02-review-checklist.md` |
| `M58-CLOSE-REPORT` | — | M58 クローズ報告（コンボの画面のテコ入れ） | `docs/handover/m58-close-report.md` |
| `M58-OVERVIEW` | **1.0.0**（2026-11-17） | M58 overview: コンボの画面のテコ入れ（コンボ詳細 ・登録 ・編集の並び） | `docs/instructions/M58-overview.md` |
| `M59-01` | 1.0.0 | 指示書 M59-01: 簡易登録で入れた内容を、［詳細登録］で専用の新規登録画面へ引き継ぐ | `docs/instructions/M59-01-quick-register-carry-to-full-create.md` |
| `M59-01-REVIEW` | 1.0.0 | M59-01 レビューチェックリスト | `docs/instructions/reviews/M59-01-review-checklist.md` |
| `M59-02` | 1.1.0 | 指示書 M59-02: 一覧まわりの小さな直し 3 つ（比較のモーダルのページ送り ・書き出しの取得の失敗 ・一覧の取り直しの失敗の文面） | `docs/instructions/M59-02-list-surroundings-small-fixes.md` |
| `M59-02-REVIEW` | 1.1.0 | M59-02 レビューチェックリスト | `docs/instructions/reviews/M59-02-review-checklist.md` |
| `M59-CLOSE-REPORT` | — | M59 クローズ報告（コンボ一覧 ・登録の続き） | `docs/handover/m59-close-report.md` |
| `M59-OVERVIEW` | **1.0.0**（2026-11-18） | M59 overview: コンボ一覧 ・登録の続き（簡易登録の引き継ぎ ・一覧まわりの小さな直し） | `docs/instructions/M59-overview.md` |
| `M6-OVERVIEW` | 1.0.0 | M6 マイルストーン全体像(M6-overview): 初期体験系 | `docs/instructions/phase1/M6-overview.md` |
| `m6-to-m7-handover` | 1.0.0 | M6 → M7 引き継ぎ事項 | `docs/handover/phase1/m6-to-m7-handover.md` |
| `M60-01` | 1.0.0 | 指示書 M60-01: サーバーに届かないときの入口の表示と、文面 ・表記の統一 | `docs/instructions/M60-01-server-unreachable-entry-and-wording.md` |
| `M60-01-REVIEW` | 1.0.0 | M60-01 レビューチェックリスト | `docs/instructions/reviews/M60-01-review-checklist.md` |
| `M60-CLOSE-REPORT` | — | M60 クローズ報告（サーバーに届かないときの表示） | `docs/handover/m60-close-report.md` |
| `M60-OVERVIEW` | **1.0.0**（2026-11-20） | M60 overview: サーバーに届かないときの表示（入口の繰り返しを止める ・文面と表記を揃える） | `docs/instructions/M60-overview.md` |
| `M61-01` | 1.0.0 | 指示書 M61-01: 設定の画面から利用者を完全に削除する | `docs/instructions/M61-01-user-delete-from-settings.md` |
| `M61-01-REVIEW` | 1.0.0 | M61-01 レビューチェックリスト | `docs/instructions/reviews/M61-01-review-checklist.md` |
| `M61-CLOSE-REPORT` | — | M61 クローズ報告（利用者を消す経路） | `docs/handover/m61-close-report.md` |
| `M61-OVERVIEW` | **1.0.0**（2026-11-29） | M61 overview: 利用者を消す経路（設定の画面からの完全削除） | `docs/instructions/M61-overview.md` |
| `M63-01` | 1.0.0 | 指示書 M63-01: コンボ一覧の表の列の最小の幅を見直し、幅 1280 に収める（今収まっている環境の見た目は変えない） | `docs/instructions/M63-01-combo-table-fit-1280.md` |
| `M63-01-REVIEW` | 1.0.0 | M63-01 レビューチェックリスト | `docs/instructions/reviews/M63-01-review-checklist.md` |
| `M63-CLOSE-REPORT` | — | M63 クローズ報告（コンボ一覧の表を幅 1280 に収める） | `docs/handover/m63-close-report.md` |
| `M63-OVERVIEW` | **1.0.0**（2026-11-30） | M63 overview: コンボ一覧の表を幅 1280 に収める（Linux ・Mac のフォントでのはみ出し） | `docs/instructions/M63-overview.md` |
| `M64-01` | 1.0.0 | 指示書 M64-01: ゴミ箱のコンボのページ送りと、セットプレイの保存の失敗の欄の文面 | `docs/instructions/M64-01-trash-pagination-and-setup-save-message.md` |
| `M64-01-REVIEW` | 1.0.0 | M64-01 レビューチェックリスト | `docs/instructions/reviews/M64-01-review-checklist.md` |
| `M64-CLOSE-REPORT` | — | M64 クローズ報告（小さな直し＝ゴミ箱のコンボのページ送り ・セットプレイの保存の失敗の文面） | `docs/handover/m64-close-report.md` |
| `M64-OVERVIEW` | **1.0.0**（2026-11-29） | M64 overview: 小さな直し（ゴミ箱のコンボのページ送り ・セットプレイの保存の失敗の文面） | `docs/instructions/M64-overview.md` |
| `M65-01` | 1.0.0 | 指示書 M65-01: 小さな直し 2（数値欄の読めない中身 ・セットプレイの名前 ・コンボの上書きの setups ・訳の抜け） | `docs/instructions/M65-01-small-fixes-input-and-api-gaps.md` |
| `M65-01-REVIEW` | 1.0.0 | M65-01 レビューチェックリスト | `docs/instructions/reviews/M65-01-review-checklist.md` |
| `M65-CLOSE-REPORT` | — | M65 クローズ報告（小さな直し 2＝数値欄の読めない中身 ・セットプレイの名前 ・コンボの上書きの setups ・訳の抜け） | `docs/handover/m65-close-report.md` |
| `M65-OVERVIEW` | **1.0.0**（2026-11-30） | M65 overview: 小さな直し 2（入力の穴 ・API の黙った無視 ・訳の抜け） | `docs/instructions/M65-overview.md` |
| `M66-01` | 1.0.0 | 指示書 M66-01: 小さな直し 3（セットプレイの編集の別タブの穴 ・保存の失敗のトースト ・戻り先のフォーカス ・ゲームパッドの切断） | `docs/instructions/M66-01-small-fixes-setup-version-and-focus.md` |
| `M66-01-REVIEW` | 1.0.0 | M66-01 レビューチェックリスト | `docs/instructions/reviews/M66-01-review-checklist.md` |
| `M66-CLOSE-REPORT` | — | M66 クローズ報告（小さな直し 3＝セットプレイの編集の別タブの穴 ・保存の失敗のトースト ・戻り先のフォーカス ・ゲームパッドの切断） | `docs/handover/m66-close-report.md` |
| `M66-OVERVIEW` | **1.0.0**（2026-12-03） | M66 overview: 小さな直し 3（セットプレイの編集の別タブの穴 ・保存の失敗のトースト ・戻り先のフォーカス ・ゲームパッドの切断） | `docs/instructions/M66-overview.md` |
| `M67-01` | 1.0.0 | 指示書 M67-01: プレイヤー比較のスキーマと API（利用者の削除への組み込みを含む） | `docs/instructions/M67-01-player-compare-schema-and-api.md` |
| `M67-01-REVIEW` | 1.0.0 | M67-01 レビューチェックリスト | `docs/instructions/reviews/M67-01-review-checklist.md` |
| `M67-OVERVIEW` | **0.6.0**（2026-12-06） | M67 overview: 他プレイヤー比較（調べるところから） | `docs/instructions/M67-overview.md` |
| `M67-RESEARCH-01` | 1.0.0 | 指示書 M67-RESEARCH-01: 他プレイヤー比較の設計メモと、今のアプリの突き合わせ | `docs/instructions/M67-RESEARCH-01-player-comparison-fit.md` |
| `M68-01` | 1.0.0 | 指示書 M68-01: レシピをクリップボードへコピーする（一覧 ・詳細 ・セットプレイの行） | `docs/instructions/M68-01-recipe-copy-to-clipboard.md` |
| `M68-01-REVIEW` | 1.0.0 | M68-01 レビューチェックリスト | `docs/instructions/reviews/M68-01-review-checklist.md` |
| `M68-CLOSE-REPORT` | — | M68 クローズ報告（レシピをクリップボードへコピーする） | `docs/handover/m68-close-report.md` |
| `M68-OVERVIEW` | **1.0.0**（2026-12-17） | M68 overview: レシピをクリップボードへコピーする | `docs/instructions/M68-overview.md` |
| `M69-01` | 1.0.0 | 指示書 M69-01: 画面の小さな直し 4（「複製」の語 ・セットプレイの編集の取り直しの失敗 ・en の一覧の幅 ・プレイヤー比較の 1 行） | `docs/instructions/M69-01-small-fixes-wording-and-release-gaps.md` |
| `M69-01-REVIEW` | 1.0.0 | M69-01 レビューチェックリスト | `docs/instructions/reviews/M69-01-review-checklist.md` |
| `M69-02` | 1.0.0 | 指示書 M69-02: ジャンプ攻撃を重ねる技にするときの計算（着地の直前で当てる ・汚連携では候補にしない） | `docs/instructions/M69-02-jump-attack-meaty-timing.md` |
| `M69-02-REVIEW` | 1.0.0 | M69-02 レビューチェックリスト | `docs/instructions/reviews/M69-02-review-checklist.md` |
| `M69-CLOSE-REPORT` | — | M69 クローズ報告（リリースの前の直し） | `docs/handover/m69-close-report.md` |
| `M69-OVERVIEW` | **1.0.0**（2026-12-19） | M69 overview: リリースの前の直し（画面の小さな直し 4 ・ジャンプ攻撃の計算） | `docs/instructions/M69-overview.md` |
| `M7-DESIGN-SESSION-HANDOVER` | 1.0.0 | M7 期間 設計セッション継承資料(m7-design-session-handover) | `docs/handover/phase1/m7-design-session-handover.md` |
| `M7-OVERVIEW` | 1.0.1 | M7 マイルストーン全体像(M7-overview): 仕上げ + フェーズ 1 完了 | `docs/instructions/phase1/M7-overview.md` |
| `M7-RESEARCH-01-REPORT` | 1.0.0 | 指示書 M7-RESEARCH-01: shadcn/ui 統一導入の前提調査(自作ラッパー UI コンポーネントの網羅) | `docs/instructions/phase1/M7-RESEARCH-01-shadcn-ui-implementation-check.md` |
| `M7-RESEARCH-01-REPORT` | — | M7-RESEARCH-01 調査結果レポート | `docs/progress/phase2/M7-RESEARCH-01-report.md` |
| `M7-RESEARCH-02-REPORT` | 1.0.0 | 指示書 M7-RESEARCH-02: M1〜M4 レスポンシブばらつき調査(R-1 持ち越し対応) | `docs/instructions/phase1/M7-RESEARCH-02-responsive-variability-check.md` |
| `M7-RESEARCH-02-REPORT` | — | M7-RESEARCH-02 調査結果レポート | `docs/progress/phase2/M7-RESEARCH-02-report.md` |
| `M70-01` | 1.1.0 | 指示書 M70-01: react-router を 7.18.8 へ上げる（`react-router-dom` → `react-router` の一本化） | `docs/instructions/M70-01-react-router-v7.md` |
| `M70-01-REVIEW` | 1.1.0 | M70-01 レビューチェックリスト | `docs/instructions/reviews/M70-01-review-checklist.md` |
| `M70-CLOSE-REPORT` | — | M70 クローズ報告（react-router を 7.18.8 へ上げる） | `docs/handover/m70-close-report.md` |
| `M70-OVERVIEW` | **1.0.0**（2026-12-20） | M70 overview: react-router を 7.18.8 へ上げる | `docs/instructions/M70-overview.md` |
| `m8-to-m9-handover` | 1.2.0 | M8 → M9 引き継ぎ事項 | `docs/handover/phase2/m8-to-m9-handover.md` |
| `M9-TO-M10-HANDOVER` | — | M9 → M10 引き継ぎ（設計担当チャット継続用） | `docs/handover/phase2/m9-to-m10-handover.md` |
| `MIGRATION-LICENSE-REVIEW-20260905` | — | マイグレーション ライセンス割当 レビュー表（2026-09-05） | `docs/progress/phase4/20260905-migration-license-assignment.md` |
| `MILESTONE-STARTUP-GUIDE` | — | マイルストーン開始ガイド(開発者向け) | `docs/human-notes/milestone-startup-guide.md` |
| `MODEL-ALLOCATION` | **1.47.0** | マイルストーン別モデル配分 | `docs/human-notes/archive/phase3/model-allocation.md` |
| `MODEL-UPGRADE-OPS` | 1.0.0 | モデル更新時の運用手順 | `docs/process/model-upgrade-ops.md` |
| `PARALLEL-BOARD` | **v2.1032.0**（2026-12-20） | 並列運用ボード（parallel-board）— 状態の正本 | `docs/process/parallel-board.md` |
| `PARALLEL-EXEC-GUIDE` | 1.0.0 | 並列実行ガイド(開発者向け運用メモ) | `docs/human-notes/archive/phase1/parallel-execution-guide.md` |
| `PHASE2-E2E-PLAYWRIGHT-HANDOVER` | 1.0.0 | フェーズ2 E2E 自動化（Playwright 前倒し）検討 引き継ぎ書 | `docs/handover/phase2/phase2-e2e-playwright-handover.md` |
| `PHASE2-KICKOFF-DESIGN-SESSION-HANDOVER` | 1.0.0 | フェーズ2 キックオフ期間 設計セッション間引き継ぎ書（phase2-kickoff-design-session-handover） | `docs/handover/phase2/phase2-kickoff-design-session-handover.md` |
| `phase2-kickoff-handover` | 1.0.0 | 整理工程 → フェーズ2 キックオフ 引き継ぎ事項 | `docs/handover/phase2/phase2-kickoff-handover.md` |
| `PHASE3-TO-PHASE4-HANDOVER` | **1.1.0**（2026-08-31） | フェーズ3 → フェーズ4 引き継ぎ書 | `docs/handover/phase3/phase3-to-phase4-handover.md` |
| `PHASE4-TO-PHASE5-HANDOVER` | **1.0.0**（2026-09-21） | フェーズ4 → フェーズ5 引き継ぎ書 | `docs/handover/phase4-to-phase5-handover.md` |
| `PROC-001` | — | 夜間・外出先運用 改善提案書(remote-ops-proposal) | `docs/process/archive/remote-ops-proposal.md` |
| `PROC-002` | — | リモート運用手順書(remote-ops)— 外出先・夜間運用の正本 | `docs/process/remote-ops.md` |
| `PROGRESS-DOC-RESPONSIBILITY-RULINGS-20260811` | — | progress 資料の責務整理 — 裁定 5 件（2026-08-11） | `docs/progress/phase3/20260811-progress-doc-responsibility-rulings.md` |
| `PROGRESS-LOG` | — | 進捗ログ | `docs/progress/progress-log.md` |
| `PROGRESS-LOG-PHASE1` | — | 進捗ログ（フェーズ1 期間・M1〜M7）— アーカイブ | `docs/progress/phase1/progress-log-phase1.md` |
| `PROGRESS-LOG-PHASE2` | — | 進捗ログ（フェーズ2 期間・M8〜M12 ＋ フロント依存 CVE 一括解消）— アーカイブ | `docs/progress/phase2/progress-log-phase2.md` |
| `PROGRESS-LOG-PHASE3` | — | 進捗ログ（フェーズ3 期間・M13〜M24 ＋ 改善レーン（〜2026-09-01））— アーカイブ | `docs/progress/phase3/progress-log-phase3.md` |
| `PROGRESS-SUMMARY` | — | 進捗サマリ(progress-summary) | `docs/progress/progress-summary.md` |
| `PROMPT-RULE-AUDIT-20260810` | — | プロンプト・ルール体系監査 レポート（工程改善 第一波） | `docs/progress/phase3/20260810-prompt-rule-audit.md` |
| `PUBLIC-RELEASE-RUNBOOK` | **1.14.0**（2026-11-09） | 公開リリース手順書（public-release-runbook） | `docs/process/public-release-runbook.md` |
| `REQ-001` | **2.32.0** | SF6 コンボマネージャー 要件定義書 | `docs/design/requirements.md` |
| `RETRO-001` | — | 要件定義〜基本設計フェーズ 反省会レポート | `docs/human-notes/archive/postmortem/retro-001.md` |
| `RETRO-002` | x.y.z | 実装準備工程(M1)反省会レポート | `docs/human-notes/archive/postmortem/retro-002-M1.md` |
| `RETROSPECTIVE-LOG` | — | 設計担当ミス累積記録(retrospective-log) | `docs/handover/retrospective-log.md` |
| `ROLES-AND-ROUTING` | — | 登場人物と宛先表（roles-and-routing） | `docs/handover/roles-and-routing.md` |
| `RULES-COMMANDS-AND-ENV` | **1.2.0**（2026-11-30） | 実行環境・コマンド（`AGENTS.md` §11 の本文） | `docs/process/rules-commands-and-env.md` |
| `RULES-DEPENDENCY-POLICY` | **1.5.0**（2026-11-15） | 依存ライブラリ追加ポリシー（`AGENTS.md` §6 の本文） | `docs/process/rules-dependency-policy.md` |
| `RULES-MACHINE-CHECKS` | **1.11.0**（2026-11-17） | 常設の機械検査（`AGENTS.md` §8 の検査表と読み方） | `docs/process/rules-machine-checks.md` |
| `RULES-VERIFY-AND-REPORT` | **1.2.0**（2026-11-10） | 製造の確かめ方と報告の書き方（playbook から移した製造の規則） | `docs/process/rules-verify-and-report.md` |
| `RULES-WORK-MAP` | **1.3.0**（2026-10-21） | 作業の種類ごとの「読むルール」と「回すテスト」（ワークマップ） | `docs/process/rules-work-map.md` |
| `SCALE-HEALTH-BASELINE` | — | 規模・健全性 定点観測 ベースライン系列表 | `docs/audits/scale-health-baseline.md` |
| `SCALE-HEALTH-OBS-20260929` | — | 規模・健全性 定点観測 第8回 レポート | `docs/audits/20260929-scale-health-observation.md` |
| `SCALE-HEALTH-OBS-20261020` | — | 規模・健全性 定点観測 第9回 レポート | `docs/audits/20261020-scale-health-observation.md` |
| `SCALE-HEALTH-OBS-20261109` | — | 規模・健全性 定点観測 第10回 レポート | `docs/audits/20261109-scale-health-observation.md` |
| `SCALE-HEALTH-RUNBOOK` | — | 規模・健全性 定点観測 実施手順書（ランブック） | `docs/audits/scale-health-runbook.md` |
| `SESSION-PROMPT-20260908-IMPROVEMENT-D1-D2` | **1.0.0**（2026-09-08） | 改善レーン `D1`〜`D2` 投入プロンプト（**マーカー検査の新設 ＋ 旧ポートの雛形**） | `docs/handover/session-prompts/20260908-improvement-lane-d1-d2.md` |
| `SESSION-PROMPT-20260912-CHORE` | **1.0.0**（2026-09-12） | chore レーン投入プロンプト: 教訓のバッチ反映 ＋ 派生資料メンテ（2026-09-12） | `docs/handover/session-prompts/20260912-chore-lane-derived-docs-and-retrospective.md` |
| `SESSION-PROMPTS-INDEX` | — | 別セッション投入プロンプト置き場（session-prompts） | `docs/handover/session-prompts/README.md` |
| `SHADCN-LICENSE-INQUIRY-REPORT` | **1.0.0**（2026-09-20） | shadcn/ui のライセンス条件 外部照会 結果（2026-09-20） | `docs/progress/phase4/20260920-shadcn-license-external-inquiry-report.md` |
| `SUPP-001` | **1.93.0** | 設計補足資料 | `docs/design/supp-001-detailed-design.md` |
| `TRANSPORT-AUDIT-20260725` | — | 搬送段(設計成果物の disk 着地)総点検レポート | `docs/progress/phase3/transport-audit-20260725.md` |
| `V9-CLOUD-VERIFICATION-REPORT` | **1.0.0**（2026-09-22） | V-9 (a) クラウド面 実測レポート（2026-09-22） | `docs/progress/phase4/20260922-v9-cloud-verification-report.md` |
| `WORKTREE-SCRIPTS-GUIDE` | 1.1.0 | git worktree スクリプト + 並列コマンド ガイド(開発者向け運用メモ) | `docs/human-notes/worktree-scripts-guide.md` |
| ``M27-01-report`（★当初 `M27-01-hit-type-proposal.md` としたが、`check-doc-inventory` の型「サブ単位のレポート」に合わせて改名した。`phase4-overview` §8.5.2 が名指しした形であり、`M26-01` も同じ 2 本立てである）` | — | M27-01 段 1 成果物: ヒット種別の列挙の確定案と画面モック | `docs/progress/phase4/M27-01-report.md` |
| `バージョン` | — | docs-map.md(自動生成 — **手編集禁止**) | `docs/handover/docs-map.md` |
| `実パス` | — | M19 独立監査レポート: 設計書バージョン整合 ＋ M19-01 実装レビュー | `docs/progress/phase3/M19-audit-20260725.md` |

---

## 2. ディレクトリ別 役割マップ

> フォルダによって粒度が異なる: **design / handover はファイル単位**で役割(タイトル)を示し、
> change-notes / instructions / progress 等は **フォルダの役割**のみ示す。各バックアップ
> (`archive/` `phase{N}/`)は軽く件数のみ触れる。役割はタイトル準拠で、手書き概要は持たない。

### `docs/design/` — 設計書本体(プロジェクト恒久・真の情報源)

- `01-tech-stack.md` — 技術スタック選定書 (DES-001 v**1.18.0**)
- `02-architecture.md` — アーキテクチャ設計書 (DES-002 v**1.140.0**)
- `03-data-model.md` — データモデル設計書 (DES-003 v**1.99.0**)
- `04-notation-spec.md` — 内部表現仕様書 (DES-004 v**1.40.0**)
- `05-screen-design.md` — 画面設計書 (DES-005 v**2.193.0**)
- `06-validation.md` — バリデーション設計書 (DES-006 v**1.72.0**)
- `requirements.md` — SF6 コンボマネージャー 要件定義書 (REQ-001 v**2.32.0**)
- `supp-001-detailed-design.md` — 設計補足資料 (SUPP-001 v**1.93.0**)
- `testid-convention.md` — test-id 規約

### `docs/handover/` — 引き継ぎ・恒久運用資料(設計担当の参照元)

- `SF6セットプレイ-ドメイン知識集成.md` — SF6 セットプレイ ドメイン知識集成（開発者インプット最終確定版）
- `architecture-patterns.md` — 確立アーキテクチャパターン(architecture-patterns) (ARCHITECTURE-PATTERNS)
- `change-number-registry.md` — CHANGE 番号運用レジストリ(change-number-registry) (CHANGE-NUMBER-REGISTRY)
- `cleanup-assistant-prompt.md` — ドキュメント整理担当 Claude へのスタートアップ指示
- `code-facts.md` — code-facts.md(自動生成 — **手編集禁止**)
- `design-instruction-playbook.md` — 詳細設計・指示書作成 Playbook (DESIGN-INSTRUCTION-PLAYBOOK v**3.8.1**)
- `docs-map.md` — docs-map.md(自動生成 — **手編集禁止**) (バージョン)
- `followup-backlog.md` — 後続課題バックログ（followup-backlog・フェーズ3・マイルストーン横断の生きた計画資料） (FOLLOWUP-BACKLOG（フェーズ3・phase2 版から継承）)
- `m42-close-report.md` — M42 クローズ報告（アップデート戦略①——次のリリースの安全網） (M42-CLOSE-REPORT)
- `m44-close-report.md` — M44 クローズ報告（画面品質） (M44-CLOSE-REPORT)
- `m45-close-report.md` — M45 クローズ報告（内部品質 ・検査 ・設計書の整合） (M45-CLOSE-REPORT)
- `m46-close-report.md` — M46 クローズ報告（開発プロセスの作業別分冊化とテストマップ） (M46-CLOSE-REPORT)
- `m47-close-report.md` — M47 クローズ報告（セットプレイ自動提案の改善） (M47-CLOSE-REPORT)
- `m48-close-report.md` — M48 クローズ報告（画面の分かりやすさ） (M48-CLOSE-REPORT)
- `m49-close-report.md` — M49 クローズ報告（更新通知＝アップデート戦略②） (M49-CLOSE-REPORT)
- `m50-close-report.md` — M50 クローズ報告（ダークモード） (M50-CLOSE-REPORT)
- `m51-close-report.md` — M51 クローズ報告（他言語対応） (M51-CLOSE-REPORT)
- `m52-close-report.md` — M52 クローズ報告（長い関数 ・巨大ファイルの分割） (M52-CLOSE-REPORT)
- `m53-close-report.md` — M53 クローズ報告（セキュリティ強化＝脆弱性の検査体制 ＋ アプリ側の防御） (M53-CLOSE-REPORT)
- `m56-close-report.md` — M56 クローズ報告（一覧のインライン編集 ・簡易登録） (M56-CLOSE-REPORT)
- `m57-close-report.md` — M57 クローズ報告（監査の是正） (M57-CLOSE-REPORT)
- `m58-close-report.md` — M58 クローズ報告（コンボの画面のテコ入れ） (M58-CLOSE-REPORT)
- `m59-close-report.md` — M59 クローズ報告（コンボ一覧 ・登録の続き） (M59-CLOSE-REPORT)
- `m60-close-report.md` — M60 クローズ報告（サーバーに届かないときの表示） (M60-CLOSE-REPORT)
- `m61-close-report.md` — M61 クローズ報告（利用者を消す経路） (M61-CLOSE-REPORT)
- `m63-close-report.md` — M63 クローズ報告（コンボ一覧の表を幅 1280 に収める） (M63-CLOSE-REPORT)
- `m64-close-report.md` — M64 クローズ報告（小さな直し＝ゴミ箱のコンボのページ送り ・セットプレイの保存の失敗の文面） (M64-CLOSE-REPORT)
- `m65-close-report.md` — M65 クローズ報告（小さな直し 2＝数値欄の読めない中身 ・セットプレイの名前 ・コンボの上書きの setups ・訳の抜け） (M65-CLOSE-REPORT)
- `m66-close-report.md` — M66 クローズ報告（小さな直し 3＝セットプレイの編集の別タブの穴 ・保存の失敗のトースト ・戻り先のフォーカス ・ゲームパッドの切断） (M66-CLOSE-REPORT)
- `m68-close-report.md` — M68 クローズ報告（レシピをクリップボードへコピーする） (M68-CLOSE-REPORT)
- `m69-close-report.md` — M69 クローズ報告（リリースの前の直し） (M69-CLOSE-REPORT)
- `m70-close-report.md` — M70 クローズ報告（react-router を 7.18.8 へ上げる） (M70-CLOSE-REPORT)
- `phase4-to-phase5-handover.md` — フェーズ4 → フェーズ5 引き継ぎ書 (PHASE4-TO-PHASE5-HANDOVER v**1.0.0**（2026-09-21）)
- `playbook-acceptance-and-ledgers.md` — 詳細設計・指示書作成 Playbook —— 受理・台帳・ボード ／ 並列 (DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）)
- `playbook-change-and-design-docs.md` — 詳細設計・指示書作成 Playbook —— CHANGE と設計書の改訂 (DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）)
- `playbook-common.md` — 詳細設計・指示書作成 Playbook —— 全作業に共通の前提（通読） (DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）)
- `playbook-kits-and-handover.md` — 詳細設計・指示書作成 Playbook —— 起動キット・引き継ぎ ／ Q&A ／ 本書の保守 (DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）)
- `playbook-writing-instructions.md` — 詳細設計・指示書作成 Playbook —— 指示書・チェックリストを書く (DESIGN-INSTRUCTION-PLAYBOOK（**本文の分冊**）)
- `retrospective-digest-acceptance-and-ledgers.md` — 設計担当ミス 蒸留版：受理・台帳・ボード・分業（retrospective-digest 分冊）
- `retrospective-digest-change-and-design-docs.md` — 設計担当ミス 蒸留版：CHANGE と設計書の改訂（retrospective-digest 分冊）
- `retrospective-digest-kits-and-handover.md` — 設計担当ミス 蒸留版：起動キット・引き継ぎ・跨セッション（retrospective-digest 分冊）
- `retrospective-digest-mechanized.md` — 設計担当ミス 蒸留版：機構化済み一覧（retrospective-digest 分冊）
- `retrospective-digest-verify-and-report.md` — 設計担当ミス 蒸留版：製造・レビュー・調査の実行と報告（retrospective-digest 分冊）
- `retrospective-digest-writing-instructions.md` — 設計担当ミス 蒸留版：指示書・チェックリスト・overview を書く（retrospective-digest 分冊）
- `retrospective-digest.md` — 設計担当ミス 蒸留版(retrospective-digest)
- `retrospective-log.md` — 設計担当ミス累積記録(retrospective-log) (RETROSPECTIVE-LOG)
- `roles-and-routing.md` — 登場人物と宛先表（roles-and-routing） (ROLES-AND-ROUTING)

- (archive) `docs/handover/archive/` — 過去マイルストーンの引き継ぎ書アーカイブ(7 件)
- (archive) `docs/handover/phase1/` — phase1 の引き継ぎ書アーカイブ(14 件)
- (archive) `docs/handover/phase2/` — phase2 の引き継ぎ書アーカイブ(12 件)
- (archive) `docs/handover/phase3/` — phase3 の引き継ぎ書アーカイブ(38 件)
- (archive) `docs/handover/phase4/` — phase4 の引き継ぎ書アーカイブ(3 件)

### `docs/change-notes/` — 設計変更の通知・レポート置き場

- 設計変更通知書 `CHANGE-{番号}-{サブマイルストーン番号}-{概要}.md` と
  完了レポート `change-report-{番号}.md` の置き場。
  直下 188 件。
- (archive) `docs/change-notes/phase1/` — phase1 の変更通知書・レポートのアーカイブ(28 件)
- (archive) `docs/change-notes/phase2/` — phase2 の変更通知書・レポートのアーカイブ(60 件)
- (archive) `docs/change-notes/phase3/` — phase3 の変更通知書・レポートのアーカイブ(192 件)
- (archive) `docs/change-notes/phase4/` — phase4 の変更通知書・レポートのアーカイブ(86 件)

### `docs/instructions/` — 指示書置き場

- マイルストーン指示書 / 調査指示書(`*-RESEARCH-*`) / `*-overview.md` の置き場。
  直下 69 件。
- `docs/instructions/reviews/` — レビューチェックリストの置き場(46 件)。
- `docs/instructions/templates/` — 指示書・チェックリスト・通知書のテンプレート置き場(10 件)。**プレースホルダ ID を持つため §1 の逆引き表には出さない。実パスで開くこと。**
- (archive) `docs/instructions/phase1/` — phase1 の指示書・レビューのアーカイブ(92 件)
- (archive) `docs/instructions/phase2/` — phase2 の指示書・レビューのアーカイブ(42 件)
- (archive) `docs/instructions/phase3/` — phase3 の指示書・レビューのアーカイブ(241 件)
- (archive) `docs/instructions/phase4/` — phase4 の指示書・レビューのアーカイブ(132 件)
- (archive) `docs/instructions/phase5/` — phase5 の指示書・レビューのアーカイブ(176 件)

### `docs/progress/` — 進捗・レビュー・調査結果置き場

- `progress-log.md` / `progress-summary.md`、各マイルストーンのレビュー結果、`*-RESEARCH-*-report.md`(調査結果)の置き場。
  直下 101 件。
- (archive) `docs/progress/phase1/` — phase1 の進捗・レビュー・調査のアーカイブ(43 件)
- (archive) `docs/progress/phase2/` — phase2 の進捗・レビュー・調査のアーカイブ(29 件)
- (archive) `docs/progress/phase3/` — phase3 の進捗・レビュー・調査のアーカイブ(234 件)
- (archive) `docs/progress/phase4/` — phase4 の進捗・レビュー・調査のアーカイブ(142 件)
- (archive) `docs/progress/phase5/` — phase5 の進捗・レビュー・調査のアーカイブ(170 件)

### `docs/legal/` — 法務の決定・方針(ライセンス三層・フレームデータ出所・バトルログ取込)

- `combmgr-battlelog-source-decision.md` — バトルログ取り込みの出所・法務スタンス — 決定記録
- `combmgr-license-strategy-outline.md` — Tacpendium ライセンス戦略 骨子

### `docs/human-notes/` — 開発者向け運用ノート(設計担当の参照対象はほぼ無し)

- 大半は開発者向けのため本マップでは省略(起動キット類・ガイド類・archive を含む)。
