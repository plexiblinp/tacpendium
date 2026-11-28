# M44-04 完了報告 — 仮想コントローラの技ボタンのラベルをプリセットの表記にする

| 項目 | 内容 |
|------|------|
| 作業ID | **M44-04** |
| 指示書 | `docs/instructions/M44-04-virtual-controller-preset-labels.md` **v1.0.0** |
| チェックリスト | `docs/instructions/reviews/M44-04-review-checklist.md` **v1.0.0** |
| CHANGE | `CHANGE-241`（起票済み。**設計書本体は触っていない**） |
| 実施日 | 2026-09-23 |
| 着手基点 | `67fcf0c`（Merge pull request #270） |
| ブランチ | `claude/affectionate-galileo-a3ff2v` |
| 採った案 | **案 C ＋ 見せ方 (a)**（§1。開発者が段 0 の材料を見て決めた） ⇒ **★実機確認のあと案 A へ切り替えた（§10 追補）** |
| マイグレ消費 | **0 本** ／ スキーマ変更 **0** ／ Go の変更 **0** ／ 新規依存 **0** |

---

## 1. 開発者の決定の記録（指示書 §3.3 ／ §7.1-1）

**Plan の承認のあと、製品コードに触れる前に「段 0」で材料を作り、AskUserQuestion で 4 点を聞いた。** 比較画像 5 枚（§2.3）は設問の直前に開発者へ送った。

**設問の文面（逐語・レビュー 中-1 を受けて追記）**

- 問 1（前置き）：「【段 0 の実測（リュウ・キャミィ・ブランカ／6 タブ／計 132 ボタン）】• 案C：プリセットの表記に置き換わるのは 49 ボタン（numeric）。残り 83 は表記が無く公式名のまま＝混在する（SA・キャラ固有状態タブは大半が公式名）。• 高さ（幅 390）：案C は 28 ボタンが低くなり、**高くなるのは 1 ボタンだけ（CA 真・昇龍拳 → 236236K (CA)、40→46px）**。案A は 49 ボタンが高くなる（例 40→46、46→62、62→78px）。幅 1280：案C は増加 0、案A は増加 61。• 注意点：案C では、同じタブに同じラベルが並ぶことがある。例：リュウ／ケンの 竜巻旋風脚 と 空中竜巻旋風脚 がどちらも 214K。seed 全体で必殺技の系統に 8 組ある（キンバリー 3 組、ジュリ・ルーク 2 組 等）。案 C を続けますか、案 A に切り替えますか？」
  - 選択肢：「案 C を続ける (Recommended)」＝ラベルそのものをプリセットの表記にする。**縦幅はほぼ増えず**、多くの技でむしろ縮む。正式名はツールチップと読み上げ名に残す ／ 「案 A に切り替える」＝技名の下に表記を小さく添える。技名は失われないが、表記のある技はすべて 1 行分高くなる（幅 390 で 49 ボタン）
- 問 2：「案 C の場合、長い表記の見せ方はどれにしますか？（実測では、はみ出すボタンはどの案でも 0 件。差が出るのは行数だけ）」
  - 選択肢：「(a) 2行で打ち切り＋ツールチップ (Recommended)」＝表記のラベルは最大 2 行とし、超えた分は … で省略する。title で公式名を出す。**高くなるのは 1 ボタンのみ**で、2 行を超える表記は現 seed に無い ／ 「(b) 文字を小さく」＝表記のラベルだけ 0.65rem にする。高さの増加は 0 だが、同じタブで文字サイズが混ざる ／ 「(c) 折り返しを許す」＝いまと同じ折り返し。高くなるのは 1 ボタン。上限が無いため、カスタムで長い表記を入れると伸びる
- 問 3：「必殺技の系統ボタンのラベルはどう決めますか？（系統は技ごとの表記を持たないため、規則が要る）」
  - 選択肢：「強度を畳んで揃えば置換 (Recommended)」 ／ 「系統ボタンはいまのままにする」
- 問 4：「同じタブに同じ表記が並ぶ場合（214K が 2 つ等）はどうしますか？」
  - 選択肢：「重複した分は公式名に戻す (Recommended)」 ／ 「そのまま表記を出す」

**⇒ 「幅 390 で 1 ボタンだけ 40 → 46px になる」ことは、問 1 と問 2 の両方で明示したうえで (a) が選ばれている**（チェックリスト §9「縦幅が増えた」に関わる事実の記録）。

**回答（逐語）**

| # | 問 | 回答（逐語） | as-built |
|---|---|---|---|
| 1 | 案 C を続けるか、案 A に切り替えるか | **「案Cを続ける。固有状態技についても何らかの対処はしたいが、いったんスコープ外」** | 案 C。**★「固有状態技の対処」は本サブでは扱わない**（§8 の原稿 1） |
| 2 | 長い表記の見せ方 (a)/(b)/(c) | **「(a) 2行で打ち切り＋ツールチップ」** | 表記のラベルに限り `line-clamp-2` ＋ `title`（公式名） |
| 3 | 必殺技の系統ボタンのラベル | **「強度を畳んで揃えば置換。例外として、terryのラウンドウェイブのような技（強しか強度がない、弱中ODはパワーウェイブとなる技）は、236HPとして出す。実装が難しければ相談。」** | §3.3 の規則。**★ラウンドウェイブは seed 上「強度を持たない 1 技の系統」（`round_wave`）であった。⇒ 「1 技なら畳まずにそのまま出す」の規則だけで `236HP` になり、特別扱いは要らなかった**（相談は不要と判断） |
| 4 | 同じタブに同じ表記が並ぶ場合 | **「そのまま表記を出す」** | 重複の解消はしない（`214K` が地上版と空中版で 2 つ並ぶ等） |

---

## 2. 段 0 — 案を決めるための材料（指示書 §3.3 の 1〜7）

### 2.1 使い捨てスタック（**開発者の実 DB・E2E スタックとは別**）

- バックエンドはスクラッチパッドでビルドし、DB（`s0.db`）・設定もスクラッチパッドに置いた。ポートは **47361 ／ Vite 5182**（E2E の 47390 / 5273 ・開発既定の 47318 / 5173 を避けた）。
- カスタムプリセット 1 つ（`numeric` 基）を API で作り、リュウの 4 技を書き換えた（`弱236P(飛び道具)` ／ `前中P` ／ `超必殺1ゲージ目の飛び道具` ／ `6HP→2段目`）。
- 計測は Playwright のスクリプト（スクラッチパッド・コミットしていない。全文は §A.1）で、**ソースは変えずにブラウザ内で DOM のテキストだけ差し替えて**取った。

