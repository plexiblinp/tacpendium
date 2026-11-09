# M52-20 完了報告——TS の波 5：`SetupEditorPage.tsx` を分ける

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M52-20-split-setup-editor-page.md` v1.0.0 |
| ブランチ | `claude/quirky-carson-o6er6s`（claude/ ブランチの上で始まったため `git switch -c` は打っていない） |
| 着手基点 | `80477fb0`（Merge PR #444。`M52-16` のマージ済み） |
| コミット | 段 0 `2013942` ・import の並び `1cdb432` → 段 1 `ec714cd` ・フックのテスト `d45ee9a`（報告の文書のコミットを除く） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 ／ 依存の追加 0 |

## 1. 要約

- **段 0**＝ページの描画と外へ出したものの全体を凍結する golden（`web/src/pages/SetupEditorPage.golden.test.tsx`・**50 本＝シナリオ 49 ＋ 集合の一致 1**。期待値 `web/src/pages/testdata/setup-editor-page.golden.json`）。**差し替えたのは API の層（グローバルの `fetch`）だけ**で、子の部品（基本情報 ・レシピ ・成立条件 ・2 つのダイアログ）・フック ・i18n ・離脱ガード ・`BrowserRouter` は本物を使う。期待値は分ける前の実装で作り、prod を触る前にコミットした。
- **段 1**＝本体 598 行 ・自身の分岐 45 の部品を、**フック 6 本 ・部品 5 本**へ分けた（置き場は開発者が選んだ「新しいファイル」）。**分けた後の最大は 143 行（ページの本体）・自身の複雑度の最大 18**（目安 150 行 ・30 の内）。
- **段 0 の golden は段 1 の後も差 0**（期待値を再生成していない）。識別子の多重集合（`--dump`）・className ・testid ・`t("…")` の多重集合も前後で差 0。既存の 4 本のテストは 1 行も直していない。
- `scc`＝`SetupEditorPage.tsx` 98 / 650 / 461 → **11 / 156 / 129**。TS の「Complexity 60 超 または Lines 600 超」の表から外れた。
- 分けて直に呼べるようになった保存の入口の早期の return 5 腕にテストを足し（`useSetupSave.test.tsx` 6 本）、分けた 12 ファイルの分岐のカバレッジは **156/156**。

## 1.1 Plan の承認（§9.4）

AskUserQuestion への開発者の回答（2026-11-08）:

- §9.4-1 置き場＝「**新しいファイル（推奨）**」

その後、計画（ExitPlanMode）が承認された。

## 2. §3.3 着手前の確認の結果

| # | 確認 | 結果 |
|---|---|---|
| 1 | 作業ブランチ ・依存 ・`check-code-doc-refs.sh` | `claude/quirky-carson-o6er6s` ／ `M52-16` はマージ済み（`e628013`〜`40b17e7` が基点に入っている）／ EXIT=0「どの種類もベースラインから増えていない」 |
| 2 | 基準 `611c253` の後の変更 | `git log 611c253..HEAD -- web/src/pages/SetupEditorPage.tsx` は 0 件 |
| 2 | `scc` 3.7.0（`GOBIN=<scratchpad>/bin go install github.com/boyter/scc/v3@v3.7.0`） | 98 / 650 / 461（RESEARCH-02 §2.1 と一致） |
| 2 | 関数 ・部品（`fnlines.js`。RESEARCH-02 §1.4 を逐語で scratchpad へ写した） | 本体 598 行 ・自身 45 ・内側込み 84 ／ `handleError` 35 ・`handleSave` 33 ・`runCreateWithTrashCheck` 25 ・`runCreate` 36 ・`handleTrashRestore` 29 ／ JSX の `main` 180 行（RESEARCH-02 §2.2 ・§4.1 と一致） |
| 5 | `--dump` ・多重集合の前 | `--dump` 830 行 ／ `className=` 18 ・testid 5（`data-testid=` 4 ＋ `testIdPrefix=` 1）・`t("…")` 19（scratchpad に保存） |
| 6 | 段 (ii) の基準値 | `pnpm install --frozen-lockfile` EXIT=0（`@vitest/coverage-v8` 4.1.12 が入った）／ `make test-web` EXIT=0（302 ファイル ・4,235 本）／ `make test-go-debug` EXIT=0（`ok` 73 行 ・FAIL 0） |

指示書 §3.1 の `docs/design/05-screen-design.md` §5.9 は、見出しを `grep` で確かめてから読んだ（1335 行 `### 5.9 セットプレイ登録・編集`。§5.9.1 コピー ・§5.9.2 自動命名を含む）。

## 3. 段 0——安全網（prod を触る前にコミット `2013942`）

### 3.1 golden の形（`M52-overview` §5.2 の型を写した。違う所は太字）

