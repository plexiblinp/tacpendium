# M50-02 完了報告 — ダークモードの画面の置き換え 1（コンボ）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M50-02-recolor-combo.md` v1.0.0 |
| ブランチ | `claude/m50-02`（着手時は detached HEAD。開発者の許可＝2026-11-05 で名前を付けた） |
| 着手基点 | `46e5654` |
| 作成日 | 2026-11-05 |
| レビュー | `docs/progress/m50-02-review.md`（高 3 ・中 3 ・低 6。「高」の不採用 0 件） |

## 0. Plan の承認（§9.4。2026-11-05）

- §9.4-1 は開発者が設計卓へ回し、設計卓が回答した（**`D-1263`**）。
  - 1 ＝ **(a)**：ページのファイルは本サブ、中の部品はそれぞれの群のサブ。
  - 2 ＝ ゴミ箱の 2 ページは本サブ ／ `GameUpdateCombosPage` ・`ComboImportPage` は `M50-05`。
  - 参考の判断（本登録の印は `success` のまま ・仮登録の印は `provisional`）に同意。
- ⇒ 本サブの群＝`features/combo` 544 ＋ `features/mycombo` 53 ＋ ページ 7 本 119 ＝ **716 件**。

## 1. 作ったもの（§1.2 の 1〜4）

| # | 作ったもの | 場所 |
|---|---|---|
| 1 | 群の生の色のクラスを 0 件にした | 群の 65 ファイル（§2） |
| 2 | 置き換え済みの群の見張り | `web/src/lib/theme-recolored-scope.test.ts`（§4）／ 走査の補助 `web/src/test/raw-color-scan.ts` |
| 3 | 暗い配色のコンボの画面の E2E | `web/e2e/m50-02-combo-dark.spec.ts`（§6.3） |
| 4 | 台帳 #15 の番号 | `web/CLAUDE.md` §1 #15 の根拠の列＝「CHANGE 未採番（設計卓が受理で書く）」→「**CHANGE-290**（番号の書き込みは `M50-02`）」。ほかの行は変えていない |

### 1.1 変更統計（`E-225`）

```
$ git diff --stat 46e5654 | tail -1
 77 files changed, 798 insertions(+), 476 deletions(-)
$ git diff --stat 46e5654 -- web/src/test/raw-color-scan.ts web/src/lib/theme-recolored-scope.test.ts web/e2e/m50-02-combo-dark.spec.ts web/src/lib/theme-color-map.ts web/src/lib/theme-color-map.test.ts web/CLAUDE.md
 web/CLAUDE.md                             |   2 +-
 web/e2e/m50-02-combo-dark.spec.ts         | 161 ++++++++++++++++++++++++++++++
 web/src/lib/theme-color-map.test.ts       |  31 ++----
 web/src/lib/theme-color-map.ts            |  70 +++++++++++--
 web/src/lib/theme-recolored-scope.test.ts |  73 ++++++++++++++
 web/src/test/raw-color-scan.ts            |  51 ++++++++++
```

- **新規の 3 ファイル（`raw-color-scan.ts` ・`theme-recolored-scope.test.ts` ・`m50-02-combo-dark.spec.ts`）は `+` だけ**（作る前に同名が無いことを確かめた）。
- deletions が additions を 3 行以上上回るファイルは `theme-color-map.test.ts` の 1 本だけ（`8 / 23`）。走査の正規表現と補助を `raw-color-scan.ts` へ切り出したためで、テストの `it` は 3 本のまま（消えたテストは無い）。
- 群の部品の差分は、クラス名の置き換えだけである（1 行の中の置き換え。足した行 ・消した行は §3 の例外のコメントを除いて無い）。

### 1.2 変えていないもの（§2.2）

`index.css` ・`tailwind.config.js` ・ロケール ・共通ヘッダ ・設定画面 ・`components/`（`components/ui/` を含む）・群の外の部品とページ ・`internal/` ・`cmd/` ・`migrations/` ・`docs/design/` ・`docs/handover/`（`followup-backlog.md` は 0 文字）。対応表の既定の行き先も変えていない（足したのは `overrides` と注記の鍵だけ）。

## 2. 件数（`E-873`。`M50-01` 完了報告 §3.1 と同じ取り方。`theme-color-map.ts` を除外）

```bash
RE="\b([a-z0-9-]+:)*(bg|text|border|ring|divide|outline|from|to|via|fill|stroke|placeholder|ring-offset|accent|caret|decoration|shadow)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(-[0-9]{2,3})?(/[0-9]+)?\b"
grep -rnoE --include='*.tsx' --include='*.ts' --exclude='*.test.ts' --exclude='*.test.tsx' \
  --exclude='theme-color-map.ts' "$RE" src > raw.txt
wc -l < raw.txt
```

