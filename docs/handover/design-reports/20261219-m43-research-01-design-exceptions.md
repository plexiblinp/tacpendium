# 設計伝達レポート（例外レポート）: M43-RESEARCH-01 SF6 2026-12-17 の調整をデータに効く変更として洗い出す

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-12-19（調査を走らせたセッション内で作成） |
| 指示書 | `docs/instructions/M43-RESEARCH-01-sf6-1217-balance-changes.md` v1.0.0 |
| 実装コミット | ブランチ `claude/gifted-feynman-t95r6n`（起点 `ce179c4`＝途中で開発者の指示により `origin/main` を早送りで取り込んだ点）。文書だけのコミット 11 本＋本書。リモートへ反映済み |
| 関連 | 調査報告 `docs/progress/M43-RESEARCH-01-report.md`（本調査の完了報告にあたる。§9.1〜§9.12 が開発者の回答と実測の反映）／ 一覧 `docs/progress/M43-RESEARCH-01-files/change-list.html` ／ 回答フォーム `answer-form.html` ／ 再検証チェックリスト `recheck-checklist.html` |
| レビューの集計 | レビューなし（指示書「レビュー：不要」）。代わりに開発者が再検証チェックリストで全 92 行を確かめた（3 回の往復で全行が一致または決定） |
| マイグレ | なし（read-only） |

本書は ①製造が独自に確定した実装仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。**最重要は §1-1（`M43-17` へ渡す最終の変更一覧）と §1-3 ・§4-1（飛び道具の持続は全体で頭打ちという、設計書に無い約束。アルジュンの息吹の円筒で破れた＝設計判断が要る）。** §2 は 1 件（手順上のもの）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 `M43-17` へ渡す最終の変更一覧（開発者の回答 ・実測 ・再検証をすべて反映した後）

設計卓は調査報告を読まないため、`M43-17` の起票に要る行をここへ全部置く。「種類」＝元技（本文の変更）／連動（ラッシュ版。§1-2 の規則で計算）／新しい行（move_code ・技名は未定）／書かない（確かめた結果、値は今のまま）。値はすべて開発者の再検証チェックリストで一致 ・決定済み。

