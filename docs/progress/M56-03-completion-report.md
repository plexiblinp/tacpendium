# M56-03 完了報告——コンボ一覧から、その場の編集と同じ形でコンボを簡易登録する

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M56-03-quick-register-in-combo-list.md` v1.0.0（引数 `M56-03` を 1 件に解決） |
| ブランチ | `claude/great-cray-5kjkjb`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `5d11a26`（`Merge pull request #499`） |
| コミット | 本体 ・単体テスト `c0cfe0a` ／ E2E `49d23ab` ／ 報告の草稿 ・撮影 `fab3ae5` ／ 取り込み ・［詳細登録］への改名 `32af8e2` ／ ほかは §11 |
| 作成 | 製造担当（Claude Code）/ 2026-11-17 |

---

## 1. 要約

- **入口**: コンボ一覧の上の操作の並び（［選択］・［新規登録］の並び）の、［新規登録］の左隣に **［＋ 簡易登録］**（ボタン。読み上げ名「コンボを簡易登録」）。PC もスマホ幅も同じ行（行は `flex-wrap` で折り返す。フッター中央の［新規］とは重ならない）。選択モードの間は［選択］・［新規登録］と同じく隠す。
- **面の置き場**: 押すと**表の先頭**（1 行目の上）に、その場の編集と同じ枠（全幅の 1 セル ・`<section aria-label="コンボの簡易登録">`）で登録の面を開く。スマホ幅（カード）では先頭の `<li>`。**2 ページ目以降でも先頭**（ページは移らない）。**一覧が 0 件でも開く**（空の案内の上）。
- **面の形**（§1.1 の決定 2 ・3）: その場の編集の最小の形（9 項目 ・2 段組 ・区分のプルダウン ・技を足す盤はダイアログ）。**inline の「新規」だけ**を最小の形にした（`ComboEditor.tsx` の `isCompact` の mode の判定 1 行）。**inline の「コピー」と専用画面の新規 ・編集 ・コピーは今のまま。**
- **キャラ**（§9.4-1 の決定）: 一覧の「対象キャラ」に固定。面の頭の行に「簡易登録（リュウ）」と出すだけで、選ぶ欄は出さない。**一覧には「全キャラ」の状態が無い**（§2 の 2）ので、指示書 §4.2 の「全キャラ」の分岐は対象外。
- **仮登録 ・本登録**（§9.4-2 の決定）: 保存の行に専用画面と同じ仮登録のトグル（**既定オン**）。外して保存すると本登録。必須（ダメージ ・有利フレーム）が欠けていれば今の検証のまま止まり、面の下の誤りの一覧に出る。**検証の規則は変えていない。** 本登録への昇格の口は出さない。
- **出さない欄**（§4.4）: 専用画面の新規で何も触らずに保存したときと同じ値で送る（新しい既定値を作っていない。§3.3 の表 ・テストで本文の一致を見る）。起き攻め（セットプレイの同時登録）は出さない。
- **保存の後**（§1.1 の決定 4 ・§9.4-4 の決定）: 面を閉じる → 一覧を取り直す → 取り直しが済んでから新しい行に札「保存しました」・行の口へフォーカス ・**約 3 秒の背景の強調**（推測＝見た目と時間）→ 面のあった場所に［続けて登録］（押すと同じキャラで新しい面）。**新しい行がいまのページの外なら、ページは移らず一覧の上に札「保存しました（#N。いまの並びでは別のページにあります）」**。
- **面は 1 つ**（#9）: 行の編集の面と登録の面のどちらか 1 つ。直しかけのまま、もう一方を開く ・絞り込み ・並べ替え ・対象キャラ ・ページ ・削除 ・比較 ・［詳細登録］へ移ると、今の「とどまる ／ 破棄して移る」を確かめる（§3 の離脱ガードの表）。
- **API ・スキーマ ・マイグレ ・Go ・検証の規則 ・ブラウザストレージのキー ・依存 ・専用画面 ・inline のコピー ・マイコンボ ・影響コンボは変えていない。** 常設の golden は期待値を 1 行も更新していない（§5）。

## 1.1 Plan の承認（開発者の回答の引用）

Plan の段の AskUserQuestion への開発者の回答（2026-11-17。最初の問いへの回答は「日本語で教えてください」で、日本語で問い直した回答が次）:

- §9.4-1（面の中でキャラを変えられるか）＝「**一覧のキャラに固定（推奨）**」。問いには「一覧の『対象キャラ』に『全キャラ』の状態が無い（いつも 1 キャラ）⇒ 指示書の全キャラの分岐 ・その E2E ・手動確認 (d) は書かれたとおりには起こりえない」を添えた。
- §9.4-2（本登録の選び方）＝「**仮登録のトグル・既定オン（推奨）**」。問いには「サーバが本登録で求めるのはキャラ ・ダメージ ・有利フレーム ・レシピ 1 手以上だけ＝9 項目＋キャラで入れられる。撤退条件 1 に当たらない」を添えた。
- §9.4-3（入口の語）＝「**＋ 簡易登録**」（推しの「＋ その場で登録」ではない方。読み上げ名は「コンボを簡易登録」とした）。
- §9.4-4（新しい行がページの外のとき）＝「**ページは移らず札（推奨）**」。
- 計画（ExitPlanMode）はそのまま承認された。

## 2. §3.3 着手前の確認の結果

| # | 結果 |
|---|---|
| 1 | **inline の新規 ・コピーの描かれ方**: 本番の呼び手は無かった（テストだけ＝`ComboEditor.inline.test.tsx`）。形は `ComboEditor.tsx` の `const isCompact = isInline && mode === "edit"` の 1 か所で決まる。⇒ `mode === "edit" \|\| mode === "new"` にすれば、コピーは全項目のまま残る（新規とコピーを別々に見るテストを置いた＝§4）。**撤退条件 2 に当たらない** |
| 2 | **キャラの既定**: 一覧の「対象キャラ」（`useResolvedCharacterId`）は**いつも 1 キャラを返す**（URL → セッション → 設定 → 既知の一覧の順。`ComboListPage.tsx` の注記「キャラ未選択という状態はこの画面に存在しない」）。⇒ 「全キャラ」の分岐は起こりえない。面のキャラは一覧の対象キャラを `initialCharacterId` で渡す（段 1 なので後から採り直されない）。置き場は頭の行（§9.4-1 の決定） |
| 3 | **本登録の必須**（下の表）。**撤退条件 1 に当たらない** |
| 4 | **既存のテストの前提**: 常設の golden（`ComboEditor.golden.test.tsx`）は専用画面（exit 省略）だけを描き、inline の形を凍結していない。inline の新規を全項目の形で描く単体テスト 3 か所（紐付けの一部失敗 ・ゴミ箱の復元 ・同じ画面に 2 つ描く）は、全項目の形のまま残る inline のコピーへ寄せた。E2E では［新規登録］のリンクを名前で引く spec（`character-default` ・`m24-01-character-and-list` ・`m45-02-production-static-serving`）がある ⇒ 入口は**ボタン**にし、語に「新規登録」を含めない。`tbody tr` を数える spec（`m56-04` ・`m50-02` ・`m24-03`）は面を開かない限り影響しない。`combo-inline-editor` を数える spec（`m56-02` ・`m56-05`）とは印を分けた（登録の面は `combo-inline-create`）。幅の検査は `m44-02-list-display` ・`m48-07-small-screen-fixes` |
| 5 | **離脱ガードの経路**（下の表） |
| 6 | **段 (ii) の基準値**は、承認の後、編集を始める前に取った（§7.0。`5d11a26`） |

**本登録の必須**（`internal/service/validation/combo.go` の `ValidateComboForCreate` ・`requiredPublishedFields` ／ `DES-006` の VAL-C01 ・C09 ・C15 ・C02）:

| 本登録の要件 | JSON | 9 項目＋キャラで届くか |
|---|---|---|
| キャラが在る（C01・仮登録でも） | `characterId` | ○（一覧の対象キャラ） |
| レシピ 1 手以上（C09・仮登録でも） | `steps` | ○（レシピ） |
| ダメージ（C15） | `damage` | ○ |
| 有利フレーム（C15） | `knockdownAdvantage` | ○ |
| 重複なし（C02・本登録だけ） | 鍵＝キャラ ・始動技 ・始動位置 ・相手の状態 ・ヒット種別 ・相手の大きさ ・持続当て ・レシピ | 一部（相手の状態 ・大きさ ・持続当ては出さない）。当たったら今の誤りの一覧に出る（出さない欄の誤りには「ここでは直せません」と［詳細登録］への誘い） |

**離脱ガードの経路**（面を開いた状態で起きる画面の中の遷移の全数。`E-960`）:

| 経路 | 仕組み | 登録の面で直しかけのとき | テスト |
|---|---|---|---|
| 別の行の［直す］・行を閉じる | `toggleRow` → `request` | 確かめる | 一覧 ・フック |
| フォームのキャンセル | `cancelEditor` → `request` | 確かめる | 一覧 |
| ［＋ 簡易登録］（編集の面が直しかけ） | `openCreate` → `request` | 確かめる | 一覧 ・フック ・E2E |
| 絞り込み ・解除 ・並べ替え | `changeFilters` ・`changeClearFilters` → `request` | 確かめる | 一覧 |
| 対象キャラ | `changeFilters({characterId})` → `request` | 確かめる（未編集なら面を閉じる） | 一覧 |
| ページ ・1 ページの件数 | `changePage` ・`changePageSize` → `request` | 確かめる（未編集なら面を閉じる） | 一覧 |
| 削除 ・比較 ・セットプレイのツリー（ボタンの `navigate()`） | `request` | 確かめる（M56-02 と同じ経路） | M56-02 の表 |
| ［詳細登録］（素の `navigate()`） | `requestListChange(() => navigate(newComboHref))` | 確かめる | 一覧 |
| 行のリンク ・［新規登録］・ヘッダ ・フッタ（`<Link>`） | 全体の `NavigationGuardProvider`（フォームの `useUnsavedChangesGuard`） | 確かめる（全体のダイアログ） | 一覧（［新規登録］） |
| ブラウザの戻る ・再読込 | 番人 ・`beforeunload` | 確かめる（M56-02 と同じ） | M56-02 |
| 選択モードの出入り | 確かめない（M56-02 の仕様） | 確かめない | — |

## 3. 実装（as-built）

| ファイル | 変更 |
|---|---|
| `web/src/features/combo/components/ComboEditor.tsx` | `isCompact` に `mode === "new"` を足し、`isQuickCreate`（＝compact の新規）で頭の行の見出し（「簡易登録（キャラ名）」。キャラ一覧の取得中は「簡易登録」）・範囲の注記 ・［詳細登録］の語 ・出さない欄の誤りの注記の語を分けた。仮登録の初期値（`initialIsDraft: true`）を渡す。保存の行に仮登録のトグルを出す（`showDraftToggle`） |
| `.../hooks/useComboEditorFormState.ts` | `initialIsDraft`（新規のときだけ `isDraft` の初期値を上書き）。初回描画の値なので離脱ガードの基準値にも入る（開いただけでは dirty にならない） |
| `.../components/ComboEditorSaveRow.tsx` | `showDraftToggle`（既定＝`!inline`＝今のまま） |
| `.../components/ComboEditorRecipePanel.tsx` | `compact` のときセットプレイの同時登録を出さない |
| `.../hooks/useInlineComboEdit.ts` | 登録の面（`creating`）・［続けて登録］（`continueOffer`）・`openCreate`。`request` の判定を「どちらかの面が開いていて dirty」へ。保存の後は行の編集と同じ取り直しの判定（`created` の印つき）。［留まる］（keepOpen）なら作った行を編集の面で開き直す（登録の面のまま 2 回目を保存すると 2 件目になるため）。`QUICK_CREATE_HIGHLIGHT_MS`（3000） |
| `.../components/ComboTable.tsx` | `inlineEdit.top`（表の先頭の全幅の 1 セル ／ カードの先頭の `<li>` ／ 0 件なら空の案内の上）・`highlightId` |
| `.../components/ComboTableRow.tsx` ・`ComboCard.tsx` | `RowInlineEdit.highlight`（`data-inline-highlight` と背景色） |
| `web/src/pages/ComboListPage.tsx` | 入口のボタン ・登録の面（`ComboEditor mode="new"`）・［続けて登録］・強調の時計 ・ページの外の札の文 |
| `web/src/locales/*.json` | 5 言語に 11 キー（`comboList.quickCreate.*` 5 ・`comboEditor.inline.*` 5 ＋ 見出しの名前なし 1）。中国語 2 ・韓国語は `scripts/locale-merge.mjs` で入れた |

**出さない欄の値**（§4.4。専用画面の新規で何も触らずに保存したときと同じ。テスト＝簡易登録と専用画面の新規〔仮登録のトグルを入れ、同じ 1 手を足して保存〕の POST の本文が**まるごと一致**する）:

| 欄 | 送る値 |
|---|---|
| `opponentStance` | `"any"` |
| `opponentSize` ・`carryDistanceMass` ・`driveDamage` | `null` |
| `starterMeaty` ・`okiVerified` | `false` |
| `saGaugeConsumed` ・`driveGaugeConsumed` | `0` |
| `link` ・`videoPath` ・`imagePath` | `null` |
| `okiOptions` ・`tagIds` | `[]` |
| `setups`（セットプレイの同時登録） | 送らない（専用画面で触らないときと同じ） |
| `situation` | 見える欄（キャラ固有状態）から組む。触らなければ専用画面と同じ |
| `isDraft`（見える欄） | 既定 `true`（§9.4-2 の決定）。トグルで `false` |

