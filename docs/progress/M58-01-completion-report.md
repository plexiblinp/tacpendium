# M58-01 完了報告——コンボ詳細を、PC は 2 段 ・編集画面と同じ順とまとまりに組み替える

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M58-01-combo-detail-two-column.md` v1.0.0 |
| ブランチ | `claude/dazzling-lovelace-itfj7d`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `3decd02`（`Merge pull request #486`） |
| コミット | タブの口 `ff3b5f1` ／ 詳細の組み替え `7db551a` ／ E2E の追随 ・新しい spec `5275e6c` ／ 始動技の突き合わせ ・撮影 `d8b8533` ／ ほかは §11 ／ 追補（2026-11-17）は §12 |
| 作成 | 製造担当（Claude Code）/ 2026-11-16 |

---

## 1. 要約

- **見出しの数値の帯**（`ComboDetailSummaryBand`）＝キャラ名 ・`#ID` ・本登録の印 ・**始動技** ・ダメージ（大きく）・有利フレーム（`+18F`）・開始時のドライブ ・開始時の SA。**値の無いものは出さない。** 帯の中は短い語（ダメージ ／ 有利 ／ 開始D ／ 開始SA）で、正典ラベル（`CHANGE-066`）は `title` に出す（§9.4-2 の決定）。
- **PC（`lg`＝1024px 以上）は 2 段**（左 1/3 ・右 2/3）。**左**＝基本情報（1 行 1 項目。編集画面のタブ 1 と同じ順。帯の 4 欄は省く）→ キャラ固有状態 → 起き攻め → タグ ・メモ → リンク ・メディア → 記録。左の段はスクロールに付いてくる（`sticky`）。**右**＝レシピ → 紐づくセットプレイ（**常に展開のまま**）→ 転用の候補 → 自動提案。**スマホ（`lg` 未満）は 1 列**で、帯 → レシピ → 左のまとまり → 右の残りの順。左のまとまりは**基本情報だけ開き**、ほかは見出しで畳む（§9.4-1 の決定）。
- **自動提案は見出しだけにして畳む**（`SetplaySuggestionFold`）。開いた状態は覚えない。**`SetplaySuggestionSection` は 1 行も変えていない**（golden は差 0）。告知の既読キー `setplay-notice-seen-v1` も今のまま。
- **まとまりの見出しに「直す」**＝専用の編集画面のそのタブを開く（`/combos/:id/edit?tab=<タブ>`）。編集画面に `?tab=` の口を足した。**タブを指さずに開いたときの編集画面は今のまま**（基本情報で始まる）。
- **レシピのステップを列に揃えた**（`RecipeStepColumns`。番号 ／ 技名 ／ 修飾の印 ／ 補足＝編集画面のステップの行と同じ順）。詳細だけの描画で、`RecipeText`（10 面が共有）は変えていない。
- **日時は画面の言語の形**（`formatDateTime`。ja＝`2026/11/16 06:48`）。ゴミ箱の詳細も同じ形になった。
- **API ・スキーマ ・マイグレ ・Go ・正典ラベル ・ブラウザストレージのキーは変えていない。**

## 1.1 Plan の承認（開発者の回答の引用）

Plan の段の AskUserQuestion への開発者の回答（2026-11-16）:

- 1 回目の問い（英語）への回答＝§9.4-1 ・§9.4-2 ・§9.4-3 のどれにも「**日本語で再度きいてください**」。追加の問い（左の基本情報に帯の 4 数値を重ねて出すか）には「**Repeat all 13**」。
- 日本語で問い直した回答:
  - §9.4-1（スマホで初めから開く区画）＝「**基本情報だけ開く（推奨）**」
  - §9.4-2（帯の中のラベルの語）＝「**短い語＋title（推奨）**」
  - §9.4-3（2 段に切り替える幅の境）＝「**推奨案で良い。なお四つ目の質問は間違えて選んだ選択なのでもう一度聞いて欲しい。**」（推奨案＝`lg`＝1024px）
- 追加の問いを問い直した回答＝「**モックどおり 4 項目を省く（推奨）**」（1 回目の「Repeat all 13」は誤選択との申し出で取り消し）。

計画（ExitPlanMode）は上の回答を含めた形で承認された。

## 2. §3.3 着手前の確認の結果

