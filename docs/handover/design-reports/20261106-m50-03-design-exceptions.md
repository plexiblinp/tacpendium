# 設計伝達レポート（例外レポート） — `M50-03`（ダークモードの画面の置き換え 2——確定反撃 ・セットプレイ ・起き攻め ＋ 濃い地の色）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-06。`/ipf M50-03` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M50-03-recolor-punish-setplay-setup.md` v1.1.0 |
| 実装コミット | ブランチ `claude/m50-03`（push 済み）。着手基点 `bd025c2`。新しい色 ・戻し `678d4c5` → 置き換え `6ad66d5` → E2E ・確認ダイアログ `35dd35c` → 取り込み `d348492` ほか（報告の文書のコミットを含む） |
| 関連 | 完了報告 `docs/progress/M50-03-completion-report.md` ／ レビュー `docs/progress/m50-03-review.md` |
| レビュー集計 | 高 1 / 中 2 / 低 3 ＝ 全 6 件。採用 5（中-2 は手動確認の受領で閉じた）/ 不採用 1（低-1。記録のみ）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `components/` ・ロケール ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | §9.4-1 ＝ **(a)**（開発者＝「推奨案で良い」。2026-11-06）。濃い地の段（地 2 行 ・枠 3 行）の既定の行き先をすべて新しい色へ |
| 手動確認（§7.1-4） | **2026-11-06 に受領**（開発のビルド＝`pnpm run dev`）。(a)(b)(c) とも問題なし。**(c) 仮登録のトグルは琥珀（`provisional`）を採用**。群の外の報告 7 件は §4-1 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-1（新しい色の名前 ・値 ・比。`DES-005` §8.1 の名前 ・値の規則へ）と §4-1（手動確認で見つかった群の外の 7 件の割付。うち 2 件は新規の followup の候補）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

振る舞い ・API ・スキーマは変えていない。指示書 §7.4 が §1 に求めた数と形を置く。

### §1-1 新しい色 `surface-strong`（名前は §9.2 の推しのまま）

| | `--surface-strong` | `--surface-strong-foreground` | コントラスト比 |
|---|---|---|---|
| 明るい | `215.3 25% 26.7%`（slate-700） | `0 0% 100%`（白） | 10.34 |
| 暗い | `214.3 31.8% 91.4%`（slate-200） | `222.2 47.4% 11.2%`（slate-900） | 14.48 |

- 置き場所＝`web/src/index.css` のトークンの `:root` ・`.dark` の塊の中（強度色の手前）。Tailwind の名前＝`"surface-strong": pair("surface-strong")`（`web/tailwind.config.js`）。`CONTRAST_PAIRS` に `{ fg: "surface-strong-foreground", bg: "surface-strong" }`（`web/src/lib/theme-contrast.ts`）。
- ⇒ **`DES-005` §8.1 の「意味の色」行の土台の名前に `surface-strong`（濃い地。選ばれたピル ・押下中のトグル等）を、「値の規則」行に「濃い地＝明るい slate-700 ／ 暗い slate-200」を足してほしい**（指示書ヘッダの CHANGE）。

### §1-2 替えた既定の行き先（`web/src/lib/theme-color-map.ts`）

| 鍵 | 前 | 後 |
|---|---|---|
| `bg-gray-600` ・`bg-slate-700` | `bg-primary`（`dark-surface`） | `bg-surface-strong`（`dark-surface`） |
| `border-gray-600` ・`border-slate-600` ・`border-slate-700` | `border-input`（`border-slate-700` だけ `OptionButtonGroup.tsx#pillOn` → `border-primary` の `overrides`） | `border-surface-strong`（`dark-surface` を付けた。`pillOn` の `overrides` は既定と同じになったので外した） |

- ほかの行の既定の行き先は変えていない。表の冒頭の規則のコメント（灰色の地 ・枠）と注記 `dark-surface` ・`paired-text` の説明も直した。
- **着手時点で未置き換えの群に残っていたこの 5 つの鍵は、本サブの群の 1 か所（`PunishTree.tsx:122` の不採用の押下中）だけ。** ⇒ `M50-04` 以降で既定の行き先が替わって効く所は今の HEAD で 0 件。

### §1-3 `M50-02` の群の戻し（§4.2）

