# M41-RESEARCH-01 調査報告: フェーズ5 の失効確認（followup の開いている行 ＋ アップデート機能と誤検知の現況）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M41-RESEARCH-01-staleness-check.md` v1.0.1 |
| 種別 | 調査報告（read-only・judgement-free） |
| 実施 | 製造担当 Claude Code（武装していないクラウドセッション・自動モード）／ 2026-09-23 |
| 変更したファイル | 本報告 ＋ `docs/progress/progress-log.md` への索引行の追記だけ（§0.2 の許可 2 件） |

## 結論サマリ

- **軸 A（割付先クローズ済み 217 行）**: `失効・解消済み` **88** ／ `失効・前提消滅` **5** ／ `生存` **94** ／ `部分` **25** ／ `確認不能` **5** ／ `未着手` **0**（計 217。停止はしていない）。
- **軸 B（MS 記載なし 548 行・文書だけのふるい）**: `解消の記録あり` **19** ／ `矛盾` **12** ／ `記録なし` **517**（計 548）。
- **軸 C（アップデート機能）**: **マイグレ前の自動バックアップ・ロールバック・アプリ本体の更新通知は、どれも実装に無い**（「在るが塞がれている」のではなく、コードそのものが無い）。**非活性で在るのは、設定画面の DB バックアップ／リストアの `disabled` ボタン 2 つだけ**（`web/src/features/config/SettingsSectionData.tsx:90-106`、ツールチップ「今後実装予定」、API は無い）。CSV の書き出し・取り込みとゴミ箱からの復元は在る。
- **軸 D（誤検知）**: Windows の実行ファイルは `CGO_ENABLED=0 go build -tags=embed_web -ldflags="-H=windowsgui"` でビルドされる。`-s` / `-w` / `-trimpath` は無く、設計卓の記録（`D-936`）と一致した。ローカルでビルドした結果は **23,405,056 バイト・PE32+ amd64・Subsystem = 2（GUI）**。利用者向けの 3 文書に SmartScreen やウイルス対策ソフトの警告についての案内は無い。旧 `combmgr-friend-readme.html` には「05ウイルス対策ソフトの警告について」の章が在ったが、`M32-01` の差し替えで消えている。**`b1-code-signing-deferred` の「友人の実測」の結果は、どこにも記録が無い**。
- **軸 E（ボード §4 の保留 8 件 ＋ `P-34`）**: `生存` 4（`P-10` / `P-20` / `P-51` / `P-55`）／ `失効・解消済み` 2（`P-11` / `P-50`）／ `部分` 3（`P-23` / `P-26` / `P-34`）。

---

## §0 前提

### §0.1 baseline

- **観測 commit**: `38d6778f41ef355c00ab1e631c2acf658d223e90`（`Merge pull request #263 from plexiblinp/claude/intelligent-cerf-ceosj1`）。**★本報告の事実はすべてこの commit で取った。**
- **実施日**: 2026-09-23。
- **行番号の基準**: 付録 A の行番号は `b03a18b`（`D-954`）時点のもの。`b03a18b..HEAD` での `followup-backlog.md` の差分は、末尾（2738 行より後）への 23 行の追記（§EE・`D-956`）だけである（`git diff b03a18b HEAD -- docs/handover/followup-backlog.md | grep '^@@'` → `@@ -2738,3 +2738,26 @@` の 1 件）。**⇒ 付録 A の行番号は `HEAD` でもそのまま使える。** 付録 A の 765 行について、行番号とスラッグの対応を機械で照合した。一致は 684 行。残る 81 行は、スラッグのセルに注記（`（既存行の更新）` など）が付いていて、完全一致の照合にかからなかった行である。この 81 行も、注記を外したスラッグは同じ行にある（§0.2 の 3）。

### §0.2 走査に使ったコマンド（統合者が直接打ったもの。軸ごとの調査エージェントが打ったものは付録 C）

```bash
# 1. 付録 A を行単位で切り出し、母数を数える（★head/tail で切らない）
F=docs/process/20260923-phase5-sorting-first-pass.md
awk '/^## 付録 A/{f=1} f' $F | grep -E '^\| *[0-9]+ \|' > appA.txt
wc -l < appA.txt                                  # → 765
grep -c '| クローズ済み MS |$' appA.txt            # → 217
grep -c '| MS 記載なし |$' appA.txt                # → 548

# 2. 台帳の母数を取り直す（§3.2-1 の指示）
bash scripts/check-followup-backlog.sh | grep -vE '^- L[0-9]+'

# 3. 付録 A の行番号が b03a18b の台帳で同じスラッグを指すかの照合
git show b03a18b:docs/handover/followup-backlog.md > fb_b03.md
while IFS='|' read -r _ ln slug rest; do s=$(echo "$slug" | sed 's/^ *`//; s/` *$//'); \
  sed -n "${ln// /}p" fb_b03.md | grep -qF -- "$s" && echo ok || echo "MISS $ln $s"; done < appA.txt
git diff b03a18b HEAD -- docs/handover/followup-backlog.md | grep '^@@'
```

**軸 B の機械段**（`axisB.py`。入力＝付録 A の `MS 記載なし` 548 行。スラッグ＝スラッグのセルの最初のバッククォートの中身から、`（` `(` `〔` `★` 以降の注記を外したもの）:

```python
# 各スラッグを docs/ 全体（台帳・一次分け・docs/handover/archive/ を除く）から固定文字列で探し、
# 同じ行に「解消|完了|閉じた|閉じる|不要」が現れる記録を列挙する
for ln,slug,raw,sec,st in out:
    p=subprocess.run(['grep','-rnF','--include=*.md','--include=*.html','--include=*.txt','--',slug,'docs/'],capture_output=True,text=True)
    hits=[h for h in p.stdout.split('\n') if h and not any(h.startswith(e+':') for e in EXC) and not h.startswith('docs/handover/archive/')]
    rx=re.compile(r'(?<![A-Za-z0-9-])'+re.escape(slug)+r'(?![A-Za-z0-9-])')   # 短い ID（M14-a 等）の部分一致を落とす境界
    hits=[h for h in hits if rx.search(h.split(':',2)[2])]
    res_hits=[h for h in hits if re.search(r'解消|完了|閉じた|閉じる|不要',h.split(':',2)[2])]
# 出力: rows 548 / with_any_hit 447 / with_resolution_word 259
```

**集計（`build.py`）**: 調査エージェントの出力表（束ごとに 1 ファイル）を読み、判定の件数を `collections.Counter` で数える。そのうえで §1.2 / §2.2 / §7.1 / 付録 B を組み立てる。**★組み立ての前に「入力の行番号の集合 = 出力の行番号の集合」を照合した**（軸 A: 欠け `{679}`・余り 0・重複 0 → L679 を統合者が補った ／ 証拠の欄が空の行 0 ／ `確認不能` なのに「何が要るか」が空の行 0）。台帳から読むのは、§7.1 の状態列のセルだけである。

**その他（統合者が打った裏取り）**:

```bash
ls internal/recipehash; grep -rn 'func ' internal/recipehash/*.go
grep -rln 'recipehash\.' --include=*.go .
grep -rn 'sha256' --include=*.go internal | grep -v _test                      # L679 の裏取り
ls web/src/features/combo/components/CollapsibleFieldset.tsx web/src/components/InfoMark.tsx web/src/features/tag/components/TagColorPalette.tsx
grep -n 'drive_available_at_start' migrations/000001_init_schema.up.sql         # 軸 A 束 1 の抜き取り
find docs -iname '*close*' -o -iname '*closure*'                                  # §6 のクローズ報告の有無
git status --short                                                                # 末尾
```

### §0.3 本報告が数えた範囲

| 数えたもの | 本報告の値 | 指示書 §3.2-1 の値 | 差と内訳 |
|---|---:|---:|---|
| 状態判定の対象データ行（`check-followup-backlog.sh`） | **799** | 787 | **+12**＝`D-956` で §EE へ足された 12 行（画面の不満） |
| 　開いている | **547** | 535 | **+12**（同上。§EE の 12 行はすべて「開いている」） |
| 　解決済み | **23** | 22 | **+1**＝`codex-readme-sec3-claude-md-row-stale`（`D-954` で解決へ移った。指示書 §3.2-1 が予告した 1 行） |
| 　判定不能 | **229** | 230 | **−1**（同上の 1 行が判定不能から抜けた） |
| 一次分けの対象（付録 A） | **765** | 765 | 差 0（付録 A は `b03a18b` 時点で固定されており、本報告もそれを母集団とした） |
| 　うち割付先クローズ済み（軸 A） | **217** | 217 | 差 0 |
| 　うち MS 記載なし（軸 B） | **548** | 548 | 差 0 |

- **単位**: 台帳の表の 1 データ行＝1 件。1 行が (a)(b)(c) のように複数の論点を持つ場合は、論点ごとに判定し、行としては 1 件に畳んだ（A-5）。
- **基準時点**: 母集団＝付録 A（`b03a18b`）。判定＝`HEAD`（`38d6778`）。
- **★母集団に入っていないもの**: §EE の 12 行（付録 A より後に足されたため）、状態列を持たない表の行、followup 以外の源泉（一次分けの §4）。
- **★軸 A の 217 行・軸 B の候補 259 行は、統合者 1 名 ＋ read-only の調査エージェント 17 本**（軸 A 9 本・軸 B 6 本・軸 C+D 1 本・軸 E 1 本）**で分担して実査した。** どのエージェントにも、同じ判定基準（指示書 A-2 の 5 値と、§3.2-3 / §3.2-4 の読み替え）を渡した。**統合者がエージェントの判定を上書きしたのは 3 件で、軸 A の 1 行（L997）と軸 B の 2 行（L344 / L357）である**（各行の証拠欄に「統合者が倒した」と記した）。**軸 A の L679 は、エージェントの出力から落ちていたため、統合者が実査して補った。**

---

## §1 軸 A（割付先クローズ済み 217 行）

### §1.1 判定別の件数

| 判定 | 件数 |
|---|---:|
| `失効・解消済み` | 88 |
| `失効・前提消滅` | 5 |
| `生存` | 94 |
| `部分` | 25 |
| `確認不能` | 5 |
| `未着手` | 0 |
| **計** | **217** |

**数え方**: 下の §1.2 の表の `判定` 列を数えた（`python3` で表を読み `collections.Counter`。§0.2 の `build.py`）。**★計は A-1 の母数 217 と一致する。** `未着手` は 0 件（217 行すべてを実査した。A-6 の停止は起きていない）。

### §1.2 行ごとの表

`行` は `followup-backlog.md` の行番号（`b03a18b` 時点＝付録 A と同じ。`HEAD` でも同じ行番号＝その後の変更は末尾への追記だけ）。**同定はスラッグで行うこと。**

| 行 | スラッグ | 節 | 判定 | 証拠 | 確認不能なら何が要るか |
|---|---|---|---|---|---|
| L38 | `①` | A. friend FB | 失効・解消済み | M15-05 で登録画面を再配置し、セクションを折り畳めるようにした。`web/src/features/combo/components/CollapsibleFieldset.tsx`（テストは `CollapsibleFieldset.test.tsx`）が `ComboEditorBasicFields.tsx` と `RecipeBuilder.tsx` で使われている。記録は `docs/handover/phase3/m15-to-m16-handover.md` L40「完了（M15）: ①（→M15-05 の2カラム/再構成）」と `docs/instructions/phase3/M15-overview.md` v1.2.0「M15-01〜06 完了」。レビューは `docs/progress/phase3/m15-05-review.md` と `m15-05-round2-review.md` | — |
| L39 | `②` | A. friend FB | 失効・解消済み | 真因は BE 側で、単体取得が技名を補完していなかった。`internal/repository/combo/repository.go` L630-643 の FindByID で `starterMoveCode 補完(M15-05/FB②)`（`findMoveLabelsByIDs`）を行うよう直した。テストは `web/src/features/combo/components/CompareTable.test.tsx` L275「始動状況が技名(starterMoveCode)で表示され、生 ID『始動技#』が出ない(FB②)」 | — |
| L40 | `③` | A. friend FB | 失効・解消済み | info-mark は使わず、ボタンの改称で対処した（`docs/instructions/phase3/M15-02-info-mark-help.md` v1.1.0）。その後、CHANGE-072 で再改称した。現行の表示は `web/src/locales/ja.json` の `selectMode.enter`「比較/エクスポート対象選択」で、使用箇所は `web/src/pages/ComboListPage.tsx` L289 の `t("selectMode.enter")`。E2E は `web/e2e/m15-02-info-mark.spec.ts` | — |
| L41 | `④` | A. friend FB | 失効・解消済み | 目標は「ボタンの速い経路と既存プルダウンの併存」で、両方ある。`web/src/features/combo/components/RecipeBuilder.tsx` が `VirtualController`（ボタン経路。`VirtualController/DirectSpecPanel.tsx`・`CommonMovePanel.tsx`）を import している。プルダウンは同ファイル L290-293 の `<select>` で、区分絞り込み付き（コメント「区分で絞り込み(FB④…)」）。物理入力は `web/src/features/physical-input/usePhysicalRecipeInput.ts`・`commandMotion.ts`（M21）。E2E は `web/e2e/m15-03-recipe-input.spec.ts` と `m21-06-command-motion.spec.ts` | — |
| L42 | `⑤` | A. friend FB | 失効・解消済み | `web/src/features/combo/components/ModifiersEditor.tsx` L80 に `<InfoMark topic="modifier" text={t("help.modifier")}>` がある。`RecipeBuilder.tsx` L442 には `topic="recipe-modifier"` がある。文言は `ja.json` の `help.modifier`「各ステップに付けられる補足設定です。…」。テストは `ModifiersEditor.test.tsx` | — |
| L43 | `⑥` | A. friend FB | 失効・解消済み | `docs/instructions/phase3/M16-06-notation-rollout.md` v1.0.1 に「排除対象の生表現は rendered UI に不在（M15-03/CHANGE-057 で user 語彙化済・残存はコメント/テストのみ）」とある。`web/src/locales/ja.json` を「非技」「技ステップ」で grep すると 0 件。「非技」が残っているのは `RecipeBuilder.tsx` L68/70 などのコメントだけ。表示ラベルは `web/src/features/combo/labels.ts` の `NON_MOVE_GROUP_LABEL_JA = "技以外（ドライブラッシュ）"`。M16-overview §3 には「M16-06 ✅完了」とある | — |
| L44 | `⑦` | A. friend FB | 失効・解消済み | `migrations/000004_data_seed_moves.up.sql` に `'jump_forward'` が 31 行、`'jump_neutral'` が 31 行あり、どちらも category=`system`（例: L18 `(47, 1, 'jump_forward', 'system', …)`）。入力面は `web/src/features/combo/moveSurfacing.ts` の `COMMON_MOVE_CODES` に `jump_neutral`/`jump_forward`/`jump_back` があり、`VirtualController/CommonMovePanel.tsx` がボタンとして並べる | — |
| L45 | `⑧` | A. friend FB | 失効・解消済み | `migrations/000001_init_schema.up.sql` L142 が `drive_available_at_start REAL, -- 0〜6・0.5 刻み(M16-01、旧 INTEGER)`、L160 が `drive_gauge_consumed REAL`。FE 側は `ComboEditorBasicFields.tsx` L647 のコメントに「M16-01: drive_available_at_start は 0〜6・0.5 刻み」。完了報告は `docs/progress/phase3/M16-01-report.md` | — |
| L46 | `⑨` | A. friend FB | 失効・解消済み | `web/src/locales/ja.json` L263 に `"driveGauge": "コンボ開始時のドライブゲージ残量"`、L402 に `driveAvailableAtStart` がある。エディタは `labels.ts` の `gaugeFieldLabelJa("start","drive")`（`ComboEditorBasicFields.tsx` L653）。M16-06 で完了し、CHANGE-066 に反映済み（M16-overview §3） | — |
| L47 | `⑩` | A. friend FB | 失効・解消済み | 汎用部品 `web/src/components/InfoMark.tsx`（テストは `InfoMark.test.tsx`）がある。使用箇所は `ComboEditorBasicFields.tsx`・`ComboDetailMetadata.tsx`・`RecipeBuilder.tsx`・`ModifiersEditor.tsx`・`SetupRecipeEditor.tsx` の 5 ファイル | — |
| L48 | `⑪` | A. friend FB | 失効・解消済み | データ面は `migrations/000001_init_schema.up.sql` L159 の `sa_gauge_consumed INTEGER`（M16-02）。表記面は `ja.json` L264「コンボ開始時のSAゲージ残量」と L267「SAゲージ消費」。エディタは `gaugeFieldLabelJa("start","sa")`／`("consumed","sa")`（`ComboEditorBasicFields.tsx` L680/945）。報告は `docs/progress/phase3/M16-02-report.md` | — |
| L49 | `⑫` | A. friend FB | 失効・解消済み | `web/src/constants/oki.ts` に `OKI_ATTACK_TYPES = ["throw_meaty", "shimmy", "strike_meaty"]` がある。`ja.json` L968 は `"strike_meaty": "打撃重ね"`。DB は `migrations/000001_init_schema.up.sql` L225 の `CREATE TABLE combo_oki_options`（M16-03 正規化）。報告は `docs/progress/phase3/M16-03-report.md` | — |
| L50 | `⑬` | A. friend FB | 失効・解消済み | `web/src/features/combo/customStates.ts` L317 の `STOCK_PHRASE.startMin` が「始動時に必要な最低のストック数」。L359 のコメントに「ingrid の sun_crest は STOCK_PHRASE を通る」。エディタは `ComboEditorBasicFields.tsx` L1051「M16-07: ①始動最低 / ②終了 の 2 欄」。seed は `000003_data_seed_characters.up.sql` L15 の `sun_crest`（`single_value` なし）。M16-07 で完了し、CHANGE-067 に反映 | — |
| L51 | `⑭` | A. friend FB | 失効・解消済み | `web/src/features/tag/constants/tagColorPalette.ts` L26 が `DEFAULT_TAG_COLOR = …find((c) => c.key === "blue")`。これを使うのは `hooks/useTagSelectorForm.ts` L13（その場作成は `color: DEFAULT_TAG_COLOR`）と `hooks/useTagFormDialog.ts` L48（M15-04）。既定色は灰色ではなくなった | — |
| L52 | `⑮` | A. friend FB | 失効・解消済み | `web/src/features/tag/components/TagColorPalette.tsx` がスウォッチを RadioGroup で並べ、色名は `aria-label={t(labelKey)}` で表示する。`TagFormDialog.tsx` L101 で使われている。テストは `TagColorPalette.test.tsx`、レビューは `docs/progress/phase3/m15-04-review.md` | — |
| L53 | `⑯` | A. friend FB | 失効・解消済み | `web/src/features/onboarding/OnboardingBanner.tsx`・`OnboardingGuideDialog.tsx`・`onboarding-storage.ts` がある（テストは `OnboardingBanner.test.tsx`）。`m15-to-m16-handover.md` L33 に「M15-06 \| 初回オンボーディング（⑯のみ…）\| 完了 \| 059」。PC/タブレット向けの能動的な案内が無い件は、§A の「M15-06 派生フォローアップ」で別に追跡されている | — |
| L77 | `F12-3/E-1` | B. §F12 繰越 | 失効・前提消滅 | 統合する 2 系統のうち 1 つが消えている。`git ls-files` で `LinkExistingSetup` を検索すると 0 件（削除コミット `1a0b748`、M24-05/CHANGE-140）。残る `web/src/features/combo/components/SetupSelectorModal.tsx` は `SetupRegistrationSection.tsx` L12/L132 から使われている別の部品。行自身が「字義どおりの達成対象なし」として閉じ、追跡を `setup-link-by-ka-search`（followup-backlog L968）へ一本化すると明記している | — |
| L78 | `F12-3/E-3(b)` | B. §F12 繰越 | 生存 | `web/src/features/navigation-guard/NavigationGuardProvider.tsx` L380 の文言が「入力内容はどこにも保存されないため、戻ってきても復元されません。」。`web/src/features/combo` と `internal/` を `draft`／`sessionStorage`／`localStorage` で grep したが、編集中の入力を退避・復元する仕組みは見つからなかった（ヒットは一覧のフィルタや列設定の保持、import-draft だけ） | — |
| L79 | `F12-2` (レシピ表記ゆれ＋recipe_cache) | B. §F12 繰越 | 部分 | 【解消】recipe_cache 側: 全数調査は `docs/progress/phase3/M20-RESEARCH-01-report-local.md` §3「軸 F — recipe_cache の旧表記と全表示箇所」。再計算の配線は `docs/progress/phase3/M20-05-completion-report.md`。手動での作り直しは `internal/api/preset/routes.go` L21 の `POST /presets/:id/recipe-cache/rebuild`（`handler.go` の `RebuildRecipeCache`、M24-08）と `internal/service/notation/cache.go` の `RecomputePresetCache`。【残存】表記ゆれ側: 由来は phase2 followup 6.3-2「編集ラベルとレシピ表示トークン（生ラッシュ/キャンセルラッシュ等）の語彙統一」。`parry_drive_rush` は M37-06 で「生ラッシュ」に揃った。一方 `cancel_drive_rush` はサーバ `internal/service/notation/resolver.go` L18「キャンセルラッシュ」と UI `web/src/features/combo/labels.ts` L350「キャンセルドライブラッシュ」で割れたまま。`labels.ts` L341-344 は「同型の割れが残っている…開発者が 2026-09-14 に『そのままでよい』と裁定」と記録している | — |
| L80 | `F12-2` (SA「(0〜3本)」／B-9) | B. §F12 繰越 | 生存 | (a) SA 表記: `web/src/features/combo/labels.ts` L431 が `start: { drive: "0〜6.0本", sa: "0〜3本" }`（`GAUGE_NOTE_JA`）。これを使う `gaugeFieldLabelJa` は ja 専用で、en の分岐を持たない（`ComboEditorBasicFields.tsx` L680/945）。(b) B-9 頭文字: `web/src/features/mycombo/components/CharacterInfoBar.tsx` L17 が `characterName.charAt(0)`。その `characterName` は `features/character/hooks/useCharacters.ts` L22 の `useCharacterName` が常に `nameJa` を返す（locale を見ない）。`ComboEditorCharacterField.tsx` L35 も同じ形 | — |
| L81 | `F12-4` (ラッシュ技 E2E) | B. §F12 繰越 | 生存 | 由来は `docs/handover/phase2/phase2-to-phase3-handover.md` L87「M12-06 はラッシュ技を踏んでいない。ラッシュ仕様見直し時に回帰 E2E」。`web/e2e/m12-06-draft-promotion.spec.ts` と `m12-06-presence-detection.spec.ts` を `rush_variant`／`rush_` で grep すると 0 件（presence-detection のヒットは起き攻め「ドライブラッシュ」の usesDr だけ）。web/e2e 全体でも `rush_variant` を扱うのは `moves-edit.spec.ts` L109-125（技編集グリッド）だけで、昇格や presence-detection の文脈では出てこない | — |
| L82 | `F12-7` (配布形態) | B. §F12 繰越 | 失効・解消済み | 手入力データは同梱されている。`migrations/000003_data_seed_characters`〜`000008_data_seed_preset_aliases` が seed で、`embed_migrations.go` L25 の `//go:embed migrations/*.sql` でバイナリに入る。取込画面は無い。`web/src` のルート一覧（`path="..."`）に技データ取込のルートは無く、`/import/combo` はコンボ CSV 取込（M13 系）。`internal/service` に `movesimport` パッケージも無い。記録は `docs/handover/phase3/m14-to-m15-handover.md` L7/L22「取込画面廃止・配布 DB 同梱」「M14-02 … 画面17 除去（CHANGE-055）」 | — |
| L83 | `F12-8` | B. §F12 繰越 | 失効・解消済み | `internal/api/middleware/auth.go` の `Auth(validator SessionValidator)` が「簡易パスワードによる入場ゲート(M22-01 §4.5)」。`cmd/tacpendium/main.go` L528 で `e.Use(mw.Auth(authService))` として登録されている。設定は `internal/config/config.go` L98 の `PasswordEnabled bool` から API／サービスまで配線済み。CORS は `internal/api/middleware/cors.go`。E2E は `web/e2e/m22-01-auth-gate.spec.ts`・`m22-08-auth-finishing.spec.ts` | — |
| L85 | `F12-6` | B. §F12 繰越 | 失効・前提消滅 | (a) inline INSERT: 由来は phase2 `followup-backlog.md` L155「classic5 は seed に moves を持たない（FR704 取込由来）ため」。HEAD の `migrations/000004_data_seed_moves.up.sql` には ken(5) 90 行・ingrid(6) 101 行・dhalsim(8) 108 行があり、c_viper(7) の行もある（seed の character_id は 1,5〜34）。つまり前提（seed に moves が無い）は無くなった。(b) 000012 down orphan: M33 の統合後、`migrations/*.sql` を `INSERT INTO combos`／`DELETE FROM combos` で grep すると 0 件。コンボ seed も、それを消す down も新しい系列に無い | — |
| L209 | `G-1` | G. M17 | 生存 | 検知ガードは実装されていない。`internal/moveindex/moveindex.go` の `tokenFragments` は今も `"n": "5"`、`skipReasonFor`（L186-200）の判定は derived／空／`raw{`／`cond{` だけで、5X 形の検出は無い。`.claude/commands/precheck_seed_data.md` を「ニュートラル」／`5X` で grep すると 0 件で、`pre-seed-data-check-prompt` という名前のファイルもリポジトリに無い（find）。FE の契約は `internal/service/inputresolve/service.go` L35「ニュートラルは数字なし」のまま。seed 実測では単独形（5＋ボタン 1 つ）は 0 件だが、ニュートラル形のキーは `migrations/000005_data_seed_move_commands.up.sql` にすでに入っている（`'5/6LP+LK'` 31 件、`'5LP+LK'` 1 件＝`character_data/zangief.csv` の `n plus p_l k_l`） | — |
| L212 | `G-4` | G. M17 | 失効・解消済み | 仮想コントローラの全パネルが i18n 化されている。`useTranslation` を import しているのは `web/src/features/combo/components/VirtualController/` の VirtualController.tsx:36・CommonMovePanel.tsx:1・DeleteRow.tsx:1・DirectSpecPanel.tsx:7・HitBoxLayout.tsx:16・SpecialMovePanel.tsx:18。例: VirtualController.tsx:234 `t("controller.panel.heading")`、:295 `t("controller.panel.tabNormal")`。`web/src/locales/en.json` に `controller` キー（direction/attack/rush/system/panel/special/direct）がある。同ディレクトリの非テスト .tsx で `[ぁ-んァ-ン一-龥]` を grep すると、ヒットは JSX コメント（`{/* … */}`）とコード注記だけ。ControllerButton.tsx と RushToggleRow.tsx は 0 件 | — |
| L213 | `G-5` | G. M17 | 失効・解消済み | `docs/instructions/M24-09c-e2e-suite-stabilization.md:37` で `CO-021` と対応付け（「`m14-03b-custom-states-realdata.spec.ts:23`…2026-07-16 に 2 回観測」）。`M24-09c-completion-report.md` §6 #1 は「隔離 1/1 緑・フル 5 回で 0 回」「解消見込み」。`docs/handover/archive/followup-backlog-M40.md:142` の束ね行 `e2e-flake-seven-records-have-no-bundle-target` は「2026-08-27 決着・D-570。`M24-09c` が完了・受理された。⇒ 本行と束ねた 9 件をすべて閉じる」「開発者の実機確認で 180 passed / flaky 0」と記録。HEAD の対策は `web/playwright.config.ts:99` `workers: 1` | — |
| L214 | `G-6` | G. M17 | 失効・解消済み | `M24-09c` 指示書 :38 で `CO-022` と対応付け（「`m17-01` spec の初回 attempt（保存→詳細遷移の timeout）」）。`M24-09c-completion-report.md` §6 #2 は「隔離 2/2 緑・フル 5 回で 0 回」「解消見込み」。L213 と同じく D-570 の束ね行（`followup-backlog-M40.md:142`）で閉じている。HEAD は `web/playwright.config.ts:99` `workers: 1`。spec は `web/e2e/m17-01-media-fields.spec.ts` が実在 | — |
| L218 | `G-10` | G. M17 | 部分 | **生存側**: `internal/seedgen/generate.go:109` `validate()` が検査するのは character_code・category・startup_basis・last_changed_game_version・move_code の書式・name_ja・重複・total だけで、`original_move_code` の実在は見ていない。`UPDATE … CASE`（generate.go:270-274）は従来どおり。実在検査は `generate_m2002.go:651` の別名生成（`original_move_code=%q が実在しない`）にしか無く、unfilled へ回すだけで生成を fail させない。**解消側**: (1) キャラごとのアサートに頼る問題は、`internal/infra/migration/migrate_m3503_test.go:191` `TestRun_M3503_NoDanglingRushRemains` が全キャラの `rush_variant` の `original_move_id IS NULL` = 0 を母数付きで固定している。(2) `character_data/manon.csv` の rush_variant 15 行はすべて `is_derived=true`。全 CSV を走査しても `rush_variant` で `is_derived≠true` の行は 0 | — |
| L219 | `G-12` | G. M17 | 失効・解消済み | `internal/model/move.go:111` `IsDerived bool … json:"isDerived"`、`internal/api/move/dto.go:32` `IsDerived`（:61 で詰め替え）、`web/src/features/moves/types.ts:45` `isDerived: boolean`、`web/src/features/combo/inputResolution.ts:260-353` がファミリーの並び順に使用。行の割付欄にも「完了（M30-04・D-825）」とある。用途は派生技グルーピングではなく並び順（割付欄の記述どおり） | — |
| L220 | `G-14` | G. M17 | 部分 | 親行。G-14a／G-14b への分割は割付欄のとおり。**解消側**: (a) 技一覧の同梱＝`web/src/features/intake/prompt.ts` の `{{MOVES}}` 差し込み（:163-164）。G-14a は解消済み（L221）。照合側（別名正規化・" or " の分割）＝`internal/service/intake/service.go:120-150`。SA 番号＝`DES-004` §5.0.4（CHANGE-120）。**生存側**: 技通称の辞書は D-443 で「いったん非対応・将来課題」。DR/OD 等は今も prompt.ts:25 で「必ず ? にします」とされ、ステップ属性化（案 3）は実装されていない（トークン語彙 24 種はそのまま・prompt.ts:37「この 24 種」） | — |
| L221 | `G-14a` | G. M17 | 失効・解消済み | (a) `web/src/pages/IntakeHelperPage.tsx:279-281`「1 つの AI サービスで上手くいかない場合は、別の AI サービスでも試してください。」。(b) `web/src/features/intake/prompt.ts:85-103` 回数表記の展開／コンボの切れ目の明示／分岐記法の行単位化（例付き）。(c) `web/src/features/intake/user-rules-storage.ts` `INTAKE_USER_RULES_STORAGE_KEY = "intake-helper-user-rules-v1"`（localStorage）と IntakeHelperPage.tsx:60,98,107,223 の読み込み・保存・結合。`web/CLAUDE.md` §1 台帳 #4 に「M17-05d（CHANGE-076）実装済」。レビュー `docs/progress/phase3/m17-05d-review.md` も実在 | — |
| L222 | `G-14b` | G. M17 | 部分 | **解消側**: 照合側＝M20-07（`internal/service/intake/service.go:120-150` の多件候補・`SplitHedge`、`parse.go:89` の " or " 分割、NFKC 正規化 service.go:24）。SA 番号＝M22-07b の案 E（`docs/design/04-notation-spec.md:628` 「5.0.4 ★規則から導く段（★CHANGE-120・M22-07b の as-built）」）。**生存側**: 技通称（キャラ通称「ライズ」等）は `parallel-board.md` の D-443「技通称は『いったん非対応・将来課題』とする」で未対応のまま。辞書を増やす器（案 B）も未作成 | — |
| L223 | `G-15` | G. M17 | 部分 | **(a) 生存**: `web/src/pages/ComboImportPage.tsx:82-99` に `setTimeout` ＋ cleanup ＋ `previewMRef` ＋ `previewM.data` 購読（:65-78）の StrictMode 対策がそのまま残っている。router 層へのリファクタはしていない。**(b) 解消**: `web/src/pages/IntakeHelperPage.tsx:469-479` が候補を独立した `<optgroup label="候補(n 件)">` として先頭に出す。コメントに「旧実装は…このグループは常に空だった＝候補があっても人に見えなかった」（M20-07）とある。バックエンドの候補も多件・ハッジ分割由来へ変わった（service.go:122-150） | — |
| L326 | `builtin-preset-codes-location` | K. M20 | 生存 | `web/src/features/preset/types.ts:15` `export const BUILTIN_PRESET_CODES = {`。`web/src/constants/` の一覧（api-error.ts … setup-result.ts）にプリセット関連のファイルは無い。参照元は `web/src/features/combo/components/ComboDetailRecipe.tsx` | — |
| L327 | `recipe-cache-stale-preset-keys` | K. M20 | 確認不能 | コード側に掃除の機構は無い。`migrations/*.sql`（新系列 000001〜000009）に `recipe_cache` のキー `2`／`4` を消す SQL は無い（`json_remove` のヒットは 000004 の raw_data 注記だけ）。`internal/service/notation/cache.go:106` `RecomputePresetCache` は既存 JSON を decode し、自分のキーだけ上書きして他のキーを保持する。一方 `RecomputeComboCache`（:62）は全プリセットで JSON を作り直すため、編集されたコンボからは孤児キーが消える。実データに孤児キーがどれだけ残っているかはコードでは決まらない | 開発者の実 DB（dev DB）で `SELECT count(*) FROM combos WHERE json_extract(recipe_cache,'$."2"') IS NOT NULL OR json_extract(recipe_cache,'$."4"') IS NOT NULL`（setups も同様）を実行する必要がある。開発者に依頼 |
| L332 | `recipe-cache-recompute-scale-unmeasured` | K. M20 | 生存 | 再計算は同期のまま: `internal/service/notation/cache.go:106` `RecomputePresetCache` が 1 tx で全コンボ・全セットプレイを回す。`internal/service/config/service.go:161-163` `Update` は `s.mu.Lock()`／`defer s.mu.Unlock()` を持ったまま :281 で再計算を呼ぶ。大量件数での再測定の記録は無い（slug を grep した結果、参照先は change-report-102・M20-05 系・architecture-patterns.md:618「eager は据え置き」・phase5 仕分け表だけ） | — |
| L333 | `seedgen-sqlformat-rename` | K. M20 | 生存 | `internal/seedgen/format.go:14-15` `// SQLFormat は preset_aliases への INSERT が character_id を含むかを表す。` `type SQLFormat int`。`internal`／`cmd` 配下の参照は 11 箇所で、改名されていない | — |
| L335 | `intake-prompt-splits-composite-alias` | K. M20 | 生存 | `web/src/features/intake/prompt.ts` に合成形の別名（`DR > 2LP` 等）を 1 セルに保つ指示が無い。「合成」は 0 ヒット。:25 は「DR（ドライブラッシュ）…必ず ? にします」、:71 は「1 コンボが複数ステップなら複数行に分ける」。`>` の前後空白の 2 流儀への対応も無い。`docs/instructions/M22-07-alias-dictionary-enrichment.md:64` には「followup `intake-prompt-splits-composite-alias` は別件」とあり、M17-05d には含まれていない | — |
| L342 | `custom-preset-alias-en-editing` | K. M20 | 失効・解消済み | 残っていた作業（DES-005 §5.11 に理由を書く）は済んでいる。`docs/design/05-screen-design.md` §5.11 に「★`alias_text_en` は編集対象にしない。表示もしない」「★これは実装の手抜きではなく設計判断である（★CHANGE-103・2026-08-14 で as-built の記録から格上げした。開発者判断）。★理由＝`alias_text_en` は組み込みプリセット専用の列である」とある | — |
| L343 | `command-notation-chain-and-hold` | K. M20 | 部分 | **解消側**: 表せるかどうかの調査は M20-06 完了報告 §4 で完了（行の状態欄と一致）。前例は `character_data/marisa.csv` の `tonitrus` の command=`p chain p`。**生存側**: 補記は未実施。`marisa.csv` の `tonitrus_od` と `tonitrus_1hit_od`、`manon.csv` の `renverse_feint_light/medium/heavy/od` はいずれも command 列（18 列目）が空 | — |
| L345 | `combo-utils-preset-fallback-comment` | K. M20 | 生存 | `web/src/features/combo/utils.ts:133` に「プリセット未実装の現状ではサーバも公式日本語へフォールバックするため実質的に一致する。」が残っている。`formatRecipeLine`（:143〜）は今も技名（公式日本語）で近似する。同じ趣旨の注記が `web/src/features/combo/components/RecipeBuilder.tsx:189`（「プリセット未実装のため技名で近似」）にもある | — |
| L347 | `controller-complete-input-reorder` | K. M20 | 生存 | `web/src/features/gamepad/shortcut.ts` の `PhysicalInputActionKind` は `"delete" \| "save" \| "modifier" \| command_mode` で、並び替えは無い。:28-30 に「並び替え: 機能そのものを本サブで作らない（D-358）。後続は followup `controller-complete-input-reorder`」。`web/src/features/keyboard/types.ts:119-124` `KEYBOARD_ACTION_TARGETS` も 4 件。physical-input／keyboard／gamepad／VirtualController で `reorder\|moveStepUp\|並び替え\|swapStep` を grep すると、ヒットは上記 shortcut.ts のコメントだけ | — |
| L362 | `command-icon-annotation` | K. M20 | 生存 | `web/src` で `CommandIcon\|commandIcon\|command-icon\|DirectionIcon\|ButtonIcon` は 0 件。`docs/design/05-screen-design.md` で `アイコン併記\|コマンドのアイコン` も 0 件。`web/src/assets`・`web/public` にアイコン資産は無い。2026-09-23 にも同種の要求 `screen-req-02-vc-special-move-presets-and-icons`（followup-backlog.md:2753「フリーのアイコン等でコマンドを示したい」・未着手・未照合）が新たに登録されている | — |
| L381 | `updated-at-version-desync-on-recipe-cache` | L. M22 | 失効・解消済み | D-413 で「仕様として確定」。テスト: `internal/repository/combo/repository_test.go:586` `TestRepository_UpdateRecipeCache_DoesNotBumpVersion`、:652 `TestRepository_UpdateRecipeCacheTx_DoesNotBumpVersionOrUpdatedAt`。行が「残り」とした DES-003 への明記も済み: `docs/design/03-data-model.md:512`「★`version` 列の読み方（CHANGE-114・M22-03）」と :519「★`updated_at` で競合を判定してはならない。判定材料は `version` だけである」（combos）、:846 に setups 側の同型の記述 | — |
| L382 | `pnpm-audit-wait-frontend-deps` | L. M22 | 部分 | **解消側**: `web/pnpm-lock.yaml` では `nanoid@3.3.18`（:1675。M26-01 報告 §1.7 の修正版 `>=3.3.18`＝GHSA-2v37-7h3g-55p8 / `>=3.3.16`＝GHSA-28wg-ghj8-5hjv を満たす）、`postcss@8.5.28`（:1786。`>=8.5.18`＝GHSA-r28c-9q8g-f849、`>=8.5.23` を満たす）。Go 側の govulncheck は `docs/progress/phase4/M28-03-completion-report.md:324` で「`OK: 既知脆弱性なし`」。**生存側**: `react-router@6.30.6`／`react-router-dom@6.30.6`（lock :1860・:1867）。M26-01 報告 §1.7 は react-router GHSA-wrjc-x8rr-h8h6・GHSA-337j-9hxr-rhxg の修正版を `>=7.18.0` としており、M28-03 報告 :407 は「残る要因は `pnpm audit` の `moderate=2`（react-router）だけである」と記録 | — |
| L384 | `password-input-validation-missing` | L. M22 | 失効・解消済み | `internal/service/auth/validate.go`: `PasswordMinLength = 4`（:20）、`passwordRuneMin = 0x20`／`passwordRuneMax = 0x7E`（:29-30＝印字可能な ASCII）、`strings.TrimSpace`（:53）、長さ検査（:73）。`internal/api/auth/handler.go:22,24` VAL-N05/N06 のエラーコード。`internal/api/auth/bodylimit.go:12,41` `MaxBodyBytes`／`BodyLimit`（VAL-N07）。D-419（parallel-board.md:1111）「`M22-08` を完了と判定した」 | — |
| L385 | `user-rename-ui-not-wired` | L. M22 | 失効・解消済み | `web/src/features/user/useUsers.ts:43` `useRenameUser`、`web/src/features/user/UserManagement.tsx:9,57` から呼び出し。E2E は `web/e2e/m22-08-auth-finishing.spec.ts:237` `test.describe("M22-08 C: 利用者の改名"`。D-419 | — |
| L387 | `auth-logout-not-exposed-in-ui` | L. M22 | 失効・解消済み | `web/src/features/config/SettingsSectionUser.tsx:10,25` が `useLogout`（`@/features/auth/useLogout`）を使っている。E2E は `web/e2e/m22-08-auth-finishing.spec.ts:104` `test.describe("M22-08 A-2: ログアウトの動作"`。D-419 | — |
| L406 | `modal-open-still-prevents-key-default` | M. M21-07 | 生存 | `web/src/features/keyboard/useKeyboardInput.ts:95` は、割り当て済みのキー（action か move）なら無条件で `event.preventDefault()` する。モーダルの条件は無く、:74 で抜けるのは `isEditableElementFocused()` のときだけ。keyup 側（:122-123）も同様。呼び出し元の `web/src/features/physical-input/PhysicalInputProvider.tsx:807-810` は `enabled: enabled && !keyboardCapturing` で、`modalOpen`（:396 `useAnyModalOpen()`）を渡していない。modalOpen の使いみちは held を空にすること（:985）で、既定動作の抑止には及ばない | — |
| L408 | `physical-input-edge-sync-triplication` | M. M21-07 | 生存 | `web/src/features/physical-input/PhysicalInputProvider.tsx` に「現在の押下から直前状態を作る」処理が今も 3 か所ある: (1) `setCommandModeActive` の active 分岐（:527-539、`attackDownRef.current.add` ＋ `commandLastDirectionRef.current = numpadFromDirection(...)`）／ (2) `isAnyModalOpen()` の抑止分岐（:604-615、同じ 2 つの ref を再計算）／ (3) `prefixRose` 分岐（:632-642、`followUpDownRef.current.add`）。共通ヘルパは無い | — |
| L420 | `auth-anyone-can-set-initial-password-while-off` | N. M22-01 | 生存 | `internal/api/auth/routes.go` `PathPassword = "/api/auth/password"` は認証除外（`internal/api/middleware/auth.go:37`）。`internal/service/auth/service.go` `SetPassword` は `sec.PasswordHash != ""` のときだけ `current` を照合し、未設定なら誰でも設定できる。API の性質は行の記載どおり変わっていない（行自身も「欠陥ではない」「行として残す」＝D-407） | — |
| L422 | `auth-unauthenticated-kdf-cost` | N. M22-01 | 生存 | `/api/auth/login`・`/api/auth/password` は認証除外のまま（`internal/api/middleware/auth.go:34,37`）。KDF は `internal/service/auth/password.go` `hashIterations = 600000`（pbkdf2-sha256）。`internal/` `cmd/` `go.mod` を `RateLimit\|x/time/rate\|ratelimit` で grep → 実装無し（`internal/api/auth/bodylimit.go:37` のコメントのみ）。「実装しない」は D-425 で確定済み。315 ms の値自体は本環境で再計測していない | — |
| L424 | `claude-md-ctx-convention-exception` | N. M22-01 | 生存 | 規約の正本 `AGENTS.md:123`「サービス層のメソッドは第一引数に `context.Context` を取る」に例外条項が無い（`AGENTS.md` / `CLAUDE.md` / `web/CLAUDE.md` / `docs/process/rules-*.md` を `context.Context` で grep、ヒットは :123 のみ）。`internal/service/auth/service.go` の `Enabled()` `PasswordSet()` `Login(password string)` `Logout` `Validate` `SetPassword(current, next string)` は ctx を取らないまま | — |
| L455 | `instruction-total-counts-stale-at-start` | O. M22-03 | 失効・解消済み | 残っていた「機構化」が入っている: `docs/instructions/templates/M{N}-{NN}-{slug}.template.md:31,383`（「N か所は着手時に数え直す」）／ `docs/handover/design-instruction-playbook.md` §4.40「「N 個ある」と書かれた列挙は、その N を数え直す実査項目を立てる」（v2.30.0・D-579）・§4.59「母数を指示書へ書くなら、出典と実測日を併記し、実査で数え直させる」（v2.41.0・D-620）／ `docs/handover/architecture-patterns.md:765-771`「「N か所」は調査時点の値であって、着手時点の値ではない」 | — |
| L456 | `put-key-change-loser-gets-404-not-409` | O. M22-03 | 失効・解消済み | 404 は仕様どおり残る（`internal/service/combo/service.go` `UpdateWithKeyChange` の `active == 0` → `ErrNotFound`）が、体験面は対処済み: `web/src/features/combo/saveError.ts:23`（404 種別「キー変更編集に負けた側もここへ来る」）、`web/src/features/combo/components/ComboEditor.tsx:805-823` `handleConflictSaveAsNew`（`runCreate()`）・`handleConflictGoToList`（M22-04 §4.7 追補）。後継スラッグ `put-key-change-loser-has-no-way-to-save` は `docs/handover/archive/followup-backlog-M23.md:27` で「解消（2026-08-16・D-418）」 | — |
| L458 | `api-error-codes-not-centralized` | O. M22-03 | 生存 | `internal/model/api_error.go` の定数は `ErrorCodeVersionConflict` `ErrorCodeSetupNotInTrash` `ErrorCodeSetupInUse` `ErrorCodeDatabaseBusy` `ErrorCodeValidationFailed` のみ。列挙の 10 種は生リテラルのまま: `internal/api/preset/handler.go:261,267,293,298`（`preset_limit_exceeded` `preset_name_duplicate` `alias_conflict` `preset_in_use_by_config`）、`internal/api/combo/permanent_delete_handler.go:27`（`combo_not_in_trash`）、`internal/api/setup/handler.go:56,215`（`duplicate_setup`）、`internal/api/move/handler.go:137`（`rush_variant_exists`）、`internal/api/tag/handler.go:96,129,160`、`internal/api/user/handler.go:82`。D-780 の追記分も残存: `internal/api/combo/handler.go:573` が `"database_busy"` を生リテラルで書き、文言は「少し待って再試行してください」 | — |
| L472 | `promote-to-final-shows-raw-server-message` | P. M22-04 | 生存 | `web/src/features/combo/components/PromoteToFinalButton.tsx:64` `toast.error(parsed.fatalMessage ?? t("comboEditor.promoteError"))`。`web/src/features/combo/errors.ts:35` で `fatalMessage: err instanceof Error ? err.message : null`、`ApiError` のメッセージは `web/src/features/combo/api.ts` `requestJSON` の `body?.error?.message`（サーバ文言そのまま） | — |
| L473 | `mycombo-status-update-fails-silently` | P. M22-04 | 生存 | L475 と同じスラッグの経緯行（行自身が「上の同名スラッグの行が正」と明記）。無言失敗は残存: `web/src/features/mycombo/hooks/useUpdateMyComboStatus.ts` の `useMutation` は `fetchJSON` を使い、`onSuccess` と `onSettled` だけで `onError` が無い。`web/src/main.tsx:17` の `QueryClient` にも `MutationCache` / mutation 用の既定 `onError` が無い | — |
| L475 | `mycombo-status-update-fails-silently` | P. M22-04 | 生存 | `web/src/features/mycombo/hooks/useUpdateMyComboStatus.ts`: `mutationFn` → `fetchJSON`（`web/src/lib/api-client.ts:14` で素の `Error` を投げる）、`onError` 無し。呼び出し元の `web/src/features/mycombo/components/MyComboPage.tsx:173` と `web/src/pages/ComboListPage.tsx:93` も失敗時の表示を持たない（`mutate` / `changingComboId` だけを受け取る） | — |
| L478 | `i18n-missing-key-not-detected` | P. M22-04 | 生存 | `web/src/locales/locales.test.ts` は ja↔en の parity 2 本（「ja のキーはすべて en に存在する」「en のキーはすべて ja に存在する」）だけ。`web/src` に `CustomTypeOptions`（型付きキー）は無い。`scripts/` にも参照キーの実在を見る検査は無い（`ls scripts` と `grep ja.json scripts` で確認）。`.github/workflows/*.yml` に i18n/locale の検査も無い | — |
| L479 | `login-screen-lacks-charset-guidance` | P. M22-04 | 生存 | `web/src/features/auth/PasswordField.tsx:86,93` が `stripNonPrintableASCII` で入力を黙って落とす。`web/src/features/auth/LoginScreen.tsx` が使う `auth.login.*` キー（`web/src/locales/ja.json:31-41`: title / description / expiredTitle / expiredDescription / passwordLabel / submit / submitting / failed / forgotLink）に文字種の案内が無い | — |
| L481 | `fetchjson-throws-plain-error` | P. M22-04 | 生存 | `web/src/lib/api-client.ts:12-15` `if (!res.ok) { const body = await res.text(); throw new Error(\`HTTP ${res.status}: ${body}\`); }`。`ApiError` は `web/src/features/combo/api.ts:161` の combo 系 `requestJSON` にしか無い | — |
| L497 | `middleware-chain-order-not-covered-by-tests` | Q. M22-05 | 生存 | 実際の組み立ては `cmd/tacpendium/main.go:522-533`（`e.Use(mw.RequestID())`→`Logger`→`CORS`→`Auth`→`UserContext`）で、`main` の中に直書きされたまま関数として切り出されていない。テスト `internal/api/middleware/auth_test.go:32-35` と `boundary_test.go:79-82` は同じ順序をテストの中で組み直している。`cmd/tacpendium/*_test.go` に `CORS`/`e.Use` を読むテストは無い | — |
| L498 | `cloud-env-cannot-start-lan-mode` | Q. M22-05 | 生存 | 本環境で再現: `hostname -I` の出力は `192.0.2.2` だけ。`internal/infra/netutil/private_ip.go` `IsPrivateIPv4` は RFC1918 と 169.254 だけを true にする。`cmd/tacpendium/main.go` `buildAllowedOrigins` は `lan` のとき `netutil.SelectPrimaryLANIP()` が失敗するとエラーを返す（「LAN モードで起動できる IP が見つかりません」）。`docs/design/02-architecture.md:892` にも「`lan` で代表 LAN IP が見つからないと、起動を中止する（fatal）」と書かれている | — |
| L517 | `character-nickname-aliases-need-per-wave-human-input` | R. M22-06 | 生存 | 手順は今も無い。`docs/design/04-notation-spec.md:708`「本表に「導けない別名」の行はまだ無い」、:860「B は捨てていない。保留である」。`followup-backlog.md:523-` の詳細節の表（値の正本「無い」／粒度「未定」／器「未着手」）。`migrations/000001`〜`000009` を `nickname\|通称\|reverse_alias\|alias_reverse` で grep → 逆引き専用テーブルは無い。D-443 で「いったん非対応・将来課題」 | — |
| L521 | `qrcode-modal-has-two-consumers` | R. M22-06 | 生存 | 消費側は 2 つのまま: `web/src/features/config/SettingsSectionNetwork.tsx:133` と `web/src/features/wizard/Step06LanInfo.tsx:44`（`<QRCodeModal url={...lanUrl}>`）。消費側ごとの契約テスト（`SettingsSectionNetwork.qr.test.tsx` / `Step06LanInfo.qr.test.tsx` / `QRCodeModal.contract.test.tsx`）はある。構造的な検知は無い: `web/` に eslint 設定ファイルが無く（`ls web`）、`window.location` を禁じる lint は存在しない | — |
| L564 | `materialize-origin-lost-on-put` | T. M23-RESEARCH-01 | 生存 | `materialized_from_combo_id` を書く場所は `internal/service/combo/service.go:1652` `gen.MaterializedFromComboID = &base.ID`（Materialize）だけ（`internal/service/combo/*.go` を `Materialized` で grep）。`UpdateWithKeyChange`（service.go:852-）は `buildComboFromInput(input)` から組み立てて `InsertCombo` するが、旧行の出自を引き継ぐコードが無い。`docs/instructions/M23-01-...md:55`「本サブは `materialized_from_combo_id` に触れない」。`improvement-lane-b` 完了報告:246 は「済」の語が誤ってヒットした例として挙げているだけで、解消の記録ではない | — |
| L578 | `code-facts-querykey-undercount` | U. M24-RESEARCH-01 | 失効・解消済み | M24-08（CO-009）で queryKey を工場関数へ集約: 正本は `web/src/lib/query-keys.ts` の `queryKeys`。`web/src/lib/query-keys.convention.test.ts`「queryKey の配列リテラルを lib/query-keys.ts の外に書かない」。`web/src` のテスト以外で `queryKey: [` は 0 件。`PUNISH_FINDER_KEY` / `PUNISH_LIST_KEY` / `PRESETS_KEY` も 0 件。`docs/handover/code-facts.md` §2-2 は「正本 = `queryKeys` ファクトリ」の表に作り直されている（生成 2026-09-22） | — |
| L579 | `m24-ledger-requires-two-systems-to-close` | U. M24-RESEARCH-01 | 失効・解消済み | `docs/instructions/M24-overview.md:400`「両 ledger が揃ってクローズしている——片方だけでは close しない」。`docs/handover/phase3/m24-close-report.md:50`「3 \| 両 ledger が揃ってクローズしている \| ★達成 \| 上記 1・2 の判定を両方に対して行った」 | — |
| L580 | `milestone-close-does-not-close-assigned-items` | U. M24-RESEARCH-01 | 生存 | 例 2 件には M24 クローズで行き先が付いた（`m24-close-report.md:90-91`: `SM-080`・`SM-098` → Phase4）。ただし仕組みの側は未整備: `docs/handover/phase3/phase3-to-phase4-handover.md:229` が「各 MS のクローズ報告に…節を必ず置くこと」と求めたのに、`docs` を `*close*` で find しても出てくるのは phase3 の 5 本だけで、phase4 のクローズ報告は無い。`docs/human-notes/phase-startup-kit/phase5-kickoff-startup-kit.md:356` にも未確認の観点として残っている。本チャンク自体（クローズ済み MS に割り付いた行が開いたまま）が同じ現象 | — |
| L595 | `e2e-post-combos-500-under-parallel` | V. M23-01 | 失効・前提消滅 | 前提の「並列ワーカ」が HEAD には無い: `web/playwright.config.ts:99` `workers: 1`（M24-09c、「外さないこと」、`aa-interference-probe-{a,b}.spec.ts` が外れたことを検出）。加えて DB が混んだときは 503 に分かれた: `UpdateWithKeyChange` などは `busyOr(err, ...)` を使い、`model.ErrorCodeDatabaseBusy` がある（M24-11 / D-579。関連行 `e2e-flaky-combo-post-500`=followup:349 は「解消したとは書かない」） | — |
| L622 | `stop-test-hook-lacks-count-1` | X. M24-09a | 生存 | `Makefile:130-131` `test-go:` → `go test ./...`（`-count=1` 無し）、`Makefile:143-144` `test-go-debug` も同じ。`.claude/hooks/stop-test.sh:26` は `make test-go` を呼んでいる。`.github/workflows/pr-checks.yml:197`「Makefile の test-go は -count=1 を欠く…だから make は呼ばない」もそのまま | — |
| L623 | `ci-runs-on-docs-only-pr` | X. M24-09a | 生存 | `.github/workflows/pr-checks.yml:25-26` `on: pull_request:` にパス絞り込みが無い。:18「paths / paths-ignore フィルタは意図して入れていない」。リポジトリ内で `paths-filter\|dorny\|paths-ignore` を grep → 0 件。GitHub 側の必須 check 設定（D-503 の暫定運用）はリポジトリの外にあるため本環境では見えない | — |
| L624 | `ci-count1-machine-check` | X. M24-09a | 生存 | `-count=1` が出てくるのは `.github/workflows/pr-checks.yml`（:188 のコメント、:208 の実行行、:218・:231 の summary）だけ。`(cached)` の件数は summary に表示されるだけで、失敗にはしない。`scripts/` `.claude/hooks/` を `count=1` で grep → 0 件で、常設の検査は無い | — |
| L625 | `license-allowlist-missing-categories` | X. `M24-09a` | 生存 | 許可リストの正本 `docs/process/rules-dependency-policy.md` §許可ライセンスは「MIT / Apache-2.0 / BSD-2-Clause / BSD-3-Clause / ISC / Unlicense / Public Domain / CC0」のままで、`0BSD` / `CC-BY-4.0` / `Zlib` は 0 件（`grep -E "0BSD\|CC-BY-4.0\|Zlib"`、同ファイルと `AGENTS.md` を対象）。該当の依存は HEAD にも残っている：`web/node_modules/.pnpm` の package.json を走査して `tslib@1.14.1` / `tslib@2.8.1`（0BSD）、`caniuse-lite@1.0.30001810`（CC-BY-4.0）、`pako@1.0.11`（`(MIT AND Zlib)`）。`docs/handover/archive/followup-backlog-M40.md:19`（M14-h）には「(4) は `license-allowlist-missing-categories` が独立の行として引き継ぐ（同行は「未着手」のまま開いている）」とある | — |
| L629 | `readme-md-stale-license-and-goversion` | X. `M24-09a` | 失効・解消済み | `README.md` に「未定」は 0 件。`README.md:229` は「## ライセンス」、`:231` は「**三層構成**である。パス単位の割当の正本は `REUSE.toml`」。Go の版は `README.md:19` が「Go 1.26.4 以上(devContainer / CI は 1.26.8)」で、`go.mod` の `go 1.26.4` / `toolchain go1.26.8` と一致する。行内にも記録あり（「2026-09-21 解決＝`D-926`」、Go 版は `M28-03`／`CHANGE-160`） | — |
| L645 | `resolve-setup-recipe-has-no-production-caller` | Y. `M23-03` | 部分 | 解消済みの部分（計算本体に本番の呼び元がある）：`internal/service/setup/restore.go:295` が `notationSvc.ResolveDeletedSetupRecipes` を呼ぶ（M23-06・D-521）。残っている部分（殻の呼び元が 0 件）：`ResolveSetupRecipe(` はテスト以外だと定義（`internal/service/notation/setup_resolver.go:31`）と interface（`service.go:63`）にしか出てこない。`setup_resolver.go:70` のコメントは「ResolveSetupRecipe を使わないのは意図である」。続きの行 §AB `resolve-setup-recipe-wrapper-still-unused`（L695）は「未割付／未着手」 | — |
| L660 | `find-by-id-allow-deleted-tx-redundant-err-check` | Z. `M23-04` | 生存 | `internal/repository/combo/repository.go:672` の `FindByIDAllowDeleted` と `:684` の `FindByIDAllowDeletedTx` は、どちらも `combo, err := r.scanCombo(...); if err != nil { return nil, err }; return combo, nil` の形のまま | — |
| L676 | `e2e-preset-specs-race-across-workers` | AA. `M23-05` | 失効・解消済み | `web/playwright.config.ts:99` が `workers: 1,` で、コメントは「worker は 1 に固定する(M24-09c)。外さないこと」「fullyParallel: false が直列化するのは「1 ファイルの中」だけ」。プリセット総数の奪い合いと m20-04 もコメント中に書かれている。回帰は `aa-interference-probe-{a,b}.spec.ts` が検出する（同コメント「workers>=2 で必ず赤・workers=1 で必ず緑」） | — |
| L677 | `setup-create-warning-asymmetry-by-route` | AA. `M23-05` | 生存 | `internal/service/setup/validate.go:23-27` が「VAL-S07 … POST /api/combos/:comboId/setups でのみ走る。CreateSetupInTx(コンボ同時登録)や PATCH では走らせない」。`internal/api/setup/dto.go:123` は「コンボ同時登録(CreateSetupInTx)へは足していない」。呼び元は `internal/service/combo/service.go:416` の `CreateSetupInTx`。仕様として `docs/design/06-validation.md:235`（VAL-S07 行）に注記がある。非対称は HEAD でも存在する | — |
| L679 | `calc-recipe-hash-three-implementations` | AA. `M23-05` | 失効・解消済み | `internal/recipehash/recipehash.go` の `CalcCombo` / `CalcSetup`（テスト `recipehash_test.go` の `TestCalc_GoldenValues` / `TestCalcCombo_And_CalcSetup_AgreeWithCalc`）に 1 本化。旧入口は委譲 1 行のみ＝`internal/service/combo/duplicate_keys.go:52` `CalcRecipeHash` → `recipehash.CalcCombo(steps)`、`internal/service/setup/duplicate_keys.go:16` と `internal/repository/setup/repository.go:1186` → `recipehash.CalcSetup(steps)`。`grep -rn sha256 --include=*.go internal`（テスト除く）の当たりは `recipehash.go` と `auth/password.go`（無関係）だけ。台帳の行自身も「【2026-08-25 解消・`M24-09b`・D-552】」と取り消し線付きで記す（状態欄は機械判定で「開」） | — |
| L696 | `m23-06-unnamed-setup-unreachable-by-api` | AB. `M23-06` | 生存 | 行が記録している事実は HEAD でも同じ。`internal/service/setup/validate.go` では、作成側（`:121`、`input.Name == nil \|\| strings.TrimSpace(*input.Name) == ""`）と `ValidateSetupUpdate`（`:150`）の両方で `CodeS06NameRequired` を付与している。CSV 取込も `internal/service/comboio/import.go:283` の `s.setupSvc.CreateSetup` を通るので同じ検証が掛かる。`INSERT INTO setups` は `internal/repository/setup/repository.go:262` の 1 か所だけ。行自身は「実害は無い／文書側は解消済み（`DES-005` §5.15 但し書き＝`CHANGE-127`）」としている | — |
| L697 | `recipe-resolver-preset-lookup-per-step` | AB. `M23-06` | 生存 | `internal/service/notation/resolver.go:88` の `type resolverCtx struct { presetID; officialJaID; officialJaInit }` は preset をキャッシュしていない。`resolveMoveStep`（`:134`〜）は 1 ステップごとに `s.presetRepo.FindAlias` を呼び、`s.presetRepo.FindPresetByID(ctx, rc.presetID)` と、該当時は `FindPresetByCode` も呼ぶ | — |
| L698 | `save-warning-concat-style-drift` | AB. `M23-06` | 生存 | 登録側は `web/src/features/trash/saveWarnings.ts` の `formatSaveWarnings` が `return lines.join(" / ");` で、区切りは直書き、終端記号はない。復元側は `web/src/features/trash/restoreWarnings.ts:88` の `lines.join(t("trash.warning.warningSeparator")) + t("trash.warning.warningTerminator")`。`docs/design/06-validation.md:607` にも「作法は割れている … followup `save-warning-concat-style-drift`」とある | — |
| L714 | `trashed-setup-link-unlinkable` | AC. `M23-08` | 失効・解消済み | M23-07 でゴミ箱の画面に解除の導線ができた。`web/src/features/setup/components/TrashSetupListRow.tsx` の `handlePermanentDelete` は `setup_in_use` を受けると `details.combos` を並べ、`handleUnlink(comboId)`（`:137`）が `useDeleteSetupLink` →（`DELETE /api/combos/:comboId/setup-links/:setupId`、`internal/api/setup/routes.go:12`）を呼ぶ。サーバ側の `internal/repository/setup/repository.go:318` の `DeleteComboSetup` には `deleted_at` の述語がないので、削除済みセットプレイの紐付けも消える。`docs/progress/phase3/m23-07-completion-report.md` §#7 は「既存の紐付け解除の API 経路…結論: 在る」。ただし導線は「完全削除が拒否されたとき」にだけ出る | — |
| L729 | `trash-bulk-permanent-delete-reason-hidden` | AD. `M23-07` | 部分 | 解消済みの部分（理由と参照元コンボの列挙）：`web/src/features/combo/components/TrashBulkActions.tsx:347-354` が `API_ERROR_CODE_SETUP_IN_USE` で分岐し、`reason: t("trash.setup.inUse")` と `blockingCombos: details?.combos` を出す。残っている部分（一括バーの解除導線）：同ファイルを `unlink\|useDeleteSetupLink\|DeleteSetupLink` で grep して 0 件。行内にも「残るのは「紐付け解除の導線」の 1 つ」とある | — |
| L730 | `setup-in-use-combo-identification-weak` | AD. `M23-07` | 生存 | `internal/model/setup.go:121` は `type ComboRef struct { ID int64 \`json:"id"\`; Memo *string \`json:"memo,omitempty"\` }` のままで、列は増えていない。`docs/design/05-screen-design.md:1567` も「材料が `{id, memo}` だけであり … 区別が付かない」と記述している | — |
| L747 | `pre-save-dialog-create-new-fails-when-alive-duplicate-coexists` | AE. `M23-09` | 生存 | `web/src/features/trash/preSaveDuplicateCheck.ts` の `checkComboTrashDuplicates` は「★生きた側(duplicates)は読み捨てる」とコメントし、`deletedDuplicates` だけを返す。`web/src/components/PreSaveDuplicateDialog.tsx:175-182` の「新しく作る」（`pre-save-duplicate-create-new`）は常に表示される。注記 `createNewCaution` は「ゴミ箱の行はそのまま残ります。」（`web/src/locales/ja.json:1092`）だけで、生きた重複には触れていない | — |
| L762 | `per-user-default-character-not-wired` | AF. `M24-01` | 生存 | `web/src/features/combo/defaultCharacter.ts` の `CHARACTER_RESOLUTION_STAGES` は `1-url` / `2-session` / `3b-config` の 3 段で、段 3a はコメント「★段 3a を実装するときはここへ 1 行足す」のまま。`useResolvedCharacterId.ts:23` は「段 3a(`users.main_character_id`)は本サブでは実装しない」。`main_character_id` の出現は model、repo の SELECT、user DTO、seed だけで、書き込む経路はない（`grep -rn "main_character_id\|MainCharacterID\|mainCharacterId"` を internal / web/src / migrations で実行） | — |
| L765 | `combo-list-setup-count-hides-fetch-failure` | AF. `M24-01` | 生存 | `internal/api/combo/handler.go:359-364` は `ListSetupsByComboIDs` が失敗しても `slog.WarnContext(... "list combos: load setups failed" ...)` を出すだけで、`setupsByComboID` は nil のまま。同じ握り潰しが `:77`（create）と `:135`（get）にもある。`web/src/features/combo/components/ComboTable.tsx:197` の `const canExpand = (combo.setups?.length ?? 0) > 0;`。応答に取得失敗のフラグはない（`setupsFetchFailed\|setupsError\|setupsUnavailable` で 0 件） | — |
| L780 | `custom-states-seeding-not-allocated-to-any-m24-sub` | AG. `CHANGE-131` | 確認不能 | 事実として、`migrations/000003_data_seed_characters.up.sql` では 31 キャラのうち 17 キャラ（ryu ingrid c_viper dhalsim guile lily kimberly juri mai m_bison rashid jamie jp aki blanka e_honda yasmine）が `custom_states` を持ち、14 キャラは NULL。投入は M14-03a〜f（update wave。`docs/progress/*/m14-03*-completion-report.md`、`DES-003` §3.2 に `CHANGE-154`・`M14-03f`）で進んでいた。ただし、開発者が「M24 へ引き入れるか／M14 のままか」を決めたという記録はない。`SM-102`・`SM-063` が充足したと明記した記録もない（`SM-102` の grep は docs/progress の RESEARCH 2 本と ledger・board だけに当たり、完了報告には 0 件） | 残り 14 キャラに custom_states が要るか（SM-102／SM-063 の射程が満たされたか）はドメイン知識が要る。開発者に確認が必要 |
| L782 | `design-doc-meta-prerequisite-versions-drifted` | AG. `CHANGE-131` | 失効・解消済み | 7 冊すべての「前提文書」欄に「★版数は書かない。各文書の「バージョン」セルが正本である＝2026-08-25 是正」がある（`docs/design/01-tech-stack.md:10`、`02-architecture.md:9`、`03-data-model.md:9`、`04-notation-spec.md:9`、`05-screen-design.md:12`、`06-validation.md:9`、`supp-001-detailed-design.md:10`）。行内の記録は「2026-08-25 解消・D-550」 | — |
| L807 | `combo-export-character-id-is-raw-input` | AI. `M24-02` | 失効・前提消滅 | エクスポート画面そのものがなくなった。`docs/design/05-screen-design.md:1336-1338` は「### 5.13 エクスポート（2026-08-30 廃止＝`CHANGE-144` / `M24-06` / `D-605`）… 本節の画面（`/export/combo`）は廃止した」。`web/src/pages` に Export 系のファイルは 0 件（`ls \| grep -i export`）。代わりの `web/src/features/combo-io/components/ExportDialog.tsx` は「ワイヤ値は常に "selected"」で、キャラ ID を入力する欄はない（`Input` はファイル名 `export-file-name` だけ） | — |
| L808 | `tag-management-page-not-i18n` | AI. `M24-02` | 失効・解消済み | `docs/progress/phase3/M24-07-completion-report.md` §3 にコミット `4599b28`「タグ管理画面を画面ごと i18n 化（7 コンポーネント・62 行・`useTranslation` 0/7 だった）」。HEAD では `web/src/features/tag/components/` の `TagManagementPage.tsx`、`TagListTable.tsx`、`TagFormDialog.tsx`、`TagDeleteConfirmDialog.tsx`、`TagColorPalette.tsx` がどれも `useTranslation` と `t(` を使っており、コメント以外の日本語直書きは 0 件 | — |
| L809 | `filter-value-labels-hardcoded-ja` | AI. `M24-02` | 失効・解消済み | M24-07 の「案 A」（完了報告 §3「状況・起き攻め・ソートのラベルを locale へ」`bd1f16b`）。`web/src/constants/combo-list.ts:226/236/243` に `POSITION_LABEL_KEYS` / `OPPONENT_STANCE_LABEL_KEYS` / `HIT_TYPE_LABEL_KEYS`、`web/src/constants/oki.ts:31` に `OKI_TECH_TYPE_LABEL_KEYS` がある。`web/src/features/combo/components/ComboListFilters.tsx` は選択肢でもピルでも `t(POSITION_LABEL_KEYS[...])` のように引いている（`:79,81,90,98,349,431`） | — |
| L810 | `character-selector-label-is-ja-fixed` | AI. `M24-02` | 失効・解消済み | M24-07 のコミット `4c9d76e`「キャラ選択のラベルと並べ替えをロケールへ（`character-selector-label-is-ja-fixed`）」。`web/src/lib/character-sort.ts` では `sortCharactersByLocale` が `characterDisplayName` をキーにして en なら `Intl.Collator("en")` で並べ、`characterDisplayName` は en で `nameEn` を返す。この 2 つを対で使っているのは `web/src/features/mycombo/components/CharacterSelector.tsx:8,67`。テストは `web/src/lib/character-sort.test.ts`（`describe("sortCharactersByLocale")`） | — |
| L823 | `val-c02-check-then-act-race-on-combo-create` | AJ. `M24-09c` | 失効・解消済み | `internal/infra/db/db.go:43-50` の `dsnTxLockParam` が「書き込みトランザクションを BEGIN IMMEDIATE で開始させる」（`_txlock=immediate`）。`internal/service/combo/service.go:358` は「この BeginTx は開始時点で write lock を取る」。テストは `internal/service/combo/val_c02_race_test.go` と `internal/service/setup/val_s04_race_test.go`。行内の記録は「2026-08-28 解消＝D-579」（UNIQUE 制約ではなく案 (b)） | — |
| L824 | `claude-md-e2e-isolation-claim-false-both-ways` | AJ. `M24-09c` | 失効・解消済み | E2E と dev の双方向の依存が切れている。`web/playwright.config.ts:148` の `TACPENDIUM_CONFIG_PATH: E2E_CONFIG_PATH_FROM_REPO_ROOT`（`web/e2e/.tmp/tacpendium-e2e.toml`）と、同ファイル `:58-63` のコメント。行内の残件 3 か所もすべて直っている。(1) `docs/design/testid-convention.md:62` が「ポート `47390`(backend)と `5273`(vite)」「`reuseExistingServer` は `false`」に書き換わっている（旧値は「失効した記述」として後段に残る）。(2) `.claude/commands/add_e2e_spec.md` に 47318 / 5173 は 0 件で、`:92` が「バックエンド :47390 / Vite :5273」。(3) `web/e2e/m12-06-presence-detection.spec.ts:17-18` が「使い捨てスタック…:47390 / Vite :5273」。行内の記録は `D-789` | — |
| L825 | `e2e-does-not-exercise-production-static-serving` | AJ. `M24-09c` | 生存 | `web/playwright.config.ts` の webServer は `pnpm build && pnpm exec vite preview --port ${E2E_VITE_PORT} --strictPort` のままで、Go の `internal/api/static` を通る E2E はない。Go の単体テスト `internal/api/static/handler_test.go` は SPA fallback とキャッシュヘッダを見ている（`TestClientRoute_FallsBackToIndex` / `TestAsset_ServedWithImmutableCacheAndMIME` ほか）が、405 と `Allow` は同ファイルを grep して 0 件。CORS 許可リストが実際に一致するかも E2E では見ていない。`docs/design/supp-001-detailed-design.md:813` にも「代償＝本番の配信経路が E2E で一度も検査されていない」とある | — |
| L826 | `e2e-ci-gate-remaining-two-conditions` | AJ. `M24-09c` | 生存 | 行が「残り」とした 2 条件はどちらも HEAD で未適用のまま。`web/playwright.config.ts:100-101` が `retries: 1,` / `reporter: "list",`（`dot` ではない）。`.github/workflows/pr-checks.yml:323-` のコメントは「E2E(Playwright)は本ワークフローには載せない」のまま（下の想定外の発見 1 を参照: 載せない理由のほうは M24-09d で書き換わっている） | — |
| L827 | `e2e-retry-absorption-normalized-in-acceptance-criteria` | AJ. `M24-09c` | 生存 | `web/playwright.config.ts:100` の `retries: 1,` は理由コメントを持たない（:99 は `workers: 1` 用、:101 は `reporter`）。制度化された 2 件もそのまま: `docs/instructions/phase3/M17-03-stage2-ui.md:182`「`m12-06` presence-detection の稀 flaky は retry 吸収」／`docs/instructions/phase3/reviews/M17-03-review-checklist.md:81` 同文 | — |
| L828 | `e2e-build-step-lives-only-in-playwright-config` | AJ. `M24-09c` | 生存 | `pnpm build` があるのは今も `web/playwright.config.ts:174` の webServer `command` だけ（注記は :169-173）。`Makefile:215-217` の `e2e:` は `cd web && pnpm e2e`。機械検査は無い: `grep -rn "pnpm build" scripts/*.sh .claude/hooks/*.sh` で e2e/playwright に関わるものは 0 件、`grep -rln webServer scripts/ .claude/hooks` も 0 件 | — |
| L829 | `getbyrole-name-is-substring-match-by-default` | AJ. `M24-09c` | 部分 | 【記録された部分】教訓は別の場所に入っている: `docs/handover/retrospective-digest.md:309`（E-285「`getByRole` の `name` は既定で部分一致」）、`docs/instructions/M24-05-setup-navigation-and-link-ui.md:297`、`CHANGE-137-notification.md:152`。【残る部分】行が名指しした 2 か所には無い: `.claude/commands/add_e2e_spec.md` と `docs/design/testid-convention.md` を `部分一致\|exact: true\|substring` で grep して 0 件 | — |
| L830 | `e2e-measurement-env-not-representative` | AJ. `M24-09c` | 生存 | 行の中身は「playbook へ昇格するか判定する」という教訓。`docs/handover/design-instruction-playbook.md` と `retrospective-digest.md` を `worker 数\|コア数\|D-551` で grep して 0 件で、昇格していない。`docs/handover/phase3/m24-close-report.md` にもスラッグは無い | — |
| L842 | `setup-recipe-display-not-through-shared-component` | AK. `M24-03` | 失効・解消済み | (a) セットプレイ側の本文 5 か所が `RecipeText` を通っている: `features/setup/components/SetupAccordionItem.tsx:131`・`SetupCandidateList.tsx:69`・`features/combo/components/SetupTreeRow.tsx:45`・`SetupSelectorModal.tsx:81`・`SetupRegistrationSection.tsx:97`（いずれも「★M24-05 §4.2」注記つき）。(b) は行自身が対象外と記載している。(c) は別行 L971 `setup-unsaved-steps-cannot-use-recipetext` へ切り出し済み（行の本文にある綴り `csetup-…` は誤記で、実在の行は `setup-…`） | — |
| L843 | `combo-detail-back-link-is-hardcoded` | AK. `M24-03` | 失効・解消済み | `web/src/pages/ComboDetailPage.tsx:46-` の注記は「★★M27-03(combo-detail-back-link-is-hardcoded)… 着手前は `<Link to="/combos">` のハードコード」。今は `handleBack` が `history.state.idx > 0` のとき `leaveBack()` を呼び、`<Link to="/combos">` は履歴が無いときの逃げ先としてだけ使う（:137-139）。E2E は `web/e2e/m27-03-list-and-detail.spec.ts`、完了報告は `docs/progress/phase4/M27-03-completion-report.md` | — |
| L845 | `preset-switcher-uncontrolled-to-controlled-warning` | AK. `M24-03` | 生存 | 構造が当時のまま残っている: `ComboDetailRecipe.tsx` は `useState<number \| undefined>(undefined)` から始まり、`PresetSwitcher.tsx` は `value={selectedId != null ? String(selectedId) : undefined}`。実測では `pnpm exec vitest run src/pages/ComboDetailPage.test.tsx …` の出力に「Select is changing from uncontrolled to controlled」が複数回出る（テストは 2 files passed） | — |
| L846 | `oki-no-gauge-label-hardcoded-ja` | AK. `M24-03` | 部分 | 【解消】直書きは無くなり、locale キーが源泉になった: `web/src/constants/oki.ts:38` `OKI_NO_GAUGE_LABEL_KEY = "oki.noGauge"`。`locales/en.json:975` `"noGauge": "No gauge"`。`okiTechAndGaugeLabel(o, translate)` が i18n を通す面（詳細・比較）で `t` を受け取る（M24-07 注記）。【残る】`OKI_NO_GAUGE_LABEL = jaLabel(...)`（:54）と既定の `translate = jaLabel` は、i18n を通らない面（エディタと PDF・画像出力）では今も日本語で固定（oki.ts:41 の注記「i18n を通らない画面…向けの日本語の写し」） | — |
| L856 | `setup-val-s04-check-then-act-race` | AL. `M24-11` | 失効・解消済み | `internal/service/setup/service.go` の `CreateSetup` は :241 で `BeginTx` してから :252 で `ValidateSetupCreate(..., s.txScopedValidDeps(ctx, tx))` を呼ぶ。`UpdateSetup` も :477 の `BeginTx` の後、:500 で同じ形。`CreateSetupInTx` も :327 で tx を読みに使う。`deps_adapter.go` の `SetupDuplicateAdapter.FindDuplicateInCombo` は `FindDuplicateInComboTx` を呼ぶ。テストは `val_s04_race_test.go` の `TestService_CreateSetup_VAL_S04_ConcurrentDoesNotDoubleLink` と `TestService_CreateSetupInTx_VAL_S04_SeesUncommittedSiblings`。行の記録は D-593 | — |
| L869 | `opponent-stance-vocabulary-split` | AM. `M24-04` | 失効・解消済み | `web/src/features/combo/labels.ts:10-11`「★★M24-08 で normal / counter も『通常 / カウンター』へ寄せて決着した…⇒ 3 値の割れはすべて解消した」。`HIT_TYPE_LABEL_JA` は `normal: "通常", counter: "カウンター"` で、`locales/ja.json` の `hitType` と一致する。`constants/label-keys.test.ts` が `HIT_TYPE_LABEL_JA` / `OPPONENT_STANCE_LABEL_JA` と ja.json の一致を検査している。関連行 `combo-labels-normal-counter-split`（backlog L1030）は取消線つきで「`D-620` で一本化」。マップが 2 本あること自体は残るが、labels.ts:21 は「統合そのものは横断リファクタであり…行わない」と記載 | — |
| L888 | `virtual-controller-key-layout-not-like-real-pad` | AN. `M24-12` | 失効・解消済み | `web/src/features/combo/components/VirtualController/HitBoxLayout.tsx:101-111` の注記は「★★M30-02(SM-149): 移動(方向パッド)と技(攻撃ボタン)を**横並び**にする」で、実装は `flex flex-col gap-3 sm:flex-row sm:items-start`（狭い画面では縦に折り返す）。完了報告は `docs/progress/phase4/M30-02-completion-report.md`（SM-149 を含む） | — |
| L889 | `draft-allows-zero-step-recipe` | AN. `M24-12` | 失効・解消済み | `internal/service/validation/combo.go:131`「VAL-C09: ★★スキップしない(M24-13 / CHANGE-139)。仮登録でもレシピのステップ…」。テストは `internal/service/combo/service_test.go:280` `TestService_Create_Draft_RejectsEmptyRecipe` と `validation/combo_test.go:358` `TestC09_DraftSingleStepWithoutMoveID_OK`（VAL-D02 の許容が保たれていることを確認）。記録は D-593 | — |
| L890 | `gauge-value-non-canonical-notation-round-trip` | AN. `M24-12` | 失効・解消済み | 行が閉じる条件としていた実査 §3.3-14 は済んでいる: `docs/progress/phase3/M24-12-completion-report.md:552`「§3.3-14（非正準表記）が実査され、CSV 往復が `VAL-I05` に落ちない…満たす」、:590「構造上落ちない」。HEAD のコードも同じ構造: `internal/service/comboio/csvcore/parse.go:63`（import 側の正準形判定）と :98（export 側）がどちらも `strconv.FormatFloat(n,'f',-1,64)`。FE は `ComboEditor.tsx:379-383` の `parseOptFloat()` で数値へ変換してから送る | — |
| L893 | `custom-states-flag-label-readability` | AN. `M24-12` | 部分 | 【閉じた部分】`M24-12-completion-report.md:593` は「実在は 9 状態中 `type=flag` が 4 件…★4 件とも『はい / いいえ』で読める。読めないものは無い」（denjin_charge / limit_decoupler / solid_puncher / feng_shui_engine）。ラベルは HEAD でも `ComboEditorBasicFields.tsx:221-222` の `はい` / `いいえ`。【未確認の部分】HEAD の `migrations/000003_data_seed_characters.up.sql` にある `type":"flag"` は 14 件で、M24-12 以後に 10 件増えている（psycho_mine_is_set サイコマイン付与 / ysaar イウサール発動中 / the_devils_song 絶唱魔身 / lovushka ラヴーシュカ発動中 / poisoned 毒状態 / lightning_beast / blanka_chan_bomb_is_set / sumo_spirit 肩屋入り / bayani_mode / nakatagong_lakas）。この 10 件を「はい / いいえ」で読めるか確かめた記録は、docs/progress・board・change-notes を `はい / いいえ` で grep しても見つからない | — |
| L906 | `editor-shortcuts-warn-at-keyboard-binding` | AO. `M24-12` | 生存 | `web/src/features/keyboard/components/KeyboardBindingDialog.tsx` と `features/keyboard/excludedKeys.ts` に、登録時の警告（第 3 の状態）は無い。`warn\|警告\|衝突\|ショートカット\|Digit\|Arrow\|Numpad` で grep して、Dialog 側は :121 の衝突検出コメントだけ、excludedKeys.ts は表示名マップ（:168-186）だけ。エディタ側のショートカットは残っている（`features/combo/useFieldSequence.ts:194` ArrowUp/ArrowDown）。`DES-005` `05-screen-design.md:1111` は同じ仕様を記載している | — |
| L908 | `tag-field-keyboard-unreachable` | AO. `M24-12` | 失効・解消済み | `web/src/hooks/useListboxKeyNav.ts` が存在し、`components/SearchableSelect.tsx` と `features/tag/components/TagSelector.tsx` の両方が import している。完了報告は `docs/progress/phase4/M27-02a-completion-report.md`。行の記録は D-694 | — |
| L912 | `oki-legend-lacks-post-combo-annotation` | AO. `M24-12` | 生存 | `web/src/features/combo/components/ComboEditorBasicFields.tsx:1201` が `legend="起き攻め"` のまま。`grep -rn "コンボ後情報" web/src`（ts/tsx/json）は 0 件。設計書側は `docs/design/05-screen-design.md:972,1027` が「起き攻め（コンボ後情報）」 | — |
| L937 | `editor-validation-errors-unreachable-from-ui` | AQ. `M24-13` | 失効・前提消滅 | 前提「画面から到達できる検証エラーが 1 件も無い」は HEAD では成り立たない。`web/src/features/combo/schema.ts`（唯一の `z.object` ファイル）に `setups` が無く、同梱 `setups[*]` の検証は BE にしか無い（`editorTabs.ts:50`「FE zod は setups を検証しない」）。`docs/design/06-validation.md:216`「【2026-09-03・CHANGE-152・M27-02a】`setups[*]` の検証エラーは、UI から到達できる唯一の系統である」、:222 に一般形も明文化済み | — |
| L938 | `editor-tab-badge-misroutes-setups-errors` | AQ. `M24-13` | 失効・解消済み | `web/src/features/combo/editorTabs.ts` の `RECIPE_TAB_FIELD_PREFIXES = ["steps[","steps.","setups[","setups."]` と `tabOfIssueField()`（M27-02a 注記つき）。テストは `editorTabs.test.ts:50-57`（`setups[0].steps` / `setups[12].name` 等）。記録は D-694 | — |
| L943 | `combo-put-error-message-empty` | AQ. `M24-13` | 失効・解消済み | `internal/model/api_error.go:67` `MessageValidationFailed = "バリデーションエラーがあります"`、:81 `NewValidationFailedError`。`internal/api/combo/handler.go` は `Create`(:68)・`UpdateMetadata`(:445)・`UpdateWithKeyChange`(:490) のすべてでこれを返す。`internal/api/move/handler.go` の 500 は `NewAPIError("internal_error", "サーバーエラーが発生しました")`。テストは `handler_test.go` `TestHandler_ValidationFailed_MessageIsUniformAcrossVerbs`（:1903-1906 で空でないことを検査） | — |
| L956 | `e2e-specs-not-type-checked` | AR. プロセス改善 | 生存 | `web/tsconfig.json:27` `"include": ["src", "vite.config.ts"]` のまま。`package.json` は `"build": "tsc -b && vite build"` / `"lint": "tsc --noEmit"` で、e2e を含まない。`web/e2e/tsconfig.json` は存在する（2026-09-13 のマージ 5205d01 で確認）が、`Makefile` / `.github/workflows/*.yml` / `package.json` / `scripts/` / `.claude/hooks/` を `e2e/tsconfig\|-p e2e` で grep して呼び出しは 0 件。`web/CLAUDE.md:103` にも「`web/e2e/` の spec と `playwright.config.ts` はどの経路でも型検査されない」とある | — |
| L968 | `setup-link-by-ka-search` | AS. `M24-05` | 生存 | エディタ側の紐付けは今も `SetupSelectorModal`（`SetupRegistrationSection.tsx:12` で import）。候補は `useSetupCandidatesByKnockdown(characterId, knockdownAdvantage)` で、引数はキャラ ID と KA の 2 つだけ。`comboId` の除外パラメータも、KA を入力して検索する UI も無い（`features/setup/hooks/useSetupCandidatesByKnockdown.ts` 全文を確認） | — |
| L969 | `setup-validate-comment-contradicts-caller` | AS. `M24-05` | 生存 | `internal/service/setup/validate.go:148-149` のコメントは「VAL-S06…レシピ未変更でも実行する」。一方 `service.go:488` `if input.Steps != nil {` の内側（:500）でしか `ValidateSetupUpdate` を呼ばない。`internal/` 配下で `VAL-S06` を別に強制している場所は CSV 取込（`comboio/csvcore/validate.go:507`）だけ | — |
| L970 | `setup-trash-restore-bypasses-leave-guard` | AS. `M24-05` | 生存 | `web/src/pages/SetupEditorPage.tsx:366` `handleTrashRestore` の `onSuccess` は :389 で素の `navigate(`/combos/${comboId}`)`（:44 `useNavigate()`）を使う。同じファイルにある `leaveTo` / `leaveBack` / `leaveAfterSaveTo`（:151-168）は通っていない | — |
| L971 | `setup-unsaved-steps-cannot-use-recipetext` | AS | 生存 | 恒久制約としての記録で、HEAD でもそのまま成り立つ。`web/src/features/combo/components/SetupInputRow.tsx` の L77 付近は `RecipeText` ではなく `recipeLine`（steps から組んだ文字列）と `RECIPE_EMPTY_LABEL` を出している。`web/src/features/setplay/components/SetplaySuggestionSection.tsx` の L453 は `suggestion.steps` から文字列を組む（`RecipeText` の import は無い）。`web/src/features/setup/components/SetupRecipeEditor.tsx` も `RecipeText` を使っていない | — |
| L972 | `empty-recipe-label-four-variants` | AS | 失効・解消済み | `web/src/features/combo/recipeDisplay.ts` のコメント「M24-07: 直書きで残っていた `(レシピ未入力)` 2 か所…を本定数へ寄せた」と「M29-01: …この 2 群の区別はそのままに、群の中の割れだけを直した」。空レシピの語は `RECIPE_EMPTY_LABEL_KEY="comboCommon.recipeEmpty"`（「（レシピなし）」）に 1 本化されている。空ステップの語は `RECIPE_STEPS_EMPTY_KEY="comboCommon.recipeStepsEmpty"` で、`SetupRecipeEditor.tsx` の L378 `setup-recipe-steps-empty` がこれを使う。`web/src` 全体を grep すると「(レシピ未入力)」と「ステップがありません」の直書きは 0 件（コメントを除く）。`t("trash.setup.unnamed")`＝「(名称未設定)」は `TrashBulkActions.tsx` の L91 に残るが、これは名前のフォールバックとして使われている | — |
| L973 | `copy-idiom-three-ways` | AS | 生存 | コンボは `ComboTableRow.tsx` L320 と `ComboDetailPage.tsx` L153 で `/combos/new?copyFrom=`、セットプレイは `SetupEditorPage.tsx` L60 で `searchParams.get("copyFrom")`、プリセットは `PresetListPage.tsx` L134 で `<PresetCopyDialog>` を使う。3 通りのうちダイアログ方式がまだ残っている | — |
| L974 | `recipe-view-toggle-vocabulary` | AS | 失効・解消済み | `web/src/locales/ja.json` の L1208 `comboCommon.recipeView.label`=「レシピを縦に表示」、hint=「レシピを 1 行にまとめる表示と、ステップごとに改行した縦表示で切り替えます…」。`docs/change-notes/phase3/change-report-147.md` L51 に「軸＝『1 行にまとめる ／ ステップごとに改行した縦表示』。ラベル＝『レシピを縦に表示』」とあり、`docs/design/05-screen-design.md` L418 に「CHANGE-147・M24-07 で軸を決め直した」と反映されている。コンボ詳細の `compactClassName="whitespace-pre-wrap break-words"`（`ComboDetailRecipe.tsx` L90）は残っているが、新しい軸とは食い違わない | — |
| L975 | `setup-editor-page-hardcoded-ja` | AS | 失効・解消済み | `web/src/pages/SetupEditorPage.tsx` には `t("` が 18 か所あり、かな・漢字を含む行（コメント以外）は 0 件（スクリプトで走査した）。`SetupCandidateList.tsx` は L40/46/52/61/81 で `t("setup.candidate.linkToThisCombo")` や `stepCount`、`fallbackName` を使う。`SetupAccordionItem.tsx` は L123 で `t("setup.item.recipeHeading")` を使う。3 ファイルとも、かな・漢字を含むのはコメント行だけ。M24-07 の指示書 L202 に「画面ごと i18n 化する」とある | — |
| L976 | `adopt-name-format-is-a-locale-string` | AS | 生存 | 注意事項として書かれた前提が HEAD でも成り立つ。`SetplaySuggestionSection.tsx` L461 は `t("setplay.adoptNameFormat", vars)`。書式は `ja.json` L855 が「{{move}} 持続{{n}}F目重ね」、`en.json` L855 が「{{move}} meaty on active frame {{n}}」。`web/src/features/setplay/adoptName.test.ts` の `describe("setplay.adoptNameFormat(規則の正本)")` が両ロケールの値を固定している | — |
| L977 | `setup-accordion-recipe-now-numbered-vertical` | AS | 生存 | 表示の変化を記録した行で、HEAD でも同じ状態。`web/src/features/setup/components/SetupAccordionItem.tsx` の L131-135 は `<RecipeText recipe={setup.defaultRecipe} fullView …/>`（`fullView` は固定 true）で、L125 のコメントは「fullView は固定 true である——DES-005 §5.6 項目10…」 | — |
| L992 | `zip-entry-name-constants-duplicated` | AT | 生存 | `internal/service/comboio/types.go` L12-13 に `comboCSVName = "combos.csv"` と `setupCSVName = "setups.csv"`、`internal/api/comboio/handler.go` L43-44 に `comboEntryName = "combos.csv"` と `setupEntryName = "setups.csv"` があり、定義が別々に 2 系統ある | — |
| L993 | `import-export-terminology-candidates` | AT | 部分 | 解消済みの部分（インポート/取込の二本立て）: `web/src/components/Header.tsx` L31 のコメント「M24-07(SM-110): 『インポート』→『取込』へ統一(開発者判断 2026-08-30)」。`web/src/locales/retired-words.test.ts` の `RETIRED` に `word: "インポート", useInstead: "取込"` がある。`ja.json` の「インポート」は 0 件。残っている部分: `docs/progress/phase3/M24-07-completion-report.md` L225 に「`SM-110` の残り 19 語 \| 変えていない」とある | — |
| L994 | `co023-g15-not-fully-closed` | AT | 部分 | (a) は残っている。`web/src/pages/ComboImportPage.tsx` L82・L98 は依然として `setTimeout` と cleanup による StrictMode 対策で、router 層へのリファクタはしていない。(b) は解消している。`web/src/pages/IntakeHelperPage.tsx` L467-479 に `<optgroup label={`候補(${step.candidates.length} 件)`}>` を「すべての技」より前に置く実装があり、コメントは「★候補を独立したグループで先頭に置く(M20-07)。旧実装は…このグループは常に空だった」 | — |
| L995 | `window-confirm-in-gamepad-calibration` | AT | 生存 | `web/src/features/gamepad/components/GamepadCalibrationDialog.tsx` L348 に `if (!window.confirm("この機体の設定を初期化しますか？"))` がある。`web/src` 全体の本番コードで `window.confirm` を使っているのはこの 1 か所だけ | — |
| L997 | `go-test-wall-floor-is-migration-package` | AT | 確認不能 | （統合者が調査エージェントの `失効・前提消滅` から倒した）本環境で `go test -count=1 ./...` を 1 回実測すると `cmd/tacpendium` 50.1s・`internal/api/auth` 34.7s・`internal/infra/migration` 29.0s で、migration が最遅ではなかった。migration のトップレベルテストは 79 本（行の記載は 100 本）。★計測は 1 回・行の起票時と別環境であり、前提が消えたとまでは言えない。 「wall 時間の下限を決めているのは `internal/infra/migration`」という前提が HEAD の実測では成り立たない。本環境で `go test -count=1 ./...` を実行した結果、パッケージ別の時間は `cmd/tacpendium` 50.1s、`internal/api/auth` 34.7s、`internal/infra/migration` 29.0s、`internal/service/auth` 22.3s で、migration パッケージは最遅ではなかった。同パッケージのトップレベル `func Test` は 79 本（行が書いた 100 本ではない）で、`dbtest.Setup` を使うのは 3 ファイル。M33 でマイグレが 000001〜000009 に畳まれたことで構成が変わっている。ただし計測環境は元の計測と違う | 開発者の devContainer（行の起票時と同じ環境）で `go test -count=1 -json ./...` のパッケージ別壁時計を複数回採ること（宛先＝開発者） |
| L1013 | `trash-scoped-to-single-character` | AU | 失効・解消済み | `web/src` を grep すると `DEFAULT_CHARACTER_ID` は 0 件。`web/src/pages/TrashPage.tsx` L5 で `CharacterSelector` を import し、L30 に `characterId = pickedCharacterId ?? resolvedCharacterId`。この値を L41 の `useTrashCombos(characterId)` と L49 の `useTrashSetups(characterId)` の両方に渡しているので、セットプレイ側も対応している。テストは `web/src/pages/TrashPage.character.test.tsx` | — |
| L1014 | `seed-wave-per-wave-work-inventory` | AU | 失効・解消済み | 残キャラの件は行の中で `D-899` が「残キャラは 0」として解消している。工程の全数は `docs/progress/phase4/M14-RESEARCH-03-report.md`（調査日 2026-09-01）§0 #8 に「設計卓が数えた『5 種類』は、実測では最低 13 段」とあり、数え終わっている。手順の置き場である `character_data/seed-progress.md` L81 には「手順に含まれていないもの（2026-09-02・M14-03f で補記）」として #5〜#11 の節がある。ただし行の状態欄（2026-09-19）は「工程の棚卸しは未着手」と書いており、上の記録と食い違う（想定外の発見を参照） | — |
| L1015 | `ground-dash-label-split-two-ways` | AU | 失効・解消済み | `migrations/000008_data_seed_preset_aliases.up.sql` L11-12 は `(10,1,45,'後方ステップ',…)` と `(11,1,44,'前方ステップ',…)` で、「前方ステップ」は 36 件ある。`migrations/` と `web/src` を「前ダッシュ\|後ろダッシュ」で grep すると 0 件。FE の `ja.json` L508/512 は「前方ステップ／後方ステップ」 | — |
| L1016 | `step-word-used-in-two-senses` | AU | 生存 | 技名は `ja.json` L508 の「前方ステップ」、レシピの 1 工程の単位語も「ステップ」のままで、`ja.json` L697「ステップ {{current}} / {{total}}」、L1193/1197「{{stepCount}} ステップ」、L1216「まだステップがありません…」、`SetupRecipeEditor.tsx` L300「ステップ追加」がある。`ja.json` の「コンボステップ」は 0 件 | — |
| L1027 | `combo-step-unit-word-deferred` | AW | 生存 | L1016 と同じ根拠。単位語は「ステップ」のまま（`ja.json` の `setup.candidate.stepCount` / `setup.item.stepCount`=「{{stepCount}} ステップ」）、技名は「前方ステップ」（`ja.json` L508）。「コンボステップ」は 0 件で、単位語を変えた記録も見つからない | — |
| L1028 | `english-locale-incomplete-shipped` | AW | 部分 | 実機で確認された 2 面は解消している。`/setups/:id` は `SetupEditorPage.tsx`（L975 の行を参照）。`CharacterSelector.tsx` は L55 `useTranslation()` と L67/71 の `sortCharactersByLocale(…, i18n.language)` / `characterDisplayName(char, i18n.language)` で i18n 化されている。英語 UI 全体には直書きの日本語が残っている。例は `web/src/pages/PresetEditPage.tsx`（L128「プリセットを保存しました」、L164「プリセット編集」など。`t("` は 0 件）、`SetupRecipeEditor.tsx`（コメント以外の和文 27 行。L300「ステップ追加」）、`SetupInputRow.tsx`（L60「セットプレイ」、L67「削除」、L85「名前」、L98「セットプレイ名は必須です」） | — |
| L1029 | `gofmt-not-in-pr-checks` | AW | 失効・解消済み | `.github/workflows/pr-checks.yml` L103 に `- name: gofmt`、L105 に `UNFORMATTED="$(gofmt -l .)"`、L94 に「出所: followup `gofmt-not-in-pr-checks` / M24-08 第 2 部 D」。本環境で `gofmt -l cmd internal` を実行すると出力は空。`internal/infra/migration/migrate_m2402_test.go` はもう存在しない | — |
| L1030 | `combo-labels-normal-counter-split` | AW | 失効・解消済み | `web/src/features/combo/labels.ts` L132-133 が `normal: "通常"` と `counter: "カウンター"`、L10 のコメントは「M24-08 で normal / counter も『通常 / カウンター』へ寄せて決着した」。`web/src` の本番コードと `ja.json` を「通常ヒット\|カウンターヒット」で grep すると 0 件 | — |
| L1046 | `trash-bulk-permanent-delete-reason-hidden` | AX | 部分 | 理由と参照元コンボは解消している。`web/src/features/combo/components/TrashBulkActions.tsx` L353 の `reason: t("trash.setup.inUse")` と、L274 の `t("trash.bulk.blockingCombos", …)` による参照元の列挙がある。紐付け解除の導線は残っている。同ファイル L259 のコメントは「★解除ボタンまでは作らない(段 3)。理由を読んで行の『完全削除』へ移り、そこで解除する」 | — |
| L1049 | `preset-edit-page-hardcoded-ja` | AX | 生存 | `web/src/pages/PresetEditPage.tsx` の `t("` は 0 件。L128「プリセットを保存しました」、L131「プリセットの保存に失敗しました」、L140「読み込み中...」、L150「プリセットが見つかりません。」、L164「プリセット編集」、L166「一覧へ戻る」、L175「組み込みプリセットは編集できません…」が直書きされている | — |
| L1155 | `opponent-state-picker-faster-than-dropdown` | BC | 部分 | 編集画面は解消している。`web/src/features/combo/components/ComboEditorBasicFields.tsx` L778-786 では「相手の状態」が `<OptionButtonGroup mode="single" … testIdPrefix="combo-editor-opponent-stance">`（ボタン群）になっている。一覧のフィルタは残っている。`web/src/features/combo/components/ComboListFilters.tsx` L416-428 の「相手の状態フィルタ」は依然として `<select>`。行内の `D-651` も「残りは観点として持ち越す」としている | — |
| L1183 | `migration-header-contradicts-current-ops` | BJ | 部分 | 実例として挙がった 000052 のヘッダは消えている。M33-02 でマイグレが 000001〜000009 に畳まれ、`migrations/` を「CSV には転記しない」で grep すると 0 件。一般形は残っている。「マイグレのヘッダは当時の記録であって現行運用ではない」という記述は `docs/design/supp-001-detailed-design.md` を「当時の記録\|現行運用ではない\|ヘッダ」で grep しても見つからない。§5.5.3.1 は「マイグレのヘッダに実測値を書かない」（件数・行数だけを対象）で、運用の食い違いは扱っていない | — |
| L1184 | `no-character-without-moves-for-e2e` | BJ | 部分 | spec 側はシナリオを畳んで置き換えてある（行の選択肢 (a) に相当）。`web/e2e/m17-03-stage2-input.spec.ts` L79-96 に「本テストは 2026-09-02(M14-03f・第四波 seed)で書き換えた…前提そのものが無くなった」とあり、`m17-04-intake-helper.spec.ts` L70-92 は「画面側の E2E 被覆は失われた」と明記したうえで、c_viper の照合と `getByText("技データ未投入")` が 0 件であることを主張する。技データの無いキャラ向けの UI 分岐は残っていて、`web/src/pages/IntakeHelperPage.tsx` L376「このキャラは技データ未投入(またはキャラ不明)です」を検証する E2E は無い。Go 側は `internal/api/intake/handler_test.go` の `TestResolve_MovelessCharacter_AllUnresolved` がこの分岐を検査している。(a)/(b) のどちらを採るかを決めた記録は docs に見つからない | — |
| L1188 | `migration-version-literals-in-tests` | BJ (`M14-03f`) | 失効・解消済み | 恒久の規約は `docs/design/supp-001-detailed-design.md` §2.7 の 399〜403 行にある（「★★恒久の規約: 欠番を作るときは、版数リテラルを名指しする全テストを洗ってから消すこと。」）。HEAD の `internal/infra/migration/` にある非スキップのテストは版数を直書きしていない。`grep -rn "Migrate(" internal/infra/migration/*.go` のヒットは `canary_setplay_projection_test.go:82` の `m.Migrate(uint(n))` 1 件だけで、これは環境変数 `CANARY_SETPLAY_VERSION` を読む（`CANARY_SETPLAY_OUT` が無ければスキップ）。`TestRun_MovesFrameColumnsDownRollback` は存在しない（grep 0 件）。`migrate_m1403f_test.go` 冒頭のコメントには「M33-02 が旧 111 本を新系列 9 本へ潰したため、その区間は存在しない。⇒ 区間の主張は消し、HEAD で成り立つ主張だけを残してある」とある。`migrate_head_test.go:52` は旧 down 往復テスト 48 本の廃止を記録している | — |
| L1190 | `wall-jump-through-has-no-rationale` | BJ (`M14-03f`) | 生存 | `grep -rn "wall_jump" docs/design/` は 0 件で、設計書のどこにも理由の記述が無い。一方、データは `through` のまま残っている。`migrations/000004_data_seed_moves.up.sql:1227`（id 1380, char 18, `'wall_jump'` … `'through'`）と `:2322`（id 2465, char 28, `'wall_jump'` … `'through'`）。後続の記録は `docs/change-notes/phase4/CHANGE-154-notification.md:89` が本 followup を参照しているだけで、解消の記録は無い | — |
| L1196 | `aki-nightshade-chaser-notes-error` | BJ (`M14-03f`) | 生存 | 自己参照が残っている。`character_data/aki.csv:31` の `aki,nightshade_chaser,…,紫煙追から派生、派生部分のみ当たったフレームとダメージを記載,…`、`migrations/000004_data_seed_moves.up.sql:1821`（id 1970 `nightshade_chaser` の `{"notes_tool":"紫煙追から派生…`）。参考として、派生表 `migrations/000006_data_seed_move_derivations.up.sql:152` は `(1970, 1968)`＝親 `nightshade_pulse`（id 1968）を持っており、notes_tool の文言とは食い違っている。是正の記録は board `D-725` 以外に見つからない | — |
| L1200 | `od-variant-active-without-od` | BJ (`M14-03f`) | 失効・解消済み | `docs/progress/phase4/M30-02-completion-report.md` §2.5 の調査結果に「修飾フラグ側…★★常に実在していた」とあり、同 :412「射程を広げて是正済み」。設計伝達 `docs/handover/design-reports/phase4/20260909-m30-02-design-exceptions.md` §4-4 は「`od-variant-active-without-od` → **解消**」、board `D-799` は M30-02 を受理している。HEAD の実装は `web/src/features/combo/inputResolution.ts` の `isOdVariantApplicable`（OD 必殺技のときだけ true）と、`web/src/features/combo/components/ModifierOdVariantFields.tsx:47,59,82`（`disabled={!applicable && !checked}`）。テストは `web/src/features/combo/inputResolution.test.ts:384` の `describe("★isOdVariantApplicable(SD-020 の活性条件・M30-02)")` | — |
| L1201 | `virtual-controller-child-window` | BJ (`M14-03f`) | 生存 | 子ウィンドウ化は実装されていない。`grep -rn "window\.open(\|子ウィンドウ" web/src` のヒットは `AddComboToCompareModal.tsx:39` のコメント（別件の比喩）だけ。`docs/instructions/M32-overview.md` に `SM-081` と「子ウィンドウ」は 0 件。`SM-081` を含む文書は M30 系の指示書、phase3→4 の handover、RESEARCH 報告、kickoff kit だけで、実装の記録は無い | — |
| L1212 | `sd-020-od-variants-two-surfaces` | BI (`M27-02b`) | 失効・解消済み | 2 面とも是正済み。(1) 仮想コントローラ側は `web/src/features/combo/components/VirtualController/SpecialMovePanel.tsx:111`（`odVariantsOpen` の既定値 `false`＝既定で非表示）と `:301` の `odId != null &&`（OD 本体があるときだけ出す）。(2) 修飾フラグ側は `ModifierOdVariantFields.tsx` の `isOdVariantApplicable`。完了報告 `M30-02-completion-report.md:412` に「`sd-020-od-variants-two-surfaces`（★2 面とも直した）」とあり、board `D-799` が受理している。行の後半「在るキャラだけ出す」は条件付きの案（「採るなら」）で、採用されていない（採られたのは既定非表示＋OD 本体の有無による活性）。`inputResolution.ts:513` の `OD_VARIANT_ORDER` は依然ハードコードのまま | — |
| L1217 | `code-facts-missing-field-requirement` | BI (`M27-02b`) | 失効・解消済み | `docs/handover/code-facts.md:52` に `\| FieldRequirementBadge \| web/src/components/FieldRequirementBadge.tsx \| FieldRequirementBadgeProps \| requirement: FieldRequirement; …` が載っている。`web/src/constants/field-requirement.ts` は載っていないが、code-facts の節構成（§1 Props／§2 フック・queryKey／§3 ルート／…）に constants 一般を載せる節は無い。`grep -n "constants/" docs/handover/code-facts.md` は 0 件 | — |
| L1229 | `home-to-combos-forward-navigation-after-back` | BG (`M27-02a`) | 確認不能 | 静的には次のとおり。`web/src/pages/HomePage.tsx` の `navigate` / `useEffect` は 0 件（行の記述どおり）。`web/src/features/navigation-guard/NavigationGuardProvider.tsx` は番人エントリの `pushState`（:191）、`history.go(-1/-2)`（:156,:235,:289）、`navigate(target.to, …)`（:300-304）を今も持つ。この row 以外の是正の記録（board・完了報告）は見つからない。`framenavigated` を含む文書は `M27-02a-completion-report.md` だけ | 実ブラウザ（Playwright）で「エディタ → 戻る → `/`」の `framenavigated` 列を HEAD で再計測する必要がある（製造 E2E で可能。挙動確認は開発者の実機でも可） |
| L1231 | `moves-fetch-swallows-error-message` | BG (`M27-02a`) | 生存 | `web/src/lib/api-client.ts` の `fetchJSON` は今も `throw new Error(\`HTTP ${res.status}: ${body}\`)` で、`error.message` を読まずに本文を詰めている。`web/src/features/moves/api.ts` の `useMovesByCharacter` は `fetchJSON` を使っている。是正の記録は無い（`CHANGE-152` :112 も「見せ方は変わっていない」と記している） | — |
| L1232 | `editor-tab-routing-is-allowlist` | BG (`M27-02a`) | 生存 | `web/src/features/combo/editorTabs.ts:64-73` の `tabOfIssueField` は `RECIPE_TAB_FIELDS` / `RECIPE_TAB_FIELD_PREFIXES` に一致しない field を `return "basic"` へ落とす構造のまま。`docs/design/05-screen-design.md:1074` も「★★`tabOfIssueField` は許可リストである。⇒ 集合に無い入れ子 field は黙って基本情報へ落ちる…床は作っていない」と明記している | — |
| L1233 | `editor-character-field-outside-field-sequence` | BG (`M27-02a`) | 生存 | 非対称の構造は残っている。順送りの根は `ComboEditorBasicFields.tsx:541`（`useFieldSequence`）と `:565`（`ref={rootRef}`）、キャラ欄は `ComboEditor.tsx:972`（`<ComboEditorCharacterField …>`）で、根の外にある。これは board `D-779`（2026-09-08）の開発者裁定「対象外（現状維持）」どおりで、直さないと決めた状態が続いていることになる | — |
| L1234 | `combo-editor-val-c02-literal-scattered` | BG (`M27-02a`) | 生存 | 生リテラル `"VAL-C02"` は残っており、行の記述時より増えている。`web/src/features/combo/components/ComboEditor.tsx:844`（`i.code === "VAL-C02"`）、`web/src/features/combo/errors.ts:5`（`const CODE_DUPLICATE = "VAL-C02"`）、`web/src/pages/ComboImportPage.tsx:366,376`（`w.includes("VAL-C02")`）。`web/src/constants/api-error.ts` に `VAL-C02` は無い（`grep -rn 'VAL_C02\|"VAL-C02"' web/src` が非テストで上記 4 件） | — |
| L1248 | `opponent-size-legacy-medium-on-import` | BH (`M27-01`) | 生存 | 取込時の `medium` → `standard` 正規化は無い。`internal/service/comboio/csvcore/validate.go:122` は `c.OpponentSize = cfg.enumField(…, cfg.sizes)`（未知値は既定で WARNING）。`csvcore/rules.go:79-81` の `DefaultOpponentSizes = {"small","standard","large"}`。`grep -rn "standard" internal/service/comboio/` はコメントと許可リストだけで、正規化コードは 0 件。`EnumStrict` を本番で設定している箇所も無い。`docs/design/06-validation.md:383` にも「対処案は…正規化する…実施していない」とある | — |
| L1251 | `tag-personal-scope-not-communicated-on-share` | BH (`M27-01`) | 部分 | 解消側: `M32` の操作説明書 `docs/usermanual/tacpendium-readme.html:237` の「選んだ人によって変わるのはタグとプリセットだけです」と `:411` の「タグは利用者ごとに分かれるため」で、タグの個人スコープは説明された。残存側: 共有を有効にする面では伝えていない。`docs/usermanual/dist-readme.txt:104-127`（LAN 共有モードの節）にタグの記述は無い。`tacpendium-readme.html` の `LAN` は 0 件。`web/src` に「個人スコープ」「他の利用者からは見えない」の文言は 0 件 | — |
| L1252 | `punish-list-di-punish-counter-tab-placement` | BH (`M27-01`) | 生存 | タブ帰属は今も決まっていない。`web/src/constants/punish.ts:97` のコメントに「punishHitTypes)には足していない」、`web/src/features/punish/components/PunishList.tsx:457-461` に「★★drive_impact_punish_counter がここへ来る。どのタブへ置くかは本サブの射程ではない——別サブの担当である」（② 再利用可能セクション `punish-unclassified-reusable`）。`M31-01-completion-report.md:317` も「タブ帰属には手を出していない」と記している | — |
| L1263 | `combo-carry-distance-record` | BE (`M27`/`M28` 確認) | 失効・解消済み | スキーマは `migrations/000001_init_schema.up.sql:177-178` の `carry_distance_mass INTEGER CHECK (… BETWEEN 0 AND 160)`。API は `internal/api/combo/dto.go:41`（Create の `CarryDistanceMass`）と `:170`（PATCH の `CarryDistanceMass comborepo.Optional[int]`）。画面は `ComboEditorBasicFields.tsx` / `ComboDetailMetadata.tsx` にある。記録は `docs/progress/phase4/M37-01-completion-report.md`（2026-09-13）と、`docs/handover/archive/followup-backlog-M40.md:413` の「★完了（`M37-01`・2026-09-13）」 | — |
| L1277 | `react-router-dom-v6-unpatched-advisory` | BF (`M26-01`) | 部分 | 解消側: `web/package.json:42` と `pnpm-lock.yaml:1860` の `react-router-dom@6.30.6` は、`GHSA-jjmj-jmhj-qwj2` の影響範囲 `>=6.30.2 <=6.30.4`（`docs/progress/phase4/M26-01-report.md:249`）の外にある。6.30.6 での `pnpm audit` 実測（`M28-03-completion-report.md:444-448`）でも jjmj は出ていない。残存側: 同じ実測で `GHSA-wrjc-x8rr-h8h6` と `GHSA-337j-9hxr-rhxg`（moderate、修正版 `>=7.18.0`）が v6 系のまま残っている。v7 へは移行していない | — |
| L1307 | `combo-list-filter-controls-split-across-two-widgets` | BL (`M27-03`) | 生存 | `web/src/features/combo/components/ComboListFilters.tsx` は `<SearchableSelect` 3 か所（:373, :400, :539）と native `<select` 7 か所（:321, :339, :421, :444, :473, :492, :517）の混在のまま。:360-362 のコメント「★★ここだけ native <select> ではない…(2026-09-05 開発者確定)」も残っている | — |
| L1321 | `migration-notice-exposes-absolute-paths` | BM (`M28-01`) | 生存 | `internal/api/notice/handler.go:30-32` の応答型が今も `From` / `To` / `RetiredTo`（絶対パス）を載せている。ルートは `internal/api/notice/routes.go:12`。`docs/design/02-architecture.md:228` も「`from` / `to` / `retiredTo`〔絶対パス〕」と記している。載せたままにする方針は `D-742` で決着済みだが、「`M26` 公開ゲートで再検討」を行った記録は見つからない（board で `retiredTo` を grep して 0 件） | — |
| L1326 | `readme-txt-placement` | BM (`M28-01`) | 失効・解消済み | 裁定（正本は `docs/usermanual/`、`README.txt` はそこから生成）どおりに実装されている。正本は `docs/usermanual/dist-readme.txt`。`scripts/build-release-archives.sh:63-68` に「★README.txt は生成物である(CHANGE-191)」とあり、`scripts/check-dist-readme.sh` で一致を検査している。`.github/workflows/release.yml:223-224` にゲート「README.txt が正本と一致し…」がある。ルートの `README.txt` も残っている（`git ls-files`） | — |
| L1331 | `docs-audits-historical-record-boundary` | BM (`M28-01`) | 生存 | 「2 種の線引きを書く」「3 行を確かめる」はどちらも未了。`docs/audits/20260804-resource-exhaustion-audit.md`（日付つき＝歴史記録）の :38, :65, :147 は改名後のパス `cmd/tacpendium/main.go` を持つが、`D-742`（c）が求める「いつ追随したか」の注記は無い（同ファイルで `2026-09\|改名\|旧名\|combomgr` を grep して 0 件）。日付つき監査とランブックの線引きを書いた規約も見つからない。`docs/process/*.md`（board 以外）と `AGENTS.md` を `docs/audits` × `据え置\|歴史\|追随` で grep して 0 件。`scripts/check-doc-inventory.sh:94` にあるのは型「監査レポート(都度・日付つき)」だけ | — |
| L1346 | `release-zip-missing-license-files` | BN (`M26-02`) | 失効・解消済み | `scripts/release-targets.sh:115-125` の `RELEASE_EXTRA_FILES` に `LICENSE` / `DATA-LICENSE.md` / `NOTICE` / `REUSE.toml` / `LICENSES/…` が並び、`scripts/build-release-archives.sh` の段 (d) でパスを保って同梱している（コメント「★2026-09-16 開発者判断で「全 7 件・パス保持」と決まった」）。`docs/handover/archive/followup-backlog-M40.md:439` にも「★★★解消した」とある | — |
| L1347 | `seed-data-copyright-claim-over-third-party-material` | BN (`M26-02`) | 失効・解消済み | `REUSE.toml:80` に「★★★【2026-09-20・M40-01 で解決】`docs/seed-data/**` は本表から外し、(6-T2) へ移した」とある。:241-244 は `path = "docs/seed-data/**"` を `SPDX-FileCopyrightText = ["2026 plexiblinp", "各素材の権利者 / respective third-party rights holders"]` と `SPDX-License-Identifier = "LicenseRef-Tacpendium-NotForDistribution"` にしており、層 B（CC-BY-SA）の自己表示ではなくなった | — |
| L1348 | `spdx-tag-in-prose-may-be-picked-up-by-reuse-lint` | BN (`M26-02`) | 確認不能 | コロン形の地の文は残っており、増えている。`git grep -n "SPDX-License-Identifier:" -- docs` のヒットは `docs/progress/phase4/M26-01-report.md:800`（移動後のパス）、`M26-02-completion-report.md:186,293`、`m26-02-review.md:224`、`design-reports/phase4/20260906-m26-02-design-exceptions.md:248`、`followup-backlog.md:1348`。`REUSE.toml` は全表 `precedence = "override"`（:51 ほか）で、ファイル内タグより宣言を優先する構成になっている。`reuse` コマンドは環境に無い（`which reuse` 空）。devDependency にも無い | 公式 `reuse lint` の実行（`reuse` を開発時依存として入れるかは `AGENTS.md` §6 により開発者判断）。`REUSE.toml` の JSON schema 適合確認には `reuse.software` へ到達できる環境が要る |
| L1358 | `combo-baseline-not-advanced-on-patch` | BO (`M28-02a`) | 失効・解消済み | 行内の追記「【2026-09-06 決着＝`D-758`】このままでよい…非対称は意図された仕様である」と、board `D-758` の「`PATCH` は据え置く。…非対称は意図された仕様であり `FR307` と整合する」で決着している。HEAD のコードもこれと矛盾しない。`internal/repository/combo/repository.go:1315` の `UpdateMetadata` の SET 句に `baseline_version` は無い。基準を進めるのは INSERT 経路（:466/:508 の `baseline_version` 列、:473 の COALESCE の注記）と明示の `AdvanceBaselineVersion`（:1481-1485）だけ | — |
| L1359 | `duplicate-precheck-ignores-position-mass` | BO. `M28-02a` | 生存 | `internal/service/combo/service.go:131` `type CheckDuplicateInput` の欄は CharacterID / StarterMoveID / Position / OpponentStance / HitType / OpponentSize / StarterMeaty / Steps / ExcludeComboID で、マス数の欄が無い。`normalizePositionAndMass` を呼んでいるのは `service.go:348` と `:854`（Create / Update 系）だけ。`M37-01` 設計伝達レポート §4-4 は「理論上の穴が、実際に踏める穴になった」と書き、§5 に「`checkInput`(`ComboEditor.tsx:303`)/ `buildCheckDuplicateInput`: 差分 0 行」と記録している | — |
| L1360 | `position-bands-duplicated-go-and-ts` | BO. `M28-02a` | 生存 | 境界と代表値の直書きが 2 か所に残っている。`internal/model/position.go:46` `var PositionBands`（`MinMass`/`MaxMass`/`RepresentativeMass`）と `web/src/constants/position.ts:47` `export const POSITION_BANDS`（`minMass`/`maxMass`/`representativeMass`）。`internal`・`scripts` を `position.ts\|POSITION_BANDS` で grep すると、当たるのは `position.go:34` のコメント 1 行だけで、Go と TS を突き合わせる検査は無い。`M37-01` レポート §4-3 の記述＝「二重化が『重複』から『振り分けの正しさを支える載荷』に変わった」 | — |
| L1361 | `val-range-code-not-numbered` | BO. `M28-02a` | 生存 | `internal/service/validation/combo.go:29` は今も `CodePositionMassRange = "VAL-RANGE"`。`internal/service/comboio/csvcore/validate.go:71,73` も `"VAL-RANGE"` のまま。`combo.go:259-261` の注記＝「DES-006 の VAL-C16 と実装の VAL-RANGE の食い違いには手を付けていない(M37-01 §4.3・報告のみ)」。`internal` の Go コードを `VAL-C16` で grep して、実装箇所は 0 件 | — |
| L1376 | `rights-holder-contact-channel-missing` | BP. `M28-03` | 失効・解消済み | 実アドレスへの差し替えが済んでいる。`NOTICE:44`「権利者・一般問い合わせ: plexiblinp.contact@gmail.com」／ `SECURITY.md:68` の節「## 5. 権利者・データの由来に関する問い合わせ」とその `:74` の同アドレス ／ `README.txt:212-216` の同アドレス ／ `CONTRIBUTING.md:66`「`SECURITY.md` §5 の問い合わせ窓口へ連絡すること」。伏せ字 `<権利者・一般問い合わせ窓口のアドレス>` を上記 4 ファイルで grep して 0 件 | — |
| L1380 | `ci-crossbuild-e2e-not-on-pr` | BP. `M28-03` | 生存 | `.github/workflows/pr-checks.yml` の job は `go-vet-build` / `go-test` / `web-test` の 3 つ。`make build-all` と `make e2e` はどちらも含まない。同ファイル `:323` のコメント＝「E2E(Playwright)は本ワークフローには載せない」。`nightly-crossbuild.yml` の `on:` は `schedule` と `workflow_dispatch` だけ。部分的な緩和として、PR 側に `make check-windows`（GOOS=windows のコンパイルのみ・`pr-checks.yml:139`）が加わっている | — |
| L1381 | `react-router-v7-major-bump` | BP. `M28-03` | 生存 | `web/package.json:42` は `"react-router-dom": "^6.30.6"`、`web/pnpm-lock.yaml:1867` は `react-router@6.30.6`。脆弱範囲は `docs/progress/phase4/M26-01-report.md:247` の「`>=6.0.0 <7.18.0`」で、6.30.6 はこの範囲に入る | — |
| L1477 | `csv-export-import-limit-asymmetry` | BW. `M29-02` | 生存 | 取込側の上限は `internal/service/comboio/csvcore/rules.go:8` `DefaultMaxBytes = 10 << 20` と `:9` `DefaultMaxRows`（1000 行）。書出側にあるのは観測だけで、`internal/service/comboio/types.go:80` `ReimportBlocked()`＝`SetupRowsOverLimit \|\| BytesOverLimit` と `internal/api/comboio/handler.go:55` の `X-Export-Reimport-Blocked`。`types.go:62-63` のコメント＝「書出には行数上限が無いのに取込は上限で弾く、という非対称の観測である」 | — |
| L1478 | `csvcore-val-c12-not-mirrored` | BW. `M29-02` | 生存 | `VAL-C12` の実装は `internal/service/validation/combo.go:36` `CodeC12RushVariantOriginal` と `:518` だけ。`internal/service/comboio/csvcore/*.go`（テスト除く）を `VAL-C12\|RushBase\|rush` で grep して 0 件 | — |
| L1480 | `old-csv-published-import-requires-gauge-values` | BW. `M29-02` | 失効・解消済み | 必須欄から消費ゲージが外れた。`internal/service/validation/combo.go` の `requiredPublishedFields` は `damage` と `knockdownAdvantage` の 2 欄だけ（`:425-449`「外した 4 欄(消費ゲージ 2 / 開始残量 2)は空でも保存できる」）。`csvcore/validate.go:207`＝「VAL-C15: 本登録の必須欄…★現在は 2 欄である(M38-01 追補2)」。`DES-006` VAL-C15 行の記述＝「必須 2 欄…`damage` / `knockdown_advantage`（`CHANGE-216`・`M38-01`）」。このため、消費列の無い旧 CSV も消費ゲージが原因では落ちない | — |
| L1493 | `combo-list-column-order-unreviewed` | BX. `M28-05` | 失効・解消済み | `docs/progress/phase4/M31-03-completion-report.md` の状態欄は「★完了…開発者の実機確認と裁定まで。2026-09-09」、並びの変更はコミット `da2dd45`（決めごと＝列の並び）。HEAD の `web/src/constants/combo-list.ts:174-177` `COLUMN_DEFINITIONS` の並びは recipe → damage → hitType → position で、着手前の hitType → position → … → damage → recipe（同報告 §1-1）から変わっている。`combo-list-columns-v1` は同報告 :149 で「何もしない」と結論している | — |
| L1568 | `e2e-delete-tags-called-with-ids` | CB. `M31-02` | 生存 | `web/e2e/m27-02a-reachability.spec.ts:70-73` は今も `deleteTags(request, tags.map((t) => t.id))` で、id の配列を渡している。`web/e2e/support/tags.ts:45-51` の `deleteTags` は `tags: readonly CreatedTag[]` を受けて `tag.id` を読む。`e2e/tsconfig` の型検査は `Makefile` / `.github/workflows` / `web/package.json` / `scripts` を grep して呼び出し 0 件（`web/package.json:12` の `lint` は `tsc --noEmit` だけ） | — |
| L1624 | `special-family-ui-misses-state-variants` | CE. `M30-01` | 失効・解消済み | 行内に 2026-09-10 の解決記録がある（`D-813`：A1 は `M30-02`、A2 は `M30-03`）。HEAD の `web/src/features/combo/moveSurfacing.roster.test.ts:205` の it「★★special は 1 件も未分類に残らない(M30-03…)」と `:223` `expect(specials).toBe(1024)` がこれを裏付けている | — |
| L1673 | `m31-02-tag-field-drag-e2e-flaky` | CH. `M35-01` | 生存 | `web/e2e/m31-02-tag-field-drag.spec.ts` は存在する。後のサブでも flaky が再観測されている。`docs/progress/phase4/M38-02-completion-report.md:196,377`（`:49`「右へ枠外までドラッグ…」がリトライで緑、2 回とも同一）／ `M37-06-completion-report.md:566`（flaky 1）／ `20260919-m33-02-design-exceptions.md:277`（flaky 2 件は同 spec） | — |
| L1746 | `special-family-plain-loads-but-od-does-not` | CL. `M30-02` | 失効・解消済み | 行内に 2026-09-10 の解決記録がある（`D-813`：7 組が 0 件）。HEAD の `moveSurfacing.roster.test.ts:291` の it「★★『素は押せるが OD が押せない』7 組が、素と OD で同じファミリーへ合流している」と `:421` の it「★★`_od` だけが押せる形は 0 件になった」がこれを裏付けている | — |
| L1747 | `m31-02-tag-field-drag-flaky-in-full-run` | CL. `M30-02` | 生存 | L1673 と同じ面で、全数実行時の flaky が続いている。`M38-02-completion-report.md:377`「★flaky は 2 回とも同一である——`e2e/m31-02-tag-field-drag.spec.ts:49`」／ `M37-06-completion-report.md:571`（レビュー側の全数実行で flaky 1）。§CH 行とは畳まれず、L1673 と L1747 の 2 行が並んで開のまま残っている | — |
| L1832 | `sf6-major-update-after-release` | CM. `M35-02` | 生存 | `docs/process/parallel-board.md:36` に「次回リリース（SF6 更新・10 月見込み）…SF6 データ追従（`sf6-major-update-after-release`）」とある。`D-953`（2026-09-23）＝「アップデート戦略の範囲＝`future-notes/combmgr-update-strategy.html` ＋ `FR702` ＋ 保留 `P-50` ＋ `sf6-major-update-after-release` をまとめて詰める」。来歴判定の手順 `SUPP-001` §5.5.9（:1772）と `docs/process/public-release-runbook.md:11` は在るが、データ更新の運用はフェーズ5 で詰める扱いのまま | — |
| L1836 | `migration-full-descent-orphans` | CM. `M35-02` | 失効・解消済み | `M33` の統合で、機序の前提（code 列挙の DELETE）が消えた。HEAD の `migrations/` は `000001`〜`000009` だけで、`000004_data_seed_moves.down.sql` は条件なしの `DELETE FROM moves;`、`000008…preset_aliases.down.sql` も条件なしの `DELETE FROM preset_aliases;`。`migrations/*.sql` と `character_data/ryu*.csv` を `axe_kick_2` で grep して 0 件 | — |
| L1927 | `move-detail-last-changed-game-version-always-nil` | CS. `M30-04` | 生存 | `internal/repository/move/queries.go:39-49` `getByIDSQL` の SELECT 列に `last_changed_game_version` が無い。`internal/repository/move/repository.go:29-30` のコメント＝「model.Move.LastChangedGameVersion は getByIDSQL が SELECT しておらず、MoveDetail では常に nil である(followup へ回付済み)」 | — |
| L1965 | `field-test-blocked-by-devcontainer-port-forward` | CU. `M34-02` | 部分 | 書かれている部分：`docs/process/public-release-runbook.md:217` のトラブルシュート行が、VS Code の devContainer ポート転送による 47318 の占有と `main.go` の二重起動判別（「再ダブルクリックは*その画面を開くだけ*で新プロセスは退く」）に触れている（初回起動ウィザードの症状として）。残っている部分：「起動失敗を作れない」ことと回避（dev サーバを止める／`mode = "xxxx"` のような不正な設定値）を実機確認手順の前提として書いた箇所。`docs/process`・`docs/handover/*.md` を `47331`・「dev サーバを止めてから」・「ポート転送」で grep したが、手順側の記述は見つからない（`47331` は followup-backlog にしか無い） | — |
| L1982 | `perfect-variant-naming-split-prefix-vs-suffix` | CV. `M30-05` | 失効・解消済み | `docs/progress/phase4/M30-07-completion-report.md` がある。`character_data/guile*.csv` は接尾形（`sonic_boom_perfect_light` など）になっており、`perfect_timing_` の出現は 0 件（`migrations/` も 0 件）。`specialFamilyLabel.roster.test.ts:241-247`＝「ファミリー行の総数は 369 である…guile の【ジャスト】版 3 ファミリーが基底へ畳まれた」 | — |
| L1983 | `roster-test-db-row-count-stale` | CV. `M30-05` | 生存 | 源泉の古い数字が残っている。`web/src/features/combo/moveSurfacing.roster.test.ts:20`「実測: CSV 2743 行 / 実 DB 3026 行。差の 283 行は…」と `:110` の it 名「(★実 DB は 3026 行。差はマイグレ由来)」。同ファイルを `3057\|314` で grep して 0 件 | — |
| L1984 | `seed-roster-loader-duplicated` | CV. `M30-05` | 生存 | `web/src/features/combo/seedRoster.fixture.ts` が在り、`specialFamilyLabel.roster.test.ts:10` と `specialFamilyRepresentativeName.roster.test.ts:8` がこれを import している。一方 `moveSurfacing.roster.test.ts` は今もモジュール内に `parseCsv` と `function loadCharacter`（`:83` 付近・`readFileSync`）を持ち、`seedRoster.fixture` を import していない | — |
| L2000 | `surface-buckets-context-default-is-provisional` | CW. `M31-06` | 生存 | `web/src/features/combo/moveSurfacing.ts:355-359` `surfaceBuckets(…, context: RecipeInputContext = "combo")` で、既定値が残っている。本番の呼び出し元は `VirtualController.tsx:139`（context を明示して渡す）だけ | — |
| L2016 | `m30-07-intentionally-breaks-m30-05-and-06-floors` | CX. `M30-06` | 失効・解消済み | `M30-07` 完了報告がある。床の値は目視を経て貼り替えられている。`specialFamilyLabel.roster.test.ts:247` `toHaveLength(369)`、`:253`「b54d1183… → 525b584c…」／ `moveSurfacing.roster.test.ts:518` `toBe(369)`、`:536`「178 → 175(guile が 6 → 3)」 | — |
| L2035 | `m32-02-must-remove-provisional-wording` | CY. `M32-01` | 失効・解消済み | `docs/progress/phase4/M32-02-completion-report.md` がある。`README.md` / `README.txt` / `docs/usermanual/dist-readme.txt` を `準備中` で grep して 0 件 | — |
| L2098 | `m33-users-tags-seed-vs-user-predicate-undefined` | DC. `M33-01` | 部分 | 【手当て済みの部分】`M33-03` は列の述語を使わない運用形を採った。`scripts/migrate-userdata-prompt.md:39`「新 DB に既にある行が『seed 行』である」、同 :46「主キーが一致し、かつ全列が新 DB と同一の行 … seed 行なので飛ばす」。【残る部分】`docs/progress/phase4/M33-03-completion-report.md` §7.3 の逐語「hybrid 4 表（`users` / `tags` / `presets` / `preset_aliases`）の seed 行と利用者行を分ける述語は**未定**（followup `m33-users-tags-seed-vs-user-predicate-undefined`）」。HEAD の `migrations/000001_init_schema.up.sql` の `CREATE TABLE users` の列は id / name / password_hash / main_character_id / created_at だけで、seed か利用者かを区別する列は無い。同報告 §7.1 によれば乾式検証も行われていない（開発者裁定） | — |
| L2099 | `m33-02-sqlite-sequence-traps` | DC. `M33-01` | 失効・解消済み | (1) `migrations/000001_init_schema.up.sql:309-310` に `INSERT INTO sqlite_sequence (name, seq) VALUES ('combos', 0);` と `('combo_oki_options', 0)` がある。(2) `migrations/000003_data_seed_characters.up.sql:5-8` に「行 31 / 最大 id 34 … M33-01 §2.6 の差 3 がこれで再現される」とあり、id 34 の行（yasmine）を明示的に投入している。`docs/progress/phase4/M33-02-completion-report.md` §4.2 の面 3 は `sqlite_sequence` が一致したと記録し、「`combos` / `combo_oki_options` の `seq=0` の行が在る … 空の表は飛ばすと実装していない」とも書いている。`preset_aliases` は値（seq 7814）で合わせた（同 §3.3） | — |
| L2115 | `m31-02-tag-field-drag-flaky`（既存行の更新） | DD. `M37-01` | 生存 | 行 L2163（`M37-02` の再測）によれば、単独実行で 10 回中 3 回 flaky。その後も観測が続いている。`docs/progress/phase4/M38-02-completion-report.md:377` は「flaky は 2 回とも同一…`e2e/m31-02-tag-field-drag.spec.ts:49`」と記録。`docs/progress/progress-log.md:983`（M38-02・2026-09-17）は「351 passed・1 flaky（`m31-02-tag-field-drag` の右ドラッグ文字選択）」と記録。`web/e2e/m31-02-tag-field-drag.spec.ts` の最終変更は `5205d01`（2026-09-13）で、それ以降に修正コミットは無い（git log）。本環境では E2E を再実行していない | — |
| L2317 | `settings-backup-restore-buttons-disabled-in-release` | DK. `M32-02`（DK-5） | 失効・解消済み | 行が問うていた判断は裁定で決着している。`docs/progress/phase4/20260921-public-release-preparation-session-report.md:70` の逐語「押せないバックアップ／リストアボタンは、説明書とツールチップで将来実装を明示した現状のまま公開を許容する」。受理は `D-926`（`parallel-board.md:609`）で、`D-927` は v0.1.0 の公開完了を記録している。HEAD はこの裁定どおりで、`web/src/features/config/SettingsSectionData.tsx:91-106` の 2 つのボタンは `disabled` のまま `title={t("settings.data.notImplemented")}` を持ち、`docs/usermanual/tacpendium-readme.html:295` には「いまは押せません（今後実装予定）」とある。ボタン自体は押せないまま残っているが、これは裁定が許容した状態である | — |
| L2324 | `macos-artifact-name-asymmetry` | DK. `M32-02`（DK-6） | 失効・解消済み | `scripts/release-targets.sh:34` は `"tacpendium-darwin-arm64.tar.gz :: tacpendium-darwin-arm64 :: ..."`、同 :18-21 は「macOS の名前は 3 つとも GOOS 名(darwin)で揃えてある(… D-893・M38-03 …)」。`docs/design/02-architecture.md` のステータス欄は「§11.2 の macOS のアーカイブ名を `tacpendium-macos-arm64.tar.gz` → `tacpendium-darwin-arm64.tar.gz` へ（`CHANGE-220`・`M38-03`・`D-901`）」 | — |
| L2347 | `usermanual-password-recovery-lacks-tray-route` | DL. `M32-03` | 生存 | `docs/usermanual/tacpendium-readme.html:291` と `:329` はどちらも「設定ファイル `config.toml` の `[security]` にある 2 行を…消して」と書くだけで、置き場への手順は無い。同ファイルを「設定ファイルのフォルダを開く」「フォルダを開く」で grep すると 0 件。「トレイ」は :274 の「設定画面をブラウザで開く」の案内だけ。トレイ項目自体は実在する（`cmd/tacpendium/tray.go:37` の `trayLabelOpenConfigDir = "設定ファイルのフォルダを開く"`） | — |
| L2368 | `release-gate-missing-before-publishing` | DM. `M36-01` | 失効・解消済み | 門は `M36-02` で置かれている。`.github/workflows/release.yml:220-221` に `- name: Gate — 説明書の図が全数実在するか` / `run: bash scripts/check-manual-images.sh`、:291 と :298 では展開後の配布物 `manual` に対しても同じスクリプトを回す。`scripts/check-manual-images.sh` が実在する。`docs/usermanual/images/` の PNG は現在 29 枚（ディレクトリの項目は 30 で、うち 1 つが `SCREENSHOT-RULES.md`） | — |
| L2428 | `release-manual-gitkeep-bundled` | DP. `M38-03` | 失効・解消済み | `docs/usermanual/images/` に `.gitkeep` は無い（`ls -a` で確認、PNG 以外は `SCREENSHOT-RULES.md` だけ）。`scripts/release-targets.sh:52-57` の `RELEASE_MANUAL_EXCLUDE` に `"images/SCREENSHOT-RULES.md"` があり、`scripts/build-release-archives.sh:124-125` がそれを `rm -f` する。行自身の状態欄にも「`M38-03` で先に閉じていた（`D-914`）」とある | — |
| L2449 | `migration-license-check-blind-to-write-target-when-data-named` | DQ. `M33-02` | 失効・解消済み | `scripts/check-migration-license.sh:153` に `APP_TABLES = ("games", "presets", "users", "tags")`、:229-230 に `writes_app_table()`、:299 に違反文「規則(4a) ★静かな漏れ: …は層 A の表…へ書くのに `_data_` を持ち」がある。:24-25 の注記は「【M33-03】凍結分にも (4) を評価する」。CASCADE の偽陽性は :157 の `NOT_TABLE_WORDS = frozenset(("cascade", ...))` で除外している。`M33-03-completion-report.md` §6.5 は破壊確認 #1 について「着手時点 EXIT=0 → 本サブ EXIT=1 / 規則(4a) が 2 件」と記録。受理は `D-907` | — |
| L2450 | `m33-02-history-and-golden-tests-red-until-m33-03` | DQ. `M33-02` | 失効・解消済み | 本環境で HEAD に対し `go test ./internal/infra/migration/ ./internal/seedgen/ ./cmd/seedgen/` を実行し、`ok internal/infra/migration`（21.6s）と `ok internal/seedgen` を得た。`D-907`（`parallel-board.md:628`）の逐語は「`go test ./...` が EXIT=1 / FAIL 158 → EXIT=0 / FAIL 0」。141 本の内訳は `M33-03-completion-report.md` §4.1（102/34/5）にある | — |
| L2451 | `reuse-frozen-table-removal-invalidates-three-design-doc-lines` | DQ. `M33-02` | 失効・解消済み | 設計書 3 か所の対処は行自身が記録している（`CHANGE-221`/`224`）。残っていた整合確認 1 件は `M33-03-completion-report.md` §6.7 が片付けた。逐語は「`check-migration-license.sh` の例外 3 行…と `SUPP-001` §2.7 の現行記述（9 本・欠番 0 件・次は `000010`…）は**矛盾しない**」。HEAD の現物は `scripts/check-migration-license.sh:92`「例外が 1 度だけ在った——2026-09-19 の M33-02」と `docs/design/supp-001-detailed-design.md:377`「次に払い出す番号は `000010` である」 | — |
| L2452 | `m33-production-source-stale-migration-number-refs` | DQ. `M33-02` | 失効・解消済み | (b) `internal/model/tag.go:32`、`internal/api/middleware/user.go:30`、`internal/service/user/service.go:61` と `:91` はいずれも `migrations/000009` を指している。(a) `.claude/commands/precheck_seed_data.md` は `:40` と `:48` が「旧マイグレ」と明示しており、`bash scripts/check-doc-refs.sh` は「dead reference なし」。(c)(d) 非テストの `internal/` と `cmd/`（seedgen 族を除く）を旧連番 000010〜000099 の正規表現で grep し、「旧」を含まない行を拾うと 1 行だけだった（`internal/model/combo.go:281`「M33-02 が 9 群へ潰す前は M18-01 の 000038 が足していた」＝経緯の説明）。golden は `internal/seedgen/testdata` へ移り、テストは緑（L2450 参照）。(e) は `M33-03-completion-report.md` §3 で判断済み（`D-907` で受理） | — |
| L2453 | `m33-03-carryover-stale-refs-and-derived-docs` | DQ. `M33-02` | 部分 | (1) 解消。`bash scripts/check-derived-docs.sh` の結果は `code-facts.md`「0 / 1082 件 ✅ 最新」。(2) 解消。`scripts/release-targets.sh:92`「ゲームデータのマイグレ 10 本」。(3) 解消。`cmd/seedgen/main.go` の `outDirFor()` / `isFrozenGolden()`（M33-03）が、既定 stem `000026_seed_moves_first_wave` を凍結 golden（`internal/seedgen/testdata/`）へ振り分ける。`FormatPreM2003` は golden テスト専用として残っており、テストは緑。(4) 生存。seed を判別する述語は未定のまま（L2098 と同じ根拠。`M33-03-completion-report.md` §7.3「述語は**未定**」） | — |
| L2594 | `gitignore-lists-unrelated-project-dirs` | DY. 開発者から直接受けた要求 | 生存 | HEAD の `.gitignore:111-115` は `# 他プロジェクト` / `combomgr-importer/` / `automation-project/` / `autopilot-workspace/` / `autopilot-combomgr/` のまま | — |
| L2655 | `release-extraneous-check-not-wired` | EA. 改善レーン 束 D | 生存 | `scripts/check-release-extraneous.sh` は実在するが、docs と node_modules を除くリポジトリ全体を `check-release-extraneous` で grep すると、ヒットするのは自分自身だけ。`Makefile`、`.github/workflows/*.yml`、`scripts/build-release-archives.sh` のどれからも呼ばれていない。`release.yml` が呼ぶのは `check-manual-images.sh` と `check-release-archive.sh` だけである | — |
| L2662 | `lane-d-lessons-to-retrospective` | EA. 改善レーン 束 D | 失効・解消済み | `docs/handover/retrospective-log.md:2353-2357` に `E-514`〜`E-518`（「改善レーン 束 D」の 5 件）がある。見出しは順に「前の回で測っていない」は前の回のレポートを開いて確かめる／数字が並んでいることは…証拠ではない／対照は「同じ条件で」／合格マーカーの逐語は…契約／「誰のファイルを取るか」で、束 D §7 の 5 件と一対一で対応する。変更履歴 :2645 は「1.0.49 2026-09-22 §6.6.25…を新設（`D-941`）」 | — |
| L2739 | `followup-backlog-detached-rows-invisible-to-checker` | ED. フェーズ5 キックオフ | 部分 | 【解消】台帳の是正。`docs/handover/followup-backlog.md` を awk で走査した（`\|` 行のうち、直前の行が `\|` 行でなく、直後の行が区切り行でもないもの）。結果は 0 件（`D-949` の是正と矛盾しない）。【生存】検査の拡張。`scripts/check-followup-backlog.sh` を「切り離」「detached」「空行」「孤立」で grep すると 0 件。同スクリプトの最終コミットは `f1bd5d3`（2026-09-21）で、起票日 2026-09-23 より前である | — |

---

## §2 軸 B（MS 記載なし 548 行・文書側のふるい）

### §2.1 ふるい別の件数

| ふるい | 件数 | 内訳 |
|---|---:|---|
| `解消の記録あり` | 19 | 候補 259 行を読んだ結果 |
| `矛盾` | 12 | 同上 |
| `記録なし` | 517 | 台帳の外に言及 0 件＝101 ／ 言及はあるが「解消・完了・閉じた・閉じる・不要」が同じ行に無い＝188 ／ 同じ行に語はあるが読むと解消を言っていない＝228 |
| **計** | **548** | |

**★計は B-1 の母数 548 と一致する。** 機械段（スラッグの固定文字列検索と語の同行判定）は §0.2 の `axisB.py`、人手段（候補 259 行の読み）は §2.2。**★本軸はコードを読んでいない**（B-4）。

**★判定の揺れを 1 つ明記する**——`(部分)` と付いた記録（行の論点の一部だけが解消と書かれている）は、ふるいの 3 値へ寄せ、逐語の欄に「部分」と残した（`解消の記録あり` 2 行・`矛盾` 1 行）。

### §2.2 `解消の記録あり` と `矛盾` の行

| 行 | スラッグ | ふるい | 在処（ファイル＋節） | 逐語 |
|---|---|---|---|---|
| L118 | `M14-CHANGE` | 解消の記録あり | docs/handover/phase3/m14-to-m15-handover.md:20（## 1. M14 完了状態）／補: docs/instructions/M14-overview.md:206（## 5. 依存関係・進行順序） | 「\| M14-CHANGE(DES-001) \| §2.1/§4.1 旧スタック是正（案C/Go 同期）＋§5 MIT 確定＋§6 決定欄 \| **完了・反映**（CHANGE-053） \|」／「M14-CHANGE（DES-001）: 独立。M14 期間中いつでも。（**完了**）」 |
| L126 | `combo-csv-io-ken` | 解消の記録あり | docs/process/parallel-board.md:875（### 3.4 親チャット期・D-655）／補: 同:2041（## 9. 改訂履歴 v2.310.0） | 「`combo-csv-io-ken` は失効〔現行 spec は `ryu` を使い `ken` はコメント 1 か所のみ。…本項が提示していた対処は既に実施済みだった〕⇒ followup で解消へ。」／「`combo-csv-io-ken` は失効で解消。」 |
| L156 | `M13-g` | 矛盾 | docs/change-notes/phase3/CHANGE-073-notification.md:82（## 6. 派生・後続）／補: docs/instructions/phase3/M17-05c-pdf-pagination.md:242 | 記録:「followup-backlog §D/§E: **M13-g は解消**（PDF ページ分割＝落として可）」／「M13-g は本サブで解消（followup から落とす）」 ⇔ 台帳:「**残る「ベクター PDF（テキスト選択可）」は未着手**」 |
| L341 | `move-name-display-preset-independent` | 矛盾 | `docs/change-notes/phase3/change-report-103.md` §6 未着手・後続へ送ったもの（:105）／ `docs/process/parallel-board.md` §3.4 D-374（:1156） | 台帳 状態＝「**未着手**」（割付「**未割付**（**★`DES-004` §5 の是正が先**）」） ／ 記録＝「`move-name-display-preset-independent` \| **★本反映で解消した**——**`DES-004` §5.3 へ「技名の同定用ラベルは公式表記を固定で引く」を明文化した**」（D-374 にも「**解消**＝`move-name-display-preset-independent`」） |
| L477 | `e2e-combo-duplicate-path-never-exercised` | 解消の記録あり | `docs/process/parallel-board.md` §3.4 D-418（:1112） | 「**★重複経路が実サーバで一度も走っていない件は「足さない」で確定した**〔E2E の `createCombo` が `isDraft: true` のため `VAL-C02` がスキップされる〕。… **⇒ followup `e2e-combo-duplicate-path-never-exercised` へ記録のみ。**」（＝不要と確定。台帳状態「記録のみ」と矛盾しない） |
| L713 | `tag-delete-relies-on-cascade` | 解消の記録あり | `docs/process/parallel-board.md` §3.4 D-535（:995）／ §3.4 D-715（:816）／ §9 改訂履歴 v2.344.0（:2007） | 「**★followup §AC の 3 行を処理した**〔… ／ `tag-delete-relies-on-cascade` は**決着（現状維持）**〕」／「**★`tag-delete-relies-on-cascade` は決着済み**（`D-535`）」（台帳状態「★★決着（現状維持）」と一致） |
| L779 | `manon-medal-situation-rows-unscanned-on-dev-db` | 矛盾 | `docs/process/parallel-board.md:979`（### 3.4 親チャット期・`D-551`）／ 補助 `docs/progress/phase4/M25-RESEARCH-01-report.md:138`（## §3 3 層 ledger） | 台帳 状態セル＝「**未着手**」 ／ 記録＝「⇒ followup §AG の `manon-medal-situation-rows-unscanned-on-dev-db` を解消。`P-40` の残余は無くなった。」 |
| L781 | `jamie-drunk-level-retraction-unconfirmed` | 矛盾 | `docs/progress/phase4/M25-RESEARCH-01-report.md:140`（## §3 3 層 ledger（軸 C・E・F）） | 台帳 状態セル＝「**未着手**」 ／ 記録＝「\| `jamie-drunk-level-retraction-unconfirmed` \| … \| 判断済み・再開しない \| followup 行が解消／決着済みと明記 \|」（★記録は台帳行の内容セル「【2026-08-25 解消・D-550】」を引いたもの） |
| L873 | `editor-optional-fields-input-effort` | 矛盾 | `docs/change-notes/phase3/change-report-138.md:169`（## 6. followup へ畳んだもの）／ 同旨 `docs/progress/phase3/M24-12-completion-report.md:728`（### 20.9）・`docs/process/parallel-board.md:944`（`D-586`）・`docs/instructions/M27-02a-…:212` | 台帳 状態セル＝「**未着手**」（割付＝「★`P-44` の判断待ち」） ／ 記録＝「\| `editor-optional-fields-input-effort` \| **★★更新＝解消。残るのはタグ欄のみ** \|」 |
| L941 | `csv-import-opponent-size-whitelist-stale` | 矛盾 | `docs/progress/phase4/M29-01-completion-report.md:488`（## 8. ■ 併せて更新が要るもの）／ 同旨 `docs/progress/phase4/M27-01-report.md:333`（### 4.3） | 台帳 状態セル＝「**未着手**」 ／ 記録＝「既に followup `csv-import-opponent-size-whitelist-stale` に在り、開発者が「対応不要」と裁定済み」（★M27-01 の逐語は「対応不要ですが、申し送りにはしておいてください。」＝申し送りの維持も併記） |
| L996 | `export-page-media-path-leak-resolved-by-removal` | 解消の記録あり | `docs/process/parallel-board.md:884`（### 3.4 親チャット期・`D-646`） | 「★★「既に解消している」5 行を規則の外に置いた〔… / `export-page-media-path-leak-resolved-by-removal`〕」 |
| L1031 | `recipetext-compactclassname-contract-mismatch` | 解消の記録あり | `docs/progress/phase4/M25-RESEARCH-01-report.md:251`（## §3 3 層 ledger（軸 C・E・F）） | 「\| `recipetext-compactclassname-contract-mismatch` \| … \| 判断済み・再開しない \| followup 行が解消／決着済みと明記 \|」（台帳 状態＝「★方向のみ決着」。`D-628` は「方向を決めた」のみ） |
| L1124 | `devcontainer-publication-decision` | 矛盾 | `docs/process/parallel-board.md:727`（### 3.4 親チャット期・`D-804`）／ 同旨 同 `:149`（先頭の現在地ブロック）・`:1919`（改版履歴 v2.432.0） | 台帳 割付＝「★開発者の判断（ボード `P-47`。DeepResearch 実施中）」・状態＝「未着手」 ／ 記録＝「★★★`devcontainer-publication-decision` は判断待ちではなかった。⇒ 2026-09-02 に「後回しで確定」と決着している」 |
| L1182 | `csv-db-frame-cost-columns-drift` | 解消の記録あり | `docs/handover/design-reports/phase4/20260905-m14-03f-design-exceptions.md:230`（### 4-1 `followup-backlog.md` 本表への登録依頼） | 「**解消済みだが恒久監視が要る**。テストは入れたので**機構化済みとして登録し、次に列が増えたとき同テストへ足す**運用にしてほしい」（台帳 状態＝「機構化済み・監視のみ」） |
| L1214 | `draft-gauge-default-zero` | 解消の記録あり | `docs/process/parallel-board.md` §3.4 親チャット期（2026-07-31〜） `D-723` 行（L808） | 「★`B-1`＝`draft-gauge-default-zero` は射程外として受容する（逐語＝「射程外にしたい」）」 |
| L1215 | `oki-verified-toggle-not-in-tab-order` | 解消の記録あり | `docs/process/parallel-board.md` §3.4 親チャット期（2026-07-31〜） `D-723` 行（L808） | 「★`B-2`＝`oki-verified-toggle-not-in-tab-order` は現状維持。」 |
| L1275 | `agpl-section13-not-in-strategy-outline` | 解消の記録あり | `docs/process/parallel-board.md` §3.4 親チャット期（2026-07-31〜） `D-805` 行（L726） | 「★★`agpl-section13-not-in-strategy-outline` 決着＝骨子へ足してよい（開発者）。⇒ 対象は `docs/human-notes/future-notes/combmgr-license-strategy-outline.md` であり、開発者のファイルである。」（判断の決着。骨子への追記は開発者の手番として残る） |
| L1309 | `m27-03-review-checklist-not-created` | 矛盾 | `docs/process/parallel-board.md` §3.4 親チャット期（2026-07-31〜） `D-736` 行（L795）／ `D-734` 行（L797） | 記録＝「★★`m27-03-review-checklist-not-created` の是正である（`D-734`）。…⇒ 投入の合図と起票を同じ手番に置いた。」／「★★`m27-03-review-checklist-not-created` を是正した」 ⇔ 台帳の状態欄＝「未着手」 |
| L1439 | `product-positioning-statement-outdated` | 解消の記録あり | `docs/handover/design-reports/phase4/20260912-m32-01-design-exceptions.md` §4-3 `followup-backlog.md` の登録・更新候補（L196） | 「更新（部分解消）」「`README.md` / `README.txt` の 2 か所は新しくなった。`CLAUDE.md` / `AGENTS.md` / `REQ-001` の 3 か所は古いまま」（台帳も「2026-09-12 部分解消＝`D-847`」と記載。矛盾なし） |
| L1597 | `cosmetic-minor-cleanups-20260908` | 矛盾 | `docs/progress/phase4/M35-01-completion-report.md` §4.3（L205）／ §9 併せて更新が要るもの（L407） | 記録＝「★followup の `cosmetic-minor-cleanups-20260908` (2) はこれで解消する。同行の (1)（`alert-dialog.tsx:22` の二重スペース）は面が違うため触っていない。」／「(2) 解消した（§4.3）。(1) は面が違うため未着手。」 ⇔ 台帳の状態欄＝「未着手」 |
| L1611 | `setup-only-flag-has-no-data` | 解消の記録あり | `docs/handover/design-reports/phase4/20260912-m31-06-design-exceptions.md` §4-5（L220） | 「### §4-5 `setup-only-flag-has-no-data`（既存行の更新 → 半分解消）」（台帳も「半分解消（`M31-06`・2026-09-12・`D-837`）」と記載。矛盾なし） |
| L1774 | `release-rc-run-belongs-to-public-opening` | 解消の記録あり | docs/progress/progress-log.md「### 公開リリース実走: public 化・rc タグ `v0.1.0-rc.1`・attestation 検証（B-5〜C-3）（2026-09-21）」:1150 ／ docs/process/parallel-board.md §3.4 D-927 行:608 | 「`release-rc-run-belongs-to-public-opening` → 完了（rc 実走済み）」／ board「followup を 5 行閉じた。… `release-rc-run-belongs-to-public-opening` 〔§J〕」 |
| L1803 | `combo-list-recipe-link-blocks-text-selection` | 解消の記録あり | docs/progress/phase4/M31-03-completion-report.md「### 7-2-3. ★★裁定」:333 ／ docs/handover/design-reports/phase4/20260909-m31-03-design-exceptions.md「## §4 設計担当が未把握の残課題・申し送り」:95 | 「§J の `combo-list-recipe-link-blocks-text-selection` は「完了（許容）」へ更新した」 |
| L1805 | `m35-03-stale-records-after-dangling-fix` | 矛盾 | docs/process/parallel-board.md §3.4 D-833 行:700（D-832 行:701 も同旨） | 台帳状態「★★2026-09-11・一部解決 … ★★★残るのは (1)(2)(3) の 3 件であり、いずれも設計卓の手番である … ⇒ 本行は未解決のまま残す。」 ／ 記録「`m35-03-stale-records-after-dangling-fix` と `regulation-16-grep-by-sequence-misses-column-pinned-tests` を `完了` にすること。どちらも `CHANGE-182` で反映済みであり行が古いだけ＝`D-832`」 |
| L1808 | `move-divergence-guard-is-one-directional` | 解消の記録あり | docs/process/parallel-board.md §3.4 D-828 行:705 | 「`M30-04` が `followup-backlog.md` §J へ `move-divergence-guard-is-one-directional` を記録し、開発者裁定 (b) を得て `完了` へ更新した」 |
| L1906 | `a3-exclusion-cut-by-location-not-content` | 解消の記録あり | docs/handover/design-reports/phase4/20260911-m26-03-design-exceptions.md「## §4 設計担当が未把握の残課題・申し送り」:131 ／ docs/progress/phase4/M40-01-completion-report.md:591 | 「★2026-09-11 に案 (ii) で処置済み（§2-2）」／ M40-01「`a3-exclusion-cut-by-location-not-content` として 2026-09-11 に処置済みである（`D-823`）」 |
| L1942 | `lan-consent-gate-is-ui-only` | 解消の記録あり | docs/process/parallel-board.md §3.4 D-839 行:694（同 :149 冒頭注記・:1886 v2.467.0 も同旨） | 「【★★`lan-consent-gate-is-ui-only` が決着した＝割り切りとして確定。⇒ サーバ側にゲートは置かない】」 |
| L1966 | `derived-docs-stale-after-m34` | 矛盾 | docs/handover/retrospective-log.md「#### 本バッチの派生資料メンテ・検証記録（2026-09-12）」:2156 | 台帳状態「新規・未着手」 ／ 記録「設計卓への返却案：`derived-docs-stale-after-m34` は、コマンド台帳の内容照合による差分ゼロを含め、メンテ完了として扱える。」（同行は「followup-backlog への状態反映…は設計卓の手番に残す」と付記） |
| L2158 | `modifier-display-differs-editor-and-viewer` | 矛盾 | `docs/instructions/M37-overview.md` §1.2 `B01`〜`B15` — 面ごとの分類（:69・`B04` 行） | 台帳状態＝「**未着手**」 ／ 記録＝「`B04` modifier を整ったデザインで表示 \| **★★★【2026-09-14＝完了】**（`M37-06`・`D-876`）**＝一覧・詳細・比較・セットプレイの修飾が編集画面と同じバッジで描かれるようになった。** … ⇒ `followup` §DF の `modifier-display-differs-editor-and-viewer` へ送る」（※スラッグは同行の 2026-09-13 付旧記述内で転送先として名指し。別ヒット `M37-06-completion-report.md:493` は「残るのは `cancel_drive_rush` の 1 件である」） |
| L2199 | `modifier-retired-flag-display-unverified-on-real-db` | 解消の記録あり | `docs/process/parallel-board.md` §3.4 親チャット期（:657・`D-878`） | 「★(3) `{just}` の実 DB 目視＝確認済み（逐語＝「表示された」）。⇒ `modifier-retired-flag-display-unverified-on-real-db` を閉じた。」 |
| L2202 | `modifier-display-differs-editor-and-viewer` | 解消の記録あり | `docs/instructions/M37-overview.md` §1.2 `B01`〜`B15` — 面ごとの分類（:69・`B04` 行） | 「**★★★【2026-09-14＝完了】**（`M37-06`・`D-876`）＝一覧・詳細・比較・セットプレイの修飾が編集画面と同じバッジで描かれるようになった」（※スラッグは同行の旧記述内で転送先として名指し。台帳状態は「ほぼ解消。⇒ 残り 2 点」、`M37-06-completion-report.md:493` も「残るのは `cancel_drive_rush` の 1 件」＝全面解消の記録ではない） |

---

## §3 軸 C（アップデート機能の現況・`D-953`）

### C-1 マイグレーション前の DB の自動バックアップ

**結論: 実装に無い。**

- マイグレーションの入口は `internal/infra/migration/migrate.go` の `Run()` だけ。呼び出し元は本番コードでは `cmd/tacpendium/main.go:335` の 1 か所（ほかは `internal/testutil/dbtest/dbtest.go:197` のテスト補助）。
- `Run()` がやることは順に `iofs.New` → 親ディレクトリの `MkdirAll` → `sql.Open` → `migrate.NewWithInstance` → `m.Up()` だけ。DB のコピー・`VACUUM INTO`・スナップショット作成は `Up()` の前にも後にも無い。`main.go:309-339` でも `prepareDataDir` → `applog.Init` → `migration.Run` の順で、間にバックアップの処理は無い。
- (a) 呼ばれる場所: 無い ／ (b) 有効か無効か: 実装が無いので、塞がれた状態で在るのでもない。ビルドタグ（`debug` / `embed_web` / `windows` の 3 種。`grep -rn '//go:build' internal cmd *.go`）にバックアップ関連のファイルは無い ／ (c) 置き場・保持世代: 無い。
- 設定キー: `internal/config/config.go` の `Config` は `[server] [database] [logging] [security] [defaults]` の 5 セクション。バックアップ・更新確認のキーは無い。`backup` という語で当たるのは `LoggingConfig.MaxBackups`（`toml:"max_backups"`、既定 5）だけで、これは lumberjack によるログローテーションの世代数（`internal/infra/log/log.go:55`）であり、DB のバックアップではない。`docs/handover/code-facts.md` §5（480-488 行）の記載と実装は一致している。
- 探した場所と語: `grep -rniE 'backup|バックアップ|snapshot|VACUUM INTO|update.?check|latest|releases' internal cmd --include=*.go`（テスト以外の当たりは `MaxBackups` 系・`datadir/copy.go` の `VACUUM INTO`・`db/busy.go` の `SQLITE_BUSY_SNAPSHOT` だけ）。
- **設計書との差（事実として記す）**: `docs/design/02-architecture.md` §6.3（1035 行）には「全削除・インポート・マイグレーション等の破壊的操作の直前にDBのスナップショットを作成し、`snapshots/` ディレクトリに日時付きで保存する。……`VACUUM INTO`を第一選択……世代は直近10件まで保持」と書かれている。`snapshots` を含む Go コードは無い（上の grep の `snapshot` が当たったのは `busy.go` の SQLite エラーコード名だけ）。
- **似ているが別物**: `internal/infra/datadir`（M28-01）は正式名への改名に伴い、データディレクトリを 1 回だけ移す処理。DB を `VACUUM INTO` で移行先へ書き出し（`copy.go:158-168`）、旧ディレクトリを `<旧名>.migrated-<日付>` へリネームして残す（`migrate.go:386-388`「消さない。消すのは開発者の手番である」）。結果として旧 DB が残るが、起動のたびにスキーマのマイグレーション前に取るバックアップではない。M29-02 完了報告 §6（218 行）も「別物である」と明記している。

### C-2 ロールバック（アプリとバックアップ DB をセットで戻す）

**結論: 手順も機能も無い。down マイグレを利用者に開く経路は「無い」（塞がれて在るのでもない）。**

- アプリのコードは `m.Up()` しか呼ばない。本番コードに `m.Down()` / `m.Steps(-n)` / `m.Migrate(n)` / `m.Force()` は無い（`grep -n 'Down\|\.Steps\|\.Migrate(\|Force(' -r internal cmd --include=*.go | grep -v _test`。当たるのは `seedgen` が down SQL の**ファイルを生成する**処理と、無関係な `Steps` フィールドだけ）。
- 起動引数: `cmd/tacpendium/args.go:26-28`「★フラグは 1 つも定義しない。定義すると設計書に無い起動オプションを増やすことになる」。引数を 1 つでも渡すとエラーになるので、CLI から down を指定する経路は無い。
- HTTP: debug ビルド（`//go:build debug`）の `internal/api/debug/routes.go` にあるのは tables / dump / game-version / baseline-version / notices の 6 本で、マイグレーション操作は無い。リリースビルドでは `routes_noop.go` が使われる。
- Makefile に migrate / down のターゲットは無い（`grep -niE 'migrat|down' Makefile` は 0 件）。`scripts/` にも down を実行する経路は無い（`grep -rlnE 'migrate[^ ]* .*down|\.Down\(\)|m\.Steps|goto' scripts Makefile cmd` は 0 件）。
- down を呼ぶのはテストだけ: `internal/infra/migration/migrate_head_test.go:73` の `m.Down()`、`canary_setplay_projection_test.go:82` の `m.Migrate(uint(n))`。
- down SQL ファイル自体は `migrations/000001`〜`000009` の 9 本すべてに在る（SUPP-001 の 683 行「down.sql は対応する削除SQLを記述し、ロールバック可能な状態を保つ」）。ただし埋め込まれているだけで、アプリ側から実行する経路は無い。
- 文書: 利用者向けの `docs/usermanual/*.txt` と `*.html` で `ロールバック|rollback|巻き戻|down` は 0 件。`dist-readme.txt:188-189` は「アプリを更新する際は、実行ファイルのみ差し替えてください(データベースは上記の場所に、config.toml は起動フォルダに残るため、そのまま引き継げます)。」と書いているだけで、旧版へ戻す手順は無い。

### C-3 アプリ本体の更新通知

**結論: 実装に無い。「ゲーム更新の告知」（FR702）は別の機能であり、アプリ本体の新しい版を確かめる処理ではない。**

- 外へ出る HTTP: 本番コードの Go で HTTP クライアントを使っているのは `cmd/tacpendium/instance.go:46-56` だけ。これは二重起動を見分けるために、自分自身の `baseURL + "api/health"`（ローカルの既存インスタンス）へ問い合わせる処理。`api.github.com` や Releases の URL への問い合わせは無い（`grep -rnE 'api\.github|github\.com/.*/releases|http\.Get|http\.NewRequest|http\.Client' internal cmd --include=*.go`）。
- フロントエンド: `web/src` 配下の `.ts` / `.tsx`（テスト以外）で、外部の `https?://` を含むのは `web/src/lib/safe-url.ts` のスキーム判定だけ。`releases|update.?check|new.?version|latestVersion|checkUpdate` は 0 件。
- 設定: 更新確認を有効・無効にするキーは無い（C-1 のとおり）。
- アプリの版の扱い: `internal/api/health/handler.go:11` の `const Version = "0.1.0"`（手書きの定数。ldflags の `-X` で埋め込んでいるわけではない）。`GET /api/health` が返し、設定画面の「詳細」欄（`web/src/features/config/SettingsSectionDetails.tsx:18,30-31`）と `/health` ページに表示される。新しい版と比べる処理は無い。
- **別物: ゲーム更新の告知（FR702・M28-02c）**
  - `internal/api/notice/game_update.go` と `internal/infra/datadir/game_update_notice.go`、画面は `web/src/features/game-update/GameUpdateBanner.tsx`。
  - 内容は、SF6 データの版（`games.current_data_version`、形式は `YYYY.MM.DD.NN`＝`internal/gameversion`）が上がったことで影響を受けうる**コンボの件数**をバナーで知らせるもの。延期の記録はデータディレクトリの `.game-update-notice.json` に書く。
  - 判定はローカルの DB だけで行い、ネットワークには出ない（`internal/gameversion` と `internal/api/notice` に外向きの HTTP クライアントは無い）。
  - SF6 データの版が上がるのはアプリに埋め込まれたマイグレーションが適用されたとき。つまりアプリを更新した**後**に出る告知であり、「新しい版がある」ことを知らせるものではない。

### C-4 手動のバックアップと復元

**(1) DB ファイルそのもののバックアップ／リストア**
- アプリの機能としては無い。設定画面に**押せないボタン**だけがある: `web/src/features/config/SettingsSectionData.tsx:90-106` の「バックアップ」「リストア」は `disabled` 属性付きで、ツールチップは `settings.data.notImplemented`＝「今後実装予定」（`web/src/locales/ja.json:675`）。対応する API は無い（`internal/api/*/routes.go` に backup のルートは無い）。
- **開発者が覚えていた「今は非活性のはずのバックアップ」（D-953）は、このボタンを指している可能性が高い**（推測: 実装に存在する「非活性のバックアップ」はこれだけ）。
- 利用者向けの案内: `dist-readme.txt:187`「バックアップは、上記の tacpendium.db ファイルをコピーしてください。」／ `tacpendium-readme.html:295`「『手動バックアップ』『リストア』のボタンは、いまは押せません（今後実装予定）。……当面はそのファイルを自分でコピーして備えてください。」
- followup: `backup-restore-buttons-disabled`（`followup-backlog.md:990`）と `settings-backup-restore-buttons-disabled-in-release`（同 2317 行）が開いている。

**(2) データのエクスポートとインポート（CSV・M29-02 系）**
- `internal/api/comboio/routes.go:12-14`: `GET /export/csv`（コンボとセットプレイを 2 つの CSV にして zip で返す。FR401）、`POST /import/csv/preview`（取り込まずに検証だけ行う dry-run）、`POST /import/csv`（選んだ行を取り込む。FR405）。
- `internal/api/intake/routes.go:9-10`: `POST /intake/resolve`、`POST /intake/csv`（取り込み用 CSV を作り、既存のインポートの流れへ乗せる）。
- 注意: `CHANGE-146` で FR401 から「バックアップ」という言い方は外されている（M29-02 完了報告 213 行「CSV 書出はバックアップではない」）。M29-02 完了報告 §6（87 行）は「バックアップ ★存在しない」「復元 ★ゴミ箱からの 1 件復元のみ」と記録している。

**(3) 1 件ずつの復元（ゴミ箱）**: DB のバックアップとは別物で、論理削除からの復元。`POST /combos/:id/restore`（`internal/api/combo/routes.go:31`）、`POST /setups/:id/restore`（`internal/api/setup/routes.go:19`）。

### C-5 `combmgr-update-strategy.html` の仕組みと実装の対照表

出典: `docs/human-notes/future-notes/combmgr-update-strategy.html`（§番号は同文書のもの）。

| # | 文書が書いている仕組み（節） | 実装の有無 | 根拠（「無い」は探した場所と語） |
|---|---|---|---|
| 1 | **マイグレーション前の自動バックアップ**：スキーマ変更前に DB をコピーし、失敗したらロールバック、直近数世代を保持（§13） | **無い** | `internal/infra/migration/migrate.go` `Run()` は `m.Up()` だけ。`grep -rniE 'backup\|バックアップ\|snapshot\|VACUUM INTO' internal cmd --include=*.go` の当たりはログ世代と datadir 移行だけ。DES-002 §6.3 の `snapshots/`・10 世代も実装に無い |
| 2 | **ロールバック**＝アプリとマイグレーション前のバックアップ DB をセットで戻す（§07） | **無い**（手順も機能も） | 本番コードに `Down()`・`Steps(`・`Migrate(`・`Force(` は無い。引数 0 個（`args.go`）。利用者向けの文書で `ロールバック\|rollback\|巻き戻\|down` は 0 件 |
| 3 | DB マイグレーション：起動時にスキーマ版を確かめて順に適用（§13） | **在る・有効** | `cmd/tacpendium/main.go:335` → `migration.Run` → `m.Up()`（golang-migrate、embed.FS） |
| 4 | データをアプリ本体とは別の固定の場所（`%APPDATA%\Tacpendium`）に置く（§13） | **在る** | `internal/config/basedir.go`、`internal/infra/datadir`。`dist-readme.txt:180-186` に OS ごとの `tacpendium.db` の場所が書かれている |
| 5 | 手動バックアップ：エクスポート機能を流用し、「更新前にエクスポート推奨」と案内する（§13） | **一部**：CSV の書き出し・取り込みは在る。DB のバックアップ／リストアのボタンは `disabled`（今後実装予定） | `internal/api/comboio/routes.go`、`SettingsSectionData.tsx:90-106`。「更新前にエクスポート推奨」という案内は無い（`dist-readme.txt` と `tacpendium-readme.html` を `エクスポート推奨\|更新前` で grep、0 件。代わりに `dist-readme.txt:187` が「tacpendium.db ファイルをコピー」と案内） |
| 6 | 更新通知のみ（方式 B）：新しい版を知らせて公式ページへ誘導し、実コードは自動取得しない（§12） | **無い** | 外向きの HTTP は `instance.go` の自分自身への health 問い合わせだけ。`grep -rnE 'api\.github\|releases\|http\.Get\|http\.Client' internal cmd`、`web/src` で `releases\|update.?check\|latestVersion` は 0 件 |
| 7 | 版の取得元を GitHub Releases API に固定し、誘導先 URL をハードコード（§12） | **無い** | 同上 |
| 8 | 更新確認を任意で無効にできる（オフライン動作を尊重）（§12） | **無い**（確認処理そのものが無い） | `internal/config/config.go` にキーが無い。code-facts §5 と一致 |
| 9 | ダウンロード後の SHA256 検証を案内する（§12） | **在る**（リリース側） | `dist-readme.txt:36-50`「ダウンロードしたファイルの破損確認(SHA-256)」。`release.yml` が `.sha256` と attestation を作る |
| 10 | 自動ダウンロード・自動適用（方式 D）はやらない（§12） | 無い（文書の方針どおり） | 同 #6 |
| 11 | 更新はポータブル版のファイル差し替え（新しい exe に置き換えるだけ）（§12） | **在る**（案内として） | `dist-readme.txt:188-189`「アプリを更新する際は、実行ファイルのみ差し替えてください」 |
| 12 | 版の付け方：アプリの版と対応する SF6 調整の表記を並べて出す（例 `v1.3.0 (SF6: …)`）（§04） | **無い**（表示は別々） | アプリの版は `health.Version="0.1.0"`（手書きの定数）を設定画面に出すだけ。SF6 データの版（`currentDataVersion`）はゲーム更新の告知 API にしか出ない。2 つを並べて出す UI は無い（`SettingsSectionDetails.tsx` を目視） |
| 13 | チェンジログ（開発者向けと一般向け）（§05） | **無い**（ファイルとしては） | リポジトリ直下に `CHANGELOG*` は無い（`ls \| grep -iE 'change\|release'` は 0 件）。`release.yml` がリリース本文を生成する（M36-02） |
| 14 | データ更新だけで SF6 の変更に追従する（L1。アプリの再配布は要らない）（§02） | **無い**（現状は再配布が要る） | 公開版のキャラデータは `migrations/000003`〜`000008` として embed.FS に埋め込まれている。実行時にキャラデータを取り込む経路は無い（公式データの取込 FR704 は DES-002 §7.5 のとおり別系統。本調査ではその実装の有無までは確かめていない） |
| 15 | 影響を受けるユーザーデータを強調する（§14「検討中」） | **在る** | FR702 ゲーム更新の告知（`GameUpdateBanner.tsx`、`/api/notice/game-update`）と、影響を受けたコンボの一覧 |
| 16 | 過去の版を見る：ユーザーがバックアップと SQLite ファイルの差し替えで対応（§14） | 機能としては無い（方針も「ユーザーの自助」） | 差し替えの手順を書いた利用者向けの案内は無い（`dist-readme.txt` を `差し替え` で grep すると 188 行の exe の差し替えだけ） |
| 17 | Dependabot による脆弱性の検知（§10） | **リポジトリ内に設定ファイルが無い** | `.github/` に在るのは `allowed_signers` と `workflows/` だけ。`dependabot.yml` は無い（`ls .github`）。GitHub 側の Dependabot alerts は使われている（`progress-log.md:1177`「Dependabot alerts 5 件の open 保持」） |
| 18 | CI で静的解析（Semgrep / gosec / govulncheck）（§08） | **workflows には無い** | `grep -lE 'govulncheck\|gosec\|semgrep\|osv' .github/workflows/*.yml` は 0 件。ローカルの検査は `/app_build_check` スキルにある |
| 19 | README に「動作確認済みの環境」を書く（§11） | **在る** | `dist-readme.txt:27-29`「公式サポートは Windows(amd64)のみです」 |

---


## §4 軸 D（Go 実行ファイルの誤検知まわりのローカルの事実）

**★実行ファイルは外部サービスへ送っていない**（§0.2 / 完了条件 8）。

### D-1 リリース用実行ファイルのビルドフラグ

- `Makefile`（観測 commit）:
  - `66: WINDOWS_GUI_LDFLAGS := -H=windowsgui`
  - `70: build-windows: GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -tags=embed_web -ldflags="$(WINDOWS_GUI_LDFLAGS)" -o dist/tacpendium-windows-amd64.exe ./cmd/tacpendium`
  - `74: build-darwin: GOOS=darwin GOARCH=arm64 CGO_ENABLED=0 go build -tags=embed_web -o dist/tacpendium-darwin-arm64 ./cmd/tacpendium`（`-ldflags` は無い）
  - `78: build-linux: GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -tags=embed_web -o dist/tacpendium-linux-amd64 ./cmd/tacpendium`（`-ldflags` は無い）
  - `80: build-all: build-windows build-darwin build-linux`。どのターゲットも先に `cd web && pnpm build` を走らせる。
  - `-trimpath`・`-s`・`-w`・`-X`（版の埋め込み）・`GOFLAGS` は無い（`grep -nE -- '-trimpath|-s -w|"-s|-w"|ldflags' Makefile` の当たりは 61・62 行のコメントと 70 行だけ）。
- `scripts/release-targets.sh`: 定義だけを持つ（アーカイブ名・中の実行ファイル名・同梱物）。ビルドフラグは持たない（`grep -nE 'ldflags|trimpath|windowsgui|tags|CGO|go build'` の当たりは GOOS 名のコメントだけ）。
- `.github/workflows/release.yml:244-247`: `run: make build-all`。コメントは「ビルドの旗(-tags=embed_web / CGO_ENABLED=0 / GOOS・GOARCH / 出力名)は Makefile が正本である。ここへ写さない(E-76)」。ワークフロー側に `GOFLAGS` や `env` による上書きは無い。Go の版は `go-version-file: go.mod`（231 行）。コード署名の段は無く、あるのは attestation（`actions/attest`）とタグ署名の検証だけ。
- `nightly-crossbuild.yml:90-91` も `make build-all`。
- **設計卓の記録（§3.2-6・D-936）との照合: 一致する。** Makefile に `-s` / `-w` / `-trimpath` は無く、`WINDOWS_GUI_LDFLAGS := -H=windowsgui` が 66 行目に在る。付け加えると、ビルドタグは `embed_web`、`CGO_ENABLED=0`、Windows にしか `-ldflags` が付かない。followup `dist-binary-ldflags-strip-not-applied`（`followup-backlog.md:2593`）の記述とも一致する。

### D-2 Windows 向け実行ファイルをビルドして測った結果

- `make build-windows` は `-o dist/...`（リポジトリの中の `/dist/`、gitignore 対象）へ書き出すため、make は使わず、**同じフラグの `go build` を `-o` でリポジトリの外へ出して実行した**。
- フロントエンド（埋め込みに `web/dist` が要る。着手時は無かった）は `pnpm build` でビルドした。出力先はリポジトリ内の `web/dist/`（`.gitignore:41` で無視される）。**あわせて `web/tsconfig.tsbuildinfo`（これも ignored）が生成された。** 追跡ファイルは変わっていない（末尾を参照）。この 2 つは消していない。
- 実行したコマンド:
  ```
  cd /home/user/combomgr/web && pnpm build            # rc=0、24.7 秒（vite の chunk サイズ警告のみ）
  cd /home/user/combomgr && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 \
    go build -tags=embed_web -ldflags="-H=windowsgui" \
    -o /tmp/claude-0/-home-user-combomgr/5e7a9474-58ad-5057-a4e4-c839f93cb7f3/scratchpad/build/tacpendium-windows-amd64.exe ./cmd/tacpendium   # rc=0
  stat -c '%s %n' <exe>
  python3（struct で e_lfanew を 0x3C から読み、オプショナルヘッダ開始 = e_lfanew+24、Subsystem = そこから +68 の u16）
  ```
- ツールチェーン: `go1.26.8 linux/amd64`
- **結果:**
  - サイズ: **23,405,056 バイト**
  - PE: `MZ` ／ `e_lfanew=0x80` ／ シグネチャ `PE\0\0` ／ Machine `0x8664`（amd64）／ オプショナルヘッダの magic `0x20b`（PE32+）／ **Subsystem = 2（GUI、`IMAGE_SUBSYSTEM_WINDOWS_GUI`）**
- 外部サービスへは送っていない（アップロードも問い合わせもしていない）。

### D-3 利用者向けの案内（SmartScreen・ウイルス対策の警告）

検索語: `grep -niE 'SmartScreen|ウイルス|Defender|誤検知|警告|antivirus|署名'`

- `docs/usermanual/dist-readme.txt`: **SmartScreen の警告や、ウイルス対策ソフトが exe を検知・隔離したときの案内は無い。** 当たったのは、LAN 接続で**着信が遮られる**ときの対処だけ:
  - 131 行「確認してください(最も多い原因はファイアウォール/ウイルス対策ソフトです)。」
  - 138 行「【1】ファイアウォール / ウイルス対策ソフトの許可(最頻出の原因)」
  - 141/143 行「・Windows Defender ファイアウォールの場合:」「→「Windows Defender ファイアウォールを介したアプリまたは機能を許可」」
  - 151 行「※重要: サードパーティ製のウイルス対策/セキュリティソフト(例: Norton、」
  - `SmartScreen`・`誤検知`・`署名` は 0 件。
- `docs/usermanual/tacpendium-readme.html`: **該当する案内は無い。** 当たった `警告` 4 件（510・549・760・866 行）は、どれもアプリ内の重複・タグ削除・CSV・ステップ除外の警告で、ウイルス対策とは関係ない。`SmartScreen|ウイルス|Defender|誤検知|署名` は 0 件。
- `README.md`（リポジトリ直下）: 検索語はすべて 0 件。

### D-4 過去の記録（誤検知・SmartScreen・Avast・CyberCapture）

件数（コマンド付き）:
- `grep -rlE '誤検知|SmartScreen|Avast|CyberCapture' docs | wc -l` → **69 ファイル**（lint や検査の「誤検知」も含む）
- `grep -rhoE 'SmartScreen|Avast|CyberCapture' docs | sort | uniq -c` → **SmartScreen 23 ／ Avast 4 ／ CyberCapture 1**
- `grep -rho '誤検知' docs | wc -l` → **115**（大半は検査スクリプトの誤検知であり、ウイルス対策とは関係ない）

ウイルス対策・SmartScreen に関する記録（ファイル:行 ＋ 逐語の抜粋）:

| ファイル:行（節） | 逐語の抜粋 |
|---|---|
| `docs/human-notes/combmgr-prerelease-checklist.md:54-55`（B 群の表） | 「B1 \| コード署名の取得 \| 未署名バイナリは Windows SmartScreen で警告が出る。」／「B2 \| ウイルス誤検知対策 \| Avast 等への申請。Go の単一バイナリは誤検知されやすい。署名（B1）が先にあると通りやすい」 |
| `docs/design/requirements.md:395`（§7 フェーズ4 B 群） | 「- B2 ウイルス誤検知対策（Avast 等への申請）」 |
| `docs/design/02-architecture.md:1569`（§11.2 注記） | 「★★★限界として残るもの＝コード署名（`B1`）は付いていない。⇒ SmartScreen の警告は消えない。」 |
| `docs/change-notes/phase4/CHANGE-234-notification.md:49` | 「★★★コード署名（`B1`）は付いていない。⇒ SmartScreen の警告は消えない。」 |
| `docs/instructions/M32-overview.md:43-44`（B 群の表） | 「`B2` \| ウイルス誤検知対策 \| 「Avast 等への申請。Go の単一バイナリは誤検知されやすい。…」」 |
| `docs/instructions/M36-02-release-provenance-and-gate.md:37` | 「★★★`SmartScreen` の警告は消えない。⇒ 消すのが `B1` であり、本サブはそれをしない。」 |
| `docs/instructions/M36-01-release-archive-and-checksums.md:160` / `M36-overview.md:61` | 「★AV ベンダーへの誤検知申請（`B2`） \| ★開発者の手番」 |
| `docs/legal/combmgr-license-strategy-outline.md:367`（§10.6） | 「コード署名は費用対効果で判断（個人だと年額数万円規模、かつ新しい証明書は SmartScreen の警告がすぐには消えない）。」 |
| `docs/progress/progress-log.md:1166`（公開準備のセッション） | 「★ノートンの挙動（観測のみ）: rc の exe 実行時に一度検知で停止し、その後は動いた。rc に Authenticode 署名は付いていない（付けない判断済み）ので署名の効果ではなく評判ヒューリスティクス側の判断。」 |
| `docs/progress/phase4/M26-04-completion-report.md:506` | 「未署名バイナリは Windows SmartScreen で警告が出る」 |
| `docs/progress/phase4/m36-02-review.md:186` | 「❌ コード署名(Authenticode)は付いていません ⇒ SmartScreen の警告が出ます。」 |
| `docs/human-notes/future-notes/combmgr-update-strategy.html:351`（§11） | 「配布バイナリの実行制限（Gatekeeper/SmartScreen厳格化）は環境変化の影響を受けやすい。」 |
| `docs/human-notes/future-notes/archive/combmgr-release-checklist.html:399,407` | 「主要AV（Defender/ESET/Norton）で実機確認。SmartScreen・ファイアウォール・Defenderの挙動を把握。」 |
| `docs/human-notes/Memo_Someday.txt:343` | 「・[未] avastへ登録？誤検知対策。　／【2026-08-19】未対応（正式リリース前後）。」 |
| `docs/progress/phase3/M24-RESEARCH-01-report.md:345` | 「`SM-153` \| avastへ登録？誤検知対策。」 |
| `docs/handover/phase4-to-phase5-handover.md:34` | 「B2 ウイルス誤検知対策 \| B1 の後行条件。同じく後回し」 |
| `docs/process/parallel-board.md:581`（D-954） | 「`B2`＝設計卓の推しで確定……中身＝リリースごとの誤検知申請 ／ 説明書に警告時の対処 ／ 複数環境での実測。」 |
| `docs/process/parallel-board.md:582`（D-953） | 「開発者の実測＝「私の環境では検知、1 分ほどで起動」。」 |
| `docs/instructions/M41-RESEARCH-01-staleness-check.md`（1 件） | CyberCapture の 1 件はこの指示書の D-4 の文面（`CyberCapture` は他の docs に 0 件） |

**`b1-code-signing-deferred` の「友人の実測」**: **結果は記録されていない。**
- 行本体（`followup-backlog.md:2047`）: 「★★★あわせて実測が 1 件入る予定である＝リリース前に友人に使ってもらい、SmartScreen の警告が実際に出たか・どれだけ鬱陶しかったかを聞く（開発者）。……★n=1 だが、いまは 0 である」。状態欄は「★友人の実測が返ったら再評価」のまま。
- 探した場所と語: `grep -n '友人' docs/progress/progress-log.md docs/process/parallel-board.md docs/handover/followup-backlog.md | grep -iE 'SmartScreen|実測|警告|B1'`。当たるのは D-851（board 684 行）と followup 行本体だけで、結果の記録は無い。docs 全体の SmartScreen 23 件にも友人の実測結果は無い。
- 近いものとして、開発者自身の環境での観測が 2 件ある: ノートン（progress-log 1166 行）と D-953「検知、1 分ほどで起動」。

---

---

## §5 軸 E（ボード §4 の保留 8 件 ＋ `P-34`）

**★ボードは 1 文字も編集していない。** 行番号は `docs/process/parallel-board.md` の `HEAD` 時点のもの（§4＝1181 行）。

| ID | 題（短く） | 状態欄の逐語（先頭） | 判定 | 証拠 | 確認不能なら何が要るか |
|---|---|---|---|---|---|
| P-10 | セーフジャンプ定数のデータ形 | 「★★【生存・据置】（2026-09-05 仕分け＝`D-723`）。設計予約のまま動いていない（`M19-DESIGN-02` §9）。★フェーズ4 の射程に入っていない。」 | 生存 | `docs/handover/phase3/M19-DESIGN-02-suggestion-logic.md:84`（§9＝「設計予約＝MVP 実装外」）・`:93`（未決 (a)「セーフジャンプ定数のデータ形」）が未改訂。`safe_?jump` / `SafeJump` / 「セーフジャンプ」は `internal/` `web/src` `migrations/` `character_data/` `docs/design/` で 0 件。`internal/service/setplay/setplay.go` の関数は `Suggest` / `sanitize` / `computeMaxDepth` / `searchDepth` のみで第 2 受理規則は無い。§4 外の後続裁定も 0 件（board 内の出現は 808・1202 行のみ） | — |
| P-11 | `OKI_TECH_TYPE_LABELS` の i18n 化 | 「★★【生存・ただし実査が先】（2026-09-05 仕分け＝`D-723`）。★★`M24` は「UX 整理・i18n」を掲げたマイルストーンであり、本項がそこを通過したかどうかを設計卓は確認できない」 | 失効・解消済み | `web/src/constants/oki.ts:23-34`（「★★M24-07: 文言は locale が正典」＋ `OKI_TECH_TYPE_LABEL_KEYS`）。語は `web/src/locales/ja.json:970` / `en.json:970`（`"techType": {"neutral_tech": "Neutral tech", "back_tech": "Back tech"}`）。表示側は `ComboListFilters.tsx:98,506` と `VerifiedConditionsField.tsx:103,125` が `t(OKI_TECH_TYPE_LABEL_KEYS[...])`。`OKI_TECH_TYPE_LABELS`（`oki.ts:48`）は `jaLabel()` で ja.json から作る日本語の写しとして残るが、import 元は 0 件（出現はコメントのみ）。検査 `web/src/constants/label-keys.test.ts:105`。ただし「解消」を記した後続裁定・followup の更新は見つからない（followup `oki-tech-type-labels-not-i18n` は 1292 行で「未着手（実査が先）」のまま） | — |
| P-20 | 手入力データの誤りに関する利用者向け注記と報告導線 | 「★★【生存・行き先が決まった】（2026-09-05 仕分け＝`D-723`）。★★本項は「公開」そのものの射程である」 | 生存 | `SUPPORT.md` §2 の窓口は「脆弱性」「権利者・データの由来の問い合わせ」「バグ報告・要望＝Issues 閉」の 3 つで、データ誤りの報告窓口の行は無い。`README.md` / `README.txt` / `DATA-LICENSE.md` / `NOTICE` / `web/src/locales/{ja,en}.json` を「人手\|手入力\|誤りを含\|不正確\|inaccura」で走査して 0 件（`NOTICE:85` の「人手による実測」は依存一覧の話で別件）。`docs/design/requirements.md` / `05-screen-design.md` に「報告導線\|データの誤り」0 件＝FR 未起票 | — |
| P-23 | `chain-adjacency-across-units` 型 B を別サブとして起こす承認 | 「★★【生存】（2026-09-05 仕分け＝`D-723`）。★承認待ちのまま動いていない。」 | 部分 | **承認の前提は崩れている**：`docs/process/archive/parallel-board-rulings-M22.md:66` の **D-295**（2026-08-12）＝「（**P-23 の決着**・D-267 (1) の送り先）…M20 のサブにせず、第 3 のレーンも立てず、`update 波` の束へ送る…★**起票そのものは承認された**」。`docs/instructions/M20-overview.md:62` も同旨。**動いていない点は成立**：`internal/service/setplay/*.go` に「型 B」／同一照合値の費用最小集約の実装は無い（重複関連は `sanitize` の完全重複除去 `setplay.go:205` と VAL-S04 の `service.go:230` のみ）。`docs/handover/followup-backlog.md:288` は「未着手・M19 スコープ外」のまま | — |
| P-26 | `docs/handover/` 直下 vs `phase3/` の配置運用 | 「★★【生存・同じ問いがフェーズ4 で再演している】（2026-09-05 仕分け＝`D-723`）。★★`phase3-to-phase4-handover.md` は `docs/handover/` 直下にある。」 | 部分 | **状態欄が挙げた実例は失効**：`phase3-to-phase4-handover.md` は `docs/handover/phase3/` にある（commit `694833c` 2026-09-22「docs/handover 直下の完了済み資料 19 本を phase2/3/4 へ移す」、`docs/progress/cleanup-report-20260922.md:164,302,320`）。慣行も部分的に明文化：`.claude/commands/design_handover_report.md:42`（新規は直下・完了フェーズは `phase{N}/`）、`AGENTS.md` §10.Y（`docs/handover/phase{N}/` を仕分け先として名指し）。**問いそのものを決着させた裁定は見つからない**（board 内の P-26 出現は 808・1218 行のみ）。現行の `phase4-to-phase5-handover.md` は直下にあり、`docs/instructions/` には `phase4/` ディレクトリが無い（`phase1〜3` のみ）一方 `docs/progress/phase4/` はある＝ディレクトリ間の揺れは残る | — |
| P-34 | 「何も押さずに派生する技」27 件の列挙と表記の決定 | 「【2026-08-14 更新・D-357】★列挙は `M20-05` へ同梱した〔開発者回答 2026-08-14＝「同梱する」〕…⇒ 設計卓の手番は「列挙結果を受けて値を決める」ところから再開する。」 | 部分 | **値決め・投入は解消**：board 1163 行 **D-367**（2026-08-14「`P-34` の値を決めた。13 件へ…」・jp `departure_window_double_warp_od` は対象外）、1162 行 **D-368**（投入先＝`M20-06`）、2235 行 v2.107.0「§1.4 の `P-34` を決着へ」。実装＝`internal/seedgen/generate_m2002.go:221`（層 C-3）、`internal/seedgen/generate_m2006_test.go:76`（対象 18 件＝D-367 の 13 ＋ M14-03f の 5）、`internal/service/preset/custom_preset_priority_test.go`、`migrations/000008_data_seed_preset_aliases.up.sql:4218`（`'弧空', 'arc step'`）。`progress-summary.md:382`「M20-06（…＋ `P-34` の投入）…全 7 サブ完了」。**残る分**：D-367 が「値決めの対象ではない・CSV 補記」とした (b) 13 件のうち、少なくとも `character_data/guile.csv:64` `sonic_break`・`manon.csv` の `renverse_feint_*` 4 件・`grand_fouette_*` 3 件・`rashid.csv:41` `wall_jump` は HEAD でも `command` 列が空。§4 の状態欄は D-357 時点のまま更新されておらず取消線も無い | (b) 13 件の CSV 補記が P-34 の射程か別件かは D-367 が「別」とするが、それを受ける followup 行を今回特定できていない（設計卓） |
| P-50 | `FR702`（ゲームアップデート追従）の設計 | 「★★【2026-09-05 更新＝`D-724`】軸 9 が畳まれ、目的が確定した。」…「★残る欠落は 1 つ——どのマイグレがどのゲームバージョンのデータか、という対応がどこにも記録されていない。」 | 失効・解消済み | `migrations/000001_init_schema.up.sql:23`（`games.current_data_version` 既定 `'2026.08.03.01'`）・`:70`（`moves.last_changed_game_version`）・`:167`（`combos.baseline_version`）。影響コンボ判定は `internal/model/combo.go:314` / `affectedMoveCondSQL` と `internal/repository/combo/m28_02c_predicate_source_test.go`、ハンドラ試験 `internal/api/combo/m28_02a_handler_test.go`。`progress-summary.md` 532–540 行＝M28-02a/02b/02c 完了・受理、CHANGE-162（REQ-001 2.30.0 へ `FR702` as-built、board 462 行 `D-758`）、マイグレ払い出し `D-738`（board 436 行）。§4 行自体は D-724 時点のまま閉じられていない | — |
| P-51 | `move_derivations` の循環系を扱うか対象外か | 「【2026-09-05 追加＝`D-725`】開発者の指示〔逐語＝「循環系についてはそもそも扱うか、複雑なので対象外にするか決まっていない…」〕」 | 生存 | 決着の裁定は無い（board 内の P-51 出現は 149・806・1230・1997・2036 行で、いずれも追加／保留の記録）。`docs/design/03-data-model.md` に「循環\|自己参照」0 件（状態欄の「§3.20 は触れていない」が成立）。followup 1195・1197 行は「`P-51` の決着待ち」。親をたどるコードは `internal/service/setplay/service.go:720-748`（`newParentResolver`）の 1 段参照のみで、多段走査・`WITH RECURSIVE` は `internal/` 非テストコードに 0 件 | — |
| P-55 | 末尾群の「中」の順序を整える方式 | 「★★★フェーズ5 送り（2026-09-12 開発者裁定・`D-827`）。⇒ 「いったん保留としてフェーズ5 以降での対応とする」。」 | 生存 | `migrations/000001_init_schema.up.sql` に `display_order` / `sort_order` / `move_display_order` 0 件。`internal/repository/move/queries.go:29` は `ORDER BY m.id` のまま。`web/src` / `internal` に並び順の辞書・別テーブルの実装なし。`followup-backlog.md:1926` も「フェーズ5（未起票）」 | — |

---

## §6 想定外の発見・矛盾の事実指摘

**★判断ではなく事実として並べる（§0.3）。** 各項目の証拠は、同じ束の §1.2 の行、または軸 C・D・E の節にある。

### §6.1 統合者が確かめた横断の事実

1. **台帳の状態欄が「未着手」のままで、後の記録や実装が解消を示している行が多い。** 軸 A で `失効・解消済み` とした 88 行のうち、状態欄の先頭が「未着手」の行は §7 の表の 2 列目で確かめられる。★台帳の行の本文そのものに「【解消】」「取り消し線」が入っているのに状態欄だけが開のままの行もある（例＝L679 `calc-recipe-hash-three-implementations`、L629、L823、L384 / L385 / L387）。**⇒ `check-followup-backlog.sh` の `classify()` は状態列だけを見るため、これらの行は「開いている」に数えられる。**
2. **アーカイブと現行台帳の食い違い**——G-5 / G-6（軸 A 束 2）は、`docs/handover/archive/followup-backlog-M40.md:142` の D-570 の束ね行で閉じられている。それなのに、現行台帳の L213 / L214（§G）では「要観察」のまま開いている。一方、`M24-09c-completion-report.md` §6 はこの 2 件を「解消見込み」と書いている。
3. **`D-570`（束ね行と 9 件を同時に閉じた）は、閉じた 9 件をスラッグで名指ししていない。** そのため軸 B では、`e2e-flaky-isolation` / `e2e-shared-global-resource-parallel`（L344）/ `e2e-flaky-m18-03c-drainage`（L357）を「記録なし」とした（B-3 の「スラッグを名指しして」に当たらない）。同じ D-570 の行は、`e2e-sqlite-write-contention` を「未解消 2 件」の 1 つとして名指ししている。
4. **フェーズ4 のマイルストーンのクローズ報告は `docs/` に 1 本も無い。** `find docs -iname '*close*' -o -iname '*closure*'` の当たりは、`docs/handover/phase3/` の `M18` / `m19` / `m22` / `m23` / `m24` の 5 本と、関連する 2 本だけである。一方、`docs/handover/phase3/phase3-to-phase4-handover.md:229` は「フェーズ4 では、各 MS のクローズ報告に「この MS へ割り付けられた行がすべて処理されたか」の節を必ず置くこと」と書いている。
5. **設計書と実装の食い違い（本調査で当たったもの）**:
   - `docs/design/02-architecture.md` §6.3（1035-1036 行）: `snapshots/`・`VACUUM INTO`・10 世代・手動バックアップ／リストアを定める。→ 実装に無い（軸 C）。
   - `docs/design/02-architecture.md:1286-1287`: 公開 CSV の行でゲージ欄が空なら必ず失敗すると書く。→ 実装と `DES-006` `VAL-C15`（`CHANGE-216` 以後は 2 項目）はゲージを必須にしていない（軸 A 束 8）。
   - `docs/design/02-architecture.md:446`: PATCH/PUT の非対称を「意図した設計ではない」と書く。→ board `D-758` と台帳は「意図された仕様」で決着している（軸 A 束 7・L1358）。
   - `docs/design/requirements.md:458-459`: 「前提文書を最新バージョンに更新する」と規定する。→ `D-550` の「版数は書かない」と食い違う（軸 A 束 4）。
6. **ボード §4 の行が、決着・実装の後も更新されていない**（`P-34` / `P-50` / `P-11`）。board 61 行の状況ブロックには「保留は `P-50` の 1 件〔開発者判断待ち〕」が残っている（軸 E）。

### §6.2 軸 A の調査束ごとの発見（調査エージェントの記録をそのまま載せる）

#### 軸 A 束 1

- **旧 ID `F12-7` が重複している。** 本表 L82 の `F12-7` は「配布形態の決定」だが、`docs/handover/archive/followup-backlog-M20.md` L18 の `F12-7` は「データ保護・エクスポート・破壊的 FS 操作監査」（完了）。phase2 `followup-backlog.md` の §F12-7 も後者の内容。同じ旧 ID で別の論点を指している。
- **`F12-4` にも同じ衝突がある。** 本表 L81 はラッシュ技の E2E だが、`archive/followup-backlog-M20.md` L17 の `F12-4` は「メタデータ入力の安定 test-id 整備」（M15-01 で完了）。phase2 handover L86/L87 では両方が F12-4 の下に F-1／F-2 として並んでいる。
- **§A の状態欄は古いまま。** ⑨⑪⑬⑥ の状態は「未着手」だが、M15-overview v1.2.0 と M16-overview v1.2.8 は M15-07 を M16-06／M16-07 に移して完了扱いにしており、コードにも着地している（上表）。⑭⑮ など M15 分も同様で、`m15-to-m16-handover.md` L40 は完了と明記している。
- **L80 の SA 表記はエディタ全体が ja 専用であることと関係する。** `web/src/constants/oki.ts` のコメントに「i18n を通らない画面(エディタ / PDF・画像出力)向けの日本語の写し」とあり、エディタは設計上 i18n を通らない面として扱われている。本行が「純 i18n＝CHANGE 不要」としている前提と、このコード上の扱いとの関係は台帳に書かれていない。
- **G-1 の「現 seed 実測 0 件」は単独形（5＋ボタン 1 つ）に限れば今も成り立つ。** ただしニュートラル起点の同時押し形 `5LP+LK`（zangief の前投げ）と `5/6LP+LK`（31 件）はすでに索引にある。FE 側の契約（ニュートラルは数字なし）では、この形のキーは引けない。投げは `COMMON_MOVE_CODES`（`throw_forward` など）のボタン経由で入力されるため、実害があるかどうかは確認していない。
- **⑭ は「灰色固定」ではなくなったが、固定色であることは変わらない。** タグをその場で作る経路（`useTagSelectorForm.ts` L13）は、今も色を選べずに `DEFAULT_TAG_COLOR`（blue）の固定。選べるのは管理画面のダイアログ（`TagFormDialog`）だけ。
- **⑦ で物理入力にジャンプ系が無い。** `web/src/features/physical-input/*.ts` を `jump` で grep すると 0 件（テスト以外）。ジャンプの move はボタン面（`CommonMovePanel`）からだけ入力できる。

#### 軸 A 束 2

- **G-5／G-6（L213・L214）の状態欄は「要観察」のまま。** 束ね行 `e2e-flake-seven-records-have-no-bundle-target` は D-570 で「束ねた 9 件をすべて閉じる」と決着しており、`docs/handover/followup-backlog.md` から `docs/handover/archive/followup-backlog-M40.md:142` へ退避されている。個別行が閉じられていない。
- **M24-09c 完了報告 §6 は G-5／G-6 相当（CO-021/022）の結末を「解消見込み」と書いている。** 機序も「(ii) 一般論に留まる…本サブは個別には実証していない」。これに対し束ね行（D-570）は「閉じる」としている。報告書と台帳とで確度の表現が違う。
- **G-12（L219）** の割付欄は「★★完了（M30-04・D-825）」なのに、状態欄は「据え置き」のまま。
- **G-14a（L221）** の状態欄は「指示書 未作成」のまま。実装（IntakeHelperPage.tsx・user-rules-storage.ts）とレビュー `docs/progress/phase3/m17-05d-review.md` は存在する。`docs/progress/progress-summary.md:339` は「progress-log に記録が無いサブが 4 件ある（M17-03 / M17-05a / M17-05c / M17-05d）」と記録している。M17-05d の完了報告は `docs/progress/` 配下の find（`-iname "*m17-05d*"`）ではレビューしか見つからなかった。
- **L384／L385／L387** はスラッグ注記に「★2026-08-16 完了＝D-419」とあるが、状態欄は「未着手」のまま。
- **L381**: 行は「テストで固定済み」とするが、テスト（`TestRepository_UpdateRecipeCache*`）は `internal/repository/combo/` 側にしか無い。`internal/repository` で `func Test.*RecipeCache.*(Version|UpdatedAt)` を grep すると setups 側は 0 件。DES-003:846 は setups 側も同型と明記している。
- **L345**: 行が名指しする `utils.ts` のほかに、同じ失効した前提（「プリセット未実装」）の注記が `web/src/features/combo/components/RecipeBuilder.tsx:189` にもある。
- **L347**: 行は「M21 の CHANGE ブロック 106〜111 は…追加ブロックの請求が要る」とする。一方 `shortcut.ts:24-26` は「D-370 の『操作の種別は 3 値。増やさない』は…恒久の上限ではない（D-377）」とし、実際に `command_mode` が 4 件目として加わっている。種別の数の上限はもう前提になっていない。
- **L382**: 行が挙げる `react-router-dom` moderate（M26-01 報告では GHSA-jjmj-jmhj-qwj2・`>=6.30.2 <=6.30.4`）は、HEAD の 6.30.6 では範囲外。一方、報告 §1.7 は同件の修正版を「`<0.0.0`（v6 系に修正版が存在しない）」と記録している。react-router 本体の 2 件は 6.30.6 でも範囲内（`<7.18.0`）。オフライン環境のため、HEAD で `pnpm audit` を再実行していない。
- **G-4（L212）**: 行は仮想コントローラの i18n を「M24 or 英語ロケール整備」へ送ると書くが、HEAD では全パネルが `t("controller.*")` 化されている。いつ i18n 化されたかは、このリポジトリの git 履歴（`-S'controller.panel'` がスカッシュ後の faca19a だけを返す）では特定できなかった。

#### 軸 A 束 3

- `internal/api/middleware/boundary_test.go:75` のコメントは「順序は `cmd/tacpendium/main.go:285-291` と同じ」と行番号を指しているが、HEAD の `e.Use` 列は `main.go:522-533` にある（行番号が失効）。
- `.github/workflows/pr-checks.yml:197` は「`Makefile:63`」を指しているが、HEAD の `test-go` は `Makefile:130-131` にある（行番号が失効。内容＝`-count=1` 欠落は今も正しい）。
- followup L456 は `internal/service/combo/service.go:597-599` → `:625` を根拠にしているが、HEAD の `UpdateWithKeyChange` は :852 から始まり、INSERT は :920 前後にある（行番号がずれた）。L458 が挙げる `handler.go:560` の `"database_busy"` も HEAD では :573 にある。
- 同じスラッグ `mycombo-status-update-fails-silently` が L473 と L475 の 2 行ある。L473 は状態列が「不発動で確定」で、L475 を正本と指している。
- `docs/progress/phase4/20260921-improvement-lane-b-completion-report.md:246` は `materialize-origin-lost-on-put` を「済」の語による誤ヒットとして挙げている。つまり状態の機械判定がこの行を「済」と誤読しうる形だった。コードは未解消（L564）。
- `phase3-to-phase4-handover.md:229` は「各 MS のクローズ報告に…節を必ず置くこと」と求めているが、`docs/` 配下にフェーズ4 のクローズ報告ファイルは 1 本も見つからない（`find docs -iname "*close*"`）。`phase4-to-phase5-handover.md:65-77` はクローズを裁定番号（例 `M36`=`D-927`）で記録している。
- `docs/process/20260923-phase5-sorting-first-pass.md` に、同じ行群を一次仕分けした表（例 :243, :289-291）が既にある。

#### 軸 A 束 4

- **L629 と L645 と L823 は ledger 上「開／判定不能」のまま**だが、行内に後から「解決＝`D-926`」「解消＝D-579」「一部解消＝D-521」が追記されている。状態の列が行本文の追記に追いついていない（L629 の状態列には「解決」の文言があるのに state=開 で抽出されている）。
- **L808 / L809 / L810** の 3 行（i18n の束）は `M24-07` が完了報告 §3 に slug 名入りで解消を記録している（`4c9d76e` は `character-selector-label-is-ja-fixed` を名指し）。それでも ledger 側は「未着手」のままで、割付も「フェーズ5」へ更新されている。割付の更新（D-646、2026-09-02）は M24-07 の完了より後なのに、解消が反映されていない。
- **L714** は M23-08 の段階では「どの画面にも API にも無い」が正しかった。その後 M23-07 が既存の `DELETE /api/combos/:comboId/setup-links/:setupId` をゴミ箱の行へ配線している。一方で同じ M23-07 の設計伝達レポートを受けた L729 は「行単位では M23-07 が解消した」と書いており、ledger 内の 2 行で認識が食い違っている。
- **L782 の是正方針と REQ-001 本文の矛盾**：設計書 7 冊は「前提文書に版数は書かない」へ移行済みだが、`docs/design/requirements.md:458-459` は今も「各設計書の「前提文書」セクションを最新バージョンに更新する」と規定している。
- **L807**：行の前提（`range === "filter"` のキャラ ID 手打ち）は `M24-06`（`D-605`・2026-08-30）で画面ごと廃止された。それでも行は 2026-09-02 の `D-646` で「フェーズ4」に割り付けられている。
- **L824 関連**：`web/playwright.config.ts` の `readDevBackendPort()` は E2E のポートを決めるためにリポジトリ直下の dev 用 `config.toml` の `port` を読む。「dev → E2E」の依存がポートの算出についてだけ残っている（コメントには意図した設計として書かれており、DB・既定キャラへの依存ではない）。
- **L677**：`CreateSetupInTx` の呼び元は新規コンボ作成（`internal/service/combo/service.go:416`、`newID` 配下）だけで、この場合は同じ親コンボのゴミ箱に行が存在しえない。VAL-S07 の判定条件（同じ親コンボのゴミ箱）から見ると、非対称が実際に表に出る経路がこの経路にあるかどうかはコードからは読み取れない（事実として記す）。

#### 軸 A 束 5

1. **L826: 台帳と CI 定義で「E2E を PR CI に載せない理由」が食い違っている。** `.github/workflows/pr-checks.yml:324-333` には「★★載せない理由は M24-09d(2026-08-30)で差し替わった…現在の理由: workers: 1 のため 4〜5 分かかる」と書かれ、旧理由（`reporter: dot` / retry の扱い）は失効扱いになっている。台帳 L826 は今も旧理由の「残り 2 条件」を課題として持っている。E2E 自体は `.github/workflows/nightly-crossbuild.yml:171` の `e2e:` job が回しており、:152 に「workers: 1 / retries: 1 / reporter: list をそのまま使い」と、`reporter: list` を意図して使っていると明記されている。
2. **L842: 本文にある切り出し先スラッグの綴りが実在の行と違う。** 本文は `csetup-unsaved-steps-cannot-use-recipetext` と書いているが、実在するのは backlog L971 の `setup-unsaved-steps-cannot-use-recipetext`（先頭の `c` が無い）。`csetup-` で grep しても当たるのは L842 本文だけ。
3. **L893: flag 状態の母数が 4 から 14 に増えている。** M24-12 の実査（4 件、`M24-12-completion-report.md:593`）以後、seed の `type":"flag"` は 14 件になった（`migrations/000003_data_seed_characters.up.sql`）。閉じる条件の母数が当時と一致しない。
4. **L869: 行のタイトルと残課題の軸がずれている。** タイトルは opponent_stance（相手の状態）だが、本文が「残る 2 値」とする `normal` / `counter` は hit_type（ヒット種別）の値である。どちらも HEAD では一致している。
5. **L956: 台帳にない部品がある。** `web/e2e/tsconfig.json`（`@playwright/test` 型つき、`include: ["./**/*.ts"]`）は存在するが、どの自動経路からも呼ばれていない。台帳本文（2026-08-30）はこのファイルに触れていない。
6. **L845: 実測で警告を再現した。** `ComboDetailPage.test.tsx` 等を実行すると、「uncontrolled to controlled」の警告が少なくとも 9 回出た（テストは緑）。

#### 軸 A 束 6

- **L1014（`seed-wave-per-wave-work-inventory`）は台帳と成果物が食い違っている。** 行の状態欄（2026-09-19 更新）は「★工程の棚卸しは未着手」と書いている。一方で `docs/progress/phase4/M14-RESEARCH-03-report.md` は 2026-09-01 付けで §0 #8「最低 13 段」と全数を数えている。さらに `character_data/seed-progress.md` L81 以降には、2026-09-02〜09-04 に M14-03f で補記された「手順に含まれていないもの」#5〜#11 がある。
- **L994（`co023-g15-not-fully-closed`）の (b) は、行を登録する前に解消していた。** 行（2026-08-30、M24-06 由来）は「(b)『候補:』先頭提示は射程外」として残している。しかし `IntakeHelperPage.tsx` L467 のコメントによれば、候補を先頭の optgroup に置く修正はそれより前の M20-07 で入っている。`followup-backlog.md` L223 の G-15 (b)「実質フォールバック」は古い実装を前提にした記述である。
- **L975 と L1028 について。** `SetupEditorPage` / `SetupCandidateList` / `SetupAccordionItem` と `CharacterSelector` は i18n 化が済んでいる。それでも台帳上は開いた行が 2 つ残る（`english-locale-incomplete-shipped` の状態欄は「開発者判断で据え置き」のまま）。一方、同じ種類の直書きが `PresetEditPage.tsx`（`t(` 0 件）、`SetupRecipeEditor.tsx`、`SetupInputRow.tsx` に残っている。
- **L997 について。** 行が書いた「トップレベル 100 テスト中 97 本」は、M33 でマイグレが統合された後は当てはまらない。HEAD では `internal/infra/migration` のトップレベル `func Test` は 79 本である。本環境の実測では、`cmd/tacpendium`（50.1s）と `internal/api/auth`（34.7s）が migration パッケージ（29.0s）より遅い。
- **L972 について。** `recipeDisplay.ts` のコメントには「followup は『4 種を 1 本へ』と書いていたが、意味が 2 群に分かれていた」とある。つまり実装側は、行の問題設定そのもの（4 種を 1 本へ）を採らず、意味の違う 2 群に分けて解消した。

#### 軸 A 束 7

- **L1358 について、設計書と台帳が食い違っている。** `docs/design/02-architecture.md:446` は今も「★これは `PUT`…との非対称であり、**意図した設計ではない**（`followup` `combo-baseline-not-advanced-on-patch`。割付＝`M28-02b`）」と書いている。一方、board `D-758` と followup L1358 の追記は「非対称は意図された仕様である」としている。DES-002 の記述が決着の前のまま残っている。
- **L1231 について、「画面に `HTTP 500: {…}` が出る」という前提は、編集画面の技選択の経路では確認できなかった。** `ComboEditor.tsx` は `movesQ` の `data` と `isLoading` だけを使っている（:986, :1092-1093, :1110）。`movesQ.error` と `movesQ.isError` を描画している箇所は 0 件なので、500 のときは生テキストではなく空の技一覧になる可能性がある。`fetchJSON` が生本文を詰める根本はそのまま残っている。
- **L1196 について、データ内部で親の扱いが揃っていない。** `nightshade_chaser`（id 1970）の派生表は親 `nightshade_pulse`（id 1968）を持っている（`000006…up.sql:152`）が、notes_tool は「紫煙追から派生」（自己参照）のままになっている。
- **L1188 の行の記述「18 ファイルが `Migrate(<数>)` を直書き」は、HEAD では当てはまらない。** M33 の統合で版数を直書きするテストは消え、`Migrate(` の直接呼び出しは環境変数駆動の 1 件だけになった。
- **L1348 の行が引く `docs/progress/M26-01-report.md:800` は、HEAD では `docs/progress/phase4/M26-01-report.md:800` へ移っている。** 同じコロン形を含む追跡ファイルも 1 件から 6 件へ増えた。さらに `REUSE.toml:37-39` のコメント「追跡ファイル中でコロン形…を含むのは `docs/progress/M26-01-report.md` の 1 件のみ」も、HEAD の実数と合わなくなっている。
- **L1277 について、行が名指しした GHSA-jjmj は 6.30.6 の時点で影響範囲から外れている。** 一方で、別の 2 件の advisory（修正版 `>=7.18.0`）が同じ「v6 系に修正なし」の性質で残っている。

#### 軸 A 束 8

- **DES-002 と実装が食い違っている（L1480 関連）**：`docs/design/02-architecture.md:1286-1287` は今も「消費ゲージが空の本登録行は、確定で必ず落ちる」「本登録として取り込むには消費ゲージ欄を埋める必要がある」と書いている。実装（`internal/service/validation/combo.go` `requiredPublishedFields`＝`damage` / `knockdownAdvantage` のみ）と `DES-006` の VAL-C15 行（`CHANGE-216` で 2 欄になった）はどちらもゲージを必須にしていない。
- **DES-006 VAL-C16 は採番済みなのに、実装は `VAL-RANGE` のまま**（L1361）。`combo.go:259-261` は `M37-01` がこれを「報告のみ」で据え置いたと書いている。
- **同じ flaky が 2 行で開のまま**（L1673 §CH と L1747 §CL）。L1747 の行内には「マージ後に 1 行へ畳むこと」とあるが、どちらも開のまま残っている。
- **`surfaceBuckets` の既定値を外す条件は成立済み**（L2000）。条件は「`M30-05` マージ後」で、`M30-05` の完了報告とレビュー（`docs/progress/phase4/M30-05-completion-report.md` / `m30-05-review.md`）は在る。それでも既定値 `"combo"` は残っている。
- **`seed-roster-loader-duplicated`（L1984）の統合条件も成立済み**。条件は「`M31-06` 着地後」で、`docs/progress/phase4/m31-06-review.md` は在る。それでもローダは 2 つのまま。
- **L1380**：後から PR checks に `make check-windows`（`M34-01`）が入ったため、「クロスビルドは PR で 1 度も走らない」は Windows のコンパイルに限っては成り立たなくなっている。`build-all`（3 OS のバイナリ生成）と E2E は PR に無い。
- **L1965**：実機確認の前提は独立した手順書ではなく、公開手順書 `public-release-runbook.md:217` のトラブルシュート行（ウィザードが出ない症状）の中に書かれている。

#### 軸 A 束 9

- **L2098 と L2453(4) は、`M33-03` の受理後も「未定」のまま閉じていない。** `M33-03-completion-report.md` §7.3 は述語を定めず、「新 DB に既にある行＝seed 行」という主キー照合の運用形を移行プロンプトに書いた。同報告 §7.1 によれば、`M33-03` の完了条件 §6-7（乾式で通る）とチェックリスト E-2 も開発者裁定により満たしていない。L2098 が「`M33-03` が決める必要がある」とした述語は、M33 がクローズした後も誰にも割り付けられていない。
- **L2098 は hybrid 表を 3 表**（`presets` / `users` / `tags`）と数えているが、`M33-03-completion-report.md` §7.3 は **4 表**（`preset_aliases` を追加）と数えている。
- **L2452 の「65 箇所」は過少だった。** `M33-03-completion-report.md` §3.1 は「`M33-02` の『65 箇所』式は stem 形を 20 件取りこぼす」と書き、同 §10 の対照表は「真の全数は 85・偶然正しいは 3 箇所」としている。
- **L2453(3) の既定 stem `000026_seed_moves_first_wave` は、HEAD の `cmd/seedgen/main.go` にまだ残っている。** 同ファイル :85 付近にある旧形式 stem の集合の要素として残る。挙動は `outDirFor()` が振り分けて是正したが、文字列そのものは消えていない。
- **L2317 のボタンは、裁定後も HEAD で `disabled` のままである**（`SettingsSectionData.tsx`）。したがって「失効・解消済み」は「問題提起が裁定で決着した」という意味であり、ボタンが押せるようになったわけではない。
- **L2368 の門の置き場は予告と一致しているが、`make release-archives` をローカルで打つ経路には今も門が無い。** `Makefile` から `check-manual-images.sh` への参照は無い。`release.yml:218` のコメントによれば、これは意図した形（「`make release-archives` そのものは塞がない(指示書 §3-2)」）である。
- `check-derived-docs.sh` を実行したところ、`docs-map.md`（9/1769 件）と `retrospective-digest.md`（1/1 件）に「陳腐化疑い」が出た。本表のどの行の範囲でもない。

### §6.3 軸 C・D の発見

1. **設計書の「危険操作前のスナップショット」は実装に無い。** DES-002 §6.3（1035-1036 行）は `snapshots/`・`VACUUM INTO`・10 世代・手動のバックアップ／リストアを定めているが、どれも実装に無い（C-1・C-4）。followup `backup-restore-buttons-disabled` が扱っているのは「手動」のほうだけで、「マイグレーション前の自動スナップショット」を名指しする行は、今回の grep の範囲（`pre-migration|auto-backup|rollback` で followup-backlog を検索）では見つからなかった。
2. **ウイルス対策の警告に関する利用者向けの章が消えている。** 旧 `docs/usermanual/combmgr-friend-readme.html`（最後の版は `4554e77`）には「05ウイルス対策ソフトの警告について」「個人が作った署名なしの単体アプリなので、ウイルス対策ソフトに誤って警告・隔離されることがあります（中身は安全です）。」（134・136 行）があった。M32-01 で `tacpendium-readme.html` へ改名・本文を差し替えた後の現行版には、これに当たる記述が無い（D-3）。M32-01 完了報告 99 行が旧版の 7 章の 1 つとして「アンチウイルス誤検知」を挙げている。
3. **アプリの版は手書きの定数である。** `internal/api/health/handler.go:11 const Version = "0.1.0"`。ビルドで版を埋め込む処理（`-ldflags -X`）も、リリースタグと照合する処理も無い（`grep -rn 'health/handler.go\|health.Version\|Version = ' .github scripts Makefile` の当たりは無関係な ps1 だけ）。更新通知を作るなら比較の起点になる値であり、事実としてここに記す。
4. `make build-*` は、どれもビルドの前に `pnpm build` を走らせ、リポジトリ内の `web/dist` を作り直す。ビルドするとリポジトリ内に gitignore 対象のファイルが増える（今回は `web/dist/` と `web/tsconfig.tsbuildinfo`）。
5. `release.yml` にコード署名（Authenticode）の段は無い（attestation・SHA-256・タグ署名の検証だけ）。これまでの記録（B1 は後回し）と一致している。

### §6.4 軸 E の発見

1. **P-23 の状態欄と D-295 が食い違っている。** D-295（2026-08-12、`docs/process/archive/parallel-board-rulings-M22.md:66`）が「P-23 の決着」「起票そのものは承認された」と記録しているのに、後の D-723 仕分け（2026-09-05、board 808・1215 行）は「承認待ち」として生存扱いにしている。一方 followup 288 行には「開発者の承認が要る」という起票時の文言が残っている。
2. **P-34 は §1.4 では決着済み（v2.107.0「§1.4 の `P-34` を決着へ」）なのに、§4 の行は D-357 時点の状態欄のままで取消線も無い。** `docs/process/20260923-phase5-sorting-first-pass.md:65` の「`P-34` は要確認」の原因はこれ。
3. **P-50 も同じ形。** M28-02a/02c で実装・受理済みだが、§4 の行は D-724 の文言のまま開いている。board 冒頭 61 行の状況ブロックにも「保留は `P-50` の 1 件〔開発者判断待ち〕」という古い記述が残っている。
4. **P-11 は、D-723 が求めた「`web/src` の走査」をすれば閉じられる状態。** M24-07 で i18n キー化されており、日本語の写しの定数 `OKI_TECH_TYPE_LABELS` は import 元が 0 件になっている（死んだ export の候補）。followup `oki-tech-type-labels-not-i18n`（1292 行）も未更新。
5. **P-34 の (b) の件と、テストのコメントが食い違っている。** `internal/seedgen/generate_m2006_test.go:84-92` は guile `sonic_break`・manon `renverse_feint_light`・marisa `tonitrus_od`・rashid `wall_jump` を「P-34 で値が未決」と書いている。D-367 はこれらを「値決めの対象ではない（CSV 補記）」とし、開発者から入力を受領済み（例：guile `sonic_break`＝`p`）と記録している。しかし HEAD の CSV では `command` 列が空のまま。
6. **P-51：実データでは自己参照が `move_derivations` に入っていない。** elena `lynx_whirl_od`（moves id 2815）は子としての行を持たず（`000006` の該当行は親として出る 275・286・297 行のみ）、`(n, n)` の自己参照行は 0 件。状態欄の「実在は確定している」はゲームの事実の話であり、DB 上は表現されていない。
7. マイグレは `000001`〜`000009` に再編済み（M33-02）。完了報告等が参照する `000076` / `000077` / `000104` などの番号は、HEAD の `migrations/` には存在しない。

---

## §7 設計卓への原稿（`followup-backlog.md` とボードの状態更新）

**★`followup-backlog.md` とボードは 1 文字も編集していない**（`D-838`）。**以下は「直す原稿を置いた」ものであり、「直した」ものではない**（playbook §4.20）。**★対象は `失効・解消済み` と `失効・前提消滅` の行だけ**（`生存` ／ `部分` ／ `確認不能` の行の状態は変えない）。

### §7.1 台帳の行（軸 A・93 行）

`現在の状態欄の先頭 40 字` は、`b03a18b` の台帳から、表の見出しで「状態」を含む列のセルを機械で抜いたもの（§0.2 の `build.py`。★強調記号 `**` は外してから 40 字で切った。切った位置で強調が閉じなくなるため）。更新案の証拠は、§1.2 の同じ行にある。

| スラッグ | 現在の状態欄の先頭 40 字 | 更新案 |
|---|---|---|
| `①`（L38） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `②`（L39） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `③`（L40） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `④`（L41） | 着手準備 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑤`（L42） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑥`（L43） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑦`（L44） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑧`（L45） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑨`（L46） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑩`（L47） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑪`（L48） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑫`（L49） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑬`（L50） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑭`（L51） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑮`（L52） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `⑯`（L53） | 着手可 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `F12-3/E-1`（L77） | ★★2026-09-02 再訂正（`D-635` ／ 計測点 `M-107`）。 | **失効・前提消滅**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `F12-7` (配布形態)（L82） | 方針確定 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `F12-8`（L83） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `F12-6`（L85） | 据え置き | **失効・前提消滅**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `G-4`（L212） | 据え置き | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `G-5`（L213） | 要観察 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `G-6`（L214） | 要観察 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `G-12`（L219） | 据え置き | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `G-14a`（L221） | 指示書 未作成（投入順は 05b → 05c → 05a → 05d） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `custom-preset-alias-en-editing`（L342） | ★方針決定済（実装待ち） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `updated-at-version-desync-on-recipe-cache`（L381） | ★仕様として確定（2026-08-16・D-413）。直すのではなく「そういうも | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `password-input-validation-missing`（L384） | 未着手（2026-08-16 開発者提起・方針確定） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `user-rename-ui-not-wired`（L385） | 未着手（2026-08-16 受理＝D-407） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `auth-logout-not-exposed-in-ui`（L387） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `instruction-total-counts-stale-at-start`（L455） | ★一次対応済み・機構化は未着手（★製造側は Plan Mode の実査で毎回検出 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `put-key-change-loser-gets-404-not-409`（L456） | ★404 が来ること自体は解消（画面側で扱い、断定しない文言にした）。★ただし「 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `code-facts-querykey-undercount`（L578） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `m24-ledger-requires-two-systems-to-close`（L579） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `e2e-post-combos-500-under-parallel`（L595） | 未着手 | **失効・前提消滅**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `readme-md-stale-license-and-goversion`（L629） | ★★【2026-09-21 解決＝`D-926`】実査で「ライセンス: 未定」は | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `e2e-preset-specs-race-across-workers`（L676） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `calc-recipe-hash-three-implementations`（L679） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `trashed-setup-link-unlinkable`（L714） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `design-doc-meta-prerequisite-versions-drifted`（L782） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `combo-export-character-id-is-raw-input`（L807） | 未着手 | **失効・前提消滅**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `tag-management-page-not-i18n`（L808） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `filter-value-labels-hardcoded-ja`（L809） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `character-selector-label-is-ja-fixed`（L810） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `val-c02-check-then-act-race-on-combo-create`（L823） | ★★起票済・投入可能 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `claude-md-e2e-isolation-claim-false-both-ways`（L824） | 開発者の手番 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `setup-recipe-display-not-through-shared-component`（L842） | ★(a) 解消・(b) 対象外・(c) 恒久制約 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `combo-detail-back-link-is-hardcoded`（L843） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `setup-val-s04-check-then-act-race`（L856） | ★★射程内・投入中 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `opponent-stance-vocabulary-split`（L869） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `virtual-controller-key-layout-not-like-real-pad`（L888） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `draft-allows-zero-step-recipe`（L889） | ★★起票済・投入可能（`M24-12` のマージ後） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `gauge-value-non-canonical-notation-round-trip`（L890） | ★実査待ち | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `tag-field-keyboard-unreachable`（L908） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `editor-validation-errors-unreachable-from-ui`（L937） | ★★設計判断待ち | **失効・前提消滅**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `editor-tab-badge-misroutes-setups-errors`（L938） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `combo-put-error-message-empty`（L943） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `empty-recipe-label-four-variants`（L972） | ★起票済（`D-608`・`CHANGE-147`） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `recipe-view-toggle-vocabulary`（L974） | ★起票済（`D-608`・`CHANGE-147`） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `setup-editor-page-hardcoded-ja`（L975） | ★起票済（`D-608`・`CHANGE-147`） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `trash-scoped-to-single-character`（L1013） | ★起票済（`D-619`・`CHANGE-148`） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `seed-wave-per-wave-work-inventory`（L1014） | ★★部分解消（2026-09-19・残キャラの件は解消。★工程の棚卸しは未着手） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `ground-dash-label-split-two-ways`（L1015） | ★起票済（`D-619`・`CHANGE-148`） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `gofmt-not-in-pr-checks`（L1029） | ★起票済（`D-619`・`CHANGE-148`） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `combo-labels-normal-counter-split`（L1030） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `migration-version-literals-in-tests`（L1188） | ★★今回分は修正済み（2026-09-05・`tmp/drop-000012`  | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `od-variant-active-without-od`（L1200） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `sd-020-od-variants-two-surfaces`（L1212） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `code-facts-missing-field-requirement`（L1217） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `combo-carry-distance-record`（L1263） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `readme-txt-placement`（L1326） | ★方針は決着（2026-09-06・`D-743`） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `release-zip-missing-license-files`（L1346） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `seed-data-copyright-claim-over-third-party-material`（L1347） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `combo-baseline-not-advanced-on-patch`（L1358） | 未着手 ★★【2026-09-06 決着＝`D-758`】このままでよい（開発者 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `rights-holder-contact-channel-missing`（L1376） | ★★差し替え済み（2026-09-11・`M26-03`）。⇒ 残るのは実アドレ | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `old-csv-published-import-requires-gauge-values`（L1480） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `combo-list-column-order-unreviewed`（L1493） | 未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `special-family-ui-misses-state-variants`（L1624） | ★★未着手・公開との優先度＝中（入力できない技が 291 件あるのは実害だが、未 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `special-family-plain-loads-but-od-does-not`（L1746） | ★★未着手・優先度 高（★`M30-03` の完了条件） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `migration-full-descent-orphans`（L1836） | ★未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `perfect-variant-naming-split-prefix-vs-suffix`（L1982） | ★★★起票済み（`M30-07`・2026-09-12・`D-836`）。⇒ 開 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `m30-07-intentionally-breaks-m30-05-and-06-floors`（L2016） | ★指示書へ反映済み（2026-09-12・`D-846`。⇒ `M30-07`  | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `m32-02-must-remove-provisional-wording`（L2035） | ★★指示書へ反映済み（2026-09-12・`D-847`。⇒ `M32-02` | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `m33-02-sqlite-sequence-traps`（L2099） | 未着手（★指示書を書くときに完了条件へ入れる） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `settings-backup-restore-buttons-disabled-in-release`（L2317） | ★★【2026-09-21 裁定済み＝`D-926`】現状のまま公開を許容する。 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `macos-artifact-name-asymmetry`（L2324） | ★★★裁定＝案 (a) で決着（2026-09-17 開発者）。⇒ 設計書のアー | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `release-gate-missing-before-publishing`（L2368） | ★未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `release-manual-gitkeep-bundled`（L2428） | ★★★`M38-03` で先に閉じていた（2026-09-20 確認＝`D-91 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `migration-license-check-blind-to-write-target-when-data-named`（L2449） | ★未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `m33-02-history-and-golden-tests-red-until-m33-03`（L2450） | ★未着手（★`M33-03` の入力） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `reuse-frozen-table-removal-invalidates-three-design-doc-lines`（L2451） | ★★部分解消（設計書 3 か所は対処済み） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `m33-production-source-stale-migration-number-refs`（L2452） | ★未着手 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |
| `lane-d-lessons-to-retrospective`（L2662） | 未着手（2026-09-22 起票・`D-939`） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 A）。証拠＝§1.2 の同じ行 |

**★軸 B の `解消の記録あり` 19 行・`矛盾` 12 行は、ここに含めない。** 軸 B はコードを読まないふるいであり（B-4）、失効を確定させたものではない。**⇒ これらは、後続の実査で最初に当たる候補である（§2.2）。**

### §7.2 ボード §4 の行（軸 E・2 件）

| ID | 現在の状態欄の先頭 40 字 | 更新案 |
|---|---|---|
| `P-11` | ★★【生存・ただし実査が先】（2026-09-05 仕分け＝`D-723`） | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 E）。`M24-07` で i18n キー化された（`web/src/constants/oki.ts` の `OKI_TECH_TYPE_LABEL_KEYS`、各画面は `t(...)` で引く）。日本語の写しの定数 `OKI_TECH_TYPE_LABELS` を import している箇所は 0 件。followup `oki-tech-type-labels-not-i18n`（1292 行）も同じ事実で更新できる |
| `P-50` | ★★【2026-09-05 更新＝`D-724`】軸 9 が畳まれ、目的が確定した。 | **失効・解消済み**（2026-09-23・`M41-RESEARCH-01` 軸 E）。`games.current_data_version` ／ `moves.last_changed_game_version` ／ `combos.baseline_version`（`migrations/000001_init_schema.up.sql` の 23 / 70 / 167 行）が在る。影響するコンボの判定述語は `affectedMoveCondSQL`。`M28-02a/b/c` は完了・受理済み（`CHANGE-162` / `D-758` / `D-738`）。★board 61 行の状況ブロック「保留は `P-50` の 1 件」も同じ事実に当たる |

### §7.3 新しい起票の依頼（§J の必須 5 フィールドの原稿）

**「登録した」ではなく「登録を依頼する」。** 本調査で、台帳に行が無いことを確かめた事実だけを挙げる。

| ID | 発生元 | 未解消の理由 | 再開に必要な条件 | 記録日・状態 |
|---|---|---|---|---|
| `des002-snapshot-before-migration-unimplemented`（案） | `M41-RESEARCH-01` 軸 C（§3 C-1・§6.1-5） | `DES-002` §6.3 は、マイグレ前の自動スナップショット（`snapshots/`・`VACUUM INTO`・10 世代）を定めている。実装に無い。台帳でこれを名指しする行は、`grep -nE 'pre-migration\|auto-backup\|rollback\|snapshot' docs/handover/followup-backlog.md` の範囲では見つからなかった（手動のほうは `backup-restore-buttons-disabled` が扱っている） | アップデート戦略の軸で、設計書の側を直すか実装するかの方向が決まること | 2026-09-23・起票依頼（未登録） |
| `av-warning-chapter-dropped-from-usermanual`（案） | `M41-RESEARCH-01` 軸 D（§4 D-3・§6.3-2） | 旧 `combmgr-friend-readme.html`（最後の版は `4554e77`）の「05ウイルス対策ソフトの警告について」の章が、`M32-01` の差し替え後の `tacpendium-readme.html` には無い。`dist-readme.txt` ／ `README.md` にも案内は無い | 誤検知（`B2`）の軸で、利用者向けの案内の要否が決まること | 2026-09-23・起票依頼（未登録） |
| `design-docs-contradict-settled-rulings`（案） | `M41-RESEARCH-01` §6.1-5 | `02-architecture.md:1286-1287`（ゲージの必須）／ `:446`（PATCH/PUT の非対称）／ `requirements.md:458-459`（版数）が、後の裁定・`CHANGE`・実装と食い違ったまま残っている | 設計担当が各 `CHANGE` で設計書本体を直すこと（製造は設計書を編集しない＝`AGENTS.md` §8） | 2026-09-23・起票依頼（未登録） |

---

## §8 停止時の記録

**該当なし。** A-6 のタイムボックス停止は起きていない（軸 A の 217 行はすべて判定し、`未着手` は 0 件）。

---

## §9 教訓（`retrospective-log` 行き。★設計卓は読まなくてよい）

1. **並列の調査エージェントに渡す母集団ファイルは、行の本文を切り詰めない。** 軸 B の候補ファイルでは、台帳の行を 1,200 字で切った。そのため、状態欄が読めない行が出た（L792 / L874 の 2 行。どちらも `記録なし` で、結果には影響しなかった）。
2. **エージェントの件数は、出力の表から数え直す。** 軸 A の 1 束は報告の件数表で行の割り振りを誤った（本文で自己訂正あり）。別の 1 束は、表から 1 行（L679）を落としていた。**⇒ 統合時に「入力の行番号の集合 = 出力の行番号の集合」を機械で照合して、はじめて見つかった。**
3. **束ね行で閉じた裁定（`D-570` 型）は、閉じた行をスラッグで名指ししないと、後の文書ふるいで拾えない。**

---

## 付録 B. 軸 B で `記録なし` とした 517 行

`台帳外の言及` は、§0.2 の `axisB.py` の境界付き固定文字列検索での当たり行数（台帳・一次分け・`docs/handover/archive/` を除く）。0 の行は、台帳の外にスラッグへの言及が無い。

| 行 | スラッグ | 台帳外の言及 | 言及ファイル数 |
|---:|---|---:|---:|
| 84 | `F12-5` | 5 | 4 |
| 105 | `M14-a` | 0 | 0 |
| 106 | `M14-b` | 0 | 0 |
| 107 | `M14-c` | 4 | 3 |
| 108 | `M14-d` | 5 | 2 |
| 109 | `M14-e` | 0 | 0 |
| 110 | `M14-f` | 0 | 0 |
| 111 | `M14-g` | 2 | 2 |
| 119 | `M14-03a-backfill→M14-03b` | 0 | 0 |
| 120 | `【配布blocker】M14-03bclean-DBseed` | 0 | 0 |
| 121 | `M14-03b-seed` | 1 | 1 |
| 122 | `M14-03b-dash-canonical` | 0 | 0 |
| 123 | `M14-03b-target-combo-passthrough` | 0 | 0 |
| 124 | `M16-06-notation-followup` | 9 | 4 |
| 125 | `M14-03b-custom-states-stock` | 7 | 6 |
| 127 | `fe-e2e-throwaway-db` | 9 | 6 |
| 128 | `pre-dist-e2e-clean` | 21 | 11 |
| 129 | `NFR406-phase-change` | 0 | 0 |
| 130 | `M14-03-is-projectile-backfill` | 25 | 19 |
| 131 | `M14-03-dash-total-backfill` | 11 | 11 |
| 132 | `doc-version-footer-drift` | 3 | 2 |
| 133 | `seedgen-header-provenance` | 9 | 8 |
| 134 | `【未seed波の必須前提】未seedキャラはcharactersに存在しない` | 0 | 0 |
| 135 | `残キャラ網羅表` | 13 | 5 |
| 157 | `M13-i` | 22 | 11 |
| 158 | `M13-j` | 14 | 9 |
| 210 | `G-2` | 92 | 50 |
| 211 | `G-3` | 116 | 58 |
| 215 | `G-7` | 32 | 17 |
| 216 | `G-8` | 40 | 20 |
| 217 | `G-9` | 36 | 19 |
| 248 | `M19-air-only-exclusion` | 12 | 7 |
| 249 | `M19-safejump-constant` | 2 | 2 |
| 250 | `M19-setup-only-filter` | 3 | 3 |
| 251 | `M19-whiff-recovery-filler` | 0 | 0 |
| 252 | `M19-flag-semantics-drift` | 12 | 9 |
| 253 | `M19-code-naming-inconsistency` | 0 | 0 |
| 254 | `M19-nonattack-target-exclusion` | 0 | 0 |
| 255 | `moves-frame-model-chain-cancel` | 0 | 0 |
| 256 | `moves-frame-model-startup-basis` | 1 | 1 |
| 257 | `setplay-condition-structuring` | 0 | 0 |
| 258 | `des-version-log-body-audit` | 14 | 8 |
| 259 | `move-derivations-explicit-delete-on-reseed` | 14 | 11 |
| 260 | `csv-edit-vs-golden-divergence` | 33 | 13 |
| 261 | `is-projectile-middle-version-cohort` | 7 | 6 |
| 262 | `fk-enforcement-per-connection` | 24 | 16 |
| 263 | `opponent-state-prerequisite-moves` | 5 | 3 |
| 264 | `custom-states-head-terminus` | 0 | 0 |
| 265 | `followup-backlog-symbol-vs-slug` | 3 | 3 |
| 266 | `seedgen-new-column-emission` | 7 | 4 |
| 267 | `fastest-unreachable-c-type-naming-gap` | 4 | 4 |
| 268 | `supp001-section5-split` | 4 | 4 |
| 269 | `instruction-id-vs-document-id` | 3 | 3 |
| 270 | `csv-db-new-column-divergence` | 1 | 1 |
| 271 | `overview-section7-inventory-cleanup` | 4 | 3 |
| 272 | `des003-status-line-emphasis-imbalance` | 1 | 1 |
| 273 | `meta-version-cell-accumulates-history` | 0 | 0 |
| 274 | `board-ruling-measurement-values-errata` | 5 | 2 |
| 275 | `punishfinder-standalone-exclusion-redesign` | 9 | 7 |
| 276 | `r6-parent-step-consistency-warning` | 9 | 7 |
| 277 | `tp02-chain-cancel-total-remaining` | 6 | 6 |
| 278 | `gc2-thunder-kick-parent-reference` | 7 | 5 |
| 279 | `notation-expansion-multiple-parents` | 7 | 6 |
| 280 | `setup-result-unverified-label` | 9 | 6 |
| 281 | `combos-query-error-code-split` | 14 | 8 |
| 282 | `instruction-change-column-lacks-subject` | 3 | 3 |
| 283 | `setup-create-invalid-value-status` | 6 | 5 |
| 284 | `combo-put-ignores-setups` | 7 | 5 |
| 285 | `combo-create-response-setups-unused` | 3 | 3 |
| 286 | `confirmed-conditions-hint-wording` | 5 | 3 |
| 287 | `verified-conditions-field-duplication` | 2 | 2 |
| 288 | `chain-adjacency-across-units` | 15 | 10 |
| 289 | `parent-dependent-frame-variance` | 8 | 8 |
| 290 | `setplay-limitation-notice-grouping` | 0 | 0 |
| 291 | `emphasis-flanking-violations` | 1 | 1 |
| 303 | `e2e-sqlite-write-contention` | 23 | 15 |
| 304 | `e2e-flaky-isolation` | 23 | 15 |
| 305 | `global-nav-item-limit` | 7 | 6 |
| 306 | `hit-type-named-constants` | 23 | 12 |
| 328 | `rush-original-move-code-typo` | 27 | 15 |
| 329 | `numeric-aerial-vs-crouching-collision` | 28 | 21 |
| 330 | `di-injection-missing-detection` | 6 | 5 |
| 331 | `notation-recompute-combo-cache-tx-read-asymmetry` | 16 | 10 |
| 334 | `command-hold-two-levels-indistinguishable` | 7 | 7 |
| 336 | `physical-input-action-kind-location` | 2 | 2 |
| 337 | `gamepad-recipe-readout-rename` | 4 | 4 |
| 338 | `seedgen-down-over-deletion` | 3 | 3 |
| 339 | `alias-text-en-display-and-reverse-lookup-unimplement` | 0 | 0 |
| 340 | `rush-desert-storm-1hits-naming` | 13 | 9 |
| 344 | `e2e-shared-global-resource-parallel` | 57 | 29 |
| 346 | `gamepad-multiple-pad-switching` | 4 | 3 |
| 348 | `baseline-list-snapshot` | 2 | 2 |
| 349 | `e2e-flaky-combo-post-500` | 36 | 18 |
| 350 | `check-browser-storage-keys-stderr-syntax-error` | 10 | 8 |
| 351 | `distribution-existing-db-migration-failure` | 3 | 3 |
| 352 | `cloud-e2e-browser-mismatch` | 16 | 12 |
| 353 | `archive-resolved-index-line-breaks-emphasis-check` | 2 | 1 |
| 354 | `md-emphasis-baseline-per-lane-drift` | 6 | 5 |
| 355 | `e2e-suite-rewrites-config-toml-comments` | 16 | 11 |
| 356 | `config-toml-example-port-mismatch` | 4 | 3 |
| 357 | `e2e-flaky-m18-03c-drainage` | 13 | 8 |
| 358 | `§Jへの索引3件` | 0 | 0 |
| 380 | `config-toml-example-vs-supp001-5-8` | 8 | 7 |
| 383 | `govulncheck-not-installed` | 19 | 10 |
| 386 | `user-delete-not-provided` | 5 | 5 |
| 388 | `startup-serial-roundtrips` | 2 | 2 |
| 389 | `header-nav-links-not-i18n` | 1 | 1 |
| 390 | `wizard-step-file-naming-drift` | 2 | 2 |
| 407 | `e2e-m18-03b-uniqueness-key-mismatch` | 2 | 2 |
| 421 | `auth-setpassword-toctou` | 7 | 7 |
| 423 | `auth-unprotected-paths-are-method-agnostic` | 5 | 5 |
| 425 | `combo-deps-adapter-stale-comment` | 2 | 2 |
| 457 | `tag-delete-cascades-combo-tags-without-version-bump` | 3 | 2 |
| 474 | `raw-error-body-shown-in-generic-error-display` | 5 | 5 |
| 476 | `duplicate-warning-lacks-link-to-existing-combo` | 7 | 6 |
| 480 | `trimspace-charset-differs-go-vs-js` | 2 | 2 |
| 499 | `cors-allowed-headers-omits-x-user-id` | 3 | 3 |
| 500 | `playwright-single-spec-needs-pw-executable-path` | 4 | 4 |
| 514 | `alias-dictionary-enrichment-blocked-by-one-alias-per` | 0 | 0 |
| 515 | `third-stage-order-guarded-by-single-synthetic-test` | 1 | 1 |
| 516 | `manufacturing-branch-base-lags-design-desk` | 2 | 2 |
| 518 | `config-update-network-payload-untested` | 3 | 3 |
| 519 | `settings-network-shows-primary-ip-only` | 1 | 1 |
| 520 | `e2e-fixture-duplication-settings-network` | 1 | 1 |
| 550 | `clean-clone-missing-toolchain-deps` | 18 | 10 |
| 551 | `app-build-check-conflates-load-failure-with-network` | 2 | 2 |
| 552 | `session-start-hook-cache-behavior-unknown` | 5 | 4 |
| 553 | `check-doc-inventory-types-missing-improve-lane` | 3 | 2 |
| 554 | `sqlite3-cli-absent-for-adhoc-db-inspection` | 2 | 2 |
| 565 | `permanent-delete-cascade-untested` | 4 | 3 |
| 566 | `dev-db-absent-in-cloud-session` | 8 | 5 |
| 594 | `superseded-row-visibility-splits-by-connection` | 2 | 2 |
| 626 | `deps-upstream-stale-5` | 1 | 1 |
| 627 | `des002-macos-arch-mismatch` | 13 | 9 |
| 628 | `nightly-artifact-is-not-distribution` | 1 | 1 |
| 630 | `gh-auth-widens-claude-api-surface` | 1 | 1 |
| 675 | `check-progress-log-index-false-green` | 6 | 5 |
| 678 | `checklist-vs-review-after-fill-conflict` | 1 | 1 |
| 680 | `duplicate-key-select-sql-duplicated` | 1 | 1 |
| 695 | `resolve-setup-recipe-wrapper-still-unused` | 4 | 3 |
| 746 | `pre-save-check-cost-on-realtime-and-import` | 4 | 3 |
| 763 | `combo-list-filters-key-readers-expanded` | 4 | 3 |
| 792 | `character-down-migrations-orphan-user-combos` | 13 | 8 |
| 793 | `check-progress-log-index-substring-false-green` | 5 | 4 |
| 794 | `config-save-fsync-untested` | 4 | 3 |
| 795 | `inline-insert-consolidation-remaining` | 5 | 4 |
| 811 | `searchable-select-aria-controls-points-to-dialog` | 4 | 3 |
| 844 | `memo-shown-twice-on-detail` | 3 | 2 |
| 857 | `tag-duplicate-constraint-not-translated` | 4 | 3 |
| 858 | `sqlite-busy-translation-remaining-paths` | 10 | 8 |
| 859 | `combo-duplicate-key-predicates-duplicated` | 4 | 3 |
| 870 | `opponent-stance-label-too-vague` | 6 | 5 |
| 871 | `sa-gauge-unit-suffix-split` | 12 | 9 |
| 872 | `field-labels-start-side-mismatch` | 4 | 3 |
| 874 | `setup-editor-not-on-shared-editor-parts` | 28 | 16 |
| 875 | `move-category-system-label-review` | 4 | 3 |
| 876 | `test-only-dom-marker-ledger` | 4 | 3 |
| 891 | `drive-gauge-half-step-invariant-removed` | 2 | 1 |
| 892 | `custom-states-flag-widget-changed-to-buttons` | 1 | 1 |
| 894 | `sa-gauge-unit-suffix-split` | 12 | 9 |
| 907 | `editor-plain-navigate-remaining` | 4 | 3 |
| 909 | `mock-presentation-timing-vs-plan-mode` | 7 | 6 |
| 910 | `editor-number-arrow-keys-do-not-advance` | 6 | 5 |
| 911 | `combo-editor-basic-fields-draft-toggle-prop-dead` | 5 | 4 |
| 913 | `combo-editor-stale-revert-comment` | 6 | 5 |
| 925 | `setup-to-combo-navigation-by-last-move` | 11 | 6 |
| 926 | `meaty-hit-not-modeled-in-combo` | 2 | 1 |
| 927 | `combo-list-lacks-starter-move-filter` | 2 | 1 |
| 939 | `val-dup-adapter-wiring-unobserved` | 4 | 3 |
| 942 | `csv-import-failed-to-fetch-unreproduced` | 5 | 4 |
| 944 | `gofmt-not-machine-checked` | 3 | 2 |
| 978 | `review-checklist-target-field-missing` | 2 | 1 |
| 988 | `export-cross-character-bulk-lost` | 2 | 1 |
| 990 | `backup-restore-buttons-disabled` | 12 | 9 |
| 991 | `draft-not-restorable-by-roundtrip` | 2 | 1 |
| 998 | `nightly-e2e-ci-mitigations-unverified` | 4 | 3 |
| 999 | `template-exclusion-is-currently-a-no-op` | 2 | 1 |
| 1000 | `review-report-path-mismatch` | 3 | 2 |
| 1001 | `des006-section-number-in-three-docs` | 2 | 1 |
| 1017 | `m24-10-is-a-gap` | 2 | 1 |
| 1032 | `instruction-ledger-stale-counts-m24-07` | 3 | 2 |
| 1033 | `m24-07-review-report-path` | 2 | 1 |
| 1045 | `querykey-flattening-would-change-behavior` | 2 | 1 |
| 1047 | `stale-identifiers-after-querykey-unification` | 4 | 3 |
| 1048 | `instruction-ledger-stale-counts-m24-08` | 3 | 2 |
| 1050 | `commit-granularity-add-all` | 2 | 1 |
| 1098 | `main-lacks-graceful-shutdown` | 7 | 5 |
| 1099 | `bulk-rename-must-exclude-check-scripts` | 17 | 10 |
| 1100 | `no-single-verify-command` | 5 | 4 |
| 1101 | `no-periodic-lesson-lint-review` | 6 | 4 |
| 1102 | `code-facts-generator-drifts-with-refactor` | 6 | 5 |
| 1103 | `check-guard-cannot-see-partial-extraction` | 5 | 4 |
| 1104 | `playbook-has-no-retirement-turn` | 8 | 4 |
| 1105 | `playbook-does-not-know-its-own-checks` | 6 | 4 |
| 1106 | `progress-summary-section-numbering-disordered` | 2 | 1 |
| 1107 | `check-doc-inventory-except-only-references` | 2 | 1 |
| 1121 | `repo-folder-structure-cleanup` | 12 | 7 |
| 1122 | `archive-backlog-not-processed` | 10 | 7 |
| 1123 | `usermanual-not-written` | 14 | 7 |
| 1125 | `design-report-lesson-section-not-uniform` | 5 | 4 |
| 1126 | `instruction-template-port-check-command-broken` | 6 | 4 |
| 1127 | `public-docs-full-disclosure` | 4 | 3 |
| 1128 | `future-notes-inventory-before-phase4` | 2 | 1 |
| 1140 | `main-health-only-comment-stale` | 2 | 2 |
| 1141 | `code-facts-auth-routes-extractor-miss` | 1 | 1 |
| 1153 | `features-txt-overstates-modern-support` | 0 | 0 |
| 1154 | `oki-dr-checkbox-should-auto-pair` | 0 | 0 |
| 1156 | `migration-baseline-reevaluation-trigger` | 1 | 1 |
| 1157 | `m24-refactoring-proposal-comment-cleanup` | 0 | 0 |
| 1167 | `backfill-migration-does-not-catch-later-rows` | 4 | 3 |
| 1168 | `yasmine-custom-states-definition-missing` | 4 | 2 |
| 1169 | `movement-total-needs-measured-values-for-14` | 1 | 1 |
| 1170 | `setup-only-column-has-no-input-path` | 12 | 8 |
| 1185 | `character-display-names-have-no-repo-source` | 1 | 1 |
| 1186 | `seedgen-down-cannot-carry-wave-judgements` | 1 | 1 |
| 1187 | `migration-numbering-gap-is-silently-skipped` | 1 | 1 |
| 1189 | `normal-jump-attacks-have-no-parent-rationale` | 0 | 0 |
| 1191 | `character-sort-known-exceptions-doubled` | 0 | 0 |
| 1192 | `seedgen-header-provenance-note-drops-per-wave` | 0 | 0 |
| 1193 | `camy-od-hooligan-derivations-unregistered` | 8 | 5 |
| 1194 | `yasmine-mukha-od-strength-variants-unregistered` | 0 | 0 |
| 1195 | `elena-lynx-whirl-od-notes-self-reference` | 0 | 0 |
| 1197 | `alex-low-rush-retreat-self-registration-absent` | 1 | 1 |
| 1198 | `blanka-rolling-cannon-name-has-direction` | 0 | 0 |
| 1199 | `virtual-controller-move-labels-follow-preset` | 3 | 2 |
| 1202 | `virtual-controller-fake-lever` | 0 | 0 |
| 1213 | `required-fields-visual-only` | 4 | 3 |
| 1216 | `compare-dash-ambiguity` | 2 | 2 |
| 1230 | `m24-12-editor-rebuild-spec-3-fails` | 1 | 1 |
| 1235 | `import-order-baseline-stale` | 1 | 1 |
| 1236 | `e2e-single-spec-green-is-not-proof` | 0 | 0 |
| 1237 | `tag-selector-filter-skips-normalization` | 0 | 0 |
| 1238 | `tag-listbox-owned-element-is-generic` | 0 | 0 |
| 1249 | `check-enum-sync-misses-size-suffix` | 11 | 8 |
| 1250 | `opponent-size-constants-unused-in-production` | 2 | 2 |
| 1253 | `sustained-hit-as-separate-combo` | 0 | 0 |
| 1276 | `cc-by-4-agpl-compat-unverified` | 5 | 5 |
| 1278 | `report-class-subs-outside-index-check` | 6 | 4 |
| 1292 | `oki-tech-type-labels-not-i18n` | 2 | 1 |
| 1304 | `combo-detail-back-blank-screen-not-reproduced` | 1 | 1 |
| 1305 | `combo-detail-back-browser-button-still-hits-editor` | 3 | 3 |
| 1306 | `m24-12-editor-rebuild-case3-order-dependent` | 2 | 2 |
| 1308 | `csv-drive-damage-sign-flipped-across-versions` | 12 | 8 |
| 1322 | `check-doc-refs-misses-bare-filename-references` | 5 | 3 |
| 1323 | `datadir-copytree-drops-dir-permissions` | 1 | 1 |
| 1324 | `datadir-migrated-dir-perm-differs-from-fresh-install` | 1 | 1 |
| 1325 | `notice-acknowledgedat-omitempty-inert` | 1 | 1 |
| 1327 | `windows-firewall-rule-name-changed` | 8 | 5 |
| 1328 | `query-keys-convention-test-blind-to-constant` | 1 | 1 |
| 1329 | `app-name-hardcoded-outside-constants` | 1 | 1 |
| 1330 | `claude-md-repo-root-notation` | 2 | 2 |
| 1345 | `md-emphasis-check-fenced-block-false-positive` | 24 | 9 |
| 1362 | `game-version-migration-serial-requires-design-desk` | 3 | 3 |
| 1377 | `x-crypto-openpgp-permanent-vuln-finding` | 3 | 3 |
| 1378 | `nwsapi-pin-removal-condition` | 2 | 2 |
| 1379 | `no-check-for-version-string-sync` | 5 | 4 |
| 1382 | `claude-dir-version-drift` | 2 | 2 |
| 1383 | `native-binary-entered-frontend-lock` | 2 | 2 |
| 1384 | `devcontainer-arg-override-undetected` | 1 | 1 |
| 1396 | `orphan-i18n-key-undetected` | 4 | 3 |
| 1397 | `recipe-tab-mixed-locale` | 3 | 3 |
| 1398 | `m24-12-back-navigation-fails-in-isolation` | 2 | 2 |
| 1422 | `check-md-emphasis-baseline-stale` | 14 | 9 |
| 1423 | `startup-basis-unknown-51-rows-mixed-provenance` | 10 | 6 |
| 1437 | `process-review-cadence-undefined` | 9 | 3 |
| 1438 | `toolchain-upgrade-trigger-undefined` | 4 | 2 |
| 1449 | `board-revision-history-version-collisions` | 0 | 0 |
| 1461 | `game-update-return-to-lost-via-detail` | 6 | 6 |
| 1462 | `combo-mutations-do-not-invalidate-game-update-notice` | 2 | 2 |
| 1463 | `move-label-join-duplicates-on-multiple-aliases` | 2 | 2 |
| 1479 | `combo-list-silent-100-clamp-remains` | 2 | 2 |
| 1492 | `rename-migration-combo-steps-reference-unobserved` | 2 | 2 |
| 1494 | `combo-list-detail-link-on-wrong-column` | 3 | 2 |
| 1506 | `md-emphasis-baseline-renderer-version-dependent` | 4 | 2 |
| 1507 | `md-emphasis-multiline-emphasis-false-positive` | 5 | 3 |
| 1587 | `tag-val-t01-check-then-act-race` | 18 | 9 |
| 1588 | `alert-dialog-content-no-max-height` | 0 | 0 |
| 1589 | `stale-go-comments-drive-damage-sign` | 0 | 0 |
| 1590 | `testid-convention-inventory-stale` | 1 | 1 |
| 1591 | `combo-handler-test-mock-drops-userid` | 0 | 0 |
| 1592 | `e2e-editor-input-helper-no-wait` | 0 | 0 |
| 1593 | `tag-selector-test-index-selector` | 0 | 0 |
| 1594 | `destructive-token-bypassed-in-delete-buttons` | 0 | 0 |
| 1595 | `i18n-missing-in-confirm-dialogs` | 0 | 0 |
| 1596 | `tag-usage-count-semantics-undecided-in-test-comment` | 2 | 1 |
| 1612 | `code-facts-stale-17-percent` | 1 | 1 |
| 1625 | `character-state-axis-needs-explicit-prefix` | 1 | 1 |
| 1626 | `roster-test-corpus-is-csv-only` | 1 | 1 |
| 1640 | `completion-report-md-emphasis-marker-in-template` | 2 | 1 |
| 1641 | `add-e2e-spec-testid-inventory-step-stale` | 4 | 2 |
| 1655 | `move-go-setup-only-comment-stale` | 1 | 1 |
| 1656 | `m19-design-02-superseded-plan-remains` | 0 | 0 |
| 1657 | `setplay-domain-doc-inquiry-state-stale` | 0 | 0 |
| 1658 | `setup-only-has-no-write-path` | 1 | 1 |
| 1670 | `tag-delete-errors-as-result-discarded` | 1 | 1 |
| 1671 | `tag-delete-conflict-silently-swallowed` | 2 | 2 |
| 1672 | `check-import-order-baseline-drift` | 5 | 2 |
| 1711 | `trashlist-detail-link-on-nonexistent-column` | 1 | 1 |
| 1712 | `combo-list-empty-recipe-link-accessible-name` | 0 | 0 |
| 1726 | `cross-session-messaging` | 20 | 7 |
| 1727 | `design-desk-rotation-relax` | 6 | 5 |
| 1728 | `process-weight-observation` | 0 | 0 |
| 1729 | `discipline-to-hook-promotion` | 1 | 1 |
| 1730 | `autonomy-report-inventory-flag` | 1 | 1 |
| 1775 | `dist-readme-binary-name-unlinked` | 3 | 2 |
| 1776 | `dist-readme-archive-name-check-one-way` | 3 | 2 |
| 1777 | `manual-image-gate-pr-timing-and-signer-namespaces` | 3 | 2 |
| 1778 | `shellcheck-not-in-devcontainer` | 2 | 1 |
| 1779 | `doc-inventory-gate-residuals` | 6 | 3 |
| 1780 | `progress-log-backfill-m17-m19` | 4 | 3 |
| 1781 | `stop-record-template` | 0 | 0 |
| 1782 | `resume-kit-necessity-after-code-migration` | 7 | 6 |
| 1783 | `env-reliability-playwright-config-deferred` | 3 | 2 |
| 1784 | `codex-hook-firing-unverified` | 6 | 3 |
| 1785 | `required-read-history-bloat` | 0 | 0 |
| 1786 | `preset-alias-swap-conflict` | 5 | 4 |
| 1787 | `preset-config-unsynchronized-read` | 20 | 14 |
| 1788 | `cloud-env-cannot-reach-vuln-go-dev` | 22 | 12 |
| 1789 | `codex-hooks-sessionstart-sync-pending` | 7 | 5 |
| 1790 | `seed-alias-collision-change-unfiled` | 1 | 1 |
| 1791 | `seed-precheck-batch6-residuals` | 1 | 1 |
| 1792 | `md-emphasis-baseline-regression-222` | 6 | 2 |
| 1793 | `m23-06-unnamed-setup-unreachable-by-api` | 8 | 6 |
| 1794 | `progress-log-index-check-false-green-recurrence` | 9 | 8 |
| 1795 | `recipe-resolver-preset-lookup-per-step` | 7 | 6 |
| 1799 | `seed-precheck-batch7-residuals` | 2 | 2 |
| 1800 | `shipped-move-code-plural-suffix-violations` | 2 | 2 |
| 1801 | `shipped-name-ja-double-space-ken-sa2` | 2 | 1 |
| 1802 | `combo-list-columns-v1-legacy-starter-situation-key-r` | 0 | 0 |
| 1806 | `regulation-16-grep-by-sequence-misses-column-pinned-` | 0 | 0 |
| 1807 | `import-order-baseline-101-vs-99` | 19 | 12 |
| 1809 | `codex-derivative-premise-unverified` | 4 | 4 |
| 1810 | `codex-readme-sec3-claude-md-row-stale` | 4 | 2 |
| 1811 | `codex-sessionstart-timeout-clamp-unmeasured` | 1 | 1 |
| 1812 | `codex-stop-hook-active-absent-degrade` | 1 | 1 |
| 1833 | `drive-reversal-row-missing-on-new-character-wave` | 4 | 3 |
| 1834 | `intake-face-excluded-from-input-face-by-decision` | 2 | 2 |
| 1835 | `exported-csv-stale-move-code` | 2 | 2 |
| 1837 | `derived-docs-check-missing-from-manufacturing-cli` | 2 | 2 |
| 1851 | `check-import-order-message-contradicts-comment` | 0 | 0 |
| 1865 | `custom-state-options-count-unchecked` | 5 | 4 |
| 1866 | `state-code-prefix-case-d-not-adopted` | 0 | 0 |
| 1867 | `m31-05-kachousen-stem-guess` | 0 | 0 |
| 1892 | `pkg-diff-zero-completion-condition-conflicts-with-ru` | 0 | 0 |
| 1907 | `csv-column-contract-23-vs-24-stale` | 1 | 1 |
| 1908 | `battlelog-decision-host-mismatch` | 1 | 1 |
| 1909 | `legal-decision-docs-have-no-decision-date` | 1 | 1 |
| 1910 | `a4-premises-change-unverifiable` | 4 | 3 |
| 1926 | `special-family-tail-order-needs-move-id-resequencing` | 9 | 6 |
| 1928 | `import-order-baseline-message-contradicts-header` | 8 | 6 |
| 1943 | `e2e-parallel-rationale-stale-after-workers-one` | 2 | 2 |
| 1959 | `health-endpoint-has-no-app-identifier` | 3 | 3 |
| 1960 | `database-path-relative-cwd-basis` | 4 | 4 |
| 1961 | `config-validate-skips-logging-level` | 1 | 1 |
| 1962 | `config-problem-marker-needs-maintenance` | 1 | 1 |
| 1963 | `duplicate-launch-not-in-file-log` | 2 | 2 |
| 1964 | `hidewindow-true-side-untested` | 2 | 2 |
| 1998 | `setup-only-exclusion-repoints-stage2-resolution` | 3 | 3 |
| 1999 | `setup-only-flag-granularity-splits-special-families` | 3 | 3 |
| 2014 | `lily-condor-dive-follow-up-label-collision` | 1 | 1 |
| 2015 | `family-label-collapse-strength-word-correspondence-u` | 0 | 0 |
| 2030 | `usermanual-no-reachable-path` | 8 | 7 |
| 2031 | `design-desk-artifacts-are-all-advance-deliverables` | 0 | 0 |
| 2033 | `b6-classic-only-statement-triplicated` | 2 | 2 |
| 2034 | `m32-overview-b3-quote-stale` | 0 | 0 |
| 2047 | `b1-code-signing-deferred` | 6 | 5 |
| 2061 | `move-code-rename-breaks-later-handwritten-migrations` | 3 | 3 |
| 2062 | `rule9-cohort-rescue-not-surfaced-in-instructions` | 4 | 4 |
| 2063 | `code-facts-indexes-migration-numbers` | 0 | 0 |
| 2064 | `three-point-update-down-below-golden-version` | 6 | 6 |
| 2078 | `carry-distance-ui-not-wired-to-screen` | 2 | 1 |
| 2079 | `combo-carry-distance-record` | 7 | 4 |
| 2080 | `release-pre-request-batch-b01-b15` | 6 | 4 |
| 2081 | `usermanual-body-goes-stale-if-ui-changes-after` | 1 | 1 |
| 2095 | `m33-groups-s02-s06-straddle-license-layers` | 3 | 3 |
| 2096 | `m33-000009-eighth-retirement-candidate` | 3 | 3 |
| 2097 | `supp001-s27-migration-count-as-built` | 5 | 4 |
| 2116 | `position-bands-duplicated-go-and-ts` | 22 | 15 |
| 2117 | `duplicate-precheck-ignores-position-mass` | 22 | 12 |
| 2137 | `option-count-literals-do-not-track-enum` | 1 | 1 |
| 2138 | `enum-sync-in-constants-counts-test-files` | 3 | 2 |
| 2139 | `enum-value-range-single-source-unverified-for-other-` | 0 | 0 |
| 2140 | `m19-03-setup-results-spec-flaky` | 0 | 0 |
| 2141 | `release-pre-request-batch-b01-b15` | 6 | 4 |
| 2142 | `migration-000113-unused-gap` | 0 | 0 |
| 2159 | `modifier-set-and-wording-final-review` | 10 | 8 |
| 2160 | `modifier-flag-labels-triplicated-without-check` | 11 | 9 |
| 2161 | `testid-prefix-scan-counts-non-button-elements` | 1 | 1 |
| 2162 | `virtual-controller-narrow-width-unverified-on-device` | 4 | 4 |
| 2163 | `m31-02-tag-field-drag-flaky-in-full-run` | 10 | 9 |
| 2181 | `position-mass-invariant-closes-one-direction-only` | 1 | 1 |
| 2182 | `csv-import-precheck-duplicate-uses-unnormalized-posi` | 0 | 0 |
| 2183 | `position-mass-prefill-only-on-field-blur` | 1 | 1 |
| 2197 | `modifier-cancel-drive-rush-label-split` | 5 | 4 |
| 2198 | `des004-flag-label-doc-sync-unchecked` | 0 | 0 |
| 2200 | `gofmt-red-before-m37-06` | 0 | 0 |
| 2201 | `modifier-flag-labels-triplicated-without-check` | 11 | 9 |
| 2218 | `b02-burnout-punish-finder` | 2 | 2 |
| 2219 | `is-derived-inconsistent-for-whole-target-combo-rows` | 1 | 1 |
| 2220 | `punish-scan-response-startup-means-first-hit` | 6 | 4 |
| 2221 | `migration-down-contradicts-golden-after-data-fix` | 0 | 0 |
| 2222 | `m19-flag-semantics-drift` | 0 | 0 |
| 2223 | `fastest-unreachable-row-count-asserted-in-des003` | 0 | 0 |
| 2224 | `commit-granularity-unfixable-after-push` | 0 | 0 |
| 2238 | `docs-map-has-no-incomplete-tree-guard` | 0 | 0 |
| 2239 | `progress-summary-stalled-at-m24` | 1 | 1 |
| 2240 | `duplicate-key-constant-is-not-wired` | 3 | 3 |
| 2241 | `situation-value-omits-three-columns-in-export` | 0 | 0 |
| 2242 | `playwright-test-leaves-ports-occupied` | 0 | 0 |
| 2243 | `csv-import-precheck-duplicate-uses-unnormalized-posi` | 0 | 0 |
| 2244 | `grep-and-test-output-truncated-by-head` | 0 | 0 |
| 2245 | `new-label-as-superstring-of-existing-label` | 0 | 0 |
| 2263 | `combo-list-column-default-invisible-after-first-touc` | 0 | 0 |
| 2264 | `combo-list-filter-retention-scope-unreadable` | 1 | 1 |
| 2265 | `setup-condition-tristate-reads-as-exclusive` | 1 | 1 |
| 2266 | `combo-detail-three-destructive-actions-indistinguish` | 0 | 0 |
| 2267 | `combo-editor-key-change-save-has-no-visible-cue` | 1 | 1 |
| 2268 | `import-parent-resolution-mark-contradicts-result` | 3 | 3 |
| 2269 | `trash-mixes-two-origins-with-time-asymmetry` | 1 | 1 |
| 2270 | `game-update-two-edit-entrances-behave-differently` | 1 | 1 |
| 2271 | `punish-absent-move-has-two-different-causes` | 1 | 1 |
| 2272 | `punish-two-registration-paths-differ-in-auto-adopt` | 1 | 1 |
| 2273 | `punish-list-third-section-nesting-unreadable` | 1 | 1 |
| 2281 | `mycombo-status-not-switchable-on-its-own-screen` | 1 | 1 |
| 2282 | `setup-conditions-editable-only-from-parent-combo` | 1 | 1 |
| 2283 | `preset-vs-moves-grid-role-split-not-discoverable` | 2 | 2 |
| 2284 | `punish-unknown-damage-fix-requires-moves-grid` | 5 | 4 |
| 2285 | `password-recovery-notice-duplicated-in-two-screens` | 1 | 1 |
| 2286 | `game-update-badge-only-on-detail` | 1 | 1 |
| 2292 | `des005-section-name-uses-retired-word-import` | 1 | 1 |
| 2293 | `retired-words-guard-does-not-scan-docs` | 3 | 3 |
| 2294 | `import-screen-has-two-names` | 14 | 7 |
| 2295 | `intake-japanese-export-katakana-asymmetry` | 2 | 2 |
| 2303 | `settings-screen-has-six-sections` | 1 | 1 |
| 2304 | `combo-list-carries-too-many-roles` | 1 | 1 |
| 2305 | `combo-editor-has-fourteen-display-items` | 1 | 1 |
| 2306 | `punish-search-has-two-kinds-of-reject` | 1 | 1 |
| 2316 | `user-select-not-persisted-reads-as-bug` | 1 | 1 |
| 2318 | `tag-category-color-one-way-only` | 1 | 1 |
| 2325 | `export-limit-comment-stale-in-code` | 3 | 3 |
| 2326 | `des005-screen-inventory-table-missing-rows` | 3 | 3 |
| 2327 | `usermanual-chapter-to-des005-map-not-in-deliverable` | 0 | 0 |
| 2328 | `usermanual-reach-path-undecided` | 0 | 0 |
| 2346 | `change187-m32-handoff-not-picked-up` | 1 | 1 |
| 2349 | `punish-scan-response-startup-means-first-hit` | 6 | 4 |
| 2350 | `usermanual-modifier-badge-explained-only-in-ch05` | 0 | 0 |
| 2351 | `usermanual-ui-roughness-additions-from-m32-03` | 0 | 0 |
| 2369 | `readme-generation-note-now-ships-to-users` | 0 | 0 |
| 2370 | `check-release-archive-not-in-claude-md-table` | 0 | 0 |
| 2371 | `m36-01-instruction-errata` | 0 | 0 |
| 2372 | `usermanual-no-reachable-path` | 8 | 7 |
| 2374 | `rights-holder-contact-channel-missing` | 29 | 10 |
| 2390 | `retired-words-scan-root-limited-to-web-src` | 1 | 1 |
| 2391 | `code-facts-hardcodes-nav-labels-and-goes-stale` | 1 | 1 |
| 2392 | `e2e-combo-crud-comment-may-conflict-with-m38-01` | 0 | 0 |
| 2393 | `instruction-prohibition-outlives-its-basis` | 1 | 1 |
| 2405 | `hit-type-null-rows-not-merged-with-normal` | 0 | 0 |
| 2406 | `consumed-gauge-zero-fill-rationale-lapsed` | 2 | 2 |
| 2407 | `start-gauge-null-named-twice` | 4 | 2 |
| 2408 | `des006-valc13-patch-note-mismatch` | 0 | 0 |
| 2409 | `setplay-suggestion-number-inputs-keep-spinner` | 3 | 3 |
| 2410 | `instruction-overridden-by-developer-ruling` | 1 | 1 |
| 2411 | `unspecified-represented-three-ways` | 4 | 4 |
| 2412 | `options-helper-can-add-values-outside-domain` | 1 | 1 |
| 2429 | `old-archive-name-remains-in-desk-docs` | 0 | 0 |
| 2430 | `check-md-emphasis-is-not-portable` | 2 | 1 |
| 2431 | `m19-04-progress-log-index-missing` | 0 | 0 |
| 2465 | `claude-md-to-agents-md-unification` | 8 | 6 |
| 2477 | `contract-test-category-gone-after-single-series` | 3 | 2 |
| 2478 | `rules-m1905-lives-in-wrong-package` | 2 | 1 |
| 2479 | `stale-ref-census-formula-misses-stem-form` | 2 | 1 |
| 2480 | `accidentally-correct-000001-references` | 2 | 1 |
| 2481 | `m33-03-carryover-minor-items` | 0 | 0 |
| 2482 | `userdata-migration-prompt-needs-alias-id-handling` | 0 | 0 |
| 2498 | `test-expectation-literal-vs-constant-policy` | 1 | 1 |
| 2499 | `no-single-step-down-test-exists` | 1 | 1 |
| 2500 | `completion-report-recheck-has-no-evidence-requiremen` | 0 | 0 |
| 2518 | `m40-01-instruction-cites-nonexistent-change-notifica` | 0 | 0 |
| 2536 | `followup-declared-but-never-filed` | 2 | 2 |
| 2537 | `expanded-ids-persistence-unguarded` | 2 | 2 |
| 2538 | `recent-combos-limit-magic-number` | 2 | 2 |
| 2539 | `shallow-clone-blocks-provenance-git-log` | 2 | 2 |
| 2540 | `setup-hooks-test-import-order-violation` | 2 | 2 |
| 2556 | `playbook-revision-history-gap` | 3 | 3 |
| 2557 | `sf6-data-freshness-confirmed-but-untracked` | 1 | 1 |
| 2571 | `db-schema-newer-than-binary-raw-error` | 0 | 0 |
| 2572 | `wizard-skipped-when-default-port-occupied` | 0 | 0 |
| 2573 | `compare-table-sticky-column-on-mobile` | 1 | 1 |
| 2574 | `drive-start-input-6-decimal-blocked` | 0 | 0 |
| 2575 | `compare-png-uneven-column-width` | 0 | 0 |
| 2576 | `dependabot-alerts-kept-open-as-watch` | 2 | 1 |
| 2578 | `public-release-sync-automation` | 7 | 5 |
| 2579 | `prerelease-checklist-section6-stale` | 0 | 0 |
| 2591 | `implement-commands-no-hang-stop` | 0 | 0 |
| 2592 | `docs-archive-phase-boundary-sweep` | 1 | 1 |
| 2593 | `dist-binary-ldflags-strip-not-applied` | 1 | 1 |
| 2595 | `playbook-and-retrospective-not-split` | 3 | 1 |
| 2631 | `ps1-outside-check-artifact-integrity-universe` | 1 | 1 |
| 2632 | `ps1-staging-dir-leaks-on-interrupt` | 2 | 2 |
| 2633 | `ps1-review-misses-cross-os-defects` | 0 | 0 |
| 2658 | `scale-observation-ts-linecount-method-changed` | 1 | 1 |
| 2659 | `observation-role-registration-pending` | 1 | 1 |
| 2660 | `scale-observation-capacity-axes-unmeasured` | 1 | 1 |
| 2661 | `check-release-archive-scope-note-missing` | 1 | 1 |
| 2692 | `settings-json-self-modification-blocked` | 3 | 3 |
| 2693 | `messaging-bypasses-design-desk-guard` | 6 | 5 |
| 2694 | `command-validation-block-duplicated-across-4-clis` | 4 | 3 |
| 2696 | `progress-log-index-check-env-dependent-m19-04` | 3 | 3 |
| 2697 | `git-integrate-guard-blocks-verbatim-logging` | 4 | 3 |
| 2698 | `cloud-git-push-u-flag-conflicts-with-hook` | 2 | 2 |
| 2702 | `handover-root-holds-15-phase3-era-files` | 1 | 1 |
| 2703 | `m26-04-scanoss-followup-report-name-off-type` | 1 | 1 |
| 2704 | `manufacturing-cli-change-needs-codex-sync` | 3 | 1 |
| 2706 | `cleanup-docs-editable-scope-points-at-claude-md` | 1 | 1 |
| 2725 | `autonomous-acceptance-criteria-phase5-reference` | 2 | 2 |
| 2726 | `playbook-model-allocation-refs` | 0 | 0 |
| 2740 | `ci-canary-failure-notification-unverified` | 1 | 1 |

---

## 付録 C. 調査エージェントが打った走査コマンド

**★軸 A の各束のコマンドは、各束のエージェントの記録をそのまま載せる。** 軸 B の人手段は、§0.2 の機械段の出力（候補行と当たり行）を読み、必要に応じて `grep -n` / `sed -n` で前後の文脈を確かめただけである。

### C-A 軸 A 束 1

- `grep -n -E "①|②|…|⑯" docs/handover/phase3/m15-to-m16-handover.md` ／ `sed -n 1,80p docs/instructions/phase3/M15-overview.md` ／ `grep -n -E "⑥|⑦|⑧|⑨|⑪|⑫|⑬" docs/instructions/phase3/M16-overview.md`
- `grep -rln "CollapsibleFieldset|InfoMark|swatch|onboarding" web/src`
- `grep -rn "starterMoveName|StarterMoveCode" internal` ／ `sed -n 620,650p internal/repository/combo/repository.go` ／ `grep -n starter web/src/features/combo/components/CompareTable*.tsx`
- `grep -rn "比較/エクスポート対象選択" docs` ／ `grep -n selectMode web/src/pages/ComboListPage.tsx web/src/locales/ja.json`
- `grep -n "非技|技ステップ|コンボ開始時|ゲージ消費" web/src/locales/ja.json` ／ `grep -rn "非技" web/src`
- `grep -rn "drive_available|sa_gauge_consumed|drive_gauge_consumed" migrations/*.up.sql`
- `grep -c "'jump_forward'" migrations/000004_data_seed_moves.up.sql` ／ `grep -rn jump_forward web/src` ／ `grep -rn jump web/src/features/physical-input`
- `cat web/src/constants/oki.ts` ／ `grep -n "打撃重ね|strike" web/src/locales/ja.json`
- `grep -n "STOCK_PHRASE|customStateIntLabel" web/src/features/combo/customStates.ts` ／ `grep sun_crest migrations/000003_data_seed_characters.up.sql`
- `grep -rn "DEFAULT_TAG_COLOR|onCreateTag=" web/src`
- `git ls-files | grep -i "LinkExistingSetup|SetupSelectorModal"` ／ `grep -rn SetupSelectorModal web/src`
- `grep -rn "戻ってきても|復元" web/src` ／ `grep -rln -i draft web/src internal` ／ `grep -rn "sessionStorage|localStorage" web/src/features/combo`
- `grep -rn "F12-2|表記ゆれ" docs` ／ `grep -rn "生ラッシュ|キャンセルラッシュ|ドライブラッシュ" web/src/locales/ja.json web/src/features/combo/labels.ts internal/service/notation` ／ `grep -rn "func .*Recompute|RebuildRecipeCache" internal`
- `grep -rn "0〜3本|(0〜3)" web/src` ／ `grep -rn "charAt(0)" web/src` ／ `grep -n useCharacterName -A6 web/src/features/character/hooks/useCharacters.ts`
- `grep -rn "rush_variant|_rush|ラッシュ" web/e2e` ／ `grep -rn "F12-4|F12-7|F12-6" docs`
- `grep -rn "go:embed" --include=*.go .` ／ `grep -o 'path="[^"]*"' web/src/**/*.tsx`
- `grep -rn "PasswordEnabled|\.Auth(" internal cmd`
- `grep -ln "INSERT INTO combos|DELETE FROM combos" migrations/*.sql` ／ 000004 の character_id 別行数の集計
- `sed -n 60,200p internal/moveindex/moveindex.go` ／ `grep -oE "'5[^']*'" migrations/000005_data_seed_move_commands.up.sql | sort | uniq -c` ／ `grep -hoE ",n plus [a-z_ ]+," character_data/*.csv` ／ `grep -rn "ニュートラル|5X" .claude/commands/precheck_seed_data.md docs/process/parallel-board.md`

### C-A 軸 A 束 2

- `grep -n "useTranslation\|[ぁ-んァ-ン一-龥]" web/src/features/combo/components/VirtualController/*.tsx`（コメント行を除外）／ `python3` で `web/src/locales/en.json` の `controller` キーを列挙
- `grep -n "e2e-flake-seven-records-have-no-bundle-target" docs/handover/followup-backlog.md docs/handover/archive/*.md` ／ `grep -n "CO-021\|CO-022" docs/progress/phase3/M24-09c-completion-report.md docs/instructions/M24-09c-e2e-suite-stabilization.md` ／ `grep -n "workers\|retries" web/playwright.config.ts`
- `grep -rn "original_move_code\|OriginalMoveCode" internal/seedgen` ／ `sed -n 105,175p internal/seedgen/generate.go`（`validate`）／ `grep -rn "original_move_id IS NULL" internal/infra/migration/*_test.go` ／ `awk -F, '$3=="rush_variant" && $14!="true"' character_data/*.csv`
- `grep -n "IsDerived\|isDerived" internal/model/move.go internal/api/move/dto.go web/src/features/moves/types.ts`
- `grep -n "AI サービス\|intakeUserRulesStorage" web/src/pages/IntakeHelperPage.tsx` ／ `grep -n "回数\|切れ目\|分岐\|合成\|DR" web/src/features/intake/prompt.ts` ／ `grep -n "intake-helper-user-rules-v1" web/CLAUDE.md`
- `grep -n "^| D-443 \|^| D-419 " docs/process/parallel-board.md` ／ `grep -n "5\.0\.4" docs/design/04-notation-spec.md`
- `grep -n "setTimeout\|previewM" web/src/pages/ComboImportPage.tsx` ／ `sed -n 440,490p web/src/pages/IntakeHelperPage.tsx`
- `grep -rn "BUILTIN_PRESET_CODES\s*=" web/src` ／ `ls web/src/constants`
- `grep -n "json_remove\|recipe_cache" migrations/*.sql` ／ `sed -n 55,200p internal/service/notation/cache.go`
- `grep -n "mu.Lock\|recompute" internal/service/config/service.go`
- `grep -rn "SQLFormat" internal cmd --include=*.go`
- `awk '/^#+ .*5\.11/{p=1} p&&/^#+ .*5\.12/{exit} p' docs/design/05-screen-design.md | grep "alias_text_en"`
- `grep -n "tonitrus" character_data/marisa.csv` ／ `grep -n "renverse_feint" character_data/manon.csv`
- `grep -rn "プリセット未実装\|公式日本語へフォールバック" web/src`
- `grep -rln "reorder\|moveStepUp\|並び替え\|swapStep" web/src/features/{physical-input,keyboard,gamepad} web/src/features/combo/components/VirtualController` ／ `sed -n 24,42p web/src/features/gamepad/shortcut.ts`
- `grep -rln "CommandIcon\|commandIcon\|command-icon\|DirectionIcon\|ButtonIcon" web/src` ／ `grep -c "アイコン併記\|コマンドのアイコン" docs/design/05-screen-design.md`
- `grep -rn "func Test.*RecipeCache.*Version\|func Test.*RecipeCache.*UpdatedAt" internal/repository` ／ `grep -n "updated_at\` で競合\|CHANGE-114" docs/design/03-data-model.md`
- `grep -nE "^  (nanoid\|postcss\|react-router\|react-router-dom)@" web/pnpm-lock.yaml` ／ `sed -n 236,256p docs/progress/phase4/M26-01-report.md` ／ `sed -n 407p docs/progress/phase4/M28-03-completion-report.md`
- `grep -rn "VAL-N05\|VAL-N06\|VAL-N07\|BodyLimit" internal` ／ `grep -n "0x20\|0x7E\|TrimSpace\|PasswordMinLength" internal/service/auth/validate.go`
- `grep -rn "useRenameUser\|useLogout" web/src` ／ `grep -rn "M22-08 C\|M22-08 A-2" web/e2e`
- `sed -n 70,130p web/src/features/keyboard/useKeyboardInput.ts` ／ `grep -n "modalOpen\|useKeyboardInput(" web/src/features/physical-input/PhysicalInputProvider.tsx`
- スラッグの横断 grep（例: `grep -rn "<slug>" docs --include=*.md`）を recipe-cache-stale-preset-keys・recipe-cache-recompute-scale-unmeasured・intake-prompt-splits-composite-alias・combo-utils-preset-fallback-comment・command-icon-annotation・pnpm-audit-wait-frontend-deps・modal-open-still-prevents-key-default について実行

### C-A 軸 A 束 3

- `grep -rl -- "<slug>" docs .claude scripts AGENTS.md web/CLAUDE.md` と `grep -n -- "<slug>" docs/handover/followup-backlog.md`（25 スラッグすべて）
- `grep -n "setCommandModeActive\|prefixRose\|attackDownRef\|commandLastDirectionRef" web/src/features/physical-input/PhysicalInputProvider.tsx`
- `grep -rn "RateLimit\|x/time/rate\|ratelimit" internal cmd go.mod`／`grep -n "func (s \*Service)" internal/service/auth/service.go`
- `grep -n "context.Context" AGENTS.md CLAUDE.md web/CLAUDE.md docs/process/rules-*.md`
- `grep -rn "数え直" docs/handover/design-instruction-playbook.md docs/handover/architecture-patterns.md docs/instructions/templates/`
- `for c in alias_conflict ... database_busy; do grep -rn "\"$c\"" internal --include=*.go | grep -v _test; done`
- `grep -n "toast\|onError" web/src/features/combo/components/PromoteToFinalButton.tsx`／`cat web/src/features/mycombo/hooks/useUpdateMyComboStatus.ts`／`grep -rn "MutationCache\|new QueryClient" web/src`
- `grep -rln "CustomTypeOptions" web/src`／`ls scripts`
- `grep -n "stripNonPrintableASCII\|t(\"" web/src/features/auth/{LoginScreen,PasswordField}.tsx`
- `grep -rn "e.Use(" cmd internal --include=*.go`
- `hostname -I`／`grep -n "SelectPrimaryLANIP" -A8 cmd/tacpendium/main.go`
- `grep -il "nickname\|通称\|reverse_alias\|alias_reverse" migrations/*`
- `grep -rln "QRCodeModal" web/src`／`ls web`（eslint 設定の有無）
- `grep -rn "Materialized" internal/service/combo/*.go`／`sed -n 852,950p internal/service/combo/service.go`
- `grep -rn "queryKey: \[" web/src`／`grep -rn "PUNISH_FINDER_KEY\|PUNISH_LIST_KEY\|PRESETS_KEY" web/src`
- `grep -n "ledger" docs/handover/phase3/m24-close-report.md`／`find docs -iname "*close*"`
- `grep -n "workers\|retries" web/playwright.config.ts`
- `grep -n "go test" Makefile`／`grep -n "make" .claude/hooks/stop-test.sh`／`grep -n "count=1\|paths" .github/workflows/pr-checks.yml`／`grep -rln "count=1" scripts .claude/hooks .github`

### C-A 軸 A 束 4

- `grep -n -E "0BSD|CC-BY-4.0|Zlib" docs/process/rules-dependency-policy.md AGENTS.md`、`grep -rl --include=package.json -E '"license": *"(0BSD|CC-BY-4.0|\(MIT AND Zlib\))"' web/node_modules/.pnpm`
- `grep -n "未定" README.md`、`grep -n -E "^go |^toolchain" go.mod`
- `grep -rn "ResolveSetupRecipe(" --include=*.go internal cmd | grep -v _test.go`
- `grep -rn "func .*FindByIDAllowDeleted" --include=*.go internal`
- `grep -n -E "^\s*workers" web/playwright.config.ts`
- `grep -rn "CreateSetupInTx\|VAL-S07" --include=*.go internal`
- `ls internal/recipehash; grep -rn "func canonicalModifiersJSON" --include=*.go internal; grep -rn sha256 --include=*.go internal`
- `grep -rn "CodeS06NameRequired\|INSERT INTO setups" --include=*.go internal`
- `grep -rn "type resolverCtx" -A5 internal/service/notation`
- `grep -rn '" / "' web/src --include=*.ts --include=*.tsx`、`grep -rn warningSeparator web/src`
- `grep -rn "DeleteComboSetup\|setup-links" internal`、`grep -n "unlink\|useDeleteSetupLink" web/src/features/setup/components/TrashSetupListRow.tsx web/src/features/combo/components/TrashBulkActions.tsx`
- `grep -n "type ComboRef" -A4 internal/model/setup.go`
- `grep -n "alive\|duplicates\|createNew" web/src/features/trash/preSaveDuplicateCheck.ts web/src/components/PreSaveDuplicateDialog.tsx`
- `grep -rn "main_character_id\|MainCharacterID\|mainCharacterId" internal web/src migrations cmd`
- `grep -n slog.Warn internal/api/combo/handler.go`、`grep -rn canExpand web/src`
- `grep -o '"subject":"[a-z]*"' migrations/000003_data_seed_characters.up.sql`、`grep -rln "SM-102\|SM-063" docs`
- `grep -n "前提文書" docs/design/*.md`
- `grep -rln -E 'range === .filter.' web/src`、`grep -n "5.13" docs/design/05-screen-design.md`
- `grep -c useTranslation web/src/features/tag/components/*.tsx`、`grep -rn "_LABEL_KEYS" web/src/constants`、`grep -rn sortCharactersByLocale web/src`
- `grep -rn "BEGIN IMMEDIATE\|_txlock" --include=*.go internal`
- `grep -rn "47318\|5173" .claude/commands/add_e2e_spec.md docs/design/testid-convention.md web/e2e/m12-06-presence-detection.spec.ts`
- `grep -n "^func Test" internal/api/static/handler_test.go`、`grep -n "command" web/playwright.config.ts`
- 各スラッグについて `grep -rn "<slug>" docs`（parallel-board.md / followup-backlog.md は grep のみ）

### C-A 軸 A 束 5

- `grep -n "retries\|reporter\|workers" web/playwright.config.ts` ／ `sed -n 300,345p .github/workflows/pr-checks.yml` ／ `grep -n "e2e:\|reporter\|retries" .github/workflows/nightly-crossbuild.yml`
- `grep -n -i "flaky\|retry" docs/instructions/phase3/M17-03-stage2-ui.md docs/instructions/phase3/reviews/M17-03-review-checklist.md`
- `grep -n -A12 "^e2e" Makefile` ／ `grep -rn "pnpm build" scripts/*.sh .claude/hooks/*.sh` ／ `grep -rln webServer scripts/ .claude/hooks`
- `grep -rn -i "部分一致\|exact: true\|substring" .claude/commands/add_e2e_spec.md docs/design/testid-convention.md` ／ `grep -rln "getByRole.*部分一致\|name.*既定で部分一致" docs/ .claude/`
- `grep -rn -i "worker 数\|コア数\|D-551" docs/handover/design-instruction-playbook.md docs/handover/retrospective-digest.md`
- `grep -rln "RecipeText" web/src` ／ `grep -n "csetup-unsaved-steps\|unsaved-steps-cannot" docs/handover/followup-backlog.md`
- `sed -n 40,150p web/src/pages/ComboDetailPage.tsx`
- `pnpm exec vitest run src/pages/ComboDetailPage.test.tsx src/features/combo/hooks/useRecipeFullView.test.tsx | grep -i uncontrolled`
- `grep -rn "OKI_NO_GAUGE_LABEL\|ノーゲージ" web/src` ／ `grep -n noGauge web/src/locales/en.json`
- `grep -n "BeginTx\|ValidateSetup\|CreateSetupInTx" internal/service/setup/service.go` ／ `grep -n "^func " internal/service/setup/val_s04_race_test.go`
- `sed -n 1,56p web/src/features/combo/labels.ts` ／ `grep -n HIT_TYPE_LABEL_JA web/src/constants/label-keys.test.ts`
- `sed -n 90,135p web/src/features/combo/components/VirtualController/HitBoxLayout.tsx`
- `grep -rn "VAL-C09" internal --include=*.go` ／ `grep -rn "func Test.*Draft" internal --include=*_test.go`
- `grep -n "3.3-14\|3.3-17\|type=flag" docs/progress/phase3/M24-12-completion-report.md` ／ `grep -rn FormatFloat internal/service/comboio`
- `grep -o '{"code":…}' migrations/000003_data_seed_characters.up.sql | grep '"type":"flag"'`（14 件）
- `grep -n -i "warn\|警告\|Digit\|Arrow\|Numpad" web/src/features/keyboard/components/KeyboardBindingDialog.tsx web/src/features/keyboard/excludedKeys.ts`
- `grep -rln useListboxKeyNav web/src`
- `grep -rn "legend=" web/src/features/combo/components/ComboEditorBasicFields.tsx` ／ `grep -rn "コンボ後情報" web/src`
- `grep -n "CHANGE-152\|いつ・どの経路" docs/design/06-validation.md` ／ `grep -rn setups web/src/features/combo/schema.ts`
- `sed -n 35,80p web/src/features/combo/editorTabs.ts`
- `grep -n "NewValidationFailedError" internal/api/combo/*.go` ／ `sed -n 40,60p internal/api/move/handler.go`
- `grep -n include web/tsconfig.json web/e2e/tsconfig.json` ／ `grep -rn "e2e/tsconfig\|-p e2e" Makefile .github/workflows package.json scripts .claude/hooks`
- `cat web/src/features/setup/hooks/useSetupCandidatesByKnockdown.ts`
- `sed -n 478,515p internal/service/setup/service.go` ／ `grep -n "レシピ未変更" internal/service/setup/validate.go`
- `sed -n 360,400p web/src/pages/SetupEditorPage.tsx`
- `git status --short`（最後に実行し、リポジトリが無変更であることを確認）

### C-A 軸 A 束 6

- `grep -rn "RecipeText\|RECIPE_EMPTY_LABEL\|レシピ未入力\|ステップがありません\|trash.setup.unnamed" web/src`
- `grep -rn "copyFrom" web/src` / `grep -n PresetCopyDialog web/src/pages/PresetListPage.tsx`
- `grep -rn "compactClassName" web/src` / `grep -n recipeView web/src/locales/ja.json` / `grep -rn "レシピを縦に表示" docs/design docs/change-notes`
- `python3 ja.py <file>`（コメント以外の行で、かな・漢字を含むものを列挙する自作スクリプト。対象は SetupEditorPage / SetupCandidateList / SetupAccordionItem / PresetEditPage / SetupRecipeEditor / SetupInputRow）
- `grep -rn "adoptNameFormat" web/src`
- `grep -rn "\.csv\"\|EntryName" internal/service/comboio internal/api/comboio`
- `grep -rn "インポート" web/src` / `grep -c "取込\|取り込" web/src/locales/ja.json` / `grep -n SM-110 docs/progress/phase3/M24-07-completion-report.md`
- `grep -n "G-15" docs/handover/followup-backlog.md` / `grep -n setTimeout web/src/pages/ComboImportPage.tsx` / `grep -rn candidates web/src/pages`
- `grep -rn "window.confirm" web/src`
- `go test -count=1 ./...`（パッケージ別の時間を採取）/ `grep -h "^func Test" internal/infra/migration/*_test.go \| wc -l` / `grep -l dbtest.Setup internal/infra/migration/*_test.go`
- `grep -rn DEFAULT_CHARACTER_ID web/src` / `grep -n "CharacterSelector\|characterId" web/src/pages/TrashPage.tsx`
- `find docs -iname "*M14-RESEARCH-03*"` / `grep -n "^#" character_data/seed-progress.md`
- `grep -n "前ダッシュ\|後ろダッシュ\|前方ステップ" migrations/*.up.sql web/src`
- `grep -c コンボステップ web/src/locales/ja.json` / `grep -n ステップ web/src/locales/ja.json`
- `grep -n "locale\|i18n" web/src/features/mycombo/components/CharacterSelector.tsx`
- `grep -n gofmt .github/workflows/*.yml` / `gofmt -l cmd internal`
- `grep -rn "通常ヒット\|カウンターヒット" web/src` / `grep -n "通常\|カウンター" web/src/features/combo/labels.ts`
- `grep -n "inUse\|details.combos\|解除" web/src/features/combo/components/TrashBulkActions.tsx`
- `grep -rn opponentStance web/src/features/combo/components/ComboEditorBasicFields.tsx web/src/features/combo/components/ComboListFilters.tsx`
- `grep -ln "CSV には転記しない" migrations/*` / `grep -n "ヘッダ\|当時の記録\|現行運用ではない" docs/design/supp-001-detailed-design.md`
- `grep -n "未投入\|第四波" web/e2e/m17-03-stage2-input.spec.ts web/e2e/m17-04-intake-helper.spec.ts` / `grep -rn "func TestResolve_MovelessCharacter_AllUnresolved" internal`
- 各スラッグについて `grep -rn "<slug>" docs`（parallel-board.md / followup-backlog.md を含む）

### C-A 軸 A 束 7

- `grep -rn "Migrate(" internal/infra/migration/*.go` ／ `grep -rln "TestRun_MovesFrameColumnsDownRollback\|TestRun_M1403f" internal/` ／ `grep -n "版数" docs/design/supp-001-detailed-design.md`
- `grep -rn "wall_jump" docs/design/` ／ `grep -rn "wall_jump" migrations/*.up.sql`
- `grep -rn "nightshade_chaser" --include=*.csv .` ／ `grep -n "nightshade" migrations/000004*.up.sql` ／ `grep -n "(1970" migrations/000006*.up.sql`
- `grep -rn "isOdVariantApplicable\|OD_VARIANT_ORDER\|applicable" web/src` ／ `grep -n "odVariantsOpen\|odId != null" web/src/features/combo/components/VirtualController/SpecialMovePanel.tsx`
- `grep -rn "子ウィンドウ\|window\.open(" web/src` ／ `grep -rln "virtual-controller-child-window\|SM-081" docs/`
- `grep -n "FieldRequirementBadge\|field-requirement\|constants/" docs/handover/code-facts.md`
- `grep -n "history\.\|navigate(\|popstate" web/src/features/navigation-guard/NavigationGuardProvider.tsx` ／ `grep -c "navigate\|useEffect" web/src/pages/HomePage.tsx`
- `sed -n 1,25p web/src/lib/api-client.ts` ／ `grep -n "movesQ" web/src/features/combo/components/ComboEditor.tsx`
- `grep -n "tabOfIssueField" -A10 web/src/features/combo/editorTabs.ts`
- `grep -rn '"VAL-C02"\|VAL_C02' web/src`
- `grep -rn "standard\|medium\|EnumStrict" internal/service/comboio/`
- `grep -n "タグ\|LAN\|共有" docs/usermanual/*.html docs/usermanual/dist-readme.txt`
- `grep -rn "drive_impact_punish_counter\|punishHitTypes" web/src`
- `grep -n "carry" migrations/000001_init_schema.up.sql` ／ `grep -n "Carry" internal/api/combo/dto.go`
- `grep -n "react-router" web/package.json web/pnpm-lock.yaml` ／ `grep -rn "jjmj\|6\.30\.6" docs/`
- `grep -n "<SearchableSelect\|<select" web/src/features/combo/components/ComboListFilters.tsx`
- `grep -rn "retiredTo" internal docs/process/parallel-board.md`
- `git ls-files | grep -i readme.txt` ／ `grep -n "README.txt\|dist-readme" .github/workflows/*.yml scripts/*.sh`
- `grep -n "2026-09\|改名\|combomgr\|tacpendium" docs/audits/20260804-resource-exhaustion-audit.md`
- `grep -n "LICENSE\|RELEASE_EXTRA_FILES" scripts/release-targets.sh scripts/build-release-archives.sh`
- `grep -n "seed-data\|precedence" REUSE.toml` ／ `git grep -n "SPDX-License-Identifier:" -- docs` ／ `which reuse`
- `grep -n "baseline_version\|UpdateMetadata" internal/repository/combo/repository.go` ／ `grep -n "combo-baseline-not-advanced-on-patch" docs/design/02-architecture.md`
- スラッグ全件: `for s in …; do grep -rl "$s" docs/; done`（followup-backlog.md と phase5 仕分け文書は除外）

### C-A 軸 A 束 8

- `grep -rn "CheckDuplicateInput" internal --include=*.go` ／ `grep -n "type CheckDuplicateInput" -A30 internal/service/combo/*.go` ／ `grep -rn "normalizePositionAndMass(" internal`
- `grep -n "PositionBands" internal/model/position.go` ／ `grep -n "POSITION_BANDS" web/src/constants/position.ts` ／ `grep -rln "position.ts\|POSITION_BANDS" internal scripts`
- `grep -rn "VAL-RANGE\|CodePositionMassRange\|VAL-C16" internal --include=*.go` ／ `grep -n "VAL-C16" docs/design/06-validation.md`
- `grep -rn "権利者・一般問い合わせ窓口のアドレス\|問い合わせ窓口" NOTICE README.txt CONTRIBUTING.md SECURITY.md` ／ `grep -n "@" NOTICE SECURITY.md README.txt`
- `ls .github/workflows` と、各 workflow の `on:` / `build-all` / `make e2e` / `playwright` の grep
- `grep -n "react-router" web/package.json web/pnpm-lock.yaml` ／ `grep -rn "GHSA-wrjc-x8rr-h8h6" docs`
- `grep -rn "X-Export-Reimport-Blocked" internal web/src` ／ `grep -rn "DefaultMaxRows\|10 << 20" internal/service/comboio internal/api`
- `grep -rn "VAL-C12\|RushBase\|rush" internal/service/comboio/csvcore/*.go`
- `grep -n "VAL-C15" docs/design/06-validation.md internal/service/validation/combo.go internal/service/comboio/csvcore/validate.go` ／ `grep -rn old-csv-published-import-requires-gauge-values docs`
- `grep -rn "COLUMN_DEFINITIONS\|combo-list-columns-v" web/src` ／ `grep -n "hitType\|position\|damage\|recipe" web/src/constants/combo-list.ts`
- `grep -n "deleteTags" web/e2e/m27-02a-reachability.spec.ts` ／ `grep -rn "e2e/tsconfig\|tsc" scripts Makefile .github web/package.json`
- `grep -n "未分類\|1024\|it(" web/src/features/combo/moveSurfacing.roster.test.ts` ／ `grep -n "3026\|3057\|283\|314" …roster.test.ts`
- `grep -rn "m31-02-tag-field-drag" docs --include=*.md -l` とヒットした完了報告の中の grep
- `grep -n "5\.5\.9" docs/design/supp-001-detailed-design.md` ／ `grep -rn "sf6-major-update-after-release" docs`
- migrations の down ファイル全数の本文確認 ／ `grep -c "axe_kick_2" migrations/*.sql character_data/ryu*.csv`
- `grep -rn "LastChangedGameVersion\|last_changed_game_version" internal` ／ `grep -n "getByIDSQL = " -A15 internal/repository/move/*.go`
- `grep -rn "47331\|ポート転送\|dev サーバを止めてから" docs/process docs/handover/*.md` ／ `grep -rln "二重起動" docs/process`
- `grep -c "perfect_timing_" character_data/guile*.csv` ／ `grep -rn "perfect_timing" migrations`
- `grep -rn "seedRoster.fixture" web/src` ／ `grep -n "export function surfaceBuckets" -A5 web/src/features/combo/moveSurfacing.ts`
- `grep -rn "準備中" README.md README.txt docs/usermanual/dist-readme.txt`

### C-A 軸 A 束 9

- `grep -n "述語\|sqlite_sequence\|規則 (4)\|000007\|65 箇所\|code-facts\|release-targets\|FormatPreM2003\|000026\|141\|golden" docs/progress/phase4/M33-03-completion-report.md`
- `grep -n "sqlite_sequence\|差 3\|179" docs/progress/phase4/M33-02-completion-report.md`
- `grep -n sqlite_sequence migrations/000001_init_schema.up.sql` ／ `grep -n 34 migrations/000003_data_seed_characters.up.sql`
- `grep -n "述語\|seed 行\|既にある行" scripts/migrate-userdata-prompt.md`
- `grep -n "0000[0-9][0-9]" internal/model/tag.go internal/api/middleware/user.go internal/service/user/service.go`
- `grep -rnP '(?<![0-9])0000(1[0-9]|[2-9][0-9])(?![0-9])' internal/ cmd/ --include='*.go' | grep -v _test.go | grep -v seedgen | grep -v 旧`
- `bash scripts/check-doc-refs.sh` ／ `bash scripts/check-derived-docs.sh`
- `go test ./internal/infra/migration/ ./internal/seedgen/ ./cmd/seedgen/`
- `grep -n "APP_TABLES\|cascade\|規則(4a)\|frozen" scripts/check-migration-license.sh`
- `grep -n "m31-02-tag-field-drag" docs/handover/followup-backlog.md` ／ `grep -rn tag-field-drag docs/progress` ／ `git log -- web/e2e/m31-02-tag-field-drag.spec.ts`
- `grep -rn "backup\|restore" web/src/features/config/SettingsSectionData.tsx` ／ `grep -rn 押せないバックアップ docs`
- `grep -rn "macos\|darwin" scripts/release-targets.sh Makefile` ／ `grep -n tacpendium-darwin docs/design/02-architecture.md`
- `grep -n "設定ファイルのフォルダを開く\|フォルダを開く\|トレイ\|config.toml" docs/usermanual/*.html` ／ `grep -rn trayLabelOpenConfigDir cmd/`
- `grep -n "check-manual-images\|check-release-extraneous\|check-release-archive" .github/workflows/*.yml Makefile` ／ `grep -rln check-release-extraneous --exclude-dir=docs --exclude-dir=node_modules .`
- `ls -a docs/usermanual/images` ／ `grep -n RELEASE_MANUAL_EXCLUDE -A6 scripts/release-targets.sh scripts/build-release-archives.sh`
- `grep -n "他プロジェクト\|combomgr-importer\|automation-project\|autopilot" .gitignore`
- `grep -n "束 D\|前の回のレポート\|揃った表\|誰のファイルを取るか" docs/handover/retrospective-log.md`
- `grep -n -i "切り離\|detached\|空行\|孤立" scripts/check-followup-backlog.sh` ／ followup-backlog.md の表から切り離された `|` 行を数える awk
- `grep -n "^| \*\*D-9[0-9][0-9]\*\*" docs/process/parallel-board.md | grep M33-03`

### C-CD 軸 C・D

```
git log --oneline -1
grep -rniE 'backup|バックアップ|snapshot|VACUUM INTO|rollback|update.?check|latest|releases' internal cmd --include=*.go -l
grep -rniE 'backup|バックアップ|snapshot|VACUUM INTO|update.?check|latest|releases' internal cmd --include=*.go | grep -v _test.go
grep -rn 'migration.Run' --include=*.go . | grep -v _test
grep -n 'Down\|\.Steps\|\.Migrate(\|Force(' -r internal cmd --include=*.go | grep -v _test
grep -rlnE '\.Down\(\)|\.Steps\(-|\.Migrate\(' --include=*_test.go internal cmd
grep -rlnE 'migrate[^ ]* .*down|\.Down\(\)|m\.Steps|goto' scripts Makefile cmd
grep -niE 'migrat|down|backup|release|build|ldflags|trimpath|windowsgui|GOOS|CGO|tags' Makefile
grep -nE -- '-trimpath|-s -w|"-s|-w"|ldflags' Makefile
grep -nE 'ldflags|trimpath|windowsgui|tags|CGO|go build|make |GOOS|-s -w|upx' scripts/release-targets.sh scripts/build-release-archives.sh .github/workflows/release.yml .github/workflows/nightly-crossbuild.yml
grep -nE 'GOFLAGS|env:|go-version|upload|gh release|attest|sign' .github/workflows/release.yml
grep -rn 'go:build' internal cmd --include=*.go ; grep -rn '//go:build' *.go
grep -rnE 'api\.github|github\.com/.*/releases|http\.Get|http\.NewRequest|http\.Client' internal cmd --include=*.go | grep -v _test
grep -rnE "https?://" web/src --include=*.ts --include=*.tsx | grep -v '\.test\.'
grep -rniE 'releases|update.?check|new.?version|新しい(版|バージョン)|latestVersion|appVersion|checkUpdate' web/src
grep -rnE 'ReadBuildInfo|main\.version|appVersion|Version *= *"|var version' cmd internal --include=*.go
grep -rn 'api/health\|health' web/src --include=*.ts --include=*.tsx
grep -n -iE 'backup|restore|disabled' web/src/features/config/SettingsSectionData.tsx
sed -n 480,491p docs/handover/code-facts.md
grep -nE 'バックアップ|backup|ロールバック|更新通知|GitHub Releases' docs/design/02-architecture.md docs/design/requirements.md docs/design/supp-001-detailed-design.md
grep -n 'D-953' docs/process/parallel-board.md
grep -nE 'backup-restore-buttons-disabled|update-notif|update-check|pre-migration|auto-backup|rollback' docs/handover/followup-backlog.md
python3（combmgr-update-strategy.html をテキスト化 → scratchpad/strategy.txt）
ls .github ; grep -lE 'govulncheck|gosec|semgrep|osv' .github/workflows/*.yml
for f in docs/usermanual/dist-readme.txt docs/usermanual/tacpendium-readme.html README.md; do grep -niE 'SmartScreen|ウイルス|Defender|誤検知|警告|antivirus|署名' $f; done
grep -rlE '誤検知|SmartScreen|Avast|CyberCapture' docs | wc -l
grep -rcE '誤検知|SmartScreen|Avast|CyberCapture' docs | grep -v ':0$'
grep -rhoE 'SmartScreen|Avast|CyberCapture' docs | sort | uniq -c
grep -rho '誤検知' docs | wc -l
grep -rnE 'SmartScreen|Avast|CyberCapture' docs
grep -rnE '誤検知' docs | grep -E 'ウイルス|Defender|exe|バイナリ|実行ファイル|AV|署名|アンチ|セキュリティソフト|VirusTotal|B2|B1'
git log --oneline -S 'アンチウイルス' -- docs ; git show 4554e77:docs/usermanual/combmgr-friend-readme.html | grep -nE 'ウイルス|SmartScreen|Defender|誤検知|検知'
git check-ignore -v --no-index web/dist/index.html dist/x.exe
(cd web && pnpm build)
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -tags=embed_web -ldflags="-H=windowsgui" -o <scratchpad>/build/tacpendium-windows-amd64.exe ./cmd/tacpendium
stat -c '%s %n' <exe> ; python3 PE ヘッダ解析
```

### C-E 軸 E

```
git log --oneline -1                                   # 38d6778
grep -n '^#' docs/process/parallel-board.md            # §4 = 1181 行「## 4. 保留事項（開発者判断待ち）」, §5 = 1249 行
grep -n "^| P-10 \|^| P-11 \|^| \*\*P-20\*\*..." docs/process/parallel-board.md
  # P-10=1202, P-11=1203, P-20=1207, P-23=1215, P-26=1218, P-34=1242, P-55=1192
grep -n 'P-5[01]\*\*' docs/process/parallel-board.md   # 範囲 1181–1248 内: P-50=1231, P-51=1230
grep -rnoE ".{0,120}P-NN([^0-9]|$).{0,160}" docs --include=*.md   # 各 P の他所参照
grep -n "P-NN\b" docs/process/parallel-board.md | cut -d: -f1       # board 内出現行
sed -n 66p docs/process/archive/parallel-board-rulings-M22.md       # D-295
sed -n 1162,1163p docs/process/parallel-board.md                    # D-368 / D-367
grep -rniE "safe_?jump|セーフジャンプ" internal web/src migrations character_data docs/design
grep -n "^## 9" docs/handover/phase3/M19-DESIGN-02-suggestion-logic.md   # 84 行
grep -rnw "OKI_TECH_TYPE_LABELS" web/src ; grep -rn "OKI_TECH_TYPE_LABEL_KEYS" web/src
grep -rniE "人手|手入力|誤りを含|不正確|inaccura" README.md README.txt SUPPORT.md DATA-LICENSE.md NOTICE web/src/locales
grep -rn "型 B|dedup|重複" internal/service/setplay/*.go
find docs -name "phase3-to-phase4-handover*"; git log --follow -- docs/handover/phase3/phase3-to-phase4-handover.md
grep -n "data_version|game_version|baseline_version" migrations/000001_init_schema.up.sql
grep -n "循環|自己参照" docs/design/03-data-model.md ; grep -rn "WITH RECURSIVE" internal
grep -oE "\(([0-9]+), \1\)" migrations/000006_data_seed_move_derivations.up.sql
grep -n "display_order|sort_order|move_display_order" migrations/000001_init_schema.up.sql
grep -rn "ORDER BY" internal/repository/move/*.go
```


---

## 完了条件 10 の検査出力（報告書を書いた後に回した）

```
$ bash scripts/check-md-emphasis.sh docs/progress/M41-RESEARCH-01-report.md
検出: 0 行(ファイル指定のためベースライン比較を行わない)

$ bash scripts/check-progress-log-index.sh
OK  .claude/commands/implement_plan.md に索引行の節がある
OK  .claude/commands/implement_plan_full.md に索引行の節がある
OK  .claude/commands/incorporate_plan.md に索引行の節がある
OK  検査した 129 件すべてが progress-log に現れる(ALLOW 除外 17 件)
結果: 違反なし
```

## 完了条件 7: `git status --short`（コミット前）

```
$ git status --short
 M docs/progress/progress-log.md
?? docs/progress/M41-RESEARCH-01-report.md
```

変更は §0.2 で許可された 2 件だけである（本報告の新規作成 ＋ `progress-log.md` への追記）。D-2 のビルドでは、gitignore 対象の `web/dist/` と `web/tsconfig.tsbuildinfo` ができた（追跡ファイルではない）。実行ファイルはリポジトリの外（scratchpad）へ出力し、外部サービスへは送っていない。

---

*以上、M41-RESEARCH-01 調査報告。配置 `docs/progress/M41-RESEARCH-01-report.md`。*
