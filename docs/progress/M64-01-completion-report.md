# M64-01 完了報告: ゴミ箱のコンボのページ送りと、セットプレイの保存の失敗の欄の文面

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M64-01-trash-pagination-and-setup-save-message.md` v1.0.0 |
| ブランチ | `claude/zen-meitner-fgclyl`（セッション開始時から claude/ ブランチ。switch はしていない） |
| 着手基点 | `bbbd107`（`Merge pull request #524`） |
| 製造 CLI | `/ipf M64-01`（`implement_plan_full`） |
| 作成日 | 2026-11-29 |

---

## 1. Plan の承認（§9.4）の引用

Plan は 2026-11-29 に開発者が承認した。開発者は「対話式で必要情報と選択肢を提示して」と求め、4 問の選択で答えた（逐語）:

| # | 問い | 開発者の回答 | 設計卓の推し |
|---|---|---|---|
| §9.4-1 | ゴミ箱のコンボのページの持ち場 | 「**URL (推奨)**」 | URL（同じ） |
| §9.4-2 | 選択とページ | 「**ページを移ったら捨てる**」 | ページをまたいで残す（**違う**） |
| §9.4-3 | 欄の文に状態の数を付けるか | 「**付ける (推奨)**」 | 付ける（同じ） |
| 追加 | 戻す ・完全削除で範囲の外になったときの行き先 | 「**最後のページへ (推奨)**」 | （指示書は「1 つ前のページへ」＝M56-02） |

- §9.4-2 は推しと違う答えになった。理由は Plan で示した実査（§2-1）にある。一括の操作バーは今のページの行から選択を作るので、選択を残すには選択を「id → コンボの実体」で持ち直す必要があった。開発者は単純な形（ページ ・件数を移ったらコンボの選択を捨てる）を選んだ。
- 追加の問いは、指示書 §4.1 の「1 つ前のページへ」を、一括の操作で何ページ分も減る場合へ広げたものである。1 件のときは「1 つ前」と同じになる。
- 撤退条件（§9.3）は 2 つとも当たらなかった。1 は §9.4-2 の選択で解けた。2 は `ComboListPagination` ・`pagination.ts` の口を変えずに済んだ。

---

## 2. §3.3 着手前の確認（結果）

1. **ゴミ箱の取得 ・選択 ・一括の操作。** `useTrashCombos` は `limit` を送っていなかった。サーバー（`internal/api/combo/list_handler.go`）は `only_deleted` のときも `limit` ・`offset` ・`total` を扱うので、API は変えずに済んだ。選択は `TrashPage` が id の配列で持ち、一括の操作バーへは**今のページの `combos` から作った `ComboSummary[]`** を渡している。⇒ ページを足してほかのページの選択を残すと、その選択はバーから黙って外れる（撤退条件 1 の形）。開発者は「捨てる」を選んだ（§1）。
2. **ページの持ち場。** `/trash` は着手前、query を 1 つも持っていなかった（キャラは `useState`、タブは無い）。指示書の「既存の query（タブ ・キャラ）と並ぶ形」は実態と違う。⇒ `page` ・`per_page` だけを載せた。キャラは今のまま URL に載せない（§3.4）。
3. **セットプレイの保存の失敗の経路**（`classifySaveError` → `useSetupSaveRejection.handleError` の `fatalError`）:

| 失敗 | 着手前の欄 | 実装後の欄 |
|---|---|---|
| `fetch` の失敗（`TypeError: Failed to fetch`）→ kind other | `Failed to fetch` | **「サーバーに接続できません。アプリが停止している可能性があります。」** |
| 本文の無い 5xx（`ApiError(500, null, "HTTP 500")`）→ other | `HTTP 500` | **同じ文 ＋「（HTTP 500）」** |
| 本文のある誤り（code あり）→ other | サーバーの文 ／ 訳文 | 今のまま |
| 本文の無い 4xx（`HTTP 400`）→ other | `HTTP 400` | 今のまま（判定は 5xx だけ） |
| 404 not_found → notFound | サーバーの文 | 今のまま |
| 版の不一致 ・重複 ・入力の誤り | 欄に出ない | 今のまま |

