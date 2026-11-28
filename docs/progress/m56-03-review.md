# M56-03 レビュー報告書

> レビュー担当＝`tacpendium-reviewer`（fresh subagent。fork ではない）。対象 HEAD `fab3ae5`（着手基点 `5d11a26`）。本文はレビュー担当が最後のメッセージで返した全文を、呼び手（製造）が保存したもの（`tacpendium-reviewer` はファイルを書けない）。起動の前後で作業ツリーの指紋が一致した（`2547dfa7…`）。

## 総評
簡易登録の作りは指示書と Plan での開発者の決定（§9.4-1〜4）に沿っています。新規とコピーの形の分かれ目は `ComboEditor.tsx` の `isCompact` の 1 行だけで、両者を別々に見るテストと破壊確認 (1)(2) もそろっています。出さない欄は、専用画面の新規と POST 本文がまるごと一致するテストで固定されています。離脱ガードは `request` の判定を「どちらかの面が開いていて dirty」に広げた形で、全経路に効いています。
ただし次の 3 点は直す必要があります。
- 本サブで振る舞いを変えた部品のコメント・godoc が旧の記述のまま残っている（高）。
- 誤った定数名を指すコメントが新たに書かれている（高）。
- 保存の後の強調が、札を早く閉じると消えずに残る不具合がある（中）。

また、開発者の手動確認と設計伝達レポートはまだ揃っていません。完了承認の前に要ります。

## 設計準拠性レビュー結果
- ◎ 新規とコピーの形の分かれ（最重要ゲート 1）：`ComboEditor.tsx:92` の `isCompact = isInline && (mode === "edit" || mode === "new")` の 1 か所だけで分けています。コピーは全項目のままです。「新規は最小の形」と「コピーは全項目のまま」は別々のテストで見ており、破壊確認 (1)(2) が別々に赤になっています（`E-950`）。専用画面の golden は差 0 で、`testdata/` にも差分はありません。
- ◎ 出さない欄の値（ゲート 2）：
  - 新規では `inlineHiddenSource` が `undefined` です。そのため `keepInlineHiddenFields` は素通りし、フォームの既定値がそのまま送られます。新しい既定値は作っていません。
  - 完了報告 §3 に値の表があります。専用画面の新規と POST 本文が丸ごと一致することを確かめるテストと、破壊確認 (4) もあります。
  - セットプレイの同時登録は `ComboEditorRecipePanel` の `!compact` で隠しています。
- ○ 面は 1 つ・離脱ガード（ゲート 3）：
  - `useInlineComboEdit.request` は `(editingId != null || creatingRef.current) && dirtyRef.current` で判定します。絞り込み・並べ替え・対象キャラ（`CharacterSelector` → `changeFilters`）・ページ・削除・比較・［全部の項目で登録］（素の `navigate()`）は、すべてこの判定を通ります。
  - `openCreate` は、登録の面が既に開いていれば何もしません。入力は消えません。
  - 選択モードの出入りは確かめません。これは M56-02 と同じ仕様で、登録の面は開いたまま残ります。
- ◎ API・スキーマ・検証の規則・ストレージ・専用画面は不変（ゲート 4）：`git diff --stat 5d11a26 fab3ae5 -- internal/ migrations/ docs/design/ docs/handover/ go.mod go.sum web/package.json` は空でした。
- ○ 入口と置き場（§4.1）：
  - ボタンは［新規登録］の左隣にあり、選択モードの間は隠れます。
  - 面は表の先頭の全幅セル（スマホ幅ではカード一覧の先頭の `<li>`）に開きます。2 ページ目でも先頭、0 件でも空の案内の上に開きます。
  - 語は開発者が選んだ「＋ 簡易登録」で、推しの「＋ その場で登録」ではありません。完了報告 §1.1 に引用があります。
- ○ キャラ（§4.2・§9.4-1）：一覧の対象キャラに固定し、頭の行に名前を出すだけです。一覧には「全キャラ」の状態が無いので、その分岐は対象外としています。指示書の前提と実装がずれている点であり、Plan で開発者に添えて承認を得ています（報告 §1.1）。設計伝達レポートと CHANGE 原稿にこのことを書く必要があります（後述）。
- ◎ 仮登録・本登録（§4.3・§9.4-2）：
  - 既定は `initialIsDraft: true` です。初回描画の値なので、開いただけでは dirty になりません。
  - トグルは `showDraftToggle` で保存の行に出ます。
  - 検証の規則は変えていません。本登録の必須の表は報告 §2 にあります。
