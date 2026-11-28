# M60-01 完了報告: サーバーに届かないときの入口の表示と、文面 ・表記の統一

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M60-01-server-unreachable-entry-and-wording.md` v1.0.0 |
| ブランチ | `claude/wizardly-hopper-xy2flj`（セッション開始時から claude/ ブランチ。switch はしていない） |
| 着手基点 | `29f6d646116f83b0a7a9f09f56553992b165f684` |
| 製造 CLI | `/ipf M60-01`（`implement_plan_full`） |
| 作成日 | 2026-11-19 |

---

## 1. Plan の承認（§9.4）の引用

Plan は 2026-11-19 に開発者が承認した。§9.4 の 3 点と、追加の 1 点への回答（逐語）:

| # | 問い | 開発者の回答 |
|---|---|---|
| §9.4-1 | ［再読み込み］の動きと見せ方 | 「**ページを再読込する**」（設計卓の推し＝query だけを取り直す、とは違う） |
| §9.4-2 | ヘルスチェックの文の重なり | 「**枠のまま**」 |
| §9.4-3 | 保存の失敗の「通信エラーが発生しました。」 | 「**コンボとセットプレイの両方（推奨）**」 |
| 追加 | 利用者の一覧が取れないまま中へ入る穴（§6 に詳しく） | 「本サブの外。ただし対応不要で記録でいいかと思う。デメリットの評価を私がしっかりできていない可能性がある場合は指摘して再度聞いて欲しいです」 |

追加の点には、Plan で次のように答えた。決定 1（ページの再読込）は認証 → 利用者 → 設定の順にすべて取り直すため、［再読み込み］の経路の穴はほぼ消える。残る穴は狭く、データは壊れない（書き込みはサーバーが決め、決まらなければ 428 で断られる）。⇒ 記録だけで足りるという判断は妥当である。

撤退条件（§9.3）は 2 つとも当たらなかった（§2 の 1 ・3）。

---

## 2. §3.3 着手前の確認（結果）

1. **入口の作りと繰り返し（実物）**: Go を起こさずに Vite の開発サーバーを立て、Playwright で `/combos` を開いて要求の並びを 60 秒記録した。
   - `App.tsx` は `useConfig()` の `isLoading` だけを見ていた。
   - 要求の並び: 0.7s に `auth/status` ・`users` ・`session/user`（各 1 回）→ 0.8s から `config`（+1s ・+2s ・+4s に再試行）→ **7.8s に失敗**。そこで中の部品がマウントされ、9 本（notices ×3 ・`games/1/characters` ・`moves` ・`tags` ×2 ・`combos` ・**`config`**）が飛ぶ → `config` が +1s ・+2s ・+4s で再試行 → 失敗 → また 9 本 → …を **約 7 秒周期で無限に繰り返した**。60 秒の間、画面はずっと「Loading...」だった。
   - 仕組み: `@tanstack/query-core` 5.102.8 の `fetchState` は data が無いと `status: "pending"` に戻す。`retryOnMount` は既定で true なので、失敗した query を読む部品がマウントされると取り直しが始まる。⇒ App の `isLoading` が真になり、中の部品を外す。
   - **`M59-02` の見立てと一致した**（撤退条件 1 には当たらない）。
2. **再試行**: `main.tsx` の `QueryClient` の既定の再試行（401 ・428 以外は 3 回）は入口の取得にも効く。失敗の表示が出るのは**読み込みから約 8 秒後**である（`auth/status` ・`users` ・`session/user` は `retry: false` なので待たない）。E2E でも表示まで約 7.6 秒かかった（「fetch の失敗」の 1 本＝7.6s）。
3. **「サーバ」の全数**: `ja.json` の全部の値を走査した（長音の無い「サーバ」だけ。「サーバー」の一部は除く）。**2 件**＝`errors.unreachable` ・`errors.unreachableWithStatus`。どちらも §4.3 で新しい文になった（撤退条件 2 には当たらない）。
4. **保存の失敗の経路**:
   - コンボ: `classifySaveError` が `code: null` を返すとき（`ApiError` でない＝fetch の `TypeError` 等 ／ `ApiError` で `body.error.code` が無い＝本文の無い 5xx ・本文が JSON でない 5xx ・コードの無い 4xx）に `comboEditor.toast.networkError` を出していた。
   - セットプレイ: `useSetupSaveRejection.ts` は検証 ・重複以外のすべて（コードのある 500 を含む）に `setup.editor.networkError` を出していた。
5. **既存のテストの前提**: §5 に、直したテストの一覧を置く。
6. **E2E で届かない状態を作る方法**: `page.route` で **`/api/config` の要求だけ**を失敗させる（本文の無い 500＝Vite の proxy の実物の形 ／ `abort`＝fetch の失敗）。独立スタックは止めない（`E-995`）。
7. **基準値**: 編集を始める前に取り終えた（§7）。

---

## 3. 作ったもの（as-built）

### 3.1 入口の失敗の表示（§4.1 ・§4.2）

- **`web/src/App.tsx`**: 設定が一度も取れずに失敗したら（`data === undefined && isError`）、`ConfigUnreachableScreen` を返す。**中の部品（`AppRouter` 以下）はマウントしない**（繰り返しの元を断つ）。
  - 出す文は `apiErrorReason(error, t)` で作る。各画面の「届かない」の文と同じキーを通るので、文がずれない。本文の無い 5xx なら末尾に「（HTTP <status>）」が付き、本文のある誤りならサーバーの理由が出る。
  - 一度取れた後の取り直しの失敗（data がある）は、今までどおり中を描く。
  - 取得中は今の「読み込み中」。
- **`web/src/features/config/useConfig.ts`**: `useEntryConfig()` を足した。`useConfig()` と同じ query（key ・取得 ・`staleTime`）を読み、`refetchOnWindowFocus` ・`refetchOnReconnect` を「data があるときだけ真」にしてある。⇒ 失敗の表示の間は、窓に戻ったとき ・接続が戻ったときも自動では取り直さない。ほかの画面が読む `useConfig()` は変えていない。
- **`web/src/features/config/ConfigUnreachableScreen.tsx`**（新規）: 全画面の中央に、文と［再読み込み］を置く（今の「読み込み中」と同じ置き場）。押すとページを再読込する（決定 1）。押した後はボタンを押せなくする（二度押しの防止）。
- **`web/src/lib/page-reload.ts`**（新規）: `reloadPage()`＝`window.location.reload()` の 1 関数。テストから差し替えるために分けた（jsdom の `location.reload` は書き換えられない）。
- **ロケール 5 言語**: `app.entry.reload`＝ja「再読み込み」／ en「Reload」／ zh-Hans「重新加载」／ zh-Hant「重新載入」／ ko「새로고침」。

### 3.2 「届かない」の文面（§4.3）と表記（§4.4）

| キー | ja | en | zh-Hans | zh-Hant | ko |
|---|---|---|---|---|---|
| `errors.unreachable` | サーバーに接続できません。アプリが停止している可能性があります。 | Cannot connect to the server. The app may have stopped. | 无法连接到服务器。应用可能已停止。 | 無法連線到伺服器。應用程式可能已停止。 | 서버에 연결할 수 없습니다. 앱이 중지되었을 수 있습니다. |
| `errors.unreachableWithStatus` | 同じ文 ＋（HTTP {{status}}） | 同じ文 ＋ (HTTP {{status}}) | 同じ文 ＋（HTTP {{status}}） | 同じ文 ＋（HTTP {{status}}） | 同じ文 ＋ (HTTP {{status}}) |

- ja は空文字にしていない（`DES-006` §11.3）。判定（どの失敗に出すか）は変えていない。
- zh ・ko は `scripts/locale-merge.mjs --replace` で書いた（3 言語とも EXIT=0、キーの合計 2071 で ja と一致）。
- **「サーバ」→「サーバー」に変えた値**（§4.4）: `errors.unreachable` ・`errors.unreachableWithStatus` の 2 件だけ（どちらも上の新しい文に置き換わった）。

### 3.3 保存の失敗（§4.5 ・決定 3）とヘルスチェック（決定 2）

- **`web/src/lib/api-error-message.ts`**: `unreachableMessage(err, t?)` を export した。中身は今の `unreachableReason` を呼ぶだけで、判定は 1 字も変えていない。
- **`comboEditorSaveErrors.ts`**: `code === null` の枝で、`unreachableMessage` が文を返せばその文、返さなければ今の「通信エラーが発生しました。」。
- **`useSetupSaveRejection.ts`**: 最後の `else` で同じ形にした。
- **ヘルスチェック**: コードは変えていない（決定 2＝枠のまま）。「サーバー接続失敗: {{message}}」の中に新しい文が入る。

### 3.4 変えていないもの

`internal/` ・`migrations/` ・`docs/design/` ・`docs/handover/` ・`go.mod` ・`web/package.json` ・ブラウザストレージ ・`api-client.ts` の message の形 ・`http-interceptor.ts` ・「届かない」の判定 ・本文のある誤りの文面 ・`HealthCheckPage.tsx`。

```
$ git diff --stat 29f6d646116f83b0a7a9f09f56553992b165f684 -- internal/ migrations/ docs/design/ docs/handover/ go.mod web/package.json web/src/lib/api-client.ts web/src/lib/http-interceptor.ts web/src/pages/HealthCheckPage.tsx
（出力なし）
```

### 3.5 推測で決めたこと（§9.2）

- 推測: 名前（`useEntryConfig` ・`ConfigUnreachableScreen` ・`reloadPage` ・`unreachableMessage` ・`app.entry.reload`）と、入口の見た目（文は `text-destructive`、ボタンは共通の `Button`）。
- 推測: 入口の文に `apiErrorReason` を使ったので、Vite の開発時（本文の無い 500）は末尾に「（HTTP 500）」が付き、配布物（fetch の失敗）では付かない。決定 2 の「状態の数があるときだけ末尾に」と同じ扱いにした。
- `/health` ・`/wizard` も入口の内側にある。⇒ 設定が取れないときは入口の表示が先に出る（ヘルスチェックの文が出るのは `/api/health` だけが失敗したとき）。

---

## 4. 変更統計（`NEW-FILE-OVERWRITE-GUARD`）

```
$ git diff --stat 29f6d646116f83b0a7a9f09f56553992b165f684
 web/e2e/m59-02a-unreachable-message.spec.ts        |   3 +-
 web/e2e/m60-01-server-unreachable-entry.spec.ts    |  61 ++++++++
 web/src/App.entry.test.tsx                         | 164 +++++++++++++++++++++
 web/src/App.test.tsx                               |   6 +-
 web/src/App.tsx                                    |  17 ++-
 web/src/features/combo/comboEditorSaveErrors.ts    |   8 +-
 .../combo/components/ComboEditor.conflict.test.tsx |  22 ++-
 .../components/testdata/combo-editor.golden.json   |   2 +-
 .../features/config/ConfigUnreachableScreen.tsx    |  46 ++++++
 web/src/features/config/useConfig.ts               |  31 +++-
 .../punish/components/HiddenItemsPanel.test.tsx    |   2 +-
 .../features/setup/hooks/useSetupSaveRejection.ts  |   5 +-
 web/src/lib/api-error-message.test.tsx             |  23 ++-
 web/src/lib/api-error-message.ts                   |  11 +-
 web/src/lib/page-reload.ts                         |   9 ++
 web/src/locales/en.json                            |   9 +-
 web/src/locales/ja.json                            |   9 +-
 web/src/locales/ko.json                            |   9 +-
 web/src/locales/zh-Hans.json                       |   9 +-
 web/src/locales/zh-Hant.json                       |   9 +-
 web/src/pages/SetupEditorPage.conflict.test.tsx    |  27 ++++
 .../pages/testdata/setup-editor-page.golden.json   |   4 +-
 22 files changed, 453 insertions(+), 33 deletions(-)