4. **既存のテストの前提**（`E-931` ・`E-933`）:
   - Vitest:
     - `TrashPage.character.test.tsx` ・`TrashPage.i18n.test.tsx` ・`TrashList.test.tsx` ・`TrashListRow.test.tsx` ・`TrashBulkActions.test.tsx` ・`useTrashCombos.test.ts`
     - `lib/query-keys.invalidation.test.ts`
     - `features/setup/errors.test.ts`（`fatalMessage` は純粋関数のまま＝変えていない）
   - 常設の golden:
     - `setup-editor-page.golden.json` の `create-network-reject` ・`-en` だけが当たる。ほかの golden は差 0（§5.2）。
   - E2E（段 (i)）:
     - `bash scripts/e2e-specs-for-route.sh /trash /trash/combos/:id /combos/:comboId/setups/new /setups/:setupId` で 23 本を引いた。
     - `bash scripts/e2e-specs-for-files.sh <触るファイル>` は 0 本（表の部品に触れない）。
5. **段 (ii) の基準値**は編集を始める前に取り終えた（§7）。

---

## 3. 作ったもの（as-built）

### 3.1 ゴミ箱のコンボのページ送り（§4.1）

| 項目 | 形 |
|---|---|
| 部品 | `ComboListPagination`（全件数 ・件数 50 ／ 100 ／ 200 ／ 500 ・既定 100 ・前へ ／ 番号 ／ 次へ）。**置き場はコンボの表の上**（一覧と同じ）。口は変えていない |
| 要求 | `GET /api/combos?character_id=…&only_deleted=true&limit=<件数>&offset=<(page-1)*件数>`（既存の API） |
| 持ち場 | **URL の `page` ・`per_page`**（決定 §9.4-1）。読み方は一覧と同じ `parsePage` ・`parsePageSize`。1 ページ目 ・既定の件数は query に書かない。新しいフック `useTrashComboPage` |
| 1 ページ目に戻る | キャラの変更（件数は保つ）・件数の変更 |
| 範囲の外のページ | **戻す ・完全削除（行ごと ・一括）の後**に取り直した応答で範囲の外 ⇒ **残った最後のページ**（決定「追加」）。**それ以外**（手で書いた URL ・別のタブで消した後 ・キャラを戻した後の古い page）⇒ **1 ページ目**（M56-04 §4.2 と同じ） |
| 見分け方 | 操作の時点の `dataUpdatedAt` を覚え、それより新しい応答を 1 回だけ「操作の後」として扱う。前のページを出したまま取っている間（placeholder）は判定しない |
| 選択とページ | **ページ ・件数を移ったら、コンボの選択を捨てる**（決定 §9.4-2）。キャラを変えたら捨てるのは着手前のまま。セットプレイの選択は残す（セットプレイの表はページ送りを持たない） |
| 取得の見え方 | ページを移る間は前のページを出したまま取る（`keepPreviousData`）。**同じキャラのときだけ**——キャラを変えた直後に前のキャラの行を出さない |
| キャッシュのキー | `queryKeys.combos.trashPage(characterId, limit, offset)` を足した。`trash(characterId)` の後ろへ 2 つ足した形で、`combos.all()` ・`combos.trash(characterId)` が前方一致で届く |
| 並び | 削除日時の降順のまま（変えていない） |

### 3.2 セットプレイの保存の失敗の欄（§4.2）

- `useSetupSaveRejection.handleError` の `fatalError` を `unreachableMessage(err, t) ?? parsed.fatalMessage` にした（kind が other ・notFound のときだけ。それ以外は着手前と同じく null）。
- **判定は `M60-01` の `unreachableMessage` をそのまま使う**。新しい判定は作っていない。状態の数は `unreachableMessage` が付ける（決定 §9.4-3）。
- `errors.ts` の `parseSetupApiError` は純粋関数のまま残した（`t` を持たないため）。判定は `t` を持つフックの側で通した。

