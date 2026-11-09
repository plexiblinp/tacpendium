# CHANGE-292 通知書: 配色に濃い地の色 `surface-strong` を足す ・仮登録のトグルのオンは琥珀色

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-292 |
| サブマイルストーン | **`M50-03`**（ダークモードの画面の置き換え 2。指示書 `docs/instructions/M50-03-recolor-punish-setplay-setup.md` v1.1.0） |
| 起票日 | 2026-11-06 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 7 代目） |
| 承認者 | **開発者**（濃い地の色を足す＝`D-1267` ／ 仮登録のトグルを琥珀色で試す＝`D-1268` ／ Plan §9.4-1 (a)〔2026-11-06〕／ 手動確認 (a)〜(c) 通過 ・**トグルの琥珀を採用**〔2026-11-06〕） |
| ステータス | **★反映済み（2026-11-06・`D-1274`）＝起票＋同時反映**。`DES-005` 2.161.0。`change-report-292.md` |
| 影響設計書 | **`DES-005`** §8.1（意味の色 ・値の規則 ・生の色の対応 ・例外） |
| 関連 | 設計伝達レポート（`M50-03`）／ 完了報告 `docs/progress/M50-03-completion-report.md` ／ レビュー `docs/progress/m50-03-review.md` |
| 採番 | **`292` を消費する**（`D-951`）。**次は `293`** |
| スキーマ変更 | **なし。マイグレ 0 本。新規依存 0** |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-11-06 | 初版（起票＋同時反映）。`D-1274` |

---

## 1. 変更の概要

意味の色に**濃い地 `surface-strong`**（明るい＝slate-700 相当 ・暗い＝slate-200 相当。文字の組 `surface-strong-foreground`＝白 ／ slate-900 相当）を足し、生の色の濃い地（600〜700 の地 ・枠）の行き先をそれにした（明るい配色で一段濃くなるのを避け、従来の見え方を保つ）。**「仮登録として保存」のトグルのオンの色を、仮登録の印と同じ琥珀（`provisional`）にした**（開発者が試して採用）。

## 2. as-built（出典＝設計伝達レポート §1）

| # | 面 | as-built |
|---|---|---|
| a | 新しい色 | `surface-strong` ／ `surface-strong-foreground`。明るい＝`215.3 25% 26.7%`（slate-700）／ 白（比 10.34）。暗い＝`214.3 31.8% 91.4%`（slate-200）／ slate-900（比 14.48）。`CONTRAST_PAIRS` に組 |
| b | 対応表 | `bg-gray-600` ・`bg-slate-700` ・`border-gray-600` ・`border-slate-600` ・`border-slate-700` の既定の行き先を `surface-strong` へ（注記 `dark-surface`）。ほかの行は不変 |
| c | 戻し | 入力方式のピルの選択中 ・マイコンボの「控え」の選ばれたタブの枠を `surface-strong` へ |
| d | トグル | `ComboDraftToggleField.tsx` の `Switch` に `data-[state=checked]:bg-provisional`。`components/ui/switch.tsx` と他のスイッチは既定（`primary`）のまま |

## 3. 反映

`change-report-292.md` を参照。

## 4. 開発者への確認事項

なし。

---

*以上、CHANGE-292 通知書 v1.0.0。*