### 2.2 実測（リュウ ／ キャミィ ／ ブランカ、6 タブ、計 **132** ボタン）

**置き換わる数**（幅 1280 ／ 模擬の表記）

| プリセット | 置き換わる | 公式名のまま（混在） |
|---|---|---|
| `numeric` | 49 | 83 |
| `srk` | 49 | 83 |
| カスタム（`numeric` 基） | 48 | 84 |

**高さ**（現行のラベルと比べたボタン数）

| 幅 | 見せ方 | 1 行に収まらない | 高くなる | 低くなる | はみ出す |
|---|---|---|---|---|---|
| 1280 | いま | 17 | — | — | 0 |
| 1280 | 案 C（(a)(b)(c) とも） | 17 | **0** | 0 | 0 |
| 1280 | 案 A | 17 | **61** | 0 | 0 |
| 390 | いま | 117 | — | — | 0 |
| 390 | 案 C (c) 折り返しを許す | 92 | 1 | 28 | 0 |
| 390 | **案 C (a) 2 行で打ち切り** | **92** | **1** | **28** | **0** |
| 390 | 案 C (b) 文字を小さく | 81 | 0 | 31 | 0 |
| 390 | 案 A | 117 | **49** | 0 | 0 |

- **幅 390 で高くなる 1 件** ＝ リュウ SA タブの `CA 真・昇龍拳` → `236236K (CA)`（40 → 46px）。**全角の公式名は 1 行に収まるが、半角の表記は単語として折り返すため 2 行になる。**
- **表記の文字数**（置き換わるものだけ・異なり 31 種）＝最大 **29**（`レイザーエッジスライサー(フーリガンコンビネーション派生)`）。分布は 2 字 1 ／ 3 字 10 ／ 4 字 7 ／ 5 字 2 ／ 6 字 3 ／ 12 字 2 ／ 13 字 5 ／ 29 字 1。上位 10 は `236236P (SA3)` ／ `236236P (SA1)` ／ `236236K (SA3)` ／ `236236K (SA1)` ／ `214214P (SA2)` ／ `236236P (CA)` ／ `236236K (CA)` ／ `6K+K+K` ／ `63214K` と続く（`numeric` と `srk` で同一）。
- **全キャラの見込み**（seed の SQL を読んで数えた。対象は category が unique ／ target_combo ／ special ／ super_art ／ critical_art の 1,513 技）
  - `numeric` の表記なし＝**692**（special 464 ／ target_combo 118 ／ unique 68 ／ super_art 42）。`srk` の表記なし＝**683**。
  - 必殺技の系統ボタンは、畳み規則で **187 系統中 185** が置き換わる見込み。
  - **同じタブに同じ表記が並ぶ系統＝8 組**（kimberly 3 組 ／ juri 1 組 ／ ken 1 組 ／ ryu 1 組 ／ luke 2 組。例＝`214K` が 竜巻旋風脚 と 空中竜巻旋風脚）。unique ／ TC ／ SA・CA では **0 組**。

### 2.3 比較画像（段 0。列は左から いま ／ 案C 折り返し ／ 案C(a) ／ 案C(b) ／ 案A）

- `docs/progress/M44-04-shots/stage0-390-special-3.png`（必殺技・numeric）
- `docs/progress/M44-04-shots/stage0-390-super-art-3.png`（SA・表記あり／なしの混在）
- `docs/progress/M44-04-shots/stage0-390-unique-3.png`（特殊技）
- `docs/progress/M44-04-shots/stage0-390-super-art-6.png`（SA・カスタムの長い表記）
- `docs/progress/M44-04-shots/stage0-1280-special-6.png`（必殺技・カスタムで弱だけ書き換え → 系統は公式名のまま）

### 2.4 §3.3 の各項への答え

| # | 問 | 答え |
|---|---|---|
| 1 | `M44-01` 報告の現況は HEAD でも成り立つか | **成り立つ。** ラベルは `DirectSpecPanel.tsx` の `m.nameJa ?? m.code` と `SpecialMovePanel.tsx` の `fam.nameJa ?? fam.family`。`nameJa` は `internal/repository/move/queries.go` で `official_ja_move` に固定。★タブは 8 枚あり、`DirectSpecPanel` を共通技タブも使っている |
| 2 | 画面側だけで解決できるか | **できる。** 既存の `usePresetAliases`（`GET /api/presets/:id/aliases`）＋ `useConfig`（`defaults.presetId`）＋ `usePresets`（`basePresetCode`）で足りた。**⇒ バックエンドに触れていない** |
| 3 | 長さの実測 | §2.2 |
| 4 | 収まらないときの見せ方 | §2.2 ・ §2.3。開発者が (a) を選んだ |
| 5 | 系統ボタン | §1 の 3 と §3.3 |
| 6 | 表記が無い技の数・混在の見え方 | §2.2 ・ `stage0-390-super-art-3.png` |
| 7 | E2E がボタン名で技を引いている数 | **対象 6 タブの技ボタンを名前で引いている spec は 0 件**（すべて testid）。名前で引いているのは通常技タブの攻撃ボタンと、共通技タブの `前投げ`（`m12-05:67` ／ `m12-06:38`）だけで、どちらも対象外。系統ボタンの `toHaveText` 17 件（m30-02 ／ m30-05 ／ m30-06）は E2E の既定プリセット（`official_ja_move`）のままなら変わらない。**⇒ テストの引き方は変えなかった** |

---

## 3. 実装（as-built）

### 3.1 変更したファイル

