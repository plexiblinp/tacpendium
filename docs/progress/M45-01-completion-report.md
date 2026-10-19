# M45-01 完了報告：起動 ・配線 ・終了（本番の配線を通るテストを置き、設定の競合 ・nil の依存 ・シグナルでの停止を直す）

| 項目 | 内容 |
|------|------|
| 指示書 | `docs/instructions/M45-01-startup-wiring-and-shutdown.md` v1.0.0 |
| 実行 | `/ipf M45-01`（`implement_plan_full`）。Plan Mode で §3.3 の実査を示し、§9.4 の 2 点を開発者が選んでから実装した |
| 着手基点 | `829f2b6`（detached HEAD で始まった。開発者の指示で `claude/m45-01-startup-wiring-and-shutdown` を `git branch` で作り、切り替えずにコミットごとに `git branch -f` で進めた＝D-1075 の手順 −1） |
| 実施日 | 2026-10-01 |
| 段 | 段 (ii)（Go のサービス層 `internal/service/` と `cmd/` に触れた） |
| スキーマ ・API ・画面 | **変更なし** |
| マイグレ | 消費なし |
| 新規依存 | なし（`go.mod` ・`web/package.json` の差分 0） |
| CHANGE | 起票しない（指示書の見込みどおり）。**★設計書に書くべき振る舞いの変化が 1 つある**（シグナルでの停止＝`DES-002` 159 行目。§7 ・設計伝達レポート §1） |

---

## 1. 要約

- **設定の読み（§1.2-1）**: `configsvc.Service` に `DefaultPresetID()` を足した（`Update` と同じ `s.mu` の下で読む）。各サービスへ注入する既定プリセット ID の読み口を、`cfg.Defaults.PresetID` を mutex の外から読むクロージャからこれへ置き換えた。**`go test -race` で競合が出ないこと、元の形へ戻すと DATA RACE で赤になることを示した**（§5.1 B3）。
- **nil の依存（§1.2-2・§9.4-1＝警告して続行）**: 新規パッケージ `internal/service/depcheck` を置き、nil 可の依存 **16 本**（着手時の実査で 9 本、レビュー中-1 で 7 本を追加）が nil で渡されたら**生成時に警告を 1 行**出す。動作は変えない。
- **起動のスモーク（§1.2-3〜5）**: `runOnce` の DI 組み立てを `cmd/tacpendium/wiring.go` の `wireServices` へ移設し、`wiring_test.go` が本番の配線をそのまま通す。確かめること＝nil の依存の警告 0 件 ／ 重複検査アダプタが本番の型 ／ 利用者のセッションの置き場 ／ 既定プリセット ID の読み口が設定の更新に追随し、並行でも競合しない。**破壊確認 3 本**（§5.1）。
- **シグナル（§1.2-6・§9.4-2＝トレイの「終了」と同じ手順）**: `cmd/tacpendium/signal.go`。待ち受けの直前から `os.Interrupt` ・`SIGTERM` を捕捉し、1 度目でトレイの「終了」と同じ関数（再起動の要求を取り消す → `quit`）を呼ぶ。`quit` は `sync.Once` で冪等なので二重には止まらない。1 度目で捕捉をやめ、2 度目は Go の既定の即時終了に戻る。Linux で `runOnce` を実際に起動して SIGTERM を送り、正常に返ること・DB が閉じることを確かめた（破壊確認 2 本）。

## 2. 開発者の選択（Plan の承認の引用）

Plan の末尾で §9.4 の 2 点を選択肢で示し、開発者が次を選んだ（2026-10-01）。

| 問い | 開発者の回答 |
|---|---|
| §9.4-1: 依存（既定プリセット ID の読み口など 9 本）が nil のまま起動したとき、どうしますか？ | 「**警告して続行 (推奨)**」 |
| §9.4-2: SIGINT・SIGTERM を受けたときの止め方は、この形でよいですか？ | 「**トレイ終了と同じ (推奨)**」（確認ダイアログ無し・再起動の要求は取り消す・2 回目のシグナルは既定の即時終了。Windows はコンソール版の Ctrl-C を手動確認） |
| この計画で実装に入ってよいですか？ | 「**承認する**」 |

## 3. 着手前の確認の結果（指示書 §3.3）

