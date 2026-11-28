# M59-02 追補 A レビュー報告書

> レビュアー＝`tacpendium-reviewer`（fresh subagent・読み取り専用）。範囲＝`git diff 3faa4e0..4888c5d`（追補 A）。起動の前後で作業ツリーの指紋が一致した（`72b94d28…05de`）。**再レビューの往復の 2 回目**（初回＝`docs/progress/m59-02-review.md`。上限 2 に達した）。本文はレビュアーの返した全文を保存したもの。

## 総評

実装（`web/src/lib/api-error-message.ts`）は D-1386 の決め 1〜3 に沿っており、判定の筋も正しいと見ます。判定の順は「構造で持つ本文 → 届かない判定 → 本文の JSON → 元の message」です。fetch の失敗は `TypeError` で、かつ既知の文面のときだけ拾います。本文の無い 4xx は対象外です。`fetchJSON` ・`http-interceptor.ts` ・`common.error` の枠は変えていません。新規の spec `web/e2e/m59-02a-unreachable-message.spec.ts` は +63 行だけで、deletions はありません（E-225 の観点で問題なし）。破壊確認 §4.4-(3) も要求どおりの形で、赤 4 件と緑のまま 7 件＋本文のある誤りの件が示されています。

一方、文書の側に問題があります。
- 追補 A で失効した記述が、完了報告 ・設計伝達レポート ・progress-log の既存の索引行に残っています。
- 設計卓がそのまま写す DES-006 §11.3 の原稿で、「16 面」と書きながら並びが 15 項目です。
- 呼び出しの数（21 か所）が実際（23 か所）と合いません。
- 「本文のある 5xx（JSON でない文字列とも）は今のまま」は、`ApiError` の経路では事実と違います。
- 段 (ii) のうち常設の検査の全数が、追補 A では記録されていません。

コードを直す必要は低く、直す先は主に文書です。

## 設計準拠性レビュー結果（◎/○/△/×）

| 項目 | 判定 | 根拠 |
|---|---|---|
| 決め 1：共有の `apiErrorReason` で判定し、変わるのは本文の無い 5xx ・fetch の失敗だけ | ○ | `unreachableReason` は構造で持つ本文の後、JSON の取り出しの前に置かれている。`fetchJSON` の経路で本文のある誤り（JSON ・JSON でない文字列）は不変。ただし `ApiError` の経路では「JSON でない本文の 5xx」も届かない扱いになる（中-3） |
| 決め 2：5 言語の新キー、ja の文、状態の数があるときだけ（HTTP 500）、ja を空文字にしない | ◎ | `errors.unreachable` ・`errors.unreachableWithStatus` が 5 言語にある。ja は逐語どおり。fetch の失敗は状態の数なし。Vitest で ja が空でないことと他 4 言語が訳文であることを見ている |
| 決め 3：`fetchJSON` の message の形 ・本文のある誤りの経路 ・`common.error` の枠を変えない | ◎ | `git diff --stat 3faa4e0 -- web/src/lib/api-client.ts web/src/lib/http-interceptor.ts web/src/pages web/src/features` が空なのを自分で確かめた。`http-interceptor.ts:82,94` の `startsWith("HTTP 401")` ・`HTTP 428` は無変更 |
| 決め 4：追補の形、完了報告「追補 A」の節、16 面の一覧 | △ | §12 と 16 ファイルの表は正しい（grep で一致）。しかし「21 か所」は実際 23 か所。ほかの節に失効した記述が残る（高-1） |
| 決め 5：破壊確認 §4.4-(3) | ◎ | 判定を外すと 4 件が赤、http-interceptor の 401 の 7 件と本文のある誤りの件が緑。戻した後の `git status --short` も貼ってある |
| 決め 6：手動確認 (c) に (e) を足す | ○ | §12.6 はプレースホルダ（指示どおり指摘しない）。E2E の「詳細」で (e) の場面を見ている |
| 決め 7：設計伝達レポート §6 に DES-006 §11.3 の原稿、DES-005 §5.4 ・§5.13a に 1 行 | △ | 原稿と 1 行の文はある。ただし「16 面」の並びが 15 項目（中-1）。§1 の冒頭の要約が失効（高-2） |
| 段 (ii) の記録（rules-work-map §2.2 ・§2.4） | △ | Go(debug) ・Vitest ・E2E ・lint ・typecheck:e2e には EXIT= と件数がある。常設の検査の全数（§2.2「常に」）が追補 A では無い（中-4） |
| DoD §7.1-2「本文のある誤りの文面を変えていない」 | ○ | `fetchJSON` の経路は満たす。`ApiError` の経路の JSON でない本文は変わる（中-3） |

## 設計準拠性以外の指摘事項