| キャラ | move_code | 列 | 今 | 新 | 種類 |
|---|---|---|---|---|---|
| alex | standing_heavy_kick_holding | on_block | 2 | 3 | 元技 |
| alex | rush_standing_heavy_kick_holding | on_block | 6 | 7 | 連動 |
| arjun | breathing_ring | active | 32 | 32（据え置き） | 書かない（値は今のまま） |
| arjun | breathing_ring | total | 48 | 48（据え置き） | 書かない（値は今のまま） |
| arjun | rush_breathing_ring | active / total | 32 / 59 | 32 / 59（据え置き） | 書かない（値は今のまま） |
| arjun | breathing_ring_od | active | 32 | 34 | 元技 |
| arjun | breathing_ring_od | startup | 17 | 15 | 元技 |
| arjun | breathing_ring_od | total | 48 | 48（据え置き） | 書かない（値は今のまま） |
| arjun | rush_breathing_ring_od | startup / active / total | 28 / 32 / 59 | 26 / 34 / 59 | 連動 |
| blanka | aerial_rolling_attack_od | recovery / total / on_block | 15 / 40 / 1 | 19 / 44 / -3 | 元技 |
| blanka | lightning_beast_od_aerial_rolling_attack | recovery / total / on_block | 15 / 40 / 1 | 19 / 44 / -3 | 元技 |
| c_viper | crouching_medium_kick | recovery / total | 17 / 27 | 19 / 29 | 元技 |
| c_viper | rush_crouching_medium_kick | recovery / total | 17 / 38 | 19 / 40 | 連動 |
| chun_li | hakkei | on_block | -1 | 1 | 元技 |
| chun_li | rush_hakkei | on_block | 3 | 5 | 連動 |
| chun_li | serenity_stream_cancel | active / total | 37 / 37 | 32 / 32 | 元技 |
| chun_li | sa1_aerial_kikosho | on_block | -20 | -18 | 元技 |
| dee_jay | waning_moon | on_block | 1 | 2 | 元技 |
| e_honda | crouching_medium_punch | on_hit | 3 | 5 | 元技 |
| e_honda | rush_crouching_medium_punch | on_hit | 7 | 9 | 連動 |
| e_honda | crouching_heavy_punch | startup | 11 | 10 | 元技 |
| e_honda | crouching_heavy_punch | active | 4 | 5 | 元技 |
| e_honda | rush_crouching_heavy_punch | startup / active | 22 / 4 | 21 / 5 | 連動 |
| ed | crouching_light_punch | on_hit | 3 | 4 | 元技 |
| ed | rush_crouching_light_punch | on_hit | 7 | 8 | 連動 |
| elena | trunk_slap_2hits | on_block | -11 | -17 | 元技 |
| ingrid | crouching_medium_kick | on_hit | 1 | 2 | 元技 |
| ingrid | rush_crouching_medium_kick | on_hit | 5 | 6 | 連動 |
| ingrid | sun_flare_lv1 | active | 6 | 8 | 元技 |
| ingrid | sun_flare_lv1 | recovery | 21 | 19 | 元技 |
| ingrid | rush_sun_flare_lv1 | active | 6 | 8 | 連動 |
| jamie | intoxicated_assault_1hit | on_block | -11 | -10 | 元技 |
| ken | standing_heavy_kick | on_block | -5 | -4 | 元技 |
| ken | rush_standing_heavy_kick | on_block | -1 | 0 | 連動 |
| ken | crouching_light_kick | chain_cancel_total | 13 | 12 | 元技 |
| ken | forward_step_kick | on_hit | 3 | 2 | 元技 |
| kimberly | standing_heavy_kick | on_block | 2 | 3 | 元技 |
| kimberly | rush_standing_heavy_kick | on_block | 6 | 7 | 連動 |
| kimberly | hisen_kick | on_block | -3 | -2 | 元技 |
| kimberly | rush_hisen_kick | on_block | 1 | 2 | 連動 |
| lily | crouching_medium_punch | startup | 8 | 7 | 元技 |
| lily | crouching_medium_punch | total | 28 | 27 | 元技 |
| lily | crouching_medium_punch | on_block | -3 | -2 | 元技 |
| lily | rush_crouching_medium_punch | startup / total / on_block | 19 / 39 / 1 | 18 / 38 / 2 | 連動 |
| lily | horn_breaker | recovery / total | 18 / 35 | 20 / 37 | 元技 |
| lily | rush_horn_breaker | recovery / total | 18 / 46 | 20 / 48 | 連動 |
| m_bison | crouching_heavy_punch | on_block | -9 | -4 | 元技 |
| m_bison | rush_crouching_heavy_punch | on_block | -5 | 0 | 連動 |
| mai | crouching_medium_punch | on_hit | 5 | 4 | 元技 |
| mai | rush_crouching_medium_punch | on_hit | 9 | 8 | 連動 |
| manon | degage_heavy | on_block | -9 | -10 | 元技 |
| manon | rush_degage_heavy | on_block | -9 | -10 | 連動 |
| ryu | standing_heavy_punch | on_block | -2 | -3 | 元技 |
| ryu | rush_standing_heavy_punch | on_block | 2 | 1 | 連動 |
| ryu | standing_heavy_kick | on_block | 1 | 3 | 元技 |
| ryu | rush_standing_heavy_kick | on_block | 5 | 7 | 連動 |
| ryu | high_double_strike | on_block | -8 | 3 | 元技 |
| terry | sa2_twin_geyser | total / recovery | 70 / 43 | 69 / 42 | 元技 |
| yasmine | standing_heavy_punch | damage | 800 | 900 | 元技 |
| yasmine | rush_standing_heavy_punch | damage | 800 | 900 | 連動 |
| yasmine | bayani_od_alon | on_block | -1 | 1 | 元技 |
| yasmine | talim_ng_hangin_od | startup | 20 | 17 | 元技 |
| yasmine | talim_ng_hangin_od | total | 49 | 46 | 元技 |
| yasmine | rush_talim_ng_hangin_od | startup / total | 31 / 60 | 28 / 57 | 連動 |
| yasmine | linya_ng_liwanag | startup | 22 | 20 | 元技 |
| yasmine | linya_ng_liwanag | total | 54 | 52 | 元技 |
| yasmine | rush_linya_ng_liwanag | startup / total | 33 / 65 | 31 / 63 | 連動 |
| yasmine | （新しい行）リニャ ホールド版 | startup / active / recovery / total | — | 22 / 13 / 20 / 54 | 新しい行 |
| zangief | siberian_express | recovery / total | 41 / 70 | 55 / 84 | 元技 |
| zangief | siberian_express_od | recovery / total | 44 / 68 | 55 / 79 | 元技 |
| zangief | rush_siberian_express | recovery / total | 41 / 81 | 55 / 95 | 連動 |
| zangief | rush_siberian_express_od | recovery / total | 44 / 79 | 55 / 90 | 連動 |
| zangief | german_suplex | startup | 5 | 8 | 元技 |
| zangief | german_suplex | total | 30 | 33 | 元技 |
| zangief | brain_buster | startup | 5 | 8 | 元技 |
| zangief | brain_buster | total | 30 | 33 | 元技 |
| e_honda | crouching_heavy_punch | recovery / total | 19 / 33 | 18 / 32 | 元技 |
| e_honda | rush_crouching_heavy_punch | recovery / total | 19 / 44 | 18 / 43 | 連動 |
| ingrid | rush_sun_flare_lv1 | recovery | 21 | 19 | 連動 |
| yasmine | （新しい行）リニャ ホールド版(ラッシュ) | startup / active / recovery / total | — | 33 / 13 / 20 / 65 | 新しい行 |
| ed | （新しい行）弱 最大ホールド | 新しい行 startup / active / recovery / total | — | 89 / 5 / 24 / 117 | 新しい行 |
| ed | （新しい行）中 最大ホールド | 新しい行 startup / active / recovery / total | — | 89 / 5 / 24 / 117 | 新しい行 |
| ed | （新しい行）強 最大ホールド | 新しい行 startup / active / recovery / total | — | 89 / 10 / 19 / 117 | 新しい行 |
| ed | （新しい行）弱 最大ホールド(ラッシュ) | 新しい行 startup / active / recovery / total | — | 100 / 5 / 24 / 128 | 新しい行 |
| ed | （新しい行）中 最大ホールド(ラッシュ) | 新しい行 startup / active / recovery / total | — | 100 / 5 / 24 / 128 | 新しい行 |
| ed | （新しい行）強 最大ホールド(ラッシュ) | 新しい行 startup / active / recovery / total | — | 100 / 10 / 19 / 128 | 新しい行 |
| ed | （新しい行 3 本） | on_hit / on_block / damage | — | 弱 ・中＝空欄（ダウン）/ 4 / 1200 ／ 強＝空欄 / 空欄 / 1200 | 元技 |