| | 着手時（`46e5654`） | 本サブの後 |
|---|---|---|
| 全体 | **1,858** | **1,142**（91 ファイル） |
| `features/combo` | 544 | **0** |
| `features/mycombo` | 53 | **0** |
| `pages/ComboListPage.tsx` | 42 | **0** |
| `pages/ComboDetailPage.tsx` | 26 | **0** |
| `pages/ComboEditorPage.tsx` | 2 | **0** |
| `pages/ComparePage.tsx` | 13 | **0** |
| `pages/MyComboPageRoute.tsx` | 0 | 0 |
| `pages/TrashPage.tsx` | 9 | **0** |
| `pages/TrashComboDetailPage.tsx` | 27 | **0** |
| 群の計 | **716** | **0** |

- 減った数は 1,858 − 1,142 ＝ **716**（群の件数と一致。群の外は 1 件も触っていない）。
- 着手時の全体 1,858 は `M50-01` の後の 1,857 より 1 件多い（`M50-01` の後に入った群の外の変更。本サブとは無関係）。
- **群の残り（本サブの後の HEAD。後のサブの材料）**＝`pages` 193 ・`features/punish` 148 ・`features/setplay` 126 ・`features/setup` 122 ・`features/gamepad` 92 ・`features/wizard` 72 ・`features/config` 63 ・`features/keyboard` 62 ・`features/preset` 56 ・`features/tag` 51 ・`components`（ui 以外）38 ・`features/auth` 30 ・`features/app-update` 23 ・`features/game-update` 16 ・`features/backup` 12 ・`features/data-migration` 11 ・`features/user` 10 ・`features/onboarding` 6 ・`features/combo-io` 6 ・`features/navigation-guard` 1 ・`features/moves` 1。

## 3. 置き換えの仕方と、対応表の外の例外（§4.1 ・§4.2）

### 3.1 置き換えの仕方

- 対応表 `theme-color-map.ts` の行き先どおり、**文字列の単位**で置き換えた（`"…"` ・`'…'` ・テンプレート文字列。三項の各枝 ・定数の表 ・`cn(...)` の引数を含む）。修飾（`hover:` ・`focus-within:` ・`data-[state=active]:` ・`disabled:` 等）はそのまま付け替えた。
- **地と文字は同じ要素で同時に替えた**（同じクラスの文字列の中で一度に置き換えるので、片方だけ替わる要素は無い）。
- **`text-white`（24 件）**：同じ文字列の地のトークンの `-foreground` へ。三項の枝が分かれるテンプレートでは、その枝の文字列の地を見た。地が別の文字列にあった 3 件（`OptionButtonGroup.tsx` の数字の見出し）は手で決めた：ピル（地 `bg-primary`）の `text-white/80` → `text-primary-foreground/80` ／ 長方形（地 `bg-info`）の `border-white/60 text-white` → `border-info-foreground/60 text-info-foreground`。
- **削除ボタン**：群の中の塗りの赤（`bg-red-600`）は `bg-destructive` ＋ `text-destructive-foreground` へ。`text-white` を持っていた所は組の規則で揃った。**元に `text-white` が無く、文字色を `AlertDialogAction` の既定（`text-primary-foreground`）に任せていた 3 か所**（`DeleteComboConfirm.tsx` ・`PermanentDeleteConfirm.tsx` の `bg-destructive`、`PromoteToFinalButton.tsx` の確認の `bg-success`）は、組の規則が働かないため、レビュー 高-1 を受けて `text-destructive-foreground` ／ `text-success-foreground` を手で足した（`df904ef`）。薄い赤の削除ボタン（`bg-red-50`）は `bg-destructive-subtle` ＋ `text-destructive`。
- **`hover-strong`（700 段）**：`hover:` の付いた所は `/90`。1 件だけ `hover:` の無い 700 段がある（`ComboEditorCharacterField.tsx:51` の編集モードの印 `bg-emerald-700`）。塗りの印として `bg-success` にした（`/90` は付けない＝hover ではないため）。
- **強度色**：`ControllerButton.tsx` の `TONE_STYLES` の中だけ `strength-*`（既存の `overrides`）。同じファイルの危険ボタンは `destructive` の群。

### 3.2 対応表に足した例外（`overrides`。§7.1-2）

