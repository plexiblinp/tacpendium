# 設計伝達レポート（例外レポート）: M43-17 SF6 の 2026-12-17 のバランス調整の反映

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-12-19（実装直後のセッション内で作成） |
| 指示書 | `docs/instructions/M43-17-sf6-1217-balance-apply.md` |
| 実装コミット | ブランチ `claude/quirky-brown-a5cx4p`（起点 `271683e`）。push 済み |
| 関連 | 完了報告 `docs/progress/M43-17-completion-report.md` ／ レビュー `docs/progress/m43-17-review.md` |
| レビューの集計 | 高 2 ／ 中 3 ／ 低 6 ＝ 全 11 件・採用 11 ／ 不採用 0・「高」の不採用 0 件・再レビュー往復 0 回（上限 2） |

本書は ①製造が独自に確定した実装仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。最重要は §2-1（マイグレを 2 本に分けた。Plan の承認は 1 本）と §1-1（`cmd/seedgen -mode game-version` の出力をそのままでは層 B のマイグレに入れられない）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 版の引き上げは層 A の別マイグレに置く ⇒ `DES-003` §3.1 `games.current_data_version` の行

- 事実: `cmd/seedgen -mode game-version`（`GenerateGameVersion`・`internal/seedgen/generate_m2802a.go`）は、印（`moves.last_changed_game_version`）と `UPDATE games SET current_data_version` を 1 本の up に出す。`moves` は層 B の表、`games` は層 A の表である。⇒ `_data_` を付けると `scripts/check-migration-license.sh` の規則 (4a)（層 A の表への書き込み）で、付けないと規則 (4b)（ゲームデータ表への書き込み）で赤になる。どちらの名前でも 1 本では通らない。
- as-built: 印は `000019_data_sf6_1217_balance`（層 B）、版は `000020_games_version_20261217`（層 A・`games` の UPDATE 1 文だけ）。`M4317StripGamesBump`（`internal/seedgen/generate_m4317.go`）が生成器の出力から版の文をちょうど 1 か所だけ外す（0 か所 ・2 か所以上なら止める）。境界は `TestM4317_MigrationWritesNoGamesTable` が見る。
- ⇒ `DES-003` の `current_data_version` の行の「`cmd/seedgen -mode game-version` が生成するマイグレが引き上げる」に、「版の引き上げは層 A のマイグレ（`_data_` を持たない）に分けて置く。印は層 B」を明文化してほしい。
- 命名の注意（as-built）: stem に `current_data_version` と書くと部分文字列 `_data_` を含み層 B へ解決する。そのため `games_version` にした。

### 1-2 `000020` の down は版を戻す ⇒ `DES-003` 同上

- `GenerateGameVersion` の down は版を戻さない（戻す先を記録していないため）。`000020` の down は `WHERE current_data_version = '2026.12.17.01'` を条件に `2026.08.03.01`（`000002` の値）へ戻す（`M4317DataVersionDownSQL`）。それより後に上がっていれば触らない。
- ⇒ 「戻す先が分かっているマイグレでは down で戻す」を書くか、生成器の挙動（戻さない）を正とするかは設計判断。現状は本マイグレだけ戻す。

### 1-3 総体の式の例外の一覧 ⇒ `DES-003` §3.3（`moves` の `total` の注記）・`DES-004`（検算の規約があれば）

- `internal/seedgen/generate.go` の `totalFormulaExceptions`（キー＝`<キャラ>/<move_code>`・値＝理由）。今は arjun の `breathing_ring` ・`breathing_ring_od` ・`rush_breathing_ring` ・`rush_breathing_ring_od` の 4 行。理由＝持続に画面に残るフレームを入れ、全体は本体が動けるまで（`D-1438` #3）。硬直は 0。
- `validate` はこの 4 キーだけ「発生 ＋ 持続 − 1 ＋ 硬直 ＝ 全体」の検算を飛ばす。一覧に無い行は今のまま。
- 持続 > 全体の行を読んで壊れる所は無い（`active` を読むのはセットプレイの重ねの窓だけ。空振りの消費は `total`）。
- ⇒ 「全体の式には理由つきの例外の一覧がある（正本は `totalFormulaExceptions`）」を明文化してほしい。

### 1-4 新しい 8 行の move_code ・技名（§9.4-2）⇒ `DES-003` には不要（データ）。命名の型だけ記録

| キャラ | move_code | 技名 | 備考 |
|---|---|---|---|
| ed | `psycho_flicker_max_holding_light` ・`_medium` ・`_heavy` | 【最大ホールド】弱 ／ 中 ／ 強サイコフリッカー | command 空 ・`is_derived=true` |
| ed | `rush_psycho_flicker_max_holding_*` | 同（ラッシュ） | 発生 ・全体 +11 |
| yasmine | `linya_ng_liwanag_holding` | 【ホールド】リニャ・ン・リワナグ | command 空 ・`is_derived=true` |
| yasmine | `rush_linya_ng_liwanag_holding` | 同（ラッシュ） | 発生 ・全体 +11 |

