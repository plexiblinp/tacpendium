# M48-05 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象 | M48-05（選んだ利用者をサーバのセッションに持つ）。指示書 v1.0.2 ／ チェックリスト v1.0.1 |
| 差分 | `git diff bab3ca8`（HEAD＝`36c7763`。5 コミット・50 ファイル・+2276 / -352） |
| レビュー日 | 2026-09-27 |
| レビュー担当が回したもの | `go build ./...`（非 debug）→ 出力なし ／ `go vet -tags=debug`（api・usersession・cmd）→ 出力なし ／ `go test -tags=debug -race` を 9 パッケージ（usersession ×2・middleware・tag・preset・combo・comboio・debug・service/user）→ すべて `ok` ／ `vitest run src/features/user src/lib/http-interceptor.test.ts src/lib/no-document-cookie.test.ts src/lib/query-keys.invalidation.test.ts` → EXIT=0・6 files・59 tests ／ `check-browser-storage-keys.sh`・`check-enum-sync.sh`・`check-import-order.sh`・`check-artifact-integrity.sh` → 4 本とも EXIT=0 |

## 総評

最重要ゲートの 3 点は満たしている。(1) 利用者のスコープを持つハンドラ 20 か所は、すべて副作用の前に `mw.RequireUserID` を呼んでいる。旧 `UserIDFrom` を消したので、呼び出しの直し忘れはビルドで止まる。`user_id` 列を持つのは `tags` と `presets` だけで、そこへ届く経路に漏れは無い。(2) `internal/api/auth` と `internal/service/auth` の差分は 0 である。(3) ブラウザストレージのキーは増えていない。`document.cookie` の不使用も Vitest で固定した。
設計の筋も良い。セッション ID はサーバが払い出す。決まらないときは 428 で拒み、既定の利用者へ倒さない。ストアは `runOnce` の中に置き、リストアで持ち越さない。
一方で、実装が変わったのに旧のまま残った記述が 2 か所ある。1 つはテストヘルパのコメントで、もう 1 つはサービスの godoc である。あわせて、既存の godoc が 1 つ巻き添えで消えている。これらを「高」とした。
ほかに中が 3 件ある。完了報告の DoD 表が、まだ空の節を根拠にしている件。`useCreateUser` の失敗時の扱い。428 で画面全体が外れて入力中の内容が消える件（UX の申し送り）。

## 設計準拠性レビュー結果

