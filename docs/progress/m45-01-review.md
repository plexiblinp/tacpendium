# M45-01 レビュー報告書

| 項目 | 内容 |
|------|------|
| 対象指示書 | `docs/instructions/M45-01-startup-wiring-and-shutdown.md` v1.0.0 |
| チェックリスト | `docs/instructions/reviews/M45-01-review-checklist.md` v1.0.0 |
| 対象差分 | `git diff 829f2b6`（HEAD `97ccc96` ＋ 作業ツリー上の完了報告の未コミット分） |
| レビュー日 | 2026-10-01 |
| 担当 | 品質レビュー担当（コード変更なし） |

## 総評

最重要ゲートの 3 点（(1) 本番の配線を通る起動のスモークと破壊確認、(2) `-race` で競合なし、(3) シグナル以外で振る舞いが変わらない）は、コード上ではおおむね満たしている。`wireServices` への切り出しは移設に留まっている。`configsvc.NewService` は `cfg` のポインタを保持するだけなので、生成位置を前へ動かしても L-04 のポート書き換えは従来どおり反映される。シグナルの経路は、トレイの「終了」と同じ `quitApp` と `sync.Once` の `quit` を共有しており、二重に止まらない。
一方で、DI の置き場を `main.go` から `wiring.go` へ移したことで、「本番配線は `cmd/tacpendium/main.go`」という記述がコード中に 7 か所残っている。新しく書いた注記にも事実と食い違うものが 1 つある（高-1・高-2）。また、`-race` の全数は現時点で EXIT=1 のままで、回し直しの結果が未記入である（高-3）。nil 可の依存の「全数 9 本」は、走査パタンが `s.` 受け手に限られていたため、ハンドラ層と validation 層の分を数えていない（中-1）。

## 設計準拠性レビュー結果