| ファイル | 区分 | 内容 |
|---|---|---|
| `web/src/features/combo/moveLabel.ts` | **新規** | ラベル解決の純関数（`resolveMoveLabel` ／ `resolveFamilyLabel` ／ `collapseStrengthToken` ／ `labelAria` ／ `NO_ALIAS`） |
| `web/src/features/combo/hooks/useMoveAliasLookup.ts` | **新規** | 既定プリセットの表記を moveId で引く関数を返すフック |
| `web/src/features/combo/components/VirtualController/VirtualController.tsx` | 修正 | フックを 1 回呼び、6 タブのパネルへ渡す。**★共通技タブには渡さない** |
| `.../VirtualController/DirectSpecPanel.tsx` | 修正 | 省略可能な `labelOf` を足した。未指定なら従来の `nameJa ?? code` |
| `.../VirtualController/SpecialMovePanel.tsx` | 修正 | 系統ボタンと選択中の名前に `resolveFamilyLabel`。強度・変種・OD の読み上げ名も追随 |
| `.../VirtualController/ControllerButton.tsx` | 修正 | 省略可能な `title` ／ `clampLabel` を足した |
| `web/src/locales/ja.json` ／ `en.json` | 修正 | `controller.presetLabelAria`（`{{label}}（{{official}}）` ／ `{{label}} ({{official}})`）。★当初は `controller.direct.aliasAria` に置いたが、必殺技パネルも使うためレビュー 低-2 で `controller` 直下へ移した |
| `web/src/features/combo/moveLabel.test.ts` | **新規** | 純関数の単体テスト 15 件 |
| `.../VirtualController/VirtualController.presetLabels.test.tsx` | **新規** | 部品テスト 9 件（うち 2 件はレビュー 低-7 で足した読み込み失敗の分岐） |
| `web/src/features/combo/inputResolution.ts` | 修正 | `SpecialFamily.nameJa` の注記を as-built へ直した（レビュー 高-1。コードの変更なし） |
| `web/e2e/m44-04-vc-preset-labels.spec.ts` | **新規** | E2E 7 件 |
| `docs/progress/M44-04-shots/`（PNG 13 枚） | **新規** | 段 0 の比較 5 枚 ／ as-built 8 枚（`M44-01-mock/` と同じ置き方） |

**`git diff --stat 67fcf0c`**（実装とテストのコミット 3 本の時点。完了報告と画像は含まない）

```text
 web/e2e/m44-04-vc-preset-labels.spec.ts            | 239 +++++++++++++++++++++
 .../VirtualController/ControllerButton.tsx         |  25 ++-
 .../VirtualController/DirectSpecPanel.tsx          |  27 ++-
 .../VirtualController/SpecialMovePanel.tsx         |  31 ++-
 .../VirtualController.presetLabels.test.tsx        | 237 ++++++++++++++++++++
 .../VirtualController/VirtualController.tsx        |  26 ++-
 web/src/features/combo/hooks/useMoveAliasLookup.ts |  54 +++++
 web/src/features/combo/moveLabel.test.ts           | 134 ++++++++++++
 web/src/features/combo/moveLabel.ts                | 104 +++++++++
 web/src/locales/en.json                            |   3 +-
 web/src/locales/ja.json                            |   3 +-
 11 files changed, 869 insertions(+), 14 deletions(-)
```

- **新規ファイル 5 本は `+` だけ**（deletions 0）。作る前に `ls` で同名が無いことを確かめた（`E-225`）。
- deletions 14 行は既存 6 ファイルの置き換え行であり、テストの削除は無い。

**レビュー取り込み後（`f6c1c85`）の `git diff --stat 67fcf0c -- web`**

```text
 web/e2e/m44-04-vc-preset-labels.spec.ts            | 250 +++++++++++++++++++
 .../VirtualController/ControllerButton.tsx         |  25 +-
 .../VirtualController/DirectSpecPanel.tsx          |  27 +-
 .../VirtualController/SpecialMovePanel.tsx         |  30 ++-
 .../VirtualController.presetLabels.test.tsx        | 275 +++++++++++++++++++++
 .../VirtualController/VirtualController.tsx        |  26 +-
 web/src/features/combo/hooks/useMoveAliasLookup.ts |  58 +++++
 web/src/features/combo/inputResolution.ts          |   7 +-
 web/src/features/combo/moveLabel.test.ts           | 134 ++++++++++
 web/src/features/combo/moveLabel.ts                | 104 ++++++++
 web/src/locales/en.json                            |   3 +-
 web/src/locales/ja.json                            |   3 +-
 12 files changed, 927 insertions(+), 15 deletions(-)
```

- 新規 5 本は引き続き `+` だけ。増えた deletions 1 行は `inputResolution.ts` の注記の置き換え（高-1）である。

### 3.2 表記の解決の順（`DES-004` §5.3 と一致）

**当該プリセット → `base_preset_code` のプリセット → `official_ja_move`（＝`nameJa`） → `moves.code`**。前の 2 段は `useMoveAliasLookup`、後の 2 段は `resolveMoveLabel` の `nameJa ?? code` が受け持つ。バックエンドの `internal/service/notation/resolver.go:134-184` と同じ順である。

- **既定が `official_ja_move`（初期値）のときは、別名の取得そのものを省く。** ⇒ 見た目も通信も着手前と同一になる（部品テストで「別名のクエリが作られない」ことを確かめている）。
- 読み込み中・取得失敗のときは、いまのラベルのままにする。押したときに入る技は変わらない。
- 空の表記は「無い」と同じに扱い、次の段へ落とす。
- **★実際には `base_preset_code` の段はほぼ効かない。** カスタムプリセットは作成時に基の表記を全件コピーする（`CopyAliasesTx`）。また、段 0 では、基に表記が無い技（`denjin_charge_hadoken`）を含めた更新が 400 になり、その 1 件を外すと通った（**推測**：基に無い技へ表記を足す経路は API に無い）。**規則に揃えるために実装したもの**である。

### 3.3 必殺技の系統ボタンの規則（開発者の選択）

系統の通常変種のうち、**なし ／ 弱 ／ 中 ／ 強**（OD は除く）の技の表記から決める。

1. 1 技でも表記が無ければ、いまのラベル（系統の公式名）のままにする。
2. 在るのが 1 技だけなら、**畳まずに**そのまま出す（terry `round_wave` → `236HP`）。
3. 2 技以上なら強度トークンを畳み（`LP/MP/HP → P`、`LK/MK/HK → K`）、1 つに揃えばそれを出す（`236LP/236MP/236HP` → `236P`）。揃わなければ、いまのラベルのままにする。

選択中の名前（`recipe-special-selected-name`）にも同じ値を使い、`title` は公式名にした。

### 3.4 アクセシブルネームとツールチップ（指示書 §4.1「正式な技名を失わない」・§4.2）

- **表記に置き換わったボタン**＝`aria-label` を `「表記（公式名）」`（例 `6MP（鎖骨割り）`）にし、`title` を公式名にした。見える文字列が名前に含まれるので label-in-name を満たし、正式名も失わない。
- **置き換わらないボタン**＝着手前と同一（`title` なし・読み上げ名は公式名）。
- **⇒ E2E の既定（`official_ja_move`）では、すべてのボタンが着手前と同一になる。** 既存の spec とユニットテストの期待値は 1 つも変えていない。

### 3.5 縦幅（(a) の実装）

表記に置き換わったラベルにだけ `line-clamp-2 [overflow-wrap:anywhere]` を掛ける。**公式名のラベルには掛けない**（いまの見た目を変えないため）。`overflow-wrap:anywhere` は、`236236P(hold)` のような半角の連続が 1 語として横へ溢れるのを防ぐ（段 0 の見込みで幅 390 のとき 7 件）。