### 3.3 変えていないもの

- API ・スキーマ ・マイグレ（`internal/` ・`migrations/` の差 0）・ブラウザストレージ（新しいキーなし）・ロケール（部品の既存の文言 `comboList.pagination.*` を使う）。
- 一覧 ・マイコンボ ・比較のモーダルのページ送り。`ComboListPagination` ・`pagination.ts` は**振る舞いの差 0**で、godoc だけを `4d1f2aa` で直した（使い手が 4 面になったため。レビュー 高-2 で記述を改めた）。
- 「届かない」の判定（`api-error-message.ts` の差 0）・本文のある誤りの文面。
- ゴミ箱のセットプレイの表 ・表の列 ・並び ・戻す ／ 完全削除の振る舞い（`TrashList` ・`TrashListRow` ・`TrashBulkActions` の差 0）。

### 3.4 推測で決めたこと（§9.2）

- **推測:** 新しいフックの名前は `useTrashComboPage`、キーの名前は `queryKeys.combos.trashPage` にした（§9.2 の裁量）。
- **推測:** キャラは URL に載せない。⇒ 別のキャラを選んで詳細から戻ると、キャラは解決値へ戻り、ページだけが残る（範囲の外なら 1 ページ目へ寄せる）。キャラを URL に載せるのはスコープの外と判断した（Plan で示した）。
- **推測:** ページ ・件数を移るとき、選択を捨てるのはコンボの表だけにした（セットプレイの表はページで変わらないため）。

---

## 4. 変更統計（`NEW-FILE-OVERWRITE-GUARD`）

```
$ git diff --stat bbbd107 -- web docs/progress/M64-01-shots   # 取り込みのコミット 554ebcc の時点(コードと撮影)
 .../trash-after-restore-and-purge-1280.png         | Bin 0 -> 132686 bytes
 .../trash-after-restore-and-purge-390.png          | Bin 0 -> 49629 bytes
 .../M64-01-shots/trash-page2-before-1280.png       | Bin 0 -> 64701 bytes
 .../M64-01-shots/trash-page2-before-390.png        | Bin 0 -> 49134 bytes
 web/e2e/m64-01-trash-pagination.spec.ts            | 126 ++++++++++
 .../combo/components/ComboListPagination.tsx       |   4 +-
 web/src/features/combo/hooks/useTrashComboPage.ts  |  57 +++++
 .../features/combo/hooks/useTrashCombos.test.ts    |  21 +-
 web/src/features/combo/hooks/useTrashCombos.ts     |  25 +-
 web/src/features/combo/pagination.ts               |  11 +-
 .../setup/hooks/useSetupSaveRejection.test.ts      |  71 ++++++
 .../features/setup/hooks/useSetupSaveRejection.ts  |   8 +-
 web/src/lib/query-keys.invalidation.test.ts        |  11 +-
 web/src/lib/query-keys.ts                          |   8 +-
 web/src/pages/TrashPage.pagination.test.tsx        | 270 +++++++++++++++++++++
 web/src/pages/TrashPage.tsx                        |  80 +++++-
 .../pages/testdata/setup-editor-page.golden.json   |   4 +-
 17 files changed, 669 insertions(+), 27 deletions(-)
```

- 新規の 4 ファイル（spec ・`useTrashComboPage.ts` ・`useSetupSaveRejection.test.ts` ・`TrashPage.pagination.test.tsx`）と撮影 4 枚は `+` だけである。作る前に `ls` で同名が無いことを確かめた。
- deletions のある 9 ファイルは、どれも既存のファイルの書き換えである。`useTrashCombos.test.ts` の 1 行は呼び方（`useTrashCombos(1)` → `useTrashCombos(1, PAGE)`）。`ComboListPagination.tsx` ・`pagination.ts` は godoc だけ。
- 上の他に `docs/progress/` の本報告 ・レビュー報告と、Phase D の `progress-log.md` ・設計伝達レポートがある（文書）。

---

## 5. テスト

### 5.1 足したテスト

