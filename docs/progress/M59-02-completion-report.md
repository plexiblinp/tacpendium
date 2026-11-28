# M59-02 完了報告——一覧まわりの小さな直し（①比較のモーダルのページ送り ・②書き出しの取得の失敗 ・③届かないときの文面＝追補 A）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M59-02-list-surroundings-small-fixes.md` v1.0.0 |
| ブランチ | `claude/adoring-galileo-7auqwc`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `ea97052` |
| コミット | ① `0a419c1` ／ ② `f2cd6a0` ／ E2E ・撮影 `ae5c93b` ／ 初回の取り込み `022f41d` ／ **追補 A** `c56e20b`（実装）・`e8cfd77` ・`4888c5d`（報告）・`4c13ff1`（追補 A のレビューの取り込み）／ 以降は §10 ・§12.8 |
| 作成 | 製造担当（Claude Code）/ 2026-11-18 |

---

## 1. 要約

- **①比較の「コンボを追加」モーダルにページ送りを置いた。** 一覧と同じ部品 `ComboListPagination` を、口を変えずにそのまま使う（件数のプルダウン 50 ／ 100 ／ 200 ／ 500・既定 100 ・「全 N 件中 a〜b 件を表示」・前へ ／ 番号 ／ 次へ）。**ページと件数はモーダルの中の状態**（URL ・ブラウザストレージに書かない）。**キャラを変える ・開き直す ・件数を変えると 1 ページ目に戻る。** 101 件目以降も候補に出る。
- **②書き出しダイアログ（選択ゼロ）の全件の取得を、対象の行に出すようにした。** 取得中は「対象の件数を数えています…」（旧＝「全 0 件」）、失敗したら `role="alert"` で「書き出す対象を取得できませんでした: {理由}」と［もう一度取得］を出す。出力ボタンはどちらの間も押せない。**選択があるときは今のまま。**
- **③一覧の取り直しの失敗の文面は、撤退条件 §9.3-2 に当たり、設計卓へ持ち帰った**（開発者の決定）。**→ 設計卓の決め `D-1386` を受けて「追補 A」で直した（§12）。** 共有の `apiErrorReason` で、本文の無い 5xx と fetch の失敗を「サーバに届きませんでした。…」にした（16 面に効く）。
- **Go ・マイグレ ・API ・スキーマ ・ブラウザストレージ ・書き出しの上限 ・一覧 ・マイコンボのページ送りは変えていない**（§6）。

## 1.1 Plan の承認（開発者の回答の引用）

Plan の段で AskUserQuestion で聞き、次の回答を得た（2026-11-18）。

| 問い | 回答 |
|---|---|
| §9.4-1：モーダルの件数の選択肢と既定 | 「一覧と同じ（推奨）」 |
| §9.4-2：書き出しの失敗の出し方 | 「対象の行に出す（推奨）」（先に「書き出しゼロの全件の取得とはどういう状況ですか？」と問われ、説明してから聞き直した） |
| §9.4-3：届かないときの文面 | 「設計卓の推し（推奨）」 |
| §9.3-2：③の範囲（共有の `apiErrorReason` で直すか ・一覧だけに閉じるか） | 説明と放置したときのリスクを問われて答えた後、「**設計卓へ持ち帰るのでプロンプトをください。追補とし結果は渡すので先に①、②だけ進めてもらいたい**」 |

その後、Plan（ExitPlanMode）が承認された。設計卓へ渡すプロンプトはチャットで渡した（要旨は §8）。

## 2. §3.3 着手前の確認の結果

1. **①モーダルの取得**
   - `AddComboToCompareModal` は `useCombos({ characterId })` だけを送っていた。`limit` が無いため BE の既定 100 件で切れる。並びは BE の既定（`resolveSortClause` の `default`＝始動技 ほか、第 2 キー `id ASC`。`internal/repository/combo/repository.go:744`・`:792`）。
   - **`ComboListPagination` は props だけで動く**（`page` ・`pageSize` ・`total` ・2 つのコールバック）。URL と結んでいるのは呼び出し側（一覧 ・マイコンボ）だけである。⇒ **撤退条件 §9.3-1 には当たらない。** 口を足さずに置けた。`showSummary` は既定（true）のまま使い、全件数を出す。
   - 器の `max-w-2xl` の中で、幅 390 でも横へ溢れない（E2E で `pageOverflowsHorizontally` が false。撮影 `a-modal-page2-390.png`）。
2. **②書き出しの全件の取得**
   - 取得は呼び出し側が持つ（`ComboListPage.tsx` ・`MyComboPage.tsx` の `exportAllQuery`＝`limit=1000` ・`offset=0`。ダイアログが開いていて選択ゼロのときだけ有効）。`ExportDialog` は `comboIds` しか受け取らず、取得中も失敗も「全 0 件」と出していた。出力ボタンは `comboIds.length === 0` で押せず、理由は出なかった。
   - 選択があるときは全件の取得をしない（`enabled` が false）。⇒ 本サブでも触らない。
3. **③誤りの文面を作る場所**
   - `fetchJSON`（`web/src/lib/api-client.ts`）が `HTTP ${status}: ${body}` の Error を投げる。共有の `apiErrorReason`（`web/src/lib/api-error-message.ts`）は、本文が JSON でなければ message をそのまま返す。⇒ 本文が空だと「HTTP 500: 」になる。
   - 本文の無い 500 を出すのは、開発用の Vite の proxy の誤りの処理である（Vite 6.4.5 の `proxy.on("error")` が `res.writeHead(500, {"Content-Type":"text/plain"}).end()` を返す。`web/node_modules/vite/dist/node/chunks/dep-CkSfqg8D.js:35062`）。**ソースで確かめた。サーバを止めた実物の確認は、③の追補の着手時に行う。**
   - 配布物でサーバに届かないとき、`fetch` は `TypeError` を投げる。今の文面は「エラーが発生しました: Failed to fetch」（ブラウザの英語の文）である。
   - **`apiErrorReason` の呼び手は約 15 画面**（一覧 ・マイコンボ ・詳細 ・詳細のレシピ ・エディタの読み込み ・ゴミ箱の一覧の行 ・ゴミ箱の詳細 ・設定 ・ヘルスチェック ・確定反撃の一覧の画面 ・一覧の部品 ・非表示の欄 ・検索 ・他から引っ越し ・CSV 取込）。⇒ **撤退条件 §9.3-2 に当たる。** Plan の段で止め、開発者が持ち帰りを選んだ。
