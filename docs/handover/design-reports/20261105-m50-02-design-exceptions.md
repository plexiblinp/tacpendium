# 設計伝達レポート（例外レポート） — `M50-02`（ダークモードの画面の置き換え 1——コンボ）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-05。`/ipf M50-02` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M50-02-recolor-combo.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m50-02`（push 済み）。着手基点 `46e5654`。見張り `87c6b55` → 置き換え `b5e4010` → 例外 ・E2E `d45244b` ・`6134dad` → 取り込み `df904ef` → コメント `4e90eb2` ほか |
| 関連 | 完了報告 `docs/progress/M50-02-completion-report.md` ／ レビュー `docs/progress/m50-02-review.md` |
| レビュー集計 | 高 3 / 中 3 / 低 6 ＝ 全 12 件。採用 8 ・一部採用 1 / 不採用 3（中-2 ・低-2 ・低-4。いずれも記録のみ）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `index.css` ・`tailwind.config.js` ・ロケール ・`components/` ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | §9.4-1 は開発者が設計卓へ回し、**`D-1263`** で確定（(a) ページのファイルは本サブ ／ ゴミ箱の 2 ページは本サブ ／ `GameUpdateCombosPage` ・`ComboImportPage` は `M50-05` ／ 本登録の印は `success` のまま） |
| 手動確認（§7.1-4） | **2026-11-05 に受領**。(a) で撤退条件 2 が 1 件（§4-7）・トグルの色の要望 1 件（§4-8）。(b) の報告はすべて群の外（§4-9） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §4-7（撤退条件 2＝「入力方式」のピルの色を従来へ戻すには `index.css` に色を足す必要がある。足す手番の判断を求む）と §4-1（`SearchableSelect` は暗い配色で選んだ値が読めない ⇒ `M50-05` をゲートを開けるサブより先に）と §1-2（対応表に足した注記 `hover-same-step`。後の群でも同じ所が出る）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

振る舞い ・API ・スキーマは変えていない。指示書 §7.4 が §1 に求めた数と形を置く。

### §1-1 前後の件数（`M50-01` 完了報告 §3.1 の取り方。`theme-color-map.ts` を除外）

| | 着手時 `46e5654` | 本サブの後 |
|---|---|---|
| 全体 | 1,858 | **1,142**（91 ファイル） |
| 本サブの群（`features/combo` 544 ・`features/mycombo` 53 ・ページ 7 本 119） | 716 | **0** |

- 減った数＝716（群の件数と一致。群の外は 0 件触っていない）。
- 境界のページの振り分け＝`D-1263` のとおり（ページのファイルは本サブ ・中の部品は各群 ／ `TrashPage` ・`TrashComboDetailPage` は本サブ ／ `GameUpdateCombosPage` ・`ComboImportPage` は `M50-05`）。

### §1-2 対応表（`web/src/lib/theme-color-map.ts`）に足した例外 ・注記

**既定の行き先は 1 つも変えていない。** 足したのは `overrides` と注記の鍵と型だけ。

| 場所（`where`＝`web/src` からの相対パス#名前） | クラス | 例外の行き先 | 理由 |
|---|---|---|---|
| `features/combo/components/ComboCard.tsx#draftBadge` ・`ComboTableRow.tsx#draftBadge` ・`ComboDetailHeader.tsx#draftBadge` | `bg-amber-100` ／ `text-amber-800` | `bg-provisional-subtle` ／ `text-provisional-subtle-foreground` | 仮登録の印（値は warning と同じ別名）。本登録の印（緑）は `success` のまま＝`final` へは寄せない |
| `EditorTabNav.tsx#hover` ・`PromoteToFinalButton.tsx#hover` | `hover:bg-blue-100` ／ `hover:bg-emerald-100` | `bg-info/15` ／ `bg-success/15` | 注記 **`hover-same-step`**（新） |
| `VirtualController/ControllerButton.tsx#danger` ・`pages/ComboDetailPage.tsx#delete` ・`pages/TrashComboDetailPage.tsx#permanentDelete` | `hover:bg-red-100` | `bg-destructive/15` | `hover-same-step` |
| `ComboEditor.tsx#hover` ・`ModifiersEditor.tsx#hover` | `hover:bg-gray-300` | `bg-secondary/80` | `hover-same-step` |
| `StepRow.tsx#replacing` | `hover:bg-amber-600` | `bg-warning/90` | `hover-same-step` |
| `OptionButtonGroup.tsx#pillOn` | `border-slate-700` | `border-primary` | 選ばれたピルの枠。既定の `border-input` だと選ばれていないピルと同じ枠になる |

