# M48-06 完了報告：仮想コントローラのボタンでプリセットの表記が出ない技（調査 ＋ 修正）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M48-06-vc-preset-label-missing.md` v1.0.0 |
| 実行 | `/ipf M48-06`（`implement_plan_full`）。Plan Mode で §3.3 の調査の結果を示し、§9.4 を開発者が選んでから実装した |
| 着手基点 | `09a5bf1`（ブランチ `claude/serene-hypatia-y5ytwq`） |
| 実施日 | 2026-09-27 |
| 段 | **段 (ii)**（`web/src/` のテストと `web/e2e/` の spec に触れた。**製品コードは変えていない**） |
| スキーマ ・マイグレ ・seed | **変更なし。消費 0 本** |
| 新規依存 | **なし**（`go.mod`・`web/package.json` の差分は 0） |

---

## 1. 要約

- **3 技（rashid イーグル・スパイク ／ akuma 豪波動拳 ／ chun_li 百裂脚）は、すべて型 B（プリセットの側に表記が無い）である。** 型 A（系統の規則で出さない）ではなかった。numeric ・srk には、3 系統の**どの変種の行も無い**。そのため系統の規則を変えても出ない。
- **3 技の通常変種で行が無い原因**：`preset_aliases` の一意制約 `UNIQUE(preset_id, character_id, alias_text)`（`migrations/000001_init_schema.up.sql` の `ux_preset_aliases_preset_char_alias`）。3 技とも、同じキャラに numeric の表記が同じになる技がある（空中版 ・【強化】版）。**3 技については、被った相手の側にも行が無い**（§3-2）。**★これは全体の一般則ではない**——片方だけ行がある組や、被りで説明できない欠落もある（§3-2 の注・§3-4）。
- **不具合（型 C）・時々出ない（型 D）は無かった。** 3 プリセット（numeric ・srk ・numeric を基にしたカスタム）すべてで、3 回見て（再読み込みを 2 回挟んで）常に出ない。同じ画面の対照（同じキャラの、行が在る系統）は常に出る（§3-1）。
- **全数**：numeric を既定にすると、6 タブの技ボタン 1088 のうち 574 に表記が出ない。そのうち 558 が型 B である（§3-3）。
- **開発者の選択**：規則は変えない。型 B の直し方（一意制約 ・区別の付く表記 ・プリセット編集で行を足す）は、設計伝達レポートで申し送る（§2）。
- **本サブで足したもの**：E2E の再現 spec 1 本（6 テスト）と、単体テスト 4 本。**製品コードの差分は 0**。

## 2. 開発者の選択（Plan の承認の引用）

Plan は 2026-09-27 に示した。§9.4 は AskUserQuestion で聞いた（1 回目は英語で聞いたため、開発者の「正確に判断するため日本語で表示してください」を受けて日本語で聞き直した）。回答（逐語）：

| 問い | 回答（逐語） | 実装 |
|---|---|---|
| 型 A の処遇（§9.4-1） | 「同じ表記の時に出す方法はないですか？今、物理コントローラのコマンド解決と同じ仕組みで動いているからこうなっている？プリセットはコマンドが被っていても表示されて良いと思っている。なおこれはスコープ外の可能性が高いので、今は何も変えずに製造完了時の設計伝達レポートで申し送りにしても良い」 | **規則は変えない**（今のまま）。問いへの答えは §2.1。直し方の候補は設計伝達レポート §4 で申し送る |
| 見たときの既定のプリセット | 「numericとsrkとカスタムプリセット。なおプリセット編集でもこの対象技は必殺技に出てこない」 | 再現は 3 プリセットで行った（§3-1）。プリセット編集で出ない理由も確かめた（§2.1） |
| 撮影の置き場 | 「docs/progress/M48-06-screens/（推奨）」 | そのとおり |

型 B（§9.4-2）は指示書どおり本サブでは直さない。型 C ・D（§9.4-3）は該当が無かった。

### 2.2 開発者の手動確認（2026-09-27）

開発者が自分の環境（開発者の DB）で、案内した手順（確認 1〜5）を行った。**すべて期待どおりで、差し戻しは無かった。** 回答（逐語）：

| 確認 | 内容 | 回答（逐語） |
|---|---|---|
| 1 | numeric で 3 技が 1 段だけ ・対照は表記あり ・再読み込みを 2 回挟んで 3 回見る | 「結果は同じ」 |
| 2 | srk とカスタムプリセットで同じ | 「結果は同じ」 |
| 3 | プリセット編集に 3 技（と被る相手）の行が無い ・対照の行は在る | 「ない」 |
| 4 | 押したときに入る技 ・ステップ一覧 ・上部のレシピ行 | 「強化版含めて押した時に入る技は全て想定通りだった／またこれらはレシピ画面だけでなく詳細画面でプリセットを繰り替えても表示されないも見えた」 |
| 5 | 公式表記では全ボタン 1 段 | 「出ない」 |
| 撮影 | `docs/progress/M48-06-screens/` との照合 | 「撮影結果とも認識相違ない」 |

- **★確認 2 のカスタムプリセットで seed と同じ結果だった。⇒ 開発者の DB でも行は無く、本報告の型 B の判定は開発者の環境でも成り立つ。**
- **★確認 4 の追加の観察（詳細画面）**：コンボ詳細のレシピ（`ComboDetailRecipe`・`GET /api/combos/:id/recipe?preset_id=`）でプリセットを切り替えても、3 技は表記にならない（公式名のまま）。**同じ原因である**——詳細のレシピはサーバの notation の解決（当該プリセット → 基 → official_ja_move → code＝`DES-004` §5.3）を通るため、行が無ければ公式名に落ちる。**⇒ 型 B の影響は、仮想コントローラ ・ステップ一覧 ・上部のレシピ行に加えて、詳細画面のプリセット切り替えにも及ぶ。** 直し方の候補（§2.1）はどれも、この面にも同じく効く。コードは変えていない（この面は指示書 §1.3 の範囲外で、同じ原因の直しはデータの側にある）。

### 2.1 開発者の問いへの答え（Plan で示したもの）

- **物理コントローラのコマンド解決とは別の仕組みである。** 表示側（`useMoveAliasLookup` が moveId → 表記の Map を作る）は、同じ表記を複数の技に出せる。`DES-005` §6.9 も「同じタブに同じ表記が並ぶ系統がある」を既に許している。**欠けているのはデータの行そのもの**である。
- **プリセット編集で出てこない理由**：`PresetAliasEditor` は `preset_aliases` に**在る行だけ**を並べ、技の追加はしない（`DES-004` §6.2）。カスタムプリセットは基のプリセットの行を複製して作るため、**行が無い技は、カスタムでも行が無く、利用者が手で足す経路も無い。** 3 つの既定プリセットで見えなかったことと合っている。
- **同じ表記でも出す方法の候補**（すべてスキーマかデータの変更なので、本サブの範囲外）：
  1. 一意制約を外す（または緩める）。被る行も入れる。**スキーマの変更**である。他から引っ越しの逆引き（`internal/aliasindex`）は、既に「当たりが 1 件のときだけ確定する」規則を持つ。被った表記は曖昧＝未解決として扱われるので、その影響を見極める必要がある。
  2. 制約は残し、被る側に区別の付く表記を与える（`j.214K`・`【強化】214K` 等）。既存の followup `numeric-aerial-vs-crouching-collision`・`seed-alias-collision-change-unfiled` と同じ型である。
  3. プリセット編集で「行の無い技」も並べて、表記を足せるようにする（`DES-004` §6.2 の変更）。

