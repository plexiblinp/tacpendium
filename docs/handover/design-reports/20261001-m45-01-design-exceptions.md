# 設計伝達レポート（例外レポート） — `M45-01`（起動 ・配線 ・終了）

| 項目 | 内容 |
|---|---|
| 対象 | 親チャット（設計卓） |
| 発信 | 製造担当 Claude Code（2026-10-01。`/ipf M45-01` と同じセッションの中で作成） |
| 指示書 | `docs/instructions/M45-01-startup-wiring-and-shutdown.md` v1.0.0 |
| 実装コミット | ブランチ `claude/m45-01-startup-wiring-and-shutdown`（**detached HEAD で始まったため、開発者の指示で `git branch` で作り、コミットごとに `git branch -f` で進めた**＝D-1075 の手順 −1 の実例。followup `cloud-session-detached-head`）／ 着手基点 `829f2b6`。`e10e859` 読み口 ・nil の警告 ／ `c944f91` `wireServices` ・スモーク ／ `3269cf5` シグナル ／ `483ee40` 否定形確認 ／ `b84e27a` レビュー取り込み ／ ほかに完了報告 ・レビュー報告のコミット。本レポートと同じ手番で `claude/` ブランチへ push する |
| 関連 | 完了報告 `docs/progress/M45-01-completion-report.md` ／ レビュー `docs/progress/m45-01-review.md` |
| レビュー集計 | 高 3 / 中 2 / 低 6 ＝ 全 11 件 ・採用 9 / 不採用 2（低-1 ・低-4）・「高」の不採用 0 件 ・再レビューの往復 0 回（上限 2） |
| CHANGE / マイグレ / 依存 | CHANGE 自採番 0 ／ マイグレ 0 本 ／ 新規依存 0 件 ／ スキーマ ・API ・画面の変更 0 ／ `docs/design/` ・`followup-backlog.md` の差分 0 |
| Plan の承認 | 2026-10-01。§9.4-1＝「警告して続行 (推奨)」／ §9.4-2＝「トレイ終了と同じ (推奨)」 |

本書は ①独自確定仕様 ②契約違反の独自判断 ③製造判断 ④残課題 に絞る。指示書どおりに実施した部分は割愛する。

- §2 は 0 件。
- 最重要は §1-1（`DES-002` §(f)「終了の経路——トレイのみ」に呼び手が 1 つ増えた）と §4-1（Windows の手動確認の依頼）。

---

## §1 製造が独自に確定した実装仕様（DES 反映が要るもの）

### §1-1 シグナルでの停止（`DES-002` の (f) 終了の経路）

`DES-002`（`docs/design/02-architecture.md` L157〜159）は「**共通の終了処理**（`Shutdown(5s)` → アイコン削除。冪等）**は在るが、呼び手はトレイの『終了』1 つだけである**」と書く。本サブで**呼び手が 2 つになった**（指示書 §1.2-6 ・§4.4 の要求どおり。§2 ではない）。

| 面 | as-built |
|---|---|
| 受けるもの | `os.Interrupt` ・`syscall.SIGTERM`（`cmd/tacpendium/signal.go` の `shutdownSignals`） |
| 捕捉の開始 | **待ち受けの直前**（`runOnce` の `runResident` 呼び出しの直前）。それより前（マイグレ等の起動の途中）は従来どおり Go の既定の即時終了 |
| 止め方 | **トレイの「終了」と同じ関数**（`quitApp`＝再起動の要求を取り消す → `quit`）。**確認のダイアログは出さない。** `quit` は `sync.Once` で冪等なので、トレイの「終了」と同時でも二重には止まらない。止まった後は `runOnce` の `defer` が変更監視の接続 → DB の順に閉じ、`main` は再起動せずに終わる |
| 2 度目のシグナル | 1 度目を受けた時点で捕捉をやめる（`signal.Stop`）。⇒ 2 度目は Go の既定の即時終了（`Shutdown` が詰まったときの逃げ道） |
| 周回の境界 | 周回（アプリ内リストアの再起動）ごとに捕捉と監視の goroutine を止める |
| Windows | Go のランタイムがコンソールの事象を変換する（Ctrl-C ・Ctrl-Break → `os.Interrupt`、窓を閉じる ・ログオフ ・シャットダウン → `SIGTERM`）。**配布ビルド（`-H=windowsgui`）にはコンソールが無いので来ない**（従来どおりトレイ ・WM_QUIT の経路だけ）。⇒ 効くのは開発時のコンソール版と Linux ・macOS |
| HTTP | **停止用のルートは足していない**（`D-834` の「作らない理由」＝LAN の他端末から止められる口、には当たらない） |

