# M52-10 レビュー報告書

| 項目 | 内容 |
|---|---|
| 対象指示書 | `docs/instructions/M52-10-listen-and-shutdown-fixes.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M52-10-review-checklist.md` v1.0.0 |
| ブランチ ・基点 | `claude/hopeful-planck-qpvst3` ／ 着手基点 `647f36c` ／ 対象コミット `540d340`（テスト先行）・`56884ee`（直し）・`17b0f88`（完了報告の下書き）・`c32fceb`（完了報告 §6 の記入。レビュー中に作業ツリーの変更がコミットされた） |
| レビュー日 | 2026-11-03 |

## 総評

3 件（片方のファミリーだけの先客 ・SIGTERM で処理中を待つ ・空の `TACPENDIUM_PORT`）は、どれも指示書と Plan での開発者の決定（§9.4-1=(a) ／ §9.4-2=(a) ／ ローカルモードの `[::1]` にも「広げる」）どおりに直っている。直す前の版で赤になることは、本レビューでも `540d340` を scratchpad へ展開して再現した。
IPv6 で待ち受ける形と、Windows（トレイあり）の停止の流れは変わっていない。確かめのために開いた口は、どの経路でも本番の待ち受けより前に閉じている。`M52-09` の外形 ・並び順のテストのうち書き換えたのは表に載せた 1 か所だけである。
完了の妨げになるのは 2 点。開発者の手動確認（§7.1-4）がまだ無いことと、段 (ii) の常設の検査の出力が無いことである。どちらも完了報告に「これから行う」と正直に書かれており、コードの欠陥ではない。
コード上で気になる点は、Windows で確かめる側のファミリーが `WSAEACCES` を返したときに「先客」と見なす判断（撤退条件 1 と同じ形の誤判定になりうる）と、再起動の周回を Windows で確かめていないことの 2 つである。どちらもこのコンテナでは確かめられないため、中として残す。

## 設計準拠性レビュー結果

### §1 3 件の直し

| 項目 | 評価 | 所見 |
|---|---|---|
| §3.3-1〜6 の実査が報告にあるか | ○ | 完了報告 §2 に 1〜7 がすべてある（行番号つき）。待ち受けの経路は 2 本で、本番の `net.Listen` は他に無い。これは本レビューでも `grep` で確かめた。OS ごとの違いの一次情報は、Go の側は `$GOROOT/src/net/ipsock_posix.go` の `favoriteAddrFamily` を引いている。**Windows の側は `M53-06` §4-9 の観測だけで、OS の文書（Winsock の `bind` の規則 ・`SO_EXCLUSIVEADDRUSE`）を引いていない**（低-6）。§2-6 の件数は 1 つずれている（低-1） |
| IPv4 の先客＝両ファミリーを確かめ、使われていれば次のポートへ | ○ | `internal/infra/netutil/port.go:40-43` で、各ポートについて `portTakenOnOtherFamily` を本番の待ち受けより前に呼ぶ。確かめるのは「本番の待ち受けが確かめない側」だけである（LAN＝`tcp4 0.0.0.0` ／ ローカル＝`tcp6 [::1]`）。指示書 §4.1 の「両方で確かめる」とは字面が違う。ただし LAN の IPv6 側は、本番の二重スタックの bind そのものが確かめになる。完了報告 §7-2 に別案と選んだ理由があるため、準拠と判断した。Windows で `WSAEACCES` を先客と見なす点は中-1 |
| 確かめの口が本番の前に閉じるか | ◎ | `port_probe.go:55-61`。開けたら直ちに `Close` し、閉じられなかったときはそのポートを飛ばす（§7-3）。開けなかったときは口が残らない。閉じ忘れを見る `TestListenAvailable_LANProbeIsClosedBeforeListening` ・`TestPortTakenOnOtherFamily_IPv4Occupant` がある |
| 再起動の周回の扱い（§3.3-2） | ○ | `listenForRestart`（`restart.go:136`）は `ListenAvailable(host, port, 1)` を通るため、同じ確かめを受ける。確かめが「先客あり」を返し続けると、`restartPortWait`（5 秒）待ってから通常の探索へ移る（URL が変わる）。Linux の TIME_WAIT は `SO_REUSEADDR` で誤判定しないと説明されている。**Windows の再起動の周回は説明も手動確認の項目も無い**（中-2） |
| SIGTERM＝トレイの無い OS で `srv.Shutdown` の完了（または 5 秒）を待つ | ◎ | `cmd/tacpendium/tray.go:179-191` と `:230-232`。quit が呼ばれていれば、`<-done` の後に `quit()` を呼び直し、`sync.Once` で 1 度目の `f`（`Shutdown` ＋ `tray.Stop`）が返るまで待つ。`quitRequested.Store(true)` は `Do` より前にあり、`Shutdown` → ctx の取り消し → `Start` が返る → `close(done)` の順で happens-before が成り立つ。⇒ 見落としの競合は無い。サーバがエラーで落ちた経路では quit が呼ばれないため、着手前と同じくすぐ返る |
| 処理中の要求が完了してから終わるテスト | ◎ | `TestHTTPBinary_SIGTERMWaitsForInFlightRequest`（実バイナリ。SIGTERM の後に本文の残りを送り、応答が返る）と `TestRunResident_UnsupportedTrayWaitsForShutdownAfterQuit`（単体）の 2 本 |
| Windows（トレイあり）の流れが変わっていないか | ◎ | `err == nil` の経路は着手前と同じく `quit()` を同期で呼び終えてから `<-done` へ進む。後から足した `quit()` は `Once` が済んでいるためすぐ返る。`default`（アイコンを出せなかった）の経路は、再起動の quit のときだけ `Shutdown` を待つようになった。これはトレイの無い OS と同じ向きの変化で、完了報告 §7-5 に書かれている |
| 空の環境変数＝§9.4-1 (a) どおり | ◎ | `config.PortFromEnv`（`internal/config/config.go:376-394`）に一本化し、`applyEnvOverrides` ・`listen.go:54` ・`service/config` の `validPortEnv` の 3 か所が同じ判定を使う。`applyEnvOverrides` と `validPortEnv` の振る舞いは変わっていない（旧の本体と同じ判定）。listen.go の新しいコメントの文言は中-3 |
| 「未設定」のテストが `os.Unsetenv` で作られているか（`E-859`） | ◎ | `TestPortFromEnv/unset`（`config_test.go:511-519`）は `t.Setenv` の後に `os.Unsetenv` を呼ぶ。`TestRunOnceContract_OccupiedPortFallsBackAndIsPersisted` は既存の `unsetEnvForTest` を使っている |
| `tray.go` のコメントに `WM_CLOSE` の経路があるか | ◎ | `tray.go:201-202`。`DefWindowProc` → `DestroyWindow` → `WM_DESTROY` → `PostQuitMessage` の連鎖は、`internal/desktop/tray_windows.go:218`（wndProc が `WM_DESTROY` に `PostQuitMessage` で答える）と一致する |

