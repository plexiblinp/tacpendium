# M44-05 完了報告: 外枠の幅と画面名（表のページは画面いっぱい ／ 画面名を外してナビの現在地で示す ／ マイコンボのヘッダ削除）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M44-05-layout-width-and-page-titles.md` v1.0.0 |
| CHANGE | `CHANGE-244`（起票済み。**設計書本体は触っていない**） |
| 着手基点 | `869ab97`（M44-02 `ba418d8`・M44-03 `1cb42c3`・M44-04 `73d41a3` の受理が入っていることを確認＝§3.3-1） |
| Plan の承認 | 2026-09-25。開発者の回答＝「7 ルートは示し方の記載の方法で良い」「未決事項は全て推奨案で OK」（未決 Q1 スマホ幅の見出しは見せる ／ Q2 ヘッダの帯は全ページで画面いっぱい ／ Q3 取込・他から引っ越しは表のページに含めない） |
| 作業の種類 | 画面（`web/src/`）＋ E2E spec（`web/e2e/`）。**段 (ii)**（`rules-work-map.md` §1.1） |

---

## 1. 何をしたか（指示書 §1.2 の 6 つ）

1. **表のページ 7 画面の外枠の最大幅を外した**（`max-w-none`・`px-4` は残す）。フォーム・詳細・カードのページは今の幅のまま。**共通のレイアウト部品は作っていない**（外枠に `data-page-width="table|fixed"` の目印だけを足し、E2E が数えられるようにした）。**ヘッダの帯は全ページで画面いっぱい**にした（Plan 未決 Q2）。
2. **共通ヘッダを持つページの画面名を、見た目の上で外した**。`h1` は新しい部品 `PageTitle`（`sm:sr-only`）で読み上げ用に残す。**ナビの現在地は下位ルートでも光る**（`lib/nav-current.ts` の最長一致）。
3. **共通ヘッダの無い 7 ルート**: コンボ登録・編集はキャラ欄のラベル行にモードの札、セットプレイは戻る導線の行に画面名。`/`・`/health`・`/wizard` は従来のまま。
4. **マイコンボのヘッダ 3 行を消した**（`CharacterInfoBar` とそのテスト、i18n 4 キー）。
5. **表のはみ出しを 4 条件 × 2 幅で実測した**（§5）。手当ては加えていない（指示書 §4.5）。
6. **影響コンボのカードにコピーが無いことを、幅 390 の実描画で確かめる E2E を足した**（元から無かった。§6）。

### 1.1 判断とその理由（推測で進めた箇所を含む）

| # | 判断 | 検討した案 | 理由 |
|---|---|---|---|
| J-1 | 下位ルートで光る親のリンクは**押せるまま**にし、`aria-current="true"` にした（完全一致は従来どおり `page`・押せない） | (a) 完全一致と同じく押せない ／ (b) 押せる | (a) だと詳細（`/combos/:id`）から「コンボ一覧」へ戻る導線が消える。`aria-current="page"` は「このページそのもの」の意味で、下位ルートには当たらない |
| J-2 | 判定は「セグメント境界の前方一致のうち最長」。末尾のスラッシュは外して比べる（レビュー 低-3） | 単純な前方一致 | `/import/combo/helper` で「取込」も光るのを防ぐ。`/combosX` のような境界でない一致も拾わない |
| J-3 | ナビが横にはみ出す幅（640〜1100）では、**現在地のリンクが見える位置まで nav だけを横に送る**（画面の移動時と、ウィンドウの幅を変えたとき＝レビュー 低-2） | (a) 何もしない ／ (b) `scrollIntoView` | (a) だと幅 800 の `/settings` で現在地が nav の外に隠れ、手がかりが消える（レビューの最重要ゲート）。(b) はページ全体も動かしうる。**はみ出しそのものは直していない**（§1.3 のスコープ外） |
| J-4 | 見出しとボタンが同じ行にあるページは、ボタン側に `ml-auto` を付けた | 行を `justify-end` へ変える | `sr-only`（`position:absolute`）は flex の並びから外れるため、残ったボタンが左へ寄る。スマホ幅では見出しが見えるので `justify-between` は残したい |
| J-5 | **スマホのフッタのナビ**（`Footer.tsx`）も同じ判定関数へ寄せた。**★Plan の表には無く、承認の後に足した変更である**（`f0740b8`。レビュー 中-2）。**★開発者が事後に受理した（2026-09-25。設計伝達レポート §2-2）** | 触らない | §4.7 の否定形確認 2（ナビの完全一致の判定）に当たっていた。画面名を外したため、スマホ幅の詳細画面でも［コンボ］を光らせる。中央の［新規］も候補に入れ、登録画面で［コンボ］が光らないようにした。`/`（ホーム）は `/combos` の別名として判定へ渡す |
| J-6 | コンボ登録・編集の `h1` は `sm:` を付けず常に `sr-only`。札は `aria-hidden`（二重に読ませない＝レビュー 低-1） | `sm:sr-only` | この画面は共通ヘッダが無く、幅によらずナビが無い。モードの札が常に見えているため |
| J-7 | 影響コンボのカードの E2E は、専用画面の DB 準備を持つ `m28-02c` に足した | 新しい spec に置く | マーカーと古い基準で「影響あり」を作る準備（`beforeAll`）を複製しないため（`E-232`） |
| J-8 | 見本データは scratchpad の `seed.mjs` で作った（長いメモ ／ 短いメモ ／ メモ無し ／ 区切りの無い長い英数字のタグ ／ マイコンボ使用中 2 件） | — | 指示書 §9.2（幅を決める要素がある行と無い行の両方＝`E-613`） |