| # | 観点（チェックリスト） | 評価 | 所見 |
|---|---|---|---|
| 1 | §1 設定の読み：`main.go` の直接の読みが同じ mutex の読み口に置き換わったか ／ 他の mutex の外の読み | ◎ | `configsvc.Service.DefaultPresetID()` は `s.mu` の下で読む（`internal/service/config/service.go:309-313`）。`wiring.go:145` で各サービスへ注入している。`main.go` に残った `cfg` の読み書きは、待ち受け開始前の単一 goroutine に限られる。`*config.Config` を握るのは configsvc だけであることを grep で確認した。補足として、`Update` は `s.mu` を保持したまま書き戻しと再計算のコールバックまで走る。このため、読み口は再計算が終わるまで待つ。ただし認証ミドルウェアが全要求で `Security()`（同じ mutex）を読んでいるので、待ちは着手前から在り、本サブで新しく生じたものではない |
| 2 | §1 `-race` の並行テスト | ○ | `TestService_DefaultPresetID_ConcurrentWithUpdate` と `TestWireServices_DefaultPresetIDNoRaceWithConfigUpdate` が在る。B3 で元の形に戻すと DATA RACE になることも示されている。レビュー担当が回した結果は下の「確認した実行」を参照。**ただし全数の `-race` は報告上 EXIT=1 のまま**（高-3） |
| 3 | §2 §9.4-1 の形（警告して続行）と、在る条件・無い条件の両方のテスト | ○ | `depcheck.WarnIfNil` で生成時に警告し、動作は変えていない。`depcheck_test` と `config/default_preset_test` は両方の条件を見ている。**ただし「全数 9 本」は数え漏れがある**（中-1） |
| 4 | §2 起動のスモークが本番の配線を通るか（プリセット ID ・アダプタの型 ・セッションの置き場） | ◎ | `wiring_test.go` は `wireServices` を使い捨ての DB でそのまま通す。3 点に加えて、設定の更新への追随と、周回ごとに別の置き場になることまで見ている |
| 5 | §2 破壊確認 | ◎ | 完了報告 §5.1 の B1〜B5 に逐語の出力がある。配線の 1 行（B1・B2）、読み口（B3）、シグナル（B4）、DB を閉じる（B5）のいずれも赤になる |
| 6 | §3 SIGINT ・SIGTERM でトレイの「終了」と同じ手順で止まる ／ 二重に止めない ／ DB が閉じる | ◎ | `quitApp`（`rs.cancel()` の後に `quit()`）を共有している。`quit` は `sync.Once`。1 度目で `signal.Stop` を呼ぶので、2 度目は既定の即時終了に戻る。周回の終わりには ctx を切って監視を止める。`TestRunOnce_SIGTERMStopsLikeTrayQuitAndClosesDB` で、本番の `runOnce` が nil で返り、`-wal` が消えることを確かめている |
| 7 | §3 Windows の手動確認を設計伝達レポート §4 に書いたか | 未判定 | 設計伝達レポートは Phase D で作る予定で、まだ無い（中-2） |
| 8 | §4 否定形確認（§4.5） | △ | 完了報告 §9 に「main から直接読んでよい」を前提にした記述の走査と仕分けがあり、残したものには理由が付いている。**ただし、同じサブで撤回したもう 1 つの前提「本番の DI 配線は `cmd/tacpendium/main.go` に在る」の走査が無く、失効した記述が残っている**（高-2） |
| 9 | §5 段 (ii) 全数 ＋ `-race` の逐語 ／ E2E の基準値を前景で取ったか | △ | `make test-go-debug` は EXIT=0・FAIL 0、`make test-web` は EXIT=0・252/3315 passed、`make e2e` は EXIT=0・✘ 0・456 passed（基準値 456 と同数）。基準値は前景で取っている（§3-6）。**`-race` の全数は EXIT=1（migration のタイムアウト）で、回し直しは「（回し直しの結果で埋める）」のまま**（高-3）。§6.1 の常設の検査も未記入（中-2） |
| 10 | §5 Plan の承認（§9.4 の 2 点）の引用 | ◎ | 完了報告 §2 に選択肢と回答の逐語がある |
| 11 | §5 `progress-log` の索引行 ／ `followup-backlog.md` ・`docs/design/` を編集していない | ○ | `git diff --stat 829f2b6` に `docs/design/`・`docs/handover/`・`go.mod`・`migrations/` は無い。progress-log の索引行は未追記（Phase D 予定。中-2） |
| 12 | §6 重大：スキーマ ・API ・`go.mod` の変更 | ◎ | どれも無い。API の DTO とルートも不変 |
| 13 | 新規ファイルの deletions（`E-225`） | ◎ | 新規ファイル（`signal*.go`・`wiring*.go`・`depcheck/*`・`config/default_preset_test.go`・完了報告）はいずれも deletions 0。既存ファイル `preset/default_preset_test.go` の `-8` は、`comboSvc` の生成を `configSvc` の後ろへ移しただけで、消えたアサーションは無い |

### 確認した実行（レビュー担当。ソースは変更していない）

```bash
go build ./... ; echo "build EXIT=$?"
go vet ./cmd/... ./internal/service/... ./internal/api/config/ ; echo "vet EXIT=$?"
```

```
build EXIT=0
vet EXIT=0
```

```bash
go test -count=1 ./cmd/tacpendium/ ./internal/service/config/ ./internal/service/depcheck/ ./internal/service/preset/ ./internal/api/config/
```

```
ok  	github.com/plexiblinp/tacpendium/cmd/tacpendium	14.535s
ok  	github.com/plexiblinp/tacpendium/internal/service/config	0.288s
ok  	github.com/plexiblinp/tacpendium/internal/service/depcheck	0.008s
ok  	github.com/plexiblinp/tacpendium/internal/service/preset	1.587s
ok  	github.com/plexiblinp/tacpendium/internal/api/config	0.023s
EXIT=0
```

```bash
go test -race -count=1 ./cmd/tacpendium/ ./internal/service/...   # ok 以外の行だけを表示
```