| ファイル | 前 | 後 |
|---|---|---|
| `features/combo/components/OptionButtonGroup.tsx:236 ・250`（入力方式のピルの選択中 ・数字の見出し） | `border-primary bg-primary text-primary-foreground` ・`text-primary-foreground/80` | `border-surface-strong bg-surface-strong text-surface-strong-foreground` ・`…/80` |
| `features/mycombo/components/MyComboStatusTabs.tsx:33`（「控え」の選ばれたタブの枠。元 `border-slate-600`） | `data-[state=active]:border-input` | `data-[state=active]:border-surface-strong` |

- `M50-02` の差分（`46e5654..bd025c2`）から 5 つの鍵を全数拾った結果がこの 2 ファイル（レビューも拾い直して漏れなし）。

### §1-4 前後の件数（`M50-01` 完了報告 §3.1 の取り方。`theme-color-map.ts` を除外）

| | 着手時 `bd025c2` | 本サブの後 |
|---|---|---|
| 全体 | 1,139 | **706**（69 ファイル） |
| 本サブの群（`features/punish` 148 ・`setplay` 126 ・`setup` 122 ・`moves` 1 ・ページ 3 本 36） | 433 | **0** |

- ページの振り分け＝`D-1263` の形：`PunishSearchPage` ・`PunishListPage` ・`SetupEditorPage` は本サブ。`MovesEditGridPage`（0 件）は見張りにだけ足した。`IntakeHelperPage` は intake が主（moves は import 2 か所だけ）のため本サブに入れていない。
- `RECOLORED_SCOPE` に `features/punish/` ・`setplay/` ・`setup/` ・`moves/` とページ 4 本を足した。`theme-color-map.test.ts` の下限は 1,000 → 500。

### §1-5 対応表に足した例外（`overrides`）

| 場所（`where`） | クラス | 例外の行き先 | 理由 |
|---|---|---|---|
| `features/setup/components/SetupCandidateList.tsx#hover` | `hover:bg-blue-100`（同じ要素の地 `bg-blue-50`） | `bg-info/15` | `hover-same-step` |
| `features/punish/components/PunishTree.tsx#dismissJustRegistered` ・`features/setplay/components/SetplayLimitationNotice.tsx#hover` ・`features/setup/components/TrashSetupListRow.tsx#hover` | `hover:bg-amber-100`（**親の箱**の地 `bg-amber-50`） | `bg-warning/15` | `hover-same-step`（**地が別の要素**の形。注記の説明に書き足した） |

- 鍵の名前は推測（§9.2）。**撤退条件 1 には当たらなかった。**

### §1-6 仮登録のトグル（§4.4。as-built）

- `features/combo/components/ComboDraftToggleField.tsx` の `Switch` に `className="data-[state=checked]:bg-provisional"`。`cn`（twMerge）が既定の `data-[state=checked]:bg-primary` を外す（部品のテストで確かめた）。`components/ui/switch.tsx` と他のスイッチは不変。
- 見分け（計算値）：明るい＝オン ／ オフ 3.37 ・オン ／ つまみ 5.01 ／ 暗い＝6.20 ・11.99。
- **開発者が手動確認 (c) で採用した（2026-11-06。§4-1）。**

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### 3-1 開発者 ・設計卓へ確認して確定した点

| 点 | 確定 |
|---|---|
| 濃い地の段の範囲（§9.4-1） | (a)＝地 2 行 ・枠 3 行の既定の行き先をすべて `surface-strong` へ（§1-2） |
| 枠の 600〜700 に注記 `dark-surface` を付けて寄せるか（Plan の未決 2） | 推奨案どおり寄せる |

### 3-2 推測で進めた点（§9.2 の範囲）

- 名前 `surface-strong` ・`overrides` の鍵 ・E2E の名前 ・閾値（`m50-02` を写した）。
- 確認ダイアログの塗り（`SetupAccordionItem.tsx` の削除 ・紐付け解除の `AlertDialogAction`）に `text-destructive-foreground` を手で足した（元に `text-white` が無く組の規則が働かない。`M50-02` 高-1 と同型）。
- 件数のバッジ（`indigo`）と PC 版の印（`purple`）は、どちらも規則どおり `highlight` へ寄せた（明るい配色で indigo が紫になる。枠の有無で見分けはつく）。手動確認 (a) の観点に入れた。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 ★開発者の手動確認（§7.1-4）の結果と、群の外の報告 7 件（割付を求む）