### 1.2 スコープ外にしたもの（事実として報告する）

- **`h1` が元から無い 5 ルート**（一覧 ／ 詳細 ／ ゴミ箱の詳細 ／ マイコンボ ／ 設定）には `h1` を足していない。見出しの段の飛び（`h1` 無しでいきなり `h2`）は、この 5 ルートでは元から起きている。**本サブが隠した見出しは `h1` を DOM に残しているので、新しい飛びは作っていない。**
- ナビの幅 640〜1100 の横はみ出しは直していない（`M44-01` 報告 §1.7）。ただしヘッダの帯を全幅にしたため、**幅 1280 以上ではナビが帯の中で広い範囲を使える**ようになった（1280 未満の値は変わらない＝帯は元々画面幅いっぱいだった）。

---

## 2. ページごとの扱い（Plan の表の as-built・指示書 §7.5）

### 2.1 §3.3-2 表のページかどうか（§4.1）

| ルート | 旧の最大幅 | as-built | 判定の根拠 |
|---|---|---|---|
| `/combos` | 7xl | **none（表）** | 主が `ComboTable` |
| `/mycombo` | 7xl | **none（表）** | 主が `ComboTable` |
| `/compare` | 7xl | **none（表）** | 主が `CompareTable`（列＝コンボ） |
| `/trash` | 5xl | **none（表）** | `TrashList`（7 列）＋ `TrashSetupList` |
| `/tags/manage` | 7xl | **none（表）** | `TagListTable` |
| `/game-update/combos` | 6xl | **none（表）** | キャラ別の `ComboTable` |
| `/moves/edit` | screen-2xl | **none（表）** | `MoveEditGrid`（編集グリッド） |
| `/import/combo`・`/import/combo/helper` | 7xl | 今のまま | 手順型の画面で、表は途中の確認（5〜8 列）。Plan 未決 Q3 で確定 |
| `/combos/:id`・`/trash/combos/:id` | 7xl | 今のまま | 詳細画面で、表ではない |
| `/presets` | 5xl | 今のまま | 行数の少ない一覧で `<table>` が無い |
| `/presets/:id/edit`・`/settings`・`/combos/new`・`/combos/:id/edit`・セットプレイ 2 ルート | — | 今のまま | フォーム |
| `/punish/search`・`/punish/list` | 4xl | 今のまま | カードの一覧 |
| `/`・`/health`・`/wizard` | — | 今のまま | カード型の画面 |

### 2.2 §3.3-3・4 見出しとナビの現在地（§4.2）

| ルート | 光るリンク（as-built の実測・幅 1280） | 見出し `h1` |
|---|---|---|
| `/combos/:id` | コンボ一覧（`aria-current="true"`） | 元から無い |
| `/trash/combos/:id` | ゴミ箱（`true`） | 元から無い |
| `/presets/:id/edit` | プリセット管理（`true`） | **隠す**（幅 639 以下は見せる） |
| `/import/combo/helper` | 他から引っ越し（`page`）。取込は光らない | **隠す**（同上） |
| `/trash`・`/tags/manage`・`/compare`・`/import/combo`・`/punish/search`・`/punish/list`・`/presets` | 各リンク（`page`） | **隠す**（同上） |
| `/combos`・`/mycombo`・`/settings` | 各リンク（`page`） | 元から無い |
| `/moves/edit` | なし（ナビから外されている＝M38-02） | **見せたまま**（理由＝他に手がかりが無い） |
| `/game-update/combos` | なし | **見せたまま**（理由＝同上。バナーから来る画面） |

- E2E が見出しを文言で引く箇所は 8（ゴミ箱 5 ／ 確定反撃 2 ／ プリセット管理 1。数えたコマンドは §7.3）。**どれも期待値を変えていない**——`sr-only` は 1×1px の箱を持つため、Playwright の `toBeVisible` は「見える」と判定する（全数の E2E で確認＝§7.4）。

### 2.3 §3.3-5 共通ヘッダの無い 7 ルート（§4.3）

