# M47-01 報告: セットプレイ自動提案の条件パネルのモック（決定材料）

> - 指示書: `docs/instructions/M47-01-condition-panel-mock.md` v1.0.0
> - 本書は**決定材料**である。**決めるのは開発者である。**
> - 今の値と実測値は、HEAD を使い捨ての DB で起動して測った（§0.2）。
> - 語の案・参考の置き場は推測で置いた（指示書 §9.2）。見積りには「見積り」と書いた。
> - 製造の推しには「推し」と書いた（指示書 §1.2 が 1 つだけ許している）。

---

## §0 前提

### §0.1 baseline

- baseline commit：`cf4a47064714f589bc452aeab773054ba2805dd0`（着手時に `git rev-parse HEAD` で取得）
- 実施日：2026-09-26

### §0.2 使い捨ての DB で開発サーバを起動した手順（逐語）と、撮った幅

**開発者の実 DB は開いていない。**

- バイナリはリポジトリの外（セッションの scratchpad、以下 `$S`）へビルドし、`$S` を起動ディレクトリにした。
- DB ・設定・ログはすべて `$S` の中にできる。`ValidateDataPath` が起動ディレクトリの配下を許すためである。
- ポートは E2E（47390 / 5273）と開発の既定（47318 / 5173）を避けて 47361 / 5182 にした。

```bash
S=/tmp/claude-0/-home-user-combomgr/eabb0b4c-ccb4-5f40-b903-b30272ad81eb/scratchpad/m47
mkdir -p $S
go build -o $S/tacpendium ./cmd/tacpendium          # リポジトリのルートで実行
cp config.toml.example $S/m47.toml
cd $S && (TACPENDIUM_DB_PATH=m47.db TACPENDIUM_CONFIG_PATH=m47.toml TACPENDIUM_PORT=47361 nohup ./tacpendium > backend.log 2>&1 &)
cd /home/user/combomgr/web && (VITE_API_PORT=47361 nohup pnpm exec vite --port 5182 --strictPort > $S/vite.log 2>&1 &)
curl -s localhost:5182/api/health     # → {"status":"ok","version":"0.1.0"}
curl -s localhost:47361/api/health    # → {"status":"ok","version":"0.1.0"}
```

- 設定ファイルが在るため、初期化済みとして起動した。マイグレーションが seed を入れる（利用者は `default` の 1 人）。
- コンボは API で 1 本だけ作った（リュウ `characterId=1`・有利フレーム 40・仮登録）。

```bash
curl -s -X POST localhost:47361/api/combos -H 'Content-Type: application/json' \
  -d '{"characterId":1,"isDraft":true,"memo":"M47-01 実測用 KA40","steps":[{"stepOrder":1,"modifiers":{"type":"parry_drive_rush"}}],"knockdownAdvantage":40}'
# → {"id":1,"characterId":1,"isDraft":true,...,"knockdownAdvantage":40,...}
```

- 撮影は Playwright 1.63.0（`web/node_modules`）＋ Chromium `/opt/pw-browsers/chromium` を、scratchpad のスクリプトから呼んだ。**幅 1280**（高さ 1000）。画面は `/combos/1`。
- 撮影のスクリプト・DB はリポジトリの外にあり、コミットしていない。

### §0.3 §3.3 の実査結果（1〜4）

1. **条件パネルの表** → §1.1。指示書 §1.1 の事実とは**食い違いなし**。**★ただし §1.1 に無い事実を §6 に並べた**（とくに §6-2 ・ §6-3）。
2. **N の意味を実測で確かめた** → §1.2。弾＝強波動拳 N 30 ／ 弾でない技＝かかと落とし N 10。式 `N = KA + 2 − S` と一致。
3. **弾の技が深い N で提案される例** → 画像 `02-now-meaty-results.png`。上位 3 件が波動拳の単発（N 30 ／ 28 ／ 26）。**N ≥ 15 の 8 件はすべて波動拳**（§1.2）。
4. **i18n の器** → `setplay` の下のキーは ja 68 ・ en 68（同数）。案ごとの増減は §2。既存テストが見ているラベル・キーは §1.3。

### §0.4 モックの一覧と寿命

