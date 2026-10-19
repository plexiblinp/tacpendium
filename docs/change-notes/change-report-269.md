# change-report-269: CHANGE-269 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-269（通信の入口の防御——Host の許可リスト ・セキュリティヘッダ ・サーバのタイムアウト） |
| 反映日 | 2026-10-17 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 起票文書 | `docs/change-notes/CHANGE-269-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M53-02` を受理した**（2026-10-17・`D-1156`）。ブランチ `claude/m53-02`。設計伝達レポート `docs/handover/design-reports/20261016-m53-02-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-002`（`docs/design/02-architecture.md`） | **1.119.0 → 1.120.0** |
| `SUPP-001`（`docs/design/supp-001-detailed-design.md`） | **1.82.0 → 1.83.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-002` §3.2 | 起動時に Host の許可の一覧を確定してログに出す（lan は全私設 IPv4） |
| `DES-002` §4.3 | `host_not_allowed`（403）の注記 |
| `DES-002` §4.4 | **「Host の許可リスト」の節を新設**（既定 ・足す口 ・書ける形 ・判定 ・確定の時点 ・ログ ・経路ごとの `Host`）。順序の段落 ・「守れないもの」・「副 NIC ・mDNS 名」・登録の本数の段落に注記（8 段 ・DNS rebinding は HostAllowlist が守る ・mDNS 名等は `allowed_hosts` が要る） |
| `DES-002` §10 ・**§10.2 新設** | 表に「入口の防御」の行。§10.2 にヘッダの値 ・`'self'` の外へ足した理由 ・CSP を強制へ進める条件 ・タイムアウトの値と根拠 |
| `SUPP-001` §5.8 | 設定ファイル例の `[server]` に `allowed_hosts` のコメント行 |

**原文を消さずに、各段落の末尾に as-built の注記を足した。**

---

*以上、change-report-269。*