### 3.6 否定形確認（指示書 §4.5）

`VirtualController/` と `moveLabel.ts` で `nameJa ?? ` を走査した（テストを除く）。**5 件ヒットし、残っているのはいずれも正当なもの**である。

| 箇所 | 残す理由 |
|---|---|
| `DirectSpecPanel.tsx:53`（コメント） | 共通技タブ（`labelOf` 未指定）の既定の説明 |
| `moveLabel.ts:12` ・ `:35`（コメント） | 解決の後 2 段の説明 |
| `moveLabel.ts:37` | 解決の後 2 段（`official_ja_move` → `code`）そのもの |
| `moveLabel.ts:76` | 系統の公式名（畳めないときのフォールバック先） |

**`DirectSpecPanel` ／ `SpecialMovePanel` の中に、ラベルを公式名で決め打ちする式はもう無い。**

---

## 4. テスト

### 4.1 指示書 §5 の表との対応

| §5 の行 | テスト |
|---|---|
| 既定のプリセットを切り替えると 6 タブのラベルが変わる ／ 表記が無い技はいまのラベル | 部品「★既定を numeric にすると…」（6 タブすべてで表記と公式名の両方を確かめる） ／ E2E「★既定を numeric にすると 6 タブのラベルが表記になり…」＋「未分類タブ(ブランカ)も表記になる」 |
| カスタムプリセット | 部品「カスタムプリセットを既定にすると…無い技は基の表記」 ／ E2E「カスタムプリセットを既定にすると、その表記が出る」 |
| 高さ（幅 1280 と 390 で実測） | E2E「★ボタンの縦幅を増やさない(幅 1280)」「(幅 390)」 ／ 部品「★表記のラベルだけ 2 行で打ち切る」 |
| 入力（押したときに入る技が変わらない） | 部品「★★最重要ゲート…」（6 タブ × 公式・numeric で moveId 列が同一＝`[40, 160, 31, 50, 172, 180]`） ／ E2E「★★ラベルが変わっても、押したときにレシピへ入る技は変わらない」 |
| バックエンド | **触れていないため該当なし**（Go の全数は §4.3 で非回帰を確認した） |
| 破壊確認 | §4.2 |

### 4.2 破壊確認（指示書 §5 最終行）

`VirtualController.tsx` の `aliasLookup` を一時的に `null`（＝公式名へ戻す）にして、部品テストを回した。

```text
   ✓ … 既定が official_ja_move(初期値)なら、6 タブとも いまのラベルのまま・別名を取りに行かない
   × … ★既定を numeric にすると、6 タブのラベルが変わる(表記の無い技は公式名のまま)
   × … ★正式名を失わない: ツールチップは公式名、読み上げ名は「表記（公式名）」
   × … ★表記のラベルだけ 2 行で打ち切る(縦幅を増やさない＝開発者の選択 (a))。公式名には掛けない
   ✓ … 共通技タブは対象外: 表記が在ってもラベルは変わらない
   ✓ … ★★最重要ゲート: ラベルが変わっても、押したときに入る技は変わらない
   × … カスタムプリセットを既定にすると、その表記が出る。無い技は基(base_preset_code)の表記
      Tests  4 failed | 3 passed (7)
```

- **ラベルのテスト 4 本が赤くなった。** 緑のまま残った 3 本は、もともと公式名を期待するテスト（公式表記・共通技タブ・入る技）である。
- 確認後はファイルを元に戻した（`git diff` が空であることで確かめた）。

### 4.3 全数（出力はファイルへ全量を落として数えた。パイプで切っていない）

| 対象 | コマンド | 結果 |
|---|---|---|
| Go | `go test ./... > gotest.txt 2>&1; echo EXIT=$?` | **`EXIT=0`**。`^--- FAIL` **0 件**、`^ok ` **60** パッケージ |
| Vitest | `pnpm test -- --run > vitest.txt 2>&1` | **`EXIT=0`**。実装時＝`Test Files 236 passed (236)` ／ `Tests 2996 passed (2996)`。**レビュー取り込み後＝`Tests 2998 passed (2998)`**（+2 は低-7 のテスト） |
| 型検査 | `pnpm lint`（＝`tsc --noEmit`） | **`EXIT=0`** |
| import 順 | `bash scripts/check-import-order.sh` | **`EXIT=0`**。「現在 98 ファイル / ベースライン 98 ファイル … 違反なし」 |
| E2E（本サブ） | `make e2e-only P=m44-04` | **`EXIT=0`**。`7 passed (44.1s)` |
| E2E（全数） | `make e2e > e2e-full.txt 2>&1` | §4.4 |

### 4.4 E2E 全数

| 回 | 時点 | 結果（逐語） | ✓ 行 ／ ✘ 行 ／ retry | 本サブの spec |
|---|---|---|---|---|
| 1 | 実装後（`39dc2cf`） | `371 passed (8.7m)` ／ `E2E_EXIT=0` | 371 ／ 0 ／ 0 | 7 本すべて ✓ |
| 2 | **レビュー取り込み後（`f6c1c85`）** | **`371 passed (8.5m)` ／ `E2E_EXIT=0`** | **371 ／ 0 ／ 0** | **7 本すべて ✓** |

- 出力はファイルへ全量を落とし、`grep -cE "^\s+✓"` ／ `"^\s+✘"` ／ `"flaky|retry #"` で数えた。
- 仮想コントローラを触る既存 spec（`m12-05` ／ `m12-06` ／ `m15-03` ／ `m17-03` ／ `m21-06` ／ `m30-01`〜`m30-06` ／ `m37-02` 等）も、すべて ✓ の行に在る。**既定プリセット（`official_ja_move`）ではラベルが変わらないため、期待値を変えた spec は 0 本**（チェックリスト §3「E2E の期待値を変えた箇所」は該当なし）。

### 4.5 高さの実測（E2E のログ・リュウ・6 タブの技ボタン合計）

```text
[M44-04 高さ 幅1280] 合計 official=1440 numeric=1440
[M44-04 高さ 幅390] 合計 official=1602 numeric=1590
  special/recipe-special-family-aerial_tatsumaki_senpu_kyaku: 46 → 40
  special/recipe-special-family-hashogeki: 46 → 40
  special/recipe-special-family-high_blade_kick: 46 → 40
  super-art/recipe-direct-ca_shin_shoryuken: 40 → 46
```

