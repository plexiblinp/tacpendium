# CHANGE-329 通知書: SF6 の 2026-12-17 のバランス調整の反映（版の引き上げは層 A の別マイグレ ・全体の式の例外の一覧 ・ジャストパリィの除外 2 件）

| 項目 | 内容 |
|------|------|
| 通知書ID | CHANGE-329 |
| サブマイルストーン | **`M43-17`**（指示書 `docs/instructions/M43-17-sf6-1217-balance-apply.md`） |
| 起票日 | 2026-12-19 |
| 起票者 | 設計担当 Claude（設計卓・フェーズ5 の 10 代目） |
| 承認者 | 開発者（`D-1438` の決定 ／ Plan の承認 ／ 手動確認 (a)〜(d) 済み〔2026-12-19〕） |
| ステータス | **★反映済み（2026-12-19・`D-1445`）＝起票＋同時反映**。`DES-003` 1.99.0 ・`DES-005` 2.192.0。`change-report-329.md` |
| 影響設計書 | **`DES-003`** §3.1 `games.current_data_version` ・§3.3 `moves.total` の注記 ／ **`DES-005`** 確定反撃の `justParryExcludedCodes` |
| 採番 | **`329` を消費する**（`D-951`）。**次は `330`** |
| スキーマ変更 | **なし**。マイグレ 2 本（`000019_data_sf6_1217_balance`＝層 B ・`moves` だけ ／ `000020_games_version_20261217`＝層 A ・`games` だけ。どちらも DML）。新規依存 0。API の変更なし |

## 更新履歴

| 版 | 更新日 | 更新内容 |
|----|--------|----------|
| 1.0.0 | 2026-12-19 | 初版（起票＋同時反映）。`D-1445` |

---

## 1. as-built（`M43-17` 設計伝達レポート §1 ・§2）

| 箇所 | 中身 |
|---|---|
| 版の引き上げの置き場 | `cmd/seedgen -mode game-version` は印（`moves.last_changed_game_version`＝層 B）と版（`games.current_data_version`＝層 A）を 1 本に出すが、1 本では `scripts/check-migration-license.sh` の規則 (4a) ・(4b) のどちらかで必ず赤になる。⇒ **版の引き上げは層 A のマイグレ（名前に `_data_` を持たない）に分け、印は層 B のマイグレに置く**。生成器の出力から版の文を外すのは `M4317StripGamesBump`（ちょうど 1 か所。0 ・2 か所以上なら止める）。stem に `current_data_version` と書くと部分文字列 `_data_` で層 B へ解決するので書かない（今回は `games_version`） |
| 版の down | 生成器の down は版を戻さない（戻す先を記録していない）。**戻す先が分かっているマイグレは down で戻してよい**＝`000020` は `WHERE current_data_version = '2026.12.17.01'` を条件に `2026.08.03.01` へ戻す（後で上がっていれば触らない） |
| 現在の版 | **`2026.12.17.01`**（印は 72 行） |
| 全体の式の例外 | 「発生 ＋ 持続 − 1 ＋ 硬直 ＝ 全体」の検算には**理由つきの例外の一覧**がある。正本は `internal/seedgen/generate.go` の `totalFormulaExceptions`（キー `<キャラ>/<move_code>`）。今はアルジュンの円筒 4 行（`breathing_ring` ・`_od` ・`rush_*`）＝持続に画面に残るフレームを入れ、全体は本体が動けるまで ・硬直 0（`D-1438` #3）。持続 ＞ 全体の行を読んで壊れる所は無い |
| ジャストパリィの除外 | `justParryExcludedCodes` は **2 件**（`drive_reversal` ・`drive_impact`）。ジャストパリィのタブだけで効き、成立レーン ・手動確認レーンのどちらにも出さない。ガードのタブには出る。列挙定数 `model.MoveCodeDriveImpact` ／ `MOVE_CODE_DRIVE_IMPACT` |
| データ（DES 不要・記録だけ） | 既存の行 64 行 ・値 98 個 ／ 新しい行 8 行（ed `psycho_flicker_max_holding_*` ・yasmine `linya_ng_liwanag_holding` とラッシュ版。command 空 ・`is_derived=true`）／ ケン しゃがみ弱K の `chain_cancel_total` 13 → 12 |

## 2. 契約からの逸脱（受理した）

- マイグレを 2 本にした（Plan の承認は 1 本）。1 本では検査が必ず赤になるため。`000020` は指示書 §4.2 で「使うなら設計卓が払い出した扱い」＝払い出しの範囲内。次に払い出す番号は `000021`。

## 3. 反映

`change-report-329.md` を参照。

---

*以上、CHANGE-329 通知書 v1.0.0。*
