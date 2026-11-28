# M48-05 完了報告：選んだ利用者をサーバのセッションに持つ（複数タブで選び直さない）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M48-05-user-select-server-session.md` v1.0.2 |
| 実行 | `/ipf とM48-05`（`implement_plan_full`）。引数の先頭の「と」は誤入力とみなして `M48-05` に解決し、開発者の確認を得た。Plan Mode で計画を示し、§9.4 の 3 点を開発者が選んでから実装した |
| 着手基点 | `bab3ca8`（ブランチ `claude/loving-gauss-hfr99d`） |
| 実施日 | 2026-09-27 |
| 段 | **段 (ii)**（Go の API ・サービス ・リポジトリ ・`cmd/`、画面、E2E spec に触れた） |
| スキーマ ・マイグレ | **変更なし。消費 0 本**（セッションはサーバのメモリ） |
| 新規依存 | **なし**（`go.mod` ・`go.sum` ・`web/package.json` の差分は 0） |
| CHANGE | `CHANGE-249`（起票済み。**設計書本体は編集していない**。as-built は §10） |

---

## 1. 要約

- **選んだ利用者をサーバのセッションに持つ。** 利用者を選ぶと、サーバが Cookie `tacpendium_user` を付け、セッション ID → 利用者 ID をメモリに持つ（`internal/service/usersession`）。同じブラウザのタブは Cookie を共有するので、2 つめのタブ・再読み込みでは選択の画面を出さない。
- **API の「どの利用者として」を、`X-User-Id` ヘッダからセッションへ一度に移した。** `mw.UserIDFrom` を消して `mw.RequireUserID` に置き換えた。旧関数が無いので、呼び出しの直し忘れはビルドが通らない。
- **決まらないときは 428 `current_user_required` で拒む。** 利用者が 2 人以上いて、セッションが無い（再起動の後）か、セッションの利用者が DB に居ない（リストアの後）ときである。**既定の利用者（`MIN(users.id)`）へは倒さない。** 画面は 428 を受けると選択の画面へ戻る。
- **利用者が 1 人のときは今のまま。** セッションが無くてもその 1 人として動く。選択の画面は出さず、Cookie も付かない。
- **選ぶ ・読む API**＝`GET /api/session/user`（`{userId: number|null}`）と `PUT /api/session/user`（`{userId}`）。消す API は作っていない（§11-3）。
- **パスワードの仕組み（`internal/api/auth` ・`internal/service/auth`）は 1 行も変えていない**（`git diff --stat bab3ca8 -- internal/api/auth internal/service/auth` は空）。
- **debug ビルドだけに `DELETE /api/debug/users/:id` を足した。** E2E が作った利用者を後始末するためと、「選んでいた利用者が消えた」状態を作るためである。本番ビルドには存在しない。

## 2. 開発者の選択（Plan の承認の引用）

Plan は 2026-09-27 に承認された。§9.4 の 3 点は AskUserQuestion で選ばれた。

| # | 問い | 選択（逐語） | 実装 |
|---|---|---|---|
| — | 引数「とM48-05」の解決 | 「M48-05 で続行 (Recommended)」 | そのとおり |
| §9.4-1 | Cookie の持ち方 | 「(b) 別の Cookie (Recommended)」 | Cookie `tacpendium_user` と、メモリのストア `internal/service/usersession`。簡易パスワードのセッションとは別 |
| §9.4-2 | 他のタブへの知らせ | 「(a) 作らない (Recommended)」 | 作っていない。タブへ戻ったときの再取得（TanStack Query の既定 `refetchOnWindowFocus`）・再読み込み・428 で揃う |
| §9.4-3 | API の移し方 | 最初の回答は「この二案についてもう少し詳しくメリットデメリット。なぜ推奨か等を教えてください。」。2 案の長所と短所を説明してから聞き直した。選択は「一度に移す (Recommended)」 | `X-User-Id` は読まない ・送らない。§4 の 20 の呼び出しをすべてセッションで決める |

### 2.1 開発者の手動確認（2026-09-27）

開発者が試験用のデータの置き場で確かめた。結果は「**G〜K まで問題なし。挙動にも違和感なし**」で、A〜E も OK だった。

| 項目 | 内容 | 結果 |
|---|---|---|
| A | 1 人：選択の画面が出ない ・Cookie が付かない | OK |
| B | 1 人 → 2 人：追加した本人は選択の画面へ飛ばない | OK |
| C | 2 つめのタブ ・再読み込みで選び直さない | OK |
| D | 選び直すと他のタブも切り替わる ・タグが利用者で分かれる | OK |
| E | 別のブラウザ ・別の端末は別に選ぶ | OK |
| F | 再起動の後は選択の画面へ戻る。未保存の変更は消える（§10 の 3） | OK（違和感なし） |
| G | リストアの後は選択の画面へ戻り、消えた利用者は一覧にいない | OK |
| H | パスワードあり：ログインし直しても利用者は残る（§10 の 4） | OK |
| I | 利用者の Cookie だけでは入場できない | OK |
| J | Cookie の属性 | OK |
| K | 後片付け | 済 |

- **F の経緯**：開発者は初め「選び直すと入力が残っていた」と報告した。製造の再現は「消える」だった。開発者が見直し、戻った画面は編集前の保存済みの内容だったと分かった（手順＝既存の編集 → 変更 → 再起動 → パスワード → 選択 → 編集）。
- **判断**：
  - 1＝A（読み取りも拒む）
  - 2＝今のまま
  - 3＝残す
  - 4＝他のタブのヘッダの名前が遅れるのは気にならない