### §2 テストの記録

| 項目 | 評価 | 所見 |
|---|---|---|
| 期待を改めたテストの表（前 ・後 ・直す前の赤の出力） | ◎ | 完了報告 §4.1 に 2 本とも載っている。本レビューで `540d340` を `git archive` で scratchpad に展開して回し、`EXIT=1` を確かめた。落ちたのは 4 本（`TestListenAvailable_LANSkipsIPv4OnlyOccupant` ・`TestHTTPBinary_SIGTERMExitsNormally`〔2.41 ms〕・`TestHTTPBinary_SIGTERMWaitsForInFlightRequest`〔EOF〕・`TestRunOnceContract_FallbackFromEnvPortIsNotPersisted/empty_env`）＋ `TestRunResident_UnsupportedTrayWaitsForShutdownAfterQuit` で、報告の出力と一致した |
| 改めていない `M52-09` のテストが書き換えずに緑か ・3 回とも緑か | ○ | `middleware_order_test.go` は差分なし。`runonce_contract_test.go` の差分は冒頭の注記 ・`OccupiedPort` の注記 ・empty env の 3 か所だけで、本文の期待を変えたのは empty env だけ。3 回の実行は「run1 EXIT=0 (--- FAIL 0 行)」の要約の形で貼られており、逐語の出力ではないが、`EXIT=` と失敗件数はある。`[::1]` の赤は見ていない（中-4） |
| §4.5 の破壊確認（1 か所ずつ ・戻した後の `git status --short`） | ◎ | 完了報告 §5 に 2 件ある。どちらも壊した差分の stat ・FAIL の出力 ・戻した後の `git status --short`（空）が付いている |

### §3 全数 ・ドキュメント ・進捗ログ

| 項目 | 評価 | 所見 |
|---|---|---|
| 段 (ii) の全数と `make check-windows` がコマンド自身の出力で貼られているか | △ | Go（`make test-go-debug` EXIT=0 ・FAIL 0 ・ok 73）・Vitest（EXIT=0 ・285/3871 passed）・E2E（EXIT=0 ・504 passed ・✘ 0）・`make check-windows`（EXIT=0）はある。触った面は `internal/infra/` ・`internal/service/` なので、E2E 全数は要る（`rules-work-map.md` §2.2）。E2E 全数は回っている。**常設の検査（`check-artifact-integrity.sh` を 1 本目に全数）の出力が無い**（「§10.3 で回す」とだけある）＝高-2。Linux の `go vet ./...` も貼られていない（低-4）。本レビューで回した結果＝`make test-go-debug` EXIT=0 ・FAIL 0 行 ・ok 73 ／ `go vet ./...` EXIT=0 ／ `GOOS=windows go vet ./...` EXIT=0 ／ `check-artifact-integrity.sh` EXIT=0（違反なし）／ `check-md-emphasis.sh docs/progress/M52-10-completion-report.md` EXIT=0（検出 0 行） |
| 開発者の手動確認（§7.1-4 の (a)〜(c)） | × | 完了報告 §7.1 に「未実施。開発者に依頼する」とある（高-1）。報告は正直に書かれており、製造の誤りではない。ただし完了条件は満たしていない |
| ミドルウェアの並び ・`web/` ・`docs/design/` ・`followup-backlog.md` を変えていない（`D-838`） | ◎ | `git diff --stat 647f36c -- web/ migrations/ docs/design/ docs/handover/ go.mod go.sum cmd/tacpendium/http_chain.go cmd/tacpendium/middleware_order_test.go` は空（本レビューで確かめた）。新規依存も無い。Windows のエラー番号は `golang.org/x/sys/windows` を直に import せず、定数で持っている（§6 の indirect → direct の昇格を避けた） |
| 完了報告に Plan の承認（§9.4）の引用があるか | ○ | §1.1 に 4 行の逐語がある。ただし §4.2 の「`[::1]` の赤はここでは見ていない……開発者に Plan で伝え、了承済み」に対応する引用が §1.1 に無い（中-4） |
| `progress-log.md` の索引行 | （対象外） | 依頼者の注のとおり Phase B の後の工程であるため、指摘しない |

### §6 重大の判定基準との照合

| 基準 | 該当 |
|---|---|
| 3 件のどれかに直す前の赤の記録が無い ／ 直した後に緑でない | 該当なし（3 件とも赤 → 緑。`[::1]` は指示書に無い追加分で、中-4 で扱う） |
| IPv6 の待ち受けの形 ・Windows の停止の流れ ・ミドルウェアの並びを変えた | 該当なし |
| 確かめの口を閉じない経路がある | 該当なし |
| 期待を改めたテストが表に無い ／ 改めていないテストを書き換えた | 該当なし |
| 破壊確認 ・手動確認が無い ／ Plan で選んだ形と違う | **手動確認が無い**（高-1。開発者の手番待ち） |

## 設計準拠性以外の指摘事項

