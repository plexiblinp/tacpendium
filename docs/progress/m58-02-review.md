# M58-02 レビュー報告書

> 起動: `subagent_type: "tacpendium-reviewer"`（読み取り専用の定義）。対象 HEAD `a4f3397`。作業ツリーの指紋は起動の前後で一致（`a8effa8a…`）。本文はレビュアーが返した全文を呼び手が保存したもの。

## 総評
最重要ゲート 4 点はすべて満たしている: (1) その場の編集の形は不変、(2) コンボの画面とセットプレイの編集画面を別々に見るテストがある、(3) 盤の並びは不変で、幅 1024 のボタンは 44px 以上、(4) API・スキーマ・保存の本文は不変。共有部品 `RecipeSplitLayout` 1 つで 2 つの画面を切り替え、`"dialog"` の経路には包む要素すら足していない。この作りは「その場の編集を変えない」を構造で保証しており、評価できる。破壊確認は 4 つに追加の 1 つを加えた計 5 つ、段 (ii) は EXIT と件数つきでそろっている。
指摘は 3 件ある。
- 失効したコメントが 2 か所残っている（高）。`StepRow.tsx` に「sm 以上は 1 行のまま」とあるが、`stackAtLg` の導入で事実と食い違った。
- セットプレイの編集画面を開くと、右の段が末尾へ送られる経路がある（中）。部品のコメントとテストが約束する「開いたときは先頭から見せる」に反する。
- E2E のコメントの閾値の記述が誤っている（中）。
開発者の手動確認 (a)〜(f) は未実施で、製造の手番ではない。M58 を閉じる前に開発者の確認が要る。

## 設計準拠性レビュー結果
- §3.3-1〜5 の着手前確認（描く面の全数・左右の表・盤の数・名指しした spec・基準値）: ◎。描く面 4 つの表、左右に置くものの表、1024 で 82.5×46 / 81.2×46 の実測、名指しした spec 10 本、編集前の基準値（Go 73 ok / Vitest 4801 / E2E 624）がすべてある。
- §4.1 2 段の形: ◎。
  - 左＝帯・上限・仮想コントローラ・全技一覧、右＝補足の説明・一覧・手数、比 3:2（`RECIPE_SPLIT_GRID_CLASS` の 1 か所）。
  - 1024 未満は CSS だけで縦に戻り、DOM の順も今のまま。
  - レシピの流れの 1 行は 2 段の上、セットプレイの登録は下に全幅のまま。
  - 2 つの画面は同じ口を通る（`RecipeBuilder` の `"panel"` ／ `SetupRecipeEditor layout="split"`）。
- §4.2 盤: ◎。盤のクラスと並びは不変で、縮んだのは幅だけ。1024 で 44px 以上は E2E (3) が `boundingBox` で実測している。元から 44px 未満の要素（en の攻撃ボタン・強度のチップ等）は Plan の決定 Q2 の範囲外として明記してある。
- §4.3 右の段の行: ○。幅 390 と同じ規則（`lg:flex-wrap` ＋ `lg:basis-full`）を当て直しただけで、新しい形は作っていない。ただし、ここに付いていた旧コメントが失効した（高-1）。
- §9.4-2 右の段の見え方: ○。sticky・段の中でスクロール・増えたときだけ末尾へ送る、の 3 点は決定どおり。ただしセットプレイの編集を開いた直後にも送られる経路がある（中-1）。
- §4.4 タブ 1 の目印: ◎。13 欄に `data-field` を付けた。テストは目印の並び＝定数の順を見たうえで、各欄に自分のラベルがあることも別に見ている（付け違いの検出）。旧コメント「編集画面のコードは本サブで変えていない」も消してある（失効をきちんと処理している）。
- §4.5 / §9.4-3 詳細の操作の行: ◎。`flex-wrap` ＋ `whitespace-nowrap` を群に付け、子へ継承させた。`PromoteToFinalButton` には触らないので、保存の行への波及が無い。E2E は 390 と 1280 で見ており、破壊確認 (5) で旧の形を赤で捉えた（52px）。
- その場の編集の不変（`dialog`・`compact`）: ◎。`ComboEditor.inline.test.tsx` と `RecipeBuilder.test.tsx` の dialog のケースで見ている。破壊確認 (4) で 4 本が赤になった。golden のその場の編集の場面は差 0。
- §2.3 常設の golden: ◎。2 本の差は包む `div` 3 つと字下げだけで、dom 以外の鍵（fetch・遷移・トースト等）の差は 0 であることをスクリプトで示している。`ComboEditorBasicFields.golden` は差 0。自分で golden を含む Vitest 9 ファイルを回し、緑を確かめた。
- §4.6 破壊確認: ◎。(1)〜(4) に追加の (5) まであり、戻した後に `git status --short` が空であることも書いてある。(2) では「コンボの 8 本は緑、セットプレイの 3 本だけ赤」と、2 つの画面を独立に見ていることを示している（E-950）。
- §7.1-4 開発者の手動確認: △（製造の責ではない）。「未実施（開発者の確認待ち）」と明記し、(a)〜(f) ごとに撮影を対応づけてある。(e) は撮影なしで、代わりに Vitest・E2E・golden を根拠にしている。(a) の決定が未取得のため、M58 を閉じる前に開発者の確認が要る。
- §2.2 変えてはいけないもの: ◎。`git diff --stat a0b694a -- internal/ migrations/ docs/design/ go.mod web/package.json docs/handover/` は空だった（自分で確かめた）。ブラウザストレージのキーも増えていない。
- 段 (ii)（rules-work-map §1.1 の「画面」「E2E spec」の行）: ◎。
  - Go の debug は EXIT=0 で、FAIL 0 件・ok 73 件。
  - Vitest は EXIT=0 で 4814 passed、E2E は EXIT=0 で 635 passed。
  - 常設の検査 22 本はコマンドごとに EXIT がある。
  - 1 回目の E2E が webServer の起動待ちで時間切れした事実も隠さず書いている。
  - 計測の時点は 99e2f23 / d89351e で、HEAD a4f3397 との間は docs だけの差であり問題ない。
