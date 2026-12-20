# M68-01 完了報告: レシピをクリップボードへ文字でコピーする

- 指示書: `docs/instructions/M68-01-recipe-copy-to-clipboard.md` v1.0.0（Plan Mode 必須）
- ブランチ: `claude/vigilant-knuth-r83v7t`
- 着手基点: `be0640a128b9f184fdac4fc7c1bb42ff0245de4a`
- 進め方: `/ipf`（`implement_plan_full`）。Phase A → B（`tacpendium-reviewer`）→ C → D-0 → D
- 実装のコミット（古い順）:
  - `e2dd1d0` 文字の組み立て（純粋関数）・コピーの口の部品 ・選択の共有 ・ロケール 5 言語
  - `35bdd07` 置き場（一覧 ・マイコンボ ・カード ・詳細 ・セットプレイ 2 面）
  - `c4328f6` E2E spec
  - `befd42b` **ラベルの見直し**（戻せるように独立させた 1 本。§3.6）
  - `aaf4674` 撮影の口（`M68_01_SHOTS=1` のときだけ撮る）
  - `88ef5d6` `m58-02` のボタンの数の追従（段 (ii) で見つけた＝§7.3）
  - `d6b1758` 詳細のセットプレイのカードの口をボタンの行の上へ ＋ 撮影（§6.1）
  - `1b4c60c` レビューの取り込み（§9）

---

## 1. Plan の承認（§9.4）とモックの決定の引用

### 1.1 Plan の段の問いへの答え（2026-12-04・開発者）

| §9.4 | 決定 |
|---|---|
| 置き場（撤退条件 1 に当たった） | 「推奨案希望だが先にモックで見せて欲しい」＝**行の先頭の列（▸ セットプレイ ／ ✎ 直す の縦の並び）の一番下に積む**。カードも同じ部品 |
| -1 選択を覚えるか | **「覚えない」**。ブラウザストレージのキーを足さず、台帳も変えない |
| -2 並び | 設計卓の推しのまま（キャラ ・状況 → レシピ → 数値 → 備考。チェックの無い行 ・空の値は出さない） |
| -4 セットプレイ | **「親のコンボから引く (Recommended)」** |
| 文字の形 | **「生の文字列のまま (Recommended)」**（`中P {目押し}`。書き出し ・ホバーと同じ＝`DES-005` §5.4 `CHANGE-203`） |

### 1.2 モックの決定（2026-12-04・開発者）

モック（幅 1280 の表の行 ・▾ を開いたメニュー ・幅 390 のカード ・詳細の上の操作の行 ・ツリーの項目 ・詳細のセットプレイのカード ・コピーされる文字の例）を見せた。答えの逐語:

> 確認したいことは全てOK。モックの内容でほぼ良いですが、プルダウンではなく、「レシピ」の部分を押したら、メニューを出さずにコピーされるようにして欲しいです。それと、「レシピ」という表記はわかりにくい気がしてきました。既存のコピーと合わせて両方のラベル見直しも考えたい。良い案があれば歓迎します。

続く問いの答え:

- ラベル: 「推奨案で進めるが、戻しを依頼する可能性があるので、戻しやすい後半のコミットで直してください。日本語以外の言語でも自然かはチェックしてください。設計変更が必要なので直したらレポートにそのことを記載してください」（推奨案＝既存の「コピー」→「複製」、新しい口＝一覧 ・セットプレイ「⧉ 文字コピー」／ 詳細「⧉ 文字でコピー」）
- ▾: 「その形でよい（▾ は残す） (Recommended)」

モックで OK になった細部（推測で置いていたもの）: 相手の状態が「不問」のときは出さない ／ ゲージ消費が 0 のときは出さない ／ 区切りは ja ・zh ・ko が「 ／ 」、en が「 / 」／ 影響コンボの専用画面には出さない。

---

## 2. §3.3 着手前の確認（結果）

1. **表記の出どころ**: 文字列はすべてサーバが作る（クライアントに表記を変える関数は無い）。
   - 一覧 ・マイコンボ ・カード ・セットプレイのツリーは `defaultRecipe`（サーバの既定プリセット。画面にプリセットの切り替えは無い）。
   - コンボ詳細は `useDetailRecipePreset` で選んだプリセットを `useComboRecipe(id, presetId).data.text` で取る。
   - 詳細のセットプレイは `setup.defaultRecipe`。
   - ⇒ どの面でも画面に出ている文字列がそのまま手に入る。表示の部品の作り直しは要らない（**撤退条件 2 には当たらない**）。
   - 表示は `RecipeText` がバッジで描くため、DOM から文字を取ると波括弧が落ちる。⇒ DOM は使わない。
2. **クリップボード**: 既存の `copyPlainText`（`web/src/features/combo-io/clipboard.ts`）を流用した。`navigator.clipboard.writeText` を試し、使えない（LAN の `http://` などの安全でない文脈）か失敗したら `document.execCommand('copy')` に落ち、両方だめなら throw する。トーストは `sonner`。
3. **各項目の書き方**: `features/combo/utils.ts` の整形関数とラベルのキー（`BASIC_INFO_DETAIL_LABEL_KEYS` ・`comboDetail.*`）を使い、画面と同じ書き方に揃えた。
4. **幅（撤退条件 1 に当たった）**: 操作の列に口を足すと約 30〜36px 増え、幅 1280 の余り 27px（`M63-01`）を超える。⇒ Plan で置き場を問い、モックで決めた（§1）。
5. **セットプレイ**: 持つ欄は 名前 ・説明 ・`defaultRecipe` だけで、「重ねたときの有利」の欄は無い。⇒ 数値は親のコンボの有利フレームだけを出す（§9.4-4 の決定）。
6. **golden**: 一覧の行 ・カード ・セットプレイの行 ・詳細を写す golden は無かった。⇒ §2.3 の golden の差は 0。

