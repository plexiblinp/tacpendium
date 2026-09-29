# M47-RESEARCH-01 報告: セットプレイ自動提案の仕組みと実データの事実

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M47-RESEARCH-01-setplay-suggestion-facts.md`（v1.2.0） |
| 種別 | RESEARCH（read-only・事実の列挙のみ） |
| 調査モード | 自動モード（開発者の選択） |
| 調査日 | 2026-09-26 |
| 対象の HEAD | `claude/clever-knuth-q57wy3`（調査開始時点で作業ツリーの差分 0） |
| 計測環境 | Linux コンテナ（Go 1.26.8）。使い捨て DB（マイグレと seed から新規作成）＋ `go build` したバイナリをポート 47555 で起動。**開発者の実 DB は開いていない** |

---

## 0. 結論サマリ（事実のみ）

1. **A1（最小持続・最大持続）**: N は「起き上がりのフレーム（KA+1）に、当てる技の持続の何フレーム目が重なるか」で、**1 始まり**（N=1＝持続の出始めが起き上がりに重なる）。`N = KA + 2 − S`（S＝持続の 1 フレーム目の絶対フレーム）。`n_min` は受理帯の下限、`n_max` は上限（0 以下＝上限なし）。画面には「最小持続」「最大持続」のラベルと `n_max < n_min` の注記しか無く、**説明文・ツールチップは 0 件**。`n_max` 欄の既定値は 0 で、`placeholder="—"` は値 0 が入っているため表示されない。
2. **設計書との食い違い**: `DES-005` 項目 12 と実装の食い違いは 1 件（件数表示の「{n} 件」が不採用で隠した分を差し引いた数）。**コードのコメントの食い違いは 2 か所**＝`internal/api/setplay/dto.go` と `web/src/features/setplay/types.ts` が G を「`1 − n`」「`n − 1`」と書いているが、実装と API の実値は `G = N − active`。
3. **所要時間（A2・A3）**: 31 キャラ × KA 7 通り × 2 モードで計測。KA 40 以下は全て 20 ms 以下。KA 60 で最大 131 ms。**KA 80 で最大 1.4 秒・`truncated` が 37/62 件**。KA 120〜150（全種別）で 4.0〜4.7 秒。応答時間は `totalFound` にほぼ比例する。
4. **安全上限**: 時間の上限は無い。件数の上限は 4 つ（当てる技 1 つあたり 6000 件＝`truncated` になる ／ 合成の繋ぎ単位 2000 個＝**`truncated` にならず黙って打ち切る** ／ 連鎖長 8 ／ 繋ぎの手数 8＝黙って打ち切る）。KA 80 では 31 キャラ中 20 キャラが合成単位 2000 個の上限に達する。
5. **中断**: リクエストの context は計算の本体（`Suggest`）に渡っていない。**0.5 秒でクライアントを切っても、サーバは 4.2 秒計算を続け、最後に「採用済み」の照合で `context canceled` になって 500 を記録した**（実測）。画面には取り消しの手段が無く、`useQuery` の `signal` は `fetch` に渡っていない。
6. **移動の手（B）**: 前ステップ（`dash_forward`）と前ジャンプ（`jump_forward`）は `category='system'` の行で**全 31 キャラに在り**、`total` も全員入っている。**繋ぎの候補に入っている**（`dash_back`／`jump_back`／`jump_neutral`／`drive_parry` も入る）。ドライブラッシュそのものは `moves` の行ではなく、ステップの `modifiers.type`（`parry_drive_rush`／`cancel_drive_rush`）であり、提案のエンジンは扱わない。ラッシュから技を出す形は `rush_variant` の行（`rush_*`・全 31 キャラ・計 514 行）として繋ぎに入っている。
7. **A4（繋ぎだけのレシピ）**: 今の計算は「繋ぎだけ」の集合を保存していない（探索の途中の状態として作られ、当てる技と合わせて受理しなかったものは捨てられる）。**既存の `Suggest` に「発生 X+1・持続 1」のダミーの当てる技を渡すと、Σ(繋ぎの全体フレーム) = KA − X の集合をそのまま数えられる**ことを確かめた（例＝リュウ KA 60・残り 4F で 147 件、残り 42F で 1 件）。
8. **安全飛び（A5・C）**: キャラごとのジャンプの全体フレームは `moves.total`（`jump_*` の 3 行）に全 31 キャラ分ある（43〜47F・ダルシム 73F）。着地の硬直・ジャンプ攻撃の着地後 +3 を持つ列は無い。`characters.custom_states` はキャラ固有状態の定義（`{"states":[...]}`）だけを持ち、17/31 キャラが非 NULL。フレームの定数を持つキーは 0 件。
9. **G（連打キャンセル）**: 型 A（連打版が別の行）＝**ダルシム・ザンギエフの 2 キャラ**。型 B＝他の 29 キャラ。連打キャンセルは合成の繋ぎ単位（`chain_cancel_total`）として 1 つの単位で扱われる。**別々の繋ぎに属するチェーン員が隣に並ぶ提案は全 31 キャラに在る**（KA 60 で 86〜3392 件）。型 B の同じレシピの費用違いの重複は KA 40 で 1〜33 組、KA 60 で 3〜1058 組。型 A は重複 0。
10. **I（相手の状態が前提の技）**: `target_combo` 以外で「空中の相手にのみヒット」と記録された技は 4 行（alex `aerial_knee_smash_light`/`_medium`、ed `psycho_flicker_heavy`/`psycho_flicker_holding_heavy`）。いずれも `fastest_unreachable=1` で自動の当てる技から外れている。ただし特定の技の明示指定では外れない。

---

## 1. 調査の方法（再現できる形で）

### 1.1 使い捨て DB と起動

```bash
SP=<scratchpad>/m47
go build -o $SP/tacpendium ./cmd/tacpendium
# cfg.toml: [server] port=47555 ／ [database] path=$SP/research.db ／ [logging] file=$SP/log.txt
TACPENDIUM_CONFIG_PATH=$SP/cfg.toml TACPENDIUM_DB_PATH=$SP/research.db TACPENDIUM_PORT=47555 ./tacpendium
```

起動時にマイグレ 000001〜000009 が自動適用され、`characters` 31 行・`moves` 3057 行になった。

### 1.2 計測用のコンボ

`POST /api/combos` で、全 31 キャラ × KA {5, 10, 20, 30, 40, 60, 80} の 217 本（仮登録・`steps=[{"stepOrder":1,"modifiers":{"type":"parry_drive_rush"}}]`）と、リュウの KA {100, 120, 150} の 3 本を作った（計 220 本）。**使い捨て DB にだけ作った。**

### 1.3 エンジンの内部を数える手段（リポ外の複製）

A4・G の件数は API の応答だけでは数えられない（`limit` が 3000 で切れる・単位の境目が DTO に出ない）。そこで、**リポジトリを scratchpad へ複製し（`web/`・`docs/`・`.git` を除く）、複製の側にだけ計測用の `_test.go` を置いて**、本物の `collectFillerSingles` ／ `buildFillerUnits` ／ `collectTargets` ／ `Suggest` をそのまま呼んだ。**本体リポのファイルは 1 バイトも変えていない。**

整合の確認＝複製で数えた提案の総数は API の `totalFound` と一致した（リュウ KA 40＝407・KA 60＝6169 ／ ザンギエフ KA 40＝177・KA 60＝1880 ／ ガイル KA 40＝851 ／ ダルシム KA 40＝188）。

---

## 2. 調査項目

### A. 条件パネルと計算（A1 ／ H）

#### A-1 条件パネルの全項目（画面の並び順）

出所＝`web/src/features/setplay/components/SetplaySuggestionSection.tsx:155-338`、`SetplayTargetPicker.tsx`、`web/src/locales/{ja,en}.json` の `setplay.*`。

| # | 項目 | ラベル ja | ラベル en | i18n キー | 既定値 | 入力の型 | 説明・ツールチップ | API パラメータ |
|---|---|---|---|---|---|---|---|---|
| 0 | （見出しの下の説明） | 有利フレームから成立する起き攻めの候補です。間合い等は実機で確認してください。 | Oki options derived from knockdown advantage. Verify spacing in-game. | `setplay.description` | — | 文 | — | — |
| 0' | 制約の告知 | 提案の制約について ／ 提案の制約を表示 | About suggestion limitations ／ Show suggestion limitations | `setplay.limitations.*` | 初回のみ自動表示 | ボタン＋パネル | 本文 9 点（§付録 C） | — |
| 1 | 当てたい技の種別（凡例） | 当てたい技の種別 | Meaty move type | `setplay.targetTypeLegend` | — | fieldset | 無し | `target_types` |
| 1a〜1g | 種別 7 つ | 通常技 ／ 特殊技 ／ 必殺技(弾) ／ 必殺技 ／ 投げ ／ 通常技(ラッシュ) ／ 特殊技(ラッシュ) | Normal ／ Unique ／ Special (projectile) ／ Special ／ Throw ／ Normal (rush) ／ Unique (rush) | `setplay.targetType.{normal,unique,special_projectile,special,throw,normal_rush,unique_rush}` | 前の 3 つが ON・後の 4 つが OFF | checkbox | 無し | `target_types`（カンマ区切り） |
| 2 | ダメージ 0 | ダメージ0の技も含める | Include zero-damage moves | `setplay.includeZeroDamage` | OFF | checkbox | 無し | `include_zero_damage` |
| 3 | 特定の技 | 特定の技から探す | Search from a specific move | `setplay.pickTargetToggle` | 閉 | テキストボタン（開閉） | 無し | — |
| 3a | 区分 | 区分 ／ すべて | Category ／ All | `setplay.picker.category` ／ `.allCategories` | すべて | select | 無し | — |
| 3b | 技 | 技を選択 | Select a move | `setplay.picker.placeholder` | 未選択 | select（optgroup） | 無し | `target_move_id` |
| 3c | 解除 | 解除 | Clear | `setplay.picker.clear` | — | ボタン | — | — |
| 4 | モード | モード ／ 重ねる ／ 汚連携 | Mode ／ Meaty ／ Deliberate gap | `setplay.modeLabel` ／ `.modeMeaty` ／ `.modeGap` | 重ねる | トグルボタン 2 つ | 無し | `mode`（`meaty`/`gap`） |
| 5 | 最小持続（重ねる時のみ） | 最小持続 | Min active | `setplay.nMinLabel` | 1 | `type="number"` `min=1` | 無し（aria-label はラベルと同文） | `n_min` |
| 6 | 最大持続（重ねる時のみ） | 最大持続 | Max active | `setplay.nMaxLabel` | 0（＝上限なし） | `type="number"` `min=0` `placeholder="—"` | 無し。`n_max>0 && n_max<n_min` のときだけ注記「最大持続が最小持続より小さいため、このままでは提案は 0 件になります」／ en「Max active is below min active, so this will return no suggestions」（`setplay.nMaxBelowMinHint`） | `n_max`（0 のときは送らない） |
| 5' | 隙間フレーム（汚連携の時のみ） | 隙間フレーム(G) ／ aria: 隙間フレーム 最小・隙間フレーム 最大 | Gap frames (G) ／ Gap frames min・Gap frames max | `setplay.gapRangeLabel` ／ `.gapMinLabel` ／ `.gapMaxLabel` | 1 〜 13 | `type="number"` ×2 `min=1` `max=13` | 無し | `g_min` ／ `g_max` |
| 7 | 並び順 | 並び順 ／ 持続が深い順 ／ 重ねる技順 | Sort ／ Deepest active first ／ By meaty move | `setplay.sortLabel` ／ `.sortByN` ／ `.sortByTarget` | 持続が深い順 | トグルボタン 2 つ | 無し | `sort`（`n`/`target`） |
| 8 | 実行 | 提案を出す | Generate suggestions | `setplay.generate` | — | ボタン | 未実行時の文「条件を指定して「提案を出す」を押してください」（`setplay.notSearched`） | — |
| 9 | 選択技のクリア（特定の技の選択中のみ） | 選択技をクリア | Clear selected move | `setplay.clearSelectedMove` | — | ボタン | — | — |
| — | 件数（パネル外） | — | — | — | 200 | 画面に入力欄なし | 「さらに表示」（`setplay.showMore`）で +200・上限 3000 | `limit` |

事実の補足:

- 項目 5 の入力は `Math.max(1, Number(v) || 1)`、項目 6 は `Math.max(0, Number(v) || 0)`、項目 5' は `[1, 13]` に丸める（同ファイル `:243`・`:255`・`:270`・`:281`）。
- 項目 6 の `placeholder="—"` は、state の既定値が 0 で `value={nMax}` のため、欄には `0` が表示され、placeholder は見えない（`:54`・`:280-285`）。**「0＝上限なし」を示す文は画面に無い。**
- `title=` 属性（ツールチップ）は同コンポーネントに 0 件。
- 結果の各行の文言＝重ねる「持続{{n}}F目ヒット」／「Hits on active frame {{n}}」（`setplay.hitOnActive`）、汚連携「起き上がりの{{g}}F前に空振り(重ねない)」／「Whiffs {{g}}F before wake-up」（`setplay.gapBeforeWakeup`）。採用時の既定名「{{move}} 持続{{n}}F目重ね」／「{{move}} meaty on active frame {{n}}」（`setplay.adoptNameFormat`）。

#### A-2 `n_min` ／ `n_max` が計算のどこでどう効くか

出所＝`internal/service/setplay/setplay.go:9-24,147-203`、`service.go:313-333,375-391`、`internal/api/setplay/handler.go:112-118,162-179`。

- N の定義＝`N = KA + 2 − S`。S＝繋ぎの全体フレームの合計＋当てる技の発生＝**当てる技の持続の 1 フレーム目の絶対フレーム**。起き上がり＝KA+1 フレーム目。⇒ N は「起き上がりのフレームに重なるのが持続の何フレーム目か」で、**1 始まり**。N=1＝持続の 1 フレーム目が起き上がりに重なる。N ≤ `active`。
  - 実値の確認（リュウ KA 40・`hadoken_heavy`）＝`S=12`・`N=30`・`active=36`・`landing=41`。持続は 12〜47F、41F は持続の 30 フレーム目で、式と一致。
- 受理帯（重ねる）＝`[n_min, active]`（`n_max` 未指定）／ `[max(1, n_min), min(active, n_max)]`（`n_max > 0`）。エンジンは予算 `KA + 2 − Lo − startup` を繋ぎの全体フレームで埋め、残りが `[0, Hi − Lo]` なら受理する。
- 未入力・範囲外:
  - `n_min` 省略・0 → 既定 1（`service.go:314`）。1 未満 → エンジンが 1 に丸める（`setplay.go:159-162`）。
  - `n_max` 省略・0・負 → 上限なし（`meatyBand` が nil を返す）。
  - 整数でない値 → 400 `invalid_query_parameter`。
- `n_max < n_min` → Lo > Hi で 0 件（エラーにしない）。画面は押す前に注記を出す。実測＝リュウ KA 40 `n_min=3&n_max=2` → `totalFound 0`。
- 汚連携モード → 画面は 2 欄を出さない（`:234`）。API は `n_min` を常に送るが、受理帯を `[active+g_min, active+g_max]` に差し替えるため `n_min`・`n_max` は効かない。実測＝`mode=gap&n_min=5&n_max=1` は `mode=gap` 単独と同じ 412 件（リュウ KA 40）。
- 並び順「持続が深い順」＝N の降順（`service.go:840-842`）。**N が大きい＝持続の後ろの方が起き上がりに重なる。**

**`DES-005` 項目 12 との食い違い**（`docs/design/05-screen-design.md:652-700`）:

| # | 設計書 | 実装 | 種別 |
|---|---|---|---|
| 1 | 件数表示＝「全 {totalFound} 件中 {n} 件」 | `{n}` に `visibleItems.length`（不採用で隠した行を除いた数）を渡す（`SetplaySuggestionSection.tsx:369`）。`{n}` の意味を設計書は定めていない | 解釈の余地 |
| — | N＝起き上がりに重なる持続フレーム番号 ／ 2 枠 ／ `n_max<n_min` の注記 ／ 汚連携では非表示 ／ `truncated` のときだけ「条件を絞って」 ／ 明示指定は除外をバイパス（`system` は常に除外） | いずれも一致 | 一致 |

**コードのコメントの食い違い（設計書ではない）**:

| 箇所 | 書かれていること | 実装・実値 |
|---|---|---|
| `internal/api/setplay/dto.go:18` | N「gap では ≥2＝第1activeが起き上がり前」 | gap の N は `active + G`（例＝`axe_kick` active 13・G 1 → N 14） |
| `internal/api/setplay/dto.go:23` | G「gap のとき = 1 − n(隙間フレーム)」 | `G = N − active`（`service.go:803`）。実値＝`S 28 N 14 G 1 active 13` |
| `web/src/features/setplay/types.ts` の `n`・`g` | n「gap では ≥2」／ g「gap のとき = n − 1(起き上がりの g フレーム前に第1activeが出る)」 | 同上。`service.go:393-417` は「最終 active が起き上がりの G フレーム前」と書いており、こちらが実装と一致する |

#### A-3 `n_min` ／ `n_max` を変えたときの件数（実測）

条件＝`mode=meaty`・既定の種別・`limit=3000`。コンボ＝使い捨て DB のリュウ KA 40（combo id 187）・ガイル KA 40。

| 指定 | リュウ KA 40 `totalFound` | N の範囲 | ガイル KA 40 `totalFound` | N の範囲 |
|---|---|---|---|---|
| （省略） | 407 | 1〜30 | 851 | 1〜27 |
| `n_min=1` | 407 | 1〜30 | 851 | 1〜27 |
| `n_min=2` | 285 | 2〜30 | 639 | 2〜27 |
| `n_min=3` | 188 | 3〜30 | 425 | 3〜27 |
| `n_min=5` | 73 | 5〜30 | 209 | 5〜27 |
| `n_max=1` | 122 | 1〜1 | 212 | 1〜1 |
| `n_max=2` | 219 | 1〜2 | 426 | 1〜2 |
| `n_max=3` | 292 | 1〜3 | 591 | 1〜3 |
| `n_min=2&n_max=3` | 170 | 2〜3 | 379 | 2〜3 |
| `n_min=3&n_max=2` | 0 | — | 0 | — |
| `n_min=0` | 407 | 1〜30 | 851 | 1〜27 |
| `n_max=-1` | 407 | 1〜30 | 851 | 1〜27 |

N の上端 30／27 は、持続を長く持つ弾（`hadoken_*` 等）が作る（既定の並び「持続が深い順」では上位に並ぶ。リュウ KA 40 の上位 3 件は `hadoken_heavy`/`_medium`/`_light` の単発で N 30/28/26）。

#### A-4（H）上下ボタンが出ている数値の入力欄

`web/src` の `type="number"`（テストを除く）は 16 か所・3 ファイル。

| ファイル | 欄 | `NO_SPINNER` |
|---|---|---|
| `web/src/features/combo/components/ComboEditorBasicFields.tsx` | 10 欄（:651 ／ :667 ／ :684 ／ :711 ／ :957 ／ :990 ／ :1009 ／ :1150 ／ :1191 ／ :1218） | 10/10 当たっている |
| `web/src/features/combo/components/MassPercentInput.tsx` | 2 欄（:115 ／ :158） | 2/2 当たっている |
| `web/src/features/setplay/components/SetplaySuggestionSection.tsx` | **4 欄**＝G 最小（:238）／ G 最大（:250）／ 最小持続（:267）／ 最大持続（:278） | **0/4** |

`type={...}` の動的指定・`inputMode` は 0 件。矢印キーの抑止（`useFieldSequence`）もセットプレイの 4 欄には張られていない（`numericInput.ts:35-39` のコメントどおり）。

---

### B. 所要時間・件数・上限（A2 ／ A3）

#### B-1 KA と所要時間・件数の関係（実測）

計測のコマンド（逐語の要旨。スクリプト全文は付録 A）:

```text
python3 meas.py "" 5,10,20,30,40,60,80 meaty_default,gap_default 200 > grid.tsv
# 各行: GET /api/combos/{id}/setplay-suggestions?mode=...&limit=200 を 1 回ずつ直列に呼び、
#       urllib で応答を受け取り JSON を読み終えるまでの時間を time.perf_counter() で測る
```

要約（31 キャラ。時間は 1 回ずつの計測）:

| モード | KA | 時間 最小 / 中央 / 最大（最大のキャラ） | `totalFound` 最小 / 最大 | `truncated` |
|---|---|---|---|---|
| 重ねる（既定の種別） | 5 | 3 / 3 / 5 ms（aki） | 2 / 7 | 0/31 |
| | 10 | 2 / 3 / 4 ms | 2 / 15 | 0/31 |
| | 20 | 2 / 3 / 6 ms | 2 / 37 | 0/31 |
| | 30 | 3 / 6 / 11 ms（guile） | 30 / 195 | 0/31 |
| | 40 | 6 / 11 / 20 ms（jamie） | 92 / 851 | 0/31 |
| | 60 | 13 / 40 / 131 ms（guile） | 871 / 13260 | 0/31 |
| | **80** | **61 / 513 / 1404 ms（guile）** | 7525 / 142698 | **18/31** |
| 汚連携（既定の種別・G 1〜13） | 5 | 2 / 2 / 4 ms | 0 / 2 | 0/31 |
| | 10 | 2 / 2 / 5 ms | 4 / 10 | 0/31 |
| | 20 | 2 / 3 / 6 ms | 11 / 38 | 0/31 |
| | 30 | 4 / 6 / 11 ms（cammy） | 38 / 150 | 0/31 |
| | 40 | 9 / 12 / 20 ms（cammy） | 195 / 704 | 0/31 |
| | 60 | 17 / 52 / 105 ms（guile） | 1887 / 11881 | 0/31 |
| | **80** | **133 / 581 / 966 ms（guile）** | 15717 / 98879 | **19/31** |

時間がかかる条件の追加計測（全種別＝7 種すべて ON。`limit` は表のとおり）:

| キャラ | KA | モード・種別 | limit | 時間 | `totalFound` | `truncated` |
|---|---|---|---|---|---|---|
| ryu | 60 | 重ねる・全種別 | 1 | 111 ms | 12952 | false |
| ryu | 60 | 汚連携・既定 | 1 | 58 ms | 6457 | false |
| ryu | 60 | 汚連携・全種別 | 1 | 102 ms | 10817 | false |
| ryu | 60 | 重ねる・既定 | 200 ／ 3000 | 56 ／ 193 ms | 6169 | false |
| ryu | 80 | 重ねる・既定 | 200 ／ 3000 | 788 ／ 824 ms | 83998 | true |
| ryu | 100 | 重ねる・既定 | 200 | 1326 ms | 126000 | true |
| ryu | 120 | 重ねる・既定 ／ 全種別 | 200 | 1545 ／ 4005 ms | 126000 ／ 336000 | true |
| ryu | 150 | 重ねる・既定 ／ 全種別 | 200 | 1591 ／ 4664 ms | 126000 ／ 336000 | true |
| ryu | 150 | 汚連携・全種別 | 3000 | 4615 ms | 336000 | true |
| guile | 80 | 重ねる・既定 ／ 全種別 ／ 汚連携・全種別 | 3000 | 1322 ／ 1912 ／ 1533 ms | 136841 ／ 211864 ／ 184991 | true |
| ingrid | 80 | 重ねる・既定 ／ 全種別 ／ 汚連携・全種別 | 3000 | 1183 ／ 1963 ／ 1411 ms | 142698 ／ 210584 ／ 144325 | true |
| guile | 60 | 重ねる・全種別 ／ 汚連携・全種別 | 200 | 195 ／ 220 ms | 21012 ／ 20359 | false |
| ingrid | 60 | 重ねる・全種別 ／ 汚連携・全種別 | 200 | 376 ／ 251 ms | 20803 ／ 15363 | false |

事実の補足:

- `totalFound` が `truncated` のとき頭打ちになる値は「当てる技の数 × 6000」である（リュウ既定の種別＝当てる技 21 個 × 6000＝126000 ／ 全種別＝56 個 × 6000＝336000）。
- KA 120〜150 の計測中、サーバのプロセスの RSS は 725.8 MB だった（`ps` の値。1 回の読み取り）。
- 全 31 キャラ × KA 7 通り × 2 モードの表は付録 B。
- **確認不能**: 開発者の環境（Windows）での時間・ブラウザが結果を描く時間は測っていない（本調査は E2E・ブラウザを回さない＝指示書のメタ表）。

#### B-2 エンジンの安全上限

時間の上限・探索の打ち切り時刻は無い。件数・深さの上限は次のとおり。

| 上限 | 値 | 何を数えるか | 置き場所 | 到達したとき |
|---|---|---|---|---|
| `engineSafetyCap` | 6000 | 当てる技 1 つあたりの受理した解の数 | `internal/service/setplay/service.go:38`（`var`） | その技の探索を止め、`truncated=true` |
| `maxChainUnits` | 2000 | 1 キャラ・1 要求あたりの繋ぎの単位（単発＋合成）の数 | `service.go:472`（`var`） | 単位の構築を止める。**`truncated` には反映されない** |
| `maxChainLen` | 8 | 合成単位の連鎖の長さ | `service.go:458` | それ以上伸ばさない |
| `MaxFillers`（`DefaultOptions`） | 8 | 1 提案あたりの繋ぎの単位の数（探索の深さ） | `internal/service/setplay/setplay.go:118` | それ以上深く探さない。**`truncated` には反映されない** |
| `maxLimit` ／ `defaultLimit` | 3000 ／ 200 | 返す件数（並べ替えた後に切る） | `service.go:40-43` | 丸める（`truncated` にしない） |

`maxChainUnits` の到達の実測（複製の計測・付録 D の `units@KA`）＝KA 80 で 31 キャラ中 20 キャラが 2000 に達する（aki ／ akuma ／ blanka ／ c_viper ／ cammy ／ chun_li ／ dee_jay ／ guile ／ ingrid ／ juri ／ ken ／ kimberly ／ lily ／ m_bison ／ mai ／ rashid ／ ryu ／ terry ／ yasmine ／ zangief）。KA 60 は最大 1217（lily）で未到達。

`service.go:28-37` のコメントは「実データでは発火しない病的入力向けの後段防御」「集計 TotalFound の最大でも gap 全種別 Juri KA40 で 4884」と書いている。**KA 80 では `engineSafetyCap` が既定の条件で 37/62 回発火した**（B-1）。

#### B-3 中断の手がかり

コード:

- ハンドラは `c.Request().Context()` をサービスへ渡す（`handler.go:181`）。
- サービスで context を使うのは、技の読み取り 2 回（`QueryContext`）と、返す分の「採用済み」照合（`FindDuplicateInCombo`・返す件数ぶん）だけである（`service.go:281-289,364-370`）。
- 計算の本体 `Suggest(ka, fillers, target, optT)` は context を受け取らない（`setplay.go:147`）。当てる技のループ（`service.go:323-345`）にも `ctx.Err()` の確認は無い。

実測（リュウ KA 150・全種別。単独なら 4.6 秒かかる条件）:

```text
$ curl -s -m 0.5 "http://127.0.0.1:47555/api/combos/220/setplay-suggestions?mode=meaty&target_types=...&limit=200"
curl exit 28        # 0.5 秒でクライアント側が打ち切り
# log.txt（逐語）
{"level":"ERROR",...,"msg":"get setplay suggestions","err":"check already adopted: find duplicate in combo: context canceled"}
{"level":"ERROR",...,"msg":"http.request","method":"GET","path":"/api/combos/220/setplay-suggestions","status":500,"bytes":109,"latency_ms":4203,...}
```

⇒ クライアントが切った後もサーバは計算を 4.2 秒続け、計算の後の「採用済み」照合で context の取り消しに気づき、500 を記録した。

画面の側:

- 取り消しのボタンは無い。計算中は「提案を計算中...」（`setplay.loading`）を出すだけ。
- `useSetplaySuggestions` の `queryFn` は `() => setplayApi.getSuggestions(...)` で、TanStack Query の `signal` を受け取らない。`fetchJSON(path, init)` は `init` を受け取れるが、`getSuggestions` は渡していない（`web/src/features/setplay/api/setplayApi.ts:59-61`・`web/src/lib/api-client.ts:6-11`）。⇒ 条件を変えて再度押しても、前の要求は取り消されない。
- 「さらに表示」は `limit` を変えた新しい queryKey で取り直す。サーバは毎回すべてを数え直す（`service.go` に結果のキャッシュは無い）。`placeholderData` の指定が無いため、取り直しの間は一覧が消えて「提案を計算中...」になる。

#### B-4 計算の前に在る値（見積もりの素材）

`SuggestForCombo` の中で、探索（`service.go:323` のループ）より前に次の値が確定している。**式は作らない。**

| 値 | どこで決まるか | 例（リュウ） |
|---|---|---|
| KA | `combo.KnockdownAdvantage` | — |
| 当てる技の数 | `collectTargets`（`service.go:311`） | 既定の種別 21 ／ 全種別 56 |
| 単発の繋ぎの数 | `collectFillerSingles`（`:302`） | 84 |
| 繋ぎの単位の数（単発＋合成） | `buildFillerUnits`（`:303`。KA で変わる） | KA 20＝85 ／ 40＝131 ／ 60＝536 ／ 80＝2000（上限） |
| 繋ぎの全体フレームの最小値 | 単位の並べ替え後の先頭（`computeMaxDepth` が使う） | 13 |
| 当てる技ごとの予算 `KA + 2 − Lo − startup` と深さの上限 | `Suggest` の冒頭（`setplay.go:182-193`） | — |

全キャラの値は付録 D。実測では応答時間は `totalFound` にほぼ比例した（B-1）が、`totalFound` は計算の後にしか分からない。

---

### C. 移動の手（B ／ A5）

#### C-1 前ステップ ／ 前ジャンプ ／ ドライブラッシュの持ち方

| 手 | 表し方 | 行の有無 | `total` |
|---|---|---|---|
| 前ステップ | `moves` の `category='system'`・`code='dash_forward'` | 31/31 キャラ | 31/31 非 NULL（18〜25F） |
| 前ジャンプ | `category='system'`・`code='jump_forward'`（`jump_neutral`／`jump_back` も同値） | 31/31 | 31/31 非 NULL（43〜47F・dhalsim 73F） |
| 後ろステップ | `dash_back` | 31/31 | 31/31（23〜25F） |
| 前歩き・後ろ歩き・微歩き | `forward`／`back`／`micro_forward`／`micro_back` | 31/31 | 0/31（全て NULL） |
| 生ラッシュ（パリィから） | `moves` の行ではない。ステップの `modifiers.type='parry_drive_rush'`（`internal/model/combo.go:92`・`DES-004` §2.3・§5） | 0 キャラ（行として） | — |
| キャンセルラッシュ | 同 `modifiers.type='cancel_drive_rush'` | 0 キャラ（行として） | — |
| ラッシュから技 | `category='rush_variant'`・`code='rush_<元技>'`・`original_move_id`・`startup_basis='through'`（startup はニュートラルからラッシュを最速キャンセルして技を出す通し値＝`docs/handover/SF6セットプレイ-ドメイン知識集成.md:96`） | 31/31（計 514 行・12〜31 行／キャラ） | 514/514 非 NULL |

キャラ別の `dash_forward` ／ `jump_forward` の `total`（使い捨て DB の SELECT）:

| キャラ | 前ステップ | 前ジャンプ | 後ろステップ |
|---|---|---|---|
| aki | 19 | 45 | 23 |
| akuma | 19 | 45 | 23 |
| alex | 22 | 43 | 23 |
| blanka | 19 | 43 | 23 |
| c_viper | 21 | 43 | 23 |
| cammy | 18 | 43 | 23 |
| chun_li | 19 | 47 | 25 |
| dee_jay | 19 | 43 | 23 |
| dhalsim | 25 | 73 | 23 |
| e_honda | 19 | 43 | 23 |
| ed | 19 | 43 | 23 |
| elena | 20 | 43 | 23 |
| guile | 21 | 43 | 23 |
| ingrid | 20 | 43 | 23 |
| jamie | 19 | 43 | 23 |
| jp | 22 | 43 | 23 |
| juri | 22 | 43 | 23 |
| ken | 19 | 43 | 23 |
| kimberly | 18 | 43 | 23 |
| lily | 21 | 45 | 24 |
| luke | 19 | 43 | 23 |
| m_bison | 19 | 43 | 23 |
| mai | 18 | 43 | 23 |
| manon | 21 | 43 | 25 |
| marisa | 22 | 43 | 25 |
| rashid | 18 | 43 | 25 |
| ryu | 19 | 43 | 23 |
| sagat | 23 | 43 | 23 |
| terry | 19 | 43 | 23 |
| yasmine | 19 | 43 | 23 |
| zangief | 22 | 44 | 25 |

行が無いキャラ＝前ステップ・前ジャンプとも 0 人。ドライブラッシュ（生・キャンセル）を `moves` の行として持つキャラ＝0 人（全員が `modifiers` の側）。

#### C-2 繋ぎ（filler）の候補に入っているか

`collectFillerSingles`（`service.go:438-453`）の条件は「`total ≥ 1`」「`target_combo` かつ `is_derived` でない」「単独で出せない技でない」の 3 つで、`category='system'` を除外しない。複製の計測（付録 D の `systemFillers`）で、**全 31 キャラの単発の繋ぎに `dash_forward`・`dash_back`・`jump_neutral`・`jump_forward`・`jump_back`・`drive_parry`（45F）の 6 つが入っていた。** `rush_variant` も除外されない（`is_derived=1` だが `target_combo` ではない）。

API の結果の行での見分け方＝ステップの `code`（`dash_forward`・`jump_forward`・`rush_*`）と `moveId`。DTO（`SuggestionStepDTO`）に `category` は無い。画面は同じキャラの `moves` を別に取得している（`useMovesByCharacter`）。

接近の手を含む提案の件数（API・`limit=3000`・全件を取得できた条件だけ）:

| コンボ | モード | 総数 | `dash_forward` を含む | `jump_forward` を含む | `rush_*` を含む | いずれかを含む | `dash_back`/`jump_back`/`jump_neutral`/`drive_parry` を含む |
|---|---|---|---|---|---|---|---|
| ryu KA 30 | 重ねる | 102 | 6 | 0 | 11 | 17 | 4 |
| ryu KA 30 | 汚連携 | 94 | 10 | 0 | 4 | 14 | 4 |
| ryu KA 40 | 重ねる | 407 | 25 | 0 | 36 | 61 | 12 |
| ryu KA 40 | 汚連携 | 412 | 19 | 0 | 51 | 70 | 13 |
| zangief KA 40 | 重ねる | 177 | 4 | 0 | 14 | 18 | 6 |
| zangief KA 40 | 汚連携 | 269 | 14 | 0 | 27 | 41 | 11 |
| guile KA 40 | 重ねる | 851 | 31 | 0 | 80 | 111 | 26 |
| guile KA 40 | 汚連携 | 704 | 32 | 0 | 64 | 96 | 25 |
| dhalsim KA 40 | 重ねる | 188 | 6 | 0 | 25 | 31 | 20 |
| dhalsim KA 40 | 汚連携 | 233 | 12 | 0 | 31 | 43 | 17 |

KA 40 で `jump_forward` が 0 件なのは、予算（`KA + 2 − 1 − startup`）が前ジャンプの 43F に届かないため。

#### C-3 確定反撃の側の `DashForward` ／ `JumpForward` の出所

- `internal/repository/punish/queries.go:44-49` の `movementTotalsSQL`＝`SELECT code, total FROM moves WHERE character_id = ? AND code IN ('dash_forward', 'jump_forward')`。⇒ `moves.total`（`category='system'` の行）。
- 提案の側は `listCandidatesSQL`（`internal/repository/setplay/repository.go:315-321`）で同じキャラの `moves` を全件読み、`total` を繋ぎの費用に使う。**同じ行の同じ列（`moves.total`）を使っている。** 取り方は別（確定反撃は code を名指し、提案は全件から述語で選ぶ）。
- 確定反撃のジャンプ経由は `adv >= jump_forward.total − JumpSlack`（`JumpSlack = 4`・`internal/service/punishfinder/constants.go:15`）。提案の側に同種の補正は無い。

---

### D. 汚連携と安全飛び（A4 ／ A5 ／ C）

#### D-1 汚連携モードの中身と、A4（繋ぎだけ）

汚連携の 1 行が持つもの＝繋ぎ（0 個以上の単位）＋当てる技（`role="target"`・技を丸ごと空振りさせる）＋ G。`G = N − active`＝**当てる技の持続の最後のフレームが、起き上がり（KA+1）の G フレーム前**に来る（`service.go:393-417,799-804`）。G の範囲は 1〜13（既定・上限）。**汚連携の行は必ず当てる技を 1 つ持つ**（`buildProposal` は最後に必ず `appendWithParent(tc, RoleTarget)` を呼ぶ・`:797`）。⇒「最後の技を持たない提案」は今の API では作られない。

【1.2.0】A4 の観点:

- **(a) 繋ぎだけのレシピの集合がどこに在るか**: `searchDepth`（`setplay.go:251-297`）は、繋ぎの組み合わせを `current` に積みながら深さ優先で探し、深さ 0 に達したときに「当てる技と合わせて受理帯に入るか」だけを判定して `results` に積む。**繋ぎだけの組み合わせは探索の途中の状態としてだけ存在し、保存されない。** 当てる技のループ（`service.go:323`）は当てる技ごとに同じ繋ぎの集合を探し直す。
  - エンジンの受理条件は「予算 `KA + 2 − Lo − startup` − Σ(繋ぎ) が `[0, Hi − Lo]`」であり、**当てる技は発生（`startup`）と持続（`active`）の 2 つの数としてしか使われない**。⇒ 発生 `X+1`・持続 1・`NMin=1` のダミーを渡すと、受理条件は「Σ(繋ぎの全体フレーム) = KA − X」ちょうどになる。複製で、**既存の `Suggest` を無改修のまま**この形で呼べることを確かめた（下の (c)）。
- **(b) 繋ぎのフレームの数え方**: 単発の繋ぎ＝その行の `moves.total`（空振りの全体フレーム）。連打キャンセルの合成単位＝Σ(末端以外の `chain_cancel_total`) ＋ 末端の `total`（`service.go:474-486,576-580`）。`through` の技の前に置く表記用の親は 0（計上しない）。繋ぎの合計が「画面の有利フレームをどれだけ減らすか」に等しいかは、**確認不能**（実機の画面の表示は本調査で確かめられない）。
- **(c) 指定の残りフレームに一致する繋ぎだけのレシピの件数**（複製の計測・`TestM47ProbeFillerOnly`。単位は合成単位を含む。重複の除去はしていない）:

| キャラ | KA | 残り X | 件数 | 例（最大 3 件。`名前(全体F)`。`>` は連打キャンセルの 1 単位） |
|---|---|---|---|---|
| ryu | 40 | 1 | 10 | `whirlwind_kick(39)` ／ `standing_light_punch(13) + crouching_light_kick>crouching_light_punch(26)` |
| ryu | 40 | 4 | 9 | `crouching_light_kick>crouching_light_punch>crouching_light_punch(36)` ほか |
| ryu | 40 | 10 | 3 | `crouching_light_punch(14) + crouching_light_kick(16)` ／ `throw_back(30)` ／ `throw_forward(30)` |
| ryu | 40 | 20 | 0 | — |
| ryu | 60 | 1 | 221 | 連打キャンセル 5 連（59） ほか |
| ryu | 60 | 4 | 147 | 同 5 連（56） ほか |
| ryu | 60 | 10 | 55 | 同 4 連（50） ほか |
| ryu | 60 | 20 | 16 | `crouching_light_kick>crouching_light_kick>crouching_light_kick(40)` ／ `denjin_charge_hadoken(40)` ／ `hadoken_od(40)` |
| ryu | 60 | 42 | 1 | `standing_light_kick(18)` |
| zangief | 40 | 1 ／ 4 ／ 10 ／ 20 | 6 ／ 6 ／ 10 ／ 0 | `brain_buster(30)` ／ `german_suplex(30)` ／ `rush_standing_light_kick(36)` ほか |
| zangief | 60 | 1 ／ 4 ／ 10 ／ 20 ／ 42 | 116 ／ 58 ／ 30 ／ 11 ／ 2 | X=42 は `crouching_light_kick(18)` ／ `standing_light_punch(18)` |
| guile | 40 | 1 ／ 4 ／ 10 ／ 20 | 18 ／ 20 ／ 10 ／ 2 | X=20 は `sa2_solid_puncher(6) + crouching_light_punch(14)` ほか |
| guile | 60 | 1 ／ 4 ／ 10 ／ 20 ／ 42 | 335 ／ 256 ／ 108 ／ 20 ／ 3 | X=42 は `crouching_light_kick(18)` ／ `standing_light_kick(18)` ／ `sa2_solid_puncher(6)×3` |

計測で見えた事実（判断を含めない）: 繋ぎには投げの空振り（`throw_back`・`throw_forward`・`brain_buster`・`german_suplex`）、SA の発動（`sa2_solid_puncher`・6F）、状態を前提とする技（`denjin_charge_hadoken`）も入る。繋ぎ同士が単位をまたいで隣に並ぶ例（`standing_light_punch(13) + crouching_light_kick>crouching_light_punch(26)`）も出る（E-4 と同じ型）。

#### D-2 安全飛びに要るデータの在りか

| データ | 在りか | 状態 |
|---|---|---|
| ジャンプの全体フレーム | `moves.total`（`jump_neutral`／`jump_forward`／`jump_back`・`category='system'`） | 31/31 キャラ。3 行は同値（`CHANGE-084` a-3） |
| ジャンプ攻撃の着地後 +3 | 無し | `CHANGE-084` a-4「ジャンプ攻撃の +3 は保存しない」（着地「後」の硬直であり着地までは不変） |
| 着地の硬直・着地までのフレーム | 無し | `startup`／`active`／`recovery` は NULL（`DES-003` §3.3「移動 system move の total は直接保持」） |
| ジャンプ攻撃の発生 | 各ジャンプ攻撃の行の `startup`（例 `jumping_heavy_kick`） | 行はある。全体 `total` は 46F 等（例 aki） |
| 安全飛びの定数（followup の C） | 無し | `grep -rniE "safe_?jump|安全飛び|セーフジャンプ"` を `internal/` `web/src/` `migrations/` に対して実行し 0 件 |

`characters.custom_states` の実データの形（使い捨て DB の SELECT。17/31 キャラが非 NULL・14 キャラが NULL）:

```json
// ryu
{"states":[{"code":"denjin_charge","name_ja":"電刃錬気","name_en":"Denjin Charge","subject":"self","type":"flag","value_definition":{"kind":"boolean"},"scope":"persistent"}]}
// aki
{"states":[{"code":"poisoned","name_ja":"毒状態","name_en":"Poisoned","subject":"opponent","scope":"persistent","type":"flag","value_definition":{"kind":"boolean"}}]}
// lily
{"states":[{"code":"windclad","name_ja":"風纏い","name_en":"Windclad","subject":"self","scope":"persistent","type":"stock","value_definition":{"kind":"integer","min":0,"max":3},"show_delta":true}]}
// dhalsim（抜粋）
{"states":[{"code":"yoga_arch_is_set",...,"type":"level","value_definition":{"kind":"integer","min":0,"max":4,"single_value":true,"options":[{"value":0,"label_ja":"なし",...}, ...]}}, ...]}
```

- トップレベルのキーは全 17 キャラで `states` の 1 つだけ。各要素のキーの和集合＝`code`／`name_ja`／`name_en`／`subject`（`self`／`opponent`）／`scope`（`persistent`／`conditional`）／`activation`（`{"trigger":"sa2_active"}`）／`type`（`flag`／`stock`／`level`）／`value_definition`／`show_delta`。
- NULL のキャラ＝akuma ／ alex ／ cammy ／ chun_li ／ dee_jay ／ ed ／ elena ／ ken ／ luke ／ manon ／ marisa ／ sagat ／ terry ／ zangief。
- アプリの中で読んでいる箇所: Go＝`internal/repository/character/repository.go:12,68`（一覧で素通しの JSON 文字列）・`internal/model/character.go:15`（`json:"customStates"`）。フロント＝`web/src/features/combo/customStates.ts`（`states[]` の解析）と、それを使うコンボエディタ・比較表・詳細ヘッダ・エクスポート・仮想コントローラ等（`grep -rln "customStates\|custom_states"` で Go 5・TS 15 ファイル）。**セットプレイ提案・確定反撃の Go のサービスは読んでいない。**

#### D-3 `M19-safejump-constant` が待っていた backfill の今

- 別の列（`characters.jump_*` 等）は無い。`characters` の列＝`id`／`game_id`／`code`／`name_ja`／`name_en`／`custom_states`。`moves` にもジャンプ専用の列は無い（`PRAGMA table_info`）。
- `CHANGE-084` の方式は「新列を作らず `moves.total` へ backfill」であり、当時の投入範囲は 10 キャラ × 5 code＝50 行（`DES-003` §3.3）。**今の seed では 31 キャラ × 5 code（`dash_forward`／`dash_back`／`jump_neutral`／`jump_forward`／`jump_back`）＝155 行すべて `total` が非 NULL**（使い捨て DB の SELECT）。

---

### E. データの型の件数（D ／ E ／ F ／ G ／ I）

#### E-1（D）最速で出しても地上の相手に当たらない空中技

- 列＝`moves.fastest_unreachable`（`INTEGER NOT NULL DEFAULT 0`・`CHANGE-091`）。意味は「単独で最速入力しても地上の相手に当てられない＝スカラー S の当てる技にできない」（`DES-003:359`）。自動の当てる技の列挙でだけ除外する（`service.go:651-653`）。**繋ぎの側では見ない。明示指定でも見ない**（`:626-633`）。
- `is_aerial` は「空中技か」ではなく「ラッシュ版を作るか」の軸（`service.go:647-650`・`D-222`）。提案では使っていない。
- 実データの件数（使い捨て DB・3057 行）:

| `is_aerial` | `fastest_unreachable` | 行数 |
|---|---|---|
| 0 | 0 | 2778 |
| 0 | 1 | 52 |
| 1 | 0 | 18 |
| 1 | 1 | 209 |

  `fastest_unreachable=1` の 261 行の内訳＝normal 195 ／ special 48 ／ unique 14 ／ super_art 2 ／ target_combo 2。31 キャラすべてに在る。
- followup `M19-air-only-exclusion` が名指ししたケン `aerial_tatsumaki_senpu_kyaku` は `fastest_unreachable=0` のままだが、`move_derivations` に親 `jump_forward` を持ち `startup_basis='standalone'` のため「単独で出せない技」の述語（`isSoloUnavailable`）で当てる技から外れている。同じ形＝ryu `aerial_tatsumaki_senpu_kyaku`（OD は `fastest_unreachable=1`）・luke `aerial_flash_knuckle*` 3 行。
- 全種別を ON にしたとき当てる技に入る「空中系」の行（複製の計測 `TestM47ProbeAirTargets`。code に `aerial`/`air`/`jump` を含むか `is_aerial=1`）＝39 行。うち `is_aerial=1` かつ `through` の特殊技（例 aki `gong_fu`・kimberly `elbow_drop`・dhalsim `drill_kick`）と、`through` の空中必殺技（例 chun_li `aerial_hundred_lightning_kicks_*` 4 行・c_viper `aerial_burning_kick_*`／`high_jump_*_aerial_burning_kick` 8 行・blanka `aerial_rolling_attack_*` 8 行）。**投げの `air_throw`（juri・mai）は `fastest_unreachable=0` で、「投げ」を ON にすると当てる技に入る。**

#### E-2（E）空振りで硬直が延びる技の登録の仕方

- `DES-003` §3.3（`docs/design/03-data-model.md:433,435`）＝「公式『備考』の『空振り時硬直 N フレーム増加』等は、取込側で式に算入しない。利用者が備考を読んで FR703 で手動微修正する」。これは**取込（FR701）の算術の規定**であり、「登録値が空振り時の値でない」とは書いていない。
- 開発者の説明「空振り時の延びた硬直で `moves` を登録している」の裏付け＝`docs/seed-data/input-notes.md:217`「なお立ち中P(+2)・マグナバンカー(+3)・トニトルス(単発)(+2) は公式備考どおり空振り値を入れている」「マグナバンカー(ホールド)は公式備考に『空振り時硬直6F増加』とあるが、実測では増加しない(硬直24・全体45 が正しい)」。`input-notes.md:213` にも「トニトルス(単発)の硬直は公式備考の『空振り時+2F』を足した値」。
- 例 3 件（使い捨て DB の SELECT。`total = startup + active − 1 + recovery` と一致）:

| 技 | startup | active | recovery | total | 記録 |
|---|---|---|---|---|---|
| marisa `standing_medium_punch` | 7 | 4 | 17 | 27 | 空振り値を入れた（+2） |
| marisa `magna_bunker` | 8 | 2 | 24 | 33 | 空振り値を入れた（+3） |
| marisa `tonitrus_1hit` | 23 | 3 | 25 | 50 | 空振り値を入れた（+2） |
| （参考）marisa `magna_bunker_holding` | 20 | 2 | 24 | 45 | 公式の備考の増加は実測で起きない |

- 食い違いの有無: `DES-003` の注記は取込の規定、登録値は手入力で空振り値。**文面同士の矛盾は 0 件。** ただし `DES-003` §3.3 には「seed の登録値は空振り時の値である」という記述も無い（`grep -n "空振り" docs/design/03-data-model.md` のヒットは 433・435 行の 2 件だけ）。
- 公式の値（dist）そのものと突き合わせて、延びた硬直が何行に入っているかの全数は**確認不能**（公式データはリポジトリに無い。CSV の `notes`／`notes_tool` にも「空振り時硬直」の文言は 0 件）。

#### E-3（F）成立条件の保存先と数え方

- 今の保存先＝`combo_setup_results`（`CHANGE-096`・`M19-07`）。列＝`combo_id`／`setup_id`／`tech_type`（`neutral_tech`／`back_tech`）／`in_corner`（BOOLEAN）／`result`（`ok`／`ng`）／`note`。主キー `(combo_id, setup_id, tech_type, in_corner)`・`combo_setups` への複合外部キー（CASCADE）。⇒ 成立条件は**コンボとセットプレイの組（`combo_setups`）に帰属する構造化された形で既に在る**。
- ほかの候補＝`setups.description`（自由記述）・`combo_oki_options`（コンボ単位の起き攻めの可否。セットプレイに紐づかない）。提案の「採用」は `description: null` で保存する（`SetplaySuggestionSection.tsx:489`）。
- 利用者のデータで条件が入っている行を数える方法（**開発者の実 DB は開いていない。数え方だけ**）:

```sql
-- 条件の行の数・条件を持つ組の数・結果別
SELECT COUNT(*) FROM combo_setup_results;
SELECT COUNT(*) FROM (SELECT DISTINCT combo_id, setup_id FROM combo_setup_results);
SELECT tech_type, in_corner, result, COUNT(*) FROM combo_setup_results GROUP BY 1,2,3;
-- 紐付け全体に対して条件を持たない組
SELECT COUNT(*) FROM combo_setups cs
 WHERE NOT EXISTS (SELECT 1 FROM combo_setup_results r WHERE r.combo_id = cs.combo_id AND r.setup_id = cs.setup_id);