| 場所（`where`） | クラス | 既定の行き先 | 例外の行き先 | 理由の鍵 ・理由 |
|---|---|---|---|---|
| `ComboCard.tsx#draftBadge` ・`ComboTableRow.tsx#draftBadge` ・`ComboDetailHeader.tsx#draftBadge` | `bg-amber-100` | `bg-warning-subtle` | `bg-provisional-subtle` | （鍵なし。`DRAFT_BADGE` 定数のコメント）仮登録の印。値は warning と同じ別名。**本登録の印（緑）は `success` のまま、`final`（紫）へは寄せない**（`D-1263`） |
| 同上 | `text-amber-800` | `text-warning-subtle-foreground` | `text-provisional-subtle-foreground` | 同上 |
| `EditorTabNav.tsx#hover` | `hover:bg-blue-100`（地 `bg-blue-50`） | `bg-info-subtle` | `bg-info/15` | `hover-same-step` |
| `PromoteToFinalButton.tsx#hover` | `hover:bg-emerald-100`（地 `bg-emerald-50`） | `bg-success-subtle` | `bg-success/15` | `hover-same-step` |
| `VirtualController/ControllerButton.tsx#danger` ・`ComboDetailPage.tsx#delete` ・`TrashComboDetailPage.tsx#permanentDelete` | `hover:bg-red-100`（地 `bg-red-50`） | `bg-destructive-subtle` | `bg-destructive/15` | `hover-same-step` |
| `ComboEditor.tsx#hover` ・`ModifiersEditor.tsx#hover` | `hover:bg-gray-300`（地 `bg-gray-200`） | `bg-secondary` | `bg-secondary/80` | `hover-same-step` |
| `StepRow.tsx#replacing` | `hover:bg-amber-600`（地 `bg-amber-500`） | `bg-warning` | `bg-warning/90` | `hover-same-step` |
| `OptionButtonGroup.tsx#pillOn` | `border-slate-700`（選ばれたピルの枠） | `border-input` | `border-primary` | （鍵なし。表の行のコメント）既定だと選ばれていないピルと同じ薄い枠になる（レビュー 低-1） |

- **`hover-same-step`（新しい注記の鍵）**：地と hover が既定では同じトークンへ寄る（50 → 100 ／ 200 → 300 ／ 500 → 600）ため、**そのまま置き換えると hover の差が消える**所（8 か所）。hover だけを別の行き先へ寄せた（薄い地 → 群の `DEFAULT` の `/15` ／ `secondary` → `secondary/80` ／ 塗り → `/90`）。
  - **★明るい配色では hover の向きが少し変わる所がある**：`secondary/80` は元の gray-300（地より濃い）ではなく、地より薄くなる。差が消えるよりよいと判断した（推測。手動確認 (a) で見てもらう）。
- **`where` は `web/src` からの相対パス**に揃えた（表の上の場所の列はファイル名だけで略記した。`TONE_STYLES` も `features/combo/components/…` へ。レビュー 低-6）。`#` の後ろはコード中の名前とは限らない（`#hover` 等）。
- **`hover-same-step` の調査は `bg` だけで閉じた**。文字の hover の段（`StepRow.tsx:123` の `text-slate-400 hover:text-slate-600` 等）と、`MyComboStatusTabs.tsx` の選ばれていないタブ（500 段）と選ばれたタブ（700 段）の文字色は、同じトークンへ寄って差が消えた。地 ・下線で見分けられ、読めることには影響しない（レビュー 低-2。記録のみ）。
- `overrides` の要素に `note`（任意）を足した（`ColorMapEntry` の型）。`theme-color-map.test.ts` の「行き先は意味の色」は `overrides` の行き先も見ており、緑。
- **鍵の名前 ・場所の名前（`#draftBadge` 等）は推測で付けた**（§9.2）。
- **撤退条件 1（意味の色が足りない）には当たらなかった**。

## 4. 置き換え済みの群の見張り（§4.3）

- `web/src/lib/theme-recolored-scope.test.ts`
  - `RECOLORED_SCOPE`：`web/src` からの相対パス（末尾 `/` はディレクトリ、`"./"` は全体）。本サブは 2 ディレクトリ ＋ 7 ページを入れた。
  - `ALLOWED_RAW`：群の中で残してよい生の色（ファイル ・クラス ・理由）。今は 0 件。
  - テスト 5 本：**正規表現の陽性対照**（固定の文字列で生の色 6 件を拾い、意味の色は拾わない。群が 0 件のとき、壊れた正規表現でも緑になるのを防ぐ＝レビュー 中-3）／ 一覧の各項目が実在する（書き違えで空振りしない）／ 走査が空振りしていない ／ **群に生の色が 0 件** ／ `ALLOWED_RAW` に余りが無い。