- **`hover-same-step` の定義**：地と hover が既定では同じトークンへ寄る（50 → 100 ／ 200 → 300 ／ 500 → 600）ため、そのまま置き換えると hover の差が消える所。hover だけを、薄い地 → 群の `DEFAULT` の `/15` ／ `secondary` → `secondary/80` ／ 塗り → `DEFAULT` の `/90` へ寄せる。**後の群でも同じ形の所が出る**（同じ規則で足せる）。
- **`where` の書き方を `web/src` からの相対パスへ揃えた**（`M50-01` の `TONE_STYLES` も `features/combo/components/VirtualController/…` へ。値だけの変更）。`#` の後ろはコード中の名前とは限らない（`#hover` 等）。`overrides` の要素に任意の `note` を足した。
- ⇒ **`DES-005` §8.1 の「生の色の対応」行**に、「場所で行き先が合わない所は `overrides`（場所 ・理由の鍵）。hover の段が消える所は `hover-same-step`」を 1 文足すかの判断をお願いしたい（値は写さない方針どおり、規則の名前だけ）。

### §1-3 置き換え済みの群の見張り（後のサブが足す場所）

- **`web/src/lib/theme-recolored-scope.test.ts` の `RECOLORED_SCOPE`**（`web/src` からの相対パス。末尾 `/` はディレクトリ ・`"./"` は全体）。**後のサブは自分の群をこの配列に足すだけ。** ゲートを開けるサブは `["./"]` にして、残してよい出現を `ALLOWED_RAW`（ファイル ・クラス ・理由）へ載せる想定。
- テスト 5 本＝正規表現の陽性対照 ／ 一覧の各項目が実在 ／ 走査が空振りしない ／ 群に生の色 0 件 ／ `ALLOWED_RAW` の余りなし。
- 走査の正規表現 ・補助は `web/src/test/raw-color-scan.ts` に 1 つだけ置き、`theme-color-map.test.ts` もそれを使う形へ改めた。
- ⇒ 後のサブの指示書の §4.3 相当は「`RECOLORED_SCOPE` に群を足す」と書けば足りる。

### §1-4 暗い配色の E2E の判定（後のサブが写せる形）

- `web/e2e/m50-02-combo-dark.spec.ts`。計算後の背景を祖先へたどって重ね（半透明の地のため）、**地＝相対輝度 < 0.1 ／ 文字＝比 ≥ 4.5**。
- **塗りのボタンは別の判定**（地が白く光っていない＝相対輝度 < 0.6 ＋ 比 ≥ 4.5）。暗い配色の塗りは 400 の明るい塗りに暗い文字を載せる形（`M50-01` §2.5）だからである。
- ★`<main>` の中に共通ヘッダ（`header` 要素）があるため、`main header` で部品を掴むと共通ヘッダを拾う（破壊確認で発覚。§7-1）。

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### 3-1 開発者 ・設計卓へ確認して確定した点

| 点 | 確定 |
|---|---|
| 境界のページの振り分け（§9.4-1） | `D-1263`（§1-1） |
| 本登録の印の行き先 | `success` のまま（`final` へ寄せない）＝`D-1263` で同意 |

### 3-2 推測で進めた点（§9.2 の範囲）