**寿命＝`M47` のクローズまで。消すのは開発者の手番である（`D-196`）。** 入口は `docs/progress/M47-01-mock/index.html`。

| ページ | 扱う項目 | 中身 |
|---|---|---|
| `condition-panel.html` | A1 ／ H ／「最大持続」の空欄 | 案 0（今）・案 A ・案 B ・案 C。各案に ja ・ en ・汚連携モード |
| `projectile-note.html` | 弾の説明（`M47-overview` §5-4） | 材料の画面と図 ・置き場 P1〜P4 |
| `reference-layout.html` | 参考の置き場（**決定ではない**） | 推し（案 A ＋ P3）の上に後続の部品を置いた全体 1 枚 |

画像 5 枚（`00-now-notice-open.png` ／ `01-now-meaty-panel.png` ／ `02-now-meaty-results.png` ／ `03-now-gap-panel.png` ／ `04-now-nmax-below-min-hint.png`）。合計 532K（`du -ch` の実測。上限 5 MB）。

---

## §1 今の条件パネル

### §1.1 全項目（HEAD・画面の並び順）

出所＝`web/src/features/setplay/components/SetplaySuggestionSection.tsx`（`ComboDetailPage.tsx` から載る）・`SetplayLimitationNotice.tsx`・`web/src/locales/{ja,en}.json` の `setplay`。

| # | 項目 | ja | en | i18n キー | 既定値 | 入力の型 | モード |
|---|---|---|---|---|---|---|---|
| 0 | 説明 | 有利フレームから成立する起き攻めの候補です。間合い等は実機で確認してください。 | Oki options derived from knockdown advantage. Verify spacing in-game. | `setplay.description` | — | 文 | 両方 |
| 0' | 制約の告知 | 提案の制約について | About suggestion limitations | `setplay.limitations.*` | 初回のみ自動表示（§6-3） | ボタン＋パネル | 両方 |
| 1 | 当てたい技の種別 | 当てたい技の種別 ／ 通常技・特殊技・必殺技(弾)・必殺技・投げ・通常技(ラッシュ)・特殊技(ラッシュ) | Meaty move type ／ Normal ・ Unique ・ Special (projectile) ・ Special ・ Throw ・ Normal (rush) ・ Unique (rush) | `setplay.targetTypeLegend` ／ `setplay.targetType.*` | 前の 3 つ ON ・後の 4 つ OFF | checkbox ×7 | 両方 |
| 2 | ダメージ 0 | ダメージ0の技も含める | Include zero-damage moves | `setplay.includeZeroDamage` | OFF | checkbox | 両方 |
| 3 | 特定の技 | 特定の技から探す | Search from a specific move | `setplay.pickTargetToggle` ／ `setplay.picker.*` | 閉 | テキストボタン＋ select | 両方 |
| 4 | モード | モード ／ 重ねる ／ 汚連携 | Mode ／ Meaty ／ Deliberate gap | `setplay.modeLabel` ／ `.modeMeaty` ／ `.modeGap` | 重ねる | トグルボタン 2 つ | 両方 |
| 5 | 最小持続 | 最小持続 | Min active | `setplay.nMinLabel` | 1 | `type="number"` `min=1`（上下ボタンあり） | **重ねるだけ** |
| 6 | 最大持続 | 最大持続 | Max active | `setplay.nMaxLabel` | 0（＝上限なし） | `type="number"` `min=0` `placeholder="—"`（上下ボタンあり。**欄には `0` が出て placeholder は見えない**） | **重ねるだけ** |
| 6' | 注記（最大 ＜ 最小） | 最大持続が最小持続より小さいため、このままでは提案は 0 件になります | Max active is below min active, so this will return no suggestions | `setplay.nMaxBelowMinHint` | `nMax > 0 && nMax < nMin` のとき | 文 | 重ねるだけ |
| 5'' | 隙間フレーム | 隙間フレーム(G) ／ aria: 隙間フレーム 最小 ・ 隙間フレーム 最大 | Gap frames (G) ／ Gap frames min ・ Gap frames max | `setplay.gapRangeLabel` ／ `.gapMinLabel` ／ `.gapMaxLabel` | 1 〜 13 | `type="number"` ×2（上下ボタンあり） | **汚連携だけ** |
| 7 | 並び順 | 並び順 ／ 持続が深い順 ／ 重ねる技順 | Sort ／ Deepest active first ／ By meaty move | `setplay.sortLabel` ／ `.sortByN` ／ `.sortByTarget` | 持続が深い順 | トグルボタン 2 つ | 両方（§6-2） |
| 8 | 実行 | 提案を出す | Generate suggestions | `setplay.generate` | — | ボタン | 両方 |
| 9 | 選択技のクリア | 選択技をクリア | Clear selected move | `setplay.clearSelectedMove` | — | ボタン（特定の技の選択中だけ） | 両方 |