1. **判定の正しさ（観点ごと）**
   - 5xx の正規表現 `/^HTTP (5\d\d)(?::\s*)?$/` を `trimEnd()` の後に当てている。拾うのは `HTTP 500:` ・`HTTP 500: ` ・`HTTP 500`（ApiError）だけで、`HTTP 5000` や本文付きは拾わない。正しい。
   - 4xx は対象外。`new Error("HTTP 404: ")` のテストもある。正しい。
   - TypeError は `instanceof TypeError` と文面の完全一致の両方で見ている。コードの不具合の TypeError を拾わない。正しい。`new Error("Failed to fetch")`（TypeError でない）を変えない既存のテストも筋が通っている。
   - **Go 側に「本文の無い 5xx」を意図して返す経路は無い**（`internal/` ・`cmd/` に `NoContent(5xx)` ・`http.Error(` ・`TimeoutHandler` は見当たらない）。したがって「本文の無い 5xx ＝届いていない」とみなすのは現状の実装では妥当。将来 Go 側がそうした応答を足すと文面が嘘になるので、DES-006 の原稿に前提として 1 文あってもよい（任意）。
   - **`ApiError` の形の判定には漏れの逆、つまり広く拾いすぎる場面がある**。`features/combo/api.ts:221` ・`setupApi.ts:39` は、本文が JSON でない（HTML の 502 等）ときも `body=null` ・message `HTTP 5xx` になり、本文の無い 5xx と区別できない。そのため「届かない」の文面になる。効くのはセットプレイの削除（`ComboDetailPage.tsx:136`）と、ゴミ箱の復元 ・完全削除。`res.json().catch(() => ({}))` も同じ。挙動として悪くはないが、文書の主張と違う（中-3）。
   - `fetchJSON` の経路では、JSON でない本文の 5xx（`HTTP 502: <html>…`）は今のまま生で出る。決め 1（本文のある誤りは一字も変えない）どおりなので問題ではない。2 つの経路で差があることだけ記録しておくとよい。
2. **16 面の数え方**
   - `grep -rln "apiErrorReason(" … | grep -v test | grep -v lib/api-error-message.ts` は 16 ファイルで、表と一致する。`usePermanentDelete.ts` ・`useRestoreCombo.ts` はコメントで「apiErrorReason で引く」と書くだけなので、`(` が付かず数に入らない。正しい。
   - 呼び出しの数は 23 か所（TrashListRow 2 ・PunishList 2 ・HiddenItemsPanel 2 ・ComboDetailPage 2 ・TrashComboDetailPage 2 ・IntakeHelperPage 2 ・ComboImportPage 2 ・残り 9 ファイル各 1）。報告の「21 か所」は誤り（中-2）。
   - `tagApiErrorReason` ・`presetErrorMessage` ・`classifySaveError` ・`materializeError` ・`MoveEditGrid` は `translateApiErrorCode` を直に呼ぶので、効く範囲の外。報告の「範囲の外」の記述と合う。
   - 「16 面」はファイルの数であり、画面の数ではない。同じ画面が 2 回数えられているところがある（PunishListPage と PunishList、ComboDetailPage と ComboDetailRecipe）。D-1386 の言う「16 面」と合わせているので可だが、表の見出しを「16 ファイル」と添えると誤読が減る（低-6）。
3. **枠と組み合わせた文**
   - ja の枠を全部引いて確かめた。不自然なのはヘルスチェックの「サーバー接続失敗: サーバに届きませんでした。…」だけで、報告 §12.7 と設計伝達レポート §4-2b に既に挙がっている。
   - 「書き出す対象を取得できませんでした: サーバに届きませんでした。…」は、「できませんでした」が 2 度続いてやや重い。ただ枠は変えない決めなので、記録だけでよい。
   - 保存の経路の既存の文「通信エラーが発生しました。」（`comboEditorSaveErrors.ts`）と、新しい「サーバに届きませんでした。…」で、同じ事象の言い方が揃っていない。「サーバ」と「サーバー」の表記揺れと並べて、設計卓の判断材料に足すとよい（低-3）。
4. **テスト**
   - `HiddenItemsPanel.test.tsx:222-223`（en）は `new Error("Failed to fetch")` で「Failed to remove: Failed to fetch」を期待している。TypeError でないので緑のままだが、実際の fetch の失敗（TypeError）では「Failed to remove: Could not reach the server. …」になる。このテストは今の実挙動と違う場面を固定している（低-2）。
   - Vitest で Node の `fetch failed` と、Firefox の末尾の句点なしの形を見ていない（低-4）。

## 推奨修正（優先度別）