- 1 シナリオ＝操作の列。各手番の後に `{ step, dom, effects }` を 1 つ積む。比較は `toEqual` で丸ごと。
- `dom`＝**`document.body` の木**（ダイアログのポータルと離脱ガードの印 `unsaved-changes-armed` を含む）。タグ ・`data-testid` ・`type` ・`role` ・`aria-label` ・`aria-pressed` ・`aria-expanded` ・`aria-checked`（**この 4 種だけ**。`aria-describedby` ・`aria-hidden` ・`aria-required` は凍結していない＝レビュー 中-1）・`data-state` ・`placeholder` ・`href` ・`hidden` ・`for` ・`lang` ・`data-page-width` ・`data-locked` ・入力の値 ・checked ・selected ・disabled ・focus と自身の文言。className は持たない。
- `effects`＝1 本の列に呼ぶ順で：**`fetch`（method ・URL ・body）**・トースト（`sonner` の関数ごと）・**`window.history` の `pushState` ・`replaceState` ・`go`（同期で記録。state は離脱ガードの番人かどうかだけ）**・遷移の結果（`useLocation` の pathname ＋ search）・`window.location.reload`・`QueryClient.invalidateQueries` のキー（実物を包む）・`console.warn`。
- **差し替えは API の層だけ**＝`fetch` を `vi.stubGlobal` で差し替え、`<method> <url>` の表から応答を返す。`setupApi` の create ・update ・restore は `fetchJSON` を通らず素の `fetch` を呼ぶため、共通の点は `fetch` しかない。応答を待たせる（保存中 ・確認中を見る）・投げる（通信の誤り）も表で指定する。表に無い要求は 404 で返り、記録に残る（最終の期待値では表に無い要求は 0 件）。
- **ルータは本番と同じ `BrowserRouter`**（`main.tsx`）。離脱ガードは `window.history` に番人を積み、`history.go(-2)` で戻るため、`MemoryRouter` では「戻る」が観測できなかった（初版で `edit-save-success` に遷移が無いことに気づいて直した）。履歴はシナリオの先頭で `replaceState` ・`pushState` で積み直す。
- **`window.location.reload`**＝jsdom の `reload` は書き換えられない（non-writable ・non-configurable）が、`window.location` 自体は configurable なので、`Proxy` に差し替えて呼び出しを記録した（`afterAll` で戻す）。
- 言語＝`react-i18next` をスタブにせず `@/lib/i18n` を使い、シナリオごとに `i18n.changeLanguage`。en は 8 シナリオ（新規 ・編集の初期表示 ・登録 ・保存の警告 ・通信の誤り ・復元の警告 ・版不一致 ・コピー）。
- キーボード＝**本画面は独自のキー処理を持たない**（`onKeyDown` 等 0 件）。`user-event` で名前の欄をクリックして打つ → `tab()` で説明へ → 打つ → 保存ボタンへ focus して `{Enter}` の 1 シナリオ（`keyboard`）。
- 落ち着かせ方＝各手番の後に `act(async () => setTimeout 0)` を 5 回。React の警告（`console.error`）はシナリオごとに空であることを確かめる。React Router の将来のフラグの告知（プロセスで 1 回だけ出る）は `console.warn` の記録から除いた（シナリオの順で出方が変わるため）。
- **シナリオの後片づけ**＝離脱ガードは外れるときに `history.go` で番人を下ろし、その popstate は非同期に来る。後片づけの前に落ち着かせないと次のシナリオへ持ち越し、初版では `edit-version-conflict-no-parent` が実行ごとに揺れた。⇒ `unmount` の後に落ち着かせてから history を戻す形にした。

**シナリオ（49）と必須の観点**

| 観点 | シナリオ |
|---|---|
| 本物の子との結線 | `create-wiring-success`（空白の名前 → 名前 ・説明を打つ → 仮想コントローラのプルダウンで 2 手 → 成立条件のセル → 作成 API の body に全部が載る）・`create-wiring-success-en` ・`edit-save-success`（説明を空にする ・1 手足す → PATCH の body と版）・`keyboard` |
| 言語（ja ・en） | 上の 8 本の `-en` ／ ほかは ja |
| 保存 | 新規の成功（警告なし ／ 警告あり〔既知の VAL-S07 と未知のコード〕）・保存中の表示と 2 回目の押下（`create-saving-and-reentry`）・押せない（キャラが分からない ／ 名前が空 ・空白）・読み込み中 ・読み込みの誤り ・名前 ／ 説明 ／ 技の無い行の読み込み（`edit-null-fields` ・`copy-null-fields`） |
| 競合 ・重複 ・誤り | 版不一致 → 読み込み直す（2 段の確認 → `location.reload`）／ 閉じる（en）／ 親の無いとき見る先が出ない ・重複（id あり → リンク → 確認で離れる → 移った先でバナーが消える ／ id なし）・400 の検証 → 直して再送 ・404 ・500 ・`fetch` が投げる（ja ・en）・誤りの後に成功して表示が消える ・編集で重複 → 404 |
| ゴミ箱からの復元 | 候補 1 件 → 復元（警告なし ／ 警告あり ja ・en）・復元の失敗 → ダイアログが残る → 取り消す → もう一度保存 ・候補 2 件から選ぶ ・新しく作る（保存の警告の既知のものを落とす ／ 警告なし）・確認自体の失敗 → そのまま作成（`console.warn` を記録）・確認中の 2 回目の押下 |
| コピー | `?copyFrom=` で投入（成立条件は空のまま ・dirty にならない → 1 手足すと dirty → 確認で留まる → 保存）・en ・`copyFrom=0` は無視 ・編集からコピーの導線 ・親の無いときは導線が出ない（`edit-no-parent`） |
| 離脱ガード | 新規で何も触らずキャンセル ・説明だけ入れて上のリンク → 留まる → 下のボタン → 離れる ・成立条件だけ入れる ・編集で何も触らず戻る ・入れて戻る（`history.go(-2)`）・入れて元の値へ戻すと dirty でない ・保存の後は確認を出さない（成功のシナリオの全部） |