## 3. 調査（指示書 §3.3）

### 3-0 表記を決めている所（§3.3-1）

| 役割 | 識別子 |
|---|---|
| プリセットの取得と、当該 → 基 の解決 | `web/src/features/combo/hooks/useMoveAliasLookup.ts` の `useMoveAliasLookup` |
| 1 技の表記（無い ・空 ・公式名と同じなら null） | `web/src/features/combo/moveLabel.ts` の `resolveMoveLabel`・`toLabel` |
| 系統ボタンの表記（`DES-005` §6.9 の (1)〜(3)） | 同 `resolveFamilyLabel`・`collapseStrengthToken` |
| 表示の部品 | `VirtualController.tsx`（`labelOf` を 5 タブへ配る）／ `DirectSpecPanel.tsx` ／ `SpecialMovePanel.tsx`（`resolveFamilyLabel`）／ `ControllerButton.tsx`（`subLabel`＝2 段目） |
| タブの母集団 | `moveSurfacing.ts` の `surfaceBuckets` ／ `inputResolution.ts` の `deriveSpecialFamilies` |
| テストの足場 | `moveLabel.test.ts` ／ `VirtualController.presetLabels.test.tsx`（`useMoveAliasLookup` の読み込み中 ・失敗をモックする）／ `ComboEditor.test.tsx`・`SetupInputRow.test.tsx`・`SetupRegistrationSection.test.tsx`（`aliasLookup` を直に渡す）／ E2E `m44-04-vc-preset-labels.spec.ts` |

### 3-1 3 技の再現（§3.3-2）

E2E `web/e2e/m48-06-vc-preset-label-missing.spec.ts` で、使い捨てスタック（seed 済み DB）の実画面を見た。

| 既定のプリセット | 3 技の 2 段目 | 対照の 2 段目（同じキャラ ・同じ画面） | 回数 |
|---|---|---|---|
| numeric | **常に出ない**（ボタンの `span` は 1 つ ・読み上げ名は公式名だけ） | スピニング・ミキサー `236P` ／ 豪昇竜拳 `623P` ／ 気功拳 `[4]6P`：**常に出る** | 3 キャラ × 3 回（再読み込みを 2 回挟む） |
| srk | 同上 | 同上 | 同上 |
| numeric を基にしたカスタム | 同上 | 同上 | 同上 |
| official_ja_move | 出ない（§6.9 どおり。対照も出ない） | — | 別名の取得要求は 0 件 |

**⇒ 「時々」ではなく「常に」である。** 撮影は `docs/progress/M48-06-screens/`（プリセット 3 種 × キャラ 3 人の必殺技パネル 9 枚）。**★同じキャラの 3 枚は、プリセットが違ってもバイト単位で同一である**（md5 が 3 種）。このパネルでは srk の表記が numeric と同じで（例 `236LP`）、カスタムは numeric の複製だからである。**⇒ 撮影だけではどのプリセットで撮ったかは区別できない。** プリセットの区別は、ファイル名と E2E のテスト名（`★既定が numeric のとき…` 等）が担う。

### 3-2 3 技の型（§3.3-3）——データと実装で特定した

seed（`migrations/000001〜000009` を使い捨て SQLite へ流したもの）で、組み込み 3 プリセットの `preset_aliases` を引いた。

| 系統（変種の move id） | numeric（id 3） | srk（id 5） | official_ja_move（id 1） |
|---|---|---|---|
| rashid `eagle_spike`（弱 1389 ／ 中 1391 ／ 強 1393 ／ OD 1395） | **4 変種とも行なし** | **4 変種とも行なし** | 公式名の行あり（既定がこれなら別名を取らない） |
| akuma `gou_hadoken`（弱 2044 ／ 中 2045 ／ 強 2046 ／ OD 2047 ・ホールド系 7） | **全変種とも行なし** | **全変種とも行なし** | 同上 |
| chun_li `hundred_lightning_kicks`（弱 2479 ／ 中 2480 ／ 強 2481 ／ OD 2482） | **4 変種とも行なし** | **4 変種とも行なし** | 同上 |

- 実装：`resolveFamilyLabel` は、通常変種の なし ／ 弱 ／ 中 ／ 強 の表記を `lookup(id)` で引く。1 つでも無ければ `alias: null` を返す（規則 (1)）。3 系統は**全部が無い**ので、規則 (1)〜(3) のどれを変えても表記は無い。**⇒ 型 B である。**
- 行が無い原因（データで確かめた）：CSV の `command` から作る numeric の表記が、同じキャラの別の技と同じになる。

| 系統 | numeric の表記（弱） | 被る相手（同キャラ） | 相手の行 |
|---|---|---|---|
| `eagle_spike` | `214LK`（`d dl l plus k_l`） | `buffed_light_eagle_spike`（【強化】版）・`arabian_skyhigh_light`（空中技） | 相手も行なし |
| `gou_hadoken` | `236LP` | `zanku_hadoken_light`（空中技） | 相手も行なし |
| `hundred_lightning_kicks` | `236LK` | `aerial_hundred_lightning_kicks_light`（空中版） | 相手も行なし |

E2E のテスト「原因の裏づけ」が、numeric ・srk ・その複製の 3 つで、3 系統の変種と相手の行が無いこと、対照の行が在ることを API で確かめている。

**★注（レビュー 中-2）＝上の表は 3 技の通常変種についての事実であり、seed 全体の一般則ではない。**
- 被った組のうち**片方だけ行がある**ものがある（レビューが挙げた例＝`mai` の花蝶扇と【焔版】、`blanka` の【ライトニングビースト】版）。**⇒ 「被ったら両側とも落ちる」ではない。**
- `akuma/gou_hadoken_holding_*`（ホールド系）は、今の CSV では何とも被らないのに行が無い。既存 followup `seed-alias-collision-change-unfiled` の (b)（ホールド 2 段階の衝突）が、この欠落を既に扱っている。**⇒ ホールド系は本報告の 3 技の原因（通常変種の被り）とは別の型である。**
- seed 全体の原因の内訳は §3-4 に代理指標で数えた。

### 3-3 全キャラの全数（§3.3-4）

**数え方**：画面と同じ関数を通した（付録 A に全文）。