| ルート | as-built |
|---|---|
| `/combos/new`・`/combos/:id/edit`（コピー含む） | 「このコンボのキャラ」欄のラベル行に、モードの札（「コンボ新規登録」「コンボ編集」「コンボ新規登録（コピー元: #N）」。`data-testid="combo-editor-mode"`）。**旧の見出しの行（`mb-4` ＋ `text-xl`）を外した分、縦が減る**。`h1` は `sr-only` で残す。読み込み中・取得失敗の一時表示は従来のまま |
| `/combos/:cid/setups/new`・`/setups/:id` | `h1` を「← キャンセル」と同じ行の右隣へ小さく入れた（`text-sm`。`data-testid="setup-editor-title"`）。**1 行ぶん縦が減る** |
| `/`（スマホ幅） | 従来のまま。理由＝見出しはアプリ名で、ホームの顔 |
| `/health` | 従来のまま。理由＝見出しはアプリ名で、単独で開く確認画面 |
| `/wizard` | 従来のまま。理由＝「初期設定」が手順全体の説明を兼ねる |

### 2.4 §3.3-6 マイコンボのヘッダ（§4.4）

- ヘッダ 3 行は `CharacterInfoBar.tsx` が描いていた。**操作は 0 件**（キャラ名・説明文・合計件数の表示だけ）。キャラの切り替えは外側の `CharacterSelector` にあり、残っている。
- 部品とテストを削除した。i18n `myCombo.title` / `subtitle` / `unknownCharacter` / `noComboYet` を **ja・en の両方から**削除した（どれも他で使われていない）。`comboList.registeredCount` は一覧が使うので残した。
- 件数 0 のときは、表の空表示（`myCombo.emptyStatus`）が出る。
- ステータスのタブの上端は **133px**（幅 1920・1280）／ **151px**（幅 390）になった（実測。旧は測っていない）。

---

## 3. 外枠の幅の実測（§4.1・DoD 7.1-1）

外枠＝`data-page-width` の要素の `getBoundingClientRect()`（幅 / 左）。ヘッダの帯＝`header > div` の幅。単位 px。スクリプトは scratchpad の `measure.mjs`（使い捨て DB・Vite 5181。手順は `M44-01` 報告 §0.2 と同じで、ポートも同じ 47360 / 5181）。

| ルート | 区分 | 1920 | 1280 | 390 | 帯（1920） |
|---|---|---|---|---|---|
| `/combos?character_id=1` | 表 | 1920 / 0 | 1280 / 0 | 390 / 0 | 1920 |
| `/mycombo?character_id=1` | 表 | 1920 / 0 | 1280 / 0 | 390 / 0 | 1920 |
| `/compare?ids=2,3,4` | 表 | 1920 / 0 | 1280 / 0 | 390 / 0 | 1920 |
| `/trash` | 表 | 1920 / 0 | 1280 / 0 | 390 / 0 | 1920 |
| `/tags/manage` | 表 | 1920 / 0 | 1280 / 0 | 390 / 0 | 1920 |
| `/game-update/combos` | 表 | 1920 / 0 | 1280 / 0 | 390 / 0 | 1920 |
| `/moves/edit` | 表 | 1920 / 0 | 1280 / 0 | 390 / 0 | 1920 |
| `/combos/2` | 今の幅 | 1280 / 320 | 1280 / 0 | 390 / 0 | 1920 |
| `/combos/new` | 今の幅 | 1152 / 384 | 1152 / 64 | 390 / 0 | （帯なし） |
| `/combos/2/edit` | 今の幅 | 1152 / 384 | 1152 / 64 | 390 / 0 | （帯なし） |
| `/combos/2/setups/new` | 今の幅 | 768 / 576 | 768 / 256 | 390 / 0 | （帯なし） |
| `/settings` | 今の幅 | 768 / 576 | 768 / 256 | 390 / 0 | 1920 |
| `/presets` | 今の幅 | 1024 / 448 | 1024 / 128 | 390 / 0 | 1920 |
| `/punish/search`・`/punish/list` | 今の幅 | 896 / 512 | 896 / 192 | 390 / 0 | 1920 |
| `/import/combo`・`/import/combo/helper` | 今の幅 | 1280 / 320 | 1280 / 0 | 390 / 0 | 1920 |

- 今の幅のページの値は、`M44-01` 報告 §1.4 の表と**すべて一致**する（フォームの幅を変えていない）。
- 表のページのうち、`/moves/edit` の 1280 は旧も 1280 / 0（`max-w-screen-2xl`）。`/trash` は旧 1280 で 1024 / 128、`/game-update/combos` は旧 1152 / 64 だったので、**幅 1280 でも広がった**。

---

## 4. §4.6 影響コンボのカードのコピー

- **元から出ていなかった。** `GameUpdateCombosPage` が `showCopy={false}` を `ComboTable` へ渡し、幅 639 以下の分岐では `ComboCard` → 行の操作欄へ同じ値が伝わる（コード上の経路）。
- **証拠**: `web/e2e/m28-02c-game-update.spec.ts` に「幅 390 のカードでも［コピー］は出さず、［削除］は出す」を足した。カードの一覧（`combo-card-list`）が出て、対象のカードに［削除］が 1 つ・［コピー］が 0 であることを見る。
- **破壊確認**: `showCopy={true}` にすると赤（`Expected: 0 / Received: 1`。§7.2）。