| チェックリスト節 | 判定 | 評価 | 所見 |
|---|---|---|---|
| §1 書き込みの安全 | **OK** | ◎ | 下の「§1 の全数確認」を参照。無効なセッション（無し・利用者が消えた）で書き込みを 428 で拒むことを、Go（`TestWrite_IsRejectedWhenCurrentUserIsUndetermined`。行が残らないことまで確かめている）と E2E（残った 2 人のどちらのタグにもならない）の両方で固定している。別の Cookie は別のセッションになる（`TestOtherBrowser_DoesNotShareSession`・E2E「別の browser context」）。未知のクライアント ID は採用しない（`TestSelect_DoesNotAdoptUnknownClientSessionID`） |
| §2 既存の挙動の温存 | **OK** | ◎ | パスワード側の差分は 0。`TestPasswordEnabled_LoginThenSelectThenKeep` で次の 2 点を確かめている：未ログインでは PUT が 401 になる ／ 利用者の Cookie だけでは入場できない。利用者が 1 人のときは、セッションも Cookie も無しでその 1 人になる（`TestSoleUser_WorksWithoutSessionAndIssuesNoCookie`・全 E2E が 1 人の実サーバで走る）。ストレージの検査は EXIT=0。`no-document-cookie.test.ts` を新しく足し、破壊確認も済んでいる |
| §3 直したことの正しさ | **OK** | ◎ | E2E は同じ context の 2 ページで確かめている（`m48-05-user-session.spec.ts`）。タブ 2 を再読み込みせずに書き込み、`userId` が選び直した利用者になることも確かめている。Cookie は HttpOnly ・SameSite=Strict ・Path=/ ・Secure なし ・MaxAge なしで、完了報告 §8 と Go ・E2E の両方で検査している。`DES-002` §8.1 の 9〜12 と揃っていて妥当。§9.4 の 3 点は Plan の選択どおりである：(b) 別の Cookie ／ (a) 他のタブへは知らせない ／ 一度に移す（`X-User-Id` は読まない・送らない） |
| §4 テスト | **OK** | ○ | §5 の 7 行すべてにテストがある。破壊確認（`len(users) == 1` → `>= 1`）は型が通る形で行い、狙ったテストの赤い行 `status = 201, want 428` を貼っている。全数 3 本（go EXIT=0 / FAIL 0 ・web 248 files 3210 tests EXIT=0 ・e2e 419 passed EXIT=0）はコマンドの出力で貼られている。**ただし常設の検査は §9 がプレースホルダのままで、段 (i) の欄に「違反なし」とだけある**（中-1） |
| §5 否定形確認 | **OK（軽微あり）** | ○ | 指示書 §4.4 の 2 行（コード ・locales）の走査結果と仕分けはある。**走査のキーワードに当たらない形で、失効した記述が残っている**（高-1・高-2）。§4.4 の走査語が「`X-User-Id` ・保持しない」などの固有名だけだったため、「`userID` が 0 ＝解決できなかった」という旧の前提を拾えなかった |
| §6 設計意図との整合 | **OK（軽微あり）** | ○ | Plan の承認は §2 に逐語で引用されている。CHANGE-249 §2 との突き合わせ（§10）は、表の a〜e と「§2 に無い as-built」3 件で書かれている。件数（書き 13 ・読み 7 ＝ 20。`RequireUserID` の呼び出しは実数 20）と E2E（415 ＋ 4 ＝ 419）は実数と一致している。**DoD 表の 7.1-3 は、まだ空の §9 を根拠に「EXIT=0」と書いている**（中-1） |
| §7 ドキュメント・進捗ログ | **OK（Phase D 待ち）** | ○ | `docs/design/` と `followup-backlog.md` の差分は 0。「■ 併せて更新が要るもの」（§11）には操作説明書の章が書かれている。progress-log の索引行 ・`check-md-emphasis.sh` ・設計伝達レポートは Phase D 以降の手番で、プレースホルダは仕様どおり。**このレビュー時点では判定の対象外**とし、取り込み後に確かめること |

### §1 の全数確認（最重要ゲート 1）

- `git grep -n "RequireUserID\|UserIDFrom" -- internal` の結果：`UserIDFrom` は 0 件。`RequireUserID` の呼び出しは次の 20 か所で、どれもハンドラの先頭（Bind ・パラメータの解析 ・サービスより前）にある。
  - `combo/handler.go`：9（Create ・Get ・GetDeleted ・List ・UpdateMetadata ・UpdateWithKeyChange ・Restore ・AcknowledgeGameVersion ・GetRecipe）
  - `materialize_handler.go`：1
  - `comboio/handler.go`：2（Export ・Commit）
  - `preset/handler.go`：3（Create ・Update ・Delete）
  - `tag/handler.go`：5
- 着手基点 `bab3ca8` で `UserIDFrom` を呼んでいた 20 か所と 1 対 1 に対応する。**Restore と AcknowledgeGameVersion は、元は副作用の後で利用者を読んでいたが、先頭へ移っている。**
- **`X-User-Id` を以前使っていなかった経路も調べた**。
  - `user_id` 列を持つのは `tags` と `presets` だけである（`migrations/000001`）。
  - `combo_tags` を書く `ReplaceTagAssociations` の呼び出しは 4 つで、すべて `input.UserID` を渡している（Create ・UpdateMetadata ・UpdateWithKeyChange ・Materialize）。どれも `RequireUserID` を通ったハンドラから来る。
  - `comboio` の Commit のタグ解決（`newTagResolver`）も同じ `userID` を使う。
  - プリセットの List ・Get ・ListAliases ・RebuildRecipeCache は、利用者によって結果が変わらない（`ListAllPresets` で全員分を返す。M22 からの契約）。
  - セットプレイ（`setups` ・`combo_setups`）・確定反撃 ・技 ・設定 ・バックアップ ・コンボの Delete と PermanentDelete ・CheckDuplicate は、利用者の列を持たない表だけを扱う。
  - ⇒ **利用者のスコープを持つのに `RequireUserID` を通らない経路は見つからなかった。**