## 3. DoD の充足（指示書 §7）

| # | 条件 | 状態 | 根拠 |
|---|---|---|---|
| 7.1-1 | §1.2 の 1〜4 | 満たす | 1＝§1・§5 の「選ぶ ・読む」／ 2＝「切り替える」／ 3＝「無効」／ 4＝§4 |
| 7.1-2 | §5 の表の各行にテストがあり、緑 | 満たす | §5 |
| 7.1-3 | ブラウザストレージのキーが増えていない | 満たす | `check-browser-storage-keys.sh` の出力は §9 に貼った（Phase D の後に回した値）。`web/src` に localStorage ・sessionStorage の新しい呼び出しは無い |
| 7.1-4 | §4.4 の否定形確認 | 満たす | §7 |
| 7.2 | 段 (ii) の全数 | §6 | — |
| 7.3 | 規約 ・Cookie の属性 ・i18n のキーの数 | 満たす | §8 |
| 7.4 | progress-log ・md-emphasis ・併せて更新 ・設計伝達レポート | §11 | — |

## 4. 利用者の決め方（§3.3-2 の全数と、移した先）

**数え方**＝`grep -rn "UserIDFrom" internal --include=*.go | grep -v _test`。着手基点では 22 行で、そのうち 2 行は `internal/api/middleware/user.go` の定義とコメントである。ハンドラの呼び出しは **20 か所（20 のハンドラ）** である。Plan は「22 呼び出し」と書いていたが、それは定義の 2 行を含む数だった。

| パッケージ | ハンドラ（経路） | 読み ／ 書き |
|---|---|---|
| `combo` | Create（POST /combos）・UpdateMetadata（PATCH /combos/:id）・UpdateWithKeyChange（PUT /combos/:id）・Restore（POST /combos/:id/restore）・AcknowledgeGameVersion（POST /combos/:id/acknowledge-version）・Materialize（POST /combos/:id/materialize） | 書き 6 |
| `combo` | List（GET /combos）・Get（GET /combos/:id）・GetDeleted（GET /combos/:id/deleted）・GetRecipe（GET /combos/:id/recipe） | 読み 4 |
| `tag` | Create ・Update ・Delete（POST ・PATCH ・DELETE /tags） | 書き 3 |
| `tag` | List ・Get（GET /tags ・/tags/:id） | 読み 2 |
| `preset` | Create ・Update ・Delete（POST ・PUT ・DELETE /presets） | 書き 3 |
| `comboio` | Commit（POST /import/csv） | 書き 1 |
| `comboio` | Export（GET /export/csv） | 読み 1 |

- **書き 13 ・読み 7。** Plan は「書き 12」と数えていたが、materialize を `combo/handler.go` の外（`materialize_handler.go`）で数え漏らしていた。
- **どのハンドラも、先頭（リクエストの Bind ・サービスの呼び出しより前）で `mw.RequireUserID` を呼ぶ。** Restore と AcknowledgeGameVersion は、元は副作用の**後**に利用者を読んでいた（応答を組む Get のため）。先頭へ動かしたので、決まらないときは 428 で拒み、何も書かない。
- **旧関数 `UserIDFrom` ・`DefaultUserIDResolver` ・`UserIDHeader` を消した**。あわせて、使われなくなった `usersvc.Service.DefaultUserID` と `userrepo.Repository.MinID`（とそのテスト 1 本）も消した。移し漏れがあればビルドが通らない。
- **ヘッダを送っても効かない**ことをテストで固定した（`TestUserContext_IgnoresLegacyUserIDHeader` ・`TestLegacyHeader_CannotChooseUser`）。
- **利用者を使わない API**（技 ・セットプレイ ・設定 ・確定反撃 ・バックアップ ほか）は今のまま。`mw.UserContext` は要求を止めない。

## 5. テスト（指示書 §5 の各行）

| §5 の行 | テスト |
|---|---|
| 選ぶ ・読む | E2E `m48-05-user-session.spec.ts`「選ぶと、同じブラウザの 2 つめのタブ・再読み込みで選択の画面が出ない」（同じ context の 2 ページ）／ Go `TestSelect_IssuesCookieAndResolvesSelectedUser` ／ Vitest「作り直しても(再読み込み・別のタブ)選択画面へ戻らず…」 |
| 切り替える | E2E「1 つめのタブで選び直すと、2 つめのタブの次の操作がその利用者になる」（タブ 2 を再読み込みせずにタグを作り、`userId` が選び直した利用者であること）／ Go `TestReselect_SwitchesNextOperationForSameCookie` ・`TestSelect_ReplacesUserInSameSession` |
| 無効 | E2E「選んでいた利用者が消えたら、書き込みを拒み、選択の画面へ戻る」（428 ・残った 2 人のどちらのタグにもならない ・再読み込みなしで選択の画面へ戻る）／ Go `TestWrite_IsRejectedWhenCurrentUserIsUndetermined`（セッション無し ・利用者が消えた の 2 通り。行が残らないことも確かめる）・`TestResolve_SessionPointingToVanishedUserIsUndetermined` ／ Vitest「428 を受けたら引き直し…」 |
| 別の端末 | E2E「別の browser context(別の端末)では選択の画面が出る」／ Go `TestOtherBrowser_DoesNotShareSession` ・`TestSelect_SeparateSessionsAreIndependent` |
| 利用者 1 人 | E2E の全数（実サーバは 1 人のまま走る）・`m22-02` C の対照 ／ Go `TestSoleUser_WorksWithoutSessionAndIssuesNoCookie` ・`TestResolve_SoleUserWithoutSession` ／ Vitest「利用者が 1 人なら…選ぶ API は呼ばない」 |
| 簡易パスワード | Go `TestPasswordEnabled_LoginThenSelectThenKeep`（未ログインで選べない ・ログイン → 選択 → 保持 ・利用者の Cookie だけでは入場できない）／ `internal/api/auth` のテストは無変更で緑 ／ E2E `m22-01`（パスワード OFF で `tacpendium_session` が付かない）が緑 |
| フロント | **Vitest `src/lib/no-document-cookie.test.ts` を新しく足した**（`web/src` に `document.cookie` が 0 件。**推測で足した**：以前の固定は E2E の再読み込みのテストだけで、`document.cookie` の不使用は人のレビューで確かめていた）／ E2E で `document.cookie` に `tacpendium_user` が見えないこと（HttpOnly） |