- 根拠: `cmd/tacpendium/signal.go` ／ `cmd/tacpendium/main.go` の `notifyShutdownSignals` から `return runResident` まで ／ テスト `TestRunOnce_SIGTERMStopsLikeTrayQuitAndClosesDB`（Linux で本番の `runOnce` を起動し、自プロセスへ SIGTERM を送る。`runOnce` が nil で返る ・再起動の要求が残らない ・待ち受けが閉じる ・DB の `-wal` が消える）・`TestWatchShutdownSignals_*`。
- ⇒ **`DES-002` の (f) を**「呼び手はトレイの『終了』と、**Ctrl-C ・SIGTERM（コンソールの在るビルドと Linux ・macOS）の 2 つ**。シグナルはトレイの『終了』と同じ手順（確認なし ・再起動の要求を取り消す）で止め、2 度目のシグナルは即時終了。停止用の HTTP ルートは作らない」**へ改めてほしい。** 同じ節の表 #6 の行は不変。

### §1-2 依存が nil のまま生成されたときの警告（§9.4-1＝警告して続行）

| 面 | as-built |
|---|---|
| 文言 | `injected dependency is nil; the feature that relies on it is silently disabled`（定数 `internal/service/depcheck.NilDependencyMessage`）。属性 `service=` ・`dependency=`。WARN |
| 出る時点 | 各サービス ・ハンドラの**生成時**に 1 行。**動作は変えない**（従来どおり黙って縮退する） |
| 対象の 16 本 | 既定プリセット ID の読み口 ×5（combo ・setup ・punishfinder ・punishlist ・preset）／ preset の `notationSvc` ／ combo の `setupSvc` ／ config の `presetExists` ・`onDefaultPresetChanged` ／ combo ハンドラの `notationSvc` ・`setupSvc` ／ preset ハンドラの `rebuildRecipeCache` ／ 検証の依存＝combo の `validDeps.CharacterRepo` ・`MoveRepo` ・`ComboRepo`、setup の `validDeps.MoveRepo` |
| 本番の配線で 0 件であることの固定 | `cmd/tacpendium/wiring_test.go` `TestWireServices_NoNilDependencyWarnings`（破壊確認 2 本＝punishlist へ nil ／ combo ハンドラの notation へ nil で赤） |

- ⇒ 設計書に書くかは設計卓の判断。書くなら、`DES-002` の起動の節（または SUPP-001 §5.2 の DI の注記）に「**nil 可の依存は生成時に警告を出す（起動は止めない）。本番の配線で警告 0 件をテストが固定する**」を 1 行。

### §1-3 内部の構造（設計書の反映は不要の見込み。as-built の記録として）

- **DI の組み立ての置き場が `cmd/tacpendium/wiring.go` の `wireServices` へ移った**（`main.go` の `runOnce` からの移設。ルートの登録 ・リスナ ・トレイは `main.go` に残る）。設計書・引き継ぎ書に「DI は main.go」と書いた行があれば失効している。**派生資料の `docs/handover/code-facts.md` は製造が再生成していない**（`D-979`）。
- **`configsvc.Service` に `DefaultPresetID() int64` を足した**（`Update` と同じ mutex の下で読む）。既定プリセット ID を各サービスへ渡す読み口はこれ 1 つ。内部のインタフェースであり、API の契約は不変。

## §2 契約・設計に反する独自判断

なし。

## §3 製造の判断

### §3-1 開発者へ確認して確定した点

