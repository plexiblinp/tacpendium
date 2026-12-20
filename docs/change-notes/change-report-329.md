# change-report-329: CHANGE-329 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-329（12/17 のバランス調整の反映） |
| 反映日 | 2026-12-19 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 の 10 代目） |
| 起票文書 | `docs/change-notes/CHANGE-329-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M43-17` を受理した**（2026-12-19・`D-1445`）。設計伝達レポート `docs/handover/design-reports/20261219-m43-17-design-exceptions.md` §1 ・§6 |

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 | 節 |
|---|---|---|
| `DES-003`（`docs/design/03-data-model.md`） | **1.98.0 → 1.99.0** | §3.1 `games.current_data_version`（版の引き上げは層 A の別マイグレ ・down ・現在の版）／ §3.3 `total` の注記（全体の式の例外の一覧） |
| `DES-005`（`docs/design/05-screen-design.md`） | **2.191.0 → 2.192.0** | 確定反撃 `justParryExcludedCodes`（2 件） |

---

*以上、change-report-329 v1.0.0。*