1. **§1.2 の 6 行は HEAD `829f2b6` でもすべて成り立っていた**（報告の観測 commit `79ef198` 以降も変わっていない）。
   - `main.go:421` `defaultPresetID := func() int64 { return cfg.Defaults.PresetID }`
   - nil で空文字を返す分岐＝`combo/service.go:505,576` ・`setup/service.go:822` ・`punishfinder/service.go:145` ・`punishlist/service.go:177`
   - アダプタの配線＝`main.go:401,469`。`cmd/tacpendium/*_test.go` からの観測 0 件
   - `usersessionsvc.New` は `main.go:458`。観測 0 件
   - `os/signal` の使用 0 件
2. **切り出し**: DI の組み立て（旧 `main.go:396–492`）と configService の生成（旧 `:561–573`）を `wireServices` へ移した。ルートの登録 ・リスナ ・トレイは `runOnce` に残した。**唯一の差は configService の生成位置が前へ動いたこと**（既定プリセット ID の読み口を各サービスへ渡すため。`NewService` は副作用を持たない）。
3. **mutex の外の読みの全数**: **配信が始まった後に走る読みは `defaultPresetID` の 1 か所だけ**。`runOnce` に残る `cfg.Server.*` ・`cfg.Logging.*` の読みと `cfg.Server.Port = actualPort` の書き込みは、すべて HTTP の待ち受けを始める前の単一 goroutine で一度だけ走る。⇒ 並行する書き手が居ないので残した（`main.go` の当該行に注記）。他のパッケージで `*config.Config` を握るのは configsvc だけ（`grep -rn "\*config.Config\|\*appconfig.Config" --include=*.go internal cmd`）。
4. **nil 可の依存の全数（本番で注入しているもの）＝着手時の実査で 9 本 → レビュー中-1 で 16 本へ訂正**: `defaultPresetID` ×5（combo ・setup ・punishfinder ・punishlist ・preset）／ preset の `notationSvc` ／ combo の `setupSvc` ／ config の `presetExists` ・`onDefaultPresetChanged`。走査は `grep -rnE "if s\.[a-zA-Z]+ (==|!=) nil" --include=*.go internal/service internal/api`（`_test.go` を除く）。intake の `collided` はパッケージ内で固定値を入れるため数えない。`setup/restore.go:294` は setup の `defaultPresetID` と同じ依存である。
   - **★この走査式は受け手が `s.` のものしか拾わず、数え漏れがあった**（レビュー中-1）。漏れていたのは次の 7 本で、同じ警告を足した。
     - ハンドラ 3 本＝combo ハンドラの `notationSvc` ・`setupSvc`、preset ハンドラの `rebuildRecipeCache`
     - 検証の依存 4 本＝combo の `validDeps.CharacterRepo` ・`MoveRepo` ・`ComboRepo`、setup の `validDeps.MoveRepo`
   - 取り込みで使った走査式＝`grep -rnE "if (h|s|d|deps)\.[a-zA-Z.]+ (==|!=) nil|if [a-zA-Z]+\.[A-Z][a-zA-Z]*Repo (==|!=) nil" --include=*.go internal/api internal/service/validation`（`_test.go` を除く）。
5. **シグナルの案**: §1 のとおり。Windows は Go のランタイムがコンソールの事象を変換する（Ctrl-C ・Ctrl-Break → `os.Interrupt`、窓を閉じる ・ログオフ ・シャットダウン → `SIGTERM`）。配布ビルド（`-H=windowsgui`）にはコンソールが無いので、これらは来ない（既存の WM_QUIT の経路だけ）。**クラウドの環境では Windows で確かめられない**ので、手動確認を設計伝達レポート §4 で依頼する。
6. **E2E の基準値**: ソースに手を入れる前に前景の手順として回し終えた。

```bash
make e2e > e2e-baseline.txt 2>&1; echo "EXIT=$?"
```

```
EXIT=0
  456 passed (12.0m)
```

## 4. 実装