| # | 確認 | 結果 |
|---|---|---|
| 1 | 今の詳細の部品と項目 | `ComboDetailPage` が 操作の行 → `ComboDetailHeader`（名前 ・#ID ・印 ・状況 5 項目 ・キャラ固有状態）→ `ComboDetailRecipe`（メモの 1 行 ・`RecipeText`）→ `ComboDetailMetadata`（数値 8 ・前提バージョン ・起き攻め＋印 ・タグ ・メモ全文 ・メディア ・作成 ・更新）→ 紐づくセットプレイ → `SetupCandidateList` → `SetplaySuggestionSection` の順に描いていた。日時は API の文字列のまま |
| 2 | 同じ部品を呼ぶほかの画面 | `ComboDetailHeader` ・`ComboDetailMetadata` を**ゴミ箱の詳細**（`TrashComboDetailPage`）も呼ぶ。`ComboDetailRecipe` ・`SetplaySuggestionSection` ・`SetupCandidateList` を呼ぶのは詳細だけ。`RecipeText` は 10 面が呼ぶ |
| 3 | 編集画面のタブ ・タブを指して開く口 | タブ＝基本情報 → キャラ固有状態 → レシピ → 起き攻め → リンク ・メディア（`COMBO_EDITOR_TABS`）。状態は `useState("basic")`。**口は無かった**（query ・state ・hash のどれも読んでいない）。タブ 1 の欄の順は JSX にしか無く、定数は無かった。**★専用の編集画面は M24-12 から 1 列で、2 段組は無い**（指示書 §4.2 の「編集画面の 2 段組と揃える見込み」は当たらなかった。2 段になるのは一覧のその場の編集だけで、境は `lg`） |
| 4 | API で帯 ・始動技の値がそろうか | そろう。帯の値は `ComboDetail` に在る。始動技は `starterMoveId` と `steps[].moveId` で手を特定し、レシピの取得結果（プリセットの表記）のその手の技名を出す。⇒ **撤退条件 1 に当たらない** |
| 5 | 段 (ii) の基準値 | 編集の前に取り終えた（§7.0） |

## 3. 実装（as-built）

| 面 | ファイル | 中身 |
|---|---|---|
| 順の定数 | `web/src/features/combo/basicInfoFields.ts`（新） | `COMBO_BASIC_INFO_FIELD_ORDER`（タブ 1 の 13 欄）・`SUMMARY_BAND_FIELDS`（帯の 4 欄）・`DETAIL_BASIC_INFO_FIELDS`（左の 9 欄）・ラベルのキー（編集画面 ・詳細 ・帯の短い語） |
| 帯 | `ComboDetailSummaryBand.tsx`（新） | `<header>` のまま（`m50-02` が `main header` で掴む） |
| 左の段 | `ComboDetailInfoColumn.tsx`（新） | まとまり ・「直す」の対応（`COMBO_DETAIL_GROUP_EDIT_TAB`）・スマホの畳み |
| 共有の部品 | `ComboDetailParts.tsx`（新） | 起き攻めの印 ・一覧、メディア、前提バージョン（＋「問題なし」）を `ComboDetailMetadata` から切り出した。DOM は同じ |
| ゴミ箱の詳細 | `ComboDetailMetadata.tsx` ・`ComboDetailHeader.tsx` | 並びは今のまま。日時の形だけ変わった。注記に「M58-01 から呼ぶのはゴミ箱の詳細だけ」を足した |
| レシピ | `ComboDetailRecipe.tsx` ・`RecipeStepColumns.tsx`（新）・`detailRecipeSteps.ts`（新）・`useDetailRecipePreset.ts`（新） | 列の描画。プリセットの選択をページへ持ち上げられるようにした（省略時は今のまま部品が持つ） |
| 提案 | `SetplaySuggestionFold.tsx`（新） | 開いたときだけマウントする |
| ページ | `ComboDetailPage.tsx` | 帯 ＋ 3 列の格子（`lg:grid-cols-3 lg:grid-rows-[auto_1fr]`） |
| 編集画面 | `ComboEditorPage.tsx` ・`ComboEditor.tsx` ・`useComboEditorTabs.ts` ・`editorTabs.ts` | `?tab=` の口（`parseComboEditorTab` ・`comboEditTabHref`） |
| 日時 | `web/src/lib/format-datetime.ts`（新） | `Intl.DateTimeFormat`（年 ・2 桁の月日時分）。解釈できない値はそのまま返す |
| ロケール | 5 言語 | `comboDetail.band.*` ・`comboDetail.group.*` ・`comboDetail.suggestion.close` の 14 キー。ja ・en は直接、zh-Hans ・zh-Hant ・ko は `scripts/locale-merge.mjs` |

### 3.1 「直す」の対応表

| まとまり | 開くタブ |
|---|---|
| 基本情報 | `basic` |
| キャラ固有状態 | `customStates` |
| 起き攻め | `oki` |
| タグ ・メモ | `basic`（編集画面ではこの節がタブ 1 の「マイコンボ ・タグ ・メモ」に在る＝`CHANGE-240`） |
| リンク ・メディア | `links` |
| レシピ（右の段の見出し） | `recipe` |
| 記録 | 置かない（直す欄が無い） |

### 3.2 左の段の項目の全数

