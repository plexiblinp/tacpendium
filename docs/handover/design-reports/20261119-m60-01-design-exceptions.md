# 設計伝達レポート（例外レポート）: M60-01 サーバーに届かないときの入口の表示と、文面 ・表記の統一

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code ／ 2026-11-19（実装直後のセッション内で作成） |
| 指示書 | `docs/instructions/M60-01-server-unreachable-entry-and-wording.md` v1.0.0 |
| 実装コミット | ブランチ `claude/wizardly-hopper-xy2flj`（起点 `29f6d64`）。push 済み |
| 関連 | 完了報告 `docs/progress/M60-01-completion-report.md` ／ レビュー `docs/progress/m60-01-review.md` |
| レビューの集計 | 高 1 ／ 中 1 ／ 低 3 ＝ 全 5 件・採用 5 ／ 不採用 0・「高」の不採用 0 件・再レビュー往復 0 回（上限 2） |

本書は ①製造が独自に確定した実装仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりの部分は割愛する。**最重要は §1-1（入口の失敗の表示の作り）と §2-1（golden の差が決定 3 から出た）。** §2 は 1 件で、受理か却下の裁定が要る。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 入口の失敗の表示（繰り返しを止めた仕組み）⇒ `DES-005` §4（共通 UI）へ

- **繰り返しの原因（実物で確かめた）**: Go を起こさずに Vite の開発サーバーを立て、`/combos` の要求を 60 秒記録した。`config` は 3 回の再試行の後、読み込みから 7.8s で失敗する。そこで中の部品がマウントされ 9 本（その中に `config`）が飛ぶ。`@tanstack/query-core` 5.102.8 は、data の無い query を取り直すと `status: "pending"` に戻す（`fetchState`）。`retryOnMount` は既定で true である。⇒ App の `isLoading` が真になり中の部品が外れる。これを約 7 秒周期で無限に繰り返した。`M59-02` の見立てと一致した。
- **作り**:
  - `web/src/App.tsx`: `data === undefined && isError` なら、`AppRouter` 以下をマウントせずに `ConfigUnreachableScreen` だけを返す。
  - 一度取れた後の取り直しの失敗（data がある）は、今までどおり中を描く。
  - 取得中は今の「読み込み中」。
- **自動の取り直しをしない**: `web/src/features/config/useConfig.ts` の `useEntryConfig()`（App だけが読む）は、`useConfig()` と同じ query に `refetchOnWindowFocus` ・`refetchOnReconnect` を「data があるときだけ真」として付けた。⇒ 失敗の表示の間は、窓に戻ったとき ・接続が戻ったときも取り直さない。ほかの画面の `useConfig()` は不変。
  - 設定の query を読む部品は App より上（`AuthGate` ・`CurrentUserProvider`）には無い（レビューが grep で確かめた）。
- **表示**: `web/src/features/config/ConfigUnreachableScreen.tsx`。全画面の中央に、文（`role="alert"` ・`text-destructive`）と［再読み込み］（共通の `Button`）を置く。押すとページを再読込し（`web/src/lib/page-reload.ts`）、押した後は押せなくする。
- **文**: `apiErrorReason(error, t)` で作る。各画面の「届かない」と同じキーを通るので、文がずれない。
  - 本文の無い 5xx（Vite の開発時）→ 末尾に「（HTTP 500）」
  - fetch の失敗（配布物でサーバーが落ちているとき）→ 状態の数なし
  - 本文のある誤り → サーバーの理由
- **表示までの時間**: 読み込みから約 8 秒（今の再試行 3 回のまま。E2E で約 7.6s）。
- **適用範囲**: `/health` ・`/wizard` も App の内側にあるので、設定が取れないと入口の表示が先に出る。
- **テスト**: `web/src/App.entry.test.tsx`（実物の `QueryClient`。「★繰り返さない」は要求の回数 ・窓に戻る、を見る）／ `web/e2e/m60-01-server-unreachable-entry.spec.ts`（幅 1280 ・390。表示の後 10 秒、`/api/config` の要求が増えない → ［再読み込み］で一覧）。
- ⇒ **`DES-005` §4.3（共通要素）に「入口の失敗の表示」の行を足してほしい**（何を出すか ・中を描かない ・自動では取り直さない ・［再読み込み］＝ページの再読込 ・`/health` ・`/wizard` も含む）。