```
race EXIT=0   （ok 以外の行は 0 行）
```

`internal/infra/migration` の `-race` は回していない（製造が回し直し中であり、同時に回すと互いに遅くなるため）。

## 設計準拠性以外の指摘事項

1. **新しく書いた注記が事実と食い違う**（`cmd/tacpendium/wiring.go:111`）。「★configService の生成より前に置く——cfg を直接書くのはここが最後である(HTTP の開始前)。」とあるが、`cfg` を直接書く箇所は後にもう 1 つある。`runOnce` の L-04 の `cfg.Server.Port = actualPort` で、`wireServices` を呼んだ後に走る（`main.go` の「★M45-01: cfg を直接書いてよいのは…この区間だけである」の直下）。同じファイルの godoc（`wiring.go:89-90`）はその書き込みを正しく挙げている。⇒ 1 ファイルの中で矛盾している（高-1）。
2. **DI の置き場を `main.go` を指したままの記述**。アダプタの組み立て、config サービスの生成、`RecomputePresetCache` の注入はすべて `wiring.go` へ移ったが、次の記述は「`main.go`」のままである（高-2）。
   - `internal/service/combo/service_test.go:56` ／ `internal/service/combo/setup_results_carry_test.go:43` ／ `internal/service/setup/service_test.go:43` ／ `internal/service/comboio/service_test.go:65`：「本番配線(cmd/tacpendium/main.go)と同じくアダプタを挟む」
   - `internal/service/combo/service.go:1979`：「本パッケージ外(main.go)で組立てやすいように補助型を提供する」
   - `internal/api/preset/handler.go:26`：「先例＝main.go が config サービスへ同じ形で渡している」 ／ `:49`：「main.go は RecomputePresetCache を注入するだけ」
   - （ルートの登録やミドルウェアの順序を指す `internal/api/auth/handler_test.go:876`・`comboio/handler_test.go:409`・`middleware/boundary_test.go:83`・`notice/game_update.go:119`、および `config/service.go:135` の「cfg は main.go で config.Load」は、今も `main.go` に在るので正しい。直す対象から除く。）
3. **nil 可の依存の「全数」の走査が `s.` 受け手に限られていた**。完了報告 §3-4 の走査式は `if s\.[a-zA-Z]+ (==|!=) nil` だった。次のものはこの式に当たらず、数えられていない（中-1）。
   - `internal/api/combo/handler.go:653` `h.notationSvc == nil`（500 を返す）／ `:79,142,375` `h.setupSvc != nil`（セットプレイの同時登録・埋め込みを黙って飛ばす）
   - `internal/api/preset/handler.go` の `rebuildRecipeCache`（nil なら 501。godoc に「nil 可」とある）
   - `internal/service/validation/combo.go:175,201,362,523` と `internal/service/setup/validate.go:85` の `deps.* == nil`（検査を黙って飛ばす）。これらはスモークの `_DuplicateAdaptersAreProductionTypes` が非 nil を見ているので、観測そのものはされている。
   ⇒ 「9 本の全数」（完了報告 §3-4、`wiring_test.go:48` の注記）は事実より狭い。数えたうえで対象外にするなら理由が要る。
4. **並行のテストが、各サービスの実際の読みの経路を通っていない**。`TestWireServices_DefaultPresetIDNoRaceWithConfigUpdate` は `svcs.defaultPresetID`（`appServices` のフィールド）を読むだけである。たとえば `punishlistsvc.New(punishRepo, func() int64 { return cfg.Defaults.PresetID })` のように 1 つのサービスにだけ生の読みを渡す退行が起きても、このテストも `_NoNilDependencyWarnings` も赤にならない（低-1）。
5. **テストの終わり方**。`TestWireServices_DefaultPresetIDNoRaceWithConfigUpdate` は、更新の goroutine が走ったまま本体側で `t.Fatalf` する。失敗したときに限って次の 2 つが起きうる（低-2）。
   - goroutine が `t.Errorf` を呼ぶと、テスト終了後の Log として panic する。
   - `t.TempDir()` の後始末と `config.toml` の書き戻しが競合する。
