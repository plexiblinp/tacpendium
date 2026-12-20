# M69-01 完了報告: 画面の小さな直し 4（「複製」の語 ・セットプレイの編集の取り直しの失敗 ・en の一覧の幅 ・プレイヤー比較の 1 行）

- 指示書: `docs/instructions/M69-01-small-fixes-wording-and-release-gaps.md` v1.0.0（Plan Mode 必須）
- ブランチ: `claude/determined-pascal-vhvoki`（セッションの開始時から claude/ ブランチだった。作っていない）
- 着手基点: `271683e1f6ae28128b628e83c6221998983ceb66`
- 進め方: `/ipf`（`implement_plan_full`）。Phase A → B（`tacpendium-reviewer`）→ C → D-0 → D
- 実装のコミット（古い順）:
  - `ca18802` 語 ・セットプレイの編集の取り直しの失敗 ・en の見出し ・比較の 1 行（ロケール 5 言語 ・部品 ・Vitest ・golden ・既存 E2E の語）
  - `8f1cddd` E2E spec 2 本（en の一覧の幅 ・セットプレイの編集の取り直しの失敗）
  - （Phase C の取り込み ・撮影のコミットは §9 に書く）
- スキーマ変更 0 ・マイグレ 0 ・API の変更 0 ・新しい依存 0 ・ブラウザストレージのキーの追加 0 ・`internal/` の差分 0 バイト

---

## 1. Plan の承認（§9.4）

2026-12-19、開発者の返答（逐語）＝「**推し案で承認**」。承認した Plan の 3 点は次のとおり。

| # | 決めること | 決定（推し案） |
|---|---|---|
| 1 | セットプレイの編集の取り直しの失敗の知らせの文 | コンボの編集（`CHANGE-309`）と同じ文＝`comboEditor.refetchError` を使う |
| 2 | en の幅の詰め方 | en の見出し 2 つを短くする＝`comboList.column.position` → 「Position」・`comboList.column.opponentStance` → 「Stance」。表の部品の余白 ・列は変えない |
| 3 | 「複製」の語の範囲 | §3 の表の全部（プリセットの案内文 ・エラー文を含む）。Plan で「別に決めてほしい」と挙げた既定名「{{name}} の複製」も、推し案どおり変える |

§9.3 の撤退条件はどちらにも当たらなかった（§2 の 4 ・6）。

---

## 2. §3.3 着手前の確認（結果）

1. **「コピー」の語の全数**: §3 の表。「写す」意味（`recipeCopy.*`＝文字コピー ・`intake.*`＝プロンプトをコピー ・クリップボード）は対象外として残した。ロケールの全数は、5 言語を平らにして ja の値に「コピー」「複製」を含むキーを全部挙げて仕分けた（python で `json.load` → 平らにする。31 キー → 複製の意味 11 ・写す意味 18 ・`common.duplicate` 1 ・その他 1＝下記）。
2. **`retired-words.test.ts` ・`forbidden-words.test.ts`**: `retired-words` に「コピーして作成 → コピー」（`M29-01` 裁定 2-A）の行が 1 つ在った。`forbidden-words` に「コピー」の行は無い。
3. **セットプレイの編集の取り直しの失敗**: `SetupEditorPage.tsx:89` が `mode === "edit" && setupQ.isError` だけを見ていた（前の data の有無を見ない）。コンボの編集は `ComboEditorLoader.tsx`（`M56-05`）が `refetchFailed = isError && data !== undefined` で分けている。
4. **en の一覧の幅**（使い捨ての Playwright。リュウの仮登録 1 件 ＋ セットプレイ 1 件 ・備考列 ON ・表の枠のはみ出し＝`scrollWidth - clientWidth`。spec はコミットしていない）:

   | 幅 | ja | en | zh-Hans | zh-Hant | ko |
   |---|---|---|---|---|---|
   | 1280 | 0 | **122** | 0 | 0 | 0 |
   | 1440 | 0 | **34** | 0 | 0 | 0 |
   | 1920 | 0 | 0 | 0 | 0 | 0 |

   - 広げていたのは見出し 2 つ（大文字 ・折り返さない）。幅 1280 の en で「STARTING POSITION」150px（ja「始動位置」73px）・「OPPONENT STANCE」147px（ja「相手の状態」86px）。
   - ★**幅 1440 でもはみ出していた**（followup は 1280 だけを挙げていた）。同じ直しで消える。
   - `comboList.column.*` は列の選択（`COLUMN_DEFINITIONS`）とカードの表示（`ComboCard.tsx`）のラベルにも使われている ⇒ en ではそちらも短くなる（Plan で示した）。