- 入力面への影響（as-built・テストで固定）: ed の `psycho_flicker` と yasmine の `linya_ng_liwanag` のファミリーが「素は派生でない ＋ ホールド変種は派生」の混在になる（akuma `gou_hadoken` の最大溜めと同じ型）。`web/src/features/combo/moveSurfacing.roster.test.ts` の混在ファミリーが 7 → 9 件。

### 1-5 ジャストパリィの除外 ⇒ `DES-005` 2362 行・`DES-003`（必要なら）

- `internal/service/punishfinder/constants.go` の `justParryExcludedCodes` が 2 件（`drive_reversal` ・`drive_impact`）になった。`DES-005` 2362 行の「（現在 1 件＝`drive_reversal`）」は失効する。
- 効くのはジャストパリィのタブだけ（`scan.go` の `case model.PunishGuardTypeJustParry` の中）。成立レーン ・手動確認レーンのどちらにも出さない。ガードのタブには今までどおり出る。
- 列挙定数: `model.MoveCodeDriveImpact` ・`MOVE_CODE_DRIVE_IMPACT`（web ではまだ名指しで参照していない。同期の規約のために置いた）。

### 1-6 反映した数（指示書 §7.4 の §1 の数）

- 既存の行 64 行（21 CSV。うち連動のラッシュ版 25）・値 98 個 ／ 新しい行 8 行 ／ 印 `2026.12.17.01` は 72 行 ／ `games.current_data_version` は `2026.12.17.01`。
- ケン しゃがみ弱K の `chain_cancel_total` 13 → 12（`chain-cancel-measurements.md` の「再実測ログ」の節）。

## §2 契約・設計に反する独自判断

### 2-1 マイグレを 2 本にした（Plan の承認は 1 本）

- 何に反したか: Plan の ■1（開発者の承認＝「Approve all recommended」）。指示書 §9.4-1 の設計卓の推しは「1 本（`000019`）に値の UPDATE ・INSERT ・印 ・版をまとめる。生成器の都合で分かれるなら 2 本（`000020`）」。
- なぜ: 1 本では §1-1 のとおり `check-migration-license.sh` がどちらの名前でも赤になる（逐語は完了報告 §5.3）。検討した案は (a) 層 B のまま `games` へ書く（検査が赤 ・宣言と実体が食い違う）／ (b) `_data_` を外す（規則 (4b) で赤）／ (c) 版だけ層 A の `000020` へ分ける（採用）。指示書 §4.2 が「`000020` を使うなら設計卓が払い出した扱い」と置いている。
- 実装: `migrations/000019_data_sf6_1217_balance.*`（moves だけ）・`migrations/000020_games_version_20261217.*`（games だけ）。どちらも固定の一覧に載せた。
- 親への依頼: 受理なら、ボード §2.2 の「次に払い出す番号」を `000021` へ。§9.4-1 の推し（1 本）は規則 (4a) と両立しないので、次の調整波の指示書から「版は層 A の別マイグレ」を前提に書いてほしい（§4 の `game-version-mode-emits-layer-a-write-into-layer-b`）。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| # | 事項 | 決定 |
|---|---|---|
| 1 | マイグレの本数（§9.4-1） | 1 本（承認）→ 実装で 2 本（§2-1） |
| 2 | 新しい行の命名（§9.4-2） | `*_holding` ／ `*_max_holding_*`。command 空 ・`is_derived=true` |
| 3 | 円筒の硬直（§9.4-3） | 0 |
| 4 | ケン しゃがみ弱K の印 | 付ける（`chain_cancel_total` だけが変わる行） |

### 3-2 推測で進めた点

- 円筒の値: 報告 §9.9 と HTML の暫定値 32 ／ 34 ではなく、指示書 §1.2 #3（`D-1438`）の 42 ／ 79 を採った（新しい方。Plan で明示し承認済み）。
- 凍結 golden: 指示書 §2.3 は「足した行を除いて読む」だけを書いていた。値を変えるだけでも凍結 golden が赤になるため、`readCSVBeforeM4317`（足した行を落とし、値を旧へ戻し、印を消す）を `readCSVBeforeM5404` の前に重ねた。次の調整波も同じ型で 1 段重ねる（`character_data/seed-progress.md` に申し送り）。
- 値の UPDATE は列ごとに旧値で絞る。利用者が 1 列だけ編集した行では残りの列だけが新しくなり、式に合わない行が残りうる。down は新値で絞るため、利用者がたまたま新値と同じ値を入れた列は旧へ戻る。どちらも `000019` の冒頭に明記した（レビュー 低-1）。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 新規登録の原稿: `game-version-mode-emits-layer-a-write-into-layer-b`

- 何が起きるか: `cmd/seedgen -mode game-version` の出力（印 ＋ 版）を 1 本のマイグレに入れると、名前に `_data_` があってもなくても `check-migration-license.sh` が赤になる。
- 根拠: `internal/seedgen/generate_m2802a.go`（`GenerateGameVersion` の末尾の `UPDATE games`）／ 規則 (4a) ・(4b)（`scripts/check-migration-license.sh` の `APP_TABLES` ・`GAME_TABLES`）／ M43-17 での実測（完了報告 §5.3）。
- 割付の候補: 次のゲームの更新のサブ（`M43` の型）か改善レーン。案＝生成器に「印だけ ／ 版だけ」を出す mode を足す（`M4317StripGamesBump` の後追いを不要にする）。
- 新規登録か既存の更新か: 新規。既存の `game-data-version-bump-on-next-update` は本サブで版を上げたので閉じてよい（指示書 §10）。

