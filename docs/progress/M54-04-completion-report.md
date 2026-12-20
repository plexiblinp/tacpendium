# M54-04 完了報告——セットプレイ自動提案に必殺技のラッシュ版を足し、ジャンプ攻撃を重ねる技の対象にする

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M54-04-special-rush-and-jump-attack-targets.md` v1.0.0 |
| ブランチ | `claude/adoring-goodall-9mtys5`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `49ffde0`（Merge pull request #529） |
| コミット | seed ・000017 `0aee903` ／ 計算 `5c94c9e` ／ 画面 ・ロケール ・E2E `0316980` ／ マイグレの契約テスト `d5a8bc8` ／ seed の文書 `d5f138a` ／ 固定 `055fff3` ／ 必殺技タブのラッシュ版トグル `df3f481` ／ 取り込み `2b09b32` ／ レビュー報告 `0bd471d` ／ 設計伝達レポート `4235128` ／ 報告 ・索引行（本コミット） |
| 作成 | 製造担当（Claude Code）/ 2026-11-29 |

---

## 1. 要約

- **必殺技のラッシュ版 659 行を足した**（seed の CSV の各キャラの末尾 ＋ データのマイグレ `000017_data_seed_special_rush_variants`）。値＝**発生 ・全体は元技 +11F、持続 ・硬直 ・ダメージ ・ヒット ・ガードの有利は元技のまま**（決定 1）。`is_projectile` ・`fastest_unreachable` は元技から写した（Plan の回答）。
- **当てる技の種別「必殺技(ラッシュ)」**（キー `special_rush`。推測の綴り）を足した。既定では選ばない（§9.4-3）。繋ぎには既存のゲートのまま入る。
- **ジャンプ攻撃**（通常技の `is_aerial=1` の 201 行 ＋ 特殊技の `high_jumping_*` 7 行＝§9.4-2 の回答）を、`fastest_unreachable=true` のままで当てる技の自動列挙に入れ、「ガード時 0F 以上だけ」でも通す。提案の行の有利の欄は「有利（ジャンプ攻撃）」（5 言語）。**データ（値 ・印）は変えていない。**
- 制約の告知 `setplay.limitations.outOfScope`（5 言語）を直した（OFF の種別に「必殺技(ラッシュ)」、「最速でも当たらない技」に「ジャンプ攻撃を除く」）。
- **コンボ入力の必殺技タブにラッシュ版トグルを足した**（段 (ii) の全数で、足した行が仮想コントローラの「未分類」タブに落ちると分かり、開発者が「必殺技タブに切替を作る」を選んだ＝§1.1 ・§3.2）。**指示書の範囲の外の追加である**（設計伝達レポート §1 ・§6）。
- **指示書の 584 行とは違う 659 行である**——開発者が Plan で一覧（HTML）を見て、除外 3 行 ・追加 78 行を決めた（§1.1）。
- **変えていないもの**＝スキーマ ・適用済みのマイグレ `000001`〜`000016` ・ジャンプ攻撃と既存の rush_variant の値 ・`docs/design/` ・`docs/handover/`（`followup-backlog.md` を含む）・`go.mod` ・`web/package.json`（`git diff --stat 49ffde0 -- docs/design docs/handover go.mod go.sum web/package.json` は空）。

## 1.1 Plan の承認（開発者の回答の引用）

AskUserQuestion への開発者の回答（2026-11-29）:

- §9.4-1 行を作る道筋＝「**スクリプト＋生成器（推奨）**」
- 元技から写す印＝「**is_projectileは残す。fastest_unreachableはどんな値だったかおさらいさせてほしいです。**」→ おさらいの後「**写す（推奨）**」
- 対象の範囲（追加の指示・逐語）＝「**なお伝え忘れていたのですが必殺技でも空中で使うような技や派生から出す技は対象外となります。（これは設計卓も認識しているか怪しいので伝達が必要） ラッシュ必殺技を作るのは初段だけです。**」
- 候補の一覧（HTML）を見て＝「**豪鬼の波動拳のホールド版はなぜ抜けている？こっちはいれたい。キャミィのフーリガン関連はなぜ抜けている？入れたいが少しややこしいので今は除く選択肢もある。キンバリーの荒鵺捻り二種類は対象外にしたい。ラッシュからは出せない空中技のため。**」「**百裂連脚は外したいです。**」→ 派生フラグの 167 行の一覧から 78 行を選んで貼った（`scripts/m54-04-append-special-rush.py` の `ADD` に逐語）
- §9.4-2 ジャンプ攻撃の範囲＝「**high_jumping_* も含める**」
- §9.4-3 既定で選ぶか＝「**選ばない（推奨）**」

その後、計画（ExitPlanMode）が承認された。

**段 (ii) の後の追加の問い（2026-11-30）**: 全数で、足した 659 行がコンボ入力の仮想コントローラで「未分類」タブに出ると分かった（Vitest `moveSurfacing.roster.test.ts` 5 本 ・E2E `m30-01` 2 本が赤）。選択肢＝未分類に出すまま（推奨として出した）／ 未分類から外す ／ 必殺技タブに切替を作る。開発者の回答＝「**必殺技タブに切替を作る**」。追補の計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

1. **対象の数え直し**（全マイグレを当てた一時 DB）＝`category=special ・is_derived=0 ・startup_basis=standalone ・move_derivations に親なし ・発生と全体が非 NULL` で **584 行**（調査と一致）。除外 476 行＝派生フラグあり 397 ／ standalone で親あり 37 ／ through 24 ／ unknown 10 ／ 値が NULL 8。584 行に `is_aerial=1` の必殺技は 0 行（**必殺技 1060 行すべてで `is_aerial=0`**——空中の必殺技をデータから見分けられない）。開発者の指定で **584 − 3 ＋ 78 ＝ 659 行**。キャラごと:

   | aki | akuma | alex | arjun | blanka | c_viper | cammy | chun_li | dee_jay | dhalsim | e_honda |
   |---|---|---|---|---|---|---|---|---|---|---|
   | 17 | 25 | 12 | 17 | 21 | 18 | 14 | 20 | 18 | 25 | 24 |

   | ed | elena | guile | ingrid | jamie | jp | juri | ken | kimberly | lily | luke |
   |---|---|---|---|---|---|---|---|---|---|---|
   | 19 | 20 | 13 | 23 | 19 | 24 | 17 | 20 | 22 | 24 | 20 |

   | m_bison | mai | manon | marisa | rashid | ryu | sagat | terry | yasmine | zangief |
   |---|---|---|---|---|---|---|---|---|---|
   | 16 | 40 | 20 | 24 | 31 | 25 | 18 | 21 | 21 | 11 |

   - 除外 3 行＝春麗 `lightning_kick_barrage`（OD百裂脚からのみ派生）・キンバリー `nue_twister` ・`nue_twister_od`（ラッシュから出せない空中技）。
   - 追加 78 行＝`is_derived=1` ・standalone ・親なし ・値ありの 167 行から開発者が選んだ行（豪鬼の豪波動拳のホールド 7 ・キャミィのホールド 2 ・ダルシムのテレポート 4 ・本田の相撲魂の百裂 4 ・ガイルのソニックブレイク 1 ・ジェイミーの 1hit 4 ・JP 4 ・ジュリの風破 3 ・キンバリーの弧空 2 ・リリーの風纏い 8 ・ルークのパーフェクト 3 ・舞の炎 20 ・マノンのフェイント 4 ・ラシードの強化 8 ・リュウの電刃 4）。
   - キャミィのフーリガン＝初段 `hooligan_combination_*` の発生 ・全体が空のため作れない（今回は除く）。
2. **行の列**（既存 528 行の型）:

   | 列 | 値 |
   |---|---|
   | `move_code` ・`name_ja` | `rush_<元>` ・`<元の名前>(ラッシュ)` |
   | `category` ・`original_move_code` | `rush_variant` ・元の code |
   | `startup` ・`total` | 元 +11 |
   | `active` ・`recovery` ・`damage` ・`on_hit` ・`on_block` | 元のまま（**有利を加算しない**） |
   | `is_projectile` ・`fastest_unreachable` | 元から写す（弾 117 行 ・true 6 行） |
   | `is_derived` ・`startup_basis` ・`is_aerial` | true ・through ・false |
   | `notes` ・`notes_tool` ・`command` ・条件 ・`chain_cancel_total` ・版 ・`first_hit_startup` | 空 |

   全体の検算（`startup + active − 1 + recovery = total`）は元が満たしていれば +11 でも満たす（seedgen の検証が通った）。
3. **マイグレの作り**＝`000017` は `internal/seedgen` の生成器テスト `TestM5404_MigrationIsGenerated` が CSV から書く（000015 と同じ型）。up＝moves の INSERT（＋official_ja_move の別名 ・`original_move_id`）→ `is_derived` → seedgen が出さない 3 列 → numeric ・srk の別名。down＝srk → numeric → moves（別名を含む）を code の明示の一覧で消す。**利用者の行との衝突**＝利用者がラッシュ版を作る API は元技が normal ・unique しか受けない（`internal/service/move` の `rushEligible`）⇒ `rush_<必殺技>` の code を利用者の手で作る道は無い。**撤退条件 1 に当たらない。** 契約テスト `TestRun_M5404_SpecialRushVariants` が、利用者のラッシュ版（通常技 ・特殊技の元）を仕込んだ v16 から up ・down して、行が残り down が v16 と全表 ・全行で一致することを見る。`forward_compat_v010_test.go` はそのまま緑。
   - **Plan からの変更**: Plan には「up は `INSERT … WHERE NOT EXISTS` で守る（推測で足す安全網）」と書いたが、**入れなかった**。理由＝NOT EXISTS で up が利用者の行を飛ばすと、down が同じ code の利用者の行を消してしまい、up と down が非対称になる（SUPP-001 §5.5.2 (5) の型）。代わりに既存の生成器の形のまま（同じ code が在れば UNIQUE で up が失敗し、上書きしない）とし、000017 の冒頭のコメントにそう書いた。
4. **種別の当たり**＝`moveTargetType`（元が special → `special_rush`）・`isRushTargetType`（派生の除外を外す）・定数 `TargetTypeSpecialRush`・画面の `SetplayTargetType` ・`TARGET_TYPE_ORDER`（既定には足さない）・ロケール `setplay.targetType.special_rush`・制約の告知。URL（画面のページの URL）は種別を持たない（API のクエリ `target_types` だけ）。**種別のキーは `internal/model` に無いため `check-enum-sync.sh` は見ない**（今の 7 キーも同じ）⇒ `docs/process/rules-machine-checks.md` の「`check-enum-sync.sh` が見ない値の同期」の型で、Go の `target_type_sync_test.go` が `types.ts` を読んで突き合わせる（新設）。
5. **ジャンプ攻撃の当たり**＝`collectTargets` の `fastest_unreachable` の除外（`isJumpAttack` を外の条件に）・`blockSafe`（ジャンプ攻撃は通す。`Proposal.targetJump` の印）・`advantage.ts` の `meatyAdvantage`（`jumpAttack: true`）。判定＝通常技の `is_aerial` ／ 特殊技の code が `high_jumping_` で始まる（BE の `isJumpAttack` と画面の `isJumpAttackMove` を同じ規則にした）。並び（`rank`）は有利を使わないので NULL で壊れない。
6. **既存のテストの前提**＝Go：`setplay/golden_test.go` GC-1〜5 ・`suggest_for_combo_golden` ・`handler_golden` ・`rules_m1905_test.go` ・seedgen の golden ・`csv_db_sync` ・`migrationpin` ・`forward_compat_v010`。Vitest：`SetplaySuggestionSection.golden` ほか。E2E：`m19-01` ・`m19-02` ・`m47-03` ・`m47-04` ・`m47-05` ・`m54-01` ・`m54-02`（`m19-03` ・`m19-07` は提案でないので外した）。
7. **段 (ii) の基準値**（編集の前。着手基点 `49ffde0`）:

   ```
   make test-go-debug  EXIT=0  （--- FAIL 0 ・ok 74 行）
   make test-web       EXIT=0  Test Files 338 passed (338) ／ Tests 4938 passed (4938)
   make e2e            EXIT=2  657 passed ・1 failed (15.1m)
   ```

   - E2E の 1 本＝`m56-05-inline-edit-compact.spec.ts:198`「幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる」（再試行でも赤）。**本サブの編集の前から赤**で、提案の面ではない（一覧の表の幅＝並列の `M63-01` の面）。
   - **Vitest の基準値は 2 回取った**: 1 回目は、走っている間に私が CSV へ行を足したため `moveSurfacing.roster.test.ts`（CSV を読む）が赤になり、無効にして止めた。2 回目は CSV を基点の版へ一時的に戻して回し、終わった後に足した版へ戻した（`git status --short character_data` が空＝コミット済みと同じ）。

### 2.1 撤退条件 2（計算の節数 ・時間）の実測

繋ぎは種別で絞らないため、**既定の条件でも**新しい行が繋ぎに入る。基点のバイナリ（`git archive 49ffde0` から組んだ）と新しいバイナリを、使い捨ての DB でポート 47391 に順に立て、同じ要求を投げた（`limit=200`。応答の時間は要求全体）。

既定の 3 種別（normal ・unique ・special_projectile）:

| キャラ KA | モード | totalFound 前 → 後 | 打ち切り 前 → 後 | 時間 前 → 後 |
|---|---|---|---|---|
| ryu 60 | 重ねる | 4184 → 6530 | なし → なし | 0.05s → 0.09s |
| ryu 100 | 重ねる | 55347 → 71910 | あり → あり | 1.39s → 1.86s |
| chun_li 100 | 重ねる | 53838 → 73768 | あり → あり | 1.26s → 1.69s |
| mai 100 | 重ねる | 65729 → 81784 | あり → あり | 1.30s → 1.65s |
| rashid 100 | 汚連携 | 48777 → 68716 | あり → あり | 0.82s → 1.39s |
| akuma 100 | 重ねる | 75514 → 92140 | あり → あり | 1.58s → 1.89s |

全種別（新は `special_rush` を足した 8 種別）・KA 100 の重ねる:

| キャラ | 時間 前 → 後 |
|---|---|
| ryu | 3.33s → 5.28s |
| chun_li | 3.59s → 4.03s |
| yasmine | 2.62s → 3.06s |
| mai | 3.07s → 5.11s |
| rashid | 3.09s → 4.39s |
| akuma | 3.69s → 4.70s |

- **打ち切りが増えた入力は 0**（KA 60 はどれも打ち切りなし ・KA 100 は前から打ち切り。理由 `truncatedReason` はどれも空＝節数の上限〔`search_limit`〕には当たっていない）。6 キャラ × KA 60 ・100 × 3 モードの全 36 入力（既定の種別）・全種別 36 入力で比べた。
- 既定の種別での最大の増加は 0.57s（rashid KA 100 汚連携）。全種別 ・KA 100 では最大 +2.04s（mai）で、**前から 3 秒を超えていた範囲**（画面は KA 80 から時間の警告を出す＝`SETPLAY_SLOW_KA_THRESHOLD`）。
- **判断**: 「ある KA で打ち切りが増える」には当たらない。「応答が数秒を超える」は、既定の条件では当たらず（最大 1.89s）、全種別 ・KA 100 の前から数秒かかる範囲が 1〜2 秒延びる。**撤退条件 2 には当たらないと判断して進めた**（設計伝達レポート §4 に実測を置く）。
- totalFound の増え方の内訳（既定の種別）は、ジャンプ攻撃が当てる技に入った分（種別 normal に含まれる）と、繋ぎに入った必殺技のラッシュ版の分の和である。

## 3. 実装（as-built）

| 面 | 変更 |
|---|---|
| seed | `character_data/*.csv` 32 ファイルの末尾に 659 行（`scripts/m54-04-append-special-rush.py` を 1 回だけ回した。二度回すと止まる） |
| マイグレ | `migrations/000017_data_seed_special_rush_variants.{up,down}.sql`（生成物）・`internal/migrationpin/applied.sha256` に 2 行 |
| 生成器 | `internal/seedgen/generate_m5404.go`（`SpecialRushRows` ・`M5404MigrationPreamble` ・`SeedColumnsSQL` ・`SpecialRushAliasSQL`）・`generate_m5404_test.go` |
| 計算 | `internal/service/setplay/service.go`（`TargetTypeSpecialRush` ・`isRushTargetType` ・`isJumpAttack` ・`moveTargetType` ・`collectTargets` ・`Proposal.targetJump` ・`setTarget` ・godoc）・`refine.go`（`blockSafe`）・`internal/api/setplay/handler.go`（クエリの説明のコメント） |
| 画面 | `web/src/features/setplay/types.ts` ・`advantage.ts`（`isJumpAttackMove` ・`jumpAttack`）・`components/SetplaySuggestionRow.tsx` ・ロケール 5 言語（ja ・en は直接、ko ・zh-Hans ・zh-Hant は `scripts/locale-merge.mjs`） |
| 文書 | `docs/seed-data/input-notes.md`（2026-11-29 追記の節） |

### 3.1 設計判断（複数案と選定理由）

（§3.2 の必殺技タブのトグルの判断は §3.2 に書いた。）

- **凍結 golden のテストの CSV の読み方**: CSV に行を足すと、000017 より前のマイグレ（第一波 〜 000015）を CSV から作り直す凍結 golden のテストが約 30 本赤になった。案 (a) 凍結 golden を再生成する（過去の「三点更新」の型）／ 案 (b) それらのテストは足した行を除いて CSV を読む。**(b) を採った**（`readCSVBeforeM5404`・`readAllCharacterRows` を既定でこちらに）。理由＝凍結 golden は適用済みのマイグレの写しであり、それらのマイグレの時点で CSV にこの行は無かった。(a) だと golden が適用済みのマイグレと食い違う。足した行は各キャラの末尾なので、除いても残りの行の順と `RowIndex` は足す前と同じになる。**結果＝seedgen の凍結 golden の差は 0。** 今の CSV の全行が要るテスト（000017 の生成）は `readAllCharacterRowsCurrent` を使う。取込の被りの表（`aliascollision/table_gen.go`）は 000017 より前の CSV から作るが、足した行の被りが 0 件であることを `TestM5404_GenerationMeasurements` が主張する。
- **numeric ・srk の別名**: `GenerateAliases` は移動系 9 code の別名を一緒に出し、その down が既存の移動系の別名まで消すため使わなかった。解決は全行で回し（rush の表記は元技の表記から合成される）、出力だけを足した行へ絞る `SpecialRushAliasSQL` を足した。足した行の表記が既存の行の表記を変えず、既存の表記と被らないことを `TestM5404_AliasesDoNotDisturbExistingRows` が見る。元技が表記を持たない 68 行（舞の炎 ・ラシードの強化 ・リリーの風纏い ほか）は rush も作らない（既存の rush と同じ規則）⇒ numeric ・srk とも 591 行。
- **ジャンプ攻撃の判定の置き場**: データの印（`fastest_unreachable`）は変えず、計算の規則（`isJumpAttack`）で外した（指示書 §4.3）。BE と画面に同じ規則を 1 本ずつ持つ（画面は技の一覧の値から有利の欄を組むため）。
- **種別のキーの同期**: 既存の 7 キーも `internal/model` の外で、`check-enum-sync.sh` の対象外だった。今回 1 つ足すため、正本の側（Go）が写し（`types.ts`）を読むテストを足した（0 件で緑にしない形）。`web/src/constants/` への移設は本サブの範囲外（設計伝達レポート §4）。

### 3.2 必殺技タブのラッシュ版トグル（追補 ・開発者の回答）

| 面 | 変更 |
|---|---|
| 状態 | `VirtualController.tsx` の `rushOn`（通常技 ・特殊技のタブと共有の 1 つの boolean。押しても戻らない）をそのまま渡す。新しい状態は作らない。`handleRushToggle` も共有 |
| 出す条件 | `hasSpecialRushVariant(inputMoves)`（`inputResolution.ts`。`hasUniqueRushVariant` と同じ形）。必殺技のラッシュ版を持たないキャラではトグルを出さない |
| 部品 | 既存の `RushToggleRow` を `SpecialMovePanel` の枠の中の末尾へ（`footer`）。testid `recipe-special-rush-toggle`（推測の名前）。i18n は新キー `controller.rush.specialMoveToggleAria` ・`specialMoveHint`（5 言語。既存の `specialToggleAria` は「特殊技」の意味のため使わない） |
| 押す技 | ON のとき各ボタン（なし ・弱中強 ・OD ・OD の組合せ）が `onAdd` に渡す id を `resolveRushByCode(moves, code)` へ引き替える。ラッシュ版の無い技は ON の間は押せない（`DirectSpecPanel` と同じ扱い）。OD の flags はそのまま。読み上げ名の末尾に「ラッシュ版」 |
| 未分類 | `moveSurfacing.ts` の `isOnSpecialRushTab`（`isOnUniqueTab` と同じ形＝`rush_` の元の code が special）を `isControllerSurfaced` ・`surfaceOf` に入れた。`isOnSpecialTab`（＝ファミリーの条件）は変えていない。⇒ CSV 由来の未分類は 38 行 ・内訳の rush_variant 4 行のまま（`moveSurfacing.roster.test.ts`） |
| 舞の状態タブ | `rush_flame_*` 20 行 ・`rush_kachousen_*` 8 行が語幹の部分一致で状態タブにも出る（35 → 63）。**変えなかった**（押せる面が増えるだけで壊れない）。`m30-01` の期待値を 63 へ |
| 変えないもの | 利用者がラッシュ版を作る API ・グリッドの「ラッシュ版生成」（`isRushEligible` ・サーバの `rushEligible`）は normal ・unique のまま（必殺技のラッシュ版は seed だけが持つ。注記を足した）。物理入力（ゲームパッド ・キーボード）は必殺技タブを持たないので触れていない |

- 案: (a) 未分類に出すまま ／ (b) 未分類から外す（押せる面が無いまま数えから除く＝定義の例外）／ (c) 必殺技タブにトグル。開発者が (c) を選んだ。
- **未決 ・申し送り**: `DES-005` の「ラッシュ版トグルは通常技 ・特殊技の単発 ・非空中技のみ」（:2940）と「枠の中・末尾〔通常技・特殊技で統一〕」（:2877）は、必殺技タブを足した形へ改める必要がある（設計伝達レポート §6 の CHANGE の原稿）。

## 4. テスト

| 種類 | テスト |
|---|---|
| Go（生成器） | `TestM5404_MigrationIsGenerated`（000017 が CSV からの生成とバイト一致。固定後は在ることだけ）・`TestM5404_RushRowsFollowTheRule`（CSV の 659 行の値 ・型）・`TestM5404_AliasesDoNotDisturbExistingRows` ・`TestM5404_GenerationMeasurements`（別名 591 ・591 ・被り 0） |
| Go（マイグレ） | `TestRun_M5404_SpecialRushVariants`（v16 → v17：既存の全行が残る ・増えた行 moves 659 ・preset_aliases 1841 ・値の規則 ・別名の数 ・利用者のラッシュ版が残る ／ v17 → v16：全表 ・全行が up の前と一致） |
| Go（計算） | `TestMoveTargetType_SpecialRush` ・`TestService_SpecialRushTargetType`（選べば出る ・既定では出ない）・`TestService_SpecialRushIsFiller` ・`TestService_JumpAttackIsAutoTarget`（ジャンプ攻撃 ・high_jumping は出る ・ジャンプ攻撃でない fastest_unreachable は出ない）・`TestRefine_BlockSafeOnly_PassesJumpAttack`（ジャンプ攻撃は残る ・−1F は消える）・`TestIsJumpAttack` ・`TestTargetTypeKeysMatchWeb` |
| Vitest | `advantage.test.ts`（ジャンプ攻撃の印 ・ジャンプ攻撃でない空の技 ・特殊技の is_aerial ・重ねる以外）・`SetplaySuggestionSection.test.tsx`（種別の選択肢 ・既定 OFF ・選ぶと要求に入る ／ 行の「有利（ジャンプ攻撃）」の文言） |
| Vitest（入力面 ・追補） | `VirtualController.test.tsx`（トグルが出ないキャラ ・ON で rush の id ・ラッシュ版の無い強度は押せない ・OD と flags ・OFF に戻す ・通常技タブと状態を共有）・`moveSurfacing.test.ts`（`isOnSpecialRushTab` の当たる／当たらない〔元が特殊技 ・孤児 ・必殺技そのもの〕・面に出る側に必殺技のラッシュ版）・`moveSurfacing.roster.test.ts`（総数 3486。未分類 ・内訳は変わらない） |
| E2E | `web/e2e/m54-04-special-rush-and-jump-attack.spec.ts`（幅 1280 ・390 × 3 本。3 本目＝コンボ入力の必殺技タブでトグル ON → 弱波動拳 → レシピに「弱波動拳(ラッシュ)」）＝種別に「必殺技(ラッシュ)」だけを選ぶと当てる技がすべて元技が必殺技のラッシュ版で値が元技 +11F ／ 種別 normal ＋ ガード時 0F 以上だけでジャンプ攻撃を当てる行が出て（値は空のまま）、その技を指定すると行の有利の欄が「有利（ジャンプ攻撃）」。撮影は `M5404_SHOTS=1` のときだけ |

段 (i) で回したもの（実装の途中）:

```
make e2e-only P="m30-01 m30-02 m30-04 m30-05 m30-06 m37-02 m14-03d m14-03e m54-04"  EXIT=0  63 passed（追補の後）
make test-web-related F="src/features/combo/moveSurfacing.ts src/features/combo/inputResolution.ts src/features/combo/components/VirtualController/SpecialMovePanel.tsx src/features/combo/components/VirtualController/VirtualController.tsx src/locales/ja.json"  EXIT=0  214 files ・3450 tests（追補の後）
make e2e-only P="m19-01 m19-02 m47-03 m47-04 m47-05 m54-01 m54-02 m54-04"  EXIT=2  29 passed ・3 failed（1 回目）
make e2e-only P="m47-05 m54-04"                                           EXIT=0  11 passed（直した後）
make test-web-related F="src/features/setplay/types.ts src/features/setplay/advantage.ts src/features/setplay/components/SetplaySuggestionRow.tsx src/locales/ja.json"  EXIT=0  207 files ・3341 tests
cd web && pnpm typecheck:e2e  EXIT=0
cd web && pnpm lint           EXIT=0
```

- 1 回目の 3 本の赤＝(a) `m47-05` の「ガード時 0F 以上だけ——どの行も on_block + N − 1 ≥ 0」が、on_block が NULL のジャンプ攻撃の行を赤にした（本サブの仕様の変更そのもの）⇒ ジャンプ攻撃の行を検査から外した（他の行の主張は変えていない）。(b) 新しい spec のジャンプ攻撃の 2 本が、「重ねる技順」の先頭 200 行にジャンプ攻撃の行が無かったため赤 ⇒ 自動列挙は API の全行（limit 3000）で確かめ、行の文言は「1 つの技を指定」で確かめる形に直した。

## 5. 常設の golden の差（`SUPP-001` の常設の golden）

| golden | 差 | 理由（§4 のどの変更か） |
|---|---|---|
| `internal/service/setplay/golden_test.go` GC-1〜5 | なし | 5 つのレシピの N ・着弾は変わらない |
| `suggest_for_combo_golden.json` | なし | fixture の `FastestUnreachable` の normal は `IsAerial` を持たない（ジャンプ攻撃でない） |
| `get_suggestions_golden.json`（ハンドラ） | なし | クエリの形は変えていない |
| seedgen の凍結 golden（`internal/seedgen/testdata/`） | なし | 000017 より前のマイグレを作り直すテストは足した行を除いて読む（§3.1） |
| `cmd/seedgen` の golden | なし | — |
| `combo-editor.golden.json`（コンボ入力の画面 ・追補） | なし | fixture に必殺技のラッシュ版が無いため、トグルは出ない（`make test-web` 全数が緑 ・作業ツリーに差なし） |
| `setplay-suggestion-section.golden.json`（画面） | **+547 ／ −223 行** | 制約の告知の文の差し替え 223 行（ja 205 ・en 18）＝§4.2 ・§4.3 の告知 ／ 種別の選択肢「必殺技(ラッシュ)」のラベル ＋ チェックの 324 行（ja 153 ＋ 162 のうちラベル 153 ・en 9）＝§4.2。**ほかの差は 0**（差の行を分類して数えた: −223＝告知 205 ＋ 18、＋547＝告知 223 ＋ チェック 162 ＋ ラベル 162） |

## 6. 既存のテストの直し（主張は減らしていない）

| テスト | 直し |
|---|---|
| `internal/infra/migration/rules_m1905_test.go` `TestM1905_TargetGateSwitch` | 解禁の由来の述語に (c) ジャンプ攻撃を足した（(a) through に必殺技のラッシュ版も入る） |
| `canary_setplay_projection_test.go` `canarySetplayTypes` | 「全種別」に `special_rush` を足した |
| `csv_db_sync_test.go` ・`migrate_m1403c_test.go` ・`migrate_m1403d_test.go` ・`migrate_test.go` ・`aliasindex/m2207b_third_stage_test.go` | HEAD スコープの件数を更新（CSV 2827 → 3486 ・ryu rush 17 → 42 ・manon 27 → 47 ／ 15 → 35 ・numeric ／ srk 2790 → 3381 ・preset_aliases 8731 → 10572）。差はどれも 000017 の行の数と一致する |
| seedgen の凍結 golden のテスト 8 か所 | `ReadFile` → `readCSVBeforeM5404`（§3.1） |
| `web/e2e/m47-05-suggestion-filters.spec.ts` | ガード時 0F 以上の検査からジャンプ攻撃の行を外した（§4 の段 (i)） |
| `web/e2e/m14-03d-manon-seed.spec.ts` ・`m14-03e-third-wave-seed.spec.ts` | キャラの技の数（HEAD スコープ）を 000017 の後へ（manon 82 → 102 ・m_bison 89 → 105 ・rashid 109 → 140 ・jamie 137 → 156 ・luke 93 → 113 ・marisa 118 → 142 ・jp 85 → 109）。差はどれも §2 のキャラごとの数と一致する |
| `web/e2e/m30-01-controller-surfacing.spec.ts` | 舞の状態タブ 35 → 63（§3.2） |
| `web/src/features/combo/moveSurfacing.roster.test.ts` | 総数 2827 → 3486（未分類 38 ・内訳は変えていない） |

## 7. 破壊確認（§4.4）

(1) `000017` の 1 行（ken `rush_hadoken_light`）の発生を 27 → 26 にした:

```
--- FAIL: TestRun_M5404_SpecialRushVariants (0.54s)
    migrate_m5404_test.go:91: 値の規則(発生 ・全体 +11F ・ほかは元技のまま ・印を写す)に合わない行 = 1, want 0
FAIL	github.com/plexiblinp/tacpendium/internal/infra/migration	0.550s
    generate_m5404_test.go:101: /home/user/combomgr/migrations/000017_data_seed_special_rush_variants.up.sql が生成器の出力と不一致。CSV 正本と規則のどちらが変わったかを特
FAIL	github.com/plexiblinp/tacpendium/internal/seedgen	0.094s
```

（1 回目は別のキャラの同名の行を狙って置換が当たらず緑だった。差分が空であることを見て、当たる行〔`up.sql:1474`〕を指して打ち直した。）

(2) `moveTargetType` の `case model.MoveCategorySpecial: return TargetTypeSpecialRush` を消した（元が special のラッシュは "" になる）:

```
--- FAIL: TestMoveTargetType_SpecialRush (0.00s)
    service_m5404_test.go:62: moveTargetType(rush_hadoken) = "", want "special_rush"
    service_m5404_test.go:62: moveTargetType(rush_shoryuken) = "", want "special_rush"
--- FAIL: TestService_SpecialRushTargetType (0.00s)
    service_m5404_test.go:78: special_rush で必殺技のラッシュ版が当てる技に出ない: map[]
FAIL	github.com/plexiblinp/tacpendium/internal/service/setplay	14.516s
```

(3) ジャンプ攻撃の除外を戻した（`if m.FastestUnreachable && !isJumpAttack(m)` → `if m.FastestUnreachable`、`blockSafe` の `targetJump` の分岐を消す）:

```
--- FAIL: TestService_JumpAttackIsAutoTarget (0.00s)
    service_m5404_test.go:136: ジャンプ攻撃が自動の当てる技に出ない: map[ground_minus2:true]
--- FAIL: TestRefine_BlockSafeOnly_PassesJumpAttack (0.00s)
    service_m5404_test.go:152: ガード時 0F 以上だけでジャンプ攻撃が残らない: map[]
FAIL	github.com/plexiblinp/tacpendium/internal/service/setplay	11.972s
```

どれも戻した。戻した後の `git status --short`（3 回とも同じ。破壊確認の時点で未コミットだったのは新しいテスト 1 本だけ）:

```
?? internal/infra/migration/migrate_m5404_test.go
```

## 8. 段 (ii) の結果（`rules-work-map` §1.1＝マイグレ ・seed ＋ サービス層 ＋ API ＋ 画面 ＋ E2E spec）

追補（必殺技タブのトグル ＝ `df3f481`）の後の木で回した（出力は `tmp/m54-04/ii2-*.txt` に全量）:

```
make test-go-debug  EXIT=0  （--- FAIL 0 行 ・ok 74 行）
make test-web       EXIT=0  Test Files 338 passed (338) ／ Tests 4951 passed (4951)
make e2e            EXIT=2  663 passed ・1 failed (14.9m)
```

- **E2E の 1 本の赤＝`m56-05-inline-edit-compact.spec.ts:198`**（幅 1280 の一覧 ・マイコンボの表の幅）。**基準値（編集の前 ・`49ffde0`）でも同じ 1 本が赤だった**（§2-7）。本サブは一覧の表の部品に触れていない（`ComboTable*` ・`combo-list*` の全ファイルと `web/src/features/mycombo` に対する `git diff --stat 49ffde0` は空）。並列の `M63-01`（一覧の表の幅）の面である。
- **1 回目の段 (ii)（追補の前 ・`055fff3`）は赤だった**＝Go は `tmp/m54-04/bk/*.go`（破壊確認の写し）を `./...` が拾って build failed（他の 74 パッケージは ok ・FAIL 0。写しは scratchpad へ移した）／ Vitest 5 本（`moveSurfacing.roster.test.ts`）・E2E 4 本（`m14-03d` ・`m14-03e` ・`m30-01` 2 本）＝足した行の影響。これが追補（§3.2）の発端である。

### 8.1 常設の検査（追補の後 ・完了報告を書く前）

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-e2e-watch.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=1   ← 完了報告に対応する索引行がまだ無い（Phase D で足す。§12 で回し直す）
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

（リリース系の 5 本は `rules-work-map` §2.2 のとおり回していない。）

### 8.2 取り込み後の段 (ii)（Phase C で Go ・web を変えたため回し直した）

取り込み（`2b09b32`）の後の木で回した（出力は `tmp/m54-04/ii3-*.txt` に全量）:

```
make test-go-debug  EXIT=0  （--- FAIL 0 行 ・ok 74 行）
make test-web       EXIT=0  Test Files 338 passed (338) ／ Tests 4951 passed (4951)
make e2e            EXIT=2  663 passed ・1 failed (15.3m)   ← 同じ m56-05:198（基準値から赤）
```

取り込みの段 (i): `make test-go` EXIT=0（--- FAIL 0）／ `pnpm typecheck:e2e` EXIT=0 ／ `pnpm lint` EXIT=0 ／ `M5404_SHOTS=1 make e2e-only P="m47-05 m54-04"` EXIT=0 ・13 passed（撮影 6 枚）。

## 9. 変更統計

`git diff --stat 49ffde0`（取り込みの後 ・報告を書く前の HEAD `4235128`）:

```
 character_data/aki.csv                             |   17 +
 character_data/akuma.csv                           |   25 +
 character_data/alex.csv                            |   12 +
 character_data/arjun.csv                           |   17 +
 character_data/blanka.csv                          |   21 +
 character_data/c_viper.csv                         |   18 +
 character_data/cammy.csv                           |   14 +
 character_data/chun_li.csv                         |   20 +
 character_data/dee_jay.csv                         |   18 +
 character_data/dhalsim.csv                         |   25 +
 character_data/e_honda.csv                         |   24 +
 character_data/ed.csv                              |   19 +
 character_data/elena.csv                           |   20 +
 character_data/guile.csv                           |   13 +
 character_data/ingrid.csv                          |   23 +
 character_data/jamie.csv                           |   19 +
 character_data/jp.csv                              |   24 +
 character_data/juri.csv                            |   17 +
 character_data/ken.csv                             |   20 +
 character_data/kimberly.csv                        |   22 +
 character_data/lily.csv                            |   24 +
 character_data/luke.csv                            |   20 +
 character_data/m_bison.csv                         |   16 +
 character_data/mai.csv                             |   40 +
 character_data/manon.csv                           |   20 +
 character_data/marisa.csv                          |   24 +
 character_data/rashid.csv                          |   31 +
 character_data/ryu.csv                             |   25 +
 character_data/sagat.csv                           |   18 +
 character_data/terry.csv                           |   21 +
 character_data/yasmine.csv                         |   21 +
 character_data/zangief.csv                         |   11 +
 .../20261130-m54-04-design-exceptions.md           |  140 +
 docs/progress/M54-04-completion-report.md          |  319 ++
 .../progress/M54-04-shots/jump-attack-row-1280.png |  Bin 0 -> 8612 bytes
 docs/progress/M54-04-shots/jump-attack-row-390.png |  Bin 0 -> 5554 bytes
 docs/progress/M54-04-shots/special-rush-1280.png   |  Bin 0 -> 238346 bytes
 docs/progress/M54-04-shots/special-rush-390.png    |  Bin 0 -> 119539 bytes
 .../M54-04-shots/special-rush-toggle-1280.png      |  Bin 0 -> 27028 bytes
 .../M54-04-shots/special-rush-toggle-390.png       |  Bin 0 -> 26928 bytes
 docs/progress/m54-04-review.md                     |   99 +
 docs/seed-data/input-notes.md                      |   11 +
 internal/aliasindex/m2207b_third_stage_test.go     |    5 +-
 internal/api/setplay/handler.go                    |    2 +-
 .../migration/canary_setplay_projection_test.go    |    1 +
 internal/infra/migration/csv_db_sync_test.go       |    5 +-
 internal/infra/migration/migrate_m1403c_test.go    |    6 +-
 internal/infra/migration/migrate_m1403d_test.go    |    6 +-
 internal/infra/migration/migrate_m5404_test.go     |  126 +
 internal/infra/migration/migrate_test.go           |    4 +-
 internal/infra/migration/rules_m1905_test.go       |   12 +-
 internal/migrationpin/applied.sha256               |    2 +
 internal/model/move.go                             |    2 +-
 internal/repository/setplay/repository.go          |    5 +-
 internal/seedgen/generate_m1403d_test.go           |    2 +-
 internal/seedgen/generate_m1403e_test.go           |    2 +-
 internal/seedgen/generate_m1403f_test.go           |    2 +-
 internal/seedgen/generate_m1702_test.go            |    2 +-
 internal/seedgen/generate_m2002_golden_test.go     |    2 +-
 internal/seedgen/generate_m4808_test.go            |   17 +-
 internal/seedgen/generate_m5404.go                 |  191 +
 internal/seedgen/generate_m5404_test.go            |  235 +
 internal/seedgen/generate_test.go                  |    4 +-
 internal/service/setplay/refine.go                 |    5 +
 internal/service/setplay/service.go                |   49 +-
 internal/service/setplay/service_m5404_test.go     |  177 +
 internal/service/setplay/target_type_sync_test.go  |   99 +
 ...000017_data_seed_special_rush_variants.down.sql |  473 ++
 .../000017_data_seed_special_rush_variants.up.sql  | 5108 ++++++++++++++++++++
 scripts/m54-04-append-special-rush.py              |  253 +
 web/e2e/m14-03d-manon-seed.spec.ts                 |    3 +-
 web/e2e/m14-03e-third-wave-seed.spec.ts            |   15 +-
 web/e2e/m30-01-controller-surfacing.spec.ts        |    5 +-
 web/e2e/m47-05-suggestion-filters.spec.ts          |   12 +-
 .../m54-04-special-rush-and-jump-attack.spec.ts    |  166 +
 .../VirtualController/DirectSpecPanel.tsx          |    1 +
 .../VirtualController/SpecialMovePanel.tsx         |   51 +-
 .../VirtualController/VirtualController.test.tsx   |   59 +
 .../VirtualController/VirtualController.tsx        |   21 +-
 web/src/features/combo/inputResolution.ts          |   11 +-
 .../features/combo/moveSurfacing.roster.test.ts    |    6 +-
 web/src/features/combo/moveSurfacing.test.ts       |   19 +
 web/src/features/combo/moveSurfacing.ts            |   16 +-
 web/src/features/moves/types.ts                    |    2 +
 web/src/features/setplay/advantage.test.ts         |   29 +-
 web/src/features/setplay/advantage.ts              |   23 +-
 web/src/features/setplay/api/setplayApi.ts         |    2 +-
 .../setplay/components/SetplaySuggestionRow.tsx    |    2 +
 .../components/SetplaySuggestionSection.test.tsx   |   29 +
 .../setplay-suggestion-section.golden.json         |  770 ++-
 web/src/features/setplay/types.ts                  |    7 +-
 web/src/locales/en.json                            |   10 +-
 web/src/locales/ja.json                            |   10 +-
 web/src/locales/ko.json                            |   10 +-
 web/src/locales/zh-Hans.json                       |   10 +-
 web/src/locales/zh-Hant.json                       |   10 +-
 96 files changed, 9025 insertions(+), 299 deletions(-)
```

- **新規のファイルに deletions が付いていないこと**（`E-225`）: `git diff --numstat 49ffde0 --diff-filter=A` で deletions が 0 でない行は、撮影の png 6 枚（バイナリの `-`）だけ。テキストの新規ファイルはすべて `+` のみ。

## 10. 開発者の手動確認（§7.1-4）

**開発者の確認済み（2026-11-30）。(a)〜(g) すべて問題なし。** (b) は最初「対象が多くて見つけられず」だったため製造が API で確かめて見つけ方を示し、その後に開発者が画面で確かめた（「bもでていました。」）。

| 項目 | 開発者の回答（逐語） |
|---|---|
| (a) 種別に「必殺技(ラッシュ)」を選ぶと、必殺技のラッシュ版が当てる技に出る（値が元技 +11F） | 「問題なし」 |
| (b) 必殺技のラッシュ版が繋ぎにも出る | 「対象が多くて見つけられず」→（製造が見つけ方を示した後）「bもでていました。」 |
| (c) ジャンプ攻撃が当てる技に出て、有利の欄が「有利（ジャンプ攻撃）」 | 「問題なし」 |
| (d) 「ガード時 0F 以上だけ」でもジャンプ攻撃が残る | 「問題なし」 |
| (e) 既存のコンボの提案が壊れていない | 「壊れていない」 |
| (f) スマホ幅 | 「問題なし」 |
| (g)【追補】コンボ入力の必殺技タブのラッシュ版トグル | 「問題なし」 |

**(b) の裏付け（製造・2026-11-30）**: 使い捨ての DB で HEAD のバイナリを立て（ポート 47391）、リュウの重ねる（既定の種別 ・`limit=3000`）で、繋ぎ（`role=filler`）に元技が必殺技のラッシュ版を含む行を数えた（返った 3000 行の中で数えた）。

| 条件 | totalFound | 繋ぎに必殺技のラッシュ版を含む行 | 最初の位置 | 例 |
|---|---|---|---|---|
| KA 60 ・持続が深い順 | 6530 | 37 | 375 ・536 ・860 … | 375 行目＝弱波掌撃(ラッシュ) > ジャンプ弱K（N=10） |
| KA 60 ・重ねる技順 | 6530 | 35 | 130 ・229 ・294 … | 130 行目＝弱波掌撃(ラッシュ) > かかと落とし（N=6） |
| KA 100 ・持続が深い順 | 71910 | 103 | 4 ・44 ・133 … | 4 行目＝OD波掌撃(ラッシュ) > 強波動拳（N=36） |
| KA 100 ・重ねる技順 | 71910 | 103 | 1 ・2 ・3 ・5 ・7 … | 1 行目＝しゃがみ弱K > 電刃錬気(ラッシュ) > かかと落とし（N=13） |

- 繋ぎには出ている。KA 60 では既定の件数（200）の 1 ページ目に来ないため、画面では見つけにくかった（**画面で見るなら KA 100 前後 ・「重ねる技順」で先頭に出る**）。
- 撮影（`docs/progress/M54-04-shots/`。`M5404_SHOTS=1 make e2e-only P="m47-05 m54-04"` で撮った 6 枚）:

| ファイル | 中身 |
|---|---|
| `special-rush-1280.png` ・`special-rush-390.png` | 種別に「必殺技(ラッシュ)」だけを選んで出した提案（リュウ KA 60） |
| `jump-attack-row-1280.png` ・`jump-attack-row-390.png` | ジャンプ攻撃を当てる行（有利の欄「有利（ジャンプ攻撃）」） |
| `special-rush-toggle-1280.png` ・`special-rush-toggle-390.png` | コンボ入力の必殺技タブ（末尾にラッシュ版トグル ON） |

## 11. レビュー ・取り込み

- レビュー報告書: `docs/progress/m54-04-review.md`（fresh subagent `tacpendium-reviewer`。fork ではない。起動の前後で作業ツリーの指紋が一致）。**指摘＝高 3 ／ 中 3 ／ 低 4。**
- 取り込み（自動トリアージ。採否と理由はレビュー報告書末尾の「取り込み結果（自動トリアージ）」）:
  - **採用 9**＝H-1（`repository.go` ・`model/move.go` の失効した godoc）・H-2（`setplayApi.ts` の `blockSafeOnly` の注記）・H-3（撮影を置き、手動確認は開発者の手番＝§10）・M-2（設計伝達レポート §6 ・§4）・M-3（§12）・L-1（種別キーの同期の正本を const ブロックから読む）・L-2（`m47-05` の空振り防止）・L-3（ジャンプ攻撃の接頭辞の同期テスト）・L-4（設計伝達レポート §4-2）
  - **保留 1**＝M-1（ジャンプ攻撃の計算）。開発者に問い、回答＝「**ジャンプ特有の計算を考えるので保留**」。実装は変えず、停止規律の原稿を設計伝達レポート §4-1 に書いた（下の「未解消のまま停止した項目」）。
  - **不採用 0。「高」の不採用は 0 件。** 再レビューの往復は 0 回。
- 取り込みのコミット＝`2b09b32`。取り込み後の段 (ii) は §8.2。

### 11.1 未解消のまま停止した項目（設計伝達レポート §4-1 と同じ原稿）

| ID | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日 ・状態 |
|---|---|---|---|---|
| `setplay-jump-attack-timing`（推測の名前） | M54-04 ／ `docs/progress/m54-04-review.md` M-1 | ジャンプ攻撃を当てる技にするとき、計算はデータの発生 ・持続を地上の技と同じ式で使う（踏み切り ・上昇の分を含まない）。汚連携のモードでもジャンプ攻撃が当てる技に入る。開発者が「ジャンプ特有の計算を考えるので保留」とした | 開発者がジャンプ特有の計算（踏み切り ・上昇の分の扱い、汚連携で当てる技にするか）を決める | 2026-11-30 ・未着手（開発者の検討待ち） |

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 消費 0（製造は自採番しない。`DES-005` §5.6 項目 12 の種別の列挙 ・ジャンプ攻撃の扱い ・制約の告知と、`DES-003` の rush_variant の範囲の改訂は、設計伝達レポート §6 の原稿として設計卓へ）。`change-number-registry.md` の更新なし。
- **マイグレ連番**: `000017` を消費した（払い出しどおり＝`D-1407`。disk の末尾は `000017` になった）。ボード §2.2 の「次に払い出す番号」の更新は設計卓の手番（設計伝達レポート §4）。
- **版を上げた文書**: なし（`docs/design/` の差分なし）。
- **`docs-map.md`**: 再生成しない（`D-979`）。
- **`followup-backlog.md`**: 編集しない（`D-838`）。停止の項目 ・followup の原稿は設計伝達レポート §4。
- **ロケール**: 5 ファイルに 5 キーを足した ・1 キーを差し替えた（並列の `M64-01` と同じファイル ⇒ 後にマージする側が数え直す）。
- **設計伝達レポート**: `docs/handover/design-reports/20261130-m54-04-design-exceptions.md`（作成済み・コミット `4235128`）。
- **`progress-log.md` の索引行**: 末尾へ追記済み（本報告と同じコミット）。

## 12. 書き終えた後の検査（表の全数 23 本）

完了報告 ・索引行 ・設計伝達レポート ・レビュー報告書を書き終えた後（HEAD `07fd111`）に回した（各 `bash scripts/check-<名>.sh > <file> 2>&1` の終了コード）:

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-e2e-watch.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

`check-md-emphasis.sh <path>`（この手番で作ったファイル）: `docs/progress/M54-04-completion-report.md` ・`docs/progress/m54-04-review.md` ・`docs/handover/design-reports/20261130-m54-04-design-exceptions.md` とも EXIT=0 ・検出 0 行。

**Stop フックの結果ファイル**（レビュー M-3。`.claude/hooks/stop-checks.sh` を HEAD `07fd111` で回した。HEAD の SHA は `git rev-parse HEAD` と一致。本節を足したコミットは本節だけを変える）:

```
# 停止時の検査の結果（.claude/hooks/stop-checks.sh が書いた）

- 時刻: 2026-11-30T07:55:21Z（所要 29 秒）
- ブランチ: `claude/adoring-goodall-9mtys5` ／ HEAD: `07fd111f9c44e8a89597f470010dcb04f7f55417` ／ 作業ツリー: clean ／ 手元の仕事: あり
- 結果: **緑**（検査 16 本。未実行: なし）
- フックの発火（tmp/hook-fires.log の行数）: 15

| コマンド | EXIT | 件数・結果の行 |
|---|---|---|
| `bash scripts/check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-md-emphasis.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-progress-log-index.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-doc-refs.sh` | 0 | 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧) |
| `bash scripts/check-code-doc-refs.sh` | 0 | 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧) |
| `bash scripts/check-stop-discipline.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-completion-report-md-emphasis.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-go-test-count1.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-public-snapshot.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-import-order.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-enum-sync.sh` | 0 | 結果: ベースラインどおり(増加なし) |
| `bash scripts/check-browser-storage-keys.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-ui-japanese-literals.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-e2e-watch.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-migration-license.sh` | 0 | 結果: 違反なし |
| `bash scripts/check-third-party-attribution.sh` | 0 | 結果: 違反なし |
```