---

## 5. 表のはみ出しの実測（§4.5・DoD 7.1-5）

一覧（`/combos?character_id=1`・リュウ 5 行）。表の幅＝`table.scrollWidth`、表の枠＝`overflow-x-auto` の枠の `clientWidth`。条件 1〜3 は長い英数字のタグを外した状態、条件 4 は付けた状態で測った（列の設定・レシピの見せ方は保存キーに直接書いて再読み込み）。

| 条件 | 幅 | 表の幅 | 表の枠 | はみ出し |
|---|---|---|---|---|
| 1 既定の列・縦 | 1920 | 1886 | 1886 | **0** |
| 1 既定の列・縦 | 1280 | 1246 | 1246 | **0** |
| 2 備考列 ON・縦 | 1920 | 1886 | 1886 | **0** |
| 2 備考列 ON・縦 | 1280 | 1246 | 1246 | **0** |
| 3 全列 ON・要約 | 1920 | 1886 | 1886 | **0** |
| 3 全列 ON・要約 | 1280 | 1572 | 1246 | **326** |
| 4 長い英数字のタグの行（既定の列・縦） | 1920 | 1886 | 1886 | **0** |
| 4 長い英数字のタグの行（既定の列・縦） | 1280 | 1580 | 1246 | **334** |

- **幅 1920 では 4 条件ともはみ出しが 0 になった。** 旧外枠（`max-w-7xl`）の表の枠は 1246px で、今の幅 1280 の枠と同じ値である。**⇒ 幅 1920 の旧の値は、表の 1280 行と同じ**（条件 3＝326・条件 4＝334 のはみ出し）と読める。
- **幅 1280 は変わらない**（旧も外枠 1280＝画面いっぱいだった）。条件 3・4 の 326 / 334px は残る。**開発者の決定（`D-976`「難しいなら多少のはみ出しは許容」）に従い、列幅を削る手当ては加えていない。** 条件 4 は区切りの無い 46 文字のタグが列を押し広げている（タグのバッジが折れない）。
- 表の枠が `overflow-x-auto` のため、はみ出しは**表の中の横スクロール**になる（操作の列が画面の外へ出てもスクロールで届く）。
- ★計測スクリプトの「旧外枠なら」の列は、幅 1920 では伸びた表の幅（1886）で計算しており誤りだったため、表から外した（上の読み替えが正しい値）。

---

## 6. 変更したファイル（`git diff --stat 869ab97 -- . ':!docs/progress/M44-05-shots'`・スクリーンショット 12 枚を除く）

```
 docs/progress/M44-05-completion-report.md          | 285 ++++++++++++++++++++
 docs/progress/m44-05-review.md                     | 122 +++++++++
 web/e2e/m28-02c-game-update.spec.ts                |  42 +++
 web/e2e/m44-05-layout-and-titles.spec.ts           | 290 +++++++++++++++++++++
 web/src/components/Footer.test.tsx                 |  18 ++
 web/src/components/Footer.tsx                      |  21 +-
 web/src/components/Header.test.tsx                 |  39 +++
 web/src/components/Header.tsx                      |  63 ++++-
 web/src/components/PageTitle.test.tsx              |  22 ++
 web/src/components/PageTitle.tsx                   |  23 ++
 web/src/features/combo/components/ComboEditor.tsx  |   6 +-
 .../components/ComboEditorCharacterField.test.tsx  |  22 ++
 .../combo/components/ComboEditorCharacterField.tsx |  19 +-
 .../mycombo/components/CharacterInfoBar.test.tsx   |  75 ------
 .../mycombo/components/CharacterInfoBar.tsx        |  43 ---
 .../features/mycombo/components/MyComboPage.tsx    |  14 +-
 .../features/tag/components/TagManagementPage.tsx  |   8 +-
 web/src/lib/nav-current.test.ts                    |  66 +++++
 web/src/lib/nav-current.ts                         |  35 +++
 web/src/locales/en.json                            |   4 -
 web/src/locales/ja.json                            |   4 -
 web/src/pages/ComboDetailPage.tsx                  |   2 +-
 web/src/pages/ComboEditorPage.tsx                  |  11 +-
 web/src/pages/ComboImportPage.tsx                  |   7 +-
 web/src/pages/ComboListPage.tsx                    |   3 +-
 web/src/pages/ComparePage.tsx                      |  11 +-
 web/src/pages/GameUpdateCombosPage.tsx             |   5 +-
 web/src/pages/IntakeHelperPage.tsx                 |   7 +-
 web/src/pages/MovesEditGridPage.tsx                |   5 +-
 web/src/pages/PresetEditPage.tsx                   |   8 +-
 web/src/pages/PresetListPage.tsx                   |   8 +-
 web/src/pages/PunishListPage.tsx                   |   5 +-
 web/src/pages/PunishSearchPage.tsx                 |   5 +-
 web/src/pages/SettingsPage.tsx                     |   2 +-
 web/src/pages/SetupEditorPage.test.tsx             |   3 +
 web/src/pages/SetupEditorPage.tsx                  |  41 +--
 web/src/pages/TagManagementPageRoute.tsx           |   3 +-
 web/src/pages/TrashComboDetailPage.tsx             |   2 +-
 web/src/pages/TrashPage.tsx                        |   9 +-
 39 files changed, 1154 insertions(+), 204 deletions(-)
```

