# CHANGE-281 通知書: Web フレームワークを Echo v5 へ ・待ち受けと停止の結び方 ・notice の 500 を共通の形へ

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-281 |
| サブマイルストーン | **`M53-06`**（Echo v4 → v5 の移行。指示書 `docs/instructions/M53-06-echo-v5-migration.md` v1.0.0） |
| 起票日 | 2026-10-31 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目） |
| 承認者 | **開発者**（依存の変更＝`D-1208` ／ Plan＝§9.4-1 設計卓の推し ・§9.4-2 (b) 共通の形へ ／ 手動確認 5 項目 ・govulncheck 2026-10-31 合格） |
| ステータス | **★反映済み（2026-10-31・`D-1223`）＝起票＋同時反映**。`DES-001` 1.16.0 ・`DES-002` 1.127.0 ・`SUPP-001` 1.86.0。`change-report-281.md` |
| 影響設計書 | **`DES-001`** §2 ／ **`DES-002`** §3.1 ・§4.3 ・§10.2 ／ **`SUPP-001`** 推奨ライブラリの表 |
| 関連 | 設計伝達レポート `docs/handover/design-reports/20261024-m53-06-design-exceptions.md` ／ 完了報告 `docs/progress/M53-06-completion-report.md` ／ レビュー `docs/progress/m53-06-review.md` |
| 採番 | **`281` を消費する**（`D-951`）。**次は `282`** |
| スキーマ変更 | **なし。マイグレ消費 0 本。** 依存＝`echo/v4` v4.15.4 → `echo/v5` v5.4.2（`x/crypto` ほか間接依存 5 つが外れた）。API は notice の 500 の本文の形だけが変わった |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-10-31 | 初版（起票＋同時反映）。`D-1223` |

---

## 1. 変更の概要

Echo v4 のサポートが 2026-12-31 で終わるため、**Echo v5（v5.4.2）へ移した**。起動 ・待ち受け ・停止 ・タイムアウト ・バナー ・ログの振る舞いは v4 と同じに保った（移す前に Echo に依らない外形のテストで固め、移した後も書き換えずに緑）。あわせて、**notice の 500 が Echo の既定の形で本文にデータディレクトリの絶対パスを出していたのを、共通のエラーの形へ揃えた**。

## 2. as-built（出典＝設計伝達レポート §1）

| # | 面 | as-built |
|---|---|---|
| a | 版 | `github.com/labstack/echo/v5` v5.4.2（MIT）。`x/crypto` はビルドに入らない ⇒ govulncheck の `GO-2026-5932` は出なくなった |
| b | 待ち受け | `StartConfig`（`Listener` ・`HideBanner` ・`HidePort` ・`GracefulTimeout` 5 秒 ・`BeforeServeFunc` でタイムアウト 4 つと `ErrorLog`）。`e.Start` は使わない |
| c | 停止 | `quit` → 最大 5 秒。トレイの無い OS は SIGTERM で処理中を待たない（v4 から。変えていない） |
| d | notice の 500 | `internal_error` の共通の形 |
| e | 確かめ | 段 A（Echo に依らないテスト 8 本 ＋ E2E）を v4 で緑 → v5 で書き換えずに緑。手動確認 5 項目（Windows）・govulncheck finding 0 |

## 3. 反映

`change-report-281.md` を参照。

## 4. 開発者への確認事項

なし。

---

*以上、CHANGE-281 通知書 v1.0.0。*