- セッションのミドルウェアは `mw.Auth` の後にある。CORS → CrossOrigin → Auth → UserContext の順は変わっていない（`cmd/tacpendium/main.go:596-601`）。

## 設計準拠性以外の指摘事項

- **並行性**：`usersession.Service` は `sync.RWMutex` でマップを守っている。`-race` を付けたテストは通る。ただし `Resolve` は lookup（RLock）→ DB 参照（ロックなし）→ `drop`（Lock ・無条件の delete）の順で、確かめてから消すまでの間が空いている（低-1）。**失敗は常に「決まらない（428）」の側に倒れるので、別の利用者として書き込む事故にはならない。** 並行の呼び出しを突くテストは無い。
- **資源**：セッションのマップには上限も掃除も無い。Cookie を持たない PUT のたびに 1 行ずつ増える（低-2）。
- **規約**：エラーの wrap（`fmt.Errorf("usersession resolve …: %w")`）・`context.Context` の第一引数 ・公開する識別子の godoc ・JSON タグの camelCase（`userId`）・列挙の同期（`ErrorCodeCurrentUserRequired` ⇄ `API_ERROR_CODE_CURRENT_USER_REQUIRED`、`check-enum-sync.sh` EXIT=0）・import の順（EXIT=0）は、いずれも守られている。
- **セキュリティ**：`crypto/rand.Text()`（26 文字 ・base32）で払い出し、SameSite=Strict を付け、CrossOrigin の保護の内側に置いている。「認証ではない」という位置づけ（`DES-002` §8）の範囲では十分である。
- **E2E の後始末**：`afterAll` が debug ビルドだけの `DELETE /api/debug/users/:id` で作った利用者を消している。そのうえで「1 人へ戻った」ことを `expect` で確かめているので、後続の spec が 428 で連鎖して落ちるのを spec 自身が検出できる。`workers: 1` を前提にしていることも明記されている。debug のハンドラは id=1 を消させない。本番ビルドには登録されない（`routes_noop.go` は変わっていない）。

## 推奨修正（優先度別）

- 高（M48完了前に修正必須）:
  - **高-1** `internal/api/preset/write_handler_test.go:33-34`：**失効した記述が残っている。あわせて、既存の godoc が巻き添えで消えている。**
    - 残ったコメント「★本番と同じく利用者の解決を通す。通さないと userID が 0 になり、presets.user_id の FK 制約で落ちる(M22-02 で供給元を差し替えたため)」は旧の実装の説明である。M48-05 の後に `UserContext` を通さないと、`RequireUserID` は `errNoUserContext` を返し、`RespondUserError` が **500 `internal_error`** にする（`internal/api/middleware/user.go:74-77`・`:96-98`）。**`userID` が 0 になって FK で落ちる経路は、もう存在しない。**
    - 同じ hunk で、`newRouter` の godoc 2 行も消えている（「newRouter は実際のルーティングを通して叩けるテスト用サーバを組み立てる。★ルート定義(routes.go)ごと通すことで、パスやメソッドの取り違えも検出する。」）。`stubUserResolver` の定義とその直前のコメントを消したとき、上の 2 行もまとめて消したものである（`git diff bab3ca8 -- internal/api/preset/write_handler_test.go` の 1 つめの hunk）。**既存ファイルでの意図しない削除であり、教訓 `E-225` と同じ型である。**
    - 直し方：godoc 2 行を戻す。コメントは「通さないと RequireUserID が 500 を返す（M48-05）」へ直す。
  - **高-2** `internal/service/combo/service.go:531`（`filterTagsByUser` の godoc）：「★userID が 0(解決できなかった)なら 1 件も返さない」の括弧の中が旧の前提のままである。
    - 旧の `UserContext` は、解決に失敗すると 0 を下流へ渡していた（削除された `resolveUserID`）。M48-05 の後は、決まらなければハンドラが 428 ・500 で止める。⇒ **「解決できなかった ＝ 0」はもう成り立たない。**
    - 防御として 0 で何も返さないこと自体は正しい。ただし後任がこの godoc を読むと「0 は解決に失敗したときに来る正規の値」と受け取り、ハンドラ側で 0 を許す形を複製しうる。
    - 直し方：たとえば「★userID が 0（呼び出し側の誤り。ハンドラは RequireUserID で 428 にするため通常は来ない）なら 1 件も返さない」とする。