| 事項 | 決定 |
|---|---|
| §9.4-1 nil の依存 | 警告して続行。候補は (a) 起動時に止める（各サービスの生成をエラーを返す形へ変える。呼び出し側と多数のテストへ波及）／ (b) 警告して続行、の 2 つを示した |
| §9.4-2 シグナルの止め方 | トレイの「終了」と同じ手順（確認なし ・再起動の要求を取り消す）。2 度目は既定の即時終了 |
| 作業ブランチ | 開発者の指示で `claude/m45-01-startup-wiring-and-shutdown` を作った（`checkout` ・`switch` は使っていない） |

### §3-2 推測で進めた点（指示書 §9.2 の許容範囲）

- **関数 ・型 ・パッケージ ・テストの名前**（`wireServices` ・`appServices` ・`depcheck` ・`TestWireServices_*` 等）。
- **警告の置き場を各サービスの `New` にした**（`wireServices` で検査すると、自分で渡したリテラルを自分で検査するだけになるため）。
- **`depcheck` を `internal/service/` 直下に置いた**（レビュー低-4 で置き場の再考を提案された。不採用にした理由は §4-4）。
- **configService の生成位置を各サービスより前へ動かした**（読み口を渡すため。`NewService` は副作用を持たない）。

## §4 設計担当が未把握の残課題・申し送り

- **§4-1 Windows の手動確認の依頼**（指示書 §3.3-5。クラウドの環境では確かめられない）。**★2026-10-01 追記: 開発者が 1〜4 をすべて確かめ、問題なし**（完了報告 §13。確認 4 の 1 回目は本ブランチより古い exe を使ったため、M42-02 の「DB が新しい」の判定で起動が止まった。本ブランチから作り直すと問題なし。本サブの不具合ではない）。**開発時のコンソール版**（`go run ./cmd/tacpendium` 等）で次を確かめてほしい。
  1. Ctrl-C で、ログに `shutdown signal received` と `shutting down` が出て、プロセスが正常に終わる。
  2. 止まった直後にもう一度起動でき、データが残っている。
  3. **コンソールの窓を閉じるボタン**で止めたとき。**Windows がハンドラに与える猶予は約 5 秒で、`shutdownTimeout` も 5 秒である。** `Shutdown` が時間いっぱいかかると、DB を閉じる前にプロセスが切られうる（レビュー低-5）。ログの最後の行と、次回の起動が正常であることを見てほしい。
  4. **配布ビルド（`-H=windowsgui`）の挙動が変わっていない**（トレイの「終了」・ログオフで従来どおり止まる）。
- **§4-2 followup の更新（既存行。いずれも閉じる候補）**。根拠はすべて完了報告 §1 ・§5。
  - `preset-config-unsynchronized-read` → 解決（`M45-01`。`configsvc.Service.DefaultPresetID`。`-race` の並行テスト 2 本と破壊確認 B3）
  - `di-injection-missing-detection` → 解決（`internal/service/depcheck` の警告 ＋ `TestWireServices_NoNilDependencyWarnings`）
  - `val-dup-adapter-wiring-unobserved` → 解決（`TestWireServices_DuplicateAdaptersAreProductionTypes`。破壊確認 B1）
  - `user-session-store-placement-untested` → 解決（`TestWireServices_UserSessionStoreIsWired`。周回ごとに別の置き場であることも見る）
  - `main-lacks-graceful-shutdown` → 解決（§1-1。Windows の実機も §4-1 の手動確認で確認済み）
  - `cloud-env-cannot-start-lan-mode` ・`m24-refactoring-proposal-comment-cleanup` は本サブで扱っていない（指示書 §1.3。設計卓が台帳で決める）
- **§4-3 新規登録の候補: `race-full-run-exceeds-default-timeout`**
  - 何が起きるか: `go test -race ./...` を既定のタイムアウト（10 分）で回すと、`internal/infra/migration` が `panic: test timed out after 10m0s` で FAIL する（DATA RACE は 0 件）。
  - 根拠: 完了報告 §6。単独でも 714〜727 秒かかる。本サブは同パッケージに触れていない。
  - 割付の候補と理由: 改善レーン。`rules-work-map` §2.2 か `Makefile` に `-race` のターゲット（`-timeout 45m` 付き）を置くか、指示書が `-race` を求めるときの書き方を playbook に足す。次に `-race` を求める指示書でも同じ赤を踏むため。
