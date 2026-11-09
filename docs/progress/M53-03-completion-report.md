# M53-03 完了報告 — ログインの試行回数の制限 ／ アクセス元の IP を詐称させない

| 項目 | 内容 |
|---|---|
| 指示書 | `docs/instructions/M53-03-login-rate-limit.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M53-03-review-checklist.md` v1.0.0 |
| 実施日 | 2026-10-21 |
| ブランチ | `claude/m53-03`（着手基点 `9fa3186`。セッションは claude/ ブランチの無い `main` で始まった。開発者の許可を得て `git branch claude/m53-03` で作った＝remote-ops §6.1.1。★ローカルの `main` にも同じコミットが積まれている。戻すのは開発者の手番） |
| 製造 CLI | `/ipf M53-03`（`implement_plan_full`） |
| 段 | 段 (ii)（Go ・debug タグ ・Vitest ・E2E の全数 ＋ 常設の検査） |

---

## 0. Plan の承認（§9.4 ・開発者の決定の引用）

Plan Mode で §3.3 の実査と §9.4 の 3 点を示し、開発者が次を選んで承認した（2026-10-21）。

| 点 | 開発者の回答（逐語） | 決まった形 |
|---|---|---|
| §9.4-1 N と T | 1 回目「セルフホストのアプリなのであまり厳密だと打ち間違い時の使い勝手が悪くないか？回数は5回ぐらいでいいと思うが、上限は狭めていいような気がする」→ 2 回目（上限を問い直した）「上限 5 分 (Recommended)」 | **5 回**続けて失敗で **30 秒**。明けた後の失敗 1 回ごとに 2 倍、**上限 5 分**（30→60→120→240→300 秒）。設計卓の推しの上限 15 分から狭めた |
| §9.4-2 ループバック | 「(a) 数えない (Recommended)」（★問いに「Vite の proxy 経由は全要求が 127.0.0.1 から届く。Codespaces の転送も接続元がループバックになる可能性が高い〔未実測〕。(a) だとその経路は制限が掛からない」を添えた） | `127.0.0.0/8` ・`::1`（`IsLoopback()`）は数えず、締め出しもしない |
| §9.4-3 待っている間のボタン | 「(a) 残り秒を数え押せなくする (Recommended)」 | ログイン画面 ・パスワードの変更とも、`Retry-After` の秒を数え下げ、0 になるまで押せない |
| 設計書との矛盾（`AGENTS.md` §8 で止めて聞いた） | 「指示書を優先し進める (Recommended)」 | `DES-002` §8.2 の 3「複雑さ要件・試行回数制限・辞書照合は作らない」と食い違う。設計伝達レポート §6 の CHANGE 原稿で §8.2 の 3 も直す |

---

## 1. 作ったもの（§1.2 の 1〜5）

| # | 作ったもの | 主なファイル |
|---|---|---|
| 1 | アクセス元の IP を接続の相手のアドレスだけから取る（`e.IPExtractor = echo.ExtractIPDirect()`）。アクセスログの `remote_ip` もこれに揃う | `cmd/tacpendium/http_entry.go`（`applyClientIPExtractor`）・`main.go` |
| 2 | 照合の失敗を相手ごとに数え、続けて失敗したら 429 で一時的に受け付けない | `internal/service/loginlimit/`（新規）・`internal/api/auth/handler.go` |
| 3 | 照合の経路の全数（2 経路）で同じ数を共有する | `handler.go` の `Login` ・`SetPassword` |
| 4 | 本人が詰まない（時間で解ける ・メモリだけ ・ループバックは数えない） | `loginlimit` |
| 5 | ログイン画面 ・パスワードの変更の画面に待ちの表示とボタンの無効化（ja ・en） | `web/src/features/auth/`（`useRetryCountdown` ・`TooManyAttemptsMessage` ・`LoginScreen` ・`PasswordChangeForm` ・`authApi`）・locales |

### 1.1 変更統計（`E-225`＝新規のつもりのファイルが `+` だけか）

