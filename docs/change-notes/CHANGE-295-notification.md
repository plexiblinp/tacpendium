# CHANGE-295 通知書: `PunishTree` の分割に伴う所在の追随（「`PunishTree.tsx` に同居」の記述）

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-295 |
| サブマイルストーン | **`M52-21`**（TS の波 6＝`PunishTree.tsx` を分ける。指示書 `docs/instructions/M52-21-split-punish-tree.md` v1.0.0） |
| 起票日 | 2026-11-08 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 7 代目） |
| 承認者 | 開発者（Plan §9.4-1＝同じ feature の新しいファイル〔2026-11-08〕）。**振る舞いの変更なし**＝設計書の所在の記述の追随だけ |
| ステータス | **★反映済み（2026-11-08・`D-1292`）＝起票＋同時反映**。`DES-005` 2.164.0。`change-report-295.md` |
| 影響設計書 | **`DES-005`** §5.6 項目 12 の確定反撃の注記（「(i) (ii) とも探す側の `PunishTree.tsx` に同居」） |
| 採番 | **`295` を消費する**（`D-951`）。**次は `296`** |
| スキーマ変更 | **なし。マイグレ 0 本。新規依存 0** |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-11-08 | 初版（起票＋同時反映）。`D-1292` |

---

## 1. 変更の概要

`M52-21` が `PunishTree.tsx` を振る舞いを変えずに 10 ファイルへ分けた。(ii) `adopted` ／ `unreachable` のトグルは `PunishStarterRow.tsx` と `usePunishTreeActions.ts` へ移った。⇒ ファイル名の単位の記述を、部品群の単位（`web/src/features/punish/components/` の `PunishTree` 以下）へ直す。

## 2. as-built

| 設計書の行 | 旧 | 新 |
|---|---|---|
| `DES-005` の確定反撃の注記 | 「(i) (ii) とも探す側の `PunishTree.tsx` に同居している」 | 「(i) (ii) とも探す側の結果ツリー（`web/src/features/punish/components/` の `PunishTree` 以下）に同居している」 |

## 3. 反映

`change-report-295.md` を参照。

---

*以上、CHANGE-295 通知書 v1.0.0。*