- **説明文・ツールチップ（`title=`）は条件パネルの項目に 0 件**（告知のボタンの `title` だけ）。**「0＝上限なし」を示す文は画面に無い。**
- **上下ボタン**：4 欄（5 ・ 6 ・ 5'' の 2 欄）とも `NO_SPINNER`（`web/src/features/combo/numericInput.ts`）が当たっていない。
- 結果の行の文言：重ねる「持続{{n}}F目ヒット」／「Hits on active frame {{n}}」（`setplay.hitOnActive`）。汚連携「起き上がりの{{g}}F前に空振り(重ねない)」／「Whiffs {{g}}F before wake-up」（`setplay.gapBeforeWakeup`）。採用時の既定名「{{move}} 持続{{n}}F目重ね」／「{{move}} meaty on active frame {{n}}」（`setplay.adoptNameFormat`）。

### §1.2 N の意味と実測

- **定義**（`internal/service/setplay/setplay.go` 冒頭のコメントと計算）：`N = KA + 2 − S`。S＝繋ぎの全体フレームの合計＋当てる技の発生＝**当てる技の持続の 1 フレーム目の絶対フレーム**。起き上がり＝KA ＋ 1 フレーム目。⇒ **N＝起き上がりのフレームに重なるのが持続の何フレーム目か。1 始まり。N＝1＝持続の出始めが起き上がりに重なる。**
- 「最小持続」＝受け入れる N の下限（既定 1）／「最大持続」＝上限（0 ＝上限なし＝`service.go` の `meatyBand` が nil を返す）。
- 「持続が深い順」＝N の大きい順（`service.go` の `rank()`）。

**実測**（KA 40 のコンボ 1。コマンドと出力は逐語）:

```bash
curl -s 'localhost:47361/api/combos/1/setplay-suggestions?mode=meaty&limit=3000' > meaty.json
# python3 で読んだ出力（抜粋・逐語）:
# totalFound 407 truncated False items 407
# ['hadoken_heavy:target'] S 12 N 30 landing 41 active 36
# ['hadoken_medium:target'] S 14 N 28 landing 41 active 34
# ['hadoken_light:target'] S 16 N 26 landing 41 active 32
# ['standing_light_punch:filler', 'hadoken_heavy:target'] S 25 N 17 landing 41 active 36
# axe_kick rows 28 N range 1 13
# ['dash_forward', 'axe_kick'] 29 13
# ['standing_medium_punch', 'axe_kick'] 32 10
# N range 1 30
```

| 例 | 技（`character_data/ryu.csv`） | S | 式 `KA + 2 − S` | API の N |
|---|---|---|---|---|
| **弾** | 強波動拳 `hadoken_heavy`（発生 12 ・持続 36 ・全体 47 ・`is_projectile=true`）の単発 | 12（発生） | 40 ＋ 2 − 12 ＝ 30 | **30** |
| **弾でない技** | 立ち中P `standing_medium_punch`（全体 22）＞ かかと落とし `axe_kick`（特殊技・発生 10 ・持続 13） | 22 ＋ 10 ＝ 32 | 40 ＋ 2 − 32 ＝ 10 | **10** |

- 強波動拳：持続は 12〜47 フレーム目。起き上がりの 41 フレーム目は持続の 30 フレーム目＝**弾が出てから 29 フレーム後**。
- かかと落とし：S＝32 が持続の 1 フレーム目なので、持続は 32〜44 フレーム目。起き上がりの 41 フレーム目は持続の **10** フレーム目（41 − 32 ＋ 1 ＝ 10）。
- **★かかと落としは多段技**（告知 `setplay.limitations.multiHit` が例に挙げる技）。持続 10 フレーム目が当たり判定の無い区間に当たる可能性は、本サブでは確かめていない（N の数え方の確認には影響しない）。