- △ 保存の後（§4.5・§9.4-4）：
  - 取り直しを待つ判定はフックの単体テストで固定されています（`E-959`）。
  - ページの外なら、番号つきの札を出します。
  - 強調の後始末に不具合があります（推奨修正・中-1）。
- △ ドキュメント・手動確認（§7.1-4・§7.4）：
  - 手動確認 (a)〜(f) は「開発者の手番・実施中」です。完了報告に未記載で、チェックリスト §6 では、無いままなら重大です。
  - 設計伝達レポート（§1 の as-built、§6 の CHANGE 原稿）は差分にありません。
  - `progress-log.md` の索引行は Phase D の予定とされています。
  - いずれも完了承認の前に要ります。

## 設計準拠性以外の指摘事項
1. 【失効した記述】`web/src/features/combo/components/ComboEditorSaveRow.tsx` の 28 行と 40 行目。`inline` の godoc が「本登録への昇格・仮登録のトグルを出さない」、部品の godoc が「その場の編集(`inline`)では昇格・トグルを出さず」のままです。本サブで、トグルは `inline` と別の `showDraftToggle` が決めるようになりました。簡易登録は `inline=true` のままトグルを出すので、この 2 か所は今の振る舞いと食い違っています。
2. 【失効した記述】`web/src/features/combo/components/ComboEditor.tsx` の 224〜228 行目（`isCompact` の分岐の注記）。
   - 「ほかの欄（…・仮登録）は出さず、保存の本文では開いたときの値を送る（keepInlineHiddenFields）」とあります。
   - この分岐は簡易登録でも通ります。しかし簡易登録では仮登録を出しますし、`keepInlineHiddenFields` は効きません（source が `undefined`）。
   - 同じ分岐の 229〜231 行目は、頭の行を「『コンボ #N を編集中』」とだけ書いています。新規では「簡易登録（キャラ名）」になります。
   - 191〜192 行目は、帯を出さない理由を「編集ではもともと変えられない」とだけ書いています。新規で出さない理由（§9.4-1 の決定）が書かれていません。
3. 【誤った参照】`web/src/features/combo/components/ComboTableRow.tsx`（`INLINE_HIGHLIGHT_CLASS` の godoc）。「時間（ComboListPage の HIGHLIGHT_MS）」とありますが、その名前の定数はありません。実体は `web/src/features/combo/hooks/useInlineComboEdit.ts` の `QUICK_CREATE_HIGHLIGHT_MS` です。後任がこの godoc を頼りに探すと見つかりません。
4. 【不具合】強調が残り続ける。`web/src/pages/ComboListPage.tsx` の 168〜178 行目です。
   - 強調の effect は `createdOnPageId` だけに依存しています。値が `null` に戻ると、cleanup で timer を止めます。ところが effect 本体は早く return するので、`setHighlightId(null)` が呼ばれません。
   - そのため 3 秒以内に次のどれかが起きると、強調はページに居る間ずっと残ります。
     - 札の × を押す（`dismissSaved`）
     - 一覧の状態の値が変わって `savedNotice` が消える
     - 別の行をその場で編集して保存する（`savedNotice` が pending に戻る）
   - 「強調は数秒で消える」のテストは、何も触らない場合しか見ていません。
5. 【テストの抜け】`web/src/features/combo/components/ComboEditor.inline.test.tsx` の 549 行付近。inline の新規で「ゴミ箱に同じものがある → 復元」を見ていたテストを、inline のコピーへ寄せています。新規は簡易の形になったのでテストの手順は合わなくなっていますが、その結果、本番になった簡易登録の「復元」の経路を見る単体テストが無くなりました。E2E も「新しく作る」の側しか通っていません。
   - 完了報告 §2 の 4 にも書かれていますが、残した抜けとしては書かれていません。
   - 「紐付けの一部失敗」はセットプレイを出さない簡易登録では起こらないので、寄せたのは妥当です。
6. 【記述の抜け】`web/src/features/combo/components/ComboEditorRecipePanel.tsx` の 37〜40 行目。`compact` の godoc は「技を足す盤をダイアログに出す」だけです。本サブで足した「セットプレイの登録を出さない」が書かれていません。
7. 【確認】E-963（読み上げ名）。5 言語とも、読み上げ名が見えている文言を含んでいます。
   - ja：「＋ 簡易登録」/「コンボを簡易登録」
   - en：「+ Quick add」/「Quick add a combo」
   - ko、zh-Hans、zh-Hant も同様です。