- 高（M59完了前に修正必須）:
  - **高-1 完了報告に失効した記述が残る**（`docs/progress/M59-02-completion-report.md`）
    - §6 末尾「本文のある誤りの文面（`api-error-message.ts`）は差分に無い」は、追補 A で偽になった。直前の `git diff --stat ea97052` の写しも追補 A の前のもの（今は 28 files・+1349/−17）。「①②の時点の写し」と注記するか、追補 A の後の値に差し替える。
    - §7 (b) の結果の欄の「書き出す対象を取得できませんでした: HTTP 500: ［もう一度取得］」に、§4.2 にあるような「→追補 A で直った・撮影は追補 A の前」の注記が無い。
    - §11「`progress-log` の索引行: 追記済み（`1b07600`）」は追補 A の分をまだ含んでいない。冒頭の表の「コミット」の行と §10 にも、追補 A のコミット（`c56e20b` ・`e8cfd77` ・`4888c5d`）が無い。
  - **高-2 設計伝達レポートに失効した記述が残る**（`docs/handover/design-reports/20261118-m59-02-design-exceptions.md`）
    - 冒頭の要約「§1 は `DES-005` §5.8 ・§5.13a への as-built の反映である（§6）」は、§1-3（DES-006 §11.3）が加わって不正確になった。
    - 冒頭の表の「Plan の承認」行の「§9.4-3＝設計卓の推し（③の持ち帰りで今回は使っていない）」は、追補 A でその推しの文面を使ったので失効している。
    - §4-2 の「ただし失敗の理由の『HTTP 500:』は §4-1 の追補で直る」は、もう直っているので過去形にする。
  - **高-3 progress-log の既存の索引行が失効している**（`docs/progress/progress-log.md:2666-2671`）
    - 見出しの「③は設計卓へ持ち帰り」、横断課題の (1)「追補で受ける」と (2)「それまで書き出しの失敗の理由は『HTTP 500:』の形で出る」が失効している。既存行は編集しない規則なので、Phase D で足す追補 A の新しい索引行で、この 3 点を上書きすると明記する。ほかに、効く 16 ファイル、`combo-list-fetch-error-empty-message` の解消、段 (ii) の数（Vitest 4869 ・E2E 645）も書く。
    - なお `check-progress-log-index.sh` は追補 A の行が無くても EXIT=0 だった（自分で回した）。機械では見つからないので、手で確かめる必要がある。
- 中（M60着手と並行可）:
  - **中-1** 設計伝達レポート §6 の DES-006 §11.3 の原稿は「効く経路＝`apiErrorReason` を呼ぶ 16 面」と書くが、並びは 15 項目しかない（`PunishList.tsx`＝確定反撃の一覧の部品の非表示 ・解除のトーストが抜けている）。設計書へそのまま写される文なので、§1-3 の 16 項目の並びに合わせる。
  - **中-2** 「16 ファイル ・呼び出しは 21 か所」（完了報告 §12.4 ・設計伝達レポート §1-3）は、実際には 23 か所。
  - **中-3** 設計伝達レポート §1-3「持たせなかった分岐」の「本文のある 5xx（JSON ・JSON でない文字列とも）は今のまま」は、`fetchJSON` の経路でしか成り立たない。`ApiError` の経路（`requestJSON` ・`setupApi` ・ゴミ箱の復元 ・完全削除）では、JSON でない本文の 5xx も `HTTP 5xx` になって「届かない」の文面になる。効く場面はセットプレイの削除とゴミ箱の 2 操作。直し方は 2 つ考えられる。
    - (a) 文書を実態に合わせ、「ApiError の経路では JSON でない本文は本文の無いものと区別できない」と書く。DES-006 の原稿にも 1 文足す。
    - (b) 挙動を `fetchJSON` に揃える。ただし ApiError の作り（`body` を null に畳む）に触ることになり、範囲が広がる。

    推奨は (a)。完了報告 §12.5 の「本文のある誤り（JSON ・JSON でない本文 ・構造で持つ本文）は今のまま」というテストの説明も、`fetchJSON` の形に限ると添える。
  - **中-4** 段 (ii) の常設の検査の全数（rules-work-map §2.2 の「常に」の行。1 本目は `check-artifact-integrity.sh`）が、追補 A（HEAD `c56e20b` 以降）で記録されていない。完了報告を入力に取る検査を書き終えた後に回し直した記録も無い。私が HEAD `4888c5d` で 12 本を回すと全て EXIT=0（下の制約事項）だったが、完了報告には製造自身の出力を貼る。