`git diff --stat 9fa3186 -- . ':!docs'`（コード ・テストの全数。報告書類は除く）:

```
 cmd/tacpendium/client_ip_test.go                 |  91 ++++++++
 cmd/tacpendium/http_entry.go                     |  12 +
 cmd/tacpendium/main.go                           |   6 +-
 internal/api/auth/doc.go                         |   4 +-
 internal/api/auth/handler.go                     |  71 +++++-
 internal/api/auth/handler_test.go                |   7 +-
 internal/api/auth/ratelimit_test.go              | 267 +++++++++++++++++++++
 internal/api/comboio/handler_test.go             |   3 +-
 internal/api/usersession/handler_test.go         |   3 +-
 internal/model/api_error.go                      |  10 +
 internal/service/loginlimit/doc.go               |  16 ++
 internal/service/loginlimit/limiter.go           | 259 ++++++++++++++++++++
 internal/service/loginlimit/limiter_test.go      | 285 +++++++++++++++++++++++
 web/e2e/m53-03-login-rate-limit.spec.ts          | 131 +++++++++++
 web/src/constants/api-error.ts                   |   9 +
 web/src/features/auth/LoginScreen.tsx            |  23 +-
 web/src/features/auth/PasswordChangeForm.tsx     |  28 ++-
 web/src/features/auth/TooManyAttempts.test.tsx   | 154 ++++++++++++
 web/src/features/auth/TooManyAttemptsMessage.tsx |  25 ++
 web/src/features/auth/authApi.test.ts            |  53 +++++
 web/src/features/auth/authApi.ts                 |  31 ++-
 web/src/features/auth/useLogin.ts                |   5 +-
 web/src/features/auth/useRetryCountdown.ts       |  42 ++++
 web/src/locales/en.json                          |   4 +
 web/src/locales/ja.json                          |   4 +
 25 files changed, 1514 insertions(+), 29 deletions(-)
```

新規のつもりのファイル 11 本（`client_ip_test.go` ・`ratelimit_test.go` ・`loginlimit/` の 3 本 ・`m53-03` の spec ・`TooManyAttempts.test.tsx` ・`TooManyAttemptsMessage.tsx` ・`authApi.test.ts` ・`useRetryCountdown.ts`）はすべて `+` だけで、deletions は無い。deletions のある既存ファイルは、`NewHandler` の引数追加（テストの呼び手 5 行）・コメントの書き換え ・ボタンの条件の書き換えであり、テストは 1 本も消えていない。

### 1.2 変えていないもの（§2.2 ・§7.1-2）

`migrations/` ・`docs/design/` ・`docs/handover/`（`followup-backlog.md` を含む）・`go.mod` ・`web/package.json`（新規依存なし）・検証子の方式とパラメータ（`internal/service/auth/password.go` は不変）・`config.toml` の形 ・照合が成功したときの振る舞い（セッションの発行）・429 以外の失敗の応答（401 `invalid_password` のまま）。**本番 ・debug いずれのビルドにも制限を外す口は無い**（§2.3 の足場は不要だった＝§3 の 7）。

---

## 2. 仕様（as-built）

### 2.1 数え方（`internal/service/loginlimit`）