1. seed の `moves`（3057 行。`nameJa` は official_ja_move の表記＝API と同じ）と `characters.custom_states` を読む。
2. キャラごとに `surfaceBuckets(moves, {}, stateCodes, "combo")` でタブへ分ける。
3. 特殊技 ・ターゲットコンボ ・SA ・未分類 ・キャラ固有状態 の 5 タブは `resolveMoveLabel`、必殺技タブは `deriveSpecialFamilies(inputMoves)` → `resolveFamilyLabel` を通す。
4. lookup は `useMoveAliasLookup` と同じ形にした（当該プリセットの行 ・空文字は無い扱い ・組み込みに基は無い）。

`entries`（段階 2 の解決表）を空で渡すのは、`moveSurfacing.roster.test.ts` 冒頭の実測に拠る（解決表は「面に出る技の集合」を変えない）。

**numeric を既定にしたとき**：

| タブ | ボタン | 出る | 出ない | 内訳：型 B（行なし） | 内訳：公式名と同じ表記 | 内訳：型 A（行はあるのに規則で抑止） |
|---|---|---|---|---|---|---|
| 必殺技（系統） | 369 | 168 | **201** | 193 | 6 | **2** |
| 特殊技 | 193 | 120 | 73 | 68 | 5 | — |
| ターゲットコンボ | 126 | 8 | **118** | 118 | 0 | — |
| SA | 170 | 128 | 42 | 42 | 0 | — |
| 未分類 | 40 | 27 | 13 | 13 | 0 | — |
| キャラ固有状態（§1.3＝件数だけ） | 190 | 63 | 127 | 124 | 3 | — |
| **計** | **1088** | **514** | **574** | **558** | **14** | **2** |

**srk を既定にしたとき**（特殊技の行だけが numeric と違う）：

| タブ | ボタン | 出る | 出ない | 内訳：型 B（行なし） | 内訳：公式名と同じ表記 | 内訳：型 A |
|---|---|---|---|---|---|---|
| 必殺技（系統） | 369 | 168 | 201 | 193 | 6 | 2 |
| 特殊技 | 193 | **129** | **64** | **59** | 5 | — |
| ターゲットコンボ | 126 | 8 | 118 | 118 | 0 | — |
| SA | 170 | 128 | 42 | 42 | 0 | — |
| 未分類 | 40 | 27 | 13 | 13 | 0 | — |
| キャラ固有状態 | 190 | 63 | 127 | 124 | 3 | — |
| **計** | **1088** | **523** | **565** | **549** | **14** | **2** |

**セットプレイの面**（`surfaceBuckets` の `context="setup"`）：同じスクリプトで `ctx` を `"setup"` にして回し直した。出力は numeric ・srk とも `"combo"` と逐語で一致した（seed に `setup_only=1` の技が 0 行のため、母集団が同じになる）。**⇒ `DES-005` §6.9 の「効く面は 2 つ」（コンボ ・セットプレイ）の両方で同じ数である。**

**official_ja_move を既定にしたとき**：別名を取らないので、全ボタンが 1 段（§6.9 どおり）。

- **型 A の 2 系統**：
  - `ed/psycho_shoot`：弱 `6LP` ・中 `6MP` の行は在り、強の行が無い → 規則 (1)。
  - `lily/windclad_condor_dive_follow_up`：OD の変種しか無い系統。OD は規則の対象外なので、引く変種が 0 → 出さない。OD の行は在るが、**その表記は日本語名（`ODコンドルダイブ(派生)`）であり記法ではない。⇒ 規則を変えても、記法としての表記は出ない**（データの側の問題でもある）。
- **必殺技タブの型 B 193 の内訳**：通常変種のどれにも行が無い 179 ＋ OD の変種しか無く OD にも行が無い 14（ken 2 ・guile 1 ・jp 1 ・cammy 9 ・lily 1）。
- **公式名と同じ表記**：numeric の行の文字列が日本語名そのもの（例 `akuma/demon_low_slash`＝`百鬼豪斬`、rashid の `【強化】前方ステップ`）。`toLabel` が「公式名と同じなら添えない」で抑止する（§6.9 どおり）。
- **必殺技タブの型 B をキャラ別に**（numeric）：blanka 16 ／ jamie 15 ／ akuma 13 ／ ingrid 12 ／ dhalsim 11 ／ elena 10 ／ c_viper 8 ／ mai 8 ／ ken 7 ／ rashid 7 ／ kimberly 6 ／ m_bison 6 ／ aki 6 ／ luke 5 ／ marisa 5 ／ cammy 5 ／ dee_jay 5 ／ juri 4 ／ e_honda 4 ／ yasmine 4 ／ lily 3 ／ sagat 3 ／ ryu 2 ／ guile 2 ／ zangief 2 ／ manon 2 ／ jp 2 ／ alex 2 ／ chun_li 2 ／ ed 2（計 179。OD だけの 14 は含まない）。
- **キャラ固有状態タブで出ないボタン**（§1.3・§7.1-5）：127（numeric ・srk とも同じ）。キャラ別に blanka 23 ／ jamie 23 ／ mai 27 ／ lily 13 ／ ingrid 11 ／ ryu 8 ／ juri 6 ／ e_honda 5 ／ jp 4 ／ yasmine 4 ／ dhalsim 2 ／ m_bison 1。

### 3-4 型 B のデータの件数と、足す先の候補（§7.1-4）

- numeric で行の無い move（category 別）：special 464（CSV に `command` が在るもの 446）／ SA 42（41）／ ターゲットコンボ 118（118）／ unique 68（61）。srk も special ・SA ・TC は同数、unique は 59。
- **型 B 558（numeric）の原因の内訳（代理指標）**：画面で出ないボタンの move（必殺技は通常変種の先頭）について、CSV の `command` が同じキャラの別の技と完全に一致するかで分けた。**★これは代理指標である**——生成器が作る表記そのものは再現していない（ホールドの有無 ・空中の接頭辞などで、`command` が同じでも表記が違う場合、逆の場合がある）。

| タブ | 型 B | `command` が別の技と一致（被りの候補） | `command` は一意 | `command` 空 | CSV に無い | 判定できず |
|---|---|---|---|---|---|---|
| 必殺技 | 193 | 149 | 35 | 5 | 0 | 4（OD だけの系統で move の特定に失敗） |
| 特殊技 | 68 | 46 | 15 | 7 | 0 | 0 |
| ターゲットコンボ | 118 | 11 | **107** | 0 | 0 | 0 |
| SA | 42 | 38 | 3 | 1 | 0 | 0 |
| 未分類 | 13 | 9 | 0 | 0 | 4 | 0 |
| キャラ固有状態 | 124 | 113 | 7 | 4 | 0 | 0 |
| **計** | **558** | **366** | **167** | **17** | **4** | **4** |

- **⇒ 被りの候補は約 2/3（366）。** 残り（とくにターゲットコンボの 107）は `command` が一意なのに行が無い。**被りでは説明できない欠落であり、原因は調べていない**（seed の生成の履歴を辿る必要がある。本サブの範囲外）。
- 足す先の候補：§2.1 の 1〜3。**候補 1（一意制約を外す）・2（区別の付く表記）が効くのは被りの候補の部分**である。**候補 3（プリセット編集で行を足す）は、原因に関係なく全部に効く**（利用者が自分で足す形）。**被りでない欠落（ターゲットコンボ等）は、生成器の側を別に調べる必要がある。** データの訂正はマイグレで行う（`D-892`）。置き場は開発者が決める。

