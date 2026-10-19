# change-report-268: CHANGE-268 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-268（ジャストパリィのタブの変換 ・「PC 版を作成済み」を区分ごとに） |
| 反映日 | 2026-10-15 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 起票文書 | `docs/change-notes/CHANGE-268-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M43-09` を受理した**（2026-10-15・`D-1147`）。ブランチ `claude/m43-09-just-parry-materialize`。設計伝達レポート `docs/handover/design-reports/20261014-m43-09-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-002`（`docs/design/02-architecture.md`） | **1.118.0 → 1.119.0** |
| `DES-003`（`docs/design/03-data-model.md`） | **1.88.0 → 1.89.0** |
| `DES-005`（`docs/design/05-screen-design.md`） | **2.146.0 → 2.147.0** |
| `DES-006`（`docs/design/06-validation.md`） | **1.52.0 → 1.53.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-002` §4.2 materialize の行 | 要求 `guardType` ・400 `invalid_request` ・理由コード `just_parry_manual` ・ジャストパリィはダメージを写す。**同行の「必須 4 欄」は `CHANGE-216` 後の失効＝2 欄（`damage` ・`knockdown_advantage`）と注記** |
| `DES-003` × 0.2 の注記 | 式はガードの生成だけ（ジャストパリィは写す） |
| `DES-005` hit_type の注記 ・§5.20 ・§5.21 | ジャストパリィの確定反撃も変換で作れる ・押したタブの区分で生成 ・文言に種別 ・「作成済み」はタブの区分の PC 版（1 つの基底から区分ごとに 1 つ） |
| `DES-006` FR301 の materialize の適用面 | 生成する区分の `hit_type` で探す |

**原文を消さずに、各行の末尾に as-built の注記を足した**（旧い記述は「以下は前回の記述」の型にせず、注記で上書きの範囲を示す）。

---

*以上、change-report-268。*