- 中（M49着手と並行可）:
  - **中-1** `docs/progress/M48-05-completion-report.md` の DoD 表 7.1-3（43 行目）・§6（163 行目）・§8（209 行目）：**常設の検査の結果が、コマンドの出力なしで「満たす」と書かれている。**
    - 7.1-3 は「`check-browser-storage-keys.sh` EXIT=0（§9）」と書いている。しかし §9 は「（Phase D の後に回し直して埋める）」のままで、出力が無い。§6 の段 (i) の欄と §8 の enum 同期も「違反なし」「ベースラインどおり」とだけ書いている。
    - `rules-work-map.md` §2.4 の「『緑』とだけ書いて出力が無いものは確かめていないもの」と、`implement_plan_full` の「完了条件を未来形で満たしたことにしない」（`D-510` と同じ型）に当たる。
    - レビュー担当が回した 4 本はどれも EXIT=0 だったので、実害は無い。Phase D で §9 を埋めるときに、7.1-3 の根拠が埋まった出力を指していることを確かめること。
  - **中-2** `web/src/features/user/useUsers.ts:67-77`（`useCreateUser`）：**「作る → 選ぶ」の順に 2 つの問題がある。**
    - (a) `userApi.create` が通った後に `sessionApi.select` が失敗すると（ネットワーク ・500）、mutation 全体が失敗になる。すると `onSuccess` の `invalidateQueries(users)` が走らず、画面は `user.add.failed`（「追加できませんでした」）を出す。**実際には利用者はできている。** 利用者がもう一度押すと 409（同名）になる。
    - (b) 作ってから選ぶまでの間は「2 人いてセッションが無い」状態になる。その間に同じブラウザの他のタブが書き込むと 428 になる。
    - 直し方：1 人のときは PUT が通るので、**先に選んでから作る**。または select の失敗を create の失敗と分けて扱う。`useCreateUser.session.test.tsx` に「select が失敗したとき」の行が無いので、あわせて足すとよい。
  - **中-3** `web/src/features/user/CurrentUserProvider.tsx:146-149`（申し送り ・質問）：**428 を受けると `children` が丸ごと `UserSelectScreen` に差し替わる。そのため、入力中の画面（コンボの編集など）が外れ、未保存の内容が消える。**
    - 起きる場面：利用者が 2 人以上 ・パスワードが無効 ・アプリを再起動した後に、開いたままのタブで保存を押したとき。
    - M48-05 より前は既定の利用者へ倒れていたので、この場面では消えなかった。下書きの自動保存（FR603）は CHANGE-016 で廃止されていて、受け皿も無い。
    - 指示書 §4.2「選択の画面へ戻る」のとおりの挙動で、パスワードのセッションが切れたとき（`AuthGate`）と同じ形なので、**実装の誤りではない**。ただし利用者の体験に関わる（`roles-and-routing` のハード列）ので、**完了報告 §10 の「§2 に無い as-built」か設計伝達レポートに 1 行書き、設計卓 ・開発者に判断を回すこと**。選択の画面をオーバーレイにして子を外さない形にするかどうかは、本サブの範囲外である。