5. **確認ダイアログ**: `UserDeleteConfirmDialog.tsx` が `shown.playerCompareSessions`（件数の口の値）を「0 件でも出す」と書いて出していた。
6. **既存のテストの前提**（語 ・セットプレイの編集 ・一覧の幅 ・利用者の削除）:
   - 一字一句で語を比べるもの: E2E 3 か所（`m44-05` の題名 ・`m24-05` の題名 ・`m20-04` の既定名）、Vitest 4 本（`PresetListTable.test` ・`PresetCopyDialog.test` ・`PresetEditPage.test` ・`retired-words.test`）、golden 1（`setup-editor-page.golden.json`）。⇒ 撤退条件 2 の「大量」には当たらない。
   - 表の幅の spec（`@e2e-watch: combo-table-width`）: `m24-03` ・`m44-02` ・`m56-03` ・`m56-05`（`e2e-specs-for-files.sh` で引いた）。どれも ja だけを見る。
   - セットプレイの編集の取り直し: `m66-01-setup-editor-refetch.spec.ts`（成功の側＝入力が残る ・送る版は開いたときの版）。
   - 利用者の削除: `UserDeleteList.test.tsx`（3 件で出る）・`m61-01-user-delete.spec.ts`（1 件で出る）。どちらも 1 件以上なので、0 件で隠しても期待は変わらない。
7. **段 (ii) の基準値**: 編集を始める前に取り終えた（§7.1）。

---

## 3. 作ったもの（as-built）

### 3.1 「複製」の語（§4.1 ・`D-1436`）

| キー | ja（旧 → 新） | en ・zh-Hans ・zh-Hant ・ko（新） |
|---|---|---|
| `common.copy`（プリセット一覧のボタン） | コピー → **キーを消し、`common.duplicate`（複製）を使う** | Clone ・创建副本 ・建立副本 ・복제（`common.duplicate` の既存の値） |
| `setup.editor.copy`（セットプレイの複製の導線） | コピー → **キーを消し、`common.duplicate` を使う** | 同上 |
| `comboEditor.titleCopy` | コンボ新規登録（コピー元: #N）→ （**複製元**: #N） | New combo (cloned from #N) ・新建连招（副本来源 #N）・新增連段（副本來源 #N）・새 콤보 (#N에서 복제) |
| `setup.editor.createFromCopyTitle` | セットプレイ登録（コピー元: #N）→ （**複製元**: #N） | New setup (cloned from #N) ・新建 setup（副本来源 #N）・新增 setup（副本來源 #N）・새 setup (#N에서 복제) |
| `preset.table.customEmpty` | …「コピー」から作れます → 「**複製**」から | "Clone" ・“创建副本” ・「建立副本」 ・"복제" |
| `preset.edit.readOnlyNotice` | …「コピー」でカスタム… → 「**複製**」で | 同上の語 |
| `preset.table.builtinNote` ・`errors.api.builtin_protected` | コピーしてカスタム… → **複製して** | clone it ・创建副本作为 ・建立副本作為 ・복제하여 |
| `errors.api.invalid_base_preset` | コピー元には… → **複製元**には… | to clone from ・要创建副本的 ・要建立副本的 ・복제할 |
| `preset.copyDialog.body` | をコピーして…すべてコピーされ… → を**複製**して…すべて**引き継がれ**… | Clone … carried over ・为…创建副本…沿用 ・為…建立副本…沿用 ・복제하여…그대로 이어지며 |
| `preset.copyDialog.defaultName` | {{name}} のコピー → {{name}} の**複製** | Clone of {{name}} ・{{name}} 的副本（不変）・{{name}} 的副本（不変）・{{name}} 복제본 |

- **zh-Hant の旧「複製」**（`common.copy` ・`setup.editor.copy`）は中国語では「写す（コピー）」の語であり、`recipeCopy.label`（複製文字）と重なっていた。⇒ `common.duplicate`（建立副本）へ揃えたことで、ja と同じく文字コピーと見分けられる形になった。
- **変えていないもの**（「写す」意味）: `recipeCopy.*`（文字コピー ・文字でコピー ・メニュー）・`intake.*`（プロンプトをコピー ・クリップボード）。
- **コードの側**: `PresetListTable.tsx` ・`SetupEditorHeader.tsx` が `common.duplicate` を引く。`data-testid`（`preset-copy-<id>` ・`setup-editor-copy`）・URL のクエリ（`?copyFrom=`）・識別子（`onCopy` ・`PresetCopyDialog` ・`titleCopy` のキー名）は変えていない（画面の語だけの話）。
- **失効していた注記を直した**: `ComboTableRow.tsx:451` ・`ComboDetailPage.tsx:193` の `M68-01` の注記「プリセット一覧の common.copy は変えない」（本サブで改めたため）、`PresetCopyDialog.tsx` の「en は『Copy of <ベース名>』」、`SetupEditorPage.tsx` の「（コピー元: #N）と同じ形」、`SetupEditorHeader.tsx` の「セットプレイ編集にもコピー」。
- **`retired-words.test.ts`**: 「コピーして作成」の行の `useInstead` を「コピー」→「**複製**」、理由を `D-1436` へ直した。★**退けた語「コピー元」→「複製元」を 1 行足した**（推測で決めた＝§3.5）。「コピー」の 1 語は退けられない（「写す」意味で今も生きた語）。
  - ★足した行が、golden のテストの**データの名前**「コピー元」（セットプレイの fixture の名前。画面の語ではない）に当たった（走査は `web/src` の `.json` も見る）。⇒ fixture の名前を「複製元」へ変えて golden を作り直した（§5.2）。

