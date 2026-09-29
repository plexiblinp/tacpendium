# 設計伝達レポート（例外レポート） — `M48-05`（選んだ利用者をサーバのセッションに持つ）

| 項目 | 内容 |
|---|---|
| **対象** | **親チャット（設計卓）** |
| **発信** | 製造担当 Claude Code（2026-09-27。`/ipf とM48-05` と同じセッションの中で作成） |
| **指示書** | `docs/instructions/M48-05-user-select-server-session.md` **v1.0.2** ／ チェックリスト `docs/instructions/reviews/M48-05-review-checklist.md` v1.0.1 ／ `docs/change-notes/CHANGE-249-notification.md` v1.0.0 |
| **実装コミット** | ブランチ `claude/loving-gauss-hfr99d` ／ 着手基点 `bab3ca8`。本レポートの前までのコミットは 8 本（`e777a8a` 〜 `575b7c4`）。**push 済み**（本レポートのコミットも push する） |
| **関連** | 完了報告 `docs/progress/M48-05-completion-report.md` ／ レビュー `docs/progress/m48-05-review.md` |
| **レビュー集計** | **高 2 / 中 3 / 低 7（うち質問 1）＝ 全 12 件 ・ 採用 9 / 不採用 2（低-2 ・低-3）／ 回答 1（低-7）・「高」の不採用 0 件・再レビューの往復 0 回（上限 2）** |
| **CHANGE / マイグレ / 依存** | **CHANGE 0 本（`CHANGE-249` は起票済みを使った）／ マイグレ 0 本 ／ 新規依存 0 件** ／ `docs/design/`・`followup-backlog.md`・`docs-map.md`・i18n（`ja.json`・`en.json`）の差分 0 |
| **開発者の手動確認** | **2026-09-27 に全項目 OK**（A〜K。試験用のデータの置き場で、1 人 ／ 1→2 人 ／ 2 つのタブ ・再読み込み ／ 選び直し ／ 別のブラウザ ／ 再起動 ／ リストア ／ パスワードあり ／ 保護 ／ Cookie の属性）。「挙動にも違和感なし」。判断は 1＝A（§2-1）／ 2＝今のまま（§4-1）／ 3＝残す（§4-1b）／ 4＝他のタブの名前の遅れは気にならない |
| **Plan の承認** | 開発者が 2026-09-27 に承認。§9.4 の 3 点は AskUserQuestion で選ばれた（1＝**(b) 別の Cookie** ／ 2＝**(a) 作らない** ／ 3＝**一度に移す**）。3 は最初に「メリットデメリット、なぜ推奨か」を求められたので、2 案の長所と短所を説明してから聞き直した |

本書は **①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題** に絞る。指示書どおりに実装した部分は割愛する。

- **★§2 は 1 件**（利用者のスコープを持つ**読み取り**も 428 で拒む）。受理か差し戻しかの裁定を求める。
- **★最重要は次の 3 つである。**
  - §1-1：`GET` ・`PUT /api/session/user` の逐語と、利用者の決め方（`DES-002` §4.2 ・§8 の as-built）。
  - §2-1：読み取りも拒む。
  - §4-1：428 を受けると、入力中の画面が外れる（開発者の判断待ち）。
  - §4-1b：ログアウトしても、選んだ利用者が残る（完了後に気づいた報告漏れ。開発者の判断待ち）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 `GET` ・`PUT /api/session/user`（CHANGE-249 c ・`DES-002` §4.2）

実行結果（2026-09-27、scratchpad で起動したバイナリへの `curl`）：

```text
GET /api/session/user（利用者 1 人・Cookie なし）  → 200 {"userId":1}              （Set-Cookie なし）
GET /api/session/user（2 人・Cookie なし）         → 200 {"userId":null}
PUT /api/session/user {"userId":2}                 → 200 {"userId":2}
    Set-Cookie: tacpendium_user=JJNQ5INEW4HL4VANURXIT5YCNS; Path=/; HttpOnly; SameSite=Strict
GET /api/session/user（その Cookie で）            → 200 {"userId":2}
PUT /api/session/user {"userId":999}               → 404 {"error":{"code":"user_not_found","message":"対象の利用者が見つかりません"}}
PUT /api/session/user {"userId":0}                 → 400 {"error":{"code":"invalid_id","message":"invalid userId"}}
POST /api/tags（2 人・Cookie なし）                → 428 {"error":{"code":"current_user_required","message":"操作する利用者を選んでください"}}
POST /api/tags（その Cookie で）                   → 201 {"id":7,"userId":2,"name":"x"}
```

