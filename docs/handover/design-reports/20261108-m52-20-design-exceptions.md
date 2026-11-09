# 設計伝達レポート（例外レポート） — `M52-20`（TS の波 5：`SetupEditorPage.tsx` を分ける）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-08。`/ipf M52-20` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-20-split-setup-editor-page.md` v1.0.0 |
| 実装コミット | ブランチ `claude/quirky-carson-o6er6s`（push 済み）。着手基点 `80477fb0`。段 0 `2013942` ・`1cdb432`（golden の import の並びだけ）→ 段 1 `ec714cd` ・`d45ee9a`（フックのテスト）→ 取り込み `0a2b472`（報告の文書のコミットを除く） |
| 関連 | 完了報告 `docs/progress/M52-20-completion-report.md` ／ レビュー `docs/progress/m52-20-review.md` |
| レビュー集計 | 高 1 / 中 3 / 低 4 ＝ 全 8 件。採用 6 / 不採用 2（低-3 ・低-4。理由は §4-4）。「高」の不採用 0 件。再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0 ／ `internal/` ・`cmd/` ・`docs/design/` ・`followup-backlog.md` ・CI ・ロケールの差分 0 |
| Plan の承認（§9.4） | §9.4-1＝「新しいファイル（推奨）」（開発者の回答。2026-11-08）。計画は ExitPlanMode で承認 |
| 手動確認 | 2026-11-08 に受領（「問題なし」）。ショートカットの保存 ・離脱ガード ・ゴミ箱の復元 ・競合の読み込み直し ・重複 ・コピー ・言語。§4-2 の 2 件の扱いは未決 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- **最重要は §1-2（`M52-overview` §6 の常設の golden の行の原稿）と §4-1（TS の波の型に足すこと）。**

---

## §1 製造が独自に確定した実装仕様

### 1-1 前後の数

| 見るもの | 前 | 後 |
|---|---|---|
| `scc` 3.7.0（Cx / Lines / Code）`SetupEditorPage.tsx` | 98 / 650 / 461 | **11 / 156 / 129** |
| 同、分けた 12 ファイルの合計 | 98 / 650 / 461 | 98 / 1,099 / 805 |
| TS の「Cx 60 超 または Lines 600 超」の表 | 本ファイルを含む | **本ファイルが外れた** |
| 関数 ・部品の最大（`fnlines.js`） | 本体 598 行 ・自身 45 ・内側込み 84 | **最長 143 行（ページの本体）・自身の最大 18（`useSetupEditorTarget`）**。目安に当たるもの 0 |
| 行のカバレッジ（分けたファイル ・golden ＋ 既存の 4 本 ＋ 新しいフックのテスト） | 本ファイル 分岐 96.79% ・行 100%（段 0 の後） | **分岐 156/156 ・行 175/175** |
| 段 0 の golden | 50/50 | **50/50（期待値を再生成していない＝差 0）** |
| 識別子の多重集合（`check-code-doc-refs.sh --dump`） | 830 行（段 0 の木 `1cdb432`） | **差 0**（取り込みの後も） |
| className ／ testid ／ `t("…")` の多重集合 | 18 ／ 5 ／ 19 | 差 0 ／ 差 0 ／ 差 0 |
| Vitest ・E2E（段 1 の後） | 302 ファイル ・4,235 本 ／ — | 304 ・4,291 本 ／ 595 passed（✘ 0） |

分けた先（推測で名付けた＝§9.2。置き場は開発者が選んだ「新しいファイル」）＝`features/setup/hooks/` の `useSetupEditorTarget`（何を開いているか ・読み込み）・`useSetupSaveRejection`（拒否の表示）・`useSetupEditorForm`（入力 ・離脱ガードの基準値 ・投入）・`useSetupSave`（保存の入口）・`useSetupCreate`（登録の送信）・`useSetupPreSaveTrash`（保存前のゴミ箱の確認）／ `features/setup/components/` の `SetupEditorHeader` ・`SetupSaveRejectionNotice` ・`SetupEditorFields` ・`SetupEditorActions` ・`SetupEditorDialogs`。**`export` は `SetupEditorPage()` だけで、名前 ・パスとも不変。既存の 4 本のテストは 1 行も直していない。**

**段 0 で固定した怪しい振る舞い（2 件。直していない）**