- **コーディング規約（`AGENTS.md` §4）**: エラーは `%w` で包まれている（`port_probe.go:58,63`）。新しい公開関数 `PortFromEnv` には godoc がある。非公開の型と関数にもコメントがある。マジックナンバー（Winsock の 10013 ・10048）は名前付きの定数になっている。違反は見当たらない。
- **命名**: `portTakenOnOtherFamily` ・`otherFamilyProbeAddr` ・`isPortTakenErr` ・`listenAvailable` ・`quitRequested` は意図が読める。完了報告 §7-1 で「推測」と明示されている（§9.2）。
- **ライブラリ選択**: 新規依存なし。`sync/atomic` の `atomic.Bool` は標準ライブラリ。
- **セキュリティ**: 待ち受けのアドレスは変わらない（LAN＝`0.0.0.0`／ ローカル＝`127.0.0.1`）。確かめの口は `Accept` しないまま閉じるため、外から届く窓は増えない。
- **観測性**: 確かめでポートを飛ばしたときのログが無い（低-5）。Windows の利用者には「既定のポートで本番の bind は通るはずなのに、ポートが変わった」と見える。原因を知る手がかりが `configured port is in use; using fallback port` の 1 行しか無い。
- **テスト時間**: `TestHTTPBinary_SIGTERMExitsNormally` は上限まで待つ形になり、約 5 秒長くなった（6.4〜6.7 秒）。仕様の変更に伴うもので、問題とはしない。

## 推奨修正（優先度別）

- 高（M52完了前に修正必須）:
  - **高-1** 開発者の手動確認（§7.1-4）が未実施。`docs/progress/M52-10-completion-report.md` §7.1。チェックリスト §6 は「手動確認が無い」を重大としている。
    - (a)〜(c) を Windows の配布物で行い、結果を完了報告へ書く。(c) はローカルモード ・LAN モードの両方で見る（完了報告の依頼どおり）。
    - あわせて中-1・中-2 の確かめ（`[::1]` ・`tcp4` 側の `WSAEACCES` を返す除外範囲の有無 ・LAN モードのアプリ内リストアでポートが変わらないこと）を手動確認へ足すことを推奨する。
    - 製造が自分で解消できる項目ではないため、開発者の手番として扱う。
  - **高-2** 段 (ii) の常設の検査の出力が無い。完了報告 §6 の末尾に「結果は §10.3」とだけある。`rules-work-map.md` §2.2 の「常設の検査」行は「常に」回すとし、§2.4 は「緑とだけ書いて出力が無いものは確かめていないもの」とする。指示書 §7.3 も `check-*.sh` の全数を完了条件に置いている。
    - `check-artifact-integrity.sh` を 1 本目に、リリース系 5 本を除く全数を回し、各本の `EXIT=` と検出件数を貼る。
    - 完了報告を入力に取る検査（`check-progress-log-index.sh` 等）は、完了報告を書き終えた後にもう一度回す。
    - 参考に、本レビューで回した `check-artifact-integrity.sh` は EXIT=0 だった（全数ではない）。
- 中（M53着手と並行可）:
  - **中-1** Windows で、確かめる側のファミリーの `WSAEACCES` を「先客あり」と見なしている。`internal/infra/netutil/port_probe_windows.go:12,16`（コメントに「除外されたポートの範囲」も含めると明記）。
    - Unix 側の根拠（`port_probe_other.go:7`「本番の待ち受けも同じ理由で落ちる」）は、特権ポートが両ファミリーに効く Unix では成り立つ。
    - Windows の除外ポート範囲は、ファミリーごとに別の表である（`netsh int ipv4 show excludedportrange` ／ `netsh int ipv6 show excludedportrange`）。⇒ 確かめる側（ローカルモードの `[::1]` ／ LAN モードの `tcp4`）だけが除外範囲に入っているとき、先客がいなくても既定の 47318 を飛ばしてポートが変わりうる。これは指示書 §9.3 の撤退条件 1（「誤って使われていると返す ⇒ 利用者の URL が変わる」）と同じ形である。
    - 一方、`SO_EXCLUSIVEADDRUSE` で握る本物の先客も `WSAEACCES` を返すため、単純に外せばよいわけではない。
    - **不明: 除外範囲がファミリーの片方だけに入ることが実際に起きるか、Windows の二重スタックの bind が IPv4 側の除外範囲で落ちるか。このコンテナでは判断できない。** 事実と案を設計伝達レポート §4 に並べ、開発者の判断を仰ぐことを推奨する。案＝(i) 今のまま ／ (ii) 確かめでは `WSAEADDRINUSE` だけを先客と見なす ／ (iii) 手動確認で除外範囲の有無を見てから決める。
  - **中-2** 再起動の周回（アプリ内リストア）を Windows で確かめる手段が無い。対象は `internal/infra/netutil/port.go:40`（確かめ）と `cmd/tacpendium/restart.go:36-41`（「Windows では閉じた直後の再バインドが揺れうる」）。
    - 完了報告 §2-3 の TIME_WAIT の説明は Linux（`SO_REUSEADDR`）だけである。Windows では Go が待ち受けの口に `SO_REUSEADDR` を付けない。
    - LAN モードで、前の周回の二重スタックの口へ IPv4 で来ていた接続が TIME_WAIT にあるとき、`tcp4 0.0.0.0:P` の確かめが落ちるかは書かれていない。落ちる場合は 5 秒待ってからポートが変わる（ブラウザが迷子になる＝`restartPortWait` の注記が避けたい事象）。
    - **不明: Windows でこの確かめが TIME_WAIT で落ちるか。判断できない。** 手動確認に「(d) LAN モードでアプリ内リストアを行い、同じポートで開き直すこと」を足すことを推奨する。§7.1-4 は (a)〜(c) で再起動の周回を覆っていない。
  - **中-3** `cmd/tacpendium/listen.go:53` の新しいコメント「『上書き中』は config.Load が実際にポートを変えたときだけ」が実装と一致しない。
    - 実装の判定は `config.PortFromEnv`（空でなく整数として読める）である。`TACPENDIUM_PORT` が設定ファイルと同じ値のときも、範囲外の値（`validate` で起動自体が落ちる）のときも「上書き中」になる。⇒ 「Load が実際にポートを変えた」ではない。
    - 同じ言い回しが完了報告 §1.1 の (a) の説明にもある。
    - 本プロジェクトの較正では、記述が実装と食い違うまま残る型は後任に複製されやすい。`internal/config/config.go:374-376` の godoc と同じく「空でなく整数として読めるときだけ」へ揃えることを推奨する。新しく書いた記述のずれであり「撤退済みの記述の残置」ではないため中に置いたが、後任への影響は同型である。
  - **中-4** 完了報告の断定に根拠が付いていない（`docs/progress/M52-10-completion-report.md` §4.2）。
    - (i) 「IPv6 のある環境（CI の ubuntu）で走る」は、まだ誰も見ていない事柄の断定である。CI の `ubuntu-24.04` で `[::1]` が使え、`TestListenAvailable_LocalSkipsIPv6LoopbackOccupant` が skip されずに PASS したかは、push 後の CI のログでしか確かめられない。
    - (ii) 「開発者に Plan で伝え、了承済み」に対応する逐語が §1.1 の表に無い。
    - 推奨＝(i) を「推測：CI の ubuntu では IPv6 の loopback があり走ると見込む（未確認）」へ改め、Phase D で CI の `-v` 出力の該当行を貼る。(ii) は §1.1 へ逐語を足す。加えて `[::1]` 側は直す前の赤が一度も観測されていない。`git archive 540d340` を IPv6 のある環境で回した赤の出力を、CI か開発者の環境で採れれば補うことを推奨する。