```

新規ファイル 4 本（`m60-01-server-unreachable-entry.spec.ts` ・`App.entry.test.tsx` ・`ConfigUnreachableScreen.tsx` ・`page-reload.ts`）は `+` だけで、deletions は無い。作る前に同名が無いことを `ls` で確かめた。

---

## 5. テスト

### 5.1 足したテスト

- **`web/src/App.entry.test.tsx`**（新規・7 本）: `useConfig` をモックせず、実物の `QueryClient` で見る。中の部品の代わりに `useConfig()` を読む部品を置いた。
  - 取得中（「読み込み中」・中を描かない）。条件付きで描かれる部品の「取得中」の場面（`E-953`）
  - 失敗（文 ・［再読み込み］・中を描かない）
  - 本文の無い 500 は末尾に（HTTP 500）
  - **繰り返さない**: 表示を探す前に要求の回数が 1 のままであることを見る。窓に戻る（`focusManager`）でも増えない
  - ［再読み込み］で `reloadPage` が呼ばれ、ボタンが押せなくなり、自動の取り直しはしない
  - 取れたら中へ入る
  - data がある取り直しの失敗では中を描く
  - 再試行は `retry: false` の `QueryClient` で外した（`E-996`）
- **`api-error-message.test.tsx`**: `unreachableMessage` の 2 本（届かない失敗だけ文を返す ／ ほかは null）。
- **`ComboEditor.conflict.test.tsx`**: 本文の無い 500 → 届かないの文 ＋（HTTP 500）／ 対照＝コードの無い 404 は「通信エラーが発生しました。」のまま。
- **`SetupEditorPage.conflict.test.tsx`**: fetch の失敗 ／ 本文の無い 500 ／ 対照＝本文のある 500 は「通信エラーが発生しました。」のまま。
- **E2E `web/e2e/m60-01-server-unreachable-entry.spec.ts`**（新規・3 本）: 幅 1280 ・390 で `/api/config` だけを本文の無い 500 にして `/combos` を開く → 文 ＋（HTTP 500）と［再読み込み］が出る → その後 10 秒、`/api/config` の要求が増えず「読み込み中」も出ない → `unroute` して［再読み込み］→ 一覧（`combo-list-character-scope`）が出る。fetch の失敗（`abort`）では状態の数を付けない。撮影は `M6001_SHOTS=1` のときだけ（`E-967`）。

### 5.2 直したテスト（仕様の変更として期待値を直した＝§3.3-5）

| ファイル | 直したこと |
|---|---|
| `web/src/lib/api-error-message.test.tsx` | `JA` の定数を新しい文へ |
| `web/e2e/m59-02a-unreachable-message.spec.ts` | `UNREACHABLE` の定数を新しい文へ |
| `web/src/features/punish/components/HiddenItemsPanel.test.tsx` | en の旧い文（`Could not reach the server. …`）を新しい文へ |
| `web/src/features/combo/components/ComboEditor.conflict.test.tsx` | `TypeError("Failed to fetch")` の期待を「通信エラー」から届かないの文へ（決定 3） |
| `web/src/App.test.tsx` | モックに `useEntryConfig` を足した（App が読む hook が変わったため） |
| 常設の golden 2 本（`combo-editor.golden.json` の `new-network-error` ／ `setup-editor-page.golden.json` の `create-network-reject` ・`create-network-reject-en`） | `TACPENDIUM_UPDATE_GOLDEN=1` で再生成した。差は**トーストの 1 行だけ**（「通信エラーが発生しました。」／「A network error occurred.」→ 届かないの文）。決定 3 の差である（指示書 §2.3 の例外条項が予期したのは決定 2 ・4 の差だが、決定 3 も同じ型の文面の差として扱った） |

変わらなかったもの: `ComboEditor.test.tsx:2766`（ただの `Error("Failed to fetch")` は `TypeError` ではない ⇒ 「通信エラー」のまま）。ほかの常設の golden 2 本（`ComboEditorBasicFields` ・`SetplaySuggestionSection`）・`PunishTree.golden` も変わらない。

### 5.3 破壊確認（§4.6）

**(1) 失敗の表示の分岐を外す**（`App.tsx` の `if (data === undefined && isError)` を `if (false && …)` へ）:

```
$ pnpm exec vitest run src/App.entry.test.tsx   # EXIT=1
     × 失敗(fetch の失敗)したら文と［再読み込み］を出し、中の部品をマウントしない 2011ms
     × 本文の無い 500 は同じ文の末尾に（HTTP 500） 2942ms
     × ★繰り返さない: 失敗の表示の後、設定の要求の回数が増えない(窓に戻っても取り直さない) 315ms
     × ［再読み込み］を押すとページの再読込を呼び、押した後は押せない 2785ms
      Tests  4 failed | 3 passed (7)
