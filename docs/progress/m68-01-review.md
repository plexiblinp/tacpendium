# M68-01 レビュー報告書

> 起動: `subagent_type: "tacpendium-reviewer"`（fresh subagent）。対象 HEAD `55f9958`。起動の前後の作業ツリーの指紋は同じ `663df993…dd1a4`。本文はレビュアーが返した全文であり、保存は呼び手が行った。

## 総評
文字を組み立てる純粋関数（`recipeCopyText.ts`）、口の部品（`RecipeCopyMenu` / `RecipeCopyButtons`）、5 つの置き場、5 言語のロケールは、指示書 §4 と開発者の決定（完了報告 §1 に逐語で引用）のとおりに作られています。設計上の重大な逸脱はありません。破壊確認では、口の置き方（項目と兄弟にする）と伝わりを止める処理の「2 段の守り」まで割り出して 2b を足しており、良い仕事です。
一方、M68 を閉じる前に片付けるものが 3 つあります。
- 段 (ii) が対象の HEAD で満たされていない。E2E 全数は `befd42b` で EXIT=2 のままです。その後、ソースの変更 `d6b1758` が入ったのに、全数（Go ・Vitest ・E2E）を回し直していません。
- 撤回・失効した記述がコメントに 3 か所残っている（高）。
- 開発者の手動確認 (a)〜(e) が未実施（DoD §7.1-4）。

## 設計準拠性レビュー結果

| 項目 | 評価 | 所見 |
|---|---|---|
| §4.1 既定はレシピ 1 行 ・チェックで 3 種を足す ・空の値は出さない | ◎ | `buildComboCopyText` / `buildSetupCopyText`。`isPresent` が「-」・空白だけ・null を落とし、中身が全部空の行も出さない。並びは §9.4-2（キャラ ・状況 → レシピ → 数値 → 備考）のとおり。Vitest 11 件で 8 通りの組み合わせ・空の値・en・null を見ている |
| §4.1 表記は画面で選んでいるプリセット ・生の文字列 | ◎ | 一覧・カード・ツリーは `defaultRecipe`、詳細は `useComboRecipe(id, presetId).data.text`。`useComboRecipe` に placeholderData は無く、プリセットの切り替え中は undefined になって口が押せなくなる。だから古い表記を写すことはない。E2E (5) は API の文字列と突き合わせている |
| §4.1 ラベル ・数値の書き方を画面と揃える | ○ | `utils.ts` の整形関数と `BASIC_INFO_DETAIL_LABEL_KEYS` を使っている。ゲージ消費 0 を出さないのはモックで決めた細部 |
| §9.4-4 セットプレイの中身 | ◎ | 親のコンボから引く決定のとおり。数値は親の有利フレームだけ（セットプレイに「重ねたときの有利」の欄が無いことを §3.3-5 で確かめている） |
| §4.2 置き場（一覧 ・マイコンボ ・カード ・詳細 ・セットプレイ 2 面） ・1 件ずつ | ◎ | 出す画面を `showRecipeCopy` で限っている（影響コンボの専用画面には出さない＝モックで OK 済み） |
| §4.2 1 回の操作 ・▾ のメニュー ・キーボード ・`aria-label` ・行の既定の動き | ○ | 文字の部分を押すとすぐコピー、▾ を押したときだけメニュー、という決定どおり。伝わりの止め方（click ・keydown ・pointerdown）は正しく、ツリーで項目の外に置く（ボタンを入れ子にしない）判断も良い。軽微な点は「設計準拠性以外」の L-1 ・L-2 |
| §4.3 知らせ ・安全でない文脈 | ○ | 成功・失敗をトーストで出す。安全でない文脈では `copyPlainText` が `execCommand` に落ちる。ただしメニュー項目から押す経路には懸念がある（M-2） |
| §9.4-1 覚えない ・ブラウザストレージ | ◎ | モジュール変数 ＋ `useSyncExternalStore`。台帳は変えていない。`setItem` を呼ばないことを Vitest が見ている。`check-browser-storage-keys.sh` は EXIT=0（自分で回した） |
| §2.2 変えないもの | ◎ | `git diff --stat be0640a -- internal migrations docs/design docs/handover go.mod web/package.json` の出力は空 |
| §4.4 破壊確認 2 つ ・戻した後の `git status --short` | ○ | D1 ・D2 ・D2b の結果と、戻した後の `git status --short` が貼られている。ただし D2b は実行したコマンドが貼られておらず、D2 の EXIT の取り方もコマンドに書かれていない（L-5） |
| §3.3-1〜7 の結果 | ◎ | 7 項目すべて報告がある。撤退条件 1 に当たり、Plan とモックで置き場を決めた経緯も記録されている |
| §7.1-4 開発者の手動確認 ＋ 撮影 | △ | 撮影 6 枚はある。(a)〜(e) はすべて「開発者の確認待ち」 |
| §7.2 段 (ii) | × | 「推奨修正 高-1」を参照 |
| §7.4 ドキュメント | ○ | progress-log に索引行がある（`check-progress-log-index.sh` は EXIT=0）。設計伝達レポートは Phase D の予定で、まだ無い |
| `E-225`（新規追加のはずのファイルに deletions が付いていないか） | ◎ | `git diff --stat be0640a` で新規の 6 ファイルはどれも追加のみ。deletions が付いているのは既存ファイルの直しだけで、中身はラベルの追従と数の追従。消えたテストは無い |

