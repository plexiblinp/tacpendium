# フェーズ5 仕分けの一次分け（followup-backlog の機械分類）

| 項目 | 内容 |
|------|------|
| 種別 | 日付つきの運用調査（`docs/process/` の型 `YYYYMMDD-slug`）。**★裁定ではなく、disposition でもない** |
| 作成 | 2026-09-23 ／ フェーズ5 の設計卓（武装中） ／ ボード `D-954` |
| 対象 commit | `8eddb38` の上の作業ツリー（`followup-backlog.md` は `D-949` で表を直した後の状態） |
| 寿命 | **フェーズ5 の軸ごとの RESEARCH が disposition を返したら役目を終える**（その時点で `docs/process/archive/` へ移す候補にする。**消すのは開発者の手番**＝`D-196`） |

---

## 0. 何のための資料か

`D-952` で決まった軸（**品質向上を先に ／ アップデート戦略 ／ インライン編集 ／ 他プレイヤー比較 ／ `B2` ／ 画面品質の MS を予約**＝`D-954`）へ、followup の行を**機械的に**振り分けた一次分けである。**★行の中身を 1 件ずつ読んで判定したものではない。** ⇒ 各軸の RESEARCH（製造担当・read-only）が、行ごとに「失効 ／ 生きている ／ 要判断」を確定する入力として使う。

## 1. 母数（結果より先に書く）

| 数えたもの | 件数 | 出所 |
|---|---:|---|
| `followup-backlog.md` の `\|` で始まる行 | **1,087** | 本走査（2026-09-23） |
| うち状態列を持つ表のデータ行 | **787** | `check-followup-backlog.sh` と同じ判定関数を流用した（件数一致を確認） |
| 　開いている ／ 判定不能 ／ 解決済み | **535 ／ 230 ／ 22** | 同上 |
| **一次分けの対象**（開いている ＋ 判定不能） | **765** | 解決済み 22 行は対象外（`archive-resolved.sh --milestone M41` の手番で退避される見込み） |

**★数えていないもの**＝状態列を持たない表の行（24 行）／ followup 以外の源泉（§4）。

## 2. 分け方

1. **開いている／判定不能／解決済み**は `scripts/check-followup-backlog.sh` の `classify()` をそのまま使った（自作の近似を使わない＝`SUPP-001` §5.5 (11″)）。
2. **軸**は、行の「状態欄より前のセル ＋ 割付欄」に語が当たるかで付けた。**複数当たったら次の優先順の最初を主軸にした**：アップデート戦略 → 誤検知 → 新機能 → リリース → データ → 画面 → i18n → 内部品質 → 文書。**★優先順は「狭い軸を先に取る」ためであり、重要度ではない。** 全軸の当たりは付録の「全軸」列にある。
3. **割付先がクローズ済みか**＝割付欄に `M40` 以下の番号しか現れない行を「割付先クローズ済み」とした。**⇒ その MS がクローズした後も開いたまま残っている行であり、失効の疑いが最も強い**（計測点 `M-210`＝「MS が閉じた」は「割り付けた行が処理された」ではない）。

**★この分け方の限界**——語の当たりは誤分類を含む（例：テストの行が「一覧」という語を含むと画面へ入る）。**⇒ 軸は RESEARCH が確定する。本資料の件数は「どの RESEARCH を何本に割るか」の見積りにだけ使う。**

## 3. 結果

| 主軸 | 件数 | うち割付先クローズ済み（失効疑い） | 割付先の記載なし／MS 以外 |
|---|---:|---:|---:|
| **画面・UX** | 250 | 87 | 163 |
| **データ・seed・SF6 追従** | 187 | 50 | 137 |
| **内部品質・検査・テスト・プロセス** | 158 | 39 | 119 |
| **リリース・配布・CI・公開同期** | 81 | 19 | 62 |
| **文書（利用者向けでない）** | 18 | 3 | 15 |
| **アップデート戦略** | 8 | 2 | 6 |
| **誤検知対策（B2）** | 8 | 0 | 8 |
| **i18n・英語ロケール** | 6 | 2 | 4 |
| **新機能（インライン編集・他プレイヤー比較・エクスポート）** | 1 | 0 | 1 |
| **要判断（どの軸の語にも当たらない）** | 48 | 15 | 33 |
| **計** | **765** | **217** | **548** |

**★読み取れること 3 点**

- **画面・UX が最大の束である（250 行）。⇒ 開発者が求めた「画面品質の MS の予約」（`D-954`）と整合する。** ただし本走査は語で当てているため、実際の画面の不満がどれだけ含まれるかは RESEARCH で確定する。
- **割付先クローズ済みが 217 行ある。⇒ 最初にやるべきは「失効の確認」である**（多くは既に直っている見込み。例＝フェーズ3 初期の friend FB `⑤`〜`⑯` は `M15`〜`M16` 割付のまま開いている）。**★失効を確かめずに新しい MS へ割り付けると、直っている項目を再実装することになる。**
- **アップデート戦略・誤検知・新機能の行は少ない（計 17 行）。⇒ これらは followup の外（`future-notes`・`REQ-001` §7）に本体がある。** followup の件数で優先度を測らないこと。

## 4. followup 以外の源泉（母集団の残り）

| 源泉 | 規模 | 扱い |
|---|---|---|
| `docs/human-notes/Memo_Someday.txt` | `・` で始まる行 256（469 行。2026-09-23 追記 1 件） | **`/memo_someday_cleanup` で状態マーカーを付けてから仕分けに入れる**（整理の道具が既に在る） |
| `docs/human-notes/future-notes/` | 生きているファイル 14 本（INDEX 記載） | **`D-952`＝インライン編集・他プレイヤー比較を採用、HTML エクスポートは後回し。★他は引き続き構想の置き場** |
| `REQ-001` §8 `ISSUE-001`〜`007` | 7 件 | 各 RESEARCH の軸に照らして処遇を 1 行ずつ付ける（`ISSUE-007` モダン操作は後付けの扱いが既存＝`CHANGE-150`） |
| `phase4-overview` §2.2 の射程外 | フェーズ5 送り 102 行 ／ フェーズ6 以降 20 行 | **一次源は `M25-RESEARCH-01` の ledger。★followup の行との重なりは未測定** |
| ボード §4 の開いている保留 | `P-10` / `P-11` / `P-20` / `P-23` / `P-26` / `P-50` / `P-51` / `P-55`（8 件。**`P-34` は要確認**） | `P-50`（`FR702` の基準バージョン）はアップデート戦略・データ追従の軸 ／ `P-55`（技の並び順）は画面品質の軸 |
| `M32-02` が記録した UI の粗 28 件 | 28 件（**処遇未決**＝`progress-summary` §37） | **画面品質の MS の第一候補の入力** |

## 5. 次の手番（設計卓の推し。ただし指定ではない）

1. **失効確認の RESEARCH を最初に 1 本**——割付先クローズ済みの行を中心に、「既に直っているか」だけを実査する（判断を含めない）。**★バックアップ・更新通知の実装の現況**（`D-953`）**と、Go 実行ファイルの誤検知の現況もここへ相乗りできる。**
2. **失効を除いた残りを軸ごとの RESEARCH（1〜3 本）へ**——画面・UX ／ データ・SF6 追従 ／ 内部品質の 3 束が見込み。
3. **要判断（軸なし 48 行）は 0 件にしない。** 開発者判断の束として残す。

## 付録 A. 行ごとの一次分け（765 行）

`行` は `followup-backlog.md` の行番号（2026-09-23・`D-949` の是正後）。**★行番号は編集で動く。同定はスラッグで行うこと。**