| ファイル | 件数 | 見るもの |
|---|---|---|
| `web/src/pages/TrashPage.pagination.test.tsx`（新規） | 15 | 既定の要求と全件数 ／ ★2 ページ目へ送る（offset=100 ・`?page=2`）／ URL の page ・per_page を読む ／ 件数の変更 → 1 ページ目 ／ キャラの変更 → 1 ページ目（件数は保つ）／ URL で範囲の外 → 1 ページ目 ／ ★行を戻して範囲の外 → 1 つ前（最後）のページ ／ ★一括で何ページ分も減ったら → 残った最後のページ ／ 範囲の内なら留まる ／ ★ページを移ったら選択を捨てる ／ 件数を変えても捨てる ／ **取得中**はページ送りも表も出さない（`E-953`）／ 前のページを出したまま取っている間は表を出したまま、範囲の判定もしない ／ 100 件以下なら番号のボタンを出さない ／ 操作の後の取り直しが失敗したら印を捨て、後で手で開いた範囲の外は 1 ページ目（レビュー 低-2 で足した） |
| `web/src/features/setup/hooks/useSetupSaveRejection.test.ts`（新規） | 6 | ★fetch の失敗 → 届かない ／ ★本文の無い 5xx → 届かない ＋（HTTP 500 ・503）／ 本文のある誤り → 今のまま ／ 404 → 今のまま ／ 本文の無い 4xx → 今のまま ／ 版の不一致 → 欄に出ない |
| `web/src/features/combo/hooks/useTrashCombos.test.ts`（追記） | 1 | `limit` ・`offset` を送る |
| `web/src/lib/query-keys.invalidation.test.ts`（行の追加） | 1 | `combos.trash(1)` が `combos.trashPage` にちょうど当たる |
| `web/e2e/m64-01-trash-pagination.spec.ts`（新規） | 2 | 幅 1280 ・390 で、102 件を API で作ってゴミ箱へ（id は保存の応答から取る＝`E-991`）→ 全件数が 101 以上 ・1 ページ目は 100 行 → 2 ページ目へ送る（`?page=2`）→ 2 ページ目の自分の行を 1 件戻す（行が消え、通常の詳細が引ける）→ もう 1 件を確認のダイアログを通して完全削除する（行が消え、`GET /api/combos/:id/deleted` が 404）。完全削除はレビュー 高-1 で足した。撮影は `M64_01_SHOTS` を明示したときだけ（`E-967`） |

- **E2E の判定は、自分の 101 件の id の集合と、画面のリンクの突き合わせで行う**（`E-232`）。DB は 1 本を共有し、ファイルは並行に走るため、行数 ・位置では判定しない。
- **★キャラは ryu にしない（`dee_jay` を画面のキャラ選択で選ぶ）。** ゴミ箱を見るほかの spec は ryu を使い、自分の行がゴミ箱の上の方にあることを前提にしている。ここで ryu のゴミ箱へ 200 件を積むと、並行に走るそれらの行を 2 ページ目へ押し出してしまう。`dee_jay` を使う spec は無い（`grep` で確かめた）。

### 5.2 直したテスト ・golden

- `useTrashCombos.test.ts`：呼び方の引数を足した（§4）。
- `setup-editor-page.golden.json`（`TACPENDIUM_UPDATE_GOLDEN=1` で作り直した）：差は欄の文の 2 行だけである。ほかの golden は差 0（`git diff --stat -- web/src/pages/testdata/` は本ファイルの 1 行だけ）。

```
-    "      <div> Failed to fetch",
+    "      <div> サーバーに接続できません。アプリが停止している可能性があります。",
-    "      <div> Failed to fetch",
+    "      <div> Cannot connect to the server. The app may have stopped.",
```

### 5.3 破壊確認（§4.3）

**(1) ゴミ箱のページ送りを外す**——`TrashPage.tsx` の要求の `offset` を `0` に固定した。