4. **既存のテストの前提**: `AddComboToCompareModal.test.tsx`（`useCombos` を `expect.objectContaining({ characterId })` で見る＝`limit` ・`offset` を足しても通る）・`ComparePage.character.test.tsx` ・`ExportDialog.test.tsx`（`allFetch` を渡さない既存のケースは今の動きのまま）。E2E は `m17-05b-export-flow` ・`m24-03-recipe-readability`（追加モーダル）・`character-default` ・`m56-04-combo-list-pagination`。**常設の golden**（`SUPP-001` §5.5.9）は一覧の出力を見る。本サブは一覧の出力を変えていない。
5. **段 (ii) の基準値**: 編集の前に取り終えた（§5.1）。

## 3. 作業の種類 ・触る面 ・回したテスト（`rules-work-map.md` §1.1）

- 触る面＝**画面**（`web/src/`）＋ **E2E spec を足す**（`web/e2e/`）。Go ・API ・マイグレには触れていない。
- 段 (i)＝`make test-web-related`（触ったファイル）・触った画面の E2E（`make e2e-only`）・`check-import-order.sh` ・`check-enum-sync.sh` ・`check-browser-storage-keys.sh` ・`pnpm typecheck:e2e`。
- 段 (ii)＝Go の全数（debug タグ）・Vitest の全数 ・`pnpm lint` ・`pnpm typecheck:e2e` ・E2E の全数（単独で回した）・常設の検査。

## 4. 実装の要点

### 4.1 ①比較のモーダルのページ送り（`web/src/features/combo/components/AddComboToCompareModal.tsx`）

- `page`（1 始まり）・`pageSize`（既定 `DEFAULT_PAGE_SIZE`＝100）を `useState` で持つ。
- 取得は `useCombos({ characterId, limit: pageSize, offset: pageOffset(page, pageSize) })`。`pagination.ts` の `pageOffset` ・`clampPage` ・`DEFAULT_PAGE_SIZE` をそのまま使う（新しい関数は作っていない）。
- 1 ページ目へ戻す場面＝開き直し（既存の立ち上がりエッジの effect の中）・キャラの変更（`handleCharacterChange`）・件数の変更。**件数は開き直しても保つ**（推測: 一覧も件数を保つため。モーダルを閉じると状態は残るが、URL ・ストレージには残らない）。
- 応答の `total` より先のページは、effect で `clampPage` により 1 ページ目へ寄せる。
- ページ送りは候補の一覧の下、スクロール枠（`max-h-[60vh]`）の外に置いた。⇒ 長い一覧の末尾までスクロールしなくても送れる。
- **`keepPreviousPage`（前のページの候補を残す）は使わなかった。** 理由＝残すと、キャラを変えた直後に前のキャラの候補が「読み込み中」を出さずに並び、押すと別のキャラのコンボを足せてしまう。ページを送るときは一瞬「読み込み中」が出る（候補の数は最大 500 件で、一覧のような表の高さの跳ねは小さい）。
- `currentIds`（既に比較にあるコンボ）の扱いは変えていない。ページをまたいでも id で判定する。

### 4.2 ②書き出しダイアログ（`ExportDialog.tsx` ・`ComboListPage.tsx` ・`MyComboPage.tsx`）

- `ExportDialog` に任意の prop `allFetch?: { isLoading; error; onRetry }` を足した（名前は推測で決めた）。**渡さなければ今の動きのまま**（既存のテストとほかの呼び手を壊さない）。
- 呼び出し側の 2 面は、**選択ゼロのときだけ**次を渡す。選択があるときは `undefined` である。
  - `isLoading: exportAllQuery.isFetching && !exportAllQuery.data`
  - `error: exportAllQuery.error`
  - `onRetry: () => void exportAllQuery.refetch()`
  - `isPending` ではなく `isFetching` で見る理由＝取得はダイアログが開いているときだけ有効であり、閉じている間の「まだ無い」を取得中と数えないため。
- 対象の行（`DialogDescription`）:
  - 取得中 → `export.dialog.targetCounting`「対象の件数を数えています…」
  - 失敗 → `role="alert"` の枠の中に `export.dialog.targetFetchFailed`「書き出す対象を取得できませんでした: {{reason}}」（理由は既存の `apiErrorReason`）と［もう一度取得］（`export.dialog.retryFetch`）
  - 成功 → 今の `targetAll`
- 出力ボタンの `disabled` に `allFetchLoading || allFetchFailed` を足した（今の `comboIds.length === 0` と重なるが、条件を明示した）。
- **失敗が出るまでに約 7.6 秒かかる**（実測。§7）。アプリの `QueryClient` は 401 ・428 以外を 3 回まで再試行する（`web/src/main.tsx:30`）。⇒ その間は「数えています…」が出たままになる。今の既定の動きであり、変えていない。
- **★サーバに届かないときの理由は「HTTP 500:」の形のまま出る**（③の持ち帰りのため。撮影 `b-export-fetch-failed-1280.png`）。③の追補で `apiErrorReason` が直れば、ここにも効く。**→ 追補 A で直った（§12。書き出しダイアログは 16 面の 1 つ）。撮影は追補 A の前のもの。**

### 4.3 ロケール

新しいキー 3 つ（`export.dialog.targetCounting` ・`targetFetchFailed` ・`retryFetch`）。ja ・en は直接足した。zh-Hans ・zh-Hant ・ko は `scripts/locale-merge.mjs` で入れた（3 言語とも EXIT=0 ・「合計 2068 ／ ja 2068」）。

## 5. テスト

### 5.1 段 (ii) の基準値（編集の前・HEAD `ea97052`）

```text
make test-go-debug  → EXIT=0 ／ "--- FAIL" 0 件
make test-web       → EXIT=0 ／ Test Files 332 passed (332) ／ Tests 4852 passed (4852)
make e2e            → EXIT=0 ／ 639 passed (13.5m)
```

### 5.2 足したテスト