- **後のサブは `RECOLORED_SCOPE` に自分の群を足すだけ**。`M50-06` は `["./"]` にして、QR の白い地などを `ALLOWED_RAW` へ載せる形を想定した（コメントに書いた）。
- 走査の正規表現は `src/test/raw-color-scan.ts` に 1 つだけ置き、`theme-color-map.test.ts` も同じものを使う形へ改めた（同じ正規表現を 2 か所に持つと、片方だけ直して見張りが空振りするため）。動的に組み立てるクラス名（三項 ・テンプレート ・定数の表）も、ソースの文字を走査するので拾う。群の中に色名を部分で組み立てる形（`bg-${color}-100` 等）は 0 件（実査）。

## 5. 破壊確認（§4.4。壊すのは 1 か所ずつ ・必ず戻した）

### 5.1 群の 1 ファイルに生の色を 1 つ戻す → 見張りが赤

- 壊し方：`MyComboPage.tsx` の空のカードの `bg-card` を `bg-white` へ戻した（`git diff --stat` ＝ 1 file, 1 insertion, 1 deletion）。
- `pnpm exec vitest run src/lib/theme-recolored-scope.test.ts` → **EXIT=1**。

```
     × 置き換え済みの群に生の色のクラスが 0 件 56ms
features/mycombo/components/MyComboPage.tsx:333 bg-white: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 3 passed (4)
```

- 戻した（退避した原本をコピー）。`git status --short` の出力は空。

### 5.2 E2E で置き換えた要素を生の `bg-white` に戻す → 赤

- 壊し方：`ComboDetailHeader.tsx` の `<header className="bg-card …">` を `bg-white` へ戻した。
- `make e2e-only P=m50-02` → **EXIT=2**。

```
  ✘  2 [chromium] › e2e/m50-02-combo-dark.spec.ts:132:3 › M50-02 暗い配色のコンボの画面 › コンボ詳細: ページの地 ・カード ・ボタン ・仮登録の印 (705ms)
    Error: 見出しのカード の地が暗い(rgb(255, 255, 255))
    Expected: < 0.1
    Received:   1
  1 failed
  3 passed (50.6s)
```

- 戻した。戻した直後の `git status --short` の出力は ` M web/e2e/m50-02-combo-dark.spec.ts` だけ（下の ★ の spec の直しが未コミットだったため。部品のファイルは戻っている）。spec の直しをコミットした（`6134dad`）直後の `git status --short` は**空**（レビュー 低-5）。
- **★1 回目の破壊確認は赤にならなかった**（`main header` の `.first()` が、`<main>` の中にある**共通ヘッダ**〔`<Header/>` も `header` 要素〕を拾い、見出しのカードを見ていなかった）。spec を「仮登録の印を持つ `header`」で絞る形に直し（`6134dad`）、やり直して赤を得た。**破壊確認が無ければ、緑のまま見ていない spec が残っていた。**

## 6. テスト

### 6.1 基準値（着手時 `46e5654`。出力はファイルへ全量）

```bash
pnpm install --frozen-lockfile                                      # → EXIT=0（Done in 6.8s using pnpm v10.34.8）
make -C /home/user/combomgr test-go-debug > go.txt 2>&1; echo "EXIT=$?"   # → EXIT=0
grep -cE "^--- FAIL" go.txt                                         # → 0
grep -cE "^ok " go.txt                                              # → 73
make -C /home/user/combomgr test-web > web.txt 2>&1; echo "EXIT=$?"      # → EXIT=0
grep -E "Test Files|Tests " web.txt                                 # → Test Files 296 passed (296) ／ Tests 4083 passed (4083)
make -C /home/user/combomgr e2e > e2e.txt 2>&1; echo "EXIT=$?"          # → EXIT=0
grep -cE '^\s+✘' e2e.txt                                            # → 0
grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" e2e.txt          # → 513 passed (15.1m)
```

### 6.2 段 (i)

- `make test-web-related F=…`（変えた 65 ファイル ＋ 見張り ＋ 補助）→ EXIT=0、Test Files 76 passed、Tests 1302 passed。
  - 初回は `ComboEditorBasicFields.test.tsx` の 1 件が赤（`slate-700` ・`blue-600` の部分文字列を見ていた）。下の表のとおり追随した。
- `pnpm exec tsc --noEmit -p tsconfig.json` → EXIT=0 ／ `pnpm typecheck:e2e` → EXIT=0。
- `make e2e-only P=m50-02` → EXIT=0（4 passed）。
- `check-ui-japanese-literals.sh` → EXIT=0（現在 0 行 ／ ベースライン 0 行）・`check-import-order.sh` ・`check-browser-storage-keys.sh` → 違反なし ・`check-enum-sync.sh` → EXIT=0（情報提供型。「ベースラインから 6 件減少。BASELINE_SCATTER を 23 へ更新してよい」と出た。ベースラインの更新は本サブの範囲の外として触っていない）。