## 4. DoD の充足（指示書 §7）

| # | 条件 | 状態 | 根拠 |
|---|---|---|---|
| 7.1-1 | 3 技の再現 ・型 ・全数の表 | 満たす | §3-1〜§3-3 |
| 7.1-2 | §9.4 で選んだ形どおり | 満たす（規則は変えない） | §2 |
| 7.1-3 | 押したときに入る技 ・1 段目 ・共通技タブと通常技タブが変わっていない | 満たす | 製品コードの差分は 0（§9）。E2E「押したときに入る技は変わらず」 |
| 7.1-4 | 型 B の件数と足す先の候補 | 満たす | §3-4 |
| 7.1-5 | キャラ固有状態タブの件数 | 満たす | §3-3 |
| 7.1-6 | 否定形確認 | **対象外**（規則を変えていない＝指示書 §4.3） | — |
| 7.2 | 段 (ii) の全数 | §6 | — |
| 7.3 | 規約 ・i18n | 満たす（i18n の差分は 0） | §9 |
| 7.4 | progress-log ・md-emphasis ・併せて更新（`CHANGE-252` の as-built を含む）・設計伝達レポート | §7（as-built は §7.1）・§11 ・常設の検査は §6.1 | — |

## 5. 足したテスト（指示書 §5）

| 指示書 §5 の行 | テスト |
|---|---|
| 3 技（規則どおり出ないこと） | E2E `m48-06`：numeric ・srk ・カスタムの 3 本（3 キャラ × 再読み込み 3 回。対照は出る） |
| 型 C ・D | **該当なし**（再現で常に出ないことを確かめた） |
| 規則を変えた場合 | **対象外**。代わりに、今の規則を型ごとに固定した：`moveLabel.test.ts` の「表記が出ない型(M48-06)」4 本（型 B ／ 対照 ／ OD だけの系統 ／ 強だけ行が無い系統） |
| 温存（押したときに入る技 ・1 段目 ・official_ja_move のとき別名を取らない） | E2E「押したときに入る技は変わらず…」（強イーグル・スパイクが入り、ステップ一覧に表記を添えない。上部のレシピ行は `強イーグル・スパイク > 236LP`）／ E2E「既定が公式表記なら…別名を取得しない」（別名の要求 0 件） |

### 5.1 破壊確認

**単体テスト**：`moveLabel.ts` を型の通る形で壊し、狙ったテストが赤になることを見て、元へ戻した（戻した後の `git diff --stat -- web/src/features/combo/moveLabel.ts` は空）。

1. 規則 (1) を外す（行の無い変種を無視する）：

```text
   × resolveFamilyLabel(2026-09-23 開発者の選択) > 1 技でも表記が無ければ表記を添えない 5ms
   × resolveFamilyLabel: 表記が出ない型(M48-06) > ★型 A: 強だけ行が無い系統は、弱・中の表記が揃っていても添えない 1ms
AssertionError: expected '6P' to be null
      Tests  2 failed | 19 passed (21)
```

2. 系統が引く強度に OD を足す：

```text
   × resolveFamilyLabel(2026-09-23 開発者の選択) > 弱中強の表記が強度を畳んで 1 つに揃えば、それを系統の表記にする 11ms
   × resolveFamilyLabel: 表記が出ない型(M48-06) > ★型 A: OD の変種しか持たない系統は、OD に行があっても表記を添えない 1ms
AssertionError: expected '236K+K' to be null
      Tests  2 failed | 19 passed (21)
```

**E2E**：製品コードを 2 か所、型の通る形で同時に壊して `make e2e-only P=m48-06` を回し、元へ戻した（戻した後の `git diff --stat -- web/src` は空。壊した形の `tsc --noEmit` は EXIT=0）。

- 壊し 1（`moveLabel.ts`）：規則 (1) に当たった系統へ、偽の表記 `214K` を返す。
- 壊し 2（`useMoveAliasLookup.ts`）：`active` を `preset != null` にして、official_ja_move でも別名を取りに行く。

```text
  1) [chromium] › e2e/m48-06-vc-preset-label-missing.spec.ts:127:5 › M48-06 必殺技タブで表記が出ない系統(型 B＝プリセットに行が無い) › ★既定が numeric のとき、3 系統は再読み込みを挟んでも常に技名だけ(対照は表記が出る)
  2) [chromium] › e2e/m48-06-vc-preset-label-missing.spec.ts:127:5 › M48-06 必殺技タブで表記が出ない系統(型 B＝プリセットに行が無い) › ★既定が srk のとき、3 系統は再読み込みを挟んでも常に技名だけ(対照は表記が出る)
  3) [chromium] › e2e/m48-06-vc-preset-label-missing.spec.ts:127:5 › M48-06 必殺技タブで表記が出ない系統(型 B＝プリセットに行が無い) › ★既定が custom のとき、3 系統は再読み込みを挟んでも常に技名だけ(対照は表記が出る)
  4) [chromium] › e2e/m48-06-vc-preset-label-missing.spec.ts:150:3 › M48-06 必殺技タブで表記が出ない系統(型 B＝プリセットに行が無い) › ★既定が公式表記なら、対照も含めて技名だけで、別名を取得しない
  4 failed
  2 passed (1.2m)
```

1〜3 の赤の行（逐語・抜粋）：

```text
    Expected: "イーグル・スパイク"
    Received: "イーグル・スパイク214K"
```

4 の赤の行（逐語）：

```text
    - Array []
    + Array [
    +   "http://localhost:5273/api/presets/1/aliases?character_id=18",
    +   "http://localhost:5273/api/presets/1/aliases?character_id=24",
    +   "http://localhost:5273/api/presets/1/aliases?character_id=28",
    + ]
    > 167 |     expect(aliasRequests).toEqual([]);
```

赤になったのは狙った 4 本（壊し 1 → 1〜3、壊し 2 → 4）である。残る 2 本（原因の裏づけ ／ 押したときに入る技）は、API とステップ一覧（`resolveMoveLabel`）を見るテストなので、この 2 つの壊しでは赤にならない。

## 6. 段 (ii) のテスト（逐語）

出力はスクラッチ `$R`（`…/scratchpad/runs/`）へ全量を落とし、パイプを挟まずに判定した。

**基準値（着手時・§3.3-7）**：`make e2e` を着手の直後に回した。**★この回には、書きかけの `m48-06` spec が混ざった**（spec の作成と E2E の起動が重なり、Playwright のファイル収集に拾われた）。