- **DTO**：`SessionUserResponse { userId: number | null }`（`internal/api/usersession/dto.go`）／ 要求 `SelectUserRequest { userId: number }`。
- **エラー契約（全行）**：
  - PUT：JSON が壊れている → 400 `invalid_request` ／ `userId` ≦ 0 → 400 `invalid_id` ／ 居ない利用者 → 404 `user_not_found` ／ DB の失敗 → 500 `internal_error`
  - GET：DB の失敗 → 500 `internal_error`
  - **利用者のスコープを持つ全 API**（§1-2）：決まらない → **428 `current_user_required`**（`model.ErrorCodeCurrentUserRequired` ⇄ `API_ERROR_CODE_CURRENT_USER_REQUIRED`）
- **母集団の述語（「いま誰か」の解決順＝`internal/service/usersession/service.go` `Resolve`）**：
  1. Cookie のセッションがあり、その利用者が DB に居る → その利用者
  2. セッションが指す利用者が DB に居ない（リストアの後）→ そのセッションを捨てて 3 へ
  3. 利用者がちょうど 1 人 → その 1 人（**Cookie 無しで今までどおり**）
  4. それ以外（2 人以上でセッションが無い ・再起動の後）→ 決まらない（GET は `null`、他の API は 428）
- **★持たせなかった分岐**：
  - **GET は拒まない**（決まらなければ 200 ＋ `null`。404 ・428 は無い）。
  - **消す API（DELETE）は無い**。通知書 §2-c の「（・消す）」は作っていない。使う画面が無く、選び直しは PUT で置き換える。
  - **既定の利用者（`MIN(users.id)`）へ倒す分岐は無い**。旧 `DefaultUserID` ・`MinID` は消した。
  - **`X-User-Id` は読まない**。送っても効かない（`TestLegacyHeader_CannotChooseUser`）。
  - **クライアントが送った未知のセッション ID は採用しない**。PUT は新しい ID を払い出す（`TestSelect_DoesNotAdoptUnknownClientSessionID`）。既知の ID なら同じ ID のまま利用者を置き換える。これで同じブラウザの全タブが切り替わる。
- **Cookie**：`tacpendium_user` ／ HttpOnly ／ SameSite=Strict ／ Path=/ ／ Secure なし ／ MaxAge なし（`internal/api/usersession/cookie.go`）。**付くのは PUT が通ったときだけ**なので、1 人で使う間は付かない。**パスワードが無効でも付く**（`D-401` の撤回の範囲）。**簡易パスワードの Cookie とは別で、ログアウト ・パスワードの変更では消えない**（`internal/api/auth` ・`internal/service/auth` の差分 0）。
- **保護の位置**：どちらも `/api/*` なので、簡易パスワードの保護（未ログインは 401＝`TestPasswordEnabled_LoginThenSelectThenKeep`）と、他のサイトの書き込みの拒否（`M42-06`）の内側にある。ミドルウェアの順は CORS → CrossOrigin → Auth → UserContext で、変えていない。
- **ストアの置き場**：`cmd/tacpendium/main.go` の `runOnce` の中（再起動 ・アプリ内のリストアで消える）。
- ⇒ **`DES-002` §4.2 に上の 2 経路と 428 を、§8「ユーザー選択の as-built」の表に解決順と Cookie を明文化してほしい。** 表の 2（保持しない）・3（既定は `MIN(users.id)` ・無指定を拒否しない）・5（ヘッダで運ぶ）は失効する。表の 4（止めない）は §2-1 で扱う。表の 1（認証ではない ・スコープはタグ ・プリセット）と 6（ヘッダに名前を出す）は変わらない。

### §1-2 利用者の決め方を移した先（全数）