- `overrides` の鍵の名前（`#draftBadge` ・`#hover` ・`#pillOn` 等）・注記の鍵 `hover-same-step` ・テストの名前 ・見張りの一覧の置き場。
- `hover-same-step` の値（`/15` ・`/80` ・`/90`）。明るい配色で `secondary/80` は地より**薄く**なる（元の gray-300 は濃くなる向き）。差が消えるよりよいと判断した。手動確認 (a) の観点に入れた。
- E2E の閾値（地 < 0.1 ・塗り < 0.6）。
- 手動確認の写真は、E2E のスタック（ゲートの開いたビルド ・使い捨ての DB）に一時的な spec を置いて撮り、撮った後に消した（コミットしていない）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 ★`components/SearchableSelect` は暗い配色で選んだ値が読めない（新規の followup の候補）

- **スラッグ案**：`searchable-select-white-on-white-dark`
- **何が起きるか**：地が生の `bg-white` で文字色を持たないため、暗い配色では `body` の明るい文字を継ぎ、**選んだ値が白地に白になる**。コンボ一覧のキャラ選択（「リュウ」が読めない）・ヒット種別 ・始動技の絞り込みで起きる。
- **根拠**：`web/src/components/SearchableSelect.tsx`（`bg-white` 1 件）・手動確認の写真 `list-dark`。原因は `M50-01` の時点から（レビュー 中-1）。
- **割付の候補**：`M50-05`（共通の部品）。**ゲートを開けるサブより先に置く必要がある**（ゲートを開けた時点で利用者に見える）。
- **新規登録**。

### 4-2 本サブの群から見えた、群の外の白い部品（後のサブの材料）

本サブの群が import していて、生の `bg-white` を持つもの。暗い配色の写真で白く残った。

| 部品 | 見える所 | 担当の見込み |
|---|---|---|
| `components/SearchableSelect.tsx` | 一覧の絞り込み ・キャラ選択 | `M50-05`（§4-1） |
| `features/tag/components/TagSelector.tsx` | 編集のタグ欄 | `M50-04` |
| `features/setplay/components/SetplaySuggestionSection.tsx` | 詳細の「セットプレイ自動提案」 | `M50-03` |
| `features/setup/components/SetupRecipeEditor.tsx` ・`SetupAccordionItem.tsx` | 詳細のセットプレイ | `M50-03` |
| `features/keyboard/components/KeyboardStatusControl.tsx` ・`features/gamepad/components/GamepadRecipeReadout.tsx` | レシピ入力 | `M50-04` |

### 4-3 群の残りの件数（本サブの後の HEAD。全体 1,142）

`pages` 193 ・`features/punish` 148 ・`features/setplay` 126 ・`features/setup` 122 ・`features/gamepad` 92 ・`features/wizard` 72 ・`features/config` 63 ・`features/keyboard` 62 ・`features/preset` 56 ・`features/tag` 51 ・`components`（ui 以外）38 ・`features/auth` 30 ・`features/app-update` 23 ・`features/game-update` 16 ・`features/backup` 12 ・`features/data-migration` 11 ・`features/user` 10 ・`features/onboarding` 6 ・`features/combo-io` 6 ・`features/navigation-guard` 1 ・`features/moves` 1。

### 4-4 後のサブの指示書に書いてほしいこと

- **`theme-color-map.test.ts` の「1,000 件超」の下限は次の群の置き換え（`M50-03`）で割れる**（1,142 件）。同テストのコメントどおり下げる。空振りの検出は本サブで足した陽性対照（§1-3）が持つ。
- **`ALLOWED_RAW` の単位は「ファイル × クラス」**。ゲートを開けるサブで `["./"]` へ反転するときは、表そのもの（`theme-color-map.ts`）のように 1 ファイルに多数のクラスを持つものを外す形へ広げる必要がある（レビュー 中-3）。
- **明るい配色で方式のピルの選択色が一段濃くなった**（旧 `bg-slate-700` → `bg-primary`＝slate-900 相当。既定の行き先 `dark-surface` どおり）。他の群の `bg-slate-700` ・`bg-gray-600` も同じく濃くなる。
- **暗い配色の `/15` の段差は小さい**（`EditorTabNav` の info は輝度がほぼ同じ。レビュー 中-2）。手動確認 (b) の結果で値を変えるかを決める。
- **文字の hover の段も同じトークンへ寄って差が消える**（`text-slate-400 hover:text-slate-600` 等。本サブは地 ・下線で見分けられるため変えていない。レビュー 低-2）。

