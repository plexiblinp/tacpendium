# CHANGE-296 通知書: `ComboEditorBasicFields` の分割に伴う testid の所在の追随

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-296 |
| サブマイルストーン | **`M52-17`**（TS の波 2＝`ComboEditorBasicFields.tsx` を分ける。指示書 `docs/instructions/M52-17-split-combo-editor-basic-fields.md` v1.0.0） |
| 起票日 | 2026-11-08 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 7 代目） |
| 承認者 | 開発者（Plan §9.4-1＝同じ feature の新しいファイル〔2026-11-08〕）。**振る舞いの変更なし**＝設計書の所在の記述の追随だけ |
| ステータス | **★反映済み（2026-11-08・`D-1293`）＝起票＋同時反映**。`docs/design/testid-convention.md`。`change-report-296.md` |
| 影響設計書 | **`docs/design/testid-convention.md`**（5 行の所在） |
| 採番 | **`296` を消費する**（`D-951`）。**次は `297`** |
| スキーマ変更 | **なし。マイグレ 0 本。新規依存 0** |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-11-08 | 初版（起票＋同時反映）。`D-1293` |

---

## 1. as-built

| testid | 旧の所在 | 新の所在 |
|---|---|---|
| `combo-editor-custom-state-{code}` | `ComboEditorBasicFields.tsx` | `web/src/features/combo/components/CustomStatesSection.tsx` |
| `combo-editor-draft-checkbox` | `ComboEditorBasicFields.tsx` | `web/src/features/combo/components/ComboDraftToggleField.tsx`（**分割の前から描いていたのはこの部品＝所在の列は前から不正確だった**） |
| `combo-editor-image-path` ・`-link` ・`-video-path` | `ComboEditorBasicFields.tsx` | `web/src/features/combo/components/MemoAndLinksSections.tsx` |

---

*以上、CHANGE-296 通知書 v1.0.0。*