- **基本情報（9）**＝始動位置（＋マス数）→ 相手の状態 → ヒット種別 → 持続当て（始動技）→ 相手の大きさ → 運び量 → ドライブダメージ（＋削り／回復）→ SA ゲージ消費 → ドライブゲージ消費。
- **キャラ固有状態**＝今の解決（`resolveCustomStatesForDisplay`）のまま 1 行 1 項目。持たないときはまとまりごと出さない。
- **起き攻め**＝見出しの隣に「検証済み／未検証」の印、本文は一覧または空の理由の文（今のまま）。
- **タグ ・メモ**＝タグ（あるときだけ）・メモ全文（無ければ「(メモなし)」）。**マイコンボの状態は今の詳細に無かったので足していない。**
- **リンク ・メディア**＝リンク ・動画パス ・画像パス（値があるものだけ。3 つとも無ければまとまりごと出さない）。
- **記録**＝前提バージョン（＋更新の印 ・影響する技 ・「問題なし」）・作成日時 ・更新日時。

### 3.3 設計判断（複数案と選定理由）

| # | 判断 | 採った案 | 退けた案と理由 |
|---|---|---|---|
| 1 | 左右とスマホの順を 1 つの DOM で両立する | DOM を「帯 → レシピ → 左 → 右の残り」にし、PC は格子の行 ・列の指定で並べる。行は `auto_1fr` にし、左が長いときの余りを 2 行目が受ける | 左右を別の DOM にしてスマホ用に並べ替える案＝同じ部品を 2 回描くことになり、`data-testid` が重なる |
| 2 | 帯の置き場 | **全幅**（2 段の上）。**推測で決めた。** モックは左の段の頭に置いているが、スマホで「帯 → レシピ → 基本情報」の順を 1 つの DOM で両立させるため | 左の段の頭＝スマホで帯がレシピの後へ下がる |
| 3 | スマホの「記録」の位置 | 左のまとまりの末尾（セットプレイの前）。**推測で決めた。** 調査のモック（§3 D-2）は提案の後に置いている | 右の残りの後ろへ回す＝左の段の DOM から外す必要があり、PC の左の段に置けなくなる |
| 4 | 自動提案の畳み方 | ページの側で開閉し、開いたときだけ部品をマウントする。ボタンは開いたら「▾ 自動提案を閉じる」に替える（部品自身の見出しが下に出るため）。**ボタンの語は推測** | 部品の中に開閉を入れる案＝`SetplaySuggestionSection` の golden が赤になり、「中身は差 0」を守れない |
| 5 | 始動技の取り方 | `starterMoveId` と同じ `moveId` を持つ手を探し、レシピのその手の技名を出す。取れないときは `starterMoveNameJa ?? starterMoveCode` | 「レシピの 1 手目」（指示書 §4.1 の字面）＝M43-13 から `[移動, 始動技, …]` の形では 2 手目が始動技であり、取り違える |
| 6 | 補足の切り出し | `steps[i].modifiers.notes` と突き合わせ、末尾が ` (補足)` と一致したときだけ外す。手数が合わないときは今の `RecipeText` へ落とす | 末尾の括弧を外す案＝技名に括弧を含むもの（`波動拳(強)` 等）を壊す |
| 7 | 順の固定 | 定数を置き、(a) 詳細の DOM 順 ＝ 定数、(b) 編集画面のタブ 1 のラベルの順 ＝ 定数、の 2 本のテスト | 編集画面を定数で描き直す案＝編集画面の振る舞いを変えない（指示書 §7.1-2）に反する |
| 8 | キャラ固有状態のタブを指して開く | キャラの定義が届くまで待ち、届いた時点でタブが在れば開く。無ければ基本情報のまま。その前に利用者がタブを動かしたら、待っていた指定は捨てる | 初期値にそのまま入れる案＝定義が届く前の補正（`basic` へ戻す）で消える |
| 9 | 運び量の置き場（レビュー 中-1） | 編集画面のタブ 1 の順のまま「相手の大きさ」の次（状況の欄と同じまとまり）。**★M37-01（`D-731`）の「状況ブロックには置かない（キーの一部と読まれる）」と食い違う。⇒ 設計伝達レポート §1 ・§6 で設計卓へ回した** | 運び量だけ別のまとまりへ出す案＝開発者の決定「編集画面のタブに揃える」から外れる |

## 4. テスト