### 3.2 セットプレイの編集の取り直しの失敗（§4.2）

`web/src/pages/SetupEditorPage.tsx`。コンボの編集（`ComboEditorLoader.tsx`）の形をそのまま写した。

- `refetchFailed = mode === "edit" && setupQ.isError && setupQ.data !== undefined`。
- `refetchFailed` のときは「読み込みエラー」の画面へ替えず、フォームを描き続ける。見出しの直下に知らせを出す（`role="status"` ・`data-testid="setup-editor-refetch-error"` ・class はコンボの編集と同じ警告の帯 ・文は `comboEditor.refetchError`＝§9.4-1 の決定）。
- 知らせの場所は出さないときも `null` で取っておく（後ろの兄弟の位置をずらさない＝知らせが出入りしてもフォームがアンマウントされない。コンボの編集と同じ注記）。
- 初めの取得の失敗（`data` が無い）は今の「読み込みエラー」のまま。
- 送る版（`CHANGE-324`＝開いたときの版）・入力の投入（`useSetupEditorForm`）は触っていない。

### 3.3 en の一覧の幅（§4.3）

- en の `comboList.column.position` を「Starting position」→「**Position**」、`comboList.column.opponentStance` を「Opponent stance」→「**Stance**」へ（§9.4-2 の決定）。ja ・zh ・ko の値 ・表の部品（余白 ・列 ・class）は 1 バイトも変えていない。
- 直した後の実測は §5.3 の (3) と E2E（§5.1）。幅 1280 ・1440 とも、一覧（閉じた ・開いた）・マイコンボではみ出し 0。
- ★en では列の選択 ・カード表示のラベルも「Position」「Stance」になる（同じキー。§2-4）。絞り込みの欄のラベル（`comboList.filter.*`）・詳細の状況（`comboDetail.situation.*`）は別のキーで、変えていない。

### 3.4 プレイヤー比較の 1 行（§4.4 ・`D-1437`）

`web/src/features/user/UserDeleteConfirmDialog.tsx`: `shown.playerCompareSessions > 0` のときだけ「プレイヤー比較の記録 N 件も消えます。」の段落を出す。1 件以上なら今のまま出す。件数の口（`deletion-preview`）・削除の振る舞い ・件数の 1 行 ・取り返せない旨は変えていない。

### 3.5 推測で決めたこと（§9.2）

- **推測**: 知らせの目印は `data-testid="setup-editor-refetch-error"`（コンボの編集の `combo-editor-refetch-error` に倣った）。
- **推測**: 退けた語へ「コピー元」→「複製元」を足した（§1.2-1 の「題名は『複製元』」が戻らないための網。足さなくても DoD は満たす）。
- **推測**: zh ・ko の訳（「副本来源 ／ 副本來源」・「에서 복제」・「복제본」・「创建副本作为」等）。`common.duplicate` の既存の語に寄せた。
- **推測**: 使わなくなったキー `common.copy` ・`setup.editor.copy` は消した（残すと「同じ操作に 2 つのキー」になり、次の担当が古い方を引く）。

### 3.6 変えていないもの（§7.1-2）

- API ・スキーマ ・`internal/` ・`migrations/` ・`go.mod` ・`web/package.json`: 差分 0。
- ja の一覧の見た目: ja の値と表の部品を変えていない（幅の spec `m56-05` ・`m44-02` ・`m24-03` ・`m56-03` は段 (i) ・段 (ii) で緑）。
- 「写す」意味の「コピー」: §3.1 のとおり。

---

## 4. 変更統計

`git diff --stat 271683e`（`8f1cddd` の時点。新規ファイル 2 本＝`m69-01-*.spec.ts` は `+` だけであり、deletions は無い）:

```
 web/e2e/m20-04-preset-management.spec.ts           |   2 +-
 web/e2e/m24-05-setup-link-and-copy.spec.ts         |   4 +-
 web/e2e/m44-05-layout-and-titles.spec.ts           |   2 +-
 web/e2e/m69-01-list-width-en.spec.ts               | 153 +++++++++++++++++++++
 web/e2e/m69-01-setup-editor-refetch-error.spec.ts  |  87 ++++++++++++
 .../features/combo/components/ComboTableRow.tsx    |   2 +-
 .../preset/components/PresetCopyDialog.test.tsx    |  20 +--
 .../preset/components/PresetCopyDialog.tsx         |   2 +-
 .../preset/components/PresetListTable.test.tsx     |  12 +-
 .../features/preset/components/PresetListTable.tsx |   3 +-
 .../setup/components/SetupEditorHeader.tsx         |   4 +-
 web/src/features/user/UserDeleteConfirmDialog.tsx  |  14 +-
 web/src/features/user/UserDeleteList.test.tsx      |  40 ++++++
 web/src/locales/en.json                            |  24 ++--
 web/src/locales/ja.json                            |  20 ++-
 web/src/locales/ko.json                            |  20 ++-
 web/src/locales/retired-words.test.ts              |  12 +-
 web/src/locales/zh-Hans.json                       |  18 ++-
 web/src/locales/zh-Hant.json                       |  18 ++-
 web/src/pages/ComboDetailPage.tsx                  |   2 +-
 web/src/pages/PresetEditPage.test.tsx              |   4 +-
 web/src/pages/SetupEditorPage.golden.test.tsx      |   2 +-
 web/src/pages/SetupEditorPage.test.tsx             |  54 +++++++-
 web/src/pages/SetupEditorPage.tsx                  |  23 +++-
 .../pages/testdata/setup-editor-page.golden.json   | 100 +++++++-------
 25 files changed, 496 insertions(+), 146 deletions(-)
```