- `progress-log` の索引行・設計伝達レポート: 未実施（Phase D の予定と報告 §11 に明記）。`check-progress-log-index.sh` は今も EXIT=1 で、自分でも確かめた。この時点の欠落とはしないが、Phase D で必ず満たすこと。
- Stop フックの結果: `tmp/stop-checks-result.md` は完了報告に貼られていない。ファイルの HEAD は d89351e で、対象の HEAD a4f3397 とは違う（間は docs のみ）。結果が赤なのは progress-log 索引の 1 件だけで、上と同じ原因。
- E-225（新規ファイルの deletions）: ◎。`RecipeSplitLayout.tsx`・`RecipeSplitLayout.test.tsx`・`m58-02-editor-recipe-two-column.spec.ts`・撮影 9 枚・完了報告は、どれも追加だけだった。大きな deletions は既存の golden 2 本の字下げの入れ替え。

## 設計準拠性以外の指摘事項
1. 失効したコメント（`web/src/features/combo/components/StepRow.tsx`）
   - 111〜113 行: 「sm 以上は今の 1 行のまま」。この直下の className に `${stackAtLg ? STACK_AT_LG_ROW : ""}` を足したので、lg で `stackAtLg` のときは折り返す。記述が事実と食い違っている。
   - 227 行: 「sm 以上は今のとおり右に並ぶ」。直下の div に `lg:basis-full` が付きうるようになり、同じく失効した。
   - 新しい定数のコメント（620 行付近）は正しいが、旧コメントは書き換えられていない。後任は行の直上のコメントを読む。
2. セットプレイの編集を開いた直後に、右の段が末尾へ送られる（`web/src/features/combo/components/RecipeSplitLayout.tsx` の `useEffect`）
   - `useSetupEditorForm` は `useState<SetupStepInput[]>([])` で始まり、読み込んだ手は `useEffect` で `setSteps(loadedSteps)` して入れる（`web/src/features/setup/hooks/useSetupEditorForm.ts` 37〜53 行、コピーの 62〜77 行も同型）。
   - そのため `RecipeSplitLayout` はまず `stepCount=0` で描かれ、`prevCount=0` になる。続く 0→N の変化が「増えた」と判定され、`el.scrollTop = el.scrollHeight` が走る。
   - 結果として、段がスクロールするほど手が多いセットプレイを幅 1024 以上で開くと、末尾から表示される。部品のコメント（足したら送る）とテスト「最初の描画では送らない(開いたときは先頭から見せる)」の約束に反する。
   - そのテストが緑なのは、最終の手数のまま mount しているから。実際の画面の経路（0 で mount してから入れる）を通っていない。
   - E2E のセットプレイは 1 手しか無く、コンボの編集は `useState(() => initial?.steps ?? [])` で始まるので、どちらもこの経路に当たらない。
   - 推測: セットプレイは手が少ないことが多いため、実害は小さい。
