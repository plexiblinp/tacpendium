# M48-01 決定材料：事実の調査と今の画面の撮影（画面の分かりやすさ・見てから決める行）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M48-01-facts-and-screens.md` v1.0.0 |
| 型 | 決定材料サブ。本番コードの差分 0。CHANGE は起票しない |
| 成果物 | 本書 ／ 撮影とモック `docs/progress/M48-01-mock/`（`index.html` から全ページを開ける） ／ 完了報告 `docs/progress/M48-01-completion-report.md` |
| 作成 | 製造担当（Claude Code）／ 2026-09-26 |

> **本書は「事実（実測・コード）」「案」「製造の推し」「推測」を書き分けている。**
> - 事実は、HEAD のコードと、HEAD を使い捨ての DB で起動して測った値である（§0.2）。件数を数えたコマンドと出力は付録 §A に逐語で置いた。
> - 推しには「推し」、推測には「推測」、見積りには「見積り」と書いた。**決めるのは開発者である。**

---

## §0 前提

### §0.1 baseline

- baseline commit：`cf4a47064714f589bc452aeab773054ba2805dd0`（`git rev-parse HEAD`、着手時）
- 実施日：2026-09-26

### §0.2 使い捨ての DB で開発サーバを起動した手順（逐語）と、見本のデータ

**開発者の実 DB は開いていない。** `M44-01` §0.2 と同じ型で、バックエンドをリポジトリの外（セッションの scratchpad、以下 `$S`）でビルドし、`$S` を作業ディレクトリにして起動した。DB・設定・ログはすべて `$S` の中にできる。ポートは E2E（47390 / 5273）・開発の既定（47318 / 5173）・`M44-01`（47360 / 5181）を避けて 47361 / 5182 にした。

```bash
S=/tmp/claude-0/-home-user-combomgr/27c73ac3-99d9-5ada-9f42-d3a08517e534/scratchpad/m48
mkdir -p $S
go build -o $S/tacpendium ./cmd/tacpendium        # リポジトリのルートで実行
cp config.toml.example $S/m48.toml
cd $S && (TACPENDIUM_DB_PATH=m48.db TACPENDIUM_CONFIG_PATH=m48.toml TACPENDIUM_PORT=47361 nohup ./tacpendium > backend.log 2>&1 &)
curl -s localhost:47361/api/health     # → {"status":"ok","version":"0.1.0"}
cd /home/user/combomgr/web && (VITE_API_PORT=47361 nohup pnpm exec vite --port 5182 --strictPort > $S/vite.log 2>&1 &)
curl -s localhost:5182/api/health      # → {"status":"ok","version":"0.1.0"}（Vite のプロキシ経由）
node $S/seed.mjs                       # 見本のデータ（付録 §A.5）
```

- マイグレーションが seed を入れるので、起動直後に 31 キャラ・3,057 技が入った（付録 §A.1 の `total_moves`）。利用者は `default` の 1 人。
- **件数は DB を読み取り専用で開いて数えた**（`file:m48.db?mode=ro`。道具は `$S/q/` に置いた Go の小さな読み取り器＝付録 §A.0）。`sqlite3` コマンドはコンテナに無かった。
- **見本のデータは公開 API と画面の操作だけで入れた。DB を直接書き換えていない**（§3.3-4）。