- 低（将来対応）:
  - **低-1** `api-error-message.ts:30` のコメント「★M59-02 追補 A(D-1386): 選択ゼロの書き出しダイアログの全件の取得の失敗(M59-02 で足した 16 面目)」は、②（`f2cd6a0`）で足した経路を追補 A の分として書いている。「M59-02 ②」とするのが正確。
  - **低-2** `web/src/features/punish/components/HiddenItemsPanel.test.tsx:222-223` は実挙動と違う場面を固定している（上の 4）。`TypeError` にして新しい文面を期待するか、コメントで意図を書く。
  - **低-3** 保存の経路の「通信エラーが発生しました。」と読み込みの経路の「サーバに届きませんでした。…」で、同じ事象の文面が揃っていない。設計伝達レポート §4-2b の気づきに足す。
  - **低-4** Vitest に Node の `fetch failed` と、Firefox の句点なしの形のケースを足すと、正規表現の一覧が全部固定される。
  - **低-5** 一覧の表で「一覧の部品」と書いているところ（設計伝達レポート §1-3 ほか）は、コンボ一覧と紛らわしい。「確定反撃の一覧の部品」とする。
  - **低-6** 「全 16 面」はファイルの数である旨を表の見出しに添える（同じ画面が 2 回数えられているため）。

## 良かった点

- 着手前に、本文の無い 500 を実物（Vite を何も待ち受けていないポートへ向けて curl）で確かめ、Vite の版（6.4.5。`node_modules` の版を見て一致を確かめた）まで記録している。指示書 §9.1 と、初回のレビューの持ち越しを確実に閉じた。
- `TypeError` と文面の完全一致の両方で見る作りにしたので、コードの不具合を「届かない」と言わない。「キーが引けないときは元の message へ落ちる」という情報を捨てない作りも保っている。
- 構造で持つ本文を先に見る順にしたので、ApiError の本文のある誤りの経路は前後で変わらない。テストもこの順を見ている。
- 破壊確認で、赤と緑の内訳が 1 件ずつ見える形で貼ってあり、戻した後の状態も示してある。
- E2E はサーバを止めず、route で取得だけを失敗させる設計にしている（共有スタックへの配慮）。一覧のほかに「詳細」でも確かめていて、決め 6 の (e) の場面に対応する。
- ヘルスチェックの枠の重なりと「サーバ」と「サーバー」の揺れを、自分から気づきとして挙げている。

## 制約事項

- 本レビューは、コード上で判定できる範囲だけを対象にした。実際の動作確認、パフォーマンス、実機（Firefox ・Safari の TypeError の実際の文面を含む）での確認は別途必要。
- 開発者の手動確認 (c) (e)（完了報告 §12.6）は未実施の前提で見ており、指摘していない。
- E2E の全数、Go の全数、Vitest の全数は回していない。製造の記録（Go(debug) EXIT=0・73 ok ／ Vitest 4869 passed ／ E2E 645 passed ／ lint ・typecheck:e2e EXIT=0）は、出力の写しとして見ただけ。
- `tmp/stop-checks-result.md` の HEAD は `4888c5d` で、レビューの対象の HEAD と一致する（緑・13 本。完了報告には貼られていない）。
- 作業ツリーは変更していない。レビューの前後とも `git status --short` は空。
- 自分で回したもの（コマンドと EXIT=）:
  - `pnpm exec vitest run src/lib/api-error-message.test.tsx src/lib/http-interceptor.test.ts src/lib/api-client.test.ts src/locales src/features/punish/components/HiddenItemsPanel.test.tsx` → EXIT=0 ／ Test Files 11 passed ／ Tests 127 passed（失敗 0）
  - `pnpm typecheck:e2e` → EXIT=0
  - `bash scripts/check-artifact-integrity.sh` EXIT=0 ／ `check-import-order.sh` EXIT=0 ／ `check-enum-sync.sh` EXIT=0 ／ `check-browser-storage-keys.sh` EXIT=0 ／ `check-ui-japanese-literals.sh` EXIT=0 ／ `check-code-doc-refs.sh` EXIT=0 ／ `check-progress-log-index.sh` EXIT=0 ／ `check-completion-report-md-emphasis.sh` EXIT=0 ／ `check-md-emphasis.sh` EXIT=0 ／ `check-doc-refs.sh` EXIT=0 ／ `check-stop-discipline.sh` EXIT=0 ／ `check-doc-inventory.sh` EXIT=0（いずれも HEAD `4888c5d`）
  - 読み取りだけ: `git log` ・`git diff --stat 3faa4e0..HEAD` ・`git diff --stat 3faa4e0 -- web/src/lib/api-client.ts web/src/lib/http-interceptor.ts web/src/pages web/src/features`（空）・`grep -rln/-rc "apiErrorReason("`（16 ファイル ・23 か所）
- 不明: `rules-machine-checks.md` の表の全数（22 本）のうち、上に挙げた 12 本以外（`check-actions-sha-pin` ・`check-derived-docs` 等）は回していないため、追補 A の後の状態は判断できない。
