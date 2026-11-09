# change-report-284: CHANGE-284 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-284（編集欄も翻訳キー経由 ・英語ではキャラ名に `name_en` ・エラーの訳文の形） |
| 反映日 | 2026-11-01 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 の 7 代目） |
| 起票文書 | `docs/change-notes/CHANGE-284-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M51-02a` を受理した**（2026-11-01・`D-1237`）。ブランチ `claude/loving-dirac-wx8x2s`。設計伝達レポート `docs/handover/design-reports/20261031-m51-02a-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-005`（`docs/design/05-screen-design.md`） | **2.155.0 → 2.156.0** |
| `DES-006`（`docs/design/06-validation.md`） | **1.59.0 → 1.60.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-005` §5.13 の「i18n サーフェスの境界」 | 編集欄（§5.7）は翻訳キー経由へ（照合用 ・開発用の日本語だけ印つきで残す ・検査が床で見張る）。英語ではキャラ名に `name_en`。エクスポートの「固定 ja」は `M51-02b` まで残る |
| `DES-006` §11.3 | `ja` はサーバの文面（値が空文字のキー）・`en` は汎用の訳文 ・値の差し込み ・キーの置き場 4 つ（`errors.val` ・`errors.valDetail` ・`errors.api` ・`errors.field`） |

---

*以上、change-report-284。*
