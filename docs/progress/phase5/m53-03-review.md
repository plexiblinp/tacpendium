# M53-03 レビュー報告書

- 対象: `git diff 9fa3186..HEAD`（ef44610 ・675510d）。23 ファイル、+1222 / -25
- 指示書: `docs/instructions/M53-03-login-rate-limit.md` v1.0.0 ／ チェックリスト: `docs/instructions/reviews/M53-03-review-checklist.md` v1.0.0
- 完了報告: 未作成（本レビューの時点）。完了報告で確かめる項目は「完了報告で確認が要る」と書き、未記載を指摘の根拠にしていない
- レビュー日: 2026-10-21

## 総評

IP の取り方（`ExtractIPDirect`）、照合の 2 経路での計数、待ちの間は照合しないこと、時計を差し替えたテスト、§9.4 の 3 点の決定（N=5 ・30 秒 ・倍々 ・上限 5 分 ／ ループバックは数えない ／ カウントダウンの間は押せない）は、いずれも決定どおりに実装されている。本番のビルドに制限を外す口も無い。
ただし、**並行に送られた要求に対して制限が効かない**欠陥がある（`Allow` と `Fail` の間で、ロックを持たずに PBKDF2 の照合が走る）。最重要ゲート (2) を実質的に迂回できるため「高」とした。
また、「サーバは `invalid_password` しか返さない」「1 種類の応答」と書いたコメントが、429 の追加で失効したまま 3 か所に残っている（本プロジェクトの較正で「高」）。
ほかに、ループバックを数えない決定と、Codespaces の転送やローカルのトンネルとの組み合わせ（未実測）、IPv6 のアドレスの回し替えを「中」として挙げる。

## 設計準拠性レビュー結果

### §1 IP の取り方

| 項目 | 評価 | 所見 |
|---|---|---|
| `c.RealIP()` の使い手の全数と替えた後の影響 | ○ | grep（`--include` で絞らず、`cmd` ・`internal` ・`web/src` ・`web/e2e` を対象にした）で使い手は `internal/api/middleware/logger.go:62`（アクセスログ）と `internal/api/auth/handler.go:68,127` の 2 か所だけだった。製造の実査と一致する。`cmd/tacpendium/http_entry.go:61` の godoc にも同じ全数が書かれている。報告に載るかは完了報告で確認が要る |
| `X-Forwarded-For` ・`X-Real-IP` で数える単位とログの `remote_ip` が変わらないテスト | ◎ | `cmd/tacpendium/client_ip_test.go` の 2 本。本番と同じ `applyClientIPExtractor` を通し、ヘッダを毎回変えても 6 回目が 429 になること、ログが `remote_ip=192.168.1.20` で偽の値を含まないことを確かめている |
| M53-02 の Host の許可リストと外出先の確認が壊れていないか | △ | Host の許可リストは Host ヘッダだけを見るため、IP の取り方を替えても影響しない（コードで確認）。**一方、Codespaces 経由の接続元のアドレスは未実測**（製造の申告どおり。M53-02 完了報告 §3.1 の (4) も「未実測」）。指示書 §3.3-6 は「無ければ実測する」「確かめた環境と一緒に書く」を求めている。推測として、Codespaces の転送はコンテナ内のエージェントから届くため接続元はループバックになる見込みが高い。そうであれば、Codespaces 経由の要求は §9.4-2 (a) により一切数えられない（下の中-1） |

### §2 数え方 ・応答 ・本人

| 項目 | 評価 | 所見 |
|---|---|---|
| 照合の経路の全数とすべてでの計数 | ○ | 照合関数 `VerifyPassword` の呼び手は `Service.Login` と `Service.SetPassword` の 2 か所だけ（`internal/service/auth/service.go`）。両方のハンドラで同じ `limiter` を使い、経路をまたいで数を共有している（`TestRateLimit_SharedAcrossLoginAndSetPassword`）。新しい値の規則違反（400）は照合の前に返り、数えない（サービスのコードの順序で確認。`TestSetPassword_RateLimit_RuleViolationIsNotCounted`） |
| N ・T ・上限が決定どおりか／成功で 0 ／時間で解ける | ◎ | `Threshold=5` ・`BaseLockout=30s` ・`MaxLockout=5m`。`TestFail_AfterUnlock_DoublesUpToMax` が 30→60→120→240→300→300 を時計の差し替えで固定している |
| 429 ・`Retry-After` ・待ちの間は照合しない／429 以外は今の応答 | **×** | 逐次の要求については満たす（`TestLogin_RateLimit_DoesNotVerifyWhileBlocked` は `Security()` の読み取り回数で照合していないことを示しており、良い形である）。**しかし並行の要求では、閾値を越えた後も照合が走り、正解なら通る**（高-1）。429 以外の失敗は `invalid_password` のまま（`TestLogin_RateLimit_RejectionBelowThresholdIsUnchanged`） |
| 古い記録を捨てる ・§9.4-2 ・永続のロックが無い | ○ | `ForgetAfter=15m` と `MaxEntries=4096`。goroutine を持たず `Fail` の中で捨てる。ループバックは `Allow` ・`Fail` の両方で素通し（`::ffff:127.0.0.1` もテストしている）。DB ・ファイルへの記録は無い。ただし上限に達すると**締め出し中の記録も捨てる**（`TestFail_EvictsWhenFull` が明示的にそう固定している）。中-2 を参照 |