| 項目 | 値 ・形 | 出所 |
|---|---|---|
| 数える単位 | IPv4＝アドレス ／ **IPv6＝/64**（同じ /64 の中で回し替えて逃れさせない）。ループバックは数えない | §9.4-2 ・レビュー 中-2 |
| 閾値 `Threshold` | 5 回続けた失敗 | §9.4-1 |
| 待ち | 5 回目で 30 秒（`BaseLockout`）。明けた後の失敗 1 回ごとに 2 倍、上限 300 秒（`MaxLockout`） | §9.4-1 |
| 成功 | 記録を消す（0 に戻す） | §4.2 |
| 同時の照合（**レビュー 高-1 の取り込み**） | `Begin` が走っている照合の数（`inflight`）も数え、「閾値までの残り回数」（明けた後は 1）を超えたら照合させずに 429 ＋ `Retry-After: 1`（`BusyRetry`） | 製造判断 |
| 照合しなかった要求 | 数えない（`NotVerified`＝新しい値の規則違反 ・保存の失敗） | §4.2 |
| 記録を捨てる | 最後の失敗から **15 分**（`ForgetAfter`）経ち、待ちも明けていれば捨てる（＝数え直し）。★上限の待ち 5 分より十分長くし、明けた直後に数え直しにならないようにした | 製造判断（計画で示した） |
| 記録の上限 | **4096**（`MaxEntries`）。超えたら (1) 捨ててよい記録 → (2) 締め出し中でない最も古い記録 → (3) 締め出し中の最も古い記録。照合が走っている記録は捨てない。★LAN の端末の数より十分大きく、1 件数十バイトで数百 KB に収まる | 製造判断（計画で示した）・レビュー 中-2 |
| 時計 | `Options.Now`（テストで差し替え。goroutine を持たない） | §3.3-4 |
| 持ち場所 | メモリだけ。再起動で消える | §4.2 |

### 2.2 応答（`internal/api/auth/handler.go`）

- 経路＝`POST /api/auth/login` ・`POST /api/auth/password`（変更時の現在のパスワード）。**どちらも同じ `Limiter` を共有する**（ログインで 5 回失敗すれば変更も 429）。
- 本文を読んだ後、照合の前に `Begin(c.RealIP())`。受け付けないなら **照合せずに** `429` ＋ `Retry-After: <秒。切り上げ ・最小 1>` ＋ `{"error":{"code":"too_many_attempts","message":"too many failed attempts; retry later"}}`。
- `Login` はゲート無効でも失敗として数える（未設定 ・不一致 ・ゲート無効を区別しない契約を保つ）。
- 締め出しが始まったら `WARN auth.attempts_locked`（`remote_ip` ・`path` ・`retry_after_seconds`。パスワードは載せない）。
- エラーコードは `internal/model.ErrorCodeTooManyAttempts` ⇄ `web/src/constants/api-error.ts` `API_ERROR_CODE_TOO_MANY_ATTEMPTS`（名前は推測＝§9.2）。

### 2.3 画面

- `AuthApiError` が 429 のとき `Retry-After`（秒の整数のみ。日付の形 ・負 ・小数は `null`）を `retryAfterSeconds` に持つ。
- `useRetryCountdown(error)` が 1 秒ごとに数え下げる。`LoginScreen` ・`PasswordChangeForm` は 429 なら既存のエラーの位置（同じ testid）に `TooManyAttemptsMessage` を出し、残りが 0 になるまで送信ボタンを押せない。
- 文言（推測＝§9.2）: ja「試行が続いたため、しばらく待ってからやり直してください（あと N 秒）。」／ 秒が無いとき「試行が続いたため、しばらく待ってからやり直してください。」。en "Too many attempts. Please wait and try again (time left: N s)." ／ "Too many attempts. Please wait a moment and try again."（★単複に依らない形にした＝レビュー 低-2。i18next の複数形キーは ja ⇄ en のキー一致検査と合わず、先例も無い）。

---

## 3. 着手前の確認（§3.3）

