# M45-RESEARCH-01 調査報告: 内部品質 ・検査 ・文書の生きている行の実査

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M45-RESEARCH-01-internal-quality-inventory.md` v1.0.0 |
| 種別 | 調査報告（read-only ・judgement-free） |
| 実施 | 製造担当 Claude Code（武装していないクラウドセッション ・自動モード）／ 2026-09-29 |
| 観測 commit | `79ef198`（`Merge pull request #318`）。本報告の事実はすべてこの commit で取った |
| 変更したファイル | 本報告 ＋ `docs/progress/progress-log.md` への索引行の追記だけ（指示書 §0.2 の例外 2 件） |

## 0. 要旨

| 母集団 | 件数 | 生存 | 部分 | 失効 | 確認不能 |
|---|---:|---:|---:|---:|---:|
| A-1 一次分け付録 A の主軸 Q・W | 176 | 83 | 24 | 66 | 3 |
| A-2 2026-09-23 以降の追加行（割付欄が 4 種のどれか） | 19 | 15 | 0 | 3 | 1 |
| A-2 境界（割付欄が 4 種の外。内容は内部品質） | 12 | 8 | 3 | 1 | 0 |
| A-3 ボード §4 の保留 | 5 | 1 | 2 | 2 | 0 |
| A-4 名指しの 2 行 | 2 | 1 | 1 | 0 | 0 |
| 計（重複なし） | 214 | 108 | 30 | 72 | 4 |

- 母集団は重複なしで 214 行（followup 209 行 ＋ ボード §4 の保留 5 件）。出典は §2。
- 生存 ・部分の 138 行のうち、触る面が `docs` ・`scripts` ・`.claude` だけ（改善レーンで済む）のは 54 行、それ以外の面を含むのは 78 行、判定外 6 行（リポジトリ外の資料 4 ・`Makefile` のみ 1 ・`.github` のみ 1）。
- 失効 72 行のうち少なくとも 23 行は、実物では直っている（または決着している）のに followup の状態欄が「未着手」のまま残っている行である（§7-1）。同じ論点が 2〜4 行に分かれている組が少なくとも 9 組ある（§7-2）。
- 常設の検査 20 本のうち、ベースラインを超えたのは `check-enum-sync.sh`（29 ／ 28・WARN）の 1 本。`go test ./...` と `pnpm test` はどちらも合格（§5.2 ・§5.3）。
- 一次分けで主軸が Q ・W でも、中身が画面 ・データ ・リリースの行が 26 行ある（§6）。

## 1. 数え方

### 1.1 母集団の拾い方

