# change-report-275: CHANGE-275 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-275（確定反撃サーチから新規登録した後の戻り先 ／ コンボ CSV で始動技を保つ） |
| 反映日 | 2026-10-19 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 起票文書 | `docs/change-notes/CHANGE-275-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M43-14` を受理した**（2026-10-19・`D-1181`）。ブランチ `claude/sleepy-shannon-8kt2dg`。設計伝達レポート `docs/handover/design-reports/20261018-m43-14-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-002`（`docs/design/02-architecture.md`） | **1.122.0 → 1.123.0** |
| `DES-005`（`docs/design/05-screen-design.md`） | **2.151.0 → 2.152.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-002` §7.6 | 任意列 `starter_move_code` の行を足した ／ 「`starter_move_id` は出力しない」の段落に改めた旨を注記 ／ `starter_meaty` の載せ漏れを記録 |
| `DES-005` §5.20 | 登録導線の契約の段落に、成立ツリーからの戻り先を足した（自動採用の契約は不変） |

---

*以上、change-report-275。*
