# CHANGE-330 通知書: react-router を 7 系へ（`react-router-dom` → `react-router`・`useTransitions={false}`）／ Go の toolchain を go1.26.12 へ

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-330 |
| サブマイルストーン | **`M70-01`**（指示書 `docs/instructions/M70-01-react-router-v7.md` v1.1.0。追補 A＝`D-1442`） |
| 起票日 | 2026-12-20 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 10 代目） |
| 承認者 | 開発者（`D-1440` ・`D-1442` ／ Plan の承認 2026-12-20 ／ `useTransitions={false}` を残す決定 2026-12-20） |
| ステータス | **★反映済み（2026-12-20・`D-1446`）＝起票＋同時反映**。`DES-001` 1.18.0 ・`DES-005` 2.193.0 ・`SUPP-001` 1.93.0 ・`AGENTS.md` §2。`change-report-330.md` |
| 影響設計書 | **`DES-001`** §2（ビルドに使う Go）／ **`DES-005`** §5.6 「戻る」の判定材料 ／ **`SUPP-001`** 第三者の表（ルータ）／ `AGENTS.md` §2 |
| 採番 | **`330` を消費する**（`D-951`）。**次は `331`** |
| スキーマ変更 | **なし。マイグレ 0 本。API の変更なし。** 依存＝`react-router-dom@6` ・`react-router@6` ・`@remix-run/router` を外し、`react-router@7.18.8` ・`cookie` ・`set-cookie-parser`（3 つとも MIT）が入った。`go.mod` は `toolchain` の 1 行だけ |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-12-20 | 初版（起票＋同時反映）。`D-1446` |

---

## 1. as-built（`M70-01` 設計伝達レポート §1）

| 箇所 | 中身 |
|---|---|
| ルータ | **react-router 7（宣言モード＝`<BrowserRouter>` ＋ `<Routes>`）**。パッケージは `react-router` に一本化（`^7.18.8`）。ルートの定義 ・離脱ガード ・`<Navigate>` は不変 |
| 状態の更新 | **ルータを作る所の全部に `useTransitions={false}`**（本番 `web/src/main.tsx` 1 ・テスト 71）＝6 系と同じ同期の更新（URL の反映が先）。開発者が「残す」と決めた（2026-12-20）。jsdom では外すとコンボ一覧の「最後のページの最後の 1 件を消す」で 1 ページ目へ飛ぶ。実ブラウザでは 5 回とも再現しなかった（競合であり必ずではない） |
| 履歴の判定 | 「戻る」の判定材料 `history.state.idx` は 7 系でも同じ（7 系は `masked` も持つ）。`<Link>` の `data-discover` 属性はそのまま受けた |
| 容認の表 | `scripts/vuln-exclusions.tsv` から react-router の 4 行を外した（残りは i18next の 1 行）。`SECURITY.md` の 2 行も外した |
| Go の toolchain | **`go1.26.12`**（旧 `go1.26.11`）。理由＝標準ライブラリの勧告 5 件（`GO-2026-7037` ・`7039` ・`7049` ・`7051` ・`7052`）。`go` 行 ・`require` ・`go.sum` は不変。devContainer ・`DEVELOPMENT.md` ・台帳 `dependency-pin-ops.md` #2 を揃えた。CI は `go-version-file: go.mod`。**勧告が消えたかは PR の `security-vuln.yml` の緑で確かめる** |

## 2. 反映

`change-report-330.md` を参照。

---

*以上、CHANGE-330 通知書 v1.0.0。*