- A-1＝`docs/process/20260923-phase5-sorting-first-pass.md` 付録 A の表を `awk` で読み、主軸列が `Q` か `W` の行を取った（176 行＝Q 158 ・W 18。一次分けの件数と一致）。付録 A の行番号は編集で動いているため、スラッグ（`*` ・`` ` `` ・空白を外した先頭 40 字の前方一致。複数当たれば節記号が同じもの、なお複数なら旧行番号に近いもの）で HEAD の `followup-backlog.md` と照合した。176 行すべてが 1 行ずつに一意に当たった（節記号の食い違い 0）。
- A-2＝一次分けの対象 commit `8eddb38` の台帳と HEAD の台帳を、`check-followup-backlog.sh` と同じ表の読み方で行に分け、先頭セルの識別子の出現回数の差で「2026-09-23 以降に足された行」を取った（173 行。すべて §EE 〜 §FS に在る。既存の節の中へ足された行は 0）。173 行の先頭セル ・割付欄 ・状態欄を全部読み、中身が内部品質 ・検査 ・テスト ・プロセス ・利用者向けでない文書で、かつ割付欄が「未割付」「改善レーン」「`M45`」「次に〜を触るサブ」のどれかに当たる 19 行を A-2 とした。
- A-2 境界＝割付欄が上の 4 種の外（「次の掃除レーン」「次の設計卓」「武装していない担当」「次の playbook の改訂」「テンプレートの次の手入れ」「次の退役の手番」「次の `/retrospective-digest-update`」「次に §5.16 を改訂する CHANGE」「`/sync_codex_config`」、閉じた `M46` への割付、割付の記載が「製造の読む規則へも 1 行」）だが、中身が内部品質であり、指示書 §1.1 の例示（testid の規約 等）に当たるものを含む 12 行。A-2 と分けて数えた。
- A-2 で取らなかったもの（173 − 31 行）＝画面 ・データ ・リリースの中身の行、割付欄が `M42` ・`M43` ・`M44` ・`M46` ・`M47` ・`M48` のサブや「開発者の判断」の行、「設計卓（log のバッチ反映）」の教訓行、条件付きの将来行（例＝「Web でホストする形へ進むとき」）、改善レーン割付だが画面の評価の調査である `screen-quality-eval-function-research`（L3160。指示書のヘッダが並走するとした改善レーン）。
- A-3＝`docs/process/parallel-board.md` §4 の `P-10` ・`P-20` ・`P-23` ・`P-34` ・`P-51`。
- A-4＝`followup-backlog-detached-rows-invisible-to-checker`（L2739・§ED）・`design-docs-contradict-settled-rulings`（L2773・§EF）。どちらも A-1 ・A-2 に含まれていないため、重複は 0 である。

### 1.2 判定の手順

1. 行の開閉は `scripts/check-followup-backlog.sh` の `classify()` を写した走査スクリプトで取った（写しの件数＝状態判定対象 960 行 ・開 542 ・解決済み 147 ・判定不能 271 が、本体の出力と一致することを確かめた）。§3 の `classify()` 列がそれである。
2. 214 行を行番号順に 8 束（27 ・27 ・27 ・27 ・27 ・27 ・27 ・25 行）に分け、read-only の調査エージェント 8 体に渡した。各エージェントは台帳の行を `sed -n` で読み、`M41-RESEARCH-01` の先行判定（在る行だけ）を参考として受け取り、HEAD の実物で確かめ直した。判定の定義は指示書 §4-B のとおり（生存 ／ 部分 ／ 失効 ／ 確認不能）。開発者の裁定で「対応不要」「現状維持」「記録のみで閉じる」と決着し、状態欄にもそう書かれている行は「失効」とし、根拠に裁定を書いた。
3. 統合＝8 束の出力表を読み、入力の行番号の集合と出力の行番号の集合が一致すること（欠け 0 ・余り 0 ・重複 0）、全行が 9 列であることを確かめた。
4. 抜き取りの裏取り（統合者が直接見たもの）＝L910（`web/src/features/combo/useFieldSequence.ts:46-65` に `M38-01` の ↑↓ の注記）・L1124（`scripts/public-snapshot-manifest.txt:25` の `DENY .devcontainer/**` ・ボード `D-850`）・L1275（`docs/legal/combmgr-license-strategy-outline.md:53` の §13 の節）・L2921 ・L3098 ・L1672（`check-import-order.sh` が 98 ／ 98）・L3151（`check-enum-sync.sh` の `"dash_forward"` 3 ファイル）。いずれもエージェントの記述と一致した。
5. `M41-RESEARCH-01` の軸 A で先行判定があった A-1 の 42 行（Q 39 ・W 3）について、本調査の判定と突き合わせた。一致 40 行、違い 2 行＝L422 `auth-unauthenticated-kdf-cost`（M41 は生存、本調査は失効。状態欄の「実装しないことが結論で確定した（`D-425`）」を裁定による失効と数えた。コードの事実は M41 と同じ）・L1477 `csv-export-import-limit-asymmetry`（M41 は生存、本調査は部分）。

### 1.3 使ったコマンド（統合者が直接打ったもの）

```bash
# 付録 A から Q ・W を抜く
awk -F'|' '/^\| [0-9]+ \|/ {...; if($5=="Q"||$5=="W") print}' docs/process/20260923-phase5-sorting-first-pass.md   # → 176
# 台帳の行を classify() 付きで全数ダンプ（check-followup-backlog.sh の scan() の写し）
python3 dump.py docs/handover/followup-backlog.md rows.json                    # → 960 行（開 542 ／ 解決済み 147 ／ 判定不能 271）
bash scripts/check-followup-backlog.sh | grep -A4 '## 判定結果'                  # → 同じ 542 ／ 147 ／ 271
# 一次分けの commit との差で足された行を取る
git show 8eddb38:docs/handover/followup-backlog.md > fb_old.md; python3 dump.py fb_old.md rows_old.json   # → 787 行（一次分けの 787 と一致）
# 常設検査の全数
for f in scripts/check-*.sh; do bash "$f" > "checks/$(basename "$f" .sh).txt" 2>&1; echo "$f rc=$?"; done
# テスト
go test ./... ; go test -count=1 ./... ; (cd web && pnpm test)
git status --short                                                              # → 空（最後まで）
```

調査エージェントが打った代表的なコマンドは付録 A。

## 2. A 母集団

| 区分 | 件数 | 出典 | 内訳 |
|---|---:|---|---|
| A-1 | 176 | 一次分け付録 A（主軸 Q 158 ・W 18） | HEAD の `classify()` ＝ 開 117 ／ 判定不能 47 ／ 解決済み 12。M41 の先行判定あり 42 行 |
| A-2 | 19 | 台帳 §EE 〜 §FS の追加 173 行から（§1.1） | §EI ・§EL ・§EM ・§EN ・§EO ・§EQ ・§ET ・§EU ・§EV ・§FA ・§FB ・§FC ・§FG ・§FI ・§FL ・§FQ ・§FS |
| A-2 境界 | 12 | 同上 | 割付欄が 4 種の外（§1.1）。§EI ・§EM ・§EN ・§EO ・§EP ・§EQ ・§ET ・§EV ・§EY ・§FG |
| A-3 | 5 | ボード §4 | `P-10` ・`P-20` ・`P-23` ・`P-34` ・`P-51` |
| A-4 | 2 | `phase5-overview` §3 の `M45` の名指し | L2739 ・L2773 |
| 計（重複なし） | 214 | | A 同士の重複 0（行番号 ・スラッグで照合） |

- A-1 の Q 行 158 件の判定＝生存 76 ／ 部分 23 ／ 失効 56 ／ 確認不能 3。W 行 18 件＝生存 7 ／ 部分 1 ／ 失効 10 ／ 確認不能 0。
- 「重複なし」は行の単位である。同じ論点が別の行に分かれている組（§7-2）は、行としては別に数えた。

## 3. B 判定

`行` は HEAD（`79ef198`）の `docs/handover/followup-backlog.md` の行番号。同定はスラッグで行うこと。`M41 の先行判定` は 2026-09-23 時点の `M41-RESEARCH-01` 軸 A の判定（`M41軸B:` は軸 B の文書ふるいの結果）。根拠は調査エージェントの記述をそのまま載せた。

| 行 | 出所 | スラッグ | 節 | 一次分け主軸 | classify() | M41 の先行判定 | 判定 | 根拠 |
|---|---|---|---|---|---|---|---|---|
| 45 | A-1 | `⑧` | A | Q | resolved | 失効・解消済み | 失効 | `migrations/000001_init_schema.up.sql:142` `drive_available_at_start REAL`（0〜6・0.5 刻み）・:160 `drive_gauge_consumed REAL`。`docs/design/03-data-model.md:471,475` も REAL で反映済み（0.5 刻み担保は CHANGE-138 で「許容」と裁定）。`web/src/features/combo/schema.test.ts:5` に小数許容のテスト。状態欄も「解消済み」 |
| 81 | A-1 | `F12-4` | B | Q | uncertain | 生存 | 生存 | `web/e2e/m12-06-draft-promotion.spec.ts`・`m12-06-presence-detection.spec.ts` を `rush` で grep → presence-detection:30 の「ドライブラッシュ」（起き攻めオプション）1 件のみ。`rush_` を含む spec は `moves-edit` / `m30-01` / `m47-05` / `m14-03d` の 4 本で、昇格・presence-detection の文脈は無い |
| 85 | A-1 | `F12-6` | B | Q | resolved | 失効・前提消滅 | 失効 | 状態欄に「2026-09-23 対応不要（前提消滅）」。HEAD の migrations は 26 ファイル（000001〜000013）に統合済みで `INSERT INTO combos`／`DELETE FROM combos` を含むマイグレは 0 件（`grep -ln` 出力なし）。旧 000012（combos 削除の down）は現存しない（現 000012 は `data_preset_aliases_derived_priority`） |
| 110 | A-1 | `M14-f` | C | W | uncertain | — | 失効 | `docs/design/requirements.md:201` FR704＝「本体アプリのユーザー機能としては提供しない（M14 で降格）」。`docs/change-notes/phase3/CHANGE-055-M14-02-fr704-demotion-import-removal.md` と `change-report-055.md` が実在 |
| 111 | A-1 | `M14-g` | C | W | open | — | 失効 | `docs/design/01-tech-stack.md:34` §2.1 見出し「当初検討案。LAN 要件により §6 で不採用＝案C 採用」、:202 §4.1 冒頭に「【確定: 案C（Go + React）採用】」、:310 決定記録に「§2.1/§4.1 の旧推奨表記を §6 の案C 採用へ同期」 |
| 118 | A-1 | `M14-CHANGE` | C | W | uncertain | M41軸B:解消の記録あり | 失効 | CHANGE-053 は `docs/change-notes/phase3/` に通知書・change-report とも実在し `01-tech-stack.md:309-310` に反映。`LICENSE` / `README.md` 実在。MIT 確定は後に CHANGE-157（`01-tech-stack.md` §5・2026-09-06）で三層構成（AGPL/CC-BY-SA/MIT）へ差し替え済み。M14-i は `followup-backlog.md:112` で解消 |
| 127 | A-1 | `fe-e2e-throwaway-db` | C | Q | open | — | 失効 | `web/playwright.config.ts:6-12,54` 「E2E は使い捨て DB + 専用ポートの独立スタック（改善レーン E1）」・DB は `web/e2e/.tmp/tacpendium-e2e.db`。AGENTS.md §5 も同旨 |
| 129 | A-1 | `NFR406-phase-change` | C | W | open | — | 失効 | `docs/design/requirements.md:370,417`「NFR406 はフェーズ3 へ移設（CHANGE-077／2026-07-18）」 |
| 132 | A-1 | `doc-version-footer-drift` | C | W | open | — | 部分 | 検出は `scripts/check-instruction-format.sh:9,175-220,332-345` に実装済み（冒頭 `| バージョン |` と末尾 `vX.Y.Z` の照合）。ただし対象は `docs/instructions/*.md` 直下のみで `*overview*.md` は対象外（:207-211）、`docs/handover/` と `phase{N}/` 配下は未走査。実例：`docs/instructions/phase3/M14-overview.md` は冒頭 1.4.0／末尾 v1.2.0 のまま。裁定 D-115（末尾署名行から版を落とす）の実施も未確認（同ファイル末尾に版が残る） |
| 213 | A-1 | `G-5` | G | Q | resolved | 失効・解消済み | 失効 | `docs/handover/archive/followup-backlog-M40.md:142` 束ね行が「2026-08-27 決着・D-570。M24-09c 完了・受理。本行と束ねた 9 件をすべて閉じる」（CO-021＝本件）。HEAD `web/playwright.config.ts:99` `workers: 1`。spec は実在 |
| 214 | A-1 | `G-6` | G | Q | resolved | 失効・解消済み | 失効 | 同上 D-570 の束ね行で CO-022（m17-01）を閉じている。`web/e2e/m17-01-media-fields.spec.ts` 実在・`workers: 1` |
| 217 | A-1 | `G-9` | G | W | open | — | 失効 | `docs/design/supp-001-detailed-design.md:597-606` §3.3.3 の表は `parry_drive_rush` / `cancel_drive_rush` の 2 値のみで、「dash は非技 type から撤去（CHANGE-064／M16-04・自由改訂）…system move」の注記が入っている |
| 221 | A-1 | `G-14a` | G | Q | resolved | 失効・解消済み | 失効 | (a) `web/src/pages/IntakeHelperPage.tsx:282`「別の AI サービスでも試してください」。(b) `web/src/features/intake/prompt.ts:80-103` 回数展開・切れ目明示・分岐の行単位化（例付き）。(c) `web/src/features/intake/user-rules-storage.ts:8` `intake-helper-user-rules-v1` |
| 262 | A-1 | `fk-enforcement-per-connection（l）` | H | Q | open | — | 失効 | `internal/infra/db/db.go:38-41` DSN に `_pragma=busy_timeout(5000)&_pragma=foreign_keys(1)&…` を接続単位で指定（:32 に「16 接続中 15 本 OFF」の実測と是正の経緯）。追記の自己デッドロックは「`SetMaxOpenConns(1)` を採る場合」の条件付きで、本番コードに `SetMaxOpenConns` は 0 件（テスト 2 ファイルのみ）。`validation.Dependencies`（`internal/service/validation/combo.go:49`）に tx 版の入口は無いまま |
| 264 | A-1 | `custom-states-head-terminus（q）` | H | Q | open | — | 失効 | `grep -rn "CustomStatesSeedDown" --include=*.go .` → 0 件。`internal/infra/migration/migrate_test.go` は 580 行で :849 は存在せず、`func Test` 一覧に同名テストなし（マイグレ統合後）。前提の対象テストが無い |
| 265 | A-1 | `followup-backlog-symbol-vs-slug` | H | Q | open | — | 生存 | `followup-backlog.md` の `**slug**（記号）` 形式の行が 13 件残存、うち `（p）` 2 件・`（q）` 2 件が重複（`grep -on` → `uniq -c`）。状態欄「D-205 で当面そのまま」 |
| 267 | A-1 | `fastest-unreachable-c-type-naming-gap` | H | Q | open | — | 生存 | `character_data/*.csv` 2743 行中、`move_code` に air/aerial/dive を含み `is_aerial=false` の行が 65 件（例 `blanka/aerial_rolling_attack_*`・`chun_li/aerial_hundred_lightning_kicks_*` は `fastest_unreachable=false`、`dhalsim/aerial_yoga_*` は true）。`is_aerial` の意味は `docs/design/03-data-model.md:356` でラッシュ可否用のまま。`fastest_unreachable` は現在 CSV 列（:361・M47-05 で juri/mai `air_throw` を個別に true 化）。推測：網羅性の保証が無い点は変わっていない |
| 272 | A-1 | `des003-status-line-emphasis-imbalance` | H | Q | open | — | 失効 | `docs/design/03-data-model.md:8` の `**` は 428 個（偶数）。`bash scripts/check-md-emphasis.sh docs/design/03-data-model.md`（markdown-it-py 実レンダラ）の検出 6 行（338/357/429/918/983/1012）に 8 行目は含まれない |
| 273 | A-1 | `meta-version-cell-accumulates-history` | H | Q | open | — | 部分 | 名指し 2 件は解消：`docs/process/parallel-board.md:7` のバージョン行は 621 文字・「現行版と日付だけを持つ」、`m19-desk-status.md` は `find docs` で不在。設計書 9 本のバージョン行は 32〜34 文字。一方、`docs/instructions/phase3/M19-overview.md`（25,228 文字）・`phase4/phase4-overview.md`（7,217）・`phase3/M19-04c-data-corrections.md`（7,050）等はバージョンセルに「以下は前版の記述」を継ぎ足した形が残る |
| 274 | A-1 | `board-ruling-measurement-values-errata` | H | Q | uncertain | — | 失効 | 状態欄「対応済（2026-08-09・設計卓が errata を発行＝D-259）」 |
| 277 | A-1 | `tp02-chain-cancel-total-remaining` | H | Q | open | — | 生存 | `character_data/*.csv` で `chain_cancel_total` が埋まっているのは 2743 行中 89 行。名指しの `m_bison/shadow_rise_{light,medium,heavy,od}` 4 行はすべて空。`character_data/chain-cancel-measurements.md` は「確定値 93 件・31 キャラ」で LP/LK 系のみ |
| 282 | A-1 | `instruction-change-column-lacks-subject` | H | Q | open | — | 部分 | 標準テンプレ `docs/instructions/templates/M{N}-{NN}-{slug}.template.md` のメタ表（:86-97）には CHANGE 行自体が無く、:531 の記入指針に「要なら設計担当が CHANGE 起票」がある。データ用テンプレ `M{N}-{NN}-data.template.md:36` は `| CHANGE | {{起票する／不要}}（{{根拠}}…）|` で主語が無いまま |
| 283 | A-1 | `setup-create-invalid-value-status` | H | W | open | — | 生存 | `internal/api/setup/handler.go:35-52` `CreateSetup` は `setupsvc.ErrNotFound` 以外の err を 500 `internal_error` へ落とす。`ErrInvalidResultValue` の写像は `setup_results_handler.go:105-110`（`setupResultError`）と `internal/api/combo/handler.go:59-61` にだけある。サービス側 `insertVerifiedConditions`（`internal/service/setup/service.go:297,362`・`setup_results.go:160`）は同センチネルを返す経路 |
| 291 | A-1 | `emphasis-flanking-violations` | H | Q | open | — | 部分 | 実レンダラ検査 `scripts/check-md-emphasis.sh`（markdown-it-py・right-flanking を明記）が導入済み。実行結果「現在 110 行 / ベースライン 110 行」＝閉じない強調 110 行が既存のまま残る（系統的な是正は未実施） |
| 304 | A-1 | `e2e-flaky-isolation（M14-03d由来…）` | I | Q | open | — | 失効 | `docs/handover/archive/followup-backlog-M40.md:142` の束ね行が割付対象に `e2e-flaky-isolation` を名指しし、「2026-08-27 決着・D-570…束ねた 9 件をすべて閉じる」。HEAD `web/playwright.config.ts:99` `workers: 1`（:93「workers>=2 で必ず赤・workers=1 で必ず緑。M24-09c で 10 回ずつ実測」） |
| 329 | A-1 | `numeric-aerial-vs-crouching-collision` | K | Q | uncertain | — | 生存 | `internal/aliascollision/table_gen.go:308` zangief `"2HP": {"flying_body_press"}`（表記を作らなかった技）、alex `"2HP": {"flying_cross_chop"}` 等が現存。状態欄の最新注記（2026-09-28 M48-08・D-1050）も「numeric だけ表記が付かない 9 技」「未着手」 |
| 330 | A-1 | `di-injection-missing-detection` | K | Q | open | — | 生存 | nil で黙って無効になる分岐が現存：`internal/service/combo/service.go:505,576`・`punishfinder/service.go:145`・`punishlist/service.go:177` が `defaultPresetID == nil` で空文字を返す。`cmd/tacpendium/*_test.go` の `func Test` に main の DI 配線を通す起動スモークは見当たらない（`default_preset_test.go` は config が実在しない ID を指すケースのみ）。nil 時の `slog.Warn` も無い |
| 335 | A-1 | `intake-prompt-splits-composite-alias` | K | W | open | 生存 | 生存 | `grep -n "合成\|DR\|複数行\|> " web/src/features/intake/prompt.ts`＝「合成」0 件。:25「DR（ドライブラッシュ）…必ず ? にします」、:71「1 コンボが複数ステップなら複数行に分ける」、:85〜103 の例は `>` の前後に空白を置く 1 流儀のみ。合成形の別名を 1 セルに保つ指示・空白なし流儀の扱いは無い |
| 349 | A-1 | `e2e-flaky-combo-post-500` | K | Q | open | — | 失効 | 前提の並列ワーカが HEAD に無い：`web/playwright.config.ts:99` `workers: 1`（M24-09c）。DB 混雑は 503 に分かれた（M24-11）。`M24-11-completion-report.md:68` は「本サブの競合では説明が付かない」、`M24-09c-completion-report.md:215` は「未解消（再現したらまずサーバログを採る）」で原因は未断定のまま。同論点の L595 `e2e-post-combos-500-under-parallel` は M41 で「失効・前提消滅」（`M41-RESEARCH-01-report.md:188`） |
| 350 | A-1 | `check-browser-storage-keys-stderr-syntax-error` | K | Q | open | — | 失効 | 原因とされた `DIRECT_ALLOW`（M21-05 報告:402「二重引用符の中にバックティック」）は HEAD で単一引用符：`scripts/check-browser-storage-keys.sh:113` `'web/src/lib/browser-storage.ts :: …`。`bash -n` は rc=0。`docs/progress/progress-log.md:1127`（M40-02）に「当環境で再現しない…stderr は 0 バイト（実測）」。本調査ではスクリプト本体は実行していない |
| 352 | A-1 | `cloud-e2e-browser-mismatch` | K | Q | uncertain | — | 部分 | 「完走しない」は D-354 で訂正済み。`Makefile:206-225` が `PW_EXECUTABLE_PATH ?= $(wildcard /opt/pw-browsers/chromium)` を `e2e`／`e2e-only` に自動設定。不一致自体は残る：`/opt/pw-browsers` は `chromium-1194`、lock は `playwright-core@1.63.0`（:1733）。`playwright install` の 403 は環境側 |
| 354 | A-1 | `md-emphasis-baseline-per-lane-drift` | K | Q | uncertain | — | 部分 | 「レーンごとに測って下げてはならない」の注記は `scripts/check-md-emphasis.sh:84-85` と `scripts/check-import-order.sh:71-72` に在る。`scripts/check-enum-sync.sh`（`BASELINE_SCATTER=28` :58、注記 :40）には無い（`grep -n "並走\|D-388\|レーン\|ドリフト"` 0 件）。`check-doc-inventory.sh` はベースライン定数を持たない情報提供型 |
| 355 | A-1 | `e2e-suite-rewrites-config-toml-comments` | K | Q | open | — | 生存 | `internal/config/config.go:188-190` `encodeTOML` が `toml.NewEncoder(&buf).Encode(cfg)` で構造体から丸ごと生成（`Save` :175）。`config.toml.example` に `defaults` 0 ヒット。`go.mod:8` `github.com/BurntSushi/toml v1.6.0` のまま |
| 357 | A-1 | `e2e-flaky-m18-03c-drainage` | K | Q | open | — | 失効 | D-570 で束ね 9 件を閉じた：`docs/handover/archive/followup-backlog-M40.md:142`「`M24-09c` が完了・受理された。⇒ 本行と束ねた 9 件をすべて閉じる」（束ねに `e2e-flaky-m18-03c-drainage` を含む）。`M24-09c-completion-report.md:216`「解消見込み」、隔離 6/6 緑。HEAD `workers: 1`（`web/playwright.config.ts:99`） |
| 382 | A-1 | `pnpm-audit-wait-frontend-deps` | L | Q | open | 部分 | 部分 | 解消側：`web/pnpm-lock.yaml:1675` `nanoid@3.3.18`、:1786 `postcss@8.5.28`。生存側：:1860 `react-router-dom@6.30.6`、:1867 `react-router@6.30.6`。`M26-01-report.md:247-248` は react-router の GHSA-wrjc-x8rr-h8h6／GHSA-337j-9hxr-rhxg の修正版を `>=7.18.0` と記載（6.30.6 は範囲内）。GHSA-jjmj（:249 `>=6.30.2 <=6.30.4`）は 6.30.6 で範囲外。`pnpm audit` 自体は実行していない |
| 383 | A-1 | `govulncheck-not-installed` | L | Q | open | — | 部分 | 「未インストール」は失効：`which govulncheck`＝`/root/.local/bin/govulncheck`（`.claude/hooks/session-start.sh:103-126` が `go install`）。devContainer では実行済み（`M28-03-completion-report.md:324`「`OK: 既知脆弱性なし`」）。クラウドの `vuln.go.dev` 到達不可は `M26-01-completion-report.md:62`（`Forbidden`）が最新の記録。本調査ではネットワーク到達を試していない |
| 408 | A-1 | `physical-input-edge-sync-triplication` | M | Q | open | 生存 | 生存 | `web/src/features/physical-input/PhysicalInputProvider.tsx` で 3 か所が残る：:532-539（`attackDownRef.current.add`＋`commandLastDirectionRef.current = numpadFromDirection(`）／:605-615（`isAnyModalOpen()` 分岐で同じ 2 ref）／:632-642（`prefixRose` 分岐で `followUpDownRef.current.add`）。共通ヘルパは無い |
| 422 | A-1 | `auth-unauthenticated-kdf-cost` | N | Q | uncertain | 生存 | 失効 | 状態欄に「実装しないことが結論で確定した」（D-425。`NFR102` と LAN 前提）。事実は変わらず：`internal/api/middleware/auth.go` `unprotectedPaths` に `PathLogin`／`PathPassword`、`internal/service/auth/password.go:25` `hashIterations = 600000`、`grep -rniE "ratelimit\|rate_limit\|x/time/rate" internal cmd go.mod` はコメント 1 件（`internal/api/auth/bodylimit.go:37`）のみ |
| 424 | A-1 | `claude-md-ctx-convention-exception` | N | Q | open | 生存 | 生存 | 規約の正本は `AGENTS.md`（`CLAUDE.md` は `@AGENTS.md` のみ）。`AGENTS.md:123`「サービス層のメソッドは第一引数に `context.Context` を取る」に例外条項なし（`grep -n "context.Context\|例外" AGENTS.md` の該当は :123 のみ）。`internal/service/auth/service.go:72,92,106,132,139,156` の `Enabled`／`PasswordSet`／`Login`／`Logout`／`Validate`／`SetPassword` は ctx なし |
| 425 | A-1 | `combo-deps-adapter-stale-comment` | N | Q | open | — | 生存 | `internal/service/combo/deps_adapter.go:13`「後続の指示書(M3 タグ、M6 ユーザー)で character リポジトリパッケージが整備される予定。」が残る。`internal/repository/character/`（`repository.go`／`upsert.go`）は実在 |
| 455 | A-1 | `instruction-total-counts-stale-at-start` | O | Q | resolved | 失効・解消済み | 失効 | 機構化あり：`docs/instructions/templates/M{N}-{NN}-{slug}.template.md:34,389-391`（「N か所は着手時に数え直す」）／`docs/handover/design-instruction-playbook.md:356` §4.40「「N 個ある」と書かれた列挙は、その N を数え直す実査項目を立てる」。状態欄にも 2026-09-23 解消済み（D-957） |
| 476 | A-1 | `duplicate-warning-lacks-link-to-existing-combo` | P | W | open | — | 生存 | `web/src/features/combo/components/DuplicateWarning.tsx` は説明文・`[{issue.code}] {issue.message}`・「閉じる」（:36）だけで Link／href／navigate なし。`docs/design/06-validation.md:567`「重複エラー（VAL-C02）の場合は、重複している既存コンボへのリンクを表示」。バックエンドの重複応答に既存 ID を載せる箇所は combo 側に無い（`grep -rn "existingComboId\|existingId"` は `internal/api/move/handler.go:138` のみ） |
| 477 | A-1 | `e2e-combo-duplicate-path-never-exercised` | P | Q | uncertain | M41軸B:解消の記録あり | 失効 | 状態欄「記録のみ」、D-418 で「本サブでは足さない」と確定（`M41-RESEARCH-01-report.md:360`、`parallel-board.md` D-418）。HEAD では `web/e2e/support/interference-probe.ts:106-108` が `isDraft: false` で本登録を作り VAL-C02 の当否を見る（M24-09c）。`DuplicateWarning`（「重複コンボの警告」）を画面で主張する spec は無い（`grep -rn "重複コンボの警告" web/e2e` 0 件） |
| 498 | A-1 | `cloud-env-cannot-start-lan-mode` | Q | Q | uncertain | 生存 | 生存 | 本環境で再現：`hostname -I`＝`192.0.2.2` のみ。`internal/infra/netutil/private_ip.go:48-` `IsPrivateIPv4` は 10/8・172.16/12 等のみ true。`cmd/tacpendium/main.go:974-977` は `SelectPrimaryLANIP()` 失敗で「LAN モードで起動できる IP が見つかりません」。台帳自身が「仕様どおり・恒久策なし（環境要因）」 |
| 500 | A-1 | `playwright-single-spec-needs-pw-executable-path` | Q | Q | open | — | 失効 | 回避が機械化された：`Makefile:246-` `e2e-only` ターゲット（M24-09d／D-599）が `PW_EXECUTABLE_PATH` を export（:224-225）。`AGENTS.md` §5・§11 が「絞り込みは `make e2e-only P=<パターン>`、playwright を直接叩かない」。同論点の `playwright-narrow-run-env-trap` は D-606 で解消（`docs/handover/archive/followup-backlog-M40.md:177`）。素の `pnpm exec playwright test` が落ちること自体は変わらない（Makefile のコメント :248-251） |
| 515 | A-1 | `third-stage-order-guarded-by-single-synthetic-test` | R | Q | open | — | 生存 | 段順を合成入力で主張するのは `internal/aliasindex/m2207b_third_stage_test.go:88` `TestThirdStage_DoesNotOverrideEarlierStages`（:84「段の順序を入れ替えたら、このテストは必ず赤くなる」）の 1 本（ほかに `aliasindex_test.go:108` `TestLookup_StrictStageWinsOverRelaxed` は 1 段目対 2 段目）。直近 `768d993`（M48-08）が同パッケージ周辺を触ったが検査は増えていない |
| 516 | A-1 | `manufacturing-branch-base-lags-design-desk` | R | Q | uncertain | — | 部分 | D-448 で運用決着・根治は開発者の手番（設計卓ブランチを main へマージしてから製造を切る）。以後の変化：取り込み系 git が許可され（`AGENTS.md` §7・§10、D-929）、`git merge origin/main` が許可形の 1 つ（`.claude/hooks/git-integrate-guard.sh`）。ただし §7 規律 (1) で「開発者が指示したとき」に限る。ブランチの基点が実際に遅れているかは read-only の本調査では確かめていない |
| 518 | A-1 | `config-update-network-payload-untested` | R | Q | open | — | 生存 | `internal/service/config/service.go:286` `Update` は `s.resolveNetwork()` を返す。`internal/service/config/service_test.go` の `svc.Update(` 呼び出し（:81,125,175,212,246,274,297,318,404）はすべて 2 番目の戻り値を `_` で捨てる。network を見るのは `TestService_Get_Network*`（:333,353,374）だけ |
| 550 | A-1 | `clean-clone-missing-toolchain-deps` | S | Q | uncertain | — | 部分 | `python3 -c "import markdown_it"`＝4.2.0、`web/node_modules` あり、`govulncheck` あり（`.claude/hooks/session-start.sh:5-6,64,103` が 3 件を冪等に導入）。2026-09-09 追記の markdown-it-py 欠落は同フックの対象。残るのは `vuln.go.dev` への egress（`M26-01-completion-report.md:62`）で、追跡は §J `cloud-env-cannot-reach-vuln-go-dev`（L1788） |
| 553 | A-1 | `check-doc-inventory-types-missing-improve-lane` | S | Q | open | — | 失効 | `scripts/check-doc-inventory.sh:89-94` に改善レーンの型（`^IMPROVE-[0-9]+-…\.md$`／`^improve-[0-9]+-review…`／`^improve-[0-9]+-completion-report\.md$`）があり、:91 のコメントに「2026-08-31 昇格＝D-62…」 |
| 554 | A-1 | `sqlite3-cli-absent-for-adhoc-db-inspection` | S | Q | open | — | 生存 | `which sqlite3` は何も返さない（本環境）。`.claude/hooks/session-start.sh` を `sqlite3` で grep して 0 件（導入するのは markdown-it-py／govulncheck／node_modules の 3 件） |
| 564 | A-1 | `materialize-origin-lost-on-put` | T | Q | open | 生存 | 生存 | `grep -n "MaterializedFromComboID" internal/service/combo/*.go` の書き込みは `service.go:1663` `gen.MaterializedFromComboID = &base.ID` のみ。`UpdateWithKeyChange`（:857-）は :860 `buildComboFromInput(input)`（:1940）→ :944 `s.repo.InsertCombo` で、旧行の同フィールドを引き継ぐコードなし。repo は :547 でそのまま bind |
| 565 | A-1 | `permanent-delete-cascade-untested` | T | Q | open | — | 失効 | `internal/repository/combo/hard_delete_children_test.go`（M23-08）が在る：:311 `TestHardDelete_RemovesAllCascadeChildren`、:389 `…NullsMaterializedFromInsteadOfDeletingChild`、:452 `…NullsSupersededByOnRemainingRows`。冒頭コメントが fk_off 枝を必須と明記し、:219-227 で `combo_punishes`／`combo_punish_curations` を置く |
| 566 | A-1 | `dev-db-absent-in-cloud-session` | T | Q | uncertain | — | 生存 | `find / -name "*.db" -path "*combomgr*"` 0 件、`~/.local/share` に `combomgr` 無し。`docs/process/remote-ops.md:46` は「dev DB…は存在しない」と書くが、`docs/instructions/templates/` に「dev DB を要する項目はクラウドなら未実査」の但し書きは無い（`grep -rn "dev DB\|実 DB"` 0 件）。`scripts/dev-throwaway-db.sh` はマイグレのみの使い捨て DB で実データ seed ではない |
| 579 | A-1 | `m24-ledger-requires-two-systems-to-close` | U | Q | resolved | 失効・解消済み | 失効 | `docs/instructions/phase3/M24-overview.md:400`「★両 ledger が揃ってクローズしている——片方だけでは close しない」（本スラッグを名指し）。`docs/handover/phase3/m24-close-report.md:50` 条件 3「両 ledger が揃ってクローズしている ／ ★達成 ／ 片方だけで閉じていない」。※M41 表記のパス `docs/instructions/M24-overview.md` は HEAD に無く、実体は `phase3/` 配下 |
| 622 | A-1 | `stop-test-hook-lacks-count-1` | X | Q | open | 生存 | 生存 | `Makefile:130-131` `test-go:` → `go test ./...`、`Makefile:170-171` `test-go-debug:` → `go test -tags=debug ./...`（どちらも `-count=1` 無し）。`.claude/hooks/stop-test.sh:26` は `make test-go`。`AGENTS.md` §11 と `docs/process/rules-commands-and-env.md:31` の例も `go test ./...`。`.github/workflows/pr-checks.yml:197` のコメント「Makefile の test-go は -count=1 を欠く(Makefile:63)」も残存（行番号 63 は HEAD の 130 とずれている）。状態欄は「開発者判断待ち」（2026-09-01） |
| 624 | A-1 | `ci-count1-machine-check` | X | Q | open | 生存 | 生存 | `grep -rn "count=1" Makefile .claude/hooks scripts .github/workflows AGENTS.md CLAUDE.md` → ヒットは `.github/workflows/pr-checks.yml` の :91・:188・:192・:197（コメント）、:208（実行行）、:218・:231（summary）だけ。`grep -rln "count=1／count1／count_1" scripts .claude` → 0 件で常設検査は無い |
| 625 | A-1 | `license-allowlist-missing-categories` | X | Q | open | 生存 | 生存 | 許可リストの正本 `docs/process/rules-dependency-policy.md:22` は「MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / Unlicense / Public Domain / CC0」のまま。同ファイルと `AGENTS.md` を `0BSD／CC-BY-4.0／Zlib` で grep → 0 件。推移依存の実ライセンス件数は再走査していない（node_modules のライセンス走査は未実施） |
| 626 | A-1 | `deps-upstream-stale-5` | X | Q | open | — | 生存 | 5 件はすべて現存: `go.mod:11` `github.com/pkg/browser`、`go.mod:13` `gopkg.in/natefinch/lumberjack.v2 v2.2.1`、`web/package.json:32` `clsx`、`:36` `pdf-lib`、`:45` `tailwindcss-animate`。容認の裁定は見当たらない（`grep -rn deps-upstream-stale` → 台帳・M24-09a レポート:200・`docs/process/20260923-phase5-sorting-first-pass.md:293`・M41 報告のみ。`rules-dependency-policy.md` に「容認」0 件、同書は「最終更新が 2 年以上前のライブラリは原則不使用」を保持）。上流の公開日は read-only・オフラインでは再確認していない |
| 629 | A-1 | `readme-md-stale-license-and-goversion` | X | W | resolved | 失効・解消済み | 失効 | `README.md:91`「## ライセンス」→ :93「三層構成…正本は `REUSE.toml`」。「未定」は :22「時期は未定です。」（開発中の機能の時期）の 1 件のみでライセンス記述ではない。HEAD の `README.md`（115 行）は Go の版を書いていない（`grep -n "1\.26／go 1\." README.md` → 0 件）ため `go.mod`（`go 1.26.4` / `toolchain go1.26.8`）とのずれは生じない。状態欄にも「2026-09-21 解決＝`D-926`」 |
| 660 | A-1 | `find-by-id-allow-deleted-tx-redundant-err-check` | Z | Q | open | 生存 | 生存 | `internal/repository/combo/repository.go:675-681` `FindByIDAllowDeleted` と `:687-693` `FindByIDAllowDeletedTx` がどちらも `combo, err := r.scanCombo(...); if err != nil { return nil, err }; return combo, nil` の形のまま（M41 時点の :672/:684 から行位置のみ移動） |
| 713 | A-1 | `tag-delete-relies-on-cascade` | AC | Q | uncertain | M41軸B:解消の記録あり | 失効 | 開発者・設計卓の決着「現状維持」（2026-08-24・`D-535`）が状態欄にあり、正本 `docs/handover/architecture-patterns.md:672`「明示削除と CASCADE 依存の非対称は、揃えない」が存在。実装も `internal/repository/tag/repository.go:206-219` の `Delete` は `DELETE FROM tags` のみで、godoc :196-205 が CASCADE 依存と M23-10 以降の FK=ON を明記 |
| 782 | A-1 | `design-doc-meta-prerequisite-versions-drifted` | AG | Q | resolved | 失効・解消済み | 失効 | `grep -n "版数は書かない" docs/design/*.md` → 7 冊すべての「前提文書」欄にヒット（`01-tech-stack.md:10`、`02-architecture.md:9`、`03-data-model.md:9`、`04-notation-spec.md:9`、`05-screen-design.md:12`、`06-validation.md:9`、`supp-001-detailed-design.md:10`）。行内記録「2026-08-25 解消・D-550」 |
| 794 | A-1 | `config-save-fsync-untested` | AH | Q | open | — | 生存 | `internal/config/config.go:212` `syncErr := f.Sync()` は残る。テストは `internal/config/save_atomic_test.go` の 3 本（:48 `TestSave_WriteFailure_LeavesExistingFileIntact` / :79 `…ReplacesCompletelyAndLeavesNoTemp` / :115 `TestSave_CreatesFileWhenAbsent`）で、`grep -n "Sync／fsync" internal/config/*_test.go` → 0 件 |
| 811 | A-1 | `searchable-select-aria-controls-points-to-dialog` | AI | W | open | — | 生存 | `web/src/components/SearchableSelect.tsx:213-226` は `PopoverTrigger asChild` の中の `<button role="combobox">`、:246 に `<ul role="listbox">`（id・`aria-controls` の指定無し）。同梱の Radix `@radix-ui/react-popover@1.1.23` の `dist/index.mjs:92` が trigger へ `"aria-controls": context.contentId` を付け、:245 が content に `role: "dialog"` を付ける。実ブラウザでの属性値は観測していない |
| 825 | A-1 | `e2e-does-not-exercise-production-static-serving` | AJ | Q | open | 生存 | 生存 | `web/playwright.config.ts:174` webServer は `pnpm build && pnpm exec vite preview …` のまま。`internal/api/static/handler_test.go` の Test 関数 9 本（:38〜:145）に 405／`Allow` は無し（`grep -n "405／Allow"` → 0 件）。`grep -ln "static／405" web/e2e/*.ts` のヒット 2 件は FR401/405 の表題と `STAMP` 文字列で、静的配信の検査ではない |
| 827 | A-1 | `e2e-retry-absorption-normalized-in-acceptance-criteria` | AJ | Q | open | 生存 | 生存 | `web/playwright.config.ts:100` `retries: 1,` に理由コメント無し（:92-98 のコメントは `workers: 1` 用、:101 は `reporter`）。`docs/instructions/phase3/M17-03-stage2-ui.md:182`「…稀 flaky は retry 吸収」、`docs/instructions/phase3/reviews/M17-03-review-checklist.md:81` 同文、ともに現存 |
| 828 | A-1 | `e2e-build-step-lives-only-in-playwright-config` | AJ | Q | open | 生存 | 生存 | `pnpm build` は `web/playwright.config.ts:174` の webServer `command` のみ（注記 :169-173）。`Makefile:242-244` `e2e:` は `cd web && pnpm e2e`。`grep -rln "webServer／playwright.config" scripts .claude/hooks` → 0 件、`grep -rn "pnpm build" scripts .claude/hooks` → 0 件で機械検査は無い |
| 829 | A-1 | `getbyrole-name-is-substring-match-by-default` | AJ | Q | open | 部分 | 部分 | 【記録済み】`docs/handover/retrospective-digest-verify-and-report.md:47`（E-285）と `docs/handover/retrospective-log.md:1773` に教訓あり（M41 が挙げた `retrospective-digest.md:309` からは分冊へ移動）。【残る】行が名指しした 2 か所 `.claude/commands/add_e2e_spec.md` と `docs/design/testid-convention.md` を `grep -n "部分一致／exact"` → 0 件 |
| 830 | A-1 | `e2e-measurement-env-not-representative` | AJ | Q | open | 生存 | 生存 | 行の求めは「playbook へ昇格するか判定」。`grep -n "worker／D-551" docs/handover/retrospective-digest*.md docs/handover/design-instruction-playbook*.md docs/handover/playbook-*.md` → `retrospective-digest-verify-and-report.md:41`（`--workers=1` で flaky を切り分ける別教訓）のみで、「worker 数を母数として添える」は無い。`grep -rln "worker 数" docs/handover docs/process .claude` → followup-backlog・M24-09c/M18-03a の設計レポート・parallel-board のみ |
| 845 | A-1 | `preset-switcher-uncontrolled-to-controlled-warning` | AK | Q | open | 生存 | 生存 | `web/src/features/combo/components/ComboDetailRecipe.tsx:33-35` `useState<number ／ undefined>(undefined)`、:39-46 の effect で後から設定、:59-63 で `selectedId={selectedPresetId}` を渡す。`PresetSwitcher.tsx:31` `value={selectedId != null ? String(selectedId) : undefined}` のため初回は `undefined`→後で文字列になる構造が残る。警告の実出力はテストを実行していないため未観測 |
| 859 | A-1 | `combo-duplicate-key-predicates-duplicated` | AL | Q | open | — | 生存 | `internal/repository/combo/repository.go:1638-1680` `FindActiveByDuplicateKey` が自前の `addNullable` で述語を組み、:1705-1726 `duplicateKeyPredicates` が同じ 7 項を別に組む。戒めのコメント :1693「本定数を FindActiveByDuplicateKey へ後から適用しないこと」と :1702-1703「実装は 2 か所に並ぶ。片方だけ直さないこと」も現存 |
| 907 | A-1 | `editor-plain-navigate-remaining` | AO | Q | open | — | 生存 | `web/src/features/combo/components/ComboEditor.tsx:782-812` `handleTrashRestore` の :806 `navigate(`/combos/${restored.id ?? id}`)`、:882-885 `handleConflictGoToList` の `navigate("/combos")`。どちらも :138 `useNavigate()` の素の navigate で、:326/:328 の `leaveTo`/`leaveBack`/`leaveAfterSaveTo` を通らない |
| 910 | A-1 | `editor-number-arrow-keys-do-not-advance` | AO | W | open | — | 失効 | `M38-01` で解消済み。`web/src/features/combo/useFieldSequence.ts:46-56` のコメント「【M38-01・射程 1】数値入力の ↑↓ を奪うようになった…除外していた number 分岐を落とした」、:62-65 `keyIsClaimedByField` は `el.tagName === "TEXTAREA"` のみを返す。:204-215 で `ArrowDown` は `preventDefault()` の後 `move()`。台帳の状態欄は「未着手」のまま |
| 911 | A-1 | `combo-editor-basic-fields-draft-toggle-prop-dead` | AO | Q | open | — | 生存 | `web/src/features/combo/components/ComboEditorBasicFields.tsx:176` `showDraftToggle?: boolean`、:275 既定 `false`、:1501-1506 の分岐が残る。本番の呼び出しは `ComboEditor.tsx:1036` `showDraftToggle={false}` のみ（`grep -rn showDraftToggle web/src` → 他はテスト `ComboEditorBasicFields.test.tsx:1488-1518`）。`ComboDraftToggleField.tsx:11` `inline?` と :61 の分岐も残存 |
| 939 | A-1 | `val-dup-adapter-wiring-unobserved` | AQ | Q | open | — | 生存 | 本番配線は `cmd/tacpendium/main.go:401` `&combosvc.ComboDuplicateAdapter{Repo: repo}`、:469 `&setupsvc.SetupDuplicateAdapter{Repo: sRepo}`。型が違えば `internal/service/combo/service.go:333-343`、`internal/service/setup/service.go:217-224` が `slog.Warn` して直読みへ落ちる。`grep -rln DuplicateAdapter --include=*_test.go` → `internal/` 配下のみ 10 件で、`cmd/tacpendium/*_test.go` に 0 件（本番配線を固定する観測は無い） |
| 956 | A-1 | `e2e-specs-not-type-checked` | AR | Q | open | 生存 | 生存 | `web/tsconfig.json:27` `"include": ["src", "vite.config.ts"]`。`web/package.json:9` `"build": "tsc -b && vite build"`、:12 `"lint": "tsc --noEmit"`、:13 `"e2e": "playwright test"`。`web/e2e/tsconfig.json` は存在（`include: ["./**/*.ts"]`）するが、`grep -rn "e2e/tsconfig／-p e2e" Makefile .github/workflows scripts .claude/hooks web/package.json` → 0 件、`grep -rn tsc Makefile .github/workflows/*.yml` → 0 件 |
| 970 | A-1 | `setup-trash-restore-bypasses-leave-guard` | AS | Q | open | 生存 | 生存 | `web/src/pages/SetupEditorPage.tsx:366-392` `handleTrashRestore` の `onSuccess` が :389 で素の `navigate(`/combos/${comboId}`)`（:44 `useNavigate()`）。同ファイルの `leaveTo`/`leaveBack`（:165）・`leaveAfterSaveTo`（:167）は通らない |
| 978 | A-1 | `review-checklist-target-field-missing` | AS | Q | uncertain | — | 失効 | 前提が無くなった。`scripts/check-instruction-format.sh:63` `REVIEW_DIR="docs/instructions/reviews"` で、検査 (3) は :382 のループでこの直下だけを見る。直下 31 件はすべて「対象指示書」欄を持つ（`grep -q "^／ *対象指示書 *／"` で欠落 0 件）。欄を欠くのはアーカイブのみ（`phase1/reviews` 16 件・`phase3/reviews` 17 件、`phase2`・`phase4` は 0 件）で、検査対象外。欄を持たせる運用の裁定そのものは見当たらない（状態欄「未決」） |
| 992 | A-1 | `zip-entry-name-constants-duplicated` | AT | Q | open | 生存 | 生存 | `grep -rn '"combos.csv"／"setups.csv"' internal --include=*.go`（テスト除く）→ `internal/api/comboio/handler.go:43-44` `comboEntryName`/`setupEntryName` と `internal/service/comboio/types.go:12-13` `comboCSVName`/`setupCSVName` の 2 系統 4 行のみ |
| 994 | A-1 | `co023-g15-not-fully-closed` | AT | Q | open | 部分 | 部分 | (a) 残る: `web/src/pages/ComboImportPage.tsx:71`・:87 のコメントと :103 `setTimeout` による StrictMode 対策のままで router 層へ移していない。(b) 解消: `web/src/pages/IntakeHelperPage.tsx:475` `<optgroup label={`候補(${step.candidates.length} 件)`}>` が :483「すべての技」より前。状態欄は「要判断（据置）」規則 (8) |
| 995 | A-1 | `window-confirm-in-gamepad-calibration` | AT | W | open | 生存 | 生存 | `grep -rn "window.confirm" web/src` の本番コードでの呼び出しは `GamepadCalibrationDialog.tsx:348` の 1 か所だけ（`DeleteComboConfirm.tsx:22-23` はコメントでの言及）。禁止規定は `docs/handover/architecture-patterns.md:124-128` |
| 1000 | A-1 | `review-report-path-mismatch` | AT | Q | uncertain | — | 失効 | 雛形 `docs/instructions/templates/M{N}-{NN}-review-checklist.template.md:74-75` と `…data-review-checklist.template.md:73-75` の §0.4 はパスを持たない。`git log -S "review-report" -- docs/instructions/templates/` は 0 件。`-review-report.md` を含むのは M8-01 ／ M8-02 ／ M24-09d の各チェックリストだけで、`docs/instructions/reviews/`（M48-08 まで）には `docs/progress/…review` の指定が 0 件 |
| 1001 | A-1 | `des006-section-number-in-three-docs` | AT | Q | uncertain | — | 失効 | 状態欄は「★記録」、主張欄に「記録のみ」「実装への影響は無い」「本文は書き換えない（D-274 (3)）」とある。記録のみで閉じる扱い |
| 1017 | A-1 | `m24-10-is-a-gap` | AU | W | uncertain | — | 失効 | 記録のみの行。欠番の記録は `docs/instructions/phase3/M24-overview.md:253`（表の行）と `:472`（v1.17.0 の履歴）にある |
| 1032 | A-1 | `instruction-ledger-stale-counts-m24-07` | AW | Q | open | — | 生存 | ledger 側の値が「487 ／ 23」のまま残っている：`docs/progress/phase3/M24-RESEARCH-01-report.md:404`、`:584`。607 ／ 26 への訂正は無い |
| 1033 | A-1 | `m24-07-review-report-path` | AW | Q | uncertain | — | 失効 | 記録のみの行（状態欄「★記録」）。`docs/progress/phase3/m24-07-review.md` は実在する |
| 1047 | A-1 | `stale-identifiers-after-querykey-unification` | AX | Q | uncertain | — | 失効 | code-facts 側も解消済み。`docs/handover/code-facts.md:291` の §2-2 は「正本 = `queryKeys` ファクトリ」の形になっている。`grep -nw` で 6 const 名を探すと code-facts は 0 件。docs/design にある `USERS_KEY` は `05-screen-design.md:1855` の是正注記の中だけ |
| 1050 | A-1 | `commit-granularity-add-all` | AX | Q | uncertain | — | 失効 | 記録のみの行（状態欄「★記録」）。主張欄に「整えないという判断でよい」とある |
| 1098 | A-1 | `main-lacks-graceful-shutdown` | AZ | Q | open | — | 部分 | エントリポイントは `cmd/tacpendium/` へ移っている。トレイの「終了」では `srv.Shutdown` が走る（`cmd/tacpendium/tray.go:166-176`）。一方 `grep -rn "os/signal／signal.Notify／NotifyContext／os.Interrupt／SIGINT" --include=*.go .` は 0 件で、Ctrl-C ／ SIGTERM の受け口は無い。Windows 実機での挙動は read-only では確かめられない |
| 1099 | A-1 | `bulk-rename-must-exclude-check-scripts` | AZ | Q | open | — | 部分 | リネームは完了済み（`cmd/tacpendium`、`docs/progress/phase4/M28-01-completion-report.md`）。指示書 `docs/instructions/phase4/M28-01-official-name-rename.md:32,133` は一括置換を禁じる条項を持っていた。一方、流用手順への 1 行は無い：`grep -n "置換／sed -i" AGENTS.md` は 0 件 |
| 1101 | A-1 | `no-periodic-lesson-lint-review` | AZ | Q | open | — | 部分 | 2 つは手番がある：playbook の退役（`docs/handover/playbook-kits-and-handover.md:221` §18.6）と、マイルストーン境界での doc 棚卸（`.claude/commands/next_milestone_kit.md:255`）。一方、検査のベースライン値や例外表を定期的に棚卸す手番は、`grep -rn "棚卸" next_phase_kit.md next_milestone_kit.md rules-machine-checks.md` で上の 1 件のほかに見当たらない |
| 1103 | A-1 | `check-guard-cannot-see-partial-extraction` | AZ | Q | open | — | 生存 | `scripts/generate-code-facts.sh:728-746` の `need()` は今も「1 件以上あれば一致」の型で、呼び出しは 13 件。件数下限は `:185` の固定値 36 だけ |
| 1104 | A-1 | `playbook-has-no-retirement-turn` | AZ | Q | resolved | — | 失効 | M46-03 で解消済み（D-981、M46 クローズ D-998）。`docs/handover/playbook-kits-and-handover.md:221` に §18.6「退役の手番」がある |
| 1105 | A-1 | `playbook-does-not-know-its-own-checks` | AZ | Q | resolved | — | 失効 | M46-03 で解消済み（D-981 ／ D-998）。`docs/handover/design-instruction-playbook.md:23` の 3.0.0 履歴に「機械が強制している節の冒頭に検査名を 1 行」とある。対応が取れない 11 本は範囲外と裁定済み |
| 1107 | A-1 | `check-doc-inventory-except-only-references` | AZ | Q | open | — | 部分 | `transport-audit-20260725` は例外表から外れた（実体は `docs/progress/phase3/transport-audit-20260725.md`、`grep` で check-doc-inventory.sh には 0 件）。`cleanup-report-20260627.md` は `scripts/check-doc-inventory.sh:135` に残る。EXCEPT 配列は現在 24 件（awk で数えた値） |
| 1121 | A-1 | `repo-folder-structure-cleanup` | BA | Q | open | — | 部分 | ルート直下の `human-notes/` は無くなっている（`ls human-notes` でエラー）。このため役割の重なり（D-746）の片方は消えた。`docs/human-notes/codex/README.md` の階層はそのまま残っている。検査の `SCAN_DIRS`（`scripts/check-doc-inventory.sh:45`）に `docs/human-notes` は入っていない |
| 1124 | A-1 | `devcontainer-publication-decision` | BA | Q | open | M41軸B:矛盾 | 失効 | 開発者裁定で決着済み：D-850（`docs/process/parallel-board.md:789`）で「`P-47`＝当面公開しない ⇒ devContainer は公開物から外す」。`scripts/public-snapshot-manifest.txt:25` に `DENY .devcontainer/**` がある |
| 1157 | A-1 | `m24-refactoring-proposal-comment-cleanup` | BC | W | open | — | 生存 | 未実施のまま。`find / -iname "*refactoringproposal*"` は 0 件で、提案書はリポジトリ外（`docs/human-notes/Memo_Someday.txt:368`「ローカル devContainer tmp に入れている」）。`grep -rln "m24refactoringproposal"` は台帳・ボード・RESEARCH 報告・Memo だけに当たり、実行の記録は無い。個々の対象箇所は提案書が無いため特定できない |
| 1190 | A-1 | `wall-jump-through-has-no-rationale` | BJ | Q | open | 生存 | 生存 | `grep -rn "wall_jump" docs/design` は 0 件。データは `migrations/000004_data_seed_moves.up.sql:1227`（id 1380）と `:2322`（id 2465）で `'through'` のまま。ほかに wall_jump を含むのは `M19-PHASE2` ／ `M19-05` の指示書と `CHANGE-154` だけ |
| 1195 | A-1 | `elena-lynx-whirl-od-notes-self-reference` | BJ | Q | uncertain | — | 失効 | 開発者裁定 D-724 ／ D-725 で「正しい値」と決着。状態欄は「★対応不要」 |
| 1198 | A-1 | `blanka-rolling-cannon-name-has-direction` | BJ | Q | uncertain | — | 失効 | 開発者裁定 D-725 で「対象外」と確定。状態欄は「★対応不要」 |
| 1217 | A-1 | `code-facts-missing-field-requirement` | BI | Q | resolved | 失効・解消済み | 失効 | `docs/handover/code-facts.md:52` に `FieldRequirementBadge` の行がある。`web/src/constants/field-requirement.ts` は載っていない。ただし `grep -c "web/src/constants" code-facts.md` は 0 件で、code-facts はもともと constants を載せていない |
| 1234 | A-1 | `combo-editor-val-c02-literal-scattered` | BG | Q | open | 生存 | 生存 | 生リテラルは 4 か所ある：`ComboEditor.tsx:905`、`features/combo/errors.ts:5`、`pages/ComboImportPage.tsx:378,388`。`web/src/constants/api-error.ts` に `VAL-C02` の定数は無い（コメント `:49` にだけ出てくる） |
| 1235 | A-1 | `import-order-baseline-stale` | BG | Q | open | — | 失効 | `bash scripts/check-import-order.sh` の出力は「現在 98 ファイル ／ ベースライン 98」「結果: 違反なし」 |
| 1238 | A-1 | `tag-listbox-owned-element-is-generic` | BG | Q | open | — | 生存 | どちらも `<ul role="listbox">` の直下が role の無い `<li>` で、その中の `<button role="option">` が option になっている：`SearchableSelect.tsx:244-259`、`TagSelector.tsx:127-135`。空の行と新規作成の行も素の `<li>` のまま |
| 1249 | A-1 | `check-enum-sync-misses-size-suffix` | BH | Q | open | — | 生存 | 抽出パターンは今も `(Category／Status／Type／Code)` だけ（`scripts/check-enum-sync.sh:76`、注記 `:55`）。`OpponentSize*` は `internal/model/combo.go:53-55` にあり、同じファイルの `:49` に「対象外である」とコメントがある |
| 1253 | A-1 | `sustained-hit-as-separate-combo` | BH | Q | open | — | 部分 | M37-07 で「始動技の持続当て」が `combos.starter_meaty` として入り、重複判定キーにもなった（`internal/model/combo.go:244-257`、`migrations/000001_init_schema.up.sql:179`、D-874 の逐語「この区分が違えば別コンボ判定」）。途中の技の持続当て（step の modifier `meaty`、M37-06）はキーの外にある（`combo.go:256`）。M37-07 の文書は `SM-116` を完了報告の連絡事項（`M37-07-starter-meaty-key.md:125`）にしか挙げていない |
| 1275 | A-1 | `agpl-section13-not-in-strategy-outline` | BF | Q | uncertain | M41軸B:解消の記録あり | 失効 | 骨子は `docs/human-notes/future-notes/` から `docs/legal/combmgr-license-strategy-outline.md` へ移設済み（`git ls-files \| grep license-strategy`）。同ファイル:53 に節「ネットワーク越しの利用（AGPL §13）の解釈整理」があり、:55 に「`A1` が逐語で要求している節…2026-09-04 に追記した（`D-701`）」、:63-75 に §13 の義務の表がある。 |
| 1278 | A-1 | `report-class-subs-outside-index-check` | BF | Q | open | — | 生存 | `scripts/check-progress-log-index.sh:33` は「対象は `*completion-report*.md` のみ」、:364 は `find docs/progress -name '*completion-report*.md'`。`-report.md` 形のサブ報告は HEAD で 12 件ある（`find docs/progress -regex '.*/M[0-9]+-[0-9]+[a-z]?-report\.md'`。例 `docs/progress/M42-01-report.md`・`M48-01-report.md`）。 |
| 1306 | A-1 | `m24-12-editor-rebuild-case3-order-dependent` | BL | Q | open | — | 失効 | `M30-01` が spec を直した。`docs/handover/design-reports/phase4/20260908-m30-01-design-exceptions.md:246-258` に「起点を `/settings` へ…`make e2e-only P=m24-12` 5/5 緑・破壊確認あり」とある。原因は `App.tsx` が PC 幅で `/` を `/combos` へ replace することだった。HEAD の `web/e2e/m24-12-editor-rebuild.spec.ts` の (3) は `page.goto("/settings")` と `toHaveURL(/\/settings$/)` を使っている。単独実行での再実行はしていない（read-only のため）。 |
| 1309 | A-1 | `m27-03-review-checklist-not-created` | BL | Q | open | M41軸B:矛盾 | 部分 | `M27-03` のチェックリストは今も無い（`git ls-files \| grep M27-03` で出るのは指示書・報告・E2E だけ）。M29〜M48 の指示書（RESEARCH を除く）のうち、チェックリストが無いのは `M34-01` だけである。`M34-01` は完了し、レビューされている。`docs/progress/phase4/m34-01-review.md:11,196` には「`M34-01-review-checklist.md` は未作成のため」とある。同指示書:12 には「チェックリストは着手承認の手番で設計卓が起こす＝`D-736`」とある。 |
| 1328 | A-1 | `query-keys-convention-test-blind-to-constant` | BM | Q | open | — | 生存 | `web/src/lib/query-keys.convention.test.ts:63` は `/queryKey:\s*\[/`、:79 は `/(setQueryData\|removeQueries)\s*\(\s*\[/` だけを見ている。定数へ逃がした形（`const xKey = [...]`）は検出しない。HEAD でその形の本番コードは 0 件（`grep -rnE "Key\s*=\s*\[" web/src`）。元の違反（`dataMigrationNoticeKey`）は `web/src/lib/query-keys.ts:204` へ移っている。 |
| 1345 | A-1 | `md-emphasis-check-fenced-block-false-positive` | BN | Q | open | — | 生存 | `scripts/check-md-emphasis.sh` の PY_CHECK（:128-150）は今も `split("\n")` で 1 行ずつ `MD.render` しており、フェンスの状態を持たない。常設範囲の床にはフェンス内の偽陽性が 0 件ある（同:110-111）。ファイル引数モード（`docs/progress/` の書き込み時）は影響を受けたままである。 |
| 1348 | A-1 | `spdx-tag-in-prose-may-be-picked-up-by-reuse-lint` | BN | Q | open | 確認不能 | 確認不能 | 地の文のコロン形は `docs/progress/phase4/M26-01-report.md:800` などに残っている（`git grep -n "SPDX-License-Identifier:" -- docs`）。`REUSE.toml:49-51` には `path = "**"`・`precedence = "override"` の表がある。`which reuse` は空であり、`.devcontainer`・`.github`・`web/package.json` に reuse は無い。確かめるには `reuse lint` を実際に回す必要がある。 |
| 1360 | A-1 | `position-bands-duplicated-go-and-ts` | BO | Q | open | 生存 | 生存 | `internal/model/position.go:46-47` の `PositionBands`（`MinMass`/`MaxMass`/`RepresentativeMass`）と `web/src/constants/position.ts:47-50` の `POSITION_BANDS` の 2 か所に直書きが残っている。境界の値を両側で突き合わせる検査は無い（`grep -rn -i "minMass\|position_band" scripts/` は 0 件。`internal/api` にも区分表を配る経路は無い）。 |
| 1361 | A-1 | `val-range-code-not-numbered` | BO | Q | open | 生存 | 生存 | `internal/service/validation/combo.go:29` は `CodePositionMassRange = "VAL-RANGE"`、:259-261 には「VAL-C16 と実装の VAL-RANGE の食い違いには手を付けていない」とある。`csvcore/validate.go:71,73` も `"VAL-RANGE"`。Go・TS コードに `VAL-C16` は 0 件。`docs/design/06-validation.md:53` には VAL-C16 行がある。 |
| 1378 | A-1 | `nwsapi-pin-removal-condition` | BP | Q | open | — | 部分 | 撤去条件の記録は `docs/process/dependency-pin-ops.md:51`（台帳 #1）にある。固定そのものは残っている＝`web/package.json:70` `"nwsapi@>=2.2.26 <2.3.0": "2.2.25"`。lock は `jsdom@25.0.1`→`nwsapi: 2.2.25`（`web/pnpm-lock.yaml:3514,3524`）で、撤去条件（jsdom が nwsapi ^2.3 を要求）は未成立である。上流の性能回帰が直ったかは read-only では確かめられない。 |
| 1398 | A-1 | `m24-12-back-navigation-fails-in-isolation` | BQ | Q | open | — | 失効 | 1306 と同じ事象である。`M30-01`（2026-09-08）が起点を `/settings` へ変えて直した（`20260908-m30-01-design-exceptions.md:246-258`。スラッグ `m24-12-back-navigation-test-races-on-home-redirect` は「着手前に解消したため登録不要」とされている）。HEAD の spec も `/settings` を起点にしている。単独実行での再実行はしていない。 |
| 1422 | A-1 | `check-md-emphasis-baseline-stale` | BS | Q | open | — | 部分 | 床が古いという点は解消している。HEAD で `bash scripts/check-md-emphasis.sh` は「現在 110 行 / ベースライン 110 行」で緑（`markdown-it-py` 4.2.0）であり、`BASELINE_BROKEN=110`（:120）。本行を開いておく条件である版の固定は未実施で、スクリプトに版を確かめるコードは無い。`.devcontainer/Dockerfile:58` は今も apt の `python3-markdown-it` で、版を指定していない。 |
| 1437 | A-1 | `process-review-cadence-undefined` | BT | Q | open | — | 生存 | 見直しの契機を定めた記述が無い。`grep -rn "見直しの契機\|見直す契機\|プロセスの見直し\|3 回出たら"` を docs/process・docs/handover・.claude/commands に掛けてもヒットは無い。行名を参照しているのは台帳・board の D-765 / D-767・仕分け表だけである（`docs/process/20260923-phase5-sorting-first-pass.md:543` は「開」）。 |
| 1438 | A-1 | `toolchain-upgrade-trigger-undefined` | BT | Q | open | — | 失効 | 方針は文書化済み。`docs/process/dependency-pin-ops.md:80-98` に「§3.2 ツールチェインの版を上げる契機（2026-09-07 追加＝`D-767`）」がある。契機は 4 つ（セキュリティ勧告 / 性能 / 大型アップデート / 破壊的変更の窓）で、devContainer のリビルドは採らない。`go` 行と `toolchain` 行を別に判断することも書いてある。台帳の状態欄は「未着手」のままである。 |
| 1449 | A-1 | `board-revision-history-version-collisions` | BU | Q | open | — | 生存 | `docs/process/parallel-board.md` §9 で v2.292.0 / 2.291.0 / 2.272.0 / 2.271.0 / 2.270.0 / 2.269.0 がそれぞれ 2 行ある（`grep -c "^\| *\*{0,2}v<版>"` で各 2）。v2.292.0 の 2 行（:2253・:2259）には衝突の注記が無い（「衝突/重複/2 度/二重」で 0 件）。 |
| 1477 | A-1 | `csv-export-import-limit-asymmetry` | BW | Q | uncertain | 生存 | 部分 | コンボ件数は書出も `exportRowLimit = csvcore.DefaultMaxRows` で上限を持つ（`internal/service/comboio/export.go:17-18`）。セットプレイの行数とバイト数は観測だけである（同:80-92 `SetupRowsOverLimit` / `BytesOverLimit`。コメント「上限そのものは 1 つも変えない」）。観測はヘッダ `X-Export-Reimport-Blocked`（`internal/api/comboio/handler.go:55,103`）と画面文言（`web/src/locales/ja.json:626`）まで届いている。 |
| 1506 | A-1 | `md-emphasis-baseline-renderer-version-dependent` | BY | Q | uncertain | — | 生存 | §BZ（台帳:1513-）の 4 段（版の宣言と exit 2 ／ devContainer の版上げ ／ 床の測り直し ／ 手順への明記）は未実施である。`scripts/check-md-emphasis.sh` に版を確かめるコードは無い（`grep -n "__version__\|EXPECT"` は 0 件）。`.devcontainer/Dockerfile:58` は `python3-markdown-it`（apt・版の指定なし）。本環境は 4.2.0。 |
| 1507 | A-1 | `md-emphasis-multiline-emphasis-false-positive` | BY | Q | open | — | 生存 | PY_CHECK は今も行単位である（`scripts/check-md-emphasis.sh:137-148`。1 行ずつ `MD.render(body)`）。行をまたぐ強調は各行で未閉じと数えられる構造のままである。 |
| 1591 | A-1 | `combo-handler-test-mock-drops-userid` | CC | Q | open | — | 生存 | `internal/api/combo/handler_test.go:83` の `getFn func(ctx, id int64)` と :102-103 の `Get(ctx, id, userID)`→`m.getFn(ctx, id)` は今も `userID` を捨てている。 |
| 1612 | A-1 | `code-facts-stale-17-percent` | CD | Q | open | — | 生存 | 2026-09-22 に再生成された（`docs/handover/code-facts.md:3` 生成 commit `6e1ea56`）が、再び古くなっている。`bash scripts/check-derived-docs.sh` の出力は「code-facts.md \| 8695bab 2026-09-23 \| 3b61ae9 2026-09-28 \| 306 / 1177 件(26%) \| ⚠ 陳腐化疑い」。 |
| 1672 | A-1 | `check-import-order-baseline-drift` | CH | Q | open | — | 失効 | `scripts/check-import-order.sh:74` は `BASELINE=98`（2026-09-20 M40-02）。HEAD の実測は「現在 98 ファイル / ベースライン 98 ファイル」で一致している（`bash scripts/check-import-order.sh`）。 |
| 1673 | A-1 | `m31-02-tag-field-drag-e2e-flaky` | CH | Q | open | 生存 | 生存 | spec は残っている（最終変更 `8695bab`）。M47-05・M48-05・M48-06 の完了報告でも flaky が再観測されている（`docs/progress/M48-06-completion-report.md:271,304,311`。3 回の `make e2e` のすべてで :49 の向きループのどれかが flaky）。E2E は回していない。 |
| 1727 | A-1 | `design-desk-rotation-relax` | CK | Q | open | — | 生存 | `.claude/hooks/design-desk-guard.sh:95-97` は許可リストに無い git verb をすべてブロックし、fetch / pull / merge は許可リストに無い。`docs/process/remote-ops.md:406` の V-7 は「未計測」。緩和は未実施である。 |
| 1728 | A-1 | `process-weight-observation` | CK | Q | open | — | 生存 | トークン比の記録や実施方法の記述は無い（`grep -rn "プロセスに使ったトークン\|トークン比\|メタ作業のコスト\|process-weight"` を docs/progress/progress-log.md・docs/process・docs/handover/*.md に掛けて、ヒットは仕分け表:590 の「開」だけ）。 |
| 1729 | A-1 | `discipline-to-hook-promotion` | CK | Q | open | — | 生存 | `.claude/settings.json` の PostToolUse は `post-edit-check.sh` だけである。同スクリプトに check-md-emphasis / check-progress-log-index の呼び出しは無い（`grep -ln` で該当するのは `session-start.sh` の依存導入の記述だけ）。 |
| 1730 | A-1 | `autonomy-report-inventory-flag` | CK | Q | open | — | 失効 | 同書は `docs/handover/phase4/20260909-claude-feature-autonomy-report.md` へ移設済みである（行が想定した `phase3/` ではなく `phase4/`）。`bash scripts/check-doc-inventory.sh \| grep -i autonomy` は 0 件。 |
| 1778 | A-1 | `shellcheck-not-in-devcontainer` | J | Q | open | — | 生存 | shellcheck は導入されていない。`which shellcheck` は空、`grep -rn -i shellcheck .devcontainer .github Makefile` も 0 件である（ヒットは scripts 内の `# shellcheck disable` 注記だけ）。`scripts/*.sh` は 42 本。 |
| 1781 | A-1 | `stop-record-template（記入例・削除しないこと）` | J | Q | uncertain | — | 失効 | 課題行ではなく §J の記入例（テンプレート）。followup-backlog.md:1781 の全セルが「例:」で始まり、行名に「記入例・削除しないこと」とある。解くべき問題を持たない（★行そのものは残す指定） |
| 1783 | A-1 | `env-reliability-playwright-config-deferred` | J | Q | uncertain | — | 失効 | 前提 2 つが無くなった。`web/playwright.config.ts:99-101` は `workers: 1` / `retries: 1` / `reporter: "list"`（行 93 に「workers>=2 で必ず赤・workers=1 で必ず緑。M24-09c で 10 回ずつ実測」）＝worker 数の実測と設定は済んでいる。CI も存在し `.github/workflows/nightly-crossbuild.yml:147-152` が nightly で `make e2e` を回し「workers: 1 / retries: 1 / reporter: list をそのまま使う」と記す。状態欄は `未着手`（2026-08-11）のまま |
| 1787 | A-1 | `preset-config-unsynchronized-read` | J | Q | uncertain | — | 生存 | `cmd/tacpendium/main.go:421` に `defaultPresetID := func() int64 { return cfg.Defaults.PresetID }`（mutex 外の直接読み）が残り、`internal/service/config/service.go:272` の `*s.cfg = next` と同じ構造体を共有。service.go:84-85 のコメント自身が本 followup を名指しで「競合する」と書いている |
| 1794 | A-1 | `progress-log-index-check-false-green-recurrence` | J | Q | open | — | 失効 | `scripts/check-progress-log-index.sh:13,38-41` が照合を「見出し行が作業 ID で始まる」に限定済み（「旧実装は grep -qiF の単純部分一致であり、偽陰性を返していた」）。行 230-242 に「本文で言及しているだけ → 赤」の陽性対照あり。★残る限界（ID で始まる見出しなら索引行でなくても緑）は行 25-30 に明記 |
| 1811 | A-1 | `codex-sessionstart-timeout-clamp-unmeasured` | J | Q | uncertain | — | 確認不能 | `.codex/hooks.json:9-10` の SessionStart は `session-start.sh`・timeout 660 のまま。clamp の有無は Codex セッションでの実起動の観測（または Codex の hook 実装／スキーマの仕様）が無いと確かめられない |
| 1812 | A-1 | `codex-stop-hook-active-absent-degrade` | J | Q | uncertain | — | 確認不能 | `.claude/hooks/merge-state-check.sh:52` は `jq -r 'if .stop_hook_active == true ...'` で既定 false。Codex の Stop フック入力スキーマ（`stop_hook_active` 相当の有無）がリポジトリ内に無く確かめられない（`grep -rn stop_hook_active docs/human-notes/codex/ .codex` で 0 件） |
| 1909 | A-1 | `legal-decision-docs-have-no-decision-date` | CR | W | open | — | 生存 | `docs/legal/combmgr-battlelog-source-decision.md` 冒頭メタ（行 1-5）に日付なし。両ファイルを `grep -noE "20[0-9]{2}[-年/.][0-9]{1,2}[-月/.][0-9]{1,2}\|判断日\|決定日\|作成日"` で走査し 0 件 |
| 1910 | A-1 | `a4-premises-change-unverifiable` | CR | Q | uncertain | — | 失効 | 状態欄に「【2026-09-21 裁定済み＝`D-926`】公開前に再実施しない」「行わないことで決着」と開発者裁定が記録されている（followup-backlog.md:1910） |
| 1959 | A-1 | `health-endpoint-has-no-app-identifier` | CU | Q | uncertain | — | 生存 | `internal/api/health/handler.go:14-17` の `Response` は `Status` / `Version` の 2 フィールドのみ。`cmd/tacpendium/instance.go:40` のコメントも「別のソフトがそのポートに居た場合は区別できない。⇒ /api/health へ識別子を足すのは…」と現状を記す |
| 1964 | A-1 | `hidewindow-true-side-untested` | CU | Q | uncertain | — | 生存 | `grep -rn "HideWindow: *true\|HideWindow = true" --include=*.go .` は `internal/desktop/desktop_windows.go:78`（syscall への写し）のみで、`true` を立てる呼び手は 0。テストは `desktop_test.go:123-132` の「隠さない側」（`TestFolderCommandNeverHidesWindow`）だけ |
| 1965 | A-1 | `field-test-blocked-by-devcontainer-port-forward` | CU | Q | uncertain | 部分 | 部分 | M41 の先行判定と同じ構図を HEAD で確認。書かれている部分＝`docs/process/public-release-runbook.md:228`（M41 時点の 217 から移動）がポート転送による 47318 占有と二重起動判別に触れる（ウィザードが出ない症状として）。残り＝「起動失敗を作れない」前提と回避（dev サーバ停止／`mode = "xxxx"`）を実機確認手順として書いた箇所は無い（`grep -rln "47331\|ポート転送\|dev サーバを止めて\|mode = \"xxxx\"" docs .claude --include=*.md` の該当は runbook の同行・DES-002:982（CORS 文脈）・retrospective-log:2070（E-489）・設計伝達レポート等で、手順書本文は無し） |
| 1999 | A-1 | `setup-only-flag-granularity-splits-special-families` | CW | Q | uncertain | — | 生存 | `web/src/features/combo/inputResolution.ts:338-340` の段 2 は依然 `hasFamily = (name) => raw.has(name)` で変種を畳む（行単位の母集団）。フラグ付与の粒度を制約する仕組みはコード上に見当たらない（`grep -rn setup_only web/src internal migrations` の範囲） |
| 2031 | A-1 | `design-desk-artifacts-are-all-advance-deliverables` | CY | Q | open | — | 生存 | playbook §4.60 本文は `docs/handover/playbook-change-and-design-docs.md:165` へ移設済み。同節（165-230 行）を「チェックリスト\|先行成果物\|M-169\|M32-01\|投入可」で grep し、チェックリスト自体が先行成果物である旨・投入可判定に「main に在るか」を入れる旨の記述は無し（118 行は撤回裁定の写しの話） |
| 2034 | A-1 | `m32-overview-b3-quote-stale` | CY | Q | uncertain | — | 失効 | `docs/instructions/phase4/M32-overview.md:45` の `B3` 逐語は `2026-08-03`（「2026-09-12 是正＝`D-847`」）。状態欄も是正済み・記録として残す |
| 2095 | A-1 | `m33-groups-s02-s06-straddle-license-layers` | DC | Q | uncertain | — | 失効 | `D-858` で分割裁定済み。`docs/instructions/phase4/M33-overview.md:61,66` に `S02a` games＝A ／ `S06a` presets＝A。機械検査側も `scripts/check-migration-license.sh:299` の規則(4a)「層 A の表へ書くのに `_data_` を持ち層 B へ」が向きを検出し、行 463-464 に陽性対照あり |
| 2115 | A-1 | `m31-02-tag-field-drag-flaky-in-full-run（既存行の更新）` | DD | Q | uncertain | 生存 | 生存 | M41 以後も観測が続く。`docs/progress/M48-06-completion-report.md:271,304,311` で `make e2e` 3 回すべてに `m31-02-tag-field-drag.spec.ts:49` の flaky（再試行で緑）。同 :448 は新規行 `e2e-m31-02-tag-field-drag-flaky` を提案し、followup-backlog.md:3003 に同名行が在る |
| 2116 | A-1 | `position-bands-duplicated-go-and-ts（既存行の更新）` | DD | Q | uncertain | — | 生存 | `internal/model/position.go:46` の `PositionBands` と `web/src/constants/position.ts` が別々に定義。境界・代表値を両側で突き合わせる検査は無い（`grep -rln "position\.go\|PositionBands\|position\.ts" scripts internal` の該当は Go 側テスト 3 本のみ、`position.test.ts` は TS 側だけを固定） |
| 2137 | A-1 | `option-count-literals-do-not-track-enum` | DE | Q | open | — | 生存 | `web/src/features/combo/optionButtons.test.ts:39-51` の個数は依然リテラル（`["ヒット種別", 8]` 等）。同 :46-50 のコメントが「HIT_TYPE_VALUES へ値を足しても本行は自動で追随せず、緑のまま失効する」と現状を記す |
| 2201 | A-1 | `modifier-flag-labels-triplicated-without-check（既存行の更新）` | DH | Q | uncertain | — | 生存 | (a)(b) とも残る。`web/src/features/combo/labels.ts:240-247` が「③（DES-004 §2.3）は依然として検査の外」「定数の置き場は動かしていない（…『定数の移設』は未了）」と記す。`ls web/src/constants/` に flag の定数ファイルは無い |
| 2238 | A-1 | `docs-map-has-no-incomplete-tree-guard（★新規。M-185の対処）` | DJ | Q | open | — | 生存 | `scripts/generate-docs-map.sh` を `rev-parse\|merge-base\|未取込\|origin` で grep すると行 18（ROOT）・24（`GEN_COMMIT`）のみ。main との差の警告も「どのブランチで生成したか／main 未取込」の書き込みも無い（`docs/handover/docs-map.md` 冒頭は「生成: 日付 / commit」だけ） |
| 2239 | A-1 | `progress-summary-stalled-at-m24（★新規。D-883の実測）` | DJ | Q | open | — | 失効 | `docs/progress/progress-summary.md:857-858` に v1.19.0（2026-09-15・M25〜M31/M34/M35）・v1.20.0（2026-09-22・M32/M33/M36〜M40）。行が主張した M25〜M37 の欠けは埋まっている |
| 2240 | A-1 | `duplicate-key-constant-is-not-wired（★新規。D-881の案C）` | DJ | Q | open | — | 生存 | `grep -rn DuplicateCheckFields --include=*.go .` は `internal/service/combo/duplicate_keys.go` の定義とコメントのみ（:12,:21,:33）。参照・全数一致テストは無い |
| 2242 | A-1 | `playwright-test-leaves-ports-occupied（★新規。レビュー低-2）` | DJ | Q | open | — | 生存 | `Makefile:242-275` の `e2e` / `e2e-only` は `cd web && pnpm e2e …` のみで後始末（trap・kill・ポート確認）無し。`web/playwright.config.ts:152,179` は `reuseExistingServer: false`。`grep -n "trap\|pkill\|kill\|fuser\|lsof" Makefile` 0 件 |
| 2244 | A-1 | `grep-and-test-output-truncated-by-head（★新規。M37-07§7-` | DJ | Q | uncertain | — | 失効 | 製造 CLI 反映済み（`.claude/commands/implement_plan.md` / `implement_plan_full.md` / `incorporate_plan.md` に「全数を数えるための出力」系の記述あり）。残りとされた蒸留も、`docs/handover/retrospective-log.md:2319-2320`（E-593 / E-594）と `retrospective-digest-mechanized.md` に載っている |
| 2273 | A-1 | `punish-list-third-section-nesting-unreadable` | DK | W | uncertain | — | 失効 | 状態欄に「【2026-09-27 `M48-03` を受理＝`D-1028`】解消済み（`CHANGE-248`＝DES-005 2.133.0）」「【2026-09-29 M48 クローズ＝D-1059】直した」。`docs/progress/M48-03-completion-report.md:18,90-104` が第 3 セクションを ①②③ の同じ段の見出し（h3×3）にそろえたと記録 |
| 2292 | A-1 | `des005-section-name-uses-retired-word-import` | DK | Q | open | — | 失効 | `docs/design/05-screen-design.md:1582` の節名は `### 5.14 取込(CSV)`。担当欄に「`CHANGE-210` で解消済み（記録として残す）」 |
| 2295 | A-1 | `intake-japanese-export-katakana-asymmetry` | DK | W | uncertain | — | 失効 | 状態欄「【2026-09-27 `M48-02` を受理＝`D-1026`】解消済み（`CHANGE-247`）」。`grep -c エクスポート web/src/locales/ja.json` = 0、「書き出し」= 11。`web/src/locales/retired-words.test.ts:125-129` が「エクスポート」を退けた語として検査 |
| 2325 | A-1 | `export-limit-comment-stale-in-code` | DK | Q | open | — | 生存 | `internal/service/comboio/export.go:80` に「書出には行数・バイト数の上限が無いのに、取込は上限で弾く」が残る。同ファイル:17 に `exportRowLimit`（コンボ行の上限）が在り、`CHANGE-211`（docs/change-notes/phase4/CHANGE-211-notification.md:31,45）は「上限が無いのはセットプレイの行数とバイト数の 2 つ」と書く。 |
| 2371 | A-1 | `m36-01-instruction-errata` | DM | Q | uncertain | — | 失効 | 状態欄＝「記録のみ（対応は求めない）」。行自体が「完了したサブの本文であるため書き換えない（D-274 (3)）」と記録目的を宣言。推測：記録の完了で閉じる性格。 |
| 2408 | A-1 | `des006-valc13-patch-note-mismatch` | DO | Q | open | — | 生存 | `docs/design/06-validation.md:51` は VAL-C13 を「PATCH の単純更新では非実行」と書く。実装は `internal/service/combo/service.go:731-732`（`!promoting` の PATCH 経路）で `ValidateMetadataRanges` を呼び、同関数（validation/combo.go:262-265）が `validateC13DriveDamageRange` を呼ぶ。 |
| 2410 | A-1 | `instruction-overridden-by-developer-ruling` | DO | Q | uncertain | — | 失効 | 状態欄＝「機構化済み・追跡用に残す」。`docs/handover/design-instruction-playbook.md:484` に §4.72 が在り、`docs/instructions/phase4/M38-01-combo-editor-required-and-domain.md` に as-built の記述 2 件（grep -c）。残るのは「3 度目の監視」のみ。 |
| 2430 | A-1 | `check-md-emphasis-is-not-portable` | DP | Q | open | — | 生存 | `scripts/check-md-emphasis.sh:105-109,119` は測定環境 markdown-it-py 4.2.0 / Python 3.11.15 を注記するのみで、版の固定は無い（`.devcontainer/verify-env.sh:66` は版を表示するだけ）。行が求める「製造環境の版の実測」は台帳行に書かれていない。 |
| 2431 | A-1 | `m19-04-progress-log-index-missing` | DP | Q | open | — | 失効 | 検査の照合式（check-progress-log-index.sh:158）と同じ `^#{2,6} +m19-04...` で grep すると `docs/progress/phase3/progress-log-phase3.md:842`「## M19-04（フレーム費用モデルの列追加）2026-08-01」が当たる。同検査は移設先 phase1〜3 も走査する（同:60-62）。 |
| 2500 | A-1 | `completion-report-recheck-has-no-evidence-requiremen` | DT | Q | uncertain | — | 失効 | 状態欄＝「決着＝明記のみ（2026-09-22・D-946 開発者判断）」。明記は `.claude/commands/implement_plan.md` / `implement_plan_full.md` / `incorporate_plan.md` の 3 本に「書き終えた後にもう一度回す」が在る（grep -l）。証拠要求は裁定で入れないと決着。 |
| 2518 | A-1 | `m40-01-instruction-cites-nonexistent-change-notifica` | DU | Q | open | — | 生存 | `CHANGE-225`〜`228` の通知書は `docs/change-notes/` 配下に無い（ls）。`CHANGE-226-notification.md` を参照する現役の箇所は `docs/instructions/phase4/M40-01-attribution-and-declarations.md:271`（as-built 注記なし）。registry 226 行・`DES-001` 層 B 行（01-tech-stack.md:241）は通知書ファイルを参照していない。 |
| 2538 | A-1 | `recent-combos-limit-magic-number` | DV | Q | open | — | 生存 | `web/src/hooks/useRecentCombos.ts:11` に `"/api/combos?sort=updated_at&order=desc&limit=3"` の直書きが残る。 |
| 2540 | A-1 | `setup-hooks-test-import-order-violation` | DV | Q | open | — | 生存 | `web/src/features/setup/hooks/{useCreateSetup,useDeleteSetup,useSetup,useUpdateSetup}.test.ts` の 4 本とも 4 行目が `import React from "react";`。`scripts/check-import-order.sh:74` は `BASELINE=98` のまま（94 へは下がっていない）。 |
| 2556 | A-1 | `playbook-revision-history-gap` | DW | Q | open | — | 部分 | 復元はされていない（`design-instruction-playbook.md` の履歴は 2.54.0 の次が 2.48.0＝:25-26）。一方で行の閉じ方の片方「欠けていると明記」は `design-instruction-playbook.md:90` に M46-03（2026-09-24）の注記として在る（2.45.0・2.50.0〜2.53.0 の欠けを明記、followup 名も記載）。台帳の状態欄は「未着手」のまま。 |
| 2693 | A-1 | `messaging-bypasses-design-desk-guard` | EB | Q | open | — | 生存 | `.claude/settings.json` のフック matcher は `startup／resume`・`Bash`・`Write／Edit／MultiEdit` の 3 つ（:30,38,49）で `SendMessage` は無い。`.claude/hooks`・`scripts` に `SendMessage` の grep 一致 0 件。状態欄＝優先度 低（D-945）。 |
| 2703 | A-1 | `m26-04-scanoss-followup-report-name-off-type` | EB | Q | open | — | 失効 | ファイルは `docs/progress/phase4/M26-04-scanoss-followup-report.md` に在り、`docs/progress/` 直下には無い。`scripts/check-doc-inventory.sh:197` は `find "$d" -maxdepth 1` で直下のみ走査（:19 も「直下のみ」）。前提（直下に在って型に当たらない）が消えている。 |
| 2725 | A-1 | `autonomous-acceptance-criteria-phase5-reference` | EC | Q | open | — | 生存 | 記録は `docs/human-notes/future-notes/INDEX.md:59`・`docs/instructions/phase5-overview.md:310`（設計卓が参考資料として読む）に在る。フェーズ5 の設計卓が読んだという記録は `docs/process/parallel-board.md` に無い（grep `autonomous-acceptance-criteria` 一致 0）。推測：読了は read-only では確認不能に近い。 |
| 2739 | A-4 | `followup-backlog-detached-rows-invisible-to-checker` | ED | - | uncertain | — | 生存 | `scripts/check-followup-backlog.sh` に「切り離」「detached」「空行」の grep 一致 0 件。表から外れた `／` 行を数える処理は見当たらない。状態欄＝検査の拡張は未着手。 |
| 2773 | A-4 | `design-docs-contradict-settled-rulings` | EF | - | open | — | 部分 | (1) `docs/design/02-architecture.md:1389`「消費ゲージが空の本登録行は、確定で必ず落ちる」が残る（VAL-C15 は 2 欄＝06-validation.md:8） ／ (2) 同:446「意図した設計ではない」が残る ／ (3) `docs/design/requirements.md:466`「最新バージョンに更新する」が残る ／ (4) §6.3（02-architecture.md:1101-1102）は `CHANGE-238`・`CHANGE-242` の as-built に更新済み。 |
| 2807 | A-2(境界) | `debug-tag-tests-not-in-ci` | EI | - | open | — | 部分 | 手順側は M46-02 で済（状態欄）。`.github/workflows/pr-checks.yml:205-208` は `go test -count=1 ./...` のみで、workflows 内に `-tags=debug` の一致 0 件（`-tags=embed_web` のみ）。`Makefile:170` に `test-go-debug` は在る。 |
| 2810 | A-2 | `code-facts-presets-note-stale` | EI | - | open | — | 生存 | `docs/handover/code-facts.md:382`「`/presets` は Header にリンクがあるが未実装」が残り、`web/src/router.tsx:52` に `/presets` が在る（同 code-facts.md:377 にも行が在る）。この注記は生成スクリプト `scripts/generate-code-facts.sh:264` に直書きされている（生成物由来）。 |
| 2833 | A-2 | `recipe-text-surface-count-misses-game-update` | EL | - | open | — | 生存 | `web/src/features/combo/components/RecipeText.tsx:3` に「5 面(一覧・マイコンボ・詳細・比較・比較の追加モーダル)」が残る。影響コンボの専用画面は列挙に無い。 |
| 2840 | A-2 | `work-map-marker-unchecked` | EM | - | open | — | 生存 | `WORK-MAP` は `.claude/commands/{implement_plan,implement_plan_full,incorporate_plan,review_plan}.md` に在るが、`scripts`・`.claude/hooks`・`.github` に grep 一致 0 件。 |
| 2843 | A-2(境界) | `codex-sync-after-m46-02` | EM | - | open | — | 失効 | 状態欄＝「直した——開発者が前の卓の交代の直前に済ませた（D-987）。M46-04 の分は要らない（D-992 (4)）」（D-998）。製造 Skill `.agents/skills/tacpendium-manufacturing-workflow/SKILL.md:23,28` は `.claude/commands/<name>.md` を直接読む作りで、節の写しを持たない。 |
| 2850 | A-2 | `forward-compat-table-coverage-guard` | EN | - | open | — | 生存 | `internal/infra/migration/forward_compat_v010_test.go` は `userRowTables`（:167）と destroyCases の突合（:700-705）は持つが、`sqlite_master` を引いて「全表＝一覧∪除外」を主張する処理は無い（同ファイルに `sqlite_master` の一致 0。`userTableNames` は migrate_head_test.go の down 検査のみで使用）。 |
| 2851 | A-2(境界) | `character-upsert-by-code-dead-path` | EN | - | open | — | 生存 | `grep -rn UpsertByCode --include=*.go`（_test 除外）の一致は定義 `internal/repository/character/upsert.go:32` とインタフェース `repository.go:32` とコメントのみ。本番の呼び出し元 0。 |
| 2858 | A-2(境界) | `docs-map-regenerated-by-both-desk-and-manufacturing` | EO | - | uncertain | — | 部分 | 指示書テンプレート（`docs/instructions/templates/M{N}-{NN}-{slug}.template.md:548-550`）と `.claude/commands/retrospective-digest-update.md:18` には「docs-map は再生成しない」が在る。製造 CLI（implement_plan / implement_plan_full / incorporate_plan）と `docs/process/rules-work-map.md` の製造の行には該当の記述が無い（grep `docs-map` は索引としての参照のみ）。 |
| 2859 | A-2 | `design-desk-armed-cannot-integrate` | EO | - | open | — | 生存 | `.claude/hooks/design-desk-guard.sh:72` の許可 verb に fetch / pull / merge は無い。`scripts/desk-integrate.sh` は存在しない（ls）。状態欄＝保留（D-984。再開条件＝docs-map 以外での競合）。 |
| 2867 | A-2(境界) | `recipe-step-list-no-testid` | EP | - | open | — | 部分 | コンボ側のステップ一覧は `web/src/features/combo/components/RecipeBuilder.tsx:458` に `data-testid="recipe-step-list"` が在り、一部 E2E（m21-05 / m21-06 / m21-07 / m37-02 / m44-04 / m48-06）はそれを使う。一方 `ol > li` を使う E2E は 17 ファイル残り（m30-02 / m30-05 / m30-06 を含む）、セットプレイ側 `SetupRecipeEditor.tsx:325` の `<ul>` に testid は無い。 |
| 2874 | A-2 | `playbook-index-body-sync-unchecked` | EQ | - | open | — | 生存 | `scripts/*.sh` で playbook を扱うのは check-instruction-format.sh（§4.1 禁則表現）等で、索引と本文（`playbook-writing-instructions.md` 等）の節の対応を突合する検査は無い（grep `playbook-writing／playbook-[a-z-]*\.md` の scripts 一致 0）。 |
| 2875 | A-2(境界) | `playbook-common-12b1-model-allocation-stale` | EQ | - | open | — | 生存 | `docs/handover/playbook-common.md:186`（§12.B-1 の表「プロジェクトナレッジ常設」）に `model-allocation` が今も在る。実体は `docs/human-notes/archive/phase3/model-allocation.md`（`find docs -name "*model-allocation*"`）でアーカイブ側だけ |
| 2876 | A-2(境界) | `data-template-dod-go-test-stale` | EQ | - | open | — | 生存 | `docs/instructions/templates/M{N}-{NN}-data.template.md:243` の DoD が「`go test ./...` が全パッケージ green」のまま。`{slug}.template.md:426` と `docs/process/rules-work-map.md:80` は `make test-go-debug` |
| 2877 | A-2(境界) | `playbook-retired-sections-still-referenced` | EQ | - | open | — | 生存 | `design-instruction-playbook.md:514,526` で §6・§9 は「退役（`D-969`）」。それを番号で指す本文が残る＝`playbook-common.md:126`「（§6）」、`playbook-writing-instructions.md:24`「（構造は §9）」（`grep -n "§6\|§9" docs/handover/playbook-*.md`） |
| 2901 | A-2 | `artifact-integrity-marker-message-generic` | ET | - | open | — | 生存 | `scripts/check-artifact-integrity.sh:126` の文言は今も「必須マーカー '$marker' が無い(生成ヘッダが欠落している)」の 1 通り |
| 2902 | A-2(境界) | `digest-e620-desk-side-phrase` | ET | - | open | — | 生存 | `E-620` は `docs/handover/retrospective-digest-verify-and-report.md:61` にだけ在る（`grep -n "E-620" docs/handover/retrospective-digest*.md` で 1 件）。`retrospective-digest-writing-instructions.md` に E-620 ・「INSERT」の句は 0 件 |
| 2909 | A-2 | `development-md-verbatim-stale-lines` | EU | - | resolved | — | 失効 | 状態欄に「2026-09-26 解消済み＝`D-1000`」。HEAD の `DEVELOPMENT.md:123` はリンクが `docs/progress/phase3/20260810-ci-baseline-measurement.md`（実在）、`:5` は「単一バイナリにまとめている(`0.1.0` から Releases で公開)」、`:188` に「いまは無い」の注記。(a)(b)(c) とも直っている |
| 2910 | A-2 | `doc-refs-check-skips-root-docs` | EU | - | open | — | 生存 | `scripts/collect-doc-refs.sh:64` は `for f in CLAUDE.md README.md AGENTS.md`、`:75` のスコープ判定も同じ 3 つ。ルートには `DEVELOPMENT.md` ／ `CONTRIBUTING(.en).md` ／ `README.en.md` ／ `SECURITY.md` ／ `SUPPORT.md` ／ `DATA-LICENSE.md` が在る（`ls *.md`） |
| 2921 | A-2 | `import-order-baseline-lower-after-m44-05` | EV | - | open | — | 失効 | `scripts/check-import-order.sh:74` `BASELINE=98`、実行結果「現在 98 ファイル / ベースライン 98」で緑。違反は 97 ではなく 98 であり、「97 へ下げる」の前提（97 で安定）が無くなった（2026-09-27 の合流で新しい違反が入った＝3098 行） |
| 2922 | A-2(境界) | `code-facts-stale-after-m44-05` | EV | - | open | — | 生存 | `docs/handover/code-facts.md:130` に `CharacterInfoBar`（実体は削除済み＝`ls web/src/components/CharacterInfoBar*` なし）が残り、`PageTitle` ・`nav-current` は 0 件。最終更新 `8695bab`（2026-09-23） |
| 2959 | A-2(境界) | `testid-convention-m42-03` | EY | - | open | — | 生存 | `docs/progress/M42-03-completion-report.md` §8（353 行〜）の `settings-backup` ・`settings-restore` ・`restore-backup-dialog` 等を `docs/design/testid-convention.md` で grep し、7 個試してすべて 0 件。`M42-03` の語も 0 件 |
| 2981 | A-2 | `punishfinder-drive-parry-test-comment-stale` | FA | - | open | — | 生存 | `internal/service/punishfinder/m31_04_drive_reversal_test.go:79` の注記「drive_parry も…走査に出続けなければならない」が HEAD にそのまま在る |
| 2991 | A-2 | `recipe-get-bumps-updated-at` | FB | - | open | — | 生存 | `internal/repository/combo/repository.go:2101` の非 tx 版は `SET recipe_cache = ?, updated_at = datetime('now')`、`:2111` の tx 版は `updated_at` を書かない。非 tx 版は `internal/service/notation/cache.go:53` から呼ばれる。setups 側も同型（`internal/repository/setup/repository.go:663` / `:673`） |
| 3003 | A-2 | `e2e-m31-02-tag-field-drag-flaky` | FC | - | open | — | 確認不能 | 再現率は E2E の反復実行が要る（read-only 外）。spec は `8695bab`（2026-09-23）以降無変更（`git log -- web/e2e/m31-02-tag-field-drag.spec.ts`）。最新の記録＝`docs/progress/M47-05-completion-report.md:494`（2026-09-28 着手時の基準値で 1 flaky ＝`:49`「下へ」）、同報告の後の 3 回は flaky 0（`:596` ・`:676` ・`:770`）。`make e2e` の反復結果があれば確かめられる |
| 3047 | A-2 | `startup-cause-other-details-stale` | FG | - | open | — | 生存 | `cmd/tacpendium/startup_schema.go:352-353` が「原因を特定できませんでした（下の「詳細」）。」／ "(see \"Details\" below)" のまま |
| 3048 | A-2(境界) | `des005-settings-data-section-wording` | FG | - | open | — | 生存 | `docs/design/05-screen-design.md` §5.16 に「4. データ」「DBファイルパス表示」が残る（CHANGE-251 で節を 4 へ改訂した後も）。画面の語は `web/src/locales/ja.json:689-690`「データ管理」「データベースファイルパス」 |
| 3069 | A-2 | `user-session-store-placement-untested` | FI | - | open | — | 生存 | `cmd/tacpendium/main.go:458` で `usersessionsvc.New` を生成。`cmd/tacpendium/*_test.go` 12 本を `usersession\|UserSession` で grep して 0 件（`inapp_restore_test.go` にも無い） |
| 3097 | A-2 | `setplay-parent-prefix-jump-order` | FL | - | uncertain | — | 生存 | `internal/service/setplay/service.go:1039-1054` の `newParentResolver` は今も `p.Code < best.Code`（code 昇順の先頭）で親を選ぶ。直上注記も「move_code 昇順の先頭を採る」 |
| 3098 | A-2 | `import-order-baseline-99-after-0927-merges` | FL | - | open | — | 失効 | `bash scripts/check-import-order.sh`＝「現在 98 / ベースライン 98」「違反なし」で赤は出ない。ただし名指しの 3 本（`useCreateUser.session.test.tsx:4` ・`ComboDetailPage.test.tsx:5` ・`SettingsPage.test.tsx:5,31`）は `--list` で今も違反として出る（件数は別の是正で 1 減った） |
| 3151 | A-2 | `enum-sync-dash-forward-literals` | FQ | - | uncertain | — | 生存 | `bash scripts/check-enum-sync.sh`＝「WARN 29 件(ベースライン 28 件)」「ベースラインから 1 件増加」、散在に `"dash_forward" (3 ファイル)`。`BASELINE_SCATTER=28`（`:58`） |
| 3169 | A-2 | `check-baseline-history-comments-stale` | FS | - | open | — | 生存 | 経緯コメント「78 へ戻した」（`check-instruction-format.sh:135`）の直下は `BASELINE_FORBIDDEN=0`（`:138`）、「14 件」（`:150`）の直下は `BASELINE_CHECKLIST_MISMATCH=0`（`:155`）、「246 -> 149」（`check-md-emphasis.sh:113`）の直下は `BASELINE_BROKEN=110`（`:120`）。`check-instruction-format.sh:47-53` の「155 件」「51 件」「9 件」も残る |
| ボード §4 | A-3 | `P-10` | board | - | - | — | 失効 | 安全飛びの値のデータ形は `M47-04`（`CHANGE-245` c）で決まり実装済み＝`characters.custom_states` の `safe_jump` キー `{"true","f5","f6"}`（`migrations/000010_data_seed_safe_jump.up.sql:1-15`、`docs/design/03-data-model.md:199`、`web/src/features/setplay/safeJump.ts`）。ボードの行（`parallel-board.md:1306`）は 2026-09-05 の「設計予約のまま」から未更新 |
| ボード §4 | A-3 | `P-20` | board | - | - | — | 部分 | 報告の導線は入った＝`SUPPORT.md:19`「フレームデータの誤りの指摘｜メール｜開いている」（`24656b3`・`M43-01`・2026-09-25）、`README.md:19` に「手入力したもの」。残り＝`docs/design/requirements.md` ・`05-screen-design.md` に「報告導線\|データの誤り\|疑わしい」0 件（FR 無し）、`web/src/locales/{ja,en}.json` に「誤り\|inaccura\|人手」0 件（アプリ内の注記なし）、設計論点 (1)(2) の「怪しい」の判定は実装なし |
| ボード §4 | A-3 | `P-23` | board | - | - | — | 失効 | 型 B（同じレシピの重複を費用最小でまとめる）は `M47-05` で実装済み＝`internal/service/setplay/refine.go:57`（`dedupeByRecipe`・`2f40c67`）。followup 288 行（`chain-adjacency-across-units`）の状態欄も「2026-09-28 `M47` クローズ＝`D-1055`・直した（`M47-05`）」。ボードの行（`parallel-board.md:1319`）は「承認待ち」のまま |
| ボード §4 | A-3 | `P-34` | board | - | - | — | 部分 | 値決め ・投入は M41 の記録どおり解消済み。残り＝D-367 が CSV の補記とした行が HEAD でも `command` 列が空（`character_data/guile.csv:64` `sonic_break` ・`rashid.csv:41` `wall_jump` ・`manon.csv:47-54` の `renverse_feint_*` ・`grand_fouette_*`）。テストの注記 `internal/seedgen/generate_m2006_test.go:84-92`「P-34 で値が未決」も残る。ボードの行（`:1346`）は D-357 時点のまま |
| ボード §4 | A-3 | `P-51` | board | - | - | — | 生存 | 「扱うか対象外か」の裁定は無い（ボード `:1334` の状態欄は 2026-09-05 の `D-725` だけ）。`docs/design/03-data-model.md` に「循環\|自己参照」0 件。親をたどるコードは今も 1 段だけ＝`internal/service/setplay/service.go:1039`（`newParentResolver`）・`rapid.go:42-49`。`WITH RECURSIVE` は `internal/` の非テストに 0 件 |

## 4. C 生存 ・部分の行の性質

生存 ・部分 138 行。C-1 の面ごとの件数（1 行が複数の面に当たれば重ねて数える）＝`docs`（設計書以外）44 ／ `Go本体` 33 ／ `scripts` 31 ／ `Goテスト` 30 ／ `webテスト・E2E` 29 ／ `web本体` 28 ／ `docs/design` 16 ／ `.claude` 10。

- C-2＝改善レーンで済む 54 ／ 済まない 78 ／ その他 6（リポジトリ外の資料を触る 4 行、`Makefile` だけなら済むと書いた 1 行、`.github/workflows` だけが残る 1 行＝`.github` は指示書 §4-C-1 の面の一覧に無い）。
- C-4＝「なし」118 ／ 「不明」8 ／ スキーマ ・API ・画面のどれかを挙げた 12（各行のセルに内訳）。

| 行 | スラッグ | 判定 | C-1 触る面 | C-2 改善レーンで済むか | C-3 主なファイル | C-4 スキーマ・API・画面 |
|---|---|---|---|---|---|---|
| 81 | `F12-4` | 生存 | webテスト・E2E | 済まない | `web/e2e/m12-06-draft-promotion.spec.ts` ／ `web/e2e/m12-06-presence-detection.spec.ts` | なし |
| 132 | `doc-version-footer-drift` | 部分 | scripts ／ docs | 済む | `scripts/check-instruction-format.sh` ／ `docs/instructions/phase3/M14-overview.md` | なし |
| 265 | `followup-backlog-symbol-vs-slug` | 生存 | docs | 済む | `docs/handover/followup-backlog.md` | なし |
| 267 | `fastest-unreachable-c-type-naming-gap` | 生存 | docs/design ／ Go本体（migrations・character_data のデータ） | 済まない | `character_data/*.csv` ／ `migrations/000004_data_seed_moves.up.sql` ／ `docs/design/03-data-model.md` | 不明（データの値変更。スキーマ変更の要否は事実から言えない） |
| 273 | `meta-version-cell-accumulates-history` | 部分 | docs | 済む | `docs/instructions/phase3/M19-overview.md` ／ `docs/instructions/phase4/phase4-overview.md` | なし |
| 277 | `tp02-chain-cancel-total-remaining` | 生存 | Go本体（migrations・character_data のデータ） ／ docs | 済まない | `character_data/m_bison.csv` ／ `character_data/chain-cancel-measurements.md` ／ `migrations/000004_data_seed_moves.up.sql` | なし（データの値のみ） |
| 282 | `instruction-change-column-lacks-subject` | 部分 | docs | 済む | `docs/instructions/templates/M{N}-{NN}-data.template.md` | なし |
| 283 | `setup-create-invalid-value-status` | 生存 | Go本体 ／ Goテスト | 済まない | `internal/api/setup/handler.go` ／ `internal/api/setup/setup_results_handler.go` | API（単独経路の応答ステータス） |
| 291 | `emphasis-flanking-violations` | 部分 | docs ／ docs/design | 済まない | `scripts/check-md-emphasis.sh` ／ `docs/design/03-data-model.md` ／ `docs/process/parallel-board.md` | なし |
| 329 | `numeric-aerial-vs-crouching-collision` | 生存 | Go本体 ／ Goテスト ／ docs/design | 済まない | `internal/aliascollision/table_gen.go` ／ `internal/seedgen/` ／ `migrations/000008_data_seed_preset_aliases.up.sql` ／ `docs/design/04-notation-spec.md` | なし（表記データの行。推測：`preset_aliases` の行追加） |
| 330 | `di-injection-missing-detection` | 生存 | Go本体 ／ Goテスト | 済まない | `cmd/tacpendium/main.go` ／ `internal/service/combo/service.go` ／ `internal/service/punishfinder/service.go` | なし |
| 335 | `intake-prompt-splits-composite-alias` | 生存 | web本体 ／ webテスト・E2E ／ docs/design（DES-004 §5.6.2 が「① 側の手番」と記述） | 済まない | `web/src/features/intake/prompt.ts` ／ `docs/design/04-notation-spec.md` | なし（アプリ外プロンプトの文面。画面に出る文字列の変更） |
| 352 | `cloud-e2e-browser-mismatch` | 部分 | なし（環境の egress／プリインストール版。リポジトリ側は Makefile で回避済み） | —（リポジトリ外） | `Makefile` ／ `docs/process/remote-ops.md` | なし |
| 354 | `md-emphasis-baseline-per-lane-drift` | 部分 | scripts | 済む | `scripts/check-enum-sync.sh` | なし |
| 355 | `e2e-suite-rewrites-config-toml-comments` | 生存 | Go本体 ／ Goテスト（新規依存なら go.mod＝§6 の提案対象） | 済まない | `internal/config/config.go` ／ `internal/service/config/service.go` ／ `config.toml.example` | なし（設定ファイルの書き出し形式） |
| 382 | `pnpm-audit-wait-frontend-deps` | 部分 | web本体 ／ webテスト・E2E（v7 移行なら全画面の回帰） | 済まない | `web/package.json` ／ `web/pnpm-lock.yaml` | 不明（v7 移行の規模次第。API・スキーマはなし） |
| 383 | `govulncheck-not-installed` | 部分 | なし（環境の egress 設定） | —（リポジトリ外） | `.claude/hooks/session-start.sh` | なし |
| 408 | `physical-input-edge-sync-triplication` | 生存 | web本体 ／ webテスト・E2E | 済まない | `web/src/features/physical-input/PhysicalInputProvider.tsx` | なし |
| 424 | `claude-md-ctx-convention-exception` | 生存 | docs（`AGENTS.md`） | 済む | `AGENTS.md` | なし |
| 425 | `combo-deps-adapter-stale-comment` | 生存 | Go本体（コメントのみ） | 済まない | `internal/service/combo/deps_adapter.go` | なし |
| 476 | `duplicate-warning-lacks-link-to-existing-combo` | 生存 | web本体 ／ webテスト・E2E ／ Go本体（既存 ID を返すなら）／ Goテスト | 済まない | `web/src/features/combo/components/DuplicateWarning.tsx` ／ `internal/service/validation/combo.go` ／ `docs/design/06-validation.md` | 画面（API の応答に既存 ID を足すなら API も） |
| 498 | `cloud-env-cannot-start-lan-mode` | 生存 | なし（環境要因。仕様どおりの挙動） | —（リポジトリ外） | `internal/infra/netutil/private_ip.go` ／ `cmd/tacpendium/main.go` | なし |
| 515 | `third-stage-order-guarded-by-single-synthetic-test` | 生存 | Goテスト | 済まない | `internal/aliasindex/m2207b_third_stage_test.go` ／ `internal/aliasindex/aliasindex.go` | なし |
| 516 | `manufacturing-branch-base-lags-design-desk` | 部分 | .claude ／ docs（`docs/process/remote-ops.md`） | 済む | `AGENTS.md` ／ `docs/process/remote-ops.md` ／ `.claude/hooks/git-integrate-guard.sh` | なし |
| 518 | `config-update-network-payload-untested` | 生存 | Goテスト | 済まない | `internal/service/config/service_test.go` | なし |
| 550 | `clean-clone-missing-toolchain-deps` | 部分 | なし（環境の egress 設定） | —（リポジトリ外） | `.claude/hooks/session-start.sh` | なし |
| 554 | `sqlite3-cli-absent-for-adhoc-db-inspection` | 生存 | .claude ／ docs（投入プロンプトの作法） | 済む | `.claude/hooks/session-start.sh` ／ `docs/process/remote-ops.md` | なし |
| 564 | `materialize-origin-lost-on-put` | 生存 | Go本体 ／ Goテスト | 済まない | `internal/service/combo/service.go` ／ `internal/repository/combo/repository.go` | なし（API の形は変わらず挙動の修正） |
| 566 | `dev-db-absent-in-cloud-session` | 生存 | docs ／ scripts | 済む | `docs/instructions/templates/M{N}-RESEARCH-{NN}-{slug}.template.md` ／ `docs/process/remote-ops.md` ／ `scripts/dev-throwaway-db.sh` | なし |
| 622 | `stop-test-hook-lacks-count-1` | 生存 | scripts（`Makefile`・`.github/workflows`。区分表に該当欄なし）／ .claude ／ docs | 済む（`Makefile` と `.github` を scripts 扱いとした場合） | `Makefile` ／ `.claude/hooks/stop-test.sh` ／ `.github/workflows/pr-checks.yml` ／ `docs/process/rules-commands-and-env.md` | なし |
| 624 | `ci-count1-machine-check` | 生存 | scripts（`.github/workflows` を含む） | 済む | `.github/workflows/pr-checks.yml` ／ `scripts/`（新規検査の置き場） | なし |
| 625 | `license-allowlist-missing-categories` | 生存 | docs | 済む | `docs/process/rules-dependency-policy.md` | なし |
| 626 | `deps-upstream-stale-5` | 生存 | docs | 済む | `docs/process/rules-dependency-policy.md` ／ `go.mod` ／ `web/package.json` | なし |
| 660 | `find-by-id-allow-deleted-tx-redundant-err-check` | 生存 | Go本体 | 済まない | `internal/repository/combo/repository.go` | なし |
| 794 | `config-save-fsync-untested` | 生存 | Goテスト（観測用の差し替え口を足すなら Go本体も） | 済まない | `internal/config/config.go` ／ `internal/config/save_atomic_test.go` | なし |
| 811 | `searchable-select-aria-controls-points-to-dialog` | 生存 | web本体 ／ webテスト・E2E | 済まない | `web/src/components/SearchableSelect.tsx` ／ `web/src/components/ui/popover.tsx` | 画面（ARIA 属性。見た目の変化は事実からは言えない） |
| 825 | `e2e-does-not-exercise-production-static-serving` | 生存 | webテスト・E2E ／ Goテスト（Go 本体側の起動抑止が要る場合は Go本体） | 済まない | `web/playwright.config.ts` ／ `internal/api/static/handler_test.go` ／ `Makefile` | なし |
| 827 | `e2e-retry-absorption-normalized-in-acceptance-criteria` | 生存 | webテスト・E2E ／ docs | 済まない | `web/playwright.config.ts` ／ `docs/instructions/phase3/M17-03-stage2-ui.md` ／ `docs/instructions/phase3/reviews/M17-03-review-checklist.md` | なし |
| 828 | `e2e-build-step-lives-only-in-playwright-config` | 生存 | scripts ／ webテスト・E2E（どちらの手を採るかで変わる） | 済まない（検査スクリプト 1 本だけなら scripts で済む） | `web/playwright.config.ts` ／ `Makefile` ／ `scripts/`（新規検査） | なし |
| 829 | `getbyrole-name-is-substring-match-by-default` | 部分 | .claude ／ docs/design | 済まない（`.claude/commands/add_e2e_spec.md` だけに足すなら済む） | `.claude/commands/add_e2e_spec.md` ／ `docs/design/testid-convention.md` | なし |
| 830 | `e2e-measurement-env-not-representative` | 生存 | docs | 済む | `docs/handover/playbook-acceptance-and-ledgers.md`（推測：置き場候補）／ `docs/handover/retrospective-digest-verify-and-report.md` | なし |
| 845 | `preset-switcher-uncontrolled-to-controlled-warning` | 生存 | web本体 | 済まない | `web/src/features/combo/components/ComboDetailRecipe.tsx` ／ `web/src/features/combo/components/PresetSwitcher.tsx` | なし |
| 859 | `combo-duplicate-key-predicates-duplicated` | 生存 | Go本体（戒めを恒久規約にする場合は docs/design も） | 済まない | `internal/repository/combo/repository.go` | なし |
| 907 | `editor-plain-navigate-remaining` | 生存 | web本体 ／ webテスト・E2E | 済まない | `web/src/features/combo/components/ComboEditor.tsx` | 画面（確認を出すかの挙動） |
| 911 | `combo-editor-basic-fields-draft-toggle-prop-dead` | 生存 | web本体 ／ webテスト・E2E | 済まない | `web/src/features/combo/components/ComboEditorBasicFields.tsx` ／ `web/src/features/combo/components/ComboDraftToggleField.tsx` ／ `web/src/features/combo/components/ComboEditorBasicFields.test.tsx` | なし |
| 939 | `val-dup-adapter-wiring-unobserved` | 生存 | Go本体 ／ Goテスト | 済まない | `cmd/tacpendium/main.go` ／ `internal/service/combo/service.go` ／ `internal/service/setup/service.go` | なし |
| 956 | `e2e-specs-not-type-checked` | 生存 | web本体（`package.json`/tsconfig）／ webテスト・E2E ／ scripts（`Makefile`・CI） | 済まない | `web/package.json` ／ `web/tsconfig.json` ／ `web/e2e/tsconfig.json` ／ `.github/workflows/pr-checks.yml` | なし |
| 970 | `setup-trash-restore-bypasses-leave-guard` | 生存 | web本体 ／ webテスト・E2E | 済まない | `web/src/pages/SetupEditorPage.tsx` | 画面（離脱確認の挙動） |
| 992 | `zip-entry-name-constants-duplicated` | 生存 | Go本体 | 済まない | `internal/api/comboio/handler.go` ／ `internal/service/comboio/types.go` | なし |
| 994 | `co023-g15-not-fully-closed` | 部分 | web本体 ／ webテスト・E2E | 済まない | `web/src/pages/ComboImportPage.tsx` | 不明 |
| 995 | `window-confirm-in-gamepad-calibration` | 生存 | web本体 ／ webテスト・E2E | 済まない | web/src/features/gamepad/components/GamepadCalibrationDialog.tsx ／ web/src/features/combo/components/DeleteComboConfirm.tsx（置き換えの先例） | 画面 |
| 1032 | `instruction-ledger-stale-counts-m24-07` | 生存 | docs | 済む | docs/progress/phase3/M24-RESEARCH-01-report.md | なし |
| 1098 | `main-lacks-graceful-shutdown` | 部分 | Go本体 ／ Goテスト | 済まない | cmd/tacpendium/main.go ／ cmd/tacpendium/tray.go ／ cmd/tacpendium/restart.go | なし |
| 1099 | `bulk-rename-must-exclude-check-scripts` | 部分 | docs | 済む | AGENTS.md（TEMPLATE NOTE 部） | なし |
| 1101 | `no-periodic-lesson-lint-review` | 部分 | docs ／ .claude | 済む | docs/handover/playbook-kits-and-handover.md ／ .claude/commands/next_milestone_kit.md ／ docs/process/rules-machine-checks.md | なし |
| 1103 | `check-guard-cannot-see-partial-extraction` | 生存 | scripts | 済む | scripts/generate-code-facts.sh | なし |
| 1107 | `check-doc-inventory-except-only-references` | 部分 | scripts ／ docs | 済む | scripts/check-doc-inventory.sh ／ docs/progress/cleanup-report-20260627.md | なし |
| 1121 | `repo-folder-structure-cleanup` | 部分 | docs | 済む | docs/human-notes/codex/README.md ／ AGENTS.md（§13 の参照） ／ scripts/check-doc-inventory.sh | なし |
| 1157 | `m24-refactoring-proposal-comment-cleanup` | 生存 | Go本体 ／ web本体 | 済まない | 不明（提案書がリポジトリ外。同族行の例＝cmd/tacpendium/main.go、internal/service/setup/validate.go、web/src/features/combo/components/ComboEditor.tsx） | なし |
| 1190 | `wall-jump-through-has-no-rationale` | 生存 | docs/design | 済まない | docs/design/03-data-model.md（推測：理由を書く先） ／ migrations/000004_data_seed_moves.up.sql | なし |
| 1234 | `combo-editor-val-c02-literal-scattered` | 生存 | web本体 ／ webテスト・E2E | 済まない | web/src/features/combo/components/ComboEditor.tsx ／ web/src/features/combo/errors.ts ／ web/src/pages/ComboImportPage.tsx ／ web/src/constants/api-error.ts | なし |
| 1238 | `tag-listbox-owned-element-is-generic` | 生存 | web本体 ／ webテスト・E2E | 済まない | web/src/components/SearchableSelect.tsx ／ web/src/features/tag/components/TagSelector.tsx | 画面（DOM ／ ARIA 構造。見た目の変化は不明） |
| 1249 | `check-enum-sync-misses-size-suffix` | 生存 | scripts | 済む | scripts/check-enum-sync.sh ／ internal/model/combo.go（読むだけ） | なし |
| 1253 | `sustained-hit-as-separate-combo` | 部分 | Go本体 ／ Goテスト ／ web本体 ／ webテスト・E2E ／ docs/design | 済まない | internal/model/combo.go ／ internal/api/combo/check_duplicate_handler.go ／ docs/instructions/phase4/M37-07-starter-meaty-key.md | スキーマ ／ API ／ 画面（残りを実装する場合。推測） |
| 1278 | `report-class-subs-outside-index-check` | 生存 | scripts | 済む | scripts/check-progress-log-index.sh | なし |
| 1309 | `m27-03-review-checklist-not-created` | 部分 | docs | 済む | docs/instructions/reviews/（配下のチェックリスト群） ／ docs/process/parallel-board.md | なし |
| 1328 | `query-keys-convention-test-blind-to-constant` | 生存 | webテスト・E2E | 済まない | web/src/lib/query-keys.convention.test.ts | なし |
| 1345 | `md-emphasis-check-fenced-block-false-positive` | 生存 | scripts | 済む | scripts/check-md-emphasis.sh | なし |
| 1360 | `position-bands-duplicated-go-and-ts` | 生存 | Go本体 ／ web本体 ／ Goテスト ／ webテスト・E2E | 済まない | internal/model/position.go ／ web/src/constants/position.ts ／ web/src/constants/position.test.ts ／ internal/model/position_test.go | 不明（導出の方式による。API を足す案なら API） |
| 1361 | `val-range-code-not-numbered` | 生存 | Go本体 ／ Goテスト ／ docs/design | 済まない | internal/service/validation/combo.go ／ internal/service/comboio/csvcore/validate.go ／ internal/service/combo/service_test.go ／ docs/design/06-validation.md | API（応答のエラーコード文字列） |
| 1378 | `nwsapi-pin-removal-condition` | 部分 | web本体（package.json / lock） ／ docs | 済まない | web/package.json ／ web/pnpm-lock.yaml ／ docs/process/dependency-pin-ops.md | なし |
| 1422 | `check-md-emphasis-baseline-stale` | 部分 | scripts ／ .devcontainer（列挙外） | 済まない（.devcontainer を含む） | scripts/check-md-emphasis.sh ／ .devcontainer/Dockerfile | なし |
| 1437 | `process-review-cadence-undefined` | 生存 | docs | 済む | docs/process/（契機を置く文書） ／ AGENTS.md | なし |
| 1449 | `board-revision-history-version-collisions` | 生存 | docs | 済む | docs/process/parallel-board.md | なし |
| 1477 | `csv-export-import-limit-asymmetry` | 部分 | Go本体 ／ Goテスト（＋画面文言を変えるなら web本体） | 済まない | internal/service/comboio/export.go ／ internal/service/comboio/types.go ／ internal/service/comboio/csvcore/rules.go | 不明（上限を書出側へ足すなら API 応答・画面の文言） |
| 1506 | `md-emphasis-baseline-renderer-version-dependent` | 生存 | scripts ／ .devcontainer（列挙外） ／ docs | 済まない（.devcontainer を含む） | scripts/check-md-emphasis.sh ／ .devcontainer/Dockerfile ／ .devcontainer/verify-env.sh | なし |
| 1507 | `md-emphasis-multiline-emphasis-false-positive` | 生存 | scripts | 済む | scripts/check-md-emphasis.sh | なし |
| 1591 | `combo-handler-test-mock-drops-userid` | 生存 | Goテスト | 済まない | internal/api/combo/handler_test.go | なし |
| 1612 | `code-facts-stale-17-percent` | 生存 | docs | 済む | docs/handover/code-facts.md ／ scripts/generate-code-facts.sh | なし |
| 1673 | `m31-02-tag-field-drag-e2e-flaky` | 生存 | webテスト・E2E | 済まない | web/e2e/m31-02-tag-field-drag.spec.ts | なし |
| 1727 | `design-desk-rotation-relax` | 生存 | docs ／ .claude | 済む | docs/process/remote-ops.md ／ .claude/hooks/design-desk-guard.sh | なし |
| 1728 | `process-weight-observation` | 生存 | docs | 済む | docs/progress/progress-log.md ／ docs/process/（実施方法を置く文書） | なし |
| 1729 | `discipline-to-hook-promotion` | 生存 | .claude | 済む | .claude/settings.json ／ .claude/hooks/post-edit-check.sh | なし |
| 1778 | `shellcheck-not-in-devcontainer` | 生存 | .devcontainer または .github（いずれも列挙外） ／ scripts | 済まない（.devcontainer / .github を含む） | .devcontainer/Dockerfile ／ .github/workflows/pr-checks.yml | なし |
| 1787 | `preset-config-unsynchronized-read` | 生存 | Go本体 ／ Goテスト | 済まない | `cmd/tacpendium/main.go` ／ `internal/service/config/service.go` | なし（内部 IF のみ） |
| 1909 | `legal-decision-docs-have-no-decision-date` | 生存 | docs | 済む | `docs/legal/combmgr-framedata-legal-decision.html` ／ `docs/legal/combmgr-battlelog-source-decision.md` | なし |
| 1959 | `health-endpoint-has-no-app-identifier` | 生存 | Go本体 ／ Goテスト ／ docs/design | 済まない | `internal/api/health/handler.go` ／ `cmd/tacpendium/instance.go` ／ `docs/design/02-architecture.md` | API |
| 1964 | `hidewindow-true-side-untested` | 生存 | Goテスト（＋ヘルパ追加時は Go本体） | 済まない | `internal/desktop/desktop.go` ／ `internal/desktop/desktop_windows.go` ／ `internal/desktop/desktop_test.go` | なし |
| 1965 | `field-test-blocked-by-devcontainer-port-forward` | 部分 | docs | 済む | `docs/process/public-release-runbook.md` | なし |
| 1999 | `setup-only-flag-granularity-splits-special-families` | 生存 | web本体 ／ webテスト・E2E（付与側に及べば Go本体・データ） | 済まない | `web/src/features/combo/inputResolution.ts` ／ `migrations/000004_data_seed_moves.up.sql` | 不明 |
| 2031 | `design-desk-artifacts-are-all-advance-deliverables` | 生存 | docs | 済む | `docs/handover/playbook-change-and-design-docs.md` | なし |
| 2115 | `m31-02-tag-field-drag-flaky-in-full-run（既存行の更新）` | 生存 | webテスト・E2E（原因次第で web本体） | 済まない | `web/e2e/m31-02-tag-field-drag.spec.ts` | なし |
| 2116 | `position-bands-duplicated-go-and-ts（既存行の更新）` | 生存 | Goテスト ／ webテスト・E2E ／ scripts（片側導出なら Go本体・web本体） | 済まない | `internal/model/position.go` ／ `web/src/constants/position.ts` ／ `web/src/constants/position.test.ts` | なし |
| 2137 | `option-count-literals-do-not-track-enum` | 生存 | webテスト・E2E | 済まない | `web/src/features/combo/optionButtons.test.ts` | なし |
| 2201 | `modifier-flag-labels-triplicated-without-check（既存行の更新）` | 生存 | web本体 ／ webテスト・E2E ／ scripts | 済まない | `web/src/features/combo/labels.ts` ／ `internal/service/notation/resolver.go` ／ `scripts/check-enum-sync.sh` ／ `docs/design/04-notation-spec.md` | なし |
| 2238 | `docs-map-has-no-incomplete-tree-guard（★新規。M-185の対処）` | 生存 | scripts | 済む | `scripts/generate-docs-map.sh` | なし |
| 2240 | `duplicate-key-constant-is-not-wired（★新規。D-881の案C）` | 生存 | Goテスト | 済まない | `internal/service/combo/duplicate_keys.go` | なし |
| 2242 | `playwright-test-leaves-ports-occupied（★新規。レビュー低-2）` | 生存 | scripts（Makefile）／ 対処が playwright.config.ts に及べば webテスト・E2E | Makefile だけなら済む ／ playwright.config.ts に及べば済まない | `Makefile` ／ `web/playwright.config.ts` | なし |
| 2325 | `export-limit-comment-stale-in-code` | 生存 | Go本体 | 済まない | internal/service/comboio/export.go | なし |
| 2408 | `des006-valc13-patch-note-mismatch` | 生存 | docs/design（どちらが正かの実査次第で Go本体） | 済まない | docs/design/06-validation.md ／ internal/service/validation/combo.go ／ internal/service/combo/service.go | なし（推測：文書側を直すなら変更なし） |
| 2430 | `check-md-emphasis-is-not-portable` | 生存 | scripts ／ docs（版固定なら依存の提案＝§6） | 済む（版固定を devContainer 側で行う場合は一覧外の面） | scripts/check-md-emphasis.sh ／ .devcontainer/verify-env.sh | なし |
| 2518 | `m40-01-instruction-cites-nonexistent-change-notifica` | 生存 | docs | 済む | docs/instructions/phase4/M40-01-attribution-and-declarations.md ／ docs/handover/change-number-registry.md | なし |
| 2538 | `recent-combos-limit-magic-number` | 生存 | web本体 | 済まない | web/src/hooks/useRecentCombos.ts | なし |
| 2540 | `setup-hooks-test-import-order-violation` | 生存 | webテスト・E2E ／ scripts（BASELINE） | 済まない | web/src/features/setup/hooks/*.test.ts（4 本） ／ scripts/check-import-order.sh | なし |
| 2556 | `playbook-revision-history-gap` | 部分 | docs | 済む | docs/handover/design-instruction-playbook.md ／ docs/handover/followup-backlog.md | なし |
| 2693 | `messaging-bypasses-design-desk-guard` | 生存 | .claude | 済む | .claude/settings.json ／ .claude/hooks/design-desk-guard.sh | なし |
| 2725 | `autonomous-acceptance-criteria-phase5-reference` | 生存 | docs | 済む | docs/human-notes/future-notes/combmgr-autonomous-acceptance-criteria.md ／ docs/instructions/phase5-overview.md | なし |
| 2739 | `followup-backlog-detached-rows-invisible-to-checker` | 生存 | scripts | 済む | scripts/check-followup-backlog.sh | なし |
| 2773 | `design-docs-contradict-settled-rulings` | 部分 | docs/design | 済まない | docs/design/02-architecture.md ／ docs/design/requirements.md | なし |
| 2807 | `debug-tag-tests-not-in-ci` | 部分 | CI 設定（.github/workflows。指定の面の一覧に無い） | 判定外（.github は一覧に無い面。Go 本体・テストには触らない） | .github/workflows/pr-checks.yml | なし |
| 2810 | `code-facts-presets-note-stale` | 生存 | scripts ／ docs | 済む | scripts/generate-code-facts.sh ／ docs/handover/code-facts.md | なし |
| 2833 | `recipe-text-surface-count-misses-game-update` | 生存 | web本体（注釈のみ） | 済まない | web/src/features/combo/components/RecipeText.tsx | なし |
| 2840 | `work-map-marker-unchecked` | 生存 | scripts | 済む | scripts/check-completion-report-md-emphasis.sh | なし |
| 2850 | `forward-compat-table-coverage-guard` | 生存 | Goテスト | 済まない | internal/infra/migration/forward_compat_v010_test.go ／ internal/infra/migration/migrate_head_test.go | なし |
| 2851 | `character-upsert-by-code-dead-path` | 生存 | Go本体 ／ Goテスト | 済まない | internal/repository/character/upsert.go ／ internal/repository/character/repository.go | なし |
| 2858 | `docs-map-regenerated-by-both-desk-and-manufacturing` | 部分 | .claude ／ docs | 済む | .claude/commands/implement_plan.md ／ .claude/commands/implement_plan_full.md ／ docs/process/rules-work-map.md | なし |
| 2859 | `design-desk-armed-cannot-integrate` | 生存 | .claude ／ scripts ／ docs（AGENTS.md §7 の改定） | 済む（ただし状態欄は開発者の承認待ち） | .claude/hooks/design-desk-guard.sh ／ AGENTS.md | なし |
| 2867 | `recipe-step-list-no-testid` | 部分 | webテスト・E2E（セットプレイ側に付けるなら web本体） | 済まない | web/e2e/m30-02-controller-selection.spec.ts ／ web/e2e/m30-05-family-label-strength-word.spec.ts ／ web/src/features/setup/components/SetupRecipeEditor.tsx | なし（testid の追加のみ） |
| 2874 | `playbook-index-body-sync-unchecked` | 生存 | scripts | 済む | scripts/（新規または既存検査） ／ docs/handover/design-instruction-playbook.md | なし |
| 2875 | `playbook-common-12b1-model-allocation-stale` | 生存 | docs | 済む | `docs/handover/playbook-common.md` | なし |
| 2876 | `data-template-dod-go-test-stale` | 生存 | docs | 済む | `docs/instructions/templates/M{N}-{NN}-data.template.md` | なし |
| 2877 | `playbook-retired-sections-still-referenced` | 生存 | docs | 済む | `docs/handover/playbook-common.md`、`docs/handover/playbook-writing-instructions.md` | なし |
| 2901 | `artifact-integrity-marker-message-generic` | 生存 | scripts | 済む | `scripts/check-artifact-integrity.sh` | なし |
| 2902 | `digest-e620-desk-side-phrase` | 生存 | docs | 済む | `docs/handover/retrospective-digest-verify-and-report.md`、`docs/handover/retrospective-digest-writing-instructions.md` | なし |
| 2910 | `doc-refs-check-skips-root-docs` | 生存 | scripts | 済む | `scripts/collect-doc-refs.sh`、`scripts/check-doc-refs.sh` | なし |
| 2922 | `code-facts-stale-after-m44-05` | 生存 | docs | 済む | `docs/handover/code-facts.md` | なし |
| 2959 | `testid-convention-m42-03` | 生存 | docs/design | 済まない | `docs/design/testid-convention.md` | なし |
| 2981 | `punishfinder-drive-parry-test-comment-stale` | 生存 | Goテスト | 済まない | `internal/service/punishfinder/m31_04_drive_reversal_test.go` | なし |
| 2991 | `recipe-get-bumps-updated-at` | 生存 | Go本体、Goテスト | 済まない | `internal/repository/combo/repository.go`、`internal/service/notation/cache.go` | なし（データの値の振る舞い） |
| 3047 | `startup-cause-other-details-stale` | 生存 | Go本体、Goテスト | 済まない | `cmd/tacpendium/startup_schema.go`、`cmd/tacpendium/startup_schema_test.go` | 画面（起動時の案内の文言） |
| 3048 | `des005-settings-data-section-wording` | 生存 | docs/design | 済まない | `docs/design/05-screen-design.md` | なし |
| 3069 | `user-session-store-placement-untested` | 生存 | Goテスト | 済まない | `cmd/tacpendium/inapp_restore_test.go`、`cmd/tacpendium/main.go` | なし |
| 3097 | `setplay-parent-prefix-jump-order` | 生存 | Go本体、Goテスト | 済まない | `internal/service/setplay/service.go` | 画面（提案の表記）。採用済みの判定（recipeHash）への影響は不明 |
| 3151 | `enum-sync-dash-forward-literals` | 生存 | web本体、scripts | 済まない（ベースラインを 29 へ上げるだけなら scripts のみ） | `scripts/check-enum-sync.sh`、`web/src/constants/`（dash_forward の生リテラルを持つ 3 ファイル） | なし |
| 3169 | `check-baseline-history-comments-stale` | 生存 | scripts | 済む | `scripts/check-instruction-format.sh`、`scripts/check-md-emphasis.sh` | なし |
| ボード §4 | `P-20` | 部分 | docs/design、web本体（アプリ内の注記を足す場合） | 済まない | `docs/design/requirements.md`、`SUPPORT.md`、`web/src/locales/ja.json` | 不明（アプリ内の注記を足すなら画面） |
| ボード §4 | `P-34` | 部分 | Go本体（`migrations/` のデータ）、Goテスト、docs（ボード）。ほかに `character_data/*.csv`（区分外） | 済まない | `character_data/guile.csv`、`character_data/manon.csv`、`character_data/rashid.csv`、`internal/seedgen/generate_m2006_test.go` | なし（データの中身） |
| ボード §4 | `P-51` | 生存 | docs/design | 済まない | `docs/design/03-data-model.md`、`internal/service/setplay/service.go` | 不明 |

## 5. D 束ね方の材料

### 5.1 D-1 同じファイル ・部品を触る行の組

§4 の C-3 の列からファイル名を機械で抜き出し、2 行以上が挙げたものを並べた（ディレクトリだけを挙げた行はディレクトリで数えた。C-3 に載っていないファイルは数えていない）。

| ファイル・部品 | 行数 | 行 |
|---|---:|---|
| `cmd/tacpendium/main.go` | 7 | `di-injection-missing-detection`（L330） ／ `cloud-env-cannot-start-lan-mode`（L498） ／ `val-dup-adapter-wiring-unobserved`（L939） ／ `main-lacks-graceful-shutdown`（L1098） ／ `m24-refactoring-proposal-comment-cleanup`（L1157） ／ `preset-config-unsynchronized-read`（L1787） ／ `user-session-store-placement-untested`（L3069） |
| `scripts/check-md-emphasis.sh` | 7 | `emphasis-flanking-violations`（L291） ／ `md-emphasis-check-fenced-block-false-positive`（L1345） ／ `check-md-emphasis-baseline-stale`（L1422） ／ `md-emphasis-baseline-renderer-version-dependent`（L1506） ／ `md-emphasis-multiline-emphasis-false-positive`（L1507） ／ `check-md-emphasis-is-not-portable`（L2430） ／ `check-baseline-history-comments-stale`（L3169） |
| `AGENTS.md` | 6 | `claude-md-ctx-convention-exception`（L424） ／ `manufacturing-branch-base-lags-design-desk`（L516） ／ `bulk-rename-must-exclude-check-scripts`（L1099） ／ `repo-folder-structure-cleanup`（L1121） ／ `process-review-cadence-undefined`（L1437） ／ `design-desk-armed-cannot-integrate`（L2859） |
| `.github/workflows/pr-checks.yml` | 5 | `stop-test-hook-lacks-count-1`（L622） ／ `ci-count1-machine-check`（L624） ／ `e2e-specs-not-type-checked`（L956） ／ `shellcheck-not-in-devcontainer`（L1778） ／ `debug-tag-tests-not-in-ci`（L2807） |
| `Makefile` | 5 | `cloud-e2e-browser-mismatch`（L352） ／ `stop-test-hook-lacks-count-1`（L622） ／ `e2e-does-not-exercise-production-static-serving`（L825） ／ `e2e-build-step-lives-only-in-playwright-config`（L828） ／ `playwright-test-leaves-ports-occupied`（L2242） |
| `docs/process/remote-ops.md` | 5 | `cloud-e2e-browser-mismatch`（L352） ／ `manufacturing-branch-base-lags-design-desk`（L516） ／ `sqlite3-cli-absent-for-adhoc-db-inspection`（L554） ／ `dev-db-absent-in-cloud-session`（L566） ／ `design-desk-rotation-relax`（L1727） |
| `docs/design/03-data-model.md` | 4 | `fastest-unreachable-c-type-naming-gap`（L267） ／ `emphasis-flanking-violations`（L291） ／ `wall-jump-through-has-no-rationale`（L1190） ／ `P-51`（ボード） |
| `internal/repository/combo/repository.go` | 4 | `materialize-origin-lost-on-put`（L564） ／ `find-by-id-allow-deleted-tx-redundant-err-check`（L660） ／ `combo-duplicate-key-predicates-duplicated`（L859） ／ `recipe-get-bumps-updated-at`（L2991） |
| `internal/service/combo/service.go` | 4 | `di-injection-missing-detection`（L330） ／ `materialize-origin-lost-on-put`（L564） ／ `val-dup-adapter-wiring-unobserved`（L939） ／ `des006-valc13-patch-note-mismatch`（L2408） |
| `migrations/000004_data_seed_moves.up.sql` | 4 | `fastest-unreachable-c-type-naming-gap`（L267） ／ `tp02-chain-cancel-total-remaining`（L277） ／ `wall-jump-through-has-no-rationale`（L1190） ／ `setup-only-flag-granularity-splits-special-families`（L1999） |
| `scripts/check-enum-sync.sh` | 4 | `md-emphasis-baseline-per-lane-drift`（L354） ／ `check-enum-sync-misses-size-suffix`（L1249） ／ `modifier-flag-labels-triplicated-without-check`（L2201） ／ `enum-sync-dash-forward-literals`（L3151） |
| `web/package.json` | 4 | `pnpm-audit-wait-frontend-deps`（L382） ／ `deps-upstream-stale-5`（L626） ／ `e2e-specs-not-type-checked`（L956） ／ `nwsapi-pin-removal-condition`（L1378） |
| `web/playwright.config.ts` | 4 | `e2e-does-not-exercise-production-static-serving`（L825） ／ `e2e-retry-absorption-normalized-in-acceptance-criteria`（L827） ／ `e2e-build-step-lives-only-in-playwright-config`（L828） ／ `playwright-test-leaves-ports-occupied`（L2242） |
| `.claude/hooks/design-desk-guard.sh` | 3 | `design-desk-rotation-relax`（L1727） ／ `messaging-bypasses-design-desk-guard`（L2693） ／ `design-desk-armed-cannot-integrate`（L2859） |
| `.claude/hooks/session-start.sh` | 3 | `govulncheck-not-installed`（L383） ／ `clean-clone-missing-toolchain-deps`（L550） ／ `sqlite3-cli-absent-for-adhoc-db-inspection`（L554） |
| `.devcontainer` | 3 | `check-md-emphasis-baseline-stale`（L1422） ／ `md-emphasis-baseline-renderer-version-dependent`（L1506） ／ `shellcheck-not-in-devcontainer`（L1778） |
| `character_data` | 3 | `fastest-unreachable-c-type-naming-gap`（L267） ／ `tp02-chain-cancel-total-remaining`（L277） ／ `P-34`（ボード） |
| `docs/design/04-notation-spec.md` | 3 | `numeric-aerial-vs-crouching-collision`（L329） ／ `intake-prompt-splits-composite-alias`（L335） ／ `modifier-flag-labels-triplicated-without-check`（L2201） |
| `docs/design/06-validation.md` | 3 | `duplicate-warning-lacks-link-to-existing-combo`（L476） ／ `val-range-code-not-numbered`（L1361） ／ `des006-valc13-patch-note-mismatch`（L2408） |
| `docs/handover/code-facts.md` | 3 | `code-facts-stale-17-percent`（L1612） ／ `code-facts-presets-note-stale`（L2810） ／ `code-facts-stale-after-m44-05`（L2922） |
| `docs/process/parallel-board.md` | 3 | `emphasis-flanking-violations`（L291） ／ `m27-03-review-checklist-not-created`（L1309） ／ `board-revision-history-version-collisions`（L1449） |
| `internal/service/validation/combo.go` | 3 | `duplicate-warning-lacks-link-to-existing-combo`（L476） ／ `val-range-code-not-numbered`（L1361） ／ `des006-valc13-patch-note-mismatch`（L2408） |
| `scripts` | 3 | `ci-count1-machine-check`（L624） ／ `e2e-build-step-lives-only-in-playwright-config`（L828） ／ `playbook-index-body-sync-unchecked`（L2874） |
| `scripts/generate-code-facts.sh` | 3 | `check-guard-cannot-see-partial-extraction`（L1103） ／ `code-facts-stale-17-percent`（L1612） ／ `code-facts-presets-note-stale`（L2810） |
| `web/src/features/combo/components/ComboEditor.ts` | 3 | `editor-plain-navigate-remaining`（L907） ／ `m24-refactoring-proposal-comment-cleanup`（L1157） ／ `combo-editor-val-c02-literal-scattered`（L1234） |
| `.claude/settings.json` | 2 | `discipline-to-hook-promotion`（L1729） ／ `messaging-bypasses-design-desk-guard`（L2693） |
| `.devcontainer/verify-env.sh` | 2 | `md-emphasis-baseline-renderer-version-dependent`（L1506） ／ `check-md-emphasis-is-not-portable`（L2430） |
| `docs/design/02-architecture.md` | 2 | `health-endpoint-has-no-app-identifier`（L1959） ／ `design-docs-contradict-settled-rulings`（L2773） |
| `docs/design/requirements.md` | 2 | `design-docs-contradict-settled-rulings`（L2773） ／ `P-20`（ボード） |
| `docs/design/testid-convention.md` | 2 | `getbyrole-name-is-substring-match-by-default`（L829） ／ `testid-convention-m42-03`（L2959） |
| `docs/handover/design-instruction-playbook.md` | 2 | `playbook-revision-history-gap`（L2556） ／ `playbook-index-body-sync-unchecked`（L2874） |
| `docs/handover/followup-backlog.md` | 2 | `followup-backlog-symbol-vs-slug`（L265） ／ `playbook-revision-history-gap`（L2556） |
| `docs/handover/playbook-common.md` | 2 | `playbook-common-12b1-model-allocation-stale`（L2875） ／ `playbook-retired-sections-still-referenced`（L2877） |
| `docs/handover/retrospective-digest-verify-and-report.md` | 2 | `e2e-measurement-env-not-representative`（L830） ／ `digest-e620-desk-side-phrase`（L2902） |
| `docs/instructions/templates/M{N}-{NN}-data.template.md` | 2 | `instruction-change-column-lacks-subject`（L282） ／ `data-template-dod-go-test-stale`（L2876） |
| `docs/process` | 2 | `process-review-cadence-undefined`（L1437） ／ `process-weight-observation`（L1728） |
| `docs/process/rules-dependency-policy.md` | 2 | `license-allowlist-missing-categories`（L625） ／ `deps-upstream-stale-5`（L626） |
| `internal/config/config.go` | 2 | `e2e-suite-rewrites-config-toml-comments`（L355） ／ `config-save-fsync-untested`（L794） |
| `internal/model/combo.go` | 2 | `check-enum-sync-misses-size-suffix`（L1249） ／ `sustained-hit-as-separate-combo`（L1253） |
| `internal/model/position.go` | 2 | `position-bands-duplicated-go-and-ts`（L1360） ／ `position-bands-duplicated-go-and-ts`（L2116） |
| `internal/service/comboio/export.go` | 2 | `csv-export-import-limit-asymmetry`（L1477） ／ `export-limit-comment-stale-in-code`（L2325） |
| `internal/service/comboio/types.go` | 2 | `zip-entry-name-constants-duplicated`（L992） ／ `csv-export-import-limit-asymmetry`（L1477） |
| `internal/service/config/service.go` | 2 | `e2e-suite-rewrites-config-toml-comments`（L355） ／ `preset-config-unsynchronized-read`（L1787） |
| `internal/service/setplay/service.go` | 2 | `setplay-parent-prefix-jump-order`（L3097） ／ `P-51`（ボード） |
| `scripts/check-doc-inventory.sh` | 2 | `check-doc-inventory-except-only-references`（L1107） ／ `repo-folder-structure-cleanup`（L1121） |
| `scripts/check-instruction-format.sh` | 2 | `doc-version-footer-drift`（L132） ／ `check-baseline-history-comments-stale`（L3169） |
| `web/e2e/m31-02-tag-field-drag.spec.ts` | 2 | `m31-02-tag-field-drag-e2e-flaky`（L1673） ／ `m31-02-tag-field-drag-flaky-in-full-run`（L2115） |
| `web/pnpm-lock.yaml` | 2 | `pnpm-audit-wait-frontend-deps`（L382） ／ `nwsapi-pin-removal-condition`（L1378） |
| `web/src/components/SearchableSelect.ts` | 2 | `searchable-select-aria-controls-points-to-dialog`（L811） ／ `tag-listbox-owned-element-is-generic`（L1238） |
| `web/src/constants/position.test.ts` | 2 | `position-bands-duplicated-go-and-ts`（L1360） ／ `position-bands-duplicated-go-and-ts`（L2116） |
| `web/src/constants/position.ts` | 2 | `position-bands-duplicated-go-and-ts`（L1360） ／ `position-bands-duplicated-go-and-ts`（L2116） |
| `web/src/pages/ComboImportPage.ts` | 2 | `co023-g15-not-fully-closed`（L994） ／ `combo-editor-val-c02-literal-scattered`（L1234） |

### 5.2 D-2 常設の検査の今の結果（`79ef198`）

`ls scripts/check-*.sh | wc -l` → 20 本。すべて引数なしで回した（`--write` 等の書き込みの引数は使っていない。回した後の `git status --short` は空）。

| 検査 | 終了コード | 所要 | 結果の要点 | ベースラインとの差 | 突き合わせた行 |
|---|---:|---:|---|---|---|
| `check-artifact-integrity.sh` | 0 | 6.8 s | 自己検査 24 件 ・ALLOW 除外 1 件 ・生成物 16 件すべて OK。「違反なし」 | — | — |
| `check-browser-storage-keys.sh` | 0 | 0.1 s | 台帳 13 件 ／ 本番コード 12 件。一致 | — | L350（失効）|
| `check-completion-report-md-emphasis.sh` | 0 | 0.0 s | CLI 4 本 ＋ テンプレート §7.4。違反なし | — | — |
| `check-derived-docs.sh` | 0 | 0.3 s | `code-facts.md` 陳腐化疑い（源泉の変化 306 ／ 1177 件・26%）／ `docs-map.md` 同（12 ／ 2166 件・1%）／ `retrospective-digest` 群 7 本が同（各 1 ／ 1 件）／ `custom-commands.md` 最新 | 情報提供型 | L1612 `code-facts-stale-17-percent` ・L2922 `code-facts-stale-after-m44-05` ・L2810 `code-facts-presets-note-stale`（生存）|
| `check-dist-readme.sh` | 0 | 0.0 s | `README.txt` 一致 ・アーカイブ名 3 件一致 | — | — |
| `check-doc-inventory.sh` | 0 | 0.4 s | 型に無いファイル 1 件＝`docs/progress/M48-08-alias-collisions-report.md` | 情報提供型 | 母集団の外の L3131 `m48-08-lessons-to-log` が同じ症状を記録（§7-4）|
| `check-doc-refs.sh` | 0 | 0.2 s | 対象 48 ファイル。dead reference なし | — | L2910 `doc-refs-check-skips-root-docs`（射程の行）|
| `check-enum-sync.sh` | 0 | 0.4 s | 列挙定数 49 件。生リテラル散在 29 件 | **+1（ベースライン 28）WARN** | L3151 `enum-sync-dash-forward-literals`（生存。`"dash_forward"` 3 ファイル）|
| `check-followup-backlog.sh` | 0 | 0.1 s | 状態判定対象 960 行＝開 542 ／ 解決済み 147 ／ 判定不能 271。読めない行 0 | 情報提供型 | L2739（A-4）|
| `check-import-order.sh` | 0 | 0.5 s | 98 ファイル（本番 14 ／ テスト 84） | 0（ベースライン 98）| L1235 ・L1672 ・L2921 ・L3098（失効）・L2540（生存。違反ファイルは残る）|
| `check-instruction-format.sh` | 0 | 0.8 s | 版数 36 件一致 ・禁則 0 ／ 0 ・チェックリスト 0 ／ 0（検査 31 件） | 0 | L978（失効）・L132（部分）|
| `check-manual-images.sh` | 0 | 0.0 s | 説明書 2 本 ・図の参照 29 件すべて実在 | — | — |
| `check-md-emphasis.sh` | 0 | 4.2 s | 対象 219 ファイル ・110 行 | 0（ベースライン 110）| L291 ・L1345 ・L1422 ・L1506 ・L1507 ・L2430 ・L3169 |
| `check-migration-license.sh` | 0 | 0.1 s | 層 A 4 本 ／ 層 B 5 本。違反なし | — | — |
| `check-progress-log-index.sh` | 0 | 1.9 s | 完了報告 160 件すべてが progress-log に現れる（ALLOW 17） | — | L2431（失効）・L1794（失効）|
| `check-public-snapshot.sh` | 0 | 0.1 s | 母数 3660 ／ 公開 3646 ／ 除外 14 | — | L1124（失効）|
| `check-release-archive.sh` | 2 | 0.0 s | `dist/release が在りません` | 回していない（前提の `make release-archives` を打っていない＝生成物を作らないため）| — |
| `check-release-extraneous.sh` | 2 | 0.0 s | 同上 | 同上 | — |
| `check-stop-discipline.sh` | 0 | 0.6 s | §J の全エントリが必須 5 フィールドを満たす | — | — |
| `check-third-party-attribution.sh` | 0 | 0.1 s | R1〜R9 すべて OK | — | — |

### 5.3 D-3 テストの今の結果

| テスト | 結果 | 所要 | 備考 |
|---|---|---:|---|
| `go test ./...`（1 回目） | 合格（`ok` 65 パッケージ ・テストファイルなし 11） | 73 s | 依存モジュールのダウンロードを含む（初回） |
| `go test -count=1 ./...`（2 回目） | 合格（失敗 0） | 27 s | キャッシュなし。Go 1.26.8 linux/amd64 |
| `cd web && pnpm test` | 合格（252 ファイル ／ 3315 件） | 106 s | Vitest の表示 Duration 103.99 s |
| E2E | 回していない | — | 指示書 §4-D-3 のとおり |

## 6. 軸の付け直しの候補

調査エージェントが「中身が内部品質 ・検査 ・テスト ・プロセス ・利用者向けでない文書でない」とした行 26 行。判定は付けてある（§3）。

| 行 | スラッグ | 出所 | 一次分け主軸 | 判定 | 付け直しの候補（中身の軸） |
|---|---|---|---|---|---|
| 267 | `fastest-unreachable-c-type-naming-gap` | A-1 | Q | 生存 | D |
| 277 | `tp02-chain-cancel-total-remaining` | A-1 | Q | 生存 | D |
| 329 | `numeric-aerial-vs-crouching-collision` | A-1 | Q | 生存 | D |
| 335 | `intake-prompt-splits-composite-alias` | A-1 | W | 生存 | D（取込データの中身） |
| 382 | `pnpm-audit-wait-frontend-deps` | A-1 | Q | 部分 | R |
| 476 | `duplicate-warning-lacks-link-to-existing-combo` | A-1 | W | 生存 | U |
| 564 | `materialize-origin-lost-on-put` | A-1 | Q | 生存 | D |
| 811 | `searchable-select-aria-controls-points-to-dialog` | A-1 | W | 生存 | U（a11y） |
| 907 | `editor-plain-navigate-remaining` | A-1 | Q | 生存 | U |
| 970 | `setup-trash-restore-bypasses-leave-guard` | A-1 | Q | 生存 | U |
| 995 | `window-confirm-in-gamepad-calibration` | A-1 | W | 生存 | U |
| 1098 | `main-lacks-graceful-shutdown` | A-1 | Q | 部分 | R |
| 1190 | `wall-jump-through-has-no-rationale` | A-1 | Q | 生存 | D |
| 1238 | `tag-listbox-owned-element-is-generic` | A-1 | Q | 生存 | U |
| 1253 | `sustained-hit-as-separate-combo` | A-1 | Q | 部分 | U |
| 1275 | `agpl-section13-not-in-strategy-outline` | A-1 | Q | 失効 | R |
| 1348 | `spdx-tag-in-prose-may-be-picked-up-by-reuse-lint` | A-1 | Q | 確認不能 | R |
| 1477 | `csv-export-import-limit-asymmetry` | A-1 | Q | 部分 | D |
| 1909 | `legal-decision-docs-have-no-decision-date` | A-1 | W | 生存 | R（法務・公開） |
| 1999 | `setup-only-flag-granularity-splits-special-families` | A-1 | Q | 生存 | D（フラグ付与の粒度） |
| 2991 | `recipe-get-bumps-updated-at` | A-2 | - | 生存 | D |
| 3047 | `startup-cause-other-details-stale` | A-2 | - | 生存 | U |
| 3097 | `setplay-parent-prefix-jump-order` | A-2 | - | 生存 | U |
| ボード §4 | `P-20` | A-3 | - | 部分 | R |
| ボード §4 | `P-34` | A-3 | - | 部分 | D |
| ボード §4 | `P-51` | A-3 | - | 生存 | D |

- A-1 の外で中身が内部品質の行は、§1.1 の A-2 ・A-2 境界として拾った 31 行がそれに当たる。一次分けの対象 765 行のうち主軸が Q ・W 以外の行は、本調査では読んでいない。

## 7. 想定外の発見 ・矛盾の事実

### 7-1 状態欄と実物の食い違い（要点。全件は 7-5）

- 実物は直っている（または決着している）のに、状態欄が「未着手」「承認済み」等のまま残る行＝L110 ・L111 ・L118 ・L127 ・L129 ・L217 ・L262 ・L264 ・L304 ・L357 ・L553 ・L565 ・L910 ・L1099 ・L1124 ・L1275 ・L1306 ・L1398 ・L1438 ・L1783 ・L2292 ・L2431 ・L2703 ほか（§3 の失効行の根拠）。
- 1 つの状態セルに正反対の状態語が並ぶ行＝L2273 ・L2295（「【2026-09-29 `M48` クローズ】直した」の直後に「★未着手」）。
- ボード §4 の `P-10`（`M47-04` で安全飛びの値の形が決まった）・`P-23`（`M47-05` の `dedupeByRecipe` で型 B を実装）・`P-20`（`M43-01` で `SUPPORT.md` にメールの窓口）の 3 行は、実装の後も状態が更新されていない。
- L304 は L213 ・L214 と同じ `D-570` の束ねで閉じられたが、解消の注記は L213 ・L214 にだけ付いている。

### 7-2 同じ論点が複数の行に分かれている組

| 組 | 行 |
|---|---|
| タグ欄のドラッグの E2E の flaky | L1673 ・L2115 ・L3003（＋ A-1 外の L1747 ・L2163）|
| 位置の帯の Go と TS の二重持ち | L1360 ・L2116 |
| `m24-12` の編集画面の再構築 spec (3) | L1306 ・L1398（＋ A-1 外の L1229 ・L1230）|
| ゴミ箱からの復元が離脱確認を素通りする | L907 ・L970（ファイルが違う）|
| import 順のベースライン | L1235 ・L1672 ・L2921 ・L3098 |
| md-emphasis のベースライン ・誤検知 | L291 ・L354 ・L1345 ・L1422 ・L1506 ・L1507 ・L2430 ・L3169 |
| 修飾のラベルの三重持ち | L2201 ・L2198（A-1 外）|
| `POST /api/combos` の 500 | L349 ・L595（A-1 外。M41 で失効）|
| 親が複数の技の前置 | L3097 ・L279 `notation-expansion-multiple-parents`（A-1 外）|

### 7-3 指示書 ・台帳の前提と違ったこと

- 指示書 §1.1 の「主軸 Q が 158 行、W が 18 行」は付録 A の実数と一致した。付録 A の 176 行は HEAD でもすべて台帳に在った（アーカイブへ退避された行は 0）。
- L978 ・`scripts/check-instruction-format.sh:153` のコメントは「対象指示書欄を持たないチェックリストが 13 件」と書くが、検査の対象（`docs/instructions/reviews/` 直下 31 件）での実測は 0 件、アーカイブ側に 33 件。
- L1422 の本文は md-emphasis の床を 247 と書くが、HEAD の床は 110。
- L2810 の古い注記は `scripts/generate-code-facts.sh:264` に直書きされており、`code-facts.md` を再生成しても残る。
- `.github/workflows/pr-checks.yml:197` のコメントは `Makefile:63` を指すが、HEAD の `test-go:` は `Makefile:130`。
- L1098 等の本文は `cmd/combomgr/main.go` を名指しするが、実物は `cmd/tacpendium/`（`M28-01` の改名）。
- `docs/design/03-data-model.md:8` のステータス行の途中に、2 つ目の `| ステータス |` が埋まっている。
- `M41-RESEARCH-01` が根拠に引いたパスのうち、HEAD で動いているもの＝`docs/instructions/M24-overview.md` → `docs/instructions/phase3/`、`retrospective-digest.md:309` の E-285 → `retrospective-digest-verify-and-report.md:47`、`public-release-runbook.md:217` → 228 行目。
- 調査環境の制約＝このクローンは浅い（`git blame` が境界コミットを返し、L350 ・L1050 ・L2431 ・L2867 の変更時期は特定できなかった）。`reuse` コマンドが無い（L1348 は確認不能）。

### 7-4 検査の出力で母集団の行に当たらなかったもの

- `check-doc-inventory.sh` の「型に無いファイル 1 件」＝`docs/progress/M48-08-alias-collisions-report.md`。この症状を名指しする行は本調査の母集団の中には無い。台帳の全文を `M48-08-alias-collisions-report` で grep すると 2 行が当たり、L3127 `m48-08-alias-collision-review`（割付 `M43`）は出典として、L3131 `m48-08-lessons-to-log`（割付＝設計卓・教訓のバッチ反映。§1.1 で A-2 から外した種類）は「型に無いと出す＝情報提供のみ」として記録している。

### 7-5 調査エージェントの記録（束ごと。そのまま載せる）

#### 束 1

- 台帳の状態欄が実物と食い違う（実物は解消済み・状態欄は未着手／承認済みのまま・解消注記なし）：L110 `M14-f`・L111 `M14-g`・L118 `M14-CHANGE`・L127 `fe-e2e-throwaway-db`・L129 `NFR406-phase-change`・L217 `G-9`・L262 `fk-enforcement-per-connection`・L264 `custom-states-head-terminus`・L304 `e2e-flaky-isolation`。
- L304 は L213/L214 と同じ D-570 束ね行で閉じられているが、L213/L214 には 2026-09-23 の解消注記があり L304 には無い（状態欄は「未着手・優先度「中」」＋ M24-09c 割付のまま）。
- L118 の「MIT 確定」は CHANGE-157（2026-09-06）で三層構成（層 A＝AGPL-3.0-or-later）に置き換わっている。`LICENSE` 先頭は AGPL。
- L118 が参照する `M14-h` 行は現行台帳に無く `docs/handover/archive/followup-backlog-M40.md` にある。一方 `followup-backlog.md:629` は「`M14-h` へ統合（§C。上で追記済み）」と現行台帳を指す書き方のまま（同行自体は D-926 で解決済み）。
- `docs/design/03-data-model.md:8`（ステータス行）の中に 2 つ目の `| ステータス |` が行の途中に埋まっている（「…以下は前版の記述： | ステータス | 第64版…」（引用の強調記号は外した））。
- L132：裁定 D-115（archive `parallel-board-rulings-M20.md:203`）は「末尾署名行から版を落とす」だが、`check-instruction-format.sh` は署名行の版と冒頭を照合する方式で、overview を対象外にしている。
- L262 の追記 2 件（busy_timeout の統合・SetMaxOpenConns 時の自己デッドロック）のうち後者は `SetMaxOpenConns` を採らなかったため顕在化していないが、Tx 内から `MoveAdapter` を呼ぶ構造自体は残っている（`internal/service/combo/deps_adapter.go`）。

#### 束 2

- L357 `e2e-flaky-m18-03c-drainage` は、束ね行 `e2e-flake-seven-records-have-no-bundle-target` が D-570 で「9 件をすべて閉じる」としてアーカイブ（`followup-backlog-M40.md:142`）へ移ったのに、現行台帳では「未着手」のまま残る。同じ束ね行は L349 `e2e-flaky-combo-post-500` を「未解消のまま残る 2 件」の 1 つとしており、L349 の状態欄はそれと合っている。
- L349 と L595 `e2e-post-combos-500-under-parallel` は同じ論点（`POST /api/combos` の 500）。L595 は M41 で失効判定済み。
- L500 は、アーカイブ済み `playwright-narrow-run-env-trap`（D-606 で解消、`followup-backlog-M40.md:177`）と同じ論点。
- L350 の原因記述（「二重引用符の中にバックティック」）は HEAD では単一引用符になっている。浅いクローンのため変更コミットは特定できなかった（`git log -S` はヒットせず、blame は境界 `7e3a925`）。
- L383／L550 の「未インストール」はどちらも HEAD の環境では当たらない（`/root/.local/bin/govulncheck`）。残る egress の件は §J L1788 と重なる。
- L424 は `CLAUDE.md` §4 を指すが、規約の正本は `AGENTS.md` に移った（`CLAUDE.md` は `@AGENTS.md` のみ）。担当欄の「★`CLAUDE.md` は開発者のルールファイル」の前提も変わっている。
- L476 と L477：状態欄は `DuplicateWarning` を E2E で見ていないとしている。HEAD では `interference-probe.ts` が API 経由で本登録の VAL-C02 を踏みうるが、画面での主張はやはり 0 件。
- L382 の関連行 L1277 `react-router-dom-v6-unpatched-advisory` は、HEAD の `6.30.6` なら当該 GHSA-jjmj の範囲（`<=6.30.4`）から外れる（M26-01 報告 :249 の範囲による。`pnpm audit` は未実行）。

#### 束 3

- 910: 台帳の状態欄は「未着手」だが、`M38-01` が数値欄の ↑↓ を順送りへ回した（`web/src/features/combo/useFieldSequence.ts:46-65`）。台帳の行本文「数値欄だけ ↓ が値の増減である」は HEAD の実装と食い違う。
- 978: 台帳・`scripts/check-instruction-format.sh:153` は「対象指示書欄を持たないチェックリストが 13 件」と書くが、HEAD の実測は検査対象の `docs/instructions/reviews/` で 0 件、アーカイブ側で 33 件（`phase1/reviews` 16・`phase3/reviews` 17）。スクリプトのコメントは更新されていない。
- 622: `.github/workflows/pr-checks.yml:197` のコメントは `Makefile:63` を指すが、HEAD の `test-go:` は `Makefile:130`。
- 579: M41 の証拠パス `docs/instructions/M24-overview.md` は HEAD に無く、実体は `docs/instructions/phase3/M24-overview.md`。
- 829: M41 の証拠 `docs/handover/retrospective-digest.md:309` の E-285 は、HEAD では分冊 `docs/handover/retrospective-digest-verify-and-report.md:47` にある。
- 629: HEAD の `README.md` は Go の要求版数を書いていない（M41 が引いた `README.md:19` の Go 版記述は消えている。直近の変更は `70df4f5` / `f6375bc` / `a8d3b0d`＝M43-01/02）。
- 907 と 970 は同じ論点（コンボ編集 `ComboEditor.tsx` とセットプレイ編集 `SetupEditorPage.tsx` の `handleTrashRestore` が素の `navigate()`）の別ファイル版で、行が 2 本に分かれている。907 は加えて `handleConflictGoToList` を含む。
- 622 と 624 は同じ資産（`Makefile`・`pr-checks.yml`）を扱い、台帳も「1 本で見るのが自然」と書いている。
- 713: `internal/repository/tag/repository.go:204-205` の godoc は「揃えることは M23-10 の射程外」と書き、`architecture-patterns.md:672` の「揃えない（D-535）」を参照していない。

#### 束 4

- 1000：主張は「チェックリスト雛形 §0.4 が `<ID>-review-report.md`」だが、雛形は `git log -S` で見る限り一度もその文字列を持っていない。食い違いがあったのは個別のチェックリスト（`docs/instructions/phase3/reviews/M24-09d-review-checklist.md:47`）である。
- 1047：code-facts は解消済みだが、削除された const 名がテストに残っている。`web/src/features/user/UserManagement.rename.test.tsx:95` のコメントに `USERS_KEY`、`web/src/App.test.tsx:11` と `web/src/pages/ComparePage.character.test.tsx:12` に `CONFIG_KEY` という名のキーがある（モック内の名前かは未確認）。
- 1050：コミット `9b02464` はこのクローンで `git show` が「unknown revision」を返し、引けなかった。
- 1098 ／ 1140 ／ 同族行：行の本文はまだ `cmd/combomgr/main.go` を名指ししているが、実物は `cmd/tacpendium/` へ移っている（M28-01 のリネーム）。
- 1099：前提の「A5 リネームのサブが起きたら」はすでに成立・完了しているが、状態欄は「未着手」のまま。
- 1124：D-850（2026-09-12）で決着済みなのに、割付セルは「★開発者の判断（P-47・DeepResearch 実施中）」、状態セルは「未着手」のまま。行の中の D-804 注記「決着を書いたら割付・状態セルも直す」自身が守られていない。M41 の「軸B：矛盾」と同じ事実である。
- 1253：状態欄は「未着手」だが、M37-07（starter_meaty）が一部を実装している。台帳のこの行を M37-07 が参照した記録は `grep -rln "SM-116" docs` で見つからなかった（ヒットは CHANGE-151・M27 系・M37-07 指示書 :125 の連絡事項・progress-log など）。
- 1101 と 1104：行 1101 は「1104 と束ねてよい」と書いているが、1104 は解消済みで 1101 は開いたまま。
- 1217：M41 の先行判定（失効）と同じ。ただし `field-requirement.ts` は今も未掲載で、code-facts の射程外として残っている。

#### 束 5

- 1275: 台帳の状態欄は「残るのは開発者が骨子へ 1 節足すこと」（2026-09-10 `D-805`）のままである。実物の骨子には節が既にあり、骨子自身は「2026-09-04 に追記した（`D-701`）」と書いている（`docs/legal/combmgr-license-strategy-outline.md:55`）。行が指すパス `docs/human-notes/future-notes/…` は存在せず、`docs/legal/` へ移っている（`REUSE.toml:68` の注記＝2026-09-23 移設）。
- 1306 と 1398 は同じ spec・同じテスト (3) の同じ事象であり、重複行である。さらに 1229（`home-to-combos-forward-navigation-after-back`）と 1230（`m24-12-editor-rebuild-spec-3-fails`）も同じ論点を持つ。4 行とも台帳の状態欄は「未着手」のままだが、`M30-01` の設計伝達レポート §4-5 は「対応済み・登録不要」としている。1229 が主張する「アプリの前進遷移」は、`App.tsx` の PC 幅リダイレクト（`/`→`/combos`）で説明がついている（同レポート:250）。
- 1309: 台帳の状態欄は「未着手」だが、`D-734` の是正後にも `M34-01` がチェックリストなしでレビューまで完了している（3 本目）。
- 1438: 台帳の状態欄は「未着手」だが、`dependency-pin-ops.md` §3.2（`D-767`・2026-09-07）で方針は文書化済みである。
- 1422: 台帳の本文は床を 247 と書いているが、HEAD の床は 110 である（2026-09-23 `D-949` で 246→149、その後 110）。
- 1673 と同じ論点の行 `e2e-m31-02-tag-field-drag-flaky` が `followup-backlog.md:3003` にもあり、重複している（M48-06 の完了報告 §448 が新規行として出したもの）。
- 1730: 行はファイルの移設先を `docs/handover/phase3/` と書いているが、実際の移設先は `docs/handover/phase4/` である。
- 1612: 17% は一度解消した（2026-09-22 再生成）が、HEAD では 26% へ再び増えている。構造（生成は非武装セッションか開発者の手番でしかできない）は変わっていない。
- 1348: `REUSE.toml:50-51` の `path = "**"`・`precedence = "override"` はリポジトリ全体を覆っている。推測：REUSE 仕様 3.x の override では、ファイル内のタグは読まれない。したがって地の文のコロン形は拾われない可能性が高いが、`reuse lint` で確かめてはいない。

#### 束 6

- 1783: 状態欄は `未着手`（2026-08-11）のままだが、`workers: 1` の設定・実測（M24-09c）と nightly CI の E2E（M24-09d / D-594）が既に在る。(b)「`retries: 1` を維持するか」は nightly のコメント（nightly-crossbuild.yml:152）で「そのまま使う」と書かれているが、本行に対する裁定としての記録は見当たらない。
- 1965: M41 が引いた `public-release-runbook.md:217` は HEAD では 228 行目へ移っている（内容は同じ）。
- 2034: 状態欄は「`M32-overview` 1.3.0」と書くが、実物の版履歴では B3 の是正は **1.4.0**（2026-09-12・D-847）、1.3.0 は 2026-09-06 の 2 サブ起票である（M32-overview.md:6）。
- 2115: 同じ論点の行が 4 本ある——1747（原行）・2115・2163（既存行の更新）・3003（`e2e-m31-02-tag-field-drag-flaky`、M48-06 完了報告 :448 が新規行として提案したもの）。
- 2116: 1360 の原行（`position-bands-duplicated-go-and-ts`）の「既存行の更新」であり、同じ論点が 2 行ある。
- 2201: 論点 (a) は 2198 `des004-flag-label-doc-sync-unchecked` と同じ面（行自身がそう書いている）。
- 2239: M25〜M40 は要約済みだが、`docs/progress/` に在る M41〜M44・M46〜M48 の分は progress-summary に節が無い（最後の節は §43 M40）。
- 2244: 行は「製造 CLI 4 本」と書くが、`FULL-TEST-RUN-EXIT-CODE` を持つコマンドは `implement_plan` / `implement_plan_full` / `incorporate_plan` の 3 本（`_wt` 版は 15〜16 行のラッパー）。4 本目は見つけていない。
- 2273 / 2295: 状態欄の先頭に「【2026-09-29 M48 クローズ】直した」とある直後に「★未着手」が残り、1 つのセルに正反対の状態語が並んでいる。
- 2292: 担当欄は「`CHANGE-210` で解消済み」だが、状態欄は「★未着手」のまま。
- 1781: 行は「記入例・削除しないこと」のテンプレートであり、課題行ではない（「失効」は解くべき課題が無いという意味。行を消してよいという意味ではない）。

#### 束 7

- 2431: 台帳の状態欄は「未着手」だが、索引見出しは `docs/progress/phase3/progress-log-phase3.md:842` に在り、検査の照合式で当たる（`git blame` は shallow の境界コミット 8695bab を返し、追加時期は不明）。
- 2703: 台帳の状態欄は「未着手」だが、対象ファイルは `docs/progress/phase4/` へ移っており、直下のみを見る検査の対象から外れている。
- 2556: 台帳の状態欄は「未着手」だが、閉じ方の片方（欠けの明記）は `design-instruction-playbook.md:90` に M46-03 が書いている。
- 2867: 行の前提「ステップ一覧に testid が無い」は、コンボ側（RecipeBuilder.tsx:458 `recipe-step-list`）については HEAD と合わない。M44-04 設計伝達レポート（docs/handover/design-reports/20260923-m44-04-design-exceptions.md:160）も「testid が無い」と書く。`git blame` は境界コミットのため付与時期は不明。
- 2518: 行は「参照の張り替え先＝registry 226 行／DES-001 §5.1」と書くが、HEAD の registry・DES-001 は通知書ファイルを参照しておらず、存在しないファイルを指す現役箇所は M40-01 指示書 :271（歴史記録扱い）だけである。チェックリスト E-3 は `CHANGE-226` の番号のみで、ファイルパスは書いていない。
- 2810: 古い注記は生成スクリプト `scripts/generate-code-facts.sh:264` に直書きされているため、`regen_code_facts` を再実行しても残る（行の「次の実行で直る」案は成り立たない）。
- 2773 の (1)（DES-002 のゲージ必須）と 2410（VAL-C15 4 欄→2 欄の覆り）は同じ裁定（CHANGE-216）が起点。2773 の (4)（§6.3 スナップショット）は M42 で as-built 化済み。
- 2408 と 2773 (2) はどちらも PATCH 経路の設計書記述と実装のずれだが、対象は別（VAL-C13 の実行有無 ／ 基準の前進の非対称）。
- 2858 と 2859 は状態欄どうしで連動（2859 は「2858 の残りと同じ手番」と書く）。
- 2843: 製造 Skill は `WORK-MAP` の文字列を持たないが、`.claude/commands` を直接読む作り（SKILL.md:23,28）のため写しは要らない構造である。

#### 束 8

- **ボード §4 の 3 行が実装の後も更新されていない**：`P-10`（`M47-04` で安全飛びの値の形が決まった）・`P-23`（`M47-05` で型 B を実装、followup 288 は閉じた）・`P-20`（`M43-01` でメールの窓口が `SUPPORT.md` に入った）。`docs/handover/phase3/M19-DESIGN-02-suggestion-logic.md:93` の未決 (a)「セーフジャンプ定数のデータ形」も未改訂（アーカイブ文書）。
- **P-10 の中身の違い**：M19-DESIGN-02 §9 は「キャラ×ジャンプ変種ごとの定数」と「第 2 受理規則（エンジンの完全一致探索）」を予約していた。実装は「キャラごとに 3 値」で、計算は「繋ぎだけ」モードを remain＝その値で呼ぶだけ（`safeJump.ts:7-10`、`service.go:66`）。キャラ固有のジャンプ（強化ジャンプ等）は開発者の決定で扱わない（`000010` の注記・M47-04 指示書 §9.4-3）。
- **2921 と 3098 は同じベースラインの論点**。HEAD では 98/98 で両行の前提（97 で下げる ／ 99 で赤）がどちらも成り立たない。3098 が名指しした 3 本は今も違反のまま、別の 1 件が減って釣り合っている。
- **3097 は既存の followup `notation-expansion-multiple-parents`（279 行）と同じコード**（`service.go:1036` の注記がその followup を名指し）。
- **3151 の散在 29 は `M43-02` の報告でも観測済み**（状態欄に記載）＝同じ件の再観測で、別行は無い。
- **2991 は combos だけでなく setups にも同型の非対称**がある（`internal/repository/setup/repository.go:663` 非 tx 版は `updated_at` を書き、`:673` tx 版は書かない）。行の主張は combos だけ。
- **P-34 のテスト注記（`generate_m2006_test.go:84-92`）と D-367 の食い違い**は M41 の報告 §想定外 5 と同じで、HEAD でも解消していない。
- **3003 は `M47-05`（2026-09-28）の着手時にも 1 flaky**（「下へ」）が記録されている＝`M48-06` の 3 回の観測の後にも起きている。


## 8. 要決定事項

1. A-2 境界の 12 行（割付欄が「未割付」「改善レーン」「`M45`」「次に〜を触るサブ」の外）を `M45` の母集団に含めるか。
2. 失効 72 行（うち状態欄が開いたまま残る行、§7-1）の台帳 ・ボードの状態を、誰がどの手番で更新するか（`followup-backlog.md` とボードは本調査では変更していない）。
3. 同じ論点が複数の行に分かれている組（§7-2）を、行のまま残すか、1 行へ寄せるか。
4. 軸の付け直しの候補 26 行（§6）を `M45` に残すか、他の MS ・候補へ送るか。
5. 確認不能の 4 行（L1348＝`reuse lint` が要る ／ L1811 ・L1812＝Codex の実起動かフック入力のスキーマが要る ／ L3003＝E2E の反復実行が要る）を確かめる手段を用意するか。
6. `check-enum-sync.sh` のベースライン超過（29 ／ 28）を、L3151 の処遇と一緒に扱うか。
7. `check-release-archive.sh` ・`check-release-extraneous.sh` は `dist/release/` が無く結果が取れていない。`M45` の材料として取り直すか。
8. `M41-RESEARCH-01` と判定が分かれた L422（裁定による失効か、コードの事実での生存か）の数え方。

## 付録 A. 調査エージェントが打った代表的なコマンド

#### 束 1

- `sed -n '<行>p' docs/handover/followup-backlog.md`（27 行）
- `grep -n "drive_available_at_start\|drive_gauge_consumed" migrations/*.up.sql docs/design/03-data-model.md`
- `grep -rn -i "rush" web/e2e/m12-06-*.spec.ts`；`grep -rln "rush_variant\|rush_" web/e2e`
- `grep -n "FR704\|NFR406" docs/design/requirements.md`；`grep -n -i "tauri\|rust" docs/design/01-tech-stack.md`
- `grep -n "_pragma\|SetMaxOpenConns" internal/infra/db/*.go` と `grep -rn SetMaxOpenConns --include=*.go .`
- `grep -rn "CustomStatesSeedDown" --include=*.go .`；`git log -S "CustomStatesSeedDownRollback" -- '*.go'`
- python3 で `character_data/*.csv` を集計（aerial 系の is_aerial／fastest_unreachable、chain_cancel_total の充足と m_bison shadow_rise）
- `bash scripts/check-md-emphasis.sh`（全体・`docs/design/03-data-model.md` 指定）※read-only 検査。`git status --short` で変更なしを確認
- バージョン行の文字数集計（`grep -n -m1 "^| バージョン"` → `wc -m`、docs 全体の 1500 文字超）
- `sed -n 35,52p internal/api/setup/handler.go`；`grep -rn "ErrInvalidResultValue\|setupResultError" internal`

#### 束 2

- `for l in …; do sed -n "${l}p" docs/handover/followup-backlog.md; done`
- `grep -n "合成\|DR\|複数行\|> " web/src/features/intake/prompt.ts`
- `bash -n scripts/check-browser-storage-keys.sh; sed -n 105,120p …`
- `grep -nE "^  (nanoid\|postcss\|react-router\|react-router-dom)@" web/pnpm-lock.yaml`
- `grep -n "attackDownRef.current.add\|followUpDownRef.current.add\|isAnyModalOpen()" web/src/features/physical-input/PhysicalInputProvider.tsx`
- `grep -n "MaterializedFromComboID" internal/service/combo/*.go internal/repository/combo/*.go`
- `grep -n "Update(" internal/service/config/service_test.go`
- `grep -n "^func Test" internal/aliasindex/*_test.go internal/repository/combo/hard_delete_children_test.go`
- `hostname -I; which govulncheck sqlite3; python3 -c "import markdown_it"`
- `sed -n 142p docs/handover/archive/followup-backlog-M40.md; grep -n "workers" web/playwright.config.ts`

#### 束 3

- `sed -n '<行>p' docs/handover/followup-backlog.md`（25 行分）
- `grep -n -A2 "^test-go" Makefile` ／ `grep -rn "count=1" Makefile .claude/hooks scripts .github/workflows AGENTS.md CLAUDE.md`
- `grep -n "0BSD\|CC-BY-4.0\|Zlib" docs/process/rules-dependency-policy.md AGENTS.md` ／ `grep -n "lumberjack\|pkg/browser" go.mod`
- `grep -n "未定\|^## ライセンス\|1\.26" README.md`
- `grep -n "aria-controls\|role: \"dialog\"" node_modules/.pnpm/@radix-ui+react-popover@1.1.23*/…/dist/index.mjs`
- `grep -n "retries\|pnpm build\|command" web/playwright.config.ts` ／ `grep -rln "webServer\|pnpm build" scripts .claude/hooks`
- `sed -n 40,65p web/src/features/combo/useFieldSequence.ts`
- `grep -rn "DuplicateAdapter" cmd internal --include=*.go`
- `for d in docs/instructions/*/reviews …; do grep -q '^| *対象指示書 *|' …` （欄欠落の計数）
- `grep -rn '"combos.csv"\|"setups.csv"' internal --include=*.go`

#### 束 4

- `sed -n '<行>p' docs/handover/followup-backlog.md`（27 行ぶん）
- `grep -rn "window.confirm" web/src`
- `git log -S "review-report" -- docs/instructions/templates/` ／ `grep -rln -- "-review-report\.md" docs/instructions`
- `grep -n "487\|607" docs/progress/phase3/M24-RESEARCH-01-report.md`
- `grep -rnow "AUTH_STATUS_KEY\|CONFIG_KEY\|USERS_KEY\|…" docs/design docs/handover/code-facts.md web/src`
- `grep -rn "os/signal\|signal.Notify\|NotifyContext\|os.Interrupt\|SIGINT" --include=*.go .` ／ `sed -n 140,200p cmd/tacpendium/tray.go`
- `sed -n 728,746p scripts/generate-code-facts.sh` ／ `grep -n "cleanup-report-20260627\|transport-audit" scripts/check-doc-inventory.sh`
- `find / -iname "*refactoringproposal*"` ／ `grep -rn "wall_jump" docs/design migrations`
- `bash scripts/check-import-order.sh`（読み取りのみの検査）／ `grep -rn '"VAL-C02"' web/src`
- `grep -n "OpponentSize\|meaty" internal/model/combo.go` ／ `grep -n -i devcontainer scripts/public-snapshot-manifest.txt`

#### 束 5

- `sed -n '<行>p' docs/handover/followup-backlog.md`（26 行と 1229-1230・1513-1535・3003）
- `git ls-files | grep license-strategy` ／ `grep -n "§13" docs/legal/combmgr-license-strategy-outline.md`
- `find docs/progress -regextype posix-extended -regex '.*/M[0-9]+-[0-9]+[a-z]?-report\.md'`
- `sed -n 25,60p web/e2e/m24-12-editor-rebuild.spec.ts` ／ `grep -n m24-12 docs/handover/design-reports/phase4/20260908-m30-01-design-exceptions.md`
- M29〜M48 の指示書 ID ごとの `git ls-files | grep "/$id-review-checklist.md"` のループ
- `bash scripts/check-md-emphasis.sh`（現在 110 / 110）・`python3 -c 'import markdown_it; print(markdown_it.__version__)'`（4.2.0）
- `bash scripts/check-import-order.sh`（98 / 98）・`bash scripts/check-derived-docs.sh`（code-facts 26%）・`bash scripts/check-doc-inventory.sh`（autonomy 0 件）。実行後の `git status --short` は空
- `grep -rn "VAL-RANGE\|VAL-C16" internal web/src` ／ `grep -n "PositionBands\|POSITION_BANDS"`
- `sed -n 15,95p internal/service/comboio/export.go` ／ `grep -n getFn internal/api/combo/handler_test.go`
- `grep -rn -i shellcheck .devcontainer .github Makefile` ／ `.claude/settings.json` の hooks を python で列挙