### 3.2 通っていない分岐の処遇の表（`--coverage` で実測。分ける前の実装 ・段 0 の golden ＋ 既存の 4 本）

段 0 の初版（46 シナリオ）の直後に測ったところ、分岐 92.94% ・行 100%。通っていない腕は 11。

| 行（基点の `SetupEditorPage.tsx`） | 腕 | 処遇 |
|---|---|---|
| 114 ・117（編集の読み込み：`name ?? null` ・`moveId ?? undefined`） | 右の腕 | **足した**＝`edit-null-fields`（名前 ・説明 ・技の無い行） |
| 139 ・142（コピー元の投入：同じ 2 つ） | 右の腕 | **足した**＝`copy-null-fields` |
| 323（保存前の確認の body：`moveId ?? null`） | 右の腕 | **足した**＝`copy-null-fields`（技の無い行のまま保存） |
| 362（新しく作る：`data.warnings ?? []`） | 右の腕 | **足した**＝`trash-create-new-no-warnings` |
| 281（`handleSave` の再入ガード） | return の腕 | **画面からは到達できない**＝`saveInFlightRef` が立つのは登録の送信中だけで、その間は `isSaving` で保存ボタンも物理コントローラの `canSave` も止まる。⇒ **段 1 で到達可能になったのでテストを足した**（§5.4） |
| 289 ・316 ・345（登録で親コンボ ・キャラが無い） | return の腕 | **画面からは到達できない**＝キャラが分からない間は `saveDisabled`。親コンボの id は登録のルートでは必ずある ⇒ 同上 |
| 293（編集で対象が読み込まれていない） | return の腕 | **画面からは到達できない**＝読み込み前はキャラが分からず `saveDisabled` ⇒ 同上 |

足した後（49 シナリオ）：分岐 96.79% ・行 100%（golden だけでも同じ値）。残りは上の到達できない 5 腕。

### 3.3 呼ぶ順の入れ替え（段 1 の前・基点の実装で。`M52-overview` §4-10 ・§4-11）

| # | 入れ替え | 結果 |
|---|---|---|
| A | 登録の成功：保存の警告のトースト ⇄ 親コンボへの遷移 | **赤**（`create-save-warnings` ・同 en ・`trash-create-new-suppresses` ・`trash-check-fails-then-create`） |
| B | 登録の成功：`markSaved` を遷移の後へ | 緑＝**観測できない**（同じコールバックの中の setState と、その state を読まない遷移。React 18 がまとめる） |
| C | 復元の成功：トースト ⇄ `navigate` | **赤**（復元の 4 シナリオ） |
| D | 編集の成功：`markSaved` を戻るの後へ | 緑＝観測できない（B と同じ理由） |
| E | 新しく作る：ダイアログを閉じる ⇄ `runCreate` | 緑＝観測できない（setState と非同期の送信の開始。描画は 1 回にまとまる） |
| F | `handleError`：版不一致のモーダルを立てるのを先頭へ | 緑＝観測できない（同じ同期の処理の中の setState どうし） |
| G | 拒否の表示を消す effect を、読み込みの投入の effect の後へ（分けた後に親が決める effect の順） | 緑＝観測できない（互いに別の state を書く effect どうし） |
| H | 保存前の確認：`setCheckingTrash(false)` を分岐の後へ | 緑＝観測できない（`await` の後の同じ同期の区間） |
| I | `handleSave`：拒否の表示を消すのを、モードの分岐 ・早期の return の後へ | 緑＝観測できない（早期の return は画面から到達できない＝§3.2。その外では同じ同期の区間） |

- **初版では A ・C も緑だった。** 遷移を `useLocation` の effect でだけ記録していたため、同期で出るトーストが常に先に積まれていた。⇒ `history.pushState` ・`replaceState` ・`go` を同期で記録する形へ直し（§3.1）、A ・C が赤になることを確かめた。期待値はどちらも分ける前の実装で作り直した（段 0 のコミットの前）。
- B ・D ・E〜I は原理的に観測できない組である（`E-872`。副作用の無い setState どうし、または setState とその state を読まない呼び出し）。golden に入力を足しても差は出ない。

### 3.4 段 0 の 3 回（基点の実装 ・凍結した期待値と比べる）

コミットした golden（50 本）を、基点の実装（scratchpad の控えを一時的に `pages/SetupEditorPage.tsx` へ戻した）と、段 1 の後（`git show HEAD:` で戻した）でそれぞれ 3 回回した。

```text
# cd web && pnpm exec vitest run src/pages/SetupEditorPage.golden.test.tsx
base run1 EXIT=0       Tests  50 passed (50)
base run2 EXIT=0       Tests  50 passed (50)
base run3 EXIT=0       Tests  50 passed (50)
head run1 EXIT=0       Tests  50 passed (50)
head run2 EXIT=0       Tests  50 passed (50)
head run3 EXIT=0       Tests  50 passed (50)
# 警告の行（stderr ・warning）0 ／ 戻した後の git status --short：0 行
```

