# M56-04 完了報告——コンボ一覧のページ送り（1 ページの件数をプルダウンで選ぶ ・全件数の表示）

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M56-04-combo-list-pagination.md` v1.0.0 |
| ブランチ | `claude/beautiful-goodall-mkr6e3`（セッション開始時から claude/ ブランチ。`git switch -c` は打っていない） |
| 着手基点 | `2c82524` |
| コミット | 実装 `ea38ecf` ／ E2E `32ae952` ／ 本報告以降は §9 |
| 作成 | 製造担当（Claude Code）/ 2026-11-11 |

---

## 1. 要約

- **コンボ一覧（`/combos`）とマイコンボ（`/mycombo`）にページ送りを付けた。** 前へ ／ ページの番号（先頭 ・末尾 ・今の前後 1 つ、間は「…」）／ 次へ。1 ページに収まるときはページ送りだけを隠す。0 件のときは何も出さない（今の空の表示のまま）。
- **1 ページの件数をプルダウンで選ぶ**（50 ／ 100 ／ 200 ／ 500、既定 100）。**件数を変えたら 1 ページ目へ戻る。**
- **一覧の件数の表示を「全 N 件中 a〜b 件を表示」にした**（応答の `total` を使う）。旧の「登録コンボ: N件」（`count`＝載った件数）はやめ、キー `comboList.registeredCount` を 5 言語から消した。**マイコンボは全件数を出さない**（同画面の合計の行は M44-05 で削っており、件数はステータスのタブが持つ）。
- **ページと件数は URL の query `page` ・`per_page` だけに持つ**（既定の値は書かない）。ブラウザストレージの新しいキーは足していない。
- **絞り込み ・並べ替え ・キャラ（一覧）／ キャラ ・ステータス ・並べ替え（マイコンボ）を変えたら 1 ページ目へ戻る。** 範囲の外のページ（全ページ数より大きい ・0 以下 ・数でない）は 1 ページ目として扱う。
- **選択（比較 ・書き出し）はページを移っても保つ。** 選択モードで、今のページに無い選択があれば「（ほかのページの N 件を含む）」を出す。**選択ゼロの［全 N 件を書き出し］は、今のページではなく絞り込み全体を書き出す**（ダイアログを開いたときだけ、同じ絞り込みで上限 1000 件まで取る）。展開（セットプレイのツリー）は今のまま id で持つ。
- **Go ・マイグレ ・API ・スキーマは変えていない**（`git diff --stat 2c82524 -- internal/ cmd/ migrations/ go.mod` は空）。

## 1.1 Plan の承認（開発者の回答の引用）

Plan の段で AskUserQuestion で聞き、次の回答を得た（2026-11-11）。

| 問い | 回答 |
|---|---|
| §9.4-1：1 ページの件数の選択肢と既定、ブラウザに覚えるかどうか | 「(a) URL だけ (推奨)」 |
| §9.4-2：どの画面にページ送りを付けるか | 「一覧 ＋ マイコンボ (推奨)」 |
| §9.4-3：ページを移ったときの選択（比較 ・書き出し）の扱い | 「(a) 保つ (推奨)」 |
| 書き出し：何も選んでいないときの［全 N 件を書き出し］が書き出す範囲 | 「絞り込み全体 (推奨)」 |

- §9.4-2 の選択肢は、設計卓の推し (b)（3 画面すべて）を実査で分けて示した。影響コンボ（`/game-update/combos`）は `limit=1000` を送り、1000 件に達したら注記を出す。キャラごとに表を分けているため、100 件では切れない（`pages/GameUpdateCombosPage.tsx:30`・`:45`）。開発者は「一覧 ＋ マイコンボ」を選んだ。
- その後 Plan（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

1. **一覧の API**
   - `GET /api/combos` は既に `limit`（既定 100 ・上限 1000）と `offset` を受ける。負の `offset` は 0 になり、整数でない値は無視される（`internal/api/combo/list_handler.go:186-204` ／ `internal/repository/combo/repository.go:1041-1061`）。
   - `count` は `len(items)`。`total` は、同じ `buildListWhere` で `LIMIT` / `OFFSET` を掛けない COUNT（`repository.go:1031`）。
   - **並びは全経路で `id` を第 2 キーに持つ**（`resolveSortClause` `repository.go:782-797`。`default` は `id ASC`、それ以外は向きと同じ）。既存テスト `TestRepository_List_StablePagingOnEqualSortKeys`（`repository_test.go:1080`）が、同じ値の 7 行を 3 件ずつ取って重複も欠落も無いことを固定している。
   - **⇒ 撤退条件 1 ・2 はどちらも当たらない。Go を変えず、`DES-002` の API の改訂も要らない。**
2. **`useCombos` を使う画面**（本番コード）

   | 画面 | 今の取り方 | 100 件で切れるか |
   |---|---|---|
   | `/combos` | limit 無し | 切れる |
   | `/mycombo` | limit 無し | 切れる |
   | `/game-update/combos` | `limit=1000` ・上限で注記 | 切れない |
   | 比較の追加モーダル（`AddComboToCompareModal.tsx:59`） | limit 無し | 切れる |

   比較の追加モーダルは §9.4-2 の対象の外とし、followup の原稿にした（設計伝達レポート §4）。ほかの経路（`useRecentCombos` の limit=3、ゴミ箱、書き出しのデータ取得の limit=1000）は一覧の画面ではない。
3. **絞り込みの保持**
   - 一覧の `useComboListFilters.updateFilters` ・`clearFilters` は `new URLSearchParams()` から作り直す。⇒ 知らない query（`page`）は絞り込み ・並べ替え ・キャラの変更で自動で消える。`per_page` は作り直しの中で引き継ぐよう足した。
   - sessionStorage `combo-list-filters-v1`（台帳 #6）は query の文字列をそのまま持つ。⇒ 同じタブの中では、詳細から戻っても同じページ ・件数へ戻る（新しいキーは要らない）。
   - マイコンボは関数形の `setSearchParams` で、変えた点だけを足し引きする。⇒ `page` を明示して消した。保持のキー `mycombo-filters-v1` は `status` ・`sort` ・`order` だけを持つ（`useMyComboViewRetention.ts:27`）。⇒ ページは保持しない（履歴の「戻る」では URL ごと戻る）。
4. **選択 ・展開**
   - `useSelectMode` は id の配列で持つ。一覧は絞り込みを変えても選択を外さない（今の挙動・維持）。マイコンボはキャラ ・ステータスの変更で外す（今の挙動・維持）。
   - 比較は id だけを `/compare?ids=` へ渡す。書き出しも `ExportDialog` へ id だけを渡す。展開は sessionStorage `combo-list-expanded-ids-v1` に id で持ち、表示中の行の外の id は使われないまま残る。
   - **書き出しの選択ゼロは「載った行の id」を送っていた**（`ComboListPage.tsx`・旧 `:151-154`）。ページ送りを入れると今のページの分に縮むため、開発者に聞いた（§1.1 の 4 行目）。
   - M29-02 の「書き出しのボタンの件数は `total`」は変えていない（`exportTotalCount`）。
5. **影響を受ける既存のテスト ・E2E**
   - Vitest の fetch のモックは前方一致か部分一致で当て、`URLSearchParams` の個別キーを見る。⇒ `limit` ・`offset` が増えても当たる。
   - `registeredCount` ・「登録コンボ」を見るのは E2E `m44-05-layout-and-titles.spec.ts:357` だけで、内容はマイコンボに**出ない**ことの確認である。⇒ マイコンボで出さないまま保った。
   - 101 件以上の行を前提にする spec は無い。`m29-02-export-truncation` は一覧の応答を stub している（`{items, count, total}`）。
   - **★Plan の段の読みは外れた**：「全部が 1 画面」を前提にした spec は無かったが、**「画面の `<select>` は全部フィルタ欄の中にある」を前提にした spec が 1 本あった**（`m24-02-filter-tag-character.spec.ts:88`。フィルタ欄を閉じたら画面の `select` が 0 個、と数えていた）。表の上の件数のプルダウンが 1 個増えるため、段 (ii) の E2E 全数で赤になった（§6）。
   - ⇒ §2.3 の例外条項で 1 件直した（`90d97cd`）。数える範囲を `getByTestId("combo-list-filter-panel")` の中へ絞った。**直した理由**：主張したいのは「フィルタ欄の中身が畳まれる」ことであり、画面全体の `select` の数ではない。同じファイルの `:77` の `locator("select").first()` は、フィルタ欄が先に描かれるため登録状態の `select` のままである（直していない。単独の実行で 4 passed）。
6. **段 (ii) の基準値**
   - Go（debug）は着手時に `EXIT=0`。
   - Vitest の全数は、本サブの編集と同時に走ってしまい、基準値として使えない（4532 件中 6 件が赤。どれも途中の状態の新しいテスト ・ロケールのキーだった）。
   - ⇒ 件数の比較は、レビューの基点 `2c82524` に在ったテストファイル数との差で説明する（§6）。

## 3. 実装（as-built）

| ファイル | 変更 |
|---|---|
| `web/src/features/combo/api.ts` | `ComboListFilter.offset` を足し、`buildQuery` で `offset` を送る。`useCombos` に第 2 引数 `{ enabled }` を足す（既定 true） |
| `web/src/features/combo/pagination.ts`（新規） | query 名 `page` ・`per_page`、選択肢 `[50,100,200,500]`、既定 100、`parsePage` ・`parsePageSize` ・`totalPages` ・`clampPage` ・`pageOffset` ・`pageRange` ・`pageItems` ・`countOffPage` |
| `web/src/features/combo/components/ComboListPagination.tsx`（新規） | 「全 N 件中 a〜b 件を表示」・件数のプルダウン ・ほかのページの選択の件数 ・前へ ／ 番号 ／ 次へ。`showSummary` で全件数を出さない形にできる |
| `web/src/features/combo/hooks/useComboListFilters.ts` | `page` ・`pageSize` ・`setPage` ・`setPageSize` を返す。`updateFilters` ・`clearFilters` は `per_page` を引き継ぎ、`page` を引き継がない |
| `web/src/pages/ComboListPage.tsx` | `baseFilter`（絞り込みだけ）と `apiFilter`（＋ `limit` ・`offset`）に分けた。範囲外のページは `total` を見て `replace` で 1 ページ目へ寄せる。登録件数の表示を外し、表の上にページ送りを置く。選択ゼロの書き出しは `useCombos({...baseFilter, limit: 1000, offset: 0}, {enabled: ダイアログが開いていて選択ゼロ})` の id を渡す |
| `web/src/features/mycombo/components/MyComboPage.tsx` | 同じ query と部品（`showSummary={false}`）。キャラ ・ステータス ・並べ替え ・順序 ・件数の変更で `page` を消す。書き出しは一覧と同じ形（ステータスのタグが引けるまで取らない） |
| `web/src/locales/*.json` | `comboList.registeredCount` を消し、`comboList.pagination.*` 8 キーを足す。ja ・en は JSON を構造のまま書き換え、ko ・zh-Hans ・zh-Hant は `scripts/locale-merge.mjs` で入れた（3 言語とも `合計 1963 ／ ja 1963`） |

### 3.1 設計判断（複数案と選定理由）

- **ページ送りの置き場**＝表の上だけ。
  - 案 (1) 上だけ ／ (2) 上下の両方 ／ (3) 下だけ を考え、(1) を採った。
  - 理由：件数の表示を今ある「表の手前」に保てる。上下に同じ部品を 2 つ置くと testid ・`aria-label` が重なる。
  - 100 件の行を読み終えた後に上へ戻る手間は残る。開発者の手動確認で見てほしい点として §8 に書いた。
  - 推測：見た目の細部は §9.2 の裁量。
- **件数のプルダウン**＝native `<select>`。一覧の絞り込み欄（`ComboListFilters.tsx`）と同じ部品の流儀に合わせた（Radix の `Select` は使わない）。
- **範囲外のページを 1 へ寄せる時点**＝応答の `total` が来た後。
  - 先に `page` のまま 1 回取ってしまう（空の応答）が、要求の前に全件数を知る手段が無いため、この形にした。
  - 寄せるときは `replace` で、履歴を増やさない。
- **選択ゼロの書き出し**
  - 別の `useCombos` の要求で取る。ダイアログを開いたときだけ走る（`enabled`）。
  - 一覧の `total` と取った件数の差は、`ExportDialog` の既存の切り捨ての確認（`included < total`）がそのまま知らせる（1000 件を超えるとき）。
  - 取り終わるまで `comboIds` が空のため、ダイアログの書き出しボタンは押せない（`ExportDialog.tsx:375` の既存の `comboIds.length === 0`）。
- **マイコンボで全件数を出さない**
  - 推測。`DES-005` §5.5 が合計の行を削った決定（「合計の件数も要らない——タブの横にそれぞれの件数が出ている」）を、ページ送りの都合で覆さないため。
  - E2E `m44-05:357`（マイコンボに「登録コンボ: N件」が無い）とも合う。

## 4. テスト

| ファイル | 本数 | 見ていること |
|---|---|---|
| `web/src/features/combo/pagination.test.ts`（新規） | 13 | 件数 ・ページの値域の外 ・全ページ数 ・範囲外 ・offset ・a〜b ・番号の省略 ・ほかのページの選択の件数 |
| `web/src/features/combo/components/ComboListPagination.test.tsx`（新規） | 8 | 全件数の表示 ／ 次へ ・前へ ・番号 ／ 端で押せない ／ プルダウン ／ 1 ページに収まるとき ／ 0 件 ／ `showSummary=false` ／ ほかのページの選択 |
| `web/src/pages/ComboListPage.pagination.test.tsx`（新規） | 9 | 既定 100 件 ・先頭 ／ URL → offset ・limit ／ 次へで 2 ページ目と URL ／ 範囲外 ／ 数でないページ ／ 件数の変更で 1 ページ目 ／ 並べ替えの変更で 1 ページ目（件数は保つ）／ 選択がページの間で保たれる ／ 選択ゼロの書き出しが limit=1000 ・offset=0 を取る |
| `web/src/features/mycombo/components/MyComboPage.test.tsx`（足した） | +2 | URL → offset ・limit と全件数を出さないこと ／ ステータスの変更で 1 ページ目（件数は保つ） |
| `web/e2e/m56-04-combo-list-pagination.spec.ts`（新規） | 1 | 専用のタグを付けた 51 件を `per_page=50` で見る。①「全 51 件中 1〜50 件」で 50 行 ②次へで URL に `page=2`、「全 51 件中 51〜51 件」で 1 行 ③2 ページの id の和がちょうど作った 51 件（重ならず抜けない）④リロードで同じページ ⑤件数を 100 にすると 1 ページ目でページ送りが隠れる |

- E2E は共有 DB の上で、**本 spec 専用のタグで一覧を絞る**ことで件数を固定した（同じキャラへほかの spec が足し引きしても揺れない）。後片付けは `afterEach` で、作ったコンボとタグを消す。
- 単独の実行：`make e2e-only P="m56-04-combo-list-pagination"` → `1 passed`（EXIT=0）。`pnpm typecheck:e2e` → EXIT=0。

## 5. 破壊確認（§4.4）

どれも型検査（`pnpm exec tsc --noEmit -p tsconfig.json`）を通る形で壊した。回したら元のファイルへ戻した。

**(1) 要求の「何件目から」を外す**（`apiFilter` の `offset: pageOffset(page, pageSize)` → `pageOffset(1, pageSize)`）

```
TSC EXIT=0
EXIT=2
     × URL の page / per_page を要求の offset / limit へ写す(リロード ・共有で同じ表示) 416ms
     × 次へで 2 ページ目の行を取り、URL に page が載る 519ms
     × 選択はページを移っても外れず、ほかのページの件数を出す 2010ms
      Tests  3 failed | 6 passed (9)
```

**(2) 「絞り込みを変えたら 1 ページ目」を外す**（`updateFilters` で `page` を引き継ぐ）

```
TSC EXIT=0
EXIT=2
     × 並べ替えを変えると 1 ページ目へ戻り、件数は保つ 703ms
      Tests  1 failed | 8 passed (9)
```

**(3) 件数の表示を `count` へ戻す**（`total={combosQuery.data.total}` → `.count`）

```
TSC EXIT=0
EXIT=2
     × 既定は 1 ページ 100 件 ・先頭から取り、全件数(total)を出す 1123ms
     × URL の page / per_page を要求の offset / limit へ写す(リロード ・共有で同じ表示) 389ms
     × 次へで 2 ページ目の行を取り、URL に page が載る 430ms
     × 範囲外のページ(全ページ数より大きい)は 1 ページ目として扱う 357ms
     × 選択はページを移っても外れず、ほかのページの件数を出す 818ms
      Tests  5 failed | 4 passed (9)
E2E EXIT=2
    Expected: "全 51 件中 1〜50 件を表示"
    Received: "全 50 件中 1〜50 件を表示"
  1 failed
```

戻した後の `git status --short`（3 つとも出力が空）：

```
（出力なし＝作業ツリーは清浄）
```

## 6. 段 (ii) の結果（`rules-work-map` §1.1＝画面 ＋ E2E spec）

段 (ii) の前に `cd web && pnpm install --frozen-lockfile` → `INSTALL EXIT=0`。出力はファイルへ全量を落とし、パイプを挟まずに判定した。

**Go（debug タグ ・全数）**

```
make test-go-debug > s2/go.txt 2>&1; echo "GO EXIT=$?"
GO EXIT=0
grep -cE "^--- FAIL" s2/go.txt   → 0
grep -c "^ok" s2/go.txt          → 73
```

**Vitest（全数）**

```
make test-web > s2/web.txt 2>&1; echo "WEB EXIT=$?"
WEB EXIT=0
 Test Files  314 passed (314)
      Tests  4551 passed (4551)
```

- 件数の説明：基点 `2c82524` は 311 ファイル ・4519 件。本サブで 3 ファイル ・30 件を新しく足し、`MyComboPage.test.tsx` に 2 件を足した ⇒ 314 ファイル ・4551 件。
- **4519 件は実測ではなく、差し引きで出した推定値である**（レビュー 低-5）。汚れた基準の実行の総数 4532 から、同時に拾った途中の `pagination.test.ts` の 13 件を引いた。

**E2E（全数）——2 回回した**

```
1 回目（m24-02 を直す前）: make e2e > s2/e2e.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=2
  1 failed   [chromium] › e2e/m24-02-filter-tag-character.spec.ts:71:3 › … › 2: フィルタ欄を閉じても絞り込みは効き続け、効いていることが分かる
  598 passed (10.0m)

2 回目（90d97cd の後）: make e2e > s2/e2e2.txt 2>&1; echo "E2E EXIT=$?"
E2E EXIT=0
  599 passed (11.6m)
grep -c "✘" s2/e2e2.txt → 0
```

- 1 回目の赤は §2-5 の m24-02 である。
  - 原因：画面全体の `select` を 0 個と数えていたところに、件数のプルダウンが 1 個増えた。
  - 直したのは `90d97cd`。直した後の単独の実行は `make e2e-only P="m24-02-filter-tag-character"` → `4 passed`。
- 新しい spec は 2 回目の全数の中で `✓ 598 … m56-04-combo-list-pagination.spec.ts:46:3`。
- ※ 2 回目は 1 度、コンテナの再起動で止まった（結果なし）。上はその後に回し直した実行である。

**型検査 ・spec の型検査**：`pnpm exec tsc --noEmit -p tsconfig.json` → 出力なし ・EXIT=0 ／ `pnpm typecheck:e2e` → EXIT=0。

**常設の検査（コマンドごと ・報告を書く前の値。報告を書いた後の値は §9 の後に追記する）**

```
check-artifact-integrity EXIT=0
check-actions-sha-pin EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
check-ui-japanese-literals EXIT=0
```

リリース系の 5 本（`check-release-archive` ・`check-release-extraneous` ・`check-manual-images` ・`check-dist-readme` ・`check-release-version`）は `rules-work-map` §2.2 のとおり除いた。

### 6.1 取り込み後（`727010f` の後）の段 (ii)

```
make test-go-debug > s3/go.txt 2>&1; echo "GO EXIT=$?"     → GO EXIT=0 ／ --- FAIL 0 ／ ok 73
make test-web > s3/web.txt 2>&1; echo "WEB EXIT=$?"        → WEB EXIT=0
 Test Files  314 passed (314)
      Tests  4560 passed (4560)
make e2e > s3/e2e.txt 2>&1; echo "E2E EXIT=$?"             → E2E EXIT=0
  599 passed (10.8m)       grep -c "✘" → 0
```

- Vitest は 4551 → 4560。取り込みで足したのは 9 件で、内訳は hook 6 ・マイコンボ 1 ・展開 1 ・部品 1 である。
- 本報告 ・レビュー報告 ・索引行を書いた**後**に、常設の検査 22 本を回し直した。

```
check-artifact-integrity EXIT=0 ／ check-actions-sha-pin EXIT=0 ／ check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0 ／ check-code-doc-refs EXIT=0 ／ check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0 ／ check-doc-inventory EXIT=0 ／ check-doc-refs EXIT=0 ／ check-enum-sync EXIT=0
check-followup-backlog EXIT=0 ／ check-go-test-count1 EXIT=0 ／ check-import-order EXIT=0
check-instruction-format EXIT=0 ／ check-md-emphasis EXIT=0 ／ check-migration-license EXIT=0
check-playbook-index EXIT=0 ／ check-progress-log-index EXIT=0 ／ check-public-snapshot EXIT=0
check-stop-discipline EXIT=0 ／ check-third-party-attribution EXIT=0 ／ check-ui-japanese-literals EXIT=0
check-md-emphasis docs/progress/M56-04-completion-report.md EXIT=0
check-md-emphasis docs/progress/m56-04-review.md EXIT=0
```

## 7. 変更統計

`git diff --stat 2c82524 -- web/ internal/ cmd/ migrations/ go.mod`：

```
 web/e2e/m24-02-filter-tag-character.spec.ts        |   6 +-
 web/e2e/m56-04-combo-list-pagination.spec.ts       | 104 +++++++++++
 web/src/features/combo/api.ts                      |  17 +-
 .../combo/components/ComboListPagination.test.tsx  |  82 +++++++++
 .../combo/components/ComboListPagination.tsx       | 136 ++++++++++++++
 .../features/combo/hooks/useComboListFilters.ts    |  66 ++++++-
 web/src/features/combo/pagination.test.ts          |  81 +++++++++
 web/src/features/combo/pagination.ts               |  92 ++++++++++
 .../mycombo/components/MyComboPage.test.tsx        |  35 ++++
 .../features/mycombo/components/MyComboPage.tsx    |  93 +++++++++-
 web/src/locales/en.json                            |  11 +-
 web/src/locales/ja.json                            |  11 +-
 web/src/locales/ko.json                            |  11 +-
 web/src/locales/zh-Hans.json                       |  11 +-
 web/src/locales/zh-Hant.json                       |  11 +-
 web/src/pages/ComboListPage.pagination.test.tsx    | 199 +++++++++++++++++++++
 web/src/pages/ComboListPage.tsx                    |  69 +++++--
 17 files changed, 1008 insertions(+), 27 deletions(-)
```

- **新しいファイル 8 本（`git diff --numstat 2c82524 --diff-filter=A`）は、どれも deletions が 0**（教訓 `E-225` の観点で読んだ）。deletions のあるファイルは既存の変更だけである。
- `git diff --stat 2c82524 -- internal/ cmd/ migrations/ go.mod web/package.json docs/design/ docs/handover/followup-backlog.md` は空（0 行）。

## 8. 開発者の手動確認（§7.1-4）

**実施済み（開発者・2026-11-11）。結果＝全 9 項目とも問題なし。** 開発者の回答（逐語）：「手動確認しました。全て問題なし」。項目 9（ページ送りは表の上だけで足りるか）も問題なしとされた。

確認の項目（依頼した内容）：

1. 100 件を超えるデータで「全 N 件中」が全件数になる。
2. 件数のプルダウンで 1 ページ目へ戻る。
3. ページ送り（前へ ・番号 ・次へ）。
4. 絞り込み ・並べ替え ・キャラで 1 ページ目へ戻る。
5. 選択がページの間で保たれ、「（いまのページに無い N 件を含む）」が出る（レビュー 中-2 で文面を直した）。選択ゼロの書き出しが全件になる。
6. 展開がページの間で壊れない。
7. リロードで同じページ。
8. マイコンボでも同じ（全件数は出ない）。
9. ページ送りが表の上だけで足りるか（§3.1）。

## 9. レビュー ・取り込み

- **レビュー**：fresh subagent（general-purpose。fork ではない）が `docs/progress/m56-04-review.md` を作成した。
  - 件数は **高 3 ／ 中 4 ／ 低 5 ＝ 全 12 件**。
  - 最重要ゲート（2 ページ目以降の行が重ならず抜けない ・`total` ・1 ページ目へ戻す ・選択が黙って外れない）は、コード上すべて満たす、との判定。
- **取り込み**（自動トリアージ。採否と理由の全行はレビュー報告書の末尾「## 取り込み結果（自動トリアージ）」）
  - **採用 9**：高-1 ・高-2 ・高-3（記録のみ）・中-1〜中-4 ・低-1 ・低-5。
  - **不採用 3**：低-2（`placeholderData` は共有のフックのため範囲外）・低-3（指示書 §4.2 の文言どおり）・低-4（ダイアログの既存の挙動）。どれも設計伝達レポート §4-4 へ繰り越した。
  - **「高」の不採用は 0 件。**
  - 高-3（開発者の手動確認が未実施）は、§8 に開発者の手番として残した。**【同日追記】2026-11-11 に開発者が実施し、全 9 項目とも問題なし**（§8）。
- **取り込みのコミット**
  - `727010f`：
    - 失効した WYSIWYG の注記（`ExportDialog.tsx`）
    - `combo-list-filters-v1` の注記
    - 文面「（いまのページに無い N 件を含む）」
    - 範囲外のページで描かない
    - テスト 9 件（hook 6 ・マイコンボ 1 ・展開 1 ・部品 1）
  - 文書：設計伝達レポートに §5.13a と台帳 #6 を足し、本報告に低-5 を書いた。
- **再レビューの往復は 0 回**（上限 2）。
- **取り込みでソースを変えたため、段 (ii) を回し直した**（§6 の末尾「取り込み後」）。
- §8 の手動確認の項目 5 は、文面が「いまのページに無い N 件を含む」に変わった。

## ■ 併せて更新が要るもの

- CHANGE 番号：起票していない（設計卓が受理の手番で起票する。原稿は設計伝達レポート §6）。⇒ registry の登録は無し。
- マイグレ連番：消費していない。
- 版を上げた文書：無し。
- 設計書の失効記述（設計卓の手番）
  - `DES-002` の `GET /api/combos` の行（`docs/design/02-architecture.md:255`）が「★★ページングは実装していない〔⇒ 一覧は依然として 100 件で黙って切れる〕」と書いている。本サブで画面側のページ送りが入ったため失効する。
  - `DES-005` §5.4 に、ページ送り ・件数 ・全件数の記述が無い。
  - どちらも設計伝達レポート §6 の CHANGE 原稿に載せた。
- `progress-log.md` の索引行：**追記済み**（`### M56-04: …（2026-11-11）`）。追記した直後に `check-progress-log-index.sh` → EXIT=0（245 件）。
- 設計伝達レポート：**作成済み**（`docs/handover/design-reports/20261111-m56-04-design-exceptions.md`）。
  - §1 に as-built を書いた。
  - §4 にリリースノート ・followup の原稿と、低指摘の繰越を書いた。
  - §6 に CHANGE の原稿を書いた（`DES-005` §5.4 ・§5.5 ・§5.13a ／ `DES-002:255` ／ 台帳 #6 の用途欄）。
- `docs-map.md`：再生成していない（`D-979`）。
- `followup-backlog.md`：編集していない（`D-838`）。