- **Vitest（新規 8 ファイル ・追記 3 ファイル。追記の 3 本目は `displayName.surfaces.test.ts`＝§7.1）**:
  - `ComboDetailInfoColumn.test.tsx`＝基本情報の順（定数 − 帯の 4 欄）とラベル ／ まとまりの順 ／ 値が無いまとまりを出さない ／ 「直す」の行き先（まとまりごと）／ 記録に「直す」が無い ／ スマホの畳み（初めは基本情報だけ開く ・`lg:block`）／ 開閉 ／ 日時（ja ・en）
  - `basicInfoFields.editor-order.test.tsx`＝編集画面のタブ 1 のラベルが定数の順で現れる
  - `ComboDetailSummaryBand.test.tsx`＝帯の項目と順 ・短い語と `title` ・値の無いものを出さない ・始動技のフォールバック
  - `SetplaySuggestionFold.test.tsx`＝閉じて始まる ・開閉 ・開いた状態を覚えない
  - `RecipeStepColumns.test.tsx` ・`detailRecipeSteps.test.ts`＝列の順 ・1 手 1 子 ・補足の切り出し ・手数の不一致 ・始動技の手の特定
  - `format-datetime.test.ts`＝ja ・en の形 ・解釈できない値
  - `useComboEditorTabs.initialTab.test.ts` ・`editorTabs.test.ts`（追記）＝`?tab=` の口（指さないときは基本情報 ・各タブ ・キャラ固有状態の待ち ・知らない値）
  - `ComboDetailPage.test.tsx`（追記）＝DOM の順 ・`lg:grid-cols-3` ・左の `sticky` ・右の段の順 ・提案は閉じて始まる ・レシピの「直す」の行き先
- **E2E**: `web/e2e/m58-01-combo-detail-layout.spec.ts`（新。5 本）＝幅 1280 の 2 段（左右の位置 ・左はおよそ 1/3）・帯の数値 ・始動技はレシピの 1 手目と同じ語 ・レシピの補足の列 ・提案は畳まれている ／ 幅 390 の 1 列（帯 → レシピ → 左 → 右）・基本情報だけ開く ・横にはみ出さない ／ 「直す」で `?tab=` のタブが選ばれて開く（5 か所）／ タブを指さない編集画面は基本情報 ／ 提案を開いて「提案を出す」で行が出る ・再読み込みで閉じる。
- **既存の E2E の追随**: 自動提案を使う 10 本（`m19-01` ・`m19-02` ・`m19-03` ・`m24-05` ・`m47-03` ・`m47-04` ・`m47-05` ・`m50-03` ・`m54-01` ・`m54-02`）に、詳細を開いた直後の `await openSetplaySuggestion(page);` を 1 行ずつ足した（`web/e2e/support/setplay-fold.ts`）。**期待の中身は 1 つも変えていない。** 足す前の段 (i) で、この 10 本の 32 件（retry 込みで数えると 64 行）だけが赤だった（`setplay-section` が見えない）。

## 5. 常設の golden の差（`SUPP-001` §5.5.9）

- **詳細の画面の golden は無かった**（§3.3-1 の実査。`ComboDetailPage` ・Header ・Metadata ・Recipe のどれにも無い）。
- `SetplaySuggestionSection.golden.test.tsx` ・`ComboEditor.golden.test.tsx` ・`ComboEditorBasicFields.golden.test.tsx` は**期待値を 1 行も更新していない**（`git diff --stat 3decd02 -- web/src/**/testdata` が空）。緑であることは §7.1 の全数に含まれる。

## 6. 破壊確認（§4.6）

いずれも一時的に壊して赤を確かめ、元へ戻した（戻した後の `git status --short` は空）。

**(1) 左の基本情報の順を 1 つ入れ替える**（`DETAIL_BASIC_INFO_FIELDS` の 2 番目と 3 番目）:

```
     × ★★基本情報の欄は、編集画面のタブ 1 の順の定数から帯の 4 欄を除いた順で並ぶ 82ms
 FAIL  src/features/combo/components/ComboDetailInfoColumn.test.tsx > M58-01 左の段の「基本情報」の順 > ★★基本情報の欄は、編集画面のタブ 1 の順の定数から帯の 4 欄を除いた順で並ぶ
      Tests  1 failed | 11 passed (12)
-   "opponentStance",
+   "opponentStance",
```

**(1b) 定数の側を入れ替える**（相手の状態 ↔ ヒット種別。編集画面との突き合わせ (b) の向き）:

```
AssertionError: hitType の後に opponentStance が来ていない(編集画面の並びが定数と違う): expected 177 to be greater than 202
      Tests  1 failed (1)
```

**(2) 自動提案の畳みを外す**（`useState(false)` → `useState(true)`）:

```
     × ★★閉じて始まる(中身はマウントしない) 45ms
     × 押すと中身が出て、もう一度押すと外れる 12ms
     × ★開いた状態は覚えない(マウントし直すと閉じている) 10ms
     × ★右の段＝紐づくセットプレイ → 転用の候補 → 自動提案(畳まれて始まる) 20ms
      Tests  4 failed | 14 passed (18)
```

**(3) 「直す」の行き先のタブを 1 つ違える**（起き攻め → `links`）:

```
     × ★★まとまりごとに、専用の編集画面のそのタブを指す 20ms
      Tests  1 failed | 11 passed (12)
Expected: "oki"
Received: "links"
```