（途中の 46 シナリオの版でも 3 回とも緑だった。その後に §3.2 の 3 シナリオと §3.3 の history の記録 ・後片づけを足して期待値を作り直し、コミットした。上の 6 回はコミットした版である。）

## 4. 段 1——分割（`ec714cd`）

### 4.1 切れ目（名前と形は推測で置いた＝§9.2）

| 新しい単位 | 置き場 | 中身（書き順を変えずに移した） |
|---|---|---|
| `useSetupEditorTarget` | `features/setup/hooks/useSetupEditorTarget.ts` | URL の解釈（親コンボ ・セットプレイの id ・モード ・コピー元）・3 つの読み込み（返すのは編集対象 ・コピー元の 2 つ＝レビュー 低-2）・キャラの id ・「ほかの人の内容を見る」の親 ・読み込み中か |
| `useSetupSaveRejection` | `features/setup/hooks/useSetupSaveRejection.ts` | 拒否の state 5 つ ・対象が変わったら消す effect ・`handleError` ・消す処理（`clearRejection`＝`handleSave` の先頭の 5 行をそのまま） |
| `useSetupEditorForm` ＋ `setupDirtyKey` | `features/setup/hooks/useSetupEditorForm.ts` | 入力の state 4 つ ・離脱ガードの基準値 ・編集とコピーの投入の effect ・`useUnsavedChangesGuard` ・`markSaved` ・`handleFormChange` |
| `useSetupSave` | `features/setup/hooks/useSetupSave.ts` | 保存の後の離脱（確認なし）・編集の mutation ・`isSaving` ・`handleSave`。下の 2 本を組み立てる |
| `useSetupCreate` | `features/setup/hooks/useSetupCreate.ts` | 登録の mutation ・再入ガードの ref ・`runCreate` |
| `useSetupPreSaveTrash` | `features/setup/hooks/useSetupPreSaveTrash.ts` | 復元の mutation ・候補 ・確認中 ・復元の失敗の state ・`runCreateWithTrashCheck` ・ダイアログの 3 つのハンドラ |
| `SetupEditorHeader` | `features/setup/components/SetupEditorHeader.tsx` | 戻る導線 ・h1 ・コピーの導線の区画 |
| `SetupSaveRejectionNotice` | `features/setup/components/SetupSaveRejectionNotice.tsx` | 重複のバナーとリンク ・そのほかの誤り |
| `SetupEditorFields` | `features/setup/components/SetupEditorFields.tsx` | 基本情報 ・レシピ ・成立条件 ・入力の誤り |
| `SetupEditorActions` | `features/setup/components/SetupEditorActions.tsx` | 保存とキャンセルのボタン |
| `SetupEditorDialogs` | `features/setup/components/SetupEditorDialogs.tsx` | 保存前の重複のダイアログ ・競合のダイアログ |
| `SetupEditorPage`（残り） | `pages/SetupEditorPage.tsx` | フックの組み立て ・キャンセル ・読み込み直し ・押せない条件 ・早期の return ・画面名 ・配置 |

- **`export` は `SetupEditorPage`（引数なし）だけで、名前 ・パスとも不変**（`router.tsx` と 4 本のテストが指す）。
- **既存の 4 本のテストは 1 行も直していない。** `vi.mock` は子の部品 ・フック ・`react-i18next` のモジュールを指しており、分けた先もそのモジュールを import するので効き続ける（緑で確かめた）。
- **effect の登録順は元と同じ**（拒否を消す → 編集の投入 → コピーの投入 → 離脱ガード）。そのため `useSetupSaveRejection` を `useSetupEditorForm` より先に呼ぶ。state の宣言の順 ・フックを呼ぶ順は一部変わった（`useParams` ・`useSearchParams` ・`useTranslation` ・`useNavigate` の順、`useLeaveWithoutConfirm` ・mutation 3 本の順）。どれも互いに依らず、観測できない（§3.3 G と同じ型。§6 の X4 で確かめた）。
- `handleConflictReload` ・`saveDisabled` ・`handleCancel` は、目安に入るのでページに残した（`saveDisabled` は「ここ 1 か所」の注記どおり）。
- 新しく書いた TSDoc ・コメントに識別子は書いていない（§4-8）。既存のコメントは識別子ごと移し、直後の 1 文と読み合わせた。
- **途中で目安から外れた所**＝最初の形ではページの本体が 151 行だった。キャラの id ・親 ・読み込み中かの導出（「何を開いているか」の塊）を `useSetupEditorTarget` へ移して 143 行にした。

### 4.2 範囲の外のファイルの注記の追随（§2.3・コメントだけ）

| ファイル | 前 | 後 |
|---|---|---|
| `web/src/features/setup/errors.ts:14` | (SetupEditorPage の handleError に理由がある) | (useSetupSaveRejection の handleError に理由がある) |
| `web/src/features/setup/components/SetupRecipeEditor.tsx:46` | 保存導線は SetupEditorPage が持つため上から渡す | 保存導線は SetupEditorPage(保存の入口は useSetupSave)が持つため上から渡す |
| `web/src/features/setup/components/SetupRecipeEditor.test.tsx:449` | (SetupEditorPage の setSteps と同じ) | (SetupEditorPage が useSetupEditorForm の setSteps を渡すのと同じ) |