| ファイル | 変更 |
|---|---|
| `internal/service/config/service.go` | `Service` に `DefaultPresetID()` を足し、実装を `s.mu` の下に置いた。`NewService` で `presetExists` ・`onDefaultPresetChanged` の nil を警告する |
| `internal/service/depcheck/depcheck.go`（新規） | `WarnIfNil(service, dependency, isNil)` と文言の定数 `NilDependencyMessage`。文言を 1 か所に置くのは、スモークテストがこの文言で数えるため |
| `internal/service/{combo,setup,punishfinder,punishlist,preset}/service.go` | 生成時に `depcheck.WarnIfNil`（動作は不変。combo ・setup は検証の依存も見る＝中-1） |
| `internal/api/{combo,preset}/handler.go` | 生成時に `depcheck.WarnIfNil`（中-1） ／ preset は失効した「main.go」の注記 2 か所を直した（高-2） |
| `internal/service/{combo,setup,comboio}/*_test.go` ・`combo/service.go:1979` | 失効した「本番配線(cmd/tacpendium/main.go)」の注記を `wiring.go` へ直した（高-2） |
| `cmd/tacpendium/wiring.go`（新規） | `appServices` と `wireServices`（`runOnce` からの移設。コメントも移設し、既定プリセット ID の注記を新しい読み口へ直した） |
| `cmd/tacpendium/main.go` | `wireServices` の呼び出しへ置き換え ／ シグナルの捕捉 ・監視を `runResident` の直前に置き、トレイの「終了」と同じ `quitApp` を共有 ／ 未使用になった import の削除 |
| `cmd/tacpendium/signal.go`（新規） | `shutdownSignals` ・`notifyShutdownSignals`（やめる関数は冪等）・`watchShutdownSignals` |
| `internal/api/config/handler_test.go` | `mockService` へ `DefaultPresetID()` を足した（インタフェースの追加に追随） |
| `internal/service/preset/service.go` ・`default_preset_test.go` | §9 の否定形確認で直した注記と、テストの注入の形 |

- **テストの名前 ・`wireServices` ・`appServices` ・`depcheck` の名前は推測で置いたもの**（指示書 §9.2）。

## 5. 足したテスト（指示書 §5）

| 対象 | テスト | 在る条件 ／ 無い条件 |
|---|---|---|
| 設定の読み | `internal/service/config/default_preset_test.go` `TestService_DefaultPresetID_ConcurrentWithUpdate`（`Update` と `DefaultPresetID` を 200 回ずつ並行。`-race`） ／ `cmd/tacpendium/wiring_test.go` `TestWireServices_DefaultPresetIDNoRaceWithConfigUpdate`（**本番の配線で注入した読み口**を `configService.Update` と並行。`-race`） | — |
| nil の依存 | `depcheck_test.go` `TestWarnIfNil_WarnsOnlyWhenNil` ／ `config/default_preset_test.go` `TestNewService_WarnsOnNilDependencies` | **両方**（nil → 警告 ／ 揃っている → 警告なし） |
| 起動のスモーク | `wiring_test.go`: `TestWireServices_NoNilDependencyWarnings` ／ `_DuplicateAdaptersAreProductionTypes` ／ `_UserSessionStoreIsWired`（周回ごとに別の置き場であることも見る）／ `_DefaultPresetIDFollowsConfigUpdate` | — |
| シグナル | `signal_test.go`（単体 2 本＝1 度だけ止める ・捕捉をやめる ／ 周回が終われば何もせず抜ける。★3 本目の「やめる関数は冪等」はアサーションが無かったので、レビュー低-3 で取り除いた）／ `signal_unix_test.go` `TestRunOnce_SIGTERMStopsLikeTrayQuitAndClosesDB`（`//go:build !windows`。`t.Chdir` で使い捨ての場所へ寄せて**本番の `runOnce` を起動**し、`/api/health` の応答を待って自プロセスへ SIGTERM → `runOnce` が nil で返る ・再起動の要求が残らない ・待ち受けが閉じる ・`-wal` が消える＝DB が閉じた） | — |

### 5.1 破壊確認（壊して赤を確かめ、直後に退避したコピーから戻した。`cmp` で一致を確認）

