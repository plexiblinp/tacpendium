# 設計伝達レポート（例外レポート） — `M50-05`（ダークモードの画面の置き換え 4——設定 ・ウィザード ・認証ほか残りの群と共通の部品）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-06。`/ipf M50-05` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M50-05-recolor-remaining-and-shared.md` v1.0.0 |
| 実装コミット | ブランチ `claude/compassionate-cerf-6vktdd`（push 済み）。着手基点 `ae26f7f`。置き換え `ce25e3d` → E2E `558f1e6` → 取り込み `9bac19d` → **main（`M50-04`）の取り込み `b758cf7d`（2026-11-07。§4-7）** ほか（報告の文書のコミットを含む） |
| 関連 | 完了報告 `docs/progress/M50-05-completion-report.md` ／ レビュー `docs/progress/m50-05-review.md` |
| レビュー集計 | 高 1 / 中 1 / 低 4 ＝ 全 6 件。採用 6（低-3 は一部採用。見送った部分の理由は §4-5）/ 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `index.css` ・`tailwind.config.js` ・`components/ui/` ・ロケール ・`docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認（§9.4） | §9.4-1 ＝ **(a) 推奨案どおり**（開発者の回答。2026-11-06）。台帳 #15 の古い記述は「直さずに報告する」（開発者の回答。§4-3） |
| 手動確認（§7.1-4） | **2026-11-07 に受領**（開発のビルド＝`pnpm run dev`）。(a) 明るい配色 ・(b) 暗い配色とも問題なし。撤退条件 2 には当たらなかった |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-3（対応表に足した例外と、新しい注記 2 つ＝`popover-text` ・`disabled-same-step`）と §4-1（`M50-06` の材料＝残る生の色の全数）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

振る舞い ・API ・スキーマは変えていない。指示書 §7.4 が §1 に求めた数と形を置く。

### §1-1 前後の件数（`M50-03` 完了報告 §2 の取り方。`theme-color-map.ts` を除外）

| | 着手時（`ae26f7f`） | 本サブの後（`9bac19d`） | main（`M50-04`）の取り込み後（`b758cf7d`） |
|---|---|---|---|
| 全体 | 706 | 301 | **4** |
| 本サブの群（features 11 群 ＋ `components`〔ui 以外〕＋ ページ 7 本） | 406 | **1**（QR の白い地。§1-3） | 1 |

- 群の内訳（着手時）＝`features/wizard` 69 ・`config` 63 ・`components` 38 ・`auth` 30 ・`app-update` 23 ・`game-update` 16 ・`backup` 12 ・`data-migration` 11 ・`user` 10 ・`onboarding` 6 ・`combo-io` 6 ・`navigation-guard` 1 ／ ページ＝`IntakeHelperPage` 43 ・`ComboImportPage` 27 ・`HomePage` 27 ・`GameUpdateCombosPage` 15 ・`HealthCheckPage` 4 ・`WizardPage` 3 ・`SettingsPage` 2。
- 見張り（`RECOLORED_SCOPE`）には 0 件の `features/intake` ・`character` ・`trash` も足した。`features/physical-input`（0 件。コントローラの入力）は `M50-04` の領分として足していない。`"components/"` は先頭一致なので `components/ui/`（0 件）も見張る。

### §1-2 3 つの followup の部品の直し方

| followup（スラッグ） | 部品 | 直し方（地と文字は同じ要素の組） |
|---|---|---|
| `searchable-select-white-on-white-dark` | `web/src/components/SearchableSelect.tsx` | トリガー＝`border-input bg-card text-card-foreground hover:bg-muted/40`（旧は生の `bg-white` で文字色を持たず、継いだ明るい文字が白地に白）／ 選ばれた行＝`bg-info-subtle text-info-subtle-foreground` ／ 候補の hover＝`hover:bg-muted/40` ／ プレースホルダ ・矢印＝`text-muted-foreground` ／ ✓ ・選び直す＝`text-info` ／ 件数のバッジ＝`bg-info text-info-foreground`。ポップオーバーの地は `components/ui/popover` の既定のまま |
| `info-mark-popover-dark-text` | `web/src/components/InfoMark.tsx` | 説明文＝`text-popover-foreground`（§1-3 の例外）／ トリガー＝`text-muted-foreground hover:text-info` ・`ring-info` |
| `user-select-screen-white-dark` | `web/src/features/user/UserSelectScreen.tsx` | ページ＝`bg-muted/40` ／ 箱＝`bg-card text-card-foreground` ／ 説明＝`text-muted-foreground` ／ ボタン＝`border-input hover:bg-muted/40` |

- 同じ形（`bg-card` と同じ要素に `text-card-foreground`）を、生の `bg-white` の上で文字色を継いでいた要素の全数に当てた（上の 2 部品を含めて 24 か所。数えたコマンドは完了報告 §4.1）。
- ⇒ **`DES-005` §8.1 の規則に「生の白い地を `bg-card` にするときは、同じ要素に `text-card-foreground` を付ける（文字色を継がせない）」を足すかを判断してほしい**（`M50-01` の規則「地と文字を同じ要素で同時に」の具体形。`M50-03` までは継いだ `text-foreground` で足りるとして付けていなかった）。

### §1-3 対応表に足した例外（`web/src/lib/theme-color-map.ts` の `overrides` ・`theme-recolored-scope.test.ts` の `ALLOWED_RAW`）

| 場所（`where`） | クラス | 既定の行き先 | 例外の行き先 | 理由の鍵 |
|---|---|---|---|---|
| `features/config/QRCodeModal.tsx#close` | `hover:bg-gray-300`（同じ要素の地 `bg-gray-200`） | `bg-secondary` | `bg-secondary/80` | `hover-same-step` |
| `features/game-update/AffectedCombosButton.tsx#hover` | `hover:bg-amber-100`（同じ要素の地 `bg-amber-50`） | `bg-warning-subtle` | `bg-warning/15` | `hover-same-step` |
| `features/data-migration/DataMigrationBanner.tsx#dismiss` ・`features/onboarding/OnboardingBanner.tsx#dismiss` | `hover:text-slate-600`（同じ要素の文字 `text-slate-400`） | `text-muted-foreground` | `text-foreground` | `hover-same-step`（文字の hover の段。閉じる ×） |
| `features/wizard/Step03Character.tsx#skip` | `hover:text-gray-600`（同じ要素の文字 `text-gray-400`） | `text-muted-foreground` | `text-foreground` | 同上（スキップ） |
| `features/app-update/AppUpdateBanner.tsx#collapse` ・`features/game-update/GameUpdateBanner.tsx#postpone` | `disabled:text-slate-400`（同じ要素の文字 `text-slate-600`） | `text-muted-foreground` | `text-muted-foreground/50` | **新しい注記 `disabled-same-step`** |
| `features/app-update/AppUpdateSettingsInfo.tsx#collapse` | `disabled:text-gray-400`（同じ要素の文字 `text-gray-600`） | 同上 | 同上 | 同上 |
| `components/InfoMark.tsx#popover` | `text-slate-700` | `text-foreground` | `text-popover-foreground` | **新しい注記 `popover-text`** |
| `ALLOWED_RAW`：`features/config/QRCodeModal.tsx` | `bg-white`（`data-testid=qr-code-surface`） | — | 置き換えない | `qr-exception`（`D-1247` F） |