---

## 3. 作ったもの（as-built）

### 3.1 文字の組み立て（`web/src/features/combo/recipeCopyText.ts`）

- `buildComboCopyText({ combo, recipe, characterName, options, t })` ／ `buildSetupCopyText({ setup, parentCombo, characterName, options, t })`。レシピが空なら `null`（口は押せない）。
- 行の並び: **キャラ ・状況 → レシピ → 数値 → 備考**。行の区切りは `\n`。チェックの無い行 ・値が空の項目 ・全部空の行は出さない。
- キャラ ・状況の行: キャラ名 ・始動位置 ・相手の状態 ・ヒット種別（画面のラベル。相手の状態が「不問」は出さない）。区切りはロケールの `recipeCopy.separator`（ja ・zh「 ／ 」、en ・ko「 / 」。ko はレビュー 低-2 で半角へ）。
  - 推測: 指示書の「キャラ ・始動位置 ・相手の状態 ・ヒット種別 等」の「等」は、この 4 つとした（相手の大きさ ・キャラ固有の状態は入れていない）。
- 数値の行: `ラベル 値` を並べる。ダメージ ・ドライブダメージ（削り ／ 回復の語つき）・SA ゲージ消費 ・ドライブゲージ消費 ・有利フレーム。**ゲージ消費は 0 ・未入力なら出さない。ダメージ ・有利フレームは 0 でも出す。**
- 備考の行: コンボの備考（前後の空白を落とす）。**空（空白だけ）なら出さないが、「-」1 文字は写す**（「-」で落とすのは整形関数の戻り値だけ。レビュー 低-3）。
- セットプレイ: レシピ＝`defaultRecipe`。キャラ ・状況＝親のコンボのもの。数値＝親のコンボの有利フレームだけ。備考＝セットプレイの説明。
- 例（ja ・全部チェック）:

```text
リュウ ／ 画面中央 ／ 立ち ／ 通常
2MP > 2MP {目押し} > 236HP > 236236P (SA1)
ダメージ 2100 ／ ドライブダメージ -1.5 削り ／ SAゲージ消費 1 ／ ドライブゲージ消費 2 ／ 有利フレーム +32F
端なら SA3 に変える
```

### 3.2 コピーの口（`RecipeCopyMenu.tsx` ・`RecipeCopyButtons.tsx`）

- 形（モックの決定）: **左の文字の部分を押すと、メニューを出さずに前に選んだ中身（既定はレシピだけ）ですぐコピーする。右の ▾ を押したときだけ、中身のチェックのメニューが開く**（☐ キャラ ・状況 ☐ 数値(ダメージ ・ゲージ等) ☐ 備考 ・［この中身でコピー］）。チェックを切り替えてもメニューは開いたまま。
- 読み上げ名は「**見える文言: 何をコピーするか**」（`recipeCopy.nameFormat`。例「文字コピー: コンボ #N のレシピ」／「文字コピー: セットプレイ「名前」のレシピ」／ ▾＝「コピーする中身を選ぶ: コンボ #N のレシピ」）。見える文言を含め（WCAG 2.5.3）、行ごとに見分けられる（レビュー 低-1）。セットプレイの名前は面に見えている名前を呼び手が渡す（低-6）。
- 口の外側で click ・keydown ・pointerdown の伝わりを止める（メニューはポータルに描かれるが、React の合成イベントは React の木を伝わるため、メニューの中の操作も止まる）。
- 見た目は 3 通り: `compact`（一覧の先頭の列 ・ツリー。既存の口と同じ 11px）／ `card`（詳細のセットプレイのカード）／ `detail`（詳細の上の操作の行）。

### 3.3 置き場

| 面 | 場所 | 写す文字 |
|---|---|---|
| 一覧 ・マイコンボ（表） | 行の先頭の列（`RowLeadControls`）の一番下に積む | `defaultRecipe` |
| 一覧 ・マイコンボ（幅 639 以下のカード） | 同じ先頭の口の並び | `defaultRecipe` |
| コンボ詳細 | 上の操作の行の［編集］の前 | 選んでいるプリセットの `text`（取得前は押せない） |
| 一覧のセットプレイのツリー | 項目の右（項目の `role="button"` の外側の兄弟。ボタンを入れ子にしない） | `setup.defaultRecipe` |
| 詳細のセットプレイのカード | ボタンの行の**上の 1 行**（計画は「行の先頭」。撮影で既存のボタンの文字が折れたため移した＝§6.1） | `setup.defaultRecipe` |

- 出すかどうかは `ComboTable` の新しいプロップ `showRecipeCopy` で決める。一覧（`ComboListPage`）とマイコンボ（`MyComboPage`）だけが渡す。**影響コンボの専用画面には出さない**（モックで OK）。
- 「どちらも無ければ 24px の空白」の分岐は、口が在るときは描く形へ直した。

### 3.4 知らせ