1. **保存の 404（親コンボが見つからない ／ 対象が削除された）と 500 のトーストが「通信エラーが発生しました。」になる。** 画面の上には同時にサーバのメッセージが出る。通信は成立しているのに「通信エラー」と告げる。`DES-005` §5.9 の「保存失敗時はトースト通知（409 重複/バリデーション/通信エラーで出し分け）」の 3 分類の外の誤りがすべて通信エラーへ寄る形（`useSetupSaveRejection.ts` の `handleError` の最後の `else`。golden `create-not-found` ・`create-server-500` ・`edit-duplicate-and-not-found`）。
2. **新規登録で入力がある状態で、重複のバナーの「既存のセットプレイを開く」を押すと、離脱の確認が出る。** 保存は拒否されて入力は残っているので一貫しているが、案内に従って押すと確認を求められる（golden `create-duplicate-with-link`）。

### 1-2 `M52-overview` §6 の常設の golden の行の原稿

| テスト | 置いたサブ | 凍結するもの | 赤になるサブ | 更新のコマンド |
|---|---|---|---|---|
| `SetupEditorPage golden`（`web/src/pages/SetupEditorPage.golden.test.tsx`） | `M52-20` | セットプレイの登録 ・編集画面の、操作の列ごと ・各手番の後の **`document.body` の木**（ダイアログのポータル ・離脱ガードの印を含む。タグ ・testid ・`type` ・`role` ・`aria-label` ・`aria-pressed` ・`aria-expanded` ・`aria-checked` ・`data-state` ・`placeholder` ・`href` ・`hidden` ・入力の値 ・disabled ・focus ・自身の文言。**className は持たない**）と、**外へ出したものの列**（`fetch` の method ・URL ・body ・トースト ・`window.history` の `pushState` ・`replaceState` ・`go` ・遷移の結果 ・`location.reload` ・`invalidateQueries` のキー ・`console.warn`、呼ぶ順のまま）。**差し替えはグローバルの `fetch` だけ**で、子の部品（`SetupBasicInfoForm` ・`SetupRecipeEditor` と仮想コントローラ ・`VerifiedConditionsField` ・`PreSaveDuplicateDialog` ・`ConflictDialog`）・フック ・i18n ・離脱ガード ・`BrowserRouter` は本物。49 シナリオ（ja 41 ・en 8 ・キーボード 1 を含む）。期待値＝`web/src/pages/testdata/setup-editor-page.golden.json` | 登録 ・編集画面の表示 ・文言（**ja ・en の `setup.*` ・`trash.*` ・`conflict.*` ・`navigationGuard.*` を含む**）・testid ・属性 ・押せない条件 ・API の URL と body（**`CreateSetupInput` ・`UpdateSetupInput` ・保存前の確認の要求のフィールドを足す ・名前を変える**）・保存 ・拒否 ・復元の後の通知と遷移の順 ・離脱ガードの番人の積み方 ／ **子として描く部品の描画を変える**（基本情報 ・レシピの入力〔仮想コントローラ ・技の一覧〕・成立条件 ・2 つのダイアログ）／ 子が読む API（`/api/moves` ・`/api/config` ほか）の要求の順を変える。**色（className）の変更では赤にならない** | `cd web && TACPENDIUM_UPDATE_GOLDEN=1 pnpm exec vitest run src/pages/SetupEditorPage.golden.test.tsx` |

表の後の注記の原稿＝**★`SetupEditorPage golden` で観測できない入れ替え**＝同じコールバック ・同じ同期の区間の中の state の更新どうし（React 18 の自動のまとめ）と、state の更新とその state を読まない呼び出し（`markSaved` と保存の後の遷移 ・ダイアログを閉じると `runCreate` ・`handleError` の setter の順 ・拒否を消す effect と投入の effect の順 ・ページでフックを呼ぶ順）。**★保存 ・復元の成功の「トースト → 遷移」の順は赤になる**（段 0 の入れ替え A ・C ・段 1 の破壊確認 X1）。**★子の部品を本物で描くため、`SetupRecipeEditor` ・`VirtualController` ・`VerifiedConditionsField` ・`ConflictDialog` ・`PreSaveDuplicateDialog` を変えるサブでも赤になりうる**（期待値の更新はそのサブの手番）。