```
$ pnpm exec vitest run src/pages/TrashPage.pagination.test.tsx; echo "EXIT=$?"
EXIT=1
     × ★100 件を超えると 2 ページ目へ送れ、101 件目からを要求する(URL に page=2) 1030ms
     × URL の page ・per_page を読む(再読込 ・戻るで保つ) 8ms
AssertionError: expected [ 3, { limit: 100, offset: +0 } ] to deeply equal [ 3, { limit: 100, offset: 100 } ]
      Tests  2 failed | 12 passed (14)
```

**(2) 欄の「届かない」の判定を外す**——`fatalError` を `parsed.fatalMessage` だけに戻した。

```
$ pnpm exec vitest run src/features/setup/hooks/useSetupSaveRejection.test.ts; echo "EXIT=$?"
EXIT=1
     × ★fetch の失敗は「届かない」の文(生の Failed to fetch を出さない) 19ms
     × ★本文の無い 5xx は「届かない」の文に状態の数を付ける(§9.4-3) 3ms
      Tests  2 failed | 4 passed (6)
```

- 緑のまま残った 4 件は、本文のある誤り ・404 ・本文の無い 4xx ・版の不一致である（`E-950`＝本文のある誤りのテストは判定を外しても緑のまま）。
- 2 つとも `sed` ・`python` の逆の置き換えで戻した（`git restore` は使えない）。戻した後:

```
$ git status --short; echo "EXIT=$?"
EXIT=0
```

（`git status --short` の出力は 0 行）

- 取り込み（Phase C）で足した低-2 のテストも、直しを外すと赤になることを確かめた（`if (error) changedAtRef.current = null;` を無効にした）:

```
$ pnpm exec vitest run src/pages/TrashPage.pagination.test.tsx; echo "EXIT=$?"
EXIT=1
     × 操作の後の取り直しが失敗したら印を捨て、後で手で開いた範囲の外は 1 ページ目へ(レビュー 低-2) 1020ms
      Tests  1 failed | 14 passed (15)
```

---

## 6. 開発者の手動確認（§7.1-4）

**【2026-11-29 開発者の確認】(a)〜(d) すべて OK。** データは使い捨ての DB（`/tmp/m64-manual.db`）に、dee_jay のコンボ 102 件を API で作ってゴミ箱へ入れて用意した。

| # | 結果 | 開発者の報告 ・確かめ方 |
|---|---|---|
| (a) | **OK** | 「問題なし」 |
| (b) | **OK** | 「問題なし」 |
| (c) | **OK** | 開発者の報告＝「欄に新しい文が出た。サーバーに接続できません。アプリが停止している可能性があります。」。Chrome の開発者ツールの Request Conditions で、保存の要求だけを止めた（`E-995`）。★`*://*/api/combos/*/setups` では当たらずに登録できてしまい、ポートも含めたパターンで止められた（下の注） |
| (d) | **OK** | 「問題なし」 |

- 注（(c) の止め方）: Chrome の新しいリクエストのブロックは URLPattern の形である。`*/api/combos/*/setups` は「URLPattern として読めない」で足せない。`*://*/api/...` はポートを書かないと「ポートが空」の意味になり、`:5173` の要求に当たらない。⇒ `*://*:*/api/combos/*/setups` か、完全な URL で止める。

確認の項目（指示書 §7.1-4）は次のとおり:

- (a) ゴミ箱のコンボが 100 件を超えるとき、2 ページ目へ送れて全件数が出る（使い捨ての DB でよい）
- (b) 2 ページ目で 1 件戻す ・完全削除できる
- (c) セットプレイの保存を、その要求だけ失敗させて（`E-995`）、欄に新しい文が出る
- (d) スマホ幅

**製造の代わりの確認**:

- (a) ・(b)（戻す ・完全削除）・(d) は、E2E `m64-01-trash-pagination.spec.ts` が幅 1280 ・390 で通している（§7）。
- (c) は golden `create-network-reject`（・`-en`）が画面全体の描画で通している。保存の要求だけを `Failed to fetch` で落とす形である。
- 撮影は §6.1 に置いた（取り込みのコミット `554ebcc`）。**撮影は開発者の手動確認の代わりにはならない。** 手動確認は開発者の手番のまま残る（レビュー 高-1）。