### 1-2 ［再読み込み］の動き ⇒ `DES-005` §4

- 押すと `window.location.reload()`（§3-1 の決定 1）。再読込では認証 → 利用者 → 設定の順にすべて取り直し、取得中は「読み込み中」が約 7 秒出た後に結果が出る。失敗すれば同じ表示に戻る。押した後はボタンを押せない（二度押しの防止）。
- キー: `app.entry.reload`＝ja「再読み込み」／ en「Reload」／ zh-Hans「重新加载」／ zh-Hant「重新載入」／ ko「새로고침」。

### 1-3 新しい文（5 言語）⇒ `DES-006` §11.3（`CHANGE-316` の段落の ja の逐語を置き換える）

| キー | ja | en | zh-Hans | zh-Hant | ko |
|---|---|---|---|---|---|
| `errors.unreachable` | サーバーに接続できません。アプリが停止している可能性があります。 | Cannot connect to the server. The app may have stopped. | 无法连接到服务器。应用可能已停止。 | 無法連線到伺服器。應用程式可能已停止。 | 서버에 연결할 수 없습니다. 앱이 중지되었을 수 있습니다. |
| `errors.unreachableWithStatus` | 同じ文 ＋（HTTP {{status}}） | 同じ文 ＋ (HTTP {{status}}) | 同じ文 ＋（HTTP {{status}}） | 同じ文 ＋（HTTP {{status}}） | 同じ文 ＋ (HTTP {{status}}) |

- 判定（どの失敗に出すか）は 1 字も変えていない。ja は空文字にしていない。
- ⇒ **`DES-006` §11.3 の `CHANGE-316` の段落にある ja の文「サーバに届きませんでした。サーバが起動しているかを確かめてください。（HTTP {{status}}）」は失効した。** 新しい文へ直してほしい。同じ段落の「効く経路＝16 ファイル ・23 か所」に、入口（App）が 1 つ加わったことも書いてほしい。

### 1-4 「サーバ」→「サーバー」に変えた値の一覧

- `ja.json` で長音の無い「サーバ」を含む値は 2 件だけだった。`errors.unreachable` ・`errors.unreachableWithStatus` で、どちらも 1-3 の新しい文に置き換わった。コード ・コメント ・文書の「サーバ」は対象外である（指示書 §1.3）。

### 1-5 ヘルスチェック ・保存の失敗の決め

- **ヘルスチェック**: コードは変えていない（決定 2＝枠のまま）。「サーバー接続失敗: {{message}}」の中に、1-3 の新しい文が入る。
- **保存の失敗**: コンボ（`comboEditorSaveErrors.ts`）・セットプレイ（`useSetupSaveRejection.ts`）とも、届かない失敗（fetch の失敗 ・本文の無い 5xx）のときだけトーストを 1-3 の文にした（決定 3）。それ以外は「通信エラーが発生しました。」のまま。
  - 判定は `web/src/lib/api-error-message.ts` の `unreachableMessage(err, t?)`（今回 export した）で、`apiErrorReason` と同じ判定である。
  - ⇒ **`DES-006` §11.3 の「保存の失敗（`classifySaveError`）は `apiErrorReason` を通らないため対象外」は失効した。** 「届かないときだけ同じ文。共有するのは届かないの判定だけ」へ直してほしい。

---

## §2 契約・設計に反する独自判断

### 2-1 常設の golden の差が、指示書の予期（決定 2 ・4）でなく決定 3 から出た