| # | 結果 |
|---|---|
| 1 | `M53-02` は main に入っている（`docs/progress/M53-02-completion-report.md`。`HostAllowlist` は `main.go:474`） |
| 2 | 触る面＝`cmd/tacpendium` ・`internal/api/auth` ・`internal/service/loginlimit`（新）・`internal/model/api_error.go` ・`web/src/features/auth` ・`web/src/constants/api-error.ts` ・locales ・E2E spec 1 本 ・`NewHandler` を呼ぶテスト 2 本（`comboio` ・`usersession`）。`M43-15`（punishfinder）・束 4（scripts ・規約 ・Makefile ・roster のテスト）・`M53-04`（`internal/infra`）とは重ならない |
| 3 | **照合の経路は 2 つ、照合の関数は `VerifyPassword` の 1 つだけ**（`internal/service/auth/password.go:63`。呼ぶのは `service.go:118`＝`Login` と `:174`＝`SetPassword`）。経路名（`/api/auth/*`）と関数名（`VerifyPassword` ・bcrypt ・argon2 ・scrypt ・pbkdf2）の両方で引いた（playbook §4.78）。`PUT /api/config` は検証子が空かを見るだけで照合しない。失敗が分かるのはサービス（`Login` の `false` ・`ErrCurrentPasswordRequired`）、数えるのはハンドラ |
| 4 | 置き場の案＝A 新パッケージ `internal/service/loginlimit` をハンドラから呼ぶ（**採用**。時計を差し替えて単体でテストでき、`authsvc.Service` の signature を変えない）／ B `authsvc.Service.Login(ip, pw)`（サービスに IP が入り、`NewService` の呼び手すべてに波及）／ C 経路単位のミドルウェア（照合の成否を応答の 401 から推すことになり、`SetPassword` の 400 と 401 の区別を応答の読み取りに頼る） |
| 5 | `IPExtractor` はどこにも設定していなかった。`c.RealIP()` の使い手は **全数 1 か所**＝`internal/api/middleware/logger.go:62`（アクセスログの `remote_ip`）。本サブで auth のハンドラが 2 か所目になった。`HostAllowlist` は `req.Host` だけを見る（`host_allowlist.go:68`）。LAN の判定は起動時に自分の NIC を見るだけ。⇒ `ExtractIPDirect` で変わるのはログの `remote_ip` が `X-Forwarded-For` を信じなくなることだけ。**撤退条件 §9.3-1 には当たらない** |
| 6 | **外出先（Codespaces の転送）の接続元＝未実測**。`M53-02` の完了報告にも記録が無い（Host の値も推測）。確かめた環境＝本セッション（Claude Code のクラウドのコンテナ。Codespaces を起動できない）。転送のエージェントがループバックから繋ぐ形なら、決定 (a) によりその経路は数えない（Host の許可リストは IP を見ないので壊れない）。⇒ §7 の手動確認で `remote_ip` を見てもらう。**【2026-10-24】実測で `127.0.0.1` と確定した（§7.1）** |
| 7 | ログインに何度も失敗する既存のテスト＝E2E は `m22-01` の 1 回だけ（ゲート OFF ・Vite の proxy 経由でループバック → 数えない）。`m22-02` は `page.route` の差し替え。Go は `TestLogin_RejectionCodeIsNotSplitByReason` が 4 回（閾値未満 ・サーバはテストごとに作り直す）。⇒ **§2.3 の debug の口は不要だった** |
| 8 | 段 (ii) の基準値（着手基点 `9fa3186` で実測）: `make test-go-debug` EXIT=0 ・ok 71 ・`--- FAIL` 0 ／ `make test-web` EXIT=0 ・Test Files 262 ・Tests 3511 ／ `make e2e` EXIT=0 ・487 passed (9.4m) |

---

## 4. 破壊確認（§4.5）

**どちらもレビュー取り込み（`951aa6d`）の後の最終のコードで取り直した。**

### 4.1 (1) 受け付けない分岐を外す

`Login` の `if wait, allowed := h.limiter.Begin(ip); !allowed { return tooManyAttempts(c, wait) }` を `_, _ = h.limiter.Begin(ip)` に替えた。

```
$ go test -count=1 -run 'RateLimit|ClientIP' ./internal/api/auth/ ./cmd/tacpendium/ > break1.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestLogin_RateLimit_BlocksAfterThreshold (0.84s)
--- FAIL: TestLogin_RateLimit_DoesNotVerifyWhileBlocked (0.85s)
--- FAIL: TestLogin_RateLimit_UnlocksAfterWait (0.83s)
--- FAIL: TestLogin_RateLimit_RejectionBelowThresholdIsUnchanged (0.12s)
--- FAIL: TestLogin_RateLimit_ConcurrentRequestsCannotExceedThreshold (0.74s)
FAIL	github.com/plexiblinp/tacpendium/internal/api/auth	10.225s
--- FAIL: TestClientIP_SpoofedHeadersDoNotEvadeLoginLimit (0.83s)
FAIL	github.com/plexiblinp/tacpendium/cmd/tacpendium	1.080s
```