### 1-3 設計書の `<pkg>/<file>` の行（直すのは設計卓）

| 設計書の行 | 今の実体 |
|---|---|
| `docs/design/testid-convention.md:83`（`setup-editor-duplicate-setup` の所在 `web/src/pages/SetupEditorPage.tsx`） | `web/src/features/setup/components/SetupSaveRejectionNotice.tsx` |
| `docs/design/testid-convention.md:84`（`setup-editor-duplicate-setup-link` の所在 同上） | 同上 |
| `docs/design/05-screen-design.md:1380`（「`SetupEditorPage` には `mode === "create"` の分岐が 6 か所あり」） | 基点で既に 9 か所。分割の後はページ 1 ・`useSetupEditorTarget` 5 ・`useSetupSave` 1 ・`SetupEditorHeader` 1 ・`SetupEditorFields` 1。コードの注記は数を書かない形へ直した（レビュー 高-1・`0a2b472`）。⇒ 設計書も数を書かない形が安全 |

`docs/design/supp-001-detailed-design.md:1021`（ファイルの木の `SetupEditorPage.tsx`）は今も正しい。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 開発者の回答 |
|---|---|
| §9.4-1 切り出した先の置き場 | 新しいファイル（推奨） |

### 3-2 推測で進めた点

- **差し替えの層を `fetch` にした。** `setupApi` の create ・update ・restore は `fetchJSON` を通らず素の `fetch` を呼ぶため、`api-client` で差し替えると半分が漏れる。表に無い要求は 404 で返して記録に残す（最終の期待値では 0 件）。
- **ルータを `BrowserRouter` にした**（本番の `main.tsx` と同じ）。離脱ガードは `window.history` に番人を積み `history.go(-2)` で戻るため、`MemoryRouter` では「戻る」の遷移が観測できなかった。
- **遷移を `history.*` の呼び出しとして同期で記録した。** `useLocation` の effect だけでは、同期で出るトーストが常に先に積まれ、「トースト ⇄ 遷移」の入れ替えが素通りした（段 0 の入れ替え A ・C）。
- **`window.location` を `Proxy` に差し替えて `reload` を記録した**（jsdom の `reload` は non-writable ・non-configurable だが、`window.location` 自体は configurable）。
- フックの呼ぶ順を一部変えた（`useParams` ・`useSearchParams` ・`useTranslation` ・`useNavigate` ・mutation 3 本 ・`useLeaveWithoutConfirm`）。effect の登録順（拒否を消す → 編集の投入 → コピーの投入 → 離脱ガード）は元と同じにした。どれも観測できない（破壊確認 X4 で確かめた）。
- フック ・部品の名前と境目＝ファイルに残る注記の履歴（保存 ・拒否＝`M22-04` ・`M23-05`〜`09` ・`M45-03` ／ 入力 ・離脱ガード ・コピー＝`M19-07` ・`M24-04` ・`M24-05` ／ 見出し＝`M31-01` ・`M44-05`）の境目で切った（`M52-RESEARCH-02` §2.3 の履歴は本ファイルについて `M50-03` の 1 件しか見えない＝shallow のため）。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 TS の波の型（`M52-overview` §5.2）に足すこと

1. **後片づけは `try/finally` で書く**（レビュー 低-4）。golden のシナリオが途中で例外を投げると、`unmount` と差し替えの戻し（本サブでは `history.*`）が走らず、次のシナリオへ持ち越して赤が連鎖する（破壊確認 X3 で 37 本。偽の緑にはならない）。段 1 の後に段 0 のテストを書き換えない規律に従い、本サブの golden は直していない。
2. **離脱ガードを持つ画面は `BrowserRouter` で描き、`window.history` の呼び出しを同期で記録する。** `MemoryRouter` では番人の `history.go` が観測できない。遷移を `useLocation` の effect だけで記録すると、トーストとの前後が観測できない。
3. **`unmount` の後にも落ち着かせる。** 離脱ガードは外れるときに番人を `history.go` で下ろし、その popstate は非同期に来る。落ち着かせないと次のシナリオへ持ち越し、golden が実行ごとに揺れた。
4. **差し替えの層は「API の関数」ではなく、そこを通る全経路の共通の点で選ぶ**（本画面は `fetchJSON` と素の `fetch` が混ざる）。表に無い要求を 404 で返して記録に残すと、子が読む API の漏れ（本サブでは `/api/config`）に気づける。
5. **`dom` の属性の表は、凍結するものを列挙で書く**（レビュー 中-1）。`aria-*` と書くと、実際より広い安全網が §6 の表に載る。本サブで凍結しないもの＝`aria-describedby` ・`aria-hidden` ・`aria-required`。広げるかは次の TS のサブで判断してよい（広げると期待値は変わる）。
6. **ライブラリの開発時の告知**（React Router の将来のフラグ。プロセスで 1 回だけ出る）を `console.warn` の記録から除く。除かないと、先頭のシナリオだけに出て、`-t` で絞ると golden が変わる。