- 低（将来対応）:
  - **低-1** 完了報告 §2-6「`os.LookupEnv` を使うのは 6 か所（config.go 3 ・service.go 2 ・main.go 1 ・listen.go 1」は、内訳の合計が 7 である。基点 `647f36c` の実数も 7（`git grep -n "os.LookupEnv" 647f36c -- '*.go'` の非テスト 7 行）。
  - **低-2** 完了報告 §3 の `git diff --stat 647f36c` の貼り付けは 14 ファイルで、完了報告自身（`17b0f88` で追加）を含まない。現在の同コマンドは 15 ファイル ・754 insertions を返す。採った時点（完了報告を足す前）を明記する。
  - **低-3**（レビュー中に解消）レビュー開始の時点では、完了報告 §6 の記入（段 (ii) の結果）は作業ツリーにだけあり、未コミットだった。その後 `c32fceb`（`docs(M52-10): 完了報告に段 (ii) の結果を記入`）でコミットされた。本レビューが読んだ作業ツリー版と同じ内容である。対応は不要。
  - **低-4** 指示書 §7.3 の `go vet ./...`（Linux）の出力が無い（`make check-windows` の Windows の vet だけ）。本レビューでは EXIT=0 だった。
  - **低-5** 確かめでポートを飛ばしたときにログが出ない。`internal/infra/netutil/port.go:40-43`。`lastErr` は全ポートが尽きたときにしか表に出ない。`listenForRound` の Warn に飛ばした理由（どのファミリーで何が起きたか）を添えるか、`slog.Debug` を 1 行足すと、Windows の手動確認と利用者の問い合わせで原因を追いやすい。
  - **低-6** §3.3-3 の「OS ごとの違いを一次情報で確かめる」のうち、Windows 側は `M53-06` §4-9 の観測だけである。Microsoft の文書（"Using SO_REUSEADDR and SO_EXCLUSIVEADDRUSE"、二重スタックの bind の規則）を設計伝達レポート §1 に引いておくと、中-1・中-2 の判断の材料になる。
  - **低-7** `internal/infra/netutil/port_occupant_test.go:80` のコメント「本番の口を閉じたら、IPv4 でも IPv6 でも何も残っていない」に対し、実際に確かめているのは IPv4（`tcp4`）だけである。コメントを「IPv4 で」へ揃えるか、IPv6 が使える環境でだけ `tcp6 [::]` も確かめる。
  - **低-8** `cmd/tacpendium/http_entry.go:80-83`「v4 との差は 2 つある(どちらも害の無い向き)——Start は止め始めの合図(ctx)を見た時点で返る」。この差が無害なのは、M52-10 から `runResident` が `<-done` の後に `Shutdown` の完了を待つようになったからである（着手前は、トレイの無い OS で処理中の要求が切れる原因の一部だった）。`runResident` への参照を 1 行足しておくと、後で `quit()` の呼び直しを「冗長」として消される経路を塞げる。

## 良かった点

- **赤 → 緑の作法が丁寧である。** テストを先に 1 コミット（`540d340`）に切り、直す前の赤を逐語で残している。本レビューで同じコミットを展開して回したら、同じ赤（同じ行 ・同じ文面）が再現した。
- **Linux で再現しない件を単体で固めた形が適切である。** `listenAvailable` に本番の待ち受けを差し込める口を作り、Windows の「IPv4 の先客がいても二重スタックの bind は通る」を偽物で真似ている。一方、先客の確かめは本物のソケットで行っている。指示書 §3.3-4 の意図どおりである。
- **`sync.Once` の保証を使った最小の直し。** 状態を増やさず、`Once` の「1 度目の f が返るまで後の Do は返らない」（`sync` の文書が保証する性質）で待ちを作った。Windows の経路が変わらないことも、コードを読むだけで確かめられる形になっている。
- **誤判定の向きを先回りして塞いでいる。** 「ファミリーが使えない」エラーで空きのポートを飛ばさないように `isPortTakenErr` を絞り、`TestIsPortTakenErr` で固めた（撤退条件 1 の Linux 側）。
- **依存ポリシーへの配慮。** Windows の Winsock のエラー番号を `golang.org/x/sys/windows` の直 import ではなく定数で持ち、indirect → direct の昇格（`AGENTS.md` §6 ・`D-764`）を避けた理由がコメントにある。
- **判定の一本化。** 空の環境変数の意味が 3 か所で食い違っていた原因（判定の重複）を、`PortFromEnv` 1 つへ寄せて根から消した。
- **破壊確認が 1 か所ずつで、戻した後の `git status --short` まで貼られている。**

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- このコンテナには IPv6 が無い（`tcp6` は address family not supported）。⇒ ローカルモードの `[::1]` の確かめ（`TestListenAvailable_LocalSkipsIPv6LoopbackOccupant`）は、本レビューでも skip になり、赤も緑も見ていない。
- Windows 固有の振る舞い（`WSAEADDRINUSE` ／ `WSAEACCES` の返り方 ・除外ポート範囲 ・TIME_WAIT ・二重スタックの bind）は、`GOOS=windows go vet ./...` が通ることしか確かめていない。CI にも Windows のランナーは無い（`.github/workflows/*.yml` はすべて ubuntu）。
- 本レビューで回したコマンドと結果（出力は scratchpad のファイルへ落として判定した）:
  - `go test -count=1 ./internal/infra/netutil/ ./internal/config/ ./internal/service/config/` → EXIT=0
  - `go test -count=1 -v -run '…' ./cmd/tacpendium/ ./internal/infra/netutil/`（シグナル ・ポートの対象） → EXIT=0（`TestListenAvailable_LocalSkipsIPv6LoopbackOccupant` は SKIP）
  - `make test-go-debug` → EXIT=0 ・`--- FAIL`/`FAIL` 0 行 ・`ok` 73
  - `go vet ./...` → EXIT=0 ／ `GOOS=windows go vet ./...` → EXIT=0
  - `git archive 540d340` を展開した写しで同じテストを回した → EXIT=1（報告どおりの 5 本が FAIL）
  - `bash scripts/check-artifact-integrity.sh` → EXIT=0 ／ `bash scripts/check-md-emphasis.sh docs/progress/M52-10-completion-report.md` → EXIT=0