**既存のテストの期待を変えたもの**（理由はどれも同じ＝クラス名を意味の色の名前へ置き換えたため。明るい配色の色は同じ〔対応表の近い値〕）

| テスト | 旧 | 新 |
|---|---|---|
| `ComboEditorBasicFields.test.tsx`（青い帯） | `focus-within:bg-sky-100` | `focus-within:bg-info-subtle` |
| `ComboEditorBasicFields.test.tsx`（方式のピルと値のボタン） | 部分文字列 `slate-700` ／ `blue-600` | クラスの単位で `bg-primary` ／ `bg-info` |
| `ComboListFilters.test.tsx`（見出しの見た目） | `text-slate-500` | `text-muted-foreground` |
| `EditorTabNav.test.tsx` | `focus-within:bg-sky-100` | `focus-within:bg-info-subtle` |
| `ModifiersEditor.test.tsx` ・`RecipeBuilder.test.tsx`（警告色） | `/border-red/` | `/border-destructive/` |
| `OptionButtonGroup.test.tsx`（選択中） | 部分文字列 `bg-blue-600` | クラスの単位で `bg-info` |
| `e2e/m48-02-combo-screens.spec.ts` | コメントの `focus-within:bg-sky-100` | `focus-within:bg-info-subtle`（コメントだけ。計算後の色を見る形は不変） |

- 部分文字列から**クラスの単位**へ改めたのは、`bg-info` が `bg-info-subtle` の部分文字列でもあるため（部分一致のままだと選ばれていない状態でも当たりうる）。

### 6.3 E2E（§5）の中身 ＝ `web/e2e/m50-02-combo-dark.spec.ts`

`colorScheme: "dark"`。各テストで API から仮登録のコンボを 1 本作る。計算後の背景を祖先へたどって重ね（`bg-muted/40` のような半透明の地があるため）、相対輝度と文字との比を求める。

| 画面 | 見る要素 |
|---|---|
| コンボ一覧 | ページの地（`main`）・絞り込みの見出し ・絞り込みの欄 ・入力欄（`select`）・表の最初の行 ・「比較/書き出し対象選択」ボタン |
| コンボ詳細 | ページの地 ・見出しのカード（仮登録の印を持つ `header`）・メタ情報のカード ・編集ボタン（塗り）・削除ボタン ・仮登録の印 |
| コンボ編集 | 基本情報の欄 ・メモの入力欄 ・群の移動ボタン ・保存ボタン（塗り） |
| マイコンボ | ページの地 ・並びの欄 ・ステータスのタブ |

- 地の基準：相対輝度 < 0.1（暗い）。文字：比 ≥ 4.5。
- **容器**（`main` ・絞り込みの欄 ・基本情報の欄 ・並びの欄）は**地の暗さ**を見るためのもので、文字の比は容器が継いだ色についての値である。中の文字は、ボタン ・印 ・入力欄 ・見出しを個別に見ている（レビュー 低-4。記録のみ）。
- **塗りのボタン（編集 ・保存）は、地が暗いかを見ず、白く光っていない（相対輝度 < 0.6）ことと比だけを見る**。暗い配色の塗りは 400 の明るい塗りに暗い文字を載せる形だからである（`M50-01` §2.5）。初回はこれを地の基準で見て赤になり、spec の側を直した（実装の誤りではない）。
- **★入力欄は `select` を見た**。絞り込みの入力欄の多くは `components/SearchableSelect`（群の外＝`M50-05`）で、暗い配色では白いまま（§8）。
- 既存の spec は明るい配色のまま（段 (ii) の E2E 全数で確かめる）。

### 6.4 段 (ii)（出力はファイルへ全量）

**最終＝取り込みの後（`2639505` で実測。`df904ef` の取り込みを含む）**

```bash
make -C /home/user/combomgr test-go-debug > go.txt 2>&1; echo "EXIT=$?"   # → EXIT=0
grep -cE "^--- FAIL" go.txt                                                 # → 0
grep -cE "^ok " go.txt                                                      # → 73
make -C /home/user/combomgr test-web > web.txt 2>&1; echo "EXIT=$?"        # → EXIT=0
grep -E "Test Files|Tests " web.txt   # → Test Files  297 passed (297) ／ Tests  4088 passed (4088)
grep -cE '^\s+×' web.txt              # → 0
make -C /home/user/combomgr e2e > e2e.txt 2>&1; echo "EXIT=$?"             # → EXIT=0
grep -cE '^\s+✘' e2e.txt              # → 0
grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" e2e.txt   # → 517 passed (13.4m)
```