着手基点で `mw.UserIDFrom` を読んでいた **20 のハンドラ**（書き 13 ・読み 7）を、すべて `mw.RequireUserID` へ移した。旧関数を消したので、移し漏れはビルドが通らない。
- 書き 13：combos の POST ・PATCH ・PUT ・restore ・acknowledge-version ・materialize ／ tags の POST ・PATCH ・DELETE ／ presets の POST ・PUT ・DELETE ／ `POST /api/import/csv`
- 読み 7：`GET /api/combos` ・`/combos/:id` ・`/combos/:id/deleted` ・`/combos/:id/recipe` ／ `GET /api/tags` ・`/tags/:id` ／ `GET /api/export/csv`
- **どのハンドラも先頭**（Bind とサービスの呼び出しより前）で呼ぶ。restore と acknowledge-version は、元は副作用の後に利用者を読んでいた（応答を組むため）。先頭へ動かしたので、決まらなければ何も書かない。
- 表は完了報告 §4。⇒ **`DES-002` §4.2 に「利用者のスコープを持つ経路」として載せるなら、この 20 本である。**

### §1-3 画面の as-built（CHANGE-249 d ・e ・`DES-005` §5.3）

- `CurrentUserProvider` は `GET /api/session/user` の値を正にする。**タブの状態として持つのは「選び直しの最中か」だけ**である。［選び直す］を押しただけではサーバのセッションを変えず、選び終えたときに PUT する。
- **428 を受けたら**（`lib/http-interceptor.ts` の `onCurrentUserRequired`）、`GET /api/session/user` を引き直し、`null` なら選択の画面を出す。428 はクエリの自動再試行から外した（`main.tsx`）。
- **利用者が変わったら**（このタブで選び直した ／ 他のタブでの選び直しを引き直した）、session 以外の全クエリを引き直す。
- **他のタブへの即時の知らせは作っていない**（§9.4-2 の (a)）。次の書き込みはすぐ新しい利用者で行われる。ヘッダの名前が変わるのは、再取得（タブへ戻ったとき ・再読み込み）の後である。
- **1 人 → 2 人になるとき**（設定で利用者を追加するとき）：`useCreateUser` は、作る**前**に元の 1 人を PUT で選ぶ。作った本人が選択の画面へ飛ばされないためで、今までの挙動を保つ。**このタブ自身の追加操作に限った**。リストアの後などに古い利用者を黙って選び直さないためである。
- `X-User-Id` の付与（`setUserIdProvider`）は消した。**`web/src` が `document.cookie` を書かないことを Vitest で固定した**（`src/lib/no-document-cookie.test.ts`）。
- ⇒ **`DES-005` §5.3 の表の 2（保持しない ・再読み込みで本画面へ戻る）を、上の形へ改訂してほしい。**

### §1-4 debug ビルドだけの `DELETE /api/debug/users/:id`

- E2E が作った利用者の後始末と、「選んでいた利用者が消えた」状態を作るために足した。id=1 は 400 で拒む。居なければ 404、消せば 204（`internal/api/debug/users.go`）。**本番ビルドには存在しない**（`routes_noop.go`）。
- ⇒ 本番の API は変わらない。`DES-002` に載せる必要は無い見込みである（既存の debug 口と同じ扱い）。

## §2 契約・設計に反する独自判断

### §2-1 利用者のスコープを持つ**読み取り**も、決まらなければ 428 で拒む

- **何に反したか**：
  - `DES-002` §8「ユーザー選択の as-built」表の 4「指定の解決に失敗しても要求を止めない」。
  - 指示書 §4.2 ・CHANGE-249 §2-b は「**書き込みの API は**拒む」と書き、読み取りには触れていない。