## 5. 前後の比較（§4.3）

### 5.1 判定の表

| # | 見るもの | 前 | 後 | 判定 |
|---|---|---|---|---|
| 1 | Vitest ・E2E ・`go test` ・段 0 の golden ・常設の golden | §2（基準値） | §7 | §7 に結果 |
| 2 | `export` の名前と型 | `SetupEditorPage()` | 同じ | 同じ |
| 3 | 移したコードを指す注記 | — | §5.3 | 走査済み |
| 4 | `scc` ・関数 ・部品 ・行のカバレッジ | §2 ・§3.2 | §5.4 | 表 |
| 6 | 守られていない分岐 | §3.2 の到達できない 5 腕 | 分けて直に呼べるようになったのでテストを足した（§5.4） | — |
| 7 | 識別子 | `check-code-doc-refs.sh` EXIT=0 ／ `--dump` 830 行 | EXIT=0 ／ **段 0 の木（`1cdb432`）と `diff` → 差 0** | 同じ |
| 10 | 段 0 の golden | 50/50 | **50/50（期待値を再生成していない）** | 差 0 |
| — | className ・testid ・`t("…")` の多重集合（§5.2-7） | 18 ・5 ・19 | 18 ・5 ・19。`diff` → 差 0 ・差 0 ・差 0 | 同じ |

- 識別子：着手の直後に取った `--dump`（段 0 の前）と段 1 の後を比べると 4 行が違う（VAL-R04 28 → 30 ・VAL-S02 37 → 38 ・VAL-S07 61 → 62 ・VAL-X99 4 → 5）。**どれも段 0 の golden のテストの fixture の文字列の数と一致する**（R04 2 ・S02 1 ・S07 1 ・X99 1）。分割の分を切り分けるため、段 0 の木（`git archive 1cdb432` を scratchpad へ展開）で `--dump` を取り、段 1 の後と比べて **差 0** を確かめた。
- 多重集合の式（`M52-16` 設計伝達レポート §4-1 の 7。`t(` だけ `setplay.` を `[A-Za-z]+\.` に広げた）：

```bash
grep -oE 'className=("[^"]*"|\{`[^`]*`\}|\{[^}]*\})'
grep -oE 'data-testid=\{?["`][^"`]+["`]|testIdPrefix="[^"]+"|fieldsetTestId="[^"]+"'
grep -oE 't\(["`][A-Za-z]+\.[^"`]+["`]'
# 前＝基点の SetupEditorPage.tsx 1 本 ／ 後＝分けた 12 ファイルを cat してから
```

### 5.2 段 0 の golden（段 1 の後）

```text
# cd web && pnpm exec vitest run src/pages/SetupEditorPage
 Test Files  5 passed (5)
      Tests  109 passed (109)        （golden 50 ＋ 既存の 4 本 59）