**弾が深い N に並ぶ事実**（同じ 407 件）:

```bash
# python3 で meaty.json を集計した出力（逐語）:
# hadoken rows 94 of 407
# rows with N>=15 8 all hadoken? True
# max N non-hadoken 13
curl -s 'localhost:47361/api/combos/1/setplay-suggestions?mode=meaty&limit=3000&n_max=5'
# → totalFound 349。上位＝rush_crouching_light_kick > axe_kick N 5 ／ standing_light_punch > crouching_light_punch > axe_kick N 5 ／ …
curl -s 'localhost:47361/api/combos/1/setplay-suggestions?mode=meaty&limit=3000&n_min=3&n_max=2'
# → totalFound 0
```

### §1.3 既存テストが見ているもの（案の副作用の材料）

走査のコマンド（出力は 28 行。全量をファイルへ落として `wc -l` で数えた）:

```bash
grep -rn '最小持続\|最大持続\|持続が深い順\|setplay-n-max\|nMinLabel\|nMaxLabel\|sortByN\|hitOnActive\|gapRangeLabel\|nMaxBelowMinHint' web/src web/e2e --include=*.ts --include=*.tsx > refs.txt; wc -l < refs.txt   # → 28
```

| 見ているもの | どこで | ラベルの語を変えたら |
|---|---|---|
| `getByLabel("最小持続")`（**日本語の語そのもの**） | `web/e2e/m19-01-setplay-suggestion.spec.ts` の 2 か所 | **落ちる** |
| キー `setplay.nMinLabel` ／ `setplay.hitOnActive`（i18n はキーを返す mock） | `SetplaySuggestionSection.test.tsx` | 落ちない（キー名を変えたら落ちる） |
| testid `setplay-n-max` ／ `setplay-n-max-hint` | 同上 ／ `web/e2e/m19-02-suggestion-refinement.spec.ts` | 落ちない |
| 採用名の逐語「{{move}} 持続{{n}}F目重ね」 | `web/src/features/setplay/adoptName.test.ts` ／ E2E `m24-05-setup-link-and-copy.spec.ts` の正規表現 `/^.+ 持続\d+F目重ね$/` | `adoptNameFormat` を変えたら落ちる |

---

## §2 案の比較

モック＝`condition-panel.html`。**4 欄の上下ボタンを消す（H）と「最大持続」の既定を空欄にする（`D-1005`・`D-1007`）は、案 A ・ B ・ C のすべてに入れた。** i18n の増減は **ja ・ en それぞれ**の数（両言語で同じキーを持つ）。

