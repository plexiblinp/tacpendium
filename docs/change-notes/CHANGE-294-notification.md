# CHANGE-294 通知書: `SetupEditorPage` の分割に伴う所在の追随（testid の所在 ・`mode` の分岐の数の記述）

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-294 |
| サブマイルストーン | **`M52-20`**（TS の波 5＝`SetupEditorPage.tsx` を分ける。指示書 `docs/instructions/M52-20-split-setup-editor-page.md` v1.0.0） |
| 起票日 | 2026-11-08 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 7 代目） |
| 承認者 | 開発者（Plan §9.4-1＝新しいファイル〔2026-11-08〕）。**振る舞いの変更なし**＝設計書の所在の記述の追随だけ |
| ステータス | **★反映済み（2026-11-08・`D-1289`）＝起票＋同時反映**。`DES-005` 2.163.0 ・`docs/design/testid-convention.md`。`change-report-294.md` |
| 影響設計書 | **`DES-005`** §5.9（内部の `mode` の注記）／ **`docs/design/testid-convention.md`**（2 行の所在） |
| 採番 | **`294` を消費する**（`D-951`）。**次は `295`** |
| スキーマ変更 | **なし。マイグレ 0 本。新規依存 0** |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-11-08 | 初版（起票＋同時反映）。`D-1289` |

---

## 1. 変更の概要

`M52-20` が `SetupEditorPage.tsx` を振る舞いを変えずに 12 ファイルへ分けた。設計書が名指すファイルの所在と、分岐の数の記述を今の実体へ合わせる。

## 2. as-built

| # | 設計書の行 | 旧 | 新 |
|---|---|---|---|
| a | `testid-convention.md` の `setup-editor-duplicate-setup` ・`-link` の所在 | `web/src/pages/SetupEditorPage.tsx` | `web/src/features/setup/components/SetupSaveRejectionNotice.tsx` |
| b | `DES-005` §5.9 内部の `mode` の注記 | 「`mode === "create"` の分岐が 6 か所」（基点で既に 9 か所だった） | **数を書かない**（分割の後は複数のファイルに分かれる。コードの注記も数を書かない形へ直した） |

## 3. 反映

`change-report-294.md` を参照。

## 4. 開発者への確認事項

なし。

---

*以上、CHANGE-294 通知書 v1.0.0。*