8. 【確認】段 (ii)。完了報告 §7.2・§7.3 に、コマンドごとの `EXIT=` と失敗件数が逐語で貼られています。
   - `tmp/m56-03/s2-*.txt` と照合して一致しました：Go `--- FAIL` 0、Vitest `332 passed` / `4849 passed`、E2E `639 passed`、常設の検査 22 本はすべて `EXIT=0`。
   - 段 (ii) を回したのは `49d23ab` です。`fab3ae5` は docs と png だけなので（`git show --stat`）、記録として有効です。
   - `tmp/stop-checks-result.md` の HEAD は `49d23ab` です。完了報告には貼られていません。
   - 基準値は `5d11a26` で、編集の前に取っています（`base-sha.txt`）。
9. 【確認】E-225。新規ファイル（spec、`ComboListPage.quick-register.test.tsx`、完了報告、撮影）はどれも deletions 0 です。既存ファイルの deletions は報告 §8 の説明（ロケールの `,`、inline のテストの 3 か所）と合っています。

## 推奨修正（優先度別）
- 高（M56完了前に修正必須）:
  - 高-1: `ComboEditorSaveRow.tsx` の `inline` の godoc（28 行）と部品の godoc（40 行）を、「トグルを出すかは `showDraftToggle` が決める（既定 `!inline`）。簡易登録は inline でも出す」に直す（指摘 1）。
  - 高-2: `ComboEditor.tsx` の 224〜231 行目と 191〜192 行目の注記を、新規（簡易登録）も通る分岐として書き直す（指摘 2）。仮登録は新規では出すこと、`keepInlineHiddenFields` は編集だけに効くこと、新規の頭の行の見出し、帯を出さない新規側の理由（§9.4-1）を書く。
  - 高-3: `ComboTableRow.tsx` の godoc の「ComboListPage の HIGHLIGHT_MS」を、「`useInlineComboEdit.ts` の `QUICK_CREATE_HIGHLIGHT_MS`」に直す（指摘 3）。
- 中（M57着手と並行可）:
  - 中-1: 強調が残る不具合を直す（指摘 4）。たとえば `createdOnPageId == null` のときも `setHighlightId(null)` を呼ぶ。あわせて「札の × を 3 秒以内に押すと強調も消える」テストを足す。
  - 中-2: 簡易登録（inline の新規・最小の形）で「ゴミ箱に同じもの → 復元」を見る単体テストを 1 本足す。足さないなら、残した抜けとして完了報告に書く（指摘 5）。
  - 中-3: `ComboEditorRecipePanel.tsx` の `compact` の godoc に「セットプレイの登録を出さない（M56-03）」を足す（指摘 6）。
  - 中-4（完了の条件）: 開発者の手動確認 (a)〜(f) の結果を完了報告 §9 に書く。設計伝達レポートを §7.4 のとおり作る（§1 に as-built、§6 に `DES-005` §5.4・§5.7 の CHANGE 原稿）。CHANGE 原稿には「一覧に『全キャラ』の状態は無く、指示書 §4.2 の全キャラ分岐は対象外とした」ことと、入口の語「＋ 簡易登録」を必ず入れる。`progress-log.md` に索引行を足す。
- 低（将来対応）:
  - 低-1: `comboEditorPayload.ts` の `INLINE_HIDDEN_PAYLOAD_KEYS` の godoc（「その場の編集に出さない欄」。`isDraft` を含む）に、「新規（簡易登録）では source が無く使われない。簡易登録は `isDraft` を出す」と 1 行足すと誤読されにくい。
  - 低-2: ［留まる］（keepOpen）で作った行がページの外に出た場合、面は閉じますが［続けて登録］は出ません（`continueOffer` を立てない）。通常の保存の後と揃えるか、意図した差なら注記を足す。

## 良かった点
- 撤退条件 2 の確かめとして、inline の新規・コピーに本番の呼び手が無いことと、形の分かれ目が 1 行であることを実査で示しています。そのうえで、分け方の 2 案を比べて選んでいます（報告 §3.1）。
- 仮登録の既定オンを「初回描画の値」として置いたので、開いただけで dirty にならず、離脱ガードの基準値と矛盾しません。3 案を比べた理由も書かれています。
- 登録の面の印を `combo-inline-create` にして編集の面と分け、既存の E2E と一覧のテストが数え違えるのを先回りで防いでいます。入口をボタンにして、［新規登録］のリンクを名前で引く既存の spec と取り違えないようにしています。
- 出さない欄の検査を、項目ごとの比較ではなく専用画面との POST 本文の丸ごと一致にしたため、後で欄が増えても漏れません。
- 破壊確認 4 本は、置き換えスクリプトで壊して逆の置き換えで戻し、戻した後の `git status --short` も貼っています。撮影は環境変数で明示したときだけです（`E-967`）。
- 段 (ii) の全数をファイルに落とし、`EXIT=` と件数を逐語で貼っています。基準値も編集の前に取っています。