- **なぜ**：読み取りを止めずに既定の利用者（または 0）で答えると、選択の画面を出す前の一瞬や、再起動の後に開いたままのタブで、**別の利用者のタグ**（タグは利用者ごとに閉じている＝`D-402`）が見えうる。書き込みと同じ `RequireUserID` を通す形にすれば、利用者を扱う経路の決め方が 1 つになり、移し漏れもビルドで分かる。
- **実装**：`internal/api/combo/handler.go`（List ・Get ・GetDeleted ・GetRecipe）／ `internal/api/tag/handler.go`（List ・Get）／ `internal/api/comboio/handler.go`（Export）が先頭で `mw.RequireUserID` を呼ぶ。**利用者を使わない API（技 ・セットプレイ ・設定 ・確定反撃 ・プリセットの読み取り ・バックアップ ほか）は止めない**（`mw.UserContext` は要求を止めない＝`TestUserContext_DoesNotBlockRoutesThatDoNotNeedUser`）。
- **影響**：利用者が 1 人なら常に決まるので、差は出ない。2 人以上でセッションが無いときだけ、画面は選択の画面になる。呼ばれるのは、選択の画面を出す前に飛んだ問い合わせだけである。
- **★開発者の判断（2026-09-27）＝受理側（A：読み取りも拒む）。** ⇒ 設計卓は下の「受理なら」の反映を行ってほしい。
- **親の裁定**：受理なら、`DES-002` §8 の表の 4 を「`UserContext` は止めない。利用者のスコープを持つ経路（書き 13 ・読み 7）は、決まらなければ 428 で拒む」へ改めてほしい。差し戻しなら、読み取り 7 経路を「決まらなければ空（タグ無し）で返す」形へ直す。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 事項 | 確定 |
|---|---|
| 引数「とM48-05」 | 先頭の「と」は誤入力として `M48-05` に解決した（開発者が選択） |
| §9.4-1 Cookie の持ち方 | (b) 別の Cookie `tacpendium_user` |
| §9.4-2 他のタブへの知らせ | (a) 作らない |
| §9.4-3 API の移し方 | 一度に移す（2 案の長所と短所を説明してから選ばれた） |

### §3-2 推測で進めた点

- **428 を選んだ**：409 は重複 ・版の競合、401 は入場ゲート、403 は他のサイトの書き込みの拒否に使われている。428 は他で使われていないので、画面は本文を読まずに status だけで判別できる。
- **`document.cookie` の固定テストを足した**：以前の固定は E2E の再読み込みのテストだけで、不使用は人のレビューで確かめていた。
- **ストアを `runOnce` の中に置いた**：リストアで戻した DB に同じ id の別人が居る場合に、持ち越すと別の利用者として書き込むため。
- **1 人 → 2 人の選び直し**（§1-3）：今までの挙動を保つため。

## §4 設計担当が未把握の残課題・申し送り

### §4-1 ★428 を受けると、入力中の画面が外れる（レビュー 中-3・**開発者の判断＝今のまま**）

- **何が起きるか**：`CurrentUserProvider` は選択の画面を出すとき `children` を丸ごと差し替える（`web/src/features/user/CurrentUserProvider.tsx` の `needsSelection` の分岐）。そのため、コンボの編集などの未保存の内容が消える。
- **再現条件**：利用者が 2 人以上 ・アプリを再起動した後（またはリストアの後）に、開いたままのタブで保存を押す。M48-05 より前は既定の利用者へ倒れていたので、この場面では内容は消えなかった（その代わり、別の利用者として保存されうる）。
- 指示書 §4.2 どおりで、パスワードのセッションが切れたとき（`AuthGate`）と同じ形である。**選択の画面をオーバーレイにして子を外さない形にするかは、利用者の体験の判断**（`roles-and-routing` のハード列）であり、製造では決めていない。
- **再現（2026-09-27）**：開発者の手動確認では「選び直すと入力が残っていた」との報告があった。製造が実物（バイナリ ＋ vite ＋ Playwright）で、(a) タブへ戻る ／ (b) 画面の中からの 428 の 2 通りを再現したところ、**どちらもメモ欄の入力は消えた**。**その後、開発者の見間違いと分かり、食い違いは解消した**。開発者の手順は「既存の編集 → 変更 → 再起動 → パスワード → 選択 → 編集」で、戻った画面は編集前の保存済みの内容だった。**開発者の判断＝今のまま**（「違和感はない」）。
- **新規登録の候補（§J 行の原稿）**：
  - ID：`user-select-428-drops-unsaved-input`
  - 発生元：`M48-05`（`docs/progress/m48-05-review.md` 中-3）
  - 未解消の理由：指示書 §4.2 どおりの挙動。変えるかどうかは利用者の体験の判断で、製造では決められない
  - 再開に必要な条件：開発者が「オーバーレイにして子を外さない」などの形を選ぶこと
  - 記録日・状態：2026-09-27・**決着（開発者の判断＝今のまま）**。⇒ 設計卓は §J へ「決着済み」として記録するか、登録を見送ってよい

### §4-1b ★ログアウトしても、選んだ利用者が残る（**完了後に気づいた報告漏れ**・**開発者の判断＝「残す」**）