- 成功＝`toast.success`「レシピをコピーしました」。失敗＝`toast.error`「クリップボードへ書き込めませんでした(ブラウザが許可していません)」。
- 安全でない文脈（LAN の `http://`）: `copyPlainText` が `execCommand('copy')` に落ちる。両方だめなら失敗の知らせを出す。
- ★**▾ のメニューの［この中身でコピー］は、メニューが閉じてフォーカスが戻った後（`onCloseAutoFocus`）にコピーを打つ**。その場で打つと、`execCommand` に落ちたとき開いたメニューが一時 textarea の選択を奪い、何も写らなかった（レビュー 中-2 の懸念を E2E (7) で再現した。`writeText` を失敗させる形）。

### 3.5 選択を覚えるか（覚えない）

- `useRecipeCopyOptions`（モジュール変数 ＋ `useSyncExternalStore`）。**ブラウザストレージは使わない。** アプリを開いている間だけ全部の口で 1 つの値を共有し、再読み込みで既定（レシピだけ）に戻る。
- 推測: 共有の範囲は「アプリを開いている間 ・全部の口」とした（§4.2 の「前に選んだ中身で 1 回の操作」を、別の行の口でも満たすため）。

### 3.6 ラベルの見直し（★設計の変更・戻せる 1 本＝`befd42b`）

開発者の決定（§1.2）。**この 1 コミットだけを revert すれば、ラベルは見直し前（既存＝「コピー」・新しい口＝「レシピ」／「レシピをコピー」）へ戻る。**

| キー | ja | en | zh-Hans | zh-Hant | ko |
|---|---|---|---|---|---|
| `common.duplicate`（新。一覧の操作の列 ・詳細の上の操作の行の「コピーして新規登録」） | 複製 | Clone | 创建副本 | 建立副本 | 복제 |
| `recipeCopy.label`（一覧 ・カード ・セットプレイ） | 文字コピー | Copy text | 复制文字 | 複製文字 | 텍스트 복사 |
| `recipeCopy.labelDetail`（詳細の上） | 文字でコピー | Copy as text | 复制为文字 | 複製為文字 | 텍스트로 복사 |

- **`common.copy` は変えていない**（プリセット一覧 `PresetListTable.tsx` も使う。そこはコンボの複製ではないため）。差し替えたのは一覧の行と詳細の 2 か所だけ。
- ★**「コピー」のまま残っている「複製」の意味の語**（レビュー 中-1 で範囲を正した。直していない＝語の決定は開発者 ・設計卓）:
  - プリセット一覧の操作（`common.copy`）と、その案内文「組み込みプリセットの『コピー』から作れます」
  - セットプレイ編集の複製の導線（`setup.editor.copy`、ja「コピー」）
  - **［複製］を押した先のエディタの題名**「コンボ新規登録（コピー元: #N）」（`titleCopy`）。［複製］の直後に「コピー元」と出るため、利用者の目に入る
- 語の選定の理由:
  - en: 「Duplicate」は最も自然だが、幅を測ると操作の列が 27px 広がった（下の表）。「Clone」は「Copy」と 3px しか違わず、アプリの操作の語としても通じる。⇒ 「Clone」にした。代わりの案は「Duplicate」（幅の余裕が要る）。新しい口は「Copy text」（「Recipe」だけでは何をする口か分からない、という開発者の指摘に合わせた）。
  - zh-Hans ・zh-Hant: 既存の「复制」「複製」は「コピー」の意味でも使うため、複製の操作は「创建副本」「建立副本」（副本を作る）にした。新しい口は「复制文字」「複製文字」で、複製の操作と語が重ならない。
  - ko: 「복제」（複製）と「텍스트 복사」（テキストのコピー）。別の語なので見分けられる。
- 文言で引いていたテスト ・spec を同じコミットで追従させた（`ComboTable.test.tsx` ・`ComboDetailPage.test.tsx` ・`GameUpdateCombosPage.test.tsx` ・`RecipeCopyMenu.test.tsx` ・`m28-02c-game-update.spec.ts`）。説明文の中の「コピー」（経緯の記述）は変えていない。
- ★`retired-words.test.ts` には「コピーして作成」→「コピー」の行（`M29-01` 開発者裁定 2-A）がある。今回の決定は「コンボの複製を『複製』と呼ぶ」であり、「コピーして作成」は引き続き使わない語なので、表は変えていない。ただし 2-A が揃えた「複製の操作＝コピー」の語のうち、コンボの 2 か所だけが「複製」になった（プリセット一覧は「コピー」のまま）。**語が 2 つに割れたことは設計卓の判断に回す**（設計伝達レポート §4）。

#### 幅の実測（使い捨ての Playwright。幅 1280 ・リュウの仮登録 1 件 ・表は `w-full`。コミットしていない）

「はみ出し」＝表を包む枠の `scrollWidth - clientWidth`（`m56-05` と同じ測り方）。

```text
# 備考列を出した状態(m44-02 ・m56-05 と同じ全列)
               M68 前(口なし ・旧ラベル)  M68 置き場 ・旧ラベル  M68 置き場 ・新ラベル
ja             0                          (測っていない)         0
en             89                         95                     113 (Duplicate なら 137)
zh-Hans        0                          -                      0
zh-Hant        0                          -                      0
ko             0                          -                      0
# 既定の列
5 言語とも 0(新ラベル)
```

- **en の備考列ありの状態は、M68 の前からはみ出していた（89px）**。本サブの置き場で +6px、ラベルで +18px（「Clone」+3px、「Copy text」で先頭の列が +15px）。ja ・zh ・ko と既定の列では 5 言語ともはみ出さない。
- E2E は ja だけを見る（幅の 4 spec は緑＝§7）。en の既存のはみ出しは本サブの範囲外として記録する（設計伝達レポート §4 の原稿）。