## 取り込み結果（自動トリアージ）

製造（`/implement_plan_full` Phase C）が 2026-11-03 に記入した。取り込みのコミットは `bc61840`（コード）と、完了報告 ・本節のコミット（完了報告 §10.2）。**「高」の不採用は 0 件である。**

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 高-1 | **採用**（開発者の手番） | 手動確認は製造には実施できない。完了報告 §7.1 に (a)〜(c) と、中-2 由来の (d) を依頼として並べ、開発者へ依頼する。**握り潰していない**（未実施のまま完了とは書かない） |
| 高-2 | **採用** | 常設の検査の全数（1 本目 `check-artifact-integrity.sh`）を、完了報告と索引行を書き終えた後に回し、コマンドごとの `EXIT=` を完了報告 §10.3 へ貼る |
| 中-1 | **採用** | `EACCES` ／ `WSAEACCES` を先客の印から外した（`port_probe_other.go` ・`port_probe_windows.go`。アドレス使用中だけ）。案 3 つのうち「誤って飛ばさない側へ倒す」を採った（撤退条件 1 の形を作らないため。開発者判断へ回すまでもなく着手前より悪くならない側である）。代償（`SO_EXCLUSIVEADDRUSE` の先客は見逃す）は完了報告 §2-3 と設計伝達レポート §4 へ。`TestIsPortTakenErr` に `EACCES` を先客と見なさない確認を足した |
| 中-2 | **採用** | 手動確認に (d)「LAN モードのアプリ内リストアで同じポートへ戻る」を足した（完了報告 §7.1） |
| 中-3 | **採用** | `listen.go` のコメントを `PortFromEnv` の実際の条件（空でなく整数として読める。値が設定ファイルと同じでも上書き中）へ直した |
| 中-4 | **採用** | 完了報告 §4.2 の「CI の ubuntu で走る」を未確認の推測へ、「了承済み」を §1.1 の回答（「広げる」）への参照へ直し、`[::1]` 側の赤 ・緑は未観測と明記した |
| 低-1 | **採用** | 完了報告 §2-6 の件数を 7 へ訂正した |
| 低-2 | **採用** | 完了報告 §3 の `git diff --stat` を取り込み後の時点で採り直す |
| 低-3 | 不要 | レビュー中に `c32fceb` でコミット済み |
| 低-4 | **採用** | 取り込み後の `go vet ./...`（Linux）と `GOOS=windows go vet` の出力を完了報告へ貼る |
| 低-5 | **不採用** | 確かめで飛ばしたことは、`listen.go` の既存の WARN「configured port is in use; using fallback port」（設定のポートと実際のポート）で分かる。探索が尽きたときは確かめのエラーが `lastErr` として返る。`netutil` にログの依存を足すほどの差は無い |
| 低-6 | **不採用**（記録） | このセッションでは Windows の実機も Microsoft の文書の取得も行っていない。設計伝達レポート §4 に「Windows 側の根拠は `M53-06` の観測だけ」と残し、手動確認 (a)〜(d) で補う |
| 低-7 | **採用** | `port_occupant_test.go` の注記を「IPv4 で取り直せる（確かめの口〔tcp4〕の閉じ忘れが無い）」へ揃えた |
| 低-8 | **採用** | `http_entry.go` の「v4 との差」に、`runResident` が `quit()` を呼び直して待つことへの参照を足した |

- 再レビュー：行わない（往復の上限 2 回のうち 1 回目で、「高」の不採用は無く、取り込みは指摘の文言どおりの局所的な修正であるため）。

## 再レビュー（2 回目・手動確認で見つかった見逃しの直し）

- 実施日: 2026-11-03 ／ 対象: `git diff 77335a1..HEAD`（`ec109f5` 継ぎ目 `portDeps` ／ `9544800` テスト先行 ／ `07805a7` `portAnswersOnLoopback` の追加）。`internal/infra/netutil/` の `port.go` ・`port_probe.go` ・`port_occupant_test.go` の 3 ファイル
- 往復: 上限 2 回のうち **2 回目**（本節で打ち止め。未解消は停止規律の記録へ回す）

### 総評

案 A（127.0.0.1 と [::1] へ上限 200ms でつなぎ、つながれば先客）の実装そのものは正しい。2 本の dial を並行に投げて両方の結果を必ず受け取るのでゴルーチンもソケットも漏れず、「つながらない（拒否 ・上限切れ ・IPv6 が無い）は空き」へ倒しているため、1 回目の 中-1（アクセス拒否で既定のポートを飛ばさない）とも整合している。テスト先行の `9544800` は、`git archive` で展開した写しでアサーションの赤（`port = 35897: 127.0.0.1 でつながる先客がいるポートを選んだ`）を確かめた。
一方で、(1) 1 回目の取り込みで書いた「`SO_EXCLUSIVEADDRUSE` の先客は見逃す（着手前と同じ）」というコメントが、本変更で事実でなくなったのにコードに残っている（**高**）。(2) 新しい確かめが `portDeps` の外にあるため、既存の §4.1 の結合テストが bind の確かめを見分けられなくなった。(3) 手動確認で実際に起きた形（LAN モード ・[::1] だけの先客）を固めるテストが無い。(2)(3) はどちらも変異を入れた写しで「テストが全部緑のまま」を確かめた（**中**）。