### 3.1 設計判断（複数案と選定理由）

- **新規とコピーの形の分け方**: (a) `isCompact` の mode の判定に `"new"` を足す ／ (b) 出口に `shape: "compact"` の印を足して呼び手が選ぶ。⇒ **(a)**。本番の呼び手が一覧の 1 か所だけで、指示書の決定 3 が「新規だけ簡易の形」と mode で決めている。(b) は形の選び方が 2 通りに増える。
- **仮登録の既定オンの置き場**: (a) フォームの state の初期値で上書きする（`useComboEditorFormState`）／ (b) `initialBasic` に引数を足す ／ (c) 開いた後に `setBasic`。⇒ **(a)**。初回描画の値が離脱ガードの基準値になる（(c) だと開いただけで dirty になる）。`initialBasic` は 4 か所から呼ばれ、(b) は呼び手に意味の無い引数を増やす。
- **登録の面の印**: 行の編集の面（`combo-inline-editor`）と同じにすると、それを数える `m56-02` ・`m56-05` の E2E と一覧のテストが数え違える ⇒ **別の印 `combo-inline-create`**。
- **キャラ名の取り方**: `useCharacterName` を使うと、`useCharacters` を差し替える既存の 3 テストファイル（`ComboEditor.test.tsx` ほか 162 本）が「差し替えに無い」で落ちた ⇒ ComboEditor が既に引いているキャラ一覧から、同じ名前の規則（`characterDisplayName`）で引く形にした（テストの差し替えは触っていない）。
- **［詳細登録］**: 簡易登録の頭の行のボタンは、直しかけなら一覧の確かめを通して専用の新規登録画面（`/combos/new?character=…`）へ移る。**入力は持ち越さない**（持ち越す仕組みは無い。破棄の確かめが出る）。語は当初「全部の項目で登録」（推測）とし、**開発者の手動確認の後の指示（2026-11-17）で［詳細登録］へ改めた**（`32af8e2`）。**入力を引き継ぎたいという開発者の要望は設計伝達レポート §4-1 へ書いた。**
- **保存の後の強調**: 札 ・フォーカスは `M56-02` の仕組みのまま。足したのは行の背景色（`bg-success-subtle`）を約 3 秒（推測＝指示書 §9.2）。札は × を押すまで残る（今のまま）。

## 4. テスト

| 対象 | ファイル | 見ること |
|---|---|---|
| フック | `useInlineComboEdit.test.ts`（+8） | 登録の面の保存でも届いた時点で取り直し、取り直しが済んでから札（`E-959`）／ ページの外 ／ 取り直しの失敗 ／ ［留まる］で作った行を編集の面で開き直す ／ 面は 1 つ ／ 直しかけの確かめ（両方向）／ 一覧の状態の値が変わったら消す |
| エディタ | `ComboEditor.inline.test.tsx`（+8 ・既存 3 か所をコピーへ寄せた） | **新規＝最小の形**（2 段組 ・タブなし ・キャラの欄なし ・仮登録のトグル既定オン ・セットプレイの登録なし）／ **コピー＝全項目のまま** ／ 編集＝今の最小の形 ／ 開いただけでは dirty にならない ／ 既定で仮登録の POST ／ トグルを外すと本登録（必須が欠ければ止まる）／ **出さない欄の本文が専用画面と一致** ／ キャラ一覧の取得中（`E-953`） |
| 一覧 | `ComboListPage.quick-register.test.tsx`（新規 18） | 入口（ボタン ・読み上げ名 ・選択モードで隠す）／ 先頭に開く ／ 2 ページ目でも先頭 ／ 0 件でも開く ／ 面は 1 つ ／ 離脱ガードの経路 7 本（`it.each`）＋ 画面の外へのリンク ／ 保存の後（取り直し ・札 ・フォーカス ・強調 ・［続けて登録］）／ 強調は数秒で消える ／ ページの外の番号つきの札 |
| E2E | `web/e2e/m56-03-quick-register.spec.ts`（新規。幅 1280 ・390 × 2） | 入口 → 先頭に開く → 幅の検査（PC は表が枠に収まる ・スマホは横にはみ出さない）→ 技を足す（ダイアログ）→ 保存 → 札 ・フォーカス → 仮登録で作られた → ［続けて登録］→ ダメージ ・有利を入れトグルを外して本登録 ／ 登録の面 ⇄ 編集の面の確かめ（両方向）。撮影は `M5603_SHOTS=1` のときだけ（`E-967`） |