### 5.1 破壊確認（指示書 §5・playbook §4.32）

**壊し方**：`internal/service/usersession/service.go` の `Resolve` で、`len(users) == 1` を `len(users) >= 1` に変えた。決まらないときに最小 id の利用者へ倒す形で、型は通る。

```bash
go test ./internal/service/usersession/ ./internal/api/usersession/ > $S/break.txt 2>&1; echo "EXIT=$?"
```

```text
EXIT=1
--- FAIL: TestResolve_MultipleUsersWithoutSessionIsUndetermined (0.01s)
    service_test.go:60: Resolve("") = (1, true), want 決まらない
    service_test.go:60: Resolve("unknown-session") = (1, true), want 決まらない
--- FAIL: TestResolve_SessionPointingToVanishedUserIsUndetermined (0.01s)
    service_test.go:158: 消えた利用者のセッションが (1, true) に解決された。want 決まらない(残りは 1 と 2)
FAIL	github.com/plexiblinp/tacpendium/internal/service/usersession	0.178s
--- FAIL: TestSelect_IssuesCookieAndResolvesSelectedUser (0.01s)
    handler_test.go:197: 選ぶ前 = 1, want null
--- FAIL: TestWrite_IsRejectedWhenCurrentUserIsUndetermined (0.01s)
    handler_test.go:248: セッション無しの書き込み: status = 201, want 428 (body={"id":4,"userId":1,"name":"だれのでもないタグ"}
--- FAIL: TestOtherBrowser_DoesNotShareSession (0.00s)
    handler_test.go:281: Cookie を持たない端末が 1 に解決された, want null
--- FAIL: TestLegacyHeader_CannotChooseUser (0.01s)
    handler_test.go:299: status = 201, want 428
FAIL	github.com/plexiblinp/tacpendium/internal/api/usersession	0.398s
```

**狙ったテスト**は `TestWrite_IsRejectedWhenCurrentUserIsUndetermined`（「無効な利用者で書き込みを拒む」）で、赤になった行は `status = 201, want 428` である。つまり、壊すと既定の利用者 1 のタグとして保存された。戻したあとは両パッケージとも `ok`（`git diff --stat` で差分 0 を確かめた）。

`document.cookie` の固定も壊して確かめた。`sessionApi.ts` の末尾に `export const peek = () => document.cookie;` を足すと、`expected [ 'features/user/sessionApi.ts' ] to deeply equal []` で赤になった（EXIT=1）。戻した。

## 6. 段 (ii) のテスト（逐語）

**基準値**（着手時・`bab3ca8`）：直前に #297 と #298 の 2 本がマージされていたので採った（rules-work-map §4.46 の規約 2）。実装を始める前に `make e2e` を流し、バックエンドのビルドが終わってテストが走り出したのを見てからソースを変えた。

```bash
make e2e > $S/e2e-baseline.txt 2>&1; echo "EXIT=$?" >> $S/e2e-baseline.txt
```

```text
Running 415 tests using 1 worker
  1 flaky
    [chromium] › e2e/m31-02-tag-field-drag.spec.ts:49:5 › M31-02 追補: タグ欄で始めたドラッグの文字選択 › 右へ枠外までドラッグしても文字選択が消えない
  414 passed (8.2m)
EXIT=0
```

段 (ii)。**取り込みの後（HEAD＝`c626724`）に回し直した値に差し替えてある**。取り込みの前（`c4b5049`）の値は、Go EXIT=0 ・FAIL 0 ・66 パッケージ ／ Vitest 248 ファイル ・3210 テスト ／ E2E 419 passed ・EXIT=0 だった。

```bash
make test-go-debug > $S/go.txt 2>&1; echo "go EXIT=$?"
grep -cE "^--- FAIL" $S/go.txt
make test-web > $S/web.txt 2>&1; echo "web EXIT=$?"
grep -E "Test Files|Tests  " $S/web.txt
```

```text
go EXIT=0
0
web EXIT=0
 Test Files  248 passed (248)
      Tests  3213 passed (3213)
```

`make test-go-debug` の `ok` の行は 66 パッケージ。`//go:build !debug` のファイルには触れていないが、debug タグ付きのファイル（`internal/api/debug/users.go`）を足したので、`make test-go`（非 debug）も回した：EXIT=0 ・FAIL 0。

```bash
make e2e > $S/e2e-full.txt 2>&1; echo "EXIT=$?" >> $S/e2e-full.txt
```

```text
Running 419 tests using 1 worker
  419 passed (7.7m)
EXIT=0
```

`✘` の行は 0 件（`grep -cE "✘" $S/e2e-full2.txt` → 0）。基準値の 415 に、本サブで足した `m48-05-user-session.spec.ts` の 4 本を加えた数である。基準値で flaky だった `m31-02-tag-field-drag` は今回は 1 回目で通った。