## 設計準拠性以外の指摘事項

- **(失効した記述) `web/src/features/setup/components/SetupAccordionItem.tsx:41-42`**: Props のコメントに「渡したときだけ、ボタンの行の**先頭に**レシピを文字でコピーする口を出す」とある。`d6b1758` で口はボタンの行の**上の 1 行**へ移ったので、もう正しくない。同じファイルの 157 行目のコメントは新しい形で書かれており、ファイルの中で食い違っている。
- **(失効した記述) `web/src/features/setup/components/SetupEditorHeader.tsx:60`**: 「(ComboDetailPage の「コピー」→ /combos/new?copyFrom=N と同型)」とあるが、詳細の操作のラベルは `befd42b` で「複製」に変わった。
- **(失効した記述) `web/e2e/m28-02c-game-update.spec.ts:262-264`**: 「［コピー］は出さない —— コピーで生まれる行は…」とあるが、直下のアサーションは「複製」を見ている。完了報告 §3.6 は「説明文の中の『コピー』（経緯の記述）は変えていない」と書いている。しかしこの行は経緯ではなく、今のボタン名を現在形で書いた主張である。
- **(語の割れが報告より広い)** 完了報告 §3.6 と progress-log は「語が割れたのはプリセット一覧（`common.copy`）だけ」と読める書き方をしている。実際には次の 2 つも「コピー」のまま残っている。
  - セットプレイ編集の複製の導線 `setup.editor.copy`（ja「コピー」）
  - ［複製］を押した先のエディタの題名 `titleCopy`「コンボ新規登録（コピー元: #{{id}}）」

  とくに後者は、「複製」を押した直後の画面に「コピー元」と出るため、利用者の目に直接入る。
- **(推測・未確かめ) 安全でない文脈 × メニュー項目の経路**: ▾ のメニューの［この中身でコピー］は `DropdownMenuItem.onSelect` の中で `copy()` を呼ぶ。`navigator.clipboard` が無い文脈（LAN の `http://`）では、ここで `document.body` に textarea を足して `select()` →`execCommand('copy')` を打つ。Radix のメニューはモーダルとしてフォーカスを閉じ込めるため、選択がメニューへ引き戻されて空のまま写る（または失敗する）恐れがある。不明: コード上では判断できない。E2E は安全な文脈でしか回らない。
- **(a11y) 見える文言と読み上げ名**: compact ・card の見える文言は「文字コピー」（en「Copy text」）で、読み上げ名は「コンボ #N のレシピを文字でコピー」（en「Copy the recipe of combo #N as text」）。読み上げ名が見える文言を含んでいない（WCAG 2.5.3 Label in Name。音声操作で「文字コピー」と言っても当たらない）。また ▾ の読み上げ名「コピーする中身を選ぶ」は全部の行で同じで、どの行の ▾ か見分けられない。
- **ko の区切り**: ko の区切りが全角「 ／ 」になっている。韓国語の文では半角「/」が普通。開発者は「日本語以外の言語でも自然か」を確かめるよう求めていたが、完了報告 §3.6 で確かめたのはラベルだけで、区切りには触れていない。
- **備考が「-」1 文字のとき**: `isPresent` は「-」を「値が無い印」として落とすため、備考がちょうど「-」1 文字だと行ごと消える。整形関数の戻り値を見分けるための判定が、利用者の入力（備考 ・説明）にも掛かっている。実害は小さい。
- **E2E (5)**: `expect.poll` の中で `page.waitForTimeout(100)` を使っている。動くが、固定の待ちである。
- **セットプレイの名前の代わりの文字が 2 系統ある**: ツリーの見える名前は `setup.candidate.fallbackName`、口の読み上げ名は `setup.unnamed` を使っている。

## 推奨修正（優先度別）