6. **`TestNotifyShutdownSignals_StopIsIdempotent` にはアサーションが無い**。`signal.Stop` はもともと 2 回呼んでも安全なので、`sync.Once` を外してもこのテストは赤にならない。名前が示す性質を固定していない（低-3）。
7. **ログの雑音とパッケージの置き場**。既存のテストの多くは nil を渡して生成するため、`depcheck` の WARN が `slog` の既定の出力（stderr）へ出るようになった。`go test -v` や失敗したパッケージのログが読みにくくなる。また `internal/service/depcheck` はドメインのサービスではなく横断の補助であり、`internal/service/` 直下に置くと層の一覧に紛れる（低-4）。
8. **Windows のコンソールの閉じるボタン**。Windows はコンソールを閉じたとき（`CTRL_CLOSE_EVENT` → Go では `SIGTERM`）、ハンドラに既定で約 5 秒の猶予しか与えない。`shutdownTimeout` も 5 秒なので、`Shutdown` に時間を取られると DB を閉じる前にプロセスが切られうる。手動確認の項目に入れておくのがよい（低-5。N-3 のとおり、実機で確かめていないこと自体は指摘しない）。
9. **ルートの登録が観測されていない**（`main.go` の `RegisterRoutes` 群）。スモークは DI だけを見るため、ルートの登録行を 1 行消しても Go のテストは赤にならない（E2E では落ちうる）。指示書の範囲外だが、同じ「共通の根」の残りとして記録する（低-6）。

コーディング規約（`AGENTS.md` §4）について、エラーの wrap（`wireServices` の `fmt.Errorf("resolve default preset: %w", …)`）と、公開シンボル（`DefaultPresetID`・`WarnIfNil`・`NilDependencyMessage`）の godoc は揃っている。`console.log` ・`fmt.Println` の残置、新規依存、`nolint` の追加も無い。

## 推奨修正（優先度別）

- 高（M45完了前に修正必須）:
  - **高-1**: `cmd/tacpendium/wiring.go:111` の「cfg を直接書くのはここが最後である」は誤り。L-04 の `cfg.Server.Port = actualPort` が後に在る。godoc（`:89-90`）と揃えて、「config サービスの生成より前に置くのは、実在しない ID を倒した値をサービスへ渡すため」など事実どおりに書き直す。
  - **高-2**: DI の移設で失効した「本番配線(cmd/tacpendium/main.go)」系の記述 7 か所（`combo/service_test.go:56`・`combo/setup_results_carry_test.go:43`・`setup/service_test.go:43`・`comboio/service_test.go:65`・`combo/service.go:1979`・`api/preset/handler.go:26`・`:49`）を `cmd/tacpendium/wiring.go` へ直す。あわせて、完了報告 §9 の否定形確認に、撤回した前提「DI は main.go に在る」の走査式と仕分けを足す。
  - **高-3**: `-race` の全数を確定させる。`internal/infra/migration` の回し直し（`-timeout 45m`）の `EXIT=` と FAIL 件数・DATA RACE 件数を逐語で貼る。取り込みでソースを変えた場合は、取り込み後に `go test -race ./...` の全数を回し直す（指示書 §7.1-3 ・チェックリスト §5 のゲート。今は「（回し直しの結果で埋める）」で、確かめていない状態である）。
