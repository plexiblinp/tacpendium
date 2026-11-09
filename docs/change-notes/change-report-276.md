# change-report-276: CHANGE-276 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-276（ビルドに使う Go を 1.26.10 へ ・Node の版を修正版へパッチまで固定） |
| 反映日 | 2026-10-22 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目） |
| 起票文書 | `docs/change-notes/CHANGE-276-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **eMudhra の対応（緊急）を受理した**（2026-10-22・`D-1200`）。ブランチ `claude/nifty-cannon-w4fnpa`。設計伝達レポート `docs/handover/design-reports/20261022-emudhra-response-design-exceptions.md` §1-1 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-001`（`docs/design/01-tech-stack.md`） | **1.13.0 → 1.14.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-001` §2 の表 | Go の行の「ビルドに使う版」を `1.26.10` へ |
| `DES-001` §2 の二層の表 | `toolchain` 行を `1.26.10` へ ／ 上げた理由の段落 ／ Node の版の固定の形の段落（「`node-version: 22` を 3 か所」の失効を注記） |

---

*以上、change-report-276。*
