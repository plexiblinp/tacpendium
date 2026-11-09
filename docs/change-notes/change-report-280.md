# change-report-280: CHANGE-280 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-280（pnpm を 10.34.8 へ ・devContainer のベースのイメージを 5-22-bookworm へ） |
| 反映日 | 2026-10-24 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目） |
| 起票文書 | `docs/change-notes/CHANGE-280-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M53-05` を受理した**（2026-10-24・`D-1217`）。ブランチ `claude/ipf-m53-05-y19fkh`。設計伝達レポート `docs/handover/design-reports/20261025-m53-05-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-001`（`docs/design/01-tech-stack.md`） | **1.14.0 → 1.15.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-001` §2 の「版の正本と写し」の段落 | 旧の段落を取り消し線にし、表（Go ・Node ・pnpm の正本と写し）と注記 4 つ（pnpm 10 系 ・`--` の受け渡し ・ベースのイメージ ・クラウドの `web/` の外の pnpm）に書き直した。ベースのイメージは設計書にタグだけを書き、digest の正本は `Dockerfile` とした（設計伝達レポート §6 の判断依頼） |

---

*以上、change-report-280。*