```

### 5.3 移したコードを指していた注記（4 系統）

| 系統 | 走査 | 結果 |
|---|---|---|
| (1) 旧位置 `SetupEditorPage.tsx:<行>` | `grep -rnE "SetupEditorPage\.tsx:[0-9]+"`（`docs/progress` ・設計伝達レポートを除く） | 0 件 |
| (2) 前提の語 | 移したコメントの「下の」「上部」「ここ 1 か所」「下記の理由」「この画面に 6 か所」を、直後の 1 文と読み合わせた | 「下の useEffect(hydrate)」「下の ConflictDialog のコメント」「下記の理由」は移した先でも同じ並び。「ここ 1 か所」（`saveDisabled`）はページに残した。**「この画面に 6 か所ある `mode === "create"` の分岐」は基点の時点で既にコードに 9 か所あった**（前後とも 9）。レビュー 高-1 で数を書かない形へ直した（§8） |
| (3) 素のファイル名 ・部品名と、移した関数名 ・手順の語 | `grep -rn "SetupEditorPage" web/src web/e2e internal cmd scripts`（import と `router.tsx` を除く） | 4 件。3 件を直した（§4.2）。残り 1 件＝`ComboEditor.tsx:1091`「(SetupEditorPage.tsx と同じ作法へ揃える)」は、押せない条件（`saveDisabled`）と保存中の表示（`isSaving`）を分ける作法を指し、ページは今も両方を別に持って `SetupEditorActions` へ渡しているため正しい。直していない |
| (4) `docs/design/` の `<pkg>/<file>` | `grep -rn "SetupEditorPage" docs/design/` | 3 か所（設計卓が直す＝設計伝達レポート §1-3）。`testid-convention.md:83-84` の `setup-editor-duplicate-setup`・`-link` の所在は `SetupSaveRejectionNotice.tsx` へ移った ／ `05-screen-design.md:1380` の「`SetupEditorPage` には `mode === "create"` の分岐が 6 か所」は、今は 5 ファイルに分かれている ／ `supp-001-detailed-design.md:1021` のファイルの木は今も正しい |

### 5.4 複雑度 ・行数 ・行のカバレッジ（前 → 後）

**`scc` 3.7.0（Lines / Code / Complexity）**

| ファイル | 前 | 後 |
|---|---|---|
| `pages/SetupEditorPage.tsx` | 650 / 461 / 98 | **156 / 129 / 11** |
| `hooks/useSetupEditorTarget.ts` | — | 73 / 42 / 16（取り込みの後。前は 73 / 43 / 16） |
| `hooks/useSetupSaveRejection.ts` | — | 102 / 58 / 12 |
| `hooks/useSetupEditorForm.ts` | — | 124 / 81 / 12 |
| `hooks/useSetupSave.ts` | — | 105 / 84 / 9 |
| `hooks/useSetupCreate.ts` | — | 90 / 67 / 6 |
| `hooks/useSetupPreSaveTrash.ts` | — | 128 / 92 / 9 |
| `components/SetupEditorHeader.tsx` | — | 81 / 54 / 7 |
| `components/SetupSaveRejectionNotice.tsx` | — | 48 / 39 / 4 |
| `components/SetupEditorFields.tsx` | — | 83 / 69 / 6 |
| `components/SetupEditorActions.tsx` | — | 35 / 29 / 0 |
| `components/SetupEditorDialogs.tsx` | — | 74 / 61 / 6 |
| 計 | 650 / 461 / 98 | 1,099 / 805 / 98 |

**関数 ・部品（`fnlines.js`。行数 ・自身の分岐 ・内側込み）**

| 単位 | 前 | 後 |
|---|---|---|
| `SetupEditorPage`（本体） | 598 ・45 ・84 | **143 ・11 ・12** |
| `useSetupEditorTarget` | — | 60 ・18 ・18 |
| `useSetupSaveRejection` ／ 中の `handleError` | — ／ 35 ・7 | 87 ・1 ・7 ／ 35 ・7 |
| `useSetupEditorForm` ／ `setupDirtyKey` | — ／ 8 ・1 | 97 ・1 ・13 ／ 8 ・1 |
| `useSetupSave` ／ 中の `handleSave` | — ／ 33 ・7 | 76 ・3 ・9 ／ 29 ・7（先頭の 5 行が `clearRejection()` の 1 行になった） |
| `useSetupCreate` ／ 中の `runCreate` | — ／ 36 ・4 | 61 ・1 ・8 ／ 36 ・4 |
| `useSetupPreSaveTrash` ／ `runCreateWithTrashCheck` ・`handleTrashRestore` | — ／ 25 ・5 ・29 ・1 | 101 ・1 ・8 ／ 25 ・5 ・29 ・1 |
| 部品 5 本 | — | 最長 63 行（`SetupEditorHeader`）・自身の最大 5 |

**目安（1 つの関数 ・部品が 150 行超 または 自身の複雑度 30 超）に当たるもの＝0。**

**行のカバレッジ**（`pnpm exec vitest run --coverage --coverage.include=<分けた 12 ファイル> src/pages/SetupEditorPage src/features/setup/hooks/useSetupSave.test.tsx`）

| 時点 | 分岐 | 行 |
|---|---|---|
| 段 0 の初版の直後（基点の 1 ファイル） | 92.94% | 100% |
| 段 0 の完成（基点の 1 ファイル） | 96.79% | 100% |
| 段 1 の後（12 ファイル ・テストは golden ＋ 既存の 4 本） | 96.79%（未通過は §3.2 の 5 腕が移った先＝`useSetupSave.ts` 66 ・70 ・74 ／ `useSetupPreSaveTrash.ts` 51 ／ `useSetupCreate.ts` 53） | 100% |
| 段 1 の後 ＋ `useSetupSave.test.tsx`（`d45ee9a`） | **100%（156/156）** | **100%（175/175）** |

`useSetupSave.test.tsx`（6 本）＝登録の送信中の 2 回目の呼び出しは何も送らず拒否の表示も消さない ／ 登録でキャラが無ければ何も送らない ／ 編集で対象が読み込まれていなければ送らない ／ 読み込まれていれば PATCH を送る（対照）／ `useSetupCreate` は親コンボが無ければ送らない ／ `useSetupPreSaveTrash` はキャラが無ければ確認も登録もしない。

### 5.5 変更統計（`E-225`。`git diff --stat 80477fb`）

```text
 .../setup/components/SetupEditorActions.tsx        |    35 +
 .../setup/components/SetupEditorDialogs.tsx        |    74 +
 .../setup/components/SetupEditorFields.tsx         |    83 +
 .../setup/components/SetupEditorHeader.tsx         |    81 +
 .../setup/components/SetupRecipeEditor.test.tsx    |     2 +-
 .../setup/components/SetupRecipeEditor.tsx         |     2 +-
 .../setup/components/SetupSaveRejectionNotice.tsx  |    48 +
 web/src/features/setup/errors.ts                   |     2 +-
 web/src/features/setup/hooks/useSetupCreate.ts     |    90 +
 web/src/features/setup/hooks/useSetupEditorForm.ts |   124 +
 .../features/setup/hooks/useSetupEditorTarget.ts   |    73 +
 .../features/setup/hooks/useSetupPreSaveTrash.ts   |   128 +
 web/src/features/setup/hooks/useSetupSave.test.tsx |   169 +
 web/src/features/setup/hooks/useSetupSave.ts       |   105 +
 .../features/setup/hooks/useSetupSaveRejection.ts  |   102 +
 web/src/pages/SetupEditorPage.golden.test.tsx      |   842 +
 web/src/pages/SetupEditorPage.tsx                  |   668 +-
 .../pages/testdata/setup-editor-page.golden.json   | 33922 +++++++++++++++++++
 18 files changed, 35966 insertions(+), 584 deletions(-)