- **新しい注記 2 つ**：`popover-text`（ポップオーバーの中の文字は組の `text-popover-foreground` へ）・`disabled-same-step`（無効の文字が通常の文字と同じトークンへ寄って無効の見分けが消える所。無効の側を `/50` へ）。後者はレビュー 中-1 で足した。注記 `hover-same-step` の説明に「文字の hover の段」を書き足した。
- 既定の行き先は 1 つも変えていない。トークンも足していない（**撤退条件 1 には当たらなかった**）。
- ⇒ **`DES-005` §8.1（または対応表の注記を写す所）に、注記 `disabled-same-step` ・`popover-text` と「文字の hover の段」の扱いを足すかを判断してほしい。**

### §1-4 共通の部品が出る画面（§3.3-4）

| 部品 | 出る画面 |
|---|---|
| `SearchableSelect` | `CharacterSelector` 経由＝コンボ一覧 ・マイコンボ ・コンボ編集 ・比較の追加 ・確定反撃サーチ ／ マイリスト ・技の一括編集 ・他から引っ越し ・ゴミ箱 ・プリセット編集 ・設定（基本）・ウィザード Step03。`ComboListFilters` も直接使う |
| `ConflictDialog` ・`PreSaveDuplicateDialog` | コンボ編集 ・起き攻めの編集 |
| `InfoMark` | コンボ詳細のメタデータ ・コンボ編集（基本 ・レシピ ・修飾）・起き攻めのレシピ編集 |
| `FieldRequirementBadge` | コンボ編集（基本） |
| `Header` ・`Footer` ・`PageTitle` ・`ThemeToggle` | 全画面（生の色 0 件。変えていない） |

---

## §2 契約・設計に反する独自判断

なし。

---

## §3 製造の判断

### 3-1 開発者 ・設計卓へ確認して確定した点

| 点 | 決定 |
|---|---|
| §9.4-1 境界のページの振り分け | (a) 推奨案どおり（7 本は本サブ、Preset ／ Tag のページは `M50-04`。ホーム ・ヘルスチェックも本サブ） |
| 台帳 `web/CLAUDE.md` §1 #15 の古い記述 | 直さずに報告する（§4-3） |
| main（`M50-04`）の取り込みの衝突の解き方（2026-11-07） | 製造の案＝すべて両方を残し、`M50-04` の行を先に置く。製造が解いてよい（開発者が許可。§4-7） |
| `theme-color-map.test.ts` の下限（2026-11-07） | 案 (ii)＝`> 0` にして、`M50` の最後のサブ（ゲートを開ける）で見張りを全体へ広げるときにテストごと見直す（開発者の決定。§4-7） |