| 案 | 項目名（ja ／ en） | 欄の形 | 説明の 1 行 | 並び順の名前 | 結果の行の文言を変えるか | 触る面 | 副作用 | i18n のキーの増減 |
|---|---|---|---|---|---|---|---|---|
| **0 今のまま** | 最小持続 ・ 最大持続 ／ Min active ・ Max active | 2 欄 | なし | 持続が深い順 ／ Deepest active first（汚連携でも同じ語） | — | なし | なし | 0 |
| **A 範囲表記** | 重ねる持続の位置 ／ Active frame on wake-up | 「[1] 〜 [上限なし] フレーム目」。汚連携も「起き上がりの [1] 〜 [13] フレーム前」に揃える | 起き上がりに、当てる技の持続の何フレーム目が重なるか。1＝持続の出始め。数を大きくすると持続の後ろの方が重なる。右の欄を空にすると上限なし。 | 持続の後ろが重なる順 ／ Latest active frame first。汚連携は「起き上がりに近い順」／ Closest to wake-up first | 変えない | `SetplaySuggestionSection.tsx`（2 欄 ・ G の 2 欄 ・並び順）／ `ja.json` ・ `en.json` | E2E `m19-01` の `getByLabel("最小持続")` 2 か所が落ちる（aria-label が変わる）。汚連携の語も変わる | 新設 8 ・値の変更 7（`nMinLabel` ・ `nMaxLabel` ・ `sortByN` ・ `gapRangeLabel` ・ `gapMinLabel` ・ `gapMaxLabel` ・ `nMaxBelowMinHint`） |
| **B 語は今のまま＋説明** | 最小持続 ・ 最大持続 ／ Min active ・ Max active（変えない） | 2 欄のまま。「最大持続」の空欄に「上限なし」 | 持続◯＝起き上がりに重なる、当てる技の持続のフレーム番号（1＝持続の出始め）。最大持続を空欄にすると上限なし。 | 変えない（汚連携での食い違い＝§6-2 は残る） | 変えない | `SetplaySuggestionSection.tsx`（2 欄の下 ・ placeholder）／ `ja.json` ・ `en.json` | 既存テストへの影響なし | 新設 2 ・値の変更 0 |
| **C「重ね位置」に揃える** | 重ね位置 ／ Meaty position | 「持続の [1] 〜 [上限なし] F目」。汚連携の「隙間フレーム(G)」は変えない | 重ね位置＝起き上がりに重なる、持続のフレーム番号。1＝持続の出始め。大きいほど持続の後ろの方（ガードされたときの有利も 1 ずつ増える）。 | 重ね位置が後ろの順 ／ Latest meaty position first。汚連携は「起き上がりに近い順」 | **変える**（「重ね位置 持続{n}F目」）。採用名は変えない | 同上 ＋ 結果の行（`hitOnActive` の値） | E2E `m19-01` の 2 か所が落ちる。採用名と結果の行の語がずれる（「持続{n}F目重ね」と「重ね位置 持続{n}F目」） | 新設 7 ・値の変更 5（`nMinLabel` ・ `nMaxLabel` ・ `sortByN` ・ `hitOnActive` ・ `nMaxBelowMinHint`） |

**新設の内訳**

- 案 A の 8：範囲の見出し ／ 範囲の区切り「〜」（en は「to」）／ 単位「フレーム目」／ 説明 ／「上限なし」／ 汚連携の単位「フレーム前」／ 汚連携の説明 ／ 汚連携の並び順名。値の変更 7 のうち `gapMinLabel` ・ `gapMaxLabel` は aria-label（「空振りの位置 最小」「空振りの位置 最大」）で、見出しの語を変えるのに揃える。
- 範囲の区切りを記号の直書き（キーにしない）にすれば、案 A ・ C とも新設が 1 減る。en の語順が ja と違うため、本書はキーにする前提で数えた。
- 案 B の 2：説明 ／「上限なし」。
- 案 C の 7：見出し「重ね位置」／ 前置き「持続の」／ 範囲の区切り「〜」（en は「to」）／ 単位「F目」（en は空文字）／ 説明 ／「上限なし」／ 汚連携の並び順名。

**語の使われ方**（指示書 §4.2）

- 「持続」＝結果の行「持続{n}F目ヒット」・採用名「持続{n}F目重ね」・告知（`multiHit`「持続Nフレーム目」・`lingeringProjectile`）。
- 「重ね」＝モード「重ねる」・並び順「重ねる技順」・採用名「持続{n}F目重ね」。セットプレイ以外に「持続当て（始動技）」「投げ重ね」「打撃重ね」（`oki.attackType` など）。
- 「深い」＝`sortByN`「持続が深い順」の 1 か所だけ。

**見積り**（実装の手間）：案 B ＜ 案 A ≒ 案 C。いずれも 1 部品 ＋ i18n ＋ 既存テストの手直しで収まる見込み（見積り）。

---

## §3 弾の説明の置き場の案

モック＝`projectile-note.html`。**どれも案 A ・ B ・ C のどれにも載る。**