```

**新しいファイル 14 本はどれも `+` だけ**。deletions は `SetupEditorPage.tsx`（外へ移した分）と、注記を 1 行ずつ直した 3 ファイルだけ。

## 6. 破壊確認（指示書 §4.4。段 1 の後のコードで。1 か所ずつ壊し、scratchpad の控えから `cp` で戻した）

```text
# cd web && pnpm exec vitest run src/pages/SetupEditorPage src/features/setup
X1 呼ぶ順の入れ替え（useSetupCreate の登録の成功：保存の警告のトースト ⇄ 親コンボへの遷移）
   EXIT=1  Tests 4 failed | 273 passed (277)
   failed: create-save-warnings ・create-save-warnings-en ・trash-check-fails-then-create ・trash-create-new-suppresses
X2 フックの中の分岐（useSetupSaveRejection：重複のトーストの分岐を通さない＝通信エラーの文言になる）
   EXIT=1  Tests 4 failed | 273 passed (277)
   failed: create-duplicate-no-id ・create-duplicate-with-link ・create-error-then-success-clears ・edit-duplicate-and-not-found
X3 部品の中の分岐（SetupSaveRejectionNotice：既存へのリンクの出し分けを逆に）
   EXIT=1  Tests 37 failed | 240 passed (277)
   最初の赤＝既存の SetupEditorPage.test「id があれば /setups/:id へのリンクを出す」「id が無ければリンクを出さない」と
            golden の create-duplicate-with-link（「Unable to find an element by: [data-testid="setup-editor-duplicate-setup-link"]」）
X4 分けた後に親が決める順（ページで useSetupSaveRejection と useSetupEditorForm を呼ぶ順を入れ替える）
   EXIT=0  Tests 277 passed (277)   ← 観測できない（§3.3 G と同じ型）
# 4 本とも build failed ・型の誤り（error TS ・Transform failed）の行 0
# 戻した後の git status --short：0 行
```

- X1 ・X2 の赤は差の中身を読んで、入れ替えた ・壊した所そのもの（トーストと `history.replaceState` の前後 ／ トーストの文言）であることを確かめた。
- **X3 の 37 本のうち、壊した所を直に見ているのは既存の 2 本と golden の重複の数本で、残りは連鎖である。** golden のシナリオが途中で例外を投げると、後片づけ（`unmount` ・history の戻し）が走らず、包んだ `history.pushState` が次のシナリオへ残る。⇒ 偽の緑にはならないが、赤の数が膨らむ。段 1 の後に段 0 のテストを書き換えないため直していない（設計伝達レポート §4 に型への足しとして書く）。

## 7. テスト（段 (ii)）

**取り込みの後（`0a2b472`）に回し直した値**（段 1 の直後〔`d45ee9a`〕の 1 回目も同じ件数 ・EXIT=0 だった＝Go `ok` 73 ・Vitest 304 / 4,291 ・E2E 595 passed）。出力はファイルへ全量を落とし、パイプを挟まずに終了コードを取った。`pnpm install --frozen-lockfile` は着手の直後に EXIT=0。

```text
# make test-go-debug > go-iii.txt 2>&1; echo "EXIT=$?"
GO EXIT=0        grep -c "^ok" → 73   grep -cE "^--- FAIL|^FAIL" → 0
# make test-web > web-iii.txt 2>&1; echo "EXIT=$?"
WEB EXIT=0
 Test Files  304 passed (304)
      Tests  4291 passed (4291)        （前 302 / 4,235 → +2 ファイル ・+56 本＝golden 50 ＋ useSetupSave 6）
# make e2e > e2e-iii.txt 2>&1; echo "EXIT=$?"
E2E EXIT=0
  595 passed (11.5m)     grep -c "✘" → 0
  SetupEditorPage の testid を使う 5 spec（m19-07 ・m24-05 ・m44-05 ・m45-03 ・m50-03）の ✓ 行 37
