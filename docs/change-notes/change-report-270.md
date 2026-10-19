# change-report-270: CHANGE-270 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-270（確定反撃の採用をパニッシュカウンター版だけに限る） |
| 反映日 | 2026-10-17 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 起票文書 | `docs/change-notes/CHANGE-270-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M43-10` を受理した**（2026-10-17・`D-1161`）。ブランチ `claude/m43-10`。設計伝達レポート `docs/handover/design-reports/20261016-m43-10-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-002`（`docs/design/02-architecture.md`） | **1.120.0 → 1.121.0** |
| `DES-003`（`docs/design/03-data-model.md`） | **1.89.0 → 1.90.0** |
| `DES-005`（`docs/design/05-screen-design.md`） | **2.147.0 → 2.148.0** |
| `DES-006`（`docs/design/06-validation.md`） | **1.53.0 → 1.54.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-002` §4.2 `/api/combo-punishes` | POST は PC 版だけ ・400 `VAL-C17` ・404 `not_found` ・DELETE 不変 |
| `DES-002` §4.2 `PUT /api/combos/{id}` | 採用済みの区分を PC 版でない値へ変える保存は 400 `VAL-C18` ・PC 版どうしは通す |
| `DES-003` §3.15 | 不変条件＝新しい採用は PC 版だけ ・既存の通常版の行は例外 |
| `DES-005` §5.20 #2 ・§5.21 第 3 セクション ・変換導線 | 採用のボタンの出し分け ・「登録して採用」の事前の判定 ・第 3 セクションは新しく増えない |
| `DES-006` | `VAL-C17` ・`VAL-C18` の 2 行 |

**原文を消さずに、各行の末尾に as-built の注記を足した。**

---

*以上、change-report-270。*