### §3 画面

| 項目 | 評価 | 所見 |
|---|---|---|
| 429 で待ちの表示（ja ・en）・§9.4-3 (a) | ○ | `useRetryCountdown` が `Retry-After` から数え下げ、ログインと変更の両方でボタンを押せなくし、`handleSubmit` にも同じ条件を入れている。ja ・en とも Vitest がある。数え終わった後の文言は低-1 |

### §4 テスト ・破壊確認 ・手動確認

| 項目 | 評価 | 所見 |
|---|---|---|
| §5 の表のテスト（E2E 1 本以上）・本番のビルドに口が無い | ○ | Go（`loginlimit` 10 本 ・ハンドラ 10 本 ・`cmd` 2 本）、Vitest（`TooManyAttempts.test.tsx` 6 本 ・`authApi.test.ts` 4 本）、E2E `web/e2e/m53-03-login-rate-limit.spec.ts` 1 本。E2E は `page.route` で応答を差し替える形で、制限を外す口をビルドに置いていない（debug タグのファイルも無い）。spec 冒頭の注記に理由（ゲート OFF ・Vite proxy 経由で全要求がループバック）が書かれている。**並行の要求のテストは無い**（高-1） |
| §4.5 の破壊確認 2 つと `git status --short` | — | 完了報告で確認が要る |
| 開発者の手動確認（環境つき） | — | 完了報告で確認が要る |

### §5 全数 ・ドキュメント ・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 段 (ii) の全数 | — | 完了報告で確認が要る。触った面は `cmd/` ・`internal/api/` ・`internal/service/` ・`internal/model/` ・`web/src/` ・`web/e2e/` であり、`rules-work-map.md` §1.1 により段 (ii) は **Go `make test-go-debug` ・Vitest `make test-web` ・E2E `make e2e`（全数。回す）・常設の検査の全数** ＋ `cd web && pnpm typecheck:e2e`（spec を足したため）。参考として本レビューで回した結果は「制約事項」の末尾に記す |
| `migrations/` ・`docs/design/` ・`followup-backlog.md` を変えていない | ◎ | `git diff --stat 9fa3186` で確認。新規ファイル（`client_ip_test.go` ・`ratelimit_test.go` ・`loginlimit/*` ・e2e spec ・`TooManyAttempts*` ・`authApi.test.ts` ・`useRetryCountdown.ts`）はいずれも deletions 0。deletions は既存ファイルの書き換え分（`handler.go` 等）だけである（`E-225` の観点で問題なし） |
| 設計伝達レポート §6 の CHANGE 原稿 ・§4 のリリースノート原稿 ・Plan の引用 ・progress-log の索引行 | — | 完了報告 ・設計伝達レポートで確認が要る |

## 設計準拠性以外の指摘事項

