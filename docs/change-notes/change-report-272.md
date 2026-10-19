# change-report-272: CHANGE-272 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-272（新キャラ アルジュンの投入——新キャラの波の型 ・down の戻さないもの） |
| 反映日 | 2026-10-18 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 起票文書 | `docs/change-notes/CHANGE-272-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M43-08` を受理した**（2026-10-18・`D-1174`）。ブランチ `claude/determined-lovelace-q809kh`。設計伝達レポート `docs/handover/design-reports/20261018-m43-08-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-003`（`docs/design/03-data-model.md`） | **1.90.0 → 1.91.0** |
| `SUPP-001`（`docs/design/supp-001-detailed-design.md`） | **1.83.0 → 1.84.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-003` ドライブリバーサルの段落 | 32 キャラ ・32 行 |
| `SUPP-001` `last_changed_game_version` の段落 | 全 32 ファイル |
| `SUPP-001` §5.5.2 | 新キャラの seed の down の戻さないもの（利用者の行の宙吊り ・別名は消す ・ガードは足さない）|
| `SUPP-001` §5.5.8 | 新キャラの波を 1 本に束ねる型 ・up ／ down の順 ・固定は作ったサブの完了条件 |

**日付の付いた実測の記録の「31」（`DES-002` ・`DES-004` ・`DES-005` 等）は、当時の記録として残した。**

---

*以上、change-report-272。*