戻した後:

```
$ git status --short
（出力なし）
```

## 7. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec を足す・直す）

### 7.0 基準値（編集の前・`3decd02`）

```bash
make test-go-debug > base/go.txt 2>&1; echo "EXIT=$?" > base/go.exit
make test-web > base/web.txt 2>&1; echo "EXIT=$?" > base/web.exit
make e2e > base/e2e.txt 2>&1; echo "EXIT=$?" > base/e2e.exit
cat base/go.exit base/web.exit base/e2e.exit; grep -c "^ok" base/go.txt; grep -c "^--- FAIL" base/go.txt
grep -E "Test Files|Tests " base/web.txt; grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" base/e2e.txt
```

```
EXIT=0
EXIT=0
EXIT=0
73
0
 Test Files  321 passed (321)
      Tests  4731 passed (4731)
  615 passed (13.5m)
```

### 7.0.1 段 (i)（作業中）

触った画面の E2E（`bash scripts/e2e-specs-for-route.sh /combos/:id /combos/:id/edit /trash/combos/:id` が出す 46 本）に**幅の検査 3 本（`m44-02-list-display` ・`m48-07-small-screen-fixes` ・`m44-05-layout-and-titles`）を足して**、`make e2e-only P="…"` で回した（`7db551a` の時点。自動提案の追随の前）:

```
EXIT=2
  32 failed
  272 passed (29.8m)
```

赤の 32 件は**すべて自動提案を使う 10 本**（§4 の「既存の E2E の追随」）。**幅の検査 3 本は ✓ 26 ／ ✘ 0**（`grep -E "m44-02|m48-07|m44-05" … | grep -c "✓"` → 26、`"✘"` → 0）。追随の後に 10 本 ＋ 新しい spec を回した結果（`5275e6c` ＋ 始動技の下ごしらえの直し）:

```
make e2e-only P="m58-01-combo-detail-layout.spec.ts m19-01-… m54-02-setplay-twin-ui.spec.ts"   → 1 failed / 51 passed（新しい spec の始動技＝下ごしらえが starterMoveId を渡していなかった）
make e2e-only P="m58-01-combo-detail-layout.spec.ts"                                         → EXIT=0 ／ 5 passed (38.2s)
```

spec の型検査:

```
$ cd web && pnpm typecheck:e2e; echo "EXIT=$?"

> tacpendium-web@ typecheck:e2e /home/user/combomgr/web
> tsc -p e2e --noEmit

EXIT=0
```

### 7.1 サブ完了の時点（取り込みの後＝`7edd0d3`）

取り込みの前（`d8b8533`）にも 1 回回した。そのとき Vitest の全数で 1 件が赤だった:

```
 FAIL  src/features/preset/displayName.surfaces.test.ts > 組み込みプリセットの名前を出す面(M51-02c) > features/combo/hooks/useDetailRecipePreset.ts は presetDisplayName を通すか、名前を出さない理由を持つ
      Tests  1 failed | 4777 passed (4778)
```

新しいフック `useDetailRecipePreset` は初期選択の id を決めるだけなので、見張りの表（名前を出さない面）に理由を足した（`8f13414`）。Go ・E2E はそのとき緑（Go EXIT=0 ・ok 73 ・FAIL 0 ／ E2E EXIT=0 ・620 passed）。

レビューの取り込み（`7edd0d3`）の後に 3 本を回し直した（`rules-work-map` §1.2 の取り込みの行＝段 (ii) を取り込み後のものに差し替える）:

```bash
make test-go-debug > st3/go.txt 2>&1; echo "EXIT=$?" > st3/go.exit
make test-web > st3/web.txt 2>&1; echo "EXIT=$?" > st3/web.exit
make e2e > st3/e2e.txt 2>&1; echo "EXIT=$?" > st3/e2e.exit
cat st3/go.exit st3/web.exit st3/e2e.exit; grep -c "^ok" st3/go.txt; grep -c "^--- FAIL" st3/go.txt
grep -E "Test Files|Tests " st3/web.txt; grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" st3/e2e.txt; grep -c "✘" st3/e2e.txt
```

```
EXIT=0
EXIT=0
EXIT=0
73
0
 Test Files  329 passed (329)
      Tests  4783 passed (4783)
  620 passed (12.8m)
0
```

- Go＝基準値と同じ 73 パッケージ（`make test-go-debug`。Go のソースは触れていない）。
- Vitest＝321 → 329 ファイル（新規 8）・4731 → 4783 件。
- E2E＝615 → 620（新しい spec の 5 本）。**既存の 615 件は 1 件も落ちていない**（自動提案の追随の 10 本を含む）。

### 7.2 常設の検査（コマンドごと）