| 対象 | テスト |
|---|---|
| Vitest ① `AddComboToCompareModal.test.tsx`「ページ送り(M59-02)」7 件 | 既定は limit=100 ・offset=0 で全件数を出す ／ 2 ページ目へ送ると 101 件目が出る ／ 件数の切り替えで limit が変わり 1 ページ目（選択肢は 50 ・100 ・200 ・500）／ キャラを変えると 1 ページ目 ／ 開き直すと 1 ページ目 ／ 既に比較にあるコンボは 2 ページ目でも押せない ／ **取得中の場面**（読み込み中を出し、ページ送りは描かない＝`E-953`） |
| Vitest ② `ExportDialog.test.tsx`「全件の取得の状態(M59-02)」4 件 | 取得中（「0 件」を出さず、ボタンが押せない）／ 失敗（`role="alert"`・理由 ・［もう一度取得］で `onRetry`）／ 成功（「全 5 件」・押せる）／ 選択があるときは取得の状態を見ない |
| E2E `web/e2e/m59-02-compare-modal-pagination.spec.ts` 2 件 | 幅 1280 ・390 で、比較 →［コンボを追加］→ 全件数「全 101 件中 1〜100 件」→ 2 ページ目（「101〜101」・1 件）→ 2 ページの和が作った 101 件と一致 → 横へ溢れない → 候補を追加して URL の `ids` に入る。下ごしらえ＝`elena` に API で 101 件（他の spec が `elena` を使っていないことを grep で確かめて選んだ＝`E-232`）。撮影は `M59_02_SHOTS=1` のときだけ（`E-967`） |

### 5.3 段 (i) の E2E

```text
M59_02_SHOTS=1 make e2e-only P="m59-02 m17-05b m24-03 character-default m56-04"
EXIT=0
  13 passed (55.3s)
```

### 5.4 破壊確認（§4.4）

**(1) モーダルのページ送りを外す**（取得の `limit` ・`offset` を外して `{ characterId }` に戻す）:

```text
EXIT=1
       × 100 件を超えるとき、2 ページ目へ送ると 101 件目が候補に出る 165ms
       × 件数を切り替えると limit が変わり 1 ページ目に戻る 173ms
       × キャラを変えると 1 ページ目に戻る 112ms
       × 閉じて開き直すと 1 ページ目に戻る 224ms
       × 既に比較にあるコンボは 2 ページ目でも選択済みで押せない 173ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 6 ⎯⎯⎯⎯⎯⎯⎯
```

（6 件目は「既定は 100 件(limit=100 ・offset=0)で取り、全件数を出す」。）

**(2) 書き出しの失敗の表示を外す**（`allFetchFailed` を常に false）:

```text
EXIT=1
       × 失敗したら理由と［もう一度取得］を対象の行に出し、押すと onRetry を呼ぶ 25ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
      Tests  1 failed | 29 passed (30)
```

**(3) 本文の無い応答の判定を外す**: 当初は対象外とした（③の持ち帰り）。**→ 追補 A で行った（§12.4）。**

戻した後の `git status --short`（2 回とも同じ。未追跡は当時まだコミットしていなかった本サブの新しい spec）:

```text
?? e2e/m59-02-compare-modal-pagination.spec.ts
```

### 5.5 段 (ii)

HEAD `ae5c93b` で、他と並べずに順に回した（`make e2e` は単独）。

```bash
make test-go-debug > tmp/m59-02/ii-go.txt 2>&1; echo "EXIT=$?"
grep -cE "^--- FAIL" tmp/m59-02/ii-go.txt
make test-web > tmp/m59-02/ii-web.txt 2>&1; echo "EXIT=$?"
(cd web && pnpm lint; echo "EXIT=$?"; pnpm typecheck:e2e; echo "EXIT=$?")
make e2e > tmp/m59-02/ii-e2e.txt 2>&1; echo "EXIT=$?"
```

```text
make test-go-debug   → EXIT=0 ／ "--- FAIL" 0 件 ／ "ok" の行 73
make test-web        → EXIT=0 ／ Test Files 332 passed (332) ／ Tests 4863 passed (4863)（基準値 4852 ＋ 本サブの 11）
pnpm lint            → EXIT=0
pnpm typecheck:e2e   → EXIT=0
make e2e             → EXIT=0 ／ 641 passed (12.5m)（基準値 639 ＋ 本サブの 2）
```

常設の検査（段 (i) の後・HEAD `f2cd6a0` の作業ツリー）:

```text
check-artifact-integrity EXIT=0
check-import-order EXIT=0
check-browser-storage-keys EXIT=0
check-ui-japanese-literals EXIT=0
check-code-doc-refs EXIT=0
check-enum-sync EXIT=0
```

**取り込みの後（HEAD `022f41d`。取り込みはコメント ・E2E の主張だけ）に Vitest ・E2E の全数を回し直した。** Go は取り込みで触れていない（`git diff --stat a07d901 022f41d -- '*.go'` は空）。

```text
make test-web   → EXIT=0 ／ Test Files 332 passed (332) ／ Tests 4863 passed (4863)
make e2e        → EXIT=0 ／ 641 passed (12.2m)
pnpm lint → EXIT=0 ／ pnpm typecheck:e2e → EXIT=0 ／ make e2e-only P="m59-02 m24-03 m56-04" → EXIT=0 ・8 passed
```

**常設の検査の全数**（`rules-machine-checks.md` の表から、リリース系 5 本を除く 22 本。HEAD `1b07600`＝Phase D の後。レビュー 中-2）:

```bash
grep -oE "check-[a-z0-9-]+\.sh" docs/process/rules-machine-checks.md | sort -u | grep -vE "check-release-archive|check-release-extraneous|check-manual-images|check-dist-readme|check-release-version" > tmp/m59-02/checks-list.txt
for c in $(cat tmp/m59-02/checks-list.txt); do bash scripts/$c > tmp/m59-02/final-$c.txt 2>&1; echo "$c EXIT=$?"; done
```

