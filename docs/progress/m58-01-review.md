# M58-01 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | 指示書 `docs/instructions/M58-01-combo-detail-two-column.md` v1.0.0 の製造結果 |
| ブランチ ・範囲 | `claude/dazzling-lovelace-itfj7d` ／ `3decd02..8f13414`（5 コミット） |
| チェックリスト | `docs/instructions/reviews/M58-01-review-checklist.md` v1.0.0 |
| レビュー担当 | 品質レビュー（Claude Code）/ 2026-11-16 |

## 総評

最重要ゲート 4 点（チェックリスト §0.2）は、コードの上ではすべて満たしている。(1) 左の基本情報の順は定数 `COMBO_BASIC_INFO_FIELD_ORDER` を正本にし、「詳細の DOM 順 ＝ 定数」と「編集画面のタブ 1 のラベル順 ＝ 定数」の 2 方向をテストで固定している。(2) 自動提案は外側の `SetplaySuggestionFold` で畳み、`SetplaySuggestionSection` 本体と golden は差 0。(3) 「直す」の対応表があり、まとまりごとの行き先をテストしている。(4) API ・スキーマ ・Go ・ストレージのキーは変えておらず、`?tab=` を指さない編集画面は今のまま基本情報で始まる。
一方で、組み替えによって**内容が古くなった注記が 2 か所残っている**（「高」）。また、運び量を重複判定キーの欄と同じまとまりに置いたことが、M37-01 の設計上の理由と食い違っている。これは設計卓へ上げるべき論点である。完了報告は草稿の段階だが、すでに書かれている事実のうち件数と基準値の貼り方に誤りがある。

## 設計準拠性レビュー結果

| # | 項目（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1 | §3.3-1〜5 の結果（ほかの画面 ・タブの口の有無） | ◎ | 完了報告 §2 に 5 点すべてある。ゴミ箱の詳細が `ComboDetailHeader` ・`ComboDetailMetadata` を呼ぶことも、口が無かったことも書いてある。指示書 §4.2 の見込み「編集画面の 2 段組と揃える」が当たらなかったことも明記している |
| 2 | 見出しの帯（§4.1 ・§9.4-2） | ○ | 始動技と数値 4 つを出し、値の無いものは出さない。短い語は `title` 付き。始動技は `starterMoveId` で手を特定しており、指示書の字面「1 手目」より正しい（§3.3 判断 5 に理由がある）。軽微な点が低-1 にある |
| 3 | PC 2 段 ・左右の順 ・スマホ 1 列（§4.2 ・§9.4-1 ・§9.4-3） | ○ | `lg` で 3 列の格子（左 1/3 ・右 2/3）。左は `sticky`。スマホの DOM は帯 → レシピ → 左 → 右の残りで、基本情報だけが開く。セットプレイは常に展開のまま（N-3）。ただし運び量の置き場は中-1 |
| 4 | 自動提案（§4.3） | ◎ | 閉じて始まる。開いた状態は覚えず、新しいキーも足していない（`check-browser-storage-keys.sh` は EXIT=0 で違反なし）。golden を含め、`SetplaySuggestionSection` は差分に現れない |
| 5 | 「直す」・タブを指して開く口（§4.4） | ○ | 対応表（完了報告 §3.1）と行き先のテスト（`ComboDetailInfoColumn.test.tsx` ・`ComboDetailPage.test.tsx` ・E2E (3)）がある。`initialTab=null` のときは `"basic"` で始まり、今の振る舞いを保っている（`useComboEditorTabs.initialTab.test.ts`・E2E (4)）。キャラ固有状態のタブを待ってから開く仕組みは、E2E では通っていない（中-4） |
| 6 | レシピの列 ・日時（§4.5）・ロケール 5 言語 | ◎ | 列は技名 → 印 → 補足の順。手数が合わないときは `RecipeText` へ戻す。補足は `applyFlags`（`resolver.go:199`）の ` (補足)` 形式と突き合わせて外しており、サーバの組み方と合っている。日時は `Intl.DateTimeFormat`。ロケールの 14 キーは 5 言語すべてにある |
| 7 | 破壊確認 3 つ ＋ 戻した後の `git status --short` | ○ | 完了報告 §6 に (1)(1b)(2)(3) と戻した後の出力がある。(1) の出力は抜粋で、差分の行（`-   "opponentStance", / +   "opponentStance",`）だけでは何が入れ替わったか読み取れない。判定には足りる |
| 8 | 開発者の手動確認 ・撮影 | △（未着地） | 撮影 2 枚はある。(a)〜(e) は「開発者の手番」のまま。完了の前に埋めること（チェックリスト §6 の重大の基準に当たる） |
| 9 | 段 (ii) の全数 ・基準値 ・幅の検査 | △ | §7.1 ・§7.2 は製造がこれから埋める予定なので指摘しない。ただし、すでに書かれた §7.0 の基準値はコマンド自身の出力の逐語になっていない（中-3）。段 (i) で幅の検査（`m44-02` ・`m48-07`）と `pnpm typecheck:e2e` を回した証跡も無い（中-3） |
| 10 | 変えてはいけない面 | ◎ | `git diff --stat 3decd02 -- internal migrations docs/design docs/handover go.mod web/package.json` は空（レビュー担当が実行して確かめた） |
| 11 | `git diff --stat` の deletions（`E-225`） | ◎ | `--diff-filter=A` で数えた結果は 22 ファイル ・2004 insertions ・deletions 0。新規のはずのファイルから行は消えていない。deletions があるのは既存ファイルだけで、主なものは `ComboDetailMetadata.tsx` の部品の切り出し |
| 12 | Plan の承認の引用 ・progress-log ・設計伝達レポート | ○ ／ 未着地 | Plan の承認は完了報告 §1.1 に引用されている（英語での問いを日本語で問い直したことと、誤って選んだ回答を取り消したことも含む）。`progress-log.md` に M58-01 の行はまだ 0 件で、設計伝達レポートもまだ無い（Phase D の予定）。完了の前に要る |