- **新規のつもりのファイルは `+` だけ**（`nav-current.ts`・`nav-current.test.ts`・`PageTitle.tsx`・`PageTitle.test.tsx`・`m44-05-layout-and-titles.spec.ts`・本報告・レビュー報告書）。deletions があるのは既存ファイルの修正と、削除した `CharacterInfoBar.tsx` / `.test.tsx` だけ（E-225）。
- **Go・マイグレ・seed・依存の差分 0**（`internal/`・`cmd/`・`migrations/`・`go.mod`・`web/package.json` は上の一覧に無い）。

### 6.1 i18n（ja / en 同数）

| キー | 増減 |
|---|---|
| `myCombo.title` / `myCombo.subtitle` / `myCombo.unknownCharacter` / `myCombo.noComboYet` | ja・en とも削除（4 × 2） |

---

## 7. テスト

### 7.1 足したテスト（指示書 §5 の各行）

| 指示書 §5 の行 | テスト |
|---|---|
| 外枠の幅 | E2E `m44-05` (a)＝表の 7 ページ・今の幅の 5 ページ × 幅 1920 / 1280 / 390。ヘッダの帯（ロゴの左端が 3 画面で同じ 16px） |
| ナビの現在地 | 部品 `lib/nav-current.test.ts`（純粋関数 6 本）／ `Header.test.tsx`（下位ルート・`it.each` 2 件・取込が光らない・ナビに無い 2 ページで光らない）／ `Footer.test.tsx`（`it.each` 4 件＝下位ルート 2 件・完全一致 2 件 ／ 登録で［コンボ］が光らない 1 件）／ E2E (b)＝下位ルート 3 本で親が `true`・押すと一覧へ戻る ／ helper で 1 本だけ光る ／ 幅 800 で現在地のリンクが nav の見える範囲にある ／ 1280 で開いてから 800 へ縮めても同じ |
| 画面名 | E2E (b)＝見出しを外した 9 ページすべて（8 ページ＝幅 1280 で 1px 四方・役割で引ける・幅 390 で見える ／ プリセット編集＝幅 1280 で隠れる）／ ナビに無い 2 ページは見える ／ 部品 `PageTitle.test.tsx` |
| 7 ルート | E2E (c)＝登録・編集・コピーの札の文言と `h1` が隠れていること ／ セットプレイ登録の画面名が戻る導線と同じ行 ／ 部品 `ComboEditorCharacterField.test.tsx`（札の有無 2 本） |
| マイコンボ | E2E (d)＝タブ 3 つに件数、ヘッダ 3 行の文言が 0 |
| 影響コンボのカード | E2E `m28-02c`「幅 390 のカードでも［コピー］は出さず、［削除］は出す」 |

### 7.2 破壊確認

実装を一時的に戻して、対応する E2E が赤くなることを確かめた（戻した後は元どおり緑）。

| 壊したもの | 赤になった test |
|---|---|
| `nav-current.ts` の前方一致を当たらない形へ（`startsWith(\`${to}/__broken__\`)`） | (b) 下位ルートでは親のリンクが光り… |
| `ComboListPage.tsx` の外枠を `max-w-7xl` へ | (a) 幅 1920: 表のページは画面いっぱい |
| `PageTitle.tsx` の `sm:sr-only` を外す | (b) 見出しを外したページ: 幅 1280 では見えず… |
| `GameUpdateCombosPage.tsx` の `showCopy={true}` | `m28-02c` 幅 390 のカードでも［コピー］は出さず…（`Expected: 0 / Received: 1`） |
| `Footer.tsx` の判定を完全一致相当へ（`match?.kind === "page" && …`。レビュー 低-4） | `Footer.test.tsx` の `/combos/12`・`/combos/12/edit` の 2 件（`Tests 2 failed \| 16 passed (18)`） |
| `Header.tsx` の `resize` リスナーを外す（レビュー 低-2） | (b) 幅 1280 で開いてから 800 へ縮めても…（★初版の test はリスナーを外しても通った。下の注記） |

出力（逐語・抜粋）:

```
  ✘   1 [chromium] › e2e/m44-05-layout-and-titles.spec.ts:97:5 › (a) 外枠の幅 › 幅 1920: 表のページは画面いっぱい(左右 px-4 を除く全幅) (494ms)
  ✘   9 [chromium] › e2e/m44-05-layout-and-titles.spec.ts:129:3 › (b) 画面名とナビの現在地 › 見出しを外したページ: 幅 1280 では見えず、役割で引ける。幅 390 では見える (340ms)
  ✘  12 [chromium] › e2e/m44-05-layout-and-titles.spec.ts:160:3 › (b) 画面名とナビの現在地 › 下位ルートでは親のリンクが光り、押せば親へ戻れる (5.2s)
  3 failed
  12 passed (49.1s)
```

```
  ✘  1 [chromium] › e2e/m28-02c-game-update.spec.ts:310:3 › M28-02c ゲーム更新の影響コンボ › 幅 390 のカードでも［コピー］は出さず、［削除］は出す (5.4s)
    Expected: 0
    Received: 1
```

- 1 回目の破壊確認で、`m28-02c` の追加 test は失敗時に作ったコンボを片付けず、retry が VAL-C02（重複）で落ちた。**`try/finally` で片付ける形へ直した**（本来の失敗が読めなくなるため）。
- **レビュー 低-2 で足した test の初版は、リスナーを外しても通った**（`goto` の直後に縮めたため、1280 で描き終わる前に 800 になり、初回の送りだけで足りていた）。**1280 で描き終わった（現在地のリンクが見え、nav がはみ出していない）ことを確かめてから縮める形に直し**、外すと赤（`1 failed`）・戻すと緑（`1 passed`）を取り直した。
- 最初の破壊の試み（`return null;` を差し込む形）は、到達不能コードの型エラーで E2E スタックのビルドが止まり、test が 1 件も走らなかった。**型エラーにならない壊し方に替えて取り直した**（上の表の形）。

### 7.3 既存テストの期待値を変えた箇所

- **E2E の期待値は 1 か所も変えていない。** 見出しを文言で引く 8 か所（下のコマンド）はそのまま通る。
  ```
  grep -rn 'getByRole("heading"' web/e2e | grep -E '"(ゴミ箱|確定反撃マイリスト|確定反撃サーチ|プリセット管理)"' | wc -l   # → 8
  ```
- 部品テスト `SetupEditorPage.test.tsx` の注記「見出しはその下」は実態と合わなくなったため、M44-05 の注記を足した（主張は DOM 順＝戻るが先・見出しが後で、変わらず成り立つ）。
- 部品テスト `CharacterInfoBar.test.tsx` は部品ごと削除した（テスト 4 件が減る。`git show 869ab97:web/src/features/mycombo/components/CharacterInfoBar.test.tsx | grep -c "^\s*it("` → 4）。

### 7.4 全数の結果（段 (ii)・取り込み後の `96b1418`。以降のコミットは文書だけ）

出力はファイルへ全量を落とし、パイプを挟まずに終了コードを取った。

| 対象 | コマンド | 結果 |
|---|---|---|
| Go | `make test-go-debug > go.txt 2>&1; echo "GO_EXIT=$?"` | **GO_EXIT=0** ／ `grep -cE "^--- FAIL\|^FAIL" go.txt` → **0** ／ `ok` 62 行（Go の差分 0 のため多くは `(cached)`） |
| Vitest | `make test-web > web.txt 2>&1; echo "WEB_EXIT=$?"` | **WEB_EXIT=0** ／ `Test Files  237 passed (237)` ／ `Tests  3095 passed (3095)` |
| E2E | `make e2e > e2e.txt 2>&1; echo "E2E_EXIT=$?"` | **E2E_EXIT=0** ／ `399 passed (6.2m)` ／ `✘` 0 行 |

- 見出しを文言で引く既存の spec（`m18-02`・`m18-03a`・`m20-04`・`m23-01`・`m23-04` ほか）は全数の中で緑（`grep -E "✓.*(m18-02|m18-03a|m20-04|m23-01|m23-04)" e2e.txt | wc -l` → 19）。**⇒ `sr-only` にした見出しを `toBeVisible` で引く箇所は、期待値を変えずに通る**（§2.2・§7.3）。
- 取り込み前の `f0740b8` より前の時点でも全数を 1 回回しており、E2E 397 passed・Go / Vitest EXIT=0 だった（記録は上の取り込み後のものに差し替えた）。

---

## 8. 常設の検査

本報告・progress-log の索引行・設計伝達レポートを書き終えた後に回した（`bash scripts/check-<名前>.sh > <名前>.txt 2>&1; echo "EXIT=$?"`）。1 本目は `check-artifact-integrity.sh`。リリース系の 4 本（`check-release-archive.sh`・`check-release-extraneous.sh`・`check-manual-images.sh`・`check-dist-readme.sh`）は段の定めどおり除いた。

