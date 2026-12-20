# 改善レーン 束 15 レビュー

対象: `git diff f303c5e..462c043`（5ec111e ・c56645d ・462c043）／ リポジトリ /home/user/combomgr ／ HEAD=462c043（レビューの前後で作業ツリーは clean のまま。`git status --porcelain` は 0 行）

> レビュアー＝`tacpendium-reviewer`（メイン会話の文脈を持たない新しい文脈・読み取り専用）。全数の E2E が単独で走っている間だったため、テスト ・E2E ・`make` ・`pnpm` ・`go test` は回さないよう頼んだ。以下は返ってきた本文（保存は呼び手）。末尾の「取り込み」の節だけ呼び手が書いた。

## 総評

要求の 4 項目（#1 ・#3 ・#4 ・#5）は、どれも要求どおりの形で入っています。高 ・中の指摘はありません。

- **#4**: 置き換えで意味が変わった所は見つかりませんでした。要求の本数（GET `/api/games/1/characters`）も、どの箇所も増えていません。
- **#3**: 後片付けの id は、すべての箇所で「遷移の確かめより前」に積まれています。afterEach はファイルの最上位に置かれ、すべてのテストに効きます。
- **#5**: 自己検査の陽性 ・陰性は、どちらも本当に区別できる対照になっています。
- **触ってはいけない面**: 0 行です。

指摘は 3 つの種類に分かれます。

- 取りこぼし: 自前に ryu を引く 19 本目（m24-06）が残っています。ryu を引数で渡す汎用のヘルパも spec ごとに残っています。
- 小さな表記: 不要になった `!`、空行が 2 行続く所。
- コメントの言い過ぎ: m21-05 で 1 か所。

もう 1 点、完了報告と progress-log の追記がこの範囲にありません。そのため段 (ii) の `EXIT=` を確かめられていません（制約事項を参照）。

## 設計準拠性レビュー結果（項目別に ◎/○/△/×）

| 項目 | 判定 | 根拠 |
|---|---|---|
| #1 ALLOW から VAL-C26 ・C27 を消す | ◎ | 消したのは 2 行だけです。`docs/design/06-validation.md` に両方の ID があることを確かめました（:8 の改訂履歴など）。`bash scripts/check-code-doc-refs.sh` は EXIT=0 で「ALLOW 表 6 件」（前は 8 件）。`scripts/` に VAL-C26 ・C27 は残っていません。 |
| #3 m38-01（4 か所） | ◎ | `completeNewComboSave` の 4 回の呼び出しすべてに `onCreated` が付いています。`onCreated` は `toHaveURL` の確かめより前に呼ばれます（`support/new-combo.ts:38-40`）。afterEach はファイルの最上位にあり、2 つの describe の両方に効きます。:117 は POST が飛ばないことを確かめるテストなので、対象外で正しいです。 |
| #3 m27-02b（5 か所） | ◎ | 中で積むのは 2 か所で、計 5 か所を覆います。1 つは `saveAndGetId` の中（呼び手 4 か所 :213/:234/:262/:337）、もう 1 つはテストの中に書かれた保存（:105-108）です。どちらも `expect(...).toBe(201)` の後に積んでいます。仮登録のテスト（:136 付近）は積んでいません。仮登録は VAL-C02 の対象外（§2.1）であり、要求の 5 か所にも入っていないので正しいです。テスト本体の `deleteCombo` は残っています。 |
| #3 m21-05:146 | ○ | 保存（:206）に `onCreated` が付き、画面での削除もそのまま残っています。ただしコメントの文言に 1 点あります（低-3）。 |
| #3 m12-06:26 | ◎ | `saveNewComboAndOpenDetail` に任意の `onCreated` を足し、そのまま `completeNewComboSave` へ渡しています。ほかの呼び手は 2 引数のままで、振る舞いは変わりません。末尾の削除も残っています。 |
| #4 置き換え 18 本 | ○ | 18 ファイルを照合しました。ryu と ken（m43-05 は ryu と cammy）を 1 本の一覧から引いていた所は、すべて `characterIdsOf`（GET 1 回）に置き換わっています。m43-12:236 は前が「`fixture()` の中で 1 回 ＋ `chars()` で 1 回」の 2 本、後も「`fixture()` の中で 1 回 ＋ `characterIdOf` で 1 回」の 2 本で、本数は変わりません。消した `chars()` ・`characters()` ・`ryu()` ・`type Char` は、そのファイルの中でほかに使われていないことを確かめました。`fetchCharacters` は m51-02b から import が外れただけで、m24-02 が今も使っているため残しておくのが正しいです。m20-04 の `CharacterJSON`（id ・code ・nameJa）は `Character` と同じ形なので、代入しても型は合います。取りこぼしは低-1 ・低-2 を参照。 |
| #4 `characterIdsOf` の新設 | ◎ | `charactersOf`（export しない）が一覧を 1 回だけ取り、そこから code ごとに引きます。`characterOf` もこの上に乗せ替えました。エラー文（`character ${code} not seeded`、ok でないときは本文）は前と同じです。 |
| #5 除外の正規表現 | ◎ | `\.fixture\.tsx?$` に変えました。`--self-test` は EXIT=0 で、陽性（`y.fixture.tsx` は除く）・陰性（`z.fixtures.tsx` は除かない）がどちらも ok です。陽性は旧い正規表現なら赤になり、陰性は「`\.fixture` だけ」のように広げすぎた形を捕まえます。どちらも対照として効いています。`SettingsSectionNetwork.fixture.tsx` を import しているのは `*.test.tsx` の 2 本だけです（`git grep` で確認）。本検査は EXIT=0 です。 |
| 触ってはいけない面 | ◎ | `git diff --stat f303c5e..462c043 -- docs internal web/src migrations .github .claude go.mod web/package.json` は 0 行です。変わったのは `scripts/` の 2 本と `web/e2e/` だけです。 |
| 新規ファイルに deletions が付いていないか（E-225） | ◎ | 新規ファイルはありません。 |
| 規約（import 順 ・typecheck:e2e） | 不明 | `pnpm typecheck:e2e` と `check-import-order.sh` は回していません（下の制約事項）。目で見た範囲で import の並び（`@playwright/test` → `./support/*`）に破綻はありません。e2e の tsconfig は `noUnusedLocals: false` なので、消し残しがあっても型検査は通ります。消し残しは grep で確かめ、見つかりませんでした。 |