```text
  4 failed
    [chromium] › e2e/m48-06-vc-preset-label-missing.spec.ts:127:5 › … numeric …
    [chromium] › e2e/m48-06-vc-preset-label-missing.spec.ts:127:5 › … srk …
    [chromium] › e2e/m48-06-vc-preset-label-missing.spec.ts:127:5 › … custom …
    [chromium] › e2e/m48-06-vc-preset-label-missing.spec.ts:147:3 › … 公式表記 …
  1 flaky
    [chromium] › e2e/m31-02-tag-field-drag.spec.ts:49:5 › M31-02 追補: タグ欄で始めたドラッグの文字選択 › 右へ枠外までドラッグしても文字選択が消えない
  414 passed (11.6m)
```

（`…` はテスト名の省略。）**⇒ 既存の 413 テストは 412 passed ＋ 1 flaky（`m31-02-tag-field-drag` の 1 本。再試行で緑）である。** 赤の 4 本は書きかけの spec の不備（再読み込みの後にレシピのタブを開き直していない ／ 対照の技名の誤記「豪昇龍拳」）であり、直した後の結果が下の段 (ii) である。製品コードは着手時から変えていないので、既存の 413 本の基準値としてはこの回で足りる。

段 (ii)。**レビューの取り込みの後（`9ece677`）に回し直した値である**（取り込みで `moveLabel.test.ts` を変えたため。取り込みの前の値は `0b73819` で、Go〔`make test-go`〕EXIT=0 ・FAIL 0 ・63 パッケージ ／ Vitest 246 ファイル ・3204 テスト ／ tsc EXIT=0 ／ E2E 418 passed ・1 flaky〔`m31-02-tag-field-drag.spec.ts:49` の「右へ…」〕・EXIT=0）。**Go はレビュー 中-3 を受けて `make test-go-debug` に変えた。**

```bash
make test-go-debug > $R/go-dbg.txt 2>&1; echo "GO_EXIT=$?"
grep -cE "^--- FAIL|^FAIL" $R/go-dbg.txt
grep -c "^ok" $R/go-dbg.txt
make test-web > $R/web2.txt 2>&1; echo "WEB_EXIT=$?"
grep -E "Test Files|Tests  " $R/web2.txt
(cd web && pnpm exec tsc --noEmit -p tsconfig.json > $R/tsc2.txt 2>&1; echo "TSC_EXIT=$?")
```

```text
GO_EXIT=0
0
64
WEB_EXIT=0
 Test Files  246 passed (246)
      Tests  3204 passed (3204)
TSC_EXIT=0
```

```bash
make e2e > $R/e2e-ii2.txt 2>&1; echo "EXIT=$?" >> $R/e2e-ii2.txt
```

```text
  1 flaky
    [chromium] › e2e/m31-02-tag-field-drag.spec.ts:49:5 › M31-02 追補: タグ欄で始めたドラッグの文字選択 › 下へ枠外までドラッグしても文字選択が消えない
  418 passed (7.6m)
EXIT=0
```

`✘` の行は 1 件（上の flaky の 1 回目）。**418 ＋ 1 ＝ 419 ＝ 基準値の既存 413 ＋ 本サブの 6 本。**

- **flaky は本サブの差分と関係しない**：3 回の `make e2e`（基準値 ・取り込み前 ・取り込み後）すべてで、`m31-02-tag-field-drag.spec.ts:49`（同じ `test` をドラッグの向きでループする spec）のどれか 1 本が flaky だった（右へ ・右へ ・下へ）。タグ欄のドラッグによる文字選択を見る spec であり、本サブは製品コードを変えていない。基準値の回（製品コードの差分 0）でも出ている。§11 の原稿 6 で申し送る。
- 段 (i) で回したもの：`make test-web-related F="src/features/combo/moveLabel.test.ts"`（EXIT=0 ・21 passed。取り込みの前と後の 2 回）／ `make e2e-only P=m48-06`（EXIT=0 ・6 passed）。

### 6.1 常設の検査

完了報告 ・レビュー報告 ・progress-log の索引行 ・設計伝達レポートを書き終えた**後に**回した（`01977fd` の作業ツリー）。1 本目は `check-artifact-integrity.sh`。リリース系の 4 本（`dist-readme`・`manual-images`・`release-archive`・`release-extraneous`）は除く。

```bash
for c in artifact-integrity browser-storage-keys enum-sync import-order doc-refs doc-inventory derived-docs md-emphasis stop-discipline followup-backlog instruction-format migration-license third-party-attribution public-snapshot progress-log-index completion-report-md-emphasis; do bash scripts/check-$c.sh > $R/chk-$c.txt 2>&1; echo "$c EXIT=$?"; done
bash scripts/check-md-emphasis.sh docs/progress/M48-06-completion-report.md docs/progress/m48-06-review.md docs/handover/design-reports/20260927-m48-06-design-exceptions.md; echo "EXIT=$?"
```

```text
artifact-integrity EXIT=0
browser-storage-keys EXIT=0
enum-sync EXIT=0
import-order EXIT=0
doc-refs EXIT=0
doc-inventory EXIT=0
derived-docs EXIT=0
md-emphasis EXIT=0
stop-discipline EXIT=0
followup-backlog EXIT=0
instruction-format EXIT=0
migration-license EXIT=0
third-party-attribution EXIT=0
public-snapshot EXIT=0
progress-log-index EXIT=0
completion-report-md-emphasis EXIT=0
EXIT=0          # check-md-emphasis.sh（ファイル指定 3 本）「検出: 0 行」
```

主な行（逐語）：

```text
artifact-integrity      結果: 違反なし
browser-storage-keys    OK  台帳と実装が一致(未記載キーの使用なし・状態のズレなし)
enum-sync               結果: ベースラインどおり(増加なし)
import-order            OK  ベースラインより 1 ファイル少ない
doc-inventory           結果: 型に無いファイルなし
progress-log-index      OK  検査した 148 件すべてが progress-log に現れる(ALLOW 除外 17 件)
stop-discipline         結果: 違反なし
```

**注**：索引行を追記する前（Phase B の時点）は、`check-progress-log-index.sh` が EXIT=1 だった（レビュー側の実行。完了報告に対応する索引行が無いため。想定どおり）。上はすべてを書き終えた後の値である。本節を書いた後にも、完了報告を入力に取る 3 本（`progress-log-index`・`completion-report-md-emphasis`・`doc-inventory`）と `check-md-emphasis.sh <本報告>` を回し直し、いずれも EXIT=0 だった。

## 7. ■ 併せて更新が要るもの

### 7.1 `CHANGE-252` の as-built（通知書 §2 との突き合わせ・設計卓が `DES-005` §6.9 へ反映する）