（繰り返さない）AssertionError: expected 2 to be 1 // Object.is equality
```

追加の確認: `useEntryConfig` の `refetchOnWindowFocus: hasData` を外すと、「繰り返さない」が窓に戻った後の回数で赤になる（`AssertionError: expected 2 to be 1`、1 failed | 6 passed）。

**(2) ［再読み込み］の再読込を外す**（`reloadPage();` を `void reloadPage;` へ）:

```
$ pnpm exec vitest run src/App.entry.test.tsx   # EXIT=1
     × ［再読み込み］を押すとページの再読込を呼び、押した後は押せない 19ms
AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times

$ make e2e-only P="m60-01"   # EXIT=2
  ✘  1 … 幅 1280: …［再読み込み］で中へ入れる (37.8s)
  ✘  3 … 幅 390: …［再読み込み］で中へ入れる (37.7s)
  ✓  5 … fetch の失敗(配布物でサーバーが落ちているときの形)は状態の数を付けない (7.7s)
    Error: expect(locator).toBeVisible() failed
      - Expect "toBeVisible" getByTestId('combo-list-character-scope') with timeout 20000ms
    > 50 |     await expect(page.getByTestId("combo-list-character-scope")).toBeVisible(WAIT);
```

（はじめは `// reloadPage();` とコメントにしたが、使わない import で E2E のビルドが通らなかった。そのため `void reloadPage;` にした。）