戻した後: `ok internal/api/auth 9.394s` ・`ok cmd/tacpendium 0.973s`。

### 4.2 (2) 土台を壊す＝IP の取り方を Echo の既定へ戻す

`applyClientIPExtractor` の `e.IPExtractor = echo.ExtractIPDirect()` を `_ = echo.ExtractIPDirect` に替えた。

```
$ go test -count=1 -run 'ClientIP' ./cmd/tacpendium/ > break2.txt 2>&1; echo "EXIT=$?"
EXIT=1
--- FAIL: TestClientIP_SpoofedHeadersDoNotEvadeLoginLimit (0.89s)
    client_ip_test.go:70: status = 401, want 429 (headers must not change the counted IP)
--- FAIL: TestClientIP_AccessLogUsesPeerAddress (0.25s)
    client_ip_test.go:86: access log remote_ip is not the peer address:
FAIL	github.com/plexiblinp/tacpendium/cmd/tacpendium	1.140s
```

（壊した状態のアクセスログには `remote_ip=203.0.113.1` 〜 `.6`＝ヘッダの値がそのまま出ていた。）戻した後: `ok cmd/tacpendium 1.051s`。

### 4.3 戻した後の `git status --short`

```
?? docs/progress/m53-03-review.md
```

（コードの変更は残っていない。残っているのは Phase B のレビュー報告書だけ。）

---

## 5. テスト

### 5.1 段 (ii)（最終のコミット `951aa6d` で実測。出力はファイルへ全量を落とした）

```
$ make test-go-debug > go-debug.txt 2>&1; echo "EXIT=$?"; grep -c "^--- FAIL" go-debug.txt; grep -c "^ok" go-debug.txt
EXIT=0
0
72
$ make test-go > go.txt 2>&1; echo "EXIT=$?"; grep -c "^--- FAIL" go.txt; grep -c "^ok" go.txt
EXIT=0
0
71
$ make test-web > web.txt 2>&1; echo "EXIT=$?"
EXIT=0
 Test Files  264 passed (264)
      Tests  3521 passed (3521)
$ make e2e > e2e.txt 2>&1; echo "EXIT=$?"; grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" e2e.txt; grep -c "✘" e2e.txt
EXIT=0
  488 passed (8.8m)
0
```

基準値との差: Go の ok は 71 → 72（debug）／ 70 → 71（通常）＝新パッケージ `loginlimit` の +1。Vitest は 262 → 264 ファイル（`TooManyAttempts.test.tsx` ・`authApi.test.ts`）、3511 → 3521 件（+10＝429 の画面 6 ＋ `parseRetryAfter` ・`authApi` 4）。E2E は 487 → 488（＋1＝`m53-03-login-rate-limit.spec.ts`。全数の出力に `✓ 487 … m53-03-login-rate-limit.spec.ts:101:3` がある）。

### 5.2 段 (i)

- `make e2e-only P="m53-03 m22-01 m22-02 m22-08"` → EXIT=0 ・`35 passed (48.6s)`（取り込み前の `675510d` で実測。取り込み後は §5.1 の全数で見る）
- `cd web && pnpm typecheck:e2e` → EXIT=0
- `make test-web-related F="<web/src/features/auth の全ファイル> web/src/locales/en.json web/src/locales/ja.json"` → EXIT=0 ・136 files ・2107 tests（取り込み後）
- `go test -count=1 -race ./internal/service/loginlimit/ ./internal/api/auth/ ./cmd/tacpendium/` → 3 本とも ok（取り込み後）