## 設計準拠性以外の指摘事項

### 高-1　内容が古くなった注記が 2 か所残っている（組み替えの影響範囲）

M58-01 から、コンボ詳細は `ComboDetailHeader` ・`ComboDetailMetadata` を呼ばなくなった。起き攻めの一覧は `ComboDetailParts.OkiOptionList` が組む。ところが、次の 2 か所は旧の構成を前提に書かれたまま残っている。

- `web/src/constants/oki.ts:130`
  `詳細 ComboDetailMetadata / 比較 CompareTable / 出力 export-model が okiOptionLabel を、…`
  `okiOptionLabel` を呼ぶのは、今は `ComboDetailParts.tsx`（`OkiOptionList`）である。この行はラベルを組む箇所を数える台帳（「4 件である」）の一部なので、次に数え直す人が `ComboDetailMetadata` を見に行き、数え違える。
- `web/src/pages/TrashComboDetailPage.tsx:6`
  `⇒ 表示層(ComboDetailHeader / ComboDetailMetadata)だけを再利用し、ページは分けた。`
  「再利用」の相手だったコンボ詳細は、もうこの 2 部品を使っていない。今は、2 部品をゴミ箱の詳細だけが使い、中身を `ComboDetailParts` で共有している。`ComboDetailHeader.tsx` ・`ComboDetailMetadata.tsx` の冒頭には M58-01 の注記が足されたが、呼び手の側の注記は直っていない。

動きは正しいので、テストも lint も型検査も緑のままになり、読む以外に見つける経路が無い。本プロジェクトの較正どおり「高」とする。

### 中-1　運び量を重複判定キーの欄と同じまとまりに置いたことが、M37-01（`D-731`）の理由と食い違う（設計卓への質問）

`ComboDetailMetadata.tsx` に残る M37-01 の注記の要旨は「★★状況ブロック(ComboDetailHeader の `<dl>`)には置かない——あちらは重複判定キーの欄そのもの…そこへ並べると『運び量もキーの一部である』と読めてしまう。★運び量はキーではなく計測値である」である。新しい左の段の「基本情報」は、始動位置 ・相手の状態 ・ヒット種別 ・持続当て ・相手の大きさ（キーの 5 欄）と運び量を、同じ `<dl>` の中で続けて並べている。これは「編集画面のタブ 1 と同じ順」（開発者の決定）を守った結果であり、製造の誤りではない。しかし、過去の設計判断を上書きしている。`DES-005` §5.6 の `CHANGE-196` の表（「メタデータ」に運び量）とも位置が変わる。
⇒ 設計伝達レポート §1（as-built）と §6（CHANGE の原稿）に、「M37-01 の『状況の欄に置かない』を詳細では解いた。理由は編集画面の順に揃えたため」と明記して、設計卓の判断に回すこと。完了報告 §3.3 の設計判断にも 1 行足すのが望ましい。