### 4-2 新規登録の原稿: `precheck-seed-data-unaware-of-total-formula-exceptions`

- 何が起きるか: `.claude/commands/precheck_seed_data.md` の B 判定（`total` ≠ 式）は `totalFormulaExceptions` を知らない。次にアルジュンの CSV を precheck すると、円筒の 4 行が「疑わしい差分」に出る。
- 根拠: `internal/seedgen/generate.go` の `totalFormulaExceptions` ／ レビュー 中-3。
- 割付の候補: 改善レーン（コマンド文書の 1 行＝「例外の一覧に載る行は B 判定から外す」）。
- 新規登録。

### 4-3 新規登録の原稿: `seedgen-model-comment-names-missing-function`

- 何が起きるか: `internal/seedgen/model.go:120` のコメントが、無い関数 `writeGameVersionUpdate` を指している（今は `buildGameVersionUpdate`・入口は `GenerateGameVersion`）。本サブより前からの失効記述。
- 根拠: `grep -rn writeGameVersionUpdate internal/` が当たるのはこのコメントだけ。
- 割付の候補: 次に `internal/seedgen` を触るサブ（1 行の直し）。
- 新規登録。

### 4-4 開発者の手動確認

- 指示書 §7.1-4 の (a)〜(d) は、開発者が 2026-12-19 にすべて OK とした（完了報告 §7。(d) は製造が出した架空の有利フレーム 50 ／ 57 ／ 58 ／ 80 ／ 92 ／ 93 で確かめた）。残りは無い。

### 4-5 レビュー低指摘の繰越

- なし（低 6 件はすべて本サブで取り込んだ）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 271683e -- docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` は空。
- `migrations/000001`〜`000018` は不変（`internal/migrationpin/applied.sha256` は 4 行の追加だけ。`TestAppliedMigrations_SHA256Pinned` 緑）。
- スキーマ変更なし（`000019` ・`000020` は DML だけ）。
- 利用者の行を上書きしない: `TestRun_M4317_SF61217Balance`（利用者の編集 on_block -7 が残る ・利用者の技が残る ・moves ・games ・preset_aliases 以外の表は 0 行の変化 ・down で v18 と全表一致）。
- セットプレイの計算 ・確定反撃の走査（除外の 1 行を除く）は不変。
- 凍結 golden の差 0（`go test ./internal/seedgen/` 緑）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-003` §3.1 `games.current_data_version`: 版の引き上げは層 A のマイグレ（`_data_` を持たない）に分けて置く。印は層 B（§1-1）。stem に `current_data_version` を書くと `_data_` を含む注意。`000020` の down は版を戻す（§1-2。正とするかは設計判断）。
- [ ] `DES-003` §3.3 `moves` の `total`: 全体の式には理由つきの例外の一覧がある（正本は `internal/seedgen/generate.go` の `totalFormulaExceptions`・今は arjun の円筒 4 行・`D-1438`）（§1-3）。
- [ ] `DES-003` の `games` の行の例: 現在の版が `2026.12.17.01` になった（例の `2026.08.03.01` を残すなら「例」と明記）。
- [ ] `DES-005` 2362 行: `justParryExcludedCodes` は 2 件（`drive_reversal` ・`drive_impact`）。ジャストパリィのタブだけ（§1-5）。
- [ ] ボード §2.2: マイグレの次の番号は `000021`（本サブが `000019` ・`000020` を着手時の実査で消費した。`000020` は指示書 §4.2 の「設計卓が払い出した扱い」）。
- [ ] followup: `game-data-version-bump-on-next-update` を閉じる ／ §4-1 〜 §4-3 の 3 件を登録。
- 番号は起票時に registry で採番。

## §7 教訓（retrospective 行き）

> 親は本節を読まなくてよい。宛先は `retrospective-log` へのバッチ反映で、実施者は設計担当。

- 生成器の出力を「そのまま 1 本に取り込む」と書いた指示書は、その出力がライセンスの層をまたぐかを確かめていなかった。生成器が複数の表へ書くときは、表ごとの層を指示書の段で突き合わせる（`check-migration-license.sh --list` の層と、生成器が書く表の一覧）。
- 「値を変えるだけ」の波でも、今の CSV から古いマイグレを出し直す凍結 golden は赤になる。「足した行を除いて読む」だけでは足りず、「変えた値を戻して読む」層が要る。読み戻しの関数を波ごとに 1 段重ねる型にしておくと、次の波で迷わない。
- 2 本に分けた後、1 本のときに書いたコメント（「印 ・版」「版 → 印」「1 本のマイグレへ」）が 6 か所に残った。構成を変えたら、旧構成の語（ここでは「版」「000019」）を `grep` で全数拾う（`E-118` と同型）。