- **「全キャラのときの選択」の E2E は置いていない**（§9.4-1 の決定と §2 の 2＝その状態が無い）。
- E2E は、同じ走行の中で前の幅が消したコンボ（ゴミ箱）と同じ内容を保存すると「ゴミ箱に同じものがあります」が出るため、出たら［新しく作る］で進む（アプリの今の動き。spec の `save()`）。

## 5. 常設の golden（`SUPP-001` の常設の golden の節）

`ComboEditor.golden.test.tsx`（専用画面だけを描く）は期待値を 1 行も更新していない。段 (ii) の Vitest の全数で緑（§7.2）。`git diff --stat 5d11a26 -- web/src/features/combo/components/testdata/` は空。

## 6. 破壊確認（§4.6）

一時的に壊して当該テストを回し、戻した（`tmp/m56-03/break.py`。手で戻さず逆の置き換えで戻した）。★(1)〜(4) の出力は `49d23ab` の時点の逐語であり、テスト名の「［全部の項目で登録］」はその後 ［詳細登録］へ改めた（`32af8e2`）。

**(1) inline の新規を全項目へ戻す**（`isCompact = isInline && mode === "edit"`）→ 「新規は最小の形」ほか 6 本が赤:

```
     × 新規は最小の形: 2 段組 ・タブなし ・頭の行にキャラ名 ・仮登録のトグル(既定オン)。キャラの欄 ・出さない欄 ・セットプレイの登録は無い 422ms
     × 開いただけでは保存していない変更にならない(仮登録の既定オンは利用者の入力ではない) 186ms
     × 既定のまま保存すると仮登録で作る(POST ・isDraft=true)。onSaved に新しい id を渡し、画面を移らない 173ms
     × トグルを外して保存すると本登録(isDraft=false)。必須(ダメージ ・有利フレーム)が欠けていれば今の検証のまま止まり、誤りを出す 159ms
     × 出さない欄は、専用画面の新規で何も触らずに保存したときと同じ値で送る 914ms
     × キャラ一覧の取得中: 頭の行は名前なしで出し、届いたらキャラ名を出す(E-953) 150ms
      Tests  6 failed | 2 passed | 40 skipped (48)
```

**(2) inline のコピーを簡易の形にする**（`... || mode === "copy"`）→ 「コピーは全項目のまま」が赤（新規とコピーを別々に見ている＝`E-950`）:

```
     × コピーは全項目のまま: タブ ・キャラの欄 ・セットプレイの登録 ・出さない欄がある(2 段組 ・頭の行は無い) 160ms
      Tests  1 failed | 7 passed | 40 skipped (48)
```

**(3) 登録の面を開いたまま別の行の口を押したときの確かめを外す**（`request` の判定を `editingId != null && dirtyRef.current` へ戻す）→ フック 1 本 ・一覧 7 本が赤:

```
     × 直しかけの登録の面から行を開く ・絞り込みを変える操作は確かめる 9ms
     × 直しかけの登録の面で別の行の［直す］を押すと確かめ、［破棄して移る］で移る(番人を取り残さない) 2381ms
     × 直しかけの登録の面でフォームのキャンセルを押すと確かめ、［破棄して移る］で移る(番人を取り残さない) 2033ms
     × 直しかけの登録の面でページ(次へ)を押すと確かめ、［破棄して移る］で移る(番人を取り残さない) 1597ms
     × 直しかけの登録の面で並べ替えを押すと確かめ、［破棄して移る］で移る(番人を取り残さない) 2250ms
     × 直しかけの登録の面で絞り込み(持続当て)を押すと確かめ、［破棄して移る］で移る(番人を取り残さない) 2236ms
     × 直しかけの登録の面で対象キャラを押すと確かめ、［破棄して移る］で移る(番人を取り残さない) 2313ms
     × 直しかけの登録の面で［全部の項目で登録］(素の navigate)を押すと確かめ、［破棄して移る］で移る(番人を取り残さない) 1884ms
      Tests  8 failed | 21 passed (29)
```

**(4) 出さない欄の 1 つを別の値で送る**（簡易登録の初期値に `starterMeaty: true`）→ 本文の一致を見るテストが赤:

```
     × 出さない欄は、専用画面の新規で何も触らずに保存したときと同じ値で送る 1542ms
      Tests  1 failed | 7 passed | 40 skipped (48)
```