- ロケールの deletions がやや多いのは、消した 2 キー（`common.copy` ・`setup.editor.copy`）× 5 言語の分。
- ロケールの JSON は python の `json.load` → 値の差し替え → `json.dumps(indent=2, ensure_ascii=False) + "\n"` で書いた（書く前に旧値を確かめた。事前に 5 ファイルとも、読んで書き直すとバイトが一致することを確かめてある）。`scripts/locale-merge.mjs` は ja ・en を受け付けず、キーの削除もできないため使っていない。5 言語のキーの一致は `locales.test.ts` が段 (ii) で見ている（緑）。

---

## 5. テスト

### 5.1 足したテスト

| ファイル | 中身 |
|---|---|
| `web/src/pages/SetupEditorPage.test.tsx`（`describe("★M69-01 取り直しの失敗")`） | (a) 前のデータが在れば、取り直しが失敗してもフォームは**同じ DOM のまま**（アンマウントされない）・題名が残り ・読み込みエラーに替わらず ・知らせ（`role="status"`）が出る。次の取り直しが成功したら知らせが消える ／ (b) 初めの取得の失敗は今のまま読み込みエラーを出し、フォームを出さない |
| `web/src/features/user/UserDeleteList.test.tsx` | 0 件なら比較の 1 行が無い（件数の 1 行 ・取り返せない旨は出る ・削除は押せる）／ 1 件なら出る（境界） |
| `web/e2e/m69-01-list-width-en.spec.ts`（新規 ・目印 `// @e2e-watch: combo-table-width`） | en（ブラウザの言語 en-US）・備考列 ON ・セットプレイを持つ行 ・幅 **1280 と 1440** で、一覧（閉じた ・開いた）・マイコンボの表が枠に収まる。見出しが「Position」「Stance」で、備考列が出ていることも見る |
| `web/e2e/m69-01-setup-editor-refetch-error.spec.ts`（新規） | 実物の画面で、取り直しの GET を 500 にして窓へ戻すと、入力が残り ・知らせが出て ・読み込みエラーに替わらない。GET を戻すと知らせが消え、入力は残る（Vitest より強い確かめとして足した。指示書の §5 は Vitest だけを求めていた） |

- 語（ロケール 5 言語 ・題名）は、既存の `PresetListTable.test`（ja ・en）・`PresetCopyDialog.test`（ja ・en）・`PresetEditPage.test`（ja ・en）・golden（ja ・en の題名）・`retired-words.test` が新しい語で見ている（§5.2）。

### 5.2 直したテスト ・golden

- E2E: `m44-05`（「コンボ新規登録（複製元: #N）」）・`m24-05`（「セットプレイ登録（複製元: #N）」と注記）・`m20-04`（既定名「SRK 記法 の複製」）。
- Vitest: `PresetListTable.test`（ボタン「複製」/「Clone」・案内文 2 つ × ja ・en）・`PresetCopyDialog.test`（既定名 ・本文 × ja ・en、マークアップの検査の期待 ・describe 名）・`PresetEditPage.test`（`readOnlyNotice` × ja ・en）・`retired-words.test`（§3.1）。
- golden（`SUPP-001` §5.5.10）: `TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/pages/SetupEditorPage.golden.test.tsx` で作り直した。差は **語だけ**（50 行 ↔ 50 行）。中身を `git diff` の `+`/`-` 行で数えた:

  ```
  - "> コピー"           30 → "> 複製"           30   （複製の導線 ・ja）
  - "> Copy"              5 → "> Clone"           5   （同 ・en）
  - "コピー元: #N"        8 → "複製元: #N"        8   （題名 ・ja）
  - "copied from"         1 → "cloned from"       1   （題名 ・en）
  - value="コピー元"      5 → value="複製元"      5   （fixture のセットプレイの名前が入力欄に出る行 ・ja 4 ・en 1）
  - "name": "コピー元"    1 → "name": "複製元"    1   （fixture が送った名前）
  計 50 行 ↔ 50 行（git diff 271683e の - 行を grep -cF で数えた。合計は grep -c '^-' と一致）
  ```

  - 最後の 2 行は fixture の名前の変更による差（§3.1 の retired-words の行に当たったため。画面の語ではない）。
  - ★**取り直しの失敗の場面は golden に無い**（golden の場面は初期表示 ・保存 ・競合等であり、取り直しを含まない）。⇒ §2.3 の「取り直しの失敗の場面の差」は出ない。場面を足すかは判断が要るので足していない（§5.1 の Vitest と E2E が見る）。