### 5.3 足したテスト（指示書 §5 の表との対応）

| §5 の項目 | テスト |
|---|---|
| N 回の失敗で 429 ・`Retry-After` | `TestLogin_RateLimit_BlocksAfterThreshold`（`Retry-After: 30` ・`too_many_attempts` ・Cookie 無し）・`TestBegin_ThresholdFailures_BlocksForBaseLockout` |
| T が過ぎれば受け付ける | `TestLogin_RateLimit_UnlocksAfterWait` ・`TestBegin_UnlocksAfterLockout` ・`TestFinish_AfterUnlock_DoublesUpToMax`（30→…→300 で頭打ち） |
| 成功で 0 に戻る | `TestLogin_RateLimit_SuccessResetsCount` ・`TestSucceeded_ResetsCount` |
| IP ごとに別 | `TestLogin_RateLimit_CountsPerIP` ・`TestFinish_CountsPerIP` ・`TestFinish_IPv6IsGroupedBy64` |
| `X-Forwarded-For` ・`X-Real-IP` で逃れられない ／ ログの `remote_ip` | `TestClientIP_SpoofedHeadersDoNotEvadeLoginLimit` ・`TestClientIP_AccessLogUsesPeerAddress`（本番と同じ `applyClientIPExtractor` を通す） |
| 受け付けない間は正しいパスワードでも照合しない | `TestLogin_RateLimit_DoesNotVerifyWhileBlocked`（`Security()` の読み取り回数が増えない）・`TestSetPassword_RateLimit_CountsWrongCurrent`（検証子も変わらない） |
| 同時の要求（レビュー 高-1） | `TestLogin_RateLimit_ConcurrentRequestsCannotExceedThreshold` ・`TestBegin_ConcurrentAttemptsAreCappedByRemainingBudget` ・`TestBegin_AfterUnlock_OneAtATime` ・`TestBegin_ParallelGoroutines` |
| パスワードの変更の経路も数える | `TestSetPassword_RateLimit_CountsWrongCurrent` ・`TestRateLimit_SharedAcrossLoginAndSetPassword` ・`TestSetPassword_RateLimit_RuleViolationIsNotCounted` ・`TestNotVerified_IsNotCounted` |
| 429 以外は今の応答 | `TestLogin_RateLimit_RejectionBelowThresholdIsUnchanged`（ゲート無効でも 401 `invalid_password` のまま数える） |
| ループバック | `TestLogin_RateLimit_LoopbackIsNotLimited`（`127.0.0.1` ・`[::1]`）・`TestFinish_LoopbackIsNotCounted`（`::ffff:127.0.0.1` を含む） |
| 古い記録が捨てられる（時計を差し替え） | `TestFinish_ForgetsAfterQuietPeriod` ・`TestBegin_EvictsUnlockedBeforeLocked` ・`TestBegin_EvictsLockedWhenNothingElse` ・`TestBegin_EvictsForgettableFirst` |
| フロント＝429 で待ちの表示（ja ・en）・§9.4-3 | `TooManyAttempts.test.tsx`（数え下げ ・ボタン無効 → 有効 ・英語 ・秒の無い 429 ・401 は従来どおり。ログイン ・変更の両方）・`authApi.test.ts` |
| E2E | `web/e2e/m53-03-login-rate-limit.spec.ts`（5 回の失敗 → 正しいパスワードでも 429 → 待ちの表示 ・ボタン無効 ・その間に要求が飛ばない → 明けたら入れる）。★E2E はゲート OFF かつ全要求がループバックなので、応答は `page.route` で差し替えた（`m22-02` と同じ形。ビルドに口を置かないため） |

---

## 6. 品質チェック（§7.3）・常設の検査（段 (ii)）