### 6.1 撮影（`docs/progress/M64-01-shots/`。`M64_01_SHOTS=1 make e2e-only P="m64-01-trash-pagination.spec.ts"` で撮った）

| ファイル | 写っているもの |
|---|---|
| `trash-page2-before-1280.png` | 幅 1280。dee_jay のゴミ箱 102 件の 2 ページ目。「全 102 件中 101〜102 件を表示」、件数のプルダウン、番号のボタン（2 が選択中）、表の上の置き場 |
| `trash-page2-before-390.png` | 幅 390（スマホ）。同じく 2 ページ目。ページ送りは折り返して表の上に出る |
| `trash-after-restore-and-purge-1280.png` | 幅 1280。2 ページ目で 1 件戻し、1 件完全削除した後。102 件が 100 件になって 2 ページ目が範囲の外になり、**残った最後のページ（1 ページ目）へ寄った**（決定「追加」の振る舞い。「全 100 件中 1〜100 件」・番号のボタンは出ない） |
| `trash-after-restore-and-purge-390.png` | 幅 390。後に走ったので、ゴミ箱は前のテストの 100 件 ＋ 102 件。2 件減って 200 件になり、2 ページ目に留まる（範囲の内）。トースト「復元しました」 |

---

## 7. 自己テストの結果（段 (ii)）

```
# 基準値(着手基点 bbbd107。編集を始める前に取った)
make test-go-debug > base-go.txt 2>&1; echo "EXIT=$?"   → EXIT=0 ／ grep -cE "^--- FAIL" → 0
make test-web > base-web.txt 2>&1; echo "EXIT=$?"       → EXIT=0 ／ Test Files 335 passed (335) ／ Tests 4904 passed (4904)
make e2e > base-e2e.txt 2>&1; echo "EXIT=$?"            → EXIT=2 ／ 1 failed ／ 651 passed (12.2m)
    failed: [chromium] › e2e/m56-05-inline-edit-compact.spec.ts:198:3 › M56-05 その場の編集＝最小の項目の形 ›
            幅 1280: セットプレイを持つ行でも、一覧 ・マイコンボの表は枠に収まる
    ⇒ 着手前から赤い 1 件である(本サブの変更より前)。

# 段 (i)(実装のコミット 00f7808)
make e2e-only P="<§2-4 の 23 本> m64-01-trash-pagination.spec.ts"  → EXIT=0 ／ 179 passed (3.4m)
pnpm lint            → EXIT=0
pnpm typecheck:e2e   → EXIT=0

# 段 (ii)(実装のコミット 00f7808 で回した。HEAD 4d1f2aa までの差は godoc ・コメントだけ＝レビュー 中-2)
make test-go-debug > s2-go.txt 2>&1; echo "EXIT=$?"     → EXIT=0 ／ grep -cE "^--- FAIL" → 0
make test-web > s2-web.txt 2>&1; echo "EXIT=$?"         → EXIT=0 ／ Test Files 337 passed (337) ／ Tests 4926 passed (4926)
make e2e > s2-e2e.txt 2>&1; echo "EXIT=$?"              → EXIT=2 ／ 1 failed ／ 653 passed (12.9m)
    failed: m56-05-inline-edit-compact.spec.ts:198:3 (幅 1280) ——基準値と同じ 1 件 ・同じ失敗
            (どちらも「Error: 一覧(閉じた)」 Expected: <= 0 ／ Received: 45)
    ⇒ 653 = 基準値の 651 ＋ 本サブの新しい spec の 2。本サブで赤くなったものは 0 件。
```