- 基準値との差：Vitest は +1 ファイル（見張り）・+5 件（見張り 5 本。`theme-color-map.test.ts` は 3 本のまま）。E2E は +4（`m50-02-combo-dark.spec.ts` の 4 本。既存の 513 本は明るい配色のまま緑）。Go は不変（Go のファイルは 0 行）。
- 1 回目（取り込みの前 `6134dad`）＝Go EXIT=0（FAIL 0 ・ok 73）・Vitest EXIT=0（297 ・4087）・E2E EXIT=0（517 passed (14.0m) ・✘ 0）。取り込みでソースを変えたため、上の最終で置き換えた。
- `2639505` の後に入れたのは `4e90eb2`（見張りのテストと spec の**コメントだけ**。まだ無いサブの ID を名指さない形へ。§7）。振る舞いは変えていない。

## 7. 品質チェック（§7.3）

`check-artifact-integrity.sh` を 1 本目に、`scripts/check-*.sh` の全数（リリース系の 5 本を除く）を回した。

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=1 → 直して EXIT=0（下）
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0      # 結果: 型に無いファイルなし
check-doc-refs EXIT=0
check-enum-sync EXIT=0          # 情報提供型。「ベースラインから 6 件減少。BASELINE_SCATTER を 23 へ更新してよい」
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=1 → Phase D の索引行で EXIT=0（§11）
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0   # 現在 0 行 / ベースライン 0 行
```

- **`check-code-doc-refs`**：本サブで書いたコメントが、まだ指示書の無いサブ（`M50-03` ・`M50-06`）を名指していた 4 か所（見張りのテスト 3 ・spec 1）で NG。「M50 の後のサブ」「M50 の最後のサブ（ゲートを開ける）」へ書き換えた（`4e90eb2`）。直した後は「結果: OK どの種類もベースラインから増えていない」。残る `CHANGE-008` の 2 件は既存（ALLOW 表の範囲）。
- **`check-enum-sync`** のベースラインの更新は本サブの範囲の外として触っていない。

## 8. 後のサブの材料（設計伝達レポート §4 にも書く）

- **群の中から見える、群の外の白い部品**（生の `bg-white` を持ち、本サブの群が import している）。暗い配色の写真で白く残っていたのはこれらである。
  - `components/SearchableSelect.tsx`（一覧のキャラ選択 ・ヒット種別 ・始動技）→ `M50-05`。**★白く残るだけでなく、読めない**：地が `bg-white` で文字色を持たないため、選んだ値が暗い配色で白地に白になる（写真 `list-dark` のキャラ選択の「リュウ」が読めない）。原因は `M50-01` から（レビュー 中-1）。⇒ **`M50-05` を `M50-06`（ゲートを開ける）より先に置く必要がある**
  - `features/tag/components/TagSelector.tsx`（編集のタグ欄）→ `M50-04`
  - `features/setplay/components/SetplaySuggestionSection.tsx`（詳細の「セットプレイ自動提案」）→ `M50-03`
  - `features/setup/components/SetupRecipeEditor.tsx` ・`SetupAccordionItem.tsx` → `M50-03`
  - `features/keyboard/components/KeyboardStatusControl.tsx` ・`features/gamepad/components/GamepadRecipeReadout.tsx`（レシピ入力）→ `M50-04`
- **方式のピルの選択色は、明るい配色でも一段濃くなった**（旧 `bg-slate-700` → `bg-primary`＝slate-900 相当。対応表の既定の行き先 `dark-surface` どおり。レビュー 高-2 で分かった）。手動確認 (a) で見てもらう。
- **暗い配色の `bg-primary` は明るい塗り**（`OptionButtonGroup` のピルの選択中は、明るい配色では濃い灰、暗い配色では白に近い地に暗い文字）。読めるが、明暗で見え方が反転する。対応表の規則どおり（`bg-slate-700` → `bg-primary`）であり変えていない。手動確認 (b) で見てもらう。
- 対応表の「50 と 100 が同じ行き先」は、後の群でも hover の差を消す。本サブの `hover-same-step` の行き先（§3.2）を後のサブも使える。**★暗い配色では `/15` の段差は小さい**（`EditorTabNav` の info は輝度がほぼ同じ＝レビュー 中-2）。手動確認 (b) で見てもらい、値を変えるかを決める。
- **`theme-color-map.test.ts` の「1,000 件超」の下限**は本サブの後で 1,142 件。`M50-03` の置き換えで割れる（同テストのコメントどおり下げる）。本サブで足した陽性対照（§4）があるので、下限は空振りの検出に頼らなくてよい。
- **`ALLOWED_RAW` の単位は「ファイル × クラス」**。`M50-06` で `["./"]` へ反転するときは、表そのもの（`theme-color-map.ts`）のように 1 ファイルに多数のクラスを持つものを外す形へ広げる必要がある（レビュー 中-3）。

## 9. 開発者の手動確認（§7.1-4）

- 画面写真：E2E のスタック（ゲートが開いたビルド ・使い捨ての DB）に対し、**一時的な spec**（`web/e2e/zz-m50-02-shots.spec.ts`。撮った後に消した。`git status --short` は空）で、一覧 ・詳細 ・編集 ・マイコンボ ・比較 ・ゴミ箱を明るい ／ 暗いの両方で撮った（1280×900、deviceScaleFactor 2）。scratchpad に置き、開発者へ渡した。リポジトリにはコミットしていない。
- 見てほしい観点：(a) 明るい配色＝方式のピルの選択色が一段濃い（§8）・hover の向き（`secondary/80` は地より薄くなる＝§3.2）・選ばれたピルの枠 ／ (b) 暗い配色＝`hover-same-step` の `/15` の段差の強さ（§8）・`bg-primary` の明暗の反転。
- 結果：**2026-11-05 に受領**（開発のビルド＝`pnpm run dev`）。

### 9.1 (a) 明るい配色

| # | 箇所 | 開発者の結果 | 扱い |
|---|---|---|---|
| a-1 | 編集 → 基本情報の「入力方式」のピル（選択中。`OptionButtonGroup.tsx` の `isPill && on`） | **従来の色へ戻したい** | **撤退条件 2 に当たる**。設計卓へ回す（開発者の選択） |
| a-2 | 「仮登録として保存」のトグル（スイッチ） | 元々緑だったので戻したい | 本サブの置き換えによる変化ではない（下）。新しい見た目の要望として設計卓へ回す |
| a-3 | 灰色のボタン 2 か所（`hover-same-step` の `secondary/80`） | どれか分からなかった | 場所を開発者へ示した（下）。見え方の結果は**未確認** |
| — | 上の外（一覧 ・詳細 ・マイコンボ ・比較 ・ゴミ箱 ・印 ・削除の赤 ・強度ボタン） | 指摘なし | — |

- **a-1 ピルの色（撤退条件 2）**
  - 前後：旧 `bg-slate-700`（`border-slate-700` ・`text-white`）→ 今 `bg-primary`（明るい配色で slate-900 相当）・`border-primary` ・`text-primary-foreground`。対応表の既定の行き先（注記 `dark-surface`）どおり。写真は手動確認の前に渡した `edit-light.png`（後）。前は `46e5654` の見た目。
  - 今ある意味の色に、明るい配色で slate-700 になるものは無い（`primary`＝slate-900 相当 ・`secondary`＝slate-200 ・`muted-foreground`＝明度 40%）。⇒ ちょうど戻すには `index.css` に色を足す必要がある。`index.css` は本サブでは触らない（§2.2 ・§9.1）。同時期の `M51-03` とも重なる。
  - 案：新しい色（例 `selected-strong`＝明るい slate-700 ／ 暗い slate-200、文字の組 `-foreground`）を足し、`OptionButtonGroup.tsx#pillOn` の `overrides` に使う。
  - **開発者は「設計卓へ回す（ちょうど戻す）」を選んだ。本サブは今の色のまま閉じる。**