1. **並行の要求で制限を迂回できる（TOCTOU）**——`internal/api/auth/handler.go` の `Login` は `h.limiter.Allow(ip)`（ロックを取って放す）→ `h.svc.Login(...)`（PBKDF2-SHA256 600,000 回。ロック無し）→ `h.limiter.Fail(ip)` の順である。`SetPassword` も同じ。待ちが明けた瞬間（または最初）に同じ IP から数千件を同時に送ると、すべてが `Allow` を通過してから照合に入る。照合中は 1 件も `Fail` されていないためである。照合の総数を縛るのは CPU だけになり、閾値も倍々の待ちも効かない。正解が混ざれば `Succeed` で数が消え、セッションが発行される。チェックリスト §6「受け付けない間に正しいパスワードを照合して、応答の違いが出る」に当たる。
2. **「理由を区別しない」系のコメントの失効**（較正により「高」。高-2 ・高-3）。grep は Go とフロントの両方を対象にし、`--include` は `*.go` ・`*.ts` ・`*.tsx` ・`*.json` ・`*.toml` に絞った（理由＝バイナリ ・`node_modules` ・`dist` を除くため。ソースの拡張子はこれで全部である）。DES-002 §8.2-3 を引用したコード側のコメントは無かった（`8.2` の当たりは `cross_origin.go:24` の「歯止め b」と `static/handler.go:7` の指示書 §8.2 で、いずれも本件と無関係）。`X-Forwarded-For` ・`RealIP` に触れたコメントは今回足した 4 か所（`http_entry.go` ・`main.go` ・`loginlimit/doc.go` ・e2e spec）だけで、いずれも現状と合っている。
3. コーディング規約: 公開シンボルに godoc あり、`fmt.Errorf` の wrap は該当箇所なし、マジックナンバーは定数化（`Threshold` 等 ・`HTTP_TOO_MANY_REQUESTS` ・`TICK_MS`）。エラーコードは Go `model.ErrorCodeTooManyAttempts` とフロント `API_ERROR_CODE_TOO_MANY_ATTEMPTS` を同期し、`check-enum-sync.sh` は増加なし。`check-import-order.sh` は違反なし。新規依存なし。
4. `Limiter` は `sync.Mutex` で守られ、`go test -race` が緑（下記）。`Limiter` に goroutine を持たせず `Fail` の中で捨てる設計は、Close が要らずテストで待たない点で良い。

## 推奨修正（優先度別）

- 高（M53完了前に修正必須）:
  - **高-1 並行の要求で制限を迂回できる**（`internal/api/auth/handler.go` の `Login` ・`SetPassword`、`internal/service/loginlimit/limiter.go` の `Allow` ・`Fail`）。照合中の要求を数に入れる形が要る。案＝(a) `Allow` を「予約」にし、照合の前に失敗を 1 つ仮に積む（成功なら `Succeed` で消し、失敗なら確定）。閾値に達した予約は照合に進ませない ／ (b) IP ごとに照合を直列にする（同じ IP の照合は同時に 1 件だけ。2 件目は 429 か待ち）／ (c) 照合全体の同時実行数に上限を置く（ループバックも巻き込むため (a)(b) より劣る）。どれを選ぶかと、並行の要求で閾値を越えて照合しないことを示すテスト（`sync.WaitGroup` で N×10 件を同時に送り、照合の回数 ＝ `Security()` の読み取りが `Threshold` を超えないこと）を足すこと。破壊確認も同じテストで取れる
  - **高-2 失効コメント（フロント）**: `web/src/features/auth/useLogin.ts:11-13`「★失敗(401 invalid_password)は…理由は書き分けない——サーバが invalid_password しか返さない(DES-002 §8.1)」。429 ・`too_many_attempts` が増え、呼び手（`LoginScreen`）は 429 を書き分けている。同じく `web/src/features/auth/LoginScreen.tsx:27`「サーバは invalid_password しか返さない」は、直後の行で「例外は 429」と打ち消しており、1 つの godoc の中で矛盾している。両方を「429 以外は」の限定つきに直すこと
  - **高-3 失効コメント（Go）**: `internal/api/auth/doc.go:10`「ログイン失敗は理由を区別せず 1 種類の応答を返す。」。429 で応答は 2 種類になった。パッケージの godoc であり最初に読まれる場所なので、「照合の失敗は理由を区別せず 401 `invalid_password` の 1 種類。続けて失敗したアクセス元には照合せずに 429 `too_many_attempts`（M53-03）」の形へ直すこと
- 中（M54着手と並行可）:
  - **中-1 ループバックを数えない決定と、転送 ・トンネルの組み合わせ**: `internal/service/loginlimit/doc.go:6-8` は「ループバックから来るのは PC の前の本人か、その PC で動くプログラム」を根拠にしている。しかし Codespaces のポートの転送（`.devcontainer/mobile-preview/preview.sh` が使う、M53-02 で支援している経路）や、利用者が置きうるローカルのトンネル（`ssh -L` ・`cloudflared` ・`tailscale serve` 等）では、遠隔の相手もループバックとして届く（推測。Codespaces は未実測）。その場合、制限は完全に無効になる。指示書 §3.3-6 の実測（または「実測できなかった」と環境つきの記録）を完了報告に載せ、この組み合わせを設計伝達レポート §1 ・§4 に書いて開発者へ回すこと（セキュリティの判断＝ハード列）。コメントの根拠も、この例外を含む形に直すこと
  - **中-2 IPv6 のアドレスの回し替え ・上限での締め出しの解除**: `lan` は `0.0.0.0` で待ち、Echo の既定の `ListenerNetwork` は `"tcp"` であるため、Go では IPv6 でも受ける（推測。実機の確認は無い）。LAN の端末は自分の /64 の中でアドレスを自由に増やせるので、アドレスごとの計数は回し替えで逃れられる。さらに `MaxEntries=4096` を超えると締め出し中の記録も古い順に捨てる（`TestFail_EvictsWhenFull`）。IPv6 は /64 で束ねて数える、締め出し中の記録は捨てない（または捨てる前に全体の制限へ倒す）等の案を、開発者の判断事項として設計伝達レポートに挙げること