- m56-05 の 1 件は、一覧の表の幅（45px のはみ出し）である。本サブは一覧の画面 ・共有の表の部品に触れていない（`e2e-specs-for-files.sh` は 0 本）。⇒ 本サブの外。改善レーン 束 12 の原稿 1 で判断を待っている既知の件である。
- 実装後に godoc だけを直した（`4d1f2aa`＝コメントだけ。`git diff --stat 00f7808 4d1f2aa` は `ComboListPagination.tsx | 4 +-` ・`pagination.ts | 11 +-` の 2 ファイル）。その後に `pnpm lint` を回し、EXIT=0 だった。
- Stop フックの結果ファイル（`tmp/stop-checks-result.md`）は、HEAD `00f7808` の時点で赤 1 件（`check-progress-log-index.sh`）だった。Phase D の前なので想定どおりである。最終の検査は §9.2 に貼る。
- **取り込み（Phase C）でソースを変えたので、段 (ii) を取り込みの後にもう一度回した**（§9.1）。

- Vitest は基準値から +2 ファイル ・+22 件増えた（§5.1 の 14 ＋ 6 ＋ 1 ＋ 1）。

---

## 8. ■ 併せて更新が要るもの

- **CHANGE 番号**: 製造は起票しない（指示書の CHANGE の行＝設計卓が受理の手番で起票する）。原稿は設計伝達レポート §6 に書く。⇒ registry ・写しの更新は**なし**（設計卓の手番）。
- **マイグレの連番**: 使っていない（なし）。
- **版を上げた文書**: なし。
- **`DES-005` §5.15（ゴミ箱）・§5.4（ページ送りの使い手が 4 面へ）・`DES-006` §11.3（「届かない」の文を出す経路にセットプレイの保存の失敗の欄を足す）** は、設計卓が CHANGE で同時に直す（製造は `docs/design/` を編集しない）。
- **`pagination.ts` ・`ComboListPagination.tsx` の godoc の「使い手は 3 面」**: ゴミ箱が加わって 4 面になった。⇒ 直した（`4d1f2aa`）。
- **`docs-map.md`**: 再生成しない（`D-979`）。
- **`progress-log.md` の索引行**: 追記済み（Phase D。`check-progress-log-index.sh` は追記の後に EXIT=0）。
- **設計伝達レポート**: 作成済み（`docs/handover/design-reports/20261129-m64-01-design-exceptions.md`）。CHANGE の原稿は同 §6。
- **`followup-backlog.md`**: 編集していない（`D-838`）。閉じてよい followup（`trash-combo-100-limit-silent` ・`setup-save-fatal-error-raw-message`）は設計伝達レポート §4-4 に書いた。

---

## 9. レビューと取り込み

- **レビュー**: `docs/progress/m64-01-review.md`。`tacpendium-reviewer` で起動し、報告書は製造が逐語で保存した。作業ツリーの指紋はレビューの前後で一致した（`434aa92a…`）。
- **集計**: 高 3 ／ 中 3 ／ 低 4 ＝ 全 10 件。採用 10 ／ 不採用 0。**「高」の不採用は 0 件**。再レビューの往復 0 回（上限 2）。各指摘の採否と理由は、レビュー報告書末尾の「取り込み結果（自動トリアージ）」にある。
  - 高-1（手動確認 ・撮影が無い）: 撮影を置き、E2E に完全削除を足した（`554ebcc`）。**開発者の手動確認は開発者の手番のまま残る**（§6）
  - 高-2（§3.3 の「差 0」）・高-3（撮影の断定）: 本報告を直した
  - 中-1（常設の検査）: §9.2 に貼った ／ 中-2（段 (ii) の SHA）: §7 に書いた
  - 中-3（選択を捨てる旨を知らせない）: 設計伝達レポート §4 で設計卓へ引き継いだ（CHANGE で明文化するかどうかは設計卓 ・開発者が決める）
  - 低-1 ・低-2 ・低-3: 直した（`554ebcc`。低-2 はテストを足した）／ 低-4: §5.3 を逐語の形にした

### 9.1 取り込み後の段 (ii)（`554ebcc`）