### 3.7 推測で決めたこと（§9.2）

- 名前: `recipeCopyText.ts` ・`buildComboCopyText` ・`buildSetupCopyText` ・`RecipeCopyMenu` ・`RecipeCopyButtons`（`ComboRecipeCopy` ・`SetupRecipeCopy`）・`useRecipeCopyOptions` ・`showRecipeCopy` ・`common.duplicate` ・`recipeCopy.*`。
- 状況の項目の範囲（§3.1）・選択の共有の範囲（§3.5）。
- 詳細でプリセットを切り替えても、セットプレイの欄は既定のプリセットのまま（今の表示と同じ）。⇒ セットプレイの口も表示と同じ `defaultRecipe` を写す。

### 3.8 変えていないもの（§7.1-2）

API ・スキーマ（`internal/` ・`migrations/` の差 0）・依存（`go.mod` ・`web/package.json` の差 0）・書き出しの画面 ・表の列の数 ・並び ・既定の列 ・ブラウザストレージの台帳 ・`playwright.config.ts` ・`docs/design/` ・`docs/handover/`（`followup-backlog.md` を含む）。

---

## 4. 変更統計

```bash
git diff --stat be0640a128b9f184fdac4fc7c1bb42ff0245de4a HEAD
```

（実装と E2E の 4 コミットの時点＝`befd42b`。その後の差は §9 で取り直す）

```text
 web/e2e/m28-02c-game-update.spec.ts                |   6 +-
 web/e2e/m68-01-recipe-copy.spec.ts                 | 218 +++++++++++++++++++++
 web/src/features/combo/components/ComboCard.tsx    |  17 +-
 .../features/combo/components/ComboTable.test.tsx  |   6 +-
 web/src/features/combo/components/ComboTable.tsx   |   9 +
 .../features/combo/components/ComboTableRow.tsx    |  27 ++-
 .../combo/components/RecipeCopyButtons.tsx         |  64 ++++++
 .../combo/components/RecipeCopyMenu.test.tsx       | 129 ++++++++++++
 .../features/combo/components/RecipeCopyMenu.tsx   | 150 ++++++++++++++
 .../combo/components/SetupTreeRow.test.tsx         |  24 ++-
 web/src/features/combo/components/SetupTreeRow.tsx |  60 +++---
 .../features/combo/hooks/useRecipeCopyOptions.ts   |  39 ++++
 web/src/features/combo/recipeCopyText.test.ts      | 185 +++++++++++++++++
 web/src/features/combo/recipeCopyText.ts           | 199 +++++++++++++++++++
 .../features/mycombo/components/MyComboPage.tsx    |   2 +
 .../setup/components/SetupAccordionItem.tsx        |   9 +
 web/src/locales/en.json                            |  19 ++
 web/src/locales/ja.json                            |  19 ++
 web/src/locales/ko.json                            |  19 ++
 web/src/locales/zh-Hans.json                       |  19 ++
 web/src/locales/zh-Hant.json                       |  19 ++
 web/src/pages/ComboDetailPage.test.tsx             |   4 +-
 web/src/pages/ComboDetailPage.tsx                  |  13 +-
 web/src/pages/ComboListPage.tsx                    |   2 +
 web/src/pages/GameUpdateCombosPage.test.tsx        |   2 +-
 25 files changed, 1219 insertions(+), 41 deletions(-)
```

---

## 5. テスト

### 5.1 足したテスト

- `recipeCopyText.test.ts`（12 件。「-」1 文字の備考の 1 件は取り込みで足した）: 既定＝レシピ 1 行（波括弧を残す）／ 全部チェックの並び ／ 3 つのチェックの 8 通り ／ 空の値（不問 ・未入力 ・ゲージ消費 0 ・空白だけの備考）／ ダメージ ・有利フレームは 0 でも出す ／ 表記の違う文字列 ／ en ／ レシピが空なら null ／ セットプレイ（既定 ・親から引く ・親 ・説明が無い）。
- `RecipeCopyMenu.test.tsx`（7 件）: 文字の部分は即コピー（メニューを出さない）＋ 成功の知らせ ／ チェックで中身が変わり、メニューは開いたまま ／ 選択を別の口と共有し、`setItem` を呼ばない ／ 失敗の知らせ ／ レシピが無ければ押せない ／ 親の onClick ・onKeyDown を起こさない ／ 見える文言。
- `SetupTreeRow.test.tsx`（+1 件）: 親のコンボを渡したときだけ口が出て、押しても遷移しない。
- E2E `web/e2e/m68-01-recipe-copy.spec.ts`（7 件。(7) はレビューの取り込みで足した。本物のクリップボードを `navigator.clipboard.readText()` で読む。権限は spec の中の `test.use` だけで与える）: 一覧の行（1280）の既定 ・URL 不変 ・知らせ ／ チェックの中身 ／ カード（390）／ ツリーの項目（遷移しない）／ 詳細のプリセット切り替え ／ 詳細のセットプレイのカード ／ (7) `writeText` が使えない文脈（`execCommand` に落ちる）で文字の部分 ・メニューの項目のどちらからでもコピーできる。

### 5.2 直したテスト ・golden

- ラベルの見直しに伴う追従だけ（§3.6）。golden の差は 0。

### 5.3 破壊確認（§4.4）

**破壊 1**: `recipeCopyText.ts` の「空の値は出さない」（`isPresent`）を `value != null` だけにする。