| 通知書 §2 | 反映案（通知書） | as-built（根拠） |
|---|---|---|
| a §6.9（出さない場合の規則） | 出ない条件の型と全数の結果を、母集団つきで記録する | **記録する。** numeric を既定にしたとき、6 タブの技ボタン 1088 のうち 出る 514 ／ 出ない 574。出ない 574 の内訳＝型 B 558 ／ 公式名と同じ表記 14 ／ **型 A 2** ／ **型 C 0 ／ 型 D 0**。srk は 出る 523 ／ 出ない 565（型 B 549 ／ 公式名と同じ 14 ／ 型 A 2）。official_ja_move は全ボタン 1 段。セットプレイの面も同数（§3-3）。開発者の 3 例はすべて型 B（§3-2）。根拠＝付録 A の計数 ・E2E `m48-06` |
| b §6.9 の系統ボタンの規則 | 規則を変えると選んだ場合だけ改める | **不適用。** 開発者は規則を変えないことを選んだ（逐語は §2）。**⇒ §6.9 の規則 (1)〜(3) はそのまま。** 単体テスト「表記が出ない型(M48-06)」4 本が今の規則を固定している |
| c §6.9（型 C ・D を直した形） | 直した場合、直した形を 1 行 | **不適用。** 型 C ・D は該当なし（3 プリセットで 3 回ずつ見て常に出ない＝§3-1）。製品コードの差分は 0 |
| d §6.9 の注記（型 B のデータは本サブの外） | 件数と置き場を記録する | **記録する。** 行の無い move は numeric で special 464 ／ SA 42 ／ TC 118 ／ unique 68（srk は unique 59）（§3-4）。**原因は一様ではない**：3 技を含む約 2/3 は同じキャラの別の技との被り（一意制約）の候補、ターゲットコンボ等は被りでは説明できない（§3-4）。**置き場は開発者の決定待ち**（直し方の候補 1〜3＝§2.1。開発者は「設計伝達レポートで申し送り」を選んだ） |

- **§6.9 にあわせて書くとよいこと（反映の材料）**：「表記が無い技は 1 段だけ」の*表記が無い*には、(i) プリセットに行が無い（型 B）と (ii) 行の表記が公式名と同じ（`toLabel` が抑止）の 2 つがある。また、プリセット編集は行の無い技を出さず足せない（`DES-004` §6.2）ため、カスタムプリセットでも型 B は埋まらない。
- `DES-002` ・`DES-003` ・`DES-004` ・`DES-006` ・REQ-001 は変更なし（通知書の見込みどおり）。

### 7.2 その他

- **操作説明書（`docs/usermanual/`）**：`tacpendium-readme.html` には、仮想コントローラの 2 段目の表記（`M44-04`）についての記述が**そもそも無い**（「仮想コントローラ」の出現は 3 か所で、レイアウトとセットプレイの技の違いだけ）。**⇒ 本サブは規則を変えていないので、本サブが生む追随は無い。** ただし `M44-04` の表記そのものが説明書に未記載であり、**別件の追随漏れの候補**である（§11 の原稿）。
- **番号**：CHANGE 番号 ・マイグレ連番は消費していない（`CHANGE-252` は設計卓が起票済み）。版を上げた文書は無い。
- **`docs-map.md`**：再生成しない（`D-979`）。
- **実施の状態**（Phase D の後に記入）：`progress-log.md` の末尾へ索引行を追記した。設計伝達レポート `docs/handover/design-reports/20260927-m48-06-design-exceptions.md` を作成した。`followup-backlog.md` は編集していない（§J ・本表の原稿は §11 と設計伝達レポート §4）。

## 8. 判断したこと（複数案と選定の理由）

1. **全数の母集団を seed のマイグレから作った**：CSV（`character_data/`）から数える案は採らなかった。プリセットの表記は CSV に無く、`preset_aliases` はマイグレにしか無いためである。CSV と実 DB は 314 行ずれている（`seedRoster.fixture.ts` の注記）。
2. **計数のスクリプトはコミットしない**：Vitest の常設テストにすると、マイグレの SQL を読む足場が新しく要る。数は本報告に記録し、再現の手順を付録 A に置いた。
3. **E2E を新しいファイルにした**：`m44-04` へ足す案は採らなかった。`m44-04` は「表記が出る」を見る spec であり、本サブは「出ない」と「その原因」を見るためである。既定のプリセットとカスタムプリセットの扱いは `m44-04` と同じ作法にした（afterEach でカスタムを全件消す ・afterAll で既定を戻す。workers=1）。
4. **撮影は spec の `testInfo.outputPath` に書き、`docs/progress/M48-06-screens/` へ写した**：spec が `docs/` へ直に書くと、E2E を回すたびに作業ツリーが変わるためである。

## 9. 変更統計

`git diff --stat 09a5bf1 -- internal web migrations character_data`（`docs/` の本報告 ・撮影 ・レビュー報告 ・progress-log は除く）：

```text
 web/e2e/m48-06-vc-preset-label-missing.spec.ts | 205 +++++++++++++++++++++++++
 web/src/features/combo/moveLabel.test.ts       |  51 ++++++
 2 files changed, 256 insertions(+)
```

- **新規の spec は `+` だけ**（`git diff --numstat 09a5bf1 -- web` の deletions 列は 0）。**既存の `moveLabel.test.ts` も追記だけで、消えた行は 0。**
- **製品コード（`web/src/` の非テスト ・`internal/`）の差分は 0。** ⇒ 押したときに入る技 ・1 段目 ・共通技タブと通常技タブは変わりようがない。
- i18n（`web/src/locales/`）・`migrations/`・`character_data/`・`go.mod`・`web/package.json` の差分も 0。
- `AGENTS.md` §4：`any` は本番コードに足していない。テストの `count.test.ts`（付録 A）はスクラッチにあり、コミットしていない。

## 10. レビューの取り込み

レビュー報告は `docs/progress/m48-06-review.md`（fresh な general-purpose のサブエージェント）。指摘は **高 1 ／ 中 3 ／ 低 4**。採否は同報告の末尾「取り込み結果（自動トリアージ）」にある。

| 指摘 | 採否 | 理由 ・処置 |
|---|---|---|
| 高-1 `CHANGE-252` §2 の as-built の突き合わせが無い | **採用** | 完了報告 §7.1 に a〜d の行ごとの表を足し、§4 DoD 7.4 の参照先を直した |
| 中-1 §1 の「再読み込みを 3 回挟んでも」が §3-1 ・spec と食い違う | **採用** | 「3 回見て（再読み込みを 2 回挟んで）」へ直した |
| 中-2 「被った組は両側とも入っていない」が一般則の形 ・型 B の原因の内訳が無い | **採用** | §1 ・§3-2 を「3 技の通常変種について」に限り、反例（片方だけ行がある組 ・ホールド系）と既存 followup を添えた。§3-4 に型 B 558 の原因の内訳（代理指標＝CSV の `command` の一致）を足し、候補 1〜3 がどの部分集合に効くかを書いた。被りでない欠落（ターゲットコンボ 107 等）の原因は範囲外として申し送る |
| 中-3 Go が `make test-go-debug` でない ・常設の検査の出力が無い | **採用** | `make test-go-debug` を回し直し（EXIT=0 ・FAIL 0 ・64 パッケージ）、常設の検査は完了報告を書き終えた後に全数を回して §6.1 に貼る |
| 低-1 撮影が同一でプリセットを区別できない | **採用** | §3-1 に事実と理由を 1 行足した |
| 低-2 単体テストの OD だけの入力が実データの形でない ・件数のコメントに時点が無い | **採用** | 入力を実データの形（日本語名）にし、記法の入力も残した。件数のコメントに時点とプリセットを添えた（`9ece677`）。lily の OD 行が日本語名である点は §3-3 に添えた |
| 低-3 基準値の E2E に書きかけの spec が混ざった | **採用（記録のみ）** | §6 に事実を書いてある。直せる手番は過ぎているため、教訓として設計伝達レポート §7 へ回す |
| 低-4 srk の全数が文だけ ・セットプレイの面の母集団 | **採用** | srk の表を §3-3 に足した。`context="setup"` で回し直し、combo と逐語で一致することを確かめて書いた |