- **幅 1280 で高くなるボタンは 0 件。幅 390 では 1 件（`CA 真・昇龍拳` → `236236K (CA)`）で、合計は 12px 減った。**
- 1 件が高くなるのは、段 0 で開発者に示した（§2.2）うえで (a) が選ばれた結果である。**2 行を超えるボタンは無い**（E2E が「公式名の 2 行ボタンの高さ」を上限として全ボタンを確かめている）。

---

## 5. モックと見比べたスクリーンショット（指示書 §7.1-5）

`docs/progress/M44-04-shots/sheet-{390,1280}-{unique,special,super-art,character-state}.png`（計 8 枚）。各画像は 3 列で、左から **既定＝公式表記（いまと同一）** ／ **既定＝numeric** ／ **既定＝カスタム（numeric 基・一部書き換え）**。

- **組み込み**＝`numeric` の列。モック `M44-01-mock/vc-buttons.html` の案 C（`236P` ／ `623P` ／ `214K` ／ `6MP` ／ `6HP` ／ `[電刃錬気]波動拳`）と同じ形で出ている（`sheet-390-special.png` ・ `sheet-390-unique.png`）。
- **カスタム**＝`超必殺1ゲージ目の飛び道具` が 2 行に収まっている（`sheet-390-super-art.png`）。弱だけ書き換えた波動拳の系統は、畳めないため公式名のままである（`sheet-390-special.png`）。
- **表記が無い技の混在**＝SA タブ・キャラ固有状態タブ（`sheet-390-super-art.png` ・ `sheet-390-character-state.png`）。

---

## 6. `CHANGE-241` §2 と as-built の差

| # | §2 の反映案 | as-built | 差 |
|---|---|---|---|
| a | 6 タブのラベルを既定プリセットの表記に。カスタムにも効く。表記が無い技はいまのラベル | そのとおり | **足した細部**：必殺技の系統ボタンの畳み規則（§3.3） ／ 読み上げ名 `表記（公式名）` と `title`（§3.4） ／ 既定が公式表記のときは取得しない |
| b | 縦幅を増やさない。長い表記の扱いは as-built で決める | **(a) 2 行で打ち切り＋ツールチップ**。幅 390 で 1 件だけ 40 → 46px（§4.5） | **「増やさない」は合計・2 行上限で満たすが、1 ボタン単位では 1 件だけ増える**。開発者はこれを見たうえで (a) を選んだ |
| c | 案 A への切り替え | 切り替えていない | なし（版上げ不要） |

- **★効く面は 2 つある**（レビュー 中-2 を受けて追記）。`VirtualController` は **コンボの新規登録・編集**（`ComboEditor` → `RecipeBuilder`）と **セットプレイのレシピ編集**（`web/src/features/setup/components/SetupRecipeEditor.tsx`）の 2 面が共有している。解決はコンポーネントの内側の 1 か所（`useMoveAliasLookup`）で行っているため、**セットプレイの編集でも技ボタンのラベルが既定プリセットの表記になる。** **推測**：指示書は面を限定しておらず、両面で同じボタンが違う名前で出るほうが混乱する。⇒ 意図どおりと判断した（設計卓の確認を求める）。セットプレイ面の E2E は足していない。部品テストは面を問わず `VirtualController` 単体を見ている。`CHANGE-241` の反映（`DES-005` §6）と説明書の追随では、この 2 面を範囲として書くこと。
- **★設計書で失効する記述**（設計卓の反映の手番へ）＝`DES-004` §5.3 の末尾（`04-notation-spec.md:691`）が「技を識別するラベル（`name_ja`）は常に `official_ja_move` で解決し、これは意図的である」としている。**仮想コントローラの 6 タブについては、本サブでこの前提が変わった。** ただし API の `nameJa` そのものは今も `official_ja_move` 固定である。**⇒ 「API の `nameJa` は固定」「仮想コントローラのボタンは既定プリセット」の 2 つに書き分けることになる。**

---

## ■ 併せて更新が要るもの

**何を更新するか**（本節は Phase A の時点で書いた。**実施の状態は §9 に書く**）

- **消費した番号**＝CHANGE 番号の新規消費は **なし**（`CHANGE-241` は起票済み）。マイグレは **0 本**（次は `000010` のまま）。**⇒ registry・ボード §2.1 ／ §2.2 ／ §2.4 の写しを直す必要は無い。**
- **版を上げた文書**＝**なし**（設計書・指示書・チェックリストの版は変えていない）。
- **設計書（設計卓の手番）**
  - `DES-005` §6＝`CHANGE-241` §2 の反映（§6 の差を含める）。
  - **`DES-004` §5.3 末尾（`04-notation-spec.md:691`）の失効候補**（§6）。
  - `DES-005` §6.8 の test-id＝**増減なし**（新しい testid は足していない）。
- **説明書の追随の候補**（`docs/usermanual/tacpendium-readme.html`）
  - プリセットの章（`:658` 付近）に 1〜2 文足す。内容は「設定の既定のプリセットは、仮想コントローラの技ボタンの名前にも効く」と「ボタンにカーソルを合わせると公式の技名が出る」の 2 点。効くのは特殊技・ターゲットコンボ・必殺技・SA・未分類・キャラ固有状態の 6 タブで、共通技・通常技は変わらない。**コンボの登録・編集とセットプレイの編集の両方**に効く（§6）。
  - 仮想コントローラの説明の図（あれば）は、既定が公式表記なら見た目が変わらないため差し替えは不要。
- **`progress-log.md` の索引行**（Phase D）と **設計伝達レポート**（`/design_handover_report M44-04`）。

---

## 7. 推測で進めた箇所（`AGENTS.md` §9）

- **推測**：タブの並べ方・testid・押したときの moveId は、指示書の「変えない」の範囲と読んだ。**⇒ 1 つも変えていない。**
- **推測**：`base_preset_code` の段（§3.2）は、実データではほぼ効かないが、`DES-004` §5.3 と揃えるために実装した。取得は、カスタムプリセットの基が公式表記以外のときだけ 1 本増える。
- **推測**：`title`（ツールチップ）は、置き換わったボタンだけに付けた。公式名のボタンに同じ文字列の `title` を付けても情報が増えないためである。
- **推測**：ラッシュ版（特殊技タブのトグル ON）は、見えるラベルを `表記(ラッシュ)`、読み上げ名を `表記（公式名） ラッシュ版` にした。

---

## 8. 残課題（設計伝達レポート §4 へ移す §J 行の原稿）

**★`followup-backlog.md` は編集していない**（`D-838`）。