段 (i) で回したもの：
- `make test-go`：EXIT=0 ・FAIL 0（Go の実装を終えた時点）。
- `make test-web-related F="src/lib/http-interceptor.ts src/features/user/CurrentUserProvider.tsx src/features/user/useUsers.ts src/features/user/sessionApi.ts src/lib/query-keys.ts src/lib/no-document-cookie.test.ts src/features/user/useCreateUser.session.test.tsx src/constants/api-error.ts"`：EXIT=0 ・113 ファイル ・1471 テスト。
- 触った画面の E2E：`make e2e-only P="m48-05-user-session m22-02-login m22-08-auth m22-01-auth"`：EXIT=0 ・38 passed（新しい 4 本はその中にある）。
- 常設の検査 3 本：`check-import-order.sh` ・`check-enum-sync.sh` ・`check-browser-storage-keys.sh`（段 (i) の時点。出力は §9 に、Phase D の後に回し直した値を貼った）。

## 7. §4.4 否定形確認

走査は 3 面（コード ・コメント ・利用者に見える文字列）を別々に行った。

```bash
grep -rnE "保持しない|not persisted|setUserIdProvider|X-User-Id|x-user-id|UserIDHeader|UserIDFrom|selectedId|DefaultUserID|MinID|D-401|案 \(?α" web/src internal web/e2e cmd > $S/neg.txt; wc -l < $S/neg.txt
```

**117 行**（直す前）。仕分け：

| 当たり | 件数の目安 | 処置 |
|---|---|---|
| `selectedId` ・`selectedIds`（比較の選択 ・ゴミ箱 ・プリセット ・バックアップの選択） | 大半 | 無関係（利用者の選択ではない） |
| `not persisted`（`internal/repository/combo/repository_test.go` の 4 行） | 4 | 無関係（コンボの項目の保存のテストの文言） |
| `保持しない`（`ComboEditorBasicFields.tsx:389`） | 1 | 無関係（入力方式の話） |
| **失効していた 4 か所** | 4 | **直した**（`c4b5049`）：`web/src/main.tsx:13`（「X-User-Id の付与」）／ `web/src/features/user/useUsers.ts:89`（`selectedId` で導出）／ `internal/api/preset/scope_test.go:28`（「X-User-Id を添えて叩く」）／ `internal/api/tag/scope_test.go:78`（「X-User-Id がタグ経路の…」） |
| `D-401` ・`X-User-Id` を「撤回した」「送らない」「読まない」の文脈で書いた行 | 残り | 意図して残した。撤回したことを後任に伝える注記と、ヘッダが効かないことを確かめるテストである |

**直した後の再走査**：「M48-05 ・一度に移す ・§9.4-3 等の撤回を書いた文脈」を除いて `X-User-Id|UserIDHeader` を数えると、残りは `web/e2e/m22-02-login-and-user-select.spec.ts:311`（「送らない（旧 §5.1-11 は撤回した）」）の 1 行だけで、これも撤回の注記である。

**利用者に見える文字列**（`web/src/locales/`）：

```bash
grep -rnE "保持しない|保存していない|選び直す|再読み込み|更新すると" web/src/locales/ja.json web/src/locales/en.json
```

**5 行**。`user.reselect`「使う人を選び直す」は今も正しい。他の 4 行はリストアの文言（再起動の後の再読み込み）で、利用者の選択とは無関係である。**「選んだ人を保存していない」旨の文言は locales には無い。** 同じ旨の文は操作説明書にある（§11-1）。

**否定形の「撤回した仕様を固定していたテスト」**：`CurrentUserProvider.test.tsx`「作り直すと選択が消えて選択画面へ戻る」／ `m22-02` C「画面を更新すると選択画面へ戻る(保持しない)」／ `m22-02` D「選んだ利用者が X-User-Id として送られる」／ `http-interceptor.test.ts`「利用者の札」3 本 ／ `service_test.go` `TestDefaultUserID_ReturnsSmallestID`。**どれも逆向き（新しい仕様）に書き直すか、消した**（仕様そのものを消したもの）。

## 8. 品質チェック（指示書 §7.3）

- **Cookie の属性**（`internal/api/usersession/cookie.go` ・E2E と Go のテストで確かめた）：

| 属性 | 値 | 理由 |
|---|---|---|
| 名前 | `tacpendium_user` | 簡易パスワードの `tacpendium_session` とは別（§9.4-1 の (b)） |
| HttpOnly | 付ける | 画面の JavaScript から読めない（E2E で `document.cookie` に出ないことを確かめた） |
| SameSite | `Strict` | 簡易パスワードの Cookie と同じ。`DES-002` §4.4 の CSRF の前提 |
| Path | `/` | `/api/*` へ送る |
| Secure | 付けない | LAN 構成は平文 HTTP（`DES-002` §3・§8.1 の 10）。付けると Cookie が保存されない |
| 寿命 | `MaxAge` なし（ブラウザを閉じるまで）。サーバ側はメモリなので、再起動 ・アプリ内のリストアで失効する | `DES-002` §8.1 の 12 と同じ性質 |