- **結果（2026-11-06）**：(a) 明るい配色（ピルが従来の色 ・件数のバッジの紫を含む）・(b) 暗い配色（確定反撃サーチ ・セットプレイ自動提案 ・起き攻め）・(c) 仮登録のトグル、いずれも問題なし。**(c) は琥珀を採用**（§1-6 のまま。`className` は外さない）。
- **群の外の報告**（暗い配色。開発者が同じ確認の中で見つけた。★印は設計卓に未連絡の可能性がある＝開発者の言）。担当の見込みは製造の推測で、**割付は設計卓が決める**：

| # | 報告 | 部品 ・画面（製造の実査） | 担当の見込み |
|---|---|---|---|
| 1 | 編集画面のコントローラ関連部分が白のまま | `features/gamepad` ・`features/keyboard`（`GamepadRecipeReadout` ・`KeyboardStatusControl` 等。`M50-overview` §5.5-5 に既出） | `M50-04` |
| 2 | ★編集画面の始動位置 ・相手の大きさ ・ドライブダメージ等の隣のインフォメーションボタンの中身が見えにくい | `components/InfoMark.tsx:49`（ポップオーバーの文字が生の `text-slate-700`。地 `popover` は暗い配色で slate-900 相当 ⇒ 暗い地に暗い文字。同じファイルの `:39` にも生の色） | `components`（ui 以外）を受け持つサブ（`M50-05` の見込み） |
| 3 | キャラクター選択のプルダウンが白いまま | `components/SearchableSelect.tsx`（followup `searchable-select-white-on-white-dark`） | `M50-05` |
| 4 | タグ一覧 ・他から引っ越しは見えにくいまま | `features/tag` ・`pages/TagManagementPageRoute.tsx` ／ `pages/IntakeHelperPage.tsx` ほか | `M50-04` ／ `M50-05` |
| 5 | ★取込も一部白いまま ・文字も見えにくい | `pages/ComboImportPage.tsx`（27 件。`D-1263` で `M50-05`）・`features/combo-io` | `M50-05` |
| 6 | 設定はカードが白いまま ・文字は白で見えにくい | `features/config` ・`pages/SettingsPage.tsx` | `M50-05` |
| 7 | ★ユーザー選択画面が真っ白でほぼ文字が見えない | `features/user/UserSelectScreen.tsx:25`（生の `bg-white` の箱）ほか `features/user`（10 件） | `features/user` を受け持つサブ（`M50-05` の見込み） |

- **すべて本サブの群の外**（本サブの群＝`features/punish` ・`setplay` ・`setup` ・`moves` と 3 ページ）。リリースのビルドではゲートが閉じているため利用者には見えない。**ゲートを開けるサブ（`M50` の最後）より前に直す必要がある**。
- **★#2 と #7 は新規の followup の候補**（スラッグ案 `info-mark-popover-dark-text` ・`user-select-screen-white-dark`。どちらも新規登録）。#2 は `M50-02` の群の画面（コンボ編集）に出るが、部品は `components/` にあり `M50-02` の群の外だった。

### 4-2 群の外の白い部品（本サブの群から見えた）

- `components/SearchableSelect.tsx`（確定反撃の自キャラ ・相手キャラの選択）→ `M50-05`（既存の followup `searchable-select-white-on-white-dark`）。本サブの画面に出る群の外の生の色はこれだけ。

### 4-3 群の残りの件数（本サブの後の HEAD。全体 706）

`pages` 157 ・`features/gamepad` 92 ・`features/wizard` 69 ・`features/config` 63 ・`features/keyboard` 62 ・`features/preset` 56 ・`features/tag` 51 ・`components`（ui 以外）38 ・`features/auth` 30 ・`features/app-update` 23 ・`features/game-update` 16 ・`features/backup` 12 ・`features/data-migration` 11 ・`features/user` 10 ・`features/onboarding` 6 ・`features/combo-io` 6 ・`lib` 3（`theme-contrast.ts` のコメントの例示。着手時から）・`features/navigation-guard` 1。

### 4-4 後のサブの指示書に書いてほしいこと

- **`hover-same-step` は地が親の要素にある形もある**（§1-5）。同じ文字列の走査では拾えないため、薄い地の箱の中のボタンの hover を目で見る。
- **確認ダイアログ（`AlertDialogAction`）に地だけを渡し、文字色を部品の既定に任せている所**は `M50-02` に続いて 2 度目。後の群にも残っている見込み。置き換えの後に「塗りの地があって組の `-foreground` の無い文字列」を走査するとよい（followup `destructive-token-bypassed-in-delete-buttons` の処遇の材料）。
- `theme-color-map.test.ts` の下限は 500（本サブの後で 706）。`M50-04` 以降の置き換えでまた割れる。