### 中-2　`editorTabs.ts` の M51-02a の注記が、説明している定数から切り離された

`parseComboEditorTab` ・`comboEditTabHref` が、`// ★M51-02a: 表示名は i18n を通す(画面は t(COMBO_EDITOR_TAB_LABEL_KEYS[tab]))…` の注記と、その説明対象の `COMBO_EDITOR_TAB_LABEL_KEYS` の間に挿入された。その結果、この注記は新しい関数についての説明のように読める。新しい 2 関数は `COMBO_EDITOR_TAB_LABEL_KEYS` の後ろ（または注記の前）へ移すこと。

### 中-3　完了報告の既存の記述の誤り ・不足（§7.1 ・§7.2 以外）

- §4「Vitest（新規 7 ファイル ・追記 2 ファイル）」は誤り。実際は新規 8・追記 3。
  - 新規＝`basicInfoFields.editor-order` ・`ComboDetailInfoColumn` ・`ComboDetailSummaryBand` ・`RecipeStepColumns` ・`SetplaySuggestionFold` ・`detailRecipeSteps` ・`useComboEditorTabs.initialTab` ・`format-datetime`
  - 追記＝`editorTabs.test.ts` ・`ComboDetailPage.test.tsx` ・`preset/displayName.surfaces.test.ts`（`8f13414`）
  - 同じ節の箇条書き「`useComboEditorTabs.initialTab.test.ts` ・`editorTabs.test.ts`（追記）」も、前者を追記と読めてしまう。
- §7.0 の基準値は `→ EXIT=0 ／ ok 73 パッケージ ／ …` という要約で、コマンド自身の出力の逐語ではない（`E-125`・指示書 §7.2「出力を逐語で貼る」）。基準値は後から取り直せないので、取得時のファイル（`go.txt` ・`web.txt` ・`e2e.txt`）が残っていれば、その末尾を逐語で貼ること。
- 指示書 §5 は、幅の検査（`m44-02-list-display` ・`m48-07-small-screen-fixes` ・詳細の撮影がある spec）を段 (i) で回すことを求めている（`E-957` ・`E-962`）。また `rules-work-map` §1.1 は、E2E spec を足したら段 (i) に `pnpm typecheck:e2e` を足すと定めている。完了報告にはどちらの証跡も無い。参考として、レビュー担当が回した `pnpm typecheck:e2e` は EXIT=0、`tsc --noEmit -p tsconfig.json` も EXIT=0 だった。

### 中-4　テストの守備が、ゴミ箱の詳細の部品の側にだけ残っている

M27-03 のドライブダメージの符号と語、`InfoMark`、M37-01 の運び量の境界値（0 ・160 ・未入力）、`javascript:` リンクの無害化、「問題なし」ボタンのテストは、どれも `ComboDetailMetadata*.test.tsx` ・`ComboDetailHeader.test.tsx` を通っている。M58-01 以降、これらの部品はゴミ箱の詳細だけが呼ぶ（共有の `ComboDetailParts` 経由で守られる部分もある）。一方、コンボ詳細側で新しく書かれた `BasicInfoValue`（`ComboDetailInfoColumn.tsx`）には、ドライブダメージの符号と語、未入力の表示のテストが無い。既存の `formatDriveDamage` ・`driveDamageDirectionLabel` を呼ぶだけなので実害の見込みは小さいが、生きたコンボの面の回帰はどのテストでも検出できない状態である。`ComboDetailInfoColumn.test.tsx` に 1〜2 件足すことを勧める。
同様に、キャラ固有状態のタブを待ってから開く経路（`?tab=customStates`）は、フック単体のテストだけで守られている。`ComboEditorPage` → `ComboEditor` → `useCharacters` を通す結合の経路は、E2E (3) の 5 件に含まれていない（リュウは状態を持たないため）。

### 低（体裁 ・細部）