## 設計準拠性以外の指摘事項

- 低-1（取りこぼし）: `web/e2e/m24-06-import-export-ux.spec.ts:31-40` の `ryuRecipe()` も ryu を自前に引いています。`CHARACTER_CODE = "ryu"` を経て `items.find((c) => c.code === CHARACTER_CODE)` で探す形です。直した 18 ファイルには入っていません。
- 低-2（同じ種類の残り）: ryu を引数で渡す、spec の中だけの汎用ヘルパが残っています。
  - `m55-01:30`（`character`）、`m55-04`、`m43-13`/`m43-14`/`m43-15`（`charId`）、`m24-01:22`、`m17-02:24`、`m17-03:24`
  - support 側にも重複が 1 つあります。`support/recipe-view.ts:13` の `characterIdByCode`（m58-01 ・m44-05 ・m24-03 ・m58-02 が使う）は、`characterIdOf` と同じ要求を送る 4 つ目のヘルパです。
- 低-3（コメントの言い過ぎ）: m21-05 のコメントの丸括弧の書き方です（下の推奨修正）。
- 低-4（表記）: 不要になった `!` と、2 行続く空行です。

## 推奨修正（優先度別）

- 高: なし
- 中: なし
- 低:
  - **低-1** `web/e2e/m24-06-import-export-ux.spec.ts:33-40`
    - 内容: 自前で ryu を引く箇所が残っています（`CHARACTER_CODE` を経て find する形）。
    - なぜ問題か: 「spec の中で自前に ryu を引く」に当てはまるのに、18 本に入っていません。束 14 が数えたときに、定数を挟んでいたため漏れたと見られます（推測）。followup を閉じても、同じ形が 1 本残ります。
    - 直し方の案: `const ryu = await characterOf(request, CHARACTER_CODE)` に置き換えます。要求は 1 本のままです。今回入れないなら、完了報告の §8 原稿で「19 本目として残す」と書きます。
  - **低-2** 上に挙げた汎用ヘルパ群と `support/recipe-view.ts:13` の `characterIdByCode`
    - 内容: 引数で code を受ける、キャラの id を引くヘルパが、spec ごと ・support に重複して残っています。
    - なぜ問題か: 束 14 の「ヘルパを 1 つにする」という目的からすると、まだ残りがあります。ただし「ryu を自前に引く」という本件の範囲の外とも読めます。
    - 直し方の案: 今回は直さず、完了報告の §8 に新しい原稿（例「spec の中の汎用キャラ引きと `characterIdByCode` の重複」・低）として書いておきます。
  - **低-3** `web/e2e/m21-05-keyboard-input.spec.ts:204-205`
    - 内容: コメント「下の画面での削除は主題の一部として残す(途中で落ちた回の残骸だけを拾う)」の丸括弧が、画面での削除の説明に読めます。しかし残骸を拾うのは afterEach です。しかも afterEach は成功した回にも走ります（画面での削除はゴミ箱へ入れるだけで、`purgeCombos` が完全に削除する）。もとのコメント（:213-214）は、画面での削除を「後始末」と書いていて、「主題の一部」とは書いていません。
    - なぜ問題か: テストは緑のまま通り、人が読む以外に気づく経路がありません。後の担当が「afterEach は失敗した回だけ」と誤読する恐れがあります。ただ、撤回済みの記述ではないので、高の型ではありません。
    - 直し方の案: 「下の画面での削除(後始末)はそのまま残す。afterEach は毎回走り、ゴミ箱に入った行も完全に削除する」と書き換えます。
  - **低-4** `web/e2e/combo-csv-io.spec.ts:44,116,157,174`、`web/e2e/moves-edit.spec.ts:41,76,88,106`、`web/e2e/m37-03-list-and-trash.spec.ts:18-19`
    - 内容: `characterOf` は null にならない型を返すので、`ryu!` の `!` が不要になりました。m37-03 は、型と関数を消した跡で空行が 2 行続いています。
    - なぜ問題か: 害はありません（e2e には eslint が無く、`tsc` は文句を言わない）。ただ、「null になりうる」と読み手に誤解させます。
    - 直し方の案: `!` を外し、空行を 1 行にします。