### 5.3 破壊確認（§4.5）

各破壊は、元のファイルを scratchpad へ写してから変え、確かめた後に写し戻した（`git restore` は deny のため）。

- **(1) 取り直しの失敗**: `SetupEditorPage.tsx` の `refetchFailed` を `false && …` にした ⇒ `pnpm exec vitest run src/pages/SetupEditorPage.test.tsx src/features/user/UserDeleteList.test.tsx --reporter=verbose`（(2) と同時）:

  ```
  × … ★M69-01 取り直しの失敗 > 前のデータが在るなら、フォームは同じまま残り、知らせが出る
  ✓ … ★M69-01 取り直しの失敗 > 初めの取得の失敗(前のデータが無い)は、今のまま読み込みエラーを出し、フォームを出さない
  ```

  同じ破壊で E2E `m69-01-setup-editor-refetch-error` も赤（`EXIT=2`。`expect(locator).toBeVisible() failed` ・`element(s) not found`＝知らせが出ない）。
- **(2) 0 件の条件**: `UserDeleteConfirmDialog.tsx` の条件を `(true || shown.playerCompareSessions > 0)` にした ⇒

  ```
  × … ★M69-01 プレイヤー比較の記録が 0 件なら、確認に比較の 1 行を出さない
  ✓ … ★M69-01 プレイヤー比較の記録が 1 件なら、確認に比較の 1 行を出す(境界)
        Tests  2 failed | 27 passed (29)
  ```

- **(3) en の幅**: en の 2 つの見出しを旧の値へ戻した ⇒ `make e2e-only P="m69-01"` は `EXIT=2`。★ただし 1 度目の赤は**見出しの文字の検査**（`getByText("Position")`）で落ちたものであり、はみ出しの検査が効くことは示せていなかった。⇒ 見出しの文字の 2 行も一時的に外して回し直した:

  ```
      Error: 一覧(閉じた) ・幅 1280
      Expected: <= 0
      Received:    123
      Error: 一覧(閉じた) ・幅 1440
      Expected: <= 0
      Received:    34
    2 failed
  ```

- 写し戻した後:

  ```
  $ git status --short
  ?? web/e2e/m69-01-list-width-en.spec.ts
  ?? web/e2e/m69-01-setup-editor-refetch-error.spec.ts
  ```

  （この時点ではまだコミット前の新規 spec 2 本だけ。追跡しているファイルの差分は 0＝`git diff --stat` が空。さらに戻したことを `grep -c` で確かめた：`refetchFailed = mode` 1 件 ・`playerCompareSessions > 0 &&` 1 件 ・en の `"Stance"` 在り ・spec の `getByText("Stance"` 1 件）

---

## 6. 開発者の手動確認（§7.1-4）

**2026-12-19 に開発者が実施した**: (a) OK（ただし「逆にわかりにくくなった」⇒ §10 の決定。戻した後の形も OK）／ (b) OK（タブを替えなくても帯が出入りした ⇒ §10.3。説明の後に OK）／ (c) OK（Windows の表示スケールで幅 1280 が拡大して見えたため、最大化して `window.innerWidth` で確かめる手順を案内した）／ (d) OK。**(a)〜(d) すべて OK**。製造は (a)〜(d) を自動テストでも確かめた（下表。(a) の行は §10 で「コピー」「コピー元」へ戻った）。補助の撮影は §6.1。

| # | 確かめること | 自動テストでの確かめ |
|---|---|---|
| (a) | プリセット一覧 ・セットプレイの複製 ・複製先の題名が「複製」「複製元」 | `PresetListTable.test` ・golden ・`m20-04` ・`m24-05` ・`m44-05` |
| (b) | セットプレイの編集を開いたままサーバーを止め、窓へ戻ってもフォームが残り、上に知らせが出る | `m69-01-setup-editor-refetch-error`（サーバーは止めず、GET を 500 にして代えた）・`SetupEditorPage.test` |
| (c) | en で一覧の備考列を出し、幅 1280 で表が枠に収まる | `m69-01-list-width-en`（1280 ・1440） |
| (d) | プレイヤー比較の記録が無い利用者を消す確認に、比較の文が出ない | `UserDeleteList.test`（0 件） |

### 6.1 撮影（`docs/progress/M69-01-shots/`・幅 1280）