`go vet ./...` → EXIT=0。`check-artifact-integrity.sh` を 1 本目に、`docs/process/rules-machine-checks.md` の表の全数（リリース系 5 本を除く）を `675510d`（フロントまで入れた時点）で回した:

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-change-number-sync EXIT=0
check-code-doc-refs EXIT=0
check-derived-docs EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-go-test-count1 EXIT=0
check-import-order EXIT=1   ← 新規の TooManyAttempts.test.tsx が vitest → react の順だった。7d55104 で直して EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-playbook-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
```

`check-enum-sync.sh --list` で `ErrorCodeTooManyAttempts  too_many_attempts  yes  0`（フロントの定数あり ・散在 0）。報告を入力に取る検査（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory`）は、報告を書き終えた後に §10 で回し直す。

★`go vet` が `NewHandler` の呼び手の漏れ 2 件（`internal/api/comboio/handler_test.go` ・`internal/api/usersession/handler_test.go`）を見つけた。計画では呼び手を `internal/api/auth` と `cmd` の範囲でしか引いておらず、リポジトリ全体を引き直して全数 8 か所を確かめた（`grep -rn "NewHandler(" --include=*.go . | grep -E "auth(api|handler)?\.NewHandler"` → 8 行）。

---

## 7. 開発者の手動確認（§7.1-5）— **4 項目とも済み**

本セッションでは別の端末 ・Codespaces を用意できないため、以下を開発者に依頼する。結果は本節へ追記するか、設計伝達レポートの受理の手番で記録する。

1. パスワードを ON にし、**別の端末**（または同じ PC の LAN の IP で開いたブラウザ）から失敗を続けると、6 回目に待ちの表示（あと 30 秒）が出てボタンが押せない。待てば入れる。
2. **PC の上（`http://localhost:47318` 等）からは**何度失敗しても待ちにならない（§9.4-2 の (a)）。
3. アプリを再起動すると数が消える。
4. **Codespaces の転送で開いたとき、アクセスログの `remote_ip` が何になるか**（`127.0.0.1` ならその経路は数えない＝§3 の 6 ・レビュー 中-1）。確かめた環境と一緒に記録してほしい。

### 7.1 結果（2026-10-24 追記）

| # | 結果 | 環境 ・根拠 |
|---|---|---|
| 1 | **合格**（30 秒の待ちまで想定どおり） | 開発者の報告（逐語＝「待ちに関しては30秒までは想定通りでした」）。明けた後の倍々（60 秒〜5 分）は手で確かめていない。`TestFinish_AfterUnlock_DoublesUpToMax` が固定している |
| 2 | **合格**（PC の上〔`localhost`〕からは 7 回間違えても待ちにならず、正しいパスワードで入れた） | 開発者の報告（2026-10-24。逐語＝「(2) 合格」）。PC で LAN モード ・パスワード ON。手順は PC のブラウザで `http://localhost:47318` を開いて 7 回失敗 → 正しいパスワード |
| 3 | **合格**（待ちの間にアプリを再起動すると、数が消えて待ちにならず入れた） | 開発者の報告（2026-10-24。逐語＝「(3) 合格 環境: iPhone Safari」）。スマホ＝iPhone の Safari から LAN の IP で開いて 6 回目で待ち → 30 秒を待たずに PC のアプリを再起動 → 再読み込みして 1 回失敗＝「パスワードが違います。」→ 正しいパスワードで入れた |
| 4 | **`127.0.0.1` だけ**（37 件）。⇒ Codespaces の転送はループバックから届き、**この経路には制限が掛からない** | GitHub Codespaces ・`.devcontainer/mobile-preview` ・ブランチ `claude/m53-03` ・`preview use` で起動し、「ポート」タブの 47318 の転送 URL（Private）で開いた。出力は下記 |

```
@plexiblinp ➜ /workspaces/combomgr (claude/m53-03) $ grep -o '"remote_ip":"[^"]*"' /tmp/tacpendium-preview/data/app.log | sort | uniq -c
     37 "remote_ip":"127.0.0.1"
```