```
make test-go-debug > c-go.txt 2>&1; echo "EXIT=$?"     → EXIT=0 ／ grep -cE "^--- FAIL" → 0
make test-web > c-web.txt 2>&1; echo "EXIT=$?"         → EXIT=0 ／ Test Files 337 passed (337) ／ Tests 4927 passed (4927)
make e2e > c-e2e.txt 2>&1; echo "EXIT=$?"              → EXIT=2 ／ 1 failed ／ 653 passed (12.8m)
    failed: m56-05-inline-edit-compact.spec.ts:198:3 (幅 1280) ——基準値 ・取り込みの前と同じ 1 件 ・同じ失敗(Received: 45)
```

- Vitest は取り込みの前から +1 件（低-2 のテスト）。E2E の新しい spec 2 件（完全削除を足した形）は合格した。
- 段 (i)：`pnpm lint` EXIT=0 ／ `pnpm typecheck:e2e` EXIT=0 ／ `M64_01_SHOTS=1 make e2e-only P="m64-01-trash-pagination.spec.ts"` → EXIT=0 ・2 passed。

### 9.2 常設の検査（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書き終えた後）

```
# 各 bash scripts/check-<名前>.sh > out 2>&1; echo EXIT=$?(リリース系 5 本を除く全数 23 本。1 本目は check-artifact-integrity.sh。結果は出力の最後の行を 110 字で切ったもの)
bash scripts/check-artifact-integrity.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-actions-sha-pin.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-browser-storage-keys.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-change-number-sync.sh → EXIT=0 ／ 結果: 一致
bash scripts/check-code-doc-refs.sh → EXIT=0 ／ 結果: OK  どの種類もベースラインから増えていない(ALLOW 表 6 件。--list-allow で一覧
bash scripts/check-completion-report-md-emphasis.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-derived-docs.sh → EXIT=0 ／ *以上。本レポートは stdout 出力のみで、リポジトリ内のファイルは変更していな
bash scripts/check-doc-inventory.sh → EXIT=0 ／ 結果: 型に無いファイルなし
bash scripts/check-doc-refs.sh → EXIT=0 ／ 結果: dead reference なし(例示 9 件は ALLOW 表で除外。--list-allow で一覧)
bash scripts/check-e2e-watch.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-enum-sync.sh → EXIT=0 ／ 結果: ベースラインどおり(増加なし)
bash scripts/check-followup-backlog.sh → EXIT=0 ／ 情報提供型: 未解決件数や判定不能件数では失敗させません。
bash scripts/check-go-test-count1.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-import-order.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-instruction-format.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-md-emphasis.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-migration-license.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-playbook-index.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-progress-log-index.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-public-snapshot.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-stop-discipline.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-third-party-attribution.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-ui-japanese-literals.sh → EXIT=0 ／ 結果: 違反なし
```

- 新しく作った 3 ファイル（本報告 ・レビュー報告 ・設計伝達レポート）は `bash scripts/check-md-emphasis.sh <path>...` にも渡した → 検出 0 行。

### 9.3 本節を貼った後の再実行（完了報告を入力に取る検査）

```
bash scripts/check-progress-log-index.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-completion-report-md-emphasis.sh → EXIT=0 ／ 結果: 違反なし
bash scripts/check-doc-inventory.sh → EXIT=0 ／ 結果: 型に無いファイルなし
bash scripts/check-md-emphasis.sh docs/progress/M64-01-completion-report.md → EXIT=0 ／ 検出: 0 行(ファイル指定のためベースライン比較を行わない)
```

---

## 10. 横断の記録（設計伝達レポート §4 へ移す原稿）

- **`m56-05-inline-edit-compact.spec.ts:198`（幅 1280）が着手前から赤い**。一覧の表が閉じた状態で 45px はみ出す。基準値（`bbbd107`）と実装後で同じ失敗であり、本サブの外である。改善レーン 束 12 の原稿 1 で既に判断を待っている件なので、新しい §J の原稿は出さない（設計伝達レポート §4-1 に観測だけを書いた）。
- **ゴミ箱のページを移ったときに選択を捨てる旨を、利用者に知らせない**（レビュー 中-3）。開発者の決定の範囲内だが、`DES-005` §5.15 の CHANGE で明文化するかを設計卓が決める。
