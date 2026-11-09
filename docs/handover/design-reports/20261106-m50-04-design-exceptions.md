# 設計伝達レポート（例外レポート） — `M50-04`（ダークモードの画面の置き換え 3——入力面 ・プリセット ・タグ）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-06。`/ipf M50-04` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M50-04-recolor-input-tag-preset.md` v1.0.0 |
| 実装コミット | ブランチ `claude/upbeat-cray-8am4pr`（push 済み）。着手基点 `ae26f7f`。置き換え `e69e5bf`（gamepad）→ `cf97a89`（keyboard）→ `db09422`（preset ＋ ページ）→ `7dcec2d`（tag）→ 例外 ・見張り `5a119a0` → E2E `5bdfd14` → 取り込み `6ab66c8` ほか（報告の文書のコミットを含む） |
| 関連 | 完了報告 `docs/progress/M50-04-completion-report.md` ／ レビュー `docs/progress/m50-04-review.md` |
| レビュー集計 | 高 0 / 中 1 / 低 8 ＝ 全 9 件。採用 7（中-1 ・低-1 ・3 ・6 ・7 ・8、低-5 は一部）/ 不採用 2（低-2 ・低-4。低-5 の一部も記録のみ）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `index.css` ・`tailwind.config.js` ・`components/` ・ロケール ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | §9.4-1 ＝ **(a)**（開発者＝「(a) 計画どおり（推奨）」。2026-11-06）。あわせて告知を開くリンクの文字の hover＝`text-warning` を承認 |
| 手動確認（§7.1-4） | **2026-11-07 に受領**。(a) 明るい配色 ・(b) 暗い配色とも問題なし。「レシピキャッシュを再構築」ボタンの hover は未確認（§4-5） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-2（対応表に足した例外 4 行。うち 2 行は Plan の後に見つけた）と §4-1（群の外の白い部品と、下限の再調整）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

振る舞い ・API ・スキーマは変えていない。トークンの追加 ・値の変更 ・既定の行き先の変更も無い。指示書 §7.4 が §1 に求めた数と形を置く。

### §1-1 件数（指示書 §7.4。`M50-03` 完了報告 §2 と同じ取り方）

| | 着手時（`ae26f7f`） | 本サブの後 |
|---|---|---|
| 全体 | 706 | **409** |
| 群（`features/gamepad` 92 ・`keyboard` 62 ・`preset` 56 ・`tag` 51 ・`pages/PresetEditPage` 29 ・`PresetListPage` 7 ・`TagManagementPageRoute` 0） | 297 | **0** |

- 見張り（`RECOLORED_SCOPE`）に上の 7 項目を足した（配列の末尾）。`theme-color-map.test.ts` の下限は 500 → 400。

### §1-2 対応表に足した例外（`web/src/lib/theme-color-map.ts` の `overrides`。各鍵の配列の末尾）

| 場所（`where`） | クラス | 既定 | 例外 | 理由 |
|---|---|---|---|---|
| `features/gamepad/components/GamepadInputNotice.tsx#dismiss` | `hover:bg-amber-100`（親の箱 `bg-amber-50`） | `bg-warning-subtle` | `bg-warning/15` | `hover-same-step`（地が親の要素にある形） |
| `features/gamepad/components/GamepadInputNotice.tsx#toggle` | `hover:text-amber-900`（文字 `text-amber-800`） | `text-warning-subtle-foreground` | `text-warning` | `hover-same-step`（文字の hover の段。**開発者が Plan で承認**） |
| `features/tag/components/TagSelector.tsx#hover` | `hover:border-gray-400`（枠 `border-gray-300`） | `border-input` | `border-muted-foreground` | `hover-same-step`（枠の hover の段。**Plan の後に見つけた**） |
| `features/tag/components/TagColorPalette.tsx#checked` | `data-[state=checked]:border-slate-900` | `border-input` | `border-foreground` | 注記なし。選ばれた見本の枠が hover（`border-slate-400` → `border-input`）と同じ段になり、見分けにくくなるため（**Plan の後に見つけた**。`M50-03` 報告が「`border-slate-900` は `border-input` のまま〔群の外〕」と書いた 1 件） |