| 置き場 | 中身 | 触る面 | API の変更 | i18n | 弱み |
|---|---|---|---|---|---|
| **P1** 欄の下に常に 1 行（重ねるだけ） | 「弾（波動拳など）は持続が長く、起き上がりの頃には通り過ぎて画面に残っているだけのことがあります。持続の後ろの方を重ねる提案を外すには、最大持続に数を入れてください。」 | `SetplaySuggestionSection.tsx` ／ `ja.json` ・ `en.json` | なし | 新設 1 | 弾を種別から外しているときも出る |
| **P2** 告知の既存の 1 点を書き換える | `setplay.limitations.lingeringProjectile` に「最大持続で外せます」を足す | `ja.json` ・ `en.json` だけ | なし | 値の変更 1 | 告知は初回だけ自動で開く。欄から離れている。文面は `service.go` と対（`_marker`） |
| **P3**「必殺技(弾)」が ON のときだけ P1 の 1 行 | P1 と同じ文 | `SetplaySuggestionSection.tsx`（`selectedTypes` を見る）／ i18n | なし。**★「特定の技から探す」で弾を選んだときは判定できない**（技の DTO `Move` に `isProjectile` が無い） | 新設 1 | 「必殺技(弾)」は既定で ON なので、既定では常に出る |
| **P4** 結果の行のうち弾の行にだけ注記 | 「弾：実機で届くか確認」の小さな札 | **API**（提案の DTO に当てる技が弾かを足す）／ `internal/service/setplay/` ／ `types.ts` ／ 結果の行 | **あり** | 新設 1〜2 | KA 40 で 407 件中 94 件の行に出る。「最大持続で外せる」は伝わらない |

---

## §4 参考の置き場（後続のサブの部品を置いたときの見え方）

モック＝`reference-layout.html`。**★決定ではない。パネルが混み合いすぎないかを見るための参考である。**

- 推し（案 A ＋ P3）の上に、**計算の取り消しのボタン**（`M47-03`）・**有利フレームが大きいときの警告**（`M47-03`。KA 90 の例。しきい値は後続で決める）・**3 つの絞り込み**（接近を含む提案だけ ／ ガードされても 0F 以上の提案だけ ／ 連打キャンセルを含む提案だけ。`M47-05`）を置いた。
- 条件パネルの行数（幅 1280 ・重ねる）：今 7 行（撮影で数えた）→ 12 行前後（見積り）。
- 置き場・挙動は決めていない（指示書 §1.3）。

---

## §5 開発者が決める問い

1. **A1 の形をどれにするか**（案 0 ／ A ／ B ／ C）。
   - 何を決めるか：項目名 ・欄の形 ・説明の 1 行 ・並び順の名前。
   - 決めないと何が止まるか：`M47-02`（画面の分かりやすさ）の起票と、`DES-005` 項目 12 の CHANGE。
   - **製造の推し＝案 A。** 根拠の事実：(i) 今の画面に説明が 0 件で、「最小」「最大」の語だけでは N が「持続の何フレーム目か」だと読めない（§1.1）。(ii) 欄の後ろに「フレーム目」を置くと、結果の行「持続{n}F目ヒット」と語がつながる（結果の行を変えずに済む）。(iii) 汚連携モードの並び順が「持続が深い順」と出ていて意味が違う（§6-2）が、案 A はモードごとに名前を分けて解く。**弱み**：E2E 2 か所の手直しが要り、汚連携モードの語も変わる。**変える量を最小にしたいなら案 B。**
2. **弾の説明をどこに置くか**（P1 ／ P2 ／ P3 ／ P4。組み合わせも可）。
   - 決めないと何が止まるか：`M47-02` の射程（P4 なら API の変更が入り、画面だけのサブでなくなる）。
   - **製造の推し＝P3**（API を変えずに、弾を当てる技から外したときは消える）。P2 は P1 ・ P3 と併用できる。
3. **並び順の名前を、汚連携モードで別の語にするか**（§6-2）。
   - 案 A ・ C は分ける前提で描いた。案 B は分けない。案 B を選ぶ場合も、この問いだけ独立に決められる。
4. **「最大持続」の空欄の見え方**（確認用）。
   - 3 案とも「欄の中に灰色で『上限なし』」（placeholder）にした。**「—」ではなく語で書く**かを確かめたい。
5. **案 C を選ぶ場合、採用時の既定名「{move} 持続{n}F目重ね」も揃えるか。**
   - 揃えると `adoptName.test.ts` と E2E `m24-05` の正規表現が落ち、既に保存された名前とも語がずれる。

---

## §6 想定外の発見・矛盾の事実指摘

指示書 §1.1 の事実と HEAD の**食い違いは無い**。§1.1 に無い事実を並べる。