| # | 壊したもの | 結果（逐語） |
|---|---|---|
| B1 | `wiring.go` の `ComboRepo: &combosvc.ComboDuplicateAdapter{Repo: repo},` の行を消す | `--- FAIL: TestWireServices_DuplicateAdaptersAreProductionTypes` ／ `wiring_test.go:63: validDeps.ComboRepo = <nil>, want *combosvc.ComboDuplicateAdapter` |
| B2 | `punishlistsvc.New(punishRepo, defaultPresetID)` を `punishlistsvc.New(punishRepo, nil)` に | `--- FAIL: TestWireServices_NoNilDependencyWarnings` ／ `本番の配線で nil の依存が 1 本ある` ／ `... service=punishlist dependency=defaultPresetID` |
| B3 | `defaultPresetID := configService.DefaultPresetID` を着手前の `func() int64 { return cfg.Defaults.PresetID }` に戻す（`-race`） | `WARNING: DATA RACE` ／ `race detected during execution of test` ／ `--- FAIL: TestWireServices_DefaultPresetIDNoRaceWithConfigUpdate` |
| B4 | `signal.go` の `signal.Notify(ch, shutdownSignals...)` を消す | `signal: terminated` ／ `FAIL github.com/plexiblinp/tacpendium/cmd/tacpendium`（SIGTERM がテストのプロセスを終わらせる） |
| B5 | `main.go` の `defer` の `sqlDB.Close()` を呼ばない形にする | `--- FAIL: TestRunOnce_SIGTERMStopsLikeTrayQuitAndClosesDB` ／ `signal_unix_test.go:88: signal-test.db-wal が残っている(err=<nil>)。DB が閉じられていない` |
| B6（取り込み後） | `wiring.go` の `combohandler.NewHandler(comboService, notationSvc, setupService)` の notation を `nil` に | `--- FAIL: TestWireServices_NoNilDependencyWarnings` ／ `本番の配線で nil の依存が 1 本ある` ／ `... service="combo handler" dependency=notationSvc` |

## 6. 段 (ii) のテスト（逐語。レビュー取り込み後の最終）

**取り込みのコミット `b84e27a` のソースで、4 本を直列に回した**（`-race` が他と並ぶと遅くなるため）。出力はファイルへ全量を落とし、パイプを挟まずに判定した。

```bash
make test-go-debug > f-go-debug.txt 2>&1; echo "test-go-debug EXIT=$?"
make test-web > f-web.txt 2>&1; echo "test-web EXIT=$?"
make e2e > f-e2e.txt 2>&1; echo "e2e EXIT=$?"
go test -race -count=1 -timeout 45m ./... > f-race.txt 2>&1; echo "race EXIT=$?"
```

```
test-go-debug EXIT=0
test-web EXIT=0
e2e EXIT=0
race EXIT=0
```

| 対象 | 失敗件数の数え方 | 結果 |
|---|---|---|
| Go（debug タグ。`make test-go` の上位集合） | `grep -cE "^--- FAIL\|^FAIL" f-go-debug.txt` ／ `grep -c "^ok" f-go-debug.txt` | `0` ／ `67` |
| Go `-race` | `grep -cE "^--- FAIL\|^FAIL" f-race.txt` ／ `grep -c "WARNING: DATA RACE" f-race.txt` ／ `grep -c "^ok" f-race.txt` | `0` ／ `0` ／ `66`（`ok github.com/plexiblinp/tacpendium/internal/infra/migration 714.470s`） |
| Vitest | `Test Files` ・`Tests` 行 | `Test Files  252 passed (252)` ／ `Tests  3315 passed (3315)` |
| E2E | `grep -cE "✘" f-e2e.txt` ／ 末尾 | `0` ／ `456 passed (11.2m)`（基準値 §3-6 の `456 passed` と同数） |

- **★`-race` の全数は既定のタイムアウト（10 分）では赤になる。** 取り込み前に既定のまま回したときは、`internal/infra/migration` が `panic: test timed out after 10m0s` で FAIL した（そのとき DATA RACE は 0 件。走っていたのは `TestRun_M4305_IntakeNeverSwitchesToAnotherMove (6s)` で、固まったテストではない）。このパッケージは `-race` だと単独でも 714〜727 秒かかる（単独で回し直したときは `ok ... 727.132s`）。**本サブは `internal/infra/migration` に触れていない**（§10）。⇒ 最終の値は `-timeout 45m` 付きで取った。設計伝達レポート §4 の申し送り。

### 6.1 常設の検査

Phase D（索引行 ・設計伝達レポート）の後に回した。`docs/process/rules-machine-checks.md` の表の全数から、リリース系の 4 本（`check-release-archive.sh` ・`check-release-extraneous.sh` ・`check-manual-images.sh` ・`check-dist-readme.sh`）を除いた 16 本で、1 本目は `check-artifact-integrity.sh`。

```bash
for c in artifact-integrity browser-storage-keys completion-report-md-emphasis derived-docs doc-inventory doc-refs enum-sync followup-backlog import-order instruction-format md-emphasis migration-license progress-log-index public-snapshot stop-discipline third-party-attribution; do bash scripts/check-$c.sh > chk-$c.txt 2>&1; echo "check-$c EXIT=$?"; done
```