- 注記 `hover-same-step` の説明に「文字 ・枠の hover も同じ（文字は群の DEFAULT、灰色の枠は `border-muted-foreground` へ）」を書き足した。
- ⇒ **`DES-005` §8.1 の「生の色の対応」行（任意）に、「hover の差が消える所（地 ・文字 ・枠。地が親の要素にある形を含む）は対応表の場所の例外で寄せる」を 1 文足すかどうかは設計卓の判断**（規則そのものは対応表のコメントが正本）。

### §1-3 タグの色の扱い（as-built）

- 利用者の hex を `style` で地にする 5 か所は不変。`TagBadgeList.tsx:62` ・`TagListTable.tsx:93` ・`TagColorPalette.tsx:37` ・`TagSelector.tsx:152` ・`TagFormDialog.tsx:116`。
- 上の文字色の決め方（`TagBadgeList` の明るさの判定 → `#1F2937` ／ `#FFFFFF`）も不変。
- 置き換えたのは周りの枠 ・カテゴリ ・カラーコード ・使用数の文字だけ。
- E2E が、暗い配色でも見本の地が利用者の色のまま（`rgb(59, 130, 246)`）であることを 2 か所で見る（`web/e2e/m50-04-input-tag-preset-dark.spec.ts`）。⇒ `DES-005` §8.1「例外」行の「タグの色は利用者が選んだ色のまま」と一致する。追記は不要。

### §1-4 素の入力欄に `bg-background`

- `PresetCopyDialog.tsx:86` ・`PresetEditPage.tsx:233` ・`PresetAliasEditor.tsx`（呼び名）の地のクラスを持たない `<input>` に足した。
- 理由は `components/ui/input` と揃えるため。`theme.ts` が `color-scheme` を当てるので、無くてもブラウザが暗い灰色で描き、読める（破壊確認で E2E は緑のままだった）。
- 明るい配色では白のまま。DES への反映は不要（記録のみ）。

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### 3-1 開発者 ・設計卓へ確認して確定した点

| 点 | 確定 |
|---|---|
| 境界のページの振り分け（§9.4-1） | (a)＝`PresetEditPage` ・`PresetListPage` ・`TagManagementPageRoute` を本サブへ。`WizardPage`（`M50-05`）・`ComboListPage`（`M50-02` 済み）は外す（中のタグ ・プリセットの部品は本サブで置き換えた） |
| 告知を開くリンクの文字の hover の行き先 | `text-warning`（案＝`text-foreground` は明るい配色で色相が変わる） |

### 3-2 推測で進めた点（§9.2 の範囲）

- `overrides` の鍵の名前（`#dismiss` ・`#toggle` ・`#hover` ・`#checked`）・E2E の名前 ・閾値（`m50-02` を写した）。
- §1-2 の後の 2 行（Plan の後に見つけた例外。行き先は製造が選んだ）。
- 確認ダイアログの塗り（`PresetDeleteConfirmDialog.tsx:73` ・`TagDeleteConfirmDialog.tsx:60`）に `text-destructive-foreground` を手で足した（`M50-02` ・`M50-03` と同型。3 サブ目）。
- `GamepadInputNotice.tsx:96` の `hover:text-amber-900` は例外を足さずに外した（hover の差は地 `hover:bg-warning-subtle` が出す）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 群の外の白い部品（本サブの群の画面から見えた）と後のサブの材料

- **プリセットの編集画面のキャラの選択**：`features/mycombo/components/CharacterSelector` が中で使う `components/SearchableSelect.tsx`（生の色 15 件）が白いまま。→ `M50-05`（既存の followup `searchable-select-white-on-white-dark`）。画面写真（暗い配色のコンボ編集 ・プリセット編集）にも写っている。
- **`theme-color-map.test.ts` の下限 400**（本サブの後で 409）は、`M50-05` の置き換えでまた割れる。**後にマージする側が、マージの後の件数で下げ直す**（指示書 §4.3）。
- **`overrides` の衝突の見込み**：`border-gray-400` ・`border-slate-900` ・`text-amber-900` は、1 行の形から複数行の形へ書き換えた（末尾に足すため）。`M50-05` が同じ鍵に足すと衝突する（レビュー 低-4）。後にマージする側が解く。
- **修飾に `=` を含む形**（`data-[state=checked]:`）は、リポジトリの走査（修飾を外したクラスで照合）では問題が無い。置き換えの道具を書くときは、修飾の正規表現に `=` を入れないと場所の例外が当たらない（本サブで 1 件、手で直した）。