**(3) 文面のキーの値を旧い文へ戻す**（`ja.json` の 2 キー）:

```
$ pnpm exec vitest run src/lib/api-error-message.test.tsx --reporter=verbose   # EXIT=1
      Tests  5 failed | 20 passed (25)
 ✓ … コードの不具合の TypeError ・本文の無い 4xx は変えない
 ✓ … 本文のある誤りは今のまま(JSON ・JSON でない本文 ・構造で持つ本文)
 ✓ … unreachableMessage(M60-01) > それ以外は null(本文のある誤り ・本文の無い 4xx ・コードの不具合 ・Error でないもの)
```

赤の 5 本＝届かないの文を見るテスト（本文の無い 5xx ×2 ・fetch の失敗 ・5 言語 ・`unreachableMessage` の文）。**本文のある誤りのテストは緑のまま**（`E-950`）。

3 つとも戻した（バックアップからコピーして戻した。`git restore` は使えないため）。戻した後:

```
$ git status --short
 M web/src/App.entry.test.tsx      ← 破壊確認 1 を回数で赤にするための、テストの強化(コミット 16f696c)
```

---

## 6. 開発者の手動確認（§7.1-4）

### 6.1 結果（2026-11-19・開発者が手元の開発サーバーで確認。**(a)〜(e) すべて OK**）