- **いつ付くか**：`PUT /api/session/user` が通ったときだけ付く。**パスワードが無効でも付く**（`D-401` の撤回の範囲）。1 人で使う間は PUT しないので付かない（`TestSoleUser_WorksWithoutSessionAndIssuesNoCookie`）。
- **エラーコードの同期**：`internal/model.ErrorCodeCurrentUserRequired` ⇄ `web/src/constants/api-error.ts` の `API_ERROR_CODE_CURRENT_USER_REQUIRED`（`check-enum-sync.sh` の出力は §9）。
- **i18n**：キーは足していない ・消していない（`ja.json` ・`en.json` の差分 0）。
- **規約**：エラーは `fmt.Errorf("…: %w", err)` で包んだ ／ サービスの第一引数は `context.Context` ／ 公開する識別子に godoc ／ JSON タグは camelCase（`userId`）。
- **`queryKey`**：`queryKeys.session.user()` を足し、`query-keys.invalidation.test.ts` の表にも載せた（`web/CLAUDE.md` §1.5）。

## 9. 常設の検査

`docs/process/rules-machine-checks.md` の表のうち、リリース系の 4 本を除いた 16 本を回した（`ls scripts/check-*.sh | wc -l` は 20）。

```bash
for s in check-artifact-integrity check-stop-discipline check-progress-log-index check-completion-report-md-emphasis check-instruction-format check-doc-refs check-browser-storage-keys check-third-party-attribution check-enum-sync check-import-order check-md-emphasis check-derived-docs check-doc-inventory check-migration-license check-public-snapshot check-followup-backlog; do bash scripts/$s.sh > $S/chk-$s.txt 2>&1; echo "$s EXIT=$?"; done
```

```text
check-artifact-integrity EXIT=0
check-stop-discipline EXIT=0
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-instruction-format EXIT=0
check-doc-refs EXIT=0
check-browser-storage-keys EXIT=0
check-third-party-attribution EXIT=0
check-enum-sync EXIT=0
check-import-order EXIT=0
check-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-migration-license EXIT=0
check-public-snapshot EXIT=0
check-followup-backlog EXIT=0
```

各検査の最終行（抜粋）：

```text
check-progress-log-index: OK  検査した 149 件すべてが progress-log に現れる(ALLOW 除外 17 件) ／ 結果: 違反なし
check-browser-storage-keys: 結果: 違反なし
check-enum-sync: 結果: ベースラインどおり(増加なし)
check-import-order: 結果: 違反なし
check-doc-inventory: 結果: 型に無いファイルなし
```

## 10. CHANGE-249 §2 との突き合わせ（as-built）

**根拠は実装とテストである**（指示書からの転記ではない＝rules-verify-and-report §4.43）。