- 低（将来対応）:
  - **低-1** `internal/service/usersession/service.go:62-72,106-110`：`Resolve` が「消えた利用者」を見つけて `drop` するまでの間に、同じセッション ID への `Select` が割り込むことがある。その場合、`drop` は新しく選んだ対応まで消してしまう。次の要求は 428 になり、もう一度選ぶことになる。**安全側に倒れるので事故にはならない**が、`drop(sessionID, expectedUserID)` のように「確かめた値と同じときだけ消す」形にするとよい。並行の呼び出しを突くテスト（`-race` 付きで Resolve と Select を同時に走らせる）も無い。
  - **低-2** `internal/service/usersession/service.go:94-99`：セッションのマップに上限も失効も無い。Cookie を持たない PUT のたびに新しい行が増え、プロセスが終わるまで残る。パスワードが無効な LAN では、誰でも増やせる。今の脅威モデル（`DES-002` §8「自宅 LAN は信頼」）では許容範囲だが、指示書 §1.1 の「Web でホストする場合への発展」では問題になる。followup の候補として設計伝達レポート §4 に書くとよい。
  - **低-3** `cmd/tacpendium/main.go:455-459`：ストアを `runOnce` の中に置いた判断（完了報告 §12-1。リストアで戻した DB に同じ id の別人がいる場合に、別の利用者として書き込まないため）を固定するテストが無い。誰かが `main()` へ持ち上げても、どのテストも赤くならない。コメントはあるが、これは最重要ゲート 1 に直結する配置である。
  - **低-4** `web/src/main.tsx:21`：クエリの既定の再試行は 401 だけを除いている。428 は最大 3 回まで再試行され、そのたびに `onCurrentUserRequired` が発火して session の invalidate が重なる。実害は小さいが、401 と同じ理由（繰り返しても応答は変わらない）で 428 も除くのが筋である。
  - **低-5** 完了報告 §11：`followup-backlog.md` の `cors-allowed-headers-omits-x-user-id`（499 行目）は、`X-User-Id` を送らなくなったので前提が消える。「■ 併せて更新が要るもの」か設計伝達レポート §4 に、閉じる候補として書くこと（`followup-backlog.md` は製造が編集しない＝`D-838`）。
  - **低-6** `internal/api/user/doc.go:5`：「利用者の識別は本パッケージの担当になる」は、「誰として操作するか」を決める `internal/api/usersession` との役割分担が読み取れない。この記述は M48-05 より前から厳密ではなかった（旧の解決は middleware にあった）ので、M48-05 が失効させた記述とは判断しなかった。低に置き、「利用者の一覧 ・作成 ・改名。誰として操作するかは internal/api/usersession」へ直すことを勧める。
  - **低-7（質問）** `internal/api/combo/handler.go:633-637`（GetRecipe）：レシピの文字列は利用者によって変わらず、`service.Get` は存在の確認に使っているだけである。それでも `RequireUserID` を通すので、決まらないときは 428 になる。画面は選択の画面を出している間はこの経路を呼ばないので、実害は無い。「利用者のスコープを持つ読み取り 7 経路」に数えたのが意図どおりか（その他の経路と揃える目的か）を確認したい。

## 良かった点

- **旧関数を消して、移し漏れをビルドの失敗に変えた**（`UserIDFrom` ・`DefaultUserIDResolver` ・`UserIDHeader` ・`DefaultUserID` ・`MinID`）。20 か所の漏れを、人の目ではなくコンパイラが止める形になっている。
- **Restore と AcknowledgeGameVersion で、副作用の後に利用者を読んでいた順を先頭へ直した。** 読み取りの経路も「別の利用者のタグを見せない」ために拒んでいる（完了報告 §12-3）。最重要ゲートの趣旨を、書き込みの外まで広げて考えている。
- **破壊確認が「既定の利用者へ倒す」という、いちばん起きやすい退行を狙っている。** 赤くなった行 `status = 201, want 428`（利用者 1 のタグとして保存された）が、事故の形そのものを示している。
- `usersession` の Go テストは、実 DB ・実サービス ・本番と同じミドルウェアの順（Auth → UserContext）で通している。拒んだ書き込みが DB に残らないことを `COUNT(*)` で確かめている。
- E2E は応答を差し替えずに実サーバのセッションを通している。同じ context の 2 ページ ・別の context ・再読み込みなしの 2 つめのタブの書き込み、と指示書 §5 の場面を正確に作っている。`afterAll` の「1 人へ戻った」検査は、共有資源の後始末を spec 自身が保証する良い形である。
- `document.cookie` の不使用を、人のレビューから機械の検査へ移した（陽性対照つき）。
- ストアを `runOnce` に置いた判断、428 を選んだ判断、クライアントの ID を採用しない判断を、どれも複数の案と理由つきで §12 に残している。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- Go ・Vitest ・E2E の全数は、レビュー担当では回していない。完了報告 §6 の逐語の出力と、上に書いた部分実行（`-race` 付きの 9 パッケージ ・Vitest 6 files）で判定した。
- LAN 共有（スマホ等の別の端末）での実機の挙動は、E2E の「別の browser context」で代えている。実機では確かめていない。
- Phase D 以降の手番（progress-log の索引行 ・`check-md-emphasis.sh` ・設計伝達レポート ・§9 の常設の検査）は、このレビューの時点ではまだ行われていない。判定の対象外である。