- **何が起きるか**：ログアウト → ログインしても、選択の画面は出ない。前の利用者のままである。
  - M48-05 より前は、ログアウトで `AuthGate` が `CurrentUserProvider` ごと外すので選択が消え、ログイン後に選び直していた。
  - 今は Cookie `tacpendium_user` がログアウトでは消えない（§9.4-1 の (b)＝パスワードのセッションとは別にした帰結。`internal/api/auth` の差分は 0）。
- **影響**：1 台の PC を交代で使う場合、「ログアウト」だけでは利用者が切り替わらない（ヘッダの名前から選び直せば切り替わる）。LAN の別の端末は別の Cookie なので関係しない。
- **選択肢**：(i) 残す（今のまま） ／ (ii) ログアウトで利用者のセッションも捨てる（`POST /api/auth/logout` で `tacpendium_user` も失効させる。小さな修正）。
- **§J 行の原稿**：
  - ID：`user-session-survives-logout`
  - 発生元：`M48-05`（完了報告 §10 の 4。完了後の手動確認の準備で気づいた）
  - 未解消の理由：ログアウトで選択を消すかどうかは利用者の体験の判断で、製造では決められない
  - 再開に必要な条件：開発者が (i) か (ii) を選ぶこと
  - 記録日・状態：2026-09-27・**決着（開発者の判断＝(i) 残す。コードは変えない）**
- ⇒ **`DES-002` §8 の as-built に「利用者のセッションはログアウト ・パスワードの変更では消えない」を明文化してほしい。**

### §4-1c 開発者の問い：ログアウトは要る機能か（M48-05 の範囲外・設計卓へ）

- 開発者の逐語：「ログアウト自体がどういう機能だったかよくわからなくなった」「そもそもこれがいらない機能な気もしてきました」。
- **今の機能（事実）**：設定 →「ユーザー管理」の「この機器からログアウトする」。出るのはパスワード保護が有効なとき（`passwordRequired`）だけで、押すとその端末のパスワードのセッションを捨ててログイン画面へ戻る（`M22-08` ・`CHANGE-119` §3.4 ・`DES-005` §5.16）。
- **作った理由**：followup `auth-logout-not-exposed-in-ui`（「いま入っている端末を明示的に切る手段が無い」）。同行の記述は「セッションは再起動とパスワード変更で切れ、タイムアウトも無いため実害は小さいが、共有 PC を想定するなら要る」。
- **M48-05 の後の位置づけ**：利用者の選択とは無関係になった（§4-1b）。役割は「その端末を入場ゲートの外へ出す」だけである。
- **判断の材料**：無くしても端末を切る手段は残る。(a) パスワードの変更（全端末のセッションを捨てる）と (b) アプリの再起動（全端末）である。ただし「1 台だけ切る」手段は無くなる。無くすなら CHANGE（`DES-005` §4.1 ・§5.16 ・操作説明書 L280 ・E2E `m22-08` A-2）と指示書が要る。
- 新規登録の候補スラッグ：`auth-logout-necessity-question`（割付は設計卓の判断）。

### §4-2 レビュー 低-2（不採用）の §J 行の原稿

- ID：`user-session-store-unbounded`
- 発生元：`M48-05`（`docs/progress/m48-05-review.md` 低-2）
- 未解消の理由：`internal/service/usersession` のセッションのマップに、上限も失効も無い。Cookie を持たない PUT のたびに行が増え、プロセスが終わるまで残る。パスワードが無効な LAN では誰でも増やせる。今の脅威モデル（自宅 LAN は信頼＝`DES-002` §8）では許容される
- 再開に必要な条件：Web でホストする形（指示書 §1.1 の発展）へ進むとき、または利用者ごとのログインへ置き換えるとき
- 記録日・状態：2026-09-27・未着手
- ⇒ **★開発者の要望（2026-09-27）**：「公開版を作る人（fork）が忘れないように書いておく」。コードの側は `internal/service/usersession/service.go` のパッケージ godoc に書いた。**`DES-002` §8 にも「Web で公開するなら、利用者のセッションに上限 ・失効 ・掃除が要る」を、公開時の要件として明文化してほしい。**

### §4-3 レビュー 低-3（不採用）の §J 行の原稿