### 指摘

#### 高

- **再高-1 失効したコメント：「SO_EXCLUSIVEADDRUSE の先客は見逃し、着手前と同じ振る舞いになる」**（`internal/infra/netutil/port_probe_windows.go:17-18`）
  - 根拠: 本変更の `portAnswersOnLoopback`（`port_probe.go:82-128`）は、排他で握る先客も 127.0.0.1 ／ [::1] でつながれば避ける。新しい節のコメント自身が「排他(SO_EXCLUSIVEADDRUSE …)で握っている」場合を対象に挙げている（`port_probe.go:86`）。⇒ `port_probe_windows.go:17-18` の「見逃し、着手前と同じ振る舞いになる」は、**アプリ全体の振る舞いとしては**もう正しくない（正しいのは「bind の確かめは見逃す。loopback でつながる先客なら `portAnswersOnLoopback` が拾う。拾えないのは loopback 以外の特定のアドレスだけで握る排他の先客」）。
  - 害: テストでは検出できない。後任がこのコメントを根拠に「排他の先客は対象外」として別の対処を足す、あるいは設計伝達レポート §4-3 の同文を残す。
  - 提案: 範囲を「bind の確かめでは」に限り、`portAnswersOnLoopback` への参照を足す。`port_probe.go:27-29` の「確かめを飛ばし、空きと見なす」も同じく bind の確かめの範囲の記述であることを一言添えるとよい（こちらは誤りではないため指摘には含めない）。

#### 中

- **再中-1 `portAnswersOnLoopback` が `portDeps` の外にあり、既存の §4.1 の結合テストが bind の確かめを見分けなくなった**（`internal/infra/netutil/port.go:14-26`・`:61`、`port_occupant_test.go:52-66`）
  - 根拠: `listenAvailable` は `portAnswersOnLoopback(port)` を `deps` を通さず直に呼ぶ（`port.go:61`）。`TestListenAvailable_LANSkipsIPv4OnlyOccupant` の先客は `tcp4 0.0.0.0` であり、127.0.0.1 への dial でもつながる。⇒ このテストは bind の確かめが無くても緑になる。
  - 実測: HEAD を `git archive` で展開した写しで、`port.go:55` の `deps.otherFamilyTaken(host, port)` の呼び出しを `false, nil` に置き換えた（＝§4.1 の配線を外した）→ `go test -count=1 ./internal/infra/netutil/` は **EXIT=0（全部緑）**。IPv6 のある環境でも、`TestListenAvailable_LocalSkipsIPv6LoopbackOccupant` の [::1] の先客は [::1] への dial が拾うため、同じく緑になるはずである（推測。このコンテナでは skip）。単体の `TestPortTakenOnOtherFamily_IPv4Occupant` は関数そのものを守るが、`listenAvailable` が呼んでいることは誰も守っていない。
  - 併せて: `portDeps` の godoc（`port.go:14`）は「listenAvailable が外界に触る口である」と書くが、外界に触る dial が口の外にあるため、godoc が実態と合わない。
  - 提案: `portDeps` に `loopbackAnswers func(port int) (bool, error)` を足し、`TestListenAvailable_LANSkipsIPv4OnlyOccupant` では「つながらない」偽物に差し替えて bind の確かめだけを見る（逆に `TestListenAvailable_SkipsPortThatAnswersOnLoopback` は本物の dial のまま）。

- **再中-2 手動確認で実際に起きた形（LAN モード ・[::1] だけの先客 ・bind の確かめが見逃す）を固めるテストが無い。[::1] への dial を消しても、どの環境でも緑のまま**（`port_occupant_test.go:204-243`、`port_probe.go:102-105`）
  - 根拠: 新しいテストの先客は 2 本とも `occupyIPv4Loopback`（127.0.0.1）である。[::1] の先客を作るテストは `TestListenAvailable_LocalSkipsIPv6LoopbackOccupant` だけで、それは本物の bind の確かめ（`host=127.0.0.1` ⇒ [::1] を bind で確かめる）が拾うため、dial の [::1] 側を通らない。
  - 実測: HEAD の写しで `portAnswersOnLoopback` の targets から `{"tcp6", "[::1]:%d"}` の行を消した → **EXIT=0（全部緑）**。このコンテナに IPv6 が無いことと独立に、IPv6 のある環境（CI 等）でもこの欠落を検出するテストが無い。開発者の手動確認で見つかったのはまさに「LAN モードで [::1]:47318 の先客を見逃す」形である。
  - 提案: `occ, err := net.Listen("tcp6", "[::1]:0")` が失敗したら skip する形で、`portDeps{listen: alwaysListen, otherFamilyTaken: neverTaken}` ・`host="0.0.0.0"` の結合テストを 1 本足す（`TestListenAvailable_LocalSkipsIPv6LoopbackOccupant` と同じ skip の型）。完了報告には「このコンテナでは skip ＝赤も緑も未観測」と書く。

#### 低

- **再低-1 `TestPortAnswersOnLoopback` の時間の確かめは、Linux では空振りする**（`port_occupant_test.go:235-242`）
  - 根拠: Linux の loopback は拒否を即座に返し、IPv6 が無ければ tcp6 も即座に失敗する。⇒ 2 本を直列につないでも上限 200ms に一度も届かず、「2 つを並行につなぐはず」（エラーメッセージ）を見分けられない。コメントの「上限を大きく越えて待たないことも見る」は、この環境では何も見ていない。
  - 提案: 主張を弱める（「Windows のように拒否が遅い環境で意味を持つ」と注記する）か、dial を差し替えられる形（再中-1 の口）にして、上限まで待つ偽物 2 本で並行性を見る。

- **再低-2 LAN モードで、loopback 以外の特定のアドレス（例＝192.168.1.10:P）だけで握る先客は、2 つの確かめのどちらでも見つからない**（`port_probe.go:84-94`）
  - 根拠: 手動確認の結果どおり Windows ではワイルドカードの bind が特定のアドレスの先客を越えて通る。dial は 127.0.0.1 と [::1] にしか投げない。⇒ この PC のブラウザ（localhost）は本アプリへ届くが、LAN の他端末は先客へ届く。案 A の範囲外であり、ブラウザが届く先に限った選択としては妥当だが、残る形としてコメントにも設計伝達レポート §4 にも書かれていない。
  - 提案: 残課題として明記する（コードは直さなくてよい）。