- **何に反したか**: 指示書 §2.3 の例外条項は「文面を凍結した golden は、§1.1 の決定 2 ・4 の差だけが出るのが正しい」としている。
- **実装**: 決定 3（§9.4-3 の保存の失敗）の差が、golden 2 本に出た。
  - `web/src/features/combo/components/testdata/combo-editor.golden.json` の `new-network-error`（1 行）
  - `web/src/pages/testdata/setup-editor-page.golden.json` の `create-network-reject` ・`create-network-reject-en`（各 1 行）
  - 差はトーストの 1 行だけ（「通信エラーが発生しました。」／「A network error occurred.」→ 届かないの文）。`TACPENDIUM_UPDATE_GOLDEN=1` で再生成した。
- **なぜそう判断したか**: 指示書の例外条項は、Plan で決める前に書かれていた。§9.4-3 が「`fetch` の失敗のときは新しい文に揃える」を推していたので、決定 3 の差は条項の趣旨（文面の決定による差）と同じ型と読んだ。
- ⇒ **受理なら**指示書の例外条項の読み方として記録し、却下なら差し戻してほしい。

---

## §3 製造の判断

### 3-1 開発者へ確認して確定した点（2026-11-19・Plan の問い）

| # | 問い | 決定 |
|---|---|---|
| §9.4-1 | ［再読み込み］の動き | **ページを再読込する**（設計卓の推し＝query だけを取り直す、とは違う） |
| §9.4-2 | ヘルスチェックの文の重なり | **枠のまま** |
| §9.4-3 | 保存の失敗 | **コンボとセットプレイの両方**（届かないときだけ） |
| 追加 | 利用者の一覧が取れないまま中へ入る穴 | **本サブの外。記録する**（§4-1） |

### 3-2 推測で進めた点（指示書 §9.2）

- 名前（`useEntryConfig` ・`ConfigUnreachableScreen` ・`reloadPage` ・`unreachableMessage` ・`app.entry.reload`）と、入口の見た目の細部。
- 入口の文に `apiErrorReason` を使ったので、開発時は末尾に「（HTTP 500）」が付く（決定 2 の「状態の数があるときだけ末尾に」と同じ扱い）。
- `reloadPage` を 1 関数のモジュールに分けた（jsdom の `location.reload` はテストで差し替えられないため）。

---

## §4 設計担当が未把握の残課題・申し送り

### 4-1 §J 行の原稿（停止時記録ではない。開発者の決定で本サブの外にした穴の記録）

- **ID**: `entry-reload-user-list-unknown-after-recovery`
- **発生元**: M60-01（Plan の追加の問い）／ `docs/progress/M60-01-completion-report.md` §10
- **未解消の理由**:
  - サーバーが止まっている間に、`CurrentUserProvider` の利用者の一覧 ・セッションの取得（`retry: false`）が失敗する。その後に設定が取れて中へ入ると、利用者の一覧が分からないまま動く。
  - 複数の利用者がいる環境では、選ぶ画面が出ないまま保存が 428 で断られ続ける（F5 で直る。データは壊れない＝書き込みはサーバーが決める）。
  - M60-01 の［再読み込み］はページの再読込なので、ボタンの経路では起きない。残るのは 2 つだけ。(a) 利用者の取得の時点では止まっていて、設定の再試行（約 7 秒）の間に戻った場合 ／ (b) 今もある同じ型。
  - 開発者の決定で本サブの外にした（「対応不要で記録でいい」）。
- **再開に必要な条件**: 複数の利用者の環境で実害の報告がある ／ 入口のゲート 3 段（`AuthGate` ・`CurrentUserProvider` ・`App`）を見直す手番が来る。
- **記録日・状態**: 2026-11-19 ・保留
- **登録の形**: 新規登録（割付の候補＝入口のゲートを見直す手番。未定なら保留の欄）。

### 4-2 観察: セットプレイの保存の失敗の `fatalError` に生の英語が出る（レビュー 低-5）