| 観点 | 結果 |
|---|---|
| (a) サーバーを止めて読み込み直すと、文と［再読み込み］が出て繰り返さない | **OK** |
| (b) サーバーを起こして［再読み込み］で中へ入れる | **OK** |
| (c) 一覧の取り直しの失敗の文が新しい文 | **OK**。一覧を開いた後にサーバーを止め、絞り込みを変えて「エラーが発生しました: サーバーに接続できません。アプリが停止している可能性があります。（HTTP 500）」を確認した。1 回目は、製造の手順（DevTools で `/api/combos?…` を止める）が分かりにくく未了だった（名前の列は `combos?…` と出る）。そのため上の手順でやり直した |
| (d) ヘルスチェックの表示 | **作りどおり**（開発者の決定＝「このままでよい」）。サーバーを止めて `/health` を開くと、入口の表示（文 ＋（HTTP 500）＋［再読み込み］）が出た。`/health` も入口の内側にあるためである（§3.5）。ブラウザで `/api/health` を直に開いたときの「このページは動作していません」は API そのもの（Vite の proxy の本文の無い 500）で、アプリの画面ではない。ヘルスチェックの画面の枠の文（`/api/health` だけが失敗したとき）は確認していない（任意とした） |
| (e) スマホ幅 | **OK**（問題なし） |

### 6.2 製造の代替の撮影（手動確認の前に用意したもの）

クラウドの実行では製造が手で操作できないため、Playwright で (a) (b) (e) 相当を撮った（`M6001_SHOTS=1 make e2e-only P="m60-01"`、EXIT=0）:

| 観点 | 撮影 | 状態 |
|---|---|---|
| (a) サーバーを止めて読み込み直すと、文と［再読み込み］が出て繰り返さない | `docs/progress/M60-01-shots/entry-1280.png` ・`entry-390.png`（設定の要求だけを失敗させた。繰り返さないことは E2E が 10 秒の要求の回数で見る） | 製造の代替は済み。**開発者の確認待ち** |
| (b) サーバーを起こして［再読み込み］で中へ入れる | `after-reload-1280.png` ・`after-reload-390.png` | 製造の代替は済み。**開発者の確認待ち** |
| (c) 一覧の取り直しの失敗の文が新しい文 | 撮影なし（`m59-02a` の E2E が新しい文で緑） | **開発者の確認待ち** |
| (d) ヘルスチェックの表示 | 撮影なし（コードは変えていない。枠の中に新しい文が入る） | **開発者の確認待ち** |
| (e) スマホ幅 | `entry-390.png` ・`after-reload-390.png` | 製造の代替は済み。**開発者の確認待ち** |

---

## 7. 自己テストの結果（段 (ii)）

基準値は編集を始める前、着手基点 `29f6d64` で取った。E2E は他の検査と並べず、単独で回した。

```
# 基準値(着手基点 29f6d64)
make test-go-debug > base-go.txt 2>&1; echo "EXIT=$?"     → EXIT=0 ／ grep -cE "^--- FAIL" → 0
make test-web > base-web.txt 2>&1; echo "EXIT=$?"         → EXIT=0 ／ Test Files 334 passed (334) ／ Tests 4890 passed (4890)
make e2e > base-e2e.txt 2>&1; echo "EXIT=$?"              → EXIT=0 ／ 649 passed (12.4m) ／ ✘ 0 件
常設の検査 23 本(リリース系 5 本を除く全数)               → 23 本とも EXIT=0

# 実装後(段 (ii)。Go ・Vitest ・E2E は 16f696c)
make test-go-debug > ii-go.txt 2>&1; echo "EXIT=$?"       → EXIT=0 ／ grep -cE "^--- FAIL" → 0
make test-web > ii-web.txt 2>&1; echo "EXIT=$?"           → EXIT=0 ／ Test Files 335 passed (335) ／ Tests 4904 passed (4904)
make e2e > ii-e2e.txt 2>&1; echo "EXIT=$?"                → EXIT=0 ／ 652 passed (13.2m) ／ ✘ 0 件
```

- E2E の増え方: +3＝新しい spec の 3 本。Vitest の増え方: +14 本 ・+1 ファイル。
- `72d4655`（import 順の修正）は `App.entry.test.tsx` の import の並べ替えだけである。その後に `pnpm exec vitest run src/App.entry.test.tsx`（7 passed）と `tsc --noEmit`（EXIT=0）を回した。
- 段 (i) で名指しの spec を回した（`E-957`）: `make e2e-only P="m60-01 m59-02a"` → EXIT=0、7 passed。
- `cd web && pnpm typecheck:e2e` → EXIT=0。
- `make test-web-related F=…`（触ったファイル 11 本）→ EXIT=0、214 files ・3372 tests。

常設の検査（完了報告を書いた後の値）は §9.2 にある。

---

## 8. ■ 併せて更新が要るもの

- **CHANGE 番号**: 製造は起票しない（指示書の CHANGE の行＝設計卓が受理の手番で起票する）。原稿は設計伝達レポート §6 に書く。⇒ registry ・写しの更新は**なし**（設計卓の手番）。
- **マイグレの連番**: 使っていない（なし）。
- **版を上げた文書**: なし。
- **`DES-006` §11.3 の ja の文の逐語**（旧い文を引いている）と、**`DES-005` §4** は、設計卓が CHANGE で同時に直す（製造は `docs/design/` を編集しない）。
- **`docs-map.md`**: 再生成しない（`D-979`）。
- **`progress-log.md` の索引行**: 追記済み（`4d1f720` で足し、Phase C の後に取り込みの結果を 1 行足した）。
- **設計伝達レポート**: 作成済み（`docs/handover/design-reports/20261119-m60-01-design-exceptions.md`）。

---

## 9. レビューと取り込み

- **レビュー**: `docs/progress/m60-01-review.md`（`tacpendium-reviewer` で起動。報告書は製造が保存した）。重大（チェックリスト §6）は 0 件。
- **集計**: 高 1 ／ 中 1 ／ 低 3 ＝ 全 5 件。採用 5 ／ 不採用 0。**「高」の不採用は 0 件**。再レビューの往復 0 回（上限 2）。各指摘の採否と理由は、レビュー報告書末尾の「取り込み結果（自動トリアージ）」にある。
  - 高-1: `AuthGate.tsx:19` の godoc の旧い hook 名 → 直した（`3b8f230`）
  - 中-2: 本節に実装後の常設の検査を貼る → 下に貼った
  - 低-3 ・低-4: godoc ・テストの注記 → 直した（`3b8f230`）
  - 低-5: セットプレイの `fatalError` → 設計伝達レポート §4-2 に引き継いだ