### 3-2 推測で進めた点（§9.2 の範囲）

- `overrides` の鍵の名前（`#close` ・`#hover` ・`#dismiss` ・`#skip` ・`#popover` ・`#collapse` ・`#postpone`）と注記の名前（`popover-text` ・`disabled-same-step`）。
- 対応表のテストの下限＝500 → 200（本サブの後 301 の下の切りのよい数。§4.4）。**→ main の取り込みの後に開発者の決定で `> 0` へ（§3-1 ・§4-7）。200 は撤回。**
- E2E の名前 ・見る要素（完了報告 §8.3）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 ★`M50-06`（ゲートを開ける）の材料＝残る生の色の全数（main の取り込み後 `b758cf7d`。4 件 ・2 ファイル）

| 件数 | ファイル（`web/src/` から） | 行 ・クラス | 理由 |
|---|---|---|---|
| 1 | `features/config/QRCodeModal.tsx` | `:54` `bg-white` | 例外（`qr-exception`。`ALLOWED_RAW` に載せた） |
| 3 | `lib/theme-contrast.ts` | `:84` `bg-gray-200` ／ `:91` `bg-red-50` ・`text-red-700` | コメントの例示（指示書 §1.3） |

- 数えたコマンドと出力は完了報告 §13.3（`M50-03` 完了報告 §2 と同じ grep。`theme-color-map.ts` を除外）。
- 本書の初版（`9bac19d` の時点）は 301 件 ・22 ファイルの表を載せていた。うち 297 件は `M50-04` の群で、`M50-04` のマージで 0 件になった。
- **`ALLOWED_RAW` の単位は「ファイル × クラス」。** QR の例外は `QRCodeModal.tsx` の他の `bg-white`（モーダルの箱。いまは `bg-card`）が戻っても隠す。`["./"]` へ反転するとき、単位を広げる（`M50-02` レビュー 中-3）のとあわせて見直してほしい。
- 見張り（`RECOLORED_SCOPE`）は `M50-02`〜`M50-05` の群を持つ（うち `M50-04` 7 項目 ・本サブ 22 項目）。反転すると `lib/theme-contrast.ts` のコメントの例示 3 件が `ALLOWED_RAW` に要る。

### 4-2 群の外の白い部品（本サブの画面から見えた）

- `features/tag/components/TagSelector.tsx`（コンボ編集のタグ欄。本サブの画面写真 `dark-07-info-mark` では白い欄のまま）＝`M50-04` の群。**main の取り込みの後は置き換え済み（生の色 0 件）。**

### 4-3 followup の候補（新規登録）：台帳 #15 の古い記述

- **スラッグ（案）**：`ui-theme-ledger-says-outside-storage-check`
- **何が起きるか**：`web/CLAUDE.md` §1 の台帳 #15（`ui-theme-v1`）の「読み手」の欄が「`web/public/theme-init.js`（`web/src` の外＝本検査の走査の外。…）」のまま。改善レーン 束 6 で `check-browser-storage-keys.sh` は `web/public/*.js` を走査するようになり（同スクリプト 34〜36 行 ・126 行の `DIRECT_ALLOW`）、記述は古い。
- **根拠**：`web/CLAUDE.md` §1 #15 の行 ／ `scripts/check-browser-storage-keys.sh:34-36 ・126`。本サブは同じ型の古い記述を `web/public/theme-init.js` の冒頭のコメントでだけ直した（指示書 §1.2-4）。
- **割付の候補**：台帳の書き足しを持つ次のサブ、または `M50-06`（ゲートを外すと #15 の「リリースのビルドでは読み書きしない」も変わるため、同じ行をまとめて直せる）。
- **新規登録**（既存行の更新ではない）。開発者は Plan で「直さずに報告する」を選んだ。

### 4-4 followup の処遇（設計卓が受理で書く分の材料）

- `searchable-select-white-on-white-dark` ・`info-mark-popover-dark-text` ・`user-select-screen-white-dark`＝§1-2 で直し、E2E（`web/e2e/m50-05-remaining-dark.spec.ts` の「コンボ一覧のキャラ選択のプルダウン」「インフォメーションボタンのポップオーバー」「ユーザー選択」）で暗い配色の地と比を見ている。手動確認 (b) は 2026-11-07 に「問題なし」で受領した＝閉じてよい。
- `theme-init-comment-says-outside-storage-check`＝`web/public/theme-init.js` の冒頭のコメントの 1 文を直した（コードは不変。`theme-init.test.ts` 緑）。