| ファイル | 中身 | 撮り方 |
|---|---|---|
| `a1-preset-list-w1280.png` | プリセット一覧の行のボタン「複製」 | 使い捨ての spec（コミットしていない。撮った後に消した） |
| `a2-setup-editor-duplicate-link-w1280.png` | セットプレイの編集の見出しの右の「複製」 | 同上 |
| `a3-setup-create-from-duplicate-title-w1280.png` | 複製先の題名「セットプレイ登録（複製元: #N）」 | 同上 |
| `b1-setup-editor-refetch-error-w1280.png` | 取り直しの失敗の知らせ ・入力（「…-書きかけ」）が残る | `M69_01_SHOTS=1 make e2e-only P="m69-01-setup-editor-refetch-error"`（コミットした spec の撮影の口） |
| `c1-combo-list-en-memo-w1280.png` | en ・備考列 ON の一覧（見出し Position ・Stance） | 使い捨ての spec |
| `d1-user-delete-confirm-no-player-compare-w1280.png` | 比較の記録が 0 件の利用者の削除の確認（比較の文が無い） | 使い捨ての spec |

- ★コンボの「（複製元: #N）」の題名（a4 のつもり）は、使い捨ての spec の題名の待ちが外れて撮れなかった（`EXIT=2`。他の 5 枚は撮れた）。同じ題名は E2E `m44-05`（段 (i) ・段 (ii) で緑）が一字一句で見ている。撮り直していない。
- 使い捨ての spec は撮った後に `rm` した（`git status --short` に残っていない）。

---

## 7. 自己テストの結果（段 (i) ・段 (ii)）

### 7.1 基準値（着手基点 `271683e`。編集を始める前に、裏で 1 本ずつ順に取った）

```
make test-go-debug > base-go.txt 2>&1; echo "GO_EXIT=$?"     → GO_EXIT=0 ・grep -cE "^--- FAIL" = 0 ・ok 77 パッケージ
make test-web > base-web.txt 2>&1; echo "WEB_EXIT=$?"        → WEB_EXIT=0 ・Test Files 342 passed (342) ・Tests 5004 passed (5004)
make e2e > base-e2e.txt 2>&1; echo "E2E_EXIT=$?"             → E2E_EXIT=0 ・674 passed (13.7m)
```

（基準値の E2E は、§2-4 の使い捨ての計測 spec を消した後に回した＝`git status --short` が空、HEAD `271683e`）

### 7.2 段 (i)

- `make test-web-related F="src/pages/SetupEditorPage.tsx src/features/user/UserDeleteConfirmDialog.tsx"` → `EXIT=2`（golden 16 ・新しいテスト 1 が赤）。golden は語の差なので作り直した。新しいテストの赤は、テストの描き直しの起こし方の誤り（同じ値の `setState` は描き直さない）であり、同じ木で描き直す `rerenderSame` を足して直した。
- `make test-web` → `EXIT=2`（4 本＝§3.1 の fixture の名前 ・`PresetEditPage.test` 2 ・`PresetCopyDialog.test` 1）→ 直した後 `EXIT=0` ・`Test Files 342 passed (342)` ・`Tests 5009 passed (5009)`。
- `cd web && pnpm typecheck:e2e` → `TCE=0` ／ `pnpm lint` → `LINT=0`。
- 段 (i) の E2E（`e2e-specs-for-files.sh` が出した表の幅の 5 本 ＋ `e2e-specs-for-route.sh` の中から語 ・セットプレイの編集 ・利用者の削除 ・en を見るもの）:

  ```
  make e2e-only P="m24-03-recipe-readability.spec.ts m44-02-list-display.spec.ts m56-03-quick-register.spec.ts m56-05-inline-edit-compact.spec.ts m69-01 m20-04-preset-management.spec.ts m24-05-setup-link-and-copy.spec.ts m44-05-layout-and-titles.spec.ts m61-01-user-delete.spec.ts m66-01-setup-editor-refetch.spec.ts m51-02a-editors-en.spec.ts m51-03-cjk-languages.spec.ts m45-03-duplicate-link.spec.ts m68-01"
  → EXIT=0 ・83 passed (2.3m)
  ```

### 7.3 段 (ii)（`8f1cddd` の上）

```
make test-go-debug > s2-go.txt 2>&1; echo "GO_EXIT=$?"     → GO_EXIT=0 ・grep -cE "^--- FAIL" = 0 ・ok 77 パッケージ
make test-web > s2-web.txt 2>&1; echo "WEB_EXIT=$?"        → WEB_EXIT=0 ・Test Files 342 passed (342) ・Tests 5009 passed (5009)
make e2e > s2-e2e.txt 2>&1; echo "E2E_EXIT=$?"             → E2E_EXIT=0 ・677 passed (15.7m)＝基準値 674 ＋ 本サブの新規 3（en の幅 2 ・取り直しの失敗 1）
```

- 常設の検査（リリース系 5 本を除く 23 本。1 本目は `check-artifact-integrity.sh`。`bash scripts/<名前>.sh > out 2>&1; echo EXIT=$?`）: 23 本すべて `EXIT=0`（`8f1cddd` の上 ・本報告を書く前）。本報告 ・レビュー報告 ・progress-log を書いた後に回し直す（§9.2）。