#### 束 6

- `sed -n '<行>p' docs/handover/followup-backlog.md`（27 行ぶん）
- `grep -nE "workers|retries|reporter" web/playwright.config.ts` ／ `grep -n e2e .github/workflows/*.yml`
- `sed -n 415,430p cmd/tacpendium/main.go` ／ `grep -n "\*s.cfg = \|s.mu" internal/service/config/service.go`
- `grep -n "grep\|見出し" scripts/check-progress-log-index.sh`
- `grep -noE "20[0-9]{2}…|判断日|決定日|作成日" docs/legal/*`
- `grep -rn "HideWindow" --include=*.go .` ／ `sed -n 1,40p internal/api/health/handler.go`
- `grep -rln "47331\|ポート転送\|dev サーバを止めて\|mode = \"xxxx\"" docs .claude --include=*.md`
- `grep -rn "DuplicateCheckFields" --include=*.go .` ／ `grep -n "rev-parse\|merge-base\|未取込\|origin" scripts/generate-docs-map.sh`
- `grep -n "tag-field-drag" docs/progress/M48-06-completion-report.md` ／ `grep -c エクスポート web/src/locales/ja.json`
- `grep -ln "E-593\|E-594" docs/handover/retrospective-digest*.md` ／ `sed -n 165,230p docs/handover/playbook-change-and-design-docs.md | grep …`