| 通知書 §2 | 反映案 | as-built（根拠） |
|---|---|---|
| a `DES-002` §8 | 「保持しない（案 α）」を撤回し、サーバのセッションに持つ。Cookie の名前 ・属性 ・寿命。パスワードが無効でも Cookie が付く | そのとおり。Cookie は `tacpendium_user`（§8 の表）。寿命＝ブラウザを閉じるまで ／ サーバの再起動 ・リストアまで。**付くのは利用者を選んだとき（PUT）だけで、1 人で使う間は付かない**（`cookie.go` ・`TestSoleUser_…`）。**パスワードのセッションとは別の Cookie**であり、ログアウト ・パスワードの変更では消えない（`internal/service/auth` の差分 0）。「ユーザー選択の as-built」表の 3（既定は `MIN(users.id)`・無指定を拒否しない）・4（失敗しても止めない）・5（ヘッダで運ぶ）も失効する。**新しい形**＝(3') 利用者が 1 人ならセッション無しでその 1 人、2 人以上でセッションが無い・無効なら利用者のスコープを持つ API は 428 で拒む ／ (4') `UserContext` は止めない、止めるのは `RequireUserID` を呼ぶハンドラだけ ／ (5') セッションの Cookie で運ぶ、`X-User-Id` は読まない。**「認証ではない」「詐称は脅威モデルに入っていない」は変わらない** |
| b `DES-002` §8 | 無効なら選択の画面へ戻り、書き込みを拒む | そのとおり。**書き込みだけでなく、利用者のスコープを持つ読み取り 7 経路も 428 で拒む**（別の利用者のタグを見せないため。§4）。画面は 428 を `lib/http-interceptor.ts` で受けて `GET /api/session/user` を引き直し、`userId: null` なら選択の画面を出す。エラーコード `current_user_required` |
| c `DES-002` §4.2 | 選ぶ ・読む（・消す）API。各 API の利用者の決め方 | `GET /api/session/user` → 200 `{userId: number \| null}`（拒まない。1 人ならセッション無しでその id）／ `PUT /api/session/user` `{userId}` → 200 `{userId}` ＋ Cookie。居ない利用者は 404 `user_not_found`、`userId` が 0 以下 ・JSON が壊れているときは 400。**消す API は作っていない**（使う画面が無い。§11-3）。どちらも `/api/*` なので簡易パスワードの保護と他のサイトの書き込みの拒否（`M42-06`）の内側にある。決め方は §4 の表 |
| d `DES-005` §5.3 | 有効なセッションの利用者があれば選択の画面を出さない。切り替えで全タブが切り替わる | そのとおり。§5.3 の表の 2（「保持しない」「再読み込みで本画面へ戻る」）は失効する。切り替え＝選び直しの画面で選んだ時点でサーバのセッションを置き換える。**他のタブは、次の書き込みはすぐ新しい利用者になるが、ヘッダの名前が変わるのは再取得（タブへ戻ったとき ・再読み込み）の後である**（§9.4-2 の (a)） |
| e 記録 | フロントは Cookie を直接触らない。ブラウザストレージのキーは増えない | そのとおり。`no-document-cookie.test.ts` で固定した。`check-browser-storage-keys.sh` EXIT=0 |

**§2 に無い as-built**（設計卓の判断の材料）：
1. **1 人 → 2 人になるとき**：設定で利用者を増やしたタブでは、作る前の 1 人をセッションに選んでおく（`useCreateUser`）。これが無いと、2 人になった途端に「決まらない」になり、作った本人が選択の画面へ飛ばされる。今までの挙動（自動で選んだ 1 人のまま続く）を保つためである。**このタブ自身の追加操作に限った**。リストアの後などに古い利用者を黙って選び直さないためである。
2. **debug ビルドだけの `DELETE /api/debug/users/:id`**（id=1 は消させない）。本番の API は変えていない。
3. **★428 を受けると、入力中の画面が外れる**（レビュー 中-3・**設計卓 ・開発者の判断へ回す**）。`CurrentUserProvider` は選択の画面を出すとき `children` を丸ごと差し替える。そのため、コンボの編集などの未保存の内容は消える。起きるのは、利用者が 2 人以上 ・アプリを再起動した後（またはリストアの後）に、開いたままのタブで保存を押したときである。M48-05 より前は既定の利用者へ倒れていたので、この場面では消えなかった（その代わり、別の利用者として保存されうる）。指示書 §4.2「選択の画面へ戻る」のとおりで、パスワードのセッションが切れたとき（`AuthGate`）と同じ形である。**選択の画面をオーバーレイにして子を外さない形にするかは、本サブでは決めていない**（利用者の体験に関わる＝`roles-and-routing` のハード列）。
   - **再現の記録（2026-09-27・開発者の手動確認 F の後）**：開発者は「選び直すと編集画面へ戻り、入力が残っていた」と報告した。製造が実物で 2 通り再現した。scratchpad のバイナリ ＋ vite ＋ Playwright で、利用者 2 人・新規登録のメモ欄に「KEEP-ME」を入れる → バックエンドを再起動、の後に次の 2 つを試した。
     - (a) タブへ戻る（`visibilitychange`）
     - (b) 画面の中から利用者のスコープを持つ書き込み（428）
     - **どちらも選択の画面が出て、選び直した後のメモ欄は空だった。**（保存ボタンはレシピが無いと押せないため、(b) は `POST /api/tags` で代えた。428 を受けた後の流れは同じである）
     - **食い違いは解消した（2026-09-27・開発者）**：開発者の見間違いだった。手順は「既存のコンボの編集 → 内容を変更 → 再起動 → パスワード → 選択の画面 → 編集」で、戻った画面は**編集前の（保存済みの）内容**だった。**未保存の変更は消えており、製造の再現と一致する。**
     - **開発者の判断（判断 2）＝今のまま**。「F の挙動も違和感はない」。オーバーレイ化はしない。
4. **★ログアウトしても、選んだ利用者が残る**（**完了後に気づいた報告漏れ**・**開発者の判断＝「残す」**（2026-09-27））。
   - M48-05 より前：ログアウトすると `AuthGate` がログイン画面へ差し替え、`CurrentUserProvider` も外れていた。そのため選択が消え、ログインし直すと選び直していた。
   - 今：利用者の Cookie `tacpendium_user` はログアウトでは消えない（§9.4-1 で「簡易パスワードのセッションとは別」にした帰結）。ログインし直すと、前の利用者のままである。
   - Plan には「ログアウト ・パスワード変更では利用者のセッションは消さない」と書いていたが、それが挙動の変化であることを報告していなかった。
   - 開発者に (i) 残す ／ (ii) ログアウトで消す を示し、「**残す**」と決まった。コードは変えていない。
   - あわせて開発者から「ログアウト自体が要らない機能ではないか」との問いが出た。M48-05 の範囲外なので、設計伝達レポート §4-1c で設計卓へ回した。
5. **`REQ-001` の FR501 ・FR502 の文言**に「保持しない」は無い（`docs/design/requirements.md:182-183` を開いて確かめた）。

## 11. ■ 併せて更新が要るもの

1. **操作説明書のユーザー選択の章**（`docs/usermanual/tacpendium-readme.html:255`）の「画面を再読み込みすると、この画面へ戻ります。選んだ人を保存していないためで、不具合ではありません。もう一度選び直してください。」が古くなる。**本サブでは直していない**（指示書 §7.4 ・§10＝別の手番）。新しい形の要点は、同じブラウザならタブ ・再読み込みで選び直さなくてよいこと、アプリを再起動したとき ・リストアした後はもう一度選ぶこと、別の端末 ・別のブラウザでは別に選ぶこと、選び直すと同じブラウザの全タブが切り替わること、である。**あわせて同じ章の図**（`images/ch02-user-select-1.png`）**は、画面が変わっていないので撮り直し不要の見込み**。
2. **CHANGE-249 の反映**（設計卓）：§10 の表。`DES-002` §8 の「ユーザー選択の as-built」表の 2 ・3 ・4 ・5 と、`DES-005` §5.3 の表の 2 が失効する。
3. **消す API を作らなかったこと**：通知書 §2-c は「（・消す）」と括弧で書いていた。使う画面が無い（選び直しは PUT で置き換える）ので作っていない。要るなら別の手番で足す。
4. **番号**：CHANGE 番号 ・マイグレ連番は消費していない（`CHANGE-249` は起票済みで、設計卓が消費済み）。版を上げた文書は無い。
5. **`docs-map.md`**：再生成しない（`D-979`）。
6. **followup `cors-allowed-headers-omits-x-user-id` は閉じる候補**（レビュー 低-5）。画面は `X-User-Id` を送らなくなり、サーバも読まない。CORS の許可ヘッダに載せる必要が無くなった。`followup-backlog.md` は編集していない（`D-838`）。設計伝達レポート §4 に書いた。
7. **followup `user-select-not-persisted-reads-as-bug` ・`user-select-multi-tab`**：指示書 §10 のとおり、受理の手番で閉じる対象である。
8. **実施の状態**（Phase D の後に記入）：`progress-log.md` の末尾へ索引行を追記した。設計伝達レポート `docs/handover/design-reports/20260927-m48-05-design-exceptions.md` を作成した（§15 の原稿は同レポートの §4-1 〜 §4-3 へ移した）。`followup-backlog.md` は編集していない。

## 12. 判断したこと（複数案と選定の理由）

1. **ストアの置き場は `runOnce` の中**（`cmd/tacpendium/main.go`）。`main()` へ持ち上げる案は採らなかった。リストアで戻した DB に同じ id の別人が居る場合、持ち越すと別の利用者として書き込むためである。再起動と同じく、リストアの後は選び直す。
2. **428 を選んだ**（推測で決めた）：409 は重複 ・版の競合、401 は入場ゲート、403 は他のサイトの書き込みの拒否に使われている。428 は他で使われていないので、画面は本文を読まずに status だけで判別できる（`http-interceptor` は応答を改変せず、本文も読まない）。
3. **読み取りも拒む**：拒まずに 0 や既定の利用者で読むと、選択の画面を出す前の一瞬や他のタブで、別の利用者のタグが見えうる。書き込みと同じ `RequireUserID` を通した。
4. **セッション ID はサーバが払い出す**：クライアントが送ってきた未知の ID は採用しない（`TestSelect_DoesNotAdoptUnknownClientSessionID`）。既知の ID なら同じ ID のまま利用者を置き換える。これで同じブラウザの全タブが切り替わる。
5. **選び直しの最中はタブの状態**：［選び直す］を押しただけではサーバのセッションを変えない。選び終えた時点で PUT する。押しただけで消す案は、他のタブの書き込みを途中で 428 にするので採らなかった。
6. **利用者が変わったら、session 以外の全クエリを引き直す**：利用者のスコープを持つクエリ（タグ ・コンボのタグ等）だけを数えて列挙する案は、足し忘れると前の利用者の値が残るので採らなかった。引き直しは利用者が変わったときだけ起きる。
7. **テストの差し込み口 `internal/testutil/usertest`**：Cookie の値をそのまま利用者 ID として読む `Resolver` を置いた。既存の scope テスト 5 本は、ヘッダの代わりにこの Cookie を付ける形へ機械的に直した。本番の解決順は `internal/service/usersession` と `internal/api/usersession` のテストが実物で見る。

## 13. 変更統計

```bash
git diff --stat bab3ca8 -- . ':!docs'
```

```text
 cmd/tacpendium/main.go                             |  19 +-
 internal/api/combo/handler.go                      |  63 +++-
 internal/api/combo/handler_test.go                 |   4 +
 internal/api/combo/materialize_handler.go          |   7 +-
 internal/api/combo/scope_test.go                   |  11 +-
 internal/api/comboio/export_headers_test.go        |   2 +-
 internal/api/comboio/handler.go                    |  14 +-
 internal/api/comboio/handler_test.go               |  29 +-
 internal/api/debug/routes.go                       |   2 +
 internal/api/debug/users.go                        |  40 +++
 internal/api/debug/users_test.go                   |  50 +++
 internal/api/middleware/user.go                    | 105 ++++---
 internal/api/middleware/user_test.go               | 139 +++++---
 internal/api/preset/handler.go                     |  21 +-
 internal/api/preset/scope_test.go                  |   9 +-
 internal/api/preset/write_handler_test.go          |  16 +-
 internal/api/tag/handler.go                        |  35 ++-
 internal/api/tag/handler_test.go                   |   3 +
 internal/api/tag/scope_test.go                     |  12 +-
 internal/api/user/doc.go                           |   3 +-
 internal/api/usersession/cookie.go                 |  27 ++
 internal/api/usersession/doc.go                    |   8 +
 internal/api/usersession/dto.go                    |  13 +
 internal/api/usersession/handler.go                |  77 +++++
 internal/api/usersession/handler_test.go           | 350 +++++++++++++++++++++
 internal/api/usersession/routes.go                 |  11 +
 internal/model/api_error.go                        |   9 +
 internal/repository/user/repository.go             |  14 -
 internal/service/combo/service.go                  |   3 +-
 internal/service/user/service.go                   |  12 -
 internal/service/user/service_test.go              |  27 --
 internal/service/usersession/service.go            | 117 +++++++
 internal/service/usersession/service_test.go       | 195 ++++++++++++
 internal/testutil/usertest/usertest.go             |  39 +++
 web/e2e/m22-02-login-and-user-select.spec.ts       |  44 ++-
 web/e2e/m22-08-auth-finishing.spec.ts              |  14 +
 web/e2e/m48-05-user-session.spec.ts                | 201 ++++++++++++
 web/src/constants/api-error.ts                     |  10 +
 web/src/features/user/CurrentUserProvider.test.tsx | 172 +++++++---
 web/src/features/user/CurrentUserProvider.tsx      | 109 ++++---
 .../features/user/UserManagement.rename.test.tsx   |  13 +
 web/src/features/user/sessionApi.ts                |  18 ++
 web/src/features/user/types.ts                     |  12 +
 .../features/user/useCreateUser.session.test.tsx   |  90 ++++++
 web/src/features/user/useUsers.ts                  |  64 +++-
 web/src/lib/http-interceptor.test.ts               |  57 ++--
 web/src/lib/http-interceptor.ts                    |  65 ++--
 web/src/lib/no-document-cookie.test.ts             |  35 +++
 web/src/lib/query-keys.invalidation.test.ts        |   2 +
 web/src/lib/query-keys.ts                          |   7 +
 web/src/main.tsx                                   |  12 +-
 51 files changed, 2055 insertions(+), 356 deletions(-)
```

**新規のつもりのファイルに deletions は無い**（E-225）：`internal/api/usersession/*`・`internal/service/usersession/*`・`internal/testutil/usertest/usertest.go`・`internal/api/debug/users.go`・`users_test.go`・`web/e2e/m48-05-user-session.spec.ts`・`web/src/features/user/sessionApi.ts`・`useCreateUser.session.test.tsx`・`web/src/lib/no-document-cookie.test.ts` は、どれも `+` だけである。deletions のあるファイルは既存のファイルで、消した行は §4 ・§7 に書いたもの（旧関数 ・撤回した仕様を固定していたテスト）である。**★ただし 1 か所、意図しない削除があった**（レビュー 高-1）。`internal/api/preset/write_handler_test.go` で、スタブの型を正規表現で消したときに、直前の `newRouter` の godoc 2 行まで消えていた。`c626724` で戻した。あわせて、`git diff bab3ca8 -- '*_test.go' | grep -E "^-\s*//"` で、消えたコメントを全数見直した。残りは、消した型 ・消したテストそのものの注記だけである。

## 14. レビューの取り込み

レビュー報告は `docs/progress/m48-05-review.md`（fresh な general-purpose のサブエージェント）。指摘は **高 2 ／ 中 3 ／ 低 7（うち 1 件は質問）**。最重要ゲートの 3 点（別の利用者として書き込む経路 ・簡易パスワード ・ブラウザストレージと Cookie）には問題なし。採否と理由は同報告の末尾「取り込み結果（自動トリアージ）」にある。

| 指摘 | 採否 |
|---|---|
| 高-1 preset のテストの失効コメントと、巻き添えで消えた godoc | 採用 |
| 高-2 `filterTagsByUser` の「0＝解決できなかった」 | 採用 |
| 中-1 常設の検査が出力なしで「満たす」 | 採用（§9 に出力を貼った） |
| 中-2 `useCreateUser` の「作る → 選ぶ」 | 採用（選ぶ → 作る） |
| 中-3 428 で入力中の画面が外れる | 採用（申し送り。§10 の 3 ・設計伝達レポート） |
| 低-1 drop と Select の競合 | 採用 |
| 低-2 セッションのマップの上限 | 不採用（§15 に原稿） |
| 低-3 ストアの置き場を固定するテスト | 不採用（§15 に原稿） |
| 低-4 428 の再試行 | 採用 |
| 低-5 followup `cors-allowed-headers-omits-x-user-id` | 採用（§11 の 6） |
| 低-6 `internal/api/user/doc.go` | 採用 |
| 低-7（質問）GetRecipe | 回答（意図どおり。変更なし） |

- **「高」の不採用は 0 件。**
- 再レビューの往復は 0 回（初回で閉じた）。
- 取り込みのコミットは `c626724`。取り込みでソースを変えたので、§6 の段 (ii) は取り込みの後の記録である。

## 15. 設計伝達レポート §4 へ回す原稿

**移し済み**：設計伝達レポート `docs/handover/design-reports/20260927-m48-05-design-exceptions.md` の §4-1 〜 §4-4 に載せた。以下は同じ内容の原本である。

- レビュー 低-2（不採用）の **§J 行の原稿**：
  - ID：`user-session-store-unbounded`
  - 発生元：`M48-05`（`docs/progress/m48-05-review.md` 低-2）
  - 未解消の理由：`internal/service/usersession` のセッションのマップに、上限も失効も無い。Cookie を持たない PUT のたびに行が増え、プロセスが終わるまで残る。今の脅威モデル（自宅 LAN は信頼＝`DES-002` §8）では許容される
  - 再開に必要な条件：Web でホストする形（指示書 §1.1 の発展）へ進むとき、または利用者ごとのログインへ置き換えるとき
  - 記録日・状態：2026-09-27・未着手
- レビュー 低-3（不採用）の **§J 行の原稿**：
  - ID：`user-session-store-placement-untested`
  - 発生元：`M48-05`（`docs/progress/m48-05-review.md` 低-3）
  - 未解消の理由：ストアを `runOnce` の中に置いたこと（リストアの後に、戻した DB の同じ id の別人として書き込まないため）を固定するテストが無い。固定するには `runOnce` をリストア込みで起動し直すテストが要り、本サブの射程より大きい。配置の理由は `cmd/tacpendium/main.go` のコメントにある
  - 再開に必要な条件：`cmd/tacpendium/inapp_restore_test.go` の型のテストに、利用者のセッションを足す手番
  - 記録日・状態：2026-09-27・未着手
- レビュー 中-3（申し送り）：428 を受けると入力中の画面が外れる（§10 の 3）。**開発者 ・設計卓の判断を仰ぐ**。§J 行の原稿：
  - ID：`user-select-428-drops-unsaved-input`
  - 発生元：`M48-05`（`docs/progress/m48-05-review.md` 中-3）
  - 未解消の理由：指示書 §4.2 どおりの挙動。変えるかどうかは利用者の体験の判断で、製造では決められない
  - 再開に必要な条件：開発者が「オーバーレイにして子を外さない」などの形を選ぶこと
  - 記録日・状態：2026-09-27・**決着（開発者の判断＝今のまま。手動確認 F で挙動を確かめ、違和感なし）**
- 説明書の追随（§11 の 1）。
- followup を閉じる候補（§11 の 6 ・7）。