| 検査 | EXIT | 最終行 |
|---|---|---|
| `check-artifact-integrity.sh` | 0 | 結果: 違反なし |
| `check-browser-storage-keys.sh` | 0 | — |
| `check-completion-report-md-emphasis.sh` | 0 | — |
| `check-derived-docs.sh`（情報提供型） | 0 | ⚠ 陳腐化疑いあり（`code-facts.md` ほか。§「併せて更新が要るもの」） |
| `check-doc-inventory.sh`（情報提供型） | 0 | 結果: 型に無いファイルなし |
| `check-doc-refs.sh` | 0 | — |
| `check-enum-sync.sh` | 0 | — |
| `check-followup-backlog.sh` | 0 | — |
| `check-import-order.sh` | 0 | 結果: 違反なし（ベースライン 98 に対し現在 97） |
| `check-instruction-format.sh` | 0 | — |
| `check-migration-license.sh` | 0 | — |
| `check-progress-log-index.sh` | 0 | OK 検査した 139 件すべてが progress-log に現れる |
| `check-public-snapshot.sh` | 0 | — |
| `check-stop-discipline.sh` | 0 | — |
| `check-third-party-attribution.sh` | 0 | — |
| `check-md-emphasis.sh`（常時走査） | 0 | 結果: 違反なし |
| `check-md-emphasis.sh docs/progress/M44-05-completion-report.md docs/progress/m44-05-review.md docs/handover/design-reports/20260925-m44-05-design-exceptions.md` | 0 | —（新規の報告書 3 本・ファイル引数モード） |

- 完了報告を入力に取る検査（`check-progress-log-index.sh`・`check-completion-report-md-emphasis.sh`・`check-doc-inventory.sh`・ファイル引数の `check-md-emphasis.sh`）は、**本節を書いた後にもう一度回した**（結果は同じ EXIT=0。コミット前の最終確認）。

### 8.1 否定形の走査（§4.7）

| # | コマンド | 結果 |
|---|---|---|
| 1 | `grep -rnE 'myCombo\.(title\|subtitle\|unknownCharacter\|noComboYet)\b' web/src web/e2e` | **0 件**（`subtitle` を含めた広い形の走査で当たった 4 行は、別の名前空間 `home.subtitle` の ja / en ・書き出しの `data-field="subtitle"` ・spec の「無いこと」の主張であり、撤回した定義ではない） |
| 2 | `grep -rn 'pathname ===' web/src/components` | **1 件＝`Footer.tsx:27`**。スマホ幅のホーム（`/`）を `/combos` の別名として判定関数へ渡す置き換えであり、**ナビの完全一致の判定ではない**（判定そのものは `findCurrentNavLink` へ寄せた＝J-5）。Header の完全一致は 0 件 |

出力（逐語。取り込み後の `96b1418`）:

```
$ grep -rnE 'myCombo\.(title|subtitle|unknownCharacter|noComboYet)\b' web/src web/e2e; echo "EXIT=$?"
EXIT=1
$ grep -rn 'pathname ===' web/src/components
web/src/components/Footer.tsx:27:    location.pathname === HOME_PATH ? COMBOS_PATH : location.pathname,
```

- ★行 2 は指示書の「0 件」を字義どおりには満たさない（レビュー 中-1）。**grep を 0 にするための書き換えはしていない**（意味の同じ別表記にしても判定は変わらない）。**★開発者が受理した（2026-09-25。設計伝達レポート §2-1）。**

---

## 9. CHANGE-244 と as-built の差（設計卓向け）

| # | 通知書 §2 | as-built |
|---|---|---|
| a | 表のページは画面いっぱい | 7 画面（§2.1）。**加えて、ヘッダの帯は全ページで画面いっぱい**（通知書に記述なし。Plan 未決 Q2 で承認） |
| b | 共通ヘッダを持つページは画面名の見出しを見せない | **幅 639 以下では見せる**（ナビがメニューに隠れるため。Plan 未決 Q1 で承認）。**`/moves/edit`・`/game-update/combos` は見せたまま**（ナビに当たらない）。`h1` は読み上げ用に残す。下位ルートの親は `aria-current="true"` で押せるまま |
| b' | （記述なし） | **スマホのフッタのナビも下位ルートで親が光る**（J-5） |
| c | 共通ヘッダの無いルートは縦を使わない方法で | 登録・編集＝キャラ欄のラベル行の札 ／ セットプレイ＝戻る導線の行 ／ `/`・`/health`・`/wizard` は従来のまま |
| d | マイコンボのヘッダ 3 行を置かない | そのとおり（i18n 4 キー削除） |

---

## ■ 併せて更新が要るもの