#### 束 7

- `for l in ...; do sed -n "${l}p" docs/handover/followup-backlog.md; done`
- `sed -n 75,90p internal/service/comboio/export.go` ／ `grep -n 上限 docs/change-notes/phase4/CHANGE-211-notification.md`
- `grep -rn "ValidateMetadataRanges／validateC13DriveDamageRange" internal` ／ `sed -n 720,735p internal/service/combo/service.go`
- `grep -niE "^#{2,6} +\**m19-04\**([:：（(]| |$)" docs/progress/progress-log.md docs/progress/phase*/progress-log-phase*.md`
- `grep -rn "CHANGE-22[5-8]-notification" docs` ／ `ls docs/change-notes/*/CHANGE-22[5-8]*`
- `grep -n "maxdepth" scripts/check-doc-inventory.sh` ／ `ls docs/progress/*/M26-04*`
- `grep -n "matcher" .claude/settings.json` ／ `grep -n "status|" .claude/hooks/design-desk-guard.sh`
- `grep -rn "UpsertByCode" --include=*.go . | grep -v _test.go`
- `grep -rn "recipe-step-list" web/src web/e2e` ／ `grep -rln "ol > li" web/e2e`
- `grep -rln "WORK-MAP" scripts .claude/hooks .github` ／ `grep -n "go test／-tags" .github/workflows/*.yml`