```

常設の検査（`check-artifact-integrity.sh` を 1 本目に、`scripts/check-*.sh` の全数 26 本からリリース系 5 本を除いた 21 本。**完了報告 ・レビュー報告 ・設計伝達レポート ・索引行を書き終えた後に回した**）：

```text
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
# 新しく作った報告 3 本：bash scripts/check-md-emphasis.sh <完了報告> <レビュー> <設計伝達レポート> → EXIT=0 ・検出 0 行
```

## 8. 判断したこと ・推測で進めた点 ・段 0 で固定した怪しい振る舞い

- **推測で決めた点**（§9.2）＝golden の差し替えの層（`fetch`）・ルータ（`BrowserRouter`）・`location.reload` の記録の仕方 ・シナリオの選び方 ・フックと部品の名前と境目。
- **段 0 で固定した怪しい振る舞い**：
  1. **404（親コンボが見つからない ／ 対象が削除された）と 500 のトーストは「通信エラーが発生しました。」になる**（`handleError` の最後の `else`）。画面の上には同時にサーバのメッセージが出る（`create-not-found` ・`create-server-500` ・`edit-duplicate-and-not-found`）。通信は成立しているのに「通信エラー」と告げる。`DES-005` §5.9 の「保存失敗時はトースト通知（409 重複/バリデーション/通信エラーで出し分け）」の 3 分類の外の誤りがすべて通信エラーへ寄る形で、契約とは食い違わないが文言が事実と合わない。直していない。
  2. **新規登録で何かを入力した状態で、重複のバナーの「既存のセットプレイを開く」を押すと、離脱の確認が出る**（`create-duplicate-with-link`）。保存は拒否されて入力は残っているので確認が出るのは一貫しているが、利用者が案内に従って押すと確認を求められる。直していない。
- **基点の時点の古い注記**＝`useSetupEditorTarget.ts`（元 `SetupEditorPage.tsx` 54 行）の「この画面に 6 か所ある `mode === "create"` の分岐〔…6 つ…〕」。コードの `mode === "create"` は基点で既に 9 か所（前後とも 9）。**最初は直さずに残したが、レビュー 高-1 を受けて、数を書かない形へ直した**（`0a2b472`。識別子は不変 ・`--dump` 差 0）。同じ「6 か所」が `docs/design/05-screen-design.md:1380` にある（設計伝達レポート §1-3）。

## 9. 設計伝達レポートへ渡すもの（§7.4）

`docs/handover/design-reports/20261108-m52-20-design-exceptions.md` に作った。§1-1＝前後の数 ・多重集合の差 ・固定した怪しい振る舞い 2 件 ／ §1-2＝`M52-overview` §6 の常設の golden の行の原稿（観測できない入れ替えの注記を含む）／ §1-3＝設計書の 3 行 ／ §4-1＝TS の波の型に足すこと 6 点 ／ §4-2＝followup の候補 2 件。

## 10. ■ 併せて更新が要るもの

- CHANGE 番号の消費＝**なし**（自採番 0）。
- マイグレの連番＝**なし**（消費 0）。
- 版を上げた文書＝**なし**。
- `M52-overview` §6 の常設の golden の行＝設計卓が受理の手番で足す（原稿は設計伝達レポート §1-2）。
- `docs/design/` の 3 か所（§5.3 (4)）＝設計卓が直す（設計伝達レポート §1-3）。
- `docs/handover/code-facts.md` ・`docs-map.md` の再生成＝設計卓（`D-979`）。
- `progress-log.md` の索引行＝足した（§11.3）。

## 11. Phase B〜D（レビュー ・取り込み ・記録）

### 11.1 Phase B（レビュー）

会話の文脈を引き継がない新しい subagent（fork でない）が `docs/progress/m52-20-review.md` を作った。指摘は **高 1 ／ 中 3 ／ 低 4 ＝ 全 8 件**。チェックリスト §6 の重大に当たるものは無い。レビュアーは `vitest run src/pages/SetupEditorPage src/features/setup`（277/277）と検査 6 本を自分で回し直した。

### 11.2 Phase C（取り込み・自動トリアージ）

**採用 6 ／ 不採用 2。「高」の不採用 0 件。** 再レビューの往復 0 回（上限 2）。採否と理由の全件はレビュー報告書の末尾「取り込み結果（自動トリアージ）」にある。

| ID | 採否 | 要点 |
|---|---|---|
| 高-1 | 採用 | `useSetupEditorTarget.ts` の注記の「6 か所」を数を書かない形へ（`0a2b472`）。`--dump` ・多重集合とも差 0 |
| 中-1 | 採用 | §3.1 の `aria-*` を実際の 4 種の列挙へ。設計伝達レポートの行の原稿も同じ |
| 中-2 | 採用 | §7 の常設の検査を 1 行 1 本へ |
| 中-3 | 採用 | 索引行と設計伝達レポートを作った（§11.3）|
| 低-1 | 採用 | テスト名を中身に合わせた（`0a2b472`） |
| 低-2 | 採用 | 使われない `comboQ` を返さない（`0a2b472`） |
| 低-3 | 不採用 | フラグメントを外すと、移した JSX の注記 2 つの位置が変わる。DOM は同じ |
| 低-4 | 不採用（申し送り） | 段 0 のテストを段 1 の後に書き換えない。型への足しとして設計伝達レポート §4-1 へ |

取り込みでソースを変えたため、段 (ii) を取り込みの後に回し直した（§7 は取り込みの後の結果に差し替えた）。

### 11.3 Phase D（記録）と常設の検査

- `docs/progress/progress-log.md` の末尾へ索引行を足した。
- 設計伝達レポート `docs/handover/design-reports/20261108-m52-20-design-exceptions.md` を作った。
- 完了報告を書き終えた後に、完了報告を入力に取る検査を回し直した（結果は §7）。

### 11.4 開発者の手動確認

**2026-11-08 に受領（開発者の回答＝「問題なし」）。** 自動テストで本物を通していない 3 点（物理入力のショートカットでの保存 ・競合の「読み込み直す」の実際の再読み込み ・ゴミ箱の復元のダイアログ）に、離脱ガード ・重複のバナーとリンク ・コピー ・言語の切り替えを加えた手順（A〜E）で確かめてもらった。§8 の怪しい振る舞い 2 件をどうするかは、まだ決まっていない（設計伝達レポート §4-2 の followup の候補）。