### 4-5 followup の処遇（設計卓が受理で書く分の材料）

- `ui-theme-ledger-row-15-change-290`：**直した**（`web/CLAUDE.md` §1 #15 の根拠の列を「**CHANGE-290**（番号の書き込みは `M50-02`）」へ）。
- `destructive-token-bypassed-in-delete-buttons`：**本サブの群の分は直した**。塗りの赤は `bg-destructive` ＋ `text-destructive-foreground`（文字色を `AlertDialogAction` の既定に任せていた `DeleteComboConfirm.tsx` ・`PermanentDeleteConfirm.tsx` にも明示＝レビュー 高-1）。薄い赤の削除ボタンは `bg-destructive-subtle` ＋ `text-destructive`。群の外の分は残る。

### 4-6 その他

- `check-enum-sync.sh`（情報提供型）が「ベースラインから 6 件減少。`BASELINE_SCATTER` を 23 へ更新してよい」と出した。本サブの範囲の外として更新していない。

---

### 4-7 ★撤退条件 2：「入力方式」のピル（選択中）の色を従来へ戻したい（判断を求む）

- **何が起きたか**：`OptionButtonGroup.tsx` のピル（`variant="pill"`。始動位置 ・運び量の「入力方式」）の選択中が、旧 `bg-slate-700` から `bg-primary`（明るい配色で slate-900 相当）になり、一段濃くなった。対応表の既定の行き先（`bg-slate-700` → `bg-primary`＝注記 `dark-surface`）どおり。
- **開発者の手動確認 (a)**：**従来の色へ戻したい。**
- **今ある意味の色では作れない**：明るい配色で slate-700 になる色が無い（`primary`＝slate-900 相当 ・`secondary`＝slate-200 ・`muted-foreground`＝明度 40%）。⇒ `index.css` に色を足す必要がある。`index.css` は `M50-02` の範囲の外（§2.2 ・§9.1）。同時期の `M51-03` とも重なる。
- **案**：新しい色 `selected-strong`（名前は推測）＝明るい slate-700 ／ 暗い slate-200、文字の組 `selected-strong-foreground`＝明るい白 ／ 暗い slate-900。`tailwind.config.js` に名前を足し、`theme-contrast.test.ts` の `CONTRAST_PAIRS` に組を足す。使う側は `theme-color-map.ts` の `bg-slate-700` ・`border-slate-700` ・`text-white` に `OptionButtonGroup.tsx#pillOn` の `overrides` を足す（今 `border-primary` の行がある）。
- **開発者の選択**：**設計卓へ回す（ちょうど戻す）**。`M50-02` は今の色のまま閉じる。
- **決めてほしいこと**：足す手番（`M50-02` の追補 ／ `M51-03` の後の別サブ ／ 後の `M50` のサブに含める）。
- **同じ型の所**：群の外の `bg-slate-700` ・`bg-gray-600`（`dark-surface`）も、置き換えると一段濃くなる（§4-4）。新しい色を足すなら、それらにも使えるかを後のサブで見る。

### 4-8 開発者の要望：「仮登録として保存」のトグルを緑にしたい

- **実査**：トグルは `components/ui/switch.tsx` の `Switch`。オンの色は `data-[state=checked]:bg-primary`（明るい配色＝濃い紺）である。`010d439`（`M50-01` の前）から同じで、`M50-01` ・`M50-02` とも変えていない（同ファイルの最後のコミットは `52e057e`）。⇒ 本サブの置き換えによる変化ではない（開発者の記憶では元々緑）。
- **要望**：緑（`success`）にしたい。
- **範囲**：新しい見た目の決定であり、`components/ui/` は `M50-02` の範囲の外。
- **決めてほしいこと**：(1) 緑にするか ／ (2) 全スイッチか、`ComboDraftToggleField.tsx` の 1 か所だけ（`className` で `data-[state=checked]:bg-success` を渡す）か ／ (3) どのサブで行うか。

### 4-9 暗い配色で白いまま ・読めない群の外の画面（開発者の手動確認の報告。後のサブの材料）