---

## 8. ■ 併せて更新が要るもの

- **消費した番号**: なし（CHANGE は設計卓が受理の手番で起票する＝指示書のヘッダ。製造は自採番しない）。
- **番号の写し先**: なし。
- **消費したマイグレ連番**: なし（`migrations/` の差分 0）。
- **版を上げた文書の参照元**: なし（設計書 ・運用文書の版は上げていない）。
- **設計卓へ申し送るもの**（設計伝達レポート §4 に原稿を置く）:
  - 利用者向けマニュアルの源泉 `docs/usermanual/tacpendium-readme.html` に「既存の 1 件を複製する」意味の「コピー」が残っている（`grep -c "コピー" docs/usermanual/tacpendium-readme.html` → 18 行。うち「写す」意味 4 行〔461 ・933 ・940 ・948〕、**複製の意味 14 行**〔442 ・570 ・577 ・600 ・697 ・713 ・714 ・733 ・738 ・745 ・746 ・764 ・781 ・994〕。`M68-01` の「複製」も反映されていない）。指示書の成果物に無いため触っていない。
    - ★**訂正**（Phase C ・レビューの質問）: 初稿は「着手時に `grep` で 9 行」と書いていた。**`grep -n … | head` の先頭 10 行から「写す」意味の 1 行を除いた数であり、`head` で切った出力を数えた誤り**だった（製造 CLI の「全数を数えるための出力を `head` / `tail` で切らない」＝`D-881` と同型）。
  - `DES-005` の語（§5.4 ・§5.9 ・§5.9.1 ・プリセット一覧）・§5.9 の取り直しの失敗 ・§5.16 の比較の 1 行 ・一覧の en の見出しの反映（CHANGE の原稿は設計伝達レポート §6）。
  - Go 側（`internal/`）のエラー文に「コピー」が残っていても、画面はフロントの訳（`errors.api.*`）を出すので画面には出ない。本サブは API を変えないため Go を触っていない（Go 側の文言の有無は数えていない）。

（実施の状態＝progress-log への索引行 ・設計伝達レポートの作成は Phase D の事実であり、§9 に書く）

---

## 9. レビューと取り込み

- レビュー: `docs/progress/m69-01-review.md`（`tacpendium-reviewer` で起動＝読み取り専用の定義。報告書の保存は製造）。
- 作業ツリーの指紋: 起動の前 `34a7073dc5f6e69c5544237216f1a2af4ece739b4ea9111d731c8b2b6714529d` ＝ 後 `34a7073dc5f6e69c5544237216f1a2af4ece739b4ea9111d731c8b2b6714529d`（一致。HEAD `f34eef9`）。
- 集計: **高 1 ／ 中 3 ／ 低 3 ＝ 全 7 件（ほかに質問 1）・採用 5 ／ 不採用 2（低-1 ・低-2）・「高」の不採用 0 件・再レビュー往復 0 回**（上限 2）。採否と理由はレビュー報告書の末尾「取り込み結果（自動トリアージ）」。
- 取り込みのコミット: `0adbb20`（高-1 の godoc ・低-3 の後片付けの順 ・レビュー報告 ・撮影）。

### 9.1 取り込み後の段 (ii)（`0adbb20` の上）

```
make test-go-debug > s3-go.txt 2>&1; echo "GO_EXIT=$?"     → GO_EXIT=0 ・grep -cE "^--- FAIL" = 0
make test-web > s3-web.txt 2>&1; echo "WEB_EXIT=$?"        → WEB_EXIT=0 ・Test Files 342 passed (342) ・Tests 5009 passed (5009)
make e2e > s3-e2e.txt 2>&1; echo "E2E_EXIT=$?"             → E2E_EXIT=0 ・677 passed (15.1m)
```

### 9.2 常設の検査（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書いた後）

リリース系 5 本を除く全数 23 本。1 本目は `check-artifact-integrity.sh`。各 `bash scripts/<名前>.sh > out 2>&1; echo EXIT=$?`（HEAD `0adbb20` ＋ 未コミットの報告類 4 ファイル＝本報告 ・レビュー報告 ・設計伝達レポート ・progress-log）:

```
check-artifact-integrity EXIT=0
check-actions-sha-pin EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-e2e-watch EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

- 報告類のファイル引数: `bash scripts/check-md-emphasis.sh docs/progress/M69-01-completion-report.md docs/progress/m69-01-review.md docs/handover/design-reports/20261219-m69-01-design-exceptions.md` → `EMPH_EXIT=0`（検出 0 行）。
- 本節 ・§9.3 を書いた後に、完了報告を入力に取る 3 本（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）とファイル引数の `check-md-emphasis.sh` を回し直した → `check-progress-log-index EXIT=0` ・`check-completion-report-md-emphasis EXIT=0` ・`check-doc-inventory EXIT=0` ・`check-md-emphasis`（ファイル引数 3 本）`EXIT=0`。

### 9.3 progress-log の索引行 ・設計伝達レポート

- `docs/progress/progress-log.md` の末尾へ索引行（`### M69-01: …（2026-12-19）`）を追記した。直後の `bash scripts/check-progress-log-index.sh` → `EXIT=0`（違反なし）。
- 設計伝達レポート `docs/handover/design-reports/20261219-m69-01-design-exceptions.md` を作成した（§2 の契約違反の独自判断は 0 件）。