- **消費した番号**: CHANGE 番号 0（`CHANGE-244` は起票済み）。マイグレ 0（次は `000010` のまま）。
- **版を上げた文書**: なし。新しく作った文書＝本報告 ／ `docs/progress/m44-05-review.md`（Phase B）／ `docs/progress/M44-05-shots/`（寿命＝`M44` のクローズまで）／ 設計伝達レポート（`/design_handover_report`）。
- **`docs/handover/docs-map.md`**: 再生成していない（`D-979`。設計卓が受理の手番で行う）。
- **説明書の追随の候補**（`M42-05` の手番）: (1) 画面名の見出しが PC 幅で消えたこと（ゴミ箱・タグ管理・比較・取込・他から引っ越し・確定反撃・プリセット管理）(2) ナビの現在地が下位ルートでも光ること (3) マイコンボの上部の帯が無くなったこと (4) コンボ登録・編集の画面名がキャラ欄の札になったこと (5) 一覧などの表のページが PC 幅で画面いっぱいになったこと。説明書の画像に旧の見た目が写っている箇所は差し替えの候補。
- **`docs/handover/code-facts.md`**（派生資料）: 削除した `CharacterInfoBar` を載せたままで、新しい `PageTitle`・`lib/nav-current.ts` を載せていない（レビュー 低-5）。**製造は再生成しない**——本サブより前から古かった分も含み、並走レーンと同時に再生成するとマージで競合するため。**受理の手番で設計卓が `/regen_code_facts` を回す**割り振りとする。
- **`scripts/check-import-order.sh` の BASELINE**: 本サブで違反ファイルが 1 つ減った（`CharacterInfoBar.test.tsx` の削除）。同スクリプトは「レーンごとに測って下げてはならない」と定めるため、**下げていない**（98 のまま・現在 97）。マージ後に設計卓か改善レーンが下げる候補。
- **実施の状態**: `progress-log.md` へ索引行を追記済み ／ 設計伝達レポート `docs/handover/design-reports/20260925-m44-05-design-exceptions.md` を作成済み（いずれも Phase D。§11）。

---

## 10. レビューと取り込み

- レビュー報告書: `docs/progress/m44-05-review.md`（fresh subagent。コードは変更していない）。
- 指摘 **10 件（高 2 ／ 中 2 ／ 低 6）。10 件すべて採用。「高」の不採用は 0 件。** 採否と理由は同報告書の末尾「取り込み結果（自動トリアージ）」。取り込みのコードは `96b1418`。
- 中-1（§4.7 行 2 の字義未達）と中-2（フッタの判定変更の事後確認）は、コード側の対応に加えて**設計伝達レポートで設計卓・開発者へ回す**。
- 再レビューは回していない（往復上限 2 のうち 1 回を使用）。取り込みは指摘の範囲内の小さな変更で、各項目に部品テストか E2E を付けたため。

## 11. Phase D の記録

- `docs/progress/progress-log.md` の末尾へ `### M44-05: …（2026-09-25）` の索引行を追記した（結果 ／ 報告 ／ 横断課題 4 点）。
- 設計伝達レポート `docs/handover/design-reports/20260925-m44-05-design-exceptions.md` を作成した（§2 は 2 件＝否定形確認の字義未達 ／ Plan の後に足したフッタの変更）。
- 常設の検査は §8 のとおり、本報告を書き終えた後に回した。

---

## 12. 開発者の手動確認への対応（追補・2026-09-26）

### 12-1 指摘と対応

| 指摘（逐語の要約） | 対応 |
|---|---|
| ゴミ箱のキャラ選択欄の位置が、左端から右端へ移動したように見える。戻してほしい | **PC 幅では帯の左端に置く形へ直した**（`1e239e3`）。原因は本サブの J-4——見出しを `sr-only` にした後も右寄せを保つよう `ml-auto` を付けていたため、画面いっぱいになった外枠の右端まで離れていた。ゴミ箱だけ `ml-auto` を外した。スマホ幅は見出しが見えるので、従来どおり見出しの右に並ぶ |
| 他は問題なし | — |

- **J-4 の扱いが画面で分かれた**：タグ管理（作成）・比較（コンボを追加）・プリセット管理（件数）・プリセット編集（一覧へ戻る）は `ml-auto` のまま（右端）。開発者の確認で「他は問題なし」。

### 12-2 テスト

- E2E `m44-05`「ゴミ箱のキャラ選択は PC 幅で左端にある」（幅 1920・1280 で左端 < 200px）を足した。
- **破壊確認**：`ml-auto` を戻すと赤（`Expected: < 200 / Received: 1784`）、外すと緑。

### 12-3 全数の結果（追補後・`1e239e3`）

| 対象 | コマンド | 結果 |
|---|---|---|
| Go | `make test-go-debug > go.txt 2>&1; echo "GO_EXIT=$?"` | **GO_EXIT=0** ／ `FAIL` 0 行 |
| Vitest | `make test-web > web.txt 2>&1; echo "WEB_EXIT=$?"` | **WEB_EXIT=0** ／ `Test Files  237 passed (237)` ／ `Tests  3095 passed (3095)` |
| E2E | `make e2e > e2e.txt 2>&1; echo "E2E_EXIT=$?"` | **E2E_EXIT=0** ／ `400 passed (8.6m)` ／ `✘` 0 行（追加の 1 件で 399 → 400） |

- 再レビューは回していない（1 画面のクラス 1 つの変更で、E2E と破壊確認を付けたため）。