- **a-2 トグルの色**
  - トグルは `components/ui/switch.tsx` の `Switch` で、オンの色は `data-[state=checked]:bg-primary`（明るい配色＝濃い紺）。
  - `010d439`（`M50-01` の前）から同じであり、`M50-01` ・`M50-02` とも変えていない（`git log -- web/src/components/ui/switch.tsx` の最後は `52e057e`）。⇒ 本サブの置き換えによる変化ではない。
  - 緑（`success`）にするのは新しい見た目の決定で、`components/ui/` は本サブの範囲の外。⇒ 設計卓へ回す（全スイッチか、この 1 か所だけかも含めて）。
- **a-3 灰色のボタン 2 か所**（開発者へ示した場所）
  - 警告つき保存の後のダイアログの「このページに留まる」（`ComboEditor.tsx:1558`）。
  - 修飾の編集ダイアログの「キャンセル」（`ModifiersEditor.tsx:199`）。

### 9.2 (b) 暗い配色

**本サブの群（一覧 ・詳細 ・編集 ・マイコンボ ・比較 ・ゴミ箱の地 ・カード ・ボタン ・印）について、読めないという報告は無かった。** 報告はすべて群の外である。リリースのビルドではゲートが閉じているため、利用者には見えない。

| 開発者の報告 | 部品 ・画面 | 担当の見込み |
|---|---|---|
| 詳細の「セットプレイ自動提案」が白のまま | `features/setplay/components/SetplaySuggestionSection.tsx` | `M50-03` |
| 一覧のヒット種別 ・始動技 ・タグ ・対象キャラが白のままで読めない | `components/SearchableSelect.tsx`（設計伝達レポート §4-1）・タグの選択 | `M50-05`（共通の部品）・`M50-04`（タグ） |
| 確定反撃サーチが全体に読みにくい（ラベルが暗い ・ボタンが分かりにくい ・パニッシュカウンター版を作るボタン） | `features/punish` ・`pages/PunishSearchPage.tsx` | `M50-03` |
| タグ画面の名前 ・カテゴリ ・カラーコード ・使用数が見えにくい | `features/tag` ・`pages/TagManagementPageRoute.tsx` | `M50-04` |
| 他から引っ越しの各エリアが白のまま ・暗い所の文字が読みにくい | `pages/IntakeHelperPage.tsx` ほか | `M50-05` |
| プリセット管理の一部が白いまま ・暗い所の文字が読みにくい | `features/preset` ・`pages/Preset*Page.tsx` | `M50-04` か `M50-05`（設計卓が振る） |
| 設定画面に白い所が残る ・文字と地が同じ色で読めない所がある | `features/config` ・`pages/SettingsPage.tsx` | `M50-05` |