1. **ID**：`vc-character-state-moves-without-preset-alias`
   - **発生元**：`M44-04`（本報告 §1 の回答 1 ・ §2.2）
   - **未解消の理由**：開発者の逐語「固有状態技についても何らかの対処はしたいが、いったんスコープ外」。**キャラ固有状態タブの技（`[電刃錬気]波動拳` 等）は、組み込みプリセットに表記がほとんど無い**（リュウは 9 技中 8 技が公式名のまま）。プリセット側の生成規則（`internal/seedgen/generate_m2002.go`）で表記を足すか、画面側で状態の接頭辞と基の技の表記を組み合わせるか、は未決。
   - **再開に必要な条件**：開発者が対処の方向（seed の表記を足す ／ 画面で合成する ／ 別案）を決める。
   - **記録日・状態**：2026-09-23・未着手（スコープ外として持ち越し）
2. **ID**：`vc-duplicate-preset-labels-in-tab`（**情報のみ・対処しない決定済み**）
   - **発生元**：`M44-04`（本報告 §2.2・§1 の回答 4）
   - **未解消の理由**：同じタブに同じ表記が並ぶ系統が seed 全体で 8 組ある（`214K` が地上版と空中版で 2 つ等）。開発者は「そのまま表記を出す」を選んだ。区別は `title` と読み上げ名の公式名でしか付かない。
   - **再開に必要な条件**：利用者から区別がつかないという声が出たとき。
   - **記録日・状態**：2026-09-23・対処しない（記録のみ）

---

## 9. レビュー・取り込み・記録（Phase B 以降）

- **レビュー報告書**：`docs/progress/m44-04-review.md`（fresh subagent・読み取りのみ）。**末尾に「取り込み結果（自動トリアージ）」節**。
- **集計**：**高 1 ／ 中 2 ／ 低 7 ＝ 全 10 件。採用 9 ／ 不採用 1（低-6）。「高」の不採用は 0 件。再レビュー往復 0 回（上限 2）。**
- **取り込みコミット**：`f6c1c85`。主な変更は、`SpecialFamily.nameJa` の注記の失効是正（高-1）、設問の逐語と 2 面への波及の追記（中-1 ／ 中-2）、基の取得失敗で当該の表記を巻き添えにしないようにした挙動の修正とテスト 2 本（低-7）。
- **不採用 1 件（低-6）の理由**：ステップ一覧に testid が無い。既存 spec も `ol > li` で引いている。testid の新設はエディタ本体（`M44-03` の射程）へ手を入れることになる。
- **設計伝達レポート**：`docs/handover/design-reports/20260923-m44-04-design-exceptions.md`（§2 契約違反の独自判断＝0 件）。
- **派生資料**：`check-derived-docs.sh` が `code-facts` ／ `docs-map` ／ `retrospective-digest` を「陳腐化の疑い」と出す（情報提供型・EXIT=0）。**本サブでは再生成していない**（源泉の差分は他レーンの分も含み、再生成するとマージで競合しやすい。再生成は設計卓の手番）。

**Phase D（実施後に書いた）**

- `docs/progress/progress-log.md` の末尾へ **`### M44-04` の索引行を追記済み**。
- 完了報告・レビュー報告・設計伝達レポート・索引行を**すべて書き終えた後に**、次の検査を回した。

| 検査 | 結果 |
|---|---|
| `check-artifact-integrity.sh`（1 本目） | `EXIT=0`・違反なし |
| `check-progress-log-index.sh` | `EXIT=0`・「検査した 132 件すべてが progress-log に現れる」 |
| `check-md-emphasis.sh docs/progress/M44-04-completion-report.md docs/progress/m44-04-review.md` | `EXIT=0`・「検出: 0 行」 |
| `check-doc-inventory.sh` | `EXIT=0`・「型に無いファイルなし」（画像フォルダ `M44-04-shots/` は直下ではないため走査の対象外。置き方は `M44-01-mock/` と同じ） |
| `check-stop-discipline.sh` ／ `check-doc-refs.sh` ／ `check-enum-sync.sh` ／ `check-browser-storage-keys.sh` ／ `check-instruction-format.sh` ほか常設 | すべて `EXIT=0`（`check-release-*` の 2 本は `dist/release` が無いため対象外） |

---

## 10. 追補 — 開発者の実機確認を受けた見せ方の変更（2026-09-23）

> **★§1〜§9 は案 C の時点の記録として残す（歴史記録は書き換えない）。現在の as-built は本節である。**

### 10.1 開発者の依頼（逐語）

> 指示通りの実装でしたが、実機で動かした結果の修正依頼です。本マイルストーンの原型となったモックでは、問題なさそうに見えたのですが、実データ＋実機で確認してみると、今の表記だと技によってはわかりにくいことが見えてきました。
> 1. 通常技と同じように技＋プリセットの小さい表記の形にしてもらえますか？縦幅が増えてもいいです。
> 2. 仮想コントローラで入力した時に入力ボタンの下に、縦方向に入力した技が出てくる部分、編集、削除が出来るところについてです。ここも公式日本語の横にプリセットを出してもらえますか？
> 3. 仮想コントローラ上部のレシピはそのままプリセット表記だけで出してもらえますか？

**追加で確かめた点**（AskUserQuestion の回答）

| 問 | 回答 |
|---|---|
| 3 の上部のレシピ行（着手時点は公式名で出ていた）をどうするか | **「プリセット表記に変える」** |
| 効かせる画面の範囲 | **「両方の画面に効かせる」**（コンボ登録・編集 ／ セットプレイ編集） |

**⇒ `CHANGE-241` §2-c（案 A への切り替え）が発動した。**

### 10.2 as-built

| 面 | 見せ方 | 表記が無い技 | 既定が公式表記のとき |
|---|---|---|---|
| **技ボタン**（6 タブ） | **技名（公式名）の下に、表記を小さく**（通常技タブの「LP ／ 弱P」と同じ `subLabel`・`text-[0.65rem]`） | 技名だけ（1 段） | 技名だけ（着手前と同一） |
| 必殺技の系統ボタン | 系統の技名の下に、畳んだ表記（`236P`） | 系統の技名だけ | 同上 |
| 選択中の名前（`recipe-special-selected-name`） | 1 行で `技名 表記`（表記は灰色の小さい字） | 技名だけ | 同上 |
| **ステップ一覧**（コンボ ／ セットプレイ） | **技名の横に表記を小さく**（`text-xs text-gray-500`・testid `recipe-step-preset-alias`） | 技名だけ | 技名だけ |
| **上部のレシピ行**（コンボの `combo-editor-recipe-summary` ／ セットプレイ行の `setup-input-recipe-summary-N`） | **表記だけ**（例 `6MP > 236HP > 236236P (SA1) > 上段二連撃`） | 技名 | 技名（着手前と同一） |