- 件数：元技 49 ・連動 26 ・新しい行 8（ヤスミン 2 本 ・エド 6 本。最後の行は、エドの新しい行 3 本とそのラッシュ版 3 本に共通の有利 ・ダメージ）・書かない 4。
- **共通（コード）**：`internal/service/punishfinder/constants.go` の `justParryExcludedCodes` に `drive_impact` を足す（Q1＝開発者の回答 (a)）。今は `drive_reversal` だけ。ジャストパリィタブの有利は `opponent_move.recovery`（`internal/model/punish.go`）で、`drive_impact` の 35 がそのまま有利になっていた。`drive_impact` を参照するテストは 20 本ほどある（`punishfinder/m43_12_*` ・e2e `m43-12-drive-impact-punish.spec.ts` 等。期待が動きうる。中身は未確認）。
- **ケン しゃがみ弱K `chain_cancel_total` 13 → 12**：開発者の再計測（`docs/seed-data/M19-OPS-01-chain-measurement-manual.md` 準拠）。しゃがみ弱K を親にした 3 本（子＝立ち弱P ・しゃがみ弱P ・しゃがみ弱K）が予測どおり 12 で一致、単発 5/3/10/17 は不変、立ち弱P（9）・しゃがみ弱P（10）も不変。⇒ `character_data/chain-cancel-measurements.md` の値の正本（ケン Crouch LK）と再実測ログ（`M19-DESIGN-09` §4.2 の項目）への記録も `M43-17` で行う。
- **書き先の前提**（調査報告 §6 の要点）：`000004` ・`000015` ・`000017` は固定済み（`internal/migrationpin/applied.sha256`）⇒ 値の変更は新しい連番の手書き UPDATE マイグレ（先例 `000011`）。`TestRun_HEAD_SeedValuesMatchCSV`（`internal/infra/migration/csv_db_sync_test.go`）が CSV と DB の 10 列を突き合わせる ⇒ CSV と UPDATE は同じ手番で直す。同じファイルの `TestCSVAndDBAgreeOnFrameCostColumns` は `last_changed_game_version` も見る。新しい行は INSERT になり、`seedgen` が出さない列（`is_projectile` 等）の扱いも要る。

### 1-2 ラッシュ版の値の規則（実測）⇒ `DES-003` のラッシュ版の節に、通常技 ・特殊技の規則を明文化してほしい