```
check-artifact-integrity EXIT=0
check-browser-storage-keys EXIT=0
check-completion-report-md-emphasis EXIT=0
check-derived-docs EXIT=0
check-doc-inventory EXIT=0
check-doc-refs EXIT=0
check-enum-sync EXIT=0
check-followup-backlog EXIT=0
check-import-order EXIT=0
check-instruction-format EXIT=0
check-md-emphasis EXIT=0
check-migration-license EXIT=0
check-progress-log-index EXIT=0
check-public-snapshot EXIT=0
check-stop-discipline EXIT=0
check-third-party-attribution EXIT=0
```

- `check-progress-log-index.sh` は、完了報告を置いた直後（索引行を足す前）は `EXIT=1`（`作業 ID m45-01 が … に現れない`）だった。索引行を足した後に `EXIT=0`（`結果: 違反なし`）へ変わった。
- この手番で新しく作った 3 ファイル（本報告 ・レビュー報告 ・設計伝達レポート）は、`bash scripts/check-md-emphasis.sh <path>` のファイル引数モードでそれぞれ `検出: 0 行`・`EXIT=0`。
- ★本節を書き終えた後に、完了報告を入力に取る 4 本（`check-progress-log-index` ・`check-completion-report-md-emphasis` ・`check-doc-inventory` ・本報告の `check-md-emphasis`）を回し直した。結果は付録。

## 7. ■ 併せて更新が要るもの

- **CHANGE 番号**: 消費なし。
- **マイグレ連番**: 消費なし。
- **版を上げた文書**: なし。
- **★設計書の記述と実装の差（設計卓へ）**: `docs/design/02-architecture.md` 159 行目「**共通の終了処理**（`Shutdown(5s)` → アイコン削除。冪等）**は在るが、呼び手はトレイの『終了』1 つだけである**」。⇒ 本サブでシグナル（Ctrl-C ・SIGTERM）が**2 つ目の呼び手**になった。設計書は製造が直さない（`AGENTS.md` §8）。**番号は振らず、設計伝達レポート §1 で報告する**（`D-293`）。
- **`docs-map.md`**: 再生成しない（設計卓が行う＝`D-979`。指示書 §7.4）。
- **`progress-log.md` の索引行**: 末尾へ追記した（Phase D）。
- **設計伝達レポート**: `docs/handover/design-reports/20261001-m45-01-design-exceptions.md` を作った（Phase D）。§1-1 に `DES-002` (f) との差、§4-1 に Windows の手動確認の依頼、§4-2 に followup 5 行の更新の候補を書いた。

## 8. 判断したこと（複数案と選定の理由）

1. **nil の警告の置き場**: (a) 各サービスの `New` で警告 ／ (b) `wireServices` で検査。**(a) を採った**。(b) は `wireServices` の中で自分が渡したリテラルを検査するだけになり、「nil を渡す行を書いた」ことを検出できない。(a) なら、どの経路で生成しても気付ける。文言は `depcheck` の定数 1 つに寄せ、スモークテストが数える。
2. **既定プリセット ID の読み口の形**: (a) `configsvc.Service` にメソッド ／ (b) スナップショットの構造体を返す。**(a) を採った**。既存の `Security()` と同じ形で、読む値は 1 つだけ。インタフェースの追加に伴い、テストの mock 1 か所に追随した。
3. **シグナルの監視を置く場所**: `runResident` の引数に足すのではなく、`runOnce` の `buildMenu` の中で `quitApp` を作って共有した。トレイの「終了」とシグナルが**同じ関数**を呼ぶ形にして、手順を 2 つに割らないため。`runResident` の署名と既存のテスト（`tray_test.go`）は変えていない。
4. **捕捉を始める時点**: 待ち受けの直前。それより前（マイグレ等の起動の途中）は従来どおり既定の即時終了。起動の途中の Ctrl-C を遅らせないため。
5. **DB が閉じたことの観測**: SQLite は最後の接続を閉じるとき WAL を書き戻して `-wal` を消す。⇒ `-wal` の不在で見る。B5 でこの観測が区別できることを確かめた。

## 9. 否定形確認（指示書 §4.5）

**撤回した前提**＝「設定の構造体は main から直接読んでよい」。走査したコマンド（`*.go` ・`*.ts` ・`*.tsx`。同じ概念がフロントに在りうるので絞らない）:

```bash
grep -rnE "\*config\.Config を|握る \*config|同ポインタ|最新値が読める|preset-config-unsynchronized-read|cfg を直接読|直接 cfg|cfg\.Defaults\.PresetID \}|config を関数で受け|クロージャを渡す|クロージャを注入|本クロージャ" --include=*.go --include=*.ts --include=*.tsx . > neg-scan.txt; wc -l < neg-scan.txt
```

結果は 17 行（本サブで書いた行を含む）。仕分け:

| 箇所 | 扱い | 理由 |
|---|---|---|
| `internal/service/preset/service.go:83-85`「main の握る *config.Config を読むクロージャを渡す。…同ポインタを書き換えるため…常に最新値が読める」 | **直した** | 失効（今は config サービスの読み口を渡す） |
| `internal/service/preset/default_preset_test.go:61-62`「★main.go と同じ形で注入する」＋ `env.cfg` を直接読むクロージャ | **直した** | 失効（本番と同じ `env.configSvc.DefaultPresetID` を注入する形へ合わせた） |
| 旧 `main.go:417-427`「本クロージャ」「configsvc.Update は同じ *config.Config を書き換えるため、常に最新値が読める」 | **直した**（`wiring.go` へ移したときに書き直した） | 失効 |
| `internal/service/config/service.go:84-86`（`Security()` の注記「cfg を直接読む形にすると Update と競合する」） | 残す | 前提を否定する側の記述であり、今も正しい |
| `cmd/tacpendium/main.go:445`「直接 cfg を読むと PUT /api/config の書き込みと競合する」 | 残す | 同上 |
| 本サブで書いた行（`wiring.go` ・`wiring_test.go` ・`config/service.go` ・`config/default_preset_test.go`） | — | 新しい前提で書いたもの |

**★もう 1 つの撤回した前提**＝「本番の DI の配線は `cmd/tacpendium/main.go` に在る」（本サブで `wiring.go` へ移したため。レビュー高-2 で指摘を受けて足した）。走査:

```bash
grep -rnE "main\.go|cmd/tacpendium\)" --include=*.go --include=*.ts --include=*.tsx internal cmd web/src > maingo-scan.txt; wc -l < maingo-scan.txt
```

結果は 22 行。

- **直した 7 か所**（DI を指していた）: `combo/service_test.go:56` ・`combo/setup_results_carry_test.go:43` ・`setup/service_test.go:43` ・`comboio/service_test.go:65` ・`combo/service.go:1979` ・`api/preset/handler.go:26` と `:49`
- **残した 15 行**: ルートの登録 ・ミドルウェアの順序 ・L-04 ・マイグレと `db.Open` の順 ・`config.Load` ・`WarnIfMisconfigured` を指しており、これらは今も `main.go` に在るので正しい。ほかに本サブで書いた行も含む。

## 10. 変更統計（レビュー取り込み後の最終）

ソースの面だけを数えた（`docs/` は本報告 ・レビュー報告 ・設計伝達レポート ・`progress-log` の 4 ファイルが Phase D で増える）。

```bash
git diff --stat 829f2b6 -- cmd internal
```

```
 cmd/tacpendium/main.go                             | 206 ++++--------------
 cmd/tacpendium/signal.go                           |  55 +++++
 cmd/tacpendium/signal_test.go                      |  59 +++++
 cmd/tacpendium/signal_unix_test.go                 | 124 +++++++++++
 cmd/tacpendium/wiring.go                           | 240 +++++++++++++++++++++
 cmd/tacpendium/wiring_test.go                      | 169 +++++++++++++++
 internal/api/combo/handler.go                      |   4 +
 internal/api/config/handler_test.go                |   2 +
 internal/api/preset/handler.go                     |   7 +-
 internal/service/combo/service.go                  |   9 +-
 internal/service/combo/service_test.go             |   2 +-
 internal/service/combo/setup_results_carry_test.go |   2 +-
 internal/service/comboio/service_test.go           |   2 +-
 internal/service/config/default_preset_test.go     |  92 ++++++++
 internal/service/config/service.go                 |  19 ++
 internal/service/depcheck/depcheck.go              |  32 +++
 internal/service/depcheck/depcheck_test.go         |  37 ++++
 internal/service/preset/default_preset_test.go     |  18 +-
 internal/service/preset/service.go                 |  11 +-
 internal/service/punishfinder/service.go           |   3 +
 internal/service/punishlist/service.go             |   3 +
 internal/service/setup/service.go                  |   4 +
 internal/service/setup/service_test.go             |   2 +-
 23 files changed, 922 insertions(+), 180 deletions(-)
```

