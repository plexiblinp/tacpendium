# 設計伝達レポート（例外レポート） — `M52-10`（波の後の是正 3：待ち受けと停止の振る舞いを直す）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-11-03。`/ipf M52-10` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M52-10-listen-and-shutdown-fixes.md` v1.0.0 |
| 実装コミット | ブランチ `claude/hopeful-planck-qpvst3`（push 済み）。着手基点 `647f36c`。テスト先行 `540d340`（直す前に赤）→ 直し `56884ee` → レビュー取り込み `bc61840` ／ 文書 `17b0f88` ・`c32fceb` ・`bad09d3` ほか |
| 関連 | 完了報告 `docs/progress/M52-10-completion-report.md` ／ レビュー `docs/progress/m52-10-review.md` |
| レビュー集計 | **2 巡**。1 巡目＝高 2 / 中 4 / 低 8 ＝ 全 14 件。採用 11（高-1 は開発者の手番の依頼として採用）/ 不採用 2（低-5 ・低-6）/ 対応不要 1（低-3）。「高」の不採用 0 件。**2 巡目**（手動確認の後の追加の直しに対して）＝高 1 / 中 2 / 低 4 ＝ 全 7 件。すべて採用。「高」の不採用 0 件。前巡既出の再掲 0 件。**再レビューの往復 2 回（上限 2）** |
| CHANGE / マイグレ / 依存 | CHANGE の自採番 0 ／ マイグレ 0 本 ／ 依存の追加 0（Winsock のエラー番号は `syscall.Errno` の定数で持ち、`golang.org/x/sys/windows` を直に import していない）／ `docs/design/` ・`docs/handover/followup-backlog.md` ・`web/` ・`http_chain.go` ・`go.mod` の差分 0 |
| Plan の承認（§9.4） | 2026-11-03。§9.4-1＝(a) 空は未設定と同じ ／ §9.4-2＝(a) `WM_ENDSESSION` は扱わない（影響の説明を受けた後に）／ **指示書に無い点＝ローカルモードの `[::1]` の先客も確かめる（「広げる」）** |
| 手動確認（§7.1-4） | **通過（2026-11-03・開発者が Windows の配布物 `make build-windows`〔`a57de4f`〕で実施）**。最初の確認で (b) 終了 ・(c) 既定のポート ・(d) LAN のアプリ内リストアは OK。(a) ・(e) の途中で、**bind の確かめが特定のアドレスだけ ・排他で握る先客を見逃す**と分かり、開発者の選択（案 A）で**つなぐ確かめ**を足した（§1-1）。直した後の再確認＝(a') LAN ・非排他の IPv4 ／ (e) ローカル ・非排他の `[::1]` ／ (f) LAN ・非排他の `[::1]` ／ (g) 排他の `[::1]`（ローカル ・LAN）／ (i) VS Code が握る `127.0.0.1:47319` はすべて先客を避けて画面が出た。(h) 先客なしの起動 0.43 秒（完了報告 §11.5） |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 1 件（確かめるファミリーを「本番の待ち受けが確かめない側」だけにした。指示書 §4.1 の字面は「両方で確かめる」）。
- **最重要は §1-1（ポートの決め方に先客の 2 つの確かめ〔bind ・つなぐ〕が入った。ローカルモードの `[::1]` を含む＝`DES-002` §3.3 の改訂）と §4-1（Windows の手動確認がまだ無い ・`[::1]` の赤 → 緑は誰も観測していない）。**

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### 1-1 ポートの決め方——本番の待ち受けが確かめない側のファミリーの先客を避ける

- **何をするか**：`netutil.ListenAvailable` は各ポートで、本番の待ち受け（`net.Listen("tcp", host:port)`）の前に、**本番が確かめない側のアドレスファミリーを試しに開いてすぐ閉じる**。「アドレス使用中」で開けなければ、そのポートは空きでないとして次のポートへ移る（既定のポートが埋まっているときの今のフォールバックと同じ流れ。`internal/infra/netutil/port.go:40-43`、`port_probe.go`）。

| モード | 本番の待ち受け（Go が選ぶ口） | 先に確かめるもの | 理由 |
|---|---|---|---|
| LAN（`0.0.0.0`） | IPv4 と IPv6 を 1 本で受ける口（AF_INET6 ・`IPV6_V6ONLY=0`。`$GOROOT/src/net/ipsock_posix.go` の `favoriteAddrFamily`） | `tcp4 0.0.0.0:P` | Windows は IPv4 と IPv6 の待ち受けが別々に取れ、IPv4 だけの先客がいても本番の bind が通る（`M53-06` §4-9 の観測）。IPv6 側は本番の bind そのものが確かめになる |
| ローカル（`127.0.0.1`） | IPv4 の口だけ（AF_INET） | `tcp6 [::1]:P` | ブラウザは `http://localhost:<port>/` を開く（`DES-002` §3.1 (f)）。localhost が ::1 を先に試すと、`[::1]` だけで握る先客へ届く。**★開発者の決定で足した（指示書に無かった点）** |

- **「使われている」と見なすエラー**：Unix `EADDRINUSE` ／ Windows `WSAEADDRINUSE`（10048）**だけ**。それ以外（IPv6 が無い ・アクセス拒否 ・除外されたポートの範囲）は空きと見なす（`port_probe_other.go` ・`port_probe_windows.go`）。**★初版は `EACCES` ／ `WSAEACCES` も含めたが、レビュー 中-1 で外した**——Windows の除外されたポートの範囲はファミリーごとに別の表で、確かめる側だけが除外されていると、先客がいないのに既定のポートを飛ばす（利用者の URL が変わる）。
- **確かめの口は確かめた直後に閉じる**（本番の bind の前）。閉じ損ねたらそのポートを飛ばす（自分の口と本番がぶつかるため）。
- **経路**：初回の起動（`listen.go:36`）と再起動の周回（`restart.go:139` の `listenForRestart` → `ListenAvailable(host, port, 1)`）の両方がこの関数を通る。⇒ 再起動の周回で、手放した直後のポートの確かめる側を先客に取られていたら、`restartPortWait`（5 秒）待ってから通常の探索へ落ちる。
- **変えていないもの**：本番の待ち受けの形（LAN は IPv6 を含む 1 本の口。`D-1228`）・探索の本数（`DefaultPortScanRange`＝20）・フォールバックのログ。
- テスト：`internal/infra/netutil/port_occupant_test.go`（`TestListenAvailable_LANSkipsIPv4OnlyOccupant` は本番の待ち受けを偽物に差し替えて Windows を真似る ・`TestListenAvailable_LocalSkipsIPv6LoopbackOccupant` は IPv6 の無い環境で skip ・`TestIsPortTakenErr` ほか）。
- ⇒ **`DES-002` §3.3「起動時に当該ポートが使用中の場合は、次の空きポートを自動的に探索する」に、「使用中」の判定（上の表 ・アドレス使用中だけ ・再起動の周回も同じ）を明文化してほしい。** `DES-002` §3.1 の as-built の「待ち受けは起動時に確保した `net.Listener`…（`ListenAvailable` ・`listenForRestart` が作る）」の行にも 1 行添えると後任が辿れる。

- **【追記・手動確認の後】2 つ目の確かめ＝つなぐ確かめ**（`portAnswersOnLoopback`。`07805a7` ・`ce3ee9c`）：bind の確かめの後、`127.0.0.1:P` と `[::1]:P` へ並行に上限 200ms でつなぎ、どちらかがつながれば先客ありとして次へ移る。拒否 ・上限切れ ・IPv6 が無いときは空き。
  - **なぜ**：開発者の Windows の手動確認で、ワイルドカードの bind が**特定のアドレスだけ（`127.0.0.1` だけ＝VS Code のポート転送 ／ `[::1]` だけ）を握る先客**を越えて通り、**排他（`SO_EXCLUSIVEADDRUSE`。.NET の `TcpListener` の既定）の先客**には確かめが「アクセス拒否」になって見逃すと分かった（LAN モード ・`[::1]:47318` の先客で、Tacpendium は `::  47318` で開き、ブラウザは先客へ届いて無限ロード）。開発者の選択＝案 A（つないで確かめる）。
  - **2 つの確かめが拾う形**は `port_probe.go` の表（各々を外すと対応するテストが赤＝完了報告 §11.2）。
  - **代償**：Windows で拒否の応答が遅いなら、空いているポートでも 1 ポートあたり最大 200ms 起動が遅れる（未計測）。確かめのたびに先客へ空の接続が 1 本届く。
  - ⇒ **`DES-002` §3.3 の明文化には、つなぐ確かめ（対象 ・上限 ・空きと見なす条件）も含めてほしい。**

### 1-2 停止——トレイの有無にかかわらず、処理中の要求を待ってから終わる

- `runResident`（`cmd/tacpendium/tray.go`）は、quit が 1 度でも呼ばれていたら、`<-done` の後に `quit()` を呼び直す。`sync.Once` は 1 度目の `f` が返るまで後の `Do` を返さないため、**`srv.Shutdown` の完了（処理中の要求の終わり、または `shutdownTimeout`＝5 秒）まで待ってから返る。**
- 着手前：トレイの無い OS（Linux ・macOS）では `echoServer.Start` が止め始めの合図を見た時点で返り、`runResident` も返った → `runOnce` の defer が DB を閉じ、プロセスが終わる（処理中の要求は途中で切れた。実測 2〜4 ms で終了）。
- 着手後：SIGTERM ・Ctrl-C ・アプリ内リストアの再起動（timer の goroutine から quit）のどれでも、トレイの無い OS でも `Shutdown` の完了を待つ。**トレイの在る Windows の流れは変わらない**（quit はメッセージループの中で同期に終わっており、呼び直しはすぐ返る）。サーバがエラーで落ちたときは quit が呼ばれていないので、待たずに返る（着手前と同じ）。
- テスト：`TestRunResident_UnsupportedTrayWaitsForShutdownAfterQuit` ・`TestHTTPBinary_SIGTERMWaitsForInFlightRequest`（新規）・`TestHTTPBinary_SIGTERMExitsNormally`（期待を改めた＝§3-1 の表）。
- ⇒ **`DES-002` §3.1 の as-built「★トレイの無い OS（Linux ・macOS）では、SIGTERM ・Ctrl-C で処理中の要求を待たずに終わる…⇒ 非対称は followup `sigterm-on-non-tray-os-does-not-drain-in-flight-requests`」を、「トレイの有無にかかわらず、停止は処理中の要求を最大 5 秒待つ」へ改めてほしい**（同節 (f) の表の「止め方」の列も同じ）。

### 1-3 `TACPENDIUM_PORT` が「上書きしている」の判定を 1 つにした

- `config.PortFromEnv() (int, bool)`（`internal/config/config.go`）を足し、**前後の空白を除いて空でなく、整数として読めるときだけ**「上書き」とした。`config.Load`（`applyEnvOverrides`）・起動時のフォールバック先の記録（`cmd/tacpendium/listen.go`）・設定の保存（`internal/service/config` の `validPortEnv`）の 3 か所が同じ判定を使う。
- 着手前は、起動時の記録だけが `os.LookupEnv` の ok を見ており、**空の値が設定されているだけで「一時上書き中」と見なして、移った先を `config.toml` へ記録しなかった**（ポートは設定ファイルの値で決まるのに）。
- 着手後：**未設定 ・空 ・空白だけ ・数値でない値は、どれも上書きではない**（移った先を記録する）。**値が設定ファイルと同じ数値でも、整数として読めれば「上書き中」**（記録しない。着手前と同じ）。
- テスト：`config.TestPortFromEnv`（未設定は `os.Unsetenv`＝`E-859`）・`TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/empty_env`（期待を改めた）。
- ⇒ **`SUPP-001` の環境変数の節（4 つの環境変数の列挙の所）に、「`TACPENDIUM_PORT` は空 ・空白だけ ・数値でない値なら未設定と同じ（設定ファイルのポートを使い、フォールバック先を記録する）」を明文化してほしい。**

## §2 契約・設計に反する独自判断

### 2-1 確かめるのは「本番の待ち受けが確かめない側」だけ（指示書 §4.1 の字面は「IPv4 と IPv6 の両方で確かめる」）

- **何に反したか**：指示書 §4.1「ポートを決める前に、IPv4 と IPv6 の両方で先客を確かめる」・§1.2-1。
- **なぜ**：本番の待ち受けそのものが一方のファミリーの確かめになる（LAN の IPv6 側は、IPv4 と IPv6 を 1 本で受ける口の bind が IPv6 の先客で落ちる。ローカルの IPv4 側は `127.0.0.1` の bind が落ちる）。両方を試しに開くと、同じ確かめが重なり、開いて閉じる口が 1 つ増えるだけである。
- **実装**：`internal/infra/netutil/port_probe.go` の `otherFamilyProbeAddr`。結果として「両方のファミリーで先客がいれば次へ移る」は満たしている（完了報告 §7-2。レビューも ○ で準拠と判断）。
- ⇒ 受理なら、§1-1 の明文化の中に「本番の bind と確かめの 2 つで両ファミリーを覆う」と書けば足りる。却下なら、両ファミリーを毎回試しに開く形へ差し戻し。

## §3 製造の判断

### 3-1 開発者へ確認して確定した点

| 点 | 回答 | 実装への反映 |
|---|---|---|
| §9.4-1 空の `TACPENDIUM_PORT` | (a) 未設定と同じ（空白だけ ・数値でない値も含める案） | §1-3 |
| §9.4-2 `WM_ENDSESSION` | (a) 扱わない（影響の説明＝「処理中の 1 要求が失敗しうる」「次の起動で WAL の取り込みが一瞬走る」の 2 つで、確定済みのデータは失われない、を受けた後に） | なし（followup `tray-endsession-messages` のまま） |
| 指示書に無い点：ローカルモードの `[::1]` | 広げる | §1-1 の表の 2 行目 |

**期待を改めたテスト**（どれも直す前の版 `540d340` で赤を見た。出力は完了報告 §4.1）：

| テスト | 前の期待 | 後の期待 |
|---|---|---|
| `TestHTTPBinary_SIGTERMExitsNormally` | SIGTERM から 2 秒以内に終わる（処理中の要求を待たない） | 本文を送り切らない要求を最大 5 秒待ってから正常に終わる（4 秒以上かかる） |
| `TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/empty_env` | 空でも「上書き中」と見なし、`config.toml` を書き換えない | 移った先を `config.toml` へ記録する |

`M52-09` の外形 ・並び順のテストのうち、上の empty env 以外は書き換えていない（`OccupiedPortFallsBack` は注記だけ）。

### 3-2 推測で進めた点（指示書 §9.2）

- 関数 ・テストの名前（`listenAvailable` ・`otherFamilyProbeAddr` ・`portTakenOnOtherFamily` ・`isPortTakenErr` ・`PortFromEnv` ほか）。
- `runResident` の待ちを、完了を知らせる channel ではなく `sync.Once` の性質で作った（状態を増やさないため）。
- `service/config` の `validPortEnv` も `PortFromEnv` へ寄せた（振る舞いは不変。判定を 1 か所にするため）。

## §4 設計担当が未把握の残課題・申し送り

### 4-1 `[::1]` の自動テストは CI で走ったか未確認（★Windows の手動確認は通過）

- **Windows の手動確認は通過した**（冒頭の表 ・完了報告 §11.5）。ローカルモードの `[::1]` の確かめが動くのは、Windows の実機 (e) で初めて観測された。
- `TestListenAvailable_LANSkipsIPv6LoopbackOccupantByDial`（手動確認で実際に起きた形）も IPv6 が無く skip した。
- このコンテナには IPv6 が無く、`TestListenAvailable_LocalSkipsIPv6LoopbackOccupant` は skip した。**直す前の赤も直した後の緑も誰も見ていない。** IPv6 の loopback のある環境（CI の ubuntu を想定）で走るはずだが、走ったかは未確認である。⇒ 受理の手番で CI のログ（`-v` の出力に `SKIP` が無いこと）を見てほしい。

### 4-2 確かめと本番の待ち受けの間の隙（指示書 §4.1 ・§9.3-2）

- 確かめの口を閉じてから本番の bind までの間（マイクロ秒の桁）に、別のプロセスが確かめた側を取ると、着手前と同じ失敗の出方になる（本アプリは片方だけで待ち受け、もう片方のクライアントは先客へ届く。エラーにはならない）。塞ぐには待ち受けの形（LAN の 1 本の口）を変える必要があり、`D-1228` の決定に関わるため直していない。
- followup の原稿：スラッグ `port-probe-to-listen-race` ／ 何が起きるか＝上記 ／ 根拠＝`internal/infra/netutil/port.go:40-48` ／ 割付の候補＝未割付（実害の報告があったとき。待ち受けの形を変える判断とセット）／ **新規登録**。

### 4-3 残した OS ごとの差

- **【改訂】先客が `SO_EXCLUSIVEADDRUSE` で握る場合（Windows）**：bind の確かめは `WSAEACCES` を数えないため見つけないが、その先客が loopback で受け付けるなら**つなぐ確かめが拾う**（§1-1 の追記）。loopback で受け付けない排他の先客は見逃す。
- **LAN モードで loopback 以外の特定のアドレス（192.168.x.x 等）だけを握る先客（Windows）は、2 つの確かめのどちらでも見つからない**（LAN の他端末はその先客へ届く）。followup の原稿：スラッグ `port-probe-misses-lan-ip-only-occupant` ／ 何が起きるか＝上記 ／ 根拠＝`internal/infra/netutil/port_probe.go` の表 ／ 割付の候補＝未割付（実害の報告があったとき。LAN の IP へもつなぐかは起動の遅れとの兼ね合い）／ **新規登録**。
- **起動の遅れ（つなぐ確かめ）**：Windows の実測で、先客なしの起動（`Start-Process` から 47318 へつながるまで）は **0.43 秒**（完了報告 §11.5 (h)。前の版との比較は無い）。ポートを 20 本探す最悪の場合の遅れ（最大約 4 秒の見積もり）は計測していない。
- **Windows 側の根拠は `M53-06` §4-9 の観測だけ**（レビュー 低-6・不採用）：Microsoft の文書（"Using SO_REUSEADDR and SO_EXCLUSIVEADDRUSE"、二重スタックの bind の規則）は本セッションで取得していない。CHANGE を起票するときに引くなら、設計卓側で確かめてほしい。
- **Windows で手放した直後のポートの確かめ**（再起動の周回）：Linux は Go が待ち受けの口に `SO_REUSEADDR` を付けるため TIME_WAIT で誤判定しない。Windows は確かめが本番の 1 本の口の bind と同じ IPv4 側の bind なので、新しい種類の誤判定は増えないと見込んだが、実機の確認は手動確認 (d) に頼る。

### 4-4 閉じてよい followup（受理の手番で）

- `port-fallback-misses-ipv4-only-occupant`（§1-1。手動確認 (a') で通過）
- `sigterm-on-non-tray-os-does-not-drain-in-flight-requests`（§1-2）
- `empty-env-port-counts-as-override`（§1-3）
- `tray-wm-close-graceful`（`cmd/tacpendium/tray.go` の `runResident` の `WM_QUIT` の出どころのコメントに `WM_CLOSE`〔`taskkill /IM`、/F なし〕の経路を足した）
- `tray-endsession-messages` は**閉じない**（§9.4-2 (a)。状態の注記に「M52-10 の Plan で開発者が (a) 扱わないを選んだ（2026-11-03）」を足すとよい）。

### 4-5 レビューの不採用 2 件（低）

- 低-5（確かめで飛ばしたときのログ）：`listen.go` の既存の WARN「configured port is in use; using fallback port」で分かり、探索が尽きたときは確かめのエラーが返るため、`netutil` にログを足さなかった。
- 低-6（Windows の一次情報）：§4-3 の 2 点目。

## §5 参考（触れていない＝不変の証跡）

- `git diff 647f36c -- docs/design/ docs/handover/followup-backlog.md web/ migrations/ go.mod cmd/tacpendium/http_chain.go` は空。
- `git diff 647f36c -- cmd/tacpendium/middleware_order_test.go` は空（並び順のテスト 5 本は書き換えずに緑）。
- 本番の待ち受けの呼び出し `net.Listen("tcp", host:port)` は不変（`internal/infra/netutil/port.go:44`）。
- `determineBindHost` ・`shutdownTimeout` ・`GracefulTimeout` ・`signal.go` は不変。
- 段 (ii) の全数（Go ・debug タグ ・Vitest ・E2E ・`make check-windows`）は完了報告 §6 ・§10.2。

## §6 CHANGE 起票のたたき台

- [ ] `DES-002` §3.3：ポートの「使用中」の判定（§1-1 の表 ・アドレス使用中だけ ・**つなぐ確かめ〔127.0.0.1 ・[::1] ・200ms ・つながらなければ空き〕** ・再起動の周回も同じ ・確かめと bind の隙 ・残る形）
- [ ] `DES-002` §3.1 as-built：トレイの無い OS の非対称の記述を「処理中の要求を最大 5 秒待つ」へ（(f) の表も）
- [ ] `SUPP-001` の環境変数の節：`TACPENDIUM_PORT` の空 ・空白 ・数値でない値の扱い
- [ ] §2-1 の裁定（受理なら §3.3 の明文化に含める）

番号は起票時に registry で採番する。マイグレは作っていない。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **OS ごとに違う振る舞いを Linux の CI で赤にするときは、「OS の判断を下す関数」と「その判断に従う探索」を分け、後者に本番の呼び出しの偽物を差し込む。** 本サブでは、Windows の「IPv4 の先客がいても bind が通る」を「どのポートでも成功する待ち受け」で真似て、探索の振る舞いを Linux で赤 → 緑にできた。確かめそのものは本物のソケットで見る。
- **「エラーなら使えない」で分類すると、ファミリーや環境ごとの理由（IPv6 が無い ・除外範囲）で誤って既定値を外す。** 「使用中」を表すエラーだけを数え、それ以外は着手前と同じ側に倒す（レビュー 中-1）。