---

## 10. 追補: 手動確認を受けた開発者の決定（2026-12-19・同じセッション）

### 10.1 決定（逐語）

> テキストコピーはアイコンだけにして、複製はコピーに戻した方が良い気がしてきた。このセッションで対応可能なら設計伝達でこの件を書いて修正をしてください。

### 10.2 入れたもの

- **レシピの文字コピーの口（`M68-01`）をアイコンだけにした**: `RecipeCopyMenu.tsx` の見える文字（`{label}`）を外した。全面（一覧の行 ・カード ・マイコンボ ・詳細の上の操作の行 ・詳細のセットプレイのカード ・一覧のセットプレイのツリー）がこの 1 部品を通る。▾ のメニュー ・読み上げ名 ・`title` は不変。`card` ・`detail` の横の余白は `px-3` → `px-2`。
- **「複製」を「コピー」へ戻した**: §3.1 の語の変更をすべて `271683e` の値へ戻し、さらに `M68-01` がコンボの一覧 ・詳細に入れた `common.duplicate`（複製）も消して `common.copy` へ戻した。`git diff 271683e -- web/src/locales` は en の見出し 2 つ（§3.3）と `common.duplicate` の削除だけ。
- テスト ・E2E ・golden: §5.2 で「複製」へ直した期待値を「コピー」へ戻した。`M68-01` が「複製」で引いていた `ComboTable.test` ・`ComboDetailPage.test` ・`GameUpdateCombosPage.test` ・E2E `m28-02c`（`exact: true` を足した）・`m58-02`（題名 ・注記）も「コピー」へ。`RecipeCopyMenu.test` は「見える文字が空 ・アイコンが在る」を見る形へ。golden は作り直して `271683e` と同一（`git diff 271683e -- web/src/pages/testdata` が空）。
- 退けた語の網: 「コピーして作成」の `useInstead` を「コピー」へ戻し、「複製元」→「コピー元」の行を足した（「コピー元」を退けていた行は消した）。
- 撮影: `docs/progress/M69-01-shots/e-icononly-*.png`（6 枚。`m68-01` の spec の撮影の口の置き場を一時的に差し替えて撮り、元へ戻した＝同 spec の差分は 0）。§6.1 の a1 〜 a3 は戻す前の「複製」の画面であり、記録として残す。
- 設計伝達レポートに §0 を足した（§1-1 を戻した ・`CHANGE-326` の一部が失効する ・マニュアルの申し送り §4-2 は不要になった）。

### 10.3 (b) の「タブを替えなくても帯が出入りした」について

- 取り直しの合図は TanStack Query の `focusManager` が聞く `visibilitychange` だけである（`query-core` 5.102.8 の `focusManager.js` 12 行目）。ブラウザの窓が別のアプリに全面で覆われる ・最小化されると、タブを替えなくても「隠れた」扱いになり、見えたときに取り直す。
- `web/src/` に定期の取り直し（`refetchInterval`）・一斉の取り直し（`refetchQueries` ・`resetQueries`）は 0 件（`grep`）。取り直しの最中も `status` は `error` のまま（データがあるとき）なので、取り直しの間に帯が消えることは無い。
- ⇒ 「サーバを止めた後に窓へ戻る → 帯が出る ／ サーバを起動した後に窓へ戻る → 帯が消える」なら想定どおり。**サーバが止まったままで帯が消えたのなら別の原因**であり、開発者へ確かめた ⇒ **開発者が OK とした（解消）**。

### 10.4 テスト（追補の上）

- 段 (i): 関係する Vitest（`src/features/combo` ・`src/pages` ・`src/features/preset` ・`src/locales` ・`src/features/setup`）177 files ・2859 passed ／ `pnpm typecheck:e2e` EXIT=0 ／ `pnpm lint` EXIT=0 ／ `make e2e-only P="m20-04 m24-05 m28-02c m44-05 m58-02 m68-01 m69-01 m45-03"` 66 passed。
- 段 (ii)（追補の作業ツリーの上。裏で 1 本ずつ順に）: `go test -count=1 ./...` GO_EXIT=0 ／ `make test-web` 342 files ・5009 passed（WEB_EXIT=0）／ `make e2e` 677 passed（14.6m・E2E_EXIT=0）。
- 常設の検査: §9.2 と同じ 23 本がすべて EXIT=0（追補の作業ツリー ＋ 本節 ・設計伝達レポート §0 を書いた状態）。
- ★追補は自動レビューを通していない（開発者の決定を逐語で入れた戻しであり、§9 のレビューの後に入った）。
