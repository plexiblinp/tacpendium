# change-report-330: CHANGE-330 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-330（react-router 7 ・Go の toolchain go1.26.12） |
| 反映日 | 2026-12-20 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 の 10 代目） |
| 起票文書 | `docs/change-notes/CHANGE-330-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M70-01` を受理した**（2026-12-20・`D-1446`）。設計伝達レポート `docs/handover/design-reports/20261220-m70-01-design-exceptions.md` §1 ・§6 |

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 | 節 |
|---|---|---|
| `DES-001`（`docs/design/01-tech-stack.md`） | **1.17.0 → 1.18.0** | §2 ビルドに使う Go（`1.26.11` → `1.26.12`）・`toolchain` 行の表 ・台帳の表 |
| `DES-005`（`docs/design/05-screen-design.md`） | **2.192.0 → 2.193.0** | §5.6「戻る」の判定材料（react-router v6 → 6 系 ・7 系とも） |
| `SUPP-001`（`docs/design/supp-001-detailed-design.md`） | **1.92.0 → 1.93.0** | 第三者の表のルータ（`react-router-dom` → `react-router` 7 系 ・`useTransitions={false}`） |
| `AGENTS.md` | §2 | 「devContainer / CI は 1.26.11」→「1.26.12」 |

---

*以上、change-report-330 v1.0.0。*