CSV の全ラッシュ行 1,187 行で測った。

- 必殺技のラッシュ版（659 行）：`startup` ・`total` ＝元技 +11、ほかは元技のまま（指示書 §1.1 の記述どおり）。
- **通常技 ・特殊技のラッシュ版（528 行）：`startup` ・`total` ＝元技 +11、`on_hit` ・`on_block` ＝元技 +4、ほかは元技のまま**。指示書 §1.1 の書き方は必殺技の規則だけで、通常技 ・特殊技の +4 が読み取れない。`000017` 冒頭の注記（「一律 +4F」）とは合う。
- 規則から外れる行（今回の変更には含まれない）：`unique` で有利 +0 が 6 行（alex `slashing_elbow` 系 ほか）・`on_block` +0 が 3 行（alex `shoulder_launcher` ・`air_stampede` ほか）・`aki` `rush_chi_wen`（`recovery` −1 ・`total` +10）・`ken` `rush_standing_medium_kick`（`on_block` +3）。

### 1-3 飛び道具の持続は「本人の全体で頭打ち」になっている（設計書に無い約束）⇒ `DES-003` §3.3 に明文化するか、§4-1 の判断で改める

- `internal/seedgen/model.go:7` が `total`＝`startup`＋`active`−1＋`recovery` で検算し、合わない行を落とす。CSV の飛び道具（`is_projectile=true`）352 行はすべてこの式を満たす。⇒ 飛び道具の `active` は画面に残る長さではなく、本人の全体から逆算した値（`total`−`startup`＋1、`recovery`＝0）である。例：リュウ 弱波動拳 16/32/0/47。
- 一方 `internal/service/setplay/service.go:169` の `NMax` の注記は「画面に残る弾の硬直を持続扱いしている target」と書き、セットプレイの重ねの窓（`setplay.go` の N ≤ `active`）は `active` を使う。⇒ 本人より長く残る飛び道具は、重なる窓が実際より短く計算される。
- **実例（開発者の実測 12/19）**：アルジュン 息吹の円筒。本人の全体は通常 ・OD とも 48（本文の「持続 +5」から式で出した全体 53 ・51 は誤りだった）。円筒が残る長さは、起き攻め有利を 1F ずつずらした実測で、通常＝+57 で重なり +58 で重ならない ⇒ 最後のフレーム 58 ・持続 42（発生 17）、OD＝+92 で重なり +93 で重ならない ⇒ 最後のフレーム 93 ・持続 79（発生 15。開発者が確認）。今の形では `active` を 32 ・34 までしか持てない（§1-1 の表はこの暫定値）。

### 1-4 ホールド技の発生の規則（実測）⇒ 入力ノート（`docs/seed-data/`）か `DES-003` の注記へ

エド サイコフリッカー：ホールド版の発生＝ホールド時間＋5（弱 26F ⇒ 31 ・中 ・強 30F ⇒ 35。今の CSV と同じ値で、変更なし）。最大ホールド版（新しい行）は、自動で出るまでの 84F（本文）＋5 ＝発生 89 で、式（89＋5−1＋24＝117 ・89＋10−1＋19＝117）とも合う。強は地上の相手に当たらないので `on_block` も空欄（ヒットはダウンで空欄＝既存の約束どおり）。

---

## §2 契約・設計に反する独自判断

### 2-1 read-only の調査で、報告 ・HTML をコミットしてリモートへ反映した

- 何に反したか：`/rsch`（`.claude/commands/research_plan.md`）の read-only の運用（Git へ書かない読み）。
- なぜ：セッションの Stop フックが未コミットの変更のコミットとリモート反映を求めた。クラウド実行でコンテナが回収されると成果物が消え、設計卓も HEAD で読めないため従った（開発者には会話中に伝えた）。
- 実装：書いたのは `docs/progress/` 配下（報告 ・HTML 3 本 ・`progress-log.md` の索引行）と本書だけ。`character_data/` ・ソース ・テスト ・`migrations/` ・`docs/design/` ・`followup-backlog.md` の差分は空（§5）。
- 裁定してほしいこと：調査系コマンドの「read-only」を「成果物のコミット ・リモート反映は可」と読み替えてよいか（`research_plan.md` の文言の補正）。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点（`M43-17` に効くものだけ）