- **新規のファイル（`signal*.go` ・`wiring*.go` ・`depcheck*` ・`config/default_preset_test.go`）は deletions 0**（`git diff --numstat 829f2b6 -- cmd internal`）。上書きで既存の行を消していない（`E-225`）。
- deletions のある既存のファイルは 9 本。`main.go` の 162 行は `wireServices` への移設（DI の組み立て ・configService の生成）と、未使用になった import。残りは注記の書き換え（各 1〜8 行）。**消えたテストは無い**——`signal_test.go` から取り除いたテスト（レビュー低-3）は本サブで足したもので、着手基点には無い。

## 11. レビューの取り込み

- レビュー報告書: `docs/progress/m45-01-review.md`（fresh subagent。往復 1 回）
- 指摘: **高 3 ／ 中 2 ／ 低 6**。採用 9（高-1〜3 ・中-1〜2 ・低-2 ・低-3 ・低-5 ・低-6）／ 不採用 2（低-1 ・低-4）。**「高」の不採用は 0 件。** 各指摘の採否と理由は、レビュー報告書の末尾の「取り込み結果（自動トリアージ）」に書いた。
- 取り込みのコミット: `b84e27a`。取り込みでソースを変えたので、§6 は取り込み後に回し直した値へ差し替えた。
- 再レビュー: 行わない（「高」はすべて採用して直したため）。

## 12. 設計伝達レポート §4 へ回す原稿

- **停止規律の対象は無い**（上限に達していない。未解消の「高」も無い）。
- §4 へ回すもの（停止時の記録ではなく、申し送り）: Windows の手動確認の依頼（低-5 を含む）／ 低-1 ・低-6 の改善の候補 ／ `-race` の全数で `internal/infra/migration` が既定の 10 分に収まらないこと。設計伝達レポートに書いた。

## 13. 開発者の手動確認（2026-10-01・追記）

設計伝達レポート §4-1 の依頼に対し、開発者が Windows で確かめた。確認の環境変数は `TACPENDIUM_DB_PATH=signal-test.db` と `TACPENDIUM_PORT=47400` で、普段のデータに触れないようにした。

| # | 確認 | 結果 |
|---|---|---|
| 1 | コンソール版の exe（`-tags=embed_web`、`-H=windowsgui` なし）で Ctrl-C | 問題なし |
| 2 | 止めた直後にもう一度起動できる ・データが残る | 問題なし |
| 3 | コンソールの「×」で止める（猶予 約 5 秒と `shutdownTimeout` 5 秒の兼ね合い＝レビュー低-5） | 問題なし |
| 4 | 配布版（`make build-windows`）のトレイの「終了」 | 問題なし（**作り直した exe で**） |

- **確認 4 の 1 回目は、配布版が起動しなかった。** 出た文面は「このデータは、新しい版の Tacpendium で使われています。この版では開けないため…」（`cmd/tacpendium/startup_schema.go:428`）。
  - 原因は、本ブランチより古いソースから作った exe を使ったことである。確認 1〜3 のコンソール版が `signal-test.db` をマイグレ 000014 まで上げていたので、それを知らない古い exe が、M42-02 の「DB が新しい」の判定で起動を止めた。空から作った DB には更新前のバックアップが無いので、戻すかを尋ねる版ではなく中止の文面になった。
  - 本ブランチから `make build-windows` で作り直すと、問題なく起動し、止まった。
  - 本サブは `migrations/` ・`startup_schema.go` を変えていない。この判定は仕様どおりに働いたものであり、本サブの不具合ではない。

---

## 付録：本報告を書き終えた後の再検査

```bash
for c in progress-log-index completion-report-md-emphasis doc-inventory; do bash scripts/check-$c.sh > z-$c.txt 2>&1; echo "check-$c EXIT=$?"; done
bash scripts/check-md-emphasis.sh docs/progress/M45-01-completion-report.md > z-mde.txt 2>&1; echo "check-md-emphasis(report) EXIT=$?"
```

```
check-progress-log-index EXIT=0
check-completion-report-md-emphasis EXIT=0
check-doc-inventory EXIT=0
check-md-emphasis(report) EXIT=0 検出: 0 行(ファイル指定のためベースライン比較を行わない)
```