- 低-1　`ComboDetailSummaryBand` の始動技は、レシピの取得前に `starterMoveNameJa` へ落ちる。英語 UI でも一瞬日本語名が出て、その後レシピの表記へ替わる。画面の言語に合わせるか、取得前は出さない形が望ましい。
- 低-2　`SetplaySuggestionFold` は、閉じているときも `aria-controls={bodyId}` を出している。指す先の要素は開いたときだけマウントされるので、閉じている間は存在しない id を指す。`open` のときだけ付けること。
- 低-3　`ComboDetailRecipe` は、呼び手がプリセットを渡す（controlled）ときも `useDetailRecipePreset()` を呼んでいる。そのため、使わない選択状態と初期選択の effect が 1 つ余分に動く。フックの規則上やむを得ない形だが、注記に一言あるとよい。
- 低-4　E2E の下ごしらえで、始動技に `moveIds[0]`（撮影では「前方ステップ」＝移動）を使っている。そのため、帯の始動技の検査（(1)）は M43-13 の `[移動, 始動技, …]` の経路（2 手目が始動技）を通っていない。単体のテスト（`detailRecipeSteps.test.ts`）はこの経路を見ている。
- 低-5　`basicInfoFields.editor-order.test.tsx` は `textContent.indexOf(label)` の最初の出現で順を見ている。「ダメージ」は「ドライブダメージ(-6.0〜6.0)」の部分文字列でもあるため、並べ替え方によっては判定が実際の欄とずれうる。今の並びでは正しく働いている。欄に `data-field` 等の目印を持たせて掴む形のほうが堅い（ただし編集画面のコードに触れることになるので、今回は持ち越してよい）。
- 低-6　レシピの「直す」は見出しのすぐ右にある。左の段の「直す」は `ml-auto` で右端にある（撮影 `detail-1280.png`）。同じ語の置き場が 2 通りある。
- 低-7　`ComboEditor` は inline（一覧の中のフォーム）のときも `useCharacters()` を呼ぶ。同じキーのキャッシュに当たるので実害は無い。

## 推奨修正（優先度別）

- 高（M58完了前に修正必須）:
  - 高-1　`web/src/constants/oki.ts:130` と `web/src/pages/TrashComboDetailPage.tsx:6` の注記を、M58-01 後の構成（詳細＝`ComboDetailInfoColumn` ＋ `ComboDetailParts` ／ ゴミ箱＝`ComboDetailHeader` ・`ComboDetailMetadata`）へ直す。
- 中（M59着手と並行可）:
  - 中-1　運び量と M37-01（`D-731`）の食い違いを、設計伝達レポート §1 ・§6 に書いて設計卓へ回す（完了報告 §3.3 にも 1 行）。
  - 中-2　`editorTabs.ts` の新しい 2 関数を、M51-02a の注記と `COMBO_EDITOR_TAB_LABEL_KEYS` の間から外す。
  - 中-3　完了報告 §4 の件数（新規 8 ・追記 3）を直す。§7.0 の基準値を逐語で貼る。幅の検査と `pnpm typecheck:e2e` の段 (i) の証跡を足す。
  - 中-4　`ComboDetailInfoColumn.test.tsx` に、ドライブダメージの符号と語、未入力の表示のテストを足す。
- 低（将来対応）:
  - 低-1〜低-7（上記）。

## 良かった点

- 順の正本を定数に置き、編集画面の側は変えずに、2 方向のテストで固定した。「編集画面の振る舞いを変えない」と「順を機械で守る」を両立している（完了報告 §3.3 判断 7）。
- 自動提案を部品の外側で畳んだ。これで `SetplaySuggestionSection` の golden を 1 行も動かさずに済んでいる。マウントの寿命と中断の経路（`CHANGE-253`）、告知の既読キーが変わらないことも注記に書いてある。
- 始動技を「1 手目」と取り違えず、`starterMoveId` で特定した（M43-13）。補足の切り出しはサーバの `applyFlags` の書式と突き合わせ、合わないときは今の表示へ戻す。技名に括弧が入る場合を壊さない設計になっている。
- `ComboDetailMetadata` から `ComboDetailParts` へ切り出したとき、DOM と testid を保った。ゴミ箱の詳細と生きた詳細で、印と文が食い違わない形になっている。
- `?tab=customStates` で、キャラの定義が届く前に補正で `basic` へ戻されてしまう競合に気づき、待つ仕組みと「利用者が先に動かしたら捨てる」を入れた。どちらもテストで固定している。
- 既存の E2E 10 本への追随を共通の補助関数 1 つに寄せ、期待の中身を変えていない。
- 破壊確認では、指示書の 3 つに加えて、定数の側を入れ替える (1b) も示した。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- レビュー担当が回したのは次のとおり（いずれも `web/src` は書き換えていない）。
  - 関係する Vitest 13 ファイル＝`Test Files 13 passed (13)` ／ `Tests 159 passed (159)` ／ EXIT=0
  - `pnpm typecheck:e2e`＝EXIT=0、`tsc --noEmit -p tsconfig.json`＝EXIT=0
  - `check-import-order.sh` ・`check-browser-storage-keys.sh` ・`check-ui-japanese-literals.sh` ・`check-code-doc-refs.sh`＝いずれも EXIT=0
  - E2E は回していない。