## 良かった点

- `characterOf` を `charactersOf` の上に乗せ替えました。これでエラー文と要求の本数を 1 か所で保ちつつ、複数キャラの版（`characterIdsOf`）を足せています。docstring に「`characterIdOf` を 2 回呼ぶと 2 本になる」と理由まで書いてあります。
- `saveNewComboAndOpenDetail` の `onCreated` を任意の引数にしました。既存の呼び手は変わらず、束 14 レビュー中-1 の「遷移の確かめより前に積む」をそのまま受け継いでいます。
- m27-02b は `saveAndGetId` の中で積むので、呼び手 4 か所を変えずに済んでいます。積むのは 201 を確かめた後なので、作れなかった id を積むこともありません。
- #5 の陰性対照に `.fixtures.tsx` を選んだので、正規表現を広げすぎたときに捕まえる対照として効いています。
- 触ってはいけない面が 0 行です。テスト本体の後始末と expect も変えていません。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認 ・パフォーマンス ・実機テストは別途実施が必要。
- 呼び手の指示により、テスト ・E2E ・`make` ・`pnpm` ・`go test` は一切回していません。そのため段 (ii) の各項目は確かめていません。
  - 対象: `go test -count=1 ./...`、`-tags=debug`、`pnpm test --run`、`pnpm lint`、`pnpm typecheck:e2e`、`make e2e`、#3 の `--repeat-each=2 --retries=0`、破壊確認 2 つ。
  - **不明**: 対象の範囲に完了報告（`docs/progress/*bundle-15*`）と progress-log の追記がありません。各コマンドの `EXIT=` と失敗件数を確かめられません。完了報告を書くときは、コマンドごとの `EXIT=` を出力つきで載せてください（AGENTS.md §8 の progress-log の追記も必須）。`tmp/stop-checks-result.md` は渡されていないので、SHA は突き合わせていません。
- 調べるだけの #2 は、コードの変更が無いのでレビューの対象外です（結果は完了報告に載るはずですが、その報告がこの範囲にありません）。
- 自分で回したもの:
  - `bash scripts/check-ui-japanese-literals.sh --self-test` → EXIT=0（追加の陽性 ・陰性を含め、全部 ok）
  - `bash scripts/check-ui-japanese-literals.sh` → EXIT=0
  - `bash scripts/check-code-doc-refs.sh` → EXIT=0（「結果: OK ・ALLOW 表 6 件」。一時ファイルは mktemp で作業ツリーの外。出力はスクラッチパッドへ）
  - そのほかは `git diff` ・`git show` ・`git log` ・`git grep` ・`grep` ・`sed -n` だけです。

---

## 取り込み（呼び手が記入・2026-12-01）

指摘＝高 0 ・中 0 ・低 4。**採用 3 ・不採用 1**（不採用は低-2。範囲の外なので原稿へ回した）。取り込みのコミット＝`16d9b5b`。

| 指摘 | 判断 | 内容 |
|---|---|---|
| 低-1 m24-06 の自前の ryu | 採用 | `ryuRecipe` の中の一覧の取得を `characterIdOf(request, CHARACTER_CODE)` に置き換えた（19 本目）。要求は 1 本のまま。束 14 が数えた「18 本」は `.code === "ryu"` の字面で、定数を挟んだこの形を拾っていなかった |
| 低-2 汎用のキャラ引きのヘルパの重複 | **不採用 → 原稿** | 「自前に ryu を引く」の外（code を引数で受ける汎用のヘルパ）。完了報告 §8 の原稿 1 へ |
| 低-3 m21-05 のコメント | 採用 | 「下の画面での削除(後始末)はそのまま残す。afterEach は成否に依らず毎回走り、ゴミ箱へ入った行も完全に削除する(画面での削除はゴミ箱へ送るだけ)」へ |
| 低-4 不要な `!` ・空行 | 採用 | `combo-csv-io` ・`moves-edit` の `ryu!.` を `ryu.` へ（計 8 か所）、m37-03 の空行を 1 行に |

**取り込みの後の確かめ**＝`pnpm typecheck:e2e` EXIT=0 ／ `check-import-order.sh` EXIT=0 ／ `make e2e-only P='m24-06 combo-csv-io moves-edit m37-03 m21-05'` EXIT=0 ・15 passed ・`purgeCombos` の警告 0。

**レビューの「不明」への答え**（段 (ii) の `EXIT=`）は完了報告 §6 に置いた。再レビューは回していない（往復の上限 2 回の内。取り込みは指摘の直し方どおり）。