`docs/process/rules-machine-checks.md` の表の全数（リリース系の 5 本＝`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme` ・`check-release-version` と生成器 `generate-release-notes` を除く）。1 本目は `check-artifact-integrity.sh`。`bash scripts/<名前>.sh > chk/<名前>.txt 2>&1; echo "<名前> EXIT=$?"` の形で回した（`c94ed08` の時点＝索引行を足す前）:

```
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=1
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-playbook-index EXIT=0
check-doc-refs EXIT=0
check-code-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-ui-japanese-literals EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-migration-license EXIT=0
check-go-test-count1 EXIT=0
check-actions-sha-pin EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
check-change-number-sync EXIT=0
app-build-supplychain-check --self-test EXIT=0
```

`check-progress-log-index` の赤は、この時点で索引行がまだ無かったため（「作業 ID `m58-01` が docs/progress/progress-log.md(と移設先 phase1〜3)に現れない」・違反 1 件）。索引行を足した後の再実行は §7.3。

### 7.3 報告 ・索引行の後の再実行

本報告の §7〜§11 と `progress-log.md` の索引行を書いた後に、完了報告を入力に取る 3 本と、この手番で作った報告 3 本の閉じない強調を回した:

```
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
$ bash scripts/check-md-emphasis.sh docs/progress/M58-01-completion-report.md docs/progress/m58-01-review.md docs/handover/design-reports/20261116-m58-01-design-exceptions.md
検出: 0 行(ファイル指定のためベースライン比較を行わない)
check-md-emphasis EXIT=0
```

`check-progress-log-index` は「結果: 違反なし」。

§7.3 を書き足した後（2026-11-17）にもう一度回した:

```
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-md-emphasis EXIT=0（docs/progress/M58-01-completion-report.md・検出: 0 行）
```

## 8. 変更統計

`git diff --stat 3decd02`（本報告の草稿の時点。`d8b8533`。その後の取り込み ・報告のコミットで数は増えている）の末尾:

```
 46 files changed, 2281 insertions(+), 290 deletions(-)
```

新規のファイル（`basicInfoFields.ts` ・`ComboDetailInfoColumn.tsx` ・`ComboDetailParts.tsx` ・`ComboDetailSummaryBand.tsx` ・`RecipeStepColumns.tsx` ・`SetplaySuggestionFold.tsx` ・`detailRecipeSteps.ts` ・`useDetailRecipePreset.ts` ・`format-datetime.ts` と各テスト ・`m58-01-combo-detail-layout.spec.ts` ・`support/setplay-fold.ts` ・撮影 2 枚）は**すべて `+` だけ**であることを読んだ（教訓 `E-225`）。deletions があるのは既存ファイルだけ（`ComboDetailMetadata.tsx` −203＝部品の切り出し ・`ComboDetailPage.tsx` ・`ComboDetailRecipe.tsx` ・`useComboEditorTabs.ts` 等）。

触れた面＝`web/src/` ・`web/e2e/` ・`docs/progress/`。**`internal/` ・`migrations/` ・`docs/design/` ・`docs/handover/`（`followup-backlog.md` を含む）・`go.mod` ・`web/package.json` は変えていない。**

## 9. 開発者の手動確認（§7.1-4）

撮影（E2E の使い捨てスタック ・Chromium）: `docs/progress/M58-01-shots/detail-1280.png` ・`detail-390.png`。

| # | 確認 | 結果 |
|---|---|---|
| (a) | PC で数値が見出しに出て、2 段で読める | **問題なし**（2026-11-17・開発者） |
| (b) | 左の順が編集画面と同じに見える | **問題なし**（2026-11-17・開発者） |
| (c) | 「直す」で編集画面のそのタブが開く | **問題なし**（2026-11-17・開発者） |
| (d) | 自動提案が畳まれていて、開けば今どおり使える（★追補 1 の前の形での確認） | **問題なし**（2026-11-17・開発者） |
| (e) | スマホ幅で読める | **問題なし**（2026-11-17・開発者） |

## 10. レビュー ・取り込み

- レビュー報告 `docs/progress/m58-01-review.md`（fresh subagent。fork ではない）。**高 1 ／ 中 4 ／ 低 7 ＝ 全 12 件。採用 9 ／ 不採用 3（低-5 ・低-6 ・低-7）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`7edd0d3`）:
  - 高-1: 失効した注記（`constants/oki.ts` の詳細の呼び元 ・`TrashComboDetailPage.tsx` の部品の再利用の注記）を直した。
  - 中-1: 運び量の置き場と `M37-01`（`D-731`）の食い違いを注記 ・§3.3 判断 9 に書き、設計伝達レポート §2-2 で裁定を依頼した。
  - 中-2: `editorTabs.ts` の新しい関数を M51-02a の注記と定数の間から外した。
  - 中-3: 本報告 §4 の件数 ・§7.0 の逐語 ・§7.0.1 の段 (i) を直した。
  - 中-4: 左の段のドライブダメージの符号と語 ・未入力のテストを足した。
  - 低-1〜4: 帯の始動技はレシピの取得前は出さない ・`aria-controls` は開いているときだけ ・controlled 時のフックの注記 ・E2E の下ごしらえで 2 手目を始動技にする。