- 不明: 開発者の手動確認 (a)〜(e) と段 (ii) の全数（§7.1 ・§7.2）は未記入のため、判断できない。

## 取り込み結果（自動トリアージ）

製造担当（Claude Code）が `implement_plan_full` Phase C で自動トリアージした。**高 1 ／ 中 4 ／ 低 7 ＝ 全 12 件。採用 9 ／ 不採用 3。「高」の不採用 0 件。再レビューの往復 0 回（上限 2）。** 取り込みのコミット＝`7edd0d3`（コード ・テスト）／ 完了報告 ・設計伝達レポートは後のコミット。

| 指摘 | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 失効した注記 2 か所 | **採用** | `web/src/constants/oki.ts`（詳細の呼び元を `ComboDetailParts` へ）・`web/src/pages/TrashComboDetailPage.tsx`（コンボ詳細は 2 部品を使わなくなったこと ・共有しているのは `ComboDetailParts` と日時の形）を直した |
| 中-1 運び量と M37-01（`D-731`）の食い違い | **採用** | `ComboDetailInfoColumn.tsx` の運び量の注記に食い違いを書いた。完了報告 §3.3 に 1 行足し、設計伝達レポート §1 ・§6 で設計卓へ回した（置き場は編集画面の順のまま＝開発者の決定「編集画面のタブに揃える」に従う） |
| 中-2 `editorTabs.ts` の関数の位置 | **採用** | 2 関数を `COMBO_EDITOR_TAB_LABEL_KEYS` の後ろへ移した（M51-02a の注記が定数の直上に戻った） |
| 中-3 完了報告の件数 ・基準値の逐語 ・段 (i) の証跡 | **採用** | §4 の件数を数え直した。§7.0 に基準値の出力を逐語で貼った。段 (i) の幅の検査（`m44-02` ・`m48-07` ・`m44-05` を含む絞り込みの実行）と `pnpm typecheck:e2e` の出力を §7 に足した |
| 中-4 左の段のドライブダメージのテスト | **採用** | `ComboDetailInfoColumn.test.tsx` に符号と語（負＝削り ・正＝回復）・0 と未入力 ・消費ゲージの未入力のテストを足した |
| 低-1 帯の始動技が英語の画面で一瞬日本語名 | **採用** | レシピの取得前（`undefined`）は始動技を出さない。取得後に引けない（`null`）ときだけ `starterMoveNameJa` へ落とす。テストを足した |
| 低-2 閉じているときの `aria-controls` | **採用** | 開いているときだけ付ける |
| 低-3 controlled 時の `useDetailRecipePreset` | **採用** | 注記を足した（フックは条件付きで呼べない。取得は増えない） |
| 低-4 E2E の下ごしらえが「2 手目が始動技」の経路を通らない | **採用** | 下ごしらえの始動技を 2 手目にし、帯の始動技がレシピの 2 手目の技名と一致することを見る形にした |
| 低-5 編集画面の順の検査が `textContent.indexOf` | **不採用** | 欄に目印を足すには編集画面のコードを変える必要があり、指示書 §7.1-2（編集画面の今の振る舞いを変えない）・§1.3 の範囲を越える。今の並びでは正しく働き、破壊確認 (1b) で赤になることも確かめた。レビュー自身も「持ち越してよい」としている |
| 低-6 「直す」の置き場が 2 通り | **不採用** | レシピの見出し行の右端は要約表示 ・プリセットの切り替えが占めており、そこへ並べると操作の群に紛れる。見出しの隣に置くのは「どのまとまりを直すか」が読める形で、左の段（右端）とは行の構成が違う。見た目の統一は開発者の手動確認 (a)〜(c) で意見があれば直す |
| 低-7 inline でも `useCharacters()` を呼ぶ | **不採用** | フックは条件付きで呼べない。同じ queryKey のキャッシュに当たるため取得は増えない（レビューも「実害は無い」としている） |