- **再低-3 2 つの確かめの関係（どちらがどの形を拾うか）が書かれていない**（`port.go:35-39`、`port_probe.go:10-29`・`:82-94`）
  - 根拠: 127.0.0.1 ・[::1] ・0.0.0.0（IPv4）で握る先客は、dial でも拾える。bind の確かめだけが拾うのは「受け付けが上限内に返らない先客」等に限られ、Windows では実質的に重なる。どちらを主とし、なぜ両方残すのか（多重の守り ・Linux での害の無さ等）が書かれていないと、後任が片方を「冗長」として消す、あるいは再中-1 のようにテストが重なりで空振りすることに気づかない。
  - 提案: `ListenAvailable` の godoc か `port_probe.go` の節の冒頭に、2 つの確かめの分担を 2〜3 行で書く。

- **再低-4 Windows での起動の遅れの前提（「loopback でも拒否の応答が遅い」）が未計測**（`port_probe.go:92-93`）
  - 根拠: 前提が正しければ、Windows では空いているポートでも**毎回の起動で**約 `loopbackDialTimeout`（200ms）待つ。`detectRunningInstance`（`cmd/tacpendium/instance.go:42-51`。上限 700ms で同じ `localhost:P` へつなぐ）が直前にあるので、両方が上限まで待つと約 0.9 秒になる。既定のポートから 20 本探すときは最大約 4 秒、再起動の周回（`restart.go:136-148`）は 1 周あたり 200ms 増える（5 秒の上限内で回数が減るだけで、誤判定にはならない）。開発者が「約 0.2 秒」を選んだ範囲内ではあるが、実測は無い。
  - 提案: 手動確認で起動から画面が出るまでの体感（または `slog` の時刻）を 1 回見てもらう。不明: Windows の loopback の拒否が本当に遅いか（本レビューでは確かめられない）。

### 確かめて問題なしとした点

- **ゴルーチン ・ソケットの漏れ**: 2 本のゴルーチンは成否にかかわらず容量 2 のチャネルへ 1 回ずつ送り、呼び手は 2 回受け取る（`port_probe.go:106-122`）。つながった接続は送る前に閉じる。dial は `DialTimeout` で上限がある。⇒ 漏れない。
- **自分が手放した直後のポート ・再起動の周回**: 確かめは本番の待ち受けより前に行い、再起動の周回では直前の周回の口は `srv.Shutdown` で閉じた後である（`restart.go:16-22`）。⇒ 閉じた口へは拒否が返り、空きと判定する。誤判定の向きは「待ち直す」だけで、`listenForRestart` の 5 秒の上限内に収まる。
- **TIME_WAIT**: 確かめの接続はこちらが先に閉じるので TIME_WAIT はこちらの一時ポート側に残り、P には残らない。誰も待ち受けていないポートでは接続が成立しないので何も残らない。⇒ 本番の bind を妨げない。
- **自分自身への接続（Linux）**: 既定の 47318 は Linux の一時ポートの範囲（このコンテナでは 32768-60999）に入るが、Go の `net` は自分自身への接続を検出して取り直す（`$GOROOT/src/net/tcpsock_posix.go` の `selfConnect`）。
- **IPv6 の無い環境**: tcp6 の dial は即座に失敗し「空き」側へ倒れる。テストで確認（`TestPortAnswersOnLoopback` の空きのポート）。
- **1 回目の 中-1 との整合**: 除外されたポートの範囲では誰も待ち受けないので dial は拒否 ／ 上限切れ ⇒ 空き。既定のポートを飛ばす形は作っていない。
- **二重起動の判別との関係**: `detectRunningInstance` が先に走り、本体が居ればそこで退くため、確かめの dial が本体へ届くのはその判別が上限切れになった場合だけである（着手前と同じ）。確かめの空の接続は Go の HTTP サーバでは黙って捨てられる。
- **テスト先行**: `9544800` の写しで `TestListenAvailable_SkipsPortThatAnswersOnLoopback` の 2 本（`0.0.0.0` ・`127.0.0.1`）がアサーションで赤（コンパイルエラーではない）。`TestPortAnswersOnLoopback` は `07805a7` で足された（関数の単体のため、先行できないのは妥当）。

### 要反映（完了報告 ・設計伝達レポート。優先度なし）

1. 完了報告 §2-3（43 行目付近）と設計伝達レポート §4-3（104 行目）の「**先客が `SO_EXCLUSIVEADDRUSE` で握る場合は見逃し、着手前と同じ**」→ loopback でつながる排他の先客は `portAnswersOnLoopback` が拾うと改める（再高-1 と同じ事実）。
2. 完了報告 §1（15 行目）・§2-3、設計伝達レポート §1-1 の表（30-31 行目）：ポートの決め方に **2 つ目の確かめ（127.0.0.1 ・[::1] へ上限 200ms でつなぐ。つながらなければ空き）** が入ったこと。`DES-002` §3.3 の改訂のたたき台（設計伝達レポート §6）にも足す。
3. 手動確認の結果：(b)(c)(d) は OK、(a) の過程で見逃しが見つかったこと（127.0.0.1 だけ ・[::1] だけ ・排他の先客）と、開発者が案 A を選んだこと。**直した後の Windows での (a) の再確認がまだであること**（設計伝達レポート冒頭の表の「手動確認：未実施」・§4-1 を更新）。
4. 起動の遅れ（Windows で空いているポートでも 1 ポートあたり最大 200ms ・20 本探すと最大約 4 秒 ・再起動の周回の 1 周の延び）と、その前提が未計測であること（再低-4）。
5. 確かめの接続が先客へ空の接続を 1 本届けること（`port_probe.go:94` にはあるが、報告類には無い）。
6. 残る形：LAN モードで loopback 以外の特定のアドレスだけで握る先客（再低-2）・確かめと待ち受けの間の隙が dial の確かめにもあること（設計伝達レポート §4-2 へ 1 行）。
7. 完了報告 §4（テストの記録）：`ec109f5` の継ぎ目 ・`9544800` の赤（上の実測の文言）・`07805a7` の緑と、新しいテスト 2 本。「本番の待ち受けを偽物に差し替えて真似た」（完了報告 45 行目）に、bind の確かめも偽物（`neverTaken`）に差し替えたことを足す。
8. 完了報告 §3 の `git diff --stat` を 2 回目の後で採り直す。
9. 1 回目の取り込み結果の表の末尾「再レビュー：行わない」は、2 回目を行ったため事実が変わった（本報告書の既存節は書き換えないので、完了報告側で「手動確認の後に 2 回目を行った」と書く）。
10. 停止規律：往復は 2 回で上限に達した。本節の指摘のうち取り込まないものは、設計伝達レポート §4 に「§J 行の原稿」（必須 5 フィールド）として残す（`AGENTS.md` §9）。