- ID：`user-session-store-placement-untested`
- 発生元：`M48-05`（`docs/progress/m48-05-review.md` 低-3）
- 未解消の理由：ストアを `runOnce` の中に置いたことを固定するテストが無い。誰かが `main()` へ持ち上げても、どのテストも赤くならない。固定するには `runOnce` をリストア込みで起動し直すテストが要り、本サブの射程より大きい。配置の理由は `cmd/tacpendium/main.go` のコメントにある
- 再開に必要な条件：`cmd/tacpendium/inapp_restore_test.go` の型のテストに、利用者のセッションを足す手番
- 記録日・状態：2026-09-27・未着手

### §4-4 followup の更新の候補（既存行の更新）

- **`cors-allowed-headers-omits-x-user-id` → 閉じる候補**：画面は `X-User-Id` を送らなくなり、サーバも読まない（`web/src/lib/http-interceptor.ts` ・`internal/api/middleware/user.go`）。CORS の許可ヘッダに載せる必要が無くなった。
- **`user-select-not-persisted-reads-as-bug` ・`user-select-multi-tab` → 閉じる**（指示書 §10）。根拠は E2E `web/e2e/m48-05-user-session.spec.ts` の 4 本。

### §4-5 操作説明書の追随（別の手番）

- `docs/usermanual/tacpendium-readme.html:255`「画面を再読み込みすると、この画面へ戻ります。選んだ人を保存していないためで、不具合ではありません。」が古くなる。新しい形の要点は 4 つある。(1) 同じブラウザならタブ ・再読み込みで選び直さなくてよい。(2) アプリを再起動したとき ・リストアした後はもう一度選ぶ。(3) 別の端末 ・別のブラウザでは別に選ぶ。(4) 選び直すと同じブラウザの全タブが切り替わる。図（`images/ch02-user-select-1.png`）は画面が変わっていないので撮り直し不要の見込み。

## §5 参考（触れていない＝不変の証跡）

- `git diff --stat bab3ca8 -- internal/api/auth internal/service/auth` は空（簡易パスワードの挙動は不変）。
- `git diff --stat bab3ca8 -- migrations docs/design web/src/locales go.mod go.sum web/package.json` は空。
- `internal/api/auth/handler_test.go` ・`internal/api/middleware/auth_test.go` は無変更で緑。
- E2E `m22-01-auth-gate.spec.ts`（パスワード OFF で `tacpendium_session` が付かない）は無変更で緑。
- `check-browser-storage-keys.sh` は違反なし（台帳のキーは 13 のまま）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] **`CHANGE-249` の as-built 反映**（起票済み。新しい番号は要らない）：§1-1 ・§1-2 ・§1-3 と、§2-1 の裁定の結果。
  - `DES-002` §4.2：`GET` ・`PUT /api/session/user` ／ 428 `current_user_required` ／ 利用者のスコープを持つ 20 経路
  - `DES-002` §8「ユーザー選択の as-built」：表の 2 ・3 ・5 を失効。4 は §2-1 の裁定しだい。解決順 4 段と Cookie の属性を足す
  - `DES-002` §4.3（エラーコードの表があれば）：`current_user_required`（428）
  - `DES-005` §5.3：表の 2 を改訂（有効なセッションがあれば出さない ／ 選び直すと全タブが切り替わる ／ 428 で戻る）
- [ ] マイグレは作っていない。番号は、要るときに起票の時点で registry から採る。

## §7 教訓（retrospective 行き）

**親は本節を読まなくてよい**（宛先は `retrospective-log` へのバッチ反映。実施は設計担当）。

- **スタブの型を正規表現で消すと、直前にある無関係の godoc まで巻き込むことがある**（レビュー 高-1）。`(//[^\n]*\n)*type …` のように「直前のコメントの塊」を含めて消すと、コメントの塊が型の説明と前の関数の説明の両方を含む場合、両方が消える。**⇒ 機械的に消したら、`git diff <基点> -- '*_test.go' | grep -E "^-\s*//"` で消えたコメントを全数読む。** 消えたテストと同じく、消えたコメントもテスト ・lint ・型検査では見つからない（`E-225` と同型）。
- **「一度に移す」移行では、旧関数を消してコンパイラに漏れを数えさせる。** 呼び出しを grep で数えるより確実で、完了報告の件数の根拠にもなる（本サブでは Plan の「22 呼び出し」が定義の 2 行を含んでいたと、この方法で分かった）。