| 件 | 確定 |
|---|---|
| Q1 インパクトのジャストパリィ | (a) `justParryExcludedCodes` へ `drive_impact` を足す |
| 調整なしのキャラ（ルーク ・マリーザ ・JP ・ジュリ ・キャミィ ・ダルシム ・ラシード ・AKI ・豪鬼 ・ガイル） | C の行は反映しない（ダルシムのドライブリバーサル＝CSV の外の行も反映しない） |
| マノン 強デガジェ | `on_block` だけ（立ち ・しゃがみの硬直差は扱わない）。`on_hit` の 2 行は取り下げ |
| ケン SA3 ・CA の専用版 ／ 舞 夢桜（＝`air_throw`） | 行を作らない ／ 変えない |
| サガット OD タイガーニークラッシュ | 反映しない（本文は「しゃがみガード時」の硬直差で、本アプリは記録していない。CSV の -2 は立ちガードの値で、実測でも -2。§4-4） |
| ザンギエフ シベリアンエクスプレス ・OD | 今の行を書き換える。遠距離版の行は作らない（フレーム消費に使わず、区別する意味も小さい） |
| ザンギエフ 通常投げ | 「投げの発生」＝`startup`。ブレーンバスターもジャーマンと同じ（発生 8 ・全体 33） |
| ディージェイ フェイスブレイカーの初段ののけぞり ／ ヤスミン リニャの 2 段目ガード | 記録しない |
| ジェイミー ジャンプ強K | `active` 12 のまま（4-4-4。真ん中の 4F は判定なしだが持続に数える） |
| 舞 しゃがみ中P | `on_block` -3 のまま |
| 春麗 行雲流水(解除) | 本文の旧値 23F と CSV の 37 は計り方の違い。実測 32 を正とする（`active` ・`total` 37 → 32） |
| E.本田 しゃがみ強P | 全体は実測 32（ラッシュ版 43）⇒ 硬直 19 → 18。有利は持続の始まりからの残り（22F）が同じなので不変 |
| イングリッド サンフレア(Lv1) | 全体は変わらず持続が延びる（実測 21/8/19/47）⇒ 硬直 21 → 19 |
| ブランカ ライトニングビースト版 OD エリアルローリング ／ ヤスミン 強化版＝バヤニ | 変更が及ぶ ／ 同じ技（どちらも A へ） |
| ケン 踏み込み前蹴り | `on_hit` 3 → 2（本文は +1→+2 だが CSV は 3。開発者の確認） |
| ヤスミン リニャ ホールド版 ・エド 最大ホールド版 | 新しい行を作る（値は実測） |

### 3-2 推測で進めた点

- アルジュン 息吹の円筒のラッシュ版の残る長さは元技と同じ（最後のフレームは +11）と仮定した（ラッシュ版の実測なし。§4-1 の判断が出るまで値は使わない）。
- エド 最大ホールド版のラッシュ版 3 本は、必殺技のラッシュ版の規則（§1-2）で計算した（ラッシュ版そのものの実測なし。開発者の再検証では一致）。
- 本文の公式の文は作業ツリーの外（セッションの scratchpad）にだけ写し、コミットしていない。一覧 ・報告の要約は製造の言葉。

---

## §4 設計担当が未把握の残課題 ・申し送り

### 4-1 `projectile-lingering-active`（新規登録の候補）

- 何が起きるか：本人の全体より長く画面に残る飛び道具の持続を、データに持てない（§1-3）。セットプレイの重ねの窓が実際より短くなる（息吹の円筒：持てるのは 32 ・34、実際は 42 ・79）。
- 根拠：`internal/seedgen/model.go:7`（式の検算）／ `internal/service/setplay/setplay.go`（窓 N ≤ `active`）／ 開発者の実測（§1-3）。
- 案（製造は決めない）：(1) 新しい列（例 `lingering_active`。NULL＝`active` と同じ）を足し、セットプレイの重ねる技はそれを持続に使う＝既存の列 ・式の意味は不変、値を入れた行だけ変わる（製造の推奨）。(2) 飛び道具に限り `active` に実際の長さを入れ、式の検算を外す＝列は増えないが、`active` の他の利用先と他の飛び道具の値の意味が揃わなくなる。どちらもスキーマ ・`DES-003` の変更。
- 割付の候補：`M43-17` の前に判断（`M43-17` は暫定値で先に進められる）。他の飛び道具（波動拳など）も本人より長く残るので、全数の再計測が要るかも同時に決める。

### 4-2 `last_changed_game_version` を C だけの技にも付けるか ⇒ **付けない（開発者の回答 2026-12-19）**

