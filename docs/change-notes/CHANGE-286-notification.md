# CHANGE-286 通知書: `cmd/tacpendium` のファイルの構成（`runOnce` の分割の as-built）

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-286 |
| サブマイルストーン | **`M52-09`**（Go の波 5＝`runOnce` を分ける ＋ ミドルウェアの並び順を本物の組み立てで固める。指示書 `docs/instructions/M52-09-split-cmd-runonce.md` v1.0.0） |
| 起票日 | 2026-11-02 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 7 代目） |
| 承認者 | **開発者**（案 A＝`D-1242` ／ Plan＝§9.4-1 新しいファイルへ ・§9.4-2 並び順のテストは段 0〔2026-11-02〕／ Windows の配布物の手動確認 6 点 2026-11-02 通過） |
| ステータス | **★反映済み（2026-11-02・`D-1249`）＝起票＋同時反映**。`SUPP-001` 1.87.0 ・`DES-002` 1.129.0。`change-report-286.md` |
| 影響設計書 | **`SUPP-001`** のディレクトリ構成（`cmd/tacpendium/`）／ **`DES-002`** §4.4（ミドルウェアの組み立ての置き場） |
| 関連 | 設計伝達レポート `docs/handover/design-reports/20261102-m52-09-design-exceptions.md` ／ 完了報告 `docs/progress/M52-09-completion-report.md` ／ レビュー `docs/progress/m52-09-review.md` |
| 採番 | **`286` を消費する**（`D-951`）。**次は `287`** |
| スキーマ変更 | **なし。振る舞い ・API の変更なし。マイグレ 0 本。** |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-11-02 | 初版（起票＋同時反映）。`D-1249` |

---

## 1. 変更の概要

アプリの起動から停止までの関数 `runOnce`（複雑度 32 ・403 行）を、振る舞いを変えずに分けた（12 ・79 行）。`main.go` は 929 → 574 行。設計書が「`main.go`＝設定の読み込み ・マイグレ ・サーバの起動」と書いていた構成を、今のファイルへ合わせる。

## 2. as-built（出典＝設計伝達レポート §1-3 ・§1-5）

| ファイル（`cmd/tacpendium/`） | 持つもの |
|---|---|
| `main.go` | エントリポイント ・`run` ・`runOnce`（各段を順に呼ぶ）・ブラウザの起動 |
| `boot_steps.go` | 設定 ・ログ ・データの置き場 ・DB とマイグレの段 |
| `listen.go` | 待ち受けのポートを決める（既定が埋まっていれば次へ ・再起動の周回は同じポート） |
| `http_chain.go` | Web サーバとミドルウェアの組み立て（`newHTTPEntry`）。並びは `DES-002` §4.4 のとおり＝クライアントの IP → SecurityHeaders → RequestID → Logger → HostAllowlist → CORS → CrossOrigin → Auth → UserContext |
| `routes.go` | ルートの登録（`/api/health` を含む） |
| `serve.go` | 待ち受けから停止まで（常駐 ・トレイ ・シグナル） |

- **ミドルウェアの並び順は本物の組み立てを通すテストが固める**（`middleware_order_test.go`。隣どうし 7 組のうち応答に効く 4 組の入れ替えを検出。見分けられない 3 組〔SecurityHeaders ⇄ RequestID ・RequestID ⇄ Logger ・Auth ⇄ UserContext〕は利用者に見える差が無い）。

## 3. 反映

`change-report-286.md` を参照。

## 4. 開発者への確認事項

なし。

---

*以上、CHANGE-286 通知書 v1.0.0。*