- 高（M68完了前に修正必須）:
  1. **段 (ii) を HEAD で満たす。** `befd42b` の `make e2e` は EXIT=2（2 failed / 670 passed）。その後の直しは `m58-02` 1 本の `make e2e-only`（EXIT=0 ・11 passed）だけ。さらに `d6b1758` でソース（`SetupAccordionItem.tsx`）を変えたのに、`make test-go-debug` ・`make test-web` ・`make e2e` を回し直していない。完了報告は「レビューの取り込みの後にもう一度回す（§9.1）」と予定を書いているが、今は満たしていない。取り込みの後に 3 本をコマンド自身の出力（`EXIT=` と件数）で貼り直すこと。常設の検査の全数（`check-artifact-integrity.sh` を 1 本目に。`rules-work-map.md` §2.2 の行）も完了報告に貼られていない。
     - 完了報告に Stop フックの結果は貼られていない。`tmp/stop-checks-result.md` は HEAD `fb91023` のもので、対象の HEAD `55f9958` と合わない。
     - 参考に、レビューで HEAD `55f9958` に対して 8 本の検査を回した。結果はすべて緑（「制約事項」の一覧を参照）。
  2. **失効したコメント 3 か所を直す**: `SetupAccordionItem.tsx:41-42`（「ボタンの行の先頭」→「上の 1 行」）、`SetupEditorHeader.tsx:60`（詳細の「コピー」→「複製」）、`m28-02c-game-update.spec.ts:262-264`（［コピー］→［複製］）。
  3. **開発者の手動確認 (a)〜(e)** を完了報告に書く（開発者の手番）。(e) では、LAN の `http://` から ▾ のメニューの［この中身でコピー］も押してもらうよう依頼に書き添えること（中-2）。
- 中（M69着手と並行可）:
  1. 語の割れを正しく書き直す。完了報告 §3.6 ・progress-log の横断課題 ・設計伝達レポート §4 へ、`setup.editor.copy` と、エディタの題名 `titleCopy` の「コピー元」も残っていることを加え、設計卓の判断に回す。題名の「コピー元」は［複製］の直後に出る。
  2. 安全でない文脈でメニュー項目から押す経路の確かめ（推測の懸念）。写らなければ、`onSelect` で `preventDefault` してメニューを閉じた後にコピーする、などの手当てが要る。
  3. 完了報告 §4 の変更統計は `befd42b` の時点のもの（25 files）。§9 で HEAD に合わせて取り直すこと（現在は 34 files）。
- 低（将来対応）:
  1. 読み上げ名に見える文言を含める（例「文字コピー: コンボ #N のレシピ」）。▾ の読み上げ名に行の識別を入れる。
  2. ko（必要なら zh も）の区切りを半角「 / 」にするか検討する。
  3. 備考 ・説明には「-」で落とす判定を掛けない（`trim()` が空かだけを見る）。
  4. E2E (5) の `waitForTimeout(100)` を外す。
  5. 破壊確認 2b の実行コマンドと、D2 の EXIT の取り方をコマンドとして貼る。
  6. セットプレイの名前の代わりの文字を `fallbackName` と `unnamed` のどちらかに揃える。

## 良かった点
- 撤退条件 1（幅 1280 の余り 27px）に当たったことを Plan の段で示し、モックで置き場を決めた。指示書の手順どおりである。
- 破壊確認 2 で E2E が赤くならなかったことを隠さず、その理由（口が項目の兄弟に置かれている）を割り出して 2b を足した。守りが 2 段あることが記録された。
- ラベルの見直しを 1 コミット（`befd42b`）に分け、戻せる形にした。`common.copy` をプリセット一覧と共有していることにも気づき、新しいキー `common.duplicate` に分けた。
- E2E は本物のクリップボードを読み、先に別の文字を入れておいて空振りを防いだ。期待値は API の文字列から取った。権限は spec の中の `test.use` だけで与え、`playwright.config` を変えていない。
- en のはみ出しが M68 の前から 89px あったことを実測で切り分け、範囲外として記録した。
- DOM から文字を取ると波括弧が落ちる（`RecipeText` のバッジのため）ことを着手前に確かめ、DOM を使わない設計にした。

## 制約事項
- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- E2E は走らせていない（指示どおり。ポートを奪い合うため）。安全でない文脈の経路（中-2）は推測であり、確かめていない。
- 自分で回したもの（HEAD `55f9958`。回す前後で作業ツリーは clean）:
  - `bash scripts/check-artifact-integrity.sh` EXIT=0（違反なし）
  - `bash scripts/check-browser-storage-keys.sh` EXIT=0
  - `bash scripts/check-ui-japanese-literals.sh` EXIT=0
  - `bash scripts/check-import-order.sh` EXIT=0
  - `bash scripts/check-e2e-watch.sh` EXIT=0
  - `bash scripts/check-code-doc-refs.sh` EXIT=0（ベースラインから増えていない）
  - `bash scripts/check-progress-log-index.sh` EXIT=0
  - `bash scripts/check-md-emphasis.sh docs/progress/M68-01-completion-report.md` EXIT=0（検出 0 行）
  - `cd web && pnpm exec vitest run`（recipeCopyText ・RecipeCopyMenu ・SetupTreeRow ・ComboTable ・ComboDetailPage ・GameUpdateCombosPage の 6 ファイル）EXIT=0、Test Files 6 passed (6)、Tests 77 passed (77)