```bash
sed -i 's|  return value != null && value.trim() !== "" && value !== EMPTY_MARK;|  return value != null; // DESTRUCTION-1|' src/features/combo/recipeCopyText.ts
pnpm exec vitest run src/features/combo/recipeCopyText.test.ts > /tmp/m68-d1.txt 2>&1; echo "D1 EXIT=$?"
```

```text
D1 EXIT=1
     × 値が空の項目は出さない(不問 ・未入力 ・ゲージ消費 0)。全部空なら行ごと出さない 4ms
     × レシピが空なら null(口を押せなくする) 1ms
     × 親が無い ・説明が無いときはその行を出さない。レシピが空なら null 0ms
      Tests  3 failed | 8 passed (11)
```

戻した後: `Tests  11 passed (11)`。

★レビューの取り込み（行を並べる判定を変えた）の後にもう一度回した: `D1 EXIT=1` ／ `Tests  3 failed | 9 passed (12)`（同じ 3 件が赤）。戻した後 `Tests  12 passed (12)`。

**破壊 3（中-2 の受け皿）**: 直す前の形（メニューの項目の `onSelect` の中でその場でコピーを打つ）では、E2E (7) が赤だった。

```text
EXIT=2
  ✘  7 [chromium] › e2e/m68-01-recipe-copy.spec.ts:235:1 › (7) writeText が使えない文脈でも、文字の部分 ・メニューの項目のどちらからでもコピーできる (5.7s)
    - Expected  - 1
    + Received  + 0
      しゃがみ中P > 立ち強P > 立ち中K
    - e2e-m68-01 備考 1796351622294
  1 failed
  6 passed (42.0s)
```

直した後（`onCloseAutoFocus` で打つ）: `EXIT=0` ／ `7 passed (31.2s)`。

**破壊 2**: `RecipeCopyMenu.tsx` の伝わりを止める処理（`stopPropagation`）を外す。

```bash
sed -i 's|  const stop = (e: SyntheticEvent) => e.stopPropagation();|  const stop = (_e: SyntheticEvent) => undefined; // DESTRUCTION-2|' src/features/combo/components/RecipeCopyMenu.tsx
pnpm exec vitest run src/features/combo/components/RecipeCopyMenu.test.tsx src/features/combo/components/SetupTreeRow.test.tsx > /tmp/m68-d2.txt 2>&1; echo "D2 vitest EXIT=$?"
make e2e-only P="m68-01-recipe-copy.spec.ts" > /tmp/m68-d2e.txt 2>&1; echo "D2 e2e EXIT=$?"
```

```text
D2 vitest EXIT=1
     × 押しても親(行 ・項目)の既定の動きを起こさない(クリック ・Enter ・メニューの操作) 63ms
      Tests  1 failed | 14 passed (15)
D2 e2e EXIT=0
  6 passed (30.0s)
```

- ★**E2E のツリーの「遷移しない」は、この破壊だけでは赤くならなかった**。口が項目（`role="button"`）の**兄弟**に置かれていて、クリックがそもそも項目へ届かないためである。⇒ 遷移しないことは **2 段で守られている**（1 段目＝置き方〔兄弟〕、2 段目＝伝わりを止める）。計画では「E2E のツリーも赤」と書いたが、実際はそうならなかったので、1 段目を壊す破壊 2b を足した。

**破壊 2b**: 口を項目の**中**へ入れ、かつ伝わりも止めない（2 段とも外す）。

```bash
# SetupTreeRow.tsx: {parentCombo && <SetupRecipeCopy …/>} を項目の role="button" の div の中(閉じタグの直前)へ移す(python で置換)
sed -i 's|  const stop = (e: SyntheticEvent) => e.stopPropagation();|  const stop = (_e: SyntheticEvent) => undefined; // DESTRUCTION-2|' src/features/combo/components/RecipeCopyMenu.tsx
pnpm exec vitest run src/features/combo/components/SetupTreeRow.test.tsx > /tmp/m68-d2b.txt 2>&1; echo "D2b vitest EXIT=$?"
make e2e-only P="m68-01-recipe-copy.spec.ts" > /tmp/m68-d2be.txt 2>&1; echo "D2b e2e EXIT=$?"
```

```text
D2b vitest EXIT=1
     × 親のコンボを渡したときだけコピーの口が出て、押しても遷移しない 20ms
      Tests  1 failed | 7 passed (8)
D2b e2e EXIT=2
  ✘  4 [chromium] › e2e/m68-01-recipe-copy.spec.ts:154:1 › (4) 一覧のセットプレイのツリー: 項目の横の口でコピーでき、項目の遷移は起きない (688ms)
  1 failed
  5 passed (32.4s)
```

戻した後（3 つの破壊のすべて）:

```bash
git status --short
```

```text
(出力なし＝作業ツリーは綺麗)
```

---

## 6. 開発者の手動確認（§7.1-4）

| # | 確認 | 結果 |
|---|---|---|
| (a) | 一覧の行からコピーしてチャットアプリ等へ貼る（既定＝レシピ 1 行） | OK（開発者 ・2026-12-17） |
| (b) | チェックで キャラ ・状況 ・数値 ・備考 を足して貼る | OK（開発者 ・2026-12-17） |
| (c) | コンボ詳細 ・セットプレイの行から同じく | OK（開発者 ・2026-12-17） |
| (d) | プリセットを切り替えて、コピーの表記が変わる | OK（開発者 ・2026-12-17） |
| (e) | スマホ幅（LAN 共有の他の端末から開けるなら、そこでも） | OK（開発者 ・2026-12-17） |