- **「高」の不採用は 0 件。** 不採用は 0 件（全 8 件を採用）。
- 再レビューの往復は 0 回（初回で閉じた）。
- 取り込みでソース（`web/src/features/combo/moveLabel.test.ts`）を変えたため、段 (ii) は取り込み後に回し直した（完了報告 §6）。

## 11. 設計伝達レポート §4 へ回す原稿

**移し済み**：設計伝達レポート `docs/handover/design-reports/20260927-m48-06-design-exceptions.md` の §4-1〜§4-6 に載せた。以下は同じ内容の原本である。`followup-backlog.md` は 1 文字も編集していない（`D-838`）。各原稿は必須 5 フィールド（ID ／ 発生元 ／ 未解消の理由 ／ 再開に必要な条件 ／ 記録日・状態）を持つ。

1. **既存行の更新**：`vc-preset-label-missing-some-moves`
   - 発生元：`M48-06`（本報告 §3）
   - 未解消の理由：調査は済んだ。3 例はすべて型 B（プリセットに行が無い）で、型 C ・D は無い。規則は変えない（開発者の選択）。**残るのは型 B のデータの直し方だけ**であり、それは下の 2 ・3 へ分けた
   - 再開に必要な条件：なし（本行は「調査済み・2 ・3 へ引き継ぎ」で閉じてよい。閉じるかは設計卓の判断）
   - 記録日・状態：2026-09-27・調査済み
2. **新規行**：`preset-alias-duplicate-display`（開発者の要望「プリセットはコマンドが被っていても表示されて良い」）
   - 発生元：`M48-06`（本報告 §2 ・§2.1 ・§3-4）
   - 未解消の理由：numeric ・srk では、同じキャラで表記が被る技（空中版 ・【強化】版 等）の行が seed に無い。原因は一意制約 `ux_preset_aliases_preset_char_alias`（`UNIQUE(preset_id, character_id, alias_text)`）。直し方の候補＝(1) 一意制約を外す／緩める〔スキーマの変更。他から引っ越しの逆引き `internal/aliasindex` は「当たり 1 件のときだけ確定」なので、被った表記は曖昧＝未解決になる。影響の見極めが要る〕／ (2) 区別の付く表記を与える〔既存 `numeric-aerial-vs-crouching-collision`・`seed-alias-collision-change-unfiled` (a) と同型。【強化】版の被り（rashid イーグル・スパイク）はこの 2 行の射程に無い〕／ (3) プリセット編集で行の無い技も並べて足せるようにする〔`DES-004` §6.2 の変更。原因に関係なく全部に効く〕。**規模＝画面で出ないボタンのうち被りの候補 366（numeric・代理指標）**
   - 再開に必要な条件：開発者が (1)〜(3) のどれで直すか（置き場も）を決める。既存 2 行との統合の要否も同時に決める
   - 記録日・状態：2026-09-27・未着手（開発者の決定待ち）
3. **新規行**：`preset-alias-missing-not-collision`
   - 発生元：`M48-06`（本報告 §3-4 ・レビュー 中-2）
   - 未解消の理由：numeric で行の無い技のうち、CSV の `command` が同じキャラで一意なのに行が無いものが 167（ターゲットコンボ 107 ・必殺技 35 等）。`command` 空が 17。被りでは説明できず、原因を調べていない。akuma の豪波動拳のホールド系も被りなしで行が無い（既存 `seed-alias-collision-change-unfiled` (b) が関係する）。あわせて lily の OD コンドルダイブ(派生) の numeric の行の表記が日本語名（記法でない）
   - 再開に必要な条件：seed の生成（`internal/seedgen`）の履歴を辿り、行を作らなかった理由を特定する RESEARCH の手番
   - 記録日・状態：2026-09-27・未着手
4. **既存行の更新**：`vc-character-state-moves-without-preset-alias` に件数を足す
   - 発生元：`M48-06`（本報告 §3-3）
   - 未解消の理由：キャラ固有状態タブで表記が出ないボタンは 190 中 127（numeric ・srk とも。型 B 124 ・公式名と同じ 3）。キャラ別＝mai 27 ／ blanka 23 ／ jamie 23 ／ lily 13 ／ ingrid 11 ／ ryu 8 ／ juri 6 ／ e_honda 5 ／ jp 4 ／ yasmine 4 ／ dhalsim 2 ／ m_bison 1。127 のうち 113 は `command` が別の技と一致する（推測：状態版と基の技が同じコマンドを持つため。1 件ずつは確かめていない）
   - 再開に必要な条件：開発者が方向を決める（既存行のとおり）。2 の直し方の決定と同時に扱える
   - 記録日・状態：2026-09-27・未着手
5. **新規行**：`usermanual-vc-preset-label-undocumented`
   - 発生元：`M48-06`（本報告 §7.2）
   - 未解消の理由：操作説明書に、`M44-04` の技ボタンの 2 段目（既定のプリセットの表記）の説明が無い。表記が出ない技があること（プリセットに行が無い技は 1 段）も書かれていない
   - 再開に必要な条件：説明書の改訂の手番（設計卓がどの版で直すかを決める）
   - 記録日・状態：2026-09-27・未着手
6. **新規行**：`e2e-m31-02-tag-field-drag-flaky`
   - 発生元：`M48-06`（本報告 §6）
   - 未解消の理由：`m31-02-tag-field-drag.spec.ts:49`（「〜へ枠外までドラッグしても文字選択が消えない」をドラッグの向きでループする `test`）が、本サブの `make e2e` 3 回（基準値 ・取り込み前 ・取り込み後）で 3 回とも、向きのどれか 1 本が flaky（右へ ・右へ ・下へ。1 回目赤 ・再試行で緑。基準値の回の赤は `support/drag-selection.ts:119` の「枠内で文字選択が出来ていない」）。本サブは製品コードを変えていない
   - 再開に必要な条件：同 spec を単独で繰り返して再現率を測り、枠内の選択の待ち方を直す手番
   - 記録日・状態：2026-09-27・未着手

---

## 付録 A：全数の数え方（再現の手順）

`seed_export.py`（リポジトリのルートで実行）：

