# change-report-273: CHANGE-273 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-273（ヒット種別にインパクトのジャストパリィ反撃 ・確定反撃のタブでインパクト始動） |
| 反映日 | 2026-10-18 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 起票文書 | `docs/change-notes/CHANGE-273-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M43-12` を受理した**（2026-10-18・`D-1175`）。ブランチ `claude/hopeful-lovelace-q4g2ch`。設計伝達レポート `docs/handover/design-reports/20261018-m43-12-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `SUPP-001`（`docs/design/supp-001-detailed-design.md`） | **1.84.0 → 1.85.0** |
| `DES-002`（`docs/design/02-architecture.md`） | **1.121.0 → 1.122.0** |
| `DES-005`（`docs/design/05-screen-design.md`） | **2.149.0 → 2.150.0** |
| `DES-006`（`docs/design/06-validation.md`） | **1.54.0 → 1.55.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `SUPP-001` §3.2 | `hit_type` を 9 値に（値の列と表示名の列に足し、注記） |
| `DES-002` §4.2 | `PUT` の `VAL-C18` は 4 値 ／ materialize のタブ × インパクト始動 ・`drive_impact_manual` ／ punish-finder の `category` ／ 採用は 4 値 |
| `DES-005` | ヒット種別のボタン 9 ／ §5.20 タブの区分 ・変換 ・新規登録のヒット種別 ／ §5.21 第 3 セクションの述語 |
| `DES-006` | `VAL-C17` は 4 値 ／ §2.7 は 9 値 |

`DES-003` は `hit_type` の値を列挙していない（正本は `SUPP-001` §3.2）ため変えていない。

---

*以上、change-report-273。*