### 4-5 レビュー低指摘の繰越

- **低-3（一部採用）**：E2E のウィザードは Step 1（見出し ・説明 ・次へ）だけを見ている。選んだ言語の地（`info-subtle`）・LAN の警告の箱（`warning-subtle`）は E2E で見ていない。理由＝ステップを進める操作が要り、両方とも他のサブの E2E で見ているトークンの組であるため。手動確認 (b) と画面写真 `dark-03-wizard-step2` で見る。

### 4-6 後のサブの指示書に書いてほしいこと

- **無効の文字（`disabled:`）も同じトークンへ寄って見分けが消える**（`text-slate-600 disabled:text-slate-400` → muted ／ muted）。hover の段と同じく、置き換えの後に「同じ文字列の中で `disabled:` の有無だけ違う同じトークン」を走査すること（本サブはレビューで見つかった）。
- **ポップオーバーの開くアニメーション**：画面写真をポップオーバーを開いた直後に撮ると半透明に写る（明るい配色でも同じ）。撮る前に数百 ms 待つ。

### 4-7 main（`M50-04`）の取り込み（`D-1278`。2026-11-07）

- **1 回目**：`git fetch origin` → `git merge origin/main` が 4 ファイル ・5 塊で衝突。規律どおり `git merge --abort` して報告した。設計卓が見込んでいた鍵（`border-gray-400` ・`border-slate-900` ・`text-amber-900`）は衝突しなかった（本サブはこの 3 つに足していない）。衝突した 5 塊は次のとおり。
  - `theme-color-map.ts`：注記の説明 ・`bg-amber-100` の `overrides` の末尾（本サブ `AffectedCombosButton.tsx#hover` ／ `M50-04` `GamepadInputNotice.tsx#dismiss`）
  - `theme-color-map.test.ts`：下限（200 ／ 400）
  - `theme-recolored-scope.test.ts`：`RECOLORED_SCOPE` の末尾
  - `progress-log.md`：末尾の索引行
- **2 回目**：開発者の許可（§3-1）で、両方を残し `M50-04` の行を先に置いて解いた。下限は `> 0`。マージのコミット `b758cf7d`。`theme-color-map.ts` の鍵の重複 0 件 ・衝突の印の残り 0 件。
- **取り込み後**：残り 4 件（§4-1）・見張り 29 項目（`M50-04` 7 ・本サブ 22）。段 (ii) は Go EXIT=0 ・FAIL 0 ／ Vitest 4182 passed ／ E2E 541 passed ・✘ 0。**`m50-04-input-tag-preset-dark.spec.ts` の 6 本はすべて緑**（本サブで直した `SearchableSelect` ほか共通の部品が出る `M50-04` の画面を含む）。
- **下限の扱い**：`> 0` は空振りの検出としてはほぼ意味を持たない（陽性対照は `theme-recolored-scope.test.ts` が持つ）。`M50` の最後のサブで見張りを `["./"]` へ広げるときに、このテストごと見直してほしい（開発者決定）。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat ae26f7f -- web/src/index.css web/tailwind.config.js web/src/components/ui` ＝空
- `git diff --stat ae26f7f -- web/src/features/{gamepad,keyboard,preset,tag,physical-input} web/src/pages/Preset*.tsx` ＝空
- `git diff --stat ae26f7f -- internal cmd migrations docs/design docs/handover/followup-backlog.md` ＝空
- `web/public/theme-init.js` の差分はコメントの 2 行だけ（`theme-init.test.ts` 緑）
- 既存の E2E は明るい配色のまま（`make e2e` 全数は完了報告 §8.4）

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-005` §8.1：§1-2 の「生の白い地を `bg-card` にするときは同じ要素に `text-card-foreground`」を規則に足すか。
- [ ] `DES-005` §8.1（または対応表の注記の写し）：注記 `popover-text` ・`disabled-same-step` と「文字の hover の段」。
- [ ] 台帳 `web/CLAUDE.md` §1 #15 の古い記述（§4-3。CHANGE を要するかは設計卓の判断）。

番号は起票時に registry で採番。マイグレは作っていない。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施は設計担当）。

- **hover の段の走査を、無効（`disabled:`）・フォーカス等の他の状態の修飾にも広げる。** 「同じ文字列の中で修飾の有無だけ違う同じトークン」は、置き換えの規則が段を潰すすべての状態で起きうる。hover だけを走査すると、無効の見分けが消えた所をレビューまで見逃す（本サブで 3 か所）。⇒ 走査の対象を「修飾つきのクラス全般」にすると機械で拾える。
- **コメントの中の生の色は、文字列の単位の置き換えの道具が拾わない**が、見張りのテストは拾う。⇒ 置き換えの後に見張りを回せば機械で残りが出る（本サブで 2 か所）。