### 4-2 群の残りの件数（本サブの後の HEAD。全体 409）

`pages` 121 ・`features/wizard` 69 ・`features/config` 63 ・`components`（ui 以外）38 ・`features/auth` 30 ・`features/app-update` 23 ・`features/game-update` 16 ・`features/backup` 12 ・`features/data-migration` 11 ・`features/user` 10 ・`features/onboarding` 6 ・`features/combo-io` 6 ・`lib` 3（`theme-contrast.ts` のコメントの例示。着手時から）・`features/navigation-guard` 1。

### 4-3 followup の処遇（設計卓が受理で書く分の材料）

- `destructive-token-bypassed-in-delete-buttons`：本サブの群の分（`PresetDeleteConfirmDialog` ・`TagDeleteConfirmDialog`）は直した。`AlertDialogAction` に地だけを渡す型は 3 サブ続けて出ており、群の外の分は残る見込み。

### 4-4 E2E で見ていないもの

- `GamepadStatusControl`（`recipe-gamepad-owner`）・`GamepadStatusBadge` ・`GamepadCalibrationDialog` は、機体が接続されたときだけ描かれる。そのため単体テストと手動確認に任せている。
- 読取表示 ・告知は、キーボードの割当を仕込めば描かれる（`m21-06` と同じ経路）ので、E2E で見た。

### 4-5 レビュー低指摘の繰越（不採用 ・記録）

- 低-2：`PresetEditPage.tsx:205` の「レシピキャッシュを再構築」ボタン（`preset-cache-rebuild`）の `hover:bg-muted/40` は、親の `<main>` と同じ地で、hover の差がほぼ出ない。着手時から同じ形（`hover:bg-slate-50` ／ `bg-slate-50`）で、本サブで悪化していない。手動確認では見ていない（製造が報告で「作り直す」と書いたため、開発者がボタンを特定できなかった）。直すかどうかは設計卓の判断（直すなら `hover:bg-muted` 等。明るい配色の見え方も変わる）。
- 低-4：§4-1 の衝突の見込み（指示書 §4.3 の書き方に従った結果）。
- 低-5 の一部：タグ管理の見本の丸を、E2E がクラス名（`span.rounded-full`）で引いている。`data-testid` を足すと部品の変更が増えるため見送った（行は名前で絞ってある）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat ae26f7f -- web/src/index.css web/tailwind.config.js web/src/components/ web/src/locales/ internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md` は空。
- 対応表の既定の行き先は不変（差分は `overrides` 4 行と注記のコメントだけ）。
- タグの色の 5 か所（§1-3）の `style` の行は不変。
- 既存の E2E は明るい配色のまま緑（段 (ii) 534 passed＝着手時 528 ＋ 本サブの 6）。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] （任意）`DES-005` §8.1「生の色の対応」行に、hover の差が消える所は場所の例外で寄せる旨を 1 文（§1-2）。
- 規則 ・トークン ・値の変更は無いので、必須の CHANGE は無い（指示書ヘッダ「CHANGE なし」のとおり）。
- マイグレの新規作成なし。
- 番号は起票時に registry で採番。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **7-1 「hover の差が消える」は地だけでなく文字と枠にも起きる。** 対応表は 300〜400 の枠、800〜900 の文字を同じトークンへ寄せる。⇒ `hover:border-*-400` ・`hover:text-*-900` は置き換えの後に差が消える。走査（同じ文字列の中の、修飾の有無だけ違う同じトークン）を置き換えた**後**に回せば機械で拾える。
- **7-2 「見立て」は破壊確認で確かめる。** 素の入力欄は暗い配色で白地に白になる、と見立てて手当てを足したが、壊しても E2E は緑だった（`color-scheme` がブラウザの既定の地を暗くする）。手当ての理由を書く前に、手当てを外して赤になるかを見る。外れた見立てを書いたコミットメッセージは直せない（履歴を書き換えない）ので、報告で訂正した。