| 行 | スラッグ | 節 | 主軸 | 全軸 | 状態判定 | 割付先 |
|---:|---|---|---|---|---|---|
| 38 | `①` | A. friend FB | U | U | 開 | クローズ済み MS |
| 39 | `②` | A. friend FB | U | U | 開 | クローズ済み MS |
| 40 | `③` | A. friend FB | U | U | 開 | クローズ済み MS |
| 41 | `④` | A. friend FB | U | U | 判定不能 | クローズ済み MS |
| 42 | `⑤` | A. friend FB | ? | — | 開 | クローズ済み MS |
| 43 | `⑥` | A. friend FB | ? | — | 開 | クローズ済み MS |
| 44 | `⑦` | A. friend FB | ? | — | 開 | クローズ済み MS |
| 45 | `⑧` | A. friend FB | Q | Q | 開 | クローズ済み MS |
| 46 | `⑨` | A. friend FB | U | U | 開 | クローズ済み MS |
| 47 | `⑩` | A. friend FB | ? | — | 開 | クローズ済み MS |
| 48 | `⑪` | A. friend FB | ? | — | 開 | クローズ済み MS |
| 49 | `⑫` | A. friend FB | U | U | 開 | クローズ済み MS |
| 50 | `⑬` | A. friend FB | U | U | 開 | クローズ済み MS |
| 51 | `⑭` | A. friend FB | ? | — | 開 | クローズ済み MS |
| 52 | `⑮` | A. friend FB | ? | — | 開 | クローズ済み MS |
| 53 | `⑯` | A. friend FB | ? | — | 判定不能 | クローズ済み MS |
| 77 | `F12-3/E-1` | B. §F12 繰越のフェーズ3 再配置 | U | U | 判定不能 | クローズ済み MS |
| 78 | `F12-3/E-3(b)` | B. §F12 繰越のフェーズ3 再配置 | U | UQ | 開 | クローズ済み MS |
| 79 | `F12-2` | B. §F12 繰越のフェーズ3 再配置 | ? | — | 開 | クローズ済み MS |
| 80 | `F12-2` | B. §F12 繰越のフェーズ3 再配置 | I | I | 開 | クローズ済み MS |
| 81 | `F12-4` | B. §F12 繰越のフェーズ3 再配置 | Q | Q | 判定不能 | クローズ済み MS |
| 82 | `F12-7` | B. §F12 繰越のフェーズ3 再配置 | R | RU | 判定不能 | クローズ済み MS |
| 83 | `F12-8` | B. §F12 繰越のフェーズ3 再配置 | ? | — | 開 | クローズ済み MS |
| 84 | `F12-5` | B. §F12 繰越のフェーズ3 再配置 | ? | — | 判定不能 | MS 記載なし |
| 85 | `F12-6` | B. §F12 繰越のフェーズ3 再配置 | Q | Q | 判定不能 | クローズ済み MS |
| 105 | `M14-a` | C. M14 | D | DU | 開 | MS 記載なし |
| 106 | `M14-b` | C. M14 | U | U | 開 | MS 記載なし |
| 107 | `M14-c` | C. M14 | R | RD | 開 | MS 記載なし |
| 108 | `M14-d` | C. M14 | D | D | 開 | MS 記載なし |
| 109 | `M14-e` | C. M14 | R | RDQ | 開 | MS 記載なし |
| 110 | `M14-f` | C. M14 | W | W | 判定不能 | MS 記載なし |
| 111 | `M14-g` | C. M14 | W | W | 開 | MS 記載なし |
| 118 | `M14-CHANGE` | C. M14 | W | W | 判定不能 | MS 記載なし |
| 119 | `M14-03a-backfill→M14-03b` | C. M14 | D | D | 判定不能 | MS 記載なし |
| 120 | `【配布blocker】M14-03bclean-DBseed` | C. M14 | R | RDQ | 判定不能 | MS 記載なし |
| 121 | `M14-03b-seed` | C. M14 | D | DU | 開 | MS 記載なし |
| 122 | `M14-03b-dash-canonical（M16-04由来）` | C. M14 | A | ARDUQ | 開 | MS 記載なし |
| 123 | `M14-03b-target-combo-passthrough（M16-05由来）` | C. M14 | ? | — | 開 | MS 記載なし |
| 124 | `M16-06-notation-followup（M16-06由来）` | C. M14 | R | RUIQ | 開 | MS 記載なし |
| 125 | `M14-03b-custom-states-stock（M16-07由来）` | C. M14 | D | DQ | 開 | MS 記載なし |
| 126 | `combo-csv-io-ken` | C. M14 | R | RDQW | 開 | MS 記載なし |
| 127 | `fe-e2e-throwaway-db` | C. M14 | Q | Q | 開 | MS 記載なし |
| 128 | `pre-dist-e2e-clean` | C. M14 | R | RQ | 開 | MS 記載なし |
| 129 | `NFR406-phase-change` | C. M14 | W | W | 開 | MS 記載なし |
| 130 | `M14-03-is-projectile-backfill（M18-01由来・★必須）` | C. M14 | D | DQ | 判定不能 | MS 記載なし |
| 131 | `M14-03-dash-total-backfill（M18-02由来・★必須）` | C. M14 | D | DUQ | 判定不能 | MS 記載なし |
| 132 | `doc-version-footer-drift（反映ログ§7-3由来・2026-08-01起票）` | C. M14 | W | W | 開 | MS 記載なし |
| 133 | `seedgen-header-provenance（M14-03d由来・2026-08-01起票）` | C. M14 | D | DUQ | 開 | MS 記載なし |
| 134 | `【未seed波の必須前提】未seedキャラはcharactersに存在しない` | C. M14 | D | DQ | 判定不能 | MS 記載なし |
| 135 | `残キャラ網羅表（配布完了定義の現在地・2026-08-01）` | C. M14 | R | RD | 判定不能 | MS 記載なし |
| 156 | `M13-g` | D. M13 | ? | — | 判定不能 | MS 記載なし |
| 157 | `M13-i` | D. M13 | U | UQW | 開 | MS 記載なし |
| 158 | `M13-j` | D. M13 | U | UIQ | 開 | MS 記載なし |
| 209 | `G-1` | G. M17 | D | DU | 開 | クローズ済み MS |
| 210 | `G-2` | G. M17 | U | U | 開 | MS 記載なし |
| 211 | `G-3` | G. M17 | U | U | 判定不能 | MS 記載なし |
| 212 | `G-4` | G. M17 | U | UI | 判定不能 | クローズ済み MS |
| 213 | `G-5` | G. M17 | Q | Q | 判定不能 | クローズ済み MS |
| 214 | `G-6` | G. M17 | Q | Q | 判定不能 | クローズ済み MS |
| 215 | `G-7` | G. M17 | ? | — | 判定不能 | MS 記載なし |
| 216 | `G-8` | G. M17 | U | UQ | 開 | MS 記載なし |
| 217 | `G-9` | G. M17 | W | W | 開 | MS 記載なし |
| 218 | `G-10` | G. M17 | D | D | 開 | クローズ済み MS |
| 219 | `G-12` | G. M17 | U | U | 判定不能 | クローズ済み MS |
| 220 | `G-14` | G. M17 | D | D | 判定不能 | クローズ済み MS |
| 221 | `G-14a` | G. M17 | Q | Q | 判定不能 | クローズ済み MS |
| 222 | `G-14b` | G. M17 | D | D | 判定不能 | クローズ済み MS |
| 223 | `G-15` | G. M17 | ? | — | 判定不能 | クローズ済み MS |
| 248 | `M19-air-only-exclusion（a）` | H. M19 | U | UQ | 開 | MS 記載なし |
| 249 | `M19-safejump-constant（b）` | H. M19 | D | D | 判定不能 | MS 記載なし |
| 250 | `M19-setup-only-filter（c）` | H. M19 | ? | — | 判定不能 | MS 記載なし |
| 251 | `M19-whiff-recovery-filler（d）` | H. M19 | D | DW | 判定不能 | MS 記載なし |
| 252 | `M19-flag-semantics-drift（f）` | H. M19 | D | DUQW | 判定不能 | MS 記載なし |
| 253 | `M19-code-naming-inconsistency（g）` | H. M19 | ? | — | 判定不能 | MS 記載なし |
| 254 | `M19-nonattack-target-exclusion（h）` | H. M19 | ? | — | 判定不能 | MS 記載なし |
| 255 | `moves-frame-model-chain-cancel（i）` | H. M19 | D | DUQ | 判定不能 | MS 記載なし |
| 256 | `moves-frame-model-startup-basis（j）` | H. M19 | D | DUW | 判定不能 | MS 記載なし |
| 257 | `setplay-condition-structuring（k）` | H. M19 | U | UIQW | 判定不能 | MS 記載なし |
| 258 | `des-version-log-body-audit（m）` | H. M19 | U | UQW | 開 | MS 記載なし |
| 259 | `move-derivations-explicit-delete-on-reseed（n）` | H. M19 | D | DQW | 開 | MS 記載なし |
| 260 | `csv-edit-vs-golden-divergence（p）` | H. M19 | D | DUQW | 判定不能 | MS 記載なし |
| 261 | `is-projectile-middle-version-cohort（q）` | H. M19 | D | DUQ | 判定不能 | MS 記載なし |
| 262 | `fk-enforcement-per-connection（l）` | H. M19 | Q | QW | 開 | MS 記載なし |
| 263 | `opponent-state-prerequisite-moves（p）` | H. M19 | D | DQW | 開 | MS 記載なし |
| 264 | `custom-states-head-terminus（q）` | H. M19 | Q | QW | 開 | MS 記載なし |
| 265 | `followup-backlog-symbol-vs-slug` | H. M19 | Q | Q | 開 | MS 記載なし |
| 266 | `seedgen-new-column-emission` | H. M19 | D | DUQ | 開 | MS 記載なし |
| 267 | `fastest-unreachable-c-type-naming-gap` | H. M19 | Q | Q | 開 | MS 記載なし |
| 268 | `supp001-section5-split` | H. M19 | U | UQW | 開 | MS 記載なし |
| 269 | `instruction-id-vs-document-id` | H. M19 | R | RQW | 開 | MS 記載なし |
| 270 | `csv-db-new-column-divergence` | H. M19 | D | DUQ | 開 | MS 記載なし |
| 271 | `overview-section7-inventory-cleanup` | H. M19 | D | DUQW | 開 | MS 記載なし |
| 272 | `des003-status-line-emphasis-imbalance` | H. M19 | Q | QW | 開 | MS 記載なし |
| 273 | `meta-version-cell-accumulates-history` | H. M19 | Q | QW | 開 | MS 記載なし |
| 274 | `board-ruling-measurement-values-errata` | H. M19 | Q | QW | 判定不能 | MS 記載なし |
| 275 | `punishfinder-standalone-exclusion-redesign` | H. M19 | ? | — | 開 | MS 記載なし |
| 276 | `r6-parent-step-consistency-warning` | H. M19 | U | UQ | 開 | MS 記載なし |
| 277 | `tp02-chain-cancel-total-remaining` | H. M19 | Q | Q | 開 | MS 記載なし |
| 278 | `gc2-thunder-kick-parent-reference` | H. M19 | D | D | 開 | MS 記載なし |
| 279 | `notation-expansion-multiple-parents` | H. M19 | D | DUQ | 開 | MS 記載なし |
| 280 | `setup-result-unverified-label` | H. M19 | U | UIW | 開 | MS 記載なし |
| 281 | `combos-query-error-code-split` | H. M19 | ? | — | 開 | MS 記載なし |
| 282 | `instruction-change-column-lacks-subject` | H. M19 | Q | Q | 開 | MS 記載なし |
| 283 | `setup-create-invalid-value-status` | H. M19 | W | W | 開 | MS 記載なし |
| 284 | `combo-put-ignores-setups` | H. M19 | ? | — | 開 | MS 記載なし |
| 285 | `combo-create-response-setups-unused` | H. M19 | U | UQ | 開 | MS 記載なし |
| 286 | `confirmed-conditions-hint-wording` | H. M19 | U | UQW | 開 | MS 記載なし |
| 287 | `verified-conditions-field-duplication` | H. M19 | I | I | 開 | MS 記載なし |
| 288 | `chain-adjacency-across-units` | H. M19 | D | DUQ | 開 | MS 記載なし |
| 289 | `parent-dependent-frame-variance` | H. M19 | D | DQW | 開 | MS 記載なし |
| 290 | `setplay-limitation-notice-grouping` | H. M19 | D | DQ | 開 | MS 記載なし |
| 291 | `emphasis-flanking-violations` | H. M19 | Q | Q | 開 | MS 記載なし |
| 303 | `e2e-sqlite-write-contention（a）` | I. M18 | D | DUQ | 開 | MS 記載なし |
| 304 | `e2e-flaky-isolation（M14-03d由来・2026-08-01起票／2026-08-0` | I. M18 | Q | Q | 開 | MS 記載なし |
| 305 | `global-nav-item-limit（c）` | I. M18 | U | UQ | 判定不能 | MS 記載なし |
| 306 | `hit-type-named-constants（g）` | I. M18 | U | UQW | 判定不能 | MS 記載なし |
| 326 | `builtin-preset-codes-location` | K. M20 | U | UQ | 開 | クローズ済み MS |
| 327 | `recipe-cache-stale-preset-keys` | K. M20 | U | U | 開 | クローズ済み MS |
| 328 | `rush-original-move-code-typo` | K. M20 | D | DUQW | 開 | MS 記載なし |
| 329 | `numeric-aerial-vs-crouching-collision` | K. M20 | Q | QW | 開 | MS 記載なし |
| 330 | `di-injection-missing-detection` | K. M20 | Q | Q | 開 | MS 記載なし |
| 331 | `notation-recompute-combo-cache-tx-read-asymmetry` | K. M20 | D | DQW | 開 | MS 記載なし |
| 332 | `recipe-cache-recompute-scale-unmeasured` | K. M20 | D | DQW | 開 | クローズ済み MS |
| 333 | `seedgen-sqlformat-rename` | K. M20 | D | DW | 開 | クローズ済み MS |
| 334 | `command-hold-two-levels-indistinguishable` | K. M20 | D | DW | 開 | MS 記載なし |
| 335 | `intake-prompt-splits-composite-alias` | K. M20 | W | W | 開 | クローズ済み MS |
| 336 | `physical-input-action-kind-location` | K. M20 | U | UQ | 開 | MS 記載なし |
| 337 | `gamepad-recipe-readout-rename` | K. M20 | U | UQ | 開 | MS 記載なし |
| 338 | `seedgen-down-over-deletion` | K. M20 | D | DUW | 開 | MS 記載なし |
| 339 | `alias-text-en-display-and-reverse-lookup-unimplement` | K. M20 | U | UIQW | 判定不能 | MS 記載なし |
| 340 | `rush-desert-storm-1hits-naming` | K. M20 | D | DUQW | 開 | MS 記載なし |
| 341 | `move-name-display-preset-independent` | K. M20 | U | UQW | 開 | MS 記載なし |
| 342 | `custom-preset-alias-en-editing` | K. M20 | U | UIW | 判定不能 | クローズ済み MS |
| 343 | `command-notation-chain-and-hold` | K. M20 | D | DQW | 判定不能 | クローズ済み MS |
| 344 | `e2e-shared-global-resource-parallel` | K. M20 | D | DUQ | 開 | MS 記載なし |
| 345 | `combo-utils-preset-fallback-comment` | K. M20 | U | UQ | 開 | クローズ済み MS |
| 346 | `gamepad-multiple-pad-switching` | K. M20 | U | U | 開 | MS 記載なし |
| 347 | `controller-complete-input-reorder` | K. M20 | U | UQW | 開 | クローズ済み MS |
| 348 | `baseline-list-snapshot` | K. M20 | R | RUQ | 開 | MS 記載なし |
| 349 | `e2e-flaky-combo-post-500` | K. M20 | Q | QW | 開 | MS 記載なし |
| 350 | `check-browser-storage-keys-stderr-syntax-error` | K. M20 | Q | Q | 開 | MS 記載なし |
| 351 | `distribution-existing-db-migration-failure` | K. M20 | R | RDW | 開 | MS 記載なし |
| 352 | `cloud-e2e-browser-mismatch` | K. M20 | Q | QW | 判定不能 | MS 記載なし |
| 353 | `archive-resolved-index-line-breaks-emphasis-check` | K. M20 | U | UQ | 開 | MS 記載なし |
| 354 | `md-emphasis-baseline-per-lane-drift` | K. M20 | Q | Q | 判定不能 | MS 記載なし |
| 355 | `e2e-suite-rewrites-config-toml-comments` | K. M20 | Q | Q | 開 | MS 記載なし |
| 356 | `config-toml-example-port-mismatch` | K. M20 | R | RQ | 開 | MS 記載なし |
| 357 | `e2e-flaky-m18-03c-drainage` | K. M20 | Q | Q | 開 | MS 記載なし |
| 358 | `§Jへの索引3件（本文は複製しない）` | K. M20 | ? | — | 判定不能 | MS 記載なし |
| 362 | `command-icon-annotation` | K. M20 | D | DQ | 開 | クローズ済み MS |
| 380 | `config-toml-example-vs-supp001-5-8` | L. M22 | R | RW | 開 | MS 記載なし |
| 381 | `updated-at-version-desync-on-recipe-cache` | L. M22 | ? | — | 判定不能 | クローズ済み MS |
| 382 | `pnpm-audit-wait-frontend-deps` | L. M22 | Q | Q | 開 | クローズ済み MS |
| 383 | `govulncheck-not-installed` | L. M22 | Q | Q | 開 | MS 記載なし |
| 384 | `password-input-validation-missing〔★2026-08-16完了＝D-41` | L. M22 | U | UQW | 開 | クローズ済み MS |
| 385 | `user-rename-ui-not-wired〔★2026-08-16完了＝D-419。useRena` | L. M22 | U | UQW | 開 | クローズ済み MS |
| 386 | `user-delete-not-provided` | L. M22 | ? | — | 開 | MS 記載なし |
| 387 | `auth-logout-not-exposed-in-ui〔★2026-08-16完了＝D-419。us` | L. M22 | U | UQ | 開 | クローズ済み MS |
| 388 | `startup-serial-roundtrips` | L. M22 | D | DU | 開 | MS 記載なし |
| 389 | `header-nav-links-not-i18n` | L. M22 | U | UI | 開 | MS 記載なし |
| 390 | `wizard-step-file-naming-drift` | L. M22 | U | UQ | 開 | MS 記載なし |
| 406 | `modal-open-still-prevents-key-default` | M. M21-07 | U | UW | 開 | クローズ済み MS |
| 407 | `e2e-m18-03b-uniqueness-key-mismatch` | M. M21-07 | D | DQ | 開 | MS 記載なし |
| 408 | `physical-input-edge-sync-triplication` | M. M21-07 | Q | Q | 開 | クローズ済み MS |
| 420 | `auth-anyone-can-set-initial-password-while-off` | N. M22-01 | ? | — | 判定不能 | クローズ済み MS |
| 421 | `auth-setpassword-toctou` | N. M22-01 | ? | — | 開 | MS 記載なし |
| 422 | `auth-unauthenticated-kdf-cost` | N. M22-01 | Q | Q | 判定不能 | クローズ済み MS |
| 423 | `auth-unprotected-paths-are-method-agnostic` | N. M22-01 | ? | — | 開 | MS 記載なし |
| 424 | `claude-md-ctx-convention-exception` | N. M22-01 | Q | Q | 開 | クローズ済み MS |
| 425 | `combo-deps-adapter-stale-comment` | N. M22-01 | Q | Q | 開 | MS 記載なし |
| 455 | `instruction-total-counts-stale-at-start` | O. M22-03 | Q | QW | 判定不能 | クローズ済み MS |
| 456 | `put-key-change-loser-gets-404-not-409` | O. M22-03 | U | UQW | 判定不能 | クローズ済み MS |
| 457 | `tag-delete-cascades-combo-tags-without-version-bump` | O. M22-03 | D | DQW | 判定不能 | MS 記載なし |
| 458 | `api-error-codes-not-centralized` | O. M22-03 | U | UIQ | 開 | クローズ済み MS |
| 472 | `promote-to-final-shows-raw-server-message` | P. M22-04 | U | U | 開 | クローズ済み MS |
| 473 | `mycombo-status-update-fails-silently` | P. M22-04 | U | UQ | 判定不能 | クローズ済み MS |
| 474 | `raw-error-body-shown-in-generic-error-display` | P. M22-04 | U | UQ | 開 | MS 記載なし |
| 475 | `mycombo-status-update-fails-silently` | P. M22-04 | U | U | 開 | クローズ済み MS |
| 476 | `duplicate-warning-lacks-link-to-existing-combo` | P. M22-04 | W | W | 開 | MS 記載なし |
| 477 | `e2e-combo-duplicate-path-never-exercised` | P. M22-04 | Q | Q | 判定不能 | MS 記載なし |
| 478 | `i18n-missing-key-not-detected` | P. M22-04 | U | UIQ | 開 | クローズ済み MS |
| 479 | `login-screen-lacks-charset-guidance` | P. M22-04 | U | UQW | 開 | クローズ済み MS |
| 480 | `trimspace-charset-differs-go-vs-js` | P. M22-04 | U | UQ | 開 | MS 記載なし |
| 481 | `fetchjson-throws-plain-error` | P. M22-04 | U | U | 開 | クローズ済み MS |
| 497 | `middleware-chain-order-not-covered-by-tests` | Q. M22-05 | U | UQ | 開 | クローズ済み MS |
| 498 | `cloud-env-cannot-start-lan-mode` | Q. M22-05 | Q | Q | 判定不能 | クローズ済み MS |
| 499 | `cors-allowed-headers-omits-x-user-id` | Q. M22-05 | U | UW | 開 | MS 記載なし |
| 500 | `playwright-single-spec-needs-pw-executable-path` | Q. M22-05 | Q | Q | 開 | MS 記載なし |
| 514 | `alias-dictionary-enrichment-blocked-by-one-alias-per` | R. M22-06 | D | DQ | 判定不能 | MS 記載なし |
| 515 | `third-stage-order-guarded-by-single-synthetic-test` | R. M22-06 | Q | Q | 開 | MS 記載なし |
| 516 | `manufacturing-branch-base-lags-design-desk` | R. M22-06 | Q | QW | 判定不能 | MS 記載なし |
| 517 | `character-nickname-aliases-need-per-wave-human-input` | R. M22-06 | D | DUQW | 判定不能 | クローズ済み MS |
| 518 | `config-update-network-payload-untested` | R. M22-06 | Q | Q | 開 | MS 記載なし |
| 519 | `settings-network-shows-primary-ip-only` | R. M22-06 | U | UW | 開 | MS 記載なし |
| 520 | `e2e-fixture-duplication-settings-network` | R. M22-06 | U | UQ | 開 | MS 記載なし |
| 521 | `qrcode-modal-has-two-consumers` | R. M22-06 | U | UQ | 判定不能 | クローズ済み MS |
| 550 | `clean-clone-missing-toolchain-deps` | S. IMPROVE-01 | Q | Q | 判定不能 | MS 記載なし |
| 551 | `app-build-check-conflates-load-failure-with-network` | S. IMPROVE-01 | U | UQ | 開 | MS 記載なし |
| 552 | `session-start-hook-cache-behavior-unknown` | S. IMPROVE-01 | R | RQW | 開 | MS 記載なし |
| 553 | `check-doc-inventory-types-missing-improve-lane` | S. IMPROVE-01 | Q | Q | 開 | MS 記載なし |
| 554 | `sqlite3-cli-absent-for-adhoc-db-inspection` | S. IMPROVE-01 | Q | Q | 開 | MS 記載なし |
| 564 | `materialize-origin-lost-on-put` | T. `M23-RESEARCH-01` | Q | Q | 開 | クローズ済み MS |
| 565 | `permanent-delete-cascade-untested` | T. `M23-RESEARCH-01` | Q | Q | 開 | MS 記載なし |
| 566 | `dev-db-absent-in-cloud-session` | T. `M23-RESEARCH-01` | Q | QW | 判定不能 | MS 記載なし |
| 578 | `code-facts-querykey-undercount` | U. `M24-RESEARCH-01` | U | UQ | 開 | クローズ済み MS |
| 579 | `m24-ledger-requires-two-systems-to-close` | U. `M24-RESEARCH-01` | Q | Q | 開 | クローズ済み MS |
| 580 | `milestone-close-does-not-close-assigned-items` | U. `M24-RESEARCH-01` | U | UQ | 開 | クローズ済み MS |
| 594 | `superseded-row-visibility-splits-by-connection` | V. `M23-01` | U | UQ | 判定不能 | MS 記載なし |
| 595 | `e2e-post-combos-500-under-parallel` | V. `M23-01` | U | UQ | 開 | クローズ済み MS |
| 622 | `stop-test-hook-lacks-count-1` | X. `M24-09a` | Q | Q | 開 | クローズ済み MS |
| 623 | `ci-runs-on-docs-only-pr` | X. `M24-09a` | R | RQW | 開 | クローズ済み MS |
| 624 | `ci-count1-machine-check` | X. `M24-09a` | Q | Q | 開 | クローズ済み MS |
| 625 | `license-allowlist-missing-categories` | X. `M24-09a` | Q | Q | 開 | クローズ済み MS |
| 626 | `deps-upstream-stale-5` | X. `M24-09a` | Q | Q | 開 | MS 記載なし |
| 627 | `des002-macos-arch-mismatch` | X. `M24-09a` | R | RQW | 判定不能 | MS 記載なし |
| 628 | `nightly-artifact-is-not-distribution` | X. `M24-09a` | B | BRQW | 判定不能 | MS 記載なし |
| 629 | `readme-md-stale-license-and-goversion` | X. `M24-09a` | W | W | 開 | クローズ済み MS |
| 630 | `gh-auth-widens-claude-api-surface` | X. `M24-09a` | R | RQ | 開 | MS 記載なし |
| 645 | `resolve-setup-recipe-has-no-production-caller` | Y. `M23-03` | U | UQW | 判定不能 | クローズ済み MS |
| 660 | `find-by-id-allow-deleted-tx-redundant-err-check` | Z. `M23-04` | Q | Q | 開 | クローズ済み MS |
| 675 | `check-progress-log-index-false-green` | AA. `M23-05` | U | UQ | 開 | MS 記載なし |
| 676 | `e2e-preset-specs-race-across-workers` | AA. `M23-05` | U | UQ | 開 | クローズ済み MS |
| 677 | `setup-create-warning-asymmetry-by-route` | AA. `M23-05` | U | UQW | 開 | クローズ済み MS |
| 678 | `checklist-vs-review-after-fill-conflict` | AA. `M23-05` | D | DQW | 開 | MS 記載なし |
| 679 | `calc-recipe-hash-three-implementations` | AA. `M23-05` | D | DQW | 開 | クローズ済み MS |
| 680 | `duplicate-key-select-sql-duplicated` | AA. `M23-05` | U | U | 開 | MS 記載なし |
| 695 | `resolve-setup-recipe-wrapper-still-unused` | AB. `M23-06` | U | U | 開 | MS 記載なし |
| 696 | `m23-06-unnamed-setup-unreachable-by-api` | AB. `M23-06` | U | UW | 判定不能 | クローズ済み MS |
| 697 | `recipe-resolver-preset-lookup-per-step` | AB. `M23-06` | U | UQW | 開 | クローズ済み MS |
| 698 | `save-warning-concat-style-drift` | AB. `M23-06` | I | IW | 開 | クローズ済み MS |
| 713 | `tag-delete-relies-on-cascade` | AC. `M23-08` | Q | QW | 判定不能 | MS 記載なし |
| 714 | `trashed-setup-link-unlinkable` | AC. `M23-08` | U | U | 開 | クローズ済み MS |
| 729 | `trash-bulk-permanent-delete-reason-hidden` | AD. `M23-07` | U | UW | 判定不能 | クローズ済み MS |
| 730 | `setup-in-use-combo-identification-weak` | AD. `M23-07` | U | UQW | 開 | クローズ済み MS |
| 746 | `pre-save-check-cost-on-realtime-and-import` | AE. `M23-09` | D | DQ | 開 | MS 記載なし |
| 747 | `pre-save-dialog-create-new-fails-when-alive-duplicat` | AE. `M23-09` | U | UQ | 開 | クローズ済み MS |
| 762 | `per-user-default-character-not-wired` | AF. `M24-01` | D | DUQW | 開 | クローズ済み MS |
| 763 | `combo-list-filters-key-readers-expanded` | AF. `M24-01` | U | UQW | 開 | MS 記載なし |
| 765 | `combo-list-setup-count-hides-fetch-failure` | AF. `M24-01` | U | UQW | 開 | クローズ済み MS |
| 779 | `manon-medal-situation-rows-unscanned-on-dev-db` | AG. `CHANGE-131` | D | DUQW | 開 | MS 記載なし |
| 780 | `custom-states-seeding-not-allocated-to-any-m24-sub` | AG. `CHANGE-131` | D | DQW | 開 | クローズ済み MS |
| 781 | `jamie-drunk-level-retraction-unconfirmed` | AG. `CHANGE-131` | D | DQW | 開 | MS 記載なし |
| 782 | `design-doc-meta-prerequisite-versions-drifted` | AG. `CHANGE-131` | Q | QW | 開 | クローズ済み MS |
| 792 | `character-down-migrations-orphan-user-combos` | AH. `M24-09b` | A | ADQW | 判定不能 | MS 記載なし |
| 793 | `check-progress-log-index-substring-false-green` | AH. `M24-09b` | U | UQW | 開 | MS 記載なし |
| 794 | `config-save-fsync-untested` | AH. `M24-09b` | Q | QW | 開 | MS 記載なし |
| 795 | `inline-insert-consolidation-remaining（CO-006の残り）` | AH. `M24-09b` | U | UQW | 開 | MS 記載なし |
| 807 | `combo-export-character-id-is-raw-input` | AI. `M24-02` | D | DUIW | 開 | クローズ済み MS |
| 808 | `tag-management-page-not-i18n` | AI. `M24-02` | U | UIQW | 開 | クローズ済み MS |
| 809 | `filter-value-labels-hardcoded-ja` | AI. `M24-02` | U | UIQW | 開 | クローズ済み MS |
| 810 | `character-selector-label-is-ja-fixed` | AI. `M24-02` | D | DUIW | 開 | クローズ済み MS |
| 811 | `searchable-select-aria-controls-points-to-dialog` | AI. `M24-02` | W | W | 開 | MS 記載なし |
| 823 | `val-c02-check-then-act-race-on-combo-create` | AJ. `M24-09c` | D | DUQW | 判定不能 | クローズ済み MS |
| 824 | `claude-md-e2e-isolation-claim-false-both-ways` | AJ. `M24-09c` | D | DQW | 判定不能 | クローズ済み MS |
| 825 | `e2e-does-not-exercise-production-static-serving` | AJ. `M24-09c` | Q | QW | 開 | クローズ済み MS |
| 826 | `e2e-ci-gate-remaining-two-conditions` | AJ. `M24-09c` | R | RQW | 開 | クローズ済み MS |
| 827 | `e2e-retry-absorption-normalized-in-acceptance-criter` | AJ. `M24-09c` | Q | QW | 開 | クローズ済み MS |
| 828 | `e2e-build-step-lives-only-in-playwright-config` | AJ. `M24-09c` | Q | QW | 開 | クローズ済み MS |
| 829 | `getbyrole-name-is-substring-match-by-default` | AJ. `M24-09c` | Q | QW | 開 | クローズ済み MS |
| 830 | `e2e-measurement-env-not-representative` | AJ. `M24-09c` | Q | QW | 開 | クローズ済み MS |
| 842 | `setup-recipe-display-not-through-shared-component` | AK. `M24-03` | U | UQW | 判定不能 | クローズ済み MS |
| 843 | `combo-detail-back-link-is-hardcoded` | AK. `M24-03` | U | UW | 開 | クローズ済み MS |
| 844 | `memo-shown-twice-on-detail` | AK. `M24-03` | U | UW | 開 | MS 記載なし |
| 845 | `preset-switcher-uncontrolled-to-controlled-warning` | AK. `M24-03` | Q | QW | 開 | クローズ済み MS |
| 846 | `oki-no-gauge-label-hardcoded-ja` | AK. `M24-03` | U | UIQW | 開 | クローズ済み MS |
| 856 | `setup-val-s04-check-then-act-race` | AL. `M24-11` | D | DQW | 判定不能 | クローズ済み MS |
| 857 | `tag-duplicate-constraint-not-translated` | AL. `M24-11` | I | IW | 開 | MS 記載なし |
| 858 | `sqlite-busy-translation-remaining-paths` | AL. `M24-11` | I | IW | 開 | MS 記載なし |
| 859 | `combo-duplicate-key-predicates-duplicated` | AL. `M24-11` | Q | QW | 開 | MS 記載なし |
| 869 | `opponent-stance-vocabulary-split` | AM. `M24-04` | U | UIW | 開 | クローズ済み MS |
| 870 | `opponent-stance-label-too-vague` | AM. `M24-04` | U | UW | 開 | MS 記載なし |
| 871 | `sa-gauge-unit-suffix-split` | AM. `M24-04` | U | UW | 開 | MS 記載なし |
| 872 | `field-labels-start-side-mismatch` | AM. `M24-04` | U | UW | 開 | MS 記載なし |
| 873 | `editor-optional-fields-input-effort` | AM. `M24-04` | U | UW | 開 | MS 記載なし |
| 874 | `setup-editor-not-on-shared-editor-parts` | AM. `M24-04` | U | UQW | 開 | MS 記載なし |
| 875 | `move-category-system-label-review` | AM. `M24-04` | U | UQW | 開 | MS 記載なし |
| 876 | `test-only-dom-marker-ledger` | AM. `M24-04` | U | UQW | 開 | MS 記載なし |
| 888 | `virtual-controller-key-layout-not-like-real-pad` | AN. `M24-12` | U | UQW | 開 | クローズ済み MS |
| 889 | `draft-allows-zero-step-recipe` | AN. `M24-12` | U | UQW | 判定不能 | クローズ済み MS |
| 890 | `gauge-value-non-canonical-notation-round-trip` | AN. `M24-12` | D | DW | 判定不能 | クローズ済み MS |
| 891 | `drive-gauge-half-step-invariant-removed` | AN. `M24-12` | U | UQW | 判定不能 | MS 記載なし |
| 892 | `custom-states-flag-widget-changed-to-buttons` | AN. `M24-12` | D | DUW | 判定不能 | MS 記載なし |
| 893 | `custom-states-flag-label-readability` | AN. `M24-12` | D | DU | 判定不能 | クローズ済み MS |
| 894 | `sa-gauge-unit-suffix-split（更新②）` | AN. `M24-12` | U | UQW | 開 | MS 記載なし |
| 906 | `editor-shortcuts-warn-at-keyboard-binding` | AO. `M24-12` | U | UQW | 開 | クローズ済み MS |
| 907 | `editor-plain-navigate-remaining` | AO. `M24-12` | Q | QW | 開 | MS 記載なし |
| 908 | `tag-field-keyboard-unreachable` | AO. `M24-12` | D | DUQW | 開 | クローズ済み MS |
| 909 | `mock-presentation-timing-vs-plan-mode` | AO. `M24-12` | D | DQW | 開 | MS 記載なし |
| 910 | `editor-number-arrow-keys-do-not-advance` | AO. `M24-12` | W | W | 開 | MS 記載なし |
| 911 | `combo-editor-basic-fields-draft-toggle-prop-dead` | AO. `M24-12` | Q | QW | 開 | MS 記載なし |
| 912 | `oki-legend-lacks-post-combo-annotation` | AO. `M24-12` | U | UW | 開 | クローズ済み MS |
| 913 | `combo-editor-stale-revert-comment` | AO. `M24-12` | D | DUQW | 開 | MS 記載なし |
| 925 | `setup-to-combo-navigation-by-last-move（SM-146）` | AP. `M24-05` | U | UW | 開 | MS 記載なし |
| 926 | `meaty-hit-not-modeled-in-combo` | AP. `M24-05` | D | DUQW | 開 | MS 記載なし |
| 927 | `combo-list-lacks-starter-move-filter` | AP. `M24-05` | U | UW | 開 | MS 記載なし |
| 937 | `editor-validation-errors-unreachable-from-ui` | AQ. `M24-13` | U | UQW | 判定不能 | クローズ済み MS |
| 938 | `editor-tab-badge-misroutes-setups-errors` | AQ. `M24-13` | U | UQW | 開 | クローズ済み MS |
| 939 | `val-dup-adapter-wiring-unobserved` | AQ. `M24-13` | Q | QW | 開 | MS 記載なし |
| 941 | `csv-import-opponent-size-whitelist-stale` | AQ. `M24-13` | D | DUQW | 開 | MS 記載なし |
| 942 | `csv-import-failed-to-fetch-unreproduced` | AQ. `M24-13` | D | DUQW | 判定不能 | MS 記載なし |
| 943 | `combo-put-error-message-empty` | AQ. `M24-13` | U | UQW | 開 | クローズ済み MS |
| 944 | `gofmt-not-machine-checked` | AQ. `M24-13` | D | DQW | 開 | MS 記載なし |
| 956 | `e2e-specs-not-type-checked` | AR. プロセス改善の相談 | Q | QW | 開 | クローズ済み MS |
| 968 | `setup-link-by-ka-search` | AS. `M24-05` | D | DUW | 判定不能 | クローズ済み MS |
| 969 | `setup-validate-comment-contradicts-caller` | AS. `M24-05` | U | UQW | 開 | クローズ済み MS |
| 970 | `setup-trash-restore-bypasses-leave-guard` | AS. `M24-05` | Q | QW | 開 | クローズ済み MS |
| 971 | `setup-unsaved-steps-cannot-use-recipetext` | AS. `M24-05` | U | UW | 判定不能 | クローズ済み MS |
| 972 | `empty-recipe-label-four-variants` | AS. `M24-05` | U | UQW | 判定不能 | クローズ済み MS |
| 973 | `copy-idiom-three-ways` | AS. `M24-05` | U | UW | 開 | クローズ済み MS |
| 974 | `recipe-view-toggle-vocabulary` | AS. `M24-05` | U | UQW | 判定不能 | クローズ済み MS |
| 975 | `setup-editor-page-hardcoded-ja` | AS. `M24-05` | U | UIW | 判定不能 | クローズ済み MS |
| 976 | `adopt-name-format-is-a-locale-string` | AS. `M24-05` | U | UIW | 判定不能 | クローズ済み MS |
| 977 | `setup-accordion-recipe-now-numbered-vertical` | AS. `M24-05` | U | UW | 判定不能 | クローズ済み MS |
| 978 | `review-checklist-target-field-missing` | AS. `M24-05` | Q | QW | 判定不能 | MS 記載なし |
| 988 | `export-cross-character-bulk-lost` | AT. `M24-06` | A | ADUW | 判定不能 | MS 記載なし |
| 990 | `backup-restore-buttons-disabled` | AT. `M24-06` | A | AUW | 判定不能 | MS 記載なし |
| 991 | `draft-not-restorable-by-roundtrip` | AT. `M24-06` | D | DW | 判定不能 | MS 記載なし |
| 992 | `zip-entry-name-constants-duplicated` | AT. `M24-06` | Q | QW | 開 | クローズ済み MS |
| 993 | `import-export-terminology-candidates` | AT. `M24-06` | U | UQW | 判定不能 | クローズ済み MS |
| 994 | `co023-g15-not-fully-closed` | AT. `M24-06` | Q | QW | 開 | クローズ済み MS |
| 995 | `window-confirm-in-gamepad-calibration` | AT. `M24-06` | W | W | 開 | クローズ済み MS |
| 996 | `export-page-media-path-leak-resolved-by-removal` | AT. `M24-06` | U | UW | 判定不能 | MS 記載なし |
| 997 | `go-test-wall-floor-is-migration-package` | AT. `M24-06` | D | DQW | 開 | クローズ済み MS |
| 998 | `nightly-e2e-ci-mitigations-unverified` | AT. `M24-06` | R | RQW | 判定不能 | MS 記載なし |
| 999 | `template-exclusion-is-currently-a-no-op` | AT. `M24-06` | D | DQW | 判定不能 | MS 記載なし |
| 1000 | `review-report-path-mismatch` | AT. `M24-06` | Q | QW | 判定不能 | MS 記載なし |
| 1001 | `des006-section-number-in-three-docs` | AT. `M24-06` | Q | QW | 判定不能 | MS 記載なし |
| 1013 | `trash-scoped-to-single-character` | AU. 開発者の問い | D | DUQW | 判定不能 | クローズ済み MS |
| 1014 | `seed-wave-per-wave-work-inventory` | AU. 開発者の問い | R | RDUQ | 開 | クローズ済み MS |
| 1015 | `ground-dash-label-split-two-ways` | AU. 開発者の問い | R | RDUIQW | 判定不能 | クローズ済み MS |
| 1016 | `step-word-used-in-two-senses` | AU. 開発者の問い | U | UW | 判定不能 | クローズ済み MS |
| 1017 | `m24-10-is-a-gap` | AU. 開発者の問い | W | W | 判定不能 | MS 記載なし |
| 1027 | `combo-step-unit-word-deferred` | AW. `M24-07` | U | UQW | 開 | クローズ済み MS |
| 1028 | `english-locale-incomplete-shipped` | AW. `M24-07` | R | RUIW | 判定不能 | クローズ済み MS |
| 1029 | `gofmt-not-in-pr-checks` | AW. `M24-07` | D | DQW | 判定不能 | クローズ済み MS |
| 1030 | `combo-labels-normal-counter-split` | AW. `M24-07` | U | UIW | 開 | クローズ済み MS |
| 1031 | `recipetext-compactclassname-contract-mismatch` | AW. `M24-07` | U | UW | 判定不能 | MS 記載なし |
| 1032 | `instruction-ledger-stale-counts-m24-07` | AW. `M24-07` | Q | QW | 開 | MS 記載なし |
| 1033 | `m24-07-review-report-path` | AW. `M24-07` | Q | QW | 判定不能 | MS 記載なし |
| 1045 | `querykey-flattening-would-change-behavior` | AX. `M24-08` | U | UQW | 判定不能 | MS 記載なし |
| 1046 | `trash-bulk-permanent-delete-reason-hidden（本表§Vの行を参照）` | AX. `M24-08` | U | UQW | 判定不能 | クローズ済み MS |
| 1047 | `stale-identifiers-after-querykey-unification` | AX. `M24-08` | Q | QW | 判定不能 | MS 記載なし |
| 1048 | `instruction-ledger-stale-counts-m24-08` | AX. `M24-08` | D | DQW | 開 | MS 記載なし |
| 1049 | `preset-edit-page-hardcoded-ja（CO-026の一部）` | AX. `M24-08` | U | UIW | 開 | クローズ済み MS |
| 1050 | `commit-granularity-add-all` | AX. `M24-08` | Q | QW | 判定不能 | MS 記載なし |
| 1098 | `main-lacks-graceful-shutdown` | AZ. 改善レーン 第 2 束 | Q | QW | 開 | MS 記載なし |
| 1099 | `bulk-rename-must-exclude-check-scripts` | AZ. 改善レーン 第 2 束 | Q | QW | 開 | MS 記載なし |
| 1100 | `no-single-verify-command` | AZ. 改善レーン 第 2 束 | D | DQW | 開 | MS 記載なし |
| 1101 | `no-periodic-lesson-lint-review` | AZ. 改善レーン 第 2 束 | Q | QW | 開 | MS 記載なし |
| 1102 | `code-facts-generator-drifts-with-refactor` | AZ. 改善レーン 第 2 束 | D | DQW | 開 | MS 記載なし |
| 1103 | `check-guard-cannot-see-partial-extraction` | AZ. 改善レーン 第 2 束 | Q | QW | 開 | MS 記載なし |
| 1104 | `playbook-has-no-retirement-turn` | AZ. 改善レーン 第 2 束 | Q | QW | 判定不能 | MS 記載なし |
| 1105 | `playbook-does-not-know-its-own-checks` | AZ. 改善レーン 第 2 束 | Q | QW | 開 | MS 記載なし |
| 1106 | `progress-summary-section-numbering-disordered` | AZ. 改善レーン 第 2 束 | U | UW | 開 | MS 記載なし |
| 1107 | `check-doc-inventory-except-only-references` | AZ. 改善レーン 第 2 束 | Q | QW | 開 | MS 記載なし |
| 1121 | `repo-folder-structure-cleanup` | BA. 開発者の追加要求 | Q | QW | 開 | MS 記載なし |
| 1122 | `archive-backlog-not-processed` | BA. 開発者の追加要求 | R | RQW | 開 | MS 記載なし |
| 1123 | `usermanual-not-written` | BA. 開発者の追加要求 | U | U | 開 | MS 記載なし |
| 1124 | `devcontainer-publication-decision` | BA. 開発者の追加要求 | Q | Q | 開 | MS 記載なし |
| 1125 | `design-report-lesson-section-not-uniform` | BA. 開発者の追加要求 | D | DUQW | 開 | MS 記載なし |
| 1126 | `instruction-template-port-check-command-broken` | BA. 開発者の追加要求 | D | DQW | 開 | MS 記載なし |
| 1127 | `public-docs-full-disclosure` | BA. 開発者の追加要求 | R | RDQW | 開 | MS 記載なし |
| 1128 | `future-notes-inventory-before-phase4` | BA. 開発者の追加要求 | N | NW | 開 | MS 記載なし |
| 1140 | `main-health-only-comment-stale` | BB. `M25-RESEARCH-01` | ? | — | 開 | MS 記載なし |
| 1141 | `code-facts-auth-routes-extractor-miss` | BB. `M25-RESEARCH-01` | U | UQ | 開 | MS 記載なし |
| 1153 | `features-txt-overstates-modern-support★★【2026-09-02決` | BC. `M25-RESEARCH-01` §6 の個別回答 | U | UQW | 開 | MS 記載なし |
| 1154 | `oki-dr-checkbox-should-auto-pair` | BC. `M25-RESEARCH-01` §6 の個別回答 | ? | — | 開 | MS 記載なし |
| 1155 | `opponent-state-picker-faster-than-dropdown` | BC. `M25-RESEARCH-01` §6 の個別回答 | U | UQW | 開 | クローズ済み MS |
| 1156 | `migration-baseline-reevaluation-trigger` | BC. `M25-RESEARCH-01` §6 の個別回答 | D | DQ | 開 | MS 記載なし |
| 1157 | `m24-refactoring-proposal-comment-cleanup` | BC. `M25-RESEARCH-01` §6 の個別回答 | W | W | 開 | MS 記載なし |
| 1167 | `backfill-migration-does-not-catch-later-rows` | BD. `M14-RESEARCH-03` | D | DQ | 開 | MS 記載なし |
| 1168 | `yasmine-custom-states-definition-missing` | BD. `M14-RESEARCH-03` | D | DUW | 開 | MS 記載なし |
| 1169 | `movement-total-needs-measured-values-for-14` | BD. `M14-RESEARCH-03` | D | D | 開 | MS 記載なし |
| 1170 | `setup-only-column-has-no-input-path` | BD. `M14-RESEARCH-03` | D | DU | 開 | MS 記載なし |
| 1182 | `csv-db-frame-cost-columns-drift` | BJ. `M14-03f` | D | DUQ | 判定不能 | MS 記載なし |
| 1183 | `migration-header-contradicts-current-ops` | BJ. `M14-03f` | D | DQW | 開 | クローズ済み MS |
| 1184 | `no-character-without-moves-for-e2e` | BJ. `M14-03f` | D | DQ | 判定不能 | クローズ済み MS |
| 1185 | `character-display-names-have-no-repo-source` | BJ. `M14-03f` | D | DUQ | 開 | MS 記載なし |
| 1186 | `seedgen-down-cannot-carry-wave-judgements` | BJ. `M14-03f` | D | DQ | 開 | MS 記載なし |
| 1187 | `migration-numbering-gap-is-silently-skipped` | BJ. `M14-03f` | D | DUW | 開 | MS 記載なし |
| 1188 | `migration-version-literals-in-tests` | BJ. `M14-03f` | D | DQW | 判定不能 | クローズ済み MS |
| 1189 | `normal-jump-attacks-have-no-parent-rationale` | BJ. `M14-03f` | D | DW | 開 | MS 記載なし |
| 1190 | `wall-jump-through-has-no-rationale` | BJ. `M14-03f` | Q | QW | 開 | クローズ済み MS |
| 1191 | `character-sort-known-exceptions-doubled` | BJ. `M14-03f` | ? | — | 判定不能 | MS 記載なし |
| 1192 | `seedgen-header-provenance-note-drops-per-wave` | BJ. `M14-03f` | D | DQ | 開 | MS 記載なし |
| 1193 | `camy-od-hooligan-derivations-unregistered` | BJ. `M14-03f` | U | UQW | 開 | MS 記載なし |
| 1194 | `yasmine-mukha-od-strength-variants-unregistered` | BJ. `M14-03f` | ? | — | 判定不能 | MS 記載なし |
| 1195 | `elena-lynx-whirl-od-notes-self-reference` | BJ. `M14-03f` | Q | Q | 判定不能 | MS 記載なし |
| 1196 | `aki-nightshade-chaser-notes-error` | BJ. `M14-03f` | D | DQ | 開 | クローズ済み MS |
| 1197 | `alex-low-rush-retreat-self-registration-absent` | BJ. `M14-03f` | ? | — | 判定不能 | MS 記載なし |
| 1198 | `blanka-rolling-cannon-name-has-direction` | BJ. `M14-03f` | Q | Q | 判定不能 | MS 記載なし |
| 1199 | `virtual-controller-move-labels-follow-preset` | BJ. `M14-03f` | D | DUQ | 開 | MS 記載なし |
| 1200 | `od-variant-active-without-od` | BJ. `M14-03f` | U | U | 開 | クローズ済み MS |
| 1201 | `virtual-controller-child-window` | BJ. `M14-03f` | R | RU | 開 | クローズ済み MS |
| 1202 | `virtual-controller-fake-lever` | BJ. `M14-03f` | ? | — | 判定不能 | MS 記載なし |
| 1212 | `sd-020-od-variants-two-surfaces` | BI. `M27-02b` | D | DU | 開 | クローズ済み MS |
| 1213 | `required-fields-visual-only` | BI. `M27-02b` | U | UQ | 開 | MS 記載なし |
| 1214 | `draft-gauge-default-zero` | BI. `M27-02b` | ? | — | 判定不能 | MS 記載なし |
| 1215 | `oki-verified-toggle-not-in-tab-order` | BI. `M27-02b` | ? | — | 判定不能 | MS 記載なし |
| 1216 | `compare-dash-ambiguity` | BI. `M27-02b` | U | UQW | 開 | MS 記載なし |
| 1217 | `code-facts-missing-field-requirement` | BI. `M27-02b` | Q | QW | 開 | クローズ済み MS |
| 1229 | `home-to-combos-forward-navigation-after-back` | BG. `M27-02a` 完了時に出た項目 | U | UQ | 開 | クローズ済み MS |
| 1230 | `m24-12-editor-rebuild-spec-3-fails` | BG. `M27-02a` 完了時に出た項目 | D | DUQ | 開 | MS 記載なし |
| 1231 | `moves-fetch-swallows-error-message` | BG. `M27-02a` 完了時に出た項目 | U | U | 開 | クローズ済み MS |
| 1232 | `editor-tab-routing-is-allowlist` | BG. `M27-02a` 完了時に出た項目 | U | UQW | 開 | クローズ済み MS |
| 1233 | `editor-character-field-outside-field-sequence` | BG. `M27-02a` 完了時に出た項目 | D | DUW | 判定不能 | クローズ済み MS |
| 1234 | `combo-editor-val-c02-literal-scattered` | BG. `M27-02a` 完了時に出た項目 | Q | Q | 開 | クローズ済み MS |
| 1235 | `import-order-baseline-stale` | BG. `M27-02a` 完了時に出た項目 | Q | Q | 開 | MS 記載なし |
| 1236 | `e2e-single-spec-green-is-not-proof` | BG. `M27-02a` 完了時に出た項目 | D | DQ | 開 | MS 記載なし |
| 1237 | `tag-selector-filter-skips-normalization` | BG. `M27-02a` 完了時に出た項目 | D | D | 開 | MS 記載なし |
| 1238 | `tag-listbox-owned-element-is-generic` | BG. `M27-02a` 完了時に出た項目 | Q | Q | 開 | MS 記載なし |
| 1248 | `opponent-size-legacy-medium-on-import` | BH. `M27-01` 完了時に出た項目 | D | DUQW | 開 | クローズ済み MS |
| 1249 | `check-enum-sync-misses-size-suffix` | BH. `M27-01` 完了時に出た項目 | Q | Q | 開 | MS 記載なし |
| 1250 | `opponent-size-constants-unused-in-production` | BH. `M27-01` 完了時に出た項目 | D | DQ | 開 | MS 記載なし |
| 1251 | `tag-personal-scope-not-communicated-on-share` | BH. `M27-01` 完了時に出た項目 | U | UW | 開 | クローズ済み MS |
| 1252 | `punish-list-di-punish-counter-tab-placement` | BH. `M27-01` 完了時に出た項目 | ? | — | 開 | クローズ済み MS |
| 1253 | `sustained-hit-as-separate-combo` | BH. `M27-01` 完了時に出た項目 | Q | Q | 開 | MS 記載なし |
| 1263 | `combo-carry-distance-record` | BE. `M27` / `M28` の確認で開発者が新しく挙 | U | UW | 開 | クローズ済み MS |
| 1275 | `agpl-section13-not-in-strategy-outline` | BF. `M26-01` | Q | QW | 判定不能 | MS 記載なし |
| 1276 | `cc-by-4-agpl-compat-unverified` | BF. `M26-01` | R | R | 開 | MS 記載なし |
| 1277 | `react-router-dom-v6-unpatched-advisory` | BF. `M26-01` | ? | — | 開 | クローズ済み MS |
| 1278 | `report-class-subs-outside-index-check` | BF. `M26-01` | Q | Q | 開 | MS 記載なし |
| 1292 | `oki-tech-type-labels-not-i18n` | BK. board §4 保留の仕分けで、行き先の無いまま残 | I | IQ | 開 | MS 記載なし |
| 1304 | `combo-detail-back-blank-screen-not-reproduced` | BL. `M27-03` | U | UQ | 開 | MS 記載なし |
| 1305 | `combo-detail-back-browser-button-still-hits-editor` | BL. `M27-03` | U | U | 開 | MS 記載なし |
| 1306 | `m24-12-editor-rebuild-case3-order-dependent` | BL. `M27-03` | Q | Q | 開 | MS 記載なし |
| 1307 | `combo-list-filter-controls-split-across-two-widgets` | BL. `M27-03` | U | U | 開 | クローズ済み MS |
| 1308 | `csv-drive-damage-sign-flipped-across-versions` | BL. `M27-03` | R | RDUW | 開 | MS 記載なし |
| 1309 | `m27-03-review-checklist-not-created` | BL. `M27-03` | Q | QW | 開 | MS 記載なし |
| 1321 | `migration-notice-exposes-absolute-paths` | BM. `M28-01` | D | DQ | 判定不能 | クローズ済み MS |
| 1322 | `check-doc-refs-misses-bare-filename-references` | BM. `M28-01` | D | DQW | 開 | MS 記載なし |
| 1323 | `datadir-copytree-drops-dir-permissions` | BM. `M28-01` | ? | — | 開 | MS 記載なし |
| 1324 | `datadir-migrated-dir-perm-differs-from-fresh-install` | BM. `M28-01` | ? | — | 開 | MS 記載なし |
| 1325 | `notice-acknowledgedat-omitempty-inert` | BM. `M28-01` | ? | — | 開 | MS 記載なし |
| 1326 | `readme-txt-placement` | BM. `M28-01` | R | RUQW | 判定不能 | クローズ済み MS |
| 1327 | `windows-firewall-rule-name-changed` | BM. `M28-01` | U | U | 判定不能 | MS 記載なし |
| 1328 | `query-keys-convention-test-blind-to-constant` | BM. `M28-01` | Q | Q | 開 | MS 記載なし |
| 1329 | `app-name-hardcoded-outside-constants` | BM. `M28-01` | ? | — | 開 | MS 記載なし |
| 1330 | `claude-md-repo-root-notation` | BM. `M28-01` | R | RQW | 判定不能 | MS 記載なし |
| 1331 | `docs-audits-historical-record-boundary` | BM. `M28-01` | D | DQW | 判定不能 | クローズ済み MS |
| 1345 | `md-emphasis-check-fenced-block-false-positive` | BN. `M26-02` | Q | Q | 開 | MS 記載なし |
| 1346 | `release-zip-missing-license-files` | BN. `M26-02` | R | RQ | 開 | クローズ済み MS |
| 1347 | `seed-data-copyright-claim-over-third-party-material` | BN. `M26-02` | D | DUW | 開 | クローズ済み MS |
| 1348 | `spdx-tag-in-prose-may-be-picked-up-by-reuse-lint` | BN. `M26-02` | Q | QW | 開 | クローズ済み MS |
| 1358 | `combo-baseline-not-advanced-on-patch` | BO. `M28-02a` | U | U | 開 | クローズ済み MS |
| 1359 | `duplicate-precheck-ignores-position-mass` | BO. `M28-02a` | D | DUQ | 開 | クローズ済み MS |
| 1360 | `position-bands-duplicated-go-and-ts` | BO. `M28-02a` | Q | Q | 開 | クローズ済み MS |
| 1361 | `val-range-code-not-numbered` | BO. `M28-02a` | Q | QW | 開 | クローズ済み MS |
| 1362 | `game-version-migration-serial-requires-design-desk` | BO. `M28-02a` | D | DQW | 開 | MS 記載なし |
| 1376 | `rights-holder-contact-channel-missing` | BP. `M28-03` | D | DUQW | 判定不能 | クローズ済み MS |
| 1377 | `x-crypto-openpgp-permanent-vuln-finding` | BP. `M28-03` | U | UQ | 判定不能 | MS 記載なし |
| 1378 | `nwsapi-pin-removal-condition` | BP. `M28-03` | Q | Q | 開 | MS 記載なし |
| 1379 | `no-check-for-version-string-sync` | BP. `M28-03` | U | UQ | 開 | MS 記載なし |
| 1380 | `ci-crossbuild-e2e-not-on-pr` | BP. `M28-03` | R | RQ | 判定不能 | クローズ済み MS |
| 1381 | `react-router-v7-major-bump` | BP. `M28-03` | U | UQ | 開 | クローズ済み MS |
| 1382 | `claude-dir-version-drift` | BP. `M28-03` | D | DQ | 開 | MS 記載なし |
| 1383 | `native-binary-entered-frontend-lock` | BP. `M28-03` | ? | — | 判定不能 | MS 記載なし |
| 1384 | `devcontainer-arg-override-undetected` | BP. `M28-03` | U | UQ | 開 | MS 記載なし |
| 1396 | `orphan-i18n-key-undetected` | BQ. `M29-01` | U | UIQ | 開 | MS 記載なし |
| 1397 | `recipe-tab-mixed-locale` | BQ. `M29-01` | U | UIQ | 開 | MS 記載なし |
| 1398 | `m24-12-back-navigation-fails-in-isolation` | BQ. `M29-01` | Q | Q | 開 | MS 記載なし |
| 1422 | `check-md-emphasis-baseline-stale` | BS. `M28-04` | Q | QW | 開 | MS 記載なし |
| 1423 | `startup-basis-unknown-51-rows-mixed-provenance` | BS. `M28-04` | D | DW | 開 | MS 記載なし |
| 1437 | `process-review-cadence-undefined` | BT. 開発者が公開前後の課題として新しく挙げた項目 | Q | Q | 開 | MS 記載なし |
| 1438 | `toolchain-upgrade-trigger-undefined` | BT. 開発者が公開前後の課題として新しく挙げた項目 | Q | QW | 開 | MS 記載なし |
| 1439 | `product-positioning-statement-outdated` | BT. 開発者が公開前後の課題として新しく挙げた項目 | D | DQW | 開 | MS 記載なし |
| 1449 | `board-revision-history-version-collisions` | BU. `P-52` | Q | Q | 開 | MS 記載なし |
| 1461 | `game-update-return-to-lost-via-detail` | BV. `M28-02c` | U | U | 開 | MS 記載なし |
| 1462 | `combo-mutations-do-not-invalidate-game-update-notice` | BV. `M28-02c` | U | UQ | 開 | MS 記載なし |
| 1463 | `move-label-join-duplicates-on-multiple-aliases` | BV. `M28-02c` | U | UQ | 開 | MS 記載なし |
| 1477 | `csv-export-import-limit-asymmetry` | BW. `M29-02` | Q | Q | 判定不能 | クローズ済み MS |
| 1478 | `csvcore-val-c12-not-mirrored` | BW. `M29-02` | D | DQ | 開 | クローズ済み MS |
| 1479 | `combo-list-silent-100-clamp-remains` | BW. `M29-02` | U | UQ | 開 | MS 記載なし |
| 1480 | `old-csv-published-import-requires-gauge-values` | BW. `M29-02` | D | DUQW | 開 | クローズ済み MS |
| 1492 | `rename-migration-combo-steps-reference-unobserved` | BX. `M28-05` | D | DQ | 開 | MS 記載なし |
| 1493 | `combo-list-column-order-unreviewed` | BX. `M28-05` | U | UQ | 開 | クローズ済み MS |
| 1494 | `combo-list-detail-link-on-wrong-column` | BX. `M28-05` | U | U | 開 | MS 記載なし |
| 1506 | `md-emphasis-baseline-renderer-version-dependent` | BY. 改善レーン `C1`〜`C3` | Q | QW | 判定不能 | MS 記載なし |
| 1507 | `md-emphasis-multiline-emphasis-false-positive` | BY. 改善レーン `C1`〜`C3` | Q | Q | 開 | MS 記載なし |
| 1568 | `e2e-delete-tags-called-with-ids` | CB. `M31-02` | U | UQ | 開 | クローズ済み MS |
| 1587 | `tag-val-t01-check-then-act-race` | CC. 学習ガイド実態追随 | D | DQ | 開 | MS 記載なし |
| 1588 | `alert-dialog-content-no-max-height` | CC. 学習ガイド実態追随 | U | UIQ | 開 | MS 記載なし |
| 1589 | `stale-go-comments-drive-damage-sign` | CC. 学習ガイド実態追随 | D | DIQW | 開 | MS 記載なし |
| 1590 | `testid-convention-inventory-stale` | CC. 学習ガイド実態追随 | U | UQW | 判定不能 | MS 記載なし |
| 1591 | `combo-handler-test-mock-drops-userid` | CC. 学習ガイド実態追随 | Q | Q | 開 | MS 記載なし |
| 1592 | `e2e-editor-input-helper-no-wait` | CC. 学習ガイド実態追随 | U | UQ | 開 | MS 記載なし |
| 1593 | `tag-selector-test-index-selector` | CC. 学習ガイド実態追随 | U | UQ | 開 | MS 記載なし |
| 1594 | `destructive-token-bypassed-in-delete-buttons` | CC. 学習ガイド実態追随 | U | UQ | 開 | MS 記載なし |
| 1595 | `i18n-missing-in-confirm-dialogs` | CC. 学習ガイド実態追随 | U | UI | 開 | MS 記載なし |
| 1596 | `tag-usage-count-semantics-undecided-in-test-comment` | CC. 学習ガイド実態追随 | U | UQ | 判定不能 | MS 記載なし |
| 1597 | `cosmetic-minor-cleanups-20260908` | CC. 学習ガイド実態追随 | U | UQ | 開 | MS 記載なし |
| 1611 | `setup-only-flag-has-no-data` | CD. `M31-01` | R | RDUQW | 開 | MS 記載なし |
| 1612 | `code-facts-stale-17-percent` | CD. `M31-01` | Q | QW | 開 | MS 記載なし |
| 1624 | `special-family-ui-misses-state-variants` | CE. `M30-01` | D | DUQW | 開 | クローズ済み MS |
| 1625 | `character-state-axis-needs-explicit-prefix` | CE. `M30-01` | D | DQW | 開 | MS 記載なし |
| 1626 | `roster-test-corpus-is-csv-only` | CE. `M30-01` | D | DQW | 開 | MS 記載なし |
| 1640 | `completion-report-md-emphasis-marker-in-template` | CF. 改善レーン `D1`〜`D2` 完了時に出た項目 | U | UQW | 開 | MS 記載なし |
| 1641 | `add-e2e-spec-testid-inventory-step-stale` | CF. 改善レーン `D1`〜`D2` 完了時に出た項目 | D | DUQW | 開 | MS 記載なし |
| 1655 | `move-go-setup-only-comment-stale` | CG. `M31-RESEARCH-01` | U | UQW | 開 | MS 記載なし |
| 1656 | `m19-design-02-superseded-plan-remains` | CG. `M31-RESEARCH-01` | D | DQW | 開 | MS 記載なし |
| 1657 | `setplay-domain-doc-inquiry-state-stale` | CG. `M31-RESEARCH-01` | D | DUQW | 開 | MS 記載なし |
| 1658 | `setup-only-has-no-write-path` | CG. `M31-RESEARCH-01` | R | RDUW | 開 | MS 記載なし |
| 1670 | `tag-delete-errors-as-result-discarded` | CH. `M35-01` | ? | — | 開 | MS 記載なし |
| 1671 | `tag-delete-conflict-silently-swallowed` | CH. `M35-01` | U | UQ | 開 | MS 記載なし |
| 1672 | `check-import-order-baseline-drift` | CH. `M35-01` | Q | Q | 開 | MS 記載なし |
| 1673 | `m31-02-tag-field-drag-e2e-flaky` | CH. `M35-01` | Q | Q | 開 | クローズ済み MS |
| 1711 | `trashlist-detail-link-on-nonexistent-column` | CJ. `M31-03` | U | UQ | 開 | MS 記載なし |
| 1712 | `combo-list-empty-recipe-link-accessible-name` | CJ. `M31-03` | U | UQW | 開 | MS 記載なし |
| 1726 | `cross-session-messaging` | CK. Claude 最新機能キャッチアップ調査の畳み込み | U | UQW | 判定不能 | MS 記載なし |
| 1727 | `design-desk-rotation-relax` | CK. Claude 最新機能キャッチアップ調査の畳み込み | Q | Q | 開 | MS 記載なし |
| 1728 | `process-weight-observation` | CK. Claude 最新機能キャッチアップ調査の畳み込み | Q | Q | 開 | MS 記載なし |
| 1729 | `discipline-to-hook-promotion` | CK. Claude 最新機能キャッチアップ調査の畳み込み | Q | QW | 開 | MS 記載なし |
| 1730 | `autonomy-report-inventory-flag` | CK. Claude 最新機能キャッチアップ調査の畳み込み | Q | QW | 開 | MS 記載なし |
| 1746 | `special-family-plain-loads-but-od-does-not` | CL. `M30-02` | D | DUQ | 開 | クローズ済み MS |
| 1747 | `m31-02-tag-field-drag-flaky-in-full-run` | CL. `M30-02` | U | UQ | 開 | クローズ済み MS |
| 1774 | `release-rc-run-belongs-to-public-opening` | J. 停止時記録 | R | RUQ | 開 | MS 記載なし |
| 1775 | `dist-readme-binary-name-unlinked` | J. 停止時記録 | R | RUQ | 開 | MS 記載なし |
| 1776 | `dist-readme-archive-name-check-one-way` | J. 停止時記録 | R | RQ | 開 | MS 記載なし |
| 1777 | `manual-image-gate-pr-timing-and-signer-namespaces` | J. 停止時記録 | R | RQ | 開 | MS 記載なし |
| 1778 | `shellcheck-not-in-devcontainer` | J. 停止時記録 | Q | Q | 開 | MS 記載なし |
| 1779 | `doc-inventory-gate-residuals` | J. 停止時記録 | D | DUIQW | 判定不能 | MS 記載なし |
| 1780 | `progress-log-backfill-m17-m19` | J. 停止時記録 | D | DQ | 判定不能 | MS 記載なし |
| 1781 | `stop-record-template（記入例・削除しないこと）` | J. 停止時記録 | Q | QW | 判定不能 | MS 記載なし |
| 1782 | `resume-kit-necessity-after-code-migration` | J. 停止時記録 | R | RDQW | 判定不能 | MS 記載なし |
| 1783 | `env-reliability-playwright-config-deferred` | J. 停止時記録 | Q | Q | 判定不能 | MS 記載なし |
| 1784 | `codex-hook-firing-unverified` | J. 停止時記録 | D | DUQW | 判定不能 | MS 記載なし |
| 1785 | `required-read-history-bloat` | J. 停止時記録 | R | RDUQW | 判定不能 | MS 記載なし |
| 1786 | `preset-alias-swap-conflict` | J. 停止時記録 | D | DW | 判定不能 | MS 記載なし |
| 1787 | `preset-config-unsynchronized-read` | J. 停止時記録 | Q | QW | 判定不能 | MS 記載なし |
| 1788 | `cloud-env-cannot-reach-vuln-go-dev` | J. 停止時記録 | U | UQW | 開 | MS 記載なし |
| 1789 | `codex-hooks-sessionstart-sync-pending` | J. 停止時記録 | U | UQW | 開 | MS 記載なし |
| 1790 | `seed-alias-collision-change-unfiled` | J. 停止時記録 | R | RDUQW | 開 | MS 記載なし |
| 1791 | `seed-precheck-batch6-residuals` | J. 停止時記録 | D | DUQW | 判定不能 | MS 記載なし |
| 1792 | `md-emphasis-baseline-regression-222` | J. 停止時記録 | D | DQW | 開 | MS 記載なし |
| 1793 | `m23-06-unnamed-setup-unreachable-by-api` | J. 停止時記録 | D | DUQW | 開 | MS 記載なし |
| 1794 | `progress-log-index-check-false-green-recurrence` | J. 停止時記録 | Q | QW | 開 | MS 記載なし |
| 1795 | `recipe-resolver-preset-lookup-per-step` | J. 停止時記録 | U | UQW | 開 | MS 記載なし |
| 1799 | `seed-precheck-batch7-residuals` | J. 停止時記録 | R | RDQ | 開 | MS 記載なし |
| 1800 | `shipped-move-code-plural-suffix-violations` | J. 停止時記録 | R | RDQ | 開 | MS 記載なし |
| 1801 | `shipped-name-ja-double-space-ken-sa2` | J. 停止時記録 | R | RDUQ | 開 | MS 記載なし |
| 1802 | `combo-list-columns-v1-legacy-starter-situation-key-r` | J. 停止時記録 | U | UQW | 開 | MS 記載なし |
| 1803 | `combo-list-recipe-link-blocks-text-selection` | J. 停止時記録 | U | UQW | 開 | MS 記載なし |
| 1805 | `m35-03-stale-records-after-dangling-fix` | J. 停止時記録 | D | DUQW | 開 | MS 記載なし |
| 1806 | `regulation-16-grep-by-sequence-misses-column-pinned-` | J. 停止時記録 | D | DUQW | 開 | MS 記載なし |
| 1807 | `import-order-baseline-101-vs-99` | J. 停止時記録 | U | UQW | 開 | MS 記載なし |
| 1808 | `move-divergence-guard-is-one-directional` | J. 停止時記録 | U | UQW | 開 | MS 記載なし |
| 1809 | `codex-derivative-premise-unverified` | J. 停止時記録 | D | DQW | 開 | MS 記載なし |
| 1810 | `codex-readme-sec3-claude-md-row-stale` | J. 停止時記録 | U | UQW | 判定不能 | MS 記載なし |
| 1811 | `codex-sessionstart-timeout-clamp-unmeasured` | J. 停止時記録 | Q | QW | 判定不能 | MS 記載なし |
| 1812 | `codex-stop-hook-active-absent-degrade` | J. 停止時記録 | Q | QW | 判定不能 | MS 記載なし |
| 1832 | `sf6-major-update-after-release` | CM. `M35-02` | R | RDQW | 開 | クローズ済み MS |
| 1833 | `drive-reversal-row-missing-on-new-character-wave` | CM. `M35-02` | R | RDQW | 開 | MS 記載なし |
| 1834 | `intake-face-excluded-from-input-face-by-decision` | CM. `M35-02` | D | DU | 判定不能 | MS 記載なし |
| 1835 | `exported-csv-stale-move-code` | CM. `M35-02` | R | RDQ | 開 | MS 記載なし |
| 1836 | `migration-full-descent-orphans` | CM. `M35-02` | D | DUQ | 開 | クローズ済み MS |
| 1837 | `derived-docs-check-missing-from-manufacturing-cli` | CM. `M35-02` | D | DQ | 開 | MS 記載なし |
| 1851 | `check-import-order-message-contradicts-comment` | CN. `M30-03` | U | UQ | 開 | MS 記載なし |
| 1865 | `custom-state-options-count-unchecked` | CO. `M31-05` | D | DUQ | 開 | MS 記載なし |
| 1866 | `state-code-prefix-case-d-not-adopted` | CO. `M31-05` | D | D | 判定不能 | MS 記載なし |
| 1867 | `m31-05-kachousen-stem-guess` | CO. `M31-05` | D | D | 開 | MS 記載なし |
| 1892 | `pkg-diff-zero-completion-condition-conflicts-with-ru` | CQ. `M35-03` | D | DQW | 開 | MS 記載なし |
| 1906 | `a3-exclusion-cut-by-location-not-content` | CR. `M26-03` | U | UQW | 判定不能 | MS 記載なし |
| 1907 | `csv-column-contract-23-vs-24-stale` | CR. `M26-03` | D | DUQW | 開 | MS 記載なし |
| 1908 | `battlelog-decision-host-mismatch` | CR. `M26-03` | ? | — | 開 | MS 記載なし |
| 1909 | `legal-decision-docs-have-no-decision-date` | CR. `M26-03` | W | W | 開 | MS 記載なし |
| 1910 | `a4-premises-change-unverifiable` | CR. `M26-03` | Q | Q | 判定不能 | MS 記載なし |
| 1926 | `special-family-tail-order-needs-move-id-resequencing` | CS. `M30-04` | U | UQ | 判定不能 | MS 記載なし |
| 1927 | `move-detail-last-changed-game-version-always-nil` | CS. `M30-04` | A | AQ | 判定不能 | クローズ済み MS |
| 1928 | `import-order-baseline-message-contradicts-header` | CS. `M30-04` | U | UQ | 判定不能 | MS 記載なし |
| 1942 | `lan-consent-gate-is-ui-only` | CT. `M26-05` | U | UQW | 判定不能 | MS 記載なし |
| 1943 | `e2e-parallel-rationale-stale-after-workers-one` | CT. `M26-05` | U | UQ | 判定不能 | MS 記載なし |
| 1959 | `health-endpoint-has-no-app-identifier` | CU. `M34-02` | Q | QW | 判定不能 | MS 記載なし |
| 1960 | `database-path-relative-cwd-basis` | CU. `M34-02` | ? | — | 判定不能 | MS 記載なし |
| 1961 | `config-validate-skips-logging-level` | CU. `M34-02` | U | U | 判定不能 | MS 記載なし |
| 1962 | `config-problem-marker-needs-maintenance` | CU. `M34-02` | U | UQ | 判定不能 | MS 記載なし |
| 1963 | `duplicate-launch-not-in-file-log` | CU. `M34-02` | U | U | 判定不能 | MS 記載なし |
| 1964 | `hidewindow-true-side-untested` | CU. `M34-02` | Q | Q | 判定不能 | MS 記載なし |
| 1965 | `field-test-blocked-by-devcontainer-port-forward` | CU. `M34-02` | Q | Q | 判定不能 | クローズ済み MS |
| 1966 | `derived-docs-stale-after-m34` | CU. `M34-02` | D | DQ | 判定不能 | MS 記載なし |
| 1982 | `perfect-variant-naming-split-prefix-vs-suffix` | CV. `M30-05` | D | DUQ | 判定不能 | クローズ済み MS |
| 1983 | `roster-test-db-row-count-stale` | CV. `M30-05` | D | DQ | 判定不能 | クローズ済み MS |
| 1984 | `seed-roster-loader-duplicated` | CV. `M30-05` | D | DUQ | 判定不能 | クローズ済み MS |
| 1998 | `setup-only-exclusion-repoints-stage2-resolution` | CW. `M31-06` | D | DUQ | 判定不能 | MS 記載なし |
| 1999 | `setup-only-flag-granularity-splits-special-families` | CW. `M31-06` | Q | Q | 判定不能 | MS 記載なし |
| 2000 | `surface-buckets-context-default-is-provisional` | CW. `M31-06` | U | UQ | 判定不能 | クローズ済み MS |
| 2014 | `lily-condor-dive-follow-up-label-collision` | CX. `M30-06` | D | DUQW | 開 | MS 記載なし |
| 2015 | `family-label-collapse-strength-word-correspondence-u` | CX. `M30-06` | D | DUQ | 判定不能 | MS 記載なし |
| 2016 | `m30-07-intentionally-breaks-m30-05-and-06-floors` | CX. `M30-06` | U | UQ | 判定不能 | クローズ済み MS |
| 2030 | `usermanual-no-reachable-path` | CY. `M32-01` | R | RUQW | 開 | MS 記載なし |
| 2031 | `design-desk-artifacts-are-all-advance-deliverables` | CY. `M32-01` | Q | QW | 開 | MS 記載なし |
| 2033 | `b6-classic-only-statement-triplicated` | CY. `M32-01` | R | RUQ | 判定不能 | MS 記載なし |
| 2034 | `m32-overview-b3-quote-stale` | CY. `M32-01` | Q | Q | 判定不能 | MS 記載なし |
| 2035 | `m32-02-must-remove-provisional-wording` | CY. `M32-01` | R | RW | 判定不能 | クローズ済み MS |
| 2047 | `b1-code-signing-deferred` | CZ. 配布物を組む仕組みが存在しない | B | BR | 判定不能 | MS 記載なし |
| 2061 | `move-code-rename-breaks-later-handwritten-migrations` | DA. `M30-07` | D | DQ | 開 | MS 記載なし |
| 2062 | `rule9-cohort-rescue-not-surfaced-in-instructions` | DA. `M30-07` | D | DQW | 判定不能 | MS 記載なし |
| 2063 | `code-facts-indexes-migration-numbers` | DA. `M30-07` | D | DUQW | 開 | MS 記載なし |
| 2064 | `three-point-update-down-below-golden-version` | DA. `M30-07` | D | DQ | 開 | MS 記載なし |
| 2078 | `carry-distance-ui-not-wired-to-screen（A）` | DB. リリース前要望の束 | D | DUQ | 判定不能 | MS 記載なし |
| 2079 | `combo-carry-distance-record（既存行の更新）` | DB. リリース前要望の束 | D | DUQ | 判定不能 | MS 記載なし |
| 2080 | `release-pre-request-batch-b01-b15` | DB. リリース前要望の束 | B | BRUQ | 開 | MS 記載なし |
| 2081 | `usermanual-body-goes-stale-if-ui-changes-after` | DB. リリース前要望の束 | B | BUQW | 開 | MS 記載なし |
| 2095 | `m33-groups-s02-s06-straddle-license-layers` | DC. `M33-01` | Q | Q | 判定不能 | MS 記載なし |
| 2096 | `m33-000009-eighth-retirement-candidate` | DC. `M33-01` | D | DQ | 判定不能 | MS 記載なし |
| 2097 | `supp001-s27-migration-count-as-built` | DC. `M33-01` | D | DQW | 判定不能 | MS 記載なし |
| 2098 | `m33-users-tags-seed-vs-user-predicate-undefined` | DC. `M33-01` | D | DUQ | 開 | クローズ済み MS |
| 2099 | `m33-02-sqlite-sequence-traps` | DC. `M33-01` | D | D | 開 | クローズ済み MS |
| 2115 | `m31-02-tag-field-drag-flaky-in-full-run（既存行の更新）` | DD. `M37-01` | Q | Q | 判定不能 | クローズ済み MS |
| 2116 | `position-bands-duplicated-go-and-ts（既存行の更新）` | DD. `M37-01` | Q | Q | 判定不能 | MS 記載なし |
| 2117 | `duplicate-precheck-ignores-position-mass（既存行の更新）` | DD. `M37-01` | U | UQ | 判定不能 | MS 記載なし |
| 2137 | `option-count-literals-do-not-track-enum` | DE. `M37-03` | Q | Q | 開 | MS 記載なし |
| 2138 | `enum-sync-in-constants-counts-test-files` | DE. `M37-03` | U | UQ | 開 | MS 記載なし |
| 2139 | `enum-value-range-single-source-unverified-for-other-` | DE. `M37-03` | D | DUQW | 開 | MS 記載なし |
| 2140 | `m19-03-setup-results-spec-flaky` | DE. `M37-03` | B | BUQ | 開 | MS 記載なし |
| 2141 | `release-pre-request-batch-b01-b15（既存行の更新）` | DE. `M37-03` | B | BRUQW | 判定不能 | MS 記載なし |
| 2142 | `migration-000113-unused-gap` | DE. `M37-03` | B | BDQW | 開 | MS 記載なし |
| 2158 | `modifier-display-differs-editor-and-viewer` | DF. `M37-02` | U | UQW | 開 | MS 記載なし |
| 2159 | `modifier-set-and-wording-final-review` | DF. `M37-02` | D | DUW | 開 | MS 記載なし |
| 2160 | `modifier-flag-labels-triplicated-without-check` | DF. `M37-02` | U | UQW | 判定不能 | MS 記載なし |
| 2161 | `testid-prefix-scan-counts-non-button-elements` | DF. `M37-02` | U | UQW | 判定不能 | MS 記載なし |
| 2162 | `virtual-controller-narrow-width-unverified-on-device` | DF. `M37-02` | R | RUQ | 開 | MS 記載なし |
| 2163 | `m31-02-tag-field-drag-flaky-in-full-run（既存行の更新）` | DF. `M37-02` | U | UQ | 判定不能 | MS 記載なし |
| 2181 | `position-mass-invariant-closes-one-direction-only` | DG. `M37-05` | U | UQW | 判定不能 | MS 記載なし |
| 2182 | `csv-import-precheck-duplicate-uses-unnormalized-posi` | DG. `M37-05` | D | DQ | 開 | MS 記載なし |
| 2183 | `position-mass-prefill-only-on-field-blur` | DG. `M37-05` | U | UQ | 開 | MS 記載なし |
| 2197 | `modifier-cancel-drive-rush-label-split` | DH. `M37-06` | U | U | 開 | MS 記載なし |
| 2198 | `des004-flag-label-doc-sync-unchecked` | DH. `M37-06` | U | UQW | 開 | MS 記載なし |
| 2199 | `modifier-retired-flag-display-unverified-on-real-db` | DH. `M37-06` | U | UQ | 判定不能 | MS 記載なし |
| 2200 | `gofmt-red-before-m37-06` | DH. `M37-06` | ? | — | 判定不能 | MS 記載なし |
| 2201 | `modifier-flag-labels-triplicated-without-check（既存行の更` | DH. `M37-06` | Q | QW | 判定不能 | MS 記載なし |
| 2202 | `modifier-display-differs-editor-and-viewer（既存行の更新）` | DH. `M37-06` | U | UW | 開 | MS 記載なし |
| 2218 | `b02-burnout-punish-finder（★新規。M37-04からの請求）` | DI. `M37-04` | B | BRUQW | 開 | MS 記載なし |
| 2219 | `is-derived-inconsistent-for-whole-target-combo-rows` | DI. `M37-04` | D | D | 開 | MS 記載なし |
| 2220 | `punish-scan-response-startup-means-first-hit` | DI. `M37-04` | D | DUQW | 開 | MS 記載なし |
| 2221 | `migration-down-contradicts-golden-after-data-fix（★新規` | DI. `M37-04` | D | DQW | 開 | MS 記載なし |
| 2222 | `m19-flag-semantics-drift（既存行の更新）` | DI. `M37-04` | U | U | 判定不能 | MS 記載なし |
| 2223 | `fastest-unreachable-row-count-asserted-in-des003` | DI. `M37-04` | D | DQW | 判定不能 | MS 記載なし |
| 2224 | `commit-granularity-unfixable-after-push（★新規。出所はレビュー低` | DI. `M37-04` | U | UQ | 判定不能 | MS 記載なし |
| 2238 | `docs-map-has-no-incomplete-tree-guard（★新規。M-185の対処）` | DJ. `M37-07` | Q | QW | 開 | MS 記載なし |
| 2239 | `progress-summary-stalled-at-m24（★新規。D-883の実測）` | DJ. `M37-07` | Q | QW | 開 | MS 記載なし |
| 2240 | `duplicate-key-constant-is-not-wired（★新規。D-881の案C）` | DJ. `M37-07` | Q | QW | 開 | MS 記載なし |
| 2241 | `situation-value-omits-three-columns-in-export（★新規。レビ` | DJ. `M37-07` | U | UQ | 開 | MS 記載なし |
| 2242 | `playwright-test-leaves-ports-occupied（★新規。レビュー低-2）` | DJ. `M37-07` | Q | Q | 開 | MS 記載なし |
| 2243 | `csv-import-precheck-duplicate-uses-unnormalized-posi` | DJ. `M37-07` | D | DQ | 判定不能 | MS 記載なし |
| 2244 | `grep-and-test-output-truncated-by-head（★新規。M37-07§7-` | DJ. `M37-07` | Q | QW | 判定不能 | MS 記載なし |
| 2245 | `new-label-as-superstring-of-existing-label（★新規。M37-0` | DJ. `M37-07` | U | UQ | 開 | MS 記載なし |
| 2263 | `combo-list-column-default-invisible-after-first-touc` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2264 | `combo-list-filter-retention-scope-unreadable` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2265 | `setup-condition-tristate-reads-as-exclusive` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2266 | `combo-detail-three-destructive-actions-indistinguish` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2267 | `combo-editor-key-change-save-has-no-visible-cue` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2268 | `import-parent-resolution-mark-contradicts-result` | DK. `M32-02` | U | UQW | 開 | MS 記載なし |
| 2269 | `trash-mixes-two-origins-with-time-asymmetry` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2270 | `game-update-two-edit-entrances-behave-differently` | DK. `M32-02` | U | UQW | 開 | MS 記載なし |
| 2271 | `punish-absent-move-has-two-different-causes` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2272 | `punish-two-registration-paths-differ-in-auto-adopt` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2273 | `punish-list-third-section-nesting-unreadable` | DK. `M32-02` | W | W | 開 | MS 記載なし |
| 2281 | `mycombo-status-not-switchable-on-its-own-screen` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2282 | `setup-conditions-editable-only-from-parent-combo` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2283 | `preset-vs-moves-grid-role-split-not-discoverable` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2284 | `punish-unknown-damage-fix-requires-moves-grid` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2285 | `password-recovery-notice-duplicated-in-two-screens` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2286 | `game-update-badge-only-on-detail` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2292 | `des005-section-name-uses-retired-word-import` | DK. `M32-02` | Q | QW | 開 | MS 記載なし |
| 2293 | `retired-words-guard-does-not-scan-docs` | DK. `M32-02` | U | UQW | 開 | MS 記載なし |
| 2294 | `import-screen-has-two-names` | DK. `M32-02` | D | DUQW | 開 | MS 記載なし |
| 2295 | `intake-japanese-export-katakana-asymmetry` | DK. `M32-02` | W | W | 開 | MS 記載なし |
| 2303 | `settings-screen-has-six-sections` | DK. `M32-02` | A | AU | 開 | MS 記載なし |
| 2304 | `combo-list-carries-too-many-roles` | DK. `M32-02` | U | U | 開 | MS 記載なし |
| 2305 | `combo-editor-has-fourteen-display-items` | DK. `M32-02` | D | DUW | 開 | MS 記載なし |
| 2306 | `punish-search-has-two-kinds-of-reject` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2316 | `user-select-not-persisted-reads-as-bug` | DK. `M32-02` | U | UW | 開 | MS 記載なし |
| 2317 | `settings-backup-restore-buttons-disabled-in-release` | DK. `M32-02` | A | ARU | 判定不能 | クローズ済み MS |
| 2318 | `tag-category-color-one-way-only` | DK. `M32-02` | U | U | 開 | MS 記載なし |
| 2324 | `macos-artifact-name-asymmetry（★新規。D-887）` | DK. `M32-02` | R | RQW | 判定不能 | クローズ済み MS |
| 2325 | `export-limit-comment-stale-in-code（★新規）` | DK. `M32-02` | Q | QW | 開 | MS 記載なし |
| 2326 | `des005-screen-inventory-table-missing-rows（★新規）` | DK. `M32-02` | U | UQW | 開 | MS 記載なし |
| 2327 | `usermanual-chapter-to-des005-map-not-in-deliverable（` | DK. `M32-02` | U | UQW | 開 | MS 記載なし |
| 2328 | `usermanual-reach-path-undecided（P-57の既存行へ足す観点）` | DK. `M32-02` | R | RUQ | 判定不能 | MS 記載なし |
| 2346 | `change187-m32-handoff-not-picked-up（★新規）` | DL. `M32-03` | U | UQ | 開 | MS 記載なし |
| 2347 | `usermanual-password-recovery-lacks-tray-route（★新規）` | DL. `M32-03` | R | RU | 開 | クローズ済み MS |
| 2349 | `punish-scan-response-startup-means-first-hit（既存行の更新）` | DL. `M32-03` | D | DUW | 判定不能 | MS 記載なし |
| 2350 | `usermanual-modifier-badge-explained-only-in-ch05（★新規` | DL. `M32-03` | U | UQ | 開 | MS 記載なし |
| 2351 | `usermanual-ui-roughness-additions-from-m32-03（★新規。UI` | DL. `M32-03` | U | UQ | 開 | MS 記載なし |
| 2368 | `release-gate-missing-before-publishing（★新規。★★最重要）` | DM. `M36-01` | R | RUQW | 開 | クローズ済み MS |
| 2369 | `readme-generation-note-now-ships-to-users（★新規）` | DM. `M36-01` | R | RQ | 開 | MS 記載なし |
| 2370 | `check-release-archive-not-in-claude-md-table（★新規）` | DM. `M36-01` | R | RQW | 判定不能 | MS 記載なし |
| 2371 | `m36-01-instruction-errata（★新規。記録のみ）` | DM. `M36-01` | Q | Q | 判定不能 | MS 記載なし |
| 2372 | `usermanual-no-reachable-path（既存行の更新）` | DM. `M36-01` | R | R | 判定不能 | MS 記載なし |
| 2374 | `rights-holder-contact-channel-missing（既存行の更新）` | DM. `M36-01` | R | R | 判定不能 | MS 記載なし |
| 2390 | `retired-words-scan-root-limited-to-web-src` | DN. `M38-02` | R | RDQW | 開 | MS 記載なし |
| 2391 | `code-facts-hardcodes-nav-labels-and-goes-stale` | DN. `M38-02` | U | UQW | 開 | MS 記載なし |
| 2392 | `e2e-combo-crud-comment-may-conflict-with-m38-01` | DN. `M38-02` | U | UQ | 判定不能 | MS 記載なし |
| 2393 | `instruction-prohibition-outlives-its-basis` | DN. `M38-02` | R | RQ | 判定不能 | MS 記載なし |
| 2405 | `hit-type-null-rows-not-merged-with-normal` | DO. `M38-01` | D | DUW | 判定不能 | MS 記載なし |
| 2406 | `consumed-gauge-zero-fill-rationale-lapsed` | DO. `M38-01` | ? | — | 判定不能 | MS 記載なし |
| 2407 | `start-gauge-null-named-twice` | DO. `M38-01` | U | U | 判定不能 | MS 記載なし |
| 2408 | `des006-valc13-patch-note-mismatch` | DO. `M38-01` | Q | QW | 開 | MS 記載なし |
| 2409 | `setplay-suggestion-number-inputs-keep-spinner` | DO. `M38-01` | U | U | 開 | MS 記載なし |
| 2410 | `instruction-overridden-by-developer-ruling` | DO. `M38-01` | Q | QW | 判定不能 | MS 記載なし |
| 2411 | `unspecified-represented-three-ways` | DO. `M38-01` | R | RDUQW | 開 | MS 記載なし |
| 2412 | `options-helper-can-add-values-outside-domain` | DO. `M38-01` | U | UQW | 判定不能 | MS 記載なし |
| 2428 | `release-manual-gitkeep-bundled` | DP. `M38-03` | R | RQW | 判定不能 | クローズ済み MS |
| 2429 | `old-archive-name-remains-in-desk-docs` | DP. `M38-03` | R | RQW | 判定不能 | MS 記載なし |
| 2430 | `check-md-emphasis-is-not-portable` | DP. `M38-03` | Q | Q | 開 | MS 記載なし |
| 2431 | `m19-04-progress-log-index-missing` | DP. `M38-03` | Q | QW | 開 | MS 記載なし |
| 2449 | `migration-license-check-blind-to-write-target-when-d` | DQ. `M33-02` | D | DUQ | 開 | クローズ済み MS |
| 2450 | `m33-02-history-and-golden-tests-red-until-m33-03` | DQ. `M33-02` | D | DUQ | 開 | クローズ済み MS |
| 2451 | `reuse-frozen-table-removal-invalidates-three-design-` | DQ. `M33-02` | D | DQW | 開 | クローズ済み MS |
| 2452 | `m33-production-source-stale-migration-number-refs` | DQ. `M33-02` | D | DUQW | 開 | クローズ済み MS |
| 2453 | `m33-03-carryover-stale-refs-and-derived-docs` | DQ. `M33-02` | R | RDQW | 開 | クローズ済み MS |
| 2465 | `claude-md-to-agents-md-unification` | DR. 開発者から直接受けた要求 | R | RDUQW | 判定不能 | MS 記載なし |
| 2477 | `contract-test-category-gone-after-single-series` | DS. `M33-03` | D | DQW | 開 | MS 記載なし |
| 2478 | `rules-m1905-lives-in-wrong-package` | DS. `M33-03` | D | DQ | 開 | MS 記載なし |
| 2479 | `stale-ref-census-formula-misses-stem-form` | DS. `M33-03` | D | DQ | 判定不能 | MS 記載なし |
| 2480 | `accidentally-correct-000001-references` | DS. `M33-03` | D | DQ | 判定不能 | MS 記載なし |
| 2481 | `m33-03-carryover-minor-items` | DS. `M33-03` | D | DUQ | 開 | MS 記載なし |
| 2482 | `userdata-migration-prompt-needs-alias-id-handling` | DS. `M33-03` | D | DUQ | 開 | MS 記載なし |
| 2498 | `test-expectation-literal-vs-constant-policy` | DT. `M39-01` | D | DQW | 開 | MS 記載なし |
| 2499 | `no-single-step-down-test-exists` | DT. `M39-01` | D | DQ | 開 | MS 記載なし |
| 2500 | `completion-report-recheck-has-no-evidence-requiremen` | DT. `M39-01` | Q | Q | 判定不能 | MS 記載なし |
| 2518 | `m40-01-instruction-cites-nonexistent-change-notifica` | DU. `M40-01` | Q | QW | 開 | MS 記載なし |
| 2536 | `followup-declared-but-never-filed` | DV. `M40-02` | U | UQW | 開 | MS 記載なし |
| 2537 | `expanded-ids-persistence-unguarded` | DV. `M40-02` | U | UQW | 開 | MS 記載なし |
| 2538 | `recent-combos-limit-magic-number` | DV. `M40-02` | Q | Q | 開 | MS 記載なし |
| 2539 | `shallow-clone-blocks-provenance-git-log` | DV. `M40-02` | R | RDU | 開 | MS 記載なし |
| 2540 | `setup-hooks-test-import-order-violation` | DV. `M40-02` | Q | Q | 開 | MS 記載なし |
| 2556 | `playbook-revision-history-gap` | DW. 公開前準備セッション | Q | Q | 開 | MS 記載なし |
| 2557 | `sf6-data-freshness-confirmed-but-untracked` | DW. 公開前準備セッション | R | RDQ | 判定不能 | MS 記載なし |
| 2571 | `db-schema-newer-than-binary-raw-error` | DX. 初回公開リリース `v0.1.0` | A | ADQ | 開 | MS 記載なし |
| 2572 | `wizard-skipped-when-default-port-occupied` | DX. 初回公開リリース `v0.1.0` | U | UQ | 開 | MS 記載なし |
| 2573 | `compare-table-sticky-column-on-mobile` | DX. 初回公開リリース `v0.1.0` | U | UQ | 開 | MS 記載なし |
| 2574 | `drive-start-input-6-decimal-blocked` | DX. 初回公開リリース `v0.1.0` | ? | — | 開 | MS 記載なし |
| 2575 | `compare-png-uneven-column-width` | DX. 初回公開リリース `v0.1.0` | U | U | 開 | MS 記載なし |
| 2576 | `dependabot-alerts-kept-open-as-watch` | DX. 初回公開リリース `v0.1.0` | R | RUQ | 判定不能 | MS 記載なし |
| 2578 | `public-release-sync-automation` | DX. 初回公開リリース `v0.1.0` | R | RDUQ | 開 | MS 記載なし |
| 2579 | `prerelease-checklist-section6-stale` | DX. 初回公開リリース `v0.1.0` | R | RQW | 開 | MS 記載なし |
| 2591 | `implement-commands-no-hang-stop` | DY. 開発者から直接受けた要求 | D | DQ | 開 | MS 記載なし |
| 2592 | `docs-archive-phase-boundary-sweep` | DY. 開発者から直接受けた要求 | R | RQ | 判定不能 | MS 記載なし |
| 2593 | `dist-binary-ldflags-strip-not-applied` | DY. 開発者から直接受けた要求 | R | RUQW | 開 | MS 記載なし |
| 2594 | `gitignore-lists-unrelated-project-dirs` | DY. 開発者から直接受けた要求 | R | RQW | 開 | クローズ済み MS |
| 2595 | `playbook-and-retrospective-not-split` | DY. 開発者から直接受けた要求 | D | DQW | 開 | MS 記載なし |
| 2631 | `ps1-outside-check-artifact-integrity-universe` | DZ. 改善レーン 束 E | R | RQ | 判定不能 | MS 記載なし |
| 2632 | `ps1-staging-dir-leaks-on-interrupt` | DZ. 改善レーン 束 E | R | R | 開 | MS 記載なし |
| 2633 | `ps1-review-misses-cross-os-defects` | DZ. 改善レーン 束 E | U | UQ | 開 | MS 記載なし |
| 2655 | `release-extraneous-check-not-wired` | EA. 改善レーン 束 D | R | RQ | 開 | クローズ済み MS |
| 2658 | `scale-observation-ts-linecount-method-changed` | EA. 改善レーン 束 D | U | UW | 開 | MS 記載なし |
| 2659 | `observation-role-registration-pending` | EA. 改善レーン 束 D | D | DUQW | 判定不能 | MS 記載なし |
| 2660 | `scale-observation-capacity-axes-unmeasured` | EA. 改善レーン 束 D | U | UQW | 開 | MS 記載なし |
| 2661 | `check-release-archive-scope-note-missing` | EA. 改善レーン 束 D | R | RQ | 開 | MS 記載なし |
| 2662 | `lane-d-lessons-to-retrospective` | EA. 改善レーン 束 D | U | UQ | 開 | クローズ済み MS |
| 2692 | `settings-json-self-modification-blocked` | EB. 改善レーン 束 A / B / C ＋ git 取り | U | UQ | 開 | MS 記載なし |
| 2693 | `messaging-bypasses-design-desk-guard` | EB. 改善レーン 束 A / B / C ＋ git 取り | Q | QW | 開 | MS 記載なし |
| 2694 | `command-validation-block-duplicated-across-4-clis` | EB. 改善レーン 束 A / B / C ＋ git 取り | D | DUQ | 判定不能 | MS 記載なし |
| 2696 | `progress-log-index-check-env-dependent-m19-04` | EB. 改善レーン 束 A / B / C ＋ git 取り | U | UIQ | 判定不能 | MS 記載なし |
| 2697 | `git-integrate-guard-blocks-verbatim-logging` | EB. 改善レーン 束 A / B / C ＋ git 取り | U | UQ | 開 | MS 記載なし |
| 2698 | `cloud-git-push-u-flag-conflicts-with-hook` | EB. 改善レーン 束 A / B / C ＋ git 取り | U | UQ | 開 | MS 記載なし |
| 2702 | `handover-root-holds-15-phase3-era-files` | EB. 改善レーン 束 A / B / C ＋ git 取り | R | RDQW | 開 | MS 記載なし |
| 2703 | `m26-04-scanoss-followup-report-name-off-type` | EB. 改善レーン 束 A / B / C ＋ git 取り | Q | QW | 開 | MS 記載なし |
| 2704 | `manufacturing-cli-change-needs-codex-sync` | EB. 改善レーン 束 A / B / C ＋ git 取り | R | RDQ | 開 | MS 記載なし |
| 2706 | `cleanup-docs-editable-scope-points-at-claude-md` | EB. 改善レーン 束 A / B / C ＋ git 取り | U | UQ | 開 | MS 記載なし |
| 2725 | `autonomous-acceptance-criteria-phase5-reference` | EC. `/cleanup_docs` | Q | QW | 開 | MS 記載なし |
| 2726 | `playbook-model-allocation-refs` | EC. `/cleanup_docs` | R | RUQW | 開 | MS 記載なし |
| 2739 | `followup-backlog-detached-rows-invisible-to-checker` | ED. フェーズ5 キックオフ | U | UQ | 判定不能 | クローズ済み MS |
| 2740 | `ci-canary-failure-notification-unverified` | ED. フェーズ5 キックオフ | R | RDQ | 開 | MS 記載なし |

---

*以上。本資料は disposition ではない。配置 `docs/process/20260923-phase5-sorting-first-pass.md`。*