- 低（将来対応）:
  - **低-1** 数え終わった後（`remaining=0`）は `auth.tooManyAttempts.unknown`「しばらく待ってからやり直してください。」が出たまま、ボタンは押せるようになる。待ちは明けているのに「待って」と出続ける。数え終わったら文言を消すか「もう一度お試しください」に替える案（`web/src/features/auth/TooManyAttemptsMessage.tsx`）
  - **低-2** en の `"({{seconds}} seconds left)"` は 1 秒のとき "1 seconds left" になる。i18next の複数形（`_one` ・`_other`）を使う案（`web/src/locales/en.json`）
  - **低-3** 締め出しが始まったことをログに出していない。総当たりを受けていることに本人が気づく経路がアクセスログの 429 しか無い。`slog.Warn`（IP と待ち時間。パスワードは出さない）を 1 行足す案
  - **低-4** `PasswordSetForm`（初回の設定）は 429 を書き分けず、汎用の失敗の文言になる。初回の設定の前に同じ IP からログインに失敗し続けた場合だけ起きる稀な形だが、`useRetryCountdown` を同じく当てられる
  - **低-5** `ForgetAfter=15m` と `MaxEntries=4096` は §9.4 で開発者が決めた値ではなく製造の判断である。設計伝達レポート §1 に値と根拠（定常状態で攻撃側は 1 時間に 12〜20 回程度）を書くこと

## 良かった点

- `TestLogin_RateLimit_DoesNotVerifyWhileBlocked` が、応答コードだけでなく `Security()` の読み取り回数で「照合していない」ことを示している。最重要ゲートを結果ではなく原因の側で固定する良い形である。
- `cmd/tacpendium/client_ip_test.go` が本番と同じ `applyClientIPExtractor` を通しており、`main.go` の 1 行を消すと赤になる構造になっている（指示書 §4.5-(2) の破壊確認がそのまま取れる）。
- ゲート無効でも失敗として数え、401 の応答は変えない（`TestLogin_RateLimit_RejectionBelowThresholdIsUnchanged`）。理由を区別しない契約を、計数の側からも崩していない。
- 時計を `Options.Now` で差し替え、goroutine を持たない。テストが待たず、Close も要らない。
- E2E の足場を `page.route` で作り、ビルドに口を置かなかった。理由（ゲート OFF ・Vite proxy でループバック）を spec の冒頭に書いている。
- `Retry-After` は切り上げ ・最小 1 秒で、フロントは秒の整数以外を `null` に倒している（日付の形を誤読しない）。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- 高-1 はコードの読みによる判定であり、並行の要求で実際に閾値を越えて照合が走ることは本レビューでは実行して確かめていない（レビューはファイルを作れないため、再現テストを置けなかった）。ロックの範囲（`Allow` ・`Fail` が別々にロックを取り、その間の `VerifyPassword` はロックの外）から確実に起きると判断した。
- 中-1 の Codespaces の接続元、中-2 の IPv6 の受け付けはいずれも推測であり、実測していない。
- 不明: Plan の段で `ForgetAfter` ・`MaxEntries` の値を開発者に示したかどうかは、完了報告が無いため判断できない。
- 参考として本レビューで回したもの（段 (ii) の代わりではない。`make e2e` は指示により回していない）:

```
go test -count=1 -race ./internal/service/loginlimit/ ./internal/api/auth/ ./cmd/tacpendium/
ok  	github.com/plexiblinp/tacpendium/internal/service/loginlimit	1.052s
ok  	github.com/plexiblinp/tacpendium/internal/api/auth	202.987s
ok  	github.com/plexiblinp/tacpendium/cmd/tacpendium	225.231s
```

```
cd web && pnpm exec vitest run src/features/auth
 Test Files  7 passed (7)
      Tests  117 passed (117)
cd web && pnpm typecheck:e2e   → 出力なしで終了（型エラーなし）
```

```
bash scripts/check-enum-sync.sh     → 結果: ベースラインどおり(増加なし)
bash scripts/check-import-order.sh  → 結果: 違反なし
bash scripts/check-code-doc-refs.sh → 結果: OK どの種類もベースラインから増えていない
go vet（上の 3 パッケージ）          → 出力なし
```