```text
check-actions-sha-pin.sh EXIT=0
check-artifact-integrity.sh EXIT=0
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

完了報告を入力に取る検査は、本報告を書き終えた後にもう一度回した（§11 の末尾）。

## 6. 変更していないもの・変更の統計

```text
$ git diff --stat ea97052 -- internal/ cmd/ migrations/ go.mod web/package.json docs/design docs/handover
（出力なし）
```

```text
$ git diff --stat ea97052   # ★①②の時点（HEAD ae5c93b）の写し。追補 A の後の統計は §12.8
 docs/progress/M59-02-shots/a-modal-page1-1280.png  | Bin 0 -> 126411 bytes
 docs/progress/M59-02-shots/a-modal-page1-390.png   | Bin 0 -> 85408 bytes
 docs/progress/M59-02-shots/a-modal-page2-1280.png  | Bin 0 -> 79326 bytes
 docs/progress/M59-02-shots/a-modal-page2-390.png   | Bin 0 -> 44888 bytes
 .../M59-02-shots/b-export-after-retry-1280.png     | Bin 0 -> 94013 bytes
 .../M59-02-shots/b-export-counting-1280.png        | Bin 0 -> 118930 bytes
 .../M59-02-shots/b-export-fetch-failed-1280.png    | Bin 0 -> 96175 bytes
 web/e2e/m59-02-compare-modal-pagination.spec.ts    |  94 ++++++++++++++++
 .../combo-io/components/ExportDialog.test.tsx      |  67 +++++++++++
 .../features/combo-io/components/ExportDialog.tsx  |  67 ++++++++++-
 .../components/AddComboToCompareModal.test.tsx     | 123 +++++++++++++++++++++
 .../combo/components/AddComboToCompareModal.tsx    |  47 +++++++-
 .../features/mycombo/components/MyComboPage.tsx    |  12 ++
 web/src/locales/en.json                            |   3 +
 web/src/locales/ja.json                            |   3 +
 web/src/locales/ko.json                            |   3 +
 web/src/locales/zh-Hans.json                       |   3 +
 web/src/locales/zh-Hant.json                       |   3 +
 web/src/pages/ComboListPage.tsx                    |  12 ++
 19 files changed, 429 insertions(+), 8 deletions(-)
