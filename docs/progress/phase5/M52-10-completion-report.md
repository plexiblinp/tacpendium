# M52-10 完了報告——波の後の是正 3：待ち受けと停止の振る舞いを直す（片方のファミリーだけの先客 ・SIGTERM で処理中を待つ ・空の `TACPENDIUM_PORT`）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M52-10-listen-and-shutdown-fixes.md` v1.0.0 |
| ブランチ | `claude/hopeful-planck-qpvst3`（セッション開始時から claude/ ブランチ） |
| 着手基点 | `647f36c`（`Merge pull request #416`） |
| コミット | テスト先行 `540d340`（直す前に赤）→ 直し `56884ee` → 以降は §10 |
| 作成日 | 2026-11-03 |

---

## 1. 要約

- **IPv4 だけの先客（LAN モード）**: `netutil.ListenAvailable` の各ポートで、**本番の待ち受けが確かめない側のアドレスファミリーを先に試しに開いて閉じ**、別のプロセスが握っていれば次のポートへ移るようにした（LAN＝`tcp4 0.0.0.0:P` ／ ローカル＝`tcp6 [::1]:P`。§9.4 の 3 点目の開発者の決定で、ローカルモードの IPv6 にも広げた）。**IPv6 で待ち受ける今の形は変えていない**（`D-1228`）。再起動の周回も同じ関数を通る。
- **SIGTERM で処理中を待つ**: `runResident` は quit が呼ばれていたら、`<-done` の後に `quit()` を呼び直す（`sync.Once` は 1 度目の `f` が返るまで後の `Do` を返さない）。⇒ **トレイの無い OS でも `srv.Shutdown` の完了（最大 `shutdownTimeout`＝5 秒）を待ってから返る。** Windows（トレイあり）の流れは変わらない。
- **空の `TACPENDIUM_PORT`**: 判定を `config.PortFromEnv()` に一本化した（空でなく整数として読めるときだけ「上書き」）。`config.Load` ・起動時のフォールバック先の記録（`listen.go`）・設定の保存（`service/config`）の 3 か所が同じ判定を使う。⇒ **空 ・空白だけ ・数値でない値は未設定と同じで、移った先を `config.toml` へ記録する。**
- `tray.go` の `WM_QUIT` の出どころのコメントに `WM_CLOSE`（`taskkill /IM`〔/F なし〕）の経路を 1 行足した。
- 3 件とも、**テストを先にコミットし（`540d340`）、直す前の版で赤を見てから直した**（§4）。
- **【追記・手動確認の後】** **最終の Windows の再確認はすべて OK**（§11.5。(a') ・(e) ・(f) ・(g-local) ・(g-lan) ・(i) で先客を避けて画面が出た ・起動 0.43 秒。最初の手動確認の (b) ・(c) ・(d) も OK）。開発者の Windows の手動確認で、bind の確かめが**特定のアドレスだけ（`127.0.0.1` だけ＝VS Code のポート転送 ／ `[::1]` だけ）や排他（`SO_EXCLUSIVEADDRUSE`）で握る先客を見逃す**と分かった（ブラウザが先客へ届いて無限ロード）。開発者の選択（案 A）で、**`127.0.0.1:P` ・`[::1]:P` へ上限 200ms でつないで確かめる**処理を足した（`07805a7` ・再レビューの取り込み `ce3ee9c`）。§11。

## 1.1 Plan の承認（§9.4・開発者の回答の引用）

| 問い | 開発者の回答（逐語） |
|---|---|
| §9.4-1 空の `TACPENDIUM_PORT` | 「(a) 未設定と同じ (推奨)」——空 ・空白だけ ・数値でない値をどれも上書きでないとし、`config.Load` が実際にポートを変えたかに揃える案 |
| §9.4-2 `WM_ENDSESSION` | 最初の問いへの回答＝「後片付けしないことで起きる影響は何？私も扱わない寄りだが認識だけしておきたい」→ 影響（§7.2）を示した後に「(a) 扱わない (推奨)」 |
| 指示書に無い点：ローカルモードの IPv6 の先客 | 「広げる」 |
| 計画の承認 | 「承認する」 |

---

## 2. §3.3 着手前の確認の結果（HEAD `647f36c`）

1. **§1.1 の 3 件は HEAD でも同じだった。**
   - IPv4 の先客：`internal/infra/netutil/port.go:27` は `net.Listen("tcp", host:port)` だけ。LAN の host は `main.go:533` の `0.0.0.0`。
   - SIGTERM：`tray.go:200` の `ErrUnsupported` の分岐は何もせず `:216` の `<-done` へ進む。`echoServer.Start`（`http_entry.go`）は止め始めの合図（ctx）を見た時点で返る。⇒ quit（別の goroutine）の `srv.Shutdown` が待っている間に `runResident` が返る。
   - 空の環境変数：`listen.go:54` が `os.LookupEnv` の ok だけを見ていた。`config.applyEnvOverrides`（`config.go:368`）と `service/config` の `validPortEnv`（`service.go:379`）は空（TrimSpace 後）を無視する。
2. **待ち受けの経路は 2 本**＝初回 `listen.go:36` ／ 再起動の周回 `restart.go:139`（`listenForRestart` → `ListenAvailable(host, port, 1)`）。本番の `net.Listen` は他に無い（`grep -rn "ListenAvailable\|net.Listen(" --include=*.go cmd internal | grep -v _test` の結果は上の 2 か所と `port.go` 自身だけ）。⇒ 確かめを `ListenAvailable` の中に置き、**再起動の周回も確かめを通す**（手放した直後のポートの IPv4 側を先客に取られていたら、5 秒待ってから次のポートへ移る。同じポートで待ち直すと IPv4 のクライアントが先客へ届くため）。
3. **先客の確かめ方 ・OS ごとの違い**
   - 一次情報＝`$GOROOT/src/net/ipsock_posix.go:83-142` の `favoriteAddrFamily`（Go 1.26.10）：`"tcp"` ＋ ワイルドカードの listen は、IPv4 射影が使えれば AF_INET6 ・`IPV6_V6ONLY=0` の 1 本の口。`"tcp4"` は AF_INET、`"tcp6"` は AF_INET6 ・`IPV6_V6ONLY=1`。IPv4 の非ワイルドカード（`127.0.0.1`）は AF_INET。
   - Linux の実測（このコンテナ）：`tcp4 0.0.0.0:P` を握られていると `tcp 0.0.0.0:P` は `bind: address already in use`。**ただしこのコンテナには IPv6 が無い**（`tcp6` は `socket: address family not supported by protocol`。この場合 Go は `0.0.0.0` を AF_INET で開く）。
   - Windows：IPv4 と IPv6 の待ち受けが別々に取れる（`M53-06` §4-9 の手動確認の観測）。⇒ 本番の bind は IPv4 の先客ですり抜ける。**Windows での実機確認は §7.1 の開発者の手動確認に頼る。**
   - 「使われている」と見なすエラーは、**アドレス使用中だけ**＝Unix `EADDRINUSE` ／ Windows `WSAEADDRINUSE`（10048）。それ以外（ファミリーが使えない ・アクセス拒否等）は空きと見なす。**★初版（`56884ee`）は `EACCES` ／ `WSAEACCES`（10013）も含めていたが、レビュー 中-1 で外した**（Windows の除外されたポートの範囲はファミリーごとに別の表であり、確かめる側だけが除外されていると先客がいないのに既定のポートを飛ばす＝撤退条件 1 の形）。**代償＝先客が `SO_EXCLUSIVEADDRUSE` で握っている場合は見逃し、着手前と同じ振る舞いになる。** **Windows の syscall.EADDRINUSE は Go が作った値で Winsock のエラーと `errors.Is` で一致しないため、番号で持った**（`golang.org/x/sys/windows` の直 import は indirect → direct の昇格＝§6 のため避けた）。
   - 副作用：確かめの口は確かめた直後に閉じる（本番の bind より前）。Linux は Go が待ち受けの口に `SO_REUSEADDR` を付けるため、TIME_WAIT で誤判定しない。**確かめを閉じてから本番の bind までの隙は残る**（マイクロ秒の桁。その間に別のプロセスが確かめた側を取ると、着手前と同じ失敗の出方＝本アプリは片方だけで待ち受け、もう片方のクライアントは先客へ届く）。塞ぐには待ち受けの形を変える必要がある（§9.3-2）ため直していない。
4. **Linux での赤 → 緑**：`ListenAvailable` の中身を `listenAvailable(host, start, max, listen)` に分け（振る舞いは不変）、テストでは本番の待ち受けを「どのポートでも成功する」偽物に差し替えて Windows を真似た。先客の確かめは本物のソケットで行う。
5. **停止の流れ**：トレイあり＝quit はメッセージループの中で同期に走り `Shutdown` を待つ → `tray.Run` が nil → `quit()`（冪等）→ `<-done`。トレイなし（着手前）＝quit は `watchShutdownSignals` の goroutine で走り、`Start` が ctx を見て返る → `<-done` が抜けて `runResident` が返る → `runOnce` の defer が DB を閉じ、プロセスが終わる（`Shutdown` の途中）。`GracefulTimeout`（`http_entry.go` の `startConfig`）も呼び出し側の ctx（`tray.go` の `quit`）も 5 秒。
6. **空の環境変数の読み手**：`os.LookupEnv` を使うのは基点で 7 か所（`config.go` 3 ・`service.go` 2 ・`main.go` 1 ・`listen.go` 1。うち ok だけを見るのは `listen.go:54` の 1 か所）。**★初版は「6 か所」と書いていた（内訳の合計と合わない＝レビュー 低-1 で訂正）。**`t.Setenv(EnvPort, "")` で隔離するテスト＝`runonce_contract_test.go:56`（`isolateRoundProcess`）・同 `:425`（旧 `testFallbackNotPersisted` の empty 側）・`signal_unix_test.go:41` ・`internal/service/config/service_test.go:204` ・`internal/config/allowed_hosts_test.go:75`・`:99`。直した後は空と未設定が同じ意味になる（隔離として正しく効く側へ寄る）。
7. **段 (ii) の基準値**（基点 ＋ `listenAvailable` の分離のみ。振る舞いは不変）：`make test-go-debug` EXIT=0 ・`--- FAIL`/`FAIL` 0 行 ・`ok` 73 パッケージ。

## 3. 変更したファイル

```
$ git diff --stat 647f36c   (取り込み後 `7e90675` の時点。progress-log の索引行は含まない＝Phase D で足した。レビュー 低-2 で採り直した)
 cmd/tacpendium/http_binary_unix_test.go            |  44 ++++-
 cmd/tacpendium/http_entry.go                       |   2 +
 cmd/tacpendium/listen.go                           |   6 +-
 cmd/tacpendium/runonce_contract_test.go            |  58 ++++--
 cmd/tacpendium/serve.go                            |   1 +
 cmd/tacpendium/tray.go                             |  20 +-
 cmd/tacpendium/tray_test.go                        |  80 ++++++++
 .../20261103-m52-10-design-exceptions.md           | 143 ++++++++++++++
 docs/progress/M52-10-completion-report.md          | 216 +++++++++++++++++++++
 docs/progress/m52-10-review.md                     | 154 +++++++++++++++
 internal/config/config.go                          |  31 ++-
 internal/config/config_test.go                     |  34 ++++
 internal/infra/netutil/port.go                     |  19 +-
 internal/infra/netutil/port_occupant_test.go       | 186 ++++++++++++++++++
 internal/infra/netutil/port_probe.go               |  79 ++++++++
 internal/infra/netutil/port_probe_other.go         |  10 +
 internal/infra/netutil/port_probe_windows.go       |  19 ++
 internal/service/config/service.go                 |  10 +-
 18 files changed, 1069 insertions(+), 43 deletions(-)
```

- **新規のファイル（`port_occupant_test.go` ・`port_probe.go` ・`port_probe_other.go` ・`port_probe_windows.go` ・完了報告 ・レビュー ・設計伝達レポート）は `+` だけ**（作る前に `ls` で同名が無いことを確かめた）。
- deletions は既存ファイルの書き換え：`runonce_contract_test.go`＝`testFallbackNotPersisted` の empty 側の分岐を新しい関数へ移した ／ `http_binary_unix_test.go`＝`SIGTERMExitsNormally` の期待と注記 ／ `service.go`＝`validPortEnv` の本体を `PortFromEnv` へ寄せた（`strconv` の import も外れた）／ `config.go`＝`applyEnvOverrides` のポートの節。
- `migrations/` ・`web/` ・`http_chain.go` ・`docs/design/` ・`docs/handover/`（`followup-backlog.md` を含む）・`go.mod` は変えていない。

## 4. 赤 → 緑（期待を改めたテストの表と、足したテスト）

### 4.1 期待を改めたテスト

| テスト | 前の期待 | 後の期待 | 直す前の版（`540d340`）で赤を見た出力 |
|---|---|---|---|
| `TestHTTPBinary_SIGTERMExitsNormally` | SIGTERM から 2 秒以内に終わる（処理中の要求を待たない＝`M53-06` の実測） | 処理中の要求を待ち、`shutdownTimeout - 1s`（4 秒）以上かかってから正常に終わる（この要求は本文を送り切らないので上限で打ち切る） | `http_binary_unix_test.go:197: SIGTERM から終了まで 4.098366ms。want 処理中の要求を待って 5s 前後(トレイの無い OS でも Shutdown を待つ)` |
| `TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/empty_env` | 空の `TACPENDIUM_PORT` でも「上書き中」と見なし、`config.toml` を書き換えない | 移った先を `config.toml` へ記録する（未設定と同じ） | `runonce_contract_test.go:434: config.toml の port = 33035, want 33036(空の TACPENDIUM_PORT は未設定と同じ＝移った先を記録する)` |

- `TestRunOnceContract_OccupiedPortFallsBackAndIsPersisted` は**注記だけ**を改めた（「空でも記録しない側へ倒れる（今の振る舞い）」→ 空は未設定と同じになった）。本文は不変で、着手前も後も `os.Unsetenv` の未設定の側を見る（`E-859`）。
- `runonce_contract_test.go` の冒頭の「書き換えずに緑であること」に、本サブで改めた 1 か所を明記した。
- **`M52-09` の外形のテスト 9 本と並び順のテスト 5 本のうち、上の empty env 以外は書き換えていない**（`git diff 647f36c -- cmd/tacpendium/middleware_order_test.go` は空。`runonce_contract_test.go` の差分は上の 3 か所だけ）。

### 4.2 足したテスト（直す前に赤）

| 件 | テスト | 直す前の出力 |
|---|---|---|
| IPv4 の先客 | `netutil.TestListenAvailable_LANSkipsIPv4OnlyOccupant`（`tcp4 0.0.0.0` の先客 ＋ 本番の待ち受けを偽物にした `listenAvailable`） | `port_occupant_test.go:58: port = 40467: IPv4 だけの先客がいるポートを空きと見なした(IPv4 のクライアントは先客へ届く)` |
| SIGTERM（単体） | `TestRunResident_UnsupportedTrayWaitsForShutdownAfterQuit`（Shutdown が止まったままの偽のサーバ ・トレイ非対応） | `tray_test.go:483: Shutdown の終わりを待たずに返った(err=<nil>)。処理中の要求が途中で切れる` |
| SIGTERM（バイナリ） | `TestHTTPBinary_SIGTERMWaitsForInFlightRequest`（本文を送りかけた要求 → SIGTERM → 残りを送る → 応答が返る） | `http_binary_unix_test.go:224: SIGTERM の後に送り終えた要求へ応答が返らない(処理中の要求が途中で切れた): EOF` |

- 直す前の実行：`go test -count=1 -run '…' -v ./internal/infra/netutil/` EXIT=1 ／ `./cmd/tacpendium/` EXIT=1（上の 4 件が FAIL、他は PASS）。
- **ローカルモードの `[::1]` の先客**（`TestListenAvailable_LocalSkipsIPv6LoopbackOccupant`）は、**このコンテナに IPv6 が無いため skip**（`listen tcp6 [::1]:0: socket: address family not supported by protocol`）。⇒ **直す前の赤も、直した後の緑も、まだ誰も観測していない。** Plan の提示で「赤 → 緑はここでは作れない」と明記した選択肢に、開発者は「広げる」と答えた（§1.1）。**IPv6 の loopback がある環境なら走るはずだが、CI で走ったかは未確認である**（推測。レビュー 中-4 で断定を訂正）。
- 直した後に足した単体：`TestOtherFamilyProbeAddr` ・`TestPortTakenOnOtherFamily_IPv4Occupant` ・`TestIsPortTakenErr`（IPv6 の無い環境のエラーで誤って「使えない」と見なさない＝撤退条件 1 の誤判定を作らない）・`TestListenAvailable_LANProbeIsClosedBeforeListening`（確かめの口の閉じ忘れ。直す前から緑＝確かめが無かったため）・`config.TestPortFromEnv`（未設定は `os.Unsetenv`）。

### 4.3 直した後（`56884ee`）

```
go test -count=1 -run 'TestRunResident|TestHTTPBinary_SIGTERM|TestRunOnceContract_FallbackFromEnvPortIsNotPersisted|TestRunOnceContract_OccupiedPort|TestRunContract_InAppRestore|TestRunOnce_SIGTERM' -v ./cmd/tacpendium/
EXIT=0
--- PASS: TestHTTPBinary_SIGTERMExitsNormally (6.37s)
--- PASS: TestHTTPBinary_SIGTERMWaitsForInFlightRequest (1.14s)
--- PASS: TestRunOnceContract_FallbackFromEnvPortIsNotPersisted (1.93s)
    --- PASS: TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/port_in_env (0.97s)
    --- PASS: TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/empty_env (0.96s)
--- PASS: TestRunResident_UnsupportedTrayWaitsForShutdownAfterQuit (0.30s)
（ほか TestRunResident_* 6 本 ・OccupiedPort ・InAppRestore ・TestRunOnce_SIGTERM も PASS）
ok  	github.com/plexiblinp/tacpendium/cmd/tacpendium	11.714s
```

## 5. 破壊確認（§4.5。1 か所ずつ。壊したファイルは scratchpad に控え、`cp` で戻した）

1. **先客の確かめを外す**（`port.go` の `portTakenOnOtherFamily` の 4 行を削除）

```
 internal/infra/netutil/port.go | 4 ----
EXIT=1
--- FAIL: TestListenAvailable_LANSkipsIPv4OnlyOccupant (0.00s)
    port_occupant_test.go:59: port = 35843: IPv4 だけの先客がいるポートを空きと見なした(IPv4 のクライアントは先客へ届く)
```

戻した後の `git status --short`：（出力なし）

2. **`Shutdown` の完了を待つ処理を外す**（`tray.go` の `if quitRequested.Load() { quit() }` を `_ = quitRequested.Load()` に）

```
 cmd/tacpendium/tray.go | 4 +---
EXIT=1
--- FAIL: TestHTTPBinary_SIGTERMExitsNormally (1.68s)
    http_binary_unix_test.go:197: SIGTERM から終了まで 2.447779ms。want 処理中の要求を待って 5s 前後(トレイの無い OS でも Shutdown を待つ)
--- FAIL: TestHTTPBinary_SIGTERMWaitsForInFlightRequest (1.01s)
    http_binary_unix_test.go:224: SIGTERM の後に送り終えた要求へ応答が返らない(処理中の要求が途中で切れた): EOF
--- FAIL: TestRunResident_UnsupportedTrayWaitsForShutdownAfterQuit (0.00s)
    tray_test.go:483: Shutdown の終わりを待たずに返った(err=<nil>)。処理中の要求が途中で切れる
```

戻した後の `git status --short`：（出力なし）

## 6. テスト（段 (ii)）

### 6.1 取り込み前（直し `56884ee` ＋ 完了報告の下書き `17b0f88` の時点。ソースは `56884ee` と同一）

出力はファイルへ全量を落とし、パイプを挟まずに `EXIT=` を取った。

```
make test-go-debug > s2-go.txt 2>&1; echo "go EXIT=$?"
go EXIT=0
grep -cE "^--- FAIL|^FAIL" s2-go.txt   → 0
grep -c "^ok" s2-go.txt                → 73

# シグナル ・ポートのテスト(-count=1 で 3 回)
go test -count=1 -run 'TestRunResident|TestHTTPBinary|TestRunOnce_SIGTERM|TestRunOnceContract|TestRunContract|TestListenForRestart|TestRestarter' ./cmd/tacpendium/
sig run1 EXIT=0 (--- FAIL 0 行) ／ sig run2 EXIT=0 (0 行) ／ sig run3 EXIT=0 (0 行)
go test -count=1 ./internal/infra/netutil/
netutil run1 EXIT=0 ／ netutil run2 EXIT=0 ／ netutil run3 EXIT=0

make check-windows
check-windows EXIT=0
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build ./...
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go vet ./...
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -tags=debug ./...

(cd web && pnpm install --frozen-lockfile)
pnpm install EXIT=0

make test-web
web EXIT=0
 Test Files  285 passed (285)
      Tests  3871 passed (3871)

make e2e
e2e EXIT=0
  504 passed (10.1m)        ✘ の行 0 件(grep -cE "✘" → 0)
```

- 段 (ii) の基準値（§2-7）と比べて Go のパッケージ数は同じ 73。

### 6.2 取り込み後（`bc61840`。ソースはこれが最終）＝**段 (ii) の記録はこちらが正**

```
make test-go-debug
go EXIT=0          --- FAIL/FAIL 0 行 ・ok 73
シグナル ・ポートのテスト(-count=1、同じ -run で 3 回)
sig run1 EXIT=0 (--- FAIL 0 行) ／ sig run2 EXIT=0 (0 行) ／ sig run3 EXIT=0 (0 行)
netutil run1 EXIT=0 ／ netutil run2 EXIT=0 ／ netutil run3 EXIT=0
make check-windows
check-windows EXIT=0
make test-web
web EXIT=0
 Test Files  285 passed (285)
      Tests  3871 passed (3871)
make e2e
e2e EXIT=0
  504 passed (9.8m)        ✘ の行 0 件
go vet ./...
vet EXIT=0
GOOS=windows go vet ./...
win vet EXIT=0
```

- 常設の検査の全数は §10.3（完了報告と索引行を書き終えた後に回したもの）。

## 7. 判断したこと ・推測で進めた点

1. **確かめの置き場＝`ListenAvailable` の中**（推測：名前 `portTakenOnOtherFamily` ・`otherFamilyProbeAddr` ・`isPortTakenErr`・`listenAvailable` は私が置いた＝§9.2）。初回と再起動の周回の両方を 1 か所で覆う。別案＝`listen.go` で呼ぶ（再起動の周回の `listenForRestart` に二重に書くことになるため採らなかった）。
2. **確かめるのは「本番の待ち受けが確かめない側」だけ**。LAN の IPv6 側は本番の bind そのものが確かめになる（IPv4 と IPv6 を 1 本で受ける口の bind は IPv6 の先客で落ちる）。別案＝両ファミリーを毎回確かめる（重複で、確かめの口が 1 つ増えるだけのため採らなかった）。
3. **確かめを閉じられなかったときは、そのポートを飛ばす**（自分の確かめの口が残るなら、本番の待ち受けとぶつかるため）。実際にはまず起きない。
4. **`PortFromEnv` を `internal/config` に足し、3 か所で共有した**（空 ・空白だけ ・数値でない値は上書きでない＝開発者の回答 (a)）。`service/config` の `validPortEnv` は同じ判定を自前で持っていたため、ここへ寄せた（振る舞いは不変）。
5. **`runResident` の待ちは `sync.Once` の性質で作った**（別案＝完了を知らせる channel。`Once` の「1 度目の f が返るまで後の Do は返らない」は `sync` の文書が保証するため、状態を増やさない方を採った）。アプリ内リストアの再起動の quit（timer の goroutine）も、トレイの無い OS では `Shutdown` の完了を待ってから次の周回へ進むようになった（再起動の前に DB を閉じる順序が強くなる側の変化）。

### 7.1 開発者の手動確認（§7.1-4。Windows の配布物）

**【追記】結果は §11.1 ・§11.5。** (b) ・(c) ・(d) は OK。(a) の途中で見逃しが見つかり、つなぐ確かめを足した。**直した後の Windows での再確認もすべて OK**（§11.5）。以下は最初に依頼した内容：

- (a) 別のプロセスで IPv4 だけの待ち受けを作る（例＝`python -m http.server <P> --bind 0.0.0.0`）→ LAN モードで起動し、そのポートを避けて次のポートで開く
- (b) トレイの「終了」・`taskkill /IM tacpendium.exe`（/F なし）で今までどおり終わる
- (c) 既定のポートが空いていれば、今までどおりそのポートで開く。**ローカルモードの `[::1]` の確かめが入ったので、ローカルモード ・LAN モードの両方で見てほしい**（中-1 の「先客がいないのに飛ばす」が起きないことの確認を兼ねる）
- (d) **LAN モードで設定画面からアプリ内リストアを行い、再起動の後も同じポート（同じ URL）で開く**（レビュー 中-2。再起動の周回も確かめを通るため。Windows の手放した直後の確かめは実機でしか見られない）

### 7.2 `WM_ENDSESSION` を扱わないことの影響（Plan で開発者へ示した整理）

ログオフ ・シャットダウンでは `WM_ENDSESSION` の後にプロセスが終わり、穏やかな停止 ・DB を閉じる処理 ・終了のログ行が走らない。実害は「その瞬間に処理中だった要求が失敗しうる」と「次の起動で WAL の取り込みが一瞬走る」の 2 つで、確定済みのデータは失われない（SQLite のトランザクションは確定か未反映のどちらか）。

## 8. 設計伝達レポートへ渡すもの（§7.4）

- §1：先客の確かめ方（§2-3 の表）・停止の流れ（トレイの有無で揃った）・空の環境変数の扱い（`PortFromEnv`）・期待を改めたテストの表（§4.1）。**ローカルモードの `[::1]` の確かめ**（指示書に無かった点。開発者の決定で足した）。
- §4：確かめと待ち受けの間の隙 ・残した OS ごとの差（Windows の誤判定の有無は実機でしか見られない ・`[::1]` の赤はこのコンテナで見ていない）。

## 9. ■ 併せて更新が要るもの

- CHANGE 番号：**消費していない**（CHANGE は設計卓が受理で起票する＝指示書の CHANGE 行）。
- マイグレ連番：**消費していない**。
- 設計書の写し：`DES-002` §3.1 の「トレイの無い OS では、SIGTERM ・Ctrl-C で処理中の要求を待たずに終わる」・§3.3（ポートの決め方に先客の確かめ）・`SUPP-001` の環境変数（空は未設定と同じ）は**設計卓が改める**（本サブは `docs/design/` を変えない）。
- 実施の状態（`progress-log` の索引行 ・設計伝達レポート）は §10.3（Phase D の後に書く）。

## 10. Phase B〜D（レビュー ・取り込み ・記録）

### 10.1 Phase B（レビュー）

- fresh subagent（fork ではない）がレビューし、`docs/progress/m52-10-review.md` を作った。**高 2 ・中 4 ・低 8 ＝ 全 14 件。** レビュアーは `540d340` を展開した写しで直す前の赤（5 本）を自分で再現し、`make test-go-debug` ・`go vet`（Linux ・Windows）・`check-artifact-integrity.sh` を回した。

### 10.2 Phase C（取り込み・自動トリアージ）

採否と理由の全行はレビュー報告書の末尾「取り込み結果（自動トリアージ）」。要約：

- **採用 11**（高-1 ・高-2 ・中-1〜4 ・低-1 ・低-2 ・低-4 ・低-7 ・低-8）／ **不採用 2**（低-5 ・低-6。理由は報告書）／ **対応不要 1**（低-3）。**「高」の不採用は 0 件。**
- 高-1（手動確認）は製造には実施できないため、§7.1 に (a)〜(d) を並べて開発者へ依頼する形で採った（未実施のまま完了とは書かない）。
- コードの取り込みは `bc61840`（中-1 `EACCES` ／ `WSAEACCES` を先客の印から外す ・中-3 ・低-7 ・低-8 の注記）。取り込みでソースが変わったため、段 (ii) を取り込み後に回し直した（§6.2）。破壊確認（§5）のテストと壊した行は取り込みで変わっていない。
- 再レビューは行っていない（往復 0 回 ・上限 2）。**【追記】手動確認の後に 2 回目のレビューを行った（往復 2 回＝上限）。§11.3。**

### 10.3 Phase D（記録）と常設の検査

- `docs/progress/progress-log.md` の末尾へ索引行（`### M52-10: …`）を追記した。
- 設計伝達レポート `docs/handover/design-reports/20261103-m52-10-design-exceptions.md` を作った（`7e90675`）。`docs-map.md` ・`code-facts.md` は再生成していない（`D-979`）。
- 常設の検査（1 本目 `check-artifact-integrity.sh`。リリース系 5 本は除く）を、索引行を足した後に回した：

```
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
```

- 完了報告を書き終えた後に、完了報告を入力に取る検査と `check-md-emphasis.sh`（ファイル引数）を回し直した結果は §10.4。

### 10.4 完了報告を書き終えた後の検査

```
check-progress-log-index.sh EXIT=0
check-completion-report-md-emphasis.sh EXIT=0
check-doc-inventory.sh EXIT=0
check-stop-discipline.sh EXIT=0
bash scripts/check-md-emphasis.sh docs/progress/M52-10-completion-report.md docs/progress/m52-10-review.md
check-md-emphasis.sh (完了報告 ・レビュー) EXIT=0   検出: 0 行
```

- 初回のファイル引数の検査で、本報告 §2-3 の自分の行（強調の閉じが隣の強調の開きと続いていた）を 1 行検出し、直してから回し直した。
- 停止規律：未解消のまま停止した項目は無い（この時点で往復 0 回。**【追記】2 回目の後も、取り込まない指摘は無い＝§11.3**。手動確認は開発者の手番の依頼であり、停止の記録ではない）。§J の原稿は無い。

---

## 11. 手動確認の結果と、つなぐ確かめの追加（2026-11-03・追記）

### 11.1 開発者の手動確認（Windows の配布物 `make build-windows`）

| 項目 | 結果 | 見えたこと |
|---|---|---|
| (a) LAN ・IPv4 だけの先客 | **47319 へ移った**（`::  47319  tacpendium-windows-amd64`）。ただし下の 2 点で見逃しが見つかった | 先客は PowerShell の `TcpListener`（`[IPAddress]::Any`）。同時に VS Code（PID 8212）が `127.0.0.1:47319` を握っていたのに、Tacpendium は 47319 で開いた |
| (b) 終了 | OK | トレイの「終了」・`taskkill /IM`（/F なし） |
| (c) 既定のポート | OK | ローカル ・LAN とも 47318 で開いた |
| (d) LAN ・アプリ内リストア | OK | 再起動の後も同じポート |
| (e) `[::1]` の先客 | **NG → 原因の切り分けへ** | `[::1]:47318`（非排他）の先客がいるのに Tacpendium は `::  47318` で開き、ブラウザ（`localhost`→`::1`）は先客へ届いて無限ロード。★このときの起動は LAN モードだった（`config.toml` が (a) のまま）＝ローカルモードの (e) はまだ試せていない |

- **分かったこと（Windows）**：ワイルドカードの bind（本番の待ち受け ・確かめの `0.0.0.0`）は、**特定のアドレスだけを握る先客**を越えて通る。**排他（`SO_EXCLUSIVEADDRUSE`。.NET の `TcpListener` の Windows での既定）の先客**には、確かめの bind が「アクセス拒否」になり、中-1 で数えないことにしたため見逃す。どちらも、より特定的な先客へブラウザが届く。
- **(a) の読み直し**：(a) の先客は排他の `TcpListener` だった。排他の先客には本番の bind そのものが落ちうるため、47319 へ移ったのが本サブの確かめの効果かは見分けられない（元の観測〔`M53-06` §4-9〕の先客は Python の `http.server`＝非排他）。⇒ 直した後の再確認では、非排他（`$l.ExclusiveAddressUse = $false`）の先客で (a) をやり直す。

### 11.2 開発者の選択と、足したもの

- 開発者の選択（2026-11-03・逐語）：「A: つないで確かめる (推奨)」／ (e) の再確認は「後でまとめて (推奨)」。
- `portAnswersOnLoopback`（`internal/infra/netutil/port_probe.go`）：`127.0.0.1:P` と `[::1]:P` へ並行に、上限 `loopbackDialTimeout`（200ms）でつなぐ。どちらかがつながれば先客ありとして次のポートへ移る。拒否 ・上限切れ ・IPv6 が無いときは空き（除外範囲で既定のポートを飛ばさない＝中-1 と整合）。確かめの接続はすぐ閉じる（**先客には空の接続が 1 本届く**）。
- **起動の遅れ**：Windows で拒否の応答が遅いなら、空いているポートでも 1 ポートあたり最大 200ms（普段は既定のポート 1 つ）。直前の二重起動の判別（上限 700ms）と合わせて最大約 0.9 秒、20 本探すと最大約 4 秒。**★Windows での実際の拒否の速さは未計測**（再低-4）。
- `port_probe.go` に「2 つの確かめが拾う先客」の表を置いた（再低-3）。**残る形**＝LAN モードで loopback 以外の特定のアドレス（192.168.x.x 等）だけを握る先客（Windows）・確かめと待ち受けの間の隙（2 つの確かめのどちらにもある）。

**テストの記録（赤 → 緑）**

| コミット | 内容 | 結果 |
|---|---|---|
| `ec109f5` | 継ぎ目（`portDeps`）だけ。振る舞いは不変 | `go test ./internal/infra/netutil/` ok |
| `9544800` | `TestListenAvailable_SkipsPortThatAnswersOnLoopback`（127.0.0.1 だけの先客 ・bind の確かめを `neverTaken`、本番を `alwaysListen` に差し替えて Windows を真似る） | **EXIT=1**：`port_occupant_test.go:219: port = 42109: 127.0.0.1 でつながる先客がいるポートを選んだ(ブラウザが先客へ届く)`（0.0.0.0 ・127.0.0.1 の両方） |
| `07805a7` | `portAnswersOnLoopback` を足した ＋ `TestPortAnswersOnLoopback` | 緑 |
| `ce3ee9c` | 再レビューの取り込み（§11.3） | 緑。`TestListenAvailable_LANSkipsIPv6LoopbackOccupantByDial` は IPv6 が無く skip |

**破壊確認（1 か所ずつ ・戻した後に `git status --short` で対象ファイルが HEAD と一致）**

- `07805a7` の後：つなぐ確かめの呼び出しを外す → `TestListenAvailable_SkipsPortThatAnswersOnLoopback/0.0.0.0` ・`/127.0.0.1` が FAIL（EXIT=1）。
- `ce3ee9c` の後：bind の確かめを外す → `TestListenAvailable_LANSkipsIPv4OnlyOccupant` が FAIL（EXIT=1）／ つなぐ確かめを外す → `TestListenAvailable_SkipsPortThatAnswersOnLoopback` が FAIL（EXIT=1）。⇒ 2 つの確かめのそれぞれに、それを見張るテストがある（再中-1 の解消）。

### 11.3 2 回目のレビュー（再レビュー）

- fresh subagent。**高 1 ・中 2 ・低 4 ＝ 全 7 件。すべて採用（「高」の不採用 0 件）。** 往復は上限の 2 回に達した。取り込まない指摘は無いため、§J の原稿は無い。採否と理由の全行はレビュー報告書の「再レビューの取り込み結果（自動トリアージ・2 回目）」。

### 11.4 最終の段 (ii)（`ce3ee9c` 以降。ソースはこれが最終）

HEAD `a57de4f`（ソースは `ce3ee9c` と同一）・`git status --short` は空の状態で回した。走行の途中でソースを変えていない（`07805a7` の時点から始めた前の回は、途中で `ce3ee9c` を積んだため記録に使わない＝E2E 504 passed ではあった）。

```
make test-go-debug
go EXIT=0          --- FAIL/FAIL 0 行 ・ok 73
シグナル ・ポートのテスト(-count=1、同じ -run で 3 回)
sig run1 EXIT=0 (--- FAIL 0 行) ／ sig run2 EXIT=0 (0 行) ／ sig run3 EXIT=0 (0 行)
netutil run1 EXIT=0 ／ netutil run2 EXIT=0 ／ netutil run3 EXIT=0
make check-windows
check-windows EXIT=0
go vet ./...
vet EXIT=0
GOOS=windows go vet ./...
win vet EXIT=0
make test-web
web EXIT=0
 Test Files  285 passed (285)
      Tests  3871 passed (3871)
make e2e
e2e EXIT=0
  504 passed (10.9m)        ✘ の行 0 件
```

**★段 (ii) の記録はこちらが正**（§6.2 は `bc61840` の時点のもの）。

**最終の変更統計**（§3 は取り込み前の時点のもの。新規のファイルは `+` だけ。`progress-log.md` の差分は本サブの索引行だけ＝同日中に自分の行へ手動確認の結果を追記した）：

```
$ git diff --stat 647f36c
 cmd/tacpendium/http_binary_unix_test.go            |  44 ++-
 cmd/tacpendium/http_entry.go                       |   2 +
 cmd/tacpendium/listen.go                           |   6 +-
 cmd/tacpendium/runonce_contract_test.go            |  58 ++-
 cmd/tacpendium/serve.go                            |   1 +
 cmd/tacpendium/tray.go                             |  20 +-
 cmd/tacpendium/tray_test.go                        |  80 +++++
 .../20261103-m52-10-design-exceptions.md           | 152 ++++++++
 docs/progress/M52-10-completion-report.md          | 397 +++++++++++++++++++++
 docs/progress/m52-10-review.md                     | 264 ++++++++++++++
 docs/progress/progress-log.md                      |   5 +
 internal/config/config.go                          |  31 +-
 internal/config/config_test.go                     |  34 ++
 internal/infra/netutil/port.go                     |  43 ++-
 internal/infra/netutil/port_occupant_test.go       | 274 ++++++++++++++
 internal/infra/netutil/port_probe.go               | 145 ++++++++
 internal/infra/netutil/port_probe_other.go         |  10 +
 internal/infra/netutil/port_probe_windows.go       |  20 ++
 internal/service/config/service.go                 |  10 +-
 19 files changed, 1553 insertions(+), 43 deletions(-)
```

### 11.5 直した後に開発者へ依頼する Windows の再確認

**結果（2026-11-03・`a57de4f` を `make build-windows` で組んだ配布物）＝すべて OK**＝VS Code（PID 8212）が `127.0.0.1:47319` を握ったままの状態で行った。

| 項目 | 結果 | 見えたこと |
|---|---|---|
| (f) LAN ・非排他の `[::1]` | **OK** | `::  47320  tacpendium-windows-amd64`。画面が出た（無限ロードにならない）。前回 NG だった形 |
| (i) VS Code の `127.0.0.1:47319` を避ける | **OK** | (e) ・(f) とも 47319 を飛ばして 47320 |
| (e) ローカル ・非排他の `[::1]` | **OK** | `127.0.0.1  47320  tacpendium-windows-amd64`。画面が出た。★ローカルモードの `[::1]` の確かめが動くのを見たのはこれが初めて（開発用のコンテナに IPv6 が無いため） |
| (g-local) ローカル ・排他の `[::1]` | **OK** | `127.0.0.1  47320`。画面が出た。★bind の確かめは排他の先客を数えない（`WSAEACCES`）ため、**つなぐ確かめが拾った**形。（1 度目は (e) の先客が残ったまま排他の先客を作ろうとして `Start` が失敗した＝手順の取り違え。PowerShell の窓を開き直してやり直した） |
| (a') LAN ・非排他の IPv4（元の不具合の形） | **OK** | `::  47320`。画面が出た。★元の観測（`M53-06` §4-9 の Python `http.server`）と同じ非排他の先客で避けたのは初めて（前回の (a) は排他の先客で、本番の bind そのものが落ちた可能性があった） |
| (g-lan) LAN ・排他の `[::1]` | **OK** | `::  47320`。画面が出た |
| (h) 先客なしの起動 | **0.43 秒** | ローカルモード ・47318 で開くまで（`Start-Process` から 127.0.0.1:47318 へつながるまで）。前の版との比較は無い。目に見える遅れは無い |

- 47318 に並ぶ `pwsh` の行は、つなぐ確かめが先客へつないだ跡（先客には空の接続が届く＝§11.2 の想定どおり）。

以下は依頼した項目：

- (a') LAN モード ・**非排他**の IPv4 の先客（`$l.ExclusiveAddressUse = $false`）→ 47319 へ移る
- (e) **ローカルモード**（`config.toml` の `mode = "local"` を確かめてから）・非排他の `[::1]` の先客 → 47319 へ移り、画面が出る
- (f) LAN モード ・`[::1]` だけの先客（今回 NG だった形）→ 47319 へ移り、画面が出る
- (g) 排他の先客（`TcpListener` の既定のまま）でも、ローカル ・LAN とも先客を避ける
- (h) 先客なしでの起動の体感（今までより目に見えて遅くなっていないか。再低-4）

### 11.6 最後の常設の検査（完了報告 ・設計伝達レポート ・索引行を書き終えた後）

常設の検査 21 本（1 本目 `check-artifact-integrity.sh`。リリース系 5 本は除く）はすべて EXIT=0（`check-progress-log-index.sh` ・`check-completion-report-md-emphasis.sh` ・`check-doc-inventory.sh` ・`check-stop-discipline.sh` を含む）。`check-md-emphasis.sh` のファイル引数（完了報告 ・レビュー報告書 ・設計伝達レポート）は検出 0 行。`progress-log.md` の基点からの差分は追加だけ（5 行・削除 0）。
