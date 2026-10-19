# CHANGE-269 通知書: 通信の入口の防御——Host の許可リスト ・セキュリティヘッダ ・サーバのタイムアウト

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-269 |
| サブマイルストーン | **`M53-02`** |
| 起票日 | 2026-10-17 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 期） |
| 承認者 | **開発者**（`M53-02` の Plan＝§9.4-1 (a) `allowed_hosts` だけ ・§9.4-2 (a) CSP は Report-Only ・§9.4-3 (c) クリックジャッキング対策は両方 ・LAN の IP は起動時の全私設 IPv4。既定の許可は `D-1129`。手動確認 (a)〜(d) 合格＝2026-10-17） |
| ステータス | **★反映済み（2026-10-17・`D-1156`）＝起票＋同時反映**。`DES-002` 1.120.0 ・`SUPP-001` 1.83.0。`change-report-269.md` |
| 影響設計書 | **`DES-002`** §3.2（起動時の確定）・§4.3（`host_not_allowed`）・§4.4（Host の許可リスト ・8 段 ・「守れないもの」・「副 NIC ・mDNS 名」の前提）・§10 ・§10.2（ヘッダ ・タイムアウト）／ **`SUPP-001`** §5.8（設定ファイル例） |
| 関連 | `docs/instructions/M53-02-http-entry-hardening.md` ／ 設計伝達レポート `docs/handover/design-reports/20261016-m53-02-design-exceptions.md` ／ `CHANGE-250`（CrossOrigin）・`CHANGE-261`（`[update_check]` の起動時に読む型） |
| 採番 | **`269` を消費する**（`D-951`）。**次は `270`** |
| スキーマ変更 | **なし。マイグレ消費 0 本** |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-10-17 | 初版（起票＋同時反映）。`D-1156` |

---

## 1. 変更の概要

**`DES-002` §4.4 が「守れないもの」に挙げていた DNS rebinding を、全経路の入口の Host の許可リストで守る。** あわせて全応答にセキュリティヘッダ（`nosniff` ・クリックジャッキング対策 ・CSP の Report-Only）を付け、サーバのタイムアウトを定める。**既定の許可は狭く**（`localhost` ・`127.0.0.1` ・`::1` ／ lan では起動時の私設 IPv4）、それ以外の名前は `config.toml` の `[server] allowed_hosts` で足す（起動時にだけ読む）。

## 2. as-built（出典＝設計伝達レポート §1）

| # | 面 | as-built |
|---|---|---|
| a | 許可の一覧 | 既定＝`localhost` ・`127.0.0.1` ・`::1` ＋ lan では起動時の全私設 IPv4。足す口＝`[server] allowed_hosts`（配列 ・既定は空 ・`omitempty` ・API に載せない ・不正なら起動を止める）。書ける形＝完全一致 ・IP ・先頭の `*.` ＋ 2 ラベル以上 |
| b | 判定 | ポートを見ない ・大文字小文字を区別しない ・IP は正規形 ・ワイルドカードは前に 1 ラベル以上の後方一致 ・IP にワイルドカードを当てない |
| c | 拒否 | 403 `host_not_allowed`（全経路 ・後段へ入れない）。WARN `http.host_rejected` |
| d | 順序 | SecurityHeaders → RequestID → Logger → HostAllowlist → CORS → CrossOrigin → Auth → UserContext（8 段。構成はモード ・パスワードで変わらない） |
| e | ヘッダ | `X-Content-Type-Options: nosniff` ・`X-Frame-Options: DENY` ・`Content-Security-Policy: frame-ancestors 'none'` ・`Content-Security-Policy-Report-Only`（`DES-002` §10.2 の値） |
| f | タイムアウト | `ReadHeaderTimeout` 5 秒 ・`ReadTimeout` 10 分 ・`WriteTimeout` 10 分 ・`IdleTimeout` 2 分（定数） |

**変えていないこと**＝認証 ・CrossOrigin の判定 ・CORS の許可 Origin。新規依存 0。

## 3. 反映

`change-report-269.md` を参照。

## 4. 開発者への確認事項

なし（Plan ・手動確認で決定済み）。CSP を強制へ進めるのは別のサブ（`DES-002` §10.2 の条件）。

---

*以上、CHANGE-269 通知書 v1.0.0。*
