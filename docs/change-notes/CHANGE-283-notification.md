# CHANGE-283 通知書: 画面の zod の既定の文言を zod 3 の英語の文言に揃える ・数値の欄は有限でない値を落とす（zod 4 への上げの as-built）

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-283 |
| サブマイルストーン | **`M53-08`**（zod 3 → 4。指示書 `docs/instructions/M53-08-zod-3-to-4.md` v1.0.1） |
| 起票日 | 2026-11-01 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 7 代目） |
| 承認者 | **開発者**（メジャーの上げ＝`D-1229` ／ Plan＝§9.4-1 `{ error }` へ置き換える ・§9.4-2 変えない ・版 4.6.7 ／ 撤退条件 §9.3-2＝zod 4 の挙動を受け入れる〔+Infinity の 2 行〕／ PR の CI ・画面の目視 2026-11-01 合格） |
| ステータス | **★反映済み（2026-11-01・`D-1235`）＝起票＋同時反映**。`DES-006` 1.59.0。`change-report-283.md` |
| 影響設計書 | **`DES-006`** §2.5 ・§11.3 |
| 関連 | 設計伝達レポート `docs/handover/design-reports/20261031-m53-08-design-exceptions.md` ／ 完了報告 `docs/progress/M53-08-completion-report.md` ／ レビュー `docs/progress/m53-08-review.md` |
| 採番 | **`283` を消費する**（`D-951`）。**次は `284`** |
| スキーマ変更 | **なし。マイグレ消費 0 本。** 依存＝zod 3.25.76 → 4.6.7（`@hookform/resolvers` 5.9.1 のまま）。API ・サーバは不変 |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-11-01 | 初版（起票＋同時反映）。`D-1235` |

---

## 1. 変更の概要

zod 3 系に修正版の無い勧告（GHSA-mrhx-c7xc-m3w5）を塞ぐため、画面の検証の zod を **4.6.7** へ上げた。検証の振る舞い（通る ・落ちる ・issue の `path` ・文言）は上げる前に 91 行の表で固め、書き換えずに回した。**違った 41 行のうち 39 行は書き方で今の振る舞いへ戻し、2 行（+Infinity）は開発者の決定で zod 4 の振る舞いを受け入れた。** 設計書に効くのは次の 2 点である。

## 2. as-built（出典＝設計伝達レポート §1-2 ・§1-3 ・§2-1 ・§2-2）

| # | 面 | as-built |
|---|---|---|
| a | 既定の文言 | **アプリ全体の設定で、zod 4 の既定の文言を zod 3 の英語の文言に揃えてある**（`web/src/lib/zod-messages.ts` の `zodV3DefaultMessage` を `z.config({ customError })` へ。写したのは `invalid_type` ・`too_small` ・`too_big` ・`invalid_value` の 4 種類）。読み込むのはアプリの入口（`main.tsx`）とテストの `setupFiles` の 2 か所。**`{ error }` を書いた規則には効かない。今後足すスキーマも、`{ error }` を書かない限りこの文言を受け継ぐ** |
| b | 既定の文言が画面に出るか | 既定の文言を出す規則は 8 種類あるが、**今の画面の操作からは届かない**（入力欄の `maxLength` ・payload の作りが先に止める）。届くのは `parseComboForm` の直接の呼び手と、`maxLength` の無い入力欄を足したとき |
| c | 有限でない値 | **画面の数値の欄は、有限でない値（`Infinity` ・`-Infinity`）を落とす**（zod 4 の `z.number()` の振る舞い）。範囲の無い `driveGaugeConsumed` も落ちる（zod 3 では通った）。`damage` の `Infinity` は issue 2 件 → 1 件（`Invalid input: expected number, received Infinity`）。**画面からは届かない**（`parseOptInt` ・`parseOptFloat` が有限でない値を `null` にする） |
| d | 必須の欄 | 必須 2 欄（`damage` ・`knockdownAdvantage`）は、キーが無いときも落ちる（zod 4 の object は optional のキー無しを検証しないため、`.nonoptional()` で保った）。振る舞いは zod 3 と同じ |
| e | 確かめ | 表 91 行（コンボ 79 ・タグ 12）＋ `ComboEditor` の読み手の 1 本。`customError` を外すと 31 行が赤。E2E 495（前後で同数）。PR の CI 緑 |

## 3. 反映

`change-report-283.md` を参照。

## 4. 開発者への確認事項

なし（+Infinity は 2026-10-31 に開発者が決定済み）。

---

*以上、CHANGE-283 通知書 v1.0.0。*