## 取り込み結果（自動トリアージ）

取り込みは `/ipf` Phase C（製造）が行った。取り込みのコミットは `c626724`。

| 指摘 | 採否 | 理由 ・処置 |
|---|---|---|
| 高-1 preset の失効コメントと、巻き添えで消えた godoc | **採用** | `newRouter` の godoc 2 行を戻し、コメントを「通さないと `mw.RequireUserID` が 500 を返す」へ直した。**原因**＝スタブの型を正規表現で消したとき、直前の関係の無い godoc まで対象に入った。ほかの 5 ファイルも `git diff bab3ca8 -- '*_test.go' \| grep -E "^-\s*//"` で全数を見直した。消えたのは、消した型 ・テストそのものの注記だけだった |
| 高-2 `filterTagsByUser` の「0＝解決できなかった」 | **採用** | 「0＝呼び出し側の誤り（ハンドラは 428 にするので通常は来ない）」へ直した |
| 中-1 常設の検査が出力なしで「満たす」 | **採用** | 完了報告 §9 に、Phase D の後に回した 16 本の出力を貼った。DoD 7.1-3 ・§6 ・§8 の根拠は §9 の出力を指す形にした |
| 中-2 `useCreateUser` の「作る → 選ぶ」 | **採用** | 「選ぶ → 作る」にした（1 人の間は PUT が必ず通る）。選ぶ段が失敗したら作らない。テスト 2 本を足した（失敗したら作らない ／ 順序） |
| 中-3 428 で入力中の画面が外れる | **採用（申し送り）** | 指示書 §4.2 どおりで、コードは変えていない。利用者の体験に関わるので、完了報告 §10 と設計伝達レポートに書き、設計卓 ・開発者の判断へ回した |
| 低-1 `Resolve` の drop と `Select` の競合 | **採用** | `drop(sessionID, checkedUserID)`＝確かめた利用者のままのときだけ捨てる。`-race` で Resolve と Select を同時に走らせるテストを足した |
| 低-2 セッションのマップに上限が無い | **不採用（記録）** | 今の脅威モデル（自宅 LAN は信頼＝`DES-002` §8）では許容される。Web でホストする段で考える。§J の原稿を完了報告 §15 に置いた |
| 低-3 ストアを `runOnce` に置いたことを固定するテストが無い | **不採用（記録）** | 固定するには、`runOnce` をリストア込みで起動し直すテストが要る（`cmd/tacpendium/inapp_restore_test.go` の型）。本サブの射程より大きい。配置の理由はコメントで残してある。§J の原稿を完了報告 §15 に置いた |
| 低-4 428 がクエリの再試行の対象 | **採用** | `isCurrentUserRequiredError` を足し、`main.tsx` の既定の再試行から外した。テストを足した |
| 低-5 followup `cors-allowed-headers-omits-x-user-id` | **採用** | 完了報告 §11 に「閉じる候補」として書いた（`followup-backlog.md` は編集していない＝`D-838`） |
| 低-6 `internal/api/user/doc.go` の役割分担 | **採用** | 「一覧 ・作成 ・改名。誰として操作するかは `internal/api/usersession`」と書いた |
| 低-7（質問）GetRecipe が利用者を必須にしている | **回答（変更なし）** | 意図どおり。GetRecipe は `service.Get(id, userID)` でコンボの存在を確かめており、その Get は利用者のスコープでタグを載せる。着手基点でも `UserIDFrom` を読んでいた 20 か所の 1 つで、1 対 1 で移した。読み取り 7 経路の数え方もこれに従っている。選択の画面を出している間は、画面はこの経路を呼ばない |

- **「高」の不採用は 0 件。**
- 再レビューの往復は 0 回（初回で閉じた）。
- 取り込みでソースを変えたので、段 (ii) は取り込みの後に回し直した（完了報告 §6）。