- **レビューが判断できなかったもの**: 開発者の手動確認（§9）・E2E（レビューは回していない。§7.1 の全数で緑）。

## 11. 記録

- `docs/progress/progress-log.md` の末尾へ索引行を足した（本報告の確定と同じコミット）。
- 設計伝達レポート `docs/handover/design-reports/20261116-m58-01-design-exceptions.md`（`c94ed08`）。**§2 は 2 件**（始動技の定義 ・運び量の置き場）。§4-2 に followup の原稿 2 件、§4-3 に閉じてよい followup 2 件、§6 に `DES-005` §5.6 ・§5.7 の CHANGE のたたき台。
- 撮影 `docs/progress/M58-01-shots/detail-1280.png` ・`detail-390.png`（`d8b8533`）。
- コミット: タブの口 `ff3b5f1` ／ 詳細の組み替え `7db551a` ／ E2E の追随 `5275e6c` ／ 始動技の突き合わせ ・撮影 `d8b8533` ／ 見張りの表 ・報告の草稿 `8f13414` ／ 取り込み `7edd0d3` ／ レビュー報告 ・設計伝達レポート `c94ed08` ／ 本報告の確定と索引行（その次のコミット）。どれもブランチ `claude/dazzling-lovelace-itfj7d` のリモートへ反映する。

## 12. 追補（2026-11-17・開発者の手動確認の後の要望）

開発者の手動確認（§9）は (a)〜(e) すべて問題なし。そのうえで「PC 版の全画面では 1 画面で色々な情報を見たい」として次の 4 点を求められた（開発者の逐語の要旨: 自動提案はデフォルトで展開 ／ ダメージから開始 SA はキャラ名の行にまとめて縦スクロールを減らす ／ 左側の縦スクロールを減らすため 2 つ横並びに。レシピは要約表示もあるので縮めてよい ／ 基本情報等のラベルとデータの余白を少し縮める ／ **実物を見て直してもらう可能性があるので、ロールバックしやすい体制で**）。

**【確定 2026-11-17】開発者が実物を見て「内容これで問題ありません」。その直後の要望で追補 5（下の表）を足した。⇒ 追補 1〜5 の形で確定。**

**1 変更 ＝ 1 コミット**にした（コード ・テスト ・E2E の追随を同じコミットに入れた）。**戻すときはそのコミットを `git revert <コミット>` するだけでよい**（互いに独立。追補 4 は追補 3 の後に積んだが、触る行は重ならない）。

| # | 変更 | コミット | 戻すと |
|---|---|---|---|
| 1 | 自動提案を**初めから開いた状態**にする（開閉のボタンは残す ・開閉の状態は覚えない）。`SetplaySuggestionFold.tsx` の `useState(true)` | `ec9e1e0` | 閉じて始まる形（指示書 §4.3 の形）へ戻る |
| 2 | 帯の数値（ダメージ ・有利 ・開始D ・開始SA）を**キャラ名の行へまとめる**。ラベルは値の左に小さく、ダメージ `text-2xl` ・ほか `text-lg`。2 行目は始動技 | `fd55940` | 数値は名前の下の別の行（大きい字・ラベルは上）へ戻る |
| 3 | **PC の左の段を 2 列**にし、幅の配分を 左 1/3 ・右 2/3 → **左 3/5 ・右 2/5**。1 列目＝基本情報 ・キャラ固有状態 ／ 2 列目＝起き攻め ・タグ ・メモ ・リンク ・メディア ・記録。レシピの列の幅 18rem ・9rem → 12rem ・6rem。DOM の順は変えていない（スマホは今のまま） | `ba514dc` | 左 1 列 ・1/3 へ戻る |
| 4 | 左の段の**ラベルと値の間を詰める**（両端揃えをやめ、ラベルを固定幅 8rem の列にして値を左寄せ。記録の前提バージョンの行も同じ） | `58a51f9` | 両端揃えへ戻る |
| 5 | 帯の**始動技を「印」と「ダメージ」の間へ移し、字を数値（有利 ・開始D ・開始SA）と同じ大きさ**（`text-lg font-semibold`）にする。帯は 1 行になった（狭い幅では折り返す） | `f718dea` | 始動技は 2 行目に小さく戻る |

