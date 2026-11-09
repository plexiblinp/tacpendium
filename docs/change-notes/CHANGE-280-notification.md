# CHANGE-280 通知書: pnpm を 10.34.8 へ ・devContainer のベースのイメージを 5-22-bookworm へ（版の正本と写しの段落を直す）

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-280 |
| サブマイルストーン | **`M53-05`**（pnpm 10 系 ・devContainer のベースのイメージ。指示書 `docs/instructions/M53-05-pnpm-10-and-devcontainer-base.md` v1.2.0） |
| 起票日 | 2026-10-24 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目） |
| 承認者 | **開発者**（`D-1201` ・`D-1203` ・Plan の承認＝§9.4-2 許可リストを足す ・pnpm 10.34.8 ・Codex CLI 0.164.0 ／ apt の upgrade 2026-10-25 ／ devContainer の再ビルド 合格 2026-10-25） |
| ステータス | **★反映済み（2026-10-24・`D-1217`）＝起票＋同時反映**。`DES-001` 1.15.0。`change-report-280.md` |
| 影響設計書 | **`DES-001`** §2（版の正本と写しの段落） |
| 関連 | 設計伝達レポート `docs/handover/design-reports/20261025-m53-05-design-exceptions.md` ／ 完了報告 `docs/progress/M53-05-completion-report.md` ／ レビュー `docs/progress/m53-05-review.md` ／ `CHANGE-276`（Go ・Node の版） |
| 採番 | **`280` を消費する**（`D-951`）。**次は `281`** |
| スキーマ変更 | **なし。マイグレ消費 0 本。新規依存 0。lockfile の差分 0 行。アプリの変更なし** |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-10-24 | 初版（起票＋同時反映）。`D-1217` |

---

## 1. 変更の概要

pnpm を 9.13.0 から **10.34.8** へ上げ（9 系に修正の無い高い勧告。npm の勧告 API で 9.13.0＝26 件 ／ 10.34.8＝0 件）、devContainer のベースのイメージを更新の止まった `1-22-bookworm` から **`5-22-bookworm`**（digest つき）へ上げた。`DES-001` §2 の「版の正本と写し」の段落は、Go の写しの版 ・Node の直書きの数 ・pnpm の写しの有無が古くなっていたので、表に書き直した。

## 2. as-built（出典＝設計伝達レポート §1）

| # | 面 | as-built |
|---|---|---|
| a | pnpm の正本 | `web/package.json` の `packageManager`＝`pnpm@10.34.8+sha512.…` |
| b | pnpm の写し | `Dockerfile` `ARG PNPM_VERSION` ・`devcontainer.json` ・`mobile-preview/devcontainer.json`（CI は持たない） |
| c | pnpm 10 の差 | ビルドスクリプトは許可リスト（esbuild）／ `--` の受け渡し（`pnpm test --run` と書く）／ store `v10` |
| d | ベースのイメージ | `5-22-bookworm`（タグ ＋ digest）・同梱の pnpm 12 系を除去 ・corepack を root と node へ ・Node の上書きを残す ・apt の upgrade |
| e | 確かめ | 段 (ii) 全数（Vitest 3549 ・E2E 492）・devContainer の再ビルド合格（開発者 2026-10-25） |

## 3. 反映

`change-report-280.md` を参照。

## 4. 開発者への確認事項

`D-1217` の問い（zod の高い勧告の扱い ・依存の更新のサブ）。本 CHANGE の内容には影響しない。

---

*以上、CHANGE-280 通知書 v1.0.0。*
