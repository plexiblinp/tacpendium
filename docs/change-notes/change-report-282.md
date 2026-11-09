# change-report-282: CHANGE-282 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-282（言語の仕組み） |
| 反映日 | 2026-10-31 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目） |
| 起票文書 | `docs/change-notes/CHANGE-282-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M51-01` を受理した**（2026-10-31・`D-1224`）。ブランチ `claude/determined-carson-mihv1k`。設計伝達レポート `docs/handover/design-reports/20261024-m51-01-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-002`（`docs/design/02-architecture.md`） | **1.127.0 → 1.128.0** |
| `DES-005`（`docs/design/05-screen-design.md`） | **2.154.0 → 2.155.0** |
| `DES-006`（`docs/design/06-validation.md`） | **1.57.0 → 1.58.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-002` §5.4 | 保存の置き場（ブラウザごと ・`ui-language-v1`）・決まる順 ・`fallbackLng` ・`<html lang>` ・直書きの見張り ・起動時の日英併記 |
| `DES-002` §3.1 (e) | ラベルとツールチップの日英併記（逐語の正本は `tray.go`）・ログのメッセージは不変 |
| `DES-002` §4.3 | `code` は画面の訳文のキー ・1 コード 1 文面の勧め |
| `DES-005` 初回ウィザード ・共通ヘッダ | 言語の保存の as-built ・「言語切替」は実装に無い注記 |
| `DES-006` §11.3 | 画面がコードから訳文を引く形 ・キーの置き場 ・訳文の無いコード |
| `web/CLAUDE.md` §1 台帳 #14 | **行は製造が記入済み。本 CHANGE の番号の書き込みは次に `web/` を触る製造が行う**（武装中の設計卓は `web/` を持たない＝followup `ui-language-ledger-row-change-number`） |

---

*以上、change-report-282。*
