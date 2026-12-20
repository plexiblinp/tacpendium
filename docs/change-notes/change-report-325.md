# change-report-325: CHANGE-325 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-325（プレイヤー比較のスキーマと API） |
| 反映日 | 2026-12-06 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 の 10 代目） |
| 起票文書 | `docs/change-notes/CHANGE-325-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M67-01` を受理した**（2026-12-06・`D-1433`）。設計伝達レポート §1 ・§2 ・§6 |

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 | 節 |
|---|---|---|
| `DES-003`（`docs/design/03-data-model.md`） | **1.97.0 → 1.98.0** | §3.22 新設（5 表 ・索引 ・`position` ・持たない列 ・上限を CHECK に置かない）／ §3.10 の利用者の削除の意味 |
| `DES-002`（`docs/design/02-architecture.md`） | **1.139.0 → 1.140.0** | §4.2 に 5 行 ・`deletion-preview` の行 ／ §8 の利用者の削除の順 |
| `DES-006`（`docs/design/06-validation.md`） | **1.71.0 → 1.72.0** | §15 新設（`VAL-PC01`〜`06`） |
| `DES-005`（`docs/design/05-screen-design.md`） | **2.187.0 → 2.188.0** | §5.16 の利用者の削除の段 |
| `SUPP-001`（`docs/design/supp-001-detailed-design.md`） | **1.91.0 → 1.92.0** | §5.2 のパッケージ 3 つ ／ §5.5.2 の前進の検査の規則の補い |

---

*以上、change-report-325 v1.0.0。*