```python
# migrations/*.up.sql を使い捨て SQLite へ流し、画面の入力(moves / characters / preset_aliases)を JSON にする。
import sqlite3, glob, json, sys
out = sys.argv[1]
db = sqlite3.connect(":memory:")
for f in sorted(glob.glob("migrations/*.up.sql")):
    db.executescript(open(f, encoding="utf8").read())
moves = [dict(id=r[0], characterId=r[1], code=r[2], category=r[3], originalMoveId=r[4],
              isAerial=bool(r[5]), setupOnly=bool(r[6]), isDerived=bool(r[7]), nameJa=r[8])
         for r in db.execute("""select m.id,m.character_id,m.code,m.category,m.original_move_id,
             m.is_aerial,m.setup_only,m.is_derived,
             (select alias_text from preset_aliases pa where pa.preset_id=1 and pa.move_id=m.id)
             from moves m order by m.id""")]
chars = [dict(id=r[0], code=r[1], customStates=r[2])
         for r in db.execute("select id,code,custom_states from characters order by id")]
al = {}
for p, m, t in db.execute("select preset_id,move_id,alias_text from preset_aliases"):
    al.setdefault(p, {})[m] = t
json.dump(dict(moves=moves, chars=chars, aliases=al), open(out, "w"), ensure_ascii=False)
```

`count.test.ts`（スクラッチに置き、`@` を `web/src` へ向けた Vitest の設定で走らせた。`vitest run --config <scratch>/vitest.scratch.config.ts`）：

```ts
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { surfaceBuckets } from "@/features/combo/moveSurfacing";
import { deriveSpecialFamilies } from "@/features/combo/inputResolution";
import { parseCustomStateDefs } from "@/features/combo/customStates";
import { resolveMoveLabel, resolveFamilyLabel, collapseStrengthToken } from "@/features/combo/moveLabel";
import type { Move } from "@/features/moves/types";

const S = __dirname;
const seed = JSON.parse(readFileSync(`${S}/seed.json`, "utf8"));
const PRESETS: Record<string, string> = { "3": "numeric", "5": "srk" };
const STR = ["none", "light", "medium", "heavy"] as const;

it("count", () => {
  const out: string[] = [];
  const detail: any[] = [];
  for (const [pid, pname] of Object.entries(PRESETS)) {
    const amap = seed.aliases[pid] as Record<string, string>;
    const lookup = (id: number) => { const t = amap[String(id)]; return t === "" ? undefined : t; };
    const tot: Record<string, { shown: number; hidden: number; A: number; B: number; C: number }> = {};
    const bump = (tab: string, k: "shown"|"hidden"|"A"|"B"|"C") => { tot[tab] ??= { shown: 0, hidden: 0, A: 0, B: 0, C: 0 }; tot[tab][k]++; };
    for (const ch of seed.chars) {
      const moves: Move[] = seed.moves.filter((m: any) => m.characterId === ch.id);
      const stateCodes = parseCustomStateDefs(ch.customStates).map((d) => d.code);
      for (const ctx of ["combo"] as const) {
        const b = surfaceBuckets(moves, {}, stateCodes, ctx);
        const direct: [string, Move[]][] = [["unique", b.unique], ["target_combo", b.targetCombo], ["super_art", b.superArt], ["unclassified", b.unclassified], ["character_state", b.characterState]];
        for (const [tab, list] of direct) for (const m of list) {
          const l = resolveMoveLabel(m, lookup);
          if (l.alias != null) { bump(tab, "shown"); continue; }
          bump(tab, "hidden");
          const raw = amap[String(m.id)];
          const typ = raw == null || raw === "" ? "B" : "C"; // C here = alias equals official
          bump(tab, typ as any);
          detail.push({ preset: pname, ch: ch.code, tab, code: m.code, nameJa: m.nameJa, type: typ, raw: raw ?? null });
        }
        for (const fam of deriveSpecialFamilies(b.inputMoves)) {
          const l = resolveFamilyLabel(fam, lookup);
          if (l.alias != null) { bump("special", "shown"); continue; }
          bump("special", "hidden");
          const plain = fam.byVariant.plain ?? {};
          const vs = STR.filter((s) => plain[s] != null).map((s) => ({ s, id: plain[s]!, alias: amap[String(plain[s])] ?? null }));
          const present = vs.filter((v) => v.alias != null && v.alias !== "");
          let typ: string;
          if (vs.length === 0) typ = "A0"; // no plain none/L/M/H variants
          else if (present.length === 0) typ = "B"; // none of the variants has an alias
          else if (present.length < vs.length) typ = "A1"; // some missing
          else typ = "A3"; // all present but collapse doesn't agree (or equals official)
          bump("special", (typ === "B" ? "B" : "A") as any);
          const allVariants = Object.fromEntries(Object.entries(fam.byVariant).map(([v, bs]) => [v, Object.fromEntries(Object.entries(bs ?? {}).map(([s, id]) => [s, amap[String(id)] ?? null]))]));
          detail.push({ preset: pname, ch: ch.code, tab: "special", code: fam.family, nameJa: fam.nameJa, type: typ, plain: vs, collapsed: present.map((v) => collapseStrengthToken(v.alias!)), allVariants });
        }
      }
    }
    out.push(`== ${pname}`, JSON.stringify(tot));
  }
  writeFileSync(`${S}/count.out.txt`, out.join("\n"));
  writeFileSync(`${S}/count.detail.json`, JSON.stringify(detail, null, 1));
});
```

出力（逐語）：

```text
== numeric
{"unique":{"shown":120,"hidden":73,"A":0,"B":68,"C":5},"target_combo":{"shown":8,"hidden":118,"A":0,"B":118,"C":0},"super_art":{"shown":128,"hidden":42,"A":0,"B":42,"C":0},"character_state":{"shown":63,"hidden":127,"A":0,"B":124,"C":3},"special":{"shown":168,"hidden":201,"A":22,"B":179,"C":0},"unclassified":{"shown":27,"hidden":13,"A":0,"B":13,"C":0}}
== srk
{"unique":{"shown":129,"hidden":64,"A":0,"B":59,"C":5},"target_combo":{"shown":8,"hidden":118,"A":0,"B":118,"C":0},"super_art":{"shown":128,"hidden":42,"A":0,"B":42,"C":0},"character_state":{"shown":63,"hidden":127,"A":0,"B":124,"C":3},"special":{"shown":168,"hidden":201,"A":22,"B":179,"C":0},"unclassified":{"shown":27,"hidden":13,"A":0,"B":13,"C":0}}
```

**読み方**：スクリプトの `C` は「行はあるが公式名と同じ」（本報告の「公式名と同じ表記」）であり、指示書の型 C（不具合）ではない。必殺技の `A` 22 は、`A0`（OD だけの系統）15 ・`A1`（一部の強度に行が無い）1 ・`A3`（行は揃うが公式名と同じ）6 である。`count.detail.json` で 1 件ずつ仕分けると、`A0` 15 のうち OD にも行が無い 14 は実質型 B、行が在る 1 が型 A になる。`A3` の 6 は「公式名と同じ表記」へ入る。**⇒ 型 B 179 ＋ 14 ＝ 193、型 A 1 ＋ 1 ＝ 2、公式名と同じ 6。§3-3 の表はこの仕分けである。**