- 関係するファイル:
  - /home/user/combomgr/web/src/features/combo/recipeCopyText.ts
  - /home/user/combomgr/web/src/features/combo/components/RecipeCopyMenu.tsx
  - /home/user/combomgr/web/src/features/combo/components/RecipeCopyButtons.tsx
  - /home/user/combomgr/web/src/features/setup/components/SetupAccordionItem.tsx
  - /home/user/combomgr/web/src/features/setup/components/SetupEditorHeader.tsx
  - /home/user/combomgr/web/e2e/m28-02c-game-update.spec.ts
  - /home/user/combomgr/web/e2e/m68-01-recipe-copy.spec.ts
  - /home/user/combomgr/docs/progress/M68-01-completion-report.md

---

## 取り込み結果（自動トリアージ）

- 集計: 高 3 ／ 中 3 ／ 低 6 ＝ 全 12 件。**採用 12 ／ 不採用 0**。**「高」指摘の不採用は 0 件**。再レビューの往復 0 回（上限 2）。
- 取り込みのコミット: `1b4c60c`（コード ・テスト ・ロケール）。文書は完了報告 §9。

| # | 指摘 | 判定 | 対応 |
|---|---|---|---|
| 高-1 | 段 (ii) を HEAD で満たす | 採用 | 取り込みの後（`1b4c60c`）に `make test-go-debug` ・`make test-web` ・`make e2e` を回し直し、常設の検査の全数を回した（完了報告 §9.1 ・§9.2） |
| 高-2 | 失効した注記 3 か所 | 採用 | 3 か所を直した。同じ型の注記（今の［コピー］を現在形で書いたもの）をさらに 3 か所見つけて直した（`ComboTable.tsx:92` ・`ComboTableRow.tsx:66` ・`GameUpdateCombosPage.tsx:163`。あわせて `GameUpdateCombosPage.test.tsx:180-181` ・`m28-02c` の題名と注記）。経緯の記述（「旧は…」）は変えていない |
| 高-3 | 開発者の手動確認 (a)〜(e) | 採用（開発者の手番） | 完了報告 §6 の依頼に、LAN の `http://` から ▾ のメニューの［この中身でコピー］も押す項目を足した |
| 中-1 | 語の割れが報告より広い | 採用 | 完了報告 §3.6 ・progress-log ・設計伝達レポート §4 に `setup.editor.copy`（セットプレイ編集の「コピー」）と、エディタの題名「コンボ新規登録（コピー元: #N）」を足し、設計卓の判断に回した（直していない＝語の決定は開発者 ・設計卓） |
| 中-2 | 安全でない文脈 × メニューの項目 | 採用 | **E2E (7) で再現した**（`writeText` を失敗させると、文字の部分は写るがメニューの項目からは何も写らない）。⇒ メニューの項目は `onSelect` で印を付け、`DropdownMenuContent` の `onCloseAutoFocus`（閉じてフォーカスが戻った後）でコピーを打つ形へ直した。(7) は緑。実機（LAN の別端末）での確かめは開発者の手番 |
| 中-3 | 変更統計を HEAD で取り直す | 採用 | 完了報告 §9.3 |
| 低-1 | 読み上げ名に見える文言を含める ・▾ に行の識別 | 採用 | 読み上げ名を「見える文言: 何をコピーするか」の形（`recipeCopy.nameFormat`）へ。▾ も「コピーする中身を選ぶ: コンボ #N のレシピ」 |
| 低-2 | ko の区切り | 採用 | ko を半角「 / 」へ。zh は全角「 ／ 」のまま（中国語の文では全角の斜線も普通に使うため） |
| 低-3 | 備考が「-」1 文字のとき | 採用 | 行を並べるときは空（空白だけ）かだけを見る。テスト 1 件を足した |
| 低-4 | E2E (5) の固定の待ち | 採用 | 外した |
| 低-5 | 破壊確認 2b のコマンド | 採用 | 完了報告 §5.3 に貼った |
| 低-6 | セットプレイの名前の代わりの文字が 2 系統 | 採用 | 口は呼び手から面の見える名前を受け取る（ツリー＝`setup.candidate.fallbackName` ／ 詳細＝`setup.unnamed`） |