3. E2E のコメントの数値の誤り（`web/e2e/m58-02-editor-recipe-two-column.spec.ts` 282 行）
   - コメントは「2 行に折れると 56px を超える」だが、判定は `toBeLessThan(44)`。破壊確認 (5) で実測した折れた状態は 52px で、コメントの「56px 超」と合わない。
   - 判定そのもの（44 未満）は正しく赤を出せている。誤っているのはコメントの根拠の数値だけ。
4. 失効しかけの設計コメント（`web/src/features/combo/components/ComboEditor.tsx` 281〜283 行）
   - 「★★M24-12: 常に 1 カラム。…2 カラムは撤去した——レシピは非常に長くなることがあり、2 カラムと相性が悪い」。
   - 外側の格子が 1 カラムなのは今も正しい。しかしレシピタブの中は本サブで lg に 2 段になった。後任がこの一文を「レシピの 2 段は禁止」と読む恐れがある。
   - DES-005 §5.7 の同じ趣旨の記述は CHANGE で改める予定であり、コード側にも M58-02 への参照を 1 行足すのが望ましい。
5. `Field` の `fieldKey?: string`（`BasicFieldsField.tsx`）。godoc は「`BasicInfoFieldId` と同じ語」と書いているが、型は `string`。`BasicInfoFieldId` にすれば綴りの誤りを型で止められる。軽微。
6. `BasicInfoSection.tsx` の `<Field fieldKey="damage"` 等 4 か所。他の属性は次の行に並ぶのに、`fieldKey` だけ `<Field` と同じ行に置いてあり、周りの書き方とずれている。体裁のみ（このリポジトリには prettier の設定が見当たらない）。
7. セキュリティ・依存・ストレージ: 問題なし。新しい依存とストレージのキーは無い。`console.log` は E2E spec の計測の記録だけ（テストコードなので許容範囲）。

## 推奨修正（優先度別）
- 高（M58 完了前に修正必須）:
  - 高-1: `StepRow.tsx` の 111〜113 行と 227 行のコメントを、`stackAtLg` を反映した記述に直す（例「sm 以上は 1 行。ただし `stackAtLg`〔2 段の右の段〕のときは lg でも技名 1 行目・操作 2 行目」）。理由は撤回・失効した記述の較正（テストでは検出できず、後任が複製する）。
- 中（M59 着手と並行可）:
  - 中-1: `RecipeSplitLayout` の末尾送りを、0→N の hydrate では発火させない。例: `const grew = prevCount.current > 0 && stepCount > prevCount.current;`。0→1 は段が溢れないので、ここを省いても失うものは無い。あわせて Vitest に「`stepCount=0` で mount → N へ rerender しても `scrollTop` が 0」のケースを足す。
  - 中-2: `ComboEditor.tsx` の 281 行のコメントに、「レシピタブの中は M58-02 で lg に 2 段（`RecipeSplitLayout`）。ここで撤去したのは基本情報とレシピの 2 カラム」と 1 行足す。
  - 中-3: E2E の 282 行のコメントの数値を実測に合わせる（例「1 行は約 36px。2 行に折れると 44px 以上〔実測 52px〕」）。
- 低（将来対応）:
  - 低-1: `fieldKey` の型を `BasicInfoFieldId` にする。
  - 低-2: `BasicInfoSection.tsx` で `fieldKey` を置く行の位置を、周りの書き方に合わせる。
  - 低-3: 完了報告に Stop フックの結果（HEAD の SHA つき）を貼るか、貼らない理由を書く。

## 良かった点
- `"dialog"` の経路に包む要素も足さない作りを選んだ。「その場の編集が変わっていない」が golden の差 0 という強い形で言えている。採らなかった案（包んでクラスを外す）とその弱点も書いてある。
- 2 段の切り替えを CSS だけにしたので、1024 未満の DOM の順が今と同じになった。JS で幅を判定するフックを退けた理由も筋が通っている。
- golden の差を手作業で読まず、スクリプトで「包む行以外の差 0、dom 以外の鍵の差 0」と数で示した。
- 破壊確認 (2) で、コンボの側が緑のままであることまで示した（2 つの画面を独立に見ている証拠）。追加の (5) で、旧の形を新しいテストが捉えることも確かめた。
- 目印のテストに「各欄に自分のラベルがある」という確かめを足し、付け違いという別の穴も塞いだ。旧コメントの失効も同時に処理している。
- 1 回目の E2E の失敗（時間切れ。テストは 1 本も走っていない）を隠さず書いた。
- 撮影を環境変数で明示したときだけ撮る形にした（E-967）。