戻した後の `git status --short`（出力なし＝作業ツリーはコミットどおり）:

```
```

## 7. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec を足す）

### 7.0 基準値（編集の前・`5d11a26`）

```
GO EXIT=0
WEB EXIT=0
E2E EXIT=0
```

- Go（`make test-go-debug`）: `--- FAIL` 0 件。
- Vitest（`make test-web`）: `Test Files  331 passed (331)` ／ `Tests  4815 passed (4815)`。
- E2E（`make e2e`）: `635 passed (12.2m)`。
- 常設の検査（リリース系 5 本を除く 22 本）: すべて `EXIT=0`。

### 7.1 段 (i)（触った画面の spec ・幅の検査）

- `make test-web-related F=…`（触ったソース 9 本）: `Test Files  17 passed (17)` ／ `Tests  446 passed (446)`（EXIT=0）。
- `cd web && pnpm typecheck:e2e`: EXIT=0。
- `make e2e-only P="m56-03"`: `4 passed`（EXIT=0）。
- `bash scripts/e2e-specs-for-route.sh /combos` の 41 spec ＋ `m45-02-production-static-serving.spec.ts`（［新規登録］のリンクを名前で引く ・§2 の 4）: `266 passed (5.7m)`（EXIT=0。`✘` 0 件）。幅の検査（`m44-02-list-display` ・`m48-07-small-screen-fixes`）を含む。
- `check-import-order.sh` ・`check-ui-japanese-literals.sh` ・`check-browser-storage-keys.sh` ・`check-enum-sync.sh` ・`check-code-doc-refs.sh`: すべて EXIT=0。

### 7.2 段 (ii) の全数（`49d23ab`）

```bash
make test-go-debug > tmp/m56-03/s2-go.txt 2>&1; echo "GO EXIT=$?"
make test-web > tmp/m56-03/s2-web.txt 2>&1; echo "WEB EXIT=$?"
make e2e > tmp/m56-03/s2-e2e.txt 2>&1; echo "E2E EXIT=$?"
```

```
GO EXIT=0
WEB EXIT=0
E2E EXIT=0
```

- Go: `grep -c "^--- FAIL" tmp/m56-03/s2-go.txt` → `0`。
- Vitest: `Test Files  332 passed (332)` ／ `Tests  4849 passed (4849)`（基準値から +1 ファイル ・+34 本＝フック 8 ・エディタ 8 ・一覧 18）。
- E2E: `639 passed (12.7m)`（基準値から +4＝本 spec）。`grep -cE "^\s+✘"` → `0`。

### 7.3 常設の検査（コマンドごと。1 本目は `check-artifact-integrity.sh`。リリース系 5 本を除く 22 本）

`tmp/m56-03/run-checks.sh`（各検査を `bash scripts/check-<名>.sh > … 2>&1; echo "… EXIT=$?"` の形で順に回す）:

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

★完了報告 ・索引行を書いた後に、完了報告を入力に取る検査を回し直す（§10.2）。

## 8. 変更統計

`git diff --stat 5d11a26 49d23ab`:

```
 web/e2e/m56-03-quick-register.spec.ts              | 184 +++++++++
 web/src/features/combo/components/ComboCard.tsx    |   5 +-
 .../combo/components/ComboEditor.inline.test.tsx   | 229 ++++++++++-
 web/src/features/combo/components/ComboEditor.tsx  |  43 +-
 .../combo/components/ComboEditorRecipePanel.tsx    |   3 +-
 .../combo/components/ComboEditorSaveRow.tsx        |   7 +-
 web/src/features/combo/components/ComboTable.tsx   |  40 +-
 .../features/combo/components/ComboTableRow.tsx    |  14 +-
 .../combo/hooks/useComboEditorFormState.ts         |  13 +-
 .../combo/hooks/useInlineComboEdit.test.ts         | 111 +++++
 web/src/features/combo/hooks/useInlineComboEdit.ts |  66 ++-
 web/src/locales/en.json                            |  14 +-
 web/src/locales/ja.json                            |  14 +-
 web/src/locales/ko.json                            |  14 +-
 web/src/locales/zh-Hans.json                       |  14 +-
 web/src/locales/zh-Hant.json                       |  14 +-
 .../pages/ComboListPage.quick-register.test.tsx    | 446 +++++++++++++++++++++
 web/src/pages/ComboListPage.tsx                    |  76 +++-
 18 files changed, 1272 insertions(+), 35 deletions(-)
```

