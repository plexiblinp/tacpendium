# M48-RESEARCH-01 調査報告

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M48-RESEARCH-01-preset-alias-missing-rows.md`（v1.0.0） |
| 種別 | RESEARCH（read-only・事実の列挙のみ） |
| 調査モード | 自動モード（開発者の選択） |
| 調査日 | 2026-09-27 |
| 対象の HEAD | `7c91b1c`（ブランチ `claude/keen-fermi-grm5gf`。調査開始時点で作業ツリーの差分 0） |
| 計測環境 | Linux コンテナ（Go 1.26.8・Python 3・SQLite 3.45.1・Vitest 3.2.7）。使い捨て DB（`migrations/*.up.sql` を新規 DB へ流したもの）とリポジトリの複製だけを使った。開発者の実 DB は開いていない |
| 書き込み | 本報告と `docs/progress/progress-log.md` の索引 1 節だけ。ソース・マイグレ・seed・テスト・`docs/design/`・`followup-backlog.md` の変更なし |

---

## 0. 要旨

| 条件（生成器の理由コード） | numeric：ボタン | srk：ボタン | numeric：技（全 3057 行中） | srk：技 |
|---|---|---|---|---|
| `derived`（`is_derived=true` で層 A の対象外） | **459** | **459** | 549 | 549 |
| `collision`（同キャラ内で表記が被り両方落とす） | **75** | **66** | 136 | 118 |
| `derived-no-command`（派生かつ `command` 空） | 9 | 9 | 20 | 20 |
| `no-command`（非派生で `command` 空） | 5 | 5 | 6 | 6 |
| `index-skip`（`raw{-}` で正規化できない） | 3 | 3 | 2 | 2 |
| `rush-original-unfilled`（元技に表記が無い DR 版） | 3 | 3 | 34 | 24 |
| CSV に無い（生成器の入力外） | 4 | 4 | 35 | 35 |
| 説明なし | **0** | **0** | **0** | **0** |
| 計 | **558** | **549** | 782 | 754 |

- 今の CSV で生成器を回すと、seed DB の numeric ・srk の行と**過不足なく一致した**（§1-2）。⇒ 行が無い技はすべて、生成器が理由コード付きで記録している。
- **最大の原因は被り（一意制約）ではなく `is_derived=true` である**（numeric のボタン 558 のうち 459）。ターゲットコンボ 118 は全部これ。
- `M48-06` が代理指標で「被りの候補」とした 366（＋判定できず 4）のうち、生成器が実際に被りで落としたのは **75** で、**292 は `derived`** だった（§2 A-3）。
- 一意制約を外して被りの行を足すと、逆引きの第 1 段で当たりが 2 件以上になる表記が **62 キー（23 キャラ）** 生まれる。いまは 0 である（§4 C-1）。

---

## 1. 数え方

### 1-1 使った DB ・関数

| 何を | どうしたか |
|---|---|
| DB | `migrations/000001〜000009` の `.up.sql` を、スクラッチの新規 SQLite ファイルへ番号順に流した（`M48-06` 付録 A と同じ手順）。`moves` 3057 行 ・`preset_aliases` は official_ja_move 3057 ／ numeric 2275 ／ srk 2303 行 |
| ボタンの母集団 | `M48-06` 付録 A の `count.test.ts` を**逐語で**使い、`@` を `web/src` へ向けた Vitest の設定で走らせた（`surfaceBuckets`・`deriveSpecialFamilies`・`resolveMoveLabel`・`resolveFamilyLabel`）。出す項目だけを足した（ボタンの move id、必殺技の全変種の id）。判定の式は変えていない |
| 行が無い理由 | **生成器そのもの**（`internal/seedgen` の `GenerateAliases`）を、リポジトリの複製の中から全 31 キャラの CSV に対して numeric ・srk で回し、`AliasResult.Unfilled` の理由コードを move ごとに引いた。代理指標は使っていない |
| 置き場 | スクラッチ（`/tmp/claude-0/.../scratchpad/`。セッション終了で消える）。再現の手順は付録 B |

### 1-2 生成器の出力と seed DB の突き合わせ

| 突き合わせ | numeric | srk |
|---|---|---|
| 生成器の行（キャラ別。`drive_parry` 31 を含む） | 1996 | 2024 |
| ＋ 移動系 9 code × 31 キャラ | 279 | 279 |
| ＝ 生成器の総行数 | **2275** | **2303** |
| seed DB の行数 | **2275** | **2303** |
| (キャラ, move_code, 表記) の集合の差 | **0 件（双方向）** | **0 件（双方向）** |

- `drive_parry` は CSV では `category=system` の攻撃行として生成器に入り（`MP+MK`）、DB でも `system` である。上の差 0 は `drive_parry` を含めて数えた。
- ⇒ **seed DB の numeric ・srk の行は、今の CSV に今の生成器を当てた結果と同一である。** 生成の後に手で足した行・消した行は無い。

### 1-3 `M48-06` の数との突き合わせ

| 数 | `M48-06` | 本調査 |
|---|---|---|
| ボタン（6 タブ） | 1088 | 1088 |
| 出ない（numeric ／ srk） | 574 ／ 565 | 574 ／ 565 |
| 行なし（型 B。numeric ／ srk） | 558 ／ 549 | 558 ／ 549 |
| Vitest の出力の JSON | 付録 A の出力 | **逐語で一致** |

代理指標の突き合わせは §2 A-3 に置く。

### 1-4 数え方の注意（事実）

- `M48-06` の 558 は**ボタンの数**であり、技の数ではない。必殺技は系統 1 つで 1 ボタン（変種が 4〜5 行）。**同じ技が 2 つのタブに出るボタンがある**（例 `jp/departure_window_double_warp_od` は必殺技タブとキャラ固有状態タブの両方、`blanka/blanka_chan_bomb_activated` も同じ）。numeric の 558 ボタンは、異なる move の組にすると **514 組**、裏にある move は **577 行**である。
- 母集団の全体（技の単位）は §2 A-2 の後半に置く（行あり 2275 ／ 行なし 782）。

---

## 2. A 行が無い理由の全数

### A-1 行を作る所と、作らない条件

**行を作る所**は 1 か所だけである。

| 役割 | 位置 |
|---|---|
| 生成器（規則） | `internal/seedgen/generate_m2002.go` の `GenerateAliases`（:431）→ `resolveCharacter`（:516〜:690） |
| CLI | `cmd/seedgen/main.go` の `-mode aliases`（`runAliases` :378） |
| 出力（適用済み） | `migrations/000008_data_seed_preset_aliases.up.sql`（M33-02 が旧 111 本を 9 本へ潰した結果。ヘッダ :2「行 7635」） |
| 手書きの表 | 層 C-3 の対象集合 `noInputDerivedTargets`（:256）。値は持たない（`name_ja` を複製） |

**行を作らない条件**（`resolveCharacter` の評価順）：

| # | 条件 | 理由コード | 位置 |
|---|---|---|---|
| 1 | 移動系 9 code | —（別経路で必ず作る） | :548 |
| 2 | `category=rush_variant` は後段で合成 | — | :551 |
| 3 | 層 B（`standing_`/`crouching_`/`jumping_` ＋強度＋ボタンの完全形）が当たれば作る | — | `layerB` :337 |
| 4 | **`is_derived=true` かつ `command` あり** | `derived` | :571 → :587 |
| 5 | `is_derived=true` かつ `command` 空。層 C-3 の 18 件だけ `name_ja` で作る | `derived-no-command` | :576〜:585 |
| 6 | 非派生で `command` 空 | `no-command` | :592 |
| 7 | `command` が `moveindex` で正規化できない（`raw{`・`cond{`・語彙外） | `index-skip` | :596 ・:601 |
| 8 | **同キャラ内で表記が 2 件以上に一致**（両方とも落とす。移動系の表記と一致しても落とす） | `collision` | `dropCollisions` :726（:735 ・:742）、呼び出し :622〜:624 |
| 9 | DR 版で `original_move_code` が空・実在しない | `rush-no-original` | :632 ・:651 |
| 10 | DR 版で元技に表記が無い（元技が #4〜#8 で落ちた） | `rush-original-unfilled` | :657 |
| 11 | DR 版どうし・DR 版と基底の被り | `collision` | :671〜:673 |
| 12 | **CSV に行が無い技**（生成器の入力に入らない） | —（記録されない） | 入力は `character_data/*.csv` だけ |

- #4 の境界は `moveindex` と同じである（コメント :62〜:68「派生技は元技と同じ command を持つことが多く、載せると 1:N になる」）。
- 実データで当たった条件は #4〜#8 ・#10 ・#12 の 7 つ。#9 は 0 件。

### A-2 行の無い技の振り分け

#### ボタン（`M48-06` の母集団）：タブ × 条件

| タブ | numeric 計 | collision | derived | derived-no-command | no-command | index-skip | rush-original-unfilled | CSV に無い |
|---|---|---|---|---|---|---|---|---|
| 必殺技（系統） | 193 | 24 | 163 | 5 | 0 | 1 | 0 | 0 |
| 特殊技 | 68 | 11 | 50 | 3 | 4 | 0 | 0 | 0 |
| ターゲットコンボ | 118 | 0 | **118** | 0 | 0 | 0 | 0 | 0 |
| SA | 42 | 19 | 22 | 0 | 1 | 0 | 0 | 0 |
| 未分類 | 13 | 7 | 2 | 0 | 0 | 0 | 0 | 4 |
| キャラ固有状態 | 124 | 14 | 104 | 1 | 0 | 2 | 3 | 0 |
| **計** | **558** | **75** | **459** | **9** | **5** | **3** | **3** | **4** |

- srk は特殊技のタブだけが違う＝計 59（collision 2 ・derived 50 ・derived-no-command 3 ・no-command 4）。他のタブは numeric と同数。srk の計は **549**（collision 66）。
- 必殺技の系統は「通常変種（なし ／ 弱 ／ 中 ／ 強）の id すべての理由」を引いた。**すべての系統で変種の理由は 1 つにそろった**（混在 0）。OD の変種しか無い系統 14 は全変種で引いた。
- **説明なし 0。**
- 「CSV に無い」4 ＝ `zangief` の `standing_light_punch_rapid`・`crouching_light_punch_rapid`・`crouching_light_kick_rapid` と `dhalsim/crouching_light_punch_rapid`。`M20-02` 完了報告 :70 に「CSV に存在せず `000051` 由来」とある。

#### ボタン：キャラ × 条件（numeric）

| キャラ | 計 | collision | derived | derived-no-command | no-command | index-skip | rush-original-unfilled | CSV に無い |
|---|---|---|---|---|---|---|---|---|
| aki | 7 | 1 | 5 | 1 |  |  |  |  |
| akuma | 19 | 2 | 17 |  |  |  |  |  |
| alex | 22 | 1 | 20 | 1 |  |  |  |  |
| blanka | 43 | 2 | 38 |  |  | 3 |  |  |
| c_viper | 15 |  | 15 |  |  |  |  |  |
| cammy | 19 | 2 | 17 |  |  |  |  |  |
| chun_li | 14 | 4 | 7 | 1 | 2 |  |  |  |
| dee_jay | 16 | 1 | 15 |  |  |  |  |  |
| dhalsim | 20 | 6 | 13 |  |  |  |  | 1 |
| e_honda | 11 | 1 | 10 |  |  |  |  |  |
| ed | 11 | 1 | 8 |  | 2 |  |  |  |
| elena | 20 |  | 19 |  | 1 |  |  |  |
| guile | 9 | 2 | 6 | 1 |  |  |  |  |
| ingrid | 31 | 27 | 4 |  |  |  |  |  |
| jamie | 56 |  | 53 |  |  |  | 3 |  |
| jp | 10 |  | 8 | 2 |  |  |  |  |
| juri | 14 | 1 | 13 |  |  |  |  |  |
| ken | 15 |  | 15 |  |  |  |  |  |
| kimberly | 20 | 3 | 17 |  |  |  |  |  |
| lily | 23 | 3 | 20 |  |  |  |  |  |
| luke | 12 |  | 12 |  |  |  |  |  |
| m_bison | 9 |  | 9 |  |  |  |  |  |
| mai | 43 | 2 | 41 |  |  |  |  |  |
| manon | 6 |  | 4 | 2 |  |  |  |  |
| marisa | 26 | 9 | 16 | 1 |  |  |  |  |
| rashid | 22 | 3 | 17 | 2 |  |  |  |  |
| ryu | 9 | 3 | 6 |  |  |  |  |  |
| sagat | 5 |  | 5 |  |  |  |  |  |
| terry | 9 |  | 9 |  |  |  |  |  |
| yasmine | 16 |  | 16 |  |  |  |  |  |
| zangief | 8 | 3 | 2 |  |  |  |  | 3 |
| **計** | **558** | **75** | **459** | **9** | **5** | **3** | **3** | **4** |

（キャラ × タブ × 条件の全セルは付録 A の技単位の表で引ける。）

#### 技の単位：カテゴリ × 条件（全 3057 行）

| カテゴリ | numeric 行あり | 行なし計 | collision | derived | derived-no-command | no-command | index-skip | rush-original-unfilled | CSV に無い |
|---|---|---|---|---|---|---|---|---|---|
| normal | 560 | 19 | 14 | 1 | 0 | 0 | 0 | 0 | 4 |
| special | 560 | 464 | 88 | 356 | 17 | 1 | 2 | 0 | 0 |
| unique | 125 | 68 | 11 | 50 | 3 | 4 | 0 | 0 | 0 |
| target_combo | 8 | 118 | 0 | 118 | 0 | 0 | 0 | 0 | 0 |
| super_art | 96 | 42 | 19 | 22 | 0 | 1 | 0 | 0 | 0 |
| critical_art | 32 | 0 |  |  |  |  |  |  |  |
| throw | 73 | 6 | 4 | 2 | 0 | 0 | 0 | 0 | 0 |
| drive_impact | 31 | 0 |  |  |  |  |  |  |  |
| rush_variant | 480 | 34 | 0 | 0 | 0 | 0 | 0 | 34 | 0 |
| system | 310 | 31 | 0 | 0 | 0 | 0 | 0 | 0 | 31 |
| **計** | **2275** | **782** | **136** | **549** | **20** | **6** | **2** | **34** | **35** |

- srk：行あり 2303 ／ 行なし 754（collision 118 ・rush-original-unfilled 24。他は同数）。numeric と違うセルは付録 A-2。
- `system` の 31 ＝ `drive_reversal` × 31 キャラ（`000004` :3071〜。CSV に無く、移動系 9 code にも入っていない）。ボタンの母集団には出ない。
- キャラ × カテゴリ × 条件の全セルは付録 A-1。

### A-3 被り（一意制約）で落ちたもの：表記と相手の対

**生成器が作る表記そのもの**（`dropCollisions` の記録）で対にした。

- numeric：**61 の表記 ・136 行**（2 件の組 56 ・3 件 3 ・6 件 1 ・9 件 1）。srk：**52 の表記 ・118 行**。
- 被った相手は**全件、同じく行が無い**（両方落とす規則どおり）。移動系の表記と被った行は 0。
- ボタンに出る 75（numeric）の全件は付録 C。表記ごとの全組は付録 D。

**`M48-06` の代理指標との差**（numeric ・ボタン単位）

| `M48-06` の代理指標 | 件数 | 本調査の理由コード |
|---|---|---|
| `command` が別の技と一致（被りの候補） | 366 ＋ 判定できず 4 ＝ **370** | **collision 75** ／ **derived 292** ／ index-skip 3 |
| `command` は一意 | 167 | **derived 167** |
| `command` 空 | 17 | derived-no-command 9 ／ no-command 5 ／ rush-original-unfilled 3 |
| CSV に無い | 4 | CSV に無い 4 |

- `M48-06` の「判定できず」4 は OD の変種しか無い系統である。本調査は全変種の id を引いたため判定でき、4 とも「被りの候補」側に入った（代理指標の 366 ＋ 4 ＝ 370）。
- 代理指標の「被りの候補」370 のうち 292 が `derived` なのは、**派生技は元技と同じ `command` を持つことが多い**（生成器のコメント :62〜:68）ためである。`command` は被っていても、派生側は被りの判定の前に `derived` で外れる。
- `M48-06` §3-2 の表は `eagle_spike` の相手に `buffed_light_eagle_spike`（【強化】版）を挙げている。**生成器の記録では、被りの相手は `arabian_skyhigh_*` だけである**。【強化】版 4 行は `is_derived=true` で `derived` として先に外れている（§5-1）。

### A-4 条件が入った時期と記録

**git の履歴は浅い**：このクローンは shallow で、最古のコミットは `ae9e336`（2026-09-22）。`generate_m2002.go` の履歴はそれ以前に遡れない。以下は文書の記録による。

| 条件 | 入った時期・場所 | 記録にある経緯 | 意図か結果か（記録の範囲） |
|---|---|---|---|
| `derived`（#4） | `M20-02`（2026-08-13） | **開発者裁定 U-2**「字義どおり非派生のみ。派生 281 行は投入せず申し送る」（`docs/progress/phase3/M20-02-completion-report.md` :30）。判断の材料＝派生を層 A へ広げると投入は 809 → 849 行（正味 +40）だが、衝突で落ちる非派生行が 84 → 152 行へ増える（同 :35） | **意図して落とした**（裁定あり）。「申し送る」の先は、`followup-backlog.md` に派生の表記を扱う行は見つからなかった（`281`・`派生`・`derived` で検索）＝**申し送り先の行は未確認** |
| `derived`（TC が当たる理由） | M14-03b 期（2026-07-09） | `docs/seed-data/target-combo-and-derived-flag-rules.md` §1.4 ・確認 1-A（:102）。TC の 3 類型のうち、前段が当たらないと出ない型（パターン 1 ・2）を `is_derived=true`（索引外）、空振りでも出る型（パターン 3）を `false` とする | `is_derived` は**索引（コマンド入力の解決）のため**の旗として入った。表記への影響は、この文書には書かれていない。TC 126 のうち `false` は 8 行で、その 8 行には行がある |
| `derived` が表記も落とすこと | 教訓 52 ・58 ・79 | `character_data/command-correction-history.md` :1068（教訓 52）「`is_derived` は表記と索引の両方を同時に落とす」、:1161（教訓 58）「`is_derived=true` の代償として表記エイリアスが出ない」、:1457（教訓 79）「`dee_jay` の 10 行は `collision` から `derived` へ移っただけで、表記は依然として出ない。`sagat` の同型 6 行も同じ」 | **既知の結果として記録されている**（意図の対象は索引。表記が落ちるのは副作用として記録） |
| `collision`（#8） | `M20-02`（2026-08-13） | 指示書 `M20-02` §4.11 #3 ・§9.3-5「同一キャラ内で表記が衝突した行は投入せず全件報告。規則を調整して衝突を解くか、その行だけ外すかは設計卓が決める。製造は独断で片方を捨てない」（`docs/instructions/M20-02-alias-generation-rules.md` :436 ・:581）。`DES-004` §5.5「両方落とす」（:720〜） | **意図して落とした**（指示書と設計書に規則がある）。当時の実測は numeric 35 キー ・84 行 |
| 一意制約そのもの | `M20-03`（旧 000074 ・000075） | `DES-003` §3.9 :778〜:786「★2 技 1 表記を禁じる」「2 を消すと逆引きの決定論が壊れる」 | **意図**（設計書に規則がある） |
| `derived-no-command` の層 C-3 | `M20-06`（D-367 ・D-373）、第四波（2026-09-02 開発者判断） | 生成器 :226〜:255 付近のコメント。27 件のうち 13 件、第四波 11 件のうち 5 件だけを投入。外した 6 件（`akuma/gou_hadoken_max_holding_*` ほか）は理由付きで列挙 | **意図して落とした**（開発者判断あり） |
| `index-skip` | `M17-02`（`moveindex` の skip 規則） | 生成器 :86 | 結果（規則の帰結）。個別の記録は未確認 |
| `rush-original-unfilled` | `M20-02` | 生成器 :88。元技が落ちれば DR 版も落ちる | 結果（元技の帰結） |
| CSV に無い | `_rapid`＝旧 `000051`、`drive_reversal`＝`000004` | `M20-02` 完了報告 :70 | `_rapid` は「埋めないのが正しい」と記録。`drive_reversal` は未確認 |

---

## 3. B 個別の事実

### B-1 3 例の各変種

| 系統 | 変種 | `is_derived` | numeric の表記 | 条件 | 相手 |
|---|---|---|---|---|---|
| `rashid/eagle_spike` | 弱 ・中 ・強 ・OD | false | `214LK` ／ `214MK` ／ `214HK` ／ `214K+K` | **collision** | `arabian_skyhigh_{light,medium,heavy,od}`（相手も collision） |
| 同（【強化】版） | `buffed_{light,medium,heavy,od}_eagle_spike` | **true** | （作られない） | **derived** | — |
| `akuma/gou_hadoken` | 弱 ・中 ・強 ・OD | false | `236LP` ／ `236MP` ／ `236HP` ／ `236P+P` | **collision** | `zanku_hadoken_{light,medium,heavy,od}` |
| 同（ホールド） | `gou_hadoken_holding_{light,medium,heavy,od}` | **true** | （作られない。`command` は `… hold`） | **derived** | — |
| 同（最大ホールド） | `gou_hadoken_max_holding_{light,medium,heavy}` | true | （作られない。`command` 空） | **derived-no-command** | — |
| `chun_li/hundred_lightning_kicks` | 弱 ・中 ・強 ・OD | false | `236LK` ／ `236MK` ／ `236HK` ／ `236K+K` | **collision** | `aerial_hundred_lightning_kicks_{light,medium,heavy,od}` |

srk も同じ表記 ・同じ条件である。

### B-2 豪波動拳のホールド系と、lily の OD コンドルダイブ(派生)

- **`akuma/gou_hadoken_holding_*`（4 行）**：CSV で `is_derived=true`、`command` は `d dr r plus p_l hold` 等。条件は **`derived`**（#4）。`command` は被っていないが、被りの判定より前に外れる。
- **`akuma/gou_hadoken_max_holding_*`（3 行）**：`is_derived=true` ・`command` 空。条件は **`derived-no-command`**（#5）。層 C-3 の対象から**開発者判断（2026-09-02）で外されている**（生成器 :243「ボタンを押し続けている(何も押さずに待つのとは違う)」）。
- `M48-06` §3-2 の注は、ホールド系を followup `seed-alias-collision-change-unfiled` の (b)（ホールド 2 段階の衝突）が扱うとしている。**今の生成器の記録では、豪波動拳のホールド系は `collision` ではなく `derived` である。**
- **`lily/windclad_od_condor_dive_follow_up`**：`is_derived=true` ・`command` 空で、層 C-3 の対象（`noInputDerivedTargets` :258）。**値の規則は「`name_ja` をそのまま複製する」**（生成器 :228 ・:579）。⇒ numeric ・srk の表記が `ODコンドルダイブ(派生)` になるのは規則どおりの結果である。同系統の `windclad_condor_dive`・`windclad_od_condor_dive` は `derived`（行なし）。

### B-3 キャラ固有状態タブの 127

| 内訳 | numeric | srk |
|---|---|---|
| 行はあるが公式名と同じ表記 | 3 | 3 |
| 行なし：derived | **104** | 104 |
| 行なし：collision | 14 | 14 |
| 行なし：rush-original-unfilled | 3 | 3 |
| 行なし：index-skip | 2 | 2 |
| 行なし：derived-no-command | 1 | 1 |
| **計** | **127** | **127** |

- collision 14 ＝ ingrid 11（`sun_flare_*` と SA の Lv 段階）・dhalsim 2（`sa2_yoga_sunburst_holding` と `_max_holding`）・juri 1（`fuhajin_od`）。付録 C のタブ列で数えた。
- rush-original-unfilled 3 ＝ `jamie/rush_drink_level_1_standing_light_punch`・`rush_drink_level_3_hermits_elbow`・`rush_drink_level_4_senei_kick`。
- index-skip 2 ＝ `blanka/blanka_chan_bomb_activated`・`_od`（`command` が `raw{-}`）。
- derived-no-command 1 ＝ `jp/departure_window_double_warp_od`（層 C-3 から意図して外した件＝生成器 :235）。

---

## 4. C 3 案が触る所の事実

### C-1 案 1（一意制約を外す ・緩める）

**制約を定めている所**

| 所 | 位置 |
|---|---|
| DDL | `migrations/000001_init_schema.up.sql` :292〜:293（`ux_preset_aliases_preset_char_alias`）、:294〜:296（`_en` の部分索引） |
| 設計書 | `DES-003` §3.9 :778〜:786（制約 2「2 技 1 表記を禁じる」）・:790（`preset_id` を鍵に入れた理由）・:813〜:815（プリセットを跨いだ 1:N は成立する） |
| 設計書（投入側） | `DES-004` §5.5 :720〜（「両方落とす」。実測表は numeric 35 キー ・84 行のまま＝§5-3） |
| VAL | `DES-006` の VAL-P01〜P08 に表記の一意の VAL は**無い**。:588 が一意違反の 409（10 種）の 1 つとして `alias_conflict` を挙げる |

**一意であることを前提にしている所**（本番コード）

| 層 | 位置 | 何をしているか |
|---|---|---|
| 生成器 | `internal/seedgen/generate_m2002.go` :726 `dropCollisions`、:622 ・:671 | 被った組を両方落とす |
| 生成器（moves の生成） | `internal/seedgen/generate.go` :118 ・:153〜:158 | official_ja_move の表記（＝`name_ja`）の同キャラ内の重複を失敗にする |
| 編集 | `internal/service/preset/service.go` :286〜:293 ・`isAliasUniqueViolation` :419 | 制約違反を `AliasConflictError`（409）に変える |
| 編集 | `internal/service/preset/errors.go` :59〜:84 | `ErrAliasConflict`（「DES-003 §3.9 の UNIQUE 制約 2」） |
| API | `internal/api/preset/handler.go` :286〜:294 | 409 `alias_conflict` ・`details.aliasText` |
| 画面 | `web/src/features/preset/api.ts` :44〜:48（`conflictAliasText`）・`errorMessage.ts` :14〜:20 | 409 の本文を出す。i18n のキーは無い（サーバの日本語文） |
| 複製 | `internal/repository/preset/queries.go` :78〜:89 `copyAliasesSQL` | `character_id` を明示（NULL だと制約をすり抜けるため） |

**表記 → 技 の向きで引く所**（一意を前提にしているか）

| 所 | 前提 |
|---|---|
| 逆引き `internal/aliasindex` ・`internal/service/intake/service.go` :91〜:151 | **前提にしていない**。キー → move の**集合**を返し、1 件のときだけ確定、2 件以上は候補として残す（`aliasindex.go` :16〜:24「一意制約があるから 1 件になる、は誤り」）。辞書は**全プリセット横断**（`queries.go` :47 `listAliasEntriesByCharacterSQL`） |
| 表示・レシピ（`notation/resolver.go` :134〜、`useMoveAliasLookup.ts` :57〜:62 ほか） | 技 → 表記の向きだけ。表記 → 技の Map は `web/src` に無い |
| `inputresolve` | `move_commands` を引く。`preset_aliases` を使わない |

**一意であることを主張しているテスト**

| テスト | 位置 |
|---|---|
| `TestRun_M2003_ConstraintActuallyBites` | `internal/infra/migration/migrate_m2003_test.go` :22〜:100 |
| `TestRun_HEAD_SeedSatisfiesUniqueConstraints` | `internal/infra/migration/head_seed_invariants_test.go` :52〜:80 |
| official_ja_move の重複 0 | `internal/infra/migration/migrate_m1403b_test.go` :94〜:100 |
| `Test_UniqueConstraint_RawErrorNamesIntendedColumns` ・`Test_Update_AliasConflictIsNotAnInternalError` | `internal/service/preset/service_test.go` :526 ・:567 |
| `TestHandler_Update_AliasConflict_NotInternalError` | `internal/api/preset/write_handler_test.go` :270〜:303 |
| `TestRealData_StrictStageHasNoCollisions`（第 1 段の衝突 0 を全キャラ ・全プリセット横断で主張） | `internal/aliasindex/realdata_contract_test.go` :46〜:74 |
| `TestRealData_RelaxedStageCollisionsAreOnlyCAvsSA3` | 同 :80〜:100 |
| 生成器 `TestAliases_CollisionDropsBothSides` ・`TestGenerate_DupAliasTextFails` ・`TestM2006_NoInputDerivedJoinsCollisionPool` ・golden の衝突数 | `internal/seedgen/generate_m2002_test.go` :277〜:292 ・`generate_test.go` :130〜:135 ・`generate_m2006_test.go` :291〜:320 ・`generate_m2002_golden_test.go` :197 ・`generate_m1403f_test.go` :326 |
| E2E「同一キャラ内の表記衝突は 409 で返り、500 にならない」 | `web/e2e/m20-04-preset-management.spec.ts` :276〜:303 |

**制約を外して被りの行を足したときの逆引き**

生成器の複製で `dropCollisions` を素通りにして回し（付録 B）、辞書を「official_ja_move の全行 ＋ numeric ＋ srk」として `aliasindex.Build` に通した。

| 場面 | numeric の行 | srk の行 | 第 1 段で当たり 2 件以上のキー | 第 2 段 |
|---|---|---|---|---|
| 今（seed DB） | 2275 | 2303 | **0** | 31 |
| 被りを落とさない | 2275 ＋ 147 | 2303 ＋ 119 | **62** | 93 |

- 増える行：numeric は被りの 136 ＋ 元技が戻った DR 版 11、srk は 118 ＋ 1。
- 第 1 段 62 キーのキャラ別：rashid 8 ／ ingrid 6 ／ chun_li 5 ／ dhalsim 5 ／ akuma 4 ／ blanka 4 ／ kimberly 4 ／ marisa 4 ／ zangief 3 ／ c_viper 2 ／ e_honda 2 ／ guile 2 ／ lily 2 ／ ryu 2 ／ aki 1 ／ alex 1 ／ cammy 1 ／ dee_jay 1 ／ ed 1 ／ juri 1 ／ ken 1 ／ luke 1 ／ mai 1（**23 キャラ**）。
- 62 ＝ 付録 D の numeric 61 表記 ＋ `e_honda` の `DR > 2MK`（DR 版どうし）。srk の被り 52 組は、技の組としてすべて numeric の 61 組に含まれる（numeric だけの組が 9）。
- **この 62 キーは `TestRealData_StrictStageHasNoCollisions` が 0 を主張している対象そのものである。**
- ボタン（`M48-06` の母集団）への効き：numeric の行なし 558 → **469**（−89）、srk 549 → **469**。ターゲットコンボ 118 は変わらない。

### C-2 案 2（区別の付く表記）

**既存の followup**（`docs/handover/followup-backlog.md`）

| followup | 行 | 射程（記載のまま） | 状態 |
|---|---|---|---|
| `numeric-aerial-vs-crouching-collision` | :329 | numeric で「空中版 vs しゃがみ版」が同表記になる型（`2HP`・`2MP`）。当時 5 キー 10 行。開発者見解＝空中技全体へ一貫した規則（`j.`）として検討 | 未着手 |
| `seed-alias-collision-change-unfiled` | :1790 | (a) 地上技 × 空中技の衝突＝空中接頭辞の規則が無い（対象 7 キャラで 24 行・既配布 17 キャラで 84 行＝numeric）。(b) ホールド 2 段階の衝突＝層 B へ `_holding`/`_max_holding` の接尾辞規則（rashid 6 ・marisa 6 ・akuma 豪波動拳）。D-1031 の注記「【強化】版の被りは本行の射程（空中版）に入っていない」 | 未着手 |
| `preset-alias-duplicate-display` | :3001 | 3 案。数は 366（代理指標） | 未割当 |
| `preset-alias-missing-not-collision` | :3002 | 被りで説明できない 167 ＋ 17 | `M48-RESEARCH-01` を発行 |
| `vc-character-state-moves-without-preset-alias` | :2865 | キャラ固有状態タブの表記 | 未割当 |

**被り（numeric 61 表記 ・136 行）の型**（`move_code` の語と `is_aerial` で機械的に分けた。規則は付録 D の冒頭）

| 型 | numeric 表記 ／ 行 | srk 表記 ／ 行 | 主な例 | 既存 followup の射程 |
|---|---|---|---|---|
| 通常技・特殊技の空中版 vs 地上版（`2HP`・`2MP`・`2LK`・`2MK`・`HP(hold)` 等） | 12 ／ 24 | 3 ／ 6 | `zangief/flying_body_press` vs `crouching_heavy_punch` | `numeric-aerial-vs-crouching-collision` と (a) の射程に**入る**（当時の 5 キーより増えている＝aki ・alex ・dee_jay ・e_honda ・marisa の holding 系） |
| 必殺技 ・SA ・投げの空中版 vs 地上版（`aerial_`・`air_`・`soaring_`・`zanku_`・`flying_`） | 23 ／ 46 | 23 ／ 46 | `chun_li/aerial_hundred_lightning_kicks` vs `hundred_lightning_kicks`、`akuma/zanku_hadoken` vs `gou_hadoken`、SA の空中版 5 キャラ、`guile/flying_mare`・`flying_buster_drop` vs 前投げ ・後ろ投げ | (a) の「空中版」に入るかは、記載からは**判定できない**（(a) の対象行の一覧は非 git の `tmp/preseed-20260820/…` §B-4 にあり、リポジトリに無い＝未確認） |
| ホールド vs 最大ホールド | 6 ／ 12 | 6 ／ 12 | `rashid/whirlwind_shot_holding_*` vs `_max_holding_*`、`c_viper/focus_force_*`、`dhalsim/sa2_yoga_sunburst_*` | (b) の射程に**入る** |
| Lv 段階 | 6 ／ 25 | 6 ／ 25 | `ingrid/sun_flare_lv2`・`lv3`・`solar_burst_lv*`、`ryu/sa2_shin_hashogeki_lv1〜3` | **入らない**（どの followup にも Lv 段階の記載は無い） |
| 別技の同入力（空中の印が `move_code` にも `is_aerial` にも無い） | 14 ／ 29 | 14 ／ 29 | `rashid/eagle_spike` vs `arabian_skyhigh`、`dhalsim/yoga_flame` vs `yoga_comet`、`zangief/russian_suplex` vs `siberian_express`、`ed/cobra_punch` vs `psycho_shoot_heavy`、`juri/fuhajin_od` vs `shiku_sen_od`、`kimberly/vagabond_edge_od` vs `nue_twister_od`、`ingrid` の弱 214LP 3 技 | **入らない** |

- 上の型は `move_code` と `is_aerial` だけで機械的に分けた。**`is_aerial` は必殺技の空中版で 0 である**（例 `aerial_hundred_lightning_kicks_light`・`zanku_hadoken_light`・`sa1_aerial_kikosho` いずれも 0。§5-4）。そのため「別技の同入力」には、ゲーム上は空中技であるものが含まれうる（`arabian_skyhigh`・`yoga_comet`・`shiku_sen` 等）。**どれが空中技かの判定はデータからはできない＝未確認。**
- 【強化】版（`rashid/buffed_*`）・焔版（`mai/flame_*`）・【ライトニングビースト】版（`blanka/lightning_beast_*`）は**被りではなく `derived`** である（§5-1）。案 2 の射程を「被り」とすると、これらは入らない。
- `derived` 549 行（ボタン 459）は、案 2 の対象（被り）ではない。

### C-3 案 3（プリセット編集で行の無い技も並べる）

| 事実 | 位置 |
|---|---|
| 編集画面が技を並べる元は `GET /api/presets/:id/aliases?character_id=` | `internal/api/preset/routes.go` :17、`handler.go` :139〜:177 |
| その SQL は `FROM preset_aliases pa … WHERE pa.preset_id=? AND pa.character_id=?`＝**在る行だけ**。行の無い技は返らない | `internal/repository/preset/queries.go` :109〜:121 `listAliasDetailsSQL` |
| 画面は返った行を 1 行 1 入力欄で並べる。追加 ・削除の UI は無い | `web/src/features/preset/components/PresetAliasEditor.tsx` :57〜:65 ・:96〜:123、`web/src/pages/PresetEditPage.tsx` :240（「技の追加削除は変更できません」） |
| **行を足す API は無い**。編集は UPDATE だけで、行が無ければ 400 `alias_move_not_found` | `queries.go` :145〜:148 `updateAliasTextSQL`、`service.go` :296〜:298、`handler.go` :282〜:284 |
| 本番コードの `INSERT INTO preset_aliases` は、カスタム作成時の複製 1 本だけ | `queries.go` :86 `copyAliasesSQL`（`service.go` :209〜:212） |
| 更新時の一意の扱い：制約違反を 409 `alias_conflict` にする。英語表記との交差（`FindCrossingAliasEn`）も先に見る | `service.go` :270〜:293 |
| **組み込み（official_ja_move ・numeric ・srk）は編集できない**。`authorizeMutation` が `ErrBuiltinProtected`（403）を返す。画面は読み取り専用 | `service.go` :368〜:382、`errors.go` :18〜:25、`handler.go` :250〜:252、`PresetEditPage.tsx` :61 ・:172〜:180、E2E `m20-04-preset-management.spec.ts` :215〜:228 |
| 設計書の約束：「技の追加 ・削除もカスタムプリセット側では行わない」 | `DES-004` §6.2 :954 |
| カスタムは組み込みの行を複製して作る。⇒ 組み込みに行の無い技は、カスタムにも行が無い | `DES-004` §6.1 :941〜:943、`copyAliasesSQL` |

- 案 3 で行を足した場合、同じキャラ ・同じプリセットで既存の行と同じ表記を入れると、今の制約では 409 になる（被りの 136 行を利用者が足す場合も同じ）。

---

## 5. 想定外の発見 ・矛盾の事実

1. **`M48-06` の原因の見立てと生成器の記録が違う。** `M48-06` は「3 技の通常変種で行が無い原因は一意制約」「被りの候補 366」とし、`rashid/eagle_spike` の相手に【強化】版を挙げた（§3-2）。生成器の記録では、ボタンの 558 のうち被りは 75、`derived` が 459。【強化】版は被りではなく `derived`。3 技の通常変種が被りで落ちている点は一致する。
2. **「片方だけ行がある被り」の理由。** `M48-06` の注（レビュー 中-2）が挙げた `mai` の花蝶扇と焔版、`blanka` の【ライトニングビースト】版は、派生側が `is_derived=true` で被りの判定の前に外れるため、元技は被らずに行を持つ（`kachousen_light`＝`236LP` など）。**被りではなく `derived` による片落ちである。**
3. **`DES-004` §5.5 の実測表が古い。** :730 付近の表は numeric 35 キー ・84 行 ／ srk 30 キー ・74 行（`M20-02` の as-built、当時 17 キャラ）。今の生成器の記録は numeric **61 表記 ・136 行** ／ srk **52 表記 ・118 行**（31 キャラ）。「numeric だけ多い 5 キーはすべて空中版 vs しゃがみ版」も、今は numeric だけの被りが **9 表記**（aki ・alex ・dee_jay ・e_honda ・kimberly ・lily ・marisa ・rashid ・zangief の `2xx`）である。
4. **`is_aerial` は必殺技 ・SA の空中版で 0 である。** `aerial_hundred_lightning_kicks_*`・`zanku_hadoken_*`・`aerial_rolling_attack_*`・`sa1_aerial_kikosho` などすべて 0。1 なのは `flying_body_press`・`great_spin` など特殊技 ・通常技の一部。⇒ 案 2 で「空中」を機械的に取る場合、必殺技 ・SA では `is_aerial` からは取れない。
5. **`U-2` の「申し送る」先が見つからない。** `M20-02` 完了報告は「派生 281 行は投入せず申し送る」とするが、`followup-backlog.md` に派生技の表記を扱う行は見つからなかった（未確認）。関連する記録は教訓 52 ・58 ・79（`command-correction-history.md`）にある。
6. **`drive_reversal`（31 行）は numeric ・srk に行が無い。** CSV に無く、移動系 9 code にも入っていない。ボタンの母集団には出ない（`system`）。official_ja_move には行がある。
7. **git の履歴が浅い**（shallow・2026-09-22 以降）。A-4 のコミット単位の追跡はできなかった。

---

## 6. 要決定事項

1. **`derived`（ボタン 459 ・技 549）を表記の対象にするか。** 今は開発者裁定 U-2（2026-08-13）で対象外。U-2 のときの判断材料（派生を入れると元技が巻き添えで落ちる）は、案 1（被りを落とさない）と組み合わせるかどうかで結果が変わる（付録 B の場面 3 ・4）。
2. **3 案（`preset-alias-duplicate-display`）が効く範囲をどこまでにするか。** 案 1 ・案 2 が効くのは `collision`（ボタン 75）だけで、`derived` 459 には効かない。案 3 は理由を問わず効くが、組み込みプリセットは編集できない（カスタムを作る必要がある）。
3. **案 1 を採る場合、逆引きの第 1 段で当たりが 2 件以上になる 62 キーを受け入れるか。** `TestRealData_StrictStageHasNoCollisions` と `DES-003` §3.9「2 を消すと逆引きの決定論が壊れる」が 0 を前提にしている。
4. **案 2 を採る場合、どの型まで区別の付く表記を与えるか**（空中版 vs 地上版の通常技 ・必殺技 ・SA ／ ホールド段階 ／ Lv 段階 ／ 別技の同入力）。Lv 段階と別技の同入力は既存の followup の射程に入っていない。
5. **followup の整理。** `preset-alias-missing-not-collision` の「被りでは説明できない 167 ＋ 17」は、本調査で `derived` ・`derived-no-command` ・`no-command` ・`rush-original-unfilled` に分かれた。`M48-06` の代理指標の数（366）を記した行（`preset-alias-duplicate-display`・`seed-alias-collision-change-unfiled` の D-1031 注記）の扱い。
6. **`DES-004` §5.5 の実測表（35 キー ・84 行）を今の数へ直すか。**
7. **`drive_reversal` に numeric ・srk の表記を持たせるか**（ボタンには出ない）。

---

## 付録 A：技の単位の全表

### A-1 numeric：キャラ × カテゴリ × 条件

（行が無い技のあるセルだけ。「行あり」は同じセルで行のある技の数。）

| キャラ | カテゴリ | 行あり | 行なし計 | collision | derived | derived-no-command | no-command | index-skip | rush-original-unfilled | not-in-csv |
|---|---|---|---|---|---|---|---|---|---|---|
| aki | normal | 17 | 1 | 1 |  |  |  |  |  |  |
| aki | rush_variant | 14 | 1 |  |  |  |  |  | 1 |  |
| aki | special | 17 | 8 |  | 7 | 1 |  |  |  |  |
| aki | system | 10 | 1 |  |  |  |  |  |  | 1 |
| aki | unique | 3 | 1 | 1 |  |  |  |  |  |  |
| akuma | special | 20 | 34 | 8 | 23 | 3 |  |  |  |  |
| akuma | super_art | 3 | 1 |  | 1 |  |  |  |  |  |
| akuma | system | 10 | 1 |  |  |  |  |  |  | 1 |
| akuma | target_combo | 0 | 4 |  | 4 |  |  |  |  |  |
| akuma | unique | 4 | 1 |  | 1 |  |  |  |  |  |
| alex | normal | 19 | 1 | 1 |  |  |  |  |  |  |
| alex | rush_variant | 15 | 16 |  |  |  |  |  | 16 |  |
| alex | special | 12 | 3 |  | 3 |  |  |  |  |  |
| alex | super_art | 3 | 1 |  | 1 |  |  |  |  |  |
| alex | system | 10 | 1 |  |  |  |  |  |  | 1 |
| alex | target_combo | 0 | 2 |  | 2 |  |  |  |  |  |
| alex | unique | 3 | 17 | 1 | 15 | 1 |  |  |  |  |
| blanka | rush_variant | 20 | 3 |  |  |  |  |  | 3 |  |
| blanka | special | 17 | 38 | 8 | 28 |  |  | 2 |  |  |
| blanka | super_art | 3 | 1 |  | 1 |  |  |  |  |  |
| blanka | system | 10 | 1 |  |  |  |  |  |  | 1 |
| blanka | unique | 8 | 3 |  | 3 |  |  |  |  |  |
| c_viper | special | 14 | 23 | 4 | 19 |  |  |  |  |  |
| c_viper | system | 10 | 1 |  |  |  |  |  |  | 1 |
| c_viper | unique | 3 | 7 |  | 7 |  |  |  |  |  |
| cammy | special | 23 | 28 |  | 28 |  |  |  |  |  |
| cammy | super_art | 2 | 2 | 2 |  |  |  |  |  |  |
| cammy | system | 10 | 1 |  |  |  |  |  |  | 1 |
| cammy | target_combo | 0 | 2 |  | 2 |  |  |  |  |  |
| chun_li | special | 17 | 8 | 8 |  |  |  |  |  |  |
| chun_li | super_art | 2 | 2 | 2 |  |  |  |  |  |  |
| chun_li | system | 10 | 1 |  |  |  |  |  |  | 1 |
| chun_li | target_combo | 0 | 1 |  | 1 |  |  |  |  |  |
| chun_li | unique | 6 | 9 |  | 6 | 1 | 2 |  |  |  |
| dee_jay | normal | 17 | 1 | 1 |  |  |  |  |  |  |
| dee_jay | rush_variant | 13 | 1 |  |  |  |  |  | 1 |  |
| dee_jay | special | 18 | 10 |  | 10 |  |  |  |  |  |
| dee_jay | super_art | 5 | 2 |  | 2 |  |  |  |  |  |
| dee_jay | system | 10 | 1 |  |  |  |  |  |  | 1 |
| dee_jay | target_combo | 0 | 8 |  | 8 |  |  |  |  |  |
| dee_jay | unique | 3 | 1 | 1 |  |  |  |  |  |  |
| dhalsim | normal | 18 | 1 |  |  |  |  |  |  | 1 |
| dhalsim | special | 17 | 17 | 8 | 9 |  |  |  |  |  |
| dhalsim | super_art | 5 | 2 | 2 |  |  |  |  |  |  |
| dhalsim | system | 10 | 1 |  |  |  |  |  |  | 1 |
| dhalsim | unique | 8 | 4 |  | 4 |  |  |  |  |  |
| e_honda | normal | 18 | 1 | 1 |  |  |  |  |  |  |
| e_honda | rush_variant | 13 | 2 |  |  |  |  |  | 2 |  |
| e_honda | special | 20 | 10 |  | 10 |  |  |  |  |  |
| e_honda | system | 10 | 1 |  |  |  |  |  |  | 1 |
| e_honda | target_combo | 2 | 1 |  | 1 |  |  |  |  |  |
| e_honda | unique | 2 | 1 | 1 |  |  |  |  |  |  |
| ed | rush_variant | 12 | 3 |  |  |  |  |  | 3 |  |
| ed | special | 21 | 4 | 1 | 2 |  | 1 |  |  |  |
| ed | system | 10 | 1 |  |  |  |  |  |  | 1 |
| ed | target_combo | 0 | 6 |  | 6 |  |  |  |  |  |
| ed | unique | 0 | 3 | 1 |  |  | 2 |  |  |  |
| elena | special | 20 | 23 |  | 23 |  |  |  |  |  |
| elena | super_art | 3 | 1 |  |  |  | 1 |  |  |  |
| elena | system | 10 | 1 |  |  |  |  |  |  | 1 |
| elena | target_combo | 0 | 9 |  | 9 |  |  |  |  |  |
| guile | special | 12 | 17 |  | 16 | 1 |  |  |  |  |
| guile | system | 10 | 1 |  |  |  |  |  |  | 1 |
| guile | target_combo | 0 | 4 |  | 4 |  |  |  |  |  |
| guile | throw | 0 | 4 | 4 |  |  |  |  |  |  |
| ingrid | special | 16 | 21 | 21 |  |  |  |  |  |  |
| ingrid | super_art | 3 | 4 | 4 |  |  |  |  |  |  |
| ingrid | system | 10 | 1 |  |  |  |  |  |  | 1 |
| ingrid | target_combo | 0 | 4 |  | 4 |  |  |  |  |  |
| jamie | normal | 18 | 1 |  | 1 |  |  |  |  |  |
| jamie | rush_variant | 16 | 3 |  |  |  |  |  | 3 |  |
| jamie | special | 19 | 40 |  | 40 |  |  |  |  |  |
| jamie | system | 10 | 1 |  |  |  |  |  |  | 1 |
| jamie | target_combo | 0 | 14 |  | 14 |  |  |  |  |  |
| jamie | throw | 2 | 2 |  | 2 |  |  |  |  |  |
| jamie | unique | 4 | 2 |  | 2 |  |  |  |  |  |
| jp | special | 21 | 3 |  | 2 | 1 |  |  |  |  |
| jp | system | 10 | 1 |  |  |  |  |  |  | 1 |
| jp | target_combo | 0 | 4 |  | 4 |  |  |  |  |  |
| juri | special | 14 | 7 | 2 | 5 |  |  |  |  |  |
| juri | super_art | 3 | 2 |  | 2 |  |  |  |  |  |
| juri | system | 10 | 1 |  |  |  |  |  |  | 1 |
| juri | target_combo | 0 | 1 |  | 1 |  |  |  |  |  |
| juri | unique | 4 | 1 |  | 1 |  |  |  |  |  |
| ken | special | 20 | 14 | 2 | 12 |  |  |  |  |  |
| ken | system | 10 | 1 |  |  |  |  |  |  | 1 |
| ken | target_combo | 0 | 3 |  | 3 |  |  |  |  |  |
| ken | unique | 1 | 3 |  | 3 |  |  |  |  |  |
| kimberly | normal | 17 | 1 | 1 |  |  |  |  |  |  |
| kimberly | rush_variant | 14 | 1 |  |  |  |  |  | 1 |  |
| kimberly | special | 22 | 16 | 4 | 12 |  |  |  |  |  |
| kimberly | super_art | 2 | 3 | 2 | 1 |  |  |  |  |  |
| kimberly | system | 10 | 1 |  |  |  |  |  |  | 1 |
| kimberly | target_combo | 0 | 7 |  | 7 |  |  |  |  |  |
| kimberly | unique | 3 | 4 | 1 | 3 |  |  |  |  |  |
| lily | normal | 17 | 1 | 1 |  |  |  |  |  |  |
| lily | rush_variant | 14 | 1 |  |  |  |  |  | 1 |  |
| lily | special | 20 | 10 |  | 10 |  |  |  |  |  |
| lily | super_art | 2 | 4 | 2 | 2 |  |  |  |  |  |
| lily | system | 10 | 1 |  |  |  |  |  |  | 1 |
| lily | target_combo | 0 | 3 |  | 3 |  |  |  |  |  |
| lily | unique | 3 | 1 | 1 |  |  |  |  |  |  |
| luke | special | 18 | 12 | 2 | 10 |  |  |  |  |  |
| luke | system | 10 | 1 |  |  |  |  |  |  | 1 |
| luke | target_combo | 0 | 7 |  | 7 |  |  |  |  |  |
| m_bison | special | 17 | 15 |  | 15 |  |  |  |  |  |
| m_bison | system | 10 | 1 |  |  |  |  |  |  | 1 |
| m_bison | target_combo | 0 | 3 |  | 3 |  |  |  |  |  |
| mai | special | 20 | 26 |  | 26 |  |  |  |  |  |
| mai | super_art | 2 | 5 | 2 | 3 |  |  |  |  |  |
| mai | system | 10 | 1 |  |  |  |  |  |  | 1 |
| mai | target_combo | 0 | 3 |  | 3 |  |  |  |  |  |
| manon | special | 16 | 8 |  | 1 | 7 |  |  |  |  |
| manon | system | 10 | 1 |  |  |  |  |  |  | 1 |
| manon | target_combo | 0 | 4 |  | 4 |  |  |  |  |  |
| marisa | normal | 18 | 6 | 6 |  |  |  |  |  |  |
| marisa | rush_variant | 18 | 1 |  |  |  |  |  | 1 |  |
| marisa | special | 26 | 12 |  | 8 | 4 |  |  |  |  |
| marisa | super_art | 4 | 1 |  | 1 |  |  |  |  |  |
| marisa | system | 10 | 1 |  |  |  |  |  |  | 1 |
| marisa | target_combo | 0 | 8 |  | 8 |  |  |  |  |  |
| marisa | unique | 7 | 2 | 2 |  |  |  |  |  |  |
| rashid | normal | 17 | 1 | 1 |  |  |  |  |  |  |
| rashid | rush_variant | 15 | 1 |  |  |  |  |  | 1 |  |
| rashid | special | 13 | 25 | 14 | 11 |  |  |  |  |  |
| rashid | system | 10 | 1 |  |  |  |  |  |  | 1 |
| rashid | target_combo | 0 | 1 |  | 1 |  |  |  |  |  |
| rashid | unique | 10 | 7 | 1 | 5 | 1 |  |  |  |  |
| ryu | special | 21 | 6 | 2 | 4 |  |  |  |  |  |
| ryu | super_art | 2 | 7 | 3 | 4 |  |  |  |  |  |
| ryu | system | 10 | 1 |  |  |  |  |  |  | 1 |
| ryu | target_combo | 0 | 3 |  | 3 |  |  |  |  |  |
| sagat | special | 18 | 6 |  | 6 |  |  |  |  |  |
| sagat | system | 10 | 1 |  |  |  |  |  |  | 1 |
| sagat | target_combo | 0 | 4 |  | 4 |  |  |  |  |  |
| terry | super_art | 3 | 2 |  | 2 |  |  |  |  |  |
| terry | system | 10 | 1 |  |  |  |  |  |  | 1 |
| terry | target_combo | 0 | 7 |  | 7 |  |  |  |  |  |
| yasmine | special | 21 | 16 |  | 16 |  |  |  |  |  |
| yasmine | system | 10 | 1 |  |  |  |  |  |  | 1 |
| yasmine | target_combo | 0 | 5 |  | 5 |  |  |  |  |  |
| zangief | normal | 19 | 4 | 1 |  |  |  |  |  | 3 |
| zangief | rush_variant | 18 | 1 |  |  |  |  |  | 1 |  |
| zangief | special | 9 | 4 | 4 |  |  |  |  |  |  |
| zangief | super_art | 3 | 2 |  | 2 |  |  |  |  |  |
| zangief | system | 10 | 1 |  |  |  |  |  |  | 1 |
| zangief | unique | 7 | 1 | 1 |  |  |  |  |  |  |
| **計** | | **2275** | **782** | **136** | **549** | **20** | **6** | **2** | **34** | **35** |

### A-2 srk が numeric と違うセル

| キャラ | カテゴリ | numeric | srk |
|---|---|---|---|
| aki | normal | {'collision': 1} | {} |
| aki | rush_variant | {'rush-original-unfilled': 1} | {} |
| aki | unique | {'collision': 1} | {} |
| alex | normal | {'collision': 1} | {} |
| alex | rush_variant | {'rush-original-unfilled': 16} | {'rush-original-unfilled': 15} |
| alex | unique | {'derived-no-command': 1, 'derived': 15, 'collision': 1} | {'derived-no-command': 1, 'derived': 15} |
| dee_jay | normal | {'collision': 1} | {} |
| dee_jay | rush_variant | {'rush-original-unfilled': 1} | {} |
| dee_jay | unique | {'collision': 1} | {} |
| e_honda | normal | {'collision': 1} | {} |
| e_honda | rush_variant | {'rush-original-unfilled': 2} | {} |
| e_honda | unique | {'collision': 1} | {} |
| kimberly | normal | {'collision': 1} | {} |
| kimberly | rush_variant | {'rush-original-unfilled': 1} | {} |
| kimberly | unique | {'derived': 3, 'collision': 1} | {'derived': 3} |
| lily | normal | {'collision': 1} | {} |
| lily | rush_variant | {'rush-original-unfilled': 1} | {} |
| lily | unique | {'collision': 1} | {} |
| marisa | normal | {'collision': 6} | {'collision': 5} |
| marisa | rush_variant | {'rush-original-unfilled': 1} | {} |
| marisa | unique | {'collision': 2} | {'collision': 1} |
| rashid | normal | {'collision': 1} | {} |
| rashid | rush_variant | {'rush-original-unfilled': 1} | {} |
| rashid | unique | {'derived': 5, 'collision': 1, 'derived-no-command': 1} | {'derived': 5, 'derived-no-command': 1} |
| zangief | normal | {'collision': 1, 'not-in-csv': 3} | {'not-in-csv': 3} |
| zangief | rush_variant | {'rush-original-unfilled': 1} | {} |
| zangief | unique | {'collision': 1} | {} |

## 付録 B：再現の手順

1. `migrations/*.up.sql` を番号順に新規 SQLite へ流す（`M48-06` 付録 A の `seed_export.py` と同じ）。
2. リポジトリを node_modules ・.git ・docs を除いてスクラッチへ複製し、複製の中に次の `cmd/m48r/main.go` を置いて `go run ./cmd/m48r > gen.json` を実行する（全 31 CSV を読み、numeric ・srk で `GenerateAliases` を回して `Rows` と `Unfilled` を出す）。

```go
files, _ := filepath.Glob("character_data/*.csv"); sort.Strings(files)
// 各 CSV を seedgen.ReadFile で読み order / rows を作る(startRowIndex は累積)
for _, p := range []struct{ n string; r seedgen.AliasPresetRule }{{"numeric", seedgen.NumericRule}, {"srk", seedgen.SRKRule}} {
    res, _ := seedgen.GenerateAliases(p.r, order, rows, order, func(string) string { return "" })
    out[p.n] = map[string]any{"rows": res.Rows, "unfilled": res.Unfilled}
}
```

3. `M48-06` 付録 A の `count.test.ts` に、ボタンの move id と必殺技の全変種 id を出す項目を足して走らせる（判定の式は変えない）。出力の件数 JSON は `M48-06` と逐語で一致する。
4. ボタンごとに move id → (キャラ, move_code) → `Unfilled` の理由コードを引く。`Unfilled` に無く CSV にも無いものを「CSV に無い」、どちらにも無いものを「説明なし」とする（0 件）。
5. §4 C-1 ・§6-1 の場面は、**複製の中の** `generate_m2002.go` に環境変数で切り替える 2 か所を足して回した（リポジトリ本体は触っていない）：`M48_NOCOLL=1` で `dropCollisions` が全行を返す ／ `M48_DERIVED=1` で `command` のある派生行を層 A へ通す。結果を `aliasindex.Build`（辞書＝official_ja_move 全行 ＋ 両プリセット）と手順 3 に通した。

| 場面 | numeric の行（キャラ別） | 第 1 段の当たり 2 件以上 | ボタンの行なし numeric ／ srk |
|---|---|---|---|
| 1 今 | 1996 | 0 | 558 ／ 549 |
| 2 被りを落とさない | 2143 | 62 | 469 ／ 469 |
| 3 派生も層 A（被りは落とす） | 2088（衝突 587 行） | 5（`alex` 1 ・`blanka` 1 ・`kimberly` 3。numeric では移動系と被って落ち、srk だけに入った行がプリセットを跨いで移動系の numeric 表記と一致） | 416 ／ 397 |
| 4 2 と 3 の両方 | 2709 | 255（30 キャラ） | 20 ／ 20 |

場面 3 ・4 は §6-1 の材料として置いた。U-2 当時の実測（809 → 849 行・衝突 84 → 152 行、17 キャラ）と同じ向きである。

## 付録 C：被りで落ちたボタン 75 件（numeric）

| # | キャラ | タブ | ボタン | numeric で作られるはずだった表記 | 被った相手（同キャラ） | srk でも衝突か |
|---|---|---|---|---|---|---|
| 1 | aki | unique | `gong_fu` | `2HP` | `crouching_heavy_punch` | いいえ（srk は行あり） |
| 2 | akuma | special | `gou_hadoken`（先頭変種 `gou_hadoken_light`） | `236LP` | `zanku_hadoken_light` | はい（`236LP`） |
| 3 | akuma | special | `zanku_hadoken`（先頭変種 `zanku_hadoken_light`） | `236LP` | `gou_hadoken_light` | はい（`236LP`） |
| 4 | alex | unique | `flying_cross_chop` | `2HP` | `crouching_heavy_punch` | いいえ（srk は行あり） |
| 5 | blanka | special | `aerial_rolling_attack`（先頭変種 `aerial_rolling_attack_light`） | `[4]6LP` | `rolling_attack_light` | はい（`[4]6LP`） |
| 6 | blanka | special | `rolling_attack`（先頭変種 `rolling_attack_light`） | `[4]6LP` | `aerial_rolling_attack_light` | はい（`[4]6LP`） |
| 7 | cammy | super_art | `sa2_aerial_killer_bee_spin` | `214214P (SA2)` | `sa2_killer_bee_spin` | はい（`214214P (SA2)`） |
| 8 | cammy | super_art | `sa2_killer_bee_spin` | `214214P (SA2)` | `sa2_aerial_killer_bee_spin` | はい（`214214P (SA2)`） |
| 9 | chun_li | special | `aerial_hundred_lightning_kicks`（先頭変種 `aerial_hundred_lightning_kicks_light`） | `236LK` | `hundred_lightning_kicks_light` | はい（`236LK`） |
| 10 | chun_li | special | `hundred_lightning_kicks`（先頭変種 `hundred_lightning_kicks_light`） | `236LK` | `aerial_hundred_lightning_kicks_light` | はい（`236LK`） |
| 11 | chun_li | super_art | `sa1_aerial_kikosho` | `236236P (SA1)` | `sa1_kikosho` | はい（`236236P (SA1)`） |
| 12 | chun_li | super_art | `sa1_kikosho` | `236236P (SA1)` | `sa1_aerial_kikosho` | はい（`236236P (SA1)`） |
| 13 | dee_jay | unique | `knee_shot` | `2LK` | `crouching_light_kick` | いいえ（srk は行あり） |
| 14 | dhalsim | character_state | `sa2_yoga_sunburst_holding` | `214214K(hold) (SA2)` | `sa2_yoga_sunburst_max_holding` | はい（`214214K(hold) (SA2)`） |
| 15 | dhalsim | character_state | `sa2_yoga_sunburst_max_holding` | `214214K(hold) (SA2)` | `sa2_yoga_sunburst_holding` | はい（`214214K(hold) (SA2)`） |
| 16 | dhalsim | special | `yoga_comet`（先頭変種 `yoga_comet_light`） | `63214LP` | `yoga_flame_light` | はい（`63214LP`） |
| 17 | dhalsim | special | `yoga_flame`（先頭変種 `yoga_flame_light`） | `63214LP` | `yoga_comet_light` | はい（`63214LP`） |
| 18 | dhalsim | super_art | `sa2_yoga_sunburst_holding` | `214214K(hold) (SA2)` | `sa2_yoga_sunburst_max_holding` | はい（`214214K(hold) (SA2)`） |
| 19 | dhalsim | super_art | `sa2_yoga_sunburst_max_holding` | `214214K(hold) (SA2)` | `sa2_yoga_sunburst_holding` | はい（`214214K(hold) (SA2)`） |
| 20 | e_honda | unique | `flying_sumo_press` | `2MK` | `crouching_medium_kick` | いいえ（srk は行あり） |
| 21 | ed | unique | `cobra_punch` | `6HP` | `psycho_shoot_heavy` | はい（`6HP`） |
| 22 | guile | unclassified | `flying_buster_drop` | `4LP+LK` | `throw_back` | はい（`4LP+LK`） |
| 23 | guile | unclassified | `flying_mare` | `5/6LP+LK` | `throw_forward` | はい（`5/6LP+LK`） |
| 24 | ingrid | character_state | `sa1_shining_sun_lv2` | `236236K(hold) (SA1)` | `sa1_shining_sun_lv3` | はい（`236236K(hold) (SA1)`） |
| 25 | ingrid | character_state | `sa1_shining_sun_lv3` | `236236K(hold) (SA1)` | `sa1_shining_sun_lv2` | はい（`236236K(hold) (SA1)`） |
| 26 | ingrid | character_state | `sa2_order_of_the_sun_lv2` | `214214P(hold) (SA2)` | `sa2_order_of_the_sun_lv3` | はい（`214214P(hold) (SA2)`） |
| 27 | ingrid | character_state | `sa2_order_of_the_sun_lv3` | `214214P(hold) (SA2)` | `sa2_order_of_the_sun_lv2` | はい（`214214P(hold) (SA2)`） |
| 28 | ingrid | character_state | `sun_flare_light` | `214LP` | `solar_burst_light_forward`, `solar_burst_light_neutral` | はい（`214LP`） |
| 29 | ingrid | character_state | `sun_flare_lv1` | `214MP\|214HP` | `solar_burst_lv1_forward`, `solar_burst_lv1_neutral` | はい（`214MP\|214HP`） |
| 30 | ingrid | character_state | `sun_flare_lv1_od` | `214P+P` | `solar_burst_lv1_forward_od`, `solar_burst_lv1_neutral_od`, `solar_burst_lv2_forward_od`, `solar_burst_lv2_neutral_od`, `solar_burst_lv3_forward_od`, `solar_burst_lv3_neutral_od`, `sun_flare_lv2_od`, `sun_flare_lv3_od` | はい（`214P+P`） |
| 31 | ingrid | character_state | `sun_flare_lv2` | `214HP` | `solar_burst_lv2_forward`, `solar_burst_lv2_neutral`, `solar_burst_lv3_forward`, `solar_burst_lv3_neutral`, `sun_flare_lv3` | はい（`214HP`） |
| 32 | ingrid | character_state | `sun_flare_lv2_od` | `214P+P` | `solar_burst_lv1_forward_od`, `solar_burst_lv1_neutral_od`, `solar_burst_lv2_forward_od`, `solar_burst_lv2_neutral_od`, `solar_burst_lv3_forward_od`, `solar_burst_lv3_neutral_od`, `sun_flare_lv1_od`, `sun_flare_lv3_od` | はい（`214P+P`） |
| 33 | ingrid | character_state | `sun_flare_lv3` | `214HP` | `solar_burst_lv2_forward`, `solar_burst_lv2_neutral`, `solar_burst_lv3_forward`, `solar_burst_lv3_neutral`, `sun_flare_lv2` | はい（`214HP`） |
| 34 | ingrid | character_state | `sun_flare_lv3_od` | `214P+P` | `solar_burst_lv1_forward_od`, `solar_burst_lv1_neutral_od`, `solar_burst_lv2_forward_od`, `solar_burst_lv2_neutral_od`, `solar_burst_lv3_forward_od`, `solar_burst_lv3_neutral_od`, `sun_flare_lv1_od`, `sun_flare_lv2_od` | はい（`214P+P`） |
| 35 | ingrid | special | `solar_burst_forward`（先頭変種 `solar_burst_light_forward`） | `214LP` | `solar_burst_light_neutral`, `sun_flare_light` | はい（`214LP`） |
| 36 | ingrid | special | `solar_burst_lv1_forward`（先頭変種 `solar_burst_lv1_forward`） | `214MP\|214HP` | `solar_burst_lv1_neutral`, `sun_flare_lv1` | はい（`214MP\|214HP`） |
| 37 | ingrid | special | `solar_burst_lv1_neutral`（先頭変種 `solar_burst_lv1_neutral`） | `214MP\|214HP` | `solar_burst_lv1_forward`, `sun_flare_lv1` | はい（`214MP\|214HP`） |
| 38 | ingrid | special | `solar_burst_lv2_forward`（先頭変種 `solar_burst_lv2_forward`） | `214HP` | `solar_burst_lv2_neutral`, `solar_burst_lv3_forward`, `solar_burst_lv3_neutral`, `sun_flare_lv2`, `sun_flare_lv3` | はい（`214HP`） |
| 39 | ingrid | special | `solar_burst_lv2_neutral`（先頭変種 `solar_burst_lv2_neutral`） | `214HP` | `solar_burst_lv2_forward`, `solar_burst_lv3_forward`, `solar_burst_lv3_neutral`, `sun_flare_lv2`, `sun_flare_lv3` | はい（`214HP`） |
| 40 | ingrid | special | `solar_burst_lv3_forward`（先頭変種 `solar_burst_lv3_forward`） | `214HP` | `solar_burst_lv2_forward`, `solar_burst_lv2_neutral`, `solar_burst_lv3_neutral`, `sun_flare_lv2`, `sun_flare_lv3` | はい（`214HP`） |
| 41 | ingrid | special | `solar_burst_lv3_neutral`（先頭変種 `solar_burst_lv3_neutral`） | `214HP` | `solar_burst_lv2_forward`, `solar_burst_lv2_neutral`, `solar_burst_lv3_forward`, `sun_flare_lv2`, `sun_flare_lv3` | はい（`214HP`） |
| 42 | ingrid | special | `solar_burst_neutral`（先頭変種 `solar_burst_light_neutral`） | `214LP` | `solar_burst_light_forward`, `sun_flare_light` | はい（`214LP`） |
| 43 | ingrid | special | `sun_flare`（先頭変種 `sun_flare_light`） | `214LP` | `solar_burst_light_forward`, `solar_burst_light_neutral` | はい（`214LP`） |
| 44 | ingrid | special | `sun_flare_lv1`（先頭変種 `sun_flare_lv1`） | `214MP\|214HP` | `solar_burst_lv1_forward`, `solar_burst_lv1_neutral` | はい（`214MP\|214HP`） |
| 45 | ingrid | special | `sun_flare_lv2`（先頭変種 `sun_flare_lv2`） | `214HP` | `solar_burst_lv2_forward`, `solar_burst_lv2_neutral`, `solar_burst_lv3_forward`, `solar_burst_lv3_neutral`, `sun_flare_lv3` | はい（`214HP`） |
| 46 | ingrid | special | `sun_flare_lv3`（先頭変種 `sun_flare_lv3`） | `214HP` | `solar_burst_lv2_forward`, `solar_burst_lv2_neutral`, `solar_burst_lv3_forward`, `solar_burst_lv3_neutral`, `sun_flare_lv2` | はい（`214HP`） |
| 47 | ingrid | super_art | `sa1_shining_sun_lv2` | `236236K(hold) (SA1)` | `sa1_shining_sun_lv3` | はい（`236236K(hold) (SA1)`） |
| 48 | ingrid | super_art | `sa1_shining_sun_lv3` | `236236K(hold) (SA1)` | `sa1_shining_sun_lv2` | はい（`236236K(hold) (SA1)`） |
| 49 | ingrid | super_art | `sa2_order_of_the_sun_lv2` | `214214P(hold) (SA2)` | `sa2_order_of_the_sun_lv3` | はい（`214214P(hold) (SA2)`） |
| 50 | ingrid | super_art | `sa2_order_of_the_sun_lv3` | `214214P(hold) (SA2)` | `sa2_order_of_the_sun_lv2` | はい（`214214P(hold) (SA2)`） |
| 51 | juri | character_state | `fuhajin_od` | `214K+K` | `shiku_sen_od` | はい（`214K+K`） |
| 52 | kimberly | super_art | `sa2_bushin_scramble` | `214214P (SA2)` | `sa2_soaring_bushin_scramble` | はい（`214214P (SA2)`） |
| 53 | kimberly | super_art | `sa2_soaring_bushin_scramble` | `214214P (SA2)` | `sa2_bushin_scramble` | はい（`214214P (SA2)`） |
| 54 | kimberly | unique | `elbow_drop` | `2MP` | `crouching_medium_punch` | いいえ（srk は行あり） |
| 55 | lily | super_art | `sa2_soaring_thunderbird` | `236236K (SA2)` | `sa2_thunderbird` | はい（`236236K (SA2)`） |
| 56 | lily | super_art | `sa2_thunderbird` | `236236K (SA2)` | `sa2_soaring_thunderbird` | はい（`236236K (SA2)`） |
| 57 | lily | unique | `great_spin` | `2HP` | `crouching_heavy_punch` | いいえ（srk は行あり） |
| 58 | mai | super_art | `sa2_air_chou_hissatsu_shinobi_bachi` | `236236K (SA2)` | `sa2_chou_hissatsu_shinobi_bachi` | はい（`236236K (SA2)`） |
| 59 | mai | super_art | `sa2_chou_hissatsu_shinobi_bachi` | `236236K (SA2)` | `sa2_air_chou_hissatsu_shinobi_bachi` | はい（`236236K (SA2)`） |
| 60 | marisa | unclassified | `crouching_heavy_punch_holding` | `2HP(hold)` | `caelum_arc_holding` | はい（`2HP(hold)`） |
| 61 | marisa | unclassified | `jumping_heavy_kick_holding` | `HK(hold)` | `standing_heavy_kick_holding` | はい（`HK(hold)`） |
| 62 | marisa | unclassified | `jumping_heavy_punch_holding` | `HP(hold)` | `standing_heavy_punch_holding` | はい（`HP(hold)`） |
| 63 | marisa | unclassified | `standing_heavy_kick_holding` | `HK(hold)` | `jumping_heavy_kick_holding` | はい（`HK(hold)`） |
| 64 | marisa | unclassified | `standing_heavy_punch_holding` | `HP(hold)` | `jumping_heavy_punch_holding` | はい（`HP(hold)`） |
| 65 | marisa | unique | `caelum_arc` | `2HP` | `crouching_heavy_punch` | いいえ（srk は行あり） |
| 66 | marisa | unique | `caelum_arc_holding` | `2HP(hold)` | `crouching_heavy_punch_holding` | はい（`2HP(hold)`） |
| 67 | rashid | special | `arabian_skyhigh`（先頭変種 `arabian_skyhigh_light`） | `214LK` | `eagle_spike_light` | はい（`214LK`） |
| 68 | rashid | special | `eagle_spike`（先頭変種 `eagle_spike_light`） | `214LK` | `arabian_skyhigh_light` | はい（`214LK`） |
| 69 | rashid | unique | `blitz_strike` | `2HP` | `crouching_heavy_punch` | いいえ（srk は行あり） |
| 70 | ryu | super_art | `sa2_shin_hashogeki_lv1` | `214214P (SA2)` | `sa2_shin_hashogeki_lv2`, `sa2_shin_hashogeki_lv3` | はい（`214214P (SA2)`） |
| 71 | ryu | super_art | `sa2_shin_hashogeki_lv2` | `214214P (SA2)` | `sa2_shin_hashogeki_lv1`, `sa2_shin_hashogeki_lv3` | はい（`214214P (SA2)`） |
| 72 | ryu | super_art | `sa2_shin_hashogeki_lv3` | `214214P (SA2)` | `sa2_shin_hashogeki_lv1`, `sa2_shin_hashogeki_lv2` | はい（`214214P (SA2)`） |
| 73 | zangief | special | `russian_suplex`（先頭変種 `russian_suplex`） | `63214K` | `siberian_express` | はい（`63214K`） |
| 74 | zangief | special | `siberian_express`（先頭変種 `siberian_express`） | `63214K` | `russian_suplex` | はい（`63214K`） |
| 75 | zangief | unique | `flying_body_press` | `2HP` | `crouching_heavy_punch` | いいえ（srk は行あり） |

## 付録 D：被りの表記の全組（numeric 61 表記 ・136 行）

型の規則：組の中に `max_holding` を含む → ホールド段階 ／ `_lv<数字>` を含む → Lv 段階 ／ 組の一部だけが「`move_code` に `aerial`・`air`・`soaring`・`zanku`・`flying` を含む、または `is_aerial=1`」→ 空中版 vs 地上版 ／ それ以外 → 別技の同入力。括弧内は official_ja_move の表記。

| # | キャラ | numeric の表記 | 技（official_ja_move） | 型 | srk でも同じ組が被るか |
|---|---|---|---|---|---|
| 1 | aki | `2HP` | `crouching_heavy_punch`（しゃがみ強P）、`gong_fu`（蚣蝮） | 空中版 vs 地上版 | いいえ |
| 2 | akuma | `236HP` | `gou_hadoken_heavy`（強豪波動拳）、`zanku_hadoken_heavy`（強斬空波動拳） | 空中版 vs 地上版 | はい |
| 3 | akuma | `236LP` | `gou_hadoken_light`（弱豪波動拳）、`zanku_hadoken_light`（弱斬空波動拳） | 空中版 vs 地上版 | はい |
| 4 | akuma | `236MP` | `gou_hadoken_medium`（中豪波動拳）、`zanku_hadoken_medium`（中斬空波動拳） | 空中版 vs 地上版 | はい |
| 5 | akuma | `236P+P` | `gou_hadoken_od`（OD豪波動拳）、`zanku_hadoken_od`（OD斬空波動拳） | 空中版 vs 地上版 | はい |
| 6 | alex | `2HP` | `crouching_heavy_punch`（しゃがみ強P）、`flying_cross_chop`（フライングクロスチョップ） | 空中版 vs 地上版 | いいえ |
| 7 | blanka | `[4]6HP` | `aerial_rolling_attack_heavy`（強エリアルローリング）、`rolling_attack_heavy`（強ローリングアタック） | 空中版 vs 地上版 | はい |
| 8 | blanka | `[4]6LP` | `aerial_rolling_attack_light`（弱エリアルローリング）、`rolling_attack_light`（弱ローリングアタック） | 空中版 vs 地上版 | はい |
| 9 | blanka | `[4]6MP` | `aerial_rolling_attack_medium`（中エリアルローリング）、`rolling_attack_medium`（中ローリングアタック） | 空中版 vs 地上版 | はい |
| 10 | blanka | `[4]6P+P` | `aerial_rolling_attack_od`（ODエリアルローリング）、`rolling_attack_od`（ODローリングアタック） | 空中版 vs 地上版 | はい |
| 11 | c_viper | `214K(hold)` | `focus_force_holding`（セービングフォース（ホールド））、`focus_force_max_holding`（セービングフォース（最大ホールド）） | ホールド段階 | はい |
| 12 | c_viper | `214K+K(hold)` | `focus_force_holding_od`（ODセービングフォース（ホールド））、`focus_force_max_holding_od`（ODセービングフォース（最大ホールド）） | ホールド段階 | はい |
| 13 | cammy | `214214P (SA2)` | `sa2_aerial_killer_bee_spin`（SA2 エアキラービースピン）、`sa2_killer_bee_spin`（SA2 キラービースピン） | 空中版 vs 地上版 | はい |
| 14 | chun_li | `236236P (SA1)` | `sa1_aerial_kikosho`（SA1 空中気功掌）、`sa1_kikosho`（SA1 気功掌） | 空中版 vs 地上版 | はい |
| 15 | chun_li | `236HK` | `aerial_hundred_lightning_kicks_heavy`（強空中百裂脚）、`hundred_lightning_kicks_heavy`（強百裂脚） | 空中版 vs 地上版 | はい |
| 16 | chun_li | `236K+K` | `aerial_hundred_lightning_kicks_od`（OD空中百裂脚）、`hundred_lightning_kicks_od`（OD百裂脚） | 空中版 vs 地上版 | はい |
| 17 | chun_li | `236LK` | `aerial_hundred_lightning_kicks_light`（弱空中百裂脚）、`hundred_lightning_kicks_light`（弱百裂脚） | 空中版 vs 地上版 | はい |
| 18 | chun_li | `236MK` | `aerial_hundred_lightning_kicks_medium`（中空中百裂脚）、`hundred_lightning_kicks_medium`（中百裂脚） | 空中版 vs 地上版 | はい |
| 19 | dee_jay | `2LK` | `crouching_light_kick`（しゃがみ弱K）、`knee_shot`（ニーショット） | 空中版 vs 地上版 | いいえ |
| 20 | dhalsim | `214214K(hold) (SA2)` | `sa2_yoga_sunburst_holding`（【ホールド】SA2 ヨガサンバースト）、`sa2_yoga_sunburst_max_holding`（【最大ホールド】SA2 ヨガサンバースト） | ホールド段階 | はい |
| 21 | dhalsim | `63214HP` | `yoga_comet_heavy`（強ヨガコメット）、`yoga_flame_heavy`（強ヨガフレイム） | 別技の同入力 | はい |
| 22 | dhalsim | `63214LP` | `yoga_comet_light`（弱ヨガコメット）、`yoga_flame_light`（弱ヨガフレイム） | 別技の同入力 | はい |
| 23 | dhalsim | `63214MP` | `yoga_comet_medium`（中ヨガコメット）、`yoga_flame_medium`（中ヨガフレイム） | 別技の同入力 | はい |
| 24 | dhalsim | `63214P+P` | `yoga_comet_od`（ODヨガコメット）、`yoga_flame_od`（ODヨガフレイム） | 別技の同入力 | はい |
| 25 | e_honda | `2MK` | `crouching_medium_kick`（しゃがみ中K）、`flying_sumo_press`（フライングスモウプレス） | 空中版 vs 地上版 | いいえ |
| 26 | ed | `6HP` | `cobra_punch`（コブラパンチ）、`psycho_shoot_heavy`（強サイコシュート） | 別技の同入力 | はい |
| 27 | guile | `4LP+LK` | `flying_buster_drop`（フライングバスタードロップ）、`throw_back`（後ろ投げ） | 空中版 vs 地上版 | はい |
| 28 | guile | `5/6LP+LK` | `flying_mare`（フライングメイヤー）、`throw_forward`（前投げ） | 空中版 vs 地上版 | はい |
| 29 | ingrid | `214214P(hold) (SA2)` | `sa2_order_of_the_sun_lv2`（SA2 サンオーダー(Lv2)）、`sa2_order_of_the_sun_lv3`（SA2 サンオーダー(Lv3)） | Lv 段階 | はい |
| 30 | ingrid | `214HP` | `solar_burst_lv2_forward`（ソーラーフレア(Lv2)（前方））、`solar_burst_lv2_neutral`（ソーラーフレア(Lv2)（垂直））、`solar_burst_lv3_forward`（ソーラーフレア(Lv3)（前方））、`solar_burst_lv3_neutral`（ソーラーフレア(Lv3)（垂直））、`sun_flare_lv2`（サンフレア(Lv2)）、`sun_flare_lv3`（サンフレア(Lv3)） | Lv 段階 | はい |
| 31 | ingrid | `214LP` | `solar_burst_light_forward`（弱ソーラーフレア（前方））、`solar_burst_light_neutral`（弱ソーラーフレア（垂直））、`sun_flare_light`（弱サンフレア） | 別技の同入力 | はい |
| 32 | ingrid | `214MP\|214HP` | `solar_burst_lv1_forward`（ソーラーフレア(Lv1)（前方））、`solar_burst_lv1_neutral`（ソーラーフレア(Lv1)（垂直））、`sun_flare_lv1`（サンフレア(Lv1)） | Lv 段階 | はい |
| 33 | ingrid | `214P+P` | `solar_burst_lv1_forward_od`（ODソーラーフレア(Lv1)（前方））、`solar_burst_lv1_neutral_od`（ODソーラーフレア(Lv1)（垂直））、`solar_burst_lv2_forward_od`（ODソーラーフレア(Lv2)（前方））、`solar_burst_lv2_neutral_od`（ODソーラーフレア(Lv2)（垂直））、`solar_burst_lv3_forward_od`（ODソーラーフレア(Lv3)（前方））、`solar_burst_lv3_neutral_od`（ODソーラーフレア(Lv3)（垂直））、`sun_flare_lv1_od`（ODサンフレア(Lv1)）、`sun_flare_lv2_od`（ODサンフレア(Lv2)）、`sun_flare_lv3_od`（ODサンフレア(Lv3)） | Lv 段階 | はい |
| 34 | ingrid | `236236K(hold) (SA1)` | `sa1_shining_sun_lv2`（SA1 サンシャイン(Lv2)）、`sa1_shining_sun_lv3`（SA1 サンシャイン(Lv3)） | Lv 段階 | はい |
| 35 | juri | `214K+K` | `fuhajin_od`（OD風破刃）、`shiku_sen_od`（OD疾空閃） | 別技の同入力 | はい |
| 36 | ken | `214K+K` | `aerial_tatsumaki_senpu_kyaku_od`（OD空中竜巻旋風脚）、`tatsumaki_senpu_kyaku_od`（OD竜巻旋風脚） | 空中版 vs 地上版 | はい |
| 37 | kimberly | `214214P (SA2)` | `sa2_bushin_scramble`（SA2 武神天翔亢竜）、`sa2_soaring_bushin_scramble`（SA2 空中武神天翔亢竜） | 空中版 vs 地上版 | はい |
| 38 | kimberly | `214K+K` | `aerial_bushin_senpukyaku_od`（OD空中武神旋風脚）、`bushin_senpukyaku_od`（OD武神旋風脚） | 空中版 vs 地上版 | はい |
| 39 | kimberly | `236P+P` | `nue_twister_od`（OD荒鵺捻り）、`vagabond_edge_od`（OD流転一文字） | 別技の同入力 | はい |
| 40 | kimberly | `2MP` | `crouching_medium_punch`（しゃがみ中P）、`elbow_drop`（肘落とし） | 空中版 vs 地上版 | いいえ |
| 41 | lily | `236236K (SA2)` | `sa2_soaring_thunderbird`（SA2 スカイサンダーバード）、`sa2_thunderbird`（SA2 サンダーバード） | 空中版 vs 地上版 | はい |
| 42 | lily | `2HP` | `crouching_heavy_punch`（しゃがみ強P）、`great_spin`（グレートスピン） | 空中版 vs 地上版 | いいえ |
| 43 | luke | `214P+P` | `aerial_flash_knuckle_od`（ODエアフラッシュナックル）、`flash_knuckle_od`（ODフラッシュナックル） | 空中版 vs 地上版 | はい |
| 44 | mai | `236236K (SA2)` | `sa2_air_chou_hissatsu_shinobi_bachi`（SA2 空中超必殺忍蜂）、`sa2_chou_hissatsu_shinobi_bachi`（SA2 超必殺忍蜂） | 空中版 vs 地上版 | はい |
| 45 | marisa | `2HP` | `caelum_arc`（カエルムアーク）、`crouching_heavy_punch`（しゃがみ強P） | 空中版 vs 地上版 | いいえ |
| 46 | marisa | `2HP(hold)` | `caelum_arc_holding`（【ホールド】カエルムアーク）、`crouching_heavy_punch_holding`（【ホールド】しゃがみ強P） | 空中版 vs 地上版 | はい |
| 47 | marisa | `HK(hold)` | `jumping_heavy_kick_holding`（【ホールド】ジャンプ強K）、`standing_heavy_kick_holding`（【ホールド】立ち強K） | 空中版 vs 地上版 | はい |
| 48 | marisa | `HP(hold)` | `jumping_heavy_punch_holding`（【ホールド】ジャンプ強P）、`standing_heavy_punch_holding`（【ホールド】立ち強P） | 空中版 vs 地上版 | はい |
| 49 | rashid | `214HK` | `arabian_skyhigh_heavy`（強アラビアン・スカイハイ）、`eagle_spike_heavy`（強イーグル・スパイク） | 別技の同入力 | はい |
| 50 | rashid | `214K+K` | `arabian_skyhigh_od`（ODアラビアン・スカイハイ）、`eagle_spike_od`（ODイーグル・スパイク） | 別技の同入力 | はい |
| 51 | rashid | `214LK` | `arabian_skyhigh_light`（弱アラビアン・スカイハイ）、`eagle_spike_light`（弱イーグル・スパイク） | 別技の同入力 | はい |
| 52 | rashid | `214MK` | `arabian_skyhigh_medium`（中アラビアン・スカイハイ）、`eagle_spike_medium`（中イーグル・スパイク） | 別技の同入力 | はい |
| 53 | rashid | `236HK(hold)` | `whirlwind_shot_holding_heavy`（【ホールド】強ワールウインド・ショット）、`whirlwind_shot_max_holding_heavy`（【最大ホールド】強ワールウインド・ショット） | ホールド段階 | はい |
| 54 | rashid | `236LK(hold)` | `whirlwind_shot_holding_light`（【ホールド】弱ワールウインド・ショット）、`whirlwind_shot_max_holding_light`（【最大ホールド】弱ワールウインド・ショット） | ホールド段階 | はい |
| 55 | rashid | `236MK(hold)` | `whirlwind_shot_holding_medium`（【ホールド】中ワールウインド・ショット）、`whirlwind_shot_max_holding_medium`（【最大ホールド】中ワールウインド・ショット） | ホールド段階 | はい |
| 56 | rashid | `2HP` | `blitz_strike`（ブリッツストライク）、`crouching_heavy_punch`（しゃがみ強P） | 空中版 vs 地上版 | いいえ |
| 57 | ryu | `214214P (SA2)` | `sa2_shin_hashogeki_lv1`（SA2 真波掌撃(Lv1)）、`sa2_shin_hashogeki_lv2`（SA2 真波掌撃(Lv2)）、`sa2_shin_hashogeki_lv3`（SA2 真波掌撃(Lv3)） | Lv 段階 | はい |
| 58 | ryu | `214K+K` | `aerial_tatsumaki_senpu_kyaku_od`（OD空中竜巻旋風脚）、`tatsumaki_senpu_kyaku_od`（OD竜巻旋風脚） | 空中版 vs 地上版 | はい |
| 59 | zangief | `2HP` | `crouching_heavy_punch`（しゃがみ強P）、`flying_body_press`（フライングボディプレス） | 空中版 vs 地上版 | いいえ |
| 60 | zangief | `63214K` | `russian_suplex`（ロシアンスープレックス）、`siberian_express`（シベリアンエクスプレス） | 別技の同入力 | はい |
| 61 | zangief | `63214K+K` | `russian_suplex_od`（ODロシアンスープレックス）、`siberian_express_od`（ODシベリアンエクスプレス） | 別技の同入力 | はい |

---

*以上。*