| 報告 | 部品 ・画面 | 担当の見込み |
|---|---|---|
| 詳細の「セットプレイ自動提案」が白のまま | `features/setplay/components/SetplaySuggestionSection.tsx` | `M50-03` |
| 一覧のヒット種別 ・始動技 ・タグ ・対象キャラが白のままで読めない | `components/SearchableSelect.tsx`（§4-1）・タグの選択 | `M50-05` ・`M50-04` |
| 確定反撃サーチが全体に読みにくい（ラベルが暗い ・ボタンが分かりにくい ・パニッシュカウンター版を作るボタン） | `features/punish` ・`pages/PunishSearchPage.tsx` | `M50-03` |
| タグ画面の名前 ・カテゴリ ・カラーコード ・使用数が見えにくい | `features/tag` ・`pages/TagManagementPageRoute.tsx` | `M50-04` |
| 他から引っ越しの各エリアが白のまま ・暗い所の文字が読みにくい | `pages/IntakeHelperPage.tsx` ほか | `M50-05` |
| プリセット管理の一部が白いまま ・暗い所の文字が読みにくい | `features/preset` ・`pages/Preset*Page.tsx` | `M50-04` か `M50-05` |
| 設定画面に白い所が残る ・文字と地が同じ色で読めない所がある | `features/config` ・`pages/SettingsPage.tsx` | `M50-05` |

- `M50-02` の群（一覧 ・詳細 ・編集 ・マイコンボ ・比較 ・ゴミ箱の地 ・カード ・ボタン ・印）について、読めないという報告は無かった。
- 「暗い所の文字が読みにくい」は、地だけが土台の色（`body` の暗い地）で、文字が生の濃い灰（`text-gray-700` 等）のまま残っている所と見ている（推測）。後のサブの置き換えで直る型。
- 後のサブの指示書の E2E（暗い配色）に、上の画面を名指すとよい。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 46e5654 -- web/src/index.css web/tailwind.config.js web/src/locales/ web/src/components/ internal/ cmd/ migrations/ docs/design/ docs/handover/followup-backlog.md` は空。
- 対応表の既定の `token` は全行不変（差分は `overrides` ・注記 ・型 ・`where` の値だけ）。
- 既存の E2E 513 本は明るい配色のまま緑（段 (ii) 517 passed＝513 ＋ 本サブの 4）。
- `theme-color-map.test.ts` の 3 本 ・`theme-contrast.test.ts` は不変で緑。

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- 本サブは CHANGE を要しない（`CHANGE-290` の規則に従った置き換え）。
- **任意**：`DES-005` §8.1 の「生の色の対応」行へ、`overrides` と `hover-same-step` と見張りのテスト（`theme-recolored-scope.test.ts`）の名前を足すなら、`CHANGE-290` の addendum の候補（§1-2）。
- マイグレの新規作成なし。
- 番号は起票時に registry で採番。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **7-1 共通の部品が `<main>` の中にあると、要素の種類（`header` 等）で掴んだ locator が共通の部品を拾う。** 本サブの E2E は `main header` の `.first()` で見出しのカードを見るつもりが、共通ヘッダを見て**緑のまま**だった。**破壊確認（置き換えた要素を生の色へ戻す）で初めて分かった。** ⇒ 色の E2E は、見る要素を中身（testid ・印の文字）で絞り、**必ず「その要素を壊すと赤になる」を 1 本確かめる**。
- **7-2 対応表の「段をまとめる」規則は、地と hover の組の差を消す。** 50 と 100、200 と 300 が同じトークンへ寄るため、`bg-x-50 hover:bg-x-100` は機械的に置き換えると hover の差が 0 になる。テストも型も緑のまま。⇒ 置き換えの後に「同じ文字列の中で、修飾の有無だけ違う同じトークン」を走査する（本サブは 8 か所を見つけた。文字の hover は走査の外に残した）。
- **7-3 「後のサブ」を ID で名指すコメントは `check-code-doc-refs.sh` で赤になる**（指示書がまだ無いため）。⇒ 未発行のサブは役割で書く（「M50 の最後のサブ（ゲートを開ける）」）。