```

- 新規ファイルは spec 1 本と撮影 7 枚で、どれも `+` だけである（`E-225` の観点で読んだ）。deletions 8 行は既存のファイルの書き換え（モーダルの取得 ・ダイアログの対象の行 ・ボタンの `disabled`）である。
- 一覧 ・マイコンボのページ送り（`ComboListPagination.tsx` ・`pagination.ts`）・本文のある誤りの文面（`api-error-message.ts`）は差分に無い。**→ ①②の時点の記述。`api-error-message.ts` は追補 A で変えた（本文の無い 5xx ・fetch の失敗だけ。§12）。`pagination.ts` ・`ComboListPagination.tsx` は初回の取り込みで godoc だけ直した。**

## 7. 開発者の手動確認（§7.1-4）

Playwright で E2E と同じ使い捨てのスタックを操作し、撮影した（置き場 `docs/progress/M59-02-shots/`）。**開発者自身の目での確認は、受理の手番でお願いしたい。**

| # | 確認 | 結果 | 撮影 |
|---|---|---|---|
| (a) | 比較のモーダルで 2 ページ目へ送れて、全件数が出る | 出る（「全 101 件中 1〜100 件を表示」→「101〜101」） | `a-modal-page1-1280.png` ・`a-modal-page2-1280.png` |
| (b) | サーバに届かないとき、書き出しダイアログに理由と［もう一度取得］が出る | 出る。**全件の取得だけを本文の無い 500 で失敗させて確かめた**（サーバを止めると一覧そのものが取れず、ダイアログを開くボタンが押せないため）。取得中は「対象の件数を数えています…」、**7,587 ms 後**（要求 4 回＝再試行 3 回）に「書き出す対象を取得できませんでした: HTTP 500: ［もう一度取得］」、出力ボタンは押せない。［もう一度取得］で成功に切り替えると「現在のフィルタ結果 全 1 件を対象に書き出します」。**→ 理由の「HTTP 500:」は追補 A で「サーバに届きませんでした。…（HTTP 500）」へ直った（§12）。撮影は追補 A の前のもの** | `b-export-counting-1280.png` ・`b-export-fetch-failed-1280.png` ・`b-export-after-retry-1280.png` |
| (c) | サーバを止めて一覧を取り直すと、届かない旨の文面が出る | 当初は対象外（③の持ち帰り）。**→ 追補 A で対象になった（§12.5。(e) も足した）** | — |
| (d) | スマホ幅でモーダルが使える | 使える（幅 390。横へ溢れない＝E2E で判定。2 ページ目へ送り、候補を追加できた） | `a-modal-page1-390.png` ・`a-modal-page2-390.png` |

(b) の撮影に使った spec はコミットしていない（撮影の後に消した。`git status --short` で確かめた）。

### 7.1 開発者の確認（2026-11-18・追補 A の後のブランチを手元の dev 環境で）

開発者が手元で確かめ、チャットで結果を返した（下はその要旨。手順は製造がチャットで渡した）。下ごしらえ＝エレナに API で 101 件（id 916〜1016）。

| # | 結果（開発者の回答） | 補足 |
|---|---|---|
| (a) 比較のモーダルのページ送り | **OK** | `/compare?ids=916` から |
| (b) 書き出しダイアログの取得の失敗 | **OK** | 開発者の観察＝「ダイアログを開いた状態でサーバを止めると、そのダイアログにはエラーが出ない。開き直すと 8 秒ほどで出る」。⇒ **意図どおり**（全件の id は開いたときに 1 回だけ取り、開いている間は取り直さない。開いたまま［書き出しを実行］を押すと、書き出しの要求そのものが失敗して既存の失敗のトーストが出る） |
| (c) 一覧の取り直しの失敗 | **OK**（代わりの手順で） | **最初の手順（バックエンドを止めて F5）では「読み込み中」のまま何も出なかった。** 原因は M59-02 の外＝アプリの入口のゲート（`web/src/App.tsx:17-26`）の既存の作り（下の注）。⇒ 「F5 をせず、一覧のキャラを切り替えて取り直す」手順に替えて確かめ、届かない旨の文面が出た |
| (d) スマホ幅 | **OK** | 幅 390 |
| (e) 一覧のほかの 1 画面（コンボ詳細） | **OK** | `/combos/916` |

**注（(c) の F5 で止まる理由・製造が実物で調べた）**: Vite を何も待ち受けていないポートへ向け、ヘッドレスの Chrome で `/combos` を開いて 47 秒見た。画面はずっと「読み込み中」。API の応答の記録では、`/api/config` が 3 回の再試行で失敗（約 7 秒）→ 一覧の画面が一瞬描かれて各 API を投げる → すぐ `/api/config` を取り直し始める…を繰り返していた。`App.tsx` は `useConfig()` の `isLoading` の間アプリ全体を「読み込み中」にするため、失敗した config の取り直しが始まるたびに画面ごと外れる。⇒ **サーバが止まった状態で読み込み直すと、どの画面も中身まで届かない**（M59-02 の変更の前からの挙動。直すかは利用者の体験に関わる判断のため製造は触れず、設計伝達レポート §4-5 に followup の原稿を置いた）。

## 8. ③の持ち帰り（設計卓へ）

> **→ 設計卓の決め `D-1386`（2026-11-18）を受けて、追補 A として同じブランチで直した（§12）。** 下は持ち帰った時点の記録である。

- 開発者へ渡したプロンプトの要旨＝§2-3 の実査の事実 ・製造の推し（共有の `apiErrorReason` で「本文の無い 5xx」と `fetch` の失敗を判定し、5 言語の新しいキーで「サーバに届きませんでした。サーバが起動しているかを確かめてください。（HTTP 500）」とする。状態の数は、あるときだけ括弧で付ける）・設計卓に決めてほしいこと 3 つ（範囲 ／ CHANGE の反映先 ／ 追補の形と §4.4-(3) ・§7.1-4 (c) の扱い）。
- 停止時の記録の原稿（5 フィールド）は設計伝達レポート §4 に置く。

## 9. 推測で決めたこと（§9.2）

- prop の名前 `allFetch`、ロケールのキーの名前、読み込みの表示の文面（「対象の件数を数えています…」）。
- モーダルの件数を開き直しても保つこと（一覧に倣った）。
- E2E の spec 名とキャラ（`elena`）。

## 10. レビュー ・取り込み

- レビュー報告書 `docs/progress/m59-02-review.md`（`tacpendium-reviewer` で起動。起動の前後で作業ツリーの指紋が一致＝`5c484200…a4dbf`。報告書は呼び手が保存した）。
- 集計＝高 1 ／ 中 3 ／ 低 4（全 8 件。低-3 は質問）。**採用 6 ／ 不採用 2（低-3 ・低-4）。「高」の不採用 0 件。** 再レビューの往復 0 回。
- 採否と理由の全文は同報告書の末尾「取り込み結果（自動トリアージ）」。取り込みのコミットは `022f41d`（共有部品の godoc の範囲 ・コメントの位置 ・E2E の主張）。

## 11. ■ 併せて更新が要るもの

- **CHANGE 番号**: 採番していない（設計卓が受理の手番で起票する＝指示書の表）。原稿は設計伝達レポート §6。
- **マイグレの連番**: 使っていない。
- **版を上げた文書**: なし。
- **`web/CLAUDE.md` §1 の台帳**: 変更なし（キーを足していない）。
- **`progress-log` の索引行**: ①②の分は追記済み（`1b07600`）。**追補 A の分は別の索引行として追記した**（§12.8。既存の行の「③は持ち帰り」等は、新しい行で上書きした）。
- **設計伝達レポート**: 作成済み `docs/handover/design-reports/20261118-m59-02-design-exceptions.md`（`1b07600`・リモートへ反映済み）。③の §J 行の原稿（5 フィールド）は同 §4-1。
- **followup**: `followup-backlog.md` は編集していない（`D-838`）。閉じてよい 2 件と③の状態更新は設計伝達レポート §4。

本報告を書き終えた後に回した（完了報告を入力に取る検査）:

```text
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-stop-discipline EXIT=0
check-md-emphasis（本サブで作った 3 本を引数で）EXIT=0
```

---

## 12. 追補 A——③サーバに届かないときの文面（設計卓の決め `D-1386`）

### 12.1 設計卓の決め（開発者がチャットで渡した決めの要旨）

| # | 決め |
|---|---|
| 1 | 範囲は (a)。共有の `apiErrorReason` で判定し、全画面に効かせる。変わるのは「本文の無い 5xx」と「fetch の失敗」のときだけ。本文のある誤りは一字も変えない |
| 2 | 5 言語の新しいキー（名前は推測でよい）。ja は「サーバに届きませんでした。サーバが起動しているかを確かめてください。」、状態の数があるときだけ「（HTTP 500）」。**ja の値を空文字にしない**（`errors.*` の空文字は「サーバの文面を出す」の意味＝`DES-006` §11.3。今回はそのサーバの文面が無い） |
| 3 | 変えないもの＝`fetchJSON` が投げる message の形（`http-interceptor.ts` が `HTTP 401` の前方一致を見る）・本文のある誤りの経路 ・`common.error` の枠 |
| 4 | `M59-02` の追補として同じブランチで受ける。完了報告に「追補 A」の節を立て、効く画面の一覧（全 16 面）を載せる |
| 5 | 破壊確認 §4.4-(3)＝判定を外すと本文の無い 5xx と fetch の失敗のテストが赤、本文のある誤りのテストと `http-interceptor` の 401 のテストは緑 |
| 6 | 手動確認 §7.1-4 (c) に (e) 一覧のほかの 1 画面（例：コンボ詳細）でも同じ文面が出ることを足す |
| 7 | CHANGE は設計卓が起票。横断の規則として `DES-006` §11.3 に書き、`DES-005` §5.4 ・§5.13a にはそこを指す 1 行。製造は設計伝達レポート §6 に `DES-006` §11.3 の原稿 |

### 12.2 着手前の確認（実物）

**本文の無い 500 を実物で確かめた**（指示書 §9.1「推測のまま直さない」）。Vite の開発サーバを、何も待ち受けていないポートへ向けて起こし、`/api/combos` を叩いた:

```text
$ VITE_API_TARGET=http://127.0.0.1:47999 ./node_modules/.bin/vite --port 5991 --strictPort
$ curl -s -i http://127.0.0.1:5991/api/combos?limit=1
HTTP/1.1 500 Internal Server Error
Vary: Origin
Content-Type: text/plain
...
$ curl -s http://127.0.0.1:5991/api/combos | wc -c
0
（Vite のログ）[vite] http proxy error: /api/combos?limit=1
```

⇒ 本文 0 バイトの 500。`fetchJSON` の message は `HTTP 500: ` になり、着手前の表示「エラーが発生しました: HTTP 500:」と一致する。

**本文の無い 5xx の形は 2 つある**（実査）:

- `fetchJSON`（`web/src/lib/api-client.ts`）＝`HTTP 500: `（本文が空）
- `ApiError`（`features/combo/api.ts` の `requestJSON` ・`setupApi.ts` ・ゴミ箱の復元 ・完全削除）＝本文が JSON でなければ `body` は null か `{}`、message は `HTTP 500`（コロンなし）

保存の失敗（`classifySaveError`）は `translateApiErrorCode` を直に使い、`apiErrorReason` を通らない。⇒ 本追補の範囲の外（決め 1 の「共有の `apiErrorReason`」の外）。

### 12.3 実装（`web/src/lib/api-error-message.ts`）

- `apiErrorReason` の中で、**構造で持つ本文（`body.error.message`）を先に見て**、その後に `unreachableReason` を通し、最後に従来の JSON の取り出しへ落ちる。⇒ 本文のある誤りの経路は前後とも同じ。
- `unreachableReason` の判定は次のとおり。
  - **本文の無い 5xx**＝message が `/^HTTP (5\d\d)(?::\s*)?$/`（末尾の空白は無視）に一致する ⇒ `errors.unreachableWithStatus`（`{{status}}` に状態の数）。**4xx は対象にしない**（サーバに届いて断られている）。
  - **fetch の失敗**＝`TypeError` で、message が主要なブラウザ ・Node の文面（`Failed to fetch` ／ `NetworkError when attempting to fetch resource.` ／ `Load failed` ／ `fetch failed`）のどれか ⇒ `errors.unreachable`（状態の数なし）。**推測**: 文面の一覧はブラウザごとの既知の文面を並べた。**`TypeError` でない Error と、ほかの文面の `TypeError`（コードの不具合）は変えない。**
  - キーが引けないとき（i18n を読まないテスト）は元の message へ落ちる。
- **キー**（推測で名付けた）＝`errors.unreachable` ・`errors.unreachableWithStatus`。5 言語とも文を持つ（ja も空文字にしない＝決め 2）。zh-Hans ・zh-Hant ・ko は `scripts/locale-merge.mjs` で入れた（3 言語とも EXIT=0 ・「合計 2070 ／ ja 2070」）。

| 言語 | `errors.unreachable` | `errors.unreachableWithStatus` |
|---|---|---|
| ja | サーバに届きませんでした。サーバが起動しているかを確かめてください。 | 同 ＋「（HTTP {{status}}）」 |
| en | Could not reach the server. Check that the server is running. | 同 ＋ " (HTTP {{status}})" |
| zh-Hans | 无法连接到服务器。请确认服务器是否已启动。 | 同 ＋「（HTTP {{status}}）」 |
| zh-Hant | 無法連線到伺服器。請確認伺服器是否已啟動。 | 同 ＋「（HTTP {{status}}）」 |
| ko | 서버에 연결하지 못했습니다. 서버가 실행 중인지 확인하세요. | 同 ＋ " (HTTP {{status}})" |

- **変えていないもの**（決め 3）＝`fetchJSON`（`api-client.ts`）・`http-interceptor.ts` ・`common.error` の枠 ・各画面の部品（`git diff --stat 3faa4e0 -- web/src/lib/api-client.ts web/src/lib/http-interceptor.ts web/src/pages web/src/features` は空）。

### 12.4 効く画面の一覧（全 16 面）

`apiErrorReason(` を呼ぶ本番のファイルを数えた（テストと定義のファイルを除く）:

```bash
grep -rln "apiErrorReason(" --include=*.tsx --include=*.ts web/src | grep -v "\.test\." | grep -v "lib/api-error-message.ts" | sort
```

| # | ファイル（★16 は**ファイルの数**。同じ画面が 2 ファイルに分かれるところがある＝確定反撃の一覧 ・コンボ詳細） | 画面 ・場面 |
|---|---|---|
| 1 | `pages/ComboListPage.tsx` | コンボ一覧の読み込みの失敗 |
| 2 | `features/mycombo/components/MyComboPage.tsx` | マイコンボの読み込みの失敗 |
| 3 | `pages/ComboDetailPage.tsx` | コンボ詳細の読み込みの失敗 ・詳細の操作の失敗 |
| 4 | `features/combo/components/ComboDetailRecipe.tsx` | 詳細のレシピの読み込みの失敗 |
| 5 | `features/combo/components/ComboEditorLoader.tsx` | 編集画面の読み込みの失敗 |
| 6 | `features/combo/components/TrashListRow.tsx` | ゴミ箱の一覧の復元 ・完全削除の失敗 |
| 7 | `pages/TrashComboDetailPage.tsx` | ゴミ箱の詳細の復元 ・完全削除の失敗 |
| 8 | `pages/SettingsPage.tsx` | 設定の読み込みの失敗 |
| 9 | `pages/HealthCheckPage.tsx` | ヘルスチェックの失敗（枠は「サーバー接続失敗: {{message}}」のまま。§12.7） |
| 10 | `pages/PunishListPage.tsx` | 確定反撃の一覧の読み込みの失敗 |
| 11 | `features/punish/components/PunishList.tsx` | 確定反撃の一覧の部品：非表示 ・解除の失敗（トースト） |
| 12 | `features/punish/components/HiddenItemsPanel.tsx` | 非表示の欄の解除の失敗（トースト） |
| 13 | `pages/PunishSearchPage.tsx` | 確定反撃の走査の失敗 |
| 14 | `pages/IntakeHelperPage.tsx` | 他から引っ越しの照合 ・CSV 生成の失敗 |
| 15 | `pages/ComboImportPage.tsx` | CSV 取込のプレビュー ・実行の失敗 |
| 16 | `features/combo-io/components/ExportDialog.tsx` | 書き出しダイアログの全件の取得の失敗（M59-02 ②） |

16 ファイル ・呼び出しは **23 か所**（`grep -rc "apiErrorReason(" …` で数えた。2 か所＝TrashListRow ・PunishList ・HiddenItemsPanel ・ComboDetailPage ・TrashComboDetailPage ・IntakeHelperPage ・ComboImportPage ／ 残り 9 ファイルは 1 か所。★当初「21 か所」と書いたのは誤り＝追補 A のレビュー 中-2）。**どの画面でも変わるのは「本文の無い 5xx」と「fetch の失敗」のときだけ**である。

### 12.5 テスト

| 対象 | テスト |
|---|---|
| Vitest `web/src/lib/api-error-message.test.tsx`「サーバに届かない・M59-02 追補 A」6 件 | 本文の無い 5xx（`fetchJSON` の形。空白だけも）・空の「:」で終わらない ／ `ApiError` の形（body null ・`{}`）／ fetch の失敗（`TypeError` 3 種の文面）は状態の数なし ／ コードの不具合の `TypeError` ・本文の無い 4xx は変えない ／ 本文のある誤り（JSON ・JSON でない本文〔★`fetchJSON` の形に限る〕・構造で持つ本文）は今のまま ／ en ・zh-Hans ・zh-Hant ・ko は訳文で ja も空文字でない |
| Vitest 既存の 1 件 | 「JSON でない ・message が無いときは元の message を捨てない」の `new Error("Failed to fetch")` は**そのまま緑**（`TypeError` でないため。コメントで理由を足した） |
| E2E `web/e2e/m59-02a-unreachable-message.spec.ts` 4 件 | 一覧＝本文の無い 500 で「エラーが発生しました: サーバに届きませんでした。…（HTTP 500）」・空の「:」で終わる表示が無い ／ 一覧＝fetch の失敗（`route.abort`）で状態の数なし ・「Failed to fetch」が出ない ／ **詳細（一覧のほかの 1 画面）**＝同じ文面 ／ 本文のある誤りはサーバの文面のまま。取得だけを route で失敗させる（スタックは共有のため）。再試行（約 7 秒）を待つため待ちは 20 秒 |

段 (i):

```text
pnpm exec vitest run src/lib/api-error-message.test.tsx src/lib/http-interceptor.test.ts src/lib/api-client.test.ts src/locales
EXIT=0 ／ Test Files 10 passed (10) ／ Tests 120 passed (120)
pnpm typecheck:e2e EXIT=0 ／ pnpm lint EXIT=0
make e2e-only P="m59-02a" → EXIT=0 ／ 4 passed (1.3m)
```

**破壊確認 §4.4-(3)**（`unreachableReason` の冒頭に `if (err) return null;` を足して判定を外す）:

```text
EXIT=1
✓ src/lib/http-interceptor.test.ts > http-interceptor: 401 の検知 > 保護対象の 401 を通知する 5ms
✓ src/lib/http-interceptor.test.ts > http-interceptor: 401 の検知 > ログイン経路の 401 は通知しない 1ms
✓ src/lib/http-interceptor.test.ts > http-interceptor: 401 の検知 > 成功時は通知しない(対照) 1ms
✓ src/lib/http-interceptor.test.ts > http-interceptor: 401 の検知 > /api/ 以外は素通しする 1ms
✓ src/lib/http-interceptor.test.ts > http-interceptor: 401 の検知 > 応答の status と本文を変えない 2ms
✓ src/lib/http-interceptor.test.ts > http-interceptor: 401 の検知 > 多重設置しない 1ms
✓ src/lib/http-interceptor.test.ts > http-interceptor: 401 の検知 > 購読を解除できる 1ms
✓ src/lib/api-error-message.test.tsx > apiErrorReason > ja: 本文の JSON からサーバの message を取り出す(生の JSON を出さない) 0ms
✓ src/lib/api-error-message.test.tsx > apiErrorReason > en: コードの汎用の訳文 0ms
✓ src/lib/api-error-message.test.tsx > apiErrorReason > JSON でない ・message が無いときは元の message を捨てない 0ms
× src/lib/api-error-message.test.tsx > apiErrorReason(サーバに届かない・M59-02 追補 A) > 本文の無い 5xx(fetchJSON の形)は届かない旨と状態の数 6ms
× src/lib/api-error-message.test.tsx > apiErrorReason(サーバに届かない・M59-02 追補 A) > 本文の無い 5xx(ApiError の形＝本文に error が無い)も同じ 1ms
× src/lib/api-error-message.test.tsx > apiErrorReason(サーバに届かない・M59-02 追補 A) > fetch の失敗(TypeError)は状態の数を付けない 1ms
✓ src/lib/api-error-message.test.tsx > apiErrorReason(サーバに届かない・M59-02 追補 A) > コードの不具合の TypeError ・本文の無い 4xx は変えない 0ms
✓ src/lib/api-error-message.test.tsx > apiErrorReason(サーバに届かない・M59-02 追補 A) > 本文のある誤りは今のまま(JSON ・JSON でない本文 ・構造で持つ本文) 0ms
× src/lib/api-error-message.test.tsx > apiErrorReason(サーバに届かない・M59-02 追補 A) > en ・zh-Hans ・zh-Hant ・ko は訳文、ja も空文字ではない 1ms
      Tests  4 failed | 33 passed (37)
```

⇒ 判定を外すと、本文の無い 5xx ・fetch の失敗の 4 件だけが赤。本文のある誤り ・`http-interceptor` の 401 の 7 件は緑のまま。戻した後の `git status --short src/lib`（戻したのは実装の版。当時は未コミット）:

```text
 M src/lib/api-error-message.test.tsx
 M src/lib/api-error-message.ts
```

段 (ii)（HEAD `c56e20b`。他と並べずに順に回した）:

```text
make test-go-debug  → EXIT=0 ／ "--- FAIL" 0 件 ／ "ok" の行 73
make test-web       → EXIT=0 ／ Test Files 332 passed (332) ／ Tests 4869 passed (4869)（前回 4863 ＋ 追補 A の 6）
make e2e            → EXIT=0 ／ 645 passed (13.0m)（前回 641 ＋ 追補 A の 4）
pnpm lint → EXIT=0 ／ pnpm typecheck:e2e → EXIT=0
```

### 12.6 手動確認 (c) (e)

開発者の確認は **(c) (e) とも OK**（§7.1）。(c) は F5 ではアプリの入口のゲートで止まるため、「一覧のキャラを切り替えて取り直す」手順で確かめた（§7.1 の注）。E2E も同じ場面を見ている（§12.5）。

### 12.6b ApiError の経路の限界（追補 A のレビュー 中-3）

- `ApiError` の形（`features/combo/api.ts` の `requestJSON` ・`setupApi.ts` ・ゴミ箱の復元 ・完全削除）は、本文が JSON でない 5xx（HTML の 502 等）も `body` を null ・`{}` に畳み、message を `HTTP 5xx` にする。⇒ **本文の無い 5xx と区別できず、「サーバに届きませんでした。…」になる。** 効く場面＝セットプレイの削除（`ComboDetailPage.tsx`）・ゴミ箱の復元 ・完全削除。
- `fetchJSON` の経路では本文が message に残るため、JSON でない本文の 5xx は今のまま生で出る（決め 1 どおり）。
- 開発者の決め 1「本文のある誤りは一字も変えない」に対し、`ApiError` の経路の「JSON でない本文の 5xx」だけは変わる。挙動を `fetchJSON` に揃えるには `ApiError` の作り（本文を畳む）に触る必要があり、範囲が広がるため、**文書を実態に合わせる形（レビューの推奨 (a)）を採った**。設計伝達レポート §1-3 ・§6 の原稿にも書いた。
- 前提: Go 側に本文の無い 5xx を意図して返す経路は無い（レビュアーの実査）。⇒ 本文の無い 5xx は「届いていない」とみなせる。

### 12.7 推測 ・気づき

- キーの名前 ・fetch の失敗の文面の一覧は推測で決めた（§12.3）。
- **ヘルスチェック**（`pages/HealthCheckPage.tsx`）は枠が「サーバー接続失敗: {{message}}」なので、届かないときは「サーバー接続失敗: サーバに届きませんでした。…」と意味が重なる。枠（`health.error`）は決め 3 の「枠を変えない」に倣って変えていない。直すかは設計卓の判断（設計伝達レポート §4）。
- 「サーバ」（ja の新しい文）と「サーバー」（既存の `health.error` ほか）の表記が混在する。文は決め 2 の逐語に合わせた。
- **同じ事象の文面が経路で揃っていない**（追補 A のレビュー 低-3）: 保存の経路（`comboEditorSaveErrors.ts`）は「通信エラーが発生しました。」、読み込みの経路は新しい「サーバに届きませんでした。…」。揃えるかは設計卓の判断（設計伝達レポート §4-2b）。

### 12.8 追補 A のレビュー ・取り込み ・記録

- レビュー報告書 `docs/progress/m59-02-addendum-a-review.md`（`tacpendium-reviewer`。範囲 `3faa4e0..4888c5d`。起動の前後で作業ツリーの指紋が一致＝`72b94d28…05de`）。**再レビューの往復の 2 回目＝上限に達した**（以後の往復はしない）。
- 集計＝高 3 ／ 中 4 ／ 低 6（全 13 件）。**採用 13 ／ 不採用 0。「高」の不採用 0 件。** 中-3 は推奨 (a)（文書を実態に合わせる）を採った。

| 指摘 | 採否 | どう直したか |
|---|---|---|
| 高-1 完了報告の失効 | 採用 | 冒頭の表のコミット ・§6（①②の時点の写しと注記）・§7 (b)（追補 A で直った注記）・§11（索引行は別の行）を直した |
| 高-2 設計伝達レポートの失効 | 採用 | 冒頭の要約 ・Plan の承認の行 ・§4-2 を直した |
| 高-3 progress-log の既存の索引行の失効 | 採用 | 既存の行は編集せず、追補 A の新しい索引行で「③は持ち帰り」「追補で受ける」「HTTP 500: の形で出る」の 3 点を上書きした |
| 中-1 DES-006 の原稿の並びが 15 項目 | 採用 | 確定反撃の一覧の部品を足して 16 項目にした |
| 中-2 呼び出しは 23 か所 | 採用 | §12.4 ・設計伝達レポート §1-3 を 23 へ |
| 中-3 ApiError の経路の JSON でない本文 | 採用（(a)） | §12.6b ・設計伝達レポート §1-3 ・§6 の原稿に書いた。コードのコメントにも注記（`4c13ff1`） |
| 中-4 常設の検査の全数 | 採用 | 下の段 (ii)（取り込み後）の後に 22 本を回して貼った |
| 低-1 16 面目の注記 | 採用 | `api-error-message.ts` の注記を「M59-02 ②」へ（`4c13ff1`） |
| 低-2 HiddenItemsPanel のテスト | 採用 | en のテストを `TypeError("Failed to fetch")` ＋新しい文面へ（`4c13ff1`） |
| 低-3 保存の経路の文面と揃っていない | 採用 | §12.7 ・設計伝達レポート §4-2b に気づきとして足した |
| 低-4 Firefox の句点なし ・Node の文面 | 採用 | Vitest に 2 つ足した（`4c13ff1`） |
| 低-5 「一覧の部品」の紛らわしさ | 採用 | 「確定反撃の一覧の部品」へ |
| 低-6 16 はファイルの数 | 採用 | §12.4 の表の見出しに添えた |

取り込みの後の段 (ii)（HEAD `4c13ff1`＝コード側の取り込みの後。他と並べずに順に回した）:

```text
make test-go-debug  → EXIT=0 ／ "--- FAIL" 0 件 ／ "ok" の行 73
make test-web       → EXIT=0 ／ Test Files 332 passed (332) ／ Tests 4869 passed (4869)
make e2e            → EXIT=0 ／ 645 passed (12.9m)
pnpm lint → EXIT=0
```

（Vitest の件数が 4869 のまま増えていないのは、低-2 ・低-4 が既存の `it` の中の主張を足し替えただけだから。）

常設の検査の全数（22 本・HEAD `32cc8f5`＝文書の取り込み ・追補 A の索引行の後。コマンドは §5.5 と同じ）:

```text
check-actions-sha-pin.sh EXIT=0
check-artifact-integrity.sh EXIT=0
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

本節を書き終えた後に、完了報告を入力に取る検査を回し直した（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory` ・`check-stop-discipline` ・`check-md-emphasis`〔本サブで作った 4 本を引数で〕。結果は次のコミットのメッセージと同じ＝すべて EXIT=0）。