**(4) を受けた開発者の決定**（2026-10-24）: 「(a) のまま・注意書きを足す (Recommended)」。コードは変えない（Private の転送は本人の GitHub のログインでしか開けないため実害は小さい）。`.devcontainer/mobile-preview/README.md` に「Public にすると回数制限が掛からない」を書き、`internal/service/loginlimit/doc.go` の「未実測」を実測の記述へ改めた。

---

## 8. 既知の影響 ・判断

- **ループバックの免除は転送 ・トンネルにも及ぶ**（Codespaces のポート転送 ・`ssh -L` ・トンネルのエージェント等）。その経路では制限が掛からない。決定 (a) はこの帰結を示したうえで開発者が選んだ。**Codespaces の転送は 2026-10-24 の実測で `127.0.0.1` から届くと確定し、開発者は (a) を維持した**（§7.1）。`loginlimit/doc.go` ・`.devcontainer/mobile-preview/README.md` に明記し、設計伝達レポートへ回す。
- **IPv6 は /64 で束ねる**（レビュー 中-2 の取り込み）。同じ /64 に居る別の端末は数を共有する（家庭の LAN では 1 つの /64 に全端末が居るのが普通であり、IPv6 で入る端末どうしは 1 つの数を共有する。ただし IPv4 は端末ごと）。
- **記録が 4096 を超えるほどの相手がいれば、締め出し中の記録も最後には捨てる**（メモリの上限を守るため）。LAN の想定を越える状況である。
- dev（Vite の proxy）・E2E では全要求がループバックから届くため、実バックエンドの制限は働かない。サーバ側の振る舞いは Go のテストで固めた。
- エラーコード名 `too_many_attempts` ・定数名 ・パッケージ名 `loginlimit` ・画面の文言は推測（§9.2）。

---

## 9. レビューと取り込み（Phase B ・C）

- レビュー報告書: `docs/progress/m53-03-review.md`（fresh subagent。指摘＝高 3 ・中 2 ・低 5）。
- 取り込み: `951aa6d`。採否と理由は同報告書の「取り込み結果（自動トリアージ）」節。採用＝高 3 ・中 2 ・低 3（低-2 は形を変えて採用）、不採用＝低 2（低-1 ・低-4。理由は同節）。**「高」の不採用は 0 件。**
- 再レビューの往復: 0 回（初回のみ。停止規律の上限 2 回の内側）。

---

## 10. 報告を書いた後の検査

`progress-log.md` へ索引行を追記し、本報告 ・設計伝達レポートを書き終えた後に回した:

```
check-progress-log-index EXIT=0             結果: 違反なし
check-completion-report-md-emphasis EXIT=0  結果: 違反なし
check-doc-inventory EXIT=0                  結果: 型に無いファイルなし
check-stop-discipline EXIT=0                結果: 違反なし
check-artifact-integrity EXIT=0             結果: 違反なし
check-md-emphasis docs/progress/M53-03-completion-report.md                       EXIT=0 検出: 0 行
check-md-emphasis docs/progress/m53-03-review.md                                  EXIT=0 検出: 0 行
check-md-emphasis docs/handover/design-reports/20261021-m53-03-design-exceptions.md EXIT=0 検出: 0 行
```

---

## ■ 併せて更新が要るもの

- **CHANGE 番号**: 本サブでは起票しない（設計卓が受理の手番で起票＋同時反映＝指示書の CHANGE の行）。原稿は設計伝達レポート §6。
- **マイグレ連番**: 消費なし（`migrations/` 不変）。
- **版を上げた文書**: なし。
- **`DES-002` §8.2 の 3**（「試行回数制限…は作らない」）: 指示書の CHANGE の対象に入っていないが、本サブで失効する。CHANGE 原稿に含めた（§0 の開発者の決定）。
- **`progress-log.md` の索引行**: 追記した（`### M53-03:` の節。検査の結果は §10）。
- **設計伝達レポート**: 作った（`docs/handover/design-reports/20261021-m53-03-design-exceptions.md`。§2 に 2 件）。
- `docs-map.md` は再生成しない（設計卓が行う＝`D-979`）。