1. **汚連携モードの 2 欄も上下ボタンが出ている**——§1.1 の「数値の欄 4 つ」と同じ 4 欄であり、食い違いではない（確認）。
2. **汚連携モードでも並び順のボタンは「持続が深い順」と出るが、並びは G の小さい順である**（`service.go` の `rank()`＝汚連携は G 昇順。画像 `03-now-gap-panel.png`）。同じキー `setplay.sortByN` を両モードで使っている。
3. **制約の告知が、開発サーバ（`pnpm exec vite`）で初回にも自動で開かなかった**（新しいブラウザの文脈で 2 回とも。Playwright の出力「notice auto-open on first visit (dev/StrictMode): 0」）。
   - `SetplayLimitationNotice.tsx` は `useState` の初期化関数の中で既読フラグを保存している。`web/src/main.tsx` は `React.StrictMode` で包んでいる。**推測**：開発時は初期化関数が 2 回呼ばれ、2 回目が「既読」と読んで閉じる。本番ビルドでは StrictMode の 2 回呼びが無いため起きない見込み（**本番ビルドでは確かめていない**）。
   - 本サブのスコープ外。起票するかは設計卓の判断（§7 に原稿）。
4. **告知に既に弾の 1 点がある**（`setplay.limitations.lingeringProjectile`「画面にしばらく残る弾（例: 波動拳）は硬直を持続として扱っています。…」）。ただし「最大持続」で外せることは書いていない。置き場 P2 はこれを使う案である。
5. **技の DTO（`Move`）にも、提案の DTO にも「弾か」の項目が無い**。画面側で弾かを知る手段は、種別の選択（`special_projectile`）だけである（§3 の P3 ・ P4）。
6. **`M47-overview` の A1 の言い換え候補の説明文は、N と有利の向きが逆である**（宛先＝設計卓）。
   - 書かれていること：§4.2「1 にすると持続の出始めを重ねる（有利が大きい）」／ §4.4 の問い 1 の推し「1＝持続の出始めを重ねる（有利が大きい）」。
   - 事実：同書 §2 の J（開発者の説明）と §4.5 の式は「ガード時の有利＝`on_block` ＋ N − 1」＝**持続当てが 1 深くなれば有利も 1 増える**。⇒ **有利が大きいのは N が大きい（持続の後ろを重ねる）方である。**
   - 本サブの案の説明文は、この向きに合わせた（案 A ・ B は有利に触れない。案 C は「大きいほど…有利も 1 ずつ増える」）。**`M47-02` で説明文を書くときに overview の文を写さないこと。**
   - 補足：アプリは有利を N から計算していないため、HEAD のコードで直接は確かめられない。J の式（開発者の説明）から判定した。

---

## §7 設計卓への原稿（followup の状態更新・新しい起票の依頼）

**★`followup-backlog.md` は編集していない。** 原稿として並べる。

- **新しい起票の候補**：`setplay-notice-strictmode-auto-open`
  - 発生元：`M47-01`（本書 §6-3）
  - 中身：制約の告知の初回の自動表示が、開発サーバでは出ない（StrictMode の 2 回呼びと、初期化関数の中での保存が重なるため、と推測）。本番ビルドでの再現は未確認。
  - 再開に必要な条件：本番ビルド（`vite preview` または埋め込みバイナリ）で初回に開くかを確かめる。
  - 記録日・状態：2026-09-26 ・未着手
- **overview の是正の依頼**（本書 §6-6）：`M47-overview` §4.2 と §4.4 の問い 1 の「1＝持続の出始め（有利が大きい）」は向きが逆（有利は N が大きいほど増える＝§4.5 の J の式）。受理の手番で直すか、注記を付けてほしい。
- **状態の更新**：なし（本サブは followup を閉じない）。

---

## §8 教訓（`retrospective-log` 行き）

- 開発サーバ（StrictMode）で撮る画面は、本番と挙動が違うことがある。**初回だけ出る部品は、開発サーバで「出ない」ことをもって不具合と断定しない**（本書 §6-3 は推測として書いた）。
- 汚連携モードの画像を撮ったことで、並び順の語の食い違い（§6-2）が見えた。**モードで出し分ける画面は、両方のモードを撮る。**

---

*以上、M47-01 報告。*