自動では同じ流れを E2E（§5.1）が本物のクリップボードで確かめている。チャットアプリへ貼る ・LAN の他の端末（安全でない文脈＝`execCommand` に落ちる経路）は E2E では確かめられないため、開発者に依頼する。**(e) では、LAN の `http://` から開いた端末で、文字の部分だけでなく ▾ のメニューの［この中身でコピー］も押して貼ってほしい**（レビュー 中-2。E2E (7) は `writeText` を失敗させた形で真似ているだけで、本物の安全でない文脈ではない）。

2026-12-17 に開発者が (a)〜(e) すべて OK と返した。(e) は LAN の `http://` の端末で、文字の部分と ▾ のメニューの［この中身でコピー］の両方を含む（レビュー 中-2 の残りが閉じた）。

### 6.1 撮影（`docs/progress/M68-01-shots/`）

`M68_01_SHOTS=1 make e2e-only P="m68-01-recipe-copy.spec.ts"` で撮った（既定の実行では撮らない）。

| ファイル | 中身 | 対応する確認 |
|---|---|---|
| `a-list-row-copied-w1280.png` | 一覧の行（1280）で文字の部分を押した直後（成功の知らせ） | (a) |
| `b-list-menu-checked-w1280.png` | ▾ のメニューで 3 つともチェックした状態 | (b) |
| `c-list-setplay-tree-w1280.png` | 一覧のセットプレイのツリー（項目の右の口） | (c) |
| `c-detail-setplay-card.png` | 詳細のセットプレイのカード（ボタンの行の上の口） | (c) |
| `d-detail-preset-switched.png` | 詳細でプリセットを切り替えてコピーした後 | (d) |
| `e-card-copied-w390.png` | 幅 390 のカード | (e) |

- ★**撮影で見つけて直したもの**: 詳細のセットプレイのカードで、口をボタンの行の**中の先頭**に足すと、カードの幅（詳細の右の列）で既存の 3 つのボタン（紐付け解除 ・成立条件を編集 ・削除）の文字が 3 行に折れた。⇒ 口を**ボタンの行の上の 1 行**へ移した（`d6b1758`）。計画の「ボタンの行の先頭」から変えた（§3.3 の表も直した）。

---

## 7. 自己テストの結果（段 (i) ・段 (ii)）

### 7.1 基準値（着手基点 `be0640a`。編集を始める前に、前景で単独に取った）

```bash
make test-go-debug > /tmp/m68-base-go.txt 2>&1; echo "EXIT=$?"
make test-web > /tmp/m68-base-web.txt 2>&1; echo "EXIT=$?"
make e2e > /tmp/m68-base-e2e.txt 2>&1; echo "EXIT=$?"
```

```text
go:  EXIT=0  ok 74 / FAIL 0
web: EXIT=0   Test Files  339 passed (339)
              Tests  4964 passed (4964)
e2e: EXIT=0  666 passed (12.9m)
```

### 7.2 段 (i)

- `make test-web-related F="…触ったファイル…"`: `Test Files  15 passed (15)` ／ `Tests  206 passed (206)`。
- 幅の目印の 4 spec ＋ 新しい spec ＋ 詳細 ・セットプレイの spec（置き場のコミットの後）:

```bash
make e2e-only P="m24-03-recipe-readability.spec.ts m44-02-list-display.spec.ts m56-03-quick-register.spec.ts m56-05-inline-edit-compact.spec.ts m68-01-recipe-copy.spec.ts m27-03-list-and-detail.spec.ts m58-01-combo-detail-layout.spec.ts m24-05-setup-link-and-copy.spec.ts"
```

```text
EXIT=0
  43 passed (1.2m)
```

- ラベルのコミットの後（幅の 4 spec ＋ 文言で引く spec ＋ 言語の spec）:

```bash
make e2e-only P="m24-03-recipe-readability.spec.ts m44-02-list-display.spec.ts m56-03-quick-register.spec.ts m56-05-inline-edit-compact.spec.ts m68-01-recipe-copy.spec.ts m28-02c-game-update.spec.ts m51-03-cjk-languages.spec.ts m51-02c-rest-header-wizard-en.spec.ts"
```

```text
EXIT=0
  41 passed (1.3m)
```

- ★`scripts/e2e-specs-for-route.sh /combos /mycombo /combos/:id` は 75 本を引いた（ほぼ全数）。⇒ 段 (i) では上の本数に絞り、全数は段 (ii) の `make e2e` で回した。
- `pnpm typecheck:e2e`: EXIT=0。`pnpm exec tsc --noEmit -p tsconfig.json`: EXIT=0。

### 7.3 段 (ii)（実装のコミット `befd42b` の上）

```bash
make test-go-debug > /tmp/m68-ii-go.txt 2>&1; echo "GO EXIT=$?"
make test-web > /tmp/m68-ii-web.txt 2>&1; echo "WEB EXIT=$?"
make e2e > /tmp/m68-ii-e2e.txt 2>&1; echo "E2E EXIT=$?"
```