## 制約事項
- 本レビューはコード上で判定できる範囲だけを対象にした。実際の動作確認・パフォーマンス・実機テストは別に要る。
- 開発者の手動確認 (a)〜(f) は未実施で、製造には実施できない手番。とくに (a) の盤の縮め方の確定は、M58 を閉じる前に開発者の判断が要る。
- 不明: 中-1 の初期スクロールを実際の画面で目で確かめてはいない（コードの読みと hook の初期化の順からの判断）。何手から段が溢れるかも測っていない。
- 自分で回したもの（作業ツリーは各実行の後も `git status --porcelain` が空だった）:
  - `pnpm exec vitest run`（RecipeSplitLayout / RecipeBuilder / SetupRecipeEditor / SetupEditorPage / SetupEditorPage.golden / ComboEditor.inline / basicInfoFields.editor-order / ComboDetailPage / ComboEditor.golden の 9 ファイル）: EXIT=0。Test Files 9 passed、Tests 288 passed。
  - `make e2e-only P="m58-02"`: EXIT=0。11 passed (42.6s)。
  - `bash scripts/check-artifact-integrity.sh`: EXIT=0。
  - `bash scripts/check-import-order.sh`: EXIT=0。
  - `bash scripts/check-progress-log-index.sh`: EXIT=1（索引行の欠落 1 件。Phase D で追記する予定）。
  - `git diff --stat a0b694a -- internal/ migrations/ docs/design/ go.mod web/package.json docs/handover/`: 出力は空。

## 取り込み結果（自動トリアージ）

取り込み: 2026-11-17 ／ 製造（`/implement_plan_full` Phase C）／ 取り込みのコミット `e1f0f03`。**「高」の不採用は 0 件**（エスカレーションなし）。

| 指摘 | 優先度 | 採否 | 理由 ・したこと |
|---|---|---|---|
| 高-1 `StepRow.tsx` の失効したコメント 2 か所 | 高 | **採用** | 指摘どおり事実と食い違っていた。「sm 以上は 1 行。ただし `stackAtLg` のときは lg 以上でも 2 行」へ直した（行 ・操作の群の両方） |
| 中-1 セットプレイの編集を開いた直後に右の段が末尾へ送られる | 中 | **採用** | `useSetupEditorForm` が手を空で始めて読み込み後に入れるため、0 → N を「足した」と取り違えていた。`prevCount > 0` の条件を足し、0 → N では送らない形へ。テスト「0 手で描いてから N 手を入れたときは送らない ・その後に足したら送る」を足し、条件を戻すとそのテストだけが赤になること（4 本中 1 本）を確かめた |
| 中-2 `ComboEditor.tsx` の「常に 1 カラム」のコメント | 中 | **採用** | 撤去したのは「基本情報とレシピ」の 2 カラムであり、レシピタブの中は M58-02 で 2 段になった、と 1 段落足した |
| 中-3 E2E のコメントの数値（56px） | 中 | **採用** | 実測（着手前の形で 52px）に合わせ、1 行は 34〜38px（クラスからの計算）と書き直した。判定（44 未満）は変えていない |
| 低-1 `fieldKey` の型 | 低 | **採用** | `BasicInfoFieldId` にした（型のみの import）。`pnpm lint` EXIT=0 |
| 低-2 `fieldKey` の置き方 | 低 | **採用** | 複数行で開く 4 か所は `fieldKey` を次の行へ移した（1 行で開く 9 か所はそのまま＝周りの書き方どおり） |
| 低-3 Stop フックの結果の貼り付け | 低 | **採用** | 完了報告 §10 に、取り込みの後の HEAD での結果を貼る |

取り込みの後の段 (i): 関係する Vitest（30 ファイル ・899 本）EXIT=0 ／ `make e2e-only P="m58-02"` EXIT=0 ・11 passed ／ `pnpm lint` ・`pnpm typecheck:e2e` EXIT=0 ／ `check-import-order` ・`check-code-doc-refs` ・`check-ui-japanese-literals` EXIT=0。段 (ii) の取り直しは完了報告 §10。

再レビューの往復: 0 回（指摘はすべて採用し、判断の分かれるものが無かったため再レビューに回していない）。未解消のまま停止した項目: なし（開発者の手動確認 (a)〜(f) は製造の手番ではなく、完了報告 §9 に「確認待ち」として残す）。