- **ラッシュ版**（特殊技タブのトグル ON）は、1 段目を `公式名(ラッシュ)`、2 段目を**元技の表記**（例 `6MP`）にした。押して入る技は `DR > 6MP` 相当だが、ラッシュ版の技そのものは表記を持たない（seed）。⇒ 「どの技のラッシュ版か」を示す目印として元技の表記を出す（**推測**。レビュー 2 巡目 低-4）。
- **読み上げ名**＝見える順の `技名 表記`（i18n `controller.presetLabelAria` を `{{official}} {{alias}}` に変えた）。表記が無ければ技名だけ。
- **案 C で足した `title`（ツールチップ）と 2 行打ち切り（`clampLabel`）は外した。** 技名が見えるので要らない。**`ControllerButton` は着手前の形に戻し、`subLabel` に `overflow-wrap:anywhere` を足しただけである**（`236236P(hold) (SA1)` のような半角の連続を横へ溢れさせないため）。
- **押したときに入る技は不変**（部品テスト「★★最重要ゲート」＝6 タブ × 公式・numeric で moveId 列 `[40, 160, 31, 50, 172, 180]` が一致 ／ E2E でステップ一覧の技名を確認）。
- **縦幅は増える**（開発者が許した）。E2E の実測（リュウ・6 タブの技ボタン合計）＝**幅 1280：1440 → 1584px** ／ **幅 390：1602 → 1800px**。表記を持つボタンが 1 行分（40 → 46px 等）高くなる。同じ行に表記を持つボタンがあると、表記の無いボタンも行の高さに揃う。**横にはみ出すボタンは 0 件**（E2E が全ボタンで確かめている）。

### 10.3 変更したファイル（`git diff --stat 7e95310 -- web`・追補の 4 コミット＋注記の更新）

```text
 web/e2e/m44-04-vc-preset-labels.spec.ts            | 173 ++++++++++++---------
 web/src/features/combo/components/ComboEditor.tsx  |   6 +
 .../combo/components/RecipeBuilder.test.tsx        |  61 ++++++++
 .../features/combo/components/RecipeBuilder.tsx    |   7 +-
 .../combo/components/SetupInputRow.test.tsx        |  19 +++
 .../features/combo/components/SetupInputRow.tsx    |  10 +-
 .../combo/components/SetupRegistrationSection.tsx  |   5 +
 web/src/features/combo/components/StepRow.tsx      |  38 +++++
 .../VirtualController/ControllerButton.tsx         |  31 +---
 .../VirtualController/DirectSpecPanel.tsx          |  16 +-
 .../VirtualController/SpecialMovePanel.tsx         |  19 ++-
 .../VirtualController.presetLabels.test.tsx        | 107 ++++++-------
 web/src/features/combo/hooks/useMoveAliasLookup.ts |  11 +-
 web/src/features/combo/moveLabel.test.ts           |  61 ++++----
 web/src/features/combo/moveLabel.ts                |  42 +++--
 web/src/features/combo/utils.test.ts               |  11 ++
 web/src/features/combo/utils.ts                    |  13 +-
 .../setup/components/SetupRecipeEditor.test.tsx    |  49 ++++++
 .../setup/components/SetupRecipeEditor.tsx         |  11 ++
 web/src/locales/en.json                            |   2 +-
 web/src/locales/ja.json                            |   2 +-
 21 files changed, 469 insertions(+), 225 deletions(-)
```

（上は注記の更新 `a4d21bd` の前の値。同コミットは `inputResolution.ts` ／ `VirtualController.tsx` ／ `useMoveAliasLookup.ts` の注記だけを直した。）

- **`ComboEditor.tsx` に 6 行足した**（lookup を 1 回引き、セットプレイ行へ渡す）。**★行（`SetupInputRow`）の中で引かなかったのは、行が保存経路を叩かない（fetch 0 回）ことを床（`SetupInputRow.test.tsx:262`・fetch の全面監視。しかも同テストは QueryClientProvider を持たない）が固定しているためである。** `M44-03` の射程（タブの枠）には触れていない。
- **`useMoveAliasLookup` に「配列でない応答は表記なし」の防御を足した。** `ComboEditor` がこのフックを呼ぶようになり、fetch を一律にモックする既存テスト（`ComboEditor.preSaveDuplicate.test.tsx`）が `presets?.find is not a function` で 15 本落ちたことで気づいた。**実 API は常に配列を返すため、利用者の挙動は変わらない。**
- `formatRecipeLine(steps, moves, aliasLookup?)`＝第 3 引数は省略可能。**既存の呼び出しと単体テスト（`utils.test.ts` の既存 7 件）は無指定のまま不変。**

### 10.4 テスト

| 対象 | 結果 |
|---|---|
| 単体・部品（追補で足した・変えたもの） | `moveLabel.test.ts` 17 ／ `VirtualController.presetLabels.test.tsx` 8 ／ `RecipeBuilder.test.tsx` +3 ／ `SetupRecipeEditor.test.tsx` +2 ／ `SetupInputRow.test.tsx` +1 ／ `utils.test.ts` +1 |
| Vitest 全数 | **`EXIT=0`・`Test Files 236 passed (236)` ／ `Tests 3006 passed (3006)`** |
| 型検査 ／ import 順 | `tsc --noEmit` EXIT=0 ／ `check-import-order.sh`「違反なし」（1 度 `moveLabel.test.ts` の import 順で赤になり、直した＝`5b8a90a`） |
| E2E（本サブ） | `make e2e-only P=m44-04` **`8 passed`**（セットプレイ面の 1 本を足した） |
| E2E 全数 | §10.6 |

**破壊確認**：`useMoveAliasLookup` を常に null（＝表記を出さない）にして回した。