```text
GO EXIT=0
ok 74 / FAIL 0
WEB EXIT=0
 Test Files  341 passed (341)
      Tests  4983 passed (4983)
E2E EXIT=2
  ✘  643 [chromium] › e2e/m58-02-editor-recipe-two-column.spec.ts:271:5 › M58-02 詳細の上の操作の行 › (5) 幅 390: 編集 ・コピー ・本登録に昇格 ・コンボを削除がボタンごとに 1 行 (5.3s)
  ✘  644 [chromium] › e2e/m58-02-editor-recipe-two-column.spec.ts:271:5 › M58-02 詳細の上の操作の行 › (5) 幅 390: 編集 ・コピー ・本登録に昇格 ・コンボを削除がボタンごとに 1 行 (retry #1) (5.4s)
  ✘  645 [chromium] › e2e/m58-02-editor-recipe-two-column.spec.ts:271:5 › M58-02 詳細の上の操作の行 › (5) 幅 1280: 編集 ・コピー ・本登録に昇格 ・コンボを削除がボタンごとに 1 行 (5.2s)
  ✘  646 [chromium] › e2e/m58-02-editor-recipe-two-column.spec.ts:271:5 › M58-02 詳細の上の操作の行 › (5) 幅 1280: 編集 ・コピー ・本登録に昇格 ・コンボを削除がボタンごとに 1 行 (retry #1) (5.4s)
  2 failed
  670 passed (13.8m)
```

- **★E2E の 2 件の失敗**: `m58-02` (5) が詳細の上の操作の行のボタンを**数で**数えていた（`Expected: 4` ／ `Received: 6`）。文字でコピーの口（文字の部分 ＋ ▾ の 2 つ）が［編集］の前に入ったための、予定どおりの差である。⇒ 数を 6 へ、題名を「文字でコピー ・編集 ・複製 …」へ追従した（`88ef5d6`）。「ボタンの文字が折れない」「1280 で 1 行」の主張は変えていない。追従後 `make e2e-only P="m58-02-editor-recipe-two-column.spec.ts"` → `EXIT=0` ／ `11 passed (37.1s)`。
  - 段 (i) で拾えなかった理由: ラベルの追従のときに spec を「コピー」の文字と `name:` で `grep` したため、ボタンを数で数える spec を拾えなかった。置き場のコミットの段 (i) では幅の 4 spec と詳細の spec 3 本だけを回し、`m58-02` は回していなかった。
- **全数の取り直し**: レビューの取り込みの後に `make e2e` をもう一度回す（§9.1）。
- 基準値との差: web +2 ファイル ／ +19 件（`recipeCopyText.test.ts` 11 ・`RecipeCopyMenu.test.tsx` 7 ・`SetupTreeRow.test.tsx` +1）。E2E は新しい spec の 6 件。

---

## 8. ■ 併せて更新が要るもの

- **消費した番号の登録**: CHANGE 番号は起票していない（設計卓が受理の手番で起票する）。
- **番号の写し先**: なし。
- **マイグレ連番**: 消費なし（`migrations/` の差 0）。
- **版を上げた文書の参照元**: なし（文書の版を上げていない）。
- **ブラウザストレージの台帳**: 変更なし（選択を覚えない＝キーを足していない）。
- **`DES-005` の語**: 一覧 ・詳細の操作「コピー」（§5.4 の行の操作 ・§5.6 の上の操作の行〔677 行目付近〕・§5.7 のコピーモードの説明〔「コンボ一覧またはコンボ詳細画面の『コピー』操作」〕）を「複製」へ、新しい口（文字コピー）を足す。設計伝達レポート §6 の CHANGE の原稿。
- **`progress-log.md` の索引行**: 追記した（§9.4）。

---

## 9. レビューと取り込み

- レビュー報告: `docs/progress/m68-01-review.md`（`tacpendium-reviewer` で起動＝fresh subagent。対象 HEAD `55f9958`。起動の前後の作業ツリーの指紋は同じ `663df993…dd1a4`。報告書は呼び手が保存した）。
- 集計: 高 3 ／ 中 3 ／ 低 6 ＝ 全 12 件。**採用 12 ／ 不採用 0**。**「高」指摘の不採用は 0 件**。再レビューの往復 0 回（上限 2）。判定の表はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込みのコミット: `1b4c60c`（コード ・テスト ・ロケール）。中身の要点:
  - 中-2（安全でない文脈 × メニューの項目）は**懸念が当たっていた**。E2E (7) で再現し、`onCloseAutoFocus` で打つ形へ直した（§3.4 ・§5.3 の破壊 3）。
  - 高-2（失効した注記）は指摘の 3 か所に加え、同じ型の 3 か所を見つけて直した。
  - 低-1 で読み上げ名の形が変わった（§3.2）。

### 9.1 取り込み後の段 (ii)（`1b4c60c` の上）

```bash
make test-go-debug > /tmp/m68-iii-go.txt 2>&1; echo "GO EXIT=$?"
make test-web > /tmp/m68-iii-web.txt 2>&1; echo "WEB EXIT=$?"
make e2e > /tmp/m68-iii-e2e.txt 2>&1; echo "E2E EXIT=$?"
```

```text
GO EXIT=0
ok 74 / FAIL 0
WEB EXIT=0
 Test Files  341 passed (341)
      Tests  4984 passed (4984)
E2E EXIT=0
  673 passed (13.5m)
```

- 基準値（§7.1）との差: web +2 ファイル ／ +20 件（`recipeCopyText.test.ts` 12 ・`RecipeCopyMenu.test.tsx` 7 ・`SetupTreeRow.test.tsx` +1）。E2E +7 件（`m68-01-recipe-copy.spec.ts`）。失敗 0。
- `1b4c60c` の後のコミットは文書だけ（`61a69c3` 以降。`web/` ・`internal/` の差 0）。