- 撮影（`docs/progress/M58-01-shots/detail-1280.png` ・`detail-390.png`）は追補 3 ・4 で撮り直した（追補の後の形）。
- 追随したテスト: `SetplaySuggestionFold.test.tsx`（開いて始まる ・閉じられる ・覚えない）／ `ComboDetailPage.test.tsx`（`lg:grid-cols-5` ・提案は開いて始まる。本物の提案の部品は目印へ差し替えた）／ `m58-01-combo-detail-layout.spec.ts`（(1) 左はおよそ 3/5 ・左の段の 2 列が横に並ぶ ・提案は開いている ／ (5) 閉じて再読み込みすると開いて始まる）。
- 既存の E2E の 10 本の `openSetplaySuggestion` は「閉じていれば開く」形なので、追補 1 の後もそのまま通る（注記だけ直した）。**⇒ 追補 1 を戻しても spec を直す必要は無い。**
- §6 の破壊確認 (2)（畳みを外すと赤）は追補 1 の前の形での記録であり、そのまま残す（歴史記録）。

### 12.1 段 (i)（各変更の後）

```
追補 1: vitest SetplaySuggestionFold ・ComboDetailPage(.setupDelete) → EXIT=0 ／ 21 passed ・typecheck:e2e EXIT=0 ・e2e-only m58-01 ・m19-01 ・m47-03 → EXIT=0 ／ 10 passed
追補 2: vitest ComboDetailSummaryBand → EXIT=0 ／ 5 passed ・lint EXIT=0 ・e2e-only m58-01 ・m50-02-combo-dark → EXIT=0 ／ 9 passed
追補 3: vitest ComboDetailPage ・ComboDetailInfoColumn ・RecipeStepColumns → EXIT=0 ／ 32 passed ・typecheck:e2e EXIT=0 ・e2e-only m58-01 ・m44-05 ・m24-03 → EXIT=0 ／ 31 passed（列の幅を詰め直した後 m58-01 → EXIT=0 ／ 5 passed）
追補 4: vitest ComboDetailInfoColumn → EXIT=0 ／ 16 passed ・lint EXIT=0 ・e2e-only m58-01 ・m28-02c-game-update ・m17-01-media-fields → EXIT=0 ／ 13 passed
```

追補 5 の段 (i): vitest `ComboDetailSummaryBand`（始動技が印の後 ・ダメージの前 ・`text-lg` を見るテストを足した）→ EXIT=0 ／ 5 passed ・lint EXIT=0 ・e2e-only m58-01 ・m50-02-combo-dark ・m51-02c-rest-header-wizard-en → EXIT=0 ／ 14 passed。撮影を撮り直した。

### 12.2 段 (ii)（追補 4 の後＝`58a51f9`）

§7.1 と同じコマンドを `st4/` へ落として回した:

```
EXIT=0
EXIT=0
EXIT=0
73
0
 Test Files  329 passed (329)
      Tests  4783 passed (4783)
  620 passed (10.8m)
0
```

常設の検査（§7.2 と同じ 23 本。記録のコミット `77b382d` の後）:

```
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-playbook-index EXIT=0
check-doc-refs EXIT=0
check-code-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-ui-japanese-literals EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-migration-license EXIT=0
check-go-test-count1 EXIT=0
check-actions-sha-pin EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
check-change-number-sync EXIT=0
app-build-supplychain-check --self-test EXIT=0
```

### 12.3 段 (ii)（追補 5 の後＝`f718dea`。最終）

§7.1 と同じコマンドを `st5/` へ落として回した:

```
EXIT=0
EXIT=0
EXIT=0
73
0
 Test Files  329 passed (329)
      Tests  4783 passed (4783)
  620 passed (10.6m)
0
```

常設の検査（§7.2 と同じ 23 本。`a63f667` の後）＝**23 本すべて EXIT=0**（`check-artifact-integrity` ・`check-stop-discipline` ・`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-instruction-format` ・`check-playbook-index` ・`check-doc-refs` ・`check-code-doc-refs` ・`check-browser-storage-keys` ・`check-third-party-attribution` ・`check-enum-sync` ・`check-import-order` ・`check-ui-japanese-literals` ・`check-md-emphasis` ・`check-derived-docs` ・`check-doc-inventory` ・`check-migration-license` ・`check-go-test-count1` ・`check-actions-sha-pin` ・`check-public-snapshot` ・`check-followup-backlog` ・`check-change-number-sync` ・`app-build-supplychain-check --self-test`）。

**⇒ M58-01 は追補 1〜5 を含めて完了。設計卓の受理の手番へ渡せる状態**（開発者の確認 2026-11-17「これで大丈夫です」）。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（製造は採番しない。`DES-005` §5.6 ・§5.7 の原稿は設計伝達レポート §6 に書く＝設計卓が起票＋同時反映する）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告の確定と同じコミット）。設計伝達レポートは**作成済み**（`c94ed08`）。完了報告を入力に取る 3 本は、本報告と索引行を書いた後に回し直した（§7.3）。