- **作業ツリーの指紋**: レビューの前後で一致した（`e867bb58…`）。レビュー中に製造が progress-log の索引行のコミット（`4d1f720`）を足したので、指紋はそのコミットの後に取り直した（取り直す前の値 `6abbbd11…` は `e75ec22` のとき）。
- **Stop フックの結果ファイル**（`tmp/stop-checks-result.md`）の HEAD は、その時点の HEAD（`72d4655`）である。本報告の対象の HEAD とは違うので、下の表は本報告を書き終えた後に自分で回したものである。

### 9.1 取り込み後の段 (ii)（`3b8f230`。取り込みはコメント ・godoc ・テストの注記だけ）

```
make test-go-debug > c-go.txt 2>&1; echo "EXIT=$?"     → EXIT=0 ／ grep -cE "^--- FAIL" → 0
make test-web > c-web.txt 2>&1; echo "EXIT=$?"         → EXIT=0 ／ Test Files 335 passed (335) ／ Tests 4904 passed (4904)
make e2e > c-e2e.txt 2>&1; echo "EXIT=$?"              → EXIT=0 ／ 652 passed (13.0m) ／ ✘ 0 件
```

### 9.2 常設の検査（本報告 ・レビュー報告 ・設計伝達レポート ・progress-log を書き終えた後）

```
# 各 bash scripts/check-<名前>.sh > out 2>&1; echo EXIT=$? (リリース系 5 本を除く全数 23 本。1 本目は check-artifact-integrity.sh)
check-artifact-integrity.sh EXIT=0
check-actions-sha-pin.sh EXIT=0
check-browser-storage-keys.sh EXIT=0
check-change-number-sync.sh EXIT=0
check-code-doc-refs.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-derived-docs.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-doc-refs.sh EXIT=0
check-e2e-watch.sh EXIT=0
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

23 本とも EXIT=0。完了報告を入力に取る 3 本（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh`）は、本節を貼った後にもう一度回した（下）。

---

## 10. 横断の記録（設計伝達レポート §4 へ移す原稿）

- **ID**: `entry-reload-user-list-unknown-after-recovery`
  - **発生元**: M60-01（Plan の追加の点。`docs/progress/M60-01-completion-report.md` §1）
  - **未解消の理由**: サーバーが止まっている間に `CurrentUserProvider` の利用者の一覧 ・セッションの取得が失敗し（`retry: false`）、その後に設定が取れて中へ入ると、利用者の一覧が分からないまま動く。複数の利用者がいる環境では、選ぶ画面が出ないまま保存が 428 で断られ続ける（F5 で直る。データは壊れない）。M60-01 の［再読み込み］はページの再読込なので、ボタンの経路では起きない。残るのは、利用者の取得の時点では止まっていて設定の再試行（約 7 秒）の間に戻った場合と、今もある同じ型だけである。開発者の決定で本サブの外にした。
  - **再開に必要な条件**: 複数の利用者の環境で実害の報告がある ／ 入口の作り（`AuthGate` ・`CurrentUserProvider` ・`App` の 3 段のゲート）を見直す手番が来る。
  - **記録日・状態**: 2026-11-19 ・保留（開発者の判断＝記録で足りる）
- **観察（記録だけ）**: セットプレイの保存の失敗では、トーストとは別に `fatalError` へ `parsed.message` がそのまま出る（fetch の失敗なら英語の `Failed to fetch`、本文の無い 500 なら `HTTP 500`）。本サブは決定 3 のとおりトーストだけを直し、`fatalError` は変えていない。

---

*以上。*

```
# §9.2 を貼った後の再実行
check-progress-log-index.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-doc-inventory.sh EXIT=0（結果: 型に無いファイルなし）
bash scripts/check-md-emphasis.sh docs/progress/M60-01-completion-report.md docs/progress/m60-01-review.md docs/handover/design-reports/20261119-m60-01-design-exceptions.md → EXIT=0 ／ 検出 0 行
```