- 中（M46着手と並行可）:
  - **中-1**: nil 可の依存の全数を見直す。ハンドラ層（combo の `notationSvc`・`setupSvc`、preset の `rebuildRecipeCache`）と validation 層の `deps.*` を数えに入れる。そのうえで (a) 警告を足すか、(b) 対象外とする理由（例＝スモークが非 nil を直接見ている）を完了報告 §3-4 に書く。`wiring_test.go:48` の「9 本の全数」もそれに合わせて直す。
  - **中-2**: Phase D で埋める予定の欄を確実に埋める。対象は、§6.1 の常設の検査（1 本目は `check-artifact-integrity.sh`。`EXIT=` 付き）、§10 の変更統計（現在の実数は完了報告を含めて 18 ファイル・1130 行追加・173 行削除）、§11・§12、`progress-log.md` の索引行、設計伝達レポートの §1（DES-002 159 行目「呼び手はトレイの『終了』1 つだけ」との差）と §4（Windows のコンソール版での Ctrl-C ・Ctrl-Break ・閉じるボタンの手動確認）。いずれもチェックリスト §3 ・§5 の判定に要る。
- 低（将来対応）:
  - **低-1**: 並行のテストを、各サービスの実際の読みの経路（例＝punishlist や combo の一覧取得と `configService.Update` の並行）でも回す。1 つのサービスにだけ生の読みが渡る退行を赤にするため。
  - **低-2**: `TestWireServices_DefaultPresetIDNoRaceWithConfigUpdate` の本体側の `t.Fatalf` を、`t.Errorf` で記録してから `<-done` を待つ形にする（goroutine を残したままテストを終えない）。
  - **低-3**: `TestNotifyShutdownSignals_StopIsIdempotent` に観測できる性質を足すか、名前を実態（パニックしない）に合わせる。
  - **低-4**: テストで出る `depcheck` の WARN の雑音を抑える（テスト側で捨てるハンドラを使う等）。`depcheck` の置き場（`internal/service/` 直下でよいか）を検討する。
  - **低-5**: 手動確認の依頼に「コンソールを閉じたときの猶予（約 5 秒）と `shutdownTimeout`（5 秒）の兼ね合い」を加える。
  - **低-6**: ルートの登録（`RegisterRoutes` 群）を観測するテストを、次の改善の候補として記録する。

## 良かった点

- 破壊確認を 5 本貼り、どれもテストが「本当に区別できる」ことを示した。とくに B3（元の形へ戻すと `-race` で赤）と B5（DB を閉じないと `-wal` が残る）は、観測の妥当性を直接確かめていて質が高い。
- nil の警告を `wireServices` ではなく各サービスの `New` に置いた判断（完了報告 §8-1）は筋がよい。「自分で渡したリテラルを自分で検査する」形を避け、どの経路で生成しても気付ける。
- 文言を `depcheck.NilDependencyMessage` の 1 か所に寄せ、スモークがその文言で数える設計にした。数え漏れが起きにくい。
- シグナルの監視を、トレイの「終了」と同じ関数（`quitApp`）を呼ぶ形にした。`runResident` の署名と既存の `tray_test.go` を変えずに、手順を 2 つに割らずに済んでいる。周回ごとに ctx を切って、再起動後に前の周回の goroutine が残らないようにしている点もよい。
- E2E の基準値を、手を入れる前に前景で取っている（`E-646` 系の教訓に沿っている）。
- `-race` の全数が赤だったことを隠さず、原因（タイムアウト・DATA RACE 0 件）を書いて回し直しへ進んでいる。

## 制約事項

- 本レビューはコード上で判定可能な範囲のみ対象。実際の動作確認・パフォーマンス・実機テストは別途実施が必要。
- Windows（コンソール版の Ctrl-C ・Ctrl-Break ・閉じるボタン、配布版 `-H=windowsgui`）でのシグナルの挙動は確かめていない（チェックリスト N-3）。
- `make e2e` の全数と `internal/infra/migration` の `-race` は、レビュー担当は回していない。製造の報告値と、上記「確認した実行」の範囲で判定した。
- 設計伝達レポート・`progress-log.md` の索引行・完了報告 §6.1 / §11 / §12 は、レビュー時点で未作成・未記入である（Phase C ・D の予定）。これらに依存するチェックリスト §3（手動確認の依頼）と §5（索引行）は未判定とした。