- C（攻撃判定 ・補正 ・吹き飛び等。フレームもダメージも変わらない 180 行）には付けない。印を付けるのは §1-1 の表で値が変わる行（元技 ・連動 ・新しい行）だけ。
- 参考：`games.current_data_version` は `2026.08.03.01` のまま（10/13 のアルジュン追加でも上げていない）。`cmd/seedgen -mode game-version` は CSV の印から生成し、版の引き上げも同じマイグレに含む（`internal/seedgen/generate_m2802a.go`）。

### 4-3 新しい行の move_code ・技名（8 本）

- ヤスミン リニャ ホールド版とそのラッシュ版、エド 最大ホールド版 3 本とそのラッシュ版 3 本。名前の型は既存の `psycho_flicker_holding_*` ・`【ホールド】` に揃える候補（例 `psycho_flicker_max_light` ・`【最大ホールド】弱サイコフリッカー`。仮）。新しい行は alias の対投入や件数固定のテストに触れうる（先例 `M19-DESIGN-09` §5 の lily の新規 move 行）。
- 割付の候補：`M43-17`。

### 4-4 サガット OD タイガーニークラッシュ ⇒ **解決（CSV は正しい。開発者の回答 2026-12-19）**

- 本文の変更は「しゃがみガード時」の硬直差で、本アプリはしゃがみ状態の相手へのガードを記録していない。CSV `tiger_knee_crush_od` の `on_block` -2 は立ちガードの値で、立った相手で -2 を実測できた。⇒ 値は変えない（ラッシュ版も -2 のまま）。

### 4-5 既存の記述の古さ（気づきだけ）

- `character_data/seed-progress.md` #11 の「DB 行数 − CSV 行数 ＝ 移動 ＋ 連打版」は、その後 `M31-04` で足された `drive_reversal`（CSV の外 ・32 行）を含まない記述として読める（今の行数は数えていない）。

### 4-6 §J 停止時記録の原稿

なし（停止していない）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff ce179c4..HEAD -- character_data internal migrations docs/design web cmd docs/handover/followup-backlog.md` は空。
- 変更したファイル：`docs/progress/M43-RESEARCH-01-report.md` ・`docs/progress/M43-RESEARCH-01-files/`（HTML 3 本）・`docs/progress/progress-log.md`（索引の追記）と本書だけ。
- `bash scripts/check-progress-log-index.sh`：違反なし。`check-doc-inventory.sh`：本調査のファイルの指摘なし。
- 一覧の「今の値」は CSV と機械で照合した（不一致は想定内の 2 件＝ダルシム `drive_reversal` は CSV に無い ・JP `embrace_od` は空欄）。

---

## §6 CHANGE 起票のたたき台（設計担当向け）

- [ ] `DES-003` ラッシュ版の節：通常技 ・特殊技のラッシュ版の規則（`startup` ・`total` +11 ・`on_hit` ・`on_block` +4）と既知の例外 11 行（§1-2）
- [ ] `DES-003` §3.3：飛び道具の `active` の約束（全体で頭打ち）と、§4-1 の判断の結果（列を足すならその定義 ・`seedgen` が出さない列かどうか ・CSV の列の追加）
- [ ] 入力ノート：ホールド技の発生＝ホールド時間＋5、最大ホールド版を別の行で持つこと（§1-4）
- [ ] `M43-17` の指示書：§1-1 の表 ・共通のコード変更 ・連打キャンセルの記録 ・`last_changed_game_version` は値が変わる行だけ（§4-2）・新しい行の命名（§4-3）
- 番号は起票時に registry で採番。マイグレは作っていない。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映＝設計担当）。

1. **本文が持続 ・発生だけを書く変更で、全体 ・硬直を式から作ると外れる**。本調査では式で出した値が実測で 3 件覆った（E.本田＝発生の変更を式に入れ忘れ ／ イングリッド＝全体は変わらず硬直が減る ／ アルジュン＝本人の全体は変わらず飛び道具だけ延びる）。⇒ 本文が書かない列は「式で A」にせず「B（実測）」に置く。
2. **本文の旧値を CSV と突き合わせる列を一覧に持つと、計り方の違いが早く見つかる**（技全体か初段か ・立ちかしゃがみガードか ・ダウンで空欄か。本調査で 7 件）。旧値が合わない行は、新値も CSV の意味へ読み替えが要る。
3. **何回かに分けて確かめるチェックリストは、行の番号を回をまたいで固定し、済んだ行を既定で隠す**と、2 回目以降は残りだけを回せる（本調査は 83 → 16 → 4 行で閉じた）。

---

*以上。*