```text
   × SetupRecipeEditor — M44-04 追補: ステップ一覧のプリセット表記 > 既定が numeric なら技名の横に表記を添え、表記の無い技は技名だけ
   × M44-04: 技ボタン＝技名 ＋ 既定のプリセットの小さい表記 > ★既定を numeric にすると、6 タブの技名の下に表記が出る(表記の無い技は技名だけ)
   × M44-04: 技ボタン＝技名 ＋ 既定のプリセットの小さい表記 > 読み上げ名は見える順の「技名 表記」。表記が無い技は従来どおり技名だけ
   × M44-04: 技ボタン＝技名 ＋ 既定のプリセットの小さい表記 > カスタムプリセットを既定にすると、その表記が出る。無い技は基(base_preset_code)の表記
   × M44-04: 技ボタン＝技名 ＋ 既定のプリセットの小さい表記 > 読み込み中・取得失敗(useMoveAliasLookup) > ★基のプリセットの別名が取れなくても、カスタムの表記は出す(巻き添えにしない)
   × M44-04 追補: ステップ一覧と上部のレシピ行のプリセット表記 > 既定が numeric なら、ステップ一覧は技名の横に表記を添え、表記の無い技は技名だけ
   × M44-04 追補: ステップ一覧と上部のレシピ行のプリセット表記 > 既定が numeric なら、上部のレシピ行は表記だけ(無い技は技名)
      Tests  7 failed | 59 passed (66)
```

**3 面（技ボタン・ステップ一覧・上部のレシピ行）のテストがそろって赤になった。** 緑に残ったのは、もともと技名だけを期待するテスト（公式表記・共通技・入る技・当該の取得失敗）である。確認後はファイルを元に戻した（`git diff` が空）。

### 10.5 スクリーンショット（`docs/progress/M44-04-shots/addendum-{390,1280}-*.png`・計 12 枚）

各画像は 3 列で、左から **既定＝公式表記（いまと同一）** ／ **numeric** ／ **カスタム**（numeric 基・一部書き換え）。

- `addendum-*-vc-{unique,special,super-art,character-state}.png`＝技ボタン。
- `addendum-*-recipe.png`＝上部のレシピ行とステップ一覧。4 技を入力した状態（鎖骨割り ／ 強波動拳 ／ SA1 真空波動拳 ／ 上段二連撃）。
- `addendum-*-setup.png`＝セットプレイの編集画面。

### 10.6 E2E 全数

| 時点 | 結果（逐語） | ✓ 行 ／ ✘ 行 ／ retry | 本サブの spec |
|---|---|---|---|
| 追補の実装後（`5ce64a6`） | **`372 passed (8.4m)` ／ `E2E_EXIT=0`** | **372 ／ 0 ／ 0** | **8 本すべて ✓**（371 → 372 はセットプレイ面の 1 本の追加） |

- 出力はファイルへ全量を落とし、`grep -cE "^\s+✓"` ／ `"^\s+✘"` ／ `"flaky|retry #"` で数えた。
- **既存 spec の期待値の変更は 0 本。** ステップ一覧の文字列を見る既存 spec（`m17-03` ／ `m30-01` ／ `m30-02` ／ `m30-05` ／ `m30-06` ／ `m21-05` ／ `m21-06` ／ `m24-04`）は、`toContainText` で見ており、しかも既定プリセット（公式表記）で走る。⇒ 影響を受けない。

### 10.7 `CHANGE-241` への影響（設計卓へ）

- **§2-c が発動した**（案 C → 案 A）。⇒ **通知書の版上げが要る。**
- **§2-a の範囲が広がった。** 技ボタンに加え、**ステップ一覧**（技名の横に表記）と**上部のレシピ行**（表記だけ）も対象になった。どちらもコンボ登録・編集とセットプレイ編集の 2 面に効く。
- §2-b（縦幅を増やさない）は、**開発者の依頼で撤回された**（「縦幅が増えてもいいです」）。
- 詳細は設計伝達レポートの改訂①（§1-5〜§1-7）にある。

### 10.8 ■ 併せて更新が要るもの（追補分）

- 説明書の追随の候補を差し替える。プリセットの章に書く内容は次の 3 点になる。
  - 既定のプリセットの表記が、**仮想コントローラの技ボタン**（技名の下）・**ステップ一覧**（技名の横）・**レシピ行**（表記だけ）に出る。
  - 効くのはコンボ登録・編集とセットプレイ編集の両方。
  - ツールチップの記述は不要になった。
- **`DES-005` の反映範囲**＝§6（仮想コントローラ）に加えて、ステップ一覧とレシピ行を定める節も対象になる（`RecipeBuilder` の上部レシピ行・ステップ一覧）。**★具体の節は設計卓が as-built で確かめる。**
- CHANGE 番号・マイグレ番号の新規消費は 0。

### 10.9 追補の再レビュー（2 巡目）と取り込み

- **レビュー報告書**：`docs/progress/m44-04-review-2.md`（fresh subagent・読み取りのみ・末尾に取り込み結果）。
- **集計**：**高 2 ／ 中 1 ／ 低 7 ＝ 全 10 件。採用 6 ／ 一部採用 3 ／ 不採用 1（低-3）。「高」の不採用は 0 件。再レビューの往復は 2 回で上限に達した**（3 巡目は行わない）。
- **取り込みコミット**：`c9d2a56`。主な変更は 4 つ。
  - `resolveFamilyLabel` の失効した注記を是正した（高-1）。
  - 配線を守るテストを 3 本足した（中-1。`ComboEditor.test.tsx` +2 ／ `SetupRegistrationSection.test.tsx` +1）。
  - `StepPresetAlias` を独立ファイルへ移した（低-6）。
  - 注記の理由を正確にした（低-5）。
- **取り込み後**：Vitest 全数 `Tests 3009 passed (3009)` ／ `make e2e-only P=m44-04` `8 passed`。**E2E 全数（§10.6 の `372 passed`）は取り込み前の値である。** 取り込みは、コードの注記・テスト・部品のファイル移動だけで、描画と挙動は変えていない。本 spec は取り込み後にも回して緑だった。
- `progress-log.md` へ追補の索引行を追記した（高-2）。

## A. 付録

### A.1 段 0 の計測スクリプト（`$S/measure.mjs`。コミットしていない）

- 6 タブ × 3 プリセット（`numeric` ／ `srk` ／ カスタム）× 4 見せ方（案C 折り返し ／ (a) ／ (b) ／ 案A）× 2 幅（1280 ／ 390）× 3 キャラ。
- 各ボタンの testid から move code を取り、`/api/presets/:id/aliases?character_id=N` の表記で `<span>` のテキストだけを差し替えた。そのうえで `getBoundingClientRect().height`、行数（`span` の高さ ÷ 16px）、`scrollWidth > clientWidth` を記録した。
- 系統ボタンは §3.3 と同じ畳み規則をスクリプト内で再現した。
- **1 回目はキャラの指定を `?character_id=` にしていたため、3 キャラとも リュウ のまま測っていた。**（新規登録画面は `?character=` を読む＝`ComboEditorPage.tsx:29`）⇒ 直して測り直した。§2.2 は 2 回目の値である。