## 取り込み結果（自動トリアージ）

製造が Phase C で記入した（`implement_plan_full`）。取り込みのコミットは `b84e27a`。**「高」の不採用は 0 件**（エスカレーション不要）。

| ID | 採否 | 理由 ／ 対応 |
|---|---|---|
| 高-1 | **採用** | 実物で確認した。L-04 の `cfg.Server.Port = actualPort` は `wireServices` の後に走る。`wiring.go` の注記を「cfg を直接書くのはここだけではない。どちらも待ち受け前の単一 goroutine」へ直した |
| 高-2 | **採用** | 7 か所すべてを実物で確認し、`cmd/tacpendium/wiring.go` へ直した。`*.go` ・`*.ts` ・`*.tsx` を走査して全数を確認した（`internal` ・`cmd` ・`web/src` で 22 行）。残る 15 行は、ルートの登録・ミドルウェアの順序・L-04・マイグレ・`config.Load` ・`WarnIfMisconfigured` を指しており、今も `main.go` に在るので直さない。完了報告 §9 に走査式と仕分けを足した |
| 高-3 | **採用** | `migration` の回し直し（`-timeout 45m`）を完了報告 §6 に逐語で記入した（`EXIT=0`・`727.132s`・DATA RACE 0）。取り込みでソースを変えたので、取り込み後に `go test -race -timeout 45m ./...` の全数を回し直し、§6 を差し替える |
| 中-1 | **採用** | 数え漏れを実物で確認した。案 (a) の「警告を足す」を採り、7 本を足した。内訳はハンドラ 3 本（combo の `notationSvc` ・`setupSvc`、preset の `rebuildRecipeCache`）と、検証の依存 4 本（combo の `validDeps.CharacterRepo` ・`MoveRepo` ・`ComboRepo`、setup の `validDeps.MoveRepo`）。全数は 16 本になった。`wiring_test.go` の注記と完了報告 §3-4 を直した。破壊確認 B6（combo ハンドラへ notation の nil）で赤を確認した |
| 中-2 | **採用** | Phase D で埋める（§6.1 ・§10 ・§11 ・§12 ・`progress-log` ・設計伝達レポート §1 ・§4） |
| 低-1 | 不採用 | 各サービスが持つ読み口は非公開のフィールドである。サービスの実際の読みの経路を並行で回すには、サービスの公開面を変えるか、各サービスの一覧取得を DB 込みで並行に回す必要があり、本サブの範囲（配線の観測）を超える。「1 つのサービスにだけ別の読みを渡す」退行は `wiring.go` の 1 行の変更であり、`defaultPresetID` が 1 つの変数であることは注記で示している。設計伝達レポート §4 の候補に入れる |
| 低-2 | **採用** | `t.Errorf` で記録して読みをやめ、`<-done` を待ってから抜ける形にした |
| 低-3 | **採用** | `signal.Stop` は 2 回呼んでも安全なので、このテストは何も固定していなかった。テストを取り除いた（冪等の `sync.Once` は残す。害は無く、意図を示すため） |
| 低-4 | 不採用 | WARN が出るのは、nil を意図的に渡すテストの生成時だけである。`go test` は成功したパッケージのログを出さないので、雑音は `-v` と失敗時に限られる。置き場は `internal/service/` 直下にした。nil 可の依存はサービスの生成の規約であり、`internal/api` からも既に `internal/service` へ依存しているので、依存の向きは増えない。設計卓が置き場を変えたい場合の候補として記録する |
| 低-5 | **採用** | 設計伝達レポート §4 の手動確認の依頼へ「コンソールを閉じたときの猶予（約 5 秒）と `shutdownTimeout`（5 秒）」を加える |
| 低-6 | **採用**（記録） | ルートの登録の観測を、設計伝達レポート §4 の次の改善の候補として記録する |

- 再レビューは行わない（往復 1 回目で、「高」はすべて採用し直したため）。