- **新規のつもりのファイル**（`m56-03-quick-register.spec.ts` ・`ComboListPage.quick-register.test.tsx`）は `+` だけ（deletions 0）。作る前に同名が無いことを `ls` で確かめた（`E-225`）。
- ロケールの `-1` は、`inlineEdit` の閉じ括弧の行に `,` が付いた 1 行（既存のキーは消していない）。`ComboEditor.inline.test.tsx` の deletions は、§2 の 4 で inline のコピーへ寄せた 3 か所の書き換え。
- `internal/` ・`migrations/` ・`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/package.json` は差分なし。

## 9. 撮影 ・開発者の手動確認（§7.1-4）

**撮影**（`docs/progress/M56-03-shots/`。E2E の使い捨てスタック ・Chromium。本 spec を `M5603_SHOTS=1 make e2e-only P="m56-03"` で回したときだけ撮る＝`E-967`）:

- `open-1280.png` ・`open-390.png`＝［＋ 簡易登録］を押した直後（表の先頭 ／ カードの先頭に登録の面）。
- `saved-1280.png` ・`saved-390.png`＝保存の後（新しい行の札 ・強調 ・先頭の［続けて登録］）。

**開発者の手動確認**（2026-11-17 に手順を渡し、開発者が `claude/great-cray-5kjkjb`〔`49d23ab`〕を手元で動かして確かめた）。**開発者の報告＝「a～f 問題なし」**:

| # | 確認 | 結果 |
|---|---|---|
| (a) | ［＋ 簡易登録］から 1 本を仮登録できる | 問題なし |
| (b) | ダメージ ・有利を入れて本登録にできる | 問題なし |
| (c) | ［続けて登録］で続けて入れられる | 問題なし |
| (d) | （§9.4-1 の決定で読み替え）面が一覧の対象キャラで始まり、対象キャラを変えると確かめを通る | 問題なし |
| (e) | 編集の面と登録の面を行き来すると確かめが出る | 問題なし |
| (f) | スマホ幅で使える | 問題なし |

- あわせて開発者の指示（2026-11-17）: (1) ［全部の項目で登録］を **［詳細登録］** へ改める（`32af8e2` で 5 言語 ・注記の文を改めた。§10）／ (2) 簡易登録で途中まで入力した後に［詳細登録］を押したら内容を引き継ぎたい ⇒ **設計伝達レポート §4-1 に残課題として書いた**（本サブでは作っていない）。
- ［詳細登録］への改名は手動確認の後の変更である（語 ・注記の文だけ。振る舞いは不変）。

## 10. レビュー ・取り込み

- レビュー報告 `docs/progress/m56-03-review.md`（`tacpendium-reviewer` で起動。fresh subagent ・fork ではない）。起動の前後で作業ツリーの指紋が一致（`2547dfa7…`）。報告書は呼び手が保存した。
- **高 3 ／ 中 4 ／ 低 2 ＝ 全 9 件。採用 9 ／ 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 採否と理由はレビュー報告の末尾「取り込み結果（自動トリアージ）」。
- 取り込み（`32af8e2`）:
  - 高-1〜3 ・中-3 ・低-1: 失効 ・誤った注記を直した（仮登録のトグルは `showDraftToggle`、簡易登録が通る分岐の注記、定数名、`compact` の意味、`INLINE_HIDDEN_PAYLOAD_KEYS`）。
  - 中-1: 札を早く閉じると強調が残る不具合を直し、テストを足した。**破壊確認 (5)**＝修正を外すと赤:

```
     × 札の × を数秒より前に押すと、強調も消える(レビュー 中-1) 817ms
      Tests  1 failed | 18 skipped (19)
```

  - 中-2: 簡易登録の形で「ゴミ箱の同じものを復元」のテストを足した（ゴミ箱の確かめは本登録だけに掛かるため、トグルを外して必須を入れる手順）。
  - 中-4: 手動確認の結果（§9）・設計伝達レポート（§11）・索引行（Phase D）。
  - 低-2: ［留まる］で作った行がページの外なら［続けて登録］も出す。
  - 開発者の指示: ［全部の項目で登録］→［詳細登録］（5 言語）。
- 取り込みの後の段 (i): `make test-web-related`（触ったソース 7 本）＝`Test Files  17 passed (17)` ／ `Tests  449 passed (449)`（EXIT=0）。`tsc --noEmit` EXIT=0。`check-import-order.sh` ・`check-ui-japanese-literals.sh` ・`check-browser-storage-keys.sh` ・`check-enum-sync.sh` ・`check-code-doc-refs.sh` すべて EXIT=0。