### 4-2 followup の候補（新規登録）

| スラッグ | 何が起きるか | 根拠 | 割付の候補 |
|---|---|---|---|
| `setup-save-non-network-error-toast` | 保存の 404 ・500 のトーストが「通信エラーが発生しました。」になる（§1-1 の怪しい振る舞い 1） | `web/src/features/setup/hooks/useSetupSaveRejection.ts` の `handleError` の最後の `else` ・golden `create-not-found` ・`create-server-500` | セットプレイの保存の文言を次に触るサブ（振る舞いの変更＝golden の期待値の更新を伴う） |
| `setup-duplicate-link-leave-confirm` | 重複のバナーのリンクを押すと離脱の確認が出る（§1-1 の怪しい振る舞い 2） | `web/src/features/setup/components/SetupSaveRejectionNotice.tsx` ・golden `create-duplicate-with-link` | 開発者に「これでよいか」を問う（ユーザー体験＝ハード列） |

### 4-3 `code-facts.md`

古い行は無い。`SetupEditorPage` を指すのは経路の 2 行（387 ・389 行。`/combos/:comboId/setups/new` ・`/setups/:setupId`）だけで、今も正しい。再生成はしていない（設計卓＝`D-979`）。

### 4-4 レビュー指摘の繰越（不採用 2 件の理由）

- 低-3（`SetupEditorHeader` のフラグメント）＝移した長い注記 2 つは JSX のコメントで、`div` の外に置くには親の要素が要る。外すと注記の位置（区画の直前）が変わる。DOM は同じ。
- 低-4（golden の後片づけ）＝段 0 のテストを段 1 の後に書き換えない ⇒ §4-1 の 1。

### 4-5 progress-log のマージ

`docs/progress/progress-log.md` の末尾へ本サブの索引行を足した。`M52-17` ・`M52-19` ・`M52-21` が並列で同じ末尾へ足すため、マージで追記どうしが重なる見込み（解消は両方を残すだけ）。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 80477fb -- internal/ cmd/ migrations/ docs/design/ .github/ web/src/locales/ web/package.json web/pnpm-lock.yaml` は空。
- 既存の `SetupEditorPage.test.tsx` ・`.conflict` ・`.copy` ・`.preSaveDuplicate`（59 本）は 1 行も変えていない。
- `router.tsx` の 2 つの `Route`（`/combos/:comboId/setups/new` ・`/setups/:setupId`）は不変。
- `ComboEditor.tsx:1091`「(SetupEditorPage.tsx と同じ作法へ揃える)」は今も正しい（押せない条件と保存中の表示をページが別に持つ）。直していない。

## §6 CHANGE 起票のたたき台

なし（振る舞いを変えない。マイグレ 0）。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映＝設計担当）。

1. **golden が「呼ぶ順」を見ているつもりでも、記録の時点が描画の後（effect）だと、同期の副作用との前後は観測できない。** 入れ替えを試して素通りしたら、まず記録の時点を疑う。遷移 ・タイマーのように「後で効く」ものは、呼んだ瞬間に記録する。
2. **非同期の後始末（popstate など）を持つ部品は、テストの境目を越えて次のテストを揺らす。** 揺れたら、直前のテストの `unmount` の後に落ち着かせているかを見る。
3. **移したコメントの「数」は、移した瞬間に読み手が変わる。** 元の 1 ファイルでは「この画面に」と読めても、分けた先では「このファイルに」と読める。数を写すより、数を書かない形に直すほうが失効しない（レビュー 高-1）。