## 制約事項
- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- テスト・ビルド・検査は回していません（呼び手の指示により、作業ツリーへ書き込む操作をしないため）。段 (ii) は、製造が回した `tmp/m56-03/` の出力（`s2-sha.txt`、`s2-exits.txt`、`s2-go.txt`、`s2-web.txt`、`s2-e2e.txt`、`s2-checks.txt`、`base-*.txt`）と完了報告を照合して判定しました。
- 回したのは読み取り系だけです：`git log`、`git status --porcelain`（空）、`git diff --stat`、`git diff`、`git show --stat`、`grep`、`cat`、`python3` でのロケールの JSON の読み取り。
- 不明: 撮影 4 枚の画像の中身（強調・札・幅の見え方）は開いておらず、見た目は判断していません。
- 不明: 開発者の手動確認の結果は、まだ完了報告に無いため判断できません。

## 取り込み結果（自動トリアージ）

製造（Claude Code）が `/implement_plan_full` Phase C で採否を決めた（2026-11-17）。**高 3 ／ 中 4 ／ 低 2 ＝ 全 9 件。採用 9 ／ 不採用 0。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 取り込みのコミット `32af8e2`。

| # | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 | 採用 | `ComboEditorSaveRow.tsx` の `inline` の godoc ・部品の godoc を「昇格は `inline` で出さない ／ トグルは `showDraftToggle`（既定 `!inline`）・簡易登録は出す」へ直した |
| 高-2 | 採用 | `ComboEditor.tsx` の帯の注記に簡易登録で出さない理由（§9.4-1 の決定）を、`isCompact` の分岐の注記に「編集では仮登録を出さず keepInlineHiddenFields は編集だけに効く ／ 簡易登録はトグルを出し、出さない欄は専用画面の新規の既定値 ・セットプレイの同時登録も出さない」・頭の行の簡易登録の形を足した |
| 高-3 | 採用 | `ComboTableRow.tsx` の godoc の定数名を `useInlineComboEdit.ts` の `QUICK_CREATE_HIGHLIGHT_MS` へ直した |
| 中-1 | 採用 | `ComboListPage.tsx` の強調の effect で、札が消えたら（`createdOnPageId == null`）強調も消すようにした。テスト「札の × を数秒より前に押すと、強調も消える」を足し、修正を外すと赤になることを確かめた（完了報告 §6 の (5)） |
| 中-2 | 採用 | `ComboEditor.inline.test.tsx` に「簡易登録の形でゴミ箱の同じものを復元」を足した（ゴミ箱の確かめは本登録だけに掛かるため、トグルを外して必須の 2 欄を入れる手順） |
| 中-3 | 採用 | `ComboEditorRecipePanel.tsx` の `compact` の godoc に「簡易登録でも true。セットプレイの同時登録を出さない」を足した |
| 中-4 | 採用 | 開発者の手動確認 (a)〜(f)＝すべて問題なし（2026-11-17・開発者の報告）を完了報告 §9 に書いた。設計伝達レポート（§1 の as-built ・§6 の CHANGE 原稿。全キャラの分岐が対象外であることと入口の語を含む）を作った。`progress-log.md` の索引行は Phase D で足す |
| 低-1 | 採用 | `comboEditorPayload.ts` の `INLINE_HIDDEN_PAYLOAD_KEYS` の godoc に「簡易登録では source が無く使われない ・簡易登録は isDraft を出す」を足した |
| 低-2 | 採用 | ［留まる］で作った行がページの外に出たときも［続けて登録］を出すように揃えた（`useInlineComboEdit.ts`）。フックのテストを足した |

**あわせて取り込んだ開発者の指示（レビュー指摘ではない・2026-11-17）**: ［全部の項目で登録］の語を **［詳細登録］** へ改めた（5 言語の `comboEditor.inline.openFullCreate` と、それを引く `createScopeNote` ・`createHiddenFieldErrorNote`。コード中の注記 ・テスト名も同じ語へ）。