-- 自由記述に条件らしい文を持つセットプレイ（参考）
SELECT COUNT(*) FROM setups WHERE deleted_at IS NULL AND description IS NOT NULL AND description <> '';
```

#### E-4（G）弱攻撃の連打キャンセル（全数）

(1) 連打キャンセルの表し方（全 31 キャラ）:

- チェーングループ員＝`chain_cancel_total` が非 NULL の行（`DES-003:358`「非 NULL であること自体がグループ員であることを兼ねる」）。**31/31 キャラにグループ員が在る**（2〜6 行）。
- **型 A（連打版が別の技の行として在る）＝2 キャラ**:
  - dhalsim＝`crouching_light_punch_rapid`（単独で出せない員）。グループ＝`standing_light_punch`／`crouching_light_punch`／`agile_kick`／`crouching_light_punch_rapid`（`agile_kick` は `unique`・コマンド `dl plus k_l`）。
  - zangief＝`standing_light_punch_rapid`／`crouching_light_punch_rapid`／`crouching_light_kick_rapid`。グループ＝通常の 3 行＋連打版 3 行。
- **型 B（連打版の行が無い）＝29 キャラ**: aki ／ akuma ／ alex ／ blanka ／ c_viper ／ cammy ／ chun_li ／ dee_jay ／ e_honda ／ ed ／ elena ／ guile ／ ingrid ／ jamie ／ jp ／ juri ／ ken ／ kimberly ／ lily ／ luke ／ m_bison ／ mai ／ manon ／ marisa ／ rashid ／ ryu ／ sagat ／ terry ／ yasmine。各キャラのグループ員と `total`/`chain_cancel_total` は付録 D。

(2) 繋ぎの単位としての扱い: **連打キャンセルは合成の繋ぎ単位として 1 つの単位になる**（`buildFillerUnits`・`service.go:488-590`）。単位の費用＝Σ(末端以外の `chain_cancel_total`) ＋ 末端の `total`。単位の名前は code を `>` で連ねたもの。先頭には単独で出せる員だけを置き、2 番目以降は「単独で出せない員があればその集合（型 A）／無ければ全員（型 B）」。**同時に、グループ員は単発の繋ぎとしても残る**（`service.go:506-512` のコメント「合成単位を追加するが、チェーングループ員を単発として複数含む解を除去しない」）。

(3)(4) 全キャラ × KA {20, 30, 40, 60} の件数（複製の計測 `TestM47ProbeChain`・重ねる・既定の種別。総数は API の `totalFound` と一致）:

- 「繋ぎ↔繋ぎで隣接」＝隣り合う 2 つの繋ぎ単位で、前の単位の最後と次の単位の最初がどちらもグループ員（表示順＝エンジンの正準順＝単位の全体フレームの昇順）。
- 「繋ぎ↔当てる技で隣接」＝最後の繋ぎ単位の最後の員と当てる技がどちらもグループ員。
- 「連打キャンセルの単位を含む」＝長さ 2 以上の合成単位を 1 つ以上含む提案。開発者の G の要件（「弱攻撃の連打キャンセルで空振ってフレームを消費した場合の提案だけ」）に当たる数の目安。
- 「重複レシピ」＝技の code の並び（当てる技を含む）が同じで S が違う提案の組。

| キャラ | 型 | KA | 提案の総数 | (3) 繋ぎ↔繋ぎで隣接 | (3') 繋ぎ↔当てる技で隣接 | 連打キャンセルの単位を含む | (4) 重複レシピ（組） | (4) 重複の行数 |
|---|---|---|---|---|---|---|---|---|
| aki | B | 20 | 15 | 0 | 3 | 0 | 0 | 0 |
| aki | B | 30 | 99 | 6 | 12 | 40 | 0 | 0 |
| aki | B | 40 | 337 | 58 | 41 | 193 | 5 | 10 |
| aki | B | 60 | 6021 | 2176 | 901 | 4478 | 408 | 854 |
| akuma | B | 20 | 20 | 0 | 3 | 0 | 0 | 0 |
| akuma | B | 30 | 116 | 6 | 14 | 40 | 0 | 0 |
| akuma | B | 40 | 457 | 63 | 45 | 199 | 16 | 32 |
| akuma | B | 60 | 7508 | 2264 | 811 | 5069 | 609 | 1292 |
| alex | B | 20 | 8 | 0 | 4 | 0 | 0 | 0 |
| alex | B | 30 | 47 | 0 | 11 | 13 | 0 | 0 |
| alex | B | 40 | 126 | 21 | 19 | 37 | 3 | 6 |
| alex | B | 60 | 2033 | 654 | 225 | 1224 | 76 | 157 |
| blanka | B | 20 | 21 | 0 | 6 | 0 | 0 | 0 |
| blanka | B | 30 | 85 | 0 | 23 | 24 | 0 | 0 |
| blanka | B | 40 | 383 | 42 | 60 | 136 | 14 | 28 |
| blanka | B | 60 | 5889 | 1499 | 728 | 3542 | 270 | 542 |
| c_viper | B | 20 | 11 | 0 | 3 | 0 | 0 | 0 |
| c_viper | B | 30 | 90 | 0 | 12 | 33 | 0 | 0 |
| c_viper | B | 40 | 294 | 30 | 43 | 116 | 6 | 12 |
| c_viper | B | 60 | 5249 | 1433 | 918 | 3521 | 215 | 461 |
| cammy | B | 20 | 19 | 0 | 1 | 0 | 0 | 0 |
| cammy | B | 30 | 124 | 19 | 14 | 61 | 3 | 6 |
| cammy | B | 40 | 459 | 114 | 65 | 305 | 12 | 24 |
| cammy | B | 60 | 7853 | 3223 | 1281 | 5991 | 56 | 112 |
| chun_li | B | 20 | 28 | 0 | 2 | 0 | 0 | 0 |
| chun_li | B | 30 | 165 | 15 | 14 | 59 | 2 | 4 |
| chun_li | B | 40 | 597 | 110 | 63 | 286 | 33 | 66 |
| chun_li | B | 60 | 9932 | 3392 | 1216 | 6944 | 1023 | 2317 |
| dee_jay | B | 20 | 19 | 0 | 6 | 0 | 0 | 0 |
| dee_jay | B | 30 | 85 | 5 | 14 | 33 | 1 | 2 |
| dee_jay | B | 40 | 300 | 51 | 50 | 141 | 9 | 18 |
| dee_jay | B | 60 | 4640 | 1445 | 785 | 3193 | 307 | 649 |
| dhalsim | A | 20 | 17 | 0 | 6 | 0 | 0 | 0 |
| dhalsim | A | 30 | 55 | 0 | 7 | 10 | 0 | 0 |
| dhalsim | A | 40 | 188 | 33 | 9 | 27 | 0 | 0 |
| dhalsim | A | 60 | 1806 | 357 | 34 | 405 | 0 | 0 |
| e_honda | B | 20 | 11 | 0 | 4 | 0 | 0 | 0 |
| e_honda | B | 30 | 48 | 0 | 6 | 11 | 0 | 0 |
| e_honda | B | 40 | 198 | 19 | 8 | 30 | 2 | 4 |
| e_honda | B | 60 | 1838 | 352 | 66 | 790 | 32 | 64 |
| ed | B | 20 | 7 | 0 | 2 | 0 | 0 | 0 |
| ed | B | 30 | 42 | 3 | 6 | 12 | 0 | 0 |
| ed | B | 40 | 185 | 16 | 10 | 44 | 2 | 4 |
| ed | B | 60 | 1749 | 348 | 128 | 791 | 43 | 86 |
| elena | B | 20 | 15 | 0 | 3 | 0 | 0 | 0 |
| elena | B | 30 | 54 | 0 | 6 | 14 | 0 | 0 |
| elena | B | 40 | 176 | 13 | 9 | 37 | 3 | 6 |
| elena | B | 60 | 1794 | 313 | 74 | 656 | 44 | 95 |
| guile | B | 20 | 36 | 0 | 2 | 0 | 0 | 0 |
| guile | B | 30 | 186 | 0 | 16 | 31 | 0 | 0 |
| guile | B | 40 | 851 | 63 | 60 | 266 | 19 | 38 |
| guile | B | 60 | 13260 | 3056 | 996 | 7323 | 1058 | 2295 |
| ingrid | B | 20 | 37 | 0 | 3 | 0 | 0 | 0 |
| ingrid | B | 30 | 195 | 6 | 30 | 33 | 0 | 0 |
| ingrid | B | 40 | 648 | 49 | 74 | 231 | 9 | 18 |
| ingrid | B | 60 | 11440 | 2802 | 1060 | 6117 | 794 | 1685 |
| jamie | B | 20 | 26 | 0 | 2 | 0 | 0 | 0 |
| jamie | B | 30 | 101 | 0 | 8 | 8 | 0 | 0 |
| jamie | B | 40 | 467 | 32 | 34 | 96 | 8 | 16 |
| jamie | B | 60 | 6274 | 1051 | 563 | 2722 | 160 | 328 |
| jp | B | 20 | 18 | 0 | 2 | 0 | 0 | 0 |
| jp | B | 30 | 85 | 0 | 0 | 10 | 0 | 0 |
| jp | B | 40 | 323 | 34 | 9 | 68 | 13 | 26 |
| jp | B | 60 | 3582 | 618 | 262 | 1597 | 246 | 540 |
| juri | B | 20 | 37 | 0 | 7 | 0 | 0 | 0 |
| juri | B | 30 | 151 | 0 | 18 | 42 | 0 | 0 |
| juri | B | 40 | 550 | 52 | 77 | 185 | 19 | 38 |
| juri | B | 60 | 8250 | 2302 | 1035 | 4686 | 605 | 1253 |
| ken | B | 20 | 17 | 0 | 3 | 0 | 0 | 0 |
| ken | B | 30 | 91 | 7 | 16 | 34 | 0 | 0 |
| ken | B | 40 | 316 | 47 | 49 | 147 | 9 | 18 |
| ken | B | 60 | 4509 | 1406 | 581 | 2985 | 230 | 501 |
| kimberly | B | 20 | 16 | 0 | 2 | 0 | 0 | 0 |
| kimberly | B | 30 | 113 | 6 | 7 | 50 | 0 | 0 |
| kimberly | B | 40 | 377 | 75 | 47 | 209 | 6 | 12 |
| kimberly | B | 60 | 7237 | 3036 | 1636 | 5614 | 486 | 1015 |
| lily | B | 20 | 10 | 0 | 9 | 0 | 0 | 0 |
| lily | B | 30 | 59 | 0 | 25 | 26 | 0 | 0 |
| lily | B | 40 | 216 | 38 | 55 | 110 | 7 | 14 |
| lily | B | 60 | 4041 | 1724 | 943 | 3259 | 90 | 182 |
| luke | B | 20 | 7 | 0 | 1 | 0 | 0 | 0 |
| luke | B | 30 | 39 | 0 | 1 | 3 | 0 | 0 |
| luke | B | 40 | 145 | 14 | 3 | 23 | 3 | 6 |
| luke | B | 60 | 1329 | 191 | 44 | 408 | 18 | 37 |
| m_bison | B | 20 | 14 | 0 | 6 | 0 | 0 | 0 |
| m_bison | B | 30 | 49 | 0 | 11 | 17 | 0 | 0 |
| m_bison | B | 40 | 153 | 17 | 17 | 53 | 1 | 2 |
| m_bison | B | 60 | 2032 | 522 | 235 | 1267 | 62 | 124 |
| mai | B | 20 | 22 | 0 | 3 | 0 | 0 | 0 |
| mai | B | 30 | 114 | 12 | 18 | 40 | 0 | 0 |
| mai | B | 40 | 455 | 87 | 79 | 242 | 21 | 42 |
| mai | B | 60 | 7613 | 2627 | 1267 | 5317 | 701 | 1570 |
| manon | B | 20 | 8 | 0 | 6 | 0 | 0 | 0 |
| manon | B | 30 | 45 | 0 | 6 | 8 | 0 | 0 |
| manon | B | 40 | 182 | 18 | 12 | 54 | 1 | 2 |
| manon | B | 60 | 1878 | 377 | 225 | 1009 | 24 | 48 |
| marisa | B | 20 | 7 | 0 | 1 | 0 | 0 | 0 |
| marisa | B | 30 | 30 | 0 | 1 | 1 | 0 | 0 |
| marisa | B | 40 | 92 | 8 | 1 | 17 | 2 | 4 |
| marisa | B | 60 | 871 | 86 | 31 | 204 | 3 | 6 |
| rashid | B | 20 | 24 | 0 | 6 | 0 | 0 | 0 |
| rashid | B | 30 | 115 | 0 | 19 | 44 | 0 | 0 |
| rashid | B | 40 | 396 | 16 | 59 | 168 | 9 | 18 |
| rashid | B | 60 | 5957 | 1225 | 815 | 3675 | 263 | 597 |
| ryu | B | 20 | 19 | 0 | 3 | 0 | 0 | 0 |
| ryu | B | 30 | 102 | 6 | 15 | 37 | 0 | 0 |
| ryu | B | 40 | 407 | 59 | 44 | 179 | 16 | 32 |
| ryu | B | 60 | 6169 | 1953 | 696 | 4160 | 390 | 840 |
| sagat | B | 20 | 8 | 0 | 2 | 0 | 0 | 0 |
| sagat | B | 30 | 47 | 0 | 3 | 3 | 0 | 0 |
| sagat | B | 40 | 174 | 19 | 7 | 49 | 3 | 6 |
| sagat | B | 60 | 1754 | 333 | 193 | 827 | 104 | 216 |
| terry | B | 20 | 11 | 0 | 2 | 0 | 0 | 0 |
| terry | B | 30 | 68 | 6 | 15 | 28 | 0 | 0 |
| terry | B | 40 | 280 | 41 | 51 | 131 | 3 | 6 |
| terry | B | 60 | 3735 | 1228 | 583 | 2577 | 160 | 341 |
| yasmine | B | 20 | 17 | 0 | 6 | 0 | 0 | 0 |
| yasmine | B | 30 | 78 | 0 | 19 | 23 | 0 | 0 |
| yasmine | B | 40 | 303 | 27 | 49 | 98 | 11 | 22 |
| yasmine | B | 60 | 3984 | 1090 | 563 | 2381 | 308 | 680 |
| zangief | A | 20 | 2 | 0 | 2 | 0 | 0 | 0 |
| zangief | A | 30 | 34 | 0 | 6 | 8 | 0 | 0 |
| zangief | A | 40 | 177 | 16 | 17 | 58 | 0 | 0 |
| zangief | A | 60 | 1880 | 439 | 229 | 1110 | 0 | 0 |

型別の合計（KA 60）:

- 型 A（dhalsim・zangief）: 総数 3686 ／ 繋ぎ↔繋ぎで隣接 796 ／ 繋ぎ↔当てる技で隣接 263 ／ 重複 0 組。
- 型 B（29 キャラ）: 総数は付録の表の合計、重複は全 29 キャラで 1 組以上（marisa 3 組〜guile 1058 組）。

#### E-5（I）相手の状態が前提の技（全数）

見つけ方（2 つを併用）:

1. `character_data/*.csv` の `condition_ja`／`condition_en`／`notes`／`notes_tool` を「空中の相手」「相手が空中」「相手の」「相手が」「対空」「opponent」「airborne」で検索（`python3` で全 31 ファイルを走査）。
2. 同じ列を「空中」かつ「ターゲットコンボ」で検索（空中のターゲットコンボの記述を拾う）。

`condition_ja` の非空は全体で 2 値（「（体力25%以下で）」「（ジャンプ中に）」）だけで、相手の状態を書いた行は 0。

結果:

| キャラ | 技 | category | `is_derived` | `fastest_unreachable` | startup/active | 記録（逐語） | 当てる技から外れる理由（実装） |
|---|---|---|---|---|---|---|---|
| ingrid | `satelite_leap` | target_combo | 1 | 0 | NULL/NULL | （notes なし。followup・`M19-DESIGN-07` §9-7 が「相手が空中にいるときだけ出せる」と記録） | ① `target_combo` は種別キーが空（`moveTargetType` が `""`）で自動列挙の対象外 ② startup/active が NULL（明示指定でも外れる） |
| alex | `aerial_knee_smash_light` | special | 0 | 1 | 6/8 | 「地上から出す技だが、空中の相手にのみヒット」 | `fastest_unreachable=1`（自動列挙のみ。明示指定では外れない） |
| alex | `aerial_knee_smash_medium` | special | 0 | 1 | 8/9 | 同上 | 同上 |
| ed | `psycho_flicker_heavy` | special | 0 | 1 | 17/8 | 「地上から出す技だが、空中の相手にのみヒット。fastest_unreachable についてはtrueかfalseか迷っている」 | 同上 |
| ed | `psycho_flicker_holding_heavy` | special | 0 | 1 | 35/10 | 同上 | 同上 |

⇒ `target_combo` 以外で同じ型の技＝**4 行（alex 2・ed 2）**。いずれも `fastest_unreachable=1` で表されており、専用の印は無い。alex の `aerial_knee_smash_heavy`／`_od` は同じ系統だが記録に「空中の相手にのみ」は無く、`fastest_unreachable=0` で、全種別 ON で当てる技に入る（E-1）。

空中のターゲットコンボ（相手の状態か自分が空中かは記録からは判別できない＝**不明**）: chun_li `soaring_eagle_punches` ／ dee_jay `party_in_the_air` ／ elena `soaring_raid` ／ elena `raptor_range` ／ marisa `volare_combo`（`input-notes.md:220`「イングリッドのサテライトリープと同じ扱いの空中ターゲットコンボ」）。いずれも `target_combo`・startup/active が NULL で、`satelite_leap` と同じ ①② で外れる。

---

## 3. 想定外の発見（事実）

1. **`maxChainUnits`（2000）の到達は `truncated` に出ない。** KA 80 で 20/31 キャラが到達する（B-2）。その場合、画面の「候補が多すぎるため一部のみ計算しています」は、`engineSafetyCap` に届いたときだけ出る。
2. **`engineSafetyCap` は KA 80 で既定の条件でも発火する**（37/62）。`service.go:28-37` のコメント「実データでは発火しない」は KA 60 までの実測に基づいている。
3. **中断した要求は 500 として記録される**（B-3）。
4. **繋ぎに `drive_parry`（45F）・後ろステップ・後ろジャンプ・垂直ジャンプ・投げの空振り・SA の発動が入る**（C-2・D-1）。
5. **`n_max` 欄の `placeholder="—"` は見えない**（A-1）。
6. **G の定義のコメントが 2 ファイルで実装と違う**（A-2）。
7. **ダルシムのチェーングループに `agile_kick`（弱攻撃ではない特殊技）が入っている**（E-4）。開発者の G の要件の語「弱攻撃の連打キャンセル」とグループ員の範囲が一致しない行がある。
8. **成立条件は `combo_setup_results` として構造化済み**（E-3）。followup `setplay-condition-structuring` の「非構造版を先行」の記述より後の状態。
9. **`air_throw`（juri・mai）は `fastest_unreachable=0`**（E-1）。

---

## 4. 後続スコープへの含意と推奨（複数案の併記・決定しない）

| 項目 | 効く実装サブ（`M47-overview` §3 の案） | 推奨（案の併記） |
|---|---|---|
| A-1・A-2 | 画面の分かりやすさ（A1） | 案 1＝項目名の言い換え＋1 行の説明（N は 1 始まり・1＝出始め）／ 案 2＝欄を「〜フレーム目から〜フレーム目」の範囲表記にする ／ 案 3＝`n_max` の既定を空欄表示にし「空欄＝上限なし」を示す。**コメントの G の食い違い（dto.go・types.ts）の扱い**は別途 |
| A-4 | 画面（H） | 案 1＝4 欄へ `NO_SPINNER` を当てる ／ 案 2＝矢印キーの扱いも同時に決める |
| B-1・B-2 | 画面＋API（A2・A3） | 案 1＝KA で事前の警告を出す（計測では KA 60 までは 0.2 秒未満・KA 80 から 1 秒超）／ 案 2＝計算の前に在る値（当てる技の数・単位の数）で警告する ／ 案 3＝`maxChainUnits` の到達も `truncated` に含める |
| B-3 | 画面＋API（A2） | 案 1＝`Suggest` とループへ context を渡す＋`queryFn` へ `signal` を渡す＋取り消しボタン ／ 案 2＝時間の上限を足す ／ 案 3＝取り消された要求を 500 で記録しない扱い |
| C-1・C-2 | 画面・データ（B） | 案 1＝結果の行を `dash_forward`／`jump_forward`／`rush_*` の有無で絞る（データの変更不要）／ 案 2＝`modifiers.type` の生ラッシュ・キャンセルラッシュを繋ぎに足す（エンジンに移動の単位を足す） |
| D-1 | 新しい提案の形（A4・A5） | 案 1＝ダミーの当てる技で既存の `Suggest` を呼ぶ（エンジン無改修）／ 案 2＝繋ぎだけの列挙を別関数にする。**繋ぎの合計＝画面の有利フレームの減り方かは実機の確認が要る** |
| D-2・D-3 | 新しい提案の形（A5・C） | 案 1＝`jump_forward.total` をそのまま使う（スキーマ変更なし）／ 案 2＝`custom_states` に定数を足す（今の `states` 配列の外のキーになる）／ 案 3＝`characters` か `moves` に列を足す（スキーマ変更・開発者の承認） |
| E-1 | データと構造（D） | 案 1＝`fastest_unreachable` の記入の見直し（`air_throw` 等）／ 案 2＝繋ぎ・明示指定でも `fastest_unreachable` を見る |
| E-2 | 閉じる（E） | 案 1＝閉じる ／ 案 2＝`DES-003` §3.3 に「seed の登録値は空振り時の値」を書き足す（設計卓） |
| E-3 | データと構造（F） | 案 1＝`combo_setup_results` を提案の絞り込みに使う ／ 案 2＝followup の行を現状に合わせて閉じる |
| E-4 | データと構造（G） | 案 1＝型 B は同じレシピを費用の小さい方へまとめる ／ 案 2＝「連打キャンセルの単位を含む提案だけ」を出す絞り込み（開発者の要件の文面に近い）／ 案 3＝グループ員を単発の繋ぎから外す（型 A・B とも隣接が消える見込みだが、単発 1 回の空振りも消える） |
| E-5 | 射程外（I） | 案 1＝記録だけで閉じる（`target_combo` 外の 4 行は `fastest_unreachable` で外れている）／ 案 2＝明示指定の経路だけ注意書きを出す |

---

## 5. `M47` の実装サブの射程を決めるための要決定事項

1. A1 の説明文で N を「1 始まり（1＝持続の出始めが起き上がりに重なる）」と書くか。並び順「持続が深い順」（N 降順）の名前と既定を変えるか。
2. `n_max` の「0＝上限なし」を画面でどう示すか（今は `0` が表示され、placeholder は見えない）。
3. A3 の警告を何で出すか（KA のしきい値 ／ 計算の前に在る値 ／ 計算の後の `truncated`）。KA 80 以上の扱い。
4. A2 の中断をサーバまで止めるか（`Suggest` へ context を渡す）、画面の取り消しだけにするか。
5. `maxChainUnits` の到達を `truncated` に含めるか。
6. B の「接近の手」に、`rush_*`（ラッシュから技）を含めるか。生ラッシュ・キャンセルラッシュ（`modifiers`）を提案に足すか。後ろステップ・ドライブパリィ等を繋ぎに残すか。
7. A4 の「残りフレーム」を、繋ぎの全体フレームの合計（`KA − Σtotal`）と同一視してよいか（実機の確認）。
8. A5 の安全飛びの定数を、`jump_forward.total` から作るか、別に持つか（持つならスキーマ変更の承認）。ジャンプ攻撃の選び方の保存先。
9. G の要件の「弱攻撃」の範囲（dhalsim `agile_kick` のようなグループ員を含めるか）。「連打キャンセルの単位を含む提案だけ」を既定にするか、切り替えにするか。
10. 型 B の重複をまとめる規則（費用の小さい方）を先に入れるか。
11. I を記録だけで閉じるか（`target_combo` 外の 4 行は `fastest_unreachable` で表されている）。
12. F は `combo_setup_results` で満たされているとみなすか。
13. `dto.go`・`types.ts` の G のコメントを直すか（実装サブに含めるか）。

---

## 6. read-only の確認

- 本体リポで変更したファイル＝本報告（`docs/progress/M47-RESEARCH-01-report.md`・新規）と `docs/progress/progress-log.md`（索引行の追記）の 2 つだけ（`git status` は §7）。
- 使い捨ての作業領域（DB・バイナリ・計測スクリプト・リポの複製）は、すべてリポ外の scratchpad に置いた。
- 開発者の実 DB は開いていない。E2E は回していない。採番（CHANGE・マイグレ連番）は 0。`followup-backlog.md`・`docs-map.md`・`docs/design/` は変更していない。

```text
$ git status --short
 M docs/progress/progress-log.md
?? docs/progress/M47-RESEARCH-01-report.md
```

---

## 付録 A 計測スクリプト（scratchpad・リポ外）

```python
# meas.py（要旨）
conds = {"meaty_default": "mode=meaty", "meaty_all": "mode=meaty&target_types=" + ALL,
         "gap_default": "mode=gap", "gap_all": "mode=gap&target_types=" + ALL}
for key, cid in combos.items():          # "ryu:40" -> combo id
    t = time.perf_counter()
    with urllib.request.urlopen(f"{B}/api/combos/{cid}/setplay-suggestions?{q}&limit={LIM}", timeout=600) as f:
        r = json.load(f)
    ms = (time.perf_counter() - t) * 1000
    print(ch, ka, cond, round(ms), r["totalFound"], r["truncated"])
```

複製の計測（`<scratchpad>/copy/internal/service/setplay/m47probe_test.go`）は、`collectFillerSingles`・`buildFillerUnits`・`collectTargets`・`meatyBand`・`Suggest` を本体と同じ引数で呼ぶ 4 本のテスト（`TestM47ProbeCounts`／`TestM47ProbeChain`／`TestM47ProbeFillerOnly`／`TestM47ProbeAirTargets`）。実行＝`M47_DB=<scratchpad>/m47/research.db go test ./internal/service/setplay/ -run 'TestM47Probe' -count=1 -v`。

## 付録 B 全キャラ × KA の時間と件数（`limit=200`。セル＝`ms / totalFound`、`T`＝`truncated`）

#### 重ねる（meaty）・既定の種別

| キャラ | KA 5 | KA 10 | KA 20 | KA 30 | KA 40 | KA 60 | KA 80 |
|---|---|---|---|---|---|---|---|
| aki | 5 / 4 | 2 / 4 | 3 / 15 | 6 / 99 | 11 / 337 | 39 / 6021 | 658 / 82545 / T |
| akuma | 3 / 5 | 2 / 5 | 4 / 20 | 7 / 116 | 11 / 457 | 80 / 7508 | 776 / 102107 / T |
| alex | 3 / 3 | 3 / 3 | 3 / 8 | 4 / 47 | 8 / 126 | 22 / 2033 | 182 / 22133 |
| blanka | 3 / 4 | 3 / 7 | 3 / 21 | 8 / 85 | 13 / 383 | 53 / 5889 | 695 / 72647 / T |
| c_viper | 3 / 5 | 2 / 5 | 3 / 11 | 5 / 90 | 11 / 294 | 40 / 5249 | 644 / 69289 / T |
| cammy | 4 / 5 | 2 / 4 | 4 / 19 | 7 / 124 | 12 / 459 | 70 / 7853 | 726 / 84106 / T |
| chun_li | 3 / 5 | 4 / 6 | 4 / 28 | 8 / 165 | 13 / 597 | 63 / 9932 | 1062 / 107715 / T |
| dee_jay | 3 / 5 | 2 / 4 | 3 / 19 | 6 / 85 | 10 / 300 | 37 / 4640 | 687 / 62034 / T |
| dhalsim | 3 / 4 | 2 / 5 | 3 / 17 | 5 / 55 | 14 / 188 | 23 / 1806 | 97 / 14455 |
| e_honda | 3 / 3 | 3 / 9 | 3 / 11 | 4 / 48 | 10 / 198 | 26 / 1838 | 161 / 18106 |
| ed | 3 / 4 | 2 / 4 | 2 / 7 | 4 / 42 | 11 / 185 | 19 / 1749 | 177 / 16626 |
| elena | 4 / 5 | 3 / 4 | 4 / 15 | 4 / 54 | 12 / 176 | 22 / 1794 | 167 / 15254 |
| guile | 3 / 5 | 3 / 15 | 4 / 36 | 11 / 186 | 14 / 851 | 131 / 13260 | 1404 / 136841 / T |
| ingrid | 3 / 4 | 3 / 4 | 4 / 37 | 9 / 195 | 12 / 648 | 74 / 11440 | 1358 / 142698 / T |
| jamie | 3 / 5 | 3 / 11 | 3 / 26 | 8 / 101 | 20 / 467 | 54 / 6274 | 614 / 63814 / T |
| jp | 3 / 5 | 3 / 6 | 5 / 18 | 6 / 85 | 11 / 323 | 36 / 3582 | 337 / 35056 / T |
| juri | 3 / 7 | 3 / 7 | 4 / 37 | 8 / 151 | 16 / 550 | 73 / 8250 | 742 / 87997 / T |
| ken | 3 / 5 | 2 / 2 | 3 / 17 | 5 / 91 | 10 / 316 | 56 / 4509 | 513 / 60540 |
| kimberly | 5 / 6 | 3 / 3 | 4 / 16 | 10 / 113 | 18 / 377 | 74 / 7237 | 707 / 77795 / T |
| lily | 3 / 4 | 3 / 5 | 3 / 10 | 5 / 59 | 13 / 216 | 48 / 4041 | 490 / 55955 / T |
| luke | 4 / 3 | 2 / 6 | 3 / 7 | 5 / 39 | 9 / 145 | 18 / 1329 | 72 / 11041 |
| m_bison | 3 / 3 | 3 / 4 | 2 / 14 | 4 / 49 | 8 / 153 | 31 / 2032 | 233 / 23837 |
| mai | 4 / 5 | 3 / 6 | 4 / 22 | 7 / 114 | 13 / 455 | 77 / 7613 | 887 / 92517 / T |
| manon | 3 / 3 | 3 / 8 | 3 / 8 | 4 / 45 | 8 / 182 | 22 / 1878 | 156 / 20305 |
| marisa | 3 / 3 | 2 / 4 | 3 / 7 | 3 / 30 | 6 / 92 | 13 / 871 | 61 / 7525 |
| rashid | 4 / 5 | 3 / 3 | 6 / 24 | 10 / 115 | 18 / 396 | 69 / 5957 | 798 / 77143 / T |
| ryu | 4 / 5 | 2 / 5 | 5 / 19 | 6 / 102 | 11 / 407 | 72 / 6169 | 789 / 83998 / T |
| sagat | 3 / 3 | 3 / 6 | 3 / 8 | 4 / 47 | 9 / 174 | 20 / 1754 | 131 / 16884 |
| terry | 3 / 5 | 2 / 4 | 2 / 11 | 7 / 68 | 11 / 280 | 41 / 3735 | 488 / 49548 |
| yasmine | 3 / 6 | 2 / 5 | 3 / 17 | 5 / 78 | 11 / 303 | 35 / 3984 | 430 / 46247 / T |
| zangief | 3 / 2 | 2 / 5 | 2 / 2 | 4 / 34 | 11 / 177 | 25 / 1880 | 229 / 21514 |

#### 汚連携（gap）・既定の種別・G 1〜13

| キャラ | KA 5 | KA 10 | KA 20 | KA 30 | KA 40 | KA 60 | KA 80 |
|---|---|---|---|---|---|---|---|
| aki | 2 / 1 | 2 / 8 | 3 / 18 | 6 / 98 | 13 / 464 | 64 / 7794 | 604 / 78596 / T |
| akuma | 2 / 1 | 3 / 7 | 3 / 17 | 6 / 97 | 11 / 444 | 63 / 7051 | 652 / 75554 / T |
| alex | 4 / 1 | 3 / 8 | 3 / 11 | 5 / 59 | 11 / 297 | 28 / 3500 | 324 / 38985 |
| blanka | 2 / 0 | 2 / 6 | 3 / 18 | 6 / 76 | 12 / 388 | 52 / 6127 | 519 / 69521 / T |
| c_viper | 2 / 0 | 2 / 7 | 3 / 14 | 6 / 98 | 11 / 450 | 58 / 7424 | 680 / 73535 / T |
| cammy | 2 / 1 | 3 / 10 | 3 / 21 | 11 / 123 | 20 / 609 | 104 / 11881 | 695 / 87012 / T |
| chun_li | 2 / 1 | 3 / 9 | 3 / 20 | 6 / 114 | 12 / 534 | 77 / 8964 | 798 / 83014 / T |
| dee_jay | 2 / 0 | 2 / 7 | 3 / 12 | 6 / 100 | 12 / 405 | 43 / 6443 | 620 / 68677 / T |
| dhalsim | 3 / 0 | 4 / 6 | 4 / 15 | 7 / 49 | 16 / 233 | 21 / 2032 | 133 / 16080 |
| e_honda | 2 / 1 | 2 / 4 | 3 / 13 | 7 / 61 | 9 / 256 | 30 / 2669 | 240 / 23876 |
| ed | 2 / 0 | 2 / 7 | 3 / 13 | 5 / 72 | 9 / 276 | 32 / 3035 | 250 / 28683 |
| elena | 2 / 0 | 5 / 6 | 3 / 12 | 4 / 54 | 10 / 241 | 24 / 2477 | 215 / 21720 |
| guile | 2 / 0 | 2 / 8 | 4 / 38 | 8 / 150 | 13 / 704 | 105 / 11518 | 966 / 98879 / T |
| ingrid | 3 / 1 | 3 / 7 | 3 / 30 | 7 / 126 | 11 / 601 | 91 / 10430 | 694 / 87625 / T |
| jamie | 2 / 1 | 3 / 6 | 4 / 33 | 10 / 147 | 15 / 637 | 84 / 8952 | 690 / 76938 / T |
| jp | 2 / 1 | 3 / 7 | 3 / 17 | 5 / 67 | 12 / 306 | 34 / 3407 | 269 / 35568 |
| juri | 2 / 0 | 2 / 9 | 3 / 24 | 6 / 116 | 12 / 591 | 69 / 9190 | 685 / 80619 / T |
| ken | 2 / 1 | 2 / 9 | 3 / 15 | 5 / 90 | 17 / 385 | 63 / 5728 | 596 / 64251 / T |
| kimberly | 2 / 0 | 4 / 9 | 5 / 17 | 11 / 121 | 19 / 556 | 78 / 10039 | 742 / 78109 / T |
| lily | 2 / 0 | 2 / 6 | 3 / 13 | 4 / 51 | 11 / 316 | 54 / 5812 | 625 / 67821 / T |
| luke | 2 / 1 | 3 / 7 | 3 / 14 | 6 / 60 | 12 / 229 | 20 / 2170 | 133 / 17325 |
| m_bison | 2 / 2 | 2 / 7 | 2 / 12 | 5 / 62 | 10 / 299 | 36 / 3736 | 447 / 44165 |
| mai | 3 / 0 | 3 / 6 | 3 / 19 | 6 / 95 | 14 / 445 | 64 / 7418 | 581 / 72972 / T |
| manon | 2 / 1 | 2 / 6 | 2 / 11 | 4 / 54 | 14 / 283 | 21 / 3032 | 263 / 33015 |
| marisa | 2 / 1 | 2 / 8 | 3 / 13 | 4 / 49 | 9 / 220 | 17 / 2047 | 158 / 15717 |
| rashid | 3 / 1 | 4 / 8 | 6 / 14 | 9 / 94 | 17 / 421 | 68 / 6842 | 654 / 70023 / T |
| ryu | 3 / 1 | 3 / 8 | 3 / 17 | 9 / 94 | 14 / 412 | 60 / 6457 | 609 / 73945 / T |
| sagat | 2 / 1 | 3 / 6 | 3 / 13 | 5 / 38 | 11 / 195 | 18 / 1887 | 154 / 18096 |
| terry | 2 / 0 | 2 / 7 | 3 / 16 | 8 / 83 | 10 / 339 | 43 / 5075 | 478 / 58593 / T |
| yasmine | 2 / 0 | 2 / 6 | 3 / 15 | 5 / 68 | 11 / 305 | 50 / 4506 | 433 / 51419 / T |
| zangief | 2 / 0 | 2 / 6 | 3 / 15 | 4 / 39 | 12 / 269 | 28 / 2743 | 340 / 33696 |

## 付録 C 制約の告知の本文（ja 逐語・`setplay.limitations.*`）

- frameOnly: 提案はフレーム計算のみで導出しており、間合い・相手キャラの体格・ヒット時の状況は判定していません。必ず実機で確認してください。
- notExhaustive: 提案が出なくても、成立するセットプレイが無いとは限りません。
- outOfScope: 現時点で提案の対象外: 有利フレーム未入力のコンボ／有利フレームがマイナスのコンボ／持続(active)未入力の技／単独で最速入力しても地上の相手に当たらない技／種別フィルタでOFFにしている種別(必殺技(非弾)・投げ・通常技(ラッシュ)・特殊技(ラッシュ))／ダメージ0の技(既定)。前段のヒット・ガードが必要な多段技の2段目以降と、単独では出せない派生技(親から出す前提の技)は、つなぎに単独では使いません。親からの通し値を持つ派生技は、親を前に置いた表記で提案します(前に置いた親はフレームに計上しません)。
- multiHit ／ lingeringProjectile ／ lingeringSetup ／ stateFiller ／ weakChain ／ negativeKnockdown ／ gapDependsOpponent ／ topOnly: `web/src/locales/ja.json` の同キー（weakChain＝「弱攻撃を連続で出す提案は、連打キャンセル（前の弱攻撃の硬直を取り消して次を出す）を前提にフレームを計算しています。ただし同じ弱攻撃が並ぶ提案には、連打キャンセルを使わずに計算したものが混じることがあり、その場合は実機よりフレーム収支が大きく出ます。」）

## 付録 D キャラ別の計算の前に在る値とチェーングループ（複製の計測 `TestM47ProbeCounts`）

| キャラ | 単発の繋ぎ | 当てる技（既定） | 単位 @KA20 | @40 | @60 | @80 | 繋ぎの最小 total | チェーングループ員 `code[t=total/c=chain_cancel_total]` |
|---|---|---|---|---|---|---|---|---|
| aki | 77 | 18 | 79 | 149 | 853 | 2000 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=14/c=9] ／ crouching_light_kick[t=15/c=11] |
| akuma | 104 | 26 | 105 | 154 | 617 | 2000 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=16/c=11] |
| alex | 96 | 28 | 96 | 131 | 349 | 1504 | 14 | standing_light_punch[t=14/c=11] ／ crouching_light_punch[t=15/c=11] ／ crouching_light_kick[t=18/c=13] |
| blanka | 113 | 18 | 113 | 150 | 486 | 2000 | 10 | standing_light_kick[t=14/c=9] ／ crouching_light_punch[t=16/c=11] ／ crouching_light_kick[t=16/c=11] |
| c_viper | 82 | 18 | 82 | 127 | 565 | 2000 | 14 | standing_light_punch[t=14/c=9] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=15/c=11] |
| cammy | 97 | 15 | 101 | 205 | 1173 | 2000 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=13/c=9] ／ crouching_light_kick[t=14/c=10] |
| chun_li | 84 | 22 | 86 | 141 | 657 | 2000 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=13/c=10] ／ crouching_light_kick[t=15/c=11] |
| dee_jay | 68 | 15 | 69 | 112 | 491 | 2000 | 12 | standing_light_punch[t=12/c=9] ／ crouching_light_punch[t=15/c=11] ／ crouching_light_kick[t=16/c=11] |
| dhalsim | 102 | 24 | 102 | 108 | 114 | 120 | 14 | standing_light_punch[t=14/c=12] ／ crouching_light_punch[t=16/c=11] ／ agile_kick[t=17/c=11] ／ crouching_light_punch_rapid[t=15/c=10] |
| e_honda | 82 | 15 | 82 | 95 | 164 | 497 | 14 | crouching_light_punch[t=16/c=10] ／ crouching_light_kick[t=15/c=9] |
| ed | 74 | 21 | 75 | 93 | 171 | 517 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=16/c=10] |
| elena | 76 | 16 | 76 | 88 | 135 | 299 | 14 | crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=15/c=12] |
| guile | 84 | 28 | 84 | 128 | 497 | 2000 | 6 | standing_light_punch[t=14/c=10] ／ crouching_light_punch[t=14/c=9] ／ crouching_light_kick[t=18/c=12] |
| ingrid | 78 | 29 | 79 | 125 | 530 | 2000 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=16/c=12] |
| jamie | 114 | 16 | 114 | 142 | 282 | 1302 | 6 | standing_light_kick[t=17/c=13] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=17/c=13] |
| jp | 76 | 26 | 76 | 106 | 193 | 1164 | 13 | standing_light_punch[t=18/c=13] ／ crouching_light_punch[t=16/c=12] ／ crouching_light_kick[t=17/c=12] |
| juri | 75 | 18 | 75 | 111 | 408 | 2000 | 7 | standing_light_punch[t=14/c=10] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=15/c=13] |
| ken | 77 | 18 | 78 | 123 | 479 | 2000 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=17/c=13] |
| kimberly | 87 | 22 | 89 | 189 | 1153 | 2000 | 13 | standing_light_punch[t=14/c=10] ／ crouching_light_punch[t=13/c=9] ／ crouching_light_kick[t=14/c=9] |
| lily | 81 | 15 | 81 | 161 | 1217 | 2000 | 14 | standing_light_punch[t=15/c=11] ／ standing_light_kick[t=14/c=10] ／ crouching_light_punch[t=16/c=12] ／ crouching_light_kick[t=18/c=12] |
| luke | 78 | 21 | 78 | 89 | 122 | 230 | 15 | crouching_light_punch[t=15/c=10] ／ crouching_light_kick[t=18/c=13] |
| m_bison | 78 | 15 | 78 | 114 | 417 | 2000 | 15 | standing_light_punch[t=17/c=11] ／ crouching_light_punch[t=15/c=10] ／ crouching_light_kick[t=16/c=12] |
| mai | 97 | 22 | 99 | 154 | 670 | 2000 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=13/c=10] ／ crouching_light_kick[t=15/c=11] |
| manon | 73 | 15 | 73 | 105 | 273 | 1355 | 16 | standing_light_punch[t=16/c=12] ／ crouching_light_punch[t=16/c=10] ／ crouching_light_kick[t=19/c=13] |
| marisa | 103 | 23 | 103 | 111 | 131 | 221 | 15 | crouching_light_punch[t=15/c=12] ／ crouching_light_kick[t=19/c=13] |
| rashid | 97 | 29 | 97 | 133 | 457 | 2000 | 14 | standing_light_punch[t=14/c=10] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=15/c=11] |
| ryu | 84 | 21 | 85 | 131 | 536 | 2000 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=16/c=12] |
| sagat | 72 | 21 | 72 | 93 | 199 | 942 | 15 | standing_light_punch[t=18/c=13] ／ crouching_light_punch[t=15/c=11] ／ crouching_light_kick[t=19/c=14] |
| terry | 68 | 16 | 69 | 114 | 470 | 2000 | 13 | standing_light_punch[t=13/c=9] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=17/c=13] |
| yasmine | 72 | 18 | 72 | 107 | 381 | 2000 | 10 | standing_light_punch[t=15/c=10] ／ crouching_light_punch[t=14/c=10] ／ crouching_light_kick[t=17/c=13] |
| zangief | 81 | 19 | 81 | 115 | 365 | 2000 | 15 | standing_light_punch[t=18/c=15] ／ crouching_light_punch[t=15/c=13] ／ crouching_light_kick[t=18/c=12] ／ standing_light_punch_rapid[t=15/c=12] ／ crouching_light_punch_rapid[t=12/c=10] ／ crouching_light_kick_rapid[t=17/c=11] |

*以上、M47-RESEARCH-01 報告。配置 `docs/progress/M47-RESEARCH-01-report.md`。*
