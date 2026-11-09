# CHANGE-276 通知書: ビルドに使う Go を 1.26.10 へ ・Node の版を修正版へパッチまで固定（eMudhra の中間 CA の鍵の漏えい）

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-276 |
| サブマイルストーン | **緊急対応**（`D-1193` ・`D-1194` ・`D-1199` ・`D-1200`。サブ番号なし。投入プロンプト `docs/handover/session-prompts/20261021-emudhra-go-1-26-10.md` ・`20261022-emudhra-node-update.md`） |
| 起票日 | 2026-10-22 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 6 代目） |
| 承認者 | **開発者**（緊急対応の依頼 2026-10-21 ・追加連絡 2026-10-22。Node の下限 22＝開発者の承認。devContainer の再ビルドと PR の CI の緑＝開発者が確かめた 2026-10-22） |
| ステータス | **★反映済み（2026-10-22・`D-1200`）＝起票＋同時反映**。`DES-001` 1.14.0。`change-report-276.md` |
| 影響設計書 | **`DES-001`** §2（技術スタック表の Go の行 ・Go の版の二層の表 ・Node の版の記述） |
| 関連 | 設計伝達レポート `docs/handover/design-reports/20261022-emudhra-response-design-exceptions.md` ／ 完了報告 `docs/progress/20261022-emudhra-node-update-completion-report.md` ／ `CHANGE-160`（Go の版の二層管理）・`CHANGE-266`（前回の `toolchain` の上げ） |
| 採番 | **`276` を消費する**（`D-951`）。**次は `277`** |
| スキーマ変更 | **なし。マイグレ消費 0 本。API ・画面の変更なし。新規依存 0**（版の変更は依頼による例外） |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-10-22 | 初版（起票＋同時反映）。`D-1200` |

---

## 1. 変更の概要

eMudhra（emSign）の中間 CA 8 枚の鍵が漏えいした（2026-10）。予防として、**ビルドに使う Go を `1.26.10`**（`crypto/x509` が該当の鍵の鎖を拒む）、**Node を `22.23.4`**（同梱の証明書の更新と拒否）へ上げた。本体のアプリの外向きの通信は更新の確認の 1 経路だけで、案内先は公式のページに限られている（`DES-002` §10.1）＝実害の見込みは低い。

## 2. as-built（出典＝設計伝達レポート §1-1）

| # | 面 | as-built |
|---|---|---|
| a | `go.mod` | `toolchain go1.26.10`。`go 1.26.4` は据え置き |
| b | CI の Node | `setup-node` 5 か所を `node-version: 22.23.4`（パッチまで固定） |
| c | devContainer の Node | ベースのイメージは替えず、公式の配布物を ARG に固定したハッシュで照合して上書き ・版を `node --version` で確かめる |
| d | 文書 | `AGENTS.md` §2 ・`DEVELOPMENT.md`（Go 1.26.10 ・Node の下限 22） |
| e | 確かめ | go test ok 70 ／ debug 71 ・Vitest 3511 ・E2E 487 ・devContainer の再ビルド（Node 22.23.4 ・Go 1.26.10 ・verify-env 21/21）・PR の CI 緑（pr-checks ・security-vuln） |

## 3. 反映

`change-report-276.md` を参照。

## 4. 開発者への確認事項

なし。pnpm 9 系の高い勧告は別件（followup `pnpm-9-unsupported-high-advisories`・`D-1200`）。

---

*以上、CHANGE-276 通知書 v1.0.0。*