#### 束 8

- `sed -n '<行>p' docs/handover/followup-backlog.md`（束の 20 行）／ `awk 'NR>=1280 && NR<=1420 && /P-5[01]/' docs/process/parallel-board.md`
- `grep -n "model-allocation" docs/handover/playbook-common.md` ／ `grep -n "go test ./\.\.\.\|test-go-debug" docs/instructions/templates/*.md`
- `bash scripts/check-import-order.sh` ／ `--list`（読み取りのみ・一時ファイルは mktemp）
- `bash scripts/check-enum-sync.sh`
- `grep -n "for f in" scripts/collect-doc-refs.sh` ／ `ls *.md`
- `grep -n "CharacterInfoBar\|PageTitle\|nav-current" docs/handover/code-facts.md`
- `sed -n 1025,1060p internal/service/setplay/service.go` ／ `git show --stat 2f40c67`
- `grep -rln "safe_\?jump\|安全飛び" internal web/src migrations docs/design`
- `grep -n "誤り\|手入力" SUPPORT.md README.md ...` ／ `git log -S"フレームデータの誤りの指摘" -- SUPPORT.md`
- `grep -n "BASELINE[A-Z_]*=" scripts/check-instruction-format.sh scripts/check-md-emphasis.sh`


---

*以上。配置 `docs/progress/M45-RESEARCH-01-report.md`。M45-RESEARCH-01 指示書 v1.0.0 の §5 の様式による。*
