# change-report-281: CHANGE-281 設計書本体 反映レポート

| 項目 | 内容 |
|------|------|
| 対象 CHANGE | CHANGE-281（Web フレームワークを Echo v5 へ ・待ち受けと停止の結び方 ・notice の 500 を共通の形へ） |
| 反映日 | 2026-10-31 |
| 反映実施者 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目） |
| 起票文書 | `docs/change-notes/CHANGE-281-notification.md` v1.0.0（起票＋同時反映） |
| ステータス | **反映（DES 適用済み・commit は設計卓のブランチ。main への反映は開発者のマージ）** |
| 背景 | **`M53-06` を受理した**（2026-10-31・`D-1223`）。ブランチ `claude/clever-lovelace-a5esha`。設計伝達レポート `docs/handover/design-reports/20261024-m53-06-design-exceptions.md` §1 ・§6 |

---

## 1. 反映したファイル（旧→新）

| 文書 | 旧 → 新 |
|---|---|
| `DES-001`（`docs/design/01-tech-stack.md`） | **1.15.0 → 1.16.0** |
| `DES-002`（`docs/design/02-architecture.md`） | **1.126.0 → 1.127.0** |
| `SUPP-001`（`docs/design/supp-001-detailed-design.md`） | **1.85.0 → 1.86.0** |

## 2. 修正概要

| 反映先 | 反映した内容 |
|---|---|
| `DES-001` §2 の表 | Web フレームワーク＝Echo v5 |
| `SUPP-001` 推奨ライブラリの表 | `echo/v4` → `echo/v5` |
| `DES-002` §3.1 の末尾 | 待ち受けと停止の結び方（`StartConfig` ・`e.Start` を使わない ・`GracefulTimeout` 5 秒 ・トレイの無い OS の非対称） |
| `DES-002` §10.2 | 「Echo の `Start` はタイムアウトを上書きしない」を取り消し、`BeforeServeFunc` で入れる形へ |
| `DES-002` §4.3 | notice の 500 も共通の形 `internal_error` |

---

*以上、change-report-281。*