### 10.1 取り込みの後の段 (ii)（`32af8e2`）

取り込みでソースを変えたため、段 (ii) の記録を取り込みの後のものに差し替える（`rules-work-map` §1.2 の取り込みの行）。

```bash
make test-go-debug > tmp/m56-03/s3-go.txt 2>&1; echo "GO EXIT=$?"
make test-web > tmp/m56-03/s3-web.txt 2>&1; echo "WEB EXIT=$?"
make e2e > tmp/m56-03/s3-e2e.txt 2>&1; echo "E2E EXIT=$?"
```

```
GO EXIT=0
WEB EXIT=0
E2E EXIT=0
```

- Go: `grep -c "^--- FAIL" tmp/m56-03/s3-go.txt` → `0`。
- Vitest: `Test Files  332 passed (332)` ／ `Tests  4852 passed (4852)`（§7.2 から +3＝取り込みで足したテスト 3 本）。
- E2E: `639 passed (12.9m)`。`grep -cE "^\s+✘"` → `0`。
- 常設の検査は §10.2（完了報告 ・索引行を書いた後に回す）。

### 10.2 完了報告 ・索引行を書いた後の常設の検査

`progress-log.md` の索引行 ・本報告 §10.1 を書いた後に、常設の検査 22 本を回し直した（`tmp/m56-03/run-checks.sh`）:

```
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-enum-sync.sh EXIT=0
check-followup-backlog.sh EXIT=0
check-go-test-count1.sh EXIT=0
check-import-order.sh EXIT=0
check-instruction-format.sh EXIT=0
check-md-emphasis.sh EXIT=0
check-migration-license.sh EXIT=0
check-playbook-index.sh EXIT=0
check-progress-log-index.sh EXIT=0
check-public-snapshot.sh EXIT=0
check-stop-discipline.sh EXIT=0
check-third-party-attribution.sh EXIT=0
check-ui-japanese-literals.sh EXIT=0
```

この手番で新規に作った報告書（ファイル引数モード）:

```
check-md-emphasis.sh docs/progress/M56-03-completion-report.md EXIT=0
check-md-emphasis.sh docs/progress/m56-03-review.md EXIT=0
check-md-emphasis.sh docs/handover/design-reports/20261117-m56-03-design-exceptions.md EXIT=0
```

★本節と §11 ・「■ 併せて更新が要るもの」を書き足した後に、完了報告を入力に取る 3 本（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）と本報告の `check-md-emphasis.sh` をもう一度回した（結果は最終のコミットの直前に確かめ、コミットメッセージにも書いた）。

## 11. 記録

- `docs/progress/progress-log.md` の末尾へ索引行を足した（本報告の確定と同じコミット）。
- 設計伝達レポート `docs/handover/design-reports/20261117-m56-03-design-exceptions.md`（`62ce665`）。§2 は 1 件（全キャラの分岐は作っていない・Plan で開発者承認済み）、§4 に開発者の要望（簡易登録の入力を［詳細登録］へ引き継ぐ）と閉じてよい followup 1 件、§6 に `DES-005` §5.4 ・§5.7 の CHANGE のたたき台。
- コミット: 本体 `c0cfe0a` ／ E2E `49d23ab` ／ 報告の草稿 ・撮影 `fab3ae5` ／ 取り込み ・［詳細登録］への改名 `32af8e2` ／ 取り込み結果 ・手動確認 ・設計伝達レポート `62ce665` ／ 本報告の確定と索引行（その次のコミット）。どれも `claude/great-cray-5kjkjb` のリモートへ反映する（PR は開発者が作る）。
- 停止規律に当たる未解消の項目: なし（レビュー 9 件をすべて取り込み、再レビューの往復は 0 回）。

## ■ 併せて更新が要るもの

- CHANGE 番号の消費: **なし**（製造は採番しない。`DES-005` §5.4 ・§5.7 の原稿は設計伝達レポート §6 に書く＝設計卓が起票＋同時反映する）。
- マイグレ連番の消費: **なし**。
- 版を上げた文書: **なし**。
- `docs-map.md`: 再生成しない（`D-979`）。
- `web/CLAUDE.md` §1 の台帳: **変更なし**（新しいキーは無い）。
- 実施の状態: `docs/progress/progress-log.md` の末尾へ索引行を**追記済み**（本報告の確定と同じコミット）。設計伝達レポートは**作成済み**（`62ce665`）。完了報告を入力に取る検査は、本報告と索引行を書いた後に回し直した（§10.2）。