- **何が起きるか**: セットプレイの保存が失敗すると、トーストとは別に `SetupSaveRejectionNotice` の `fatalError` へ `parsed.message` がそのまま出る。fetch の失敗なら `Failed to fetch`、本文の無い 500 なら `HTTP 500` である。
- **根拠**: `web/src/features/setup/errors.ts`（`fatalMessage`）→ `useSetupSaveRejection.ts`（`setFatalError`）→ `SetupSaveRejectionNotice.tsx:41`。golden `setup-editor-page.golden.json` の `create-network-reject` にも `Failed to fetch` が凍結されている。
- **本サブで直さなかった理由**: 決定 3 はトーストだけ。
- **割付の候補**: followup `unreachable-wording-consistency` の残り（または新規 `setup-save-fatal-error-raw-message`）。`fatalError` の届かないときに `unreachableMessage` を通せば揃う。
- **新規か更新か**: 設計卓の判断。

### 4-3 開発者の手動確認（指示書 §7.1-4 (a)〜(e)）

- 【2026-11-19 追記】**(a)〜(e) すべて OK**（開発者が手元の開発サーバーで確認した）。
  - (d) は、サーバーを止めて `/health` を開くと入口の表示が出る（`/health` も入口の内側＝§1-1）。開発者の決定は「このままでよい」。
  - ヘルスチェックの画面の枠の文（`/api/health` だけが失敗したとき）は確認していない（任意とした）。
  - 結果の詳細は完了報告 §6.1。
- 製造の代わりの撮影 4 枚は `docs/progress/M60-01-shots/`。
- ⇒ **`DES-005` の `/health` の記述に「設定が取れないときは入口の表示が先に出る」を 1 行足してほしい**（§6 のたたき台の 3 つ目）。

### 4-4 閉じてよい followup

- `app-config-gate-loading-loop-when-server-down` と `unreachable-wording-consistency` は、本サブの範囲では解消した（後者は 4-2 の残りを除く）。手動確認は済んだ（4-3）ので、受理の手番で閉じてよい。

---

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat 29f6d64 -- internal/ migrations/ docs/design/ docs/handover/followup-backlog.md go.mod web/package.json` が空
- `git diff --stat 29f6d64 -- web/src/lib/api-client.ts web/src/lib/http-interceptor.ts web/src/pages/HealthCheckPage.tsx` が空
- 「届かない」の判定（`api-error-message.ts` の `HTTP_5XX_EMPTY_BODY` ・`FETCH_FAILURE_MESSAGE`）は不変。テスト「本文のある誤りは今のまま」「コードの不具合の TypeError ・本文の無い 4xx は変えない」が緑
- ほかの画面の `useConfig()` は不変（`useConfig.ts` の `useConfig` の本体は定数化だけ）
- 常設の golden 4 本のうち `ComboEditorBasicFields` ・`SetplaySuggestionSection` ・`PunishTree` は差 0

---

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-005` §4.3（共通要素）に「入口の失敗の表示」の行（§1-1 ・1-2 の要点）
- [ ] `DES-006` §11.3: `CHANGE-316` の段落の ja の文を新しい文へ（§1-3）。効く経路に入口を足す。保存の失敗の「対象外」を「届かないときだけ同じ文」へ（§1-5）
- [ ] ヘルスチェック（`DES-005` の `/health` の記述）: 決定 2＝枠のまま、を必要なら明記。設定が取れないときは `/health` でも入口の表示が先に出る（手動確認 (d) で開発者が「このままでよい」と決めた＝§4-3）
- [ ] マイグレ: 新規なし
- 番号は起票時に registry で採番。

---

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先＝`retrospective-log` へのバッチ反映。実施者は設計担当）。

- **常設の検査を「コミットした内容」で回す検査は、新規ファイルが untracked のうちは緑に見える**（`check-import-order.sh` が段 (i) で緑、Stop フックで赤）。⇒ 新規ファイルを足した後の段 (i) の検査は、`git add` の後に回す。
- **破壊確認で表示の有無しか見ないテストは、繰り返しを「表示が出ない」で赤にするだけで、「要求が増えない」を証明しない。** ⇒ 繰り返しを止めたことを見るテストは、表示を探す前に要求の回数を見る形にする（本サブで強化した）。