### 良かった点

- **継ぎ目 → 赤 → 緑の 3 コミットに分けた。** 振る舞いを変えない `portDeps` の導入を先に独立させ、テスト先行のコミットが本当にアサーションで赤になる形にしてある（コンパイルエラーの「赤」で済ませていない）。
- **誤判定の向きを 1 回目と揃えた。** 上限切れ ・拒否 ・IPv6 が無いを「空き」へ倒し、除外されたポートの範囲で既定のポートを飛ばす形（撤退条件 1）を新たに作っていない。その理由がコメントに書かれている。
- **2 本の dial を並行にし、上限を定数にした。** Windows の遅い拒否を前提に、最悪の待ちを 1 ポートあたり上限 1 回分に抑えている。
- **代償（起動の遅れ ・先客へ空の接続が届く）をコメントで隠さず書いた**（`port_probe.go:92-94`）。
- **偽物 `neverTaken` の godoc に、Windows のどの形を真似ているかが具体的に書かれている**（VS Code のポート転送 ・排他）。

### 制約事項

- このコンテナには IPv6 が無い。⇒ [::1] への dial は「即座に失敗して空き」の経路しか通っておらず、[::1] でつながる経路は赤も緑も見ていない（再中-2）。
- Windows 固有の振る舞い（loopback の拒否の遅さ ・特定のアドレス ・排他の bind の規則）は確かめていない。`GOOS=windows go vet` が通ることだけを見た。CI に Windows のランナーは無い。
- 本レビューで回したコマンドと結果（出力は scratchpad のファイルへ落として判定した）:
  - `go test -count=1 -v ./internal/infra/netutil/` → EXIT=0（`TestListenAvailable_LocalSkipsIPv6LoopbackOccupant` は SKIP）
  - 上の 2 本の新しいテストを `-run` で 5 回 → 5 回とも ok
  - `go test -count=1 ./cmd/tacpendium/` → EXIT=0
  - `go vet ./internal/infra/netutil/` → EXIT=0 ／ `GOOS=windows go vet ./internal/infra/netutil/ ./cmd/tacpendium/` → EXIT=0
  - `git archive 9544800` の写し：`go test -count=1 ./internal/infra/netutil/` → EXIT=1（`TestListenAvailable_SkipsPortThatAnswersOnLoopback/0.0.0.0` ・`/127.0.0.1` がアサーションで FAIL）
  - HEAD の写しに変異 A（`deps.otherFamilyTaken` の呼び出しを外す）→ EXIT=0 ／ 変異 B（dial の [::1] を外す）→ EXIT=0 ／ 変異 C（`portAnswersOnLoopback` の呼び出しを外す）→ EXIT=1
- 全数（`make test-go-debug` ・常設の検査）は本レビューでは回していない（変更が `netutil` の 3 ファイルに閉じているため、対象のパッケージと唯一の呼び手 `cmd/tacpendium` に絞った）。

### 再レビューの取り込み結果（自動トリアージ・2 回目）

製造（`/implement_plan_full` Phase C）が 2026-11-03 に記入した。コードの取り込みは `ce3ee9c`。**「高」の不採用は 0 件。** 往復は上限の 2 回に達したため、これ以上の再レビューは行わない。

| ID | 採否 | 理由 ・対応 |
|---|---|---|
| 再高-1 | **採用** | `port_probe_windows.go` の注記を「bind の確かめでは見つけないが、loopback で受け付けるならつなぐ確かめが拾う。loopback で受け付けない排他の先客は見逃す」へ改めた |
| 再中-1 | **採用** | `loopbackAnswers` を `portDeps` に入れた。`TestListenAvailable_LANSkipsIPv4OnlyOccupant` はつなぐ確かめを `neverAnswers` に差し替えた。**変異の再確認**＝bind の確かめを外す → `LANSkipsIPv4OnlyOccupant` が FAIL（EXIT=1）／ つなぐ確かめを外す → `SkipsPortThatAnswersOnLoopback` が FAIL（EXIT=1） |
| 再中-2 | **採用** | `TestListenAvailable_LANSkipsIPv6LoopbackOccupantByDial` を足した（LAN モード ・`[::1]` だけの先客 ・bind の確かめは何も見つけない形）。**このコンテナでは IPv6 が無く skip**（赤も緑も未観測。完了報告 ・設計伝達レポート §4-1） |
| 再低-1 | **採用** | `TestPortAnswersOnLoopback` の時間の確かめは「止まり続けないことの見張り」であり、並行かどうかは Linux では見分けられない旨を注記した |
| 再低-2 | **採用** | `port_probe.go` に残る形（LAN モードで loopback 以外の特定のアドレスだけを握る先客〔Windows〕）を書いた。設計伝達レポート §4 にも |
| 再低-3 | **採用** | `port_probe.go` に「2 つの確かめが拾う先客」の表を置き、どちらも外さないこと ・各々にテストがあることを書いた |
| 再低-4 | **採用**（記録） | 起動の遅れの前提（Windows の拒否の遅さ）が未計測であることを注記 ・完了報告 ・設計伝達レポートに書いた。Windows の再確認の手順で、起動の体感を見てもらう |
| 要反映 1〜10 | **採用** | 完了報告 §11 ・設計伝達レポート（冒頭の表 ・§1-1 ・§4 ・§6）へ反映する。要反映 10（§J の原稿）は、取り込まない指摘が無いため該当なし |
