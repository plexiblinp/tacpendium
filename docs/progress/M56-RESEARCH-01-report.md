# M56-RESEARCH-01 調査レポート：一覧のインライン編集 ・簡易登録の前の棚卸し

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M56-RESEARCH-01-inline-edit-inventory.md` v1.0.0 |
| 基準 commit | `94ad3ab8f8b29158676d7ffe70e009c229a8e1f7`（`origin/main` の Merge PR #460。2026-11-10） |
| ブランチ | `claude/dreamy-noether-i8536n`（セッション開始時から claude/ ブランチ上。`git switch` は打っていない） |
| 調査モード | 自動（引数にモード指定なし。read-only で単一系統の棚卸しのため。スコープの未決は無かった） |
| 作成 | 製造担当 Claude Code / 2026-11-10 |

---

## 0. 要旨（5 行以内）

1. コンボの行を出す一覧は 4 画面ある（コンボ一覧 ・マイコンボ ・影響コンボ ・ホームの最近）。前の 3 つは表の部品 `ComboTable` / `ComboTableRow` / `ComboCard` を共有している。**いまの「行を開く」はセットプレイのツリーを出すためのもので、複数の行を同時に開ける**（sessionStorage `combo-list-expanded-ids-v1`）。
2. フォーム本体 `ComboEditor` は `useParams` を使わない（URL を読むのは `ComboEditorPage`）。ただし `useNavigate` / `useLocation` / `window.location.reload()` と、**保存後の画面遷移**にはつながっている。固定の DOM id が 5 種類ある。
3. 離脱ガードは画面単位。`useId` ごとに登録して OR を取るので、2 つのフォームがあっても数えられる。ただし止めるのは「画面を離れる」操作（リンク ・戻る ・リロード ・キャンセル）だけで、**画面の中で行を切り替えることは止めない**。
4. サーバ側の必須（本登録）は、キャラ ・ステップ 1 本以上 ・`damage` ・`knockdown_advantage` ・重複なし。仮登録はキャラとステップ 1 本以上だけ。**今の列と API で作成 ・更新はできる。** ただし識別キーを変える編集（PUT）は**コンボの id を振り直す**。
5. 一覧の API はステップを返さない。⇒ 行の中で編集するには、行ごとに詳細の取得（`GET /api/combos/:id`）が要る。

---

## 1. 調べ方

### 1.1 基準と環境

- 基準 commit＝`94ad3ab`（`git rev-parse HEAD`）。
- **クローンは shallow である**（`git rev-parse --is-shallow-repository` → `true`、最古のコミットは `ab891f2` 2026-11-02、`git log --oneline | wc -l` → 371）。⇒ E-2 の「直近 30 日」は 2026-11-02 より前を数えられない（§6.2）。
- 一時のスクリプトは使っていない（すべてワンライナーのコマンド）。テストは実行していない。

### 1.2 使ったコマンド（逐語。主なもの）

```bash
git rev-parse HEAD
find docs/progress -type f -name '*.md' -printf '%P\n' | grep -iE "(^|[-/])M56-RESEARCH-01(-|\.)"   # 0 件
cat web/src/router.tsx
cat web/src/pages/ComboListPage.tsx web/src/pages/ComboEditorPage.tsx
cat web/src/features/combo/components/ComboTable.tsx web/src/features/combo/components/ComboEditor.tsx
grep -rln "<ComboTable\b\|<ComboTableRow\|<ComboCard\|<PunishComboRow\|<CompareTable\|<TrashList\b\|<TrashListRow\|<PunishList\b\|<PunishTree\|<SetupTreeRow\|<SetplaySuggestionRow\|<AddComboToCompareModal" web/src --include=*.tsx | grep -v test
grep -ln "useCombos\b\|useCombos(" web/src --include=*.tsx -r | grep -v test
grep -rn "useParams\|useSearchParams\|useNavigate\|useLocation\|navigate(\|window\.location\|history\." web/src/features/combo --include=*.ts --include=*.tsx | grep -v "\.test\."
grep -rnE "\bid=\"[a-z]|htmlFor=\"[a-z]|getElementById\(|SAVE_BLOCKED_REASON_ID|aria-describedby=\"" web/src/features/combo web/src/features/tag/components/TagSelector.tsx web/src/features/setup/components --include=*.tsx --include=*.ts | grep -v "\.test\."
grep -rn "combo-editor-panel-\|combo-editor-tab-" web/src/features/combo --include=*.tsx --include=*.ts | grep -v "\.test\."
cat web/src/features/navigation-guard/{useUnsavedChangesGuard.ts,dirty.ts,linkClick.ts,NavigationGuardProvider.tsx}
cat web/src/features/combo/hooks/useComboEditorDirtyGuard.ts web/src/features/combo/hooks/useComboEditorFormState.ts
grep -rn "useUnsavedChangesGuard(\|NavigationGuardProvider" web/src --include=*.tsx --include=*.ts | grep -v "\.test\.\|navigation-guard/"
cat web/src/features/combo/{comboEditorSaveFlow.ts,comboEditorSaveCompletion.ts,comboEditorSaveErrors.ts,saveError.ts,schema.ts}
cat web/src/constants/field-requirement.ts
grep -n "\.\(GET\|POST\|PUT\|PATCH\|DELETE\)(" internal/api/combo/*.go | grep -v _test
sed -n 1,400p internal/api/combo/dto.go
grep -n "VAL-C[0-9]*\|func " internal/service/validation/combo.go
sed -n 140,200p internal/service/validation/combo.go; sed -n 439,545p internal/service/validation/combo.go
sed -n 170,200p internal/service/combo/update_with_key_change.go
awk '/CREATE TABLE (IF NOT EXISTS )?combos[ (]/{f=1} f{print} f&&/^\);/{exit}' migrations/000001_init_schema.up.sql
grep -lE "ALTER TABLE combos|CREATE TABLE combos" migrations/*.up.sql
grep -n "limit = 100\|limit > 1000" internal/repository/combo/repository.go
grep -nE "^#{2,4} " docs/design/05-screen-design.md docs/design/06-validation.md
for f in <テストのファイル>; do grep -cE "^\s*(it|test)(\.each\([^)]*\))?\(" $f; done
grep -lE "goto\([\`\"']/(combos|mycombo)([?\`\"']|\\$)" web/e2e/*.spec.ts | wc -l
grep -lE "/combos/new|/edit[\`\"'?]" web/e2e/*.spec.ts | wc -l
git log --since=2026-10-11 --no-merges --oneline -- <パスの組>   # §6.2
```

### 1.3 必読ドキュメントの読み方

- `M56-overview` と設計メモ（`combmgr-inline-edit-design-memo.md`）は全文を読んだ。
- `DES-005` は `grep -nE "^#{2,4} "` で見出しを確かめてから読んだ。§5.4 コンボ一覧（419 行〜）、§5.5 マイコンボ（584 行〜）、§5.7 コンボ登録・編集（784 行〜）のうち、行の展開 ・競合 ・離脱ガードの段を読んだ。§5.9 セットプレイ登録・編集（1335 行〜）は見出しを確かめただけである。
- `DES-006` は §2.1 の表（VAL-C01〜C19）を読んだ。
- `DES-002` のコンボ API の節は見出しの grep で場所を当てられなかった（ステータス欄が長く、grep の出力があふれた）。**API の形は実コード（`internal/api/combo/routes.go` ・`dto.go`）で確かめた。**
- `SUPP-001` §5.5.9 は全文を読んだ（§7-1 に想定外の発見あり）。

---

## 2. A 一覧の画面

### 2.1 A-1 コンボの行を出す画面（全数）

| # | ルート | ページ | 行の部品 | データ |
|---|---|---|---|---|
| 1 | `/combos` | `pages/ComboListPage.tsx`（383 行） | `ComboTable` → `ComboTableRow`（PC）／ `ComboCard`（幅 639px 以下）。行の下に `SetupTreeRow` | `useCombos(apiFilter)` = `GET /api/combos` |
| 2 | `/mycombo` | `pages/MyComboPageRoute.tsx`（5 行）→ `features/mycombo/components/MyComboPage.tsx`（430 行） | 1 と同じ `ComboTable` | `useCombos`（ステータスのタグで絞る） |
| 3 | `/game-update/combos` | `pages/GameUpdateCombosPage.tsx`（189 行） | 1 と同じ `ComboTable`（`showGameUpdateColumns` ・`showCopy={false}`） | `useCombos` |
| 4 | `/`（ホーム） | `pages/HomePage.tsx`（114 行） | `<li>` の簡易リスト（`/combos/:id` へのリンク） | `useRecentCombos` |

**コンボを並べるが、`ComboTable` 系とは別の作りの面**（どれもコンボ本体の欄を編集しない）：

| ルート | 部品 | 行の操作 |
|---|---|---|
| `/punish/list` | `PunishList.tsx`（533 行） | 行のクリックで `/combos/:id` へ（`navigate`） |
| `/punish/search` | `PunishTree` → `PunishStarterRow` → `PunishComboRow`（132 行） | 同上 ・materialize |
| `/compare` | `CompareTable.tsx`（436 行）・`AddComboToCompareModal`（`useCombos` を使う） | 詳細へのリンク |
| `/trash` | `TrashList` → `TrashListRow` | `/trash/combos/:id` へ（読み取り専用） |
| `/combos/:id`（詳細） | セットプレイ提案 `SetplaySuggestionResults` → `SetplaySuggestionRow` | 採用 ・却下（行はセットプレイの候補で、コンボの行ではない） |

- 「確定反撃マイリスト」の画面は `/punish/list`（`PunishListPage`）である（router に `mylist` という名前のルートは無い）。
- 「セットプレイの一覧」の専用ルートは無い（`router.tsx` 全 61 行に `/setups` 一覧のルートは無い）。セットプレイは一覧の行の展開（`SetupTreeRow`）と、詳細画面の中に出る。

### 2.2 A-2 行の項目 ・操作 ・並べ替え ・絞り込み ・ページ送り（`ComboTable` 系）

- **列**（`COLUMN_DEFINITIONS` と `ComboTableRow` のセル。並びは M31-03 の案 C）：展開アイコン ／ ルート ／ ダメージ ／ ヒット種別 ／ 始動位置 ／ 相手の状態 ／ タグ ／ 登録状態 ／ 備考 ／ セットプレイ数。マイコンボの状態の列は `onStatusChange` を渡したときだけ（一覧 ・マイコンボ）。影響コンボの画面では 3 列が加わる。表示列のカスタマイズは localStorage `combo-list-columns-v1`。
- **行の操作**（`ComboRowActions`。`ComboTableRow.tsx` 185 行〜）：［詳細］`/combos/:id` ／ ［編集］`/combos/:id/edit` ／ ［コピー］`/combos/new?copyFrom=:id`（`showCopy` が true のとき）／ ［削除］（`onDelete` を渡したとき。確認は `DeleteComboConfirm`）。ルートの列も `/combos/:id` へのリンクである（M31-03）。
- **行の中で直せるもの**：マイコンボの状態の選択（`MyComboStatusSelect`。`useUpdateMyComboStatus`）だけ。影響コンボの画面では［問題なし］ボタン（`onAcknowledge`）。
- **選択**：「選択」モード（`useSelectMode`）でチェックボックスの列が出る。比較は 5 件まで、書き出しは `MAX_EXPORT_SELECTION` 件まで。
- **並べ替え**：`SORT_FIELD_VALUES` ＝ `default` ／ `updated_at` ／ `damage` ／ `starter_move_id`。既定は `updated_at` の降順。
- **絞り込み**（`ComboListFilters.tsx` 618 行。状態は URL ＋ sessionStorage `combo-list-filters-v1`）：キャラ（ヘッダの欄）・仮登録 ・タグ ・始動位置 ・ヒット種別 ・始動技 ・相手の状態 ・持続当て ・成立条件の 3 軸。
- **ページ送り**：**無い。仮想スクロールも無い**（`react-window` / `tanstack/react-virtual` の依存も、それらを使うコードも 0 件）。一覧は `limit` を送らないので、サーバの既定の 100 件で切れる（`internal/repository/combo/repository.go:1048` の `limit = 100`、上限は 1000）。応答は `count` と `total` を返す。
- 登録件数の表示（`comboList.registeredCount`＝「登録コンボ: {{count}}件」）は `count` を使い、`total` を使っていない（§7-3）。

### 2.3 A-3 行の高さ ・描き分け ・行を開く仕組み

- **描き分け**：`useIsMobile()` が真（幅 639px 以下）なら `<ul data-testid="combo-card-list">` に `ComboCard` を並べ、偽なら `<Table>` に `ComboTableRow` を並べる。両方を DOM に描いて CSS で隠す形はとっていない（`ComboTable.tsx` の注記）。
- **行の高さ**：決まった高さは無い。レシピの見せ方（localStorage `recipe-full-view-v1`）で変わる。一覧 ・マイコンボは既定が「縦」（ステップごとに改行する）で、影響コンボの画面は「1 行」。備考の列は `line-clamp-2`。⇒ 1 画面に入る行の数は、レシピの長さで変わる（決まった値は無い）。
- **行を開く仕組みは既にある**：`ComboTable` の `expandedIds`（sessionStorage `combo-list-expanded-ids-v1`。型は `number[]`）。
  - 開ける行は **セットプレイを 1 件以上持つ行だけ**（`canExpand = (combo.setups?.length ?? 0) > 0`）。
  - **複数の行を同時に開ける**（`toggleExpand` はリストに足す ・消すだけ）。
  - 開いたときに出るのは `SetupTreeRow`（`colSpan` で横いっぱいに広げた 1 行。クリックで `/setups/:id` へ）。モバイルでは `ComboCard` が `expanded` を受け取って自分で描く。
  - `colSpan` は `2 + 表示列の数 + 状態の列 + 選択の列 + 影響の 3 列` で数えている。

---

## 3. B 編集のフォーム

### 3.1 B-1 画面と部品の構成 ・入口からの切り離し

**ルート**：`/combos/new`（新規。`?character=` ・`?copyFrom=`）・`/combos/:id/edit`（編集）→ どちらも `pages/ComboEditorPage.tsx`（98 行）。

**`ComboEditorPage` が持つもの**：`useParams` で `id` を、`useSearchParams` で `copyFrom` と `character` を読み、`mode`（`new` / `edit` / `copy`）を決める。編集とコピーのときは `useCombo(id)` で詳細を取り、読み込み中 ・取得失敗の表示を出す。そのうえで `<ComboEditor mode initial initialCharacterId modeLabel />` を描く。

**`ComboEditor` の構成**（M52-18 の後。`features/combo/components/ComboEditor.tsx` 199 行）：

| 種類 | ファイル（行数） | 役目 |
|---|---|---|
| フック | `useComboEditorFormState`（128） | 基本の値 ・ステップ ・同時に登録するセットプレイ ・技 ・キャラ固有状態の定義 |
| | `useComboEditorDirtyGuard`（84） | 離脱ガード ・キャンセル ・保存後の離脱 |
| | `useComboEditorSaveState`（138） | mutation ・ダイアログの state ・`canSaveNow` |
| | `useComboEditorStarter`（105） | 始動技の決め方 ・識別キーの初期値 |
| | `useComboEditorPunishContext`（103） | 確定反撃サーチから来たときの文脈（`useLocation().state`） |
| | `useComboEditorRealtimeDuplicate`（23） | 入力中の重複の検知 |
| | `useComboEditorTabs`（70） | タブ（基本 ・キャラ固有状態 ・レシピ ・起き攻め ・リンク） |
| | `useComboEditorCharacterChange`（87） | キャラを変えたときの確認 |
| 部品 | `ComboEditorCharacterField`（77）・`ComboEditorTabList`（87）・`ComboEditorFieldsPanel`（71）・`ComboEditorRecipePanel`（88）・`ComboEditorSaveRow`（123）・`ComboEditorDialogs`（137）・`ComboEditorBasicFields`（190）| 欄 ・タブ ・保存の行 ・ダイアログ |
| 純関数 | `comboEditorSaveFlow`（278）・`comboEditorCreateFlow`（100）・`comboEditorSaveCompletion`（114）・`comboEditorSaveErrors`（96）・`comboEditorTrashCheck`（90）・`comboEditorPayload`（185）・`comboEditorForm`（258）・`comboEditorFieldLabel`（62）・`comboEditorPanelFocus`（24）・`comboEditorConstants`（13） | 保存の流れ ・ペイロード ・初期値 |

- 数え方：`ComboEditor*.tsx` ・`hooks/useComboEditor*.ts` ・`comboEditor*.ts`（テストを除く）＝ **26 ファイル ・2,930 行**。

**URL ・ナビゲーションに依存している箇所**（`grep -rn "useParams\|useSearchParams\|useNavigate\|useLocation\|navigate(\|window\.location\|history\."` の結果から、エディタのものだけ）：

| 箇所 | 依存 | 何をしているか |
|---|---|---|
| `ComboEditor.tsx:56` | `useNavigate()` | 保存の流れ（`flow`）へ渡している |
| `useComboEditorPunishContext.ts:14` | `useLocation()` | `location.state` から `punishReturn` ・`returnTo` ・`punishContext` ・`hitType` ・`punishLockedLead` などを読む |
| `comboEditorSaveCompletion.ts` | `leaveAfterSaveTo(dest)` | **保存が済んだら必ず画面を移る**。行き先は、編集 ・コピーなら `/combos/:id`、新規なら `/combos?character_id=`、確定反撃から来たならその戻り先。警告があるときは `SaveWarningConfirmDialog` を出してから移る |
| `comboEditorSaveErrors.ts:29` | `window.location.reload()` | 競合のダイアログの［読み込み直す］（`DES-005` §5.7 の競合の規則 8 が「画面ごとの再読込」と定めている） |
| `comboEditorSaveErrors.ts:50` | `navigate("/combos")` | 競合のダイアログの［一覧へ］ |
| `comboEditorTrashCheck.ts:64` | `navigate(\`/combos/${id}\`)` | ゴミ箱にある同じものを復元したとき |
| `useComboEditorDirtyGuard.ts` | `useRequestLeave` ・`useLeaveWithoutConfirm` | キャンセル（`leaveTo(returnTo)` か `leaveBack()`）と保存後の離脱 |

- **`ComboEditor` は `useParams` ・`useSearchParams` を使っていない**（URL の parameter を読むのは `ComboEditorPage` だけ）。入力は props の `mode` ・`initial`（`ComboDetail`）・`initialCharacterId` ・`modeLabel` と、`location.state` である。
- 新規のキャラの既定は `useResolvedCharacterId`（URL の段 1 → sessionStorage `combo-list-filters-v1` の `character_id` が段 2 → …）で決まる。
- **固定の DOM id**（同じ画面にフォームが 2 つあると重なる）：`combo-editor-panel-${tab}`（`ComboEditorFieldsPanel.tsx:44` ・`ComboEditorRecipePanel.tsx:55`）・`combo-editor-tab-${tab}`（`ComboEditorTabList.tsx:60`）・`combo-editor-save-blocked-reason`（`comboEditorConstants.ts:13`）・`modifiers-notes`（`ModifiersEditor.tsx:177`）・`warning-confirm-title`（`SaveWarningConfirmDialog.tsx:58`）。`useComboEditorTabs.ts:30,37` はこの id を `document.getElementById` で引いてフォーカスを移す。`useId()` を使う箇所は `features/combo` の tsx で 5 件ある（テストを除く）。
- エディタのページの枠は `max-w-6xl`（`ComboEditorPage`）、一覧の枠は `max-w-none`（M44-05）。エディタは 1 カラム（M24-12）。

### 3.2 B-2 フォームの項目と必須

**項目**（初期値は `comboEditorForm.ts` の `initialBasic`、検証は `schema.ts`）：

| 項目（DTO 名） | タブ | 入力の部品 | 新規の既定値 | 画面の検証（zod） | サーバの検証 | 本登録の必須 |
|---|---|---|---|---|---|---|
| `characterId` | 上の欄 | `ComboEditorCharacterField` | URL の文脈 → セッション → … | 正の整数 | VAL-C01（ERROR） | ○（DB `NOT NULL`） |
| `isDraft` | 保存の行 | `ComboDraftToggleField` | `false`（本登録） | — | 必須とスキップの切り替え | — |
| `steps` | レシピ | `RecipeBuilder` ・`VirtualController` ・物理入力 | `[]` | `min(1)` | VAL-C09（ERROR。**仮登録にも掛かる**）・C08（WARNING）・C12（ERROR） | ○（仮登録でも） |
| `starterMoveId` | （レシピから自動） | — | レシピから決まる | 正の整数 / null | VAL-C03（WARNING） | — |
| `damage` | 基本 | 数値 | `""` | 整数 `MIN_COMBO_DAMAGE`〜`MAX_COMBO_DAMAGE` | VAL-C19（0〜99999）・**VAL-C15** | **○** |
| `knockdownAdvantage` | 基本 | 数値 | `""` | 整数 -600〜600 | VAL-C10（WARNING）・**VAL-C15** | **○** |
| `position` / `startPositionMass` / `carryDistanceMass` | 基本 | ボタン群 ・`MassPercentInput` | `""` | マス 0〜160 | 位置のマスの範囲（ERROR） | — |
| `opponentStance` | 基本 | ボタン群 | `OPPONENT_STANCE_ANY` | 文字列 | — | — |
| `hitType` | 基本 | ボタン群 | `HIT_TYPE_NORMAL`（確定反撃から来たときはその値） | 文字列 | VAL-C17 ・C18（採用まわり） | — |
| `opponentSize` | 基本 | ボタン群 | `""` | 文字列 | — | — |
| `starterMeaty` | 基本 | トグル | `false` | boolean | — | — |
| `driveAvailableAtStart` / `saAvailableAtStart` | 基本 | 数値 | `""` | 0〜6 ／ 0〜3 | VAL-C04 ／ C05 | —（M38-01 で外した） |
| `driveDamage` | 基本 | 数値 | `""` | -6〜6 | VAL-C13 | — |
| `saGaugeConsumed` / `driveGaugeConsumed` | 基本 | 数値 | `GAUGE_CONSUMED_DEFAULT` | 数値 | 範囲の VAL は無い（DES-006 §2.5） | — |
| `tagIds` ・マイコンボの状態 | 基本 | `TagSelector` ・状態のボタン | `[]` | — | `invalid_tag_id`（400） | — |
| `memo` | 基本 | テキスト | `""` | 2000 字まで | — | — |
| `situation`（キャラ固有状態） | キャラ固有状態 | `CustomStatesSection` | `{}` | — | 検証しない（DES-006 §2.4） | — |
| `okiOptions` ・`okiVerified` | 起き攻め | `OkiSection` | `[]` ・`false` | — | VAL-C11（WARNING） | — |
| `link` ・`videoPath` ・`imagePath` | リンク | テキスト | `""` | 2000 字まで | — | — |
| `setups`（同時に登録するセットプレイ） | レシピ | `SetupRegistrationSection` | `[]` | （zod は見ない） | VAL-S06 ほか | —（新規 ・コピーのときだけ描く） |

**新規登録で、サーバが拒む条件**（`ValidateComboForCreate` と `validateC15RequiredFields`）：

- 共通：VAL-C01（キャラが無い）・VAL-C09（ステップ 0 本）・VAL-C04 / C05 / C13 / C19 / 位置のマスの範囲（値があって範囲外）・VAL-C12（ラッシュ版の元技）。
- 本登録のときだけ：**VAL-C02（同じものの重複）・VAL-C15（`damage` ・`knockdownAdvantage` が空）**。
- POST の経路だけ：VAL-C14（ゴミ箱に同じものがある）は M23-05 で警告として載る（`ComboResponse.Warnings`）。

**画面が必須にしているもの ・サーバとの差**：

- zod の `comboFormSchemaPublished` が必須にしているのは `damage` ・`knockdownAdvantage` の 2 つ（＋ `characterId` 正の整数 ・`steps` 1 本以上）。サーバの `requiredPublishedFields` と同じ 2 つで、両側の注記は「片側だけ足すな」と言っている。
- 画面にだけ掛かる止め方が 2 つある。(1) **ステップ 0 本で保存ボタンを押せなくする**（`useComboEditorSaveState.ts` の `saveBlockedReason`）。(2) 確定反撃の採用を伴う新規では、ヒット種別がパニッシュカウンター版でなければ止める（`comboEditorSaveFlow.ts`。サーバ側の対は VAL-C17）。
- 重複（VAL-C02）は、画面の側では入力中の警告（`useComboEditorRealtimeDuplicate` → `POST /api/combos/check-duplicate`）として出る。保存を止めるのはサーバである。
- **仮登録の新規で要るのは、`characterId` とステップ 1 本以上だけ**（VAL-C02 ・C15 はスキップ）。

### 3.3 B-3 保存の流れ

`ComboEditor` → `createComboEditorSaveFlow(...)` → `onSave`：

1. `buildCreatePayload` → `parseComboForm`（zod）。失敗したら `ValidationDisplay` とトーストを出して止まる。
2. 確定反撃の採用を伴う新規でヒット種別が採用できなければ止める。
3. **新規 ・コピー**：`runCreateWithTrashCheck`（ゴミ箱の同じものを確かめる → 復元 ／ 新しく作る ／ やめる のダイアログ）→ `runCreate` → `POST /api/combos`。
4. **編集**：
   - 紐づくセットプレイがあって `knockdownAdvantage` が変わったら `KnockdownAdvantageChangeModal`（引き継ぎの方式を選ぶ）。
   - `hasKeyChanges(initialKey, currentKey)` で、識別キー（キャラ ・始動技 ・位置 ・相手の状態 ・ヒット種別 ・相手の大きさ ・持続当て ・ステップ）が変わったかを見る。
     - 変わっていれば `PutConfirmDialog` → `PUT /api/combos/:id`（旧い行を論理削除して、**新しい id で作り直す**。201 を返す）。
     - 変わっていなければ `PATCH /api/combos/:id`（メタデータだけ）。
5. 成功したら（`handleSaveSuccess`）：dirty の基準を今の値へ合わせ、警告があれば `SaveWarningConfirmDialog` を出してから、無ければトーストを出して `leaveAfterSaveTo(dest)` で**画面を移る**。
6. 失敗したら（`handleError` → `classifySaveError`）：409 の `version_conflict` ・404 は競合のダイアログ（`ConflictDialog`）へ、400 の validations は `ValidationDisplay` とタブのエラーの数へ、それ以外はトーストへ。

**新規と編集で違う箇所**：ゴミ箱の確かめ（新規 ・コピーだけ）／ 同時に登録するセットプレイの欄（新規 ・コピーだけ描く）／ PATCH と PUT の振り分けと PUT の確認（編集だけ）／ 起き上がりの有利が変わったときのモーダル（編集だけ）／ 保存後の行き先（新規は一覧、編集 ・コピーは詳細）／ キャラの変更（編集ではできない）。

mutation は `features/combo/api.ts` の `useCreateCombo` ・`useUpdateComboMetadata(id)` ・`useUpdateComboWithKeyChange(id)`。成功したらどれも `queryKeys.combos.all()` を invalidate する（PATCH は `combo.detail(id)` も）。

### 3.4 B-4 フォームが重い部分

- **フォームが取得するもの**（キャラが決まったとき）：`useMovesByCharacter(characterId)` ・`useOrderedMoves` ・`useMoveAliasLookup`（プリセットの別名。`usePresetAliases` / `usePresets`）・`useCharacters`（キャラ固有状態の定義）。`VirtualController` は加えて `useCommandIndex` ・`useMotionCommands` を取る。`useConfig` も読む。タグの選び場は `useTagSelectorForm`、マイコンボの状態は `useMyComboStatusTags`。セットプレイの候補（`useSetupCandidatesByKnockdown`）は `SetupSelectorModal` を開いたときだけ取る。
- **編集のときは `GET /api/combos/:id` が要る**。一覧の応答はステップを持たない（`ComboResponse.Steps` は「一覧 API では nil」＝`dto.go`）。
- **物理入力**：`PhysicalInputProvider`（`App.tsx:47`。アプリ全体で 1 つ）がポーリングと判定を 1 組だけ持ち、確定したステップを**受け手の 1 面にだけ**届ける。受け手は「最後に触った面」（`useSurfaceRouting`）。キーボードは、入力面が 1 つでも見えている間だけ `window` の `keydown` / `keyup` を購読する（`useKeyboardInput.ts:137-140`）。
- 部品の大きさの目安（行数）：`RecipeBuilder` 581 ・`VirtualController` 497 ・`SpecialMovePanel` 366 ・`BasicInfoSection` 603 ・`CustomStatesSection` 356 ・`OkiSection` 212。
- **描くまでの時間は測っていない**（確認不能）。測るには、本物の子の部品で `ComboEditor` を描き、Playwright でエディタの画面を開いてから最初の欄が描かれるまでの時間を取る手順が要る（Vitest の `ComboEditor.test.tsx` ・`conflict` ・`preSaveDuplicate` は子の部品を `vi.mock` で差し替えている。M52-RESEARCH-02 の横断課題と同じ）。

---

## 4. C 離脱ガード ・楽観排他

### 4.1 C-1 今の離脱ガード（設計メモの「繰越 E-3」）

- **仕組み**：`features/navigation-guard/`。`NavigationGuardProvider`（396 行。`App.tsx:51` で 1 つだけ）／ `useUnsavedChangesGuard(isDirty)`（`useId()` ごとに `setBlocked(id, isDirty)` で登録する）／ `useRequestLeave` ・`useLeaveWithoutConfirm` ／ `dirty.ts`（初期値と今の値を比べる）／ `linkClick.ts`。
- **使っている画面は 2 つ**：コンボのエディタ（`useComboEditorDirtyGuard.ts:65`）とセットプレイのエディタ（`features/setup/hooks/useSetupEditorForm.ts:82`）。
- **「変更あり」の決め方**：`formDirtyKey(basic, steps, setupsToCreate, linkedSetups)`（`comboEditorForm.ts`）を初回の描画で基準にとり、今の値と文字列で比べる。空文字 ・null ・undefined は同じとみなす（`normalizeForDirtyCheck`）。`characterId` は比べない。確定反撃から来たときの事前入力（`lockedLead`）は基準へ入れ直す。保存が済んだら `setDirtyBaseline` で基準を今の値へ合わせる。「欄に触ったら dirty」にはしない。
- **止めるもの**（Provider の冒頭の注記と実装）：(1) 画面の中のリンクのクリック（`document` の click を capture で受ける。修飾キー ・別のウィンドウ ・download ・別オリジン ・**今と同じ URL** は止めない）／ (2) ブラウザの戻る（番人の履歴エントリ ＋ `popstate`）／ (3) リロード ・タブを閉じる（`beforeunload`）／ (4) 画面の中のボタン（`requestLeaveTo` ・`requestLeaveBack` を通したものだけ）。
- **確認のダイアログ**は `AlertDialog` で、［とどまる］［離れる］の 2 つ。入力は**保存しない**（下書きの保持は作らない＝followup の `F12-3 / E-3(b)` は未着手。文面も「戻ってきても復元されません」）。
- **止めないもの**：`setSearchParams` などで同じ画面の中の state を変える操作（絞り込み ・並べ替え ・キャラの切り替え ・行の開閉）。`<a>` でないボタン（`requestLeave*` を通さないもの）。

### 4.2 C-2 楽観排他（M22）

- **サーバ**：`PATCH` と `PUT` の要求は `version`（int）を持つ（`UpdateMetadataRequest.Version` ・`PutRequest.Version`）。
  - PATCH：`repo.UpdateMetadata(ctx, tx, id, version, input)` が `version` で比べ、合わなければ `ErrConflict`（`repository.go:188-190`。`RowsAffected` で見る）。
  - PUT：`softDeleteOldForKeyChangeTx` が `UPDATE … WHERE id = ? AND version = ? AND deleted_at IS NULL` で論理削除し、0 行なら `ErrConflict`（`update_with_key_change.go:173-194`）。新しい行は `Version = 1` で作る。
  - どちらも 409 ＋ `version_conflict`（「このコンボは他の処理で更新されました。再取得してください」。`handler.go:258-259 ・305-306`）。PUT で負けた側は 404 を受け取る（`DES-005` §5.7）。
- **画面**：`classifySaveError` が `version_conflict` を最初に判定し、`ConflictDialog`（`components/ConflictDialog.tsx`）を出す。`DES-005` §5.7 の競合の規則 1〜9：入力を保ったまま出す ／ 「保存しました」を出さない ／ ［ほかの人の内容を見る］（別の枠で開く）・［読み込み直す］（2 段の確認）・［閉じる］／ 上書き ・差分 ・自動のマージは作らない。404 の側では［新しく保存］（`runCreate`）と［一覧へ］（`navigate("/combos")`）がある。

### 4.3 C-3 同じ画面にフォームが 2 つあるとき（事実）

| 仕組み | 1 画面 1 フォームを前提にしているか | 根拠 |
|---|---|---|
| 離脱ガードの登録 | **前提にしていない** | `setBlocked(id, …)` は `useId` ごとの Set で、「dirty な編集面が 1 つでもあれば止める」（`NavigationGuardContextValue.setBlocked` の注記）。2 つ目が登録されても数えられる |
| 離脱ガードの確認の対象 | **画面を離れる操作だけ** | 同じ画面の中で別の行を開く ・閉じる（ボタン ・state）は止まらない。⇒ 行を閉じてフォームが unmount すると、`useUnsavedChangesGuard` の cleanup が `setBlocked(id, false)` を呼び、**確認なしに入力が消える** |
| 確認の文面 | 1 つだけ | 「どのフォームが dirty か」は確認に出ない（Provider は id の Set しか持たない） |
| キャンセル ・保存後の離脱 | **画面を移ることを前提にしている** | `handleCancel` は `leaveTo(returnTo)` か `leaveBack()`（履歴を戻る）。`handleSaveSuccess` は必ず `leaveAfterSaveTo(dest)` を呼ぶ |
| 競合の［読み込み直す］ | **画面全体を前提にしている** | `window.location.reload()`。`DES-005` §5.7 の規則 8 が「画面ごとの再読込」と定め、「部分の再初期化を作らない」と書いている |
| 楽観排他（サーバ） | 前提にしていない | 行ごとの `version` で比べる。同じコンボを 2 つのフォームで開けば、後から保存した側が 409 になる |
| 固定の DOM id | **前提にしている** | §3.1 の 5 種類が重なる。`useComboEditorTabs` は `document.getElementById` で最初に見つかったパネルへフォーカスする |
| 物理入力 | 前提にしていない | provider が受け手を 1 面に絞る（最後に触った面）。設計の注記はもともと「コンボ編集画面は入力面を複数持つ」ことを前提にしている |
| 削除 ・キャンセルの操作の行 | — | 一覧の行の［詳細］［編集］はリンクなので、フォームが dirty のときに押すと離脱ガードの確認が出る（今の仕組みのまま） |
| 既存の「行を開く」 | **複数の行を開ける** | `expandedIds: number[]`（§2.3） |

---

## 5. D API ・データ

### 5.1 D-1 作成 ・更新の API の要求

| 経路 | ハンドラ | 要求 | 必須 |
|---|---|---|---|
| `POST /api/combos` | `Create` | `CreateRequest`（`characterId` ・`isDraft` ・`steps` ・ほか任意） | 型の上では `characterId` と `isDraft` / `starterMeaty`（値型）以外はすべて省略できる。中身の必須は §3.2 の VAL |
| `PATCH /api/combos/:id` | `UpdateMetadata` | `UpdateMetadataRequest` | `version`。ほかは `Optional[T]` の 3 状態（キーが無い＝変えない ／ null＝消す ／ 値＝変える） |
| `PUT /api/combos/:id` | `UpdateWithKeyChange` | `PutRequest`＝`version` ＋ `CreateRequest`（全部） | `version` ＋ 新規と同じ |
| `POST /api/combos/check-duplicate` | `CheckDuplicate` | キー 7 つ ＋ `steps` ＋ `excludeComboId` | — |

- **一部の項目だけを更新する経路（PATCH）は在る**。ただし載せられるのは識別キーでない欄だけ：`isDraft` ・`damage` ・開始残量 2 ・`driveDamage` ・消費ゲージ 2 ・`knockdownAdvantage` ・`startPositionMass` ・`carryDistanceMass` ・`okiVerified` ・`memo` ・`situation` ・メディア 3 ・`okiOptions`（全部の置き換え）・`tagIds`（全部の置き換え）・`setupCarryOptions`。
- **PATCH に無いもの**：`characterId` ・`starterMoveId` ・`position` ・`opponentStance` ・`hitType` ・`opponentSize` ・`starterMeaty` ・`steps`。これらを変えるには PUT（新しい id）が要る。区分をまたぐマスの変更も、画面が PUT へ振り分ける（`dto.go` の注記）。
- 仮登録から本登録への昇格は PATCH（`isDraft=false`）で、そこで VAL-C15 が「更新後の姿」に掛かる。

### 5.2 D-2 最低限の項目で作ったコンボが他の機能に与える材料

**`combos` の列**（`migrations/000001_init_schema.up.sql`。`ALTER TABLE combos` はその後のマイグレに 0 件）：

- `NOT NULL`：`character_id` ・`is_draft`（既定 0）・`step_count`（既定 0）・`version`（既定 1）・`created_at` ・`updated_at` ・`oki_verified`（既定 0）・`starter_meaty`（既定 0）。
- NULL を許す：`damage` ・開始残量 2 ・`drive_damage` ・`starter_move_id` ・`position` ・`opponent_stance` ・`hit_type` ・`opponent_size` ・`situation` ・`knockdown_advantage` ・`memo` ・`recipe_cache` ・`deleted_at` ・消費ゲージ 2 ・メディア 3 ・`materialized_from_combo_id` ・`superseded_by_combo_id` ・`baseline_version`（CHECK あり）・`start_position_mass` / `carry_distance_mass`（CHECK 0〜160）。
- `combo_steps.move_id` も NULL を許す（非技のステップ）。

**NULL のときの他の機能の振る舞い**（grep で当たったもの）：

| 機能 | NULL のとき | 根拠 |
|---|---|---|
| セットプレイの提案 | `knockdown_advantage` が NULL なら提案しない（`ErrKnockdownNotSet`。画面には制約の告知が出る） | `internal/service/setplay/suggest_for_combo.go:76` |
| 確定反撃マイリスト | `hit_type` が NULL かパニッシュカウンター版でなければ「区分を判定できない記録」としてタブに依らず出す | `internal/service/punishlist/service.go:233-235` |
| 確定反撃の採用 | パニッシュカウンター版でなければ採用できない（VAL-C17）。採用済みのコンボの `hit_type` を外す変更も拒む（VAL-C18） | `validation/combo.go` |
| 一覧の表示 | 相手の状態は「不問」と「-」（未設定）を分けて出す（M27-03）。ダメージ ・備考は空欄の表示 | `DES-005` §5.4 |
| `recipe_cache` ・既定のレシピ | ステップから作る（`extractDefaultRecipe(combo.RecipeCache)`）。ステップは 1 本以上が必須なので、空のレシピのコンボは作れない | `service/combo/service.go:498 ・581` |
| 重複の判定 | 仮登録は VAL-C02 を飛ばす（同じものが本登録にあっても作れる） | `ValidateComboForCreate` |
| 影響コンボ | `baseline_version` は登録の時点の版で埋まる（`COALESCE`） | `repository.go:530` |

- 比較 ・書き出し（CSV）で NULL の列がどう出るかは、本調査では読んでいない（未調査。読むなら `CompareTable.tsx` と `internal/comboio/` の書き出し）。

### 5.3 D-3 スキーマを変えずに作れるか（事実）

- 一覧から**作る**：`POST /api/combos` は今の形のまま使える。仮登録なら `characterId` とステップ 1 本以上、本登録ならそれに `damage` ・`knockdownAdvantage` が加わり、重複も無いことが要る。**スキーマの変更 ・API の変更は要らない**（§3.2 の必須の範囲の中なら）。
- 一覧から**直す**：今の PATCH / PUT で直せる。ただし：
  - 一覧の応答（`ListResponse`）にはステップが無い。⇒ フォームを開くには `GET /api/combos/:id` が要る（API は今のまま在る）。
  - 識別キーを変えると PUT になり、**コンボの id が変わる**（旧い行は論理削除されて `superseded_by_combo_id` が付く）。一覧の行の id ・`expandedIds`（sessionStorage）・選択中の id は、新しい id に追従しない。
- **ステップ 0 本のコンボは作れない**（VAL-C09 が仮登録にも掛かる＝M24-13 / CHANGE-139）。⇒ レシピを入れずに登録する簡易登録を作るなら、VAL-C09 の扱いを変える必要がある（これは事実の列挙で、要るかどうかは §8 の #1 による）。
- 列を足すマイグレは `migrations/` に 15 本（up）ある。`combos` の列は `000001` にしか無い。

---

## 6. E テスト ・他の作業との重なり

### 6.1 E-1 テスト

**Vitest**（`it(` / `test(` の行を数えた。`each` は 1 と数えた）：

| ファイル | 本数 |
|---|---|
| `features/combo/components/ComboEditor.test.tsx` | 100 |
| `ComboEditor.conflict.test.tsx` | 29 |
| `ComboEditor.preSaveDuplicate.test.tsx` | 22 |
| `ComboEditor.golden.test.tsx` | 2 |
| `ComboEditorBasicFields.test.tsx` | 149 |
| `ComboEditorBasicFields.golden.test.tsx` | 2 |
| `ComboEditorCharacterField.test.tsx` | 6 |
| `ComboEditorParts.i18n.test.tsx` | 13 |
| `ComboTable.test.tsx` | 23 |
| `ComboTableRow.test.tsx` | 9 |
| `pages/ComboEditorPage.test.tsx` ・`.character.test.tsx` | 5 ・4 |
| `pages/ComboListPage.banners.test.tsx` | 3 |
| `features/navigation-guard/NavigationGuardProvider.test.tsx` ・`dirty.test.ts` ・`linkClick.test.ts` | 2 ・10 ・8 |
| `features/mycombo/components/MyComboPage.test.tsx` ほか 3 | 15 ・15 ・8 ・5 |

- `features/combo/components` ・`hooks` ・`features/combo/*.test.ts` ・`pages/Combo*.test.tsx` ・`navigation-guard` ・`mycombo` のテストのファイルは合わせて **87**（`ls … | wc -l`）。
- **常設の golden**（`SUPP-001` §5.5.9 の表）のうち、この面に関わるもの：`ComboEditor golden`（M52-18。画面全体。子は本物。期待値は `testdata/combo-editor.golden.json` 6,762,407 バイト）・`ComboEditorBasicFields golden`（M52-17。`testdata/combo-editor-basic-fields.golden.json`）・`PhysicalInputProvider golden`（M52-19）。`ComboEditor golden` は `<Route path={editorPath}>` の下で `ComboEditor` を描き、ほかの経路は `probe-elsewhere` で受ける（`ComboEditor.golden.test.tsx:1138-1146`）。⇒ 保存後の遷移も凍結の対象に入っている。更新は `TACPENDIUM_UPDATE_GOLDEN=1`。
- 一覧の部品（`ComboTable` ・`ComboTableRow`）の golden は無い。

**E2E**（`web/e2e/` の spec は 124 ファイル）：

- `/combos` か `/mycombo` へ `goto` する spec：**29**。エディタ（`/combos/new` ・`/edit`）を開く spec：**37**（重なりあり）。
- 名前で一覧 ・エディタに当たるもの：`combo-crud` ・`m24-01-character-and-list` ・`m24-04-editor-input-safety` ・`m24-12-editor-rebuild` ・`m27-03-list-and-detail` ・`m37-03-list-and-trash` ・`m44-02-list-display` ・`m44-03-editor-tabs` ・`m48-02-combo-screens` ・`m50-02-combo-dark` ・`m51-02a-editors-en` ほか。
- 離脱ガード（`unsaved-changes`）を見る spec：`m24-04-editor-input-safety` ・`m24-12-editor-rebuild` の 2 本。楽観排他（`conflict`）：`m22-03-optimistic-locking` ・`m22-04-conflict-ux`（ほかに `m20-04-preset-management`）。

### 6.2 E-2 直近の変更 ・M54 / M55 との共有

- **直近 30 日（2026-10-11 から）のコミットの数は確認不能**：クローンが shallow で、2026-11-02 より前の履歴が無い。確かめるには、shallow でないクローン（`git fetch --unshallow` は本セッションの許可の外）で同じコマンドを回す必要がある。
- 見える範囲（2026-11-02 〜 11-10）の数：
  - `ComboListPage` ・`ComboEditorPage` ・`ComboEditor*.tsx` ・`ComboTable*.tsx` ・`ComboCard.tsx` ・`hooks/useComboEditor*.ts` ・`comboEditor*.ts` ・`navigation-guard` ・`MyComboPage.tsx`：**13 コミット**（merge なし）。中身は M52-17 ・M52-18 の分割と golden（5）、M50 の配色（8）。
  - `features/combo` 全体 ＋ 上の 2 ページ ＋ `navigation-guard` ＋ `mycombo`：**19 コミット**。
- **M55（確定反撃）と共有している部品**：
  - `features/punish/returnTarget.ts`（`withRegisteredCombo`）をエディタの保存の完了（`comboEditorSaveCompletion.ts`）が import している。**`M55-01` の指示書 §2.1 は `returnTarget.ts`（戻り先の技を選択に足す）を変更の見込みに挙げている。**
  - `features/punish/api` の `useAddPunish` ・`useInvalidatePunish` をエディタ（`useComboEditorSaveState.ts` ・`comboEditorSaveFlow.ts`）が使う。
  - `useComboEditorPunishContext` は、確定反撃サーチから来たときの `location.state` を読む。
- **M54（セットプレイ）と共有している部品**：エディタは `features/setplay` を import していない（grep 0 件）。`SetplaySuggestionSection` を描くのは `ComboDetailPage`（詳細）である。エディタの「同時に登録するセットプレイ」は `features/setup`（`SetupRecipeEditor` ・`VerifiedConditionsField` ・`useSetupLinks` ・`useSetupCandidatesByKnockdown` など）を使う。`M54-overview` §3 の「触る面」は「`web/src` の提案の画面」。
- 共通：`components/`（`ConflictDialog` ・`ui/*`）・ロケールのファイル（5 言語）・`PhysicalInputProvider`。

---

## 7. 想定外の発見 ・矛盾の事実

1. **`SUPP-001` に `§5.5.9` という番号の節が 2 つある**：「常設の golden（出力全体を凍結するテスト）」（CHANGE-297・2026-11-08）と「ゲーム側アップデートに追従するときの配布物のデータ来歴の判定」（CHANGE-183・2026-09-11）。前者は §5.5.8 の**前**に置かれている。同書の更新履歴（2026-09-11 改訂）は「次に小節を足すのは `§5.5.9` であり、`§5.5.8` の直後へ置く」と書いており、その §5.5.9 は 9 月に使われている。
2. **一覧の「行を開く」は既にセットプレイのツリーのために使われている**：開けるのはセットプレイを持つ行だけで、複数を同時に開ける。設計メモ §3 の「行を選ぶと展開」・§8-2 の「同時に開ける行は 1 つ」は、この既存の展開（`combo-list-expanded-ids-v1`）に触れていない。
3. **一覧の登録件数の表示は `count`（応答に載った件数。上限 100）を使い、`total` を使っていない**：`ComboListPage.tsx` の `t("comboList.registeredCount", { count: combosQuery.data.count })`。M29-02 は書き出しのボタンについて「`count` を使うと切れていることに気づけない」として `total` へ直したが、件数の表示は `count` のままである。一覧にページ送りは無く、100 件を超えた分が出ないことを知らせる表示も見当たらなかった（`ComboListPage.tsx` ・`ComboTable.tsx` に `total` ・切り捨ての表示は 0 件）。
4. **設計メモ §5 と `M56-overview` §2 の差**（overview が自分で書いていること）に加えて、**仮登録でもステップ 1 本以上が要る**（VAL-C09。M24-13 / CHANGE-139）。⇒ 「最低限の項目」にレシピを入れない形は、今の検証のままでは作れない（§5.3）。
5. **`ComboEditorPage` の見出しの注記**は「この画面は共通ヘッダが無く幅によらずナビが無い」と書いている（`ComboEditorPage.tsx` の M44-05 の注記）。一覧（`ComboListPage`）は `<Header />` を描く。⇒ エディタを一覧の中に埋め込むと、ヘッダのナビのリンクが同じ画面に入る（離脱ガードはリンクを止めるので、今の仕組みで確認は出る）。
6. 指示書 §3.1 は `DES-002` の「コンボの作成 ・更新の API の節」を読むよう求めているが、見出しの grep では節を当てられなかった（§1.3）。API の形は実コードで確かめた。

---

## 8. 要決定事項（開発者 ・設計卓が決めること。推奨は書かない）

1. **簡易登録の「最低限の項目」**：今のサーバが拒むのは次のとき（§3.2）。
   - 仮登録：`characterId` ・ステップ 1 本以上。
   - 本登録：上に加えて `damage` ・`knockdownAdvantage`、重複なし（VAL-C02）。
   - 既定値があって入れなくても通る欄：`hitType`（`normal`）・`opponentStance`（不問）・`isDraft`（本登録）・消費ゲージ 2。
   - レシピ（ステップ）を「最低限」に入れないなら、VAL-C09（仮登録にも掛かる）の扱いが問題になる（§5.3 ・§7-4）。
2. **対象の一覧**（§2.1）：`ComboTable` を共有する 3 画面（コンボ一覧 ・マイコンボ ・影響コンボ）／ ホームの最近 ／ 別の作りの面（確定反撃の 2 面 ・比較 ・ゴミ箱）。共有の部品を直すと、3 画面へ同時に効く（マイコンボの例＝`web/CLAUDE.md` §1 #11 の脚注）。
3. **同時に開ける行の数**（§4.3）：離脱ガードの登録とサーバの楽観排他は複数に耐える。固定の DOM id（5 種類）・キャンセル ・保存後の遷移 ・競合の再読込（画面全体）は 1 つを前提にしている。既存のセットプレイの展開は複数を開ける。**インラインの展開と既存のセットプレイの展開を、同じ仕組みにするか別にするか**も決めることになる（§7-2）。
4. **未保存のまま別の行を開いた ・一覧を離れたときの扱い**（§4.1 ・§4.3）：一覧を離れる操作（リンク ・戻る ・リロード）には今の離脱ガードがそのまま効く。**同じ画面の中で行を閉じる ・別の行を開く ・絞り込みや並べ替えを変える ・キャラを変える操作は、今の仕組みでは止まらない**（フォームが unmount すると dirty の登録が外れ、確認なしに入力が消える）。
5. **フォームを入口から切り離すのに要る変更の量**（§3.1）：
   - URL の parameter（`useParams` ・`useSearchParams`）は `ComboEditorPage` だけが読む（98 行）。`ComboEditor` は読んでいない。
   - 画面の遷移につながっている箇所は 7 つ（`useNavigate` 1 ・`useLocation` 1 ・保存後の離脱 1 ・キャンセル 1 ・`window.location.reload` 1 ・`navigate("/combos")` 1 ・復元後の `navigate` 1）。
   - 固定の DOM id は 5 種類 ＋ `getElementById` 2 か所。
   - 編集のときは詳細の取得（`useCombo`）がページの側にある。
   - 常設の `ComboEditor golden` は保存後の遷移まで凍結しているので、遷移の形を変えると赤になる（`SUPP-001` §5.5.9「意図して振る舞いを変えるサブでは赤になるのが正しい」）。
6. **スキーマ変更の有無**（§5.3）：作成 ・更新に、列の追加 ・マイグレは要らない（今の列と API で足りる）。API の側で問題になりうる事実は 2 つ。(a) 一覧の応答にステップが無いので、行ごとに `GET /api/combos/:id` が要る。(b) 識別キーを変える編集は PUT で id が変わる。ステップの無い簡易登録をするなら、VAL-C09 の変更（検証の規則で、スキーマではない）が要る。
7. **インラインと専用画面の責務の境目の言葉**（`M56-overview` §5 #5）：今の形では、PATCH で直せる欄（§5.1）と PUT になる欄（識別キー ・レシピ）の境目が API の側にある。PUT はインラインの中でも `PutConfirmDialog` を出す。

---

*以上、M56-RESEARCH-01 調査レポート。基準 `94ad3ab`。*