| 見本 | 入れ方 | 用途 |
|---|---|---|
| リュウのコンボ 5 件（#1〜#5。#1・#2・#5＝通常、#3＝パニッシュカウンター（インパクト）、#4＝カウンター） | `POST /api/combos` | #1 の一覧、#9 のツリー、#10 の第 3 セクション |
| #2 を弱昇龍拳・中昇龍拳へ、#3 を強昇龍拳へ採用 | `POST /api/combo-punishes` | #10 の第 3 セクション ①・② |
| タグ「大会で使う」（カテゴリ「用途」・赤）／「未整理」（なし）／「試験用タグ(#22)」 | `POST /api/tags` ＋ `PATCH`（§4.4 #22） | #22 |
| 2 人目の利用者「サブ垢」（撮影の最後に作った） | `POST /api/users` | #21 |
| コンボ #6〜#9 | **#9 の点検の操作そのもの**で生まれた（§3） | — |
| コンボ #10（通常）・#11（カウンター。#10 と同じレシピ）を中昇龍拳・OD昇龍拳へ採用、#12 は #10 から生まれた PC 版 | `POST /api/combos` ・ `POST /api/combo-punishes` ＋ 画面の操作（**レビュー 高-1 の後に足した実測**＝付録 §A.13） | #9 の (ii') に画面から届くか |

**撮った幅**＝1280（全ページ）。ブラウザは Chromium `/opt/pw-browsers/chromium`、Playwright 1.63.0（`web/node_modules`）を scratchpad のスクリプトから呼んだ。**スクリプト・DB・ログはコミットしていない**（全文は付録 §A）。

**やり直した操作（1 回）**：#9 の導線 (iv) の 1 回目は、導線 (iii) で保存したコンボ #8 と同じレシピを入れたため、`VAL-C02`（重複）で 400 になった（付録 §A.7 で理由を再現した）。レシピを変えて 2 回目で保存した。**採用の有無の結論は 2 回目の値である。**

### §0.3 §3.3 の実査結果（1〜4）

| # | 問い | 結果（HEAD・識別子で確認） |
|---|---|---|
| 1 | 対象 8 行がどの画面・部品・処理に当たるか | 下の表。**当たらない行は 0 件** |
| 2 | 確定反撃サーチで技を「除外する」「手動確認へ回す」判定の在処 | **サービス層の 2 関数だけ**＝`internal/service/punishfinder/service.go` の `Scan`（相手の技・pass 1）と `buildStarters`（自分の始動技）。相手の技の除外の補助に `isNonPunishableTarget`（同ファイル）と `constants.go` の `movementSystemCodes` ・ `justParryExcludedCodes`。**SQL は絞っていない**（`internal/repository/punish/queries.go` の `listMovesForScanSQL` は `WHERE m.character_id = ?` だけ）。**フロントは判定しない**（`web/src/features/punish/components/PunishTree.tsx` が持つのは、保存しない「一時非表示」だけ） |
| 3 | 「既存コンボのパニッシュカウンター版を作る」の置き場と API | ボタン「パニッシュカウンター版を作る」は 2 か所＝探す画面のツリーのコンボの行（`PunishTree.tsx`）と、マイリストの第 3 セクション ①（`web/src/features/punish/components/PunishList.tsx`）。どちらも `useMaterialize`（`web/src/features/punish/api.ts`）→ `POST /api/combos/:id/materialize` → `internal/service/combo/service.go` の `Materialize` |
| 4 | 見本のデータを入れる手順 | §0.2 の表。すべて公開 API か画面の操作 |

**対象 8 行の在処**

| # | 画面（ルート） | 部品 | 処理 |
|---|---|---|---|
| 1 | `/combos` ・ `/mycombo` | `ColumnVisibilityMenu`（`web/src/features/combo/components/ColumnVisibilityMenu.tsx`） | `useColumnVisibility`（`web/src/features/combo/hooks/useColumnVisibility.ts`。保存キー `combo-list-columns-v1`）／ 既定 `DEFAULT_COLUMN_VISIBILITY`（`web/src/constants/combo-list.ts`） |
| 8 | `/punish/search` | `PunishTree` ／ `PunishSearchPage`（`web/src/pages/PunishSearchPage.tsx`） | `Scan` ・ `buildStarters` |
| 9 | `/punish/search` → `/combos/new` ／ `/punish/list` | `PunishTree` ・ `PunishList` ・ `ComboEditor`（`web/src/features/combo/components/ComboEditor.tsx`） | `Materialize` ／ `ComboEditor` の `runCreate` の `onSuccess`（自動採用） |
| 10 | `/punish/list` | `PunishList`（`splitUnclassified`） | `internal/service/punishlist/service.go`（`UnclassifiedNodes`） |
| 12 | `/punish/search` | `PunishTree`（手動確認レーン「自動判定できない相手技」） | `Scan` の条件 b〜f |
| 17 | `/settings` | `SettingsSectionDetails`（`web/src/features/config/SettingsSectionDetails.tsx`） | `GET /api/config`（`internal/api/config/handler.go`）／ `GET /api/health`（`internal/api/health/handler.go`） |
| 21 | ルートなし | `UserSelectScreen`（`web/src/features/user/UserSelectScreen.tsx`） | `CurrentUserProvider`（`web/src/features/user/CurrentUserProvider.tsx`） |
| 22 | `/tags/manage` | `TagFormDialog` ・ `TagListTable`（`web/src/features/tag/components/`） | `useTagFormDialog`（`web/src/features/tag/hooks/useTagFormDialog.ts`）→ `PATCH /api/tags/:id` → `internal/repository/tag/repository.go` の `Update` |

### §0.4 撮影とモックの一覧

**寿命＝`M48` のクローズまで。消すのは開発者の手番である（`D-196`）。**

| ページ | 扱う行（`M48-overview` の #） | 画面（ルート） | 案の数 |
|---|---|---|---|
| `M48-01-mock/index.html` | （目次） | — | — |
| `M48-01-mock/column-default.html` | #1 | `/combos` ・ `/mycombo` | 3（A・B・直さない） |
| `M48-01-mock/punish-search.html` | #8 ・ #12 ・ #9 | `/punish/search` → `/combos/new` | #8：3 ／ #12：2 ／ #9：案なし（点検だけ） |
| `M48-01-mock/punish-list.html` | #10（＋ #9 の導線 (ii)） | `/punish/list` | 3 |
| `M48-01-mock/user-select.html` | #21 | ルートなし | 3 |
| `M48-01-mock/tag-color.html` | #22 | `/tags/manage` | 3 ＋ 戻したくなる場面の例 3（推測） |
| `M48-01-mock/settings-log.html` | #17 | `/settings` | 2 |

PNG は 20 枚（レビュー 高-1 の後の実測で `09-now-fr301-toast.png` を 1 枚足した）、合計は完了報告に `du` の出力を貼った（5 MB 以内）。**同じ中身の PNG を 2 枚撮っていた**（#9 の導線 (iii) と (iv) の登録画面。`cmp` でバイト単位の一致を確かめた）ため 1 枚にまとめた。それ自体が「2 つの導線で登録画面は同じ」の証拠である（§3）。

---

## §1 #8 ダメージ 0 ／ ダメージ不明の技

### §1.1 除外する条件と手動確認へ回す条件（HEAD のコードからの全列挙）

**相手の技**（`Scan` の pass 1。上から順に判定し、当たった時点で次の技へ進む）

| 順 | 条件（コードの逐語） | 行き先 | 判定に効く列 |
|---|---|---|---|
| 0 | `isNonPunishableTarget(om)`＝`if m.IsAerial { return true }` ／ `return m.Category == model.MoveCategorySystem && movementSystemCodes[m.Code]` | **完全除外**（手動確認にも出ない） | `is_aerial` ／ `category` ＋ `code`（移動 9 種） |
| a | `if om.Damage != nil && *om.Damage == 0 { continue }` | **完全除外** | `damage` |
| g | `if pruned[om.ID] { continue }` | 除外（「確定反撃のない技なので隠す」で隠した技。解除で戻る） | `combo_punish_prunings`（利用者の操作） |
| b | `if om.Damage == nil` | 手動確認 `unknown_damage`（ダメージ不明） | `damage` |
| c | `if om.IsProjectile` | 手動確認 `distance_dependent`（距離依存） | `is_projectile` |
| d | ガード：`if om.OnBlock == nil` | 手動確認 `data_missing`（データ不足） | `on_block` |
| — | JP：`if justParryExcludedCodes[om.Code] { continue }` | **完全除外**（JP タブだけ。現在 `drive_reversal` だけ） | `code` |
| e | JP：`if om.Recovery == nil` | 手動確認 `data_missing` | `recovery` |
| f | JP：`if *om.Recovery == 0` | 手動確認 `zero_recovery`（硬直データ不定） | `recovery` |
| h | `if adv <= 0 { continue }`（ガード＝`-(*om.OnBlock)`、JP＝`*om.Recovery`） | 候補なし（出ない） | `on_block` ／ `recovery` |
| — | `if len(starters) == 0 { continue }` | 候補なし（出ない） | 自分の始動技の側（下表） |

**自分の始動技**（`buildStarters`）

| 条件（コードの逐語） | 扱い | 判定に効く列 |
|---|---|---|
| `if sm.Damage == nil \|\| *sm.Damage <= 0 { continue } // ダッシュ・構え等は始動になり得ない` | **始動技の候補から外す**（ダメージ 0 も空欄も） | `damage` |
| 地上・ダッシュ経由レーンは `grounded := !sm.IsAerial` | 空中技は地上・ダッシュ経由に載らない | `is_aerial` |
| `startup := candidateStartup(sm)`（`category='target_combo'` ∧ `is_derived` ∧ `startup_basis='standalone'` なら `first_hit_startup`、それ以外は `startup`。返った値が NULL なら地上・ダッシュ経由の候補にしない） | 発生の読み方を変える | `category` ・ `is_derived` ・ `startup_basis` ・ `first_hit_startup` ・ `startup` |
| 地上レーン：`grounded && startup != nil && *startup <= adv` | 発生が有利以内。**`startup` が NULL の行は（`target_combo` に限らず）候補にならない** | `startup` |
| ダッシュ経由レーン：`grounded && totals.DashForward != nil` かつ `slack := adv - *totals.DashForward` が `slack >= DashMinSlack`（4）かつ `*startup <= slack` | 自キャラの前ダッシュの全体が非 NULL のときだけ | 自キャラの `dash_forward` の `total`（`movementTotalsSQL`）・`startup` |
| ジャンプ経由レーン：`totals.JumpForward != nil` かつ `sm.IsAerial && sm.Category == model.MoveCategoryNormal && strings.Contains(sm.Code, jumpHeavyCodePart) && adv >= *totals.JumpForward-JumpSlack`（`JumpSlack`＝4） | ジャンプ強攻撃だけ。発生は判定に使わない | 自キャラの `jump_forward` の `total` ・ `is_aerial` ・ `category` ・ `code` |

**⇒ ダメージ 0 の技は、相手の技としても（条件 a）、自分の始動技としても（`buildStarters` の 1 行目）画面に出ない。** 点辰で始まるコンボは、どの相手の技の下にも現れない。

**⇒ 種別（`category`）は、相手の技の側では条件 0 の移動の判定にだけ効く。** 自分の始動技の側では、ジャンプ経由レーンと `target_combo` の発生の読み方に効く。飛び道具の印（`is_projectile`）は条件 c に、派生の印（`is_derived`）は発生の読み方にだけ効く。

### §1.2 seed の全キャラでの件数（付録 §A.1・§A.2）

母集団＝使い捨ての DB の `moves` 全 3,057 行（31 キャラ）。

| | `damage = 0` | `damage IS NULL` |
|---|---|---|
| 全件 | **200** | **286** |
| うち移動 9 種（条件 0 で先に完全除外） | 0 | 279（9 種 × 31 キャラ） |
| うち空中技（条件 0 で先に完全除外） | 8 | 0 |
| **条件 a ／ b に実際に当たる件数** | **192** | **7** |

**種別ごと**（全 200 ／ 286）

| category | `damage = 0` | `damage IS NULL` | うち移動以外の NULL |
|---|---|---|---|
| special | 123 | 3 | 3 |
| system | 31 | 279 | 0 |
| unique | 29 | 0 | 0 |
| rush_variant | 11 | 0 | 0 |
| super_art | 5 | 0 | 0 |
| target_combo | 1 | 0 | 0 |
| normal | 0 | 4 | 4 |
| critical_art ／ throw ／ drive_impact | 0 | 0 | 0 |

- `system` の 31 件は全キャラの `drive_parry`（ドライブパリィ）である。
- 移動以外の `damage IS NULL` の 7 件＝`lily/condor_wind_light`（弱コンドルウィンド）・`ingrid/vanishing_sun_backward`（サンバニッシュ（後方））・`zangief/standing_light_punch_rapid` ・ `crouching_light_punch_rapid` ・ `crouching_light_kick_rapid`（連打版 3 件）・`blanka/blanka_chan_bomb`（ブランカちゃん爆弾）・`dhalsim/crouching_light_punch_rapid`（連打版）。
- キャラ × 種別の件数表は付録 §A.1（`damage = 0`）と §A.1 の最後の表（`damage IS NULL`）。**`damage = 0` の全 200 件の一覧**（キャラ・id・code・名前・種別・(a)(b) の値）は付録 §A.2。

### §1.3 「コンボの始動になりうる」の事実の印（**判定はしない**）

| 印 | 全 200 件のうち | 注記 |
|---|---|---|
| (a) `move_derivations` の親か子である | **85**（親 44 ／ 子 47。両方 6） | 派生を表す表は `move_derivations` だけ（`migrations/000001_init_schema.up.sql`）。**連打キャンセルは表ではなく `moves.chain_cancel_total` の列で表す**（`DES-003` の定義＝非 NULL であること自体がチェーングループ員であることを兼ねる）。非 NULL は全 93 行、**`damage = 0` の 200 件では 0 行**（`damage IS NULL` では連打版の 4 行。付録 §A.2 の `q7`）。キャンセル（必殺技キャンセル等）を表す列・表は無い（`moves` の列一覧＝付録 §A.0 の出力の元になった `pragma_table_info('moves')`＝`id` 〜 `first_hit_startup` の 23 列を見た）。初版は `chain_cancel_total` を落としていた（レビュー 中-1） |
| (b) `on_hit > 0` | **1**（`jamie/tenshin` 点辰） | `on_hit` が NULL＝195 ／ 0 以下＝4 |
| (a) かつ (b) | 0 | — |

`on_hit` が NULL でない 5 件＝`jamie/tenshin`（+8）・`dee_jay/funky_dance_feint`（-3）・`kimberly/step_up_backward` ・ `step_up_neutral` ・ `step_up_forward`（いずれも -10・空中技）。

### §1.4 ジェイミーの「ノーマル点辰」

- **seed に「ノーマル点辰」という語は無い。** 公式名のプリセット（`official_ja_move`）で「点辰」を含むのは 2 行＝`tenshin`「点辰」と `tenshin_od`「OD点辰」。⇒ 開発者の言う「ノーマル点辰」は `tenshin`（OD でない方）と読んだ（推測：OD 版との対で「ノーマル」と呼んだ）。

| 列 | `tenshin`（id 1527） | 比較：`tenshin_od`（id 1526） |
|---|---|---|
| category | special | special |
| damage | **0** | 682 |
| startup ／ active ／ recovery ／ total | 8 ／ 2 ／ 52 ／ 61 | 8 ／ 2 ／ 52 ／ 61 |
| on_hit | **8** | NULL |
| on_block | NULL | NULL |
| is_projectile ／ is_aerial ／ is_derived | 0 ／ 0 ／ 0 | 0 ／ 0 ／ 0 |
| (a) `move_derivations` | **親でも子でもない** | — |
| 相手の技としての行き先 | **条件 a で完全除外** | ガード＝条件 d で手動確認 `data_missing`（`on_block` NULL） |
| 自分の始動技としての行き先 | **`buildStarters` で候補外** | 候補になりうる（`damage` 682） |

- 出所：`character_data/jamie.csv` 89 行目（`jamie,tenshin,special,点辰,8,2,52,61,8,,0,…`）と使い捨ての DB。`raw_data` は NULL、`notes` は空。
- **⇒ 点辰は「ダメージ 0 の集合」に入っている。(a) は無し、(b) は +8（全 200 件で唯一の正の値）。**

### §1.5 除外を入れた経緯（逐語）

| 時点 | 文書（出所） | 逐語 |
|---|---|---|
| 2026-07-22 | `docs/instructions/phase3/M18-02-design-outline.md` §3 の表の行 a | 「**相手技の `damage = 0`** \| **走査対象外・画面に出さない** \| 開発者指示 2026-07-22＝ダメージのないキャラ固有 move はガード後の反撃対象にならない」 |
| 同 | 同 §3 の直後 | 「**自技（子＝始動技）側にも同じ考え方を適用**：`damage=0` の自技（ダッシュ・構え等）は確定反撃の始動になり得ないため、子の候補から除外します。」 |
| 同 | 同 §3「a と e の関係」 | 「a を先に適用すると、e の対象 11 件のうち移動・構え系（`sprint`／`quick_dash`／`emergency_stop`／`genius_at_play`／`denjin_charge`／`condor_wind_light` 等）の多くは **damage=0 で先に落ちる**見込みです。」 |
| `M18-02` 指示書 | `docs/instructions/phase3/M18-02-punish-search.md` §4.3.2 の行 a ／ §4.3.3 | 「`damage = 0` \| **完全除外**（画面に出さない）＝ダメージのないキャラ固有 move はガード後の反撃対象にならない（開発者確定）」 ／ 「自キャラの `moves` から、**共通条件＝`damage > 0`**（ダッシュ・構え等は始動になり得ない）。」 |
| `M18-02` 完了 | `docs/progress/phase3/M18-02-completion-report.md` の実測表 | 「`damage = 0`(規則 a・完全除外) \| **29** \| テスト対象に実在」 |
| 2026-09-10 | `docs/change-notes/phase4/CHANGE-176-notification.md` §2.3（`DES-005` §5.20 にも同文） | 「\| **`damage = 0`** \| **完全除外**（画面に出ない） \|」 ／ 「**★★★否定の記述に注意する＝「データが無いので走査に出ない」は成り立たない。⇒ NULL は「出ない」ではなく「手動確認レーンに出る」である**（計測点 `M-155`）」 |
| 2026-09-10 | `docs/process/parallel-board.md` の `M-155` 行 | `M31-04` 指示書が `recovery` を列に入れない案の帰結を「データが無いので走査に出ない」と書いたが、実装は手動確認 `data_missing` へ出していた、という事象。**ダメージ 0 の話ではない** |

**「ダメージ 0 だがコンボ始動になる技」を意識していたか**：**書かれていない。** 探した場所と語＝`docs/instructions/phase3/M18-02*`・`docs/progress/phase3/M18-02-completion-report.md`・`docs/progress/phase3/m18-02-review.md`・`docs/change-notes/`（全体）・`docs/design/05-screen-design.md`・`docs/process/parallel-board.md` を、「コンボ始動」「始動になり」「始動になる」「ダメージのない」「damage=0 の」「点辰」で検索した。当たったのは、上の表の 2 文（「ダッシュ・構え等は始動になり得ない」）と、`M48` の資料（`M48-overview`・ボード `D-1004`・`D-1008`・`followup-backlog.md` の `punish-absent-move-has-two-different-causes`）だけである。**⇒ 除外の根拠として書かれているのは「ダメージのないキャラ固有 move はガード後の反撃対象にならない」（相手の技の側）と「ダッシュ・構え等は始動になり得ない」（自分の始動技の側）であり、例に挙がっているのは移動・構え系だけである。**

### §1.6 `M32-02` の記録 A-9 が何を意識して書かれたか

- **A-9 の逐語**（`docs/progress/phase4/M32-02-completion-report.md` §4.1）：「\| **A-9** \| ch20 \| 「出てこない」の理由が 2 通りある \| **`damage = 0` は完全除外、`damage IS NULL` は手動確認レーンへ、と行き先が違うのに画面では区別が付かない。⇒ 「出てこない＝データが無い」という自然な推論が成り立たないことを、名指しで否定する必要があった**（`DES-005` §5.20 が計測点 `M-155` として同じ取り違えを記録している） \|」
- **前後の記述**：同 §4 の冒頭「**★仕分けていない**（A-5）。「直す ／ 直さない ／ 判断が要る」は設計卓の手番である。**⇒ 事実と根拠だけを出す。**」。§4.1 の見出しは「説明が長くなった箇所」。
- **説明書の該当箇所**（`docs/usermanual/tacpendium-readme.html`。**HEAD では `id="ch19"`「確定反撃サーチ（探す）」の中**＝L947・L950。`M32-02` 当時は ch20 で、その後に章番号が振り直された。**HEAD の `id="ch20"` は「確定反撃マイリスト（使う）」である**）。HTML の逐語：「`<b>「出てこない＝データが無い」ではありません。</b>データが足りない技はこちらの欄に出ます。`」／「`<p>ダメージが <code class="path">0</code> の技は候補に出ません。ダメージが<span class="t">入っていない</span>技は「ダメージ不明」として手動確認の欄へ回ります。<span class="t">この 2 つは別の扱い</span>です。</p>`」（初版はマークアップを落として「逐語」と書いていた＝レビュー 中-4）
- **レビュー**（`docs/progress/phase4/m32-02-review.md`）：「`A-1` `A-6` `A-9` のように「**画面からは観測できない**」という形で粗を言語化しており、単なる感想になっていない。」
- **⇒ 文書から読めること**：A-9 は「0 と NULL で行き先が違うのに、画面で区別が付かない」という**見え方の粗**として書かれた。引いている根拠は `DES-005` §5.20 と `M-155`（否定の記述の取り違え）である。
- **⇒ 文書からは読めないこと**：A-9 が「ダメージ 0 だがコンボ始動になる技」（点辰など）を意識して書かれたかどうか。**A-9 にも、その前後にも、説明書の該当章（HEAD の ch19）にも、レビューにも、始動・点辰・特定の技の名前は出てこない。** 「記載時のミスか」についても、**文書からは読めない**（A-9 の記述そのものは HEAD のコードと一致している＝§1.1 の条件 a・b）。

---

## §2 #12 手動確認へ回る判定

### §2.1 手動確認へ回る条件（全列挙）

§1.1 の条件 b・c・d（ガード）・e・f（JP）の 5 つだけである。**判定に効く列は `damage`（空欄）・`is_projectile`・`on_block`（ガードの空欄）・`recovery`（JP の空欄と 0）の 4 列。** 種別（`category`）は手動確認への振り分けに効かない（効くのは条件 0 の完全除外だけ）。**推測：** 開発者の記憶「種別などでも見ていた」に当たりうるのは、(1) 相手の技の側の条件 0（`category='system'` の移動 9 種の完全除外。手動確認ではない）と、(2) 自分の始動技の側の `category` の判定（ジャンプ経由レーンの `category=normal`、`target_combo` の発生の読み方＝§1.1）である。どちらを指すかは文書から読めない。

### §2.2 条件ごとの件数（全 3,057 行を母集団に、`Scan` と同じ順で数えた）

| ガードタブ | 件数 | | JP タブ | 件数 |
|---|---|---|---|---|
| 0 完全除外（空中・移動） | 506 | | 0 完全除外（空中・移動） | 506 |
| a 完全除外（ダメージ 0） | 192 | | a 完全除外（ダメージ 0） | 192 |
| **b ダメージ不明** | **7** | | **b ダメージ不明** | **7** |
| **c 距離依存** | **184** | | **c 距離依存** | **184** |
| **d データ不足（`on_block` 空欄）** | **204** | | — 完全除外（`drive_reversal`） | 31 |
| h 有利 ≤ 0 | 529 | | **e データ不足（`recovery` 空欄）** | **28** |
| 走査に進む | 1,435 | | **f 硬直データ不定（`recovery = 0`）** | **25** |
| | | | 走査に進む | 2,084 |
| **手動確認の計** | **395** | | **手動確認の計** | **244** |

- **API で突き合わせた**：自キャラ＝リュウ、相手＝31 キャラ全員について `GET /api/punish-finder` を呼び、手動確認レーンの理由ごとの件数を足した結果が上表と一致した（ガード＝`unknown_damage` 7 ／ `distance_dependent` 184 ／ `data_missing` 204、JP＝7 ／ 184 ／ 28 ／ `zero_recovery` 25。付録 §A.4）。手動確認は相手の技だけで決まる（自キャラに依らない）。
- 1 回目の突き合わせは、キャラの id を 1〜31 と決めつけて呼んだため件数が合わなかった（実際の id は 1・5〜34）。id を DB から引いて呼び直した。

**種別ごと**（手動確認に回った行）

| 行き先 | 種別の内訳 |
|---|---|
| b ダメージ不明（7） | normal 4 ／ special 3 |
| c 距離依存（184） | special 159 ／ super_art 24 ／ critical_art 1 |
| d ガードのデータ不足（204） | special 92 ／ throw 79 ／ super_art 13 ／ target_combo 10 ／ critical_art 4 ／ rush_variant 3 ／ unique 3 |
| e JP のデータ不足（28） | special 17 ／ target_combo 8 ／ super_art 3 |
| f 硬直データ不定（25） | special 20 ／ super_art 4 ／ target_combo 1 |

キャラ別の件数は付録 §A.3。

**重なり**（条件の順を無視して、1 つの技が複数の条件に当たる件数。母集団＝条件 0 で除外されない 2,551 行）

| 重なり | 件数 |
|---|---|
| `damage IS NULL` かつ `is_projectile` | 1（`blanka_chan_bomb`。b が先に当たる） |
| `damage IS NULL` かつ `on_block IS NULL` | 7（7 件すべて。b が先に当たる） |
| `is_projectile` かつ `on_block IS NULL` | 45（c が先に当たる） |
| `is_projectile` かつ `recovery = 0` | 111（c が先に当たる＝`M18-02` の条件 f「`recovery = 0` かつ `is_projectile = 0`」どおり） |
| `damage = 0` かつ `on_block IS NULL` | 185（a が先に当たり、手動確認に出ない） |
| `damage = 0` かつ `recovery IS NULL` | 22（同上） |

条件ごとの素の件数（順を無視）＝`damage IS NULL` 7 ／ `is_projectile` 188 ／ `on_block IS NULL` 437 ／ `recovery IS NULL` 54 ／ `recovery = 0` 236。

### §2.3 手動確認へ回った技を利用者が直す手段

- **技データの編集画面はナビから外れている**（`web/src/components/Header.tsx` の注記「技データの是正はマイグレーションで行う」。`D-892`）。確定反撃サーチから `/moves/edit` への導線は 0 件（`M44-01` §3 #15 と同じ）。
- **データの誤りの窓口はメールである**（`D-994`）。**窓口を表で示している正本は `CONTRIBUTING.md` §2**（「**フレームデータの誤りの指摘** ｜ メール …（`SECURITY.md` §5）」）。`README.md` は `CONTRIBUTING.md` へのリンクを置き、`SECURITY.md` は §5 のメールを示す（「データの誤りは脆弱性ではない。§5 のメールで指摘すること」）。初版は `CONTRIBUTING.md` を落としていた（レビュー 低-1）。
- **⇒ アプリの画面には、データの誤りをどこへ知らせるかの案内が無い。** 探した場所と語＝`web/src`（`*.ts` ・ `*.tsx` ・ `*.json`。テストを除く）を「メール」「窓口」「お問い合わせ」で検索して 0 件。「mailto」は 1 件（`web/src/features/navigation-guard/linkClick.ts` のコメント＝案内ではない）。「技データ」は 4 ファイルに在り、コメント 2 件（`Header.tsx`・`MovesEditGridPage.tsx`）と、技データが未投入のキャラの注意 3 件（`IntakeHelperPage.tsx` の 2 件・`web/src/features/intake/prompt.ts` の 1 件）で、誤りの案内ではない。
- **画面に在る案内の文言（逐語）**：
  - `PunishSearchPage.tsx`（**相手を選ぶ前にだけ出る**）：「フレームデータに基づく候補です。データが未整備の技は「自動判定できない相手技」に回ります(消さずに残します)。」／「距離は判定していません。フレーム上は届いても、実際の間合いでは届かないことがあります。実戦で確かめ、採用/不採用を記録してください。」
  - 手動確認の行の札（`web/src/constants/punish.ts` の `PUNISH_REASON_LABELS`）：「距離依存」「データ不足」「ダメージ不明」「硬直データ不定」。
  - 撮影：`M48-01-mock/punish-search.html`（`08-now-search-no-opponent.png` ・ `12-now-manual-lane.png`）。

---

## §3 #9 パニッシュカウンター版を作る操作と、2 つの「新規登録」

**すべて使い捨ての DB で実際に操作し、保存の後の採用の状態を `GET /api/punish-list?self=1&opp=5&guard=block`（リュウ対ケン）で読んだ**（付録 §A.6）。

| 導線 | 画面の置き場 | ボタンの文言（逐語） | 保存後に採用されるか（実測） | 設計書の定め |
|---|---|---|---|---|
| (i) ツリーから PC 版を作る | 探す画面 → 相手の技 → 自分の始動技 → コンボの行 | 「パニッシュカウンター版を作る」 | **される**。コンボ #1（通常）から #7（`punish_counter`）が生まれ、強昇龍拳に採用された。トースト「パニッシュカウンター版を作成しました」 | `Materialize` の注記「combo_punishes を同時作成(裁定7)」 |
| (ii) マイリストの ① から PC 版を作る | マイリスト → 区分を判定できない反撃 → ① | 「パニッシュカウンター版を作る」 | **される**。コンボ #2 から #6 が生まれ、弱昇龍拳に採用された。#2 の弱昇龍拳への採用は外れた | 同上 ＋ 「基底コンボの採用(と同キー curation)を解除し、マイリスト第3セクション…から外す」 |
| (ii') 既に一致する PC 版がある（FR301） | **画面から届く**（下の注）。1 回目は API を直接呼び、2 回目（レビュー 高-1 の後）は画面から押した | 「パニッシュカウンター版を作る」 | **されない**。API：`{"comboId":6,"alreadyExisted":true}` が返り、#2 の中昇龍拳への採用だけが外れ、中昇龍拳の採用は 0 件になった。画面：カウンター版 #11 の［パニッシュカウンター版を作る］→ トースト「この確定反撃は既に登録されています」→ #11 の OD昇龍拳への採用だけが外れ、**OD昇龍拳の採用は 0 件になった**（既存の PC 版 #12 は OD昇龍拳に採用されない） | `Materialize` の注記「生成せず既存 id を返す(§4.5-3)。…ただし入力キューは処理する…基底の採用を解除し第3セクションから外す」 |
| (iii) ツリーから新規登録 | 探す画面 → 相手の技 → 自分の始動技の下 | 「このコンボを新規登録する」 | **されない**。保存（201・コンボ #8）の後に `POST /api/combo-punishes` は呼ばれなかった。トースト「「強昇龍拳」向けのコンボを保存しました。確定反撃への採用は探す画面で行えます」 | `DES-005` §5.20：「**しない**。保存後、探す画面で利用者が明示的に採用する」 |
| (iv) 手動確認から登録 | 探す画面 → 自動判定できない相手技 → 技の行 | 「手動で確定反撃を登録」 | **される**。保存（201・コンボ #9）の直後に `POST /api/combo-punishes {"comboId":9,"opponentMoveId":813}` → 204。弱波動拳に採用された。トースト「「弱波動拳」への確定反撃を登録しました」 | `DES-005` §5.20：「**する**。保存後に既存 `POST /api/combo-punishes` を呼ぶ」／「この非対称は意図的であり、揃えてはならない。」 |

- **開発者の問い「登録＋採用が同時であるか」への答え**：**PC 版を作る操作（(i)・(ii)）は、新しく作ったときは同時である**（サーバが 1 つのトランザクションで `InsertPunish` する＝`internal/service/combo/service.go` の `Materialize`）。**ただし既に一致する PC 版がある場合（(ii')）は同時でない**——既存の PC 版を採用せず、元のコンボの採用だけを外す。結果として、その相手の技の採用が 1 件減る（今回は 0 件になった）。トーストは「この確定反撃は既に登録されています」（`PunishTree.tsx` ・ `PunishList.tsx` の `doMaterialize`）。
- **(ii') に画面から届くか**：**届く（実測。付録 §A.13）。** 同じ元コンボから 2 回目を押す経路は無い（マイリストでは PC 版が既にある元コンボは「別枠」に移り「確定反撃の採用を解除」しか出ない＝`PunishList.tsx` の `section === "convertible"`。探す画面では「変換済み」に畳まれる＝`PunishTree.tsx` の `!materialized`）。**しかし別の元コンボからは届く。** 重複検査 `VAL-C02` のキーは `hit_type` を含むため、**同じレシピの「通常」と「カウンター」は両方とも本登録できる**。`Materialize` はどちらも変換の対象にし、`hasMaterializedVersion` は元コンボの id で引くので、通常版から PC 版を作ってもカウンター版のボタンは消えない。**⇒ 通常版（#10）を中昇龍拳へ、カウンター版（#11）を OD昇龍拳へ採用し、マイリストの ① から順に［パニッシュカウンター版を作る］を押すと、2 回目が FR301 に入り、OD昇龍拳の採用が 0 件になった。** 初版は「画面から届く経路はほぼ無い」と推測で書いていた（レビュー 高-1 で是正）。
- **(iii) と (iv) の登録画面は同じに見える**：2 つの導線で開いた登録画面の PNG がバイト単位で一致した（`09-now-editor-both-paths.png`）。違いは保存後のトーストだけ（`M44-01` §3 #10 の記録どおり）。
- **(iii) で保存したコンボ #8 はツリーに現れなかった**：撮影の手順でレシピを「パリィドライブラッシュ」1 手（技ではない手）にしたため、始動技が決まらない（`starterMoveId` が NULL）。**実利用で起きる形ではない**（撮影の手順の都合）。(iv) の #9 は「しゃがみ中K」1 手で、強昇龍拳の下に「確定反撃に採用」（未採用）で現れた。

---

## §4 撮影 ＋ 案（#1・#10・#21・#22）

### §4.1 #1 表示列の既定（`M48-01-mock/column-default.html`）

| 列 | 中身 |
|---|---|
| 場面 | (1) コンボ一覧の［表示列］を開く＝(A) 一度も触っていない。(2)［備考］を一度付けて外し、再読み込みして開く＝(B)。**(A) と (B) は画面上まったく同じ**だが、(B) は 9 列ぶんの保存値を持つ。(3) 実際に起きた例＝`M24-03`（2026-08-26）で［備考］［セットプレイ数］の既定を OFF にした。それより前に一度でも触った人には 2 列が出たまま＝(C)。(C) は、その保存値をブラウザへ置いて再現した（撮影のためにブラウザの保存値だけを書いた。DB は触っていない） |
| 今の画面 | `01-now-a-untouched.png` ／ `01-now-b-touched.png` ／ `01-now-c-old-saved.png`。保存値（付録 §A.8）＝(A) `null` ／ (B) 9 列の全体（`memo:false`）／ (C) 9 列の全体（`memo:true`）。列見出し＝(A)(B) は同じ 10 列、(C) は「備考」「セットプレイ数」が増えた 12 列。［リセット］で保存値が `null` に戻る |
| 今でも成り立つか | **成り立つ**（`M44-01` §3 #1 と同じ）。`useColumnVisibility` は `loaded ? { ...DEFAULT_COLUMN_VISIBILITY, ...loaded } : DEFAULT_COLUMN_VISIBILITY` で、保存は 9 列の全体を書く（`updateVisibility` → `storage.save(next)`）。メニューはチェックと「リセット」だけ。`DES-005` §5.4 も「**★★既定は初回のみ効く。** …一度でも列を触った環境では備考列が出たままになる」と書く |
| 案 | A：メニューの中に「既定から変更しています（列名）」と「既定に戻す」を出す ／ B：保存するのを既定と違う列だけにする（見た目は変えない。**既存の保存値は 9 列の全体なので既存の利用者には効かない**）／ C：直さない |
| 触る面 | A＝`ColumnVisibilityMenu.tsx`・`useColumnVisibility.ts`・`ja.json`/`en.json`（`comboList.filter.resetColumns` ほか）／ B＝`useColumnVisibility.ts`（保存の形。キーの版上げか読み替え＝`web/CLAUDE.md` §1 の台帳）／ C＝なし |

### §4.2 #10 確定反撃マイリストの第 3 セクション（`M48-01-mock/punish-list.html`）

| 列 | 中身 |
|---|---|
| 場面 | (1) 探す画面で、ヒット種別が「通常」「カウンター」のコンボを［確定反撃に採用］する。(2) マイリストを開き、黄色い「区分を判定できない反撃」を押す＝(前)。(3) 1 本のコンボを 2 つの相手技に採用していた場合、片方で［パニッシュカウンター版を作る］を押す＝(後) |
| 今の画面 | `10-now-a-before.png`（① 反撃に転用可能 2 件 ／ ② 再利用可能 1 件）／ `10-now-b-after.png`（① の見出しが消え、「※ パニッシュカウンター版が既にあるコンボ 1 件は ① に出していません。採用を解除したい場合はこちらから操作できます。」の枠と ② が並ぶ） |
| 今でも成り立つか | **成り立つ（`M44-01` §3 #11 の記録から変わっていない）**。`M44-01` §3 #11（2026-09-23）の逐語＝「**成り立つ（一部緩和）**。入れ子は 3 段のままである。別枠には「採用を解除したい場合はこちらから操作できます」の一文がある（`PunishList.tsx`）」。HEAD でも同じ一文があり、入れ子の段も同じである（開発者の言う「解決済みの可能性」には当たらない）。**そのうえで、記録と形が違う点と、新しく見えた点がある**：入れ子は「区分を判定できない反撃」→ ① ／ 別枠 ／ ② → 相手の技 → コンボ、のまま。**`M32-02` A-11 の「折りたたみ別枠」は HEAD の形と違う**＝別枠は単独では折りたためない（`PunishList.tsx` の `punish-unclassified-already-materialized` は見出しの無い `div` と `p`。折りたためるのはセクション全体と、各相手技の行）。別枠は ① と ② の**間**に置かれた兄弟であり、① の中ではない。**新しく見えた事実**：① が 0 件になると ① の見出しごと消え、見出しの無い枠が「① に出していません」と ① を指して話す（`10-now-b-after.png`）。また、`PunishList.tsx` の注記は別枠を「★通常は materialize が基底の採用を外すため 0 件である。」と書くが、**1 本のコンボを 2 つ以上の相手技に採用していれば、1 回の変換で必ず 1 件以上になる**（今回の見本がその形。`Materialize` は変換した相手技の採用だけを外す＝`RemovePunishLink(ctx, tx, input.BaseComboID, input.OpponentMoveID)`） |
| 案 | A：3 つを同じ段の見出しにそろえる（別枠に「③ パニッシュカウンター版を作成済みの元コンボ — 採用の解除だけできます」の見出し。① が 0 件でも見出しを残す）／ B：別枠をやめ、① の中に「PC 版作成済み」の札を付けて並べる（段を 1 つ減らす）／ C：直さない |
| 触る面 | A＝`PunishList.tsx`（別枠の見出しと、① の空のときの表示。文言は直書き）／ B＝`PunishList.tsx` の `splitUnclassified` と描画（① の件数の意味が変わる）／ C＝なし |

### §4.3 #21 ユーザー選択（`M48-01-mock/user-select.html`）

| 列 | 中身 |
|---|---|
| 場面 | (1) 2 人目の利用者を作る（1 人だけのときは自動で選ばれ、この画面は出ない＝`CurrentUserProvider.tsx`）。(2) アプリを開く →「だれとして使いますか」→ 名前を押す → コンボ一覧。(3) **再読み込み（F5）すると、同じ URL（`/combos`）のまま「だれとして使いますか」に戻る** |
| 今の画面 | `21-now-a-select.png` ／ `21-now-b-selected.png` ／ `21-now-c-after-reload.png`。画面の文は「だれとして使いますか」「選んだ名前で、タグやプリセットが分かれます。あとから選び直せます。」だけ |
| 今でも成り立つか | **成り立つ**（`M44-01` §3 #24 と同じ）。選んだ人は `useState<number \| null>(null)` にだけ持つ。コードの注記「★これは欠陥ではなく、採った案の帰結である。」（案 α＝`D-401`・`CHANGE-113` §7-1）。`DES-005` §5.3「**★選んだ利用者は保持しない。** **画面を再読み込みすると本画面へ戻る**（`DES-002` §8）。**★これは欠陥ではない**」 |
| 案 | A：選択画面に 1 行「画面を再読み込みすると、もう一度ここで選びます（選んだ人は保存していません）。」／ B：タブを開いている間だけ覚える（sessionStorage。**`DES-002` §8 の案 α を変える判断**）／ C：直さない |
| 触る面 | A＝`UserSelectScreen.tsx`・`ja.json`/`en.json`（`user.select.*`）／ B＝`CurrentUserProvider.tsx`・`web/CLAUDE.md` §1 の台帳・`DES-002` §8 ／ C＝なし |

### §4.4 #22 タグのカテゴリと色（`M48-01-mock/tag-color.html`）

| 列 | 中身 |
|---|---|
| 場面 | (1) タグ管理で、カテゴリ「用途」・色「赤」のタグ「大会で使う」の［編集］を押す。(2) カテゴリ欄と色の HEX 欄を空にする（色のパレットに「なし」は無い＝`TagColorPalette` の 10 色）。(3)［保存］→ **「タグを更新しました」と出るが、カテゴリと色は元のまま** |
| 今の画面 | `22-now-a-table.png` ／ `22-now-b-dialog-cleared.png` ／ `22-now-c-after.png`。**画面が送った中身は `{"name":"大会で使う"}` だけ**（付録 §A.9） |
| 今でも成り立つか | **成り立つ**（`M44-01` §3 #25 と同じ）。`useTagFormDialog.ts` の `category: values.category \|\| undefined` ／ `color: values.color \|\| undefined` で空欄が送信から落ち、`repository.go` の `Update` は `nil` の列を `SET` しない。**新しく確かめた事実**：API は**空文字なら受け付けて空文字を書く**（`PATCH {"category":"","color":""}` → 200・`"category":"","color":""`。付録 §A.9）。`null` は変更なし。空文字を入れた行は、表でカテゴリが**空白**になり「―」にならない（`TagListTable.tsx` が `tag.category ?? t("tag.table.none")` で、`??` は空文字を「―」にしない）。色は「―」になる（`tag.color ? … : none`） |
| 案 | A：「未設定に戻す」を選べるようにする（カテゴリ欄の「消す」・色の「なし」）／ B：戻せないことを画面で先に言う ＋ 何も変わらない保存で「更新しました」と出さない ／ C：直さない |
| 触る面 | A＝`useTagFormDialog.ts`・`TagFormDialog.tsx`・`TagColorPalette.tsx`・`internal/repository/tag/repository.go`（空文字を NULL として書くか）。**`CHANGE-172` §2・`DES-006` §5 の「戻せない＝仕様」（2026-09-08 開発者判断＝「未設定へ戻す処理はいらない」）を覆す判断になる** ／ B＝`TagFormDialog.tsx`・`ja.json`/`en.json`（`tag.form.*`）／ C＝なし |

**戻したくなる場面の例（推測）**

1. **推測：** 取り込んだタグや試しに作ったタグに色を付けた後、「色で目立たせたいのは一部だけ」と思い直し、他のタグを灰色（未設定の表示色 `UNSET_TAG_COLOR_FALLBACK` ＝ `#9CA3AF`）へ戻したくなったとき。ただし、新しく作るタグは画面の既定で青（`DEFAULT_TAG_COLOR`）になる。
2. **推測：** カテゴリ欄に仮の分類名を入れた後、分類をやめたくなったとき。**ただし事実として、HEAD で利用者が付けたカテゴリが出るのはタグ管理の表だけである**（`web/src` で `category` を読むのは、マイコンボの状態 `mycombo_status` の判定と、タグ管理の表示だけ。一覧・選択・書き出しで分類に使っている箇所は無い）。⇒ 戻せなくても困る場面はほぼ無い、というのが製造の読み（推測）。
3. **推測：** カテゴリに打ち間違いがあり、消したくなったとき（別の文字へ書き換えることはできる）。

---

## §5 #17 設定画面のログファイルのパス（`M48-01-mock/settings-log.html`）

1. **表示の文字列**：「ログファイルパス:logs/tacpendium.log」（撮影 `17-now-details.png`）。**出所は設定ファイルに書かれた値そのまま**＝`GET /api/config` の `logging.file`（`internal/api/config/handler.go` が `cfg.Logging.File` を返す）。既定値は `internal/config/config.go` の `defaultLoggingFile = "logs/tacpendium.log"` と `config.toml.example` の `file = "logs/tacpendium.log"`。
2. **何を基準にした相対か**：ログを書くのは `internal/infra/log/log.go` で、`config.ResolveAppPath(cfg.File)` により**実行ファイルの置き場**（`internal/config/basedir.go` の `AppBaseDir`）を基準に解決する。`go run` ・ `go test` のときだけ作業ディレクトリ基準（実行ファイルが `go-build*` の下に在るとき）。`ResolveAppPath` の注記は、解決した値を `cfg` へ書き戻すことを禁じている（書き戻すと `PUT /api/config` で `config.toml` へ焼き付く）。**⇒ 画面は解決する前の値を出している。**
3. **配布物で届くか（実測）**：ビルドした実行ファイルを `$S/distdir/` に置き、同じ場所に `config.toml`（ポートだけ 47362 に変えた）を置いて、作業ディレクトリを `$S/elsewhere/` にして起動した（付録 §A.10）。**ログは `$S/distdir/logs/tacpendium.log` にでき、`$S/elsewhere/logs/` には無かった。** 画面（`GET /api/config`）は `logs/tacpendium.log` のまま。**⇒ 表示の相対パスは、実行ファイルの置き場を基準に読めば届く。作業ディレクトリ（ショートカットの「作業フォルダ」等）を基準に読むと届かない。画面はどちらの基準かを示していない。** 不具合というより表示の問題として §8 に置いた。
   - 注：本実測は Linux のコンテナで行った。Windows の配布物（`make build` の `-tags=embed_web`）では確かめていない。同じ `ResolveAppPath` を通るため同じ振る舞いになると読んだ（推測）。
4. **バージョン表示の出所**：`GET /api/health` の `version`＝`internal/api/health/handler.go` の定数 `const Version = "0.1.0"`。`SettingsSectionDetails.tsx` が画面を開いたときに取りに行き、読み込み中は「...」を出す。ビルド時に値を差し替える仕組みは無い（`Makefile` の `-ldflags` は `WINDOWS_GUI_LDFLAGS := -H=windowsgui` だけで、`Version` を差し替えない）。

**★`M42-03` の変更は見ていない**（指示書 §4.5）。上はすべて基点 `cf4a470` の事実である。

---

## §6 開発者が決める問い

| # | 何を決めるか | 決めないと何が止まるか | 製造の推し |
|---|---|---|---|
| **Q1**（#8） | ダメージ 0 の技の扱いを変えるか。選択肢＝(A) 除外した件数を画面に出す ／ (B) ダメージ 0 でも当てた後に有利が付く技（seed では点辰の 1 件だけ）を手動確認へ回す ／ (C) 直さない。**(B) を選ぶ場合、自分の始動技の側（点辰で始まるコンボ）も同じにするか** | #8 を `M48-03` に入れるか閉じるかが決まらない | **推し：(C) 直さない**（ただし Q2 の答えによる）。根拠＝§1.3 で「(a) 派生を持つ」かつ「(b) 当てて有利」の技は 0 件、(b) だけでも 1 件。除外の根拠（§1.5）は「ガード後の反撃対象にならない」である。点辰（コマンド `63214K`）を相手の技としてガードする場面が要るかどうかは、製造には判定できない。**自分の始動技の側で点辰始動のコンボが出ないことは、開発者の実感で決めてほしい** |
| **Q2**（#8） | 点辰の `damage = 0` は正しい値か（seed の値の問題か）。§1.4 のとおり、点辰は「ダメージ 0 だが当てると +8」の唯一の技である | Q1 の (B) の要否が決まらない。値が誤りならマイグレで直す別の作業になる | 推しなし（開発者のドメイン知識が要る） |
| **Q3**（#8） | A-9 の意図を追うのをここで止めてよいか。**文書からは読めない**（§1.6） | #8 の「記載時のミスか」の問いが閉じない | **推し：止めてよい**。A-9 は HEAD の実装を正しく述べており、始動技の話は A-9 のどこにも無い |
| **Q4**（#12） | 手動確認へ回る判定（§2.1 の 5 条件）を見直すか。**種別で振り分けている条件は無い**（種別が効くのは完全除外の条件 0 だけ） | #12 の「見直すべきもの」の有無が決まらない | **推し：判定は見直さない**。見直す候補として見えたのは §8 の 2 件（ダルシムのヨガファイア等の `is_projectile=0`、`drive_parry` の記述）で、どちらも判定ではなくデータか文書の問題である |
| **Q5**（#12） | 手動確認レーンに「データの誤りはどこへ」の案内を 1 行出すか。選択肢＝(A) 出す（README の連絡先へ）／ (B) 直さない | #12 を `M48-03` に入れるか閉じるかが決まらない | **推し：(A)**（案内先は `CONTRIBUTING.md` §2 の窓口）。根拠＝`D-892` で画面から直す手段が無くなり、`D-994` で窓口がメールに決まったが、アプリの画面にはそのどちらも出ていない（§2.3） |
| **Q6**（#9） | 既に一致する PC 版がある場合（§3 の (ii')）、既存の PC 版をその相手の技へ採用するように変えるか | `M48-03` の #9（ボタンの書き分け）の中身が決まらない。変えないなら、トーストの「既に登録されています」が「この相手の技にも採用済み」と読める問題が残る | **推し：採用するように変える**（「登録＋採用が同時」という開発者の期待どおりにする）。根拠＝同じレシピの通常版とカウンター版を両方採用して順に変換する、という普通の操作で届き、採用が黙って 1 件減る（§3 の実測）。トーストは「既に登録されています」で、減ったことは画面に出ない |
| **Q7**（#1） | 表示列を直すか。選択肢＝A ／ B ／ C（§4.1） | #1 が `M48-02` に入るか閉じるかが決まらない | **推し：A**。根拠＝(A)(B) が画面上同じに見えるのが問題の芯であり、A はそこに直接効く。B は既存の利用者に効かない |
| **Q8**（#10） | 第 3 セクションを直すか。選択肢＝A ／ B ／ C（§4.2）。**A を選ぶ場合、見出しの順（①③② か ①②③ か）は好み** | #10 が `M48-03` に入るか閉じるかが決まらない | **推し：A**。根拠＝「① に出していません」が見出しの消えた ① を指す形（§4.2 の新しい事実）は、**A では見出しを残すことで消え、B では別枠が無くなるので消え、C では残る**。A は画面の段の組み方を変えずに消せる（B は ① の件数の意味が変わる） |
| **Q9**（#21） | ユーザー選択を直すか。選択肢＝A ／ B ／ C（§4.3） | #21 が `M48-02` に入るか閉じるかが決まらない | **推し：A**。B は `DES-002` §8 の案 α を変える判断になる |
| **Q10**（#22） | タグのカテゴリと色を直すか。選択肢＝A ／ B ／ C（§4.4）。**A は 2026-09-08 の開発者判断を覆す** | #22 が `M48-02` に入るか閉じるかが決まらない | **推し：B**。根拠＝利用者のカテゴリは表示にしか使われておらず（§4.4 の例 2）、戻せないこと自体の実害は小さい。一方、何も変わらない保存で「タグを更新しました」と出るのは、押した人に「戻せた」と誤解させる |
| **Q11**（#17） | ログファイルのパスをどう出すか。選択肢＝(A) 解決した絶対パスを出す ／ (B) 今の値に「アプリの置き場所から」と添える | `M48-04` の #17 の中身が決まらない | **推し：(A)**（開発者の言葉「絶対パスに直す」どおり）。`ResolveAppPath` の注記どおり、解決した値は別の欄で返し、設定ファイルへは書き戻さない |

---

## §7 実装サブの見込み

| 選び方 | 入るサブ | `DES-005` を as-built へ揃える CHANGE |
|---|---|---|
| Q1＝(A) | `M48-03`（確定反撃） | 要る（§5.20 の「4 つのふるい」の表に件数表示を足す）。**API の応答型も変わる** |
| Q1＝(B) | `M48-03`。ただし走査の条件を変えるので、画面の文言だけのサブより重い（見積り：`Scan` ・ `buildStarters` ・ テスト・ `DES-005` §5.20） | 要る（§5.20 の表の行 a） |
| Q2＝値が誤り | 新しいサブ（マイグレで `moves` の値を直す。`D-892` の方針） | 要らない（データの訂正） |
| Q5＝(A) | `M48-03` | 要る（§5.20 の手動確認レーンの節に 1 行） |
| Q6＝変える | `M48-03`（#9 と同じサブ） | 要る（`Materialize` の FR301 の扱いは §5.20 ・ `DES-006` 側の記述を確認のうえ） |
| Q7＝A ／ B | `M48-02`（コンボの画面） | A は要る（§5.4 の表示列の節）。B は要る（§5.4 の「キーのバージョン上げは行っていない」の記述を直す） |
| Q8＝A ／ B | `M48-03` | 要る（§5.21） |
| Q9＝A | `M48-02`（ユーザー選択は「コンボの画面」ではないが、文言だけなので同じサブに入れる案）／ または `M48-04`（設定・ログイン・ユーザー選択の並び＝`M48-overview` §2.8） | 要る（§5.3） |
| Q9＝B | 新しいサブ（`DES-002` §8 ・ `web/CLAUDE.md` §1 の台帳の変更を伴う） | 要る（`DES-002` §8 ・ `DES-005` §5.3） |
| Q10＝A | 新しいサブ（API の契約 ＋ 画面。`CHANGE-172` §2 を覆す） | 要る（`DES-002` ・ `DES-006` §5 ・ `DES-005` §5.12） |
| Q10＝B | `M48-02` | 要る（§5.12 に注記） |
| Q11 | `M48-04`（`M42-03` の着地の後） | 要る（§5.16） |
| 直さない（各 C） | なし。行を閉じる | 要らない |

---

## §8 想定外の発見・矛盾の事実指摘

1. **`drive_parry` はジャストパリィタブに出ていない。設計書は「出続ける」と書いている。** `DES-005` §5.20（`05-screen-design.md` L2133）「⇒ `drive_parry` はジャストパリィタブに出続ける。」と `CHANGE-176` §2.4「⇒ `drive_parry` は JP タブに出続ける」。HEAD では、31 キャラの `drive_parry` はすべて `damage = 0` であり、条件 a で両タブから完全除外される（`justParryExcludedCodes` の手前で落ちる）。API で確かめた（リュウ対ケンの JP タブの応答に `drive_parry`〔id 808〕が無い。付録 §A.4）。**設計書の文は「除外リストには入っていない」という意味では正しいが、「出続ける」は HEAD の画面と食い違う。**
2. **既に一致する PC 版がある場合の変換（FR301）は、採用を 1 件減らす**（§3 の (ii')）。トーストは「この確定反撃は既に登録されています」で、その相手の技に採用されたと読める。**画面から届く**（同じレシピの通常版とカウンター版を両方採用して順に変換する。付録 §A.13 で実測）。
3. **マイリストの別枠の注記が実際と合わない**（§4.2）。`PunishList.tsx` の「★通常は materialize が基底の採用を外すため 0 件である。」は、1 本のコンボを 2 つ以上の相手技に採用している場合には当たらない。**コメントの記述であり、動きは正しい**（黙って消さずに別枠へ出している）。
4. **タグの API は空文字を受け付けて空文字を書く**（§4.4）。`CHANGE-172` §2.2 は「**⇒ フロント側の小修正では直らず、契約の決めごとが要る。**」と書くが、実測では `PATCH {"category":""}` で空文字へ上書きできる（NULL ではない）。空文字の行は表でカテゴリが空白になり「―」と揃わない。**利用者が画面から空文字を送る経路は無い**（`useTagFormDialog.ts` が落とす）。
5. **設定画面のログのパスは解決する前の値である**（§5）。実行ファイルの置き場を基準に読めば届くが、画面は基準を示していない。
6. **seed の値の誤りの候補**（**直していない**＝指示書 §1.3）：
   - (a) **ダルシムのヨガファイア系 7 行**（`yoga_fire_light` ・ `medium` ・ `heavy` ・ `od` ・ `yoga_fire_holding_light` ・ `medium` ・ `heavy`）**が `is_projectile = 0`**（付録 §A.3 の最後の表。ほかに `yoga_arch_*` ・ `yoga_comet_*` ・ `sa2_yoga_sunburst*` も `is_projectile = 0`）。ヨガファイアは飛び道具と読める名前である（推測）。そのため条件 c（距離依存）を通らず、ガードタブでは成立ツリーに、JP タブでは条件 f（`recovery = 0`）で手動確認に出る。**値が正しいかどうかは判定していない**（ダルシムの飛び道具の持続・射程の扱いは開発者の知識が要る）。
   - (b) **点辰 `tenshin` の `damage = 0`**（§1.4。Q2）。
   - (c) `damage IS NULL` の 7 行（§1.2）のうち、連打版 4 行（`*_rapid`）は `character_data/*.csv` に無く、マイグレにだけ在る。CSV の `damage` が空欄の行は 3 行（`blanka_chan_bomb` ・ `vanishing_sun_backward` ・ `condor_wind_light`）。**`damage = 0` の集合は CSV（200 行・うち `drive_parry` 31）と DB（200 行）で、キャラと code の組として一致した**（付録 §A.2 の `csvcount.py` と `diff`）。初版は一致を確かめたコマンドを貼らず、同じ段で「CSV 側の件数は数えていない」と食い違っていた（レビュー 低-2）。
7. **`M32-02` A-11 の「折りたたみ別枠」は HEAD の形と違う**（§4.2）。別枠は単独では折りたためない。

---

## §9 設計卓への原稿（followup の状態更新・新しい起票の依頼）

**★`followup-backlog.md` は編集していない**（`D-838`）。以下は原稿である。

| 行（スラッグ） | 状態の更新の原稿 |
|---|---|
| `punish-absent-move-has-two-different-causes`（#8） | 「`M48-01` で事実を調べた（報告 §1）。ダメージ 0 の技は 200 件、条件 a に当たるのは 192 件。当てて有利が付くのは点辰の 1 件だけ。除外の経緯は `M18-02`（2026-07-22 開発者指示）で、始動技の意識は文書に書かれていない。A-9 の意図は文書からは読めない。**開発者の判断待ち＝報告 §6 Q1〜Q3**」 |
| `punish-unknown-damage-fix-requires-moves-grid`（#12） | 「`M48-01` で判定を全列挙した（報告 §2）。手動確認は 5 条件・4 列（ガード 395 件 ／ JP 244 件）。種別で振り分ける条件は無い。画面に誤りの案内は無い。**開発者の判断待ち＝報告 §6 Q4・Q5**」 |
| `punish-two-registration-paths-differ-in-auto-adopt`（#9） | 「`M48-01` で 5 導線を実測した（報告 §3）。PC 版を作る操作は新規なら登録＋採用が同時、既存一致（FR301）なら採用が 1 件減る。**`M48-03` の射程に Q6 の答えを足す**」 |
| `combo-list-column-default-invisible-after-first-touch`（#1） | 「`M48-01` で撮影と案 3 つ（報告 §4.1）。**開発者の判断待ち＝Q7**」 |
| `punish-list-third-section-nesting-unreadable`（#10） | 「`M48-01` で撮影と案 3 つ（報告 §4.2）。解決していない。① が空のとき見出しの無い枠が ① を指す形が新たに見えた。**開発者の判断待ち＝Q8**」 |
| `user-select-not-persisted-reads-as-bug`（#21） | 「`M48-01` で撮影と案 3 つ（報告 §4.3）。**開発者の判断待ち＝Q9**」 |
| `tag-category-color-one-way-only`（#22） | 「`M48-01` で撮影と案 3 つ・戻したくなる場面の例 3 つ（推測。報告 §4.4）。利用者のカテゴリは表にしか出ない。**開発者の判断待ち＝Q10**」 |
| `settings-screen-has-six-sections`（#17 の一部） | 「`M48-01` でログのパスの事実を確かめた（報告 §5）。表示は解決前の相対値、実書き込みは実行ファイルの置き場基準。**`M48-04` へ＝Q11**」 |

**新しい起票の依頼（候補）**

| 候補スラッグ | 中身 | 出所 |
|---|---|---|
| `des005-drive-parry-jp-tab-claim-stale` | `DES-005` §5.20 L2133 と `CHANGE-176` §2.4 の「`drive_parry` は JP タブに出続ける」が HEAD と食い違う（条件 a で除外される） | 報告 §8-1 |
| `materialize-fr301-drops-adoption` | 既存一致の変換で、既存の PC 版が採用されず、元の採用だけ外れる。**画面から届く**（同じレシピの通常版とカウンター版を順に変換する） | 報告 §8-2・§3・付録 §A.13 |
| `punish-list-already-materialized-comment-stale` | `web/src/features/punish/components/PunishList.tsx` の注記 2 か所が HEAD の形と合わない＝(1) 別枠の描画の直前「★通常は materialize が基底の採用を外すため 0 件である。」（1 本のコンボを 2 つ以上の相手技に採用していれば 1 回の変換で 1 件以上になる）／ (2) `splitUnclassified` の「★黙って消さない。折りたたんだ別枠へ回す」（別枠は単独では折りたためない）。あわせて `M32-02` A-11 の「折りたたみ別枠」の記述の食い違い（§8-7）。**扱う場所の推し＝`M48-03` の #10**（#10 を直すなら同じファイルを触る。#10 を直さないなら注記だけを直す） | 報告 §4.2・§8-3・§8-7 |
| `seed-dhalsim-yoga-fire-not-projectile` | ダルシムのヨガファイア系が `is_projectile = 0`（値の確認が要る） | 報告 §8-6 (a) |
| `tag-api-empty-string-writes-empty` | タグの API が空文字を空文字として書く（`CHANGE-172` §2.2 の記述と食い違う）。表示が「―」と揃わない | 報告 §8-4 |

---

## §10 教訓（`retrospective-log` 行き。★設計卓は読まなくてよい）

1. **API で件数を突き合わせるときは、id の範囲を決めつけない。** キャラの id を 1〜31 と決めて呼び、件数が合わなかった（実際は 1・5〜34）。**突き合わせが合わなかったことで気づけた**——SQL だけで数えていたら気づかなかった。
2. **同じ手順で 2 つの導線を試すと、2 回目が重複で止まる。** #9 の (iii) と (iv) を同じレシピで保存し、(iv) が `VAL-C02` で 400 になった。**比べる 2 つの操作は、入力を変えておく。**
3. **「画面から届かない」を推測で書かない。** #9 の FR301 を「画面から届く経路はほぼ無い」と推測で書き、優先度の根拠にまで使った。レビューが「同じレシピの通常版とカウンター版」という経路をコードから示し、実測で届いた。**届かないと言うなら、届かせようとして失敗した記録を添える。**
4. **「同じに見える」は PNG のバイト一致で示せる。** (iii) と (iv) の登録画面が同じであることを、見比べではなく `cmp` で示した。

---

## §A 付録：実測のスクリプトと出力（逐語）

以下のファイルはすべて `$S`（scratchpad）に置き、コミットしていない。
### §A.0 読み取り器（`$S/q/main.go`）

DB を `mode=ro` で開き、標準入力の SQL（`;` ＋改行で区切る）を順に実行して TSV を出す。

```go
package main

import (
	"database/sql"
	"fmt"
	"io"
	"os"
	"strings"

	_ "modernc.org/sqlite"
)

// usage: q <db> < query.sql  (read-only; prints TSV)
func main() {
	db, err := sql.Open("sqlite", "file:"+os.Args[1]+"?mode=ro")
	if err != nil { panic(err) }
	b, _ := io.ReadAll(os.Stdin)
	for _, stmt := range strings.Split(string(b), ";\n") {
		if strings.TrimSpace(stmt) == "" { continue }
		rows, err := db.Query(stmt)
		if err != nil { fmt.Println("ERR", err); continue }
		cols, _ := rows.Columns()
		fmt.Println(strings.Join(cols, "\t"))
		for rows.Next() {
			v := make([]any, len(cols)); p := make([]any, len(cols))
			for i := range v { p[i] = &v[i] }
			rows.Scan(p...)
			s := make([]string, len(cols))
			for i, x := range v { if x == nil { s[i] = "NULL" } else if bb, ok := x.([]byte); ok { s[i] = string(bb) } else { s[i] = fmt.Sprint(x) } }
			fmt.Println(strings.Join(s, "\t"))
		}
		rows.Close()
		fmt.Println("---")
	}
}
```

実行の形：

```bash
$S/q/q $S/m48.db < $S/q1.sql > $S/out/q1.txt
```

### §A.1 ダメージ 0 ／ 空欄の件数（`$S/q1.sql`）

```sql
SELECT COUNT(*) AS total_moves, SUM(damage=0) AS dmg0, SUM(damage IS NULL) AS dmgnull FROM moves;
SELECT category, SUM(damage=0) AS dmg0, SUM(damage IS NULL) AS dmgnull, SUM(damage IS NULL AND NOT (category='system' AND code IN ('forward','back','micro_forward','micro_back','dash_forward','dash_back','jump_neutral','jump_forward','jump_back'))) AS dmgnull_non_movement FROM moves GROUP BY category ORDER BY category;
SELECT c.code AS chara, SUM(m.category='normal') normal, SUM(m.category='special') special, SUM(m.category='unique') uniq, SUM(m.category='super_art') sa, SUM(m.category='critical_art') ca, SUM(m.category='throw') throw, SUM(m.category='system') system, SUM(m.category='target_combo') tc, SUM(m.category='rush_variant') rush, SUM(m.category='drive_impact') di, COUNT(*) total FROM moves m JOIN characters c ON c.id=m.character_id WHERE m.damage=0 GROUP BY c.code ORDER BY c.id;
SELECT c.code AS chara, m.id, m.code, pa.alias_text AS name_ja, m.category, m.damage, m.is_aerial, m.setup_only FROM moves m JOIN characters c ON c.id=m.character_id LEFT JOIN preset_aliases pa ON pa.move_id=m.id AND pa.preset_id=(SELECT id FROM presets WHERE code='official_ja_move') WHERE m.damage IS NULL AND NOT (m.category='system' AND m.code IN ('forward','back','micro_forward','micro_back','dash_forward','dash_back','jump_neutral','jump_forward','jump_back')) ORDER BY m.id;
SELECT c.code AS chara, m.category, COUNT(*) n FROM moves m JOIN characters c ON c.id=m.character_id WHERE m.damage IS NULL GROUP BY c.code, m.category ORDER BY c.id, m.category
```

出力（`$S/out/q1.txt` を表にした。区切りは `---` ごと）：

| total_moves | dmg0 | dmgnull |
|---|---|---|
| 3057 | 200 | 286 |

| category | dmg0 | dmgnull | dmgnull_non_movement |
|---|---|---|---|
| critical_art | 0 | 0 | 0 |
| drive_impact | 0 | 0 | 0 |
| normal | 0 | 4 | 4 |
| rush_variant | 11 | 0 | 0 |
| special | 123 | 3 | 3 |
| super_art | 5 | 0 | 0 |
| system | 31 | 279 | 0 |
| target_combo | 1 | 0 | 0 |
| throw | 0 | 0 | 0 |
| unique | 29 | 0 | 0 |

| chara | normal | special | uniq | sa | ca | throw | system | tc | rush | di | total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ryu | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 2 |
| ken | 0 | 0 | 2 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 3 |
| ingrid | 0 | 3 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 4 |
| c_viper | 0 | 6 | 1 | 0 | 0 | 0 | 1 | 0 | 1 | 0 | 9 |
| dhalsim | 0 | 11 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 12 |
| terry | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 |
| guile | 0 | 0 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 2 |
| lily | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 |
| kimberly | 0 | 8 | 3 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 12 |
| juri | 0 | 0 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 2 |
| mai | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 |
| zangief | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 |
| manon | 0 | 4 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| m_bison | 0 | 4 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| rashid | 0 | 2 | 9 | 0 | 0 | 0 | 1 | 0 | 1 | 0 | 13 |
| jamie | 0 | 8 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 10 |
| luke | 0 | 2 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 3 |
| marisa | 0 | 4 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| jp | 0 | 6 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 7 |
| aki | 0 | 9 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 10 |
| akuma | 0 | 12 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 13 |
| alex | 0 | 0 | 5 | 0 | 0 | 0 | 1 | 0 | 4 | 0 | 10 |
| blanka | 0 | 0 | 5 | 1 | 0 | 0 | 1 | 0 | 5 | 0 | 12 |
| cammy | 0 | 11 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 12 |
| chun_li | 0 | 0 | 3 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 4 |
| dee_jay | 0 | 8 | 1 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 11 |
| e_honda | 0 | 3 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 4 |
| ed | 0 | 2 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 3 |
| elena | 0 | 14 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 15 |
| sagat | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 |
| yasmine | 0 | 5 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 7 |

| chara | id | code | name_ja | category | damage | is_aerial | setup_only |
|---|---|---|---|---|---|---|---|
| lily | 472 | condor_wind_light | 弱コンドルウィンド | special | NULL | 0 | 0 |
| ingrid | 591 | vanishing_sun_backward | サンバニッシュ（後方） | special | NULL | 0 | 0 |
| zangief | 1205 | standing_light_punch_rapid | 立ち弱P(連打版) | normal | NULL | 0 | 0 |
| zangief | 1206 | crouching_light_punch_rapid | しゃがみ弱P(連打版) | normal | NULL | 0 | 0 |
| zangief | 1207 | crouching_light_kick_rapid | しゃがみ弱K(連打版) | normal | NULL | 0 | 0 |
| blanka | 2297 | blanka_chan_bomb | ブランカちゃん爆弾 | special | NULL | 0 | 0 |
| dhalsim | 3205 | crouching_light_punch_rapid | しゃがみ弱P(連打版) | normal | NULL | 0 | 0 |

| chara | category | n |
|---|---|---|
| ryu | system | 9 |
| ken | system | 9 |
| ingrid | special | 1 |
| ingrid | system | 9 |
| c_viper | system | 9 |
| dhalsim | normal | 1 |
| dhalsim | system | 9 |
| terry | system | 9 |
| guile | system | 9 |
| lily | special | 1 |
| lily | system | 9 |
| kimberly | system | 9 |
| juri | system | 9 |
| mai | system | 9 |
| zangief | normal | 3 |
| zangief | system | 9 |
| manon | system | 9 |
| m_bison | system | 9 |
| rashid | system | 9 |
| jamie | system | 9 |
| luke | system | 9 |
| marisa | system | 9 |
| jp | system | 9 |
| aki | system | 9 |
| akuma | system | 9 |
| alex | system | 9 |
| blanka | special | 1 |
| blanka | system | 9 |
| cammy | system | 9 |
| chun_li | system | 9 |
| dee_jay | system | 9 |
| e_honda | system | 9 |
| ed | system | 9 |
| elena | system | 9 |
| sagat | system | 9 |
| yasmine | system | 9 |


### §A.2 `damage = 0` の全 200 件と (a)(b) の印（`$S/q2.sql` ・ `$S/q3.sql`）

```sql
SELECT c.code AS chara, m.id, m.code, pa.alias_text AS name_ja, m.category, m.startup, m.on_hit, m.on_block, m.recovery, m.is_aerial, m.is_projectile, m.is_derived, m.setup_only,
 (SELECT COUNT(*) FROM move_derivations d WHERE d.parent_move_id=m.id) AS as_parent,
 (SELECT COUNT(*) FROM move_derivations d WHERE d.child_move_id=m.id) AS as_child,
 CASE WHEN m.on_hit>0 THEN 'Y' WHEN m.on_hit IS NULL THEN 'NULL' ELSE 'N' END AS onhit_pos
FROM moves m JOIN characters c ON c.id=m.character_id LEFT JOIN preset_aliases pa ON pa.move_id=m.id AND pa.preset_id=(SELECT id FROM presets WHERE code='official_ja_move')
WHERE m.damage=0 ORDER BY c.id, m.id
```

```sql
SELECT COUNT(*) n, SUM(as_parent>0 OR as_child>0) a_any, SUM(as_parent>0) a_parent, SUM(as_child>0) a_child, SUM(on_hit>0) b_onhit_pos, SUM(on_hit IS NULL) onhit_null, SUM(on_hit<=0) onhit_nonpos, SUM((as_parent>0 OR as_child>0) AND on_hit>0) a_and_b, SUM(is_aerial=1) aerial, SUM(setup_only=1) setup_only FROM (SELECT m.*, (SELECT COUNT(*) FROM move_derivations d WHERE d.parent_move_id=m.id) as_parent, (SELECT COUNT(*) FROM move_derivations d WHERE d.child_move_id=m.id) as_child FROM moves m WHERE m.damage=0);
SELECT category, COUNT(*) n, SUM(on_hit>0) onhit_pos, SUM(on_hit IS NULL) onhit_null FROM moves WHERE damage=0 GROUP BY category;
SELECT m.id, m.code, m.category, m.damage, m.startup, m.active, m.recovery, m.total, m.on_hit, m.on_block, m.is_projectile, m.is_derived, m.startup_basis, pa.alias_text FROM moves m JOIN characters c ON c.id=m.character_id LEFT JOIN preset_aliases pa ON pa.move_id=m.id AND pa.preset_id=(SELECT id FROM presets WHERE code='official_ja_move') WHERE c.code='jamie' AND m.code LIKE 'tenshin%';
SELECT d.parent_move_id, d.child_move_id FROM move_derivations d JOIN moves m ON m.id IN (d.parent_move_id,d.child_move_id) WHERE m.code LIKE 'tenshin%' AND m.character_id=(SELECT id FROM characters WHERE code='jamie');
SELECT pa.alias_text, m.code FROM preset_aliases pa JOIN moves m ON m.id=pa.move_id WHERE pa.alias_text LIKE '%点辰%'
```

`q3` の出力（集計 ／ 種別ごと。**`SUM` の対象が全部 NULL の群は NULL と出る＝0 件の意味**）：

| n | a_any | a_parent | a_child | b_onhit_pos | onhit_null | onhit_nonpos | a_and_b | aerial | setup_only |
|---|---|---|---|---|---|---|---|---|---|
| 200 | 85 | 44 | 47 | 1 | 195 | 4 | 0 | 8 | 0 |

| category | n | onhit_pos | onhit_null |
|---|---|---|---|
| rush_variant | 11 | NULL | 11 |
| special | 123 | 1 | 122 |
| super_art | 5 | NULL | 5 |
| system | 31 | NULL | 31 |
| target_combo | 1 | 0 | 0 |
| unique | 29 | 0 | 26 |

| id | code | category | damage | startup | active | recovery | total | on_hit | on_block | is_projectile | is_derived | startup_basis | alias_text |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1526 | tenshin_od | special | 682 | 8 | 2 | 52 | 61 | NULL | NULL | 0 | 0 | standalone | OD点辰 |
| 1527 | tenshin | special | 0 | 8 | 2 | 52 | 61 | 8 | NULL | 0 | 0 | standalone | 点辰 |

`q3` の残り（点辰と派生・名前）：

```text
id	code	category	damage	startup	active	recovery	total	on_hit	on_block	is_projectile	is_derived	startup_basis	alias_text
1526	tenshin_od	special	682	8	2	52	61	NULL	NULL	0	0	standalone	OD点辰
1527	tenshin	special	0	8	2	52	61	8	NULL	0	0	standalone	点辰
---
parent_move_id	child_move_id
---
alias_text	code
点辰	tenshin
OD点辰	tenshin_od
---
```

`on_hit` が NULL でない行と空中技（`$S/q6.sql` → `$S/out/q6.txt`。初版は SQL を貼っていなかった＝レビュー 低-3）：

```sql
SELECT c.code chara,m.id,m.code,m.category,m.on_hit,m.is_aerial FROM moves m JOIN characters c ON c.id=m.character_id WHERE m.damage=0 AND (m.on_hit IS NOT NULL OR m.is_aerial=1) ORDER BY m.id
```

```text
chara	id	code	category	on_hit	is_aerial
kimberly	643	step_up_backward	unique	-10	1
kimberly	644	step_up_neutral	unique	-10	1
kimberly	645	step_up_forward	unique	-10	1
rashid	1367	buffed_jump_forward	unique	NULL	1
rashid	1368	buffed_jump_neutral	unique	NULL	1
rashid	1369	buffed_jump_back	unique	NULL	1
rashid	1379	front_flip	unique	NULL	1
rashid	1380	wall_jump	unique	NULL	1
jamie	1527	tenshin	special	8	0
dee_jay	2553	funky_dance_feint	target_combo	-3	0
---
```

連打キャンセル `chain_cancel_total`（`$S/q7.sql`。レビュー 中-1 の後に足した）：

```sql
SELECT COUNT(*) AS chain_nonnull, SUM(damage=0) AS chain_and_dmg0, SUM(damage IS NULL) AS chain_and_dmgnull FROM moves WHERE chain_cancel_total IS NOT NULL;
SELECT c.code chara, m.code, m.damage FROM moves m JOIN characters c ON c.id=m.character_id WHERE m.chain_cancel_total IS NOT NULL AND m.damage IS NULL ORDER BY m.id
```

```text
chain_nonnull	chain_and_dmg0	chain_and_dmgnull
93	0	4
---
chara	code	damage
zangief	standing_light_punch_rapid	NULL
zangief	crouching_light_punch_rapid	NULL
zangief	crouching_light_kick_rapid	NULL
dhalsim	crouching_light_punch_rapid	NULL
---
```

CSV の件数と、`damage = 0` の集合の突き合わせ（`$S/csvcount.py`。レビュー 低-2 の後に足した）：

```python
# character_data/*.csv の damage 列(ヘッダの名前で引く)が 0 の行と空欄の行を数える
import csv,glob
z=[];e=[]
for p in sorted(glob.glob("/home/user/combomgr/character_data/*.csv")):
    for row in csv.DictReader(open(p,encoding="utf-8")):
        d=(row.get("damage") or "").strip()
        if d=="0": z.append((row["character_code"],row["move_code"]))
        elif d=="": e.append((row["character_code"],row["move_code"]))
print("damage=0:",len(z),"うち drive_parry:",sum(1 for c,m in z if m=="drive_parry"))
print("damage 空欄:",len(e),e)
```

```text
damage=0: 200 うち drive_parry: 31
damage 空欄: 3 [('blanka', 'blanka_chan_bomb'), ('ingrid', 'vanishing_sun_backward'), ('lily', 'condor_wind_light')]
```

```bash
echo "SELECT c.code||'/'||m.code FROM moves m JOIN characters c ON c.id=m.character_id WHERE m.damage=0" | $S/q/q $S/m48.db | grep '/' | sort > $S/out/db0.txt
python3 -c "…character_data/*.csv の damage が 0 の行を character_code/move_code で並べて $S/out/csv0.txt へ…"
wc -l $S/out/db0.txt $S/out/csv0.txt; diff $S/out/db0.txt $S/out/csv0.txt
```

```text
  201 …/out/db0.txt
  200 …/out/csv0.txt
46d45
< c.code||'/'||m.code
```

`diff` の差は `db0.txt` に混じった列見出しの 1 行（`c.code||'/'||m.code`）だけである。⇒ 200 行の組は一致した。
`as_parent` ＝ `move_derivations.parent_move_id` として出る数、`as_child` ＝ `child_move_id` として出る数、`onhit_pos` ＝ `on_hit > 0`。

| chara | id | code | name_ja | category | startup | on_hit | on_block | recovery | is_aerial | is_projectile | is_derived | setup_only | as_parent | as_child | onhit_pos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ryu | 1061 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| ryu | 1096 | denjin_charge | 電刃錬気 | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| ken | 808 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| ken | 809 | quick_dash | 奮迅脚 | unique | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| ken | 810 | emergency_stop | 急停止 | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| ingrid | 548 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| ingrid | 564 | sun_flare_light | 弱サンフレア | special | 1 | NULL | NULL | 0 | 0 | 1 | 0 | 0 | 0 | 0 | NULL |
| ingrid | 577 | solar_burst_light_neutral | 弱ソーラーフレア（垂直） | special | 47 | NULL | NULL | 1 | 0 | 1 | 0 | 0 | 0 | 1 | NULL |
| ingrid | 578 | solar_burst_light_forward | 弱ソーラーフレア（前方） | special | 47 | NULL | NULL | 1 | 0 | 1 | 0 | 0 | 0 | 1 | NULL |
| c_viper | 3048 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| c_viper | 3051 | high_jump | ハイジャンプ | unique | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 11 | 0 | NULL |
| c_viper | 3059 | thunder_dash_feint_light | 【サンダースラップ】弱フェイント | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 3 | NULL |
| c_viper | 3060 | thunder_dash_feint_medium | 【サンダースラップ】中フェイント | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 3 | NULL |
| c_viper | 3061 | thunder_dash_feint_heavy | 【サンダースラップ】強フェイント | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 3 | NULL |
| c_viper | 3080 | seismic_hammer_feint | 【セイスモハンマー】フェイント | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 4 | NULL |
| c_viper | 3087 | focus_force_forward_step | 【セービングフォース】前方ステップ | special | 6 | NULL | NULL | 21 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| c_viper | 3088 | focus_force_forward_step_od | 【ODセービングフォース】前方ステップ | special | 3 | NULL | NULL | 21 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| c_viper | 3107 | rush_high_jump | ハイジャンプ(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| dhalsim | 3130 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| dhalsim | 3166 | yoga_float | ヨガフロート | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| dhalsim | 3167 | yoga_float_forward | ヨガフロート（前方） | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| dhalsim | 3168 | aerial_yoga_float | 空中ヨガフロート | special | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 3 | NULL |
| dhalsim | 3169 | yoga_teleport | Pヨガテレポート（前方） | special | 5 | NULL | NULL | 24 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| dhalsim | 3170 | p_yoga_teleport_backward | Pヨガテレポート（後方） | special | 5 | NULL | NULL | 31 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| dhalsim | 3171 | k_yoga_teleport_forward | Kヨガテレポート（前方） | special | 5 | NULL | NULL | 24 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| dhalsim | 3172 | k_yoga_teleport_backward | Kヨガテレポート（後方） | special | 5 | NULL | NULL | 31 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| dhalsim | 3173 | aerial_yoga_teleport | P空中ヨガテレポート（前方） | special | 18 | NULL | NULL | 25 | 0 | 0 | 1 | 0 | 0 | 3 | NULL |
| dhalsim | 3174 | p_aerial_yoga_teleport_backward | P空中ヨガテレポート（後方） | special | 18 | NULL | NULL | 33 | 0 | 0 | 1 | 0 | 0 | 3 | NULL |
| dhalsim | 3175 | k_aerial_yoga_teleport_forward | K空中ヨガテレポート（前方） | special | 18 | NULL | NULL | 25 | 0 | 0 | 1 | 0 | 0 | 3 | NULL |
| dhalsim | 3176 | k_aerial_yoga_teleport_backward | K空中ヨガテレポート（後方） | special | 18 | NULL | NULL | 33 | 0 | 0 | 1 | 0 | 0 | 3 | NULL |
| terry | 308 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| guile | 385 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| guile | 424 | sa2_solid_puncher | SA2 ソリッドパンチャー | super_art | 6 | NULL | NULL | 1 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| lily | 467 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| kimberly | 639 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| kimberly | 643 | step_up_backward | 矢来越え(後方) | unique | 30 | -10 | -22 | 3 | 1 | 0 | 1 | 0 | 0 | 1 | N |
| kimberly | 644 | step_up_neutral | 矢来越え(垂直) | unique | 30 | -10 | -22 | 3 | 1 | 0 | 1 | 0 | 0 | 1 | N |
| kimberly | 645 | step_up_forward | 矢来越え(前方) | unique | 30 | -10 | -22 | 3 | 1 | 0 | 1 | 0 | 0 | 1 | N |
| kimberly | 653 | sprint_od | OD疾駆け | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| kimberly | 654 | sprint | 疾駆け | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| kimberly | 655 | emergency_stop_od | OD急停止 | special | 19 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| kimberly | 656 | emergency_stop | 急停止 | special | 22 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| kimberly | 673 | hidden_variable_od | OD彩隠形 | special | 19 | NULL | NULL | 19 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| kimberly | 674 | hidden_variable | 彩隠形 | special | 19 | NULL | NULL | 17 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| kimberly | 675 | genius_at_play_od | OD召雷細工 | special | 44 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| kimberly | 676 | genius_at_play | 召雷細工 | special | 44 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| juri | 736 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| juri | 765 | sa2_feng_shui_engine | SA2 風水エンジン | super_art | 7 | NULL | NULL | 1 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| mai | 888 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| zangief | 989 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| manon | 1154 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| manon | 1178 | renverse_feint_light | 弱ランヴェルセ(フェイント) | special | 3 | NULL | NULL | 16 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| manon | 1179 | renverse_feint_medium | 中ランヴェルセ(フェイント) | special | 3 | NULL | NULL | 16 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| manon | 1180 | renverse_feint_heavy | 強ランヴェルセ(フェイント) | special | 3 | NULL | NULL | 16 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| manon | 1181 | renverse_feint_od | ODランヴェルセ(フェイント) | special | 4 | NULL | NULL | 16 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| m_bison | 1283 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| m_bison | 1307 | shadow_rise_light | 弱シャドウライズ | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 4 | 0 | NULL |
| m_bison | 1308 | shadow_rise_medium | 中シャドウライズ | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 4 | 0 | NULL |
| m_bison | 1309 | shadow_rise_heavy | 強シャドウライズ | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 4 | 0 | NULL |
| m_bison | 1310 | shadow_rise_od | ODシャドウライズ | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 2 | 0 | NULL |
| rashid | 1363 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| rashid | 1364 | run | ラン | unique | NULL | NULL | NULL | NULL | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| rashid | 1365 | buffed_dash_forward | 【強化】前方ステップ | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| rashid | 1366 | buffed_dash_back | 【強化】後方ステップ | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| rashid | 1367 | buffed_jump_forward | 【強化】前ジャンプ | unique | 1 | NULL | NULL | 0 | 1 | 0 | 1 | 0 | 0 | 0 | NULL |
| rashid | 1368 | buffed_jump_neutral | 【強化】垂直ジャンプ | unique | 1 | NULL | NULL | 0 | 1 | 0 | 1 | 0 | 0 | 0 | NULL |
| rashid | 1369 | buffed_jump_back | 【強化】後ろジャンプ | unique | 1 | NULL | NULL | 0 | 1 | 0 | 1 | 0 | 0 | 0 | NULL |
| rashid | 1378 | side_flip | サイド・フリップ | unique | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 1 | 0 | NULL |
| rashid | 1379 | front_flip | フロント・フリップ | unique | 1 | NULL | NULL | 0 | 1 | 0 | 1 | 0 | 0 | 1 | NULL |
| rashid | 1380 | wall_jump | 三角飛び | unique | 35 | NULL | NULL | 0 | 1 | 0 | 1 | 0 | 0 | 0 | NULL |
| rashid | 1412 | wing_stroke | ウイング・ストローク | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| rashid | 1413 | rolling_assault | アサルト・ロール | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| rashid | 1439 | rush_side_flip | サイド・フリップ(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| jamie | 1464 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| jamie | 1483 | the_devil_inside | 魔身（酔い+1） | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| jamie | 1484 | the_devil_inside_up2 | 魔身（酔い+2） | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| jamie | 1485 | the_devil_inside_up3 | 魔身（酔い+3） | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| jamie | 1486 | the_devil_inside_up4 | 魔身（酔い+4） | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| jamie | 1487 | the_devil_inside_reach_drink_lv4 | 魔身(酔い+1 / 酔いLv4到達) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| jamie | 1488 | the_devil_inside_up2_reach_drink_lv4 | 魔身(酔い+2 / 酔いLv4到達) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| jamie | 1489 | the_devil_inside_up3_reach_drink_lv4 | 魔身(酔い+3 / 酔いLv4到達) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| jamie | 1527 | tenshin | 点辰 | special | 8 | 8 | NULL | 52 | 0 | 0 | 0 | 0 | 0 | 0 | Y |
| jamie | 1543 | sa2_the_devil_s_song | SA2 絶唱魔身 | super_art | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| luke | 1588 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| luke | 1613 | avenger_od | ODアベンジャー | special | 3 | NULL | NULL | 10 | 0 | 0 | 0 | 0 | 2 | 0 | NULL |
| luke | 1614 | avenger | アベンジャー | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 2 | 0 | NULL |
| marisa | 1677 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| marisa | 1713 | scutum_od | ODスクトゥム | special | 1 | NULL | NULL | 29 | 0 | 0 | 0 | 0 | 3 | 0 | NULL |
| marisa | 1714 | scutum | スクトゥム | special | 3 | NULL | NULL | 26 | 0 | 0 | 0 | 0 | 3 | 0 | NULL |
| marisa | 1715 | scutum_max_holding_od | 【最大ホールド】ODスクトゥム | special | 1 | NULL | NULL | 29 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| marisa | 1716 | scutum_max_holding | 【最大ホールド】スクトゥム | special | 3 | NULL | NULL | 26 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| jp | 1780 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| jp | 1794 | departure_light | 弱ヴィーハト | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| jp | 1795 | departure_medium | 中ヴィーハト | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| jp | 1796 | departure_heavy | 強ヴィーハト | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| jp | 1797 | departure_od | ODヴィーハト | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| jp | 1798 | departure_window_double_warp_od | ODヴィーハト・アクノ(二連続ワープ) | special | 49 | NULL | NULL | 19 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| jp | 1799 | departure_window | ヴィーハト・アクノ | special | 6 | NULL | NULL | 19 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| aki | 1962 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| aki | 1971 | orchid_spring | 紫泡泉 | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| aki | 1981 | snake_step_light | 弱蛇軽功 | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| aki | 1982 | snake_step_medium | 中蛇軽功 | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| aki | 1983 | snake_step_heavy | 強蛇軽功 | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| aki | 1984 | snake_step_side_switch_heavy | 強蛇軽功(裏回り) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| aki | 1985 | snake_step_od | OD蛇軽功 | special | 1 | NULL | NULL | 8 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| aki | 1986 | snake_step_side_switch_od | OD蛇軽功(裏回り) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| aki | 1987 | sinister_slide | 悪鬼蛇行 | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 4 | 0 | NULL |
| aki | 1988 | sinister_slide_cancel | 悪鬼蛇行(解除) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| akuma | 2034 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| akuma | 2077 | demon_raid_light | 弱百鬼襲 | special | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 4 | 0 | NULL |
| akuma | 2078 | demon_raid_medium | 中百鬼襲 | special | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 5 | 0 | NULL |
| akuma | 2079 | demon_raid_heavy | 強百鬼襲 | special | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 7 | 0 | NULL |
| akuma | 2080 | demon_raid_od | OD百鬼襲 | special | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 10 | 0 | NULL |
| akuma | 2085 | demon_guillotine_side_switch | 百鬼豪衝(強百鬼襲・裏回り) | special | 36 | NULL | NULL | 9 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| akuma | 2088 | demon_blade_kick_side_switch | 百鬼豪刃(強百鬼襲・裏回り) | special | 33 | NULL | NULL | 14 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| akuma | 2089 | demon_swoop_od | OD百鬼潜影 | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| akuma | 2090 | demon_swoop_side_switch_od | OD百鬼潜影(裏回り) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| akuma | 2091 | demon_swoop | 百鬼潜影 | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 3 | NULL |
| akuma | 2092 | demon_swoop_side_switch | 百鬼潜影(中強百鬼襲・裏回り) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 2 | NULL |
| akuma | 2095 | ashura_senku_forward | 阿修羅閃空(前方) | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 1 | 0 | NULL |
| akuma | 2096 | ashura_senku_backward | 阿修羅閃空(後方) | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| alex | 2144 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| alex | 2145 | prowler_stance | ブレイカー・スタンス | unique | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 15 | 0 | NULL |
| alex | 2146 | prowler_stance_cancel | ブレイカー・スタンス(解除) | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| alex | 2147 | low_rush | ステップイン | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| alex | 2148 | low_retreat | ステップアウト | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| alex | 2156 | tactical_hop | タクティカルリープ | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| alex | 2201 | rush_prowler_stance_cancel | ブレイカー・スタンス(解除)(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| alex | 2202 | rush_low_rush | ステップイン(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| alex | 2203 | rush_low_retreat | ステップアウト(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| alex | 2211 | rush_tactical_hop | タクティカルリープ(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| blanka | 2241 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| blanka | 2247 | coward_crouch | フィアーダウン | unique | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 3 | 0 | NULL |
| blanka | 2248 | coward_crouch_cancel | フィアーダウン(解除) | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| blanka | 2250 | raid_jump | レイドジャンプ | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| blanka | 2251 | surprise_forward_hop | サプライズフォワード | unique | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| blanka | 2252 | surprise_back_hop | サプライズバック | unique | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| blanka | 2310 | sa2_lightning_beast | SA2 ライトニングビースト | super_art | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| blanka | 2330 | rush_coward_crouch | フィアーダウン(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| blanka | 2331 | rush_coward_crouch_cancel | フィアーダウン(解除)(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| blanka | 2333 | rush_raid_jump | レイドジャンプ(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| blanka | 2334 | rush_surprise_forward_hop | サプライズフォワード(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| blanka | 2335 | rush_surprise_back_hop | サプライズバック(ラッシュ) | rush_variant | 12 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| cammy | 2358 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| cammy | 2380 | hooligan_combination_light | 弱フーリガンコンビネーション | special | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 5 | 0 | NULL |
| cammy | 2381 | hooligan_combination_medium | 中フーリガンコンビネーション | special | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 5 | 0 | NULL |
| cammy | 2382 | hooligan_combination_heavy | 強フーリガンコンビネーション | special | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 5 | 0 | NULL |
| cammy | 2383 | hooligan_combination_holding_heavy | 【ホールド】強フーリガンコンビネーション | special | NULL | NULL | NULL | NULL | 0 | 0 | 1 | 0 | 4 | 0 | NULL |
| cammy | 2384 | hooligan_combination_od | ODフーリガンコンビネーション | special | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 2 | 0 | NULL |
| cammy | 2407 | silent_step_light | サイレントステップ(弱フーリガン派生) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| cammy | 2408 | silent_step_medium | サイレントステップ(中フーリガン派生) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| cammy | 2409 | silent_step_heavy | サイレントステップ(強フーリガン派生) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| cammy | 2410 | silent_step_light_od_hooligan_combination_od | ODサイレントステップ(弱ODフーリガン派生) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 1 | 0 | NULL |
| cammy | 2411 | silent_step_medium_od_hooligan_combination_od | ODサイレントステップ(中ODフーリガン派生) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| cammy | 2412 | silent_step_heavy_od_hooligan_combination_od | ODサイレントステップ(強ODフーリガン派生) | special | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 0 | NULL |
| chun_li | 2458 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| chun_li | 2465 | wall_jump | 三角飛び | unique | 32 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| chun_li | 2467 | serenity_stream | 行雲流水 | unique | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 7 | 0 | NULL |
| chun_li | 2468 | serenity_stream_cancel | 行雲流水(解除) | unique | 1 | NULL | NULL | 0 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| dee_jay | 2543 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| dee_jay | 2553 | funky_dance_feint | ファンキーダンス・フェイク | target_combo | 1 | -3 | -5 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | N |
| dee_jay | 2555 | speedy_maracas | マラカスビート | unique | NULL | NULL | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| dee_jay | 2556 | air_slasher_light | 弱エアスラッシャー | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| dee_jay | 2560 | jackknife_maximum_light | 弱ジャックナイフマキシマム | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| dee_jay | 2564 | roll_through_feint | フェイクロールステップ | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| dee_jay | 2573 | jus_cool | ジョスクール | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 6 | 0 | NULL |
| dee_jay | 2580 | juggling_dash_od | ODジャグリングステップ | special | 20 | NULL | NULL | 5 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| dee_jay | 2581 | juggling_dash | ジャグリングステップ | special | 14 | NULL | NULL | 7 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| dee_jay | 2582 | juggling_sway_od | ODジャグリングスウェイ | special | 20 | NULL | NULL | 22 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| dee_jay | 2583 | juggling_sway | ジャグリングスウェイ | special | 14 | NULL | NULL | 29 | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| e_honda | 2628 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| e_honda | 2652 | sumo_dash_od | OD相撲ステップ | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 3 | 0 | NULL |
| e_honda | 2653 | sumo_dash | 相撲ステップ | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 3 | 0 | NULL |
| e_honda | 2661 | sumo_spirit | 肩屋入り | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| ed | 2705 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| ed | 2736 | kill_rush_forward | キルステップ(前方) | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 2 | 0 | NULL |
| ed | 2737 | kill_rush_backward | キルステップ(後方) | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| elena | 2780 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| elena | 2802 | lynx_song_light | 弱リンクシング | special | 11 | NULL | NULL | 7 | 0 | 0 | 0 | 0 | 6 | 0 | NULL |
| elena | 2803 | lynx_song_medium | 中リンクシング | special | 11 | NULL | NULL | 14 | 0 | 0 | 0 | 0 | 6 | 0 | NULL |
| elena | 2804 | lynx_song_heavy | 強リンクシング | special | 11 | NULL | NULL | 14 | 0 | 0 | 0 | 0 | 6 | 0 | NULL |
| elena | 2805 | lynx_song_od | ODリンクシング | special | 8 | NULL | NULL | 3 | 0 | 0 | 0 | 0 | 3 | 0 | NULL |
| elena | 2815 | lynx_whirl_od | ODリンクスワール | special | NULL | NULL | NULL | NULL | 0 | 0 | 1 | 0 | 3 | 0 | NULL |
| elena | 2816 | lynx_whirl_light | 弱リンクスワール | special | NULL | NULL | NULL | NULL | 0 | 0 | 1 | 0 | 5 | 8 | NULL |
| elena | 2817 | lynx_whirl_medium | 中リンクスワール | special | NULL | NULL | NULL | NULL | 0 | 0 | 1 | 0 | 5 | 8 | NULL |
| elena | 2818 | lynx_whirl_heavy | 強リンクスワール | special | NULL | NULL | NULL | NULL | 0 | 0 | 1 | 0 | 5 | 8 | NULL |
| elena | 2831 | lynx_whirl_spinning_scythe_light | 弱リンクスワール(スピンサイズ派生) | special | NULL | NULL | -12 | NULL | 0 | 0 | 1 | 0 | 6 | 4 | NULL |
| elena | 2832 | lynx_whirl_spinning_scythe_medium | 中リンクスワール(スピンサイズ派生) | special | NULL | NULL | -20 | NULL | 0 | 0 | 1 | 0 | 6 | 4 | NULL |
| elena | 2833 | lynx_whirl_spinning_scythe_heavy | 強リンクスワール(スピンサイズ派生) | special | NULL | NULL | -22 | NULL | 0 | 0 | 1 | 0 | 6 | 4 | NULL |
| elena | 2834 | lynx_whirl_od_spinning_scythe_light | 弱リンクスワール(ODスピンサイズ派生) | special | NULL | NULL | -10 | NULL | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| elena | 2835 | lynx_whirl_od_spinning_scythe_medium | 中リンクスワール(ODスピンサイズ派生) | special | NULL | NULL | -18 | NULL | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| elena | 2836 | lynx_whirl_od_spinning_scythe_heavy | 強リンクスワール(ODスピンサイズ派生) | special | NULL | NULL | -20 | NULL | 0 | 0 | 1 | 0 | 0 | 1 | NULL |
| sagat | 2879 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| yasmine | 2956 | drive_parry | ドライブパリィ | system | 1 | NULL | NULL | 33 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| yasmine | 2976 | talim_ng_hangin_light | 弱タリム・ン・ハンギン | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |
| yasmine | 2980 | mukha_ng_langit_light | 弱ムカ・ン・ランギット | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 6 | 0 | NULL |
| yasmine | 2981 | mukha_ng_langit_medium | 中ムカ・ン・ランギット | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 6 | 0 | NULL |
| yasmine | 2982 | mukha_ng_langit_heavy | 強ムカ・ン・ランギット | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 6 | 0 | NULL |
| yasmine | 2983 | mukha_ng_langit_od | ODムカ・ン・ランギット | special | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 6 | 0 | NULL |
| yasmine | 3002 | sa2_nakatagong_lakas | SA2 ナカタゴン・ラカス | super_art | 1 | NULL | NULL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | NULL |


### §A.3 手動確認の判定を `Scan` の順で数える（`$S/q4.sql`）

```sql
CREATE TEMP VIEW cls AS SELECT m.*, c.code AS chara,
 CASE WHEN m.is_aerial=1 OR (m.category='system' AND m.code IN ('forward','back','micro_forward','micro_back','dash_forward','dash_back','jump_neutral','jump_forward','jump_back')) THEN '0_nonpunishable'
      WHEN m.damage=0 THEN 'a_dmg0_excluded'
      WHEN m.damage IS NULL THEN 'b_unknown_damage'
      WHEN m.is_projectile=1 THEN 'c_distance_dependent'
      WHEN m.on_block IS NULL THEN 'd_data_missing'
      WHEN -m.on_block<=0 THEN 'h_adv_le0'
      ELSE 'scan_candidate' END AS block_tab,
 CASE WHEN m.is_aerial=1 OR (m.category='system' AND m.code IN ('forward','back','micro_forward','micro_back','dash_forward','dash_back','jump_neutral','jump_forward','jump_back')) THEN '0_nonpunishable'
      WHEN m.damage=0 THEN 'a_dmg0_excluded'
      WHEN m.damage IS NULL THEN 'b_unknown_damage'
      WHEN m.is_projectile=1 THEN 'c_distance_dependent'
      WHEN m.code='drive_reversal' THEN 'jp_excluded'
      WHEN m.recovery IS NULL THEN 'e_data_missing'
      WHEN m.recovery=0 THEN 'f_zero_recovery'
      ELSE 'scan_candidate' END AS jp_tab
 FROM moves m JOIN characters c ON c.id=m.character_id;
SELECT block_tab, COUNT(*) n FROM cls GROUP BY block_tab ORDER BY block_tab;
SELECT jp_tab, COUNT(*) n FROM cls GROUP BY jp_tab ORDER BY jp_tab;
SELECT block_tab, category, COUNT(*) n FROM cls WHERE block_tab IN ('b_unknown_damage','c_distance_dependent','d_data_missing') GROUP BY 1,2 ORDER BY 1,2;
SELECT jp_tab, category, COUNT(*) n FROM cls WHERE jp_tab IN ('b_unknown_damage','c_distance_dependent','e_data_missing','f_zero_recovery') GROUP BY 1,2 ORDER BY 1,2;
SELECT chara, SUM(block_tab='b_unknown_damage') unk, SUM(block_tab='c_distance_dependent') dist, SUM(block_tab='d_data_missing') blk_missing, SUM(jp_tab='e_data_missing') jp_missing, SUM(jp_tab='f_zero_recovery') jp_zero, COUNT(*) all_moves FROM cls GROUP BY chara ORDER BY MIN(character_id);
SELECT 'raw_conditions(no order)' AS k, SUM(damage IS NULL) dmg_null, SUM(is_projectile=1) proj, SUM(on_block IS NULL) onblock_null, SUM(recovery IS NULL) rec_null, SUM(recovery=0) rec0 FROM cls WHERE block_tab<>'0_nonpunishable';
SELECT 'overlap' AS k, SUM(damage IS NULL AND is_projectile=1) null_and_proj, SUM(damage IS NULL AND on_block IS NULL) null_and_onblocknull, SUM(damage IS NULL AND recovery IS NULL) null_and_recnull, SUM(is_projectile=1 AND on_block IS NULL) proj_and_onblocknull, SUM(is_projectile=1 AND recovery IS NULL) proj_and_recnull, SUM(is_projectile=1 AND recovery=0) proj_and_rec0, SUM(damage=0 AND on_block IS NULL) dmg0_and_onblocknull, SUM(damage=0 AND recovery IS NULL) dmg0_and_recnull, SUM(on_block IS NULL AND recovery IS NULL) onblock_and_rec_null FROM cls WHERE block_tab<>'0_nonpunishable';
SELECT 'damage=0 but aerial' k, COUNT(*) FROM cls WHERE damage=0 AND block_tab='0_nonpunishable';
SELECT chara, id, code, category, damage, is_projectile, on_block, recovery, block_tab, jp_tab FROM cls WHERE block_tab IN ('b_unknown_damage') OR jp_tab IN ('f_zero_recovery') ORDER BY id
```

出力（ガードタブ ／ JP タブ ／ 種別 ×2 ／ キャラ別 ／ 順を無視した件数 ／ 重なり）：

| block_tab | n |
|---|---|
| 0_nonpunishable | 506 |
| a_dmg0_excluded | 192 |
| b_unknown_damage | 7 |
| c_distance_dependent | 184 |
| d_data_missing | 204 |
| h_adv_le0 | 529 |
| scan_candidate | 1435 |

| jp_tab | n |
|---|---|
| 0_nonpunishable | 506 |
| a_dmg0_excluded | 192 |
| b_unknown_damage | 7 |
| c_distance_dependent | 184 |
| e_data_missing | 28 |
| f_zero_recovery | 25 |
| jp_excluded | 31 |
| scan_candidate | 2084 |

| block_tab | category | n |
|---|---|---|
| b_unknown_damage | normal | 4 |
| b_unknown_damage | special | 3 |
| c_distance_dependent | critical_art | 1 |
| c_distance_dependent | special | 159 |
| c_distance_dependent | super_art | 24 |
| d_data_missing | critical_art | 4 |
| d_data_missing | rush_variant | 3 |
| d_data_missing | special | 92 |
| d_data_missing | super_art | 13 |
| d_data_missing | target_combo | 10 |
| d_data_missing | throw | 79 |
| d_data_missing | unique | 3 |

| jp_tab | category | n |
|---|---|---|
| b_unknown_damage | normal | 4 |
| b_unknown_damage | special | 3 |
| c_distance_dependent | critical_art | 1 |
| c_distance_dependent | special | 159 |
| c_distance_dependent | super_art | 24 |
| e_data_missing | special | 17 |
| e_data_missing | super_art | 3 |
| e_data_missing | target_combo | 8 |
| f_zero_recovery | special | 20 |
| f_zero_recovery | super_art | 4 |
| f_zero_recovery | target_combo | 1 |

| chara | unk | dist | blk_missing | jp_missing | jp_zero | all_moves |
|---|---|---|---|---|---|---|
| ryu | 0 | 8 | 4 | 0 | 0 | 94 |
| ken | 0 | 4 | 4 | 0 | 0 | 90 |
| ingrid | 1 | 30 | 4 | 1 | 0 | 101 |
| c_viper | 0 | 4 | 3 | 0 | 0 | 99 |
| dhalsim | 1 | 0 | 3 | 0 | 18 | 108 |
| terry | 0 | 4 | 5 | 0 | 0 | 80 |
| guile | 0 | 24 | 4 | 0 | 0 | 98 |
| lily | 1 | 0 | 9 | 1 | 0 | 91 |
| kimberly | 0 | 6 | 6 | 0 | 0 | 105 |
| juri | 0 | 5 | 5 | 0 | 0 | 83 |
| mai | 0 | 20 | 3 | 0 | 1 | 106 |
| zangief | 3 | 0 | 23 | 0 | 0 | 91 |
| manon | 0 | 0 | 8 | 0 | 0 | 82 |
| m_bison | 0 | 1 | 3 | 1 | 0 | 89 |
| rashid | 0 | 12 | 7 | 0 | 1 | 109 |
| jamie | 0 | 0 | 5 | 0 | 0 | 137 |
| luke | 0 | 6 | 7 | 0 | 1 | 93 |
| marisa | 0 | 0 | 9 | 3 | 0 | 118 |
| jp | 0 | 12 | 6 | 0 | 1 | 85 |
| aki | 0 | 3 | 3 | 0 | 0 | 82 |
| akuma | 0 | 18 | 7 | 0 | 0 | 117 |
| alex | 0 | 0 | 17 | 4 | 0 | 108 |
| blanka | 1 | 4 | 15 | 8 | 0 | 128 |
| cammy | 0 | 0 | 10 | 0 | 0 | 109 |
| chun_li | 0 | 6 | 4 | 1 | 0 | 97 |
| dee_jay | 0 | 0 | 5 | 3 | 3 | 94 |
| e_honda | 0 | 0 | 9 | 0 | 0 | 88 |
| ed | 0 | 7 | 4 | 0 | 0 | 85 |
| elena | 0 | 0 | 4 | 2 | 0 | 109 |
| sagat | 0 | 6 | 2 | 0 | 0 | 87 |
| yasmine | 0 | 4 | 6 | 4 | 0 | 94 |

| k | dmg_null | proj | onblock_null | rec_null | rec0 |
|---|---|---|---|---|---|
| raw_conditions(no order) | 7 | 188 | 437 | 54 | 236 |

| k | null_and_proj | null_and_onblocknull | null_and_recnull | proj_and_onblocknull | proj_and_recnull | proj_and_rec0 | dmg0_and_onblocknull | dmg0_and_recnull | onblock_and_rec_null |
|---|---|---|---|---|---|---|---|---|---|
| overlap | 1 | 7 | 0 | 45 | 4 | 111 | 185 | 22 | 45 |

最後の 2 つ（ダメージ 0 の空中技の件数と、`damage IS NULL` ・ `zero_recovery` の行の一覧）：

```text
k	COUNT(*)
damage=0 but aerial	8
---
chara	id	code	category	damage	is_projectile	on_block	recovery	block_tab	jp_tab
lily	472	condor_wind_light	special	NULL	0	NULL	0	b_unknown_damage	b_unknown_damage
ingrid	591	vanishing_sun_backward	special	NULL	0	NULL	22	b_unknown_damage	b_unknown_damage
mai	893	hoshi_kujaku	target_combo	2000	0	-11	0	scan_candidate	f_zero_recovery
zangief	1205	standing_light_punch_rapid	normal	NULL	0	NULL	9	b_unknown_damage	b_unknown_damage
zangief	1206	crouching_light_punch_rapid	normal	NULL	0	NULL	8	b_unknown_damage	b_unknown_damage
zangief	1207	crouching_light_kick_rapid	normal	NULL	0	NULL	12	b_unknown_damage	b_unknown_damage
rashid	1411	arabian_cyclone_od	special	800	0	-10	0	scan_candidate	f_zero_recovery
luke	1609	ddt	special	2500	0	NULL	0	d_data_missing	f_zero_recovery
jp	1811	sa2_lovushka	super_art	2000	0	NULL	0	d_data_missing	f_zero_recovery
blanka	2297	blanka_chan_bomb	special	NULL	1	NULL	0	b_unknown_damage	b_unknown_damage
dee_jay	2557	air_slasher_medium	special	600	0	-5	0	scan_candidate	f_zero_recovery
dee_jay	2558	air_slasher_heavy	special	1000	0	-3	0	scan_candidate	f_zero_recovery
dee_jay	2559	air_slasher_od	special	1000	0	2	0	h_adv_le0	f_zero_recovery
dhalsim	3143	yoga_fire_light	special	600	0	-6	0	scan_candidate	f_zero_recovery
dhalsim	3144	yoga_fire_medium	special	600	0	-6	0	scan_candidate	f_zero_recovery
dhalsim	3145	yoga_fire_heavy	special	600	0	-6	0	scan_candidate	f_zero_recovery
dhalsim	3146	yoga_fire_od	special	1000	0	-3	0	scan_candidate	f_zero_recovery
dhalsim	3147	yoga_fire_holding_light	special	800	0	-1	0	scan_candidate	f_zero_recovery
dhalsim	3148	yoga_fire_holding_medium	special	800	0	-1	0	scan_candidate	f_zero_recovery
dhalsim	3149	yoga_fire_holding_heavy	special	800	0	-1	0	scan_candidate	f_zero_recovery
dhalsim	3150	yoga_arch_light	special	600	0	-1	0	scan_candidate	f_zero_recovery
dhalsim	3151	yoga_arch_medium	special	600	0	-1	0	scan_candidate	f_zero_recovery
dhalsim	3152	yoga_arch_heavy	special	600	0	-1	0	scan_candidate	f_zero_recovery
dhalsim	3153	yoga_arch_od	special	1000	0	-3	0	scan_candidate	f_zero_recovery
dhalsim	3162	yoga_comet_light	special	800	0	-2	0	scan_candidate	f_zero_recovery
dhalsim	3163	yoga_comet_medium	special	800	0	-2	0	scan_candidate	f_zero_recovery
dhalsim	3164	yoga_comet_heavy	special	800	0	-2	0	scan_candidate	f_zero_recovery
dhalsim	3165	yoga_comet_od	special	1200	0	6	0	h_adv_le0	f_zero_recovery
dhalsim	3180	sa2_yoga_sunburst	super_art	2800	0	-61	0	scan_candidate	f_zero_recovery
dhalsim	3181	sa2_yoga_sunburst_holding	super_art	3100	0	-75	0	scan_candidate	f_zero_recovery
dhalsim	3182	sa2_yoga_sunburst_max_holding	super_art	4000	0	-142	0	scan_candidate	f_zero_recovery
dhalsim	3205	crouching_light_punch_rapid	normal	NULL	0	NULL	9	b_unknown_damage	b_unknown_damage
---
```


### §A.4 API での突き合わせ（`$S/xcheck.mjs`）

```js
// 全 31 キャラの相手技について、API の手動確認レーン件数を理由ごとに数える(自キャラ=1 固定。手動確認は相手技だけで決まる)
const B="http://localhost:47361";
const out={};
for (const guard of ["block","just_parry"]) {
  const tot={};
  const ids=[1,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34]; /* SELECT id FROM characters */ if(ids.length!==31) throw new Error("chars "+ids.length);
  for (const opp of ids) {
    const r=await fetch(`${B}/api/punish-finder?self_character_id=1&opponent_character_id=${opp}&guard_type=${guard}`);
    if(!r.ok){console.log(guard,opp,r.status,await r.text());continue;}
    const j=await r.json();
    for (const n of j.manualReviewNodes??[]) tot[n.reasonCode]=(tot[n.reasonCode]??0)+1;
    tot._nodes=(tot._nodes??0)+(j.nodes?.length??0);
  }
  out[guard]=tot;
}
console.log(JSON.stringify(out));
```

```text
$ node $S/xcheck.mjs
{"block":{"data_missing":204,"distance_dependent":184,"_nodes":937,"unknown_damage":7},"just_parry":{"distance_dependent":184,"_nodes":2084,"data_missing":28,"unknown_damage":7,"zero_recovery":25}}
```

1 回目は `for (let opp=1; opp<=31; opp++)` で呼び、`{"block":{"data_missing":192,"distance_dependent":174,"_nodes":837,"unknown_damage":7},...}` と合わなかった（id 2〜4 は無く、32〜34 を呼んでいなかった）。上は id を DB から写して呼び直した 2 回目である。

JP タブに `drive_parry` が出ないことの確認：

```bash
curl -s "localhost:47361/api/punish-finder?self_character_id=1&opponent_character_id=5&guard_type=just_parry" | node -e 'const j=JSON.parse(require("fs").readFileSync(0));const ids=new Set([...j.nodes.map(n=>n.moveId),...j.manualReviewNodes.map(n=>n.moveId)]);console.log("drive_parry(808) in JP tab response:",ids.has(808),"| drive_reversal(?) codes present:",[...j.nodes,...j.manualReviewNodes].filter(n=>/drive_/.test(n.code)).map(n=>n.code).join(",")||"none","| nodes",j.nodes.length,"manual",j.manualReviewNodes.length)'
```

```text
drive_parry(808) in JP tab response: false | drive_reversal(?) codes present: drive_impact | nodes 66 manual 4
```

### §A.5 見本のデータ（`$S/seed.mjs`）

```js
// M48-01 見本データ(公開 API のみ。DB は直接書かない)。キャラ＝リュウ(1)、相手＝ケン(5)
const B="http://localhost:47361";
const J={"content-type":"application/json"};
const post=async(p,b)=>{const r=await fetch(B+p,{method:"POST",headers:J,body:JSON.stringify(b)});const t=await r.text();console.log("POST",p,r.status,t.slice(0,160));return t?JSON.parse(t):null;};
const patch=async(p,b)=>{const r=await fetch(B+p,{method:"PATCH",headers:J,body:JSON.stringify(b)});const t=await r.text();console.log("PATCH",p,JSON.stringify(b),r.status,t.slice(0,200));return t?JSON.parse(t):null;};
const mk=(ids)=>ids.map((id,i)=>({stepOrder:i+1,moveId:id}));
const combo=(o)=>post("/api/combos",{characterId:1,isDraft:false,position:"mid_screen",knockdownAdvantage:30,starterMoveId:o.steps[0],steps:mk(o.steps),...o,steps:mk(o.steps)});
// 一覧用 + 探す画面のツリー用(hitType normal)
const c1=await combo({steps:[1049,1070],damage:1200,hitType:"normal",memo:"M48-01 見本: 中足波動(ツリーから PC 版を作る)"});
const c2=await combo({steps:[1050,1078],damage:2100,hitType:"normal",memo:"M48-01 見本: しゃがみ強P→強昇龍(第3セクション用)"});
const c3=await combo({steps:[1044,1078],damage:2200,hitType:"drive_impact_punish_counter",memo:"M48-01 見本: 再利用可能(②)用"});
const c4=await combo({steps:[1042,1049,1070],damage:1500,hitType:"counter",memo:"M48-01 見本: 一覧用"});
const c5=await combo({steps:[1040,1046,1049],damage:900,hitType:"normal",memo:"M48-01 見本: 一覧用(小技)"});
// 第3セクション: c2 を強昇龍以外の 2 技(弱昇龍 817・中昇龍 818)に採用、c3 を 819 に採用
for (const [cid,mid] of [[c2.id,817],[c2.id,818],[c3.id,819]]) {
  const r=await fetch(B+"/api/combo-punishes",{method:"POST",headers:J,body:JSON.stringify({comboId:cid,opponentMoveId:mid})}); console.log("adopt",cid,mid,r.status);
}
// タグ(#22): カテゴリと色を入れたタグ、何も入れないタグ
const t1=await post("/api/tags",{name:"大会で使う",category:"用途",color:"#ef4444"});
const t2=await post("/api/tags",{name:"未整理"});
console.log(JSON.stringify({c1:c1.id,c2:c2.id,c3:c3.id,c4:c4.id,c5:c5.id,t1:t1.id,t2:t2.id}));
```

```text
POST /api/combos 201 {"id":1,"characterId":1,"isDraft":false,"damage":1200,"starterMoveId":1049,"position":"mid_screen","hitType":"normal","starterMeaty":false,"knockdownAdvantage":
POST /api/combos 201 {"id":2,"characterId":1,"isDraft":false,"damage":2100,"starterMoveId":1050,"position":"mid_screen","hitType":"normal","starterMeaty":false,"knockdownAdvantage":
POST /api/combos 201 {"id":3,"characterId":1,"isDraft":false,"damage":2200,"starterMoveId":1044,"position":"mid_screen","hitType":"drive_impact_punish_counter","starterMeaty":false,
POST /api/combos 201 {"id":4,"characterId":1,"isDraft":false,"damage":1500,"starterMoveId":1042,"position":"mid_screen","hitType":"counter","starterMeaty":false,"knockdownAdvantage"
POST /api/combos 201 {"id":5,"characterId":1,"isDraft":false,"damage":900,"starterMoveId":1040,"position":"mid_screen","hitType":"normal","starterMeaty":false,"knockdownAdvantage":3
adopt 2 817 204
adopt 2 818 204
adopt 3 819 204
POST /api/tags 201 {"id":4,"userId":1,"name":"大会で使う","category":"用途","color":"#ef4444"}

POST /api/tags 201 {"id":5,"userId":1,"name":"未整理"}

{"c1":1,"c2":2,"c3":3,"c4":4,"c5":5,"t1":4,"t2":5}
```

選んだ技の id（`$S/q5.sql`）：

```sql
SELECT m.id, m.code, m.category, m.damage, m.startup, m.on_block, m.is_projectile FROM moves m WHERE m.character_id=1 AND m.code IN ('standing_light_punch','crouching_medium_kick','standing_medium_punch','crouching_light_punch','hadoken_light','shoryuken_heavy','sa1_shinku_hadoken','crouching_heavy_punch','standing_heavy_punch');
SELECT m.id, m.code, m.category, m.damage, m.on_block, m.recovery, m.is_projectile FROM moves m WHERE m.character_id=5 AND (m.code LIKE 'shoryuken%' OR m.code LIKE 'hadoken%' OR m.code LIKE 'dragonlash%') ORDER BY m.id;
SELECT m.id, m.code, m.category, m.damage, m.on_block FROM moves m WHERE m.character_id=15 AND m.damage IS NULL
```

```text
id	code	category	damage	startup	on_block	is_projectile
1050	crouching_heavy_punch	normal	800	9	-7	0
1046	crouching_light_punch	normal	300	4	-1	0
1049	crouching_medium_kick	normal	500	8	-6	0
1070	hadoken_light	special	700	16	-5	1
1097	sa1_shinku_hadoken	super_art	2000	7	-24	1
1078	shoryuken_heavy	special	1400	7	-36	0
1044	standing_heavy_punch	normal	800	10	-2	0
1040	standing_light_punch	normal	300	4	-1	0
1042	standing_medium_punch	normal	600	6	-1	0
---
id	code	category	damage	on_block	recovery	is_projectile
813	hadoken_light	special	600	-7	0	1
814	hadoken_medium	special	600	-9	0	1
815	hadoken_heavy	special	600	-11	0	1
816	hadoken_od	special	800	-2	0	1
817	shoryuken_light	special	1100	-23	33	0
818	shoryuken_medium	special	1300	-28	40	0
819	shoryuken_heavy	special	1400	-36	50	0
820	shoryuken_od	special	1600	-40	50	0
829	dragonlash_kick_light	special	1000	-4	21	0
830	dragonlash_kick_medium	special	1100	-8	25	0
831	dragonlash_kick_heavy	special	1200	1	21	0
832	dragonlash_kick_od	special	700	-9	24	0
---
id	code	category	damage	on_block
1205	standing_light_punch_rapid	normal	NULL	NULL
1206	crouching_light_punch_rapid	normal	NULL	NULL
1207	crouching_light_kick_rapid	normal	NULL	NULL
279	forward	system	NULL	NULL
280	back	system	NULL	NULL
281	micro_forward	system	NULL	NULL
282	micro_back	system	NULL	NULL
283	dash_forward	system	NULL	NULL
284	dash_back	system	NULL	NULL
285	jump_neutral	system	NULL	NULL
286	jump_forward	system	NULL	NULL
287	jump_back	system	NULL	NULL
---
```

初版は `q5` の出力を貼っていなかった（レビュー 低-3）。
### §A.6 #9 の実測

共通の関数（`$S/lib.mjs`）：

```js
import { chromium } from "/home/user/combomgr/web/node_modules/@playwright/test/index.mjs";
export const BASE="http://localhost:5182";
export const API="http://localhost:47361";
export const OUT="/home/user/combomgr/docs/progress/M48-01-mock";
export async function open(w=1280,h=900){
  const browser=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
  const ctx=await browser.newContext({viewport:{width:w,height:h},locale:"ja-JP"});
  const page=await ctx.newPage();
  return {browser,ctx,page};
}
// 問題の箇所に印(赤い枠)を付ける。撮影専用の見た目で、アプリの DOM の中身は変えない
export async function mark(loc,label){
  await loc.evaluate((el,label)=>{el.style.outline="3px solid #dc2626";el.style.outlineOffset="2px";
    if(label){const b=document.createElement("div");b.textContent=label;b.setAttribute("data-m48-mark","1");
      Object.assign(b.style,{position:"absolute",background:"#dc2626",color:"#fff",font:"bold 12px system-ui",padding:"2px 6px",borderRadius:"3px",zIndex:99999});
      const r=el.getBoundingClientRect();b.style.top=(r.top+window.scrollY+2)+"px";b.style.left=(r.left+window.scrollX)+"px";document.body.appendChild(b);b.style.left=(r.right+window.scrollX-b.offsetWidth-2)+"px";document.body.appendChild(b);}},label);
}
export async function shot(page,name,opts={}){ await page.waitForTimeout(300); await page.screenshot({path:`${OUT}/${name}.png`,...opts}); console.log("shot",name); }
// 採用の状態(combo_punishes)を API で読む。タブ内(nodes)と区分不能(unclassifiedNodes)の両方
export async function adoption(tag,guard="block"){
  const j=await (await fetch(`${API}/api/punish-list?self=1&opp=5&guard=${guard}`)).json();
  const f=(ns)=>ns.map(n=>`${n.moveId}(${n.nameJa}):[${n.combos.map(c=>`#${c.comboId}/${c.hitType}${c.materializedFromComboId!=null?"/from#"+c.materializedFromComboId:""}${c.hasMaterializedVersion?"/hasPC":""}`).join(",")}]`).join(" ");
  console.log(`[${tag}] ${guard} tab: ${f(j.nodes)} | unclassified: ${f(j.unclassifiedNodes)}`);
}
```

**導線 (ii)**（`$S/shot-10.mjs`。#10 の撮影を兼ねる）：

```js
// #10 第3セクション ＋ #9 導線(ii) マイリスト①から「パニッシュカウンター版を作る」
import {open,BASE,mark,shot,adoption} from "./lib.mjs";
const {browser,page}=await open(1280,900);
const sec=()=>page.locator("section").filter({hasText:"区分を判定できない反撃"});
const expandAll=async()=>{ for (let i=0;i<20;i++){ const e=sec().getByRole("button",{name:"expand",exact:true}); if(!(await e.count())) return; await e.first().click(); await page.waitForTimeout(100);} };
await adoption("前");
await page.goto(BASE+"/punish/list?self=1&opp=5&guard=block");
await page.getByText("区分を判定できない反撃").click();
await expandAll();
await sec().evaluate(e=>e.scrollIntoView());
await mark(sec().getByTestId("punish-unclassified-convertible"),"①");
await mark(sec().getByTestId("punish-unclassified-reusable"),"②");
await sec().screenshot({path:"/home/user/combomgr/docs/progress/M48-01-mock/10-now-a-before.png"}); console.log("shot 10-now-a-before");
console.log("section text(before):\n"+(await sec().innerText()));
// ① の 弱昇龍拳 のコンボ #2 で PC 版を作る
await page.reload(); await page.getByText("区分を判定できない反撃").click(); await expandAll();
const conv=sec().getByTestId("punish-unclassified-convertible");
const row=conv.locator("li").filter({hasText:"弱昇龍拳"}).locator("li").filter({hasText:"コンボ #2"});
await row.getByRole("button",{name:"パニッシュカウンター版を作る"}).click();
const toast=page.locator("[data-sonner-toast]").first(); await toast.waitFor();
console.log("toast:",(await toast.innerText()).replace(/\n/g," / "));
await shot(page,"09-now-list-materialize-toast",{clip:{x:0,y:0,width:1280,height:900}});
await page.waitForTimeout(800);
await adoption("① から PC 版を作った後");
await page.reload(); await page.getByText("区分を判定できない反撃").click(); await expandAll();
await sec().evaluate(e=>e.scrollIntoView());
const done=sec().getByTestId("punish-unclassified-already-materialized");
if (await done.count()) await mark(done,"別枠(① と ② の間)");
await sec().screenshot({path:"/home/user/combomgr/docs/progress/M48-01-mock/10-now-b-after.png"}); console.log("shot 10-now-b-after");
console.log("section text(after):\n"+(await sec().innerText()));
// タブ側(ガード)の表示
const tab=page.locator("section").first();
console.log("tab section text:\n"+(await tab.innerText()).slice(0,800));
await browser.close();
```

```text
[前] block tab:  | unclassified: 817(弱昇龍拳):[#2/normal] 818(中昇龍拳):[#2/normal] 819(強昇龍拳):[#3/drive_impact_punish_counter]
shot 10-now-a-before
section text(before):
区分を判定できない反撃(3 件)

これらのコンボはガード始動／ジャストパリィ始動のどちらか判定できない記録です。 扱いが 2 通りに分かれるため、下で分けています。

① 反撃に転用可能なコンボ(2 件)

「パニッシュカウンター版を作る」で変換すると、別コンボとして生成され、上の一覧に出ます (生成後は元コンボと独立し、基底の変更には追従しません)。

相手の技
弱昇龍拳
ケン
コンボ 1件
コンボ #2
自分の始動技
しゃがみ強P
ダメージ 2100
2 ステップ
しゃがみ強P > 強昇龍拳
通常
パニッシュカウンター版を作る
使わない
確定反撃の採用を解除
相手の技
中昇龍拳
ケン
コンボ 1件
コンボ #2
自分の始動技
しゃがみ強P
ダメージ 2100
2 ステップ
しゃがみ強P > 強昇龍拳
通常
パニッシュカウンター版を作る
使わない
確定反撃の採用を解除
② 再利用可能なコンボ(1 件)

すでにパニッシュカウンター系のため、変換せずそのまま使えます。

相手の技
強昇龍拳
ケン
コンボ 1件
コンボ #3
自分の始動技
立ち強P
ダメージ 2200
2 ステップ
立ち強P > 強昇龍拳
パニッシュカウンター(インパクト)
確定反撃の採用を解除
toast: パニッシュカウンター版を作成しました / 通常版の合計ダメージに、始動技ダメージの20%を加えて登録しました。生成したダメージは、始動技が多段の場合に実測と異なる可能性があります。生成後に実測値へ調整してください。 / 開く
shot 09-now-list-materialize-toast
[① から PC 版を作った後] block tab: 817(弱昇龍拳):[#6/punish_counter/from#2] | unclassified: 818(中昇龍拳):[#2/normal/hasPC] 819(強昇龍拳):[#3/drive_impact_punish_counter]
shot 10-now-b-after
section text(after):
区分を判定できない反撃(2 件)

これらのコンボはガード始動／ジャストパリィ始動のどちらか判定できない記録です。 扱いが 2 通りに分かれるため、下で分けています。

※ パニッシュカウンター版が既にあるコンボ 1 件は ① に出していません。 採用を解除したい場合はこちらから操作できます。

相手の技
中昇龍拳
ケン
コンボ 1件
コンボ #2
自分の始動技
しゃがみ強P
ダメージ 2100
2 ステップ
しゃがみ強P > 強昇龍拳
通常
確定反撃の採用を解除
② 再利用可能なコンボ(1 件)

すでにパニッシュカウンター系のため、変換せずそのまま使えます。

相手の技
強昇龍拳
ケン
コンボ 1件
コンボ #3
自分の始動技
立ち強P
ダメージ 2200
2 ステップ
立ち強P > 強昇龍拳
パニッシュカウンター(インパクト)
確定反撃の採用を解除
tab section text:
相手の技
弱昇龍拳
ケン
コンボ 1件
```

**導線 (ii')**（`$S/fr301.mjs`）：

```js
// #9 補足: 既存の PC 版と一致する場合(FR301)。★画面にはこの操作のボタンが出ない(別枠は「採用を解除」だけ)ため API を直接呼ぶ
import {API,adoption} from "./lib.mjs";
await adoption("FR301 前");
const r=await fetch(`${API}/api/combos/2/materialize`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({opponentMoveId:818})});
console.log("POST /api/combos/2/materialize {opponentMoveId:818} ->",r.status,await r.text());
await adoption("FR301 後");
```

```text
[FR301 前] block tab: 817(弱昇龍拳):[#6/punish_counter/from#2] | unclassified: 818(中昇龍拳):[#2/normal/hasPC] 819(強昇龍拳):[#3/drive_impact_punish_counter]
POST /api/combos/2/materialize {opponentMoveId:818} -> 200 {"comboId":6,"alreadyExisted":true,"damageAdded":false}

[FR301 後] block tab: 817(弱昇龍拳):[#6/punish_counter/from#2] | unclassified: 819(強昇龍拳):[#3/drive_impact_punish_counter]
```

**導線 (i)・(iii)**（`$S/shot-09.mjs`。(iv) の 1 回目もここ。★`09-now-tree-buttons.png` は 2.1 MB になったため消し、`shot-09c.mjs` で切り出して撮り直した）：

```js
// #9 探す画面の 3 導線 ＋ #8/#12 の今の画面
import {open,BASE,mark,shot,adoption} from "./lib.mjs";
const {browser,page}=await open(1280,1000);
const URL=BASE+"/punish/search?self=1&opp=5&guard=block";
const top=()=>page.getByRole("heading",{name:"反撃候補"}).locator("xpath=following-sibling::ul[1]");
const oppRow=(label)=>top().locator(":scope > li").filter({hasText:label}).first();
async function openStarter(opp,starter){
  await oppRow(opp).waitFor({timeout:15000});
  await oppRow(opp).getByLabel("expand").first().click();
  const s=oppRow(opp).locator(":scope > ul > li").filter({hasText:starter}).first();
  await s.getByLabel("expand").click(); return s;
}
const toastText=async()=>{const t=page.locator("[data-sonner-toast]").first();await t.waitFor();return (await t.innerText()).replace(/\n/g," / ");};
async function fillAndSave(){
  await page.getByTestId("combo-editor-damage").fill("1000");
  await page.getByTestId("combo-editor-knockdown-advantage").fill("20");
  await page.getByTestId("combo-editor-tab-recipe").click();
  const tg=page.getByTestId("recipe-pulldown-toggle"); if((await tg.getAttribute("aria-expanded"))!=="true") await tg.click();
  await page.getByTestId("recipe-move-select").selectOption("nonmove:parry_drive_rush");
  await page.getByTestId("recipe-add-step").click();
  await page.getByTestId("combo-editor-tab-basic").click();
  const created=page.waitForResponse(r=>r.url().endsWith("/api/combos")&&r.request().method()==="POST");
  const punishCalls=[]; page.on("request",r=>{if(r.url().includes("/api/combo-punishes")&&r.method()==="POST")punishCalls.push(r.postData());});
  await page.getByRole("button",{name:"保存",exact:true}).click();
  const c=await created; const id=(await c.json()).id;
  const t=await toastText(); await page.waitForTimeout(800);
  return {id,status:c.status(),toast:t,punishCalls,url:page.url()};
}
// 今の画面(相手未選択時の案内)
await page.goto(BASE+"/punish/search?self=1&guard=block"); await page.waitForTimeout(1200);
console.log("相手未選択時の本文:\n"+(await page.locator("main").innerText()).slice(0,1200));
await shot(page,"08-now-search-no-opponent",{clip:{x:0,y:0,width:1280,height:520}});
// 今の画面(手動確認レーン)
await page.goto(URL); await page.getByRole("heading",{name:"反撃候補"}).waitFor();
const manualHead=page.getByText("自動判定できない相手技").first(); await manualHead.scrollIntoViewIfNeeded();
console.log("相手選択後の本文(先頭):\n"+(await page.locator("main").innerText()).slice(0,600));
const manualSec=page.locator("section").filter({hasText:"自動判定できない相手技"}).last();
await mark(manualSec,"手動確認レーン");
await manualSec.screenshot({path:"/home/user/combomgr/docs/progress/M48-01-mock/12-now-manual-lane.png"}); console.log("shot 12-now-manual-lane");
// 導線(i) ツリーから「パニッシュカウンター版を作る」
await adoption("(i) 前");
await page.goto(URL);
const s1=await openStarter("強昇龍拳","しゃがみ中K");
const row1=s1.locator("li").filter({hasText:"コンボ #1"}).first();
await mark(row1,"導線(i)"); await row1.scrollIntoViewIfNeeded();
await shot(page,"09-now-tree-before",{fullPage:false});
await row1.getByRole("button",{name:"パニッシュカウンター版を作る"}).click();
console.log("(i) toast:",await toastText()); await page.waitForTimeout(800);
await adoption("(i) 後");
// 導線(iii) ツリーから「このコンボを新規登録する」
await page.goto(URL);
const s3=await openStarter("強昇龍拳","しゃがみ中K");
await s3.getByRole("button",{name:"このコンボを新規登録する"}).click();
await page.waitForURL(/\/combos\/new/);
await shot(page,"09-now-editor-from-tree",{clip:{x:0,y:0,width:1280,height:700}});
const r3=await fillAndSave(); console.log("(iii)",JSON.stringify(r3));
await adoption("(iii) 後");
// 導線(iv) 手動確認レーンから「手動で確定反撃を登録」
await page.goto(URL); await page.getByRole("heading",{name:"反撃候補"}).waitFor();
const mrow=page.locator("li").filter({hasText:"弱波動拳"}).last();
await mrow.getByRole("button",{name:"手動で確定反撃を登録"}).click();
await page.waitForURL(/\/combos\/new/);
const r4=await fillAndSave(); console.log("(iv)",JSON.stringify(r4));
await adoption("(iv) 後");
// 保存後の探す画面(ボタンの並び)
await page.goto(URL); await page.getByRole("heading",{name:"反撃候補"}).waitFor();
const s5=await openStarter("強昇龍拳","しゃがみ中K");
await mark(s5.getByRole("button",{name:"このコンボを新規登録する"}),"導線(iii)");
await mark(page.locator("li").filter({hasText:"弱波動拳"}).last().getByRole("button",{name:"手動で確定反撃を登録"}),"導線(iv)");
await s5.scrollIntoViewIfNeeded();
await shot(page,"09-now-tree-buttons",{fullPage:true});
await browser.close();
```

```text
相手未選択時の本文:
Tacpendium
コンボ一覧
マイコンボ
コンボ比較
確定反撃サーチ
確定反撃マイリスト
タグ管理
取込
他から引っ越し
プリセット管理
ゴミ箱
設定
確定反撃サーチ

はじめに: この機能の前提と限界(お読みください)

距離は判定していません。フレーム上は届いても、実際の間合いでは届かないことがあります。実戦で確かめ、採用/不採用を記録してください。
フレームデータに基づく候補です。データが未整備の技は「自動判定できない相手技」に回ります(消さずに残します)。
自キャラ
リュウ
相手キャラ
相手キャラを選択
ガード
ジャストパリィ

相手キャラを選択すると、確定反撃の候補を走査します。
shot 08-now-search-no-opponent
相手選択後の本文(先頭):
Tacpendium
コンボ一覧
マイコンボ
コンボ比較
確定反撃サーチ
確定反撃マイリスト
タグ管理
取込
他から引っ越し
プリセット管理
ゴミ箱
設定
確定反撃サーチ
自キャラ
リュウ
相手キャラ
ケン
ガード
ジャストパリィ
反撃候補
相手の技
立ち中K
有利 +5F
確定反撃のない技なので隠す
相手の技
立ち強K
有利 +5F
確定反撃のない技なので隠す
相手の技
しゃがみ中K
有利 +6F
確定反撃のない技なので隠す
相手の技
しゃがみ強P
有利 +7F
確定反撃のない技なので隠す
相手の技
しゃがみ強K
有利 +10F
確定反撃のない技なので隠す
相手の技
踏み込み前蹴り
有利 +4F
確定反撃のない技なので隠す
相手の技
弱昇龍拳
有利 +23F
確定反撃のない技なので隠す
相手の技
中昇龍拳
有利 +28F
確定反撃のない技なので隠す
相手の技
強昇龍拳
有利 +36F
確定反撃のない技なので隠す
相手の技
OD昇龍拳
有利 +40F
確定反撃のない技なので隠す
相手の技
[奮迅脚]昇龍拳
有利 +35F
確定反撃のない技なので隠す
相手の技
弱竜巻旋風脚
有利 +14F
確定反撃のない技なので隠す
相手の技
中竜巻旋風脚
有利 +12F
確定反撃のない技なので隠す
相手の技
強竜巻旋風脚
有利 +12F
確定反撃のない技なので隠す
相手の技
OD竜巻旋風脚
有利 
shot 12-now-manual-lane
[(i) 前] block tab: 817(弱昇龍拳):[#6/punish_counter/from#2] | unclassified: 819(強昇龍拳):[#3/drive_impact_punish_counter]
shot 09-now-tree-before
(i) toast: パニッシュカウンター版を作成しました / 通常版の合計ダメージに、始動技ダメージの20%を加えて登録しました。生成したダメージは、始動技が多段の場合に実測と異なる可能性があります。生成後に実測値へ調整してください。 / 開く
[(i) 後] block tab: 817(弱昇龍拳):[#6/punish_counter/from#2] 819(強昇龍拳):[#7/punish_counter/from#1] | unclassified: 819(強昇龍拳):[#3/drive_impact_punish_counter]
shot 09-now-editor-from-tree
(iii) {"id":8,"status":201,"toast":"「強昇龍拳」向けのコンボを保存しました。確定反撃への採用は探す画面で行えます","punishCalls":[],"url":"http://localhost:5182/punish/search?self=1&opp=5&guard=block"}
[(iii) 後] block tab: 817(弱昇龍拳):[#6/punish_counter/from#2] 819(強昇龍拳):[#7/punish_counter/from#1] | unclassified: 819(強昇龍拳):[#3/drive_impact_punish_counter]
(iv) {"status":400,"toast":"保存できませんでした。","punishCalls":[],"url":"http://localhost:5182/combos/new?character=1"}
[(iv) 後] block tab: 817(弱昇龍拳):[#6/punish_counter/from#2] 819(強昇龍拳):[#7/punish_counter/from#1] | unclassified: 819(強昇龍拳):[#3/drive_impact_punish_counter]
shot 09-now-tree-buttons
```

**導線 (iv) の 2 回目**（`$S/shot-09b.mjs`）：

```js
// #9 導線(iv) のやり直し(1 回目は導線(iii) と同じレシピで重複となり 400)。レシピを変えて保存する
import {open,BASE,mark,shot,adoption} from "./lib.mjs";
const {browser,page}=await open(1280,1000);
const URL=BASE+"/punish/search?self=1&opp=5&guard=block";
await page.goto(URL); await page.getByRole("heading",{name:"反撃候補"}).waitFor();
const mrow=page.locator("li").filter({hasText:"弱波動拳"}).last();
await mrow.getByRole("button",{name:"手動で確定反撃を登録"}).click();
await page.waitForURL(/\/combos\/new/);
await shot(page,"09-now-editor-from-manual",{clip:{x:0,y:0,width:1280,height:700}});
await page.getByTestId("combo-editor-damage").fill("1100");
await page.getByTestId("combo-editor-knockdown-advantage").fill("20");
await page.getByTestId("combo-editor-tab-recipe").click();
const tg=page.getByTestId("recipe-pulldown-toggle"); if((await tg.getAttribute("aria-expanded"))!=="true") await tg.click();
await page.getByTestId("recipe-move-select").selectOption("1049");
await page.getByTestId("recipe-add-step").click();
await page.getByTestId("combo-editor-tab-basic").click();
const created=page.waitForResponse(r=>r.url().endsWith("/api/combos")&&r.request().method()==="POST");
const link=page.waitForResponse(r=>r.url().endsWith("/api/combo-punishes")&&r.request().method()==="POST",{timeout:10000}).catch(()=>null);
await page.getByRole("button",{name:"保存",exact:true}).click();
const c=await created; console.log("POST /api/combos",c.status(),(await c.text()).slice(0,300));
const l=await link; console.log("POST /api/combo-punishes", l? l.status()+" "+l.request().postData() : "呼ばれなかった");
const t=page.locator("[data-sonner-toast]").first(); await t.waitFor(); console.log("toast:",(await t.innerText()).replace(/\n/g," / "));
await page.waitForTimeout(800); console.log("url:",page.url());
await adoption("(iv) 後");
await browser.close();
```

```text
shot 09-now-editor-from-manual
POST /api/combos 201 {"id":9,"characterId":1,"isDraft":false,"damage":1100,"starterMoveId":1049,"opponentStance":"any","hitType":"punish_counter","starterMeaty":false,"saGaugeConsumed":0,"driveGaugeConsumed":0,"knockdownAdvantage":20,"okiVerified":false,"okiOptions":[],"stepCount":1,"defaultRecipe":"","starterMoveCode":
POST /api/combo-punishes 204 {"comboId":9,"opponentMoveId":813}
toast: 「弱波動拳」への確定反撃を登録しました
url: http://localhost:5182/punish/search?self=1&opp=5&guard=block
[(iv) 後] block tab: 813(弱波動拳):[#9/punish_counter] 817(弱昇龍拳):[#6/punish_counter/from#2] 819(強昇龍拳):[#7/punish_counter/from#1] | unclassified: 819(強昇龍拳):[#3/drive_impact_punish_counter]
```

**ボタンの切り出し**（`$S/shot-09c.mjs`）：

```js
// #9 探す画面の 2 つの「新規登録」ボタン(保存後の状態)。切り出して撮る
import {open,BASE,mark} from "./lib.mjs";
const {browser,page}=await open(1280,1000);
await page.goto(BASE+"/punish/search?self=1&opp=5&guard=block");
// 利用者が 2 人になったため選択画面が出る → default を選ぶ
await page.getByTestId("user-select-grid").getByRole("button",{name:"default"}).click();
await page.getByRole("heading",{name:"反撃候補"}).waitFor();
const top=page.getByRole("heading",{name:"反撃候補"}).locator("xpath=following-sibling::ul[1]");
const opp=top.locator(":scope > li").filter({hasText:"強昇龍拳"}).first();
await opp.getByLabel("expand").first().click();
const st=opp.locator(":scope > ul > li").filter({hasText:"しゃがみ中K"}).first();
await st.getByLabel("expand").click(); await page.waitForTimeout(400);
await mark(st.getByRole("button",{name:"このコンボを新規登録する"}),"導線(iii)");
await st.screenshot({path:"/home/user/combomgr/docs/progress/M48-01-mock/09-now-tree-register.png"}); console.log("shot 09-now-tree-register");
console.log("始動技行の本文:\n"+(await st.innerText()));
const m=page.locator("li").filter({hasText:"弱波動拳"}).last();
await mark(m.getByRole("button",{name:"手動で確定反撃を登録"}),"導線(iv)");
await m.screenshot({path:"/home/user/combomgr/docs/progress/M48-01-mock/09-now-manual-register.png"}); console.log("shot 09-now-manual-register");
console.log("手動確認の行:\n"+(await m.innerText()));
await browser.close();
```

```text
shot 09-now-tree-register
始動技行の本文:
自分の始動技
しゃがみ中K
その場
発生 8F
コンボ 3件
採用
不採用
一時非表示
コンボ #9
ダメージ 1100
1 ステップ
しゃがみ中K
確定反撃に採用
一時非表示
コンボ #7
ダメージ 1300
2 ステップ
しゃがみ中K > 弱波動拳
確定反撃に採用済み
一時非表示
変換済み (1 件)
このコンボを新規登録する
shot 09-now-manual-register
手動確認の行:
弱波動拳
距離依存
手動で確定反撃を登録
登録済みの確定反撃
コンボ #9
始動 しゃがみ中K
ダメージ 1100
1 ステップ
しゃがみ中K
```

### §A.7 導線 (iv) の 1 回目が 400 になった理由（`$S/dup.mjs`）

```js
// 導線(iv) 1 回目の 400 の理由を確かめる: コンボ #8 と同じキー・同じレシピで重複検査と作成を投げる
const B="http://localhost:47361",J={"content-type":"application/json"};
const c8=await (await fetch(B+"/api/combos/8")).json();
console.log("combo#8", JSON.stringify({hitType:c8.hitType,position:c8.position,opponentStance:c8.opponentStance,starterMoveId:c8.starterMoveId,steps:c8.steps?.map(s=>({moveId:s.moveId,nonMoveCode:s.nonMoveCode??s.nonMove??null}))}));
const body={characterId:1,isDraft:false,damage:1000,knockdownAdvantage:20,hitType:c8.hitType,position:c8.position,opponentStance:c8.opponentStance,starterMoveId:c8.starterMoveId,steps:c8.steps};
let r=await fetch(B+"/api/combos/check-duplicate",{method:"POST",headers:J,body:JSON.stringify(body)}); console.log("check-duplicate",r.status,await r.text());
r=await fetch(B+"/api/combos",{method:"POST",headers:J,body:JSON.stringify(body)}); console.log("create",r.status,await r.text());
```

```text
combo#8 {"hitType":"punish_counter","opponentStance":"any","steps":[{"nonMoveCode":null}]}
check-duplicate 200 {"duplicates":[{"id":8,"characterId":1,"starterMoveId":null,"position":null,"opponentStance":"any","hitType":"punish_counter","opponentSize":null,"starterMeaty":false,"stepCount":1,"memo":null}],"deletedDuplicates":[]}

create 400 {"error":{"code":"validation_failed","message":"バリデーションエラーがあります","details":{"validations":{"issues":[{"code":"VAL-C02","severity":"error","message":"同一キャラ・同一レシピ・同一状況のコンボが既に存在します(id=8)"}]}}}}
```

### §A.8 #1 の撮影（`$S/shot-01.mjs`）

★`lib.mjs` の `mark` は #1・#10 の撮影の後で札の位置を枠の内側の右上へ変えた（札が枠の上の文字に重なったため）。

```js
// #1 表示列の既定
import {open,BASE,mark,shot} from "./lib.mjs";
const {browser,page}=await open(1280,760);
const dump=async(tag)=>console.log(tag,"localStorage[combo-list-columns-v1] =",await page.evaluate(()=>localStorage.getItem("combo-list-columns-v1")));
const openMenu=async()=>{await page.getByRole("button",{name:"表示列"}).click();await page.getByRole("menuitemcheckbox").first().waitFor();};
const headers=async(tag)=>console.log(tag,"列見出し =",JSON.stringify(await page.locator("table thead th").allInnerTexts()));
// (A) 一度も触っていない
await page.goto(BASE+"/combos?character=1"); await page.locator("table tbody tr").first().waitFor();
await dump("A"); await headers("A");
await openMenu(); await mark(page.getByRole("menu"),"(A) 一度も触っていない"); await shot(page,"01-now-a-untouched",{clip:{x:0,y:0,width:1280,height:760}});
// (B) 備考を ON → OFF に戻した(見た目は既定と同じ・保存値が残る)
await page.getByRole("menuitemcheckbox",{name:"備考"}).click(); await page.getByRole("menuitemcheckbox",{name:"備考"}).click();
await page.keyboard.press("Escape"); await dump("B");
await page.reload(); await page.locator("table tbody tr").first().waitFor(); await headers("B");
await openMenu(); await mark(page.getByRole("menu"),"(B) 触って元に戻した＝保存値あり"); await shot(page,"01-now-b-touched",{clip:{x:0,y:0,width:1280,height:760}});
await page.keyboard.press("Escape");
// (C) M24-03 より前に触った人の保存値を再現(備考・セットプレイ件数が ON のまま)
await page.evaluate(()=>localStorage.setItem("combo-list-columns-v1",JSON.stringify({hitType:true,position:true,opponentStance:true,damage:true,recipe:true,tags:true,draftStatus:true,memo:true,setupCount:true})));
await page.reload(); await page.locator("table tbody tr").first().waitFor(); await dump("C"); await headers("C");
await openMenu(); await mark(page.getByRole("menu"),"(C) 既定は OFF だが保存値が勝つ"); await shot(page,"01-now-c-old-saved",{clip:{x:0,y:0,width:1280,height:760}});
// リセット
await page.getByRole("button",{name:"リセット"}).click(); await page.waitForTimeout(300); await dump("D(リセット後)"); await headers("D");
await browser.close();
```

```text
A localStorage[combo-list-columns-v1] = null
A 列見出し = ["","ルート","ダメージ","ヒット種別","始動位置","相手の状態","タグ","登録状態","ステータス","操作"]
shot 01-now-a-untouched
B localStorage[combo-list-columns-v1] = {"hitType":true,"position":true,"opponentStance":true,"damage":true,"recipe":true,"tags":true,"draftStatus":true,"memo":false,"setupCount":false}
B 列見出し = ["","ルート","ダメージ","ヒット種別","始動位置","相手の状態","タグ","登録状態","ステータス","操作"]
shot 01-now-b-touched
C localStorage[combo-list-columns-v1] = {"hitType":true,"position":true,"opponentStance":true,"damage":true,"recipe":true,"tags":true,"draftStatus":true,"memo":true,"setupCount":true}
C 列見出し = ["","ルート","ダメージ","ヒット種別","始動位置","相手の状態","タグ","登録状態","備考","セットプレイ数","ステータス","操作"]
shot 01-now-c-old-saved
D(リセット後) localStorage[combo-list-columns-v1] = null
D 列見出し = ["","ルート","ダメージ","ヒット種別","始動位置","相手の状態","タグ","登録状態","ステータス","操作"]
```

### §A.9 #22 の撮影と API の振る舞い（`$S/tagprobe.mjs` ・ `$S/shot-22.mjs`）

```js
// #22 の API の振る舞い(未設定へ戻せるか)。専用の見本タグで試す
const B="http://localhost:47361";const J={"content-type":"application/json"};
const req=async(m,p,b)=>{const r=await fetch(B+p,{method:m,headers:J,body:b===undefined?undefined:JSON.stringify(b)});const t=await r.text();console.log(m,p,b===undefined?"":JSON.stringify(b),"->",r.status,t);return t?JSON.parse(t):null;};
const t=await req("POST","/api/tags",{name:"試験用タグ(#22)",category:"試験",color:"#22c55e"});
await req("PATCH",`/api/tags/${t.id}`,{name:"試験用タグ(#22)"});
await req("PATCH",`/api/tags/${t.id}`,{name:"試験用タグ(#22)",category:null,color:null});
await req("PATCH",`/api/tags/${t.id}`,{name:"試験用タグ(#22)",category:"",color:""});
await req("PATCH",`/api/tags/${t.id}`,{name:"試験用タグ(#22)",category:""});
```

```text
POST /api/tags {"name":"試験用タグ(#22)","category":"試験","color":"#22c55e"} -> 201 {"id":6,"userId":1,"name":"試験用タグ(#22)","category":"試験","color":"#22c55e"}

PATCH /api/tags/6 {"name":"試験用タグ(#22)"} -> 200 {"id":6,"userId":1,"name":"試験用タグ(#22)","category":"試験","color":"#22c55e"}

PATCH /api/tags/6 {"name":"試験用タグ(#22)","category":null,"color":null} -> 200 {"id":6,"userId":1,"name":"試験用タグ(#22)","category":"試験","color":"#22c55e"}

PATCH /api/tags/6 {"name":"試験用タグ(#22)","category":"","color":""} -> 200 {"id":6,"userId":1,"name":"試験用タグ(#22)","category":"","color":""}

PATCH /api/tags/6 {"name":"試験用タグ(#22)","category":""} -> 200 {"id":6,"userId":1,"name":"試験用タグ(#22)","category":"","color":""}
```

```js
// #22 タグのカテゴリと色を未設定へ戻す操作
import {open,BASE,API,mark,shot} from "./lib.mjs";
const {browser,page}=await open(1280,800);
const tag=async(id)=>JSON.stringify(await (await fetch(`${API}/api/tags/${id}`)).json());
await page.goto(BASE+"/tags/manage"); await page.locator("table tbody tr").first().waitFor();
console.log("表(前):\n"+(await page.locator("table").innerText()));
await shot(page,"22-now-a-table",{clip:{x:0,y:0,width:1280,height:520}});
console.log("tag4(前)",await tag(4));
await page.getByRole("button",{name:"大会で使うを編集"}).click();
const dlg=page.getByRole("dialog"); await dlg.waitFor();
await dlg.getByLabel("カテゴリ").fill("");
await dlg.getByTestId("color-input").fill("");
await mark(dlg,"カテゴリと色を空にした");
await shot(page,"22-now-b-dialog-cleared",{clip:{x:0,y:0,width:1280,height:800}});
const req=page.waitForRequest(r=>r.url().includes("/api/tags/4")&&r.method()==="PATCH");
await dlg.getByRole("button",{name:"保存"}).click();
const r=await req; console.log("PATCH body sent by UI:",r.postData());
const t=page.locator("[data-sonner-toast]").first(); await t.waitFor(); console.log("toast:",(await t.innerText()).replace(/\n/g," / "));
await page.waitForTimeout(600);
console.log("tag4(後)",await tag(4));
console.log("表(後):\n"+(await page.locator("table").innerText()));
await mark(page.getByRole("row",{name:/大会で使う/}),"保存後も残る");
await mark(page.getByRole("row",{name:/試験用タグ/}),"API で空文字を入れた行");
await shot(page,"22-now-c-after",{clip:{x:0,y:0,width:1280,height:520}});
await browser.close();
```

```text
表(前):
名前	カテゴリ	色	使用数	
試験用タグ(#22)		―	0	
編集
削除

使用中	mycombo_status	
#10B981
	0	
練習中	mycombo_status	
#3B82F6
	0	
頻度低下	mycombo_status	
#6B7280
	0	
大会で使う	用途	
#ef4444
	0	
編集
削除

未整理	―	―	0	
編集
削除
shot 22-now-a-table
tag4(前) {"id":4,"userId":1,"name":"大会で使う","category":"用途","color":"#ef4444"}
shot 22-now-b-dialog-cleared
PATCH body sent by UI: {"name":"大会で使う"}
toast: タグを更新しました
tag4(後) {"id":4,"userId":1,"name":"大会で使う","category":"用途","color":"#ef4444"}
表(後):
名前	カテゴリ	色	使用数	
試験用タグ(#22)		―	0	
編集
削除

使用中	mycombo_status	
#10B981
	0	
練習中	mycombo_status	
#3B82F6
	0	
頻度低下	mycombo_status	
#6B7280
	0	
大会で使う	用途	
#ef4444
	0	
編集
削除

未整理	―	―	0	
編集
削除
shot 22-now-c-after
```

### §A.10 #17 配布物の置き方で起動したときのログの場所

★本実測は `TACPENDIUM_DB_PATH=dist.db` を渡したため、DB は作業ディレクトリ（`elsewhere/dist.db`）にできた。配布物をそのまま起動したときとは環境変数 1 つ分違う（開発者の実データの置き場へ DB を作らないため）。ログの置き場の結論には影響しない。

```bash
# 実行ファイルを distdir/ に置き、同じ場所に config.toml(ポートだけ 47362)を置く。作業ディレクトリは elsewhere/
mkdir -p $S/distdir $S/elsewhere && cp $S/tacpendium $S/distdir/tacpendium && cp /home/user/combomgr/config.toml.example $S/distdir/config.toml && sed -i 's/^port = 47318/port = 47362/' $S/distdir/config.toml && grep -n '^port\|^file\|^path' $S/distdir/config.toml
cd $S/elsewhere && (TACPENDIUM_DB_PATH=dist.db nohup ../distdir/tacpendium > run.out 2>&1 &); sleep 5
curl -s localhost:47362/api/health; echo
curl -s localhost:47362/api/config | node -e 'console.log(JSON.stringify(JSON.parse(require("fs").readFileSync(0)).logging))'
echo "--- find logs"; find $S/distdir $S/elsewhere -name '*.log' -o -name '*.db' | sort
echo "--- cwd 基準で開くと:"; ls -la $S/elsewhere/logs/tacpendium.log 2>&1
echo "--- 実行ファイル基準:"; ls -la $S/distdir/logs/tacpendium.log 2>&1
# 停止: 最初の pkill -f "$S/distdir/tacpendium" は相対パスで起動したため当たらなかった。PID を指定して止めた
kill 9615
```

```text
10:port = 47362
17:path = ""
23:file = "logs/tacpendium.log"
{"status":"ok","version":"0.1.0"}

{"level":"info","file":"logs/tacpendium.log","maxSizeMb":10,"maxBackups":5,"maxAgeDays":30}
--- find logs
/tmp/claude-0/-home-user-combomgr/27c73ac3-99d9-5ada-9f42-d3a08517e534/scratchpad/m48/distdir/logs/tacpendium.log
/tmp/claude-0/-home-user-combomgr/27c73ac3-99d9-5ada-9f42-d3a08517e534/scratchpad/m48/elsewhere/dist.db
--- cwd 基準で開くと:
ls: cannot access '/tmp/claude-0/-home-user-combomgr/27c73ac3-99d9-5ada-9f42-d3a08517e534/scratchpad/m48/elsewhere/logs/tacpendium.log': No such file or directory
--- 実行ファイル基準:
-rw------- 1 root root 4859 Sep 26 10:17 /tmp/claude-0/-home-user-combomgr/27c73ac3-99d9-5ada-9f42-d3a08517e534/scratchpad/m48/distdir/logs/tacpendium.log
(停止の確認) pgrep → stopped ／ curl localhost:47362 → 47362 down
```

### §A.11 #17 ・ #21 の撮影（`$S/shot-17-21.mjs`）

```js
// #17 設定画面の詳細情報 ／ #21 ユーザー選択
import {open,BASE,API,mark,shot} from "./lib.mjs";
const {browser,page}=await open(1280,900);
await page.goto(BASE+"/settings"); await page.getByText("ログファイルパス").waitFor(); await page.waitForTimeout(800);
const det=page.locator("section").filter({hasText:"ログファイルパス"}).last();
console.log("詳細情報の節:\n"+(await det.innerText()));
console.log("GET /api/config logging =",JSON.stringify((await (await fetch(API+"/api/config")).json()).logging));
console.log("GET /api/health =",await (await fetch(API+"/api/health")).text());
await det.scrollIntoViewIfNeeded(); await mark(det.getByText("logs/tacpendium.log"),"相対パス");
await det.screenshot({path:"/home/user/combomgr/docs/progress/M48-01-mock/17-now-details.png"}); console.log("shot 17-now-details");
// #21: 2 人目を API で作る → 選択画面が出る
const r=await fetch(API+"/api/users",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name:"サブ垢"})}); console.log("POST /api/users",r.status,await r.text());
await page.goto(BASE+"/combos"); await page.getByTestId("user-select-title").waitFor();
console.log("選択画面の本文:\n"+(await page.locator("body").innerText()));
await mark(page.getByTestId("user-select-title").locator(".."),"(1) 最初に開いたとき");
await shot(page,"21-now-a-select",{clip:{x:0,y:0,width:1280,height:520}});
await page.getByTestId("user-select-grid").getByRole("button").first().click();
await page.locator("table tbody tr").first().waitFor(); console.log("選んだ後 URL:",page.url());
await shot(page,"21-now-b-selected",{clip:{x:0,y:0,width:1280,height:260}});
await page.reload(); await page.getByTestId("user-select-title").waitFor();
console.log("再読み込み後: 選択画面に戻った。URL:",page.url());
await mark(page.getByTestId("user-select-title").locator(".."),"(2) 再読み込みで戻った");
await shot(page,"21-now-c-after-reload",{clip:{x:0,y:0,width:1280,height:520}});
await browser.close();
```

```text
詳細情報の節:
詳細情報
ログファイルパス:logs/tacpendium.log
バージョン:0.1.0
初回ガイドを見る
GET /api/config logging = {"level":"info","file":"logs/tacpendium.log","maxSizeMb":10,"maxBackups":5,"maxAgeDays":30}
GET /api/health = {"status":"ok","version":"0.1.0"}

shot 17-now-details
POST /api/users 201 {"id":2,"name":"サブ垢"}

選択画面の本文:
だれとして使いますか

選んだ名前で、タグやプリセットが分かれます。あとから選び直せます。

default
サブ垢
shot 21-now-a-select
選んだ後 URL: http://localhost:5182/combos
shot 21-now-b-selected
再読み込み後: 選択画面に戻った。URL: http://localhost:5182/combos
shot 21-now-c-after-reload
```

### §A.12 モックの生成（`$S/gen_mock.py`）

モックの HTML は scratchpad のスクリプトで書いた（本体はコミットしていない。生成物＝`docs/progress/M48-01-mock/*.html`）。

### §A.13 FR301 に画面から届くかの実測（レビュー 高-1 の後・`$S/fr301-ui.mjs` ・ `$S/fr301-ui2.mjs`）

1 本目のスクリプトは、2 回目の操作の前の再読み込みで利用者の選択画面に戻り、止まった（利用者が 2 人いるため＝#21 の挙動そのもの）。2 本目で選び直して続けた。

```js
// レビュー 高-1 の実測: 同じレシピの「通常」と「カウンター」を登録し、別々の相手技へ採用して、マイリスト ① から順に PC 版を作る
import {open,BASE,API,mark,shot,adoption} from "./lib.mjs";
const J={"content-type":"application/json"};
const mk=(ids)=>ids.map((id,i)=>({stepOrder:i+1,moveId:id}));
const create=async(hitType)=>{const r=await fetch(API+"/api/combos",{method:"POST",headers:J,body:JSON.stringify({characterId:1,isDraft:false,position:"corner_opponent",knockdownAdvantage:25,damage:1800,hitType,starterMoveId:1050,steps:mk([1050,1049,1070]),memo:"M48-01 高-1 実測("+hitType+")"})});const t=await r.text();console.log("POST /api/combos",hitType,r.status,t.slice(0,120));return JSON.parse(t).id;};
const a=await create("normal"); const b=await create("counter");
for (const [cid,mid] of [[a,818],[b,820]]) { const r=await fetch(API+"/api/combo-punishes",{method:"POST",headers:J,body:JSON.stringify({comboId:cid,opponentMoveId:mid})}); console.log("adopt",cid,mid,r.status); }
await adoption("高-1 前");
const {browser,page}=await open(1280,900);
await page.goto(BASE+"/punish/list?self=1&opp=5&guard=block");
await page.getByTestId("user-select-grid").getByRole("button",{name:"default"}).click();
const sec=()=>page.locator("section").filter({hasText:"区分を判定できない反撃"});
const expandAll=async()=>{ for (let i=0;i<20;i++){ const e=sec().getByRole("button",{name:"expand",exact:true}); if(!(await e.count())) return; await e.first().click(); await page.waitForTimeout(100);} };
const click=async(moveName,comboId)=>{
  await page.getByText("区分を判定できない反撃").click(); await expandAll();
  const conv=sec().getByTestId("punish-unclassified-convertible");
  const row=conv.locator("li").filter({hasText:moveName}).locator("li").filter({hasText:`コンボ #${comboId}`});
  console.log(`① に コンボ #${comboId}（${moveName}）のボタンがあるか:`, await row.getByRole("button",{name:"パニッシュカウンター版を作る"}).count());
  await row.getByRole("button",{name:"パニッシュカウンター版を作る"}).click();
  const t=page.locator("[data-sonner-toast]").first(); await t.waitFor(); console.log("toast:",(await t.innerText()).replace(/\n/g," / "));
  await page.waitForTimeout(800);
};
await click("中昇龍拳",a); await adoption("通常版から PC 版を作った後");
await page.reload(); await click("OD昇龍拳",b);
await shot(page,"09-now-fr301-toast",{clip:{x:0,y:0,width:1280,height:900}});
await adoption("カウンター版から PC 版を作った後(FR301)");
await browser.close();
```

```text
POST /api/combos normal 201 {"id":10,"characterId":1,"isDraft":false,"damage":1800,"starterMoveId":1050,"position":"corner_opponent","hitType":"norm
POST /api/combos counter 201 {"id":11,"characterId":1,"isDraft":false,"damage":1800,"starterMoveId":1050,"position":"corner_opponent","hitType":"coun
adopt 10 818 204
adopt 11 820 204
[高-1 前] block tab: 813(弱波動拳):[#9/punish_counter] 817(弱昇龍拳):[#6/punish_counter/from#2] 819(強昇龍拳):[#7/punish_counter/from#1] | unclassified: 818(中昇龍拳):[#10/normal] 819(強昇龍拳):[#3/drive_impact_punish_counter] 820(OD昇龍拳):[#11/counter]
① に コンボ #10（中昇龍拳）のボタンがあるか: 1
toast: パニッシュカウンター版を作成しました / 通常版の合計ダメージに、始動技ダメージの20%を加えて登録しました。生成したダメージは、始動技が多段の場合に実測と異なる可能性があります。生成後に実測値へ調整してください。 / 開く
[通常版から PC 版を作った後] block tab: 813(弱波動拳):[#9/punish_counter] 817(弱昇龍拳):[#6/punish_counter/from#2] 818(中昇龍拳):[#12/punish_counter/from#10] 819(強昇龍拳):[#7/punish_counter/from#1] | unclassified: 819(強昇龍拳):[#3/drive_impact_punish_counter] 820(OD昇龍拳):[#11/counter]
node:internal/modules/run_main:123
    triggerUncaughtException(
    ^

locator.click: Timeout 30000ms exceeded.
Call log:
[2m  - waiting for getByText('区分を判定できない反撃')[22m

    at click (/tmp/claude-0/-home-user-combomgr/27c73ac3-99d9-5ada-9f42-d3a08517e534/scratchpad/m48/fr301-ui.mjs:15:39)
    at /tmp/claude-0/-home-user-combomgr/27c73ac3-99d9-5ada-9f42-d3a08517e534/scratchpad/m48/fr301-ui.mjs:24:28 {
  log: [ "  - waiting for getByText('区分を判定できない反撃')" ],
  name: 'TimeoutError'
}

Node.js v22.22.2
```

```js
// 高-1 の実測の続き(1 本目の再読み込みで利用者の選択画面に戻り止まったため、選び直してから 2 本目を押す)
import {open,BASE,shot,adoption} from "./lib.mjs";
await adoption("続きの前");
const {browser,page}=await open(1280,900);
await page.goto(BASE+"/punish/list?self=1&opp=5&guard=block");
await page.getByTestId("user-select-grid").getByRole("button",{name:"default"}).click();
const sec=()=>page.locator("section").filter({hasText:"区分を判定できない反撃"});
await page.getByText("区分を判定できない反撃").click();
for (let i=0;i<20;i++){ const e=sec().getByRole("button",{name:"expand",exact:true}); if(!(await e.count())) break; await e.first().click(); await page.waitForTimeout(100);}
const row=sec().getByTestId("punish-unclassified-convertible").locator("li").filter({hasText:"OD昇龍拳"}).locator("li").filter({hasText:"コンボ #11"});
console.log("① に コンボ #11（OD昇龍拳・カウンター）のボタンがあるか:", await row.getByRole("button",{name:"パニッシュカウンター版を作る"}).count());
await row.getByRole("button",{name:"パニッシュカウンター版を作る"}).click();
const t=page.locator("[data-sonner-toast]").first(); await t.waitFor(); console.log("toast:",(await t.innerText()).replace(/\n/g," / "));
await shot(page,"09-now-fr301-toast",{clip:{x:0,y:0,width:1280,height:900}});
await page.waitForTimeout(800);
await adoption("カウンター版から PC 版を作った後(FR301)");
await browser.close();
```

```text
[続きの前] block tab: 813(弱波動拳):[#9/punish_counter] 817(弱昇龍拳):[#6/punish_counter/from#2] 818(中昇龍拳):[#12/punish_counter/from#10] 819(強昇龍拳):[#7/punish_counter/from#1] | unclassified: 819(強昇龍拳):[#3/drive_impact_punish_counter] 820(OD昇龍拳):[#11/counter]
① に コンボ #11（OD昇龍拳・カウンター）のボタンがあるか: 1
toast: この確定反撃は既に登録されています / 登録済みのパニッシュカウンター版を開けます / 開く
shot 09-now-fr301-toast
[カウンター版から PC 版を作った後(FR301)] block tab: 813(弱波動拳):[#9/punish_counter] 817(弱昇龍拳):[#6/punish_counter/from#2] 818(中昇龍拳):[#12/punish_counter/from#10] 819(強昇龍拳):[#7/punish_counter/from#1] | unclassified: 819(強昇龍拳):[#3/drive_impact_punish_counter]
```



---

*以上、M48-01 決定材料。配置 `docs/progress/M48-01-report.md`。*