### 4-5 followup の処遇（設計卓が受理で書く分の材料）

- `ui-language-ledger-row-14-change-291`：**着手時点で既に書かれていた**（`web/CLAUDE.md` §1 #14 の根拠の列に「**CHANGE-291**（5 言語＝`M51-03`）」がある）。本サブは変えていない。⇒ 閉じてよい。
- `destructive-token-bypassed-in-delete-buttons`：本サブの群の分は直した（`SetupAccordionItem.tsx` の 2 か所 ・`TrashSetupDeleteConfirm.tsx`）。群の外の分は残る。

### 4-6 ★`check-public-snapshot.sh` が着手時点から赤（本サブの外。判断を求む）

- **何が起きるか**：`NG  未判定: tacpendium-comboauction`（追跡されているエントリが `scripts/public-snapshot-manifest.txt` の許可にも除外にも当たらない）。
- **根拠**：エントリは開発者のコミット `8e7de83`（「chore: 権限gocyclo追加」。着手基点の祖先）で入った。本サブは当該エントリも manifest も触っていない。
- **開発者の判断（2026-11-06）**：別プロジェクトが同じ devContainer で作業中に混入したもの。⇒ manifest に DENY（理由つき）を足し、`.gitignore` に `/tacpendium-comboauction/` を足した（`28043bd`）。`check-public-snapshot.sh` は EXIT=0（除外 18 件）。
- **残り**：エントリは gitlink（mode 160000）として追跡に残っている。追跡から外す（`git rm --cached tacpendium-comboauction`）のは開発者の手番（`rm` は deny）。外れたら DENY の行は自然に不要になる。

### 4-7 レビュー低指摘の繰越

- 低-1（不採用・記録）：不採用の押下中（`surface-strong` の地）とセットプレイの確認ダイアログを暗い配色の E2E で見ていない。採否を保存する操作は使い捨て DB を spec 間で共有するため避けた。地の値はピルの E2E と `theme-contrast.test.ts`、ダイアログの文字色は走査で見ている。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat bd025c2 -- web/src/components/ web/src/locales/ internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md` は空。
- `index.css` の差分はトークンの `:root` ・`.dark` の塊の中の 9 行だけ（`:lang()` の塊は不変）。
- 対応表の既定の行き先の変更は §1-2 の 5 行だけ。
- 既存の E2E は明るい配色のまま緑（段 (ii) 528 passed＝着手時 524 ＋ 本サブの 4）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-005` §8.1「意味の色」行：土台の名前に `surface-strong`（濃い地。`-foreground` の組）を足す（§1-1）。
- [ ] `DES-005` §8.1「値の規則」行：濃い地＝明るい slate-700 ／ 暗い slate-200（文字＝白 ／ slate-900）を足す。
- [ ] `DES-005` §8.1「生の色の対応」行（任意）：濃い地の段（600〜700 の地 ・枠）は `surface-strong` へ、と 1 文。
- [ ] 仮登録のトグルのオンの色＝`provisional`（琥珀）——**開発者が手動確認 (c) で採用した（2026-11-06）**。`components/ui/switch.tsx` の既定は不変で、使う側（`ComboDraftToggleField.tsx`）から渡す形。
- マイグレの新規作成なし。
- 番号は起票時に registry で採番。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **7-1 「地と hover が同じトークンへ寄る」は、地と hover が別の要素に分かれていても起きる。** 薄い地の箱（`bg-x-50`）の中のボタンが `hover:bg-x-100` を持つと、置き換えの後は箱と hover が同じ `-subtle` になる。`M50-02` で決めた走査（同じ文字列の中で修飾の有無だけ違う同じトークン）は 0 件のまま緑だった。⇒ 走査に加えて、薄い地の箱の中の hover を目で拾う。
- **7-2 置き換えで既定に任せていた文字色は、組の規則が働かない。** `AlertDialogAction` のように部品が既定の文字色を持つ所へ地だけを渡すと、`text-white` → `-foreground` の規則が適用されず、塗りの上の文字が部品の既定のまま残る。2 サブ続けて起きた。⇒ 置き換えの後に「塗りの地があって組の `-foreground` の無い文字列」を走査する（本サブは 2 か所見つけた）。