- **§4-4 レビュー低指摘の繰越（不採用 2 件）**
  - 低-1（各サービスの実際の読みの経路を並行で回す）: 不採用。サービスが持つ読み口は非公開のフィールドであり、範囲（配線の観測）を超える。**新規登録の候補 `wiring-per-service-reader-unobserved`**＝`wiring.go` で 1 つのサービスにだけ別の読みを渡す退行は、どのテストも赤にしない（根拠＝`cmd/tacpendium/wiring_test.go` は `appServices.defaultPresetID` のフィールドを見る）。割付は改善レーン（急がない。`defaultPresetID` は 1 つの変数で全サービスへ渡している）。
  - 低-4（テストのログに WARN が出る雑音 ・`depcheck` の置き場）: 不採用。雑音は `-v` と失敗時だけに出る。`internal/api` は既に `internal/service` へ依存しているので、置き場で依存の向きは増えない。置き場を変えたいなら設計卓の判断。
- **§4-5 新規登録の候補: `route-registration-unobserved`**（レビュー低-6）。`main.go` の `RegisterRoutes` 群は Go のテストで観測されておらず、1 行消しても E2E でしか落ちない。本サブの「共通の根」（本番の配線を通るテストが無い）の残り。割付は改善レーン。

## §5 参考（触れていない＝不変の証跡）

- スキーマ ・マイグレ ・API の経路 ・DTO ・画面の差分 0（`git diff --stat 829f2b6 -- migrations/ web/` は空）。
- `runResident` の署名と `tray_test.go` は不変。
- `docs/design/` ・`docs/handover/followup-backlog.md` ・`go.mod` の差分 0。
- E2E 全数は基準値と同数（456 passed。完了報告 §3-6 ・§6）。

## §6 CHANGE 起票のたたき台（設計担当向けチェックリスト）

- [ ] `DES-002` の (f) 終了の経路（L157〜159）を §1-1 の as-built へ改める。シグナルという振る舞いの変化があるので、CHANGE で起票するかは設計卓の判断（指示書の見込みは「なし」）。
- [ ] （任意）§1-2 の nil の依存の警告を、`DES-002` の起動の節か SUPP-001 の DI の注記へ 1 行。
- [ ] 番号は起票時に registry で採番する（本サブは採番していない）。マイグレは新規作成していない。

## §7 教訓（retrospective 行き）

親は本節を読まなくてよい（宛先は `retrospective-log` へのバッチ反映。実施者は設計担当）。

- **§7-1 コードを別のファイルへ移すときは、移した先を指していた注記を `grep` で全数拾う。** 本サブは DI を `main.go` から `wiring.go` へ移したが、ほかのパッケージのテストと本体に「本番配線(cmd/tacpendium/main.go)」が 7 か所残り、レビューで高-2 として見つかった。指示書 §4.5 の否定形確認は「設定は main から直接読んでよい」だけを対象にしていたため、**移設で生まれたもう 1 つの撤回した前提**（「DI は main.go に在る」）が走査から漏れた。⇒ 否定形確認の対象は、指示書が名指ししたものに加えて、**製造が自分で下した構造の変更（移設 ・改名）から生まれる前提**も数える。
- **§7-2 「全数」を数える走査式は、受け手の名前で絞らない。** 着手時の nil の依存の走査式が `if s\.` に限られていたため、ハンドラ（`h.`）と検証（`deps.`）の 7 本が漏れた（レビュー中-1）。⇒ 走査式に受け手の名前を書くときは、その名前が全数を覆う理由を書く。書けないなら絞らない（製造 CLI の「`--include` を絞るなら理由を書く」と同型）。
- **§7-3 `-race` の全数は既定のタイムアウトで回すと赤になる**（§4-3）。指示書が `go test -race` を求めるときは、タイムアウトを延ばしたコマンドを書くこと。また、E2E と同時に回すと時間がさらに延びる。