- 「暗い所の文字が読みにくい」は、地だけが土台の色（`body` の暗い地 ・置き換え済みの共通の部品）で、文字が生の濃い灰（`text-gray-700` 等）のまま残っている所と見ている（推測。後のサブの置き換えで直る型）。

## 10. レビューと取り込み（Phase B ・C）

- **レビュー報告書**：`docs/progress/m50-02-review.md`（fresh subagent。往復は初回の 1 回）。
- **指摘**：高 3 ・中 3 ・低 6。
- **採否**：採用＝高-1 ・高-2 ・高-3 ・中-1 ・低-1 ・低-3 ・低-5 ・低-6 ／ 一部採用＝中-3 ／ 不採用（記録）＝中-2 ・低-2 ・低-4。採否と理由は報告書末尾の「取り込み結果（自動トリアージ）」にある。
- **「高」の不採用は 0 件**。
- **取り込みのコミット**：`df904ef`（コード）・`2639505`（報告）。取り込みの後に段 (ii) を回し直した（§6.4）。

## 11. 報告を書いた後の検査

本報告 ・レビュー報告書 ・設計伝達レポート ・`progress-log` の索引行を書き終えた後に回した。

```
check-progress-log-index EXIT=0              # 結果: 違反なし
check-completion-report-md-emphasis EXIT=0   # 結果: 違反なし
check-doc-inventory EXIT=0                   # 結果: 型に無いファイルなし
check-stop-discipline EXIT=0                 # 結果: 違反なし
check-doc-refs EXIT=0                        # 結果: dead reference なし
check-code-doc-refs EXIT=0                   # 結果: OK どの種類もベースラインから増えていない
check-md-emphasis（本報告 ・m50-02-review.md ・設計伝達レポートの 3 本） EXIT=0   # 検出: 0 行
```

- 本節を書いた後にも同じ 7 本を回し直した（結果は同じ）。

## ■ 併せて更新が要るもの

- **CHANGE**：消費なし（`CHANGE-290` の規則に従った置き換え。台帳 #15 への番号の書き込みは `CHANGE-290` の残り）。
- **台帳**：`web/CLAUDE.md` §1 #15 の番号を書いた（§1）。
- **マイグレの連番**：消費なし。
- **版を上げた文書**：なし。
- **`progress-log` の索引行**：足した（検査の結果は §11）。
- **設計伝達レポート**：作った（`docs/handover/design-reports/20261105-m50-02-design-exceptions.md`。§2 は 0 件 ・新規の followup の候補 1 件＝`searchable-select-white-on-white-dark`）。
- **followup**：`ui-theme-ledger-row-15-change-290` は直した ／ `destructive-token-bypassed-in-delete-buttons` は本サブの群の分を直した（処遇の材料は設計伝達レポート §4-5）。`followup-backlog.md` は編集していない（`D-838`）。