### 9.2 常設の検査（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書いた後。HEAD `61a69c3`）

```bash
# 各 bash scripts/check-<名前>.sh > out 2>&1; echo EXIT=$?(リリース系 5 本を除く全数 23 本。1 本目は check-artifact-integrity.sh。結果は出力の最後の行を 90 バイトで切ったもの)
```

```text
artifact-integrity             EXIT=0  結果: 違反なし
actions-sha-pin                EXIT=0  結果: 違反なし
browser-storage-keys           EXIT=0  結果: 違反なし
change-number-sync             EXIT=0  結果: 一致
code-doc-refs                  EXIT=0  結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--
completion-report-md-emphasis  EXIT=0  結果: 違反なし
derived-docs                   EXIT=0  *以上。本レポートは stdout 出力のみで、リポジトリ内のファイルは
doc-inventory                  EXIT=0  結果: 型に無いファイルなし
doc-refs                       EXIT=0  結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
e2e-watch                      EXIT=0  結果: 違反なし
enum-sync                      EXIT=0  結果: ベースラインどおり(増加なし)
followup-backlog               EXIT=0  情報提供型: 未解決件数や判定不能件数では失敗させません。
go-test-count1                 EXIT=0  結果: 違反なし
import-order                   EXIT=0  結果: 違反なし
instruction-format             EXIT=0  結果: 違反なし
manual-images                  EXIT=0  違反なし(説明書の図はすべて実在します: docs/usermanual)
md-emphasis                    EXIT=0  結果: 違反なし
migration-license              EXIT=0  結果: 違反なし
playbook-index                 EXIT=0  結果: 違反なし
progress-log-index             EXIT=0  結果: 違反なし
stop-discipline                EXIT=0  結果: 違反なし
third-party-attribution        EXIT=0  結果: 違反なし
ui-japanese-literals           EXIT=0  結果: 違反なし
```

### 9.3 変更統計（取り込みまで＝`1b4c60c`）

```bash
git diff --stat be0640a128b9f184fdac4fc7c1bb42ff0245de4a 1b4c60c
```

```text
 docs/progress/M68-01-completion-report.md          | 391 +++++++++++++++++++++
 .../M68-01-shots/a-list-row-copied-w1280.png       | Bin 0 -> 148258 bytes
 .../M68-01-shots/b-list-menu-checked-w1280.png     | Bin 0 -> 149318 bytes
 .../M68-01-shots/c-detail-setplay-card.png         | Bin 0 -> 131919 bytes
 .../M68-01-shots/c-list-setplay-tree-w1280.png     | Bin 0 -> 140007 bytes
 .../M68-01-shots/d-detail-preset-switched.png      | Bin 0 -> 122414 bytes
 docs/progress/M68-01-shots/e-card-copied-w390.png  | Bin 0 -> 77786 bytes
 docs/progress/m68-01-review.md                     |  98 ++++++
 docs/progress/progress-log.md                      |   6 +
 web/e2e/m28-02c-game-update.spec.ts                |  16 +-
 web/e2e/m58-02-editor-recipe-two-column.spec.ts    |   9 +-
 web/e2e/m68-01-recipe-copy.spec.ts                 | 254 +++++++++++++
 web/src/features/combo/components/ComboCard.tsx    |  17 +-
 .../features/combo/components/ComboTable.test.tsx  |   6 +-
 web/src/features/combo/components/ComboTable.tsx   |  11 +-
 .../features/combo/components/ComboTableRow.tsx    |  29 +-
 .../combo/components/RecipeCopyButtons.tsx         |  66 ++++
 .../combo/components/RecipeCopyMenu.test.tsx       | 133 +++++++
 .../features/combo/components/RecipeCopyMenu.tsx   | 174 +++++++++
 .../combo/components/SetupTreeRow.test.tsx         |  24 +-
 web/src/features/combo/components/SetupTreeRow.tsx |  69 ++--
 .../features/combo/hooks/useRecipeCopyOptions.ts   |  39 ++
 web/src/features/combo/recipeCopyText.test.ts      | 189 ++++++++++
 web/src/features/combo/recipeCopyText.ts           | 204 +++++++++++
 .../features/mycombo/components/MyComboPage.tsx    |   2 +
 .../setup/components/SetupAccordionItem.tsx        |  13 +
 .../setup/components/SetupEditorHeader.tsx         |   2 +-
 web/src/locales/en.json                            |  20 ++
 web/src/locales/ja.json                            |  20 ++
 web/src/locales/ko.json                            |  20 ++
 web/src/locales/zh-Hans.json                       |  20 ++
 web/src/locales/zh-Hant.json                       |  20 ++
 web/src/pages/ComboDetailPage.test.tsx             |   4 +-
 web/src/pages/ComboDetailPage.tsx                  |  13 +-
 web/src/pages/ComboListPage.tsx                    |   2 +
 web/src/pages/GameUpdateCombosPage.test.tsx        |   6 +-
 web/src/pages/GameUpdateCombosPage.tsx             |   2 +-
 37 files changed, 1821 insertions(+), 58 deletions(-)
```

### 9.4 progress-log の索引行 ・設計伝達レポート

- `docs/progress/progress-log.md` に `### M68-01` の索引行を足した。
- 設計伝達レポート: `docs/handover/design-reports/20261204-m68-01-design-exceptions.md`（§2 は「なし」。最重要は §1-1 の文字の形と §1-4 のラベルの見直し）。
- `docs-map.md` は再生成していない（設計卓が行う＝`D-979`）。