## 取り込み結果（自動トリアージ）

取り込みのコミット: `951aa6d`（着手基点 `9fa3186`）。再レビューは行っていない（往復 1 回目で止めた。停止規律の上限＝2 回の内側）。

| 指摘 | 採否 | 理由 ・やったこと |
|---|---|---|
| 高-1 並行の要求で制限を迂回できる | **採用** | 案 (a)(b) を合わせた形にした。`Limiter` を `Allow`/`Fail`/`Succeed` から **`Begin`/`Finish(Outcome)`** へ改め、記録に `inflight`（走っている照合の数）を持たせた。`Begin` は「締め出し中」に加えて **`inflight` が残りの枠（閾値までの残り回数。待ち明けの後は 1）に達していれば照合させずに 429（`Retry-After: 1`＝`BusyRetry`）** を返す。⇒ 同じ相手が同時に何件送っても、照合に入るのは閾値まで。テスト＝`TestBegin_ConcurrentAttemptsAreCappedByRemainingBudget` ・`TestBegin_AfterUnlock_OneAtATime` ・`TestBegin_ParallelGoroutines`（`-race`）・ハンドラの `TestLogin_RateLimit_ConcurrentRequestsCannotExceedThreshold`（20 件を同時に送り、401 が 5 件以下）。破壊確認 (1) で同テストも赤になることを確かめた |
| 高-2 失効コメント（フロント） | **採用** | `useLogin.ts` ・`LoginScreen.tsx` を「照合の失敗の理由は書き分けない（401 は 1 種類）。例外は 429」の形へ直した |
| 高-3 失効コメント（Go） | **採用** | `internal/api/auth/doc.go` を「照合の失敗は 401 `invalid_password` の 1 種類。例外は 429 `too_many_attempts`（理由の区別ではない）」へ直した |
| 中-1 ループバックの免除と転送 ・トンネル | **採用（記録 ・開発者へ回す）** | 決定 (a) は開発者が Plan で「Codespaces の転送がループバックになりうる」ことを示されたうえで選んだ（2026-10-21）。コードは変えず、`loginlimit/doc.go` の根拠にこの例外（Codespaces ・`ssh -L` ・トンネル）を書き足した。設計伝達レポート §1 ・§4 に記録し、開発者の手動確認で `remote_ip` の実測を依頼する |
| 中-2 IPv6 の回し替え ・上限での締め出しの解除 | **採用** | IPv6 は **/64 で束ねて**数える（`keyOf`。`TestFinish_IPv6IsGroupedBy64`）。上限での追い出しは **(1) 捨ててよい記録 → (2) 締め出し中でない最も古い記録 → (3) 締め出し中の最も古い記録** の順にし、照合が走っている記録は捨てない（`TestBegin_EvictsUnlockedBeforeLocked` ・`TestBegin_EvictsLockedWhenNothingElse`）。(3) を残したのはメモリの上限を守るため（LAN の端末 4096 台を越える相手は想定外）。設計伝達レポートに記録する |
| 低-1 数え終わった後の文言 | 不採用 | 数え終わった後の「しばらく待ってからやり直してください。」は誤りではなく（ボタンが押せることで明けたと分かる）、待ち時間が分からない 429 と同じ表示に揃えている。直すには「明けた」と「分からない」を区別する状態が要り、得るものに比べて増える分岐が大きい |
| 低-2 en の "1 seconds" | **採用（形を変えて）** | i18next の複数形（`_one`/`_other`）は ja/en のキー一致の検査（`locales.test.ts`）と合わず、本プロジェクトに先例も無い。⇒ 文言を単複に依らない "(time left: {{seconds}} s)" に改めた |
| 低-3 締め出しのログ | **採用** | 締め出しが始まったときに `WARN auth.attempts_locked`（`remote_ip` ・`path` ・`retry_after_seconds`。パスワードは載せない）を 1 行出す（`Finish` が設けた待ち時間を返す） |
| 低-4 `PasswordSetForm` の 429 | 不採用 | 初回の設定（検証子が空）は照合をしないため数えない。締め出しは照合の失敗＝検証子があるときにしか生まれず、検証子は API から消せない（`config.toml` を手で消すには再起動が要り、そのとき数も消える）。⇒ 初回の設定の画面が 429 を受け取る経路が無い |
| 低-5 `ForgetAfter` ・`MaxEntries` の根拠 | **採用（記録）** | 承認された計画の「推測で進める軽微な事項」に値を示してある。完了報告 ・設計伝達レポート §1 に値と根拠を書く |

**「高」の不採用は 0 件。**
